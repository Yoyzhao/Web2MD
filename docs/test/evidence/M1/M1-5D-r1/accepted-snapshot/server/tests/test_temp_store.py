from __future__ import annotations

import dataclasses
import hashlib
import os
import time
import uuid
from collections.abc import AsyncIterator, Sequence
from pathlib import Path

import pytest
import pytest_asyncio

from app.core.config import Settings
from app.core.constants import IMAGE_SINGLE_MAX_BYTES
from app.domain.errors import DomainError
from app.schemas.common import to_camel
from app.services.temp_store import CachedImageHit, OriginKind, TempResourceRecord, TempStore


# 仅测试内读取登记表只读快照（断言清理计数），不修改内部状态
def _active_records(st: TempStore) -> list[TempResourceRecord]:
    return [r for r in st._records.values() if r.state == "active"]  # noqa: SLF001

PNG_BYTES = b"\x89PNG\r\n\x1a\n" + b"0123456789abcdef" * 4
PNG_BYTES_2 = b"\x89PNG\r\n\x1a\n" + b"ZYXWVUTS98765432" * 4

EXPECTED_SNAKE_FIELDS = {
    "resource_id",
    "resource_set_id",
    "abs_path",
    "file_name",
    "mime_type",
    "byte_size",
    "sha256",
    "origin_kind",
    "source_url_hash",
    "created_mono",
    "ttl_seconds",
    "state",
}
EXPECTED_CAMEL_FIELDS = {
    "resourceId",
    "resourceSetId",
    "absPath",
    "fileName",
    "mimeType",
    "byteSize",
    "sha256",
    "originKind",
    "sourceUrlHash",
    "createdMono",
    "ttlSeconds",
    "state",
}


def make_settings(tmp_path: Path, ttl_minutes: int = 30) -> Settings:
    return Settings(temp_dir=tmp_path / "w2m-temp", temp_ttl_minutes=ttl_minutes)


async def fake_public_dns(host: str, port: int) -> Sequence[str]:
    del host, port
    return ["93.184.216.34"]


@pytest_asyncio.fixture
async def store(tmp_path: Path) -> AsyncIterator[TempStore]:
    st = TempStore(make_settings(tmp_path), resolver=fake_public_dns)
    yield st
    await st.close()


def test_temp_resource_record_12_fields_and_origin_kind_exact() -> None:
    field_names = {f.name for f in dataclasses.fields(TempResourceRecord)}
    assert field_names == EXPECTED_SNAKE_FIELDS
    assert len(field_names) == 12
    assert {to_camel(n) for n in field_names} == EXPECTED_CAMEL_FIELDS
    for forbidden in ("set_id", "status", "source_url", "setId", "status"):
        assert forbidden not in field_names
    assert {k.value for k in OriginKind} == {"zip-entry", "mhtml-part", "downloaded-image", "data-image"}


@pytest.mark.asyncio
async def test_save_bytes_sha256_no_plaintext_query_and_origin_kinds(store: TempStore) -> None:
    tracking_query_url = "https://Example.COM/pic.png?token=super-secret-query-value-12345"
    for ok_kind in OriginKind:
        rec = await store.save_bytes(
            PNG_BYTES,
            file_name=f"img-001-{ok_kind.value.replace('-', '')[:6]}.png",
            mime_type="image/png",
            origin_kind=ok_kind,
            source_url=tracking_query_url if ok_kind == OriginKind.DOWNLOADED_IMAGE else None,
        )
        assert rec.byte_size == len(PNG_BYTES)
        assert rec.sha256 == hashlib.sha256(PNG_BYTES).hexdigest()
        assert len(rec.sha256) == 64 and rec.sha256 == rec.sha256.lower()
        assert rec.origin_kind == ok_kind
        assert rec.state == "active"
        assert rec.ttl_seconds == 1800
        assert rec.abs_path.name == rec.file_name and rec.abs_path.parent.name == rec.resource_set_id
        assert rec.abs_path.is_file()  # noqa: ASYNC240 - 测试断言落盘结果
        assert not Path(str(rec.abs_path) + ".part").exists()  # noqa: ASYNC240 - 测试断言原子改名
        dumped = repr(rec.__dict__)
        assert "super-secret-query-value-12345" not in dumped
        assert "source_url" not in rec.__dict__ and "sourceUrl" not in rec.__dict__
        assert "status" not in rec.__dict__ and "set_id" not in rec.__dict__
        if ok_kind == OriginKind.DOWNLOADED_IMAGE:
            assert rec.source_url_hash is not None and len(rec.source_url_hash) == 64
        else:
            assert rec.source_url_hash is None


