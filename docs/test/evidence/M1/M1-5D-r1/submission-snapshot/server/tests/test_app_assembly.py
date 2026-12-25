from __future__ import annotations

import asyncio
import contextlib
import time
import tomllib
from collections.abc import AsyncIterator
from pathlib import Path
from typing import Any

import httpx
import pytest
import pytest_asyncio

from app.core.config import Settings
from app.main import create_app
from app.services.temp_store import OriginKind, TempStore

PNG_BYTES = b"\x89PNG\r\n\x1a\n" + b"ASSEMBLY-TEST-PNG" * 8
EXPECTED_OPENAPI_PATHS = {
    "/api/v1/health",
    "/api/v1/fetch",
    "/api/v1/files/parse",
    "/api/v1/images/download",
    "/api/v1/resources/{resourceId}",
}


async def raw_asgi_request(
    app: Any,
    method: str,
    path: str,
    headers: dict[str, str] | None = None,
    chunks: list[bytes] | None = None,
) -> tuple[int, dict[str, str], bytes]:
    body_chunks = chunks if chunks is not None else [b""]
    header_list = [(k.lower().encode("latin-1"), v.encode("latin-1")) for k, v in (headers or {}).items()]
    scope = {
        "type": "http",
        "asgi": {"version": "3.0", "spec_version": "2.3"},
        "http_version": "1.1",
        "method": method,
        "scheme": "http",
        "path": path,
        "raw_path": path.encode("latin-1"),
        "query_string": b"",
        "root_path": "",
        "headers": header_list,
        "client": ("127.0.0.1", 50000),
        "server": ("127.0.0.1", 18080),
        "state": {},
    }
    idx = {"i": 0}

    async def receive() -> dict[str, Any]:
        i = idx["i"]
        idx["i"] += 1
        if i < len(body_chunks):
            return {"type": "http.request", "body": body_chunks[i], "more_body": i < len(body_chunks) - 1}
        return {"type": "http.request", "body": b"", "more_body": False}

    status_box: list[int] = []
    resp_headers: dict[str, str] = {}
    body_parts: list[bytes] = []

    async def send(msg: dict[str, Any]) -> None:
        if msg["type"] == "http.response.start":
            status_box.append(int(msg["status"]))
            for hk, hv in msg.get("headers", []):
                resp_headers[hk.decode("latin-1").lower()] = hv.decode("latin-1")
        elif msg["type"] == "http.response.body":
            body_parts.append(msg.get("body", b""))

    await app(scope, receive, send)
    return status_box[0], resp_headers, b"".join(body_parts)


def _read_pyproject_version() -> str:
    data = tomllib.loads(Path("pyproject.toml").read_text(encoding="utf-8"))
    return str(data["project"]["version"])


def _assert_lifespan_clean_exit(store: TempStore, stale_dir: Path, keep_dir: Path) -> None:
    task = getattr(store, "_cleanup_task", None)
    assert task is None or task.done()
    assert getattr(store, "_closed", False) is True
    assert not stale_dir.exists()
    assert keep_dir.is_dir() and (keep_dir / "keep.txt").read_text(encoding="utf-8") == "keep"


@pytest_asyncio.fixture
async def assembled(
    tmp_path: Path, monkeypatch: pytest.MonkeyPatch
) -> AsyncIterator[tuple[httpx.AsyncClient, Any, Path, TempStore]]:
    dist_dir = tmp_path / "fake-dist"
    (dist_dir / "assets").mkdir(parents=True)
    (dist_dir / "index.html").write_bytes(b"<!DOCTYPE html><html><body>SPA INDEX TEST</body></html>")
    (dist_dir / "assets" / "app.js").write_bytes(b"console.log('asset');")
    (dist_dir / "assets" / "main-a1b2c3.js").write_bytes(b"console.log('hash');")

    temp_root = tmp_path / "lifespan-temp"
    stale_dir = temp_root / ("9" * 32)
    stale_dir.mkdir(parents=True)
    (stale_dir / "stale.bin").write_bytes(b"stale")
    keep_dir = temp_root / "user-keep-dir"
    keep_dir.mkdir(parents=True)
    (keep_dir / "keep.txt").write_bytes(b"keep")

    settings = Settings(temp_dir=temp_root)
    monkeypatch.setattr("app.main.WEB_DIST_DIR", dist_dir)
    monkeypatch.setattr("app.main.get_settings", lambda: settings)

    fresh = create_app()
    async with fresh.router.lifespan_context(fresh):
        store = fresh.state.temp_store
        assert isinstance(store, TempStore)
        transport = httpx.ASGITransport(app=fresh, raise_app_exceptions=False)
        async with httpx.AsyncClient(transport=transport, base_url="http://test") as client:
            yield client, fresh, temp_root, store
    # lifespan 退出之后检查：后台任务已取消结束、store 已关闭、启动 sweep 只清 32hex 不动用户目录
    _assert_lifespan_clean_exit(store, stale_dir, keep_dir)


