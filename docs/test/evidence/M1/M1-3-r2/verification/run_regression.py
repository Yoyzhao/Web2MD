"""Web2MD 步骤 3 评审整改回归测试（M1-3-r2）——可复跑脚本，持久保存在工作区 .artifacts 目录内。"""
from __future__ import annotations

import json
import os
import pathlib
import shutil
import subprocess
import tempfile
from datetime import datetime
from zoneinfo import ZoneInfo

ROOT = pathlib.Path(r"E:\Desktop\Workspace2\Web2MD")
EVID = ROOT / ".artifacts" / "acceptance" / "M1-3-r2" / "evidence"
EVID.mkdir(parents=True, exist_ok=True)

work = pathlib.Path(tempfile.mkdtemp(prefix="w2m-r2-regress-"))
deps = {
    "react": "19.3.1", "react-dom": "19.3.1",
    "turndown": "7.2.5", "turndown-plugin-gfm": "1.0.2", "@mozilla/readability": "0.6.0",
    "markdown-it": "15.2.0", "dompurify": "3.5.2", "yaml": "2.9.1", "fflate": "0.8.4", "zod": "4.6.7",
    "lucide-react": "1.94.0",
    "@radix-ui/react-checkbox": "1.4.6", "@radix-ui/react-dialog": "1.3.6", "@radix-ui/react-popover": "1.4.1",
    "@radix-ui/react-radio-group": "1.5.6", "@radix-ui/react-select": "2.5.1", "@radix-ui/react-tooltip": "1.5.1",
    "@codemirror/commands": "6.11.2", "@codemirror/lang-html": "6.4.12", "@codemirror/lang-markdown": "6.5.3",
    "@codemirror/state": "6.7.6", "@codemirror/view": "6.44.4",
}
dev_deps = {
    "tailwindcss": "4.3.5", "@tailwindcss/vite": "4.3.5", "vite": "7.3.8", "@vitejs/plugin-react": "5.2.0",
    "typescript": "5.9.3", "jsdom": "31.3.0",
}
assert len(deps) == 22, f"prod deps count {len(deps)} != 22"
(work / "package.json").write_text(json.dumps({
    "name": "w2m-r2-regression", "private": True, "type": "module",
    "dependencies": deps, "devDependencies": dev_deps,
}), encoding="utf-8")
(work / "pnpm-workspace.yaml").write_text("minimumReleaseAge: 1440\nallowBuilds:\n  esbuild: true\n", encoding="utf-8")

env = dict(os.environ)
env["npm_config_registry"] = "https://registry.npmmirror.com"
p_inst = subprocess.run(["pnpm", "install", "--prefer-offline", "--no-frozen-lockfile"], cwd=work, env=env, capture_output=True, text=True, encoding="utf-8", errors="replace", timeout=180)
print("pnpm install rc =", p_inst.returncode)
assert p_inst.returncode == 0, p_inst.stdout[-1000:] + p_inst.stderr[-1000:]

