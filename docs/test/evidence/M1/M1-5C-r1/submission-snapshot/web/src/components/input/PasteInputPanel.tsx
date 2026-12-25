import { useState } from 'react';
import { ArrowRight } from 'lucide-react';

export interface PasteInputPanelProps {
  isLoading?: boolean;
  onSubmitPaste: (html: string, baseUrl?: string) => void;
  onClear?: () => void;
}

export function PasteInputPanel(props: PasteInputPanelProps) {
  const { isLoading = false, onSubmitPaste, onClear } = props;
  const [html, setHtml] = useState('');
  const [baseUrl, setBaseUrl] = useState('');

  return (
    <div className="flex flex-col gap-2" data-testid="paste-input-panel">
      <label htmlFor="paste-html-input" className="text-xs font-medium text-slate-600">
        粘贴网页 HTML 源码或片段（纯前端本地转换，后端离线也可用）
      </label>
      <textarea
        id="paste-html-input"
        aria-label="粘贴 HTML 源码"
        rows={5}
        value={html}
        onChange={(e) => setHtml(e.target.value)}
        placeholder="<article><h1>标题</h1><p>正文内容</p></article>"
        className="field-textarea paste-textarea"
      />
      <div className="paste-bottom-row" style={{ flexWrap: 'wrap' }}>
        <input
          id="paste-base-url"
          type="text"
          aria-label="可选基准 URL"
          value={baseUrl}
          onChange={(e) => setBaseUrl(e.target.value)}
          placeholder="可选：基准 URL（用于补全 HTML 中的相对图片/链接地址）"
          className="field-input base-url-input"
          style={{ minWidth: 240 }}
        />
        <button
          type="button"
          id="paste-submit-btn"
          data-testid="paste-submit-button"
          onClick={() => {
            onSubmitPaste(html, baseUrl.trim() || undefined);
          }}
          disabled={isLoading}
          className="btn btn-primary"
        >
          转换<ArrowRight className="icon" aria-hidden="true" />
        </button>
        <button
          type="button"
          id="paste-clear-btn"
          className="btn btn-secondary"
          onClick={() => {
            setHtml('');
            onClear?.();
          }}
        >
          清空
        </button>
        <span className="muted text-xs text-slate-500">不请求后端 · 若像纯文本会弹出确认选项后转换</span>
      </div>
    </div>
  );
}
