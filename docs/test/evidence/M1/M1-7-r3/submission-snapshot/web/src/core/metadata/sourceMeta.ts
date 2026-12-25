import { SourceMetaSchema } from '../../types/models';
import type { SourceMeta } from '../../types/models';

export interface ExtractMetaInput {
  title?: string | null;
  readabilityTitle?: string | null;
  docTitle?: string | null;
  sourceTitle?: string | null;
  sourceUrl?: string | null;
  inputUrl?: string | null;
  canonical?: string | null;
  baseUrl?: string | null;
  author?: string | null;
  readabilityByline?: string | null;
  byline?: string | null;
  published?: string | null;
  firstH1Text?: string | null;
  fileName?: string | null;
  html?: string | null;
  createdDate?: string;
}

function cleanText(raw: string | null | undefined): string | null {
  if (!raw) return null;
  const t = raw.replace(/\s+/g, ' ').trim();
  return t || null;
}

/** 对第三方 byline 猜测结果做最小非作者文本守卫（表单标签串/验证码提示/超长串不当作者名）。 */
function cleanBylineAuthor(raw: string | null | undefined): string | null {
  const t = cleanText(raw);
  if (!t) return null;
  if (t.length > 80 || /必填|验证码|captcha|confirmation\s*code/i.test(t)) return null;
  return t;
}

export function isValidHttpUrl(raw: string | null | undefined): raw is string {
  if (!raw) return false;
  try {
    const u = new URL(raw.trim());
    return (u.protocol === 'http:' || u.protocol === 'https:') && !u.username && !u.password;
  } catch {
    return false;
  }
}

export function getLocalDateString(d: Date = new Date()): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function stripFileExtension(fileName: string | null | undefined): string | null {
  if (!fileName) return null;
  const base = fileName.split(/[\\/]/).pop() || '';
  const withoutExt = base.replace(/\.[^./\\]+$/, '').trim();
  return withoutExt || null;
}

/**
 * 真实元数据提取（绝不编造 author/published/source）：
 * - title 回退链：article.title/readabilityTitle → docTitle/<title>/sourceTitle → 首个 h1 → fileName 去扩展名 → 'web2md'
 * - source 仅取合法无 userinfo 的 http(s) URL，否则 null
 * - author 仅取 meta[name=author] / Readability byline / 显式传入真实声明，否则 null
 * - published 仅取 article:published_time 或明确 time[datetime]（及显式传入值），否则 null，绝不拿 created 冒充
 * - created 为本地时区 YYYY-MM-DD
 */
export function extractSourceMeta(input: ExtractMetaInput): SourceMeta {
  let htmlAuthor: string | null = null;
  let htmlPublished: string | null = null;
  let htmlTitle: string | null = null;
  let htmlH1: string | null = null;

  if (input.html && typeof DOMParser !== 'undefined') {
    try {
      const doc = new DOMParser().parseFromString(input.html, 'text/html');
      htmlAuthor = cleanText(doc.querySelector('meta[name="author" i]')?.getAttribute('content') || null);
      const pubMeta = cleanText(doc.querySelector('meta[property="article:published_time" i]')?.getAttribute('content') || null);
      const timeAttr = cleanText(doc.querySelector('time[datetime]')?.getAttribute('datetime') || null);
      htmlPublished = pubMeta || timeAttr;
      htmlTitle = cleanText(doc.querySelector('title')?.textContent || null);
      htmlH1 = cleanText(doc.querySelector('h1')?.textContent || null);
    } catch {
      // HTML 解析失败时继续使用入参中的显式字段，不阻断。
    }
  }

  const title =
    cleanText(input.title) ||
    cleanText(input.readabilityTitle) ||
    cleanText(input.docTitle) ||
    htmlTitle ||
    cleanText(input.sourceTitle) ||
    cleanText(input.firstH1Text) ||
    htmlH1 ||
    stripFileExtension(input.fileName) ||
    'web2md';

  const sourceCandidate = [input.sourceUrl, input.inputUrl, input.canonical, input.baseUrl].find((u) => isValidHttpUrl(u)) || null;

  const author =
    cleanText(input.author) ||
    htmlAuthor ||
    cleanBylineAuthor(input.readabilityByline) ||
    cleanBylineAuthor(input.byline) ||
    null;

  const published = cleanText(input.published) || htmlPublished || null;

  const created =
    input.createdDate && /^\d{4}-\d{2}-\d{2}$/.test(input.createdDate) ? input.createdDate : getLocalDateString();

  const meta: SourceMeta = { title, source: sourceCandidate, author, published, created };
  return SourceMetaSchema.parse(meta);
}
