import type {
  ApiErrorShape,
  ContentMode,
  ConversionResult,
  ConversionSettings,
  ImageAsset,
  MetadataStyle,
  PersistedPrefs,
  QualityWarning,
  SourceDocument,
  UiWarningView,
} from '../types/models';
import { makeQualityWarning } from '../types/models';
import type { ImageBatchResponse } from '../types/api';
import { createDefaultSettings, createDefaultUiPrefs } from '../core/constants';
import { buildMetadataBlock, replaceMetadataBlock } from '../core/metadata/frontmatter';
import { mapImageTargetsForMode, removeFailedImageTargets } from '../core/images/markdownTokens';
import { mergeImageResults } from '../core/images/assetMap';
import { renderMarkdownToSafeHtml } from '../core/render';
import { buildApiErrorRecoveryActions, formatApiErrorMessage } from '../api/client';
import { loadPrefs } from './prefs';
import type { StorageLike } from './prefs';

export type InputTabKey = 'url' | 'file' | 'paste';
export type ImageMode = 'online' | 'local';

export interface UiViewState {
  splitRatio: number;
  leftView: 'preview' | 'source';
  rightView: 'markdown' | 'preview';
  onlyInScope: boolean;
  markRemoved: boolean;
  syncScroll: boolean;
  inputTab: InputTabKey;
  activeInputTab: InputTabKey;
  drawerOpen: boolean;
  activeModal: string | null;
  saveGuideExpanded: boolean;
}

export interface PointDraft {
  includeSelector: string;
  includeTargetUid: string | null;
  pickedExcludeStack: string[];
}

export interface PointSelectState {
  active: boolean;
  subMode: 'include' | 'exclude';
  hoverCandidate: Element | null;
  historyStack: Element[];
  savedOnlyInScope: boolean;
  pendingPointDraft: PointDraft | null;
  modeEpoch: number;
}

export interface LoadState {
  isLoading: boolean;
  isRecomputing: boolean;
  error: ApiErrorShape | null;
  requestSeq: number;
  computeSeq: number;
  batchSeq: number;
  healthCheckAt: number | null;
  backendOnline: boolean;
}

export interface ImageDownloadState {
  running: boolean;
  done: number;
  total: number;
  message: string | null;
  cancelled: boolean;
  limitReached: boolean;
  removedCount: number;
}

export type ConfirmDialogType = 'point-commit' | 'reconvert' | 'plain-text-paste' | 'remove-failed-images';

export interface ConfirmDialogState {
  type: ConfirmDialogType;
  kind: ConfirmDialogType;
  title: string;
  message: string;
  pendingPatch?: Partial<ConversionSettings> | null;
  pendingPaste?: { html: string; baseUrl: string } | null;
}

export interface SessionState {
  source: SourceDocument | null;
  settings: ConversionSettings;
  result: ConversionResult | null;
  imageAssets: ImageAsset[];
  imageMode: ImageMode;
  ui: UiViewState;
  pointSelect: PointSelectState;
  load: LoadState;
  /** 归属 SessionState 顶层，绝不放入 ConversionResult。 */
  manualBackup: string | null;
  imageTargetAliases: Record<string, string>;
  imageDownload: ImageDownloadState;
  /** 单次内网授权标志，仅会话内存，刷新默认 false，不持久化。 */
  allowPrivate: boolean;
  warnings: UiWarningView[];
  confirmDialog: ConfirmDialogState | null;
  convertedSourceHtml: string;
  sourcePreviewHtml: string;
  plainTextPasteActive: boolean;
  // 以下为 load 字段的顶层只读镜像，统一由 syncAliases 同步，方便视图直接订阅
  backendOnline: boolean;
  isLoading: boolean;
  error: ApiErrorShape | null;
  requestSeq: number;
  computeSeq: number;
  batchSeq: number;
}

export type SessionAction =
  | { type: 'prefsLoaded'; prefs: Partial<PersistedPrefs> }
  | { type: 'settingsChanged'; patch: Partial<ConversionSettings>; markCustom?: boolean; force?: boolean }
  | { type: 'selectContentMode'; contentMode: ContentMode; force?: boolean }
  | { type: 'metadataStyleChanged'; metadataStyle?: MetadataStyle; style?: MetadataStyle }
  | { type: 'applyPreset'; preset: 'default-gfm' | 'concise'; force?: boolean }
  | { type: 'loadStarted'; requestSeq: number; batchSeq?: number; computeSeq?: number }
  | { type: 'loadCancelled'; requestSeq?: number; message?: string }
  | { type: 'loadFailed'; requestSeq?: number; error: ApiErrorShape; notice?: UiWarningView }
  | { type: 'sourceLoaded'; source: SourceDocument; result: ConversionResult; imageAssets?: ImageAsset[]; imageTargetAliases?: Record<string, string>; convertedSourceHtml?: string; sourcePreviewHtml?: string; imageWarnings?: QualityWarning[]; requestSeq?: number; batchSeq?: number; computeSeq?: number }
  | { type: 'recomputeStarted'; documentId?: string; computeSeq: number }
  | { type: 'recomputeCompleted'; documentId: string; computeSeq: number; result: ConversionResult; imageAssets?: ImageAsset[]; imageWarnings?: QualityWarning[]; convertedSourceHtml?: string; sourcePreviewHtml?: string; imageTargetAliases?: Record<string, string> }
  | { type: 'recomputeSettled'; documentId?: string; computeSeq?: number; message?: string }
  | { type: 'markdownEdited'; markdown?: string; value?: string }
  | { type: 'resetMarkdown' }
  | { type: 'restoreManualBackup' }
  | { type: 'clearManualBackup' }
  | { type: 'imageModeChanged'; imageMode?: ImageMode; mode?: ImageMode }
  | { type: 'imageAssetsRebuilt'; imageAssets: ImageAsset[]; targetAliases?: Record<string, string>; extraWarnings?: QualityWarning[] }
  | { type: 'imagesMarkedDownloading'; imageIds?: string[]; clientKeys?: string[] }
  | { type: 'imageDownloadStarted'; total: number; done?: number; batchSeq?: number }
  | { type: 'imageBatchProgress'; done?: number; total?: number; running?: boolean }
  | { type: 'imageBatchCompleted'; documentId?: string; batchSeq?: number; response?: ImageBatchResponse; batch?: ImageBatchResponse; done?: number; total?: number; finished?: boolean }
  | { type: 'imageBatchCancelled'; readyCount?: number; silent?: boolean }
  | { type: 'imageBatchError'; message: string; markDownloadingFailed?: boolean }
  | { type: 'imageDownloadFinished'; message?: string | null; limitReached?: boolean }
  | { type: 'removeFailedImages' }
  | { type: 'requestRemoveFailedImages'; failedCount?: number }
  | { type: 'requestPointCommit'; draft?: Partial<PointDraft>; next?: Partial<PointDraft>; nextSettings?: Partial<PointDraft> }
  | { type: 'commitPointSettings'; nextSettings?: Partial<PointDraft>; draft?: Partial<PointDraft> }
  | { type: 'confirmPendingPoint' }
  | { type: 'confirmReconvert' }
  | { type: 'confirmDialogConfirmed' }
  | { type: 'cancelPendingPoint' }
  | { type: 'confirmDialogClosed' }
  | { type: 'undoPointExclude' }
  | { type: 'removePointExcludeAt'; index?: number; selector?: string }
  | { type: 'resetPointAll' }
  | { type: 'unlock' }
  | { type: 'requestPlainTextPasteConfirm'; html: string; baseUrl: string }
  | { type: 'pointSelectToggled'; active: boolean }
  | { type: 'enterPointSelect' }
  | { type: 'exitPointSelect' }
  | { type: 'pointSubModeChanged'; subMode: 'include' | 'exclude' }
  | { type: 'pointHoverChanged'; candidate: Element | null; historyStack?: Element[] }
  | { type: 'uiChanged'; patch: Partial<UiViewState> }
  | { type: 'switchInputTab'; tab?: InputTabKey; inputTab?: InputTabKey }
  | { type: 'backendOnlineChanged'; online: boolean; checkedAt?: number; notice?: string | null }
  | { type: 'allowPrivateChanged'; value: boolean; allowPrivate?: boolean }
  | { type: 'noticeUpserted'; notice: UiWarningView; incrementCount?: boolean }
  | { type: 'noticeDismissed'; key: string };

