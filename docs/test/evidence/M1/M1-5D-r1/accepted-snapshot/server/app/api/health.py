from __future__ import annotations

import tomllib
from functools import lru_cache
from pathlib import Path

from fastapi import APIRouter, Response

from app.schemas.health import HealthResponse

PYPROJECT_PATH = Path(__file__).resolve().parents[2] / "pyproject.toml"


@lru_cache(maxsize=1)
def get_app_version() -> str:
    try:
        with PYPROJECT_PATH.open("rb") as f:
            data = tomllib.load(f)
        ver = data.get("project", {}).get("version")
        if isinstance(ver, str) and ver.strip():
            return ver.strip()
    except (OSError, tomllib.TOMLDecodeError):
        return "0.1.0"
    return "0.1.0"


router = APIRouter(tags=["health"])


@router.get("/health", response_model=HealthResponse, response_model_by_alias=True)
async def health_check(response: Response) -> HealthResponse:
    response.headers["Cache-Control"] = "no-store"
    return HealthResponse(status="ok", version=get_app_version(), api_version="v1")


__all__ = ["router", "get_app_version"]
