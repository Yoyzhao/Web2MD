import type { ContentMode, ConversionSettings, UiPrefs } from '../types/models';

export { UID_ATTR } from '../types/models';

export const CONTENT_MODES: readonly ContentMode[] = ['smart', 'denoised-full', 'raw-full'] as const;

export const NOISE_CLASS_TOKENS: readonly string[] = [
  'ad',
  'ads',
  'advert',
  'popup',
  'modal',
  'sidebar',
  'recommend',
  'related',
  'share',
  'qrcode',
  'comment',
  'comments',
] as const;

export const MEDIA_HOST_ALLOWLIST: readonly string[] = [
  'bilibili.com',
  'youtube.com',
  'youtube-nocookie.com',
  'youtu.be',
  'v.qq.com',
  'youku.com',
  'vimeo.com',
] as const;

export const PIPELINE_LIMITS = {
  viewportWidth: 1280,
  viewportHeight: 800,
  paragraphLongChars: 80,
  foldRestoreMinParas: 2,
  effectiveTextMinChars: 80,
  minContentImages: 3,
  longContentProtectParas: 2,
  linkDensityMaxChars: 200,
  linkDensityRatio: 0.6,
  bodyListItemMinChars: 25,
  adjacentDupMinChars: 20,
  floatTopBottomMaxOffset: 20,
  floatBarMaxHeight: 140,
  floatSideMaxWidth: 120,
  floatAreaMaxRatio: 0.15,
  floatSmallMaxHeight: 240,
  decorativeSvgMaxSize: 24,
  readabilityCharThreshold: 80,
  h1MaxSourceChars: 150,
  styleLinkWaitMs: 300,
  domHostLoadTimeoutMs: 5000,
  nonWhitelistIframeWarnCount: 2,
  singleIframeLargeWidth: 300,
  singleIframeLargeHeight: 200,
  largeHtmlBytes: 5 * 1024 * 1024,
  loginWallMaxBodyChars: 300,
  truncatedMaxBodyChars: 500,
  settingsDebounceMs: 300,
  prefsDebounceMs: 200,
  noticeInfoAutoCloseMs: 6000,
} as const;

export const IMAGE_LIMITS = {
  batchSize: 10,
  maxItems: 200,
  maxSingleBytes: 10485760,
  maxTaskBytes: 104857600,
  maxDataUriChars: 14_000_000,
  maxHtmlInlineSingleBytes: 5 * 1024 * 1024,
  maxHtmlInlineTotalBytes: 50 * 1024 * 1024,
  svgMaxBytes: 2 * 1024 * 1024,
} as const;

export const API_CLIENT_TIMEOUTS = {
  health: 2000,
  fetch: 18000,
  files: 35000,
  images: 150000,
  resource: 15000,
} as const;

export const HEALTH_POLL_INTERVAL_MS = 5000;
export const PREF_STORAGE_KEY = 'web2md:prefs:v1';
export const PREFS_RESET_NOTICE_TEXT = '本地参数偏好已重置为默认';

export function createDefaultSettings(): ConversionSettings {
  return {
    contentMode: 'smart',
    preset: 'default-gfm',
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
    metadataStyle: 'frontmatter',
    includeSelector: '',
    includeTargetUid: null,
    pickedExcludeStack: [],
    customCssSelectors: [],
  };
}

export function createDefaultUiPrefs(): UiPrefs {
  return {
    splitRatio: 0.5,
    leftView: 'preview',
    rightView: 'markdown',
    onlyInScope: true,
  };
}
