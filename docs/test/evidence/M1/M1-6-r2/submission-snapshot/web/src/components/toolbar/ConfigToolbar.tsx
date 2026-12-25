import { useState } from 'react';
import type { KeyboardEvent } from 'react';
import { Copy, Download, FolderOpen, SlidersHorizontal } from 'lucide-react';
import type { ContentMode, MetadataStyle } from '../../types/models';
import { supportsDirectoryPicker } from '../../core/export/folderWrite';

export interface ConfigToolbarImageDownloadState {
  running: boolean;
  done: number;
  total: number;
}

export interface ConfigToolbarProps {
  title?: string | null;
  textChars?: number | null;
  sourceCharset?: string | null;
  contentMode: ContentMode;
  onContentModeChange: (mode: ContentMode) => void;
  imageMode: 'online' | 'local';
  onImageModeChange: (mode: 'online' | 'local') => void;
  imageDownload?: ConfigToolbarImageDownloadState;
  failedImageCount?: number;
  hasImageAssets?: boolean;
  onCancelImageDownload?: () => void;
  onOpenImageDetails?: () => void;
  includeSelector?: string;
  onUnlockSelection?: () => void;
  metadataStyle: MetadataStyle;
  onMetadataStyleChange: (style: MetadataStyle) => void;
  preset?: string;
  onOpenDrawer: () => void;
  onExportMain: () => void;
  onExportHtml: () => void;
  onExportFolder: () => void;
  supportsFolderExport?: boolean;
  onCopyMarkdown: () => void;
  canExport?: boolean;
}

const CONTENT_MODES: Array<{ mode: ContentMode; label: string; hint: string }> = [
  { mode: 'smart', label: '智能正文', hint: '智能提取主体去广告' },
  { mode: 'denoised-full', label: '全文去噪', hint: '去噪保留正文结构' },
  { mode: 'raw-full', label: '原始全文', hint: '保留全文减少裁剪' },
];

const IMAGE_MODES: Array<{ mode: 'online' | 'local'; label: string }> = [
  { mode: 'online', label: '在线链接' },
  { mode: 'local', label: '本地下载' },
];

export function handleRadioArrowKey<T extends string>(
  e: KeyboardEvent<HTMLElement>,
  values: readonly T[],
  current: T,
  onChange: (next: T) => void,
): void {
  if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight' && e.key !== 'ArrowUp' && e.key !== 'ArrowDown') return;
  e.preventDefault();
  const idx = Math.max(0, values.indexOf(current));
  const delta = e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? -1 : 1;
  const next = values[(idx + delta + values.length) % values.length];
  onChange(next);
  const group = e.currentTarget;
  const buttons = Array.from(group.querySelectorAll<HTMLButtonElement>('button[role="radio"]:not(:disabled)'));
  const nextButton = buttons.find((b) => b.dataset.value === next) || buttons[(idx + delta + buttons.length) % buttons.length];
  nextButton?.focus();
}

/**
 * 精简配置工具栏（原型 .toolbar-strip 多格眉标分区）：来源摘要、三档正文、图片模式与进度胶囊、出处与高级设置、导出组与复制。
 */
