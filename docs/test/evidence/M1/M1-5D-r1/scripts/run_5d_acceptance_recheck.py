"""5D 验收前自动复核（用户指令「检查验收5D」）：L1 客观门控 + L2 真实端口与代理端到端 + 全局防回归 + PRD 核对。

复用用户已在 127.0.0.1:18080 运行的后端实例（PID 以实测为准），不停止、不重启该实例。
"""

from __future__ import annotations

import ast
import base64
import io
import json
import re
import shutil
import struct
import subprocess
import tempfile
import threading
import time
import zipfile
import zlib
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from typing import Any

import httpx

ROOT = Path(__file__).resolve().parents[6]
SERVER = ROOT / "server"
WEB = ROOT / "web"
EV = ROOT / "docs" / "test" / "evidence" / "M1" / "M1-5D-r1"
OUT_DIR = EV / "acceptance-recheck"
OUT_DIR.mkdir(parents=True, exist_ok=True)

API = "http://127.0.0.1:18080"
PROXY = "http://127.0.0.1:5180"
ERROR_KEYS = {"code", "message", "details", "requestId"}

ERROR_INNER_KEYS = {"code", "message", "details", "requestId"}

def parse_error_body(resp: "httpx.Response") -> dict[str, Any]:
    """按 api-contract.md 2.4 严格解析 {\"error\": {code, message, details, requestId}} 并返回内层对象（结构不合法时返回带 _invalid 的对象）。"""
    try:
        body = resp.json()
    except Exception:
        return {"_invalid": "not-json", "_rawPrefix": resp.text[:120]}
    outer_ok = isinstance(body, dict) and set(body.keys()) == {"error"}
    inner = body.get("error") if isinstance(body, dict) else None
    if not outer_ok or not isinstance(inner, dict):
        return {"_invalid": "outer-not-error-wrapper", "_keys": list(body.keys()) if isinstance(body, dict) else str(type(body))}
    rid_hdr = resp.headers.get("x-request-id", "")
    inner_ok = (
        set(inner.keys()) == ERROR_INNER_KEYS
        and isinstance(inner.get("code"), str) and bool(inner.get("code"))
        and isinstance(inner.get("message"), str) and bool(inner.get("message"))
        and "Traceback" not in inner.get("message", "") and "server\\app" not in inner.get("message", "")
        and isinstance(inner.get("details"), dict)
        and isinstance(inner.get("requestId"), str) and inner.get("requestId") == rid_hdr
    )
    if not inner_ok:
        return {**inner, "_invalid": "inner-contract-mismatch"}
    return inner

ITEM_KEYS = {
    "clientKey", "status", "fileName", "relativePath", "mimeType", "ext",
    "byteSize", "resourceId", "previewUrl", "fromCache", "error",
}
EMB_KEYS = {"resourceId", "kind", "refs", "resolvedUrl", "previewUrl", "mimeType", "byteSize"}

checks: list[dict[str, Any]] = []


def record(cid: str, dimension: str, layer: str, item: str, step: str, expected: str, ok: bool, actual: Any) -> None:
    checks.append({
        "id": cid, "dimension": dimension, "layer": layer, "item": item,
        "step": step, "expected": expected, "passed": bool(ok), "actual": actual,
    })
    print(f"[{'PASS' if ok else 'FAIL'}] {cid} {item} -> {json.dumps(actual, ensure_ascii=False)[:240]}")


def make_png(r: int, g: int, b: int) -> bytes:
    def chunk(t: bytes, d: bytes) -> bytes:
        return struct.pack(">I", len(d)) + t + d + struct.pack(">I", zlib.crc32(t + d) & 0xFFFFFFFF)
    ihdr = struct.pack(">IIBBBBB", 2, 2, 8, 2, 0, 0, 0)
    raw = b"".join(b"\x00" + bytes([r, g, b]) * 2 for _ in range(2))
    return b"\x89PNG\r\n\x1a\n" + chunk(b"IHDR", ihdr) + chunk(b"IDAT", zlib.compress(raw)) + chunk(b"IEND", b"")


PNG_A = make_png(255, 10, 20)
PNG_B = make_png(10, 200, 30)
PNG_C = make_png(30, 40, 220)
PNG_D = make_png(200, 120, 10)


def run_cmd(argv: list[str], cwd: Path, timeout: int = 300) -> dict[str, Any]:
    p = subprocess.run(argv, cwd=str(cwd), capture_output=True, text=True, encoding="utf-8", errors="replace", timeout=timeout)
    combined = (p.stdout or "") + (p.stderr or "")
    return {"exitCode": p.returncode, "tail": combined.strip().splitlines()[-5:] if combined.strip() else [], "output": combined}


def sha256_bytes(b: bytes) -> str:
    import hashlib
    return hashlib.sha256(b).hexdigest()


