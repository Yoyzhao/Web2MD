import type { EmbeddedResource } from '../../types/api';
import { W2M_PREVIEW_CSS } from './previewStyles';
import { revealInlineJsPlaceholderHidden } from '../pipeline/step2Sanitize';

const PREVIEW_CSP_CONTENT = "script-src 'none'; object-src 'none'";
const FORBIDDEN_SCRIPT_TOKEN = 'allow-' + 'scripts';

export type PreviewSandboxValue = '' | 'allow-same-origin';

export interface PreviewSandboxInput {
  pointSelectActive: boolean;
  onlyInScope: boolean;
  markRemoved: boolean;
  leftView?: 'preview' | 'source';
  docId?: string;
  srcHash?: string;
  modeEpoch?: number;
}

export interface PreviewSandboxDecision {
  sandbox: PreviewSandboxValue;
  iframeKey: string;
  readableByParent: boolean;
}

/**
 * 与 design-spec 8.4 完全一致的单值计算：点选开启或非点选且展示完整原网页并开启去噪标记 → 'allow-same-origin'，否则 ''。
 */
export function resolvePreviewSandboxValue(opts: PreviewSandboxInput): PreviewSandboxValue {
  const needReadableDom = opts.pointSelectActive || (!opts.onlyInScope && opts.markRemoved);
  const value: PreviewSandboxValue = needReadableDom ? 'allow-same-origin' : '';
  if (value !== '' && value !== 'allow-same-origin') throw new Error('invalid preview sandbox value');
  return value;
}

/**
 * 左栏沙箱参数与 React 销毁重建 key：sandbox 切换时前缀不同触发 iframe 重建，绝不原地改权限。
 */
export function resolvePreviewSandbox(opts: PreviewSandboxInput): PreviewSandboxDecision {
  const sandbox = resolvePreviewSandboxValue(opts);
  if (sandbox === FORBIDDEN_SCRIPT_TOKEN || sandbox.includes(FORBIDDEN_SCRIPT_TOKEN)) {
    throw new Error('forbidden sandbox token');
  }
  const docId = opts.docId || 'doc';
  const srcHash = opts.srcHash || '0';
  const modeEpoch = typeof opts.modeEpoch === 'number' ? opts.modeEpoch : 0;
  const iframeKey =
    sandbox === ''
      ? `sandbox-isolated-${docId}-${srcHash}`
      : `sandbox-dom-${docId}-${modeEpoch}-${srcHash}`;
  return {
    sandbox,
    iframeKey,
    readableByParent: sandbox === 'allow-same-origin',
  };
}

export interface PreviewSrcdocOptions {
  baseUrl?: string;
  extraCss?: string;
  resources?: EmbeddedResource[];
  keepUids?: boolean;
}

function isValidBaseUrl(raw: string | undefined): string | null {
  if (!raw || !raw.trim()) return null;
  try {
    const u = new URL(raw.trim());
    if (u.protocol !== 'http:' && u.protocol !== 'https:') return null;
    if (u.username || u.password) return null;
    return u.href;
  } catch {
    return null;
  }
}

function stripScriptsAndAttrs(doc: Document): void {
  doc.querySelectorAll('script').forEach((el) => el.remove());
  doc.querySelectorAll('*').forEach((el) => {
    for (const attr of Array.from(el.attributes)) {
      const n = attr.name.toLowerCase();
      if (n.startsWith('on') || n === 'srcdoc' || n === 'action' || n === 'formaction' || n === 'method') {
        el.removeAttribute(attr.name);
      }
    }
  });
}

function createCspMeta(doc: Document): HTMLMetaElement {
  const meta = doc.createElement('meta');
  meta.setAttribute('http-equiv', 'Content-Security-Policy');
  meta.setAttribute('content', PREVIEW_CSP_CONTENT);
  return meta;
}

function ensureHead(doc: Document): HTMLHeadElement {
  if (doc.head) return doc.head;
  const head = doc.createElement('head');
  if (doc.documentElement) doc.documentElement.insertBefore(head, doc.documentElement.firstChild);
  else doc.appendChild(doc.createElement('html')).appendChild(head);
  return head;
}

function decodeSafe(raw: string): string {
  try {
    return decodeURIComponent(raw);
  } catch {
    return raw;
  }
}

