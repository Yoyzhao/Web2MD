// @vitest-environment jsdom
import { describe, expect, it } from 'vitest';
import { convertSourceDocument } from './engine';
import type { EngineDeps } from './engine';
import { createMemoryDomHost } from './domHost';
import { createFallbackStyleProbe } from './styleProbe';
import { createDefaultSettings } from './constants';
import {
  ConversionResultSchema,
  ImageAssetSchema,
} from '../types/models';
import type { ConversionSettings, ImageAsset, SourceDocument } from '../types/models';
import type { EmbeddedResource } from '../types/api';
import { buildImageAssetsFromMarkdown } from './images/assetMap';
import { collectMarkdownImages } from './images/markdownTokens';
import { stripFrontmatter } from './metadata/frontmatter';

function makeDeps(overrides: Partial<EngineDeps> = {}): EngineDeps {
  const probe = createFallbackStyleProbe(new Map(), (el) => {
    if (el.tagName === 'IFRAME') return { width: 640, height: 360 };
    return {};
  });
  return {
    domHost: createMemoryDomHost(document),
    styleProbe: probe,
    ...overrides,
  };
}

function makeSource(html: string, overrides: Partial<SourceDocument> = {}): SourceDocument {
  return {
    sourceType: 'url',
    documentId: 'doc-engine-1',
    inputUrl: 'https://target-site.com/post/',
    fileName: null,
    baseUrl: 'https://target-site.com/post/',
    title: '示例文章标题',
    html,
    charset: 'utf-8',
    warnings: [
      { code: 'ENCODING_META', message: '后端编码嗅探提示', details: {} }, // 后端 9 类 WarningItem 之一，不属于前端 12 QualityWarning code
    ],
    resources: [],
    resourceSetId: null,
    ...overrides,
  };
}

