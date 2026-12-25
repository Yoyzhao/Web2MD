from __future__ import annotations

import asyncio
import contextlib
import hashlib
import html as html_lib
import inspect
import logging
import os
import posixpath
import re
import shutil
import tempfile
import uuid
import zipfile
from dataclasses import dataclass, field
from html.parser import HTMLParser
from pathlib import Path
from typing import Any, BinaryIO, Literal

from app.core.config import Settings
from app.core.constants import (
    ALLOWED_FORCED_CHARSETS,
    IMAGE_SINGLE_MAX_BYTES,
    STREAM_CHUNK_BYTES,
    UPLOAD_MAX_BYTES,
    ZIP_MAX_UNCOMPRESSED_BYTES,
)
from app.domain.archive_rules import (
    HtmlCandidate,
    check_zip_entry_count,
    copy_zip_entry_stream,
    ensure_zip_security,
    map_resource_disk_name,
    select_main_html,
)
from app.domain.charset_sniff import DecodedHtml, decode_html
from app.domain.errors import DomainError
from app.domain.image_guard import detect_image_format, is_html_like, sanitize_svg_strict
from app.domain.mhtml_parser import parse_mhtml_parts
from app.schemas.common import WarningItem, is_empty_or_http_url, is_http_url_without_userinfo
from app.schemas.files import EmbeddedResource, FileParseResponse
from app.services.temp_store import OriginKind, TempStore

logger = logging.getLogger(__name__)

UploadFileLike = Any

ALLOWED_UPLOAD_EXTS: frozenset[str] = frozenset({".html", ".htm", ".mhtml", ".mht", ".zip"})
ZIP_IMAGE_EXTS: frozenset[str] = frozenset({".png", ".jpg", ".jpeg", ".gif", ".webp", ".bmp", ".avif", ".ico", ".svg"})
ZIP_FONT_MIME_MAP: dict[str, str] = {".woff": "font/woff", ".woff2": "font/woff2", ".ttf": "font/ttf"}

_SAVED_FROM_RE = re.compile(r"<!--\s*saved from url=\(\d+\)\s*([^\s<>]+?)\s*-->", re.IGNORECASE)
_TAG_STRIP_RE = re.compile(r"<[^>]+>")


class _HeadLinkMetaParser(HTMLParser):
    def __init__(self) -> None:
        super().__init__(convert_charrefs=True)
        self.canonical: list[str] = []
        self.og_url: list[str] = []

    def handle_starttag(self, tag: str, attrs: list[tuple[str, str | None]]) -> None:
        t = tag.lower()
        amap = {k.lower(): (v or "") for k, v in attrs}
        if t == "link":
            rel = (amap.get("rel") or "").lower().split()
            href = amap.get("href") or ""
            if "canonical" in rel and href.strip():
                self.canonical.append(href.strip())
        elif t == "meta":
            prop = (amap.get("property") or amap.get("name") or "").lower().strip()
            content = amap.get("content") or ""
            if prop == "og:url" and content.strip():
                self.og_url.append(content.strip())


class _AttrCollector(HTMLParser):
    WATCH_ATTRS = ("src", "data-src", "href", "poster", "srcset")

    def __init__(self) -> None:
        super().__init__(convert_charrefs=True)
        self.entries: list[tuple[str, dict[str, str]]] = []

    def handle_starttag(self, tag: str, attrs: list[tuple[str, str | None]]) -> None:
        amap: dict[str, str] = {}
        for k, v in attrs:
            kl = k.lower()
            if kl in self.WATCH_ATTRS and kl not in amap:
                amap[kl] = v or ""
        if amap:
            self.entries.append((tag.lower(), amap))


@dataclass
class _ExtractedItem:
    rel_path: str
    temp_path: Path
    byte_size: int


@dataclass
class _PendingResource:
    record_id: str
    record_file: Path
    kind: Literal["image", "stylesheet", "font", "other"]
    mime_type: str
    byte_size: int
    base_refs: list[str]
    lookup_keys: list[str]
    mpart_key: str = ""
    refs: list[str] = field(default_factory=list)
    matched_attr_values: list[str] = field(default_factory=list)


