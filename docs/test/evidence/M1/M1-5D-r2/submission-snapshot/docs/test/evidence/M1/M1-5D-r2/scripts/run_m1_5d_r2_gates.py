"""M1-5D-r2 全量质量门控与独立真实端口冒烟（Bug-001 修复重验，不触碰在线 18080/5180 进程）。"""

from __future__ import annotations

import ast
import hashlib
import io
import json
import os
import shutil
import socket
import subprocess
import sys
import time
import zipfile
from datetime import datetime, timezone, timedelta
from pathlib import Path
from typing import Any

import httpx

ROOT = Path(__file__).resolve().parents[6]
SERVER = ROOT / "server"
WEB = ROOT / "web"
EV_DIR = ROOT / "docs/test/evidence/M1/M1-5D-r2"
LOG_DIR = EV_DIR / "logs"
LOG_DIR.mkdir(parents=True, exist_ok=True)

PY_EXE = str(SERVER / ".venv/Scripts/python.exe")
SYSTEM32 = Path(os.environ.get("SystemRoot", r"C:\Windows")) / "System32"
NETSTAT_EXE = str(SYSTEM32 / "netstat.exe")
TASKKILL_EXE = str(SYSTEM32 / "taskkill.exe")

NODE24 = Path(r"D:\nvm\v24.24.0\node.exe")
COREPACK = Path(r"D:\nvm\v24.24.0\node_modules\corepack\dist\corepack.js")

TZ8 = timezone(timedelta(hours=8))


def now_iso() -> str:
    return datetime.now(TZ8).isoformat(timespec="seconds")


def sha256_file(p: Path) -> str:
    return hashlib.sha256(p.read_bytes()).hexdigest()


def run_cmd(name: str, argv: list[str], cwd: Path, timeout: int = 300, env: dict[str, str] | None = None) -> dict[str, Any]:
    t0 = time.monotonic()
    e = dict(os.environ)
    e["PYTHONIOENCODING"] = "utf-8"
    e.update(env or {})
    res = subprocess.run(argv, cwd=str(cwd), capture_output=True, text=True, encoding="utf-8", errors="replace", timeout=timeout, env=e, check=False)
    out = (res.stdout or "") + (("\n--- STDERR ---\n" + res.stderr) if res.stderr else "")
    log_file = LOG_DIR / f"{name}.log"
    log_file.write_text(f"$ {' '.join(argv)}\nexit={res.returncode}\n\n{out}", encoding="utf-8")
    return {
        "name": name,
        "argv": argv,
        "cwd": str(cwd),
        "exitCode": res.returncode,
        "durationMs": round((time.monotonic() - t0) * 1000, 1),
        "log": str(log_file.relative_to(ROOT)).replace("\\", "/"),
        "tail": out[-1200:],
    }


def listening_entries(port: int) -> list[tuple[str, int]]:
    r = subprocess.run([NETSTAT_EXE, "-ano", "-p", "tcp"], capture_output=True, text=True, encoding="utf-8", errors="replace", timeout=15, check=False)
    out: list[tuple[str, int]] = []
    for line in r.stdout.splitlines():
        parts = line.split()
        if len(parts) < 5 or parts[0].upper() != "TCP" or parts[3] != "LISTENING" or not parts[4].isdigit():
            continue
        h, _, p = parts[1].rpartition(":")
        if p.isdigit() and int(p) == port:
            out.append((h.strip("[]"), int(parts[4])))
    return out


def free_port() -> int:
    while True:
        with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as s:
            s.bind(("127.0.0.1", 0))
            p = int(s.getsockname()[1])
        if p not in (8000, 5180, 18080) and 1024 <= p <= 65535 and not listening_entries(p):
            return p


def clean_w2m_env(extra: dict[str, str] | None = None) -> dict[str, str]:
    env = {k: v for k, v in os.environ.items() if not k.startswith("W2M_")}
    env["PYTHONIOENCODING"] = "utf-8"
    env.update(extra or {})
    return env


def stop_tree(proc: subprocess.Popen[Any]) -> None:
    subprocess.run([TASKKILL_EXE, "/PID", str(proc.pid), "/T", "/F"], capture_output=True, timeout=15, check=False)
    try:
        proc.wait(timeout=10)
    except Exception:
        pass


def start_entry(log_path: Path, cli_args: list[str], env: dict[str, str]) -> tuple[subprocess.Popen[Any], Any]:
    fh = open(log_path, "wb")
    proc = subprocess.Popen([PY_EXE, "-m", "app", *cli_args], cwd=str(SERVER), env=env, stdout=fh, stderr=subprocess.STDOUT)
    return proc, fh


