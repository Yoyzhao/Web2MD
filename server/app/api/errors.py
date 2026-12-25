from __future__ import annotations

import logging
import uuid
from collections.abc import Awaitable, Callable
from typing import Any

from fastapi import FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse
from starlette.exceptions import HTTPException as StarletteHTTPException

from app.core.constants import REQUEST_ID_RE
from app.core.logging import get_request_id, request_id_var
from app.domain.errors import DomainError, build_error_payload

logger = logging.getLogger(__name__)


def resolve_request_id(request: Request | None = None) -> str:
    """解析当前请求 ID：优先 request.state.request_id（跨中间件边界保留），其次 ContextVar，最后生成 32 hex。"""
    if request is not None:
        state_val = getattr(request.state, "request_id", None)
        if isinstance(state_val, str) and state_val.strip():
            return state_val.strip()

    cur = get_request_id()
    if cur and cur.strip():
        return cur.strip()

    if request is not None:
        hdr = request.headers.get("x-request-id", "").strip()
        if hdr and REQUEST_ID_RE.match(hdr):
            return hdr

    return uuid.uuid4().hex


def make_error_json_response(
    request: Request | None,
    *,
    status_code: int,
    code: str,
    message: str,
    details: dict[str, Any] | None,
) -> JSONResponse:
    rid = resolve_request_id(request)
    request_id_var.set(rid)
    body = build_error_payload(code=code, message=message, details=details or {}, request_id=rid)
    return JSONResponse(
        status_code=status_code,
        content=body,
        headers={
            "X-Request-Id": rid,
            "Cache-Control": "no-store",
            "X-Content-Type-Options": "nosniff",
            "Referrer-Policy": "no-referrer",
        },
    )


def _issues_from_validation_error(exc: RequestValidationError) -> list[dict[str, str]]:
    issues: list[dict[str, str]] = []
    for err in exc.errors()[:20]:
        raw_loc = tuple(err.get("loc", ()))
        loc_parts = [str(p) for p in raw_loc if str(p) != "body"]
        path_str = ".".join(loc_parts) if loc_parts else "body"
        msg = str(err.get("msg", "字段格式不合法"))
        issues.append({"path": path_str[:200], "message": msg[:300]})
    return issues


async def handle_domain_error(request: Request, exc: DomainError) -> JSONResponse:
    # 严格使用 exc.http_status，绝不按 code 查全局字典覆盖（支持 INVALID_PARAMS 400/422 场景并存）
    return make_error_json_response(
        request,
        status_code=exc.http_status,
        code=exc.code,
        message=exc.message,
        details=exc.details,
    )


async def handle_validation_error(request: Request, exc: RequestValidationError) -> JSONResponse:
    # 仅对 API-4 的 items 列表长度边界按契约映射为专用 400 码（其余结构/类型/枚举错仍为 422 INVALID_PARAMS）
    for err in exc.errors():
        loc = tuple(err.get("loc", ()))
        err_type = str(err.get("type", ""))
        inp = err.get("input")
        if loc and loc[-1] == "items" and isinstance(inp, list):
            if err_type == "too_short" and len(inp) == 0:
                return make_error_json_response(
                    request,
                    status_code=400,
                    code="BATCH_EMPTY",
                    message="没有需要下载的图片",
                    details={},
                )
            if err_type == "too_long" and len(inp) > 200:
                return make_error_json_response(
                    request,
                    status_code=400,
                    code="BATCH_ITEMS_EXCEEDED",
                    message="图片数量超过单次 200 张上限，请重试或分批处理",
                    details={"limit": "batchItems"},
                )
    return make_error_json_response(
        request,
        status_code=422,
        code="INVALID_PARAMS",
        message="请求参数不符合接口契约要求",
        details={"issues": _issues_from_validation_error(exc)},
    )


async def handle_http_exception(request: Request, exc: StarletteHTTPException) -> JSONResponse:
    status = int(exc.status_code)
    if status == 404:
        return make_error_json_response(
            request,
            status_code=404,
            code="NOT_FOUND",
            message="接口路径不存在，请确认前后端版本一致",
            details={},
        )
    if status == 413:
        return make_error_json_response(
            request,
            status_code=413,
            code="PAYLOAD_TOO_LARGE",
            message="请求内容大小超过上限",
            details={"limit": "requestBytes"},
        )
    code = "INVALID_PARAMS" if 400 <= status < 500 else "INTERNAL_ERROR"
    msg = str(exc.detail) if status < 500 and exc.detail else "请求处理失败"
    return make_error_json_response(
        request,
        status_code=status,
        code=code,
        message=msg[:300],
        details={},
    )


async def handle_unexpected_exception(request: Request, exc: Exception) -> JSONResponse:
    # 服务端记录异常类名与堆栈到内部日志（JSON 日志器仅输出固定脱敏字段），客户端不返回任何堆栈
    logger.error("未捕获服务端异常：%s", type(exc).__name__)
    return make_error_json_response(
        request,
        status_code=500,
        code="INTERNAL_ERROR",
        message="后端处理出现异常，请稍后重试",
        details={},
    )


def _add_handler(
    app: FastAPI,
    exc_cls: type[Exception],
    handler: Callable[[Request, Any], Awaitable[JSONResponse]],
) -> None:
    # Starlette 类型签名声明参数为 Exception，实际运行时按注册异常类型精确传入；通过 Any 参数桥接避免 type: ignore
    app.add_exception_handler(exc_cls, handler)


def register_error_handlers(app: FastAPI) -> None:
    _add_handler(app, DomainError, handle_domain_error)
    _add_handler(app, RequestValidationError, handle_validation_error)
    _add_handler(app, StarletteHTTPException, handle_http_exception)
    _add_handler(app, Exception, handle_unexpected_exception)


__all__ = ["register_error_handlers", "resolve_request_id", "make_error_json_response"]
