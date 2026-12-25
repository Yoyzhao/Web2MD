import { UID_ATTR } from '../../types/models';
import { buildOffscreenMountDoc, hasValidHttpBase, serializeSrcdoc } from './securityHtml';
import type { PipelineContext, PipelineDeps, PipelineInput } from './types';
import { checkPipelineAbort } from './types';

export function tryNormalizeHttpUrl(raw: string | null | undefined, base?: string): string | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;
  try {
    const u = base ? new URL(trimmed, base) : new URL(trimmed);
    if ((u.protocol !== 'http:' && u.protocol !== 'https:') || u.username !== '' || u.password !== '') return null;
    return u.href;
  } catch {
    return null;
  }
}

export function resolveStep0BaseUrl(input: PipelineInput, sourceDoc: Document): string {
  const directExplicit = tryNormalizeHttpUrl(input.baseUrl);
  if (directExplicit) return directExplicit;

  const sourceUrl = tryNormalizeHttpUrl(input.inputUrl) || tryNormalizeHttpUrl(input.fallbackBaseUrl);
  const htmlBaseRaw = sourceDoc.querySelector('base[href]')?.getAttribute('href') || '';
  const htmlBase = tryNormalizeHttpUrl(htmlBaseRaw, sourceUrl || undefined);
  if (htmlBase) return htmlBase;

  return sourceUrl || '';
}

/**
 * Step 0：解析 sourceDoc、确定 baseUrl 并注入唯一 <base>、分配纯数字字符串 uid（1..N）、挂载安全 srcdoc 得 workDoc。
 * 不修改 sourceDoc 的内容子树（保留原始结构供原始漏斗计数与移除归因定位）。
 */
export async function runStep0Base(input: PipelineInput, deps: PipelineDeps): Promise<PipelineContext> {
  checkPipelineAbort(deps.signal);
  const parser = new DOMParser();
  const sourceDoc = parser.parseFromString(input.html || '', 'text/html');

  const resolvedBaseUrl = resolveStep0BaseUrl(input, sourceDoc);
  if (hasValidHttpBase(resolvedBaseUrl)) {
    for (const oldBase of Array.from(sourceDoc.querySelectorAll('base'))) oldBase.remove();
    const baseEl = sourceDoc.createElement('base');
    baseEl.setAttribute('href', resolvedBaseUrl);
    if (sourceDoc.head) sourceDoc.head.insertBefore(baseEl, sourceDoc.head.firstChild);
  } else {
    for (const oldBase of Array.from(sourceDoc.querySelectorAll('base'))) oldBase.remove();
  }

  const allEls = sourceDoc.querySelectorAll('*');
  allEls.forEach((el, idx) => {
    el.setAttribute(UID_ATTR, String(idx + 1));
  });

  const mountDoc = buildOffscreenMountDoc(sourceDoc);
  const srcdoc = serializeSrcdoc(mountDoc);
  const handle = await deps.domHost.mount(srcdoc, deps.signal);
  checkPipelineAbort(deps.signal);
  const workDoc = handle.doc;

  return {
    input,
    settings: {
      ...input.settings,
      pickedExcludeStack: [...input.settings.pickedExcludeStack],
      customCssSelectors: [...input.settings.customCssSelectors],
    },
    resolvedBaseUrl,
    sourceDoc,
    workDoc,
    handle,
    scopeRoot: null,
    effectiveContentMode: input.settings.contentMode,
    lockedScopeActive: false,
    scopeMatched: false,
    tabMeta: new Map(),
    restoredRootUids: new Set(),
    removedNodeSet: new Set(),
    removedItems: [],
    warnings: [],
    nonWhitelistIframeCount: 0,
    nonWhitelistIframeLarge: false,
    tabNotice: null,
    tabPanelTotal: 0,
    metaSnapshot: null,
    sourceH1Text: null,
    readabilityTitle: null,
    readabilityByline: null,
  };
}
