"""Web2MD 步骤 6 前后端整合验证用本机可控 HTTP 测试站。

仅绑定 127.0.0.1 动态端口，零外部依赖，供真实后端 (18080) 与无痕 Chrome 访问：
- URL 抓取：标准文章、GBK 未声明 charset、SPA 空壳、多级重定向、重定向到恒拒内网、PDF、HTTP 403、慢滴漏流；
- 图片下载：正常 PNG、无后缀 wx_fmt=jpeg、同名不同 query、防盗链 403+Referer 放行、持续 403、HTML 假图、
  快速/慢速图片（取消子批用）、可通过 /__control 动态切换 403/200 的失败重试图；
- 观测计数：/__stats 返回各路径请求次数、Referer 与慢流上游连接被关闭（写失败/重置）的耗时记录，/__reset 清零。

启动：python tests/e2e/localFixtureServer.py --state-file <json路径>
"""

from __future__ import annotations

import argparse
import base64
import json
import os
import struct
import threading
import time
import zlib
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import parse_qs, urlparse


def make_png(r: int, g: int, b: int, size: int = 8) -> bytes:
    """生成真实可被浏览器解码的 size×size RGB PNG（CRC 由 zlib 计算）。"""

    def chunk(tag: bytes, data: bytes) -> bytes:
        return struct.pack(">I", len(data)) + tag + data + struct.pack(">I", zlib.crc32(tag + data) & 0xFFFFFFFF)

    ihdr = struct.pack(">IIBBBBB", size, size, 8, 2, 0, 0, 0)
    row = bytes([0]) + bytes([r, g, b]) * size
    raw = row * size
    return (
        b"\x89PNG\r\n\x1a\n"
        + chunk(b"IHDR", ihdr)
        + chunk(b"IDAT", zlib.compress(raw))
        + chunk(b"IEND", b"")
    )


JPEG_1X1 = base64.b64decode(
    "/9j/4AAQSkZJRgABAQEAYABgAAD/2wBDAAgGBgcGBQgHBwcJCQgKDBQNDAsLDBkSEw8UHRofHh0aHBwgJC4nICIsIxwcKDcpLDAxNDQ0Hyc5PTgyPC4zNDL/"
    "wAALCAABAAEBAREA/8QAFAABAAAAAAAAAAAAAAAAAAAACf/EABQQAQAAAAAAAAAAAAAAAAAAAAD/2gAIAQEAAD8AKp//2Q=="
)

def load_jpeg_fixture() -> bytes:
    p = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", ".artifacts", "wx-photo.jpg")
    if os.path.isfile(p):
        try:
            with open(p, "rb") as f:
                b = f.read()
            if b.startswith(b"\xff\xd8\xff") and len(b) > 200:
                return b
        except OSError:
            pass
    return JPEG_1X1


JPEG_BYTES = load_jpeg_fixture()

LOCK = threading.Lock()
REQUESTS: list[dict] = []
SLOW_DISCONNECTS: list[dict] = []
CONTROLS: dict[str, str] = {"retry-flaky": "fail"}

PALETTE = [
    (220, 38, 38),
    (22, 163, 74),
    (37, 99, 235),
    (202, 138, 4),
    (147, 51, 234),
    (13, 148, 136),
    (234, 88, 12),
    (79, 70, 229),
    (190, 24, 93),
    (75, 85, 99),
    (16, 185, 129),
    (245, 158, 11),
]


def article_html(port: int) -> str:
    paras = "".join(
        f"<p>第 {i} 段：Web2MD 北极星准则是把网页上我想要的主要内容不缺失、不重复地转化保存下来，导出无死链。"
        f"本段为可重复的确定性正文内容标记 P{i:02d}，用于验证智能正文提取与对比预览。</p>"
        for i in range(1, 9)
    )
    return f"""<!DOCTYPE html>
<html lang="zh-CN">
<head>
<meta charset="utf-8">
<title>Web2MD 本机可控标准文章</title>
<meta name="author" content="LocalFixture">
<link rel="stylesheet" href="/static/style.css">
</head>
<body>
<nav>导航 首页 分类 标签 登录 注册</nav>
<aside>侧栏推广 广告横幅 相关推荐</aside>
<article>
<h1>Web2MD 本机可控标准文章</h1>
{paras}
<pre><code class="language-python">def hello_w2m():
    return "不缺失不重复"</code></pre>
<table><thead><tr><th>项目</th><th>指标</th></tr></thead><tbody><tr><td>完整度</td><td>100%</td></tr><tr><td>重复率</td><td>0%</td></tr></tbody></table>
<figure><img src="/img/pic1.png" alt="正文配图一"><figcaption>图一说明</figcaption></figure>
<p><a href="./guide.html">相关阅读指南</a></p>
</article>
<footer>页脚版权信息 备案号 友情链接</footer>
</body>
</html>"""


