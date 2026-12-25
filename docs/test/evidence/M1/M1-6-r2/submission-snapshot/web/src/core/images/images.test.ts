import { describe, expect, it } from 'vitest';
import { ImageAssetSchema, ImageSourceRefSchema } from '../../types/models';
import { ImageBatchResponseSchema } from '../../types/api';
import type { ImageBatchResponse, ImageItemResult } from '../../types/api';
import {
  buildImageAssetsFromMarkdown,
  createImagePreviewResolver,
  dataUriStore,
  clearAllDataUriStore,
  getDataUri,
  mergeImageResults,
  putDataUri,
  toImageDownloadItem,
} from './assetMap';
import {
  collectMarkdownImages,
  mapImageTargetsForMode,
  removeFailedImageTargets,
  replaceImageTargets,
} from './markdownTokens';

function makeReadyItem(clientKey: string, fileName: string, overrides: Partial<ImageItemResult> = {}): ImageItemResult {
  const resourceId = (Math.abs(hashCode(clientKey + fileName)) + 1).toString(16).padStart(32, '0').slice(0, 32);
  return {
    clientKey,
    status: 'ready',
    fileName,
    relativePath: `images/${fileName}`,
    mimeType: 'image/png',
    ext: '.png',
    byteSize: 2048,
    resourceId,
    previewUrl: `/api/v1/resources/${resourceId}`,
    fromCache: false,
    error: null,
    ...overrides,
  };
}

function makeFailedItem(clientKey: string, code = 'HTTP_403', message = '防盗链拒绝'): ImageItemResult {
  return {
    clientKey: clientKey,
    status: 'failed',
    fileName: null,
    relativePath: null,
    mimeType: null,
    ext: null,
    byteSize: 0,
    resourceId: null,
    previewUrl: null,
    fromCache: false,
    error: { code, message, details: {} },
  };
}

function makeBatch(items: ImageItemResult[]): ImageBatchResponse {
  const ready = items.filter((i) => i.status === 'ready').length;
  const failed = items.filter((i) => i.status === 'failed').length;
  return ImageBatchResponseSchema.parse({
    batchId: 'c'.repeat(32),
    items,
    summary: { total: items.length, ready, failed, skipped: 0 },
  });
}

function hashCode(s: string): number {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0;
  return h;
}

