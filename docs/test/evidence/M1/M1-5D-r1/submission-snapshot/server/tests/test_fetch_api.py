from __future__ import annotations

import asyncio
from collections.abc import AsyncIterator
from typing import Any

import httpx
import pytest
import pytest_asyncio
from fastapi import FastAPI

from app.core.constants import WARNING_ITEM_CODES
from app.domain.errors import DomainError
from app.main import app, create_app
from app.schemas.fetch import FetchRequest
from app.services import pinned_http
from app.services.pinned_http import SafeFetchResult


class LocalTargetServer:
    """本机 127.0.0.1 动态空闲端口测试目标站（支持 GBK/PDF/403/无限重定向/大体积/无标题页面）。"""

    def __init__(self) -> None:
        self.server: asyncio.AbstractServer | None = None
        self.port = 0
        self.hits: list[str] = []
        self._tasks: set[asyncio.Task[None]] = set()

    async def start(self) -> None:
        self.server = await asyncio.start_server(self._spawn, "127.0.0.1", 0)
        assert self.server.sockets is not None
        self.port = int(self.server.sockets[0].getsockname()[1])

    def _spawn(self, r: asyncio.StreamReader, w: asyncio.StreamWriter) -> None:
        t = asyncio.create_task(self._handle(r, w))
        self._tasks.add(t)
        t.add_done_callback(self._tasks.discard)

    async def _handle(self, reader: asyncio.StreamReader, writer: asyncio.StreamWriter) -> None:
        try:
            raw_head = await asyncio.wait_for(reader.readuntil(b"\r\n\r\n"), timeout=5)
            first = raw_head.decode("latin-1").split("\r\n")[0]
            path_full = first.split(" ")[1]
            path = path_full.split("?", 1)[0]
            self.hits.append(path)

            if path.startswith("/chain/"):
                cur = int(path.rsplit("/", 1)[-1])
                next_path = f"/chain/{cur + 1}"
                head = f"HTTP/1.1 302 Found\r\nLocation: {next_path}\r\nContent-Length: 0\r\nConnection: close\r\n\r\n"
                writer.write(head.encode("latin-1"))
                await writer.drain()
                writer.close()
                return

            status = 200
            ctype = "text/html; charset=utf-8"
            body: bytes

            if path == "/article":
                body = (
                    "<!DOCTYPE html><html><head><meta charset='utf-8'><title>测试文章主标题</title></head>"
                    "<body><article><h1>正文主标题</h1>"
                    "<p>这是需要保留的真实正文段落，附带<a href='./doc'>相对链接</a>。</p>"
                    "<table><tr><td>单元格A</td><td>单元格B</td></tr></table><pre><code>print(1)</code></pre>"
                    "<script>window.__raw_script_kept = 1;</script></article></body></html>"
                ).encode()
            elif path == "/no-title":
                body = (
                    "<!DOCTYPE html><html><head></head>"
                    "<body><p>没有标题的 HTML 正文段落内容足够长</p></body></html>"
                ).encode()
            elif path == "/empty-title":
                body = "<html><head><title>   </title></head><body><p>空白标题测试正文</p></body></html>".encode()
            elif path == "/gbk":
                ctype = "text/html"
                body = (
                    "<html><head><title>GBK 页面标题</title></head>"
                    "<body><p>这是一段使用 GBK 编码的中文正文内容，无乱码。</p></body></html>"
                ).encode("gbk")
            elif path == "/meta-conflict":
                ctype = "text/html; charset=utf-8"
                body_text = "你好世界，这是一个测试。"
                body = f'<html><head><meta charset="gb2312"></head><body><p>{body_text}</p></body></html>'.encode()
            elif path == "/pdf":
                ctype = "application/pdf"
                body = b"%PDF-1.7\n%mock pdf binary content"
            elif path == "/octet-missing-html":
                ctype = "application/octet-stream"
                body = b"\x00\x01\x02\x03binary-not-html"
            elif path == "/missing-ct-html":
                ctype = ""
                body = (
                    b"<!DOCTYPE html><html><body><p>Header missing but body has doctype html content</p></body></html>"
                )
            elif path == "/403":
                status = 403
                ctype = "text/plain"
                body = b"upstream forbidden"
            elif path == "/big-html":
                body = b"<html><body><p>" + (b"ABCDEFGHIJKLMNOPQRSTUVWX" * 600000) + b"</p></body></html>"
            else:
                status = 404
                ctype = "text/plain"
                body = b"not found"

            reason = {200: "OK", 403: "Forbidden", 404: "Not Found"}.get(status, "Status")
            ct_line = f"Content-Type: {ctype}\r\n" if ctype else ""
            head = f"HTTP/1.1 {status} {reason}\r\n{ct_line}Content-Length: {len(body)}\r\nConnection: close\r\n\r\n"
            writer.write(head.encode("latin-1"))
            await writer.drain()
            try:
                writer.write(body)
                await writer.drain()
            except ConnectionError:
                return
            try:
                writer.close()
                await writer.wait_closed()
            except (ConnectionError, RuntimeError):
                return
        except (TimeoutError, asyncio.IncompleteReadError, ConnectionError, ValueError):
            try:
                writer.close()
            except (ConnectionError, RuntimeError):
                return

    async def close(self) -> None:
        if self.server is not None:
            self.server.close()
            await self.server.wait_closed()
        for t in list(self._tasks):
            t.cancel()
        if self._tasks:
            await asyncio.gather(*list(self._tasks), return_exceptions=True)
        self._tasks.clear()


