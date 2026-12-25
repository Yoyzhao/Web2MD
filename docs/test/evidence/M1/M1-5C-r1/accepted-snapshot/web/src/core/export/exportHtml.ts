import { ExportArtifactSchema } from '../../types/models';
import type { ExportArtifact, ImageAsset } from '../../types/models';
import { IMAGE_LIMITS } from '../constants';
import { getDataUri } from '../images/imageDataStore';
import { collectMarkdownImages, replaceImageTargets } from '../images/markdownTokens';
import { stripFrontmatter } from '../metadata/frontmatter';
import { renderMarkdownToSafeHtml } from '../render/markdownRenderer';
import { W2M_HTML_CSS_VERSION, W2M_PREVIEW_CSS } from '../render/previewStyles';
import { isHttpUrl } from '../../types/api';
import { encodeUtf8NoBom, normalizeLf, toExactArrayBuffer } from './exportMarkdown';
import { toSafeImageZipPath, withExportExtension } from './fileName';
import {
  buildRedownloadItem,
  isUsableImageBytes,
  onlineFallbackForAsset,
  resolveImageMime,
  runExportLiveness,
} from './liveness';
import type { ExportIo, ExportLivenessOptions } from './liveness';

export type ExportImageSummary = ExportArtifact['imageSummary'];

export interface BuildStandaloneHtmlInput {
  markdown: string;
  sourceTitle?: string;
  fileNameBase?: string;
  imageMode: 'online' | 'local';
  inlineImages?: boolean;
  assets?: ImageAsset[];
  baseUrl?: string;
  allowPrivate?: boolean;
  signal?: AbortSignal;
}

export interface StandaloneHtmlResult {
  html: string;
  bytes: Uint8Array;
  blob: Blob;
  imageSummary: ExportImageSummary;
  artifact: ExportArtifact;
  notice: string;
}

export function bytesToBase64(bytes: Uint8Array): string {
  const chunkSize = 0x8000;
  const chunks: string[] = [];
  for (let i = 0; i < bytes.byteLength; i += chunkSize) {
    const slice = bytes.subarray(i, Math.min(i + chunkSize, bytes.byteLength));
    chunks.push(String.fromCharCode(...slice));
  }
  const binary = chunks.join('');
  if (typeof btoa === 'function') return btoa(binary);
  return Buffer.from(bytes).toString('base64');
}

export function base64ToBytes(base64: string): Uint8Array {
  const clean = base64.replace(/\s+/g, '');
  if (typeof atob === 'function') {
    const binary = atob(clean);
    const out = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) out[i] = binary.charCodeAt(i);
    return out;
  }
  return new Uint8Array(Buffer.from(clean, 'base64'));
}

function decodeDataUri(dataUri: string): { bytes: Uint8Array; mimeType: string } | null {
  const match = /^data:(image\/[a-z0-9.+-]+);base64,([\s\S]+)$/i.exec(dataUri.trim());
  if (!match) return null;
  try {
    const bytes = base64ToBytes(match[2]);
    if (bytes.byteLength === 0) return null;
    return { bytes, mimeType: match[1].toLowerCase() };
  } catch {
    return null;
  }
}

function toDataUri(mimeType: string, bytes: Uint8Array): string {
  return `data:${mimeType};base64,${bytesToBase64(bytes)}`;
}

function findAssetForAnyTarget(target: string, assets: ImageAsset[]): ImageAsset | null {
  const zipPath = target.startsWith('images/') ? toSafeImageZipPath(target) : null;
  for (const asset of assets) {
    if (asset.localPath && asset.localPath === target) return asset;
    if (asset.originalUrl && asset.originalUrl === target) return asset;
    if (asset.sourceRef.type === 'url' && asset.sourceRef.key === target) return asset;
    if (zipPath && asset.localPath && toSafeImageZipPath(asset.localPath) === zipPath) return asset;
  }
  if (target.startsWith('data:')) {
    for (const asset of assets) {
      if (asset.sourceRef.type === 'data' && getDataUri(asset.sourceRef.key) === target) return asset;
    }
  }
  return null;
}

