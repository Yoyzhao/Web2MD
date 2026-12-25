from __future__ import annotations

import email.policy
import io
import zipfile
from email.generator import BytesGenerator
from email.message import EmailMessage
from urllib.parse import urljoin

import pytest

from app.core.constants import ZIP_MAX_ENTRIES, ZIP_MAX_UNCOMPRESSED_BYTES
from app.domain.archive_rules import (
    HtmlCandidate,
    check_zip_entry_count,
    copy_zip_entry_stream,
    ensure_zip_security,
    inspect_zip_entry,
    map_resource_disk_name,
    select_main_html,
)
from app.domain.errors import DomainError
from app.domain.mhtml_parser import parse_mhtml_parts

_TEXT_HTML = (
    "<!DOCTYPE html><html><head><title>主页面标题</title></head>"
    "<body><p>中文正文内容</p><img src='img/中.png'></body></html>"
)


def make_zip_bytes(files: dict[str, bytes], compression: int = zipfile.ZIP_DEFLATED) -> bytes:
    buf = io.BytesIO()
    with zipfile.ZipFile(buf, "w", compression=compression) as zf:
        for name, content in files.items():
            zf.writestr(name, content)
    return buf.getvalue()


@pytest.mark.parametrize(
    ("entry_name", "expected_code"),
    [
        ("../evil.html", "ZIP_SLIP_DETECTED"),
        ("sub/../../evil.html", "ZIP_SLIP_DETECTED"),
        ("sub\\..\\evil.html", "ZIP_SLIP_DETECTED"),
        ("/abs/evil.html", "ZIP_SLIP_DETECTED"),
        ("//server/share/evil.html", "ZIP_SLIP_DETECTED"),
        ("\\\\server\\share\\evil.html", "ZIP_SLIP_DETECTED"),
        ("C:/evil.html", "ZIP_SLIP_DETECTED"),
        ("c:evil.html", "ZIP_SLIP_DETECTED"),
        ("img.png:ads.txt", "ZIP_SLIP_DETECTED"),
    ],
)
def test_zip_slip_paths_rejected(entry_name: str, expected_code: str) -> None:
    zi = zipfile.ZipInfo(entry_name)
    decision = inspect_zip_entry(zi)
    assert decision.action == "reject" and decision.reason_code == expected_code
    with pytest.raises(DomainError) as ei:
        ensure_zip_security(zi)
    assert ei.value.code == expected_code and ei.value.http_status == 400
    assert "C:" not in str(ei.value.message)


def test_zip_symlink_and_encrypted_and_directory_decisions() -> None:
    zi_link = zipfile.ZipInfo("link.png")
    zi_link.external_attr = (0o120777 << 16) | 0o777
    d_link = inspect_zip_entry(zi_link)
    assert d_link.action == "reject" and d_link.reason_code == "ZIP_SLIP_DETECTED"
    with pytest.raises(DomainError) as esym:
        ensure_zip_security(zi_link)
    assert esym.value.code == "ZIP_SLIP_DETECTED" and esym.value.http_status == 400

    zi_enc = zipfile.ZipInfo("secret.html")
    zi_enc.flag_bits = 0x1
    d_enc = inspect_zip_entry(zi_enc)
    assert d_enc.action == "reject" and d_enc.reason_code == "ZIP_ENCRYPTED"
    with pytest.raises(DomainError) as eenc:
        ensure_zip_security(zi_enc)
    assert eenc.value.code == "ZIP_ENCRYPTED" and eenc.value.http_status == 400

    zi_dir = zipfile.ZipInfo("folder/")
    d_dir = inspect_zip_entry(zi_dir)
    assert d_dir.action == "skip" and d_dir.is_dir and d_dir.allowed

    zi_ok = zipfile.ZipInfo("sub\\page.html")
    d_ok = ensure_zip_security(zi_ok)
    assert d_ok.action == "extract" and d_ok.normalized_path == "sub/page.html"


class _DiscardingSink:
    def __init__(self) -> None:
        self.count = 0

    def write(self, data: bytes) -> int:
        self.count += len(data)
        return len(data)


def _make_forged_size_info(real: zipfile.ZipInfo, fake_size: int) -> zipfile.ZipInfo:
    zi = zipfile.ZipInfo(real.filename, real.date_time)
    zi.compress_type = real.compress_type
    zi.flag_bits = real.flag_bits
    zi.external_attr = real.external_attr
    zi.create_system = real.create_system
    zi.CRC = real.CRC
    zi.compress_size = real.compress_size
    zi.header_offset = real.header_offset
    zi.file_size = fake_size
    return zi


