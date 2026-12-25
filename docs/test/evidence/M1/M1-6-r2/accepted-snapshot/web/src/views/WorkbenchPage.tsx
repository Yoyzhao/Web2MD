import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Bookmark, HelpCircle } from 'lucide-react';
import type { SessionController } from '../state/sessionController';
import { useSession } from '../state/sessionContext';
import type { SessionState } from '../state/sessionReducer';
import type { ApiAdapter } from '../api/types';
import { httpAdapter } from '../api/httpAdapter';
import { BUILTIN_SAMPLES } from '../core/samples';
import type { SampleDefinition } from '../core/samples';
import { createDefaultSettings } from '../core/constants';
import { createApiExportIo, pickDirectoryHandle, prepareExportBundle, supportsDirectoryPicker, triggerBlobDownload, writeToDirectory } from '../core/export';
import type { ExportFormat } from '../core/export';
import type { ExportImageSummary } from '../core/export/exportHtml';
import { InputSection } from '../components/input/InputSection';
import type { LoadedFileSummary } from '../components/input/FileInputPanel';
import { ConfigToolbar } from '../components/toolbar/ConfigToolbar';
import { AdvancedDrawer } from '../components/toolbar/AdvancedDrawer';
import { HealthBadge } from '../components/feedback/HealthBadge';
import { EmptyGuide } from '../components/feedback/EmptyGuide';
import { WarningSummary } from '../components/feedback/WarningSummary';
import { LeftPanel } from '../components/compare/LeftPanel';
import { RightPanel } from '../components/compare/RightPanel';
import { MetricsStrip } from '../components/compare/MetricsStrip';
import { SplitPane } from '../components/compare/SplitPane';
import { PickerOverlay } from '../components/picker/PickerOverlay';
import { ExportDialogs } from '../components/export/ExportDialogs';
import { ImageFailurePanel } from '../components/export/ImageFailurePanel';

export interface WorkbenchViewProps {
  state: SessionState;
  controller: SessionController;
  resetNotice?: string | null;
  onDismissResetNotice?: () => void;
  api?: ApiAdapter;
}

/**
 * 会话内 dirty / 点选快照 / 纯文本粘贴 / 移除失败图片确认弹窗（原型 .modal-backdrop + .proto-modal）。
 * 确认统一走 controller.confirmDirtyReconvert 分发到对应类型确认分支，取消走 cancelDirtyConfirm。
 */
export function ConfirmDialogView(props: { state: SessionState; controller: SessionController }) {
  const { state, controller } = props;
  const dialog = state.confirmDialog;

  useEffect(() => {
    if (!dialog) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        controller.cancelDirtyConfirm();
      }
    };
    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [dialog, controller]);

  if (!dialog) return null;

  const confirmLabel =
    dialog.type === 'plain-text-paste'
      ? '仍按纯文本段落转换'
      : dialog.type === 'remove-failed-images'
        ? '确认移除'
        : dialog.type === 'point-commit'
          ? '确认重转并应用'
          : '覆盖重转并保留副本';

  return (
    <div className="modal-backdrop" data-testid="confirm-dialog-backdrop">
      <div className="proto-modal" role="dialog" aria-modal="true" aria-labelledby="confirm-dialog-title" data-testid="session-confirm-dialog">
        <div className="dialog-header">
          <h3 id="confirm-dialog-title">{dialog.title}</h3>
          <span className="badge badge-warning">{dialog.type === 'plain-text-paste' ? 'PLAIN_TEXT_PASTE' : '确认保护'}</span>
        </div>
        <div className="dialog-body">
          <p className="m-0 leading-relaxed text-slate-700">{dialog.message}</p>
          {dialog.type === 'point-commit' && state.pointSelect.pendingPointDraft ? (
            <div className="remove-confirm-box mt-3" data-testid="point-draft-banner">
              待确认后应用，取消保持原样（待应用锁定：{state.pointSelect.pendingPointDraft.includeSelector || '无'}；排除栈{' '}
              {state.pointSelect.pendingPointDraft.pickedExcludeStack.length} 条）
            </div>
          ) : null}
        </div>
        <div className="dialog-footer">
          <button type="button" data-role="confirm-dialog-cancel" className="btn btn-ghost" onClick={() => controller.cancelDirtyConfirm()}>
            取消（保留现状）
          </button>
          <button
            type="button"
            data-role="confirm-dialog-confirm"
            className={dialog.type === 'remove-failed-images' ? 'btn btn-danger' : 'btn btn-primary'}
            onClick={() => {
              void controller.confirmDirtyReconvert();
            }}
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}

