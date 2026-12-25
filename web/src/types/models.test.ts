import { readFileSync } from 'node:fs';
import { describe, expect, expectTypeOf, it } from 'vitest';
import {
  ConversionResultSchema,
  ConversionSettingsSchema,
  ExportArtifactSchema,
  FunnelMetricsSchema,
  ImageAssetSchema,
  ImageSourceRefSchema,
  PrefsSchema,
  QualityWarningSchema,
  QUALITY_WARNING_ACTION_BY_CODE,
  QUALITY_WARNING_CODES,
  RemovedRegionSchema,
  SourceDocumentSchema,
  SourceMetaSchema,
  StructureCountsSchema,
  WARNING_ITEM_CODES,
  WarningItemModelSchema,
  isKnownWarningCode,
  makeQualityWarning,
} from './models';
import type {
  ConversionResult,
  ImageAsset,
  QualityWarning,
  WarningItem,
  WarningItemCode,
} from './models';
import {
  EmbeddedResourceSchema,
  ErrorBodySchema,
  FetchRequestSchema,
  FetchResponseSchema,
  FileParseResponseSchema,
  HealthResponseSchema,
  ImageBatchResponseSchema,
  ImageBatchSummarySchema,
  ImageDownloadItemSchema,
  ImageDownloadRequestSchema,
  ImageItemResultSchema,
  WarningItemSchema,
  assertBatchMatchesRequest,
} from './api';

const baseline = JSON.parse(
  readFileSync(new URL('../../tests/fixtures/dict-fields.json', import.meta.url), 'utf-8'),
) as Record<string, string[]>;

function shapeKeys(schema: unknown): string[] {
  let cur = schema as { shape?: Record<string, unknown>; def?: { innerType?: unknown }; _zod?: { def?: { innerType?: unknown } } };
  for (let i = 0; i < 10 && cur; i++) {
    if (cur.shape && typeof cur.shape === 'object') return Object.keys(cur.shape);
    const next = cur.def?.innerType ?? cur._zod?.def?.innerType;
    if (!next) break;
    cur = next as typeof cur;
  }
  throw new Error('无法提取 zod object shape 键集合');
}

function symDiff(a: string[], b: string[]): string[] {
  const sa = new Set(a);
  const sb = new Set(b);
  return [...a.filter((x) => !sb.has(x)), ...b.filter((x) => !sa.has(x))];
}

function validReadyItem() {
  return {
    clientKey: 'img-1',
    status: 'ready' as const,
    fileName: 'img-001-9f86d081.png',
    relativePath: 'images/img-001-9f86d081.png',
    mimeType: 'image/png',
    ext: 'png',
    byteSize: 14820,
    resourceId: '8f3d2c1b0a9e4f67890123456789abcd',
    previewUrl: '/api/v1/resources/8f3d2c1b0a9e4f67890123456789abcd',
    fromCache: false,
    error: null,
  };
}

function validFailedItem(clientKey = 'img-2') {
  return {
    clientKey,
    status: 'failed' as const,
    fileName: null,
    relativePath: null,
    mimeType: null,
    ext: null,
    byteSize: 0,
    resourceId: null,
    previewUrl: null,
    fromCache: false,
    error: { code: 'NON_IMAGE_CONTENT', message: '返回非图片内容，可能被防盗链拦截', details: { upstreamStatus: 200 } },
  };
}