function refVariants(raw: string): string[] {
  const trimmed = raw.trim();
  const decoded = decodeSafe(trimmed);
  const out = new Set<string>();
  for (const v of [trimmed, decoded, trimmed.replace(/\\/g, '/'), decoded.replace(/\\/g, '/')]) {
    if (!v) continue;
    out.add(v);
    const noDot = v.replace(/^\.\//, '');
    if (noDot) out.add(noDot);
  }
  return Array.from(out);
}

function buildResourceMap(resources: EmbeddedResource[] | undefined, baseUrl: string): Map<string, string> {
  const map = new Map<string, string>();
  if (!resources || resources.length === 0) return map;
  const origin = typeof window !== 'undefined' && window.location?.origin ? window.location.origin : 'http://127.0.0.1:5180';
  for (const item of resources) {
    if (!item || !item.previewUrl) continue;
    let absPreview: string;
    try {
      absPreview = new URL(item.previewUrl, origin).href;
    } catch {
      continue;
    }
    const allRefs = [...(item.refs || [])];
    if (item.resolvedUrl) allRefs.push(item.resolvedUrl);
    for (const r of allRefs) {
      for (const v of refVariants(r)) {
        if (!map.has(v)) map.set(v, absPreview);
      }
      // 若基准地址存在，同时索引相对引用解析后的绝对 URL（包内路径 HTML 常写绝对或相对混用）
      if (baseUrl) {
        try {
          const absRef = new URL(r, baseUrl).href;
          if (!map.has(absRef)) map.set(absRef, absPreview);
        } catch {
          // 忽略无法解析的引用
        }
      }
    }
  }
  return map;
}

function replaceMatchedRefsInSrcset(value: string, map: Map<string, string>): string {
  return value
    .split(',')
    .map((part) => {
      const t = part.trim();
      if (!t) return part;
      const spaceIdx = t.search(/\s/);
      const urlPart = spaceIdx < 0 ? t : t.slice(0, spaceIdx);
      const desc = spaceIdx < 0 ? '' : t.slice(spaceIdx);
      const hit = map.get(urlPart) || map.get(decodeSafe(urlPart));
      return hit ? `${hit}${desc}` : part;
    })
    .join(',');
}

function applyEmbeddedResources(doc: Document, resources: EmbeddedResource[] | undefined, baseUrl: string): void {
  const map = buildResourceMap(resources, baseUrl);
  if (map.size === 0) return;

  const lookupHit = (raw: string): string | undefined => {
    for (const v of refVariants(raw)) {
      const hit = map.get(v);
      if (hit) return hit;
    }
    return undefined;
  };

  const pairs: Array<[string, string]> = [
    ['img', 'src'],
    ['img', 'data-src'],
    ['source', 'src'],
    ['link', 'href'],
    ['video', 'poster'],
  ];
  for (const [tag, attr] of pairs) {
    doc.querySelectorAll(`${tag}[${attr}]`).forEach((el) => {
      const raw = el.getAttribute(attr) || '';
      const hit = lookupHit(raw);
      if (hit) {
        el.setAttribute(attr, hit);
        if (tag === 'img' && attr === 'data-src') el.setAttribute('src', hit);
      }
    });
  }

  doc.querySelectorAll('img[srcset], source[srcset]').forEach((el) => {
    const raw = el.getAttribute('srcset') || '';
    const next = replaceMatchedRefsInSrcset(raw, map);
    if (next !== raw) el.setAttribute('srcset', next);
  });
}

/**
 * 左栏预览 srcdoc：严格按 design-spec 8.5 固定 9 步顺序用 DOM API 构造（CSP 第 1 位、合法 base 第 2 位、
 * 资源替换为绝对 previewUrl、全部 <a> 去 href/target/ping/download 存 data-preview-href/title、末尾内联提示样式）。
 */
export function buildPreviewSrcdoc(sourceHtml: string, opts: PreviewSrcdocOptions = {}): string {
  // 1. DOM 解析
  const doc = new DOMParser().parseFromString(sourceHtml || '', 'text/html');

  // 2. 剔除脚本、meta[http-equiv]（含攻击者 CSP 与 refresh）与 on*/srcdoc/action/formaction/method 属性
  doc.querySelectorAll('meta[http-equiv]').forEach((el) => el.remove());
  stripScriptsAndAttrs(doc);
  // 预览副本同步揭示内联 JS 占位隐藏正文（预览 iframe 禁脚本，无法等待目标页 JS 自行揭示 visibility:hidden）
  revealInlineJsPlaceholderHidden(doc);

  // 3. head 第 1 位插入基线 CSP meta
  const head = ensureHead(doc);
  const cspMeta = createCspMeta(doc);
  head.insertBefore(cspMeta, head.firstChild);

  // 4. 第 2 位插入合法 http(s) base（先清原 base，无合法 baseUrl 则一个 base 也不留）
  for (const oldBase of Array.from(doc.querySelectorAll('base'))) oldBase.remove();
  const validBase = isValidBaseUrl(opts.baseUrl);
  if (validBase) {
    const baseEl = doc.createElement('base');
    baseEl.setAttribute('href', validBase);
    head.insertBefore(baseEl, cspMeta.nextSibling);
  }

  // 5. 包内资源替换为绝对同源 previewUrl（仅改预览副本，不受外部 base 影响）
  applyEmbeddedResources(doc, opts.resources, validBase || '');

  // 6. 结构层去除 <a> 可导航属性（保留 data-preview-href 与 title）
  doc.querySelectorAll('a').forEach((a) => {
    const rawHref = a.getAttribute('href');
    if (rawHref !== null) {
      a.setAttribute('data-preview-href', rawHref);
      a.setAttribute('title', rawHref);
    }
    a.removeAttribute('href');
    a.removeAttribute('target');
    a.removeAttribute('ping');
    a.removeAttribute('download');
  });

  // 7. 末尾追加内联预览提示样式
  const styleEl = doc.createElement('style');
  styleEl.setAttribute('data-w2m-preview-style', '1');
  const extra = opts.extraCss ? `\n${opts.extraCss}` : '';
  styleEl.textContent =
    'a[data-preview-href]{color:inherit;text-decoration:underline dotted;cursor:help;} img{max-width:100%;}' + extra;
  head.appendChild(styleEl);

  // 8. 保留 data-w2m-uid（除非 keepUids === false）并做禁脚本/事件属性兜底自检
  if (opts.keepUids === false) {
    doc.querySelectorAll('[data-w2m-uid]').forEach((el) => el.removeAttribute('data-w2m-uid'));
  }
  // 只复查脚本与事件/表单跳转属性，绝不删除第 3 步已插入的 CSP meta
  stripScriptsAndAttrs(doc);

  // 9. 序列化返回完整文档字符串
  return '<!DOCTYPE html>' + doc.documentElement.outerHTML;
}

function formatMetaValue(value: unknown): string {
  if (value === null || value === undefined) return '';
  if (typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean') return String(value);
  try {
    return JSON.stringify(value);
  } catch {
    return String(value);
  }
}

/**
 * 右栏渲染预览 srcdoc：CSP meta 第 1 位 + 内联 W2M_PREVIEW_CSS；frontmatterData 非空时顶部生成默认收起
 * “文档属性”折叠条（<details><summary> + <dl><dt><dd> 全 textContent，绝不含 h1–h6）；正文放消毒后的 HTML。
 */
export function buildRightPreviewSrcdoc(
  renderedHtml: string,
  frontmatterData?: Record<string, unknown> | null,
): string {
  const doc = new DOMParser().parseFromString(
    '<!DOCTYPE html><html lang="zh-CN"><head></head><body></body></html>',
    'text/html',
  );
  const head = doc.head;
  const cspMeta = createCspMeta(doc);
  head.insertBefore(cspMeta, head.firstChild);

  const charsetMeta = doc.createElement('meta');
  charsetMeta.setAttribute('charset', 'utf-8');
  head.appendChild(charsetMeta);
  const viewportMeta = doc.createElement('meta');
  viewportMeta.setAttribute('name', 'viewport');
  viewportMeta.setAttribute('content', 'width=device-width, initial-scale=1');
  head.appendChild(viewportMeta);

  const titleEl = doc.createElement('title');
  const fmTitle = frontmatterData && typeof frontmatterData.title === 'string' ? frontmatterData.title : '';
  titleEl.textContent = fmTitle || 'Markdown 预览';
  head.appendChild(titleEl);

  const styleEl = doc.createElement('style');
  styleEl.textContent = W2M_PREVIEW_CSS;
  head.appendChild(styleEl);

  if (frontmatterData && Object.keys(frontmatterData).length > 0) {
    const details = doc.createElement('details');
    details.className = 'w2m-meta-details';
    // 不设置 open 属性 → 默认收起

    const summary = doc.createElement('summary');
    const summaryBits: string[] = [];
    if (typeof frontmatterData.title === 'string' && frontmatterData.title) summaryBits.push(frontmatterData.title);
    if (typeof frontmatterData.source === 'string' && frontmatterData.source) summaryBits.push(frontmatterData.source);
    if (typeof frontmatterData.author === 'string' && frontmatterData.author) summaryBits.push(frontmatterData.author);
    summary.textContent = summaryBits.length > 0 ? `文档属性：${summaryBits.slice(0, 2).join(' · ')}` : '文档属性';
    details.appendChild(summary);

    const dl = doc.createElement('dl');
    for (const [k, v] of Object.entries(frontmatterData)) {
      if (v === undefined) continue;
      const dt = doc.createElement('dt');
      dt.textContent = k;
      const dd = doc.createElement('dd');
      dd.textContent = formatMetaValue(v);
      dl.appendChild(dt);
      dl.appendChild(dd);
    }
    details.appendChild(dl);
    doc.body.appendChild(details);
  }

  const main = doc.createElement('main');
  main.className = 'w2m-doc';
  const fragmentDoc = new DOMParser().parseFromString(
    `<!DOCTYPE html><body>${renderedHtml || ''}</body>`,
    'text/html',
  );
  stripScriptsAndAttrs(fragmentDoc);
  for (const child of Array.from(fragmentDoc.body.childNodes)) {
    main.appendChild(doc.importNode(child, true));
  }
  doc.body.appendChild(main);

  return '<!DOCTYPE html>' + doc.documentElement.outerHTML;
}
