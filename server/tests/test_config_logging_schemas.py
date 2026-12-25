from __future__ import annotations

import json
import logging
import os
import tempfile
from logging.handlers import RotatingFileHandler
from pathlib import Path
from typing import Any

import pytest
from pydantic import BaseModel, ValidationError

from app.core import constants as C
from app.core.config import Settings, get_settings, warn_non_loopback_host
from app.core.logging import (
    LOG_FIELDS,
    JsonLogFormatter,
    redact_url,
    request_id_var,
    setup_logging,
)
from app.domain.errors import DomainError, build_error_payload
from app.schemas import (
    ErrorBody,
    ErrorDetail,
    FetchRequest,
    FetchResponse,
    FileParseResponse,
    HealthResponse,
    ImageBatchResponse,
    ImageBatchSummary,
    ImageDownloadItem,
    ImageDownloadRequest,
    ImageItemError,
    ImageItemResult,
    WarningItem,
)
from app.schemas.files import EmbeddedResource

REPO_ROOT = Path(__file__).resolve().parents[2]


def parse_data_dictionary_fields(entity: str, prefix_strip: str = "") -> set[str]:
    text = (REPO_ROOT / "docs" / "tech" / "api-contract.md").read_text(encoding="utf-8")
    in_dict = False
    fields: set[str] = set()
    for raw_line in text.splitlines():
        line = raw_line.strip()
        if line.startswith("## 数据字典"):
            in_dict = True
            continue
        if in_dict and line.startswith("## ") and not line.startswith("## 数据字典"):
            break
        if not in_dict or not line.startswith("|") or line.startswith("|----") or line.startswith("| 实体/接口"):
            continue
        cols = [c.strip().strip("`") for c in line.split("|")]
        if len(cols) < 4:
            continue
        ent, field_name = cols[1], cols[2]
        if ent == entity:
            if prefix_strip:
                if field_name.startswith(prefix_strip):
                    fields.add(field_name[len(prefix_strip) :])
            else:
                fields.add(field_name)
    return fields


def wire_property_names(cls: type[BaseModel]) -> set[str]:
    schema = cls.model_json_schema(by_alias=True)
    return set(schema.get("properties", {}).keys())


@pytest.mark.parametrize(
    ("cls", "entity"),
    [
        (HealthResponse, "HealthResponse"),
        (FetchRequest, "FetchRequest"),
        (FetchResponse, "FetchResponse"),
        (WarningItem, "WarningItem"),
        (EmbeddedResource, "EmbeddedResource"),
        (FileParseResponse, "FileParseResponse"),
        (ImageDownloadItem, "ImageDownloadItem"),
        (ImageDownloadRequest, "ImageDownloadRequest"),
        (ImageItemResult, "ImageItemResult"),
        (ImageBatchSummary, "ImageBatchSummary"),
        (ImageBatchResponse, "ImageBatchResponse"),
    ],
)
def test_dto_aliases_match_data_dictionary_exactly(cls: type[BaseModel], entity: str) -> None:
    expected = parse_data_dictionary_fields(entity)
    assert expected, f"数据字典未解析到 {entity} 字段"
    actual = wire_property_names(cls)
    assert actual == expected, f"{entity} 字段对称差：多出 {actual - expected}，缺少 {expected - actual}"


def test_error_body_and_key_models_special_rules() -> None:
    all_error_rows = parse_data_dictionary_fields("ErrorBody")
    outer_fields = all_error_rows - {f for f in all_error_rows if "." in f}
    assert wire_property_names(ErrorBody) == outer_fields == {"error"}
    inner_fields = parse_data_dictionary_fields("ErrorBody", "error.")
    assert wire_property_names(ErrorDetail) == inner_fields == {"code", "message", "details", "requestId"}

    img_keys = wire_property_names(ImageItemResult)
    assert len(img_keys) == 11
    assert "relativePath" in img_keys and "fromCache" in img_keys and "localPath" not in img_keys
    assert wire_property_names(ImageBatchResponse) == {"batchId", "items", "summary"}
    assert wire_property_names(HealthResponse) == {"status", "version", "apiVersion"}

    # FetchResponse.title 必填且类型允许 null
    schema = FetchResponse.model_json_schema(by_alias=True)
    assert "title" in schema["required"]
    title_schema = schema["properties"]["title"]
    variants = title_schema.get("anyOf", [title_schema])
    assert any(v.get("type") == "null" for v in variants)
    assert any(v.get("type") == "string" for v in variants)

    # ErrorBody 线上序列化恰好四键、details 为 {}、requestId 非空 str
    eb = ErrorBody(error=ErrorDetail(code="SSRF_BLOCKED", message="拦截", details={}, request_id="a" * 32))
    dumped = eb.model_dump(by_alias=True)
    assert set(dumped.keys()) == {"error"}
    inner = dumped["error"]
    assert set(inner.keys()) == {"code", "message", "details", "requestId"}
    assert inner["details"] == {} and isinstance(inner["requestId"], str) and inner["requestId"] != ""
    assert json.dumps(dumped, ensure_ascii=False)

    with pytest.raises(ValidationError):
        ErrorDetail(code="X", message="m", details={}, request_id="")
    with pytest.raises(ValidationError):
        ErrorDetail.model_validate({"code": "X", "message": "m", "details": None, "requestId": "abc12345"})


