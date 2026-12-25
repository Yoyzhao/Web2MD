"""步骤 7 系统联调独立可控测试站（纯 Python 标准库，动态端口，供 T-043 / T-044 共用）。

不修改步骤 6 的 localFixtureServer.py；图片用 zlib/struct 现场生成真实 120x80 PNG 字节，
慢响应端点支持检测客户端 TCP 提前断开（RST/FIN），外部 CSS 支持连接立即拒绝与挂起断开。
"""

from __future__ import annotations

import argparse
import html
import json
import select
import socket
import struct
import threading
import time
import zlib
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import parse_qs, urlparse

T0 = time.time()
LOCK = threading.Lock()
STATS: dict = {"requests": [], "disconnects": []}
CONTROL: dict = {"offlineImages": [], "denyImages": []}


def make_png(w: int = 120, h: int = 80, rgb: tuple[int, int, int] = (37, 99, 235)) -> bytes:
    def chunk(tag: bytes, data: bytes) -> bytes:
        return struct.pack(">I", len(data)) + tag + data + struct.pack(">I", zlib.crc32(tag + data) & 0xFFFFFFFF)

    rows = bytearray()
    r, g, b = rgb
    for y in range(h):
        rows.append(0)
        for x in range(w):
            if x < 4 or y < 4 or x >= w - 4 or y >= h - 4:
                rows.extend((30, 41, 59))
            else:
                rows.extend((r, g, b))
    raw = b"\x89PNG\r\n\x1a\n"
    raw += chunk(b"IHDR", struct.pack(">IIBBBBB", w, h, 8, 2, 0, 0, 0))
    raw += chunk(b"IDAT", zlib.compress(bytes(rows), 6))
    raw += chunk(b"IEND", b"")
    return raw


PNG_A = make_png(120, 80, (37, 99, 235))
PNG_B = make_png(120, 80, (22, 163, 74))
PNG_C = make_png(120, 80, (202, 138, 4))


def page_wrap(title: str, body: str, extra_head: str = "") -> bytes:
    return f"""<!DOCTYPE html>
<html lang="zh-CN"><head><meta charset="utf-8"><title>{html.escape(title)}</title>
<meta name="author" content="系统联调测试员">
<meta property="article:published_time" content="2026-12-26T08:30:00+08:00">
{extra_head}
</head><body>
{body}
</body></html>""".encode("utf-8")


def long_paras(prefix: str, count: int = 4) -> str:
    out = []
    for i in range(1, count + 1):
        txt = (
            f"{prefix}{i}Sentinel 第{i}段正文围绕跨模块系统联调的数据一致性、状态同步、"
            f"异常恢复与用户可见反馈展开详细论述，确保智能正文提取与全文去噪模式均能完整保留主体内容，"
            f"且不发生段落重复、乱码或截断，段落序号{i}独一无二。"
        )
        out.append(f"<p>{txt}</p>")
    return "\n".join(out)


