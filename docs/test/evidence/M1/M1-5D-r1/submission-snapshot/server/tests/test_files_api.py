from __future__ import annotations

import asyncio
import io
import zipfile
from collections.abc import AsyncIterator
from email.message import EmailMessage
from pathlib import Path
from typing import Any

import httpx
import pytest
import pytest_asyncio

from app.api.deps import get_temp_store
from app.core.config import Settings, get_settings
from app.core.constants import IMAGE_SINGLE_MAX_BYTES, WARNING_ITEM_CODES
from app.main import app
from app.services import file_parse_service
from app.services.temp_store import TempStore

PNG_A = b"\x89PNG\r\n\x1a\n" + b"A" * 64
PNG_B = b"\x89PNG\r\n\x1a\n" + b"B" * 80
JPG_C = b"\xff\xd8\xff\xe0" + b"C" * 60
EXPECTED_EMBEDDED_KEYS = {"resourceId", "kind", "refs", "resolvedUrl", "previewUrl", "mimeType", "byteSize"}


def make_zip(files: dict[str, bytes]) -> bytes:
    buf = io.BytesIO()
    with zipfile.ZipFile(buf, "w", compression=zipfile.ZIP_DEFLATED) as zf:
        for k, v in files.items():
            zf.writestr(k, v)
    return buf.getvalue()


def assert_error_envelope(resp: httpx.Response, code: str) -> dict[str, Any]:
    body = resp.json()
    assert set(body.keys()) == {"error"}
    err = body["error"]
    assert set(err.keys()) == {"code", "message", "details", "requestId"}
    assert err["code"] == code
    assert isinstance(err["details"], dict)
    assert isinstance(err["requestId"], str) and err["requestId"]
    assert resp.headers.get("x-request-id") == err["requestId"]
    assert resp.headers.get("cache-control") == "no-store"
    assert resp.headers.get("x-content-type-options") == "nosniff"
    return err


@pytest_asyncio.fixture
async def file_client(tmp_path: Path) -> AsyncIterator[tuple[httpx.AsyncClient, TempStore, Path]]:
    temp_root = tmp_path / "w2m-store-root"
    settings = Settings(temp_dir=temp_root)
    store = TempStore(settings)
    app.dependency_overrides[get_temp_store] = lambda: store
    app.dependency_overrides[get_settings] = lambda: settings
    transport = httpx.ASGITransport(app=app, raise_app_exceptions=False)
    async with httpx.AsyncClient(transport=transport, base_url="http://test") as client:
        try:
            yield client, store, temp_root
        finally:
            app.dependency_overrides.pop(get_temp_store, None)
            app.dependency_overrides.pop(get_settings, None)
            await store.close()


def _assert_store_root_clean(root: Path) -> None:
    if root.exists():
        leftovers = [p for p in root.rglob("*") if p.exists()]
        assert leftovers == [], f"失败/取消后临时根存在残留: {leftovers}"


