import { NOISE_CLASS_TOKENS, PIPELINE_LIMITS, UID_ATTR } from '../constants';
import type { RemovedRegionCategory } from '../../types/models';
import type { ElementStyleSnapshot } from '../styleProbe';
import type { PipelineContext, PipelineDeps } from './types';
import { removeWithRecord } from './types';
import { normalizeWsStrip } from './step3CodeFold';

const KEEP_EXEMPT_ATTRS = ['data-w2m-restored', 'data-w2m-keep-panel'] as const;

function hasSelfExemptAttr(el: Element): boolean {
  for (const attr of KEEP_EXEMPT_ATTRS) {
    if (el.hasAttribute(attr)) return true;
  }
  return false;
}

function isNonContentTag(el: Element): boolean {
  return (
    el.tagName === 'STYLE' ||
    el.tagName === 'LINK' ||
    el.tagName === 'BASE' ||
    el.tagName === 'META' ||
    el.tagName === 'SCRIPT' ||
    el.tagName === 'TITLE' ||
    el.tagName === 'HEAD' ||
    el.tagName === 'BR'
  );
}

function hasInlineDisplayNone(el: Element): boolean {
  return (el.getAttribute('style') || '').replace(/\s+/g, '').toLowerCase().includes('display:none');
}

function clearInlineDisplayOnly(el: Element): void {
  const st = el.getAttribute('style');
  if (!st) return;
  const parts = st
    .split(';')
    .map((s) => s.trim())
    .filter((s) => s && !/^display\s*:/i.test(s));
  if (parts.length > 0) el.setAttribute('style', parts.join('; '));
  else el.removeAttribute('style');
}

function removeOutermost(
  ctx: PipelineContext,
  candidates: Element[],
  category: RemovedRegionCategory,
  reasonLabel: string,
): void {
  const set = new Set(candidates);
  const outer = candidates.filter((el) => {
    for (let p = el.parentElement; p; p = p.parentElement) {
      if (set.has(p)) return false;
    }
    return true;
  });
  for (const el of outer) {
    removeWithRecord(ctx, el, category, reasonLabel);
  }
}

function runTabStrategy(ctx: PipelineContext, deps: PipelineDeps): void {
  const root = ctx.scopeRoot;
  if (!root || ctx.tabMeta.size === 0) return;

  const groups = new Map<string, Array<{ el: Element; meta: import('./types').TabMetaEntry }>>();
  const allPanelEls: Element[] = [];
  for (const [panelUid, meta] of ctx.tabMeta.entries()) {
    const el = ctx.workDoc.querySelector(`[${UID_ATTR}="${panelUid}"]`);
    if (!el || !ctx.workDoc.documentElement.contains(el)) continue;
    if (el !== root && !root.contains(el)) continue;
    const list = groups.get(meta.groupKey) || [];
    list.push({ el, meta });
    groups.set(meta.groupKey, list);
    allPanelEls.push(el);
  }

  if (groups.size === 0) return;
  const snaps = deps.styleProbe.captureBatch(allPanelEls, ctx.workDoc);
  const notices: string[] = [];
  let totalPanels = 0;

  for (const items of groups.values()) {
    items.sort((a, b) => a.meta.order - b.meta.order);
    totalPanels += items.length;
    const groupCount = items.length;

    if (ctx.settings.keepAllTabs) {
      items.forEach((item, idx) => {
        item.el.setAttribute('data-w2m-keep-panel', '1');
        clearInlineDisplayOnly(item.el);
        const h3 = ctx.workDoc.createElement('h3');
        h3.textContent = item.meta.label || `选项卡 ${idx + 1}`;
        item.el.insertBefore(h3, item.el.firstChild);
      });
      notices.push(`检测到 ${groupCount} 个选项卡，已保留全部选项卡并标注标签`);
    } else {
      const explicitlySelected = items.filter((it) => it.meta.selected);
      let winner: Element;
      if (explicitlySelected.length > 0) {
        winner = explicitlySelected[0].el;
      } else {
        const visible = items.find((it) => {
          const s = snaps.get(it.el);
          return !it.el.hasAttribute('hidden') && !hasInlineDisplayNone(it.el) && (!s || (s.display !== 'none' && s.visibility !== 'hidden'));
        });
        winner = visible ? visible.el : items[0].el;
      }

      for (const item of items) {
        if (item.el === winner || item.el === root) {
          item.el.setAttribute('data-w2m-keep-panel', '1');
          clearInlineDisplayOnly(item.el);
        } else {
          removeWithRecord(ctx, item.el, 'scope', '未激活的选项卡面板（默认仅保留当前显示项）');
        }
      }
      notices.push(`检测到 ${groupCount} 个选项卡，已保留当前显示项`);
    }
  }

  ctx.tabPanelTotal = totalPanels;
  if (notices.length > 0) ctx.tabNotice = notices.join('；');
}

