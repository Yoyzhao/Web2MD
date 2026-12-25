// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { API_CLIENT_TIMEOUTS } from '../core/constants';
import {
  CONTRACT_FORMAT_ERROR_MESSAGE,
  ErrorBodySchema,
  FetchResponseSchema,
  FileParseResponseSchema,
  HealthResponseSchema,
  ImageBatchResponseSchema,
  WarningItemSchema,
} from '../types/api';
import type { ImageDownloadRequest } from '../types/api';
import {
  ApiError,
  ClientContractError,
  buildApiErrorRecoveryActions,
  formatApiErrorMessage,
} from './client';
import { checkHealth } from './health';
import { fetchByUrl } from './fetchApi';
import { parseFile } from './fileApi';
import { downloadImages } from './imageApi';
import { fetchResourceBytes, resourceAbsoluteUrl } from './resourceUrl';
import { httpAdapter } from './httpAdapter';
import { createMockAdapter, mockAdapter } from './mockAdapter';
import type { ApiAdapter } from './types';

function jsonResponse(body: unknown, status = 200, headers: Record<string, string> = {}): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json', ...headers },
  });
}

function validFetchPayload() {
  return {
    html: '<!DOCTYPE html><html><body><article><h1>真实标题</h1><p>正文</p></article></body></html>',
    baseUrl: 'https://example.com/final',
    finalUrl: 'https://example.com/final',
    title: '真实标题',
    charset: 'utf-8',
    sourceType: 'url',
    warnings: [{ code: 'REDIRECTED', message: '页面发生重定向', details: { redirectCount: 1 } }],
  };
}

