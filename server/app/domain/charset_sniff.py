from __future__ import annotations

import codecs
import re
from dataclasses import dataclass, field
from typing import Literal

from charset_normalizer import from_bytes

from app.core.constants import ALLOWED_FORCED_CHARSETS
from app.domain.errors import DomainError

_CHARSET_TYPE = Literal["utf-8", "gb18030", "big5"]

_META_TAG_RE = re.compile(rb"<meta\b[^>]{0,1024}>", re.IGNORECASE)
_CHARSET_ATTR_RE = re.compile(rb"charset\s*=\s*['\"]?\s*([a-zA-Z0-9._-]+)", re.IGNORECASE)
_HEADER_CHARSET_RE = re.compile(r"charset\s*=\s*['\"]?\s*([a-zA-Z0-9._-]+)", re.IGNORECASE)

UTF8_BOM = b"\xef\xbb\xbf"
UTF16_LE_BOM = b"\xff\xfe"
UTF16_BE_BOM = b"\xfe\xff"


@dataclass(frozen=True)
class DecodedHtml:
    text: str
    charset: str
    charset_mode: str
    non_utf8_converted: bool = False
    charset_forced: bool = False
    meta_mismatch: dict[str, str] | None = None  # {used: 实际采用编码, declared: 被覆盖声明编码}
    statistical_fallback: bool = False
    extra: dict[str, object] = field(default_factory=dict)


def _resolve_codec(label: str) -> tuple[str, str] | None:
    """把编码标签归一为 (对外报告规范名, Python 解码 codec 名)；gbk/gb2312 统一按 gb18030 解码并如实标 gb18030。"""
    low = label.strip().strip("\"'").lower()
    if not low:
        return None
    if low in ("gbk", "gb2312"):
        return "gb18030", "gb18030"
    if low in ("utf-8", "utf8"):
        return "utf-8", "utf-8"
    try:
        info = codecs.lookup(low)
    except LookupError:
        return None
    canonical = info.name
    if canonical in ("gbk", "gb2312"):
        return "gb18030", "gb18030"
    return canonical, canonical


def _strict_decode(raw: bytes, codec_for_decode: str, report_name: str) -> str | None:
    try:
        if report_name == "utf-8" and raw.startswith(UTF8_BOM):
            return raw.decode("utf-8-sig", errors="strict")
        text = raw.decode(codec_for_decode, errors="strict")
    except (UnicodeDecodeError, ValueError):
        return None
    if text.startswith("\ufeff") and report_name in ("utf-8", "utf-16"):
        return text.lstrip("\ufeff")
    return text


def sniff_meta_charset_label(raw: bytes) -> str | None:
    """只在前 4096 字节内以字节正则扫描 <meta> 标签 charset 声明（不先全文解码避免乱码自举）。"""
    head = raw[:4096]
    for tag_match in _META_TAG_RE.finditer(head):
        m = _CHARSET_ATTR_RE.search(tag_match.group(0))
        if m:
            return m.group(1).decode("ascii", errors="ignore").strip().lower() or None
    return None


def sniff_header_charset_label(header_content_type: str | None) -> str | None:
    if not header_content_type:
        return None
    m = _HEADER_CHARSET_RE.search(header_content_type)
    return m.group(1).strip().lower() if m else None


