from __future__ import annotations

from fastapi import APIRouter, Depends

from app.api.deps import get_temp_store
from app.core.config import Settings, get_settings
from app.schemas.images import ImageBatchResponse, ImageDownloadRequest
from app.services.image_service import download_image_batch
from app.services.temp_store import TempStore

router = APIRouter(tags=["images"])


@router.post("/images/download", response_model=ImageBatchResponse, response_model_by_alias=True)
async def download_images_endpoint(
    req: ImageDownloadRequest,
    settings: Settings = Depends(get_settings),
    store: TempStore = Depends(get_temp_store),
) -> ImageBatchResponse:
    return await download_image_batch(req, store, settings)


__all__ = ["router"]
