import { API_CLIENT_TIMEOUTS } from '../core/constants';
import { API_BASE, apiPath, requestResourceBytes } from './client';
import type { ResourceBytesResult } from './client';

/**
 * 把契约相对 previewUrl（/api/v1/resources/<32hex>）转换为实际请求用绝对/相对地址（拼接 VITE_API_BASE_URL）。
 */
export function resourceAbsoluteUrl(previewUrl: string): string {
  if (/^https?:\/\//i.test(previewUrl)) return previewUrl;
  if (previewUrl.startsWith('/api/')) return apiPath(previewUrl);
  if (previewUrl.startsWith('/')) return `${API_BASE}${previewUrl}`;
  return `${API_BASE}/${previewUrl}`;
}

/**
 * 拉取受控资源二进制字节（预览与导出存活终检/单 HTML 内嵌使用；非 2xx 走统一 ErrorBody/ApiError 解析）。
 */
export function fetchResourceBytes(previewUrl: string, signal?: AbortSignal): Promise<ResourceBytesResult> {
  const url = resourceAbsoluteUrl(previewUrl);
  // 直接按完整 URL 请求（apiPath 已处理 /api/v1 前缀），复用同一超时与错误映射
  return requestResourceBytes(url, API_CLIENT_TIMEOUTS.resource, signal);
}
