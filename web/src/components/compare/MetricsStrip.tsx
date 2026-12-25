import { useState } from 'react';
import type { ContentMode, FunnelMetrics, QualityWarningAction } from '../../types/models';

export interface MetricsStripProps {
  metrics: FunnelMetrics;
  contentMode?: ContentMode;
  hasLock?: boolean;
  onQualityAction?: (action: QualityWarningAction) => void;
  onSwitchContentMode?: (mode: ContentMode) => void;
  onAdjustSettings?: () => void;
}

type PopoverKind = 'scope' | 'markdown' | null;

const COUNT_ITEMS: Array<{ key: 'images' | 'tables' | 'codeBlocks' | 'headings' | 'textChars'; label: string; short: string }> = [
  { key: 'images', label: '图片', short: '图' },
  { key: 'tables', label: '表格', short: '表' },
  { key: 'codeBlocks', label: '代码块', short: '代码' },
  { key: 'headings', label: '标题', short: '标题' },
  { key: 'textChars', label: '有效字数', short: '字' },
];

/**
 * 三段漏斗统计条（原型 .metrics-strip）：原始输入 → 转换源 → Markdown 五键计数与三段耗时，
 * 范围/去噪裁减与转换差异按钮弹出说明 Popover 与快捷动作。
 */
export function MetricsStrip(props: MetricsStripProps) {
  const { metrics, contentMode = 'smart', onQualityAction, onSwitchContentMode, onAdjustSettings } = props;
  const [openPopover, setOpenPopover] = useState<PopoverKind>(null);

  function togglePopover(kind: Exclude<PopoverKind, null>) {
    setOpenPopover((prev) => (prev === kind ? null : kind));
  }

  return (
    <div className="panel metrics-strip" aria-label="三段漏斗统计" data-testid="metrics-strip" data-total-ms={metrics.totalMs} style={{ position: 'relative' }}>
      <div className="funnel-stage" data-stage="original">
        <span className="funnel-label">原始输入</span>
        <div className="funnel-metrics" data-testid="funnel-original">
          {COUNT_ITEMS.map((it) => (
            <span className="fm" key={it.key} title={`${it.label} ${metrics.original[it.key]}`}>
              <span className="fm-k">{it.short}</span> <b>{metrics.original[it.key]}</b>
            </span>
          ))}
        </div>
      </div>

      <span className="funnel-arrow" aria-hidden="true">→</span>

      <div className="funnel-stage" data-stage="source">
        <span className="funnel-label">转换源</span>
        <div className="funnel-metrics" data-testid="funnel-source">
          {COUNT_ITEMS.map((it) => (
            <span className="fm" key={it.key} title={`${it.label} ${metrics.source[it.key]}`}>
              <span className="fm-k">{it.short}</span> <b>{metrics.source[it.key]}</b>
            </span>
          ))}
        </div>
      </div>

      <button
        type="button"
        className="funnel-diff"
        data-testid="diff-scope-btn"
        aria-expanded={openPopover === 'scope'}
        title="查看原始输入到转换源的范围/去噪裁减原因与找回方式"
        onClick={() => togglePopover('scope')}
      >
        范围/去噪裁减 ▾
      </button>

      <span className="funnel-arrow" aria-hidden="true">→</span>

      <div className="funnel-stage funnel-stage-final" data-stage="markdown">
        <span className="funnel-label">Markdown</span>
        <div className="funnel-metrics" data-testid="funnel-markdown">
          {COUNT_ITEMS.map((it) => (
            <span className="fm" key={it.key} title={`${it.label} ${metrics.markdown[it.key]}`}>
              <span className="fm-k">{it.short}</span> <b>{metrics.markdown[it.key]}</b>
            </span>
          ))}
        </div>
      </div>

      <button
        type="button"
        className="funnel-diff funnel-diff-md"
        data-testid="diff-md-btn"
        aria-expanded={openPopover === 'markdown'}
        title="查看转换源到 Markdown 的转换差异原因"
        onClick={() => togglePopover('markdown')}
      >
        转换差异 ▾
      </button>

      <div className="funnel-right">
        <span className="funnel-cost" data-testid="funnel-cost">
          预处理 {Math.round(metrics.pipelineMs)}ms · 转换 {Math.round(metrics.turndownMs)}ms · 总 {Math.round(metrics.totalMs)}ms
        </span>
        <button
          type="button"
          className="btn btn-ghost btn-sm"
          data-role="open-metrics-info"
          aria-expanded={openPopover !== null}
          onClick={() => togglePopover(openPopover ? openPopover : 'scope')}
        >
          归因说明
        </button>
      </div>

      {openPopover ? (
        <div
          className="proto-popover"
          role="region"
          aria-label="漏斗差异归因说明"
          data-testid="metrics-popover"
          style={{ position: 'absolute', top: 'calc(100% + 4px)', left: 12, width: 'min(480px, 92vw)' }}
        >
          <div className="popover-head">
            <strong>{openPopover === 'scope' ? '范围/去噪裁减说明' : '转换源 → Markdown 转换差异说明'}</strong>
            <button type="button" className="btn btn-sm btn-ghost" aria-label="关闭漏斗说明" onClick={() => setOpenPopover(null)}>
              ×
            </button>
          </div>
          <div className="popover-content text-xs leading-relaxed" style={{ padding: 12 }}>
            {openPopover === 'scope' ? (
              <>
                <p className="mt-0 mb-2">
                  原始输入与转换源差额来自当前内容模式（{contentMode === 'smart' ? '智能正文' : contentMode === 'denoised-full' ? '全文去噪' : '原始全文'}）范围决策、导航/页脚/广告/悬浮清理、隐藏重复副本去重与锁定/排除规则。
                </p>
                <ul className="m-0 mb-2 list-disc pl-4">
                  {COUNT_ITEMS.map((it) => {
                    const diff = metrics.original[it.key] - metrics.source[it.key];
                    return (
                      <li key={it.key}>
                        {it.label}：原始 {metrics.original[it.key]} → 转换源 {metrics.source[it.key]}（差额 {diff >= 0 ? '-' : '+'}
                        {Math.abs(diff)}）
                      </li>
                    );
                  })}
                </ul>
              </>
            ) : (
              <>
                <p className="mt-0 mb-2">
                  转换源经 Turndown 序列化为 Markdown 后，标签本身不进入正文文本，图片/表格/代码块与正文标题按 Markdown 语法统计（已剥离文首出处块再计数，用户手改会体现在最终 Markdown 计数中）。
                </p>
                <ul className="m-0 mb-2 list-disc pl-4">
                  {COUNT_ITEMS.map((it) => (
                    <li key={it.key}>
                      {it.label}：转换源 {metrics.source[it.key]} → Markdown {metrics.markdown[it.key]}
                    </li>
                  ))}
                </ul>
              </>
            )}

            <div className="mt-2 flex flex-wrap gap-2">
              <button
                type="button"
                className="btn btn-sm btn-secondary"
                data-action="view-original"
                onClick={() => {
                  setOpenPopover(null);
                  onQualityAction?.('view-original');
                }}
              >
                查看完整原网页对照
              </button>
              {contentMode !== 'denoised-full' && openPopover === 'scope' ? (
                <button
                  type="button"
                  className="btn btn-sm btn-secondary"
                  data-role="switch-denoised-full"
                  onClick={() => {
                    setOpenPopover(null);
                    onSwitchContentMode?.('denoised-full');
                  }}
                >
                  {contentMode === 'smart' ? '正文偏窄？切换全文去噪' : '对比全文去噪模式'}
                </button>
              ) : null}
              {onAdjustSettings ? (
                <button type="button" className="btn btn-sm btn-ghost" onClick={onAdjustSettings}>
                  调整高级设置参数
                </button>
              ) : null}
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
