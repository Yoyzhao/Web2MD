import { tryNormalizeHttpUrl } from './step0Base';
import type { PipelineContext } from './types';

export interface SrcsetCandidate {
  url: string;
  score: number;
}

export function parseSrcsetCandidates(srcset: string): SrcsetCandidate[] {
  const out: SrcsetCandidate[] = [];
  const tokenRe = /(data:[^\s]+|[^\s,]+)(?:\s+(\d+(?:\.\d+)?)(w|x))?/g;
  let m: RegExpExecArray | null;
  while ((m = tokenRe.exec(srcset)) !== null) {
    let url = (m[1] || '').trim();
    url = url.replace(/^,+|,+$/g, '');
    if (!url) continue;
    const val = m[2] ? Number.parseFloat(m[2]) : 1;
    const unit = m[3] || 'w';
    const score = unit === 'x' ? val * 10000 : val;
    if (Number.isFinite(score)) out.push({ url, score });
  }
  return out;
}

export function pickBestSrcsetUrl(srcset: string): string | null {
  const list = parseSrcsetCandidates(srcset);
  if (list.length === 0) return null;
  let best = list[0];
  for (const c of list) if (c.score > best.score) best = c;
  return best.url || null;
}

function isPlaceholderSrc(src: string | null): boolean {
  if (src === null) return true;
  const s = src.trim();
  if (!s) return true;
  const lower = s.toLowerCase();
  if (lower.startsWith('data:image/gif;base64,r0lgodlhaqab')) return true;
  if (/^data:image\/(png|gif|webp);base64,/i.test(s) && s.length < 80) return true;
  return false;
}

function unwrapElement(el: Element): void {
  el.replaceWith(...Array.from(el.childNodes));
}

const TEMP_ATTR_EXACT = new Set([
  'data-w2m-uid',
  'data-w2m-restored',
  'data-w2m-keep-panel',
  'data-w2m-raw-src',
  'data-w2m-equiv-off',
  'data-w2m-scope-root',
]);

function isDangerousLinkValue(raw: string): boolean {
  const compact = raw
    .split('')
    .filter((ch) => {
      const code = ch.charCodeAt(0);
      return code > 32 && code !== 127;
    })
    .join('')
    .toLowerCase();
  return compact.startsWith('javascript:') || compact.startsWith('vbscript:') || compact.startsWith('data:text/html');
}

function resolveAllowedHref(rawTrim: string, validBase: string): string | null {
  try {
    const u = validBase ? new URL(rawTrim, validBase) : new URL(rawTrim);
    if (u.protocol !== 'http:' && u.protocol !== 'https:' && u.protocol !== 'mailto:') return null;
    if (u.protocol !== 'mailto:' && (u.username !== '' || u.password !== '')) return null;
    return u.href;
  } catch {
    return null;
  }
}

/**
 * Step 7 净化（在从 scopeRoot 深拷贝出的独立输出 Document 上执行，保持转换源与渲染树引用干净）：
 * ① 懒加载回填 ② URL 兜底绝对化与协议白名单 ③ 移除样式表/脚本/meta/base 与临时属性（保留 data-tex/data-w2m-math/data-code-lang）
 * ④ 非 pre/code 文本零宽与 NBSP 清理。
 */
