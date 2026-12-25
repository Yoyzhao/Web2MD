import type { ApiAdapter } from './types';
import { checkHealth } from './health';
import { fetchByUrl } from './fetchApi';
import { parseFile } from './fileApi';
import { downloadImages } from './imageApi';
import { fetchResourceBytes } from './resourceUrl';

/**
 * 真实 HTTP 适配器：应用运行默认注入的 ApiAdapter 实现，直接对接后端 /api/v1 5 个接口。
 */
export const httpAdapter: ApiAdapter = {
  checkHealth,
  fetchByUrl,
  parseFile,
  downloadImages,
  fetchResourceBytes,
};

export default httpAdapter;
