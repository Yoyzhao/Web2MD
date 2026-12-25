from __future__ import annotations

import asyncio
import base64
import contextlib
import re
from collections.abc import AsyncIterator
from pathlib import Path
from typing import Any

import httpx
import pytest
import pytest_asyncio

from app.api.deps import get_temp_store
from app.core.config import Settings, get_settings
from app.core.constants import IMAGE_SINGLE_MAX_BYTES
from app.domain.errors import DomainError
from app.main import app
from app.services import image_service
from app.services.temp_store import OriginKind, TempStore

PNG_MAGIC = b"\x89PNG\r\n\x1a\n"
JPEG_MAGIC = b"\xff\xd8\xff\xe0"
EXPECTED_ITEM_KEYS = {
    "clientKey",
    "status",
    "fileName",
    "relativePath",
    "mimeType",
    "ext",
    "byteSize",
    "resourceId",
    "previewUrl",
    "fromCache",
    "error",
}


def make_png(marker: bytes, size: int = 72) -> bytes:
    body = marker + b"x" * max(0, size - len(PNG_MAGIC) - len(marker))
    return PNG_MAGIC + body


class LocalImageServer:
    def __init__(self) -> None:
        self.server: asyncio.AbstractServer | None = None
        self.port = 0
        self.hits: list[tuple[str, str]] = []  # (path, referer)
        self._tasks: set[asyncio.Task[None]] = set()

    async def start(self) -> None:
        self.server = await asyncio.start_server(self._on_conn, "127.0.0.1", 0)
        assert self.server.sockets is not None
        self.port = int(self.server.sockets[0].getsockname()[1])

    def _on_conn(self, r: asyncio.StreamReader, w: asyncio.StreamWriter) -> None:
        t = asyncio.create_task(self._handle(r, w))
        self._tasks.add(t)
        t.add_done_callback(self._on_done)

    def _on_done(self, t: asyncio.Task[None]) -> None:
        self._tasks.discard(t)
        if not t.cancelled():
            with contextlib.suppress(Exception):
                t.exception()

    def url(self, path: str) -> str:
        return f"http://127.0.0.1:{self.port}{path}"

    async def _handle(self, reader: asyncio.StreamReader, writer: asyncio.StreamWriter) -> None:
        try:
            raw_head = await asyncio.wait_for(reader.readuntil(b"\r\n\r\n"), timeout=5)
            lines = raw_head.decode("latin-1").split("\r\n")
            first = lines[0].split(" ")
            path_full = first[1] if len(first) > 1 else "/"
            path_only = path_full.split("?", 1)[0]
            referer = ""
            for line in lines[1:]:
                if line.lower().startswith("referer:"):
                    referer = line.split(":", 1)[1].strip()
            self.hits.append((path_only, referer))

            status = 200
            ctype = "image/png"
            body = PNG_MAGIC + b"default"
            delay_s = 0.0

            if path_only.startswith("/img/"):
                n = int(path_only.rsplit("/", 1)[-1])
                body = make_png(f"IMAGE-{n:03d}-".encode("ascii"), 96)
            elif path_only.startswith("/delay/"):
                parts = path_only.split("/")
                n = int(parts[2])
                delay_s = min(10.0, int(parts[3]) / 1000.0)
                body = make_png(f"IMAGE-{n:03d}-".encode("ascii"), 96)
            elif path_only == "/antileech":
                if not referer:
                    status = 403
                    ctype = "text/html"
                    body = b"forbidden no referer"
                else:
                    body = make_png(b"ANTILEECH-OK", 80)
            elif path_only == "/always403":
                status = 403
                ctype = "text/html"
                body = b"403 forbidden"
            elif path_only == "/not-found":
                status = 404
                ctype = "text/plain"
                body = b"404 not found"
            elif path_only == "/fake-html":
                ctype = "text/html; charset=utf-8"
                body = b"\xef\xbb\xbf<html><body>anti-leech page</body></html>"
            elif path_only == "/fake-json":
                ctype = "application/json"
                body = b'{"error":"forbidden referer","status":403}'
            elif path_only == "/wx_fmt":
                ctype = "application/octet-stream"
                body = JPEG_MAGIC + b"WX-NO-SUFFIX-PAYLOAD" * 4
            elif path_only == "/big":
                body = b""  # handled specially below
            elif path_only == "/redir-linklocal":
                writer.write(
                    b"HTTP/1.1 302 Found\r\nLocation: http://169.254.1.1/x.png\r\n"
                    b"Content-Length: 0\r\nConnection: close\r\n\r\n"
                )
                await writer.drain()
                writer.close()
                return

            if delay_s > 0:
                await asyncio.sleep(delay_s)

            if path_only == "/big":
                big_head = (
                    f"HTTP/1.1 200 OK\r\nContent-Type: image/png\r\n"
                    f"Content-Length: {IMAGE_SINGLE_MAX_BYTES + 65536}\r\nConnection: close\r\n\r\n"
                )
                writer.write(big_head.encode("latin-1"))
                await writer.drain()
                chunk = PNG_MAGIC + b"Z" * (256 * 1024 - len(PNG_MAGIC))
                total_sent = 0
                target = IMAGE_SINGLE_MAX_BYTES + 65536
                while total_sent < target:
                    to_send = min(len(chunk), target - total_sent)
                    writer.write(chunk[:to_send])
                    await writer.drain()
                    total_sent += to_send
                writer.close()
                return

            head = (
                f"HTTP/1.1 {status} OK\r\nContent-Type: {ctype}\r\nContent-Length: {len(body)}\r\n"
                "Connection: close\r\n\r\n"
            )
            writer.write(head.encode("latin-1") + body)
            await writer.drain()
        except (TimeoutError, asyncio.IncompleteReadError, ConnectionError, OSError):
            pass
        finally:
            writer.close()

    async def close(self) -> None:
        if self.server is not None:
            self.server.close()
            await self.server.wait_closed()
        for t in list(self._tasks):
            t.cancel()
        if self._tasks:
            await asyncio.gather(*self._tasks, return_exceptions=True)
        self._tasks.clear()