def rich_file_html(port: int) -> str:
    paras = "".join(
        f"<p>文件导入正文第 {i} 段：验证浏览器另存网页后内容不缺失、不重复地转为 Markdown，包含相对链接与包内图片。</p>"
        for i in range(1, 7)
    )
    return f"""<!DOCTYPE html>
<html lang="zh-CN">
<head>
<meta charset="utf-8">
<title>包内资源富文本测试页</title>
<link rel="canonical" href="https://blog.example.com/posts/rich-package">
<style>.hero-img {{ border: 1px solid #ccc; }} .tip {{ color: #333; }}</style>
</head>
<body>
<nav>顶部导航广告</nav>
<article>
<h1>包内资源富文本测试页</h1>
{paras}
<p><img class="hero-img" src="./pic-a.png" alt="内嵌图A"> 图A后文字</p>
<p><img src="pic-b.png" data-src="pic-b.png" alt="内嵌图B"> 图B后文字</p>
<p><img src="https://img.example.com/remote-pic.jpg" alt="远程在线图"> 远程图后文字</p>
<p><a href="./chapter2.html">第二章相对链接</a> 与 <a href="/root-path.html">根路径链接</a></p>
</article>
</body>
</html>"""


def gbk_html() -> bytes:
    paras = "".join(
        f"<p>中文编码测试第 {i} 段：确认简体中文不缺失、不重复且无乱码，标点符号与数字 12345 完整保留。</p>"
        for i in range(1, 8)
    )
    s = f"""<!DOCTYPE html><html><head><title>GBK编码未声明测试页</title></head><body><article><h1>GBK编码中文测试文章</h1>{paras}</article></body></html>"""
    return s.encode("gbk")


