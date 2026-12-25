from __future__ import annotations

import email
import email.policy
import posixpath
import re
from dataclasses import dataclass, field
from email.message import Message
from html.parser import HTMLParser
from urllib.parse import unquote, urljoin, urlsplit

from app.core.constants import MHTML_MAX_DEPTH, MHTML_MAX_PARTS
from app.domain.errors import DomainError

_ASSET_EXT_RE = re.compile(r"\.(png|jpe?g|gif|webp|bmp|avif|ico|svg|css|woff2?|ttf|otf)(\?.*)?$", re.IGNORECASE)
_ANGLE_WS_RE = re.compile(r"^[\s<]+|[\s<>]+$")


def _strip_angle(value: str) -> str:
    return _ANGLE_WS_RE.sub("", (value or "").strip())


def _is_asset_like_location(loc: str) -> bool:
    if not loc:
        return True
    path = urlsplit(loc).path or loc
    return bool(_ASSET_EXT_RE.search(path))


def _safe_decoded_payload(part: Message) -> bytes:
    try:
        payload = part.get_payload(decode=True)
    except Exception as exc:
        raise DomainError("MHTML_CORRUPT", 400, "MHTML 部件传输编码解码失败", {}) from exc
    if payload is None:
        raw_payload = part.get_payload()
        if isinstance(raw_payload, str):
            return raw_payload.encode("utf-8", errors="replace")
        return b""
    if isinstance(payload, bytes):
        return payload
    return bytes(str(payload).encode("utf-8", errors="replace"))


@dataclass
class MhtmlPart:
    aliases: list[str]
    content_type: str
    data: bytes

    @property
    def payload(self) -> bytes:
        return self.data


@dataclass
class MhtmlParseResult:
    html_bytes: bytes
    base_url: str
    content_location: str
    resources: list[MhtmlPart]
    unmapped_count: int = 0
    alias_index: dict[str, int] = field(default_factory=dict, repr=False)

    @property
    def parts(self) -> list[MhtmlPart]:
        return self.resources

    @property
    def main_html_bytes(self) -> bytes:
        return self.html_bytes

    def _candidate_lookup_keys(self, ref: str) -> list[str]:
        s = (ref or "").strip()
        if not s:
            return []
        s_clean = _strip_angle(s)
        keys: list[str] = [s, s_clean]
        low = s_clean.lower()
        if low.startswith("cid:"):
            bare = s_clean[4:]
            keys.extend([bare, f"cid:{bare}"])
        else:
            keys.append(f"cid:{s_clean}")
        unq = unquote(s_clean)
        keys.extend([unq, s_clean.replace("\\", "/"), posixpath.normpath(s_clean.replace("\\", "/"))])

        if self.base_url:
            for cand in (s_clean, unq, s_clean.replace("\\", "/")):
                if cand and not low.startswith(("data:", "javascript:", "#")):
                    joined = urljoin(self.base_url, cand)
                    keys.append(joined)
                    keys.append(unquote(joined))

        out: list[str] = []
        seen: set[str] = set()
        for k in keys:
            k2 = k.strip()
            if k2 and k2 not in seen:
                seen.add(k2)
                out.append(k2)
        return out

    def resolve_ref(self, ref: str) -> MhtmlPart | None:
        for key in self._candidate_lookup_keys(ref):
            idx = self.alias_index.get(key)
            if idx is not None and 0 <= idx < len(self.resources):
                return self.resources[idx]
        return None


class _ResourceRefCollector(HTMLParser):
    def __init__(self) -> None:
        super().__init__(convert_charrefs=True)
        self.refs: list[str] = []

    def handle_starttag(self, tag: str, attrs: list[tuple[str, str | None]]) -> None:
        t = tag.lower()
        amap = {k.lower(): (v or "") for k, v in attrs}
        if t == "img":
            for attr in ("src", "data-src"):
                v = amap.get(attr, "").strip()
                if v:
                    self.refs.append(v)
        elif t == "link":
            href = amap.get("href", "").strip()
            if href:
                self.refs.append(href)


