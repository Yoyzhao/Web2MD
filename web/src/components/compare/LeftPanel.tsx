import { useMemo } from 'react';
import type { ContentMode } from '../../types/models';
import type { EmbeddedResource } from '../../types/api';
import { buildPreviewSrcdoc, resolvePreviewSandbox } from '../../core/render';
import { CodeEditor } from './CodeEditor';

export interface LeftPanelProps {
  leftView: 'preview' | 'source';
  onLeftViewChange?: (view: 'preview' | 'source') => void;
  onlyInScope: boolean;
  onOnlyInScopeChange?: (next: boolean) => void;
  markRemoved?: boolean;
  onMarkRemovedChange?: (next: boolean) => void;
  pointSelectActive?: boolean;
  onTogglePointSelect?: (active: boolean) => void;
  contentMode: ContentMode;
  customCssSelectors?: string[];
  pickedExcludeStack?: string[];
  includeSelector?: string;
  convertedSourceHtml: string;
  originalHtml?: string;
  originalHtmlWithUids?: string;
  baseUrl?: string;
  resources?: EmbeddedResource[];
  docId?: string;
  modeEpoch?: number;
  isLoading?: boolean;
}

export const RAW_FULL_SCOPE_DISABLED_NOTE = '原始全文不做正文范围裁剪（仍清理隐藏重复副本），无需切换转换范围';

function hashSourceText(text: string): string {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 16777619) >>> 0;
  }
  return h.toString(16);
}

/**
 * 左栏基础对比面板（T-020：不含三色覆盖层与点选浮层，不挂内部 DOM 监听）。
 * - 非点选且 onlyInScope=true：预览 srcdoc 与 HTML 源码严格使用 convertedSourceHtml（100% 同源）；
 * - 否则展示完整原始输入 HTML；
 * - sandbox 与 React key 完全来自 resolvePreviewSandbox，切换权限时销毁旧 iframe 重建新节点。
 */
