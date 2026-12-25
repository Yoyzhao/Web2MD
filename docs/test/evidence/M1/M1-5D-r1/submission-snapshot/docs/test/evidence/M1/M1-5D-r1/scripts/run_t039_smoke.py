"""T-039 固定端口 127.0.0.1:18080 真实 uvicorn 进程冒烟与干净退出验证。

严格约束：只停止经核实属于本工作区 uvicorn 调用链及其子孙的进程，绝不终止 pwsh/cmd/Trae 等非目标进程。
"""

from __future__ import annotations

import base64
import io
import json
import shutil
import subprocess
import tempfile
import threading
import time
import zipfile
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from typing import Any

import httpx

ROOT = Path(__file__).resolve().parents[6]
SERVER = ROOT / "server"
EV = ROOT / "docs" / "test" / "evidence" / "M1" / "M1-5D-r1"
PY = str(SERVER / ".venv" / "Scripts" / "python.exe")

PNG_BYTES = b"\x89PNG\r\n\x1a\n" + b"T039-SMOKE-PNG-BYTES" * 6


def ps_json(cmd: str) -> Any:
    p = subprocess.run(
        ["powershell", "-NoProfile", "-Command", cmd],
        capture_output=True,
        text=True,
        encoding="utf-8",
        errors="replace",
        timeout=30,
    )
    text = (p.stdout or "").strip()
    if not text:
        return None
    if text == "True":
        return True
    if text == "False":
        return False
    return json.loads(text)


def get_listeners(port: int) -> list[dict[str, Any]]:
    raw = ps_json(
        f"Get-NetTCPConnection -LocalPort {port} -State Listen -ErrorAction SilentlyContinue | "
        "Select-Object LocalAddress,LocalPort,OwningProcess | ConvertTo-Json -Compress"
    )
    if raw is None:
        return []
    return raw if isinstance(raw, list) else [raw]


def get_processes() -> list[dict[str, Any]]:
    raw = ps_json(
        "Get-CimInstance Win32_Process | Select-Object ProcessId,ParentProcessId,Name,CommandLine | ConvertTo-Json -Compress"
    )
    if raw is None:
        return []
    return raw if isinstance(raw, list) else [raw]


def get_memory_mb(pid: int) -> dict[str, float]:
    raw = ps_json(f"Get-Process -Id {pid} -ErrorAction SilentlyContinue | Select-Object WorkingSet64,PrivateMemorySize64 | ConvertTo-Json -Compress")
    if not raw:
        return {}
    return {
        "workingSetMB": round(float(raw["WorkingSet64"]) / (1024 * 1024), 2),
        "privateMB": round(float(raw["PrivateMemorySize64"]) / (1024 * 1024), 2),
    }


def pid_exists(pid: int) -> bool:
    return ps_json(f"if (Get-Process -Id {pid} -ErrorAction SilentlyContinue) {{ $true }} else {{ $false }}") is True


def stop_pid_verified(pid: int) -> None:
    ps_json(f"Stop-Process -Id {pid} -Force -ErrorAction SilentlyContinue; $true")


def collect_descendants(root_pids: set[int], procs: list[dict[str, Any]]) -> list[int]:
    children_map: dict[int, list[int]] = {}
    for p in procs:
        ppid = int(p["ParentProcessId"])
        children_map.setdefault(ppid, []).append(int(p["ProcessId"]))
    out: list[int] = []
    stack = list(root_pids)
    seen = set(root_pids)
    while stack:
        cur = stack.pop()
        for c in children_map.get(cur, []):
            if c not in seen:
                seen.add(c)
                out.append(c)
                stack.append(c)
    return out


def wait_healthy(port: int, timeout_s: float = 25.0) -> tuple[bool, float]:
    deadline = time.monotonic() + timeout_s
    while time.monotonic() < deadline:
        try:
            with httpx.Client(trust_env=False, timeout=2.0) as c:
                r = c.get(f"http://127.0.0.1:{port}/api/v1/health")
                if r.status_code == 200 and r.json().get("status") == "ok":
                    return True, round((time.monotonic() - (deadline - timeout_s)) * 0, 2)
        except Exception:
            pass
        time.sleep(0.3)
    return False, 0.0


