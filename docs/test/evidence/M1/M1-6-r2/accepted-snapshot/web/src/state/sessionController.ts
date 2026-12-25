import type {
  ApiErrorShape,
  ContentMode,
  ConversionResult,
  ConversionSettings,
  ImageAsset,
  QualityWarningAction,
  SourceDocument,
  UiRecoveryActionKey,
} from '../types/models';
import { makeQualityWarning } from '../types/models';
import type { EmbeddedResource, ImageDownloadItem } from '../types/api';
import type { ApiAdapter } from '../api/types';
import { ApiError, buildApiErrorRecoveryActions, formatApiErrorMessage, isClientAbortError, normalizeForcedCharset } from '../api/client';
import { resourceAbsoluteUrl } from '../api/resourceUrl';
import { convertSourceDocument } from '../core/engine';
import type { EngineDeps, PreviewSourcesPayload } from '../core/engine';
import type { PipelineDomHost } from '../core/domHost';
import type { StyleProbe } from '../core/styleProbe';
import {
  API_CLIENT_TIMEOUTS,
  HEALTH_POLL_INTERVAL_MS,
  IMAGE_LIMITS,
  PIPELINE_LIMITS,
} from '../core/constants';
import { buildImageAssetsFromMarkdown, toImageDownloadItem } from '../core/images/assetMap';
import { buildMetadataBlock } from '../core/metadata/frontmatter';
import { isValidHttpUrl } from '../core/metadata/sourceMeta';
import type { SampleDefinition } from '../core/samples';
import { savePrefs } from './prefs';
import type { StorageLike } from './prefs';
import type { PointDraft, SessionAction, SessionState } from './sessionReducer';

export type SessionDispatch = (action: SessionAction) => void;
export type ConvertFn = (
  source: SourceDocument,
  settings: ConversionSettings,
  imageAssets: ImageAsset[],
  imageMode: 'online' | 'local',
  deps?: EngineDeps,
) => Promise<ConversionResult>;

export type UiFocusHint =
  | 'focus-url'
  | 'focus-file'
  | 'focus-charset'
  | 'focus-private-option'
  | 'focus-custom-css'
  | 'focus-invalid-field'
  | 'open-image-help';

export interface ControllerDeps {
  api: ApiAdapter;
  getState?: () => SessionState;
  convert?: ConvertFn;
  domHostFactory?: () => PipelineDomHost;
  styleProbe?: StyleProbe;
  /** undefined 时默认尝试 window.localStorage；显式传 null 关闭本地持久化（测试用）。 */
  prefsStorage?: StorageLike | null;
  debounceMs?: number;
  healthPollIntervalMs?: number;
  now?: () => number;
  idFactory?: () => string;
  onUiHint?: (hint: UiFocusHint) => void;
}

export interface SessionController {
  submitUrl(
    url: string,
    forcedCharsetOrAllowPrivate?: string | null | boolean,
    allowPrivateOrCharset?: string | boolean | { allowPrivate?: boolean } | null,
  ): Promise<boolean>;
  submitFile(
    file: File,
    forcedCharset?: string | null,
    options?: { allowPrivate?: boolean },
  ): Promise<boolean>;
  submitPaste(
    html: string,
    baseUrl?: string,
    options?: { confirmedPlainText?: boolean },
  ): Promise<boolean>;
  confirmPlainTextPaste(): Promise<boolean>;
  cancelPlainTextPaste(): void;
  loadSample(sample: SampleDefinition): Promise<boolean>;
  cancelCurrentLoad(): void;
  updateSettings(partial: Partial<ConversionSettings>): void;
  selectContentMode(mode: ContentMode): void;
  confirmDirtyReconvert(): Promise<void>;
  cancelDirtyConfirm(): void;
  requestPointCommit(draft: Partial<PointDraft>): Promise<void>;
  undoPointExclude(): Promise<void>;
  removePointExcludeAt(target: number | { index?: number; selector?: string }): Promise<void>;
  resetPointAll(): Promise<void>;
  unlockSelection(): Promise<void>;
  setAllowPrivate(value: boolean): void;
  switchInputTab(tab: 'url' | 'file' | 'paste'): void;
  setLeftView(view: 'preview' | 'source'): void;
  setRightView(view: 'markdown' | 'preview'): void;
  setOnlyInScope(value: boolean): void;
  setMarkRemoved(value: boolean): void;
  setDrawerOpen(open: boolean): void;
  setSplitRatio(ratio: number): void;
  setSyncScroll(value: boolean): void;
  setPointSubMode(subMode: 'include' | 'exclude'): void;
  setSaveGuideExpanded(value: boolean): void;
  togglePointSelect(active: boolean): void;
  editMarkdown(next: string): void;
  resetMarkdown(): void;
  restoreManualBackup(): void;
  dismissNotice(key: string): void;
  setImageMode(mode: 'online' | 'local', options?: { allowPrivate?: boolean }): Promise<void>;
  startImageLocalMode(options?: { allowPrivate?: boolean }): Promise<void>;
  cancelImageBatch(): void;
  retryFailedImages(): Promise<void>;
  retryIncompleteImages(): Promise<void>;
  requestRemoveFailedImages(): void;
  removeFailedImages(): void;
  confirmRemoveFailedImages(): void;
  startHealthPolling(): void;
  stopHealthPolling(): void;
  recheckHealth(): Promise<boolean>;
  retryLastRequest(): Promise<boolean>;
  dispatchQualityAction(action: QualityWarningAction): Promise<void>;
  dispatchRecoveryAction(key: UiRecoveryActionKey): void;
  bindGetState(fn: () => SessionState): void;
  dispose(): void;
}

type LastRequest =
  | { kind: 'url'; url: string; forcedCharset: string | null }
  | { kind: 'file'; file: File; forcedCharset: string | null };

function resolvePrefsStorage(explicit: StorageLike | null | undefined): StorageLike | null {
  if (explicit !== undefined) return explicit;
  try {
    if (typeof window !== 'undefined' && window.localStorage) return window.localStorage;
  } catch {
    // 隐私模式抛 SecurityError 时关闭持久化
  }
  return null;
}

function defaultIdFactory(): () => string {
  let counter = 0;
  return () => {
    counter += 1;
    try {
      if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
        return crypto.randomUUID();
      }
    } catch {
      // 回退到时间戳+计数器
    }
    return `doc-${Date.now()}-${counter}`;
  };
}

function toApiErrorShape(err: unknown): ApiErrorShape {
  if (err instanceof ApiError) {
    return {
      status: err.status,
      code: err.code,
      message: err.message,
      details: { ...err.details },
      requestId: err.requestId,
    };
  }
  const message = err instanceof Error && err.message ? err.message : '请求失败，请稍后重试';
  return {
    status: 0,
    code: 'NETWORK_ERROR',
    message,
    details: {},
    requestId: null,
  };
}