# ---------- 维度 1 准备：任务/STEP/快照一致性 ----------
def check_task_and_snapshot_dimensions() -> None:
    prog = (ROOT / "docs/plan/project-progress.md").read_text(encoding="utf-8")
    step = (ROOT / "docs/plan/tasks/M1/STEP-5D.md").read_text(encoding="utf-8")
    prog_lines = prog.splitlines()
    task_rows = [l for l in prog_lines if re.match(r"^\| T-\d{3} \|", l)]
    five_d = [l for l in task_rows if l.split("|")[3].strip() == "M1/5D"]
    not_done = [l.split("|")[1].strip() for l in five_d if l.split("|")[4].strip() != "已完成"]
    record("T1-1", "任务维度", "L1", "5D 12 个任务状态一致性", "核对 progress 总表 M1/5D 任务行", "12 个任务全部为 已完成",
           len(five_d) == 12 and not not_done, {"total": len(five_d), "notDone": not_done})

    # STEP 12 任务段验证行无「未验证」且证据链接目标在磁盘存在
    anchors = ["t-022", "t-023", "t-024", "t-025", "t-026", "t-033", "t-034", "t-035", "t-036", "t-037", "t-038", "t-039"]
    unfilled: list[str] = []
    missing_evidence: list[str] = []
    verified_rows = 0
    step_dir = (ROOT / "docs/plan/tasks/M1").resolve()
    for aid in anchors:
        a = step.find(f'<a id="{aid}"></a>')
        b_rel = step.find('\n<a id="', a + 10)
        b_sec = step.find("## 阶段完成结果", a)
        b = min(x for x in [b_rel, b_sec] if x > 0)
        sec = step[a:b]
        for line in sec.splitlines():
            if not line.startswith("|") or line.startswith("| 验收内容") or line.startswith("|---"):
                continue
            cols = line.split("|")
            if len(cols) < 9:
                continue
            verified_rows += 1
            if cols[6].strip().startswith("未验证"):
                unfilled.append(f"{aid}:{cols[1].strip()[:20]}")
            for m in re.finditer(r"\]\(([^)]+)\)", cols[7]):
                link = m.group(1).split("#", 1)[0]
                if link.startswith("http"):
                    continue
                target = (step_dir / link).resolve()
                if not target.exists():
                    missing_evidence.append(f"{aid}:{link}")
    record("T1-2", "任务维度", "L1", "STEP-5D 验证行证据可回溯", "核对 12 个任务验证表结果非「未验证」且本地证据链接文件存在",
           "0 未验证行，0 失效证据链接", not unfilled and not missing_evidence,
           {"verificationRowsChecked": verified_rows, "unfilled": unfilled, "missingEvidence": missing_evidence})

    # 提交快照 manifest 内部自洽与后端源码零漂移核对
    snap_dir = EV / "submission-snapshot"
    manifest = json.loads((snap_dir / "manifest.json").read_text(encoding="utf-8"))
    snap_bad = []
    live_drift = []
    for f in manifest["files"]:
        sb = (snap_dir / f["path"]).read_bytes()
        if sha256_bytes(sb) != f["sha256"]:
            snap_bad.append(f["path"])
        if f["path"].startswith("server/"):
            lb = (ROOT / f["path"]).read_bytes()
            if sha256_bytes(lb) != f["sha256"]:
                live_drift.append(f["path"])
    record("T1-3", "任务维度", "L1", "M1-5D-r1 不可变提交快照完整性及代码未漂移", "核对快照内文件哈希等于 manifest 且当前 server/ 文件与提交快照零漂移",
           "快照损坏 0、server/ 源码漂移 0", not snap_bad and not live_drift,
           {"snapshotFiles": len(manifest["files"]), "snapshotCorrupt": snap_bad, "serverDriftSinceSubmission": live_drift})

    # 阶段状态仍为待验收+待结论（本轮复核不改变 L3 状态）
    has_overview_pending = any(l.startswith("| 5D | 后端实现 | 待验收 | 待结论 |") for l in prog_lines)
    record("T1-4", "任务维度", "L1", "L3 验收状态未代签", "核对阶段概览 5D 状态", "保持 待验收 | 待结论",
           has_overview_pending, {"overviewIsPendingAndPending": has_overview_pending})


# ---------- 全局防回归与 L1 门控 ----------
def check_global_and_l1() -> None:
    frozen_files = ["docs/prd/prd.md", "docs/tech/api-contract.md", "server/pyproject.toml", "server/uv.lock", "web/package.json", "web/pnpm-lock.yaml"]
    git_diff = subprocess.run(["git", "diff", "--name-only", "--", *frozen_files, "docs/prototype"], cwd=str(ROOT), capture_output=True, text=True).stdout.strip()
    prd_sha = sha256_bytes((ROOT / "docs/prd/prd.md").read_bytes())
    record("G-1", "全局维度", "L1", "冻结基线与依赖锁文件零改动", "git diff 核对 PRD/契约/原型/pyproject/锁文件 + PRD SHA256",
           "零 git diff 且 PRD SHA256 匹配冻结值", git_diff == "" and prd_sha == "5d0668b3a0d640a84784837504ef084030889c73afe8d6b05cdfb20b0e0fc480",
           {"diff": git_diff, "prdSha256": prd_sha})

    py = str(SERVER / ".venv" / "Scripts" / "python.exe")
    r_ruff = run_cmd([py, "-m", "ruff", "check", "."], SERVER)
    (OUT_DIR / "ruff.log").write_text(r_ruff["output"], encoding="utf-8")
    record("L1-1", "全局维度", "L1", "后端 Ruff 静态检查", "在 server/ 运行 ruff check .", "exit 0", r_ruff["exitCode"] == 0, r_ruff["tail"])

    r_mypy = run_cmd([py, "-m", "mypy", "app"], SERVER)
    (OUT_DIR / "mypy.log").write_text(r_mypy["output"], encoding="utf-8")
    record("L1-2", "全局维度", "L1", "后端 mypy strict 类型检查", "在 server/ 运行 mypy app", "exit 0", r_mypy["exitCode"] == 0, r_mypy["tail"])

    r_pytest = run_cmd([py, "-m", "pytest", "-W", "error::DeprecationWarning", "-q"], SERVER, timeout=360)
    (OUT_DIR / "pytest.log").write_text(r_pytest["output"], encoding="utf-8")
    m_pass = re.search(r"(\d+) passed", r_pytest["output"])
    record("L1-3", "全局维度", "L1", "后端全量 pytest（弃用警告视为错误）", "运行 pytest -W error::DeprecationWarning -q", "exit 0 且 ≥192 passed（覆盖本轮全部新增与既有测试）",
           r_pytest["exitCode"] == 0 and bool(m_pass) and int(m_pass.group(1)) >= 192, r_pytest["tail"])

    # AST 结构边界复核
    violations = []
    mods = set()
    edges: dict[str, set[str]] = {}
    app_dir = SERVER / "app"
    for pyf in app_dir.rglob("*.py"):
        rel = pyf.relative_to(SERVER).as_posix()
        mod = rel[:-3].replace("/", ".")
        if mod.endswith(".__init__"):
            mod = mod[:-9]
        mods.add(mod)
        src = pyf.read_text(encoding="utf-8")
        for tok in ("ERROR_CODE_TO_STATUS", "CODE_TO_HTTP_STATUS", "err.http_status ="):
            if tok in src:
                violations.append(f"{rel}:forbidden-token:{tok}")
        tree = ast.parse(src)
        imps = set()
        for n in ast.walk(tree):
            names = [a.name for a in n.names] if isinstance(n, ast.Import) else ([n.module] if isinstance(n, ast.ImportFrom) and n.level == 0 and n.module else [])
            for nm in names:
                rp = nm.split(".")[0]
                if rel.startswith("app/domain/") and (rp in ("fastapi", "starlette", "httpx") or nm.startswith("app.services") or nm.startswith("app.api")):
                    violations.append(f"{rel}:{nm}")
                if rel.startswith("app/services/") and (rp in ("fastapi", "starlette") or nm.startswith("app.api")):
                    violations.append(f"{rel}:{nm}")
                if rel.startswith("app/schemas/") and (nm.startswith("app.services") or nm.startswith("app.domain") or nm.startswith("app.api")):
                    violations.append(f"{rel}:{nm}")
                if nm.startswith("app"):
                    imps.add(nm)
        edges[mod] = imps

    def resolve(imp: str) -> str | None:
        parts = imp.split(".")
        for k in range(len(parts), 1, -1):
            c = ".".join(parts[:k])
            if c in mods:
                return c
        return None

    state: dict[str, int] = {}
    stack: list[str] = []
    cycles: list[list[str]] = []

    def dfs(u: str) -> None:
        state[u] = 1
        stack.append(u)
        for imp in edges.get(u, ()):
            v = resolve(imp)
            if not v:
                continue
            if state.get(v) == 1:
                cycles.append(stack[stack.index(v):] + [v])
            elif state.get(v) != 2:
                dfs(v)
        stack.pop()
        state[u] = 2

    for m in sorted(mods):
        if state.get(m) is None:
            dfs(m)
    record("L1-4", "全局维度", "L1", "后端模块依赖方向与结构检查", "AST 核对 domain/services/schemas 边界、全局 code→status 字典与 import 环",
           "0 越界导入、0 全局映射字典、0 循环依赖", not violations and not cycles,
           {"violations": violations[:10], "cycles": cycles[:5], "modulesChecked": len(mods)})

    # 前端 5C 零改动与回归
    fe_diff = subprocess.run(["git", "diff", "--name-only", "--", "web/src"], cwd=str(ROOT), capture_output=True, text=True).stdout.strip()
    t_tsc = run_cmd(["node", "node_modules/typescript/bin/tsc", "--noEmit", "-p", "tsconfig.json"], WEB)
    t_eslint = run_cmd(["node", "node_modules/eslint/bin/eslint.js", "."], WEB)
    t_vitest = run_cmd(["node", "node_modules/vitest/vitest.mjs", "run"], WEB, timeout=300)
    (OUT_DIR / "fe-vitest.log").write_text(t_vitest["output"], encoding="utf-8")
    record("G-2", "全局维度", "L1", "已验收 5C 前端零改动与回归", "web/src git diff + tsc + eslint + vitest run",
           "web/src 零改动，tsc/eslint/vitest 全 exit 0", fe_diff == "" and t_tsc["exitCode"] == 0 and t_eslint["exitCode"] == 0 and t_vitest["exitCode"] == 0,
           {"webSrcDiff": fe_diff, "tscExit": t_tsc["exitCode"], "eslintExit": t_eslint["exitCode"], "vitestExit": t_vitest["exitCode"], "vitestTail": t_vitest["tail"]})