@pytest.mark.asyncio
async def test_html_base_priority_and_no_base_and_gbk_charset(
    file_client: tuple[httpx.AsyncClient, TempStore, Path],
) -> None:
    client, _store, _root = file_client
    html_all = (
        "<!DOCTYPE html><html><head><meta charset='utf-8'><title>优先级测试页</title>"
        "<link rel='canonical' href='https://canon.example/a.html'>"
        "<meta property='og:url' content='https://og.example/b.html'>"
        "</head><body><!-- saved from url=(29)https://saved.example/c.html -->"
        "<article><p>正文</p></article></body></html>"
    ).encode()
    r = await client.post("/api/v1/files/parse", files={"file": ("page.html", html_all)})
    assert r.status_code == 200, r.text
    body = r.json()
    assert body["sourceType"] == "html" and body["charset"] == "utf-8"
    assert body["title"] == "优先级测试页"
    assert body["baseUrl"] == "https://canon.example/a.html"
    assert body["resources"] == [] and len(body["resourceSetId"]) == 32

    # 无 canonical 时取 og:url（.html 模式 og 在 comment 前）
    html_og_comment = (
        "<html><head><meta property='og:url' content='https://og.example/only.html'></head>"
        "<body><!-- saved from url=(29)https://saved.example/c.html --><p>正文</p></body></html>"
    ).encode()
    r2 = await client.post("/api/v1/files/parse", files={"file": ("page.html", html_og_comment)})
    assert r2.status_code == 200 and r2.json()["baseUrl"] == "https://og.example/only.html"

    # ZIP 模式优先级：saved from url 注释 > canonical > og:url
    zip_html = (
        "<!DOCTYPE html><html><head><link rel='canonical' href='https://canon.example/zip.html'>"
        "<meta property='og:url' content='https://og.example/zip.html'></head>"
        "<body><!-- saved from url=(35)https://saved.example/zip-comment.html --><p>ZIP正文</p></body></html>"
    ).encode()
    z = make_zip({"index.html": zip_html})
    rz = await client.post("/api/v1/files/parse", files={"file": ("mysite.zip", z)})
    assert rz.status_code == 200 and rz.json()["sourceType"] == "zip"
    assert rz.json()["baseUrl"] == "https://saved.example/zip-comment.html"

    # 全无任何来源线索 -> baseUrl == '' 且 warnings 含 NO_BASE_URL（无伪造地址）
    z2 = make_zip({"index.html": b"<html><body><p>no base hints</p></body></html>"})
    rz2 = await client.post("/api/v1/files/parse", files={"file": ("plain.zip", z2)})
    bz2 = rz2.json()
    assert bz2["baseUrl"] == ""
    codes = [w["code"] for w in bz2["warnings"]]
    assert "NO_BASE_URL" in codes
    assert all(c in WARNING_ITEM_CODES for c in codes)

    # GBK 编码 .htm 归 'html' 且 charset 如实 gb18030 + NON_UTF8_CONVERTED
    gbk_text = (
        "<html><head><meta charset='gb2312'><title>中文标题</title></head><body><p>中文内容段落</p></body></html>"
    )
    gbk_html = gbk_text.encode("gbk")
    rg = await client.post("/api/v1/files/parse", files={"file": ("legacy.htm", gbk_html)})
    assert rg.status_code == 200
    bg = rg.json()
    assert bg["sourceType"] == "html" and bg["charset"] == "gb18030"
    assert "中文内容段落" in bg["html"] and bg["title"] == "中文标题"
    assert any(w["code"] == "NON_UTF8_CONVERTED" for w in bg["warnings"])


@pytest.mark.asyncio
async def test_empty_file_400_forced_charset_422_and_type_415(
    file_client: tuple[httpx.AsyncClient, TempStore, Path],
) -> None:
    client, _store, root = file_client
    for fname in ("empty.html", "empty.zip"):
        r = await client.post("/api/v1/files/parse", files={"file": (fname, b"")})
        assert r.status_code == 400, f"0 字节必须 HTTP 400: {r.status_code} {r.text}"
        err = assert_error_envelope(r, "INVALID_PARAMS")
        assert err["message"] == "上传的文件为空（0 字节）"
        assert err["details"].get("reason") == "EMPTY_FILE" and err["details"].get("byteSize") == 0

    r_bad_cs = await client.post(
        "/api/v1/files/parse",
        files={"file": ("a.html", b"<html><body>ok</body></html>")},
        data={"forcedCharset": "shift_jis"},
    )
    assert r_bad_cs.status_code == 422
    eb = assert_error_envelope(r_bad_cs, "INVALID_PARAMS")
    assert isinstance(eb["details"].get("issues"), list) and eb["details"]["issues"][0]["path"] == "forcedCharset"

    # 未知多余表单字段与重复 forcedCharset
    r_extra = await client.post(
        "/api/v1/files/parse",
        files={"file": ("a.html", b"<html>ok</html>")},
        data={"extraUnknown": "1"},
    )
    assert r_extra.status_code == 422 and r_extra.json()["error"]["code"] == "INVALID_PARAMS"
    r_dup = await client.post(
        "/api/v1/files/parse",
        files=[
            ("file", ("a.html", b"<html>ok</html>")),
            ("forcedCharset", (None, "gbk")),
            ("forcedCharset", (None, "big5")),
        ],
    )
    assert r_dup.status_code == 422 and r_dup.json()["error"]["code"] == "INVALID_PARAMS"

    # 非白名单扩展名与 %PDF- 改名 .zip
    r_pdf = await client.post("/api/v1/files/parse", files={"file": ("x.pdf", b"%PDF-1.7\nabc")})
    assert r_pdf.status_code == 415 and assert_error_envelope(r_pdf, "UNSUPPORTED_FILE_TYPE")
    r_fake_zip = await client.post("/api/v1/files/parse", files={"file": ("fake.zip", b"%PDF-1.4 not zip")})
    assert r_fake_zip.status_code == 415 and assert_error_envelope(r_fake_zip, "UNSUPPORTED_FILE_TYPE")

    # 超 20MB 上传 413（不信自报 Content-Length/UploadFile.size，流式计数超限即删）
    big = b"x" * (20 * 1024 * 1024 + 128)
    r_big = await client.post("/api/v1/files/parse", files={"file": ("huge.html", big)})
    assert r_big.status_code == 413 and assert_error_envelope(r_big, "PAYLOAD_TOO_LARGE")
    _assert_store_root_clean(root)


