import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { CSSProperties, ReactNode } from 'react';
import { Equal, Target } from 'lucide-react';
import type { ContentMode, RemovedRegion } from '../../types/models';
import type { EmbeddedResource } from '../../types/api';
import { buildPreviewSrcdoc, resolvePreviewSandbox } from '../../core/render';
import { CodeEditor } from './CodeEditor';
import { OverlayManager } from './OverlayManager';
import type { OverlayExplanation } from './OverlayManager';

export interface LeftPanelProps {
  style?: CSSProperties;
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

  // T-030 三色标记与 T-031 点选扩展槽位
  removedRegions?: RemovedRegion[];
  includeTargetUid?: string | null;
  onRemoveExcludeSelector?: (selector: string | null, uid?: string) => void;
  onOpenCssSettings?: (selector?: string | null) => void;
  onExplainOverlay?: (info: OverlayExplanation) => void;
  syncScroll?: boolean;
  onSyncScrollChange?: (next: boolean) => void;
  onEqualSplit?: () => void;
  pickerBarSlot?: ReactNode;
  pointDraftBanner?: string | null;
  renderInPreviewHost?: (ctx: { iframe: HTMLIFrameElement; host: HTMLElement; overlayManager: OverlayManager | null }) => ReactNode;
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
 * 左栏对比面板（原型 .panel.pane-left）：预览/源码切换、onlyInScope 同源规则、sandbox 重建矩阵与三色去噪覆盖层联动。
 * 非点选且 onlyInScope=true 时展示 convertedSourceHtml（与送入 Turndown 同源）；点选开启时展示完整原网页并叠加标记。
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
    removedRegions = [],
    includeTargetUid = null,
    syncScroll = false,
    onSyncScrollChange,
    onEqualSplit,
    pickerBarSlot,
    pointDraftBanner,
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

  const overlayActive = markRemoved && !showConverted && leftView === 'preview';

  const containerRef = useRef<HTMLDivElement | null>(null);
  const iframeRef = useRef<HTMLIFrameElement | null>(null);
  const [containerEl, setContainerEl] = useState<HTMLDivElement | null>(null);
  const [iframeEl, setIframeEl] = useState<HTMLIFrameElement | null>(null);
  const managerRef = useRef<OverlayManager | null>(null);

  const callbacksRef = useRef({
    onRemoveExcludeSelector: props.onRemoveExcludeSelector,
    onOpenCssSettings: props.onOpenCssSettings,
    onExplainOverlay: props.onExplainOverlay,
  });
  callbacksRef.current = {
    onRemoveExcludeSelector: props.onRemoveExcludeSelector,
    onOpenCssSettings: props.onOpenCssSettings,
    onExplainOverlay: props.onExplainOverlay,
  };

  const setIframeNode = useCallback((node: HTMLIFrameElement | null) => {
    iframeRef.current = node;
    setIframeEl((prev) => (prev === node ? prev : node));
  }, []);

  const setContainerNode = useCallback((node: HTMLDivElement | null) => {
    containerRef.current = node;
    setContainerEl((prev) => (prev === node ? prev : node));
  }, []);

  useEffect(() => {
    const host = containerEl;
    const iframe = iframeEl;
    if (!overlayActive || !host || !iframe || sandboxInfo.sandbox !== 'allow-same-origin') {
      if (managerRef.current) {
        managerRef.current.destroy();
        managerRef.current = null;
      }
      return;
    }

    const mgr = new OverlayManager({
      container: host,
      iframe,
      sandbox: sandboxInfo.sandbox,
      removedRegions,
      pickedExcludeStack,
      includeTargetUid,
      includeSelector,
      enabled: true,
      callbacks: {
        onRemoveExclude: (selector, uid) => callbacksRef.current.onRemoveExcludeSelector?.(selector, uid),
        onOpenCssSettings: (selector) => callbacksRef.current.onOpenCssSettings?.(selector ?? undefined),
        onExplain: (info) => callbacksRef.current.onExplainOverlay?.(info),
      },
    });
    mgr.start();
    managerRef.current = mgr;

    return () => {
      mgr.destroy();
      if (managerRef.current === mgr) managerRef.current = null;
    };
  }, [overlayActive, containerEl, iframeEl, sandboxInfo.sandbox, sandboxInfo.iframeKey, removedRegions, pickedExcludeStack, includeTargetUid, includeSelector]);

