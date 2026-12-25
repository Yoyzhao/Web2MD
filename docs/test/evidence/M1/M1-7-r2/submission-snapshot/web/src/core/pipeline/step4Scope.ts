import { Readability } from '@mozilla/readability';
import { PIPELINE_LIMITS, UID_ATTR } from '../constants';
import type { ElementStyleSnapshot } from '../styleProbe';
import type { PipelineContext, PipelineDeps } from './types';
import { makeQualityWarning, pushWarningUnique } from './types';
import { tryNormalizeHttpUrl } from './step0Base';
import { normalizeWsStrip } from './step3CodeFold';
import { runSmartPreReadabilityExclude } from './step6Exclude';

function escapeCssIdent(value: string): string {
  const cssObj = (globalThis as { CSS?: { escape?: (s: string) => string } }).CSS;
  if (cssObj?.escape) return cssObj.escape(value);
  return value.replace(/[^a-zA-Z0-9_-]/g, (ch) => '\\' + ch);
}

function safeResolveHttp(raw: string, baseUrl: string): string | null {
  return tryNormalizeHttpUrl(raw, baseUrl || undefined);
}

function safeResolveMailtoOrHttp(raw: string, baseUrl: string): URL | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  try {
    const u = baseUrl ? new URL(trimmed, baseUrl) : new URL(trimmed);
    if (u.protocol !== 'http:' && u.protocol !== 'https:' && u.protocol !== 'mailto:') return null;
    if (u.protocol !== 'mailto:' && (u.username !== '' || u.password !== '')) return null;
    return u;
  } catch {
    return null;
  }
}

/**
 * B1：交 Readability 前的链接与图片预处理（只在 readDoc 深克隆上执行）。
 * 防止 Readability _fixRelativeUris 依据 doc.baseURI 把相对地址改写为前端 localhost/127.0.0.1。
 */
