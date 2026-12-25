import { useState } from 'react';
import type { QualityWarningAction, UiRecoveryActionKey, UiWarningView } from '../../types/models';

export interface AlertStackProps {
  warnings: UiWarningView[];
  backendOnline: boolean;
  onDismiss: (key: string) => void;
  onQualityAction: (action: QualityWarningAction) => void;
  onRecoveryAction: (key: UiRecoveryActionKey) => void;
  onRecheckHealth: () => void;
  imageCancelledMessage?: string | null;
  onRetryIncompleteImages?: () => void;
}

const QUALITY_ACTION_LABELS: Record<Exclude<QualityWarningAction, null>, string> = {
  'switch-to-file': '改用网页文件导入',
  'view-original': '查看完整原网页对照',
  unlock: '解除选取锁定',
  'clear-invalid-selectors': '检查选择器规则',
};

/**
 * 统一反馈条栈（T-021 基础版，对齐契约 6.4.4 与 design-spec 7.4）：
 * - error 常驻 role="alert" 显示原因、code、requestId（非空时）与 recoveryActions 恢复按钮，附「复制错误摘要」与「×」；
 * - warning 琥珀条显示 message，action 非空渲染 data-action 契约动作按钮（switch-to-file 固定文案「改用网页文件导入」）；
 * - 顶部展示后端离线固定横幅（PRD P0-8 精确文案），不因关闭通知而误删全局离线状态。
 */