def main_article_html(base_url: str) -> bytes:
    body = f"""
<nav aria-label="主导航"><a href="/">首页</a> | <a href="/news">资讯</a> | <a href="/about">关于</a> NavNoiseSentinel 导航栏噪声内容</nav>
<aside class="sidebar"><h3>侧栏推荐</h3><p>SidebarNoiseSentinel 侧边栏广告与热门排行噪声内容</p><a href="/hot">热门榜单</a></aside>
<div style="position:fixed;top:0;right:0;width:200px;height:40px;background:#fde68a;z-index:99">FloatBannerSentinel 悬浮挂件</div>
<article id="main-article">
  <h1>系统联调主链路样本文章</h1>
  <p class="byline">作者：系统联调测试员 · 发布于 2026-12-26</p>
  {long_paras("MainPara", 4)}
  <p>延伸阅读请查看 <a href="/docs/chapter-2.html">第二章相对链接</a>，以及外部规范 <a href="https://www.rfc-editor.org/rfc/rfc8259.html">JSON RFC 8259</a>。</p>
  <pre class="codehilite"><code><span class="lineno">1</span>const answer = 42;
<span class="lineno">2</span>console.log("CodeLineSentinel", answer);</code></pre>
  <p>核心公式说明：<span class="katex">E = mc^2</span> 为质能方程表达式。</p>
  <table>
    <thead><tr><th>指标名称</th><th>测量数值</th></tr></thead>
    <tbody><tr><td>TableAlphaCell</td><td>100</td></tr><tr><td>TableBetaCell</td><td>200</td></tr></tbody>
  </table>
  <div class="manual-hide-me" style="padding:6px">ManualCssTargetSentinel 手输CSS忽略目标段落文字内容</div>
  <div id="in-article-extra" class="extra-box" style="border:2px dashed #f59e0b;padding:12px;margin:16px 0">
    <p>InArticlePromoSentinel 框内推广卡第一段宣传文字：本卡片位于正文容器内部模拟真实文章中夹带的营销横幅与品牌故事介绍，具备充足正文字数确保智能正文提取阶段同样完整保留而不被提前剔除。</p>
    <p>框内推广卡第二段说明文字：专门用于验证用户在点选排除模式下点击该卡片后整块卡片从转换源与 Markdown 中精准移除，且前后相邻的正文段落与表格保持完整不受影响。</p>
  </div>
  <p><img src="/img/ok-a.png" alt="正文配图甲" width="240" height="160"> 配图甲正文说明文字</p>
  <p><img src="data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7" data-src="/img/lazy-1.png" alt="懒加载配图乙" width="240" height="160"> 懒加载图正文说明文字</p>
  {long_paras("MainParaTail", 2)}
</article>
<footer>FooterNoiseSentinel 页脚版权与备案噪声信息</footer>
"""
    return page_wrap(
        "系统联调主链路样本文章",
        body,
        extra_head=f'<link rel="canonical" href="{base_url}/sys-main-article">',
    )


def mixed_images_html(base_url: str) -> bytes:
    body = f"""
<article id="mixed-img-article">
  <h1>图片双模式与离线导出联调样本</h1>
  {long_paras("ImgArticlePara", 5)}
  <p><img src="/img/ok-a.png" alt="正常图片甲" width="240" height="160"> 正常图甲</p>
  <p><img src="/img/ok-b.png" alt="正常图片乙" width="240" height="160"> 正常图乙</p>
  <p><img src="data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7" data-src="/img/lazy-1.png" alt="懒加载正常图丙" width="240" height="160"> 懒加载图丙</p>
  <p><img src="/img/always-403-a.png" alt="失效图一403" width="240" height="160"> 故意失败图一说明</p>
  <p><img src="/img/always-403-b.png" alt="失效图二403" width="240" height="160"> 故意失败图二说明</p>
  {long_paras("ImgArticleTail", 2)}
</article>
"""
    return page_wrap(
        "图片双模式与离线导出联调样本",
        body,
        extra_head=f'<link rel="canonical" href="{base_url}/sys-mixed-images-article">',
    )


def ttl_images_html(base_url: str) -> bytes:
    body = f"""
<article id="ttl-img-article">
  <h1>TTL过期存活终检联调样本</h1>
  {long_paras("TtlArticlePara", 4)}
  <p><img src="/img/ttl-live-a.png" alt="过期重下存活图A" width="240" height="160"> 存活图A</p>
  <p><img src="/img/ttl-live-b.png" alt="过期重下存活图B" width="240" height="160"> 存活图B</p>
  <p><img src="/img/ttl-dead-c.png" alt="过期下线图C" width="240" height="160"> 下线图C</p>
  {long_paras("TtlArticleTail", 2)}
</article>
"""
    return page_wrap(
        "TTL过期存活终检联调样本",
        body,
        extra_head=f'<link rel="canonical" href="{base_url}/sys-ttl-images-article">',
    )