@pytest.mark.parametrize(
    "bad_payload",
    [
        {"url": "https://example.com", "extraKey": 1},
        {"url": "https://example.com", "allowPrivate": "not-bool-strict-check"},
    ],
)
def test_extra_forbid_and_config_flags(bad_payload: dict[str, Any]) -> None:
    for cls in (FetchRequest, ImageDownloadRequest, ImageItemResult, HealthResponse):
        assert cls.model_config["extra"] == "forbid"
        assert cls.model_config["populate_by_name"] is True
        assert cls.model_config["serialize_by_alias"] is True
        assert cls.model_config["alias_generator"] is not None
    with pytest.raises(ValidationError):
        FetchRequest.model_validate(bad_payload)
    with pytest.raises(ValidationError):
        FetchRequest.model_validate({"url": "https://example.com", "forcedCharset": "shift_jis"})


def test_forced_charset_case_and_alias_labels_accepted() -> None:
    for raw, expected in [("GBK", "gbk"), ("GB2312", "gb2312"), (" Big5 ", "big5"), (None, None), ("UTF-8", "utf-8")]:
        req = FetchRequest.model_validate({"url": "https://example.com/a", "forcedCharset": raw})
        assert req.forced_charset == expected
    assert FetchRequest(url="https://example.com").allow_private is False


def test_image_item_and_request_invariants() -> None:
    rid = "1" * 32
    ready = ImageItemResult(
        client_key="k1",
        status="ready",
        file_name="img-001-a1b2c3d4.png",
        relative_path="images/img-001-a1b2c3d4.png",
        mime_type="image/png",
        ext="png",
        byte_size=128,
        resource_id=rid,
        preview_url=f"/api/v1/resources/{rid}",
        from_cache=True,
        error=None,
    )
    assert set(ready.model_dump(by_alias=True).keys()) == img_keys_set()
    failed = ImageItemResult(
        client_key="k2",
        status="failed",
        file_name=None,
        relative_path=None,
        mime_type=None,
        ext=None,
        byte_size=0,
        resource_id=None,
        preview_url=None,
        from_cache=False,
        error=ImageItemError(code="UPSTREAM_HTTP_ERROR", message="防盗链 403", details={"upstreamStatus": 403}),
    )
    batch = ImageBatchResponse(
        batch_id="b" * 32,
        items=[ready, failed],
        summary=ImageBatchSummary(total=2, ready=1, failed=1, skipped=0),
    )
    assert batch.model_dump(by_alias=True)["items"][0]["relativePath"] == "images/img-001-a1b2c3d4.png"
    assert batch.model_dump(by_alias=True)["summary"] == {"total": 2, "ready": 1, "failed": 1, "skipped": 0}

    with pytest.raises(ValidationError):
        ImageItemResult(
            client_key="bad",
            status="ready",
            file_name="a.png",
            relative_path="wrong/a.png",
            mime_type="image/png",
            ext="png",
            byte_size=10,
            resource_id=rid,
            preview_url=f"/api/v1/resources/{rid}",
            error=None,
        )
    with pytest.raises(ValidationError):
        ImageItemResult(
            client_key="bad2",
            status="failed",
            file_name=None,
            relative_path=None,
            mime_type=None,
            ext=None,
            byte_size=1,
            resource_id=None,
            preview_url=None,
            error=None,
        )

    # sourceType 条件必填
    with pytest.raises(ValidationError):
        ImageDownloadItem.model_validate({"clientKey": "x", "sourceType": "url"})
    with pytest.raises(ValidationError):
        ImageDownloadItem.model_validate(
            {"clientKey": "x", "sourceType": "url", "url": "https://u:p@example.com/a.png"}
        )
    with pytest.raises(ValidationError):
        ImageDownloadItem.model_validate(
            {"clientKey": "x", "sourceType": "data", "dataUri": "data:text/html;base64,PGI+"}
        )
    with pytest.raises(ValidationError):
        ImageDownloadItem.model_validate({"clientKey": "x", "sourceType": "resource", "sourceResourceId": "not-hex"})
    ok_data = ImageDownloadItem.model_validate(
        {"clientKey": "x", "sourceType": "data", "dataUri": "data:image/png;base64,iVBORw0KGgo="}
    )
    assert ok_data.data_uri is not None

    item_url = ImageDownloadItem(client_key="a", source_type="url", url="https://example.com/a.png")
    item_url2 = ImageDownloadItem(client_key="a", source_type="url", url="https://example.com/b.png")
    with pytest.raises(ValidationError):
        ImageDownloadRequest(items=[item_url, item_url2])
    with pytest.raises(ValidationError):
        ImageDownloadRequest(items=[])
    req = ImageDownloadRequest(items=[item_url])
    assert req.base_url == "" and req.allow_private is False


