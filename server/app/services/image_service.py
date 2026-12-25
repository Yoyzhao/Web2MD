from __future__ import annotations

import asyncio
import base64
import binascii
import contextlib
import hashlib
import time
import uuid
from dataclasses import dataclass
from pathlib import Path
from typing import Any

from app.core.config import Settings
from app.core.constants import (
    DESKTOP_USER_AGENT,
    IMAGE_BATCH_MAX_BYTES,
    IMAGE_BATCH_TIMEOUT_S,
    IMAGE_CONNECT_TIMEOUT_S,
    IMAGE_MAX_CONCURRENCY,
    IMAGE_MAX_ITEMS,
    IMAGE_SINGLE_MAX_BYTES,
    IMAGE_TOTAL_TIMEOUT_S,
)
from app.domain.errors import DomainError
from app.domain.image_guard import detect_image_format, is_html_like, sanitize_svg_strict
from app.schemas.images import (
    DATA_URI_IMAGE_RE,
    ImageBatchResponse,
    ImageBatchSummary,
    ImageDownloadItem,
    ImageDownloadRequest,
    ImageItemError,
    ImageItemResult,
)
from app.services import pinned_http
from app.services.temp_store import OriginKind, TempResourceRecord, TempStore

ALLOWED_ITEM_ERROR_CODES: frozenset[str] = frozenset(
    {
        "SSRF_BLOCKED",
        "UPSTREAM_HTTP_ERROR",
        "UPSTREAM_TIMEOUT",
        "DNS_RESOLVE_FAILED",
        "UPSTREAM_CONNECT_FAILED",
        "INVALID_URL",
        "UNSUPPORTED_PROTOCOL",
        "INVALID_RESOURCE_ID",
        "RESOURCE_NOT_FOUND",
        "RESOURCE_EXPIRED",
        "NON_IMAGE_CONTENT",
        "UNSUPPORTED_IMAGE_FORMAT",
        "IMAGE_TOO_LARGE",
        "BATCH_BYTES_LIMIT_REACHED",
        "BATCH_DEADLINE_EXCEEDED",
        "SVG_UNSAFE",
        "INVALID_DATA_URI",
    }
)
SKIPPED_COUNT_CODES: frozenset[str] = frozenset({"BATCH_BYTES_LIMIT_REACHED", "BATCH_DEADLINE_EXCEEDED"})


class _ItemFailure(Exception):
    def __init__(self, code: str, message: str, details: dict[str, Any] | None = None) -> None:
        super().__init__(message)
        safe_code = code if code in ALLOWED_ITEM_ERROR_CODES else "UPSTREAM_CONNECT_FAILED"
        self.code = safe_code
        self.message = message
        self.details: dict[str, Any] = dict(details) if details else {}


@dataclass(frozen=True)
class _PreparedImage:
    data: bytes
    ext: str
    mime: str
    origin_kind: OriginKind
    source_url: str | None


def _read_file_bytes_sync(path: Path) -> bytes:
    with open(path, "rb") as fh:
        return fh.read()


def _is_mostly_text(data: bytes) -> bool:
    sample = data[:512]
    if not sample:
        return False
    text_chars = sum(1 for b in sample if b in (9, 10, 13) or 32 <= b < 127 or b >= 128)
    return text_chars / len(sample) > 0.95


def _verify_and_prepare_image_bytes(
    raw: bytes,
    *,
    origin_kind: OriginKind,
    source_url: str | None,
) -> _PreparedImage:
    if not raw or len(raw) > IMAGE_SINGLE_MAX_BYTES:
        raise _ItemFailure("IMAGE_TOO_LARGE", "单张图片超过 10 MB 上限，已保留原在线链接", {"limit": "imageBytes"})
    if is_html_like(raw):
        raise _ItemFailure("NON_IMAGE_CONTENT", "返回非图片内容，可能被防盗链拦截", {"upstreamStatus": 200})

    fmt = detect_image_format(raw)
    if fmt is None:
        if _is_mostly_text(raw):
            raise _ItemFailure("NON_IMAGE_CONTENT", "返回非图片内容，可能被防盗链拦截", {"upstreamStatus": 200})
        raise _ItemFailure("UNSUPPORTED_IMAGE_FORMAT", "不支持的图片格式，已保留原链接", {"limit": "magicWhitelist"})

    if fmt.ext == "svg":
        try:
            cleaned = sanitize_svg_strict(raw)
        except DomainError as exc:
            raise _ItemFailure("SVG_UNSAFE", "SVG 含潜在不安全内容，已拒绝本地保存", {"reason": "svgPolicy"}) from exc
        return _PreparedImage(cleaned, "svg", "image/svg+xml", origin_kind, source_url)

    return _PreparedImage(raw, fmt.ext, fmt.mime, origin_kind, source_url)


