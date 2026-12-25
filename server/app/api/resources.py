from __future__ import annotations

import asyncio
from collections.abc import AsyncIterator
from pathlib import Path
from typing import Annotated, BinaryIO

from fastapi import APIRouter, Depends
from fastapi import Path as ApiPath
from fastapi.responses import StreamingResponse

from app.api.deps import get_temp_store
from app.core.constants import STREAM_CHUNK_BYTES
from app.services.temp_store import TempStore

SAFE_INLINE_MIMES: frozenset[str] = frozenset(
    {
        "image/png",
        "image/jpeg",
        "image/gif",
        "image/webp",
        "image/avif",
        "image/bmp",
        "image/x-icon",
        "image/svg+xml",
        "text/css",
        "font/woff2",
        "font/woff",
        "font/ttf",
    }
)

router = APIRouter(tags=["resources"])


def _open_read_sync(path: Path) -> BinaryIO:
    return open(path, "rb")


def _safe_disposition_name(file_name: str) -> str:
    allowed = all(ch.isascii() and (ch.isalnum() or ch in "._-") for ch in file_name)
    if allowed and file_name and not file_name.startswith(".") and len(file_name) <= 100 and ".." not in file_name:
        return file_name
    return "resource.bin"


async def _stream_file(path: Path) -> AsyncIterator[bytes]:
    fh = await asyncio.to_thread(_open_read_sync, path)
    try:
        while True:
            chunk = await asyncio.to_thread(fh.read, STREAM_CHUNK_BYTES)
            if not chunk:
                break
            yield chunk
    finally:
        fh.close()


@router.get("/resources/{resourceId}", response_model=None)
async def read_resource_endpoint(
    resource_id: Annotated[str, ApiPath(alias="resourceId")],
    store: TempStore = Depends(get_temp_store),
) -> StreamingResponse:
    # get_readable_record 已按契约完成 5 步检查（格式/存在与 active/单调 TTL/根目录边界/磁盘存在）
    rec = await store.get_readable_record(resource_id)
    raw_mime = (rec.mime_type or "").split(";", 1)[0].strip().lower()
    safe_mime = raw_mime if raw_mime in SAFE_INLINE_MIMES else "application/octet-stream"
    safe_name = _safe_disposition_name(rec.file_name)

    headers = {
        "Content-Type": safe_mime,
        "Content-Length": str(rec.byte_size),
        "Cache-Control": "no-store",
        "Content-Disposition": f'inline; filename="{safe_name}"',
        "X-Content-Type-Options": "nosniff",
        "Referrer-Policy": "no-referrer",
    }
    return StreamingResponse(_stream_file(rec.abs_path), status_code=200, headers=headers)


__all__ = ["router", "SAFE_INLINE_MIMES"]