describe('T-016 转换组合门面 convertSourceDocument', () => {
  it('ConversionResult 严格 9 键、metrics 严格 6 键且全部通过数据字典 schema，无 originalCounts 外泄顶层', async () => {
    const html = `<html><head><meta name="author" content="元数据作者"><meta property="article:published_time" content="2026-12-20T09:00:00Z"></head>
      <body><article><h1>门面测试主标题</h1>
        <p>${'这是门面端到端测试的正文段落内容，包含足够字数用于智能正文提取并确保标题与元数据字段测试完整。'.repeat(3)}</p>
        <p>引用 <a href="./doc">相对文档</a>。</p>
      </article></body></html>`;
    const settings: ConversionSettings = { ...createDefaultSettings(), metadataStyle: 'frontmatter' };

    const result = await convertSourceDocument(makeSource(html), settings, [], 'online', makeDeps());

    expect(Object.keys(result).sort()).toEqual([
      'isDirty',
      'markdown',
      'metadataBlock',
      'metadataLength',
      'metrics',
      'rawBodyMarkdown',
      'removedRegions',
      'sourceMeta',
      'warnings',
    ]);
    expect(Object.keys(result.metrics).sort()).toEqual([
      'markdown',
      'original',
      'pipelineMs',
      'source',
      'totalMs',
      'turndownMs',
    ]);
    expect(ConversionResultSchema.safeParse(result).success).toBe(true);
    expect(result.isDirty).toBe(false);
    expect(result.metadataLength).toBe(result.metadataBlock.length);
    expect(result.markdown).toBe(result.metadataBlock + result.rawBodyMarkdown);
    expect(result.rawBodyMarkdown.startsWith('---')).toBe(false);
    expect(result.rawBodyMarkdown).not.toContain('元数据作者');
    expect(result.markdown.startsWith('---\n')).toBe(true);
    expect(result.markdown).toContain('title: "示例文章标题"');
    expect(result.sourceMeta.author).toBe('元数据作者');
    expect(result.sourceMeta.published).toBe('2026-12-20T09:00:00Z');
    expect(result.sourceMeta.source).toBe('https://target-site.com/post/');

    // 后端 WarningItem 的 code 不混进 12 枚举 QualityWarning[]
    expect(result.warnings.every((w) => String(w.code) !== 'ENCODING_META')).toBe(true);

    // 剥离 frontmatter 后正文首行主标题恢复为 # 且标题计数不含 frontmatter title
    const bodyOnly = result.markdown.slice(result.metadataLength);
    expect(stripFrontmatter(result.markdown).body).toBe(bodyOnly);
    expect(result.metrics.markdown.headings).toBe(1);
    expect(bodyOnly).toContain('# 门面测试主标题');
    expect(result.rawBodyMarkdown).toContain('](https://target-site.com/post/doc)'); // ./doc 相对 /post/ 目录基准解析
    expect(result.rawBodyMarkdown).not.toContain('127.0.0.1');
    expect(result.metrics.totalMs).toBeGreaterThanOrEqual(0);
    expect(result.metrics.turndownMs).toBeGreaterThanOrEqual(0);
    expect(result.metrics.pipelineMs).toBeGreaterThanOrEqual(0);
  });

  it('P0-6 用例 7 与 P0-9 联动：20 图噪音样本漏斗 20→8→8，rawBodyMarkdown 保持在线 URL，local 模式 markdown 6 张 ready 写 images/', async () => {
    const longPara = `<p>${'正文段落内容用于支撑主体文章的字数门槛并包裹八张正文配图说明其业务含义与参数步骤。'.repeat(4)}</p>`;
    const bodyImgs = Array.from({ length: 8 }, (_, i) => `<img src="https://cdn.example.com/pic-${i + 1}.png" alt="正文图${i + 1}">`).join('');
    const asideImgs = Array.from({ length: 12 }, (_, i) => `<img src="https://ads.example.com/ad-${i + 1}.png" alt="广告图${i + 1}">`).join('');
    const html = `<html><head><title>二十图样本</title></head><body>
      <nav><a href="/a">导航链接一</a> <a href="/b">导航链接二</a></nav>
      <aside class="sidebar">${asideImgs}</aside>
      <main><article><h1>二十图样本标题</h1>${longPara}${longPara}<div class="imgs">${bodyImgs}</div></article></main>
      <footer>页脚信息</footer>
    </body></html>`;

    const source = makeSource(html);
    const settings: ConversionSettings = { ...createDefaultSettings(), contentMode: 'denoised-full', keepImages: true };

    // 构建 8 个图片资产，其中 6 个 ready、2 个 failed
    const initialAssets = buildImageAssetsFromMarkdown({
      markdown: Array.from({ length: 8 }, (_, i) => `![p${i + 1}](https://cdn.example.com/pic-${i + 1}.png)`).join('\n'),
    }).assets;
    expect(initialAssets).toHaveLength(8);

    const imageAssets: ImageAsset[] = initialAssets.map((a, idx) => {
      const isReady = idx < 6;
      const full: ImageAsset = isReady
        ? {
            ...a,
            status: 'ready',
            localPath: `images/img-00${idx + 1}-abc.png`,
            mimeType: 'image/png',
            ext: '.png',
            byteSize: 1024,
            resourceId: String(idx + 1).padStart(32, '0'),
            previewUrl: `/api/v1/resources/${String(idx + 1).padStart(32, '0')}`,
          }
        : { ...a, status: 'failed', errorCode: 'HTTP_403', errorMessage: '防盗链' };
      ImageAssetSchema.parse(full);
      return full;
    });

    const onlineRes = await convertSourceDocument(source, settings, imageAssets, 'online', makeDeps());
    expect(onlineRes.metrics.original.images).toBe(20);
    expect(onlineRes.metrics.source.images).toBe(8);
    expect(onlineRes.metrics.markdown.images).toBe(8); // 原始 20 → 转换源 8 → Markdown 8
    const onlineImgs = collectMarkdownImages(onlineRes.markdown);
    expect(onlineImgs).toHaveLength(8);
    expect(onlineImgs.every((r) => r.target.startsWith('https://cdn.example.com/pic-'))).toBe(true);

    const localRes = await convertSourceDocument(source, settings, imageAssets, 'local', makeDeps());
    // rawBodyMarkdown 是 Turndown 原始输出，绝不写本地路径
    expect(localRes.rawBodyMarkdown).not.toContain('images/');
    expect(localRes.rawBodyMarkdown).toContain('https://cdn.example.com/pic-1.png');

    // 当前 markdown 中 ready 6 张为 images/ 路径，failed 2 张保留在线原 URL
    const localImgs = collectMarkdownImages(localRes.markdown);
    expect(localImgs).toHaveLength(8);
    const localPaths = localImgs.filter((r) => r.target.startsWith('images/')).map((r) => r.target);
    const onlineKept = localImgs.filter((r) => r.target.startsWith('https://')).map((r) => r.target);
    expect(localPaths).toHaveLength(6);
    expect(onlineKept).toHaveLength(2);
    expect(localPaths).toContain('images/img-001-abc.png');
    expect(onlineKept).toContain('https://cdn.example.com/pic-7.png');
    expect(onlineKept).toContain('https://cdn.example.com/pic-8.png');

    // local 模式漏斗 markdown 段仍准确统计到 8 张图片（预览 resolver 在渲染统计副本上替换 src，不改 Markdown 原文）
    expect(localRes.metrics.original.images).toBe(20);
    expect(localRes.metrics.source.images).toBe(8);
    expect(localRes.metrics.markdown.images).toBe(8);
    expect(localRes.markdown).toContain('](images/img-001-abc.png)');
    expect(localRes.markdown).not.toContain('/api/v1/resources/'); // previewUrl 绝不写进 Markdown 文本

    // metadataStyle=none 时 metadataBlock 与 metadataLength 为 0 且 markdown 与映射正文一致
    const noneSettings: ConversionSettings = { ...settings, metadataStyle: 'none' };
    const noneRes = await convertSourceDocument(source, noneSettings, imageAssets, 'local', makeDeps());
    expect(noneRes.metadataBlock).toBe('');
    expect(noneRes.metadataLength).toBe(0);
    expect(noneRes.markdown).toBe(noneRes.rawBodyMarkdown.replace(
      /https:\/\/cdn\.example\.com\/pic-[1-6]\.png/g,
      (m) => {
        const idx = Number(m.match(/pic-(\d)/)?.[1] || 0) - 1;
        return `images/img-00${idx + 1}-abc.png`;
      },
    ));
  });

  it('onPreviewSources 透传带 uid 完整源 HTML 与同源 convertedSourceHtml，支持 domHostFactory 注入与 signal 取消传播', async () => {
    const html = `<html><body><main><article><h1>预览透传</h1><p>${'正文内容足够长保证智能正文提取成功并验证预览回调与工厂注入。'.repeat(4)}</p></article></main></body></html>`;
    let captured: { convertedSourceHtml: string; sourceHtmlWithUids: string } | null = null;
    let factoryCalls = 0;
    const deps = makeDeps({
      domHost: undefined,
      domHostFactory: () => {
        factoryCalls++;
        return createMemoryDomHost(document);
      },
      onPreviewSources: (payload) => {
        captured = payload;
      },
    });

    const result = await convertSourceDocument(makeSource(html), createDefaultSettings(), [], 'online', deps);
    expect(factoryCalls).toBe(1);
    expect(captured).not.toBeNull();
    expect(captured!.convertedSourceHtml.length).toBeGreaterThan(0);
    expect(captured!.sourceHtmlWithUids).toContain('data-w2m-uid=');
    expect(captured!.convertedSourceHtml).not.toContain('data-w2m-uid');
    expect(ConversionResultSchema.parse(result)).toBeTruthy();

    // signal 已取消时 runPipeline 抛 AbortError
    const ac = new AbortController();
    ac.abort();
    await expect(
      convertSourceDocument(makeSource(html), createDefaultSettings(), [], 'online', makeDeps({ signal: ac.signal })),
    ).rejects.toMatchObject({ name: 'AbortError' });
  });

  it('onProgress 阶段回调按流水线顺序触发，resource 类型图片资产 sourceRef 可用于本地映射', async () => {
    const stages: string[] = [];
    const rid = '9'.repeat(32);
    const resources: EmbeddedResource[] = [
      {
        resourceId: rid,
        kind: 'image',
        refs: ['pic-local.png'],
        resolvedUrl: null,
        previewUrl: `/api/v1/resources/${rid}`,
        mimeType: 'image/png',
        byteSize: 100,
      },
    ];
    const html = `<html><body><main><article><h1>包内图片</h1><p>${'正文内容用于让包内相对图片经流水线保留并进入图片映射测试。'.repeat(4)}</p><img src="pic-local.png" alt="包内图"></article></main></body></html>`;
    const settings: ConversionSettings = { ...createDefaultSettings(), contentMode: 'raw-full' };
    const src = makeSource(html, { baseUrl: '', inputUrl: null, resources });

    // raw-full 无 baseUrl 时 Step 7 保留相对 src，图片资产匹配 resource refs
    const rawRes = await convertSourceDocument(src, settings, [], 'online', makeDeps({ onProgress: (s) => stages.push(s) }));
    expect(stages).toEqual(['step0', 'step1', 'step2', 'step3', 'step4', 'step5', 'step6', 'step7', 'step8']);
    const asset = buildImageAssetsFromMarkdown({
      markdown: rawRes.rawBodyMarkdown,
      baseUrl: '',
      resources,
    }).assets[0];
    expect(asset).toBeTruthy();
    expect(asset.sourceRef.type).toBe('resource');
    expect(asset.sourceRef.key).toBe(rid);

    const readyAsset: ImageAsset = {
      ...asset,
      status: 'ready',
      localPath: 'images/img-001-res.png',
      previewUrl: `/api/v1/resources/${rid}`,
    };
    const localRes = await convertSourceDocument(src, settings, [readyAsset], 'local', makeDeps());
    expect(localRes.markdown).toContain('images/img-001-res.png');
  });
});
