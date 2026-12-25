from __future__ import annotations

import asyncio
import contextlib
import json
import time
from typing import Any

import pytest

from app.main import app


def _make_http_scope(body: bytes) -> dict[str, Any]:
    return {
        "type": "http",
        "asgi": {"version": "3.0", "spec_version": "2.3"},
        "http_version": "1.1",
        "method": "POST",
        "scheme": "http",
        "path": "/api/v1/fetch",
        "raw_path": b"/api/v1/fetch",
        "query_string": b"",
        "root_path": "",
        "headers": [
            (b"content-type", b"application/json"),
            (b"host", b"127.0.0.1:18080"),
            (b"x-request-id", b"bug003test0123456789abcdef0123"),
        ],
        "client": ("127.0.0.1", 54321),
        "server": ("127.0.0.1", 18080),
        "state": {},
    }


def _make_channels(body: bytes) -> tuple[Any, Any, dict[str, Any]]:
    state: dict[str, Any] = {"bodySent": False, "disconnectedAt": None, "disconnectEvent": asyncio.Event()}

    async def receive() -> dict[str, Any]:
        if not state["bodySent"]:
            state["bodySent"] = True
            return {"type": "http.request", "body": body, "more_body": False}
        await state["disconnectEvent"].wait()
        if state["disconnectedAt"] is None:
            state["disconnectedAt"] = time.monotonic()
        return {"type": "http.disconnect"}

    async def send(message: dict[str, Any]) -> None:
        return None

    return receive, send, state


def _trigger_disconnect_later(state: dict[str, Any], delay: float) -> asyncio.TimerHandle:
    def fire() -> None:
        state["disconnectedAt"] = time.monotonic()
        state["disconnectEvent"].set()

    return asyncio.get_running_loop().call_later(delay, fire)


@pytest.mark.asyncio
async def test_api2_client_disconnect_cancels_running_fetch_task(monkeypatch: pytest.MonkeyPatch) -> None:
    """契约 2.6：客户端断开/取消时立即取消抓取任务，不得让 handler 挂到 15s 超时才退出。"""
    from app.api import fetch as fetch_api

    cleanup: dict[str, float] = {}

    async def fake_slow_fetch(*args: Any, **kwargs: Any) -> Any:
        del args, kwargs
        try:
            await asyncio.sleep(30)
            raise AssertionError("慢抓取不应在测试内自然完成")
        finally:
            cleanup["finishedAt"] = time.monotonic()

    monkeypatch.setattr(fetch_api, "fetch_webpage", fake_slow_fetch)
    body = json.dumps({"url": "http://127.0.0.1:19999/slow", "allowPrivate": True}).encode("utf-8")
    receive, send, state = _make_channels(body)
    handle = _trigger_disconnect_later(state, 0.25)

    task = asyncio.create_task(app(_make_http_scope(body), receive, send))
    try:
        # 未修复时 handler 不感知客户端断开，不会触发取消清理；1.5s 超时判定失败
        with contextlib.suppress(asyncio.CancelledError):
            await asyncio.wait_for(asyncio.shield(task), timeout=1.5)
    finally:
        handle.cancel()
        if not task.done():
            task.cancel()
            with contextlib.suppress(asyncio.CancelledError, Exception):
                await task

    assert state["disconnectedAt"] is not None, "测试夹具未触发客户端断开"
    assert "finishedAt" in cleanup, "客户端断开后抓取任务未被取消（未执行 finally 清理）"
    assert cleanup["finishedAt"] - state["disconnectedAt"] < 1.0, "取消清理超过 1s 预算"


@pytest.mark.asyncio
async def test_api2_client_disconnect_closes_real_upstream_tcp_socket() -> None:
    """真实 TCP 慢流上游：客户端断开后后端必须在 2s 内关闭上游连接（上游 read 收到 EOF）。"""
    closed_events: list[float] = []
    closed_event = asyncio.Event()
    upstream_started = asyncio.Event()

    async def full_upstream(reader: asyncio.StreamReader, writer: asyncio.StreamWriter) -> None:
        try:
            await reader.readuntil(b"\r\n\r\n")
            writer.write(b"HTTP/1.1 200 OK\r\nContent-Type: text/html; charset=utf-8\r\nConnection: close\r\n\r\n")
            writer.write(b"<!DOCTYPE html><html><body><article><p>start</p>")
            await writer.drain()
        except (BrokenPipeError, ConnectionResetError, OSError):
            writer.close()
            return
        upstream_started.set()

        async def pump_write() -> None:
            try:
                while True:
                    await asyncio.sleep(0.1)
                    writer.write(b"<p>tick</p>")
                    await writer.drain()
            except (BrokenPipeError, ConnectionResetError, OSError):
                pass

        async def watch_read_eof() -> None:
            try:
                while True:
                    chunk = await reader.read(64)
                    if not chunk:
                        closed_events.append(time.monotonic())
                        closed_event.set()
                        return
            except OSError:
                closed_events.append(time.monotonic())
                closed_event.set()

        w_task = asyncio.create_task(pump_write())
        r_task = asyncio.create_task(watch_read_eof())
        try:
            await asyncio.wait({w_task, r_task}, return_when=asyncio.FIRST_COMPLETED)
        finally:
            w_task.cancel()
            r_task.cancel()
            writer.close()
            with contextlib.suppress(Exception):
                await writer.wait_closed()

    server = await asyncio.start_server(full_upstream, "127.0.0.1", 0)
    assert server.sockets is not None
    port = int(server.sockets[0].getsockname()[1])
    try:
        body = json.dumps({"url": f"http://127.0.0.1:{port}/slow", "allowPrivate": True}).encode("utf-8")
        receive, send, state = _make_channels(body)
        handle = _trigger_disconnect_later(state, 0.3)
        task = asyncio.create_task(app(_make_http_scope(body), receive, send))
        try:
            await asyncio.wait_for(upstream_started.wait(), timeout=3.0)
            await asyncio.wait_for(closed_event.wait(), timeout=2.5)
            assert closed_events, "客户端断开后上游未收到连接关闭 EOF"
            disconnect_at = float(state["disconnectedAt"] or time.monotonic())
            assert closed_events[0] - disconnect_at < 2.0, "上游连接关闭距客户端断开超过 2s"
        finally:
            handle.cancel()
            if not task.done():
                task.cancel()
            with contextlib.suppress(asyncio.CancelledError, Exception):
                await task
    finally:
        server.close()
        await server.wait_closed()
