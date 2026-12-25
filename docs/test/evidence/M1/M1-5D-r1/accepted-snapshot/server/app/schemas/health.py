from __future__ import annotations

from typing import Annotated, Literal

from pydantic import Field

from app.schemas.common import ContractModel


class HealthResponse(ContractModel):
    status: Literal["ok"] = "ok"
    version: Annotated[str, Field(min_length=1)]
    api_version: Literal["v1"] = "v1"


__all__ = ["HealthResponse"]
