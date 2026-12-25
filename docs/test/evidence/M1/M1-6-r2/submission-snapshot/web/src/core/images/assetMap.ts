import { IMAGE_LIMITS } from '../constants';
import { ImageDownloadItemSchema } from '../../types/api';
import type { ImageBatchResponse, ImageDownloadItem, ImageItemResult } from '../../types/api';
import { ImageAssetSchema, makeQualityWarning } from '../../types/models';
import type { ImageAsset, QualityWarning } from '../../types/models';
import type { EmbeddedResource } from '../../types/api';
import { collectMarkdownImages } from './markdownTokens';
import { getDataUri, putDataUri } from './imageDataStore';

export { dataUriStore, putDataUri, getDataUri, clearDataUriStoreForDoc, clearAllDataUriStore } from './imageDataStore';

function fnv1aHex(input: string): string {
  let h = 0x811c9dc5;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h.toString(16).padStart(8, '0');
}

export function normalizeHttpImageUrl(raw: string, baseUrl?: string): string | null {
  const trimmed = raw.trim();
  if (!trimmed || /^data:/i.test(trimmed)) return null;
  try {
    const u = baseUrl ? new URL(trimmed, baseUrl) : new URL(trimmed);
    if ((u.protocol !== 'http:' && u.protocol !== 'https:') || u.username || u.password) return null;
    u.hash = '';
    return u.href;
  } catch {
    return null;
  }
}

function isSafeResourceId(raw: string): boolean {
  return /^[0-9a-f]{32}$/.test(raw);
}

function decodeSafe(raw: string): string {
  try {
    return decodeURIComponent(raw);
  } catch {
    return raw;
  }
}