export function LeftPanel(props: LeftPanelProps) {
  const {
    leftView,
    onLeftViewChange,
    onlyInScope,
    onOnlyInScopeChange,
    onMarkRemovedChange,
    onTogglePointSelect,
    contentMode,
    convertedSourceHtml,
    baseUrl,
    resources,
    docId,
    isLoading = false,
  } = props;

  const markRemoved = props.markRemoved ?? true;
  const pointSelectActive = props.pointSelectActive ?? false;
  const customCssSelectors = props.customCssSelectors || [];
  const pickedExcludeStack = props.pickedExcludeStack || [];
  const includeSelector = props.includeSelector || '';
  const originalHtmlWithUids = props.originalHtmlWithUids ?? props.originalHtml ?? '';

  const showConverted = onlyInScope && !pointSelectActive;
  const displayHtml = showConverted ? convertedSourceHtml : originalHtmlWithUids;

  const hasNoScopeCut =
    contentMode === 'raw-full' &&
    pickedExcludeStack.length === 0 &&
    customCssSelectors.length === 0 &&
    includeSelector.trim().length === 0;
  const onlyInScopeDisabled = hasNoScopeCut;

  const srcHash = useMemo(() => hashSourceText(displayHtml), [displayHtml]);
  const sandboxInfo = useMemo(
    () =>
      resolvePreviewSandbox({
        pointSelectActive,
        onlyInScope,
        markRemoved,
        leftView,
        docId: docId || 'doc',
        srcHash,
        modeEpoch: props.modeEpoch ?? 0,
      }),
    [pointSelectActive, onlyInScope, markRemoved, leftView, docId, srcHash, props.modeEpoch],
  );

  const srcdoc = useMemo(
    () => buildPreviewSrcdoc(displayHtml, { baseUrl, resources, keepUids: true }),
    [displayHtml, baseUrl, resources],
  );

  return (
    <section className="flex min-h-[420px] flex-col rounded-lg border border-slate-200 bg-white" aria-label="输入网页左栏面板" data-testid="left-panel">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 px-3 py-2">
        <div className="flex items-center gap-2">
          <span className="rounded border border-slate-300 px-1.5 py-0.5 font-mono text-[11px] text-slate-500">01</span>
          <h2 className="text-[15px] font-bold text-slate-800">输入网页</h2>
          {isLoading ? (
            <span className="text-xs font-medium text-amber-700" data-testid="left-updating-label">
              更新中…（当前仍展示上次成功结果）
            </span>
          ) : null}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-md border border-slate-200 bg-slate-50 p-0.5" role="group" aria-label="左栏视图切换">
            <button
              type="button"
              data-left-view="preview"
              aria-pressed={leftView === 'preview'}
              onClick={() => onLeftViewChange?.('preview')}
              className={`rounded px-2.5 py-1 text-[13px] ${leftView === 'preview' ? 'bg-white font-semibold text-indigo-700 shadow-none ring-1 ring-slate-200' : 'text-slate-600'}`}
            >
              网页预览
            </button>
            <button
              type="button"
              data-left-view="source"
              aria-pressed={leftView === 'source'}
              onClick={() => onLeftViewChange?.('source')}
              className={`rounded px-2.5 py-1 text-[13px] ${leftView === 'source' ? 'bg-white font-semibold text-indigo-700 shadow-none ring-1 ring-slate-200' : 'text-slate-600'}`}
            >
              HTML 源码
            </button>
          </div>

          <button
            type="button"
            data-role="toggle-point-select"
            aria-pressed={pointSelectActive}
            onClick={() => onTogglePointSelect?.(!pointSelectActive)}
            className={`rounded-md border px-2.5 py-1 text-[13px] ${pointSelectActive ? 'border-indigo-600 bg-indigo-50 font-semibold text-indigo-700' : 'border-slate-300 bg-white text-slate-700'}`}
          >
            {pointSelectActive ? '退出点选' : '点选'}
          </button>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 border-b border-slate-100 bg-slate-50/60 px-3 py-1.5 text-xs text-slate-600">
        <label className={`inline-flex items-center gap-1.5 ${onlyInScopeDisabled ? 'cursor-not-allowed opacity-60' : 'cursor-pointer'}`}>
          <input
            type="checkbox"
            id="left-only-in-scope"
            checked={onlyInScope}
            disabled={onlyInScopeDisabled}
            onChange={(e) => onOnlyInScopeChange?.(e.target.checked)}
          />
          <span>仅看转换范围</span>
        </label>

        {onlyInScopeDisabled ? (
          <span className="text-slate-500" data-testid="only-in-scope-disabled-note">
            {RAW_FULL_SCOPE_DISABLED_NOTE}
          </span>
        ) : null}

        {!showConverted && leftView === 'preview' ? (
          <label className="inline-flex cursor-pointer items-center gap-1.5">
            <input
              type="checkbox"
              checked={markRemoved}
              onChange={(e) => onMarkRemovedChange?.(e.target.checked)}
            />
            <span>标记已去噪区域</span>
          </label>
        ) : null}
      </div>

      <div className="relative min-h-[380px] flex-1 overflow-hidden bg-slate-50" data-testid="left-body" data-show-converted={showConverted ? 'true' : 'false'}>
        {leftView === 'preview' ? (
          <iframe
            key={sandboxInfo.iframeKey}
            sandbox={sandboxInfo.sandbox}
            srcDoc={srcdoc}
            title="输入网页预览"
            data-readable={sandboxInfo.readableByParent ? 'true' : 'false'}
            className="h-[420px] w-full border-0 bg-white"
          />
        ) : (
          <div className="p-2">
            <CodeEditor value={displayHtml} language="html" readOnly={true} ariaLabel="HTML 源码（只读）" />
          </div>
        )}
      </div>
    </section>
  );
}
