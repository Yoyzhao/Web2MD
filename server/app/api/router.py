from __future__ import annotations

from fastapi import APIRouter

from app.api import fetch, files, health, images, resources

router = APIRouter()
router.include_router(health.router)
router.include_router(fetch.router)
router.include_router(files.router)
router.include_router(images.router)
router.include_router(resources.router)

# 别名供不同装配习惯导入（前缀 /api/v1 在 app.main 中统一挂载）
api_router = router

__all__ = ["router", "api_router"]