def test_zip_forged_file_size_and_real_stream_over_50mb_aborted() -> None:
    # 1) 虚增 file_size=10^9：本模块不按 file_size 预拒，按流真实字节判定（正常 1KB 成功写出）
    small_real = b"hello-web2md-" * 80  # 1040 字节
    small_zip = make_zip_bytes({"ok.html": small_real})
    with zipfile.ZipFile(io.BytesIO(small_zip), "r") as zf_small:
        proxied = _make_forged_size_info(zf_small.getinfo("ok.html"), 10**9)
        out_ok = io.BytesIO()
        written = copy_zip_entry_stream(zf_small, proxied, out_ok, max_bytes=1024 * 1024)
        assert written == len(small_real) and out_ok.getvalue() == small_real

        # 2) 真实流超 max_bytes：按流块计数立即中止
        sink_limit = _DiscardingSink()
        with pytest.raises(DomainError) as elimit:
            copy_zip_entry_stream(zf_small, zf_small.getinfo("ok.html"), sink_limit, max_bytes=512)
        assert elimit.value.code == "ZIP_LIMIT_EXCEEDED" and elimit.value.http_status == 400
        assert sink_limit.count <= 512  # 超限块先判后写，不写入目标流

    # 3) 真实 52MB 流超契约 50MB 上限中止（压缩后仅几十 KB，证明非看压缩大小）
    raw_zip = make_zip_bytes({"big.bin": b"\x00" * (52 * 1024 * 1024)})
    assert len(raw_zip) < 1024 * 1024
    with zipfile.ZipFile(io.BytesIO(raw_zip), "r") as zf:
        sink = _DiscardingSink()
        with pytest.raises(DomainError) as ei:
            copy_zip_entry_stream(zf, zf.getinfo("big.bin"), sink, max_bytes=ZIP_MAX_UNCOMPRESSED_BYTES)
        assert ei.value.code == "ZIP_LIMIT_EXCEEDED" and ei.value.http_status == 400
        assert ei.value.details.get("limit") == "zipTotalBytes"
        assert ZIP_MAX_UNCOMPRESSED_BYTES - 256 * 1024 < sink.count <= ZIP_MAX_UNCOMPRESSED_BYTES

    # 正常条目流式复制字节精确
    ok_zip = make_zip_bytes({"index.html": _TEXT_HTML.encode("utf-8")})
    with zipfile.ZipFile(io.BytesIO(ok_zip), "r") as zf2:
        out = io.BytesIO()
        n = copy_zip_entry_stream(zf2, zf2.getinfo("index.html"), out)
        assert n == len(_TEXT_HTML.encode("utf-8")) and out.getvalue() == _TEXT_HTML.encode("utf-8")


def test_zip_entry_count_limit_and_no_html_and_crc_corrupt() -> None:
    check_zip_entry_count(ZIP_MAX_ENTRIES)
    with pytest.raises(DomainError) as ec:
        check_zip_entry_count(ZIP_MAX_ENTRIES + 1)
    assert ec.value.code == "ZIP_LIMIT_EXCEEDED" and ec.value.http_status == 400
    assert ec.value.details.get("limit") == "zipEntries"

    with pytest.raises(DomainError) as eno:
        select_main_html([], "empty")
    assert eno.value.code == "ZIP_NO_HTML" and eno.value.http_status == 400

    # CRC 破坏（STORED 无压缩直接改数据区一字节）
    content = b"0123456789abcdef" * 256
    bad_zip = bytearray(make_zip_bytes({"index.html": content}, compression=zipfile.ZIP_STORED))
    pos = bytes(bad_zip).find(content[:16])
    assert pos > 0
    bad_zip[pos + 3] ^= 0xFF
    with zipfile.ZipFile(io.BytesIO(bytes(bad_zip)), "r") as zf:
        with pytest.raises(DomainError) as ecrc:
            copy_zip_entry_stream(zf, zf.getinfo("index.html"), io.BytesIO())
        assert ecrc.value.code == "ZIP_CORRUPT" and ecrc.value.http_status == 400


