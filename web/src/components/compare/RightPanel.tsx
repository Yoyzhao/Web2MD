import { useMemo } from 'react';
import type { CSSProperties } from 'react';
import type { ImageAsset } from '../../types/models';
import { rightViewToDomAttr } from '../../types/models';
import { buildRightPreviewSrcdoc, renderMarkdownToSafeHtml } from '../../core/render';
import { createImagePreviewResolver } from '../../core/images/assetMap';
import { CodeEditor } from './CodeEditor';

export interface RightPanelProps {
  style?: CSSProperties;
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
 * 右栏 Markdown 面板（原型 .panel.pane-right）：Markdown 源码可编辑（dirty 徽标 + 重置/恢复手改备份），渲染预览永远 sandbox="" iframe。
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
    <section className="panel pane-right" aria-label="Markdown 右栏面板" data-testid="right-panel" style={props.style}>
      <div className="pane-top">
        <div className="pane-head-row">
          <div className="pane-title-group" style={{ flexWrap: 'wrap' }}>
            <span className="pane-idx" aria-hidden="true">
              02
            </span>
            <span className="pane-title">Markdown</span>
            {isDirty ? (
              <span data-testid="dirty-badge" className="badge badge-warning">
                已手动修改
              </span>
            ) : null}
            <button
              type="button"
              data-role="reset-markdown"
              disabled={!isDirty}
              title="重置为转换结果"
              onClick={() => onResetMarkdown?.()}
              className="btn btn-secondary btn-sm"
            >
              重置
            </button>
            {hasManualBackup && onRestoreManualBackup ? (
              <button type="button" data-role="restore-manual-backup" onClick={onRestoreManualBackup} className="btn btn-ghost btn-sm">
                恢复手改备份
              </button>
            ) : null}
          </div>

          <div className="seg-group" role="radiogroup" aria-label="右栏视图切换" data-right-view={rightViewToDomAttr(rightView)}>
            <button
              type="button"
              role="radio"
              className="seg-item"
              data-right-tab="markdown"
              data-right-view="markdown"
              aria-checked={rightView === 'markdown'}
              aria-pressed={rightView === 'markdown'}
              onClick={() => onRightViewChange?.('markdown')}
            >
              Markdown 源码
            </button>
            <button
              type="button"
              role="radio"
              className="seg-item"
              data-right-tab="preview"
              data-right-view={rightViewToDomAttr('preview')}
              aria-checked={rightView === 'preview'}
              aria-pressed={rightView === 'preview'}
              onClick={() => onRightViewChange?.('preview')}
            >
              渲染预览
            </button>
          </div>
        </div>
      </div>

      <div className="pane-body" data-testid="right-body" style={{ minHeight: 380 }}>
        {rightView === 'markdown' ? (
          <div className="editor-shell" style={{ minHeight: 380 }}>
            <CodeEditor
              value={markdown}
              language="markdown"
              readOnly={false}
              ariaLabel="Markdown 可编辑源码"
              placeholder="转换后的 Markdown 将显示在这里，可直接编辑微调"
              onChange={onMarkdownChange}
            />
          </div>
        ) : (
          <div className="render-wrap">
            <iframe
              sandbox=""
              srcDoc={previewSrcdoc}
              title="Markdown 渲染预览"
              data-testid="right-preview-iframe"
              className="preview-iframe"
              style={{ minHeight: 380 }}
            />
          </div>
        )}
      </div>
    </section>
  );
}
