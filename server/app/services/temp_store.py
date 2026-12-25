from __future__ import annotations

import asyncio
import contextlib
import hashlib
import ipaddress
import logging
import os
import re
import shutil
import socket
import time
import uuid
from collections.abc import Awaitable, Callable, Sequence
from dataclasses import dataclass
from enum import StrEnum
from pathlib import Path

from app.core.config import Settings
from app.core.constants import (
    IMAGE_SINGLE_MAX_BYTES,
    RESOURCE_ID_RE,
    STREAM_CHUNK_BYTES,
    TEMP_SWEEP_INTERVAL_SECONDS,
)
from app.domain.errors import DomainError
from app.domain.ip_policy import classify_blocked_ip, is_ip_allowed
from app.domain.url_guard import validate_http_url

logger = logging.getLogger(__name__)

ResolverFn = Callable[[str, int], Awaitable[Sequence[str]]]

SAFE_FILENAME_RE = re.compile(r"[A-Za-z0-9][A-Za-z0-9._-]{0,99}")
DEFAULT_TTL_SECONDS = 1800
MIN_TTL_SECONDS = 300
MAX_TTL_SECONDS = 7200


class OriginKind(StrEnum):
    ZIP_ENTRY = "zip-entry"
    MHTML_PART = "mhtml-part"
    DOWNLOADED_IMAGE = "downloaded-image"
    DATA_IMAGE = "data-image"


@dataclass
class TempResourceRecord:
    resource_id: str
    resource_set_id: str
    abs_path: Path
    file_name: str
    mime_type: str
    byte_size: int
    sha256: str
    origin_kind: OriginKind
    source_url_hash: str | None
    created_mono: float
    ttl_seconds: int
    state: str = "active"


@dataclass(frozen=True)
class CachedImageHit:
    record: TempResourceRecord
    url_hash: str
    canonical_url: str
    from_cache: bool = True

    @property
    def resource_id(self) -> str:
        return self.record.resource_id

    @property
    def abs_path(self) -> Path:
        return self.record.abs_path

    @property
    def mime_type(self) -> str:
        return self.record.mime_type

    @property
    def byte_size(self) -> int:
        return self.record.byte_size


def _normalize_ip_literal(value: str) -> str | None:
    try:
        ip = ipaddress.ip_address(value.strip())
    except ValueError:
        return None
    if isinstance(ip, ipaddress.IPv6Address) and ip.ipv4_mapped is not None:
        return str(ip.ipv4_mapped)
    return str(ip)


async def _default_dns_resolver(host: str, port: int) -> Sequence[str]:
    ip_literal = _normalize_ip_literal(host)
    if ip_literal is not None:
        return [ip_literal]
    loop = asyncio.get_running_loop()
    try:
        infos = await loop.run_in_executor(
            None,
            lambda: socket.getaddrinfo(host, port, socket.AF_UNSPEC, socket.SOCK_STREAM),
        )
    except OSError as exc:
        raise DomainError(
            "DNS_RESOLVE_FAILED", 502, "无法解析该域名的网络地址（DNS 失败）", {"phase": "connect"}
        ) from exc
    out: list[str] = []
    for info in infos:
        sockaddr = info[4]
        if isinstance(sockaddr, tuple) and sockaddr and isinstance(sockaddr[0], str):
            norm = _normalize_ip_literal(sockaddr[0])
            if norm is not None and norm not in out:
                out.append(norm)
    if not out:
        raise DomainError("DNS_RESOLVE_FAILED", 502, "域名未解析出可用 IP 地址", {"phase": "connect"})
    return out


def _inspect_disk_state_sync(candidate: Path, root: Path) -> str:
    root_real = Path(os.path.realpath(root))
    resolved = Path(os.path.realpath(candidate))
    if not resolved.is_relative_to(root_real) or resolved == root_real:
        return "out_of_root"
    return "ok" if resolved.is_file() else "missing"


def _write_file_atomic(part_path: Path, target_path: Path, raw: bytes) -> None:
    try:
        with open(part_path, "wb") as fh:
            for offset in range(0, len(raw), STREAM_CHUNK_BYTES):
                fh.write(raw[offset : offset + STREAM_CHUNK_BYTES])
            fh.flush()
            os.fsync(fh.fileno())
        os.replace(part_path, target_path)
    except BaseException:
        with contextlib.suppress(OSError):
            part_path.unlink(missing_ok=True)
        raise


