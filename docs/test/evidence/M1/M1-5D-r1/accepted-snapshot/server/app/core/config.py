from __future__ import annotations

import logging
import tempfile
from functools import lru_cache
from pathlib import Path
from typing import Annotated

from pydantic import Field, field_validator, model_validator
from pydantic_settings import BaseSettings, SettingsConfigDict

logger = logging.getLogger(__name__)

LOOPBACK_HOSTS: frozenset[str] = frozenset({"127.0.0.1", "localhost", "::1"})


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_prefix="W2M_", extra="ignore")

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

    @model_validator(mode="after")
    def _warn_non_loopback_host(self) -> Settings:
        if self.host not in LOOPBACK_HOSTS:
            logger.warning(
                "安全警告：后端绑定非回环地址 %s，局域网其他机器可调用本工具"
                "并借内网开关探测内网；请确认防火墙与网络暴露面。",
                self.host,
            )
        return self


@lru_cache(maxsize=1)
def get_settings() -> Settings:
    return Settings()


__all__ = ["Settings", "get_settings", "LOOPBACK_HOSTS"]
