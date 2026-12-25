import { z } from 'zod';

export const UID_ATTR = 'data-w2m-uid' as const;

export const CONTENT_MODE_VALUES = ['smart', 'denoised-full', 'raw-full'] as const;
export type ContentMode = (typeof CONTENT_MODE_VALUES)[number];

export const METADATA_STYLE_VALUES = ['frontmatter', 'quote', 'none'] as const;
export type MetadataStyle = (typeof METADATA_STYLE_VALUES)[number];

export const REMOVED_REGION_CATEGORIES = [
  'manual',
  'manual-css',
  'outside-lock',
  'scope',
  'hidden',
  'float',
  'feature',
  'link-density',
  'structure',
] as const;
export type RemovedRegionCategory = (typeof REMOVED_REGION_CATEGORIES)[number];

export const WARNING_ITEM_CODES = [
  'REDIRECTED',
  'NON_UTF8_CONVERTED',
  'CHARSET_FORCED',
  'META_CHARSET_MISMATCH',
  'LIKELY_SPA_SHELL',
  'NO_BASE_URL',
  'ZIP_MAIN_HTML_FALLBACK',
  'LOCAL_RELATIVE_RESOURCE_UNMAPPED',
  'MHTML_RESOURCE_UNMAPPED',
] as const;
export type WarningItemCode = (typeof WARNING_ITEM_CODES)[number];

export function isKnownWarningCode(code: string): code is WarningItemCode {
  return (WARNING_ITEM_CODES as readonly string[]).includes(code);
}

export const QUALITY_WARNING_CODES = [
  'LOGIN_WALL_SUSPECTED',
  'TRUNCATED_SUSPECTED',
  'PAGINATION_PARTIAL',
  'SMART_FALLBACK',
  'NON_WHITELIST_IFRAMES_REMOVED',
  'LOCK_TARGET_LOST',
  'INVALID_SELECTOR',
  'EXCLUDE_ROOT_SKIPPED',
  'IMAGE_CANDIDATES_TRUNCATED',
  'LARGE_HTML_PERFORMANCE',
  'PLAIN_TEXT_PASTE',
  'SELECTION_EMPTY',
] as const;
export type QualityWarningCode = (typeof QUALITY_WARNING_CODES)[number];

export const QUALITY_WARNING_ACTIONS = [
  'switch-to-file',
  'view-original',
  'unlock',
  'clear-invalid-selectors',
] as const;
export type QualityWarningAction = (typeof QUALITY_WARNING_ACTIONS)[number] | null;

export const QUALITY_WARNING_ACTION_BY_CODE: Readonly<Record<QualityWarningCode, QualityWarningAction>> = {
  LOGIN_WALL_SUSPECTED: 'switch-to-file',
  TRUNCATED_SUSPECTED: 'switch-to-file',
  PAGINATION_PARTIAL: 'switch-to-file',
  SMART_FALLBACK: 'view-original',
  NON_WHITELIST_IFRAMES_REMOVED: null,
  LOCK_TARGET_LOST: 'unlock',
  INVALID_SELECTOR: 'clear-invalid-selectors',
  EXCLUDE_ROOT_SKIPPED: 'clear-invalid-selectors',
  IMAGE_CANDIDATES_TRUNCATED: null,
  LARGE_HTML_PERFORMANCE: null,
  PLAIN_TEXT_PASTE: null,
  SELECTION_EMPTY: null,
};

export function makeQualityWarning(
  code: QualityWarningCode,
  message: string,
): { code: QualityWarningCode; message: string; action: QualityWarningAction } {
  return { code, message, action: QUALITY_WARNING_ACTION_BY_CODE[code] };
}

export const ImageSourceRefSchema = z
  .object({
    type: z.enum(['url', 'data', 'resource']),
    key: z.string().min(1),
  })
  .strict();
export type ImageSourceType = z.infer<typeof ImageSourceRefSchema>['type'];
export type ImageSourceRef = z.infer<typeof ImageSourceRefSchema>;

export const EmbeddedResourceSchemaInternal = z.object({
  resourceId: z.string().regex(/^[0-9a-f]{32}$/),
  kind: z.enum(['image', 'stylesheet', 'font', 'other']),
  refs: z.array(z.string()).min(1),
  resolvedUrl: z.string().nullable(),
  previewUrl: z.string(),
  mimeType: z.string().min(1),
  byteSize: z.number().int().min(1).max(10485760),
});

