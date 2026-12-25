// 典型真实网页链接端到端功能验证（无痕隔离 Chrome + 真实产品 UI + 真实后端接口 + 独立 Markdown 回读）。
// 标注文件 tests/fixtures/typical-real-sites/annotations.json 在运行本脚本前已生成并冻结。
// 第三方全文只存于 gitignored 的 tests/.artifacts/，持久证据目录只写特征核对报告、哈希与统计；截图 PNG 按 .gitignore 规则本地保留。

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const rootDir = path.resolve(__dirname, '..', '..');
function requireWebPkg(name) {
  // 只加载第三方解析器做独立回读，绝不 import web/src 应用代码
  const mod = require(path.join(rootDir, 'web', 'node_modules', name));
  return mod && mod.default ? mod.default : mod;
}
const MarkdownIt = requireWebPkg('markdown-it');
const YAML = requireWebPkg('yaml');
const { JSDOM } = requireWebPkg('jsdom');

const { launchBrowser } = require('./cdpBrowser.cjs');
const { makeUiHelpers, sleep } = require('./s6TestCommon.cjs');
const { exportViaDialog } = require('./s6ExportHelpers.cjs');

function sha256(bufOrStr) {
  return crypto.createHash('sha256').update(bufOrStr).digest('hex');
}

function compact(s) {
  return (s || '').replace(/[\s\u200b\u200c\u200d\ufeff]+/g, '');
}

function stripFrontmatter(md) {
  if (typeof md !== 'string') return { hasFrontmatter: false, frontmatter: null, body: '', parseError: 'markdown 非字符串' };
  if (!md.startsWith('---\n')) return { hasFrontmatter: false, frontmatter: null, body: md, parseError: null };
  const endMatch = md.slice(4).match(/\n---(?:\n|$)/);
  if (!endMatch || endMatch.index === undefined) {
    return { hasFrontmatter: true, frontmatter: null, body: md, parseError: '未找到 YAML Frontmatter 结束分隔线 ---' };
  }
  const rawFm = md.slice(4, 4 + endMatch.index);
  const body = md.slice(4 + endMatch.index + endMatch[0].length);
  try {
    const fm = YAML.parse(rawFm);
    return { hasFrontmatter: true, frontmatter: fm, body, parseError: null };
  } catch (e) {
    return { hasFrontmatter: true, frontmatter: null, body, parseError: String(e.message || e).slice(0, 200) };
  }
}

const LEAF_SELECTOR = 'p, li, pre, h1, h2, h3, h4, h5, h6, tr';

function readbackMarkdownIndependent(md) {
  const fmInfo = stripFrontmatter(md);
  const mdIt = new MarkdownIt({ html: true, linkify: true });
  const html = mdIt.render(fmInfo.body);
  const dom = new JSDOM('<!DOCTYPE html><html><body>' + html + '</body></html>');
  const doc = dom.window.document;
  const body = doc.body;

  const h1Texts = Array.from(body.querySelectorAll('h1')).map((h) => (h.textContent || '').replace(/\u00a0/g, ' ').replace(/\s+/g, ' ').trim());
  const headingTexts = Array.from(body.querySelectorAll('h1, h2, h3, h4, h5, h6')).map((h) => (h.textContent || '').replace(/\u00a0/g, ' ').replace(/\s+/g, ' ').trim()).filter(Boolean);
  const headingCompacts = headingTexts.map(compact);
  const tables = Array.from(body.querySelectorAll('table'));
  const tableShapes = tables.map((t) => Array.from(t.querySelectorAll('tr')).map((r) => r.querySelectorAll('th, td').length));
  const cellTexts = Array.from(body.querySelectorAll('th, td')).map((c) => compact(c.textContent || '')).filter(Boolean);
  const preBlocks = Array.from(body.querySelectorAll('pre')).map((p) => (p.textContent || '').replace(/\r\n/g, '\n').replace(/\u00a0/g, ' '));
  const preCompacts = preBlocks.map(compact);
  const imgSrcs = Array.from(body.querySelectorAll('img')).filter((im) => !im.closest('pre, code')).map((im) => im.getAttribute('src') || '');
  const linkHrefs = Array.from(body.querySelectorAll('a[href]')).filter((a) => !a.closest('pre, code')).map((a) => a.getAttribute('href') || '');

  const nonCodeClone = body.cloneNode(true);
  nonCodeClone.querySelectorAll('pre').forEach((n) => n.remove());
  const plainTextCompact = compact(nonCodeClone.textContent || '');

  const headings = Array.from(body.querySelectorAll('h1, h2, h3, h4, h5, h6'))
    .map((h) => ({ level: Number(h.tagName.slice(1)), text: (h.textContent || '').replace(/ /g, ' ').replace(/\s+/g, ' ').trim() }))
    .filter((h) => h.text);
  const edgeBrCells = [];
  for (const c of Array.from(body.querySelectorAll('th, td'))) {
    const htmlStr = (c.innerHTML || '').trim();
    if (/^<br\s*\/?>/i.test(htmlStr) || /<br\s*\/?>$/i.test(htmlStr)) {
      edgeBrCells.push(htmlStr.slice(0, 80));
    }
  }

  const leafBlocks = Array.from(body.querySelectorAll(LEAF_SELECTOR))
    .filter((el) => !el.querySelector(LEAF_SELECTOR))
    .map((el) => compact(el.textContent || ''))
    .filter((t) => t.length >= 20);

  const outBlockCounts = new Map();
  for (const b of leafBlocks) outBlockCounts.set(b, (outBlockCounts.get(b) || 0) + 1);
  const uniqueOutBlockCompacts = Array.from(outBlockCounts.keys());

  return {
    hasFrontmatter: fmInfo.hasFrontmatter,
    frontmatterKeys: fmInfo.frontmatter && typeof fmInfo.frontmatter === 'object' ? Object.keys(fmInfo.frontmatter) : [],
    frontmatterError: fmInfo.parseError,
    h1Texts,
    headingTexts,
    headingCompacts,
    headings,
    edgeBrCellCount: edgeBrCells.length,
    edgeBrCellSamples: edgeBrCells.slice(0, 5),
    tableCount: tables.length,
    tableShapes: tableShapes.slice(0, 20),
    cellCompacts: cellTexts,
    preBlocks,
    preCompacts,
    imgSrcs,
    linkHrefs,
    plainTextCompact,
    leafBlocks,
    uniqueOutBlockCompacts,
    outBlockCountsObj: Object.fromEntries(outBlockCounts.entries()),
  };
}

// 浏览器端定位 React SessionState 的表达式片段（与既有 s6TestCommon 同源的只读诊断方式）。
const FIND_STATE_SRC = `
function findSession() {
  const rootEl = document.getElementById('root');
  if (!rootEl) return null;
  const key = Object.keys(rootEl).find((k) => k.startsWith('__reactContainer$'));
  if (!key) return null;
  const seen = new Set();
  let found = null;
  function visit(f) {
    if (!f || typeof f !== 'object' || seen.has(f) || found) return;
    seen.add(f);
    let h = f.memoizedState;
    let guard = 0;
    while (h && typeof h === 'object' && guard < 30) {
      const ms = h.memoizedState;
      if (ms && typeof ms === 'object' && Array.isArray(ms.imageAssets) && ms.load && 'imageMode' in ms && 'settings' in ms && 'result' in ms) {
        found = ms;
        return;
      }
      h = h.next;
      guard++;
    }
    visit(f.child);
    visit(f.sibling);
  }
  const hostRoot = rootEl[key];
  const currentHostRoot = (hostRoot.stateNode && hostRoot.stateNode.current) || hostRoot;
  visit(currentHostRoot);
  return found;
}
`;

