from __future__ import annotations

import asyncio
import contextlib

from fastapi import APIRouter, Depends, Request

from app.core.config import Settings, get_settings
from app.schemas.fetch import FetchRequest, FetchResponse
from app.services.fetch_service import fetch_webpage

router = APIRouter(tags=["fetch"])


@router.post("/fetch", response_model=FetchResponse, response_model_by_alias=True)
async def fetch_by_url_endpoint(
    req: FetchRequest,
    request: Request,
    settings: Settings = Depends(get_settings),
) -> FetchResponse:
    # 契约 2.6：客户端断开/取消时取消 ASGI 抓取任务并立即关闭上游 TCP（Bug-003）。
    # uvicorn 对普通 async handler 默认不自动取消协程，此处显式桥接 is_disconnected -> work.cancel()。
    work = asyncio.create_task(fetch_webpage(req, settings))

    async def _watch_disconnect() -> None:
        while not work.done():
            if await request.is_disconnected():
                if not work.done():
                    work.cancel()
                return
            await asyncio.sleep(0.05)

    watcher = asyncio.create_task(_watch_disconnect())
    try:
        return await work
    finally:
        watcher.cancel()
        if not work.done():
            work.cancel()
        with contextlib.suppress(asyncio.CancelledError):
            await watcher
        if work.cancelled() or not work.done():
            with contextlib.suppress(asyncio.CancelledError, Exception):
                await work


__all__ = ["router"]
