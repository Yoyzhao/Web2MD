import { PrefsSchema } from '../types/models';
import type { ConversionSettings, PersistedPrefs, UiPrefs } from '../types/models';
import { PREF_STORAGE_KEY } from '../core/constants';

export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

export interface LoadPrefsResult {
  prefs: PersistedPrefs;
  wasReset: boolean;
  resetNotice: boolean;
  storageAvailable: boolean;
}

export const PERSISTED_SETTING_KEYS = [
  'preset',
  'contentMode',
  'metadataStyle',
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
  'keepImages',
  'removeEmptyLinks',
  'keepMathLatex',
  'smartCodeBlock',
  'tableSafety',
  'stripZeroWidth',
  'keepAllTabs',
  'keepMediaPlaceholders',
  'denoiseHiddenFloat',
  'denoiseFeatureDensity',
] as const satisfies readonly (keyof ConversionSettings)[];

export const PERSISTED_UI_KEYS = ['splitRatio', 'leftView', 'rightView', 'onlyInScope'] as const;

export const DEFAULT_PREFS: Readonly<PersistedPrefs> = Object.freeze({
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
});

let resetToastShownThisSession = false;

export function markPrefsResetNoticeShown(): void {
  resetToastShownThisSession = true;
}

function copyPersistedPrefs(p: PersistedPrefs): PersistedPrefs {
  return {
    preset: p.preset,
    contentMode: p.contentMode,
    metadataStyle: p.metadataStyle,
    headingStyle: p.headingStyle,
    bulletListMarker: p.bulletListMarker,
    codeBlockStyle: p.codeBlockStyle,
    emDelimiter: p.emDelimiter,
    strongDelimiter: p.strongDelimiter,
    linkStyle: p.linkStyle,
    linkReferenceStyle: p.linkReferenceStyle,
    hr: p.hr,
    tables: p.tables,
    strikethrough: p.strikethrough,
    taskListItems: p.taskListItems,
    keepImages: p.keepImages,
    removeEmptyLinks: p.removeEmptyLinks,
    keepMathLatex: p.keepMathLatex,
    smartCodeBlock: p.smartCodeBlock,
    tableSafety: p.tableSafety,
    stripZeroWidth: p.stripZeroWidth,
    keepAllTabs: p.keepAllTabs,
    keepMediaPlaceholders: p.keepMediaPlaceholders,
    denoiseHiddenFloat: p.denoiseHiddenFloat,
    denoiseFeatureDensity: p.denoiseFeatureDensity,
    splitRatio: p.splitRatio,
    leftView: p.leftView,
    rightView: p.rightView,
    onlyInScope: p.onlyInScope,
  };
}

function cloneDefaultPrefs(): PersistedPrefs {
  return {
    preset: DEFAULT_PREFS.preset,
    contentMode: DEFAULT_PREFS.contentMode,
    metadataStyle: DEFAULT_PREFS.metadataStyle,
    headingStyle: DEFAULT_PREFS.headingStyle,
    bulletListMarker: DEFAULT_PREFS.bulletListMarker,
    codeBlockStyle: DEFAULT_PREFS.codeBlockStyle,
    emDelimiter: DEFAULT_PREFS.emDelimiter,
    strongDelimiter: DEFAULT_PREFS.strongDelimiter,
    linkStyle: DEFAULT_PREFS.linkStyle,
    linkReferenceStyle: DEFAULT_PREFS.linkReferenceStyle,
    hr: DEFAULT_PREFS.hr,
    tables: DEFAULT_PREFS.tables,
    strikethrough: DEFAULT_PREFS.strikethrough,
    taskListItems: DEFAULT_PREFS.taskListItems,
    keepImages: DEFAULT_PREFS.keepImages,
    removeEmptyLinks: DEFAULT_PREFS.removeEmptyLinks,
    keepMathLatex: DEFAULT_PREFS.keepMathLatex,
    smartCodeBlock: DEFAULT_PREFS.smartCodeBlock,
    tableSafety: DEFAULT_PREFS.tableSafety,
    stripZeroWidth: DEFAULT_PREFS.stripZeroWidth,
    keepAllTabs: DEFAULT_PREFS.keepAllTabs,
    keepMediaPlaceholders: DEFAULT_PREFS.keepMediaPlaceholders,
    denoiseHiddenFloat: DEFAULT_PREFS.denoiseHiddenFloat,
    denoiseFeatureDensity: DEFAULT_PREFS.denoiseFeatureDensity,
    splitRatio: DEFAULT_PREFS.splitRatio,
    leftView: DEFAULT_PREFS.leftView,
    rightView: DEFAULT_PREFS.rightView,
    onlyInScope: DEFAULT_PREFS.onlyInScope,
  };
}

/**
 * 显式逐键构造 28 个白名单键对象（24 个转换键 + 4 个 UI 键）。
 * 严禁对 settings / ui 整体展开，确保会话选择器、allowPrivate、imageMode、正文等永不落盘。
 */
