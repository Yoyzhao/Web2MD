import { useEffect, useState } from 'react';
import type { ContentMode } from '../types/models';
import type { SessionController } from '../state/sessionController';
import { useSession } from '../state/sessionContext';
import type { SessionState } from '../state/sessionReducer';
import { BUILTIN_SAMPLES } from '../core/samples';
import { UrlInputPanel } from '../components/input/UrlInputPanel';
import { HealthBadge } from '../components/feedback/HealthBadge';
import { AlertStack } from '../components/feedback/AlertStack';
import { LeftPanel } from '../components/compare/LeftPanel';
import { RightPanel } from '../components/compare/RightPanel';

export interface WorkbenchViewProps {
  state: SessionState;
  controller: SessionController;
  resetNotice?: string | null;
  onDismissResetNotice?: () => void;
}

const CONTENT_MODE_TABS: { mode: ContentMode; label: string }[] = [
  { mode: 'smart', label: '智能正文' },
  { mode: 'denoised-full', label: '全文去噪' },
  { mode: 'raw-full', label: '原始全文' },
];

const INPUT_TABS: { tab: 'url' | 'file' | 'paste'; label: string }[] = [
  { tab: 'url', label: 'URL 链接' },
  { tab: 'file', label: '网页文件' },
  { tab: 'paste', label: '粘贴 HTML' },
];

function PastePanel(props: { controller: SessionController; isLoading: boolean }) {
  const { controller, isLoading } = props;
  const [html, setHtml] = useState('');
  const [baseUrl, setBaseUrl] = useState('');

  return (
    <div className="flex flex-col gap-2" data-testid="paste-input-panel">
      <label htmlFor="paste-html-input" className="text-xs font-medium text-slate-700">
        粘贴网页 HTML 源码或片段（纯前端本地转换，后端离线也可用）
      </label>
      <textarea
        id="paste-html-input"
        aria-label="粘贴 HTML 源码"
        rows={5}
        value={html}
        onChange={(e) => setHtml(e.target.value)}
        placeholder="<article><h1>标题</h1><p>正文内容</p></article>"
        className="w-full rounded-md border border-slate-300 bg-white p-2.5 font-mono text-xs text-slate-900 outline-none focus:border-indigo-500"
      />
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
        <input
          id="paste-base-url"
          type="text"
          aria-label="可选基准 URL"
          value={baseUrl}
          onChange={(e) => setBaseUrl(e.target.value)}
          placeholder="可选：原始网页 http(s) 基准 URL（用于相对链接绝对化）"
          className="h-9 flex-1 rounded-md border border-slate-300 bg-white px-2.5 text-xs text-slate-800 outline-none focus:border-indigo-500"
        />
        <button
          type="button"
          id="paste-submit-btn"
          data-testid="paste-submit-button"
          onClick={() => {
            void controller.submitPaste(html, baseUrl);
          }}
          disabled={isLoading}
          className={`h-9 shrink-0 rounded-md px-4 text-sm font-semibold ${isLoading ? 'cursor-not-allowed bg-slate-200 text-slate-500' : 'bg-indigo-600 text-white hover:bg-indigo-700'}`}
        >
          转换粘贴 HTML
        </button>
      </div>
    </div>
  );
}

