import { z } from 'zod';
import { CONTRACT_FORMAT_ERROR_MESSAGE, ErrorBodySchema, FORCED_CHARSET_VALUES } from '../types/api';
import type { ForcedCharsetLabel } from '../types/api';
import type { ApiErrorShape, UiRecoveryAction } from '../types/models';

export const API_BASE: string = String((import.meta.env?.VITE_API_BASE_URL as string | undefined) || '').replace(/\/+$/, '');

export function apiPath(apiV1SubPath: string): string {
  const sub = apiV1SubPath.startsWith('/') ? apiV1SubPath : `/${apiV1SubPath}`;
  return `${API_BASE}${sub}`;
}

export interface ApiErrorInit {
  status: number;
  code: string;
  message: string;
  details?: Record<string, unknown>;
  requestId?: string | null;
}

export class ApiError extends Error implements ApiErrorShape {
  readonly status: number;
  readonly code: string;
  readonly details: Record<string, unknown>;
  readonly requestId: string | null;

  constructor(init: ApiErrorInit) {
    super(init.message);
    this.name = 'ApiError';
    this.status = init.status;
    this.code = init.code;
    this.details = init.details ? { ...init.details } : {};
    this.requestId = init.requestId ?? null;
  }
}

/** 2xx 响应 schema/不变量校验失败专用错误：绝不伪造后端 error.code，界面提示固定契约文案。 */
export class ClientContractError extends ApiError {
  constructor(requestId: string | null, httpStatus: number) {
    super({
      status: httpStatus,
      code: 'CLIENT_CONTRACT_ERROR',
      message: CONTRACT_FORMAT_ERROR_MESSAGE,
      details: {},
      requestId,
    });
    this.name = 'ClientContractError';
  }
}

export function isClientAbortError(err: unknown): boolean {
  if (err instanceof ApiError) return err.code === 'CLIENT_ABORTED';
  return !!err && typeof err === 'object' && (err as { name?: unknown }).name === 'AbortError';
}

export function normalizeForcedCharset(raw: string | null | undefined): ForcedCharsetLabel | null {
  if (!raw || !raw.trim()) return null;
  const lower = raw.trim().toLowerCase();
  if (lower === 'auto') return null;
  if ((FORCED_CHARSET_VALUES as readonly string[]).includes(lower)) {
    return lower as ForcedCharsetLabel;
  }
  throw new ApiError({
    status: 0,
    code: 'CLIENT_INVALID_PARAMS',
    message: '不支持的字符编码选项，请选择 UTF-8 / GBK / Big5 等允许值',
    details: { charset: lower },
    requestId: null,
  });
}

function readDetailsString(details: Record<string, unknown>, key: string): string | undefined {
  const v = details[key];
  return typeof v === 'string' && v.length > 0 ? v : undefined;
}

function readDetailsNumber(details: Record<string, unknown>, key: string): number | undefined {
  const v = details[key];
  return typeof v === 'number' && Number.isFinite(v) ? v : undefined;
}

function readFirstIssue(details: Record<string, unknown>): { path: string; message: string } | null {
  const issues = details.issues;
  if (!Array.isArray(issues) || issues.length === 0) return null;
  const first = issues[0] as { path?: unknown; message?: unknown } | null;
  if (!first || typeof first !== 'object') return null;
  return {
    path: typeof first.path === 'string' ? first.path : '',
    message: typeof first.message === 'string' ? first.message : '',
  };
}

/**
 * 契约 6.3 整体错误码 → 中文提示文案映射（服务端 message 作后备，客户端内部码单独映射）。
 */
