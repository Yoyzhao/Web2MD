import { PIPELINE_LIMITS } from '../constants';
import type { PipelineContext, PipelineDeps } from './types';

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
      const small = !!s && s.width <= PIPELINE_LIMITS.decorativeSvgMaxSize && s.height <= PIPELINE_LIMITS.decorativeSvgMaxSize;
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
}
