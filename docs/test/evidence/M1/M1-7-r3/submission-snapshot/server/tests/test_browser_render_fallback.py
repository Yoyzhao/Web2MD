from __future__ import annotations

import asyncio
import json
import logging
import os
import shutil
import subprocess
import sys
import tempfile
import types
from pathlib import Path
from typing import Any

import pytest

from app.core.config import Settings
from app.domain.errors import DomainError
from app.schemas.fetch import FetchRequest
from app.services import browser_render_service, fetch_service, pinned_http
from app.services.browser_render_service import BrowserRenderError, BrowserRenderResult
from app.services.pinned_http import SafeFetchResult

NODE_CDP_SCRIPT = Path(__file__).resolve().parents[1] / "scripts" / "chrome_cdp_render.mjs"


def _enable_fallback(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setenv("W2M_BROWSER_RENDER_FALLBACK", "1")
    monkeypatch.setattr(browser_render_service, "find_chrome_executable", lambda: "C:/fake/chrome.exe")
    monkeypatch.setattr(browser_render_service, "find_node_executable", lambda: "node")


def _fake_static_result(
    html: str, *, final_url: str = "https://spa.example.com/page", redirect_count: int = 0
) -> SafeFetchResult:
    return SafeFetchResult(
        status_code=200,
        headers={"content-type": "text/html; charset=utf-8"},
        body=html.encode("utf-8"),
        final_url=final_url,
        redirect_count=redirect_count,
    )


def _shell_html() -> str:
    scripts = "".join(f"<script>window.__x{i}=1;</script>" for i in range(6))
    return (
        "<!DOCTYPE html><html><head><title>Shell</title></head>"
        f"<body><div id='root'>加载中</div>{scripts}</body></html>"
    )


def _rendered_html(marker: str = "渲染正文") -> str:
    para = (marker + "：群机器人自动化通知支持业务告警、消息模板与开放接口调用示例。") * 35
    return (
        "<!DOCTYPE html><html><head><meta charset='utf-8'><title>渲染标题 - 文档</title></head>"
        f"<body><article><h1>渲染主标题</h1><p>{para}</p><pre><code>line1\nline2</code></pre></article></body></html>"
    )


def _ok_render(**overrides: Any) -> BrowserRenderResult:
    kw: dict[str, Any] = {
        "html": _rendered_html(),
        "final_url": "https://spa.example.com/page",
        "title": "渲染标题 - 文档",
        "visible_chars": 3000,
        "materialized_monaco_blocks": 3,
        "elapsed_ms": 4200,
    }
    kw.update(overrides)
    return BrowserRenderResult(**kw)


def test_enabled_flag_parsing_and_capability_detection(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setattr(browser_render_service, "find_chrome_executable", lambda: "C:/chrome.exe")
    monkeypatch.setattr(browser_render_service, "find_node_executable", lambda: "node")
    for val in ("1", "true", "TRUE", "on", ""):
        monkeypatch.setenv("W2M_BROWSER_RENDER_FALLBACK", val)
        assert browser_render_service.is_browser_render_fallback_enabled() is True
    for val in ("0", "false", "False", "OFF", "no"):
        monkeypatch.setenv("W2M_BROWSER_RENDER_FALLBACK", val)
        assert browser_render_service.is_browser_render_fallback_enabled() is False
    monkeypatch.delenv("W2M_BROWSER_RENDER_FALLBACK")
    assert browser_render_service.is_browser_render_fallback_enabled() is True

    monkeypatch.setenv("W2M_BROWSER_RENDER_FALLBACK", "1")
    monkeypatch.setattr(browser_render_service, "find_chrome_executable", lambda: None)
    assert browser_render_service.is_browser_render_fallback_enabled() is False
    monkeypatch.setattr(browser_render_service, "find_chrome_executable", lambda: "C:/chrome.exe")
    monkeypatch.setattr(browser_render_service, "find_node_executable", lambda: None)
    assert browser_render_service.is_browser_render_fallback_enabled() is False


@pytest.mark.asyncio
async def test_fallback_only_triggers_on_static_spa_shell_when_enabled(monkeypatch: pytest.MonkeyPatch) -> None:
    calls: list[tuple[str, bool, float]] = []

    async def fake_render(final_url: str, *, allow_private: bool, timeout_s: float) -> BrowserRenderResult:
        calls.append((final_url, allow_private, timeout_s))
        return _ok_render()

    monkeypatch.setattr(browser_render_service, "render_spa_with_browser", fake_render)
    monkeypatch.setattr(fetch_service, "render_spa_with_browser", fake_render, raising=False)
    _enable_fallback(monkeypatch)
    req = FetchRequest(url="https://spa.example.com/page", allow_private=False)
    settings = Settings()

    # 非 SPA 静态页不触发
    normal_html = "<html><body><article><p>" + ("普通静态正文内容。" * 40) + "</p></article></body></html>"

    async def fake_static_normal(*_a: Any, **_kw: Any) -> SafeFetchResult:
        return _fake_static_result(normal_html)

    monkeypatch.setattr(pinned_http, "safe_get_stream", fake_static_normal)
    r_normal = await fetch_webpage_safe(req, settings)
    assert r_normal.charset == "utf-8"
    assert "普通静态正文内容" in r_normal.html
    assert len(calls) == 0

    # SPA 空壳但环境开关关闭时不触发
    monkeypatch.setenv("W2M_BROWSER_RENDER_FALLBACK", "0")

    async def fake_static_spa(*_a: Any, **_kw: Any) -> SafeFetchResult:
        return _fake_static_result(_shell_html())

    monkeypatch.setattr(pinned_http, "safe_get_stream", fake_static_spa)
    r_disabled = await fetch_webpage_safe(req, settings)
    assert "LIKELY_SPA_SHELL" in [w.code for w in r_disabled.warnings]
    assert len(calls) == 0

    # 开启后触发并替换为渲染 HTML，不输出 LIKELY_SPA_SHELL / NON_UTF8_CONVERTED，保留重定向信息
    monkeypatch.setenv("W2M_BROWSER_RENDER_FALLBACK", "1")
    redirected_render = _ok_render(final_url="https://spa.example.com/final-landing")

    async def fake_render_redirect(final_url: str, *, allow_private: bool, timeout_s: float) -> BrowserRenderResult:
        calls.append((final_url, allow_private, timeout_s))
        return redirected_render

    monkeypatch.setattr(browser_render_service, "render_spa_with_browser", fake_render_redirect)
    monkeypatch.setattr(fetch_service, "render_spa_with_browser", fake_render_redirect, raising=False)
    r_ok = await fetch_webpage_safe(req, settings)
    assert r_ok.html == redirected_render.html
    assert r_ok.charset == "utf-8" and r_ok.source_type == "url"
    assert r_ok.title == "渲染标题 - 文档"
    assert r_ok.base_url == r_ok.final_url == "https://spa.example.com/final-landing"
    codes = [w.code for w in r_ok.warnings]
    assert "LIKELY_SPA_SHELL" not in codes and "NON_UTF8_CONVERTED" not in codes
    assert "REDIRECTED" in codes
    assert len(calls) == 1
    assert calls[0][0] == "https://spa.example.com/page" and calls[0][1] is False
    assert 4.0 <= calls[0][2] <= 12.5


async def fetch_webpage_safe(req: FetchRequest, settings: Settings):
    return await fetch_service.fetch_webpage(req, settings)


@pytest.mark.asyncio
@pytest.mark.parametrize("mode", ["raise_error", "low_visible_chars", "still_shell_html", "too_large", "bad_final_url"])
async def test_fallback_gracefully_returns_static_when_render_unusable(
    monkeypatch: pytest.MonkeyPatch, mode: str
) -> None:
    _enable_fallback(monkeypatch)
    static_html = _shell_html()

    async def fake_static(*_a: Any, **_kw: Any) -> SafeFetchResult:
        return _fake_static_result(static_html)

    async def fake_render(*_a: Any, **_kw: Any) -> BrowserRenderResult:
        if mode == "raise_error":
            raise BrowserRenderError("simulated render failure")
        if mode == "low_visible_chars":
            return _ok_render(visible_chars=50)
        if mode == "still_shell_html":
            return _ok_render(html=_shell_html(), visible_chars=500)
        if mode == "too_large":
            monkeypatch.setattr(fetch_service, "HTML_MAX_BYTES", 512)
            return _ok_render(html=_rendered_html()[:400] + ("长" * 400) + "</body></html>")
        return _ok_render(final_url="javascript:alert(1)")

    monkeypatch.setattr(pinned_http, "safe_get_stream", fake_static)
    monkeypatch.setattr(browser_render_service, "render_spa_with_browser", fake_render)
    monkeypatch.setattr(fetch_service, "render_spa_with_browser", fake_render, raising=False)

    resp = await fetch_service.fetch_webpage(
        FetchRequest(url="https://spa.example.com/page", allow_private=False), Settings()
    )
    assert resp.html == static_html
    assert "LIKELY_SPA_SHELL" in [w.code for w in resp.warnings]


@pytest.mark.asyncio
async def test_static_ssrf_or_http_errors_never_invoke_browser_render(monkeypatch: pytest.MonkeyPatch) -> None:
    _enable_fallback(monkeypatch)
    render_called = False

    async def fake_render(*_a: Any, **_kw: Any) -> BrowserRenderResult:
        nonlocal render_called
        render_called = True
        return _ok_render()

    async def fake_static_error(*_a: Any, **_kw: Any) -> SafeFetchResult:
        raise DomainError("SSRF_BLOCKED", 403, "私网目标被拒绝")

    monkeypatch.setattr(pinned_http, "safe_get_stream", fake_static_error)
    monkeypatch.setattr(browser_render_service, "render_spa_with_browser", fake_render)
    monkeypatch.setattr(fetch_service, "render_spa_with_browser", fake_render, raising=False)

    with pytest.raises(DomainError):
        await fetch_service.fetch_webpage(FetchRequest(url="http://127.0.0.1:8080/spa"), Settings())
    assert render_called is False


@pytest.mark.asyncio
async def test_client_cancel_during_browser_render_propagates(monkeypatch: pytest.MonkeyPatch) -> None:
    _enable_fallback(monkeypatch)

    async def fake_static(*_a: Any, **_kw: Any) -> SafeFetchResult:
        return _fake_static_result(_shell_html())

    async def fake_render_cancel(*_a: Any, **_kw: Any) -> BrowserRenderResult:
        raise asyncio.CancelledError()

    monkeypatch.setattr(pinned_http, "safe_get_stream", fake_static)
    monkeypatch.setattr(browser_render_service, "render_spa_with_browser", fake_render_cancel)
    monkeypatch.setattr(fetch_service, "render_spa_with_browser", fake_render_cancel, raising=False)

    with pytest.raises(asyncio.CancelledError):
        await fetch_service.fetch_webpage(
            FetchRequest(url="https://spa.example.com/page", allow_private=False), Settings()
        )


@pytest.mark.asyncio
async def test_total_budget_shared_between_static_and_browser_render(monkeypatch: pytest.MonkeyPatch) -> None:
    _enable_fallback(monkeypatch)
    clock = [1000.0]

    def fake_monotonic() -> float:
        return clock[0]

    monkeypatch.setattr(fetch_service, "time", types.SimpleNamespace(monotonic=fake_monotonic))

    async def fake_static_slow(*_a: Any, **_kw: Any) -> SafeFetchResult:
        clock[0] += 12.2  # 静态已耗 12.2s，15s 总预算剩余仅约 2.3s（<4s 最小预算）
        return _fake_static_result(_shell_html())

    render_calls: list[float] = []

    async def fake_render(_u: str, *, allow_private: bool, timeout_s: float) -> BrowserRenderResult:
        render_calls.append(timeout_s)
        return _ok_render()

    monkeypatch.setattr(pinned_http, "safe_get_stream", fake_static_slow)
    monkeypatch.setattr(browser_render_service, "render_spa_with_browser", fake_render)
    monkeypatch.setattr(fetch_service, "render_spa_with_browser", fake_render, raising=False)

    req = FetchRequest(url="https://spa.example.com/page", allow_private=False)
    resp = await fetch_service.fetch_webpage(req, Settings())
    assert "LIKELY_SPA_SHELL" in [w.code for w in resp.warnings]
    assert render_calls == []

    # 静态仅耗 2s 时，回退预算取上限 12.5s 以内
    clock[0] = 1000.0

    async def fake_static_fast(*_a: Any, **_kw: Any) -> SafeFetchResult:
        clock[0] += 2.0
        return _fake_static_result(_shell_html())

    monkeypatch.setattr(pinned_http, "safe_get_stream", fake_static_fast)
    await fetch_service.fetch_webpage(req, Settings())
    assert len(render_calls) == 1 and 12.0 <= render_calls[0] <= 12.5


class _FakeProc:
    def __init__(self, mode: str) -> None:
        self.pid = 987654
        self.returncode: int | None = None
        self.mode = mode
        self.last_input: bytes | None = None

    async def communicate(self, input: bytes | None = None) -> tuple[bytes, bytes]:
        self.last_input = input
        if self.mode == "sleep":
            await asyncio.sleep(30)
            return b"{}", b""
        if self.mode == "cancel":
            raise asyncio.CancelledError()
        payload = {
            "html": _rendered_html(),
            "finalUrl": "https://spa.example.com/page",
            "title": "渲染标题",
            "visibleChars": 2500,
            "materializedCount": 3,
        }
        self.returncode = 0
        return json.dumps(payload).encode("utf-8"), b""

    async def wait(self) -> int:
        if self.returncode is None:
            self.returncode = 0
        return self.returncode


@pytest.mark.asyncio
@pytest.mark.parametrize("mode", ["ok", "sleep", "cancel"])
async def test_subprocess_stdin_payload_cleanup_and_process_tree_kill(
    monkeypatch: pytest.MonkeyPatch, mode: str
) -> None:
    chrome_path = "C:/fake/chrome.exe"
    node_path = "node"
    monkeypatch.setattr(browser_render_service, "find_chrome_executable", lambda: chrome_path)
    monkeypatch.setattr(browser_render_service, "find_node_executable", lambda: node_path)

    fake_proc = _FakeProc(mode)
    captured_argv: list[list[str]] = []
    created_dirs: list[str] = []
    killed_pids: list[int] = []
    real_mkdtemp = tempfile.mkdtemp

    def recording_mkdtemp(*args: Any, **kwargs: Any) -> str:
        d = real_mkdtemp(*args, **kwargs)
        created_dirs.append(d)
        return d

    async def fake_exec(*argv: Any, **_kw: Any) -> Any:
        captured_argv.append([str(a) for a in argv])
        return fake_proc

    monkeypatch.setattr(browser_render_service.tempfile, "mkdtemp", recording_mkdtemp)
    monkeypatch.setattr(asyncio, "create_subprocess_exec", fake_exec)
    monkeypatch.setattr(browser_render_service, "_kill_process_tree_sync", lambda pid: killed_pids.append(pid))

    query_marker = "tok-sensitive-xyz789"
    target_url = f"https://spa.example.com/page?token={query_marker}#frag"
    if mode == "ok":
        res = await browser_render_service.render_spa_with_browser(target_url, allow_private=False, timeout_s=5.0)
        assert res.visible_chars == 2500 and res.materialized_monaco_blocks == 3
        assert res.title == "渲染标题" and res.final_url == "https://spa.example.com/page"
        assert killed_pids == []  # 正常退出已自行清理，不重复强杀
    elif mode == "sleep":
        with pytest.raises(BrowserRenderError):
            await browser_render_service.render_spa_with_browser(target_url, allow_private=False, timeout_s=0.05)
        assert killed_pids == [fake_proc.pid]
    else:
        with pytest.raises(asyncio.CancelledError):
            await browser_render_service.render_spa_with_browser(target_url, allow_private=False, timeout_s=5.0)
        assert killed_pids == [fake_proc.pid]

    assert len(captured_argv) == 1
    flat_argv = " ".join(captured_argv[0])
    assert query_marker not in flat_argv and target_url not in flat_argv
    assert fake_proc.last_input is not None and query_marker.encode("ascii") in fake_proc.last_input
    dir_removed = await asyncio.to_thread(lambda: len(created_dirs) == 1 and not Path(created_dirs[0]).exists())
    assert dir_removed, "临时 profile 目录必须被清理"


def test_node_ip_policy_blocks_match_backend_ip_policy() -> None:
    if shutil.which("node") is None:
        pytest.skip("本机无 node 可执行文件")
    cases = [
        ["169.254.169.254", False],
        ["169.254.169.254", True],  # 云元数据/链路本地恒拒
        ["0.0.0.0", True],  # noqa: S104 - SSRF 恒拒测试输入 IP 字面量，非监听绑定地址
        ["::", True],
        ["224.0.0.1", True],
        ["255.255.255.255", True],
        ["127.0.0.1", False],
        ["127.0.0.1", True],
        ["::1", False],
        ["::1", True],
        ["::ffff:127.0.0.1", False],
        ["10.1.2.3", False],
        ["10.1.2.3", True],
        ["172.16.5.4", False],
        ["192.168.1.10", False],
        ["192.168.1.10", True],
        ["100.64.1.1", False],
        ["100.64.1.1", True],
        ["8.8.8.8", False],
        ["223.5.5.5", False],
    ]
    script = (
        "import { pathToFileURL } from 'node:url';"
        "const m = await import(pathToFileURL(process.argv[1]).href);"
        "const blocks = m.createPolicyBlocks();"
        "const cases = JSON.parse(process.env.IP_CASES_JSON);"
        "process.stdout.write(JSON.stringify(cases.map(([ip, ap]) => m.isIpAllowedByPolicy(blocks, ip, ap))));"
    )
    node_bin = shutil.which("node")
    assert node_bin is not None
    env = dict(os.environ, IP_CASES_JSON=json.dumps(cases))
    proc = subprocess.run(  # noqa: S603 - 固定 node 参数列表与仓库内受控脚本路径
        [node_bin, "--input-type=module", "-e", script, str(NODE_CDP_SCRIPT)],
        capture_output=True,
        text=True,
        timeout=15,
        env=env,
        check=True,
    )
    got = json.loads(proc.stdout)
    from app.domain.ip_policy import is_ip_allowed

    expected = [is_ip_allowed(ip, allow_private) for ip, allow_private in cases]
    assert got == expected


def _leftover_render_chrome_count() -> int:
    if sys.platform != "win32":
        return 0
    cmd = (
        "(Get-CimInstance Win32_Process -Filter \"Name='chrome.exe'\" "
        "| Where-Object { $_.CommandLine -like '*w2m-chrome-render-*' }).Count"
    )
    system_root = os.environ.get("SystemRoot", r"C:\Windows")
    ps_bin = str(Path(system_root) / "System32" / "WindowsPowerShell" / "v1.0" / "powershell.exe")
    proc = subprocess.run(  # noqa: S603 - 固定 PowerShell 只读查询命令，无外部拼接参数
        [ps_bin, "-NoProfile", "-Command", cmd],
        capture_output=True,
        text=True,
        timeout=20,
        check=True,
    )
    out = proc.stdout.strip()
    return int(out) if out else 0


@pytest.mark.asyncio
async def test_real_local_csr_page_rendered_via_fetch_webpage(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setenv("W2M_BROWSER_RENDER_FALLBACK", "1")
    if not browser_render_service.is_browser_render_fallback_enabled():
        pytest.skip("本机未检测到可用 Chrome/Node 渲染环境")

    body_paras = "".join(
        f"<p>第{i}段动态注入业务正文：群助手机器人在订单异常、物流延迟与审批提醒场景中提供实时自动通知能力，"
        "支持通过开放接口组装富文本与卡片消息并推送到指定群聊会话。</p>"
        for i in range(1, 6)
    )
    injected_js = (
        f"var html = '<h1>本地动态标题哨兵XYZ</h1>{body_paras}"
        "<pre><code>const csrSentinel = 20261226;\\nconsole.log(csrSentinel);\\n</code></pre>';"
        "document.getElementById('app').innerHTML = html;"
    )
    scripts = "".join(f"<script>window.__k{i}={i};</script>" for i in range(6))
    page_html = (
        "<!DOCTYPE html><html><head><meta charset='utf-8'><title>本地CSR测试页</title></head>"
        f"<body><div id='app'></div>{scripts}"
        f"<script>setTimeout(function(){{{injected_js}}}, 350);</script></body></html>"
    )
    body_bytes = page_html.encode("utf-8")
    response_head = (
        f"HTTP/1.1 200 OK\r\nContent-Type: text/html; charset=utf-8\r\nContent-Length: {len(body_bytes)}\r\n"
        "Connection: close\r\n\r\n"
    ).encode("latin-1")

    async def handle(reader: asyncio.StreamReader, writer: asyncio.StreamWriter) -> None:
        try:
            await asyncio.wait_for(reader.readuntil(b"\r\n\r\n"), timeout=5)
            writer.write(response_head + body_bytes)
            await writer.drain()
        except (ConnectionError, asyncio.IncompleteReadError, TimeoutError) as exc:
            logging.getLogger(__name__).debug("本地测试目标连接提前结束", exc_info=exc)
        finally:
            writer.close()

    server = await asyncio.start_server(handle, "127.0.0.1", 0)
    port = int(server.sockets[0].getsockname()[1]) if server.sockets else 0
    assert port > 0

    profile_parent = Path(tempfile.gettempdir())
    before_dirs = await asyncio.to_thread(lambda: set(profile_parent.glob("w2m-chrome-render-*")))
    leftover_before = _leftover_render_chrome_count()

    try:
        resp = await asyncio.wait_for(
            fetch_service.fetch_webpage(
                FetchRequest(url=f"http://127.0.0.1:{port}/spa", allow_private=True),
                Settings(),
            ),
            timeout=20,
        )
        assert resp.charset == "utf-8" and resp.source_type == "url"
        assert "本地动态标题哨兵XYZ" in resp.html
        assert "csrSentinel" in resp.html
        assert "动态注入业务正文" in resp.html
        codes = [w.code for w in resp.warnings]
        assert "LIKELY_SPA_SHELL" not in codes, f"渲染成功不应再报 SPA 空壳警告：{codes}"

        # 进程退出与临时目录清理（给 OS 句柄释放留短窗口后轮询确认）
        after_dirs: set[Path] = set()
        leftover_after = leftover_before
        for _ in range(15):
            leftover_after = _leftover_render_chrome_count()
            after_dirs = (
                await asyncio.to_thread(lambda: set(profile_parent.glob("w2m-chrome-render-*")))
            ) - before_dirs
            if leftover_after <= leftover_before and not after_dirs:
                break
            await asyncio.sleep(0.2)
        assert leftover_after <= leftover_before, "渲染完成后仍存在本次启动的 Chrome 残留进程"
        assert not after_dirs, f"临时 profile 目录未清理：{[str(p) for p in after_dirs]}"
    finally:
        server.close()
        await server.wait_closed()


@pytest.mark.asyncio
async def test_real_hanging_page_render_timeout_cleans_process_tree_and_profile(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    """真实目标页迟迟不返回响应体时，渲染回退按预算超时并清理整个 Chrome 进程树与临时 profile。"""
    monkeypatch.setenv("W2M_BROWSER_RENDER_FALLBACK", "1")
    if not browser_render_service.is_browser_render_fallback_enabled():
        pytest.skip("本机未检测到可用 Chrome/Node 渲染环境")

    async def handle(reader: asyncio.StreamReader, writer: asyncio.StreamWriter) -> None:
        try:
            await asyncio.wait_for(reader.readuntil(b"\r\n\r\n"), timeout=5)
            # 故意挂起不发送响应头，直到连接被对端关闭
            await asyncio.wait_for(reader.read(1024), timeout=25)
        except (ConnectionError, asyncio.IncompleteReadError, TimeoutError):
            pass
        finally:
            writer.close()

    server = await asyncio.start_server(handle, "127.0.0.1", 0)
    port = int(server.sockets[0].getsockname()[1]) if server.sockets else 0
    assert port > 0

    profile_parent = Path(tempfile.gettempdir())
    before_dirs = await asyncio.to_thread(lambda: set(profile_parent.glob("w2m-chrome-render-*")))
    leftover_before = _leftover_render_chrome_count()

    try:
        t0 = asyncio.get_running_loop().time()
        with pytest.raises(BrowserRenderError):
            await browser_render_service.render_spa_with_browser(
                f"http://127.0.0.1:{port}/hang", allow_private=True, timeout_s=4.5
            )
        elapsed = asyncio.get_running_loop().time() - t0
        assert elapsed < 12.0, f"超时回退应在预算附近收敛而非无限等待，实测 {elapsed:.2f}s"

        after_dirs: set[Path] = set()
        leftover_after = leftover_before
        for _ in range(20):
            leftover_after = _leftover_render_chrome_count()
            after_dirs = (
                await asyncio.to_thread(lambda: set(profile_parent.glob("w2m-chrome-render-*")))
            ) - before_dirs
            if leftover_after <= leftover_before and not after_dirs:
                break
            await asyncio.sleep(0.25)
        assert leftover_after <= leftover_before, "超时清理后仍有本次渲染遗留的 Chrome 进程"
        assert not after_dirs, f"超时后临时 profile 目录未清理：{[str(p) for p in after_dirs]}"
    finally:
        server.close()
        await server.wait_closed()
