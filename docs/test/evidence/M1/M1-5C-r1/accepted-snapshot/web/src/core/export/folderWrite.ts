import { encodeUtf8NoBom, normalizeLf } from './exportMarkdown';
import { toSafeImageZipPath, withExportExtension } from './fileName';
import { isUsableImageBytes } from './liveness';

export interface WritableFileStreamLike {
  write(data: Uint8Array): Promise<void>;
  close(): Promise<void>;
}

export interface FileSystemFileHandleLike {
  createWritable(): Promise<WritableFileStreamLike>;
}

export interface DirectoryHandleLike {
  getFileHandle(name: string, options?: { create?: boolean }): Promise<FileSystemFileHandleLike>;
  getDirectoryHandle(name: string, options?: { create?: boolean }): Promise<DirectoryHandleLike>;
}

export interface FolderWriteBundle {
  markdown: string;
  markdownFileName?: string;
  title?: string;
  imageFiles?: Record<string, Uint8Array>;
}

export interface FolderWriteResult {
  writtenCount: number;
  writtenPaths: string[];
  cancelled: boolean;
  totalBytes: number;
}

interface DirectoryPickerWindow extends Window {
  showDirectoryPicker?: (options?: { mode?: 'read' | 'readwrite' }) => Promise<DirectoryHandleLike>;
}

export function supportsDirectoryPicker(): boolean {
  if (typeof window === 'undefined') return false;
  return typeof (window as DirectoryPickerWindow).showDirectoryPicker === 'function';
}

export async function pickDirectoryHandle(mode: 'read' | 'readwrite' = 'readwrite'): Promise<DirectoryHandleLike | null> {
  if (!supportsDirectoryPicker()) return null;
  try {
    return await (window as DirectoryPickerWindow).showDirectoryPicker!({ mode });
  } catch {
    // 用户取消目录授权（AbortError）返回 null，由调用方按未执行处理
    return null;
  }
}

function isMissingFileError(err: unknown): boolean {
  if (!err || typeof err !== 'object') return true;
  const name = (err as { name?: unknown }).name;
  const message = String((err as { message?: unknown }).message || '');
  return name === 'NotFoundError' || /not\s*found|不存在/i.test(message);
}

async function writeFileToHandle(dir: DirectoryHandleLike, name: string, bytes: Uint8Array): Promise<void> {
  const fileHandle = await dir.getFileHandle(name, { create: true });
  const writable = await fileHandle.createWritable();
  try {
    await writable.write(bytes);
  } finally {
    await writable.close();
  }
}

/**
 * 目录直写：目标 <标题>.md 已存在时先 await confirmOverwrite()，为 false 时不写任何文件。
 */
export async function writeToDirectory(
  handle: DirectoryHandleLike,
  bundle: FolderWriteBundle,
  confirmOverwrite: () => boolean | Promise<boolean>,
): Promise<FolderWriteResult> {
  const mdName = bundle.markdownFileName
    ? withExportExtension(bundle.markdownFileName, '.md')
    : withExportExtension(bundle.title || 'web2md-export', '.md');

  let mdExists = false;
  try {
    await handle.getFileHandle(mdName, { create: false });
    mdExists = true;
  } catch (err) {
    if (!isMissingFileError(err)) throw err;
  }

  if (mdExists) {
    const allow = await confirmOverwrite();
    if (!allow) {
      return { writtenCount: 0, writtenPaths: [], cancelled: true, totalBytes: 0 };
    }
  }

  const imageEntries = Object.entries(bundle.imageFiles || {});
  const safeImages: Array<[string, string, Uint8Array]> = [];
  for (const [key, bytes] of imageEntries) {
    const zipPath = toSafeImageZipPath(key);
    if (!zipPath || !isUsableImageBytes(bytes)) {
      throw new Error(`目录直写图片校验失败：${key}`);
    }
    safeImages.push([zipPath, zipPath.slice('images/'.length), bytes]);
  }

  const writtenPaths: string[] = [];
  let totalBytes = 0;

  try {
    const mdBytes = encodeUtf8NoBom(normalizeLf(bundle.markdown));
    await writeFileToHandle(handle, mdName, mdBytes);
    writtenPaths.push(mdName);
    totalBytes += mdBytes.byteLength;

    if (safeImages.length > 0) {
      const imgDir = await handle.getDirectoryHandle('images', { create: true });
      for (const [zipPath, fileName, bytes] of safeImages) {
        await writeFileToHandle(imgDir, fileName, bytes);
        writtenPaths.push(zipPath);
        totalBytes += bytes.byteLength;
      }
    }
  } catch (err) {
    const reason = err instanceof Error ? err.message : String(err);
    const failedTarget = writtenPaths.length === 0 ? mdName : `第 ${writtenPaths.length + 1} 个文件`;
    throw new Error(`已完成 ${writtenPaths.length} 个文件，在文件 ${failedTarget} 处失败（${reason}）`, { cause: err });
  }

  return {
    writtenCount: writtenPaths.length,
    writtenPaths,
    cancelled: false,
    totalBytes,
  };
}