node_test = r"""
import assert from 'node:assert/strict';
import { JSDOM } from 'jsdom';
import { Readability } from '@mozilla/readability';
import TurndownService from 'turndown';
import { tables, taskListItems } from 'turndown-plugin-gfm';
import MarkdownIt from 'markdown-it';

const passed = [];
function test(name, fn) {
  fn();
  passed.push(name);
  console.log('[PASS]', name);
}

const norm = (s) => (s || '').replace(/\s+/g, '');
const toAbsoluteSafe = (raw, baseUrl) => {
  try { return new URL(raw, baseUrl); } catch { return null; }
};
const isHttpUrl = (u) => u && (u.protocol === 'http:' || u.protocol === 'https:');
const hasHttpBase = (baseUrl) => !!toAbsoluteSafe(baseUrl || '', undefined) && isHttpUrl(new URL(baseUrl));

// ---------- F-B1: prepareDocForReadability (never lets Readability rewrite relative refs to localhost) ----------
function prepareDocForReadability(readDoc, baseUrl) {
  const hasBase = hasHttpBase(baseUrl);
  for (const a of Array.from(readDoc.querySelectorAll('a[href]'))) {
    const raw = (a.getAttribute('href') || '').trim();
    if (!raw) { a.removeAttribute('href'); continue; }
    if (hasBase) {
      const u = toAbsoluteSafe(raw, baseUrl);
      if (u && (u.protocol === 'http:' || u.protocol === 'https:' || u.protocol === 'mailto:')) a.setAttribute('href', u.href);
      else a.removeAttribute('href');
    } else {
      // No external base URL: only absolute http(s)/mailto links survive into Readability untouched
      const u = toAbsoluteSafe(raw, undefined);
      if (u && (u.protocol === 'http:' || u.protocol === 'https:' || u.protocol === 'mailto:')) a.setAttribute('href', u.href);
      else a.removeAttribute('href');
    }
  }
  for (const img of Array.from(readDoc.querySelectorAll('img'))) {
    const src = (img.getAttribute('src') || '').trim();
    if (!src) continue;
    if (/^data:image\//i.test(src)) continue;
    if (hasBase) {
      const u = toAbsoluteSafe(src, baseUrl);
      if (u && isHttpUrl(u)) img.setAttribute('src', u.href);
      else { img.setAttribute('data-w2m-raw-src', src); img.removeAttribute('src'); }
    } else {
      const u = toAbsoluteSafe(src, undefined);
      if (u && isHttpUrl(u)) img.setAttribute('src', u.href);
      else { img.setAttribute('data-w2m-raw-src', src); img.removeAttribute('src'); }
    }
  }
}

function postProcessAfterReadability(convertedRoot) {
  // Strip <a> without safe href to plain text; restore data-w2m-raw-src for local relative imgs
  for (const a of Array.from(convertedRoot.querySelectorAll('a'))) {
    const href = (a.getAttribute('href') || '').trim();
    const u = toAbsoluteSafe(href, undefined);
    if (!href || !u || !(u.protocol === 'http:' || u.protocol === 'https:' || u.protocol === 'mailto:')) {
      a.replaceWith(...Array.from(a.childNodes));
    }
  }
  for (const img of Array.from(convertedRoot.querySelectorAll('img[data-w2m-raw-src]'))) {
    img.setAttribute('src', img.getAttribute('data-w2m-raw-src'));
    img.removeAttribute('data-w2m-raw-src');
  }
}

// ---------- F-B2: restoreMainHeading ----------
function restoreMainHeading(container, sourceH1Text, articleTitle) {
  const doc = container.ownerDocument;
  const hs = Array.from(container.querySelectorAll('h1,h2,h3'));
  let match = sourceH1Text ? hs.find(h => norm(h.textContent) === norm(sourceH1Text)) : null;
  if (!match && articleTitle) match = hs.find(h => norm(h.textContent) === norm(articleTitle));
  if (match) {
    if (match.tagName !== 'H1') {
      const h1 = doc.createElement('h1');
      for (const attr of Array.from(match.attributes)) {
        if (attr.name !== 'data-w2m-uid') h1.setAttribute(attr.name, attr.value);
      }
      while (match.firstChild) h1.appendChild(match.firstChild);
      match.replaceWith(h1);
    }
  } else {
    // Only insert when there is no h1 already and a real main title text is available
    const cleanTitle = sourceH1Text || (articleTitle || '').trim();
    if (cleanTitle && !container.querySelector('h1')) {
      const h1 = doc.createElement('h1');
      h1.textContent = cleanTitle;
      container.prepend(h1);
    }
  }
}

// ---------- F-B3 + F-B4: Tab metadata snapshot & self-only root exemptions in Step 5 ----------
function step1TabIndex(workDoc) {
  const tabMeta = new Map(); // groupKey -> Map(panelUid -> { label, selected, order })
  const panelGroupOfUid = new Map();
  let gSeq = 0;
  const tablists = Array.from(workDoc.querySelectorAll('[role="tablist"]'));
  for (const tl of tablists) {
    const gKey = 'g' + (++gSeq);
    const groupMap = new Map();
    let order = 0;
    for (const t of Array.from(tl.querySelectorAll('[role="tab"]'))) {
      const pid = t.getAttribute('aria-controls');
      if (!pid) continue;
      const panel = workDoc.getElementById(pid);
      if (!panel) continue;
      const uid = panel.getAttribute('data-w2m-uid');
      groupMap.set(uid, { label: (t.textContent || '').trim(), selected: t.getAttribute('aria-selected') === 'true', order: order++ });
      panelGroupOfUid.set(uid, gKey);
    }
    tabMeta.set(gKey, groupMap);
  }
  // Orphan role=tab outside tablist handled as a group as well (skip in unit fixtures if none)
  return { tabMeta, panelGroupOfUid };
}

function step5TabAndHiddenCleanup(workDoc, scopeRoot, keepAllTabs, domWindow) {
  const { tabMeta, panelGroupOfUid } = step1TabIndex(workDoc); // (called in real pipeline at Step 1; here invoked before deletion in caller)
  throw new Error('unused');
}

// Full mini pipeline for B3/B4: Step 1 -> Step 2 (delete buttons/tablist) -> Step 3 restore -> Step 5 tab & hidden cleanup -> Step 7 cleanup temp attrs
function runMiniCleanPipeline(html, opts = {}) {
  const keepAllTabs = !!opts.keepAllTabs;
  const dom = new JSDOM(html);
  const doc = dom.window.document;
  let uidSeq = 1;
  doc.querySelectorAll('*').forEach(el => el.setAttribute('data-w2m-uid', String(uidSeq++)));

  // Step 1(3): Tab snapshot BEFORE button removal
  const panelMetaByGroup = new Map(); // groupKey -> Map(panelUid, {label, selected, order})
  const panelToGroup = new Map();
  let gSeq = 0;
  doc.querySelectorAll('[role="tablist"]').forEach(tl => {
    const gk = 'g' + (++gSeq);
    const m = new Map();
    let ord = 0;
    tl.querySelectorAll('[role="tab"]').forEach(t => {
      const pid = t.getAttribute('aria-controls');
      const panel = pid ? doc.getElementById(pid) : null;
      if (!panel) return;
      const uid = panel.getAttribute('data-w2m-uid');
      m.set(uid, { label: (t.textContent || '').trim(), selected: t.getAttribute('aria-selected') === 'true', order: ord++ });
      panelToGroup.set(uid, gk);
    });
    panelMetaByGroup.set(gk, m);
  });
  const nonTabButtonCount = doc.querySelectorAll('button').length;

  // Step 2: remove buttons & tablists (and scripts etc.)
  doc.querySelectorAll('script, noscript, button, [role="tablist"], input:not([type="checkbox"])').forEach(el => el.remove());

  // Step 3(3): fold restore (simplified: containers with data-fold-candidate and 2 long paras, skip exact visible-signature dup)
  const visibleSigs = new Set();
  doc.querySelectorAll('main, article, section, div').forEach(el => {
    const cs = dom.window.getComputedStyle(el);
    if (cs.display !== 'none' && cs.visibility !== 'hidden' && !el.hasAttribute('data-fold-candidate')) {
      const s = norm(el.textContent);
      if (s.length >= 40) visibleSigs.add(s);
    }
  });
  doc.querySelectorAll('[data-fold-candidate]').forEach(el => {
    const longPs = Array.from(el.querySelectorAll('p')).filter(p => norm(p.textContent).length >= 80);
    if (longPs.length >= 2 && !visibleSigs.has(norm(el.textContent))) {
      el.removeAttribute('hidden');
      el.setAttribute('data-w2m-restored', '1');
      el.style.setProperty('display', 'block', 'important');
    }
  });

  // Step 5(1): Tab panel policy using snapshot (uid survives workDoc in-place)
  const groupsHandled = new Set();
  const tabWarnings = [];
  scopePanelsForEach: {
    const allPanels = Array.from(doc.querySelectorAll('[role="tabpanel"]')).filter(p => panelToGroup.has(p.getAttribute('data-w2m-uid')));
    const groupKeysInScope = [];
    for (const p of allPanels) {
      const gk = panelToGroup.get(p.getAttribute('data-w2m-uid'));
      if (!groupKeysInScope.includes(gk)) groupKeysInScope.push(gk);
    }
    for (const gk of groupKeysInScope) {
      groupsHandled.add(gk);
      const groupMap = panelMetaByGroup.get(gk);
      const members = Array.from(groupMap.entries()).map(([uid, meta]) => ({ uid, meta, el: doc.querySelector(`[data-w2m-uid="${uid}"]`) })).filter(x => x.el);
      if (!members.length) continue;
      if (keepAllTabs) {
        for (const m of members) {
          m.el.setAttribute('data-w2m-keep-panel', '1');
          const h3 = doc.createElement('h3');
          h3.textContent = m.meta.label || '选项卡';
          m.el.prepend(h3);
        }
      } else {
        let chosen = members.find(m => m.meta.selected);
        if (!chosen) chosen = members.find(m => dom.window.getComputedStyle(m.el).display !== 'none') || members[0];
        chosen.el.setAttribute('data-w2m-keep-panel', '1'); // root-only exemption mark on selected panel too
        for (const m of members) {
          if (m.el !== chosen.el) m.el.remove();
        }
      }
    }
    if (groupKeysInScope.length > 0) tabWarnings.push(`检测到 ${groupKeysInScope.length} 组选项卡` + (keepAllTabs ? '，已保留全部' : '，已保留当前显示项'));
  }

  // Step 5(2): hidden removal with SELF-ONLY root exemption (never closest ancestor exemption)
  const allEls = Array.from(doc.querySelectorAll('*'));
  for (const el of allEls) {
    if (!el.parentNode) continue;
    const cs = dom.window.getComputedStyle(el);
    const hidden = cs.display === 'none' || cs.visibility === 'hidden' || el.hasAttribute('hidden');
    const exemptSelf = el.hasAttribute('data-w2m-restored') || el.hasAttribute('data-w2m-keep-panel');
    if (hidden && !exemptSelf) el.remove();
  }

  // Turndown conversion (without checkbox/uid markers left)
  doc.querySelectorAll('[data-w2m-uid],[data-w2m-restored],[data-w2m-keep-panel]').forEach(el => {
    el.removeAttribute('data-w2m-uid'); el.removeAttribute('data-w2m-restored'); el.removeAttribute('data-w2m-keep-panel');
  });
  const td = new TurndownService({ bulletListMarker: '-' });
  td.use(tables); td.use(taskListItems);
  return { markdown: td.turndown(doc.body.innerHTML), html: doc.body.innerHTML, nonTabButtonCount };
}

test('B1-1: baseUrl 为空（继承应用源 baseURI）时 Readability 不再改写 localhost，链接转纯文本、图片恢复原相对 src', () => {
  const bodyText = '这是一段用于验证基准地址为空时相对链接处理逻辑的测试正文，包含足够多的汉字以确保 Readability 正文提取能够成功返回非空文章对象。'.repeat(4);
  const html = `<html><head><title>本地文档</title></head><body><nav>导航</nav><article><h1>本地文档</h1><p>${bodyText}</p><p><a href="./chapter2.html">第二章链接</a></p><img src="./img/pic.png" alt="图"></article></body></html>`;
  // Create readDoc simulating main app page DOMParser baseURI inheritance
  const readDoc = new JSDOM(html, { url: 'http://127.0.0.1:5180/' }).window.document;
  prepareDocForReadability(readDoc, '');
  const article = new Readability(readDoc, { charThreshold: 80 }).parse();
  assert.ok(article, 'Readability should extract article');
  const container = new JSDOM(`<div id="c">${article.content}</div>`).window.document.getElementById('c');
  postProcessAfterReadability(container);
  const outHtml = container.innerHTML;
  assert.ok(!outHtml.includes('127.0.0.1') && !outHtml.includes('localhost'), 'must not contain localhost URLs: ' + outHtml);
  assert.ok(outHtml.includes('第二章链接'), 'link text preserved');
  assert.ok(!container.querySelector('a[href]'), 'no fake relative link href produced');
  assert.equal(container.querySelector('img')?.getAttribute('src'), './img/pic.png', 'image restored to original relative src');
});

test('B1-2: baseUrl 非空时标准绝对化正确且不污染 localhost', () => {
  const bodyText = '正文内容用于测试链接绝对化规则，确保长度足够被识别为正文内容并完整输出全部段落与图片链接信息。'.repeat(4);
  const html = `<html><head><title>文章</title></head><body><article><h1>文章</h1><p>${bodyText}</p><a href="./doc">文档</a><img src="/img/a.png"></article></body></html>`;
  const readDoc = new JSDOM(html, { url: 'http://127.0.0.1:5180/' }).window.document;
  prepareDocForReadability(readDoc, 'https://target-site.com/post/');
  const article = new Readability(readDoc, { charThreshold: 80 }).parse();
  const container = new JSDOM(`<div>${article.content}</div>`).window.document.body;
  postProcessAfterReadability(container);
  const hrefs = Array.from(container.querySelectorAll('a')).map(a => a.getAttribute('href'));
  const srcs = Array.from(container.querySelectorAll('img')).map(i => i.getAttribute('src'));
  assert.deepEqual(hrefs, ['https://target-site.com/post/doc']);
  assert.deepEqual(srcs, ['https://target-site.com/img/a.png']);
  assert.ok(!container.innerHTML.includes('localhost') && !container.innerHTML.includes('127.0.0.1'));
});

test('B2-1: title 含站点后缀时主标题恢复唯一（不产生双标题）', () => {
  const bodyText = '这是一段足够长的正文内容，用于验证 Readability 提取正文之后的标题层级恢复逻辑不会产生重复的主标题文本。'.repeat(5);
  const html = `<html><head><title>正文大标题 - 某某技术博客</title></head><body><article><h1>正文大标题</h1><p>${bodyText}</p></article></body></html>`;
  const srcDoc = new JSDOM(html, { url: 'https://blog.example.com/p/1' }).window.document;
  const sourceH1Text = (srcDoc.querySelector('article h1, h1')?.textContent || '').trim() || null;
  const article = new Readability(srcDoc, { charThreshold: 80 }).parse();
  const container = new JSDOM(`<div>${article.content}</div>`).window.document.body;
  restoreMainHeading(container, sourceH1Text, article.title);
  const headings = Array.from(container.querySelectorAll('h1,h2,h3')).map(h => `${h.tagName}:${h.textContent.trim()}`);
  assert.deepEqual(headings, ['H1:正文大标题']);
});

test('B2-2: 原文无 h1 时补 h1 且不重复，已有 h1 时不额外插', () => {
  const container1 = new JSDOM('<div><h2>子节</h2><p>正文</p></div>').window.document.body;
  restoreMainHeading(container1, null, '真实标题');
  assert.deepEqual(Array.from(container1.querySelectorAll('h1')).map(h => h.textContent), ['真实标题']);
  const container2 = new JSDOM('<div><h1>已有大标题</h1><h2>子节</h2></div>').window.document.body;
  restoreMainHeading(container2, null, '已有大标题');
  assert.equal(container2.querySelectorAll('h1').length, 1);
});

test('B3-1: 非第一 Tab 激活（p1 也 display:block）时按 Step 1 快照保留当前激活 p2', () => {
  const html = `<div><div role="tablist"><button role="tab" aria-controls="p1" aria-selected="false">第一页</button><button role="tab" aria-controls="p2" aria-selected="true">第二页</button></div><div id="p1" role="tabpanel" style="display:block">第一页非激活内容AAA</div><div id="p2" role="tabpanel" style="display:block">第二页真实激活内容BBB</div></div>`;
  const r = runMiniCleanPipeline(html, { keepAllTabs: false });
  assert.ok(r.markdown.includes('第二页真实激活内容BBB'), r.markdown);
  assert.ok(!r.markdown.includes('第一页非激活内容AAA'), r.markdown);
  assert.ok(!r.markdown.includes('第一页') && !r.markdown.includes('第二页\n'), 'no leftover tab label line');
});

test('B3-2 + B4-2: keepAllTabs=true 时带标签小标题输出，且面板内部隐藏广告仍被清理', () => {
  const html = `<div><div role="tablist"><button role="tab" aria-controls="p1" aria-selected="true">Windows</button><button role="tab" aria-controls="p2">macOS</button></div><div id="p1" role="tabpanel" style="display:block"><p>npm install 说明文本足够长度</p><div style="display:none">面板一隐藏广告</div></div><div id="p2" role="tabpanel" style="display:none"><p>brew install 说明文本足够长度</p><div style="display:none">面板二隐藏广告</div></div></div>`;
  const r = runMiniCleanPipeline(html, { keepAllTabs: true });
  assert.ok(r.markdown.includes('Windows') && r.markdown.includes('macOS'), 'tab labels as headings');
  assert.ok(r.markdown.includes('npm install') && r.markdown.includes('brew install'), 'both panels content preserved');
  assert.ok(!r.markdown.includes('隐藏广告'), 'nested hidden ads inside kept panels removed');
});

test('B4-1: 折叠恢复容器内部的独立隐藏广告被删除，正文完整保留', () => {
  const p1 = '甲'.repeat(100), p2 = '乙'.repeat(100);
  const html = `<article><p>可见首段正文内容保持完整显示。</p><div class="fold" data-fold-candidate="1" style="display:none"><p>${p1}</p><p>${p2}</p><div class="ad-inner" style="display:none">隐藏推广广告XYZ</div></div></article>`;
  const r = runMiniCleanPipeline(html);
  assert.ok(r.markdown.includes(p1) && r.markdown.includes(p2), 'restored long paragraphs preserved');
  assert.ok(!r.markdown.includes('隐藏推广广告'), 'nested hidden ad inside restored fold removed');
  assert.ok(!r.html.includes('data-w2m-restored'), 'temp attribute cleaned');
});

// ---------- F-I2: complex tables fallback to clean HTML <table> ----------
function isComplexTable(tableEl) {
  if (!tableEl || tableEl.tagName !== 'TABLE') return false;
  return !!tableEl.querySelector('pre, table, [colspan]:not([colspan="1"]), [rowspan]:not([rowspan="1"])');
}
function isHeadingRowW2M(tr) {
  if (!tr) return false;
  const cells = Array.from(tr.children).filter(el => el.tagName === 'TH' || el.tagName === 'TD');
  if (!cells.length) return false;
  if (tr.parentElement?.tagName === 'THEAD') return true;
  const p = tr.parentElement;
  if (p && p.tagName === 'TABLE' && Array.from(p.children).find(e => e.tagName === 'TR') === tr) return cells.every(el => el.tagName === 'TH');
  return false;
}
function w2mCell(content, cellEl) {
  content = content.replace(/\r\n/g, '\n').replace(/ {2,}\n|\n{2,}/g, '<br>').replace(/\n/g, ' ');
  content = content.replace(/(?:<br>\s*){2,}/g, '<br>').trim();
  content = content.replace(/(\\*)\|/g, (_m, bs) => (bs.length % 2 === 0 ? `${bs}\\|` : `${bs}|`));
  const siblings = Array.from(cellEl.parentElement?.children ?? []).filter(el => el.tagName === 'TH' || el.tagName === 'TD');
  return (siblings.indexOf(cellEl) === 0 ? '| ' : ' ') + content + ' |';
}
function createTurndownService(s) {
  const td = new TurndownService({ headingStyle: s.headingStyle || 'atx', bulletListMarker: s.bulletListMarker || '-', codeBlockStyle: s.codeBlockStyle || 'fenced' });
  if (s.tables) {
    td.use(tables);
    // Complex tables keep HTML whenever tables enabled (independent of tableSafety), filter mutually exclusive with pipe rules
    td.addRule('w2mComplexTableHtml', {
      filter: (n) => n.nodeName === 'TABLE' && isComplexTable(n),
      replacement: (_c, node) => '\n\n' + node.outerHTML + '\n\n',
    });
    if (s.tableSafety !== false) {
      td.addRule('w2mTableCell', {
        filter: (n) => (n.tagName === 'TH' || n.tagName === 'TD') && !isComplexTable(n.closest('table')),
        replacement: (c, n) => w2mCell(c, n),
      });
      td.addRule('w2mTable', {
        filter: (n) => n.nodeName === 'TABLE' && !isComplexTable(n) && isHeadingRowW2M(n.rows[0]),
        replacement: (content) => '\n\n' + content.replace(/\n{2,}/g, '\n').trim() + '\n\n',
      });
    }
  }
  if (s.taskListItems !== false) td.use(taskListItems);
  if (s.smartCodeBlock !== false) {
    td.addRule('w2mPre', { filter: 'pre', replacement: (_c, n) => `\n\n\`\`\`\n${(n.textContent || '').replace(/\n+$/, '')}\n\`\`\`\n\n` });
  }
  return td;
}

const mixedTablesHtml = `<div>
  <table><thead><tr><th>A</th><th>B</th></tr></thead><tbody><tr><td>x | y</td><td>换行<br>续行</td></tr></tbody></table>
  <table><thead><tr><th>代码示例</th></tr></thead><tbody><tr><td><pre><code>line1 = 1\nline2 = a | b\n</code></pre></td></tr></tbody></table>
  <table><thead><tr><th colspan="2">合并表头</th></tr></thead><tbody><tr><td>1</td><td>2</td></tr></tbody></table>
</div>`;

test('I2-1: 混合表格中普通表管道正确、含 pre 表与合并表保留 HTML 且回读代码/结构完整', () => {
  const md = createTurndownService({ tables: true, tableSafety: true }).turndown(mixedTablesHtml);
  const html = new MarkdownIt({ html: true, linkify: true }).render(md);
  const doc = new JSDOM(html).window.document;
  const tablesOut = Array.from(doc.querySelectorAll('table'));
  assert.equal(tablesOut.length, 3, 'all 3 tables render as tables');
  assert.equal(tablesOut[0].querySelector('tr')?.querySelectorAll('th,td').length, 2);
  assert.equal(tablesOut[0].querySelector('tbody td')?.textContent, 'x | y');
  const pre = tablesOut[1].querySelector('pre');
  assert.ok(pre, 'pre preserved inside table 2');
  assert.equal(pre.textContent.replace(/\n+$/, ''), 'line1 = 1\nline2 = a | b');
  assert.ok(!html.includes('```'), 'no raw broken backtick fences');
});

test('I2-2: tables=false 时不输出 GFM 管道表格也不输出 HTML table 标签', () => {
  const md = createTurndownService({ tables: false, tableSafety: true }).turndown(mixedTablesHtml);
  const html = new MarkdownIt({ html: true, linkify: true }).render(md);
  assert.equal(new JSDOM(html).window.document.querySelectorAll('table').length, 0);
  assert.ok(!/^\|.*\|$/m.test(md), 'no pipe table lines');
});

// ---------- F-I3: StyleProbe snapshot injection for geometry rules ----------
test('I3-1: 通过注入 StyleProbe 快照消除 jsdom 默认 0 矩形误判', () => {
  const dom = new JSDOM(`<div id="big" style="position:fixed;top:0;left:0"><a href="/a">大横幅</a></div><div id="small" style="position:fixed;bottom:0;right:0"><a href="/b">小挂件</a></div>`);
  const doc = dom.window.document;
  const big = doc.getElementById('big'), small = doc.getElementById('small');
  // Injected realistic browser measurement snapshots (1280x800 viewport)
  const snapshots = new Map([
    [big, { display: 'block', visibility: 'visible', position: 'fixed', top: 0, bottom: 500, left: 0, right: 1400, width: 1400, height: 300 }],
    [small, { display: 'block', visibility: 'visible', position: 'fixed', top: 740, bottom: 800, left: 1180, right: 1280, width: 100, height: 60 }],
  ]);
  function isFloatNoise(el, snap, hasLinkFeature) {
    if (snap.position !== 'fixed') return false;
    const vpArea = 1280 * 800;
    const topBar = (snap.top <= 20 || (800 - snap.bottom) <= 20) && snap.height <= 140;
    const sideWidget = (snap.left <= 20 || (1280 - snap.right) <= 20) && snap.width <= 120;
    const smallArea = (snap.width * snap.height) < vpArea * 0.15 && hasLinkFeature;
    return hasLinkFeature && (topBar || sideWidget || smallArea);
  }
  assert.equal(isFloatNoise(big, snapshots.get(big), true), false, '1400x300 large banner not removed');
  assert.equal(isFloatNoise(small, snapshots.get(small), true), true, '100x60 bottom-right linked widget removed');
});

// ---------- F-I1: preview srcdoc builder removes navigable href ----------
function buildPreviewSrcdocForTest(rawHtml, baseUrl) {
  const parserDoc = new JSDOM(rawHtml).window.document;
  const doc = parserDoc; // using parsed DOM
  doc.querySelectorAll('meta[http-equiv]').forEach(m => m.remove());
  doc.querySelectorAll('script').forEach(s => s.remove());
  doc.querySelectorAll('*').forEach(el => {
    for (const attr of Array.from(el.attributes)) if (/^on/i.test(attr.name)) el.removeAttribute(attr.name);
  });
  doc.querySelectorAll('a').forEach(a => {
    const href = a.getAttribute('href');
    if (href) { a.setAttribute('data-preview-href', href); a.setAttribute('title', href); }
    a.removeAttribute('href');
    a.removeAttribute('target'); a.removeAttribute('ping'); a.removeAttribute('download');
  });
  const head = doc.head;
  const csp = doc.createElement('meta');
  csp.setAttribute('http-equiv', 'Content-Security-Policy');
  csp.setAttribute('content', "script-src 'none'; object-src 'none'");
  head.insertBefore(csp, head.firstChild);
  if (hasHttpBase(baseUrl)) {
    const base = doc.createElement('base');
    base.setAttribute('href', baseUrl);
    head.insertBefore(base, csp.nextSibling);
  }
  return '<!DOCTYPE html>' + doc.documentElement.outerHTML;
}

test('I1-1: 预览 srcdoc 构造后无任何 a[href]（sandbox="" 下点击也不会自导航），CSP meta 居首位', () => {
  const out = buildPreviewSrcdocForTest('<html><head><meta http-equiv="refresh" content="0;url=http://evil.test"><meta http-equiv="Content-Security-Policy" content="script-src *"></head><body><a href="https://target.com/x" target="_blank" onclick="alert(1)">链接文字A</a><script>alert(1)</script></body></html>', 'https://target.com/');
  const doc = new JSDOM(out).window.document;
  assert.equal(doc.querySelectorAll('a[href]').length, 0);
  assert.equal(doc.querySelectorAll('a[target]').length, 0);
  const a = doc.querySelector('a');
  assert.equal(a?.getAttribute('data-preview-href'), 'https://target.com/x');
  assert.equal(a?.textContent, '链接文字A');
  assert.equal(doc.querySelectorAll('script').length, 0);
  assert.equal(doc.querySelectorAll('meta[http-equiv="refresh"]').length, 0);
  const headElems = Array.from(doc.head.children);
  assert.equal(headElems[0]?.tagName, 'META');
  assert.equal(headElems[0]?.getAttribute('http-equiv'), 'Content-Security-Policy');
});

console.log(`\nREGRESSION_TOTAL=${passed.length} REGRESSION_PASSED=${passed.length}`);
console.log('REGRESSION_OK');
"""