@pytest.mark.asyncio
async def test_zip_resources_refs_resolved_fallback_and_api5_ready(
    file_client: tuple[httpx.AsyncClient, TempStore, Path],
) -> None:
    client, store, _root = file_client
    html = (
        "<!DOCTYPE html><html><head><meta charset='utf-8'><title>ZIP页</title></head><body>"
        "<!-- saved from url=(32)https://example.com/post/page.html -->"
        "<article><h1>标题</h1><img src='./mysite_files/a.png'><img src='mysite_files/b.jpg?x=1'>"
        "<img src='fake.png'></article></body></html>"
    ).encode()
    z = make_zip(
        {
            "index.html": b"<p>other candidate</p>",
            "blog.html": html,
            "mysite_files/a.png": PNG_A,
            "mysite_files/b.jpg": JPG_C,
            "mysite_files/fake.png": b"<!DOCTYPE html><html>not image</html>",
            "__MACOSX/._junk.html": b"junk",
        }
    )
    r = await client.post("/api/v1/files/parse", files={"file": ("mysite.zip", z)})
    assert r.status_code == 200, r.text
    body = r.json()
    assert body["sourceType"] == "zip"
    assert body["baseUrl"] == "https://example.com/post/page.html"
    assert body["title"] == "ZIP页"
    # 根目录 blog.html 优先于子目录；此处根目录有 blog.html 与 index.html 两个候选 -> 有回退警告且字典序最小 blog.html
    fallback = [w for w in body["warnings"] if w["code"] == "ZIP_MAIN_HTML_FALLBACK"]
    assert len(fallback) == 1
    assert fallback[0]["details"]["selected"] == "blog.html"
    assert all(not p.startswith("/") and ".." not in p for p in fallback[0]["details"]["candidates"])

    resources = body["resources"]
    kinds_mimes = sorted((r_["kind"], r_["mimeType"]) for r_ in resources)
    assert kinds_mimes == [("image", "image/jpeg"), ("image", "image/png")], f"伪图不得登记: {resources}"

    matched_a = None
    for item in resources:
        assert set(item.keys()) == EXPECTED_EMBEDDED_KEYS
        assert item["byteSize"] >= 1
        assert item["previewUrl"] == f"/api/v1/resources/{item['resourceId']}"
        assert item["refs"]
        if "./mysite_files/a.png" in item["refs"]:
            matched_a = item
    assert matched_a is not None
    assert matched_a["resolvedUrl"] == "https://example.com/post/mysite_files/a.png"
    assert matched_a["mimeType"] == "image/png"

    # 已登记资源可经 TempStore 读取原始字节（API-5 底层读取路径）
    rec_a = await store.get_readable_record(matched_a["resourceId"])
    assert rec_a.abs_path.read_bytes() == PNG_A

    # 未映射相对图片警告：fake.png 未登记 -> 1 个未映射 <img> 节点
    unmapped = [w for w in body["warnings"] if w["code"] == "LOCAL_RELATIVE_RESOURCE_UNMAPPED"]
    assert len(unmapped) == 1
    assert unmapped[0]["details"]["count"] == 1
    assert all(w["code"] in WARNING_ITEM_CODES for w in body["warnings"])