def _build_resource_aliases(
    cl_raw: str,
    cid_raw: str,
    base_url: str,
) -> list[str]:
    keys: list[str] = []

    def add(k: str) -> None:
        k2 = k.strip()
        if k2 and k2 not in keys:
            keys.append(k2)

    if cl_raw:
        add(cl_raw)
        add(unquote(cl_raw))
        norm_cl = posixpath.normpath(cl_raw.replace("\\", "/"))
        add(norm_cl)
        add(unquote(norm_cl))
        if base_url and not cl_raw.lower().startswith(("data:", "cid:")):
            joined = urljoin(base_url, cl_raw)
            add(joined)
            add(unquote(joined))
            # 若 Content-Location 为绝对 URL 且与 baseUrl 同源，补充相对路径别名
            sp_cl = urlsplit(cl_raw)
            sp_base = urlsplit(base_url)
            if (
                sp_cl.scheme in ("http", "https")
                and sp_cl.netloc.lower() == sp_base.netloc.lower()
                and sp_base.path
            ):
                base_dir = (
                    posixpath.dirname(sp_base.path)
                    if not sp_base.path.endswith("/")
                    else sp_base.path.rstrip("/")
                )
                rel = posixpath.relpath(sp_cl.path or "/", base_dir or "/")
                add(rel)
                if not rel.startswith("."):
                    add(f"./{rel}")

    if cid_raw:
        bare = cid_raw
        if bare.lower().startswith("cid:"):
            bare = bare[4:]
        bare = _strip_angle(bare)
        if bare:
            add(f"cid:{bare}")
            add(bare)
            add(f"cid:{unquote(bare)}")
            add(unquote(bare))

    return keys