def wait_healthy(client: httpx.Client, port: int, timeout_s: float = 25.0) -> tuple[bool, float]:
    t0 = time.monotonic()
    while time.monotonic() - t0 < timeout_s:
        try:
            r = client.get(f"http://127.0.0.1:{port}/api/v1/health")
            if r.status_code == 200:
                return True, round((time.monotonic() - t0) * 1000, 2)
        except httpx.HTTPError:
            pass
        time.sleep(0.2)
    return False, round((time.monotonic() - t0) * 1000, 2)


def make_zip_bytes() -> bytes:
    buf = io.BytesIO()
    with zipfile.ZipFile(buf, "w", compression=zipfile.ZIP_DEFLATED) as zf:
        zf.writestr("index.html", '<html><head><title>包内测试</title></head><body><article><p>包内正文</p><img src="./a.png"></article></body></html>')
        zf.writestr("a.png", b"\x89PNG\r\n\x1a\n" + b"\x00" * 64)
    return buf.getvalue()


def check_structure() -> dict[str, Any]:
    app_dir = SERVER / "app"
    mods: set[str] = set()
    edges: dict[str, set[str]] = {}
    violations: list[str] = []
    for pyf in sorted(app_dir.rglob("*.py")):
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
        imps: set[str] = set()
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

    state: dict[str, int] = {}
    stack: list[str] = []
    cycles: list[list[str]] = []

    def resolve(imp: str) -> str | None:
        parts = imp.split(".")
        for k in range(len(parts), 1, -1):
            c = ".".join(parts[:k])
            if c in mods:
                return c
        return None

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
    return {
        "modulesChecked": len(mods),
        "violations": violations,
        "cycles": cycles,
        "passed": not violations and not cycles,
    }