def test_select_main_html_priority_and_fallback_fields() -> None:
    # ① 根目录优先于同名子目录与正文大者
    r1 = select_main_html(
        [
            HtmlCandidate("assets/main.html", 99999),
            HtmlCandidate("blog.html", 500),
            HtmlCandidate("sub/page.html", 100000),
        ],
        "main",
    )
    assert r1.selected == "blog.html" and r1.multiple_candidates and len(r1.candidates) == 3

    # ② 非根情况下与 zip_stem 同名优先（大小写不敏感）
    r2 = select_main_html(
        [HtmlCandidate("pages/MYSITE.html", 50), HtmlCandidate("articles/other.html", 99999)],
        "mysite",
    )
    assert r2.selected == "pages/MYSITE.html" and r2.multiple_candidates

    # ③ 不在 _files/files 资源目录下且正文文本量大者优先于 _files 内 HTML；同优先级文本量相等字典序最小
    r3 = select_main_html(
        [
            HtmlCandidate("index_files/extra.html", 99999),
            HtmlCandidate("docs/b-small.html", 200),
            HtmlCandidate("articles/a-large.html", 5000),
            HtmlCandidate("__MACOSX/ignored.html", 1),
        ],
        "bundle",
    )
    assert r3.selected == "articles/a-large.html"
    assert "__MACOSX/ignored.html" not in r3.candidates

    r4 = select_main_html([HtmlCandidate("sub/b.html", 10), HtmlCandidate("sub/a.html", 10)], "none")
    assert r4.selected == "sub/a.html"
    r5 = select_main_html([HtmlCandidate("files/only.html", 10)], "none")
    assert r5.selected == "files/only.html" and not r5.multiple_candidates


def test_map_resource_disk_name_safe_ascii() -> None:
    assert map_resource_disk_name(1, "a1b2c3d4e5f6", "image", "png") == "res-001-a1b2c3d4.png"
    n2 = map_resource_disk_name(12, "ABCDEF12", "stylesheet", ".css")
    assert n2 == "res-012-abcdef12.css"
    n3 = map_resource_disk_name(3, "1234", "image", "html")
    assert n3.endswith(".bin") and n3.startswith("res-003-")
    for name in (n2, n3):
        assert all(ch.isalnum() or ch in ".-_" for ch in name) and not name.startswith(".")


def build_related_mhtml() -> bytes:
    root = EmailMessage(policy=email.policy.default)
    root.make_related()
    root.set_param("start", "<root-html>")
    root["Content-Location"] = "https://example.com/post/1.html"

    html_part = EmailMessage(policy=email.policy.default)
    raw_html_text = (
        "<!DOCTYPE html><html><head><meta charset='utf-8'><title>中文测试页</title></head><body>"
        "<p>中文QP正文测试行软换行测试</p><img src='cid:img1'><img src='img/%E4%B8%AD.png'>"
        "<img src='cid:photo2'><img src='cid:missing-cid'><img src='missing_dir/missing.png'>"
        "<img src='https://cdn.ext.test/online.png'><a href='about.html'>关于</a></body></html>"
    )
    html_part.set_content(raw_html_text, subtype="html", cte="quoted-printable", charset="utf-8")
    html_part["Content-Location"] = "https://example.com/post/1.html"
    html_part["Content-ID"] = "<root-html>"

    png_bytes = b"\x89PNG\r\n\x1a\n" + b"\x00\x01\x02\x03" * 20
    img1 = EmailMessage(policy=email.policy.default)
    img1.set_content(png_bytes, maintype="image", subtype="png", cte="base64")
    img1["Content-Location"] = "img/%E4%B8%AD.png"
    img1["Content-ID"] = "<img1>"

    jpg_bytes = b"\xff\xd8\xff\xe0" + b"\x11\x22\x33\x44" * 16
    img2 = EmailMessage(policy=email.policy.default)
    img2.set_content(jpg_bytes, maintype="image", subtype="jpeg", cte="base64")
    img2["Content-ID"] = "<photo2>"

    css_part = EmailMessage(policy=email.policy.default)
    css_bytes = b"body { color: #333; }\n"
    css_part.set_content(css_bytes.decode("ascii"), subtype="css", cte="quoted-printable")
    css_part["Content-Location"] = "styles/main.css"

    font_part = EmailMessage(policy=email.policy.default)
    font_bytes = b"wOF2" + bytes(range(32))
    font_part.set_content(font_bytes, maintype="font", subtype="woff2", cte="base64")
    font_part["Content-Location"] = "fonts/f.woff2"

    html_attachment = EmailMessage(policy=email.policy.default)
    html_attachment.set_content("<p>iframe sub html</p>", subtype="html", cte="quoted-printable")
    html_attachment["Content-Location"] = "frames/sub.html"

    root.set_payload([html_part, img1, img2, css_part, font_part, html_attachment])

    buf = io.BytesIO()
    BytesGenerator(buf, policy=email.policy.default, mangle_from_=False).flatten(root)
    return buf.getvalue()