def _extract_data_uri_bytes(data_uri: str) -> bytes:
    if not data_uri or len(data_uri) > 14_000_000 or not DATA_URI_IMAGE_RE.match(data_uri):
        raise _ItemFailure("INVALID_DATA_URI", "内嵌图片数据无效，未能落盘为本地图片", {"reason": "dataUriFormat"})
    b64_part = data_uri.split(",", 1)[1].strip()
    try:
        decoded = base64.b64decode(b64_part, validate=True)
    except (binascii.Error, ValueError) as exc:
        raise _ItemFailure(
            "INVALID_DATA_URI", "内嵌图片数据无效，未能落盘为本地图片", {"reason": "dataUriFormat"}
        ) from exc
    if not decoded or len(decoded) > IMAGE_SINGLE_MAX_BYTES:
        raise _ItemFailure("INVALID_DATA_URI", "内嵌图片数据无效或超过 10MB 上限", {"reason": "dataUriFormat"})
    return decoded


async def _fetch_remote_image_bytes(
    item: ImageDownloadItem,
    req: ImageDownloadRequest,
    settings: Settings,
) -> bytes:
    try:
        result = await pinned_http.safe_get_stream(
            item.url or "",
            allow_private=req.allow_private,
            headers={"User-Agent": DESKTOP_USER_AGENT},
            max_bytes=IMAGE_SINGLE_MAX_BYTES,
            connect_timeout=IMAGE_CONNECT_TIMEOUT_S,
            total_timeout=IMAGE_TOTAL_TIMEOUT_S,
            referer_retry_base=req.base_url if req.base_url else None,
            settings=settings,
            limit_label="imageBytes",
        )
    except DomainError as exc:
        if exc.code == "PAYLOAD_TOO_LARGE":
            raise _ItemFailure(
                "IMAGE_TOO_LARGE", "单张图片超过 10 MB 上限，已保留原在线链接", {"limit": "imageBytes"}
            ) from exc
        if exc.code == "REDIRECT_SSRF_BLOCKED":
            details = dict(exc.details)
            details["redirected"] = True
            raise _ItemFailure("SSRF_BLOCKED", "图片地址被内网安全策略拦截", details) from exc
        details = dict(exc.details)
        msg = exc.message
        if exc.code not in ALLOWED_ITEM_ERROR_CODES:
            raise _ItemFailure(
                "UPSTREAM_CONNECT_FAILED", "图片服务器连接失败，保留在线链接", {"phase": "read"}
            ) from exc
        raise _ItemFailure(exc.code, msg, details) from exc
    return result.body


def _failed_result(client_key: str, failure: _ItemFailure, from_cache: bool = False) -> ImageItemResult:
    code = failure.code if failure.code in ALLOWED_ITEM_ERROR_CODES else "UPSTREAM_CONNECT_FAILED"
    return ImageItemResult(
        client_key=client_key,
        status="failed",
        file_name=None,
        relative_path=None,
        mime_type=None,
        ext=None,
        byte_size=0,
        resource_id=None,
        preview_url=None,
        from_cache=from_cache,
        error=ImageItemError(code=code, message=failure.message, details=failure.details),
    )


def _domain_error_to_failure(exc: DomainError) -> _ItemFailure:
    if exc.code == "REDIRECT_SSRF_BLOCKED":
        d = dict(exc.details)
        d["redirected"] = True
        return _ItemFailure("SSRF_BLOCKED", "图片地址被内网安全策略拦截", d)
    if exc.code == "PAYLOAD_TOO_LARGE":
        return _ItemFailure("IMAGE_TOO_LARGE", "单张图片超过 10 MB 上限，已保留原在线链接", {"limit": "imageBytes"})
    if exc.code in ALLOWED_ITEM_ERROR_CODES:
        return _ItemFailure(exc.code, exc.message, exc.details)
    return _ItemFailure("UPSTREAM_CONNECT_FAILED", "图片处理失败，已保留在线链接", {})


class _BatchBudget:
    def __init__(self, max_bytes: int, deadline_mono: float) -> None:
        self._lock = asyncio.Lock()
        self.max_bytes = max_bytes
        self.deadline_mono = deadline_mono
        self.used_bytes = 0

    def remaining_seconds(self) -> float:
        return self.deadline_mono - time.monotonic()

    async def is_exhausted_before_start(self) -> bool:
        async with self._lock:
            if self.remaining_seconds() <= 0:
                return True
            return self.used_bytes >= self.max_bytes

    async def save_counted(
        self,
        store: TempStore,
        data: bytes,
        *,
        file_name: str,
        mime_type: str,
        origin_kind: OriginKind,
        set_id: str,
        source_url: str | None,
    ) -> TempResourceRecord:
        # 锁内串行完成落盘登记并精确累计真实落盘字节，确保整批累计落盘严格 ≤ max_bytes
        async with self._lock:
            if time.monotonic() >= self.deadline_mono:
                raise _ItemFailure(
                    "BATCH_DEADLINE_EXCEEDED", "图片下载超过本批时间预算，已保留在线链接", {"limit": "batchDeadline"}
                )
            if self.used_bytes + len(data) > self.max_bytes:
                raise _ItemFailure(
                    "BATCH_BYTES_LIMIT_REACHED",
                    "本批图片总量达上限，已停止下载并保留在线链接",
                    {"limit": "batchBytes"},
                )
            rec = await store.save_bytes(
                data,
                file_name=file_name,
                mime_type=mime_type,
                origin_kind=origin_kind,
                set_id=set_id,
                source_url=source_url,
            )
            self.used_bytes += rec.byte_size
            return rec