function runHiddenAndDuplicatePass(ctx: PipelineContext, deps: PipelineDeps): void {
  const root = ctx.scopeRoot;
  if (!root) return;

  const els = [root, ...Array.from(root.querySelectorAll('*'))];
  const snaps = deps.styleProbe.captureBatch(els, ctx.workDoc);
  const toRemoveHidden: Element[] = [];
  const srOnlyRemove: Element[] = [];

  for (const el of els) {
    if (el === root) continue;
    if (hasSelfExemptAttr(el)) continue;
    if (isNonContentTag(el)) continue;
    const s = snaps.get(el);
    const textLen = normalizeWsStrip(el.textContent || '').length;
    const hasImg = !!el.querySelector('img');

    const hiddenByStyle =
      el.hasAttribute('hidden') ||
      hasInlineDisplayNone(el) ||
      (s && (s.display === 'none' || s.visibility === 'hidden' || s.contentVisibility === 'hidden'));
    const transparentEmpty = s && s.opacity === 0 && textLen === 0 && !hasImg;
    const trackingTiny = isTrackingPixelBox(el, s, textLen);

    if (hiddenByStyle) toRemoveHidden.push(el);
    else if (transparentEmpty) toRemoveHidden.push(el);
    else if (trackingTiny) toRemoveHidden.push(el);
    else if (ctx.settings.denoiseHiddenFloat) {
      const clsTokens = (el.getAttribute('class') || '').toLowerCase().split(/\s+/);
      if ((clsTokens.includes('sr-only') || clsTokens.includes('visually-hidden')) && textLen < 80) {
        srOnlyRemove.push(el);
      }
    }
  }

  removeOutermost(ctx, toRemoveHidden, 'hidden', '不可见隐藏块或追踪层已移除');
  removeOutermost(ctx, srOnlyRemove, 'hidden', '无障碍辅助短文本副本已清理');

  // 相邻兄弟 <p>/<pre> 规范化文本去重（≥20 字，只留第一个可见实例，所有模式执行）。
  const parents = [root, ...Array.from(root.querySelectorAll('*'))];
  for (const parent of parents) {
    const kids = Array.from(parent.children);
    for (let i = 0; i < kids.length - 1; i++) {
      const a = kids[i];
      const b = kids[i + 1];
      if (!parent.contains(b)) continue;
      if (hasSelfExemptAttr(b)) continue;
      const sameKind = (a.tagName === 'P' && b.tagName === 'P') || (a.tagName === 'PRE' && b.tagName === 'PRE');
      if (!sameKind) continue;
      const sigA = normalizeWsStrip(a.textContent || '');
      const sigB = normalizeWsStrip(b.textContent || '');
      if (sigA.length >= PIPELINE_LIMITS.adjacentDupMinChars && sigA === sigB) {
        removeWithRecord(ctx, b, 'hidden', '相邻重复段落或代码副本已去重');
      }
    }
  }
}

function parseInlineCssPx(styleText: string, prop: 'width' | 'height'): number | null {
  for (const decl of styleText.split(';')) {
    const idx = decl.indexOf(':');
    if (idx < 0) continue;
    if (decl.slice(0, idx).trim().toLowerCase() !== prop) continue;
    const v = decl
      .slice(idx + 1)
      .replace(/!important/ig, '')
      .trim();
    if (/^[0-9]+(?:\.[0-9]+)?(?:px)?$/i.test(v)) return Number.parseFloat(v);
  }
  return null;
}

function explicitDimensionPx(el: Element, attr: 'width' | 'height'): number | null {
  const raw = el.getAttribute(attr);
  if (raw !== null && raw.trim() !== '') {
    const v = raw.trim();
    if (/^[0-9]+(?:\.[0-9]+)?$/.test(v)) return Number.parseFloat(v);
  }
  return parseInlineCssPx(el.getAttribute('style') || '', attr);
}

/**
 * ≤2px 追踪块判定：显式声明宽高 ≤2 或渲染正盒宽高均 ≤2。
 * 关键防误删（北极星）：未加载完成的 <img> 与仅包裹未加载图片的容器矩形为 0×0，
 * 未显式声明 ≤2px 尺寸时绝不按 0×0 当追踪像素删除；非 img 还须无文本与媒体子节点。
 */