export const PRESET_TUNED_KEYS = [
  'headingStyle',
  'bulletListMarker',
  'codeBlockStyle',
  'emDelimiter',
  'strongDelimiter',
  'linkStyle',
  'linkReferenceStyle',
  'hr',
  'tables',
  'strikethrough',
  'taskListItems',
] as const;

const PRESET_PATCHES: Record<'default-gfm' | 'concise', Partial<ConversionSettings>> = {
  'default-gfm': {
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
  },
  concise: {
    headingStyle: 'atx',
    bulletListMarker: '-',
    codeBlockStyle: 'fenced',
    emDelimiter: '*',
    strongDelimiter: '**',
    hr: '---',
    linkStyle: 'inlined',
  },
};

const WARNING_ITEM_TITLES: Readonly<Record<string, string>> = {
  REDIRECTED: '页面发生重定向',
  NON_UTF8_CONVERTED: '非 UTF-8 编码已转换',
  CHARSET_FORCED: '已按手动指定编码解码',
  META_CHARSET_MISMATCH: '声明编码与实际检测编码不一致',
  LIKELY_SPA_SHELL: '页面疑似前端渲染空壳（SPA Shell）',
  NO_BASE_URL: '缺少可用基准 URL',
  ZIP_MAIN_HTML_FALLBACK: 'ZIP 主 HTML 按候选规则选定',
  LOCAL_RELATIVE_RESOURCE_UNMAPPED: '部分本地相对图片未随包导入或超过单文件上限',
  MHTML_RESOURCE_UNMAPPED: '部分 MHTML 内嵌资源未匹配到引用',
};

const QUALITY_WARNING_TITLES: Readonly<Record<string, string>> = {
  LOGIN_WALL_SUSPECTED: '疑似登录墙（正文有效字数偏少或含登录提示）',
  TRUNCATED_SUSPECTED: '疑似正文截断',
  PAGINATION_PARTIAL: '多页分页仅转换当前页',
  SMART_FALLBACK: '未识别到明确单一正文，已按全文去噪转换',
  NON_WHITELIST_IFRAMES_REMOVED: '已移除非白名单外部 iframe',
  LOCK_TARGET_LOST: '锁定的正文选择器在当前页面未命中',
  INVALID_SELECTOR: '存在非法 CSS 选择器已安全跳过',
  EXCLUDE_ROOT_SKIPPED: '排除规则命中根容器或超大范围已安全跳过',
  IMAGE_CANDIDATES_TRUNCATED: '图片候选数量超过 200 项上限',
  LARGE_HTML_PERFORMANCE: '文档体积较大（超过 5MB）',
  PLAIN_TEXT_PASTE: '已按纯文本段落转换',
  SELECTION_EMPTY: '当前选取/排除规则下转换结果为空',
};

export function createDefaultUiViewState(): UiViewState {
  const p = createDefaultUiPrefs();
  return {
    splitRatio: p.splitRatio,
    leftView: p.leftView,
    rightView: p.rightView,
    onlyInScope: p.onlyInScope,
    markRemoved: true,
    syncScroll: false,
    inputTab: 'url',
    activeInputTab: 'url',
    drawerOpen: false,
    activeModal: null,
    saveGuideExpanded: false,
  };
}

function clampSplitRatio(n: number): number {
  if (!Number.isFinite(n)) return 0.5;
  return Math.min(0.8, Math.max(0.2, n));
}

function applyPrefsToSettings(settings: ConversionSettings, prefs: Partial<PersistedPrefs>): ConversionSettings {
  const patch: Partial<ConversionSettings> = {};
  for (const key of Object.keys(prefs) as (keyof PersistedPrefs)[]) {
    if (key === 'splitRatio' || key === 'leftView' || key === 'rightView' || key === 'onlyInScope') continue;
    const v = prefs[key];
    if (v !== undefined) {
      (patch as Record<string, unknown>)[key] = v;
    }
  }
  return applySettingsPatch(settings, patch, false).settings;
}

export function createInitialSessionState(prefs?: Partial<PersistedPrefs>): SessionState {
  const baseSettings = createDefaultSettings();
  const settings = prefs ? applyPrefsToSettings(baseSettings, prefs) : baseSettings;
  const ui = createDefaultUiViewState();
  if (prefs) {
    if (typeof prefs.splitRatio === 'number') ui.splitRatio = clampSplitRatio(prefs.splitRatio);
    if (prefs.leftView === 'preview' || prefs.leftView === 'source') ui.leftView = prefs.leftView;
    if (prefs.rightView === 'markdown' || prefs.rightView === 'preview') ui.rightView = prefs.rightView;
    if (typeof prefs.onlyInScope === 'boolean') ui.onlyInScope = prefs.onlyInScope;
  }
  const initial: SessionState = {
    source: null,
    settings,
    result: null,
    imageAssets: [],
    imageMode: 'online',
    ui,
    pointSelect: {
      active: false,
      subMode: 'include',
      hoverCandidate: null,
      historyStack: [],
      savedOnlyInScope: ui.onlyInScope,
      pendingPointDraft: null,
      modeEpoch: 0,
    },
    load: {
      isLoading: false,
      isRecomputing: false,
      error: null,
      requestSeq: 0,
      computeSeq: 0,
      batchSeq: 0,
      healthCheckAt: null,
      backendOnline: true,
    },
    manualBackup: null,
    imageTargetAliases: {},
    imageDownload: {
      running: false,
      done: 0,
      total: 0,
      message: null,
      cancelled: false,
      limitReached: false,
      removedCount: 0,
    },
    allowPrivate: false,
    warnings: [],
    confirmDialog: null,
    convertedSourceHtml: '',
    sourcePreviewHtml: '',
    plainTextPasteActive: false,
    backendOnline: true,
    isLoading: false,
    error: null,
    requestSeq: 0,
    computeSeq: 0,
    batchSeq: 0,
  };
  return syncAliases(initial);
}

function syncAliases(state: SessionState): SessionState {
  return {
    ...state,
    ui: {
      ...state.ui,
      activeInputTab: state.ui.inputTab,
    },
    backendOnline: state.load.backendOnline,
    isLoading: state.load.isLoading,
    error: state.load.error,
    requestSeq: state.load.requestSeq,
    computeSeq: state.load.computeSeq,
    batchSeq: state.load.batchSeq,
  };
}