async function readCompactStatus(b) {
  return b.evalJs(`(() => {
    ${FIND_STATE_SRC}
    const s = findSession();
    if (!s) return null;
    return {
      requestSeq: s.load.requestSeq || 0,
      isLoading: Boolean(s.load.isLoading),
      isRecomputing: Boolean(s.load.isRecomputing),
      computeSeq: s.computeSeq || s.load.computeSeq || 0,
      hasSource: Boolean(s.source),
      fileName: s.source ? s.source.fileName : null,
      markdownLen: s.result && typeof s.result.markdown === 'string' ? s.result.markdown.length : -1,
    };
  })()`);
}

async function waitLoadAndConvertSettled(b, prevRequestSeq, opts = {}) {
  const timeoutMs = opts.timeoutMs || 90000;
  const t0 = Date.now();
  await sleep(250);
  let stableHits = 0;
  let lastSig = '';
  while (Date.now() - t0 < timeoutMs) {
    const st = await readCompactStatus(b);
    if (st && st.requestSeq > prevRequestSeq && !st.isLoading && !st.isRecomputing) {
      const sig = `${st.requestSeq}|${st.computeSeq}|${st.markdownLen}|${st.fileName}`;
      if (sig === lastSig) stableHits++;
      else stableHits = 1;
      lastSig = sig;
      if (stableHits >= 3) return st;
    }
    await sleep(250);
  }
  const last = await readCompactStatus(b).catch(() => null);
  throw new Error(`等待抓取/转换稳定超时 (${timeoutMs}ms)，last=${JSON.stringify(last)}`);
}

async function waitRecomputeSettled(b, prevComputeSeq, timeoutMs = 45000) {
  const t0 = Date.now();
  await sleep(150);
  let stableHits = 0;
  let lastSig = '';
  while (Date.now() - t0 < timeoutMs) {
    const st = await readCompactStatus(b);
    if (st && st.computeSeq > prevComputeSeq && !st.isLoading && !st.isRecomputing) {
      const sig = `${st.computeSeq}|${st.markdownLen}`;
      stableHits = sig === lastSig ? stableHits + 1 : 1;
      lastSig = sig;
      if (stableHits >= 3) return st;
    }
    await sleep(120);
  }
  throw new Error(`等待本地重算稳定超时 (computeSeq>${prevComputeSeq}, ${timeoutMs}ms)`);
}

async function getFullSessionSnapshot(b) {
  return b.evalJs(`(() => {
    ${FIND_STATE_SRC}
    const s = findSession();
    if (!s) return null;
    const src = s.source || {};
    const warnings = [];
    for (const w of (Array.isArray(s.warnings) ? s.warnings : [])) {
      warnings.push({ code: w.code || '', severity: w.severity || '', source: w.source || '', title: w.title || '', message: (w.message || '').slice(0, 240), action: w.action || null });
    }
    for (const w of (s.result && Array.isArray(s.result.warnings) ? s.result.warnings : [])) {
      warnings.push({ code: w.code || '', severity: 'warning', source: 'quality-result', title: '', message: (w.message || '').slice(0, 240), action: w.action || null });
    }
    return {
      hasSource: Boolean(s.source),
      documentId: src.documentId || null,
      title: src.title || null,
      baseUrl: src.baseUrl || null,
      charset: src.charset || null,
      sourceType: src.sourceType || null,
      fileName: src.fileName || null,
      sourceHtmlLen: src.html ? src.html.length : 0,
      markdown: s.result && typeof s.result.markdown === 'string' ? s.result.markdown : '',
      metrics: s.result && s.result.metrics ? JSON.parse(JSON.stringify(s.result.metrics)) : null,
      warnings,
      contentMode: s.settings ? s.settings.contentMode : null,
      imageMode: s.imageMode || null,
      inputTab: s.ui ? s.ui.inputTab : null,
      activeInputTab: s.ui ? s.ui.activeInputTab : null,
      convertedSourceHtml: s.convertedSourceHtml || '',
      convertedSourceLen: (s.convertedSourceHtml || '').length,
    };
  })()`);
}

async function readDomDiagnostics(b) {
  return b.evalJs(`(() => {
    const notices = Array.from(document.querySelectorAll('[data-testid="warning-summary"] .alert, .w2m-notice-stack .alert')).map((el) => ({
      code: el.getAttribute('data-code') || '',
      role: el.getAttribute('role') || '',
      cls: el.getAttribute('class') || '',
      text: (el.innerText || '').replace(/\\s+/g, ' ').trim().slice(0, 300),
      buttons: Array.from(el.querySelectorAll('button')).map((btn) => ({ text: (btn.innerText || '').trim(), action: btn.getAttribute('data-action') || btn.getAttribute('data-recovery-action') || btn.getAttribute('data-role') || '' })),
    }));
    const iframes = Array.from(document.querySelectorAll('iframe')).map((f) => ({
      sandbox: f.getAttribute('sandbox'),
      testid: f.getAttribute('data-testid') || '',
      inLeftBody: Boolean(f.closest('[data-testid="left-body"]')),
    }));
    return { notices, iframes };
  })()`);
}