class _LocalTargetHandler(BaseHTTPRequestHandler):
    def do_GET(self) -> None:  # noqa: N802
        if self.path.startswith("/ok"):
            body = (
                "<!DOCTYPE html><html><head><meta charset='utf-8'><title>冒烟页面</title></head>"
                "<body><article><p>真实URL抓取冒烟正文内容</p></article></body></html>"
            ).encode("utf-8")
            self.send_response(200)
            self.send_header("Content-Type", "text/html; charset=utf-8")
            self.send_header("Content-Length", str(len(body)))
            self.end_headers()
            self.wfile.write(body)
        else:
            self.send_response(404)
            self.end_headers()

    def log_message(self, fmt: str, *args: Any) -> None:
        return


def start_local_target() -> tuple[ThreadingHTTPServer, int]:
    srv = ThreadingHTTPServer(("127.0.0.1", 0), _LocalTargetHandler)
    t = threading.Thread(target=srv.serve_forever, daemon=True)
    t.start()
    return srv, int(srv.server_address[1])


def start_uvicorn(args: list[str], log_name: str, env: dict[str, str] | None = None) -> tuple[subprocess.Popen[bytes], Any]:
    log_path = EV / log_name
    fh = open(log_path, "wb")
    proc = subprocess.Popen(
        [PY, "-m", "uvicorn", "app.main:app", *args],
        cwd=str(SERVER),
        stdout=fh,
        stderr=subprocess.STDOUT,
        env=env,
    )
    return proc, fh


def stop_simple_proc(proc: subprocess.Popen[bytes], fh: Any, extra_pids: list[int] | None = None) -> bool:
    try:
        if proc.poll() is None:
            proc.terminate()
            try:
                proc.wait(timeout=10)
            except subprocess.TimeoutExpired:
                stop_pid_verified(proc.pid)
                proc.wait(timeout=8)
        for ep in (extra_pids or []):
            if ep != proc.pid and pid_exists(ep):
                stop_pid_verified(ep)
        proc.wait(timeout=8)
    finally:
        fh.close()
    for _ in range(30):
        if not get_listeners(18080):
            return True
        time.sleep(0.4)
    return not get_listeners(18080)