@pytest_asyncio.fixture
async def img_server() -> AsyncIterator[LocalImageServer]:
    srv = LocalImageServer()
    await srv.start()
    try:
        yield srv
    finally:
        await srv.close()


@pytest_asyncio.fixture
async def img_client(
    tmp_path: Path, img_server: LocalImageServer
) -> AsyncIterator[tuple[httpx.AsyncClient, TempStore, Path, Settings]]:
    temp_root = tmp_path / "img-store-root"
    settings = Settings(temp_dir=temp_root, image_concurrency=5)
    store = TempStore(settings)
    app.dependency_overrides[get_temp_store] = lambda: store
    app.dependency_overrides[get_settings] = lambda: settings
    transport = httpx.ASGITransport(app=app, raise_app_exceptions=False)
    async with httpx.AsyncClient(transport=transport, base_url="http://test") as client:
        try:
            yield client, store, temp_root, settings
        finally:
            app.dependency_overrides.pop(get_temp_store, None)
            app.dependency_overrides.pop(get_settings, None)
            await store.close()


def assert_batch_shape(body: dict[str, Any]) -> None:
    assert set(body.keys()) == {"batchId", "items", "summary"}
    assert re.fullmatch(r"^[0-9a-f]{32}$", body["batchId"])
    s = body["summary"]
    assert set(s.keys()) == {"total", "ready", "failed", "skipped"}
    assert s["total"] == len(body["items"])
    assert s["ready"] + s["failed"] == s["total"]
    assert 0 <= s["skipped"] <= s["failed"]
    for it in body["items"]:
        assert set(it.keys()) == EXPECTED_ITEM_KEYS
        assert it["status"] in ("ready", "failed")
        assert isinstance(it["fromCache"], bool)
        if it["status"] == "ready":
            assert it["error"] is None and it["byteSize"] >= 1
            for k in ("fileName", "relativePath", "mimeType", "ext", "resourceId", "previewUrl"):
                assert isinstance(it[k], str) and it[k]
            assert "/" not in it["fileName"] and "\\" not in it["fileName"]
            assert it["relativePath"] == f"images/{it['fileName']}"
            assert it["previewUrl"] == f"/api/v1/resources/{it['resourceId']}"
        else:
            assert it["byteSize"] == 0 and it["fromCache"] is False
            for k in ("fileName", "relativePath", "mimeType", "ext", "resourceId", "previewUrl"):
                assert it[k] is None
            err = it["error"]
            assert isinstance(err, dict) and set(err.keys()) == {"code", "message", "details"}
            assert err["code"] in image_service.ALLOWED_ITEM_ERROR_CODES
            assert err["code"] != "PAYLOAD_TOO_LARGE"


