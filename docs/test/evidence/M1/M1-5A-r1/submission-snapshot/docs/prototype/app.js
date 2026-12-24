/* Web2MD 5A 原型交互脚本（纯前端内存模拟，零网络请求、零 localStorage 写入） */
(function () {
  'use strict';

  const ProtoApp = window.ProtoApp = window.ProtoApp || {};

  // 原型内存状态（不写入 localStorage）
  const state = {
    inputTab: 'url',
    contentMode: 'smart',
    imageMode: 'online',
    metadataStyle: 'frontmatter',
    drawerOpen: false,
    lastFocusBeforeDrawer: null,
    pointSelectActive: false,
    pointSubMode: 'include',
    onlyInScope: true,
    markRemoved: true,
    syncScroll: false,
    leftView: 'preview',
    rightView: 'markdown',
    isDirty: false,
    lockedSelector: '',
    excludeStack: [],
    undoStack: [],
    contentLoaded: false,
    currentSampleTitle: '',
  };
  ProtoApp.state = state;

  function $all(sel, root) { return Array.from((root || document).querySelectorAll(sel)); }
  ProtoApp.$all = $all;

  function bindRadioGroup(container, attrName, onChange) {
    if (!container) return;
    container.addEventListener('click', function (e) {
      const btn = e.target.closest('button[role="radio"]');
      if (!btn || btn.disabled || !container.contains(btn)) return;
      $all('button[role="radio"]', container).forEach(function (b) { b.setAttribute('aria-checked', 'false'); });
      btn.setAttribute('aria-checked', 'true');
      if (typeof onChange === 'function') onChange(btn.getAttribute(attrName), btn);
    });
    container.addEventListener('keydown', function (e) {
      if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
      const items = $all('button[role="radio"]:not(:disabled)', container);
      if (!items.length) return;
      const cur = items.indexOf(document.activeElement);
      if (cur === -1) return;
      e.preventDefault();
      const nextIdx = (cur + (e.key === 'ArrowRight' ? 1 : -1) + items.length) % items.length;
      items[nextIdx].focus();
      items[nextIdx].click();
    });
  }
  ProtoApp.bindRadioGroup = bindRadioGroup;

  // ---- T-002 抽屉控制 ----
  const drawer = document.getElementById('advanced-drawer');
  const backdrop = document.getElementById('drawer-backdrop');
  const openDrawerBtn = document.getElementById('btn-open-drawer');

  function openDrawer(instant) {
    const active = document.activeElement;
    state.lastFocusBeforeDrawer = (active && active !== document.body) ? active : openDrawerBtn;
    state.drawerOpen = true;
    void instant;
    drawer.classList.add('is-open');
    backdrop.classList.add('is-open');
    const firstInput = drawer.querySelector('select, input, button.btn-secondary');
    if (firstInput) firstInput.focus();
  }
  function closeDrawer() {
    state.drawerOpen = false;
    drawer.classList.remove('is-open');
    backdrop.classList.remove('is-open');
    const target = (state.lastFocusBeforeDrawer && state.lastFocusBeforeDrawer !== document.body) ? state.lastFocusBeforeDrawer : openDrawerBtn;
    if (target && typeof target.focus === 'function') target.focus();
  }
  ProtoApp.openDrawer = openDrawer;
  ProtoApp.closeDrawer = closeDrawer;

  if (openDrawerBtn) openDrawerBtn.addEventListener('click', openDrawer);
  ['btn-close-drawer', 'btn-finish-drawer'].forEach(function (id) {
    const el = document.getElementById(id);
    if (el) el.addEventListener('click', closeDrawer);
  });
  if (backdrop) backdrop.addEventListener('click', closeDrawer);

  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && state.drawerOpen) {
      e.preventDefault();
      closeDrawer();
    }
  });

  // linkStyle 联动 linkReferenceStyle
  const selLinkStyle = document.getElementById('sel-link-style');
  const selLinkRef = document.getElementById('sel-link-ref');
  if (selLinkStyle && selLinkRef) {
    selLinkStyle.addEventListener('change', function () {
      selLinkRef.disabled = selLinkStyle.value !== 'referenced';
    });
  }

  // 恢复默认安全预设演示
  const btnReset = document.getElementById('btn-reset-preset');
  if (btnReset) {
    btnReset.addEventListener('click', function () {
      drawer.querySelectorAll('input[type="checkbox"]').forEach(function (cb) {
        cb.checked = cb.getAttribute('aria-label') !== 'keepAllTabs 开关';
      });
      if (selLinkStyle) selLinkStyle.value = 'inlined';
      if (selLinkRef) { selLinkRef.value = 'full'; selLinkRef.disabled = true; }
      const bullet = document.getElementById('sel-bullet');
      if (bullet) bullet.value = '-';
      btnReset.textContent = '已恢复默认 ✓';
      setTimeout(function () { btnReset.textContent = '恢复默认安全预设'; }, 1200);
    });
  }

  // ---- T-002 三输入分段切换 ----
  const inputGroup = document.querySelector('[data-input-tab="url"]') ? document.querySelector('[data-input-tab="url"]').closest('.seg-group') : null;
  const hintMap = {
    url: '输入公开或内网文章链接，后端安全抓取后本地转换（默认不抓取内网）。',
    file: '导入浏览器另存的网页文件（MHTML 单文件或 ZIP 包），自动解析编码并映射内嵌图片。',
    paste: '直接粘贴网页 HTML 源码：纯前端本地转换，无需后端接口，后端离线也能转换。',
  };
  bindRadioGroup(inputGroup, 'data-input-tab', function (tab) {
    state.inputTab = tab;
    ['url', 'file', 'paste'].forEach(function (k) {
      const p = document.getElementById('panel-' + k);
      if (p) p.hidden = k !== tab;
    });
    const hint = document.getElementById('input-hint-text');
    if (hint) hint.textContent = hintMap[tab] || '';
  });

  // ---- T-002 内容模式与图片模式切换（影响工具条说明与按钮文案） ----
  const modeDescMap = {
    'smart': '识别正文并去侧栏广告',
    'denoised-full': '保留全文并去导航/页脚/噪音',
    'raw-full': '保留完整结构（仍清隐藏与弹窗）',
  };
  const cmGroup = document.querySelector('[data-content-mode="smart"]') ? document.querySelector('[data-content-mode="smart"]').closest('.seg-group') : null;
  bindRadioGroup(cmGroup, 'data-content-mode', function (mode) {
    state.contentMode = mode;
    const d = document.getElementById('content-mode-desc');
    if (d) d.textContent = modeDescMap[mode] || '';
    const btnMain = document.getElementById('btn-export-main');
    if (btnMain) btnMain.textContent = state.imageMode === 'local' ? '导出离线包 .zip' : '导出 .md';
    if (ProtoApp.onContentModeChanged) ProtoApp.onContentModeChanged(mode);
  });

  const imGroup = document.querySelector('[data-image-mode="online"]') ? document.querySelector('[data-image-mode="online"]').closest('.seg-group') : null;
  bindRadioGroup(imGroup, 'data-image-mode', function (mode) {
    state.imageMode = mode;
    const btnMain = document.getElementById('btn-export-main');
    if (btnMain) btnMain.textContent = mode === 'local' ? '导出离线包 .zip' : '导出 .md';
    if (ProtoApp.onImageModeChanged) ProtoApp.onImageModeChanged(mode);
  });

  const metaSel = document.getElementById('metadata-select');
  if (metaSel) metaSel.addEventListener('change', function () { state.metadataStyle = metaSel.value; });

  // URL hash 快速定位（方便评审与用户直接查看特定状态）
  if (location.hash) {
    if (location.hash.indexOf('drawer=1') !== -1) openDrawer(true);
    const tabM = location.hash.match(/tab=(url|file|paste)/);
    if (tabM) {
      const btn = document.querySelector('button[data-input-tab="' + tabM[1] + '"]');
      if (btn) btn.click();
    }
  }
})();



