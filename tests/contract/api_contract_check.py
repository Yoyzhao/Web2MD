"""全 5 接口真实 HTTP 契约回归脚本（api-contract.md v1.2 第 2/3/5/6 节与数据字典）。

特点：
- 仅使用 Python 标准库（http.client），不依赖第三方包，可重复执行；
- 对运行中后端（默认 http://127.0.0.1:18080，可加 --base-url http://127.0.0.1:5180 同时验证 Vite 代理）发起成功与代表性错误请求；
- 字段集合不匹配时立即打印 missing/extra 字段差集、写出已执行断言的 JSON 报告并以退出码 1 中止；
- 断言状态码（含 0 字节上传 400、参数错 422 区分）、camelCase 精确键集合、跨字段不变量、ErrorBody 四键非空、
  API-5 no-store/nosniff/If-None-Match 不返回 304、安全响应头、CORS 精确白名单与静态托管缓存头。

用法：python tests/contract/api_contract_check.py [--base-url http://127.0.0.1:18080 ...]
"""

from __future__ import annotations

import argparse
import http.client
import io
import json
import os
import re
import subprocess
import sys
import time
import uuid
import zipfile
from pathlib import Path
from urllib.parse import urlsplit

ROOT = Path(__file__).resolve().parents[2]
EVID = Path(os.environ["S6_EVIDENCE_DIR"]).resolve() if os.environ.get("S6_EVIDENCE_DIR") else ROOT / "docs" / "test" / "evidence" / "M1" / "M1-6-r1"
REPORT_PATH = EVID / "api-contract-regression-report.json"

HEX32_RE = re.compile(r"^[0-9a-f]{32}$")
RID_RE = re.compile(r"^[A-Za-z0-9-]{8,64}$")

WARNING_CODES = {
    "REDIRECTED",
    "NON_UTF8_CONVERTED",
    "CHARSET_FORCED",
    "META_CHARSET_MISMATCH",
    "LIKELY_SPA_SHELL",
    "NO_BASE_URL",
    "ZIP_MAIN_HTML_FALLBACK",
    "LOCAL_RELATIVE_RESOURCE_UNMAPPED",
    "MHTML_RESOURCE_UNMAPPED",
}

SAFE_IMAGE_MIMES = {
    "image/png",
    "image/jpeg",
    "image/gif",
    "image/webp",
    "image/avif",
    "image/bmp",
    "image/x-icon",
    "image/svg+xml",
    "text/css",
    "font/woff2",
    "font/woff",
    "font/ttf",
    "application/octet-stream",
}

