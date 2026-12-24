# -*- coding: utf-8 -*-
"""修正 r2 第二轮视觉走查发现的 5 处细节。"""
from pathlib import Path

ROOT = Path(r"E:\Desktop\Workspace2\Web2MD")
PROTO = ROOT / "docs/prototype"
VER2 = ROOT / "docs/test/evidence/M1/M1-5A-r2/verification"


def replace_once(path: Path, old: str, new: str):
    s = path.read_text(encoding="utf-8")
    assert s.count(old) == 1, f"count={s.count(old)} in {path.name} for: {old[:70]}"
    path.write_text(s.replace(old, new, 1), encoding="utf-8")


# 1. CSS：行号栏 white-space:pre + 固定行高 24px 与编辑器一致；工具条 5 列紧凑单行；预览模拟图块样式
css_p = PROTO / "styles.css"
replace_once(css_p,
    ".line-gutter {\n  width: 48px; flex-shrink: 0; overflow: hidden; background: var(--bg-subtle-alt);\n  border-right: 1px solid var(--border-default); color: #64748B;\n  font-family: var(--font-mono); font-size: 12px; line-height: 1.7; padding: 14px 8px 14px 0; text-align: right; user-select: none;\n}\n.md-editor {\n  flex: 1; height: 100%; border: none; resize: none; padding: 14px 16px;\n  font-family: var(--font-mono); font-size: 14px; line-height: 1.7; color: var(--text-primary);\n  background: var(--bg-code); white-space: pre;\n}",
    ".line-gutter {\n  width: 46px; flex-shrink: 0; overflow: hidden; background: var(--bg-subtle-alt);\n  border-right: 1px solid var(--border-default); color: #64748B;\n  font-family: var(--font-mono); font-size: 12.5px; line-height: 24px; padding: 14px 9px 14px 0; text-align: right; user-select: none; white-space: pre;\n}\n.md-editor {\n  flex: 1; height: 100%; border: none; resize: none; padding: 14px 16px;\n  font-family: var(--font-mono); font-size: 14px; line-height: 24px; color: var(--text-primary);\n  background: var(--bg-code); white-space: pre; overflow-x: auto;\n}")

replace_once(css_p,
    ".tb-cell { display: flex; flex-direction: column; justify-content: flex-end; gap: 5px; padding: 0 14px; border-right: 1px solid var(--border-default); }",
    ".tb-cell { display: flex; flex-direction: column; justify-content: flex-end; gap: 5px; padding: 0 11px; border-right: 1px solid var(--border-default); }")
replace_once(css_p,
    ".tb-source { max-width: 270px; min-width: 190px; }",
    ".tb-source { max-width: 230px; min-width: 175px; }")
replace_once(css_p,
    ".source-title-text { font-size: 13.5px; font-weight: 650; color: var(--text-primary); max-width: 190px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }",
    ".source-title-text { font-size: 13.5px; font-weight: 650; color: var(--text-primary); max-width: 145px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }")
replace_once(css_p,
    ".seg-item {\n  appearance: none; border: 1px solid transparent; background: transparent;\n  color: var(--text-secondary); font-family: var(--font-sans); font-size: 13.5px; font-weight: 500;\n  padding: 5px 12px; min-height: 30px; border-radius: 5px; cursor: pointer;",
    ".seg-item {\n  appearance: none; border: 1px solid transparent; background: transparent;\n  color: var(--text-secondary); font-family: var(--font-sans); font-size: 13.5px; font-weight: 500;\n  padding: 5px 10px; min-height: 30px; border-radius: 5px; cursor: pointer;")
replace_once(css_p, ".toolbar-strip {\n  display: flex; align-items: stretch; gap: 0; padding: 9px 16px 10px;",
             ".toolbar-strip {\n  display: flex; align-items: stretch; gap: 0; padding: 9px 14px 10px;")

