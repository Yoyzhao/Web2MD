import { API_CLIENT_TIMEOUTS } from '../core/constants';
import { FetchRequestSchema, FetchResponseSchema } from '../types/api';
import type { FetchRequest, FetchResponse } from '../types/api';
import { ApiError, requestJson } from './client';

export function fetchByUrl(req: FetchRequest, signal?: AbortSignal): Promise<FetchResponse> {
  // 严格 camelCase 3 键请求体（绝不 spread ConversionSettings 或 SessionState），先过请求 schema
  const payload = {
    url: req.url,
    allowPrivate: req.allowPrivate ?? false,
    ...(req.forcedCharset ? { forcedCharset: req.forcedCharset } : {}),
  };
  const valid = FetchRequestSchema.safeParse(payload);
  if (!valid.success) {
    throw new ApiError({
      status: 0,
      code: 'CLIENT_INVALID_PARAMS',
      message: '仅支持 http/https 链接，请输入完整且不含账号密码的地址',
      details: { issues: valid.error.issues.map((i) => ({ path: i.path.join('.'), message: i.message })) },
      requestId: null,
    });
  }

  return requestJson('/api/v1/fetch', {
    method: 'POST',
    jsonBody: valid.data,
    timeoutMs: API_CLIENT_TIMEOUTS.fetch,
    timeoutMessage: '抓取超时，已保留上次结果',
    signal,
  }, FetchResponseSchema);
}