export function formatApiErrorMessage(
  code: string,
  status: number,
  details: Record<string, unknown>,
  serverMessage?: string,
  requestId?: string | null,
): string {
  switch (code) {
    case 'INVALID_URL':
      return '链接格式不正确，请输入完整且不含账号密码的 http/https 地址';
    case 'UNSUPPORTED_PROTOCOL':
      return '仅支持 http/https 链接，不支持本地文件或其他协议';
    case 'BATCH_EMPTY':
      return '没有需要下载的图片，请先开启本地下载或检查图片候选';
    case 'BATCH_ITEMS_EXCEEDED':
      return '图片数量超过单次 200 张上限，请重试或分批处理';
    case 'ZIP_CORRUPT':
      return '压缩包已损坏或不是有效的 ZIP 文件，请重新打包后上传';
    case 'ZIP_SLIP_DETECTED':
      return '压缩包包含不安全的路径或符号链接条目，已拒绝解压（未写出任何目录外文件）';
    case 'ZIP_ENCRYPTED':
      return '压缩包已加密，暂不支持密码解压；请解压后重新打包网页文件夹或使用 MHTML';
    case 'ZIP_LIMIT_EXCEEDED':
      return '压缩包超过安全上限（条目 ≤2000 个、解压总量 ≤50MB），建议只打包必要网页目录或另存为 MHTML';
    case 'ZIP_NO_HTML':
      return '压缩包内未找到网页 HTML 文件，请确认打包的是浏览器另存的完整网页目录';
    case 'MHTML_CORRUPT':
      return '网页归档文件（MHTML）结构损坏或超出复杂度限制，请重新用浏览器“网页，单个文件”保存';
    case 'MHTML_NO_HTML':
      return '该 MHTML 文件中未找到网页正文（text/html）部件';
    case 'INVALID_RESOURCE_ID':
      return '临时资源引用无效，正在按在线原图/重新导入恢复';
    case 'SSRF_BLOCKED': {
      const cat = readDetailsString(details, 'blockedCategory');
      const base = '目标地址指向内网或本机，已被安全策略拦截';
      if (cat === 'loopback' || cat === 'private' || cat === 'cgnat') {
        return `${base}。如确为本机/内网页面，可勾选「允许抓取内网/本机地址」后重试（链路本地与保留地址不放行）`;
      }
      if (cat === 'linkLocal' || cat === 'unspecified' || cat === 'multicast') {
        return `${base}。该特殊地址属于安全恒拒范围，不支持开启内网开关放行`;
      }
      return base;
    }
    case 'REDIRECT_SSRF_BLOCKED':
      return '页面跳转目标指向受保护的内网/本机地址，已被拦截';
    case 'NOT_FOUND':
      return '接口路径不存在，请确认前后端版本一致（开发联调提示：HTTP 404）';
    case 'RESOURCE_NOT_FOUND':
      return '临时资源已不存在（可能后端已重启或已清理），请重新导入原文件或重新下载图片';
    case 'RESOURCE_EXPIRED':
      return '临时资源已过期（超过存活时限），请重新导入原文件或重新下载图片';
    case 'PAYLOAD_TOO_LARGE':
      return '内容大小超过上限（上传文件 ≤20MB / 网页 HTML ≤10MB / 请求体 ≤25MB）';
    case 'UNSUPPORTED_FILE_TYPE':
      return '不支持的文件格式，仅支持 .html、.htm、.mhtml、.mht、.zip 文件';
    case 'INVALID_PARAMS': {
      if (readDetailsString(details, 'reason') === 'EMPTY_FILE' || status === 400) {
        return '上传的文件为空（0 字节）';
      }
      const issue = readFirstIssue(details);
      if (issue && issue.path) {
        return issue.message
          ? `请求参数不符合要求（字段：${issue.path}）：${issue.message}`
          : `请求参数不符合要求（字段：${issue.path}）`;
      }
      return requestId ? `请求参数不符合要求（请求编号：${requestId}）` : '请求参数不符合要求，请检查输入后重试';
    }
    case 'ENCODING_DECODE_FAILED':
      return '无法按当前字符编码解码文件/网页，请在字符编码下拉中手动选择 GBK / Big5 / UTF-8 后重试';
    case 'INTERNAL_ERROR':
      return requestId
        ? `后端处理出现异常（请求编号：${requestId}），请重试；若持续出现可改用文件导入`
        : '后端处理出现异常，请重试；若持续出现可改用文件导入';
    case 'UPSTREAM_HTTP_ERROR': {
      const us = readDetailsNumber(details, 'upstreamStatus');
      if (us === 403) return '目标站点拒绝访问（HTTP 403，可能有反爬或防盗链），可尝试浏览器另存为网页文件后导入';
      if (us === 404) return '目标页面不存在或已删除（HTTP 404）';
      if (us !== undefined) return `目标站点返回异常状态（HTTP ${us}），请稍后重试或改用文件导入`;
      return '目标站点返回异常状态，请稍后重试或改用文件导入';
    }
    case 'NON_HTML_RESPONSE': {
      const ct = readDetailsString(details, 'contentType') || readDetailsString(details, 'limit') || '非 HTML 类型';
      return `该链接返回的不是 HTML 网页（返回类型：${ct}），如需查看请直接下载或改用网页文件导入`;
    }
    case 'REDIRECT_LIMIT_EXCEEDED':
      return '页面重定向次数超过 5 次上限，已中止抓取';
    case 'DNS_RESOLVE_FAILED':
      return '无法解析该域名的网络地址（DNS 失败），请检查网址拼写与网络连接';
    case 'UPSTREAM_CONNECT_FAILED':
      return '无法连接到目标服务器，目标可能未开放或拒绝连接';
    case 'UPSTREAM_TIMEOUT':
      return '目标站点响应超时，请稍后重试；若该站需登录态或访问缓慢，可改用浏览器另存网页文件导入';
    case 'CLIENT_TIMEOUT':
      return '请求超时，已保留上次结果，请重试';
    case 'NETWORK_ERROR':
      return '无法连接后端服务（网络异常或后端未启动），请检查后端连接后重试';
    case 'CLIENT_ABORTED':
      return '已取消本次请求';
    default:
      return serverMessage && serverMessage.trim() ? serverMessage : `请求失败（${code || `HTTP ${status}`}）`;
  }
}