def decode_html(
    raw: bytes,
    header_content_type: str | None = None,
    forced_charset: str | None = None,
) -> DecodedHtml:
    """契约 L271–278 六级编码嗅探顺序。

    forced → BOM → meta(前4096字节) → HTTP header charset → utf-8/gb18030/big5 严格 → charset_normalizer 兜底。
    """
    if not isinstance(raw, (bytes, bytearray)):
        raise DomainError("ENCODING_DECODE_FAILED", 422, "待解码内容不是字节流")
    data = bytes(raw)
    meta_label = sniff_meta_charset_label(data)
    header_label = sniff_header_charset_label(header_content_type)
    header_resolved = _resolve_codec(header_label) if header_label else None

    # 1) 手动 forcedCharset（gbk / gb2312 别名按 gb18030 严格解码，返回 charset='gb18030'）
    if forced_charset is not None and str(forced_charset).strip():
        fl = str(forced_charset).strip().lower()
        if fl not in ALLOWED_FORCED_CHARSETS:
            raise DomainError(
                "ENCODING_DECODE_FAILED",
                422,
                f"不支持的手动编码标签：{fl}",
                {"charset": fl},
            )
        resolved = _resolve_codec(fl)
        if resolved is None:
            raise DomainError("ENCODING_DECODE_FAILED", 422, "手动编码不可用", {"charset": fl})
        report_name, py_codec = resolved
        text = _strict_decode(data, py_codec, report_name)
        if text is None:
            raise DomainError(
                "ENCODING_DECODE_FAILED",
                422,
                f"无法按指定编码（{report_name}）严格解码网页内容",
                {"charset": report_name},
            )
        meta_mismatch = None
        if meta_label:
            m_res = _resolve_codec(meta_label)
            if m_res and m_res[0] != report_name:
                meta_mismatch = {"used": report_name, "declared": meta_label}
        return DecodedHtml(
            text=text,
            charset=report_name,
            charset_mode="forced",
            non_utf8_converted=(report_name != "utf-8"),
            charset_forced=True,
            meta_mismatch=meta_mismatch,
        )

    # 2) BOM：UTF-8 BOM 用 utf-8-sig 去 BOM；UTF-16 LE/BE 用 utf-16 解码
    if data.startswith(UTF8_BOM):
        text = _strict_decode(data, "utf-8-sig", "utf-8")
        if text is not None:
            mm = None
            if meta_label:
                m_res = _resolve_codec(meta_label)
                if m_res and m_res[0] != "utf-8":
                    mm = {"used": "utf-8", "declared": meta_label}
            return DecodedHtml(text=text, charset="utf-8", charset_mode="bom", meta_mismatch=mm)
    elif data.startswith(UTF16_LE_BOM) or data.startswith(UTF16_BE_BOM):
        text = _strict_decode(data, "utf-16", "utf-16")
        if text is not None:
            mm = None
            if meta_label:
                m_res = _resolve_codec(meta_label)
                if m_res and m_res[0] != "utf-16":
                    mm = {"used": "utf-16", "declared": meta_label}
            return DecodedHtml(
                text=text,
                charset="utf-16",
                charset_mode="bom",
                non_utf8_converted=True,
                meta_mismatch=mm,
            )

    # 3) 前 4096 字节 <meta> charset：合法 codec 严格尝试；冲突且 meta 解码失败时回退 HTTP charset 并记 meta_mismatch
    if meta_label:
        m_res = _resolve_codec(meta_label)
        if m_res is not None:
            m_report, m_py = m_res
            text = _strict_decode(data, m_py, m_report)
            if text is not None:
                mm = None
                if header_resolved and header_resolved[0] != m_report and header_label:
                    mm = {"used": m_report, "declared": header_label}
                return DecodedHtml(
                    text=text,
                    charset=m_report,
                    charset_mode="meta",
                    non_utf8_converted=(m_report != "utf-8"),
                    meta_mismatch=mm,
                )
            # meta 严格解码失败：若有合法 HTTP header charset 回退 header 并标记 mismatch
            if header_resolved and header_label:
                h_report, h_py = header_resolved
                h_text = _strict_decode(data, h_py, h_report)
                if h_text is not None:
                    return DecodedHtml(
                        text=h_text,
                        charset=h_report,
                        charset_mode="header",
                        non_utf8_converted=(h_report != "utf-8"),
                        meta_mismatch={"used": h_report, "declared": meta_label},
                    )
            # meta 解码失败且无可用 header 时继续向下走 5/6 级兜底

    # 4) HTTP Content-Type charset= 参数：codec 合法时严格尝试（失败继续第 5 级）
    if header_resolved and header_label:
        h_report, h_py = header_resolved
        text = _strict_decode(data, h_py, h_report)
        if text is not None:
            return DecodedHtml(
                text=text,
                charset=h_report,
                charset_mode="header",
                non_utf8_converted=(h_report != "utf-8"),
            )

    # 5) 依次严格尝试 utf-8 → gb18030 → big5（纯 ASCII 在 utf-8 即通过，不会误判 Big5）
    strict_candidates: tuple[_CHARSET_TYPE, ...] = ("utf-8", "gb18030", "big5")
    for codec_name in strict_candidates:
        text = _strict_decode(data, codec_name, codec_name)
        if text is not None:
            return DecodedHtml(
                text=text,
                charset=codec_name,
                charset_mode="strict-list",
                non_utf8_converted=(codec_name != "utf-8"),
            )

    # 6) charset_normalizer 统计探测兜底（仍输出字符串并如实记录统计兜底标志；失败抛 422）
    try:
        best = from_bytes(data).best()
    except Exception:
        best = None
    if best is not None:
        text_best = str(best)
        if text_best:
            enc_label = (best.encoding or "unknown").lower()
            resolved = _resolve_codec(enc_label)
            report_name = resolved[0] if resolved else enc_label
            if report_name in ("gbk", "gb2312"):
                report_name = "gb18030"
            return DecodedHtml(
                text=text_best,
                charset=report_name,
                charset_mode="charset_normalizer",
                non_utf8_converted=(report_name != "utf-8"),
                statistical_fallback=True,
            )

    raise DomainError("ENCODING_DECODE_FAILED", 422, "自动嗅探所有候选编码均无法有效解码网页内容")


__all__ = ["DecodedHtml", "decode_html", "sniff_meta_charset_label", "sniff_header_charset_label"]