@pytest_asyncio.fixture
async def target_site() -> AsyncIterator[LocalTargetServer]:
    site = LocalTargetServer()
    await site.start()
    try:
        yield site
    finally:
        await site.close()


@pytest_asyncio.fixture
async def api_client() -> AsyncIterator[httpx.AsyncClient]:
    transport = httpx.ASGITransport(app=app)
    async with httpx.AsyncClient(transport=transport, base_url="http://test") as client:
        yield client


def assert_error_envelope(data: dict[str, Any], expected_code: str) -> dict[str, Any]:
    assert set(data.keys()) == {"error"}
    err = data["error"]
    assert set(err.keys()) == {"code", "message", "details", "requestId"}
    assert err["code"] == expected_code
    assert isinstance(err["message"], str) and len(err["message"]) > 0
    assert isinstance(err["details"], dict) and err["details"] is not None
    assert isinstance(err["requestId"], str) and len(err["requestId"]) >= 8
    return err


def assert_response_headers_match_error_id(resp: httpx.Response) -> None:
    body = resp.json()
    rid = body["error"]["requestId"]
    assert resp.headers.get("x-request-id") == rid
    assert resp.headers.get("cache-control") == "no-store"
    assert resp.headers.get("x-content-type-options") == "nosniff"


@pytest.mark.asyncio
async def test_health_api_contract_and_headers(api_client: httpx.AsyncClient) -> None:
    r = await api_client.get("/api/v1/health")
    assert r.status_code == 200
    body = r.json()
    assert body == {"status": "ok", "version": "0.1.0", "apiVersion": "v1"}
    assert r.headers.get("x-request-id") and r.headers.get("cache-control") == "no-store"
    assert r.headers.get("x-content-type-options") == "nosniff"


@pytest.mark.asyncio
async def test_api2_real_local_fetch_article_camelcase_and_raw_html_preserved(
    api_client: httpx.AsyncClient, target_site: LocalTargetServer
) -> None:
    url = f"http://127.0.0.1:{target_site.port}/article"
    r = await api_client.post("/api/v1/fetch", json={"url": url, "allowPrivate": True, "forcedCharset": None})
    assert r.status_code == 200
    data = r.json()
    assert set(data.keys()) == {"html", "baseUrl", "finalUrl", "title", "charset", "sourceType", "warnings"}
    assert data["sourceType"] == "url" and data["charset"] == "utf-8"
    assert data["title"] == "测试文章主标题"
    assert data["baseUrl"] == data["finalUrl"] == url
    assert "./doc" in data["html"]
    assert "<script>" in data["html"]
    assert "正文主标题" in data["html"]
    for w in data["warnings"]:
        assert set(w.keys()) == {"code", "message", "details"}
        assert w["code"] in WARNING_ITEM_CODES