describe('T-008 数据字典机械比对（字段集合零差集）', () => {
  it('zod schema 键集合与数据字典基线逐项对称差为 0', () => {
    const pairs: Array<[string, unknown]> = [
      ['ConversionSettings', ConversionSettingsSchema],
      ['ConversionResult', ConversionResultSchema],
      ['SourceDocument', SourceDocumentSchema],
      ['ImageAsset', ImageAssetSchema],
      ['ExportArtifact', ExportArtifactSchema],
      ['FunnelMetrics', FunnelMetricsSchema],
      ['StructureCounts', StructureCountsSchema],
      ['RemovedRegion', RemovedRegionSchema],
      ['SourceMeta', SourceMetaSchema],
      ['ImageItemResult', ImageItemResultSchema],
      ['ImageBatchSummary', ImageBatchSummarySchema],
      ['ImageBatchResponse', ImageBatchResponseSchema],
      ['ImageDownloadItem', ImageDownloadItemSchema],
      ['ImageDownloadRequest', ImageDownloadRequestSchema],
      ['FetchRequest', FetchRequestSchema],
      ['FetchResponse', FetchResponseSchema],
      ['FileParseResponse', FileParseResponseSchema],
      ['EmbeddedResource', EmbeddedResourceSchema],
      ['HealthResponse', HealthResponseSchema],
      ['WarningItem', WarningItemSchema],
      ['QualityWarning', QualityWarningSchema],
    ];
    for (const [name, schema] of pairs) {
      expect(symDiff(shapeKeys(schema), baseline[name]), name).toEqual([]);
    }
  });

  it('核心字段计数精确且包含关键字段', () => {
    expect(shapeKeys(ConversionResultSchema)).toHaveLength(9);
    expect(shapeKeys(ConversionResultSchema)).toContain('rawBodyMarkdown');
    expect(shapeKeys(ImageAssetSchema)).toHaveLength(12);
    expect(shapeKeys(ImageItemResultSchema)).toHaveLength(11);
    expect(shapeKeys(ImageItemResultSchema)).toContain('relativePath');
    expect(shapeKeys(ImageItemResultSchema)).toContain('fromCache');
    expect(shapeKeys(RemovedRegionSchema)).toHaveLength(4);
    expect(shapeKeys(ExportArtifactSchema)).toHaveLength(9);
    expect(Object.keys(ExportArtifactSchema.shape.imageSummary.shape).sort()).toEqual(
      ['embedded', 'inlinedBytes', 'keptOnline', 'localReady', 'removed'].sort(),
    );
    expect(shapeKeys(ConversionSettingsSchema)).toHaveLength(28);
    expect(shapeKeys(PrefsSchema)).toHaveLength(28);
  });

  it('TS 类型编译期约束：严格 9 字段结果与 9 枚举 WarningItemCode', () => {
    const r: ConversionResult = {
      rawBodyMarkdown: '正文',
      metadataBlock: '',
      metadataLength: 0,
      markdown: '正文',
      isDirty: false,
      metrics: {
        original: { images: 0, tables: 0, codeBlocks: 0, headings: 0, textChars: 2 },
        source: { images: 0, tables: 0, codeBlocks: 0, headings: 0, textChars: 2 },
        markdown: { images: 0, tables: 0, codeBlocks: 0, headings: 0, textChars: 2 },
        pipelineMs: 1,
        turndownMs: 1,
        totalMs: 2,
      },
      removedRegions: [],
      sourceMeta: { title: 't', source: null, author: null, published: null, created: '2026-12-25' },
      warnings: [],
    };
    expect(Object.keys(r)).toHaveLength(9);
    expectTypeOf<WarningItem['code']>().toEqualTypeOf<WarningItemCode>();
    expectTypeOf<WarningItemCode>().toEqualTypeOf<(typeof WARNING_ITEM_CODES)[number]>();
  });
});