@pytest.mark.asyncio
async def test_openapi_5_paths_health_and_api5_contract(
    assembled: tuple[httpx.AsyncClient, Any, Path, TempStore],
) -> None:
    client, fresh, _root, store = assembled
    paths = set(fresh.openapi()["paths"].keys())
    assert paths == EXPECTED_OPENAPI_PATHS and len(paths) == 5

    t0 = time.perf_counter()
    rh = await client.get("/api/v1/health")
    ms = (time.perf_counter() - t0) * 1000
    assert rh.status_code == 200 and ms <= 200
    ver = _read_pyproject_version()
    assert rh.json() == {"status": "ok", "version": ver, "apiVersion": "v1"}
    assert rh.headers.get("cache-control") == "no-store"

    rec = await store.save_bytes(
        PNG_BYTES, file_name="res-001-abcdef12.png", mime_type="image/png", origin_kind=OriginKind.ZIP_ENTRY
    )
    r_ok = await client.get(
        f"/api/v1/resources/{rec.resource_id}?path=../../etc/passwd", headers={"If-None-Match": "*"}
    )
    assert r_ok.status_code == 200
    assert r_ok.content == PNG_BYTES
    assert r_ok.headers.get("content-length") == str(len(PNG_BYTES))
    assert r_ok.headers.get("content-type") == "image/png"
    assert r_ok.headers.get("cache-control") == "no-store"
    assert r_ok.headers.get("x-content-type-options") == "nosniff"
    cd = r_ok.headers.get("content-disposition", "")
    assert cd == 'inline; filename="res-001-abcdef12.png"'

    # 非白名单 MIME（HTML/JS/XML）强制 application/octet-stream
    rec_html = await store.save_bytes(
        b"<html><script>alert(1)</script></html>",
        file_name="page.html",
        mime_type="text/html",
        origin_kind=OriginKind.ZIP_ENTRY,
    )
    r_h = await client.get(f"/api/v1/resources/{rec_html.resource_id}")
    assert r_h.status_code == 200 and r_h.headers.get("content-type") == "application/octet-stream"
    assert r_h.headers.get("x-content-type-options") == "nosniff"

    # 非法/不存在/过期错误码与四键错误体、X-Request-Id 一致
    r_bad = await client.get("/api/v1/resources/not-hex-id")
    assert r_bad.status_code == 400 and r_bad.json()["error"]["code"] == "INVALID_RESOURCE_ID"
    assert r_bad.headers.get("x-request-id") == r_bad.json()["error"]["requestId"]

    r_nf = await client.get("/api/v1/resources/" + "f" * 32)
    assert r_nf.status_code == 404 and r_nf.json()["error"]["code"] == "RESOURCE_NOT_FOUND"
    assert r_nf.headers.get("x-request-id") == r_nf.json()["error"]["requestId"]

    # 暂停后台周期清理任务并隔离事件循环时钟，专门验证访问惰性 TTL 分支先报 RESOURCE_EXPIRED 再报 NOT_FOUND
    bg_task = getattr(store, "_cleanup_task", None)
    if bg_task is not None:
        bg_task.cancel()
        with contextlib.suppress(asyncio.CancelledError):
            await bg_task
    monkeypatch_t = pytest.MonkeyPatch()
    try:
        orig_mono = time.monotonic()
        cur = [orig_mono]
        monkeypatch_t.setattr(time, "monotonic", lambda: cur[0])
        rec_exp = await store.save_bytes(
            PNG_BYTES, file_name="exp.png", mime_type="image/png", origin_kind=OriginKind.ZIP_ENTRY
        )
        cur[0] += rec_exp.ttl_seconds + 5
        r_exp1 = await client.get(f"/api/v1/resources/{rec_exp.resource_id}")
        assert r_exp1.status_code == 404 and r_exp1.json()["error"]["code"] == "RESOURCE_EXPIRED"
        r_exp2 = await client.get(f"/api/v1/resources/{rec_exp.resource_id}")
        assert r_exp2.status_code == 404 and r_exp2.json()["error"]["code"] == "RESOURCE_NOT_FOUND"
    finally:
        monkeypatch_t.undo()

    # 前端文件解析 ZIP -> EmbeddedResource.previewUrl 经 API-5 HTTP 拉取字节核对
    import io
    import zipfile

    buf = io.BytesIO()
    with zipfile.ZipFile(buf, "w") as zf:
        zf.writestr("index.html", "<html><body><img src='p/a.png'></body></html>")
        zf.writestr("p/a.png", PNG_BYTES)
    rp = await client.post("/api/v1/files/parse", files={"file": ("p.zip", buf.getvalue())})
    assert rp.status_code == 200
    rsrc = rp.json()["resources"][0]
    r_pull = await client.get(rsrc["previewUrl"])
    assert r_pull.status_code == 200 and r_pull.content == PNG_BYTES

    # 批量 API-4 生成图片后逐个经 API-5 HTTP 拉取比对内容
    import base64

    uris = []
    for i in range(6):
        raw_i = b"\x89PNG\r\n\x1a\n" + f"UNIQUE-IMAGE-{i}-".encode("ascii") + b"q" * 40
        uris.append((raw_i, "data:image/png;base64," + base64.b64encode(raw_i).decode("ascii")))
    r_batch = await client.post(
        "/api/v1/images/download",
        json={"items": [{"clientKey": f"bk{i}", "sourceType": "data", "dataUri": u} for i, (_b, u) in enumerate(uris)]},
    )
    assert r_batch.status_code == 200
    b_items = r_batch.json()["items"]
    for i, it in enumerate(b_items):
        assert it["clientKey"] == f"bk{i}" and it["status"] == "ready"
        got = await client.get(it["previewUrl"])
        assert got.status_code == 200 and got.content == uris[i][0]