@pytest.mark.asyncio
async def test_api2_title_null_and_gbk_and_forced_charset_and_meta_mismatch(
    api_client: httpx.AsyncClient, target_site: LocalTargetServer
) -> None:
    base = f"http://127.0.0.1:{target_site.port}"

    r_nt = await api_client.post("/api/v1/fetch", json={"url": f"{base}/no-title", "allowPrivate": True})
    assert r_nt.status_code == 200 and r_nt.json()["title"] is None
    r_et = await api_client.post("/api/v1/fetch", json={"url": f"{base}/empty-title", "allowPrivate": True})
    assert r_et.status_code == 200 and r_et.json()["title"] is None

    r_gbk = await api_client.post("/api/v1/fetch", json={"url": f"{base}/gbk", "allowPrivate": True})
    assert r_gbk.status_code == 200
    d_gbk = r_gbk.json()
    assert d_gbk["charset"] == "gb18030"
    assert "这是一段使用 GBK 编码的中文正文内容" in d_gbk["html"]
    codes_gbk = {w["code"] for w in d_gbk["warnings"]}
    assert "NON_UTF8_CONVERTED" in codes_gbk and codes_gbk.issubset(set(WARNING_ITEM_CODES))

    for label in ("gbk", "gb2312", "GBK"):
        r_f = await api_client.post(
            "/api/v1/fetch",
            json={"url": f"{base}/gbk", "allowPrivate": True, "forcedCharset": label},
        )
        assert r_f.status_code == 200
        df = r_f.json()
        assert df["charset"] == "gb18030" and "中文正文内容" in df["html"]
        codes_f = {w["code"] for w in df["warnings"]}
        assert "CHARSET_FORCED" in codes_f and codes_f.issubset(set(WARNING_ITEM_CODES))

    r_mm = await api_client.post("/api/v1/fetch", json={"url": f"{base}/meta-conflict", "allowPrivate": True})
    assert r_mm.status_code == 200
    d_mm = r_mm.json()
    assert "你好世界，这是一个测试。" in d_mm["html"] and d_mm["charset"] == "utf-8"
    mm_warnings = [w for w in d_mm["warnings"] if w["code"] == "META_CHARSET_MISMATCH"]
    assert len(mm_warnings) == 1
    assert mm_warnings[0]["details"]["used"] == "utf-8" and mm_warnings[0]["details"]["declared"] == "gb2312"

    r_bad_enc = await api_client.post(
        "/api/v1/fetch",
        json={"url": f"{base}/gbk", "allowPrivate": True, "forcedCharset": "utf-8"},
    )
    assert r_bad_enc.status_code == 422
    assert_error_envelope(r_bad_enc.json(), "ENCODING_DECODE_FAILED")
    assert_response_headers_match_error_id(r_bad_enc)


