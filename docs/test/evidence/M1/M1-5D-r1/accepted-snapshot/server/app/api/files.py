from __future__ import annotations

from fastapi import APIRouter, Depends, File, Form, Request, UploadFile

from app.api.deps import get_temp_store
from app.core.config import Settings, get_settings
from app.domain.errors import DomainError
from app.schemas.files import FileParseResponse
from app.services.file_parse_service import parse_uploaded_file
from app.services.temp_store import TempStore

router = APIRouter(tags=["files"])


@router.post("/files/parse", response_model=FileParseResponse, response_model_by_alias=True)
async def parse_file_endpoint(
    request: Request,
    file: UploadFile = File(...),
    forced_charset: str | None = Form(default=None, alias="forcedCharset"),
    settings: Settings = Depends(get_settings),
    store: TempStore = Depends(get_temp_store),
) -> FileParseResponse:
    form = await request.form()
    extra_keys: list[str] = []
    for key in form.keys():
        if key not in ("file", "forcedCharset") and key not in extra_keys:
            extra_keys.append(key)
    if extra_keys:
        raise DomainError(
            "INVALID_PARAMS",
            422,
            "multipart 表单包含未知多余字段",
            {"issues": [{"path": k[:100], "message": "未知表单字段"} for k in extra_keys[:10]]},
        )
    if len(form.getlist("forcedCharset")) > 1:
        raise DomainError(
            "INVALID_PARAMS",
            422,
            "forcedCharset 表单字段重复",
            {"issues": [{"path": "forcedCharset", "message": "forcedCharset 只能出现一次"}]},
        )
    if len(form.getlist("file")) > 1:
        raise DomainError(
            "INVALID_PARAMS",
            422,
            "每次请求只能上传一个文件",
            {"issues": [{"path": "file", "message": "仅支持单文件上传"}]},
        )
    try:
        return await parse_uploaded_file(file, file.filename or "", forced_charset, store, settings)
    finally:
        await file.close()


__all__ = ["router"]
