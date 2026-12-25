# -*- coding: utf-8 -*-
"""5B 真实 Chrome CDP 隔离无痕执行器（纯标准库，端口 0 动态分配，独立临时 user-data-dir）。"""
import json
import shutil
import sys
import tempfile
import time
import urllib.request
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from screenshot_cdp import MinimalWS, CHROME  # noqa: E402


class ChromeSession:
    def __init__(self, width=1440, height=900, timeout=90.0):
        self.width = width
        self.height = height
        self.timeout = timeout
        self.tmpdir = tempfile.mkdtemp(prefix="w2m-5b-incognito-")
        self.proc = None
        self.ws = None
        self.console_errors = []
        self.console_warnings = []
        self.page_exceptions = []
        self._port = None

    def __enter__(self):
        self.proc = __import__("subprocess").Popen(
            [
                CHROME,
                "--headless=new",
                "--incognito",
                "--disable-gpu",
                "--no-first-run",
                "--disable-extensions",
                "--disable-background-networking",
                "--no-default-browser-check",
                "--hide-scrollbars",
                "--force-prefers-reduced-motion",
                "--force-device-scale-factor=1",
                "--mute-audio",
                f"--window-size={self.width},{self.height}",
                "--remote-debugging-port=0",
                f"--user-data-dir={self.tmpdir}",
                "about:blank",
            ],
            stdout=__import__("subprocess").DEVNULL,
            stderr=__import__("subprocess").DEVNULL,
        )
        port_file = Path(self.tmpdir) / "DevToolsActivePort"
        for _ in range(120):
            if port_file.exists():
                lines = port_file.read_text(encoding="utf-8").strip().splitlines()
                if len(lines) >= 2 and lines[0].strip():
                    self._port = int(lines[0].strip())
                    break
            time.sleep(0.1)
        if not self._port:
            raise RuntimeError("Chrome DevToolsActivePort not ready")

        targets = json.loads(urllib.request.urlopen(f"http://127.0.0.1:{self._port}/json/list", timeout=5).read().decode("utf-8"))
        page_t = next(t for t in targets if t.get("type") == "page")
        self.ws = MinimalWS(page_t["webSocketDebuggerUrl"])
        self.ws.call("Page.enable")
        self.ws.call("Runtime.enable")
        self.ws.call("Emulation.setDeviceMetricsOverride", {
            "width": self.width, "height": self.height, "deviceScaleFactor": 1, "mobile": False,
        })
        return self

    def _pump_events(self, msg):
        method = msg.get("method")
        params = msg.get("params", {})
        if method == "Runtime.exceptionThrown":
            self.page_exceptions.append(params.get("exceptionDetails", {}))
        elif method == "Runtime.consoleAPICalled":
            ctype = params.get("type")
            args = [a.get("value", a.get("description", "")) for a in params.get("args", [])]
            if ctype == "error":
                self.console_errors.append(args)
            elif ctype == "warning":
                self.console_warnings.append(args)

    def call(self, method, params=None, timeout=None):
        self.ws._id += 1
        mid = self.ws._id
        self.ws.send_text(json.dumps({"id": mid, "method": method, "params": params or {}}))
        self.ws.sock.settimeout(timeout or self.timeout)
        while True:
            raw = self.ws.recv_text()
            msg = json.loads(raw)
            if msg.get("id") == mid:
                return msg
            self._pump_events(msg)

    def drain_events(self, wait_s=0.05):
        end = time.time() + wait_s
        self.ws.sock.settimeout(0.05)
        while time.time() < end:
            try:
                raw = self.ws.recv_text()
                self._pump_events(json.loads(raw))
            except Exception:
                break
        self.ws.sock.settimeout(self.timeout)

    def navigate(self, url, wait_s=0.9):
        self.call("Page.navigate", {"url": url})
        time.sleep(wait_s)
        self.drain_events(0.05)

    def eval(self, expression, timeout=None):
        r = self.call("Runtime.evaluate", {
            "expression": expression,
            "awaitPromise": True,
            "returnByValue": True,
        }, timeout=timeout or self.timeout)
        res = r.get("result", {})
        if "exceptionDetails" in res:
            raise RuntimeError("JS evaluation exception: " + json.dumps(res["exceptionDetails"], ensure_ascii=False)[:1200])
        return res.get("result", {}).get("value")

    def screenshot(self, out_path):
        r = self.call("Page.captureScreenshot", {"format": "png", "captureBeyondViewport": False, "fromSurface": True}, timeout=30)
        data = r.get("result", {}).get("data")
        if not data:
            raise RuntimeError("captureScreenshot returned empty data")
        import base64
        p = Path(out_path)
        p.parent.mkdir(parents=True, exist_ok=True)
        p.write_bytes(base64.b64decode(data))
        return str(p)

    def press_key(self, key, code=None, vk=27):
        base = {"key": key, "code": code or key, "windowsVirtualKeyCode": vk, "nativeVirtualKeyCode": vk}
        self.call("Input.dispatchKeyEvent", dict(base, type="rawKeyDown"))
        self.call("Input.dispatchKeyEvent", dict(base, type="keyUp"))
        time.sleep(0.05)
        self.drain_events(0.03)

    def set_viewport(self, width, height):
        self.width, self.height = width, height
        self.call("Emulation.setDeviceMetricsOverride", {
            "width": width, "height": height, "deviceScaleFactor": 1, "mobile": False,
        })
        time.sleep(0.15)

    def __exit__(self, exc_type, exc, tb):
        try:
            if self.ws:
                self.ws.close()
        finally:
            if self.proc:
                try:
                    self.proc.terminate()
                    self.proc.wait(timeout=6)
                except Exception:
                    try:
                        self.proc.kill()
                    except Exception:
                        pass
            shutil.rmtree(self.tmpdir, ignore_errors=True)
