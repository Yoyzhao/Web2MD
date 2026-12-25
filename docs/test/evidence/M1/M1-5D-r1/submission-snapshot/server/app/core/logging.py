from __future__ import annotations

import hashlib
import json
import logging
import re
import sys
import uuid
from contextvars import ContextVar
from datetime import datetime
from logging.handlers import RotatingFileHandler
from pathlib import Path
from urllib.parse import urlsplit

# 当前请求 ID 上下文（仅进程内 ContextVar，绝不落盘持久化）
request_id_var: ContextVar[str] = ContextVar("w2m_request_id", default="")

# 固定 JSON 日志字段集合
LOG_FIELDS: tuple[str, ...] = (
    "timestamp",
    "level",
    "requestId",
    "operation",
    "durationMs",
    "status",
    "bytesIn",
    "bytesOut",
    "errorCode",
    "target",
)

_HEX_RUN_RE = re.compile(r"^[0-9a-fA-F]{16,}$")
_CONTROL_RE = re.compile(r"[\x00-\x1f\x7f]")


def get_request_id() -> str:
    return request_id_var.get("")


def set_request_id(value: str) -> str:
    request_id_var.set(value)
    return value


def ensure_request_id() -> str:
    cur = request_id_var.get("")
    if cur:
        return cur
    rid = uuid.uuid4().hex
    request_id_var.set(rid)
    return rid


def _sanitize_path_segment(seg: str) -> str:
    if not seg:
        return seg
    cleaned = _CONTROL_RE.sub("", seg)
    if len(cleaned) >= 20 or _HEX_RUN_RE.match(cleaned):
        digest = hashlib.sha256(cleaned.encode("utf-8", errors="replace")).hexdigest()[:8]
        return f"~{digest}"
    return cleaned


def redact_url(url: str) -> str:
    """URL 日志脱敏：只保留 scheme://host[:port]/path（长随机段哈希），丢弃 userinfo/query/fragment。

    任何畸形输入都不抛异常；`data:` 与非 http(s) 异常串只输出哈希摘要，绝不泄露内容。
    """
    if not isinstance(url, str):
        return "<non-string-url>"
    raw = url.strip()
    if not raw:
        return ""
    if raw.lower().startswith("data:"):
        return "data:[redacted]"

    try:
        parts = urlsplit(raw)
    except Exception:
        return f"invalid-url:sha256:{hashlib.sha256(raw.encode('utf-8', errors='replace')).hexdigest()[:12]}"

    scheme = (parts.scheme or "").lower()
    if scheme not in ("http", "https"):
        # 非 http(s)（如畸形串或文件协议）只返回 scheme 名与哈希，不回显潜在路径/参数原文
        tag = scheme if scheme.isalpha() else "unknown"
        return f"{tag}:[redacted-sha256:{hashlib.sha256(raw.encode('utf-8', errors='replace')).hexdigest()[:10]}]"

    try:
        host = parts.hostname
    except ValueError:
        host = None
    if not host:
        return f"{scheme}://invalid-host"

    host_clean = _CONTROL_RE.sub("", host).lower()
    netloc = f"[{host_clean}]" if ":" in host_clean and not host_clean.startswith("[") else host_clean
    try:
        port = parts.port
    except ValueError:
        port = None
    if port is not None:
        netloc = f"{netloc}:{port}"

    raw_segments = parts.path.split("/") if parts.path else []
    safe_segments = [_sanitize_path_segment(s) for s in raw_segments]
    safe_path = "/".join(safe_segments)
    # 控制长度，避免超长 path 撑爆日志
    if len(safe_path) > 160:
        digest = hashlib.sha256(safe_path.encode("utf-8", errors="replace")).hexdigest()[:8]
        safe_path = safe_path[:120] + f"...~{digest}"

    return f"{scheme}://{netloc}{safe_path}"


class JsonLogFormatter(logging.Formatter):
    """固定 10 字段 JSON 日志格式化器：不输出原始 message/HTML/query，防止意外泄露。"""

    def format(self, record: logging.LogRecord) -> str:
        ts = datetime.fromtimestamp(record.created).astimezone().isoformat(timespec="milliseconds")
        request_id = getattr(record, "request_id", None) or request_id_var.get("") or ""
        operation = getattr(record, "operation", None) or record.name
        target_raw = getattr(record, "target", None)
        target: str | None = None
        if isinstance(target_raw, str) and target_raw:
            if "://" in target_raw or target_raw.lower().startswith("data:"):
                target = redact_url(target_raw)
            else:
                target = target_raw[:160]

        duration_ms = getattr(record, "duration_ms", None)
        if duration_ms is None:
            duration_ms = getattr(record, "durationMs", None)

        payload: dict[str, object] = {
            "timestamp": ts,
            "level": record.levelname,
            "requestId": str(request_id),
            "operation": _CONTROL_RE.sub("", str(operation))[:80],
            "durationMs": duration_ms,
            "status": getattr(record, "status", None),
            "bytesIn": getattr(record, "bytesIn", getattr(record, "bytes_in", None)),
            "bytesOut": getattr(record, "bytesOut", getattr(record, "bytes_out", None)),
            "errorCode": getattr(record, "errorCode", getattr(record, "error_code", None)),
            "target": target,
        }
        return json.dumps(payload, ensure_ascii=False)


def setup_logging(level: str = "INFO", log_dir: Path | None = None) -> None:
    """配置根日志器：StreamHandler + 可选 RotatingFileHandler（≤10MB×3，UTF-8），重复调用幂等不叠加 handler。"""
    root = logging.getLogger()
    for h in list(root.handlers):
        if getattr(h, "_w2m_managed", False):
            root.removeHandler(h)
            try:
                h.close()
            except Exception:
                logging.getLogger(__name__).debug("关闭旧日志 handler 时出现异常（已忽略）")

    lvl = getattr(logging, level.upper(), logging.INFO)
    root.setLevel(lvl)
    formatter = JsonLogFormatter()

    stream_handler = logging.StreamHandler(sys.stdout)
    stream_handler.setLevel(lvl)
    stream_handler.setFormatter(formatter)
    stream_handler.__dict__["_w2m_managed"] = True
    root.addHandler(stream_handler)

    if log_dir is not None:
        log_dir.mkdir(parents=True, exist_ok=True)
        file_handler = RotatingFileHandler(
            log_dir / "web2md.log",
            maxBytes=10 * 1024 * 1024,
            backupCount=3,
            encoding="utf-8",
        )
        file_handler.setLevel(lvl)
        file_handler.setFormatter(formatter)
        file_handler.__dict__["_w2m_managed"] = True
        root.addHandler(file_handler)


__all__ = [
    "LOG_FIELDS",
    "request_id_var",
    "get_request_id",
    "set_request_id",
    "ensure_request_id",
    "redact_url",
    "JsonLogFormatter",
    "setup_logging",
]
