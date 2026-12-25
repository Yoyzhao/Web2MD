import { useMemo } from 'react';
import type { ImageAsset } from '../../types/models';
import { rightViewToDomAttr } from '../../types/models';
import { buildRightPreviewSrcdoc, renderMarkdownToSafeHtml } from '../../core/render';
import { createImagePreviewResolver } from '../../core/images/assetMap';
import { CodeEditor } from './CodeEditor';

export interface RightPanelProps {
  markdown: string;
  isDirty: boolean;
  rightView: 'markdown' | 'preview';
  onRightViewChange?: (view: 'markdown' | 'preview') => void;
  onMarkdownChange?: (next: string) => void;
  onResetMarkdown?: () => void;
  imageAssets?: ImageAsset[];
  hasManualBackup?: boolean;
  onRestoreManualBackup?: () => void;
}

/**
 * 右栏基础面板（T-020）：Markdown 源码可编辑（dirty 徽标 + 重置），渲染预览使用永远 sandbox="" 的 iframe + srcdoc。
 */
export function RightPanel(props: RightPanelProps) {
  const {
    markdown,
    isDirty,
    rightView,
    onRightViewChange,
    onMarkdownChange,
    onResetMarkdown,
    imageAssets,
    hasManualBackup,
    onRestoreManualBackup,
  } = props;

  const rendered = useMemo(
    () =>
      renderMarkdownToSafeHtml(markdown, {
        resolveImagePreview: imageAssets ? createImagePreviewResolver(imageAssets) : undefined,
      }),
    [markdown, imageAssets],
  );

  const previewSrcdoc = useMemo(
    () => buildRightPreviewSrcdoc(rendered.html, rendered.frontmatterData),
    [rendered.html, rendered.frontmatterData],
  );

  return (
    <section className="flex min-h-[420px] flex-col rounded-lg border border-slate-200 bg-white" aria-label="Markdown 右栏面板" data-testid="right-panel">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 px-3 py-2">
        <div className="flex flex-wrap items-center gap-2">
          <span className="rounded border border-slate-300 px-1.5 py-0.5 font-mono text-[11px] text-slate-500">02</span>
          <h2 className="text-[15px] font-bold text-slate-800">Markdown</h2>
          {isDirty ? (
            <span
              data-testid="dirty-badge"
              className="inline-flex items-center rounded bg-amber-100 px-2 py-0.5 text-xs font-semibold text-amber-800 ring-1 ring-amber-300"
            >
              已手动修改
            </span>
          ) : null}
          <button
            type="button"
            data-role="reset-markdown"
            disabled={!isDirty}
            title="重置为转换结果"
            onClick={() => onResetMarkdown?.()}
            className={`rounded-md border px-2 py-0.5 text-xs ${isDirty ? 'border-slate-300 bg-white font-medium text-slate-700 hover:bg-slate-50' : 'cursor-not-allowed border-slate-200 bg-slate-50 text-slate-400'}`}
          >
            重置
          </button>
          {hasManualBackup && onRestoreManualBackup ? (
            <button
              type="button"
              data-role="restore-manual-backup"
              onClick={onRestoreManualBackup}
              className="rounded-md border border-indigo-200 bg-indigo-50 px-2 py-0.5 text-xs font-medium text-indigo-700"
            >
              恢复手改备份
            </button>
          ) : null}
        </div>

        <div className="inline-flex rounded-md border border-slate-200 bg-slate-50 p-0.5" role="group" aria-label="右栏视图切换" data-right-view={rightViewToDomAttr(rightView)}>
          <button
            type="button"
            data-right-tab="markdown"
            data-right-view="markdown"
            aria-pressed={rightView === 'markdown'}
            onClick={() => onRightViewChange?.('markdown')}
            className={`rounded px-2.5 py-1 text-[13px] ${rightView === 'markdown' ? 'bg-white font-semibold text-indigo-700 ring-1 ring-slate-200' : 'text-slate-600'}`}
          >
            Markdown 源码
          </button>
          <button
            type="button"
            data-right-tab="preview"
            data-right-view={rightViewToDomAttr('preview')}
            aria-pressed={rightView === 'preview'}
            onClick={() => onRightViewChange?.('preview')}
            className={`rounded px-2.5 py-1 text-[13px] ${rightView === 'preview' ? 'bg-white font-semibold text-indigo-700 ring-1 ring-slate-200' : 'text-slate-600'}`}
          >
            渲染预览
          </button>
        </div>
      </div>

      <div className="min-h-[380px] flex-1 bg-white p-2" data-testid="right-body">
        {rightView === 'markdown' ? (
          <CodeEditor
            value={markdown}
            language="markdown"
            readOnly={false}
            ariaLabel="Markdown 可编辑源码"
            placeholder="转换后的 Markdown 将显示在这里，可直接编辑微调"
            onChange={onMarkdownChange}
          />
        ) : (
          <iframe
            sandbox=""
            srcDoc={previewSrcdoc}
            title="Markdown 渲染预览"
            data-testid="right-preview-iframe"
            className="h-[420px] w-full rounded border border-slate-200 bg-white"
          />
        )}
      </div>
    </section>
  );
}
