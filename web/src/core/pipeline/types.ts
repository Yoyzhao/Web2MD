import type { OffscreenDocHandle, PipelineDomHost } from '../domHost';
import type { StyleProbe } from '../styleProbe';
import type {
  ContentMode,
  ConversionSettings,
  QualityWarning,
  RemovedRegionCategory,
  StructureCounts,
} from '../../types/models';

export interface PipelineInput {
  html: string;
  baseUrl?: string;
  fallbackBaseUrl?: string;
  inputUrl?: string | null;
  fileName?: string | null;
  settings: ConversionSettings;
  sourceTitle?: string | null;
  createdDate?: string;
}

export interface PipelineDeps {
  domHost: PipelineDomHost;
  styleProbe: StyleProbe;
  onProgress?: (stage: string) => void;
  signal?: AbortSignal;
}

export interface TabMetaEntry {
  groupKey: string;
  label: string;
  selected: boolean;
  order: number;
}

export interface RemovalRecord {
  uid: string;
  category: RemovedRegionCategory;
  reasonLabel: string;
  excludeSelector: string | null;
}

export interface RawMetaSnapshot {
  author: string | null;
  published: string | null;
  canonical: string | null;
  ogUrl: string | null;
  docTitle: string | null;
  firstH1Text: string | null;
  htmlBytes: number;
  hasHiddenBlocks: boolean;
  hasVisiblePassword: boolean;
}

export interface PipelineContext {
  input: PipelineInput;
  settings: ConversionSettings;
  resolvedBaseUrl: string;
  sourceDoc: Document;
  workDoc: Document;
  handle: OffscreenDocHandle;
  scopeRoot: Element | null;
  effectiveContentMode: ContentMode;
  lockedScopeActive: boolean;
  scopeMatched: boolean;
  tabMeta: Map<string, TabMetaEntry>;
  restoredRootUids: Set<string>;
  removedNodeSet: Set<Element>;
  removedItems: Array<{ el: Element; record: RemovalRecord }>;
  warnings: QualityWarning[];
  nonWhitelistIframeCount: number;
  nonWhitelistIframeLarge: boolean;
  tabNotice: string | null;
  tabPanelTotal: number;
  metaSnapshot: RawMetaSnapshot | null;
  sourceH1Text: string | null;
  readabilityTitle: string | null;
  readabilityByline: string | null;
}

export interface SourceMetaMaterial {
  author: string | null;
  published: string | null;
  canonical: string | null;
  readabilityTitle: string | null;
  readabilityByline: string | null;
  sourceTitle: string | null;
  docTitle: string | null;
  firstH1Text: string | null;
  createdDate?: string;
}

export interface PipelineOutput {
  convertedSourceHtml: string;
  /** 带 Step 0 数字 uid 的完整 sourceDoc 序列化（仅供左栏原网页预览与 removedRegions.uid 对齐，内部使用）。 */
  sourceHtmlWithUids: string;
  originalCounts: StructureCounts;
  sourceCounts: StructureCounts;
  removedRegions: import('../../types/models').RemovedRegion[];
  warnings: QualityWarning[];
  sourceMeta: SourceMetaMaterial;
  effectiveContentMode: ContentMode;
  tabNotice: string | null;
  pipelineMs: number;
}

export { makeQualityWarning } from '../../types/models';

export function pushWarningUnique(ctx: PipelineContext, warning: QualityWarning): void {
  if (!ctx.warnings.some((w) => w.code === warning.code)) {
    ctx.warnings.push(warning);
  }
}

/**
 * 统一移除归因入口：跳过已在本次移除集合的祖先子树内部节点，避免一棵大子树产生重复记录；
 * 基础 script/form 清洗不调用本函数（不污染 removedRegions）。
 */
export function removeWithRecord(
  ctx: PipelineContext,
  el: Element,
  category: RemovedRegionCategory,
  reasonLabel: string,
  excludeSelector: string | null = null,
): boolean {
  if (el.nodeType !== 1) return false;
  if (!ctx.workDoc.documentElement.contains(el)) return false;
  for (let p = el.parentElement; p; p = p.parentElement) {
    if (ctx.removedNodeSet.has(p)) return false;
  }
  if (ctx.removedNodeSet.has(el)) return false;

  ctx.removedNodeSet.add(el);
  const uid = el.getAttribute('data-w2m-uid') || '';
  if (uid) {
    ctx.removedItems.push({
      el,
      record: {
        uid,
        category,
        reasonLabel,
        excludeSelector: category === 'manual' || category === 'manual-css' ? excludeSelector : null,
      },
    });
  }
  el.remove();
  return true;
}

export function checkPipelineAbort(signal?: AbortSignal): void {
  if (signal?.aborted) {
    const err = new Error('流水线已被取消');
    err.name = 'AbortError';
    throw err;
  }
}