@pytest.mark.asyncio
@pytest.mark.parametrize(
    "bad_name",
    [
        "../evil.png",
        "..\\evil.png",
        "a/b.png",
        "a\\b.png",
        ".hidden",
        "a..b.png",
        "C:evil.png",
        "C:\\evil.png",
        "//unc/share.png",
        "x" * 101,
        "",
        "中文图.png",
        "evil.exe ",
    ],
)
async def test_save_bytes_rejects_unsafe_file_names(store: TempStore, bad_name: str) -> None:
    with pytest.raises(DomainError) as ei:
        await store.save_bytes(PNG_BYTES, file_name=bad_name, mime_type="image/png", origin_kind=OriginKind.ZIP_ENTRY)
    assert ei.value.code == "INVALID_PARAMS"
    assert not any(p.is_file() for p in store.root_dir.rglob("*"))


@pytest.mark.asyncio
async def test_save_bytes_path_escape_and_oversize_and_part_cleanup_on_error(
    store: TempStore, monkeypatch: pytest.MonkeyPatch
) -> None:
    with pytest.raises(DomainError):
        await store.save_bytes(
            PNG_BYTES, file_name="ok.png", mime_type="image/png", origin_kind=OriginKind.ZIP_ENTRY, set_id="../escape"
        )
    with pytest.raises(DomainError) as e0:
        await store.save_bytes(b"", file_name="empty.png", mime_type="image/png", origin_kind=OriginKind.ZIP_ENTRY)
    assert e0.value.http_status == 400 and e0.value.code == "INVALID_PARAMS"
    with pytest.raises(DomainError) as ebig:
        await store.save_bytes(
            b"a" * (IMAGE_SINGLE_MAX_BYTES + 1),
            file_name="big.png",
            mime_type="image/png",
            origin_kind=OriginKind.ZIP_ENTRY,
        )
    assert ebig.value.http_status == 413 and ebig.value.code == "PAYLOAD_TOO_LARGE"

    def boom_replace(src: str | os.PathLike[str], dst: str | os.PathLike[str]) -> None:
        raise RuntimeError("simulated disk rename failure")

    monkeypatch.setattr(os, "replace", boom_replace)
    sid = uuid.uuid4().hex
    with pytest.raises(RuntimeError):
        await store.save_bytes(
            PNG_BYTES, file_name="img-a1.png", mime_type="image/png", origin_kind=OriginKind.ZIP_ENTRY, set_id=sid
        )
    leftovers = [p for p in store.root_dir.rglob("*") if p.is_file()]
    assert leftovers == [], f"不应残留 .part 或半截文件: {leftovers}"
    set_dir = store.root_dir / sid
    assert not set_dir.exists() or not list(set_dir.iterdir())


@pytest.mark.asyncio
async def test_get_readable_record_5_steps_and_error_codes(store: TempStore) -> None:
    for bad_id in ["not-hex", "A" * 32, "a" * 31, "../abc", "a" * 33]:
        with pytest.raises(DomainError) as e:
            await store.get_readable_record(bad_id)
        assert e.value.code == "INVALID_RESOURCE_ID" and e.value.http_status == 400

    with pytest.raises(DomainError) as e404:
        await store.get_readable_record("f" * 32)
    assert e404.value.code == "RESOURCE_NOT_FOUND" and e404.value.http_status == 404

    rec = await store.save_bytes(
        PNG_BYTES, file_name="r.png", mime_type="image/png", origin_kind=OriginKind.MHTML_PART, set_id="a" * 32
    )
    # 磁盘文件被外部移走 -> RESOURCE_NOT_FOUND
    rec.abs_path.unlink()
    with pytest.raises(DomainError) as edisk:
        await store.get_readable_record(rec.resource_id)
    assert edisk.value.code == "RESOURCE_NOT_FOUND"

    # 磁盘文件存在但 abs_path 越界防御（构造内部异常记录指向 root 外）
    rec2 = await store.save_bytes(
        PNG_BYTES, file_name="r2.png", mime_type="image/png", origin_kind=OriginKind.MHTML_PART, set_id="a" * 32
    )
    outside_file = store.root_dir.parent / "outside-proof.png"
    outside_file.write_bytes(PNG_BYTES)
    rec2.abs_path = outside_file
    with pytest.raises(DomainError) as ep:
        await store.get_readable_record(rec2.resource_id)
    assert ep.value.code == "RESOURCE_NOT_FOUND"
    assert outside_file.is_file(), "越界路径绝不可被删除"