/** 严格构造 9 字段 ConversionResult，杜绝把 manualBackup 或预览 HTML 混入结果对象。 */
function pickStrictResult(r: ConversionResult): ConversionResult {
  return {
    rawBodyMarkdown: r.rawBodyMarkdown,
    metadataBlock: r.metadataBlock,
    metadataLength: r.metadataLength,
    markdown: r.markdown,
    isDirty: r.isDirty,
    metrics: r.metrics,
    removedRegions: r.removedRegions,
    sourceMeta: r.sourceMeta,
    warnings: r.warnings,
  };
}

function refreshMarkdownCounts(r: ConversionResult): ConversionResult {
  if (typeof DOMParser === 'undefined') return r;
  try {
    const rendered = renderMarkdownToSafeHtml(r.markdown);
    return {
      ...r,
      metrics: {
        ...r.metrics,
        markdown: rendered.structureCounts,
      },
    };
  } catch {
    return r;
  }
}

function dedupeStrings(arr: string[]): string[] {
  const out: string[] = [];
  for (const item of arr) {
    if (typeof item === 'string' && !out.includes(item)) out.push(item);
  }
  return out;
}

function applySettingsPatch(
  current: ConversionSettings,
  patch: Partial<ConversionSettings>,
  markCustom = true,
): { settings: ConversionSettings; recomputeWorthy: boolean; metadataOnly: boolean } {
  const keys = Object.keys(patch) as (keyof ConversionSettings)[];
  if (keys.length === 0) {
    return { settings: current, recomputeWorthy: false, metadataOnly: false };
  }

  const nonMetadataKeys = keys.filter((k) => k !== 'metadataStyle');
  const metadataOnly = nonMetadataKeys.length === 0;

  const presetBase: Partial<ConversionSettings> =
    patch.preset === 'default-gfm'
      ? PRESET_PATCHES['default-gfm']
      : patch.preset === 'concise'
        ? PRESET_PATCHES.concise
        : {};

  const next: ConversionSettings = {
    ...current,
    ...presetBase,
  };

  for (const k of keys) {
    const v = patch[k];
    if (v === undefined) continue;
    if (k === 'customCssSelectors' || k === 'pickedExcludeStack') {
      next[k] = dedupeStrings(v as string[]);
    } else {
      (next as Record<string, unknown>)[k] = v;
    }
  }

  if (
    markCustom &&
    patch.preset === undefined &&
    PRESET_TUNED_KEYS.some((k) => Object.prototype.hasOwnProperty.call(patch, k))
  ) {
    next.preset = 'custom';
  }

  const recomputeWorthy = nonMetadataKeys.length > 0;
  return { settings: next, recomputeWorthy, metadataOnly };
}

/** 内部纯函数：从当前 state 的基准正文、出处块与图片资产派生干净 Markdown（不含手改）。 */
function deriveMarkdown(state: SessionState): { markdown: string; metadataBlock: string; metadataLength: number } {
  if (!state.result) return { markdown: '', metadataBlock: '', metadataLength: 0 };
  const metadataBlock = buildMetadataBlock(state.result.sourceMeta, state.settings.metadataStyle);
  const body = mapImageTargetsForMode(state.result.rawBodyMarkdown, state.imageAssets, state.imageMode, {
    targetAliases: state.imageTargetAliases,
  });
  return { markdown: metadataBlock + body, metadataBlock, metadataLength: metadataBlock.length };
}

function applyImageTokensOnCurrentMarkdown(
  currentMarkdown: string,
  assets: ImageAsset[],
  mode: ImageMode,
  oldAssets: ImageAsset[],
  aliases: Record<string, string>,
): string {
  return mapImageTargetsForMode(currentMarkdown, assets, mode, { oldAssets, targetAliases: aliases });
}

function buildHttpErrorNotice(error: ApiErrorShape, count = 1): UiWarningView {
  const message = formatApiErrorMessage(
    error.code,
    error.status,
    error.details || {},
    error.message,
    error.requestId ?? undefined,
  );
  return {
    key: `http:${error.code}`,
    source: 'http',
    code: error.code,
    severity: 'error',
    title: errorTitleForCode(error.code),
    message,
    action: null,
    recoveryActions: buildApiErrorRecoveryActions(error.code, error.status, error.details || {}),
    requestId: error.requestId ?? null,
    dismissible: true,
    count: Math.max(1, count),
  };
}

function errorTitleForCode(code: string): string {
  switch (code) {
    case 'SSRF_BLOCKED':
    case 'REDIRECT_SSRF_BLOCKED':
      return '目标地址被安全策略拦截（SSRF）';
    case 'NON_HTML_RESPONSE':
      return '链接返回的不是 HTML 网页';
    case 'UPSTREAM_HTTP_ERROR':
      return '目标站点返回异常状态';
    case 'UPSTREAM_TIMEOUT':
    case 'CLIENT_TIMEOUT':
      return '请求超时';
    case 'NETWORK_ERROR':
      return '后端连接异常';
    case 'ENCODING_DECODE_FAILED':
      return '字符编码解码失败';
    case 'INVALID_URL':
      return '链接格式不正确';
    case 'INVALID_PARAMS':
      return '请求参数不符合要求';
    case 'PAYLOAD_TOO_LARGE':
      return '内容大小超过上限';
    default:
      return '请求失败';
  }
}

export function upsertNoticeList(list: UiWarningView[], notice: UiWarningView, incrementCount = true): UiWarningView[] {
  const idx = list.findIndex((n) => n.key === notice.key);
  if (idx < 0) return [...list, { ...notice, count: Math.max(1, notice.count || 1) }];
  const prev = list[idx];
  const next = list.slice();
  next[idx] = {
    ...notice,
    count: incrementCount ? prev.count + 1 : Math.max(1, notice.count || 1),
  };
  return next;
}

export function buildSourceWarningViews(
  warnings: readonly { code: string; message: string; details?: Record<string, unknown> }[],
  sourceType: SourceDocument['sourceType'],
): UiWarningView[] {
  const sourcePrefix: 'fetch' | 'file' = sourceType === 'url' ? 'fetch' : 'file';
  const out: UiWarningView[] = [];
  const seen = new Map<string, UiWarningView>();
  for (const w of warnings) {
    const key = `${sourcePrefix}:${w.code}`;
    const prev = seen.get(key);
    if (prev) {
      prev.count += 1;
      prev.message = w.message || prev.message;
      continue;
    }
    const item: UiWarningView = {
      key,
      source: sourcePrefix,
      code: w.code,
      severity: 'warning',
      title: WARNING_ITEM_TITLES[w.code] || '接口提示',
      message: w.message || WARNING_ITEM_TITLES[w.code] || w.code,
      action: null,
      recoveryActions:
        w.code === 'LIKELY_SPA_SHELL'
          ? [{ key: 'switch-to-file', label: '改用网页文件导入', primary: true }]
          : [],
      requestId: null,
      dismissible: true,
      count: 1,
      ...(w.details && Object.keys(w.details).length > 0 ? { detailsText: safeJsonText(w.details) } : {}),
    };
    seen.set(key, item);
    out.push(item);
  }
  return out;
}

