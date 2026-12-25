from __future__ import annotations

from fastapi import Request

from app.core.config import get_settings
from app.services.temp_store import TempStore


def get_temp_store(request: Request) -> TempStore:
    """应用级共享 TempStore 单例依赖（同步函数由 FastAPI 在线程池执行；支持 dependency_overrides 注入测试实例）。"""
    existing = getattr(request.app.state, "temp_store", None)
    if isinstance(existing, TempStore):
        return existing
    store = TempStore(get_settings())
    request.app.state.temp_store = store
    return store


__all__ = ["get_temp_store"]