@pytest.mark.asyncio
async def test_monotonic_ttl_expiry_and_wallclock_rollback_immune(
    tmp_path: Path, monkeypatch: pytest.MonkeyPatch
) -> None:
    clock = {"mono": 10_000.0, "wall": 1_800_000_000.0}
    monkeypatch.setattr(time, "monotonic", lambda: clock["mono"])
    monkeypatch.setattr(time, "time", lambda: clock["wall"])
    st = TempStore(make_settings(tmp_path))
    try:
        rec = await st.save_bytes(
            PNG_BYTES, file_name="ttl.png", mime_type="image/png", origin_kind=OriginKind.ZIP_ENTRY, set_id="b" * 32
        )
        # 墙钟大幅前进但 monotonic 未超 TTL -> 仍可读
        clock["wall"] += 999_999
        assert (await st.get_readable_record(rec.resource_id)).resource_id == rec.resource_id

        # monotonic 正好等于 TTL 不过期（> 才过期），超过 1s 后过期并触发惰性删除
        clock["mono"] += rec.ttl_seconds
        assert (await st.get_readable_record(rec.resource_id)).resource_id == rec.resource_id
        clock["mono"] += 1.0
        with pytest.raises(DomainError) as ee:
            await st.get_readable_record(rec.resource_id)
        assert ee.value.code == "RESOURCE_EXPIRED" and ee.value.http_status == 404
        assert not rec.abs_path.exists()
        assert rec.state == "deleted"

        # 已删除并移除字典键后再次查询返回 RESOURCE_NOT_FOUND
        with pytest.raises(DomainError) as en:
            await st.get_readable_record(rec.resource_id)
        assert en.value.code == "RESOURCE_NOT_FOUND"
    finally:
        await st.close()


@pytest.mark.asyncio
async def test_startup_sweep_delete_set_cleanup_expired_and_close(
    tmp_path: Path, monkeypatch: pytest.MonkeyPatch
) -> None:
    settings = make_settings(tmp_path)
    root = settings.temp_dir.resolve()
    root.mkdir(parents=True, exist_ok=True)

    stale_dir1 = root / ("1" * 32)
    stale_dir1.mkdir()
    (stale_dir1 / "old.bin").write_bytes(b"old")
    keep_dir = root / "user-documents"
    keep_dir.mkdir()
    (keep_dir / "important.txt").write_bytes(b"keep")
    log_dir = root / "_logs"
    log_dir.mkdir()
    (log_dir / "web2md.log").write_text("log-line", encoding="utf-8")
    part_file = root / "orphan.part"
    part_file.write_bytes(b"part")

    st = TempStore(settings, resolver=fake_public_dns)
    await st.startup_sweep()
    assert not stale_dir1.exists()
    assert not part_file.exists()
    assert keep_dir.is_dir() and (keep_dir / "important.txt").read_text(encoding="utf-8") == "keep"
    assert log_dir.is_dir() and (log_dir / "web2md.log").is_file()

    sid_a = "a" * 32
    sid_b = "b" * 32
    ra = await st.save_bytes(
        PNG_BYTES, file_name="a.png", mime_type="image/png", origin_kind=OriginKind.ZIP_ENTRY, set_id=sid_a
    )
    rb = await st.save_bytes(
        PNG_BYTES, file_name="b.png", mime_type="image/png", origin_kind=OriginKind.ZIP_ENTRY, set_id=sid_b
    )
    await st.delete_set(sid_a)
    assert not (root / sid_a).exists()
    assert (await st.get_readable_record(rb.resource_id)).resource_id == rb.resource_id
    with pytest.raises(DomainError) as edel:
        await st.get_readable_record(ra.resource_id)
    assert edel.value.code == "RESOURCE_NOT_FOUND"

    # cleanup_expired 只删过期项
    fake_now = {"v": time.monotonic()}
    monkeypatch.setattr(time, "monotonic", lambda: fake_now["v"])
    await st.save_bytes(
        PNG_BYTES, file_name="fresh.png", mime_type="image/png", origin_kind=OriginKind.ZIP_ENTRY, set_id=sid_b
    )
    fake_now["v"] += 1800 + 10
    deleted_count = await st.cleanup_expired()
    assert deleted_count >= 2  # rb 与 fresh 均已过期
    assert _active_records(st) == []

    task = st.start_background_cleanup(interval_seconds=60)
    assert not task.done()
    await st.close()
    assert task.done()
    assert keep_dir.is_dir() and (keep_dir / "important.txt").is_file()
    assert not (root / sid_b).exists()
    await st.close()  # 幂等


