// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createSessionController } from './sessionController';
import type { ControllerDeps, SessionController } from './sessionController';
import { createInitialSessionState, sessionReducer } from './sessionReducer';
import type { SessionAction, SessionState } from './sessionReducer';
import type { StorageLike } from './prefs';
import type { ApiAdapter } from '../api/types';
import { ApiError } from '../api/client';
import type {
  FetchRequest,
  FetchResponse,
  FileParseResponse,
  HealthResponse,
  ImageBatchResponse,
  ImageItemResult,
  ImageDownloadRequest,
  EmbeddedResource,
} from '../types/api';
import type { ConversionResult, ConversionSettings, SourceDocument } from '../types/models';
import { buildMetadataBlock } from '../core/metadata/frontmatter';
import { clearAllDataUriStore } from '../core/images/imageDataStore';
import { SAMPLE_ARTICLE_CODE_TABLE } from '../core/samples';

class MemoryStorage implements StorageLike {
  readonly map = new Map<string, string>();
  getItem(k: string): string | null {
    return this.map.get(k) ?? null;
  }
  setItem(k: string, v: string): void {
    this.map.set(k, v);
  }
  removeItem(k: string): void {
    this.map.delete(k);
  }
}

interface Deferred<T> {
  promise: Promise<T>;
  resolve: (v: T) => void;
  reject: (e: unknown) => void;
}

function deferred<T>(): Deferred<T> {
  let resolve!: (v: T) => void;
  let reject!: (e: unknown) => void;
  const promise = new Promise<T>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

function abortError(): ApiError {
  return new ApiError({ status: 0, code: 'CLIENT_ABORTED', message: '已取消本次请求', requestId: null });
}

function listenAbortReject(signal: AbortSignal | undefined, rej: (e: unknown) => void): void {
  if (!signal) return;
  if (signal.aborted) {
    rej(abortError());
    return;
  }
  signal.addEventListener('abort', () => rej(abortError()), { once: true });
}

function makeFetchResp(url: string, title = '抓取网页标题'): FetchResponse {
  return {
    html: `<!DOCTYPE html><html><head><meta charset="utf-8"><title>${title}</title></head><body><article><h1>${title}</h1><p>抓取正文内容足够长用于本地转换测试。</p></article></body></html>`,
    baseUrl: url,
    finalUrl: url,
    title,
    charset: 'utf-8',
    sourceType: 'url',
    warnings: [],
  };
}

function makeFileResp(name: string, resources: EmbeddedResource[] = []): FileParseResponse {
  return {
    sourceType: 'html',
    html: `<!DOCTYPE html><html><body><article><h1>${name}</h1><p>文件正文段落</p></article></body></html>`,
    baseUrl: '',
    title: name,
    charset: 'utf-8',
    warnings: [],
    resourceSetId: 'f'.repeat(32),
    resources,
  };
}

function extractBodyText(html: string): string {
  try {
    const doc = new DOMParser().parseFromString(html, 'text/html');
    return (doc.body.textContent || '').replace(/\s+/g, ' ').trim();
  } catch {
    return '';
  }
}

function defaultConvertResult(source: SourceDocument, settings: ConversionSettings, body?: string): ConversionResult {
  const sourceMeta = {
    title: source.title || '网页标题',
    source: source.baseUrl || null,
    author: null,
    published: null,
    created: '2026-12-25',
  };
  const textFromHtml = extractBodyText(source.html) || '默认正文内容';
  const rawBody = body ?? `## ${source.title || '正文标题'}\n\n${textFromHtml}。这是来自 ${source.title || '粘贴'} 的正文内容段落，验证本地转换与手改保护。`;
  const metadataBlock = buildMetadataBlock(sourceMeta, settings.metadataStyle);
  return {
    rawBodyMarkdown: rawBody,
    metadataBlock,
    metadataLength: metadataBlock.length,
    markdown: metadataBlock + rawBody,
    isDirty: false,
    metrics: {
      original: { images: 0, tables: 0, codeBlocks: 0, headings: 1, textChars: 50 },
      source: { images: 0, tables: 0, codeBlocks: 0, headings: 1, textChars: 50 },
      markdown: { images: 0, tables: 0, codeBlocks: 0, headings: 1, textChars: 50 },
      pipelineMs: 1,
      turndownMs: 1,
      totalMs: 2,
    },
    removedRegions: [],
    sourceMeta,
    warnings: [],
  };
}

function hashHex(s: string): string {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619) >>> 0;
  }
  return h.toString(16).padStart(8, '0');
}

function readyItem(clientKey: string, idx: number, byteSize = 1024): ImageItemResult {
  const fileName = `img-${String(idx).padStart(3, '0')}-${hashHex(clientKey)}.png`;
  return {
    clientKey,
    status: 'ready',
    fileName,
    relativePath: `images/${fileName}`,
    mimeType: 'image/png',
    ext: 'png',
    byteSize,
    resourceId: idx.toString(16).padStart(32, '0').slice(0, 32),
    previewUrl: `/api/v1/resources/${idx.toString(16).padStart(32, '0').slice(0, 32)}`,
    fromCache: false,
    error: null,
  };
}

function batchOf(items: ImageItemResult[]): ImageBatchResponse {
  const ready = items.filter((i) => i.status === 'ready').length;
  return {
    batchId: 'c'.repeat(32),
    items,
    summary: { total: items.length, ready, failed: items.length - ready, skipped: 0 },
  };
}

function batchForRequest(req: ImageDownloadRequest, byteSize = 1024): ImageBatchResponse {
  return batchOf(req.items.map((it, i) => readyItem(it.clientKey, i + 1, byteSize)));
}

