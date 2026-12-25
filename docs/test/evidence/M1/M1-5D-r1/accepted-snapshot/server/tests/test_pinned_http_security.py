from __future__ import annotations

import asyncio
import json
import ssl
import time
from collections.abc import AsyncIterator, Sequence
from pathlib import Path
from urllib.parse import quote, unquote

import pytest
import pytest_asyncio

from app.domain.errors import DomainError
from app.services.pinned_http import (
    ResolverFn,
    reset_global_semaphore_for_tests,
    safe_get_stream,
)

TLS_DIR = Path(__file__).resolve().parent / "fixtures" / "tls"
APP_DIR = Path(__file__).resolve().parents[1] / "app"


class LocalHttpSite:
    def __init__(self, redirect_https_ssl: ssl.SSLContext | None = None) -> None:
        self.server: asyncio.AbstractServer | None = None
        self.port = 0
        self.hits = 0
        self.hits_by_path: dict[str, int] = {}
        self.active = 0
        self.peak_active = 0
        self.hosts: list[str] = []
        self.referers: list[str | None] = []
        self.sni_names: list[str] = []
        self._tasks: set[asyncio.Task[None]] = set()
        self._ssl = redirect_https_ssl

    async def start(self) -> None:
        if self._ssl is not None:
            self._ssl.sni_callback = self._on_sni
        self.server = await asyncio.start_server(self._spawn, "127.0.0.1", 0, ssl=self._ssl)
        assert self.server.sockets is not None
        self.port = int(self.server.sockets[0].getsockname()[1])

    def _on_sni(self, _sslobj: object, name: str | None, _ctx: object) -> None:
        self.sni_names.append(name or "")

    def _spawn(self, reader: asyncio.StreamReader, writer: asyncio.StreamWriter) -> None:
        task = asyncio.create_task(self._handle(reader, writer))
        self._tasks.add(task)
        task.add_done_callback(self._tasks.discard)

    async def _handle(self, reader: asyncio.StreamReader, writer: asyncio.StreamWriter) -> None:
        self.active += 1
        self.peak_active = max(self.peak_active, self.active)
        try:
            raw_head = await asyncio.wait_for(reader.readuntil(b"\r\n\r\n"), timeout=8)
            lines = raw_head.decode("latin-1").split("\r\n")
            parts = lines[0].split(" ")
            path_full = parts[1] if len(parts) > 1 else "/"
            path = path_full.split("?", 1)[0]
            headers: dict[str, str] = {}
            for line in lines[1:]:
                if ":" in line:
                    k, v = line.split(":", 1)
                    headers[k.strip().lower()] = v.strip()

            self.hits += 1
            self.hits_by_path[path] = self.hits_by_path.get(path, 0) + 1
            self.hosts.append(headers.get("host", ""))
            self.referers.append(headers.get("referer"))

            status = 200
            extra_headers = ""
            body = b"ok-body"

            if path.startswith("/chain/"):
                segs = path.split("/")
                end_n, cur_n = int(segs[2]), int(segs[3])
                if cur_n < end_n:
                    status = 302
                    extra_headers = f"Location: /chain/{end_n}/{cur_n + 1}\r\n"
                    body = b"redirecting"
                else:
                    body = f"end-{end_n}".encode()
            elif path.startswith("/jump/"):
                target = path[len("/jump/") :]
                status = 302
                extra_headers = f"Location: {unquote(target)}\r\n"
                body = b"redirecting"
            elif path == "/host-info":
                body = json.dumps({"host": headers.get("host", ""), "ua": headers.get("user-agent", "")}).encode(
                    "utf-8"
                )
                extra_headers = "Content-Type: application/json; charset=utf-8\r\n"
            elif path.startswith("/status/"):
                status = int(path.rsplit("/", 1)[-1])
                body = f"status-{status}".encode()
            elif path == "/hotlink":
                if "referer" in headers:
                    body = b"hotlink-img-ok"
                else:
                    status = 403
                    body = b"no-referer-blocked"
            elif path == "/slow-head":
                await asyncio.sleep(0.45)
                body = b"slow-head-done"
            elif path == "/very-slow":
                await asyncio.sleep(3.0)
                body = b"very-slow-done"
            elif path == "/big-body":
                writer.write(b"HTTP/1.1 200 OK\r\nContent-Type: application/octet-stream\r\nConnection: close\r\n\r\n")
                chunk = b"A" * (64 * 1024)
                try:
                    for _ in range(256):
                        writer.write(chunk)
                        await writer.drain()
                        await asyncio.sleep(0.01)
                except (ConnectionError, BrokenPipeError):
                    return
                finally:
                    writer.close()
                return

            reason = {200: "OK", 302: "Found", 403: "Forbidden", 404: "Not Found", 500: "Internal Server Error"}.get(
                status, "Status"
            )
            head = (
                f"HTTP/1.1 {status} {reason}\r\n"
                f"{extra_headers}"
                f"Content-Length: {len(body)}\r\n"
                f"Content-Type: text/plain; charset=utf-8\r\n"
                f"Connection: close\r\n\r\n"
            )
            writer.write(head.encode("latin-1") + body)
            await writer.drain()
        except (TimeoutError, asyncio.IncompleteReadError, ConnectionError, BrokenPipeError):
            pass
        finally:
            self.active -= 1
            try:
                writer.close()
                await writer.wait_closed()
            except (ConnectionError, BrokenPipeError, RuntimeError):
                pass

    async def close(self) -> None:
        if self.server is not None:
            self.server.close()
            await self.server.wait_closed()
        if self._tasks:
            for t in list(self._tasks):
                t.cancel()
            await asyncio.gather(*list(self._tasks), return_exceptions=True)
            self._tasks.clear()


