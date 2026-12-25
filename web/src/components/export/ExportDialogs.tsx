import { useEffect, useRef, useState } from 'react';
import type { FormEvent } from 'react';
import { sanitizeFileBaseName } from '../../core/export/fileName';
import type { ExportImageSummary } from '../../core/export/exportHtml';
import type { MetadataStyle } from '../../types/models';

export interface ExportConfirmResult {
  fileName: string;
  inlineImages: boolean;
}

export interface ExportConfirmDialogProps {
  open: boolean;
  format: 'markdown' | 'markdown-zip' | 'html' | 'markdown-folder';
  defaultFileName: string;
  imageMode: 'online' | 'local';
  metadataStyle?: MetadataStyle;
  sessionCustomName?: string | null;
  onConfirm: (result: ExportConfirmResult) => void;
  onCancel: () => void;
}

export interface DownloadingExportDialogProps {
  open: boolean;
  done: number;
  total: number;
  onWait: () => void;
  onExportPartial: () => void;
  onClose?: () => void;
}

export interface OverwriteConfirmDialogProps {
  open: boolean;
  fileName?: string;
  onConfirm: () => void;
  onCancel: () => void;
}

export interface ExportDialogsProps {
  confirm?: ExportConfirmDialogProps | null;
  downloading?: DownloadingExportDialogProps | null;
  overwrite?: OverwriteConfirmDialogProps | null;
  summary?: { summary: ExportImageSummary; extraMessage?: string } | null;
  onDismissSummary?: () => void;
}

