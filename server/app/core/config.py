from __future__ import annotations

import logging
import tempfile
from functools import lru_cache
from pathlib import Path
from typing import Annotated

from pydantic import Field, field_validator
from pydantic_settings import BaseSettings, SettingsConfigDict

logger = logging.getLogger(__name__)

LOOPBACK_HOSTS: frozenset[str] = frozenset({"127.0.0.1", "localhost", "::1"})


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_prefix="W2M_", extra="ignore", env_file_encoding="utf-8")

    host: str = "127.0.0.1"
    port: Annotated[int, Field(ge=1024, le=65535)] = 18080
    trusted_proxy_url: str = ""
    temp_dir: Path = Path(tempfile.gettempdir()) / "web2md"
    temp_ttl_minutes: Annotated[int, Field(ge=5, le=120)] = 30
    log_level: str = "INFO"
    image_concurrency: Annotated[int, Field(ge=1, le=6)] = 5

    @field_validator("temp_dir", mode="before")
    @classmethod
    def _default_temp_dir_when_blank(cls, value: object) -> object:
        if value is None or (isinstance(value, str) and not value.strip()):
            return Path(tempfile.gettempdir()) / "web2md"
        return value

    @field_validator("log_level")
    @classmethod
    def _normalize_log_level(cls, value: str) -> str:
        upper = value.strip().upper()
        if upper not in {"DEBUG", "INFO", "WARNING", "ERROR"}:
            raise ValueError(f"不支持的日志级别：{value}")
        return upper

    @field_validator("trusted_proxy_url")
    @classmethod
    def _validate_proxy_url(cls, value: str) -> str:
        v = value.strip()
        if not v:
            return ""
        if not (v.startswith("http://") or v.startswith("https://")):
            raise ValueError("trusted_proxy_url 仅允许 http:// 或 https:// 代理地址")
        return v

    @field_validator("host")
    @classmethod
    def _normalize_host(cls, value: str) -> str:
        v = value.strip()
        if not v:
            raise ValueError("host 不能为空字符串")
        return v


@lru_cache(maxsize=1)
def get_settings() -> Settings:
    return Settings()


def resolve_listen_address(
    settings: Settings,
    *,
    cli_host: str | None = None,
    cli_port: int | None = None,
) -> tuple[str, int]:
    """解析最终生效监听地址与端口：显式 CLI 参数 > Settings（W2M_* 环境变量 / dotenv） > 代码默认值。"""
    host = (cli_host if cli_host is not None else settings.host).strip()
    port = cli_port if cli_port is not None else settings.port
    if not host:
        raise ValueError("监听 host 不能为空")
    if not (1024 <= port <= 65535):
        raise ValueError(f"监听端口须在 1024–65535 之间，当前为 {port}")
    return host, port


def warn_non_loopback_host(host: str) -> None:
    """按最终实际生效的监听 host 输出多行安全告警；仅非回环地址触发，须在启动绑定前调用。"""
    normalized = host.strip().lower()
    if normalized in LOOPBACK_HOSTS:
        return
    logger.warning(
        "安全警告：后端将监听非回环地址 %s（启动即对非本机网络暴露）\n"
        "风险 1：本工具无登录鉴权，局域网其他机器可调用本工具的全部接口（无鉴权暴露面）。\n"
        "风险 2：其他机器可在请求中开启「允许抓取内网/本机地址」开关，借本机探测或抓取内网资源。\n"
        "建议：仅在可信内网开放并配置防火墙限制来源；非必要请使用 127.0.0.1。",
        host,
    )


__all__ = [
    "Settings",
    "get_settings",
    "LOOPBACK_HOSTS",
    "resolve_listen_address",
    "warn_non_loopback_host",
]