function escapeHtmlText(raw: string): string {
  return raw
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function hasHtmlTagElement(raw: string): boolean {
  if (typeof DOMParser !== 'undefined') {
    try {
      const doc = new DOMParser().parseFromString(raw, 'text/html');
      return doc.body.querySelector('*') !== null;
    } catch {
      // 回退正则判断
    }
  }
  return /<[a-zA-Z][a-zA-Z0-9:-]*(?:\s[^>]*)?>/.test(raw);
}

function plainTextToParagraphHtml(raw: string): string {
  const normalized = raw.replace(/\r\n?/g, '\n');
  const lines = normalized.split('\n').filter((line) => line.trim().length > 0);
  const paras = lines.map((line) => `<p>${escapeHtmlText(line.trim())}</p>`).join('\n');
  return `<!DOCTYPE html><html><head><meta charset="utf-8"><title>粘贴纯文本</title></head><body>${paras || '<p></p>'}</body></html>`;
}

function isMetadataOnlyPatch(patch: Partial<ConversionSettings>): boolean {
  const keys = Object.keys(patch);
  return keys.length === 1 && keys[0] === 'metadataStyle';
}

function isDocumentHidden(): boolean {
  if (typeof document === 'undefined') return false;
  return document.hidden === true || document.visibilityState === 'hidden';
}

function mergeWarningsUnique<T extends { code: string }>(base: T[], extra: T[]): T[] {
  const out = base.slice();
  const codes = new Set(base.map((w) => w.code));
  for (const w of extra) {
    if (!codes.has(w.code)) {
      out.push(w);
      codes.add(w.code);
    }
  }
  return out;
}

/**
 * 会话副作用编排控制器：只保存 AbortController/定时器/序号等控制元数据，绝不缓存 markdown 字符串。
 * 所有状态变更经 dispatch 进入纯函数 sessionReducer 原子计算；每次读取最新 state 均调用 getState()。
 */
export function createSessionController(dispatch: SessionDispatch, deps: ControllerDeps): SessionController {
  const api = deps.api;
  const convertFn: ConvertFn = deps.convert || convertSourceDocument;
  const debounceMs = deps.debounceMs ?? PIPELINE_LIMITS.settingsDebounceMs;
  const healthIntervalMs = deps.healthPollIntervalMs ?? HEALTH_POLL_INTERVAL_MS;
  const now = deps.now || (() => Date.now());
  const makeId = deps.idFactory || defaultIdFactory();
  const prefsStorage = resolvePrefsStorage(deps.prefsStorage);

  const localSeq = { request: 0, compute: 0, batch: 0 };
  let loadAbort: AbortController | null = null;
  let recomputeAbort: AbortController | null = null;
  let healthAbort: AbortController | null = null;
  let healthDisposeTimer: ReturnType<typeof setTimeout> | null = null;
  let healthInflight: Promise<boolean> | null = null;

  let debounceTimer: ReturnType<typeof setTimeout> | null = null;
  let healthTimer: ReturnType<typeof setInterval> | null = null;
  let healthPollingActive = false;
  let inflightLoadPromise: Promise<boolean> | null = null;

  interface ActiveImageLoop {
    flag: { cancelled: boolean };
    ac: AbortController;
  }
  let activeImageLoop: ActiveImageLoop | null = null;

  let lastKnownOnline = true;
  let everOffline = false;

  let lastRequest: LastRequest | null = null;
  let visibilityListenerAttached = false;
  let focusListenerAttached = false;
  let resourceCheckInflight: Promise<void> | null = null;
  let resourceInflightDocId: string | null = null;
  let resourceCheckSeq = 0;

  const INLINE_RESOURCE_ONLINE_TIP_KEY = 'local:inline-resource-online-tip';

  let boundGetState: (() => SessionState) | null = deps.getState || null;
  function getState(): SessionState {
    if (!boundGetState) {
      throw new Error('sessionController 缺少 getState：请通过 deps.getState 或 bindGetState 注入最新状态读取函数');
    }
    return boundGetState();
  }

  function nextSeq(kind: 'request' | 'compute' | 'batch'): number {
    const l = getState().load;
    const stateVal = kind === 'request' ? l.requestSeq : kind === 'compute' ? l.computeSeq : l.batchSeq;
    localSeq[kind] = Math.max(localSeq[kind], stateVal) + 1;
    return localSeq[kind];
  }

  function persistPrefsNow(): void {
    if (!prefsStorage) return;
    const s = getState();
    savePrefs(prefsStorage, s.settings, s.ui);
  }

  function clearDebounceTimer(): void {
    if (debounceTimer !== null) {
      clearTimeout(debounceTimer);
      debounceTimer = null;
    }
  }

  async function runRecomputeNow(): Promise<void> {
    clearDebounceTimer();
    const s = getState();
    if (!s.source) return;

    const doc = s.source;
    const cSeq = nextSeq('compute');
    if (recomputeAbort) recomputeAbort.abort();
    const rac = new AbortController();
    recomputeAbort = rac;

    dispatch({ type: 'recomputeStarted', documentId: doc.documentId, computeSeq: cSeq });

    const settingsSnapshot: ConversionSettings = {
      ...s.settings,
      pickedExcludeStack: s.settings.pickedExcludeStack.slice(),
      customCssSelectors: s.settings.customCssSelectors.slice(),
    };
    const assetsSnapshot = s.imageAssets.slice();
    const modeSnapshot = s.imageMode;
    const plainTextActive = s.plainTextPasteActive || s.result?.warnings.some((w) => w.code === 'PLAIN_TEXT_PASTE') === true;

    let preview: PreviewSourcesPayload | undefined;

    // 让出微任务给「应用中」状态绘制（不依赖宏任务定时器，兼容 fake timers）
    await Promise.resolve();
    if (rac.signal.aborted || cSeq !== localSeq.compute) return;

    try {
      const converted = await convertFn(doc, settingsSnapshot, assetsSnapshot, modeSnapshot, {
        signal: rac.signal,
        domHostFactory: deps.domHostFactory,
        styleProbe: deps.styleProbe,
        onPreviewSources: (p) => {
          preview = p;
        },
      });

      if (rac.signal.aborted || cSeq !== localSeq.compute) return;
      const latest = getState();
      if (!latest.source || latest.source.documentId !== doc.documentId) return;

      // 重建候选图片资产（复用已有 ready 项 localPath），保持重算后图片映射完整
      const rebuilt = buildImageAssetsFromMarkdown({
        markdown: converted.rawBodyMarkdown,
        baseUrl: doc.baseUrl,
        resources: doc.resources,
        existingAssets: latest.imageAssets,
      });
      const mergedAliases = { ...latest.imageTargetAliases, ...rebuilt.targetAliases };
      const extraQualityWarnings = rebuilt.warnings.slice();
      const finalWarnings = converted.warnings.slice();
      if (plainTextActive && !finalWarnings.some((w) => w.code === 'PLAIN_TEXT_PASTE')) {
        finalWarnings.push(
          makeQualityWarning('PLAIN_TEXT_PASTE', '已按纯文本段落转换（未请求后端服务）。如需保留网页排版请粘贴完整 HTML 或导入网页文件'),
        );
      }
      const mergedQuality = mergeWarningsUnique(finalWarnings, extraQualityWarnings);

      dispatch({
        type: 'recomputeCompleted',
        documentId: doc.documentId,
        computeSeq: cSeq,
        result: { ...converted, warnings: mergedQuality },
        imageAssets: rebuilt.assets,
        imageWarnings: rebuilt.warnings,
        imageTargetAliases: mergedAliases,
        convertedSourceHtml: preview?.convertedSourceHtml,
        sourcePreviewHtml: preview?.sourceHtmlWithUids,
      });
      syncInlineResourceOnlineTip({ imageMode: modeSnapshot, imageAssets: rebuilt.assets, hasSource: true });
    } catch (err) {
      if (rac.signal.aborted || cSeq !== localSeq.compute || isClientAbortError(err)) {
        if (cSeq === localSeq.compute) {
          dispatch({ type: 'recomputeSettled', computeSeq: cSeq });
        }
        return;
      }
      if (cSeq === localSeq.compute) {
        const shape = toApiErrorShape(err);
        dispatch({
          type: 'recomputeSettled',
          computeSeq: cSeq,
          message: `本地重算未完成：${shape.message}（已保留当前编辑内容）`,
        });
      }
    } finally {
      if (recomputeAbort === rac) recomputeAbort = null;
    }
  }

  function scheduleDebouncedRecompute(): void {
    clearDebounceTimer();
    debounceTimer = setTimeout(() => {
      debounceTimer = null;
      void runRecomputeNow();
    }, debounceMs);
  }

  async function runLoadTask(
    reqSeq: number,
    ac: AbortController,
    produce: () => Promise<SourceDocument>,
    extraPlainTextWarning: boolean,
  ): Promise<boolean> {
    try {
      const doc = await produce();
      if (ac.signal.aborted || reqSeq !== localSeq.request) return false;

      const stateNow = getState();
      const modeAtLoadStart = stateNow.imageMode;
      const cleanSettings: ConversionSettings = {
        ...stateNow.settings,
        includeSelector: '',
        includeTargetUid: null,
        pickedExcludeStack: [],
        customCssSelectors: [],
      };
      const computeSeq = nextSeq('compute');
      let preview: PreviewSourcesPayload | undefined;

      const converted = await convertFn(doc, cleanSettings, [], 'online', {
        signal: ac.signal,
        domHostFactory: deps.domHostFactory,
        styleProbe: deps.styleProbe,
        onPreviewSources: (p) => {
          preview = p;
        },
      });

      if (ac.signal.aborted || reqSeq !== localSeq.request) {
        return false;
      }

      const built = buildImageAssetsFromMarkdown({
        markdown: converted.rawBodyMarkdown,
        baseUrl: doc.baseUrl,
        resources: doc.resources,
      });

      const qualityWarnings = extraPlainTextWarning
        ? mergeWarningsUnique(converted.warnings, [
            makeQualityWarning('PLAIN_TEXT_PASTE', '已按纯文本段落转换（未请求后端服务）。如需保留网页排版请粘贴完整 HTML 或导入网页文件'),
          ])
        : converted.warnings;

      const finalResult: ConversionResult = {
        ...converted,
        metadataBlock: converted.metadataBlock || buildMetadataBlock(converted.sourceMeta, cleanSettings.metadataStyle),
        warnings: mergeWarningsUnique(qualityWarnings, built.warnings),
      };

      // 一次性原子替换新文档、转换结果、图片资产与预览 HTML（失败/取消路径绝不执行到这里）
      dispatch({
        type: 'sourceLoaded',
        source: doc,
        result: finalResult,
        imageAssets: built.assets,
        imageTargetAliases: built.targetAliases,
        convertedSourceHtml: preview?.convertedSourceHtml ?? doc.html,
        sourcePreviewHtml: preview?.sourceHtmlWithUids ?? doc.html,
        imageWarnings: built.warnings,
        requestSeq: reqSeq,
        batchSeq: nextSeq('batch'),
        computeSeq,
      });
      if (loadAbort === ac) loadAbort = null;
      syncInlineResourceOnlineTip({ imageMode: modeAtLoadStart, imageAssets: built.assets, hasSource: true });
      void checkResourceAvailability({ documentId: doc.documentId, resources: doc.resources });

      // 新文档沿用 local 图片模式时自动启动本地下载子批
      const afterLoad = getState();
      if (afterLoad.imageMode === 'local' && afterLoad.imageAssets.some((a) => a.status !== 'ready')) {
        void runImageBatchLoop({ allowPrivate: getState().allowPrivate });
      }
      return true;
    } catch (err) {
      if (reqSeq !== localSeq.request) return false;
      if (loadAbort === ac) loadAbort = null;

      if (ac.signal.aborted || isClientAbortError(err)) {
        if (getState().load.isLoading) {
          dispatch({ type: 'loadCancelled', requestSeq: reqSeq });
        }
        return false;
      }

      const shape = toApiErrorShape(err);
      dispatch({ type: 'loadFailed', requestSeq: reqSeq, error: shape });

      // 网络层失败（status===0 且非本地参数错误）自动触发一次健康探测
      if (shape.status === 0 && shape.code !== 'CLIENT_INVALID_PARAMS') {
        void checkHealthInternal();
      }
      return false;
    }
  }

  function beginLoad(): { reqSeq: number; batchSeq: number; ac: AbortController } | null {
    const s = getState();
    if (s.load.isLoading || loadAbort !== null) {
      return null;
    }
    // 新输入开始：中止旧本地重算与图片批次，三把序号全部推进使旧回执失效
    clearDebounceTimer();
    if (recomputeAbort) {
      recomputeAbort.abort();
      recomputeAbort = null;
    }
    if (activeImageLoop) {
      activeImageLoop.flag.cancelled = true;
      activeImageLoop.ac.abort();
      activeImageLoop = null;
    }
    nextSeq('compute');
    resourceCheckSeq += 1;
    const batchSeq = nextSeq('batch');
    const reqSeq = nextSeq('request');

    const ac = new AbortController();
    loadAbort = ac;
    dispatch({ type: 'loadStarted', requestSeq: reqSeq, batchSeq, computeSeq: localSeq.compute });
    return { reqSeq, batchSeq, ac };
  }

  function parseSubmitArgs(
    arg2: string | null | boolean | undefined,
    arg3: string | boolean | { allowPrivate?: boolean } | null | undefined,
  ): { forcedCharset: string | null; allowPrivate: boolean } {
    let forcedCharset: string | null = null;
    let allowPrivate = getState().allowPrivate;

    if (typeof arg2 === 'boolean') {
      allowPrivate = arg2;
      if (typeof arg3 === 'string') forcedCharset = arg3;
    } else {
      forcedCharset = arg2 || null;
      if (typeof arg3 === 'boolean') {
        allowPrivate = arg3;
      } else if (arg3 && typeof arg3 === 'object' && 'allowPrivate' in arg3 && typeof arg3.allowPrivate === 'boolean') {
        allowPrivate = arg3.allowPrivate;
      }
    }
    return { forcedCharset, allowPrivate };
  }

  async function submitUrlImpl(
    rawUrl: string,
    forcedCharsetRaw: string | null,
    allowPrivate: boolean,
  ): Promise<boolean> {
    const url = (rawUrl || '').trim();
    if (!url) {
      dispatch({
        type: 'noticeUpserted',
        incrementCount: false,
        notice: {
          key: 'local:url-empty',
          source: 'http',
          code: '',
          severity: 'warning',
          title: '请输入要抓取的网页 URL',
          message: 'URL 不能为空，请输入以 http:// 或 https:// 开头的完整网页地址',
          action: null,
          recoveryActions: [],
          requestId: null,
          dismissible: true,
          count: 1,
        },
      });
      return false;
    }

    if (getState().load.isLoading || loadAbort !== null) {
      if (inflightLoadPromise) return inflightLoadPromise;
      return false;
    }

    let normCharset: ReturnType<typeof normalizeForcedCharset>;
    try {
      normCharset = normalizeForcedCharset(forcedCharsetRaw);
    } catch (err) {
      dispatch({ type: 'loadFailed', error: toApiErrorShape(err) });
      return false;
    }

    lastRequest = { kind: 'url', url, forcedCharset: normCharset };
    const started = beginLoad();
    if (!started) return false;

    const p = runLoadTask(
      started.reqSeq,
      started.ac,
      async () => {
        const resp = await api.fetchByUrl(
          {
            url,
            allowPrivate,
            forcedCharset: normCharset || null,
          },
          started.ac.signal,
        );
        return {
          sourceType: 'url',
          documentId: makeId(),
          inputUrl: url,
          fileName: null,
          baseUrl: resp.baseUrl,
          title: resp.title,
          html: resp.html,
          charset: resp.charset,
          warnings: resp.warnings,
          resources: [],
          resourceSetId: null,
        };
      },
      false,
    ).finally(() => {
      if (inflightLoadPromise === p) inflightLoadPromise = null;
    });

    inflightLoadPromise = p;
    return p;
  }

  async function submitFileImpl(file: File, forcedCharsetRaw: string | null): Promise<boolean> {
    if (getState().load.isLoading || loadAbort !== null) {
      if (inflightLoadPromise) return inflightLoadPromise;
      return false;
    }

    let normCharset: ReturnType<typeof normalizeForcedCharset>;
    try {
      normCharset = normalizeForcedCharset(forcedCharsetRaw);
    } catch (err) {
      dispatch({ type: 'loadFailed', error: toApiErrorShape(err) });
      return false;
    }

    lastRequest = { kind: 'file', file, forcedCharset: normCharset };
    const started = beginLoad();
    if (!started) return false;

    const p = runLoadTask(
      started.reqSeq,
      started.ac,
      async () => {
        const resp = await api.parseFile(file, normCharset, started.ac.signal);
        return {
          sourceType: resp.sourceType,
          documentId: makeId(),
          inputUrl: null,
          fileName: file.name,
          baseUrl: resp.baseUrl,
          title: resp.title,
          html: resp.html,
          charset: resp.charset,
          warnings: resp.warnings,
          resources: resp.resources,
          resourceSetId: resp.resourceSetId,
        };
      },
      false,
    ).finally(() => {
      if (inflightLoadPromise === p) inflightLoadPromise = null;
    });
    inflightLoadPromise = p;
    return p;
  }

  async function convertLocalSource(
    doc: SourceDocument,
    plainTextWarning: boolean,
  ): Promise<boolean> {
    // 纯本地转换：取消旧输入加载（若有），但不触发任何后端接口
    if (loadAbort) {
      loadAbort.abort();
      loadAbort = null;
    }
    clearDebounceTimer();
    const reqSeq = nextSeq('request');
    nextSeq('batch');
    resourceCheckSeq += 1;

    try {
      dispatch({ type: 'loadStarted', requestSeq: reqSeq, batchSeq: localSeq.batch, computeSeq: localSeq.compute });
      const s = getState();
      const afterModeSnapshot = s.imageMode;
      const cleanSettings: ConversionSettings = {
        ...s.settings,
        includeSelector: '',
        includeTargetUid: null,
        pickedExcludeStack: [],
        customCssSelectors: [],
      };
      let preview: PreviewSourcesPayload | undefined;
      const converted = await convertFn(doc, cleanSettings, [], 'online', {
        domHostFactory: deps.domHostFactory,
        styleProbe: deps.styleProbe,
        onPreviewSources: (p) => {
          preview = p;
        },
      });
      if (reqSeq !== localSeq.request) return false;

      const built = buildImageAssetsFromMarkdown({
        markdown: converted.rawBodyMarkdown,
        baseUrl: doc.baseUrl,
        resources: doc.resources,
      });
      const baseWarnings = plainTextWarning
        ? mergeWarningsUnique(converted.warnings, [
            makeQualityWarning('PLAIN_TEXT_PASTE', '已按纯文本段落转换（未请求后端服务）。如需保留网页排版请粘贴完整 HTML 或导入网页文件'),
          ])
        : converted.warnings;

      dispatch({
        type: 'sourceLoaded',
        source: doc,
        result: { ...converted, warnings: mergeWarningsUnique(baseWarnings, built.warnings) },
        imageAssets: built.assets,
        imageTargetAliases: built.targetAliases,
        convertedSourceHtml: preview?.convertedSourceHtml ?? doc.html,
        sourcePreviewHtml: preview?.sourceHtmlWithUids ?? doc.html,
        imageWarnings: built.warnings,
        requestSeq: reqSeq,
        batchSeq: nextSeq('batch'),
        computeSeq: nextSeq('compute'),
      });

      syncInlineResourceOnlineTip({ imageMode: afterModeSnapshot, imageAssets: built.assets, hasSource: true });
      const after = getState();
      if (after.imageMode === 'local' && after.imageAssets.some((a) => a.status !== 'ready')) {
        void runImageBatchLoop({ allowPrivate: after.allowPrivate });
      }
      return true;
    } catch (err) {
      if (reqSeq !== localSeq.request) return false;
      dispatch({ type: 'recomputeSettled', message: `本地转换未完成：${toApiErrorShape(err).message}` });
      dispatch({ type: 'loadCancelled', requestSeq: reqSeq, message: '本地转换未完成，已保留上次成功结果' });
      return false;
    }
  }

  interface ImageLoopOptions {
    clientKeys?: string[];
    onlyPending?: boolean;
    allowPrivate?: boolean;
  }

  async function runImageBatchLoop(options: ImageLoopOptions): Promise<void> {
    if (activeImageLoop) return;
    const stateAtStart = getState();
    if (!stateAtStart.source) return;

    const docId = stateAtStart.source.documentId;
    const allowPrivate = options.allowPrivate ?? stateAtStart.allowPrivate;

    // 从当前生效 Markdown 重新收集候选（跳过代码块、去重、≤200 截取），复用已 ready 资产
    const currentMd = stateAtStart.result?.markdown || '';
    const baseUrl = stateAtStart.source.baseUrl;
    const resources = stateAtStart.source.resources;
    const rebuilt = buildImageAssetsFromMarkdown({
      markdown: currentMd,
      baseUrl,
      resources,
      existingAssets: stateAtStart.imageAssets,
      maxItems: IMAGE_LIMITS.maxItems,
    });
    if (rebuilt.warnings.length > 0 || rebuilt.assets.length !== stateAtStart.imageAssets.length) {
      dispatch({
        type: 'imageAssetsRebuilt',
        imageAssets: rebuilt.assets,
        targetAliases: rebuilt.targetAliases,
        extraWarnings: rebuilt.warnings,
      });
    }

    let pool: ImageAsset[];
    if (options.clientKeys) {
      const want = new Set(options.clientKeys);
      pool = rebuilt.assets.filter((a) => want.has(a.imageId));
    } else if (options.onlyPending) {
      pool = rebuilt.assets.filter((a) => a.status === 'pending');
    } else {
      pool = rebuilt.assets.filter((a) => a.status !== 'ready');
    }

    const downloadable: { item: ImageDownloadItem; asset: ImageAsset }[] = [];
    for (const a of pool) {
      const item = toImageDownloadItem(a);
      if (item) downloadable.push({ item, asset: a });
    }

    if (downloadable.length === 0) {
      dispatch({ type: 'imageDownloadFinished', message: null });
      return;
    }

    const bSeq = nextSeq('batch');
    const flag = { cancelled: false };
    const bac = new AbortController();
    const myLoop: ActiveImageLoop = { flag, ac: bac };
    activeImageLoop = myLoop;

    try {
      const total = downloadable.length;
      dispatch({ type: 'imageDownloadStarted', total, done: 0, batchSeq: bSeq });

      let accumulatedReadyBytes = rebuilt.assets.reduce(
        (sum, a) => sum + (a.status === 'ready' ? a.byteSize : 0),
        0,
      );
      let processedCount = 0;
      const chunkSize = IMAGE_LIMITS.batchSize;

      for (let offset = 0; offset < downloadable.length; offset += chunkSize) {
        if (flag.cancelled || bac.signal.aborted || bSeq !== localSeq.batch) break;

        if (accumulatedReadyBytes >= IMAGE_LIMITS.maxTaskBytes) {
          dispatch({
            type: 'imageDownloadFinished',
            limitReached: true,
            message: '图片累计下载量已达 100MB 任务上限，后续子批已停止派发，剩余图片保留在线链接',
          });
          return;
        }

        const chunk = downloadable.slice(offset, offset + chunkSize);
        dispatch({
          type: 'imagesMarkedDownloading',
          imageIds: chunk.map((c) => c.asset.imageId),
        });

        let resp: Awaited<ReturnType<ApiAdapter['downloadImages']>>;
        try {
          resp = await api.downloadImages(
            {
              items: chunk.map((c) => c.item),
              baseUrl,
              allowPrivate,
            },
            bac.signal,
          );
        } catch (err) {
          if (flag.cancelled || bac.signal.aborted || bSeq !== localSeq.batch || isClientAbortError(err)) {
            break;
          }
          dispatch({
            type: 'imageBatchError',
            message: `图片子批下载中断：${toApiErrorShape(err).message}（已完成子批保留）`,
          });
          return;
        }

        if (flag.cancelled || bac.signal.aborted || bSeq !== localSeq.batch) break;

        for (const it of resp.items) {
          if (it.status === 'ready') accumulatedReadyBytes += it.byteSize;
        }
        processedCount += chunk.length;
        const isLast = offset + chunkSize >= downloadable.length;
        dispatch({
          type: 'imageBatchCompleted',
          documentId: docId,
          batchSeq: bSeq,
          response: resp,
          done: processedCount,
          total,
          finished: isLast,
        });

        if (flag.cancelled || bac.signal.aborted || bSeq !== localSeq.batch) break;

        if (accumulatedReadyBytes >= IMAGE_LIMITS.maxTaskBytes && !isLast) {
          dispatch({
            type: 'imageDownloadFinished',
            limitReached: true,
            message: '图片累计下载量已达 100MB 任务上限，后续子批已停止派发，剩余图片保留在线链接',
          });
          return;
        }
      }

      // 正常完成收尾（若被取消，cancelImageBatch 已写入固定取消提示，不覆盖）
      if (!flag.cancelled && !bac.signal.aborted && bSeq === localSeq.batch) {
        const s = getState();
        const failedCount = s.imageAssets.filter((a) => a.status === 'failed').length;
        const msg =
          s.imageDownload.limitReached || s.imageDownload.message
            ? s.imageDownload.message
            : failedCount > 0
              ? `${failedCount} 张图片下载未成功，已保留在线链接（可重试失败项或确认后移除失败引用）`
              : null;
        dispatch({ type: 'imageDownloadFinished', message: msg });
      }
    } finally {
      if (activeImageLoop === myLoop) activeImageLoop = null;
    }
  }

  function isPointDialogOpen(): boolean {
    return getState().confirmDialog?.type === 'point-commit';
  }

  async function afterPointActionIfApplied(): Promise<void> {
    if (!isPointDialogOpen()) {
      await runRecomputeNow();
    }
  }

  function syncInlineResourceOnlineTip(explicit: { imageMode: 'online' | 'local'; imageAssets: ImageAsset[]; hasSource: boolean }): void {
    dispatch({ type: 'noticeDismissed', key: INLINE_RESOURCE_ONLINE_TIP_KEY });
    if (!explicit.hasSource || explicit.imageMode !== 'online') return;
    const hasUnresolvedInline = explicit.imageAssets.some((a) => a.sourceRef.type === 'resource' && !a.originalUrl);
    if (!hasUnresolvedInline) return;
    dispatch({
      type: 'noticeUpserted',
      incrementCount: false,
      notice: {
        key: INLINE_RESOURCE_ONLINE_TIP_KEY,
        source: 'quality',
        code: '',
        severity: 'warning',
        title: '部分内嵌图片无原始在线链接',
        message: '部分内嵌图片无原始在线链接，当前「在线链接」模式已保留原引用；建议切换到「本地下载」导出离线包（内嵌字节本地落盘，离线可读）',
        action: null,
        recoveryActions: [],
        requestId: null,
        dismissible: true,
        count: 1,
      },
    });
  }

  interface ResourceInvalidHit {
    code: string;
    status: number;
    message: string;
    details: Record<string, unknown>;
    requestId: string | null;
  }

  async function probeSingleResource(previewUrl: string): Promise<ResourceInvalidHit | null> {
    try {
      const url = resourceAbsoluteUrl(previewUrl);
      const res = await fetch(url, { method: 'GET', cache: 'no-store' });
      if (res.ok) {
        // 只确认 2xx 可读即取消响应流，不下载整张图片字节
        if (res.body) {
          try {
            void res.body.cancel().catch(() => {});
          } catch {
            // 忽略取消流异常
          }
        }
        return null;
      }
      if (res.status !== 404 && res.status !== 400) return null;
      const json = (await res.json().catch(() => null)) as { error?: { code?: unknown; message?: unknown; details?: unknown; requestId?: unknown } } | null;
      const errObj = json?.error;
      const code = errObj && typeof errObj.code === 'string' ? errObj.code : '';
      if (code !== 'RESOURCE_NOT_FOUND' && code !== 'RESOURCE_EXPIRED' && code !== 'INVALID_RESOURCE_ID') return null;
      const headerRid = res.headers.get('X-Request-Id');
      return {
        code,
        status: res.status,
        message: typeof errObj?.message === 'string' ? errObj.message : '',
        details: errObj && errObj.details && typeof errObj.details === 'object' ? (errObj.details as Record<string, unknown>) : {},
        requestId: (typeof errObj?.requestId === 'string' && errObj.requestId) || headerRid || null,
      };
    } catch {
      // 网络层异常交由健康探测报告，不误判为资源过期
      return null;
    }
  }

  function checkResourceAvailability(sourceHint?: { documentId: string; resources: EmbeddedResource[] }): Promise<void> {
    const targetDocId = sourceHint ? sourceHint.documentId : getState().source?.documentId;
    if (!targetDocId) return Promise.resolve();
    if (resourceCheckInflight && resourceInflightDocId === targetDocId) return resourceCheckInflight;
    const myCheckSeq = ++resourceCheckSeq;
    resourceInflightDocId = targetDocId;
    const p = (async () => {
      try {
        const s = getState();
        const hint = sourceHint;
        const docId = hint ? hint.documentId : s.source?.documentId;
        const resources = hint ? hint.resources : s.source?.resources || [];
        if (!docId) return;
        const candidates: string[] = [];
        for (const r of resources) {
          if (r.kind === 'image' && r.previewUrl && !candidates.includes(r.previewUrl)) candidates.push(r.previewUrl);
          if (candidates.length >= 3) break;
        }
        if (!hint) {
          for (const a of s.imageAssets) {
            if (a.status === 'ready' && a.previewUrl && !candidates.includes(a.previewUrl)) candidates.push(a.previewUrl);
            if (candidates.length >= 6) break;
          }
        }
        if (candidates.length === 0) return;

        const results = await Promise.all(candidates.map((u) => probeSingleResource(u)));
        if (myCheckSeq !== resourceCheckSeq) return;
        const hit = results.find((r) => r !== null);
        if (!hit) return;
        const latest = getState();
        if (!latest.source || latest.source.documentId !== docId) return;

        const message = formatApiErrorMessage(hit.code, hit.status, hit.details, hit.message, hit.requestId ?? undefined);
        dispatch({
          type: 'noticeUpserted',
          incrementCount: true,
          notice: {
            key: `http:${hit.code}`,
            source: 'http',
            code: hit.code,
            severity: 'error',
            title: hit.code === 'RESOURCE_EXPIRED' ? '临时资源已过期' : '临时资源引用已失效',
            message,
            action: null,
            recoveryActions: buildApiErrorRecoveryActions(hit.code, hit.status, hit.details),
            requestId: hit.requestId,
            dismissible: true,
            count: 1,
          },
        });
      } finally {
        if (resourceInflightDocId === targetDocId) {
          resourceCheckInflight = null;
          resourceInflightDocId = null;
        }
      }
    })();
    resourceCheckInflight = p;
    return p;
  }

  const onWindowFocus = () => {
    void checkResourceAvailability();
  };

  function attachFocusListener(): void {
    if (focusListenerAttached || typeof window === 'undefined') return;
    window.addEventListener('focus', onWindowFocus);
    focusListenerAttached = true;
  }

  function detachFocusListener(): void {
    if (!focusListenerAttached || typeof window === 'undefined') return;
    window.removeEventListener('focus', onWindowFocus);
    focusListenerAttached = false;
  }

  const onVisibilityChange = () => {
    if (!healthPollingActive) return;
    if (!isDocumentHidden()) {
      restartHealthInterval();
      void checkHealthInternal();
      void checkResourceAvailability();
    }
  };

  function restartHealthInterval(): void {
    if (healthTimer !== null) clearInterval(healthTimer);
    healthTimer = null;
    if (!healthPollingActive) return;
    healthTimer = setInterval(() => {
      if (isDocumentHidden()) return;
      void checkHealthInternal();
    }, healthIntervalMs);
  }

  function attachVisibilityListener(): void {
    if (visibilityListenerAttached || typeof document === 'undefined') return;
    document.addEventListener('visibilitychange', onVisibilityChange);
    visibilityListenerAttached = true;
  }

  function detachVisibilityListener(): void {
    if (!visibilityListenerAttached || typeof document === 'undefined') return;
    document.removeEventListener('visibilitychange', onVisibilityChange);
    visibilityListenerAttached = false;
  }

  function cancelPendingHealthDispose(): void {
    if (healthDisposeTimer !== null) {
      clearTimeout(healthDisposeTimer);
      healthDisposeTimer = null;
    }
  }

  async function checkHealthInternal(): Promise<boolean> {
    cancelPendingHealthDispose();
    if (healthInflight) return healthInflight;

    const hac = new AbortController();
    healthAbort = hac;
    const timer = setTimeout(() => {
      if (!hac.signal.aborted) hac.abort();
    }, API_CLIENT_TIMEOUTS.health);

    const p = (async () => {
      try {
        await api.checkHealth(hac.signal);
        if (hac.signal.aborted) return lastKnownOnline;
        const prevOnline = lastKnownOnline;
        lastKnownOnline = true;
        const showReconnectNotice = !prevOnline && everOffline;
        dispatch({
          type: 'backendOnlineChanged',
          online: true,
          checkedAt: now(),
          notice: showReconnectNotice ? '后端已重新连接' : null,
        });
        return true;
      } catch {
        if (hac.signal.aborted) return lastKnownOnline;
        lastKnownOnline = false;
        everOffline = true;
        dispatch({
          type: 'backendOnlineChanged',
          online: false,
          checkedAt: now(),
          notice: null,
        });
        return false;
      } finally {
        clearTimeout(timer);
      }
    })();

    healthInflight = p;
    try {
      return await p;
    } finally {
      if (healthInflight === p) healthInflight = null;
      if (healthAbort === hac) healthAbort = null;
    }
  }

  const controller: SessionController = {
    bindGetState(fn: () => SessionState) {
      boundGetState = fn;
    },

    submitUrl(url, arg2, arg3) {
      const parsed = parseSubmitArgs(arg2, arg3);
      return submitUrlImpl(url, parsed.forcedCharset, parsed.allowPrivate);
    },

    submitFile(file, forcedCharset) {
      return submitFileImpl(file, forcedCharset ?? null);
    },

    async submitPaste(html, baseUrl, options) {
      const raw = html || '';
      if (!raw.trim()) {
        dispatch({
          type: 'noticeUpserted',
          incrementCount: false,
          notice: {
            key: 'local:paste-empty',
            source: 'quality',
            code: '',
            severity: 'warning',
            title: '粘贴内容为空',
            message: '请先粘贴网页 HTML 源码后再点击转换',
            action: null,
            recoveryActions: [],
            requestId: null,
            dismissible: true,
            count: 1,
          },
        });
        return false;
      }

      const rawBase = (baseUrl || '').trim();
      const validBase = rawBase && isValidHttpUrl(rawBase) ? rawBase : '';

      if (!options?.confirmedPlainText && !hasHtmlTagElement(raw)) {
        dispatch({ type: 'requestPlainTextPasteConfirm', html: raw, baseUrl: validBase });
        return false;
      }

      const doc: SourceDocument = {
        sourceType: 'paste',
        documentId: makeId(),
        inputUrl: null,
        fileName: null,
        baseUrl: validBase,
        title: null,
        html: options?.confirmedPlainText ? plainTextToParagraphHtml(raw) : raw,
        charset: 'utf-8',
        warnings: [],
        resources: [],
        resourceSetId: null,
      };
      return convertLocalSource(doc, Boolean(options?.confirmedPlainText));
    },

    async confirmPlainTextPaste() {
      const dialog = getState().confirmDialog;
      if (dialog?.type !== 'plain-text-paste' || !dialog.pendingPaste) return false;
      const { html, baseUrl } = dialog.pendingPaste;
      dispatch({ type: 'confirmDialogClosed' });
      return controller.submitPaste(html, baseUrl, { confirmedPlainText: true });
    },

    cancelPlainTextPaste() {
      if (getState().confirmDialog?.type === 'plain-text-paste') {
        dispatch({ type: 'confirmDialogClosed' });
      }
    },

    async loadSample(sample) {
      const doc: SourceDocument = {
        sourceType: 'sample',
        documentId: makeId(),
        inputUrl: null,
        fileName: null,
        baseUrl: sample.baseUrl,
        title: sample.title,
        html: sample.html.replace(/\r\n/g, '\n'),
        charset: 'utf-8',
        warnings: [],
        resources: [],
        resourceSetId: null,
      };
      return convertLocalSource(doc, false);
    },

    cancelCurrentLoad() {
      const ac = loadAbort;
      loadAbort = null;
      inflightLoadPromise = null;
      if (ac) ac.abort();

      // 推进本地序号使迟到响应失效，同时保持 state.load.requestSeq 原值供 reducer 守卫通过
      const stateReqSeq = getState().load.requestSeq;
      localSeq.request = Math.max(localSeq.request, stateReqSeq) + 1;
      localSeq.compute += 1;
      localSeq.batch += 1;
      if (recomputeAbort) {
        recomputeAbort.abort();
        recomputeAbort = null;
      }
      clearDebounceTimer();
      dispatch({ type: 'loadCancelled', requestSeq: stateReqSeq });
    },

    updateSettings(partial) {
      if (!partial || Object.keys(partial).length === 0) return;

      if (isMetadataOnlyPatch(partial)) {
        const style = partial.metadataStyle!;
        dispatch({ type: 'metadataStyleChanged', metadataStyle: style });
        persistPrefsNow();
        return;
      }

      const dirty = Boolean(getState().result?.isDirty);
      dispatch({ type: 'settingsChanged', patch: partial });
      if (dirty) {
        // reducer 已将 pendingPatch 放入 confirmDialog，settings 尚未变化，不调度重算也不写 prefs
        return;
      }
      persistPrefsNow();
      scheduleDebouncedRecompute();
    },

    selectContentMode(mode) {
      const dirty = Boolean(getState().result?.isDirty);
      dispatch({ type: 'selectContentMode', contentMode: mode });
      if (dirty) return;
      persistPrefsNow();
      scheduleDebouncedRecompute();
    },

    async confirmDirtyReconvert() {
      const dialog = getState().confirmDialog;
      if (!dialog) return;

      if (dialog.type === 'plain-text-paste') {
        await controller.confirmPlainTextPaste();
        return;
      }
      if (dialog.type === 'remove-failed-images') {
        dispatch({ type: 'confirmDialogConfirmed' });
        return;
      }
      if (dialog.type === 'point-commit') {
        dispatch({ type: 'confirmPendingPoint' });
        persistPrefsNow();
        await runRecomputeNow();
        return;
      }
      // reconvert 参数确认
      dispatch({ type: 'confirmReconvert' });
      persistPrefsNow();
      await runRecomputeNow();
    },

    cancelDirtyConfirm() {
      dispatch({ type: 'confirmDialogClosed' });
    },

    async requestPointCommit(draft) {
      dispatch({ type: 'requestPointCommit', draft });
      await afterPointActionIfApplied();
    },

    async undoPointExclude() {
      dispatch({ type: 'undoPointExclude' });
      await afterPointActionIfApplied();
    },

    async removePointExcludeAt(target) {
      if (typeof target === 'number') dispatch({ type: 'removePointExcludeAt', index: target });
      else dispatch({ type: 'removePointExcludeAt', index: target.index, selector: target.selector });
      await afterPointActionIfApplied();
    },

    async resetPointAll() {
      dispatch({ type: 'resetPointAll' });
      await afterPointActionIfApplied();
    },

    async unlockSelection() {
      dispatch({ type: 'unlock' });
      await afterPointActionIfApplied();
    },

    setAllowPrivate(value) {
      dispatch({ type: 'allowPrivateChanged', value: Boolean(value) });
    },

    switchInputTab(tab) {
      dispatch({ type: 'switchInputTab', tab });
    },

    setLeftView(view) {
      dispatch({ type: 'uiChanged', patch: { leftView: view } });
      persistPrefsNow();
    },

    setRightView(view) {
      dispatch({ type: 'uiChanged', patch: { rightView: view } });
      persistPrefsNow();
    },

    setOnlyInScope(value) {
      dispatch({ type: 'uiChanged', patch: { onlyInScope: Boolean(value) } });
      persistPrefsNow();
    },

    setMarkRemoved(value) {
      dispatch({ type: 'uiChanged', patch: { markRemoved: Boolean(value) } });
    },

    setDrawerOpen(open) {
      dispatch({ type: 'uiChanged', patch: { drawerOpen: Boolean(open) } });
    },

    setSplitRatio(ratio) {
      const clamped = Math.min(0.8, Math.max(0.2, Number(ratio) || 0.5));
      dispatch({ type: 'uiChanged', patch: { splitRatio: clamped } });
      persistPrefsNow();
    },

    setSyncScroll(value) {
      dispatch({ type: 'uiChanged', patch: { syncScroll: Boolean(value) } });
    },

    setPointSubMode(subMode) {
      dispatch({ type: 'pointSubModeChanged', subMode });
    },

    setSaveGuideExpanded(value) {
      dispatch({ type: 'uiChanged', patch: { saveGuideExpanded: Boolean(value) } });
    },

    togglePointSelect(active) {
      dispatch({ type: 'pointSelectToggled', active: Boolean(active) });
    },

    editMarkdown(next) {
      dispatch({ type: 'markdownEdited', markdown: next });
    },

    resetMarkdown() {
      dispatch({ type: 'resetMarkdown' });
    },

    restoreManualBackup() {
      dispatch({ type: 'restoreManualBackup' });
    },

    dismissNotice(key) {
      dispatch({ type: 'noticeDismissed', key });
    },

    async setImageMode(mode, options) {
      if (mode === 'online') {
        if (activeImageLoop) {
          activeImageLoop.flag.cancelled = true;
          activeImageLoop.ac.abort();
          activeImageLoop = null;
          nextSeq('batch');
          dispatch({ type: 'imageBatchCancelled', silent: true });
        }
        dispatch({ type: 'imageModeChanged', imageMode: 'online' });
        const cur = getState();
        syncInlineResourceOnlineTip({ imageMode: 'online', imageAssets: cur.imageAssets, hasSource: Boolean(cur.source) });
        return;
      }

      // 切 local：若后端离线按状态矩阵拒绝并保持 online
      if (!getState().load.backendOnline) {
        dispatch({
          type: 'noticeUpserted',
          incrementCount: false,
          notice: {
            key: 'local:local-mode-offline',
            source: 'quality',
            code: '',
            severity: 'warning',
            title: '后端离线，本地下载暂不可用',
            message: '后端服务未连接，图片本地下载需要后端接口支持，已保持「在线链接」模式；可先使用在线链接或启动后端后重试',
            action: null,
            recoveryActions: [],
            requestId: null,
            dismissible: true,
            count: 1,
          },
        });
        return;
      }

      dispatch({ type: 'imageModeChanged', imageMode: 'local' });
      dispatch({ type: 'noticeDismissed', key: INLINE_RESOURCE_ONLINE_TIP_KEY });
      await runImageBatchLoop({ allowPrivate: options?.allowPrivate ?? getState().allowPrivate });
    },

    async startImageLocalMode(options) {
      await controller.setImageMode('local', options);
    },

    cancelImageBatch() {
      if (!activeImageLoop) return;
      activeImageLoop.flag.cancelled = true;
      const ac = activeImageLoop.ac;
      activeImageLoop = null;
      ac.abort();

      const readyCount = getState().imageAssets.filter((a) => a.status === 'ready').length;
      dispatch({ type: 'imageBatchCancelled', readyCount });
    },

    async retryFailedImages() {
      const failedIds = getState()
        .imageAssets.filter((a) => a.status === 'failed')
        .map((a) => a.imageId);
      if (failedIds.length === 0) return;
      if (getState().imageMode !== 'local') {
        dispatch({ type: 'imageModeChanged', imageMode: 'local' });
      }
      await runImageBatchLoop({ clientKeys: failedIds, allowPrivate: getState().allowPrivate });
    },

    async retryIncompleteImages() {
      const ids = getState()
        .imageAssets.filter((a) => a.status !== 'ready')
        .map((a) => a.imageId);
      if (ids.length === 0) {
        dispatch({ type: 'imageDownloadFinished', message: null });
        return;
      }
      if (getState().imageMode !== 'local') {
        dispatch({ type: 'imageModeChanged', imageMode: 'local' });
      }
      await runImageBatchLoop({ clientKeys: ids, allowPrivate: getState().allowPrivate });
    },

    requestRemoveFailedImages() {
      dispatch({ type: 'requestRemoveFailedImages' });
    },

    removeFailedImages() {
      dispatch({ type: 'removeFailedImages' });
    },

    confirmRemoveFailedImages() {
      if (getState().confirmDialog?.type === 'remove-failed-images') {
        dispatch({ type: 'confirmDialogConfirmed' });
      } else {
        dispatch({ type: 'removeFailedImages' });
      }
    },

    startHealthPolling() {
      if (healthPollingActive) return;
      healthPollingActive = true;
      attachVisibilityListener();
      attachFocusListener();
      void checkHealthInternal();
      restartHealthInterval();
    },

    stopHealthPolling() {
      cancelPendingHealthDispose();
      healthPollingActive = false;
      if (healthTimer !== null) {
        clearInterval(healthTimer);
        healthTimer = null;
      }
      detachVisibilityListener();
      detachFocusListener();
      if (healthAbort) {
        healthAbort.abort();
        healthAbort = null;
      }
      healthInflight = null;
    },

    async recheckHealth() {
      return checkHealthInternal();
    },

    async retryLastRequest() {
      if (!lastRequest) return false;
      if (lastRequest.kind === 'url') {
        return submitUrlImpl(lastRequest.url, lastRequest.forcedCharset, getState().allowPrivate);
      }
      return submitFileImpl(lastRequest.file, lastRequest.forcedCharset);
    },

    async dispatchQualityAction(action) {
      if (!action) return;
      if (action === 'switch-to-file') {
        dispatch({ type: 'switchInputTab', tab: 'file' });
        dispatch({ type: 'uiChanged', patch: { saveGuideExpanded: true } });
        deps.onUiHint?.('focus-file');
        return;
      }
      if (action === 'view-original') {
        dispatch({ type: 'uiChanged', patch: { leftView: 'preview', onlyInScope: false, markRemoved: true } });
        persistPrefsNow();
        return;
      }
      if (action === 'unlock') {
        await controller.unlockSelection();
        return;
      }
      if (action === 'clear-invalid-selectors') {
        dispatch({ type: 'uiChanged', patch: { drawerOpen: true } });
        deps.onUiHint?.('focus-custom-css');
      }
    },

    dispatchRecoveryAction(key) {
      switch (key) {
        case 'switch-to-file':
          dispatch({ type: 'switchInputTab', tab: 'file' });
          dispatch({ type: 'uiChanged', patch: { saveGuideExpanded: true } });
          deps.onUiHint?.('focus-file');
          break;
        case 'reselect-file':
          dispatch({ type: 'switchInputTab', tab: 'file' });
          deps.onUiHint?.('focus-file');
          break;
        case 'expand-save-guide':
          dispatch({ type: 'switchInputTab', tab: 'file' });
          dispatch({ type: 'uiChanged', patch: { saveGuideExpanded: true } });
          deps.onUiHint?.('focus-file');
          break;
        case 'reimport-source-file':
          dispatch({ type: 'switchInputTab', tab: 'file' });
          dispatch({ type: 'uiChanged', patch: { saveGuideExpanded: true } });
          deps.onUiHint?.('focus-file');
          break;
        case 'retry-request':
          void controller.retryLastRequest();
          break;
        case 'focus-url':
          dispatch({ type: 'switchInputTab', tab: 'url' });
          deps.onUiHint?.('focus-url');
          break;
        case 'recheck-health':
          void controller.recheckHealth();
          break;
        case 'focus-invalid-field':
          deps.onUiHint?.('focus-invalid-field');
          break;
        case 'focus-charset':
          deps.onUiHint?.('focus-charset');
          break;
        case 'focus-private-option':
          deps.onUiHint?.('focus-private-option');
          break;
        case 'open-image-help':
          dispatch({ type: 'uiChanged', patch: { activeModal: 'image-help' } });
          deps.onUiHint?.('open-image-help');
          break;
        default:
          break;
      }
    },

    dispose() {
      clearDebounceTimer();
      healthPollingActive = false;
      if (healthTimer !== null) {
        clearInterval(healthTimer);
        healthTimer = null;
      }
      detachVisibilityListener();
      detachFocusListener();

      if (loadAbort) {
        loadAbort.abort();
        loadAbort = null;
      }
      if (recomputeAbort) {
        recomputeAbort.abort();
        recomputeAbort = null;
      }
      if (activeImageLoop) {
        activeImageLoop.flag.cancelled = true;
        activeImageLoop.ac.abort();
        activeImageLoop = null;
      }
      // 健康请求延迟一轮宏任务取消：React StrictMode 模拟卸载→重挂载在同一同步块执行，
      // 紧随的重挂载会通过 checkHealthInternal/startHealthPolling 撤销该定时器并复用在途请求，
      // 避免无谓取消产生 net::ERR_ABORTED 与首屏徽标等待下个周期；真实卸载则在该宏任务中正常取消。
      cancelPendingHealthDispose();
      healthDisposeTimer = setTimeout(() => {
        healthDisposeTimer = null;
        if (healthPollingActive) return;
        if (healthAbort) {
          healthAbort.abort();
          healthAbort = null;
        }
        healthInflight = null;
      }, 0);
      inflightLoadPromise = null;
      // 推进序号使在途异步回执全部失效；不锁死实例方法，StrictMode 重挂载后可继续正常使用
      localSeq.request += 1;
      localSeq.compute += 1;
      localSeq.batch += 1;
    },
  };

  return controller;
}
