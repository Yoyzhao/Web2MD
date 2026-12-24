# -*- coding: utf-8 -*-
"""幂等注入 T-003 HTML 片段、CSS 与 JS 到原型文件。"""
import json
from pathlib import Path
import sys

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))
from t003_assets import WORKSPACE_HTML, MODALS_HTML, POPOVERS_HTML, T003_CSS, SIMULATED_WEB_PAGE_CSS, SIMULATED_WEB_PAGE_BODY
from t003_js_part import T003_JS

ROOT = Path(r"E:\Desktop\Workspace2\Web2MD")
proto = ROOT / "docs/prototype"

html_p = proto / "index.html"
html = html_p.read_text(encoding="utf-8")
for marker, content in [
    ("<!-- WORKSPACE-CONTENT -->", WORKSPACE_HTML),
    ("<!-- MODAL-ROOT -->", MODALS_HTML),
    ("<!-- POPOVER-ROOT -->", POPOVERS_HTML),
]:
    if marker in html:
        html = html.replace(marker, content, 1)
html_p.write_text(html, encoding="utf-8")

css_p = proto / "styles.css"
css = css_p.read_text(encoding="utf-8")
if "T-003 对比区、三色标记" not in css:
    css = css.rstrip() + "\n\n" + T003_CSS + "\n"
css_p.write_text(css, encoding="utf-8")

js_p = proto / "app.js"
js = js_p.read_text(encoding="utf-8")
cut = js.find("/* ==================== T-003 对比、三色标记、点选与弹窗原型模块")
if cut != -1:
    js = js[:cut].rstrip() + "\n"

js_part = T003_JS.replace("__SIM_CSS_JSON__", json.dumps(SIMULATED_WEB_PAGE_CSS)).replace("__SIM_BODY_JSON__", json.dumps(SIMULATED_WEB_PAGE_BODY))
js_p.write_text(js.rstrip() + "\n\n" + js_part + "\n", encoding="utf-8")
print("T-003 HTML/CSS/JS injected (idempotent OK)")