@pytest.mark.asyncio
async def test_security_headers_static_cache_and_no_img_csp(
    assembled: tuple[httpx.AsyncClient, Any, Path, TempStore],
) -> None:
    client, _app, _root, _store = assembled
    r_root = await client.get("/")
    assert r_root.status_code == 200 and "SPA INDEX TEST" in r_root.text
    assert r_root.headers.get("x-content-type-options") == "nosniff"
    assert r_root.headers.get("referrer-policy") == "no-referrer"
    assert r_root.headers.get("x-frame-options") == "SAMEORIGIN"
    assert r_root.headers.get("cache-control") == "no-cache"
    assert r_root.headers.get("x-request-id")
    assert "content-security-policy" not in {k.lower() for k in r_root.headers.keys()}

    r_asset = await client.get("/assets/app.js")
    assert r_asset.status_code == 200
    assert r_asset.headers.get("cache-control") == "public, max-age=31536000, immutable"
    r_hash = await client.get("/assets/main-a1b2c3.js")
    assert r_hash.headers.get("cache-control") == "public, max-age=31536000, immutable"

    r_spa = await client.get("/workbench/some/deep/route")
    assert r_spa.status_code == 200 and "SPA INDEX TEST" in r_spa.text
    assert r_spa.headers.get("cache-control") == "no-cache"
    assert r_spa.headers.get("x-frame-options") == "SAMEORIGIN"

    r_api = await client.get("/api/v1/health")
    assert r_api.headers.get("cache-control") == "no-store"
    assert "x-frame-options" not in {k.lower() for k in r_api.headers.keys()}


@pytest.mark.asyncio
async def test_json_body_25mb_limit_content_length_and_stream_and_empty_upload_400(
    assembled: tuple[httpx.AsyncClient, Any, Path, TempStore],
) -> None:
    client, fresh, _root, _store = assembled
    limit = 25 * 1024 * 1024

    # 1) Content-Length 预检超限（直接 ASGI 携带精确头）
    st1, hd1, body1 = await raw_asgi_request(
        fresh,
        "POST",
        "/api/v1/fetch",
        headers={"content-type": "application/json", "content-length": str(limit + 100)},
        chunks=[b"{}"],
    )
    assert st1 == 413 and hd1.get("content-type", "").startswith("application/json")
    import json

    b1 = json.loads(body1)
    assert b1["error"]["code"] == "PAYLOAD_TOO_LARGE"
    assert hd1.get("x-request-id") == b1["error"]["requestId"]
    assert hd1.get("x-content-type-options") == "nosniff" and hd1.get("referrer-policy") == "no-referrer"

    # 2) 无 Content-Length（流式分块累计超 25MB）触发 receive 计数拦截
    chunk = b"x" * (1024 * 1024)
    st2, hd2, body2 = await raw_asgi_request(
        fresh,
        "POST",
        "/api/v1/fetch",
        headers={"content-type": "application/json"},
        chunks=[chunk] * 26,
    )
    assert st2 == 413
    b2 = json.loads(body2)
    assert b2["error"]["code"] == "PAYLOAD_TOO_LARGE" and hd2.get("x-request-id") == b2["error"]["requestId"]

    # 3) 真实 httpx 客户端分块流（无 Content-Length）同样 413
    async def gen_chunks() -> AsyncIterator[bytes]:
        for _ in range(26):
            yield chunk

    r_stream = await client.post("/api/v1/fetch", content=gen_chunks(), headers={"content-type": "application/json"})
    assert r_stream.status_code == 413 and r_stream.json()["error"]["code"] == "PAYLOAD_TOO_LARGE"

    # 4) 中间件存在时 0 字节文件上传仍为 HTTP 400 EMPTY_FILE
    r_empty = await client.post("/api/v1/files/parse", files={"file": ("e.html", b"")})
    assert r_empty.status_code == 400
    assert r_empty.json()["error"]["code"] == "INVALID_PARAMS"
    assert r_empty.json()["error"]["details"]["reason"] == "EMPTY_FILE"


