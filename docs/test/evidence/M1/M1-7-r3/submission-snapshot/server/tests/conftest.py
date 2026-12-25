from __future__ import annotations

import pytest


@pytest.fixture(autouse=True)
def _default_disable_browser_render_fallback(monkeypatch: pytest.MonkeyPatch) -> None:
    """单元测试默认关闭 SPA 本机浏览器渲染回退，保持纯静态单测离线确定、不外启 Chrome。

    测试 SPA 渲染回退本身的用例通过 monkeypatch.setenv("W2M_BROWSER_RENDER_FALLBACK", "1") 显式开启。
    """
    monkeypatch.setenv("W2M_BROWSER_RENDER_FALLBACK", "0")
