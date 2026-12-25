import type {
  FetchRequest,
  FetchResponse,
  FileParseResponse,
  HealthResponse,
  ImageBatchResponse,
  ImageDownloadRequest,
} from '../types/api';
import type { ResourceBytesResult } from './client';

/**
 * 会话控制器依赖的 API 适配接口：httpAdapter（真实 HTTP）与 mockAdapter（Mock）必须同签名实现。
 */
export interface ApiAdapter {
  checkHealth(signal?: AbortSignal): Promise<HealthResponse>;
  fetchByUrl(req: FetchRequest, signal?: AbortSignal): Promise<FetchResponse>;
  parseFile(file: File, forcedCharset: string | null, signal?: AbortSignal): Promise<FileParseResponse>;
  downloadImages(req: ImageDownloadRequest, signal?: AbortSignal): Promise<ImageBatchResponse>;
  fetchResourceBytes(previewUrl: string, signal?: AbortSignal): Promise<ResourceBytesResult>;
}
