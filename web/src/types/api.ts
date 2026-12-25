import { z } from 'zod';

export const HEX32_RE = /^[0-9a-f]{32}$/;
export const DATA_URI_IMAGE_RE = /^data:image\/[a-z0-9.+-]+;base64,/i;

export function isHttpUrl(raw: string): boolean {
  try {
    const u = new URL(raw);
    return (u.protocol === 'http:' || u.protocol === 'https:') && u.username === '' && u.password === '';
  } catch {
    return false;
  }
}

export function hasUserInfo(raw: string): boolean {
  try {
    const u = new URL(raw);
    return u.username !== '' || u.password !== '';
  } catch {
    return true;
  }
}

export const FORCED_CHARSET_VALUES = ['utf-8', 'gbk', 'gb18030', 'big5', 'gb2312'] as const;
export type ForcedCharsetLabel = (typeof FORCED_CHARSET_VALUES)[number];

export const WarningItemSchema = z.object({
  code: z.string(),
  message: z.string().min(1),
  details: z.record(z.string(), z.unknown()).default({}),
});
export type WarningItemDto = z.infer<typeof WarningItemSchema>;

export const HealthResponseSchema = z.object({
  status: z.literal('ok'),
  version: z.string().min(1),
  apiVersion: z.literal('v1'),
});
export type HealthResponse = z.infer<typeof HealthResponseSchema>;

export const FetchRequestSchema = z
  .object({
    url: z.string().trim().min(1).max(8192),
    allowPrivate: z.boolean().optional(),
    forcedCharset: z.enum(FORCED_CHARSET_VALUES).nullable().optional(),
  })
  .strict()
  .superRefine((val, ctx) => {
    if (!isHttpUrl(val.url)) {
      ctx.addIssue({ code: 'custom', path: ['url'], message: 'url 必须为不含 userinfo 的 http(s) 地址' });
    }
  });
export type FetchRequest = z.infer<typeof FetchRequestSchema>;

export const FetchResponseSchema = z
  .object({
    html: z.string().min(1),
    baseUrl: z.string(),
    finalUrl: z.string(),
    title: z.string().min(1).nullable(),
    charset: z.string().min(1),
    sourceType: z.literal('url'),
    warnings: z.array(WarningItemSchema),
  })
  .superRefine((val, ctx) => {
    if (!isHttpUrl(val.finalUrl)) {
      ctx.addIssue({ code: 'custom', path: ['finalUrl'], message: 'finalUrl 必须为合法 http(s) URL' });
    }
    if (val.baseUrl !== val.finalUrl) {
      ctx.addIssue({ code: 'custom', path: ['baseUrl'], message: 'baseUrl 必须等于 finalUrl' });
    }
    if (val.title !== null && val.title.trim().length === 0) {
      ctx.addIssue({ code: 'custom', path: ['title'], message: 'title 非 null 时不能为空或纯空白' });
    }
  });
export type FetchResponse = z.infer<typeof FetchResponseSchema>;

export const EmbeddedResourceSchema = z
  .object({
    resourceId: z.string().regex(HEX32_RE),
    kind: z.enum(['image', 'stylesheet', 'font', 'other']),
    refs: z.array(z.string()).min(1),
    resolvedUrl: z.string().nullable(),
    previewUrl: z.string(),
    mimeType: z.string().min(1),
    byteSize: z.number().int().min(1).max(10485760),
  })
  .superRefine((val, ctx) => {
    if (val.previewUrl !== `/api/v1/resources/${val.resourceId}`) {
      ctx.addIssue({ code: 'custom', path: ['previewUrl'], message: 'previewUrl 必须由 resourceId 推导' });
    }
    if (val.resolvedUrl !== null && !isHttpUrl(val.resolvedUrl)) {
      ctx.addIssue({ code: 'custom', path: ['resolvedUrl'], message: 'resolvedUrl 非 null 时必须为合法 http(s) URL' });
    }
  });
export type EmbeddedResource = z.infer<typeof EmbeddedResourceSchema>;

export const FileParseResponseSchema = z
  .object({
    sourceType: z.enum(['html', 'mhtml', 'zip']),
    html: z.string().min(1),
    baseUrl: z.string(),
    title: z.string().min(1).nullable(),
    charset: z.string().min(1),
    warnings: z.array(WarningItemSchema),
    resourceSetId: z.string().regex(HEX32_RE),
    resources: z.array(EmbeddedResourceSchema),
  })
  .superRefine((val, ctx) => {
    if (val.baseUrl !== '' && !isHttpUrl(val.baseUrl)) {
      ctx.addIssue({ code: 'custom', path: ['baseUrl'], message: 'baseUrl 只能为空字符串或合法 http(s) URL' });
    }
    const seen = new Set<string>();
    val.resources.forEach((r, idx) => {
      if (seen.has(r.resourceId)) {
        ctx.addIssue({ code: 'custom', path: ['resources', idx, 'resourceId'], message: 'resourceId 不可重复' });
      }
      seen.add(r.resourceId);
    });
  });