@pytest.mark.asyncio
async def test_overall_validation_400_and_422(
    img_client: tuple[httpx.AsyncClient, TempStore, Path, Settings],
) -> None:
    client, _s, _r, _cfg = img_client
    r_empty = await client.post("/api/v1/images/download", json={"items": []})
    assert r_empty.status_code == 400 and r_empty.json()["error"]["code"] == "BATCH_EMPTY"

    many = [{"clientKey": f"k{i}", "sourceType": "url", "url": "https://example.com/a.png"} for i in range(201)]
    r_many = await client.post("/api/v1/images/download", json={"items": many})
    assert r_many.status_code == 400 and r_many.json()["error"]["code"] == "BATCH_ITEMS_EXCEEDED"

    dup = [
        {"clientKey": "same", "sourceType": "url", "url": "https://example.com/a.png"},
        {"clientKey": "same", "sourceType": "url", "url": "https://example.com/b.png"},
    ]
    r_dup = await client.post("/api/v1/images/download", json={"items": dup})
    assert r_dup.status_code == 422 and r_dup.json()["error"]["code"] == "INVALID_PARAMS"

    long_key = [{"clientKey": "x" * 121, "sourceType": "url", "url": "https://example.com/a.png"}]
    r_long = await client.post("/api/v1/images/download", json={"items": long_key})
    assert r_long.status_code == 422

    missing_url = [{"clientKey": "x", "sourceType": "url"}]
    r_miss = await client.post("/api/v1/images/download", json={"items": missing_url})
    assert r_miss.status_code == 422

    extra_field = [{"clientKey": "x", "sourceType": "url", "url": "https://example.com/a.png", "unexpected": 1}]
    r_ext = await client.post("/api/v1/images/download", json={"items": extra_field})
    assert r_ext.status_code == 422


@pytest.mark.asyncio
async def test_concurrency_out_of_order_strict_sequence_and_11_fields(
    img_client: tuple[httpx.AsyncClient, TempStore, Path, Settings],
    img_server: LocalImageServer,
) -> None:
    client, store, _r, _cfg = img_client
    delays_ms = [450, 30, 410, 60, 370, 90, 330, 120, 290, 150, 250, 180, 210, 200, 170, 20, 190, 15, 160, 10]
    req_items = [
        {"clientKey": f"asset-{i:02d}", "sourceType": "url", "url": img_server.url(f"/delay/{i}/{d}")}
        for i, d in enumerate(delays_ms)
    ]
    r = await client.post("/api/v1/images/download", json={"items": req_items, "allowPrivate": True})
    assert r.status_code == 200, r.text
    body = r.json()
    assert_batch_shape(body)
    assert len(body["items"]) == 20 and body["summary"]["ready"] == 20

    for i, item in enumerate(body["items"]):
        assert item["clientKey"] == req_items[i]["clientKey"] == f"asset-{i:02d}"
        rec = await store.get_readable_record(item["resourceId"])
        content = rec.abs_path.read_bytes()
        assert f"IMAGE-{i:03d}-".encode("ascii") in content, f"位置 {i} 图片字节张冠李戴"


@pytest.mark.asyncio
async def test_mixed_failures_and_all_ssrf_rejected_http_200_zero_tcp(
    img_client: tuple[httpx.AsyncClient, TempStore, Path, Settings],
    img_server: LocalImageServer,
) -> None:
    client, _s, _r, _cfg = img_client
    req_items = [
        {"clientKey": "ok1", "sourceType": "url", "url": img_server.url("/img/1")},
        {"clientKey": "f403", "sourceType": "url", "url": img_server.url("/always403")},
        {"clientKey": "ok2", "sourceType": "url", "url": img_server.url("/img/2")},
        {"clientKey": "fakehtml", "sourceType": "url", "url": img_server.url("/fake-html")},
        {"clientKey": "f404", "sourceType": "url", "url": img_server.url("/not-found")},
        {"clientKey": "linklocal", "sourceType": "url", "url": "http://169.254.10.20/x.png"},
    ]
    r = await client.post("/api/v1/images/download", json={"items": req_items, "allowPrivate": True, "baseUrl": ""})
    assert r.status_code == 200
    body = r.json()
    assert_batch_shape(body)
    assert [it["clientKey"] for it in body["items"]] == [it["clientKey"] for it in req_items]
    assert body["summary"] == {"total": 6, "ready": 2, "failed": 4, "skipped": 0}
    by_key = {it["clientKey"]: it for it in body["items"]}
    assert by_key["f403"]["error"]["code"] == "UPSTREAM_HTTP_ERROR"
    assert by_key["f403"]["error"]["details"]["upstreamStatus"] == 403
    assert by_key["fakehtml"]["error"]["code"] == "NON_IMAGE_CONTENT"
    assert (
        by_key["f404"]["error"]["code"] == "UPSTREAM_HTTP_ERROR"
        and by_key["f404"]["error"]["details"]["upstreamStatus"] == 404
    )
    assert by_key["linklocal"]["error"]["code"] == "SSRF_BLOCKED"  # 链路本地恒拒不受 allowPrivate=True 放行

    # 全内网请求 allowPrivate=False：整批 HTTP 200 全 failed，且 127.0.0.1 TCP 零到达
    hits_before = len(img_server.hits)
    ssrf_items = [
        {"clientKey": "s1", "sourceType": "url", "url": img_server.url("/img/9")},
        {"clientKey": "s2", "sourceType": "url", "url": "http://127.0.0.1:1/closed.png"},
    ]
    r_ssrf = await client.post("/api/v1/images/download", json={"items": ssrf_items, "allowPrivate": False})
    assert r_ssrf.status_code == 200
    b2 = r_ssrf.json()
    assert_batch_shape(b2)
    assert b2["summary"] == {"total": 2, "ready": 0, "failed": 2, "skipped": 0}
    assert all(it["error"]["code"] == "SSRF_BLOCKED" for it in b2["items"])
    assert len(img_server.hits) == hits_before, "内网 SSRF 拦截必须零 TCP 到达目标服务器"