describe('T-017 API 协议适配层', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it('各接口客户端超时常量独立正确（2s/18s/35s/150s/15s），且 15s 服务端 504 UPSTREAM_TIMEOUT 优先于 18s 客户端超时解析', async () => {
    expect(API_CLIENT_TIMEOUTS.health).toBe(2000);
    expect(API_CLIENT_TIMEOUTS.fetch).toBe(18000);
    expect(API_CLIENT_TIMEOUTS.files).toBe(35000);
    expect(API_CLIENT_TIMEOUTS.images).toBe(150000);
    expect(API_CLIENT_TIMEOUTS.resource).toBe(15000);

    vi.useFakeTimers();

    // 用例 A：服务端 15s 返回 504 UPSTREAM_TIMEOUT JSON（早于客户端 18s）
    const fetchSpyA = vi.fn().mockImplementation((_url: string, init: RequestInit) => {
      return new Promise<Response>((resolve, reject) => {
        const t = setTimeout(() => {
          resolve(
            jsonResponse(
              {
                error: {
                  code: 'UPSTREAM_TIMEOUT',
                  message: '目标站点响应超时',
                  details: { phase: 'total', upstreamStatus: 504 },
                  requestId: 'a'.repeat(32),
                },
              },
              504,
              { 'X-Request-Id': 'a'.repeat(32) },
            ),
          );
        }, 15000);
        init.signal?.addEventListener('abort', () => {
          clearTimeout(t);
          reject(new DOMException('Aborted', 'AbortError'));
        });
      });
    });
    vi.stubGlobal('fetch', fetchSpyA);

    const pA = fetchByUrl({ url: 'https://slow.example.com/' });
    const assertionA = expect(pA).rejects.toMatchObject({
      code: 'UPSTREAM_TIMEOUT',
      status: 504,
      requestId: 'a'.repeat(32),
    });
    await vi.advanceTimersByTimeAsync(15000);
    await assertionA;
    await pA.catch((e) => {
      expect(e.code).not.toBe('CLIENT_TIMEOUT');
      expect(e.code).not.toBe('CLIENT_ABORTED');
      expect(e.details.upstreamStatus).toBe(504);
      expect(e.details.phase).toBe('total');
    });

    // 用例 B：服务端 15s 未返回，到 18s 客户端超时触发 CLIENT_TIMEOUT（status 0, requestId null）
    const fetchSpyB = vi.fn().mockImplementation((_url: string, init: RequestInit) => {
      return new Promise<Response>((_resolve, reject) => {
        init.signal?.addEventListener('abort', () => reject(new DOMException('Aborted', 'AbortError')));
      });
    });
    vi.stubGlobal('fetch', fetchSpyB);
    const pB = fetchByUrl({ url: 'https://hanging.example.com/' });
    const assertionB = expect(pB).rejects.toMatchObject({
      code: 'CLIENT_TIMEOUT',
      status: 0,
      requestId: null,
    });
    await vi.advanceTimersByTimeAsync(18000);
    await assertionB;

    // 用例 C：验证 5 个接口各自的定时器阈值（到阈值前不触发超时，到阈值时立即以 CLIENT_TIMEOUT 拒绝）
    const neverFetch = vi.fn().mockImplementation(() => new Promise<Response>(() => {}));
    vi.stubGlobal('fetch', neverFetch);

    const thresholds: Array<[() => Promise<unknown>, number]> = [
      [() => checkHealth(), 2000],
      [() => fetchByUrl({ url: 'https://example.com/' }), 18000],
      [() => parseFile(new File(['<p>x</p>'], 'a.html'), null), 35000],
      [() => downloadImages({ items: [{ clientKey: 'k1', sourceType: 'url', url: 'https://example.com/i.png' }] }), 150000],
      [() => fetchResourceBytes('/api/v1/resources/' + 'd'.repeat(32)), 15000],
    ];
    for (const [start, ms] of thresholds) {
      const pending = start();
      const checkReject = expect(pending).rejects.toMatchObject({ code: 'CLIENT_TIMEOUT', requestId: null });
      await vi.advanceTimersByTimeAsync(ms - 1);
      await vi.advanceTimersByTimeAsync(1);
      await checkReject;
    }

    // 外部主动取消：触发 CLIENT_ABORTED、status 0、requestId null，且不归类为网络错误
    const ac = new AbortController();
    const pCancel = checkHealth(ac.signal);
    const cancelAssert = expect(pCancel).rejects.toMatchObject({ code: 'CLIENT_ABORTED', status: 0, requestId: null });
    ac.abort();
    await vi.advanceTimersByTimeAsync(0);
    await cancelAssert;
  });

  it('ErrorBody 与 ApiError 区分、X-Request-Id 核对、网络 TypeError 与响应 strip/缺必填键边界正确', async () => {
    const headerRid = 'b'.repeat(32);
    const bodyRid = 'c'.repeat(32);
    const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});

    // 1. 合法错误体（body requestId 与 header 不一致时以 body 为准并 warn，不抛二次异常）
    const errBody = {
      error: {
        code: 'SSRF_BLOCKED',
        message: '目标地址指向内网',
        details: { blockedCategory: 'private', host: '10.0.0.1' },
        requestId: bodyRid,
      },
    };
    expect(Object.keys(ErrorBodySchema.parse(errBody).error).sort()).toEqual(['code', 'details', 'message', 'requestId']);

    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(jsonResponse(errBody, 403, { 'X-Request-Id': headerRid })));
    await fetchByUrl({ url: 'http://10.0.0.1/' }).catch((e) => {
      expect(e).toBeInstanceOf(ApiError);
      expect(e.status).toBe(403);
      expect(e.code).toBe('SSRF_BLOCKED');
      expect(e.requestId).toBe(bodyRid);
      expect(e.message).toContain('内网');
      expect(e.message).toContain('内网页面');
      expect(e.details.blockedCategory).toBe('private');
      expect(buildApiErrorRecoveryActions(e.code, e.status, e.details).some((a) => a.key === 'focus-private-option')).toBe(true);
    });
    expect(warnSpy).toHaveBeenCalled();

    // 2. 链路本地恒拒类别不出现诱导开启内网开关文案，恢复动作不含 focus-private-option
    const linkLocalBody = {
      error: { code: 'SSRF_BLOCKED', message: '拦截', details: { blockedCategory: 'linkLocal' }, requestId: bodyRid },
    };
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(jsonResponse(linkLocalBody, 403, { 'X-Request-Id': bodyRid })));
    await fetchByUrl({ url: 'http://169.254.1.1/' }).catch((e) => {
      expect(e.message).toContain('恒拒');
      expect(buildApiErrorRecoveryActions(e.code, e.status, e.details).every((a) => a.key !== 'focus-private-option')).toBe(true);
    });

    // 3. 非 JSON 502 代理 HTML → INTERNAL_ERROR 且 requestId 取 header X-Request-Id
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response('<html>Bad Gateway</html>', { status: 502, headers: { 'X-Request-Id': headerRid } })));
    await fetchByUrl({ url: 'https://example.com/' }).catch((e) => {
      expect(e.code).toBe('INTERNAL_ERROR');
      expect(e.status).toBe(502);
      expect(e.requestId).toBe(headerRid);
      expect(e.message).toContain(headerRid);
    });

    // 4. 网络 TypeError（无 HTTP 响应）→ NETWORK_ERROR、status 0、requestId null
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('Failed to fetch')));
    await checkHealth().catch((e) => {
      expect(e).toBeInstanceOf(ApiError);
      expect(e.code).toBe('NETWORK_ERROR');
      expect(e.status).toBe(0);
      expect(e.requestId).toBeNull();
    });

    // 5. 200 响应含未知新增可选键 → strip 剥离后正常返回（不抛错）
    const withExtra = { ...validFetchPayload(), futureNewField: { nested: true }, anotherUnknown: 'ok' };
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(jsonResponse(withExtra, 200)));
    const okRes = await fetchByUrl({ url: 'https://example.com/final' });
    expect(okRes.title).toBe('真实标题');
    expect('futureNewField' in okRes).toBe(false);
    expect('anotherUnknown' in okRes).toBe(false);
    expect(okRes.warnings[0].code).toBe('REDIRECTED');

    // 6. 200 缺必填字段 → 抛带固定契约提示语的 ClientContractError（ApiError 子类），不伪造后端码
    const missingRequired = { ...validFetchPayload() } as Record<string, unknown>;
    delete missingRequired.finalUrl;
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(jsonResponse(missingRequired, 200, { 'X-Request-Id': headerRid })));
    await fetchByUrl({ url: 'https://example.com/' }).catch((e) => {
      expect(e).toBeInstanceOf(ApiError);
      expect(e).toBeInstanceOf(ClientContractError);
      expect(e.message).toBe(CONTRACT_FORMAT_ERROR_MESSAGE);
      expect(e.requestId).toBe(headerRid);
      expect(e.code).toBe('CLIENT_CONTRACT_ERROR');
    });

    // 7. 2xx 非 JSON 文本同样映射固定契约文案
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response('not json', { status: 200 })));
    await expect(checkHealth()).rejects.toThrow(CONTRACT_FORMAT_ERROR_MESSAGE);
  });

  it('fetchByUrl/fileApi/imageApi 请求格式正确（strict camelCase、FormData 字段与不手动设 Content-Type、batch clientKey 不符抛契约错）', async () => {
    const fetchMock = vi.fn().mockImplementation(() => Promise.resolve(jsonResponse(validFetchPayload())));
    vi.stubGlobal('fetch', fetchMock);

    await fetchByUrl({ url: 'https://example.com/a', allowPrivate: true, forcedCharset: 'gb18030' });
    const [url1, init1] = fetchMock.mock.calls.at(-1)! as [string, RequestInit];
    expect(url1).toContain('/api/v1/fetch');
    expect(init1.method).toBe('POST');
    expect(JSON.parse(String(init1.body))).toEqual({ url: 'https://example.com/a', allowPrivate: true, forcedCharset: 'gb18030' });
    expect(init1.signal).toBeInstanceOf(AbortSignal);

    await fetchByUrl({ url: 'https://example.com/b' });
    const initB = fetchMock.mock.calls.at(-1)![1] as RequestInit;
    expect(JSON.parse(String(initB.body))).toEqual({ url: 'https://example.com/b', allowPrivate: false });

    // 非法 URL 请求在客户端直接拦截不发请求
    const before = fetchMock.mock.calls.length;
    expect(() => fetchByUrl({ url: 'file:///C:/a.html' })).toThrow(ApiError);
    expect(fetchMock.mock.calls.length).toBe(before);

    // FormData 文件上传
    fetchMock.mockImplementation(() => Promise.resolve(jsonResponse({
      sourceType: 'html',
      html: '<p>文件正文</p>',
      baseUrl: '',
      title: '文件标题',
      charset: 'utf-8',
      warnings: [],
      resourceSetId: 'e'.repeat(32),
      resources: [],
    })));
    await parseFile(new File(['<p>x</p>'], '测试 网页.html'), 'GBK');
    const [, initFile] = fetchMock.mock.calls.at(-1)! as [string, RequestInit];
    expect(initFile.body).toBeInstanceOf(FormData);
    const fd = initFile.body as FormData;
    expect(fd.get('forcedCharset')).toBe('gbk');
    expect((fd.get('file') as File).name).toBe('测试 网页.html');
    const hdrs = initFile.headers as Record<string, string>;
    expect(hdrs['Content-Type']).toBeUndefined(); // 绝不手动设置 multipart Content-Type

    // 图片下载 clientKey 顺序不符 → ClientContractError（防止错位回填）
    fetchMock.mockImplementation(() => {
      const batch = {
        batchId: 'f'.repeat(32),
        items: [
          { clientKey: 'key-2', status: 'ready', fileName: 'img-002-x.png', relativePath: 'images/img-002-x.png', mimeType: 'image/png', ext: '.png', byteSize: 100, resourceId: '1'.repeat(32), previewUrl: `/api/v1/resources/${'1'.repeat(32)}`, fromCache: false, error: null },
          { clientKey: 'key-1', status: 'ready', fileName: 'img-001-x.png', relativePath: 'images/img-001-x.png', mimeType: 'image/png', ext: '.png', byteSize: 100, resourceId: '2'.repeat(32), previewUrl: `/api/v1/resources/${'2'.repeat(32)}`, fromCache: false, error: null },
        ],
        summary: { total: 2, ready: 2, failed: 0, skipped: 0 },
      };
      return Promise.resolve(jsonResponse(batch));
    });
    const imgReq: ImageDownloadRequest = {
      items: [
        { clientKey: 'key-1', sourceType: 'url', url: 'https://example.com/1.png' },
        { clientKey: 'key-2', sourceType: 'url', url: 'https://example.com/2.png' },
      ],
    };
    await expect(downloadImages(imgReq)).rejects.toThrow(CONTRACT_FORMAT_ERROR_MESSAGE);

    // resource 字节读取与绝对地址拼接
    expect(resourceAbsoluteUrl(`/api/v1/resources/${'a'.repeat(32)}`)).toBe(`/api/v1/resources/${'a'.repeat(32)}`);
    expect(resourceAbsoluteUrl('https://cdn.example.com/x.png')).toBe('https://cdn.example.com/x.png');
    fetchMock.mockResolvedValue(new Response(new Uint8Array([1, 2, 3]).buffer, { status: 200, headers: { 'Content-Type': 'image/png; charset=binary' } }));
    const rb = await fetchResourceBytes(`/api/v1/resources/${'a'.repeat(32)}`);
    expect(Array.from(rb.bytes)).toEqual([1, 2, 3]);
    expect(rb.mimeType).toBe('image/png');

    // 6.3 特殊分支文案断言：INVALID_PARAMS 400 EMPTY_FILE 与 422 issues、UPSTREAM_HTTP_ERROR 403
    expect(formatApiErrorMessage('INVALID_PARAMS', 400, { reason: 'EMPTY_FILE' })).toContain('0 字节');
    expect(formatApiErrorMessage('INVALID_PARAMS', 422, { issues: [{ path: 'forcedCharset', message: '不允许的编码' }] })).toContain('forcedCharset');
    expect(formatApiErrorMessage('UPSTREAM_HTTP_ERROR', 502, { upstreamStatus: 403 })).toContain('HTTP 403');
  });

  it('httpAdapter 与 mockAdapter 同实现 ApiAdapter，Mock 全部响应样例 100% 通过契约 zod 校验', async () => {
    const httpTyped: ApiAdapter = httpAdapter;
    const mockTyped: ApiAdapter = mockAdapter;
    expect(httpTyped).toBeDefined();
    expect(mockTyped).toBeDefined();

    // Mock 健康检查、URL 抓取、文件解析、图片批次全量 schema 校验
    const health = await mockTyped.checkHealth();
    expect(HealthResponseSchema.safeParse(health).success).toBe(true);
    expect(health.apiVersion).toBe('v1');

    const fetchRes = await mockTyped.fetchByUrl({ url: 'https://mock.example.com/post' });
    expect(FetchResponseSchema.safeParse(fetchRes).success).toBe(true);
    expect(fetchRes.baseUrl).toBe(fetchRes.finalUrl);

    const fileHtml = await mockTyped.parseFile(new File(['<p>html</p>'], 'page.html'), 'utf-8');
    expect(FileParseResponseSchema.safeParse(fileHtml).success).toBe(true);
    expect(fileHtml.sourceType).toBe('html');

    const fileMhtmlMock = createMockAdapter({ fileScenario: 'mhtml' });
    const fileMhtml = await fileMhtmlMock.parseFile(new File(['mhtml-bytes'], 'page.mhtml'), 'gbk');
    expect(FileParseResponseSchema.safeParse(fileMhtml).success).toBe(true);
    expect(fileMhtml.resources.length).toBeGreaterThan(0);
    expect(WarningItemSchema.safeParse(fileMhtml.warnings[0]).success).toBe(true);

    const allReadyBatch = await createMockAdapter({ imageScenario: 'allReady' }).downloadImages({
      items: [{ clientKey: 'ck-1', sourceType: 'url', url: 'https://example.com/1.png' }],
    });
    expect(ImageBatchResponseSchema.safeParse(allReadyBatch).success).toBe(true);
    expect(allReadyBatch.items[0].relativePath).toBe(allReadyBatch.items[0].fileName ? `images/${allReadyBatch.items[0].fileName}` : null);

    const partialMock = createMockAdapter({ imageScenario: 'partialFail' });
    const partialBatch = await partialMock.downloadImages({
      items: [
        { clientKey: 'ck-1', sourceType: 'url', url: 'https://example.com/1.png' },
        { clientKey: 'ck-2', sourceType: 'url', url: 'https://example.com/2.png' },
        { clientKey: 'ck-3', sourceType: 'url', url: 'https://example.com/3.png' },
      ],
    });
    expect(ImageBatchResponseSchema.safeParse(partialBatch).success).toBe(true);
    expect(partialBatch.summary.ready).toBe(2);
    expect(partialBatch.summary.failed).toBe(1);
    expect(partialBatch.items[1].error?.code).toBe('NON_IMAGE_CONTENT');

    // Mock 模拟场景：403 SSRF、PDF NON_HTML_RESPONSE、空文件、过期资源
    const ssrfMock = createMockAdapter({ fetchScenario: 'ssrf403' });
    await expect(ssrfMock.fetchByUrl({ url: 'http://127.0.0.1:18080/' })).rejects.toMatchObject({ status: 403, code: 'SSRF_BLOCKED' });

    const pdfMock = createMockAdapter({ fetchScenario: 'pdf' });
    await expect(pdfMock.fetchByUrl({ url: 'https://example.com/a.pdf' })).rejects.toMatchObject({ status: 502, code: 'NON_HTML_RESPONSE' });

    const pdfFileMock = createMockAdapter();
    await expect(pdfFileMock.parseFile(new File(['%PDF-1.7'], 'doc.pdf'), null)).rejects.toMatchObject({ status: 415, code: 'UNSUPPORTED_FILE_TYPE' });

    const expiredMock = createMockAdapter({ resourceExpired: true });
    await expect(expiredMock.fetchResourceBytes('/api/v1/resources/' + 'a'.repeat(32))).rejects.toMatchObject({ status: 404, code: 'RESOURCE_EXPIRED' });
    const okBytes = await mockTyped.fetchResourceBytes('/api/v1/resources/' + 'a'.repeat(32));
    expect(okBytes.bytes.length).toBeGreaterThan(8);
    expect(okBytes.mimeType).toBe('image/png');

    // Mock 延迟注入配合外部 signal 取消
    const slowMock = createMockAdapter({ delayMs: 5000 });
    const ac = new AbortController();
    const slowP = slowMock.fetchByUrl({ url: 'https://example.com/slow' }, ac.signal);
    const cancelCheck = expect(slowP).rejects.toMatchObject({ code: 'CLIENT_ABORTED', requestId: null });
    ac.abort();
    await cancelCheck;
  });
});
