from __future__ import annotations

import asyncio
import ipaddress
import logging
import socket
import ssl
import time
from collections.abc import Awaitable, Callable, Iterable, Sequence
from dataclasses import dataclass, field
from typing import TYPE_CHECKING
from urllib.parse import urljoin

import httpcore
import httpx

from app.core.config import Settings, get_settings
from app.core.constants import (
    CONNECT_TIMEOUT_S,
    DESKTOP_USER_AGENT,
    HTML_MAX_BYTES,
    OUTBOUND_GLOBAL_CONCURRENCY,
    REDIRECT_STATUS_CODES,
    STREAM_CHUNK_BYTES,
    TOTAL_TIMEOUT_S,
)
from app.domain.errors import DomainError
from app.domain.ip_policy import classify_blocked_ip, is_ip_allowed
from app.domain.url_guard import validate_http_url

if TYPE_CHECKING:
    from httpcore._backends.base import SOCKET_OPTION, AsyncNetworkStream

logger = logging.getLogger(__name__)

ResolverFn = Callable[[str, int], Awaitable[Sequence[str]]]

# 全局出站并发信号量（按事件循环惰性绑定，避免跨测试 loop 串绑定异常）
_global_semaphore: asyncio.Semaphore | None = None
_global_semaphore_loop: asyncio.AbstractEventLoop | None = None


def _get_global_semaphore() -> asyncio.Semaphore:
    global _global_semaphore, _global_semaphore_loop
    loop = asyncio.get_running_loop()
    if _global_semaphore is None or _global_semaphore_loop is not loop:
        _global_semaphore = asyncio.Semaphore(OUTBOUND_GLOBAL_CONCURRENCY)
        _global_semaphore_loop = loop
    return _global_semaphore


def reset_global_semaphore_for_tests() -> None:
    global _global_semaphore, _global_semaphore_loop
    _global_semaphore = None
    _global_semaphore_loop = None


@dataclass(frozen=True)
class SafeFetchResult:
    status_code: int
    headers: dict[str, str]
    body: bytes
    final_url: str
    redirect_count: int
    used_proxy: bool = False
    extra: dict[str, object] = field(default_factory=dict)


def _normalize_ip_str(ip_raw: str) -> str | None:
    try:
        ip = ipaddress.ip_address(str(ip_raw).strip())
    except ValueError:
        return None
    if isinstance(ip, ipaddress.IPv6Address) and ip.ipv4_mapped is not None:
        return str(ip.ipv4_mapped)
    return str(ip)


async def resolve_host_ips(host: str, port: int) -> list[str]:
    """默认 DNS 解析：IP 字面量直接返回自身，域名通过 run_in_executor 调用 getaddrinfo 不阻塞事件循环。"""
    normalized = _normalize_ip_str(host)
    if normalized is not None:
        return [normalized]
    loop = asyncio.get_running_loop()
    try:
        infos = await loop.run_in_executor(
            None,
            lambda: socket.getaddrinfo(host, port, socket.AF_UNSPEC, socket.SOCK_STREAM),
        )
    except socket.gaierror as exc:
        raise DomainError(
            "DNS_RESOLVE_FAILED", 502, "无法解析该域名的网络地址（DNS 失败）", {"phase": "connect"}
        ) from exc
    except OSError as exc:
        raise DomainError("DNS_RESOLVE_FAILED", 502, "域名地址解析失败", {"phase": "connect"}) from exc

    out: list[str] = []
    for info in infos:
        sockaddr = info[4]
        if sockaddr and isinstance(sockaddr[0], str):
            ip_norm = _normalize_ip_str(sockaddr[0])
            if ip_norm is not None and ip_norm not in out:
                out.append(ip_norm)
    if not out:
        raise DomainError("DNS_RESOLVE_FAILED", 502, "域名未解析出任何可用 IP 地址", {"phase": "connect"})
    return out