def _extract_title_simple(text: str) -> str | None:
    m = re.search(r"<title\b[^>]*>(.*?)</title\s*>", text, flags=re.IGNORECASE | re.DOTALL)
    if not m:
        return None
    inner = _TAG_STRIP_RE.sub("", m.group(1))
    cleaned = re.sub(r"\s+", " ", html_lib.unescape(inner)).strip()
    return cleaned if cleaned else None


def _valid_http_candidate(raw: str) -> str | None:
    s = html_lib.unescape((raw or "").strip().strip("<>"))
    return s if s and is_http_url_without_userinfo(s) else None


def _extract_html_base_url(text: str, mode: Literal["html", "zip"]) -> str:
    parser = _HeadLinkMetaParser()
    try:
        parser.feed(text)
        parser.close()
    except Exception:
        logger.debug("HTML 元数据解析遇到异常标记，使用已解析片段")
    comments = [m.group(1) for m in _SAVED_FROM_RE.finditer(text)]

    if mode == "html":
        groups = (parser.canonical, parser.og_url, comments)
    else:
        groups = (comments, parser.canonical, parser.og_url)
    for group in groups:
        for item in group:
            ok = _valid_http_candidate(item)
            if ok is not None:
                return ok
    return ""


def _build_charset_warnings(decoded: DecodedHtml) -> list[WarningItem]:
    out: list[WarningItem] = []
    if decoded.non_utf8_converted or decoded.charset != "utf-8":
        extra: dict[str, Any] = {"charset": decoded.charset}
        if decoded.statistical_fallback:
            extra["method"] = "charset_normalizer"
            msg = f"网页编码未经明确声明，已通过统计探测按 {decoded.charset} 解码并转换为 UTF-8"
        else:
            msg = f"检测到非 UTF-8 编码（{decoded.charset}），已自动转换为 UTF-8"
        out.append(WarningItem(code="NON_UTF8_CONVERTED", message=msg, details=extra))
    if decoded.charset_forced:
        out.append(
            WarningItem(
                code="CHARSET_FORCED",
                message=f"已按手动指定编码解码（实际规范编码：{decoded.charset}）",
                details={"charset": decoded.charset},
            )
        )
    if decoded.meta_mismatch:
        used = decoded.meta_mismatch.get("used", decoded.charset)
        declared = decoded.meta_mismatch.get("declared", "unknown")
        out.append(
            WarningItem(
                code="META_CHARSET_MISMATCH",
                message=f"声明编码（{declared}）与实际采用编码（{used}）不一致，已按 {used} 解码",
                details={"used": used, "declared": declared},
            )
        )
    return out


def _normalize_forced_charset(forced_charset: str | None) -> str | None:
    if forced_charset is None:
        return None
    low = forced_charset.strip().lower()
    if not low:
        return None
    if low not in ALLOWED_FORCED_CHARSETS:
        raise DomainError(
            "INVALID_PARAMS",
            422,
            f"不支持的字符编码标签：{low}（允许 utf-8/gbk/gb18030/big5/gb2312）",
            {"issues": [{"path": "forcedCharset", "message": "forcedCharset 必须在允许编码集合内"}]},
        )
    return low


def _validate_decoded_nonempty(decoded: DecodedHtml) -> str:
    if not decoded.text:
        raise DomainError("INVALID_PARAMS", 400, "上传的文件为空（0 字节）", {"reason": "EMPTY_FILE", "byteSize": 0})
    return decoded.text


def _prepare_safe_embedded_image(data: bytes) -> tuple[bytes, str, str] | None:
    """内嵌图片统一魔数与 SVG 安全处理：伪图返回 None，SVG 经白名单清洗后返回安全重序列化字节。"""
    if is_html_like(data):
        return None
    fmt = detect_image_format(data)
    if fmt is None:
        return None
    if fmt.ext == "svg":
        try:
            cleaned = sanitize_svg_strict(data)
        except DomainError:
            return None
        return cleaned, "svg", fmt.mime
    return data, fmt.ext, fmt.mime


def _attr_split_values(attr: str, raw_value: str) -> list[str]:
    v = (raw_value or "").strip()
    if not v:
        return []
    if attr.lower() == "srcset":
        out: list[str] = []
        for part in v.split(","):
            token = part.strip().split()
            if token and token[0]:
                out.append(token[0])
        return out
    return [v]