@pytest.mark.asyncio
async def test_zip_12mb_resource_skipped_and_malicious_zip_zero_leftover(
    file_client: tuple[httpx.AsyncClient, TempStore, Path],
) -> None:
    client, store, root = file_client
    big_png = b"\x89PNG\r\n\x1a\n" + b"\x00" * (12 * 1024 * 1024)  # 12MB 图片（压缩后极小，上传远低于 20MB）
    html = b'<html><body><img src="big.png"><img src="ok.png"></body></html>'
    z = make_zip({"index.html": html, "big.png": big_png, "ok.png": PNG_A})
    r = await client.post("/api/v1/files/parse", files={"file": ("mix.zip", z)})
    assert r.status_code == 200, f"12MB 单图只应跳过警告不抛错: {r.status_code} {r.text}"
    body = r.json()
    assert len(body["resources"]) == 1 and body["resources"][0]["mimeType"] == "image/png"
    ws = [w for w in body["warnings"] if w["code"] == "LOCAL_RELATIVE_RESOURCE_UNMAPPED"]
    assert len(ws) == 1
    d = ws[0]["details"]
    assert d["skippedOversizeCount"] == 1
    assert d["count"] == 1
    assert d["limitBytes"] == IMAGE_SINGLE_MAX_BYTES
    assert d["reason"] == "SINGLE_RESOURCE_LIMIT_OR_UNMAPPED"

    # 先清理前半段成功批次的合法资源集，再验证后续恶意/失败请求零残留
    await store.delete_set(body["resourceSetId"])
    _assert_store_root_clean(root)

    # 1) Zip Slip
    z_slip = make_zip({"../evil.html": b"<html>x</html>", "ok.html": b"<html>ok</html>"})
    rs = await client.post("/api/v1/files/parse", files={"file": ("slip.zip", z_slip)})
    assert rs.status_code == 400 and assert_error_envelope(rs, "ZIP_SLIP_DETECTED")

    # 2) 符号链接条目
    sbuf = io.BytesIO()
    with zipfile.ZipFile(sbuf, "w") as zf:
        zf.writestr("index.html", "<html>ok</html>")
        zi = zipfile.ZipInfo("link.html")
        zi.external_attr = 0o120777 << 16
        zf.writestr(zi, "index.html")
    r_sym = await client.post("/api/v1/files/parse", files={"file": ("sym.zip", sbuf.getvalue())})
    assert r_sym.status_code == 400 and assert_error_envelope(r_sym, "ZIP_SLIP_DETECTED")

    # 3) 加密 flag 位（中央目录 PK\x01\x02 偏移 8、本地 PK\x03\x04 偏移 6）
    raw_enc = bytearray(make_zip({"index.html": b"<html>encrypted</html>"}))
    idx_central = raw_enc.find(b"PK\x01\x02")
    idx_local = raw_enc.find(b"PK\x03\x04")
    assert idx_central > 0 and idx_local >= 0
    raw_enc[idx_central + 8] |= 0x01
    raw_enc[idx_local + 6] |= 0x01
    r_enc = await client.post("/api/v1/files/parse", files={"file": ("enc.zip", bytes(raw_enc))})
    assert r_enc.status_code == 400 and assert_error_envelope(r_enc, "ZIP_ENCRYPTED")

    # 4) 超 50MB 解压总量（两个 26MB 全零文件）
    z_bomb = make_zip(
        {
            "index.html": b"<html>bomb</html>",
            "a.bin": b"\x00" * (26 * 1024 * 1024),
            "b.bin": b"\x00" * (26 * 1024 * 1024),
        }
    )
    assert len(z_bomb) < 20 * 1024 * 1024
    r_bomb = await client.post("/api/v1/files/parse", files={"file": ("bomb.zip", z_bomb)})
    assert r_bomb.status_code == 400 and assert_error_envelope(r_bomb, "ZIP_LIMIT_EXCEEDED")

    _assert_store_root_clean(root)


def build_mhtml_fixture() -> bytes:
    root = EmailMessage()
    root.make_related()
    root["Content-Location"] = "https://example.com/m/index.html"

    html_part = EmailMessage()
    html_text = (
        "<!DOCTYPE html><html><head><meta charset='utf-8'><title>MHTML标题</title></head>"
        "<body><p>MHTML中文正文内容测试</p><img src='cid:logo1'><img src='cid:missing-99'></body></html>"
    )
    html_part.set_content(html_text, subtype="html", cte="quoted-printable", charset="utf-8")
    html_part["Content-Location"] = "https://example.com/m/index.html"
    html_part["Content-ID"] = "<main>"

    img = EmailMessage()
    img.set_content(PNG_B, maintype="image", subtype="png", cte="base64")
    img["Content-ID"] = "<logo1>"
    img["Content-Location"] = "https://example.com/m/logo.png"

    root.set_payload([html_part, img])
    return root.as_bytes()