async def _process_single_item(
    index: int,
    item: ImageDownloadItem,
    req: ImageDownloadRequest,
    store: TempStore,
    settings: Settings,
    batch_id: str,
    budget: _BatchBudget,
    cancel_event: asyncio.Event | None,
) -> ImageItemResult:
    try:
        if cancel_event is not None and cancel_event.is_set():
            raise asyncio.CancelledError()

        if await budget.is_exhausted_before_start():
            if budget.remaining_seconds() <= 0:
                raise _ItemFailure(
                    "BATCH_DEADLINE_EXCEEDED",
                    "图片下载超过本批时间预算，已保留在线链接",
                    {"limit": "batchDeadline"},
                )
            raise _ItemFailure(
                "BATCH_BYTES_LIMIT_REACHED",
                "本批图片总量达上限，已停止下载并保留在线链接",
                {"limit": "batchBytes"},
            )

        remaining = budget.remaining_seconds()
        if remaining <= 0:
            raise _ItemFailure(
                "BATCH_DEADLINE_EXCEEDED",
                "图片下载超过本批时间预算，已保留在线链接",
                {"limit": "batchDeadline"},
            )

        async with asyncio.timeout(remaining):
            if item.source_type == "url":
                target_url = item.url or ""
                # 先查缓存（find_cached_image 内部重查当次协议/IP 策略，失败抛 DomainError 记本项失败）
                try:
                    hit = await store.find_cached_image(target_url, req.allow_private)
                except DomainError as de:
                    raise _domain_error_to_failure(de) from de

                if hit is not None:
                    src_rec = hit.record
                    ext = src_rec.file_name.rsplit(".", 1)[-1] if "." in src_rec.file_name else "png"
                    sha8 = src_rec.sha256[:8]
                    file_name = f"img-{index + 1:03d}-{sha8}.{ext}"
                    rec = await budget.save_counted(
                        store,
                        await asyncio.to_thread(_read_file_bytes_sync, src_rec.abs_path),
                        file_name=file_name,
                        mime_type=src_rec.mime_type,
                        origin_kind=OriginKind.DOWNLOADED_IMAGE,
                        set_id=batch_id,
                        source_url=hit.canonical_url,
                    )
                    return _ready_from_record(item.client_key, rec, file_name, src_rec.mime_type, ext, from_cache=True)

                raw = await _fetch_remote_image_bytes(item, req, settings)
                prepared = _verify_and_prepare_image_bytes(
                    raw, origin_kind=OriginKind.DOWNLOADED_IMAGE, source_url=target_url
                )
            elif item.source_type == "data":
                decoded = _extract_data_uri_bytes(item.data_uri or "")
                prepared = _verify_and_prepare_image_bytes(decoded, origin_kind=OriginKind.DATA_IMAGE, source_url=None)
            else:
                # sourceType='resource'：从本地已登记临时资源读字节，忽略 url 字段、零外网
                try:
                    src_rec = await store.get_readable_record(item.source_resource_id or "")
                except DomainError as de:
                    raise _domain_error_to_failure(de) from de
                local_raw = await asyncio.to_thread(_read_file_bytes_sync, src_rec.abs_path)
                prepared = _verify_and_prepare_image_bytes(local_raw, origin_kind=src_rec.origin_kind, source_url=None)

            sha8 = hashlib.sha256(prepared.data).hexdigest()[:8]
            file_name = f"img-{index + 1:03d}-{sha8}.{prepared.ext}"
            rec = await budget.save_counted(
                store,
                prepared.data,
                file_name=file_name,
                mime_type=prepared.mime,
                origin_kind=prepared.origin_kind,
                set_id=batch_id,
                source_url=prepared.source_url,
            )
            return _ready_from_record(item.client_key, rec, file_name, prepared.mime, prepared.ext, from_cache=False)

    except _ItemFailure as failure:
        return _failed_result(item.client_key, failure)
    except TimeoutError:
        return _failed_result(
            item.client_key,
            _ItemFailure(
                "BATCH_DEADLINE_EXCEEDED", "图片下载超过本批时间预算，已保留在线链接", {"limit": "batchDeadline"}
            ),
        )
    except DomainError as de:
        return _failed_result(item.client_key, _domain_error_to_failure(de))
    except asyncio.CancelledError:
        raise
    except Exception:
        return _failed_result(
            item.client_key,
            _ItemFailure("UPSTREAM_CONNECT_FAILED", "图片服务器连接失败，保留在线链接", {"phase": "read"}),
        )


