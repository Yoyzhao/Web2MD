import { useEffect, useRef, useState } from 'react';
import { FileText, Upload } from 'lucide-react';
import { CHARSET_OPTIONS } from './UrlInputPanel';
import type { CharsetSelectValue } from './UrlInputPanel';

export interface LoadedFileSummary {
  fileName: string;
  byteSize: number;
  charset?: string;
  sourceType?: string;
}

export interface FileInputPanelProps {
  isLoading?: boolean;
  backendOnline?: boolean;
  saveGuideExpanded?: boolean;
  allowPrivate?: boolean;
  loadedFile?: LoadedFileSummary | null;
  selectedFile?: File | null;
  onSubmitFile: (file: File, forcedCharset: string | null, allowPrivate?: boolean) => void;
  onClearFile?: () => void;
  onSaveGuideExpandedChange?: (expanded: boolean) => void;
  onPrecheckMessage?: (message: string | null, kind?: 'info' | 'error') => void;
}

const MAX_FILE_BYTES = 20 * 1024 * 1024;
const ALLOWED_EXTENSIONS = ['.html', '.htm', '.mhtml', '.mht', '.zip'] as const;

export function validateWebFile(file: File): { ok: true } | { ok: false; reason: string } {
  const lower = file.name.toLowerCase();
  const hasAllowedExt = ALLOWED_EXTENSIONS.some((ext) => lower.endsWith(ext));
  if (!hasAllowedExt) {
    return { ok: false, reason: `文件「${file.name}」扩展名不支持，仅支持 .html/.htm/.mhtml/.mht/.zip` };
  }
  if (file.size > MAX_FILE_BYTES) {
    return { ok: false, reason: `文件「${file.name}」大小超过 20MB 上限` };
  }
  return { ok: true };
}

function formatBytes(size: number): string {
  if (size >= 1024 * 1024) return `${(size / (1024 * 1024)).toFixed(2)} MB`;
  if (size >= 1024) return `${(size / 1024).toFixed(1)} KB`;
  return `${size} B`;
}

function typeTagForFileName(fileName: string): string {
  const lower = fileName.toLowerCase();
  if (lower.endsWith('.mhtml') || lower.endsWith('.mht')) return 'MHTML';
  if (lower.endsWith('.zip')) return 'ZIP';
  return 'HTML';
}

/**
 * 网页文件导入面板：拖拽计数器防闪烁、全页拖拽遮罩、多文件取首合法并提示、扩展名/20MB 预检、
 * 编码下拉、已加载文件卡片与浏览器另存指引折叠区。
 */