HEALTH_KEYS = {"status", "version", "apiVersion"}
FETCH_RESP_KEYS = {"html", "baseUrl", "finalUrl", "title", "charset", "sourceType", "warnings"}
FILE_PARSE_KEYS = {"sourceType", "html", "baseUrl", "title", "charset", "warnings", "resourceSetId", "resources"}
EMBEDDED_KEYS = {"resourceId", "kind", "refs", "resolvedUrl", "previewUrl", "mimeType", "byteSize"}
BATCH_KEYS = {"batchId", "items", "summary"}
ITEM_KEYS = {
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
SUMMARY_KEYS = {"total", "ready", "failed", "skipped"}
ERROR_KEYS = {"code", "message", "details", "requestId"}


class ContractFail(Exception):
    def __init__(self, message: str, detail: object = None):
        super().__init__(message)
        self.detail = detail


def assert_exact_keys(obj: dict, expected: set[str], label: str) -> None:
    if not isinstance(obj, dict):
        raise ContractFail(f"{label}: 期望 JSON object，实际 {type(obj).__name__}", obj)
    actual = set(obj.keys())
    missing = sorted(expected - actual)
    extra = sorted(actual - expected)
    if missing or extra:
        raise ContractFail(
            f"{label}: 字段集合不匹配 missing={missing} extra={extra}",
            {"missing": missing, "extra": extra, "actualKeys": sorted(actual), "expectedKeys": sorted(expected)},
        )


class HttpResult:
    def __init__(self, status: int, headers: dict[str, str], body: bytes, elapsed_ms: float):
        self.status = status
        self.headers = {k.lower(): v for k, v in headers.items()}
        self.body = body
        self.elapsed_ms = elapsed_ms

    def json(self) -> dict:
        try:
            return json.loads(self.body.decode("utf-8"))
        except Exception as exc:
            raise ContractFail(f"响应非合法 UTF-8 JSON (status={self.status}): {self.body[:200]!r}") from exc


def http_request(
    base_url: str,
    method: str,
    path: str,
    *,
    json_body: object | None = None,
    raw_body: bytes | None = None,
    content_type: str | None = None,
    headers: dict[str, str] | None = None,
    timeout: float = 40.0,
) -> HttpResult:
    u = urlsplit(base_url)
    conn = http.client.HTTPConnection(u.hostname, u.port, timeout=timeout)
    hdrs = dict(headers or {})
    body: bytes | None = raw_body
    if json_body is not None:
        body = json.dumps(json_body, ensure_ascii=False).encode("utf-8")
        hdrs["Content-Type"] = "application/json"
    elif content_type:
        hdrs["Content-Type"] = content_type
    hdrs.setdefault("Accept", "application/json")
    t0 = time.monotonic()
    try:
        conn.request(method, path, body=body, headers=hdrs)
        resp = conn.getresponse()
        raw = resp.read()
        elapsed = (time.monotonic() - t0) * 1000
        return HttpResult(resp.status, dict(resp.getheaders()), raw, elapsed)
    finally:
        conn.close()


def multipart_body(fields: dict[str, str], file_field: str | None, filename: str, file_bytes: bytes) -> tuple[bytes, str]:
    boundary = "----W2MContractBoundary" + uuid.uuid4().hex[:16]
    out = io.BytesIO()
    for k, v in fields.items():
        out.write(f"--{boundary}\r\nContent-Disposition: form-data; name=\"{k}\"\r\n\r\n{v}\r\n".encode("utf-8"))
    if file_field is not None:
        out.write(
            f"--{boundary}\r\nContent-Disposition: form-data; name=\"{file_field}\"; filename=\"{filename}\"\r\nContent-Type: application/octet-stream\r\n\r\n".encode("utf-8")
        )
        out.write(file_bytes)
        out.write(b"\r\n")
    out.write(f"--{boundary}--\r\n".encode("utf-8"))
    return out.getvalue(), f"multipart/form-data; boundary={boundary}"


def assert_common_json_headers(r: HttpResult, label: str) -> None:
    if r.headers.get("cache-control") != "no-store":
        raise ContractFail(f"{label}: Cache-Control 必须为 no-store，实际 {r.headers.get('cache-control')}")
    if r.headers.get("x-content-type-options") != "nosniff":
        raise ContractFail(f"{label}: 缺少 X-Content-Type-Options: nosniff")
    if r.headers.get("referrer-policy") != "no-referrer":
        raise ContractFail(f"{label}: 缺少 Referrer-Policy: no-referrer")
    rid = r.headers.get("x-request-id", "")
    if not RID_RE.match(rid):
        raise ContractFail(f"{label}: X-Request-Id 响应头不合法: {rid!r}")
    ct = r.headers.get("content-type", "")
    if "application/json" not in ct:
        raise ContractFail(f"{label}: Content-Type 非 application/json: {ct}")


def assert_error_body(r: HttpResult, expected_status: int, expected_code: str, label: str) -> dict:
    if r.status != expected_status:
        raise ContractFail(f"{label}: HTTP 状态码期望 {expected_status}，实际 {r.status}，body={r.body[:300]!r}")
    assert_common_json_headers(r, label)
    body = r.json()
    assert_exact_keys(body, {"error"}, f"{label} 外层")
    err = body["error"]
    assert_exact_keys(err, ERROR_KEYS, f"{label} error")
    if not isinstance(err["code"], str) or not err["code"] or err["code"] != expected_code:
        raise ContractFail(f"{label}: error.code 期望 {expected_code}，实际 {err['code']}")
    if not isinstance(err["message"], str) or not err["message"].strip():
        raise ContractFail(f"{label}: error.message 为空")
    if err["details"] is None or not isinstance(err["details"], dict):
        raise ContractFail(f"{label}: error.details 必须为对象且非 null")
    if not isinstance(err["requestId"], str) or not err["requestId"] or err["requestId"] != r.headers["x-request-id"]:
        raise ContractFail(f"{label}: error.requestId 非空且须等于 X-Request-Id 响应头", {"body": err, "header": r.headers.get("x-request-id")})
    raw_lower = r.body.decode("utf-8", errors="ignore").lower()
    if "traceback" in raw_lower or "e:\\desktop" in raw_lower or "site-packages" in raw_lower:
        raise ContractFail(f"{label}: 错误响应泄露堆栈或服务器内部绝对路径")
    return err


def assert_warning_list(warnings: object, label: str) -> None:
    if not isinstance(warnings, list):
        raise ContractFail(f"{label}: warnings 非数组")
    for i, w in enumerate(warnings):
        assert_exact_keys(w, {"code", "message", "details"}, f"{label}[{i}]")
        if w["code"] not in WARNING_CODES:
            raise ContractFail(f"{label}[{i}]: 未登记的 WarningItem.code: {w['code']}")
        if not isinstance(w["message"], str) or not w["message"]:
            raise ContractFail(f"{label}[{i}]: message 非空")
        if w["details"] is None or not isinstance(w["details"], dict):
            raise ContractFail(f"{label}[{i}]: details 须为对象")


def assert_batch_item_invariants(resp: dict, req_items: list[dict], label: str) -> None:
    assert_exact_keys(resp, BATCH_KEYS, f"{label} ImageBatchResponse")
    if not HEX32_RE.match(resp["batchId"]):
        raise ContractFail(f"{label}: batchId 非 32 hex")
    items = resp["items"]
    if not isinstance(items, list) or len(items) != len(req_items):
        raise ContractFail(f"{label}: items 长度与请求不一致")
    for i, (it, req_it) in enumerate(zip(items, req_items)):
        assert_exact_keys(it, ITEM_KEYS, f"{label}.items[{i}] ImageItemResult 11 键")
        if it["clientKey"] != req_it["clientKey"]:
            raise ContractFail(f"{label}: 第 {i} 项 clientKey 错配", {"expected": req_it["clientKey"], "actual": it["clientKey"]})
        if not isinstance(it["fromCache"], bool):
            raise ContractFail(f"{label}.items[{i}]: fromCache 必须为 boolean")
        if it["status"] == "ready":
            for k in ("fileName", "relativePath", "mimeType", "ext", "resourceId", "previewUrl"):
                if not isinstance(it[k], str) or not it[k]:
                    raise ContractFail(f"{label}.items[{i}] ready 时 {k} 非空")
            if "/" in it["fileName"] or "\\" in it["fileName"]:
                raise ContractFail(f"{label}.items[{i}]: fileName 含目录分隔符")
            if it["relativePath"] != "images/" + it["fileName"]:
                raise ContractFail(f"{label}.items[{i}]: relativePath 必须等于 images/<fileName>")
            if not HEX32_RE.match(it["resourceId"]) or it["previewUrl"] != f"/api/v1/resources/{it['resourceId']}":
                raise ContractFail(f"{label}.items[{i}]: resourceId/previewUrl 推导不一致")
            if not isinstance(it["byteSize"], int) or not (1 <= it["byteSize"] <= 10485760):
                raise ContractFail(f"{label}.items[{i}]: ready byteSize 范围错误")
            if it["error"] is not None:
                raise ContractFail(f"{label}.items[{i}]: ready 时 error 必须为 null")
        elif it["status"] == "failed":
            for k in ("fileName", "relativePath", "mimeType", "ext", "resourceId", "previewUrl"):
                if it[k] is not None:
                    raise ContractFail(f"{label}.items[{i}] failed 时 {k} 必须为 null")
            if it["byteSize"] != 0:
                raise ContractFail(f"{label}.items[{i}] failed 时 byteSize 必须为 0")
            assert_exact_keys(it["error"], {"code", "message", "details"}, f"{label}.items[{i}].error")
            if it["error"]["details"] is None or not isinstance(it["error"]["details"], dict):
                raise ContractFail(f"{label}.items[{i}].error.details 必须非 null object")
        else:
            raise ContractFail(f"{label}.items[{i}] status 非法: {it['status']}")

    s = resp["summary"]
    assert_exact_keys(s, SUMMARY_KEYS, f"{label} summary 4 键")
    for k in SUMMARY_KEYS:
        if not isinstance(s[k], int):
            raise ContractFail(f"{label}.summary.{k} 必须为整数")
    ready_cnt = sum(1 for x in items if x["status"] == "ready")
    failed_cnt = len(items) - ready_cnt
    if s["total"] != len(items) or s["ready"] != ready_cnt or s["failed"] != failed_cnt or s["ready"] + s["failed"] != s["total"]:
        raise ContractFail(f"{label}: summary 计数恒等式不成立", s)
    if s["skipped"] < 0 or s["skipped"] > s["failed"]:
        raise ContractFail(f"{label}: summary.skipped 范围错误")


class FixtureProc:
    def __init__(self) -> None:
        self.state_file = ROOT / "tests" / ".artifacts" / f"contract-fx-{os.getpid()}.json"
        self.proc: subprocess.Popen | None = None
        self.base = ""

    def start(self) -> str:
        self.state_file.parent.mkdir(parents=True, exist_ok=True)
        if self.state_file.exists():
            self.state_file.unlink()
        script = ROOT / "tests" / "e2e" / "localFixtureServer.py"
        self.proc = subprocess.Popen(
            [sys.executable, str(script), "--state-file", str(self.state_file)],
            cwd=str(ROOT),
            stdout=subprocess.DEVNULL,
            stderr=subprocess.DEVNULL,
        )
        for _ in range(50):
            if self.state_file.exists():
                st = json.loads(self.state_file.read_text("utf-8"))
                self.base = st["baseUrl"]
                try:
                    r = http_request(self.base, "GET", "/__health", timeout=2)
                    if r.status == 200:
                        return self.base
                except Exception:
                    pass
            time.sleep(0.2)
        raise RuntimeError("契约测试 fixture server 启动失败")

    def close(self) -> None:
        if self.proc is not None and self.proc.poll() is None:
            self.proc.kill()
        try:
            self.state_file.unlink()
        except OSError:
            pass


def run_suite_for_base(base_url: str, fx_base: str) -> list[dict]:
    results: list[dict] = []

    def run_case(name: str, fn) -> None:
        t0 = time.monotonic()
        detail = fn()
        results.append({"baseUrl": base_url, "name": name, "pass": True, "elapsedMs": round(time.monotonic() - t0, 1), "detail": detail})

    # API-1 健康
    def c_health():
        r = http_request(base_url, "GET", "/api/v1/health")
        assert_common_json_headers(r, "API-1 health")
        assert r.status == 200, r.status
        j = r.json()
        assert_exact_keys(j, HEALTH_KEYS, "HealthResponse 3 键")
        if j["status"] != "ok" or j["apiVersion"] != "v1" or not isinstance(j["version"], str) or not j["version"]:
            raise ContractFail("HealthResponse 值不符合契约", j)
        return {"version": j["version"], "apiVersion": j["apiVersion"]}

    run_case("API-1 GET /health 200 三键 status=ok/apiVersion=v1 与安全头", c_health)

    # API-2 成功与警告枚举
    def c_fetch_ok():
        r = http_request(base_url, "POST", "/api/v1/fetch", json_body={"url": f"{fx_base}/redir-to-article", "allowPrivate": True, "forcedCharset": None})
        assert_common_json_headers(r, "API-2 ok")
        assert r.status == 200, r.status
        j = r.json()
        assert_exact_keys(j, FETCH_RESP_KEYS, "FetchResponse 7 键")
        if j["baseUrl"] != j["finalUrl"] or j["sourceType"] != "url" or not j["html"] or not j["charset"]:
            raise ContractFail("FetchResponse 不变量失败", {k: j[k] for k in ("baseUrl", "finalUrl", "sourceType", "charset")})
        if j["title"] is not None and (not isinstance(j["title"], str) or not j["title"].strip()):
            raise ContractFail("FetchResponse.title 非 null 时必须为非空字符串")
        assert_warning_list(j["warnings"], "FetchResponse.warnings")
        if not any(w["code"] == "REDIRECTED" for w in j["warnings"]):
            raise ContractFail("重定向落地响应缺少 REDIRECTED 警告")
        return {"finalUrl": j["finalUrl"], "charset": j["charset"], "warnings": [w["code"] for w in j["warnings"]]}

    run_case("API-2 成功响应 7 键与 REDIRECTED WarningItem 枚举/details", c_fetch_ok)

    def c_fetch_forced_gbk():
        r = http_request(base_url, "POST", "/api/v1/fetch", json_body={"url": f"{fx_base}/gbk-undeclared", "allowPrivate": True, "forcedCharset": "gbk"})
        assert r.status == 200, r.status
        j = r.json()
        assert_exact_keys(j, FETCH_RESP_KEYS, "FetchResponse 7 键")
        if j["charset"] != "gb18030" or "GBK编码中文测试文章" not in j["html"]:
            raise ContractFail("forcedCharset=gbk 未按 gb18030 解码并如实返回 gb18030", j["charset"])
        assert_warning_list(j["warnings"], "warnings")
        return {"charset": j["charset"]}

    run_case("API-2 forcedCharset=gbk 超集解码如实返回 gb18030", c_fetch_forced_gbk)

    # API-2 错误边界
    api2_errors = [
        ("file 协议 UNSUPPORTED_PROTOCOL 400", {"url": "file:///C:/test.html", "allowPrivate": True}, 400, "UNSUPPORTED_PROTOCOL"),
        ("userinfo URL 拒绝 INVALID_URL 400", {"url": "http://user:pass@127.0.0.1:1/x", "allowPrivate": False}, 400, "INVALID_URL"),
        ("内网未授权 SSRF_BLOCKED 403", {"url": f"{fx_base}/article", "allowPrivate": False}, 403, "SSRF_BLOCKED"),
        ("链路本地 SSRF_BLOCKED 恒拒", {"url": "http://169.254.169.254/latest/meta-data", "allowPrivate": True}, 403, "SSRF_BLOCKED"),
        ("重定向内网/恒拒 REDIRECT_SSRF_BLOCKED 403", {"url": f"{fx_base}/redir-linklocal", "allowPrivate": True}, 403, "REDIRECT_SSRF_BLOCKED"),
        ("重定向超 5 跳 REDIRECT_LIMIT_EXCEEDED 502", {"url": f"{fx_base}/redir/1", "allowPrivate": True}, 502, "REDIRECT_LIMIT_EXCEEDED"),
        ("上游 HTTP 403 UPSTREAM_HTTP_ERROR 502", {"url": f"{fx_base}/forbidden", "allowPrivate": True}, 502, "UPSTREAM_HTTP_ERROR"),
        ("非 HTML PDF NON_HTML_RESPONSE 502", {"url": f"{fx_base}/pdf", "allowPrivate": True}, 502, "NON_HTML_RESPONSE"),
        ("forcedCharset=utf-8 解码 GBK 失败 ENCODING_DECODE_FAILED 422", {"url": f"{fx_base}/gbk-undeclared", "allowPrivate": True, "forcedCharset": "utf-8"}, 422, "ENCODING_DECODE_FAILED"),
        ("缺 url 字段 INVALID_PARAMS 422", {"allowPrivate": False}, 422, "INVALID_PARAMS"),
        ("未知拼错键 allowprivate INVALID_PARAMS 422", {"url": f"{fx_base}/article", "allowprivate": True}, 422, "INVALID_PARAMS"),
        ("forcedCharset 非法枚举 INVALID_PARAMS 422", {"url": f"{fx_base}/article", "forcedCharset": "gb999"}, 422, "INVALID_PARAMS"),
    ]

    def make_api2_err(item):
        label, body, st, code = item

        def _run():
            r = http_request(base_url, "POST", "/api/v1/fetch", json_body=body)
            err = assert_error_body(r, st, code, label)
            if st == 422 and code == "INVALID_PARAMS":
                issues = err["details"].get("issues")
                if not isinstance(issues, list) or not issues:
                    raise ContractFail(f"{label}: 422 INVALID_PARAMS 须含 details.issues 数组")
                for iss in issues:
                    assert_exact_keys(iss, {"path", "message"}, f"{label} issues 项")
                    if not iss["path"] or iss["path"].startswith("body"):
                        raise ContractFail(f"{label}: issues.path 应剔除 body 前缀: {iss['path']}")
            if code == "UPSTREAM_HTTP_ERROR" and err["details"].get("upstreamStatus") != 403:
                raise ContractFail(f"{label}: details.upstreamStatus 应为 403")
            if code == "NON_HTML_RESPONSE":
                ct = err["details"].get("contentType") or err["details"].get("limit")
                if ct != "application/pdf":
                    raise ContractFail(f"{label}: NON_HTML_RESPONSE contentType 应为 application/pdf，实际 {ct}")
            return {"code": err["code"], "detailsKeys": sorted(err["details"].keys())}

        return _run

    for item in api2_errors:
        run_case(f"API-2 错误 {item[0]}", make_api2_err(item))

    def c_unknown_api():
        r = http_request(base_url, "GET", "/api/v1/typo-path")
        assert_error_body(r, 404, "NOT_FOUND", "未知 /api 路径")
        return {"status": 404}

    run_case("API 未知路径 404 JSON NOT_FOUND（不回退 HTML）", c_unknown_api)

    def c_fetch_timeout():
        r = http_request(base_url, "POST", "/api/v1/fetch", json_body={"url": f"{fx_base}/slow-timeout", "allowPrivate": True}, timeout=25)
        err = assert_error_body(r, 504, "UPSTREAM_TIMEOUT", "15s 服务端超时")
        if err["details"].get("phase") not in ("total", "connect", "read"):
            raise ContractFail("UPSTREAM_TIMEOUT details.phase 非法", err["details"])
        return {"elapsedMs": round(r.elapsed_ms, 1), "phase": err["details"].get("phase")}

    run_case("API-2 慢流超时 504 UPSTREAM_TIMEOUT（15s 服务端超时，四键齐全）", c_fetch_timeout)

    # API-3 文件导入
    def c_file_html():
        raw, ct = multipart_body({}, "file", "sample.html", b'<!DOCTYPE html><html><head><meta charset="utf-8"><title>T3</title></head><body><p>hello</p></body></html>')
        r = http_request(base_url, "POST", "/api/v1/files/parse", raw_body=raw, content_type=ct)
        assert_common_json_headers(r, "API-3 html")
        assert r.status == 200, r.status
        j = r.json()
        assert_exact_keys(j, FILE_PARSE_KEYS, "FileParseResponse 8 键")
        if j["sourceType"] != "html" or not HEX32_RE.match(j["resourceSetId"]) or not isinstance(j["baseUrl"], str):
            raise ContractFail("FileParseResponse 字段值非法", j["sourceType"])
        assert_warning_list(j["warnings"], "API-3 warnings")
        return {"resourceSetId": j["resourceSetId"]}

    run_case("API-3 .html multipart 上传 200 精确 8 键", c_file_html)

    def make_file_bytes_case(label: str, fname: str, content: bytes, st: int, code: str, fields: dict[str, str] | None = None):
        def _run():
            raw, ct = multipart_body(fields or {}, "file", fname, content)
            r = http_request(base_url, "POST", "/api/v1/files/parse", raw_body=raw, content_type=ct)
            err = assert_error_body(r, st, code, label)
            if code == "INVALID_PARAMS" and st == 400 and (err["details"].get("reason") != "EMPTY_FILE" or err["details"].get("byteSize") != 0):
                raise ContractFail(f"{label}: EMPTY_FILE details 结构错误", err["details"])
            return {"code": err["code"]}

        run_case(f"API-3 {label}", _run)

    make_file_bytes_case("0 字节空文件 400 INVALID_PARAMS（reason=EMPTY_FILE/byteSize=0）", "empty.html", b"", 400, "INVALID_PARAMS")
    make_file_bytes_case("forcedCharset 非法 422 INVALID_PARAMS（与空文件 400 区分）", "ok.html", b"<html><body>x</body></html>", 422, "INVALID_PARAMS", {"forcedCharset": "latin-99"})
    make_file_bytes_case(".pdf 上传 415 UNSUPPORTED_FILE_TYPE", "x.pdf", b"%PDF-1.4\n...", 415, "UNSUPPORTED_FILE_TYPE")
    make_file_bytes_case("伪装 .zip（PDF 魔数）415", "fake.zip", b"%PDF-1.4\n...", 415, "UNSUPPORTED_FILE_TYPE")
    make_file_bytes_case("损坏 ZIP ZIP_CORRUPT 400", "bad.zip", b"PK\x03\x04corrupted-not-a-zip", 400, "ZIP_CORRUPT")

    def c_zip_slip():
        buf = io.BytesIO()
        with zipfile.ZipFile(buf, "w") as zf:
            zf.writestr("../escape.html", "evil")
        raw, ct = multipart_body({}, "file", "slip.zip", buf.getvalue())
        r = http_request(base_url, "POST", "/api/v1/files/parse", raw_body=raw, content_type=ct)
        assert_error_body(r, 400, "ZIP_SLIP_DETECTED", "Zip Slip")
        return {"code": "ZIP_SLIP_DETECTED"}

    run_case("API-3 Zip Slip 路径逃逸拒绝 400 ZIP_SLIP_DETECTED", c_zip_slip)

    def c_zip_no_html():
        buf = io.BytesIO()
        with zipfile.ZipFile(buf, "w") as zf:
            zf.writestr("readme.txt", "no html inside")
        raw, ct = multipart_body({}, "file", "nohtml.zip", buf.getvalue())
        r = http_request(base_url, "POST", "/api/v1/files/parse", raw_body=raw, content_type=ct)
        assert_error_body(r, 400, "ZIP_NO_HTML", "ZIP 无 HTML")
        return {"code": "ZIP_NO_HTML"}

    run_case("API-3 ZIP 无 HTML 400 ZIP_NO_HTML", c_zip_no_html)

    def c_file_zip_resources():
        buf = io.BytesIO()
        png = bytes.fromhex("89504e470d0a1a0a0000000d4948445200000008000000080802000000") + b"0" * 30
        # 使用 fixture 生成的合法 PNG：直接抓 fixture /img/pic1.png 得到真实 PNG 字节
        rimg = http_request(fx_base, "GET", "/img/pic1.png")
        png = rimg.body
        with zipfile.ZipFile(buf, "w") as zf:
            zf.writestr("index.html", b'<html><body><img src="./index_files/a.png"></body></html>')
            zf.writestr("index_files/a.png", png)
        raw, ct = multipart_body({}, "file", "p.zip", buf.getvalue())
        r = http_request(base_url, "POST", "/api/v1/files/parse", raw_body=raw, content_type=ct)
        assert r.status == 200, r.status
        j = r.json()
        assert_exact_keys(j, FILE_PARSE_KEYS, "FileParseResponse 8 键")
        if j["sourceType"] != "zip" or not j["resources"]:
            raise ContractFail("ZIP 未返回 resources")
        seen = set()
        img_preview = None
        for res in j["resources"]:
            assert_exact_keys(res, EMBEDDED_KEYS, "EmbeddedResource 7 键")
            if res["resourceId"] in seen:
                raise ContractFail("resourceId 重复")
            seen.add(res["resourceId"])
            if res["kind"] == "image":
                img_preview = res["previewUrl"]
                return {"imagePreviewUrl": img_preview, "resourceId": res["resourceId"], "byteSize": res["byteSize"]}
        raise ContractFail("ZIP resources 无 kind=image 项")

    zip_ctx: dict = {}
    run_case("API-3 ZIP 内嵌资源 EmbeddedResource 精确 7 键与唯一性", c_file_zip_resources)
    # 记录最近一个 image previewUrl 供 API-4 resource 与 API-5 使用
    # 重新解析一次获得独立可用的资源 ID（上面 run_case detail 已含）
    last_zip_detail = results[-1]["detail"]
    resource_id_for_test = last_zip_detail["resourceId"]
    img_preview_for_test = last_zip_detail["imagePreviewUrl"]
    void_ctx = zip_ctx
    void_ctx

    # API-4 图片下载
    def c_img_batch_mixed():
        req_items = [
            {"clientKey": "c-url", "sourceType": "url", "url": f"{fx_base}/img/0?wx_fmt=jpeg"},
            {"clientKey": "c-hot", "sourceType": "url", "url": f"{fx_base}/img/hotlink"},
            {"clientKey": "c-res", "sourceType": "resource", "sourceResourceId": resource_id_for_test},
            {"clientKey": "c-fail-html", "sourceType": "url", "url": f"{fx_base}/img/fake.png"},
        ]
        r = http_request(
            base_url,
            "POST",
            "/api/v1/images/download",
            json_body={"items": req_items, "baseUrl": f"{fx_base}/rich-page", "allowPrivate": True},
        )
        assert_common_json_headers(r, "API-4 mixed")
        assert r.status == 200, r.status
        j = r.json()
        assert_batch_item_invariants(j, req_items, "API-4")
        by_key = {it["clientKey"]: it for it in j["items"]}
        if by_key["c-url"]["status"] != "ready" or by_key["c-url"]["ext"] != "jpg" or by_key["c-url"]["relativePath"] is None:
            raise ContractFail("无后缀 wx_fmt=jpeg 未落盘为 .jpg", by_key["c-url"])
        if by_key["c-hot"]["status"] != "ready":
            raise ContractFail("防盗链首次 403 带 Referer 重试未成功", by_key["c-hot"])
        if by_key["c-res"]["status"] != "ready":
            raise ContractFail("resource 来源未成功落盘", by_key["c-res"])
        if by_key["c-fail-html"]["status"] != "failed" or by_key["c-fail-html"]["error"]["code"] != "NON_IMAGE_CONTENT":
            raise ContractFail("HTML 假图未按 NON_IMAGE_CONTENT 失败", by_key["c-fail-html"])
        return {
            "summary": j["summary"],
            "jpgExt": by_key["c-url"]["ext"],
            "codes": {k: (v["error"]["code"] if v["error"] else "ready") for k, v in by_key.items()},
        }

    run_case("API-4 混合批次 200（部分成功部分失败）：wx_fmt jpg/防盗链重试/resource/HTML假图与 11 键不变量", c_img_batch_mixed)

    def c_img_ssrf_false():
        req_items = [
            {"clientKey": "s-local", "sourceType": "url", "url": f"{fx_base}/img/pic1.png"},
            {"clientKey": "s-lan", "sourceType": "url", "url": "http://192.168.1.10/b.png"},
        ]
        r = http_request(base_url, "POST", "/api/v1/images/download", json_body={"items": req_items, "baseUrl": "", "allowPrivate": False})
        assert r.status == 200, r.status
        j = r.json()
        assert_batch_item_invariants(j, req_items, "API-4 ssrf false")
        for it in j["items"]:
            if it["status"] != "failed" or it["error"]["code"] != "SSRF_BLOCKED":
                raise ContractFail("allowPrivate=false 下环回/私网图片未按 SSRF_BLOCKED 单项失败", it)
        if j["summary"]["ready"] != 0 or j["summary"]["failed"] != 2:
            raise ContractFail("全失败批次 summary 计数错误", j["summary"])
        return j["summary"]

    run_case("API-4 allowPrivate=false 环回与私网图片单项 SSRF_BLOCKED（整批仍 200）", c_img_ssrf_false)

    def c_img_private_retry():
        req_items = [
            {"clientKey": "p1", "sourceType": "url", "url": "http://192.168.1.10/b.png"},
        ]
        r = http_request(base_url, "POST", "/api/v1/images/download", json_body={"items": req_items, "baseUrl": "", "allowPrivate": True})
        assert r.status == 200, r.status
        j = r.json()
        assert_batch_item_invariants(j, req_items, "API-4 private")
        # allowPrivate=true 放行私网后 192.168.1.10 真实连接失败应记 UPSTREAM_CONNECT_FAILED 或超时（证明 SSRF 已放行而非 SSRF_BLOCKED）
        code = j["items"][0]["error"]["code"] if j["items"][0]["error"] else ""
        if code == "SSRF_BLOCKED":
            raise ContractFail("allowPrivate=true 对私网地址仍报 SSRF_BLOCKED，未放行私网")
        return {"errorCode": code}

    run_case("API-4 allowPrivate=true 对私网地址放行 SSRF 校验（非 SSRF_BLOCKED）", c_img_private_retry)

    api4_errors = [
        ("空 items BATCH_EMPTY 400", {"items": []}, 400, "BATCH_EMPTY"),
        ("items 超 200 BATCH_ITEMS_EXCEEDED 400", {"items": [{"clientKey": f"k{i}", "sourceType": "url", "url": f"https://example.com/{i}.png"} for i in range(201)]}, 400, "BATCH_ITEMS_EXCEEDED"),
        ("clientKey 重复 INVALID_PARAMS 422", {"items": [{"clientKey": "dup", "sourceType": "url", "url": "https://example.com/1.png"}, {"clientKey": "dup", "sourceType": "url", "url": "https://example.com/2.png"}]}, 422, "INVALID_PARAMS"),
        ("sourceType=url 缺 url INVALID_PARAMS 422", {"items": [{"clientKey": "no-url", "sourceType": "url"}]}, 422, "INVALID_PARAMS"),
        ("未知键 extra forbid INVALID_PARAMS 422", {"items": [{"clientKey": "u1", "sourceType": "url", "url": "https://example.com/1.png"}], "allowprivate": False}, 422, "INVALID_PARAMS"),
        ("items 内 file:// URL 非 http(s) schema 拦截 INVALID_PARAMS 422", {"items": [{"clientKey": "f1", "sourceType": "url", "url": "file:///C:/secret.png"}]}, 422, "INVALID_PARAMS"),
    ]

    def make_api4_err(item):
        label, body, st, code = item

        def _run():
            r = http_request(base_url, "POST", "/api/v1/images/download", json_body=body)
            err = assert_error_body(r, st, code, label)
            return {"code": err["code"], "status": r.status}

        return _run

    for item in api4_errors:
        run_case(f"API-4 整批拒绝 {item[0]}", make_api4_err(item))

    # API-5 资源读取
    def c_api5_ok():
        r = http_request(base_url, "GET", img_preview_for_test, headers={"If-None-Match": '"test-etag"'})
        if r.status != 200:
            raise ContractFail(f"API-5 带 If-None-Match 仍须返回 200，实际 {r.status}")
        if not r.body or len(r.body) != int(r.headers.get("content-length", "0")):
            raise ContractFail("API-5 字节非空且长度等于 Content-Length", {"len": len(r.body), "cl": r.headers.get("content-length")})
        ct = (r.headers.get("content-type") or "").split(";")[0].strip().lower()
        if ct not in SAFE_IMAGE_MIMES:
            raise ContractFail(f"API-5 Content-Type 非安全白名单: {ct}")
        if r.headers.get("cache-control") != "no-store" or r.headers.get("x-content-type-options") != "nosniff":
            raise ContractFail("API-5 缺少 no-store 或 nosniff")
        cd = r.headers.get("content-disposition", "")
        if not cd.startswith('inline; filename="'):
            raise ContractFail(f"API-5 Content-Disposition 非 inline ASCII: {cd}")
        fname = cd.split('filename="', 1)[1].rstrip('"')
        if not re.match(r"^[A-Za-z0-9._-]+$", fname) or fname.startswith("."):
            raise ContractFail(f"API-5 文件名非安全 ASCII: {fname}")
        r2 = http_request(base_url, "GET", img_preview_for_test)
        if r2.status != 200 or r2.body != r.body:
            raise ContractFail("API-5 两次读取字节应完全一致（纯读幂等）")
        return {"bytes": len(r.body), "mime": ct}

    run_case("API-5 200 实读字节/安全 MIME/no-store/nosniff/inline 文件名与无 304", c_api5_ok)

    def make_api5_err(label, rid, st, code):
        def _run():
            r = http_request(base_url, "GET", f"/api/v1/resources/{rid}")
            assert_error_body(r, st, code, label)
            return {"status": r.status, "code": code}

        run_case(f"API-5 {label}", _run)

    make_api5_err("非法 resourceId 格式 400 INVALID_RESOURCE_ID JSON", "not-a-hex-id", 400, "INVALID_RESOURCE_ID")
    make_api5_err("不存在 resourceId 404 RESOURCE_NOT_FOUND JSON", "0" * 32, 404, "RESOURCE_NOT_FOUND")

    # CORS 与静态托管
    def c_cors():
        r_evil = http_request(base_url, "GET", "/api/v1/health", headers={"Origin": "https://evil.example.com"})
        if "access-control-allow-origin" in r_evil.headers:
            raise ContractFail(f"非白名单 Origin 不应返回 ACAO，实际 {r_evil.headers['access-control-allow-origin']}")
        r_ok = http_request(base_url, "GET", "/api/v1/health", headers={"Origin": "http://127.0.0.1:5180"})
        if r_ok.headers.get("access-control-allow-origin") != "http://127.0.0.1:5180":
            raise ContractFail(f"白名单 Origin 未精确回显: {r_ok.headers.get('access-control-allow-origin')}")
        if r_ok.headers.get("access-control-allow-credentials") == "true":
            raise ContractFail("CORS allow_credentials 不应为 true")
        pre = http_request(
            base_url,
            "OPTIONS",
            "/api/v1/fetch",
            headers={"Origin": "http://127.0.0.1:5180", "Access-Control-Request-Method": "POST", "Access-Control-Request-Headers": "Content-Type"},
        )
        acm = pre.headers.get("access-control-allow-methods", "")
        if "POST" not in acm or pre.headers.get("access-control-allow-origin") != "http://127.0.0.1:5180":
            raise ContractFail(f"CORS 预检失败: status={pre.status} ACM={acm}")
        return {"allowOrigin": r_ok.headers.get("access-control-allow-origin"), "preflightMethods": acm}

    run_case("CORS 非白名单不回 ACAO、白名单精确回显非 *、预检含 POST", c_cors)

    def c_static():
        r = http_request(base_url, "GET", "/")
        if r.status != 200 or "text/html" not in r.headers.get("content-type", ""):
            raise ContractFail(f"GET / 应返回 HTML 200，实际 {r.status}")
        if r.headers.get("cache-control") != "no-cache":
            raise ContractFail(f"index.html 应 no-cache，实际 {r.headers.get('cache-control')}")
        csp = r.headers.get("content-security-policy", "").lower()
        if "img-src" in csp:
            raise ContractFail("主页面不应设置 restrictive img-src HTTP CSP（契约 2.5 明确取舍）")
        m = re.search(rb'src="([^"]*assets/[^"]+\.js)"', r.body)
        if not m:
            raise ContractFail("index.html 未找到带哈希 /assets/*.js 入口")
        asset_path = m.group(1).decode("ascii")
        ra = http_request(base_url, "GET", asset_path)
        if ra.status != 200 or "immutable" not in ra.headers.get("cache-control", "") or "max-age=31536000" not in ra.headers.get("cache-control", ""):
            raise ContractFail(f"带哈希 assets 应为 immutable 缓存: {ra.status} {ra.headers.get('cache-control')}")
        rsp = http_request(base_url, "GET", "/nonexistent-spa-route-test")
        if rsp.status != 200 or b"<div id=\"root\">" not in rsp.body and b'id="root"' not in rsp.body:
            raise ContractFail("非 /api 未知路径应 SPA 回退 index.html")
        return {"asset": asset_path, "assetCache": ra.headers.get("cache-control"), "indexCache": r.headers.get("cache-control")}

    if "18080" in base_url:
        run_case("同源静态托管 index no-cache/assets immutable/SPA 回退/无 img-src CSP", c_static)

    return results


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--base-url", action="append", default=None, help="后端或代理 base URL，可多次指定")
    args = parser.parse_args()
    bases = args.base_url or ["http://127.0.0.1:18080", "http://127.0.0.1:5180"]

    fx = FixtureProc()
    report: dict = {
        "task": "T-042-contract",
        "startedAt": time.strftime("%Y-%m-%dT%H:%M:%S%z"),
        "bases": bases,
        "results": [],
        "passed": False,
        "failure": None,
    }
    EVID.mkdir(parents=True, exist_ok=True)

    fx_base = fx.start()
    report["fixtureBase"] = fx_base
    try:
        for b in bases:
            # 先确认目标 base 在线
            try:
                rh = http_request(b, "GET", "/api/v1/health", timeout=5)
                if rh.status != 200:
                    raise ContractFail(f"目标 base {b} 健康检查非 200: {rh.status}")
            except ContractFail as e:
                report["failure"] = {"baseUrl": b, "message": str(e), "detail": e.detail}
                REPORT_PATH.write_text(json.dumps(report, ensure_ascii=False, indent=2), encoding="utf-8")
                print(f"[FAIL] {e}")
                sys.exit(1)

            # 逐用例执行（run_suite_for_base 内部出错立即抛出，外层捕获记录并 exit 1）
            try:
                suite_res = run_suite_for_base(b, fx_base)
                report["results"].extend(suite_res)
                print(f"[OK] base {b}: {len(suite_res)} 项契约断言全部通过")
            except ContractFail as exc:
                report["failure"] = {"baseUrl": b, "message": str(exc), "detail": exc.detail, "completedCount": len(report["results"])}
                REPORT_PATH.write_text(json.dumps(report, ensure_ascii=False, indent=2), encoding="utf-8")
                print(f"[FAIL] base={b} {exc}")
                print("字段差集详情:", json.dumps(exc.detail, ensure_ascii=False)[:1500])
                print(f"报告已写入: {REPORT_PATH}，立即以 exit 1 退出")
                sys.exit(1)
    finally:
        fx.close()

    report["passed"] = True
    report["totalAssertions"] = len(report["results"])
    report["finishedAt"] = time.strftime("%Y-%m-%dT%H:%M:%S%z")
    REPORT_PATH.write_text(json.dumps(report, ensure_ascii=False, indent=2), encoding="utf-8")
    print(f"\n全部通过：{report['totalAssertions']} 项断言（exit 0），报告: {REPORT_PATH}")
    sys.exit(0)


if __name__ == "__main__":
    main()