describe('T-015 图片映射、词法替换与批次合并', () => {
  it('步骤6 T-041：包内图被绝对化为 resolvedUrl 仍归 resource 且 local 零外网映射；无在线地址 originalUrl 为 "" 且 online 保留原引用', () => {
    const rid = 'a'.repeat(32);
    const resolvedUrl = 'https://blog.example.com/posts/pic-a.png';
    const resources = [
      { resourceId: rid, kind: 'image' as const, refs: ['./pic-a.png', 'pic-a.png'], resolvedUrl, previewUrl: `/api/v1/resources/${rid}`, mimeType: 'image/png', byteSize: 100 },
    ];
    const mdOnline = '![A](' + resolvedUrl + ')';
    const built = buildImageAssetsFromMarkdown({ markdown: mdOnline, baseUrl: 'https://blog.example.com/posts/page', resources });
    expect(built.assets[0].sourceRef).toEqual({ type: 'resource', key: rid });
    expect(built.assets[0].originalUrl).toBe(resolvedUrl);
    expect(toImageDownloadItem(built.assets[0])).toEqual({ clientKey: built.assets[0].imageId, sourceType: 'resource', sourceResourceId: rid });

    const rid2 = 'b'.repeat(32);
    const res2 = [{ resourceId: rid2, kind: 'image' as const, refs: ['assets/pic-b.png'], resolvedUrl: null, previewUrl: `/api/v1/resources/${rid2}`, mimeType: 'image/png', byteSize: 80 }];
    const b2 = buildImageAssetsFromMarkdown({ markdown: '![B](./assets/pic-b.png)', baseUrl: '', resources: res2 });
    expect(b2.assets[0].sourceRef).toEqual({ type: 'resource', key: rid2 });
    expect(b2.assets[0].originalUrl).toBe('');
    const onlineMapped = mapImageTargetsForMode('![B](./assets/pic-b.png)', b2.assets, 'online');
    expect(onlineMapped).toBe('![B](./assets/pic-b.png)');
    expect(onlineMapped).not.toContain('/api/v1/resources/');
  });

  it('ImageSourceRef 严格用 key（无 ref），data 旁表可存取，mergeImageResults 按乱序 clientKey 回填全部 12 字段', () => {
    clearAllDataUriStore();
    const dataUri = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==';
    const resourceId = '1'.repeat(32);

    const md = `![在线A](https://example.com/a.png) ![内嵌B](${dataUri}) ![包内C](./pics/c.png)`;
    const { assets } = buildImageAssetsFromMarkdown({
      markdown: md,
      baseUrl: '',
      resources: [
        {
          resourceId,
          kind: 'image',
          refs: ['./pics/c.png'],
          resolvedUrl: 'https://origin.example.com/c.png',
          previewUrl: `/api/v1/resources/${resourceId}`,
          mimeType: 'image/png',
          byteSize: 500,
        },
      ],
    });

    expect(assets).toHaveLength(3);
    for (const a of assets) {
      expect(Object.keys(a).sort()).toEqual([
        'byteSize', 'errorCode', 'errorMessage', 'ext', 'imageId', 'localPath',
        'mimeType', 'originalUrl', 'previewUrl', 'resourceId', 'sourceRef', 'status',
      ]);
      ImageAssetSchema.parse(a);
      ImageSourceRefSchema.parse(a.sourceRef);
      expect('ref' in a.sourceRef).toBe(false);
      expect(a.status).toBe('pending');
      expect(a.localPath).toBeNull();
    }

    const dataAsset = assets.find((a) => a.sourceRef.type === 'data')!;
    expect(dataAsset.originalUrl).toBe('');
    expect(getDataUri(dataAsset.sourceRef.key)).toBe(dataUri);
    expect(dataUriStore.size).toBe(1);

    const resAsset = assets.find((a) => a.sourceRef.type === 'resource')!;
    expect(resAsset.sourceRef.key).toBe(resourceId);
    expect(resAsset.originalUrl).toBe('https://origin.example.com/c.png');

    // 乱序批次返回：[C ready, A failed, B ready]（与 assets 顺序完全不同）
    const batch = makeBatch([
      makeReadyItem(resAsset.imageId, 'img-003-ccc.png'),
      makeFailedItem(assets[0].imageId, 'HTTP_403', '返回非图片内容，可能被防盗链拦截'),
      makeReadyItem(dataAsset.imageId, 'img-002-bbb.png', { mimeType: 'image/png', ext: '.png' }),
    ]);
    const merged = mergeImageResults(assets, batch);

    expect(merged.map((m) => m.imageId)).toEqual(assets.map((a) => a.imageId)); // 原数组顺序保持

    const m0 = merged[0];
    expect(m0.imageId).toBe(assets[0].imageId);
    expect(m0.status).toBe('failed');
    expect(m0.localPath).toBeNull();
    expect(m0.originalUrl).toBe('https://example.com/a.png');
    expect(m0.errorCode).toBe('HTTP_403');
    expect(m0.errorMessage).toBe('返回非图片内容，可能被防盗链拦截');
    expect(m0.byteSize).toBe(0);

    const m1 = merged[1];
    expect(m1.status).toBe('ready');
    expect(m1.localPath).toBe('images/img-002-bbb.png');
    expect(m1.originalUrl).toBe(''); // data 原引用保持 originalUrl 空字符串不变
    expect(m1.previewUrl).toMatch(/^\/api\/v1\/resources\/[0-9a-f]{32}$/);
    expect(m1.resourceId).toMatch(/^[0-9a-f]{32}$/);
    expect(m1.byteSize).toBe(2048);
    expect(m1.errorCode).toBeNull();
    expect(m1.errorMessage).toBeNull();

    const m2 = merged[2];
    expect(m2.localPath).toBe('images/img-003-ccc.png');
    expect(m2.originalUrl).toBe('https://origin.example.com/c.png'); // originalUrl 未被覆盖

    for (const m of merged) ImageAssetSchema.parse(m);
  });

  it('P0-9 用例 3：5 处重复 URL 去重共用同一 localPath，两个同名不同 URL 各自独立 localPath 不覆盖', () => {
    const urlA = 'https://cdn.example.com/shared.png';
    const urlB = 'https://site-one.example.com/image.png';
    const urlC = 'https://site-two.example.com/image.png';
    const parts = Array.from({ length: 5 }, () => `![重复](${urlA})`).concat([`![一](${urlB})`, `![二](${urlC})`]);
    const md = parts.join('\n\n');

    const built = buildImageAssetsFromMarkdown({ markdown: md });
    expect(built.assets).toHaveLength(3); // 3 个唯一 URL → 3 个资产，下载时只提交 3 项

    const items = built.assets.map(toImageDownloadItem);
    expect(items.every((i) => i !== null)).toBe(true);
    expect(items.map((i) => i!.url)).toEqual([urlA, urlB, urlC]);

    const batch = makeBatch([
      makeReadyItem(built.assets[2].imageId, 'img-003-c3c3c3.png'),
      makeReadyItem(built.assets[0].imageId, 'img-001-a1a1a1.png'),
      makeReadyItem(built.assets[1].imageId, 'img-002-b2b2b2.png'),
    ]);
    const merged = mergeImageResults(built.assets, batch);
    const localMd = mapImageTargetsForMode(md, merged, 'local', { targetAliases: built.targetAliases });

    const refs = collectMarkdownImages(localMd);
    expect(refs).toHaveLength(7);
    for (let i = 0; i < 5; i++) expect(refs[i].target).toBe('images/img-001-a1a1a1.png');
    expect(refs[5].target).toBe('images/img-002-b2b2b2.png');
    expect(refs[6].target).toBe('images/img-003-c3c3c3.png');
  });

  it('P0-9 用例 8 与 P0-7 用例 10：双向切换无损、只 ready 写本地路径、手改文字不变、代码块与行内代码零误伤', () => {
    const u1 = 'https://example.com/one.png';
    const u2 = 'https://example.com/two.png';
    const u3 = 'https://example.com/three.png';
    const md = [
      '# 标题',
      '',
      `正文引用 ![图1](${u1} "图1标题") 与 ![图2](${u2})，第三张 ![图3](${u3})。`,
      '',
      '用户手动修改的文字保持不变 👍（含普通文字 ![](https://example.com/in-text.png) 也不在代码里的才是图片）。',
      '',
      '```python',
      '# 代码块里的示例字符串绝不能改：',
      `print("![code](${u1})")`,
      '```',
      '',
      '    缩进代码块 ![](https://example.com/indented.png)',
      '',
      '行内代码 `![inline](https://example.com/inline.png)` 也不改，还有转义 \\![escaped](https://example.com/esc.png)。',
    ].join('\n');

    const built = buildImageAssetsFromMarkdown({ markdown: md });
    // 去重后 u1/u2/u3/正文 in-text/行内? 行内代码与转义被跳过！in-text 在普通段落里属于真实图片 token
    const urls = built.assets.map((a) => a.originalUrl);
    expect(urls).toContain(u1);
    expect(urls).toContain(u2);
    expect(urls).toContain(u3);
    expect(urls).not.toContain('https://example.com/inline.png');
    expect(urls).not.toContain('https://example.com/indented.png');
    expect(urls).not.toContain('https://example.com/esc.png');

    // 只让 u1 和 u2 ready，u3 failed
    const merged = mergeImageResults(built.assets, makeBatch([
      makeReadyItem(built.assets.find((a) => a.originalUrl === u1)!.imageId, 'img-001-one.png'),
      makeReadyItem(built.assets.find((a) => a.originalUrl === u2)!.imageId, 'img-002-two.png'),
      makeFailedItem(built.assets.find((a) => a.originalUrl === u3)!.imageId, 'TIMEOUT', '超时'),
    ]));

    const localMd = mapImageTargetsForMode(md, merged, 'local', { targetAliases: built.targetAliases });
    expect(localMd).toContain(`![图1](images/img-001-one.png "图1标题")`); // title 原样保留
    expect(localMd).toContain('![图2](images/img-002-two.png)');
    expect(localMd).toContain(`![图3](${u3})`); // failed 保持原在线 URL
    expect(localMd).not.toContain('images/img-003');

    // 代码块、缩进代码、行内代码、转义文本逐字保留
    expect(localMd).toContain('```python\n# 代码块里的示例字符串绝不能改：\nprint("![code](' + u1 + ')")\n```');
    expect(localMd).toContain('    缩进代码块 ![](https://example.com/indented.png)');
    expect(localMd).toContain('`![inline](https://example.com/inline.png)`');
    expect(localMd).toContain('\\![escaped](https://example.com/esc.png)');

    // 模拟用户在 local 模式下手动修改正文后切回 online：只还原图片 token，手改文字逐字保留
    const manualLocalMd = localMd.replace('用户手动修改的文字保持不变 👍', '用户**刚刚又改了一遍**的正文文字！');
    const backOnline = mapImageTargetsForMode(manualLocalMd, merged, 'online', { targetAliases: built.targetAliases });
    expect(backOnline).toContain('用户**刚刚又改了一遍**的正文文字！');
    expect(backOnline).toContain(`![图1](${u1} "图1标题")`);
    expect(backOnline).toContain(`![图2](${u2})`);
    expect(backOnline).not.toContain('](images/');
    expect(backOnline).toContain('```python\n# 代码块里的示例字符串绝不能改：\nprint("![code](' + u1 + ')")\n```');

    // 重下返回新 localPath 时基于旧 localPath 也能映射到新 localPath
    const reMerged = mergeImageResults(merged, makeBatch([
      makeReadyItem(merged[0].imageId, 'img-101-renamed.png'),
    ]));
    const afterRedownload = mapImageTargetsForMode(manualLocalMd, reMerged, 'local', { oldAssets: merged, targetAliases: built.targetAliases });
    expect(afterRedownload).toContain('![图1](images/img-101-renamed.png "图1标题")');
    expect(afterRedownload).not.toContain('images/img-001-one.png');

    // 移除失败图片引用：返回 removedCount 且只移除 failed 图片 token
    const removed = removeFailedImageTargets(manualLocalMd, reMerged);
    expect(removed.removedCount).toBe(1);
    expect(removed.markdown).not.toContain('![图3]');
    expect(removed.markdown).not.toContain(`](${u3})`);
    expect(removed.markdown).toContain('```python\n# 代码块里的示例字符串绝不能改：');
  });

  it('replaceImageTargets 复杂边界：alt 嵌套方括号、<含空格目标>、括号 URL、含 title、引号 title、转义括号逐字保留非目标部分', () => {
    const src = '![嵌套 [括号] 与 \\] 转义](https://example.com/a(b)c.png "标题 (带括号)") 与 ![尖括号](<https://example.com/has space.png> \'单引号标题\')';
    const seen: Array<[string, string]> = [];
    const out = replaceImageTargets(src, (t, alt) => {
      seen.push([t, alt]);
      return `https://cdn.example.com/${encodeURIComponent(alt.slice(0, 2))}`;
    });
    expect(seen).toHaveLength(2);
    expect(seen[0][0]).toBe('https://example.com/a(b)c.png');
    expect(seen[1][0]).toBe('https://example.com/has space.png');
    expect(out).toContain('"标题 (带括号)"');
    expect(out).toContain("'单引号标题'");
    expect(out.startsWith('![嵌套 [括号] 与 \\] 转义](')).toBe(true);
    expect(out.endsWith(')')).toBe(true);

    // 尖括号目标与无尖括号目标含空格的新地址不重复包 <>
    const angleOut = replaceImageTargets('![a](<old path.png> "t") 与 ![b](old2.png)', (t) =>
      t === 'old path.png' ? 'new path.png' : 'another path.png',
    );
    expect(angleOut).toBe('![a](<new path.png> "t") 与 ![b](<another path.png>)');

    // data: 图片在 local/online 双向切换中还原原 data URI
    const dataUri = 'data:image/gif;base64,R0lGODlhAQABAIAAAP///////ywAAAAAAQABAAACAkQBADs=';
    const built = buildImageAssetsFromMarkdown({ markdown: `![像素](${dataUri})` });
    expect(built.assets[0].sourceRef.type).toBe('data');
    const dataReady = mergeImageResults(built.assets, makeBatch([makeReadyItem(built.assets[0].imageId, 'img-001-px.gif', { mimeType: 'image/gif', ext: '.gif' })]));
    const loc = mapImageTargetsForMode(`![像素](${dataUri})`, dataReady, 'local', { targetAliases: built.targetAliases });
    expect(loc).toBe(`![像素](${dataReady[0].localPath})`);
    const back = mapImageTargetsForMode(loc, dataReady, 'online', { targetAliases: built.targetAliases });
    expect(back).toBe(`![像素](${dataUri})`);
  });

  it('超过 200 去重图片截取前 200 并产 IMAGE_CANDIDATES_TRUNCATED 警告，toImageDownloadItem 三类型契约与 previewUrl 不进 Markdown', () => {
    const lines = Array.from({ length: 205 }, (_, i) => `![图${i}](https://example.com/p${i}.png)`).join('\n');
    const built = buildImageAssetsFromMarkdown({ markdown: lines });
    expect(built.totalCandidates).toBe(205);
    expect(built.assets).toHaveLength(200);
    expect(built.warnings).toHaveLength(1);
    expect(built.warnings[0].code).toBe('IMAGE_CANDIDATES_TRUNCATED');
    expect(built.warnings[0].message).toContain('205');
    expect(built.warnings[0].message).toContain('200');

    // 预览映射只改预览 src 不改 Markdown
    const readyOne = mergeImageResults(built.assets.slice(0, 2), makeBatch([makeReadyItem(built.assets[0].imageId, 'img-001-p0.png')]));
    const resolvePreview = createImagePreviewResolver(readyOne);
    expect(resolvePreview(readyOne[0].localPath!)).toBe(readyOne[0].previewUrl);
    expect(resolvePreview('images/unknown.png')).toBe('images/unknown.png');

    const dataKey = putDataUri('data:image/png;base64,AAAA');
    expect(toImageDownloadItem({ ...built.assets[0], sourceRef: { type: 'data', key: dataKey } })).toEqual({
      clientKey: built.assets[0].imageId,
      sourceType: 'data',
      dataUri: 'data:image/png;base64,AAAA',
    });
    expect(toImageDownloadItem({ ...built.assets[0], sourceRef: { type: 'resource', key: 'f'.repeat(32) } })).toEqual({
      clientKey: built.assets[0].imageId,
      sourceType: 'resource',
      sourceResourceId: 'f'.repeat(32),
    });
    expect(toImageDownloadItem({ ...built.assets[0], sourceRef: { type: 'url', key: 'not-a-valid-url' } })).toBeNull();
  });

  it('北极星防死链回归（T-019 发现）：曾 ready 写入 images/ 的资产重试失败后回退 originalUrl 不残留旧 localPath', () => {
    const u = 'https://img.example.com/retry-target.png';
    const built = buildImageAssetsFromMarkdown({ markdown: `![重试图](${u})` });
    const readyAssets = mergeImageResults(built.assets, makeBatch([makeReadyItem(built.assets[0].imageId, 'img-001-oldpath.png')]));
    const localMd = mapImageTargetsForMode(built.assets.length ? `![重试图](${u})` : '', readyAssets, 'local', {
      targetAliases: built.targetAliases,
    });
    expect(localMd).toBe('![重试图](images/img-001-oldpath.png)');

    // 重试返回失败：mergeImageResults 清空 localPath 并将 status 置 failed
    const afterFail = mergeImageResults(readyAssets, makeBatch([makeFailedItem(built.assets[0].imageId, 'UPSTREAM_TIMEOUT', '重试超时')]));
    expect(afterFail[0].status).toBe('failed');
    expect(afterFail[0].localPath).toBeNull();

    const mappedAfterFail = mapImageTargetsForMode(localMd, afterFail, 'local', {
      oldAssets: readyAssets,
      targetAliases: built.targetAliases,
    });
    expect(mappedAfterFail).toBe(`![重试图](${u})`);
    expect(mappedAfterFail).not.toContain('images/img-001-oldpath.png');
  });

  it('assetMap 与 markdownTokens 源码不含 as ImageAsset 强转', () => {
    // 用动态 import node:fs 保持 node 环境可用
    return Promise.all([import('node:fs'), import('node:path')]).then(([fs, path]) => {
      for (const f of ['assetMap.ts', 'markdownTokens.ts']) {
        const s = fs.readFileSync(path.join(process.cwd(), 'src', 'core', 'images', f), 'utf8');
        expect(s).not.toContain('as ImageAsset');
      }
    });
  });
});
