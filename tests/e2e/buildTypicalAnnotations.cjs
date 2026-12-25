// 从独立来源（httpx 静态响应原文、Python email 标准库解析的 MHTML 主 HTML 部件）提取典型真实网页人工核对标注。
// 只生成特征标注 JSON（不存第三方整页 HTML），必须在运行 Web2MD 被测转换之前执行并固化。

const fs = require('fs');
const path = require('path');
const { JSDOM } = require(path.resolve(__dirname, '../../web/node_modules/jsdom'));

const rootDir = path.resolve(__dirname, '..', '..');
const artDir = path.join(rootDir, 'tests', '.artifacts', 'typical-real-sites');
const outDir = path.join(rootDir, 'tests', 'fixtures', 'typical-real-sites');

function norm(s) {
  return (s || '')
    .replace(/\u00a0/g, ' ')
    .replace(/[\u200b\u200c\u200d\ufeff]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function stripChromeFromClone(el) {
  const c = el.cloneNode(true);
  c.querySelectorAll('script, style, svg, noscript, template, .md-anchor, .anticon, [role="img"]').forEach((n) => n.remove());
  c.querySelectorAll('a, span').forEach((n) => {
    const cls = n.getAttribute('class') || '';
    const isAnchorCls = /(?:^|\s)(?:headerlink|heading-anchor|anchor|permalink)(?:\s|$)/.test(cls);
    const t = norm(n.textContent || '');
    if (isAnchorCls && (t === '' || t === '#' || t === '¶')) n.remove();
  });
  return c;
}

function cleanText(el) {
  return norm(stripChromeFromClone(el).textContent || '');
}

function dedupePush(arr, item, minLen = 1) {
  const v = norm(item);
  if (v.length < minLen) return;
  if (!arr.includes(v)) arr.push(v);
}

function pickEvenly(items, count) {
  if (items.length <= count) return items;
  const out = [];
  for (let i = 0; i < count; i++) {
    const idx = Math.round((i * (items.length - 1)) / (count - 1));
    out.push(items[idx]);
  }
  return out;
}

function extractFromRoot(doc, rootSel, opts = {}) {
  const root = doc.querySelector(rootSel);
  if (!root) throw new Error(`Root selector not found: ${rootSel}`);

  const headings = [];
  for (const h of root.querySelectorAll('h1, h2, h3')) {
    // 链接卡片标题（<a> 包裹整块跳转卡）与页脚反馈组件标题属于导航/页脚，不计入正文核心标注
    if (h.closest('a, .article-footer, footer, nav, aside, #feedback')) continue;
    if (opts.skipHeading && opts.skipHeading(h)) continue;
    dedupePush(headings, cleanText(h), 2);
  }
  const headingPicks = pickEvenly(headings, opts.headingCount || 12);

  const textCandidates = [];
  for (const p of root.querySelectorAll('p, li')) {
    if (opts.skipTextEl && opts.skipTextEl(p)) continue;
    // 跳过位于 <a> 链接卡内部的描述段落（如 OWID research-and-writing-link 跳转卡）与表格内文本
    if (p.closest('a') || p.closest('table')) continue;
    const t = cleanText(p);
    if (t.length < (opts.minParaChars || 45)) continue;
    // 纯链接列表项不作为核心段落
    const linkChars = Array.from(p.querySelectorAll('a')).reduce((acc, a) => acc + norm(a.textContent || '').length, 0);
    if (linkChars / Math.max(1, t.length) > 0.75) continue;
    // 取前 34 字符片段（标注后转换对比时使用去空白纯文本匹配）
    dedupePush(textCandidates, t.slice(0, 34), 18);
  }
  const textPicks = pickEvenly(textCandidates, opts.textCount || 8);

  const cells = [];
  for (const td of root.querySelectorAll('th, td')) {
    const t = cleanText(td);
    if (t.length < 3 || t.length > 60) continue;
    if (/^\d+$/.test(t)) continue;
    dedupePush(cells, t, 3);
  }
  const cellPicks = pickEvenly(cells, opts.cellCount || 12);

  const preList = Array.from(root.querySelectorAll('pre'));
  const codeSnippets = [];
  for (const pre of pickEvenly(preList, opts.codeCount || 4)) {
    const t = norm(stripChromeFromClone(pre).textContent || '').slice(0, 38);
    dedupePush(codeSnippets, t, 8);
  }

  return {
    rootSelector: rootSel,
    sourceTextChars: norm(root.textContent || '').length,
    sourceH1Count: root.querySelectorAll('h1').length,
    sourcePreCount: preList.length,
    sourceTableCount: root.querySelectorAll('table').length,
    sourceImgCount: root.querySelectorAll('img').length,
    allHeadings: headings,
    mustKeepHeadings: headingPicks,
    mustKeepTexts: textPicks,
    mustKeepTableCells: cellPicks,
    mustKeepCodeSnippets: codeSnippets,
  };
}

function readDoc(name) {
  return new JSDOM(fs.readFileSync(path.join(artDir, name), 'utf8')).window.document;
}

function extractPreLines(pre) {
  const codes = Array.from(pre.children).filter((c) => c.tagName === 'CODE');
  if (codes.length >= 2) {
    return codes.map((c) => (c.textContent || '').replace(/\u00a0/g, ' ').replace(/\r/g, '').replace(/\s+$/g, ''));
  }
  return (pre.textContent || '').replace(/\u00a0/g, ' ').split(/\r?\n/);
}

const samples = [];

// 1. vLLM Ascend MkDocs 技术文档
{
  const d = readDoc('vllm-ascend-doc-static.html');
  const base = extractFromRoot(d, 'article', {
    headingCount: 11,
    textCount: 8,
    cellCount: 12,
    codeCount: 4,
  });
  const pres = Array.from(d.querySelectorAll('article pre'));
  const linePairs = [];
  for (const idx of [0, Math.floor(pres.length / 2), pres.length - 1]) {
    const lines = extractPreLines(pres[idx]).filter((l) => l.trim().length >= 8);
    if (lines.length >= 2) linePairs.push([norm(lines[0]).slice(0, 32), norm(lines[1]).slice(0, 32)]);
  }
  samples.push({
    id: 'vllm-ascend-doc',
    category: '技术文档（MkDocs Material：代码/8表/侧栏/标题锚点）',
    mode: 'url',
    url: 'https://docs.vllm.ai/projects/ascend/zh-cn/latest/tutorials/models/HY4.1-Flash.html',
    contentRootSelector: 'article',
    expectedMainH1: 'Hy4.1-Flash',
    expectedH1Count: 1,
    minExpectedTables: 8,
    mustKeepImages: [],
    expectedWarningCodes: [],
    forbiddenWarningCodes: ['LIKELY_SPA_SHELL'],
    forbiddenNoiseTexts: [
      norm(d.querySelector('.md-sidebar--primary')?.textContent || '').slice(0, 24),
      'Toggle line selection',
    ].filter((s) => s.length >= 4),
    codeLinePairs: linePairs,
    ...base,
  });
  // 覆盖噪声词为精确侧栏链接文本，避免 slice 长串不稳
  const sideLink = d.querySelector('.md-sidebar--primary a, nav.md-tabs a');
  const linkTxt = cleanText(sideLink);
  samples[samples.length - 1].forbiddenNoiseTexts = linkTxt && linkTxt.length >= 4 ? [linkTxt] : [];
}

// 2. 微信公众号图文/表格/代码
{
  const d = readDoc('wechat-article-static.html');
  const title = norm(d.querySelector('#activity-name')?.textContent || '');
  const base = extractFromRoot(d, '#js_content', {
    headingCount: 12,
    textCount: 8,
    cellCount: 14,
    codeCount: 2,
    minParaChars: 35,
  });
  // 微信代码片段每个子 <code> 对应页面视觉一行，核对其代码行分隔（用第1个子code首段作为片段）
  base.mustKeepCodeSnippets = [];
  const pres = Array.from(d.querySelectorAll('#js_content pre'));
  for (const pre of pres) {
    const lines = extractPreLines(pre).map((l) => l.trim()).filter((l) => l.length >= 12);
    dedupePush(base.mustKeepCodeSnippets, lines[0].slice(0, 36), 10);
  }
  const pre0Lines = extractPreLines(pres[0]);
  const linePairs = [];
  for (let i = 0; i < Math.min(8, pre0Lines.length - 1); i++) {
    const a = norm(pre0Lines[i]);
    const b = norm(pre0Lines[i + 1]);
    if (a.length >= 8 && b.length >= 8) linePairs.push([a.slice(0, 28), b.slice(0, 28)]);
    if (linePairs.length >= 3) break;
  }
  samples.push({
    id: 'wechat-article',
    category: '微信公众号（内联隐藏正文恢复/11表/逐行code代码块）',
    mode: 'url',
    url: 'https://mp.weixin.qq.com/s/Y2Yy3NM16FfT-Edqi_SI1w',
    contentRootSelector: '#js_content',
    expectedMainH1: title,
    expectedH1Count: 1,
    minExpectedTables: 11,
    mustKeepImages: [],
    expectedWarningCodes: [],
    forbiddenWarningCodes: ['LIKELY_SPA_SHELL'],
    forbiddenNoiseTexts: ['在小说阅读器读本章'],
    codeLinePairs: linePairs,
    ...base,
    expectedMainH1: title,
    expectedH1Count: 1,
    minExpectedTables: 11,
    mustKeepImages: [],
    forbiddenWarningCodes: ['LIKELY_SPA_SHELL'],
    forbiddenNoiseTexts: ['在小说阅读器读本章'],
    codeLinePairs: linePairs,
    mustKeepCodeSnippets: base.mustKeepCodeSnippets,
  });
  // 避免「在小说阅读器读本章」若位于 #js_content 内部导致的误判：仅当它不在正文根内时断言
  const root = d.querySelector('#js_content');
  if (norm(root.textContent || '').includes('在小说阅读器读本章')) {
    samples[samples.length - 1].forbiddenNoiseTexts = [];
  }
}

// 3. 菜鸟教程 CSS Float（图文同排浮动缩略图 + 代码示例 + 左右侧栏 + Logo H1）
{
  const d = readDoc('runoob-css-float-static.html');
  const base = extractFromRoot(d, '#content', {
    headingCount: 10,
    textCount: 8,
    cellCount: 6,
    codeCount: 0,
    minParaChars: 22,
    skipHeading: (h) => h.closest('.example') !== null || h.textContent.trim() === '实例',
    skipTextEl: (p) => p.closest('.example') !== null,
  });
  const leftLinks = Array.from(d.querySelectorAll('#left, .sidebar, .left-column, nav')).map((el) => cleanText(el).slice(0, 10)).filter(Boolean);
  samples.push({
    id: 'runoob-css-float',
    category: '图文同排（CSS 浮动4图同排/代码示例/侧栏/站点Logo干扰H1）',
    mode: 'url',
    url: 'https://www.runoob.com/css/css-float.html',
    contentRootSelector: '#content',
    expectedMainH1: 'CSS Float(浮动)',
    expectedH1Count: 1,
    minExpectedTables: 0,
    mustKeepImages: [
      'https://www.runoob.com/images/klematis_small.jpg',
      'https://www.runoob.com/images/klematis2_small.jpg',
      'https://www.runoob.com/images/klematis3_small.jpg',
      'https://www.runoob.com/images/klematis4_small.jpg',
    ],
    forbiddenImageSubstrings: ['qrcode.png'],
    observedImageSubstrings: ['tryitimg.gif'],
    expectedWarningCodes: [],
    forbiddenWarningCodes: ['LIKELY_SPA_SHELL'],
    forbiddenNoiseTexts: ['菜鸟教程 -- 学的不仅是技术，更是梦想！', '微信二维码'],
    codeLinePairs: [],
    ...base,
    forbiddenNoiseTexts: ['菜鸟教程 -- 学的不仅是技术，更是梦想！'],
  });
  void leftLinks;
}

// 4. OWID Energy 图表专题页
{
  const d = readDoc('owid-charts-static.html');
  const skipGrid = (h) => h.closest('.research-and-writing-row, .explore-data-section, .topic-newsletter-card') !== null;
  const base = extractFromRoot(d, 'article', {
    headingCount: 10,
    textCount: 8,
    cellCount: 0,
    codeCount: 0,
    minParaChars: 50,
    skipHeading: skipGrid,
  });
  base.mustKeepCodeSnippets = [];
  const gridHeadings = [];
  for (const h of d.querySelectorAll('article h1, article h2, article h3')) {
    if (!skipGrid(h) || h.closest('a')) continue;
    dedupePush(gridHeadings, cleanText(h), 3);
  }
  const secondaryHeadings = pickEvenly(gridHeadings, 3);
  samples.push({
    id: 'owid-charts',
    category: '图表页面（OWID 数据图表静态回退图/图注/图表链接/多章节）',
    mode: 'url',
    url: 'https://ourworldindata.org/energy',
    contentRootSelector: 'article',
    expectedMainH1: 'Energy',
    expectedH1Count: 1,
    minExpectedTables: 0,
    mustKeepImages: [
      'https://ourworldindata.org/grapher/energy-mix.png',
    ],
    requiredImageMinCount: 5,
    forbiddenImageSubstrings: [],
    expectedWarningCodes: [],
    forbiddenWarningCodes: ['LIKELY_SPA_SHELL'],
    forbiddenNoiseTexts: [],
    codeLinePairs: [],
    ...base,
    expectedH1Count: null,
    minExpectedTables: 0,
    mustKeepImages: ['energy-mix.png'],
    requiredImageMinCount: 5,
    secondaryDenoisedFull: {
      mustKeepHeadings: secondaryHeadings,
      note: 'PRD P0-5 用例 4：smart 未纳入的卡片分区标题，切换全文去噪应完整找回且不重新请求后端',
    },
  });
}

// 5. MDN HTML 图片教程（重定向/图文教程/17代码块/5配图）
{
  const d = readDoc('mdn-learn-images-static.html');
  const base = extractFromRoot(d, 'main#content', {
    headingCount: 10,
    textCount: 8,
    cellCount: 4,
    codeCount: 5,
    skipHeading: (h) => !!h.closest('nav, aside, header'),
  });
  const pre0 = d.querySelector('main#content pre');
  const lines0 = extractPreLines(pre0).map((l) => l.trim()).filter(Boolean);
  samples.push({
    id: 'mdn-learn-images',
    category: '图文教程（URL重定向/5正文配图/17代码块/代码语言brush:html）',
    mode: 'url',
    url: 'https://developer.mozilla.org/zh-CN/docs/Learn/HTML/Multimedia_and_embedding/Images_in_HTML',
    contentRootSelector: 'main#content',
    expectedMainH1: 'HTML 中的图片',
    expectedH1Count: 1,
    minExpectedTables: 1,
    mustKeepImages: ['basic-image.png', 'alt-text.png', 'no-size.png', 'size.png', 'image-with-title.png'],
    requiredImageMinCount: 5,
    expectedWarningCodes: ['REDIRECTED'],
    forbiddenWarningCodes: ['LIKELY_SPA_SHELL'],
    forbiddenNoiseTexts: [],
    codeLinePairs: [],
    ...base,
    expectedH1Count: 1,
    expectedWarningCodes: ['REDIRECTED'],
    mustKeepImages: ['basic-image.png', 'alt-text.png', 'no-size.png', 'size.png', 'image-with-title.png'],
    requiredImageMinCount: 5,
  });
}

// 6a/6b. 钉钉开放平台 API 文档：URL 直抓（本机浏览器渲染回退直转完整正文）+ 浏览器 MHTML 导入转换
{
  const d = readDoc('dingtalk-api-doc-rendered-main.html');
  const rootSel = '.doc-content';
  const root = d.querySelector(rootSel);
  const base = extractFromRoot(d, rootSel, {
    headingCount: 16,
    textCount: 12,
    cellCount: 0,
    codeCount: 0,
    minParaChars: 30,
  });
  const nonCodeClone = root.cloneNode(true);
  nonCodeClone.querySelectorAll('pre, script, style, noscript, button, nav, svg').forEach((n) => n.remove());
  const sourceNonCodeTextChars = (nonCodeClone.textContent || '').replace(/\s+/g, '').length;
  const baseline = JSON.parse(fs.readFileSync(path.join(artDir, 'dingtalk-api-doc-rendered-baseline.json'), 'utf8'));
  const models = baseline.monacoModels || [];
  const codeSnippets = [];
  const codeLinePairs = [];
  const expectedCodeModels = [];
  for (const m of models) {
    const rawLines = m.value.replace(/\r\n?/g, '\n').split('\n').map((l) => l.replace(/ /g, ' ').replace(/\s+$/, ''));
    const nonEmpty = rawLines.filter((l) => l.trim().length > 0);
    for (const l of pickEvenly(nonEmpty, 6)) dedupePush(codeSnippets, l.slice(0, 38), 10);
    let pairsForModel = 0;
    for (let i = 0; i < nonEmpty.length - 1 && pairsForModel < 2; i++) {
      if (nonEmpty[i].trim().length >= 8 && nonEmpty[i + 1].trim().length >= 8) {
        codeLinePairs.push([norm(nonEmpty[i].trim()).slice(0, 28), norm(nonEmpty[i + 1].trim()).slice(0, 28)]);
        pairsForModel++;
      }
    }
    const lastLine = nonEmpty[nonEmpty.length - 1] || '';
    expectedCodeModels.push({ anchorLine: norm(lastLine).slice(0, 40), minNonEmptyLines: nonEmpty.length });
  }
  samples.push({
    id: 'dingtalk-api-doc-url',
    category: '接口API文档（纯CSR SPA：URL直抓经本机浏览器渲染回退后正文与完整代码一致）',
    mode: 'url',
    url: 'https://open.dingtalk.com/document/development/group-assistant-sends-a-message',
    contentRootSelector: rootSel,
    expectedMainH1: '场景群机器人消息推送：群助手自动化通知与业务提醒',
    expectedH1Count: 1,
    minExpectedTables: 0,
    mustKeepImages: [],
    expectedWarningCodes: [],
    forbiddenWarningCodes: ['LIKELY_SPA_SHELL', 'SMART_FALLBACK', 'SELECTION_EMPTY'],
    forbiddenNoiseTexts: [],
    mustKeepCodeSnippets: codeSnippets,
    codeLinePairs,
    expectedCodeModels,
    expectedNonCodeTextRatioMin: 0.78,
    sourceNonCodeTextChars,
    ...base,
    mustKeepCodeSnippets: codeSnippets,
    codeLinePairs,
    expectedMainH1: '场景群机器人消息推送：群助手自动化通知与业务提醒',
    expectedH1Count: 1,
    expectedCodeModels,
    expectedNonCodeTextRatioMin: 0.78,
    sourceNonCodeTextChars,
  });
}

{
  const d = readDoc('dingtalk-api-doc-mhtml-main.html');
  const rootSel = '.doc-content';
  const root = d.querySelector(rootSel);
  const base = extractFromRoot(d, rootSel, {
    headingCount: 12,
    textCount: 8,
    cellCount: 0,
    codeCount: 0,
  });
  // 独立从 MHTML DOM 的 Monaco 行提取代码片段与行对（去行号容器，仅取 .view-line）
  const viewLineTexts = Array.from(root.querySelectorAll('.view-line')).map((v) => norm(v.textContent || '')).filter((t) => t.length >= 10);
  const codePicks = pickEvenly(viewLineTexts, 8).map((t) => t.slice(0, 38));
  const codePairs = [];
  const allLines = Array.from(root.querySelectorAll('.view-line')).map((v) => (v.textContent || '').replace(/\u00a0/g, ' ').trim());
  for (let i = 0; i < allLines.length - 1; i++) {
    if (allLines[i].length >= 10 && allLines[i + 1].length >= 10 && /^[\s\S]*[;{})]$/.test(allLines[i])) {
      codePairs.push([norm(allLines[i]).slice(0, 28), norm(allLines[i + 1]).slice(0, 28)]);
    }
    if (codePairs.length >= 3) break;
  }
  samples.push({
    id: 'dingtalk-api-doc-mhtml',
    category: '接口API文档（浏览器另存MHTML导入：Monaco代码块/行号清理/图标图与正文）',
    mode: 'file-mhtml',
    url: 'https://open.dingtalk.com/document/development/group-assistant-sends-a-message',
    fixtureRelPath: 'tests/.artifacts/typical-real-sites/dingtalk-api-doc.mhtml',
    contentRootSelector: rootSel,
    expectedMainH1: '场景群机器人消息推送：群助手自动化通知与业务提醒',
    expectedH1Count: 1,
    minExpectedTables: 0,
    mustKeepImages: [],
    expectedWarningCodes: [],
    forbiddenWarningCodes: [],
    forbiddenNoiseTexts: [],
    mustKeepCodeSnippets: codePicks,
    codeLinePairs: codePairs,
    ...base,
    mustKeepCodeSnippets: codePicks,
    codeLinePairs: codePairs,
    expectedMainH1: '场景群机器人消息推送：群助手自动化通知与业务提醒',
    expectedH1Count: 1,
  });
}

// 7a/7b. ModelScope 快速开始：URL 直抓（本机浏览器渲染回退直转完整正文）+ 浏览器 MHTML 导入转换
{
  const d = readDoc('modelscope-quickstart-rendered-main.html');
  const rootSel = '.markdown-body';
  const root = d.querySelector(rootSel);
  const base = extractFromRoot(d, rootSel, {
    headingCount: 9,
    textCount: 8,
    cellCount: 0,
    codeCount: 8,
    minParaChars: 30,
  });
  const nonCodeClone = root.cloneNode(true);
  nonCodeClone.querySelectorAll('pre, script, style, noscript, button, nav, svg').forEach((n) => n.remove());
  const sourceNonCodeTextChars = (nonCodeClone.textContent || '').replace(/\s+/g, '').length;
  const codeLinePairs = [];
  for (const pre of Array.from(root.querySelectorAll('pre')).slice(0, 4)) {
    const lines = (pre.textContent || '').replace(/ /g, ' ').split(/\r?\n/).map((l) => l.trim()).filter((l) => l.length >= 8);
    for (let i = 0; i < lines.length - 1 && codeLinePairs.length < 8; i++) {
      codeLinePairs.push([norm(lines[i]).slice(0, 28), norm(lines[i + 1]).slice(0, 28)]);
    }
    if (codeLinePairs.length >= 8) break;
  }
  samples.push({
    id: 'modelscope-quickstart-url',
    category: '平台文档快速上手（纯CSR SPA：URL直抓经本机浏览器渲染回退后正文与代码一致）',
    mode: 'url',
    url: 'https://modelscope.cn/docs/intro/quickstart',
    contentRootSelector: rootSel,
    expectedMainH1: '快速开始',
    expectedH1Count: 1,
    minExpectedTables: 0,
    minExpectedCodeBlocks: 14,
    mustKeepImages: [],
    expectedWarningCodes: [],
    forbiddenWarningCodes: ['LIKELY_SPA_SHELL', 'SMART_FALLBACK', 'SELECTION_EMPTY'],
    forbiddenNoiseTexts: [],
    codeLinePairs,
    expectedNonCodeTextRatioMin: 0.78,
    sourceNonCodeTextChars,
    ...base,
    expectedMainH1: '快速开始',
    expectedH1Count: 1,
    minExpectedCodeBlocks: 14,
    codeLinePairs,
    expectedNonCodeTextRatioMin: 0.78,
    sourceNonCodeTextChars,
  });
}

{
  const d = readDoc('modelscope-quickstart-mhtml-main.html');
  const rootSel = '.markdown-body';
  const base = extractFromRoot(d, rootSel, {
    headingCount: 9,
    textCount: 6,
    cellCount: 0,
    codeCount: 5,
    minParaChars: 30,
  });
  // 从 MHTML DOM 第一个多行 pre 提取真实行对
  const pre = d.querySelector(`${rootSel} pre`);
  const lines = (pre?.textContent || '').replace(/\u00a0/g, ' ').split(/\r?\n/).map((l) => l.trim()).filter((l) => l.length >= 6);
  const codePairs = [];
  for (let i = 0; i < lines.length - 1 && codePairs.length < 2; i++) {
    codePairs.push([norm(lines[i]).slice(0, 28), norm(lines[i + 1]).slice(0, 28)]);
  }
  const h1Texts = base.allHeadings.slice(0, 9);
  samples.push({
    id: 'modelscope-quickstart-mhtml',
    category: '平台文档快速上手（浏览器另存MHTML导入：代码块/章节层级/标题锚点#清理）',
    mode: 'file-mhtml',
    url: 'https://modelscope.cn/docs/intro/quickstart',
    fixtureRelPath: 'tests/.artifacts/typical-real-sites/modelscope-quickstart.mhtml',
    contentRootSelector: rootSel,
    expectedMainH1: '快速开始',
    expectedH1Count: 1,
    minExpectedTables: 0,
    mustKeepImages: [],
    expectedWarningCodes: [],
    forbiddenWarningCodes: [],
    forbiddenNoiseTexts: [],
    codeLinePairs: codePairs,
    ...base,
    expectedMainH1: '快速开始',
    codeLinePairs: codePairs,
    observedSourceTopH1Texts: h1Texts,
  });
}

// 格式层级与章节先后顺序期望（按独立原页 DOM 标签层级与计算字号人工核对登记，不取被测转换结果）
const HIERARCHY_EXPECTATIONS = {
  'vllm-ascend-doc': {
    expectedHeadingLevels: [
      { text: 'Hy4.1-Flash', level: 1 },
      { text: '1 简介', level: 2 },
      { text: '3 前提条件', level: 2 },
      { text: '3.1 模型权重', level: 3 },
      { text: '4 安装', level: 2 },
      { text: '4.1 Docker 镜像安装', level: 3 },
      { text: '10 常见问题', level: 2 },
    ],
    orderedSectionAnchors: ['Hy4.1-Flash', '1 简介', '2 支持的特性', '3 前提条件', '3.1 模型权重', '4 安装', '5 在线服务部署', '6 功能验证', '7 精度评测', '8 性能评测', '9 性能调优', '10 常见问题'],
  },
  'wechat-article': {
    minExpectedTables: 11,
    minExpectedCodeBlocks: 2,
    expectedHeadingLevels: [
      { text: 'DeepSeek-V4.1-Flash-1214昇腾调优：单流 decode提升84%，延迟降低42%', level: 1 },
      { text: '结论先行', level: 2 },
      { text: '调优：draft 图化是核心', level: 2 },
      { text: '调优前基线', level: 3 },
      { text: '候选优化项', level: 3 },
      { text: '最终配置', level: 3 },
      { text: '性能对比：v0.35.0rc1 vs v0.34.0rc1', level: 2 },
      { text: '部署文档', level: 2 },
      { text: '启动脚本', level: 3 },
      { text: '正确性与稳定性', level: 2 },
    ],
    orderedSectionAnchors: ['结论先行', '调优：draft 图化是核心', '性能对比：v0.35.0rc1 vs v0.34.0rc1', '部署文档', '正确性与稳定性', '一页结论'],
  },
  'runoob-css-float': {
    minExpectedTables: 1,
    expectedHeadingLevels: [
      { text: 'CSS Float(浮动)', level: 1 },
      { text: '什么是 CSS Float（浮动）？', level: 2 },
      { text: '元素怎样浮动', level: 2 },
      { text: '彼此相邻的浮动元素', level: 2 },
      { text: '清除浮动 - 使用 clear', level: 2 },
      { text: '更多实例', level: 2 },
      { text: 'CSS 中所有的浮动属性', level: 2 },
    ],
    orderedSectionAnchors: ['CSS Float(浮动)', '什么是 CSS Float', '元素怎样浮动', '彼此相邻的浮动元素', '清除浮动 - 使用 clear', '更多实例', 'CSS 中所有的浮动属性'],
  },
  'owid-charts': {
    expectedH1Count: 1,
    expectedHeadingLevels: [
      { text: 'Energy', level: 1 },
      { text: 'Primary energy use and sources', level: 2 },
      { text: 'Electricity generation and sources', level: 2 },
    ],
    orderedSectionAnchors: ['Energy', 'Primary energy use and sources', 'Electricity generation and sources'],
  },
  'mdn-learn-images': {
    minExpectedCodeBlocks: 17,
    expectedHeadingLevels: [
      { text: 'HTML 中的图片', level: 1 },
      { text: '怎样将图片放到网页上？', level: 2 },
      { text: '备选文本', level: 3 },
      { text: '媒体资源和许可', level: 2 },
      { text: '了解许可类型', level: 3 },
      { text: '版权所有', level: 4 },
      { text: 'CSS 背景图片', level: 2 },
    ],
    orderedSectionAnchors: ['HTML 中的图片', '怎样将图片放到网页上？', '备选文本', '媒体资源和许可', '了解许可类型', 'CSS 背景图片', '总结'],
  },
  'dingtalk-api-doc-url': {
    expectedHeadingLevels: [
      { text: '场景群机器人消息推送：群助手自动化通知与业务提醒', level: 1 },
      { text: '概述', level: 2 },
      { text: '典型业务场景', level: 2 },
      { text: '实施指南', level: 2 },
      { text: '实施步骤', level: 2 },
      { text: '常见问题（FAQ）', level: 2 },
      { text: '方案背景', level: 3 },
      { text: '核心价值', level: 3 },
      { text: '技术架构', level: 3 },
      { text: '代码实现', level: 3 },
      { text: '步骤一：获取应用凭证', level: 3 },
      { text: '步骤五：核心API调用', level: 3 },
      { text: '痛点分析', level: 4 },
      { text: '价值验证', level: 4 },
    ],
    orderedSectionAnchors: ['概述', '方案背景', '典型业务场景', '实施指南', '代码实现', '实施步骤', '步骤一：获取应用凭证', '步骤五：核心API调用', '常见问题（FAQ）'],
  },
  'dingtalk-api-doc-mhtml': {
    expectedHeadingLevels: [
      { text: '场景群机器人消息推送：群助手自动化通知与业务提醒', level: 1 },
      { text: '概述', level: 2 },
      { text: '实施步骤', level: 2 },
      { text: '方案背景', level: 3 },
      { text: '代码实现', level: 3 },
      { text: '痛点分析', level: 4 },
    ],
    orderedSectionAnchors: ['概述', '典型业务场景', '实施指南', '实施步骤', '常见问题（FAQ）'],
  },
  'modelscope-quickstart-url': {
    expectedHeadingLevels: [
      { text: '快速开始', level: 1 },
      { text: '环境安装', level: 2 },
      { text: '模型下载', level: 2 },
      { text: '模型推理', level: 2 },
      { text: '模型微调', level: 2 },
      { text: '模型部署', level: 2 },
      { text: '使用教程', level: 2 },
      { text: '使用AutoModel加载模型：', level: 3 },
      { text: '使用ModelScope pipeline加载模型：', level: 3 },
    ],
    orderedSectionAnchors: ['快速开始', '环境安装', '模型下载', '模型推理', '模型微调', '模型部署', '使用教程'],
  },
  'modelscope-quickstart-mhtml': {
    expectedHeadingLevels: [
      { text: '快速开始', level: 1 },
      { text: '环境安装', level: 2 },
      { text: '模型下载', level: 2 },
      { text: '模型推理', level: 2 },
      { text: '使用教程', level: 2 },
      { text: '使用AutoModel加载模型：', level: 3 },
    ],
    orderedSectionAnchors: ['快速开始', '环境安装', '模型下载', '模型推理', '模型部署', '使用教程'],
  },
};

for (const s of samples) {
  Object.assign(s, HIERARCHY_EXPECTATIONS[s.id] || {});
}

fs.mkdirSync(outDir, { recursive: true });
const out = {
  version: 2,
  generatedAt: new Date().toISOString(),
  provenance: {
    method: '独立 httpx 静态 HTTP 响应、Python email 标准库解析的 Chrome MHTML 主 HTML 部件、以及独立真实 Chrome（不经 Web2MD）渲染后的原页正文 DOM 与 window.monaco 模型先标注，未调用 Web2MD 后端或流水线；标题层级结合原 DOM 标签与视觉字号登记 expectedHeadingLevels 与 orderedSectionAnchors。',
  },
  samples,
};

fs.writeFileSync(path.join(outDir, 'annotations.json'), JSON.stringify(out, null, 2), 'utf8');
console.log(`Wrote ${samples.length} annotations to tests/fixtures/typical-real-sites/annotations.json`);
for (const s of samples) {
  console.log(`- ${s.id} [${s.mode}] texts=${s.mustKeepTexts?.length || 0} headings=${s.mustKeepHeadings?.length || 0} cells=${s.mustKeepTableCells?.length || 0} code=${s.mustKeepCodeSnippets?.length || 0} imgs=${s.mustKeepImages?.length || 0} srcTables=${s.sourceTableCount ?? '-'} srcPre=${s.sourcePreCount ?? '-'}`);
}
