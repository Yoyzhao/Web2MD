from __future__ import annotations

import re
import xml.etree.ElementTree as ET
from dataclasses import dataclass

import defusedxml.ElementTree as DET  # type: ignore[import-untyped]
from defusedxml.common import DefusedXmlException  # type: ignore[import-untyped]

from app.core.constants import IMAGE_FORMAT_MIME_MAP, SVG_MAX_BYTES
from app.domain.errors import DomainError

_SVG_NS = "http://www.w3.org/2000/svg"
_XLINK_NS = "http://www.w3.org/1999/xlink"
_XML_NS = "http://www.w3.org/XML/1998/namespace"

ALLOWED_SVG_TAGS: frozenset[str] = frozenset(
    {
        "svg",
        "g",
        "path",
        "rect",
        "circle",
        "ellipse",
        "line",
        "polyline",
        "polygon",
        "defs",
        "linearGradient",
        "radialGradient",
        "stop",
        "text",
        "tspan",
        "title",
        "desc",
    }
)

# 白名单属性（按小写键匹配；输出时保留规范大小写映射）
_ATTR_CANONICAL_NAMES: dict[str, str] = {
    k.lower(): k
    for k in (
        "width",
        "height",
        "viewBox",
        "preserveAspectRatio",
        "x",
        "y",
        "x1",
        "x2",
        "y1",
        "y2",
        "cx",
        "cy",
        "r",
        "rx",
        "ry",
        "d",
        "points",
        "pathLength",
        "fill",
        "fill-opacity",
        "fill-rule",
        "stroke",
        "stroke-width",
        "stroke-opacity",
        "stroke-linecap",
        "stroke-linejoin",
        "stroke-miterlimit",
        "stroke-dasharray",
        "stroke-dashoffset",
        "opacity",
        "transform",
        "gradientUnits",
        "gradientTransform",
        "spreadMethod",
        "offset",
        "stop-color",
        "stop-opacity",
        "font-family",
        "font-size",
        "font-weight",
        "text-anchor",
        "dominant-baseline",
        "visibility",
        "display",
        "id",
        "version",
        "xmlns",
    )
}
ALLOWED_SVG_ATTRS: frozenset[str] = frozenset(_ATTR_CANONICAL_NAMES.keys())

_ID_SAFE_RE = re.compile(r"^[A-Za-z_][A-Za-z0-9_.:-]{0,63}$")
_INTERNAL_URL_REF_RE = re.compile(r"url\(\s*#['\"]?[A-Za-z0-9_.:-]+['\"]?\s*\)", re.IGNORECASE)
_NUMERIC_GEOM_RE = re.compile(r"^[\s0-9eE+.,%\-]*$")


@dataclass(frozen=True)
class ImageFormat:
    ext: str
    mime: str


def detect_image_format(data: bytes) -> ImageFormat | None:
    if not isinstance(data, (bytes, bytearray)):
        return None
    raw = bytes(data)
    if not raw:
        return None

    if raw.startswith(b"\xff\xd8\xff"):
        return ImageFormat("jpg", IMAGE_FORMAT_MIME_MAP["jpg"])
    if raw.startswith(b"\x89PNG\r\n\x1a\n"):
        return ImageFormat("png", IMAGE_FORMAT_MIME_MAP["png"])
    if raw.startswith((b"GIF87a", b"GIF89a")):
        return ImageFormat("gif", IMAGE_FORMAT_MIME_MAP["gif"])
    if len(raw) >= 12 and raw[:4] == b"RIFF" and raw[8:12] == b"WEBP":
        return ImageFormat("webp", IMAGE_FORMAT_MIME_MAP["webp"])
    if raw.startswith(b"BM"):
        return ImageFormat("bmp", IMAGE_FORMAT_MIME_MAP["bmp"])
    if len(raw) >= 12 and raw[4:8] == b"ftyp":
        brand = raw[8:12]
        compat = raw[16:64]
        if brand in (b"avif", b"avis") or b"avif" in compat or b"avis" in compat:
            return ImageFormat("avif", IMAGE_FORMAT_MIME_MAP["avif"])
    if raw.startswith(b"\x00\x00\x01\x00"):
        return ImageFormat("ico", IMAGE_FORMAT_MIME_MAP["ico"])

    # SVG 文本/XML 特征识别（供上层走单独 SVG 安全清洗流程）
    sample = raw[:2048]
    if sample.startswith(b"\xef\xbb\xbf"):
        sample = sample[3:]
    head_low = sample.decode("utf-8", errors="ignore").lstrip().lower()
    if not is_html_like(raw) and "<svg" in head_low[:1024]:
        return ImageFormat("svg", IMAGE_FORMAT_MIME_MAP["svg"])
    return None


def is_html_like(data: bytes) -> bool:
    if not isinstance(data, (bytes, bytearray)):
        return False
    sample = bytes(data[:512])
    for bom in (b"\xef\xbb\xbf", b"\xff\xfe", b"\xfe\xff"):
        if sample.startswith(bom):
            sample = sample[2:] if bom != b"\xef\xbb\xbf" else sample[3:]
            break
    # 兼容 UTF-16 文本中的 NUL 间隔（仅用于前缀 HTML 探测）
    text = sample.decode("latin-1", errors="ignore")
    if "\x00" in text[:32]:
        text = text.replace("\x00", "")
    low = text.lstrip(" \t\r\n\f\v").lower()
    return low.startswith(("<!doctype html", "<!doctype", "<html", "<head", "<body"))


def _svg_policy_error() -> DomainError:
    return DomainError("SVG_UNSAFE", 400, "SVG 含潜在不安全内容，已拒绝本地保存", {"reason": "svgPolicy"})