/**
 * 契约 6.3 错误码 → 可用恢复动作（key 属于 UiRecoveryActionKey 11 封闭集合，供 AlertStack 分发）。
 */
export function buildApiErrorRecoveryActions(
  code: string,
  status: number,
  details: Record<string, unknown>,
): UiRecoveryAction[] {
  switch (code) {
    case 'INVALID_URL':
      return [{ key: 'focus-url', label: '检查 URL', primary: true }];
    case 'UNSUPPORTED_PROTOCOL':
    case 'REDIRECT_SSRF_BLOCKED':
    case 'REDIRECT_LIMIT_EXCEEDED':
    case 'NON_HTML_RESPONSE':
      return [{ key: 'switch-to-file', label: '改用网页文件导入', primary: true }];
    case 'PAYLOAD_TOO_LARGE': {
      const limit = readDetailsString(details, 'limit');
      return limit === 'fileBytes'
        ? [{ key: 'reselect-file', label: '重新选择文件', primary: true }]
        : [{ key: 'switch-to-file', label: '改用网页文件导入', primary: true }];
    }
    case 'BATCH_ITEMS_EXCEEDED':
      return [{ key: 'open-image-help', label: '查看图片候选说明' }];
    case 'BATCH_EMPTY':
      return [];
    case 'ZIP_CORRUPT':
    case 'ZIP_NO_HTML':
      return [
        { key: 'reselect-file', label: '重新选择文件', primary: true },
        { key: 'expand-save-guide', label: '展开另存指引' },
      ];
    case 'ZIP_SLIP_DETECTED':
      return [{ key: 'reselect-file', label: '重新选择文件', primary: true }];
    case 'ZIP_ENCRYPTED':
      return [{ key: 'expand-save-guide', label: '展开另存指引', primary: true }];
    case 'ZIP_LIMIT_EXCEEDED':
      return [
        { key: 'expand-save-guide', label: '展开另存指引', primary: true },
        { key: 'reselect-file', label: '重新选择文件' },
      ];
    case 'MHTML_CORRUPT':
      return [
        { key: 'reselect-file', label: '重新选择文件', primary: true },
        { key: 'expand-save-guide', label: '展开另存指引' },
      ];
    case 'MHTML_NO_HTML':
      return [{ key: 'reselect-file', label: '重新选择文件', primary: true }];
    case 'INVALID_RESOURCE_ID':
    case 'RESOURCE_NOT_FOUND':
    case 'RESOURCE_EXPIRED':
      return [{ key: 'reimport-source-file', label: '重新导入原文件', primary: true }];
    case 'SSRF_BLOCKED': {
      const cat = readDetailsString(details, 'blockedCategory');
      const hardDeny = cat === 'linkLocal' || cat === 'unspecified' || cat === 'multicast';
      const actions: UiRecoveryAction[] = [{ key: 'switch-to-file', label: '改用网页文件导入', primary: !hardDeny }];
      if (!hardDeny) actions.push({ key: 'focus-private-option', label: '检查内网授权设置' });
      return actions;
    }
    case 'NOT_FOUND':
      return [{ key: 'recheck-health', label: '重新检测后端连接', primary: true }];
    case 'UNSUPPORTED_FILE_TYPE':
      return [{ key: 'reselect-file', label: '重新选择文件', primary: true }];
    case 'INVALID_PARAMS':
      if (readDetailsString(details, 'reason') === 'EMPTY_FILE' || status === 400) {
        return [{ key: 'reselect-file', label: '重新选择文件', primary: true }];
      }
      return [{ key: 'focus-invalid-field', label: '检查参数', primary: true }];
    case 'ENCODING_DECODE_FAILED':
      return [
        { key: 'focus-charset', label: '调整字符编码重试', primary: true },
        { key: 'retry-request', label: '重试' },
      ];
    case 'INTERNAL_ERROR':
      return [
        { key: 'retry-request', label: '重试', primary: true },
        { key: 'switch-to-file', label: '改用网页文件导入' },
      ];
    case 'UPSTREAM_HTTP_ERROR': {
      const us = readDetailsNumber(details, 'upstreamStatus');
      return us === 403
        ? [{ key: 'switch-to-file', label: '改用网页文件导入', primary: true }]
        : [{ key: 'retry-request', label: '重试', primary: true }];
    }
    case 'DNS_RESOLVE_FAILED':
      return [{ key: 'focus-url', label: '检查 URL', primary: true }];
    case 'UPSTREAM_CONNECT_FAILED':
    case 'UPSTREAM_TIMEOUT':
      return [
        { key: 'retry-request', label: '重试', primary: true },
        { key: 'switch-to-file', label: '改用网页文件导入' },
      ];
    case 'CLIENT_TIMEOUT':
    case 'NETWORK_ERROR':
      return [
        { key: 'retry-request', label: '重试', primary: true },
        { key: 'switch-to-file', label: '改用网页文件导入' },
      ];
    default:
      return [];
  }
}