@pytest.mark.asyncio
async def test_antileech_403_referer_retry_once(
    img_client: tuple[httpx.AsyncClient, TempStore, Path, Settings],
    img_server: LocalImageServer,
) -> None:
    client, _s, _r, _cfg = img_client
    base_url = "https://referer-page.example/post"
    r = await client.post(
        "/api/v1/images/download",
        json={
            "items": [{"clientKey": "a", "sourceType": "url", "url": img_server.url("/antileech")}],
            "allowPrivate": True,
            "baseUrl": base_url,
        },
    )
    assert r.status_code == 200 and r.json()["items"][0]["status"] == "ready"
    anti_hits = [ref for p, ref in img_server.hits if p == "/antileech"]
    assert anti_hits == ["", base_url]  # 首次无 Referer，403 后恰一次带 Referer 重试

    r2 = await client.post(
        "/api/v1/images/download",
        json={
            "items": [{"clientKey": "b", "sourceType": "url", "url": img_server.url("/always403")}],
            "allowPrivate": True,
            "baseUrl": base_url,
        },
    )
    it2 = r2.json()["items"][0]
    assert it2["status"] == "failed" and it2["error"]["code"] == "UPSTREAM_HTTP_ERROR"
    assert it2["error"]["details"]["upstreamStatus"] == 403
    h403 = [ref for p, ref in img_server.hits if p == "/always403"]
    assert h403 == ["", base_url]  # 403/403 仅重试 1 次共 2 次请求

    # baseUrl 为空时不带 Referer 重试
    r3 = await client.post(
        "/api/v1/images/download",
        json={
            "items": [{"clientKey": "c", "sourceType": "url", "url": img_server.url("/always403")}],
            "allowPrivate": True,
            "baseUrl": "",
        },
    )
    assert r3.json()["items"][0]["status"] == "failed"
    h403_after = [ref for p, ref in img_server.hits if p == "/always403"]
    assert len(h403_after) == 3 and h403_after[-1] == ""


