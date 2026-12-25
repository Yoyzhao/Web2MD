"""SPA 空壳本机 Chrome CDP 渲染回退（零新增依赖，复用本机 Chrome 与 Node 内置 WebSocket）。

仅由 `fetch_service` 在静态固定 IP SSRF 抓取命中 SPA 空壳时调用；不引入 Playwright 或捆绑浏览器内核，
不携带用户 Cookie，所有 HTML→Markdown 转换仍在前端完成。
"""

from __future__ import annotations

import asyncio
import json
import logging
import os
import shutil
import signal
import subprocess
import sys
import tempfile
import time
from dataclasses import dataclass
from pathlib import Path

from app.core.constants import (
    BROWSER_RENDER_MAX_CONCURRENCY,
    BROWSER_RENDER_MAX_TIMEOUT_S,
    BROWSER_RENDER_SAFETY_MARGIN_S,
    DESKTOP_USER_AGENT,
    FETCH_TOTAL_TIMEOUT_S,
    HTML_MAX_BYTES,
)
from app.domain.url_guard import validate_http_url

logger = logging.getLogger(__name__)

_SCRIPT_PATH = Path(__file__).resolve().parents[2] / "scripts" / "chrome_cdp_render.mjs"
_SERVER_DIR = Path(__file__).resolve().parents[2]

# 惰性按事件循环绑定的并发信号量（避免跨测试事件循环绑定报错），限制同时启动的 Chrome 渲染实例数
_render_semaphore: asyncio.Semaphore | None = None
_render_semaphore_loop: asyncio.AbstractEventLoop | None = None


@dataclass(frozen=True)
class BrowserRenderResult:
    html: str
    final_url: str
    title: str | None
    visible_chars: int
    materialized_monaco_blocks: int = 0
    elapsed_ms: int = 0


class BrowserRenderError(RuntimeError):
    """本机浏览器渲染回退未完成（调用方应退回静态结果与文件导入兜底）。"""


def _default_find_chrome() -> str | None:
    candidates: list[str] = []
    for env_key in ("CHROME_PATH", "CHROME_BIN"):
        v = os.environ.get(env_key, "").strip()
        if v:
            candidates.append(v)
    for exe_name in ("chrome", "chrome.exe"):
        found = shutil.which(exe_name)
        if found:
            candidates.append(found)

    if os.name == "nt":
        for env_key in ("PROGRAMFILES", "PROGRAMFILES(X86)", "LOCALAPPDATA"):
            base = os.environ.get(env_key, "").strip()
            if base:
                candidates.append(str(Path(base) / "Google" / "Chrome" / "Application" / "chrome.exe"))
        candidates.extend(
            [
                r"C:\Program Files\Google\Chrome\Application\chrome.exe",
                r"C:\Program Files (x86)\Google\Chrome\Application\chrome.exe",
            ]
        )
    else:
        candidates.extend(
            [
                "/usr/bin/google-chrome",
                "/usr/bin/google-chrome-stable",
                "/usr/bin/chromium",
                "/usr/bin/chromium-browser",
                "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
            ]
        )
        for exe_name in ("google-chrome", "google-chrome-stable", "chromium", "chromium-browser"):
            found = shutil.which(exe_name)
            if found:
                candidates.append(found)

    for c in candidates:
        try:
            p = Path(c)
            if p.is_file():
                return str(p.resolve())
        except OSError:
            continue
    return None


def _default_find_node() -> str | None:
    explicit = os.environ.get("W2M_NODE_PATH", "").strip()
    if explicit and Path(explicit).is_file():
        return str(Path(explicit).resolve())
    return shutil.which("node")


def find_chrome_executable() -> str | None:
    return _default_find_chrome()


def find_node_executable() -> str | None:
    return _default_find_node()


def is_browser_render_fallback_enabled() -> bool:
    raw = os.environ.get("W2M_BROWSER_RENDER_FALLBACK", "1").strip().lower()
    if raw in ("0", "false", "off", "no"):
        return False
    return find_chrome_executable() is not None and find_node_executable() is not None


def compute_browser_render_budget(elapsed_static_s: float, total_budget_s: float = FETCH_TOTAL_TIMEOUT_S) -> float:
    """计算静态抓取后可用于浏览器回退的剩余预算（秒），与静态共享单次 ≤15s 总预算。"""
    return min(BROWSER_RENDER_MAX_TIMEOUT_S, total_budget_s - elapsed_static_s - BROWSER_RENDER_SAFETY_MARGIN_S)


def _get_render_semaphore() -> asyncio.Semaphore:
    global _render_semaphore, _render_semaphore_loop
    loop = asyncio.get_running_loop()
    if _render_semaphore is None or _render_semaphore_loop is not loop:
        _render_semaphore = asyncio.Semaphore(BROWSER_RENDER_MAX_CONCURRENCY)
        _render_semaphore_loop = loop
    return _render_semaphore


def _kill_process_tree_sync(pid: int) -> None:
    """同步终止指定子进程及其整个进程树（不经过 shell）。"""
    if pid <= 0:
        return
    if os.name == "nt":
        system_root = os.environ.get("SystemRoot", r"C:\Windows")
        taskkill = str(Path(system_root) / "System32" / "taskkill.exe")
        try:
            subprocess.run(  # noqa: S603 - 固定系统 taskkill 路径与参数列表，PID 为本服务自启子进程
                [taskkill, "/PID", str(pid), "/T", "/F"],
                stdin=subprocess.DEVNULL,
                stdout=subprocess.DEVNULL,
                stderr=subprocess.DEVNULL,
                timeout=5,
                creationflags=getattr(subprocess, "CREATE_NO_WINDOW", 0),
            )
        except (OSError, subprocess.SubprocessError):
            logger.debug("终止 Chrome 进程树命令返回异常（目标进程可能已退出）")
    elif sys.platform != "win32":
        try:
            os.killpg(pid, signal.SIGKILL)
        except OSError:
            try:
                os.kill(pid, signal.SIGKILL)
            except OSError:
                pass