def _lookup_keys_for_value(val: str, main_dir: str) -> list[str]:
    path_part = val.replace("\\", "/")
    try:
        from urllib.parse import urlsplit

        path_part = urlsplit(path_part).path or path_part
    except ValueError:
        pass
    unq = unquote_safe(path_part)
    keys: list[str] = []
    candidates: list[str] = []
    if unq.startswith("/"):
        candidates.append(unq.lstrip("/"))
        candidates.append(unq)
    else:
        candidates.append(posixpath.normpath(posixpath.join(main_dir, unq)) if main_dir else posixpath.normpath(unq))
        candidates.append(posixpath.normpath(unq))
    candidates.append(unq)
    candidates.append(val)
    for c in candidates:
        c2 = c.strip()
        if c2 and c2 not in keys and c2 not in (".", ".."):
            keys.append(c2)
    return keys


def unquote_safe(value: str) -> str:
    from urllib.parse import unquote

    try:
        return unquote(value)
    except Exception:
        return value


def _urljoin_valid_http(base_url: str, raw_attr: str) -> str | None:
    from urllib.parse import urljoin

    if not base_url or not is_http_url_without_userinfo(base_url):
        return None
    v = (raw_attr or "").strip()
    if not v or v.lower().startswith(("data:", "cid:", "javascript:", "#")):
        return None
    try:
        joined = urljoin(base_url, v)
    except ValueError:
        return None
    return joined if is_http_url_without_userinfo(joined) else None


def _append_unique(lst: list[str], value: str, limit: int = 200) -> None:
    v = (value or "").strip()
    if v and v not in lst and len(lst) < limit:
        lst.append(v)


# -------------------- 同步磁盘/压缩包辅助函数（经 asyncio.to_thread 调用，不阻塞事件循环） --------------------


def _make_staging_handle() -> tuple[BinaryIO, Path]:
    fd, raw_path = tempfile.mkstemp(prefix="w2m-upload-", suffix=".bin")
    return os.fdopen(fd, "wb"), Path(raw_path)


def _write_chunk_sync(fh: BinaryIO, chunk: bytes) -> None:
    fh.write(chunk)


def _read_path_bytes_sync(path: Path) -> bytes:
    with open(path, "rb") as fh:
        return fh.read()


def _read_head_sync(path: Path, n: int) -> bytes:
    with open(path, "rb") as fh:
        return fh.read(n)


def _unlink_sync(path: Path) -> None:
    with contextlib.suppress(OSError):
        path.unlink(missing_ok=True)


def _rmtree_sync(path: Path) -> None:
    shutil.rmtree(path, ignore_errors=True)


def _compute_html_text_length_sync(path: Path) -> int:
    with open(path, "rb") as fh:
        raw = fh.read(10 * 1024 * 1024)
    s = raw.decode("utf-8", errors="replace")
    s = re.sub(r"<script\b[^>]*>.*?</script>", "", s, flags=re.IGNORECASE | re.DOTALL)
    s = re.sub(r"<style\b[^>]*>.*?</style>", "", s, flags=re.IGNORECASE | re.DOTALL)
    s = _TAG_STRIP_RE.sub("", s)
    return sum(1 for ch in s if not ch.isspace())