function formatBytesLabel(bytes: number): string {
  if (bytes >= 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  if (bytes >= 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${bytes} B`;
}

/**
 * 严格按契约 imageSummary 5 键数值生成导出完成摘要文案。
 */
export function buildImageSummaryText(summary: ExportImageSummary): string {
  const parts: string[] = [];
  if (summary.embedded > 0 || summary.keptOnline > 0 || summary.localReady === 0) {
    parts.push(`已内嵌 ${summary.embedded} 张图片，${summary.keptOnline} 张保留在线链接`);
  }
  if (summary.localReady > 0) {
    parts.push(`本地就绪图片 ${summary.localReady} 张（引用本地文件）`);
  }
  if (summary.inlinedBytes > 0) {
    parts.push(`内嵌解码字节 ${formatBytesLabel(summary.inlinedBytes)}`);
  }
  if (summary.removed > 0) {
    parts.push(`已移除 ${summary.removed} 条失效图片引用（无在线源可回退）`);
  }
  return parts.join('；') || '导出完成';
}

export function ExportConfirmDialog(props: ExportConfirmDialogProps) {
  const { open, format, defaultFileName, imageMode, metadataStyle = 'frontmatter', sessionCustomName, onConfirm, onCancel } = props;
  const sessionMemoryRef = useRef<string | null>(sessionCustomName || null);
  const [nameInput, setNameInput] = useState('');
  const [inlineImages, setInlineImages] = useState(false);

  useEffect(() => {
    if (open) {
      const remembered = sessionCustomName || sessionMemoryRef.current;
      setNameInput(remembered || sanitizeFileBaseName(defaultFileName));
      setInlineImages(false);
    }
  }, [open, defaultFileName, sessionCustomName]);

  if (!open) return null;

  const formatBadgeLabel =
    format === 'html'
      ? '单 HTML .html'
      : format === 'markdown-zip'
        ? '离线 Markdown 包 .zip'
        : format === 'markdown-folder'
          ? '保存到本地文件夹'
          : 'Markdown .md';

  const metaLabel = metadataStyle === 'frontmatter' ? 'YAML Frontmatter' : metadataStyle === 'quote' ? '文首引用块' : '不附加出处';

  function submit(e: FormEvent) {
    e.preventDefault();
    const safeBase = sanitizeFileBaseName(nameInput);
    const defaultBase = sanitizeFileBaseName(defaultFileName);
    if (safeBase !== defaultBase) sessionMemoryRef.current = safeBase;
    onConfirm({
      fileName: safeBase,
      inlineImages: format === 'html' && imageMode === 'online' ? inlineImages : false,
    });
  }

  return (
    <div className="modal-backdrop" data-testid="export-dialog-backdrop">
      <div className="proto-modal" role="dialog" aria-modal="true" aria-labelledby="export-dialog-title" data-testid="export-confirm-dialog">
        <div className="dialog-header">
          <h3 id="export-dialog-title">确认导出文件</h3>
          <span className="badge badge-brand">{formatBadgeLabel}</span>
        </div>
        <form onSubmit={submit} className="flex flex-col">
          <div className="dialog-body">
            <label className="label" htmlFor="export-filename">
              文件名（自动清洗非法字符，并记忆本次会话选择）
            </label>
            <input
              className="field-input"
              id="export-filename"
              type="text"
              value={nameInput}
              onChange={(e) => setNameInput(e.target.value)}
              autoFocus
            />

            {format === 'html' && imageMode === 'online' ? (
              <div className="mt-3.5" data-testid="export-html-options">
                <span className="label">单 HTML 图片处理策略</span>
                <label className="checkbox-row mb-1.5 flex">
                  <input
                    type="radio"
                    name="html-img-policy"
                    value="link"
                    checked={!inlineImages}
                    onChange={() => setInlineImages(false)}
                  />
                  <span>保留图片链接（默认，文件体积更小）</span>
                </label>
                <label className="checkbox-row flex">
                  <input
                    type="radio"
                    name="html-img-policy"
                    value="base64"
                    checked={inlineImages}
                    onChange={() => setInlineImages(true)}
                  />
                  <span>内嵌图片（Base64，单文件离线可看）</span>
                </label>
              </div>
            ) : null}

            <div className="export-summary-box">
              <div>
                编码与换行：<strong>UTF-8 无 BOM · LF</strong>
              </div>
              <div>图片模式：{imageMode === 'local' ? '本地下载（导出前自动执行存活终检，杜绝本地死链）' : '在线链接（保留原图地址）'}</div>
              <div>文首出处：{metaLabel}（导出单 HTML 时自动剥离出处头，仅渲染正文）</div>
            </div>
          </div>
          <div className="dialog-footer">
            <button type="button" className="btn btn-ghost" data-role="export-confirm-cancel" onClick={onCancel}>
              取消
            </button>
            <button type="submit" className="btn btn-primary" data-role="export-confirm-submit">
              确认导出
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export function DownloadingExportDialog(props: DownloadingExportDialogProps) {
  const { open, done, total, onWait, onExportPartial, onClose } = props;
  if (!open) return null;
  const pct = total > 0 ? Math.min(100, Math.max(0, Math.round((done / total) * 100))) : 0;

  return (
    <div className="modal-backdrop" data-testid="downloading-dialog-backdrop">
      <div className="proto-modal" role="dialog" aria-modal="true" aria-labelledby="dl-dialog-title" data-testid="downloading-export-dialog">
        <div className="dialog-header">
          <h3 id="dl-dialog-title">图片仍在下载中</h3>
          <span className="badge badge-warning">
            {done} / {total}
          </span>
        </div>
        <div className="dialog-body">
          <div className="progress-track">
            <div className="progress-fill" style={{ width: `${pct}%` }} />
          </div>
          <p className="mt-3 mb-2">
            已完成 <strong>{done}</strong> 项，剩余 <strong>{Math.max(0, total - done)}</strong> 项正在下载中。
          </p>
          <p className="muted m-0 text-xs">
            选择「等待下载完成」将在下载结束后提示再次导出；选择「按当前已完成部分导出（未完成项保留在线链接）」立即导出当前就绪部分。
          </p>
        </div>
        <div className="dialog-footer" style={{ flexWrap: 'wrap' }}>
          {onClose ? (
            <button type="button" className="btn btn-ghost mr-auto" onClick={onClose}>
              取消
            </button>
          ) : null}
          <button type="button" className="btn btn-secondary" data-role="export-wait" onClick={onWait}>
            等待下载完成
          </button>
          <button
            type="button"
            className="btn btn-primary"
            data-role="export-partial"
            title="按当前已完成部分导出（未完成项保留在线链接）"
            onClick={onExportPartial}
          >
            按当前已完成部分导出
          </button>
        </div>
      </div>
    </div>
  );
}

export function OverwriteConfirmDialog(props: OverwriteConfirmDialogProps) {
  const { open, fileName, onConfirm, onCancel } = props;
  if (!open) return null;

  return (
    <div className="modal-backdrop" data-testid="overwrite-dialog-backdrop">
      <div className="proto-modal" role="dialog" aria-modal="true" aria-labelledby="overwrite-dialog-title" data-testid="overwrite-confirm-dialog">
        <div className="dialog-header">
          <h3 id="overwrite-dialog-title">同名文件已存在，确认覆盖？</h3>
          <span className="badge badge-warning">目录直写</span>
        </div>
        <div className="dialog-body">
          <p className="m-0">
            目标目录下已存在同名文件 <strong className="font-mono break-all">{fileName || '导出文件'}</strong>。
          </p>
          <p className="muted mt-2 mb-0 text-xs">选择「确认覆盖」将替换该文件；选择「取消覆盖」则不写入任何文件。</p>
        </div>
        <div className="dialog-footer">
          <button type="button" className="btn btn-ghost" data-role="overwrite-cancel" onClick={onCancel}>
            取消覆盖
          </button>
          <button type="button" className="btn btn-danger" data-role="overwrite-confirm" onClick={onConfirm}>
            确认覆盖
          </button>
        </div>
      </div>
    </div>
  );
}

export function ExportSummaryToast(props: { summary?: ExportImageSummary | null; extraMessage?: string; onClose?: () => void }) {
  const { summary, extraMessage, onClose } = props;
  const baseText = summary ? buildImageSummaryText(summary) : '';
  const text = [baseText, extraMessage].filter(Boolean).join('。');
  if (!text) return null;

  return (
    <div className="proto-toast" role="status" data-testid="export-summary-toast" onClick={onClose} title={onClose ? '点击关闭提示' : undefined}>
      {text}
    </div>
  );
}

/**
 * 汇总挂载导出确认、下载中分支、同名覆盖确认与完成摘要轻提示。
 */
export function ExportDialogs(props: ExportDialogsProps) {
  const { confirm = null, downloading = null, overwrite = null, summary = null, onDismissSummary } = props;
  return (
    <>
      {confirm ? <ExportConfirmDialog {...confirm} /> : null}
      {downloading ? <DownloadingExportDialog {...downloading} /> : null}
      {overwrite ? <OverwriteConfirmDialog {...overwrite} /> : null}
      {summary ? <ExportSummaryToast summary={summary.summary} extraMessage={summary.extraMessage} onClose={onDismissSummary} /> : null}
    </>
  );
}