def _rmtree_with_retry(path_str: str) -> None:
    p = Path(path_str)
    for _ in range(5):
        try:
            if not p.exists():
                return
            shutil.rmtree(path_str)
            return
        except OSError:
            time.sleep(0.12)
    shutil.rmtree(path_str, ignore_errors=True)


def _cleanup_spawned_sync(proc: object, profile_dir: str) -> None:
    returncode = getattr(proc, "returncode", None)
    pid = getattr(proc, "pid", 0)
    if isinstance(pid, int) and returncode != 0:
        _kill_process_tree_sync(pid)
    _rmtree_with_retry(profile_dir)


async def render_spa_with_browser(final_url: str, *, allow_private: bool, timeout_s: float) -> BrowserRenderResult:
    """启动一次性本机 Chrome 独立无痕实例渲染页面，返回渲染后的 HTML 与页面元数据。

    超时、取消或异常均在 finally 中同步执行进程树清理与临时目录清理（无 await 点，不受任务取消打断），
    `asyncio.CancelledError` 原样传播。
    """
    validated = validate_http_url(final_url)
    node_bin = find_node_executable()
    chrome_bin = find_chrome_executable()
    if node_bin is None or chrome_bin is None:
        raise BrowserRenderError("未找到本机 Chrome 或 Node 可执行程序，无法启用浏览器渲染回退")
    if not _SCRIPT_PATH.is_file():
        raise BrowserRenderError("渲染辅助脚本缺失")

    budget = max(0.05, float(timeout_s))
    sem = _get_render_semaphore()
    started = time.monotonic()
    await asyncio.wait_for(sem.acquire(), timeout=budget)

    profile_dir = tempfile.mkdtemp(prefix="w2m-chrome-render-")
    proc: asyncio.subprocess.Process | None = None
    child_env = dict(os.environ)
    child_env.pop("NODE_OPTIONS", None)

    payload = {
        "url": validated.url,
        "chromePath": chrome_bin,
        "userDataDir": profile_dir,
        "allowPrivate": bool(allow_private),
        "timeoutMs": int(max(4000.0, budget) * 1000),
        "maxBytes": HTML_MAX_BYTES,
        "userAgent": DESKTOP_USER_AGENT,
    }
    payload_bytes = json.dumps(payload, ensure_ascii=False).encode("utf-8")

    try:
        creationflags = getattr(subprocess, "CREATE_NO_WINDOW", 0) if os.name == "nt" else 0
        try:
            proc = await asyncio.create_subprocess_exec(
                node_bin,
                str(_SCRIPT_PATH),
                "--run-render",
                stdin=asyncio.subprocess.PIPE,
                stdout=asyncio.subprocess.PIPE,
                stderr=asyncio.subprocess.PIPE,
                cwd=str(_SERVER_DIR),
                env=child_env,
                creationflags=creationflags,
                start_new_session=(os.name != "nt"),
            )
        except (NotImplementedError, OSError) as exc:
            raise BrowserRenderError(f"无法启动渲染子进程：{type(exc).__name__}") from exc

        spawn_wait_elapsed = time.monotonic() - started
        comm_timeout = max(0.05, budget - spawn_wait_elapsed)
        try:
            stdout, stderr = await asyncio.wait_for(proc.communicate(input=payload_bytes), timeout=comm_timeout)
        except TimeoutError as exc:
            raise BrowserRenderError("本机浏览器渲染超过总预算时限") from exc
        except asyncio.CancelledError:
            raise
        except Exception as exc:
            raise BrowserRenderError(f"渲染子进程通信失败：{type(exc).__name__}") from exc

        if proc.returncode != 0 or not stdout:
            err_tail = stderr.decode("utf-8", errors="replace")[-400:] if stderr else ""
            raise BrowserRenderError(f"渲染脚本异常退出（code={proc.returncode}）：{err_tail.strip()}")

        try:
            data = json.loads(stdout.decode("utf-8"))
        except (UnicodeDecodeError, json.JSONDecodeError) as exc:
            raise BrowserRenderError("渲染脚本输出非有效 JSON") from exc

        if (
            not isinstance(data, dict)
            or not isinstance(data.get("html"), str)
            or not isinstance(data.get("finalUrl"), str)
        ):
            raise BrowserRenderError("渲染脚本输出字段不完整")

        # 校验浏览器最终地址为合法 http(s)（userinfo/脚本伪协议在此被拒绝）
        render_final = validate_http_url(data["finalUrl"]).url

        return BrowserRenderResult(
            html=data["html"],
            final_url=render_final,
            title=data.get("title") if isinstance(data.get("title"), str) else None,
            visible_chars=int(data.get("visibleChars") or 0),
            materialized_monaco_blocks=int(data.get("materializedCount") or 0),
            elapsed_ms=int((time.monotonic() - started) * 1000),
        )
    finally:
        # 同步清理（无 await），确保外层任务被取消时也必然完成杀进程树与临时目录清理
        if proc is not None:
            _cleanup_spawned_sync(proc, profile_dir)
        else:
            _rmtree_with_retry(profile_dir)
        sem.release()
