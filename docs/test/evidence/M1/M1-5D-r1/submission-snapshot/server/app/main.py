from __future__ import annotations

import asyncio
import contextlib
import errno
import stat
import uuid
from collections.abc import AsyncIterator
from contextlib import asynccontextmanager
from pathlib import Path

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from starlette.datastructures import Headers, MutableHeaders
from starlette.exceptions import HTTPException as StarletteHTTPException
from starlette.requests import Request
from starlette.responses import JSONResponse, Response
from starlette.routing import Match, Mount
from starlette.staticfiles import StaticFiles
from starlette.types import ASGIApp, Message, Receive, Scope, Send

from app.api.errors import make_error_json_response, register_error_handlers
from app.api.health import get_app_version
from app.api.router import router as api_v1_router
from app.core.config import get_settings
from app.core.constants import CORS_ALLOWED_ORIGINS, JSON_BODY_MAX_BYTES, REQUEST_ID_RE
from app.core.logging import request_id_var, setup_logging
from app.services.temp_store import TempStore

API_V1_PREFIX = "/api/v1"
WEB_DIST_DIR = Path(__file__).resolve().parents[2] / "web" / "dist"

BUILD_HINT_JSON = {
    "detail": "前端构建产物 web/dist 尚未生成。本地开发请访问 http://127.0.0.1:5180（Vite 开发端口）；"
    "同源交付请先执行前端构建（pnpm --dir web build）后刷新。"
}


def _is_api_like_path(path: str) -> bool:
    norm = (path or "").replace("\\", "/").lower()
    return norm == "/api" or norm.startswith("/api/")


class SpaStaticFiles(StaticFiles):
    """同源托管 web/dist：assets 带哈希文件 immutable、index.html no-cache、非 /api 回退 index.html。"""

    def __init__(self, directory: Path | None = None) -> None:
        self._dist_root = Path(directory if directory is not None else WEB_DIST_DIR)
        super().__init__(directory=str(self._dist_root), check_dir=False, html=False)

    async def check_config(self) -> None:
        # 自建 lookup_path 与构建提示分支安全处理 web/dist 未构建情况，不使用父类强制目录存在检查
        return None

    async def get_response(self, path: str, scope: Scope) -> Response:
        if scope["method"] not in ("GET", "HEAD"):
            raise StarletteHTTPException(status_code=405, headers={"Allow": "GET, HEAD"})

        norm_path = (path or "").replace("\\", "/").lstrip("/")
        if ".." in norm_path.split("/"):
            norm_path = "__invalid_traversal__"

        try:
            full_path, stat_result = await asyncio.to_thread(self.lookup_path, norm_path)
        except (OSError, ValueError) as exc:
            if isinstance(exc, OSError) and exc.errno != errno.ENAMETOOLONG:
                raise
            full_path, stat_result = "", None

        if stat_result is not None and stat.S_ISREG(stat_result.st_mode):
            resp = self.file_response(full_path, stat_result, scope)
            if norm_path.startswith("assets/"):
                resp.headers["Cache-Control"] = "public, max-age=31536000, immutable"
            else:
                resp.headers["Cache-Control"] = "no-cache"
            return resp

        # 非文件（目录或未知前端路由）：存在 index.html 则 SPA 回退，否则返回 JSON 构建提示
        index_full, index_stat = await asyncio.to_thread(self.lookup_path, "index.html")
        if index_stat is not None and stat.S_ISREG(index_stat.st_mode):
            resp = self.file_response(index_full, index_stat, scope)
            resp.headers["Cache-Control"] = "no-cache"
            return resp

        return JSONResponse(
            dict(BUILD_HINT_JSON),
            status_code=200,
            headers={"Cache-Control": "no-cache", "Content-Type": "application/json"},
        )


class SpaMount(Mount):
    """根路径 SPA Mount：`/api`（含反斜杠变体）一律不参与匹配，交由 API 路由与 JSON 404 处理器。"""

    def matches(self, scope: Scope) -> tuple[Match, Scope]:
        if scope["type"] == "http" and _is_api_like_path(scope.get("path", "")):
            return Match.NONE, {}
        return super().matches(scope)