export function AlertStack(props: AlertStackProps) {
  const { warnings, backendOnline, onDismiss, onQualityAction, onRecoveryAction, onRecheckHealth, imageCancelledMessage, onRetryIncompleteImages } = props;
  const [collapsed, setCollapsed] = useState(false);

  const severeCount = warnings.filter((w) => w.severity === 'error' || w.severity === 'warning').length;

  function copyErrorSummary(item: UiWarningView) {
    const summary = [
      `code: ${item.code || '(local)'}`,
      `title: ${item.title}`,
      `message: ${item.message}`,
      `requestId: ${item.requestId ?? 'null'}`,
    ].join('\n');
    try {
      if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
        void navigator.clipboard.writeText(summary).catch(() => undefined);
      }
    } catch {
      // 剪贴板不可用时静默降级，不阻断用户手动选择文本
    }
  }

  return (
    <div className="flex flex-col gap-2" data-testid="alert-stack">
      {!backendOnline ? (
        <div
          id="offline-banner"
          data-testid="offline-banner"
          role="alert"
          className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-red-300 bg-red-50 px-3 py-2 text-sm font-medium text-red-800"
        >
          <span>后端未连接：URL 抓取与文件解析暂不可用，粘贴 HTML 转换仍可正常使用</span>
          <button
            type="button"
            data-role="offline-recheck-btn"
            onClick={onRecheckHealth}
            className="rounded border border-red-300 bg-white px-2.5 py-1 text-xs font-semibold text-red-700 hover:bg-red-100"
          >
            重新检测
          </button>
        </div>
      ) : null}

      {imageCancelledMessage ? (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-amber-300 bg-amber-50 px-3 py-2 text-sm text-amber-900" data-testid="image-cancel-bar" role="status">
          <span>{imageCancelledMessage}</span>
          {onRetryIncompleteImages ? (
            <button
              type="button"
              data-role="retry-incomplete-images"
              onClick={onRetryIncompleteImages}
              className="rounded border border-amber-400 bg-white px-2.5 py-1 text-xs font-semibold text-amber-900"
            >
              重试继续
            </button>
          ) : null}
        </div>
      ) : null}

      {severeCount >= 2 ? (
        <div
          data-role="warning-summary"
          className="flex items-center justify-between rounded-md border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs text-slate-600"
        >
          <span>当前共有 {severeCount} 条警告/错误提示（同 code 已自动去重合并）</span>
          <button type="button" onClick={() => setCollapsed((v) => !v)} className="font-medium text-indigo-700">
            {collapsed ? '展开警告列表' : '仅看汇总'}
          </button>
        </div>
      ) : null}

      {!collapsed
        ? warnings.map((item) => {
            const isError = item.severity === 'error';
            const containerClass = isError
              ? 'border-red-300 bg-red-50 text-red-900'
              : item.severity === 'warning'
                ? 'border-amber-300 bg-amber-50 text-amber-900'
                : 'border-sky-200 bg-sky-50 text-sky-900';
            const contractQualityAction = item.source === 'quality' && item.action !== null;
            return (
              <div
                key={item.key}
                role={isError ? 'alert' : 'status'}
                data-key={item.key}
                data-source={item.source}
                {...(item.code ? { 'data-code': item.code } : {})}
                {...(contractQualityAction && item.action ? { 'data-action': item.action } : {})}
                {...(item.requestId ? { 'data-request-id': item.requestId } : {})}
                className={`rounded-md border-l-4 px-3 py-2.5 text-sm ${containerClass}`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-semibold">{item.title}</span>
                      {item.code ? (
                        <code className="rounded bg-white/70 px-1.5 py-0.5 font-mono text-[11px] text-slate-700">{item.code}</code>
                      ) : null}
                      {item.count > 1 ? <span className="text-xs font-medium">（已合并 {item.count} 次）</span> : null}
                    </div>
                    {item.message !== item.title ? (
                      <p className="mt-1 mb-0 break-words leading-relaxed">{item.message}</p>
                    ) : null}
                    {item.requestId ? (
                      <div className="mt-1 font-mono text-xs text-slate-600" data-testid="notice-request-id">
                        请求编号：{item.requestId}（requestId）
                      </div>
                    ) : null}
                    {item.detailsText ? (
                      <details className="mt-1 text-xs text-slate-600">
                        <summary className="cursor-pointer font-medium">明细参数</summary>
                        <pre className="mt-1 overflow-x-auto rounded bg-white/80 p-2 font-mono text-[11px]">{item.detailsText}</pre>
                      </details>
                    ) : null}

                    {item.action || item.recoveryActions.length > 0 || isError ? (
                      <div className="mt-2 flex flex-wrap items-center gap-2">
                        {item.action && item.action in QUALITY_ACTION_LABELS ? (
                          <button
                            type="button"
                            data-action={item.action}
                            onClick={() => onQualityAction(item.action)}
                            className="rounded border border-amber-400 bg-white px-2.5 py-1 text-xs font-semibold text-amber-900 hover:bg-amber-100"
                          >
                            {QUALITY_ACTION_LABELS[item.action as Exclude<QualityWarningAction, null>]}
                          </button>
                        ) : null}

                        {item.recoveryActions.map((ra, idx) => (
                          <button
                            key={`${ra.key}-${idx}`}
                            type="button"
                            data-recovery-action={ra.key}
                            onClick={() => onRecoveryAction(ra.key)}
                            className={`rounded px-2.5 py-1 text-xs font-semibold ${ra.primary ? 'bg-red-600 text-white hover:bg-red-700' : 'border border-red-300 bg-white text-red-700 hover:bg-red-100'}`}
                          >
                            {ra.label}
                          </button>
                        ))}

                        {isError ? (
                          <button
                            type="button"
                            data-ui-action="copy-error-summary"
                            onClick={() => copyErrorSummary(item)}
                            className="rounded border border-slate-300 bg-white px-2 py-1 text-xs text-slate-600 hover:bg-slate-50"
                          >
                            复制错误摘要
                          </button>
                        ) : null}
                      </div>
                    ) : null}
                  </div>

                  <button
                    type="button"
                    aria-label="关闭提示"
                    data-role="dismiss-notice"
                    onClick={() => onDismiss(item.key)}
                    className="shrink-0 rounded px-1.5 py-0.5 text-base leading-none text-slate-500 hover:bg-black/5 hover:text-slate-800"
                  >
                    ×
                  </button>
                </div>
              </div>
            );
          })
        : null}
    </div>
  );
}