export interface RequestJsonOptions {
  method?: 'GET' | 'POST';
  jsonBody?: unknown;
  formData?: FormData;
  timeoutMs: number;
  timeoutMessage?: string;
  signal?: AbortSignal;
  extraCheck?: (data: unknown) => void;
}

export interface ResourceBytesResult {
  bytes: Uint8Array;
  mimeType: string;
}

async function withClientTimeout<T>(
  timeoutMs: number,
  externalSignal: AbortSignal | undefined,
  timeoutMessage: string | undefined,
  run: (signal: AbortSignal) => Promise<T>,
): Promise<T> {
  const controller = new AbortController();
  let timedOut = false;

  const onExternalAbort = () => {
    controller.abort();
  };
  if (externalSignal) {
    if (externalSignal.aborted) controller.abort();
    else externalSignal.addEventListener('abort', onExternalAbort, { once: true });
  }

  const timer = setTimeout(() => {
    timedOut = true;
    controller.abort();
  }, timeoutMs);

  // 即使底层 fetch 实现未及时响应 abort，race 也在信号中止时立即拒绝并进入统一错误映射
  const abortReject = new Promise<never>((_resolve, reject) => {
    const onAbortReject = () => {
      reject(new DOMException('Aborted', 'AbortError'));
    };
    if (controller.signal.aborted) onAbortReject();
    else controller.signal.addEventListener('abort', onAbortReject, { once: true });
  });

  try {
    return await Promise.race([run(controller.signal), abortReject]);
  } catch (err) {
    // 已构造好的 HTTP 业务 ApiError（含 15s 服务端 504）优先原样传递，绝不覆盖成客户端超时
    if (err instanceof ApiError) throw err;
    if (externalSignal?.aborted || (controller.signal.aborted && !timedOut)) {
      throw new ApiError({
        status: 0,
        code: 'CLIENT_ABORTED',
        message: '已取消本次请求',
        details: {},
        requestId: null,
      });
    }
    if (timedOut) {
      throw new ApiError({
        status: 0,
        code: 'CLIENT_TIMEOUT',
        message: timeoutMessage || formatApiErrorMessage('CLIENT_TIMEOUT', 0, {}),
        details: { timeoutMs },
        requestId: null,
      });
    }
    if (err instanceof Error && err.name === 'AbortError') {
      throw new ApiError({
        status: 0,
        code: 'CLIENT_ABORTED',
        message: '已取消本次请求',
        details: {},
        requestId: null,
      });
    }
    throw new ApiError({
      status: 0,
      code: 'NETWORK_ERROR',
      message: formatApiErrorMessage('NETWORK_ERROR', 0, {}),
      details: {},
      requestId: null,
    });
  } finally {
    clearTimeout(timer);
    externalSignal?.removeEventListener('abort', onExternalAbort);
  }
}

function readHeaderRequestId(res: Response): string | null {
  const raw = res.headers.get('X-Request-Id');
  return raw && raw.trim() ? raw.trim() : null;
}