export const SourceDocumentSchema = z.object({
  sourceType: z.enum(['url', 'html', 'mhtml', 'zip', 'paste', 'sample']),
  documentId: z.string().min(1),
  inputUrl: z.string().nullable(),
  fileName: z.string().nullable(),
  baseUrl: z.string(),
  title: z.string().nullable(),
  html: z.string(),
  charset: z.string().min(1),
  warnings: z.array(z.object({ code: z.string(), message: z.string().min(1), details: z.record(z.string(), z.unknown()).default({}) })),
  resources: z.array(EmbeddedResourceSchemaInternal),
  resourceSetId: z.string().regex(/^[0-9a-f]{32}$/).nullable(),
});
export type SourceDocument = z.infer<typeof SourceDocumentSchema>;

export const ConversionSettingsSchema = z.object({
  contentMode: z.enum(CONTENT_MODE_VALUES),
  preset: z.enum(['default-gfm', 'concise', 'custom']),
  headingStyle: z.enum(['atx', 'setext']),
  bulletListMarker: z.enum(['-', '*', '+']),
  codeBlockStyle: z.enum(['fenced', 'indented']),
  emDelimiter: z.enum(['_', '*']),
  strongDelimiter: z.enum(['**', '__']),
  linkStyle: z.enum(['inlined', 'referenced']),
  linkReferenceStyle: z.enum(['full', 'collapsed', 'shortcut']),
  hr: z.string().min(1),
  tables: z.boolean(),
  strikethrough: z.boolean(),
  taskListItems: z.boolean(),
  keepImages: z.boolean(),
  removeEmptyLinks: z.boolean(),
  keepMathLatex: z.boolean(),
  smartCodeBlock: z.boolean(),
  tableSafety: z.boolean(),
  stripZeroWidth: z.boolean(),
  keepAllTabs: z.boolean(),
  keepMediaPlaceholders: z.boolean(),
  denoiseHiddenFloat: z.boolean(),
  denoiseFeatureDensity: z.boolean(),
  metadataStyle: z.enum(METADATA_STYLE_VALUES),
  includeSelector: z.string(),
  includeTargetUid: z.string().nullable(),
  pickedExcludeStack: z.array(z.string()),
  customCssSelectors: z.array(z.string()),
});
export type ConversionSettings = z.infer<typeof ConversionSettingsSchema>;

export const StructureCountsSchema = z.object({
  images: z.number().int().min(0),
  tables: z.number().int().min(0),
  codeBlocks: z.number().int().min(0),
  headings: z.number().int().min(0),
  textChars: z.number().int().min(0),
});
export type StructureCounts = z.infer<typeof StructureCountsSchema>;

export const FunnelMetricsSchema = z.object({
  original: StructureCountsSchema,
  source: StructureCountsSchema,
  markdown: StructureCountsSchema,
  pipelineMs: z.number().min(0),
  turndownMs: z.number().min(0),
  totalMs: z.number().min(0),
});
export type FunnelMetrics = z.infer<typeof FunnelMetricsSchema>;

export const RemovedRegionSchema = z.object({
  uid: z.string().regex(/^\d+$/),
  category: z.enum(REMOVED_REGION_CATEGORIES),
  reasonLabel: z.string().min(1),
  excludeSelector: z.string().nullable(),
});
export type RemovedRegion = z.infer<typeof RemovedRegionSchema>;

export const SourceMetaSchema = z.object({
  title: z.string().min(1),
  source: z.string().nullable(),
  author: z.string().nullable(),
  published: z.string().nullable(),
  created: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
});
export type SourceMeta = z.infer<typeof SourceMetaSchema>;

export const QualityWarningSchema = z.object({
  code: z.enum(QUALITY_WARNING_CODES),
  message: z.string().min(1),
  action: z.enum(QUALITY_WARNING_ACTIONS).nullable(),
});
export type QualityWarning = z.infer<typeof QualityWarningSchema>;

export const ConversionResultSchema = z.object({
  rawBodyMarkdown: z.string(),
  metadataBlock: z.string(),
  metadataLength: z.number().int().min(0),
  markdown: z.string(),
  isDirty: z.boolean(),
  metrics: FunnelMetricsSchema,
  removedRegions: z.array(RemovedRegionSchema),
  sourceMeta: SourceMetaSchema,
  warnings: z.array(QualityWarningSchema),
});
export type ConversionResult = z.infer<typeof ConversionResultSchema>;

