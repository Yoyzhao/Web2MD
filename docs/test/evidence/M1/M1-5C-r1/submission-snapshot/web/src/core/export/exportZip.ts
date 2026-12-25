import { zipSync } from 'fflate';
import { collectMarkdownImages } from '../images/markdownTokens';
import { encodeUtf8NoBom } from './exportMarkdown';
import { isUsableImageBytes } from './liveness';
import { toSafeImageZipPath, withExportExtension } from './fileName';

export function buildZipArchive(
  markdownFileName: string,
  exportMarkdown: string,
  exportImageMap: Record<string, Uint8Array>,
): Uint8Array {
  const mdName = withExportExtension(markdownFileName, '.md');
  const entries: Record<string, Uint8Array> = {};
  entries[mdName] = encodeUtf8NoBom(exportMarkdown);

  const refsLocal = new Set<string>();
  for (const ref of collectMarkdownImages(exportMarkdown)) {
    if (!ref.target.startsWith('images/')) continue;
    const zipPath = toSafeImageZipPath(ref.target);
    if (!zipPath) throw new Error(`ZIP 导出包含非法图片引用路径：${ref.target}`);
    refsLocal.add(zipPath);
  }

  for (const [key, bytes] of Object.entries(exportImageMap)) {
    const zipPath = toSafeImageZipPath(key);
    if (!zipPath || zipPath !== key) throw new Error(`ZIP 图片键非法或路径越界：${key}`);
    if (!isUsableImageBytes(bytes)) throw new Error(`ZIP 图片文件为空或未通过魔数抽检：${zipPath}`);
    if (!refsLocal.has(zipPath)) throw new Error(`ZIP 包含未在 Markdown 引用的冗余图片：${zipPath}`);
    entries[zipPath] = bytes;
  }

  for (const ref of refsLocal) {
    if (!Object.prototype.hasOwnProperty.call(entries, ref)) {
      throw new Error(`Markdown 引用的本地图片在 ZIP 中不存在：${ref}`);
    }
  }

  return zipSync(entries, { level: 0 });
}