def parse_mhtml_parts(raw: bytes) -> MhtmlParseResult:
    if not isinstance(raw, (bytes, bytearray)) or not raw:
        raise DomainError("MHTML_CORRUPT", 400, "MHTML 文件为空或不是字节流", {})
    try:
        msg: Message = email.message_from_bytes(bytes(raw), policy=email.policy.default)
    except Exception as exc:
        raise DomainError("MHTML_CORRUPT", 400, "MHTML MIME 解析失败", {}) from exc

    if msg.get_content_maintype() != "multipart" or not msg.is_multipart():
        raise DomainError("MHTML_CORRUPT", 400, "文件不是有效的 MIME multipart 归档结构", {})

    root_start = _strip_angle(str(msg.get_param("start") or ""))

    # 显式栈遍历统计总部件与嵌套深度并收集叶节点 (depth, Message)
    leaves: list[tuple[int, Message]] = []
    part_count = 0
    stack: list[tuple[Message, int]] = [(msg, 1)]
    while stack:
        current, depth = stack.pop()
        part_count += 1
        if part_count > MHTML_MAX_PARTS:
            raise DomainError("MHTML_CORRUPT", 400, f"MHTML 部件总数超过 {MHTML_MAX_PARTS} 上限", {})
        if depth > MHTML_MAX_DEPTH:
            raise DomainError("MHTML_CORRUPT", 400, f"MHTML 嵌套深度超过 {MHTML_MAX_DEPTH} 上限", {})
        ctype = current.get_content_type().lower()
        if current.is_multipart() or ctype.startswith("multipart/"):
            try:
                children = list(current.get_payload())
            except Exception as exc:
                raise DomainError("MHTML_CORRUPT", 400, "MHTML 多部件负载解析失败", {}) from exc
            if not isinstance(children, list) or not children:
                continue
            for child in reversed(children):
                if isinstance(child, Message):
                    stack.append((child, depth + 1))
        else:
            leaves.append((depth, current))

    html_leaves: list[tuple[int, int, Message, str, str]] = []
    other_leaves: list[tuple[Message, str]] = []
    for order, (depth, part) in enumerate(leaves):
        ctype = part.get_content_type().lower()
        if ctype == "text/html":
            cl = _strip_angle(str(part.get("Content-Location") or ""))
            cid = _strip_angle(str(part.get("Content-ID") or ""))
            html_leaves.append((order, depth, part, cl, cid))
        else:
            other_leaves.append((part, ctype))

    if not html_leaves:
        raise DomainError("MHTML_NO_HTML", 400, "该 MHTML 文件中未找到网页正文（text/html）部件", {})

    def html_rank(item: tuple[int, int, Message, str, str]) -> tuple[int, int, int, int]:
        order, depth, _part, cl, cid = item
        cid_bare = cid[4:] if cid.lower().startswith("cid:") else cid
        start_match = bool(
            root_start
            and (cid_bare == root_start or cid == root_start or cl == root_start or unquote(cl) == root_start)
        )
        loc_non_asset = not _is_asset_like_location(cl)
        top_level = depth <= 2
        return (
            0 if start_match else 1,
            0 if loc_non_asset else 1,
            0 if top_level else 1,
            order,
        )

    main_item = min(html_leaves, key=html_rank)
    _order, _depth, main_part, main_cl, _main_cid = main_item
    html_bytes = _safe_decoded_payload(main_part)

    main_cid_bare = ""
    if _main_cid:
        main_cid_bare = _main_cid[4:] if _main_cid.lower().startswith("cid:") else _main_cid

    base_url = ""
    for candidate_loc in (main_cl, _strip_angle(str(msg.get("Content-Location") or ""))):
        if candidate_loc.lower().startswith(("http://", "https://")) and "@" not in urlsplit(candidate_loc).netloc:
            base_url = candidate_loc
            break

    # 收集内嵌资源部件（非主 HTML 的 image/*、text/css、font/*）
    resources: list[MhtmlPart] = []
    raw_alias_lists: list[list[str]] = []
    for part, ctype in other_leaves:
        is_resource = ctype.startswith("image/") or ctype == "text/css" or ctype.startswith("font/")
        if not is_resource:
            continue
        data = _safe_decoded_payload(part)
        if not data:
            continue
        cl_raw = _strip_angle(str(part.get("Content-Location") or ""))
        cid_raw = str(part.get("Content-ID") or "")
        aliases = _build_resource_aliases(cl_raw, cid_raw, base_url or main_cl)
        resources.append(MhtmlPart(aliases=aliases, content_type=ctype, data=data))
        raw_alias_lists.append(aliases)

    alias_index: dict[str, int] = {}
    for idx, aliases in enumerate(raw_alias_lists):
        for alias in aliases:
            if alias and alias not in alias_index:
                alias_index[alias] = idx

    result = MhtmlParseResult(
        html_bytes=html_bytes,
        base_url=base_url,
        content_location=main_cl,
        resources=resources,
        unmapped_count=0,
        alias_index=alias_index,
    )

    # 统计主 HTML 中 cid:/相对引用 未命中部件索引的数量（http(s) 外链与 data: 不算 MHTML 内嵌未映射）
    try:
        text_for_scan = html_bytes.decode("utf-8", errors="replace")
        collector = _ResourceRefCollector()
        collector.feed(text_for_scan)
        collector.close()
        unmapped = 0
        for ref in collector.refs:
            s = ref.strip().strip("<>")
            low = s.lower()
            if not s or low.startswith(("data:", "javascript:", "#")):
                continue
            if low.startswith(("http://", "https://")):
                # 绝对外链若本就在包内索引中也视为已映射，否则属于外部在线图片而非 MHTML 内嵌缺失
                continue
            if result.resolve_ref(s) is None:
                unmapped += 1
        result.unmapped_count = unmapped
    except Exception:
        result.unmapped_count = 0
    _ = main_cid_bare
    return result
