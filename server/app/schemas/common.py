from __future__ import annotations

from typing import Annotated, Any, Literal
from urllib.parse import urlsplit

from pydantic import BaseModel, ConfigDict, Field

from app.core.constants import RESOURCE_ID_PATTERN


def to_camel(name: str) -> str:
    parts = name.split("_")
    head = parts[0]
    tail = parts[1:]
    return head + "".join(part[:1].upper() + part[1:] for part in tail)


class ContractModel(BaseModel):
    model_config = ConfigDict(
        alias_generator=to_camel,
        populate_by_name=True,
        serialize_by_alias=True,
        extra="forbid",
    )


WarningCode = Literal[
    "REDIRECTED",
    "NON_UTF8_CONVERTED",
    "CHARSET_FORCED",
    "META_CHARSET_MISMATCH",
    "LIKELY_SPA_SHELL",
    "NO_BASE_URL",
    "ZIP_MAIN_HTML_FALLBACK",
    "LOCAL_RELATIVE_RESOURCE_UNMAPPED",
    "MHTML_RESOURCE_UNMAPPED",
]


class WarningItem(ContractModel):
    code: WarningCode
    message: Annotated[str, Field(min_length=1)]
    details: Annotated[dict[str, Any], Field(default_factory=dict)]


class ErrorDetail(ContractModel):
    code: Annotated[str, Field(min_length=1)]
    message: Annotated[str, Field(min_length=1)]
    details: Annotated[dict[str, Any], Field(default_factory=dict)]
    request_id: Annotated[str, Field(min_length=1)]


class ErrorBody(ContractModel):
    error: ErrorDetail


def is_http_url_without_userinfo(value: str) -> bool:
    try:
        parts = urlsplit(value)
    except ValueError:
        return False
    if parts.scheme.lower() not in ("http", "https") or not parts.hostname:
        return False
    return parts.username is None and parts.password is None


def is_empty_or_http_url(value: str) -> bool:
    if value == "":
        return True
    return is_http_url_without_userinfo(value)


__all__ = [
    "ContractModel",
    "WarningCode",
    "WarningItem",
    "ErrorDetail",
    "ErrorBody",
    "to_camel",
    "is_http_url_without_userinfo",
    "is_empty_or_http_url",
    "RESOURCE_ID_PATTERN",
]