interface Harness {
  controller: SessionController;
  api: {
    checkHealth: ReturnType<typeof vi.fn<(signal?: AbortSignal) => Promise<HealthResponse>>>;
    fetchByUrl: ReturnType<typeof vi.fn<(req: FetchRequest, signal?: AbortSignal) => Promise<FetchResponse>>>;
    parseFile: ReturnType<typeof vi.fn<(file: File, forcedCharset: string | null, signal?: AbortSignal) => Promise<FileParseResponse>>>;
    downloadImages: ReturnType<typeof vi.fn<(req: ImageDownloadRequest, signal?: AbortSignal) => Promise<ImageBatchResponse>>>;
    fetchResourceBytes: ApiAdapter['fetchResourceBytes'];
  };
  convert: ReturnType<typeof vi.fn<(source: SourceDocument, settings: ConversionSettings, assets: unknown, mode: 'online' | 'local', deps?: unknown) => Promise<ConversionResult>>>;
  prefsStorage: MemoryStorage;
  getState: () => SessionState;
  setState: (s: SessionState) => void;
}

let activeControllers: SessionController[] = [];

function createHarness(depsOverride: Partial<ControllerDeps> = {}): Harness {
  let state: SessionState = createInitialSessionState();
  const getState = () => state;
  const dispatch = (action: SessionAction) => {
    state = sessionReducer(state, action);
  };

  const api: Harness['api'] = {
    checkHealth: vi.fn(async () => ({ status: 'ok' as const, version: '1.0.0', apiVersion: 'v1' as const })),
    fetchByUrl: vi.fn(async (req: FetchRequest) => makeFetchResp(req.url, `URL:${req.url}`)),
    parseFile: vi.fn(async (file: File) => makeFileResp(file.name)),
    downloadImages: vi.fn(async (req: ImageDownloadRequest) => batchForRequest(req)),
    fetchResourceBytes: async () => ({ bytes: new Uint8Array([1, 2]), mimeType: 'image/png' }),
  };

  const convert: Harness['convert'] = vi.fn(async (source: SourceDocument, settings: ConversionSettings) => {
    return defaultConvertResult(source, settings);
  });

  const prefsStorage = new MemoryStorage();
  const controller = createSessionController(dispatch, {
    api: api as unknown as ApiAdapter,
    convert: convert as unknown as ControllerDeps['convert'],
    getState,
    prefsStorage,
    ...depsOverride,
  });
  activeControllers.push(controller);

  return {
    controller,
    api,
    convert,
    prefsStorage,
    getState: () => state,
    setState: (s) => {
      state = s;
    },
  };
}

async function flushAsync(ms = 0): Promise<void> {
  await vi.advanceTimersByTimeAsync(ms);
  for (let i = 0; i < 5; i++) await Promise.resolve();
}

beforeEach(() => {
  vi.useFakeTimers();
  clearAllDataUriStore();
});

afterEach(() => {
  for (const c of activeControllers) c.dispose();
  activeControllers = [];
  vi.restoreAllMocks();
  vi.useRealTimers();
  clearAllDataUriStore();
});

