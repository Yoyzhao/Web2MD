import { createBrowserIframeDomHost, type PipelineDomHost } from './domHost';
import { createBrowserStyleProbe, type StyleProbe } from './styleProbe';
import { runPipeline } from './pipeline';
import { convertHtmlToMarkdown } from './turndown/factory';
import { extractSourceMeta } from './metadata/sourceMeta';
import { buildMetadataBlock } from './metadata/frontmatter';
import { mapImageTargetsForMode } from './images/markdownTokens';
import { buildImageAssetsFromMarkdown, createImagePreviewResolver } from './images/assetMap';
import { renderMarkdownToSafeHtml } from './render/markdownRenderer';
import type {
  ConversionResult,
  ConversionSettings,
  ImageAsset,
  SourceDocument,
} from '../types/models';

export interface PreviewSourcesPayload {
  convertedSourceHtml: string;
  sourceHtmlWithUids: string;
}

export interface EngineDeps {
  domHost?: PipelineDomHost;
  domHostFactory?: () => PipelineDomHost;
  styleProbe?: StyleProbe;
  onProgress?: (stage: string) => void;
  signal?: AbortSignal;
  /** 把带 uid 的完整源预览 HTML 与转换源 HTML 透传给会话状态（左栏预览用），绝不写入 ConversionResult。 */
  onPreviewSources?: (payload: PreviewSourcesPayload) => void;
}

/**
 * 转换组合门面：runPipeline → convertHtmlToMarkdown（rawBodyMarkdown）→ 出处块 + 图片 token 映射（markdown）
 * → renderMarkdownToSafeHtml 统计 markdown 段 StructureCounts，一次产出严格 9 字段 ConversionResult。
 */
export async function convertSourceDocument(
  source: SourceDocument,
  settings: ConversionSettings,
  imageAssets: ImageAsset[],
  imageMode: 'online' | 'local',
  deps: EngineDeps = {},
): Promise<ConversionResult> {
  const startTotalMs = performance.now();

  const domHost: PipelineDomHost =
    deps.domHost ||
    deps.domHostFactory?.() ||
    (typeof document !== 'undefined'
      ? createBrowserIframeDomHost(document.body)
      : (() => {
          throw new Error('非浏览器环境调用 convertSourceDocument 必须注入 domHost 或 domHostFactory');
        })());
  const styleProbe: StyleProbe =
    deps.styleProbe ||
    (typeof window !== 'undefined'
      ? createBrowserStyleProbe(window)
      : (() => {
          throw new Error('非浏览器环境调用 convertSourceDocument 必须注入 styleProbe');
        })());

  const pipelineOut = await runPipeline(
    {
      html: source.html,
      baseUrl: source.baseUrl || undefined,
      fallbackBaseUrl: source.baseUrl || undefined,
      inputUrl: source.inputUrl,
      fileName: source.fileName,
      settings,
      sourceTitle: source.title,
      createdDate: undefined,
    },
    {
      domHost,
      styleProbe,
      onProgress: deps.onProgress,
      signal: deps.signal,
    },
  );

  deps.onPreviewSources?.({
    convertedSourceHtml: pipelineOut.convertedSourceHtml,
    sourceHtmlWithUids: pipelineOut.sourceHtmlWithUids,
  });

  const { markdown: rawBodyMarkdown, turndownMs } = convertHtmlToMarkdown(
    pipelineOut.convertedSourceHtml,
    settings,
  );

  const sourceMeta = extractSourceMeta({
    ...pipelineOut.sourceMeta,
    sourceTitle: source.title || pipelineOut.sourceMeta.sourceTitle,
    inputUrl: source.inputUrl,
    sourceUrl: source.inputUrl || undefined,
    fileName: source.fileName,
    html: source.html,
  });

  const metadataBlock = buildMetadataBlock(sourceMeta, settings.metadataStyle);
  const metadataLength = metadataBlock.length;

  const assetAliases = buildImageAssetsFromMarkdown({
    markdown: rawBodyMarkdown,
    baseUrl: source.baseUrl,
    resources: source.resources,
    existingAssets: imageAssets,
  }).targetAliases;
  const mappedBodyMarkdown = mapImageTargetsForMode(rawBodyMarkdown, imageAssets, imageMode, {
    targetAliases: assetAliases,
  });
  const markdown = metadataBlock + mappedBodyMarkdown;

  const markdownRendered = renderMarkdownToSafeHtml(markdown, {
    resolveImagePreview: createImagePreviewResolver(imageAssets),
  });
  const markdownCounts = markdownRendered.structureCounts;
  const totalMs = Math.max(0, performance.now() - startTotalMs);

  const result: ConversionResult = {
    rawBodyMarkdown,
    metadataBlock,
    metadataLength,
    markdown,
    isDirty: false,
    metrics: {
      original: pipelineOut.originalCounts,
      source: pipelineOut.sourceCounts,
      markdown: markdownCounts,
      pipelineMs: pipelineOut.pipelineMs,
      turndownMs,
      totalMs,
    },
    removedRegions: pipelineOut.removedRegions,
    sourceMeta,
    warnings: pipelineOut.warnings,
  };

  return result;
}
