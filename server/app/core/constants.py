"""后端限额与安全策略常量（对齐 api-contract 第 4 节与 2.6 节，禁止散落魔法数字）。"""

import re

# 协议与 URL
ALLOWED_SCHEMES: tuple[str, ...] = ("http", "https")
URL_MAX_LENGTH = 8192

# 超时（秒）
CONNECT_TIMEOUT_S = 5.0
TOTAL_TIMEOUT_S = 15.0
FETCH_CONNECT_TIMEOUT_S = CONNECT_TIMEOUT_S
FETCH_TOTAL_TIMEOUT_S = TOTAL_TIMEOUT_S
IMAGE_CONNECT_TIMEOUT_S = CONNECT_TIMEOUT_S
IMAGE_TOTAL_TIMEOUT_S = TOTAL_TIMEOUT_S
IMAGE_BATCH_TIMEOUT_S = 120.0

# SPA 空壳本机浏览器渲染回退（CHG-20261226-01：内部策略常量，与上方 FETCH_TOTAL_TIMEOUT_S 共享 15s 总预算）
BROWSER_RENDER_MAX_TIMEOUT_S = 12.5
BROWSER_RENDER_MIN_BUDGET_S = 4.0
BROWSER_RENDER_SAFETY_MARGIN_S = 0.5
BROWSER_RENDER_VISIBLE_MIN_CHARS = 200
BROWSER_RENDER_MAX_CONCURRENCY = 2

# 重定向
MAX_REDIRECTS = 5
REDIRECT_STATUS_CODES: frozenset[int] = frozenset({301, 302, 303, 307, 308})

# 请求/上传/响应字节上限
HTML_MAX_BYTES = 10 * 1024 * 1024  # 10 MB
HTML_FETCH_MAX_BYTES = HTML_MAX_BYTES
UPLOAD_MAX_BYTES = 20 * 1024 * 1024  # 20 MB
JSON_BODY_MAX_BYTES = 25 * 1024 * 1024  # 25 MB（JSON 请求体硬上限）
STREAM_CHUNK_BYTES = 256 * 1024  # 256 KB 流式分块

# data URI 与 SVG
DATA_URI_MAX_CHARS = 14_000_000
SVG_MAX_BYTES = 2 * 1024 * 1024  # 2 MB

# ZIP / MHTML
ZIP_MAX_ENTRIES = 2000
ZIP_MAX_UNCOMPRESSED_BYTES = 50 * 1024 * 1024  # 50 MB
ZIP_STREAM_CHUNK_BYTES = 256 * 1024
MHTML_MAX_PARTS = 5000
MHTML_MAX_DEPTH = 10

# 临时资源 TTL 与清理
TEMP_TTL_DEFAULT_MINUTES = 30
TEMP_TTL_MIN_MINUTES = 5
TEMP_TTL_MAX_MINUTES = 120
TEMP_TTL_DEFAULT_SECONDS = TEMP_TTL_DEFAULT_MINUTES * 60  # 1800s
TEMP_SWEEP_INTERVAL_SECONDS = 60

# 图片限额与并发
IMAGE_MAX_ITEMS = 200
IMAGE_SINGLE_MAX_BYTES = 10 * 1024 * 1024  # 单张 ≤10MB
IMAGE_MAX_SINGLE_BYTES = IMAGE_SINGLE_MAX_BYTES
IMAGE_BATCH_MAX_BYTES = 100 * 1024 * 1024  # 单批累计 ≤100MB
IMAGE_MAX_BATCH_BYTES = IMAGE_BATCH_MAX_BYTES
IMAGE_DEFAULT_CONCURRENCY = 5
IMAGE_MAX_CONCURRENCY = 6

# 后端出站连接全局信号量上限（跨页面抓取与图片下载共享）
OUTBOUND_GLOBAL_CONCURRENCY = 20

# 字段与标识格式
CLIENT_KEY_MAX_LENGTH = 120
RESOURCE_ID_PATTERN = r"^[0-9a-f]{32}$"
RESOURCE_ID_RE = re.compile(RESOURCE_ID_PATTERN)
REQUEST_ID_PATTERN = r"^[A-Za-z0-9-]{8,64}$"
REQUEST_ID_RE = re.compile(REQUEST_ID_PATTERN)

# 编码允许标签与 `WarningItem` 9 码集合
ALLOWED_FORCED_CHARSETS: tuple[str, ...] = ("utf-8", "gbk", "gb18030", "big5", "gb2312")
WARNING_ITEM_CODES: tuple[str, ...] = (
    "REDIRECTED",
    "NON_UTF8_CONVERTED",
    "CHARSET_FORCED",
    "META_CHARSET_MISMATCH",
    "LIKELY_SPA_SHELL",
    "NO_BASE_URL",
    "ZIP_MAIN_HTML_FALLBACK",
    "LOCAL_RELATIVE_RESOURCE_UNMAPPED",
    "MHTML_RESOURCE_UNMAPPED",
)

# CORS 精确来源白名单（严禁 *）
CORS_ALLOWED_ORIGINS: list[str] = ["http://127.0.0.1:5180"]

# 支持的图片格式 MIME 映射（8 类，扩展名不带点）
IMAGE_FORMAT_MIME_MAP: dict[str, str] = {
    "jpg": "image/jpeg",
    "png": "image/png",
    "gif": "image/gif",
    "webp": "image/webp",
    "bmp": "image/bmp",
    "avif": "image/avif",
    "ico": "image/x-icon",
    "svg": "image/svg+xml",
}

# 固定位移魔数签名前缀（WebP / AVIF 由多偏移联合判定）
MAGIC_PREFIXES: tuple[tuple[bytes, str], ...] = (
    (b"\x89PNG\r\n\x1a\n", "png"),
    (b"\xff\xd8\xff", "jpg"),
    (b"GIF87a", "gif"),
    (b"GIF89a", "gif"),
    (b"BM", "bmp"),
    (b"\x00\x00\x01\x00", "ico"),
)

# 默认桌面 User-Agent（图片下载与页面抓取静态请求使用，首跳不带 Referer）
DESKTOP_USER_AGENT = (
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36"
)
