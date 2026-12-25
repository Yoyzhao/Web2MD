import { ExportArtifactSchema } from '../../types/models';
import type { ExportArtifact, ImageAsset } from '../../types/models';
import type { ApiAdapter } from '../../api/types';
import { collectMarkdownImages } from '../images/markdownTokens';
import { W2M_HTML_CSS_VERSION } from '../render/previewStyles';
import {
  createBinaryBlob,
  createMarkdownBlob,
  encodeUtf8NoBom,
  normalizeLf,
  toExactArrayBuffer,
} from './exportMarkdown';
import { runExportLiveness } from './liveness';
import type { ExportIo } from './liveness';
import { toSafeBaseName, withExportExtension } from './fileName';
import { buildStandaloneHtml } from './exportHtml';
import type { ExportImageSummary } from './exportHtml';
import { buildZipArchive } from './exportZip';

export type ExportFormat = ExportArtifact['format'];

export interface PrepareExportInput {
  format: ExportFormat;
  markdown: string;
  imageMode: 'online' | 'local';
  title?: string;
  fileName?: string;
  assets?: ImageAsset[];
  inlineImages?: boolean;
  baseUrl?: string;
  allowPrivate?: boolean;
  signal?: AbortSignal;
}

export interface ExportBundle {
  artifact: ExportArtifact;
  /** 导出副本 Markdown（可能含存活终检回退/新文件名映射，绝不修改输入原文） */
  markdown: string;
  /** 主下载文件字节（.md/.zip/.html；folder 模式为 .md 字节） */
  bytes: Uint8Array;
  blob: Blob;
  /** ZIP 内或目录直写 images/ 下的文件（键为 images/<file>） */
  imageFiles: Record<string, Uint8Array>;
  markdownFileName: string;
  imageSummary: ExportImageSummary;
  notice: string;
}

export { sanitizeFileBaseName, toSafeBaseName, withExportExtension, toSafeImageZipPath } from './fileName';
export {
  normalizeLf,
  encodeUtf8NoBom,
  createMarkdownBlob,
  createTextBlob,
  createBinaryBlob,
  triggerBlobDownload,
} from './exportMarkdown';
export {
  runExportLiveness,
  isUsableImageBytes,
  isHtmlLikeHeader,
  sniffImageMime,
  buildRedownloadItem,
  onlineFallbackForAsset,
} from './liveness';
export type { ExportIo, ExportLivenessOptions, LivenessResult, ExportResourceBytes } from './liveness';
export { buildZipArchive } from './exportZip';
export { buildStandaloneHtml, bytesToBase64, base64ToBytes } from './exportHtml';
export type { BuildStandaloneHtmlInput, StandaloneHtmlResult, ExportImageSummary } from './exportHtml';
export { supportsDirectoryPicker, pickDirectoryHandle, writeToDirectory } from './folderWrite';
export type {
  DirectoryHandleLike,
  FileSystemFileHandleLike,
  WritableFileStreamLike,
  FolderWriteBundle,
  FolderWriteResult,
} from './folderWrite';

/**
 * 将真实 ApiAdapter 绑定为导出核心 ExportIo（fetch 内部 cache: 'no-store' 由 API-5 客户端保证）。
 */
export function createApiExportIo(api: ApiAdapter): ExportIo {
  return {
    async fetchResourceBytes(asset, signal) {
      if (!asset.previewUrl) throw new Error('本地图片缺少 previewUrl，无法读取临时资源');
      return api.fetchResourceBytes(asset.previewUrl, signal);
    },
    async downloadImageItems(items, options) {
      return api.downloadImages(
        {
          items,
          baseUrl: options?.baseUrl || '',
          allowPrivate: Boolean(options?.allowPrivate),
        },
        options?.signal,
      );
    },
  };
}

function assertExactArtifactKeys(artifact: ExportArtifact): ExportArtifact {
  const parsed = ExportArtifactSchema.parse(artifact);
  const keys = Object.keys(parsed);
  const expected = [
    'format',
    'fileName',
    'encoding',
    'bom',
    'lineEnding',
    'cssVersion',
    'imageMode',
    'imageSummary',
    'byteSize',
  ];
  if (keys.length !== expected.length || expected.some((k) => !keys.includes(k))) {
    throw new Error(`ExportArtifact 字段集合不符合契约：${keys.join(',')}`);
  }
  const summaryKeys = Object.keys(parsed.imageSummary);
  const expectedSummary = ['localReady', 'embedded', 'keptOnline', 'removed', 'inlinedBytes'];
  if (summaryKeys.length !== 5 || expectedSummary.some((k) => !summaryKeys.includes(k))) {
    throw new Error(`imageSummary 必须严格为契约 5 键：${summaryKeys.join(',')}`);
  }
  for (const v of Object.values(parsed.imageSummary)) {
    if (!Number.isInteger(v) || v < 0) throw new Error('imageSummary 各字段必须为非负整数');
  }
  return parsed;
}