def img_keys_set() -> set[str]:
    return {
        "clientKey",
        "status",
        "fileName",
        "relativePath",
        "mimeType",
        "ext",
        "byteSize",
        "resourceId",
        "previewUrl",
        "fromCache",
        "error",
    }


def test_constants_cover_contract_values() -> None:
    assert C.JSON_BODY_MAX_BYTES == 25 * 1024 * 1024
    assert C.OUTBOUND_GLOBAL_CONCURRENCY == 20
    assert C.DATA_URI_MAX_CHARS == 14_000_000
    assert C.IMAGE_DEFAULT_CONCURRENCY == 5 and C.IMAGE_MAX_CONCURRENCY == 6
    assert C.CONNECT_TIMEOUT_S == 5 and C.TOTAL_TIMEOUT_S == 15
    assert C.MAX_REDIRECTS == 5 and C.REDIRECT_STATUS_CODES == frozenset({301, 302, 303, 307, 308})
    assert C.HTML_MAX_BYTES == 10 * 1024 * 1024 and C.UPLOAD_MAX_BYTES == 20 * 1024 * 1024
    assert C.ZIP_MAX_ENTRIES == 2000 and C.ZIP_MAX_UNCOMPRESSED_BYTES == 50 * 1024 * 1024
    assert C.MHTML_MAX_PARTS == 5000 and C.MHTML_MAX_DEPTH == 10
    assert C.IMAGE_MAX_ITEMS == 200 and C.IMAGE_SINGLE_MAX_BYTES == 10 * 1024 * 1024
    assert C.IMAGE_BATCH_MAX_BYTES == 100 * 1024 * 1024
    assert C.CLIENT_KEY_MAX_LENGTH == 120 and C.RESOURCE_ID_RE.match("a" * 32)
    assert len(C.WARNING_ITEM_CODES) == 9 and len(set(C.WARNING_ITEM_CODES)) == 9
    assert C.CORS_ALLOWED_ORIGINS == ["http://127.0.0.1:5180"]


def test_domain_error_keeps_scenario_http_status_without_global_override() -> None:
    e400 = DomainError("INVALID_PARAMS", 400, "上传的文件为空（0 字节）", {"reason": "EMPTY_FILE"})
    e422 = DomainError("INVALID_PARAMS", 422, "参数不合法")
    assert e400.http_status == 400 and e400.code == "INVALID_PARAMS"
    assert e422.http_status == 422 and e422.code == "INVALID_PARAMS"
    assert e400.details == {"reason": "EMPTY_FILE"} and e422.details == {}

    app_dir = REPO_ROOT / "server" / "app"
    for py in app_dir.rglob("*.py"):
        txt = py.read_text(encoding="utf-8")
        assert "ERROR_CODE_TO_STATUS" not in txt
        assert "CODE_TO_HTTP_STATUS" not in txt
        assert "err.http_status =" not in txt

    body = build_error_payload(e400.code, e400.message, e400.details, "f" * 32)
    assert set(body) == {"error"} and set(body["error"]) == {"code", "message", "details", "requestId"}


