from __future__ import annotations

import pytest

from app.domain.charset_sniff import decode_html, sniff_meta_charset_label
from app.domain.errors import DomainError


def test_level1_forced_gbk_gb2312_alias_and_big5_and_case() -> None:
    raw_gbk = "中文正文：编码测试".encode("gbk")
    d1 = decode_html(raw_gbk, forced_charset="gbk")
    assert d1.text == "中文正文：编码测试" and d1.charset == "gb18030"
    assert d1.charset_mode == "forced" and d1.charset_forced is True and d1.non_utf8_converted is True

    d2 = decode_html(raw_gbk, forced_charset="gb2312")
    assert d2.text == "中文正文：编码测试" and d2.charset == "gb18030"

    d3 = decode_html(raw_gbk, forced_charset="  GBK  ")
    assert d3.charset == "gb18030" and d3.text == "中文正文：编码测试"

    raw_big5 = "繁體中文測試".encode("big5")
    d4 = decode_html(raw_big5, forced_charset="BIG5")
    assert d4.text == "繁體中文測試" and d4.charset == "big5" and d4.non_utf8_converted is True

    utf8_bom_forced = b"\xef\xbb\xbf" + "UTF8正文".encode()
    d5 = decode_html(utf8_bom_forced, forced_charset="utf-8")
    assert d5.text == "UTF8正文" and d5.charset == "utf-8" and d5.non_utf8_converted is False


def test_level1_forced_failure_raises_422_encoding_decode_failed() -> None:
    raw_gbk = "中文正文编码测试".encode("gbk")
    with pytest.raises(DomainError) as ei:
        decode_html(raw_gbk, forced_charset="utf-8")
    assert ei.value.code == "ENCODING_DECODE_FAILED" and ei.value.http_status == 422
    assert ei.value.details.get("charset") == "utf-8"

    with pytest.raises(DomainError) as ei2:
        decode_html(raw_gbk, forced_charset="latin-1")
    assert ei2.value.code == "ENCODING_DECODE_FAILED" and ei2.value.http_status == 422


def test_level2_bom_utf8_sig_and_utf16_le_be() -> None:
    d_u8 = decode_html(b"\xef\xbb\xbf" + "<p>带 BOM 的 UTF8</p>".encode())
    assert d_u8.text == "<p>带 BOM 的 UTF8</p>" and not d_u8.text.startswith("\ufeff")
    assert d_u8.charset == "utf-8" and d_u8.charset_mode == "bom" and d_u8.non_utf8_converted is False

    raw_u16 = "<p>UTF16 中文测试</p>".encode("utf-16")  # 自带 FF FE LE BOM
    d_u16 = decode_html(raw_u16)
    assert d_u16.text == "<p>UTF16 中文测试</p>" and d_u16.charset == "utf-16"
    assert d_u16.charset_mode == "bom" and d_u16.non_utf8_converted is True

    raw_u16be = b"\xfe\xff" + "<p>BE 编码测试</p>".encode("utf-16-be")
    d_be = decode_html(raw_u16be)
    assert d_be.text == "<p>BE 编码测试</p>" and d_be.charset == "utf-16" and d_be.non_utf8_converted is True

    # BOM 优先级高于 meta 声明（BOM utf-8 + 纯 ASCII 正文，meta 声明 gbk → 采用 utf-8 并记录 mismatch）
    pure_ascii_meta_conflict = b'\xef\xbb\xbf<html><head><meta charset="gbk"></head><body>english text</body></html>'
    d_conflict = decode_html(pure_ascii_meta_conflict)
    assert d_conflict.charset == "utf-8" and d_conflict.meta_mismatch is not None
    assert d_conflict.meta_mismatch["used"] == "utf-8" and d_conflict.meta_mismatch["declared"] == "gbk"