function isTrackingPixelBox(el: Element, s: ElementStyleSnapshot | undefined, textLen: number): boolean {
  if (!s) return false;
  const wAttr = explicitDimensionPx(el, 'width');
  const hAttr = explicitDimensionPx(el, 'height');
  const nonImgSafeToRemove = textLen === 0 && !el.querySelector('img, svg, canvas, table, pre, video, audio');

  if (wAttr !== null || hAttr !== null) {
    const effW = wAttr !== null ? wAttr : s.width;
    const effH = hAttr !== null ? hAttr : s.height;
    if (effW >= 0 && effW <= 2 && effH >= 0 && effH <= 2) {
      return el.tagName === 'IMG' ? true : nonImgSafeToRemove;
    }
  }
  const renderedTiny = s.width > 0 && s.width <= 2 && s.height > 0 && s.height <= 2;
  if (!renderedTiny) return false;
  return el.tagName === 'IMG' ? true : nonImgSafeToRemove;
}

function isContentImageBySnap(img: Element, snaps: Map<Element, ElementStyleSnapshot>): boolean {
  const s = snaps.get(img);
  if (s && (s.width > 0 || s.height > 0)) return !(s.width <= 2 && s.height <= 2);
  const w = Number.parseFloat(img.getAttribute('width') || '100');
  const h = Number.parseFloat(img.getAttribute('height') || '100');
  return !(w <= 2 && h <= 2);
}

function isLongParaProtected(el: Element, snaps: Map<Element, ElementStyleSnapshot>): boolean {
  let longParas = 0;
  el.querySelectorAll('p').forEach((p) => {
    if (normalizeWsStrip(p.textContent || '').length >= PIPELINE_LIMITS.paragraphLongChars) longParas++;
  });
  if (longParas >= PIPELINE_LIMITS.longContentProtectParas) return true;

  let contentImgs = 0;
  el.querySelectorAll('img').forEach((img) => {
    if (isContentImageBySnap(img, snaps)) contentImgs++;
  });
  return contentImgs >= PIPELINE_LIMITS.minContentImages;
}

function isInsideMainOrArticle(el: Element, root: Element): boolean {
  for (let p = el.parentElement; p && p !== root; p = p.parentElement) {
    if (p.tagName === 'MAIN' || p.tagName === 'ARTICLE') return true;
  }
  return false;
}

function hasListItemProtection(el: Element): boolean {
  const lis = Array.from(el.querySelectorAll('li'));
  if (lis.length === 0) return false;
  return lis.every((li) => normalizeWsStrip(li.textContent || '').length >= PIPELINE_LIMITS.bodyListItemMinChars);
}

function runFloatAndModalPass(ctx: PipelineContext, deps: PipelineDeps): void {
  if (!ctx.settings.denoiseHiddenFloat) return;
  const root = ctx.scopeRoot;
  if (!root) return;

  const els = [root, ...Array.from(root.querySelectorAll('*'))];
  const snaps = deps.styleProbe.captureBatch(els, ctx.workDoc);
  const floatRemove: Element[] = [];
  const viewArea = PIPELINE_LIMITS.viewportWidth * PIPELINE_LIMITS.viewportHeight;

  for (const el of els) {
    if (el === root) continue;
    if (hasSelfExemptAttr(el)) continue;
    if (isNonContentTag(el)) continue;

    if (el.getAttribute('role') === 'dialog' || el.getAttribute('aria-modal') === 'true') {
      floatRemove.push(el);
      continue;
    }

    const s = snaps.get(el);
    if (!s || (s.position !== 'fixed' && s.position !== 'sticky')) continue;

    const hasLinkOrClose =
      !!el.querySelector('a, button, [class*="close"], [aria-label]') ||
      /close|关闭|客服/i.test(el.getAttribute('class') || '');
    if (!hasLinkOrClose) continue;

    const topBottomBar =
      (s.top <= PIPELINE_LIMITS.floatTopBottomMaxOffset || s.bottom <= PIPELINE_LIMITS.floatTopBottomMaxOffset) &&
      s.height <= PIPELINE_LIMITS.floatBarMaxHeight &&
      s.width > 2;
    const sideWidget =
      (s.left <= PIPELINE_LIMITS.floatTopBottomMaxOffset || s.right <= PIPELINE_LIMITS.floatTopBottomMaxOffset) &&
      s.width <= PIPELINE_LIMITS.floatSideMaxWidth &&
      s.height > 2;
    const areaRatio = (s.width * s.height) / viewArea;
    const smallOverlay = s.width > 2 && s.height > 2 && areaRatio < PIPELINE_LIMITS.floatAreaMaxRatio && s.height <= PIPELINE_LIMITS.floatSmallMaxHeight;

    // 大面积正文容器（面积 ≥15% 且高 >240 且非贴边窄条）不删。
    if (topBottomBar || sideWidget || smallOverlay) floatRemove.push(el);
  }

  removeOutermost(ctx, floatRemove, 'float', '悬浮挂件或弹窗浮层已移除');
}