# 2. index.html：出处样式 + 高级设置 合并为同一配置单元「出处与参数」；存到文件夹精简带图标「存目录」
html_p = PROTO / "index.html"
old_units = """          <div class="tb-cell">
            <div class="tb-eyebrow">出处样式</div>
            <select class="field-select toolbar-select" id="metadata-select" aria-label="出处样式">
              <option value="frontmatter" selected>Frontmatter</option>
              <option value="quote">引用块</option>
              <option value="none">不加</option>
            </select>
          </div>

          <div class="tb-cell">
            <div class="tb-eyebrow">转换参数<span id="custom-param-dot" class="badge-dot" style="background:var(--brand-600);display:none;" title="存在自定义参数"></span></div>
            <button class="btn btn-secondary" id="btn-open-drawer" type="button" aria-haspopup="dialog"><svg class="icon"><use href="#i-sliders"/></svg>高级设置</button>
          </div>"""
new_units = """          <div class="tb-cell">
            <div class="tb-eyebrow">出处与参数<span id="custom-param-dot" class="badge-dot" style="background:var(--brand-600);display:none;" title="存在自定义参数"></span></div>
            <div class="tb-inline">
              <select class="field-select toolbar-select" id="metadata-select" aria-label="出处样式" style="width:126px;">
                <option value="frontmatter" selected>Frontmatter</option>
                <option value="quote">引用块</option>
                <option value="none">不加</option>
              </select>
              <button class="btn btn-secondary" id="btn-open-drawer" type="button" aria-haspopup="dialog" style="padding:0 11px;"><svg class="icon"><use href="#i-sliders"/></svg>高级设置</button>
            </div>
          </div>"""
replace_once(html_p, old_units, new_units)

replace_once(html_p,
    '<button class="btn btn-secondary" id="btn-export-folder" type="button" title="浏览器支持时选择本地目录直接写入"><svg class="icon"><use href="#i-folder"/></svg>存到文件夹</button>',
    '<button class="btn btn-secondary" id="btn-export-folder" type="button" title="保存到本地文件夹（浏览器支持时目录直写）" aria-label="保存到本地文件夹" style="padding:0 11px;"><svg class="icon"><use href="#i-folder"/></svg>存目录</button>')

# 3. app.js：模拟网页 <img> 改为带内联 SVG src 的真实可见配图（零外部请求）
js_p = PROTO / "app.js"
svg_img_1 = "data:image/svg+xml;charset=utf-8," + "%3Csvg%20xmlns='http://www.w3.org/2000/svg'%20width='560'%20height='80'%20viewBox='0%200%20560%2080'%3E%3Crect%20width='560'%20height='80'%20rx='6'%20fill='%23EEF2FF'/%3E%3Cpath%20d='M30%2062L65%2030l24%2022l28-26l38%2036z'%20fill='%23818CF8'/%3E%3Ccircle%20cx='52'%20cy='22'%20r='7'%20fill='%234F46E5'/%3E%3Ctext%20x='185'%20y='46'%20font-family='sans-serif'%20font-size='14'%20fill='%234338CA'%3E%E6%9E%B6%E6%9E%84%E7%A4%BA%E6%84%8F%E5%9B%BE%EF%BC%88%E5%86%85%E8%81%94%E7%A4%BA%E4%BE%8B%EF%BC%89%3C/text%3E%3C/svg%3E"
svg_img_2 = "data:image/svg+xml;charset=utf-8," + "%3Csvg%20xmlns='http://www.w3.org/2000/svg'%20width='560'%20height='70'%20viewBox='0%200%20560%2070'%3E%3Crect%20width='560'%20height='70'%20rx='6'%20fill='%23F0FDF4'/%3E%3Crect%20x='30'%20y='22'%20width='60'%20height='26'%20rx='4'%20fill='%2334D399'/%3E%3Cpath%20d='M96%2035h30m6%200l-6-5m6%205l-6%205'%20stroke='%23059669'%20stroke-width='2'%20fill='none'/%3E%3Crect%20x='142'%20y='22'%20width='60'%20height='26'%20rx='4'%20fill='%2334D399'/%3E%3Cpath%20d='M208%2035h30m6%200l-6-5m6%205l-6%205'%20stroke='%23059669'%20stroke-width='2'%20fill='none'/%3E%3Crect%20x='254'%20y='22'%20width='60'%20height='26'%20rx='4'%20fill='%2334D399'/%3E%3Ctext%20x='345'%20y='41'%20font-family='sans-serif'%20font-size='13'%20fill='%23065F46'%3E%E6%B5%81%E6%B0%B4%E7%BA%BF%E6%8F%90%E5%8F%96%E7%A4%BA%E6%84%8F%3C/text%3E%3C/svg%3E"

