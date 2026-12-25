import { useState } from 'react';
import type { FormEvent, KeyboardEvent } from 'react';
import { ArrowRight, Link2 } from 'lucide-react';
import type { ForcedCharsetLabel } from '../../types/api';

export type CharsetSelectValue = 'auto' | ForcedCharsetLabel;

export interface UrlInputPanelProps {
  isLoading: boolean;
  allowPrivate: boolean;
  onAllowPrivateChange: (next: boolean) => void;
  onSubmit: (url: string, forcedCharset: string | null, allowPrivate: boolean) => void;
  onCancel: () => void;
  initialUrl?: string;
  initialCharset?: CharsetSelectValue;
  backendOnline?: boolean;
}

export const CHARSET_OPTIONS: { value: CharsetSelectValue; label: string }[] = [
  { value: 'auto', label: '自动识别编码' },
  { value: 'utf-8', label: 'UTF-8' },
  { value: 'gbk', label: 'GBK（按 GB18030 解码）' },
  { value: 'gb18030', label: 'GB18030' },
  { value: 'big5', label: 'Big5' },
  { value: 'gb2312', label: 'GB2312（归一为 GB18030）' },
];

/**
 * URL 输入面板：编码下拉 + 单次内网开关与常驻安全说明 + 主按钮（加载中变「取消抓取」）。
 * 后端离线时提交按钮禁用（加载中仍可取消）；Enter 在非加载且后端在线时提交。
 */
export function UrlInputPanel(props: UrlInputPanelProps) {
  const { isLoading, allowPrivate, onAllowPrivateChange, onSubmit, onCancel, backendOnline = true } = props;
  const [url, setUrl] = useState(props.initialUrl || '');
  const [charset, setCharset] = useState<CharsetSelectValue>(props.initialCharset || 'auto');
  const [privateExpanded, setPrivateExpanded] = useState(false);
  const submitDisabled = !isLoading && backendOnline === false;

  function submitCurrent() {
    if (backendOnline === false) return;
    const cs = charset === 'auto' ? null : charset;
    onSubmit(url.trim(), cs, allowPrivate);
  }

  function onFormSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (isLoading || backendOnline === false) return;
    submitCurrent();
  }

  function onInputKeyDown(e: KeyboardEvent<HTMLInputElement>) {
    if (e.key === 'Enter') {
      e.preventDefault();
      if (!isLoading && backendOnline !== false) submitCurrent();
    }
  }

  return (
    <form onSubmit={onFormSubmit} className="flex flex-col gap-1" data-testid="url-input-panel">
      <div className="url-main-row" style={{ flexWrap: 'wrap' }}>
        <div className="url-input-wrap">
          <Link2 className="icon url-lead-icon" aria-hidden="true" />
          <label htmlFor="url-input" className="sr-only">
            网页 URL
          </label>
          <input
            id="url-input"
            type="text"
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            onKeyDown={onInputKeyDown}
            placeholder="输入 http:// 或 https:// 网页地址，按 Enter 解析并转换"
            autoComplete="off"
            spellCheck={false}
            className="field-input field-input-lg"
          />
        </div>

        <label htmlFor="url-charset-select" className="sr-only">
          字符编码
        </label>
        <select
          id="url-charset-select"
          aria-label="字符编码"
          value={charset}
          onChange={(e) => setCharset(e.target.value as CharsetSelectValue)}
          className="field-select field-select-lg shrink-0"
          style={{ width: 'auto', minWidth: '156px' }}
        >
          {CHARSET_OPTIONS.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>

        <button
          type="submit"
          id="url-submit-btn"
          data-testid="url-submit-button"
          data-loading={isLoading ? 'true' : 'false'}
          disabled={submitDisabled}
          onClick={(e) => {
            e.preventDefault();
            if (isLoading) {
              onCancel();
            } else if (!submitDisabled) {
              submitCurrent();
            }
          }}
          className={isLoading ? 'btn btn-cancel-loading btn-lg shrink-0' : 'btn btn-primary btn-lg shrink-0'}
        >
          {isLoading ? (
            '取消抓取'
          ) : (
            <>
              解析并转换<ArrowRight className="icon" aria-hidden="true" />
            </>
          )}
        </button>
      </div>

      <div className="url-sub-row">
        <button
          type="button"
          className="disclosure-btn"
          data-role="toggle-private-box"
          aria-expanded={privateExpanded}
          onClick={() => setPrivateExpanded((v) => !v)}
        >
          {privateExpanded ? '▾' : '▸'} 网络与安全选项（内网抓取默认关闭）
        </button>
        <div className="url-status-line">
          <span>{backendOnline === false ? '后端离线：URL 抓取暂不可用，请使用「粘贴 HTML」或内置示例' : '支持公开网页链接 · 按 Enter 直接解析转换'}</span>
        </div>
      </div>

      <div className="private-box" hidden={!privateExpanded}>
        <label className="checkbox-row cursor-pointer font-semibold" htmlFor="allow-private-checkbox">
          <input
            type="checkbox"
            id="allow-private-checkbox"
            checked={allowPrivate}
            onChange={(e) => onAllowPrivateChange(e.target.checked)}
          />
          <span>允许抓取内网/本机地址（单次授权）</span>
        </label>
        <p className="m-0 text-xs leading-relaxed" data-testid="allow-private-security-note">
          默认关闭，勾选仅对本次抓取/下载单次有效，结束后自动复位且不写入本地存储（刷新不保留）；仅放行环回、私网与 CGNAT 地址，链路本地、未指定、组播等保留地址即使勾选也会恒拒拦截。
        </p>
      </div>
    </form>
  );
}