@pytest.mark.asyncio
async def test_cache_ssrf_recheck_and_copy_independent_ttl(
    tmp_path: Path, monkeypatch: pytest.MonkeyPatch
) -> None:
    clock = {"mono": 5000.0}
    monkeypatch.setattr(time, "monotonic", lambda: clock["mono"])

    async def dns_map(host: str, port: int) -> Sequence[str]:
        del port
        if host == "internal.example":
            return ["10.0.0.8"]
        return ["93.184.216.34"]

    st = TempStore(make_settings(tmp_path, ttl_minutes=30), resolver=dns_map)
    set_a = uuid.uuid4().hex
    set_b = uuid.uuid4().hex
    try:
        internal_url = "http://internal.example:8080/cover.png?w=800&q=90"
        src = await st.save_bytes(
            PNG_BYTES,
            file_name="img-001-abcdef12.png",
            mime_type="image/png",
            origin_kind=OriginKind.DOWNLOADED_IMAGE,
            set_id=set_a,
            source_url=internal_url,
        )
        # 1) allow_private=False 重查失败必须抛 SSRF_BLOCKED，不返回 None 绕过
        with pytest.raises(DomainError) as essrf:
            await st.find_cached_image(internal_url, allow_private=False)
        assert essrf.value.code == "SSRF_BLOCKED"

        # 2) 非法 URL 抛 INVALID_URL
        with pytest.raises(DomainError) as eurl:
            await st.find_cached_image("not a url", allow_private=True)
        assert eurl.value.code == "INVALID_URL"

        # 3) 未命中新 URL 返回 None
        assert await st.find_cached_image("https://cdn.other.test/no-cache.png", allow_private=True) is None

        # 4) allow_private=True 命中缓存（URL 规范化：scheme/host 大小写不敏感，query 保留）
        hit = await st.find_cached_image("HTTP://INTERNAL.example:8080/cover.png?w=800&q=90", allow_private=True)
        assert isinstance(hit, CachedImageHit)
        assert hit.from_cache is True
        assert hit.record.resource_id == src.resource_id
        assert "q=90" in hit.canonical_url

        # query 不同不得命中缓存
        other_hit = await st.find_cached_image("http://internal.example:8080/cover.png?w=400&q=90", allow_private=True)
        assert other_hit is None

        # 5) 复制到新批次：独立 resourceId、新目录、TTL 独立起算
        clock["mono"] += 1000.0  # src 创建后过了 1000s
        copied = await st.copy_cached_record(hit, set_b, "img-002-fedcba98.png")
        assert copied.resource_id != src.resource_id
        assert copied.resource_set_id == set_b
        assert copied.abs_path.parent.name == set_b
        assert copied.file_name == "img-002-fedcba98.png"
        assert copied.created_mono == clock["mono"]
        assert copied.sha256 == src.sha256
        assert copied.abs_path.read_bytes() == PNG_BYTES

        # 删除原批次旧记录 -> 新批次记录完全不受影响
        await st.delete_set(set_a)
        assert not src.abs_path.exists()
        assert (await st.get_readable_record(copied.resource_id)).abs_path.read_bytes() == PNG_BYTES

        # 推进时间：原 TTL（5000+1800=6800）早过，新 TTL（6000+1800=7800）内仍可读
        clock["mono"] += 900.0  # now = 6900
        assert (await st.get_readable_record(copied.resource_id)).resource_id == copied.resource_id
        clock["mono"] += 1000.0  # now = 7900 -> 新 TTL 也到期
        with pytest.raises(DomainError) as enewexp:
            await st.get_readable_record(copied.resource_id)
        assert enewexp.value.code == "RESOURCE_EXPIRED"

        # 内网缓存复制命中仍受当次 allow_private 约束（SSRF 前置重查）
        with pytest.raises(DomainError) as erecheck:
            await st.find_cached_image("http://127.0.0.1:9000/x.png", allow_private=False)
        assert erecheck.value.code == "SSRF_BLOCKED"
    finally:
        await st.close()