def _extract_zip_to_staging_sync(zip_path: Path, extract_root: Path) -> list[_ExtractedItem]:
    try:
        zf = zipfile.ZipFile(zip_path, "r")
    except zipfile.BadZipFile as exc:
        raise DomainError("ZIP_CORRUPT", 400, "压缩包已损坏或不是有效的 ZIP 文件", {}) from exc
    except OSError as exc:
        raise DomainError("ZIP_CORRUPT", 400, "无法读取上传的压缩包", {}) from exc

    items: list[_ExtractedItem] = []
    try:
        with zf:
            infos = zf.infolist()
            check_zip_entry_count(len(infos))
            decisions = [ensure_zip_security(info) for info in infos]
            extract_root.mkdir(parents=True, exist_ok=True)
            cumulative = 0
            for idx, (info, decision) in enumerate(zip(infos, decisions, strict=True)):
                if decision.action != "extract":
                    continue
                item_path = extract_root / f"item-{idx:05d}.bin"
                remaining_budget = ZIP_MAX_UNCOMPRESSED_BYTES - cumulative
                if remaining_budget <= 0:
                    raise DomainError(
                        "ZIP_LIMIT_EXCEEDED",
                        400,
                        "ZIP 解压累计字节超过 50MB 上限",
                        {"limit": "zipTotalBytes"},
                    )
                try:
                    with open(item_path, "wb") as out_fh:
                        written = copy_zip_entry_stream(zf, info, out_fh, max_bytes=remaining_budget)
                except BaseException:
                    with contextlib.suppress(OSError):
                        item_path.unlink(missing_ok=True)
                    raise
                cumulative += written
                items.append(_ExtractedItem(rel_path=decision.normalized_path, temp_path=item_path, byte_size=written))
        return items
    except DomainError:
        raise
    except Exception as exc:
        raise DomainError("ZIP_CORRUPT", 400, "压缩包损坏或解压失败", {}) from exc


async def _read_stream_chunk(stream: Any, size: int) -> bytes:
    res = stream.read(size)
    if inspect.isawaitable(res):
        return bytes(await res)
    return bytes(res)


async def _store_upload_stream_to_temp(stream: Any, settings: Settings) -> tuple[Path, int]:
    fh, staging_path = _make_staging_handle()
    total = 0
    try:
        while True:
            chunk = await _read_stream_chunk(stream, STREAM_CHUNK_BYTES)
            if not chunk:
                break
            total += len(chunk)
            if total > UPLOAD_MAX_BYTES:
                raise DomainError(
                    "PAYLOAD_TOO_LARGE",
                    413,
                    "上传文件超过 20MB 大小上限，请拆分保存或改用 MHTML 格式",
                    {"limit": "fileBytes"},
                )
            _write_chunk_sync(fh, chunk)
        fh.flush()
        return staging_path, total
    except BaseException:
        fh.close()
        await asyncio.to_thread(_unlink_sync, staging_path)
        raise
    finally:
        if not fh.closed:
            fh.close()


# -------------------- 三格式分支 --------------------


async def _assemble_embedded_resources(
    main_html_text: str,
    main_dir: str,
    base_url: str,
    pending: list[_PendingResource],
) -> tuple[list[EmbeddedResource], list[_PendingResource]]:
    """扫描主 HTML 原始属性绑定 refs 与 resolvedUrl，并返回组装好的资源与未绑定 pending 列表（供调用方算未映射数）。"""
    lookup: dict[str, list[int]] = {}
    for idx, item in enumerate(pending):
        for k in item.lookup_keys:
            lookup.setdefault(k, []).append(idx)

    collector = _AttrCollector()
    try:
        collector.feed(main_html_text)
        collector.close()
    except Exception:
        logger.debug("HTML 属性解析遇到异常标记，使用已解析片段")

    for _tag, amap in collector.entries:
        for attr, raw_v in amap.items():
            for val in _attr_split_values(attr, raw_v):
                if not val:
                    continue
                keys = _lookup_keys_for_value(val, main_dir)
                matched: set[int] = set()
                for k in keys:
                    for idx in lookup.get(k, []):
                        matched.add(idx)
                for idx in matched:
                    item = pending[idx]
                    _append_unique(item.refs, val)
                    _append_unique(item.refs, unquote_safe(val))
                    _append_unique(item.matched_attr_values, val)

    resources: list[EmbeddedResource] = []
    for item in pending:
        refs_final = list(item.refs)
        for br in item.base_refs:
            _append_unique(refs_final, br)
        if not refs_final:
            refs_final = [item.base_refs[0]] if item.base_refs else ["embedded"]
        resolved_url: str | None = None
        for v in item.matched_attr_values:
            u = _urljoin_valid_http(base_url, v)
            if u is not None:
                resolved_url = u
                break
        resources.append(
            EmbeddedResource(
                resource_id=item.record_id,
                kind=item.kind,
                refs=refs_final,
                resolved_url=resolved_url,
                preview_url=f"/api/v1/resources/{item.record_id}",
                mime_type=item.mime_type,
                byte_size=item.byte_size,
            )
        )
    return resources, pending


