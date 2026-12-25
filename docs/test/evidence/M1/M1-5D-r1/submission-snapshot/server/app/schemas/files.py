from __future__ import annotations

from typing import Annotated, Literal

from pydantic import Field, field_validator, model_validator

from app.core.constants import RESOURCE_ID_PATTERN
from app.schemas.common import ContractModel, WarningItem, is_empty_or_http_url, is_http_url_without_userinfo


class EmbeddedResource(ContractModel):
    resource_id: Annotated[str, Field(pattern=RESOURCE_ID_PATTERN)]
    kind: Literal["image", "stylesheet", "font", "other"]
    refs: Annotated[list[str], Field(min_length=1)]
    resolved_url: str | None
    preview_url: Annotated[str, Field(min_length=1)]
    mime_type: Annotated[str, Field(min_length=1)]
    byte_size: Annotated[int, Field(ge=1, le=10485760)]

    @field_validator("resolved_url")
    @classmethod
    def _validate_resolved_url(cls, value: str | None) -> str | None:
        if value is None:
            return None
        if not is_http_url_without_userinfo(value):
            raise ValueError("resolvedUrl 非 null 时必须为合法 http(s) URL")
        return value

    @model_validator(mode="after")
    def _validate_preview_url(self) -> EmbeddedResource:
        expected = f"/api/v1/resources/{self.resource_id}"
        if self.preview_url != expected:
            raise ValueError(f"previewUrl 必须等于 {expected}")
        return self


class FileParseResponse(ContractModel):
    source_type: Literal["html", "mhtml", "zip"]
    html: Annotated[str, Field(min_length=1)]
    base_url: str
    title: str | None
    charset: Annotated[str, Field(min_length=1)]
    warnings: Annotated[list[WarningItem], Field(default_factory=list)]
    resource_set_id: Annotated[str, Field(pattern=RESOURCE_ID_PATTERN)]
    resources: Annotated[list[EmbeddedResource], Field(default_factory=list)]

    @field_validator("base_url")
    @classmethod
    def _validate_base_url(cls, value: str) -> str:
        if not is_empty_or_http_url(value):
            raise ValueError("baseUrl 只能为空字符串或合法 http(s) URL")
        return value

    @field_validator("title")
    @classmethod
    def _clean_title(cls, value: str | None) -> str | None:
        if value is None:
            return None
        cleaned = value.strip()
        return cleaned if cleaned else None

    @model_validator(mode="after")
    def _validate_unique_resource_ids(self) -> FileParseResponse:
        ids = [r.resource_id for r in self.resources]
        if len(set(ids)) != len(ids):
            raise ValueError("resources 中 resourceId 不可重复")
        return self


__all__ = ["EmbeddedResource", "FileParseResponse"]
