from __future__ import annotations

import posixpath
import re
import stat
import zipfile
import zlib
from dataclasses import dataclass
from typing import BinaryIO, Literal

from app.core.constants import ZIP_MAX_ENTRIES, ZIP_MAX_UNCOMPRESSED_BYTES, ZIP_STREAM_CHUNK_BYTES
from app.domain.errors import DomainError

DRIVE_RE = re.compile(r"^[A-Za-z]:")
HEX_RE = re.compile(r"[^0-9a-f]")
SAFE_EXT_ALLOWED = {
    "png", "jpg", "jpeg", "gif", "webp", "bmp", "avif", "ico", "svg",
    "css", "woff", "woff2", "ttf", "otf",
}


@dataclass(frozen=True)
class EntryDecision:
    action: Literal["extract", "skip", "reject"]
    normalized_path: str
    is_dir: bool
    reason_code: str | None = None

    @property
    def allowed(self) -> bool:
        return self.action != "reject"


@dataclass(frozen=True)
class HtmlCandidate:
    path: str
    text_length: int = 0


@dataclass(frozen=True)
class SelectionResult:
    selected: str
    multiple_candidates: bool
    candidates: list[str]

    @property
    def has_multiple(self) -> bool:
        return self.multiple_candidates


def _clean_relative_segments(norm: str) -> list[str]:
    return [seg for seg in norm.split("/") if seg not in ("", ".")]


def inspect_zip_entry(info: zipfile.ZipInfo) -> EntryDecision:
    raw_name = info.filename or ""
    norm = raw_name.replace("\\", "/")
    mode = (info.external_attr >> 16) & 0xFFFF

    is_slip = (
        norm.startswith("/")
        or norm.startswith("//")
        or bool(DRIVE_RE.match(norm))
        or any(ord(ch) < 32 or ord(ch) == 127 for ch in norm)
    )
    if not is_slip:
        for seg in norm.split("/"):
            if seg == ".." or ":" in seg:
                is_slip = True
                break

    if is_slip:
        return EntryDecision("reject", "", False, "ZIP_SLIP_DETECTED")
    if stat.S_ISLNK(mode):
        return EntryDecision("reject", "", False, "ZIP_SLIP_DETECTED")
    file_type = stat.S_IFMT(mode)
    if file_type and not (stat.S_ISDIR(mode) or stat.S_ISREG(mode)):
        return EntryDecision("reject", "", False, "ZIP_SLIP_DETECTED")
    if (info.flag_bits & 0x1) or (info.flag_bits & 0x40):
        return EntryDecision("reject", "", False, "ZIP_ENCRYPTED")

    clean_segments = _clean_relative_segments(norm)
    is_dir = bool(info.is_dir() or raw_name.endswith("/") or (mode and stat.S_ISDIR(mode)))
    if is_dir:
        return EntryDecision("skip", "/".join(clean_segments), True, None)
    if not clean_segments:
        return EntryDecision("reject", "", False, "ZIP_SLIP_DETECTED")
    return EntryDecision("extract", "/".join(clean_segments), False, None)


def ensure_zip_security(info: zipfile.ZipInfo) -> EntryDecision:
    decision = inspect_zip_entry(info)
    if decision.action == "reject":
        code = decision.reason_code or "ZIP_SLIP_DETECTED"
        msg = (
            "压缩包包含不安全的路径或符号链接条目，已拒绝解压"
            if code == "ZIP_SLIP_DETECTED"
            else "压缩包已加密，暂不支持密码解压"
        )
        details = {"reason": code} if code == "ZIP_SLIP_DETECTED" else {}
        raise DomainError(code, 400, msg, details)
    return decision


def check_zip_entry_count(entry_count: int) -> None:
    if entry_count > ZIP_MAX_ENTRIES:
        raise DomainError(
            "ZIP_LIMIT_EXCEEDED",
            400,
            f"ZIP 条目数 {entry_count} 超过 {ZIP_MAX_ENTRIES} 上限",
            {"limit": "zipEntries"},
        )