def _clean_attr_value(canonical_name: str, raw_value: str) -> str:
    v = raw_value.strip()
    low = v.lower()
    if not v or any(ord(ch) < 32 and ch not in "\t\n\r" for ch in v):
        raise _svg_policy_error()
    if "javascript:" in low or "vbscript:" in low or "data:text/html" in low or "expression(" in low:
        raise _svg_policy_error()

    if canonical_name in ("href",):
        if not v.startswith("#") or len(v) < 2:
            raise _svg_policy_error()
        return v

    if canonical_name in ("fill", "stroke"):
        stripped_of_internal = _INTERNAL_URL_REF_RE.sub("", v)
        if "url(" in stripped_of_internal.lower():
            raise _svg_policy_error()
        return v

    if "url(" in low:
        raise _svg_policy_error()

    if canonical_name == "id" and not _ID_SAFE_RE.fullmatch(v):
        raise _svg_policy_error()

    if canonical_name in (
        "points",
        "width",
        "height",
        "x",
        "y",
        "x1",
        "x2",
        "y1",
        "y2",
        "cx",
        "cy",
        "r",
        "rx",
        "ry",
        "offset",
    ):
        if not _NUMERIC_GEOM_RE.fullmatch(v) and canonical_name not in ("width", "height"):
            raise _svg_policy_error()
        if "url" in low or "<" in v or ">" in v:
            raise _svg_policy_error()

    if canonical_name == "d" and any(ch in v for ch in "<>&"):
        raise _svg_policy_error()

    return v


def _local_name(tag: str, is_attr: bool = False) -> tuple[str, bool]:
    if tag.startswith("{"):
        ns, local = tag[1:].split("}", 1)
        if ns == _SVG_NS or ns == "":
            return local, True
        if is_attr and ns in (_XLINK_NS, _XML_NS):
            return local, True
        return local, False
    if ":" in tag:
        prefix, local = tag.split(":", 1)
        if prefix in ("xlink",):
            return local, is_attr
        if prefix in ("svg",):
            return local, not is_attr
        return local, False
    return tag, True


def sanitize_svg_strict(data: bytes) -> bytes:
    """fail-closed：大小预检 → 危险关键字预检 → defusedxml 禁 DTD/实体解析 → 白名单新树重序列化。"""
    if not isinstance(data, (bytes, bytearray)) or len(data) == 0 or len(data) > SVG_MAX_BYTES:
        raise _svg_policy_error()
    raw = bytes(data)
    try:
        text = raw.decode("utf-8", errors="strict")
    except UnicodeDecodeError as exc:
        raise _svg_policy_error() from exc

    low = text.lower()
    for marker in ("<!doctype", "<!entity", "<script", "javascript:", "<foreignobject", "vbscript:"):
        if marker in low:
            raise _svg_policy_error()

    try:
        parsed_root: ET.Element = DET.fromstring(
            text,
            forbid_dtd=True,
            forbid_entities=True,
            forbid_external=True,
        )
    except (ET.ParseError, DefusedXmlException, ValueError, TypeError) as exc:
        raise _svg_policy_error() from exc

    root_local, root_ok = _local_name(str(parsed_root.tag))
    if root_local != "svg" or not root_ok:
        raise _svg_policy_error()

    def build_clean_node(el: ET.Element, is_root: bool) -> ET.Element:
        if not isinstance(el.tag, str):
            # 注释或处理指令节点不进入新树
            return ET.Element("__skip__")
        local, ns_ok = _local_name(el.tag)
        if not ns_ok or local not in ALLOWED_SVG_TAGS or (is_root and local != "svg"):
            raise _svg_policy_error()

        clean_attrs: dict[str, str] = {}
        for attr_key, attr_val in el.attrib.items():
            a_local, a_ns_ok = _local_name(str(attr_key), is_attr=True)
            a_low = a_local.lower()
            if a_low.startswith("on") or not a_ns_ok:
                raise _svg_policy_error()
            if a_low == "href":
                # href 与 xlink:href 统一仅允许内部 # 锚点
                clean_val = _clean_attr_value("href", str(attr_val))
                clean_attrs["href"] = clean_val
                continue
            if a_low not in ALLOWED_SVG_ATTRS:
                raise _svg_policy_error()
            canonical_name = _ATTR_CANONICAL_NAMES[a_low]
            clean_attrs[canonical_name] = _clean_attr_value(canonical_name, str(attr_val))

        if local == "svg":
            clean_attrs.setdefault("xmlns", _SVG_NS)

        node = ET.Element("svg" if is_root else local, clean_attrs)
        for child in list(el):
            child_clean = build_clean_node(child, False)
            if child_clean.tag != "__skip__":
                node.append(child_clean)
        if not is_root and local in ("title", "desc", "text", "tspan"):
            txt = (el.text or "").strip()
            if txt:
                t_low = txt.lower()
                if "<script" in t_low or "javascript:" in t_low:
                    raise _svg_policy_error()
                node.text = txt[:2000]
        elif is_root and local == "svg":
            # 根元素直接文本同样安全截断保留（不含标签）
            txt = (el.text or "").strip()
            if txt and "<" not in txt and ">" not in txt:
                node.text = txt[:1000]
        return node

    clean_root = build_clean_node(parsed_root, True)
    ET.register_namespace("", _SVG_NS)
    try:
        out: bytes = ET.tostring(clean_root, encoding="utf-8", xml_declaration=False)
    except Exception as exc:
        raise _svg_policy_error() from exc
    if not out.startswith(b"<svg"):
        raise _svg_policy_error()
    return out