function sourceAuditFn(spec) {
  // 在页面内解析真实的 s.source.html（后端 API-2 或 API-3 实际交付给流水线的 HTML）
  const rootEl = document.getElementById('root');
  const key = Object.keys(rootEl).find((k) => k.startsWith('__reactContainer$'));
  const seen = new Set();
  let found = null;
  function visit(f) {
    if (!f || typeof f !== 'object' || seen.has(f) || found) return;
    seen.add(f);
    let h = f.memoizedState, guard = 0;
    while (h && typeof h === 'object' && guard < 30) {
      const ms = h.memoizedState;
      if (ms && typeof ms === 'object' && Array.isArray(ms.imageAssets) && ms.load && 'imageMode' in ms && 'settings' in ms && 'result' in ms) { found = ms; return; }
      h = h.next; guard++;
    }
    visit(f.child); visit(f.sibling);
  }
  const hostRoot = rootEl[key];
  visit((hostRoot.stateNode && hostRoot.stateNode.current) || hostRoot);
  if (!found || !found.source || typeof found.source.html !== 'string') return { error: 'Session source.html 不可用' };

  const compact = (s) => (s || '').replace(/[\s\u200b\u200c\u200d\ufeff]+/g, '');
  const doc = new DOMParser().parseFromString(found.source.html, 'text/html');
  const root = doc.querySelector(spec.rootSel) || doc.body;
  const rootCompact = compact(root ? root.textContent || '' : '');
  const bodyCompact = compact(doc.body ? doc.body.textContent || '' : '');
  const rootHtmlSelMatched = Boolean(doc.querySelector(spec.rootSel));

  const preBlocks = root ? Array.from(root.querySelectorAll('pre')) : [];
  const preCompacts = preBlocks.map((p) => compact(p.textContent || ''));
  const viewLines = root ? Array.from(root.querySelectorAll('.view-line')).map((v) => v.textContent || '') : [];
  const viewCompactJoined = viewLines.join(' ').replace(/[\s\u200b\u200c\u200d\ufeff]+/g, '');
  const codeCorpus = preCompacts.join('\n') + '\n' + viewCompactJoined;

  // 源视觉行集合（微信按子 <code> 逐行，其余按 \n 切分，另加 Monaco .view-line）
  const sourceLines = [];
  let maxVisualLinesInBlock = 0;
  for (const p of preBlocks) {
    const codeKids = Array.from(p.children).filter((c) => c.tagName === 'CODE');
    const ls = codeKids.length >= 2
      ? codeKids.map((c) => (c.textContent || '').replace(/\u00a0/g, ' ').replace(/\s+$/g, ''))
      : (p.textContent || '').replace(/\u00a0/g, ' ').split(/\r?\n/).map((l) => l.replace(/\s+$/g, ''));
    const nonEmpty = ls.filter((l) => l.trim().length > 0);
    if (nonEmpty.length > maxVisualLinesInBlock) maxVisualLinesInBlock = nonEmpty.length;
    for (const l of nonEmpty) if (l.trim()) sourceLines.push(l);
  }
  // Monaco 每个顶层编辑器作为一组视觉行
  const editors = root ? Array.from(root.querySelectorAll('.monaco-editor')).filter((e) => !e.parentElement.closest('.monaco-editor') && !e.classList.contains('rename-box')) : [];
  for (const ed of editors) {
    const ls = Array.from(ed.querySelectorAll('.view-line')).map((v) => (v.textContent || '').replace(/\u00a0/g, ' ').trim()).filter(Boolean);
    if (ls.length > maxVisualLinesInBlock) maxVisualLinesInBlock = ls.length;
    sourceLines.push(...ls);
  }
  const sourceLinesCompact = sourceLines.map(compact);

  const bodyClone = doc.body ? doc.body.cloneNode(true) : doc.createElement('div');
  bodyClone.querySelectorAll('script, style, noscript, template').forEach((n) => n.remove());
  const sourceVisibleTextCompact = compact(bodyClone.textContent || '');

  function countOcc(haystack, needle, cap) {
    if (!needle) return 0;
    let cnt = 0, pos = 0;
    while (cnt < cap) {
      const idx = haystack.indexOf(needle, pos);
      if (idx < 0) break;
      cnt++;
      pos = idx + needle.length;
    }
    return cnt;
  }

  return {
    rootHtmlSelMatched,
    rootTextCompactLen: rootCompact.length,
    bodyTextCompactLen: bodyCompact.length,
    sourceVisualMaxLines: maxVisualLinesInBlock,
    textsInRoot: (spec.texts || []).map((t) => rootCompact.includes(compact(t))),
    textsInBody: (spec.texts || []).map((t) => bodyCompact.includes(compact(t))),
    headingsInRoot: (spec.headings || []).map((t) => rootCompact.includes(compact(t))),
    headingsInBody: (spec.headings || []).map((t) => bodyCompact.includes(compact(t))),
    cellsInRoot: (spec.cells || []).map((t) => rootCompact.includes(compact(t))),
    cellsInBody: (spec.cells || []).map((t) => bodyCompact.includes(compact(t))),
    codeInSource: (spec.codeSnippets || []).map((t) => preCompacts.some((pc) => pc.includes(compact(t))) || viewCompactJoined.includes(compact(t)) || compact(root ? root.textContent || '' : '').includes(compact(t))),
    pairSourceSeparate: (spec.linePairs || []).map(([a, b]) => {
      if (!a || !b) return true;
      const ca = compact(a), cb = compact(b);
      for (let i = 0; i < sourceLinesCompact.length; i++) {
        if (!sourceLinesCompact[i].includes(ca)) continue;
        for (let j = i + 1; j < sourceLinesCompact.length; j++) {
          if (sourceLinesCompact[j].includes(cb)) return true;
        }
      }
      return false;
    }),
    outBlockSrcOcc: (spec.outBlockCompacts || []).map((bc) => countOcc(sourceVisibleTextCompact, bc, 3)),
  };
}

async function runSourceAudit(b, sample, outBlockCompacts) {
  const spec = {
    rootSel: sample.contentRootSelector || 'body',
    texts: sample.mustKeepTexts || [],
    headings: sample.mustKeepHeadings || [],
    cells: sample.mustKeepTableCells || [],
    codeSnippets: sample.mustKeepCodeSnippets || [],
    linePairs: sample.codeLinePairs || [],
    outBlockCompacts,
  };
  return b.evalJs(`(${sourceAuditFn.toString()})(${JSON.stringify(spec)})`);
}

function includesInListCompact(list, item) {
  const c = compact(item);
  return list.some((entry) => entry.includes(c));
}

