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

js = Path(r"E:\Desktop\Workspace2\Web2MD\docs\test\evidence\M1\M1-5A-r2\verification\trace_three_failures.js").read_text(encoding="utf-8")
tmpdir = tempfile.mkdtemp(prefix="w2m-trace-")
proc = ws = None
try:
    proc = subprocess.Popen([CHROME, "--headless=new", "--disable-gpu", "--no-first-run", "--disable-extensions",
                             f"--user-data-dir={tmpdir}", "--remote-debugging-port=0", "about:blank"], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    pf = Path(tmpdir) / "DevToolsActivePort"
    for _ in range(100):
        if pf.exists():
            ls = pf.read_text().strip().splitlines()
            if len(ls) >= 2 and ls[0]:
                port = int(ls[0]); break
        time.sleep(0.1)
    t = next(x for x in json.loads(urllib.request.urlopen(f"http://127.0.0.1:{port}/json/list").read().decode()) if x["type"] == "page")
    ws = MinimalWS(t["webSocketDebuggerUrl"])
    ws.call("Page.enable"); ws.call("Runtime.enable")
    ws.call("Emulation.setDeviceMetricsOverride", {"width": 1440, "height": 900, "deviceScaleFactor": 1, "mobile": False})
    ws.call("Page.navigate", {"url": "file:///e:/Desktop/Workspace2/Web2MD/docs/prototype/index.html"})
    time.sleep(1.0)
    r = ws.call("Runtime.evaluate", {"expression": js, "awaitPromise": True, "returnByValue": True}, timeout=30)
    print(json.dumps(r["result"]["result"].get("value"), ensure_ascii=False, indent=2))
finally:
    if ws: ws.close()
    if proc:
        proc.terminate()
    shutil.rmtree(tmpdir, ignore_errors=True)