function expandRefVariants(raw: string, baseUrl: string): string[] {
  const trimmed = raw.trim();
  if (!trimmed || /^data:/i.test(trimmed)) return [];
  const decoded = decodeSafe(trimmed);
  const out = new Set<string>();
  for (const v of [trimmed, decoded, trimmed.replace(/\\/g, '/'), decoded.replace(/\\/g, '/')]) {
    if (!v) continue;
    out.add(v);
    const noDot = v.replace(/^\.\//, '');
    if (noDot) out.add(noDot);
  }
  if (baseUrl && !/^cid:/i.test(trimmed)) {
    try {
      out.add(new URL(trimmed, baseUrl).href);
      out.add(new URL(decodeSafe(trimmed), baseUrl).href);
    } catch {
      // 非法相对引用忽略绝对化
    }
  }
  return Array.from(out);
}

function matchResourceByRef(
  rawTarget: string,
  resources: EmbeddedResource[] | undefined,
  baseUrl = '',
): EmbeddedResource | null {
  if (!resources || resources.length === 0) return null;
  const variants = new Set(expandRefVariants(rawTarget, baseUrl));
  if (variants.size === 0) return null;
  for (const item of resources) {
    const candidates = [...(item.refs || [])];
    if (item.resolvedUrl) candidates.push(item.resolvedUrl);
    for (const ref of candidates) {
      for (const rv of expandRefVariants(ref, baseUrl)) {
        if (variants.has(rv)) return item;
      }
    }
  }
  return null;
}

export interface BuildImageAssetsInput {
  markdown: string;
  baseUrl?: string;
  resources?: EmbeddedResource[];
  existingAssets?: ImageAsset[];
  maxItems?: number;
}

export interface BuildImageAssetsResult {
  assets: ImageAsset[];
  warnings: QualityWarning[];
  targetAliases: Record<string, string>;
  /** 全部去重候选总数（截取前可能大于 200），供提示“共 N 张，本次前 200 张”。 */
  totalCandidates: number;
}

interface CandidateSpec {
  dedupeKey: string;
  originalUrl: string;
  sourceRef: ImageAsset['sourceRef'];
  sourceTarget: string;
  alt: string;
}

function classifyTarget(
  target: string,
  baseUrl: string | undefined,
  resources: EmbeddedResource[] | undefined,
): CandidateSpec {
  if (target.startsWith('data:image/')) {
    const key = putDataUri(target);
    return {
      dedupeKey: `data:${key}`,
      originalUrl: '',
      sourceRef: { type: 'data', key },
      sourceTarget: target,
      alt: '',
    };
  }

  // 包内资源优先匹配：Step 7 可能已把相对 src 绝对化为 resolvedUrl（http(s)），仍须归属 sourceType='resource' 以兑现本地零外网落盘。
  const res = matchResourceByRef(target, resources, baseUrl || '');
  if (res) {
    return {
      dedupeKey: `resource:${res.resourceId}`,
      originalUrl: res.resolvedUrl || '',
      sourceRef: { type: 'resource', key: res.resourceId },
      sourceTarget: target,
      alt: '',
    };
  }

  const absHttp = normalizeHttpImageUrl(target, baseUrl);
  if (absHttp) {
    return {
      dedupeKey: `url:${absHttp}`,
      originalUrl: absHttp,
      sourceRef: { type: 'url', key: absHttp },
      sourceTarget: target,
      alt: '',
    };
  }

  // 无法还原在线地址的内嵌/相对原引用：保留原字符串在 originalUrl 中供 online 模式无损保持，下载阶段跳过非 http 项
  return {
    dedupeKey: `raw:${target}`,
    originalUrl: target,
    sourceRef: { type: 'url', key: target },
    sourceTarget: target,
    alt: '',
  };
}

/**
 * 从当前生效 Markdown（或重转后的原始正文 Markdown）收集去重图片并构建完整 12 字段 ImageAsset[]。
 * 同 URL 多处引用共用一个 imageId/localPath；上限 200 截取并产 IMAGE_CANDIDATES_TRUNCATED 警告数据。
 */
export function buildImageAssetsFromMarkdown(input: BuildImageAssetsInput): BuildImageAssetsResult {
  const maxItems = input.maxItems ?? IMAGE_LIMITS.maxItems;
  const baseUrl = input.baseUrl || '';
  const refs = collectMarkdownImages(input.markdown);

  const candidates = new Map<string, CandidateSpec>();
  for (const r of refs) {
    const spec = classifyTarget(r.target, baseUrl, input.resources);
    if (!candidates.has(spec.dedupeKey)) {
      candidates.set(spec.dedupeKey, { ...spec, alt: r.alt });
    }
  }

  const allSpecs = Array.from(candidates.values());
  const totalCandidates = allSpecs.length;
  const sliced = allSpecs.slice(0, maxItems);

  // existingAssets 去重索引（按 originalUrl/sourceRef.key/旧别名指向）
  const existingPool = input.existingAssets || [];
  const usedExistingIds = new Set<string>();
  const usedImageIds = new Set<string>();
  const assets: ImageAsset[] = [];
  const targetAliases: Record<string, string> = {};

  for (const spec of sliced) {
    // 优先复用同一来源的已有资产以保留 ready/localPath/字节统计与 imageId
    let reused: ImageAsset | undefined = existingPool.find((e) => {
      if (usedExistingIds.has(e.imageId)) return false;
      if (spec.sourceRef.type === 'data') return e.sourceRef.type === 'data' && e.sourceRef.key === spec.sourceRef.key;
      if (spec.sourceRef.type === 'resource') return e.sourceRef.type === 'resource' && e.sourceRef.key === spec.sourceRef.key;
      return (e.sourceRef.type === 'url' && e.sourceRef.key === spec.sourceRef.key) || (spec.originalUrl !== '' && e.originalUrl === spec.originalUrl);
    });
    if (!reused) {
      // 若入参 target 本身已是某 ready 资产的 localPath（例如用户在 local 模式下重转），也复用该资产
      reused = existingPool.find((e) => !usedExistingIds.has(e.imageId) && !!e.localPath && (e.localPath === spec.sourceTarget || e.localPath === spec.originalUrl));
    }

    const candidateIdBase = reused ? reused.imageId : `img-${fnv1aHex(spec.dedupeKey)}`;
    let imageId = candidateIdBase;
    let suffix = 1;
    while (usedImageIds.has(imageId)) {
      imageId = `${candidateIdBase}-${suffix}`;
      suffix++;
    }
    usedImageIds.add(imageId);

    const asset: ImageAsset = reused
      ? { ...reused, imageId, sourceRef: { ...reused.sourceRef } }
      : {
          imageId,
          originalUrl: spec.originalUrl,
          sourceRef: { ...spec.sourceRef },
          localPath: null,
          status: 'pending',
          mimeType: null,
          ext: null,
          byteSize: 0,
          resourceId: spec.sourceRef.type === 'resource' ? spec.sourceRef.key : null,
          previewUrl: null,
          errorCode: null,
          errorMessage: null,
        };

    ImageAssetSchema.parse(asset);
    assets.push(asset);
    if (reused) usedExistingIds.add(reused.imageId);

    targetAliases[spec.sourceTarget] = imageId;
    if (asset.originalUrl) targetAliases[asset.originalUrl] = imageId;
    if (asset.localPath) targetAliases[asset.localPath] = imageId;
  }

  const warnings: QualityWarning[] = [];
  if (totalCandidates > maxItems) {
    warnings.push(
      makeQualityWarning(
        'IMAGE_CANDIDATES_TRUNCATED',
        `共 ${totalCandidates} 张图片，本次仅处理前 ${maxItems} 张，其余 ${totalCandidates - maxItems} 张保留在线链接`,
      ),
    );
  }

  return { assets, warnings, targetAliases, totalCandidates };
}

/**
 * 按 clientKey（对应 asset.imageId）精确匹配合并后端批次结果，回填全部 12 个 ImageAsset 字段：
 * - 优先 clientKey 映射（乱序返回也不错位），originalUrl/imageId/sourceRef 保持不变；
 * - localPath 仅取 ready 项的 item.relativePath（非 ready 一律 null）。
 */
export function mergeImageResults(assets: ImageAsset[], batch: ImageBatchResponse): ImageAsset[] {
  const byClientKey = new Map<string, ImageItemResult>();
  for (const item of batch.items) {
    if (!byClientKey.has(item.clientKey)) byClientKey.set(item.clientKey, item);
  }

  return assets.map((asset) => {
    const item = byClientKey.get(asset.imageId);
    if (!item) {
      const unchanged: ImageAsset = { ...asset, sourceRef: { ...asset.sourceRef } };
      return ImageAssetSchema.parse(unchanged);
    }

    if (item.status === 'ready') {
      const localPath = item.relativePath || (item.fileName ? `images/${item.fileName}` : null);
      const merged: ImageAsset = {
        imageId: asset.imageId,
        originalUrl: asset.originalUrl,
        sourceRef: { ...asset.sourceRef },
        status: localPath ? 'ready' : 'failed',
        localPath,
        mimeType: item.mimeType,
        ext: item.ext,
        byteSize: item.byteSize,
        resourceId: item.resourceId,
        previewUrl: item.previewUrl,
        errorCode: null,
        errorMessage: null,
      };
      return ImageAssetSchema.parse(merged);
    }

    const failed: ImageAsset = {
      imageId: asset.imageId,
      originalUrl: asset.originalUrl,
      sourceRef: { ...asset.sourceRef },
      localPath: null,
      status: 'failed',
      mimeType: item.mimeType,
      ext: item.ext,
      byteSize: item.byteSize,
      resourceId: item.resourceId,
      previewUrl: item.previewUrl,
      errorCode: item.error?.code ?? null,
      errorMessage: item.error?.message ?? null,
    };
    return ImageAssetSchema.parse(failed);
  });
}

/**
 * 契约 6.6 图片下载项映射：clientKey 取 asset.imageId，data 来源从旁表取真实 dataUri。
 * 不可下载的引用（非 http(s) url 或缺失 dataUri）返回 null 由调用方跳过。
 */
export function toImageDownloadItem(asset: ImageAsset): ImageDownloadItem | null {
  if (asset.sourceRef.type === 'url') {
    const url = normalizeHttpImageUrl(asset.sourceRef.key);
    if (!url) return null;
    const item: ImageDownloadItem = { clientKey: asset.imageId, sourceType: 'url', url };
    return ImageDownloadItemSchema.parse(item);
  }
  if (asset.sourceRef.type === 'data') {
    const dataUri = getDataUri(asset.sourceRef.key);
    if (!dataUri || !/^data:image\/[a-z0-9.+-]+;base64,/i.test(dataUri)) return null;
    if (dataUri.length > IMAGE_LIMITS.maxDataUriChars) return null;
    const item: ImageDownloadItem = { clientKey: asset.imageId, sourceType: 'data', dataUri };
    return ImageDownloadItemSchema.parse(item);
  }
  if (!isSafeResourceId(asset.sourceRef.key)) return null;
  const item: ImageDownloadItem = {
    clientKey: asset.imageId,
    sourceType: 'resource',
    sourceResourceId: asset.sourceRef.key,
  };
  return ImageDownloadItemSchema.parse(item);
}

/**
 * 右栏渲染预览的 resolveImagePreview 回调工厂：仅把当前映射表中 ready 资产的 localPath 映射为受控 previewUrl
 * （绝不把 previewUrl 写进 Markdown 原文）。
 */
export function createImagePreviewResolver(assets: ImageAsset[]): (target: string) => string {
  const byLocalPath = new Map<string, string>();
  for (const a of assets) {
    if (a.status === 'ready' && a.localPath && a.previewUrl) byLocalPath.set(a.localPath, a.previewUrl);
  }
  return (target: string): string => byLocalPath.get(target) || target;
}