@pytest.mark.asyncio
async def test_spa_shell_exact_conditions_and_redirect_warning(
    api_client: httpx.AsyncClient, monkeypatch: pytest.MonkeyPatch
) -> None:
    async def make_fake_stream(html: str, redirect_count: int = 0):
        async def _fake(*_a: Any, **_kw: Any) -> SafeFetchResult:
            return SafeFetchResult(
                status_code=200,
                headers={"content-type": "text/html; charset=utf-8"},
                body=html.encode("utf-8"),
                final_url="https://final.example.com/page",
                redirect_count=redirect_count,
            )

        return _fake

    five_scripts = "".join(f"<script>var x{i}={i};</script>" for i in range(5))
    short_body = "<html><body><p>短文本</p>" + five_scripts + "</body></html>"

    monkeypatch.setattr(pinned_http, "safe_get_stream", await make_fake_stream(short_body, redirect_count=2))
    r_spa = await api_client.post("/api/v1/fetch", json={"url": "https://spa.example.com/", "allowPrivate": False})
    assert r_spa.status_code == 200
    d_spa = r_spa.json()
    codes = [w["code"] for w in d_spa["warnings"]]
    assert "LIKELY_SPA_SHELL" in codes and "REDIRECTED" in codes
    red_w = next(w for w in d_spa["warnings"] if w["code"] == "REDIRECTED")
    assert red_w["details"]["redirectCount"] == 2 and red_w["details"]["finalUrl"] == "https://final.example.com/page"
    assert d_spa["baseUrl"] == d_spa["finalUrl"] == "https://final.example.com/page"
    spa_w = next(w for w in d_spa["warnings"] if w["code"] == "LIKELY_SPA_SHELL")
    assert spa_w["details"]["scriptCount"] == 5 and spa_w["details"]["visibleChars"] < 80

    monkeypatch.setattr(
        pinned_http,
        "safe_get_stream",
        await make_fake_stream("<body>短文本<script>a=1</script><script>b=2</script></body>"),
    )
    r_c1 = await api_client.post("/api/v1/fetch", json={"url": "https://spa.example.com/c1"})
    assert "LIKELY_SPA_SHELL" not in [w["code"] for w in r_c1.json()["warnings"]]

    monkeypatch.setattr(
        pinned_http,
        "safe_get_stream",
        await make_fake_stream("<body><img src='a.png'>" + five_scripts + "</body>"),
    )
    r_c2 = await api_client.post("/api/v1/fetch", json={"url": "https://spa.example.com/c2"})
    assert "LIKELY_SPA_SHELL" not in [w["code"] for w in r_c2.json()["warnings"]]

    long_text = "长" * 100
    monkeypatch.setattr(
        pinned_http,
        "safe_get_stream",
        await make_fake_stream(f"<body>{long_text}{five_scripts}</body>"),
    )
    r_c3 = await api_client.post("/api/v1/fetch", json={"url": "https://spa.example.com/c3"})
    assert "LIKELY_SPA_SHELL" not in [w["code"] for w in r_c3.json()["warnings"]]


@pytest.mark.asyncio
async def test_error_mappings_and_four_key_envelope_and_request_id_header(
    api_client: httpx.AsyncClient, target_site: LocalTargetServer
) -> None:
    base = f"http://127.0.0.1:{target_site.port}"

    r403 = await api_client.post("/api/v1/fetch", json={"url": f"{base}/403", "allowPrivate": True})
    assert r403.status_code == 502
    e403 = assert_error_envelope(r403.json(), "UPSTREAM_HTTP_ERROR")
    assert e403["details"].get("upstreamStatus") == 403
    assert_response_headers_match_error_id(r403)

    r_pdf = await api_client.post("/api/v1/fetch", json={"url": f"{base}/pdf", "allowPrivate": True})
    assert r_pdf.status_code == 502
    e_pdf = assert_error_envelope(r_pdf.json(), "NON_HTML_RESPONSE")
    assert "application/pdf" in str(e_pdf["details"].get("contentType", ""))
    assert_response_headers_match_error_id(r_pdf)

    r_bin = await api_client.post("/api/v1/fetch", json={"url": f"{base}/octet-missing-html", "allowPrivate": True})
    assert r_bin.status_code == 502 and r_bin.json()["error"]["code"] == "NON_HTML_RESPONSE"

    r_mct = await api_client.post("/api/v1/fetch", json={"url": f"{base}/missing-ct-html", "allowPrivate": True})
    assert r_mct.status_code == 200

    r_big = await api_client.post("/api/v1/fetch", json={"url": f"{base}/big-html", "allowPrivate": True})
    assert r_big.status_code == 413
    assert_error_envelope(r_big.json(), "PAYLOAD_TOO_LARGE")
    assert_response_headers_match_error_id(r_big)

    hits_before = len(target_site.hits)
    r_ssrf = await api_client.post("/api/v1/fetch", json={"url": f"{base}/article", "allowPrivate": False})
    assert r_ssrf.status_code == 403
    e_ssrf = assert_error_envelope(r_ssrf.json(), "SSRF_BLOCKED")
    assert e_ssrf["details"].get("blockedCategory") == "loopback"
    assert len(target_site.hits) == hits_before, "SSRF 拦截前不应有目标 TCP/HTTP 请求到达测试站"
    assert_response_headers_match_error_id(r_ssrf)

    # 无限重定向链（/chain/n 递增）超过 5 跳 → 502 REDIRECT_LIMIT_EXCEEDED
    r_lim = await api_client.post("/api/v1/fetch", json={"url": f"{base}/chain/0", "allowPrivate": True})
    assert r_lim.status_code == 502
    assert_error_envelope(r_lim.json(), "REDIRECT_LIMIT_EXCEEDED")
    assert_response_headers_match_error_id(r_lim)


