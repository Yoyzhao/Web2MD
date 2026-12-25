// @vitest-environment jsdom
import { describe, expect, it } from 'vitest';
import { createInitialSessionState, sessionReducer } from './sessionReducer';
import type { SessionState } from './sessionReducer';
import type {
  ConversionResult,
  ConversionSettings,
  ImageAsset,
  SourceDocument,
} from '../types/models';
import type { ImageBatchResponse, ImageItemResult } from '../types/api';
import { buildMetadataBlock } from '../core/metadata/frontmatter';
import { makeQualityWarning } from '../types/models';

const URL_IMG_1 = 'https://img.example.com/one.png';
const URL_IMG_2 = 'https://img.example.com/two.png';

function makeSource(documentId = 'doc-1'): SourceDocument {
  return {
    sourceType: 'url',
    documentId,
    inputUrl: 'https://example.com/post/1',
    fileName: null,
    baseUrl: 'https://example.com/post/1',
    title: '测试文章标题',
    html: '<!DOCTYPE html><html><body><article><h1>测试文章标题</h1><p>正文内容</p></article></body></html>',
    charset: 'utf-8',
    warnings: [],
    resources: [],
    resourceSetId: null,
  };
}

function makePendingAsset(imageId: string, url: string): ImageAsset {
  return {
    imageId,
    originalUrl: url,
    sourceRef: { type: 'url', key: url },
    localPath: null,
    status: 'pending',
    mimeType: null,
    ext: null,
    byteSize: 0,
    resourceId: null,
    previewUrl: null,
    errorCode: null,
    errorMessage: null,
  };
}

function makeInitialResult(settings: ConversionSettings, body?: string): ConversionResult {
  const sourceMeta = {
    title: '测试文章标题',
    source: 'https://example.com/post/1',
    author: null,
    published: null,
    created: '2026-12-25',
  };
  const rawBody =
    body ??
    [
      '## 正文第一节',
      '',
      '这是一段足够长度的正文内容，用于验证图片映射与手改保护逻辑不会互相覆盖。',
      '',
      `![图一](${URL_IMG_1})`,
      '',
      `![图二](${URL_IMG_2})`,
      '',
    ].join('\n');
  const metadataBlock = buildMetadataBlock(sourceMeta, settings.metadataStyle);
  return {
    rawBodyMarkdown: rawBody,
    metadataBlock,
    metadataLength: metadataBlock.length,
    markdown: metadataBlock + rawBody,
    isDirty: false,
    metrics: {
      original: { images: 2, tables: 0, codeBlocks: 0, headings: 1, textChars: 100 },
      source: { images: 2, tables: 0, codeBlocks: 0, headings: 1, textChars: 100 },
      markdown: { images: 2, tables: 0, codeBlocks: 0, headings: 1, textChars: 90 },
      pipelineMs: 10,
      turndownMs: 5,
      totalMs: 15,
    },
    removedRegions: [],
    sourceMeta,
    warnings: [],
  };
}

function makeReadyState(): SessionState {
  let s = createInitialSessionState();
  const source = makeSource();
  const assets = [makePendingAsset('img-one', URL_IMG_1), makePendingAsset('img-two', URL_IMG_2)];
  s = sessionReducer(s, {
    type: 'sourceLoaded',
    source,
    result: makeInitialResult(s.settings),
    imageAssets: assets,
    imageTargetAliases: { [URL_IMG_1]: 'img-one', [URL_IMG_2]: 'img-two' },
    convertedSourceHtml: '<article><h1>测试文章标题</h1></article>',
    sourcePreviewHtml: '<article data-w2m-uid="1001"><h1>测试文章标题</h1></article>',
    requestSeq: 1,
    batchSeq: 1,
    computeSeq: 1,
  });
  return s;
}

function makeReadyBatchItem(clientKey: string, fileName: string, byteSize = 2048): ImageItemResult {
  return {
    clientKey,
    status: 'ready',
    fileName,
    relativePath: `images/${fileName}`,
    mimeType: 'image/png',
    ext: 'png',
    byteSize,
    resourceId: 'a'.repeat(32),
    previewUrl: `/api/v1/resources/${'a'.repeat(32)}`,
    fromCache: false,
    error: null,
  };
}

