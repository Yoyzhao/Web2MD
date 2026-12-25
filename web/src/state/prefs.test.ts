import { describe, expect, it, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import {
  DEFAULT_PREFS,
  loadPrefs,
  markPrefsResetNoticeShown,
  savePrefs,
} from './prefs';
import type { StorageLike } from './prefs';
import { createDefaultSettings, createDefaultUiPrefs, PREF_STORAGE_KEY } from '../core/constants';
import type { ConversionSettings, PersistedPrefs } from '../types/models';
import type { UiViewState } from './sessionReducer';

class MemoryStorage implements StorageLike {
  readonly map = new Map<string, string>();
  readonly getItemSpy = vi.fn((k: string) => this.map.get(k) ?? null);
  readonly setItemSpy = vi.fn((k: string, v: string) => {
    this.map.set(k, v);
  });
  readonly removeItemSpy = vi.fn((k: string) => {
    this.map.delete(k);
  });

  getItem(k: string): string | null {
    return this.getItemSpy(k);
  }
  setItem(k: string, v: string): void {
    this.setItemSpy(k, v);
  }
  removeItem(k: string): void {
    this.removeItemSpy(k);
  }
}

function makeFullSettings(): ConversionSettings {
  return {
    ...createDefaultSettings(),
    bulletListMarker: '*',
    tables: false,
    metadataStyle: 'quote',
    includeSelector: '#secret-lock',
    includeTargetUid: '1001',
    pickedExcludeStack: ['.picked-noise'],
    customCssSelectors: ['.my-custom-ignore'],
  };
}

function makeFullUi(): UiViewState {
  return {
    splitRatio: 0.65,
    leftView: 'source',
    rightView: 'preview',
    onlyInScope: false,
    markRemoved: false,
    syncScroll: true,
    inputTab: 'paste',
    activeInputTab: 'paste',
    drawerOpen: true,
    activeModal: 'help',
    saveGuideExpanded: true,
  };
}

const EXPECTED_28_KEYS = [
  'preset', 'contentMode', 'metadataStyle', 'headingStyle', 'bulletListMarker',
  'codeBlockStyle', 'emDelimiter', 'strongDelimiter', 'linkStyle', 'linkReferenceStyle',
  'hr', 'tables', 'strikethrough', 'taskListItems', 'keepImages', 'removeEmptyLinks',
  'keepMathLatex', 'smartCodeBlock', 'tableSafety', 'stripZeroWidth', 'keepAllTabs',
  'keepMediaPlaceholders', 'denoiseHiddenFloat', 'denoiseFeatureDensity',
  'splitRatio', 'leftView', 'rightView', 'onlyInScope',
].sort();

const BLACKLIST_KEYS = [
  'allowPrivate', 'imageMode', 'includeSelector', 'includeTargetUid',
  'pickedExcludeStack', 'customCssSelectors', 'markRemoved', 'syncScroll',
  'drawerOpen', 'activeModal', 'inputTab', 'activeInputTab', 'pointSelectActive',
  'markdown', 'rawBodyMarkdown', 'manualBackup', 'html', 'source', 'result',
  'sourceMeta', 'removedRegions', 'warnings', 'dataUriStore',
];

describe('prefs.ts 严格白黑名单与读写防护（T-018）', () => {
  it('默认 28 键与 createDefaultSettings/createDefaultUiPrefs 完全对齐', () => {
    const s = createDefaultSettings();
    const u = createDefaultUiPrefs();
    expect(Object.keys(DEFAULT_PREFS).sort()).toEqual(EXPECTED_28_KEYS);
    for (const key of EXPECTED_28_KEYS) {
      if (key in u) {
        expect(DEFAULT_PREFS[key as keyof PersistedPrefs]).toBe(u[key as keyof typeof u]);
      } else {
        expect(DEFAULT_PREFS[key as keyof PersistedPrefs]).toBe(s[key as keyof ConversionSettings]);
      }
    }
  });

  it('savePrefs 写入 JSON 键集合严格等于 28 个白名单键且不含任何黑名单键（三种调用签名均合规）', () => {
    const settings = makeFullSettings();
    const ui = makeFullUi();

    const s1 = new MemoryStorage();
    savePrefs(s1, settings, ui);
    const raw1 = s1.map.get(PREF_STORAGE_KEY)!;
    const parsed1 = JSON.parse(raw1);
    expect(Object.keys(parsed1).sort()).toEqual(EXPECTED_28_KEYS);
    for (const bk of BLACKLIST_KEYS) {
      expect(bk in parsed1).toBe(false);
    }
    expect(raw1).not.toContain('secret-lock');
    expect(raw1).not.toContain('my-custom-ignore');
    expect(raw1).not.toContain('picked-noise');
    expect(parsed1.bulletListMarker).toBe('*');
    expect(parsed1.splitRatio).toBe(0.65);
    expect(parsed1.leftView).toBe('source');
    expect(parsed1.rightView).toBe('preview');
    expect(parsed1.onlyInScope).toBe(false);

    const s2 = new MemoryStorage();
    savePrefs({ settings, ui }, s2);
    expect(Object.keys(JSON.parse(s2.map.get(PREF_STORAGE_KEY)!)).sort()).toEqual(EXPECTED_28_KEYS);

    const s3 = new MemoryStorage();
    savePrefs({ settings, ui }, s3);
    expect(s3.map.get(PREF_STORAGE_KEY)).toBe(raw1);
  });

  it('savePrefs 源码静态检查：绝不 spread settings/ui，显式逐键构造且用 safeParse 自检', () => {
    const src = readFileSync(join(process.cwd(), 'src', 'state', 'prefs.ts'), 'utf8');
    expect(src).not.toContain('.' + '..' + '.' + 'settings');
    expect(src).not.toContain('.' + '..' + '.' + 'ui');
    expect(src).not.toContain('.' + '..' + '.' + 'input.settings');
    expect(src).toContain('PrefsSchema.safeParse(candidate)');
  });

  it('savePrefs → loadPrefs 合法往返：wasReset=false 且 28 键一致', () => {
    const storage = new MemoryStorage();
    const settings = makeFullSettings();
    const ui = makeFullUi();
    savePrefs(storage, settings, ui);
    storage.removeItemSpy.mockClear();

    const res = loadPrefs(storage);
    expect(res.wasReset).toBe(false);
    expect(res.resetNotice).toBe(false);
    expect(res.storageAvailable).toBe(true);
    expect(res.prefs.bulletListMarker).toBe('*');
    expect(res.prefs.tables).toBe(false);
    expect(res.prefs.splitRatio).toBe(0.65);
    expect(res.prefs.onlyInScope).toBe(false);
    expect('includeSelector' in res.prefs).toBe(false);
    expect('customCssSelectors' in res.prefs).toBe(false);
    expect(storage.removeItemSpy).not.toHaveBeenCalled();
  });

  it('损坏 JSON 删键返回默认并置 wasReset=true，不逐键拼合', () => {
    const storage = new MemoryStorage();
    storage.map.set(PREF_STORAGE_KEY, '{"bulletListMarker":"*", bad json');
    const res = loadPrefs(storage);
    expect(res.wasReset).toBe(true);
    expect(res.prefs).toEqual(DEFAULT_PREFS);
    expect(res.prefs.bulletListMarker).toBe('-');
    expect(storage.removeItemSpy).toHaveBeenCalledTimes(1);
    expect(storage.removeItemSpy).toHaveBeenCalledWith(PREF_STORAGE_KEY);
    expect(storage.map.has(PREF_STORAGE_KEY)).toBe(false);
  });

  it.each([
    ['混入 allowPrivate', { allowPrivate: true }],
    ['混入 imageMode', { imageMode: 'local' }],
    ['混入 customCssSelectors', { customCssSelectors: ['.ad'] }],
    ['混入 includeSelector', { includeSelector: '#main' }],
    ['混入 pickedExcludeStack', { pickedExcludeStack: ['.x'] }],
    ['混入 includeTargetUid', { includeTargetUid: '1002' }],
    ['混入任意未知键', { extraUnknownKey: 1 }],
    ['非法 bulletListMarker 枚举', { bulletListMarker: '~' }],
    ['splitRatio 越界', { splitRatio: 1.5 }],
    ['非对象数组值', [1, 2, 3]],
  ])('loadPrefs 整体拒绝：%s → removeItem 删键 + 返回全默认 + wasReset=true', (_label, extra) => {
    const storage = new MemoryStorage();
    const candidate = {
      ...DEFAULT_PREFS,
      bulletListMarker: '*',
      ...(Array.isArray(extra) ? {} : (extra as Record<string, unknown>)),
    };
    storage.map.set(PREF_STORAGE_KEY, JSON.stringify(Array.isArray(extra) ? extra : candidate));

    const res = loadPrefs(storage);
    expect(res.wasReset).toBe(true);
    expect(res.prefs).toEqual(DEFAULT_PREFS);
    // 合法的其他键也不做逐键拼合
    expect(res.prefs.bulletListMarker).toBe('-');
    expect(storage.removeItemSpy).toHaveBeenCalledWith(PREF_STORAGE_KEY);
  });

  it('首次访问 raw===null 时 wasReset=false 且不删键；一次性轻提示标志受会话级标记约束', () => {
    const s = new MemoryStorage();
    const first = loadPrefs(s);
    expect(first.wasReset).toBe(false);
    expect(first.prefs).toEqual(DEFAULT_PREFS);
    expect(s.removeItemSpy).not.toHaveBeenCalled();

    s.map.set(PREF_STORAGE_KEY, '{broken');
    const corrupted = loadPrefs(s);
    expect(corrupted.wasReset).toBe(true);
    markPrefsResetNoticeShown();
    s.map.set(PREF_STORAGE_KEY, '{broken-again');
    const second = loadPrefs(s);
    expect(second.wasReset).toBe(true);
    expect(second.resetNotice).toBe(false);
  });

  it('getItem 抛 SecurityError 时回退默认且 storageAvailable=false，不白屏不乱删键', () => {
    const s = new MemoryStorage();
    s.getItemSpy.mockImplementation(() => {
      throw new DOMException('denied', 'SecurityError');
    });
    const res = loadPrefs(s);
    expect(res.storageAvailable).toBe(false);
    expect(res.wasReset).toBe(false);
    expect(res.prefs).toEqual(DEFAULT_PREFS);
    expect(s.removeItemSpy).not.toHaveBeenCalled();
    expect(loadPrefs(null).prefs).toEqual(DEFAULT_PREFS);
  });

  it('setItem 抛 QuotaExceededError/SecurityError 或 removeItem 抛错时静默降级不抛错', () => {
    const quotaStorage = new MemoryStorage();
    quotaStorage.setItemSpy.mockImplementation(() => {
      throw new DOMException('quota full', 'QuotaExceededError');
    });
    expect(() => savePrefs(quotaStorage, createDefaultSettings(), makeFullUi())).not.toThrow();

    const secStorage = new MemoryStorage();
    secStorage.setItemSpy.mockImplementation(() => {
      throw new DOMException('security', 'SecurityError');
    });
    expect(() => savePrefs(secStorage, createDefaultSettings(), makeFullUi())).not.toThrow();

    const removeFail = new MemoryStorage();
    removeFail.map.set(PREF_STORAGE_KEY, '{bad');
    removeFail.removeItemSpy.mockImplementation(() => {
      throw new DOMException('denied', 'SecurityError');
    });
    expect(() => loadPrefs(removeFail)).not.toThrow();
    expect(loadPrefs(removeFail).prefs).toEqual(DEFAULT_PREFS);
  });
});