export function buildQualityWarningViews(warnings: readonly QualityWarning[]): UiWarningView[] {
  const out: UiWarningView[] = [];
  const seen = new Map<string, UiWarningView>();
  for (const w of warnings) {
    const key = `quality:${w.code}`;
    const prev = seen.get(key);
    if (prev) {
      prev.count += 1;
      prev.message = w.message || prev.message;
      continue;
    }
    const item: UiWarningView = {
      key,
      source: 'quality',
      code: w.code,
      severity: 'warning',
      title: QUALITY_WARNING_TITLES[w.code] || w.code,
      message: w.message || QUALITY_WARNING_TITLES[w.code] || w.code,
      action: w.action ?? null,
      recoveryActions: [],
      requestId: null,
      dismissible: true,
      count: 1,
    };
    seen.set(key, item);
    out.push(item);
  }
  return out;
}

function safeJsonText(value: unknown): string {
  try {
    return JSON.stringify(value, null, 2);
  } catch {
    return String(value);
  }
}

function pushLocalInfoNotice(state: SessionState, key: string, message: string, severity: 'info' | 'warning' = 'info'): UiWarningView[] {
  const notice: UiWarningView = {
    key,
    source: 'quality',
    code: '',
    severity,
    title: message,
    message,
    action: null,
    recoveryActions: [],
    requestId: null,
    dismissible: true,
    count: 1,
  };
  return upsertNoticeList(state.warnings, notice, false);
}

function normalizePointDraft(current: PointDraft, partial?: Partial<PointDraft> | null): PointDraft {
  const p = partial || {};
  return {
    includeSelector: typeof p.includeSelector === 'string' ? p.includeSelector : current.includeSelector,
    includeTargetUid:
      p.includeTargetUid === null
        ? null
        : typeof p.includeTargetUid === 'string'
          ? p.includeTargetUid
          : current.includeTargetUid,
    pickedExcludeStack: Array.isArray(p.pickedExcludeStack)
      ? dedupeStrings(p.pickedExcludeStack)
      : current.pickedExcludeStack.slice(),
  };
}

function currentEffectiveDraft(settings: ConversionSettings): PointDraft {
  return {
    includeSelector: settings.includeSelector,
    includeTargetUid: settings.includeTargetUid,
    pickedExcludeStack: settings.pickedExcludeStack.slice(),
  };
}

function applyDraftToSettings(settings: ConversionSettings, draft: PointDraft): ConversionSettings {
  return {
    ...settings,
    includeSelector: draft.includeSelector,
    includeTargetUid: draft.includeTargetUid,
    pickedExcludeStack: draft.pickedExcludeStack.slice(),
  };
}

function clearPointCommitDialog(state: SessionState): Pick<SessionState, 'confirmDialog' | 'pointSelect'> {
  const pointSelect: PointSelectState = {
    ...state.pointSelect,
    pendingPointDraft: null,
  };
  const confirmDialog =
    state.confirmDialog && state.confirmDialog.type === 'point-commit' ? null : state.confirmDialog;
  return { pointSelect, confirmDialog };
}

function runPointCommitFlow(state: SessionState, partial: Partial<PointDraft> | undefined): SessionState {
  if (!state.result) {
    // 尚未载入文档：选择器可直接写入（无正文可覆盖）
    const draft = normalizePointDraft(currentEffectiveDraft(state.settings), partial);
    return syncAliases({
      ...state,
      settings: applyDraftToSettings(state.settings, draft),
      ...clearPointCommitDialog(state),
    });
  }

  const draft = normalizePointDraft(currentEffectiveDraft(state.settings), partial);
  if (!state.result.isDirty) {
    return syncAliases({
      ...state,
      settings: applyDraftToSettings(state.settings, draft),
      ...clearPointCommitDialog(state),
    });
  }

  // dirty：只暂存严格 3 键草稿并弹确认，已生效选择器与 markdown 零改动
  const draftOnly: PointDraft = {
    includeSelector: draft.includeSelector,
    includeTargetUid: draft.includeTargetUid,
    pickedExcludeStack: draft.pickedExcludeStack.slice(),
  };
  return syncAliases({
    ...state,
    pointSelect: {
      ...state.pointSelect,
      pendingPointDraft: draftOnly,
    },
    confirmDialog: {
      type: 'point-commit',
      kind: 'point-commit',
      title: '重新转换将覆盖手动修改',
      message: '待确认后应用，取消保持原样。确认后原手改全文将暂存到会话备份。',
    },
  });
}

function isMetadataOnlyPatch(patch: Partial<ConversionSettings>): boolean {
  const keys = Object.keys(patch);
  return keys.length === 1 && keys[0] === 'metadataStyle';
}

function handleMetadataStyleChanged(state: SessionState, style: MetadataStyle): SessionState {
  if (!state.result) {
    return syncAliases({
      ...state,
      settings: { ...state.settings, metadataStyle: style },
    });
  }
  const newBlock = buildMetadataBlock(state.result.sourceMeta, style);
  const replaced = replaceMetadataBlock(
    state.result.markdown,
    state.result.metadataLength,
    newBlock,
  );
  const nextResult: ConversionResult = {
    ...state.result,
    metadataBlock: newBlock,
    metadataLength: replaced.metadataLength,
    markdown: replaced.markdown,
    isDirty: state.result.isDirty,
  };
  const withCounts = refreshMarkdownCounts(pickStrictResult(nextResult));
  return syncAliases({
    ...state,
    settings: { ...state.settings, metadataStyle: style },
    result: withCounts,
  });
}

function applyContentModeAndPatchToSettings(settings: ConversionSettings, patch: Partial<ConversionSettings>): ConversionSettings {
  const next = applySettingsPatch(settings, patch, true).settings;
  if (Object.prototype.hasOwnProperty.call(patch, 'contentMode')) {
    next.includeSelector = '';
    next.includeTargetUid = null;
  }
  return next;
}

function handleConfirmDialogConfirm(state: SessionState, explicitKind?: ConfirmDialogType): SessionState {
  const dialogType: ConfirmDialogType | null = explicitKind || state.confirmDialog?.type || (state.pointSelect.pendingPointDraft ? 'point-commit' : null);
  if (!dialogType) return state;

  if (dialogType === 'point-commit') {
    const draft = state.pointSelect.pendingPointDraft;
    if (!draft) {
      return syncAliases({ ...state, confirmDialog: null });
    }
    const manualBackup = state.result ? state.result.markdown : state.manualBackup;
    const nextResult = state.result
      ? refreshMarkdownCounts(pickStrictResult({ ...state.result, isDirty: false }))
      : null;
    return syncAliases({
      ...state,
      settings: applyDraftToSettings(state.settings, draft),
      result: nextResult,
      manualBackup,
      pointSelect: { ...state.pointSelect, pendingPointDraft: null },
      confirmDialog: null,
      load: { ...state.load, isRecomputing: Boolean(state.source) },
    });
  }

  if (dialogType === 'reconvert') {
    const patch = state.confirmDialog?.pendingPatch || {};
    const manualBackup = state.result ? state.result.markdown : state.manualBackup;
    const nextResult = state.result
      ? refreshMarkdownCounts(pickStrictResult({ ...state.result, isDirty: false }))
      : null;
    return syncAliases({
      ...state,
      settings: applyContentModeAndPatchToSettings(state.settings, patch),
      result: nextResult,
      manualBackup,
      pointSelect: { ...state.pointSelect, pendingPointDraft: null },
      confirmDialog: null,
      load: { ...state.load, isRecomputing: Boolean(state.source) },
    });
  }

  if (dialogType === 'remove-failed-images') {
    const after = handleRemoveFailedImages(state);
    return syncAliases({ ...after, confirmDialog: null });
  }

  return syncAliases({ ...state, confirmDialog: null });
}