export function ConfigToolbar(props: ConfigToolbarProps) {
  const {
    title = null,
    textChars = null,
    sourceCharset = null,
    contentMode,
    onContentModeChange,
    imageMode,
    onImageModeChange,
    imageDownload,
    failedImageCount = 0,
    hasImageAssets = false,
    onCancelImageDownload,
    onOpenImageDetails,
    includeSelector = '',
    onUnlockSelection,
    metadataStyle,
    onMetadataStyleChange,
    preset = 'default-gfm',
    onOpenDrawer,
    onExportMain,
    onExportHtml,
    onExportFolder,
    supportsFolderExport,
    onCopyMarkdown,
    canExport = true,
  } = props;

  const [helpOpen, setHelpOpen] = useState(false);
  const folderSupported = supportsFolderExport !== undefined ? supportsFolderExport : supportsDirectoryPicker();
  const activeMode = CONTENT_MODES.find((m) => m.mode === contentMode) || CONTENT_MODES[0];

  const dlDone = imageDownload?.done ?? 0;
  const dlTotal = imageDownload?.total ?? 0;
  const dlRunning = Boolean(imageDownload?.running);
  const showDlPill = imageMode === 'local' || dlRunning || dlTotal > 0 || failedImageCount > 0;

  let dlStatusText = `图片 ${dlDone}/${dlTotal}`;
  if (dlRunning) dlStatusText = `正在下载 ${dlDone}/${dlTotal}`;
  else if (failedImageCount > 0) dlStatusText = `${failedImageCount} 项失败`;

  return (
    <div className="toolbar-strip" data-testid="config-toolbar" aria-label="转换配置与导出" style={{ flexWrap: 'nowrap', overflowX: 'auto' }}>
      <div className="tb-cell tb-source">
        <div className="tb-eyebrow">当前文档</div>
        <div className="source-title-line">
          {title ? (
            <span className="source-title-text" title={title}>
              {title}
            </span>
          ) : (
            <span className="source-empty-text">尚未载入网页</span>
          )}
          {textChars !== null && textChars !== undefined ? <span className="badge badge-neutral">{textChars} 字</span> : null}
          {sourceCharset ? (
            <span className="badge badge-neutral" data-testid="source-charset-badge" title="实际用于解码的编码">
              编码 {sourceCharset}
            </span>
          ) : null}
        </div>
        <div className="mt-1">
          {includeSelector ? (
            <span className="lock-tb-badge" data-testid="lock-badge" title={includeSelector}>
              <LockIcon />
              <span className="txt">已锁定选取：{includeSelector}</span>
              <button
                type="button"
                data-role="unlock-selection"
                aria-label="解除选取锁定"
                onClick={() => onUnlockSelection?.()}
                className="btn btn-sm btn-ghost"
                style={{ minHeight: 20, padding: '0 4px', fontSize: 12 }}
              >
                ×
              </button>
            </span>
          ) : null}
        </div>
      </div>

      <div className="tb-cell">
        <div className="tb-eyebrow">
          正文范围<span className="tb-eyebrow-hint">{activeMode.hint}</span>
        </div>
        <div
          className="seg-group"
          role="radiogroup"
          aria-label="内容模式三档"
          onKeyDown={(e) =>
            handleRadioArrowKey(
              e,
              CONTENT_MODES.map((m) => m.mode),
              contentMode,
              onContentModeChange,
            )
          }
        >
          {CONTENT_MODES.map((m) => {
            const selected = contentMode === m.mode;
            return (
              <button
                key={m.mode}
                type="button"
                role="radio"
                data-value={m.mode}
                data-content-mode={m.mode}
                aria-checked={selected}
                aria-pressed={selected}
                onClick={() => onContentModeChange(m.mode)}
                className="seg-item"
              >
                {m.label}
              </button>
            );
          })}
        </div>
      </div>

      <div className="tb-cell" style={{ position: 'relative' }}>
        <div className="tb-eyebrow">
          图片处理
          <button
            type="button"
            id="image-help-btn"
            className="help-q-btn"
            aria-label="图片处理说明"
            aria-expanded={helpOpen}
            onClick={() => setHelpOpen((v) => !v)}
          >
            ?
          </button>
        </div>
        <div className="tb-inline">
          <div
            className="seg-group"
            role="radiogroup"
            aria-label="图片模式"
            onKeyDown={(e) =>
              handleRadioArrowKey(
                e,
                IMAGE_MODES.map((m) => m.mode),
                imageMode,
                onImageModeChange,
              )
            }
          >
            {IMAGE_MODES.map((m) => {
              const selected = imageMode === m.mode;
              return (
                <button
                  key={m.mode}
                  type="button"
                  role="radio"
                  data-value={m.mode}
                  data-image-mode={m.mode}
                  aria-checked={selected}
                  aria-pressed={selected}
                  onClick={() => onImageModeChange(m.mode)}
                  className="seg-item"
                >
                  {m.label}
                </button>
              );
            })}
          </div>

          {showDlPill ? (
            <div
              className={`dl-status-pill${failedImageCount > 0 ? ' has-failed' : ''}`}
              data-testid="image-download-progress"
              role="status"
              style={{ whiteSpace: 'nowrap', flexShrink: 0 }}
            >
              <span>{dlStatusText}</span>
              {dlTotal > 0 && dlRunning ? (
                <span className="text-[11px] text-slate-500">图片 {dlDone}/{dlTotal}</span>
              ) : null}
              {dlRunning ? (
                <button
                  type="button"
                  data-role="cancel-image-download"
                  onClick={() => onCancelImageDownload?.()}
                  className="btn btn-sm btn-ghost"
                  style={{ minHeight: 22, padding: '0 5px', fontSize: 11.5 }}
                >
                  取消
                </button>
              ) : null}
              {(hasImageAssets || dlTotal > 0 || failedImageCount > 0) && onOpenImageDetails ? (
                <button
                  type="button"
                  data-role="open-image-details"
                  onClick={onOpenImageDetails}
                  className="btn btn-sm btn-ghost"
                  style={{ minHeight: 22, padding: '0 5px', fontSize: 11.5 }}
                >
                  明细
                </button>
              ) : null}
            </div>
          ) : null}
        </div>

        {helpOpen ? (
          <div className="proto-popover" role="region" aria-label="图片处理模式帮助" style={{ position: 'absolute', marginTop: 6, left: 8 }}>
            <div className="popover-head">
              <strong>图片处理说明</strong>
              <button type="button" className="btn btn-sm btn-ghost" aria-label="关闭图片说明" onClick={() => setHelpOpen(false)}>
                ×
              </button>
            </div>
            <div className="popover-content text-xs leading-relaxed text-slate-600">
              <p className="m-0 mb-2">在线链接：Markdown 保留原始 http(s) 图片地址，文件轻量但离线看图依赖网络。</p>
              <p className="m-0 mb-2">本地下载：通过后端安全落盘图片并引用 images/ 相对路径，主导出变为离线 ZIP 包（导出前自动做存活终检）。</p>
              {failedImageCount > 0 ? (
                <button type="button" className="btn btn-sm btn-secondary mt-2" onClick={onOpenImageDetails}>
                  查看 {failedImageCount} 项失败明细
                </button>
              ) : null}
            </div>
          </div>
        ) : null}
      </div>

      <div className="tb-cell">
        <div className="tb-eyebrow">
          出处与参数
          {preset === 'custom' ? <span className="badge-dot ml-1 inline-block h-1.5 w-1.5 rounded-full bg-indigo-600" title="存在自定义参数" /> : null}
        </div>
        <div className="tb-inline">
          <label htmlFor="metadata-style-select" className="sr-only">
            出处样式
          </label>
          <select
            id="metadata-style-select"
            className="field-select toolbar-select"
            aria-label="出处样式"
            style={{ width: 132 }}
            value={metadataStyle}
            onChange={(e) => onMetadataStyleChange(e.target.value as MetadataStyle)}
          >
            <option value="frontmatter">Frontmatter</option>
            <option value="quote">引用块</option>
            <option value="none">不加</option>
          </select>
          <button type="button" className="btn btn-secondary" data-role="open-advanced-drawer" aria-haspopup="dialog" onClick={onOpenDrawer} style={{ padding: '0 11px' }}>
            <SlidersHorizontal className="icon" aria-hidden="true" />
            高级设置
          </button>
        </div>
      </div>

      <div className="tb-cell tb-export">
        <div className="tb-eyebrow">导出结果</div>
        <div className="tb-inline" style={{ flexWrap: 'nowrap' }}>
          <button type="button" className="btn btn-primary" data-role="export-main" disabled={!canExport} onClick={onExportMain}>
            <Download className="icon" aria-hidden="true" />
            {imageMode === 'local' ? '导出离线包 .zip' : '导出 .md'}
          </button>
          <button type="button" className="btn btn-secondary" data-role="export-html" disabled={!canExport} onClick={onExportHtml}>
            导出 .html
          </button>
          {folderSupported ? (
            <button
              type="button"
              className="btn btn-secondary"
              data-role="export-folder"
              aria-label="保存到本地文件夹"
              title="保存到本地文件夹（浏览器支持时目录直写）"
              disabled={!canExport}
              onClick={onExportFolder}
              style={{ padding: '0 11px' }}
            >
              <FolderOpen className="icon" aria-hidden="true" />
              存目录
            </button>
          ) : null}
          <button
            type="button"
            className="btn btn-ghost"
            data-role="copy-markdown"
            aria-label="复制 Markdown"
            title="复制 Markdown"
            disabled={!canExport}
            onClick={onCopyMarkdown}
          >
            <Copy className="icon" aria-hidden="true" />
            复制
          </button>
        </div>
      </div>
    </div>
  );
}

function LockIcon() {
  return (
    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" aria-hidden="true">
      <rect x="4" y="11" width="16" height="10" rx="2" />
      <path d="M8 11V7a4 4 0 0 1 8 0v4" />
    </svg>
  );
}