def test_level3_meta_charset_and_http_equiv_and_4096_window() -> None:
    html_gbk = '<html><head><meta charset="gb2312"></head><body>中文元信息正文</body></html>'
    d = decode_html(html_gbk.encode("gb18030"), header_content_type="text/html")
    assert "中文元信息正文" in d.text
    assert d.charset == "gb18030" and d.charset_mode == "meta" and d.non_utf8_converted is True

    html_http_equiv = (
        '<html><head><meta http-equiv="Content-Type" content="text/html; charset=gbk"></head>'
        "<body>等价标签编码测试</body></html>"
    )
    d2 = decode_html(html_http_equiv.encode("gb18030"))
    assert "等价标签编码测试" in d2.text and d2.charset == "gb18030" and d2.charset_mode == "meta"

    assert sniff_meta_charset_label(html_http_equiv.encode("utf-8")) == "gbk"
    assert sniff_meta_charset_label("body text charset=gbk 不应误匹配非 meta".encode()) is None

    # meta 出现在 4096 字节之后不参与嗅探：前 4096 填充 HTML 注释，无 meta/header 时走第 5 级 utf-8/gb18030
    pad = "<!--" + ("a" * 5000) + "-->"
    raw_late_meta = (pad + '<meta charset="big5"><p>普通 UTF8 段落</p>').encode("utf-8")
    d3 = decode_html(raw_late_meta)
    assert d3.charset_mode == "strict-list" and d3.charset == "utf-8"


def test_level3_meta_header_mismatch_fallback_and_warning_fields() -> None:
    # UTF-8 字符串 '你好世界，这是一个测试。' 的字节经 gb18030 严格解码必失败（已实测验证）
    body_text = "你好世界，这是一个测试。"
    body_utf8 = body_text.encode("utf-8")
    with pytest.raises(UnicodeDecodeError):
        body_utf8.decode("gb18030")

    raw = ('<html><head><meta charset="gb2312"></head><body>' + body_text + "</body></html>").encode("utf-8")
    # meta gb2312(gb18030) 对整段含 utf-8 中文的原始字节失败 → 回退 header utf-8，并记录 mismatch
    raw_with_meta = raw
    with pytest.raises(UnicodeDecodeError):
        raw_with_meta.decode("gb18030")

    d = decode_html(raw_with_meta, header_content_type="text/html; charset=utf-8")
    assert body_text in d.text
    assert d.charset == "utf-8" and d.charset_mode == "header"
    assert d.meta_mismatch == {"used": "utf-8", "declared": "gb2312"}


def test_level4_http_header_charset_strict_and_fallback_to_level5() -> None:
    raw_gbk = "<p>仅 HTTP 头声明编码</p>".encode("gb18030")
    d = decode_html(raw_gbk, header_content_type="text/html; charset=gbk")
    assert "仅 HTTP 头声明编码" in d.text and d.charset == "gb18030" and d.charset_mode == "header"

    # header 声明 utf-8 但严格解码失败 → 落到第 5 级严格序列 gb18030 成功
    d2 = decode_html(raw_gbk, header_content_type="text/html; charset=utf-8")
    assert "仅 HTTP 头声明编码" in d2.text and d2.charset == "gb18030" and d2.charset_mode == "strict-list"


def test_level5_gbk_no_declaration_strict_sequence() -> None:
    text = "没有任何声明的 GBK 简体中文页面正文"
    raw = text.encode("gbk")
    d = decode_html(raw)
    assert (
        d.text == text and d.charset == "gb18030" and d.charset_mode == "strict-list" and d.non_utf8_converted is True
    )

    # 纯 ASCII 不会被误判 Big5
    ascii_raw = b"<html><body>Hello world ASCII only</body></html>"
    d_a = decode_html(ascii_raw)
    assert d_a.charset == "utf-8" and d_a.charset_mode == "strict-list" and d_a.text == ascii_raw.decode("ascii")


def test_level6_charset_normalizer_fallback_nonempty() -> None:
    raw_cp1252 = "Café naïve résumé — voilà".encode("cp1252")
    for enc in ("utf-8", "gb18030", "big5"):
        with pytest.raises(UnicodeDecodeError):
            raw_cp1252.decode(enc)
    d = decode_html(raw_cp1252)
    assert d.charset_mode == "charset_normalizer" and d.statistical_fallback is True
    assert isinstance(d.text, str) and "Caf" in d.text and len(d.text) > 10