  return (
    <section className="panel pane-left" aria-label="输入网页左栏面板" data-testid="left-panel" style={props.style}>
      <div className="pane-top">
        <div className="pane-head-row">
          <div className="pane-title-group" style={{ flexWrap: 'wrap' }}>
            <span className="pane-idx" aria-hidden="true">
              01
            </span>
            <span className="pane-title">输入网页</span>
            <div className="seg-group" role="radiogroup" aria-label="左栏视图切换">
              <button
                type="button"
                role="radio"
                className="seg-item"
                data-left-view="preview"
                aria-checked={leftView === 'preview'}
                aria-pressed={leftView === 'preview'}
                onClick={() => onLeftViewChange?.('preview')}
              >
                网页预览
              </button>
              <button
                type="button"
                role="radio"
                className="seg-item"
                data-left-view="source"
                aria-checked={leftView === 'source'}
                aria-pressed={leftView === 'source'}
                onClick={() => onLeftViewChange?.('source')}
              >
                HTML 源码
              </button>
            </div>
            {isLoading ? (
              <span className="text-xs font-medium text-amber-700" data-testid="left-updating-label">
                更新中…（当前仍展示上次成功结果）
              </span>
            ) : null}
          </div>

          <div className="pane-head-actions" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <button
              type="button"
              className={`btn btn-sm ${pointSelectActive ? 'btn-primary' : 'btn-secondary'}`}
              data-role="toggle-point-select"
              aria-pressed={pointSelectActive}
              onClick={() => onTogglePointSelect?.(!pointSelectActive)}
            >
              <Target className="icon icon-sm" aria-hidden="true" />
              {pointSelectActive ? '退出点选' : '点选'}
            </button>
            {onEqualSplit ? (
              <button type="button" className="btn btn-ghost btn-sm" title="恢复 50:50 等宽" onClick={onEqualSplit}>
                <Equal className="icon icon-sm" aria-hidden="true" />
                等宽
              </button>
            ) : null}
          </div>
        </div>

        <div className="pane-subbar">
          <label className={`checkbox-row${onlyInScopeDisabled ? ' cursor-not-allowed opacity-60' : ''}`} htmlFor="left-only-in-scope">
            <input
              type="checkbox"
              id="left-only-in-scope"
              checked={onlyInScope}
              disabled={onlyInScopeDisabled}
              onChange={(e) => onOnlyInScopeChange?.(e.target.checked)}
            />
            <span>仅看转换范围</span>
          </label>

          {!showConverted && leftView === 'preview' ? (
            <label className="checkbox-row" htmlFor="left-mark-removed">
              <input
                type="checkbox"
                id="left-mark-removed"
                data-testid="mark-removed-toggle"
                checked={markRemoved}
                onChange={(e) => onMarkRemovedChange?.(e.target.checked)}
              />
              <span>标记已去噪区域</span>
            </label>
          ) : null}

          <label className="checkbox-row" htmlFor="left-sync-scroll" title="按比例同步左右滚动位置（默认关闭）">
            <input
              type="checkbox"
              id="left-sync-scroll"
              checked={syncScroll}
              onChange={(e) => onSyncScrollChange?.(e.target.checked)}
            />
            <span>同步滚动</span>
          </label>

          <div className="pane-subbar-right">
            <div className="legend-strip" aria-label="三色标记图例">
              <span className="legend-item"><i className="legend-swatch sw-normal" />已转换</span>
              <span className="legend-item"><i className="legend-swatch sw-auto" />自动去噪/忽略</span>
              <span className="legend-item"><i className="legend-swatch sw-manual" />点选排除</span>
            </div>
          </div>
        </div>

        <div
          className="px-3.5 py-1 text-xs"
          style={{ background: 'var(--bg-subtle)', borderBottom: '1px solid var(--border-default)', color: 'var(--text-secondary)' }}
        >
          {onlyInScopeDisabled ? (
            <span data-testid="only-in-scope-disabled-note">{RAW_FULL_SCOPE_DISABLED_NOTE}</span>
          ) : showConverted ? (
            <span>当前预览与转换源同源（点选或关闭「仅看转换范围」可对照完整原网页）</span>
          ) : (
            <span>{pointSelectActive ? '点选模式：正在展示完整原网页（点击块级区域选取）' : '当前展示完整原网页：浅灰为未进入转换区域，红斜纹为点选排除'}</span>
          )}
        </div>
      </div>

      {pickerBarSlot}
      {pointDraftBanner ? (
        <div className="point-draft-banner px-3 py-1.5 text-xs" role="status" data-testid="point-draft-banner-inline">
          {pointDraftBanner}
        </div>
      ) : null}

      <div className="pane-body" style={{ minHeight: 380 }}>
        {leftView === 'preview' ? (
          <div className="preview-host" ref={setContainerNode} data-testid="left-body" data-show-converted={showConverted ? 'true' : 'false'} style={{ minHeight: 420 }}>
            <iframe
              ref={setIframeNode}
              key={sandboxInfo.iframeKey}
              sandbox={sandboxInfo.sandbox}
              srcDoc={srcdoc}
              title="输入网页预览"
              data-readable={sandboxInfo.readableByParent ? 'true' : 'false'}
              className="preview-iframe"
              style={{ minHeight: 420, height: '100%' }}
            />
            {containerEl && iframeEl && props.renderInPreviewHost
              ? props.renderInPreviewHost({ iframe: iframeEl, host: containerEl, overlayManager: managerRef.current })
              : null}
          </div>
        ) : (
          <div className="html-source-view" data-testid="left-body" data-show-converted={showConverted ? 'true' : 'false'}>
            <div className="p-2">
              <CodeEditor value={displayHtml} language="html" readOnly={true} ariaLabel="HTML 源码（只读）" />
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