def security_images_html(base_url: str) -> bytes:
    body = f"""
<article id="sec-img-article">
  <h1>防盗链与安全SVG降级样本</h1>
  {long_paras("SecArticlePara", 4)}
  <p><img src="/img/hotlink-blocked.png" alt="防盗链403图" width="240" height="160"> 防盗链图说明</p>
  <p><img src="/img/unsafe.svg" alt="危险SVG图" width="240" height="160"> 不安全SVG图说明</p>
  <p><img src="/img/ok-a.png" alt="正常对照图" width="240" height="160"> 正常对照图说明</p>
</article>
"""
    return page_wrap(
        "防盗链与安全SVG降级样本",
        body,
        extra_head=f'<link rel="canonical" href="{base_url}/sys-security-images-article">',
    )


def smart_fallback_html() -> bytes:
    # 两个多栏容器均无 <p>/<table>，单块纯文本很短且链接少：Readability 提取失败，回退 denoised-full 保留两栏文本。
    body = """
<nav><a href="/">首页</a> <a href="/a">栏目甲</a> <a href="/b">栏目乙</a></nav>
<main id="multicolumn-wrap">
  <section class="col-left"><div>MulticolLeftSentinel 左栏速记</div></section>
  <section class="col-right"><div>MulticolRightSentinel 右栏摘要</div></section>
</main>
<footer>页脚信息</footer>
"""
    return page_wrap("多栏智能回退联调样本", body)


def slow_article_html(tag: str) -> bytes:
    safe = html.escape(tag)
    body = f"""
<nav><a href="/">首页</a></nav>
<article id="slow-article-{safe}">
  <h1>慢速页面{safe}标题</h1>
  {long_paras(f"SlowPageTag{safe}", 4)}
</article>
"""
    return page_wrap(f"慢速页面{safe}标题", body)