async def _parse_zip_branch(
    staging_path: Path,
    filename_safe: str,
    forced_charset: str | None,
    resource_set_id: str,
    store: TempStore,
) -> FileParseResponse:
    head = await asyncio.to_thread(_read_head_sync, staging_path, 8)
    if head.startswith(b"%PDF-"):
        raise DomainError(
            "UNSUPPORTED_FILE_TYPE",
            415,
            "扩展名为 .zip 但文件真实结构是 PDF，已拒绝解压",
            {"fileName": filename_safe[:80]},
        )

    extract_root = Path(tempfile.mkdtemp(prefix="w2m-zip-extract-"))
    try:
        items = await asyncio.to_thread(_extract_zip_to_staging_sync, staging_path, extract_root)
        html_items = [it for it in items if it.rel_path.lower().endswith((".html", ".htm"))]
        candidates: list[HtmlCandidate] = []
        for it in html_items:
            tl = await asyncio.to_thread(_compute_html_text_length_sync, it.temp_path)
            candidates.append(HtmlCandidate(path=it.rel_path, text_length=tl))

        zip_stem = filename_safe.rsplit(".", 1)[0]
        selection = select_main_html(candidates, zip_stem)
        main_item = next(it for it in html_items if it.rel_path == selection.selected)

        raw_main = await asyncio.to_thread(_read_path_bytes_sync, main_item.temp_path)
        decoded = decode_html(raw_main, header_content_type=None, forced_charset=forced_charset)
        main_text = _validate_decoded_nonempty(decoded)
        title = _extract_title_simple(main_text)

        base_url = _extract_html_base_url(main_text, mode="zip")
        warnings = _build_charset_warnings(decoded)
        if selection.multiple_candidates:
            warnings.append(
                WarningItem(
                    code="ZIP_MAIN_HTML_FALLBACK",
                    message=f"压缩包内存在 {len(selection.candidates)} 个 HTML 候选，已按规则选定 {selection.selected}",
                    details={"selected": selection.selected, "candidates": selection.candidates},
                )
            )
        if not base_url:
            warnings.append(
                WarningItem(
                    code="NO_BASE_URL",
                    message="未找到网页原始在线地址，部分相对链接仅在内嵌资源范围内解析",
                    details={},
                )
            )

        main_dir = posixpath.dirname(main_item.rel_path)
        pending, skipped_oversize = await _build_zip_pending(
            items, main_rel_path=main_item.rel_path, main_dir=main_dir, resource_set_id=resource_set_id, store=store
        )
        resources, _ = await _assemble_embedded_resources(main_text, main_dir, base_url, pending)
        # 将 pending 的完整 lookup_keys 用于未映射相对图片核对
        path_lookup: dict[str, list[int]] = {}
        for idx, pr in enumerate(pending):
            for k in pr.lookup_keys:
                path_lookup.setdefault(k, []).append(idx)

        collector = _AttrCollector()
        try:
            collector.feed(main_text)
            collector.close()
        except Exception:
            logger.debug("HTML 属性解析遇到异常标记，使用已解析片段")
        unmapped_nodes = 0
        for tag, amap in collector.entries:
            if tag != "img":
                continue
            local_vals: list[str] = []
            for attr in ("src", "data-src"):
                v = amap.get(attr, "").strip()
                if not v:
                    continue
                low = v.lower()
                if low.startswith(("http://", "https://", "data:", "#", "//", "cid:")):
                    continue
                local_vals.append(v)
            if not local_vals:
                continue
            hit_any = False
            for lv in local_vals:
                for k in _lookup_keys_for_value(lv, main_dir):
                    if k in path_lookup:
                        hit_any = True
                        break
                if hit_any:
                    break
            if not hit_any:
                unmapped_nodes += 1

        if unmapped_nodes > 0 or skipped_oversize > 0:
            warnings.append(
                WarningItem(
                    code="LOCAL_RELATIVE_RESOURCE_UNMAPPED",
                    message=(
                        f"有 {unmapped_nodes} 处本地相对图片未随包导入或单张超过 10MB 未登记"
                        f"（其中超限跳过资源 {skipped_oversize} 个），"
                        "建议打包完整 ZIP 或另存为 MHTML 后导入，或切换到在线链接"
                    ),
                    details={
                        "count": unmapped_nodes,
                        "skippedOversizeCount": skipped_oversize,
                        "limitBytes": IMAGE_SINGLE_MAX_BYTES,
                        "reason": "SINGLE_RESOURCE_LIMIT_OR_UNMAPPED"
                        if skipped_oversize > 0
                        else "RESOURCE_NOT_IN_ARCHIVE",
                    },
                )
            )

        return FileParseResponse(
            source_type="zip",
            html=main_text,
            base_url=base_url if is_empty_or_http_url(base_url) else "",
            title=title,
            charset=decoded.charset,
            warnings=warnings,
            resource_set_id=resource_set_id,
            resources=resources,
        )
    finally:
        await asyncio.to_thread(_rmtree_sync, extract_root)


