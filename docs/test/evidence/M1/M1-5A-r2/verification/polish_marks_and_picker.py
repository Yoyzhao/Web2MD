from pathlib import Path

p = Path(r"E:\Desktop\Workspace2\Web2MD\docs\prototype\app.js")
s = p.read_text(encoding="utf-8")


def rep(old, new):
    global s
    assert s.count(old) == 1, f"count={s.count(old)} for {old[:80]}"
    s = s.replace(old, new, 1)


# 1. 去掉 addFloatingAutoTag 在正文上的硬贴标签（消除遮挡 h1）
old_float = """    // 隐藏重复副本（hidden）说明药丸（浮动于文章右上角，因副本本身 display:none 无盒模型）
    const art = doc.getElementById('sim-article');
    if (art) {
      const hiddenTagAnchor = { rectEl: art, offsetX: 0, offsetY: 2 };
      addFloatingAutoTag(hiddenTagAnchor, '隐藏副本已去重', {
        cat: 'hidden',
        label: '隐藏重复副本已去重',
        reason: '页面中存在响应式隐藏的重复 DOM 副本（display:none），已在 Step 5② 防重复底线中去除（任何模式均删）。',
        recover: '这是防止同一段内容重复输出的安全清理，无需找回。',
      });
    }
"""
assert old_float in s
s = s.replace(old_float, "    // 注：hidden（display:none 隐藏副本）无盒模型，不硬贴浮动标签遮挡正文，其归因在图例与漏斗说明中统一说明。\n", 1)

# 2. 把 promo-card 上移到第一段 p 之后（首屏即可看到红斜纹标记）
promo_html = "    '    <div class=\"promo-card\" data-mark-key=\"promo-card\" data-uid=\"1009\"><b>推广专区：</b>限时领取精品课程优惠券，点击立即抢购 &gt;&gt;</div>',\n"
assert promo_html in s, "promo line not found"
s = s.replace(promo_html, "", 1)
anchor_p1 = "    '    <p>在将技术网页转换为 Markdown 时，最影响可用性的往往不是转换本身，而是侧栏链接、订阅弹窗与重复副本混入正文，造成内容缺失或冗余重复。</p>',\n"
assert anchor_p1 in s
s = s.replace(anchor_p1, anchor_p1 + promo_html, 1)

# 3. #pick=1 hash 预览预置一个悬停高亮示例框（真实点击点选按钮进入时不预置，鼠标移动实时跟随）
old_pick_hash = """    if (has('pick=1')) {
      enterPointSelect();
    }"""
new_pick_hash = """    if (has('pick=1')) {
      enterPointSelect();
      const trySeed = (n) => {
        if (isReadablePreview() && $('#left-preview-iframe').contentDocument.querySelector('#sim-article > p')) {
          session.currentCandidate = $('#left-preview-iframe').contentDocument.querySelector('#sim-article > p');
          updateHoverBox(session.currentCandidate);
        } else if (n > 0) setTimeout(() => trySeed(n - 1), 80);
      };
      setTimeout(() => trySeed(8), 60);
    }"""
rep(old_pick_hash, new_pick_hash)

# 4. 漏斗范围归因 Popover 补充 hidden 与 structure 等 9 类别摘要说明（保持已覆盖完整归因）
old_scope_pop = "'<p>原始网页含侧栏推广（feature）、高链接密度导航（link-density）、顶部导航与底部结构（structure）、悬浮订阅/客服挂件（float）及范围外模块（scope）。预处理流水线在进入 Turndown 前将其裁减，<b>不是转换器丢字</b>。</p>"
new_scope_pop = "'<p>原始网页中的噪音在进入 Turndown 前被裁减（<b>不是转换器丢字</b>）：侧栏推广（feature）、高链接密度导航（link-density）、外围结构（structure）、悬浮挂件（float）、范围外模块（scope），以及响应式隐藏重复副本（hidden，任何模式均按防重复底线去除，不占盒模型故不画浮动框）。</p>"
rep(old_scope_pop, new_scope_pop)

p.write_text(s, encoding="utf-8")
import subprocess
r = subprocess.run(["node", "--check", str(p)], capture_output=True, text=True)
assert r.returncode == 0, r.stderr
print("Polish applied and node --check PASS")
