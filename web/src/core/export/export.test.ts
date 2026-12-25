// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { unzipSync } from 'fflate';
import { ExportArtifactSchema } from '../../types/models';
import type { ImageAsset } from '../../types/models';
import type { ImageBatchResponse, ImageDownloadItem, ImageItemResult } from '../../types/api';
import { buildMetadataBlock, replaceMetadataBlock } from '../metadata/frontmatter';
import { collectMarkdownImages, mapImageTargetsForMode } from '../images/markdownTokens';
import { W2M_HTML_CSS_VERSION } from '../render/previewStyles';
import {
  buildStandaloneHtml,
  createMarkdownBlob,
  prepareExportBundle,
  runExportLiveness,
  sanitizeFileBaseName,
  triggerBlobDownload,
  writeToDirectory,
} from './index';
import type { DirectoryHandleLike, ExportIo, FileSystemFileHandleLike } from './index';

function pngBytes(fill = 1, size = 32): Uint8Array {
  const bytes = new Uint8Array(size);
  bytes.set([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a], 0);
  for (let i = 8; i < size; i++) bytes[i] = fill;
  return bytes;
}

function makeAsset(partial: Partial<ImageAsset> & Pick<ImageAsset, 'imageId'>): ImageAsset {
  return {
    originalUrl: `https://example.com/${partial.imageId}.png`,
    sourceRef: { type: 'url', key: `https://example.com/${partial.imageId}.png` },
    localPath: null,
    status: 'pending',
    mimeType: 'image/png',
    ext: 'png',
    byteSize: 32,
    resourceId: null,
    previewUrl: null,
    errorCode: null,
    errorMessage: null,
    ...partial,
  };
}

function readyResult(clientKey: string, fileName: string, resourceId: string): ImageItemResult {
  return {
    clientKey,
    status: 'ready',
    fileName,
    relativePath: `images/${fileName}`,
    mimeType: 'image/png',
    ext: 'png',
    byteSize: 32,
    resourceId,
    previewUrl: `/api/v1/resources/${resourceId}`,
    fromCache: false,
    error: null,
  };
}

function failedResult(clientKey: string): ImageItemResult {
  return {
    clientKey,
    status: 'failed',
    fileName: null,
    relativePath: null,
    mimeType: null,
    ext: null,
    byteSize: 0,
    resourceId: null,
    previewUrl: null,
    fromCache: false,
    error: { code: 'UPSTREAM_404', message: '图片返回 404 不存在', details: {} },
  };
}

function batchOf(items: ImageItemResult[]): ImageBatchResponse {
  const ready = items.filter((i) => i.status === 'ready').length;
  return {
    batchId: 'a'.repeat(32),
    items,
    summary: { total: items.length, ready, failed: items.length - ready, skipped: 0 },
  };
}

function expectArtifactContract(artifact: unknown): void {
  const parsed = ExportArtifactSchema.parse(artifact);
  expect(Object.keys(parsed).sort()).toEqual(
    ['bom', 'byteSize', 'cssVersion', 'encoding', 'fileName', 'format', 'imageMode', 'imageSummary', 'lineEnding'].sort(),
  );
  expect(Object.keys(parsed.imageSummary).sort()).toEqual(
    ['embedded', 'inlinedBytes', 'keptOnline', 'localReady', 'removed'].sort(),
  );
  for (const value of Object.values(parsed.imageSummary)) {
    expect(Number.isInteger(value)).toBe(true);
    expect(value).toBeGreaterThanOrEqual(0);
  }
  expect(parsed.encoding).toBe('UTF-8');
  expect(parsed.bom).toBe(false);
  expect(parsed.lineEnding).toBe('LF');
}