export type FileParseResponse = z.infer<typeof FileParseResponseSchema>;

export const ImageDownloadItemSchema = z
  .object({
    clientKey: z.string().min(1).max(120),
    sourceType: z.enum(['url', 'data', 'resource']),
    url: z.string().max(8192).nullable().optional(),
    dataUri: z.string().max(14_000_000).nullable().optional(),
    sourceResourceId: z.string().regex(HEX32_RE).nullable().optional(),
  })
  .strict()
  .superRefine((item, ctx) => {
    if (item.sourceType === 'url') {
      if (!item.url) ctx.addIssue({ code: 'custom', path: ['url'], message: 'url 来源必须提供 url' });
      else if (!/^https?:\/\//i.test(item.url) || hasUserInfo(item.url)) {
        ctx.addIssue({ code: 'custom', path: ['url'], message: 'url 必须为不含 userinfo 的 http(s) 地址' });
      }
    } else if (item.sourceType === 'data') {
      if (!item.dataUri || !DATA_URI_IMAGE_RE.test(item.dataUri)) {
        ctx.addIssue({ code: 'custom', path: ['dataUri'], message: 'data 来源必须提供合法 data:image/...;base64, 数据' });
      } else if (item.dataUri.length > 14_000_000) {
        ctx.addIssue({ code: 'custom', path: ['dataUri'], message: 'dataUri 长度超过 14,000,000 字符上限' });
      }
    } else if (item.sourceType === 'resource') {
      if (!item.sourceResourceId || !HEX32_RE.test(item.sourceResourceId)) {
        ctx.addIssue({ code: 'custom', path: ['sourceResourceId'], message: 'resource 来源必须提供 32 位 hex sourceResourceId' });
      }
    }
  });
export type ImageDownloadItem = z.infer<typeof ImageDownloadItemSchema>;

export const ImageDownloadRequestSchema = z
  .object({
    items: z.array(ImageDownloadItemSchema).min(1).max(200),
    baseUrl: z.string().optional(),
    allowPrivate: z.boolean().optional(),
  })
  .strict()
  .superRefine((val, ctx) => {
    if (val.baseUrl !== undefined && val.baseUrl !== '' && !isHttpUrl(val.baseUrl)) {
      ctx.addIssue({ code: 'custom', path: ['baseUrl'], message: 'baseUrl 必须为空字符串或合法 http(s) URL' });
    }
    const keys = new Set<string>();
    val.items.forEach((it, idx) => {
      if (keys.has(it.clientKey)) {
        ctx.addIssue({ code: 'custom', path: ['items', idx, 'clientKey'], message: 'clientKey 在同一请求内不可重复' });
      }
      keys.add(it.clientKey);
    });
  });
export type ImageDownloadRequest = z.infer<typeof ImageDownloadRequestSchema>;

export const ImageItemErrorSchema = z.object({
  code: z.string().min(1),
  message: z.string().min(1),
  details: z.record(z.string(), z.unknown()),
});