# ---------- 本地回环夹具服务器 ----------
class FixtureHandler(BaseHTTPRequestHandler):
    def log_message(self, fmt: str, *args: Any) -> None:
        pass

    def do_GET(self) -> None:
        from urllib.parse import urlparse
        u = urlparse(self.path)
        path = u.path
        if path == "/page":
            body = "<html><head><meta charset=\"utf-8\"><title>本地验收页面</title></head><body><article><p>真实后端中文正文验收成功</p><img src=\"/img/a.png\"></article></body></html>".encode("utf-8")
            self.send_response(200)
            self.send_header("Content-Type", "text/html; charset=utf-8")
            self.send_header("Content-Length", str(len(body)))
            self.end_headers()
            self.wfile.write(body)
        elif path == "/page-gbk":
            body = "<html><head><meta http-equiv=\"Content-Type\" content=\"text/html; charset=gbk\"></head><body>中文GBK编码验收内容</body></html>".encode("gbk")
            self.send_response(200)
            self.send_header("Content-Type", "text/html")
            self.send_header("Content-Length", str(len(body)))
            self.end_headers()
            self.wfile.write(body)
        elif path.startswith("/img/"):
            # 不同路径与延迟用于并发乱序与缓存测试
            if path == "/img/slow":
                time.sleep(0.40)
                payload, ctype = PNG_A, "image/png"
            elif path == "/img/fast":
                payload, ctype = PNG_B, "image/png"
            elif path == "/img/mid":
                time.sleep(0.15)
                payload, ctype = PNG_C, "image/png"
            elif path == "/img/svg-evil":
                payload = b"<svg xmlns=\"http://www.w3.org/2000/svg\"><script>alert(1)</script></svg>"
                ctype = "image/svg+xml"
            elif path == "/img/fake":
                payload = b"<html><body>not an image</body></html>"
                ctype = "image/png"
            else:
                payload = PNG_D if "d=" in self.path else PNG_A
                ctype = "image/png"
            self.send_response(200)
            self.send_header("Content-Type", ctype)
            self.send_header("Content-Length", str(len(payload)))
            self.end_headers()
            self.wfile.write(payload)
        else:
            self.send_response(404)
            self.end_headers()


def start_fixture() -> tuple[ThreadingHTTPServer, str]:
    srv = ThreadingHTTPServer(("127.0.0.1", 0), FixtureHandler)
    t = threading.Thread(target=srv.serve_forever, daemon=True)
    t.start()
    return srv, f"http://127.0.0.1:{srv.server_address[1]}"


