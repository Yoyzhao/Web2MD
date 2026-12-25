import {
  ErrorBodySchema,
  FetchResponseSchema,
  FileParseResponseSchema,
  HealthResponseSchema,
  ImageBatchResponseSchema,
  ImageDownloadItemSchema,
  ImageItemResultSchema,
} from '../types/api';
import type {
  FetchRequest,
  FetchResponse,
  FileParseResponse,
  HealthResponse,
  ImageBatchResponse,
  ImageDownloadItem,
  ImageDownloadRequest,
} from '../types/api';
import { ApiError, normalizeForcedCharset } from './client';
import type { ResourceBytesResult } from './client';
import type { ApiAdapter } from './types';

export interface MockAdapterOptions {
  delayMs?: number;
  fetchScenario?: 'normal' | 'ssrf403' | 'pdf' | 'forbidden403';
  fileScenario?: 'html' | 'mhtml' | 'zip' | 'pdf';
  imageScenario?: 'allReady' | 'partialFail' | 'allFail';
  resourceExpired?: boolean;
  resourceNotFound?: boolean;
}

function hex32(seed: string | number): string {
  let h = 0x811c9dc5;
  const s = String(seed);
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  const base = h.toString(16).padStart(8, '0');
  return (base + base + base + base).slice(0, 32);
}

function mockAbortError(): ApiError {
  return new ApiError({ status: 0, code: 'CLIENT_ABORTED', message: '已取消本次请求', details: {}, requestId: null });
}

function sleepWithSignal(ms: number, signal?: AbortSignal): Promise<void> {
  if (signal?.aborted) return Promise.reject(mockAbortError());
  if (ms <= 0) return Promise.resolve();
  return new Promise<void>((resolve, reject) => {
    const timer = setTimeout(() => {
      signal?.removeEventListener('abort', onAbort);
      resolve();
    }, ms);
    const onAbort = () => {
      clearTimeout(timer);
      reject(mockAbortError());
    };
    signal?.addEventListener('abort', onAbort, { once: true });
  });
}

function throwMockDomainError(status: number, code: string, message: string, details: Record<string, unknown>): never {
  const requestId = hex32(code + Date.now().toString(16));
  const body = ErrorBodySchema.parse({ error: { code, message, details, requestId } });
  throw new ApiError({
    status,
    code: body.error.code,
    message: body.error.message,
    details: body.error.details,
    requestId: body.error.requestId,
  });
}

export function createMockFetchResponse(req: FetchRequest): FetchResponse {
  const html = `<!DOCTYPE html><html><head><meta charset="utf-8"><title>Mock 技术示例文章</title></head><body><main><article><h1>Mock 技术示例文章</h1><p>这是一篇由 Mock 适配器生成的技术文章正文，包含足够文本用于验证前端流水线转换与左右对比展示，不依赖外部网络。</p><p>示例链接：<a href="/docs/intro">产品文档</a></p><img src="https://cdn.example.com/mock-pic.png" alt="示例配图"></article></main></body></html>`;
  return FetchResponseSchema.parse({
    html,
    baseUrl: req.url,
    finalUrl: req.url,
    title: 'Mock 技术示例文章',
    charset: req.forcedCharset || 'utf-8',
    sourceType: 'url',
    warnings: [],
  });
}

export function createMockFileResponse(file: File, forcedCharset: string | null, scenario: 'html' | 'mhtml' | 'zip' = 'html'): FileParseResponse {
  const charset = normalizeForcedCharset(forcedCharset);
  const html = `<!DOCTYPE html><html><head><meta charset="utf-8"><title>${escapeHtml(file.name)}</title></head><body><article><h1>${escapeHtml(file.name)}</h1><p>来自本地文件解析（Mock）的正文内容，验证文件输入切片与内嵌资源映射链路完整可用。</p><img src="assets/pic-1.png" alt="包内图片"></article></body></html>`;
  const rid = hex32('res:' + file.name);
  return FileParseResponseSchema.parse({
    sourceType: scenario,
    html,
    baseUrl: scenario === 'html' ? '' : 'https://saved.example.com/',
    title: file.name.replace(/\.[^.]+$/, '') || '本地网页',
    charset: charset || 'utf-8',
    warnings: charset ? [{ code: 'CHARSET_FORCED', message: `已按手动指定编码 ${charset} 解码`, details: { charset } }] : [],
    resourceSetId: hex32('set:' + file.name),
    resources: scenario === 'html' ? [] : [
      {
        resourceId: rid,
        kind: 'image',
        refs: ['assets/pic-1.png'],
        resolvedUrl: null,
        previewUrl: `/api/v1/resources/${rid}`,
        mimeType: 'image/png',
        byteSize: 256,
      },
    ],
  });
}

