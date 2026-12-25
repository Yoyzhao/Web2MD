import { useEffect, useMemo, useRef, useState } from 'react';
import { AlertTriangle, Info, ShieldAlert } from 'lucide-react';
import { QUALITY_WARNING_ACTION_BY_CODE } from '../../types/models';
import type {
  QualityWarning,
  QualityWarningAction,
  QualityWarningCode,
  UiRecoveryAction,
  UiRecoveryActionKey,
  UiWarningView,
  WarningItem,
} from '../../types/models';

export interface LooseWarningItem {
  code: string;
  message: string;
  details?: Record<string, unknown>;
}

export interface WarningSummaryProps {
  warnings?: UiWarningView[];
  backendWarnings?: LooseWarningItem[];
  qualityWarnings?: QualityWarning[];
  backendOnline?: boolean;
  wasReset?: boolean;
  onConsumeWasReset?: () => void;
  onDismiss?: (key: string) => void;
  onQualityAction?: (action: QualityWarningAction) => void;
  onRecoveryAction?: (key: UiRecoveryActionKey) => void;
  onRecheckHealth?: () => void;
  onCopyErrorSummary?: (summaryText: string) => void;
  imageCancelledMessage?: string | null;
  onRetryIncompleteImages?: () => void;
}

export const QUALITY_ACTION_LABELS: Record<Exclude<QualityWarningAction, null>, string> = {
  'switch-to-file': '改用网页文件导入',
  'view-original': '查看完整原网页对照',
  unlock: '解除选取锁定',
  'clear-invalid-selectors': '检查选择器规则',
};

const QUALITY_CODE_TITLES: Record<string, string> = {
  LOGIN_WALL_SUSPECTED: '疑似登录墙',
  TRUNCATED_SUSPECTED: '疑似正文截断',
  PAGINATION_PARTIAL: '疑似分页不完整',
  SMART_FALLBACK: '智能正文已回退',
  NON_WHITELIST_IFRAMES_REMOVED: '已移除非白名单嵌入框架',
  LOCK_TARGET_LOST: '选取锁定目标已变化',
  INVALID_SELECTOR: '选择器规则无效',
  EXCLUDE_ROOT_SKIPPED: '部分排除规则未生效',
  IMAGE_CANDIDATES_TRUNCATED: '图片数量已达上限',
  LARGE_HTML_PERFORMANCE: '大文档转换耗时提示',
  PLAIN_TEXT_PASTE: '已按纯文本段落转换',
  SELECTION_EMPTY: '点选区域为空',
};

export function mapBackendWarningToView(item: WarningItem | LooseWarningItem, index = 0): UiWarningView {
  let detailsText: string | undefined;
  if (item.details && Object.keys(item.details).length > 0) {
    try {
      detailsText = JSON.stringify(item.details, null, 2);
    } catch {
      detailsText = undefined;
    }
  }
  return {
    key: `backend:${item.code || 'unknown'}:${index}`,
    source: 'fetch',
    code: item.code || '',
    severity: 'warning',
    title: item.code || '来源解析提示',
    message: item.message,
    action: null,
    recoveryActions: [],
    requestId: null,
    dismissible: true,
    count: 1,
    detailsText,
  };
}

export function mapQualityWarningToView(item: QualityWarning, index = 0): UiWarningView {
  const action = item.action !== undefined ? item.action : QUALITY_WARNING_ACTION_BY_CODE[item.code as QualityWarningCode] ?? null;
  return {
    key: `quality-view:${item.code || 'unknown'}:${index}`,
    source: 'quality',
    code: item.code || '',
    severity: 'warning',
    title: QUALITY_CODE_TITLES[item.code] || item.code || '转换质量提示',
    message: item.message,
    action: action && action in QUALITY_ACTION_LABELS ? action : null,
    recoveryActions: [],
    requestId: null,
    dismissible: true,
    count: 1,
  };
}

