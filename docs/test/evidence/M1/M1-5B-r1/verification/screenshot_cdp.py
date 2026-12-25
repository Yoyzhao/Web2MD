# -*- coding: utf-8 -*-
"""
纯标准库 CDP WebSocket 截图工具（无第三方依赖）：
用法：python -B screenshot_cdp.py <url> <out_prefix> <W1xH1,W2xH2,...> [waitSeconds] [evalJsFile]
每个视口独立启动一次临时隔离 Chrome（全新 user-data-dir），等 load 后真实等待再截图。
"""
import base64
import hashlib
import json
import os
import shutil
import socket
import struct
import subprocess
import sys
import tempfile
import time
import urllib.request
from pathlib import Path
from urllib.parse import urlparse

CHROME = r"C:\Program Files\Google\Chrome\Application\chrome.exe"


class MinimalWS:
    def __init__(self, ws_url: str):
        u = urlparse(ws_url)
        self.sock = socket.create_connection((u.hostname, u.port), timeout=20)
        path = u.path or "/"
        key = base64.b64encode(os.urandom(16)).decode()
        req = (
            f"GET {path} HTTP/1.1\r\n"
            f"Host: {u.hostname}:{u.port}\r\n"
            "Upgrade: websocket\r\n"
            "Connection: Upgrade\r\n"
            f"Sec-WebSocket-Key: {key}\r\n"
            "Sec-WebSocket-Version: 13\r\n\r\n"
        )
        self.sock.sendall(req.encode("ascii"))
        buf = b""
        while b"\r\n\r\n" not in buf:
            chunk = self.sock.recv(4096)
            if not chunk:
                raise RuntimeError("WS handshake closed early")
            buf += chunk
        if b"101" not in buf.split(b"\r\n", 1)[0]:
            raise RuntimeError("WS handshake failed: " + buf.decode("latin1", "ignore")[:120])
        self._left = buf.split(b"\r\n\r\n", 1)[1]
        self._id = 0

    def _read_exact(self, n: int) -> bytes:
        while len(self._left) < n:
            chunk = self.sock.recv(65536)
            if not chunk:
                raise RuntimeError("WS socket closed")
            self._left += chunk
        out, self._left = self._left[:n], self._left[n:]
        return out

    def send_text(self, text: str):
        data = text.encode("utf-8")
        header = bytearray([0x81])
        n = len(data)
        if n < 126:
            header.append(0x80 | n)
        elif n < 65536:
            header.append(0x80 | 126)
            header.extend(struct.pack("!H", n))
        else:
            header.append(0x80 | 127)
            header.extend(struct.pack("!Q", n))
        mask = os.urandom(4)
        header.extend(mask)
        masked = bytes(b ^ mask[i % 4] for i, b in enumerate(data))
        self.sock.sendall(bytes(header) + masked)

    def recv_text(self) -> str:
        payload = bytearray()
        while True:
            b1, b2 = self._read_exact(2)
            fin = b1 & 0x80
            opcode = b1 & 0x0F
            masked = b2 & 0x80
            length = b2 & 0x7F
            if length == 126:
                length = struct.unpack("!H", self._read_exact(2))[0]
            elif length == 127:
                length = struct.unpack("!Q", self._read_exact(8))[0]
            mask_key = self._read_exact(4) if masked else None
            body = self._read_exact(length)
            if mask_key:
                body = bytes(x ^ mask_key[i % 4] for i, x in enumerate(body))
            if opcode == 0x9:  # ping -> pong
                continue
            if opcode in (0x1, 0x2, 0x0):
                payload.extend(body)
            if fin:
                break
        return payload.decode("utf-8", "ignore")

    def call(self, method: str, params: dict | None = None, timeout: float = 25.0) -> dict:
        self._id += 1
        mid = self._id
        self.send_text(json.dumps({"id": mid, "method": method, "params": params or {}}))
        self.sock.settimeout(timeout)
        while True:
            msg = json.loads(self.recv_text())
            if msg.get("id") == mid:
                return msg

    def close(self):
        try:
            self.sock.close()
        except Exception:
            pass