/* ==================== T-003 对比、三色标记、点选与弹窗原型模块 ==================== */
(function () {
  'use strict';
  const P = window.ProtoApp;
  const S = P.state;
  const $ = (s, r) => document.querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));

  // 保存模拟网页源码常量（由构建脚本注入）
  const SIM_CSS = "\n  body { font-family: -apple-system, 'Segoe UI', 'Microsoft YaHei', sans-serif; margin: 0; background: #fff; color: #1f2937; font-size: 13px; line-height: 1.7; }\n  .float-sub { position: sticky; top: 0; background: #1d4ed8; color: #fff; padding: 6px 14px; font-size: 12px; display: flex; justify-content: space-between; }\n  .layout { display: grid; grid-template-columns: minmax(0, 1fr) 178px; gap: 14px; padding: 12px 14px; }\n  h1 { font-size: 20px; margin: 0 0 8px; color: #111827; }\n  h2 { font-size: 15px; margin: 14px 0 6px; color: #111827; }\n  p { margin: 0 0 9px; }\n  pre { background: #f3f4f6; padding: 8px 10px; border-radius: 6px; font-size: 11.5px; overflow: hidden; margin: 6px 0; }\n  table { border-collapse: collapse; width: 100%; font-size: 11.5px; margin: 6px 0; }\n  th, td { border: 1px solid #d1d5db; padding: 4px 7px; text-align: left; }\n  th { background: #f9fafb; }\n  .side-card { border: 1px solid #e5e7eb; border-radius: 6px; padding: 9px; margin-bottom: 10px; background: #fafafa; }\n  .side-ad { background: #fef3c7; border-color: #fcd34d; }\n  .promo-card { background: #fff7ed; border: 1px dashed #fb923c; border-radius: 6px; padding: 8px 10px; margin: 10px 0; font-size: 12px; }\n  .manual-css-box { background: #f1f5f9; border: 1px solid #cbd5e1; border-radius: 5px; padding: 6px 9px; margin: 8px 0; font-size: 11.5px; color: #334155; }\n  .float-kf { position: fixed; right: 10px; bottom: 12px; background: #fee2e2; border: 1px solid #fca5a5; color: #991b1b; border-radius: 20px; padding: 5px 12px; font-size: 11px; font-weight: 600; }\n  .article-main { outline: none; border-radius: 4px; transition: background .1s; }\n  .tag-pill { display:inline-block; background:#eef2ff; color:#3730a3; border-radius:4px; padding:1px 6px; font-size:11px; margin-bottom:6px; }\n";
  const SIM_BODY = "\n  <div class=\"float-sub\" data-mark-key=\"float-bar\"><span>\u8ba2\u9605\u6211\u4eec\u7684\u6bcf\u5468\u6280\u672f\u5468\u62a5\uff0c\u7b2c\u4e00\u65f6\u95f4\u83b7\u53d6\u6700\u65b0\u5e72\u8d27\uff01</span><span>[\u5173\u95ed]</span></div>\n  <div class=\"layout\">\n    <article class=\"article-main\" id=\"sim-article\" data-pick-key=\"article\">\n      <span class=\"tag-pill\">\u6280\u672f\u4e13\u680f \u00b7 \u539f\u6587\u6392\u7248\u6a21\u62df</span>\n      <h1 id=\"sim-title\">\u6df1\u5165\u7406\u89e3\u7f51\u9875\u6b63\u6587\u63d0\u53d6\u4e0e\u53bb\u566a\u6e05\u6d17</h1>\n      <p>\u5728\u5c06\u6280\u672f\u7f51\u9875\u8f6c\u6362\u4e3a Markdown \u65f6\uff0c\u6700\u5f71\u54cd\u53ef\u7528\u6027\u7684\u5f80\u5f80\u4e0d\u662f\u8f6c\u6362\u672c\u8eab\uff0c\u800c\u662f\u4fa7\u680f\u94fe\u63a5\u3001\u8ba2\u9605\u5f39\u7a97\u4e0e\u91cd\u590d\u526f\u672c\u6df7\u5165\u6b63\u6587\uff0c\u9020\u6210\u5185\u5bb9\u7f3a\u5931\u6216\u5197\u4f59\u91cd\u590d\u3002</p>\n      <p>\u53ef\u9760\u7684\u505a\u6cd5\u662f\u5148\u6062\u590d\u6298\u53e0\u6b63\u6587\u4e0e\u62a2\u6551\u516c\u5f0f\u5a92\u4f53\uff0c\u518d\u57fa\u4e8e\u6e32\u67d3\u540e\u7684\u771f\u5b9e\u53ef\u89c1\u6027\u533a\u5206\u6b63\u6587\u4e0e\u566a\u97f3\uff0c\u8ba9\u540e\u7eed\u89c4\u5219\u53ea\u5904\u7406\u5e72\u51c0\u7684 DOM \u5b50\u6811\u3002</p>\n      <div class=\"promo-card\" data-mark-key=\"promo-card\" data-pick-key=\"promo\">\n        <strong>\u63a8\u5e7f\u4e13\u533a\uff1a</strong>\u9650\u65f6\u9886\u53d6 VIP \u4f1a\u5458\u4e0e\u7cbe\u54c1\u8bfe\u7a0b\u4f18\u60e0\u5238\uff0c\u70b9\u51fb\u7acb\u5373\u62a2\u8d2d &gt;&gt;\n      </div>\n      <h2>\u793a\u4f8b\u4ee3\u7801\u4e0e\u914d\u7f6e\u5bf9\u7167</h2>\n      <pre><code>def clean_markdown(text: str) -&gt; str:\n    lines = [ln.strip() for ln in text.splitlines()]\n    return \"\\n\".join(ln for ln in lines if ln)</code></pre>\n      <table>\n        <thead><tr><th>\u53c2\u6570</th><th>\u9ed8\u8ba4\u503c</th><th>\u8bf4\u660e</th></tr></thead>\n        <tbody><tr><td>bulletListMarker</td><td>-</td><td>\u7edf\u4e00\u65e0\u5e8f\u5217\u8868\u7b26\u53f7</td></tr><tr><td>codeBlockStyle</td><td>fenced</td><td>\u4fdd\u7559\u4ee3\u7801\u8bed\u8a00\u6807\u7b7e</td></tr></tbody>\n      </table>\n      <div class=\"manual-css-box\" data-mark-key=\"manual-css-box\">\n        \u81ea\u5b9a\u4e49 CSS \u5ffd\u7565\u533a\uff1a\u6b64\u5904\u6a21\u62df\u88ab\u624b\u8f93\u89c4\u5219 .custom-banner \u5ffd\u7565\u7684\u6a21\u5757\n      </div>\n      <h2>\u6298\u53e0 FAQ \u4e0e\u5e38\u89c1\u8fb9\u754c</h2>\n      <p>\u5bf9\u4e8e\u4ee3\u7801\u793a\u4f8b\u4e2d\u7684\u94fe\u63a5\u6216\u8868\u683c\u7b26\u53f7\uff0c\u8f6c\u6362\u5668\u5e94\u5f53\u8df3\u8fc7\u4ee3\u7801\u5757\u539f\u6837\u4fdd\u7559\uff0c\u907f\u514d\u628a\u6559\u7a0b\u793a\u4f8b\u8bef\u5f53\u6210\u6b63\u6587\u94fe\u63a5\u5904\u7406\u3002</p>\n      <p>\u6b64\u5916\uff0c\u591a\u7cfb\u7edf\u9009\u9879\u5361\u9875\u9762\u9700\u8981\u8bc6\u522b\u5f53\u524d\u6fc0\u6d3b\u9762\u677f\uff0c\u907f\u514d\u540c\u65f6\u8f93\u51fa Windows\u3001macOS\u3001Linux \u4e09\u5957\u5b89\u88c5\u547d\u4ee4\u9020\u6210\u8bfb\u8005\u56f0\u60d1\u3002</p>\n    </article>\n    <aside class=\"side-col\">\n      <div class=\"side-card side-ad\" data-mark-key=\"side-ad\"><strong>\u5e7f\u544a\u63a8\u8350</strong><br>\u9ad8\u6548\u529e\u516c\u795e\u5668\u9650\u65f6\u7279\u60e0\uff0c\u70b9\u51fb\u4e86\u89e3\u8be6\u60c5\u3002</div>\n      <div class=\"side-card\" data-mark-key=\"side-nav\"><strong>\u70ed\u95e8\u6392\u884c</strong><br>1. \u5341\u5206\u949f\u5165\u95e8\u6307\u5357<br>2. \u5e38\u89c1\u8e29\u5751\u6c47\u603b<br>3. \u8fdb\u9636\u6280\u5de7\u5408\u96c6</div>\n    </aside>\n  </div>\n  <div class=\"float-kf\" data-mark-key=\"float-kf\">\u5728\u7ebf\u5ba2\u670d\u54a8\u8be2</div>\n";
  const CSP_META = '<meta http-equiv="Content-Security-Policy" content="script-src \'none\'; object-src \'none\'">';

  // 会话内模拟副本缓存（仅内存，不写 localStorage）
  const session = {
    sampleKey: 'denoise-demo',
    cleanMarkdownCache: '',
    manualBackupText: null,
    pendingAction: null,   // 重转类 dirty 确认暂存动作（取消完全不变）
    savedOnlyInScope: true,
    hoverEl: null,
    currentCandidate: null,
    grainHistory: [],
    dlDone: 14,
    dlTotal: 20,
    dlActive: false,
    failedItems: [
      { id: 1, url: 'https://mmbiz.qpic.cn/mmbiz_png/abc123/640?wx_fmt=png', reason: '403 防盗链拒绝（带 Referer 重试后仍失败）', removed: false },
      { id: 2, url: 'https://cdn.example.com/banners/promo-tracker.jpg', reason: 'HTML 假图（NON_IMAGE_CONTENT，不写假文件）', removed: false },
      { id: 3, url: 'https://img.example.org/timeout/large.png', reason: '连接超时 UPSTREAM_TIMEOUT', removed: false },
    ],
  };
  P.session = session;

  // 示例正文库（贴近真实转换结果）
  const BASE_ARTICLE_MD = [
    '## 示例代码与配置对照',
    '',
    '在将技术网页转换为 Markdown 时，最影响可用性的往往不是转换本身，而是侧栏链接、订阅弹窗与重复副本混入正文，造成内容缺失或冗余重复。',
    '',
    '可靠的做法是先恢复折叠正文与抢救公式媒体，再基于渲染后的真实可见性区分正文与噪音，让后续规则只处理干净的 DOM 子树。',
    '',
    '```python',
    'def clean_markdown(text: str) -> str:',
    '    lines = [ln.strip() for ln in text.splitlines()]',
    '    return " ".join(lines)',
    '```',
    '',
    '| 参数 | 默认值 | 说明 |',
    '| --- | --- | --- |',
    '| bulletListMarker | - | 统一无序列表符号 |',
    '| codeBlockStyle | fenced | 保留代码语言标签 |',
    '',
    '> 注：手输 CSS 忽略的区块不会出现在转换结果中。',
    '',
    '## 折叠 FAQ 与常见边界',
    '',
    '对于代码示例中的链接或表格符号，转换器应当跳过代码块原样保留，避免把教程示例误当成正文链接处理。',
    '',
    '此外，多系统选项卡页面需要识别当前激活面板，避免同时输出三套安装命令造成读者困惑。',
  ].join('\n');

  const PROMO_MD = '> **推广专区**：限时领取 VIP 会员与精品课程优惠券，点击立即抢购 >>\n\n';
  const RAW_EXTRA_MD = [
    '## 侧边栏热门推荐（原始全文附加块）',
    '',
    '- 十分钟入门指南',
    '- 常见踩坑汇总',
    '- 进阶技巧合集',
    '',
  ].join('\n');
  const FULL_EXTRA_MD = [
    '> 白名单嵌入视频占位：[嵌入视频：官方演示](https://www.bilibili.com/video/BV1demo)',
    '',
  ].join('\n');

  function buildSourceMetaLine() {
    const src = S.sampleKeyUrl || 'https://blog.example.com/posts/dom-cleaning';
    if (S.metadataStyle === 'frontmatter') {
      return '---\ntitle: "深入理解网页正文提取与去噪清洗"\nsource: "' + src + '"\ncreated: 2026-12-24\n---\n\n';
    }
    if (S.metadataStyle === 'quote') {
      return '> 原文：[深入理解网页正文提取与去噪清洗](' + src + ') ｜ 抓取日期：2026-12-24\n\n';
    }
    return '';
  }

  function computeBodyMarkdown() {
    if (S.lockedSelector) {
      // 锁定只输出锁定容器内容（用 sim-article 全文示意，去掉推广若被排除）
      let body = BASE_ARTICLE_MD;
      if (!S.excludeStack.some(x => x.includes('promo'))) body = body.replace('> 注：手输 CSS 忽略的区块不会出现在转换结果中。', PROMO_MD + '> 注：手输 CSS 忽略的区块不会出现在转换结果中。');
      return body;
    }
    let body = BASE_ARTICLE_MD;
    if (!S.excludeStack.some(x => x.includes('promo'))) {
      body = body.replace('> 注：手输 CSS 忽略的区块不会出现在转换结果中。', PROMO_MD + '> 注：手输 CSS 忽略的区块不会出现在转换结果中。');
    }
    if (S.contentMode === 'denoised-full' || S.contentMode === 'raw-full') {
      body = FULL_EXTRA_MD + body + '\n\n' + RAW_EXTRA_MD;
    }
    if (S.contentMode === 'raw-full') {
      body += '\n> [侧边栏相关链接文本 1] ｜ [侧边栏相关链接文本 2]（raw-full 可见静态链接文本）\n';
    }
    return body;
  }

  function computeFullMarkdown() {
    return buildSourceMetaLine() + computeBodyMarkdown();
  }

  function replaceMetadataOnly() {
    // P0-7 用例 8：精准替换文首出处块，不动手改正文，isDirty 保持不变
    const ed = $('#md-editor');
    if (!ed) return;
    const cur = ed.value;
    // 找到当前文首出处块边界（旧缓存长度估算或按 --- 闭合行/引用空行定位）
    let oldLen = 0;
    if (cur.startsWith('---')) {
      const closeIdx = cur.indexOf('\n---\n', 4);
      if (closeIdx !== -1) oldLen = closeIdx + 6;
    } else if (cur.startsWith('> 原文：')) {
      const idx = cur.indexOf('\n\n');
      if (idx !== -1) oldLen = idx + 2;
    }
    const nextMeta = buildSourceMetaLine();
    ed.value = nextMeta + cur.slice(oldLen);
    session.cleanMarkdownCache = nextMeta + session.cleanMarkdownCache.slice(0) && (buildSourceMetaLine() + computeBodyMarkdown());
    updateMetaText();
  }

  function updateFunnel() {
    const loaded = S.contentLoaded;
    const rawImg = loaded ? 20 : 0;
    let srcImg = loaded ? (S.contentMode === 'raw-full' ? 17 : S.contentMode === 'denoised-full' ? 13 : 9) : 0;
    let mdImg = srcImg;
    const mdWords = loaded ? $('#md-editor').value.replace(/\s/g, '').length : 0;
    const srcWords = loaded ? (S.contentMode === 'raw-full' ? 2260 : S.contentMode === 'denoised-full' ? 1890 : 1480) : 0;
    const cutImgs = rawImg - srcImg;
    if (!loaded) {
      $('#funnel-raw').textContent = '图 0 · 表 0 · 题 0 · 0 字';
      $('#funnel-source').textContent = '图 0 · 表 0 · 题 0 · 0 字';
      $('#funnel-md').textContent = '图 0 · 表 0 · 题 0 · 0 字';
      $('#diff-scope-btn').textContent = '范围/去噪裁减 0 张图 ▾';
      $('#funnel-cost').textContent = '耗时 0 ms';
      return;
    }
    $('#funnel-raw').textContent = `图 ${rawImg} · 表 3 · 题 9 · 2,480 字`;
    $('#funnel-source').textContent = `图 ${srcImg} · 表 2 · 题 ${S.lockedSelector ? 2 : 4} · ${srcWords} 字`;
    $('#funnel-md').textContent = `图 ${mdImg} · 表 2 · 题 ${S.lockedSelector ? 2 : 4} · ${mdWords} 字`;
    $('#diff-scope-btn').textContent = `范围/去噪裁减 ${cutImgs} 张图 ▾`;
    $('#funnel-cost').textContent = '耗时 186 ms';
  }

  function updateMetaText() {
    const el = $('#export-meta-text');
    if (el) el.textContent = S.metadataStyle === 'frontmatter' ? 'frontmatter（单 HTML 自动剥离仅显示正文）' : S.metadataStyle === 'quote' ? 'quote（引用块）' : 'none（不加出处）';
  }

  function updateDirtyUi() {
    const b = $('#dirty-badge'), r = $('#btn-reset-markdown');
    if (b) b.hidden = !S.isDirty;
    if (r) r.disabled = !S.isDirty;
  }

  function updateLockBadge() {
    const slot = $('#lock-badge-slot');
    const bar = $('#chips-bar');
    const chips = $('#exclude-chips');
    const hasChips = S.excludeStack.length > 0;
    const hasLock = !!S.lockedSelector;
    if (slot) {
      slot.innerHTML = hasLock ? '' : '';
    }
    // 工具条锁定徽标显示在工具条内
    let tbLock = $('#tb-lock-badge');
    const tb = $('#config-toolbar');
    if (tb) {
      if (hasLock && !tbLock) {
        tbLock = document.createElement('span');
        tbLock.id = 'tb-lock-badge';
        tbLock.className = 'badge badge-brand';
        tbLock.innerHTML = '<span>已锁定选取 ' + escapeHtml(S.lockedSelector.slice(0, 22)) + '</span>';
        const x = document.createElement('button');
        x.type = 'button';
        x.className = 'chip-close';
        x.style.color = 'var(--brand-800)';
        x.setAttribute('aria-label', '解除选取锁定');
        x.textContent = '×';
        x.addEventListener('click', function () { requestPointChange({ kind: 'unlock' }); });
        tbLock.appendChild(x);
        const firstGroup = tb.querySelector('.toolbar-group');
        if (firstGroup) firstGroup.appendChild(tbLock);
      } else if (hasLock && tbLock) {
        tbLock.querySelector('span').textContent = '已锁定选取 ' + S.lockedSelector.slice(0, 22);
      } else if (!hasLock && tbLock) {
        tbLock.remove();
      }
    }
    if (chips) {
      chips.innerHTML = '';
      const lbl = document.createElement('span');
      lbl.className = 'chips-label';
      lbl.textContent = '排除项';
      chips.appendChild(lbl);
      S.excludeStack.forEach(function (sel, idx) {
        const c = document.createElement('span');
        c.className = 'chip';
        const t = document.createElement('span');
        t.className = 'chip-text';
        t.textContent = '#' + (idx + 1) + ' ' + sel;
        const x = document.createElement('button');
        x.type = 'button';
        x.className = 'chip-close';
        x.setAttribute('aria-label', '删除第 ' + (idx + 1) + ' 条排除规则 ' + sel);
        x.textContent = '×';
        x.addEventListener('click', function (ev) {
          ev.stopPropagation();
          const next = S.excludeStack.slice();
          next.splice(idx, 1);
          requestPointChange({ kind: 'exclude-set', value: next });
        });
        c.appendChild(t); c.appendChild(x);
        chips.appendChild(c);
      });
    }
    if (bar) bar.hidden = !(hasChips || hasLock);
    if (bar) {
      bar.classList.toggle('has-lock-only', hasLock && !hasChips);
      bar.style.display = (hasChips || hasLock) ? '' : 'none';
    }
  }

  function escapeHtml(s) {
    return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  // 沙箱矩阵与预览构造（原型演示级：DOMParser 构造转换范围预览 vs 完整原网页标记预览）
  function buildPreviewHtml() {
    const parser = new DOMParser();
    const fullDoc = parser.parseFromString('<!DOCTYPE html><html><head></head><body>' + SIM_BODY + '</body></html>', 'text/html');
    const onlyScopeActive = !S.pointSelectActive && S.onlyInScope;
    const isMarkedMode = S.pointSelectActive || (!S.onlyInScope && S.markRemoved);
    if (onlyScopeActive) {
      // 转换范围预览：去掉标记为去噪的元素，保留干净正文
      $$('[data-mark-key]', fullDoc).forEach(function (el) {
        const k = el.getAttribute('data-mark-key');
        const isManualCss = k === 'manual-css-box';
        if (k === 'promo-card') {
          if (S.excludeStack.some(x => x.includes('promo'))) el.remove();
        } else {
          el.remove();
        }
      });
      if (S.lockedSelector) {
        // 锁定时只保留锁定容器内部
        const art = fullDoc.querySelector('#sim-article');
        const parent = art.parentElement;
        Array.from(parent.children).forEach(function (c) { if (c !== art) c.remove(); });
        Array.from(fullDoc.body.children).forEach(function (c) {
          if (c.classList.contains('layout')) {
            // 把 art 直接放入 body 前部，去掉侧栏
            art.remove();
            fullDoc.body.appendChild(art);
            c.remove();
          }
        });
      }
    } else {
      // 完整原网页展示：点选排除的块（manual）保留在网页中原色显示并叠加红色覆盖标记（P0-6 用例 6：左栏仍是完整原网页，红标只在覆盖层）
      if (S.lockedSelector) {
        // 锁定态完整网页显示所有原始区块（区外由 outside-lock 标记提示）
      }
    }
    const html = '<!DOCTYPE html><html lang="zh-CN"><head>' + CSP_META + '<meta charset="utf-8"><style>' + SIM_CSS + '</style></head><body>' + fullDoc.body.innerHTML + '</body></html>';
    const iframe = $('#left-preview-iframe');
    if (iframe) {
      const targetSandbox = isMarkedMode ? 'allow-same-origin' : '';
      // key 销毁重建：sandbox 值变化时替换 iframe 节点（模拟 React key 前缀变化）
      if (iframe.getAttribute('sandbox') !== targetSandbox) {
        const clone = iframe.cloneNode(false);
        clone.setAttribute('sandbox', targetSandbox);
        clone.id = 'left-preview-iframe';
        clone.dataset.keyPrefix = targetSandbox ? 'sandbox-dom-' : 'sandbox-isolated-';
        clone._lastSrcdoc = html;
        session.hoverEl = null; session.currentCandidate = null;
        iframe.parentNode.replaceChild(clone, iframe);
        clone.addEventListener('load', function () { drawOverlays(); });
        clone.srcdoc = html;
      } else if (iframe._lastSrcdoc !== html) {
        iframe.dataset.keyPrefix = targetSandbox ? 'sandbox-dom-' : 'sandbox-isolated-';
        iframe._lastSrcdoc = html;
        session.hoverEl = null; session.currentCandidate = null;
        iframe.addEventListener('load', function onL() { iframe.removeEventListener('load', onL); drawOverlays(); });
        iframe.srcdoc = html;
      }
    }
  }

  function buildRightPreview() {
    const rframe = $('#right-preview-iframe');
    if (!rframe) return;
    const ed = $('#md-editor');
    // 简化 Markdown 到 HTML 展示（原型演示固定样例渲染 + 用户输入文本段落安全转义）
    const src = ed ? ed.value : '';
    const bodyText = src.replace(/^---[\s\S]*?\n---\s*/, '');
    const paras = bodyText.split(/\n{2,}/).map(function (blk) {
      const t = escapeHtml(blk);
      if (t.startsWith('## ')) return '<h2>' + t.slice(3) + '</h2>';
      if (t.startsWith('```')) return '<pre><code>' + escapeHtml(t.replace(/```python\n|```/g, '')) + '</code></pre>';
      if (t.startsWith('| ')) {
        const rows = t.split('\n').filter(l => !l.includes('---'));
        const trs = rows.map(function (r, ri) {
          const cs = r.split('|').slice(1, -1).map(c => '<' + (ri === 0 ? 'th' : 'td') + '>' + c.trim() + '</' + (ri === 0 ? 'th' : 'td') + '>');
          return '<tr>' + cs.join('') + '</tr>';
        });
        return '<table>' + trs.join('') + '</table>';
      }
      return '<p>' + t.replace(/\n/g, '<br>') + '</p>';
    });
    rframe.srcdoc = '<!DOCTYPE html><html lang="zh-CN"><head>' + CSP_META + '<meta charset="utf-8"><style>' +
      'body{font-family:-apple-system,"Segoe UI","Microsoft YaHei",sans-serif;color:#1E293B;padding:16px 22px;line-height:1.7;font-size:14px;}' +
      'h1{font-size:21px;margin:0 0 12px;}h2{font-size:17px;margin:16px 0 8px;}pre{background:#F8FAFC;border:1px solid #E5E7EB;border-radius:6px;padding:10px 12px;font-family:Consolas,monospace;font-size:12px;}' +
      'table{border-collapse:collapse;width:100%;margin:8px 0;}th,td{border:1px solid #CBD5E1;padding:5px 9px;text-align:left;font-size:13px;}th{background:#F8FAFC;}' +
      'details{border:1px solid #E5E7EB;border-radius:6px;padding:6px 10px;margin-bottom:12px;background:#F8FAFC;font-size:12px;}summary{cursor:pointer;font-weight:600;}</style></head><body>' +
      '<details><summary>文档属性（非标题折叠条，点击展开）</summary><p>来源与日期属性信息（无 h1~h6 标签，不计入标题数）</p></details>' +
      '<h1>深入理解网页正文提取与去噪清洗</h1>' + paras.join('') + '</body></html>';
  }

  // 父页面覆盖标记层（OverlayManager 原型版）
  function isReadablePreview() {
    const f = $('#left-preview-iframe');
    if (!f || f.getAttribute('sandbox') !== 'allow-same-origin') return false;
    try { return !!(f.contentDocument && f.contentDocument.body); } catch (e) { return false; }
  }

  function relRectToOverlay(el) {
    const f = $('#left-preview-iframe');
    const host = $('#preview-host');
    const fr = f.getBoundingClientRect();
    const hr = host.getBoundingClientRect();
    const r = el.getBoundingClientRect();
    return { left: r.left + (fr.left - hr.left), top: r.top + (fr.top - hr.top), width: r.width, height: r.height };
  }

  function drawOverlays() {
    const layer = $('#overlay-layer');
    if (!layer) return;
    layer.innerHTML = '';
    session._placedBadges = [];
    layer.classList.toggle('pick-capture', S.pointSelectActive);
    layer.style.pointerEvents = 'none';

    // 若预览非完整标记态且非点选：不画覆盖（onlyInScope=true 纯净预览）
    if (!S.pointSelectActive && !(S.onlyInScope === false && S.markRemoved)) return;
    if (!isReadablePreview()) return;

    const doc = $('#left-preview-iframe').contentDocument;
    const items = [];
    if (!S.pointSelectActive || S.markRemoved) {
      // 侧栏与悬浮标记（scope / float）
      const autoMarks = [
        { key: 'side-ad', cat: 'feature', label: '广告词根 · 去噪', reason: '命中去噪特征词（ad/广告特征），在智能正文与全文去噪模式下移除。', recover: '如需保留可切换「全文去噪」或「原始全文」对比。' },
        { key: 'side-nav', cat: 'link-density', label: '侧栏导航 · 高链接密度', reason: '侧栏文本 <200 字且链接占比 ≥60%，按链接密度规则去噪。', recover: '可通过切换「原始全文」查看包含侧栏链接文本的完整结果。' },
        { key: 'float-bar', cat: 'float', label: '顶部悬浮订阅条', reason: '命中 position: sticky 贴顶且带关闭按钮的悬浮几何规则。', recover: '在高级设置关闭「悬浮与挂件过滤」(denoiseHiddenFloat) 可保留悬浮挂件供对照。' },
        { key: 'float-kf', cat: 'float', label: '悬浮客服挂件', reason: '右下固定定位挂件（面积 <15% 视口），按弹窗/悬浮规则移除。', recover: '关闭「悬浮与挂件过滤」(denoiseHiddenFloat) 可保留该类挂件。' },
      ];
      autoMarks.forEach(function (m) {
        const el = doc.querySelector('[data-mark-key="' + m.key + '"]');
        if (el) items.push({ el: el, kind: 'auto', label: m.label, title: m.label, reason: m.reason, recover: m.recover });
      });
      // manual-css 标记（若手输 CSS 框非空）
      const cssVal = ($('#custom-css-input') || { value: '' }).value.trim();
      const mbox = doc.querySelector('[data-mark-key="manual-css-box"]');
      if (mbox && cssVal) {
        items.push({ el: mbox, kind: 'manual-css', label: '手动 CSS 忽略', title: '手动 CSS 忽略', reason: '被手输 customCssSelectors 规则忽略：' + cssVal.split('\n')[0] + '。', recover: '请到「高级设置 → 手输排除规则」修改或删除该 CSS 选择器（此处不直接删配置）。' });
      }
      // manual 点选排除红色标记（当前排除栈中包含 promo 时）
      if (S.excludeStack.some(x => x.includes('promo') || x.includes('promo-card'))) {
        const pel = doc.querySelector('[data-mark-key="promo-card"]');
        if (pel) items.push({ el: pel, kind: 'manual', label: '已排除（点击恢复）', selector: S.excludeStack.find(x => x.includes('promo')) });
      }
    }

    items.forEach(function (it) {
      const r = relRectToOverlay(it.el);
      if (r.width < 3 || r.height < 3) return;
      const box = document.createElement('div');
      box.className = 'mark-box-abs ' + (it.kind === 'manual' ? 'mark-manual' : 'mark-auto');
      box.style.left = r.left + 'px'; box.style.top = r.top + 'px';
      box.style.width = r.width + 'px'; box.style.height = r.height + 'px';
      layer.appendChild(box);

      const badge = document.createElement('button');
      badge.type = 'button';
      badge.className = 'mark-badge mark-badge-abs' + (it.kind === 'manual' ? ' mark-badge-manual' : '');
      badge.style.left = Math.max(4, r.left + 4) + 'px';
      let bt = Math.max(4, r.top + 3);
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
      badge.textContent = it.label;
      badge.addEventListener('click', function (ev) {
        ev.stopPropagation();
        if (it.kind === 'manual') {
          // 红色标记：恢复排除（若 dirty 走确认）
          const next = S.excludeStack.filter(x => x !== it.selector);
          requestPointChange({ kind: 'exclude-set', value: next, message: '已恢复手动排除的区块' });
        } else {
          // 浅灰标记：只弹说明 Popover，不改内容
          showPopover(it.title, '<p><strong>移除原因：</strong>' + it.reason + '</p><p style="margin-top:6px;"><strong>找回建议：</strong>' + it.recover + '</p><div style="display:flex;gap:6px;margin-top:8px;"><button class="btn btn-sm btn-secondary" type="button" id="pop-switch-mode">切换查看全文去噪</button></div>', badge);
          setTimeout(function () {
            const b = document.getElementById('pop-switch-mode');
            if (b) b.addEventListener('click', function () { $('#popover-box').hidden = true; document.querySelector('[data-content-mode="denoised-full"]').click(); });
          }, 0);
        }
      });
      layer.appendChild(badge);
    });

    // 锁定容器蓝框与区外提示（outside-lock）
    if (S.lockedSelector) {
      const art = doc.querySelector('#sim-article');
      if (art) {
        const r = relRectToOverlay(art);
        const lb = document.createElement('div');
        lb.className = 'lock-ribbon';
        lb.style.left = (r.left - 3) + 'px'; lb.style.top = (r.top - 3) + 'px';
        lb.style.width = (r.width + 6) + 'px'; lb.style.height = (r.height + 6) + 'px';
        layer.appendChild(lb);
        const tag = document.createElement('span');
        tag.className = 'pick-tag';
        tag.style.position = 'absolute';
        tag.style.left = Math.max(4, r.left) + 'px'; tag.style.top = Math.max(4, r.top - 22) + 'px';
        tag.textContent = '已锁定 ' + S.lockedSelector;
        layer.appendChild(tag);
      }
      const side = doc.querySelector('.side-col');
      if (side) {
        const r = relRectToOverlay(side);
        const b = document.createElement('span');
        b.className = 'mark-badge mark-badge-abs';
        b.style.left = Math.max(4, r.left) + 'px'; b.style.top = Math.max(4, r.top) + 'px';
        b.textContent = '未在选取范围内';
        b.addEventListener('click', function (ev) {
          ev.stopPropagation();
          showPopover('未在选取范围内（outside-lock）', '<p>当前已锁定选取正文容器 <code>' + escapeHtml(S.lockedSelector) + '</code>，锁定容器以外的区域不参与转换输出，但原网页预览仍完整保留以便对照。</p><div style="margin-top:8px;"><button class="btn btn-sm btn-secondary" type="button" id="pop-unlock-btn">解除锁定恢复智能正文</button></div>', b);
          setTimeout(function () {
            const ub = document.getElementById('pop-unlock-btn');
            if (ub) ub.addEventListener('click', function () { $('#popover-box').hidden = true; requestPointChange({ kind: 'unlock' }); });
          }, 0);
        });
        layer.appendChild(b);
      }
    }

    // 点选模式：绘制悬停/当前候选橙色高亮与捕获提示
    if (S.pointSelectActive) {
      if (session.hoverEl && session.hoverEl.isConnected) {
        const r = relRectToOverlay(session.hoverEl);
        const hl = document.createElement('div');
        hl.className = 'mark-box-abs';
        hl.style.left = (r.left - 1) + 'px'; hl.style.top = (r.top - 1) + 'px';
        hl.style.width = (r.width + 2) + 'px'; hl.style.height = (r.height + 2) + 'px';
        hl.style.outline = '2px solid var(--pick-highlight-border)';
        layer.appendChild(hl);
        const tag = document.createElement('div');
        tag.style.position = 'absolute';
        tag.style.left = Math.max(4, r.left) + 'px';
        tag.style.top = Math.max(4, r.top - 23) + 'px';
        tag.className = 'pick-tag';
        tag.textContent = describeCandidate(session.hoverEl);
        layer.appendChild(tag);
      }
      // 透明捕获层覆盖预览区域（pointer-events auto），内部点击转为点选动作
      const catcher = document.createElement('div');
      catcher.style.position = 'absolute'; catcher.style.inset = '0';
      catcher.style.pointerEvents = 'auto'; catcher.style.cursor = 'crosshair';
      catcher.style.background = 'transparent';
      catcher.id = 'proto-pick-catcher';
      catcher.addEventListener('mousemove', function (ev) {
        if (!isReadablePreview()) return;
        catcher.style.pointerEvents = 'none';
        const f = $('#left-preview-iframe');
        const fr = f.getBoundingClientRect();
        const x = ev.clientX - fr.left, y = ev.clientY - fr.top;
        const hit = f.contentDocument.elementFromPoint(x, y);
        catcher.style.pointerEvents = 'auto';
        if (hit && hit !== session.hoverEl) {
          session.hoverEl = resolveMeaningfulBlock(hit);
          drawOverlays();
          // 恢复 mousemove 监听避免重绘丢失捕获层（重绘后新 catcher 会接管）
        }
      });
      catcher.addEventListener('click', function (ev) {
        ev.preventDefault(); ev.stopPropagation();
        const target = session.currentCandidate || session.hoverEl || $('#left-preview-iframe').contentDocument.querySelector('#sim-article');
        if (!target) return;
        if (S.pointSubMode === 'include') {
          const sel = selectorForElement(target);
          requestPointChange({ kind: 'lock', selector: sel, message: '已锁定选取正文：' + sel });
        } else {
          const sel = selectorForElement(target);
          if (S.excludeStack.includes(sel)) {
            showToast('该选择器已在排除列表中（去重不重复添加）');
          } else {
            requestPointChange({ kind: 'exclude-add', selector: sel, message: '已加入点选排除：' + sel });
          }
        }
      });
      layer.appendChild(catcher);
    }
  }

  function resolveMeaningfulBlock(el) {
    let cur = el;
    while (cur && cur.tagName && cur.tagName.toLowerCase() === 'body') break;
    while (cur && cur.parentElement && /^(SPAN|EM|STRONG|CODE|B|I)$/.test(cur.tagName)) {
      cur = cur.parentElement;
    }
    return cur;
  }

  function describeCandidate(el) {
    if (!el || !el.tagName) return '';
    const tag = el.tagName.toLowerCase();
    const id = el.id ? '#' + el.id : '';
    const cls = (el.className && typeof el.className === 'string') ? '.' + el.className.trim().split(/\s+/).slice(0, 2).join('.') : '';
    const chars = (el.innerText || el.textContent || '').replace(/\s+/g, '').length;
    return `${tag}${id}${cls} · ${chars} 字`;
  }

  function selectorForElement(el) {
    if (!el || !el.tagName) return 'article';
    if (el.id) return '#' + el.id;
    const tag = el.tagName.toLowerCase();
    const cls = (el.className && typeof el.className === 'string') ? '.' + el.className.trim().split(/\s+/)[0] : '';
    const base = tag + cls;
    const doc = el.ownerDocument;
    try {
      if (doc.querySelectorAll(base).length === 1) return base;
      const parent = el.parentElement;
      if (parent && parent.id) return '#' + parent.id + ' > ' + base;
    } catch (e) { /* ignore */ }
    return base || tag;
  }

  // ---- 视图与状态同步 ----
  function syncLeftPanelUi() {
    const onlyCb = $('#chk-only-inscope');
    const markCb = $('#chk-mark-removed');
    if (onlyCb) onlyCb.checked = S.onlyInScope;
    if (markCb) markCb.checked = S.markRemoved;
    const sc = $('#chk-sync-scroll');
    if (sc) sc.checked = S.syncScroll;

    // onlyInScope 在 raw-full 且无点选/手输 CSS/排除时置灰
    const customCss = ($('#custom-css-input') || { value: '' }).value.trim();
    const hasExclusions = S.excludeStack.length > 0 || !!customCss || !!S.lockedSelector;
    const disableOnly = (S.contentMode === 'raw-full' && !hasExclusions) || S.pointSelectActive;
    if (onlyCb) onlyCb.disabled = disableOnly;

    const rawNotice = $('#raw-full-notice');
    if (rawNotice) rawNotice.hidden = !(S.contentMode === 'raw-full' && !hasExclusions);

    const hint = $('#left-toggle-hint');
    if (hint) {
      if (S.pointSelectActive) hint.textContent = '点选中展示完整原网页（退出后恢复原视图）';
      else if (!S.contentLoaded) hint.textContent = '预览区与转换源同源';
      else if (S.onlyInScope) hint.textContent = '预览区与转换源同源';
      else if (S.markRemoved) hint.textContent = '完整原网页 + 三色标记（sandbox 切 allow-same-origin）';
      else hint.textContent = '完整原网页（无标记，sandbox=""）';
    }

    const pb = $('#btn-toggle-pick');
    if (pb) {
      pb.textContent = S.pointSelectActive ? '退出点选' : '点选';
      pb.setAttribute('aria-pressed', String(S.pointSelectActive));
      pb.className = S.pointSelectActive ? 'btn btn-primary btn-sm' : 'btn btn-secondary btn-sm';
    }
    const bar = $('#picker-bar');
    if (bar) bar.hidden = !S.pointSelectActive;
    if (S.pointSelectActive) {
      const tip = $('#picker-tip');
      if (tip) tip.textContent = S.pointSubMode === 'include' ? '点区域锁正文' : '点区域加排除';
      const u = $('#btn-pick-undo');
      if (u) u.disabled = !session.undoStackLen && !(session.grainHistory.length === 0 && S.excludeStack.length === 0 && !S.lockedSelector);
      // 撤销按钮初始禁用逻辑：维护显式 undoCount
      if (u) u.disabled = (S._undoCount || 0) === 0;
      $$('button[data-point-mode]').forEach(function (b) {
        b.setAttribute('aria-checked', String(b.getAttribute('data-point-mode') === S.pointSubMode));
      });
    }
  }

  function syncLeftView() {
    const src = $('#left-source-view');
    const iframe = $('#left-preview-iframe');
    const layer = $('#overlay-layer');
    if (S.leftView === 'source') {
      if (src) src.hidden = false;
      if (iframe) iframe.style.display = 'none';
      if (layer) layer.style.display = 'none';
      if (src && S.contentLoaded) {
        // 非点选且 onlyInScope 时源码显示转换源，否则显示原始 HTML（这里给出模拟对应文本）
        src.value = S.onlyInScope && !S.pointSelectActive
          ? '<article>\n  <h1>深入理解网页正文提取与去噪清洗</h1>\n  <!-- 仅看转换范围：与送入转换器的同源内容一致（已去侧栏/悬浮） -->\n  <p>在将技术网页转换为 Markdown 时，最影响可用性的往往不是转换本身……</p>\n</article>'
          : '<!DOCTYPE html><html><body>\n  <!-- 原始网页完整 HTML 源码（含侧栏、悬浮条等原始结构） -->\n  ...原始网页完整源码预览...\n</body></html>';
      }
    } else {
      if (src) src.hidden = true;
      if (iframe) iframe.style.display = '';
      if (layer) layer.style.display = '';
      if (S.contentLoaded) drawOverlays();
    }
  }

  function syncRightView() {
    const ew = $('#editor-wrap'), rw = $('#render-wrap');
    if (ew) ew.hidden = S.rightView !== 'markdown';
    if (rw) rw.hidden = S.rightView !== 'render';
    if (S.rightView === 'render') buildRightPreview();
  }

  function refreshAllPreview() {
    if (!S.contentLoaded) {
      $('#empty-guide').hidden = false;
      $('#preview-host').hidden = true;
      updateFunnel();
      return;
    }
    $('#empty-guide').hidden = true;
    $('#preview-host').hidden = false;
    buildPreviewHtml();
    syncLeftView();
    syncLeftPanelUi();
    updateFunnel();
  }

  function applyCleanConversion() {
    const md = computeFullMarkdown();
    session.cleanMarkdownCache = md;
    $('#md-editor').value = md;
    S.isDirty = false;
    updateDirtyUi();
    updateLockBadge();
    refreshAllPreview();
    if (S.rightView === 'render') buildRightPreview();
  }

  // ---- 点选提交（带 dirty 原子快照确认） ----
  function requestPointChange(action) {
    if (S.isDirty) {
      session.pendingAction = { type: 'point', action: action };
      openDirtyModal('当前存在手动修改的 Markdown，应用点选变更（锁定/排除/撤销/重置）将基于新范围重转并覆盖手改。');
      return;
    }
    commitPointAction(action);
  }

  function commitPointAction(action) {
    // 记录撤销快照
    S._undoCount = (S._undoCount || 0) + 1;
    S._lastPointSnapshot = { excludeStack: S.excludeStack.slice(), lockedSelector: S.lockedSelector };

    if (action.kind === 'lock') {
      S.lockedSelector = action.selector;
    } else if (action.kind === 'unlock') {
      S.lockedSelector = '';
    } else if (action.kind === 'exclude-add') {
      S.excludeStack = S.excludeStack.concat([action.selector]);
    } else if (action.kind === 'exclude-set') {
      S.excludeStack = action.value.slice();
    } else if (action.kind === 'undo') {
      if (S._prevSnapshot) {
        S.excludeStack = S._prevSnapshot.excludeStack.slice();
        S.lockedSelector = S._prevSnapshot.lockedSelector;
        S._prevSnapshot = null;
        S._undoCount = 0;
        applyCleanConversion();
        if (action.message) showToast(action.message);
        return;
      }
    } else if (action.kind === 'reset-all') {
      S._prevSnapshot = { excludeStack: S.excludeStack.slice(), lockedSelector: S.lockedSelector };
      S.excludeStack = [];
      S.lockedSelector = '';
      applyCleanConversion();
      const cssVal = ($('#custom-css-input') || { value: '' }).value.trim();
      showToast(cssVal ? '已清空锁定与点选排除（保留手输 CSS 规则）' : '已重置全部点选与锁定规则');
      return;
    }

    // 普通 action 保存 prevSnapshot 供单次撤销
    S._prevSnapshot = S._lastPointSnapshot;
    applyCleanConversion();
    if (action.message) showToast(action.message);
  }

  // ---- 覆盖确认弹窗（dirty） ----
  function openDirtyModal(text) {
    const prev = $('#dirty-preview-box');
    if (prev) prev.textContent = ($('#md-editor').value || '').split('\n').slice(0, 3).join('\n');
    const p = document.querySelector('#modal-dirty .dialog-body > p');
    if (p && text) p.textContent = text;
    openModal('modal-dirty');
  }

  function openModal(id) {
    $$('.modal-backdrop').forEach(function (m) { m.hidden = true; });
    const m = document.getElementById(id);
    if (m) {
      m.hidden = false;
      const focusable = m.querySelector('input:not([disabled]), button.btn-primary');
      if (focusable) focusable.focus();
    }
    $('#popover-box').hidden = true;
  }
  function closeModals() {
    $$('.modal-backdrop').forEach(function (m) { m.hidden = true; });
    // 若 dirty 弹窗被取消，回滚点选/模式视觉选中态由调用方处理
  }
  P.openModal = openModal;
  P.closeModals = closeModals;

  function showToast(msg) {
    const t = $('#proto-toast');
    if (!t) return;
    t.textContent = msg;
    t.hidden = false;
    clearTimeout(session._toastTimer);
    session._toastTimer = setTimeout(function () { t.hidden = true; }, 2600);
  }
  P.showToast = showToast;

  // Popover
  function showPopover(title, html, anchorEl) {
    const box = $('#popover-box');
    $('#popover-title').textContent = title;
    $('#popover-content').innerHTML = html;
    box.hidden = false;
    if (anchorEl) {
      const r = anchorEl.getBoundingClientRect();
      const bw = Math.min(340, window.innerWidth - 24);
      let left = r.left;
      if (left + bw > window.innerWidth - 12) left = Math.max(12, window.innerWidth - bw - 12);
      let top = r.bottom + 6;
      if (top + 180 > window.innerHeight) top = Math.max(12, r.top - 170);
      box.style.left = Math.max(12, left) + 'px';
      box.style.top = Math.max(12, top) + 'px';
    } else {
      box.style.right = '24px';
      box.style.top = '120px';
    }
  }

  // ---- 示例载入 ----
  const SAMPLE_META = {
    'code-table': { title: 'Python 代码与参数对照文章', url: 'https://docs.example.dev/guides/python-table', imageCount: 4 },
    'tasks-quote': { title: '团队发布任务清单与引用规范', url: 'https://blog.example.com/team-checklist', imageCount: 1 },
    'denoise-demo': { title: '深入理解网页正文提取与去噪清洗', url: 'https://blog.example.com/posts/dom-cleaning', imageCount: 20 },
    'math-tab': { title: '多平台安装指南：公式、Tab 与 FAQ', url: 'https://learn.example.org/install-tabs', imageCount: 8 },
  };

  function loadSample(key, silent) {
    const meta = SAMPLE_META[key] || SAMPLE_META['denoise-demo'];
    S.sampleKey = key;
    S.sampleKeyUrl = meta.url;
    S.contentLoaded = true;
    S.currentSampleTitle = meta.title;
    S.lockedSelector = '';
    S.excludeStack = key === 'denoise-demo' ? ['.promo-card'] : [];
    S._undoCount = 0; S._prevSnapshot = null;
    S.isDirty = false;
    if (key === 'denoise-demo') {
      // 去噪演示示例默认展示三色标记对照：先关闭“仅看转换范围”让用户第一眼看见完整网页+标记（或保留默认开启，点击开关即可看标记）
      // 遵循 H-4 默认 onlyInScope=true 原则，保持 onlyInScope 不变；在工具条与开关行提示关闭即可见三色。
    }
    if (key === 'math-tab') {
      session.cleanMarkdownCache = '';
    }
    applyCleanConversion();
    $('#toolbar-source-title').textContent = meta.title;
    $('#toolbar-source-title').title = meta.url;
    $('#toolbar-chars-badge').textContent = '1,480 字';
    $('#url-input').value = meta.url;
    updateFunnel();
    const noteText = key === 'denoise-demo'
      ? '已载入去噪演示：默认「仅看转换范围」开启（同源纯净预览）；取消勾选「仅看转换范围」即可查看完整原网页与三色标记对照（预置 1 条点选排除红标）。'
      : '已载入内置示例「' + meta.title + '」（模拟数据，零外部请求）。';
    if (!silent) {
      showNotice(noteText, 'info');
      showToast('已载入示例：' + meta.title);
    }
  }
  P.loadSample = loadSample;

  function showNotice(text, kind) {
    const stack = $('#notice-stack');
    if (!stack) return;
    stack.innerHTML = '';
    const d = document.createElement('div');
    d.className = 'alert alert-' + (kind || 'info');
    d.style.marginTop = '6px';
    d.setAttribute('role', 'status');
    const body = document.createElement('div');
    body.className = 'alert-body';
    body.style.fontSize = '12px';
    body.textContent = text;
    const close = document.createElement('button');
    close.className = 'btn btn-ghost btn-sm';
    close.type = 'button';
    close.textContent = '关闭';
    close.addEventListener('click', function () { stack.innerHTML = ''; });
    d.appendChild(body); d.appendChild(close);
    stack.appendChild(d);
    clearTimeout(session._noticeTimer);
    session._noticeTimer = setTimeout(function () { stack.innerHTML = ''; }, 7000);
  }

  // ---- 内容模式与 dirty 拦截钩子（覆盖 T-002 基础钩子） ----
  ProtoHookInstall();

  function ProtoHookInstall() {
    // 用 capture 监听按钮点击在 T-002 冒泡 handler 之前拦截 dirty
    const cmContainer = document.querySelector('[data-content-mode="smart"]').closest('.seg-group');
    cmContainer.addEventListener('click', function (e) {
      const btn = e.target.closest('button[data-content-mode]');
      if (!btn) return;
      const nextMode = btn.getAttribute('data-content-mode');
      if (S.isDirty && nextMode !== S.contentMode) {
        e.stopImmediatePropagation();
        e.preventDefault();
        session.pendingAction = { type: 'contentMode', value: nextMode, prevMode: S.contentMode };
        openDirtyModal('切换内容模式（' + modeLabel(S.contentMode) + ' → ' + modeLabel(nextMode) + '）会重新转换并覆盖右栏手改内容。');
      }
    }, true);

    // metadataStyle 改为精准替换文首（移除旧监听的影响：直接绑定捕获阶段覆盖并 stopImmediatePropagation）
    const ms = $('#metadata-select');
    if (ms) {
      ms.addEventListener('change', function (e) {
        e.stopImmediatePropagation();
        S.metadataStyle = ms.value;
        if (!S.contentLoaded) { updateMetaText(); return; }
        replaceMetadataOnly();
        updateFunnel();
        showToast('已精准替换出处块（正文手改与“已手动修改”状态保持不变）');
      }, true);
    }
  }

  function modeLabel(m) {
    return { smart: '智能正文', 'denoised-full': '全文去噪', 'raw-full': '原始全文' }[m] || m;
  }

  // ---- 图片本地进度模拟 ----
  function syncImageSimBar() {
    let wrap = $('#sim-dl-bar');
    if (S.imageMode === 'local' && S.contentLoaded) {
      if (!wrap) {
        wrap = document.createElement('div');
        wrap.id = 'sim-dl-bar';
        wrap.style.cssText = 'display:flex;align-items:center;gap:6px;margin-top:6px;padding:5px 10px;background:var(--warning-bg);border:1px solid var(--warning-border);border-radius:6px;font-size:12px;flex-wrap:wrap;';
        const label = document.createElement('span');
        label.id = 'sim-dl-label';
        label.style.fontWeight = '600'; label.style.color = 'var(--text-warning)';
        const b1 = document.createElement('button');
        b1.type = 'button'; b1.className = 'btn btn-sm btn-secondary'; b1.textContent = '查看失败明细（3）'; b1.id = 'btn-open-failures-inline';
        b1.addEventListener('click', function () { renderFailTable(); openModal('modal-failures'); });
        const b2 = document.createElement('button');
        b2.type = 'button'; b2.className = 'btn btn-sm btn-ghost'; b2.textContent = '模拟下载中导出提示';
        b2.addEventListener('click', function () { openDownloadingModal(); });
        wrap.appendChild(label); wrap.appendChild(b1); wrap.appendChild(b2);
        const stack = $('#notice-stack');
        stack.parentNode.insertBefore(wrap, stack);
      }
      updateDlLabel();
    } else if (wrap) {
      wrap.remove();
    }
  }

  function updateDlLabel() {
    const l = $('#sim-dl-label');
    if (l) {
      const activeFail = session.failedItems.filter(x => !x.removed).length;
      l.textContent = session.dlDone >= session.dlTotal ? `图片本地下载：已完成 ${session.dlTotal}/${session.dlTotal}（成功 ${session.dlTotal - activeFail}，未成功 ${activeFail}）` : `正在下载本地图片：${session.dlDone}/${session.dlTotal}`;
    }
  }

  function openDownloadingModal() {
    $('#dl-done-num').textContent = session.dlDone;
    $('#dl-left-num').textContent = Math.max(0, session.dlTotal - session.dlDone);
    $('#dl-progress-badge').textContent = session.dlDone + ' / ' + session.dlTotal;
    $('#dl-progress-fill').style.width = Math.round(session.dlDone * 100 / session.dlTotal) + '%';
    openModal('modal-downloading');
  }

  function renderFailTable() {
    const tb = $('#fail-tbody');
    if (!tb) return;
    tb.innerHTML = '';
    const active = session.failedItems.filter(x => !x.removed);
    $('#fail-count-badge').textContent = active.length + ' 项未成功';
    $('#btn-retry-failures').disabled = active.length === 0;
    $('#btn-remove-failures').disabled = active.length === 0;
    session.failedItems.forEach(function (it) {
      if (it.removed) return;
      const tr = document.createElement('tr');
      const c1 = document.createElement('td'); c1.textContent = '#' + it.id;
      const c2 = document.createElement('td');
      const u = document.createElement('button');
      u.type = 'button'; u.className = 'fail-url-btn'; u.title = it.url + '（点击复制）'; u.textContent = it.url;
      u.addEventListener('click', function () { showToast('已复制图片地址（原型演示）：' + it.url.slice(0, 38) + '…'); });
      c2.appendChild(u);
      const c3 = document.createElement('td'); c3.textContent = it.reason;
      const c4 = document.createElement('td'); c4.textContent = '保留在线链接';
      tr.appendChild(c1); tr.appendChild(c2); tr.appendChild(c3); tr.appendChild(c4);
      tb.appendChild(tr);
    });
  }

  // ---- 事件绑定 ----
  function init() {
    // 示例卡片点击
    $$('.sample-card').forEach(function (c) {
      c.addEventListener('click', function () { loadSample(c.getAttribute('data-sample')); });
    });
    $('#btn-open-samples').addEventListener('click', function () {
      if (!S.contentLoaded) { showToast('点击下方任意示例卡片即可一键载入'); return; }
      loadSample('denoise-demo');
    });

    // URL 解析与回车提交演示
    const doUrlSim = function () {
      const val = ($('#url-input').value || '').trim() || 'https://blog.example.com/posts/dom-cleaning';
      $('#url-input').value = val;
      const allowPrivate = $('#url-allow-private').checked;
      if (/^(https?:\/\/)?(127\.|localhost|192\.168\.|10\.)/i.test(val) && !allowPrivate) {
        showNotice('安全拦截 SSRF_BLOCKED：目标为内网/本机回环地址（' + val + '）。已保留上一次转换结果；如确需抓取请勾选“允许抓取内网/本机地址”（仅本次有效）。', 'error');
        return;
      }
      loadSample('denoise-demo');
      showNotice('模拟抓取完成（原型演示）：已解析 ' + val + ' 并完成本地去噪转换。', 'success');
    };
    $('#btn-parse-url').addEventListener('click', doUrlSim);
    $('#url-input').addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); doUrlSim(); } });

    // 粘贴转换演示
    $('#btn-parse-paste').addEventListener('click', function () {
      const txt = ($('#paste-input').value || '').trim();
      if (!txt) { showNotice('请输入或粘贴 HTML 源码后再转换。', 'warning'); return; }
      loadSample('code-table');
      showNotice('已完成粘贴 HTML 本地转换（纯前端模拟，无需后端在线）。', 'success');
    });
    $('#btn-clear-paste').addEventListener('click', function () { $('#paste-input').value = ''; showToast('已清空粘贴输入框'); });

    // 左栏视图切换与开关
    $$('button[data-left-view]').forEach(function (b) {
      b.addEventListener('click', function () {
        $$('button[data-left-view]').forEach(x => x.setAttribute('aria-checked', String(x === b)));
        S.leftView = b.getAttribute('data-left-view');
        syncLeftView();
      });
    });
    $$('button[data-right-view]').forEach(function (b) {
      b.addEventListener('click', function () {
        $$('button[data-right-view]').forEach(x => x.setAttribute('aria-checked', String(x === b)));
        S.rightView = b.getAttribute('data-right-view');
        syncRightView();
      });
    });

    $('#chk-only-inscope').addEventListener('change', function (e) {
      S.onlyInScope = e.target.checked;
      refreshAllPreview();
    });
    $('#chk-mark-removed').addEventListener('change', function (e) {
      S.markRemoved = e.target.checked;
      refreshAllPreview();
    });
    $('#chk-sync-scroll').addEventListener('change', function (e) {
      S.syncScroll = e.target.checked;
      showToast(S.syncScroll ? '已开启同步滚动（原型按比例联动提示）' : '已关闭同步滚动');
    });
    $('#custom-css-input').addEventListener('input', function () { drawOverlays(); });

    // 内容模式非 dirty 时钩子应用
    P.onContentModeChanged = function (mode) {
      // 若是从 modal 确认流进来，S.isDirty 已为 false
      S.contentMode = mode;
      applyCleanConversion();
    };
    P.onImageModeChanged = function (mode) {
      S.imageMode = mode;
      $('#export-img-mode-text').textContent = mode === 'local' ? '本地下载（导出包内 images/ 路径）' : '在线链接（原图地址）';
      syncImageSimBar();
      if (S.contentLoaded) {
        if (mode === 'local') {
          // 模拟 token 替换：把图片链接演示改为 images/ 相对路径（在正文末尾加示例标记）
          showToast('已切换「本地下载」：已生成模拟下载任务，可查看进度与失败明细（仅改图片 token 不改正文文字）');
        } else {
          showToast('已切回「在线链接」：图片地址还原，正文手改保持不变');
        }
      }
    };

    // dirty 编辑
    $('#md-editor').addEventListener('input', function () {
      if (!S.isDirty) {
        S.isDirty = true;
        updateDirtyUi();
      }
    });
    $('#btn-reset-markdown').addEventListener('click', function () {
      if (!S.contentLoaded) return;
      $('#md-editor').value = computeFullMarkdown();
      session.cleanMarkdownCache = $('#md-editor').value;
      S.isDirty = false;
      updateDirtyUi();
      updateFunnel();
      showToast('已重置为当前转换结果（恢复文首出处与正文）');
    });

    // 弹窗关闭按钮通用
    $$('[data-close-modal]').forEach(function (b) {
      b.addEventListener('click', function () {
        const id = b.getAttribute('data-close-modal');
        $('#' + id).hidden = true;
        if (id === 'modal-dirty') session.pendingAction = null;
      });
    });

    // dirty 弹窗按钮
    $('#btn-dirty-confirm').addEventListener('click', function () {
      session.manualBackupText = $('#md-editor').value;
      const act = session.pendingAction;
      session.pendingAction = null;
      S.isDirty = false;
      $('#modal-dirty').hidden = true;
      updateDirtyUi();
      if (act) {
        if (act.type === 'contentMode') {
          // 更新按钮选中态
          document.querySelectorAll('[data-content-mode]').forEach(function (b) {
            b.setAttribute('aria-checked', String(b.getAttribute('data-content-mode') === act.value));
          });
          S.contentMode = act.value;
          $('#content-mode-desc').textContent = { smart: '识别正文并去侧栏广告', 'denoised-full': '保留全文并去导航/页脚/噪音', 'raw-full': '保留完整结构（仍清隐藏与弹窗）' }[act.value];
          applyCleanConversion();
          refreshAllPreview();
        } else if (act.type === 'point') {
          commitPointAction(act.action);
        }
      }
      showToast('已覆盖重转，旧手改内容已保存为本次会话临时副本');
    });
    $('#btn-dirty-view-backup').addEventListener('click', function () {
      showToast('当前手改文本长度：' + ($('#md-editor').value || '').length + ' 字符（已在右栏中）');
    });

    // 导出流程
    function openExportDialog(format) {
      if (!S.contentLoaded) { showToast('请先载入示例或输入内容后再导出'); return; }
      if (S.imageMode === 'local' && session.dlDone < session.dlTotal && format !== 'force') {
        // 打开下载中弹窗前先记下目标格式
        session.pendingExportFormat = format;
        openDownloadingModal();
        return;
      }
      $('#export-format-badge').textContent = format === 'html' ? '单文件 HTML .html' : (S.imageMode === 'local' ? '离线包 .zip' : 'Markdown .md');
      $('#export-html-options').hidden = format !== 'html';
      $('#export-img-mode-text').textContent = S.imageMode === 'local' ? '本地下载（存活终检保证零本地死链）' : '在线链接（原图地址）';
      updateMetaText();
      openModal('modal-export');
    }
    $('#btn-export-main').addEventListener('click', function () { openExportDialog('main'); });
    $('#btn-export-html').addEventListener('click', function () { openExportDialog('html'); });
    $('#btn-export-folder').addEventListener('click', function () { showToast('目录直写（File System Access）：支持浏览器可直接选目录并处理同名覆盖确认（原型演示）'); });
    $('#btn-copy-md').addEventListener('click', function () {
      const txt = S.contentLoaded ? $('#md-editor').value : '';
      if (navigator.clipboard && txt) {
        navigator.clipboard.writeText(txt).then(function () { showToast('已复制当前 Markdown 到剪贴板'); }, function () { showToast('剪贴板权限受限，请手动 Ctrl+A/Ctrl+C 复制'); });
      } else {
        showToast('请先载入内容后再复制');
      }
    });
    $('#btn-export-confirm').addEventListener('click', function () {
      const name = ($('#export-filename').value || 'web2md-export').replace(/[\\/:*?"<>|]/g, '_').slice(0, 80);
      $('#modal-export').hidden = true;
      showToast('已模拟导出「' + name + '」（原型演示不实际写盘；5C 将生成 Blob 并做存活终检）');
    });

    // 下载中弹窗按钮
    $('#btn-dl-wait').addEventListener('click', function () {
      session.dlDone = session.dlTotal;
      $('#modal-downloading').hidden = true;
      updateDlLabel();
      showToast('图片下载已完成（模拟进度 20/20），现在可正常导出离线包');
    });
    $('#btn-dl-partial-export').addEventListener('click', function () {
      $('#modal-downloading').hidden = true;
      session.dlDone = session.dlTotal; // 导出后不再阻塞
      updateDlLabel();
      showToast('已按当前已完成部分导出，未完成图片保留原在线链接');
      openExportDialog('force');
    });

    // 图片失败明细
    $('#btn-retry-failures').addEventListener('click', function () {
      const first = session.failedItems.find(x => !x.removed);
      if (first) {
        first.removed = true;
        session.dlDone = Math.min(session.dlTotal, session.dlDone + 1);
      }
      renderFailTable();
      updateDlLabel();
      showToast('重试完成（模拟）：1 项重下成功，其余仍失败项保持在线链接');
    });
    $('#btn-remove-failures').addEventListener('click', function () {
      $('#remove-confirm-inline').hidden = false;
    });
    $('#btn-remove-confirm-no').addEventListener('click', function () {
      $('#remove-confirm-inline').hidden = true;
    });
    $('#btn-remove-confirm-yes').addEventListener('click', function () {
      let n = 0;
      session.failedItems.forEach(function (x) { if (!x.removed) { x.removed = true; n++; } });
      $('#remove-confirm-inline').hidden = true;
      renderFailTable();
      updateDlLabel();
      showToast('已移除 ' + n + ' 张失败图片引用（未动其他正文文字）');
    });

    // 帮助
    $('#btn-help').addEventListener('click', function () { openModal('modal-help'); });

    // 点选进入/子模式/浮条动作
    $('#btn-toggle-pick').addEventListener('click', function () {
      if (!S.pointSelectActive) {
        if (!S.contentLoaded) loadSample('denoise-demo');
        session.savedOnlyInScope = S.onlyInScope;
        S.pointSelectActive = true;
        S.pointSubMode = 'include';
        if (S.leftView === 'source') {
          S.leftView = 'preview';
          $$('button[data-left-view]').forEach(x => x.setAttribute('aria-checked', String(x.getAttribute('data-left-view') === 'preview')));
        }
        S.markRemoved = true; $('#chk-mark-removed').checked = true;
        refreshAllPreview();
        showToast('已进入点选模式（自动展示完整原网页，默认「点选正文」，Esc 退出）');
      } else {
        exitPointSelect();
      }
    });
    P.exitPointSelect = exitPointSelect;

    function exitPointSelect() {
      S.pointSelectActive = false;
      session.hoverEl = null;
      session.currentCandidate = null;
      session.grainHistory = [];
      S.onlyInScope = session.savedOnlyInScope;
      refreshAllPreview();
      showToast('已退出点选：已清理覆盖与监听，恢复进入前的「仅看转换范围」设置');
    }

    $$('button[data-point-mode]').forEach(function (b) {
      b.addEventListener('click', function () {
        S.pointSubMode = b.getAttribute('data-point-mode');
        syncLeftPanelUi();
      });
    });
    $('#btn-pick-up').addEventListener('click', function () {
      if (!S.pointSelectActive || !isReadablePreview()) return;
      const doc = $('#left-preview-iframe').contentDocument;
      const cur = session.currentCandidate || session.hoverEl || doc.querySelector('#sim-article');
      const parent = cur && cur.parentElement;
      if (parent && parent.tagName.toLowerCase() !== 'html') {
        session.grainHistory.push(cur);
        session.currentCandidate = parent.tagName.toLowerCase() === 'html' ? doc.body : parent;
        if (session.currentCandidate.tagName.toLowerCase() === 'body') showToast('已达最大选择粒度上限 body');
      } else {
        session.currentCandidate = doc.body;
        showToast('已达最大选择粒度上限 body');
      }
      session.hoverEl = session.currentCandidate;
      drawOverlays();
    });
    $('#btn-pick-down').addEventListener('click', function () {
      if (!S.pointSelectActive) return;
      if (session.grainHistory.length) {
        session.currentCandidate = session.grainHistory.pop();
        session.hoverEl = session.currentCandidate;
        drawOverlays();
      } else {
        showToast('已在当前最小粒度');
      }
    });
    $('#btn-pick-undo').addEventListener('click', function () {
      if ((S._undoCount || 0) === 0) return;
      if (S._prevSnapshot) {
        const snap = S._prevSnapshot;
        // 恢复上一状态并清撤销栈
        S.lockedSelector = snap.lockedSelector;
        S.excludeStack = snap.excludeStack.slice();
        S._prevSnapshot = null;
        S._undoCount = 0;
        applyCleanConversion();
        showToast('已撤销上次点选操作');
      }
    });
    $('#btn-pick-reset').addEventListener('click', function () { requestPointChange({ kind: 'reset-all' }); });
    $('#btn-pick-done').addEventListener('click', exitPointSelect);

    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') {
        const anyModalOpen = $$('.modal-backdrop').some(m => !m.hidden);
        if (anyModalOpen) {
          closeModals();
          session.pendingAction = null;
          e.preventDefault();
          return;
        }
        if (!$('#popover-box').hidden) { $('#popover-box').hidden = true; e.preventDefault(); return; }
        if (S.pointSelectActive && !S.drawerOpen) {
          const ae = document.activeElement;
          if (ae && (ae.tagName === 'TEXTAREA' || (ae.tagName === 'INPUT' && ae.type === 'text'))) {
            // 输入框内 Esc 仍可退出点选（Esc 不劫持方向键），这里保留退出
          }
          exitPointSelect();
          e.preventDefault();
        }
      }
      if (S.pointSelectActive && !S.drawerOpen && (e.key === 'ArrowUp' || e.key === 'ArrowDown')) {
        const ae = document.activeElement;
        if (ae && (ae.tagName === 'INPUT' || ae.tagName === 'TEXTAREA')) return;
        e.preventDefault();
        document.getElementById(e.key === 'ArrowUp' ? 'btn-pick-up' : 'btn-pick-down').click();
      }
    });

    // 分栏拖拽与等宽复位
    const divider = $('#split-divider');
    let dragging = false;
    if (divider) {
      divider.addEventListener('pointerdown', function (e) {
        dragging = true; divider.setPointerCapture(e.pointerId); e.preventDefault();
      });
      divider.addEventListener('pointermove', function (e) {
        if (!dragging) return;
        const wrap = $('#split-container').getBoundingClientRect();
        let pct = (e.clientX - wrap.left) / wrap.width;
        pct = Math.min(0.8, Math.max(0.2, pct));
        $('#pane-left').style.width = `calc(${(pct * 100).toFixed(2)}% - 4px)`;
        $('#pane-right').style.width = `calc(${((1 - pct) * 100).toFixed(2)}% - 4px)`;
        if (S.contentLoaded) drawOverlays();
      });
      divider.addEventListener('pointerup', function (e) { dragging = false; try { divider.releasePointerCapture(e.pointerId); } catch (err) {} });
      divider.addEventListener('dblclick', resetSplitEqual);
      divider.addEventListener('keydown', function (e) { if (e.key === 'Enter') resetSplitEqual(); });
    }
    $('#btn-split-equal').addEventListener('click', resetSplitEqual);
    function resetSplitEqual() {
      $('#pane-left').style.width = 'calc(50% - 4px)';
      $('#pane-right').style.width = 'calc(50% - 4px)';
      if (S.contentLoaded) drawOverlays();
      showToast('已恢复 50:50 等宽分栏');
    }
    window.addEventListener('resize', function () { if (S.contentLoaded) drawOverlays(); });

    // 漏斗与帮助 Popover
    $('#diff-scope-btn').addEventListener('click', function () {
      showPopover('为什么内容变少了？（去噪裁减说明）',
        '<p>本次从原始 HTML 到转换源裁减了侧栏导航、悬浮订阅条与广告块等噪音区域（非正文元素）。点击左栏浅灰标记可逐条查看原因。</p><div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:8px;"><button class="btn btn-sm btn-secondary" type="button" id="pop-btn-rawview">查看完整原网页</button><button class="btn btn-sm btn-ghost" type="button" id="pop-btn-denoise">切全文去噪对比</button></div>');
      setTimeout(function () {
        const a = $('#pop-btn-rawview'); if (a) a.addEventListener('click', function () { $('#popover-box').hidden = true; S.onlyInScope = false; $('#chk-only-inscope').checked = false; refreshAllPreview(); });
        const b = $('#pop-btn-denoise'); if (b) b.addEventListener('click', function () { $('#popover-box').hidden = true; if (S.isDirty) { session.pendingAction = { type: 'contentMode', value: 'denoised-full' }; openDirtyModal('切到全文去噪将覆盖当前手改。'); } else { document.querySelector('[data-content-mode="denoised-full"]').click(); } });
      }, 0);
    });
    $('#diff-md-btn').addEventListener('click', function () { $('#diff-scope-btn').click(); });
    $('#btn-funnel-info').addEventListener('click', function () { $('#diff-scope-btn').click(); });
    $('[data-popover="image-help"]').addEventListener('click', function (e) {
      showPopover('图片模式说明', '<p><strong>在线链接（默认）</strong>：Markdown 中图片保持原网页在线地址，不请求图片下载接口；导出单 HTML 时可选择内嵌图片。</p><p><strong>本地下载</strong>：后端下载图片并做魔数与 SVG 安全校验，落盘为 images/ 相对路径；导出离线 ZIP 或目录直写零死链。</p>', e.currentTarget);
    });
    $('#btn-close-popover').addEventListener('click', function () { $('#popover-box').hidden = true; });
    document.addEventListener('click', function (e) {
      const box = $('#popover-box');
      if (!box.hidden && !box.contains(e.target) && !e.target.closest('[data-popover]') && !e.target.closest('.mark-badge-abs')) {
        box.hidden = true;
      }
    });

    // hash 快速演示入口（同步执行确保首屏即稳定状态；静默模式不弹 toast 遮工作区）：#demo=1、#marks=1、#pick=1、#modal=...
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
        if (mm[1] === 'dirty') { $('#md-editor').value += '\n<!-- 手动添加的备注 -->'; $('#md-editor').dispatchEvent(new Event('input')); openDirtyModal('切换内容模式将覆盖右栏手改内容。'); }
        else if (mm[1] === 'export') { $('#export-html-options').hidden = false; $('#export-format-badge').textContent = '单文件 HTML .html'; openModal('modal-export'); }
        else openModal('modal-help');
      }
      const tEl = document.getElementById('proto-toast');
      if (tEl) tEl.hidden = true;
    }
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();

