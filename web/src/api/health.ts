import { API_CLIENT_TIMEOUTS } from '../core/constants';
import { HealthResponseSchema } from '../types/api';
import type { HealthResponse } from '../types/api';
import { requestJson } from './client';

export function checkHealth(signal?: AbortSignal): Promise<HealthResponse> {
  return requestJson('/api/v1/health', {
    method: 'GET',
    timeoutMs: API_CLIENT_TIMEOUTS.health,
    timeoutMessage: '后端健康检测超时',
    signal,
  }, HealthResponseSchema);
}