class HoneypotServer:
    def __init__(self) -> None:
        self.server: asyncio.AbstractServer | None = None
        self.port = 0
        self.connections = 0
        self._tasks: set[asyncio.Task[None]] = set()

    async def start(self) -> None:
        self.server = await asyncio.start_server(self._on_conn, "127.0.0.1", 0)
        assert self.server.sockets is not None
        self.port = int(self.server.sockets[0].getsockname()[1])

    def _on_conn(self, _r: asyncio.StreamReader, w: asyncio.StreamWriter) -> None:
        self.connections += 1

        async def _close() -> None:
            try:
                w.close()
                await w.wait_closed()
            except (ConnectionError, BrokenPipeError, RuntimeError):
                return

        t = asyncio.create_task(_close())
        self._tasks.add(t)
        t.add_done_callback(self._tasks.discard)

    async def close(self) -> None:
        if self.server is not None:
            self.server.close()
            await self.server.wait_closed()
        if self._tasks:
            await asyncio.gather(*list(self._tasks), return_exceptions=True)
            self._tasks.clear()


@pytest_asyncio.fixture
async def http_site() -> AsyncIterator[LocalHttpSite]:
    reset_global_semaphore_for_tests()
    site = LocalHttpSite()
    await site.start()
    try:
        yield site
    finally:
        await site.close()


@pytest_asyncio.fixture
async def honeypot() -> AsyncIterator[HoneypotServer]:
    hp = HoneypotServer()
    await hp.start()
    try:
        yield hp
    finally:
        await hp.close()


def static_dns(mapping: dict[str, Sequence[str]]) -> ResolverFn:
    async def _resolve(host: str, _port: int) -> Sequence[str]:
        if host in mapping:
            return mapping[host]
        # 回退默认解析（支持 IP 字面量）
        from app.services.pinned_http import resolve_host_ips

        return await resolve_host_ips(host, _port)

    return _resolve