@pytest.mark.asyncio
async def test_cors_json_404_backslash_spa_fallback_and_unbuilt_dist(
    assembled: tuple[httpx.AsyncClient, Any, Path, TempStore],
    tmp_path: Path,
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    client, fresh, _root, _store = assembled
    # 预检：白名单 Origin 放行且头含 X-Request-Id，非白名单无 ACAO
    r_pre = await client.options(
        "/api/v1/fetch",
        headers={
            "Origin": "http://127.0.0.1:5180",
            "Access-Control-Request-Method": "POST",
            "Access-Control-Request-Headers": "content-type,x-request-id",
        },
    )
    assert r_pre.status_code == 200
    assert r_pre.headers.get("access-control-allow-origin") == "http://127.0.0.1:5180"
    assert r_pre.headers.get("access-control-allow-origin") != "*"
    assert r_pre.headers.get("access-control-allow-credentials") in (None, "false")
    allow_headers = r_pre.headers.get("access-control-allow-headers", "").lower()
    assert "content-type" in allow_headers and "x-request-id" in allow_headers
    assert (
        r_pre.headers.get("x-content-type-options") == "nosniff"
        and r_pre.headers.get("referrer-policy") == "no-referrer"
    )
    assert r_pre.headers.get("x-request-id")

    r_evil_pre = await client.options(
        "/api/v1/fetch",
        headers={"Origin": "https://evil.example", "Access-Control-Request-Method": "POST"},
    )
    assert r_evil_pre.headers.get("access-control-allow-origin") != "https://evil.example"
    assert r_evil_pre.headers.get("access-control-allow-origin") != "*"

    # /api 未知路径与反斜杠变体全部 JSON 404 NOT_FOUND，绝不回 HTML
    for path in ("/api", "/api/v1/unknown", "/api/v1/nope/deep"):
        r404 = await client.get(path)
        assert r404.status_code == 404 and "application/json" in r404.headers.get("content-type", "")
        assert r404.json()["error"]["code"] == "NOT_FOUND"
        assert "<html" not in r404.text.lower()
        assert r404.headers.get("x-request-id") == r404.json()["error"]["requestId"]

    for backslash_path in ("/api\\v1\\x", "/api\\v1", "\\api\\v1\\unknown"):
        st, hd, bd = await raw_asgi_request(fresh, "GET", backslash_path)
        assert st == 404, f"{backslash_path} 应返回 404: {st}"
        assert "application/json" in hd.get("content-type", "")
        assert json_loads_code(bd) == "NOT_FOUND"

    # create_app() 后追加的 /api 路由仍优先于 SPA（不被 Mount 遮蔽）
    @fresh.post("/api/v1/test-empty-param-dynamic")
    async def _dynamic_route() -> dict[str, str]:
        return {"ok": "dynamic"}

    r_dyn = await client.post("/api/v1/test-empty-param-dynamic")
    assert r_dyn.status_code == 200 and r_dyn.json() == {"ok": "dynamic"}

    # web/dist 未构建时非 /api 返回 JSON 构建提示（非 500），API 仍正常
    monkeypatch.setattr("app.main.WEB_DIST_DIR", tmp_path / "nonexistent-dist")
    fresh2 = create_app()
    settings = Settings(temp_dir=tmp_path / "t2-temp")
    monkeypatch.setattr("app.main.get_settings", lambda: settings)
    transport = httpx.ASGITransport(app=fresh2, raise_app_exceptions=False)
    async with httpx.AsyncClient(transport=transport, base_url="http://test") as c2:
        r_unbuilt = await c2.get("/")
        assert r_unbuilt.status_code == 200 and "application/json" in r_unbuilt.headers.get("content-type", "")
        assert "web/dist" in r_unbuilt.json()["detail"]
        r_health2 = await c2.get("/api/v1/health")
        assert r_health2.status_code == 200


def json_loads_code(raw: bytes) -> str:
    import json

    return str(json.loads(raw.decode("utf-8"))["error"]["code"])
