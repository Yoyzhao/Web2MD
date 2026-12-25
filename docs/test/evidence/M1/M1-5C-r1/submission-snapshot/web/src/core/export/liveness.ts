import type { ImageAsset } from '../../types/models';
import type { ImageBatchResponse, ImageDownloadItem } from '../../types/api';
import { isHttpUrl } from '../../types/api';
import { getDataUri } from '../images/imageDataStore';
import { toImageDownloadItem } from '../images/assetMap';
import { collectMarkdownImages, replaceImageTargets } from '../images/markdownTokens';
import { normalizeLf } from './exportMarkdown';
import { toSafeImageZipPath } from './fileName';

export interface ExportResourceBytes {
  bytes: Uint8Array;
  mimeType: string;
}

/**
 * 导出核心网络 IO 注入接口：本模块不直接绑定 React，测试注入 Mock、工作台组装绑定真实 API。
 */
export interface ExportIo {
  fetchResourceBytes(asset: ImageAsset, signal?: AbortSignal): Promise<ExportResourceBytes>;
  downloadImageItems(
    items: ImageDownloadItem[],
    options?: { baseUrl?: string; allowPrivate?: boolean; signal?: AbortSignal },
  ): Promise<ImageBatchResponse>;
}

export interface ExportLivenessOptions {
  baseUrl?: string;
  allowPrivate?: boolean;
  signal?: AbortSignal;
}

export interface LivenessResult {
  markdown: string;
  exportImageMap: Record<string, Uint8Array>;
  mimeMap: Record<string, string>;
  localRefs: string[];
  localReady: number;
  keptOnline: number;
  removed: number;
  fallbackOnlineCount: number;
  redownloadedCount: number;
  notice: string;
}

interface VerifiedLocalBytes {
  bytes: Uint8Array;
  mimeType: string;
}

type LocalDecision =
  | { kind: 'local'; zipPath: string }
  | { kind: 'online'; url: string }
  | { kind: 'remove' };

function startsWithBytes(bytes: Uint8Array, sig: readonly number[], offset = 0): boolean {
  if (bytes.byteLength < offset + sig.length) return false;
  for (let i = 0; i < sig.length; i++) {
    if (bytes[offset + i] !== sig[i]) return false;
  }
  return true;
}

export function isHtmlLikeHeader(bytes: Uint8Array): boolean {
  const head = new TextDecoder('utf-8', { fatal: false }).decode(bytes.subarray(0, 512));
  const compact = Array.from(head)
    .filter((ch) => {
      const code = ch.charCodeAt(0);
      return !(code <= 0x20 || code === 0x7f || code === 0xfeff);
    })
    .join('')
    .toLowerCase();
  return (
    compact.startsWith('<!doctype') ||
    compact.startsWith('<html') ||
    compact.startsWith('<head') ||
    compact.startsWith('<body') ||
    compact.startsWith('<script') ||
    compact.startsWith('<title') ||
    compact.startsWith('<meta')
  );
}