interface PendingExportFormat {
  format: ExportFormat;
  defaultBase: string;
}

/**
 * 完整工作台组装视图（T-032）：顶栏、命令台三输入、配置工具条、警告栈、三段漏斗、左右分栏、三色覆盖与点选器、
 * 高级设置抽屉、导出四通道弹窗与图片明细，全部动作接 sessionController。
 */
export function WorkbenchView(props: WorkbenchViewProps) {
  const { state, controller, resetNotice = null, onDismissResetNotice, api = httpAdapter } = props;

  const [showImageDetails, setShowImageDetails] = useState(false);
  const [helpModalOpen, setHelpModalOpen] = useState(false);
  const [samplePickerOpen, setSamplePickerOpen] = useState(false);
  const [stagedFileInfo, setStagedFileInfo] = useState<LoadedFileSummary | null>(null);

  const [confirmExport, setConfirmExport] = useState<PendingExportFormat | null>(null);
  const [downloadingBranch, setDownloadingBranch] = useState<PendingExportFormat | null>(null);
  const waitExportRef = useRef<PendingExportFormat | null>(null);
  const [overwritePrompt, setOverwritePrompt] = useState<{ fileName: string; resolve: (ok: boolean) => void } | null>(null);
  const [summaryToast, setSummaryToast] = useState<{ summary: ExportImageSummary; extraMessage?: string } | null>(null);
  const [exportError, setExportError] = useState<string | null>(null);
  const exportBusyRef = useRef(false);

  const [generalToast, setGeneralToast] = useState<string | null>(null);
  const [copyFallbackText, setCopyFallbackText] = useState<string | null>(null);

  const mainRef = useRef<HTMLElement | null>(null);
  const exportIo = useMemo(() => createApiExportIo(api), [api]);

  // 轻提示自动消失
  useEffect(() => {
    if (!generalToast) return;
    const timer = window.setTimeout(() => setGeneralToast(null), 4500);
    return () => window.clearTimeout(timer);
  }, [generalToast]);

  useEffect(() => {
    if (!summaryToast) return;
    const timer = window.setTimeout(() => setSummaryToast(null), 7000);
    return () => window.clearTimeout(timer);
  }, [summaryToast]);

  useEffect(() => {
    if (state.ui.activeModal === 'image-help') setShowImageDetails(true);
  }, [state.ui.activeModal]);

  // 「等待下载完成」分支：监听 running true -> false 边沿自动打开原导出确认弹窗
  const prevRunningRef = useRef(state.imageDownload.running);
  useEffect(() => {
    const prev = prevRunningRef.current;
    prevRunningRef.current = state.imageDownload.running;
    if (prev && !state.imageDownload.running && waitExportRef.current) {
      setConfirmExport(waitExportRef.current);
      waitExportRef.current = null;
    }
  }, [state.imageDownload.running]);

  const failedImageCount = useMemo(() => state.imageAssets.filter((a) => a.status === 'failed').length, [state.imageAssets]);

  const loadedFileCard = useMemo<LoadedFileSummary | null>(() => {
    const src = state.source;
    if (src?.fileName && (src.sourceType === 'html' || src.sourceType === 'mhtml' || src.sourceType === 'zip')) {
      return {
        fileName: src.fileName,
        byteSize: stagedFileInfo && stagedFileInfo.fileName === src.fileName ? stagedFileInfo.byteSize : src.html.length,
        charset: src.charset,
        sourceType: src.sourceType,
      };
    }
    return stagedFileInfo;
  }, [state.source, stagedFileInfo]);

  function defaultBaseTitle(): string {
    return state.result?.sourceMeta?.title || state.source?.title || 'web2md-export';
  }

  function startExport(format: ExportFormat) {
    if (!state.result) {
      setGeneralToast('请先输入 URL、文件、粘贴 HTML 或点击任一内置示例完成转换后再导出');
      return;
    }
    if (exportBusyRef.current) return;
    setExportError(null);
    const defaultBase = defaultBaseTitle();
    if (state.imageMode === 'local' && state.imageDownload.running) {
      setDownloadingBranch({ format, defaultBase });
      return;
    }
    setConfirmExport({ format, defaultBase });
  }

  async function executeExport(format: ExportFormat, fileName: string, inlineImages: boolean) {
    if (!state.result || exportBusyRef.current) return;
    exportBusyRef.current = true;
    setExportError(null);

    try {
      if (format === 'markdown-folder') {
        // 必须在用户确认按钮点击激活期内先请求目录句柄授权
        const handle = await pickDirectoryHandle('readwrite');
        if (!handle) {
          setGeneralToast('已取消目录选择，未写入文件');
          return;
        }

        const bundle = await prepareExportBundle(
          {
            format,
            markdown: state.result.markdown,
            imageMode: state.imageMode,
            title: defaultBaseTitle(),
            fileName,
            assets: state.imageAssets,
            baseUrl: state.source?.baseUrl || '',
            allowPrivate: state.allowPrivate,
          },
          exportIo,
        );

        const res = await writeToDirectory(
          handle,
          { markdown: bundle.markdown, markdownFileName: bundle.markdownFileName, imageFiles: bundle.imageFiles },
          () =>
            new Promise<boolean>((resolve) => {
              setOverwritePrompt({ fileName: bundle.markdownFileName, resolve });
            }),
        );

        if (res.cancelled) {
          setGeneralToast('已取消同名覆盖，未写入任何文件');
        } else {
          setSummaryToast({
            summary: bundle.imageSummary,
            extraMessage: `已写入目录（共 ${res.writtenCount} 个文件）`,
          });
        }
        return;
      }

      const bundle = await prepareExportBundle(
        {
          format,
          markdown: state.result.markdown,
          imageMode: state.imageMode,
          title: defaultBaseTitle(),
          fileName,
          inlineImages,
          assets: state.imageAssets,
          baseUrl: state.source?.baseUrl || '',
          allowPrivate: state.allowPrivate,
        },
        exportIo,
      );

      triggerBlobDownload(bundle.blob, bundle.artifact.fileName);
      const extraParts = [`文件：${bundle.artifact.fileName}`];
      if (bundle.notice && /^\d+ 张本地图片临时缓存已失效/.test(bundle.notice)) extraParts.push(bundle.notice);
      setSummaryToast({ summary: bundle.imageSummary, extraMessage: extraParts.join('；') });
    } catch (err) {
      setExportError(`导出未完成：${err instanceof Error ? err.message : String(err)}`);
    } finally {
      exportBusyRef.current = false;
    }
  }

  async function handleCopyMarkdown() {
    if (!state.result) {
      setGeneralToast('当前尚无 Markdown 可复制，请先完成一次转换');
      return;
    }
    const text = state.result.markdown || '';
    const localTip = state.imageMode === 'local' ? '当前为本地图片相对引用，跨软件粘贴不含图片文件，可切回在线链接后复制' : '';
    try {
      if (!navigator.clipboard || typeof navigator.clipboard.writeText !== 'function') {
        throw new Error('clipboard api unavailable');
      }
      await navigator.clipboard.writeText(text);
      setGeneralToast(localTip ? `已复制 Markdown。${localTip}` : '已复制 Markdown 到剪贴板');
    } catch {
      setCopyFallbackText(text);
    }
  }

  function handleResetDefaults() {
    // 恢复持久化默认安全预设，同时保留会话内点选/排除/手输 CSS（仅内存，非持久化预设范畴）
    const defaults = createDefaultSettings();
    controller.updateSettings({
      ...defaults,
      includeSelector: state.settings.includeSelector,
      includeTargetUid: state.settings.includeTargetUid,
      pickedExcludeStack: [...state.settings.pickedExcludeStack],
      customCssSelectors: [...state.settings.customCssSelectors],
    });
  }

  const handleOpenCssSettings = useCallback(() => {
    controller.setDrawerOpen(true);
    window.setTimeout(() => {
      document.getElementById('custom-css-selectors')?.focus();
    }, 0);
  }, [controller]);

  // 同步滚动（默认关闭）：开启时在可读的左栏预览文档/编辑器与右栏滚动容器间按比例同步
  const syncScrollEnabled = state.ui.syncScroll;
  const leftView = state.ui.leftView;
  const rightView = state.ui.rightView;
  const docId = state.source?.documentId;
  useEffect(() => {
    if (!syncScrollEnabled) return;
    const rootEl = mainRef.current;
    if (!rootEl) return;

    const pairs: Array<{ a: EventTarget & { scrollTop?: number; scrollHeight?: number; clientHeight?: number }; b: Element; aIsDoc?: boolean }> = [];
    const leftEl = rootEl.querySelector('[data-testid="left-panel"]');
    const rightEl = rootEl.querySelector('[data-testid="right-panel"]');
    const leftCm = leftEl?.querySelector('.cm-scroller') || null;
    const rightCm = rightEl?.querySelector('.cm-scroller') || null;
    const leftIframe = leftEl?.querySelector('iframe') || null;

    if (leftCm && rightCm) pairs.push({ a: leftCm as Element, b: rightCm });
    if (leftIframe) {
      try {
        const doc = (leftIframe as HTMLIFrameElement).contentDocument;
        if (doc && doc.scrollingElement) pairs.push({ a: doc.scrollingElement as Element, b: (rightCm || doc.scrollingElement) as Element });
      } catch {
        // 不可读沙箱不挂内部同步监听
      }
    }

    let syncing = false;
    const cleanups: Array<() => void> = [];

    for (const { a, b } of pairs) {
      if (a === b) continue;
      const handler = () => {
        if (syncing) return;
        const src = a as Element;
        const maxSrc = Math.max(1, src.scrollHeight - src.clientHeight);
        const ratio = src.scrollTop / maxSrc;
        syncing = true;
        b.scrollTop = ratio * Math.max(0, b.scrollHeight - b.clientHeight);
        window.setTimeout(() => {
          syncing = false;
        }, 40);
      };
      a.addEventListener('scroll', handler, false);
      cleanups.push(() => a.removeEventListener('scroll', handler, false));
    }

    return () => {
      for (const fn of cleanups) fn();
    };
  }, [syncScrollEnabled, leftView, rightView, docId]);

  const currentMarkdown = state.result?.markdown ?? '';

  return (
    <div className="app-shell w2m-app" data-testid="workbench-root">
      <header className="topbar">
        <div className="brand-block">
          <div className="brand-logo" aria-hidden="true">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M4 6h9M4 10h6" />
              <path d="m15 5 4 4-4 4" />
              <path d="M19 9h-7" />
              <path d="M4 15h16M4 19h10" />
            </svg>
          </div>
          <div>
            <div className="brand-name-row">
              <span className="brand-name">Web2MD</span>
              <span className="brand-subtitle">HTML / 网页 → Markdown 对比转换工具</span>
            </div>
          </div>
        </div>

        <div className="topbar-actions">
          <HealthBadge
            online={state.load.backendOnline}
            onRecheck={() => {
              void controller.recheckHealth();
            }}
          />
          <div className="topbar-divider" />
          <button type="button" className="btn btn-secondary" onClick={() => setSamplePickerOpen(true)}>
            <Bookmark className="icon" aria-hidden="true" />
            内置示例
          </button>
          <button type="button" className="btn btn-ghost" onClick={() => setHelpModalOpen(true)}>
            <HelpCircle className="icon" aria-hidden="true" />
            使用帮助
          </button>
        </div>
      </header>

      <div className="control-zone" aria-label="输入与配置命令台区域">
        <section aria-label="输入与转换配置">
          <div className="command-deck">
            <InputSection
              activeTab={state.ui.inputTab}
              onTabChange={(tab) => controller.switchInputTab(tab)}
              backendOnline={state.load.backendOnline}
              isLoading={state.load.isLoading}
              allowPrivate={state.allowPrivate}
              onAllowPrivateChange={(v) => controller.setAllowPrivate(v)}
              onSubmitUrl={(url, forcedCharset, ap) => {
                void controller.submitUrl(url, forcedCharset, { allowPrivate: ap });
              }}
              onCancelLoad={() => controller.cancelCurrentLoad()}
              onSubmitFile={(file, forcedCharset, ap) => {
                setStagedFileInfo({ fileName: file.name, byteSize: file.size, charset: forcedCharset || 'auto', sourceType: '文件' });
                void controller.submitFile(file, forcedCharset, { allowPrivate: ap ?? state.allowPrivate });
              }}
              onSubmitPaste={(html, baseUrl) => {
                void controller.submitPaste(html, baseUrl);
              }}
              saveGuideExpanded={state.ui.saveGuideExpanded}
              onSaveGuideExpandedChange={(v) => controller.setSaveGuideExpanded(v)}
              loadedFile={loadedFileCard}
              onClearLoadedFile={() => setStagedFileInfo(null)}
            />

            <ConfigToolbar
              title={state.result?.sourceMeta?.title || state.source?.title || null}
              textChars={state.result ? state.result.metrics.markdown.textChars : null}
              sourceCharset={state.source?.charset || null}
              contentMode={state.settings.contentMode}
              onContentModeChange={(mode) => controller.updateSettings({ contentMode: mode })}
              imageMode={state.imageMode}
              onImageModeChange={(mode) => {
                void controller.setImageMode(mode, { allowPrivate: state.allowPrivate });
              }}
              imageDownload={{
                running: state.imageDownload.running,
                done: state.imageDownload.done,
                total: state.imageDownload.total,
              }}
              failedImageCount={failedImageCount}
              hasImageAssets={state.imageAssets.length > 0}
              onCancelImageDownload={() => controller.cancelImageBatch()}
              onOpenImageDetails={() => setShowImageDetails(true)}
              includeSelector={state.settings.includeSelector}
              onUnlockSelection={() => {
                void controller.unlockSelection();
              }}
              metadataStyle={state.settings.metadataStyle}
              onMetadataStyleChange={(metadataStyle) => controller.updateSettings({ metadataStyle })}
              preset={state.settings.preset}
              onOpenDrawer={() => controller.setDrawerOpen(true)}
              onExportMain={() => startExport(state.imageMode === 'local' ? 'markdown-zip' : 'markdown')}
              onExportHtml={() => startExport('html')}
              onExportFolder={() => startExport('markdown-folder')}
              supportsFolderExport={supportsDirectoryPicker()}
              onCopyMarkdown={() => {
                void handleCopyMarkdown();
              }}
              canExport={true}
            />
          </div>
        </section>

        {state.load.isLoading && state.source ? (
          <div className="updating-strip mt-2" role="status" data-testid="updating-strip">
            <span>更新中… 正在解析/抓取并转换新输入，下方保留上一次成功的左右栏结果（尚未替换）</span>
            <button type="button" className="btn btn-sm btn-ghost ml-auto" onClick={() => controller.cancelCurrentLoad()}>
              取消
            </button>
          </div>
        ) : null}

        <div className="mt-2 flex flex-col gap-2">
          {resetNotice ? (
            <div role="status" data-testid="prefs-reset-toast" className="alert alert-info">
              <div className="alert-body">{resetNotice}</div>
              <button type="button" className="close-x" aria-label="关闭重置提示" onClick={onDismissResetNotice}>
                ×
              </button>
            </div>
          ) : null}

          <WarningSummary
            warnings={state.warnings}
            backendOnline={state.load.backendOnline}
            onDismiss={(key) => controller.dismissNotice(key)}
            onQualityAction={(action) => {
              void controller.dispatchQualityAction(action);
            }}
            onRecoveryAction={(key) => controller.dispatchRecoveryAction(key)}
            onRecheckHealth={() => {
              void controller.recheckHealth();
            }}
            imageCancelledMessage={state.imageDownload.cancelled ? state.imageDownload.message : null}
            onRetryIncompleteImages={() => {
              void controller.retryIncompleteImages();
            }}
          />

          {exportError ? (
            <div className="alert alert-error" role="alert" data-testid="export-error-banner">
              <div className="alert-body">
                <span className="alert-title">导出提示</span>
                {exportError}
              </div>
              <button type="button" className="close-x" aria-label="关闭导出错误提示" onClick={() => setExportError(null)}>
                ×
              </button>
            </div>
          ) : null}
        </div>
      </div>

      <main className="workspace-main" aria-label="转换工作区" ref={mainRef}>
        {state.result ? (
          <section className="compare-workspace" data-testid="compare-workspace" aria-label="左右对比工作区">
            <MetricsStrip
              metrics={state.result.metrics}
              contentMode={state.settings.contentMode}
              hasLock={Boolean(state.settings.includeSelector)}
              onQualityAction={(action) => {
                void controller.dispatchQualityAction(action);
              }}
              onSwitchContentMode={(mode) => controller.updateSettings({ contentMode: mode })}
              onAdjustSettings={() => controller.setDrawerOpen(true)}
            />

            <SplitPane
              splitRatio={state.ui.splitRatio}
              onSplitRatioChange={(r) => controller.setSplitRatio(r)}
              left={
                <LeftPanel
                  leftView={state.ui.leftView}
                  onLeftViewChange={(v) => controller.setLeftView(v)}
                  onlyInScope={state.ui.onlyInScope}
                  onOnlyInScopeChange={(v) => controller.setOnlyInScope(v)}
                  markRemoved={state.ui.markRemoved}
                  onMarkRemovedChange={(v) => controller.setMarkRemoved(v)}
                  pointSelectActive={state.pointSelect.active}
                  onTogglePointSelect={(active) => controller.togglePointSelect(active)}
                  contentMode={state.settings.contentMode}
                  customCssSelectors={state.settings.customCssSelectors}
                  pickedExcludeStack={state.settings.pickedExcludeStack}
                  includeSelector={state.settings.includeSelector}
                  includeTargetUid={state.settings.includeTargetUid}
                  removedRegions={state.result?.removedRegions || []}
                  convertedSourceHtml={state.convertedSourceHtml || state.source?.html || ''}
                  originalHtmlWithUids={state.sourcePreviewHtml || state.source?.html || ''}
                  baseUrl={state.source?.baseUrl || ''}
                  resources={state.source?.resources}
                  docId={state.source?.documentId}
                  modeEpoch={state.pointSelect.modeEpoch}
                  isLoading={state.load.isRecomputing}
                  syncScroll={state.ui.syncScroll}
                  onSyncScrollChange={(v) => controller.setSyncScroll(v)}
                  onEqualSplit={() => controller.setSplitRatio(0.5)}
                  onRemoveExcludeSelector={(selector) => {
                    if (selector) void controller.removePointExcludeAt({ selector });
                  }}
                  onOpenCssSettings={handleOpenCssSettings}
                  pointDraftBanner={
                    state.pointSelect.pendingPointDraft && state.confirmDialog?.type === 'point-commit'
                      ? '点选变更已暂存：待确认后应用，取消保持原样'
                      : null
                  }
                  renderInPreviewHost={({ iframe, host }) =>
                    state.pointSelect.active ? (
                      <PickerOverlay
                        active={state.pointSelect.active}
                        subMode={state.pointSelect.subMode}
                        onSubModeChange={(m) => controller.setPointSubMode(m)}
                        leftView={state.ui.leftView}
                        onLeftViewChange={(v) => controller.setLeftView(v)}
                        iframe={iframe}
                        container={host}
                        sandbox={iframe.getAttribute('sandbox') || ''}
                        includeSelector={state.settings.includeSelector}
                        includeTargetUid={state.settings.includeTargetUid}
                        pickedExcludeStack={state.settings.pickedExcludeStack}
                        onlyInScope={state.ui.onlyInScope}
                        savedOnlyInScope={state.pointSelect.savedOnlyInScope}
                        keyDeps={state.pointSelect.modeEpoch}
                        onCommitDraft={(draft) => {
                          void controller.requestPointCommit(draft);
                        }}
                        onUndoExclude={() => {
                          void controller.undoPointExclude();
                        }}
                        onResetAll={() => {
                          void controller.resetPointAll();
                        }}
                        onRemoveExcludeAt={(index) => {
                          void controller.removePointExcludeAt(index);
                        }}
                        onExit={() => controller.togglePointSelect(false)}
                        onRestoreOnlyInScope={(v) => {
                          if (state.ui.onlyInScope !== v) controller.setOnlyInScope(v);
                        }}
                      />
                    ) : null
                  }
                />
              }
              right={
                <RightPanel
                  markdown={currentMarkdown}
                  isDirty={Boolean(state.result?.isDirty)}
                  rightView={state.ui.rightView}
                  onRightViewChange={(v) => controller.setRightView(v)}
                  onMarkdownChange={(next) => controller.editMarkdown(next)}
                  onResetMarkdown={() => controller.resetMarkdown()}
                  imageAssets={state.imageAssets}
                  hasManualBackup={state.manualBackup !== null}
                  onRestoreManualBackup={() => controller.restoreManualBackup()}
                />
              }
            />
          </section>
        ) : (
          <EmptyGuide
            samples={BUILTIN_SAMPLES}
            onSelectSample={(sample: SampleDefinition) => {
              void controller.loadSample(sample);
            }}
            onSwitchInputTab={(tab) => controller.switchInputTab(tab)}
          />
        )}
      </main>

      <AdvancedDrawer
        open={state.ui.drawerOpen}
        onClose={() => controller.setDrawerOpen(false)}
        settings={state.settings}
        onChange={(patch) => controller.updateSettings(patch)}
        onResetDefaults={handleResetDefaults}
        isRecomputing={state.load.isRecomputing}
      />

      <ExportDialogs
        confirm={
          confirmExport
            ? {
                open: true,
                format: confirmExport.format,
                defaultFileName: confirmExport.defaultBase,
                imageMode: state.imageMode,
                metadataStyle: state.settings.metadataStyle,
                onConfirm: (res) => {
                  const format = confirmExport.format;
                  setConfirmExport(null);
                  void executeExport(format, res.fileName, res.inlineImages);
                },
                onCancel: () => setConfirmExport(null),
              }
            : null
        }
        downloading={
          downloadingBranch
            ? {
                open: true,
                done: state.imageDownload.done,
                total: state.imageDownload.total,
                onWait: () => {
                  waitExportRef.current = { format: downloadingBranch.format, defaultBase: downloadingBranch.defaultBase };
                  setDownloadingBranch(null);
                  setGeneralToast('等待图片下载完成后将自动打开导出确认');
                },
                onExportPartial: () => {
                  const branch = downloadingBranch;
                  setDownloadingBranch(null);
                  setConfirmExport({ format: branch.format, defaultBase: branch.defaultBase });
                },
                onClose: () => setDownloadingBranch(null),
              }
            : null
        }
        overwrite={
          overwritePrompt
            ? {
                open: true,
                fileName: overwritePrompt.fileName,
                onConfirm: () => {
                  const prompt = overwritePrompt;
                  setOverwritePrompt(null);
                  prompt.resolve(true);
                },
                onCancel: () => {
                  const prompt = overwritePrompt;
                  setOverwritePrompt(null);
                  prompt.resolve(false);
                },
              }
            : null
        }
        summary={summaryToast ? { summary: summaryToast.summary, extraMessage: summaryToast.extraMessage } : null}
        onDismissSummary={() => setSummaryToast(null)}
      />

      {showImageDetails ? (
        <ImageFailurePanel
          assets={state.imageAssets}
          removedCountNotice={state.imageDownload.removedCount}
          onRetryFailed={() => {
            void controller.retryFailedImages();
          }}
          onRemoveFailed={(subset) => {
            const n = subset.length;
            controller.removeFailedImages();
            return n;
          }}
          onClose={() => setShowImageDetails(false)}
        />
      ) : null}

      {samplePickerOpen ? (
        <div className="modal-backdrop" data-testid="sample-picker-backdrop">
          <div className="proto-modal proto-modal-wide" role="dialog" aria-modal="true" aria-labelledby="sample-picker-title">
            <div className="dialog-header">
              <h3 id="sample-picker-title">选择内置示例一键体验（零网络）</h3>
              <button type="button" className="btn btn-ghost btn-sm" aria-label="关闭示例选择" onClick={() => setSamplePickerOpen(false)}>
                ×
              </button>
            </div>
            <div className="dialog-body">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {BUILTIN_SAMPLES.map((sample) => (
                  <button
                    key={sample.id}
                    type="button"
                    className="help-card text-left"
                    data-modal-sample-id={sample.id}
                    onClick={() => {
                      setSamplePickerOpen(false);
                      void controller.loadSample(sample);
                    }}
                  >
                    <strong className="block text-sm text-slate-900">{sample.title}</strong>
                    <span className="mt-1 block text-xs text-slate-500">{sample.description}</span>
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      ) : null}

      {helpModalOpen ? (
        <div className="modal-backdrop" data-testid="help-modal-backdrop">
          <div className="proto-modal proto-modal-wide" role="dialog" aria-modal="true" aria-labelledby="help-modal-title">
            <div className="dialog-header">
              <h3 id="help-modal-title">Web2MD 使用帮助</h3>
              <button type="button" className="btn btn-ghost btn-sm" aria-label="关闭帮助" onClick={() => setHelpModalOpen(false)}>
                ×
              </button>
            </div>
            <div className="dialog-body">
              <div className="help-grid">
                <div className="help-card">
                  <h4>三种输入怎么选</h4>
                  <p>URL 链接适合公开网页；网页文件支持浏览器 Ctrl+S 另存的 .mhtml / .zip（绕过登录墙与脚本空壳最完整）；粘贴 HTML 纯本地转换，断网或后端离线也可用。</p>
                </div>
                <div className="help-card">
                  <h4>三档正文模式</h4>
                  <p>智能正文（默认）提取文章主体；全文去噪保留多栏正文并去导航/广告；原始全文不裁正文范围，但仍清隐藏重复与弹窗。</p>
                </div>
                <div className="help-card">
                  <h4>三色标记怎么看</h4>
                  <p>原色＝进入转换；浅灰＝自动去噪或手输 CSS 忽略（点击只看原因，不改内容）；红斜纹＝点选排除（点红标或标签 × 恢复）。</p>
                </div>
                <div className="help-card">
                  <h4>快捷键一览</h4>
                  <p>Enter 在 URL 框直接解析；Esc 退出点选 / 关闭弹窗或抽屉；点选时 ↑ ↓ 调整选择粒度（上限 body）。</p>
                </div>
                <div className="help-card">
                  <h4>MHTML 与图片内嵌</h4>
                  <p>MHTML 是浏览器把网页连同样式图片打包成单文件的格式。导出单 .html 时可选内嵌 Base64 图片离线查看；Frontmatter 不会进入正文渲染。</p>
                </div>
                <div className="help-card">
                  <h4>安全与隐私边界</h4>
                  <p>预览 iframe 沙箱永不执行任何脚本、结构层去链接自导航；内网抓取默认关闭且授权仅当次有效；网页正文与选择器不写入本地存储。</p>
                </div>
              </div>
            </div>
            <div className="dialog-footer">
              <button type="button" className="btn btn-primary" onClick={() => setHelpModalOpen(false)}>
                知道了
              </button>
            </div>
          </div>
        </div>
      ) : null}

      {copyFallbackText !== null ? (
        <div className="modal-backdrop" data-testid="copy-fallback-backdrop">
          <div className="proto-modal proto-modal-wide" role="dialog" aria-modal="true" aria-labelledby="copy-fallback-title">
            <div className="dialog-header">
              <h3 id="copy-fallback-title">手动复制 Markdown</h3>
              <button type="button" className="btn btn-ghost btn-sm" aria-label="关闭手动复制" onClick={() => setCopyFallbackText(null)}>
                ×
              </button>
            </div>
            <div className="dialog-body">
              <p className="mt-0 text-xs text-amber-700">浏览器拒绝自动剪贴板写入权限，下方文本框已全选，请按 Ctrl+C（Mac 为 ⌘+C）复制。</p>
              <textarea
                className="field-textarea font-mono text-xs"
                readOnly
                rows={12}
                value={copyFallbackText}
                aria-label="待手动复制的 Markdown 全文"
                ref={(el) => {
                  if (el) {
                    el.focus();
                    el.select();
                  }
                }}
              />
            </div>
            <div className="dialog-footer">
              <button type="button" className="btn btn-primary" onClick={() => setCopyFallbackText(null)}>
                关闭
              </button>
            </div>
          </div>
        </div>
      ) : null}

      {generalToast ? (
        <div className="proto-toast" role="status" data-testid="workbench-toast" onClick={() => setGeneralToast(null)}>
          {generalToast}
        </div>
      ) : null}

      <ConfirmDialogView state={state} controller={controller} />
    </div>
  );
}

export function WorkbenchPage(props?: { api?: ApiAdapter }) {
  const { state, controller, resetNotice, dismissResetNotice } = useSession();
  return (
    <WorkbenchView
      state={state}
      controller={controller}
      resetNotice={resetNotice}
      onDismissResetNotice={dismissResetNotice}
      api={props?.api}
    />
  );
}