@pytest.mark.asyncio
async def test_ssrf_vectors_fail_closed_with_zero_tcp_to_honeypot(honeypot: HoneypotServer) -> None:
    dns = static_dns(
        {
            "private-domain.test": ["10.12.0.5"],
            "cgnat-domain.test": ["100.64.10.20"],
            "multi-private.test": ["10.0.0.1", "192.168.1.5", "172.16.3.4"],
        }
    )
    hp = honeypot.port
    urls_and_cats = [
        (f"http://127.0.0.1:{hp}/admin", "loopback"),
        (f"http://[::1]:{hp}/admin", "loopback"),
        (f"http://localhost:{hp}/admin", "loopback"),
        (f"http://2130706433:{hp}/", "loopback"),
        (f"http://0x7f000001:{hp}/", "loopback"),
        (f"http://127.1:{hp}/", "loopback"),
        (f"http://0177.0.0.1:{hp}/", "loopback"),
        (f"http://private-domain.test:{hp}/", "private"),
        (f"http://cgnat-domain.test:{hp}/", "cgnat"),
        (f"http://multi-private.test:{hp}/", None),
        (f"http://169.254.169.254:{hp}/latest/meta-data", "linkLocal"),
        (f"http://169.254.1.1:{hp}/", "linkLocal"),
        (f"http://{'0.0.' + '0.0'}:{hp}/", "unspecified"),
        (f"http://[fe80::1]:{hp}/", "linkLocal"),
    ]

    for url, cat in urls_and_cats:
        with pytest.raises(DomainError) as ei:
            await safe_get_stream(url, allow_private=False, resolver=dns, connect_timeout=0.5, total_timeout=2.0)
        assert ei.value.code == "SSRF_BLOCKED", f"{url} 返回错误码 {ei.value.code} 不符合 SSRF_BLOCKED"
        assert ei.value.http_status == 403
        if cat is not None:
            assert ei.value.details.get("blockedCategory") == cat
        assert honeypot.connections == 0, f"SSRF 目标未授权却建立了 TCP 连接：{url}"

    # 恒拒地址即使 allow_private=True 也拒
    for hard_url in (f"http://169.254.169.254:{hp}/", f"http://{'0.0.' + '0.0'}:{hp}/"):
        with pytest.raises(DomainError) as ei2:
            await safe_get_stream(hard_url, allow_private=True, resolver=dns, connect_timeout=0.5, total_timeout=2.0)
        assert ei2.value.code == "SSRF_BLOCKED"
    assert honeypot.connections == 0

    # 非 http 协议直接拒绝，零网络到达
    for bad_proto in ("file:///etc/passwd", "ftp://127.0.0.1/x", "javascript:alert(1)"):
        with pytest.raises(DomainError) as ei3:
            await safe_get_stream(bad_proto, allow_private=True, resolver=dns)
        assert ei3.value.code == "UNSUPPORTED_PROTOCOL"
    assert honeypot.connections == 0


@pytest.mark.asyncio
async def test_allow_private_switch_ip_filtering_and_single_hop(http_site: LocalHttpSite) -> None:
    url = f"http://127.0.0.1:{http_site.port}/ok"
    with pytest.raises(DomainError) as ei:
        await safe_get_stream(url, allow_private=False)
    assert ei.value.code == "SSRF_BLOCKED"
    assert http_site.hits == 0

    r = await safe_get_stream(url, allow_private=True)
    assert r.status_code == 200 and r.body == b"ok-body"
    assert http_site.hits == 1

    # DNS 混合返回恒拒链路本地 + 可放行环回：仅连已验证允许 IP，绝不触碰链路本地
    mixed_resolver = static_dns({"mix-ips.example": ["169.254.1.1", "127.0.0.1"]})
    r2 = await safe_get_stream(
        f"http://mix-ips.example:{http_site.port}/ok", allow_private=True, resolver=mixed_resolver
    )
    assert r2.status_code == 200 and http_site.hits == 2

    # 同一文档域名当 allow_private=False 时全部解析 IP 未授权 → SSRF_BLOCKED 且服务端连接计数不变
    loop_only = static_dns({"local-alias.example": ["127.0.0.1"]})
    with pytest.raises(DomainError) as ei3:
        await safe_get_stream(
            f"http://local-alias.example:{http_site.port}/ok", allow_private=False, resolver=loop_only
        )
    assert ei3.value.code == "SSRF_BLOCKED"
    assert http_site.hits == 2


