from __future__ import annotations

import re
from typing import Annotated, Any, Literal

from pydantic import Field, field_validator, model_validator

from app.core.constants import CLIENT_KEY_MAX_LENGTH, DATA_URI_MAX_CHARS, RESOURCE_ID_PATTERN, URL_MAX_LENGTH
from app.schemas.common import ContractModel, is_empty_or_http_url, is_http_url_without_userinfo

DATA_URI_IMAGE_RE = re.compile(r"^data:image/[a-z0-9.+-]+;base64,", re.IGNORECASE)
RESOURCE_ID_RE_COMPILED = re.compile(RESOURCE_ID_PATTERN)


class ImageDownloadItem(ContractModel):
    client_key: Annotated[str, Field(min_length=1, max_length=CLIENT_KEY_MAX_LENGTH)]
    source_type: Literal["url", "data", "resource"]
    url: Annotated[str | None, Field(max_length=URL_MAX_LENGTH)] = None
    data_uri: Annotated[str | None, Field(max_length=DATA_URI_MAX_CHARS)] = None
    source_resource_id: Annotated[str | None, Field(max_length=64)] = None

    @model_validator(mode="after")
    def _validate_source_fields(self) -> ImageDownloadItem:
        if self.source_type == "url":
            if not self.url or not is_http_url_without_userinfo(self.url):
                raise ValueError("sourceType='url' 时必须提供合法且无 userinfo 的 http(s) url")
        elif self.source_type == "data":
            if (
                not self.data_uri
                or not DATA_URI_IMAGE_RE.match(self.data_uri)
                or len(self.data_uri) > DATA_URI_MAX_CHARS
            ):
                raise ValueError("sourceType='data' 时必须提供合法 data:image/...;base64, 数据且长度不超过上限")
        elif self.source_type == "resource":
            if not self.source_resource_id or not RESOURCE_ID_RE_COMPILED.match(self.source_resource_id):
                raise ValueError("sourceType='resource' 时必须提供 32 位小写 hex sourceResourceId")
        return self


class ImageDownloadRequest(ContractModel):
    items: Annotated[list[ImageDownloadItem], Field(min_length=1, max_length=200)]
    base_url: str = ""
    allow_private: bool = False

    @field_validator("base_url")
    @classmethod
    def _validate_base_url(cls, value: str) -> str:
        if not is_empty_or_http_url(value):
            raise ValueError("baseUrl 只能为空字符串或合法 http(s) URL")
        return value

    @model_validator(mode="after")
    def _validate_unique_client_keys(self) -> ImageDownloadRequest:
        keys = [it.client_key for it in self.items]
        if len(set(keys)) != len(keys):
            raise ValueError("clientKey 在同一请求内不可重复")
        return self


class ImageItemError(ContractModel):
    code: Annotated[str, Field(min_length=1)]
    message: Annotated[str, Field(min_length=1)]
    details: Annotated[dict[str, Any], Field(default_factory=dict)]


class ImageItemResult(ContractModel):
    client_key: Annotated[str, Field(min_length=1)]
    status: Literal["ready", "failed"]
    file_name: str | None
    relative_path: str | None
    mime_type: str | None
    ext: str | None
    byte_size: Annotated[int, Field(ge=0, le=10485760)]
    resource_id: str | None
    preview_url: str | None
    from_cache: bool = False
    error: ImageItemError | None

    @model_validator(mode="after")
    def _validate_status_invariants(self) -> ImageItemResult:
        if self.status == "ready":
            file_name = self.file_name
            relative_path = self.relative_path
            mime_type = self.mime_type
            ext = self.ext
            resource_id = self.resource_id
            preview_url = self.preview_url
            six_fields = (file_name, relative_path, mime_type, ext, resource_id, preview_url)
            if (
                file_name is None
                or resource_id is None
                or relative_path is None
                or any(s is None or s == "" for s in six_fields)
            ):
                raise ValueError("ready 时 fileName/relativePath/mimeType/ext/resourceId/previewUrl 均须非空字符串")
            if "/" in file_name or "\\" in file_name:
                raise ValueError("fileName 不能包含目录分隔符")
            if relative_path != f"images/{file_name}":
                raise ValueError("relativePath 必须等于 images/<fileName>")
            if not RESOURCE_ID_RE_COMPILED.match(resource_id):
                raise ValueError("resourceId 必须为 32 位小写 hex")
            if preview_url != f"/api/v1/resources/{resource_id}":
                raise ValueError("previewUrl 必须由 resourceId 推导")
            if self.byte_size < 1 or self.byte_size > 10485760:
                raise ValueError("ready 时 byteSize 必须在 1..10485760 之间")
            if ext is not None and ext.startswith("."):
                raise ValueError("ext 为不带点扩展名")
            if self.error is not None:
                raise ValueError("ready 时 error 必须为 null")
        else:
            failed_nullable = (
                self.file_name,
                self.relative_path,
                self.mime_type,
                self.ext,
                self.resource_id,
                self.preview_url,
            )
            if any(v is not None for v in failed_nullable):
                raise ValueError("failed 时六个可空资源字段必须全部为 null")
            if self.byte_size != 0:
                raise ValueError("failed 时 byteSize 必须为 0")
            if self.error is None:
                raise ValueError("failed 时 error 必须为非空对象")
        return self


class ImageBatchSummary(ContractModel):
    total: Annotated[int, Field(ge=0)]
    ready: Annotated[int, Field(ge=0)]
    failed: Annotated[int, Field(ge=0)]
    skipped: Annotated[int, Field(ge=0)]


class ImageBatchResponse(ContractModel):
    batch_id: Annotated[str, Field(pattern=RESOURCE_ID_PATTERN)]
    items: list[ImageItemResult]
    summary: ImageBatchSummary

    @model_validator(mode="after")
    def _validate_summary_consistency(self) -> ImageBatchResponse:
        ready_count = sum(1 for it in self.items if it.status == "ready")
        failed_count = sum(1 for it in self.items if it.status == "failed")
        if self.summary.total != len(self.items):
            raise ValueError("summary.total 必须等于 items.length")
        if self.summary.ready != ready_count or self.summary.failed != failed_count:
            raise ValueError("summary.ready/failed 必须与 items 实际计数一致")
        if self.summary.ready + self.summary.failed != self.summary.total:
            raise ValueError("ready + failed 必须等于 total")
        if not (0 <= self.summary.skipped <= self.summary.failed):
            raise ValueError("skipped 必须在 0..failed 范围内")
        return self


__all__ = [
    "ImageDownloadItem",
    "ImageDownloadRequest",
    "ImageItemError",
    "ImageItemResult",
    "ImageBatchSummary",
    "ImageBatchResponse",
]