function runFeatureDensityPass(ctx: PipelineContext, deps: PipelineDeps): void {
  if (!ctx.settings.denoiseFeatureDensity || ctx.lockedScopeActive || ctx.effectiveContentMode === 'raw-full') {
    return;
  }
  const root = ctx.scopeRoot;
  if (!root) return;

  const tokenSet = new Set(NOISE_CLASS_TOKENS.map((t) => t.toLowerCase()));

  // ④a 分词特征去噪
  const featureCands = Array.from(root.querySelectorAll('div, section, aside, nav, ul, ol, form, header, footer'));
  if (featureCands.length > 0) {
    const imgsAll = featureCands.flatMap((c) => Array.from(c.querySelectorAll('img')));
    const imgSnaps = imgsAll.length > 0 ? deps.styleProbe.captureBatch(imgsAll, ctx.workDoc) : new Map<Element, ElementStyleSnapshot>();
    const toRemove: Element[] = [];
    for (const el of featureCands) {
      if (!root.contains(el)) continue;
      if (hasSelfExemptAttr(el)) continue;
      const rawTokens = ((el.getAttribute('class') || '') + ' ' + (el.getAttribute('id') || ''))
        .toLowerCase()
        .split(/[-_\s]+/)
        .filter(Boolean);
      if (!rawTokens.some((t) => tokenSet.has(t))) continue;
      if (isLongParaProtected(el, imgSnaps)) continue;
      toRemove.push(el);
    }
    removeOutermost(ctx, toRemove, 'feature', '命中分词特征词根的广告或侧栏区块已移除');
  }

  // ④b 高链接密度去噪（保护 <p>、标题及其内部行内节点与正文长条目列表）
  const allInside = Array.from(root.querySelectorAll('*'));
  const densityCands: Element[] = [];
  for (const el of allInside) {
    if (el.tagName === 'LI' || isNonContentTag(el)) continue;
    // Bug-007：表格矩形与代码块不可拆解——链接密度去噪绝不删 <table>、表格内 td/tr 等节点或包含表格的包装块，防表头与数据错列/整表丢失
    if (
      el.tagName === 'TABLE' ||
      el.closest('table') !== null ||
      el.querySelector('table') !== null ||
      el.tagName === 'PRE' ||
      el.tagName === 'CODE' ||
      el.closest('pre') !== null
    ) {
      continue;
    }
    // 段落与标题（含内部行内包裹节点）不是链接堆容器：整标题包在自锚点链接中（如 MDN heading-anchor）时链接占比 100% 不得误删
    if (el.closest('p, h1, h2, h3, h4, h5, h6, [role="heading"]')) continue;
    if (hasSelfExemptAttr(el)) continue;
    const textLen = normalizeWsStrip(el.textContent || '').length;
    if (textLen <= 0 || textLen >= PIPELINE_LIMITS.linkDensityMaxChars) continue;
    let linkLen = 0;
    el.querySelectorAll('a').forEach((a) => {
      linkLen += normalizeWsStrip(a.textContent || '').length;
    });
    if (linkLen / textLen < PIPELINE_LIMITS.linkDensityRatio) continue;

    // 正文列表保护：位于 main/article/scopeRoot 内且每条目均 >=25 字的列表
    const isListOrInMain = (el.tagName === 'UL' || el.tagName === 'OL' || el.querySelector('li') !== null) &&
      (el.tagName === 'UL' || el.tagName === 'OL' || isInsideMainOrArticle(el, root));
    if (isListOrInMain && hasListItemProtection(el)) continue;
    densityCands.push(el);
  }
  removeOutermost(ctx, densityCands, 'link-density', '高链接密度推荐或导航链接堆已移除');

  // ④c denoised-full 外围结构清理（nav/footer/主内容外 aside）
  if (ctx.effectiveContentMode === 'denoised-full') {
    const structCands = Array.from(root.querySelectorAll('nav, footer, aside'));
    const imgsInStruct = structCands.flatMap((c) => Array.from(c.querySelectorAll('img')));
    const structSnaps = imgsInStruct.length > 0 ? deps.styleProbe.captureBatch(imgsInStruct, ctx.workDoc) : new Map<Element, ElementStyleSnapshot>();
    const toRemove: Element[] = [];
    for (const el of structCands) {
      if (!root.contains(el)) continue;
      if (hasSelfExemptAttr(el)) continue;
      if (el.tagName === 'ASIDE' && isInsideMainOrArticle(el, root)) continue;
      if (isLongParaProtected(el, structSnaps)) continue;
      toRemove.push(el);
    }
    removeOutermost(ctx, toRemove, 'structure', '页面级导航/页脚或主内容外侧栏已移除');
  }
}

export function runStep5Denoise(ctx: PipelineContext, deps: PipelineDeps): void {
  runTabStrategy(ctx, deps);
  runHiddenAndDuplicatePass(ctx, deps);
  runFloatAndModalPass(ctx, deps);
  runFeatureDensityPass(ctx, deps);
}