class Handler(BaseHTTPRequestHandler):
    protocol_version = "HTTP/1.1"
    server_version = "W2MFixture/1.0"

    def log_message(self, fmt: str, *args: object) -> None:
        # 静默常规访问日志，统一写内存统计
        return

    def _record(self, parsed_path: str) -> None:
        with LOCK:
            REQUESTS.append(
                {
                    "path": parsed_path,
                    "rawPath": self.path,
                    "method": self.command,
                    "referer": self.headers.get("Referer", ""),
                    "ua": self.headers.get("User-Agent", ""),
                    "time": round(time.time(), 3),
                }
            )

    def _send_bytes(self, status: int, body: bytes, content_type: str, extra_headers: dict[str, str] | None = None) -> None:
        self.send_response(status)
        self.send_header("Content-Type", content_type)
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Cache-Control", "no-store")
        if extra_headers:
            for k, v in extra_headers.items():
                self.send_header(k, v)
        self.end_headers()
        if self.command != "HEAD":
            self.wfile.write(body)
            self.wfile.flush()

    def _send_json(self, obj: object, status: int = 200) -> None:
        self._send_bytes(status, json.dumps(obj, ensure_ascii=False).encode("utf-8"), "application/json; charset=utf-8")

    def do_POST(self) -> None:  # noqa: N802
        length = int(self.headers.get("Content-Length", "0") or "0")
        raw = self.rfile.read(length) if length > 0 else b""
        parsed = urlparse(self.path)
        path = parsed.path
        if path == "/__reset":
            with LOCK:
                REQUESTS.clear()
                SLOW_DISCONNECTS.clear()
            self._send_json({"ok": True})
            return
        if path == "/__control":
            data = json.loads(raw.decode("utf-8") or "{}")
            with LOCK:
                CONTROLS.update({str(k): str(v) for k, v in data.items()})
            self._send_json({"ok": True, "controls": CONTROLS})
            return
        self._record(path)
        self._send_json({"error": "not found"}, 404)

    def do_GET(self) -> None:  # noqa: N802
        parsed = urlparse(self.path)
        path = parsed.path
        qs = parse_qs(parsed.query)
        port = self.server.server_address[1]

        if path == "/__health":
            self._send_json({"ok": True, "port": port})
            return
        if path == "/__stats":
            with LOCK:
                self._send_json(
                    {
                        "total": len(REQUESTS),
                        "requests": list(REQUESTS),
                        "slowDisconnects": list(SLOW_DISCONNECTS),
                        "controls": dict(CONTROLS),
                    }
                )
            return

        # 统计所有业务请求（含图片，供零外网/零目标连接断言）
        self._record(path)

        if path == "/article":
            self._send_bytes(200, article_html(port).encode("utf-8"), "text/html; charset=utf-8")
            return

        if path == "/rich-page":
            paras = "".join(
                f"<p>富资源测试页第 {i} 段：包含真实内嵌图片、外部样式表与正文链接，供 Chrome 原生另存为 MHTML 与打包 ZIP 使用。</p>"
                for i in range(1, 9)
            )
            html = f"""<!DOCTYPE html>
<html lang="zh-CN"><head><meta charset="utf-8"><title>Chrome另存富资源文章页</title>
<link rel="stylesheet" href="http://127.0.0.1:{port}/static/style.css">
</head><body><article><h1>Chrome另存富资源文章页</h1>{paras}
<p><img src="http://127.0.0.1:{port}/img/pic1.png" alt="真实配图一" width="8" height="8"> 配图一说明文字</p>
<p><img src="http://127.0.0.1:{port}/img/pic2.png" alt="真实配图二" width="8" height="8"> 配图二说明文字</p>
<p><a href="https://blog.example.com/posts/chapter2">原站第二章链接</a></p>
</article></body></html>"""
            self._send_bytes(200, html.encode("utf-8"), "text/html; charset=utf-8")
            return

        if path == "/gbk-undeclared":
            # 故意不带 charset，也不带 meta charset，验证自动嗅探 gb18030
            self._send_bytes(200, gbk_html(), "text/html")
            return

        if path == "/spa-shell":
            scripts = "".join(f'<script src="/static/chunk-{i}.js"></script>' for i in range(6))
            html = f"<!DOCTYPE html><html><head><meta charset=\"utf-8\"><title>SPA</title></head><body><div id=\"root\"></div>{scripts}</body></html>"
            self._send_bytes(200, html.encode("utf-8"), "text/html; charset=utf-8")
            return

        if path.startswith("/img-page/"):
            scenario = path[len("/img-page/"):]
            B = f"http://127.0.0.1:{port}"
            img_urls: list[str] = []
            if scenario == "basic3":
                img_urls = [f"{B}/img/pic1.png", f"{B}/img/0?wx_fmt=jpeg", f"{B}/img/pic2.png"]
            elif scenario == "dedupe":
                img_urls = [f"{B}/img/pic1.png"] * 5 + [f"{B}/img/same-name.png?v=1", f"{B}/img/same-name.png?v=2"]
            elif scenario == "fake":
                img_urls = [f"{B}/img/pic1.png", f"{B}/img/fake.png"]
            elif scenario == "internal":
                img_urls = [f"{B}/img/pic1.png", f"{B}/img/pic2.png"]
            elif scenario == "cancel20":
                img_urls = [f"{B}/img/fast/{i}.png" for i in range(10)] + [f"{B}/img/slow/{i}.png" for i in range(10)]
            elif scenario == "partial3":
                img_urls = [f"{B}/img/fast/{i}.png" for i in range(7)] + [f"{B}/img/retry-flaky.png?k={i}" for i in range(3)]
            elif scenario == "remove-test":
                img_urls = [f"{B}/img/pic1.png", f"{B}/img/fake.png?rm={int(time.time()*1000)%1000000}a", f"{B}/img/fake.png?rm={int(time.time()*1000)%1000000}b"]
            elif scenario == "hotlink":
                img_urls = [f"{B}/img/hotlink", f"{B}/img/hotlink403"]
            elif scenario == "ttl3":
                img_urls = [f"{B}/img/pic1.png", f"{B}/img/pic2.png", f"{B}/img/retry-flaky.png"]
            elif scenario == "two-ok-one-fail":
                img_urls = [f"{B}/img/pic1.png", f"{B}/img/pic2.png", f"{B}/img/fake.png?tag={int(time.time()*1000)%1000000}"]
            elif scenario == "data-img":
                data_uri = "data:image/png;base64," + base64.b64encode(make_png(99, 102, 241)).decode("ascii")
                html = f"""<!DOCTYPE html><html><head><meta charset="utf-8"><title>内嵌data图测试页</title></head><body><article><h1>内嵌data图测试页</h1>
<p>第一段落验证 base64 内嵌图片在本地下载模式下直接落盘为零外网请求，标题与正文完整。</p>
<p>第二段落包含内嵌图如下所示，切换模式时正文文字保持不变。</p>
<p><img src="{data_uri}" alt="data内嵌图"> 内嵌图后文字</p>
</article></body></html>"""
                self._send_bytes(200, html.encode("utf-8"), "text/html; charset=utf-8")
                return
            else:
                img_urls = [f"{B}/img/pic1.png"]

            imgs_html = "".join(f'<p><img src="{u}" alt="图{i+1}"> 第{i+1}张图说明</p>' for i, u in enumerate(img_urls))
            paras = "".join(f"<p>图片场景测试正文第 {i} 段：验证图片双模式转换与下载、导出落盘不缺失不重复。</p>" for i in range(1, 5))
            html = f"""<!DOCTYPE html><html><head><meta charset="utf-8"><title>图片场景-{scenario}</title></head><body><article><h1>图片场景-{scenario}</h1>
{paras}
<pre><code>代码块示例字符串保持不变：![](https://example.com/in-code.png)</code></pre>
{imgs_html}
</article></body></html>"""
            self._send_bytes(200, html.encode("utf-8"), "text/html; charset=utf-8")
            return

        if path.startswith("/redir/") and path[len("/redir/"):].isdigit():
            n = int(path[len("/redir/"):])
            self.send_response(302)
            self.send_header("Location", f"/redir/{n + 1}")
            self.send_header("Content-Length", "0")
            self.end_headers()
            return

        if path == "/redir-to-article":
            self.send_response(302)
            self.send_header("Location", "/article")
            self.send_header("Content-Length", "0")
            self.end_headers()
            return

        if path == "/redir-linklocal":
            # 302 到链路本地云元数据地址：即使 allowPrivate=true 也恒拒，触发 REDIRECT_SSRF_BLOCKED
            self.send_response(302)
            self.send_header("Location", "http://169.254.169.254/latest/meta-data")
            self.send_header("Content-Length", "0")
            self.end_headers()
            return

        if path == "/redir-file":
            self.send_response(302)
            self.send_header("Location", "file:///C:/test.html")
            self.send_header("Content-Length", "0")
            self.end_headers()
            return

        if path == "/pdf":
            self._send_bytes(200, b"%PDF-1.4\n%Web2MD integration test pdf bytes\n", "application/pdf")
            return

        if path == "/forbidden":
            self._send_bytes(403, b"<html><body>403 Forbidden</body></html>", "text/html; charset=utf-8")
            return

        if path in ("/slow-timeout", "/slow-hang"):
            self._stream_slow(path, total_seconds=35 if path == "/slow-timeout" else 40, interval=0.5)
            return

        # ---------------- 图片端点 ----------------
        if path in ("/img/pic1.png", "/img/pic-a.png"):
            self._send_bytes(200, make_png(37, 99, 235), "image/png")
            return
        if path in ("/img/pic2.png", "/img/pic-b.png"):
            self._send_bytes(200, make_png(22, 163, 74), "image/png")
            return

        if path == "/img/same-name.png":
            v = (qs.get("v", ["1"])[0])
            idx = int(v) % len(PALETTE)
            self._send_bytes(200, make_png(*PALETTE[idx]), "image/png")
            return

        if path == "/img/0" or "wx_fmt=jpeg" in (parsed.query or ""):
            self._send_bytes(200, JPEG_BYTES, "image/jpeg")
            return

        if path == "/img/hotlink":
            if not self.headers.get("Referer"):
                self._send_bytes(403, b"<html><body>Forbidden no referer</body></html>", "text/html")
            else:
                self._send_bytes(200, make_png(13, 148, 136), "image/png")
            return

        if path == "/img/hotlink403":
            self._send_bytes(403, b"<html><body>Hotlink forbidden always</body></html>", "text/html")
            return

        if path == "/img/fake.png":
            self._send_bytes(200, "<!DOCTYPE html><html><body>防盗链拦截 HTML 假图页面</body></html>".encode("utf-8"), "image/png")
            return

        if path == "/img/retry-flaky.png":
            with LOCK:
                mode = CONTROLS.get("retry-flaky", "fail")
            if mode == "ok":
                self._send_bytes(200, make_png(234, 88, 12), "image/png")
            else:
                self._send_bytes(403, b"<html><body>flaky 403</body></html>", "text/html")
            return

        if path.startswith("/img/fast/") and path.endswith(".png"):
            n = int(path[len("/img/fast/"):-len(".png")])
            self._send_bytes(200, make_png(*PALETTE[n % len(PALETTE)]), "image/png")
            return

        if path.startswith("/img/slow/") and path.endswith(".png"):
            n = int(path[len("/img/slow/"):-len(".png")])
            t0 = time.monotonic()
            time.sleep(6.0)
            try:
                self._send_bytes(200, make_png(*PALETTE[n % len(PALETTE)]), "image/png")
            except (BrokenPipeError, ConnectionResetError, OSError) as exc:
                with LOCK:
                    SLOW_DISCONNECTS.append(
                        {
                            "path": path,
                            "elapsedSec": round(time.monotonic() - t0, 3),
                            "reason": type(exc).__name__,
                            "time": round(time.time(), 3),
                        }
                    )
            return

        if path == "/static/style.css":
            self._send_bytes(200, b"article{line-height:1.7} .hero-img{max-width:100%}", "text/css")
            return

        # 未知路径（如相对链接页面、JS 静态文件）
        if path.endswith(".html") or path == "/guide.html":
            self._send_bytes(200, article_html(port).encode("utf-8"), "text/html; charset=utf-8")
            return

        self._send_bytes(404, b"not found", "text/plain; charset=utf-8")

    def _stream_slow(self, path: str, total_seconds: float, interval: float) -> None:
        t0 = time.monotonic()
        try:
            self.send_response(200)
            self.send_header("Content-Type", "text/html; charset=utf-8")
            self.send_header("Cache-Control", "no-store")
            self.end_headers()
            self.wfile.write(b"<!DOCTYPE html><html><body><article><h1>Slow Page</h1>")
            self.wfile.flush()
            while time.monotonic() - t0 < total_seconds:
                time.sleep(interval)
                chunk = f"<p>slow stream tick {time.monotonic() - t0:.2f}</p>".encode("utf-8")
                self.wfile.write(chunk)
                self.wfile.flush()
            self.wfile.write(b"</article></body></html>")
            self.wfile.flush()
        except (BrokenPipeError, ConnectionResetError, OSError) as exc:
            with LOCK:
                SLOW_DISCONNECTS.append(
                    {
                        "path": path,
                        "elapsedSec": round(time.monotonic() - t0, 3),
                        "reason": type(exc).__name__,
                        "time": round(time.time(), 3),
                    }
                )


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--state-file", required=True, help="写入实际监听端口与 PID 的 JSON 路径")
    parser.add_argument("--port", type=int, default=0)
    args = parser.parse_args()

    httpd = ThreadingHTTPServer(("127.0.0.1", args.port), Handler)
    httpd.daemon_threads = True
    state = {"port": httpd.server_address[1], "pid": os.getpid(), "baseUrl": f"http://127.0.0.1:{httpd.server_address[1]}"}
    os.makedirs(os.path.dirname(os.path.abspath(args.state_file)), exist_ok=True)
    with open(args.state_file, "w", encoding="utf-8") as f:
        json.dump(state, f, ensure_ascii=False, indent=2)
    print(json.dumps(state), flush=True)
    try:
        httpd.serve_forever(poll_interval=0.2)
    except KeyboardInterrupt:
        pass
    finally:
        httpd.server_close()


if __name__ == "__main__":
    main()
