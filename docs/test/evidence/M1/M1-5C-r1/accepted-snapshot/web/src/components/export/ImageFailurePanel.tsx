import { useEffect, useState } from 'react';
import type { ImageAsset } from '../../types/models';

export interface ImageFailurePanelProps {
  assets?: ImageAsset[];
  failedAssets?: ImageAsset[];
  readyCount?: number;
  totalCount?: number;
  removedCountNotice?: number | null;
  onRetryFailed: (failedSubset: ImageAsset[]) => void;
  onRemoveFailed: (failedSubset: ImageAsset[]) => void | number;
  onClose?: () => void;
}

function truncateUrl(url: string, max = 52): string {
  if (url.length <= max) return url;
  return `${url.slice(0, max - 1)}…`;
}

/**
 * 本地下载图片明细面板：成功/失败汇总、URL 截断点击复制、中文失败原因、重试失败子集与二次确认移除。
 */
export function ImageFailurePanel(props: ImageFailurePanelProps) {
  const { assets = [], failedAssets, readyCount, totalCount, removedCountNotice, onRetryFailed, onRemoveFailed, onClose } = props;

  const failedList = failedAssets ?? assets.filter((a) => a.status === 'failed');
  const readyTotal = readyCount ?? assets.filter((a) => a.status === 'ready').length;
  const total = totalCount ?? assets.length;

  const [confirmingRemove, setConfirmingRemove] = useState(false);
  const [removedMessage, setRemovedMessage] = useState<string | null>(null);
  const [copiedUrl, setCopiedUrl] = useState<string | null>(null);

  useEffect(() => {
    if (failedList.length === 0) setConfirmingRemove(false);
  }, [failedList.length]);

  function copyFullUrl(url: string) {
    try {
      if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
        void navigator.clipboard.writeText(url).catch(() => undefined);
      }
    } catch {
      // 剪贴板权限拒绝不阻断其他交互
    }
    setCopiedUrl(url);
  }

  function handleConfirmRemove() {
    const result = onRemoveFailed(failedList);
    const n = typeof result === 'number' ? result : failedList.length;
    setRemovedMessage(`已移除 ${n} 张失败图片引用（不影响其他正文，可切回在线链接或重新转换恢复）`);
    setConfirmingRemove(false);
  }

  return (
    <div className="modal-backdrop" data-testid="image-failure-backdrop">
      <div className="proto-modal proto-modal-wide" role="dialog" aria-modal="true" aria-labelledby="fail-title" data-testid="image-failure-panel">
        <div className="dialog-header">
          <h3 id="fail-title">本地下载图片明细</h3>
          <div className="flex items-center gap-2">
            <span className="badge badge-success">成功 {readyTotal} 张</span>
            <span className={failedList.length > 0 ? 'badge badge-error' : 'badge badge-neutral'}>
              {failedList.length > 0 ? `${failedList.length} 项未成功` : '0 项失败'}
            </span>
            {onClose ? (
              <button type="button" className="btn btn-ghost btn-sm" aria-label="关闭图片明细" onClick={onClose}>
                ×
              </button>
            ) : null}
          </div>
        </div>

        <div className="dialog-body">
          <p className="mt-0 mb-3 text-xs text-slate-600" data-testid="image-failure-summary">
            共 {total} 张图片：成功 {readyTotal} 张（已引用本地文件），失败 {failedList.length} 张（暂保留在线链接）。
          </p>

          {failedList.length > 0 ? (
            <div className="overflow-x-auto">
              <table className="fail-table">
                <thead>
                  <tr>
                    <th>序号</th>
                    <th>原图地址（点击复制完整 URL）</th>
                    <th>失败原因</th>
                    <th>当前引用</th>
                  </tr>
                </thead>
                <tbody>
                  {failedList.map((item, idx) => {
                    const url = item.originalUrl || (item.sourceRef.type === 'url' ? item.sourceRef.key : `(内嵌图片 ${item.imageId})`);
                    return (
                      <tr key={item.imageId} data-image-id={item.imageId}>
                        <td>{idx + 1}</td>
                        <td>
                          <button
                            type="button"
                            className="fail-url-btn"
                            title={`点击复制完整地址：${url}`}
                            data-role="copy-image-url"
                            data-full-url={url}
                            onClick={() => copyFullUrl(url)}
                          >
                            {truncateUrl(url)}
                          </button>
                        </td>
                        <td data-testid="image-error-message">{item.errorMessage || item.errorCode || '图片下载失败'}</td>
                        <td>{url.startsWith('http') ? '保留在线链接' : '已移除/未引用'}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          ) : (
            <p className="rounded bg-slate-50 p-3 text-xs text-slate-500">当前没有下载失败的图片。</p>
          )}

          {copiedUrl ? (
            <p className="mt-2 mb-0 text-xs text-emerald-700" role="status" data-testid="copy-url-feedback">
              已复制完整地址：{copiedUrl}
            </p>
          ) : null}

          {confirmingRemove ? (
            <div className="remove-confirm-box" data-testid="remove-confirm-box" role="alertdialog" aria-label="确认移除失败图片引用">
              <span>确认从 Markdown 中移除剩余 {failedList.length} 张失败图片的引用语法？（不影响其他正文）</span>
              <button type="button" className="btn btn-sm btn-danger" data-role="confirm-remove-failed" onClick={handleConfirmRemove}>
                确认移除
              </button>
              <button type="button" className="btn btn-sm btn-ghost" data-role="cancel-remove-failed" onClick={() => setConfirmingRemove(false)}>
                取消
              </button>
            </div>
          ) : null}

          {removedMessage ? (
            <p className="mt-2 mb-0 text-xs font-medium text-emerald-700" role="status" data-testid="removed-images-notice">
              {removedMessage}
            </p>
          ) : null}
          {removedCountNotice !== null && removedCountNotice !== undefined && removedCountNotice > 0 ? (
            <p className="mt-1 mb-0 text-xs text-slate-600" data-testid="removed-count-prop-notice">
              已累计移除 {removedCountNotice} 条失败图片引用。
            </p>
          ) : null}
        </div>

        <div className="dialog-footer">
          {onClose ? (
            <button type="button" className="btn btn-ghost" onClick={onClose}>
              关闭
            </button>
          ) : null}
          <button
            type="button"
            className="btn btn-secondary"
            data-role="retry-failed-images"
            disabled={failedList.length === 0}
            onClick={() => onRetryFailed(failedList)}
          >
            重试失败项
          </button>
          <button
            type="button"
            className="btn btn-danger"
            data-role="request-remove-failed"
            disabled={failedList.length === 0}
            onClick={() => setConfirmingRemove(true)}
          >
            移除失败图片引用
          </button>
        </div>
      </div>
    </div>
  );
}