def main() -> int:
    report: dict[str, Any] = {"startedAt": now_iso(), "gateName": "M1-5D-r2 全量质量门控与真实端口冒烟", "checks": {}}
    ok = True

    # 0. 基线 PID 记录（用户在线 18080 / 5180）
    p180_before = listening_entries(18080)
    p518_before = listening_entries(5180)
    report["baselineListeners"] = {"18080": p180_before, "5180": p518_before}

    # 1. pyproject/uv.lock 零漂移与 uv sync --frozen
    pyproject_sha_before = sha256_file(SERVER / "pyproject.toml")
    uvlock_sha_before = sha256_file(SERVER / "uv.lock")
    sync_r = run_cmd("01-uv-sync-frozen", [str(shutil.which("uv")), "sync", "--frozen"], SERVER, timeout=180)
    pyproject_sha_after = sha256_file(SERVER / "pyproject.toml")
    uvlock_sha_after = sha256_file(SERVER / "uv.lock")
    lock_unchanged = pyproject_sha_before == pyproject_sha_after and uvlock_sha_before == uvlock_sha_after
    report["checks"]["uvSyncFrozenAndLockUnchanged"] = {"result": sync_r, "lockUnchanged": lock_unchanged}
    ok = ok and sync_r["exitCode"] == 0 and lock_unchanged

    # 2. ruff / mypy / pytest 全量
    ruff_r = run_cmd("02-ruff-check", [PY_EXE, "-m", "ruff", "check", "."], SERVER)
    mypy_r = run_cmd("03-mypy-strict", [PY_EXE, "-m", "mypy", "app"], SERVER)
    pytest_r = run_cmd("04-pytest-all", [PY_EXE, "-m", "pytest", "-W", "error::DeprecationWarning", "-q"], SERVER, timeout=300)
    report["checks"]["ruff"] = ruff_r
    report["checks"]["mypy"] = mypy_r
    report["checks"]["pytest"] = pytest_r
    ok = ok and ruff_r["exitCode"] == 0 and mypy_r["exitCode"] == 0 and pytest_r["exitCode"] == 0

    # 3. AST 结构检查
    st = check_structure()
    (EV_DIR / "structure-check-5d-r2.json").write_text(json.dumps(st, ensure_ascii=False, indent=2), encoding="utf-8")
    report["checks"]["structure"] = st
    ok = ok and st["passed"]

    # 4. dotenv 键集合与忽略规则（不记录任何取值）
    def env_keys(p: Path) -> set[str]:
        keys: set[str] = set()
        for line in p.read_text(encoding="utf-8").splitlines():
            s = line.strip()
            if s and not s.startswith("#") and "=" in s:
                keys.add(s.split("=", 1)[0].strip())
        return keys

    ex_keys = env_keys(SERVER / ".env.example")
    dev_keys = env_keys(SERVER / ".env.dev")
    dev_ignored = subprocess.run(["git", "check-ignore", "-q", ".env.dev"], cwd=str(SERVER), check=False).returncode == 0
    ex_ignored = subprocess.run(["git", "check-ignore", "-q", ".env.example"], cwd=str(SERVER), check=False).returncode != 0
    dotenv_ok = ex_keys == dev_keys and len(ex_keys) == 7 and dev_ignored and ex_ignored
    report["checks"]["dotenvKeys"] = {
        "exampleKeys": sorted(ex_keys),
        "devKeys": sorted(dev_keys),
        "devIgnored": dev_ignored,
        "exampleNotIgnored": ex_ignored,
        "passed": dotenv_ok,
    }
    ok = ok and dotenv_ok

    # 5. 前端 5C 零改动与回归（Node 24 corepack pnpm）
    fe_diff_src = subprocess.run(["git", "diff", "--name-only", "--", "web/src"], cwd=str(ROOT), capture_output=True, text=True, check=False).stdout.strip()
    fe_pkg_diff = subprocess.run(["git", "diff", "--name-only", "--", "web/package.json", "web/pnpm-lock.yaml", "web/pnpm-workspace.yaml"], cwd=str(ROOT), capture_output=True, text=True, check=False).stdout.strip()
    pnpm_pre = [str(NODE24), str(COREPACK), "pnpm", "--dir", "web"]
    fe_tsc = run_cmd("05-fe-typecheck", [*pnpm_pre, "typecheck"], ROOT, timeout=180)
    fe_eslint = run_cmd("06-fe-eslint", [*pnpm_pre, "lint"], ROOT, timeout=180)
    fe_vitest = run_cmd("07-fe-vitest", [*pnpm_pre, "test"], ROOT, timeout=300)
    fe_ok = fe_diff_src == "" and fe_pkg_diff == "" and fe_tsc["exitCode"] == 0 and fe_eslint["exitCode"] == 0 and fe_vitest["exitCode"] == 0
    report["checks"]["frontendZeroRegression"] = {"webSrcDiff": fe_diff_src, "webLockDiff": fe_pkg_diff, "tsc": fe_tsc["exitCode"], "eslint": fe_eslint["exitCode"], "vitest": fe_vitest["exitCode"], "vitestTail": fe_vitest["tail"], "passed": fe_ok}
    ok = ok and fe_ok

    # 6. 独立真实端口冒烟（python -m app，动态端口，绝不碰在线 18080/5180）
    smoke: dict[str, Any] = {"port": 0, "passed": False}
    port = free_port()
    smoke["port"] = port
    tmp_dir = Path(os.environ.get("TEMP", str(SERVER))) / f"w2m-r2-smoke-{port}"
    tmp_dir.mkdir(parents=True, exist_ok=True)
    env_file = tmp_dir / "smoke.env"
    env_file.write_text(
        f"W2M_HOST=127.0.0.1\nW2M_PORT={port}\nW2M_TEMP_DIR={str(tmp_dir / 'temp').replace(chr(92), '/')}\n"
        "W2M_TEMP_TTL_MINUTES=30\nW2M_IMAGE_CONCURRENCY=5\nW2M_LOG_LEVEL=INFO\n",
        encoding="utf-8",
    )
    s_log = EV_DIR / "logs" / "08-smoke-python-m-app.log"
    proc, fh = start_entry(s_log, ["--env-file", str(env_file)], clean_w2m_env())
    try:
        with httpx.Client(timeout=15.0, trust_env=False) as client:
            h_ok, h_ms = wait_healthy(client, port)
            smoke["healthy"] = h_ok
            smoke["healthMs"] = h_ms
            if not h_ok:
                raise RuntimeError("python -m app 冒烟进程未在超时内健康")
            entries = listening_entries(port)
            smoke["listeningEntries"] = entries
            smoke["bindLoopbackOnly"] = entries == [("127.0.0.1", entries[0][1])] and entries[0][0] == "127.0.0.1"

            rh = client.get(f"http://127.0.0.1:{port}/api/v1/health")
            hdrs = {k.lower(): v for k, v in rh.headers.items()}
            smoke["healthJson"] = rh.json()
            smoke["healthHeadersOk"] = (
                hdrs.get("x-content-type-options") == "nosniff"
                and hdrs.get("referrer-policy") == "no-referrer"
                and bool(hdrs.get("x-request-id"))
                and hdrs.get("cache-control") == "no-store"
            )
            t_req0 = time.monotonic()
            client.get(f"http://127.0.0.1:{port}/api/v1/health")
            smoke["healthLatencyMs"] = round((time.monotonic() - t_req0) * 1000, 2)

            root_r = client.get(f"http://127.0.0.1:{port}/")
            deep_r = client.get(f"http://127.0.0.1:{port}/some/spa/route")
            api404_r = client.get(f"http://127.0.0.1:{port}/api/v1/nonexistent")
            a404 = api404_r.json()
            smoke["spaOk"] = (
                root_r.status_code == 200 and "text/html" in root_r.headers.get("content-type", "")
                and root_r.headers.get("x-frame-options") == "SAMEORIGIN"
                and "img-src" not in root_r.headers.get("content-security-policy", "").lower()
                and deep_r.status_code == 200 and "text/html" in deep_r.headers.get("content-type", "")
                and api404_r.status_code == 404 and "application/json" in api404_r.headers.get("content-type", "")
                and a404.get("error", {}).get("code") == "NOT_FOUND"
                and set(a404["error"].keys()) == {"code", "message", "details", "requestId"}
                and a404["error"]["requestId"] == api404_r.headers.get("x-request-id")
            )

            # 5 接口真实冒烟
            f_ok = client.post(f"http://127.0.0.1:{port}/api/v1/fetch", json={"url": f"http://127.0.0.1:{port}/", "allowPrivate": True})
            ssrf = client.post(f"http://127.0.0.1:{port}/api/v1/fetch", json={"url": "http://127.0.0.1:18080/", "allowPrivate": False})
            zp = client.post(f"http://127.0.0.1:{port}/api/v1/files/parse", files={"file": ("site.zip", make_zip_bytes(), "application/zip")})
            zip_ok = False
            if zp.status_code == 200:
                zd = zp.json()
                res_list = zd.get("resources", [])
                if res_list:
                    r_get = client.get(f"http://127.0.0.1:{port}{res_list[0]['previewUrl']}")
                    zip_ok = r_get.status_code == 200 and len(r_get.content) == res_list[0]["byteSize"]
            im = client.post(
                f"http://127.0.0.1:{port}/api/v1/images/download",
                json={"items": [{"clientKey": "img1", "sourceType": "data", "dataUri": "data:image/png;base64,iVBORw0KGgo="}], "baseUrl": "", "allowPrivate": False},
            )
            im_ok = False
            if im.status_code == 200:
                item0 = im.json()["items"][0]
                if item0.get("status") == "ready" and item0.get("previewUrl"):
                    r_img = client.get(f"http://127.0.0.1:{port}{item0['previewUrl']}")
                    im_ok = r_img.status_code == 200 and len(r_img.content) == item0["byteSize"]
            ef = client.post(f"http://127.0.0.1:{port}/api/v1/files/parse", files={"file": ("empty.html", b"", "text/html")})
            ef_code = ef.json().get("error", {}).get("code") if ef.headers.get("content-type", "").startswith("application/json") else None
            smoke["fiveApis"] = {
                "fetchAllowPrivate200": f_ok.status_code == 200 and f_ok.json().get("sourceType") == "url",
                "ssrfBlocked403": ssrf.status_code == 403 and ssrf.json().get("error", {}).get("code") == "SSRF_BLOCKED",
                "zipParseAndResource200": zp.status_code == 200 and zip_ok,
                "imageDownloadAndResource200": im.status_code == 200 and im_ok,
                "emptyFile400": ef.status_code == 400 and ef_code == "INVALID_PARAMS" and ef.json()["error"]["details"].get("reason") == "EMPTY_FILE",
            }

            # 内存采样
            mem_out = subprocess.run(
                ["powershell", "-NoProfile", "-Command", f"(Get-Process -Id {entries[0][1]}).WorkingSet64 / 1MB"],
                capture_output=True, text=True, timeout=15, check=False,
            )
            try:
                ws_mb = round(float(mem_out.stdout.strip().splitlines()[0]), 2)
            except Exception:
                ws_mb = -1.0
            smoke["workingSetMB"] = ws_mb
            smoke["workingSetOk"] = 0 < ws_mb <= 150.0

            smoke["passed"] = bool(
                smoke["bindLoopbackOnly"] and smoke["healthHeadersOk"] and smoke["healthLatencyMs"] <= 200
                and smoke["spaOk"] and smoke["workingSetOk"] and all(smoke["fiveApis"].values())
            )
    finally:
        stop_tree(proc)
        fh.close()
        deadline = time.monotonic() + 5
        while time.monotonic() < deadline and listening_entries(port):
            time.sleep(0.2)
        smoke["releasedAfterStop"] = not listening_entries(port)
        smoke["passed"] = smoke["passed"] and smoke["releasedAfterStop"]

    s_log_text = s_log.read_text(encoding="utf-8", errors="replace")
    smoke["logHasExpectedRunningLine"] = f"http://127.0.0.1:{port}" in s_log_text
    smoke["logHasNoFalseNonLoopbackWarning"] = "非回环" not in s_log_text
    smoke["passed"] = smoke["passed"] and smoke["logHasExpectedRunningLine"] and smoke["logHasNoFalseNonLoopbackWarning"]
    report["checks"]["realPortSmoke"] = smoke
    ok = ok and smoke["passed"]

    # 7. 固定 18080 冲突不递增、不杀既有进程（只读核验在线服务，绝不停止它）
    before_180_pids = [pid for _, pid in listening_entries(18080)]
    before_18081 = listening_entries(18081)
    conflict_log = LOG_DIR / "09-port-18080-conflict.log"
    with open(conflict_log, "wb") as cfh:
        cp = subprocess.Popen([PY_EXE, "-m", "app"], cwd=str(SERVER), env=clean_w2m_env(), stdout=cfh, stderr=subprocess.STDOUT)
        try:
            rc = cp.wait(timeout=25)
        except subprocess.TimeoutExpired:
            stop_tree(cp)
            rc = -999
        cfh.flush()
    after_180_pids = [pid for _, pid in listening_entries(18080)]
    after_18081 = listening_entries(18081)
    c_text = conflict_log.read_text(encoding="utf-8", errors="replace")
    with httpx.Client(timeout=5.0, trust_env=False) as c:
        health_180_after = c.get("http://127.0.0.1:18080/api/v1/health").status_code == 200
        health_518_after = c.get("http://127.0.0.1:5180/api/v1/health").status_code == 200
        health_180_direct_5180 = c.get("http://127.0.0.1:5180/").status_code == 200
    conflict_ok = (
        rc not in (0, -999) and rc is not None
        and before_180_pids == after_180_pids and before_180_pids != []
        and before_18081 == [] and after_18081 == []
        and health_180_after and health_518_after and health_180_direct_5180
    )
    report["checks"]["port18080ConflictNoAutoIncrement"] = {
        "exitCode": rc,
        "listenerPidsBefore": before_180_pids,
        "listenerPidsAfter": after_180_pids,
        "port18081Untouched": before_18081 == [] and after_18081 == [],
        "logTail": c_text[-600:],
        "existing18080StillHealthy": health_180_after,
        "existing5180StillHealthy": health_518_after and health_180_direct_5180,
        "passed": conflict_ok,
    }
    ok = ok and conflict_ok

    # 8. 无残留测试 python -m app 子进程核查
    leftover = subprocess.run(
        ["powershell", "-NoProfile", "-Command", "Get-CimInstance Win32_Process | Where-Object { $_.CommandLine -like '*-m*app*' -and $_.Name -like 'python*' } | Select-Object -ExpandProperty ProcessId"],
        capture_output=True, text=True, timeout=20, check=False,
    )
    leftover_pids = [int(x) for x in leftover.stdout.split() if x.strip().isdigit()]
    report["checks"]["noLeftoverTestProcesses"] = {"leftoverPids": leftover_pids, "passed": leftover_pids == []}
    ok = ok and leftover_pids == []

    report["finishedAt"] = now_iso()
    report["allChecksPassed"] = ok
    out_path = EV_DIR / "m1-5d-r2-verification.json"
    out_path.write_text(json.dumps(report, ensure_ascii=False, indent=2), encoding="utf-8")
    print(f"ALL_PASSED={ok}")
    print(f"REPORT={out_path}")
    print("PYTEST_TAIL:", pytest_r["tail"][-200:].replace("\n", " "))
    print("SMOKE:", json.dumps({k: smoke.get(k) for k in ("port", "healthMs", "healthLatencyMs", "workingSetMB", "spaOk", "fiveApis", "passed")}, ensure_ascii=False))
    print("CONFLICT:", json.dumps(report["checks"]["port18080ConflictNoAutoIncrement"], ensure_ascii=False)[:600])
    return 0 if ok else 1


if __name__ == "__main__":
    raise SystemExit(main())
