const ILLEGAL_FILENAME_CHARS = '\\/:*?"<>|';
const MAX_BASE_NAME_CODEPOINTS = 80;
const FALLBACK_BASE_NAME = 'web2md-export';

export type ExportExtension = '.md' | '.zip' | '.html';

/**
 * 清洗 Windows 非法字符与控制字符、去首尾空格与点、按 Unicode code point 截断至 ≤80 字符；空回退 web2md-export。
 */
export function sanitizeFileBaseName(raw: string): string {
  const replaced = Array.from(String(raw ?? ''))
    .map((ch) => {
      const code = ch.codePointAt(0) || 0;
      return code <= 0x1f || code === 0x7f || ILLEGAL_FILENAME_CHARS.includes(ch) ? '-' : ch;
    })
    .join('');
  const collapsed = replaced.replace(/[ \t]+/g, ' ');
  const trimmedEdges = collapsed.replace(/^[\s.]+|[\s.]+$/g, '');
  const sliced = Array.from(trimmedEdges).slice(0, MAX_BASE_NAME_CODEPOINTS).join('');
  const finalName = sliced.replace(/[\s.-]+$/g, '').trim();
  return finalName || FALLBACK_BASE_NAME;
}

/**
 * 从文件名（可能已带扩展名）提取安全基名，避免重复叠加 .md.md 等后缀。
 */
export function toSafeBaseName(input: string): string {
  const withoutKnownExt = String(input ?? '').trim().replace(/\.(md|markdown|zip|html|htm)$/i, '');
  return sanitizeFileBaseName(withoutKnownExt);
}

export function withExportExtension(rawBaseOrName: string, ext: ExportExtension): string {
  return `${toSafeBaseName(rawBaseOrName)}${ext}`;
}

/**
 * 校验 ZIP/目录内相对路径仅指向 images/<安全文件名> 单层，防 Zip Slip 与绝对路径。
 */
export function toSafeImageZipPath(localPath: string): string | null {
  const normalized = String(localPath || '').trim().replace(/\\/g, '/');
  if (!normalized.startsWith('images/')) return null;
  const rest = normalized.slice('images/'.length);
  if (!rest || rest.includes('/') || rest === '.' || rest === '..' || rest.startsWith('.')) return null;
  if (!/^[A-Za-z0-9._-]+$/.test(rest)) return null;
  return `images/${rest}`;
}