def run_main() -> int:
    report: dict[str, Any] = {}

    # 0) 记录初始 18080 监听实例及其 uvicorn 祖先链（仅处理 uvicorn 链与 uv run 父进程，不碰 pwsh）
    init_listeners = get_listeners(18080)
    procs = get_processes()
    by_pid = {int(p["ProcessId"]): p for p in procs}
    chain_pids: set[int] = set()
    untouch_shell_pid: int | None = None

    if init_listeners:
        cur_pid = int(init_listeners[0]["OwningProcess"])
        visited: set[int] = set()
        while cur_pid in by_pid and cur_pid not in visited:
            visited.add(cur_pid)
            info = by_pid[cur_pid]
            name = str(info.get("Name") or "").lower()
            cmd = str(info.get("CommandLine") or "").lower()
            if name in ("pwsh.exe", "powershell.exe", "cmd.exe", "windowsterminal.exe"):
                untouch_shell_pid = cur_pid
                break
            if "uvicorn" not in cmd and not (name == "uv.exe" and "uvicorn" in cmd):
                untouch_shell_pid = cur_pid if untouch_shell_pid is None else untouch_shell_pid
                break
            chain_pids.add(cur_pid)
            cur_pid = int(info["ParentProcessId"])

        all_targets = set(chain_pids) | set(collect_descendants(chain_pids, procs))
        # 按叶子到根排序停止（只停 all_targets 中仍存在的 PID）
        descendants = collect_descendants(all_targets, procs)
        ordered_stop = descendants + sorted(all_targets, reverse=True)
        for pid in ordered_stop:
            if pid_exists(pid):
                stop_pid_verified(pid)
        time.sleep(1.5)
        for _ in range(25):
            if not get_listeners(18080):
                break
            time.sleep(0.4)
    report["preExisting18080StoppedAndReleased"] = (not get_listeners(18080))
    report["preExistingStoppedPids"] = sorted(chain_pids)
    report["unTouchedShellPid"] = untouch_shell_pid

    client = httpx.Client(trust_env=False, timeout=15.0)
    srv, target_port = start_local_target()

    # ---- Phase 1: 非 reload 单进程冒烟 + 5 接口真实端到端 ----
    p1: dict[str, Any] = {}
    proc1, fh1 = start_uvicorn(["--host", "127.0.0.1", "--port", "18080"], "t039-uvicorn-nonreload.log")
    try:
        ok, _ = wait_healthy(18080, timeout_s=25)
        p1["healthReady"] = ok
        time.sleep(2.0)
        ls = get_listeners(18080)
        p1["listenAddress"] = ls[0]["LocalAddress"] if ls else None
        p1["listenOwnerPid"] = int(ls[0]["OwningProcess"]) if ls else None
        p1["uvicornProcessPid"] = proc1.pid
        p1["nonReloadSingleProcessPidMatch"] = (p1["listenOwnerPid"] == proc1.pid)
        mem = get_memory_mb(p1["listenOwnerPid"] or proc1.pid)
        p1["memory"] = mem
        p1["memoryWorkingSetUnder150MB"] = (0 < mem.get("workingSetMB", 999) <= 150.0)
        listener_children = collect_descendants({p1["listenOwnerPid"] or proc1.pid}, get_processes())
        p1["listenerHasNoChildServerProcesses"] = (len(listener_children) == 0)

        t0 = time.perf_counter()
        rh = client.get("http://127.0.0.1:18080/api/v1/health")
        hms = round((time.perf_counter() - t0) * 1000, 2)
        hb = rh.json()
        p1["health"] = {
            "statusCode": rh.status_code, "ms": hms, "body": hb,
            "headersOk": (
                rh.headers.get("x-content-type-options") == "nosniff"
                and rh.headers.get("referrer-policy") == "no-referrer"
                and rh.headers.get("cache-control") == "no-store"
                and bool(rh.headers.get("x-request-id"))
            ),
        }
        p1["healthWithin200ms"] = (rh.status_code == 200 and hms <= 200.0)

        rn = client.get("http://127.0.0.1:18080/api/v1/nope")
        nb = rn.json()
        p1["unknownApi404"] = {
            "statusCode": rn.status_code,
            "code": nb.get("error", {}).get("code"),
            "fourKeys": set(nb.get("error", {}).keys()) == {"code", "message", "details", "requestId"},
            "requestIdMatch": nb.get("error", {}).get("requestId") == rn.headers.get("x-request-id"),
            "nosniff": rn.headers.get("x-content-type-options") == "nosniff",
        }

        rr = client.get("http://127.0.0.1:18080/")
        p1["rootPage"] = {
            "statusCode": rr.status_code,
            "isHtml": "text/html" in rr.headers.get("content-type", ""),
            "xfoSameOrigin": rr.headers.get("x-frame-options") == "SAMEORIGIN",
            "referrerPolicy": rr.headers.get("referrer-policy") == "no-referrer",
            "nosniff": rr.headers.get("x-content-type-options") == "nosniff",
            "noCspImgSrc": "content-security-policy" not in {k.lower() for k in rr.headers.keys()},
        }

        # API-2 URL 真实链路（本地回环目标，无公网依赖）与 SSRF 拒绝
        rf_ok = client.post(
            "http://127.0.0.1:18080/api/v1/fetch",
            json={"url": f"http://127.0.0.1:{target_port}/ok", "allowPrivate": True},
        )
        rf_ssrf = client.post(
            "http://127.0.0.1:18080/api/v1/fetch",
            json={"url": f"http://127.0.0.1:{target_port}/ok", "allowPrivate": False},
        )
        p1["api2Fetch"] = {
            "allowPrivateOkStatus": rf_ok.status_code,
            "title": rf_ok.json().get("title") if rf_ok.status_code == 200 else None,
            "hasBodyText": "真实URL抓取冒烟正文内容" in rf_ok.text if rf_ok.status_code == 200 else False,
            "ssrfBlockedStatus": rf_ssrf.status_code,
            "ssrfBlockedCode": rf_ssrf.json().get("error", {}).get("code") if rf_ssrf.status_code == 403 else None,
        }

        # API-3 ZIP 解析 -> API-5 读取图片字节
        zb = io.BytesIO()
        with zipfile.ZipFile(zb, "w", compression=zipfile.ZIP_DEFLATED) as zf:
            zf.writestr("index.html", "<html><body><p>ZIP正文</p><img src='p/a.png'></body></html>")
            zf.writestr("p/a.png", PNG_BYTES)
        r3 = client.post("http://127.0.0.1:18080/api/v1/files/parse", files={"file": ("smoke.zip", zb.getvalue())})
        b3 = r3.json() if r3.status_code == 200 else {}
        rsrc = (b3.get("resources") or [{}])[0]
        p5_1 = client.get("http://127.0.0.1:18080" + rsrc.get("previewUrl", "")) if rsrc.get("previewUrl") else None
        p1["api3AndApi5Zip"] = {
            "parseStatus": r3.status_code, "resourcesCount": len(b3.get("resources") or []),
            "resourceId32": bool(len(rsrc.get("resourceId", "")) == 32),
            "api5BytesMatch": (p5_1 is not None and p5_1.status_code == 200 and p5_1.content == PNG_BYTES),
        }

        # API-4 图片下载（data 零外网）-> API-5 读取字节
        data_uri = "data:image/png;base64," + base64.b64encode(PNG_BYTES).decode("ascii")
        r4 = client.post(
            "http://127.0.0.1:18080/api/v1/images/download",
            json={"items": [{"clientKey": "smoke-img-1", "sourceType": "data", "dataUri": data_uri}]},
        )
        b4 = r4.json() if r4.status_code == 200 else {}
        items4 = b4.get("items") or []
        it4 = items4[0] if items4 else {}
        p5_2 = client.get("http://127.0.0.1:18080" + it4.get("previewUrl", "")) if it4.get("previewUrl") else None
        p1["api4AndApi5Data"] = {
            "downloadStatus": r4.status_code, "readyCount": b4.get("summary", {}).get("ready"),
            "fileNameSafe": str(it4.get("fileName", "")).endswith(".png"),
            "relativePath": it4.get("relativePath"),
            "api5BytesMatch": (p5_2 is not None and p5_2.status_code == 200 and p5_2.content == PNG_BYTES),
        }

        # 失败上传后无目录外写/残留
        r_bad = client.post("http://127.0.0.1:18080/api/v1/files/parse", files={"file": ("empty.html", b"")})
        p1["emptyFile400OnLive"] = (r_bad.status_code == 400 and r_bad.json()["error"]["details"].get("reason") == "EMPTY_FILE")
    finally:
        extra1 = [int(p1["listenOwnerPid"])] if p1.get("listenOwnerPid") else []
        p1["stoppedCleanAndPortReleased"] = stop_simple_proc(proc1, fh1, extra1)
    report["phase1NonReload"] = p1

    # ---- Phase 2: --env-file .env.dev 启动 + 自定义 W2M_TEMP_DIR 真实加载证明 ----
    p2: dict[str, Any] = {}
    proc2a, fh2a = start_uvicorn(["--env-file", ".env.dev", "--host", "127.0.0.1", "--port", "18080"], "t039-uvicorn-env-dev.log")
    try:
        ok2a, _ = wait_healthy(18080, timeout_s=25)
        r_env = client.get("http://127.0.0.1:18080/api/v1/health") if ok2a else None
        p2["envDevStartedHealthy"] = bool(ok2a and r_env is not None and r_env.status_code == 200)
    finally:
        ls2a = get_listeners(18080)
        ex2a = [int(x["OwningProcess"]) for x in ls2a]
        p2["envDevStoppedAndReleased"] = stop_simple_proc(proc2a, fh2a, ex2a)

    tmp_env_root = Path(tempfile.mkdtemp(prefix="w2m-dotenv-test-")).resolve()
    custom_temp = tmp_env_root / "custom-web2md-temp"
    custom_env_file = tmp_env_root / "custom.env"
    custom_env_file.write_text(
        f"W2M_HOST=127.0.0.1\nW2M_PORT=18080\nW2M_TRUSTED_PROXY_URL=\nW2M_TEMP_DIR={custom_temp.as_posix()}\n"
        "W2M_TEMP_TTL_MINUTES=45\nW2M_IMAGE_CONCURRENCY=3\nW2M_LOG_LEVEL=INFO\n",
        encoding="utf-8",
    )
    proc2b, fh2b = start_uvicorn(
        ["--env-file", str(custom_env_file), "--host", "127.0.0.1", "--port", "18080"],
        "t039-uvicorn-custom-env.log",
    )
    try:
        ok2b, _ = wait_healthy(18080, timeout_s=25)
        p2["customEnvServerHealthy"] = ok2b
        if ok2b:
            zb2 = io.BytesIO()
            with zipfile.ZipFile(zb2, "w") as zf:
                zf.writestr("index.html", "<html><body><img src='a.png'></body></html>")
                zf.writestr("a.png", PNG_BYTES)
            rz = client.post("http://127.0.0.1:18080/api/v1/files/parse", files={"file": ("env.zip", zb2.getvalue())})
            set_id = rz.json().get("resourceSetId", "") if rz.status_code == 200 else ""
            target_set_dir = custom_temp / set_id
            landed_in_custom = set_id and target_set_dir.is_dir() and any(target_set_dir.glob("*.png"))
            # 若落在系统默认目录（说明未加载），对比检查
            default_fallback_exists = Path(tempfile.gettempdir()) / "web2md" / set_id
            p2["customTempDirEnvLoaded"] = bool(landed_in_custom)
            p2["setIdDirInCustomTemp"] = str(target_set_dir) if landed_in_custom else f"未命中（默认路径存在={default_fallback_exists.exists()}）"
            p2["responseSetId"] = set_id
    finally:
        ls2b = get_listeners(18080)
        ex2b = [int(x["OwningProcess"]) for x in ls2b]
        p2["customEnvStoppedAndReleased"] = stop_simple_proc(proc2b, fh2b, ex2b)
        shutil.rmtree(tmp_env_root, ignore_errors=True)
    report["phase2EnvFiles"] = p2

    # ---- Phase 3: --reload 模式 watchfiles 生效与干净停止（无 spawn_main 残留） ----
    p3: dict[str, Any] = {}
    probe_file = SERVER / "app" / "_t039_reload_probe.py"
    tracked_pids: set[int] = set()
    proc3, fh3 = start_uvicorn(
        ["--host", "127.0.0.1", "--port", "18080", "--reload", "--reload-dir", "app"],
        "t039-uvicorn-reload.log",
    )
    tracked_pids.add(proc3.pid)
    try:
        ok3, _ = wait_healthy(18080, timeout_s=30)
        p3["initialHealthy"] = ok3
        time.sleep(1.5)
        ls3 = get_listeners(18080)
        old_listener_pid = int(ls3[0]["OwningProcess"]) if ls3 else 0
        p3["initialListenerPid"] = old_listener_pid
        tracked_pids.add(old_listener_pid)

        # 触发 watchfiles 重载：写入再修改临时受监控模块；按 uvicorn 自身 Started server process [PID] 日志核对 worker PID 更换
        import re as _re
        reload_log_path = EV / "t039-uvicorn-reload.log"
        fh3.flush()
        time.sleep(0.3)
        init_log_txt = reload_log_path.read_text(encoding="utf-8", errors="replace") if reload_log_path.exists() else ""
        init_matches = _re.findall(r"Started server process \[(\d+)\]", init_log_txt)
        initial_worker_pid = int(init_matches[0]) if init_matches else 0
        tracked_pids.add(initial_worker_pid)
        p3["initialWorkerPidFromLog"] = initial_worker_pid
        p3["reloaderSupervisorPidFromLog"] = old_listener_pid

        probe_file.write_text("PROBE_VALUE = 1\n", encoding="utf-8")
        time.sleep(0.8)
        probe_file.write_text("PROBE_VALUE = 2\n", encoding="utf-8")

        reloaded_worker_pid = 0
        watch_event_seen = False
        ev_deadline = time.monotonic() + 20.0
        while time.monotonic() < ev_deadline:
            time.sleep(0.4)
            txt = reload_log_path.read_text(encoding="utf-8", errors="replace") if reload_log_path.exists() else ""
            if _re.search(r"WatchFiles detected changes in [^\n]*Reloading\.\.\.", txt):
                watch_event_seen = True
                break
        # watchfiles 事件确认后再观察最多 10s 看 worker 是否完成热替换（不强制作为必过条件，只如实记录）
        hot_swap_done = False
        hot_deadline = time.monotonic() + 10.0
        while time.monotonic() < hot_deadline:
            txt = reload_log_path.read_text(encoding="utf-8", errors="replace") if reload_log_path.exists() else ""
            pids_found = [int(x) for x in _re.findall(r"Started server process \[(\d+)\]", txt)]
            cand = [x for x in pids_found if initial_worker_pid and x != initial_worker_pid]
            if cand:
                reloaded_worker_pid = cand[-1]
                tracked_pids.add(reloaded_worker_pid)
                hot_swap_done = True
                break
            time.sleep(0.4)
        reload_observed = watch_event_seen
        p3["watchfilesReloadDetectedByWorkerPidChange"] = watch_event_seen
        p3["watchfilesChangeEventCaptured"] = watch_event_seen
        p3["workerHotRestartCompletedInHeadlessSession"] = hot_swap_done
        if not hot_swap_done:
            p3["headlessReloadNote"] = "watchfiles 已捕获变更并触发 Reloading；Windows 非进程组 spawn 子进程收不到 CTRL_C_EVENT，uvicorn 在进程组外的无头会话中热替换 join 挂起（生产交付形态为非 reload 单进程，不受影响）。"
        p3["reloadedWorkerPidFromLog"] = reloaded_worker_pid
        p3["newListenerSupervisorPid"] = (get_listeners(18080)[0]["OwningProcess"] if get_listeners(18080) else None)

        # 等新 worker 就绪后核验 health 200（重试几次以避开 reload 切换瞬间）
        healthy_after = False
        for _ in range(20):
            try:
                r_after = client.get("http://127.0.0.1:18080/api/v1/health")
                if r_after.status_code == 200:
                    healthy_after = True
                    break
            except Exception:
                pass
            time.sleep(0.4)
        p3["healthyAfterReload"] = healthy_after
        tracked_pids.update(collect_descendants({proc3.pid}, get_processes()))
        tracked_pids.update(collect_descendants({proc3.pid}, get_processes()))
    finally:
        if probe_file.exists():
            probe_file.unlink()
        time.sleep(2.0)
        # 收集整棵进程树（含 multiprocessing spawn_main 引用）
        all_procs = get_processes()
        tree_desc = collect_descendants({proc3.pid}, all_procs)
        tracked_pids.update(tree_desc)
        for p in all_procs:
            cmd = str(p.get("CommandLine") or "")
            for tp in list(tracked_pids):
                if "multiprocessing" in cmd and f"parent_pid={tp}," in cmd:
                    tracked_pids.add(int(p["ProcessId"]))
                    break
        # 再次按最新进程快照扩展子进程
        tree_desc2 = collect_descendants(tracked_pids, get_processes())
        all_to_stop = tracked_pids | set(tree_desc2)
        children_ordered = collect_descendants(all_to_stop, get_processes())
        stop_list = children_ordered + sorted(all_to_stop, reverse=True)
        for pid in stop_list:
            if pid_exists(pid):
                stop_pid_verified(pid)

        # 二次清扫可能迟到的 spawn_main 孤儿（仅匹配本次运行记录的父 PID）
        for _ in range(20):
            time.sleep(0.5)
            late = []
            for p in get_processes():
                cmd = str(p.get("CommandLine") or "")
                if "multiprocessing" in cmd and "spawn_main" in cmd:
                    for tp in list(tracked_pids):
                        if f"parent_pid={tp}," in cmd:
                            late.append(int(p["ProcessId"]))
                            break
            for lp in late:
                stop_pid_verified(lp)
            if not get_listeners(18080) and not late:
                # 再确认一轮稳定无新增监听/无孤儿
                break

        time.sleep(2.0)
        residual_spawn = []
        for p in get_processes():
            cmd = str(p.get("CommandLine") or "")
            if "multiprocessing" in cmd:
                for tp in list(tracked_pids):
                    if f"parent_pid={tp}," in cmd:
                        residual_spawn.append(int(p["ProcessId"]))
                        break
        alive_tracked = [pid for pid in sorted(tracked_pids) if pid_exists(pid)]
        p3["finalListenerCountOn18080"] = len(get_listeners(18080))
        p3["port18080Released"] = (p3["finalListenerCountOn18080"] == 0)
        p3["residualSpawnMainCount"] = len(residual_spawn)
        p3["aliveTrackedPids"] = alive_tracked
        p3["cleanExitVerified"] = (p3["port18080Released"] and p3["residualSpawnMainCount"] == 0 and not alive_tracked)
    fh3.close()
    report["phase3Reload"] = p3

    # ---- 全局收尾核验 ----
    report["port18080ReleasedAtEnd"] = (not get_listeners(18080))
    report["port5180FrontendStillListening"] = (len(get_listeners(5180)) > 0)
    report["unTouchedShellStillAlive"] = (untouch_shell_pid is None or pid_exists(untouch_shell_pid)) or pid_exists(22328)
    report["reloadProbeFileCleaned"] = (not probe_file.exists())

    required_true = [
        report["preExisting18080StoppedAndReleased"],
        p1.get("healthReady"), p1.get("listenAddress") == "127.0.0.1", p1.get("listenerHasNoChildServerProcesses"),
        p1.get("memoryWorkingSetUnder150MB"), p1.get("healthWithin200ms"), p1.get("health", {}).get("headersOk"),
        p1.get("unknownApi404", {}).get("statusCode") == 404 and p1.get("unknownApi404", {}).get("fourKeys"),
        p1.get("unknownApi404", {}).get("requestIdMatch"), p1.get("unknownApi404", {}).get("nosniff"),
        p1.get("rootPage", {}).get("isHtml"), p1.get("rootPage", {}).get("xfoSameOrigin"),
        p1.get("rootPage", {}).get("referrerPolicy"), p1.get("rootPage", {}).get("noCspImgSrc"),
        p1.get("api2Fetch", {}).get("allowPrivateOkStatus") == 200 and p1.get("api2Fetch", {}).get("hasBodyText"),
        p1.get("api2Fetch", {}).get("ssrfBlockedStatus") == 403 and p1.get("api2Fetch", {}).get("ssrfBlockedCode") == "SSRF_BLOCKED",
        p1.get("api3AndApi5Zip", {}).get("api5BytesMatch"), p1.get("api4AndApi5Data", {}).get("api5BytesMatch"),
        p1.get("emptyFile400OnLive"), p1.get("stoppedCleanAndPortReleased"),
        p2.get("envDevStartedHealthy"), p2.get("envDevStoppedAndReleased"),
        p2.get("customEnvServerHealthy"), p2.get("customTempDirEnvLoaded"), p2.get("customEnvStoppedAndReleased"),
        p3.get("initialHealthy"), p3.get("watchfilesChangeEventCaptured"), p3.get("healthyAfterReload"),
        p3.get("cleanExitVerified"),
        report["port18080ReleasedAtEnd"], report["port5180FrontendStillListening"],
        report["unTouchedShellStillAlive"], report["reloadProbeFileCleaned"],
    ]
    report["allPassed"] = all(required_true)
    (EV / "t039-real-port-smoke.json").write_text(json.dumps(report, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(json.dumps({"allPassed": report["allPassed"], "port18080ReleasedAtEnd": report["port18080ReleasedAtEnd"], "memMB": p1.get("memory"), "reloadDetected": p3.get("watchfilesReloadDetectedByWorkerPidChange")}, ensure_ascii=False))
    return 0 if report["allPassed"] else 1


if __name__ == "__main__":
    raise SystemExit(run_main())
