"""Bug-016 回归：MHTML 资源匹配只做常数次主 HTML 扫描，且 refs/resolved_url/未映射统计语义不变。"""

from __future__ import annotations

import base64
import io
from email.message import EmailMessage
from pathlib import Path
from typing import Any

import pytest

from app.core.config import Settings
from app.services import file_parse_service
from app.services.temp_store import TempStore

PNG_1X1 = base64.b64decode(
    "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg=="
)


def _build_mhtml_with_many_resources(n: int) -> tuple[bytes, list[str]]:
    root = EmailMessage()
    root.make_related()
    root["Content-Location"] = "https://docs.example.com/guide/page"

    html_part = EmailMessage()
    html_part.set_type("text/html")
    html_part.set_param("charset", "utf-8")
    html_part["Content-Location"] = "https://docs.example.com/guide/page"

    all_expected_refs: list[str] = []
    img_tags: list[str] = []
    parts: list[EmailMessage] = []

    for i in range(n):
        # set_content 内部 clear_content 会清除 Content-* 头，
        # 故 Content-Location/Content-ID 必须在 set_content 之后设置
        p = EmailMessage()
        p.set_content(PNG_1X1 + bytes([i % 251]) * 8, maintype="image", subtype="png", cte="base64")
        if i % 3 == 0:
            ref = f"https://cdn.example.com/assets/pic-{i}.png"
            p["Content-Location"] = ref
        elif i % 3 == 1:
            ref = f"cid:img-{i}@example.com"
            p["Content-ID"] = f"<img-{i}@example.com>"
            p["Content-Location"] = f"https://cdn.example.com/assets/pic-{i}.png"
        else:
            ref = f"pic-{i}.png"
            p["Content-Location"] = f"https://docs.example.com/guide/pic-{i}.png"

        parts.append(p)
        all_expected_refs.append(ref)
        img_tags.append(f'<img src="{ref}" alt="pic{i}">')

    img_tags.append('<img src="missing-folder/not-found.png" alt="missing">')
    html_text = (
        '<!DOCTYPE html><html><head><meta charset="utf-8"><title>多资源页</title></head><body>'
        "<h1>多资源页面标题</h1><p>"
        + ("正文说明段落用于模拟真实文档文本。" * 50)
        + "</p>"
        + "".join(img_tags)
        + "</body></html>"
    )
    html_part.set_content(html_text, subtype="html", charset="utf-8")
    html_part["Content-Location"] = "https://docs.example.com/guide/page"
    parts.insert(0, html_part)
    root.set_payload(parts)
    return root.as_bytes(), all_expected_refs


@pytest.mark.asyncio
async def test_mhtml_resource_matching_scans_html_constant_times_and_preserves_semantics(
    tmp_path: Path, monkeypatch: pytest.MonkeyPatch
) -> None:
    n = 48
    raw, expected_refs = _build_mhtml_with_many_resources(n)
    settings = Settings(temp_dir=tmp_path / "temp-store")
    store = TempStore(settings)
    try:
        fed_lengths: list[int] = []
        orig_feed = file_parse_service._AttrCollector.feed

        def spy_feed(self: Any, text: str) -> None:
            fed_lengths.append(len(text))
            orig_feed(self, text)

        monkeypatch.setattr(file_parse_service._AttrCollector, "feed", spy_feed)

        resp = await file_parse_service.parse_uploaded_file(
            io.BytesIO(raw), "multi-resource.mhtml", None, store, settings
        )

        main_html_len = len(resp.html)
        assert main_html_len > 500
        # 核心复杂度不变量：主 HTML 全文 tokenize 总字符数不超过 2 次全量长度（修复前约 49 倍）
        assert sum(fed_lengths) <= 2 * main_html_len, (
            f"主 HTML 被重复全量解析：累计 feed 字符 {sum(fed_lengths)} > 2*{main_html_len}，次数={len(fed_lengths)}"
        )
        assert len(fed_lengths) <= 2

        image_resources = [r for r in resp.resources if r.kind == "image"]
        assert len(image_resources) == n

        all_refs: set[str] = set()
        for r in image_resources:
            assert r.preview_url == f"/api/v1/resources/{r.resource_id}"
            assert r.mime_type == "image/png"
            assert r.byte_size > 0
            assert len(r.refs) > 0
            assert r.resolved_url is not None and r.resolved_url.startswith("https://")
            all_refs.update(r.refs)

        for ref in expected_refs:
            assert ref in all_refs

        unmapped_warns = [w for w in resp.warnings if w.code == "MHTML_RESOURCE_UNMAPPED"]
        assert len(unmapped_warns) == 1
        assert (unmapped_warns[0].details or {}).get("count") == 1
    finally:
        await store.close()