class PinnedIpNetworkBackend(httpcore.AsyncNetworkBackend):
    """固定已验证 IP 列表的网络后端：connect_tcp 忽略未验证域名做二次 DNS 解析，只连传入的已验证 IP。"""

    def __init__(
        self,
        inner: httpcore.AsyncNetworkBackend | None = None,
        *,
        verified_ips: Sequence[str],
        allow_private: bool = False,
        on_attempt: Callable[[str, int], None] | None = None,
    ) -> None:
        self._inner = inner or httpcore.AnyIOBackend()
        self._verified_ips = list(verified_ips)
        self._allow_private = allow_private
        self._on_attempt = on_attempt

    async def connect_tcp(
        self,
        host: str,
        port: int,
        timeout: float | None = None,  # noqa: ASYNC109 - 接口固定参数名，由 httpcore 关键字调用
        local_address: str | None = None,
        socket_options: Iterable[SOCKET_OPTION] | None = None,
    ) -> AsyncNetworkStream:
        del host  # 故意不使用 http 请求域名去重新做 socket DNS 解析（防 DNS rebinding）；SNI/Host 由上层保留
        last_exc: Exception | None = None
        tried = False

        for ip_str in self._verified_ips:
            if not is_ip_allowed(ip_str, self._allow_private):
                last_exc = httpcore.ConnectError(f"SSRF_BLOCKED:{classify_blocked_ip(ip_str)}")
                continue
            tried = True
            if self._on_attempt is not None:
                self._on_attempt(ip_str, port)
            try:
                # inner.connect_tcp 只接收数字 IP 字符串；httpcore 随后 start_tls 使用原 origin.host 作 SNI
                return await self._inner.connect_tcp(
                    ip_str,
                    port,
                    timeout=timeout,
                    local_address=local_address,
                    socket_options=socket_options,
                )
            except (httpcore.ConnectTimeout, TimeoutError) as exc:
                last_exc = httpcore.ConnectTimeout(str(exc) or "connect timeout")
                continue
            except (httpcore.ConnectError, OSError, ValueError) as exc:
                last_exc = exc
                continue

        if not tried:
            raise httpcore.ConnectError("SSRF_BLOCKED:no_allowed_ip") from last_exc
        if isinstance(last_exc, httpcore.ConnectTimeout):
            raise last_exc
        raise httpcore.ConnectError(
            f"CONNECT_FAILED:{type(last_exc).__name__ if last_exc else 'unknown'}"
        ) from last_exc

    async def connect_unix_socket(
        self,
        path: str,
        timeout: float | None = None,  # noqa: ASYNC109 - 接口固定参数名
        socket_options: Iterable[SOCKET_OPTION] | None = None,
    ) -> AsyncNetworkStream:
        raise httpcore.ConnectError("CONNECT_FAILED:unix_socket_disabled")

    async def sleep(self, seconds: float) -> None:
        await self._inner.sleep(seconds)


class SafeAsyncHTTPTransport(httpx.AsyncHTTPTransport):
    """直连固定 IP 的 httpx 传输适配器（替换内部 _pool 注入自定义 network_backend）。

    注意：替换 `transport._pool` 为对 httpx 私有属性的受控使用（仅锁定在 httpx==0.29.0 / httpcore==1.0.9，
    任何版本升级必须重跑 SNI/Host/keep-alive 隔离回归测试）；proxy 非空时代理路径保留 httpx 原生代理池。
    """

    def __init__(
        self,
        verified_ips: Sequence[str],
        allow_private: bool,
        *,
        ssl_context: ssl.SSLContext | None = None,
        max_connections: int = 10,
        proxy: str | None = None,
    ) -> None:
        ssl_ctx = ssl_context if ssl_context is not None else ssl.create_default_context()
        limits = httpx.Limits(max_connections=max_connections, max_keepalive_connections=max_connections)
        super().__init__(
            verify=ssl_ctx,
            trust_env=False,
            http1=True,
            http2=False,
            limits=limits,
            proxy=proxy,
            retries=0,
        )
        if proxy is None:
            pool = httpcore.AsyncConnectionPool(
                ssl_context=ssl_ctx,
                max_connections=max_connections,
                max_keepalive_connections=max_connections,
                keepalive_expiry=5.0,
                http1=True,
                http2=False,
                retries=0,
                network_backend=PinnedIpNetworkBackend(
                    httpcore.AnyIOBackend(),
                    verified_ips=verified_ips,
                    allow_private=allow_private,
                ),
            )
            # 受控替换内部连接池：mypy 推断 _pool 类型匹配 AsyncConnectionPool，版本升级须重跑 SNI/Host 回归
            self._pool = pool


def _extract_domain_error(exc: BaseException) -> DomainError | None:
    seen: set[int] = set()
    cur: BaseException | None = exc
    while cur is not None and id(cur) not in seen:
        seen.add(id(cur))
        if isinstance(cur, DomainError):
            return cur
        cur = cur.__cause__ or cur.__context__
    return None