describe('T-008 请求 strict 与响应 strip 行为', () => {
  it('请求 schema 用 .strict() 拒绝未知请求键', () => {
    expect(FetchRequestSchema.safeParse({ url: 'https://example.com/a', extra: 1 }).success).toBe(false);
    expect(FetchRequestSchema.safeParse({ url: 'https://example.com/a' }).success).toBe(true);
    expect(FetchRequestSchema.safeParse({ url: 'http://user:pw@example.com/a' }).success).toBe(false);
    expect(FetchRequestSchema.safeParse({ url: 'file:///C:/a.html' }).success).toBe(false);

    const imgReq = {
      items: [{ clientKey: 'a', sourceType: 'url', url: 'https://example.com/a.png' }],
      allowPrivate: false,
      baseUrl: 'https://example.com/',
    };
    expect(ImageDownloadRequestSchema.safeParse(imgReq).success).toBe(true);
    expect(ImageDownloadRequestSchema.safeParse({ ...imgReq, unknownField: true }).success).toBe(false);
    expect(
      ImageDownloadRequestSchema.safeParse({
        ...imgReq,
        items: [{ ...imgReq.items[0], typoKey: 1 }],
      }).success,
    ).toBe(false);
  });

  it('ImageDownloadItem 条件必填 superRefine 与 clientKey 唯一性', () => {
    expect(ImageDownloadItemSchema.safeParse({ clientKey: 'a', sourceType: 'url', url: null }).success).toBe(false);
    expect(ImageDownloadItemSchema.safeParse({ clientKey: 'a', sourceType: 'data', dataUri: 'data:text/html;base64,PHpwb3i=' }).success).toBe(false);
    expect(
      ImageDownloadItemSchema.safeParse({
        clientKey: 'd',
        sourceType: 'data',
        dataUri: 'data:image/png;base64,iVBORw0KGgo=',
        url: null,
        sourceResourceId: null,
      }).success,
    ).toBe(true);
    expect(
      ImageDownloadItemSchema.safeParse({ clientKey: 'r', sourceType: 'resource', sourceResourceId: 'bad' }).success,
    ).toBe(false);
    expect(
      ImageDownloadRequestSchema.safeParse({
        items: [
          { clientKey: 'same', sourceType: 'url', url: 'https://example.com/1.png' },
          { clientKey: 'same', sourceType: 'url', url: 'https://example.com/2.png' },
        ],
      }).success,
    ).toBe(false);
  });

  it('响应 schema 默认 strip 未知键但严格校验已知必填字段与跨字段不变量', () => {
    const raw = {
      html: '<p>正文内容</p>',
      baseUrl: 'https://example.com/a',
      finalUrl: 'https://example.com/a',
      title: null,
      charset: 'utf-8',
      sourceType: 'url',
      warnings: [{ code: 'FUTURE_NEW_CODE', message: '未来新增警告' }],
      futureExtraField: { nested: 1 },
    };
    const res = FetchResponseSchema.safeParse(raw);
    expect(res.success).toBe(true);
    if (res.success) {
      expect('futureExtraField' in res.data).toBe(false);
      expect(res.data.warnings[0].code).toBe('FUTURE_NEW_CODE');
    }
    expect(FetchResponseSchema.safeParse({ ...raw, finalUrl: 'https://example.com/b' }).success).toBe(false);
    expect(FetchResponseSchema.safeParse({ ...raw, html: '' }).success).toBe(false);
    const missingTitle: Record<string, unknown> = { ...raw };
    delete missingTitle.title;
    expect(FetchResponseSchema.safeParse(missingTitle).success).toBe(false);

    expect(HealthResponseSchema.safeParse({ status: 'ok', version: '0.1.0', apiVersion: 'v2', extra: 1 }).success).toBe(false);
    expect(HealthResponseSchema.parse({ status: 'ok', version: '0.1.0', apiVersion: 'v1', extra: 1 })).toEqual({
      status: 'ok',
      version: '0.1.0',
      apiVersion: 'v1',
    });
  });

  it('ImageItemResult ready/failed 条件字段与 ImageBatchResponse 汇总恒等式', () => {
    expect(ImageItemResultSchema.safeParse(validReadyItem()).success).toBe(true);
    expect(ImageItemResultSchema.safeParse(validFailedItem()).success).toBe(true);
    expect(ImageItemResultSchema.safeParse({ ...validReadyItem(), status: 'pending' }).success).toBe(false);
    expect(ImageItemResultSchema.safeParse({ ...validReadyItem(), relativePath: null }).success).toBe(false);
    const noRel: Record<string, unknown> = { ...validFailedItem() };
    delete noRel.relativePath;
    expect(ImageItemResultSchema.safeParse(noRel).success).toBe(false);
    expect(ImageItemResultSchema.safeParse({ ...validFailedItem(), byteSize: 10 }).success).toBe(false);

    const batch = {
      batchId: '4a9e12cd0f3b4c8f8e2d6a1b9c0d5e6f',
      items: [validReadyItem(), validFailedItem()],
      summary: { total: 2, ready: 1, failed: 1, skipped: 0 },
    };
    expect(ImageBatchResponseSchema.safeParse(batch).success).toBe(true);
    expect(
      ImageBatchResponseSchema.safeParse({ ...batch, summary: { total: 2, ready: 2, failed: 1, skipped: 0 } }).success,
    ).toBe(false);
    expect(
      ImageBatchResponseSchema.safeParse({ ...batch, summary: { total: 2, ready: 1, failed: 1, skipped: 1 } }).success,
    ).toBe(false);

    const parsedBatch = ImageBatchResponseSchema.parse(batch);
    assertBatchMatchesRequest(parsedBatch, [
      { clientKey: 'img-1', sourceType: 'url', url: 'https://example.com/a.png' },
      { clientKey: 'img-2', sourceType: 'url', url: 'https://example.com/b.png' },
    ]);
    expect(() =>
      assertBatchMatchesRequest(parsedBatch, [
        { clientKey: 'img-2', sourceType: 'url', url: 'https://example.com/b.png' },
        { clientKey: 'img-1', sourceType: 'url', url: 'https://example.com/a.png' },
      ]),
    ).toThrow();
  });

  it('FileParseResponse resources 唯一性与 previewUrl 推导核对', () => {
    const r1 = {
      resourceId: 'a'.repeat(32),
      kind: 'image' as const,
      refs: ['files/a.png'],
      resolvedUrl: null,
      previewUrl: `/api/v1/resources/${'a'.repeat(32)}`,
      mimeType: 'image/png',
      byteSize: 120,
    };
    const ok = {
      sourceType: 'zip' as const,
      html: '<p>x</p>',
      baseUrl: '',
      title: 't',
      charset: 'utf-8',
      warnings: [],
      resourceSetId: 'b'.repeat(32),
      resources: [r1],
    };
    expect(FileParseResponseSchema.safeParse(ok).success).toBe(true);
    expect(FileParseResponseSchema.safeParse({ ...ok, baseUrl: null }).success).toBe(false);
    expect(FileParseResponseSchema.safeParse({ ...ok, resources: [r1, { ...r1 }] }).success).toBe(false);
    expect(FileParseResponseSchema.safeParse({ ...ok, resources: [{ ...r1, byteSize: 0 }] }).success).toBe(false);
    expect(FileParseResponseSchema.safeParse({ ...ok, resources: [{ ...r1, previewUrl: '/wrong' }] }).success).toBe(false);
  });

  it('ErrorBodySchema 拒绝 null requestId / details，剥离多余键保持 error 严格四键', () => {
    const valid = { error: { code: 'SSRF_BLOCKED', message: '被拦截', details: {}, requestId: 'a'.repeat(32) } };
    expect(ErrorBodySchema.safeParse(valid).success).toBe(true);
    expect(ErrorBodySchema.safeParse({ error: { ...valid.error, requestId: null } }).success).toBe(false);
    expect(ErrorBodySchema.safeParse({ error: { ...valid.error, requestId: '' } }).success).toBe(false);
    expect(ErrorBodySchema.safeParse({ error: { ...valid.error, details: null } }).success).toBe(false);
    expect(ErrorBodySchema.safeParse({ error: { ...valid.error, details: undefined } }).success).toBe(true);

    const parsed = ErrorBodySchema.parse({
      error: { ...valid.error, stack: 'hidden-trace' },
      extraOuter: true,
    });
    expect(Object.keys(parsed)).toEqual(['error']);
    expect(Object.keys(parsed.error).sort()).toEqual(['code', 'details', 'message', 'requestId']);
  });
});

