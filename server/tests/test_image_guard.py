from __future__ import annotations

import pytest

from app.core.constants import IMAGE_FORMAT_MIME_MAP, SVG_MAX_BYTES
from app.domain.errors import DomainError
from app.domain.image_guard import detect_image_format, is_html_like, sanitize_svg_strict


@pytest.mark.parametrize(
    ("sample", "expected_ext"),
    [
        (b"\xff\xd8\xff\xe0\x00\x10JFIF", "jpg"),
        (b"\x89PNG\r\n\x1a\n\x00\x00\x00\rIHDR", "png"),
        (b"GIF89a\x01\x00\x01\x00", "gif"),
        (b"GIF87a\x01\x00\x01\x00", "gif"),
        (b"RIFF\x24\x00\x00\x00WEBPVP8 ", "webp"),
        (b"BM\x36\x00\x00\x00\x00\x00", "bmp"),
        (b"\x00\x00\x00\x18ftypavif\x00\x00\x00\x00avifmif1", "avif"),
        (b"\x00\x00\x00\x18ftypmif1\x00\x00\x00\x00avif", "avif"),
        (b"\x00\x00\x01\x00\x01\x00\x10\x10", "ico"),
    ],
)
def test_magic_signatures_for_bitmap_formats(sample: bytes, expected_ext: str) -> None:
    fmt = detect_image_format(sample)
    assert fmt is not None and fmt.ext == expected_ext
    assert fmt.mime == IMAGE_FORMAT_MIME_MAP[expected_ext]


def test_svg_detection_html_detection_and_truncated_rejection() -> None:
    assert is_html_like(b"<html><body>hi</body></html>") is True
    assert is_html_like(b"\xef\xbb\xbf  \r\n<!DOCTYPE HTML><html>") is True
    assert is_html_like(b"\n\t<head><title>x</title></head>") is True
    assert is_html_like(b"\xff\xfe<\x00h\x00t\x00m\x00l\x00") is True
    assert is_html_like(b"\xff\xd8\xff\xe0image") is False

    # 防盗链 HTML 假图：is_html_like=True 且 detect_image_format 不为 svg/png
    html_fake = b"\xef\xbb\xbf<html><body>403 Forbidden</body></html>"
    assert is_html_like(html_fake) and detect_image_format(html_fake) is None

    svg_sample = b"<?xml version='1.0'?>\n<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 10 10'></svg>"
    fmt_svg = detect_image_format(svg_sample)
    assert fmt_svg is not None and fmt_svg.ext == "svg" and fmt_svg.mime == "image/svg+xml"

    # 截断头或随机二进制不识别
    assert detect_image_format(b"") is None
    assert detect_image_format(b"\x00\xff\xfe\x80random") is None


def test_safe_svg_rebuilt_tree_is_clean_serialized_svg() -> None:
    safe_svg = (
        "<?xml version='1.0' encoding='utf-8'?>\n<!-- 注释应被丢弃 -->"
        "<svg xmlns='http://www.w3.org/2000/svg' width='100' height='50' viewBox='0 0 100 50'>"
        "<defs><linearGradient id='grad1'><stop offset='0%' stop-color='#ff0000'/>"
        "<stop offset='100%' stop-color='#0000ff'/></linearGradient></defs>"
        "<g transform='translate(5,5)'><rect x='1' y='1' width='40' height='20' fill='url(#grad1)' stroke='#000'/>"
        "<circle cx='60' cy='20' r='8' fill='#00ff00'/><path d='M0 0 L10 10 Z'/></g>"
        "<title>图标标题</title><desc>说明文字</desc></svg>"
    ).encode()
    out = sanitize_svg_strict(safe_svg)
    assert isinstance(out, bytes) and out.startswith(b"<svg")
    assert b"xmlns=" in out and b"ns0:" not in out
    assert b"<!--" not in out and b"<?xml" not in out
    assert b"linearGradient" in out and b"grad1" in out and "图标标题".encode() in out
    # 可再次解析（幂等性）
    out2 = sanitize_svg_strict(out)
    assert out2.startswith(b"<svg") and len(out2) >= len(out) - 16


@pytest.mark.parametrize(
    "evil_svg",
    [
        b"<svg xmlns='http://www.w3.org/2000/svg'><script>alert(1)</script></svg>",
        b"<svg xmlns='http://www.w3.org/2000/svg' onload='alert(1)'><rect width='10' height='10'/></svg>",
        b"<svg xmlns='http://www.w3.org/2000/svg'><a href='javascript:alert(1)'><text>x</text></a></svg>",
        b"<svg xmlns='http://www.w3.org/2000/svg' xmlns:xlink='http://www.w3.org/1999/xlink' "
        b"xlink:href='javascript:alert(1)'/>",
        b"<svg xmlns='http://www.w3.org/2000/svg'><foreignObject><body>evil</body></foreignObject></svg>",
        b"<!DOCTYPE svg [<!ENTITY xxe SYSTEM 'file:///C:/Windows/win.ini'>]>"
        b"<svg xmlns='http://www.w3.org/2000/svg'><text>&xxe;</text></svg>",
        b"<svg xmlns='http://www.w3.org/2000/svg'><rect width='10' height='10' fill='url(https://evil.example/leak)'/></svg>",
        b"<svg xmlns='http://www.w3.org/2000/svg'><rect width='10' height='10' style='background:url(http://evil.example/x)'/></svg>",
        b"<svg xmlns='http://www.w3.org/2000/svg'><rect width='10' height='10' fill='&#x6a;avascript:alert(1)'/></svg>",
        b"<svg xmlns='http://www.w3.org/2000/svg' xmlns:xhtml='http://www.w3.org/1999/xhtml'><xhtml:script>alert(1)</xhtml:script></svg>",
        b"<svg xmlns='http://www.w3.org/2000/svg'><animate attributeName='href' values='javascript:alert(1)'/></svg>",
    ],
)
def test_malicious_svg_fail_closed_rejected(evil_svg: bytes) -> None:
    with pytest.raises(DomainError) as ei:
        sanitize_svg_strict(evil_svg)
    assert ei.value.code == "SVG_UNSAFE"
    assert "win.ini" not in str(ei.value.message) and "win.ini" not in str(ei.value.details)
    assert "[extensions]" not in str(ei.value.message)


def test_svg_oversize_and_malformed_and_non_svg_root_rejected() -> None:
    oversized = b"<svg xmlns='http://www.w3.org/2000/svg'>" + b" " * SVG_MAX_BYTES + b"</svg>"
    with pytest.raises(DomainError) as e1:
        sanitize_svg_strict(oversized)
    assert e1.value.code == "SVG_UNSAFE"

    for bad in (b"", b"<svg", b"<html><body>x</body></html>", b"\xff\xfe\x80bad", b"plain text"):
        with pytest.raises(DomainError) as e2:
            sanitize_svg_strict(bad)
        assert e2.value.code == "SVG_UNSAFE"

    # 外部 href 在非 script 标签上同样拒绝（仅允许 # 内部引用）
    with pytest.raises(DomainError) as e3:
        sanitize_svg_strict(b"<svg xmlns='http://www.w3.org/2000/svg'><image href='https://evil.test/x.png'/></svg>")
    assert e3.value.code == "SVG_UNSAFE"