def _is_message_ssrf_blocked(exc: BaseException) -> bool:
    seen: set[int] = set()
    cur: BaseException | None = exc
    while cur is not None and id(cur) not in seen:
        seen.add(id(cur))
        msg = str(cur)
        if "SSRF_BLOCKED:" in msg:
            return True
        cur = cur.__cause__ or cur.__context__
    return False


def _clean_request_headers(base_headers: dict[str, str] | None) -> dict[str, str]:
    hdrs: dict[str, str] = {"User-Agent": DESKTOP_USER_AGENT, "Accept": "*/*"}
    if base_headers:
        for k, v in base_headers.items():
            hdrs[k] = v
    # 绝不携带用户 Cookie / 代理凭证 / 手动伪造 Host；Cookie 头全程剔除
    forbidden_keys = {"cookie", "proxy-authorization", "host", "content-length"}
    return {k: v for k, v in hdrs.items() if k.lower() not in forbidden_keys}


def _filter_response_headers(headers: httpx.Headers) -> dict[str, str]:
    return {k.lower(): v for k, v in headers.items() if k.lower() not in ("set-cookie", "cookie")}


async def _execute_http_get_once(
    target_url: str,
    verified_ips: Sequence[str],
    *,
    allow_private: bool,
    req_headers: dict[str, str],
    max_bytes: int,
    limit_label: str,
    connect_timeout: float,
    remaining_total: float,
    ssl_context: ssl.SSLContext | None,
    proxy_url: str,
) -> SafeFetchResult:
    read_timeout = max(0.2, remaining_total)
    client_timeout = httpx.Timeout(
        connect=max(0.1, min(connect_timeout, remaining_total)),
        read=read_timeout,
        write=read_timeout,
        pool=max(0.1, min(connect_timeout, remaining_total)),
    )
    try:
        if proxy_url:
            # 代理模式：由代理服务器代解析与出网，本进程不套固定 IP 连接池（调用前仍做 URL/IP 字面量预检）
            async with httpx.AsyncClient(
                proxy=proxy_url,
                trust_env=False,
                follow_redirects=False,
                timeout=client_timeout,
            ) as client:
                async with client.stream("GET", target_url, headers=req_headers) as resp:
                    buf = bytearray()
                    async for chunk in resp.aiter_bytes(STREAM_CHUNK_BYTES):
                        buf.extend(chunk)
                        if len(buf) > max_bytes:
                            raise DomainError(
                                "PAYLOAD_TOO_LARGE", 413, "上游响应体字节数超过大小上限", {"limit": limit_label}
                            )
                    return SafeFetchResult(
                        status_code=resp.status_code,
                        headers=_filter_response_headers(resp.headers),
                        body=bytes(buf),
                        final_url=str(resp.url),
                        redirect_count=0,
                        used_proxy=True,
                    )
        else:
            transport = SafeAsyncHTTPTransport(
                verified_ips,
                allow_private,
                ssl_context=ssl_context,
                max_connections=10,
            )
            async with httpx.AsyncClient(
                transport=transport,
                trust_env=False,
                follow_redirects=False,
                timeout=client_timeout,
            ) as client:
                async with client.stream("GET", target_url, headers=req_headers) as resp:
                    buf = bytearray()
                    async for chunk in resp.aiter_bytes(STREAM_CHUNK_BYTES):
                        buf.extend(chunk)
                        if len(buf) > max_bytes:
                            raise DomainError(
                                "PAYLOAD_TOO_LARGE", 413, "上游响应体字节数超过大小上限", {"limit": limit_label}
                            )
                    return SafeFetchResult(
                        status_code=resp.status_code,
                        headers=_filter_response_headers(resp.headers),
                        body=bytes(buf),
                        final_url=str(resp.url),
                        redirect_count=0,
                        used_proxy=False,
                    )
    except DomainError:
        raise
    except (httpx.ConnectTimeout, httpcore.ConnectTimeout) as exc:
        raise DomainError("UPSTREAM_TIMEOUT", 504, "连接目标服务器超时", {"phase": "connect"}) from exc
    except (httpx.ReadTimeout, httpx.WriteTimeout, httpx.PoolTimeout, httpx.TimeoutException, TimeoutError) as exc:
        raise DomainError("UPSTREAM_TIMEOUT", 504, "目标站点响应超时（读取或总预算到期）", {"phase": "read"}) from exc
    except (httpx.ConnectError, httpcore.ConnectError) as exc:
        if _is_message_ssrf_blocked(exc):
            raise DomainError("SSRF_BLOCKED", 403, "目标地址被安全策略拦截", {"blockedCategory": "private"}) from exc
        raise DomainError(
            "UPSTREAM_CONNECT_FAILED", 502, "无法连接到目标服务器，目标可能未开放或拒绝连接", {"phase": "connect"}
        ) from exc
    except httpx.InvalidURL as exc:
        # 请求 URL 已被 validate_http_url 预检通过，流式请求内抛出的 InvalidURL 来自上游非法 Location 跳转头
        # （例如 Location: javascript:alert(1)，httpx 在 follow_redirects=False 下仍内部解析 Location 报错）
        raise DomainError(
            "REDIRECT_SSRF_BLOCKED",
            403,
            "上游返回了非法的跳转地址，已被安全策略拦截",
            {"blockedCategory": "invalidRedirectLocation", "reasonCode": "INVALID_REDIRECT_URL"},
        ) from exc
    except httpx.HTTPError as exc:
        raise DomainError("UPSTREAM_CONNECT_FAILED", 502, "目标服务器连接中断或协议异常", {"phase": "read"}) from exc