def capture(url: str, out_prefix: str, width: int, height: int, wait_s: float, eval_js: str | None, pre_js: str | None):
    tmpdir = tempfile.mkdtemp(prefix="w2m-cdp-profile-")
    proc = None
    ws = None
    try:
        proc = subprocess.Popen(
            [
                CHROME, "--headless=new", "--disable-gpu", "--no-first-run",
                "--disable-extensions", "--no-default-browser-check",
                "--hide-scrollbars", "--force-device-scale-factor=1",
                "--force-prefers-reduced-motion", "--mute-audio",
                f"--window-size={width},{height}",
                "--remote-debugging-port=0",
                f"--user-data-dir={tmpdir}",
                "about:blank",
            ],
            stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL,
        )
        port_file = Path(tmpdir) / "DevToolsActivePort"
        for _ in range(100):
            if port_file.exists():
                lines = port_file.read_text(encoding="utf-8").strip().splitlines()
                if len(lines) >= 2 and lines[0].strip():
                    port = int(lines[0].strip())
                    break
            time.sleep(0.1)
        else:
            raise RuntimeError("Chrome DevToolsActivePort not ready")

        # 优先找到 page 类型 target
        targets = json.loads(urllib.request.urlopen(f"http://127.0.0.1:{port}/json/list", timeout=5).read().decode("utf-8"))
        page_t = next(t for t in targets if t.get("type") == "page")
        ws = MinimalWS(page_t["webSocketDebuggerUrl"])
        ws.call("Page.enable")
        ws.call("Runtime.enable")
        ws.call("Emulation.setDeviceMetricsOverride", {"width": width, "height": height, "deviceScaleFactor": 1, "mobile": False})
        ws.call("Page.navigate", {"url": url})
        time.sleep(wait_s)
        if pre_js:
            r = ws.call("Runtime.evaluate", {"expression": pre_js, "awaitPromise": True, "returnByValue": True})
            val = (r.get("result", {}).get("result", {}) or {}).get("value")
            print(f"PRE[{Path(out_prefix).name}-{width}x{height}]: {json.dumps(val, ensure_ascii=False)[:700]}")
            time.sleep(0.3)
        if eval_js:
            r = ws.call("Runtime.evaluate", {"expression": eval_js, "returnByValue": True})
            val = (r.get("result", {}).get("result", {}) or {}).get("value")
            print(f"EVAL[{Path(out_prefix).name}-{width}x{height}]: {json.dumps(val, ensure_ascii=False)[:300]}")
        shot = ws.call("Page.captureScreenshot", {"format": "png", "captureBeyondViewport": False, "fromSurface": True}, timeout=30)
        data = shot.get("result", {}).get("data")
        if not data:
            raise RuntimeError("captureScreenshot returned no data: " + json.dumps(shot)[:200])
        out_path = Path(f"{out_prefix}-{width}x{height}.png")
        out_path.parent.mkdir(parents=True, exist_ok=True)
        out_path.write_bytes(base64.b64decode(data))
        print(f"SAVED {out_path} ({out_path.stat().st_size} bytes)")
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


if __name__ == "__main__":
    u = sys.argv[1]
    prefix = sys.argv[2]
    sizes = sys.argv[3].split(",")
    w_s = float(sys.argv[4]) if len(sys.argv) > 4 else 1.0
    pre = Path(sys.argv[5]).read_text(encoding="utf-8") if len(sys.argv) > 5 and sys.argv[5] != "-" else None
    ev = sys.argv[6] if len(sys.argv) > 6 else None
    for s in sizes:
        w, h = [int(x) for x in s.lower().split("x")]
        capture(u, prefix, w, h, w_s, ev, pre)