def _ready_from_record(
    client_key: str,
    rec: TempResourceRecord,
    file_name: str,
    mime_type: str,
    ext: str,
    *,
    from_cache: bool,
) -> ImageItemResult:
    return ImageItemResult(
        client_key=client_key,
        status="ready",
        file_name=file_name,
        relative_path=f"images/{file_name}",
        mime_type=mime_type,
        ext=ext,
        byte_size=rec.byte_size,
        resource_id=rec.resource_id,
        preview_url=f"/api/v1/resources/{rec.resource_id}",
        from_cache=from_cache,
        error=None,
    )


async def _guarded_worker(
    index: int,
    item: ImageDownloadItem,
    sem: asyncio.Semaphore,
    slots: list[ImageItemResult | None],
    req: ImageDownloadRequest,
    store: TempStore,
    settings: Settings,
    batch_id: str,
    budget: _BatchBudget,
    cancel_event: asyncio.Event | None,
) -> None:
    async with sem:
        res = await _process_single_item(index, item, req, store, settings, batch_id, budget, cancel_event)
        slots[index] = res


async def download_image_batch(
    req: ImageDownloadRequest,
    store: TempStore,
    settings: Settings,
    cancel_event: asyncio.Event | None = None,
) -> ImageBatchResponse:
    """API-4 图片批量下载用例编排：整体校验、三分支获取、并发槽位保序、限额/预算与取消清理。"""
    items = req.items
    if len(items) == 0:
        raise DomainError("BATCH_EMPTY", 400, "没有需要下载的图片", {})
    if len(items) > IMAGE_MAX_ITEMS:
        raise DomainError("BATCH_ITEMS_EXCEEDED", 400, "图片数量超过单次 200 张上限", {"limit": "batchItems"})

    batch_id = uuid.uuid4().hex
    concurrency = max(1, min(int(settings.image_concurrency), IMAGE_MAX_CONCURRENCY))
    sem = asyncio.Semaphore(concurrency)
    budget = _BatchBudget(IMAGE_BATCH_MAX_BYTES, time.monotonic() + IMAGE_BATCH_TIMEOUT_S)
    slots: list[ImageItemResult | None] = [None] * len(items)

    tasks: list[asyncio.Task[None]] = []
    try:
        async with asyncio.timeout(IMAGE_BATCH_TIMEOUT_S):
            for idx, item in enumerate(items):
                t = asyncio.create_task(
                    _guarded_worker(idx, item, sem, slots, req, store, settings, batch_id, budget, cancel_event)
                )
                tasks.append(t)
            await asyncio.gather(*tasks)
    except TimeoutError:
        for t in tasks:
            if not t.done():
                t.cancel()
        await asyncio.gather(*tasks, return_exceptions=True)
    except BaseException:
        for t in tasks:
            if not t.done():
                t.cancel()
        await asyncio.gather(*tasks, return_exceptions=True)
        # 清理本次取消/异常中尚未完成的孤儿记录（已完成项同样随未完成子批不交付前端）
        with contextlib.suppress(Exception):
            await store.delete_set(batch_id)
        raise

    final_items: list[ImageItemResult] = []
    for idx, req_item in enumerate(items):
        slot = slots[idx]
        if slot is None:
            slot = _failed_result(
                req_item.client_key,
                _ItemFailure(
                    "BATCH_DEADLINE_EXCEEDED", "图片下载超过本批时间预算，已保留在线链接", {"limit": "batchDeadline"}
                ),
            )
        # 双保险：clientKey 严格与请求对应位置一致
        if slot.client_key != req_item.client_key:
            raise DomainError("INTERNAL_ERROR", 500, "图片批次结果键与请求位置不一致", {})
        final_items.append(slot)

    total = len(final_items)
    ready_count = sum(1 for it in final_items if it.status == "ready")
    failed_count = total - ready_count
    skipped_count = sum(
        1
        for it in final_items
        if it.status == "failed" and it.error is not None and it.error.code in SKIPPED_COUNT_CODES
    )
    return ImageBatchResponse(
        batch_id=batch_id,
        items=final_items,
        summary=ImageBatchSummary(total=total, ready=ready_count, failed=failed_count, skipped=skipped_count),
    )


__all__ = ["download_image_batch", "ALLOWED_ITEM_ERROR_CODES"]