@pytest.mark.asyncio
async def test_data_and_resource_zero_network_and_invalid_data_uri(
    img_client: tuple[httpx.AsyncClient, TempStore, Path, Settings],
    img_server: LocalImageServer,
) -> None:
    client, store, _r, _cfg = img_client
    pre_rec = await store.save_bytes(
        make_png(b"FROM-PKG-RESOURCE", 100),
        file_name="res-001-a1b2c3d4.png",
        mime_type="image/png",
        origin_kind=OriginKind.ZIP_ENTRY,
        set_id="e" * 32,
    )
    data_bytes = make_png(b"FROM-DATA-URI", 100)
    data_uri = "data:image/png;base64," + base64.b64encode(data_bytes).decode("ascii")

    hits_before = len(img_server.hits)
    payload = [
        {"clientKey": "d1", "sourceType": "data", "dataUri": data_uri, "url": img_server.url("/must-not-hit")},
        {
            "clientKey": "r1",
            "sourceType": "resource",
            "sourceResourceId": pre_rec.resource_id,
            "url": img_server.url("/also-must-not-hit"),
        },
        {"clientKey": "bad-d", "sourceType": "data", "dataUri": "data:image/png;base64,%%%invalid%%%"},
        {"clientKey": "r-missing", "sourceType": "resource", "sourceResourceId": "a" * 32},
    ]
    r = await client.post("/api/v1/images/download", json={"items": payload, "allowPrivate": False})
    assert r.status_code == 200, r.text
    body = r.json()
    assert_batch_shape(body)
    assert body["summary"]["ready"] == 2 and body["summary"]["failed"] == 2
    assert len(img_server.hits) == hits_before, "data 与 resource 分支必须零外网请求（即便误传 url）"

    items_by_key = {it["clientKey"]: it for it in body["items"]}
    d_rec = await store.get_readable_record(items_by_key["d1"]["resourceId"])
    assert d_rec.abs_path.read_bytes() == data_bytes and d_rec.origin_kind == OriginKind.DATA_IMAGE
    assert items_by_key["d1"]["fromCache"] is False

    r_rec = await store.get_readable_record(items_by_key["r1"]["resourceId"])
    assert r_rec.abs_path.read_bytes() == make_png(b"FROM-PKG-RESOURCE", 100)
    assert items_by_key["bad-d"]["error"]["code"] == "INVALID_DATA_URI"
    assert items_by_key["r-missing"]["error"]["code"] == "RESOURCE_NOT_FOUND"


@pytest.mark.asyncio
async def test_wx_fmt_magic_and_oversize_image_too_large(
    img_client: tuple[httpx.AsyncClient, TempStore, Path, Settings],
    img_server: LocalImageServer,
) -> None:
    client, _store, root, _cfg = img_client
    payload = [
        {"clientKey": "wx", "sourceType": "url", "url": img_server.url("/wx_fmt")},
        {"clientKey": "big", "sourceType": "url", "url": img_server.url("/big")},
    ]
    r = await client.post("/api/v1/images/download", json={"items": payload, "allowPrivate": True})
    assert r.status_code == 200
    body = r.json()
    assert_batch_shape(body)
    wx, big = body["items"]
    assert wx["status"] == "ready" and wx["ext"] == "jpg" and wx["mimeType"] == "image/jpeg"
    assert re.fullmatch(r"img-\d{3}-[0-9a-f]{8}\.jpg", wx["fileName"])
    assert wx["fileName"].endswith(".jpg")
    assert big["status"] == "failed" and big["error"]["code"] == "IMAGE_TOO_LARGE"
    assert big["error"]["code"] != "PAYLOAD_TOO_LARGE"
    # 超限图片无半截文件残留（wx 的合法 1 个文件仍在）
    all_files = [p for p in root.rglob("*") if p.is_file()]
    assert len(all_files) == 1 and all_files[0].stat().st_size > 0


