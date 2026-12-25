from __future__ import annotations

from typing import Any


class DomainError(Exception):
    """领域业务异常（纯 Python 不依赖 FastAPI/httpx）。

    显式携带 `http_status`：全项目禁止用全局 `code -> http_status` 单值字典覆盖该属性，
    例如 `INVALID_PARAMS` 在空文件场景为 400、普通字段校验场景为 422。
    """

    def __init__(
        self,
        code: str,
        http_status: int,
        message: str,
        details: dict[str, Any] | None = None,
    ) -> None:
        super().__init__(message)
        self.code = code
        self.http_status = int(http_status)
        self.message = message
        self.details: dict[str, Any] = dict(details) if details else {}


def build_error_payload(code: str, message: str, details: dict[str, Any] | None, request_id: str) -> dict[str, Any]:
    """构造线上统一错误体：{error:{code,message,details,requestId}}，四键非空、details 恒为对象。"""
    rid = request_id.strip() if isinstance(request_id, str) and request_id.strip() else "unknown-request"
    return {
        "error": {
            "code": str(code),
            "message": str(message) if message else "请求失败",
            "details": dict(details) if details is not None else {},
            "requestId": rid,
        }
    }


__all__ = ["DomainError", "build_error_payload"]
