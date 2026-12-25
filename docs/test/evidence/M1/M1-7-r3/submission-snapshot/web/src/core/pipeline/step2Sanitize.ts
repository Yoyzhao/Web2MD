import { PIPELINE_LIMITS } from '../constants';
import type { PipelineContext, PipelineDeps } from './types';

/**
 * 静态无脚本环境下揭示内联 JS 入场占位隐藏（如微信公众号 #js_content 的 style="visibility: hidden; opacity: 0"）。
 * 仅处理同时满足以下条件的元素：无 hidden 属性、非 aria-hidden="true"、内联 style 含 visibility:hidden 且不含 display:none。
 * 仅移除其内联 visibility 声明及同元素 opacity: 0 声明；display:none、单独 opacity:0、hidden 属性与 aria-hidden 一律保持原语义。
 */
export function revealInlineJsPlaceholderHidden(doc: Document): void {
  doc.querySelectorAll('[style]').forEach((el) => {
    if (el.hasAttribute('hidden')) return;
    if (el.getAttribute('aria-hidden') === 'true') return;
    const rawStyle = el.getAttribute('style') || '';
    if (!/visibility\s*:\s*hidden/i.test(rawStyle)) return;
    if (/display\s*:\s*none/i.test(rawStyle)) return;
    const htmlEl = el as HTMLElement;
    if (!htmlEl.style) return;
    htmlEl.style.removeProperty('visibility');
    if (htmlEl.style.getPropertyValue('opacity').trim() === '0') {
      htmlEl.style.removeProperty('opacity');
    }
    if (htmlEl.style.length === 0) el.removeAttribute('style');
  });
}

/**
 * Step 2 基础标签清洗：在已挂载离屏 workDoc 原地删除脚本/元信息/iframe/表单控件/注释/装饰小 svg；
 * 严格豁免 checkbox（同步 checked 属性），保留 <base>、<style>、<link rel="stylesheet"> 到 Step 7。
 * 本步删除的基础标签只计入 nonWhitelistIframeCount 等上下文计数，绝不写入 removedItems（removedRegions）。
 */
export function runStep2Sanitize(ctx: PipelineContext, deps: PipelineDeps): void {
  const doc = ctx.workDoc;

  // 非白名单 iframe 计数与尺寸快照（白名单媒体与 video/audio 已在 Step 1 替换）。
  const iframes = Array.from(doc.querySelectorAll('iframe'));
  if (iframes.length > 0) {
    const snaps = deps.styleProbe.captureBatch(iframes, doc);
    ctx.nonWhitelistIframeCount = iframes.length;
    ctx.nonWhitelistIframeLarge = iframes.some((f) => {
      const s = snaps.get(f);
      return !!s && s.width >= PIPELINE_LIMITS.singleIframeLargeWidth && s.height >= PIPELINE_LIMITS.singleIframeLargeHeight;
    });
  }

  // 登录墙检测所需的可见密码框快照（在删除 input 前读取）。
  const pwInputs = Array.from(doc.querySelectorAll('input[type="password" i]'));
  const pwSnaps = pwInputs.length > 0 ? deps.styleProbe.captureBatch(pwInputs, doc) : new Map();
  ctx.metaSnapshot = {
    ...(ctx.metaSnapshot || {
      author: null,
      published: null,
      canonical: null,
      ogUrl: null,
      docTitle: null,
      firstH1Text: null,
      htmlBytes: new TextEncoder().encode(ctx.input.html || '').length,
      hasHiddenBlocks: false,
      hasVisiblePassword: false,
    }),
    hasVisiblePassword: pwInputs.some((el) => {
      const s = pwSnaps.get(el);
      if (s) return s.display !== 'none' && s.visibility !== 'hidden';
      return !el.hasAttribute('hidden') && !(el.getAttribute('style') || '').includes('display:none');
    }),
  };

  const removeSelectors = [
    'script',
    'noscript',
    'template',
    'meta',
    'iframe',
    'object',
    'embed',
    'select',
    'textarea',
    'button',
  ];
  doc.querySelectorAll(removeSelectors.join(',')).forEach((el) => el.remove());

  // 非 checkbox 的 input 删除；checkbox 豁免并同步 checked 状态。
  doc.querySelectorAll('input').forEach((input) => {
    const type = (input.getAttribute('type') || 'text').trim().toLowerCase();
    if (type !== 'checkbox') {
      input.remove();
      return;
    }
    input.setAttribute('type', 'checkbox');
    const cb = input as HTMLInputElement;
    const isChecked = cb.checked || input.hasAttribute('checked');
    if (isChecked) input.setAttribute('checked', '');
    else input.removeAttribute('checked');
  });

  // 已建 tabMeta 的 tablist 容器及残留 role=tablist 整体移除。
  doc.querySelectorAll('[role="tablist"]').forEach((el) => el.remove());

  // form 容器解包保留内部文本结构（内部控件已清理），防止残留表单提交语义。
  for (const form of Array.from(doc.querySelectorAll('form'))) {
    form.replaceWith(...Array.from(form.childNodes));
  }

  // 装饰小 svg 清理（快照尺寸 <=24 或按钮/aria-hidden 内无 >=20 字文本）。
  const svgs = Array.from(doc.querySelectorAll('svg'));
  if (svgs.length > 0) {
    const svgSnaps = deps.styleProbe.captureBatch(svgs, doc);
    for (const svg of svgs) {
      const s = svgSnaps.get(svg);
      const small =
        (!!s && s.width <= PIPELINE_LIMITS.decorativeSvgMaxSize && s.height <= PIPELINE_LIMITS.decorativeSvgMaxSize) ||
        hasSmallIconViewBox(svg);
      let inButtonOrHidden = false;
      let p = svg.parentElement;
      while (p) {
        if (p.tagName === 'BUTTON' || p.getAttribute('aria-hidden') === 'true') {
          inButtonOrHidden = true;
          break;
        }
        p = p.parentElement;
      }
      const shortText = (svg.textContent || '').replace(/\s+/g, '').length < 20;
      if ((small || inButtonOrHidden) && shortText) svg.remove();
    }
  }

  // HTML 注释清除。
  const walker = doc.createTreeWalker(doc.documentElement, 128 /* NodeFilter.SHOW_COMMENT */);
  const comments: Node[] = [];
  while (walker.nextNode()) comments.push(walker.currentNode);
  for (const c of comments) c.parentNode?.removeChild(c);

  // on* 与 srcdoc 属性清除。
  doc.querySelectorAll('*').forEach((el) => {
    for (const attr of Array.from(el.attributes)) {
      const n = attr.name.toLowerCase();
      if (n.startsWith('on') || n === 'srcdoc') el.removeAttribute(attr.name);
    }
  });

  // 揭示静态页面内联 JS 入场占位隐藏正文（供 Step 3 计算样式、Step 4 Readability 与 Step 5 可见性判定读取到正文）。
  revealInlineJsPlaceholderHidden(doc);

  // 清除标题内纯 UI 永久链接/自锚点装饰（不影响正文真实链接与 C# 等标题文字）。
  cleanHeadingSelfAnchors(doc);
}

