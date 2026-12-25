import MarkdownIt from 'markdown-it';
import type { MarkdownIt as MarkdownItInstance } from 'markdown-it';
import DOMPurifyDefault from 'dompurify';
import type { DOMPurify, UponSanitizeElementHookEvent } from 'dompurify';
import { stripFrontmatter } from '../metadata/frontmatter';
import type { StructureCounts } from '../../types/models';
import { taskListCheckboxRule } from './taskListRule';

export interface RenderMarkdownOptions {
  resolveImagePreview?: (target: string) => string;
}

export interface RenderedMarkdown extends StructureCounts {
  html: string;
  headings: number;
  tables: number;
  codeBlocks: number;
  images: number;
  textChars: number;
  structureCounts: StructureCounts;
  frontmatterData: Record<string, unknown> | null;
}

const SANITIZE_CONFIG = {
  USE_PROFILES: { html: true },
  FORBID_TAGS: ['style', 'form', 'button', 'textarea', 'select', 'object', 'embed', 'script', 'iframe'],
  FORBID_ATTR: ['srcdoc'],
  ADD_DATA_URI_TAGS: ['img'],
};

const SAFE_BITMAP_DATA_RE = /^data:image\/(?:png|jpe?g|gif|webp|bmp|avif|x-icon);base64,/i;
const RESOURCE_PATH_PREFIX = '/api/v1/resources/';

function compactControlChars(raw: string): string {
  let out = '';
  for (let i = 0; i < raw.length; i++) {
    const code = raw.charCodeAt(i);
    if (code > 32 && code !== 127) out += raw[i];
  }
  return out.toLowerCase();
}

function isSafeLinkHref(raw: string): boolean {
  const compact = compactControlChars(raw.trim());
  return (
    !compact.startsWith('javascript:') &&
    !compact.startsWith('vbscript:') &&
    !compact.startsWith('data:text/html')
  );
}

function isAllowedImageSrc(raw: string | null): boolean {
  if (raw === null) return false;
  const trimmed = raw.trim();
  if (/^https?:\/\//i.test(trimmed)) return true;
  if (SAFE_BITMAP_DATA_RE.test(trimmed)) return true;
  if (trimmed.startsWith(RESOURCE_PATH_PREFIX)) return true;
  try {
    const u = new URL(trimmed, typeof window !== 'undefined' ? window.location.href : 'http://127.0.0.1:5180/');
    if ((u.protocol === 'http:' || u.protocol === 'https:') && u.pathname.startsWith(RESOURCE_PATH_PREFIX)) return true;
  } catch {
    return false;
  }
  return false;
}

let purifierSingleton: DOMPurify | null = null;

function getPurifier(): DOMPurify {
  if (purifierSingleton) return purifierSingleton;
  // 绑定当前全局 window（浏览器真实 window 或 Vitest jsdom window）；绑定一次实例并只注册一次 hook，绝不累积。
  const instance: DOMPurify =
    typeof window !== 'undefined' && window.document
      ? DOMPurifyDefault(window)
      : (DOMPurifyDefault as unknown as { (r?: unknown): DOMPurify })(undefined);
  if (!instance.isSupported || typeof instance.sanitize !== 'function') {
    throw new Error('当前环境不支持 DOMPurify HTML 消毒');
  }

  instance.addHook('uponSanitizeElement', (node: Node, data: UponSanitizeElementHookEvent) => {
    if (data.tagName !== 'input' || node.nodeType !== 1) return;
    const el = node as Element;
    el.setAttribute('type', 'checkbox');
    el.setAttribute('disabled', '');
    el.removeAttribute('form');
  });

  instance.addHook('afterSanitizeAttributes', (node: Node) => {
    if (node.nodeType !== 1) return;
    const el = node as Element;
    const name = el.nodeName.toUpperCase();
    if (name === 'A') {
      const href = el.getAttribute('href');
      if (href !== null && !isSafeLinkHref(href)) el.removeAttribute('href');
      el.setAttribute('rel', 'noopener noreferrer nofollow');
    } else if (name === 'IMG') {
      const src = el.getAttribute('src');
      if (!isAllowedImageSrc(src)) el.removeAttribute('src');
    }
  });

  purifierSingleton = instance;
  return instance;
}

const md: MarkdownItInstance = new MarkdownIt({ html: true, linkify: true, breaks: false });
taskListCheckboxRule(md);

/**
 * 消毒前预清洗（作用于渲染副本 DOM，不改原 Markdown 字符串）：
 * 1) 移除所有非 checkbox 的 <input>；
 * 2) 把 images/... 相对图片目标经 opts.resolveImagePreview 映射为受控 previewUrl（覆盖 Markdown 图片与原生 <img>）。
 */
function preCleanRenderedHtml(dirtyHtml: string, resolveImagePreview?: (target: string) => string): string {
  const doc = new DOMParser().parseFromString(`<!DOCTYPE html><body>${dirtyHtml}</body>`, 'text/html');
  doc.querySelectorAll('input').forEach((input) => {
    const type = (input.getAttribute('type') || 'text').trim().toLowerCase();
    if (type !== 'checkbox') input.remove();
  });
  if (typeof resolveImagePreview === 'function') {
    doc.querySelectorAll('img[src]').forEach((img) => {
      const src = img.getAttribute('src') || '';
      if (src.startsWith('images/')) {
        const mapped = resolveImagePreview(src);
        if (typeof mapped === 'string' && mapped) img.setAttribute('src', mapped);
      }
    });
  }
  return doc.body.innerHTML;
}

function countNonWhitespaceChars(doc: Document): number {
  const root = doc.body || doc.documentElement;
  if (!root) return 0;
  const walker = doc.createTreeWalker(root, 4 /* SHOW_TEXT */);
  let count = 0;
  while (walker.nextNode()) {
    count += (walker.currentNode.textContent || '').replace(/\s+/g, '').length;
  }
  return count;
}

/**
 * 统一安全渲染：先 stripFrontmatter → markdown-it({html:true, linkify:true}) → 预删非 checkbox input
 * → DOMPurify（隔离实例固定 hook）→ 在不含 Frontmatter 的消毒后 HTML 上统计 5 键 StructureCounts。
 * 不修改传入的 markdown 原字符串，图片预览映射只作用于本次解析 token 树。
 */
export function renderMarkdownToSafeHtml(markdown: string, opts: RenderMarkdownOptions = {}): RenderedMarkdown {
  const { body, data } = stripFrontmatter(markdown);
  const rendered = md.render(body);
  const preCleaned = preCleanRenderedHtml(rendered, opts.resolveImagePreview);
  const safeHtml = String(getPurifier().sanitize(preCleaned, SANITIZE_CONFIG));

  const statDoc = new DOMParser().parseFromString(`<!DOCTYPE html><body>${safeHtml}</body>`, 'text/html');
  const images = statDoc.querySelectorAll('img').length;
  const tables = statDoc.querySelectorAll('table').length;
  const codeBlocks = statDoc.querySelectorAll('pre').length;
  const headings = statDoc.querySelectorAll('h1, h2, h3, h4, h5, h6').length;
  const textChars = countNonWhitespaceChars(statDoc);
  const structureCounts: StructureCounts = { images, tables, codeBlocks, headings, textChars };

  return {
    html: safeHtml,
    headings,
    tables,
    codeBlocks,
    images,
    textChars,
    structureCounts,
    frontmatterData: data,
  };
}
