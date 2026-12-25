import { API_CLIENT_TIMEOUTS } from '../core/constants';
import { ImageBatchResponseSchema, ImageDownloadRequestSchema, assertBatchMatchesRequest } from '../types/api';
import type { ImageBatchResponse, ImageDownloadRequest } from '../types/api';
import { ApiError, requestJson } from './client';

export function downloadImages(
  req: ImageDownloadRequest,
  signal?: AbortSignal,
): Promise<ImageBatchResponse> {
  // .strict() 请求模型校验（拒绝多余键与重复/超长 clientKey、非 http(s) url 等）
  const valid = ImageDownloadRequestSchema.safeParse({
    items: req.items,
    ...(req.baseUrl !== undefined ? { baseUrl: req.baseUrl } : {}),
    ...(req.allowPrivate !== undefined ? { allowPrivate: req.allowPrivate } : {}),
  });
  if (!valid.success) {
    return Promise.reject(
      new ApiError({
        status: 0,
        code: 'CLIENT_INVALID_PARAMS',
        message: '图片下载请求参数不符合接口契约要求',
        details: { issues: valid.error.issues.map((i) => ({ path: i.path.join('.'), message: i.message })) },
        requestId: null,
      }),
    );
  }

  return requestJson('/api/v1/images/download', {
    method: 'POST',
    jsonBody: valid.data,
    timeoutMs: API_CLIENT_TIMEOUTS.images,
    timeoutMessage: '图片下载超时，已完成子批结果保留',
    signal,
    extraCheck: (data) => assertBatchMatchesRequest(data as ImageBatchResponse, valid.data.items),
  }, ImageBatchResponseSchema);
}
