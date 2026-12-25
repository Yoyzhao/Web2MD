import { useState } from 'react';
import type { FormEvent, KeyboardEvent } from 'react';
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

const CHARSET_OPTIONS: { value: CharsetSelectValue; label: string }[] = [
  { value: 'auto', label: '自动识别编码' },
  { value: 'utf-8', label: 'UTF-8' },
  { value: 'gbk', label: 'GBK（按 GB18030 解码）' },
  { value: 'gb18030', label: 'GB18030' },
  { value: 'big5', label: 'Big5' },
  { value: 'gb2312', label: 'GB2312（归一为 GB18030）' },
];

/**
 * URL 输入面板（T-021）：编码下拉 + 单次内网开关与常驻安全说明 + 主按钮（非加载「解析并转换」，加载中变可点击「取消抓取」）。
 * Enter 键在非加载态触发提交；加载态 Enter/表单隐式提交忽略，不重复提交也不误取消（契约 6.4 加载防重）。
 */
export function UrlInputPanel(props: UrlInputPanelProps) {
  const { isLoading, allowPrivate, onAllowPrivateChange, onSubmit, onCancel, backendOnline = true } = props;
  const [url, setUrl] = useState(props.initialUrl || '');
  const [charset, setCharset] = useState<CharsetSelectValue>(props.initialCharset || 'auto');

  function submitCurrent() {
    const cs = charset === 'auto' ? null : charset;
    onSubmit(url.trim(), cs, allowPrivate);
  }

  function onFormSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (isLoading) return;
    submitCurrent();
  }

  function onInputKeyDown(e: KeyboardEvent<HTMLInputElement>) {
    if (e.key === 'Enter') {
      e.preventDefault();
      if (!isLoading) submitCurrent();
    }
  }

  return (
    <form onSubmit={onFormSubmit} className="flex flex-col gap-3" data-testid="url-input-panel">
      <div className="flex flex-col gap-2 md:flex-row md:items-stretch">
        <div className="flex-1">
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
            className="h-11 w-full rounded-md border border-slate-300 bg-white px-3 font-mono text-[15px] text-slate-900 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
          />
        </div>

        <div className="flex items-center gap-2">
          <label htmlFor="url-charset-select" className="whitespace-nowrap text-[13px] text-slate-600">
            字符编码
          </label>
          <select
            id="url-charset-select"
            aria-label="字符编码"
            value={charset}
            onChange={(e) => setCharset(e.target.value as CharsetSelectValue)}
            className="h-11 rounded-md border border-slate-300 bg-white px-2.5 text-[14px] text-slate-800 outline-none focus:border-indigo-500"
          >
            {CHARSET_OPTIONS.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
        </div>

        <button
          type="submit"
          id="url-submit-btn"
          data-testid="url-submit-button"
          data-loading={isLoading ? 'true' : 'false'}
          onClick={(e) => {
            // 双保险：阻止表单默认重复触发，统一在按钮 click 显式分发
            e.preventDefault();
            if (isLoading) onCancel();
            else submitCurrent();
          }}
          className={
            isLoading
              ? 'h-11 shrink-0 rounded-md border-2 border-amber-500 bg-amber-50 px-5 text-[15px] font-semibold text-amber-800 hover:bg-amber-100'
              : 'h-11 shrink-0 rounded-md bg-indigo-600 px-6 text-[15px] font-semibold text-white hover:bg-indigo-700'
          }
        >
          {isLoading ? '取消抓取' : '解析并转换'}
        </button>
      </div>

      <div className="flex flex-wrap items-start justify-between gap-2 rounded-md bg-slate-50 px-3 py-2 text-xs text-slate-600">
        <label className="inline-flex cursor-pointer items-center gap-2 font-medium text-slate-800" htmlFor="allow-private-checkbox">
          <input
            type="checkbox"
            id="allow-private-checkbox"
            checked={allowPrivate}
            onChange={(e) => onAllowPrivateChange(e.target.checked)}
            className="h-4 w-4 rounded border-slate-300"
          />
          <span>允许抓取内网/本机地址（单次授权）</span>
        </label>
        <p className="m-0 max-w-3xl leading-relaxed text-slate-500" data-testid="allow-private-security-note">
          默认关闭，勾选仅对本次抓取/下载单次有效，结束后自动复位且不写入本地存储（刷新不保留）；仅放行环回、私网与 CGNAT 地址，链路本地、未指定、组播等保留地址即使勾选也会恒拒拦截。
        </p>
      </div>

      {!backendOnline ? (
        <p className="m-0 rounded border border-amber-200 bg-amber-50 px-3 py-1.5 text-xs text-amber-800" role="note">
          当前后端未连接：点击抓取将尝试连接并在失败时给出提示；如需立即使用，请切换「粘贴 HTML」或下方内置示例进行纯本地转换。
        </p>
      ) : null}
    </form>
  );
}