function handleRemoveFailedImages(state: SessionState): SessionState {
  if (!state.result) return state;
  const { markdown, removedCount } = removeFailedImageTargets(state.result.markdown, state.imageAssets);
  if (removedCount === 0) {
    return syncAliases({
      ...state,
      imageDownload: { ...state.imageDownload, removedCount: 0 },
    });
  }
  const manualBackup = state.result.markdown;
  const nextResult = refreshMarkdownCounts(
    pickStrictResult({
      ...state.result,
      markdown,
      isDirty: true,
    }),
  );
  return syncAliases({
    ...state,
    result: nextResult,
    manualBackup,
    imageDownload: { ...state.imageDownload, removedCount },
    warnings: pushLocalInfoNotice(state, 'local:image-remove-failed', `已移除 ${removedCount} 处失败图片引用（可从手改备份撤销）`),
  });
}

function handleDialogClosed(state: SessionState): SessionState {
  // 取消/关闭弹窗：草稿清空，已生效 settings、选择器、markdown、isDirty、manualBackup 全部保持不变
  return syncAliases({
    ...state,
    pointSelect: {
      ...state.pointSelect,
      pendingPointDraft: null,
    },
    confirmDialog: null,
  });
}

function applyRecomputedResult(state: SessionState, action: Extract<SessionAction, { type: 'recomputeCompleted' }>): SessionState {
  if (!state.source || state.source.documentId !== action.documentId) return state;
  if (state.load.computeSeq !== action.computeSeq) return state;
  // 重算进行中用户又手动编辑了正文：保护手改不被迟到重算覆盖
  if (state.result?.isDirty) {
    return syncAliases({
      ...state,
      load: { ...state.load, isRecomputing: false },
    });
  }

  const derived = deriveMarkdown({
    ...state,
    result: action.result,
    imageAssets: action.imageAssets ?? state.imageAssets,
    imageTargetAliases: action.imageTargetAliases ?? state.imageTargetAliases,
  });
  const metadataBlock = derived.metadataBlock;
  const metadataLength = derived.metadataLength;
  const cleanMarkdown = derived.markdown;

  let nextResult: ConversionResult = {
    ...action.result,
    metadataBlock,
    metadataLength,
    markdown: cleanMarkdown,
    isDirty: false,
  };
  nextResult = refreshMarkdownCounts(pickStrictResult(nextResult));

  // 契约 6.4.4 规则 2：quality 警告严格与本次最新 result.warnings 同步；http 错误保留
  const keptNonQuality = state.warnings.filter((w) => w.source !== 'quality' || w.code === '');
  const nextWarnings: UiWarningView[] = [...keptNonQuality];
  for (const qw of buildQualityWarningViews(nextResult.warnings)) {
    nextWarnings.push(qw);
  }
  if (action.imageWarnings) {
    for (const qw of buildQualityWarningViews(action.imageWarnings)) {
      const idx = nextWarnings.findIndex((n) => n.key === qw.key);
      if (idx >= 0) nextWarnings[idx] = qw;
      else nextWarnings.push(qw);
    }
  }

  return syncAliases({
    ...state,
    result: nextResult,
    imageAssets: action.imageAssets ? action.imageAssets.map((a) => ({ ...a, sourceRef: { ...a.sourceRef } })) : state.imageAssets,
    imageTargetAliases: action.imageTargetAliases ? { ...action.imageTargetAliases } : state.imageTargetAliases,
    convertedSourceHtml:
      action.convertedSourceHtml !== undefined ? action.convertedSourceHtml : state.convertedSourceHtml,
    sourcePreviewHtml:
      action.sourcePreviewHtml !== undefined ? action.sourcePreviewHtml : state.sourcePreviewHtml,
    load: { ...state.load, isRecomputing: false, error: null },
    warnings: nextWarnings,
  });
}