export function prepareDocForReadability(readDoc: Document, baseUrl: string): void {
  const validBase = baseUrl && tryNormalizeHttpUrl(baseUrl) ? baseUrl : '';
  readDoc.querySelectorAll('a[href]').forEach((a) => {
    const raw = a.getAttribute('href') || '';
    const u = safeResolveMailtoOrHttp(raw, validBase);
    if (u) a.setAttribute('href', u.href);
    else a.removeAttribute('href');
  });

  readDoc.querySelectorAll('img').forEach((img) => {
    const raw = img.getAttribute('src');
    if (raw === null) return;
    if (/^data:image\//i.test(raw.trim())) return;
    const abs = safeResolveHttp(raw, validBase);
    if (abs) {
      img.setAttribute('src', abs);
    } else {
      img.setAttribute('data-w2m-raw-src', raw);
      img.removeAttribute('src');
    }
  });
}

/**
 * 恢复暂存在 data-w2m-raw-src 的原相对 src 字符串并移除临时属性（进入 Step 5 快照前唯一时机调用）。
 */
export function restoreRawImgSrc(root: Document | Element): void {
  if (root.nodeType === 1 && (root as Element).tagName === 'IMG' && (root as Element).hasAttribute('data-w2m-raw-src')) {
    const el = root as Element;
    el.setAttribute('src', el.getAttribute('data-w2m-raw-src') || '');
    el.removeAttribute('data-w2m-raw-src');
  }
  root.querySelectorAll('img[data-w2m-raw-src]').forEach((img) => {
    img.setAttribute('src', img.getAttribute('data-w2m-raw-src') || '');
    img.removeAttribute('data-w2m-raw-src');
  });
}

/**
 * B2：原地将匹配 sourceH1Text（次选 articleTitle）的已有标题改名为 <h1>，不额外重复插入标题。
 */
function headingMatchKey(raw: string | null | undefined): string {
  return normalizeWsStrip(raw || '').replace(/（/g, '(').replace(/）/g, ')').toLowerCase();
}

export function restoreMainHeading(scopeRoot: Element, sourceH1Text: string | null, articleTitle: string | null): void {
  const doc = scopeRoot.ownerDocument;
  const normSource = headingMatchKey(sourceH1Text);
  const normTitle = headingMatchKey(articleTitle);

  const candidates = Array.from(scopeRoot.querySelectorAll('h1, h2, h3'));
  let target: Element | null = null;
  if (normSource) {
    target = candidates.find((el) => headingMatchKey(el.textContent) === normSource) || null;
  }
  if (!target && normTitle) {
    target = candidates.find((el) => headingMatchKey(el.textContent) === normTitle) || null;
  }

  if (target && target.tagName !== 'H1') {
    const h1 = doc.createElement('h1');
    for (const attr of Array.from(target.attributes)) h1.setAttribute(attr.name, attr.value);
    while (target.firstChild) h1.appendChild(target.firstChild);
    target.replaceWith(h1);
  }

  if (!scopeRoot.querySelector('h1')) {
    const text = (sourceH1Text || '').trim() || (articleTitle || '').trim();
    if (text) {
      const h1 = doc.createElement('h1');
      h1.textContent = text.replace(/\s+/g, ' ');
      scopeRoot.insertBefore(h1, scopeRoot.firstChild);
    }
  }
}

function isSiteChromeH1(el: Element): boolean {
  for (let p = el.parentElement; p; p = p.parentElement) {
    if (p.tagName === 'NAV' || p.getAttribute('role') === 'banner') return true;
    if (p.tagName === 'HEADER') {
      // HTML5 语义：article/main 内部的 <header> 是文章自身的标题区（如 OWID <article><header><h1>Energy</h1>），不是站点页眉
      const inArticleOrMain = Boolean(p.parentElement?.closest('article, main'));
      if (!inArticleOrMain) return true;
    }
    const clsId = ((p.getAttribute('class') || '') + ' ' + (p.getAttribute('id') || '')).toLowerCase();
    const tokens = clsId.split(/[-_\s]+/).filter(Boolean);
    if (tokens.includes('logo') || tokens.includes('brand')) return true;
    if (p.tagName === 'BODY') break;
  }
  return false;
}

function findSourceH1Text(workDoc: Document): string | null {
  // Bug-013：排除站点 Logo/header/nav/banner 内的 h1，避免把站点标语补成正文主标题。
  const h1s = Array.from(workDoc.querySelectorAll('h1')).filter(
    (h) =>
      !isSiteChromeH1(h) &&
      !h.hasAttribute('hidden') &&
      !/display\s*:\s*none/i.test(h.getAttribute('style') || ''),
  );
  const texts: Array<{ key: string; text: string }> = [];
  for (const h of h1s) {
    const text = (h.textContent || '').replace(/\s+/g, ' ').trim();
    if (text.length >= 1 && text.length <= PIPELINE_LIMITS.h1MaxSourceChars) {
      texts.push({ key: headingMatchKey(text), text });
    }
  }
  if (texts.length === 0) return null;

  const titleKey = headingMatchKey(workDoc.title || '');
  if (titleKey) {
    const byTitle = texts.find((t) => t.key && (titleKey.includes(t.key) || t.key.includes(titleKey)));
    if (byTitle) return byTitle.text;
  }
  return texts[0].text;
}

function chooseDenoisedFullRoot(ctx: PipelineContext): Element {
  const doc = ctx.workDoc;
  const mains = Array.from(doc.querySelectorAll('main'));
  for (const m of mains) {
    const chars = normalizeWsStrip(m.textContent || '').length;
    if (chars >= PIPELINE_LIMITS.effectiveTextMinChars || m.querySelector('table, pre')) return m;
  }
  return doc.body || doc.documentElement;
}

function findLockedNodeInWorkDoc(ctx: PipelineContext): Element | null {
  const doc = ctx.workDoc;
  const uidWanted = (ctx.settings.includeTargetUid || '').trim();
  if (uidWanted && /^\d+$/.test(uidWanted)) {
    const byUid = doc.querySelector(`[${UID_ATTR}="${escapeCssIdent(uidWanted)}"]`);
    if (byUid && doc.documentElement.contains(byUid) && byUid.tagName !== 'HTML' && byUid.tagName !== 'HEAD') {
      return byUid;
    }
  }

  const sel = (ctx.settings.includeSelector || '').trim();
  if (!sel) return null;
  // 先在未改动的 sourceDoc 用选择器解析出数字 uid，再回已清洗的 workDoc 精确取节点。
  try {
    const inSource = ctx.sourceDoc.querySelector(sel);
    const srcUid = inSource?.getAttribute(UID_ATTR);
    if (srcUid) {
      const inWork = doc.querySelector(`[${UID_ATTR}="${escapeCssIdent(srcUid)}"]`);
      if (inWork && doc.documentElement.contains(inWork) && inWork.tagName !== 'HTML' && inWork.tagName !== 'HEAD') {
        return inWork;
      }
    }
  } catch {
    // 非法选择器不抛出，继续尝试 workDoc 直查并回退三档。
  }
  try {
    const direct = doc.querySelector(sel);
    if (direct && doc.documentElement.contains(direct) && direct.tagName !== 'HTML' && direct.tagName !== 'HEAD') {
      return direct;
    }
  } catch {
    // 忽略非法选择器异常。
  }
  return null;
}

export function resolveLockedScope(ctx: PipelineContext): Element | null {
  const hasLock = (ctx.settings.includeSelector || '').trim() !== '' || !!(ctx.settings.includeTargetUid || '').trim();
  if (!hasLock) return null;
  return findLockedNodeInWorkDoc(ctx);
}

function isContentImage(el: Element, snap: ElementStyleSnapshot | undefined): boolean {
  // 0×0 快照常见于离屏尚未加载完成的图片，回退显式 width/height 属性（默认 100）而非误判为非内容图。
  if (snap && (snap.width > 0 || snap.height > 0)) {
    return !(snap.width <= 2 && snap.height <= 2);
  }
  const w = Number.parseFloat(el.getAttribute('width') || '100');
  const h = Number.parseFloat(el.getAttribute('height') || '100');
  return !(w <= 2 && h <= 2);
}

function evaluateExtractedScope(ctx: PipelineContext, deps: PipelineDeps, scopeRoot: Element): { valid: boolean; textChars: number } {
  const textChars = normalizeWsStrip(scopeRoot.textContent || '').length;
  const hasPreOrTable = !!scopeRoot.querySelector('pre, table');
  const imgs = Array.from(scopeRoot.querySelectorAll('img'));
  const imgSnaps = imgs.length > 0 ? deps.styleProbe.captureBatch(imgs, ctx.workDoc) : new Map<Element, ElementStyleSnapshot>();
  const contentImgs = imgs.filter((img) => isContentImage(img, imgSnaps.get(img))).length;
  return {
    valid:
      textChars >= PIPELINE_LIMITS.effectiveTextMinChars ||
      hasPreOrTable ||
      contentImgs >= PIPELINE_LIMITS.minContentImages,
    textChars,
  };
}

/**
 * Bug-014：Readability 单篇候选打分与 20% 兄弟提升阈值常把文章正前方的导言兄弟容器（含主 H1、导语长段、前置表格）裁掉。
 * 在 trySmartMode 返回前，按 data-w2m-uid 在已清洗 workDoc 上映射定位正文分支，将其在 main/article 内紧邻的前序非导航导言容器
 * 克隆补回 wrapper 头部；要求无 uid 重叠、前缀文本签名未出现、链接密度 <0.4，确保不重复不混导航且保留 Step 1-3 清洗成果。
 */
function recoverArticlePreamble(ctx: PipelineContext, wrapper: Element): void {
  const workDoc = ctx.workDoc;
  const inScopeUids = new Set<string>();
  wrapper.querySelectorAll(`[${UID_ATTR}]`).forEach((el) => {
    const u = el.getAttribute(UID_ATTR);
    if (u) inScopeUids.add(u);
  });
  if (inScopeUids.size === 0) return;

  const workByUid = new Map<string, Element>();
  workDoc.querySelectorAll(`[${UID_ATTR}]`).forEach((el) => {
    const u = el.getAttribute(UID_ATTR);
    if (u) workByUid.set(u, el);
  });

  const sampleUids = Array.from(inScopeUids).slice(0, 120);
  const containers = new Set<Element>();
  for (const u of sampleUids) {
    const srcEl = workByUid.get(u);
    if (!srcEl) continue;
    for (let p = srcEl.parentElement; p && p.tagName !== 'BODY' && p.tagName !== 'HTML'; p = p.parentElement) {
      if (
        (p.tagName === 'MAIN' || p.tagName === 'ARTICLE' || p.parentElement?.tagName === 'MAIN' || p.parentElement?.tagName === 'ARTICLE') &&
        p.closest('main, article')
      ) {
        containers.add(p);
      }
    }
  }

  const linkDensityOf = (el: Element): number => {
    const total = normalizeWsStrip(el.textContent || '').length;
    if (total === 0) return 1;
    let linkLen = 0;
    el.querySelectorAll('a').forEach((a) => {
      linkLen += normalizeWsStrip(a.textContent || '').length;
    });
    return linkLen / total;
  };

  const picked = new Set<Element>();
  for (const container of containers) {
    if (!workDoc.documentElement.contains(container)) continue;
    const kids = Array.from(container.children);
    let branchIdx = -1;
    for (let i = 0; i < kids.length; i++) {
      const ownU = kids[i].getAttribute(UID_ATTR);
      let hasScoped = Boolean(ownU && inScopeUids.has(ownU));
      if (!hasScoped) {
        const subUids = kids[i].querySelectorAll(`[${UID_ATTR}]`);
        for (let j = 0; j < subUids.length; j++) {
          const u = subUids[j].getAttribute(UID_ATTR);
          if (u && inScopeUids.has(u)) {
            hasScoped = true;
            break;
          }
        }
      }
      if (hasScoped) {
        branchIdx = i;
        break;
      }
    }
    if (branchIdx <= 0) continue;

    for (let i = 0; i < branchIdx; i++) {
      const cand = kids[i];
      if (['NAV', 'ASIDE', 'FOOTER', 'FORM', 'SCRIPT', 'STYLE'].includes(cand.tagName)) continue;
      if (cand.closest('nav, aside, footer, form, [role="dialog"]') || !cand.closest('main, article')) continue;

      const t = normalizeWsStrip(cand.textContent || '').length;
      if (t < 40 || t > 8000 || linkDensityOf(cand) >= 0.4) continue;
      const hasH1 = Boolean(cand.querySelector('h1'));
      const hasLeadPara = Array.from(cand.querySelectorAll('p')).some(
        (p) => normalizeWsStrip(p.textContent || '').length >= PIPELINE_LIMITS.paragraphLongChars,
      );
      if (!hasH1 && !hasLeadPara) continue;

      let overlaps = false;
      const ownU = cand.getAttribute(UID_ATTR);
      if (ownU && inScopeUids.has(ownU)) overlaps = true;
      if (!overlaps) {
        const subUids = cand.querySelectorAll(`[${UID_ATTR}]`);
        for (let j = 0; j < subUids.length; j++) {
          const u = subUids[j].getAttribute(UID_ATTR);
          if (u && inScopeUids.has(u)) {
            overlaps = true;
            break;
          }
        }
      }
      if (!overlaps) picked.add(cand);
    }
  }

  if (picked.size === 0) return;
  const outerMost = Array.from(picked).filter(
    (c) => !Array.from(picked).some((other) => other !== c && other.contains(c)),
  );
  outerMost.sort((a, b) => ((a.compareDocumentPosition(b) & 4) !== 0 ? -1 : 1));
  const wrapperCompact = normalizeWsStrip(wrapper.textContent || '');
  const toInsert = outerMost
    .filter((c) => {
      const sig = normalizeWsStrip(c.textContent || '').slice(0, 40);
      return sig.length < 20 || !wrapperCompact.includes(sig);
    })
    .slice(0, 4);

  const anchor = wrapper.firstChild;
  for (const c of toInsert) {
    wrapper.insertBefore(c.cloneNode(true), anchor);
  }
}

function trySmartMode(ctx: PipelineContext, deps: PipelineDeps): Element | null {
  let readDoc: Document;
  try {
    const parser = new DOMParser();
    readDoc = parser.parseFromString('<!DOCTYPE html>' + ctx.workDoc.documentElement.outerHTML, 'text/html');
  } catch {
    return null;
  }
  prepareDocForReadability(readDoc, ctx.resolvedBaseUrl);

  let article: { content: string; title: string | null; byline: string | null } | null = null;
  try {
    const reader = new Readability(readDoc, { charThreshold: PIPELINE_LIMITS.readabilityCharThreshold });
    const parsed = reader.parse();
    if (parsed && parsed.content) {
      article = { content: parsed.content, title: parsed.title || null, byline: parsed.byline || null };
    }
  } catch {
    article = null;
  }
  if (!article) return null;

  const parser = new DOMParser();
  const fragDoc = parser.parseFromString('<!DOCTYPE html><html><body>' + article.content + '</body></html>', 'text/html');
  const wrapper = ctx.workDoc.createElement('div');
  for (const child of Array.from(fragDoc.body.childNodes)) {
    wrapper.appendChild(ctx.workDoc.importNode(child, true));
  }
  recoverArticlePreamble(ctx, wrapper);
  // 临时挂入已渲染的 workDoc.body 以便通过 styleProbe 读取图片真实尺寸做 ≤2px 排除。
  ctx.workDoc.body.appendChild(wrapper);
  const verdict = evaluateExtractedScope(ctx, deps, wrapper);
  if (!verdict.valid) {
    wrapper.remove();
    return null;
  }

  ctx.readabilityTitle = article.title;
  ctx.readabilityByline = article.byline;
  restoreMainHeading(wrapper, ctx.sourceH1Text, article.title);
  return wrapper;
}

export function runStep4Scope(ctx: PipelineContext, deps: PipelineDeps): void {
  ctx.sourceH1Text = findSourceH1Text(ctx.workDoc);

  const hasLockIntent =
    (ctx.settings.includeSelector || '').trim() !== '' || !!(ctx.settings.includeTargetUid || '').trim();
  if (hasLockIntent) {
    const locked = resolveLockedScope(ctx);
    if (locked) {
      ctx.scopeRoot = locked;
      ctx.lockedScopeActive = true;
      ctx.scopeMatched = true;
      ctx.effectiveContentMode = ctx.settings.contentMode;
      return;
    }
    // 锁定失效：清 ctx 内会话锁定（不改外部入参），产 LOCK_TARGET_LOST 并落入三档。
    ctx.settings.includeSelector = '';
    ctx.settings.includeTargetUid = null;
    ctx.lockedScopeActive = false;
    pushWarningUnique(
      ctx,
      makeQualityWarning(
        'LOCK_TARGET_LOST',
        '锁定的正文选择器在当前页面未命中，本次已回退自动正文提取；可点击按钮清理失效锁定',
      ),
    );
  }

  ctx.lockedScopeActive = false;
  const mode = ctx.settings.contentMode;

  if (mode === 'raw-full') {
    ctx.scopeRoot = ctx.workDoc.body || ctx.workDoc.documentElement;
    ctx.effectiveContentMode = 'raw-full';
    ctx.scopeMatched = true;
    return;
  }

  if (mode === 'denoised-full') {
    ctx.scopeRoot = chooseDenoisedFullRoot(ctx);
    ctx.effectiveContentMode = 'denoised-full';
    ctx.scopeMatched = true;
    return;
  }

  // Bug-005：Readability 会清洗普通元素 class 并改写标签，非锁定 smart 先对 workDoc.body 子树执行手输/点选排除
  runSmartPreReadabilityExclude(ctx);

  // smart 模式：Readability 提取，无效则回退 denoised-full 并给 SMART_FALLBACK。
  const extracted = trySmartMode(ctx, deps);
  if (extracted) {
    ctx.scopeRoot = extracted;
    ctx.effectiveContentMode = 'smart';
    ctx.scopeMatched = true;
    return;
  }

  ctx.scopeRoot = chooseDenoisedFullRoot(ctx);
  ctx.effectiveContentMode = 'denoised-full';
  ctx.scopeMatched = true;
  pushWarningUnique(
    ctx,
    makeQualityWarning(
      'SMART_FALLBACK',
      '未识别到明确单一正文，已按全文去噪转换。可查看完整原网页对照，或开启「点选」直接锁定主体区域',
    ),
  );
}