@pytest.mark.asyncio
async def test_redirect_manual_limit_and_redirect_ssrf_targets(
    http_site: LocalHttpSite, honeypot: HoneypotServer
) -> None:
    # 恰好 5 跳重定向允许
    r5 = await safe_get_stream(
        f"http://127.0.0.1:{http_site.port}/chain/5/0",
        allow_private=True,
        total_timeout=5.0,
    )
    assert r5.status_code == 200 and r5.body == b"end-5" and r5.redirect_count == 5

    # 第 6 跳重定向超限拒绝
    with pytest.raises(DomainError) as ei:
        await safe_get_stream(f"http://127.0.0.1:{http_site.port}/chain/6/0", allow_private=True, total_timeout=5.0)
    assert ei.value.code == "REDIRECT_LIMIT_EXCEEDED" and ei.value.http_status == 502

    # 重定向跳到链路本地恒拒地址 → REDIRECT_SSRF_BLOCKED（allow_private=True 也拦截）
    jump_linklocal = f"http://127.0.0.1:{http_site.port}/jump/" + quote("http://169.254.169.254/meta", safe="")
    with pytest.raises(DomainError) as ei2:
        await safe_get_stream(jump_linklocal, allow_private=True, total_timeout=5.0)
    assert ei2.value.code == "REDIRECT_SSRF_BLOCKED" and ei2.value.http_status == 403
    assert ei2.value.details.get("redirected") is True and ei2.value.details.get("blockedCategory") == "linkLocal"

    # 重定向跳到 file: 与 javascript: 与 userinfo → REDIRECT_SSRF_BLOCKED
    for target in ("file:///etc/passwd", "javascript:alert(1)", "http://u:p@127.0.0.1/x"):
        ju = f"http://127.0.0.1:{http_site.port}/jump/" + quote(target, safe="")
        with pytest.raises(DomainError) as ej:
            await safe_get_stream(ju, allow_private=True, total_timeout=5.0)
        assert ej.value.code == "REDIRECT_SSRF_BLOCKED" and ej.value.http_status == 403

    # allowPrivate=True 下内网到内网重定向全链一致放行
    jump_loop = f"http://127.0.0.1:{http_site.port}/jump/" + quote(f"http://127.0.0.1:{http_site.port}/ok", safe="")
    rj = await safe_get_stream(jump_loop, allow_private=True, total_timeout=5.0)
    assert rj.status_code == 200 and rj.redirect_count == 1 and rj.body == b"ok-body"
    assert honeypot.connections == 0


@pytest.mark.asyncio
async def test_fixed_ip_tls_sni_and_host_header_preserved() -> None:
    cert_path = TLS_DIR / "cert.pem"
    key_path = TLS_DIR / "key.pem"
    assert cert_path.exists() and key_path.exists(), "测试自签证书夹具缺失"

    server_ctx = ssl.SSLContext(ssl.PROTOCOL_TLS_SERVER)
    server_ctx.load_cert_chain(str(cert_path), str(key_path))
    site = LocalHttpSite(server_ctx)
    await site.start()

    client_ctx = ssl.create_default_context(cafile=str(cert_path))
    client_ctx.check_hostname = True
    client_ctx.verify_mode = ssl.CERT_REQUIRED

    dns = static_dns({"fake-tls.example": ["127.0.0.1"]})
    try:
        result = await safe_get_stream(
            f"https://fake-tls.example:{site.port}/host-info",
            allow_private=True,
            resolver=dns,
            ssl_context=client_ctx,
            total_timeout=5.0,
        )
        assert result.status_code == 200
        info = json.loads(result.body.decode("utf-8"))
        # 服务端收到原 Host（含非默认端口）与 TLS SNI，且客户端完成了 fake-tls.example 域名校验
        assert info["host"] == f"fake-tls.example:{site.port}"
        assert site.sni_names and site.sni_names[-1] == "fake-tls.example"
        assert result.redirect_count == 0
    finally:
        await site.close()