@pytest.mark.asyncio
async def test_request_validation_extra_forbid_404_and_scenario_http_status_and_500_safety() -> None:
    transport = httpx.ASGITransport(app=app)
    async with httpx.AsyncClient(transport=transport, base_url="http://test") as client:
        r_extra = await client.post(
            "/api/v1/fetch",
            json={"url": "https://example.com", "unknownField": 1},
        )
        assert r_extra.status_code == 422
        err422 = assert_error_envelope(r_extra.json(), "INVALID_PARAMS")
        assert isinstance(err422["details"].get("issues"), list) and len(err422["details"]["issues"]) >= 1
        issue0 = err422["details"]["issues"][0]
        assert set(issue0.keys()) >= {"path", "message"} and isinstance(issue0["path"], str)
        assert_response_headers_match_error_id(r_extra)

        r_charset = await client.post(
            "/api/v1/fetch",
            json={"url": "https://example.com", "forcedCharset": "latin1"},
        )
        assert r_charset.status_code == 422 and r_charset.json()["error"]["code"] == "INVALID_PARAMS"

        r_notfound = await client.get("/api/v1/does-not-exist")
        assert r_notfound.status_code == 404
        assert_error_envelope(r_notfound.json(), "NOT_FOUND")
        assert_response_headers_match_error_id(r_notfound)

    # 验证路由层 DomainError.http_status 不被全局字典覆盖（同 code INVALID_PARAMS 分别返回 400 / 422）
    fresh: FastAPI = create_app()

    @fresh.post("/api/v1/test-empty-param")
    async def _raise_400() -> dict[str, str]:
        raise DomainError("INVALID_PARAMS", 400, "空内容", {"reason": "EMPTY_FILE"})

    @fresh.post("/api/v1/test-invalid-param")
    async def _raise_422() -> dict[str, str]:
        raise DomainError("INVALID_PARAMS", 422, "字段错", {"field": "x"})

    @fresh.get("/api/v1/_boom")
    async def _raise_500() -> dict[str, str]:
        raise RuntimeError("sensitive-internal-detail-must-not-leak")

    transport2 = httpx.ASGITransport(app=fresh, raise_app_exceptions=False)
    async with httpx.AsyncClient(transport=transport2, base_url="http://test") as client2:
        r400 = await client2.post("/api/v1/test-empty-param")
        assert r400.status_code == 400
        assert_error_envelope(r400.json(), "INVALID_PARAMS")
        assert_response_headers_match_error_id(r400)

        r422 = await client2.post("/api/v1/test-invalid-param")
        assert r422.status_code == 422
        assert_error_envelope(r422.json(), "INVALID_PARAMS")
        assert_response_headers_match_error_id(r422)

        r500 = await client2.get("/api/v1/_boom")
        assert r500.status_code == 500
        e500 = assert_error_envelope(r500.json(), "INTERNAL_ERROR")
        assert e500["details"] == {}
        assert "sensitive-internal-detail-must-not-leak" not in r500.text
        assert "Traceback" not in r500.text and "RuntimeError" not in r500.text
        assert_response_headers_match_error_id(r500)


def test_service_layer_module_boundary_and_dto_pure() -> None:
    from pathlib import Path

    svc_path = Path(__file__).resolve().parents[1] / "app" / "services" / "fetch_service.py"
    fetch_service_src = svc_path.read_text(encoding="utf-8")
    assert "fastapi" not in fetch_service_src
    assert "httpx.AsyncClient" not in fetch_service_src
    req = FetchRequest(url="https://example.com", allow_private=True)
    assert req.allow_private is True
