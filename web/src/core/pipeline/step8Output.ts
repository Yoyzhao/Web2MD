import { UID_ATTR } from '../constants';
import { REMOVED_REGION_CATEGORIES } from '../../types/models';
import type { QualityWarning, RemovedRegion, RemovedRegionCategory, StructureCounts } from '../../types/models';
import type { PipelineContext, PipelineOutput } from './types';
import { collectHeuristicWarnings } from './pipelineMeta';
import { normalizeWsStrip } from './step3CodeFold';

export function countStructure(root: Element | Document): StructureCounts {
  return {
    images: root.querySelectorAll('img').length,
    tables: root.querySelectorAll('table').length,
    codeBlocks: root.querySelectorAll('pre').length,
    headings: root.querySelectorAll('h1, h2, h3, h4, h5, h6').length,
    textChars: countNonWsTextChars(root),
  };
}

export function countNonWsTextChars(root: Element | Document): number {
  const doc = (root.nodeType === 9 ? root : root.ownerDocument) as Document;
  const scope: Node = root.nodeType === 9 ? (root as Document).documentElement || (root as Document) : root;
  const walker = doc.createTreeWalker(scope, 4 /* SHOW_TEXT */);
  let chars = 0;
  while (walker.nextNode()) {
    const tn = walker.currentNode;
    let skip = false;
    for (let p = tn.parentElement; p; p = p.parentElement) {
      if (p.tagName === 'SCRIPT' || p.tagName === 'STYLE' || p.tagName === 'NOSCRIPT' || p.tagName === 'TEMPLATE' || p.tagName === 'HEAD') {
        skip = true;
        break;
      }
    }
    if (!skip) chars += (tn.textContent || '').replace(/\s+/g, '').length;
  }
  return chars;
}

const SKIP_SCOPE_DIFF_TAGS = new Set([
  'SCRIPT',
  'STYLE',
  'NOSCRIPT',
  'TEMPLATE',
  'LINK',
  'META',
  'BR',
  'HR',
]);

function collectOmittedSubtrees(sourceBody: Element, scopeUidSet: Set<string>): Element[] {
  const hasAnyUidInScope = (el: Element): boolean => {
    const own = el.getAttribute(UID_ATTR);
    if (own && scopeUidSet.has(own)) return true;
    const desc = el.querySelectorAll(`[${UID_ATTR}]`);
    for (let i = 0; i < desc.length; i++) {
      const u = desc[i].getAttribute(UID_ATTR);
      if (u && scopeUidSet.has(u)) return true;
    }
    return false;
  };

  const hasMeaningfulContent = (el: Element): boolean => {
    if (normalizeWsStrip(el.textContent || '').length >= 6) return true;
    return el.querySelector('img, table, pre, h1, h2, h3') !== null;
  };

  const out: Element[] = [];
  const visit = (parent: Element) => {
    for (const child of Array.from(parent.children)) {
      if (SKIP_SCOPE_DIFF_TAGS.has(child.tagName)) continue;
      const u = child.getAttribute(UID_ATTR);
      if (!u || hasAnyUidInScope(child)) {
        visit(child);
      } else {
        if (hasMeaningfulContent(child)) out.push(child);
      }
    }
  };
  visit(sourceBody);
  return out;
}

const CATEGORY_PRIORITY: Record<RemovedRegionCategory, number> = {
  manual: 100,
  'manual-css': 90,
  hidden: 70,
  float: 65,
  feature: 60,
  'link-density': 60,
  structure: 60,
  scope: 40,
  'outside-lock': 40,
};