async def _build_zip_pending(
    items: list[_ExtractedItem],
    main_rel_path: str,
    main_dir: str,
    resource_set_id: str,
    store: TempStore,
) -> tuple[list[_PendingResource], int]:
    pending: list[_PendingResource] = []
    skipped_oversize_count = 0
    for it in items:
        if it.rel_path == main_rel_path:
            continue
        low_name = it.rel_path.lower()
        ext = posixpath.splitext(low_name)[1]
        kind: Literal["image", "stylesheet", "font"] | None = None
        if ext in ZIP_IMAGE_EXTS:
            kind = "image"
        elif ext == ".css":
            kind = "stylesheet"
        elif ext in ZIP_FONT_MIME_MAP:
            kind = "font"
        if kind is None or it.byte_size <= 0:
            continue
        if it.byte_size > IMAGE_SINGLE_MAX_BYTES:
            skipped_oversize_count += 1
            continue

        data = await asyncio.to_thread(_read_path_bytes_sync, it.temp_path)
        if kind == "image":
            prepared = _prepare_safe_embedded_image(data)
            if prepared is None:
                continue
            safe_data, ext_safe, mime = prepared
        elif kind == "stylesheet":
            ext_safe, mime = "css", "text/css"
        else:
            ext_safe = ext.lstrip(".")
            mime = ZIP_FONT_MIME_MAP[ext]

        digest = hashlib.sha256(data).hexdigest()
        if kind == "image":
            digest = hashlib.sha256(safe_data).hexdigest()
        safe_name = map_resource_disk_name(len(pending) + 1, digest, kind, ext_safe)
        rec = await store.save_bytes(
            safe_data if kind == "image" else data,
            file_name=safe_name,
            mime_type=mime,
            origin_kind=OriginKind.ZIP_ENTRY,
            set_id=resource_set_id,
        )
        rel_from_main = posixpath.relpath(it.rel_path, main_dir) if main_dir else it.rel_path
        lookup_keys: list[str] = []
        for k in (it.rel_path, posixpath.normpath(it.rel_path), rel_from_main, unquote_safe(it.rel_path)):
            if k and k not in lookup_keys:
                lookup_keys.append(k)
        pending.append(
            _PendingResource(
                record_id=rec.resource_id,
                record_file=rec.abs_path,
                kind=kind,
                mime_type=mime,
                byte_size=rec.byte_size,
                base_refs=[it.rel_path, rel_from_main],
                lookup_keys=lookup_keys,
            )
        )
    return pending, skipped_oversize_count


