import { API_CLIENT_TIMEOUTS } from '../core/constants';
import { FileParseResponseSchema } from '../types/api';
import type { FileParseResponse } from '../types/api';
import { normalizeForcedCharset, requestJson } from './client';

export function parseFile(
  file: File,
  forcedCharset: string | null,
  signal?: AbortSignal,
): Promise<FileParseResponse> {
  const charset = normalizeForcedCharset(forcedCharset);
  const form = new FormData();
  form.append('file', file, file.name);
  if (charset) form.append('forcedCharset', charset);

  return requestJson('/api/v1/files/parse', {
    method: 'POST',
    formData: form,
    timeoutMs: API_CLIENT_TIMEOUTS.files,
    timeoutMessage: '文件解析超时，已保留上次结果',
    signal,
  }, FileParseResponseSchema);
}