def _validate_safe_file_name(file_name: str) -> None:
    if (
        not isinstance(file_name, str)
        or not file_name
        or len(file_name) > 100
        or not SAFE_FILENAME_RE.fullmatch(file_name)
        or ".." in file_name
        or "/" in file_name
        or "\\" in file_name
        or ":" in file_name
    ):
        raise DomainError("INVALID_PARAMS", 422, "资源文件名不符合内部安全命名规则", {"reason": "unsafeFileName"})


class TempStore:
    """受控临时资源存储与进程内登记表（12 字段、原子 .part、单调 TTL、复制式缓存复用）。"""

    def __init__(self, settings: Settings, *, resolver: ResolverFn | None = None) -> None:
        self._settings = settings
        self._root = Path(settings.temp_dir).resolve()
        self._root.mkdir(parents=True, exist_ok=True)
        self._ttl_seconds = max(MIN_TTL_SECONDS, min(MAX_TTL_SECONDS, int(settings.temp_ttl_minutes) * 60))
        self._records: dict[str, TempResourceRecord] = {}
        self._cache_index: dict[str, str] = {}
        self._owned_sets: set[str] = set()
        self._lock = asyncio.Lock()
        self._cleanup_task: asyncio.Task[None] | None = None
        self._closed = False
        self._resolver: ResolverFn = resolver if resolver is not None else _default_dns_resolver

    @property
    def root_dir(self) -> Path:
        return self._root

    def start_background_cleanup(self, interval_seconds: float = TEMP_SWEEP_INTERVAL_SECONDS) -> asyncio.Task[None]:
        if self._cleanup_task is None or self._cleanup_task.done():
            self._cleanup_task = asyncio.create_task(self._periodic_loop(interval_seconds), name="w2m-temp-cleanup")
        return self._cleanup_task

    async def _periodic_loop(self, interval_seconds: float) -> None:
        while True:
            await asyncio.sleep(interval_seconds)
            await self.cleanup_expired()

    def _resolve_target_path(self, set_id: str, file_name: str) -> tuple[Path, Path]:
        if not RESOURCE_ID_RE.fullmatch(set_id):
            raise DomainError("INVALID_RESOURCE_ID", 400, "资源集合标识格式无效", {"field": "resourceSetId"})
        root_resolved = self._root.resolve()
        set_dir = (root_resolved / set_id).resolve()
        if not set_dir.is_relative_to(root_resolved) or set_dir == root_resolved:
            raise DomainError("INVALID_PARAMS", 422, "资源集合目录越界", {"reason": "pathBoundary"})
        target = (set_dir / file_name).resolve()
        if not target.is_relative_to(root_resolved) or target.parent != set_dir:
            raise DomainError("INVALID_PARAMS", 422, "资源文件路径越界", {"reason": "pathBoundary"})
        return set_dir, target

    def _evict_cache_entry_if_owner(self, rec: TempResourceRecord) -> None:
        if rec.source_url_hash and self._cache_index.get(rec.source_url_hash) == rec.resource_id:
            self._cache_index.pop(rec.source_url_hash, None)

    def _unlink_record_files_sync(self, records: Sequence[TempResourceRecord]) -> None:
        root_real = Path(os.path.realpath(self._root))
        for rec in records:
            with contextlib.suppress(OSError):
                candidate = Path(os.path.realpath(rec.abs_path))
                if candidate.is_relative_to(root_real) and candidate != root_real:
                    candidate.unlink(missing_ok=True)

    def _finalize_deleted_records_sync(self, records: Sequence[TempResourceRecord]) -> None:
        for rec in records:
            rec.state = "deleted"
            self._records.pop(rec.resource_id, None)
            self._evict_cache_entry_if_owner(rec)

    def _delete_set_disk_sync(self, set_id: str, records: Sequence[TempResourceRecord]) -> None:
        self._unlink_record_files_sync(records)
        root_resolved = Path(os.path.realpath(self._root))
        set_dir = Path(os.path.realpath(root_resolved / set_id))
        if set_dir.is_relative_to(root_resolved) and set_dir.parent == root_resolved:
            for part_file in set_dir.glob("*.part"):
                if part_file.is_file() and not part_file.is_symlink():
                    with contextlib.suppress(OSError):
                        part_file.unlink(missing_ok=True)
            if set_dir.is_dir():
                shutil.rmtree(set_dir, ignore_errors=True)

    def _startup_sweep_sync(self) -> None:
        self._root.mkdir(parents=True, exist_ok=True)
        for entry in self._root.iterdir():
            if entry.is_symlink():
                continue
            name = entry.name
            if entry.is_dir() and RESOURCE_ID_RE.fullmatch(name) and name not in self._owned_sets:
                shutil.rmtree(entry, ignore_errors=True)
            elif entry.is_file() and name.endswith(".part"):
                with contextlib.suppress(OSError):
                    entry.unlink(missing_ok=True)

    async def save_bytes(
        self,
        data: bytes,
        *,
        file_name: str,
        mime_type: str,
        origin_kind: OriginKind,
        set_id: str | None = None,
        source_url: str | None = None,
    ) -> TempResourceRecord:
        if self._closed:
            raise DomainError("INTERNAL_ERROR", 500, "临时资源存储已关闭", {})
        _validate_safe_file_name(file_name)
        try:
            ok = OriginKind(origin_kind)
        except ValueError as exc:
            raise DomainError(
                "INVALID_PARAMS", 422, "originKind 不在允许的 4 个枚举值内", {"reason": "originKind"}
            ) from exc
        if not isinstance(data, (bytes, bytearray)):
            raise DomainError("INVALID_PARAMS", 422, "资源内容必须为字节流", {"reason": "bytePayload"})
        raw = bytes(data)
        if len(raw) == 0:
            raise DomainError("INVALID_PARAMS", 400, "资源内容为空（0 字节）", {"reason": "EMPTY_FILE", "byteSize": 0})
        if len(raw) > IMAGE_SINGLE_MAX_BYTES:
            raise DomainError(
                "PAYLOAD_TOO_LARGE", 413, "单个临时资源超过 10MB 上限", {"limit": "tempResourceBytes"}
            )

        target_set_id = set_id if set_id is not None else uuid.uuid4().hex
        set_dir, target_path = self._resolve_target_path(target_set_id, file_name)
        set_dir.mkdir(parents=True, exist_ok=True)
        part_path = set_dir / f"{file_name}.part"

        await asyncio.to_thread(_write_file_atomic, part_path, target_path, raw)
        stat_size = os.stat(target_path).st_size
        if stat_size <= 0 or stat_size > IMAGE_SINGLE_MAX_BYTES:
            with contextlib.suppress(OSError):
                target_path.unlink(missing_ok=True)
            raise DomainError("PAYLOAD_TOO_LARGE", 413, "落盘资源字节数不在允许范围", {"limit": "tempResourceBytes"})

        digest = hashlib.sha256(raw).hexdigest()
        source_hash: str | None = None
        if source_url:
            validated_source = validate_http_url(source_url)
            source_hash = hashlib.sha256(validated_source.url.encode("utf-8")).hexdigest()

        rec = TempResourceRecord(
            resource_id=uuid.uuid4().hex,
            resource_set_id=target_set_id,
            abs_path=target_path,
            file_name=file_name,
            mime_type=mime_type,
            byte_size=stat_size,
            sha256=digest,
            origin_kind=ok,
            source_url_hash=source_hash,
            created_mono=time.monotonic(),
            ttl_seconds=self._ttl_seconds,
            state="active",
        )
        async with self._lock:
            self._records[rec.resource_id] = rec
            self._owned_sets.add(target_set_id)
            if source_hash is not None and ok == OriginKind.DOWNLOADED_IMAGE:
                self._cache_index[source_hash] = rec.resource_id
        return rec

    async def get_readable_record(self, resource_id: str) -> TempResourceRecord:
        if not isinstance(resource_id, str) or not RESOURCE_ID_RE.fullmatch(resource_id):
            raise DomainError("INVALID_RESOURCE_ID", 400, "临时资源引用格式无效", {"field": "resourceId"})
        now = time.monotonic()
        async with self._lock:
            rec = self._records.get(resource_id)
            if rec is None or rec.state != "active":
                raise DomainError("RESOURCE_NOT_FOUND", 404, "临时资源已不存在（可能已清理或后端已重启）", {})
            if now - rec.created_mono > rec.ttl_seconds:
                rec.state = "deleting"
                expired = [rec]
                await asyncio.to_thread(self._unlink_record_files_sync, expired)
                self._finalize_deleted_records_sync(expired)
                raise DomainError(
                    "RESOURCE_EXPIRED",
                    404,
                    "临时资源已过期（超过存活时限），请重新导入原文件或重新下载图片",
                    {"limit": "ttlSeconds"},
                )
            status = await asyncio.to_thread(_inspect_disk_state_sync, Path(rec.abs_path), self._root)
            if status == "out_of_root":
                rec.state = "deleting"
                self._finalize_deleted_records_sync([rec])
                raise DomainError("RESOURCE_NOT_FOUND", 404, "临时资源路径不在受控目录内", {})
            if status != "ok":
                raise DomainError("RESOURCE_NOT_FOUND", 404, "临时资源文件已不存在，请重新导入或下载", {})
            return rec

    async def delete_set(self, set_id: str) -> None:
        if not isinstance(set_id, str) or not RESOURCE_ID_RE.fullmatch(set_id):
            return
        async with self._lock:
            targets = [r for r in self._records.values() if r.resource_set_id == set_id]
            for rec in targets:
                rec.state = "deleting"
        if targets:
            await asyncio.to_thread(self._delete_set_disk_sync, set_id, targets)
        else:
            await asyncio.to_thread(self._delete_set_disk_sync, set_id, [])
        async with self._lock:
            self._finalize_deleted_records_sync(targets)
            self._owned_sets.discard(set_id)

    async def cleanup_expired(self) -> int:
        now = time.monotonic()
        async with self._lock:
            expired = [
                r for r in self._records.values() if r.state == "active" and now - r.created_mono > r.ttl_seconds
            ]
            for rec in expired:
                rec.state = "deleting"
        if expired:
            await asyncio.to_thread(self._unlink_record_files_sync, expired)
        async with self._lock:
            self._finalize_deleted_records_sync(expired)
        return len(expired)

    async def startup_sweep(self) -> None:
        await asyncio.to_thread(self._startup_sweep_sync)

    async def find_cached_image(self, canonical_url: str, allow_private: bool) -> CachedImageHit | None:
        try:
            validated = validate_http_url(canonical_url)
        except DomainError as exc:
            if exc.code == "UNSUPPORTED_PROTOCOL":
                raise DomainError("INVALID_URL", 400, "缓存复用 URL 仅支持 http/https 协议", {"field": "url"}) from exc
            raise

        proxy_url = self._settings.trusted_proxy_url.strip() if self._settings.trusted_proxy_url else ""
        if validated.is_ip_literal:
            if not is_ip_allowed(validated.host, allow_private):
                raise DomainError(
                    "SSRF_BLOCKED",
                    403,
                    "目标地址指向内网或本机，已被安全策略拦截",
                    {"host": validated.host, "blockedCategory": classify_blocked_ip(validated.host)},
                )
        elif not proxy_url:
            ips = list(await self._resolver(validated.host, validated.port))
            allowed_ips = [ip for ip in ips if is_ip_allowed(ip, allow_private)]
            if not allowed_ips:
                first = ips[0] if ips else ""
                raise DomainError(
                    "SSRF_BLOCKED",
                    403,
                    "目标地址解析到受保护的内网/本机地址，已被安全策略拦截",
                    {"host": validated.host, "blockedCategory": classify_blocked_ip(first) if first else "unresolved"},
                )

        url_hash = hashlib.sha256(validated.url.encode("utf-8")).hexdigest()
        rid = self._cache_index.get(url_hash)
        if rid is None:
            return None
        try:
            rec = await self.get_readable_record(rid)
        except DomainError:
            async with self._lock:
                if self._cache_index.get(url_hash) == rid:
                    self._cache_index.pop(url_hash, None)
            return None
        if rec.origin_kind != OriginKind.DOWNLOADED_IMAGE:
            return None
        return CachedImageHit(record=rec, url_hash=url_hash, canonical_url=validated.url, from_cache=True)

    async def copy_cached_record(
        self,
        hit: CachedImageHit,
        target_set_id: str,
        target_file_name: str,
    ) -> TempResourceRecord:
        src_rec = await self.get_readable_record(hit.record.resource_id)
        data = await asyncio.to_thread(src_rec.abs_path.read_bytes)
        return await self.save_bytes(
            data,
            file_name=target_file_name,
            mime_type=src_rec.mime_type,
            origin_kind=OriginKind.DOWNLOADED_IMAGE,
            set_id=target_set_id,
            source_url=hit.canonical_url,
        )

    async def close(self) -> None:
        if self._closed:
            return
        self._closed = True
        task = self._cleanup_task
        self._cleanup_task = None
        if task is not None and not task.done():
            task.cancel()
            with contextlib.suppress(asyncio.CancelledError):
                await task
        for set_id in list(self._owned_sets):
            await self.delete_set(set_id)
        async with self._lock:
            remaining = [r for r in self._records.values() if r.state != "deleted"]
            for rec in remaining:
                rec.state = "deleting"
            if remaining:
                await asyncio.to_thread(self._unlink_record_files_sync, remaining)
            self._finalize_deleted_records_sync(remaining)
            self._records.clear()
            self._cache_index.clear()
            self._owned_sets.clear()


__all__ = [
    "OriginKind",
    "TempResourceRecord",
    "CachedImageHit",
    "TempStore",
    "SAFE_FILENAME_RE",
]