interface MergedWarningItem {
  code: string;
  mergeKey: string;
  keys: string[];
  source: UiWarningView['source'];
  severity: UiWarningView['severity'];
  title: string;
  message: string;
  messages: string[];
  detailsList: string[];
  action: QualityWarningAction;
  recoveryActions: UiRecoveryAction[];
  requestId: string | null;
  count: number;
}

function severityRank(s: UiWarningView['severity']): number {
  return s === 'error' ? 3 : s === 'warning' ? 2 : 1;
}

function mergeViewItemsByCode(items: UiWarningView[]): MergedWarningItem[] {
  const map = new Map<string, MergedWarningItem>();
  for (const item of items) {
    const codeKey = item.code && item.code.trim() ? `code:${item.code}` : `key:${item.key}`;
    const existing = map.get(codeKey);
    const count = Number.isFinite(item.count) && item.count > 0 ? item.count : 1;
    if (!existing) {
      map.set(codeKey, {
        code: item.code,
        mergeKey: codeKey,
        keys: [item.key],
        source: item.source,
        severity: item.severity,
        title: item.title || item.code,
        message: item.message,
        messages: item.message ? [item.message] : [],
        detailsList: item.detailsText ? [item.detailsText] : [],
        action: item.action && item.action in QUALITY_ACTION_LABELS ? item.action : null,
        recoveryActions: [...(item.recoveryActions || [])],
        requestId: item.requestId,
        count,
      });
      continue;
    }

    existing.count += count;
    existing.keys.push(item.key);
    if (severityRank(item.severity) > severityRank(existing.severity)) {
      existing.severity = item.severity;
      existing.source = item.source;
    }
    if (!existing.action && item.action && item.action in QUALITY_ACTION_LABELS) existing.action = item.action;
    if (!existing.requestId && item.requestId) existing.requestId = item.requestId;
    if (item.message && !existing.messages.includes(item.message)) existing.messages.push(item.message);
    if (item.detailsText && !existing.detailsList.includes(item.detailsText)) existing.detailsList.push(item.detailsText);
    for (const ra of item.recoveryActions || []) {
      if (!existing.recoveryActions.some((cur) => cur.key === ra.key && cur.label === ra.label)) {
        existing.recoveryActions.push(ra);
      }
    }
  }
  return Array.from(map.values());
}

function copyToClipboard(text: string) {
  try {
    if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
      void navigator.clipboard.writeText(text).catch(() => undefined);
    }
  } catch {
    // 剪贴板不可用时静默降级
  }
}

/**
 * 完整警告与错误汇总组件：后端 WarningItem / 前端 QualityWarning / SessionState.warnings 统一视图映射，
 * 按 code 合并去重（同 code 单条可展开合并明细），5 种 QualityWarning.action 分发（null 无按钮），错误常驻 requestId 与复制错误摘要。
 */
