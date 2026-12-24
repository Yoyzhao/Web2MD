from pathlib import Path

VER = Path(r"E:\Desktop\Workspace2\Web2MD\docs\test\evidence\M1\M1-5A-r1\verification")
PROTO = Path(r"E:\Desktop\Workspace2\Web2MD\docs\prototype")

# 1. styles.css 全局 [hidden] !important
css_p = PROTO / "styles.css"
css = css_p.read_text(encoding="utf-8")
anchor = "/* 键盘可见焦点 */"
assert anchor in css
css = css.replace(anchor, "/* 显隐红线：确保 hidden 属性不被 flex/inline-flex display 覆盖 */\n[hidden] { display: none !important; }\n\n" + anchor, 1)
css_p.write_text(css, encoding="utf-8")

# 2. t003_assets.py 将 promo-card 移到第一段正文之后
assets_p = VER / "t003_assets.py"
assets = assets_p.read_text(encoding="utf-8")
promo_block = """      <div class="promo-card" data-mark-key="promo-card" data-pick-key="promo">
        <strong>推广专区：</strong>限时领取 VIP 会员与精品课程优惠券，点击立即抢购 &gt;&gt;
      </div>
"""
assert promo_block in assets
assets = assets.replace(promo_block, "", 1)
target_p = "      <p>可靠的做法是先恢复折叠正文与抢救公式媒体，再基于渲染后的真实可见性区分正文与噪音，让后续规则只处理干净的 DOM 子树。</p>\n"
assert target_p in assets
assets = assets.replace(target_p, target_p + promo_block, 1)
assets_p.write_text(assets, encoding="utf-8")

# 3. t003_js_part.py 修改
js_p = VER / "t003_js_part.py"
js = js_p.read_text(encoding="utf-8")

# 3a. 角标碰撞避让
old_badge_style = """      badge.style.top = Math.max(4, r.top + 3) + 'px';
      badge.textContent = it.label;"""
new_badge_style = """      let bt = Math.max(4, r.top + 3);
      // 角标碰撞自动下移避让，避免重叠遮挡
      let tries = 0;
      while (tries < 12) {
        let overlap = false;
        for (const pb of session._placedBadges || []) {
          if (!(r.left + 6 + 220 < pb.l || r.left + 6 > pb.r || bt + 20 < pb.t || bt > pb.b)) { overlap = true; break; }
        }
        if (!overlap) break;
        bt += 21; tries++;
      }
      session._placedBadges = session._placedBadges || [];
      session._placedBadges.push({ l: r.left + 6, r: r.left + 6 + 210, t: bt, b: bt + 20 });
      badge.style.top = bt + 'px';
      badge.textContent = it.label;"""
assert old_badge_style in js
js = js.replace(old_badge_style, new_badge_style, 1)

# 在 drawOverlays 清空后重置 _placedBadges
js = js.replace("    layer.innerHTML = '';\n", "    layer.innerHTML = '';\n    session._placedBadges = [];\n", 1)

# 3b. loadSample 支持 silent
js = js.replace("  function loadSample(key) {", "  function loadSample(key, silent) {", 1)
old_notice_end = """    showNotice(noteText, 'info');
    showToast('已载入示例：' + meta.title);"""
new_notice_end = """    if (!silent) {
      showNotice(noteText, 'info');
      showToast('已载入示例：' + meta.title);
    }"""
assert old_notice_end in js
js = js.replace(old_notice_end, new_notice_end, 1)

# 3c. hash 全部同步执行 + silent
old_hash = js[js.index("    // hash 快速演示入口"):]
new_hash = """    // hash 快速演示入口（同步执行确保首屏即稳定状态；静默模式不弹 toast 遮工作区）：#demo=1、#marks=1、#pick=1、#modal=...
    if (location.hash) {
      const h = location.hash;
      if (h.indexOf('demo=1') !== -1 || h.indexOf('marks=1') !== -1 || h.indexOf('pick=1') !== -1 || h.indexOf('modal=') !== -1) {
        loadSample('denoise-demo', true);
      }
      if (h.indexOf('marks=1') !== -1) {
        S.onlyInScope = false; $('#chk-only-inscope').checked = false; S.markRemoved = true; $('#chk-mark-removed').checked = true;
        refreshAllPreview();
      }
      if (h.indexOf('pick=1') !== -1) {
        $('#btn-toggle-pick').click();
      }
      const mm = h.match(/modal=(dirty|export|help)/);
      if (mm) {
        if (mm[1] === 'dirty') { $('#md-editor').value += '\\n<!-- 手动添加的备注 -->'; $('#md-editor').dispatchEvent(new Event('input')); openDirtyModal('切换内容模式将覆盖右栏手改内容。'); }
        else if (mm[1] === 'export') { $('#export-html-options').hidden = false; $('#export-format-badge').textContent = '单文件 HTML .html'; openModal('modal-export'); }
        else openModal('modal-help');
      }
    }
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
\"\"\"
"""
js = js[:js.index("    // hash 快速演示入口")] + new_hash
js_p.write_text(js, encoding="utf-8")
print("Applied T-003 visual patches successfully")