async def safe_get_stream(
    url: str,
    *,
    allow_private: bool,
    headers: dict[str, str] | None = None,
    max_bytes: int = HTML_MAX_BYTES,
    connect_timeout: float = CONNECT_TIMEOUT_S,
    total_timeout: float = TOTAL_TIMEOUT_S,
    referer_retry_base: str | None = None,
    settings: Settings | None = None,
    resolver: ResolverFn | None = None,
    ssl_context: ssl.SSLContext | None = None,
    limit_label: str = "htmlBytes",
) -> SafeFetchResult:
    """全后端唯一出站安全 GET 通道：协议预检 → DNS → fail-closed IP 过滤 → 固定 IP 连接 → 手动逐跳重定向。

    - `allowPrivate` 对整条重定向链一致生效，每次请求独立创建并关闭 client（防 keep-alive 跨授权串线）；
    - 全局信号量 `OUTBOUND_GLOBAL_CONCURRENCY`（20）保护出站连接与流式读取；
    - `total_timeout` 为整条链（含重定向与 Referer 重试与流式读取）共享总 deadline。
    """
    active_settings = settings if settings is not None else get_settings()
    proxy_url = active_settings.trusted_proxy_url.strip() if active_settings.trusted_proxy_url else ""
    if proxy_url:
        logger.warning(
            "已启用受信代理模式：域名解析与出口由代理执行，内网目标拦截依赖本地 URL/IP 字面量预检"
            "与代理侧策略（代理出口边界已变化）"
        )

    base_headers = _clean_request_headers(headers)
    referer_valid = False
    if referer_retry_base:
        try:
            referer_valid = validate_http_url(referer_retry_base).scheme in ("http", "https")
        except DomainError:
            referer_valid = False

    resolver_fn: ResolverFn = resolver if resolver is not None else resolve_host_ips
    sem = _get_global_semaphore()

    current_url = url
    redirect_count = 0
    referer_retried_for_url: set[str] = set()

    deadline_ts = time.monotonic() + total_timeout

    async with sem:
        try:
            async with asyncio.timeout(total_timeout):
                while True:
                    try:
                        validated = validate_http_url(current_url)
                    except DomainError as url_err:
                        if redirect_count > 0:
                            raise DomainError(
                                "REDIRECT_SSRF_BLOCKED",
                                403,
                                "页面跳转目标未通过安全策略（协议或地址非法）",
                                {
                                    "redirectCount": redirect_count,
                                    "redirected": True,
                                    "reasonCode": url_err.code,
                                },
                            ) from url_err
                        raise

                    if proxy_url:
                        # 代理模式仅对 IP 字面量做本地策略预检；域名出口由代理负责
                        if validated.is_ip_literal and not is_ip_allowed(validated.host, allow_private):
                            cat = classify_blocked_ip(validated.host)
                            code = "REDIRECT_SSRF_BLOCKED" if redirect_count > 0 else "SSRF_BLOCKED"
                            raise DomainError(
                                code, 403, "目标地址被安全策略拦截", {"host": validated.host, "blockedCategory": cat}
                            )
                        verified_ips: list[str] = []
                    else:
                        try:
                            raw_ips = list(await resolver_fn(validated.host, validated.port))
                        except DomainError as dns_err:
                            if redirect_count > 0:
                                dns_err.details.setdefault("redirectCount", redirect_count)
                            raise
                        normalized_ips: list[str] = []
                        for ip_item in raw_ips:
                            norm = _normalize_ip_str(ip_item)
                            if norm is not None and norm not in normalized_ips:
                                normalized_ips.append(norm)

                        allowed_ips = [ip_str for ip_str in normalized_ips if is_ip_allowed(ip_str, allow_private)]
                        if not allowed_ips:
                            first_blocked = normalized_ips[0] if normalized_ips else ""
                            cat = classify_blocked_ip(first_blocked) if first_blocked else "unresolved"
                            code = "REDIRECT_SSRF_BLOCKED" if redirect_count > 0 else "SSRF_BLOCKED"
                            msg = (
                                "页面跳转目标指向受保护的内网/本机地址，已被拦截"
                                if redirect_count > 0
                                else "目标地址指向内网或本机，已被安全策略拦截"
                            )
                            details: dict[str, object] = {"host": validated.host, "blockedCategory": cat}
                            if redirect_count > 0:
                                details["redirectCount"] = redirect_count
                                details["redirected"] = True
                            raise DomainError(code, 403, msg, details)
                        verified_ips = allowed_ips

                    remaining = max(0.2, deadline_ts - time.monotonic())
                    hop_result = await _execute_http_get_once(
                        validated.url,
                        verified_ips,
                        allow_private=allow_private,
                        req_headers=base_headers,
                        max_bytes=max_bytes,
                        limit_label=limit_label,
                        connect_timeout=connect_timeout,
                        remaining_total=remaining,
                        ssl_context=ssl_context,
                        proxy_url=proxy_url,
                    )

                    # 防盗链 Referer 单次重试：首次 403 且 referer_retry_base 合法时重试一次（同一总 deadline 内）
                    if (
                        hop_result.status_code == 403
                        and referer_valid
                        and referer_retry_base
                        and validated.url not in referer_retried_for_url
                    ):
                        referer_retried_for_url.add(validated.url)
                        retry_headers = dict(base_headers)
                        retry_headers["Referer"] = referer_retry_base
                        hop_result = await _execute_http_get_once(
                            validated.url,
                            verified_ips,
                            allow_private=allow_private,
                            req_headers=retry_headers,
                            max_bytes=max_bytes,
                            limit_label=limit_label,
                            connect_timeout=connect_timeout,
                            remaining_total=max(0.2, remaining),
                            ssl_context=ssl_context,
                            proxy_url=proxy_url,
                        )

                    location = hop_result.headers.get("location")
                    if hop_result.status_code in REDIRECT_STATUS_CODES and location:
                        if redirect_count >= 5:
                            raise DomainError(
                                "REDIRECT_LIMIT_EXCEEDED",
                                502,
                                "页面重定向次数超过 5 次上限，已中止抓取",
                                {"redirectCount": redirect_count},
                            )
                        next_url = urljoin(validated.url, location)
                        redirect_count += 1
                        current_url = next_url
                        continue

                    if hop_result.status_code < 200 or hop_result.status_code >= 300:
                        raise DomainError(
                            "UPSTREAM_HTTP_ERROR",
                            502,
                            f"目标站点返回异常 HTTP 状态（{hop_result.status_code}）",
                            {"upstreamStatus": hop_result.status_code},
                        )

                    final_headers = dict(hop_result.headers)
                    return SafeFetchResult(
                        status_code=hop_result.status_code,
                        headers=final_headers,
                        body=hop_result.body,
                        final_url=hop_result.final_url,
                        redirect_count=redirect_count,
                        used_proxy=hop_result.used_proxy,
                    )
        except TimeoutError as exc:
            raise DomainError(
                "UPSTREAM_TIMEOUT",
                504,
                f"目标站点请求总时长超过 {total_timeout:g}s 上限",
                {"phase": "total"},
            ) from exc
        except DomainError as domain_exc:
            raise domain_exc
        except Exception as exc:
            mapped = _extract_domain_error(exc)
            if mapped is not None:
                raise mapped from exc
            raise


__all__ = [
    "SafeFetchResult",
    "PinnedIpNetworkBackend",
    "SafeAsyncHTTPTransport",
    "safe_get_stream",
    "resolve_host_ips",
    "reset_global_semaphore_for_tests",
    "ResolverFn",
]