# ---------- 维度 3 与 L2 真实接口验收 ----------
def check_l2_real_endpoints() -> None:
    srv, fx_base = start_fixture()
    started_pid_info = subprocess.run(
        ["powershell", "-NoProfile", "-Command", "(Get-NetTCPConnection -LocalPort 18080 -State Listen).OwningProcess"],
        capture_output=True, text=True,
    ).stdout.strip()

    try:
        with httpx.Client(timeout=30.0) as client:
            # API-1 健康检查 + 安全头 + CORS
            t0 = time.perf_counter()
            r = client.get(f"{API}/api/v1/health", headers={"Origin": "http://127.0.0.1:5180"})
            ms = round((time.perf_counter() - t0) * 1000, 2)
            j = r.json()
            hdrs = {k.lower(): v for k, v in r.headers.items()}
            record("L2-1", "用户要求维度", "L2", "API-1 健康检查与安全响应头/精确 CORS", "GET 18080 /api/v1/health 带 Origin 头",
                   "200、status/version/apiVersion 三字段、≤200ms、nosniff/no-referrer/no-store/X-Request-Id 与精确 ACAO",
                   r.status_code == 200 and set(j.keys()) == {"status", "version", "apiVersion"} and j["status"] == "ok"
                   and ms <= 200 and hdrs.get("x-content-type-options") == "nosniff" and hdrs.get("referrer-policy") == "no-referrer"
                   and "no-store" in hdrs.get("cache-control", "") and bool(hdrs.get("x-request-id"))
                   and hdrs.get("access-control-allow-origin") == "http://127.0.0.1:5180",
                   {"status": r.status_code, "ms": ms, "body": j, "acao": hdrs.get("access-control-allow-origin")})

            r_evil = client.get(f"{API}/api/v1/health", headers={"Origin": "http://evil.example.com"})
            acao_evil = r_evil.headers.get("access-control-allow-origin", "")
            r_opt = client.options(f"{API}/api/v1/images/download", headers={"Origin": "http://127.0.0.1:5180", "Access-Control-Request-Method": "POST"})
            record("L2-2", "用户要求维度", "L2", "CORS 白名单拒绝非可信来源与预检通过", "GET 带 evil Origin + OPTIONS 预检",
                   "evil Origin 不返回其 ACAO；5180 预检 2xx 且 ACAO=5180",
                   acao_evil != "http://evil.example.com" and r_opt.status_code in (200, 204) and r_opt.headers.get("access-control-allow-origin") == "http://127.0.0.1:5180",
                   {"evilAcao": acao_evil or None, "preflightStatus": r_opt.status_code, "preflightAcao": r_opt.headers.get("access-control-allow-origin")})

            # API-2 fetch
            r = client.post(f"{API}/api/v1/fetch", json={"url": f"{fx_base}/page", "allowPrivate": True})
            j = r.json()
            record("L2-3", "用户要求维度", "L2", "API-2 真实抓取页面（显式内网授权）", "POST /api/v1/fetch allowPrivate=true",
                   "200、sourceType=url、title 与中文正文正确、baseUrl/finalUrl 合法",
                   r.status_code == 200 and j.get("sourceType") == "url" and j.get("title") == "本地验收页面" and "真实后端中文正文验收成功" in j.get("html", "") and j.get("baseUrl", "").startswith("http"),
                   {"status": r.status_code, "title": j.get("title"), "charset": j.get("charset"), "baseUrl": j.get("baseUrl")})

            r = client.post(f"{API}/api/v1/fetch", json={"url": f"{fx_base}/page-gbk", "allowPrivate": True, "forcedCharset": "gbk"})
            j = r.json()
            record("L2-4", "用户要求维度", "L2", "API-2 强制 GBK 编码解码", "POST /api/v1/fetch forcedCharset=gbk",
                   "200 且 GBK 中文字符正确无乱码", r.status_code == 200 and "中文GBK编码验收内容" in j.get("html", ""),
                   {"status": r.status_code, "charset": j.get("charset"), "hasText": "中文GBK编码验收内容" in j.get("html", "")})

            r = client.post(f"{API}/api/v1/fetch", json={"url": f"{fx_base}/page", "allowPrivate": False})
            j = parse_error_body(r)
            record("L2-5", "用户要求维度", "L2", "API-2 默认 SSRF 内网拦截", "POST /api/v1/fetch allowPrivate=false 访问环回",
                   "403 SSRF_BLOCKED，四键错误体且 requestId 与响应头一致",
                   r.status_code == 403 and "_invalid" not in j and j.get("code") == "SSRF_BLOCKED",
                   {"status": r.status_code, "code": j.get("code"), "requestIdMatch": j.get("requestId") == r.headers.get("x-request-id"), "structureOk": "_invalid" not in j})

            r = client.post(f"{API}/api/v1/fetch", json={"url": "file:///C:/Windows/win.ini"})
            j = parse_error_body(r)
            record("L2-6", "用户要求维度", "L2", "API-2 非 http 协议拒绝", "POST file:// URL",
                   "4xx 符合 error 包装契约且无堆栈泄露", 400 <= r.status_code < 500 and "_invalid" not in j and "Traceback" not in r.text,
                   {"status": r.status_code, "code": j.get("code")})

            # API-3 文件解析
            html_no_base = "<html><head><meta charset='utf-8'><title>纯HTML验收</title></head><body><p>中文正文测试</p></body></html>".encode("utf-8")
            r = client.post(f"{API}/api/v1/files/parse", files={"file": ("sample.html", html_no_base, "text/html")})
            j = r.json()
            warn_codes = [w.get("code") for w in j.get("warnings", [])]
            record("L2-7", "用户要求维度", "L2", "API-3 HTML 解析与 NO_BASE_URL 规则", "上传无 canonical 的 HTML",
                   "200、sourceType=html、baseUrl='' 且 warnings 含 NO_BASE_URL",
                   r.status_code == 200 and j.get("sourceType") == "html" and j.get("baseUrl") == "" and "NO_BASE_URL" in warn_codes and j.get("title") == "纯HTML验收",
                   {"status": r.status_code, "baseUrl": j.get("baseUrl"), "warnings": warn_codes})

            html_canon = "<html><head><meta charset='utf-8'><link rel='canonical' href='https://blog.example.org/post/1'></head><body><p>x</p></body></html>".encode("utf-8")
            r = client.post(f"{API}/api/v1/files/parse", files={"file": ("c.html", html_canon, "text/html")})
            j = r.json()
            record("L2-8", "用户要求维度", "L2", "API-3 HTML canonical baseUrl 优先级", "上传含 canonical 的 HTML",
                   "baseUrl 取自 canonical", r.status_code == 200 and j.get("baseUrl") == "https://blog.example.org/post/1",
                   {"status": r.status_code, "baseUrl": j.get("baseUrl")})

            # ZIP 上传 -> 资源映射 -> API-5 拉取字节一致 -> If-None-Match 不返回 304
            zbuf = io.BytesIO()
            with zipfile.ZipFile(zbuf, "w", zipfile.ZIP_DEFLATED) as zf:
                zf.writestr("index.html", "<html><head><meta charset='utf-8'><title>ZIP验收</title></head><body><p>ZIP正文</p><img src='assets/p.png'></body></html>")
                zf.writestr("assets/p.png", PNG_B)
            r = client.post(f"{API}/api/v1/files/parse", files={"file": ("pack.zip", zbuf.getvalue(), "application/zip")})
            j = r.json()
            res_list = j.get("resources", [])
            img_res = next((x for x in res_list if x.get("mimeType") == "image/png"), None)
            api5_ok = False
            api5_info: dict[str, Any] = {}
            if img_res:
                r5 = client.get(f"{API}{img_res['previewUrl']}")
                r5_304 = client.get(f"{API}{img_res['previewUrl']}", headers={"If-None-Match": "*"})
                h5 = {k.lower(): v for k, v in r5.headers.items()}
                api5_ok = (r5.status_code == 200 and r5.content == PNG_B and r5_304.status_code == 200
                           and h5.get("x-content-type-options") == "nosniff" and int(h5.get("content-length", "-1")) == len(PNG_B)
                           and h5.get("content-disposition", "").startswith("inline;") and "no-store" in h5.get("cache-control", ""))
                api5_info = {"status": r5.status_code, "bytesMatch": r5.content == PNG_B, "ifNoneMatchStatus": r5_304.status_code, "contentType": h5.get("content-type")}
            record("L2-9", "用户要求维度", "L2", "API-3 ZIP 内嵌图片映射与 API-5 字节级读取", "上传含 PNG 的 ZIP → GET previewUrl（含 If-None-Match: *）",
                   "200、EmbeddedResource 恰 7 键、API-5 字节完全一致、安全响应头齐全且永不 304",
                   r.status_code == 200 and j.get("sourceType") == "zip" and img_res is not None and set(img_res.keys()) == EMB_KEYS and api5_ok,
                   {"parseStatus": r.status_code, "resourcesCount": len(res_list), "resourceKeysOk": bool(img_res and set(img_res.keys()) == EMB_KEYS), "api5": api5_info})

            # MHTML 上传（cid 映射）
            b64_png = base64.b64encode(PNG_C).decode("ascii")
            mhtml_raw = (
                "From: <saved-by-browser>\r\nMIME-Version: 1.0\r\nContent-Type: multipart/related; boundary=\"w2mBnd\"; start=\"<root.html>\"\r\n\r\n"
                "--w2mBnd\r\nContent-Type: text/html; charset=utf-8\r\nContent-ID: <root.html>\r\nContent-Location: http://example.test/a.html\r\nContent-Transfer-Encoding: 8bit\r\n\r\n"
                "<html><head><title>MHTML验收</title></head><body><p>MHTML正文</p><img src=\"cid:logo123\"></body></html>\r\n"
                "--w2mBnd\r\nContent-Type: image/png\r\nContent-ID: <logo123>\r\nContent-Location: http://example.test/logo.png\r\nContent-Transfer-Encoding: base64\r\n\r\n"
                + b64_png + "\r\n--w2mBnd--\r\n"
            ).encode("utf-8")
            r = client.post(f"{API}/api/v1/files/parse", files={"file": ("page.mhtml", mhtml_raw, "multipart/related")})
            j = r.json()
            m_img = next((x for x in j.get("resources", []) if x.get("mimeType") == "image/png"), None)
            m_bytes_ok = client.get(f"{API}{m_img['previewUrl']}").content == PNG_C if m_img else False
            record("L2-10", "用户要求维度", "L2", "API-3 MHTML 解析与 cid: 图片映射", "上传含 base64 Content-ID 图片的 MHTML",
                   "200、sourceType=mhtml、图片成功映射且 API-5 字节一致",
                   r.status_code == 200 and j.get("sourceType") == "mhtml" and m_img is not None and m_bytes_ok,
                   {"status": r.status_code, "mappedImages": sum(1 for x in j.get("resources", []) if x.get("mimeType") == "image/png"), "bytesMatch": m_bytes_ok})

            # API-3 负向矩阵
            r0 = client.post(f"{API}/api/v1/files/parse", files={"file": ("empty.html", b"", "text/html")})
            j0 = parse_error_body(r0)
            record("L2-11", "用户要求维度", "L2", "API-3 0 字节文件精确返回 400 EMPTY_FILE", "上传空文件",
                   "HTTP 400（非 422）、INVALID_PARAMS、details.reason=EMPTY_FILE",
                   r0.status_code == 400 and "_invalid" not in j0 and j0.get("code") == "INVALID_PARAMS" and j0.get("details", {}).get("reason") == "EMPTY_FILE",
                   {"status": r0.status_code, "code": j0.get("code"), "details": j0.get("details")})

            zslip = io.BytesIO()
            with zipfile.ZipFile(zslip, "w") as zf:
                zf.writestr("../evil.html", "<html>evil</html>")
                zf.writestr("index.html", "<html><body>ok</body></html>")
            rs = client.post(f"{API}/api/v1/files/parse", files={"file": ("evil.zip", zslip.getvalue(), "application/zip")})
            js = parse_error_body(rs)
            record("L2-12", "用户要求维度", "L2", "API-3 Zip Slip 拦截", "上传含 ../evil.html 的 ZIP",
                   "HTTP 400 且 ZIP 安全错误码、无文件写穿", rs.status_code == 400 and js.get("code", "").startswith("ZIP_"),
                   {"status": rs.status_code, "code": js.get("code")})

            r_extra = client.post(f"{API}/api/v1/files/parse", data={"baseUrl": "https://evil.example"}, files={"file": ("a.html", b"<p>x</p>", "text/html")})
            je = parse_error_body(r_extra)
            record("L2-13", "用户要求维度", "L2", "API-3 多余表单字段拒绝", "multipart 额外传 baseUrl 字段",
                   "422 INVALID_PARAMS", r_extra.status_code == 422 and "_invalid" not in je and je.get("code") == "INVALID_PARAMS",
                   {"status": r_extra.status_code, "code": je.get("code")})

            r_fc = client.post(f"{API}/api/v1/files/parse", data={"forcedCharset": "invalid-charset-xyz"}, files={"file": ("a.html", b"<p>x</p>", "text/html")})
            record("L2-14", "用户要求维度", "L2", "API-3 非法 forcedCharset 拒绝", "forcedCharset 非枚举值",
                   "422 INVALID_PARAMS", r_fc.status_code == 422 and "_invalid" not in parse_error_body(r_fc) and r_fc.json().get("error", {}).get("code") == "INVALID_PARAMS",
                   {"status": r_fc.status_code, "code": parse_error_body(r_fc).get("code")})

            # 超限上传（21MB multipart，介于服务 20MB 上限与中间件 25MB 之间）-> 413 PAYLOAD_TOO_LARGE
            big = b"x" * (21 * 1024 * 1024)
            r_big = client.post(f"{API}/api/v1/files/parse", files={"file": ("big.html", big, "text/html")}, timeout=60.0)
            jb = parse_error_body(r_big)
            record("L2-15", "用户要求维度", "L2", "API-3 单文件 >20MB 硬限额", "上传约 21MB 的 HTML 文件",
                   "HTTP 413 PAYLOAD_TOO_LARGE", r_big.status_code == 413 and "_invalid" not in jb and jb.get("code") == "PAYLOAD_TOO_LARGE",
                   {"status": r_big.status_code, "code": jb.get("code"), "details": jb.get("details")})

            # API-4 图片批量下载
            data_uri = "data:image/png;base64," + base64.b64encode(PNG_A).decode("ascii")
            r_d = client.post(f"{API}/api/v1/images/download", json={"items": [{"clientKey": "d1", "sourceType": "data", "dataUri": data_uri}]})
            jd = r_d.json()
            it0 = jd.get("items", [{}])[0]
            d_bytes_ok = client.get(f"{API}{it0['previewUrl']}").content == PNG_A if it0.get("previewUrl") else False
            record("L2-16", "用户要求维度", "L2", "API-4 data: 下载与 11 字段/summary 契约", "POST sourceType=data",
                   "200 ready、恰 11 键、relativePath=images/<fileName>、summary 恒等、API-5 字节一致",
                   r_d.status_code == 200 and set(jd.keys()) == {"batchId", "items", "summary"} and len(jd["items"]) == 1
                   and set(it0.keys()) == ITEM_KEYS and it0["status"] == "ready" and it0["relativePath"] == f"images/{it0['fileName']}"
                   and "/" not in it0["fileName"] and it0["error"] is None and it0["byteSize"] == len(PNG_A) and d_bytes_ok
                   and jd["summary"]["total"] == len(jd["items"]) and jd["summary"]["ready"] + jd["summary"]["failed"] == jd["summary"]["total"],
                   {"status": r_d.status_code, "summary": jd.get("summary"), "fileName": it0.get("fileName"), "bytesMatch": d_bytes_ok})

            # 并发乱序保序（slow 0.4s 在前、fast 0s 居中、mid 0.15s 在后）
            r_ord = client.post(f"{API}/api/v1/images/download", json={
                "allowPrivate": True,
                "items": [
                    {"clientKey": "ord-1-slow", "sourceType": "url", "url": f"{fx_base}/img/slow?x=1"},
                    {"clientKey": "ord-2-fast", "sourceType": "url", "url": f"{fx_base}/img/fast?x=2"},
                    {"clientKey": "ord-3-mid", "sourceType": "url", "url": f"{fx_base}/img/mid?x=3"},
                ],
            })
            jo = r_ord.json()
            ord_keys = [x.get("clientKey") for x in jo.get("items", [])]
            all_ready = all(x.get("status") == "ready" for x in jo.get("items", []))
            distinct_files = len({x.get("fileName") for x in jo.get("items", [])}) == 3
            record("L2-17", "用户要求维度", "L2", "API-4 并发下载结果顺序与请求严格一致", "提交慢/快/中三张图（完成顺序必然 2→3→1）",
                   "HTTP 200、items 顺序严格 [ord-1-slow, ord-2-fast, ord-3-mid]、全部 ready 且 fileName 去重",
                   r_ord.status_code == 200 and ord_keys == ["ord-1-slow", "ord-2-fast", "ord-3-mid"] and all_ready and distinct_files,
                   {"status": r_ord.status_code, "clientKeysInResponse": ord_keys, "allReady": all_ready})

            # API-4 图片 SSRF 防线（allowPrivate=false 拦截环回图，不影响同批 data 图）+ SVG 危险拒绝 + 假图拒绝
            r_sec = client.post(f"{API}/api/v1/images/download", json={
                "allowPrivate": False,
                "items": [
                    {"clientKey": "sec-ssrf", "sourceType": "url", "url": f"{fx_base}/img/a.png"},
                    {"clientKey": "sec-data", "sourceType": "data", "dataUri": data_uri},
                ],
            })
            jsec = r_sec.json()
            s0, s1 = jsec["items"][0], jsec["items"][1]
            record("L2-18", "用户要求维度", "L2", "API-4 图片通道同样执行 SSRF 拦截且支持部分失败", "allowPrivate=false 下同批提交内网图与 data 图",
                   "HTTP 200；内网图 failed 且 error.code 为 SSRF 类、data 图 ready、summary 计数一致",
                   r_sec.status_code == 200 and s0["status"] == "failed" and "SSRF" in (s0["error"] or {}).get("code", "") and s1["status"] == "ready"
                   and all(s0.get(k) is None for k in ("fileName", "relativePath", "mimeType", "ext", "resourceId", "previewUrl")) and s0["byteSize"] == 0
                   and jsec["summary"]["ready"] == 1 and jsec["summary"]["failed"] == 1,
                   {"status": r_sec.status_code, "ssrfItemError": s0.get("error"), "summary": jsec.get("summary")})

            r_svg = client.post(f"{API}/api/v1/images/download", json={
                "allowPrivate": True,
                "items": [
                    {"clientKey": "svg-bad", "sourceType": "url", "url": f"{fx_base}/img/svg-evil"},
                    {"clientKey": "fake-bad", "sourceType": "url", "url": f"{fx_base}/img/fake"},
                ],
            })
            jsvg = r_svg.json()
            codes_bad = [x.get("error", {}).get("code") for x in jsvg.get("items", [])]
            record("L2-19", "用户要求维度", "L2", "API-4 恶意 SVG 与伪装图片拒绝保存", "提交带 script 的 SVG 与 HTML 假 PNG",
                   "HTTP 200，两项均 status=failed、error 非空、不落盘返回 resourceId",
                   r_svg.status_code == 200 and all(x.get("status") == "failed" and x.get("resourceId") is None and x.get("error") for x in jsvg.get("items", [])),
                   {"status": r_svg.status_code, "itemErrorCodes": codes_bad})

            # 缓存复用（fromCache=true 且复制为独立新 resourceId，字节不变）
            cache_url = f"{fx_base}/img/cached-me?uniq={int(time.time())}"
            r_c1 = client.post(f"{API}/api/v1/images/download", json={"allowPrivate": True, "items": [{"clientKey": "c1", "sourceType": "url", "url": cache_url}]})
            r_c2 = client.post(f"{API}/api/v1/images/download", json={"allowPrivate": True, "items": [{"clientKey": "c2", "sourceType": "url", "url": cache_url}]})
            c1, c2 = r_c1.json()["items"][0], r_c2.json()["items"][0]
            record("L2-20", "用户要求维度", "L2", "API-4 相同 URL 缓存命中复制（fromCache=true）", "相同 URL 连续下载两次",
                   "第二次 fromCache=true、resourceId 独立（新批次目录）且内容字节一致",
                   c1["status"] == "ready" and c2["status"] == "ready" and c1["fromCache"] is False and c2["fromCache"] is True
                   and c1["resourceId"] != c2["resourceId"] and client.get(f"{API}{c2['previewUrl']}").content == client.get(f"{API}{c1['previewUrl']}").content,
                   {"firstFromCache": c1.get("fromCache"), "secondFromCache": c2.get("fromCache"), "independentResourceId": c1.get("resourceId") != c2.get("resourceId")})

            # resource 类型复用 API-3 的 sourceResourceId
            if img_res:
                src_rid = img_res["resourceId"]
                r_rt = client.post(f"{API}/api/v1/images/download", json={"items": [{"clientKey": "rt1", "sourceType": "resource", "sourceResourceId": src_rid, "url": "https://should-be-ignored.example/x.png"}]})
                jrt = r_rt.json()
                rt_it = jrt["items"][0]
                rt_bytes = client.get(f"{API}{rt_it['previewUrl']}").content == PNG_B if rt_it.get("previewUrl") else False
                record("L2-21", "用户要求维度", "L2", "API-4 resource 类型零外网复用内嵌资源", "sourceType=resource 传 sourceResourceId（附带干扰 url 字段）",
                       "200 ready、字节与原内嵌资源一致、不受干扰 url 影响", r_rt.status_code == 200 and rt_it["status"] == "ready" and rt_bytes,
                       {"status": r_rt.status_code, "bytesMatch": rt_bytes})

            # API-4 负向（BATCH_EMPTY 400 / BATCH_ITEMS_EXCEEDED 400 / 重复 clientKey 422）
            r_be = client.post(f"{API}/api/v1/images/download", json={"items": []})
            r_bm = client.post(f"{API}/api/v1/images/download", json={"items": [{"clientKey": f"k{i}", "sourceType": "data", "dataUri": data_uri} for i in range(201)]})
            r_dk = client.post(f"{API}/api/v1/images/download", json={"items": [{"clientKey": "same", "sourceType": "data", "dataUri": data_uri}, {"clientKey": "same", "sourceType": "data", "dataUri": data_uri}]})
            record("L2-22", "用户要求维度", "L2", "API-4 批次边界与参数校验精确映射", "items=[]、201 项、重复 clientKey",
                   "分别 HTTP 400 BATCH_EMPTY、400 BATCH_ITEMS_EXCEEDED、422 INVALID_PARAMS",
                   r_be.status_code == 400 and "_invalid" not in parse_error_body(r_be) and parse_error_body(r_be).get("code") == "BATCH_EMPTY"
                   and r_bm.status_code == 400 and "_invalid" not in parse_error_body(r_bm) and parse_error_body(r_bm).get("code") == "BATCH_ITEMS_EXCEEDED"
                   and r_dk.status_code == 422 and "_invalid" not in parse_error_body(r_dk) and parse_error_body(r_dk).get("code") == "INVALID_PARAMS",
                   {"empty": [r_be.status_code, parse_error_body(r_be).get("code")], "over201": [r_bm.status_code, parse_error_body(r_bm).get("code")], "dupKey": [r_dk.status_code, parse_error_body(r_dk).get("code")]})

            # API-5 负向
            r_inv = client.get(f"{API}/api/v1/resources/not-a-valid-id")
            r_nf = client.get(f"{API}/api/v1/resources/{'0'*32}")
            record("L2-23", "用户要求维度", "L2", "API-5 非法 ID 与不存在 ID 区分", "请求非 32hex ID 与不存在 32hex ID",
                   "分别 HTTP 400 INVALID_RESOURCE_ID 与 404 RESOURCE_NOT_FOUND（统一 JSON 错误）",
                   r_inv.status_code == 400 and "_invalid" not in parse_error_body(r_inv) and parse_error_body(r_inv).get("code") == "INVALID_RESOURCE_ID"
                   and r_nf.status_code == 404 and "_invalid" not in parse_error_body(r_nf) and parse_error_body(r_nf).get("code") == "RESOURCE_NOT_FOUND",
                   {"invalid": [r_inv.status_code, parse_error_body(r_inv).get("code")], "missing": [r_nf.status_code, parse_error_body(r_nf).get("code")]})

            # SPA 同源托管与静态缓存 + JSON 404 隔离
            r_root = client.get(f"{API}/")
            m_asset = re.search(r'src="(/assets/[^"]+\.js)"', r_root.text)
            asset_ok = False
            asset_cc = ""
            if m_asset:
                r_a = client.get(f"{API}{m_asset.group(1)}")
                asset_cc = r_a.headers.get("cache-control", "")
                asset_ok = r_a.status_code == 200 and "immutable" in asset_cc
            r_spa = client.get(f"{API}/some/deep/spa/path")
            r_unk = client.get(f"{API}/api/v1/definitely-unknown")
            record("L2-24", "用户要求维度", "L2", "同源 SPA 托管、静态缓存策略与 /api JSON 隔离", "GET /、/assets/*.js、SPA 深链、未知 /api",
                   "/ 200 HTML 含 XFO SAMEORIGIN 与 no-cache；assets immutable；深链回退 HTML；未知 API 返回 JSON 404 NOT_FOUND",
                   r_root.status_code == 200 and "text/html" in r_root.headers.get("content-type", "")
                   and r_root.headers.get("x-frame-options") == "SAMEORIGIN" and "no-cache" in r_root.headers.get("cache-control", "")
                   and asset_ok and r_spa.status_code == 200 and "text/html" in r_spa.headers.get("content-type", "")
                   and r_unk.status_code == 404 and "_invalid" not in parse_error_body(r_unk) and parse_error_body(r_unk).get("code") == "NOT_FOUND",
                   {"rootStatus": r_root.status_code, "assetFound": bool(m_asset), "assetCacheControl": asset_cc, "spaFallback": r_spa.status_code, "unknownApi": parse_error_body(r_unk).get("code")})

            # Vite 5180 开发代理端到端（健康、JSON POST、multipart 上传、API-5 资源字节透传）
            rp1 = client.get(f"{PROXY}/api/v1/health")
            rp2 = client.post(f"{PROXY}/api/v1/fetch", json={"url": f"{fx_base}/page", "allowPrivate": True})
            rp3 = client.post(f"{PROXY}/api/v1/files/parse", files={"file": ("proxy.zip", zbuf.getvalue(), "application/zip")})
            rp3_j = rp3.json() if rp3.status_code == 200 else {}
            rp_res = next((x for x in rp3_j.get("resources", []) if x.get("mimeType") == "image/png"), None)
            rp4_bytes_ok = client.get(f"{PROXY}{rp_res['previewUrl']}").content == PNG_B if rp_res else False
            record("L2-25", "用户要求维度", "L2", "前端 5180 开发代理 → 18080 全接口链路", "通过 http://127.0.0.1:5180/api/v1/* 调 health、fetch、files/parse、resources",
                   "代理全通、状态与响应正常、上传解析与资源拉取字节一致",
                   rp1.status_code == 200 and rp2.status_code == 200 and rp3.status_code == 200 and rp4_bytes_ok,
                   {"health": rp1.status_code, "fetch": rp2.status_code, "parse": rp3.status_code, "api5ViaProxyBytesMatch": rp4_bytes_ok})

        # 确认用户自己启动的后端实例未被我们重启或杀掉（复用保护）
        end_pid_info = subprocess.run(
            ["powershell", "-NoProfile", "-Command", "(Get-NetTCPConnection -LocalPort 18080 -State Listen).OwningProcess"],
            capture_output=True, text=True,
        ).stdout.strip()
        record("G-3", "全局维度", "L2", "复用既有后端服务未误重启未误杀", "验收前后比对 18080 监听 PID",
               "前后 PID 完全一致且实例持续健康",
               bool(started_pid_info) and started_pid_info == end_pid_info,
               {"beforePid": started_pid_info, "afterPid": end_pid_info})

    finally:
        srv.shutdown()
        srv.server_close()