@pytest.mark.asyncio
async def test_batch_bytes_limit_and_deadline_skipped_counts(
    img_client: tuple[httpx.AsyncClient, TempStore, Path, Settings],
    img_server: LocalImageServer,
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    client, _store, _r, _cfg = img_client
    # 1) 累计字节上限（并发 1 保证严格确定顺序）
    app.dependency_overrides[get_settings] = lambda: Settings(temp_dir=_cfg.temp_dir, image_concurrency=1)
    png72 = make_png(b"ABC", 72)
    uri72 = "data:image/png;base64," + base64.b64encode(png72).decode("ascii")
    monkeypatch.setattr(image_service, "IMAGE_BATCH_MAX_BYTES", 100)
    try:
        r = await client.post(
            "/api/v1/images/download",
            json={"items": [{"clientKey": f"b{i}", "sourceType": "data", "dataUri": uri72} for i in range(3)]},
        )
        assert r.status_code == 200
        body = r.json()
        assert body["summary"] == {"total": 3, "ready": 1, "failed": 2, "skipped": 2}
        assert body["items"][0]["status"] == "ready"
        assert body["items"][1]["error"]["code"] == "BATCH_BYTES_LIMIT_REACHED"
        assert body["items"][2]["error"]["code"] == "BATCH_BYTES_LIMIT_REACHED"
    finally:
        app.dependency_overrides[get_settings] = lambda: _cfg

    # 2) 批次 120s deadline 规则（用较小常量模拟快进预算，并发 1）
    app.dependency_overrides[get_settings] = lambda: Settings(temp_dir=_cfg.temp_dir, image_concurrency=1)
    monkeypatch.setattr(image_service, "IMAGE_BATCH_TIMEOUT_S", 0.35)
    payload2 = [
        {"clientKey": "fast", "sourceType": "data", "dataUri": uri72},
        {"clientKey": "slow", "sourceType": "url", "url": img_server.url("/delay/8/3000")},
        {"clientKey": "after-deadline", "sourceType": "data", "dataUri": uri72},
    ]
    try:
        r2 = await client.post("/api/v1/images/download", json={"items": payload2, "allowPrivate": True})
        assert r2.status_code == 200, r2.text
        body2 = r2.json()
        assert body2["items"][0]["status"] == "ready", "截止前已完成项必须保留 ready"
        assert body2["items"][1]["error"]["code"] == "BATCH_DEADLINE_EXCEEDED"
        assert body2["items"][2]["error"]["code"] == "BATCH_DEADLINE_EXCEEDED"
        assert body2["summary"] == {"total": 3, "ready": 1, "failed": 2, "skipped": 2}
    finally:
        app.dependency_overrides[get_settings] = lambda: _cfg


@pytest.mark.asyncio
async def test_cancellation_no_part_residue_and_propagates(
    img_client: tuple[httpx.AsyncClient, TempStore, Path, Settings],
    img_server: LocalImageServer,
) -> None:
    _client, store, root, settings = img_client
    from app.schemas.images import ImageDownloadRequest

    req = ImageDownloadRequest.model_validate(
        {
            "items": [
                {"clientKey": f"c{i}", "sourceType": "url", "url": img_server.url(f"/delay/{i}/6000")} for i in range(6)
            ],
            "allowPrivate": True,
        }
    )
    task = asyncio.create_task(image_service.download_image_batch(req, store, settings))
    await asyncio.sleep(0.35)
    task.cancel()
    with pytest.raises(asyncio.CancelledError):
        await task
    await asyncio.sleep(0.05)
    assert list(root.rglob("*.part")) == [], "取消后不得残留 .part 临时文件"
    # 本次取消批次目录已被清理（root 下无本次文件）
    assert [p for p in root.rglob("*") if p.is_file()] == []


@pytest.mark.asyncio
async def test_cache_hit_from_cache_true_independent_batch_and_ssrf_recheck(
    img_client: tuple[httpx.AsyncClient, TempStore, Path, Settings],
    img_server: LocalImageServer,
) -> None:
    client, store, _r, _cfg = img_client
    url = img_server.url("/img/42") + "?w=640&h=480"
    item = [{"clientKey": "c1", "sourceType": "url", "url": url}]

    r1 = await client.post("/api/v1/images/download", json={"items": item, "allowPrivate": True})
    b1 = r1.json()
    it1 = b1["items"][0]
    assert it1["status"] == "ready" and it1["fromCache"] is False

    hits_path_before = sum(1 for p, _ref in img_server.hits if p == "/img/42")

    # 第二次同 URL 请求：命中缓存 fromCache=True，新 resourceId、新 batchId 目录，未发新 HTTP
    r2 = await client.post("/api/v1/images/download", json={"items": item, "allowPrivate": True})
    b2 = r2.json()
    it2 = b2["items"][0]
    assert it2["status"] == "ready" and it2["fromCache"] is True
    assert b2["batchId"] != b1["batchId"] and it2["resourceId"] != it1["resourceId"]
    assert sum(1 for p, _ref in img_server.hits if p == "/img/42") == hits_path_before

    rec2 = await store.get_readable_record(it2["resourceId"])
    assert rec2.resource_set_id == b2["batchId"], "缓存复制记录必须位于新 batchId 目录"
    bytes2 = rec2.abs_path.read_bytes()

    # 删除原批次目录 -> 新批次资源依然完整可读
    await store.delete_set(b1["batchId"])
    with pytest.raises(DomainError):
        await store.get_readable_record(it1["resourceId"])
    still_readable = await store.get_readable_record(it2["resourceId"])
    assert still_readable.abs_path.read_bytes() == bytes2 and len(bytes2) >= 1

    # 当次 allowPrivate=False 重查缓存内网 URL：返回 HTTP 200 单项 SSRF_BLOCKED 且不发 TCP
    r3 = await client.post("/api/v1/images/download", json={"items": item, "allowPrivate": False})
    assert r3.status_code == 200
    it3 = r3.json()["items"][0]
    assert it3["status"] == "failed" and it3["error"]["code"] == "SSRF_BLOCKED"
    assert sum(1 for p, _ref in img_server.hits if p == "/img/42") == hits_path_before
