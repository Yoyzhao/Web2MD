import { PIPELINE_LIMITS, UID_ATTR } from '../constants';
import type { ElementStyleSnapshot } from '../styleProbe';
import type { PipelineContext, PipelineDeps } from './types';
import { removeWithRecord } from './types';

const LANG_VALUE_RE = /^[a-z0-9+#._-]{1,30}$/;
const LANG_CLASS_RE = /(?:^|\s)(?:language|lang|highlight)-([a-zA-Z0-9+#._-]{1,30})(?=\s|$)/;
const BRUSH_LANG_RE = /(?:^|\s)brush:\s*([a-zA-Z0-9+#._-]{1,30})(?=\s|$)/i;

export function normalizeWsStrip(text: string): string {
  return text.replace(/\s+/g, '');
}

function sanitizeCodeLang(raw: string | null | undefined): string | null {
  if (!raw) return null;
  const v = raw.trim().toLowerCase();
  if (!v || v === 'plaintext' || v === 'plain' || v === 'text') return null;
  return LANG_VALUE_RE.test(v) ? v : null;
}

export function extractCodeLanguage(el: Element): string | null {
  const codeChild = el.tagName === 'PRE' ? el.querySelector('code') : null;
  const candidates = [
    el.getAttribute('data-code-lang'),
    codeChild?.getAttribute('data-code-lang'),
    el.getAttribute('data-lang'),
    el.getAttribute('data-language'),
    codeChild?.getAttribute('data-lang'),
    codeChild?.getAttribute('data-language'),
    el.getAttribute('data-mode-id'),
  ];
  for (const c of candidates) {
    const v = sanitizeCodeLang(c);
    if (v) return v;
  }
  const classTargets = [el.getAttribute('class') || '', codeChild?.getAttribute('class') || ''];
  for (const cls of classTargets) {
    const m = LANG_CLASS_RE.exec(cls) || BRUSH_LANG_RE.exec(cls);
    if (m && m[1]) {
      const v = sanitizeCodeLang(m[1]);
      if (v) return v;
    }
  }
  return null;
}

export function isCodeFeatureContainer(el: Element): boolean {
  if (el.tagName === 'PRE') return true;
  if (el.hasAttribute('data-lang') || el.hasAttribute('data-language') || el.hasAttribute('data-code-lang')) return true;
  const cls = el.getAttribute('class') || '';
  if (/language-|lang-|highlight|codehilite/i.test(cls)) {
    // 普通带 line 文本的块除外：由特征 token 明确限定
    return true;
  }
  const id = el.getAttribute('id') || '';
  return /codehilite/i.test(id);
}

function readTextWithBr(el: Element): string {
  const clone = el.cloneNode(true) as Element;
  clone.querySelectorAll('br').forEach((br) => br.replaceWith(clone.ownerDocument.createTextNode('\n')));
  return clone.textContent || '';
}

function cleanGutterAndCopyControls(root: Element): void {
  root
    .querySelectorAll('.gutter, .lineno, td.gutter, [class*="line-numbers-rows"], .copy-btn, [class*="copy-button"], [aria-label*="复制"]')
    .forEach((n) => n.remove());
}

/**
 * Bug-009：Monaco 编辑器代码块在删 script 后 DOM 中以 .view-line 表示行。
 * 在 Step 3 最前面把顶层 .monaco-editor 原地替换为干净 <pre><code>，排除行号列、minimap 画布与嵌套控件。
 */
function normalizeMonacoEditors(ctx: PipelineContext): void {
  if (!ctx.settings.smartCodeBlock) return;
  const doc = ctx.workDoc;
  const editors = Array.from(doc.querySelectorAll('.monaco-editor')).filter(
    (el) => !el.parentElement?.closest('.monaco-editor') && !el.classList.contains('rename-box'),
  );
  for (const editor of editors) {
    if (!doc.documentElement.contains(editor)) continue;
    const viewLines = Array.from(editor.querySelectorAll('.view-line')).filter(
      (v) => v.closest('.monaco-editor') === editor,
    );
    if (viewLines.length === 0) continue;

    const langHolder = editor.closest('[data-mode-id]');
    const lang = sanitizeCodeLang(langHolder?.getAttribute('data-mode-id')) || extractCodeLanguage(editor);
    const codeText = viewLines
      .map((v) => (v.textContent || '').replace(/\u00a0/g, ' ').replace(/\r/g, '').replace(/[ \t]+$/g, ''))
      .join('\n')
      .replace(/\n+$/g, '');

    const pre = doc.createElement('pre');
    const oldUid = editor.getAttribute(UID_ATTR);
    if (oldUid) pre.setAttribute(UID_ATTR, oldUid);
    const code = doc.createElement('code');
    if (lang) code.setAttribute('data-code-lang', lang);
    code.textContent = codeText;
    pre.appendChild(code);
    editor.replaceWith(pre);
  }
}

function normalizePreInPlace(
  pre: Element,
  lang: string | null,
  preChildSnaps?: Map<Element, ElementStyleSnapshot>,
): string {
  cleanGutterAndCopyControls(pre);
  const lines = Array.from(pre.querySelectorAll('div.line, span.line')).filter(
    (ln) => ln.closest('pre') === pre,
  );
  let codeText: string;
  if (lines.length >= 2) {
    codeText = lines
      .map((ln) => (ln.textContent || '').replace(/\u00a0/g, ' ').replace(/\r/g, ''))
      .join('\n')
      .replace(/(?:\n[ \t]*)+$/g, '');
  } else {
    const rawCodeText = readTextWithBr(pre).replace(/\u00a0/g, ' ').replace(/\r/g, '').replace(/\n+$/g, '');
    codeText = rawCodeText;
    const rawNonEmptyLines = rawCodeText.split('\n').filter((l) => l.trim().length > 0).length;

    // Bug-008：行间无 \n 文本但由多个行级 <code>/块级直接子元素排版（靠 CSS display 换行）时恢复行分隔。
    // 仅在拼接结果去空白签名与原 pre 文本完全一致（字符守恒）时采用，确保只补换行不增删字符。
    if (rawNonEmptyLines < 2) {
      const directLineCands = Array.from(pre.children).filter(
        (c) => c.tagName === 'CODE' || c.tagName === 'DIV' || c.tagName === 'SPAN',
      );
      const codeKids = directLineCands.filter((c) => c.tagName === 'CODE');
      let lineEls: Element[] = [];
      if (codeKids.length >= 2) {
        lineEls = codeKids;
      } else {
        const blockKids = directLineCands.filter((c) => {
          const snap = preChildSnaps?.get(c);
          return !!snap && (snap.display === 'block' || snap.display === 'flex' || snap.display === 'list-item');
        });
        if (blockKids.length >= 2) lineEls = blockKids;
      }

      if (lineEls.length >= 2) {
        const candidate = lineEls
          .map((le) => readTextWithBr(le).replace(/\u00a0/g, ' ').replace(/\r/g, '').replace(/^\n+|\n+$/g, ''))
          .join('\n')
          .replace(/(?:\n[ \t]*)+$/g, '');
        if (normalizeWsStrip(candidate) === normalizeWsStrip(rawCodeText)) {
          codeText = candidate;
        }
      }
    }
  }
  const doc = pre.ownerDocument;
  while (pre.firstChild) pre.removeChild(pre.firstChild);
  const code = doc.createElement('code');
  if (lang) code.setAttribute('data-code-lang', lang);
  code.textContent = codeText;
  pre.appendChild(code);
  return codeText;
}

function cleanupPreLanguageLabel(pre: Element, lang: string | null): void {
  if (!lang) return;
  let prev: Node | null = pre.previousSibling;
  while (prev && prev.nodeType === 3 && !(prev.textContent || '').trim()) prev = prev.previousSibling;
  if (!prev || prev.nodeType !== 1) return;
  const el = prev as Element;
  if (!['DIV', 'SPAN', 'P', 'SMALL', 'LABEL'].includes(el.tagName) || el.closest('pre')) return;
  const labelText = (el.textContent || '').replace(/\u00a0/g, ' ').trim().toLowerCase();
  if (!labelText || labelText.length > 24 || labelText !== lang.toLowerCase()) return;
  const clsId = (el.getAttribute('class') || '') + ' ' + (el.getAttribute('id') || '');
  if (/example-header|code-header|code-title|language-name|lang-label|code-lang|highlight-header/i.test(clsId)) {
    el.remove();
  }
}

function normalizeCodeBlocks(ctx: PipelineContext, deps: PipelineDeps): void {
  if (!ctx.settings.smartCodeBlock) return;
  const doc = ctx.workDoc;

  // 先批量采集全部 pre 子元素样式快照（先读后写），供无显式换行 pre 的行级子元素判定使用
  const allPreChildren: Element[] = [];
  for (const p of Array.from(doc.querySelectorAll('pre'))) {
    allPreChildren.push(...Array.from(p.children));
  }
  const preChildSnaps = deps.styleProbe.captureBatch(allPreChildren, doc);

  // 1) 非 <pre> 代码特征容器：若内部已有 <pre> 仅清理行号并把语言透传给内部 <pre>；否则整体规范为 <pre><code>。
  const featureContainers = Array.from(doc.querySelectorAll('div, section, table, code')).filter(
    (el) => el.tagName !== 'PRE' && isCodeFeatureContainer(el) && !el.closest('pre'),
  );
  for (const el of featureContainers) {
    if (!el.isConnected && el.ownerDocument !== doc) continue;
    if (!doc.documentElement.contains(el)) continue;
    const lang = extractCodeLanguage(el);
    const innerPres = Array.from(el.querySelectorAll('pre'));
    if (innerPres.length > 0) {
      cleanGutterAndCopyControls(el);
      for (const ip of innerPres) {
        const ipLang = extractCodeLanguage(ip) || lang;
        normalizePreInPlace(ip, ipLang, preChildSnaps);
        cleanupPreLanguageLabel(ip, ipLang);
      }
      continue;
    }
    cleanGutterAndCopyControls(el);
    const lines = Array.from(el.querySelectorAll('div.line, span.line'));
    let codeText: string;
    if (lines.length >= 2) {
      codeText = lines
        .map((ln) => (ln.textContent || '').replace(/\u00a0/g, ' ').replace(/\r/g, ''))
        .join('\n')
        .replace(/\n+$/g, '');
    } else {
      codeText = readTextWithBr(el).replace(/\u00a0/g, ' ').replace(/\r/g, '').replace(/\n+$/g, '');
    }
    const pre = doc.createElement('pre');
    const oldUid = el.getAttribute(UID_ATTR);
    if (oldUid) pre.setAttribute(UID_ATTR, oldUid);
    const code = doc.createElement('code');
    if (lang) code.setAttribute('data-code-lang', lang);
    code.textContent = codeText;
    pre.appendChild(code);
    el.replaceWith(pre);
    cleanupPreLanguageLabel(pre, lang);
  }

  // 2) 所有 <pre> 原地规范化（保留同一节点引用与 data-w2m-uid）。
  for (const pre of Array.from(doc.querySelectorAll('pre'))) {
    if (!doc.documentElement.contains(pre)) continue;
    const lang = extractCodeLanguage(pre);
    normalizePreInPlace(pre, lang, preChildSnaps);
    cleanupPreLanguageLabel(pre, lang);
  }

  // 3) 紧邻展示 <pre> 的隐藏同文本副本 <pre> 去重（记 hidden 归因）。
  const pres = Array.from(doc.querySelectorAll('pre'));
  for (const pre of pres) {
    if (!doc.documentElement.contains(pre)) continue;
    let next = pre.nextSibling;
    while (next && next.nodeType === 3 && !((next.textContent || '').trim())) next = next.nextSibling;
    if (next && next.nodeType === 1 && (next as Element).tagName === 'PRE') {
      const sib = next as Element;
      const style = (sib.getAttribute('style') || '').replace(/\s+/g, '');
      const hiddenAttr = sib.hasAttribute('hidden') || style.includes('display:none');
      const sig = (el: Element) => normalizeWsStrip(el.textContent || '');
      if (hiddenAttr && sig(pre) && sig(pre) === sig(sib)) {
        removeWithRecord(ctx, sib, 'hidden', '相邻隐藏代码副本已去重');
      }
    }
  }
}

function expandDetails(ctx: PipelineContext): void {
  const doc = ctx.workDoc;
  const detailsList = Array.from(doc.querySelectorAll('details'));
  for (const details of detailsList) {
    if (!doc.documentElement.contains(details)) continue;
    const wrapper = doc.createElement('div');
    const uid = details.getAttribute(UID_ATTR);
    if (uid) wrapper.setAttribute(UID_ATTR, uid);

    const summary = Array.from(details.children).find((c) => c.tagName === 'SUMMARY') || null;
    if (summary) {
      const p = doc.createElement('p');
      const strong = doc.createElement('strong');
      strong.textContent = (summary.textContent || '').replace(/\s+/g, ' ').trim() || '详情';
      p.appendChild(strong);
      wrapper.appendChild(p);
      summary.remove();
    }
    while (details.firstChild) wrapper.appendChild(details.firstChild);
    details.replaceWith(wrapper);
  }
}

function isHiddenCandidate(el: Element, snap: ElementStyleSnapshot | undefined): boolean {
  if (el.hasAttribute('hidden')) return true;
  const inline = (el.getAttribute('style') || '').replace(/\s+/g, '').toLowerCase();
  if (inline.includes('display:none')) return true;
  return !!snap && snap.display === 'none';
}

function linkDensityRatio(el: Element): number {
  const total = normalizeWsStrip(el.textContent || '').length;
  if (total === 0) return 1;
  let linkChars = 0;
  el.querySelectorAll('a').forEach((a) => {
    linkChars += normalizeWsStrip(a.textContent || '').length;
  });
  return linkChars / total;
}

function restoreCollapsedLongContent(ctx: PipelineContext, deps: PipelineDeps): void {
  const doc = ctx.workDoc;
  const body = doc.body;
  if (!body) return;
  const allEls = Array.from(body.querySelectorAll('*'));
  const snaps = deps.styleProbe.captureBatch(allEls, doc);

  const excludeTags = new Set(['SCRIPT', 'STYLE', 'TEMPLATE', 'NOSCRIPT', 'BUTTON', 'INPUT', 'SELECT', 'TEXTAREA', 'SVG', 'PRE', 'CODE', 'NAV', 'FOOTER']);
  const rawCandidates = allEls.filter((el) => {
    if (excludeTags.has(el.tagName)) return false;
    if (el.getAttribute('role') === 'dialog' || el.getAttribute('aria-modal') === 'true') return false;
    if (!isHiddenCandidate(el, snaps.get(el))) return false;
    return true;
  });

  const rawSet = new Set(rawCandidates);
  const outerCandidates = rawCandidates.filter((el) => {
    for (let p = el.parentElement; p && p !== body; p = p.parentElement) {
      if (rawSet.has(p)) return false;
    }
    return true;
  });

  const isHiddenEl = (el: Element): boolean => {
    if (el.hasAttribute('hidden')) return true;
    const st = (el.getAttribute('style') || '').replace(/\s+/g, '').toLowerCase();
    if (st.includes('display:none')) return true;
    const s = snaps.get(el);
    return !!s && (s.display === 'none' || s.visibility === 'hidden');
  };
  const visibleTextOf = (root: Element): string => {
    const viewDoc = root.ownerDocument;
    const walker = viewDoc.createTreeWalker(root, 4 /* SHOW_TEXT */);
    let out = '';
    while (walker.nextNode()) {
      const tn = walker.currentNode;
      let skip = false;
      for (let p = tn.parentElement; p; p = p.parentElement) {
        if (isHiddenEl(p)) { skip = true; break; }
        if (p === root) break;
      }
      if (!skip) out += tn.textContent || '';
    }
    return out;
  };

  // 可见规范化块级容器签名集合（只统计可见文本，用于拦截响应式 .mobile 隐藏副本）。
  const visibleSigs = new Set<string>();
  body.querySelectorAll('main, article, section, div').forEach((b) => {
    if (rawSet.has(b) || isHiddenEl(b)) return;
    const sig = normalizeWsStrip(visibleTextOf(b));
    if (sig.length >= 20) visibleSigs.add(sig);
  });

  for (const cand of outerCandidates) {
    let longParaCount = 0;
    cand.querySelectorAll('p').forEach((p) => {
      if (normalizeWsStrip(p.textContent || '').length >= PIPELINE_LIMITS.paragraphLongChars) longParaCount++;
    });
    if (longParaCount < PIPELINE_LIMITS.foldRestoreMinParas) continue;
    if (linkDensityRatio(cand) >= PIPELINE_LIMITS.linkDensityRatio) continue;

    const candSig = normalizeWsStrip(cand.textContent || '');
    if (candSig.length > 0 && visibleSigs.has(candSig)) {
      // 内容已存在于可见容器（响应式副本）：不恢复，留给 Step 5② 隐藏删除。
      continue;
    }

    cand.removeAttribute('hidden');
    if (cand instanceof (doc.defaultView?.HTMLElement ?? HTMLElement)) {
      (cand as HTMLElement).style.setProperty('display', 'block', 'important');
    } else {
      cand.setAttribute('style', 'display: block !important;');
    }
    // B4：仅在恢复根自身打标记，内部隐藏广告绝不豁免。
    cand.setAttribute('data-w2m-restored', '1');
    const uid = cand.getAttribute(UID_ATTR);
    if (uid) ctx.restoredRootUids.add(uid);
  }
}

export function runStep3CodeFold(ctx: PipelineContext, deps: PipelineDeps): void {
  normalizeMonacoEditors(ctx);
  normalizeCodeBlocks(ctx, deps);
  expandDetails(ctx);
  restoreCollapsedLongContent(ctx, deps);
}