# ---------- 浏览器无痕模式检查前端页面与健康徽标 ----------
def check_browser_incognito() -> None:
    chrome = r"C:\Program Files\Google\Chrome\Application\chrome.exe"
    tmp_profile = tempfile.mkdtemp(prefix="w2m-5d-recheck-chrome-")
    proc: subprocess.Popen[str] | None = None
    try:
        proc = subprocess.Popen(
            [
                chrome, "--headless=new", "--incognito", "--disable-gpu", "--no-first-run", "--no-default-browser-check",
                f"--user-data-dir={tmp_profile}", "--virtual-time-budget=7000", "--dump-dom", "http://127.0.0.1:5180",
            ],
            stdout=subprocess.PIPE, stderr=subprocess.PIPE, text=True, encoding="utf-8", errors="replace",
        )
        try:
            stdout, _ = proc.communicate(timeout=45)
        except subprocess.TimeoutExpired:
            proc.kill()
            stdout, _ = proc.communicate(timeout=10)
        (OUT_DIR / "chrome-incognito-dom.html").write_text(stdout[:200000], encoding="utf-8")
        has_root = 'data-testid="workbench-root"' in stdout or 'id="root"' in stdout
        has_connected = "后端已连接" in stdout
        record("L2-26", "用户要求维度", "L2", "无痕浏览器访问 5180 工作台并连接后端", "Chrome --headless=new --incognito 加载 http://127.0.0.1:5180",
               "工作台 DOM 渲染且健康徽标显示「后端已连接」", has_root and has_connected,
               {"domLength": len(stdout), "hasRoot": has_root, "badgeConnected": has_connected})
    finally:
        if proc and proc.poll() is None:
            proc.kill()
        shutil.rmtree(tmp_profile, ignore_errors=True)