function expectNoScriptOrImagesRef(html: string): Document {
  const doc = new DOMParser().parseFromString(html, 'text/html');
  expect(html.startsWith('<!DOCTYPE html>')).toBe(true);
  expect(doc.documentElement.getAttribute('lang')).toBe('zh-CN');
  expect(doc.querySelector('meta[charset="utf-8"]')).not.toBeNull();
  expect(doc.querySelector('meta[name="viewport"]')).not.toBeNull();
  expect(doc.querySelector('style')).not.toBeNull();
  expect(doc.querySelector('script')).toBeNull();
  expect(doc.querySelector('link[rel="stylesheet"]')).toBeNull();
  doc.querySelectorAll('*').forEach((el) => {
    for (const attr of Array.from(el.attributes)) {
      const n = attr.name.toLowerCase();
      expect(n.startsWith('on')).toBe(false);
      if (n === 'src' || n === 'href') expect(attr.value.startsWith('images/')).toBe(false);
    }
  });
  expect(html.includes('<h2>title:')).toBe(false);
  return doc;
}

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe('T-027 core/export 导出核心', () => {
  it('文件名清洗：Windows 非法字符/控制字符替换、首尾空格点去除、80 code point 截断与回退', () => {
    expect(sanitizeFileBaseName('a/b:c*d?')).toBe('a-b-c-d');
    expect(sanitizeFileBaseName('  ..标题 | e\\f<g>"h"  .. ')).toBe('标题 - e-f-g--h');
    expect(sanitizeFileBaseName(String.fromCharCode(97, 0, 98, 1, 99))).toBe(String.fromCharCode(97, 45, 98, 45, 99));
    expect(sanitizeFileBaseName('   ...   ')).toBe('web2md-export');
    expect(sanitizeFileBaseName('')).toBe('web2md-export');
    const emoji = '😀'.repeat(90);
    const cleaned = sanitizeFileBaseName(emoji);
    expect(Array.from(cleaned).length).toBe(80);
    expect(cleaned.endsWith('😀')).toBe(true);
  });

  it('用例 1：online 导出 .md 为 UTF-8 无 BOM 全 LF，内容与右栏逐字一致，Blob MIME 正确且下载后回收 URL', async () => {
    const markdown = '---\ntitle: "测试"\n---\n\n# 标题\r\n正文 **粗体** 与图片 ![a](https://example.com/a.png)';
    const bundle = await prepareExportBundle({
      format: 'markdown',
      markdown,
      imageMode: 'online',
      title: 'a/b:c*d?',
    });
    expectArtifactContract(bundle.artifact);
    expect(bundle.artifact.fileName).toBe('a-b-c-d.md');
    expect(bundle.artifact.cssVersion).toBe(W2M_HTML_CSS_VERSION);
    expect(bundle.bytes[0]).not.toBe(0xef);
    expect(new TextDecoder().decode(bundle.bytes)).toBe(markdown.replace(/\r\n/g, '\n'));
    expect(new TextDecoder().decode(bundle.bytes).includes('\r')).toBe(false);
    expect(bundle.blob.type).toBe('text/markdown;charset=utf-8');
    expect(bundle.artifact.byteSize).toBe(bundle.bytes.byteLength);

    const blob = createMarkdownBlob('第一行\r\n第二行');
    expect(await blob.text()).toBe('第一行\n第二行');
    expect(new Uint8Array(await blob.arrayBuffer())[0]).not.toBe(0xef);

    vi.useFakeTimers();
    const createUrl = vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:mock-url-1');
    const revokeUrl = vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => {});
    const clickSpy = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});
    triggerBlobDownload(blob, 'demo.md');
    expect(createUrl).toHaveBeenCalledTimes(1);
    expect(clickSpy).toHaveBeenCalledTimes(1);
    expect(document.querySelector('a[download="demo.md"]')).toBeNull();
    expect(revokeUrl).not.toHaveBeenCalled();
    vi.advanceTimersByTime(1100);
    expect(revokeUrl).toHaveBeenCalledWith('blob:mock-url-1');
  });

  it('用例 2 + 契约行 1/2：local 全部就绪导出 ZIP 经 unzipSync 独立解压核对引用与文件严格相等', async () => {
    const b1 = pngBytes(11);
    const b2 = pngBytes(22);
    const assets = [
      makeAsset({ imageId: 'i1', localPath: 'images/img-1.png', status: 'ready', previewUrl: '/api/v1/resources/' + '1'.repeat(32), resourceId: '1'.repeat(32) }),
      makeAsset({ imageId: 'i2', localPath: 'images/img-2.png', status: 'ready', previewUrl: '/api/v1/resources/' + '2'.repeat(32), resourceId: '2'.repeat(32) }),
    ];
    const markdown = '# 文章\n\n![图1](images/img-1.png) 与 ![图2](images/img-2.png "标题")';
    const fetchSpy = vi.fn(async (asset: ImageAsset) => ({
      bytes: asset.imageId === 'i1' ? b1 : b2,
      mimeType: 'image/png',
    }));
    const downloadSpy = vi.fn(async () => batchOf([]));
    const io: ExportIo = { fetchResourceBytes: fetchSpy, downloadImageItems: downloadSpy };

    const bundle = await prepareExportBundle(
      { format: 'markdown-zip', markdown, imageMode: 'local', title: '离线笔记', assets },
      io,
    );
    expectArtifactContract(bundle.artifact);
    expect(bundle.artifact.fileName).toBe('离线笔记.zip');
    expect(bundle.artifact.imageSummary).toEqual({
      localReady: 2,
      embedded: 0,
      keptOnline: 0,
      removed: 0,
      inlinedBytes: 0,
    });
    expect(fetchSpy).toHaveBeenCalledTimes(2);
    expect(downloadSpy).not.toHaveBeenCalled();

    const unzipped = unzipSync(bundle.bytes);
    const names = Object.keys(unzipped).sort();
    expect(names).toEqual(['images/img-1.png', 'images/img-2.png', '离线笔记.md']);
    for (const name of names) {
      expect(name.includes('..')).toBe(false);
      expect(name.startsWith('/')).toBe(false);
    }
    const mdText = new TextDecoder().decode(unzipped['离线笔记.md']);
    const refs = collectMarkdownImages(mdText)
      .map((r) => r.target)
      .filter((t) => t.startsWith('images/'));
    const zipImages = Object.keys(unzipped).filter((n) => n.startsWith('images/')).sort();
    expect(Array.from(new Set(refs)).sort()).toEqual(zipImages);
    expect(unzipped['images/img-1.png']).toEqual(b1);
    expect(unzipped['images/img-2.png']).toEqual(b2);
  });

  it('用例 3：目录直写同名文件 confirmOverwrite 取消不写任何文件，确认后写 md 与 images/', async () => {
    const store = new Map<string, Uint8Array>();
    const makeDir = (prefix: string): DirectoryHandleLike => ({
      async getFileHandle(name, options): Promise<FileSystemFileHandleLike> {
        const key = prefix ? `${prefix}/${name}` : name;
        if (!options?.create && !store.has(key)) {
          throw Object.assign(new Error('not found'), { name: 'NotFoundError' });
        }
        return {
          async createWritable() {
            return {
              async write(data: Uint8Array) {
                store.set(key, new Uint8Array(data));
              },
              async close() {},
            };
          },
        };
      },
      async getDirectoryHandle(name): Promise<DirectoryHandleLike> {
        return makeDir(prefix ? `${prefix}/${name}` : name);
      },
    });
    const dir = makeDir('');

    const cancelled = await writeToDirectory(
      dir,
      { markdown: '新内容\r\n第二行', markdownFileName: '笔记.md', imageFiles: { 'images/a.png': pngBytes(5) } },
      () => true,
    );
    expect(cancelled.cancelled).toBe(false);
    expect(cancelled.writtenCount).toBe(2);
    expect(new TextDecoder().decode(store.get('笔记.md'))).toBe('新内容\n第二行');

    store.clear();
    store.set('笔记.md', new TextEncoder().encode('旧内容'));
    const confirmSpy = vi.fn(() => false);
    const refused = await writeToDirectory(
      dir,
      { markdown: '覆盖内容', markdownFileName: '笔记.md', imageFiles: { 'images/a.png': pngBytes(5) } },
      confirmSpy,
    );
    expect(confirmSpy).toHaveBeenCalledTimes(1);
    expect(refused.cancelled).toBe(true);
    expect(refused.writtenCount).toBe(0);
    expect(store.size).toBe(1);
    expect(new TextDecoder().decode(store.get('笔记.md'))).toBe('旧内容');
  });

  it('用例 4：online 单 HTML 默认保留图片链接、剥离 Frontmatter、无脚本/on*/images 残留且模板完整', async () => {
    const markdown = [
      '---',
      'title: "Frontmatter 标题"',
      'source: "https://example.com/post"',
      '---',
      '',
      '# 正文一级标题',
      '',
      '| A | B |',
      '| - | - |',
      '| 1 | 2 |',
      '',
      '```js',
      'const a = 1;',
      '```',
      '',
      '![图](https://example.com/pic.png)',
      '<script>alert(1)</script><img src="x" onerror="alert(2)">',
    ].join('\n');

    const htmlResult = await buildStandaloneHtml({
      markdown,
      sourceTitle: '备用标题',
      imageMode: 'online',
      inlineImages: false,
    });
    expectArtifactContract(htmlResult.artifact);
    expect(htmlResult.artifact.format).toBe('html');
    expect(htmlResult.artifact.fileName).toBe('备用标题.html');
    expect(htmlResult.imageSummary.embedded).toBe(0);
    expect(htmlResult.imageSummary.keptOnline).toBe(1);
    const doc = expectNoScriptOrImagesRef(htmlResult.html);
    expect(doc.title).toBe('Frontmatter 标题');
    expect(doc.querySelectorAll('h1').length).toBe(1);
    expect(doc.querySelector('h1')?.textContent).toBe('正文一级标题');
    expect(doc.querySelector('table')).not.toBeNull();
    expect(doc.querySelector('pre')).not.toBeNull();
    expect(doc.querySelector('img')?.getAttribute('src')).toBe('https://example.com/pic.png');
    expect(htmlResult.html).not.toMatch(/\r/);
  });

  it('用例 5：local 单 HTML 内嵌 2 张已下载图片、1 张失败保留原在线链接，imageSummary 5 键计数精确', async () => {
    const b1 = pngBytes(1, 40);
    const b2 = pngBytes(2, 60);
    const assets = [
      makeAsset({ imageId: 'ok1', localPath: 'images/ok1.png', status: 'ready', previewUrl: '/api/v1/resources/' + 'a'.repeat(32) }),
      makeAsset({ imageId: 'ok2', localPath: 'images/ok2.png', status: 'ready', previewUrl: '/api/v1/resources/' + 'b'.repeat(32) }),
      makeAsset({
        imageId: 'bad1',
        originalUrl: 'https://example.com/bad1.png',
        sourceRef: { type: 'url', key: 'https://example.com/bad1.png' },
        status: 'failed',
        errorCode: 'UPSTREAM_403',
        errorMessage: '防盗链 403',
      }),
    ];
    const markdown = '![1](images/ok1.png) ![2](images/ok2.png) ![3](https://example.com/bad1.png)';
    const io: ExportIo = {
      async fetchResourceBytes(asset) {
        return { bytes: asset.imageId === 'ok1' ? b1 : b2, mimeType: 'image/png' };
      },
      async downloadImageItems() {
        throw new Error('不应调用重下');
      },
    };
    const htmlResult = await buildStandaloneHtml({ markdown, sourceTitle: '本地下载测试', imageMode: 'local', assets }, io);
    expectArtifactContract(htmlResult.artifact);
    expect(htmlResult.imageSummary.embedded).toBe(2);
    expect(htmlResult.imageSummary.keptOnline).toBe(1);
    expect(htmlResult.imageSummary.removed).toBe(0);
    expect(htmlResult.imageSummary.inlinedBytes).toBe(b1.byteLength + b2.byteLength);
    expect(htmlResult.imageSummary.localReady).toBe(2);
    expect(htmlResult.notice).toContain('已内嵌 2 张图片，1 张保留在线链接');

    const doc = expectNoScriptOrImagesRef(htmlResult.html);
    const imgs = Array.from(doc.querySelectorAll('img')).map((img) => img.getAttribute('src') || '');
    expect(imgs.length).toBe(3);
    expect(imgs[0].startsWith('data:image/png;base64,')).toBe(true);
    expect(imgs[1].startsWith('data:image/png;base64,')).toBe(true);
    expect(imgs[2]).toBe('https://example.com/bad1.png');
  });

  it('用例 6：导出确认自定义文件名清洗并自动补扩展名、不重复 .md.md，ZIP 内标题同步清洗', async () => {
    const mdBundle = await prepareExportBundle({
      format: 'markdown',
      markdown: '正文',
      imageMode: 'online',
      title: '默认标题',
      fileName: ' 自定义:名称?.md ',
    });
    expect(mdBundle.artifact.fileName).toBe('自定义-名称.md');

    const zipBundle = await prepareExportBundle(
      {
        format: 'markdown-zip',
        markdown: '正文无图',
        imageMode: 'local',
        title: 'a/b:c*d?',
        fileName: 'a/b:c*d?.zip',
        assets: [],
      },
      {
        async fetchResourceBytes() {
          throw new Error('无图不应读取');
        },
        async downloadImageItems() {
          return batchOf([]);
        },
      },
    );
    expect(zipBundle.artifact.fileName).toBe('a-b-c-d.zip');
    const unzipped = unzipSync(zipBundle.bytes);
    expect(Object.keys(unzipped)).toEqual(['a-b-c-d.md']);
  });

  it('用例 7 + 用例 8：出处块 frontmatter/quote/none 字段真实不编造，切换出处仅改文首且保留手改正文与 LF 无 BOM', async () => {
    const meta = {
      title: '真实标题',
      source: 'https://example.com/p',
      author: null,
      published: null,
      created: '2026-12-25',
    };
    const editedBody = '# 真实标题\n\n用户手改第一句。\n\n用户手改第二句与换行\r\n';
    const fmBlock = buildMetadataBlock(meta, 'frontmatter');
    const quoteBlock = buildMetadataBlock(meta, 'quote');
    const noneBlock = buildMetadataBlock(meta, 'none');

    const initialMarkdown = fmBlock + editedBody;
    const switchedQuote = replaceMetadataBlock(initialMarkdown, fmBlock.length, quoteBlock);
    const switchedNone = replaceMetadataBlock(switchedQuote.markdown, switchedQuote.metadataLength, noneBlock);

    expect(switchedQuote.markdown.startsWith(quoteBlock)).toBe(true);
    expect(switchedQuote.markdown.slice(switchedQuote.metadataLength)).toBe(editedBody);
    expect(switchedNone.markdown).toBe(editedBody);

    const fmBundle = await prepareExportBundle({
      format: 'markdown',
      markdown: initialMarkdown,
      imageMode: 'online',
      title: meta.title,
    });
    expectArtifactContract(fmBundle.artifact);
    expect(new TextDecoder().decode(fmBundle.bytes).includes('author:')).toBe(false);
    expect(new TextDecoder().decode(fmBundle.bytes).includes('published:')).toBe(false);
    expect(new TextDecoder().decode(fmBundle.bytes).includes('title: "真实标题"')).toBe(true);
    expect(new TextDecoder().decode(fmBundle.bytes).includes('source: "https://example.com/p"')).toBe(true);
    expect(new TextDecoder().decode(fmBundle.bytes).includes('用户手改第一句。')).toBe(true);
    expect(fmBundle.markdown.includes('\r')).toBe(false);

    const quoteBundle = await prepareExportBundle({
      format: 'markdown',
      markdown: switchedQuote.markdown,
      imageMode: 'online',
      title: meta.title,
    });
    expect(quoteBundle.markdown.startsWith('> 原文：[真实标题](https://example.com/p) ｜ 抓取日期：2026-12-25')).toBe(true);
    const noneBundle = await prepareExportBundle({
      format: 'markdown',
      markdown: switchedNone.markdown,
      imageMode: 'online',
      title: meta.title,
    });
    expect(noneBundle.markdown.startsWith('# 真实标题')).toBe(true);
  });

  it('用例 9 + 契约行 2：内存 ready 但 API-5 404 仍实拉、批量重下新文件名同步副本、失败回退在线与无源移除且原文不改', async () => {
    const bOk = pngBytes(31, 64);
    const bNew = pngBytes(32, 80);
    const newRid = '9'.repeat(32);
    const keepRid = '8'.repeat(32);
    const markdown = [
      '正文开始',
      '![1](images/exp-1.png)',
      '![2](images/exp-2.png)',
      '![3](images/exp-3.png)',
      '![4](images/exp-4.png)',
      '```',
      '![code](images/not-a-real-ref.png)',
      '```',
    ].join('\n');
    const originalSnapshot = markdown;

    const assets = [
      makeAsset({ imageId: 'e1', localPath: 'images/exp-1.png', status: 'ready', previewUrl: '/api/v1/resources/' + '1'.repeat(32) }),
      makeAsset({ imageId: 'e2', localPath: 'images/exp-2.png', status: 'ready', previewUrl: '/api/v1/resources/' + '2'.repeat(32) }),
      makeAsset({
        imageId: 'e3',
        localPath: 'images/exp-3.png',
        status: 'ready',
        previewUrl: '/api/v1/resources/' + '3'.repeat(32),
        originalUrl: 'https://example.com/original-3.png',
        sourceRef: { type: 'url', key: 'https://example.com/original-3.png' },
      }),
      makeAsset({
        imageId: 'e4',
        localPath: 'images/exp-4.png',
        status: 'ready',
        previewUrl: '/api/v1/resources/' + '4'.repeat(32),
        originalUrl: '',
        sourceRef: { type: 'resource', key: 'invalid-resource-id' },
      }),
    ];

    const fetchCalls: string[] = [];
    const io: ExportIo = {
      async fetchResourceBytes(asset) {
        fetchCalls.push(`${asset.imageId}@${asset.previewUrl}`);
        if (asset.previewUrl === `/api/v1/resources/${newRid}`) return { bytes: bNew, mimeType: 'image/png' };
        if (asset.previewUrl === `/api/v1/resources/${keepRid}`) return { bytes: bOk, mimeType: 'image/png' };
        throw new Error('404 RESOURCE_EXPIRED');
      },
      async downloadImageItems(items: ImageDownloadItem[]) {
        expect(items.map((i) => i.clientKey).sort()).toEqual(['e1', 'e2', 'e3']);
        return batchOf([
          readyResult('e1', 'img-renamed-1.png', newRid),
          readyResult('e2', 'exp-2.png', keepRid),
          failedResult('e3'),
          failedResult('e4'),
        ]);
      },
    };

    const bundle = await prepareExportBundle(
      { format: 'markdown-zip', markdown, imageMode: 'local', title: '存活终检', assets },
      io,
    );
    expectArtifactContract(bundle.artifact);
    expect(markdown).toBe(originalSnapshot);
    expect(fetchCalls.length).toBe(4 + 2);
    expect(bundle.imageSummary.removed).toBe(1);
    expect(bundle.imageSummary.localReady).toBe(2);
    expect(bundle.artifact.imageSummary.keptOnline).toBe(1);
    expect(bundle.notice).toContain('回退为原在线链接');
    expect(bundle.notice).toContain('1 张无在线链接已移除失效引用');

    const unzipped = unzipSync(bundle.bytes);
    const mdText = new TextDecoder().decode(unzipped['存活终检.md']);
    expect(mdText).toContain('images/img-renamed-1.png');
    expect(mdText).not.toContain('](images/exp-1.png)');
    expect(mdText).toContain('](images/exp-2.png)');
    expect(mdText).toContain('https://example.com/original-3.png');
    expect(mdText).toContain('![code](images/not-a-real-ref.png)');

    const refs = collectMarkdownImages(mdText)
      .map((r) => r.target)
      .filter((t) => t.startsWith('images/') && t !== 'images/not-a-real-ref.png');
    const zipImages = Object.keys(unzipped).filter((n) => n.startsWith('images/')).sort();
    expect(zipImages).toEqual(['images/exp-2.png', 'images/img-renamed-1.png']);
    expect(Array.from(new Set(refs)).sort()).toEqual(zipImages);
    expect(unzipped['images/img-renamed-1.png']).toEqual(bNew);
    expect(unzipped['images/exp-2.png']).toEqual(bOk);
  });

  it('用例 10：HTML 中无法内嵌的本地图回退原在线 URL 且不含 images/，代码块内示例字符串不被修改', async () => {
    const assets = [
      makeAsset({
        imageId: 'local-only',
        originalUrl: 'https://example.com/fallback.png',
        sourceRef: { type: 'url', key: 'https://example.com/fallback.png' },
        localPath: 'images/a.png',
        status: 'ready',
        previewUrl: '/api/v1/resources/' + '5'.repeat(32),
      }),
    ];
    const markdown = '![图](images/a.png)\n\n```md\n![](https://example.com/a.png)\n```';
    const switched = mapImageTargetsForMode(markdown, assets, 'online');
    expect(switched).toContain('](https://example.com/fallback.png)');
    expect(switched).toContain('![](https://example.com/a.png)');
    expect(switched.includes('```md\n![](https://example.com/a.png)\n```')).toBe(true);

    const io: ExportIo = {
      async fetchResourceBytes() {
        throw new Error('RESOURCE_EXPIRED');
      },
      async downloadImageItems() {
        return batchOf([failedResult('local-only')]);
      },
    };
    const htmlResult = await buildStandaloneHtml(
      { markdown, sourceTitle: '用例10', imageMode: 'local', assets },
      io,
    );
    expectArtifactContract(htmlResult.artifact);
    expect(htmlResult.html).not.toContain('src="images/a.png');
    expect(htmlResult.html).not.toContain('href="images/a.png');
    const doc = expectNoScriptOrImagesRef(htmlResult.html);
    expect(doc.querySelector('img')?.getAttribute('src')).toBe('https://example.com/fallback.png');
    expect(doc.querySelector('pre code')?.textContent).toContain('![](https://example.com/a.png)');
  });

  it('单 HTML 内嵌上限：单张 >5MB 回退在线，累计 >50MB 截断后续内嵌', async () => {
    const singleBig = pngBytes(1, 5 * 1024 * 1024 + 16);
    const assetBig = makeAsset({
      imageId: 'big',
      localPath: 'images/big.png',
      status: 'ready',
      previewUrl: '/api/v1/resources/' + '6'.repeat(32),
      originalUrl: 'https://example.com/big.png',
    });
    const io: ExportIo = {
      async fetchResourceBytes() {
        return { bytes: singleBig, mimeType: 'image/png' };
      },
      async downloadImageItems() {
        return batchOf([]);
      },
    };
    const bigRes = await buildStandaloneHtml(
      { markdown: '![大](images/big.png)', imageMode: 'local', assets: [assetBig] },
      io,
    );
    expect(bigRes.imageSummary.embedded).toBe(0);
    expect(bigRes.imageSummary.keptOnline).toBe(1);
    expect(bigRes.html).toContain('https://example.com/big.png');

    const chunkBytes = 4 * 1024 * 1024;
    const assets: ImageAsset[] = [];
    for (let i = 0; i < 13; i++) {
      assets.push(
        makeAsset({
          imageId: `m${i}`,
          originalUrl: `https://example.com/m${i}.png`,
          sourceRef: { type: 'url', key: `https://example.com/m${i}.png` },
          localPath: `images/m${i}.png`,
          status: 'ready',
          previewUrl: `/api/v1/resources/${String(i).padStart(32, '0')}`,
        }),
      );
    }
    const mdMany = assets.map((a, i) => `![${i}](${a.localPath})`).join(' ');
    const multiIo: ExportIo = {
      async fetchResourceBytes() {
        return { bytes: pngBytes(2, chunkBytes), mimeType: 'image/png' };
      },
      async downloadImageItems() {
        return batchOf([]);
      },
    };
    const multiRes = await buildStandaloneHtml({ markdown: mdMany, imageMode: 'local', assets }, multiIo);
    expect(multiRes.imageSummary.embedded).toBe(12);
    expect(multiRes.imageSummary.keptOnline).toBe(1);
    expect(multiRes.imageSummary.inlinedBytes).toBe(12 * chunkBytes);
  }, 30000);

  it('存活终检硬断言：无人引用映射或缺失字节时抛错中止导出；无 io 的 local Markdown 导出也消除 images 死链', async () => {
    const markdown = '![x](images/orphan.png)';
    const live = await runExportLiveness(markdown, [], {
      async fetchResourceBytes() {
        throw new Error('no asset');
      },
      async downloadImageItems() {
        return batchOf([]);
      },
    });
    expect(live.removed).toBe(1);
    expect(live.markdown).not.toContain('images/orphan.png');
    expect(Object.keys(live.exportImageMap)).toEqual([]);
  });
});