@pytest.mark.asyncio
async def test_separate_client_no_keepalive_leak_and_env_proxy_ignored(
    http_site: LocalHttpSite, honeypot: HoneypotServer, monkeypatch: pytest.MonkeyPatch
) -> None:
    url = f"http://127.0.0.1:{http_site.port}/ok"
    r1 = await safe_get_stream(url, allow_private=True)
    assert r1.status_code == 200 and http_site.hits == 1

    # 前一次 allow_private=True 建立的 socket 不得复用到下一次 allow_private=False 请求
    with pytest.raises(DomainError) as ei:
        await safe_get_stream(url, allow_private=False)
    assert ei.value.code == "SSRF_BLOCKED"
    assert http_site.hits == 1

    # 设置 HTTP_PROXY / HTTPS_PROXY / ALL_PROXY 蜜罐，验证 trust_env=False 下蜜罐命中 0 次
    proxy_url = f"http://127.0.0.1:{honeypot.port}"
    for key in ("HTTP_PROXY", "HTTPS_PROXY", "ALL_PROXY", "http_proxy", "https_proxy", "all_proxy"):
        monkeypatch.setenv(key, proxy_url)
    r2 = await safe_get_stream(url, allow_private=True)
    assert r2.status_code == 200 and http_site.hits == 2
    assert honeypot.connections == 0


@pytest.mark.asyncio
async def test_global_semaphore_20_peak_stream_limit_timeout_and_referer_retry(http_site: LocalHttpSite) -> None:
    reset_global_semaphore_for_tests()
    slow_url = f"http://127.0.0.1:{http_site.port}/slow-head"
    results = await asyncio.gather(
        *(safe_get_stream(slow_url, allow_private=True, total_timeout=8.0) for _ in range(30))
    )
    assert all(r.status_code == 200 and r.body == b"slow-head-done" for r in results)
    assert 5 <= http_site.peak_active <= 20, f"并发瞬时活跃连接峰值 {http_site.peak_active} 未落在 (5, 20] 区间"

    # 流式超字节立即中止（max_bytes=512KB，远小于上游 16MB 体）
    t0 = time.monotonic()
    with pytest.raises(DomainError) as e_big:
        await safe_get_stream(
            f"http://127.0.0.1:{http_site.port}/big-body", allow_private=True, max_bytes=512 * 1024, total_timeout=8.0
        )
    assert e_big.value.code == "PAYLOAD_TOO_LARGE" and e_big.value.http_status == 413
    assert time.monotonic() - t0 < 4.0

    # 总 deadline 超时映射 UPSTREAM_TIMEOUT（传入较短 total_timeout 验证机制，且默认参数恒为 15s）
    t1 = time.monotonic()
    with pytest.raises(DomainError) as e_to:
        await safe_get_stream(f"http://127.0.0.1:{http_site.port}/very-slow", allow_private=True, total_timeout=0.6)
    assert e_to.value.code == "UPSTREAM_TIMEOUT" and e_to.value.http_status == 504
    assert e_to.value.details.get("phase") in ("connect", "read", "total")
    assert time.monotonic() - t1 < 2.0

    # 上游非 2xx 映射 UPSTREAM_HTTP_ERROR 并带 upstreamStatus
    with pytest.raises(DomainError) as e_403:
        await safe_get_stream(f"http://127.0.0.1:{http_site.port}/status/403", allow_private=True, total_timeout=4.0)
    assert e_403.value.code == "UPSTREAM_HTTP_ERROR" and e_403.value.http_status == 502
    assert e_403.value.details.get("upstreamStatus") == 403

    # 防盗链 403 无 Referer → 带 baseUrl Referer 重试一次成功
    r_ref = await safe_get_stream(
        f"http://127.0.0.1:{http_site.port}/hotlink",
        allow_private=True,
        referer_retry_base="https://origin.example/post",
        total_timeout=4.0,
    )
    assert r_ref.status_code == 200 and r_ref.body == b"hotlink-img-ok"
    assert http_site.referers[-2:] == [None, "https://origin.example/post"]


def test_only_pinned_http_module_creates_async_client() -> None:
    offenders: list[str] = []
    for py in APP_DIR.rglob("*.py"):
        rel = py.relative_to(APP_DIR).as_posix()
        if rel == "services/pinned_http.py":
            continue
        text = py.read_text(encoding="utf-8")
        if "AsyncClient" in text:
            offenders.append(rel)
    assert offenders == [], f"以下模块绕过统一出站通道创建 AsyncClient：{offenders}"