export async function prepareExportBundle(input: PrepareExportInput, io?: ExportIo): Promise<ExportBundle> {
  const baseName = toSafeBaseName(input.fileName?.trim() || input.title?.trim() || 'web2md-export');
  const assets = input.assets || [];
  const mdFileName = withExportExtension(baseName, '.md');

  if (input.format === 'html') {
    const htmlResult = await buildStandaloneHtml(
      {
        markdown: input.markdown,
        sourceTitle: input.title,
        fileNameBase: baseName,
        imageMode: input.imageMode,
        inlineImages: input.inlineImages,
        assets,
        baseUrl: input.baseUrl,
        allowPrivate: input.allowPrivate,
        signal: input.signal,
      },
      io,
    );
    return {
      artifact: assertExactArtifactKeys(htmlResult.artifact),
      markdown: normalizeLf(input.markdown),
      bytes: htmlResult.bytes,
      blob: htmlResult.blob,
      imageFiles: {},
      markdownFileName: withExportExtension(baseName, '.html'),
      imageSummary: htmlResult.imageSummary,
      notice: htmlResult.notice,
    };
  }

  if (input.format === 'markdown') {
    // online 模式 .md 与右栏原文逐字一致；local 模式有 io 时执行存活终检确保零死链。
    if (input.imageMode === 'local' && io) {
      const live = await runExportLiveness(input.markdown, assets, io, {
        baseUrl: input.baseUrl,
        allowPrivate: input.allowPrivate,
        signal: input.signal,
      });
      const bytes = encodeUtf8NoBom(live.markdown);
      const artifact = assertExactArtifactKeys({
        format: 'markdown',
        fileName: mdFileName,
        encoding: 'UTF-8',
        bom: false,
        lineEnding: 'LF',
        cssVersion: W2M_HTML_CSS_VERSION,
        imageMode: input.imageMode,
        imageSummary: {
          localReady: live.localReady,
          embedded: 0,
          keptOnline: live.keptOnline,
          removed: live.removed,
          inlinedBytes: 0,
        },
        byteSize: bytes.byteLength,
      });
      return {
        artifact,
        markdown: live.markdown,
        bytes,
        blob: createMarkdownBlob(live.markdown),
        imageFiles: live.exportImageMap,
        markdownFileName: mdFileName,
        imageSummary: artifact.imageSummary,
        notice: live.notice,
      };
    }

    const normalized = normalizeLf(input.markdown);
    const refs = collectMarkdownImages(normalized);
    let localReady = 0;
    let keptOnline = 0;
    for (const r of refs) {
      if (r.target.startsWith('images/')) localReady++;
      else keptOnline++;
    }
    const bytes = encodeUtf8NoBom(normalized);
    const imageSummary: ExportImageSummary = {
      localReady,
      embedded: 0,
      keptOnline,
      removed: 0,
      inlinedBytes: 0,
    };
    const artifact = assertExactArtifactKeys({
      format: 'markdown',
      fileName: mdFileName,
      encoding: 'UTF-8',
      bom: false,
      lineEnding: 'LF',
      cssVersion: W2M_HTML_CSS_VERSION,
      imageMode: input.imageMode,
      imageSummary,
      byteSize: bytes.byteLength,
    });
    return {
      artifact,
      markdown: normalized,
      bytes,
      blob: createMarkdownBlob(normalized),
      imageFiles: {},
      markdownFileName: mdFileName,
      imageSummary,
      notice: '',
    };
  }

  // markdown-zip 与 markdown-folder：先执行存活终检再打包/直写
  if (!io) throw new Error('导出本地图片包需要注入 ExportIo');
  const live = await runExportLiveness(input.markdown, assets, io, {
    baseUrl: input.baseUrl,
    allowPrivate: input.allowPrivate,
    signal: input.signal,
  });
  const mdBytes = encodeUtf8NoBom(live.markdown);
  let imageBytesTotal = 0;
  for (const b of Object.values(live.exportImageMap)) imageBytesTotal += b.byteLength;
  const totalContentBytes = mdBytes.byteLength + imageBytesTotal;

  const imageSummary: ExportImageSummary = {
    localReady: live.localReady,
    embedded: 0,
    keptOnline: live.keptOnline,
    removed: live.removed,
    inlinedBytes: 0,
  };

  if (input.format === 'markdown-zip') {
    const zipBytes = buildZipArchive(mdFileName, live.markdown, live.exportImageMap);
    const fileName = withExportExtension(baseName, '.zip');
    const artifact = assertExactArtifactKeys({
      format: 'markdown-zip',
      fileName,
      encoding: 'UTF-8',
      bom: false,
      lineEnding: 'LF',
      cssVersion: W2M_HTML_CSS_VERSION,
      imageMode: input.imageMode,
      imageSummary,
      byteSize: totalContentBytes,
    });
    return {
      artifact,
      markdown: live.markdown,
      bytes: zipBytes,
      blob: createBinaryBlob(zipBytes, 'application/zip'),
      imageFiles: live.exportImageMap,
      markdownFileName: mdFileName,
      imageSummary,
      notice: live.notice,
    };
  }

  const artifact = assertExactArtifactKeys({
    format: 'markdown-folder',
    fileName: mdFileName,
    encoding: 'UTF-8',
    bom: false,
    lineEnding: 'LF',
    cssVersion: W2M_HTML_CSS_VERSION,
    imageMode: input.imageMode,
    imageSummary,
    byteSize: totalContentBytes,
  });
  return {
    artifact,
    markdown: live.markdown,
    bytes: mdBytes,
    blob: new Blob([toExactArrayBuffer(mdBytes)], { type: 'text/markdown;charset=utf-8' }),
    imageFiles: live.exportImageMap,
    markdownFileName: mdFileName,
    imageSummary,
    notice: live.notice,
  };
}