class Handler(BaseHTTPRequestHandler):
    protocol_version = "HTTP/1.1"
    server_version = "W2MSysJointFixture/1.0"

    def log_message(self, fmt: str, *args) -> None:
        pass

    @property
    def base_url(self) -> str:
        return f"http://127.0.0.1:{self.server.server_address[1]}"

    def _record(self, path: str) -> None:
        with LOCK:
            STATS["requests"].append(
                {
                    "method": self.command,
                    "path": path,
                    "ts": round(time.time(), 4),
                    "relMs": round((time.time() - T0) * 1000, 1),
                    "referer": self.headers.get("Referer", ""),
                }
            )

    def _send(self, status: int, body: bytes, content_type: str = "text/html; charset=utf-8", extra_headers: dict | None = None) -> bool:
        try:
            self.send_response(status)
            self.send_header("Content-Type", content_type)
            self.send_header("Content-Length", str(len(body)))
            self.send_header("Cache-Control", "no-store")
            self.send_header("Access-Control-Allow-Origin", "*")
            for k, v in (extra_headers or {}).items():
                self.send_header(k, v)
            self.end_headers()
            if self.command != "HEAD":
                self.wfile.write(body)
                self.wfile.flush()
            return True
        except (BrokenPipeError, ConnectionAbortedError, ConnectionResetError, OSError):
            self.close_connection = True
            with LOCK:
                STATS["disconnects"].append({"path": urlparse(self.path).path, "atMs": round((time.time() - T0) * 1000, 1), "stage": "write"})
            return False

    def _sleep_detect_disconnect(self, total_ms: int, path_label: str) -> bool:
        """分段睡眠并轮询套接字可读性（EOF/RST 即客户端断开）。返回 True 表示客户端仍在线。"""
        deadline = time.monotonic() + total_ms / 1000.0
        start = time.monotonic()
        while True:
            remain = deadline - time.monotonic()
            if remain <= 0:
                return True
            step = min(0.1, remain)
            try:
                r, _, _ = select.select([self.connection], [], [], step)
                if r:
                    data = self.connection.recv(1, socket.MSG_PEEK)
                    if data == b"":
                        with LOCK:
                            STATS["disconnects"].append(
                                {
                                    "path": path_label,
                                    "afterMs": round((time.monotonic() - start) * 1000, 1),
                                    "atMs": round((time.time() - T0) * 1000, 1),
                                    "stage": "poll-eof",
                                }
                            )
                        self.close_connection = True
                        return False
            except (ConnectionResetError, OSError) as exc:
                with LOCK:
                    STATS["disconnects"].append(
                        {
                            "path": path_label,
                            "afterMs": round((time.monotonic() - start) * 1000, 1),
                            "atMs": round((time.time() - T0) * 1000, 1),
                            "stage": "poll-err",
                            "err": type(exc).__name__,
                        }
                    )
                self.close_connection = True
                return False

    def do_GET(self) -> None:
        u = urlparse(self.path)
        path = u.path
        qs = parse_qs(u.query)
        if not path.startswith("/__"):
            self._record(path)

        if path == "/__health":
            self._send(200, b'{"ok":true}', "application/json")
            return

        if path == "/__stats":
            with LOCK:
                payload = {
                    "requests": list(STATS["requests"]),
                    "disconnects": list(STATS["disconnects"]),
                    "control": dict(CONTROL),
                    "deadPort": getattr(self.server, "dead_port", None),
                }
            self._send(200, json.dumps(payload, ensure_ascii=False).encode("utf-8"), "application/json")
            return

        if path == "/sys-main-article":
            self._send(200, main_article_html(self.base_url))
        elif path == "/sys-mixed-images-article":
            self._send(200, mixed_images_html(self.base_url))
        elif path == "/sys-ttl-images-article":
            self._send(200, ttl_images_html(self.base_url))
        elif path == "/sys-slow-images-article":
            nonce = qs.get("nonce", [str(int(time.time() * 1000))])[0]
            imgs = "".join(
                f'<p><img src="/img/slow-p{i}.png?ms=4500&nonce={nonce}" alt="慢图{i}" width="240" height="160"> 慢图{i}说明</p>'
                for i in range(1, 5)
            )
            body = f"<article id='slow-img-article'><h1>慢图片下载取消重试样本</h1>{long_paras('SlowImgPara', 4)}{imgs}{long_paras('SlowImgTail', 2)}</article>"
            self._send(200, page_wrap("慢图片下载取消重试样本", body, extra_head=f'<link rel="canonical" href="{self.base_url}/sys-slow-images-article">'))
        elif path == "/sys-security-images-article":
            self._send(200, security_images_html(self.base_url))
        elif path == "/sys-smart-fallback":
            self._send(200, smart_fallback_html())
        elif path == "/sys-login-wall":
            body = """<form action="/login" method="post"><label>账号 <input type="text" name="u"></label>
<label>密码 <input type="password" name="password"></label><button type="submit">登录</button></form>
<article><p>请登录后查看完整内容，登录会员即可阅读全文。</p></article>"""
            self._send(200, page_wrap("登录墙测试页", body))
        elif path == "/sys-spa-shell":
            self._send(200, page_wrap("SPA空壳页", '<div id="app"><div>Loading...</div></div>'))
        elif path == "/sys-403":
            self._send(403, b'{"error":"Forbidden by upstream origin"}', "application/json")
        elif path == "/sys-slow-page":
            ms = int(qs.get("ms", ["8000"])[0])
            ms = max(0, min(20000, ms))
            tag = qs.get("tag", ["A"])[0]
            if self._sleep_detect_disconnect(ms, path + f"?tag={tag}"):
                self._send(200, slow_article_html(tag))
        elif path == "/sys-fast-page":
            tag = qs.get("tag", ["B"])[0]
            ms = max(0, min(5000, int(qs.get("ms", ["300"])[0])))
            if self._sleep_detect_disconnect(ms, path + f"?tag={tag}"):
                self._send(200, slow_article_html(tag))
        elif path == "/sys-external-css-page":
            mode = qs.get("mode", ["refuse"])[0]
            if mode == "hang":
                href = f"{self.base_url}/sys-hang.css"
            else:
                dead_port = getattr(self.server, "dead_port", 1)
                href = f"http://127.0.0.1:{dead_port}/refuse.css"
            body = f"""
<article id="css-fallback-article">
  <h1>外部CSS不可达降级测试标题</h1>
  {long_paras("CssFallbackLongPara", 6)}
</article>"""
            self._send(200, page_wrap("外部CSS不可达降级测试", body, extra_head=f'<link rel="stylesheet" href="{href}">'))
        elif path == "/sys-hang.css":
            self._sleep_detect_disconnect(10000, path)
            self.close_connection = True
        elif path == "/docs/chapter-2.html":
            self._send(200, page_wrap("第二章相对链接目标", f"<article><h1>第二章</h1>{long_paras('ChapterTwo', 2)}</article>"))
        elif path.startswith("/img/slow-p") and path.endswith(".png"):
            ms = max(100, min(8000, int(qs.get("ms", ["3000"])[0])))
            if self._sleep_detect_disconnect(ms, path):
                self._send(200, PNG_B, "image/png")
        elif path.startswith("/img/") or path.endswith(".svg"):
            with LOCK:
                offline = list(CONTROL.get("offlineImages", []))
                deny = list(CONTROL.get("denyImages", []))
            if path in offline:
                self._send(404, b'{"error":"image origin offline (simulated)"}', "application/json")
            elif path in deny or path in ("/img/always-403-a.png", "/img/always-403-b.png", "/img/hotlink-blocked.png"):
                self._send(403, b"hotlink or permission denied", "text/plain; charset=utf-8")
            elif path == "/img/unsafe.svg":
                svg = b'<svg xmlns="http://www.w3.org/2000/svg" width="120" height="80" onload="alert(1)"><script>alert(1)</script><rect width="120" height="80" fill="red"/></svg>'
                self._send(200, svg, "image/svg+xml")
            elif path in ("/img/ok-a.png", "/img/ttl-live-a.png"):
                self._send(200, PNG_A, "image/png")
            elif path in ("/img/ok-b.png", "/img/ttl-live-b.png"):
                self._send(200, PNG_B, "image/png")
            elif path == "/img/lazy-1.png":
                self._send(200, PNG_C, "image/png")
            elif path in ("/img/ttl-dead-c.png",):
                self._send(200, PNG_C, "image/png")
            else:
                self._send(404, b"not found", "text/plain")
        else:
            self._send(404, b"not found", "text/plain")

    def do_POST(self) -> None:
        u = urlparse(self.path)
        path = u.path
        length = int(self.headers.get("Content-Length") or 0)
        raw = self.rfile.read(length) if length > 0 else b"{}"
        if path == "/__reset":
            with LOCK:
                STATS["requests"] = []
                STATS["disconnects"] = []
            self._send(200, b'{"ok":true}', "application/json")
        elif path == "/__control":
            try:
                data = json.loads(raw.decode("utf-8") or "{}")
            except Exception:
                data = {}
            with LOCK:
                CONTROL.update(data)
            self._send(200, b'{"ok":true}', "application/json")
        else:
            self._send(404, b'{"error":"not found"}', "application/json")


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--state-file", required=True)
    args = parser.parse_args()

    httpd = ThreadingHTTPServer(("127.0.0.1", 0), Handler)
    httpd.daemon_threads = True

    # 绑定但不 listen 的套接字：保证端口被本进程占用且任何 TCP connect 立即收到 RST（连接拒绝）
    refuse_sock = socket.socket(socket.AF_INET, socket.SOCK_STREAM)
    refuse_sock.bind(("127.0.0.1", 0))
    dead_port = refuse_sock.getsockname()[1]
    httpd.dead_port = dead_port  # type: ignore[attr-defined]

    port = httpd.server_address[1]
    state = {"port": port, "pid": __import__("os").getpid(), "baseUrl": f"http://127.0.0.1:{port}", "deadPort": dead_port}
    Path(args.state_file).parent.mkdir(parents=True, exist_ok=True)
    Path(args.state_file).write_text(json.dumps(state, ensure_ascii=False), encoding="utf-8")

    t = threading.Thread(target=httpd.serve_forever, daemon=True)
    t.start()
    try:
        while True:
            time.sleep(3600)
    except KeyboardInterrupt:
        pass
    finally:
        refuse_sock.close()
        httpd.shutdown()


if __name__ == "__main__":
    main()