describe('sessionController 异步编排（T-019）', () => {
  it('P0-4 用例 2：连续改参 300ms 防抖仅算末次且零新增 /fetch 请求；metadataStyle 0 次 convert 即时替换文首', async () => {
    const h = createHarness();
    const loaded = await h.controller.submitPaste('<article><h1>初始文章</h1><p>初始正文用于防抖测试</p></article>');
    expect(loaded).toBe(true);
    expect(h.api.fetchByUrl).not.toHaveBeenCalled();
    expect(h.api.parseFile).not.toHaveBeenCalled();
    const convertAfterLoad = h.convert.mock.calls.length;
    expect(convertAfterLoad).toBe(1);

    h.controller.updateSettings({ bulletListMarker: '*' });
    await flushAsync(100);
    h.controller.updateSettings({ bulletListMarker: '+' });
    await flushAsync(100);
    h.controller.updateSettings({ tables: false });
    await flushAsync(299);

    // 距最后一次变更仅 299ms：尚未触发重算
    expect(h.convert.mock.calls.length).toBe(convertAfterLoad);
    await flushAsync(1);

    expect(h.convert.mock.calls.length).toBe(convertAfterLoad + 1);
    const lastCall = h.convert.mock.calls[h.convert.mock.calls.length - 1];
    expect(lastCall[1].bulletListMarker).toBe('+');
    expect(lastCall[1].tables).toBe(false);
    expect(h.getState().settings.bulletListMarker).toBe('+');
    expect(h.getState().result!.markdown).toContain('正文内容');

    // 防抖重算绝不新增后端请求
    expect(h.api.fetchByUrl).not.toHaveBeenCalled();
    expect(h.api.parseFile).not.toHaveBeenCalled();

    // metadataStyle 单独变更：立即精准替换、0 次 engine convert、不防抖
    const beforeMetaConvertCount = h.convert.mock.calls.length;
    h.controller.updateSettings({ metadataStyle: 'quote' });
    expect(h.getState().settings.metadataStyle).toBe('quote');
    expect(h.getState().result!.metadataBlock).toContain('> ');
    await flushAsync(1000);
    expect(h.convert.mock.calls.length).toBe(beforeMetaConvertCount);

    // prefs 已同步保存且为 28 白名单键
    const rawPrefs = h.prefsStorage.map.get('web2md:prefs:v1')!;
    expect(Object.keys(JSON.parse(rawPrefs))).toHaveLength(28);
    expect(JSON.parse(rawPrefs).metadataStyle).toBe('quote');
    expect(JSON.parse(rawPrefs).tables).toBe(false);
  });

  it('dirty 下改参与切三档先弹覆盖确认：取消回滚控件值，确认写 manualBackup 并立即重算', async () => {
    const h = createHarness();
    await h.controller.submitPaste('<article><h1>标题</h1><p>正文</p></article>');
    const cleanMd = h.getState().result!.markdown;
    h.setState(sessionReducer(h.getState(), { type: 'markdownEdited', markdown: cleanMd + '\n\n手改段落ABC' }));
    const dirtyMd = h.getState().result!.markdown;
    const convertBase = h.convert.mock.calls.length;

    h.controller.updateSettings({ headingStyle: 'setext' });
    expect(h.getState().confirmDialog?.type).toBe('reconvert');
    expect(h.getState().settings.headingStyle).toBe('atx');
    await flushAsync(1000);
    expect(h.convert.mock.calls.length).toBe(convertBase);

    h.controller.cancelDirtyConfirm();
    expect(h.getState().confirmDialog).toBeNull();
    expect(h.getState().settings.headingStyle).toBe('atx');
    expect(h.getState().result!.markdown).toBe(dirtyMd);
    expect(h.getState().result!.isDirty).toBe(true);

    h.controller.updateSettings({ headingStyle: 'setext' });
    await h.controller.confirmDirtyReconvert();
    expect(h.getState().settings.headingStyle).toBe('setext');
    expect(h.getState().manualBackup).toBe(dirtyMd);
    expect(h.getState().result!.isDirty).toBe(false);
    expect(h.convert.mock.calls.length).toBe(convertBase + 1);

    // dirty 切三档取消保留锁定与原 contentMode
    h.setState(sessionReducer(h.getState(), { type: 'markdownEdited', markdown: dirtyMd + ' 再次手改' }));
    h.controller.selectContentMode('raw-full');
    expect(h.getState().confirmDialog?.type).toBe('reconvert');
    h.controller.cancelDirtyConfirm();
    expect(h.getState().settings.contentMode).toBe('smart');

    // dirty 点选排除走 pendingPointDraft 保护：确认后应用栈并触发重算
    await h.controller.requestPointCommit({ pickedExcludeStack: ['.ad-banner'] });
    expect(h.getState().pointSelect.pendingPointDraft?.pickedExcludeStack).toEqual(['.ad-banner']);
    expect(h.getState().settings.pickedExcludeStack).toEqual([]);
    await h.controller.confirmDirtyReconvert();
    expect(h.getState().settings.pickedExcludeStack).toEqual(['.ad-banner']);
    expect(h.getState().pointSelect.pendingPointDraft).toBeNull();
  });

  it('P0-8 用例 2：loading 连点 fetchByUrl 仅 1 次；立即取消 signal.aborted=true、恢复输入并保留上次 Markdown，迟到响应不覆盖', async () => {
    const h = createHarness();
    await h.controller.submitPaste('<article><h1>基线文章</h1><p>基线 Markdown 必须保留</p></article>');
    const baselineMarkdown = h.getState().result!.markdown;

    let capturedSignal: AbortSignal | undefined;
    const gate = deferred<FetchResponse>();
    h.api.fetchByUrl.mockImplementationOnce((_req, signal) => {
      capturedSignal = signal;
      listenAbortReject(signal, (e) => gate.reject(e));
      return gate.promise;
    });

    const p1 = h.controller.submitUrl('https://example.com/slow');
    await flushAsync(0);
    const p2 = h.controller.submitUrl('https://example.com/slow-again');
    const p3 = h.controller.submitFile(new File(['<p>x</p>'], 'a.html'));
    await flushAsync(0);

    expect(h.api.fetchByUrl).toHaveBeenCalledTimes(1);
    expect(h.api.parseFile).not.toHaveBeenCalled();
    expect(h.getState().load.isLoading).toBe(true);

    h.controller.cancelCurrentLoad();
    expect(capturedSignal!.aborted).toBe(true);
    expect(h.getState().load.isLoading).toBe(false);
    expect(h.getState().result!.markdown).toBe(baselineMarkdown);
    expect(h.getState().load.error).toBeNull();
    expect(h.api.checkHealth).not.toHaveBeenCalled(); // 主动取消不触发健康重检

    // 即便后端忽略 abort 晚到返回，序号守卫也直接丢弃
    gate.resolve(makeFetchResp('https://example.com/slow', '迟到慢响应'));
    const [r1, r2, r3] = await Promise.all([p1, p2, p3]);
    expect(r1).toBe(false);
    expect(r2).toBe(false);
    expect(r3).toBe(false);
    await flushAsync(10);
    expect(h.getState().result!.markdown).toBe(baselineMarkdown);
    expect(h.getState().source!.sourceType).toBe('paste');
  });

  it('竞态守卫：先取消慢 A 再发快 B，B 先完成 A 后完成时 B 不被 A 覆盖；并发重算 computeSeq 守卫同理', async () => {
    const h = createHarness();
    await h.controller.submitPaste('<article><h1>初始</h1><p>初始内容</p></article>');
    const baseMd = h.getState().result!.markdown;

    const slowA = deferred<FetchResponse>();
    const fastB = deferred<FetchResponse>();
    h.api.fetchByUrl.mockImplementationOnce((_req, signal) => {
      listenAbortReject(signal, (e) => slowA.reject(e));
      return slowA.promise;
    });
    h.api.fetchByUrl.mockImplementationOnce(() => fastB.promise);

    const pA = h.controller.submitUrl('https://example.com/a');
    await flushAsync(0);
    h.controller.cancelCurrentLoad();
    expect(h.getState().result!.markdown).toBe(baseMd);
    const pB = h.controller.submitUrl('https://example.com/b');
    await flushAsync(0);

    fastB.resolve(makeFetchResp('https://example.com/b', '快 B 标题'));
    expect(await pB).toBe(true);
    const mdAfterB = h.getState().result!.markdown;
    expect(mdAfterB).toContain('快 B 标题');

    // A 后 resolve（即使未按 abort reject 而强行返回正常响应）
    slowA.resolve(makeFetchResp('https://example.com/a', '慢 A 迟到标题'));
    await pA;
    await flushAsync(10);
    expect(h.getState().result!.markdown).toBe(mdAfterB);
    expect(h.getState().source!.title).toBe('快 B 标题');

    // 本地重算 computeSeq 竞态：旧 computeSeq 晚完成不覆盖新结果
    const recomputeA = deferred<ConversionResult>();
    const recomputeB = deferred<ConversionResult>();
    const s0 = h.getState();
    h.convert.mockImplementationOnce(() => recomputeA.promise);
    h.controller.updateSettings({ bulletListMarker: '*' });
    await flushAsync(300); // 触发 compute A（卡在其 convert Promise）

    h.convert.mockImplementationOnce(() => recomputeB.promise);
    // B 与 A 不同 documentId? 同文档两次重算：第二次触发前 abort 第一次并推进 computeSeq
    h.controller.updateSettings({ bulletListMarker: '+' });
    await flushAsync(300);

    const bodyB = '## B 的重算结果\n\n这是第二次参数变更的重算正文，不应被旧 A 覆盖。';
    recomputeB.resolve(defaultConvertResult(s0.source!, h.getState().settings, bodyB));
    await flushAsync(10);
    expect(h.getState().result!.markdown).toContain('B 的重算结果');

    recomputeA.resolve(defaultConvertResult(s0.source!, h.getState().settings, '旧 A 的重算正文迟到'));
    await flushAsync(10);
    expect(h.getState().result!.markdown).toContain('B 的重算结果');
    expect(h.getState().result!.markdown).not.toContain('旧 A 的重算正文迟到');
  });

  it('错误保留旧结果与网络失败自动健康探测：403/502 业务错误不重检，status=0 网络错误触发重检且清空旧错误时机正确', async () => {
    const h = createHarness();
    await h.controller.submitPaste('<article><h1>保留我</h1><p>上次成功正文</p></article>');
    const md = h.getState().result!.markdown;

    h.api.fetchByUrl.mockRejectedValueOnce(
      new ApiError({ status: 403, code: 'SSRF_BLOCKED', message: '目标地址指向内网或本机，已被安全策略拦截', details: { blockedCategory: 'loopback' }, requestId: 'req-403-abcdef123456' }),
    );
    const ok403 = await h.controller.submitUrl('http://127.0.0.1:8080/admin');
    expect(ok403).toBe(false);
    expect(h.getState().result!.markdown).toBe(md);
    expect(h.getState().load.error?.code).toBe('SSRF_BLOCKED');
    expect(h.getState().load.error?.requestId).toBe('req-403-abcdef123456');
    expect(h.getState().load.isLoading).toBe(false);
    expect(h.api.checkHealth).not.toHaveBeenCalled(); // 非网络层错误不触发重检
    const ssrfNotice = h.getState().warnings.find((w) => w.key === 'http:SSRF_BLOCKED');
    expect(ssrfNotice).toBeDefined();
    expect(ssrfNotice!.message).toContain('安全策略拦截');

    h.api.fetchByUrl.mockRejectedValueOnce(
      new ApiError({ status: 0, code: 'NETWORK_ERROR', message: '无法连接后端服务', details: {}, requestId: null }),
    );
    const okNet = await h.controller.submitUrl('https://example.com/net');
    expect(okNet).toBe(false);
    await flushAsync(0);
    expect(h.api.checkHealth).toHaveBeenCalledTimes(1); // 网络层失败自动重检一次
    expect(h.getState().result!.markdown).toBe(md);
    expect(h.getState().load.isLoading).toBe(false);

    // 下一次新输入成功后旧 http 错误条按契约 6.4.4 清除，Markdown 更新为新文档
    h.api.checkHealth.mockClear();
    await h.controller.submitUrl('https://example.com/success');
    expect(h.getState().warnings.some((w) => w.key === 'http:NETWORK_ERROR')).toBe(false);
    expect(h.getState().result!.markdown).not.toBe(md);
    expect(h.getState().result!.markdown).toContain('URL:https://example.com/success');
  });

  it('步骤6 T-041：online 无在线地址内嵌图给出切本地下载提示，切 local 后 resource 零外网落盘且提示消失', async () => {
    const rid = 'c'.repeat(32);
    const resources: EmbeddedResource[] = [
      { resourceId: rid, kind: 'image', refs: ['./pic-a.png', 'pic-a.png'], resolvedUrl: null, previewUrl: `/api/v1/resources/${rid}`, mimeType: 'image/png', byteSize: 120 },
    ];
    const h = createHarness({
      convert: async (source, settings) => defaultConvertResult(source, settings, '## 标题\n\n![内嵌A](./pic-a.png)'),
    });
    (h.api.parseFile as ReturnType<typeof vi.fn>).mockImplementation(async (file: File) => ({
      ...makeFileResp(file.name, resources),
      sourceType: 'mhtml' as const,
      baseUrl: '',
    }));
    h.setState(sessionReducer(h.getState(), { type: 'backendOnlineChanged', online: true, checkedAt: 1 }));

    const ok = await h.controller.submitFile(new File(['x'], 'sample.mhtml'));
    expect(ok).toBe(true);
    expect(h.getState().imageAssets[0].sourceRef).toEqual({ type: 'resource', key: rid });
    const tip = h.getState().warnings.find((w) => w.key === 'local:inline-resource-online-tip');
    expect(tip).toBeTruthy();
    expect(tip!.message).toContain('建议切换到「本地下载」导出离线包');
    expect(h.getState().result!.markdown).toContain('![内嵌A](./pic-a.png)');
    expect(h.getState().result!.markdown).not.toContain('/api/v1/resources/');

    await h.controller.setImageMode('local');
    await flushAsync(20);
    expect(h.getState().warnings.some((w) => w.key === 'local:inline-resource-online-tip')).toBe(false);
    const dlCalls = (h.api.downloadImages as ReturnType<typeof vi.fn>).mock.calls;
    expect(dlCalls.length).toBeGreaterThan(0);
    const items = dlCalls[0][0].items as Array<{ sourceType: string; sourceResourceId?: string | null; url?: string | null }>;
    expect(items[0].sourceType).toBe('resource');
    expect(items[0].sourceResourceId).toBe(rid);
    expect(items[0].url ?? null).toBeNull();
    expect(h.getState().result!.markdown).toContain('images/img-');
  });

  it('步骤6 T-041：后端重启致预览资源 404 时经 focus/探活弹出 RESOURCE_NOT_FOUND 与「重新导入原文件」动作', async () => {
    const rid = 'd'.repeat(32);
    const resources: EmbeddedResource[] = [
      { resourceId: rid, kind: 'image', refs: ['./pic-a.png'], resolvedUrl: null, previewUrl: `/api/v1/resources/${rid}`, mimeType: 'image/png', byteSize: 120 },
    ];
    const origFetch = globalThis.fetch;
    const fetchMock = vi.fn(async () =>
      new Response(
        JSON.stringify({ error: { code: 'RESOURCE_NOT_FOUND', message: '临时资源已不存在', details: {}, requestId: 'e'.repeat(32) } }),
        { status: 404, headers: { 'Content-Type': 'application/json', 'X-Request-Id': 'e'.repeat(32) } },
      ),
    );
    vi.stubGlobal('fetch', fetchMock);
    try {
      const h = createHarness({
        convert: async (source, settings) => defaultConvertResult(source, settings, '## 标题\n\n![内嵌A](./pic-a.png)'),
      });
      (h.api.parseFile as ReturnType<typeof vi.fn>).mockImplementation(async (file: File) => ({
        ...makeFileResp(file.name, resources),
        sourceType: 'zip' as const,
      }));
      await h.controller.submitFile(new File(['x'], 'pack.zip'));
      await flushAsync(20);
      let notice = h.getState().warnings.find((w) => w.key === 'http:RESOURCE_NOT_FOUND');
      if (!notice) {
        window.dispatchEvent(new Event('focus'));
        await flushAsync(20);
        notice = h.getState().warnings.find((w) => w.key === 'http:RESOURCE_NOT_FOUND');
      }
      expect(notice).toBeTruthy();
      expect(notice!.message).toContain('重新导入原文件');
      expect(notice!.recoveryActions.some((a) => a.key === 'reimport-source-file')).toBe(true);
      expect(notice!.requestId).toBe('e'.repeat(32));
      // 点击「重新导入原文件」动作分发后切到 file 输入 Tab
      h.controller.dispatchRecoveryAction('reimport-source-file');
      expect(h.getState().ui.inputTab).toBe('file');
      expect(h.getState().ui.saveGuideExpanded).toBe(true);
    } finally {
      vi.stubGlobal('fetch', origFetch);
    }
  });

  it('P0-9 图片子批：30 图按 10/10/10 顺序串行、三种 sourceRef 映射正确且 data 从旁表取真实 dataUri', async () => {
    const targetLines: string[] = [];
    const resources: EmbeddedResource[] = [];
    // 交错排列确保首个 10 项子批同时覆盖 url / data / resource
    for (let i = 0; i < 10; i++) {
      const u = `https://cdn.example.com/pic-${i}.png`;
      const d = `data:image/png;base64,${btoa(`png-bytes-${i}`)}`;
      const rel = `assets/local-${i}.png`;
      const rid = (i + 1).toString(16).padStart(32, '0');
      resources.push({
        resourceId: rid,
        kind: 'image',
        refs: [rel],
        resolvedUrl: null,
        previewUrl: `/api/v1/resources/${rid}`,
        mimeType: 'image/png',
        byteSize: 128,
      });
      targetLines.push(`![u${i}](${u})`, `![d${i}](${d})`, `![r${i}](${rel})`);
    }
    const bodyMd = targetLines.join('\n\n');
    const customConvert = vi.fn(async (source: SourceDocument, settings: ConversionSettings) =>
      defaultConvertResult(source, settings, bodyMd),
    );
    const h = createHarness({ convert: customConvert as unknown as ControllerDeps['convert'] });
    const file = new File(['<html></html>'], 'archive.html');
    h.api.parseFile.mockResolvedValueOnce(makeFileResp('archive.html', resources));

    const loaded = await h.controller.submitFile(file);
    expect(loaded).toBe(true);
    expect(h.getState().imageAssets.length).toBe(30); // 30 张候选（10 url + 10 data + 10 resource）→ 子批 10/10/10
    expect(h.getState().imageMode).toBe('online');

    const seenBatches: ImageDownloadRequest[] = [];
    h.api.downloadImages.mockImplementation(async (req: ImageDownloadRequest) => {
      seenBatches.push(req);
      return batchForRequest(req, 512);
    });

    await h.controller.setImageMode('local');
    expect(seenBatches.map((b) => b.items.length)).toEqual([10, 10, 10]); // 串行 10/10/10

    const allSentItems = seenBatches.flatMap((b) => b.items);
    const dataItems = allSentItems.filter((it) => it.sourceType === 'data');
    expect(dataItems.length).toBe(10);
    for (const it of dataItems) {
      const asset = h.getState().imageAssets.find((a) => a.imageId === it.clientKey)!;
      expect(asset.sourceRef.type).toBe('data');
      // dataUri 必须等于旁表真实完整字符串，而不是 sourceRef.key 索引名
      expect(it.dataUri).toBeTruthy();
      expect(it.dataUri).not.toBe(asset.sourceRef.key);
      expect(it.dataUri!.startsWith('data:image/png;base64,')).toBe(true);
      expect(it.url === null || it.url === undefined).toBe(true);
    }
    const resItems = allSentItems.filter((it) => it.sourceType === 'resource');
    expect(resItems.length).toBe(10);
    for (const it of resItems) {
      expect(it.sourceResourceId).toMatch(/^[0-9a-f]{32}$/);
    }
    const urlItems = allSentItems.filter((it) => it.sourceType === 'url');
    expect(urlItems.length).toBe(10);
    for (const it of urlItems) {
      expect(it.url).toMatch(/^https?:\/\//);
    }

    for (const b of seenBatches) {
      expect(b.baseUrl).toBe(''); // 文件无外部基准时传空串
      expect(b.allowPrivate).toBe(false);
    }
    expect(h.getState().imageAssets.every((a) => a.status === 'ready' && a.localPath?.startsWith('images/'))).toBe(true);
    expect(h.getState().result!.markdown).toContain('images/');
    expect(h.getState().imageDownload.running).toBe(false);

    // 切回 online 纯本地映射，不发任何下载请求
    const callsBeforeOnline = h.api.downloadImages.mock.calls.length;
    await h.controller.setImageMode('online');
    expect(h.api.downloadImages.mock.calls.length).toBe(callsBeforeOnline);
    expect(h.getState().imageMode).toBe('online');
    expect(h.getState().result!.markdown).toContain('https://cdn.example.com/pic-0.png');
  });

  it('25 图（10/10/5）在第 2 子批取消：第 3 子批不发、第 1 子批 ready 保留、提示逐字精确含 X=10', async () => {
    const bodyMd = Array.from({ length: 25 }, (_, i) => `![图${i}](https://img.example.com/n-${i}.png)`).join('\n\n');
    const customConvert = vi.fn(async (source: SourceDocument, settings: ConversionSettings) =>
      defaultConvertResult(source, settings, bodyMd),
    );
    const h = createHarness({ convert: customConvert as ControllerDeps['convert'] });
    await h.controller.submitPaste('<article><p>含25图文章正文足够长度保证不被去噪清空</p></article>', 'https://example.com/post');
    expect(h.getState().imageAssets).toHaveLength(25);

    const batchLengths: number[] = [];
    let callIdx = 0;
    h.api.downloadImages.mockImplementation(async (req: ImageDownloadRequest, signal?: AbortSignal) => {
      batchLengths.push(req.items.length);
      const myCall = callIdx++;
      if (myCall === 0) {
        return batchOf(req.items.map((it, i) => readyItem(it.clientKey, i + 1, 1000)));
      }
      // 第 2 子批挂起，直至用户点击取消（abort）才拒绝
      return new Promise<ImageBatchResponse>((_res, rej) => {
        listenAbortReject(signal, rej);
      });
    });

    const p = h.controller.startImageLocalMode();
    await flushAsync(0);
    await flushAsync(0);

    expect(batchLengths).toEqual([10, 10]); // 第 1 子批已返回，第 2 子批进行中，第 3 未发
    expect(h.getState().imageDownload.running).toBe(true);
    // 第 1 子批已即时写入 markdown（取第 0 张资产的实际 localPath）
    const firstReadyPath = h.getState().imageAssets[0].localPath!;
    expect(firstReadyPath).toMatch(/^images\/img-001-/);
    expect(h.getState().result!.markdown).toContain(`![图0](${firstReadyPath})`);

    h.controller.cancelImageBatch();

    expect(h.getState().imageDownload.running).toBe(false);
    expect(h.getState().imageDownload.cancelled).toBe(true);
    const exactText = '已取消：成功 10 项已引用本地文件，其余保留在线链接，可点重试继续';
    expect(h.getState().imageDownload.message).toBe(exactText);
    expect(h.getState().warnings.some((w) => w.message === exactText)).toBe(true);

    await p;
    await flushAsync(20);
    // 取消后绝不发出第 3 子批（长度序列严格 [10, 10]）
    expect(batchLengths).toEqual([10, 10]);
    expect(h.getState().imageAssets.filter((a) => a.status === 'ready')).toHaveLength(10);
    expect(h.getState().imageAssets.filter((a) => a.status !== 'ready')).toHaveLength(15);
    expect(h.getState().result!.markdown).toContain(`![图0](${firstReadyPath})`);
    expect(h.getState().result!.markdown).toContain('![图15](https://img.example.com/n-15.png)');

    // 「重试继续」只提交未完成/失败子集（15 项 → 10 + 5）
    h.api.downloadImages.mockImplementation(async (req: ImageDownloadRequest) => batchForRequest(req, 1000));
    await h.controller.retryIncompleteImages();
    expect(h.getState().imageAssets.filter((a) => a.status === 'ready')).toHaveLength(25);
  });

  it('跨子批累计 100MB 任务级预算：首子批 10 张各 10MB 达 100MB 后停止派发剩余子批并保留在线链接', async () => {
    const bodyMd = Array.from({ length: 25 }, (_, i) => `![图${i}](https://img.example.com/big-${i}.jpg)`).join('\n\n');
    const customConvert = vi.fn(async (source: SourceDocument, settings: ConversionSettings) =>
      defaultConvertResult(source, settings, bodyMd),
    );
    const h = createHarness({ convert: customConvert as ControllerDeps['convert'] });
    await h.controller.submitPaste('<article><p>大图片限额测试正文</p></article>', 'https://example.com/');

    h.api.downloadImages.mockImplementation(async (req: ImageDownloadRequest) =>
      batchForRequest(req, 10485760), // 单张 10MB，10 张恰好 100MB = 104857600 字节
    );

    await h.controller.setImageMode('local');
    expect(h.api.downloadImages).toHaveBeenCalledTimes(1); // 只发第 1 子批，第 2 子批被 100MB 预算拦截
    expect(h.getState().imageDownload.limitReached).toBe(true);
    expect(h.getState().imageDownload.message).toContain('100MB');
    expect(h.getState().imageAssets.filter((a) => a.status === 'ready')).toHaveLength(10);
    expect(h.getState().result!.markdown).toContain('images/');
    expect(h.getState().result!.markdown).toContain('![图12](https://img.example.com/big-12.jpg)');
  });

  it('retryFailedImages 只提交 failed 子集；显式移除失败图片引用经确认执行并支持 manualBackup 撤销', async () => {
    const bodyMd = Array.from({ length: 5 }, (_, i) => `![p${i}](https://img.example.com/f-${i}.png)`).join('\n\n');
    const customConvert = vi.fn(async (source: SourceDocument, settings: ConversionSettings) =>
      defaultConvertResult(source, settings, bodyMd),
    );
    const h = createHarness({ convert: customConvert as ControllerDeps['convert'] });
    await h.controller.submitPaste('<article><p>失败重试图</p></article>', 'https://example.com/');

    h.api.downloadImages.mockImplementationOnce(async (req: ImageDownloadRequest) =>
      batchOf(
        req.items.map((it, i) =>
          i % 2 === 0
            ? readyItem(it.clientKey, i + 1, 1000)
            : {
                clientKey: it.clientKey,
                status: 'failed',
                fileName: null,
                relativePath: null,
                mimeType: null,
                ext: null,
                byteSize: 0,
                resourceId: null,
                previewUrl: null,
                fromCache: false,
                error: { code: 'UPSTREAM_HTTP_ERROR', message: '防盗链 403', details: {} },
              },
        ),
      ),
    );

    await h.controller.setImageMode('local');
    expect(h.getState().imageAssets.filter((a) => a.status === 'failed')).toHaveLength(2);
    expect(h.getState().imageAssets.filter((a) => a.status === 'ready')).toHaveLength(3);

    // 重试全部成功
    h.api.downloadImages.mockImplementation(async (req: ImageDownloadRequest) => batchForRequest(req, 1000));
    await h.controller.retryFailedImages();
    const lastReq = h.api.downloadImages.mock.calls[h.api.downloadImages.mock.calls.length - 1][0];
    expect(lastReq.items).toHaveLength(2); // 仅提交 2 个 failed 项，3 个已 ready 未重复下载
    expect(h.getState().imageAssets.every((a) => a.status === 'ready')).toBe(true);

    // 再制造 1 个失败并测试移除确认流
    h.setState(
      sessionReducer(h.getState(), {
        type: 'imageBatchCompleted',
        documentId: h.getState().source!.documentId,
        batchSeq: h.getState().load.batchSeq,
        response: batchOf([
          {
            clientKey: h.getState().imageAssets[0].imageId,
            status: 'failed',
            fileName: null,
            relativePath: null,
            mimeType: null,
            ext: null,
            byteSize: 0,
            resourceId: null,
            previewUrl: null,
            fromCache: false,
            error: { code: 'UPSTREAM_TIMEOUT', message: '超时', details: {} },
          },
        ]),
      }),
    );
    h.controller.requestRemoveFailedImages();
    expect(h.getState().confirmDialog?.type).toBe('remove-failed-images');
    const mdBeforeConfirm = h.getState().result!.markdown;
    expect(mdBeforeConfirm).toContain('https://img.example.com/f-0.png');

    await h.controller.confirmDirtyReconvert();
    expect(h.getState().confirmDialog).toBeNull();
    expect(h.getState().result!.markdown).not.toContain('https://img.example.com/f-0.png');
    expect(h.getState().manualBackup).toBe(mdBeforeConfirm);
    expect(h.getState().imageDownload.removedCount).toBe(1);
  });

  it('健康轮询：启动立即 1 次 + 每 5s 一次、document.hidden 暂停、回 visible 补探测、离线转在线提示「后端已重新连接」与 dispose 清理', async () => {
    const h = createHarness();
    h.controller.startHealthPolling();
    await flushAsync(0);
    expect(h.api.checkHealth).toHaveBeenCalledTimes(1); // 启动立即探测 1 次

    await flushAsync(5000);
    expect(h.api.checkHealth).toHaveBeenCalledTimes(2);
    await flushAsync(5000);
    expect(h.api.checkHealth).toHaveBeenCalledTimes(3);

    // 页面隐藏时 5s 周期跳过不发请求
    const hiddenSpy = vi.spyOn(document, 'hidden', 'get').mockReturnValue(true);
    await flushAsync(15000);
    expect(h.api.checkHealth).toHaveBeenCalledTimes(3);

    // 回到 visible 立即补探测一次
    hiddenSpy.mockReturnValue(false);
    document.dispatchEvent(new Event('visibilitychange'));
    await flushAsync(0);
    expect(h.api.checkHealth).toHaveBeenCalledTimes(4);

    // 手动重检触发离线 → 红点；再手动重检恢复 → 轻提示
    h.api.checkHealth.mockRejectedValueOnce(new ApiError({ status: 0, code: 'NETWORK_ERROR', message: 'offline', details: {} }));
    const offlineRes = await h.controller.recheckHealth();
    expect(offlineRes).toBe(false);
    expect(h.getState().load.backendOnline).toBe(false);

    // 后端离线时切本地下载被拒绝并保持 online
    await h.controller.setImageMode('local');
    expect(h.getState().imageMode).toBe('online');
    expect(h.api.downloadImages).not.toHaveBeenCalled();

    const onlineRes = await h.controller.recheckHealth();
    expect(onlineRes).toBe(true);
    expect(h.getState().load.backendOnline).toBe(true);
    expect(h.getState().warnings.some((w) => w.message === '后端已重新连接')).toBe(true);

    h.controller.stopHealthPolling();
    const countAfterStop = h.api.checkHealth.mock.calls.length;
    await flushAsync(20000);
    expect(h.api.checkHealth.mock.calls.length).toBe(countAfterStop);

    // dispose 后再启动仍可用（兼容 React StrictMode 挂载-卸载-重挂载）
    h.controller.dispose();
    h.controller.startHealthPolling();
    await flushAsync(0);
    expect(h.api.checkHealth.mock.calls.length).toBeGreaterThan(countAfterStop);
  });

  it('Bug-002：StrictMode 在途健康请求同步 dispose→startHealthPolling 复用未取消请求立即变绿，真实卸载仍取消', async () => {
    const h = createHarness();
    const signals: Array<AbortSignal | undefined> = [];
    const resolvers: Array<() => void> = [];
    h.api.checkHealth.mockImplementation((signal?: AbortSignal) => {
      signals.push(signal);
      return new Promise<HealthResponse>((resolve) => {
        resolvers.push(() => resolve({ status: 'ok', version: '1.0.0', apiVersion: 'v1' }));
      });
    });

    // 1) StrictMode 同步模拟卸载→重挂载（不推进任何微任务或定时器）
    h.controller.startHealthPolling();
    expect(h.api.checkHealth).toHaveBeenCalledTimes(1);
    expect(signals[0]?.aborted).toBe(false);

    h.controller.dispose();
    h.controller.startHealthPolling();

    expect(h.api.checkHealth).toHaveBeenCalledTimes(1); // 复用在途请求 #1，不重复发请求
    expect(signals[0]?.aborted).toBe(false); // 请求 #1 未被取消（浏览器不会报 net::ERR_ABORTED）

    resolvers[0]();
    await flushAsync(0);
    expect(h.getState().load.backendOnline).toBe(true); // 请求完成后立即变绿，无需等 5000ms 周期

    // 2) 真实卸载（dispose 后不重挂载）：未完成的下一次健康请求在延迟清理后应被取消且不遗留轮询
    h.controller.startHealthPolling(); // healthPollingActive 已为 true，幂等返回
    void h.controller.recheckHealth(); // inflight 已结束 -> 发起下一次请求（第 2 次调用）仍 pending
    expect(h.api.checkHealth).toHaveBeenCalledTimes(2);
    expect(signals[1]?.aborted).toBe(false);

    h.controller.dispose();
    expect(signals[1]?.aborted).toBe(false); // 同步卸载时刻尚未 abort（给紧随的 StrictMode 重挂载留同步窗口）
    await flushAsync(0); // 推进 0ms 延迟清理 timer 并 flush 微任务
    expect(signals[1]?.aborted).toBe(true); // 真实卸载后未完成在途健康请求被取消
    expect(h.getState().load.backendOnline).toBe(true); // 主动取消不覆盖上次已知在线状态

    await flushAsync(20000);
    expect(h.api.checkHealth).toHaveBeenCalledTimes(2); // 真实卸载后不再产生任何周期健康请求
  });

  it('P0-3 粘贴纯文本：空输入提示、纯文本先确认再转义包 <p> 并带 PLAIN_TEXT_PASTE 警告，后端离线纯本地零 api 调用', async () => {
    const h = createHarness();
    h.setState(sessionReducer(h.getState(), { type: 'backendOnlineChanged', online: false, checkedAt: 1, notice: null }));
    expect(h.getState().backendOnline).toBe(false);

    expect(await h.controller.submitPaste('   \n  ')).toBe(false);
    expect(h.getState().warnings.some((w) => w.key === 'local:paste-empty')).toBe(true);

    const plain = '第一行普通文本\n第二行含 <尖括号> 与 & 符号';
    expect(await h.controller.submitPaste(plain, 'not-a-valid-url')).toBe(false);
    expect(h.getState().confirmDialog?.type).toBe('plain-text-paste');
    expect(h.getState().source).toBeNull(); // 未确认前不替换文档
    expect(h.getState().confirmDialog!.pendingPaste!.baseUrl).toBe(''); // 非法基准 URL 不伪造本机地址

    // 取消确认：零副作用
    h.controller.cancelPlainTextPaste();
    expect(h.getState().confirmDialog).toBeNull();
    expect(h.getState().source).toBeNull();

    // 确认按纯文本转换：后端离线仍成功，api 全部 0 调用
    await h.controller.submitPaste(plain, 'https://example.com/post/');
    expect(h.getState().confirmDialog?.type).toBe('plain-text-paste');
    expect(await h.controller.confirmPlainTextPaste()).toBe(true);
    const s = h.getState();
    expect(s.source!.sourceType).toBe('paste');
    expect(s.source!.baseUrl).toBe('https://example.com/post/');
    expect(s.source!.charset).toBe('utf-8');
    expect(s.result!.warnings.some((w) => w.code === 'PLAIN_TEXT_PASTE')).toBe(true);
    expect(s.warnings.some((w) => w.key === 'quality:PLAIN_TEXT_PASTE')).toBe(true);
    expect(s.result!.markdown).toContain('第一行普通文本');
    expect(s.result!.markdown).toContain('第二行含 <尖括号>');
    expect(h.api.fetchByUrl).not.toHaveBeenCalled();
    expect(h.api.parseFile).not.toHaveBeenCalled();
    expect(h.api.downloadImages).not.toHaveBeenCalled();
    expect(h.api.checkHealth).not.toHaveBeenCalled();

    // 同文档参数重算后 PLAIN_TEXT_PASTE 警告仍保留
    h.controller.updateSettings({ tables: false });
    await flushAsync(300);
    expect(h.getState().result!.warnings.some((w) => w.code === 'PLAIN_TEXT_PASTE')).toBe(true);
    expect(h.getState().warnings.some((w) => w.key === 'quality:PLAIN_TEXT_PASTE')).toBe(true);

    // 内置示例纯本地一键加载且清空文档级选择器
    await h.controller.loadSample(SAMPLE_ARTICLE_CODE_TABLE);
    expect(h.getState().source!.sourceType).toBe('sample');
    expect(h.getState().settings.includeSelector).toBe('');
    expect(h.getState().settings.customCssSelectors).toEqual([]);
  });

  it('警告与恢复动作分发：view-original 切完整原网页、switch-to-file 切文件 Tab 并展开另存指引、allowPrivate 不持久化', async () => {
    const h = createHarness();
    await h.controller.submitPaste('<article><p>动作分发测试</p></article>');
    await h.controller.dispatchQualityAction('view-original');
    expect(h.getState().ui.leftView).toBe('preview');
    expect(h.getState().ui.onlyInScope).toBe(false);
    expect(h.getState().ui.markRemoved).toBe(true);

    await h.controller.dispatchQualityAction('switch-to-file');
    expect(h.getState().ui.inputTab).toBe('file');
    expect(h.getState().ui.saveGuideExpanded).toBe(true);

    h.controller.dispatchRecoveryAction('focus-url');
    expect(h.getState().ui.inputTab).toBe('url');

    h.controller.setAllowPrivate(true);
    expect(h.getState().allowPrivate).toBe(true);
    h.controller.updateSettings({ tables: true });
    const rawPrefs = h.prefsStorage.map.get('web2md:prefs:v1');
    if (rawPrefs) {
      expect(JSON.parse(rawPrefs)).not.toHaveProperty('allowPrivate');
    }
    // 单次授权在加载结束后自动复位 false（state + 不持久化）
    h.api.fetchByUrl.mockImplementationOnce(async (req) => {
      expect(req.allowPrivate).toBe(true);
      return makeFetchResp(req.url);
    });
    await h.controller.submitUrl('http://127.0.0.1:9999/internal', null, { allowPrivate: true });
    expect(h.getState().allowPrivate).toBe(false);
  });
});