function evaluateContentChecks(sample, ctx) {
  const { st, domInfo, rb, sa, diskCheck, apiStatus, leftPreview, newPageErrors } = ctx;
  const checks = [];
  const push = (name, pass, detail) => checks.push({ name, pass: Boolean(pass), detail });

  push('apiHttp200', apiStatus === 200, { apiStatus });
  push('diskExportMatchesStateMarkdown', diskCheck.matchesState && diskCheck.utf8NoBom && diskCheck.pureLf, diskCheck);
  push('frontmatterValid', rb.hasFrontmatter && !rb.frontmatterError && rb.frontmatterKeys.length > 0, {
    hasFrontmatter: rb.hasFrontmatter,
    frontmatterKeys: rb.frontmatterKeys,
    frontmatterError: rb.frontmatterError,
  });
  push('sourceContainsRootAndAnnotations', sa.rootHtmlSelMatched, { rootSel: sample.contentRootSelector, rootHtmlSelMatched: sa.rootHtmlSelMatched });

  const textPairs = (sample.mustKeepTexts || []).map((item, i) => ({ item, inRoot: sa.textsInRoot[i], inBody: sa.textsInBody[i] }));
  const textMissingInSource = textPairs.filter((x) => !x.inRoot).map((x) => ({ item: x.item, inBodyOutsideRoot: x.inBody }));
  const textEligible = textPairs.filter((x) => x.inRoot);
  const textMissOut = textEligible.filter((x) => !includesInListCompact([rb.plainTextCompact], x.item)).map((x) => x.item);
  push('allAnnotatedTextsInSourceRoot', textMissingInSource.length === 0, { missing: textMissingInSource });
  push('textRecall100OfSourcePresent', textMissOut.length === 0 && textEligible.length === (sample.mustKeepTexts || []).length, {
    total: (sample.mustKeepTexts || []).length, sourcePresent: textEligible.length, hit: textEligible.length - textMissOut.length, missed: textMissOut,
  });

  const headingPairs = (sample.mustKeepHeadings || []).map((item, i) => ({ item, inRoot: sa.headingsInRoot[i], inBody: sa.headingsInBody[i] }));
  const headingMissingInSource = headingPairs.filter((x) => !x.inRoot).map((x) => x.item);
  const headingEligible = headingPairs.filter((x) => x.inRoot);
  const headingMissOut = headingEligible.filter((x) => !includesInListCompact(rb.headingCompacts, x.item)).map((x) => x.item);
  push('allAnnotatedHeadingsInSourceRoot', headingMissingInSource.length === 0, { missing: headingMissingInSource });
  push('headingRecall100InHeadingNodes', headingMissOut.length === 0 && headingEligible.length === (sample.mustKeepHeadings || []).length, {
    total: (sample.mustKeepHeadings || []).length, sourcePresent: headingEligible.length, hit: headingEligible.length - headingMissOut.length, missed: headingMissOut,
  });

  const cellPairs = (sample.mustKeepTableCells || []).map((item, i) => ({ item, inRoot: sa.cellsInRoot[i], inBody: sa.cellsInBody[i] }));
  const cellMissingInSource = cellPairs.filter((x) => !x.inRoot).map((x) => x.item);
  const cellEligible = cellPairs.filter((x) => x.inRoot);
  const cellMissOut = cellEligible.filter((x) => !includesInListCompact(rb.cellCompacts, x.item)).map((x) => x.item);
  push('allAnnotatedCellsInSourceRoot', cellMissingInSource.length === 0, { missing: cellMissingInSource });
  push('tableCellRecall100InTableCells', cellMissOut.length === 0 && cellEligible.length === (sample.mustKeepTableCells || []).length, {
    total: (sample.mustKeepTableCells || []).length, sourcePresent: cellEligible.length, hit: cellEligible.length - cellMissOut.length, missed: cellMissOut,
  });

  if (sample.expectedMainH1) {
    const expCompact = compact(sample.expectedMainH1);
    const h1Compacts = rb.h1Texts.map(compact);
    const firstOk = h1Compacts.length > 0 && h1Compacts[0] === expCompact;
    const countOk = sample.expectedH1Count === null || sample.expectedH1Count === undefined ? true : h1Compacts.length === sample.expectedH1Count;
    push('mainH1MatchesAnnotation', firstOk && countOk, {
      expectedMainH1: sample.expectedMainH1, expectedH1Count: sample.expectedH1Count ?? null,
      actualH1Texts: rb.h1Texts.slice(0, 12), actualH1Count: rb.h1Texts.length, firstOk, countOk,
    });
  }

  if ((sample.minExpectedTables || 0) > 0) {
    push('minExpectedTablesPreserved', rb.tableCount >= sample.minExpectedTables, {
      minExpectedTables: sample.minExpectedTables, actualTables: rb.tableCount, metricsSourceTables: st.metrics?.source?.tables ?? null, metricsMarkdownTables: st.metrics?.markdown?.tables ?? null, sampleTableShapes: rb.tableShapes.slice(0, 6),
    });
  }

  const codePairs = (sample.mustKeepCodeSnippets || []).map((item, i) => ({ item, inSource: sa.codeInSource[i] }));
  const codeMissingInSource = codePairs.filter((x) => !x.inSource).map((x) => x.item);
  const codeEligible = codePairs.filter((x) => x.inSource);
  const codeMissOut = codeEligible.filter((x) => !includesInListCompact(rb.preCompacts, x.item)).map((x) => x.item);
  if ((sample.mustKeepCodeSnippets || []).length > 0) {
    push('allAnnotatedCodeSnippetsInSource', codeMissingInSource.length === 0, { missing: codeMissingInSource });
    push('codeSnippetRecall100InPreBlocks', codeMissOut.length === 0 && codeEligible.length === (sample.mustKeepCodeSnippets || []).length, {
      total: (sample.mustKeepCodeSnippets || []).length, sourcePresent: codeEligible.length, hit: codeEligible.length - codeMissOut.length, missed: codeMissOut,
    });
  }

  if ((sample.codeLinePairs || []).length > 0) {
    const eligibleIdx = (sample.codeLinePairs || []).map((pair, i) => ({ pair, idx: i, srcSeparate: sa.pairSourceSeparate[i] && sa.textsInRoot !== undefined })).filter((x) => x.pair[0] && x.pair[1]);
    const failedPairs = [];
    for (const entry of eligibleIdx) {
      const [a, bStr] = entry.pair;
      const ca = compact(a), cb = compact(bStr);
      let foundSeparate = false;
      for (const pre of rb.preBlocks) {
        const lines = pre.split('\n').map((l) => compact(l));
        for (let i = 0; i < lines.length && !foundSeparate; i++) {
          if (!lines[i].includes(ca)) continue;
          for (let j = i + 1; j < lines.length; j++) {
            if (lines[j].includes(cb)) { foundSeparate = true; break; }
          }
        }
        if (foundSeparate) break;
      }
      if (!foundSeparate) failedPairs.push(entry.pair);
    }
    push('codeLinePairsOnSeparateLines', failedPairs.length === 0, { totalPairs: eligibleIdx.length, failedPairs });
  }

  if ((sa.sourceVisualMaxLines || 0) >= 8) {
    const maxOutPreLines = Math.max(0, ...rb.preBlocks.map((p) => p.split('\n').filter((l) => l.trim().length > 0).length));
    const minNeed = Math.max(3, Math.floor(sa.sourceVisualMaxLines * 0.85));
    push('codeVisualLineCountNotCollapsed', maxOutPreLines >= minNeed, {
      sourceVisualMaxLines: sa.sourceVisualMaxLines, maxRenderedPreLineCount: maxOutPreLines, minNeed,
    });
  }

  if ((sample.mustKeepImages || []).length > 0 || (sample.requiredImageMinCount || 0) > 0) {
    const missingImgs = (sample.mustKeepImages || []).filter((stem) => !rb.imgSrcs.some((src) => src.includes(stem)));
    const allHttp = rb.imgSrcs.every((src) => /^https?:\/\//i.test(src));
    push('requiredImagesPresentAndAbsolute', missingImgs.length === 0 && rb.imgSrcs.length >= (sample.requiredImageMinCount || 0) && allHttp, {
      mustKeepImages: sample.mustKeepImages, missingImgs, imageCount: rb.imgSrcs.length, requiredImageMinCount: sample.requiredImageMinCount || 0, allHttp, sampleImgSrcs: rb.imgSrcs.slice(0, 12),
    });
  }

  if ((sample.forbiddenImageSubstrings || []).length > 0) {
    const badImgs = rb.imgSrcs.filter((src) => (sample.forbiddenImageSubstrings || []).some((sub) => src.includes(sub)));
    push('forbiddenNoiseImagesAbsent', badImgs.length === 0, { badImgs });
  }

  if ((sample.forbiddenNoiseTexts || []).length > 0) {
    const leaked = sample.forbiddenNoiseTexts.filter((t) => rb.plainTextCompact.includes(compact(t)));
    push('forbiddenNoiseTextsAbsent', leaked.length === 0, { leaked });
  }

  const loopbackRe = /^https?:\/\/(localhost|127\.0\.0\.1|\[::1\])(:|\/|$)/i;
  const badHrefs = rb.linkHrefs.filter((h) => loopbackRe.test(h));
  const badImgs = rb.imgSrcs.filter((s) => loopbackRe.test(s));
  const convAttrLoopback = (st.convertedSourceHtml.match(/(?:href|src)="https?:\/\/(?:localhost|127\.0\.0\.1|\[::1\])(?::|\/|")[^"]*"/gi) || []).slice(0, 5);
  push('noLocalhostOrLoopbackLinkImagePollution', badHrefs.length === 0 && badImgs.length === 0 && convAttrLoopback.length === 0, {
    badHrefs: badHrefs.slice(0, 5), badImgs: badImgs.slice(0, 5), convAttrLoopback,
  });

  const unexpectedDups = [];
  for (let i = 0; i < rb.uniqueOutBlockCompacts.length; i++) {
    const bc = rb.uniqueOutBlockCompacts[i];
    const outCnt = rb.outBlockCountsObj[bc] || 0;
    const srcOcc = sa.outBlockSrcOcc[i] || 0;
    if (srcOcc === 1 && outCnt >= 2) {
      unexpectedDups.push({ preview: bc.slice(0, 70), outCount: outCnt, srcOcc });
    }
  }
  push('unexpectedDuplicateBlocksZero', unexpectedDups.length === 0, { count: unexpectedDups.length, samples: unexpectedDups.slice(0, 8) });

  {
    // 全部内容场景检查标题尾随锚点符号 ¶ 或独立 #（排除 C# 等紧贴字母的合法字符）
    const badTrail = rb.headingTexts.filter((h) => h.trim().endsWith('¶') || /\s#$/.test(h.trim()));
    push('headingPermalinkSymbolsCleaned', badTrail.length === 0, { badTrail: badTrail.slice(0, 10) });
  }

  // 格式层级一致性：期望标题层级映射 + 章节先后顺序单调一致
  if (Array.isArray(sample.expectedHeadingLevels) && sample.expectedHeadingLevels.length > 0) {
    const mismatches = [];
    for (const exp of sample.expectedHeadingLevels) {
      const ec = compact(exp.text);
      const matches = rb.headings.filter((h) => compact(h.text) === ec);
      if (!matches.length || !matches.every((h) => h.level === exp.level)) {
        mismatches.push({ expected: exp, found: matches.slice(0, 5) });
      }
    }
    push('headingLevelsMatchAnnotation', mismatches.length === 0, { total: sample.expectedHeadingLevels.length, mismatches });
  }

  if (Array.isArray(sample.orderedSectionAnchors) && sample.orderedSectionAnchors.length > 0) {
    const indices = [];
    const missingOrOutOfOrder = [];
    let pos = 0;
    for (const anchor of sample.orderedSectionAnchors) {
      const ac = compact(anchor);
      let foundIdx = -1;
      for (let i = pos; i < rb.headings.length; i++) {
        if (compact(rb.headings[i].text).includes(ac)) { foundIdx = i; break; }
      }
      if (foundIdx < 0) {
        missingOrOutOfOrder.push(anchor);
        indices.push(null);
      } else {
        indices.push(foundIdx);
        pos = foundIdx + 1;
      }
    }
    push('sectionAnchorOrderMatchesSource', missingOrOutOfOrder.length === 0, {
      anchors: sample.orderedSectionAnchors, indices, missingOrOutOfOrder,
    });
  }

  if ((sample.minExpectedCodeBlocks || 0) > 0) {
    push('minExpectedCodeBlocksPresent', rb.preBlocks.length >= sample.minExpectedCodeBlocks, {
      minExpectedCodeBlocks: sample.minExpectedCodeBlocks, actualPreBlocks: rb.preBlocks.length,
    });
  }

  if (Array.isArray(sample.expectedCodeModels) && sample.expectedCodeModels.length > 0) {
    const modelFails = [];
    for (const m of sample.expectedCodeModels) {
      const ac = compact(m.anchorLine);
      const matched = rb.preBlocks.find((pre) => {
        const nonEmpty = pre.split('\n').filter((l) => l.trim().length > 0).length;
        return compact(pre).includes(ac) && nonEmpty >= m.minNonEmptyLines;
      });
      if (!matched) {
        modelFails.push({
          anchorLine: m.anchorLine,
          minNonEmptyLines: m.minNonEmptyLines,
          candidatePreLineCounts: rb.preBlocks.filter((pre) => compact(pre).includes(ac)).map((pre) => pre.split('\n').filter((l) => l.trim()).length),
        });
      }
    }
    push('fullMonacoModelCodePreservedInOneBlock', modelFails.length === 0, { total: sample.expectedCodeModels.length, modelFails });
  }

  if ((sample.expectedNonCodeTextRatioMin || 0) > 0) {
    const need = (sample.sourceNonCodeTextChars || 0) * sample.expectedNonCodeTextRatioMin;
    push('mainNonCodeTextRetentionMeetsFloor', rb.plainTextCompact.length >= need, {
      actualNonCodePlainCompact: rb.plainTextCompact.length,
      sourceNonCodeTextChars: sample.sourceNonCodeTextChars,
      minRatio: sample.expectedNonCodeTextRatioMin,
      actualRatio: sample.sourceNonCodeTextChars ? Number((rb.plainTextCompact.length / sample.sourceNonCodeTextChars).toFixed(4)) : null,
    });
  }

  push('tableCellsNoLeadingOrTrailingBrArtifacts', rb.edgeBrCellCount === 0, {
    edgeBrCellCount: rb.edgeBrCellCount, samples: rb.edgeBrCellSamples,
  });

  {
    // 非代码正文（排除 pre 与行内 code）经 markdown-it 渲染后不得残留字面 **（CommonMark 定界符未闭合信号）
    const mdIt2 = new MarkdownIt({ html: true, linkify: true });
    const htmlStr = mdIt2.render(stripFrontmatter(st.markdown || '').body || '');
    const domP = new JSDOM('<!DOCTYPE html><html><body>' + htmlStr + '</body></html>').window.document;
    domP.querySelectorAll('pre, code').forEach((n) => n.remove());
    const prose = domP.body.textContent || '';
    const literals = prose.match(/\*\*/g) || [];
    push('noLiteralDoubleAsterisksInRenderedProse', literals.length === 0, {
      literalCount: literals.length,
      sampleSnippets: (prose.match(/.{0,18}\*\*.{0,24}/g) || []).slice(0, 5),
    });
  }

  if (st.metrics && st.metrics.original && st.metrics.source && st.metrics.markdown) {
    push('threeStageFunnelPresentAndNonNegative', st.metrics.original.textChars >= st.metrics.source.textChars && st.metrics.source.textChars >= 0, {
      originalChars: st.metrics.original.textChars, sourceChars: st.metrics.source.textChars, markdownChars: st.metrics.markdown.textChars,
      pipelineMs: st.metrics.pipelineMs, turndownMs: st.metrics.turndownMs, totalMs: st.metrics.totalMs,
    });
  } else {
    push('threeStageFunnelPresentAndNonNegative', false, { metrics: st.metrics });
  }

  const iframeBad = domInfo.iframes.filter((f) => f.sandbox === null || /allow-scripts/i.test(f.sandbox || '') || (f.sandbox || '').includes('allow-same-origin') && !(f.sandbox || '').length);
  // 项目红线：任何状态严禁 allow-scripts 与 allow-same-origin 并存，任何内容 iframe 均禁脚本
  const iframeScripts = domInfo.iframes.filter((f) => (f.sandbox || '').toLowerCase().includes('allow-scripts'));
  push('iframeSandboxNeverAllowsScripts', iframeScripts.length === 0, { iframes: domInfo.iframes, iframeScripts });

  if (leftPreview && !leftPreview.error) {
    const expectedRatioOk = rb.plainTextCompact.length === 0 ? leftPreview.visibleCompactLen > 0 : leftPreview.visibleCompactLen >= rb.plainTextCompact.length * 0.45;
    const h1Ok = !sample.expectedMainH1 || leftPreview.compactText.includes(compact(sample.expectedMainH1));
    push('leftPreviewVisibleAndHasMainContent', expectedRatioOk && h1Ok, {
      leftVisibleCompactLen: leftPreview.visibleCompactLen, markdownPlainCompactLen: rb.plainTextCompact.length, expectedMainH1InLeftPreview: h1Ok, leftH1Sample: leftPreview.h1s,
    });
  } else {
    push('leftPreviewVisibleAndHasMainContent', false, { leftPreview });
  }

  const warningCodes = Array.from(new Set([...st.warnings.map((w) => w.code), ...domInfo.notices.map((n) => n.code)].filter(Boolean)));
  const missingExpectedWarnings = (sample.expectedWarningCodes || []).filter((c) => !warningCodes.includes(c));
  const hitForbiddenWarnings = (sample.forbiddenWarningCodes || []).filter((c) => warningCodes.includes(c));
  if ((sample.expectedWarningCodes || []).length > 0 || (sample.forbiddenWarningCodes || []).length > 0) {
    push('warningCodesMatchExpectation', missingExpectedWarnings.length === 0 && hitForbiddenWarnings.length === 0, {
      expected: sample.expectedWarningCodes || [], forbidden: sample.forbiddenWarningCodes || [], missingExpectedWarnings, hitForbiddenWarnings, actualWarningCodes: warningCodes,
    });
  }

  const mdWithoutCode = st.markdown.replace(/```[\s\S]*?```/g, '');
  const emptyMdLinks = mdWithoutCode.match(/(?<!!)\[\]\([^)]+\)/g) || [];
  push('noEmptyMarkdownLinkSyntaxOutsideCode', emptyMdLinks.length === 0, { emptyMdLinks: emptyMdLinks.slice(0, 8) });
  push('renderedHeadingTextsNoLiteralAsterisks', rb.headingTexts.every((h) => !h.includes('**') && !h.includes('__')), {
    badHeadings: rb.headingTexts.filter((h) => h.includes('**') || h.includes('__')).slice(0, 8),
  });
  push('pageErrorsZero', newPageErrors.length === 0, { newPageErrors });

  void iframeBad;
  return checks;
}

function evaluateSpaShellChecks(sample, ctx) {
  const { st, domInfo, apiStatus, apiResponseBody, switchedInfo, newPageErrors } = ctx;
  const checks = [];
  const push = (name, pass, detail) => checks.push({ name, pass: Boolean(pass), detail });

  push('apiFetchHttp200', apiStatus === 200, { apiStatus });
  const apiCodes = Array.isArray(apiResponseBody?.warnings) ? apiResponseBody.warnings.map((w) => w.code) : [];
  push('backendWarningHasLikelySpaShell', apiCodes.includes('LIKELY_SPA_SHELL'), { apiCodes, htmlLen: apiResponseBody?.html ? String(apiResponseBody.html).length : null });

  const warningCodes = Array.from(new Set([...st.warnings.map((w) => w.code), ...domInfo.notices.map((n) => n.code)].filter(Boolean)));
  push('uiStateHasLikelySpaShellWarning', warningCodes.includes('LIKELY_SPA_SHELL'), { warningCodes, notices: domInfo.notices });

  const spaNotice = domInfo.notices.find((n) => n.code === 'LIKELY_SPA_SHELL');
  push('uiWarningHasFriendlyTitleAndSwitchButton', Boolean(spaNotice) && !/^[A-Z0-9_]+$/.test(spaNotice.text.split(' ')[0] || '') && Boolean(switchedInfo.buttonFoundBeforeClick), {
    spaNoticeText: spaNotice ? spaNotice.text : null,
    buttonsBeforeClick: spaNotice ? spaNotice.buttons : [],
    buttonFoundBeforeClick: switchedInfo.buttonFoundBeforeClick,
    chineseTitle: switchedInfo.noticeTitleBeforeClick,
    rawCodeOnlyTitle: switchedInfo.rawCodeOnlyTitle,
  });

  push('switchToFileActionWorks', switchedInfo.clicked && switchedInfo.inputTabAfter === 'file' && switchedInfo.filePanelVisible && switchedInfo.guideOpen, switchedInfo);
  const iframeScripts = domInfo.iframes.filter((f) => (f.sandbox || '').toLowerCase().includes('allow-scripts'));
  push('iframeSandboxNeverAllowsScripts', iframeScripts.length === 0, { iframes: domInfo.iframes });
  push('pageErrorsZero', newPageErrors.length === 0, { newPageErrors });
  return checks;
}

function findApiRecord(b, endpointSuffix) {
  const list = b.getNetwork((r) => r.method === 'POST' && r.url.includes(endpointSuffix));
  return list.length ? list[list.length - 1] : null;
}

async function runOneScenario(b, ui, origin, sample, tag, evidenceDirs) {
  const originLabel = new URL(origin).port;
  const t0 = Date.now();
  const pageErrStart = b.pageErrors.length;
  const outDir = path.join(evidenceDirs.downloads, tag, originLabel, sample.id);
  fs.mkdirSync(outDir, { recursive: true });

  const scenario = {
    id: sample.id,
    category: sample.category,
    mode: sample.mode,
    url: sample.url,
    origin,
    pass: false,
    checks: [],
    error: null,
  };

  try {
    await ui.openFresh(origin);
    await b.evalJs(`localStorage.removeItem('web2md:prefs:v1'); true`);
    await ui.openFresh(origin);

    if (sample.mode === 'url' || sample.mode === 'url-spa-shell') {
      const before = await readCompactStatus(b);
      b.clearNetwork();
      await ui.submitUrl(sample.url);
      await waitLoadAndConvertSettled(b, before ? before.requestSeq : 0, { timeoutMs: 90000 });
      await sleep(400);
      const st = await getFullSessionSnapshot(b);
      const domInfo = await readDomDiagnostics(b);
      const apiRec = findApiRecord(b, '/api/v1/fetch');
      let apiResponseBody = null;
      if (apiRec) {
        try {
          const r = await b.send('Network.getResponseBody', { requestId: apiRec.requestId });
          apiResponseBody = JSON.parse(r.body || '{}');
        } catch {}
      }

      if (sample.mode === 'url-spa-shell') {
        const switchProbe = await b.evalJs(`(() => {
          const warnBox = document.querySelector('[data-testid="warning-summary"]');
          const spaAlert = document.querySelector('[data-testid="warning-summary"] .alert[data-code="LIKELY_SPA_SHELL"]') || Array.from(document.querySelectorAll('.alert')).find((el) => (el.getAttribute('data-code') || '') === 'LIKELY_SPA_SHELL') || null;
          const allBtns = Array.from(document.querySelectorAll('button'));
          const btn = (spaAlert ? Array.from(spaAlert.querySelectorAll('button')) : []).find((b) => (b.innerText || '').includes('改用网页文件导入')) || allBtns.find((b) => (b.innerText || '').trim() === '改用网页文件导入' && b.offsetParent !== null) || null;
          const titleEl = spaAlert ? spaAlert.querySelector('.alert-title') : null;
          return {
            warningBoxText: warnBox ? warnBox.innerText.slice(0, 400) : '',
            spaAlertText: spaAlert ? spaAlert.innerText.replace(/\\s+/g, ' ').trim().slice(0, 300) : null,
            noticeTitleBeforeClick: titleEl ? titleEl.textContent.trim() : '',
            rawCodeOnlyTitle: titleEl ? /^[A-Z0-9_]+$/.test(titleEl.textContent.trim()) : null,
            buttonFoundBeforeClick: Boolean(btn),
            buttonSelectorHit: btn ? (btn.getAttribute('data-action') || btn.getAttribute('data-recovery-action') || btn.getAttribute('data-role') || btn.className) : null,
          };
        })()`);
        switchProbe.clicked = false;
        if (switchProbe.buttonFoundBeforeClick) {
          await b.evalJs(`(() => {
            const allBtns = Array.from(document.querySelectorAll('button'));
            const btn = allBtns.find((b) => (b.innerText || '').trim() === '改用网页文件导入' && b.offsetParent !== null);
            if (btn) { btn.scrollIntoView({ block: 'center' }); btn.click(); return true; }
            return false;
          })()`);
          await sleep(500);
          switchProbe.clicked = true;
        }
        const afterSwitch = await getFullSessionSnapshot(b);
        switchProbe.inputTabAfter = afterSwitch ? afterSwitch.inputTab : null;
        const panelInfo = await b.evalJs(`(() => {
          const fp = document.querySelector('[data-testid="file-input-panel"]');
          const guide = document.querySelector('#save-guide-box');
          return {
            filePanelVisible: Boolean(fp && fp.offsetParent !== null),
            guideOpen: Boolean(guide && (guide.open === true || guide.hasAttribute('open'))),
          };
        })()`);
        Object.assign(switchProbe, panelInfo);

        scenario.checks = evaluateSpaShellChecks(sample, {
          st, domInfo, apiStatus: apiRec ? apiRec.status : null, apiResponseBody,
          switchedInfo: switchProbe,
          newPageErrors: b.pageErrors.slice(pageErrStart),
        });
        scenario.metrics = st.metrics;
        scenario.warnings = st.warnings;
        scenario.uiDiagnostics = { notices: domInfo.notices, spaSwitch: switchProbe, sourceHtmlLen: st.sourceHtmlLen };
      } else {
        // URL 直抓内容样本：导出 .md 落盘并独立回读
        const exp = await exportViaDialog(b, '[data-role="export-main"]', { downloadDir: outDir, fileName: `${sample.id}-${originLabel}` });
        const mdPath = exp.files.find((f) => f.endsWith('.md')) || exp.files[0];
        const buf = fs.readFileSync(mdPath);
        const diskText = buf.toString('utf8');
        const rb = readbackMarkdownIndependent(diskText);
        const sa = await runSourceAudit(b, sample, rb.uniqueOutBlockCompacts);

        let leftPreview = null;
        try {
          leftPreview = await b.evalInIframe('[data-testid="left-body"] iframe', `(() => {
            const b = document.body;
            if (!b) return { visibleCompactLen: 0, compactText: '', h1s: [] };
            const txt = b.innerText || '';
            return {
              visibleCompactLen: txt.replace(/[\\s\\u200b\\u200c\\u200d\\ufeff]+/g, '').length,
              compactText: txt.replace(/[\\s\\u200b\\u200c\\u200d\\ufeff]+/g, '').slice(0, 30000) + '|TAIL|' + txt.replace(/[\\s\\u200b\\u200c\\u200d\\ufeff]+/g, '').slice(-30000),
              h1s: Array.from(b.querySelectorAll('h1')).map((h) => (h.textContent || '').trim()).slice(0, 5),
            };
          })()`);
          // 中间段也保留：重新完整读取 compactText 长度与匹配（长文本分块截断上面可能影响中部 mainH1，直接取 includes 结果）
          if (sample.expectedMainH1 && leftPreview && !leftPreview.error) {
            leftPreview.compactText = await b.evalInIframe('[data-testid="left-body"] iframe', `(() => {
              const t = (document.body && document.body.innerText) || '';
              const c = t.replace(/[\\s\\u200b\\u200c\\u200d\\ufeff]+/g, '');
              return c.length <= 500000 ? c : (c.includes(${JSON.stringify(compact(sample.expectedMainH1))}) ? ${JSON.stringify(compact(sample.expectedMainH1))} : c.slice(0, 500000));
            })()`);
          }
        } catch (e) {
          leftPreview = { error: String(e.message || e).slice(0, 200) };
        }

        scenario.checks = evaluateContentChecks(sample, {
          st, domInfo, rb, sa, leftPreview,
          apiStatus: apiRec ? apiRec.status : null,
          diskCheck: {
            path: path.relative(rootDir, mdPath),
            sha256: sha256(buf),
            byteLength: buf.length,
            utf8NoBom: !(buf[0] === 0xef && buf[1] === 0xbb && buf[2] === 0xbf),
            pureLf: !diskText.includes('\r'),
            matchesState: diskText === st.markdown,
          },
          newPageErrors: b.pageErrors.slice(pageErrStart),
        });
        scenario.metrics = st.metrics;
        scenario.warnings = st.warnings.map((w) => ({ code: w.code, source: w.source, message: w.message }));
        scenario.readbackSummary = {
          mdSha256: sha256(buf), mdChars: diskText.length,
          h1Count: rb.h1Texts.length, h1Texts: rb.h1Texts.slice(0, 6),
          headingCount: rb.headingTexts.length, tableCount: rb.tableCount,
          preCount: rb.preBlocks.length, maxPreLines: Math.max(0, ...rb.preBlocks.map((p) => p.split('\n').length)),
          imgCount: rb.imgSrcs.length, sampleImgSrcs: rb.imgSrcs.slice(0, 8),
          sourceVisualMaxLines: sa.sourceVisualMaxLines,
          sourceTextCompactLen: sa.rootTextCompactLen,
        };

        // PRD P0-5 用例 4 补充核验：切换「全文去噪」找回 smart 未纳入的卡片分区标题，且不重新请求后端抓取
        if (sample.secondaryDenoisedFull) {
          const fetchCountBefore = b.getNetwork((r) => r.method === 'POST' && r.url.includes('/api/v1/fetch')).length;
          const beforeMode = await readCompactStatus(b);
          await b.click('[data-content-mode="denoised-full"]');
          await waitRecomputeSettled(b, beforeMode ? beforeMode.computeSeq : 0, 45000);
          await sleep(200);
          const st2 = await getFullSessionSnapshot(b);
          const fetchCountAfter = b.getNetwork((r) => r.method === 'POST' && r.url.includes('/api/v1/fetch')).length;
          const rb2 = readbackMarkdownIndependent(st2.markdown);
          const wanted = sample.secondaryDenoisedFull.mustKeepHeadings || [];
          const missed2 = wanted.filter((h) => !includesInListCompact(rb2.headingCompacts, h));
          scenario.checks.push({
            name: 'denoisedFullRecoversCardSectionHeadingsWithoutRefetch',
            pass: st2.contentMode === 'denoised-full' && missed2.length === 0 && fetchCountAfter === fetchCountBefore,
            detail: {
              mode: st2.contentMode, wantedHeadings: wanted, missedHeadings: missed2,
              fetchCountBefore, fetchCountAfter, mdCharsDenoisedFull: st2.markdown.length, headingsCountDenoisedFull: rb2.headingTexts.length,
            },
          });
          // 恢复默认智能正文供截图与后续场景检查
          const beforeRestore = await readCompactStatus(b);
          await b.click('[data-content-mode="smart"]');
          await waitRecomputeSettled(b, beforeRestore ? beforeRestore.computeSeq : 0, 45000);
        }
      }
    } else if (sample.mode === 'file-mhtml') {
      const absFixture = path.resolve(rootDir, sample.fixtureRelPath);
      if (!fs.existsSync(absFixture)) throw new Error(`缺少本地 MHTML 测试文件（请先运行原页 MHTML 采集）: ${absFixture}`);
      await ui.ensureInputTab('file');
      await b.waitFor(`Boolean(document.querySelector('[data-testid="file-input"]'))`, 10000);
      const before = await readCompactStatus(b);
      b.clearNetwork();
      await b.setFiles('[data-testid="file-input"]', [absFixture]);
      await waitLoadAndConvertSettled(b, before ? before.requestSeq : 0, { timeoutMs: 120000 });
      await sleep(500);

      const st = await getFullSessionSnapshot(b);
      const domInfo = await readDomDiagnostics(b);
      const apiRec = findApiRecord(b, '/api/v1/files/parse');
      const exp = await exportViaDialog(b, '[data-role="export-main"]', { downloadDir: outDir, fileName: `${sample.id}-${originLabel}` });
      const mdPath = exp.files.find((f) => f.endsWith('.md')) || exp.files[0];
      const buf = fs.readFileSync(mdPath);
      const diskText = buf.toString('utf8');
      const rb = readbackMarkdownIndependent(diskText);
      const sa = await runSourceAudit(b, sample, rb.uniqueOutBlockCompacts);

      let leftPreview = null;
      try {
        leftPreview = await b.evalInIframe('[data-testid="left-body"] iframe', `(() => {
          const b = document.body;
          const t = b ? (b.innerText || '') : '';
          const c = t.replace(/[\\s\\u200b\\u200c\\u200d\\ufeff]+/g, '');
          return { visibleCompactLen: c.length, compactText: c.length <= 500000 ? c : c.slice(0, 250000) + c.slice(-250000), h1s: Array.from(b.querySelectorAll('h1')).map((h) => (h.textContent || '').trim()).slice(0, 5) };
        })()`);
      } catch (e) {
        leftPreview = { error: String(e.message || e).slice(0, 200) };
      }

      scenario.checks = evaluateContentChecks(sample, {
        st, domInfo, rb, sa, leftPreview,
        apiStatus: apiRec ? apiRec.status : null,
        diskCheck: {
          path: path.relative(rootDir, mdPath),
          sha256: sha256(buf),
          byteLength: buf.length,
          utf8NoBom: !(buf[0] === 0xef && buf[1] === 0xbb && buf[2] === 0xbf),
          pureLf: !diskText.includes('\r'),
          matchesState: diskText === st.markdown,
        },
        newPageErrors: b.pageErrors.slice(pageErrStart),
      });
      scenario.metrics = st.metrics;
      scenario.warnings = st.warnings.map((w) => ({ code: w.code, source: w.source, message: w.message }));
      scenario.fileInfo = { mhtmlSha256: sha256(fs.readFileSync(absFixture)), mhtmlBytes: fs.statSync(absFixture).size, parsedHtmlChars: st.sourceHtmlLen, baseUrl: st.baseUrl, title: st.title, charset: st.charset, fileSourceType: st.sourceType };
      scenario.readbackSummary = {
        mdSha256: sha256(buf), mdChars: diskText.length,
        h1Count: rb.h1Texts.length, h1Texts: rb.h1Texts.slice(0, 6),
        headingCount: rb.headingTexts.length, tableCount: rb.tableCount,
        preCount: rb.preBlocks.length, maxPreLines: Math.max(0, ...rb.preBlocks.map((p) => p.split('\n').length)),
        imgCount: rb.imgSrcs.length, sampleImgSrcs: rb.imgSrcs.slice(0, 10),
        sourceVisualMaxLines: sa.sourceVisualMaxLines,
        sourceTextCompactLen: sa.rootTextCompactLen,
      };
    }

    scenario.pass = scenario.checks.length > 0 && scenario.checks.every((c) => c.pass);
    try {
      scenario.screenshot = path.relative(rootDir, await b.screenshot(path.join(evidenceDirs.screenshots, `${tag}-${originLabel}-${sample.id}.png`)));
    } catch {}
  } catch (err) {
    scenario.error = String(err && err.stack ? err.stack : err).slice(0, 1500);
    scenario.pass = false;
    try {
      scenario.screenshot = path.relative(rootDir, await b.screenshot(path.join(evidenceDirs.screenshots, `${tag}-${originLabel}-${sample.id}-exception.png`)));
    } catch {}
  }

  scenario.elapsedMs = Date.now() - t0;
  const failedNames = (Array.isArray(scenario.checks) ? scenario.checks : []).filter((c) => !c.pass).map((c) => c.name);
  console.log(`[${scenario.pass ? 'PASS' : 'FAIL'}] ${originLabel} ${sample.id} (${scenario.mode}) ${scenario.elapsedMs}ms${scenario.error ? ' ERR=' + scenario.error.split('\n')[0] : ''} failedChecks=${JSON.stringify(failedNames)}`);
  return scenario;
}

async function main() {
  const argVal = (prefix, dflt) => {
    const a = process.argv.find((x) => x.startsWith(prefix + '='));
    return a ? a.slice(prefix.length + 1) : dflt;
  };
  const origins = argVal('--origins', '18080,5180').split(',').filter(Boolean).map((p) => (p.startsWith('http') ? p : `http://127.0.0.1:${p}`));
  const only = argVal('--only', '').split(',').filter(Boolean);
  const tag = argVal('--tag', 'run');
  const annPath = path.join(rootDir, 'tests', 'fixtures', 'typical-real-sites', 'annotations.json');
  const annBuf = fs.readFileSync(annPath);
  const ann = JSON.parse(annBuf.toString('utf8'));
  const samples = ann.samples.filter((s) => !only.length || only.includes(s.id));

  const evidRoot = process.env.W2M_TYPICAL_EVIDENCE_DIR
    ? path.resolve(process.env.W2M_TYPICAL_EVIDENCE_DIR)
    : path.join(rootDir, 'docs', 'test', 'evidence', 'M1', 'M1-7-r3');
  const evidenceDirs = {
    root: evidRoot,
    screenshots: path.join(evidRoot, 'screenshots'),
    downloads: path.join(rootDir, 'tests', '.artifacts', 'typical-real-sites', 'downloads'),
  };
  fs.mkdirSync(evidenceDirs.screenshots, { recursive: true });
  fs.mkdirSync(evidenceDirs.downloads, { recursive: true });

  const startedAt = new Date().toISOString();
  const allScenarios = [];
  for (const origin of origins) {
    const b = await launchBrowser();
    try {
      const ui = makeUiHelpers(b);
      for (const sample of samples) {
        const row = await runOneScenario(b, ui, origin, sample, tag, evidenceDirs);
        allScenarios.push(row);
        fs.writeFileSync(path.join(evidenceDirs.root, `typical-real-sites-${tag}.partial.json`), JSON.stringify({ annotationSha256: sha256(annBuf), scenarios: allScenarios }, null, 2), 'utf8');
        await sleep(1000);
      }
    } finally {
      await b.close();
    }
  }

  const passCount = allScenarios.filter((s) => s.pass).length;
  const report = {
    tag,
    startedAt,
    finishedAt: new Date().toISOString(),
    gitHead: null,
    annotationPath: path.relative(rootDir, annPath),
    annotationSha256: sha256(annBuf),
    origins,
    totalScenarios: allScenarios.length,
    passedScenarios: passCount,
    allPassed: passCount === allScenarios.length,
    scenarios: allScenarios,
  };
  try {
    report.gitHead = require('child_process').execFileSync('git', ['rev-parse', 'HEAD'], { cwd: rootDir, encoding: 'utf8' }).trim();
  } catch {}
  const reportPath = path.join(evidenceDirs.root, `typical-real-sites-${tag}.json`);
  fs.writeFileSync(reportPath, JSON.stringify(report, null, 2), 'utf8');
  console.log(`\nSummary [${tag}]: ${passCount}/${allScenarios.length} passed, allPassed=${report.allPassed}, report=${path.relative(rootDir, reportPath)}`);
  process.exitCode = report.allPassed ? 0 : 2;
}

if (require.main === module) {
  main().catch((err) => {
    console.error(err);
    process.exit(1);
  });
}
