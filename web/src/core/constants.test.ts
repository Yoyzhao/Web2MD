import { describe, expect, it } from 'vitest';
import {
  API_CLIENT_TIMEOUTS,
  CONTENT_MODES,
  HEALTH_POLL_INTERVAL_MS,
  IMAGE_LIMITS,
  MEDIA_HOST_ALLOWLIST,
  NOISE_CLASS_TOKENS,
  PIPELINE_LIMITS,
  PREF_STORAGE_KEY,
  createDefaultSettings,
  createDefaultUiPrefs,
} from './constants';
import { PrefsSchema } from '../types/models';
import {
  BUILTIN_SAMPLES,
  COMPLEX_PAGE_FIXTURE,
  createSampleSourceDocument,
} from './samples';

describe('T-008 集中常量与默认值', () => {
  it('客户端超时、健康轮询与存储键精确', () => {
    expect(API_CLIENT_TIMEOUTS.health).toBe(2000);
    expect(API_CLIENT_TIMEOUTS.fetch).toBe(18000);
    expect(API_CLIENT_TIMEOUTS.files).toBe(35000);
    expect(API_CLIENT_TIMEOUTS.images).toBe(150000);
    expect(API_CLIENT_TIMEOUTS.resource).toBe(15000);
    expect(HEALTH_POLL_INTERVAL_MS).toBe(5000);
    expect(PREF_STORAGE_KEY).toBe('web2md:prefs:v1');
    expect(PIPELINE_LIMITS.viewportWidth).toBe(1280);
    expect(PIPELINE_LIMITS.viewportHeight).toBe(800);
    expect(PIPELINE_LIMITS.settingsDebounceMs).toBe(300);
  });

  it('图片限额与词根/白名单常量准确', () => {
    expect(IMAGE_LIMITS.batchSize).toBe(10);
    expect(IMAGE_LIMITS.maxItems).toBe(200);
    expect(IMAGE_LIMITS.maxSingleBytes).toBe(10485760);
    expect(IMAGE_LIMITS.maxTaskBytes).toBe(104857600);
    expect(NOISE_CLASS_TOKENS).toContain('ad');
    expect(NOISE_CLASS_TOKENS).toContain('comments');
    expect(NOISE_CLASS_TOKENS).not.toContain('header');
    expect(MEDIA_HOST_ALLOWLIST).toContain('bilibili.com');
    expect(MEDIA_HOST_ALLOWLIST).toContain('youtube.com');
    expect(CONTENT_MODES).toEqual(['smart', 'denoised-full', 'raw-full']);
  });

  it('createDefaultSettings 28 字段精确默认值且每次返回新实例', () => {
    const s = createDefaultSettings();
    expect(Object.keys(s)).toHaveLength(28);
    expect(s.preset).toBe('default-gfm');
    expect(s.contentMode).toBe('smart');
    expect(s.bulletListMarker).toBe('-');
    expect(s.emDelimiter).toBe('_');
    expect(s.strongDelimiter).toBe('**');
    expect(s.linkStyle).toBe('inlined');
    expect(s.linkReferenceStyle).toBe('full');
    expect(s.hr).toBe('---');
    expect(s.keepAllTabs).toBe(false);
    expect(s.keepImages).toBe(true);
    expect(s.removeEmptyLinks).toBe(true);
    expect(s.keepMathLatex).toBe(true);
    expect(s.smartCodeBlock).toBe(true);
    expect(s.tableSafety).toBe(true);
    expect(s.stripZeroWidth).toBe(true);
    expect(s.keepMediaPlaceholders).toBe(true);
    expect(s.denoiseHiddenFloat).toBe(true);
    expect(s.denoiseFeatureDensity).toBe(true);
    expect(s.tables).toBe(true);
    expect(s.strikethrough).toBe(true);
    expect(s.taskListItems).toBe(true);
    expect(s.metadataStyle).toBe('frontmatter');
    expect(s.includeSelector).toBe('');
    expect(s.includeTargetUid).toBeNull();
    expect(s.pickedExcludeStack).toEqual([]);
    expect(s.customCssSelectors).toEqual([]);
    expect('imageMode' in s).toBe(false);
    expect('allowPrivate' in s).toBe(false);

    s.pickedExcludeStack.push('.ad');
    s.includeSelector = '#x';
    const s2 = createDefaultSettings();
    expect(s2.pickedExcludeStack).toEqual([]);
    expect(s2.includeSelector).toBe('');

    const ui = createDefaultUiPrefs();
    expect(ui).toEqual({ splitRatio: 0.5, leftView: 'preview', rightView: 'markdown', onlyInScope: true });
    const globalPart: Record<string, unknown> = { ...s2 };
    delete globalPart.includeSelector;
    delete globalPart.includeTargetUid;
    delete globalPart.pickedExcludeStack;
    delete globalPart.customCssSelectors;
    expect(PrefsSchema.safeParse({ ...globalPart, ...ui }).success).toBe(true);
  });
});

describe('T-008 内置示例与复杂夹具', () => {
  it('提供 4 个内置示例与 1 个复杂测试 fixture，SourceDocument 符合契约', () => {
    expect(BUILTIN_SAMPLES).toHaveLength(4);
    const ids = new Set(BUILTIN_SAMPLES.map((s) => s.id));
    expect(ids.size).toBe(4);
    for (const s of BUILTIN_SAMPLES) {
      expect(s.html.length).toBeGreaterThan(200);
      expect(s.baseUrl.startsWith('https://')).toBe(true);
      const doc = createSampleSourceDocument(s, `doc-${s.id}`);
      expect(doc.sourceType).toBe('sample');
      expect(doc.charset).toBe('utf-8');
      expect(doc.warnings).toEqual([]);
      expect(doc.resources).toEqual([]);
      expect(Object.keys(doc)).toHaveLength(11);
    }
    expect(COMPLEX_PAGE_FIXTURE.html).toContain('<style>');
    expect(COMPLEX_PAGE_FIXTURE.html).toContain('data-src=');
    expect(COMPLEX_PAGE_FIXTURE.html).toContain('href="./doc"');
    expect(COMPLEX_PAGE_FIXTURE.html).toContain('mobile-copy');
  });
});
