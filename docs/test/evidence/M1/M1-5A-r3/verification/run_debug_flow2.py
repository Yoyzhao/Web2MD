# -*- coding: utf-8 -*-
"""r3 flow2 诊断运行器：在隔离 Chrome 中执行 debug_flow2_r3.js 并打印结果。"""
import json
import shutil
import subprocess
import tempfile
import time
import urllib.request
from pathlib import Path

import sys
sys.path.insert(0, str(Path(__file__).resolve().parent))
from screenshot_cdp import MinimalWS, CHROME

ROOT = Path(r"E:\Desktop\Workspace2\Web2MD")
TEST_JS = (ROOT / "docs/test/evidence/M1/M1-5A-r3/verification/debug_flow2_r3.js").read_text(encoding="utf-8")

tmpdir = tempfile.mkdtemp(prefix="w2m-debug-cdp-")
proc = ws = None
try:
    proc = subprocess.Popen(
        [CHROME, "--headless=new", "--disable-gpu", "--no-first-run", "--disable-extensions",
         "--hide-scrollbars", "--force-device-scale-factor=1", "--remote-debugging-port=0",
         f"--user-data-dir={tmpdir}", "about:blank"],
        stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL,
    )
    pf = Path(tmpdir) / "DevToolsActivePort"
    for _ in range(100):
        if pf.exists():
            ls = pf.read_text(encoding="utf-8").strip().splitlines()
            if len(ls) >= 2 and ls[0].strip():
                port = int(ls[0].strip())
                break
        time.sleep(0.1)
    else:
        raise RuntimeError("DevTools port not ready")

    targets = json.loads(urllib.request.urlopen(f"http://127.0.0.1:{port}/json/list", timeout=5).read().decode("utf-8"))
    page_t = next(t for t in targets if t.get("type") == "page")
    ws = MinimalWS(page_t["webSocketDebuggerUrl"])
    ws.call("Page.enable")
    ws.call("Runtime.enable")
    ws.call("Emulation.setDeviceMetricsOverride", {"width": 1440, "height": 900, "deviceScaleFactor": 1, "mobile": False})
    ws.call("Page.navigate", {"url": "file:///e:/Desktop/Workspace2/Web2MD/docs/prototype/index.html"})
    time.sleep(1.0)
    r = ws.call("Runtime.evaluate", {"expression": TEST_JS, "awaitPromise": True, "returnByValue": True}, timeout=90)
    if "exceptionDetails" in r.get("result", {}):
        raise RuntimeError("debug threw: " + json.dumps(r["result"]["exceptionDetails"], ensure_ascii=False)[:900])
    print(json.dumps(r["result"]["result"].get("value"), ensure_ascii=False, indent=2))
finally:
    if ws:
        ws.close()
    if proc:
        proc.terminate()
        try:
            proc.wait(timeout=5)
        except Exception:
            proc.kill()
    shutil.rmtree(tmpdir, ignore_errors=True)
