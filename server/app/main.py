from __future__ import annotations

import uuid
from collections.abc import Awaitable, Callable

from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from starlette.responses import Response

from app.api.errors import register_error_handlers
from app.api.router import router as api_v1_router
from app.core.constants import CORS_ALLOWED_ORIGINS, REQUEST_ID_RE
from app.core.logging import request_id_var

API_V1_PREFIX = "/api/v1"


def create_app() -> FastAPI:
    app = FastAPI(
        title="Web2MD 轻量后端 API",
        version="0.1.0",
        docs_url="/docs",
        redoc_url=None,
    )

    # 精确 CORS 白名单（无凭证、非 *、暴露 X-Request-Id）
    app.add_middleware(
        CORSMiddleware,
        allow_origins=list(CORS_ALLOWED_ORIGINS),
        allow_credentials=False,
        allow_methods=["GET", "POST", "OPTIONS"],
        allow_headers=["Content-Type", "Accept"],
        expose_headers=["X-Request-Id"],
        max_age=600,
    )

    register_error_handlers(app)
    app.include_router(api_v1_router, prefix=API_V1_PREFIX)

    @app.middleware("http")
    async def request_id_and_security_headers(
        request: Request,
        call_next: Callable[[Request], Awaitable[Response]],
    ) -> Response:
        incoming = (request.headers.get("x-request-id") or "").strip()
        rid = incoming if incoming and REQUEST_ID_RE.match(incoming) else uuid.uuid4().hex
        request.state.request_id = rid
        token = request_id_var.set(rid)
        try:
            response = await call_next(request)
        finally:
            request_id_var.reset(token)

        response.headers["X-Request-Id"] = rid
        response.headers["X-Content-Type-Options"] = "nosniff"
        response.headers["Referrer-Policy"] = "no-referrer"
        if request.url.path.startswith("/api/"):
            response.headers["Cache-Control"] = "no-store"
        return response

    # 预留后续 T-033/T-038 的受控临时资源存储挂载位（当前 URL 切片不依赖）
    app.state.temp_store = None
    return app


app = create_app()

__all__ = ["app", "create_app", "API_V1_PREFIX"]