class SecurityAndLimitMiddleware:
    """纯 ASGI 中间件（最外层用户中间件）：X-Request-Id 上下文与安全头注入、25MB 非 multipart 请求体硬上限。"""

    def __init__(self, app: ASGIApp) -> None:
        self.app = app

    async def __call__(self, scope: Scope, receive: Receive, send: Send) -> None:
        if scope["type"] != "http":
            await self.app(scope, receive, send)
            return

        path = scope.get("path", "")
        is_api = _is_api_like_path(path)
        is_options = scope.get("method") == "OPTIONS"

        headers = Headers(scope=scope)
        incoming = (headers.get("x-request-id") or "").strip()
        rid = incoming if incoming and REQUEST_ID_RE.fullmatch(incoming) else uuid.uuid4().hex
        state_dict = scope.setdefault("state", {})
        state_dict["request_id"] = rid

        async def send_with_security_headers(message: Message) -> None:
            if message["type"] == "http.response.start":
                mh = MutableHeaders(scope=message)
                mh["X-Request-Id"] = rid
                mh["X-Content-Type-Options"] = "nosniff"
                mh["Referrer-Policy"] = "no-referrer"
                if not is_api:
                    mh["X-Frame-Options"] = "SAMEORIGIN"
                if is_api and not is_options:
                    mh["Cache-Control"] = "no-store"
            await send(message)

        token = request_id_var.set(rid)
        try:
            content_type = (headers.get("content-type") or "").lower()
            is_multipart = content_type.startswith("multipart/form-data")
            cl_raw = headers.get("content-length")

            if cl_raw is not None:
                try:
                    cl_value = int(cl_raw.strip())
                except ValueError:
                    cl_value = -1
                if cl_value > JSON_BODY_MAX_BYTES:
                    req_obj = Request(scope, receive)
                    resp = make_error_json_response(
                        req_obj,
                        status_code=413,
                        code="PAYLOAD_TOO_LARGE",
                        message="请求内容大小超过 25MB 上限",
                        details={"limit": "jsonBodyBytes" if not is_multipart else "requestBytes"},
                    )
                    await resp(scope, receive, send_with_security_headers)
                    return

            if not is_multipart and scope.get("method") in ("POST", "PUT", "PATCH"):
                seen_bytes = 0

                async def limited_receive() -> Message:
                    nonlocal seen_bytes
                    msg = await receive()
                    if msg.get("type") == "http.request":
                        seen_bytes += len(msg.get("body", b""))
                        if seen_bytes > JSON_BODY_MAX_BYTES:
                            raise StarletteHTTPException(status_code=413)
                    return msg

                await self.app(scope, limited_receive, send_with_security_headers)
                return

            await self.app(scope, receive, send_with_security_headers)
        finally:
            request_id_var.reset(token)


@asynccontextmanager
async def lifespan(app: FastAPI) -> AsyncIterator[None]:
    settings = get_settings()
    log_dir = Path(settings.temp_dir) / "_logs"
    setup_logging(settings.log_level, log_dir)

    store = TempStore(settings)
    app.state.temp_store = store
    await store.startup_sweep()
    periodic_task = store.start_background_cleanup()

    try:
        yield
    finally:
        if periodic_task is not None and not periodic_task.done():
            periodic_task.cancel()
            with contextlib.suppress(asyncio.CancelledError):
                await periodic_task
        await store.close()


def create_app() -> FastAPI:
    app = FastAPI(
        title="Web2MD 轻量后端 API",
        version=get_app_version(),
        docs_url=None,
        redoc_url=None,
        lifespan=lifespan,
    )

    register_error_handlers(app)

    # API 路由必须先于根路径 SPA 挂载注册
    app.include_router(api_v1_router, prefix=API_V1_PREFIX)
    app.router.routes.append(SpaMount(path="/", app=SpaStaticFiles(WEB_DIST_DIR), name="spa"))

    # 精确 CORS（严禁 *，无凭证）；先加 CORS 再加最外层安全中间件，确保预检与错误响应同样带请求 ID 与安全头
    app.add_middleware(
        CORSMiddleware,
        allow_origins=list(CORS_ALLOWED_ORIGINS),
        allow_credentials=False,
        allow_methods=["GET", "POST", "OPTIONS"],
        allow_headers=["Content-Type", "Accept", "X-Request-Id"],
        expose_headers=["X-Request-Id"],
        max_age=600,
    )
    app.add_middleware(SecurityAndLimitMiddleware)

    app.state.temp_store = None
    return app


app = create_app()

__all__ = ["app", "create_app", "API_V1_PREFIX", "SpaStaticFiles", "WEB_DIST_DIR"]