export const ImageAssetSchema = z.object({
  imageId: z.string().min(1),
  originalUrl: z.string(),
  sourceRef: ImageSourceRefSchema,
  localPath: z.string().nullable(),
  status: z.enum(['pending', 'downloading', 'ready', 'failed']),
  mimeType: z.string().nullable(),
  ext: z.string().nullable(),
  byteSize: z.number().int().min(0).max(10485760),
  resourceId: z.string().nullable(),
  previewUrl: z.string().nullable(),
  errorCode: z.string().nullable(),
  errorMessage: z.string().nullable(),
});
export type ImageAsset = z.infer<typeof ImageAssetSchema>;

export const ExportArtifactSchema = z.object({
  format: z.enum(['markdown', 'markdown-zip', 'markdown-folder', 'html']),
  fileName: z.string().min(1),
  encoding: z.literal('UTF-8'),
  bom: z.literal(false),
  lineEnding: z.literal('LF'),
  cssVersion: z.string().min(1),
  imageMode: z.enum(['online', 'local']),
  imageSummary: z.object({
    localReady: z.number().int().min(0),
    embedded: z.number().int().min(0),
    keptOnline: z.number().int().min(0),
    removed: z.number().int().min(0),
    inlinedBytes: z.number().int().min(0),
  }),
  byteSize: z.number().int().min(0),
});
export type ExportArtifact = z.infer<typeof ExportArtifactSchema>;

export const PrefsSchema = z
  .object({
    preset: z.enum(['default-gfm', 'concise', 'custom']),
    contentMode: z.enum(['smart', 'denoised-full', 'raw-full']),
    metadataStyle: z.enum(METADATA_STYLE_VALUES),
    headingStyle: z.enum(['atx', 'setext']),
    bulletListMarker: z.enum(['-', '*', '+']),
    codeBlockStyle: z.enum(['fenced', 'indented']),
    emDelimiter: z.enum(['_', '*']),
    strongDelimiter: z.enum(['**', '__']),
    linkStyle: z.enum(['inlined', 'referenced']),
    linkReferenceStyle: z.enum(['full', 'collapsed', 'shortcut']),
    hr: z.string().min(1).max(32),
    tables: z.boolean(),
    strikethrough: z.boolean(),
    taskListItems: z.boolean(),
    keepImages: z.boolean(),
    removeEmptyLinks: z.boolean(),
    keepMathLatex: z.boolean(),
    smartCodeBlock: z.boolean(),
    tableSafety: z.boolean(),
    stripZeroWidth: z.boolean(),
    keepAllTabs: z.boolean(),
    keepMediaPlaceholders: z.boolean(),
    denoiseHiddenFloat: z.boolean(),
    denoiseFeatureDensity: z.boolean(),
    splitRatio: z.number().min(0.2).max(0.8),
    leftView: z.enum(['preview', 'source']),
    rightView: z.enum(['markdown', 'preview']),
    onlyInScope: z.boolean(),
  })
  .strict();

export type PersistedPrefs = z.infer<typeof PrefsSchema>;
export type Prefs = PersistedPrefs;

export interface UiPrefs {
  splitRatio: number;
  leftView: 'preview' | 'source';
  rightView: 'markdown' | 'preview';
  onlyInScope: boolean;
}

export interface ApiErrorShape {
  status: number;
  code: string;
  message: string;
  details: Record<string, unknown>;
  requestId: string | null;
}

export type UiRecoveryActionKey =
  | 'switch-to-file'
  | 'retry-request'
  | 'focus-url'
  | 'reselect-file'
  | 'expand-save-guide'
  | 'reimport-source-file'
  | 'recheck-health'
  | 'focus-invalid-field'
  | 'focus-charset'
  | 'focus-private-option'
  | 'open-image-help';

export interface UiRecoveryAction {
  key: UiRecoveryActionKey;
  label: string;
  primary?: boolean;
}

export interface UiWarningView {
  key: string;
  source: 'fetch' | 'file' | 'quality' | 'http';
  code: string;
  severity: 'warning' | 'error' | 'info';
  title: string;
  message: string;
  action: QualityWarningAction;
  recoveryActions: UiRecoveryAction[];
  requestId: string | null;
  dismissible: true;
  count: number;
  detailsText?: string;
}

export const WarningItemModelSchema = z.object({
  code: z.enum(WARNING_ITEM_CODES),
  message: z.string().min(1),
  details: z.record(z.string(), z.unknown()).default({}),
});
export type StrictWarningItem = z.infer<typeof WarningItemModelSchema>;
export type WarningItem = StrictWarningItem;

export function rightViewToDomAttr(v: UiPrefs['rightView']): string {
  return v === 'preview' ? 'render' : 'markdown';
}

export function domAttrToRightView(a: string): UiPrefs['rightView'] {
  return a === 'render' || a === 'preview' ? 'preview' : 'markdown';
}