async def _parse_mhtml_branch(
    staging_path: Path,
    forced_charset: str | None,
    resource_set_id: str,
    store: TempStore,
) -> FileParseResponse:
    raw = await asyncio.to_thread(_read_path_bytes_sync, staging_path)
    mres = parse_mhtml_parts(raw)
    decoded = decode_html(mres.html_bytes, header_content_type=None, forced_charset=forced_charset)
    main_text = _validate_decoded_nonempty(decoded)
    title = _extract_title_simple(main_text)

    base_url = mres.base_url if is_http_url_without_userinfo(mres.base_url) else ""
    if not base_url:
        base_url = _extract_html_base_url(main_text, mode="html")

    warnings = _build_charset_warnings(decoded)
    if not base_url:
        warnings.append(
            WarningItem(
                code="NO_BASE_URL",
                message="未找到网页原始在线地址，部分相对链接仅在内嵌资源范围内解析",
                details={},
            )
        )

    m_dir_url = ""
    if mres.content_location and mres.content_location.lower().startswith(("http://", "https://")):
        m_dir_url = mres.content_location

    # Bug-016：全量属性扫描只做一次，随后按唯一属性值单次 resolve_ref 归组到各部件。
    # 等价性：原逻辑对每个资源按 entries 顺序 _append_unique 累积匹配值，
    # 等价于按全局唯一值首次出现顺序分配到对应资源。
    collector = _AttrCollector()
    try:
        collector.feed(main_text)
        collector.close()
    except Exception:
        logger.debug("HTML 属性解析遇到异常标记，使用已解析片段")

    unique_attr_values: list[str] = []
    seen_attr_vals: set[str] = set()
    for _tag, amap in collector.entries:
        for attr, raw_v in amap.items():
            for val in _attr_split_values(attr, raw_v):
                if val and val not in seen_attr_vals:
                    seen_attr_vals.add(val)
                    unique_attr_values.append(val)

    matched_vals_by_part: dict[int, list[str]] = {}
    for val in unique_attr_values:
        part = mres.resolve_ref(val)
        if part is None:
            continue
        bucket = matched_vals_by_part.get(id(part))
        if bucket is None:
            bucket = []
            matched_vals_by_part[id(part)] = bucket
        if len(bucket) < 200:
            bucket.append(val)

    resources: list[EmbeddedResource] = []
    registered_part_ids: set[int] = set()
    for idx, mp in enumerate(mres.resources):
        ctype = mp.content_type.lower()
        if ctype.startswith("image/"):
            kind: Literal["image", "stylesheet", "font"] = "image"
        elif ctype == "text/css":
            kind = "stylesheet"
        elif ctype.startswith("font/"):
            kind = "font"
        else:
            continue
        if not mp.data or len(mp.data) > IMAGE_SINGLE_MAX_BYTES:
            continue

        data = mp.data
        if kind == "image":
            prepared = _prepare_safe_embedded_image(data)
            if prepared is None:
                continue
            data, ext_safe, mime = prepared
            origin_kind = OriginKind.MHTML_PART
        elif kind == "stylesheet":
            ext_safe, mime = "css", "text/css"
            origin_kind = OriginKind.MHTML_PART
        else:
            if ctype == "font/woff2":
                ext_safe, mime = "woff2", "font/woff2"
            elif ctype == "font/woff":
                ext_safe, mime = "woff", "font/woff"
            elif ctype == "font/ttf":
                ext_safe, mime = "ttf", "font/ttf"
            else:
                continue
            origin_kind = OriginKind.MHTML_PART

        digest = hashlib.sha256(data).hexdigest()
        safe_name = map_resource_disk_name(len(resources) + 1, digest, kind, ext_safe)
        rec = await store.save_bytes(
            data,
            file_name=safe_name,
            mime_type=mime,
            origin_kind=origin_kind,
            set_id=resource_set_id,
        )
        refs: list[str] = []
        for a in mp.aliases[:40]:
            _append_unique(refs, a, limit=80)
        if not refs:
            refs = [f"mhtml-part-{idx}"]

        matched_attr_vals = matched_vals_by_part.get(id(mp), [])
        for v in matched_attr_vals:
            _append_unique(refs, v, limit=200)

        resolved_url: str | None = None
        for v in matched_attr_vals:
            u = _urljoin_valid_http(base_url, v)
            if u is not None:
                resolved_url = u
                break
        if resolved_url is None and m_dir_url:
            for a in mp.aliases:
                if a.lower().startswith(("http://", "https://")) and is_http_url_without_userinfo(a):
                    resolved_url = a
                    break

        registered_part_ids.add(id(mp))
        resources.append(
            EmbeddedResource(
                resource_id=rec.resource_id,
                kind=kind,
                refs=refs,
                resolved_url=resolved_url,
                preview_url=f"/api/v1/resources/{rec.resource_id}",
                mime_type=mime,
                byte_size=rec.byte_size,
            )
        )

    # MHTML 未映射统计：复用上面单次 collector.entries，不再重复解析 HTML
    unmapped_count = 0
    for tag, amap in collector.entries:
        if tag != "img":
            continue
        local_vals: list[str] = []
        for attr in ("src", "data-src"):
            v = amap.get(attr, "").strip()
            if not v:
                continue
            low = v.lower()
            if low.startswith(("http://", "https://", "data:", "#", "//")):
                continue
            local_vals.append(v)
        if not local_vals:
            continue
        hit = False
        for v in local_vals:
            found = mres.resolve_ref(v)
            if found is not None and id(found) in registered_part_ids:
                hit = True
                break
        if not hit:
            unmapped_count += 1
    if unmapped_count > 0:
        warnings.append(
            WarningItem(
                code="MHTML_RESOURCE_UNMAPPED",
                message=f"MHTML 中有 {unmapped_count} 处内嵌图片引用未匹配到已登记部件资源",
                details={"count": unmapped_count},
            )
        )

    return FileParseResponse(
        source_type="mhtml",
        html=main_text,
        base_url=base_url if is_empty_or_http_url(base_url) else "",
        title=title,
        charset=decoded.charset,
        warnings=warnings,
        resource_set_id=resource_set_id,
        resources=resources,
    )