def copy_zip_entry_stream(
    zf: zipfile.ZipFile,
    info: zipfile.ZipInfo,
    out_stream: BinaryIO,
    *,
    max_bytes: int = ZIP_MAX_UNCOMPRESSED_BYTES,
) -> int:
    """从 zf.open 按 256KB 块流式复制到调用方给定的流对象并累计真实字节（绝不信任 ZipInfo.file_size）。"""
    ensure_zip_security(info)
    total = 0
    try:
        with zf.open(info, mode="r") as src:
            while True:
                chunk = src.read(ZIP_STREAM_CHUNK_BYTES)
                if not chunk:
                    break
                total += len(chunk)
                if total > max_bytes:
                    raise DomainError(
                        "ZIP_LIMIT_EXCEEDED",
                        400,
                        f"ZIP 流式解压累计字节超过上限（{max_bytes} 字节）",
                        {"limit": "zipTotalBytes"},
                    )
                out_stream.write(chunk)
    except DomainError:
        raise
    except RuntimeError as exc:
        msg = str(exc).lower()
        if "password" in msg or "encrypted" in msg:
            raise DomainError("ZIP_ENCRYPTED", 400, "压缩包条目已加密，不支持密码解压", {}) from exc
        raise DomainError("ZIP_CORRUPT", 400, "压缩包条目解压失败或结构损坏", {}) from exc
    except (zipfile.BadZipFile, EOFError, OSError, ValueError, zlib.error) as exc:
        raise DomainError("ZIP_CORRUPT", 400, "压缩包已损坏或条目 CRC 校验失败", {}) from exc
    return total


def _is_resource_dir_path(rel_path: str) -> bool:
    segs = rel_path.split("/")[:-1]
    for seg in segs:
        low = seg.lower()
        if low == "files" or low.endswith("_files"):
            return True
    return False


def _is_ignored_zip_meta(rel_path: str) -> bool:
    segs = [s for s in rel_path.split("/") if s]
    for seg in segs:
        if seg.lower() == "__macosx":
            return True
    base = segs[-1].lower() if segs else ""
    return base in (".ds_store",) or base.startswith("._")


def select_main_html(candidates: list[HtmlCandidate], zip_stem: str) -> SelectionResult:
    valid: list[tuple[str, int]] = []
    seen: set[str] = set()
    for item in candidates:
        norm = item.path.replace("\\", "/").lstrip("./")
        while norm.startswith("/"):
            norm = norm[1:]
        if not norm or norm in seen:
            continue
        if _is_ignored_zip_meta(norm):
            continue
        low = norm.lower()
        if not (low.endswith(".html") or low.endswith(".htm")):
            continue
        seen.add(norm)
        valid.append((norm, max(0, int(item.text_length))))

    if not valid:
        raise DomainError("ZIP_NO_HTML", 400, "压缩包内未找到网页 HTML 文件", {})

    stem_norm = (zip_stem or "").strip().lower()

    def tier_for(path: str) -> int:
        has_dir = "/" in path
        base = path.rsplit("/", 1)[-1]
        base_stem = base.rsplit(".", 1)[0].lower()
        if not has_dir:
            return 0
        if stem_norm and base_stem == stem_norm:
            return 1
        if not _is_resource_dir_path(path):
            return 2
        return 3

    def sort_key(item: tuple[str, int]) -> tuple[int, int, str]:
        path, text_len = item
        tier = tier_for(path)
        text_rank = -text_len if tier == 2 else 0
        return (tier, text_rank, path)

    ordered = sorted(valid, key=sort_key)
    selected_path = ordered[0][0]
    all_paths = sorted(p for p, _ in valid)
    return SelectionResult(
        selected=selected_path,
        multiple_candidates=len(all_paths) > 1,
        candidates=all_paths,
    )


def map_resource_disk_name(index: int, digest_hex: str, kind: str, ext: str) -> str:
    del kind  # kind 仅作语义来源标识，磁盘文件名统一使用固定安全前缀 res- 与纯 ASCII 扩展
    safe_ext = re.sub(r"[^a-z0-9]", "", (ext or "").lower().lstrip("."))[:8]
    if safe_ext not in SAFE_EXT_ALLOWED:
        safe_ext = "bin"
    clean_digest = HEX_RE.sub("", (digest_hex or "").lower())[:8]
    if len(clean_digest) < 8:
        clean_digest = (clean_digest + "0" * 8)[:8]
    safe_index = max(1, int(index))
    name = f"res-{safe_index:03d}-{clean_digest}.{safe_ext}"
    return posixpath.basename(name)