function escapeHtml(s: string): string {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

export function createMockImageBatch(req: ImageDownloadRequest, scenario: 'allReady' | 'partialFail' | 'allFail' = 'allReady'): ImageBatchResponse {
  const items = req.items.map((it, idx) => {
    const rid = hex32('img-res:' + it.clientKey);
    const failThis = scenario === 'allFail' || (scenario === 'partialFail' && idx % 2 === 1);
    const item = !failThis
      ? ImageItemResultSchema.parse({
          clientKey: it.clientKey,
          status: 'ready',
          fileName: `img-${String(idx + 1).padStart(3, '0')}-${rid.slice(0, 6)}.png`,
          relativePath: `images/img-${String(idx + 1).padStart(3, '0')}-${rid.slice(0, 6)}.png`,
          mimeType: 'image/png',
          ext: '.png',
          byteSize: 1024,
          resourceId: rid,
          previewUrl: `/api/v1/resources/${rid}`,
          fromCache: false,
          error: null,
        })
      : ImageItemResultSchema.parse({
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
          error: { code: 'NON_IMAGE_CONTENT', message: '返回非图片内容，可能被防盗链拦截', details: { upstreamStatus: 200 } },
        });
    return item;
  });
  const ready = items.filter((i) => i.status === 'ready').length;
  return ImageBatchResponseSchema.parse({
    batchId: hex32('batch:' + items.map((i) => i.clientKey).join(',')),
    items,
    summary: { total: items.length, ready, failed: items.length - ready, skipped: 0 },
  });
}

export function createMockErrorBody(code: string, message: string, details: Record<string, unknown> = {}) {
  return ErrorBodySchema.parse({
    error: { code, message, details, requestId: hex32('err:' + code) },
  });
}

/**
 * 离线/测试 Mock 适配器：全部响应 fixture 经真实 zod schema 校验，支持延迟注入与 403/PDF/部分失败/资源过期模拟。
 */
export function createMockAdapter(initialOptions: MockAdapterOptions = {}): ApiAdapter {
  const state: MockAdapterOptions = { ...initialOptions };

  return {
    async checkHealth(signal?: AbortSignal): Promise<HealthResponse> {
      await sleepWithSignal(state.delayMs ?? 0, signal);
      return HealthResponseSchema.parse({ status: 'ok', version: '1.0.0-mock', apiVersion: 'v1' });
    },

    async fetchByUrl(req: FetchRequest, signal?: AbortSignal): Promise<FetchResponse> {
      await sleepWithSignal(state.delayMs ?? 0, signal);
      const scenario = state.fetchScenario || 'normal';
      if (scenario === 'ssrf403') {
        throwMockDomainError(403, 'SSRF_BLOCKED', '目标地址指向内网或本机，已被安全策略拦截', { host: '127.0.0.1', blockedCategory: 'loopback' });
      }
      if (scenario === 'forbidden403') {
        throwMockDomainError(502, 'UPSTREAM_HTTP_ERROR', '上游返回 403', { upstreamStatus: 403 });
      }
      if (scenario === 'pdf') {
        throwMockDomainError(502, 'NON_HTML_RESPONSE', '该链接返回的不是 HTML 网页（application/pdf）', { contentType: 'application/pdf' });
      }
      return createMockFetchResponse(req);
    },

    async parseFile(file: File, forcedCharset: string | null, signal?: AbortSignal): Promise<FileParseResponse> {
      await sleepWithSignal(state.delayMs ?? 0, signal);
      if (file.size === 0) {
        throwMockDomainError(400, 'INVALID_PARAMS', '上传的文件为空（0 字节）', { reason: 'EMPTY_FILE', byteSize: 0 });
      }
      if (file.name.toLowerCase().endsWith('.pdf') || state.fileScenario === 'pdf') {
        throwMockDomainError(415, 'UNSUPPORTED_FILE_TYPE', '不支持的文件格式，仅支持 .html、.htm、.mhtml、.mht、.zip 文件', { fileName: file.name });
      }
      const scenario =
        state.fileScenario === 'mhtml' || /\.mht(ml)?$/i.test(file.name)
          ? 'mhtml'
          : state.fileScenario === 'zip' || /\.zip$/i.test(file.name)
            ? 'zip'
            : 'html';
      return createMockFileResponse(file, forcedCharset, scenario);
    },

    async downloadImages(req: ImageDownloadRequest, signal?: AbortSignal): Promise<ImageBatchResponse> {
      // 校验请求项本身契约合规（strict clientKey/url/dataUri）
      req.items.forEach((it: ImageDownloadItem) => ImageDownloadItemSchema.parse(it));
      await sleepWithSignal(state.delayMs ?? 0, signal);
      return createMockImageBatch(req, state.imageScenario || 'allReady');
    },

    async fetchResourceBytes(_previewUrl: string, signal?: AbortSignal): Promise<ResourceBytesResult> {
      await sleepWithSignal(state.delayMs ?? 0, signal);
      if (state.resourceExpired) {
        throwMockDomainError(404, 'RESOURCE_EXPIRED', '临时资源已过期（超过存活时限）', { limit: 'ttlSeconds' });
      }
      if (state.resourceNotFound) {
        throwMockDomainError(404, 'RESOURCE_NOT_FOUND', '临时资源已不存在', {});
      }
      // 1×1 PNG 魔数有效字节
      const bytes = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 1, 2, 3, 4]);
      return { bytes, mimeType: 'image/png' };
    },
  };
}

export const mockAdapter: ApiAdapter = createMockAdapter();