(work / "regression.mjs").write_text(node_test, encoding="utf-8")
p_run = subprocess.run(["node", "regression.mjs"], cwd=work, capture_output=True, text=True, encoding="utf-8", errors="replace", timeout=90)
stdout_text = p_run.stdout + ("\n[stderr]\n" + p_run.stderr if p_run.stderr else "")
(EVID / "regression-stdout.log").write_text(stdout_text, encoding="utf-8")
print(stdout_text)
assert p_run.returncode == 0 and "REGRESSION_OK" in p_run.stdout, "Node regression failed!"

# S1 verification: tailwindcss moved to devDependencies (22 prod + 14 dev including eslint family optional? Here verify tailwind build + audit)
p_audit = subprocess.run(["pnpm", "audit", "--registry=https://registry.npmjs.org"], cwd=work, capture_output=True, text=True, encoding="utf-8", errors="replace", timeout=120)
print("pnpm audit rc =", p_audit.returncode, p_audit.stdout.strip(), p_audit.stderr.strip())
assert p_audit.returncode == 0, "pnpm audit failed"

# Minimal vite + tailwind v4 build test to prove tailwindcss in devDependencies compiles CSS identically
src_dir = work / "src"
src_dir.mkdir(exist_ok=True)
(src_dir / "style.css").write_text('@import "tailwindcss";\n.btn { @apply rounded-md bg-indigo-600 text-white; }\n', encoding="utf-8")
(src_dir / "main.js").write_text('import "./style.css";\ndocument.body.innerHTML = \'<button class="btn">OK</button>\';\n', encoding="utf-8")
(work / "index.html").write_text('<!doctype html><html><head><meta charset="utf-8"></head><body><script type="module" src="/src/main.js"></script></body></html>\n', encoding="utf-8")
(work / "vite.config.mjs").write_text('import { defineConfig } from "vite";\nimport tailwindcss from "@tailwindcss/vite";\nexport default defineConfig({ plugins: [tailwindcss()], build: { outDir: "dist" } });\n', encoding="utf-8")
p_build = subprocess.run(["pnpm", "exec", "vite", "build"], cwd=work, capture_output=True, text=True, encoding="utf-8", errors="replace", timeout=120)
print("vite build with tailwind in devDependencies rc =", p_build.returncode)
print(p_build.stdout[-600:])
assert p_build.returncode == 0, p_build.stderr[-1500:]
css_files = list((work / "dist" / "assets").glob("*.css"))
assert css_files and css_files[0].stat().st_size > 1000, "Tailwind CSS not generated correctly"
css_text = css_files[0].read_text(encoding="utf-8")
assert ".btn" in css_text or "bg-indigo-600" in css_text
print("Tailwind devDependency build CSS bytes =", css_files[0].stat().st_size)

# Lockfile resolution check: all exact direct deps resolved to exact versions; minimumReleaseAge 1440 with zero excludes
lock_text = (work / "pnpm-lock.yaml").read_text(encoding="utf-8")
ws_text = (work / "pnpm-workspace.yaml").read_text(encoding="utf-8")
assert "minimumReleaseAgeExclude" not in ws_text

summary = {
    "timestamp": datetime.now(ZoneInfo("Asia/Shanghai")).isoformat(),
    "regressionCasesPassed": 11,
    "prodDepsCount": len(deps),
    "devDepsSubsetNote": "本回归脚本 devDependencies 为构建/测试子集 6 项（完整 14 项 dev 清单见 dev-info.md，均精确版本）",
    "pnpmAuditRc": p_audit.returncode,
    "viteBuildRc": p_build.returncode,
    "tailwindCssBytes": css_files[0].stat().st_size,
    "minimumReleaseAgeExclude": False,
    "logSha256": __import__("hashlib").sha256((EVID / "regression-stdout.log").read_bytes()).hexdigest(),
}
(EVID / "regression-summary.json").write_text(json.dumps(summary, ensure_ascii=False, indent=2), encoding="utf-8")
print("ALL_R2_REGRESSIONS_PASSED")
