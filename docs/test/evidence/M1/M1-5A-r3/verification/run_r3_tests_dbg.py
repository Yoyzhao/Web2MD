# -*- coding: utf-8 -*-
"""在干净隔离 Chrome（临时独立 profile）中通过 CDP 执行完整 PRD 6.3 五条流程测试并落盘完整 JSON。"""
import json
import shutil
import subprocess
import sys
import tempfile
import time
import urllib.request
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from screenshot_cdp import MinimalWS, CHROME

ROOT = Path(r"E:\Desktop\Workspace2\Web2MD")
TEST_JS = (ROOT / "docs/test/evidence/M1/M1-5A-r3/verification/r3_full_flow_test_dbg.js").read_text(encoding="utf-8")
OUT_JSON = ROOT / "docs/test/evidence/M1/M1-5A-r3/verification/debug-flow2-results.json"

tmpdir = tempfile.mkdtemp(prefix="w2m-test-cdp-")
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
    # 开启异常收集
    ws.call("Emulation.setDeviceMetricsOverride", {"width": 1440, "height": 900, "deviceScaleFactor": 1, "mobile": False})
    ws.call("Page.navigate", {"url": "file:///e:/Desktop/Workspace2/Web2MD/docs/prototype/index.html"})
    time.sleep(1.0)

    # 先清空页面自带 console 错误缓存（若有）
    r = ws.call("Runtime.evaluate", {"expression": TEST_JS, "awaitPromise": True, "returnByValue": True}, timeout=90)
    # 再收集 console 日志错误（通过 Log/Runtime 事件已推送，这里用 performance/外部检查补充）
    if "exceptionDetails" in r.get("result", {}):
        raise RuntimeError("Test script threw exception: " + json.dumps(r["result"]["exceptionDetails"], ensure_ascii=False)[:800])
    val = r["result"]["result"].get("value")
    if not val:
        raise RuntimeError("Empty result value: " + json.dumps(r)[:500])

    OUT_JSON.write_text(json.dumps(val, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(json.dumps(val["summary"], ensure_ascii=False, indent=2))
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