replace_once(js_p, "img.sim-img{display:block;width:100%;height:44px;background:linear-gradient(135deg,#E0E7FF,#F1F5F9);border:1px solid #CBD5E1;border-radius:4px;margin:6px 0;}",
             "img.sim-img{display:block;width:100%;height:auto;max-height:70px;object-fit:cover;border-radius:6px;margin:8px 0;border:1px solid #E0E7FF;}")
replace_once(js_p, '<img class="sim-img" alt="架构示意图">', f'<img class="sim-img" src="{svg_img_1}" alt="架构示意图">')
replace_once(js_p, '<img class="sim-img" alt="流程示意">', f'<img class="sim-img" src="{svg_img_2}" alt="流程示意">')

# 4. app.js：正文长段落按语义句拆行（控制单行宽度，软换行更专业且不撑出横向滚动）
old_para = """    parts.push(
      '在将技术网页转换为 Markdown 时，最影响可用性的往往不是转换本身，而是侧栏链接、订阅弹窗与重复副本混入正文，造成内容缺失或冗余重复。' +
      '详见 ' + buildLinkMd('线性预处理设计文档', 'https://example.com/spec/pipeline') + '。'
    );
    if (!state.removeEmptyLinks) parts.push('附：' + (state.linkStyle === 'referenced' ? '[空锚点跳转]' : '[空锚点跳转](#)') + '（演示关闭空链接清理保留原样）。');
    const zw = state.stripZeroWidth ? '' : '（含零宽字符\\u200b残留）';
    parts.push('可靠的做法是先恢复折叠正文与抢救公式媒体，再基于渲染后的真实可见性区分正文与噪音，让后续规则只处理干净的 DOM 子树' + zw + '。');"""
new_para = """    parts.push(
      '在将技术网页转换为 Markdown 时，最影响可用性的往往不是转换本身，\\n而是侧栏链接、订阅弹窗与重复副本混入正文，造成内容缺失或冗余重复。\\n' +
      '更多细节见 ' + buildLinkMd('线性预处理设计文档', 'https://example.com/spec/pipeline') + '。'
    );
    if (!state.removeEmptyLinks) parts.push('附：' + (state.linkStyle === 'referenced' ? '[空锚点跳转]' : '[空锚点跳转](#)') + '（关闭清理演示）。');
    const zw = state.stripZeroWidth ? '' : '（含零宽字符\\u200b残留）';
    parts.push('可靠的做法是先恢复折叠正文与抢救公式媒体，\\n再基于渲染后的真实可见性区分正文与噪音，\\n让后续规则只处理干净的 DOM 子树' + zw + '。');"""
replace_once(js_p, old_para, new_para)

# 5. app.js：onLeftFrameLoad 用 rAF 在排版稳定后再 drawOverlays + 防 srcdoc 早期 about:blank load 干扰（检查 body 内是否有 #sim-article）
old_load_fn = """  function onLeftFrameLoad() {
    drawOverlays();
    bindLeftIframeScroll();
  }"""
new_load_fn = """  function onLeftFrameLoad() {
    bindLeftIframeScroll();
    const f = $('#left-preview-iframe');
    if (!f || !f.contentDocument || !f.contentDocument.getElementById('sim-article')) return;
    requestAnimationFrame(function () {
      requestAnimationFrame(function () {
        drawOverlays();
        positionOverlays();
        updateHoverBox(session.currentCandidate);
      });
    });
  }"""
replace_once(js_p, old_load_fn, new_load_fn)

# 6. screenshot_tool.py（r2 副本）加 --virtual-time-budget=1800 确保 srcdoc 异步加载完成后再截屏
tool_p = VER2 / "screenshot_tool.py"
s = tool_p.read_text(encoding="utf-8")
old_flag = '"--run-all-compositor-stages-before-draw",'
assert old_flag in s
s = s.replace(old_flag, old_flag + '\n                "--virtual-time-budget=1800",', 1)
tool_p.write_text(s, encoding="utf-8")

print("Applied round-2 visual fixes successfully")