export function sessionReducer(state: SessionState, action: SessionAction): SessionState {
  switch (action.type) {
    case 'prefsLoaded': {
      const mergedSettings = applyPrefsToSettings(state.settings, action.prefs || {});
      const ui: UiViewState = { ...state.ui };
      const p = action.prefs || {};
      if (typeof p.splitRatio === 'number') ui.splitRatio = clampSplitRatio(p.splitRatio);
      if (p.leftView === 'preview' || p.leftView === 'source') ui.leftView = p.leftView;
      if (p.rightView === 'markdown' || p.rightView === 'preview') ui.rightView = p.rightView;
      if (typeof p.onlyInScope === 'boolean') ui.onlyInScope = p.onlyInScope;
      return syncAliases({ ...state, settings: mergedSettings, ui });
    }

    case 'applyPreset': {
      return sessionReducer(state, {
        type: 'settingsChanged',
        patch: { preset: action.preset },
        force: action.force,
      });
    }

    case 'selectContentMode': {
      const patch: Partial<ConversionSettings> = {
        contentMode: action.contentMode,
        includeSelector: '',
        includeTargetUid: null,
      };
      if (!state.result || !state.result.isDirty || action.force) {
        const settings = applyContentModeAndPatchToSettings(state.settings, patch);
        return syncAliases({ ...state, settings, confirmDialog: null });
      }
      return syncAliases({
        ...state,
        confirmDialog: {
          type: 'reconvert',
          kind: 'reconvert',
          title: '重新转换将覆盖手动修改',
          message: '切换内容模式将重新转换并覆盖手动修改，确认前可保留手改副本。',
          pendingPatch: patch,
        },
      });
    }

    case 'settingsChanged': {
      const patch = action.patch || {};
      if (isMetadataOnlyPatch(patch)) {
        const style = patch.metadataStyle as MetadataStyle;
        return handleMetadataStyleChanged(state, style);
      }

      const isDirty = Boolean(state.result?.isDirty);
      if (isDirty && !action.force) {
        return syncAliases({
          ...state,
          confirmDialog: {
            type: 'reconvert',
            kind: 'reconvert',
            title: '重新转换将覆盖手动修改',
            message: '参数变更将重新转换并覆盖手动修改，确认前手改结果保持不变。',
            pendingPatch: { ...patch },
          },
        });
      }

      const settings = applyContentModeAndPatchToSettings(state.settings, patch);
      return syncAliases({
        ...state,
        settings,
        ...(isDirty && action.force
          ? {
              result: state.result ? pickStrictResult({ ...state.result, isDirty: false }) : null,
              confirmDialog: null,
            }
          : {}),
      });
    }

    case 'metadataStyleChanged': {
      const style = action.metadataStyle || action.style || state.settings.metadataStyle;
      return handleMetadataStyleChanged(state, style);
    }

    case 'loadStarted': {
      return syncAliases({
        ...state,
        load: {
          ...state.load,
          isLoading: true,
          error: null,
          requestSeq: action.requestSeq,
          batchSeq: action.batchSeq !== undefined ? action.batchSeq : state.load.batchSeq,
          computeSeq: action.computeSeq !== undefined ? action.computeSeq : state.load.computeSeq,
        },
      });
    }

    case 'loadCancelled': {
      if (action.requestSeq !== undefined && action.requestSeq !== state.load.requestSeq) return state;
      const warnings = pushLocalInfoNotice(
        state,
        'local:load-cancelled',
        action.message || '已取消本次抓取/解析，已保留上次成功结果',
        'info',
      );
      return syncAliases({
        ...state,
        load: { ...state.load, isLoading: false },
        warnings,
        allowPrivate: false,
      });
    }

    case 'loadFailed': {
      if (action.requestSeq !== undefined && action.requestSeq !== state.load.requestSeq) return state;
      const existing = state.warnings.find((w) => w.key === `http:${action.error.code}`);
      const notice = action.notice || buildHttpErrorNotice(action.error, existing ? existing.count + 1 : 1);
      const warnings = action.notice
        ? upsertNoticeList(state.warnings, action.notice, true)
        : upsertNoticeList(state.warnings, notice, false);
      return syncAliases({
        ...state,
        load: { ...state.load, isLoading: false, error: action.error },
        warnings,
        allowPrivate: false,
      });
    }

    case 'sourceLoaded': {
      const source = action.source;
      const rawAssets = action.imageAssets || [];
      const targetAliases = action.imageTargetAliases ? { ...action.imageTargetAliases } : {};
      for (const a of rawAssets) {
        if (a.localPath) targetAliases[a.localPath] = a.imageId;
      }
      const derived = deriveMarkdown({
        ...state,
        result: action.result,
        imageAssets: rawAssets,
        imageTargetAliases: targetAliases,
      });
      const metadataBlock = derived.metadataBlock;
      const markdown = derived.markdown;
      let result = pickStrictResult({
        ...action.result,
        metadataBlock,
        metadataLength: metadataBlock.length,
        markdown,
        isDirty: false,
      });
      result = refreshMarkdownCounts(result);

      const settings: ConversionSettings = {
        ...state.settings,
        includeSelector: '',
        includeTargetUid: null,
        pickedExcludeStack: [],
        customCssSelectors: [],
      };

      // 契约 6.4.4 规则 1：移除上一文档全部带 code 的旧通知，保留无 code 的纯本地操作反馈
      const keptNotices = state.warnings.filter((w) => w.code === '');
      const notices: UiWarningView[] = [...keptNotices];
      for (const w of buildSourceWarningViews(source.warnings || [], source.sourceType)) {
        notices.push(w);
      }
      for (const w of buildQualityWarningViews(result.warnings)) {
        notices.push(w);
      }
      if (action.imageWarnings && action.imageWarnings.length > 0) {
        for (const w of buildQualityWarningViews(action.imageWarnings)) {
          const idx = notices.findIndex((n) => n.key === w.key);
          if (idx >= 0) notices[idx] = w;
          else notices.push(w);
        }
      }

      const convertedSourceHtml = action.convertedSourceHtml !== undefined ? action.convertedSourceHtml : source.html;
      const sourcePreviewHtml = action.sourcePreviewHtml !== undefined ? action.sourcePreviewHtml : source.html;

      return syncAliases({
        ...state,
        source,
        settings,
        result,
        imageAssets: rawAssets.map((a) => ({ ...a, sourceRef: { ...a.sourceRef } })),
        imageTargetAliases: targetAliases,
        manualBackup: null,
        allowPrivate: false,
        plainTextPasteActive: result.warnings.some((w) => w.code === 'PLAIN_TEXT_PASTE'),
        convertedSourceHtml,
        sourcePreviewHtml,
        ui: {
          ...state.ui,
          onlyInScope: state.pointSelect.active ? state.pointSelect.savedOnlyInScope : state.ui.onlyInScope,
        },
        pointSelect: {
          active: false,
          subMode: 'include',
          hoverCandidate: null,
          historyStack: [],
          savedOnlyInScope: state.pointSelect.active ? state.pointSelect.savedOnlyInScope : state.ui.onlyInScope,
          pendingPointDraft: null,
          modeEpoch: state.pointSelect.modeEpoch + 1,
        },
        load: {
          ...state.load,
          isLoading: false,
          isRecomputing: false,
          error: null,
          requestSeq: action.requestSeq !== undefined ? action.requestSeq : state.load.requestSeq + 1,
          batchSeq: action.batchSeq !== undefined ? action.batchSeq : state.load.batchSeq + 1,
          computeSeq: action.computeSeq !== undefined ? action.computeSeq : state.load.computeSeq + 1,
        },
        imageDownload: {
          running: false,
          done: 0,
          total: rawAssets.length,
          message: null,
          cancelled: false,
          limitReached: false,
          removedCount: 0,
        },
        confirmDialog: null,
        warnings: notices,
      });
    }

    case 'recomputeStarted': {
      if (action.documentId && (!state.source || state.source.documentId !== action.documentId)) {
        return state;
      }
      return syncAliases({
        ...state,
        load: { ...state.load, computeSeq: action.computeSeq, isRecomputing: true },
      });
    }

    case 'recomputeCompleted': {
      return applyRecomputedResult(state, action);
    }

    case 'recomputeSettled': {
      if (action.computeSeq !== undefined && action.computeSeq !== state.load.computeSeq) return state;
      const warnings = action.message
        ? pushLocalInfoNotice(state, 'local:recompute-settled', action.message, 'warning')
        : state.warnings;
      return syncAliases({
        ...state,
        load: { ...state.load, isRecomputing: false },
        warnings,
      });
    }

    case 'markdownEdited': {
      if (!state.result) return state;
      const text = action.markdown !== undefined ? action.markdown : action.value ?? '';
      const nextResult = refreshMarkdownCounts(
        pickStrictResult({
          ...state.result,
          markdown: text,
          isDirty: true,
        }),
      );
      return syncAliases({ ...state, result: nextResult });
    }

    case 'resetMarkdown': {
      if (!state.result) return state;
      const derived = deriveMarkdown(state);
      const metadataBlock = derived.metadataBlock;
      const markdown = derived.markdown;
      const nextResult = refreshMarkdownCounts(
        pickStrictResult({
          ...state.result,
          metadataBlock,
          metadataLength: metadataBlock.length,
          markdown,
          isDirty: false,
        }),
      );
      return syncAliases({
        ...state,
        result: nextResult,
        manualBackup: null,
      });
    }

    case 'restoreManualBackup': {
      if (!state.result || state.manualBackup === null) return state;
      const nextResult = refreshMarkdownCounts(
        pickStrictResult({
          ...state.result,
          markdown: state.manualBackup,
          isDirty: true,
        }),
      );
      return syncAliases({ ...state, result: nextResult });
    }

    case 'clearManualBackup': {
      return syncAliases({ ...state, manualBackup: null });
    }

    case 'imageModeChanged': {
      const nextMode: ImageMode = action.imageMode || action.mode || (state.imageMode === 'online' ? 'local' : 'online');
      if (!state.result) {
        return syncAliases({ ...state, imageMode: nextMode });
      }
      const markdown = applyImageTokensOnCurrentMarkdown(
        state.result.markdown,
        state.imageAssets,
        nextMode,
        state.imageAssets,
        state.imageTargetAliases,
      );
      const nextResult = refreshMarkdownCounts(
        pickStrictResult({
          ...state.result,
          markdown,
          isDirty: state.result.isDirty,
        }),
      );
      return syncAliases({
        ...state,
        imageMode: nextMode,
        result: nextResult,
      });
    }

    case 'imageAssetsRebuilt': {
      const oldAssets = state.imageAssets;
      const aliases = { ...state.imageTargetAliases, ...(action.targetAliases || {}) };
      for (const a of action.imageAssets) {
        if (a.localPath) aliases[a.localPath] = a.imageId;
      }
      let nextResult = state.result;
      if (state.result) {
        const markdown = applyImageTokensOnCurrentMarkdown(
          state.result.markdown,
          action.imageAssets,
          state.imageMode,
          oldAssets,
          aliases,
        );
        nextResult = refreshMarkdownCounts(
          pickStrictResult({ ...state.result, markdown, isDirty: state.result.isDirty }),
        );
      }
      let warnings = state.warnings;
      if (action.extraWarnings && action.extraWarnings.length > 0) {
        for (const w of buildQualityWarningViews(action.extraWarnings)) {
          warnings = upsertNoticeList(warnings, w, false);
        }
      }
      return syncAliases({
        ...state,
        imageAssets: action.imageAssets.map((a) => ({ ...a, sourceRef: { ...a.sourceRef } })),
        imageTargetAliases: aliases,
        result: nextResult,
        warnings,
      });
    }

    case 'imagesMarkedDownloading': {
      const ids = new Set<string>([...(action.imageIds || []), ...(action.clientKeys || [])]);
      const imageAssets = state.imageAssets.map((a) => {
        if (ids.size > 0 && !ids.has(a.imageId)) return a;
        if (a.status === 'ready') return a;
        const next: ImageAsset = {
          ...a,
          status: 'downloading',
          localPath: null,
          errorCode: null,
          errorMessage: null,
        };
        return next;
      });
      return syncAliases({
        ...state,
        imageAssets,
        imageDownload: {
          ...state.imageDownload,
          running: true,
          cancelled: false,
          message: null,
        },
      });
    }

    case 'imageDownloadStarted': {
      return syncAliases({
        ...state,
        load: {
          ...state.load,
          batchSeq: action.batchSeq !== undefined ? action.batchSeq : state.load.batchSeq,
        },
        imageDownload: {
          ...state.imageDownload,
          running: true,
          done: action.done ?? 0,
          total: action.total,
          message: null,
          cancelled: false,
          limitReached: false,
        },
      });
    }

    case 'imageBatchProgress': {
      return syncAliases({
        ...state,
        imageDownload: {
          ...state.imageDownload,
          done: action.done !== undefined ? action.done : state.imageDownload.done,
          total: action.total !== undefined ? action.total : state.imageDownload.total,
          running: action.running !== undefined ? action.running : state.imageDownload.running,
        },
      });
    }

    case 'imageBatchCompleted': {
      if (action.documentId !== undefined && (!state.source || state.source.documentId !== action.documentId)) {
        return state;
      }
      if (action.batchSeq !== undefined && action.batchSeq !== state.load.batchSeq) {
        return state;
      }
      const response = action.response || action.batch;
      if (!response) return state;

      const oldAssets = state.imageAssets;
      const mergedAssets = mergeImageResults(oldAssets, response);
      const aliases = { ...state.imageTargetAliases };
      for (const a of mergedAssets) {
        if (a.localPath) aliases[a.localPath] = a.imageId;
      }

      let nextResult = state.result;
      if (state.result) {
        const markdown = applyImageTokensOnCurrentMarkdown(
          state.result.markdown,
          mergedAssets,
          state.imageMode,
          oldAssets,
          aliases,
        );
        nextResult = refreshMarkdownCounts(
          pickStrictResult({
            ...state.result,
            markdown,
            isDirty: state.result.isDirty,
          }),
        );
      }

      const done = action.done !== undefined
        ? action.done
        : Math.min(
            state.imageDownload.total || mergedAssets.length,
            state.imageDownload.done + response.items.length,
          );
      const running = action.finished !== undefined
        ? !action.finished
        : action.total !== undefined
          ? done < action.total
          : state.imageDownload.running;

      return syncAliases({
        ...state,
        imageAssets: mergedAssets,
        imageTargetAliases: aliases,
        result: nextResult,
        imageDownload: {
          ...state.imageDownload,
          done,
          total: action.total !== undefined ? action.total : state.imageDownload.total,
          running,
        },
      });
    }

    case 'imageBatchCancelled': {
      const readyCount =
        action.readyCount !== undefined
          ? action.readyCount
          : state.imageAssets.filter((a) => a.status === 'ready').length;
      const exactMessage = `已取消：成功 ${readyCount} 项已引用本地文件，其余保留在线链接，可点重试继续`;
      const imageAssets = state.imageAssets.map((a) =>
        a.status === 'downloading' ? { ...a, status: 'pending' as const, localPath: null } : a,
      );
      if (action.silent) {
        return syncAliases({
          ...state,
          imageAssets,
          imageDownload: {
            ...state.imageDownload,
            running: false,
            cancelled: false,
            message: null,
          },
        });
      }
      return syncAliases({
        ...state,
        imageAssets,
        imageDownload: {
          ...state.imageDownload,
          running: false,
          cancelled: true,
          message: exactMessage,
        },
        warnings: pushLocalInfoNotice(state, 'local:image-batch-cancelled', exactMessage, 'warning'),
      });
    }

    case 'imageBatchError': {
      const imageAssets = action.markDownloadingFailed === false
        ? state.imageAssets
        : state.imageAssets.map((a) =>
            a.status === 'downloading'
              ? { ...a, status: 'failed' as const, localPath: null, errorCode: 'BATCH_REQUEST_FAILED', errorMessage: action.message }
              : a,
          );
      return syncAliases({
        ...state,
        imageAssets,
        imageDownload: {
          ...state.imageDownload,
          running: false,
          message: action.message,
        },
        warnings: pushLocalInfoNotice(state, 'local:image-batch-error', action.message, 'warning'),
      });
    }

    case 'imageDownloadFinished': {
      const msg = action.message !== undefined ? action.message : state.imageDownload.message;
      const warnings =
        action.message
          ? pushLocalInfoNotice(state, 'local:image-download-finished', action.message, 'warning')
          : state.warnings;
      return syncAliases({
        ...state,
        imageDownload: {
          ...state.imageDownload,
          running: false,
          limitReached: Boolean(action.limitReached),
          message: msg,
        },
        warnings,
      });
    }

    case 'requestRemoveFailedImages': {
      const failedCount = action.failedCount ?? state.imageAssets.filter((a) => a.status === 'failed').length;
      if (failedCount === 0) return state;
      return syncAliases({
        ...state,
        confirmDialog: {
          type: 'remove-failed-images',
          kind: 'remove-failed-images',
          title: '移除失败图片引用',
          message: `将从 Markdown 中移除 ${failedCount} 张下载失败图片的引用（不改正文文字与代码块），移除前文本会存入手改备份供撤销。确认移除？`,
        },
      });
    }

    case 'removeFailedImages': {
      return handleRemoveFailedImages(state);
    }

    case 'requestPointCommit': {
      const partial = action.draft || action.next || action.nextSettings;
      return runPointCommitFlow(state, partial);
    }

    case 'commitPointSettings': {
      const partial = action.nextSettings || action.draft;
      const draft = normalizePointDraft(currentEffectiveDraft(state.settings), partial);
      const pointCleared = clearPointCommitDialog(state);
      return syncAliases({
        ...state,
        settings: applyDraftToSettings(state.settings, draft),
        pointSelect: pointCleared.pointSelect,
        confirmDialog: pointCleared.confirmDialog,
      });
    }

    case 'confirmPendingPoint':
      return handleConfirmDialogConfirm(state, 'point-commit');

    case 'confirmReconvert':
      return handleConfirmDialogConfirm(state, 'reconvert');

    case 'confirmDialogConfirmed':
      return handleConfirmDialogConfirm(state);

    case 'cancelPendingPoint':
    case 'confirmDialogClosed':
      return handleDialogClosed(state);

    case 'undoPointExclude': {
      if (state.settings.pickedExcludeStack.length === 0) return state;
      return runPointCommitFlow(state, {
        pickedExcludeStack: state.settings.pickedExcludeStack.slice(0, -1),
      });
    }

    case 'removePointExcludeAt': {
      const stack = state.settings.pickedExcludeStack;
      const nextStack = stack.slice();
      if (action.index !== undefined && action.index >= 0 && action.index < nextStack.length) {
        nextStack.splice(action.index, 1);
      } else if (action.selector !== undefined) {
        const idx = nextStack.indexOf(action.selector);
        if (idx >= 0) nextStack.splice(idx, 1);
      }
      if (nextStack.length === stack.length) return state;
      return runPointCommitFlow(state, { pickedExcludeStack: nextStack });
    }

    case 'resetPointAll': {
      return runPointCommitFlow(state, {
        includeSelector: '',
        includeTargetUid: null,
        pickedExcludeStack: [],
      });
    }

    case 'unlock': {
      return runPointCommitFlow(state, {
        includeSelector: '',
        includeTargetUid: null,
      });
    }

    case 'requestPlainTextPasteConfirm': {
      return syncAliases({
        ...state,
        confirmDialog: {
          type: 'plain-text-paste',
          kind: 'plain-text-paste',
          title: '未检测到 HTML 标签',
          message: '粘贴内容看起来是纯文本，仍按纯文本段落转换？确认后将按换行包装为段落并转义特殊字符。',
          pendingPaste: { html: action.html, baseUrl: action.baseUrl },
        },
      });
    }

    case 'pointSelectToggled':
      return sessionReducer(state, action.active ? { type: 'enterPointSelect' } : { type: 'exitPointSelect' });

    case 'enterPointSelect': {
      if (state.pointSelect.active) return state;
      return syncAliases({
        ...state,
        ui: {
          ...state.ui,
          leftView: 'preview',
        },
        pointSelect: {
          ...state.pointSelect,
          active: true,
          subMode: 'include',
          hoverCandidate: null,
          historyStack: [],
          savedOnlyInScope: state.ui.onlyInScope,
          pendingPointDraft: null,
          modeEpoch: state.pointSelect.modeEpoch + 1,
        },
      });
    }

    case 'exitPointSelect': {
      // 即使当前未处于点选态，也幂等清理草稿与点选弹窗
      const closePointDialog = state.confirmDialog?.type === 'point-commit' ? null : state.confirmDialog;
      const wasActive = state.pointSelect.active;
      return syncAliases({
        ...state,
        ui: {
          ...state.ui,
          onlyInScope: wasActive ? state.pointSelect.savedOnlyInScope : state.ui.onlyInScope,
        },
        pointSelect: {
          ...state.pointSelect,
          active: false,
          hoverCandidate: null,
          historyStack: [],
          pendingPointDraft: null,
          modeEpoch: wasActive ? state.pointSelect.modeEpoch + 1 : state.pointSelect.modeEpoch,
        },
        confirmDialog: closePointDialog,
      });
    }

    case 'pointSubModeChanged': {
      return syncAliases({
        ...state,
        pointSelect: { ...state.pointSelect, subMode: action.subMode },
      });
    }

    case 'pointHoverChanged': {
      return syncAliases({
        ...state,
        pointSelect: {
          ...state.pointSelect,
          hoverCandidate: action.candidate,
          historyStack: action.historyStack ? action.historyStack.slice() : state.pointSelect.historyStack,
        },
      });
    }

    case 'uiChanged': {
      const patch = action.patch || {};
      const nextUi: UiViewState = {
        ...state.ui,
        ...(patch.splitRatio !== undefined ? { splitRatio: clampSplitRatio(patch.splitRatio) } : {}),
        ...(patch.leftView !== undefined ? { leftView: patch.leftView } : {}),
        ...(patch.rightView !== undefined ? { rightView: patch.rightView } : {}),
        ...(patch.onlyInScope !== undefined ? { onlyInScope: patch.onlyInScope } : {}),
        ...(patch.markRemoved !== undefined ? { markRemoved: patch.markRemoved } : {}),
        ...(patch.syncScroll !== undefined ? { syncScroll: patch.syncScroll } : {}),
        ...(patch.inputTab !== undefined
          ? { inputTab: patch.inputTab }
          : patch.activeInputTab !== undefined
            ? { inputTab: patch.activeInputTab }
            : {}),
        ...(patch.drawerOpen !== undefined ? { drawerOpen: patch.drawerOpen } : {}),
        ...(patch.activeModal !== undefined ? { activeModal: patch.activeModal } : {}),
        ...(patch.saveGuideExpanded !== undefined ? { saveGuideExpanded: patch.saveGuideExpanded } : {}),
      };
      return syncAliases({ ...state, ui: nextUi });
    }

    case 'switchInputTab': {
      const tab = action.tab || action.inputTab || state.ui.inputTab;
      return syncAliases({
        ...state,
        ui: { ...state.ui, inputTab: tab },
      });
    }

    case 'backendOnlineChanged': {
      const wasOnline = state.load.backendOnline;
      let warnings = state.warnings;
      if (action.notice !== null) {
        if (action.notice) {
          warnings = pushLocalInfoNotice(state, 'local:backend-online', action.notice, 'info');
        } else if (!wasOnline && action.online) {
          warnings = pushLocalInfoNotice(state, 'local:backend-online', '后端已重新连接', 'info');
        }
      }
      return syncAliases({
        ...state,
        load: {
          ...state.load,
          backendOnline: action.online,
          healthCheckAt: action.checkedAt !== undefined ? action.checkedAt : state.load.healthCheckAt,
        },
        warnings,
      });
    }

    case 'allowPrivateChanged': {
      const value = action.allowPrivate !== undefined ? action.allowPrivate : action.value;
      return syncAliases({ ...state, allowPrivate: Boolean(value) });
    }

    case 'noticeUpserted': {
      return syncAliases({
        ...state,
        warnings: upsertNoticeList(state.warnings, action.notice, action.incrementCount !== false),
      });
    }

    case 'noticeDismissed': {
      return syncAliases({
        ...state,
        warnings: state.warnings.filter((w) => w.key !== action.key),
      });
    }

    default:
      return state;
  }
}

export function initializeSessionFromPrefs(storage?: StorageLike | null): SessionState {
  const loaded = loadPrefs(storage);
  return createInitialSessionState(loaded.prefs);
}

export { makeQualityWarning };