export const ImageItemResultSchema = z
  .object({
    clientKey: z.string().min(1),
    status: z.enum(['ready', 'failed']),
    fileName: z.string().nullable(),
    relativePath: z.string().nullable(),
    mimeType: z.string().nullable(),
    ext: z.string().nullable(),
    byteSize: z.number().int().min(0).max(10485760),
    resourceId: z.string().nullable(),
    previewUrl: z.string().nullable(),
    fromCache: z.boolean(),
    error: ImageItemErrorSchema.nullable(),
  })
  .superRefine((val, ctx) => {
    if (val.status === 'ready') {
      const nonEmpty = [val.fileName, val.relativePath, val.mimeType, val.ext, val.resourceId, val.previewUrl];
      if (nonEmpty.some((s) => typeof s !== 'string' || s.length === 0)) {
        ctx.addIssue({ code: 'custom', path: ['fileName'], message: 'ready 时 fileName/relativePath/mimeType/ext/resourceId/previewUrl 均须非空' });
        return;
      }
      if (val.fileName!.includes('/') || val.fileName!.includes('\\')) {
        ctx.addIssue({ code: 'custom', path: ['fileName'], message: 'fileName 不能包含目录分隔符' });
      }
      if (val.relativePath !== `images/${val.fileName}`) {
        ctx.addIssue({ code: 'custom', path: ['relativePath'], message: 'relativePath 必须等于 images/<fileName>' });
      }
      if (!HEX32_RE.test(val.resourceId!)) {
        ctx.addIssue({ code: 'custom', path: ['resourceId'], message: 'resourceId 必须为 32 位 hex' });
      }
      if (val.previewUrl !== `/api/v1/resources/${val.resourceId}`) {
        ctx.addIssue({ code: 'custom', path: ['previewUrl'], message: 'previewUrl 必须由 resourceId 推导' });
      }
      if (val.byteSize < 1 || val.byteSize > 10485760) {
        ctx.addIssue({ code: 'custom', path: ['byteSize'], message: 'ready 时 byteSize 必须在 1..10485760 之间' });
      }
      if (val.error !== null) {
        ctx.addIssue({ code: 'custom', path: ['error'], message: 'ready 时 error 必须为 null' });
      }
    } else {
      if (
        val.fileName !== null ||
        val.relativePath !== null ||
        val.mimeType !== null ||
        val.ext !== null ||
        val.resourceId !== null ||
        val.previewUrl !== null
      ) {
        ctx.addIssue({ code: 'custom', path: ['status'], message: 'failed 时六个可空资源字段必须全部为 null' });
      }
      if (val.byteSize !== 0) {
        ctx.addIssue({ code: 'custom', path: ['byteSize'], message: 'failed 时 byteSize 必须为 0' });
      }
      if (val.error === null) {
        ctx.addIssue({ code: 'custom', path: ['error'], message: 'failed 时 error 必须为非空对象' });
      }
    }
  });
export type ImageItemResult = z.infer<typeof ImageItemResultSchema>;

export const ImageBatchSummarySchema = z.object({
  total: z.number().int().min(0),
  ready: z.number().int().min(0),
  failed: z.number().int().min(0),
  skipped: z.number().int().min(0),
});
export type ImageBatchSummary = z.infer<typeof ImageBatchSummarySchema>;

const SKIP_CODES = new Set(['BATCH_BYTES_LIMIT_REACHED', 'BATCH_DEADLINE_EXCEEDED']);

export const ImageBatchResponseSchema = z
  .object({
    batchId: z.string().regex(HEX32_RE),
    items: z.array(ImageItemResultSchema),
    summary: ImageBatchSummarySchema,
  })
  .superRefine((val, ctx) => {
    const readyCount = val.items.filter((i) => i.status === 'ready').length;
    const failedCount = val.items.filter((i) => i.status === 'failed').length;
    if (val.summary.total !== val.items.length) {
      ctx.addIssue({ code: 'custom', path: ['summary', 'total'], message: 'summary.total 必须等于 items.length' });
    }
    if (val.summary.ready !== readyCount || val.summary.failed !== failedCount) {
      ctx.addIssue({ code: 'custom', path: ['summary'], message: 'summary.ready/failed 必须与逐项状态计数一致' });
    }
    if (val.summary.ready + val.summary.failed !== val.summary.total) {
      ctx.addIssue({ code: 'custom', path: ['summary'], message: 'ready + failed 必须等于 total' });
    }
    const skipCapable = val.items.filter((i) => i.status === 'failed' && i.error !== null && SKIP_CODES.has(i.error.code)).length;
    if (val.summary.skipped > val.summary.failed || val.summary.skipped > skipCapable) {
      ctx.addIssue({ code: 'custom', path: ['summary', 'skipped'], message: 'summary.skipped 不能超过 failed 与限额跳过码数量' });
    }
  });
export type ImageBatchResponse = z.infer<typeof ImageBatchResponseSchema>;

export function assertBatchMatchesRequest(batch: ImageBatchResponse, reqItems: ImageDownloadItem[]): void {
  if (batch.items.length !== reqItems.length) {
    throw new Error(`批次返回项数 ${batch.items.length} 与请求 ${reqItems.length} 不一致`);
  }
  for (let i = 0; i < reqItems.length; i++) {
    if (batch.items[i].clientKey !== reqItems[i].clientKey) {
      throw new Error(`第 ${i} 项 clientKey 不一致：期望 ${reqItems[i].clientKey}，实际 ${batch.items[i].clientKey}`);
    }
  }
}

export const ErrorBodySchema = z.object({
  error: z.object({
    code: z.string().min(1),
    message: z.string().min(1),
    details: z.record(z.string(), z.unknown()).default({}),
    requestId: z.string().min(1),
  }),
});
export type ErrorBody = z.infer<typeof ErrorBodySchema>;

export const CONTRACT_FORMAT_ERROR_MESSAGE = '后端响应格式异常或与当前页面版本不一致，请刷新页面重试';
