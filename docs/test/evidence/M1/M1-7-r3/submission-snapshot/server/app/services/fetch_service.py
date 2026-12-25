from __future__ import annotations

import asyncio
import html as html_lib
import logging
import re
import time
from html.parser import HTMLParser

from app.core.config import Settings, get_settings
from app.core.constants import (
    BROWSER_RENDER_MIN_BUDGET_S,
    BROWSER_RENDER_VISIBLE_MIN_CHARS,
    DESKTOP_USER_AGENT,
    FETCH_CONNECT_TIMEOUT_S,
    FETCH_TOTAL_TIMEOUT_S,
    HTML_MAX_BYTES,
)
from app.domain.charset_sniff import decode_html
from app.domain.errors import DomainError
from app.domain.url_guard import validate_http_url
from app.schemas.common import WarningItem
from app.schemas.fetch import FetchRequest, FetchResponse
from app.services import browser_render_service, pinned_http

logger = logging.getLogger(__name__)

_TITLE_RE = re.compile(r"<title\b[^>]*>(.*?)</title\s*>", re.IGNORECASE | re.DOTALL)
_TAG_STRIP_RE = re.compile(r"<[^>]+>")

_HTML_CONTENT_TYPES: frozenset[str] = frozenset({"text/html", "application/xhtml+xml"})
_SPA_VISIBLE_MIN_CHARS = 80
_SPA_SCRIPT_MIN_COUNT = 5


class _VisibleTextParser(HTMLParser):
    """统计原始 HTML 的 script 数量、正文图片/表格特征与去 script/style 可见文本长度。"""

    def __init__(self) -> None:
        super().__init__(convert_charrefs=True)
        self.script_count = 0
        self.media_or_table_count = 0
        self._skip_depth = 0
        self._chunks: list[str] = []

    def handle_starttag(self, tag: str, attrs: list[tuple[str, str | None]]) -> None:
        del attrs
        t = tag.lower()
        if t == "script":
            self.script_count += 1
        if t in ("img", "table"):
            self.media_or_table_count += 1
        if t in ("script", "style", "noscript", "template"):
            self._skip_depth += 1

    def handle_endtag(self, tag: str) -> None:
        t = tag.lower()
        if t in ("script", "style", "noscript", "template") and self._skip_depth > 0:
            self._skip_depth -= 1

    def handle_data(self, data: str) -> None:
        if self._skip_depth == 0:
            self._chunks.append(data)

    def visible_non_space_chars(self) -> int:
        joined = "".join(self._chunks)
        return sum(1 for ch in joined if not ch.isspace())


def extract_page_title(decoded_text: str) -> str | None:
    m = _TITLE_RE.search(decoded_text)
    if not m:
        return None
    inner = _TAG_STRIP_RE.sub("", m.group(1))
    unescaped = html_lib.unescape(inner)
    cleaned = re.sub(r"\s+", " ", unescaped).strip()
    return cleaned if cleaned else None


def is_likely_spa_shell(decoded_text: str) -> tuple[bool, int, int]:
    """按契约精确三要素判定疑似 SPA 空壳：可见文本去空白 <80 字、无 img/table 特征、<script> 节点数 ≥5。

    返回 (是否命中, script 数, 可见非空白字数)。
    """
    parser = _VisibleTextParser()
    try:
        parser.feed(decoded_text)
        parser.close()
    except Exception:
        # 畸形 HTML 容错：不抛错中断转换，仅尽量使用已解析数据
        logger.debug("SPA 启发式标签解析遇到异常标记，使用已解析片段统计")

    visible_chars = parser.visible_non_space_chars()
    has_media_or_table = parser.media_or_table_count > 0
    hit = (
        visible_chars < _SPA_VISIBLE_MIN_CHARS
        and not has_media_or_table
        and parser.script_count >= _SPA_SCRIPT_MIN_COUNT
    )
    return hit, parser.script_count, visible_chars


def _is_acceptable_html_content_type(content_type: str) -> bool:
    if not content_type or not content_type.strip():
        return True  # 缺失时走 512 字节嗅探
    main_type = content_type.split(";", 1)[0].strip().lower()
    return main_type in _HTML_CONTENT_TYPES


def _sniff_body_html_512(raw: bytes) -> bool:
    sample = raw[:512].decode("latin-1", errors="ignore").lower()
    return "<!doctype html" in sample or "<html" in sample


def _validate_render_final_url(url: str) -> str | None:
    try:
        return validate_http_url(url).url
    except DomainError:
        return None