function ConfirmDialogView(props: { state: SessionState; controller: SessionController }) {
  const { state, controller } = props;
  const dialog = state.confirmDialog;

  useEffect(() => {
    if (!dialog) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        controller.cancelDirtyConfirm();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [dialog, controller]);

  if (!dialog) return null;

  const confirmLabel =
    dialog.type === 'plain-text-paste'
      ? '仍按纯文本段落转换'
      : dialog.type === 'remove-failed-images'
        ? '确认移除'
        : '覆盖重转并保留副本';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/30 p-4" data-testid="confirm-dialog-backdrop">
      <div role="dialog" aria-modal="true" aria-labelledby="confirm-dialog-title" className="w-full max-w-md rounded-lg border border-slate-200 bg-white p-5 shadow-lg">
        <h3 id="confirm-dialog-title" className="m-0 border-l-4 border-indigo-600 pl-3 text-base font-bold text-slate-900">
          {dialog.title}
        </h3>
        <p className="mt-3 mb-0 text-sm leading-relaxed text-slate-600">{dialog.message}</p>
        {dialog.type === 'point-commit' && state.pointSelect.pendingPointDraft ? (
          <p className="mt-2 mb-0 rounded bg-amber-50 px-2.5 py-1.5 text-xs text-amber-800" data-testid="point-draft-banner">
            待确认后应用，取消保持原样（锁定：{state.pointSelect.pendingPointDraft.includeSelector || '无'}）
          </p>
        ) : null}
        <div className="mt-5 flex justify-end gap-2">
          <button
            type="button"
            data-role="confirm-dialog-cancel"
            onClick={() => controller.cancelDirtyConfirm()}
            className="rounded-md border border-slate-300 bg-white px-3.5 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            取消
          </button>
          <button
            type="button"
            data-role="confirm-dialog-confirm"
            onClick={() => {
              void controller.confirmDirtyReconvert();
            }}
            className="rounded-md bg-indigo-600 px-3.5 py-1.5 text-sm font-semibold text-white hover:bg-indigo-700"
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}

/**
 * 最小 URL 工作台纯视图（T-021）：所有事件只调 controller 方法，不直接改 SessionState。
 */
export function WorkbenchView(props: WorkbenchViewProps) {
  const { state, controller, resetNotice, onDismissResetNotice } = props;
  const hasResult = Boolean(state.result);
  const currentMarkdown = state.result?.markdown ?? '';

  return (
    <div className="min-h-screen bg-[#f6f7f9] text-slate-900" data-testid="workbench-root">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-[1600px] flex-wrap items-center justify-between gap-3 px-4 py-3">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-md bg-indigo-600 font-mono text-sm font-bold text-white">M↓</div>
            <div>
              <h1 className="m-0 text-[19px] font-bold tracking-tight text-slate-900">Web2MD</h1>
              <p className="m-0 text-xs text-slate-500">网页转 Markdown 对比工具 · URL 切片最小工作台</p>
            </div>
          </div>
          <HealthBadge
            online={state.load.backendOnline}
            onRecheck={() => {
              void controller.recheckHealth();
            }}
          />
        </div>
      </header>

      <main className="mx-auto flex max-w-[1600px] flex-col gap-3 px-4 py-4">
        {resetNotice ? (
          <div
            role="status"
            data-testid="prefs-reset-toast"
            className="flex items-center justify-between rounded-md border border-indigo-200 bg-indigo-50 px-3 py-2 text-xs font-medium text-indigo-800"
          >
            <span>{resetNotice}</span>
            <button type="button" onClick={onDismissResetNotice} aria-label="关闭重置提示" className="px-1.5 text-indigo-600">
              ×
            </button>
          </div>
        ) : null}

        <AlertStack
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

        {/* 统一命令台：三输入 Tab + 内容输入 + 基础工具区 */}
        <section className="rounded-lg border border-slate-200 bg-white" aria-label="输入与转换参数命令台">
          <div className="flex items-end justify-between border-b border-slate-200 px-3 pt-2" role="tablist" aria-label="输入方式">
            <div className="flex gap-1">
              {INPUT_TABS.map((t, idx) => {
                const selected = state.ui.inputTab === t.tab;
                return (
                  <button
                    key={t.tab}
                    type="button"
                    role="tab"
                    aria-selected={selected}
                    data-input-tab={t.tab}
                    onClick={() => controller.switchInputTab(t.tab)}
                    className={`rounded-t-md border-b-2 px-4 py-2 text-[14px] font-medium ${selected ? 'border-indigo-600 bg-white text-indigo-700' : 'border-transparent text-slate-600 hover:text-slate-800'}`}
                  >
                    <span className="mr-1.5 font-mono text-xs text-slate-400">0{idx + 1}</span>
                    {t.label}
                  </button>
                );
              })}
            </div>
            <span className="pb-2 text-xs text-slate-400">
              {state.ui.inputTab === 'url' ? '安全静态抓取 · 默认不访问内网' : state.ui.inputTab === 'file' ? '本地网页文件解析' : '纯前端本地转换 · 后端离线也可用'}
            </span>
          </div>

          <div className="p-4" role="tabpanel">
            {state.ui.inputTab === 'url' ? (
              <UrlInputPanel
                isLoading={state.load.isLoading}
                allowPrivate={state.allowPrivate}
                onAllowPrivateChange={(v) => controller.setAllowPrivate(v)}
                onSubmit={(url, cs, ap) => {
                  void controller.submitUrl(url, cs, { allowPrivate: ap });
                }}
                onCancel={() => controller.cancelCurrentLoad()}
                backendOnline={state.load.backendOnline}
              />
            ) : null}

            {state.ui.inputTab === 'file' ? (
              <div className="rounded-md border border-dashed border-slate-300 bg-slate-50 p-4 text-sm text-slate-600" data-testid="file-panel-placeholder">
                <p className="m-0 font-medium text-slate-800">文件导入完整功能将在后续任务接入</p>
                <p className="mt-1 mb-3 text-xs text-slate-500">
                  当前为 URL 切片最小工作台壳过渡占位；完整拖拽/多格式文件面板将在任务 T-028 接入（归属 5C 阶段）。
                </p>
                <details id="save-guide-box" open={state.ui.saveGuideExpanded} className="rounded border border-slate-200 bg-white p-2.5 text-xs">
                  <summary className="cursor-pointer font-semibold text-slate-700">浏览器另存指引（登录墙 / SPA 动态页 / 防盗链场景）</summary>
                  <p className="mt-2 mb-0 leading-relaxed text-slate-600">
                    在浏览器中打开目标网页并等待渲染完成后按 Ctrl+S（Mac 为 ⌘+S），选择「网页，全部」保存为文件夹压缩包（ZIP）或「网页，单个文件」（MHTML），后续任务接入后可直接拖入转换。
                  </p>
                </details>
              </div>
            ) : null}

            {state.ui.inputTab === 'paste' ? <PastePanel controller={controller} isLoading={state.load.isLoading} /> : null}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 bg-slate-50/70 px-4 py-2.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-medium text-slate-500">内容模式</span>
              <div className="inline-flex rounded-md border border-slate-200 bg-white p-0.5" role="group" aria-label="内容模式三档">
                {CONTENT_MODE_TABS.map((m) => (
                  <button
                    key={m.mode}
                    type="button"
                    data-content-mode={m.mode}
                    aria-pressed={state.settings.contentMode === m.mode}
                    onClick={() => controller.updateSettings({ contentMode: m.mode })}
                    className={`rounded px-3 py-1 text-[13px] ${state.settings.contentMode === m.mode ? 'bg-indigo-600 font-semibold text-white' : 'text-slate-700 hover:bg-slate-100'}`}
                  >
                    {m.label}
                  </button>
                ))}
              </div>

              {state.settings.includeSelector ? (
                <span className="inline-flex items-center gap-1.5 rounded-md border border-indigo-200 bg-indigo-50 px-2 py-1 text-xs text-indigo-800" data-testid="lock-badge">
                  <span>已锁定选取：{state.settings.includeSelector}</span>
                  <button
                    type="button"
                    data-role="unlock-selection"
                    onClick={() => {
                      void controller.unlockSelection();
                    }}
                    className="rounded bg-white px-1.5 py-0.5 text-[11px] font-semibold text-indigo-700 ring-1 ring-indigo-200"
                  >
                    解除锁定
                  </button>
                </span>
              ) : null}
            </div>

            <div className="flex flex-wrap items-center gap-3 text-xs text-slate-600">
              <div className="inline-flex items-center gap-1.5" role="group" aria-label="图片处理模式">
                <span className="text-slate-500">图片</span>
                <button
                  type="button"
                  data-image-mode="online"
                  aria-pressed={state.imageMode === 'online'}
                  onClick={() => {
                    void controller.setImageMode('online');
                  }}
                  className={`rounded border px-2 py-0.5 ${state.imageMode === 'online' ? 'border-indigo-500 bg-indigo-50 font-medium text-indigo-700' : 'border-slate-200 bg-white'}`}
                >
                  在线链接
                </button>
                <button
                  type="button"
                  data-image-mode="local"
                  aria-pressed={state.imageMode === 'local'}
                  onClick={() => {
                    void controller.setImageMode('local');
                  }}
                  className={`rounded border px-2 py-0.5 ${state.imageMode === 'local' ? 'border-indigo-500 bg-indigo-50 font-medium text-indigo-700' : 'border-slate-200 bg-white'}`}
                >
                  本地下载
                </button>
                {state.imageDownload.running ? (
                  <span className="inline-flex items-center gap-1.5 text-indigo-700" data-testid="image-download-progress">
                    正在下载 {state.imageDownload.done}/{state.imageDownload.total}
                    <button type="button" onClick={() => controller.cancelImageBatch()} className="font-semibold text-amber-700 underline">
                      取消
                    </button>
                  </span>
                ) : null}
              </div>

              {state.result ? (
                <div className="font-mono text-[11px] text-slate-500" data-testid="metrics-mini-strip" data-total-ms={state.result.metrics.totalMs}>
                  漏斗：原文 字{state.result.metrics.original.textChars}/图{state.result.metrics.original.images}/表{state.result.metrics.original.tables}
                  {' → '}
                  转换源 字{state.result.metrics.source.textChars}/图{state.result.metrics.source.images}/表{state.result.metrics.source.tables}
                  {' → '}
                  Markdown 字{state.result.metrics.markdown.textChars}/图{state.result.metrics.markdown.images}/表{state.result.metrics.markdown.tables}
                  （本地耗时 {Math.round(state.result.metrics.totalMs)}ms）
                </div>
              ) : null}
            </div>
          </div>
        </section>

        {hasResult ? (
          <div className="grid grid-cols-1 items-start gap-4 xl:grid-cols-2" data-testid="compare-workspace">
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
              convertedSourceHtml={state.convertedSourceHtml || state.source?.html || ''}
              originalHtmlWithUids={state.sourcePreviewHtml || state.source?.html || ''}
              baseUrl={state.source?.baseUrl || ''}
              resources={state.source?.resources}
              docId={state.source?.documentId}
              modeEpoch={state.pointSelect.modeEpoch}
              isLoading={state.load.isLoading}
            />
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
          </div>
        ) : (
          <section className="rounded-lg border border-slate-200 bg-white p-6" aria-label="开始转换引导" data-testid="empty-sample-guide">
            <p className="m-0 text-sm font-medium text-slate-700">输入 URL 点击「解析并转换」，或切换「粘贴 HTML」直接转换；也可以点击下面任一内置示例零网络一键体验：</p>
            <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
              {BUILTIN_SAMPLES.map((sample) => (
                <button
                  key={sample.id}
                  type="button"
                  data-sample-id={sample.id}
                  onClick={() => {
                    void controller.loadSample(sample);
                  }}
                  className="flex flex-col rounded-lg border border-slate-200 bg-slate-50 p-3 text-left hover:border-indigo-300 hover:bg-indigo-50/40"
                >
                  <span className="text-sm font-semibold text-slate-900">{sample.title}</span>
                  <span className="mt-1 text-xs leading-relaxed text-slate-500">{sample.description}</span>
                </button>
              ))}
            </div>
          </section>
        )}
      </main>

      <ConfirmDialogView state={state} controller={controller} />
    </div>
  );
}

/**
 * 默认工作台入口：从 SessionContext 读取真实 state 与 controller。
 */
export function WorkbenchPage() {
  const { state, controller, resetNotice, dismissResetNotice } = useSession();
  return <WorkbenchView state={state} controller={controller} resetNotice={resetNotice} onDismissResetNotice={dismissResetNotice} />;
}