export function sniffImageMime(bytes: Uint8Array): string | null {
  if (!bytes || bytes.byteLength === 0) return null;
  if (startsWithBytes(bytes, [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) return 'image/png';
  if (startsWithBytes(bytes, [0xff, 0xd8, 0xff])) return 'image/jpeg';
  if (startsWithBytes(bytes, [0x47, 0x49, 0x46, 0x38, 0x37, 0x61]) || startsWithBytes(bytes, [0x47, 0x49, 0x46, 0x38, 0x39, 0x61])) {
    return 'image/gif';
  }
  if (startsWithBytes(bytes, [0x52, 0x49, 0x46, 0x46]) && startsWithBytes(bytes, [0x57, 0x45, 0x42, 0x50], 8)) {
    return 'image/webp';
  }
  if (startsWithBytes(bytes, [0x42, 0x4d])) return 'image/bmp';
  if (startsWithBytes(bytes, [0x66, 0x74, 0x79, 0x70], 4) && startsWithBytes(bytes, [0x61, 0x76, 0x69], 8)) {
    return 'image/avif';
  }
  if (startsWithBytes(bytes, [0x00, 0x00, 0x01, 0x00])) return 'image/x-icon';

  const textHead = new TextDecoder('utf-8', { fatal: false }).decode(bytes.subarray(0, 1024)).toLowerCase();
  if (/<svg[\s>]/.test(textHead) && !/<script[\s>]/.test(textHead)) return 'image/svg+xml';
  return null;
}

/**
 * 存活终检与入包抽检：非空、非 HTML 头，且魔数或安全 image/* MIME 匹配。
 */
export function isUsableImageBytes(bytes: Uint8Array, mimeType?: string): boolean {
  if (!bytes || bytes.byteLength === 0 || isHtmlLikeHeader(bytes)) return false;
  if (sniffImageMime(bytes)) return true;
  const mt = (mimeType || '').split(';')[0].trim().toLowerCase();
  return mt.startsWith('image/');
}

export function resolveImageMime(bytes: Uint8Array, mimeType?: string): string {
  const sniffed = sniffImageMime(bytes);
  if (sniffed) return sniffed;
  const mt = (mimeType || '').split(';')[0].trim().toLowerCase();
  return mt.startsWith('image/') ? mt : 'application/octet-stream';
}

export function buildRedownloadItem(asset: ImageAsset): ImageDownloadItem | null {
  const fromSource = toImageDownloadItem(asset);
  if (fromSource) return fromSource;
  if (isHttpUrl(asset.originalUrl)) {
    return { clientKey: asset.imageId, sourceType: 'url', url: asset.originalUrl };
  }
  if (asset.sourceRef.type === 'url' && isHttpUrl(asset.sourceRef.key)) {
    return { clientKey: asset.imageId, sourceType: 'url', url: asset.sourceRef.key };
  }
  return null;
}

export function onlineFallbackForAsset(asset: ImageAsset): string | null {
  if (isHttpUrl(asset.originalUrl)) return asset.originalUrl;
  if (asset.sourceRef.type === 'url' && isHttpUrl(asset.sourceRef.key)) return asset.sourceRef.key;
  if (asset.sourceRef.type === 'data') {
    const dataUri = getDataUri(asset.sourceRef.key);
    if (dataUri && dataUri.startsWith('data:image/')) return dataUri;
  }
  return null;
}

function findAssetByLocalTarget(target: string, assets: ImageAsset[]): ImageAsset | null {
  const zipPath = toSafeImageZipPath(target);
  for (const asset of assets) {
    if (asset.localPath && asset.localPath === target) return asset;
  }
  if (zipPath) {
    for (const asset of assets) {
      if (asset.localPath && toSafeImageZipPath(asset.localPath) === zipPath) return asset;
    }
  }
  return null;
}

function buildProbeAssetFromResult(base: ImageAsset, item: ImageBatchResponse['items'][number], zipPath: string): ImageAsset {
  return {
    ...base,
    status: 'ready',
    localPath: zipPath,
    mimeType: item.mimeType,
    ext: item.ext,
    byteSize: item.byteSize,
    resourceId: item.resourceId,
    previewUrl: item.previewUrl,
    errorCode: null,
    errorMessage: null,
  };
}

/**
 * 导出副本存活终检（严格对应契约 5.6 第 440–444 行）：
 * 实拉 API-5 字节（不因 status=ready 跳过）→ 失败子集调 API-4 重下一次 → 重下失败仅在导出副本回退 originalUrl 或移除。
 * 返回前硬断言：最终 Markdown 的 images/... 引用集合与 exportImageMap 键集合严格相等，且每个文件非空通过魔数抽检。
 */
export async function runExportLiveness(
  markdown: string,
  assets: ImageAsset[],
  io: ExportIo,
  options: ExportLivenessOptions = {},
): Promise<LivenessResult> {
  const normalized = normalizeLf(markdown);
  const allRefs = collectMarkdownImages(normalized);
  const localTargets = Array.from(new Set(allRefs.map((r) => r.target).filter((t) => t.startsWith('images/'))));

  const decisions = new Map<string, LocalDecision>();
  const verifiedByTarget = new Map<string, VerifiedLocalBytes>();
  const needRedownload: Array<{ target: string; asset: ImageAsset }> = [];

  for (const target of localTargets) {
    const zipPath = toSafeImageZipPath(target);
    const asset = findAssetByLocalTarget(target, assets);
    if (!zipPath || !asset) {
      decisions.set(target, { kind: 'remove' });
      continue;
    }

    // ① 即使内存 status=ready 也必须实拉字节校验；直接使用本次实拉字节消除 TOCTOU。
    let fetched: ExportResourceBytes | null = null;
    try {
      const res = await io.fetchResourceBytes(asset, options.signal);
      if (res && isUsableImageBytes(res.bytes, res.mimeType)) fetched = res;
    } catch {
      fetched = null;
    }
    if (fetched) {
      verifiedByTarget.set(target, { bytes: fetched.bytes, mimeType: resolveImageMime(fetched.bytes, fetched.mimeType) });
      decisions.set(target, { kind: 'local', zipPath });
      continue;
    }

    // ② 拉取失败进入待重下子集（稍后按批次一次调用 API-4）。
    needRedownload.push({ target, asset });
  }

  let redownloadedCount = 0;
  if (needRedownload.length > 0) {
    const itemByTarget = new Map<string, ImageDownloadItem | null>();
    const itemsToSend: ImageDownloadItem[] = [];
    const seenClientKeys = new Set<string>();
    for (const entry of needRedownload) {
      const item = buildRedownloadItem(entry.asset);
      itemByTarget.set(entry.target, item);
      if (item && !seenClientKeys.has(item.clientKey)) {
        seenClientKeys.add(item.clientKey);
        itemsToSend.push(item);
      }
    }

    const resultsByClientKey = new Map<string, ImageBatchResponse['items'][number]>();
    for (let i = 0; i < itemsToSend.length; i += 200) {
      const chunk = itemsToSend.slice(i, i + 200);
      try {
        const resp = await io.downloadImageItems(chunk, {
          baseUrl: options.baseUrl,
          allowPrivate: options.allowPrivate,
          signal: options.signal,
        });
        chunk.forEach((reqItem, idx) => {
          const hit = resp.items.find((it) => it.clientKey === reqItem.clientKey) || resp.items[idx];
          if (hit) resultsByClientKey.set(reqItem.clientKey, hit);
        });
      } catch {
        // 整批重下失败按逐项失败处理，走在线回退或移除分支
      }
    }

    for (const entry of needRedownload) {
      const reqItem = itemByTarget.get(entry.target);
      const result = reqItem ? resultsByClientKey.get(reqItem.clientKey) : undefined;
      if (result && result.status === 'ready' && result.previewUrl) {
        const nextZipPath =
          toSafeImageZipPath(result.relativePath || '') ||
          toSafeImageZipPath(result.fileName ? `images/${result.fileName}` : '') ||
          toSafeImageZipPath(entry.target);
        if (nextZipPath) {
          const probeAsset = buildProbeAssetFromResult(entry.asset, result, nextZipPath);
          try {
            const redownloaded = await io.fetchResourceBytes(probeAsset, options.signal);
            if (redownloaded && isUsableImageBytes(redownloaded.bytes, redownloaded.mimeType)) {
              verifiedByTarget.set(entry.target, {
                bytes: redownloaded.bytes,
                mimeType: resolveImageMime(redownloaded.bytes, redownloaded.mimeType),
              });
              decisions.set(entry.target, { kind: 'local', zipPath: nextZipPath });
              redownloadedCount++;
              continue;
            }
          } catch {
            // 新资源读取失败视为重下失败，继续走回退/移除
          }
        }
      }

      // ③ 重下仍失败：仅在导出副本回退合法 originalUrl，无在线源则移除并计 removed。
      const onlineFallback = onlineFallbackForAsset(entry.asset);
      if (onlineFallback) decisions.set(entry.target, { kind: 'online', url: onlineFallback });
      else decisions.set(entry.target, { kind: 'remove' });
    }
  }

  let removedCount = 0;
  let fallbackTokenCount = 0;
  const localTokensBefore = allRefs.filter((r) => r.target.startsWith('images/')).length;

  const exportMarkdown = replaceImageTargets(normalized, (target) => {
    const decision = decisions.get(target);
    if (!decision) return null;
    if (decision.kind === 'online') {
      fallbackTokenCount++;
      return decision.url;
    }
    if (decision.kind === 'remove') {
      removedCount++;
      return '';
    }
    return decision.zipPath !== target ? decision.zipPath : null;
  });

  // 硬断言：导出副本所有 images/... 引用与待打包文件键集合严格相等、无死引用无冗余且字节非空魔数通过。
  const exportImageMap: Record<string, Uint8Array> = {};
  const mimeMap: Record<string, string> = {};
  const bytesByZipPath = new Map<string, VerifiedLocalBytes>();
  for (const [origTarget, verified] of verifiedByTarget) {
    const decision = decisions.get(origTarget);
    if (decision?.kind === 'local') {
      bytesByZipPath.set(decision.zipPath, verified);
    }
  }

  const refsLocalSet = new Set<string>();
  let localReady = 0;
  let keptOnline = 0;
  const finalRefs = collectMarkdownImages(exportMarkdown);
  for (const ref of finalRefs) {
    if (!ref.target.startsWith('images/')) {
      keptOnline++;
      continue;
    }
    const zipPath = toSafeImageZipPath(ref.target);
    if (!zipPath) {
      throw new Error(`导出副本仍残留非法本地图片路径：${ref.target}`);
    }
    const entry = bytesByZipPath.get(zipPath);
    if (!entry || !isUsableImageBytes(entry.bytes, entry.mimeType)) {
      throw new Error(`导出副本图片引用缺少有效字节文件：${zipPath}`);
    }
    refsLocalSet.add(zipPath);
    localReady++;
    exportImageMap[zipPath] = entry.bytes;
    mimeMap[zipPath] = entry.mimeType;
  }

  const fileKeys = Object.keys(exportImageMap);
  const unreferenced = fileKeys.filter((k) => !refsLocalSet.has(k));
  if (unreferenced.length > 0 || refsLocalSet.size !== fileKeys.length) {
    throw new Error('导出图片引用集合与文件集合不相等，已中止导出');
  }

  const noticeParts: string[] = [];
  if (fallbackTokenCount > 0) {
    noticeParts.push(`${fallbackTokenCount} 张本地图片临时缓存已失效，已在导出文件中回退为原在线链接`);
  }
  if (removedCount > 0) {
    noticeParts.push(`${removedCount} 张无在线链接已移除失效引用`);
  }
  const notice =
    noticeParts.length > 0
      ? noticeParts.join('；')
      : localTokensBefore > 0
        ? `本地图片存活终检通过，${localReady} 处本地图片引用可正常离线读取`
        : '';

  return {
    markdown: exportMarkdown,
    exportImageMap,
    mimeMap,
    localRefs: Array.from(refsLocalSet).sort(),
    localReady,
    keptOnline,
    removed: removedCount,
    fallbackOnlineCount: fallbackTokenCount,
    redownloadedCount,
    notice,
  };
}
