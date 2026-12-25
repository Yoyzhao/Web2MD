from __future__ import annotations

from fastapi import APIRouter, Depends

from app.core.config import Settings, get_settings
from app.schemas.fetch import FetchRequest, FetchResponse
from app.services.fetch_service import fetch_webpage

router = APIRouter(tags=["fetch"])


@router.post("/fetch", response_model=FetchResponse, response_model_by_alias=True)
async def fetch_by_url_endpoint(
    req: FetchRequest,
    settings: Settings = Depends(get_settings),
) -> FetchResponse:
    return await fetch_webpage(req, settings)


__all__ = ["router"]