export function runStep7Normalize(ctx: PipelineContext): Document {
  const scope = ctx.scopeRoot || ctx.workDoc.body || ctx.workDoc.documentElement;
  const outDoc = new DOMParser().parseFromString('<!DOCTYPE html><html><head></head><body></body></html>', 'text/html');
  const body = outDoc.body;

  if (scope.tagName === 'BODY' || scope.tagName === 'HTML') {
    for (const child of Array.from(scope.childNodes)) {
      body.appendChild(outDoc.importNode(child, true));
    }
  } else {
    body.appendChild(outDoc.importNode(scope, true));
  }

  // ① 懒加载图片回填
  body.querySelectorAll('img').forEach((img) => {
    if (img.hasAttribute('data-w2m-raw-src')) {
      const rawSaved = img.getAttribute('data-w2m-raw-src');
      if (rawSaved !== null) img.setAttribute('src', rawSaved);
      img.removeAttribute('data-w2m-raw-src');
    }
    const curSrc = img.getAttribute('src');
    if (!isPlaceholderSrc(curSrc)) return;
    const lazyAttrs = ['data-src', 'data-original', 'data-lazy-src', 'data-url'];
    for (const attr of lazyAttrs) {
      const val = img.getAttribute(attr);
      if (val && val.trim()) {
        img.setAttribute('src', val.trim());
        return;
      }
    }
    const srcset = img.getAttribute('srcset') || img.getAttribute('data-srcset') || '';
    if (srcset) {
      const best = pickBestSrcsetUrl(srcset);
      if (best) img.setAttribute('src', best);
    }
  });

  // ② URL 兜底绝对化与协议白名单（全部 getAttribute 读取）
  const validBase = tryNormalizeHttpUrl(ctx.resolvedBaseUrl) || '';

  for (const a of Array.from(body.querySelectorAll('a'))) {
    const rawHref = a.getAttribute('href');
    if (rawHref === null || rawHref.trim() === '' || isDangerousLinkValue(rawHref)) {
      unwrapElement(a);
      continue;
    }
    const rawTrim = rawHref.trim();
    const resolvedHref = resolveAllowedHref(rawTrim, validBase);
    if (!resolvedHref) {
      unwrapElement(a);
      continue;
    }

    if (ctx.settings.removeEmptyLinks) {
      // 无可见文本且不包含图片/媒体/表格的纯图标或空壳链接直接移除，防输出 [](url) 或在预览留下空图标位
      if (!(a.textContent || '').trim() && !a.querySelector('img, video, audio, table, pre')) {
        a.remove();
        continue;
      }
      const baseNoHash = validBase ? validBase.replace(/#.*$/, '') : '';
      const hrefNoHash = resolvedHref.replace(/#.*$/, '');
      if (rawTrim === '#' || (resolvedHref.endsWith('#') && hrefNoHash === baseNoHash)) {
        unwrapElement(a);
        continue;
      }
    }
    a.setAttribute('href', resolvedHref);
  }

  body.querySelectorAll('img').forEach((img) => {
    const rawSrc = img.getAttribute('src');
    if (rawSrc === null) return;
    const trimmed = rawSrc.trim();
    if (/^data:image\//i.test(trimmed)) return;
    if (isDangerousLinkValue(trimmed)) {
      img.removeAttribute('src');
      return;
    }
    if (validBase) {
      const abs = tryNormalizeHttpUrl(trimmed, validBase);
      if (abs) img.setAttribute('src', abs);
    }
  });

  // ③ 移除样式表/meta/script/base/嵌入标签与全部临时辅助属性
  body.querySelectorAll('style, link, meta, script, base, iframe, object, embed, noscript, template').forEach((el) => el.remove());
  body.querySelectorAll('*').forEach((el) => {
    for (const attr of Array.from(el.attributes)) {
      const n = attr.name.toLowerCase();
      if (TEMP_ATTR_EXACT.has(n)) el.removeAttribute(attr.name);
      else if (n.startsWith('data-w2m-') && n !== 'data-w2m-math') el.removeAttribute(attr.name);
      else if (n.startsWith('on') || n === 'srcdoc') el.removeAttribute(attr.name);
    }
  });

  // ④ 零宽字符与 NBSP 清理（跳过 pre/code 子树）
  if (ctx.settings.stripZeroWidth) {
    const walker = body.ownerDocument.createTreeWalker(body, 4 /* SHOW_TEXT */);
    const textNodes: Text[] = [];
    while (walker.nextNode()) {
      const tn = walker.currentNode as Text;
      let inCode = false;
      for (let p = tn.parentElement; p; p = p.parentElement) {
        if (p.tagName === 'PRE' || p.tagName === 'CODE') { inCode = true; break; }
        if (p === body) break;
      }
      if (!inCode) textNodes.push(tn);
    }
    for (const tn of textNodes) {
      tn.textContent = (tn.textContent || '')
        .replaceAll('\u200B', '')
        .replaceAll('\u200C', '')
        .replaceAll('\u200D', '')
        .replaceAll('\uFEFF', '')
        .replaceAll('\u00A0', ' ');
    }
  }

  // ⑤ 标题内部 b/strong 解包：标题本身已是粗体，避免相邻片段输出 **** 违反 CommonMark 定界规则而残留字面 **
  for (const h of Array.from(body.querySelectorAll('h1, h2, h3, h4, h5, h6'))) {
    h.querySelectorAll('b, strong').forEach((b) => {
      b.replaceWith(...Array.from(b.childNodes));
    });
  }

  return outDoc;
}