export function pickPrefsCandidate(settings: ConversionSettings, ui: UiPrefs): PersistedPrefs {
  return {
    preset: settings.preset,
    contentMode: settings.contentMode,
    metadataStyle: settings.metadataStyle,
    headingStyle: settings.headingStyle,
    bulletListMarker: settings.bulletListMarker,
    codeBlockStyle: settings.codeBlockStyle,
    emDelimiter: settings.emDelimiter,
    strongDelimiter: settings.strongDelimiter,
    linkStyle: settings.linkStyle,
    linkReferenceStyle: settings.linkReferenceStyle,
    hr: settings.hr,
    tables: settings.tables,
    strikethrough: settings.strikethrough,
    taskListItems: settings.taskListItems,
    keepImages: settings.keepImages,
    removeEmptyLinks: settings.removeEmptyLinks,
    keepMathLatex: settings.keepMathLatex,
    smartCodeBlock: settings.smartCodeBlock,
    tableSafety: settings.tableSafety,
    stripZeroWidth: settings.stripZeroWidth,
    keepAllTabs: settings.keepAllTabs,
    keepMediaPlaceholders: settings.keepMediaPlaceholders,
    denoiseHiddenFloat: settings.denoiseHiddenFloat,
    denoiseFeatureDensity: settings.denoiseFeatureDensity,
    splitRatio: ui.splitRatio,
    leftView: ui.leftView,
    rightView: ui.rightView,
    onlyInScope: ui.onlyInScope,
  };
}

export function loadPrefs(storage?: StorageLike | null): LoadPrefsResult {
  if (!storage) {
    return {
      prefs: cloneDefaultPrefs(),
      wasReset: false,
      resetNotice: false,
      storageAvailable: false,
    };
  }

  let raw: string | null;
  try {
    raw = storage.getItem(PREF_STORAGE_KEY);
  } catch {
    return {
      prefs: cloneDefaultPrefs(),
      wasReset: false,
      resetNotice: false,
      storageAvailable: false,
    };
  }

  if (raw === null) {
    return {
      prefs: cloneDefaultPrefs(),
      wasReset: false,
      resetNotice: false,
      storageAvailable: true,
    };
  }

  let parsed: unknown;
  let jsonOk = true;
  try {
    parsed = JSON.parse(raw);
  } catch {
    jsonOk = false;
  }

  if (jsonOk) {
    const r = PrefsSchema.safeParse(parsed);
    if (r.success) {
      const clean = r.data;
      return {
        prefs: copyPersistedPrefs(clean),
        wasReset: false,
        resetNotice: false,
        storageAvailable: true,
      };
    }
  }

  try {
    storage.removeItem(PREF_STORAGE_KEY);
  } catch {
    // removeItem 不可用时仍回退内存默认值，不阻断页面
  }
  return {
    prefs: cloneDefaultPrefs(),
    wasReset: true,
    resetNotice: !resetToastShownThisSession,
    storageAvailable: true,
  };
}

function resolveDefaultStorage(): StorageLike | undefined {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      return window.localStorage;
    }
  } catch {
    // 隐私模式访问 localStorage 抛 SecurityError 时静默降级
  }
  return undefined;
}

export function savePrefs(storage: StorageLike | null | undefined, settings: ConversionSettings, ui: UiPrefs): void;
export function savePrefs(input: { settings: ConversionSettings; ui: UiPrefs }, storage?: StorageLike | null): void;
export function savePrefs(
  arg1: StorageLike | { settings: ConversionSettings; ui: UiPrefs } | null | undefined,
  arg2?: ConversionSettings | StorageLike | null,
  arg3?: UiPrefs,
): void {
  let storage: StorageLike | null | undefined;
  let settings: ConversionSettings | undefined;
  let ui: UiPrefs | undefined;

  if (arg1 && typeof (arg1 as StorageLike).getItem === 'function') {
    storage = arg1 as StorageLike;
    settings = arg2 as ConversionSettings | undefined;
    ui = arg3;
  } else if (arg1 && typeof arg1 === 'object' && 'settings' in arg1 && 'ui' in arg1) {
    settings = (arg1 as { settings: ConversionSettings }).settings;
    ui = (arg1 as { ui: UiPrefs }).ui;
    storage = (arg2 as StorageLike | null | undefined) ?? resolveDefaultStorage();
  } else {
    storage = arg1 as StorageLike | null | undefined;
  }

  if (!storage || !settings || !ui) return;

  const candidate = pickPrefsCandidate(settings, ui);
  const checked = PrefsSchema.safeParse(candidate);
  if (!checked.success) return;

  try {
    storage.setItem(PREF_STORAGE_KEY, JSON.stringify(candidate));
  } catch {
    // QuotaExceededError / SecurityError 静默降级，仅本次会话内存有效
  }
}
