from __future__ import annotations

from typing import Annotated, Literal

from pydantic import Field, field_validator

from app.core.constants import ALLOWED_FORCED_CHARSETS, URL_MAX_LENGTH
from app.schemas.common import ContractModel, WarningItem, is_http_url_without_userinfo


class FetchRequest(ContractModel):
    url: Annotated[str, Field(min_length=1, max_length=URL_MAX_LENGTH)]
    allow_private: bool = False
    forced_charset: str | None = None

    @field_validator("url")
    @classmethod
    def _strip_url(cls, value: str) -> str:
        stripped = value.strip()
        if not stripped:
            raise ValueError("url 不能为空或纯空白")
        return stripped

    @field_validator("forced_charset")
    @classmethod
    def _normalize_forced_charset(cls, value: str | None) -> str | None:
        if value is None:
            return None
        low = value.strip().lower()
        if not low:
            return None
        if low not in ALLOWED_FORCED_CHARSETS:
            raise ValueError(f"不支持的字符编码标签：{low}（允许 utf-8/gbk/gb18030/big5/gb2312）")
        return low


class FetchResponse(ContractModel):
    html: str
    base_url: Annotated[str, Field(min_length=1)]
    final_url: Annotated[str, Field(min_length=1)]
    title: str | None
    charset: Annotated[str, Field(min_length=1)]
    source_type: Literal["url"] = "url"
    warnings: Annotated[list[WarningItem], Field(default_factory=list)]

    @field_validator("title")
    @classmethod
    def _clean_title(cls, value: str | None) -> str | None:
        if value is None:
            return None
        cleaned = value.strip()
        return cleaned if cleaned else None

    @field_validator("base_url", "final_url")
    @classmethod
    def _validate_http_fields(cls, value: str) -> str:
        if not is_http_url_without_userinfo(value):
            raise ValueError("baseUrl/finalUrl 必须为不含 userinfo 的合法 http(s) URL")
        return value


__all__ = ["FetchRequest", "FetchResponse"]