async def _parse_html_branch(
    staging_path: Path,
    forced_charset: str | None,
    resource_set_id: str,
    store: TempStore,
) -> FileParseResponse:
    raw = await asyncio.to_thread(_read_path_bytes_sync, staging_path)
    decoded = decode_html(raw, header_content_type=None, forced_charset=forced_charset)
    main_text = _validate_decoded_nonempty(decoded)
    title = _extract_title_simple(main_text)
    base_url = _extract_html_base_url(main_text, mode="html")
    warnings = _build_charset_warnings(decoded)
    if not base_url:
        warnings.append(
            WarningItem(
                code="NO_BASE_URL",
                message="未找到网页原始在线地址，部分相对链接仅在内嵌资源范围内解析",
                details={},
            )
        )
    return FileParseResponse(
        source_type="html",
        html=main_text,
        base_url=base_url if is_empty_or_http_url(base_url) else "",
        title=title,
        charset=decoded.charset,
        warnings=warnings,
        resource_set_id=resource_set_id,
        resources=[],
    )


async def parse_uploaded_file(
    stream: BinaryIO | UploadFileLike,
    filename: str,
    forced_charset: str | None,
    store: TempStore,
    settings: Settings,
) -> FileParseResponse:
    """API-3 文件解析用例入口：流式 ≤20MB、0 字节 400 EMPTY_FILE、格式与编码分支、失败/取消整批清理。"""
    filename_safe = (filename or "upload.bin").replace("\\", "/").split("/")[-1] or "upload.bin"
    ext = posixpath.splitext(filename_safe.lower())[1]

    staging_path: Path | None = None
    try:
        staging_path, total_bytes = await _store_upload_stream_to_temp(stream, settings)
        if total_bytes == 0:
            raise DomainError(
                "INVALID_PARAMS",
                400,
                "上传的文件为空（0 字节）",
                {"reason": "EMPTY_FILE", "byteSize": 0},
            )

        normalized_forced = _normalize_forced_charset(forced_charset)
        if ext not in ALLOWED_UPLOAD_EXTS:
            raise DomainError(
                "UNSUPPORTED_FILE_TYPE",
                415,
                "不支持的文件格式，仅支持 .html、.htm、.mhtml、.mht、.zip 文件",
                {"fileName": filename_safe[:80]},
            )

        resource_set_id = uuid.uuid4().hex
        try:
            if ext == ".zip":
                return await _parse_zip_branch(staging_path, filename_safe, normalized_forced, resource_set_id, store)
            if ext in (".mhtml", ".mht"):
                return await _parse_mhtml_branch(staging_path, normalized_forced, resource_set_id, store)
            return await _parse_html_branch(staging_path, normalized_forced, resource_set_id, store)
        except BaseException:
            await store.delete_set(resource_set_id)
            raise
    finally:
        if staging_path is not None:
            await asyncio.to_thread(_unlink_sync, staging_path)