export function FileInputPanel(props: FileInputPanelProps) {
  const {
    isLoading = false,
    backendOnline = true,
    saveGuideExpanded = false,
    allowPrivate = false,
    loadedFile = null,
    selectedFile,
    onSubmitFile,
    onClearFile,
    onSaveGuideExpandedChange,
    onPrecheckMessage,
  } = props;

  const [internalFile, setInternalFile] = useState<File | null>(null);
  const [charset, setCharset] = useState<CharsetSelectValue>('auto');
  const [notice, setNotice] = useState<{ text: string; kind: 'info' | 'error' } | null>(null);
  const [isDragOver, setIsDragOver] = useState(false);

  const dragCountRef = useRef(0);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const effectiveFile = selectedFile !== undefined ? selectedFile : internalFile;

  function setSelected(next: File | null) {
    if (selectedFile === undefined) setInternalFile(next);
  }

  function handleFiles(files: File[]) {
    if (files.length === 0) return;
    const firstValid = files.find((f) => validateWebFile(f).ok === true) || null;
    if (!firstValid) {
      const msg = validateWebFile(files[0]).ok === false ? (validateWebFile(files[0]) as { ok: false; reason: string }).reason : '没有可处理的网页文件';
      const full = `${msg}（仅支持 .html/.htm/.mhtml/.mht/.zip 且 ≤20MB）`;
      setNotice({ text: full, kind: 'error' });
      onPrecheckMessage?.(full, 'error');
      return;
    }

    if (files.length > 1) {
      const msg = `当前版本一次处理一个文件，已选取首个合法文件：${firstValid.name}`;
      setNotice({ text: msg, kind: 'info' });
      onPrecheckMessage?.(msg, 'info');
    } else {
      setNotice(null);
      onPrecheckMessage?.(null);
    }

    setSelected(firstValid);
    if (backendOnline === false) return;
    const forced = charset === 'auto' ? null : charset;
    onSubmitFile(firstValid, forced, allowPrivate);
  }

  const handleFilesRef = useRef(handleFiles);
  handleFilesRef.current = handleFiles;

  useEffect(() => {
    function onDragEnter(e: DragEvent) {
      if (!e.dataTransfer) return;
      e.preventDefault();
      dragCountRef.current += 1;
      setIsDragOver(true);
    }
    function onDragOver(e: DragEvent) {
      if (!e.dataTransfer) return;
      e.preventDefault();
    }
    function onDragLeave(e: DragEvent) {
      e.preventDefault();
      dragCountRef.current = Math.max(0, dragCountRef.current - 1);
      if (dragCountRef.current === 0) setIsDragOver(false);
    }
    function onDrop(e: DragEvent) {
      e.preventDefault();
      dragCountRef.current = 0;
      setIsDragOver(false);
      const files = e.dataTransfer?.files ? Array.from(e.dataTransfer.files) : [];
      if (files.length > 0) handleFilesRef.current(files);
    }

    window.addEventListener('dragenter', onDragEnter);
    window.addEventListener('dragover', onDragOver);
    window.addEventListener('dragleave', onDragLeave);
    window.addEventListener('drop', onDrop);
    return () => {
      window.removeEventListener('dragenter', onDragEnter);
      window.removeEventListener('dragover', onDragOver);
      window.removeEventListener('dragleave', onDragLeave);
      window.removeEventListener('drop', onDrop);
      dragCountRef.current = 0;
    };
  }, []);

  function submitStaged() {
    if (!effectiveFile || isLoading || backendOnline === false) return;
    const forced = charset === 'auto' ? null : charset;
    onSubmitFile(effectiveFile, forced, allowPrivate);
  }

  const cardInfo = loadedFile
    ? {
        name: loadedFile.fileName,
        sizeText: formatBytes(loadedFile.byteSize),
        charsetText:
          !loadedFile.charset || loadedFile.charset === 'auto' ? '自动识别' : loadedFile.charset,
        tag: (loadedFile.sourceType || typeTagForFileName(loadedFile.fileName)).toUpperCase(),
        statusText: loadedFile.charset && loadedFile.charset !== 'auto' ? '已载入' : '已选待解析',
      }
    : effectiveFile
      ? {
          name: effectiveFile.name,
          sizeText: formatBytes(effectiveFile.size),
          charsetText: charset === 'auto' ? '自动识别' : charset.toUpperCase(),
          tag: typeTagForFileName(effectiveFile.name),
          statusText: backendOnline === false ? '已暂存（离线未解析）' : '已选待解析',
        }
      : null;

  return (
    <div data-testid="file-input-panel">
      <input
        ref={fileInputRef}
        type="file"
        id="file-input"
        data-testid="file-input"
        accept={ALLOWED_EXTENSIONS.join(',')}
        style={{ display: 'none' }}
        onChange={(e) => {
          const files = e.target.files ? Array.from(e.target.files) : [];
          handleFiles(files);
          e.target.value = '';
        }}
      />

      <div className="file-grid">
        <div
          className={`drop-zone${isDragOver ? ' is-dragover' : ''}${backendOnline === false ? ' opacity-70' : ''}`}
          role="button"
          tabIndex={0}
          aria-label="拖拽或点击选择网页文件"
          aria-disabled={backendOnline === false}
          data-testid="drop-zone"
          onClick={() => fileInputRef.current?.click()}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              fileInputRef.current?.click();
            }
          }}
        >
          <div className="drop-zone-icon">
            <FileText aria-hidden="true" style={{ width: 22, height: 22 }} />
          </div>
          <div>
            <div className="drop-zone-title">拖入 .mhtml / .zip 或点击选择文件</div>
            <div className="drop-zone-desc">支持 .html / .htm / .mhtml / .mht / .zip · 单文件 ≤20MB · 当前处理一个文件</div>
          </div>
        </div>

        <div className="file-side-box">
          {cardInfo ? (
            <div className="file-card" data-testid="file-card">
              <div style={{ minWidth: 0 }}>
                <div className="file-meta-name" data-testid="file-card-name" title={cardInfo.name}>
                  {cardInfo.name}
                </div>
                <div className="file-meta-info">
                  <span className="badge badge-brand" data-testid="file-card-type">
                    {cardInfo.tag}
                  </span>
                  <span data-testid="file-card-meta">
                    {cardInfo.sizeText} · {cardInfo.charsetText} · {cardInfo.statusText}
                  </span>
                </div>
              </div>
              <div className="flex shrink-0 items-center gap-1.5">
                <button type="button" className="btn btn-sm btn-secondary" onClick={() => fileInputRef.current?.click()}>
                  更换
                </button>
                <button
                  type="button"
                  className="btn btn-sm btn-ghost"
                  onClick={() => {
                    setSelected(null);
                    setNotice(null);
                    onClearFile?.();
                  }}
                >
                  移除
                </button>
              </div>
            </div>
          ) : null}

          <div className="flex flex-wrap items-center gap-2">
            <label htmlFor="file-charset-select" className="sr-only">
              文件字符编码
            </label>
            <select
              id="file-charset-select"
              aria-label="文件字符编码"
              value={charset}
              onChange={(e) => setCharset(e.target.value as CharsetSelectValue)}
              className="field-select toolbar-select"
              style={{ minHeight: 32 }}
            >
              {CHARSET_OPTIONS.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.value === 'auto' ? `编码：${o.label}` : o.label}
                </option>
              ))}
            </select>

            <button
              type="button"
              className="btn btn-sm btn-secondary"
              data-role="submit-file"
              disabled={!effectiveFile || isLoading || backendOnline === false}
              onClick={submitStaged}
            >
              {isLoading ? '解析中…' : '解析文件'}
            </button>

            <button
              type="button"
              className="disclosure-btn"
              aria-expanded={Boolean(saveGuideExpanded)}
              onClick={() => onSaveGuideExpandedChange?.(!saveGuideExpanded)}
            >
              浏览器另存指引 {saveGuideExpanded ? '▾' : '▸'}
            </button>
          </div>
        </div>
      </div>

      {notice ? (
        <div className={`alert ${notice.kind === 'error' ? 'alert-error' : 'alert-info'} mt-2`} role={notice.kind === 'error' ? 'alert' : 'status'} data-testid="file-precheck-notice">
          <div className="alert-body">{notice.text}</div>
        </div>
      ) : null}

      {backendOnline === false ? (
        <p className="mt-2 mb-0 text-xs text-amber-700" role="note" data-testid="file-offline-note">
          后端未连接：文件解析暂不可用（可继续选择文件暂存），联网后可点击「解析文件」或使用「粘贴 HTML」。
        </p>
      ) : null}

      <details
        id="save-guide-box"
        open={Boolean(saveGuideExpanded)}
        className="private-box"
        style={{ background: 'var(--bg-subtle)', borderColor: 'var(--border-default)', borderLeftColor: 'var(--border-strong)', marginTop: 10 }}
        onToggle={(e) => {
          if (onSaveGuideExpandedChange) onSaveGuideExpandedChange(e.currentTarget.open);
        }}
      >
        <summary className="cursor-pointer text-xs font-semibold text-slate-700">浏览器另存指引（登录墙 / SPA 动态页 / 防盗链场景）</summary>
        <p className="mt-2 mb-0 text-xs leading-relaxed text-slate-600">
          推荐在 Chrome / Edge 打开目标网页等待渲染完成后按 Ctrl+S（Mac 为 ⌘+S）：优先选「网页，单个文件（.mhtml）」；选「网页，全部」时将保存目录压成 .zip 后导入最完整；也可直接导入 .html。遇到登录墙或 JS 空壳页面建议改用此方式。
        </p>
      </details>

      {isDragOver ? (
        <div className="page-drop-overlay" data-testid="page-drop-overlay" style={{ pointerEvents: 'none' }}>
          <div className="page-drop-card">
            <Upload aria-hidden="true" style={{ width: 36, height: 36, color: 'var(--brand-600)' }} />
            <div className="text-lg font-bold text-slate-900">松开以解析网页文件</div>
            <p className="m-0 text-xs text-slate-500">支持 .html / .htm / .mhtml / .mht / .zip（≤20MB），多文件仅取首个合法文件</p>
          </div>
        </div>
      ) : null}
    </div>
  );
}