export function WarningSummary(props: WarningSummaryProps) {
  const {
    warnings = [],
    backendWarnings = [],
    qualityWarnings = [],
    backendOnline = true,
    wasReset = false,
    onConsumeWasReset,
    onDismiss,
    onQualityAction,
    onRecoveryAction,
    onRecheckHealth,
    onCopyErrorSummary,
    imageCancelledMessage = null,
    onRetryIncompleteImages,
  } = props;

  const [summaryCollapsed, setSummaryCollapsed] = useState(false);
  const [expandedKeys, setExpandedKeys] = useState<Set<string>>(() => new Set());
  const consumedResetRef = useRef(false);

  useEffect(() => {
    if (wasReset && !consumedResetRef.current) {
      consumedResetRef.current = true;
      onConsumeWasReset?.();
    }
    if (!wasReset) consumedResetRef.current = false;
  }, [wasReset, onConsumeWasReset]);

  const merged = useMemo(() => {
    const viewItems: UiWarningView[] = [...warnings];
    backendWarnings.forEach((w, i) => viewItems.push(mapBackendWarningToView(w, i)));
    qualityWarnings.forEach((q, i) => viewItems.push(mapQualityWarningToView(q, i)));
    return mergeViewItemsByCode(viewItems);
  }, [warnings, backendWarnings, qualityWarnings]);

  const severeItems = merged.filter((m) => m.severity === 'error' || m.severity === 'warning');

  function toggleExpanded(key: string) {
    setExpandedKeys((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  }

  function dismissItem(item: MergedWarningItem) {
    if (!onDismiss) return;
    for (const key of item.keys) onDismiss(key);
  }

  function buildErrorSummary(item: MergedWarningItem): string {
    return [
      `code: ${item.code || '(local)'}`,
      `title: ${item.title}`,
      `message: ${item.messages.join(' | ') || item.message}`,
      `requestId: ${item.requestId ?? 'null'}`,
    ].join('\n');
  }

  return (
    <div className="w2m-notice-stack flex flex-col gap-2" data-testid="warning-summary">
      {!backendOnline ? (
        <div
          id="offline-banner"
          data-testid="offline-banner"
          className="alert alert-error"
          role="alert"
          style={{ alignItems: 'center' }}
        >
          <ShieldAlert className="icon alert-icon" aria-hidden="true" />
          <div className="alert-body">
            <span className="alert-title">后端未连接：URL 抓取与文件解析暂不可用，粘贴 HTML 转换仍可正常使用</span>
          </div>
          {onRecheckHealth ? (
            <button type="button" data-role="offline-recheck-btn" onClick={onRecheckHealth} className="btn btn-sm btn-secondary">
              重新检测连接
            </button>
          ) : null}
        </div>
      ) : null}

      {wasReset ? (
        <div role="status" data-testid="prefs-reset-toast" className="alert alert-info">
          <Info className="icon alert-icon" aria-hidden="true" />
          <div className="alert-body">
            <span className="alert-title">本地参数偏好已重置为默认</span>
          </div>
        </div>
      ) : null}

      {imageCancelledMessage ? (
        <div className="alert alert-warning" role="status" data-testid="image-cancel-bar">
          <AlertTriangle className="icon alert-icon" aria-hidden="true" />
          <div className="alert-body">{imageCancelledMessage}</div>
          {onRetryIncompleteImages ? (
            <div className="alert-actions mt-0">
              <button type="button" data-role="retry-incomplete-images" className="btn btn-sm btn-secondary" onClick={onRetryIncompleteImages}>
                重试继续
              </button>
            </div>
          ) : null}
        </div>
      ) : null}

      {severeItems.length >= 2 ? (
        <div
          data-role="warning-summary"
          className="warning-summary-bar flex items-center justify-between rounded-md border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs text-slate-600"
          style={{ borderLeft: '3px solid var(--warning-dot)' }}
        >
          <span>
            当前共有 {severeItems.length} 类警告/错误提示（相同 code 已合并去重），累计 {merged.reduce((sum, m) => sum + m.count, 0)} 次
          </span>
          <button type="button" className="btn btn-sm btn-ghost" onClick={() => setSummaryCollapsed((v) => !v)}>
            {summaryCollapsed ? '展开警告列表' : '仅看汇总'}
          </button>
        </div>
      ) : null}

      {!summaryCollapsed
        ? merged.map((item) => {
            const isError = item.severity === 'error';
            const alertClass = isError ? 'alert-error' : item.severity === 'warning' ? 'alert-warning' : 'alert-info';
            const expanded = expandedKeys.has(item.mergeKey);
            const hasDetailToShow = item.messages.length > 1 || item.detailsList.length > 0 || item.count > 1;
            return (
              <div
                key={item.mergeKey}
                className={`alert ${alertClass}`}
                role={isError ? 'alert' : 'status'}
                data-key={item.keys[0]}
                data-source={item.source}
                {...(item.code ? { 'data-code': item.code } : {})}
                {...(item.action ? { 'data-action': item.action } : {})}
                {...(item.requestId ? { 'data-request-id': item.requestId } : {})}
                style={{ position: 'relative' }}
              >
                <AlertTriangle className="icon alert-icon" aria-hidden="true" />
                <div className="alert-body">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="alert-title" style={{ marginBottom: 0 }}>
                      {item.title}
                    </span>
                    {item.code ? <code className="alert-code">{item.code}</code> : null}
                    {item.count > 1 ? <span className="alert-count">（已合并 {item.count} 次）</span> : null}
                  </div>

                  <div className="mt-1 break-words">{item.messages[0] || item.message}</div>

                  {item.requestId ? (
                    <div className="mt-1 font-mono text-xs" data-testid="notice-request-id">
                      请求编号：{item.requestId}（requestId）
                    </div>
                  ) : null}

                  {item.action || item.recoveryActions.length > 0 || isError || hasDetailToShow ? (
                    <div className="alert-actions">
                      {item.action && item.action in QUALITY_ACTION_LABELS ? (
                        <button
                          type="button"
                          data-action={item.action}
                          className="btn btn-sm btn-secondary font-semibold"
                          onClick={() => {
                            const act = item.action;
                            if (act) onQualityAction?.(act);
                          }}
                        >
                          {QUALITY_ACTION_LABELS[item.action]}
                        </button>
                      ) : null}

                      {item.recoveryActions.map((ra, idx) => (
                        <button
                          key={`${ra.key}-${idx}`}
                          type="button"
                          data-recovery-action={ra.key}
                          className={`btn btn-sm ${ra.primary ? 'btn-primary' : 'btn-secondary'}`}
                          onClick={() => onRecoveryAction?.(ra.key)}
                        >
                          {ra.label}
                        </button>
                      ))}

                      {hasDetailToShow ? (
                        <button
                          type="button"
                          data-role="toggle-warning-details"
                          aria-expanded={expanded}
                          className="btn btn-sm btn-ghost"
                          onClick={() => toggleExpanded(item.mergeKey)}
                        >
                          {expanded ? '收起明细' : `展开明细${item.count > 1 ? `（${item.count}）` : ''}`}
                        </button>
                      ) : null}

                      {isError ? (
                        <button
                          type="button"
                          data-ui-action="copy-error-summary"
                          className="btn btn-sm btn-ghost"
                          onClick={() => {
                            const summaryText = buildErrorSummary(item);
                            copyToClipboard(summaryText);
                            onCopyErrorSummary?.(summaryText);
                          }}
                        >
                          复制错误摘要
                        </button>
                      ) : null}
                    </div>
                  ) : null}

                  {expanded && hasDetailToShow ? (
                    <div
                      className="proto-popover mt-2"
                      data-testid="warning-detail-popover"
                      style={{ position: 'relative', width: '100%', maxWidth: '640px', boxShadow: 'none' }}
                    >
                      <div className="popover-head">
                        <strong>合并明细（{item.code || item.mergeKey}）</strong>
                      </div>
                      <div className="popover-content">
                        <ul className="m-0 list-disc pl-4 text-xs leading-relaxed">
                          {item.messages.map((msg, idx) => (
                            <li key={`msg-${idx}`} className="warning-detail-message">
                              {msg}
                            </li>
                          ))}
                        </ul>
                        {item.detailsList.map((d, idx) => (
                          <pre key={`detail-${idx}`} className="mt-2 mb-0 overflow-x-auto rounded bg-slate-50 p-2 font-mono text-[11px]">
                            {d}
                          </pre>
                        ))}
                      </div>
                    </div>
                  ) : null}
                </div>

                <button
                  type="button"
                  aria-label="关闭提示"
                  data-role="dismiss-notice"
                  className="close-x"
                  onClick={() => dismissItem(item)}
                >
                  ×
                </button>
              </div>
            );
          })
        : null}
    </div>
  );
}