const HEADING_ANCHOR_CLASS_RE = /(?:^|\s)(?:headerlink|heading-anchor|md-anchor|permalink|anchor-link)(?:\s|$)/i;

function compactAnchorText(raw: string | null | undefined): string {
  return (raw || '').replace(/\s+/g, '');
}

function isSelfAnchorLink(a: Element): boolean {
  const href = (a.getAttribute('href') || '').trim();
  const cls = a.getAttribute('class') || '';
  const title = a.getAttribute('title') || '';
  return href.startsWith('#') || HEADING_ANCHOR_CLASS_RE.test(cls) || /permanent\s*link/i.test(title);
}

/** viewBox 内在尺寸 ≤24 的图标（典型 Material 24×24 图标）：外部 CSS 未加载导致渲染快照默认 300×150 时仍识别为装饰小图标。 */
function hasSmallIconViewBox(svg: Element): boolean {
  const raw = (svg.getAttribute('viewBox') || '').trim();
  if (!raw) return false;
  const parts = raw.split(/[\s,]+/).map(Number);
  if (parts.length !== 4 || parts.some((n) => !Number.isFinite(n))) return false;
  const w = parts[2] || 0;
  const h = parts[3] || 0;
  return w > 0 && h > 0 && w <= PIPELINE_LIMITS.decorativeSvgMaxSize && h <= PIPELINE_LIMITS.decorativeSvgMaxSize;
}

/**
 * Bug-011：清理 h1-h6 内的永久链接符号（¶/# 链接或 md-anchor 等锚点类 span）与整标题自锚点链接包裹。
 * 仅针对自锚点/锚点类元素且文本为纯符号或包裹全部标题文字，绝不误删普通引用链接或标题中的 C# 文字。
 */
export function cleanHeadingSelfAnchors(doc: Document): void {
  doc.querySelectorAll('h1, h2, h3, h4, h5, h6').forEach((h) => {
    for (const el of Array.from(h.querySelectorAll('a, span'))) {
      if (!h.contains(el)) continue;
      const cls = el.getAttribute('class') || '';
      const txt = compactAnchorText(el.textContent);
      const symbolOnly = txt === '' || txt === '#' || txt === '¶';
      if (el.tagName === 'A') {
        if (symbolOnly && isSelfAnchorLink(el)) el.remove();
      } else if (symbolOnly && HEADING_ANCHOR_CLASS_RE.test(cls)) {
        el.remove();
      }
    }

    // 第二遍处理整标题被自锚点链接包裹（如 MDN <a class="heading-anchor">Title</a>）：解包保留文字
    for (const a of Array.from(h.querySelectorAll('a'))) {
      if (!h.contains(a) || !isSelfAnchorLink(a)) continue;
      const aTxt = compactAnchorText(a.textContent);
      if (aTxt.length > 0 && compactAnchorText(h.textContent) === aTxt) {
        a.replaceWith(...Array.from(a.childNodes));
      }
    }
  });
}