async def fetch_webpage(req: FetchRequest, settings: Settings | None = None) -> FetchResponse:
    """API-2 URL 抓取用例编排：安全静态抓取 → HTML Content-Type 校验 → 6 级编码解码 → SPA 空壳渲染回退/警告组装。"""
    started_at = time.monotonic()
    active_settings = settings if settings is not None else get_settings()

    fetched = await pinned_http.safe_get_stream(
        req.url,
        allow_private=req.allow_private,
        headers={
            "User-Agent": DESKTOP_USER_AGENT,
            "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
        },
        max_bytes=HTML_MAX_BYTES,
        connect_timeout=FETCH_CONNECT_TIMEOUT_S,
        total_timeout=FETCH_TOTAL_TIMEOUT_S,
        settings=active_settings,
        limit_label="htmlBytes",
    )

    content_type = fetched.headers.get("content-type", "")
    if not _is_acceptable_html_content_type(content_type):
        ct_main = content_type.split(";", 1)[0].strip().lower() or "unknown"
        raise DomainError(
            "NON_HTML_RESPONSE",
            502,
            f"该链接返回的不是 HTML 网页（返回类型：{ct_main}）",
            {"contentType": ct_main},
        )
    main_ct = content_type.split(";", 1)[0].strip().lower() if content_type else ""
    if not content_type.strip() or not main_ct:
        if not _sniff_body_html_512(fetched.body):
            raise DomainError(
                "NON_HTML_RESPONSE",
                502,
                "该链接返回的 Content-Type 缺失且内容不像 HTML 网页",
                {"contentType": content_type or "unknown"},
            )

    decoded = decode_html(
        fetched.body,
        header_content_type=content_type if content_type else None,
        forced_charset=req.forced_charset,
    )

    final_url = fetched.final_url
    title = extract_page_title(decoded.text)
    warnings: list[WarningItem] = []

    if fetched.redirect_count > 0:
        warnings.append(
            WarningItem(
                code="REDIRECTED",
                message=f"页面发生了 {fetched.redirect_count} 次重定向，已使用最终落地地址作为基准",
                details={"redirectCount": fetched.redirect_count, "finalUrl": final_url},
            )
        )

    if decoded.non_utf8_converted or decoded.charset != "utf-8":
        extra_detail: dict[str, object] = {"charset": decoded.charset}
        if decoded.statistical_fallback:
            extra_detail["method"] = "charset_normalizer"
            msg = f"网页编码未经明确声明，已通过统计探测按 {decoded.charset} 解码并转换为 UTF-8"
        else:
            msg = f"检测到非 UTF-8 编码（{decoded.charset}），已自动转换为 UTF-8"
        warnings.append(WarningItem(code="NON_UTF8_CONVERTED", message=msg, details=extra_detail))

    if decoded.charset_forced:
        warnings.append(
            WarningItem(
                code="CHARSET_FORCED",
                message=f"已按手动指定编码解码（实际规范编码：{decoded.charset}）",
                details={"charset": decoded.charset},
            )
        )

    if decoded.meta_mismatch:
        used = decoded.meta_mismatch.get("used", decoded.charset)
        declared = decoded.meta_mismatch.get("declared", "unknown")
        warnings.append(
            WarningItem(
                code="META_CHARSET_MISMATCH",
                message=f"声明编码（{declared}）与实际采用编码（{used}）不一致，已按 {used} 解码",
                details={"used": used, "declared": declared},
            )
        )

    spa_hit, script_count, visible_chars = is_likely_spa_shell(decoded.text)
    if spa_hit and browser_render_service.is_browser_render_fallback_enabled():
        budget = browser_render_service.compute_browser_render_budget(time.monotonic() - started_at)
        if budget >= BROWSER_RENDER_MIN_BUDGET_S:
            try:
                rendered = await browser_render_service.render_spa_with_browser(
                    final_url,
                    allow_private=req.allow_private,
                    timeout_s=budget,
                )
            except asyncio.CancelledError:
                raise
            except Exception as exc:  # 浏览器渲染回退为尽力而为兜底，任何非取消异常均退回静态结果
                safe_msg = re.sub(r"[\x00-\x1f\x7f]+", " ", re.sub(r"https?://\S+", "<url>", str(exc)))[:180]
                logger.warning(
                    "spa browser render fallback failed",
                    extra={
                        "operation": "spa_browser_render",
                        "target": final_url,
                        "errorCode": type(exc).__name__,
                        "status": safe_msg,
                    },
                )
            else:
                clean_final = _validate_render_final_url(rendered.final_url)
                if (
                    clean_final
                    and rendered.html
                    and len(rendered.html.encode("utf-8")) <= HTML_MAX_BYTES
                    and rendered.visible_chars >= BROWSER_RENDER_VISIBLE_MIN_CHARS
                    and not is_likely_spa_shell(rendered.html)[0]
                ):
                    render_warnings: list[WarningItem] = []
                    if clean_final != final_url or fetched.redirect_count > 0:
                        render_warnings.append(
                            WarningItem(
                                code="REDIRECTED",
                                message="页面跳转到了最终落地地址，已使用该地址作为基准",
                                details={"redirectCount": max(fetched.redirect_count, 1), "finalUrl": clean_final},
                            )
                        )
                    logger.info(
                        "spa browser render fallback succeeded",
                        extra={
                            "operation": "spa_browser_render",
                            "target": clean_final,
                            "duration_ms": rendered.elapsed_ms,
                            "status": "ok",
                            "bytesOut": len(rendered.html.encode("utf-8")),
                        },
                    )
                    return FetchResponse(
                        html=rendered.html,
                        base_url=clean_final,
                        final_url=clean_final,
                        title=rendered.title or extract_page_title(rendered.html),
                        charset="utf-8",
                        source_type="url",
                        warnings=render_warnings,
                    )
                logger.warning(
                    "spa browser render result rejected",
                    extra={"operation": "spa_browser_render", "target": final_url, "status": "rejected"},
                )

    if spa_hit:
        warnings.append(
            WarningItem(
                code="LIKELY_SPA_SHELL",
                message="该页面可能依赖 JavaScript 动态渲染，若内容不完整请用浏览器另存为网页后导入",
                details={"scriptCount": script_count, "visibleChars": visible_chars},
            )
        )

    return FetchResponse(
        html=decoded.text,
        base_url=final_url,
        final_url=final_url,
        title=title,
        charset=decoded.charset,
        source_type="url",
        warnings=warnings,
    )


__all__ = ["fetch_webpage", "extract_page_title", "is_likely_spa_shell"]