describe('T-008 PrefsSchema 白黑名单与枚举映射', () => {
  const validPrefs = {
    preset: 'default-gfm',
    contentMode: 'smart',
    metadataStyle: 'frontmatter',
    headingStyle: 'atx',
    bulletListMarker: '-',
    codeBlockStyle: 'fenced',
    emDelimiter: '_',
    strongDelimiter: '**',
    linkStyle: 'inlined',
    linkReferenceStyle: 'full',
    hr: '---',
    tables: true,
    strikethrough: true,
    taskListItems: true,
    keepImages: true,
    removeEmptyLinks: true,
    keepMathLatex: true,
    smartCodeBlock: true,
    tableSafety: true,
    stripZeroWidth: true,
    keepAllTabs: false,
    keepMediaPlaceholders: true,
    denoiseHiddenFloat: true,
    denoiseFeatureDensity: true,
    splitRatio: 0.5,
    leftView: 'preview',
    rightView: 'markdown',
    onlyInScope: true,
  };

  it('PrefsSchema 白名单恰 28 键，拒绝全部黑名单键', () => {
    expect(symDiff(Object.keys(PrefsSchema.shape), baseline.ConversionSettings.filter((k) => !['includeSelector', 'includeTargetUid', 'pickedExcludeStack', 'customCssSelectors'].includes(k)).concat(['splitRatio', 'leftView', 'rightView', 'onlyInScope']))).toEqual([]);
    expect(PrefsSchema.safeParse(validPrefs).success).toBe(true);
    for (const badKey of [
      'allowPrivate',
      'imageMode',
      'includeSelector',
      'includeTargetUid',
      'pickedExcludeStack',
      'customCssSelectors',
      'html',
      'markdown',
      'rawBodyMarkdown',
      'manualBackup',
      'markRemoved',
      'syncScroll',
      'inputTab',
      'drawerOpen',
      'activeModal',
    ]) {
      expect(PrefsSchema.safeParse({ ...validPrefs, [badKey]: badKey === 'imageMode' ? 'online' : 'x' }).success, badKey).toBe(false);
    }
    expect(PrefsSchema.safeParse({ ...validPrefs, splitRatio: 0.19 }).success).toBe(false);
    expect(PrefsSchema.safeParse({ ...validPrefs, splitRatio: 0.81 }).success).toBe(false);
    expect(PrefsSchema.safeParse({ ...validPrefs, splitRatio: 0.2 }).success).toBe(true);
    expect(PrefsSchema.safeParse({ ...validPrefs, splitRatio: 0.8 }).success).toBe(true);
  });

  it('WarningItem 9 码、QualityWarning 12 码与 action 映射符合契约 6.4', () => {
    expect(WARNING_ITEM_CODES).toHaveLength(9);
    expect(isKnownWarningCode('REDIRECTED')).toBe(true);
    expect(isKnownWarningCode('NOT_A_CODE')).toBe(false);
    expect(QualityWarningSchemaCodes()).toHaveLength(12);
    expect(Object.keys(QUALITY_WARNING_ACTION_BY_CODE)).toHaveLength(12);
    for (const w of [
      makeQualityWarning('LOGIN_WALL_SUSPECTED', 'm'),
      makeQualityWarning('SMART_FALLBACK', 'm'),
      makeQualityWarning('LOCK_TARGET_LOST', 'm'),
      makeQualityWarning('INVALID_SELECTOR', 'm'),
      makeQualityWarning('SELECTION_EMPTY', 'm'),
    ] satisfies QualityWarning[]) {
      expect(QUALITY_WARNING_CODES).toContain(w.code);
    }
    expect(makeQualityWarning('PAGINATION_PARTIAL', 'm').action).toBe('switch-to-file');
    expect(makeQualityWarning('SMART_FALLBACK', 'm').action).toBe('view-original');
    expect(makeQualityWarning('LOCK_TARGET_LOST', 'm').action).toBe('unlock');
    expect(makeQualityWarning('INVALID_SELECTOR', 'm').action).toBe('clear-invalid-selectors');
    expect(makeQualityWarning('SELECTION_EMPTY', 'm').action).toBeNull();
  });

  it('ImageSourceRef 键名固定 key 且 strict，SourceDocument 11 字段', () => {
    expect(ImageSourceRefSchema.safeParse({ type: 'url', key: 'https://a.com/1.png' }).success).toBe(true);
    expect(ImageSourceRefSchema.safeParse({ type: 'url', ref: 'https://a.com/1.png' }).success).toBe(false);
    expect(ImageSourceRefSchema.safeParse({ type: 'url', key: 'x', extra: 1 }).success).toBe(false);
    expect(RemovedRegionSchema.safeParse({ uid: 'u-12', category: 'scope', reasonLabel: 'x', excludeSelector: null }).success).toBe(false);
    expect(RemovedRegionSchema.safeParse({ uid: '12', category: 'scope', reasonLabel: 'x', excludeSelector: null }).success).toBe(true);
    expect(WarningItemModelSchema.parse({ code: 'REDIRECTED', message: '跳转了' })).toEqual({ code: 'REDIRECTED', message: '跳转了', details: {} });
    const imgAsset: ImageAsset = {
      imageId: 'i1',
      originalUrl: '',
      sourceRef: { type: 'resource', key: 'a'.repeat(32) },
      localPath: null,
      status: 'pending',
      mimeType: null,
      ext: null,
      byteSize: 0,
      resourceId: null,
      previewUrl: null,
      errorCode: null,
      errorMessage: null,
    };
    expect(ImageAssetSchema.safeParse(imgAsset).success).toBe(true);
    expect(ConversionSettingsSchema.safeParse({ ...validPrefs, includeSelector: '', includeTargetUid: null, pickedExcludeStack: [], customCssSelectors: [] }).success).toBe(true);
  });
});

function QualityWarningSchemaCodes(): readonly string[] {
  return QUALITY_WARNING_CODES;
}
