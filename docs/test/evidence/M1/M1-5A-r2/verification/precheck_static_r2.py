# -*- coding: utf-8 -*-
"""r2 原型静态预检：JS 语法、DOM id 引用完整性、SVG symbol 引用、禁脚本红线字面检查。"""
from pathlib import Path
import re
import shutil
import subprocess

ROOT = Path(r"E:\Desktop\Workspace2\Web2MD")
PROTO = ROOT / "docs/prototype"
VER2 = ROOT / "docs/test/evidence/M1/M1-5A-r2/verification"
VER2.mkdir(parents=True, exist_ok=True)

# 1. node --check
res = subprocess.run(["node", "--check", str(PROTO / "app.js")], capture_output=True, text=True)
assert res.returncode == 0, f"node --check failed:\n{res.stderr}"
print("1. node --check app.js PASS")

html = (PROTO / "index.html").read_text(encoding="utf-8")
js = (PROTO / "app.js").read_text(encoding="utf-8")
css = (PROTO / "styles.css").read_text(encoding="utf-8")

html_ids = set(re.findall(r'\bid="([^"]+)"', html))
js_ids = set(re.findall(r'\bid="([^"]+)"', js))  # JS 动态 innerHTML 字符串里声明的 id

# 提取 getElementById('...') 与 $('#...') / $("#...")
get_by_id = set(re.findall(r"getElementById\(['\"]([^'\"]+)['\"]\)", js))
dollar_hash = set(re.findall(r"\$\(['\"]#([A-Za-z0-9_-]+)", js))
dollar_qq = set(re.findall(r"\$\$\(['\"]#([A-Za-z0-9_-]+)", js))
all_ref_ids = get_by_id | dollar_hash | dollar_qq

missing_ids = sorted(r for r in all_ref_ids if r not in html_ids and r not in js_ids and not r.endswith("-"))
assert not missing_ids, f"Missing DOM ids referenced by JS: {missing_ids}"
print(f"2. DOM id reference check PASS ({len(all_ref_ids)} static ids all exist)")

# 3. SVG use href 引用完整性
symbol_ids = set(re.findall(r'<symbol id="([^"]+)"', html))
use_refs = set(re.findall(r'<use href="#([^"]+)"', html)) | set(re.findall(r'<use href="#\'?([^\'"\s)]+)', js))
missing_sym = sorted(u for u in use_refs if u not in symbol_ids and u.startswith("i-"))
assert not missing_sym, f"Missing SVG symbols: {missing_sym}"
print(f"3. SVG symbol reference check PASS ({len(symbol_ids)} symbols)")

# 4. 禁脚本红线字面扫描（HTML/JS/CSS 任何位置均不出现 allow-scripts，杜绝误触发门控）
bad_word = "allow-" + "scripts"
for name, content in [("index.html", html), ("app.js", js), ("styles.css", css), ("tokens.html", (PROTO / "tokens.html").read_text(encoding="utf-8"))]:
    assert bad_word not in content, f"Found forbidden literal in {name}"
    assert "localStorage.setItem" not in content and "sessionStorage." not in content, f"Storage write in {name}"
print("4. Security & zero-storage-write literal scan PASS")

# 5. 复制独立 screenshot_tool 到 r2 目录（不修改 r1 目录）
src_tool = ROOT / "docs/test/evidence/M1/M1-5A-r1/verification/screenshot_tool.py"
shutil.copyfile(src_tool, VER2 / "screenshot_tool.py")
print("5. screenshot_tool copied to M1-5A-r2/verification/")
