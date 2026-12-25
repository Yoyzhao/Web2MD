import { cloneElement, isValidElement, useEffect, useRef, useState } from 'react';
import type { CSSProperties, MouseEvent as ReactMouseEvent, ReactNode } from 'react';

export interface SplitPaneProps {
  splitRatio?: number;
  onSplitRatioChange: (ratio: number) => void;
  left: ReactNode;
  right: ReactNode;
  narrowBreakpoint?: number;
}

function clampRatio(value: number): number {
  if (!Number.isFinite(value)) return 0.5;
  return Math.min(0.8, Math.max(0.2, value));
}

function applyPaneStyle(node: ReactNode, style: CSSProperties): ReactNode {
  if (!isValidElement(node)) return node;
  const el = node as React.ReactElement<{ style?: CSSProperties }>;
  return cloneElement(el, { style: { ...(el.props.style || {}), ...style } });
}

/**
 * 左右分栏容器：50:50 默认、20%～80% 拖拽与双击/键盘/等宽按钮复位（ratio 持久化回调），<1024px 显示左右栏快速切换。
 */
export function SplitPane(props: SplitPaneProps) {
  const { splitRatio = 0.5, onSplitRatioChange, left, right, narrowBreakpoint = 1024 } = props;
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [narrow, setNarrow] = useState(() => (typeof window !== 'undefined' ? window.innerWidth < narrowBreakpoint : false));
  const [narrowPane, setNarrowPane] = useState<'left' | 'right'>('left');
  const dragCleanupsRef = useRef<Array<() => void>>([]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    function onResize() {
      setNarrow(window.innerWidth < narrowBreakpoint);
    }
    window.addEventListener('resize', onResize);
    return () => {
      window.removeEventListener('resize', onResize);
      for (const fn of dragCleanupsRef.current.splice(0)) fn();
    };
  }, [narrowBreakpoint]);

  const ratio = clampRatio(splitRatio);

  function resetEqual() {
    onSplitRatioChange(0.5);
  }

  function onDividerMouseDown(e: ReactMouseEvent<HTMLDivElement>) {
    e.preventDefault();
    for (const fn of dragCleanupsRef.current.splice(0)) fn();

    const container = containerRef.current;
    if (!container) return;

    const onMove = (ev: MouseEvent) => {
      const rect = container.getBoundingClientRect();
      if (rect.width <= 0) return;
      const next = clampRatio((ev.clientX - rect.left) / rect.width);
      onSplitRatioChange(Math.round(next * 1000) / 1000);
    };
    const cleanup = () => {
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', onUp);
      dragCleanupsRef.current = dragCleanupsRef.current.filter((fn) => fn !== cleanup);
    };
    const onUp = () => {
      cleanup();
    };

    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
    dragCleanupsRef.current.push(cleanup);
  }

  const leftHidden = narrow && narrowPane !== 'left';
  const rightHidden = narrow && narrowPane !== 'right';

  const leftWidth = narrow ? '100%' : `${(ratio * 100).toFixed(2)}%`;
  const rightWidth = narrow ? '100%' : `${((1 - ratio) * 100).toFixed(2)}%`;

  return (
    <div className="w2m-split-wrap" style={{ display: 'flex', flexDirection: 'column', flex: 1, minHeight: 0 }}>
      {narrow ? (
        <div className="mb-2 flex items-center gap-2" role="group" aria-label="窄屏左右栏快速切换" data-testid="narrow-pane-switch">
          <span className="text-xs text-slate-500">窄屏切换：</span>
          <div className="seg-group" role="radiogroup" aria-label="窄屏面板选择">
            <button
              type="button"
              role="radio"
              className="seg-item"
              data-narrow-pane="left"
              aria-checked={narrowPane === 'left'}
              onClick={() => setNarrowPane('left')}
            >
              左栏
            </button>
            <button
              type="button"
              role="radio"
              className="seg-item"
              data-narrow-pane="right"
              aria-checked={narrowPane === 'right'}
              onClick={() => setNarrowPane('right')}
            >
              右栏
            </button>
          </div>
          <button type="button" className="btn btn-sm btn-ghost" onClick={resetEqual} style={{ marginLeft: 'auto' }}>
            等宽复位
          </button>
        </div>
      ) : null}

      <div className="split-container" ref={containerRef} data-testid="split-container" data-split-ratio={ratio}>
        {applyPaneStyle(left, {
          width: leftWidth,
          flex: narrow ? '1 1 100%' : `0 0 calc(${leftWidth} - 5px)`,
          display: leftHidden ? 'none' : undefined,
        })}

        <div
          className="split-divider"
          role="separator"
          aria-orientation="vertical"
          aria-label="调整左右栏宽度（双击恢复等宽）"
          aria-valuenow={Math.round(ratio * 100)}
          tabIndex={0}
          data-testid="split-divider"
          title="拖拽调整宽度（20%～80%），双击恢复 50:50 等宽"
          onMouseDown={onDividerMouseDown}
          onDoubleClick={resetEqual}
          onKeyDown={(e) => {
            if (e.key === 'ArrowLeft') {
              e.preventDefault();
              onSplitRatioChange(clampRatio(Math.round((ratio - 0.05) * 100) / 100));
            } else if (e.key === 'ArrowRight') {
              e.preventDefault();
              onSplitRatioChange(clampRatio(Math.round((ratio + 0.05) * 100) / 100));
            } else if (e.key === 'Home') {
              e.preventDefault();
              resetEqual();
            }
          }}
          style={{ display: narrow ? 'none' : undefined }}
        >
          <span className="divider-grip" />
        </div>

        {applyPaneStyle(right, {
          width: rightWidth,
          flex: narrow ? '1 1 100%' : `0 0 calc(${rightWidth} - 5px)`,
          display: rightHidden ? 'none' : undefined,
        })}
      </div>
    </div>
  );
}