async function readBodyTextSafe(res: Response): Promise<string> {
  try {
    return await res.text();
  } catch {
    return '';
  }
}

async function throwForNon2xx(res: Response): Promise<never> {
  const headerRid = readHeaderRequestId(res);
  const text = await readBodyTextSafe(res);

  if (text) {
    let json: unknown;
    try {
      json = JSON.parse(text);
    } catch {
      json = undefined;
    }
    if (json !== undefined) {
      const parsed = ErrorBodySchema.safeParse(json);
      if (parsed.success) {
        const e = parsed.data.error;
        if (headerRid && headerRid !== e.requestId) {
          // 契约 6.2.2：以 body.error.requestId 为准并 console.warn 诊断一次
          console.warn('[w2m] 响应头 X-Request-Id 与 error.requestId 不一致', { headerRid, bodyRequestId: e.requestId });
        }
        const requestId = e.requestId || headerRid;
        throw new ApiError({
          status: res.status,
          code: e.code,
          message: formatApiErrorMessage(e.code, res.status, e.details, e.message, requestId),
          details: e.details,
          requestId,
        });
      }
    }
  }

  // 非 JSON 错误体（如反向代理 HTML 502）：5xx 映射 INTERNAL_ERROR，requestId 用响应头兜底
  const fallbackCode = res.status >= 500 ? 'INTERNAL_ERROR' : `HTTP_${res.status}`;
  throw new ApiError({
    status: res.status,
    code: fallbackCode,
    message:
      fallbackCode === 'INTERNAL_ERROR'
        ? formatApiErrorMessage('INTERNAL_ERROR', res.status, {}, undefined, headerRid)
        : `请求失败（HTTP ${res.status}），请检查后端服务状态后重试`,
    details: {},
    requestId: headerRid,
  });
}

export async function requestJson<T>(
  apiV1SubPath: string,
  opts: RequestJsonOptions,
  schema: z.ZodType<T>,
): Promise<T> {
  const headers: Record<string, string> = { Accept: 'application/json' };
  let body: BodyInit | undefined;
  if (opts.formData) {
    body = opts.formData; // FormData 不手动设 Content-Type，由浏览器自动带 boundary
  } else if (opts.jsonBody !== undefined) {
    headers['Content-Type'] = 'application/json';
    body = JSON.stringify(opts.jsonBody);
  }

  return withClientTimeout(opts.timeoutMs, opts.signal, opts.timeoutMessage, async (signal) => {
    const res = await fetch(apiPath(apiV1SubPath), {
      method: opts.method || 'GET',
      headers,
      body,
      signal,
      cache: 'no-store',
    });

    if (!res.ok) await throwForNon2xx(res);

    const headerRid = readHeaderRequestId(res);
    const text = await res.text();
    let parsedJson: unknown;
    try {
      parsedJson = JSON.parse(text);
    } catch {
      console.warn('[w2m] 2xx 响应非合法 JSON', { status: res.status, requestId: headerRid });
      throw new ClientContractError(headerRid, res.status);
    }

    const parsed = schema.safeParse(parsedJson);
    if (!parsed.success) {
      console.warn('[w2m] 2xx 响应未通过契约 schema 校验', { status: res.status, requestId: headerRid, issues: parsed.error.issues });
      throw new ClientContractError(headerRid, res.status);
    }

    if (opts.extraCheck) {
      try {
        opts.extraCheck(parsed.data);
      } catch (checkErr) {
        console.warn('[w2m] 响应跨字段一致性核对失败', { requestId: headerRid, error: String(checkErr) });
        throw new ClientContractError(headerRid, res.status);
      }
    }

    return parsed.data;
  });
}

export async function requestResourceBytes(
  previewUrl: string,
  timeoutMs: number,
  signal?: AbortSignal,
): Promise<ResourceBytesResult> {
  const subPath = previewUrl.startsWith(API_BASE + '/api/') && API_BASE ? previewUrl.slice(API_BASE.length) : previewUrl;
  const url = subPath.startsWith('/') ? apiPath(subPath) : previewUrl;

  return withClientTimeout(timeoutMs, signal, '资源读取超时，请重试', async (sig) => {
    const res = await fetch(url, { method: 'GET', cache: 'no-store', signal: sig });
    if (!res.ok) await throwForNon2xx(res);
    const buf = await res.arrayBuffer();
    const ct = (res.headers.get('Content-Type') || 'application/octet-stream').split(';')[0].trim() || 'application/octet-stream';
    return { bytes: new Uint8Array(buf), mimeType: ct };
  });
}