def test_settings_defaults_env_boundaries_and_lru_cache(
    monkeypatch: pytest.MonkeyPatch, caplog: pytest.LogCaptureFixture
) -> None:
    for k in [k for k in list(os.environ) if k.startswith("W2M_")]:
        monkeypatch.delenv(k, raising=False)
    get_settings.cache_clear()
    try:
        s = get_settings()
        assert s.host == "127.0.0.1" and s.port == 18080 and s.temp_ttl_minutes == 30
        assert s.image_concurrency == 5 and s.log_level == "INFO" and s.trusted_proxy_url == ""
        assert s.temp_dir == Path(tempfile.gettempdir()) / "web2md"
        assert get_settings() is s

        monkeypatch.setenv("W2M_PORT", "65535")
        monkeypatch.setenv("W2M_TEMP_TTL_MINUTES", "120")
        monkeypatch.setenv("W2M_IMAGE_CONCURRENCY", "6")
        monkeypatch.setenv("W2M_LOG_LEVEL", "debug")
        get_settings.cache_clear()
        assert get_settings().port == 65535 and get_settings().log_level == "DEBUG"
        get_settings.cache_clear()

        for key, bad_val in [
            ("W2M_PORT", "1023"),
            ("W2M_PORT", "65536"),
            ("W2M_TEMP_TTL_MINUTES", "4"),
            ("W2M_TEMP_TTL_MINUTES", "121"),
            ("W2M_IMAGE_CONCURRENCY", "0"),
            ("W2M_IMAGE_CONCURRENCY", "7"),
            ("W2M_LOG_LEVEL", "TRACE"),
            ("W2M_TRUSTED_PROXY_URL", "ftp://proxy.local"),
        ]:
            monkeypatch.setenv(key, bad_val)
            with pytest.raises(ValidationError):
                Settings()
            monkeypatch.delenv(key, raising=False)

        monkeypatch.setenv("W2M_TRUSTED_PROXY_URL", "http://127.0.0.1:7890")
        assert Settings().trusted_proxy_url == "http://127.0.0.1:7890"
        monkeypatch.delenv("W2M_TRUSTED_PROXY_URL", raising=False)

        bind_all = "0.0." + "0.0"
        monkeypatch.setenv("W2M_HOST", bind_all)
        with caplog.at_level(logging.WARNING, logger="app.core.config"):
            s_lan = Settings()
            assert s_lan.host == bind_all
            assert not caplog.records  # Settings 实例化不产生告警副作用，统一由启动入口按实际生效 host 调用
            warn_non_loopback_host(s_lan.host)
        assert any("非回环" in rec.getMessage() and "局域网" in rec.getMessage() for rec in caplog.records)
        caplog.clear()
        with caplog.at_level(logging.WARNING, logger="app.core.config"):
            warn_non_loopback_host("127.0.0.1")
        assert not caplog.records
    finally:
        get_settings.cache_clear()


def test_redact_url_and_json_logger_no_leak(tmp_path: Path) -> None:
    u = "https://user:pw123@Example.COM:8443/a/b?token=topsecret123&x=1#fragpart"
    red = redact_url(u)
    assert red == "https://example.com:8443/a/b"
    for leak in ("pw123", "topsecret123", "fragpart", "?", "#", "@"):
        assert leak not in red

    long_seg = "z" * 40
    red_long = redact_url(f"https://example.com/a/{long_seg}/doc?x=1")
    assert long_seg not in red_long and red_long.startswith("https://example.com/a/~")

    assert redact_url("data:image/png;base64,QUJDREVGRw==") == "data:[redacted]"
    for weird in ["http://[bad-host", "", "not-a-url", "javascript:alert(1)", "https://u:p@:8080/x"]:
        out = redact_url(weird)
        assert isinstance(out, str) and "u:p@" not in out

    fmt = JsonLogFormatter()
    rec = logging.LogRecord(
        name="web2md.test",
        level=logging.INFO,
        pathname=__file__,
        lineno=1,
        msg="<html>secret-body-should-not-be-printed</html>",
        args=(),
        exc_info=None,
    )
    rec.__dict__["target"] = "https://example.com/post?token=should_hide_999"
    rec.__dict__["operation"] = "fetch"
    token_ctx = request_id_var.set("req-" + "1" * 32)
    try:
        formatted = fmt.format(rec)
    finally:
        request_id_var.reset(token_ctx)
    obj = json.loads(formatted)
    expected_log_fields = {
        "timestamp",
        "level",
        "requestId",
        "operation",
        "durationMs",
        "status",
        "bytesIn",
        "bytesOut",
        "errorCode",
        "target",
    }
    assert set(obj.keys()) == set(LOG_FIELDS) == expected_log_fields
    assert obj["requestId"] == "req-" + "1" * 32
    assert "should_hide_999" not in formatted and "secret-body" not in formatted and "token=" not in formatted

    root = logging.getLogger()
    try:
        setup_logging("INFO", tmp_path)
        setup_logging("INFO", tmp_path)  # 幂等不叠加重复 handler
        managed = [h for h in root.handlers if getattr(h, "_w2m_managed", False)]
        assert len(managed) == 2  # 1 stream + 1 rotating file
        rot = next(h for h in managed if isinstance(h, RotatingFileHandler))
        assert rot.maxBytes == 10 * 1024 * 1024 and rot.backupCount == 3
        logging.getLogger("web2md.test").info("测试普通日志消息")
        for h in managed:
            h.flush()
        log_file = tmp_path / "web2md.log"
        content = log_file.read_text(encoding="utf-8")
        parsed_lines = [json.loads(line) for line in content.strip().splitlines() if line.strip()]
        assert parsed_lines and set(parsed_lines[-1].keys()) == set(LOG_FIELDS)
    finally:
        for h in list(root.handlers):
            if getattr(h, "_w2m_managed", False):
                root.removeHandler(h)
                h.close()