function makeBatchResponse(items: ImageItemResult[]): ImageBatchResponse {
  const ready = items.filter((i) => i.status === 'ready').length;
  return {
    batchId: 'b'.repeat(32),
    items,
    summary: { total: items.length, ready, failed: items.length - ready, skipped: 0 },
  };
}

function deepFreeze<T>(value: T): T {
  if (value && typeof value === 'object' && !Object.isFrozen(value)) {
    Object.freeze(value);
    for (const v of Object.values(value as Record<string, unknown>)) {
      if (v && typeof v === 'object') deepFreeze(v);
    }
  }
  return value;
}

describe('sessionReducer 纯状态机（T-018）', () => {
  it('manualBackup 只在顶层，ConversionResult 严格 9 字段且无旧散文别名变量名', () => {
    let s = makeReadyState();
    expect(s.manualBackup).toBeNull();
    s = sessionReducer(s, { type: 'markdownEdited', markdown: s.result!.markdown + '\n\n手改一行' });
    expect(s.manualBackup).toBeNull();
    expect(s.result!.isDirty).toBe(true);
    expect(Object.keys(s.result!).sort()).toEqual(
      ['isDirty', 'markdown', 'metadataBlock', 'metadataLength', 'metrics', 'rawBodyMarkdown', 'removedRegions', 'sourceMeta', 'warnings'].sort(),
    );
    expect('manualBackup' in s.result!).toBe(false);

    const forbiddenAlias = 'pending' + 'PointCommit';
    expect(forbiddenAlias in s).toBe(false);
    expect(forbiddenAlias in s.pointSelect).toBe(false);
    expect(JSON.stringify(s)).not.toContain(forbiddenAlias);
  });

  it('P0-7 用例 8：markdownEdited → metadataStyleChanged 只精准替换文首 [0, metadataLength)，正文手改逐字保留且 isDirty 不变', () => {
    let s = makeReadyState();
    const originalBodySuffix = s.result!.markdown.slice(s.result!.metadataLength);
    const editedSuffix = originalBodySuffix + '\n\n【手改补充段落：这段文字绝不能被出处切换覆盖】\n';
    s = sessionReducer(s, { type: 'markdownEdited', value: s.result!.metadataBlock + editedSuffix });
    expect(s.result!.isDirty).toBe(true);

    const editedMarkdownBeforeSwitch = s.result!.markdown;
    s = sessionReducer(s, { type: 'metadataStyleChanged', metadataStyle: 'quote' });
    expect(s.settings.metadataStyle).toBe('quote');
    expect(s.result!.metadataBlock).toContain('> 原文：');
    expect(s.result!.metadataLength).toBe(s.result!.metadataBlock.length);
    expect(s.result!.markdown.slice(s.result!.metadataLength)).toBe(editedSuffix);
    expect(s.result!.markdown.slice(s.result!.metadataLength)).toContain('【手改补充段落：这段文字绝不能被出处切换覆盖】');
    expect(s.result!.isDirty).toBe(true);
    expect(s.manualBackup).toBeNull();
    expect(s.result!.markdown).not.toBe(editedMarkdownBeforeSwitch);

    s = sessionReducer(s, { type: 'metadataStyleChanged', metadataStyle: 'none' });
    expect(s.result!.metadataBlock).toBe('');
    expect(s.result!.metadataLength).toBe(0);
    expect(s.result!.markdown).toBe(editedSuffix);

    // settingsChanged 仅含 metadataStyle 时走同一精准替换快路径，不弹覆盖确认
    s = sessionReducer(s, { type: 'settingsChanged', patch: { metadataStyle: 'frontmatter' } });
    expect(s.settings.metadataStyle).toBe('frontmatter');
    expect(s.confirmDialog).toBeNull();
    expect(s.result!.markdown.slice(s.result!.metadataLength)).toBe(editedSuffix);
    // 往返 quote → none → frontmatter 后精确回到原出处块 + 手改后缀，证明后缀逐字未动
    expect(s.result!.markdown).toBe(editedMarkdownBeforeSwitch);
    expect(s.result!.isDirty).toBe(true);
  });

  it('imageBatchCompleted 按 clientKey 乱序归并并原子写 token：手改文字、代码块与 isDirty 保留，rawBodyMarkdown 不变', () => {
    let s = makeReadyState();
    s = sessionReducer(s, { type: 'imageModeChanged', imageMode: 'local' });
    const dirtyText =
      s.result!.markdown +
      `\n\n用户手改句：保留我。\n\n\`\`\`markdown\n![代码里的示例图](${URL_IMG_1})\n\`\`\`\n`;
    s = sessionReducer(s, { type: 'markdownEdited', markdown: dirtyText });
    const rawBefore = s.result!.rawBodyMarkdown;

    // 返回顺序故意 [img-two, img-one] 反序，验证 clientKey 匹配而非位置匹配
    const batch = makeBatchResponse([
      makeReadyBatchItem('img-two', 'img-002-bbbbbb.png'),
      makeReadyBatchItem('img-one', 'img-001-aaaaaa.png'),
    ]);
    s = sessionReducer(s, {
      type: 'imageBatchCompleted',
      documentId: 'doc-1',
      batchSeq: 1,
      response: batch,
      done: 2,
      total: 2,
      finished: true,
    });

    expect(s.result!.markdown).toContain('![图一](images/img-001-aaaaaa.png)');
    expect(s.result!.markdown).toContain('![图二](images/img-002-bbbbbb.png)');
    expect(s.result!.markdown).toContain('![图一](images/img-001-aaaaaa.png)\n\n![图二](images/img-002-bbbbbb.png)');
    expect(s.result!.markdown).toContain('用户手改句：保留我。');
    expect(s.result!.markdown).toContain(`\`\`\`markdown\n![代码里的示例图](${URL_IMG_1})\n\`\`\``);
    expect(s.result!.isDirty).toBe(true);
    expect(s.result!.rawBodyMarkdown).toBe(rawBefore);
    expect(s.manualBackup).toBeNull();
    // 代码围栏内的 ![...] 不计入真实 <img> 图片数，只有图一/图二 2 张
    expect(s.result!.metrics.markdown.images).toBe(2);

    for (const a of s.imageAssets) {
      expect(a.status).toBe('ready');
      expect(a.localPath).toMatch(/^images\//);
    }
    expect(s.imageDownload.running).toBe(false);
  });

  it('过期 documentId / batchSeq 回执一律丢弃，不改动状态引用', () => {
    const s = makeReadyState();
    const batch = makeBatchResponse([makeReadyBatchItem('img-one', 'img-old.png')]);
    const r1 = sessionReducer(s, {
      type: 'imageBatchCompleted',
      documentId: 'doc-old',
      batchSeq: 1,
      response: batch,
    });
    expect(r1).toBe(s);
    const r2 = sessionReducer(s, {
      type: 'imageBatchCompleted',
      documentId: 'doc-1',
      batchSeq: 999,
      response: batch,
    });
    expect(r2).toBe(s);

    const c1 = sessionReducer(s, {
      type: 'recomputeCompleted',
      documentId: 'doc-1',
      computeSeq: 999,
      result: { ...makeInitialResult(s.settings), rawBodyMarkdown: '过期正文' },
    });
    expect(c1).toBe(s);
  });

  it('P0-9 双向无损切换：imageModeChanged 只改图片 token，保留手改文字与 isDirty', () => {
    let s = makeReadyState();
    const batch = makeBatchResponse([
      makeReadyBatchItem('img-one', 'img-001-aaaaaa.png'),
      makeReadyBatchItem('img-two', 'img-002-bbbbbb.png'),
    ]);
    s = sessionReducer(s, { type: 'imageBatchCompleted', documentId: 'doc-1', batchSeq: 1, response: batch });
    s = sessionReducer(s, {
      type: 'markdownEdited',
      markdown: s.result!.markdown + '\n\n切换模式期间的手改说明',
    });
    const rawBefore = s.result!.rawBodyMarkdown;

    s = sessionReducer(s, { type: 'imageModeChanged', imageMode: 'local' });
    expect(s.imageMode).toBe('local');
    expect(s.result!.markdown).toContain('![图一](images/img-001-aaaaaa.png)');
    expect(s.result!.markdown).toContain('切换模式期间的手改说明');
    expect(s.result!.isDirty).toBe(true);

    s = sessionReducer(s, { type: 'imageModeChanged', imageMode: 'online' });
    expect(s.imageMode).toBe('online');
    expect(s.result!.markdown).toContain(`![图一](${URL_IMG_1})`);
    expect(s.result!.markdown).not.toContain('images/img-001-aaaaaa.png');
    expect(s.result!.markdown).toContain('切换模式期间的手改说明');
    expect(s.result!.isDirty).toBe(true);
    expect(s.result!.rawBodyMarkdown).toBe(rawBefore);
  });

  it('P0-9 重置规则：resetMarkdown 恢复当前配置转换结果并保留 local 已 ready 图片映射，isDirty=false 且清 manualBackup', () => {
    let s = makeReadyState();
    const batch = makeBatchResponse([makeReadyBatchItem('img-one', 'img-001-aaaaaa.png')]);
    s = sessionReducer(s, { type: 'imageBatchCompleted', documentId: 'doc-1', batchSeq: 1, response: batch });
    s = sessionReducer(s, { type: 'imageModeChanged', imageMode: 'local' });
    s = sessionReducer(s, { type: 'markdownEdited', markdown: '手改完全替换的正文' });
    s = sessionReducer(s, {
      type: 'confirmDialogConfirmed',
    }); // 无弹窗时无影响
    s = sessionReducer(s, { type: 'requestPointCommit', draft: { includeSelector: '#x' } }); // dirty → 打开弹窗
    s = sessionReducer(s, { type: 'confirmPendingPoint' });
    expect(s.manualBackup).toBe('手改完全替换的正文');

    s = sessionReducer(s, { type: 'markdownEdited', markdown: '再次手改覆盖' });
    s = sessionReducer(s, { type: 'resetMarkdown' });
    expect(s.result!.isDirty).toBe(false);
    expect(s.manualBackup).toBeNull();
    expect(s.result!.markdown).toContain('这是一段足够长度的正文内容');
    expect(s.result!.markdown).toContain('![图一](images/img-001-aaaaaa.png)');
    // img-two 未 ready，保持在线 URL
    expect(s.result!.markdown).toContain(`![图二](${URL_IMG_2})`);
  });

  it('P0-10 用例 4/6：非 dirty 点选立即生效；dirty 取消零变化、确认写顶层 manualBackup 并应用草稿', () => {
    let s = makeReadyState();
    s = sessionReducer(s, {
      type: 'settingsChanged',
      patch: { customCssSelectors: ['.my-hide'], pickedExcludeStack: ['.ad-1', '.ad-2'] },
    });
    expect(s.settings.pickedExcludeStack).toEqual(['.ad-1', '.ad-2']);

    // 非 dirty 锁定正文：立即生效，保留排除栈与手输 CSS
    s = sessionReducer(s, {
      type: 'requestPointCommit',
      draft: { includeSelector: '#article-main', includeTargetUid: '1001', pickedExcludeStack: ['.ad-1', '.ad-2'] },
    });
    expect(s.settings.includeSelector).toBe('#article-main');
    expect(s.settings.includeTargetUid).toBe('1001');
    expect(s.pointSelect.pendingPointDraft).toBeNull();

    const beforeDirtyMd = s.result!.markdown + '\n\n这是用户辛苦手改的正文段落';
    s = sessionReducer(s, { type: 'markdownEdited', markdown: beforeDirtyMd });
    const settingsSnapshot = JSON.stringify(s.settings);

    // dirty 下撤销排除：只写草稿，已生效设置与 markdown 完全不变
    s = sessionReducer(s, { type: 'undoPointExclude' });
    expect(s.settings.pickedExcludeStack).toEqual(['.ad-1', '.ad-2']);
    expect(s.result!.markdown).toBe(beforeDirtyMd);
    expect(s.result!.isDirty).toBe(true);
    expect(s.manualBackup).toBeNull();
    expect(s.pointSelect.pendingPointDraft).toEqual({
      includeSelector: '#article-main',
      includeTargetUid: '1001',
      pickedExcludeStack: ['.ad-1'],
    });
    expect(Object.keys(s.pointSelect.pendingPointDraft!).sort()).toEqual([
      'includeSelector',
      'includeTargetUid',
      'pickedExcludeStack',
    ]);
    expect(s.confirmDialog?.type).toBe('point-commit');

    // 取消：草稿清空，零副作用
    s = sessionReducer(s, { type: 'cancelPendingPoint' });
    expect(s.pointSelect.pendingPointDraft).toBeNull();
    expect(s.confirmDialog).toBeNull();
    expect(JSON.stringify(s.settings)).toBe(settingsSnapshot);
    expect(s.result!.markdown).toBe(beforeDirtyMd);
    expect(s.result!.isDirty).toBe(true);
    expect(s.manualBackup).toBeNull();

    // dirty 下 chip ×（removePointExcludeAt）后确认：存顶层 manualBackup、应用草稿、isDirty=false
    s = sessionReducer(s, { type: 'removePointExcludeAt', index: 0 });
    expect(s.settings.pickedExcludeStack).toEqual(['.ad-1', '.ad-2']);
    s = sessionReducer(s, { type: 'confirmPendingPoint' });
    expect(s.manualBackup).toBe(beforeDirtyMd);
    expect('manualBackup' in s.result!).toBe(false);
    expect(s.settings.pickedExcludeStack).toEqual(['.ad-2']);
    expect(s.settings.customCssSelectors).toEqual(['.my-hide']);
    expect(s.settings.includeSelector).toBe('#article-main');
    expect(s.result!.isDirty).toBe(false);
    expect(s.pointSelect.pendingPointDraft).toBeNull();
    expect(s.confirmDialog).toBeNull();

    // 恢复手改备份入口
    s = sessionReducer(s, { type: 'restoreManualBackup' });
    expect(s.result!.markdown).toBe(beforeDirtyMd);
    expect(s.result!.isDirty).toBe(true);
  });

  it('P0-10 用例 4：resetPointAll 清三项点选字段但保留 customCssSelectors；undo/chip 空栈保护', () => {
    let s = makeReadyState();
    s = sessionReducer(s, {
      type: 'settingsChanged',
      patch: {
        includeSelector: '#lock-me',
        includeTargetUid: '1005',
        pickedExcludeStack: ['.p1'],
        customCssSelectors: ['.custom-a', '.custom-b'],
      },
    });
    s = sessionReducer(s, { type: 'resetPointAll' });
    expect(s.settings.includeSelector).toBe('');
    expect(s.settings.includeTargetUid).toBeNull();
    expect(s.settings.pickedExcludeStack).toEqual([]);
    expect(s.settings.customCssSelectors).toEqual(['.custom-a', '.custom-b']);

    // 空栈撤销幂等不变
    const same = sessionReducer(s, { type: 'undoPointExclude' });
    expect(same).toBe(s);

    // dirty 下 resetPointAll 取消保留全部，确认保留 customCssSelectors
    s = sessionReducer(s, {
      type: 'settingsChanged',
      patch: { includeSelector: '#lock-2', includeTargetUid: '1009', pickedExcludeStack: ['.p9'] },
    });
    s = sessionReducer(s, { type: 'markdownEdited', markdown: s.result!.markdown + ' dirty' });
    s = sessionReducer(s, { type: 'resetPointAll' });
    expect(s.settings.includeSelector).toBe('#lock-2');
    s = sessionReducer(s, { type: 'confirmDialogClosed' });
    expect(s.settings.pickedExcludeStack).toEqual(['.p9']);
    s = sessionReducer(s, { type: 'resetPointAll' });
    s = sessionReducer(s, { type: 'confirmDialogConfirmed' });
    expect(s.settings.includeSelector).toBe('');
    expect(s.settings.includeTargetUid).toBeNull();
    expect(s.settings.pickedExcludeStack).toEqual([]);
    expect(s.settings.customCssSelectors).toEqual(['.custom-a', '.custom-b']);
  });

  it('P0-10 用例 6：sourceLoaded 清空全部 4 个选择器字段、manualBackup、isDirty 与旧通知，并拒绝旧文档回执', () => {
    let s = makeReadyState();
    s = sessionReducer(s, {
      type: 'settingsChanged',
      patch: {
        includeSelector: '#old',
        includeTargetUid: '1001',
        pickedExcludeStack: ['.old-ex'],
        customCssSelectors: ['.old-css'],
      },
    });
    s = sessionReducer(s, { type: 'markdownEdited', markdown: '旧文档手改' });
    s = sessionReducer(s, {
      type: 'loadFailed',
      requestSeq: 1,
      error: { status: 502, code: 'UPSTREAM_HTTP_ERROR', message: '上游 403', details: { upstreamStatus: 403 }, requestId: 'r-old' },
    });
    expect(s.warnings.some((w) => w.key === 'http:UPSTREAM_HTTP_ERROR')).toBe(true);
    expect(s.result!.markdown).toBe('旧文档手改'); // 错误不清空上次结果

    const nextSource: SourceDocument = {
      ...makeSource('doc-2'),
      warnings: [{ code: 'NON_UTF8_CONVERTED', message: '已按 gb18030 解码并转换为 UTF-8', details: { charset: 'gb18030' } }],
    };
    const nextResult = {
      ...makeInitialResult(s.settings, '新文档干净正文'),
      warnings: [makeQualityWarning('SMART_FALLBACK', '未识别到明确单一正文，已按全文去噪转换')],
    };
    s = sessionReducer(s, {
      type: 'sourceLoaded',
      source: nextSource,
      result: nextResult,
      imageAssets: [],
      requestSeq: 2,
      computeSeq: 2,
      batchSeq: 2,
    });

    expect(s.source!.documentId).toBe('doc-2');
    expect(s.settings.includeSelector).toBe('');
    expect(s.settings.includeTargetUid).toBeNull();
    expect(s.settings.pickedExcludeStack).toEqual([]);
    expect(s.settings.customCssSelectors).toEqual([]);
    expect(s.manualBackup).toBeNull();
    expect(s.result!.isDirty).toBe(false);
    expect(s.imageAssets).toEqual([]);
    expect(s.confirmDialog).toBeNull();
    expect(s.warnings.some((w) => w.key === 'http:UPSTREAM_HTTP_ERROR')).toBe(false);
    expect(s.warnings.some((w) => w.key === 'fetch:NON_UTF8_CONVERTED')).toBe(true);
    expect(s.warnings.some((w) => w.key === 'quality:SMART_FALLBACK')).toBe(true);

    // 旧文档迟到的重算与图片批次均不生效
    const afterStale = sessionReducer(s, {
      type: 'recomputeCompleted',
      documentId: 'doc-1',
      computeSeq: 2,
      result: makeInitialResult(s.settings, '旧文档迟到重算结果'),
    });
    expect(afterStale).toBe(s);
  });

  it('重算与 dirty 设置确认：computeSeq 守卫、quality 警告同步清理且不误删 http 错误、dirty 取消回滚', () => {
    let s = makeReadyState();
    // 先放入一条 http 错误与一条 quality 警告
    s = sessionReducer(s, {
      type: 'loadFailed',
      error: { status: 502, code: 'NON_HTML_RESPONSE', message: 'PDF', details: {}, requestId: null },
    });
    s = sessionReducer(s, {
      type: 'recomputeCompleted',
      documentId: 'doc-1',
      computeSeq: 1,
      result: {
        ...makeInitialResult(s.settings, '智能回退正文'),
        warnings: [makeQualityWarning('SMART_FALLBACK', '未识别到明确单一正文，已按全文去噪转换')],
      },
    });
    expect(s.warnings.some((w) => w.key === 'quality:SMART_FALLBACK')).toBe(true);
    expect(s.warnings.some((w) => w.key === 'http:NON_HTML_RESPONSE')).toBe(true);

    // 非 dirty 重算成功：quality 警告与最新 result.warnings 同步（SMART_FALLBACK 消失），http 错误保留
    s = sessionReducer(s, {
      type: 'recomputeStarted',
      documentId: 'doc-1',
      computeSeq: 2,
    });
    s = sessionReducer(s, {
      type: 'recomputeCompleted',
      documentId: 'doc-1',
      computeSeq: 2,
      result: makeInitialResult(s.settings, '切换三档后的新正文'),
    });
    expect(s.result!.markdown).toContain('切换三档后的新正文');
    expect(s.warnings.some((w) => w.key === 'quality:SMART_FALLBACK')).toBe(false);
    expect(s.warnings.some((w) => w.key === 'http:NON_HTML_RESPONSE')).toBe(true);

    // 重算过程中用户手改：迟到重算结果不覆盖手改
    s = sessionReducer(s, { type: 'recomputeStarted', documentId: 'doc-1', computeSeq: 3 });
    s = sessionReducer(s, { type: 'markdownEdited', markdown: '重算飞行期间的新手改' });
    s = sessionReducer(s, {
      type: 'recomputeCompleted',
      documentId: 'doc-1',
      computeSeq: 3,
      result: makeInitialResult(s.settings, '飞行期间算完的正文'),
    });
    expect(s.result!.markdown).toBe('重算飞行期间的新手改');
    expect(s.result!.isDirty).toBe(true);

    // dirty 下 settingsChanged：不立即改 settings，只弹确认；取消则控件值与手改完全不变
    s = sessionReducer(s, { type: 'settingsChanged', patch: { bulletListMarker: '*' } });
    expect(s.settings.bulletListMarker).toBe('-');
    expect(s.confirmDialog?.type).toBe('reconvert');
    s = sessionReducer(s, { type: 'confirmDialogClosed' });
    expect(s.settings.bulletListMarker).toBe('-');
    expect(s.result!.markdown).toBe('重算飞行期间的新手改');
    expect(s.result!.isDirty).toBe(true);
    expect(s.manualBackup).toBeNull();

    // dirty 下确认重转：备份旧手改、应用参数并标 custom、isDirty=false
    s = sessionReducer(s, { type: 'settingsChanged', patch: { bulletListMarker: '*', contentMode: 'denoised-full', includeSelector: '', includeTargetUid: null } });
    s = sessionReducer(s, { type: 'confirmReconvert' });
    expect(s.settings.bulletListMarker).toBe('*');
    expect(s.settings.preset).toBe('custom');
    expect(s.settings.contentMode).toBe('denoised-full');
    expect(s.manualBackup).toBe('重算飞行期间的新手改');
    expect(s.result!.isDirty).toBe(false);
  });

  it('图片批次取消提示逐字等于契约固定文案，X 等于当前 ready 数，失败移除走 manualBackup 可撤销', () => {
    let s = makeReadyState();
    s = sessionReducer(s, { type: 'imageModeChanged', imageMode: 'local' });
    const batch = makeBatchResponse([makeReadyBatchItem('img-one', 'img-001-aaaaaa.png')]);
    s = sessionReducer(s, { type: 'imageBatchCompleted', documentId: 'doc-1', batchSeq: 1, response: batch, finished: false });
    s = sessionReducer(s, { type: 'imagesMarkedDownloading', imageIds: ['img-two'] });
    s = sessionReducer(s, { type: 'imageBatchCancelled' });
    expect(s.imageDownload.message).toBe('已取消：成功 1 项已引用本地文件，其余保留在线链接，可点重试继续');
    expect(s.imageDownload.cancelled).toBe(true);
    expect(s.imageDownload.running).toBe(false);
    expect(s.result!.markdown).toContain('![图一](images/img-001-aaaaaa.png)');
    expect(s.result!.markdown).toContain(`![图二](${URL_IMG_2})`);

    // img-two 标记失败 → 请求移除弹确认 → 确认移除 → 从 manualBackup 撤销
    s = sessionReducer(s, {
      type: 'imageBatchCompleted',
      documentId: 'doc-1',
      batchSeq: 1,
      response: makeBatchResponse([
        {
          clientKey: 'img-two',
          status: 'failed',
          fileName: null,
          relativePath: null,
          mimeType: null,
          ext: null,
          byteSize: 0,
          resourceId: null,
          previewUrl: null,
          fromCache: false,
          error: { code: 'UPSTREAM_HTTP_ERROR', message: '403', details: {} },
        },
      ]),
      finished: true,
    });
    const beforeRemove = s.result!.markdown;
    s = sessionReducer(s, { type: 'requestRemoveFailedImages' });
    expect(s.confirmDialog?.type).toBe('remove-failed-images');
    expect(s.result!.markdown).toBe(beforeRemove);
    s = sessionReducer(s, { type: 'confirmDialogConfirmed' });
    expect(s.confirmDialog).toBeNull();
    expect(s.result!.markdown).not.toContain(`![图二](${URL_IMG_2})`);
    expect(s.result!.markdown).toContain('![图一](images/img-001-aaaaaa.png)');
    expect(s.manualBackup).toBe(beforeRemove);
    s = sessionReducer(s, { type: 'restoreManualBackup' });
    expect(s.result!.markdown).toBe(beforeRemove);
  });

  it('点选模式进入/退出清理状态机与幂等性，uiChanged 夹紧 splitRatio，prefsLoaded 只合并 28 白名单键', () => {
    let s = makeReadyState();
    s = sessionReducer(s, { type: 'uiChanged', patch: { onlyInScope: true, splitRatio: 0.95 } });
    expect(s.ui.splitRatio).toBe(0.8);
    s = sessionReducer(s, { type: 'enterPointSelect' });
    expect(s.pointSelect.active).toBe(true);
    expect(s.pointSelect.subMode).toBe('include');
    expect(s.pointSelect.savedOnlyInScope).toBe(true);
    expect(s.ui.leftView).toBe('preview');

    // dirty 下打开点选确认弹窗后再退出点选：幂等清理草稿与弹窗
    s = sessionReducer(s, { type: 'markdownEdited', markdown: 'dirty' });
    s = sessionReducer(s, { type: 'requestPointCommit', draft: { includeSelector: '#p' } });
    expect(s.pointSelect.pendingPointDraft).not.toBeNull();
    s = sessionReducer(s, { type: 'exitPointSelect' });
    expect(s.pointSelect.active).toBe(false);
    expect(s.pointSelect.pendingPointDraft).toBeNull();
    expect(s.confirmDialog).toBeNull();
    expect(s.settings.includeSelector).toBe('');

    // 非点选态再次 exitPointSelect 仍幂等清理残留草稿（此时 result.isDirty 仍为 true）
    s = sessionReducer(s, { type: 'requestPointCommit', draft: { includeSelector: '#p2' } });
    expect(s.pointSelect.pendingPointDraft).not.toBeNull();
    s = sessionReducer(s, { type: 'exitPointSelect' });
    expect(s.pointSelect.pendingPointDraft).toBeNull();

    s = sessionReducer(s, {
      type: 'prefsLoaded',
      prefs: { bulletListMarker: '+', splitRatio: 0.4, leftView: 'source' },
    });
    expect(s.settings.bulletListMarker).toBe('+');
    expect(s.ui.splitRatio).toBe(0.4);
    expect(s.ui.leftView).toBe('source');
  });

  it('纯函数不可变测试：深度冻结 state 后连续派发全部核心 action 不抛错且不修改原对象', () => {
    const frozen = deepFreeze(makeReadyState());
    const actions = [
      { type: 'markdownEdited', markdown: '冻结测试手改' },
      { type: 'metadataStyleChanged', metadataStyle: 'quote' },
      { type: 'requestPointCommit', draft: { includeSelector: '#frozen' } },
      { type: 'cancelPendingPoint' },
      { type: 'undoPointExclude' },
      { type: 'resetPointAll' },
      { type: 'imageModeChanged', imageMode: 'local' },
      { type: 'imageBatchCancelled' },
      { type: 'resetMarkdown' },
      { type: 'uiChanged', patch: { rightView: 'preview' } },
    ] as const;

    let cur: SessionState = frozen;
    for (const a of actions) {
      cur = sessionReducer(cur, a as Parameters<typeof sessionReducer>[1]);
    }
    expect(frozen.result!.isDirty).toBe(false);
    expect(frozen.imageMode).toBe('online');
    expect(frozen.settings.includeSelector).toBe('');
    expect(cur.ui.rightView).toBe('preview');
  });
});