export function finalizeRemovedRegions(ctx: PipelineContext): RemovedRegion[] {
  const legalCats = new Set<string>(REMOVED_REGION_CATEGORIES);
  const scopeUidSet = new Set<string>();
  const sr = ctx.scopeRoot;
  if (sr) {
    const own = sr.getAttribute(UID_ATTR);
    if (own) scopeUidSet.add(own);
    sr.querySelectorAll(`[${UID_ATTR}]`).forEach((el) => {
      const u = el.getAttribute(UID_ATTR);
      if (u) scopeUidSet.add(u);
    });
  }

  // uid → sourceDoc 节点映射（sourceDoc 从不被删改，用于精确祖先去重）
  const sourceByUid = new Map<string, Element>();
  ctx.sourceDoc.querySelectorAll(`[${UID_ATTR}]`).forEach((el) => {
    const u = el.getAttribute(UID_ATTR);
    if (u) sourceByUid.set(u, el);
  });

  type Cand = { uid: string; category: RemovedRegionCategory; reasonLabel: string; excludeSelector: string | null; el: Element | null; prio: number };
  const byUid = new Map<string, Cand>();

  for (const item of ctx.removedItems) {
    const r = item.record;
    if (!r.uid || !/^\d+$/.test(r.uid) || !legalCats.has(r.category)) continue;
    const cat = r.category as RemovedRegionCategory;
    const prio = CATEGORY_PRIORITY[cat] ?? 10;
    const prev = byUid.get(r.uid);
    if (!prev || prio > prev.prio) {
      byUid.set(r.uid, {
        uid: r.uid,
        category: cat,
        reasonLabel: r.reasonLabel || '已移除区域',
        excludeSelector: cat === 'manual' || cat === 'manual-css' ? r.excludeSelector : null,
        el: sourceByUid.get(r.uid) || null,
        prio,
      });
    }
  }

  // Step 4 范围裁减差集补充（sourceDoc 中完全未进入 scopeRoot 的顶层子树）
  if (ctx.sourceDoc.body && sr) {
    const omitted = collectOmittedSubtrees(ctx.sourceDoc.body, scopeUidSet);
    const supplementCat: RemovedRegionCategory = ctx.lockedScopeActive ? 'outside-lock' : 'scope';
    const supplementReason = ctx.lockedScopeActive
      ? '未在选取范围内（当前为点选正文锁定模式）'
      : '超出当前转换范围未纳入正文（自动范围裁减）';
    for (const el of omitted) {
      const u = el.getAttribute(UID_ATTR);
      if (!u || !/^\d+$/.test(u)) continue;
      if (byUid.has(u)) continue;
      byUid.set(u, {
        uid: u,
        category: supplementCat,
        reasonLabel: supplementReason,
        excludeSelector: null,
        el,
        prio: CATEGORY_PRIORITY[supplementCat],
      });
    }
  }

  // 深度升序排列后用 sourceDoc 祖先集合去重，只保留最外层记录
  const cands = Array.from(byUid.values());
  const depthOf = (el: Element | null): number => {
    if (!el) return 999999;
    let d = 0;
    for (let p = el.parentElement; p; p = p.parentElement) d++;
    return d;
  };
  cands.sort((a, b) => {
    const da = depthOf(a.el);
    const db = depthOf(b.el);
    if (da !== db) return da - db;
    return b.prio - a.prio;
  });

  const keptSourceEls = new Set<Element>();
  const out: RemovedRegion[] = [];
  for (const c of cands) {
    const srcEl = c.el;
    if (srcEl) {
      let covered = false;
      for (let p = srcEl.parentElement; p; p = p.parentElement) {
        if (keptSourceEls.has(p)) { covered = true; break; }
      }
      if (covered) continue;
      keptSourceEls.add(srcEl);
    }
    out.push({
      uid: c.uid,
      category: c.category,
      reasonLabel: c.reasonLabel,
      excludeSelector: c.category === 'manual' || c.category === 'manual-css' ? c.excludeSelector : null,
    });
  }
  return out;
}

export function buildPipelineOutput(ctx: PipelineContext, outDoc: Document, startMs: number): PipelineOutput {
  const convertedSourceHtml = outDoc.body.innerHTML;
  const originalCounts = ctx.sourceDoc.body ? countStructure(ctx.sourceDoc.body) : countStructure(ctx.sourceDoc);
  const sourceCounts = countStructure(outDoc.body);
  const hasStructure = sourceCounts.images > 0 || sourceCounts.tables > 0 || sourceCounts.codeBlocks > 0;

  collectHeuristicWarnings(ctx, sourceCounts.textChars, hasStructure);

  const seenCodes = new Set<string>();
  const warnings: QualityWarning[] = [];
  for (const w of ctx.warnings) {
    if (seenCodes.has(w.code)) continue;
    seenCodes.add(w.code);
    warnings.push(w);
  }

  return {
    convertedSourceHtml,
    sourceHtmlWithUids: '<!DOCTYPE html>' + (ctx.sourceDoc.documentElement?.outerHTML || ''),
    originalCounts,
    sourceCounts,
    removedRegions: finalizeRemovedRegions(ctx),
    warnings,
    sourceMeta: {
      author: ctx.metaSnapshot?.author ?? null,
      published: ctx.metaSnapshot?.published ?? null,
      canonical: ctx.metaSnapshot?.canonical ?? null,
      readabilityTitle: ctx.readabilityTitle,
      readabilityByline: ctx.readabilityByline,
      sourceTitle: ctx.input.sourceTitle ?? null,
      docTitle: ctx.metaSnapshot?.docTitle ?? null,
      firstH1Text: ctx.metaSnapshot?.firstH1Text ?? null,
      createdDate: ctx.input.createdDate,
    },
    effectiveContentMode: ctx.effectiveContentMode,
    tabNotice: ctx.tabNotice,
    pipelineMs: Math.max(0, performance.now() - startMs),
  };
}