def test_mhtml_qp_base64_decode_alias_index_and_unmapped_count() -> None:
    raw = build_related_mhtml()
    result = parse_mhtml_parts(raw)
    assert result.base_url == "https://example.com/post/1.html"
    assert result.html_bytes.startswith(b"<!DOCTYPE html>")
    assert "中文QP正文测试行软换行测试".encode() in result.html_bytes

    # 非主 HTML 的 image/*、text/css、font/* 被收录（不含 sub.html）
    ctypes = sorted(p.content_type for p in result.resources)
    assert ctypes == ["font/woff2", "image/jpeg", "image/png", "text/css"]

    # 原始 Content-Location（含百分号编码与解码后）、绝对化 urljoin、cid: 与裸 ID 多别名均命中同一资源
    r_percent = result.resolve_ref("img/%E4%B8%AD.png")
    r_unquoted = result.resolve_ref("img/中.png")
    assert r_percent is not None and r_percent is r_unquoted
    abs_alias = urljoin("https://example.com/post/1.html", "img/%E4%B8%AD.png")
    assert result.resolve_ref(abs_alias) is r_percent

    # 通过 HTML 中实际出现的引用也命中
    r_cid = result.resolve_ref("cid:img1")
    assert r_cid is r_percent  # 因 cid:img1 的 Content-ID 属于 img1，且 img1 的 CL 为 img/%E4%B8%AD.png

    r_photo = result.resolve_ref("cid:photo2")
    assert r_photo is not None and result.resolve_ref("photo2") is r_photo
    assert r_photo.data.startswith(b"\xff\xd8\xff")
    assert result.resolve_ref("styles/main.css") is not None

    # 未映射统计：仅 cid:missing-cid 与 missing_dir/missing.png 两项未命中（http 外链与 <a> 不计入）
    assert result.unmapped_count == 2


def test_mhtml_non_multipart_and_missing_html_and_limits() -> None:
    with pytest.raises(DomainError) as e1:
        parse_mhtml_parts(b"<!DOCTYPE html><html><body>plain html</body></html>")
    assert e1.value.code == "MHTML_CORRUPT" and e1.value.http_status == 400

    # 仅有图片无 text/html 部件
    root = EmailMessage(policy=email.policy.default)
    root.set_type("multipart/related")
    p = EmailMessage(policy=email.policy.default)
    p.set_content(b"\x89PNG\r\n\x1a\n1234", maintype="image", subtype="png")
    root.set_payload([p])
    only_img = root.as_bytes(policy=email.policy.default)
    with pytest.raises(DomainError) as e2:
        parse_mhtml_parts(only_img)
    assert e2.value.code == "MHTML_NO_HTML" and e2.value.http_status == 400

    # 部件数 >5000：直接拼接原始 MIME 字节确保高效构造
    parts_blocks = [
        f"--b\r\nContent-Type: image/png\r\nContent-ID: <i{i}>\r\nContent-Transfer-Encoding: base64\r\n\r\nAAAA\r\n"
        for i in range(5001)
    ]
    html_hdr = b"--b\r\nContent-Type: text/html\r\n\r\n<html><body>ok</body></html>\r\n"
    body_bytes = "".join(parts_blocks).encode("ascii")
    huge_raw = (
        b"Content-Type: multipart/related; boundary=b\r\nMIME-Version: 1.0\r\n\r\n"
        + html_hdr
        + body_bytes
        + b"--b--\r\n"
    )
    with pytest.raises(DomainError) as e3:
        parse_mhtml_parts(huge_raw)
    assert e3.value.code == "MHTML_CORRUPT" and e3.value.http_status == 400

    # 嵌套深度 >10
    body = b"Content-Type: text/html\r\n\r\n<html><body>nested</body></html>\r\n"
    for level in range(11, 0, -1):
        hdr = f"--m{level}\r\n".encode("ascii")
        end = f"--m{level}--\r\n".encode("ascii")
        ctype_hdr = f"Content-Type: multipart/related; boundary=m{level}\r\n\r\n".encode("ascii")
        body = ctype_hdr + hdr + body + end
    outer = b"Content-Type: multipart/related; boundary=m0\r\n\r\n--m0\r\n" + body + b"--m0--\r\n"
    with pytest.raises(DomainError) as e4:
        parse_mhtml_parts(outer)
    assert e4.value.code == "MHTML_CORRUPT"