@pytest.mark.asyncio
async def test_mhtml_api_parse_and_corrupt_rejection(
    file_client: tuple[httpx.AsyncClient, TempStore, Path],
) -> None:
    client, store, _root = file_client
    r = await client.post("/api/v1/files/parse", files={"file": ("save.mhtml", build_mhtml_fixture())})
    assert r.status_code == 200, r.text
    body = r.json()
    assert body["sourceType"] == "mhtml"
    assert body["baseUrl"] == "https://example.com/m/index.html"
    assert body["title"] == "MHTML标题"
    assert body["charset"] == "utf-8"
    assert "MHTML中文正文内容测试" in body["html"]
    assert len(body["resources"]) == 1
    res = body["resources"][0]
    assert set(res.keys()) == EXPECTED_EMBEDDED_KEYS
    assert res["kind"] == "image" and "cid:logo1" in res["refs"]
    assert res["resolvedUrl"] == "https://example.com/m/logo.png"
    rec = await store.get_readable_record(res["resourceId"])
    assert rec.origin_kind.value == "mhtml-part" and rec.abs_path.read_bytes() == PNG_B
    # missing-99 未命中 -> MHTML_RESOURCE_UNMAPPED count=1
    mw = [w for w in body["warnings"] if w["code"] == "MHTML_RESOURCE_UNMAPPED"]
    assert len(mw) == 1 and mw[0]["details"]["count"] == 1

    r_bad = await client.post(
        "/api/v1/files/parse", files={"file": ("plain.mhtml", b"<html><body>not mhtml</body></html>")}
    )
    assert r_bad.status_code == 400 and assert_error_envelope(r_bad, "MHTML_CORRUPT")


@pytest.mark.asyncio
async def test_embedded_svg_sanitized_and_malicious_svg_skipped(
    file_client: tuple[httpx.AsyncClient, TempStore, Path],
) -> None:
    client, store, _root = file_client
    clean_svg = (
        b"<svg xmlns='http://www.w3.org/2000/svg' width='10' height='10'><circle cx='5' cy='5' r='4' fill='red'/></svg>"
    )
    evil_svg = b"<svg xmlns='http://www.w3.org/2000/svg' onload='alert(1)'><script>alert(2)</script></svg>"
    html = b"<html><body><img src='ok.svg'><img src='evil.svg'></body></html>"
    z = make_zip({"index.html": html, "ok.svg": clean_svg, "evil.svg": evil_svg})
    r = await client.post("/api/v1/files/parse", files={"file": ("svg.zip", z)})
    assert r.status_code == 200, r.text
    resources = r.json()["resources"]
    assert len(resources) == 1 and resources[0]["mimeType"] == "image/svg+xml"
    rec = await store.get_readable_record(resources[0]["resourceId"])
    saved_bytes = rec.abs_path.read_bytes()
    assert saved_bytes.startswith(b"<svg") and b"onload" not in saved_bytes and b"<script" not in saved_bytes


@pytest.mark.asyncio
async def test_mid_parse_failure_and_cancellation_zero_residue(tmp_path: Path, monkeypatch: pytest.MonkeyPatch) -> None:
    temp_root = tmp_path / "cancel-root"
    settings = Settings(temp_dir=temp_root)
    store = TempStore(settings)
    monkeypatch.setattr(file_parse_service, "ZIP_FONT_MIME_MAP", file_parse_service.ZIP_FONT_MIME_MAP)

    z = make_zip(
        {
            "index.html": b"<html><body><img src='a.png'><img src='b.png'><img src='c.png'></body></html>",
            "a.png": PNG_A,
            "b.png": PNG_B,
            "c.png": JPG_C,
        }
    )
    orig_save = store.save_bytes
    call_counter = {"n": 0}

    async def slow_second_save(*args: Any, **kwargs: Any) -> Any:
        call_counter["n"] += 1
        rec = await orig_save(*args, **kwargs)
        if call_counter["n"] >= 2:
            await asyncio.sleep(60)
        return rec

    monkeypatch.setattr(store, "save_bytes", slow_second_save)
    task = asyncio.create_task(
        file_parse_service.parse_uploaded_file(io.BytesIO(z), "cancel.zip", None, store, settings)
    )
    await asyncio.sleep(0.4)
    task.cancel()
    with pytest.raises(asyncio.CancelledError):
        await task
    assert store._records == {}  # noqa: SLF001
    _assert_store_root_clean(temp_root)

    # 普通异常在部分资源已落盘后触发 -> 同样整批清理
    call_counter["n"] = 0

    async def fail_third_save(*args: Any, **kwargs: Any) -> Any:
        call_counter["n"] += 1
        if call_counter["n"] == 3:
            raise RuntimeError("simulated storage failure on third resource")
        return await orig_save(*args, **kwargs)

    monkeypatch.setattr(store, "save_bytes", fail_third_save)
    with pytest.raises(RuntimeError):
        await file_parse_service.parse_uploaded_file(io.BytesIO(z), "fail.zip", None, store, settings)
    assert store._records == {}  # noqa: SLF001
    _assert_store_root_clean(temp_root)
    await store.close()
