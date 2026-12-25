/* ==========================================================================
   Web2MD 5A 交互原型（M1-5A-r2 修订版）
   纯原生 JS · 无外部 CDN · 不写本地持久存储 · 预览 iframe 永不执行脚本
   字段命名对齐 api-contract.md ConversionSettings / ConversionResult 数据字典
   ========================================================================== */
(function () {
  'use strict';

  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  const escapeHtml = (s) => String(s == null ? '' : s)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#39;');

  // ---------------- 状态（与契约字段同名） ----------------
  const DEFAULT_SETTINGS = {
    preset: 'default-gfm',
    contentMode: 'smart',
    bulletListMarker: '-',
    headingStyle: 'atx',
    codeBlockStyle: 'fenced',
    emDelimiter: '_',
    strongDelimiter: '**',
    linkStyle: 'inlined',
    linkReferenceStyle: 'full',
    hr: '---',
    tables: true,
    strikethrough: true,
    taskListItems: true,
    keepImages: true,
    removeEmptyLinks: true,
    keepMathLatex: true,
    smartCodeBlock: true,
    tableSafety: true,
    stripZeroWidth: true,
    keepAllTabs: false,
    keepMediaPlaceholders: true,
    denoiseHiddenFloat: true,
    denoiseFeatureDensity: true,
    metadataStyle: 'frontmatter',
    imageMode: 'online',
    includeSelector: '',
    includeTargetUid: null,
    pickedExcludeStack: [],
    customCssSelectors: [],
  };

  const state = Object.assign({}, DEFAULT_SETTINGS, {
    inputTab: 'url',
    leftView: 'preview',
    rightView: 'markdown',
    onlyInScope: true,
    markRemoved: true,
    syncScroll: false,
    isDirty: false,
    contentLoaded: false,
    backendOnline: true,
    pointSelectActive: false,
    pointSubMode: 'include',
    isLoading: false,
  });

  const session = {
    metadataLength: 0,
    sourceTitle: '',
    sourceUrl: 'https://blog.example.com/posts/dom-cleaning',
    sampleKey: 'denoise-demo',
    manualBackupText: null,
    pendingAction: null,       // dirty 确认暂存动作 { run: fn, rollbackUi: fn, kind?: string }
    pendingPointDraft: null,   // 5B 点选原子暂存 { includeSelector, includeTargetUid, pickedExcludeStack } | null
    pendingPointKind: null,    // 暂存锁定目标类型（article/pre/table/p），不混入契约三键结构
    pendingPlainText: null,    // 纯文本粘贴确认暂存 { txt, base }
    resourceExpired: false,    // 临时资源过期演示标记
    customBodyMarkdown: null,  // 纯文本粘贴真实段落结果（普通示例/URL 为 null）
    activeStateDemo: '',       // 当前 5B 状态切换器激活的 state key
    lastHealthProbeAt: null,   // 5s 健康探测模拟最近触发时刻
    healthProbeTimer: null,
    savedOnlyInScope: true,
    currentCandidate: null,    // 点选当前候选元素
    grainHistory: [],          // ↑/↓ 粒度回退栈
    includeTargetKind: 'article',
    urlTimer: null,
    dlTimer: null,
    dlTotal: 10,
    dlDone: 0,
    dlActive: false,
    dlCancelledNotice: false,
    // 10 个图片槽位（前 3 个对应正文 Markdown 中可见图片，其余为页面配图计数）
    imgSlots: [],
    lastCleanMarkdown: '',
    lastApplyMs: 11,
    _toastTimer: null,
    _noticeTimers: new Map(),
    syncLock: false,
    drawerLastFocus: null,
    lastSettingsBackup: {},
    removeConfirmVisible: false,
    lastExportName: '',
    staticHashMode: false,
  };

  // 图片槽位模板（id 1..10；1、2、3 对应正文图片行）
  const IMG_TEMPLATE = [
    { id: 1, file: 'img-01.png', url: 'https://cdn.example.com/assets/arch-diagram.png', alt: '架构示意图', bodyIdx: 0, failReason: '' },
    { id: 2, file: 'img-02.png', url: 'https://cdn.example.com/assets/pipeline-flow.png', alt: '流水线示意', bodyIdx: 1, failReason: '' },
    { id: 3, file: 'img-03.png', url: 'https://mmbiz.qpic.cn/mmbiz_png/demo/640?wx_fmt=png', alt: '示例截图', bodyIdx: 2, failReason: '403 防盗链拒绝（带 Referer 重试仍失败）' },
    { id: 4, file: 'img-04.png', url: 'https://cdn.example.com/assets/bench-1.png', alt: '基准测试图 1', bodyIdx: -1, failReason: '' },
    { id: 5, file: 'img-05.png', url: 'https://cdn.example.com/assets/bench-2.png', alt: '基准测试图 2', bodyIdx: -1, failReason: '' },
    { id: 6, file: 'img-06.png', url: 'https://cdn.example.com/assets/bench-3.png', alt: '基准测试图 3', bodyIdx: -1, failReason: '' },
    { id: 7, file: 'img-07.png', url: 'https://img.example.org/slow/non-image.jpg', alt: '其他配图 4', bodyIdx: -1, failReason: 'HTML 假图（NON_IMAGE_CONTENT，不写假文件）' },
    { id: 8, file: 'img-08.png', url: 'https://cdn.example.com/assets/bench-5.png', alt: '其他配图 5', bodyIdx: -1, failReason: '' },
    { id: 9, file: 'img-09.png', url: 'https://cdn.example.com/assets/bench-6.png', alt: '其他配图 6', bodyIdx: -1, failReason: '' },
    { id: 10, file: 'img-10.png', url: 'https://img.example.org/timeout/p10.png', alt: '其他配图 7', bodyIdx: -1, failReason: '连接超时 UPSTREAM_TIMEOUT（>15s）' },
  ];

  function resetImgSlots(doneCount) {
    session.imgSlots = IMG_TEMPLATE.map((t, idx) => {
      let status = 'pending';
      if (idx < (doneCount || 0)) {
        status = t.failReason ? 'failed' : 'ready';
      }
      return { id: t.id, file: t.file, url: t.url, alt: t.alt, status: status, failReason: t.failReason, removed: false };
    });
    session.dlDone = doneCount || 0;
    session.dlTotal = IMG_TEMPLATE.length;
  }
  resetImgSlots(0);

  // ---------------- 模拟原网页片段（含 nav/侧栏/悬浮/正文/隐藏副本占位） ----------------
  const SIM_CSS = [
    'body{font-family:"Segoe UI","Microsoft YaHei",sans-serif;margin:0;color:#1E293B;font-size:13px;line-height:1.7;background:#fff;}',
    '.top-nav{background:#F8FAFC;border-bottom:1px solid #E2E8F0;padding:7px 14px;font-size:12px;color:#334155;display:flex;gap:18px;}',
    '.float-bar{background:#4338CA;color:#fff;padding:5px 14px;font-size:12px;display:flex;justify-content:space-between;}',
    '.layout{display:grid;grid-template-columns:minmax(0,1fr) 172px;gap:14px;padding:12px 14px;}',
    'h1{font-size:20px;margin:0 0 8px;color:#0F172A;} h2{font-size:15px;margin:14px 0 6px;color:#0F172A;} p{margin:0 0 9px;}',
    'pre{background:#F1F5F9;border:1px solid #E2E8F0;padding:8px 10px;border-radius:6px;font-size:11.5px;margin:6px 0;font-family:Consolas,monospace;}',
    'table{border-collapse:collapse;width:100%;font-size:11.5px;margin:6px 0;} th,td{border:1px solid #CBD5E1;padding:4px 7px;text-align:left;} th{background:#F8FAFC;}',
    'img.sim-img{display:block;width:100%;height:auto;max-height:70px;object-fit:cover;border-radius:6px;margin:8px 0;border:1px solid #E0E7FF;}',
    '.promo-card{background:#FFF7ED;border:1px dashed #F59E0B;border-radius:6px;padding:8px 10px;margin:10px 0;font-size:12px;}',
    '.side-card{border:1px solid #E5E7EB;border-radius:6px;padding:9px;margin-bottom:10px;background:#FAFAFA;font-size:12px;}',
    '.side-ad{background:#FEF3C7;border-color:#FCD34D;}',
    '.scope-extra{margin:12px 14px;padding:9px 11px;border:1px solid #E2E8F0;background:#F8FAFC;font-size:12px;color:#475569;border-radius:6px;}',
    '.float-kf{position:fixed;right:12px;bottom:12px;background:#fff;border:1px solid #FCA5A5;color:#B91C1C;border-radius:20px;padding:4px 11px;font-size:11px;font-weight:700;}',
    '.tag-pill{display:inline-block;background:#EEF2FF;color:#4338CA;border-radius:4px;padding:1px 7px;font-size:11px;margin-bottom:6px;}',
    '.img-expired-box{margin:10px 0;padding:12px;border:1px dashed #D97706;border-radius:6px;background:#FFFBEB;color:#92400E;font-size:12px;text-align:center;}',
  ].join('');

  const SIM_BODY = [
    '<div class="top-nav" data-mark-key="top-nav"><b>Example Dev</b><span>首页</span><span>教程</span><span>工具箱</span><span>社区</span></div>',
    '<div class="float-bar" data-mark-key="float-bar"><span>订阅每周技术精选，掌握最新工程实践</span><span>×</span></div>',
    '<div class="layout">',
    '  <article id="sim-article" data-uid="1001">',
    '    <span class="tag-pill">技术专栏</span>',
    '    <h1>深入理解网页正文提取与去噪清洗</h1>',
    '    <p>在将技术网页转换为 Markdown 时，最影响可用性的往往不是转换本身，而是侧栏链接、订阅弹窗与重复副本混入正文，造成内容缺失或冗余重复。</p>',
    '    <div class="promo-card" data-mark-key="promo-card" data-uid="1009"><b>推广专区：</b>限时领取精品课程优惠券，点击立即抢购 &gt;&gt;</div>',
    '<img class="sim-img" src="data:image/svg+xml;charset=utf-8,%3Csvg%20xmlns=%27http://www.w3.org/2000/svg%27%20width=%27560%27%20height=%2780%27%20viewBox=%270%200%20560%2080%27%3E%3Crect%20width=%27560%27%20height=%2780%27%20rx=%276%27%20fill=%27%23EEF2FF%27/%3E%3Cpath%20d=%27M30%2062L65%2030l24%2022l28-26l38%2036z%27%20fill=%27%23818CF8%27/%3E%3Ccircle%20cx=%2752%27%20cy=%2722%27%20r=%277%27%20fill=%27%234F46E5%27/%3E%3Ctext%20x=%27185%27%20y=%2746%27%20font-family=%27sans-serif%27%20font-size=%2714%27%20fill=%27%234338CA%27%3E%3C/text%3E%3C/svg%3E" alt="架构示意图">',
    '    <p>可靠的做法是先恢复折叠正文与抢救公式媒体，再基于渲染后的真实可见性区分正文与噪音，让后续规则只处理干净的 DOM 子树。</p>',
    '    <h2>示例代码与配置对照</h2>',
    '    <pre data-uid="1005"><code>def clean_markdown(text: str) -&gt; str:\n    lines = [ln.strip() for ln in text.splitlines()]\n    return "\\n".join(ln for ln in lines if ln)</code></pre>',
    '    <table data-uid="1006"><thead><tr><th>参数</th><th>默认值</th><th>说明</th></tr></thead><tbody><tr><td>bulletListMarker</td><td>-</td><td>统一无序列表符号</td></tr><tr><td>codeBlockStyle</td><td>fenced</td><td>保留语言标记</td></tr></tbody></table>',
    '    <h2>边界规则与常见 FAQ</h2>',
    '    <p>公式内容 E = mc² 应转为 LaTeX；代码块内的竖线与符号原样保留；折叠 FAQ 展开后完整进入正文，不被误删。</p>',
    '<img class="sim-img" src="data:image/svg+xml;charset=utf-8,%3Csvg%20xmlns=%27http://www.w3.org/2000/svg%27%20width=%27560%27%20height=%2770%27%20viewBox=%270%200%20560%2070%27%3E%3Crect%20width=%27560%27%20height=%2770%27%20rx=%276%27%20fill=%27%23F0FDF4%27/%3E%3Crect%20x=%2730%27%20y=%2722%27%20width=%2760%27%20height=%2726%27%20rx=%274%27%20fill=%27%2334D399%27/%3E%3Crect%20x=%27142%27%20y=%2722%27%20width=%2760%27%20height=%2726%27%20rx=%274%27%20fill=%27%2334D399%27/%3E%3Crect%20x=%27254%27%20y=%2722%27%20width=%2760%27%20height=%2726%27%20rx=%274%27%20fill=%27%2334D399%27/%3E%3C/svg%3E" alt="流程示意">',
    '  </article>',
    '  <aside class="side-col">',
    '    <div class="side-card side-ad" data-mark-key="side-ad"><b>赞助推广</b><br>效率工具限时特惠，立即领取体验资格</div>',
    '    <div class="side-card" data-mark-key="side-nav"><b>热门排行榜</b><br>1. 十分钟快速上手<br>2. 常见踩坑清单<br>3. 高级配置手册</div>',
    '  </aside>',
    '</div>',
    '<div class="scope-extra" data-mark-key="scope-extra">相关阅读与评论区（正文范围外附加模块，非文章核心段落）</div>',
    '<div class="float-kf" data-mark-key="float-kf">在线客服</div>',
  ].join('\n');

  const CSP_META = '<meta http-equiv="Content-Security-Policy" content="script-src \'none\'; object-src \'none\'; img-src data:;">';

  const SAMPLE_INFO = {
    'code-table': { title: 'Python 代码与参数对照指南', url: 'https://docs.example.dev/guides/python-table' },
    'tasks-quote': { title: '团队发布清单与写作引用规范', url: 'https://blog.example.com/team-checklist' },
    'denoise-demo': { title: '深入理解网页正文提取与去噪清洗', url: 'https://blog.example.com/posts/dom-cleaning' },
    'math-tab': { title: '多平台安装指南：公式、Tab 与 FAQ', url: 'https://learn.example.org/install-tabs' },
  };

  // ---------------- 文首出处与正文构建（契约 metadataLength 精准区间） ----------------
  function buildMetadataBlock() {
    const src = session.sourceUrl || '';
    if (state.metadataStyle === 'frontmatter') {
      const lines = ['---', 'title: "' + session.sourceTitle.replace(/"/g, '\\"') + '"'];
      if (/^https?:\/\//i.test(src)) lines.push('source: "' + src + '"');
      lines.push('created: 2026-12-24', '---', '', '');
      return lines.join('\n');
    }
    if (state.metadataStyle === 'quote') {
      return '> 原文：' + (src ? '[' + session.sourceTitle + '](' + src + ')' : session.sourceTitle) + ' ｜ 抓取日期：2026-12-24\n\n';
    }
    return '';
  }

  function isExcludedByPicked(selectorPart) {
    return state.pickedExcludeStack.some(s => s.includes(selectorPart));
  }

  function isCustomCssActive() {
    return state.customCssSelectors.length > 0;
  }

  function buildLinkMd(text, url) {
    if (state.linkStyle !== 'referenced') return '[' + text + '](' + url + ')';
    if (state.linkReferenceStyle === 'collapsed') return '[' + text + '][]';
    if (state.linkReferenceStyle === 'shortcut') return '[' + text + ']';
    return '[' + text + '][' + text.slice(0, 6) + ']';
  }

  function buildHeadingMd(text, level) {
    const hashes = '#'.repeat(level || 2);
    if (level !== 2) return hashes + ' ' + text;
    if (state.headingStyle === 'setext') return text + '\n---';
    return hashes + ' ' + text;
  }

  function buildCodeMd(code, lang) {
    if (state.codeBlockStyle === 'indented') {
      return code.split('\n').map(l => '    ' + l).join('\n');
    }
    const fenceLang = state.smartCodeBlock ? lang : '';
    return '```' + fenceLang + '\n' + code + '\n```';
  }

  function buildTableMd(rows) {
    if (!state.tables) {
      return rows.slice(1).map(r => '  - ' + r.join('：')).join('\n');
    }
    const cell = (s) => state.tableSafety ? s.replace(/\|/g, '\\|').replace(/\n/g, '<br>') : s;
    const head = '| ' + rows[0].map(cell).join(' | ') + ' |';
    const sep = '| ' + rows[0].map(() => '---').join(' | ') + ' |';
    const body = rows.slice(1).map(r => '| ' + r.map(cell).join(' | ') + ' |');
    return [head, sep].join('\n') + '\n' + body.join('\n');
  }

  function resolveImgUrlForMarkdown(slot) {
    if (state.imageMode !== 'local') return slot.url;
    if (slot.removed) return '';
    return slot.status === 'ready' ? ('images/' + slot.file) : slot.url;
  }

  function buildImageMd(slot) {
    if (!state.keepImages || slot.removed) return '';
    const u = resolveImgUrlForMarkdown(slot);
    return u ? ('![' + slot.alt + '](' + u + ')') : '';
  }

  // 生成正文 Markdown（不含出处块）；根据当前真实参数与点选状态计算内容块
  function buildBodyMarkdown() {
    if (session.customBodyMarkdown != null) return session.customBodyMarkdown;
    const bm = state.bulletListMarker;
    const em = state.emDelimiter, strong = state.strongDelimiter;
    const promoIgnoredByPicked = isExcludedByPicked('promo');
    const promoIgnoredByCss = isCustomCssActive();
    const promoIncluded = !promoIgnoredByPicked && !promoIgnoredByCss;

    // 锁定模式：只输出锁定目标对应内容
    if (state.includeSelector) {
      if (state.includeTargetKind === 'pre') {
        return buildCodeMd('def clean_markdown(text: str) -> str:\n    lines = [ln.strip() for ln in text.splitlines()]\n    return " ".join(lines)', 'python');
      }
      if (state.includeTargetKind === 'table') {
        return buildTableMd([['参数', '默认值', '说明'], ['bulletListMarker', '-', '统一无序列表符号'], ['codeBlockStyle', 'fenced', '保留语言标记']]);
      }
      if (state.includeTargetKind === 'p') {
        return '在将技术网页转换为 Markdown 时，最影响可用性的往往不是转换本身，而是侧栏链接、订阅弹窗与重复副本混入正文，造成内容缺失或冗余重复。';
      }
      // 默认 article 锁定：正文核心子集
      const artParts = [
        buildHeadingMd('示例代码与配置对照', 2), '',
        '在将技术网页转换为 Markdown 时，最影响可用性的往往不是转换本身，而是侧栏链接、订阅弹窗与重复副本混入正文。',
        '',
      ];
      const img1 = buildImageMd(session.imgSlots[0]);
      if (img1) artParts.push(img1, '');
      artParts.push(buildCodeMd('def clean_markdown(text: str) -> str:\n    return text.strip()', 'python'), '');
      artParts.push(buildTableMd([['参数', '默认值'], ['bulletListMarker', '-'], ['codeBlockStyle', 'fenced']]), '');
      if (promoIncluded) artParts.push('> **推广专区**：限时领取精品课程优惠券，点击立即抢购 >>', '');
      return artParts.join('\n');
    }

    const parts = [];
    // 引言段（含粗体/斜体/链接）
    const bOpen = strong, bClose = strong;
    parts.push(
      '在将技术网页转换为 Markdown 时，最影响可用性的往往不是转换本身，\n而是侧栏链接、订阅弹窗与重复副本混入正文，造成内容缺失或冗余重复。\n' +
      '更多细节见 ' + buildLinkMd('线性预处理设计文档', 'https://example.com/spec/pipeline') + '。'
    );
    if (!state.removeEmptyLinks) parts.push('附：' + (state.linkStyle === 'referenced' ? '[空锚点跳转]' : '[空锚点跳转](#)') + '（关闭清理演示）。');
    const zw = state.stripZeroWidth ? '' : '（含零宽字符\u200b残留）';
    parts.push('可靠的做法是先恢复折叠正文与抢救公式媒体，\n再基于渲染后的真实可见性区分正文与噪音，\n让后续规则只处理干净的 DOM 子树' + zw + '。');

    // 内嵌推广卡（未排除时残留在正文中，供用户点选排除演示）
    if (promoIncluded) {
      parts.push('> **推广专区**：限时领取精品课程优惠券，点击立即抢购 >>');
    }

    const imgA = buildImageMd(session.imgSlots[0]);
    if (imgA) parts.push(imgA);

    parts.push(state.hr);

    // 代码与表格节
    parts.push(buildHeadingMd('示例代码与配置对照', 2));
    parts.push(buildCodeMd('def clean_markdown(text: str) -> str:\n    lines = [ln.strip() for ln in text.splitlines()]\n    return " ".join(lines)', 'python'));
    parts.push(buildTableMd([
      ['参数', '默认值', '说明'],
      ['bulletListMarker', '-', '统一无序列表符号'],
      ['codeBlockStyle', 'fenced', '单元格内 a | b 按保护规则处理'],
    ]));

    // 任务列表与删除线
    const listMark = bm + ' ';
    parts.push('上线前核对清单：');
    parts.push(state.taskListItems ? (listMark + '[x] 保留任务列表 checkbox 语义') : (listMark + '已完成：保留任务列表 checkbox 语义'));
    parts.push(state.taskListItems ? (listMark + '[ ] 完成断网离线包复核') : (listMark + '待办：完成断网离线包复核'));
    const strikeTxt = state.strikethrough ? '~~旧版正则硬删脚本~~' : '旧版正则硬删脚本';
    parts.push('清理策略已升级为' + bOpen + '线性 DOM 流水线' + bClose + '，替代' + strikeTxt + '与' + em + '临时正则补丁' + em + '。');

    // 公式
    parts.push(state.keepMathLatex ? '能量关系式：$E = mc^2$，归一化求和 $\\sum_{i=1}^{n} x_i$。' : '能量关系式：E = mc²（关闭 LaTeX 开关后保留网页文本）。');
    parts.push(buildHeadingMd('折叠 FAQ 与常见边界', 2));
    parts.push('对于代码示例中的链接或表格符号，转换器应当跳过代码块原样保留，避免把教程示例误当成正文链接处理。');

    const imgB = buildImageMd(session.imgSlots[1]);
    if (imgB) parts.push(imgB);

    // keepAllTabs：开启输出多个 Tab 面板，关闭只留激活面板
    if (state.keepAllTabs) {
      parts.push('### Windows 安装\n\n```powershell\nwinget install web2md\n```', '### macOS 安装\n\n```bash\nbrew install web2md\n```', '### Linux 安装\n\n```bash\nsudo apt install web2md\n```');
    } else if (state.sampleKey === 'math-tab') {
      parts.push('激活选项卡（Windows）安装：' + (state.codeBlockStyle === 'fenced' ? '`winget install web2md`' : '    winget install web2md'));
    }

    // 媒体占位
    if (state.keepMediaPlaceholders) {
      parts.push('> [嵌入视频：官方演示](https://www.bilibili.com/video/BV1demo)');
    }

    // 三档模式差异（全文去噪 / 原始全文附加非正文核心但可见的内容）
    if (state.contentMode === 'denoised-full' || state.contentMode === 'raw-full') {
      parts.push(buildHeadingMd('多栏补充说明与页尾附注', 2));
      parts.push('本段演示「' + (state.contentMode === 'denoised-full' ? '全文去噪：保留多栏正文同时去导航/页脚/悬浮噪音' : '原始全文：不裁正文范围，仍清除隐藏重复与弹窗') + '」保留的补充内容。');
      if (!state.denoiseFeatureDensity || state.contentMode === 'raw-full') {
        parts.push('侧栏推广与词根区块文本（特征去噪关闭或原始全文保留）：高效办公神器限时特惠。');
      }
    }
    if (state.contentMode === 'raw-full') {
      parts.push(buildHeadingMd('原始页面侧栏链接文本', 2));
      parts.push(listMark + '十分钟快速上手');
      parts.push(listMark + '常见踩坑清单');
      parts.push(listMark + '高级配置手册');
    }
    if (!state.denoiseHiddenFloat && state.contentMode !== 'smart') {
      parts.push('（保留的悬浮订阅条与挂件文本：订阅每周技术精选 / 在线客服）');
    }
    // img3 在正文中作为示例截图引用
    const imgC = buildImageMd(session.imgSlots[2]);
    if (imgC) parts.push(buildHeadingMd('实测效果截图', 3), imgC);

    return parts.join('\n\n');
  }

  function computeFullMarkdown() {
    const meta = buildMetadataBlock();
    session.metadataLength = meta.length;
    const body = buildBodyMarkdown();
    return { full: meta + body, meta: meta, body: body };
  }

  // ---------------- Markdown → HTML 渲染（GFM + 剥离 Frontmatter + 零外部请求图片） ----------------
  function inlineMd(text) {
    let s = escapeHtml(text);
    const pipePh = '\u0000PIPE\u0000';
    s = s.replace(/\\\|/g, pipePh);
    // 行内代码优先（内部不再解析格式）
    const codes = [];
    s = s.replace(/`([^`]+)`/g, function (_, c) { codes.push('<code>' + c + '</code>'); return '\u0000CODE' + (codes.length - 1) + '\u0000'; });
    s = s.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
    s = s.replace(/__([^_]+)__/g, '<strong>$1</strong>');
    s = s.replace(/~~([^~]+)~~/g, '<del>$1</del>');
    s = s.replace(/(^|[^*])\*([^*\n]+)\*/g, '$1<em>$2</em>');
    s = s.replace(/(^|[^_])_([^_\n]+)_/g, '$1<em>$2</em>');
    s = s.replace(/\$([^$]+)\$/g, '<span class="math-tex">$1</span>');
    // 链接渲染为不可跳转的带提示文字
    s = s.replace(/\[([^\]]*)\]\[([^\]]*)\]/g, function (_, t, ref) { return '<span class="md-link" title="引用式链接 [' + ref + ']">' + t + '</span>'; });
    s = s.replace(/\[([^\]]*)\]\(([^)\s]*)(?:\s+&quot;[^)]*&quot;)?\)/g, function (_, t, u) { return '<span class="md-link" title="' + u + '">' + t + '</span>'; });
    s = s.replace(/\u0000PIPE\u0000/g, '|');
    s = s.replace(/\u0000CODE(\d+)\u0000/g, function (_, i) { return codes[Number(i)]; });
    return s;
  }

  function renderImageBlock(alt, url) {
    if (/^images\//i.test(url)) {
      // 本地图片：内联 SVG 插画模拟离线可读（data URI，零网络请求）
      const label = url.replace(/^images\//, '');
      const svg = '<svg xmlns="http://www.w3.org/2000/svg" width="560" height="150" viewBox="0 0 560 150">' +
        '<defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#EEF2FF"/><stop offset="1" stop-color="#E0E7FF"/></linearGradient></defs>' +
        '<rect width="560" height="150" rx="10" fill="url(#g)" stroke="#C7D2FE"/>' +
        '<path d="M60 105 L110 55 L145 88 L180 48 L235 105 Z" fill="#818CF8" opacity=".55"/>' +
        '<circle cx="92" cy="45" r="10" fill="#4F46E5" opacity=".6"/>' +
        '<text x="260" y="72" font-family="sans-serif" font-size="16" font-weight="700" fill="#3730A3">本地图片已就绪</text>' +
        '<text x="260" y="98" font-family="monospace" font-size="13" fill="#475569">' + label.replace(/&/g, '&amp;') + '</text></svg>';
      const dataUri = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
      return '<figure class="img-fig"><img src="' + dataUri + '" alt="' + escapeHtml(alt) + '"><figcaption>' + escapeHtml(alt) + ' · 本地路径 <code>' + escapeHtml(url) + '</code></figcaption></figure>';
    }
    // 在线图片：不发起外部请求，渲染带链接说明的占位卡
    let domain = url;
    try { domain = new URL(url).hostname; } catch (e) { /* ignore */ }
    return '<div class="img-online-card"><div class="img-online-ico">IMG</div><div><b>' + escapeHtml(alt || '在线图片') + '</b><div class="img-online-url">在线链接：' + escapeHtml(url.slice(0, 64)) + (url.length > 64 ? '…' : '') + '（' + escapeHtml(domain) + '）</div></div></div>';
  }

  function renderMarkdownToHtml(md) {
    let body = md || '';
    let propsHtml = '';
    if (body.startsWith('---\n')) {
      const closeIdx = body.indexOf('\n---\n', 4);
      if (closeIdx !== -1) {
        const yaml = body.slice(4, closeIdx);
        body = body.slice(closeIdx + 5);
        const tMatch = yaml.match(/title:\s*"?([^"\n]+)"?/);
        const sMatch = yaml.match(/source:\s*"?([^"\n]+)"?/);
        const titleTxt = tMatch ? tMatch[1] : '(未命名)';
        const srcTxt = sMatch ? sMatch[1] : '本地/无 URL';
        propsHtml = '<details class="doc-props"><summary>文档属性：' + escapeHtml(titleTxt) + '</summary><div class="doc-props-body"><div><b>title</b>：' + escapeHtml(titleTxt) + '</div><div><b>source</b>：' + escapeHtml(srcTxt) + '</div><div class="muted">Frontmatter 已剥离，不计入正文标题节点与计数</div></div></details>';
      }
    }

    const lines = body.replace(/\r\n/g, '\n').split('\n');
    const out = [];
    let i = 0;
    let inList = null;
    const closeList = () => { if (inList) { out.push('</' + inList + '>'); inList = null; } };

    while (i < lines.length) {
      const line = lines[i];
      const trimmed = line.trim();
      if (!trimmed) { closeList(); i++; continue; }

      // 代码围栏
      const fence = line.match(/^```(\w*)\s*$/);
      if (fence) {
        closeList();
        const lang = fence[1] || 'code';
        const codeLines = [];
        i++;
        while (i < lines.length && !/^```\s*$/.test(lines[i])) { codeLines.push(lines[i]); i++; }
        i++;
        out.push('<div class="code-wrap"><div class="code-lang">' + escapeHtml(lang) + '</div><pre><code>' + escapeHtml(codeLines.join('\n')) + '</code></pre></div>');
        continue;
      }
      // 缩进代码块（indented 模式演示）
      if (/^    \S/.test(line) && !inList) {
        closeList();
        const codeLines = [];
        while (i < lines.length && (/^    /.test(lines[i]) || lines[i].trim() === '')) {
          if (lines[i].trim() === '') { codeLines.push(''); i++; if (lines[i] !== undefined && !/^    /.test(lines[i])) break; }
          else { codeLines.push(lines[i].slice(4)); i++; }
        }
        out.push('<div class="code-wrap"><div class="code-lang">indented</div><pre><code>' + escapeHtml(codeLines.join('\n')) + '</code></pre></div>');
        continue;
      }
      // 标题
      const h = line.match(/^(#{1,6})\s+(.+)$/);
      if (h) { closeList(); const lv = h[1].length; out.push('<h' + lv + '>' + inlineMd(h[2]) + '</h' + lv + '>'); i++; continue; }
      // setext 标题（下一行是 === 或 ---）
      if (lines[i + 1] !== undefined && /^(===+|---+)\s*$/.test(lines[i + 1])) {
        closeList();
        const tag = lines[i + 1].startsWith('=') ? 'h1' : 'h2';
        out.push('<' + tag + ' class="setext">' + inlineMd(trimmed) + '</' + tag + '>');
        i += 2; continue;
      }
      // 分割线
      if (/^(---|\*\*\*|___)\s*$/.test(trimmed)) { closeList(); out.push('<hr>'); i++; continue; }
      // 图片独立行
      const imgM = trimmed.match(/^!\[([^\]]*)\]\(([^)]+)\)$/);
      if (imgM) { closeList(); out.push(renderImageBlock(imgM[1], imgM[2].trim())); i++; continue; }
      // GFM 表格
      if (trimmed.startsWith('|') && lines[i + 1] && /^\|[\s:|-]+\|\s*$/.test(lines[i + 1].trim()) && lines[i + 1].includes('-')) {
        closeList();
        const splitRow = (r) => {
          const ph = '\u0000P\u0000';
          const norm = r.replace(/\\\|/g, ph).trim().replace(/^\||\|$/g, '');
          return norm.split('|').map(c => c.split(ph).join('|').trim());
        };
        const headCells = splitRow(line);
        i += 2;
        const rowsHtml = [];
        while (i < lines.length && lines[i].trim().startsWith('|')) { rowsHtml.push('<tr>' + splitRow(lines[i]).map(c => '<td>' + inlineMd(c) + '</td>').join('') + '</tr>'); i++; }
        out.push('<table><thead><tr>' + headCells.map(c => '<th>' + inlineMd(c) + '</th>').join('') + '</tr></thead><tbody>' + rowsHtml.join('') + '</tbody></table>');
        continue;
      }
      // 任务列表或普通无序列表
      const task = line.match(/^\s*[-*+]\s+\[([ xX])\]\s+(.*)$/);
      const ul = line.match(/^\s*[-*+]\s+(.*)$/);
      const ol = line.match(/^\s*\d+\.\s+(.*)$/);
      if (task || ul) {
        if (inList !== 'ul') { closeList(); out.push('<ul>'); inList = 'ul'; }
        if (task) {
          const chk = task[1].toLowerCase() === 'x';
          out.push('<li class="task-li"><input type="checkbox" disabled' + (chk ? ' checked' : '') + '><span>' + inlineMd(task[2]) + '</span></li>');
        } else {
          out.push('<li>' + inlineMd(ul[1]) + '</li>');
        }
        i++; continue;
      }
      if (ol) {
        if (inList !== 'ol') { closeList(); out.push('<ol>'); inList = 'ol'; }
        out.push('<li>' + inlineMd(ol[1]) + '</li>');
        i++; continue;
      }
      // 引用
      if (trimmed.startsWith('>')) {
        closeList();
        const qLines = [];
        while (i < lines.length && lines[i].trim().startsWith('>')) { qLines.push(lines[i].trim().replace(/^>\s?/, '')); i++; }
        const qHtml = qLines.map(q => {
          const im = q.match(/^!\[([^\]]*)\]\(([^)]+)\)$/);
          return im ? renderImageBlock(im[1], im[2]) : '<p>' + inlineMd(q) + '</p>';
        }).join('');
        out.push('<blockquote>' + qHtml + '</blockquote>');
        continue;
      }
      closeList();
      out.push('<p>' + inlineMd(line) + '</p>');
      i++;
    }
    closeList();

    const css = [
      'body{font-family:"Segoe UI","PingFang SC","Microsoft YaHei",sans-serif;color:#1E293B;line-height:1.75;padding:18px 24px 32px;margin:0;font-size:14.5px;}',
      'h1{font-size:24px;margin:4px 0 14px;color:#0F172A;letter-spacing:-.01em;} h2{font-size:19px;margin:22px 0 9px;color:#0F172A;border-bottom:1px solid #F1F5F9;padding-bottom:4px;} h3{font-size:16px;margin:16px 0 8px;color:#1E293B;}',
      '.setext{border-bottom:none;} p{margin:0 0 10px;} hr{border:none;border-top:1px solid #E2E8F0;margin:18px 0;}',
      '.code-wrap{border:1px solid #E2E8F0;border-radius:8px;overflow:hidden;margin:12px 0;background:#F8FAFC;} .code-lang{background:#F1F5F9;padding:4px 12px;font-size:11.5px;font-weight:700;color:#475569;font-family:Consolas,monospace;border-bottom:1px solid #E2E8F0;}',
      'pre{margin:0;padding:11px 14px;font-family:Consolas,monospace;font-size:13px;line-height:1.65;color:#1E293B;overflow-x:auto;}',
      'code{font-family:Consolas,monospace;font-size:.92em;background:#F1F5F9;padding:1px 5px;border-radius:4px;color:#3730A3;} pre code{background:none;color:inherit;padding:0;}',
      'table{border-collapse:collapse;width:100%;margin:12px 0;font-size:13.5px;} th,td{border:1px solid #CBD5E1;padding:6px 10px;text-align:left;} th{background:#F8FAFC;font-weight:700;} tr:nth-child(even) td{background:#FAFBFC;}',
      'ul,ol{margin:6px 0 12px;padding-left:24px;} li{margin:3px 0;} .task-li{list-style:none;margin-left:-18px;display:flex;align-items:center;gap:8px;} .task-li input{width:15px;height:15px;accent-color:#4F46E5;}',
      'blockquote{margin:12px 0;padding:8px 14px;border-left:3px solid #4F46E5;background:#F8FAFC;border-radius:0 6px 6px 0;color:#334155;} blockquote p:last-child{margin:0;}',
      '.doc-props{border:1px solid #E2E8F0;border-radius:6px;padding:7px 12px;background:#F8FAFC;font-size:12.5px;margin-bottom:14px;} .doc-props summary{cursor:pointer;font-weight:600;color:#475569;} .doc-props-body{padding-top:6px;} .muted{color:#64748B;}',
      '.math-tex{font-family:Cambria Math,Georgia,serif;font-style:italic;background:#F8FAFC;padding:1px 6px;border-radius:4px;color:#3730A3;}',
      '.md-link{color:#4338CA;text-decoration:underline;cursor:help;} del{color:#64748B;}',
      '.img-online-card{display:flex;align-items:center;gap:12px;padding:12px 14px;background:#F8FAFC;border:1px dashed #CBD5E1;border-radius:8px;margin:12px 0;}',
      '.img-online-ico{width:38px;height:38px;border-radius:8px;background:#E0E7FF;color:#4338CA;font-weight:800;font-size:11px;display:flex;align-items:center;justify-content:center;flex-shrink:0;}',
      '.img-online-url{font-size:12px;color:#475569;font-family:Consolas,monospace;word-break:break-all;}',
      '.img-fig{margin:12px 0;} .img-fig img{width:100%;max-width:560px;display:block;border-radius:8px;} .img-fig figcaption{font-size:12px;color:#475569;margin-top:5px;}',
    ].join('');
    return '<!DOCTYPE html><html lang="zh-CN"><head>' + CSP_META + '<meta charset="utf-8"><style>' + css + '</style></head><body>' + propsHtml + out.join('') + '</body></html>';
  }

  // ---------------- 通用 UI 辅助：Toast / 非遮挡 Alert 堆叠去重 / Modal / Popover ----------------
  function showToast(msg) {
    const t = $('#proto-toast');
    t.textContent = msg;
    t.hidden = false;
    clearTimeout(session._toastTimer);
    session._toastTimer = setTimeout(() => { t.hidden = true; }, 2400);
  }

  function removeNoticeByKey(dedupeKey) {
    const stack = $('#notice-stack');
    const el = stack.querySelector('[data-notice-key="' + CSS.escape(dedupeKey) + '"]');
    if (el) el.remove();
    clearTimeout(session._noticeTimers.get(dedupeKey));
    session._noticeTimers.delete(dedupeKey);
    updateWarningSummaryBar();
  }

  function updateWarningSummaryBar() {
    const stack = $('#notice-stack');
    const oldBar = stack.querySelector('.warning-summary-bar');
    const wasSummaryOnly = stack.classList.contains('summary-only');
    if (oldBar) oldBar.remove();
    const warns = stack.querySelectorAll('.alert-warning, .alert-error');
    stack.classList.toggle('stack-compact', warns.length >= 2);
    if (warns.length < 2) {
      stack.classList.remove('summary-only');
      return;
    }
    stack.classList.toggle('summary-only', wasSummaryOnly);
    const bar = document.createElement('div');
    bar.className = 'warning-summary-bar';
    bar.setAttribute('data-role', 'warning-summary');
    const txt = document.createElement('span');
    const codeList = Array.from(warns).map(w => w.dataset.code || '提示').join('、');
    txt.textContent = wasSummaryOnly
      ? ('警告汇总（已收起，共 ' + warns.length + ' 类）：' + codeList)
      : ('警告/错误汇总：共 ' + warns.length + ' 条（按 code 去重更新，紧凑展示可手动关闭）');

    const actions = document.createElement('span');
    actions.className = 'warning-summary-actions';

    const collapseBtn = document.createElement('button');
    collapseBtn.type = 'button';
    collapseBtn.className = 'btn btn-ghost summary-collapse-btn';
    collapseBtn.textContent = wasSummaryOnly ? '展开警告列表' : '仅看汇总';
    collapseBtn.addEventListener('click', function () {
      stack.classList.toggle('summary-only');
      updateWarningSummaryBar();
    });

    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'btn btn-ghost summary-expand-btn';
    btn.textContent = '展开全部明细';
    btn.addEventListener('click', function () {
      if (stack.classList.contains('summary-only')) {
        stack.classList.remove('summary-only');
        updateWarningSummaryBar();
      }
      const details = Array.from(stack.querySelectorAll('.alert-detail'));
      if (!details.length) { showToast('当前警告无附加明细参数'); return; }
      const anyHidden = details.some(d => d.hidden);
      details.forEach(d => { d.hidden = !anyHidden; });
      const b2 = stack.querySelector('.summary-expand-btn');
      if (b2) b2.textContent = anyHidden ? '收起全部明细' : '展开全部明细';
    });

    actions.appendChild(collapseBtn);
    actions.appendChild(btn);
    bar.appendChild(txt);
    bar.appendChild(actions);
    stack.prepend(bar);
  }

  function pushNotice(kind, title, bodyText, actions, key, sticky, meta) {
    meta = meta || {};
    const stack = $('#notice-stack');
    const dedupeKey = meta.code ? ((meta.source || 'quality') + ':' + meta.code) : (key || (kind + '|' + title));
    const old = stack.querySelector('[data-notice-key="' + CSS.escape(dedupeKey) + '"]');
    const prevCount = old ? (old._count || 1) : 0;
    if (old) old.remove();
    clearTimeout(session._noticeTimers.get(dedupeKey));
    session._noticeTimers.delete(dedupeKey);

    const el = document.createElement('div');
    el.className = 'alert alert-' + kind;
    el.setAttribute('role', kind === 'error' ? 'alert' : 'status');
    el.setAttribute('data-notice-key', dedupeKey);
    el.dataset.severity = kind;
    if (meta.source) el.dataset.source = meta.source;
    if (meta.code) el.dataset.code = meta.code;
    if (meta.source === 'quality' && meta.action !== undefined && meta.action !== null) el.dataset.action = meta.action;
    if (meta.requestId) el.dataset.requestId = meta.requestId;
    const count = meta.code ? prevCount + 1 : 1;
    el._count = count;

    const iconId = kind === 'error' || kind === 'warning' ? 'i-alert' : (kind === 'success' ? 'i-check-circle' : 'i-info');
    el.innerHTML = '<svg class="icon alert-icon"><use href="#' + iconId + '"/></svg>';
    const body = document.createElement('div');
    body.className = 'alert-body';
    const titleEl = document.createElement('span');
    titleEl.className = 'alert-title';
    titleEl.textContent = title;
    if (meta.code) {
      const codeEl = document.createElement('code');
      codeEl.className = 'alert-code';
      codeEl.textContent = meta.code;
      titleEl.appendChild(codeEl);
    }
    if (count > 1) {
      const cnt = document.createElement('span');
      cnt.className = 'alert-count';
      cnt.textContent = '（已合并 ' + count + ' 次）';
      titleEl.appendChild(cnt);
    }
    body.appendChild(titleEl);
    if (bodyText) {
      const p = document.createElement('span');
      p.textContent = bodyText;
      body.appendChild(p);
    }

    const actList = (actions || []).slice();
    const hasDetail = !!meta.detailsText;
    if ((actList.length || hasDetail || kind === 'error')) {
      const actWrap = document.createElement('div');
      actWrap.className = 'alert-actions';
      let detailEl = null;
      if (hasDetail) {
        detailEl = document.createElement('div');
        detailEl.className = 'alert-detail';
        detailEl.hidden = true;
        detailEl.textContent = meta.detailsText;
      }
      actList.forEach(a => {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'btn btn-sm ' + (a.primary ? 'btn-primary' : 'btn-secondary');
        b.textContent = a.label;
        // 按钮 DOM 属性三分法：QualityWarning.action → data-action；UiRecoveryAction.key → data-recovery-action；原型辅助 UI → data-ui-action
        if (a.actionKey && meta.source === 'quality') {
          b.setAttribute('data-action', a.actionKey);
        } else if (a.recoveryKey || (a.actionKey && UI_RECOVERY_KEYS.indexOf(a.actionKey) !== -1)) {
          b.setAttribute('data-recovery-action', a.recoveryKey || a.actionKey);
        } else if (a.actionKey) {
          b.setAttribute('data-ui-action', a.actionKey);
        } else if (kind === 'error') {
          const matchKey = UI_RECOVERY_KEYS.find(k => UI_RECOVERY_DEFAULT_LABEL[k] === a.label) ||
            (a.label === '修改 URL 重试' ? 'focus-url' : (a.label === '重新选择文件' ? 'reselect-file' : (a.label === '检查内网授权设置' ? 'focus-private-option' : null)));
          if (matchKey) b.setAttribute('data-recovery-action', matchKey);
          else b.setAttribute('data-ui-action', 'custom-error-action');
        }
        b.addEventListener('click', function () { a.onClick(el); });
        actWrap.appendChild(b);
      });
      if (hasDetail && detailEl) {
        const db = document.createElement('button');
        db.type = 'button';
        db.className = 'btn btn-sm btn-ghost';
        db.classList.add('alert-detail-btn');
        db.textContent = '明细';
        db.addEventListener('click', function () {
          detailEl.hidden = !detailEl.hidden;
          db.textContent = detailEl.hidden ? '明细' : '收起明细';
        });
        actWrap.appendChild(db);
      }
      if (kind === 'error') {
        const cb = document.createElement('button');
        cb.type = 'button';
        cb.className = 'btn btn-sm btn-ghost';
        cb.classList.add('alert-copy-btn');
        cb.textContent = '复制错误摘要';
        cb.addEventListener('click', function () {
          const summary = '[Web2MD 错误摘要] ' + (meta.code || 'ERROR') + ' | ' + title + ' | ' + (bodyText || '') + ' | requestId=' + (meta.requestId || 'null');
          if (navigator.clipboard && navigator.clipboard.writeText) {
            navigator.clipboard.writeText(summary).then(
              () => showToast('已复制错误摘要（含 requestId）'),
              () => showToast('剪贴板受限，错误摘要 requestId：' + (meta.requestId || 'null'))
            );
          } else showToast('错误摘要 requestId：' + (meta.requestId || 'null'));
        });
        actWrap.appendChild(cb);
      }
      body.appendChild(actWrap);
      if (detailEl) body.appendChild(detailEl);
    }
    if (meta.requestId) {
      const rid = document.createElement('div');
      rid.className = 'alert-request-id';
      rid.textContent = 'requestId: ' + meta.requestId;
      body.appendChild(rid);
    }
    el.appendChild(body);
    const close = document.createElement('button');
    close.type = 'button';
    close.className = 'close-x';
    close.setAttribute('aria-label', '关闭提示');
    close.textContent = '×';
    close.addEventListener('click', function () {
      clearTimeout(session._noticeTimers.get(dedupeKey));
      session._noticeTimers.delete(dedupeKey);
      el.remove();
      updateWarningSummaryBar();
    });
    el.appendChild(close);
    stack.prepend(el);
    updateWarningSummaryBar();
    // 错误/警告默认常驻直至手动关闭或状态恢复；仅 info/success 轻提示 6s 自动收起
    if (!sticky && kind !== 'error' && kind !== 'warning') {
      const timer = setTimeout(() => { el.remove(); session._noticeTimers.delete(dedupeKey); updateWarningSummaryBar(); }, 6000);
      session._noticeTimers.set(dedupeKey, timer);
    }
    return el;
  }

  const ACTION_BUTTON_LABEL = {
    'switch-to-file': '改用网页文件导入',
    'view-original': '查看完整原网页对照',
    'unlock': '解除选取锁定',
    'clear-invalid-selectors': '检查选择器规则',
  };

  // 数据字典 QualityWarning 12 code → 唯一 action 冻结映射（与 api-contract.md 第 6 节一致）
  const QUALITY_WARNING_MAP = {
    LOGIN_WALL_SUSPECTED: { title: '疑似登录墙（正文有效字数偏少或含登录提示）', message: '当前结果正常展示且不阻断导出。若正文不完整，建议改用浏览器另存的 .mhtml/.zip 文件导入已登录完整页面。', action: 'switch-to-file' },
    TRUNCATED_SUSPECTED: { title: '疑似正文截断', message: '检测到正文在中途异常结束或分页未完整加载的特征，当前结果仍可正常查看与导出。建议改用浏览器另存网页文件导入。', action: 'switch-to-file' },
    PAGINATION_PARTIAL: { title: '多页分页仅转换当前页', message: '页面含分页链接，当前仅包含本页正文；需要完整多页内容时请改用浏览器另存后导入。', action: 'switch-to-file' },
    SMART_FALLBACK: { title: '未识别到明确单一正文，已按全文去噪转换', message: '智能正文未能识别出唯一主体区域，已回退为全文去噪（保留可见正文并清理导航/广告/悬浮噪音）。', action: 'view-original' },
    NON_WHITELIST_IFRAMES_REMOVED: { title: '已移除非白名单外部 iframe', message: '页面内嵌的非白名单第三方 iframe 已按安全与去噪规则移除，其嵌入内容未进入正文。', action: null },
    LOCK_TARGET_LOST: { title: '锁定的正文选择器在当前页面未命中', message: 'includeSelector 未匹配到当前 DOM 节点，本次已回退自动正文；可点击「解除选取锁定」清理失效锁定设置。', action: 'unlock' },
    INVALID_SELECTOR: { title: '存在非法 CSS 选择器已跳过', message: '部分选择器语法非法，已在转换时安全跳过且不影响其余正文。可打开高级设置定位并修正规则。', action: 'clear-invalid-selectors' },
    EXCLUDE_ROOT_SKIPPED: { title: '排除规则命中根容器已安全跳过', message: '排除选择器命中 html/body 根节点或超大范围容器，已跳过该条以防清空整篇正文。请在高级设置中检查规则。', action: 'clear-invalid-selectors' },
    IMAGE_CANDIDATES_TRUNCATED: { title: '图片候选数量超过上限已截断', message: '页面候选图片超过 200 项处理上限，已保留前 200 项去重候选，其余保持原页面状态。', action: null },
    LARGE_HTML_PERFORMANCE: { title: '文档较大，本地转换耗时较长', message: 'HTML 体积超过 5MB，本地流水线已正常完成转换，可继续对照与编辑。', action: null },
    PLAIN_TEXT_PASTE: { title: '已按纯文本段落转换', message: '粘贴内容不含 HTML 标签，已按换行整理为段落生成 Markdown（纯本地转换，未请求后端）。', action: null },
    SELECTION_EMPTY: { title: '所选范围转换结果为空', message: '当前选取/排除规则下未产生可见正文，请检查锁定范围或排除规则。', action: null },
  };

  // 数据字典 WarningItem 9 code（接口解析阶段警告，无 action 字段，UI 纯提示可关闭可展开明细）
  const WARNING_ITEM_MAP = {
    REDIRECTED: { title: '页面发生重定向' },
    NON_UTF8_CONVERTED: { title: '非 UTF-8 编码已转换' },
    CHARSET_FORCED: { title: '已按手动指定编码解码' },
    META_CHARSET_MISMATCH: { title: '声明编码与实际检测编码不一致' },
    LIKELY_SPA_SHELL: { title: '页面疑似前端渲染空壳（SPA Shell）' },
    NO_BASE_URL: { title: '缺少可用基准 URL' },
    ZIP_MAIN_HTML_FALLBACK: { title: 'ZIP 主 HTML 按候选回退选定' },
    LOCAL_RELATIVE_RESOURCE_UNMAPPED: { title: '部分本地相对资源未映射' },
    MHTML_RESOURCE_UNMAPPED: { title: '部分 MHTML 资源未匹配到正文引用' },
  };

  // 契约 6.4.5 UiRecoveryAction.key 封闭 11 值（与 6.4.5 表一一对应）
  const UI_RECOVERY_KEYS = [
    'switch-to-file', 'retry-request', 'focus-url', 'reselect-file', 'expand-save-guide',
    'reimport-source-file', 'recheck-health', 'focus-invalid-field', 'focus-charset',
    'focus-private-option', 'open-image-help',
  ];
  const UI_RECOVERY_DEFAULT_LABEL = {
    'switch-to-file': '改用网页文件导入',
    'retry-request': '重试',
    'focus-url': '检查 URL',
    'reselect-file': '重新选择文件',
    'expand-save-guide': '展开另存指引',
    'reimport-source-file': '重新导入原文件',
    'recheck-health': '重新检测后端连接',
    'focus-invalid-field': '检查参数',
    'focus-charset': '调整字符编码重试',
    'focus-private-option': '检查内网授权设置',
    'open-image-help': '查看图片候选说明',
  };

  function defaultErrorRecoveryKeys(code, httpStatus, details) {
    if (code === 'INVALID_PARAMS') return (details && details.reason === 'EMPTY_FILE') || httpStatus === 400 ? ['reselect-file'] : ['focus-invalid-field'];
    if (code === 'UPSTREAM_HTTP_ERROR') return (details && Number(details.upstreamStatus) === 403) ? ['switch-to-file'] : ['retry-request'];
    if (code === 'PAYLOAD_TOO_LARGE') return (details && details.limit === 'fileBytes') ? ['reselect-file'] : ['switch-to-file'];
    const map = {
      INVALID_URL: ['focus-url'],
      UNSUPPORTED_PROTOCOL: ['switch-to-file'],
      BATCH_EMPTY: [],
      BATCH_ITEMS_EXCEEDED: ['open-image-help'],
      ZIP_CORRUPT: ['reselect-file', 'expand-save-guide'],
      ZIP_SLIP_DETECTED: ['reselect-file'],
      ZIP_ENCRYPTED: ['expand-save-guide'],
      ZIP_LIMIT_EXCEEDED: ['expand-save-guide', 'reselect-file'],
      ZIP_NO_HTML: ['reselect-file', 'expand-save-guide'],
      MHTML_CORRUPT: ['reselect-file', 'expand-save-guide'],
      MHTML_NO_HTML: ['reselect-file'],
      INVALID_RESOURCE_ID: ['reimport-source-file'],
      SSRF_BLOCKED: (details && (details.blockedCategory === 'linkLocal' || details.blockedCategory === 'unspecified' || details.blockedCategory === 'multicast'))
        ? ['switch-to-file'] : ['switch-to-file', 'focus-private-option'],
      REDIRECT_SSRF_BLOCKED: ['switch-to-file'],
      NOT_FOUND: ['recheck-health'],
      RESOURCE_NOT_FOUND: ['reimport-source-file'],
      RESOURCE_EXPIRED: ['reimport-source-file'],
      UNSUPPORTED_FILE_TYPE: ['reselect-file'],
      ENCODING_DECODE_FAILED: ['focus-charset', 'retry-request'],
      INTERNAL_ERROR: ['retry-request', 'switch-to-file'],
      NON_HTML_RESPONSE: ['switch-to-file'],
      REDIRECT_LIMIT_EXCEEDED: ['switch-to-file'],
      DNS_RESOLVE_FAILED: ['focus-url'],
      UPSTREAM_CONNECT_FAILED: ['retry-request', 'switch-to-file'],
      UPSTREAM_TIMEOUT: ['retry-request', 'switch-to-file'],
    };
    return (map[code] || []).slice();
  }

  function dispatchRecoveryAction(key, ctx) {
    ctx = ctx || {};
    if (UI_RECOVERY_KEYS.indexOf(key) === -1) return false;
    if (key === 'switch-to-file') {
      dispatchWarningAction('switch-to-file');
    } else if (key === 'retry-request') {
      const u = ($('#url-input').value || '').trim();
      if (u) { switchInputTab('url'); submitUrl(); }
      else { switchInputTab('url'); $('#url-input').focus(); showToast('请确认要重试的 URL 后点击解析'); }
    } else if (key === 'focus-url') {
      switchInputTab('url');
      $('#url-input').focus();
      try { $('#url-input').select(); } catch (e) {}
    } else if (key === 'reselect-file') {
      goToFileImport();
    } else if (key === 'expand-save-guide') {
      goToFileImport();
      $('#save-guide-box').hidden = false;
    } else if (key === 'reimport-source-file') {
      if (session.resourceExpired) recoverExpiredResources();
      else { goToFileImport(); $('#save-guide-box').hidden = false; }
    } else if (key === 'recheck-health') {
      setBackendOnlineTrue();
      pushNotice('success', '后端已恢复连接', 'URL 抓取、文件解析与本地下载图片已恢复可用（原型模拟重检成功）。', null, 'health-rechecked', false);
    } else if (key === 'focus-invalid-field') {
      const issues = ctx.details && Array.isArray(ctx.details.issues) ? ctx.details.issues : [];
      const p = issues.length ? String(issues[0].path || '') : '';
      switchInputTab('url');
      const target = /charset/i.test(p) ? $('#url-charset') : $('#url-input');
      target.focus();
      showToast('请检查参数：' + (issues.length ? issues[0].message : p || '输入字段'));
    } else if (key === 'focus-charset') {
      switchInputTab('url');
      $('#url-charset').focus();
    } else if (key === 'focus-private-option') {
      switchInputTab('url');
      $('#private-box').hidden = false;
      $('#btn-toggle-private').setAttribute('aria-expanded', 'true');
      $('#btn-toggle-private').textContent = '▾ 网络与安全选项（内网抓取默认关闭）';
      $('#url-allow-private').focus();
    } else if (key === 'open-image-help') {
      showPopover('图片处理模式说明', '<p>单任务图片按规范化引用去重后最多处理 200 项，超出部分保留在线链接并给出提示；「本地下载」进度在工具条图片模式控件旁显示。</p>', $('#btn-image-help'));
    }
    return true;
  }

  function dispatchWarningAction(actionKey) {
    if (!actionKey) return;
    if (actionKey === 'switch-to-file') {
      goToFileImport();
      const guide = $('#save-guide-box');
      if (guide) guide.hidden = false;
    } else if (actionKey === 'view-original') {
      if (!state.contentLoaded) loadSample('denoise-demo', true);
      state.onlyInScope = false;
      state.markRemoved = true;
      state.leftView = 'preview';
      refreshWorkspace();
      showToast('已切换为完整原网页对照（三色标记开启）');
    } else if (actionKey === 'unlock') {
      requestPointCommit(
        { includeSelector: '', includeTargetUid: null, includeTargetKind: 'article', pickedExcludeStack: state.pickedExcludeStack.slice() },
        { reason: '解除选取锁定会恢复三档自动模式并重转正文，可能覆盖当前手改内容。', successMsg: '已解除选取锁定，恢复三档自动模式' }
      );
    } else if (actionKey === 'clear-invalid-selectors') {
      openDrawer();
      const ta = $('#custom-css-input');
      const det = ta.closest('details');
      if (det) det.open = true;
      ta.classList.add('is-invalid');
      $('#custom-css-hint').innerHTML = '<span style="color:var(--text-error);">定位提示：请检查下方标红的手输 CSS 忽略规则，删除非法项或命中根节点的规则后自动恢复。</span>';
      setTimeout(() => { try { ta.scrollIntoView({ block: 'center' }); } catch (e) {} ta.focus(); }, 40);
    } else if (actionKey === 'reimport-file' || actionKey === 'reimport-source-file') {
      if (session.resourceExpired) recoverExpiredResources();
      else dispatchRecoveryAction('reimport-source-file');
    } else if (actionKey === 'go-file-import') {
      goToFileImport();
    }
  }

  function pushQualityWarning(code, overrideMsg, detailsObj, requestId) {
    const spec = QUALITY_WARNING_MAP[code];
    if (!spec) return null;
    const actions = spec.action ? [{
      label: ACTION_BUTTON_LABEL[spec.action],
      actionKey: spec.action,
      primary: true,
      onClick: function () { dispatchWarningAction(spec.action); },
    }] : [];
    const detailsText = '来源：流水线 QualityWarning · code=' + code + '\naction=' + String(spec.action) +
      (detailsObj ? '\ndetails=' + JSON.stringify(detailsObj) : '');
    return pushNotice('warning', spec.title, overrideMsg || spec.message, actions, 'quality:' + code, true, {
      code: code, source: 'quality', action: spec.action, detailsText: detailsText, requestId: requestId || null,
    });
  }

  function pushFetchWarning(code, overrideMsg, detailsObj) {
    const spec = WARNING_ITEM_MAP[code];
    if (!spec) return null;
    const detailsText = '来源：接口 WarningItem · code=' + code + (detailsObj ? '\ndetails=' + JSON.stringify(detailsObj) : '');
    return pushNotice('warning', spec.title, overrideMsg || spec.title, [], 'fetch:' + code, true, {
      code: code, source: 'fetch', action: null, detailsText: detailsText,
    });
  }

  function pushErrorNotice(code, httpStatus, message, detailsObj, extraActions, requestId) {
    const rid = requestId || ('req5b' + Math.random().toString(16).slice(2, 18) + 'abcdef').slice(0, 32);
    // 未显式指定按钮时，严格按 6.3.1 默认 UiRecoveryAction 分支构造（key 全部在 11 封闭键内）
    const actions = Array.isArray(extraActions)
      ? extraActions.map((a, idx) => ({
          label: a.label || UI_RECOVERY_DEFAULT_LABEL[a.recoveryKey || a.actionKey] || a.label,
          recoveryKey: a.recoveryKey || (UI_RECOVERY_KEYS.indexOf(a.actionKey) !== -1 ? a.actionKey : undefined),
          actionKey: (a.recoveryKey || UI_RECOVERY_KEYS.indexOf(a.actionKey) !== -1) ? undefined : a.actionKey,
          primary: a.primary !== undefined ? a.primary : idx === 0,
          onClick: a.onClick || function () { dispatchRecoveryAction(a.recoveryKey || a.actionKey, { details: detailsObj }); },
        }))
      : defaultErrorRecoveryKeys(code, httpStatus, detailsObj).map((k, idx) => ({
          label: UI_RECOVERY_DEFAULT_LABEL[k],
          recoveryKey: k,
          primary: idx === 0,
          onClick: function () { dispatchRecoveryAction(k, { details: detailsObj }); },
        }));
    const detailsText = 'HTTP 状态：' + (httpStatus || 400) + ' · code=' + code + '\nrequestId：' + rid +
      (detailsObj ? '\ndetails=' + JSON.stringify(detailsObj) : '');
    return pushNotice('error', message, code === 'INVALID_PARAMS' && detailsObj && detailsObj.reason === 'EMPTY_FILE'
      ? '空文件无法解析（HTTP 400 · details.reason=EMPTY_FILE）。上一次成功的左右栏结果已完整保留，请重新选择非空文件。'
      : '已保留上一次成功的左右栏结果（HTTP ' + (httpStatus || 400) + ' · ' + code + '）。可按右侧建议操作恢复或关闭本条。', actions, 'http:' + code, true, {
      code: code, source: 'http', detailsText: detailsText, requestId: rid,
    });
  }

  function openModal(id) {
    $$('.modal-backdrop').forEach(m => { m.hidden = true; });
    const m = document.getElementById(id);
    m.hidden = false;
    $('#popover-box').hidden = true;
    const f = m.querySelector('input:not([type="radio"]):not([disabled]), button.btn-primary');
    if (f) f.focus();
  }

  function cancelDirtyModal() {
    if (session.pendingAction && typeof session.pendingAction.rollbackUi === 'function') {
      session.pendingAction.rollbackUi();
    }
    session.pendingAction = null;
    session.pendingPointDraft = null;
    session.pendingPointKind = null;
    $('#modal-dirty').hidden = true;
    syncPointDraftBanner();
  }

  function closeModals(fromEsc) {
    if (!$('#modal-dirty').hidden) cancelDirtyModal();
    if (!$('#modal-plain-text').hidden) session.pendingPlainText = null;
    $$('.modal-backdrop').forEach(m => { m.hidden = true; });
    if (fromEsc) { session.removeConfirmVisible = false; $('#remove-confirm-inline').hidden = true; }
  }

  function showPopover(title, html, anchorEl) {
    const box = $('#popover-box');
    $('#popover-title').textContent = title;
    $('#popover-content').innerHTML = html;
    box.hidden = false;
    const bw = Math.min(360, window.innerWidth - 24);
    let left = window.innerWidth - bw - 24, top = 110;
    if (anchorEl) {
      const r = anchorEl.getBoundingClientRect();
      left = Math.min(r.left, window.innerWidth - bw - 12);
      left = Math.max(12, left);
      top = r.bottom + 6;
      if (top + 230 > window.innerHeight) top = Math.max(12, r.top - 210);
    }
    box.style.left = left + 'px';
    box.style.top = Math.max(12, top) + 'px';
    box.style.right = 'auto';
  }

  // ---------------- dirty 保护包装器与点选原子提交（5B 定稿） ----------------
  function syncPointDraftBanner() {
    const draft = session.pendingPointDraft;
    const banner = $('#point-draft-banner');
    if (banner) {
      banner.hidden = !draft;
      if (draft) {
        banner.textContent = '待确认后应用，取消保持原样：拟提交锁定「' + (draft.includeSelector || '（无锁定）') +
          '」、点选排除 ' + draft.pickedExcludeStack.length + ' 条（当前已生效配置未改变）';
      }
    }
    const note = $('#dirty-pending-point-note');
    if (note) note.hidden = !draft;
  }

  function presentDirtyModal(reasonText) {
    $('#dirty-desc-text').textContent = reasonText || '重新转换会覆盖右栏当前的手动修改。确认后会把当前手改文本保存为本次会话临时副本（不写本地持久存储），再按最新配置重转。';
    $('#dirty-preview-box').textContent = ($('#md-editor').value || '').slice(0, 160) + '…';
    syncPointDraftBanner();
    openModal('modal-dirty');
  }

  function runWithDirtyGuard(actionFn, rollbackUiFn, reasonText) {
    session.pendingPointDraft = null;
    session.pendingPointKind = null;
    if (state.isDirty) {
      session.pendingAction = { run: actionFn, rollbackUi: rollbackUiFn || null, kind: 'general' };
      presentDirtyModal(reasonText);
      return false;
    }
    session.pendingAction = null;
    actionFn();
    return true;
  }

  // 点选原子快照唯一入口（tech-arch 7.3 requestPointCommit）
  // 非 dirty 立即提交；dirty 仅写 session.pendingPointDraft，不改已生效 state 与 #md-editor.value
  function requestPointCommit(nextSettings, opts) {
    opts = opts || {};
    const next = {
      includeSelector: typeof nextSettings.includeSelector === 'string' ? nextSettings.includeSelector : state.includeSelector,
      includeTargetUid: nextSettings.includeTargetUid !== undefined ? nextSettings.includeTargetUid : state.includeTargetUid,
      pickedExcludeStack: Array.isArray(nextSettings.pickedExcludeStack) ? nextSettings.pickedExcludeStack.slice() : state.pickedExcludeStack.slice(),
    };
    const kind = nextSettings.includeTargetKind || session.includeTargetKind || 'article';

    const applyDraft = function () {
      const draft = session.pendingPointDraft;
      const use = draft || next;
      state.includeSelector = use.includeSelector;
      state.includeTargetUid = use.includeTargetUid;
      state.pickedExcludeStack = use.pickedExcludeStack.slice();
      session.includeTargetKind = draft ? (session.pendingPointKind || 'article') : kind;
      session.pendingPointDraft = null;
      session.pendingPointKind = null;
      syncPointDraftBanner();
      applyCleanConversion();
      if (opts.successMsg) showToast(opts.successMsg);
    };
    const rollbackDraft = function () {
      session.pendingPointDraft = null;
      session.pendingPointKind = null;
      syncPointDraftBanner();
      refreshWorkspace();
    };

    if (!state.isDirty) {
      applyDraft();
      return true;
    }
    session.pendingPointDraft = {
      includeSelector: next.includeSelector,
      includeTargetUid: next.includeTargetUid,
      pickedExcludeStack: next.pickedExcludeStack.slice(),
    };
    session.pendingPointKind = kind;
    session.pendingAction = { kind: 'point', run: applyDraft, rollbackUi: rollbackDraft };
    presentDirtyModal(opts.reason || '点选变更会重转 Markdown 并覆盖右栏当前手动修改。取消则保持已生效选择器与手改文本原样不变。');
    return false;
  }

  // ---------------- 实时重算与渲染管线 ----------------
  function setCodeEditorValue(val) {
    const ed = $('#md-editor');
    ed.value = val;
    updateLineGutter();
  }

  function updateLineGutter() {
    const ed = $('#md-editor');
    const lines = ed.value.split('\n').length;
    const nums = [];
    for (let i = 1; i <= lines; i++) nums.push(i);
    $('#md-gutter').textContent = nums.join('\n');
  }

  function applyCleanConversion() {
    const t0 = performance.now();
    const res = computeFullMarkdown();
    session.lastCleanMarkdown = res.full;
    setCodeEditorValue(res.full);
    state.isDirty = false;
    $('#dirty-badge').hidden = true;
    $('#btn-reset-markdown').hidden = true;
    session.lastApplyMs = Math.max(1, Math.round(performance.now() - t0) + 9);
    reconcileQualityWarningsAfterRecompute();
    refreshWorkspace();
  }

  // 契约 6.4.4 警告生命周期（原型实现）：
  // ① 新输入成功加载时清除上一文档遗留的带 code 警告/错误（fetch/file/quality/http 四来源），保留当前仍成立的离线健康提示与纯操作轻提示；
  // ② 同输入重算完成时使 quality 来源警告与最新一次转换仍成立的 QualityWarning 集合一致。
  function clearNoticesForNewDocument() {
    const stack = $('#notice-stack');
    session._noticeTimers.forEach((timer, k) => {
      const el = stack.querySelector('[data-notice-key="' + CSS.escape(k) + '"]');
      if (el && el.dataset.code) {
        clearTimeout(timer);
        session._noticeTimers.delete(k);
      }
    });
    Array.from(stack.querySelectorAll('.alert[data-code]')).forEach(el => el.remove());
    updateWarningSummaryBar();
  }

  function reconcileQualityWarningsAfterRecompute() {
    const stack = $('#notice-stack');
    // 原型模拟本次 result.warnings 判定：回退警告仅在仍处于智能正文回退（smart 且无锁定）时成立；
    // 锁定失效警告在已重新锁定成功时消除；非法选择器警告在手输框已无标红非法项时消除。
    const stillSmartFallback = state.contentMode === 'smart' && !state.includeSelector;
    const cssInputStillInvalid = $('#custom-css-input').classList.contains('is-invalid');
    Array.from(stack.querySelectorAll('.alert[data-source="quality"], .alert[data-notice-key^="quality:"]')).forEach(el => {
      const code = el.dataset.code;
      let stillValid = true;
      if (code === 'SMART_FALLBACK') stillValid = stillSmartFallback;
      else if (code === 'LOCK_TARGET_LOST') stillValid = false; // 本次重算已成功执行，原锁定失效已恢复
      else if (code === 'INVALID_SELECTOR' || code === 'EXCLUDE_ROOT_SKIPPED') stillValid = cssInputStillInvalid;
      else if (code === 'PLAIN_TEXT_PASTE') stillValid = session.customBodyMarkdown != null;
      if (!stillValid) {
        const key = el.getAttribute('data-notice-key');
        clearTimeout(session._noticeTimers.get(key));
        session._noticeTimers.delete(key);
        el.remove();
      }
    });
    updateWarningSummaryBar();
  }

  function replaceMetadataOnly() {
    // 契约 L557：只替换 [0, metadataLength) 区间，其余（含手改正文）不动
    const ed = $('#md-editor');
    const oldMetaLen = session.metadataLength;
    const bodyPart = ed.value.slice(oldMetaLen);
    const newMeta = buildMetadataBlock();
    session.metadataLength = newMeta.length;
    session.lastCleanMarkdown = newMeta + buildBodyMarkdown();
    ed.value = newMeta + bodyPart;
    updateLineGutter();
    $('#export-meta-text').textContent = state.metadataStyle === 'frontmatter' ? 'Frontmatter（导出单 HTML 自动剥离）' : state.metadataStyle === 'quote' ? '引用块（文首 > 引用行）' : '不加（无文首出处）';
    if (state.rightView === 'render') buildRightPreview();
  }

  function buildRightPreview() {
    const rf = $('#right-preview-iframe');
    rf.srcdoc = renderMarkdownToHtml($('#md-editor').value);
  }

  // ---------------- 左栏预览（沙箱矩阵、DOMParser 范围预览、覆盖层坐标池） ----------------
  let overlayEntries = [];   // 当前激活的标记条目（含 DOM 引用用于轻量位置更新）
  let lockOverlayNode = null;

  function isReadablePreview() {
    const f = $('#left-preview-iframe');
    if (f.getAttribute('sandbox') !== 'allow-same-origin') return false;
    try { return !!(f.contentDocument && f.contentDocument.body); } catch (e) { return false; }
  }

  function relRectInPreview(el) {
    const f = $('#left-preview-iframe');
    const host = $('#left-preview-host');
    const fr = f.getBoundingClientRect();
    const hr = host.getBoundingClientRect();
    const r = el.getBoundingClientRect();
    return { left: r.left + (fr.left - hr.left), top: r.top + (fr.top - hr.top), width: r.width, height: r.height };
  }

  function buildLeftHtml() {
    const parser = new DOMParser();
    const doc = parser.parseFromString('<!DOCTYPE html><html><head></head><body>' + SIM_BODY + '</body></html>', 'text/html');
    const pureScope = state.onlyInScope && !state.pointSelectActive;

    if (pureScope) {
      // 仅看转换范围：移除被自动去噪或排除的区域，只留送入 Turndown 的转换源 DOM
      $$('[data-mark-key]', doc).forEach(el => {
        const k = el.getAttribute('data-mark-key');
        if (k === 'promo-card') {
          // 内嵌推广卡未被排除时仍在转换源中保留
          if (isExcludedByPicked('promo') || isCustomCssActive()) el.remove();
        } else {
          el.remove();
        }
      });
      if (state.includeSelector) {
        const art = doc.getElementById('sim-article');
        const layout = doc.querySelector('.layout');
        if (layout && art) {
          if (state.includeTargetKind === 'pre') {
            const pre = art.querySelector('pre');
            art.innerHTML = '';
            if (pre) art.appendChild(pre);
          } else if (state.includeTargetKind === 'table') {
            const tb = art.querySelector('table');
            art.innerHTML = '';
            if (tb) art.appendChild(tb);
          } else if (state.includeTargetKind === 'p') {
            const p1 = art.querySelector('p');
            art.innerHTML = '';
            if (p1) art.appendChild(p1);
          } else {
            const keepPromo = art.querySelector('.promo-card');
            if (keepPromo && (isExcludedByPicked('promo') || isCustomCssActive())) keepPromo.remove();
          }
          Array.from(layout.children).forEach(c => { if (c !== art) c.remove(); });
          art.remove();
          doc.body.appendChild(art);
          if (layout.parentElement === doc.body) layout.remove();
        }
      }
    }

    if (session.resourceExpired) {
      $$('img', doc).forEach(img => {
        const ph = doc.createElement('div');
        ph.className = 'img-expired-box';
        ph.setAttribute('data-expired-placeholder', '1');
        ph.textContent = '图片缓存已过期（临时资源超过存活时限）· 重新导入原文件恢复预览';
        if (img.parentNode) img.parentNode.replaceChild(ph, img);
      });
    }

    // 为预览 DOM 中未预置 uid 的节点补齐纯数字 uid，保证 includeTargetUid 精确对应点击节点
    let uidSeq = 2001;
    $$('*', doc.body).forEach(el => {
      if (!el.getAttribute('data-uid')) el.setAttribute('data-uid', String(uidSeq++));
    });

    return '<!DOCTYPE html><html lang="zh-CN"><head>' + CSP_META + '<meta charset="utf-8"><style>' + SIM_CSS + '</style></head><body>' + doc.body.innerHTML + '</body></html>';
  }

  function refreshPreview() {
    const f = $('#left-preview-iframe');
    const needDomAccess = state.pointSelectActive || (state.onlyInScope === false && state.markRemoved);
    const targetSandbox = needDomAccess ? 'allow-same-origin' : '';
    const html = buildLeftHtml();
    const sandboxChanged = f.getAttribute('sandbox') !== targetSandbox;

    if (sandboxChanged) {
      const clone = document.createElement('iframe');
      clone.className = 'preview-iframe';
      clone.id = 'left-preview-iframe';
      clone.title = '左栏网页预览（禁脚本沙箱）';
      clone.dataset.keyPrefix = targetSandbox ? 'sandbox-dom-' : 'sandbox-isolated-';
      clone.setAttribute('sandbox', targetSandbox);
      clone._lastSrcdoc = html;
      session.currentCandidate = null;
      f.parentNode.replaceChild(clone, f);
      clone.addEventListener('load', onLeftFrameLoad);
      clone.srcdoc = html;
    } else if (f._lastSrcdoc !== html) {
      f.dataset.keyPrefix = targetSandbox ? 'sandbox-dom-' : 'sandbox-isolated-';
      f._lastSrcdoc = html;
      session.currentCandidate = null;
      f.addEventListener('load', function onceLoad() {
        f.removeEventListener('load', onceLoad);
        onLeftFrameLoad();
      });
      f.srcdoc = html;
    } else {
      positionOverlays();
      updateHoverBox(session.currentCandidate);
    }

    syncLeftPanelUi();
    if (state.leftView === 'source') renderHtmlSourceView();
  }

  function onLeftFrameLoad() {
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
  }

  function bindLeftIframeScroll() {
    const f = $('#left-preview-iframe');
    // 仅在同源可读沙箱（allow-same-origin）下才能安全读取/监听 iframe 内部滚动；sandbox="" 下跨源访问会抛 SecurityError
    if (f.getAttribute('sandbox') !== 'allow-same-origin' || !isReadablePreview() || !f.contentWindow) return;
    try {
      f.contentWindow.addEventListener('scroll', function () {
        positionOverlays();
        if (state.syncScroll && !session.syncLock) syncScrollFromLeft();
      }, { passive: true });
    } catch (err) { /* 跨源沙箱安全跳过 */ }
  }

  function syncScrollFromLeft() {
    const f = $('#left-preview-iframe');
    try {
      const win = f.contentWindow;
      const maxLeft = Math.max(1, f.contentDocument.documentElement.scrollHeight - win.innerHeight);
      const ratio = win.scrollY / maxLeft;
      session.syncLock = true;
      if (state.rightView === 'markdown') {
        const ed = $('#md-editor');
        const maxRight = Math.max(0, ed.scrollHeight - ed.clientHeight);
        ed.scrollTop = ratio * maxRight;
        $('#md-gutter').scrollTop = ed.scrollTop;
      }
      session.syncLock = false;
    } catch (e) { session.syncLock = false; }
  }

  function syncScrollFromRight() {
    const f = $('#left-preview-iframe');
    if (session.syncLock) return;
    try {
      session.syncLock = true;
      const ed = $('#md-editor');
      const maxRight = Math.max(1, ed.scrollHeight - ed.clientHeight);
      const ratio = ed.scrollTop / maxRight;
      if (f.contentDocument) {
        const maxLeft = Math.max(0, f.contentDocument.documentElement.scrollHeight - f.contentWindow.innerHeight);
        f.contentWindow.scrollTo(0, ratio * maxLeft);
      }
      session.syncLock = false;
    } catch (e) { session.syncLock = false; }
  }

  function drawOverlays() {
    const layer = $('#overlay-layer');
    layer.innerHTML = '';
    overlayEntries = [];
    lockOverlayNode = null;

    const showMarks = !state.pointSelectActive && (state.onlyInScope === false && state.markRemoved);
    // 注意：点选模式下也保留红标/浅灰标记（若开启 markRemoved），符合 P0-6 用例 6（浅灰与红标可区分）
    const drawEnabled = state.pointSelectActive ? state.markRemoved : showMarks;
    if (!drawEnabled || !isReadablePreview()) {
      if (state.includeSelector && isReadablePreview()) drawLockRibbon();
      return;
    }

    const doc = $('#left-preview-iframe').contentDocument;
    const defs = [
      { key: 'top-nav', cat: 'structure', label: '顶部导航 · 外围结构', reason: '属于页面外围 <nav> 导航结构，在智能正文与全文去噪下被裁剪。', recover: '可切到「原始全文」查看保留侧栏链接的完整输出。' },
      { key: 'float-bar', cat: 'float', label: '悬浮订阅条 · 弹窗', reason: '顶部贴靠彩色横幅且带关闭按钮，命中悬浮条几何特征（denoiseHiddenFloat）。', recover: '在高级设置关闭「悬浮与挂件过滤」并切全文去噪可对照。' },
      { key: 'side-ad', cat: 'feature', label: '侧栏广告 · 特征词根', reason: '命中广告/赞助特征词根（feature 去噪类别）与链接密度启发。', recover: '切「原始全文」或在高级设置关闭「特征与链接密度去噪」对比。' },
      { key: 'side-nav', cat: 'link-density', label: '侧栏排行 · 高链接密度', reason: '链接文本占比高且字数 <200 字，按高链接密度规则去噪（link-density）。', recover: '切「原始全文」可保留侧栏可见链接文本。' },
      { key: 'float-kf', cat: 'float', label: '客服挂件 · 悬浮', reason: '右下角固定定位悬浮挂件（面积 <15% 视口），按弹窗悬浮规则移除。', recover: '关闭「悬浮与挂件过滤」且非智能正文模式下可保留挂件文本。' },
      { key: 'scope-extra', cat: 'scope', label: '相关阅读 · 范围裁剪', reason: '位于正文主容器之外的非正文区域（scope / 范围外裁剪）。', recover: '开启「点选」后点击该区域可单独锁定或调整正文范围。' },
    ];

    defs.forEach(d => {
      const el = doc.querySelector('[data-mark-key="' + d.key + '"]');
      if (el) addMarkEntry(el, 'auto', d.label, d);
    });

    // 注：hidden（display:none 隐藏副本）无盒模型，不硬贴浮动标签遮挡正文，其归因在图例与漏斗说明中统一说明。

    // 点选排除 manual（红斜纹）或 手输 CSS manual-css（浅灰）
    const promoEl = doc.querySelector('[data-mark-key="promo-card"]');
    if (promoEl) {
      if (isExcludedByPicked('promo')) {
        const sel = state.pickedExcludeStack.find(s => s.includes('promo'));
        addMarkEntry(promoEl, 'manual', '已排除（点击恢复）', {
          cat: 'manual', label: '已排除（点击恢复）', excludeSelector: sel,
          reason: '被你通过点选排除（选择器 ' + sel + '）。', recover: '点击红色标记或排除标签 × 即可恢复该区块内容。',
        });
      } else if (isCustomCssActive()) {
        addMarkEntry(promoEl, 'css', '手动 CSS 忽略', {
          cat: 'manual-css', label: '手动 CSS 忽略',
          reason: '被手输 customCssSelectors 规则（' + state.customCssSelectors[0] + '）忽略。',
          recover: '请到「高级设置 → 5. 手输 CSS 忽略规则」修改或清空该规则。',
        });
      }
    }

    positionOverlays();
    if (state.includeSelector) drawLockRibbon();
  }

  function addMarkEntry(el, kind, label, meta) {
    const layer = $('#overlay-layer');
    const box = document.createElement('div');
    box.className = 'mark-box-abs ' + (kind === 'manual' ? 'mark-manual' : 'mark-auto');
    layer.appendChild(box);
    const badge = document.createElement('button');
    badge.type = 'button';
    badge.className = 'mark-badge' + (kind === 'manual' ? ' mark-badge-manual' : '');
    badge.textContent = label;
    badge.dataset.category = meta.cat;
    badge.title = meta.cat + '：点击查看原因';
    layer.appendChild(badge);
    badge.addEventListener('click', function (ev) {
      ev.stopPropagation();
      if (kind === 'manual') {
        // 红色排除标记：恢复对应排除项（dirty 走 requestPointCommit 原子暂存）
        requestPointCommit(
          { includeSelector: state.includeSelector, includeTargetUid: state.includeTargetUid, includeTargetKind: session.includeTargetKind, pickedExcludeStack: state.pickedExcludeStack.filter(x => x !== meta.excludeSelector) },
          { reason: '恢复该排除区块需要重转 Markdown，会覆盖右栏当前手改内容。', successMsg: '已恢复手动排除的区块' }
        );
      } else {
        showPopover(meta.label + '（' + meta.cat + '）',
          '<p><b>移除原因：</b>' + escapeHtml(meta.reason) + '</p><p><b>找回建议：</b>' + escapeHtml(meta.recover) + '</p>',
          badge);
      }
    });
    overlayEntries.push({ el: el, box: box, badge: badge, fixedAnchor: null });
  }

  function addFloatingAutoTag(anchor, label, meta) {
    const layer = $('#overlay-layer');
    const badge = document.createElement('button');
    badge.type = 'button';
    badge.className = 'mark-badge';
    badge.textContent = label;
    badge.dataset.category = meta.cat;
    badge.addEventListener('click', function (ev) {
      ev.stopPropagation();
      showPopover(meta.label + '（' + meta.cat + '）', '<p><b>说明：</b>' + escapeHtml(meta.reason) + '</p>', badge);
    });
    layer.appendChild(badge);
    overlayEntries.push({ el: anchor.rectEl, box: null, badge: badge, fixedAnchor: anchor });
  }

  function positionOverlays() {
    const host = $('#left-preview-host');
    if (!host || host.hidden) return;
    const hr = host.getBoundingClientRect();
    const placed = [];
    overlayEntries.forEach(item => {
      if (!item.el || !item.el.isConnected) { if (item.box) item.box.style.display = 'none'; item.badge.style.display = 'none'; return; }
      const r = relRectInPreview(item.el);
      if (item.box) {
        item.box.style.display = '';
        item.box.style.left = r.left + 'px'; item.box.style.top = r.top + 'px';
        item.box.style.width = r.width + 'px'; item.box.style.height = r.height + 'px';
      }
      let bt = item.fixedAnchor ? r.top + item.fixedAnchor.offsetY : r.top + 3;
      let bl = item.fixedAnchor ? Math.max(4, r.right - 130) : (r.left + 4);
      bt = Math.max(4, bt); bl = Math.max(4, bl);
      // 角标防重叠下移
      for (let t = 0; t < 12; t++) {
        const clash = placed.some(p => !(bl + 190 < p.l || bl > p.r || bt + 21 < p.t || bt > p.b));
        if (!clash) break;
        bt += 22;
      }
      placed.push({ l: bl, r: bl + 195, t: bt, b: bt + 21 });
      item.badge.style.display = '';
      item.badge.style.left = bl + 'px';
      item.badge.style.top = bt + 'px';
    });

    if (lockOverlayNode && state.includeSelector) {
      const target = findLockedElement();
      if (target) {
        const r = relRectInPreview(target);
        lockOverlayNode.style.display = '';
        lockOverlayNode.style.left = (r.left - 3) + 'px'; lockOverlayNode.style.top = (r.top - 3) + 'px';
        lockOverlayNode.style.width = (r.width + 6) + 'px'; lockOverlayNode.style.height = (r.height + 6) + 'px';
      } else {
        lockOverlayNode.style.display = 'none';
      }
    }
  }

  function drawLockRibbon() {
    if (lockOverlayNode || !isReadablePreview()) return;
    const layer = $('#overlay-layer');
    const ribbon = document.createElement('div');
    ribbon.className = 'lock-ribbon';
    layer.appendChild(ribbon);
    lockOverlayNode = ribbon;
    positionOverlays();
  }

  function findLockedElement() {
    if (!isReadablePreview()) return null;
    const doc = $('#left-preview-iframe').contentDocument;
    try {
      return doc.querySelector(state.includeSelector) || doc.getElementById('sim-article');
    } catch (e) {
      return doc.getElementById('sim-article');
    }
  }

  function updateHoverBox(el) {
    const box = $('#pick-hover-box'), tag = $('#pick-hover-tag');
    if (!state.pointSelectActive || !el || !el.isConnected || !isReadablePreview() || state.leftView !== 'preview') {
      box.style.display = 'none'; tag.style.display = 'none'; return;
    }
    const r = relRectInPreview(el);
    const hostRect = $('#left-preview-host').getBoundingClientRect();
    // 超出可视区时隐藏
    if (r.top + r.height < 0 || r.top > hostRect.height) {
      box.style.display = 'none'; tag.style.display = 'none'; return;
    }
    box.style.display = ''; tag.style.display = '';
    box.style.left = (r.left - 1) + 'px'; box.style.top = (r.top - 1) + 'px';
    box.style.width = (r.width + 2) + 'px'; box.style.height = (r.height + 2) + 'px';
    tag.style.left = Math.max(4, r.left) + 'px';
    tag.style.top = Math.max(2, r.top - 23) + 'px';
    tag.textContent = describeEl(el);
  }

  function describeEl(el) {
    if (!el || !el.tagName) return '';
    const tag = el.tagName.toLowerCase();
    const id = el.id ? '#' + el.id : '';
    const cls = (typeof el.className === 'string' && el.className.trim()) ? '.' + el.className.trim().split(/\s+/)[0] : '';
    const chars = (el.textContent || '').replace(/\s+/g, '').length;
    return tag + id + cls + ' · ' + chars + ' 字';
  }

  function selectorForElement(el) {
    if (!el || !el.tagName) return 'article';
    if (el.id) return '#' + el.id;
    const tag = el.tagName.toLowerCase();
    const cls = (typeof el.className === 'string' && el.className.trim()) ? '.' + el.className.trim().split(/\s+/)[0] : '';
    const base = tag + cls;
    try {
      const doc = el.ownerDocument;
      if (doc.querySelectorAll(base).length === 1) return base;
      const p = el.parentElement;
      if (p && p.id) return '#' + p.id + ' > ' + base;
    } catch (e) { /* ignore */ }
    return base;
  }

  function resolveBlock(el) {
    if (!el || el.tagName === 'BODY') return el;
    while (el && el.tagName && /^(SPAN|B|STRONG|EM|I|CODE|A)$/.test(el.tagName)) el = el.parentElement;
    return el || null;
  }

  function inferTargetKind(el) {
    if (!el || !el.tagName) return 'article';
    const t = el.tagName.toLowerCase();
    if (t === 'pre') return 'pre';
    if (t === 'table') return 'table';
    if (t === 'p') return 'p';
    return 'article';
  }

  // ---------------- HTML 源码视图（行号 + 简单标签着色 + 查找高亮） ----------------
  function currentHtmlSourceText() {
    const f = $('#left-preview-iframe');
    if (state.onlyInScope && !state.pointSelectActive) {
      return buildLeftHtml();
    }
    return '<!DOCTYPE html>\n<html lang="zh-CN">\n<head>\n  <meta charset="utf-8">\n</head>\n<body>\n' + SIM_BODY + '\n</body>\n</html>';
  }

  function renderHtmlSourceView() {
    const text = currentHtmlSourceText();
    const lines = text.split('\n');
    $('#html-source-count').textContent = lines.length + ' 行（只读）';
    const q = ($('#html-find-input').value || '').toLowerCase();
    const box = $('#html-source-box');
    const frag = document.createDocumentFragment();
    lines.forEach((ln, idx) => {
      const row = document.createElement('div');
      row.className = 'code-line' + (q && ln.toLowerCase().includes(q) ? ' marked' : '');
      const g = document.createElement('span');
      g.className = 'ln'; g.textContent = String(idx + 1);
      const c = document.createElement('span');
      c.className = 'lc';
      // 轻量转义后给标签名着色
      let html = escapeHtml(ln);
      html = html.replace(/(&lt;\/?)([a-zA-Z0-9-]+)/g, '$1<span class="tk-tag">$2</span>');
      if (ln.trim().startsWith('<!--')) html = '<span class="tk-com">' + html + '</span>';
      c.innerHTML = html;
      row.appendChild(g); row.appendChild(c);
      frag.appendChild(row);
    });
    box.innerHTML = '';
    box.appendChild(frag);
  }

  // ---------------- 左右与工具条同步 ----------------
  function syncLeftPanelUi() {
    $('#chk-only-inscope').checked = state.onlyInScope;
    $('#chk-mark-removed').checked = state.markRemoved;
    $('#chk-sync-scroll').checked = state.syncScroll;
    $('#chk-only-inscope').disabled = state.pointSelectActive;

    const rawHasNoCrop = state.contentMode === 'raw-full' && !state.includeSelector && state.pickedExcludeStack.length === 0 && state.customCssSelectors.length === 0;
    if (rawHasNoCrop && !state.pointSelectActive) {
      $('#chk-only-inscope').checked = true;
      state.onlyInScope = true;
      $('#chk-only-inscope').disabled = true;
    }

    const hint = $('#left-toggle-hint');
    if (state.pointSelectActive) hint.textContent = '点选中展示完整原网页；按 Esc 或「完成」退出并恢复进入前「仅看转换范围」设置';
    else if (rawHasNoCrop) hint.textContent = '原始全文无正文范围裁剪（隐藏重复仍清理），「仅看转换范围」已置灰';
    else if (state.leftView === 'source') hint.textContent = state.onlyInScope ? '源码展示送入 Turndown 的转换源 HTML' : '源码展示完整原始输入 HTML';
    else if (state.onlyInScope) hint.textContent = '预览与送入 Turndown 的转换源同源（点击「标记已去噪区域」可开启图例说明）';
    else if (state.markRemoved) hint.textContent = '完整原网页 + 三色标记对照（点击浅灰看原因，点击红标恢复排除）';
    else hint.textContent = '完整原网页预览（三色标记开关已关闭，未叠加覆盖层）';

    $('#btn-toggle-pick').setAttribute('aria-pressed', String(state.pointSelectActive));
    $('#btn-toggle-pick').className = state.pointSelectActive ? 'btn btn-primary btn-sm' : 'btn btn-secondary btn-sm';
    $('#pick-btn-label').textContent = state.pointSelectActive ? '退出点选' : '点选';
    $('#picker-bar').hidden = !state.pointSelectActive;
    $('#pick-catcher').hidden = !state.pointSelectActive || state.leftView !== 'preview';

    $$('button[data-point-mode]').forEach(b => {
      b.setAttribute('aria-checked', String(b.getAttribute('data-point-mode') === state.pointSubMode));
    });
    $('#picker-tip').textContent = state.pointSubMode === 'include' ? '点区域锁正文' : '点区域加排除';
    $('#btn-pick-undo').disabled = state.pickedExcludeStack.length === 0;
  }

  function syncRightPanelUi() {
    $$('button[data-left-view]').forEach(b => b.setAttribute('aria-checked', String(b.getAttribute('data-left-view') === state.leftView)));
    $$('button[data-right-view]').forEach(b => b.setAttribute('aria-checked', String(b.getAttribute('data-right-view') === state.rightView)));

    const isSrc = state.leftView === 'source';
    $('#left-source-view').hidden = !isSrc;
    $('#left-preview-host').style.display = isSrc ? 'none' : 'flex';
    $('#pick-catcher').hidden = !state.pointSelectActive || isSrc;

    $('#editor-wrap').hidden = state.rightView !== 'markdown';
    $('#render-wrap').hidden = state.rightView !== 'render';
    if (state.rightView === 'render') buildRightPreview();
  }

  function updateFunnel() {
    const loaded = state.contentLoaded;
    const fmt = (imgs, tables, codes, heads, chars) => [
      '<span class="fm" title="图片数">图<b>' + imgs + '</b></span>',
      '<span class="fm" title="表格数">表<b>' + tables + '</b></span>',
      '<span class="fm" title="代码块数">代码<b>' + codes + '</b></span>',
      '<span class="fm" title="正文标题数">题<b>' + heads + '</b></span>',
      '<span class="fm" title="有效字数（去空白）"><b>' + chars + '</b>字</span>',
    ].join('');

    if (!loaded) {
      $('#funnel-raw').innerHTML = fmt(0, 0, 0, 0, 0);
      $('#funnel-source').innerHTML = fmt(0, 0, 0, 0, 0);
      $('#funnel-md').innerHTML = fmt(0, 0, 0, 0, 0);
      $('#funnel-cost').textContent = '耗时 0 ms';
      return;
    }

    const rawImgs = 20;
    const srcImgs = state.includeSelector ? 3 : (state.contentMode === 'raw-full' ? 17 : state.contentMode === 'denoised-full' ? 12 : 9);
    // Markdown 图片语法实际行数（剥离文首出处）
    const bodyOnly = $('#md-editor').value.slice(session.metadataLength);
    const mdImgs = (bodyOnly.match(/!\[[^\]]*\]\([^)]*\)/g) || []).length;
    const srcCodes = state.contentMode === 'raw-full' ? 7 : 4;
    const mdCodes = (bodyOnly.match(/```/g) || []).length ? Math.round((bodyOnly.match(/```/g) || []).length / 2) + (bodyOnly.match(/\n    [a-z]/g) || []).length : 0;
    const mdHeads = (bodyOnly.match(/^#{1,6}\s+/gm) || []).length;
    const srcChars = state.includeSelector ? 520 : (state.contentMode === 'raw-full' ? 2280 : state.contentMode === 'denoised-full' ? 1840 : 1480);
    const mdChars = bodyOnly.replace(/\s/g, '').length;

    $('#funnel-raw').innerHTML = fmt(rawImgs, 3, 5, 9, '2,480');
    $('#funnel-source').innerHTML = fmt(srcImgs, state.includeSelector && state.includeTargetKind !== 'table' ? 1 : 2, srcCodes, state.includeSelector ? 2 : 4, srcChars);
    $('#funnel-md').innerHTML = fmt(mdImgs, state.includeTargetKind === 'table' && state.includeSelector ? 1 : (state.tables && !state.includeSelector || (state.includeSelector && state.includeTargetKind === 'table') || (state.includeSelector && state.includeTargetKind === 'article') ? (state.tables ? 1 : 0) : 0), mdCodes, mdHeads, mdChars.toLocaleString());

    const cutImgs = Math.max(0, rawImgs - srcImgs);
    $('#diff-scope-btn').textContent = '范围/去噪裁减 ' + cutImgs + ' 图 ▾';
    const diffChars = srcChars - mdChars;
    $('#diff-md-btn').textContent = '转换差异 ' + (diffChars >= 0 ? '-' : '+') + Math.abs(diffChars) + ' 字 ▾';
    $('#funnel-cost').textContent = '流水线 142 ms · 转换 ' + session.lastApplyMs + ' ms';
  }

  function updateToolbarSource() {
    const loaded = state.contentLoaded;
    $('#tb-source-empty').hidden = loaded;
    $('#toolbar-source-title').hidden = !loaded;
    $('#toolbar-chars-badge').hidden = !loaded;
    $('#btn-clear-doc').hidden = !loaded;
    if (loaded) {
      $('#toolbar-source-title').textContent = session.sourceTitle;
      $('#toolbar-source-title').title = session.sourceUrl || session.sourceTitle;
      $('#toolbar-chars-badge').textContent = ($('#md-editor').value || '').replace(/\s/g, '').length + ' 字';
    }
    updateLockBadge();

    // 图片状态胶囊
    const pill = $('#dl-status-pill');
    if (state.imageMode === 'local' && loaded) {
      pill.hidden = false;
      const failCount = session.imgSlots.filter(x => x.status === 'failed' && !x.removed).length;
      $('#dl-status-text').textContent = session.dlActive ? ('正在下载 ' + session.dlDone + '/' + session.dlTotal) : (failCount ? (failCount + ' 项失败') : ('图片 ' + session.dlDone + '/' + session.dlTotal));
      pill.classList.toggle('has-failed', !session.dlActive && failCount > 0);
      $('#btn-dl-cancel-inline').hidden = !session.dlActive;
    } else {
      pill.hidden = true;
    }

    $('#export-main-label').textContent = state.imageMode === 'local' ? '导出离线包 .zip' : '导出 .md';
    $('#btn-export-main').title = state.imageMode === 'local' ? '导出离线 Markdown 包（.zip）：根目录含 Markdown 与 images/ 目录' : '导出 Markdown .md（UTF-8 无 BOM · LF）';
    $('#export-img-mode-text').textContent = state.imageMode === 'local' ? '本地下载（已完成项引用本地路径，其余保留在线链接）' : '在线链接（保留原图 URL）';
  }

  function updateLockBadge() {
    const slot = $('#lock-badge-slot');
    slot.innerHTML = '';
    if (!state.includeSelector) return;
    const b = document.createElement('span');
    b.className = 'lock-tb-badge';
    b.style.marginTop = '3px';
    const t = document.createElement('span');
    t.className = 'txt';
    t.textContent = '已锁定选取 ' + state.includeSelector;
    const x = document.createElement('button');
    x.type = 'button';
    x.className = 'chip-close';
    x.style.width = '17px'; x.style.height = '17px'; x.style.fontSize = '13px';
    x.setAttribute('aria-label', '解除选取锁定');
    x.textContent = '×';
    x.addEventListener('click', function () {
      requestPointCommit(
        { includeSelector: '', includeTargetUid: null, includeTargetKind: 'article', pickedExcludeStack: state.pickedExcludeStack.slice() },
        { reason: '解除锁定并重转正文会覆盖当前手动修改的 Markdown。', successMsg: '已解除选取锁定，恢复自动正文提取' }
      );
    });
    b.appendChild(t); b.appendChild(x);
    slot.appendChild(b);
  }

  function updateExcludeChips() {
    const list = $('#exclude-chips');
    list.innerHTML = '';
    state.pickedExcludeStack.forEach((sel, idx) => {
      const c = document.createElement('span');
      c.className = 'chip';
      const txt = document.createElement('span');
      txt.className = 'chip-text';
      txt.textContent = '#' + (idx + 1) + ' ' + sel;
      const x = document.createElement('button');
      x.type = 'button'; x.className = 'chip-close';
      x.setAttribute('aria-label', '删除第 ' + (idx + 1) + ' 条点选排除 ' + sel);
      x.textContent = '×';
      x.addEventListener('click', function (ev) {
        ev.stopPropagation();
        const next = state.pickedExcludeStack.slice();
        next.splice(idx, 1);
        requestPointCommit(
          { includeSelector: state.includeSelector, includeTargetUid: state.includeTargetUid, includeTargetKind: session.includeTargetKind, pickedExcludeStack: next },
          { reason: '恢复排除项会重转 Markdown 并覆盖当前手改。', successMsg: '已移除排除项并恢复对应区块' }
        );
      });
      c.appendChild(txt); c.appendChild(x);
      list.appendChild(c);
    });
    $('#chips-bar').hidden = state.pickedExcludeStack.length === 0;
  }

  function refreshWorkspace() {
    if (!state.contentLoaded) {
      $('#welcome-view').hidden = false;
      $('#compare-view').hidden = true;
      updateToolbarSource();
      updateFunnel();
      return;
    }
    $('#welcome-view').hidden = true;
    $('#compare-view').hidden = false;
    refreshPreview();
    syncLeftPanelUi();
    syncRightPanelUi();
    updateExcludeChips();
    updateToolbarSource();
    updateFunnel();
    if (state.leftView === 'source') renderHtmlSourceView();
  }

  // ---------------- 载入新输入（新输入清空会话选择器与手输 CSS，isDirty 重置 false） ----------------
  function loadDocument(opts) {
    stopUrlLoading();
    state.contentLoaded = true;
    state.isDirty = false;
    state.includeSelector = '';
    state.includeTargetUid = null;
    state.pickedExcludeStack = [];
    state.customCssSelectors = [];
    session.includeTargetKind = 'article';
    session.pendingPointDraft = null;
    session.pendingPointKind = null;
    session.pendingAction = null;
    session.manualBackupText = null;
    session.resourceExpired = false;
    session.customBodyMarkdown = opts.customBody !== undefined ? opts.customBody : null;
    session.grainHistory = [];
    clearNoticesForNewDocument();
    $('#resource-expired-bar').hidden = true;
    syncPointDraftBanner();
    $('#custom-css-input').value = '';
    $('#custom-css-input').classList.remove('is-invalid');
    $('#dirty-badge').hidden = true;
    $('#btn-reset-markdown').hidden = true;

    if (opts.sampleKey) {
      session.sampleKey = opts.sampleKey;
      const info = SAMPLE_INFO[opts.sampleKey] || SAMPLE_INFO['denoise-demo'];
      session.sourceTitle = opts.title || info.title;
      session.sourceUrl = opts.url || info.url;
    } else {
      session.sourceTitle = opts.title || '未命名网页';
      session.sourceUrl = opts.url || '';
    }

    applyCleanConversion();
  }

  function loadSample(key, silent) {
    loadDocument({ sampleKey: key });
    if (state.imageMode === 'local') {
      // 切文档重新触发本地图片映射任务
      startLocalDownloadSim(true);
    }
    if (!silent) {
      pushNotice('success', '已载入示例：' + session.sourceTitle, '已自动完成预处理和「智能正文」转换，左右对照可核对。', null, 'sample-loaded');
    }
  }

  // ---------------- URL 抓取流程（含加载态、取消按钮、安全拦截、警告与后端离线） ----------------
  function isPrivateUrl(u) {
    return /^(https?:\/\/)?(127\.|localhost|0\.0\.0\.0|192\.168\.|10\.|169\.254\.|172\.(1[6-9]|2\d|3[01])\.)/i.test(u.trim());
  }

  function setUrlLoadingUi(loading) {
    state.isLoading = loading;
    const btn = $('#btn-parse-url');
    const strip = $('#updating-strip');
    if (strip) strip.hidden = !(loading && state.contentLoaded);
    if (loading) {
      btn.className = 'btn btn-cancel-loading btn-lg';
      btn.innerHTML = '<span>取消抓取</span>';
      $('#url-status-line').className = 'url-status-line is-loading';
      $('#url-status-line').innerHTML = '<span class="spinner" style="width:14px;height:14px;border-width:2px;"></span><span>正在安全抓取网页…</span>';
      $('#left-updating-veil').hidden = !state.contentLoaded;
      $('#left-updating-veil').querySelector('span').textContent = '更新中… 正在安全抓取并更新网页（当前仍展示上次成功结果）';
    } else {
      btn.className = 'btn btn-primary btn-lg';
      btn.innerHTML = '解析并转换<svg class="icon"><use href="#i-arrow-right"/></svg>';
      $('#url-status-line').className = 'url-status-line';
      $('#url-status-line').innerHTML = '<span>支持公开网页链接 · 按 Enter 直接解析转换</span>';
      $('#left-updating-veil').hidden = true;
    }
  }

  function stopUrlLoading() {
    clearTimeout(session.urlTimer);
    session.urlTimer = null;
    if (state.isLoading) setUrlLoadingUi(false);
  }

  function switchInputTab(tab) {
    state.inputTab = tab;
    $$('button[data-input-tab]').forEach(b => b.setAttribute('aria-selected', String(b.getAttribute('data-input-tab') === tab)));
    ['url', 'file', 'paste'].forEach(k => { $('#panel-' + k).hidden = k !== tab; });
    const hints = { url: '安全静态抓取 · 默认不访问内网', file: '本地浏览器另存文件解析 · 适合登录墙与动态页', paste: '纯前端本地转换 · 后端离线也可用' };
    $('#input-tab-side-hint').textContent = hints[tab];
  }

  function submitUrl() {
    if (state.isLoading) {
      // 按钮处于加载态时点击即取消
      stopUrlLoading();
      pushNotice('info', '已取消本次 URL 抓取', '已保留上一次成功的左右栏结果，可修改输入后重试。', null, 'url-cancelled');
      return;
    }
    const raw = ($('#url-input').value || '').trim();
    if (!raw) {
      pushNotice('error', '请输入要抓取的网页 URL', '例如 https://example.com/article', null, 'url-empty', true);
      return;
    }
    const url = /^https?:\/\//i.test(raw) ? raw : 'https://' + raw;
    $('#url-input').value = url;

    if (isPrivateUrl(url) && !$('#url-allow-private').checked) {
      // 安全拦截：不清空上次结果，提供「改用网页文件导入」跳转按钮
      pushNotice('error', '安全拦截（SSRF_BLOCKED）：目标为内网或本机回环地址',
        '默认禁止抓取私网/环回地址（169.254.x.x 始终拒绝）。上一次成功结果已保留。可改用浏览器另存的本地网页文件导入，或在「网络与安全选项」中勾选单次内网授权。', [
          { label: '改用网页文件导入', primary: true, onClick: goToFileImport },
        ], 'ssrf-blocked', true);
      return;
    }
    if (!state.backendOnline) {
      pushNotice('error', '后端离线：无法执行 URL 抓取', '「粘贴 HTML」与「内置示例」仍可正常转换。启动后端后可点击右上角状态徽标重新检测。', [
        { label: '切换到粘贴 HTML', onClick: function () { switchInputTab('paste'); $('#paste-input').focus(); } },
        { label: '重新检测后端连接', onClick: setBackendOnlineTrue },
      ], 'backend-offline-url', true);
      return;
    }

    setUrlLoadingUi(true);
    const isSlow = /slow/i.test(url);
    const delay = isSlow ? 6500 : 1100;
    session.urlTimer = setTimeout(function () {
      session.urlTimer = null;
      setUrlLoadingUi(false);
      $('#url-allow-private').checked = false; // 单次授权用完即失效
      loadDocument({ title: /wall/i.test(url) ? '需登录后查看的技术专栏（模拟）' : '深入理解网页正文提取与去噪清洗', url: url });
      if (state.imageMode === 'local') startLocalDownloadSim(true);

      if (/wall/i.test(url) || /trunc/i.test(url)) {
        if (/wall/i.test(url)) pushQualityWarning('LOGIN_WALL_SUSPECTED', null, { url: url, effectiveChars: 86 });
        if (/trunc/i.test(url)) pushQualityWarning('TRUNCATED_SUSPECTED', null, { url: url, lastBlockIncomplete: true });
      } else if (/fallback/i.test(url)) {
        pushQualityWarning('SMART_FALLBACK', null, { url: url, fallbackMode: 'denoised-full' });
      } else {
        pushNotice('success', '网页抓取与转换完成', '已自动完成 Step 0–8 预处理与智能正文转换，图片保留在线链接。', null, 'url-done');
      }
    }, delay);
  }

  function submitPasteInput() {
    const txt = ($('#paste-input').value || '').trim();
    if (!txt) { pushNotice('warning', '请先粘贴 HTML 内容', '粘贴网页源码后点击「转换」，纯本地转换无需后端在线。', null, 'paste-empty', true); return; }
    const base = ($('#paste-base-url').value || '').trim();
    const hasHtmlTag = /<[a-zA-Z][a-zA-Z0-9-]*(\s[^>]*)?>/.test(txt);
    if (!hasHtmlTag) {
      session.pendingPlainText = { txt: txt, base: base };
      $('#plain-text-preview').textContent = txt.slice(0, 260);
      openModal('modal-plain-text');
      return;
    }
    loadDocument({ title: base ? ('粘贴网页（' + base.slice(0, 36) + '）') : '粘贴 HTML 片段', url: base, sampleKey: 'code-table' });
    pushNotice('success', '粘贴 HTML 本地转换完成', '已完成本地转换（未请求后端服务，后端离线同样可用）。', null, 'paste-ok');
  }

  function goToFileImport() {
    stopUrlLoading();
    switchInputTab('file');
    $('#drop-zone').focus();
    $('#drop-zone').classList.add('is-dragover');
    setTimeout(() => $('#drop-zone').classList.remove('is-dragover'), 1200);
    showToast('已切换至「网页文件」导入通道');
  }

  function setBackendOnlineTrue() {
    state.backendOnline = true;
    $('#health-badge').classList.remove('is-offline');
    $('#health-label').textContent = '后端已连接';
    $('#offline-banner').hidden = true;
  }

  // ---------------- 文件导入流程（点击选择、拖拽、全页遮罩、文件卡片） ----------------
  function handleFiles(fileList) {
    if (!fileList || !fileList.length) return;
    if (fileList.length > 1) {
      pushNotice('info', '当前版本一次处理一个文件', '检测到一次选择了 ' + fileList.length + ' 个文件，本次仅处理首个文件，其余文件未读取。', null, 'file-multi-only-one', true);
    }
    const f = fileList[0];
    const name = f.name || 'local-page.mhtml';
    if (f.size === 0) {
      // 契约统一口径：0 字节空文件 HTTP 400 INVALID_PARAMS（details.reason=EMPTY_FILE），保留上次左右栏结果
      pushErrorNotice('INVALID_PARAMS', 400, '上传的文件为空（0 字节）', { reason: 'EMPTY_FILE', byteSize: 0 });
      return;
    }
    if (!/\.(html?|mhtml?|zip)$/i.test(name)) {
      pushErrorNotice('UNSUPPORTED_FILE_TYPE', 415, '不支持的文件格式', { fileName: name }, null);
      return;
    }
    if (f.size && f.size > 20 * 1024 * 1024) {
      pushNotice('error', '文件超过大小上限（20MB）', '请压缩或精简后重试。', null, 'file-too-big', true);
      return;
    }
    if (!state.backendOnline) {
      pushNotice('error', '后端离线：文件解析暂不可用', '可改用「粘贴 HTML」或「内置示例」继续本地转换。', [
        { label: '切换到粘贴 HTML', onClick: function () { switchInputTab('paste'); } },
      ], 'file-offline', true);
      return;
    }

    // 文件卡片信息更新
    $('#file-card').hidden = false;
    $('#file-card-name').textContent = name;
    const ext = (name.split('.').pop() || '').toUpperCase().replace('HTM', 'HTML');
    $('#file-card-type').textContent = ext === 'HTML' ? 'HTML' : ext;
    const kb = f.size ? Math.max(1, Math.round(f.size / 1024)) : 186;
    const encSel = $('#file-encoding').value;
    const enc = encSel === 'auto' ? 'UTF-8（自动检测）' : encSel.toUpperCase();
    $('#file-card-meta').textContent = kb + ' KB · ' + enc + ' · 解析完成';

    const baseTitle = name.replace(/\.(html?|mhtml?|zip)$/i, '').replace(/[-_]/g, ' ');
    loadDocument({ title: baseTitle || '本地网页', url: '' });
    pushNotice('success', '已从本地文件解析并转换', '文件「' + name + '」已在本地完成解析，未上传到外部服务器。', null, 'file-ok');
  }

  // ---------------- 后端离线切换演示 ----------------
  function toggleBackendSim() {
    if (state.backendOnline) {
      state.backendOnline = false;
      $('#health-badge').classList.add('is-offline');
      $('#health-label').textContent = '后端离线';
      $('#offline-banner').hidden = false;
      pushNotice('error', '后端连接已断开（模拟）', 'URL/文件解析已暂停；「粘贴 HTML」与「内置示例」仍可本地转换。', null, 'offline-alert', true);
    } else {
      setBackendOnlineTrue();
      pushNotice('success', '后端已恢复连接', 'URL 抓取、文件解析与本地图片下载已恢复可用。', null, 'online-restored');
    }
  }

  // ---------------- 临时资源过期恢复 ----------------
  function recoverExpiredResources() {
    session.resourceExpired = false;
    session.imgSlots.forEach(s => { s.expired = false; });
    $('#resource-expired-bar').hidden = true;
    removeNoticeByKey('http:RESOURCE_EXPIRED');
    if (state.contentLoaded) applyCleanConversion();
    pushNotice('success', '已重新导入原文件，临时资源缓存已刷新', '预览图片恢复显示；本地引用与预览资源已重新映射（原型模拟重新上传原 ZIP/MHTML）。', null, 'resource-reimported', false);
  }

  // ---------------- 图片本地下载模拟（进度、实时映射、取消、重试、明细、导出分支） ----------------
  function startLocalDownloadSim(freshStart, intervalMs) {
    clearInterval(session.dlTimer);
    if (freshStart || !session.imgSlots.some(s => s.status === 'pending' || s.status === 'failed')) {
      resetImgSlots(5); // 初始已完成 5 张（前 5 个中第 3 个失败 → 4 成功 1 失败）
      // 确保 id 3 初始为失败可查看明细，id 1、2、4、5 ready
    }
    session.dlCancelledNotice = false;
    session.dlActive = true;
    // 切换瞬间立即把已就绪项映射为 images/ 路径写入右栏（实时反馈，不等首次 tick）
    if (state.contentLoaded && !state.isDirty) applyCleanConversion();
    updateToolbarSource();
    updateDlInlineLabels();

    session.dlTimer = setInterval(function () {
      if (!state.dlActiveGuard && session.dlDone >= session.dlTotal) { stopDlTimer(); return; }
      const nextIdx = session.imgSlots.findIndex(s => s.status === 'pending');
      session.dlDone = Math.min(session.dlTotal, session.dlDone + 1);
      if (nextIdx !== -1) {
        session.imgSlots[nextIdx].status = session.imgSlots[nextIdx].failReason ? 'failed' : 'ready';
      }
      // 同步刷新右栏本地路径（若用户未手改才自动重算，避免覆盖手改；若手改仅 toast 提示）
      if (!state.isDirty) {
        const res = computeFullMarkdown();
        session.lastCleanMarkdown = res.full;
        session.metadataLength = res.meta.length;
        setCodeEditorValue(res.full);
        updateToolbarSource();
        updateFunnel();
        if (state.rightView === 'render') buildRightPreview();
      }
      updateDlInlineLabels();
      if (session.dlDone >= session.dlTotal || nextIdx === -1) {
        stopDlTimer();
        updateToolbarSource();
        const failCount = session.imgSlots.filter(s => s.status === 'failed' && !s.removed).length;
        if (failCount > 0) {
          pushNotice('warning', failCount + ' 张图片下载未成功，已保留在线链接',
            'Markdown 中失败项仍引用有效在线 URL，不会产生不存在的本地死链。可展开明细重试或移除失败引用。', [
              { label: '查看失败明细', actionKey: 'open-failures', onClick: function () { renderFailTable(); openModal('modal-failures'); } },
            ], 'img-fail-summary', true);
        }
      }
    }, intervalMs || 480);
  }

  function stopDlTimer() {
    clearInterval(session.dlTimer);
    session.dlTimer = null;
    session.dlActive = false;
    updateToolbarSource();
    updateDlInlineLabels();
  }

  function updateDlInlineLabels() {
    updateToolbarSource();
  }

  function cancelLocalDownload() {
    if (!session.dlActive) return;
    clearInterval(session.dlTimer);
    session.dlTimer = null;
    session.dlActive = false;
    const readyCount = session.imgSlots.filter(s => s.status === 'ready' && !s.removed).length;
    if (!state.isDirty) applyCleanConversion();
    else updateToolbarSource();

    // 契约精确提示文案
    pushNotice('warning', '已取消：成功 ' + readyCount + ' 项已引用本地文件，其余保留在线链接，可点重试继续', '', [
      {
        label: '重试继续', primary: true, onClick: function () {
          session.dlActive = true;
          startLocalDownloadSim(false);
        },
      },
    ], 'img-dl-cancelled', true);
    session.dlCancelledNotice = true;
    updateToolbarSource();
  }

  function switchImageMode(mode) {
    if (mode === 'local' && state.imageMode !== 'local') {
      if (!state.backendOnline) {
        pushNotice('error', '本地下载图片需要后端在线', '当前后端离线，无法下载远程图片。已保持「在线链接」模式；切到「在线链接」仍可正常浏览。', null, 'img-offline', true);
        // 保持选中态不变
        $$('button[data-image-mode]').forEach(b => b.setAttribute('aria-checked', String(b.getAttribute('data-image-mode') === 'online')));
        state.imageMode = 'online';
        return;
      }
    }
    state.imageMode = mode;
    $$('button[data-image-mode]').forEach(b => b.setAttribute('aria-checked', String(b.getAttribute('data-image-mode') === mode)));
    updateToolbarSource();

    if (mode === 'local' && state.contentLoaded) {
      startLocalDownloadSim(true);
      showToast('已切换本地下载：已就绪图片在 Markdown 中实时改为 images/ 路径');
    } else if (mode === 'online') {
      clearInterval(session.dlTimer);
      session.dlTimer = null;
      session.dlActive = false;
      // 切回在线链接：图片地址还原，正文手改保持（若有手改提示，但不强行覆盖手改）
      if (!state.isDirty && state.contentLoaded) applyCleanConversion();
      else updateToolbarSource();
    } else {
      updateToolbarSource();
    }
  }

  function renderFailTable() {
    // 汇总当前失败项；若在下载初期且部分失败未全部触发，也展示已知失败模板中的前几条未成功项供管理
    const tb = $('#fail-tbody');
    tb.innerHTML = '';
    const failed = session.imgSlots.filter(s => s.status === 'failed' && !s.removed);
    $('#fail-count-badge').textContent = failed.length + ' 项未成功';
    $('#btn-retry-failures').disabled = failed.length === 0;
    $('#btn-remove-failures').disabled = failed.length === 0;
    $('#remove-confirm-inline').hidden = true;

    failed.forEach(it => {
      const tr = document.createElement('tr');
      const c1 = document.createElement('td'); c1.textContent = '#' + it.id;
      const c2 = document.createElement('td');
      const u = document.createElement('button');
      u.type = 'button'; u.className = 'fail-url-btn'; u.textContent = it.url; u.title = it.url + '（点击复制）';
      u.addEventListener('click', function () {
        if (navigator.clipboard) navigator.clipboard.writeText(it.url).catch(() => {});
        showToast('已复制图片地址（原型演示）：' + it.url.slice(0, 36) + '…');
      });
      c2.appendChild(u);
      const c3 = document.createElement('td'); c3.textContent = it.failReason;
      const c4 = document.createElement('td'); c4.textContent = '保留在线链接';
      tr.append(c1, c2, c3, c4);
      tb.appendChild(tr);
    });
    if (failed.length === 0) {
      const tr = document.createElement('tr');
      const td = document.createElement('td'); td.colSpan = 4; td.style.textAlign = 'center'; td.className = 'muted';
      td.textContent = '全部图片均已就绪或已处理，无失败项';
      tr.appendChild(td); tb.appendChild(tr);
    }
  }

  function openDownloadingModal() {
    $('#dl-done-num').textContent = session.dlDone;
    $('#dl-left-num').textContent = Math.max(0, session.dlTotal - session.dlDone);
    $('#dl-progress-badge').textContent = session.dlDone + ' / ' + session.dlTotal;
    $('#dl-progress-fill').style.width = Math.round(session.dlDone * 100 / session.dlTotal) + '%';
    openModal('modal-downloading');
  }

  // ---------------- 导出 ----------------
  function openExportDialog(kind) {
    if (!state.contentLoaded) { showToast('请先输入 URL、导入文件、粘贴 HTML 或点击示例载入网页'); return; }
    if (state.imageMode === 'local' && session.dlActive) {
      session.pendingExportKind = kind;
      openDownloadingModal();
      return;
    }
    showExportModalNow(kind);
  }

  function showExportModalNow(kind) {
    const isHtml = kind === 'html';
    const isFolder = kind === 'folder';
    $('#export-html-options').hidden = !isHtml;
    $('#export-format-badge').textContent = isHtml ? '单文件 HTML .html' : (isFolder ? '目录直写（文件夹）' : (state.imageMode === 'local' ? '离线包 .zip' : 'Markdown .md'));
    const fnInput = $('#export-filename');
    fnInput.value = session.lastExportName || session.sourceTitle || 'web2md-export';
    fnInput.disabled = isFolder;
    $('#export-meta-text').textContent = isHtml ? 'Frontmatter 自动剥离，仅将正文渲染为 HTML' : (state.metadataStyle === 'frontmatter' ? 'Frontmatter' : state.metadataStyle === 'quote' ? '引用块' : '不加');
    openModal('modal-export');
  }

  // ---------------- 点选模式与原子提交 ----------------
  function clearLock() {
    state.includeSelector = '';
    state.includeTargetUid = null;
    session.includeTargetKind = 'article';
  }

  function enterPointSelect() {
    if (state.pointSelectActive) return;
    if (!state.contentLoaded) loadSample('denoise-demo', true);
    session.savedOnlyInScope = state.onlyInScope;
    state.pointSelectActive = true;
    state.pointSubMode = 'include';
    if (state.leftView !== 'preview') state.leftView = 'preview';
    state.markRemoved = true;
    session.grainHistory = [];
    session.currentCandidate = null;
    session.pickerCleanups = [];
    // 点选会话期真实注册的事件监听统一纳入 cleanups，退出时逐一 removeEventListener
    const onHostLeave = function () {
      if (!state.pointSelectActive || session.pendingPointDraft) return;
      session.currentCandidate = null;
      updateHoverBox(null);
    };
    const hostEl = $('#left-preview-host');
    hostEl.addEventListener('mouseleave', onHostLeave);
    session.pickerCleanups.push(function () { hostEl.removeEventListener('mouseleave', onHostLeave); });
    refreshWorkspace();
    showToast('已进入点选：默认「点选正文」，移动鼠标选块，Esc 退出');
  }

  function exitPointSelect() {
    const wasActive = state.pointSelectActive;
    if (session.pickerCleanups && session.pickerCleanups.length) {
      session.pickerCleanups.forEach(fn => { try { fn(); } catch (e) {} });
    }
    session.pickerCleanups = [];
    state.pointSelectActive = false;
    session.currentCandidate = null;
    session.grainHistory = [];
    session.pendingPointDraft = null;
    session.pendingPointKind = null;
    if (session.pendingAction && session.pendingAction.kind === 'point') cancelDirtyModal();
    syncPointDraftBanner();
    $('#pick-hover-box').style.display = 'none';
    $('#pick-hover-tag').style.display = 'none';
    if (wasActive) {
      state.onlyInScope = session.savedOnlyInScope;
      refreshWorkspace();
      showToast('已退出点选，恢复原视图设置');
    }
  }

  function initPickerEvents() {
    const catcher = $('#pick-catcher');
    // 鼠标移动：命中沙箱内元素并同步更新 currentCandidate（杜绝粒度劫持）
    catcher.addEventListener('mousemove', function (ev) {
      if (!state.pointSelectActive || !isReadablePreview()) return;
      catcher.style.pointerEvents = 'none';
      const f = $('#left-preview-iframe');
      const fr = f.getBoundingClientRect();
      const hit = f.contentDocument.elementFromPoint(ev.clientX - fr.left, ev.clientY - fr.top);
      catcher.style.pointerEvents = '';
      const blk = resolveBlock(hit);
      if (blk && blk !== session.currentCandidate) {
        session.currentCandidate = blk;
        session.grainHistory = [];
        updateHoverBox(blk);
      }
    });
    catcher.addEventListener('click', function (ev) {
      ev.preventDefault(); ev.stopPropagation();
      if (!state.pointSelectActive) return;
      const target = session.currentCandidate || (isReadablePreview() ? $('#left-preview-iframe').contentDocument.querySelector('#sim-article') : null);
      if (!target) return;
      const sel = selectorForElement(target);
      if (state.pointSubMode === 'include') {
        const kind = inferTargetKind(target);
        const uid = String(target.getAttribute('data-uid') || '1001');
        requestPointCommit(
          { includeSelector: sel, includeTargetUid: uid, includeTargetKind: kind, pickedExcludeStack: state.pickedExcludeStack.slice() },
          { reason: '点选正文锁定会按新范围重转并覆盖手改内容。', successMsg: '已锁定选取正文：' + sel, previewEl: target }
        );
      } else {
        if (state.pickedExcludeStack.includes(sel)) {
          showToast('该选择器已在排除列表中（自动去重）');
          return;
        }
        requestPointCommit(
          { includeSelector: state.includeSelector, includeTargetUid: state.includeTargetUid, includeTargetKind: session.includeTargetKind, pickedExcludeStack: state.pickedExcludeStack.concat([sel]) },
          { reason: '点选排除会重转 Markdown 并覆盖当前手改内容。', successMsg: '已加入点选排除：' + sel, previewEl: target }
        );
      }
    });
  }

  // ---------------- 抽屉参数实时重算（dirty 保护 + preset=custom + 已实时应用提示） ----------------
  function syncSettingControlsFromState() {
    $$('#drawer-form [data-setting]').forEach(el => {
      const k = el.getAttribute('data-setting');
      if (k === 'customCssSelectors') { el.value = state.customCssSelectors.join('\n'); return; }
      if (k === 'preset') { el.value = state.preset; return; }
      if (el.type === 'checkbox') el.checked = !!state[k];
      else el.value = state[k];
    });
    $('#sel-link-ref').disabled = state.linkStyle !== 'referenced';
    $('#custom-param-dot').style.display = (state.preset !== 'default-gfm' || !isDefaultParamsUnchanged()) ? 'inline-block' : 'none';
  }

  function isDefaultParamsUnchanged() {
    return Object.keys(DEFAULT_SETTINGS).every(k => {
      if (['includeSelector', 'includeTargetUid', 'pickedExcludeStack', 'customCssSelectors', 'imageMode', 'contentMode', 'metadataStyle', 'preset'].includes(k)) return true;
      const a = state[k], b = DEFAULT_SETTINGS[k];
      return a === b;
    });
  }

  function applySettingChange(key, rawVal, rollbackUi) {
    const prevSnapshot = captureParamSnapshot();
    const doApply = function () {
      if (key === 'preset') {
        if (rawVal === 'default-gfm') Object.keys(DEFAULT_SETTINGS).forEach(k => { if (!['includeSelector', 'includeTargetUid', 'pickedExcludeStack', 'customCssSelectors', 'imageMode', 'contentMode', 'metadataStyle'].includes(k)) state[k] = DEFAULT_SETTINGS[k]; });
        else if (rawVal === 'concise') {
          state.preset = 'concise';
          state.headingStyle = 'atx'; state.bulletListMarker = '-'; state.codeBlockStyle = 'fenced';
          state.emDelimiter = '*'; state.strongDelimiter = '**'; state.hr = '---'; state.linkStyle = 'inlined';
        }
        state.preset = rawVal;
      } else {
        if (key === 'customCssSelectors') {
          const lines = String(rawVal).split('\n').map(s => s.trim()).filter(Boolean);
          const invalid = lines.filter(s => !isPlausibleCssSelector(s));
          const ta = $('#custom-css-input');
          if (invalid.length) {
            ta.classList.add('is-invalid');
            $('#custom-css-hint').innerHTML = '<span style="color:var(--text-error);">存在非法选择器已跳过（标红项）：' + escapeHtml(invalid.join('、')) + '。请修正选择器语法。</span>';
          } else {
            ta.classList.remove('is-invalid');
            $('#custom-css-hint').innerHTML = '提示：手输规则为浅灰「手动 CSS 忽略」标记；换文档自动清空；点选「全部重置」不会清除手输规则。';
          }
          state.customCssSelectors = lines.filter(s => isPlausibleCssSelector(s));
          if (state.isDirty) {} // 不会走到这里，dirty 已被外层拦截
        } else {
          state[key] = rawVal;
        }
        // 用户修改任一具体参数时标记 preset = custom
        state.preset = 'custom';
      }
      syncSettingControlsFromState();

      if (state.contentLoaded) {
        applyCleanConversion();
      } else {
        showToast('参数已更新，载入网页或示例后按新参数转换');
      }
      showDrawerApplied('已实时应用 · 本地重算 ' + session.lastApplyMs + ' ms（未重新抓取网页）');
      updateToolbarSource();
      updateFunnel();
      session.lastSettingsBackup = prevSnapshot;
    };

    const undoGuardRollback = function () {
      restoreParamSnapshot(prevSnapshot);
      if (rollbackUi) rollbackUi(prevSnapshot);
      syncSettingControlsFromState();
    };
    runWithDirtyGuard(doApply, undoGuardRollback, '修改转换参数会在本地重算并覆盖右栏手动修改。取消则保持手改与参数原值不变。');
  }

  function isPlausibleCssSelector(s) {
    if (!s || /[<>]/.test(s)) return false;
    const open = (s.match(/\{/g) || []).length, close = (s.match(/\}/g) || []).length;
    if (open !== close) return false;
    try {
      if (isReadablePreview()) $('#left-preview-iframe').contentDocument.querySelector(s);
      return true;
    } catch (e) {
      // 无沙箱文档时用简单语法校验：不能含未闭合括号、以 { 开头等
      return !/[{};]/.test(s) && !/\s{2,}/.test(s) && /^[#.:\w\-\[\]="'^~*>\s]+$/.test(s);
    }
  }

  function captureParamSnapshot() {
    const snap = {};
    Object.keys(DEFAULT_SETTINGS).forEach(k => { snap[k] = Array.isArray(state[k]) ? state[k].slice() : state[k]; });
    return snap;
  }

  function restoreParamSnapshot(snap) {
    Object.keys(snap).forEach(k => { state[k] = Array.isArray(snap[k]) ? snap[k].slice() : snap[k]; });
  }

  function showDrawerApplied(text) {
    const bar = $('#drawer-apply-bar');
    bar.classList.add('applied');
    bar.innerHTML = '<svg class="icon icon-sm"><use href="#i-check-circle"/></svg><span id="drawer-apply-text">' + escapeHtml(text) + '</span>';
  }

  function openDrawer() {
    if (state.drawerOpen) return;
    const ae = document.activeElement;
    session.drawerLastFocus = (ae && ae !== document.body && ae !== document.documentElement) ? ae : $('#btn-open-drawer');
    state.drawerOpen = true;
    syncSettingControlsFromState();
    $('#advanced-drawer').classList.add('is-open');
    $('#advanced-drawer').setAttribute('aria-hidden', 'false');
    $('#drawer-backdrop').classList.add('is-open');
    $('#btn-close-drawer').focus();
  }

  function closeDrawer() {
    if (!state.drawerOpen) return;
    state.drawerOpen = false;
    $('#advanced-drawer').classList.remove('is-open');
    $('#advanced-drawer').setAttribute('aria-hidden', 'true');
    $('#drawer-backdrop').classList.remove('is-open');
    if (session.drawerLastFocus && typeof session.drawerLastFocus.focus === 'function') session.drawerLastFocus.focus();
  }

  // ---------------- 事件绑定与初始化 ----------------
  function bindEvents() {
    // 三输入 Tab
    $$('button[data-input-tab]').forEach(b => b.addEventListener('click', () => switchInputTab(b.getAttribute('data-input-tab'))));

    // URL
    $('#btn-parse-url').addEventListener('click', submitUrl);
    $('#url-input').addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); submitUrl(); } });
    $('#btn-toggle-private').addEventListener('click', () => {
      const box = $('#private-box');
      box.hidden = !box.hidden;
      $('#btn-toggle-private').setAttribute('aria-expanded', String(!box.hidden));
      $('#btn-toggle-private').textContent = (box.hidden ? '▸' : '▾') + ' 网络与安全选项（内网抓取默认关闭）';
    });
    $('#btn-fill-private-test').addEventListener('click', () => {
      $('#url-input').value = 'http://127.0.0.1:8080/internal';
      $('#url-input').focus();
    });

    // 文件导入：点击触发真实 file input，键盘 Enter/Space 触发
    $('#drop-zone').addEventListener('click', () => $('#file-input').click());
    $('#drop-zone').addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); $('#file-input').click(); } });
    $('#file-input').addEventListener('change', function () { handleFiles(this.files); this.value = ''; });
    $('#btn-replace-file').addEventListener('click', e => { e.stopPropagation(); $('#file-input').click(); });
    $('#btn-remove-file').addEventListener('click', e => {
      e.stopPropagation();
      $('#file-card').hidden = true;
      clearCurrentDocument();
      showToast('已移除文件并返回示例引导');
    });
    $('#btn-demo-file').addEventListener('click', () => {
      const demoBlob = new Blob([SIM_BODY], { type: 'multipart/related' });
      handleFiles([new File([demoBlob], 'browser-saved-demo.mhtml', { type: 'multipart/related' })]);
    });
    $('#btn-toggle-save-guide').addEventListener('click', () => {
      const b = $('#save-guide-box'); b.hidden = !b.hidden;
      $('#btn-toggle-save-guide').textContent = '浏览器另存指引 ' + (b.hidden ? '▾' : '▴');
    });

    // 全页拖拽（真实进入窗口显示全页遮罩「松开以解析网页文件」）
    let dragDepth = 0;
    window.addEventListener('dragenter', e => {
      if (e.dataTransfer && Array.from(e.dataTransfer.types || []).includes('Files')) {
        dragDepth++;
        $('#page-drop-overlay').hidden = false;
        e.preventDefault();
      }
    });
    window.addEventListener('dragover', e => {
      if (e.dataTransfer && Array.from(e.dataTransfer.types || []).includes('Files')) {
        e.preventDefault();
        e.dataTransfer.dropEffect = 'copy';
      }
    });
    window.addEventListener('dragleave', e => {
      if ($('#page-drop-overlay').hidden) return;
      dragDepth = Math.max(0, dragDepth - 1);
      if (dragDepth === 0) $('#page-drop-overlay').hidden = true;
    });
    window.addEventListener('drop', e => {
      e.preventDefault();
      dragDepth = 0;
      $('#page-drop-overlay').hidden = true;
      if (e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files.length) {
        switchInputTab('file');
        handleFiles(e.dataTransfer.files);
      }
    });

    // 粘贴 HTML（含无 HTML 标签纯文本确认分支）
    $('#btn-parse-paste').addEventListener('click', submitPasteInput);
    $('#btn-plain-text-confirm').addEventListener('click', () => {
      const pending = session.pendingPlainText;
      $('#modal-plain-text').hidden = true;
      session.pendingPlainText = null;
      if (!pending) return;
      const paras = pending.txt.replace(/\r\n?/g, '\n').split(/\n+/).map(s => s.trim()).filter(Boolean).join('\n\n');
      loadDocument({
        title: pending.base ? ('粘贴纯文本（' + pending.base.slice(0, 30) + '）') : '粘贴纯文本片段',
        url: pending.base,
        customBody: paras || pending.txt,
      });
      pushQualityWarning('PLAIN_TEXT_PASTE', null, { lineCount: paras ? paras.split('\n\n').length : 1, sourceType: 'paste' });
    });
    $('#btn-clear-paste').addEventListener('click', () => { $('#paste-input').value = ''; $('#paste-input').focus(); showToast('已清空粘贴输入框'); });

    // 工具条三档模式（P0-10：点击三档任一自动模式按钮同时清空 includeSelector 与 includeTargetUid）
    const modeHints = {
      smart: '智能提取主体去广告', 'denoised-full': '保留多栏去导航广告', 'raw-full': '保留全结构清隐藏层',
    };
    $$('button[data-content-mode]').forEach(b => b.addEventListener('click', () => {
      const next = b.getAttribute('data-content-mode');
      if (next === state.contentMode && !state.includeSelector) return;
      runWithDirtyGuard(function () {
        state.contentMode = next;
        clearLock();
        $$('button[data-content-mode]').forEach(x => x.setAttribute('aria-checked', String(x.getAttribute('data-content-mode') === next)));
        $('#content-mode-desc').textContent = modeHints[next];
        if (state.contentLoaded) applyCleanConversion();
        else refreshWorkspace();
        showToast('已切换为「' + ({ smart: '智能正文', 'denoised-full': '全文去噪', 'raw-full': '原始全文' }[next]) + '」（已清空正文锁定）');
      }, function () {
        $$('button[data-content-mode]').forEach(x => x.setAttribute('aria-checked', String(x.getAttribute('data-content-mode') === state.contentMode)));
        $('#content-mode-desc').textContent = modeHints[state.contentMode];
        refreshWorkspace();
      }, '切换内容模式会清空当前正文锁定并在本地重转，可能覆盖右栏手改内容。取消则保持原模式、锁定与手改不变。');
    }));

    // 图片模式
    $$('button[data-image-mode]').forEach(b => b.addEventListener('click', () => switchImageMode(b.getAttribute('data-image-mode'))));
    $('#btn-dl-cancel-inline').addEventListener('click', cancelLocalDownload);
    $('#btn-open-failures-inline').addEventListener('click', () => { renderFailTable(); openModal('modal-failures'); });
    $('#btn-image-help').addEventListener('click', e => {
      showPopover('图片处理模式说明',
        '<p><b>在线链接（默认）</b>：Markdown 保持原图在线 URL，不下载图片、不发外部请求；导出 .md 或单 HTML。</p><p><b>本地下载</b>：后端下载图片并做魔数与 SVG 安全校验，已就绪项实时写为 images/ 本地路径（渲染预览同步显示本地图），未就绪或失败项保留在线链接；支持随时取消。</p>', e.currentTarget);
    });

    // 出处样式（精准替换文首，不动手改，isDirty 不变）
    $('#metadata-select').addEventListener('change', function () {
      state.metadataStyle = this.value;
      if (state.contentLoaded) replaceMetadataOnly();
      showToast('已精准替换文首出处块（正文手改与「已手动修改」状态保持不变）');
    });

    // 高级抽屉
    $('#btn-open-drawer').addEventListener('click', openDrawer);
    $('#btn-close-drawer').addEventListener('click', closeDrawer);
    $('#btn-finish-drawer').addEventListener('click', closeDrawer);
    $('#drawer-backdrop').addEventListener('click', closeDrawer);

    $('#btn-reset-preset').addEventListener('click', () => {
      runWithDirtyGuard(function () {
        Object.keys(DEFAULT_SETTINGS).forEach(k => {
          if (!['imageMode', 'contentMode', 'metadataStyle', 'includeSelector', 'includeTargetUid', 'pickedExcludeStack', 'customCssSelectors'].includes(k)) {
            state[k] = Array.isArray(DEFAULT_SETTINGS[k]) ? DEFAULT_SETTINGS[k].slice() : DEFAULT_SETTINGS[k];
          }
        });
        if (state.contentLoaded) applyCleanConversion();
        syncSettingControlsFromState();
        showDrawerApplied('已恢复默认安全预设并实时重算');
        showToast('已恢复默认安全预设');
      }, null, '恢复默认安全预设会重转并覆盖右栏手改内容。');
    });

    // 抽屉统一参数事件委托
    $('#drawer-form').addEventListener('change', function (e) {
      const el = e.target.closest('[data-setting]');
      if (!el) return;
      const key = el.getAttribute('data-setting');
      if (key === 'customCssSelectors') return; // 由 input 防抖处理
      const val = el.type === 'checkbox' ? el.checked : el.value;
      applySettingChange(key, val, function (prevSnap) { syncSettingControlsFromState(); });
    }, true); // 捕获阶段监听：兼容冒泡与非冒泡派发
    let cssDebounce = null;
    $('#custom-css-input').addEventListener('input', function () {
      const val = this.value;
      clearTimeout(cssDebounce);
      cssDebounce = setTimeout(() => applySettingChange('customCssSelectors', val, () => {}), 260);
    });

    // 左右栏视图切换
    $$('button[data-left-view]').forEach(b => b.addEventListener('click', () => {
      state.leftView = b.getAttribute('data-left-view');
      syncRightPanelUi();
      syncLeftPanelUi();
      refreshPreview();
      if (state.leftView === 'source') renderHtmlSourceView();
    }));
    $$('button[data-right-view]').forEach(b => b.addEventListener('click', () => {
      state.rightView = b.getAttribute('data-right-view');
      syncRightPanelUi();
      if (state.rightView === 'markdown') updateLineGutter();
    }));

    // 左栏开关
    $('#chk-only-inscope').addEventListener('change', function () {
      state.onlyInScope = this.checked;
      refreshPreview();
      if (state.leftView === 'source') renderHtmlSourceView();
    });
    $('#chk-mark-removed').addEventListener('change', function () {
      state.markRemoved = this.checked;
      refreshPreview();
    });
    $('#chk-sync-scroll').addEventListener('change', function () {
      state.syncScroll = this.checked;
      if (state.syncScroll && $('#left-preview-iframe').getAttribute('sandbox') !== 'allow-same-origin') {
        showToast('已开启同步滚动（左栏最严沙箱隔离下，切到完整原网页对照即可实时比例联动）');
      } else {
        showToast(state.syncScroll ? '已开启同步滚动：左右滚动将按比例联动' : '已关闭同步滚动');
      }
    });

    // 手改编辑与重置
    $('#md-editor').addEventListener('input', () => {
      if (!state.isDirty) { state.isDirty = true; $('#dirty-badge').hidden = false; $('#btn-reset-markdown').hidden = false; }
      updateLineGutter();
      updateToolbarSource();
      updateFunnel();
      if (state.rightView === 'render') buildRightPreview();
    });
    $('#md-editor').addEventListener('scroll', function () {
      $('#md-gutter').scrollTop = this.scrollTop;
      if (state.syncScroll && !session.syncLock) syncScrollFromRight();
    });
    $('#btn-reset-markdown').addEventListener('click', () => {
      applyCleanConversion();
      showToast('已重置为当前参数对应的干净转换结果');
    });

    // 查找 HTML 源码
    $('#html-find-input').addEventListener('input', renderHtmlSourceView);

    // 点选
    $('#btn-toggle-pick').addEventListener('click', () => { if (state.pointSelectActive) exitPointSelect(); else enterPointSelect(); });
    $$('button[data-point-mode]').forEach(b => b.addEventListener('click', () => {
      state.pointSubMode = b.getAttribute('data-point-mode');
      syncLeftPanelUi();
    }));
    $('#btn-pick-up').addEventListener('click', () => {
      if (!isReadablePreview()) return;
      const doc = $('#left-preview-iframe').contentDocument;
      const cur = session.currentCandidate || doc.getElementById('sim-article');
      const p = cur.parentElement;
      if (!p || p.tagName.toLowerCase() === 'html') {
        session.grainHistory.push(cur);
        session.currentCandidate = doc.body;
        showToast('已达最大选择粒度上限 body');
      } else {
        session.grainHistory.push(cur);
        session.currentCandidate = p.tagName.toLowerCase() === 'body' ? doc.body : p;
        if (p.tagName.toLowerCase() === 'body') showToast('已达最大选择粒度上限 body');
      }
      updateHoverBox(session.currentCandidate);
      // 同步高亮所在位置角标文本预览
    });
    $('#btn-pick-down').addEventListener('click', () => {
      if (!session.grainHistory.length) { showToast('已在当前最小粒度'); return; }
      session.currentCandidate = session.grainHistory.pop();
      updateHoverBox(session.currentCandidate);
    });
    $('#btn-pick-undo').addEventListener('click', () => {
      if (!state.pickedExcludeStack.length) return;
      const nextStack = state.pickedExcludeStack.slice(0, -1);
      requestPointCommit(
        { includeSelector: state.includeSelector, includeTargetUid: state.includeTargetUid, includeTargetKind: session.includeTargetKind, pickedExcludeStack: nextStack },
        { reason: '撤销上次点选排除并重转将覆盖当前手改内容。', successMsg: '已撤销上次点选排除并恢复对应区块' }
      );
    });
    $('#btn-pick-reset').addEventListener('click', () => {
      const keepCss = state.customCssSelectors.length > 0;
      requestPointCommit(
        { includeSelector: '', includeTargetUid: null, includeTargetKind: 'article', pickedExcludeStack: [] },
        {
          reason: '全部重置点选并恢复自动正文会覆盖当前手改内容（手输 CSS 不受影响）。',
          successMsg: keepCss ? '已清空锁定与点选排除（保留手输 CSS 规则）' : '已重置全部点选与锁定规则',
        }
      );
    });
    $('#btn-pick-done').addEventListener('click', exitPointSelect);

    // 点选捕获层绑定（一次性）
    initPickerEvents();

    // 键盘快捷键（Esc / ↑ / ↓）
    document.addEventListener('keydown', e => {
      if (e.key === 'Escape') {
        const anyModal = $$('.modal-backdrop').some(m => !m.hidden);
        if (anyModal) { e.preventDefault(); closeModals(true); return; }
        if (!$('#popover-box').hidden) { e.preventDefault(); $('#popover-box').hidden = true; return; }
        if (state.drawerOpen) { e.preventDefault(); closeDrawer(); return; }
        if (state.pointSelectActive) { e.preventDefault(); exitPointSelect(); }
      } else if (state.pointSelectActive && (e.key === 'ArrowUp' || e.key === 'ArrowDown')) {
        const tag = document.activeElement ? document.activeElement.tagName : '';
        if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
        e.preventDefault();
        document.getElementById(e.key === 'ArrowUp' ? 'btn-pick-up' : 'btn-pick-down').click();
      }
    });

    // 拖拽分隔条与等宽复位
    const divider = $('#split-divider');
    let dragging = false;
    divider.addEventListener('pointerdown', e => { dragging = true; try { divider.setPointerCapture(e.pointerId); } catch (err) {} e.preventDefault(); });
    divider.addEventListener('pointermove', e => {
      if (!dragging) return;
      const wrap = $('#split-container').getBoundingClientRect();
      const pct = Math.min(0.8, Math.max(0.2, (e.clientX - wrap.left) / wrap.width));
      $('#pane-left').style.width = 'calc(' + (pct * 100).toFixed(2) + '% - 5px)';
      $('#pane-right').style.width = 'calc(' + ((1 - pct) * 100).toFixed(2) + '% - 5px)';
      positionOverlays();
      updateHoverBox(session.currentCandidate);
    });
    divider.addEventListener('pointerup', e => { dragging = false; try { divider.releasePointerCapture(e.pointerId); } catch (err) {} });
    const equalSplit = () => {
      $('#pane-left').style.width = 'calc(50% - 5px)';
      $('#pane-right').style.width = 'calc(50% - 5px)';
      positionOverlays();
      showToast('已恢复 50:50 等宽');
    };
    divider.addEventListener('dblclick', equalSplit);
    divider.addEventListener('keydown', e => { if (e.key === 'Enter') equalSplit(); });
    $('#btn-split-equal').addEventListener('click', equalSplit);
    window.addEventListener('resize', () => { positionOverlays(); updateHoverBox(session.currentCandidate); });

    // 示例与清空
    $$('.showcase-card').forEach(c => c.addEventListener('click', () => loadSample(c.getAttribute('data-sample'))));
    $('#btn-open-samples').addEventListener('click', () => {
      if (!state.contentLoaded) { $('#sample-grid').scrollIntoView({ block: 'nearest' }); showToast('点击任意示例卡片即可一键载入并转换'); }
      else clearCurrentDocument();
    });
    $('#btn-clear-doc').addEventListener('click', clearCurrentDocument);

    function clearCurrentDocument() {
      stopUrlLoading();
      clearInterval(session.dlTimer); session.dlTimer = null; session.dlActive = false;
      state.contentLoaded = false; state.isDirty = false;
      state.pointSelectActive = false;
      clearLock();
      session.pendingPointDraft = null; session.pendingPointKind = null;
      session.manualBackupText = null; session.resourceExpired = false; session.customBodyMarkdown = null;
      $('#resource-expired-bar').hidden = true;
      syncPointDraftBanner();
      state.pickedExcludeStack = []; state.customCssSelectors = [];
      $('#custom-css-input').value = '';
      $('#file-card').hidden = true;
      $('#md-editor').value = '';
      updateLineGutter();
      $('#dirty-badge').hidden = true; $('#btn-reset-markdown').hidden = true;
      $('#chips-bar').hidden = true;
      refreshWorkspace();
      showToast('已清空当前文档，返回示例画廊');
    }

    // 健康徽标与帮助
    $('#health-badge').addEventListener('click', toggleBackendSim);
    $('#btn-reconnect-backend').addEventListener('click', function () { setBackendOnlineTrue(); pushNotice('success', '后端已重新连接', '全部输入通道已恢复。', null, 'reconnected'); });
    $('#btn-help').addEventListener('click', () => openModal('modal-help'));

    // 弹窗通用关闭
    $$('[data-close-modal]').forEach(b => b.addEventListener('click', () => {
      const id = b.getAttribute('data-close-modal');
      if (id === 'modal-dirty') { cancelDirtyModal(); return; }
      document.getElementById(id).hidden = true;
      if (id === 'modal-plain-text') session.pendingPlainText = null;
    }));
    $('#btn-dirty-confirm').addEventListener('click', () => {
      session.manualBackupText = $('#md-editor').value;
      const act = session.pendingAction;
      session.pendingAction = null;
      state.isDirty = false;
      $('#dirty-badge').hidden = true;
      $('#btn-reset-markdown').hidden = true;
      $('#modal-dirty').hidden = true;
      if (act && typeof act.run === 'function') act.run();
      syncPointDraftBanner();
      showToast('已重转，旧手改已保存为本次会话临时副本');
    });

    // 导出
    $('#btn-export-main').addEventListener('click', () => openExportDialog('main'));
    $('#btn-export-html').addEventListener('click', () => openExportDialog('html'));
    $('#btn-export-folder').addEventListener('click', () => {
      if (!state.contentLoaded) { showToast('请先载入网页内容后再保存到文件夹'); return; }
      showExportModalNow('folder');
    });
    $('#btn-export-confirm').addEventListener('click', () => {
      const raw = ($('#export-filename').value || 'web2md').replace(/[\\/:*?"<>|]/g, '_').trim() || 'web2md';
      session.lastExportName = raw;
      $('#modal-export').hidden = true;
      const isHtml = !$('#export-html-options').hidden;
      const ext = isHtml ? '.html' : (state.imageMode === 'local' ? '.zip' : '.md');
      pushNotice('success', '已模拟导出「' + raw + ext + '」（原型演示不写盘）',
        '导出内容为右栏当前生效 Markdown（' + (state.isDirty ? '含手动修改' : '干净转换结果') + '），编码 UTF-8 / LF。', null, 'export-done');
    });
    $('#btn-copy-md').addEventListener('click', () => {
      if (!state.contentLoaded) { showToast('请先载入网页内容后再复制'); return; }
      const txt = $('#md-editor').value;
      if (navigator.clipboard) {
        navigator.clipboard.writeText(txt).then(() => showToast('已复制当前 Markdown（' + txt.length + ' 字符）'), () => showToast('剪贴板权限受限，请在编辑器内 Ctrl+A / Ctrl+C'));
      } else showToast('浏览器不支持自动剪贴板，请手动复制');
    });

    // 下载中弹窗与失败明细
    $('#btn-dl-wait').addEventListener('click', () => {
      // 快速推进剩余模拟进度完成
      clearInterval(session.dlTimer);
      session.imgSlots.forEach(s => { if (s.status === 'pending') s.status = s.failReason ? 'failed' : 'ready'; });
      session.dlDone = session.dlTotal;
      session.dlActive = false;
      $('#modal-downloading').hidden = true;
      if (!state.isDirty) applyCleanConversion(); else updateToolbarSource();
      showToast('全部图片下载流程已结束，可正常导出');
    });
    $('#btn-dl-partial-export').addEventListener('click', () => {
      clearInterval(session.dlTimer); session.dlTimer = null; session.dlActive = false;
      $('#modal-downloading').hidden = true;
      applyCleanConversion();
      showExportModalNow(session.pendingExportKind || 'main');
      showToast('已按当前已完成部分整理导出内容（未完成项保留在线链接）');
    });
    $('#btn-retry-failures').addEventListener('click', () => {
      const failed = session.imgSlots.filter(s => s.status === 'failed' && !s.removed);
      let fixed = 0;
      failed.forEach((s, idx) => { if (idx === 0 || s.failReason.indexOf('403') !== -1) { if (s.failReason.indexOf('403') !== -1 || fixed === 0) { if (s.status !== 'ready') { s.status = 'ready'; s.failReason = ''; fixed++; } } } });
      renderFailTable();
      if (!state.isDirty) applyCleanConversion();
      updateToolbarSource();
      showToast('重试完成（模拟）：' + fixed + ' 项重下成功，其余保持在线链接');
    });
    $('#btn-remove-failures').addEventListener('click', () => {
      $('#remove-confirm-inline').hidden = false;
    });
    $('#btn-remove-confirm-no').addEventListener('click', () => { $('#remove-confirm-inline').hidden = true; });
    $('#btn-remove-confirm-yes').addEventListener('click', () => {
      let n = 0;
      session.imgSlots.forEach(s => { if (s.status === 'failed' && !s.removed) { s.removed = true; n++; } });
      $('#remove-confirm-inline').hidden = true;
      renderFailTable();
      if (!state.isDirty) applyCleanConversion();
      updateToolbarSource();
      showToast('已移除 ' + n + ' 张失败图片的引用语法（其他正文保持不变）');
    });

    // 漏斗说明 Popover
    $('#diff-scope-btn').addEventListener('click', e => {
      showPopover('范围 / 去噪裁减归因（原始输入 → 转换源）',
        '<p>原始网页中的噪音在进入 Turndown 前被裁减（<b>不是转换器丢字</b>）：侧栏推广（feature）、高链接密度导航（link-density）、外围结构（structure）、悬浮挂件（float）、范围外模块（scope），以及响应式隐藏重复副本（hidden，任何模式均按防重复底线去除，不占盒模型故不画浮动框）。</p><div style="display:flex;gap:8px;margin-top:8px;flex-wrap:wrap;"><button class="btn btn-sm btn-secondary" id="pop-view-full" type="button">查看完整原网页对照</button><button class="btn btn-sm btn-secondary" id="pop-to-fullmode" type="button">切全文去噪对比</button></div>', e.currentTarget);
      setTimeout(() => {
        const a = $('#pop-view-full'); if (a) a.addEventListener('click', () => { $('#popover-box').hidden = true; state.onlyInScope = false; state.markRemoved = true; refreshPreview(); });
        const b = $('#pop-to-fullmode'); if (b) b.addEventListener('click', () => { $('#popover-box').hidden = true; document.querySelector('[data-content-mode="denoised-full"]').click(); });
      }, 0);
    });
    $('#diff-md-btn').addEventListener('click', e => {
      showPopover('转换差异归因（转换源 → Markdown）',
        '<p>转换源送入 Turndown 后，字数差异来自：HTML 标签剥离、空链接清理（removeEmptyLinks）、图片语法开关（keepImages）以及你在右栏的<b>手动编辑</b>（当前状态：' + (state.isDirty ? '<b>已手动修改</b>' : '未手改') + '）。</p><p class="muted">提示：在抽屉关闭「保留正文图片」可直接观察 Markdown 图片数与字数同步下降。</p>', e.currentTarget);
    });
    $('#btn-funnel-info').addEventListener('click', e => {
      $('#diff-scope-btn').dispatchEvent(new MouseEvent('click', { bubbles: true }));
    });

    // 图例点击说明（覆盖全部 9 个 category 含义速查）
    $$('.legend-item').forEach(b => b.addEventListener('click', e => {
      const kind = b.getAttribute('data-legend');
      if (kind === 'normal') {
        showPopover('图例：原色 = 已进入转换内容', '<p>未叠加任何覆盖色的网页区域，即实际送入转换并出现在右栏 Markdown 中的正文内容。</p><p class="muted">提示：开启「仅看转换范围」时，预览只渲染这部分同源内容。</p>', e.currentTarget);
      } else if (kind === 'manual') {
        showPopover('图例：红斜纹 = 点选排除（可点击恢复）', '<p>仅对应 <code>category="manual"</code>（点选排除栈 <code>pickedExcludeStack</code>）导致的排除。</p><p><b>操作：</b>点击红色角标「已排除（点击恢复）」或上方排除 chips 的 × 即可恢复区块并重转。</p>', e.currentTarget);
      } else {
        showPopover('图例：浅灰 = 自动去噪与手动 CSS 忽略（只读说明）',
          '<p>点击浅灰角标只弹出原因与找回建议，<b>不会直接改动 Markdown</b>。对应 7 个浅灰类别：</p><ul style="margin:6px 0;padding-left:18px;font-size:12.5px;line-height:1.7;"><li><code>manual-css</code>：手输 CSS 忽略（提示到高级设置编辑）</li><li><code>outside-lock</code>：锁定容器之外（「未在选取范围内」）</li><li><code>scope</code>：范围/未激活选项卡裁剪</li><li><code>hidden</code>：隐藏重复副本去重</li><li><code>float</code>：悬浮窗与挂件</li><li><code>feature</code>：分词特征广告去噪</li><li><code>link-density</code>：高链接密度去噪</li><li><code>structure</code>：nav/footer/aside 外围结构</li></ul><div style="margin-top:8px;"><button class="btn btn-sm btn-secondary" id="pop-see-marks" type="button">在预览中查看完整标记</button></div>', e.currentTarget);
        setTimeout(() => {
          const s = $('#pop-see-marks');
          if (s) s.addEventListener('click', () => {
            $('#popover-box').hidden = true;
            if (!state.contentLoaded) loadSample('denoise-demo', true);
            state.onlyInScope = false; state.markRemoved = true;
            refreshPreview();
          });
        }, 0);
      }
    }));

    $('#btn-close-popover').addEventListener('click', () => { $('#popover-box').hidden = true; });
    document.addEventListener('click', e => {
      const box = $('#popover-box');
      if (!box.hidden && !box.contains(e.target) && !e.target.closest('.legend-item') && !e.target.closest('.mark-badge') && !e.target.closest('.funnel-diff') && e.target.id !== 'btn-funnel-info' && e.target.id !== 'btn-image-help') {
        box.hidden = true;
      }
    });
  }

  // ---------------- 5B 12 类状态演示切换器（原型调试专用，5C 不交付） ----------------
  const STATES_12 = [
    { key: 'empty', label: '初始空态' },
    { key: 'loading', label: '解析/抓取中' },
    { key: 'success-warning', label: '成功且有警告' },
    { key: 'error', label: '业务错误' },
    { key: 'dirty-conflict', label: '手动修改后重转冲突' },
    { key: 'resource-expired', label: '临时资源过期' },
    { key: 'backend-offline', label: '后端离线' },
    { key: 'image-downloading', label: '图片本地下载中' },
    { key: 'image-partial-fail', label: '图片部分下载失败' },
    { key: 'smart-fallback', label: '智能正文回退全文去噪' },
    { key: 'point-selecting', label: '点选模式开启中' },
    { key: 'login-wall-truncated', label: '疑似登录墙/正文截断警告' },
  ];

  function syncStateLabUi() {
    const cur = STATES_12.find(s => s.key === session.activeStateDemo) || null;
    $('#state-lab-fab-text').textContent = cur ? ('5B · ' + cur.label) : '5B 状态预览';
    $('#btn-state-lab').classList.toggle('has-active', !!cur);
    $('#state-lab-current').textContent = cur ? (cur.key + '（' + cur.label + '）') : '未指定（干净演示态）';
    $$('#state-lab-panel [data-state-key]').forEach(b => {
      b.setAttribute('aria-pressed', String(b.getAttribute('data-state-key') === session.activeStateDemo));
    });
  }

  function resetDemoBaseline() {
    stopUrlLoading();
    stopDlTimer();
    session._noticeTimers.forEach(t => clearTimeout(t));
    session._noticeTimers.clear();
    $('#notice-stack').innerHTML = '';
    $$('.modal-backdrop').forEach(m => { m.hidden = true; });
    $('#popover-box').hidden = true;
    $('#proto-toast').hidden = true;
    $('#page-drop-overlay').hidden = true;
    if (session.pickerCleanups && session.pickerCleanups.length) {
      session.pickerCleanups.forEach(fn => { try { fn(); } catch (e) {} });
    }
    session.pickerCleanups = [];
    session.pendingAction = null;
    session.pendingPointDraft = null;
    session.pendingPointKind = null;
    session.pendingPlainText = null;
    session.manualBackupText = null;
    session.resourceExpired = false;
    session.customBodyMarkdown = null;
    session.savedOnlyInScope = true;
    session.currentCandidate = null;
    session.grainHistory = [];
    session.activeStateDemo = '';

    Object.keys(DEFAULT_SETTINGS).forEach(k => {
      state[k] = Array.isArray(DEFAULT_SETTINGS[k]) ? DEFAULT_SETTINGS[k].slice() : DEFAULT_SETTINGS[k];
    });
    state.inputTab = 'url';
    state.leftView = 'preview';
    state.rightView = 'markdown';
    state.onlyInScope = true;
    state.markRemoved = true;
    state.syncScroll = false;
    state.isDirty = false;
    state.contentLoaded = false;
    state.backendOnline = true;
    state.pointSelectActive = false;
    state.pointSubMode = 'include';
    state.isLoading = false;
    state.drawerOpen = false;

    setBackendOnlineTrue();
    $('#advanced-drawer').classList.remove('is-open');
    $('#advanced-drawer').setAttribute('aria-hidden', 'true');
    $('#drawer-backdrop').classList.remove('is-open');
    $('#custom-css-input').classList.remove('is-invalid');
    $('#url-allow-private').checked = false;
    $('#url-input').value = 'https://example.com/article';
    $('#paste-input').value = '';
    $('#paste-base-url').value = '';
    $('#file-card').hidden = true;
    $('#dirty-badge').hidden = true;
    $('#btn-reset-markdown').hidden = true;
    $('#resource-expired-bar').hidden = true;
    $('#pane-left').style.width = 'calc(50% - 5px)';
    $('#pane-right').style.width = 'calc(50% - 5px)';
    syncSettingControlsFromState();
    $('#metadata-select').value = 'frontmatter';
    switchInputTab('url');
    $$('button[data-content-mode]').forEach(x => x.setAttribute('aria-checked', String(x.getAttribute('data-content-mode') === 'smart')));
    $('#content-mode-desc').textContent = '智能提取主体去广告';
    $$('button[data-image-mode]').forEach(x => x.setAttribute('aria-checked', String(x.getAttribute('data-image-mode') === 'online')));
    resetImgSlots(0);
    session.dlActive = false;
    session.dlCancelledNotice = false;
    session.includeTargetKind = 'article';
    syncPointDraftBanner();
    refreshWorkspace();
  }

  function setImageModeButtonsUi(mode) {
    $$('button[data-image-mode]').forEach(b => b.setAttribute('aria-checked', String(b.getAttribute('data-image-mode') === mode)));
    updateToolbarSource();
  }

  function applyStateDemo(key) {
    if (!key || key === 'clean') {
      resetDemoBaseline();
      loadSample('denoise-demo', true);
      $('#notice-stack').innerHTML = '';
      updateWarningSummaryBar();
      session.activeStateDemo = '';
      syncStateLabUi();
      return true;
    }
    if (!STATES_12.some(s => s.key === key)) return false;

    resetDemoBaseline();

    if (key === 'empty') {
      // 已在 resetDemoBaseline 回到初始空态
    } else if (key === 'loading') {
      loadDocument({ title: '上次成功转换的技术文档（保留展示中）', url: 'https://blog.example.com/posts/previous-ok' });
      $('#url-input').value = 'https://example.com/slow-article-5b';
      refreshWorkspace();
      setUrlLoadingUi(true); // 演示态保持加载中，不自动完成；用户可点「取消抓取」真实恢复
    } else if (key === 'success-warning') {
      loadDocument({ sampleKey: 'denoise-demo' });
      pushFetchWarning('NON_UTF8_CONVERTED', '原网页声明编码为 GBK，已按 gb18030 解码并统一转换为 UTF-8。', { from: 'gbk', to: 'gb18030', charset: 'gb18030' });
      pushFetchWarning('META_CHARSET_MISMATCH', 'HTTP 头声明 charset 与 HTML meta 声明不一致，已按实际嗅探编码解码。', { httpCharset: 'utf-8', metaCharset: 'gbk' });
      // 再触发一次同 code 警告，演示按 code 去重合并而不是堆叠两条同码警告
      pushFetchWarning('NON_UTF8_CONVERTED', '原网页声明编码为 GBK，已按 gb18030 解码并统一转换为 UTF-8。', { from: 'gbk', to: 'gb18030', charset: 'gb18030', mergedCheck: true });
    } else if (key === 'error') {
      loadDocument({ sampleKey: 'denoise-demo' });
      pushErrorNotice('UPSTREAM_HTTP_ERROR', 502, '目标站点拒绝访问（HTTP 403，可能有反爬或防盗链）',
        { upstreamStatus: 403, url: 'https://example.com/member-report' }, null, '3f9a1c2e8b4d4f60a1b2c3d4e5f60718');
    } else if (key === 'dirty-conflict') {
      loadDocument({ sampleKey: 'denoise-demo' });
      const ed = $('#md-editor');
      ed.value += '\n\n> 手动批注：这段业务备注必须保留，不能静默丢失。';
      ed.dispatchEvent(new Event('input'));
      requestPointCommit(
        { includeSelector: '', includeTargetUid: null, includeTargetKind: 'article', pickedExcludeStack: ['.promo-card'] },
        { reason: '点选排除「.promo-card」会重转 Markdown 并覆盖你刚手动添加的批注。确认后先把当前手改文本备份到会话临时副本再重转；取消则保持手改与已生效选择器完全不变。' }
      );
    } else if (key === 'resource-expired') {
      loadDocument({ sampleKey: 'denoise-demo' });
      state.imageMode = 'local';
      setImageModeButtonsUi('local');
      resetImgSlots(10);
      session.imgSlots.forEach(s => { s.status = s.failReason ? 'failed' : 'ready'; });
      session.dlDone = session.dlTotal;
      session.dlActive = false;
      session.resourceExpired = true;
      $('#resource-expired-bar').hidden = false;
      applyCleanConversion();
      refreshWorkspace();
      pushNotice('warning', '临时资源已过期（超过 30 分钟存活时限）',
        '预览中的临时图片资源已失效（RESOURCE_EXPIRED / 404），已改用占位提示展示且不写入不存在的本地死链。可重新上传原 ZIP/MHTML 恢复预览；导出时会自动执行存活终检。', [
          { label: '重新导入原文件', primary: true, recoveryKey: 'reimport-source-file', onClick: function () { dispatchRecoveryAction('reimport-source-file'); } },
        ], 'http:RESOURCE_EXPIRED', true, {
          code: 'RESOURCE_EXPIRED', source: 'http', action: null,
          detailsText: 'resourceSetId=5bdemo0000000000000000000000aa · ttlSeconds=1800\n适用错误码：RESOURCE_EXPIRED（超 TTL）/ RESOURCE_NOT_FOUND（登记已清理或后端重启）\n导出保证：存活终检按 originalUrl 重下一次，仍失败在导出副本回退在线 URL（ZIP 本地死链 = 0）。',
        });
    } else if (key === 'backend-offline') {
      loadDocument({ sampleKey: 'denoise-demo' });
      state.backendOnline = false;
      $('#health-badge').classList.add('is-offline');
      $('#health-label').textContent = '后端离线';
      $('#offline-banner').hidden = false;
      pushNotice('error', '后端离线：URL 抓取与文件解析暂不可用',
        '健康探测每 5s 一次（页面隐藏时暂停）。「粘贴 HTML」与「内置示例」为纯前端转换仍可正常使用；点击「本地下载」会提示需后端在线。', [
          { label: '切换到粘贴 HTML', primary: true, actionKey: 'switch-to-paste', onClick: function () { switchInputTab('paste'); $('#paste-input').focus(); } },
          { label: '重新检测后端连接', actionKey: 'recheck-health', onClick: function () { setBackendOnlineTrue(); pushNotice('success', '后端已恢复连接', 'URL 抓取、文件解析与本地下载图片已恢复可用。', null, 'backend-recovered'); } },
        ], 'backend-offline-state', true);
    } else if (key === 'image-downloading') {
      loadDocument({ sampleKey: 'denoise-demo' });
      state.imageMode = 'local';
      setImageModeButtonsUi('local');
      startLocalDownloadSim(true, 1800); // 演示慢速推进，便于观察进度胶囊与取消
      pushNotice('info', '本地下载图片进行中', '已就绪图片实时写入 images/ 本地路径；未完成项保留在线链接。点工具条「取消」立即保留已完成部分。', null, 'img-dl-active-tip', false);
    } else if (key === 'image-partial-fail') {
      loadDocument({ sampleKey: 'denoise-demo' });
      state.imageMode = 'local';
      setImageModeButtonsUi('local');
      resetImgSlots(10);
      session.imgSlots.forEach((s, idx) => {
        if (idx === 2) { s.status = 'failed'; s.failReason = '403 防盗链拒绝（带 Referer 重试仍失败）'; }
        else if (idx === 7) { s.status = 'failed'; s.failReason = '单张图片超过 10 MB 上限（IMAGE_TOO_LARGE）'; }
        else if (idx === 9) { s.status = 'failed'; s.failReason = '连接超时 UPSTREAM_TIMEOUT（>15s）'; }
        else { s.status = 'ready'; s.failReason = ''; }
      });
      session.dlDone = session.dlTotal;
      session.dlActive = false;
      applyCleanConversion();
      updateToolbarSource();
      pushNotice('warning', '3 张图片下载未成功，已保留在线链接',
        '成功 7 项已写入 images/ 本地路径；失败 3 项在 Markdown 中保留原在线 URL，不会产生不存在的本地路径。', [
          { label: '查看失败明细', primary: true, actionKey: 'open-failures', onClick: function () { renderFailTable(); openModal('modal-failures'); } },
          { label: '重试失败项', actionKey: 'retry-failures', onClick: function () { $('#btn-retry-failures').click(); } },
        ], 'img-fail-summary', true, {
          detailsText: 'ImageBatchSummary: total=10, ready=7, failed=3, skipped=0\n失败明细：#3 UPSTREAM_HTTP_ERROR(403 防盗链)、#8 IMAGE_TOO_LARGE(>10MB)、#10 UPSTREAM_TIMEOUT(>15s)。',
        });
    } else if (key === 'smart-fallback') {
      loadDocument({ sampleKey: 'denoise-demo' });
      pushQualityWarning('SMART_FALLBACK', null, { fallbackMode: 'denoised-full', readabilityScore: 12 });
    } else if (key === 'point-selecting') {
      loadDocument({ sampleKey: 'denoise-demo' });
      state.onlyInScope = true;
      enterPointSelect();
      const seedHover = (n) => {
        if (!state.pointSelectActive) return;
        if (isReadablePreview() && $('#left-preview-iframe').contentDocument.querySelector('#sim-article > p')) {
          session.currentCandidate = $('#left-preview-iframe').contentDocument.querySelector('#sim-article > p');
          updateHoverBox(session.currentCandidate);
        } else if (n > 0) setTimeout(() => seedHover(n - 1), 60);
      };
      setTimeout(() => seedHover(12), 60);
    } else if (key === 'login-wall-truncated') {
      loadDocument({ title: '需登录后查看的技术专栏（模拟）', url: 'https://blog.example.com/wall-trunc-post' });
      pushQualityWarning('LOGIN_WALL_SUSPECTED', null, { effectiveChars: 96, loginHintMatched: true });
      pushQualityWarning('TRUNCATED_SUSPECTED', null, { truncatedAtBlock: 4, lastParagraphIncomplete: true });
    }

    session.activeStateDemo = key;
    syncStateLabUi();
    return true;
  }

  function bindStateLabEvents() {
    const fab = $('#btn-state-lab'), panel = $('#state-lab-panel');
    fab.addEventListener('click', () => {
      panel.hidden = !panel.hidden;
      fab.setAttribute('aria-expanded', String(!panel.hidden));
    });
    $('#btn-state-lab-close').addEventListener('click', () => {
      panel.hidden = true;
      fab.setAttribute('aria-expanded', 'false');
    });
    $$('#state-lab-panel [data-state-key]').forEach(b => b.addEventListener('click', () => {
      applyStateDemo(b.getAttribute('data-state-key'));
    }));
    $('#btn-state-lab-reset').addEventListener('click', () => {
      applyStateDemo('');
      panel.hidden = true;
      fab.setAttribute('aria-expanded', 'false');
    });
    $('#btn-expired-reimport-inline').addEventListener('click', recoverExpiredResources);
  }

  // ---------------- hash 快速预览（同步执行，便于直接查看与截图落盘） ----------------
  function applyHashPreview() {
    const h = location.hash || '';
    if (!h) return;
    const has = k => h.indexOf(k) !== -1;

    const sm = h.match(/(?:^#|&)state=([a-z-]+)/);
    if (sm) {
      applyStateDemo(sm[1]);
      if (has('lab=1')) { $('#state-lab-panel').hidden = false; $('#btn-state-lab').setAttribute('aria-expanded', 'true'); }
      $('#proto-toast').hidden = true;
      return;
    }

    if (has('demo=1') || has('marks=1') || has('pick=1') || has('drawer=1') || has('modal=') || has('offline=1') || has('cancelled=1')) {
      loadSample('denoise-demo', true);
    }
    if (has('marks=1')) {
      state.onlyInScope = false; state.markRemoved = true;
      // 预置 1 条点选排除红标以展示完整三色对照（浅灰 + 红斜纹）
      state.pickedExcludeStack = ['.promo-card'];
      applyCleanConversion();
      state.onlyInScope = false;
      refreshWorkspace();
    }
    if (has('pick=1')) {
      enterPointSelect();
      const trySeed = (n) => {
        if (isReadablePreview() && $('#left-preview-iframe').contentDocument.querySelector('#sim-article > p')) {
          session.currentCandidate = $('#left-preview-iframe').contentDocument.querySelector('#sim-article > p');
          updateHoverBox(session.currentCandidate);
        } else if (n > 0) setTimeout(() => trySeed(n - 1), 80);
      };
      setTimeout(() => trySeed(8), 60);
    }
    if (has('drawer=1')) {
      openDrawer();
    }
    if (has('modal=dirty')) {
      $('#md-editor').value += '\n\n> 手动添加的备注段落。';
      $('#md-editor').dispatchEvent(new Event('input'));
      runWithDirtyGuard(() => {}, null, '切换内容模式或修改参数将重转并覆盖右栏手动修改。');
    } else if (has('modal=export')) {
      showExportModalNow('html');
    } else if (has('modal=help')) {
      openModal('modal-help');
    }
    if (has('offline=1')) {
      toggleBackendSim();
      $('#notice-stack').innerHTML = '';
    }
    if (has('cancelled=1')) {
      state.imageMode = 'local';
      $$('button[data-image-mode]').forEach(b => b.setAttribute('aria-checked', String(b.getAttribute('data-image-mode') === 'local')));
      resetImgSlots(5);
      applyCleanConversion();
      session.dlActive = true;
      cancelLocalDownload();
    }

    // 清理截图不需要的临时浮层 toast（保留明确要展示的通知条/弹窗）
    $('#proto-toast').hidden = true;
    if (!has('cancelled=1') && !has('offline=1')) {
      // 保留非阻断；默认 hash 预览也清掉载入示例产生的成功蓝条以保持版面干净
      $('#notice-stack').innerHTML = '';
    }
  }

  function init() {
    bindEvents();
    bindStateLabEvents();
    updateLineGutter();
    syncSettingControlsFromState();
    refreshWorkspace();
    applyHashPreview();
    // 5B 健康探测节奏模拟：每 5s 触发一次，页面隐藏时暂停；不发出真实网络请求以避免 file:// 下报错
    session.healthProbeTimer = setInterval(function () {
      if (document.hidden) return;
      session.lastHealthProbeAt = Date.now();
      const d = new Date(session.lastHealthProbeAt);
      const pad = n => String(n).padStart(2, '0');
      $('#health-badge').title = '最近健康探测：' + pad(d.getHours()) + ':' + pad(d.getMinutes()) + ':' + pad(d.getSeconds()) +
        '（周期 5s，页面隐藏时暂停；点击徽标模拟在线/离线切换，离线可点重新检测）';
    }, 5000);
  }

  // 暴露给自动化检查与 5B 对接参考（只读引用原型内存状态，非持久化）
  window.ProtoApp = {
    state: state,
    session: session,
    loadSample: loadSample,
    loadDocument: loadDocument,
    computeFullMarkdown: computeFullMarkdown,
    renderMarkdownToHtml: renderMarkdownToHtml,
    refreshWorkspace: refreshWorkspace,
    applyCleanConversion: applyCleanConversion,
    enterPointSelect: enterPointSelect,
    exitPointSelect: exitPointSelect,
    openDrawer: openDrawer,
    closeDrawer: closeDrawer,
    cancelLocalDownload: cancelLocalDownload,
    switchImageMode: switchImageMode,
    switchInputTab: switchInputTab,
    handleFiles: handleFiles,
    applyStateDemo: applyStateDemo,
    resetDemoBaseline: resetDemoBaseline,
    requestPointCommit: requestPointCommit,
    dispatchWarningAction: dispatchWarningAction,
    pushQualityWarning: pushQualityWarning,
    pushFetchWarning: pushFetchWarning,
    pushErrorNotice: pushErrorNotice,
    pushNotice: pushNotice,
    cancelDirtyModal: cancelDirtyModal,
    closeModals: closeModals,
    recoverExpiredResources: recoverExpiredResources,
    goToFileImport: goToFileImport,
    setBackendOnlineTrue: setBackendOnlineTrue,
    submitPasteInput: submitPasteInput,
    dispatchRecoveryAction: dispatchRecoveryAction,
    UI_RECOVERY_KEYS: UI_RECOVERY_KEYS,
    STATES_12: STATES_12,
    QUALITY_WARNING_MAP: QUALITY_WARNING_MAP,
    WARNING_ITEM_MAP: WARNING_ITEM_MAP,
    DEFAULT_SETTINGS: DEFAULT_SETTINGS,
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