function hashClientKey(raw: string, index: number): string {
  let h = 0x811c9dc5;
  for (let i = 0; i < raw.length; i++) {
    h ^= raw.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return `html-inline-${index}-${h.toString(16)}`;
}

async function fetchOnlineBytesForInline(
  target: string,
  asset: ImageAsset | null,
  io: ExportIo,
  opts: ExportLivenessOptions,
  index: number,
): Promise<{ bytes: Uint8Array; mimeType: string } | null> {
  try {
    const item = asset
      ? buildRedownloadItem(asset)
      : isHttpUrl(target)
        ? { clientKey: hashClientKey(target, index), sourceType: 'url' as const, url: target }
        : null;
    if (!item) return null;

    const resp = await io.downloadImageItems([item], opts);
    const result = resp.items.find((it) => it.clientKey === item.clientKey) || resp.items[0];
    if (!result || result.status !== 'ready' || !result.previewUrl) return null;

    const probeAsset: ImageAsset = asset
      ? {
          ...asset,
          status: 'ready',
          previewUrl: result.previewUrl,
          resourceId: result.resourceId,
          mimeType: result.mimeType,
          ext: result.ext,
          byteSize: result.byteSize,
        }
      : {
          imageId: item.clientKey,
          originalUrl: target,
          sourceRef: { type: 'url', key: target },
          localPath: null,
          status: 'ready',
          mimeType: result.mimeType,
          ext: result.ext,
          byteSize: result.byteSize,
          resourceId: result.resourceId,
          previewUrl: result.previewUrl,
          errorCode: null,
          errorMessage: null,
        };

    const fetched = await io.fetchResourceBytes(probeAsset, opts.signal);
    if (!fetched || !isUsableImageBytes(fetched.bytes, fetched.mimeType)) return null;
    return { bytes: fetched.bytes, mimeType: resolveImageMime(fetched.bytes, fetched.mimeType) };
  } catch {
    return null;
  }
}

interface ImagePlanEntry {
  nextTarget: string | null;
  fromVerifiedLocal: boolean;
  inlineBytesLen: number;
}

function makeDataUriPlan(mime: string, bytes: Uint8Array, fromVerifiedLocal: boolean): ImagePlanEntry {
  return { nextTarget: toDataUri(mime, bytes), fromVerifiedLocal, inlineBytesLen: bytes.byteLength };
}

/**
 * 构建独立单 HTML（剥离 Frontmatter → 消毒渲染 → 图片内嵌/回退 → DOMParser 硬断言无脚本、无 on 事件属性、无 images/ 残留）。
 */
export async function buildStandaloneHtml(
  input: BuildStandaloneHtmlInput,
  io?: ExportIo,
): Promise<StandaloneHtmlResult> {
  const assets = input.assets || [];
  const normalizedInput = normalizeLf(input.markdown);
  const opts: ExportLivenessOptions = {
    baseUrl: input.baseUrl,
    allowPrivate: input.allowPrivate,
    signal: input.signal,
  };

  // 有 io 时统一执行存活终检：保留下来的 images/... 引用均有刚实拉验证的字节，失效引用已被替换为在线 URL 或移除。
  const liveness = io ? await runExportLiveness(normalizedInput, assets, io, opts) : null;

  let workingMarkdown = liveness ? liveness.markdown : normalizedInput;
  const hasLocalRefs = collectMarkdownImages(workingMarkdown).some((r) => r.target.startsWith('images/'));
  if (!liveness && hasLocalRefs) {
    workingMarkdown = replaceImageTargets(normalizedInput, (target) => {
      if (!target.startsWith('images/')) return null;
      const asset = findAssetForAnyTarget(target, assets);
      const online = asset ? onlineFallbackForAsset(asset) : null;
      return online || '';
    });
  }

  const uniqueTargets = Array.from(new Set(collectMarkdownImages(workingMarkdown).map((r) => r.target)));
  const plan = new Map<string, ImagePlanEntry>();
  let usedInlineBytes = 0;

  for (let i = 0; i < uniqueTargets.length; i++) {
    const target = uniqueTargets[i];
    const asset = findAssetForAnyTarget(target, assets);
    const onlineFallback = asset
      ? onlineFallbackForAsset(asset)
      : isHttpUrl(target)
        ? target
        : target.startsWith('data:image/')
          ? target
          : null;

    // 分支 1：经过存活终检确认的本地图片引用（images/...）
    if (target.startsWith('images/')) {
      const zipPath = toSafeImageZipPath(target);
      const localBytes = zipPath && liveness ? liveness.exportImageMap[zipPath] : undefined;
      const localMime = zipPath && liveness ? liveness.mimeMap[zipPath] : undefined;
      const wantEmbedLocal = input.imageMode === 'local' ? true : Boolean(input.inlineImages);

      if (
        wantEmbedLocal &&
        localBytes &&
        localMime &&
        localMime !== 'image/svg+xml' &&
        isUsableImageBytes(localBytes, localMime) &&
        localBytes.byteLength <= IMAGE_LIMITS.maxHtmlInlineSingleBytes &&
        usedInlineBytes + localBytes.byteLength <= IMAGE_LIMITS.maxHtmlInlineTotalBytes
      ) {
        plan.set(target, makeDataUriPlan(localMime, localBytes, true));
        usedInlineBytes += localBytes.byteLength;
      } else {
        plan.set(target, { nextTarget: onlineFallback, fromVerifiedLocal: false, inlineBytesLen: 0 });
      }
      continue;
    }

    // 分支 2：非本地引用（在线 URL 或 data: URI）
    // local 模式下未落盘/超限回退的图片保持原在线地址；online 模式按 inlineImages 决定是否尽力 Base64 内嵌。
    const wantInline = input.imageMode === 'online' && Boolean(input.inlineImages);
    if (!wantInline) {
      plan.set(target, { nextTarget: target, fromVerifiedLocal: false, inlineBytesLen: 0 });
      continue;
    }

    let candidate: { bytes: Uint8Array; mimeType: string } | null = null;
    if (target.startsWith('data:image/')) {
      candidate = decodeDataUri(target);
    } else if (io) {
      candidate = await fetchOnlineBytesForInline(target, asset, io, opts, i);
    }

    if (candidate && candidate.mimeType !== 'image/svg+xml') {
      const size = candidate.bytes.byteLength;
      const mime = resolveImageMime(candidate.bytes, candidate.mimeType);
      const isAlreadyData = target.startsWith('data:image/');
      if (
        isUsableImageBytes(candidate.bytes, mime) &&
        (isAlreadyData ||
          (size <= IMAGE_LIMITS.maxHtmlInlineSingleBytes &&
            usedInlineBytes + size <= IMAGE_LIMITS.maxHtmlInlineTotalBytes))
      ) {
        plan.set(target, makeDataUriPlan(mime, candidate.bytes, false));
        usedInlineBytes += size;
        continue;
      }
    }

    plan.set(target, { nextTarget: onlineFallback || target, fromVerifiedLocal: false, inlineBytesLen: 0 });
  }

  let embedded = 0;
  let keptOnline = 0;
  let removed = 0;
  let localReadyCount = 0;
  let inlinedBytes = 0;

  // 内嵌 data URI 先用唯一短受控占位地址经渲染与 DOMPurify 消毒，再在 DOM 上回填真实 Base64，
  // 避免数十 MB Base64 进入 markdown-it/DOMPurify/DOMParser 反复解析造成长耗时。
  const placeholderByTarget = new Map<string, string>();
  const dataUriByPlaceholder = new Map<string, string>();
  let placeholderSeq = 0;
  for (const target of uniqueTargets) {
    const entry = plan.get(target);
    if (!entry || !entry.nextTarget) continue;
    if (entry.nextTarget.startsWith('images/')) {
      throw new Error('单 HTML 导出内部不变量失败：处理结果仍含 images/ 引用');
    }
    if (entry.nextTarget.startsWith('data:image/')) {
      placeholderSeq++;
      const placeholder = `/api/v1/resources/${placeholderSeq.toString(16).padStart(32, '0')}`;
      placeholderByTarget.set(target, placeholder);
      dataUriByPlaceholder.set(placeholder, entry.nextTarget);
    }
  }

  const processedMarkdown = replaceImageTargets(workingMarkdown, (target) => {
    const entry = plan.get(target) || { nextTarget: target, fromVerifiedLocal: false, inlineBytesLen: 0 };
    if (entry.fromVerifiedLocal) localReadyCount++;
    if (!entry.nextTarget) {
      removed++;
      return '';
    }
    if (entry.nextTarget.startsWith('data:image/')) {
      embedded++;
      inlinedBytes += entry.inlineBytesLen;
      return placeholderByTarget.get(target) || entry.nextTarget;
    }
    keptOnline++;
    return entry.nextTarget !== target ? entry.nextTarget : null;
  });

  const { data: frontmatterData } = stripFrontmatter(normalizedInput);
  const rendered = renderMarkdownToSafeHtml(processedMarkdown);

  const outDoc = new DOMParser().parseFromString(
    '<!DOCTYPE html><html lang="zh-CN"><head></head><body><main class="w2m-doc"></main></body></html>',
    'text/html',
  );
  const head = outDoc.head;
  head.replaceChildren();

  const charsetMeta = outDoc.createElement('meta');
  charsetMeta.setAttribute('charset', 'utf-8');
  head.appendChild(charsetMeta);

  const viewportMeta = outDoc.createElement('meta');
  viewportMeta.setAttribute('name', 'viewport');
  viewportMeta.setAttribute('content', 'width=device-width, initial-scale=1');
  head.appendChild(viewportMeta);

  const fmTitle =
    frontmatterData && typeof frontmatterData.title === 'string' && frontmatterData.title.trim()
      ? frontmatterData.title.trim()
      : '';
  const titleEl = outDoc.createElement('title');
  titleEl.textContent = fmTitle || (input.sourceTitle && input.sourceTitle.trim()) || 'Markdown 导出';
  head.appendChild(titleEl);

  const styleEl = outDoc.createElement('style');
  styleEl.textContent = W2M_PREVIEW_CSS;
  head.appendChild(styleEl);

  const fragDoc = new DOMParser().parseFromString(`<!DOCTYPE html><body>${rendered.html}</body>`, 'text/html');
  fragDoc.querySelectorAll('img[src], source[src], a[href], link[href]').forEach((el) => {
    const src = el.getAttribute('src');
    if (src && dataUriByPlaceholder.has(src)) {
      el.setAttribute('src', dataUriByPlaceholder.get(src)!);
      return;
    }
    if (src && src.startsWith('images/')) {
      const asset = findAssetForAnyTarget(src, assets);
      const fallback = asset ? onlineFallbackForAsset(asset) : null;
      if (fallback) el.setAttribute('src', fallback);
      else el.removeAttribute('src');
    }
    const href = el.getAttribute('href');
    if (href && href.startsWith('images/')) el.removeAttribute('href');
    const srcset = el.getAttribute('srcset');
    if (srcset && srcset.includes('images/')) el.removeAttribute('srcset');
  });

  const main = outDoc.querySelector('main.w2m-doc');
  if (!main) throw new Error('单 HTML 模板缺少 main 容器');
  for (const child of Array.from(fragDoc.body.childNodes)) {
    main.appendChild(outDoc.importNode(child, true));
  }

  // outDoc 即 DOMParser 文档：直接在输出文档树上做安全硬断言后单次序列化，避免大内嵌图被二次解析复制。
  if (outDoc.querySelector('script') !== null) throw new Error('单 HTML 安全断言失败：存在 script 标签');
  if (outDoc.querySelector('link[rel="stylesheet"]') !== null) {
    throw new Error('单 HTML 安全断言失败：存在外部样式表 link');
  }
  const headings2 = Array.from(outDoc.querySelectorAll('h2'));
  if (headings2.some((h) => /^title\s*:/i.test((h.textContent || '').trim()))) {
    throw new Error('单 HTML 安全断言失败：检测到 Frontmatter title 泄漏为 h2');
  }
  outDoc.querySelectorAll('*').forEach((el) => {
    for (const attr of Array.from(el.attributes)) {
      const name = attr.name.toLowerCase();
      if (name.startsWith('on') || name === 'srcdoc') {
        throw new Error(`单 HTML 安全断言失败：存在危险属性 ${attr.name}`);
      }
      if ((name === 'src' || name === 'href') && attr.value.trim().startsWith('images/')) {
        throw new Error(`单 HTML 安全断言失败：残留本地相对引用 ${attr.value}`);
      }
    }
  });

  const html = normalizeLf('<!DOCTYPE html>' + outDoc.documentElement.outerHTML);
  const bytes = encodeUtf8NoBom(html);
  const blob = new Blob([toExactArrayBuffer(bytes)], { type: 'text/html;charset=utf-8' });
  const imageSummary: ExportImageSummary = {
    localReady: localReadyCount,
    embedded,
    keptOnline,
    removed,
    inlinedBytes,
  };

  const fileNameBase = input.fileNameBase?.trim() || input.sourceTitle?.trim() || fmTitle || 'web2md-export';
  const artifact: ExportArtifact = ExportArtifactSchema.parse({
    format: 'html',
    fileName: withExportExtension(fileNameBase, '.html'),
    encoding: 'UTF-8',
    bom: false,
    lineEnding: 'LF',
    cssVersion: W2M_HTML_CSS_VERSION,
    imageMode: input.imageMode,
    imageSummary,
    byteSize: bytes.byteLength,
  });

  const noticeParts: string[] = [`已内嵌 ${embedded} 张图片，${keptOnline} 张保留在线链接`];
  if (removed > 0) noticeParts.push(`${removed} 张无在线源已移除失效引用`);
  if (liveness?.fallbackOnlineCount) {
    noticeParts.push(`${liveness.fallbackOnlineCount} 张本地图片临时缓存已失效已回退在线链接`);
  }

  return {
    html,
    bytes,
    blob,
    imageSummary,
    artifact,
    notice: noticeParts.join('；'),
  };
}