def main() -> None:
    check_task_and_snapshot_dimensions()
    check_global_and_l1()
    check_l2_real_endpoints()
    check_browser_incognito()

    dims: dict[str, dict[str, int]] = {}
    for c in checks:
        d = dims.setdefault(c["dimension"], {"total": 0, "passed": 0})
        d["total"] += 1
        if c["passed"]:
            d["passed"] += 1
    l1 = [c for c in checks if c["layer"] == "L1"]
    l2 = [c for c in checks if c["layer"] == "L2"]
    gaps = [c for c in checks if not c["passed"]]

    report = {
        "recheckAt": time.strftime("%Y-%m-%d %H:%M:%S (UTC+8)", time.gmtime(time.time() + 8 * 3600)),
        "triggerUserCommand": "检查验收5D",
        "commandClassification": "25-quick-commands.md 指令二（功能闭环验证/自动验收），非用户本人 L3 已通过声明；不改变 M1-5D-r1 的 L3 状态",
        "closedLoopConclusion": "已闭环" if not gaps else "未闭环",
        "l1TechnicalAcceptance": "通过" if all(c["passed"] for c in l1) else "未通过",
        "l2FunctionalAcceptance": "通过" if all(c["passed"] for c in l2) else "未通过",
        "l3BusinessAcceptance": "待用户本人明确确认（未代签，M1-5D-r1 保持 待验收 + 待结论）",
        "allPassed": not gaps,
        "summaryByDimension": dims,
        "totalChecks": len(checks),
        "passedChecks": sum(1 for c in checks if c["passed"]),
        "gaps": gaps,
        "checks": checks,
        "backendLeftRunning": "复用用户原有 127.0.0.1:18080 --reload 后端实例，验收全程未停止、未重启该实例，保持在线供用户 L3 试用",
        "scopeBoundaries": [
            "步骤 6 的前后端整合任务（T-040～T-042）尚未启动；本次已实测 5180 代理与页面健康徽标连通，以及后端 5 接口符合冻结契约。",
            "PRD 全部 71 个业务场景、H-18 基准集与性能/压力/专项安全测试属步骤 8 范围。",
        ],
    }
    out = EV / "acceptance-recheck-5d.json"
    out.write_text(json.dumps(report, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(f"=== RESULT: allPassed={report['allPassed']} ({report['passedChecks']}/{report['totalChecks']}) conclusion={report['closedLoopConclusion']} ===")
    raise SystemExit(0 if report["allPassed"] else 1)


if __name__ == "__main__":
    main()
