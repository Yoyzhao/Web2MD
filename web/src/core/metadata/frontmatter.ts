import { parse as parseYaml, stringify as stringifyYaml } from 'yaml';
import type { MetadataStyle, SourceMeta } from '../../types/models';

function escapeLinkLabel(text: string): string {
  return text.replace(/\\/g, '\\\\').replace(/\[/g, '\\[').replace(/\]/g, '\\]');
}

function isValidHttpUrl(raw: string | null): boolean {
  if (!raw) return false;
  try {
    const u = new URL(raw);
    return (u.protocol === 'http:' || u.protocol === 'https:') && !u.username && !u.password;
  } catch {
    return false;
  }
}

/**
 * 构造文首出处块：frontmatter 用 yaml 库双引号安全序列化非空字段；quote 生成引用块（无 URL 不产空链接）；none 返回空串。
 */
export function buildMetadataBlock(meta: SourceMeta, style: MetadataStyle): string {
  if (style === 'none') return '';

  if (style === 'frontmatter') {
    const doc: Record<string, string> = {};
    if (meta.title && meta.title.trim()) doc.title = meta.title;
    if (meta.source && isValidHttpUrl(meta.source)) doc.source = meta.source;
    if (meta.author && meta.author.trim()) doc.author = meta.author;
    if (meta.published && meta.published.trim()) doc.published = meta.published;
    if (meta.created && meta.created.trim()) doc.created = meta.created;
    const yamlBody = stringifyYaml(doc, { defaultKeyType: 'PLAIN', defaultStringType: 'QUOTE_DOUBLE' });
    return `---\n${yamlBody}---\n\n`;
  }

  // quote 样式
  const title = meta.title || 'web2md';
  if (isValidHttpUrl(meta.source)) {
    return `> 原文：[${escapeLinkLabel(title)}](${meta.source}) ｜ 抓取日期：${meta.created}\n\n`;
  }
  return `> 标题：${meta.title} ｜ 抓取日期：${meta.created}\n\n`;
}

/**
 * 严格按 tech-arch 5.4 剥离 YAML Frontmatter：仅当以 --- 开头、存在独立闭合行（--- 或 ...）
 * 且 yaml.parse 结果为普通非 null 非数组对象时认定合法并剥离，否则原样保留全文并返回 data: null。
 */
export function stripFrontmatter(markdown: string): { body: string; data: Record<string, unknown> | null } {
  const text = (markdown || '').replace(/\r\n/g, '\n');
  if (!text.startsWith('---\n')) {
    return { body: text, data: null };
  }

  const lines = text.split('\n');
  let closeIdx = -1;
  for (let i = 1; i < lines.length; i++) {
    if (lines[i] === '---' || lines[i] === '...') {
      closeIdx = i;
      break;
    }
  }
  if (closeIdx < 0) return { body: text, data: null };

  const yamlCandidate = lines.slice(1, closeIdx).join('\n');
  let parsed: unknown;
  try {
    parsed = parseYaml(yamlCandidate);
  } catch {
    return { body: text, data: null };
  }

  if (parsed === null || typeof parsed !== 'object' || Array.isArray(parsed)) {
    return { body: text, data: null };
  }

  const body = lines.slice(closeIdx + 1).join('\n').replace(/^\n+/, '');
  return { body, data: parsed as Record<string, unknown> };
}

/**
 * 只精准替换文首 [0, oldLength) 区间（oldLength 夹紧在 0..length），后缀逐字节保持不变。
 */
export function replaceMetadataBlock(
  currentMarkdown: string,
  oldLength: number,
  newBlock: string,
): { markdown: string; metadataLength: number } {
  const total = currentMarkdown.length;
  const safeOldLength = Number.isFinite(oldLength) ? Math.max(0, Math.min(total, Math.trunc(oldLength))) : 0;
  return {
    markdown: newBlock + currentMarkdown.slice(safeOldLength),
    metadataLength: newBlock.length,
  };
}
