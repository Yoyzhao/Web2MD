from pathlib import Path

ROOT = Path(r"E:\Desktop\Workspace2\Web2MD")

# 1. app.js 补上 layer.appendChild(badge) + 微调隐藏副本标签位置
js_p = ROOT / "docs/prototype/app.js"
s = js_p.read_text(encoding="utf-8")

old = """    badge.addEventListener('click', function (ev) {
      ev.stopPropagation();
      if (kind === 'manual') {"""
new = """    layer.appendChild(badge);
    badge.addEventListener('click', function (ev) {
      ev.stopPropagation();
      if (kind === 'manual') {"""
assert s.count(old) == 1
s = s.replace(old, new, 1)

old_anchor = "const hiddenTagAnchor = { rectEl: art, offsetX: 0, offsetY: 28 };"
new_anchor = "const hiddenTagAnchor = { rectEl: art, offsetX: 0, offsetY: 2 };"
assert s.count(old_anchor) == 1
s = s.replace(old_anchor, new_anchor, 1)
s = s.replace("let bt = item.fixedAnchor ? r.top + item.fixedAnchor.offsetY : r.top + 3;\n      let bl = item.fixedAnchor ? (r.right - 128) : (r.left + 4);",
              "let bt = item.fixedAnchor ? r.top + item.fixedAnchor.offsetY : r.top + 3;\n      let bl = item.fixedAnchor ? Math.max(4, r.right - 130) : (r.left + 4);", 1)
js_p.write_text(s, encoding="utf-8")

# 2. Frontmatter 下拉宽度完整显示
html_p = ROOT / "docs/prototype/index.html"
h = html_p.read_text(encoding="utf-8")
old_sel = '<select class="field-select toolbar-select" id="metadata-select" aria-label="出处样式" style="width:126px;">'
new_sel = '<select class="field-select toolbar-select" id="metadata-select" aria-label="出处样式" style="width:140px;">'
assert h.count(old_sel) == 1
h = h.replace(old_sel, new_sel, 1)
html_p.write_text(h, encoding="utf-8")

print("Fixed badge append and select width")
