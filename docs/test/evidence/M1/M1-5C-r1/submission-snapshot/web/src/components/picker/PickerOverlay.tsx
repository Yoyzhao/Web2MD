import { useEffect, useRef, useState } from 'react';
import type { PointDraft } from '../../state/sessionReducer';
import { adjustCandidate, buildUniqueSelector, formatCandidateLabel, promoteToBlockCandidate } from './pickerLogic';

export interface PickerOverlayProps {
  active: boolean;
  subMode?: 'include' | 'exclude';
  onSubModeChange?: (mode: 'include' | 'exclude') => void;
  leftView?: 'preview' | 'source';
  onLeftViewChange?: (view: 'preview' | 'source') => void;
  iframe?: HTMLIFrameElement | null;
  container?: HTMLElement | null;
  sandbox?: string;
  includeSelector?: string;
  includeTargetUid?: string | null;
  pickedExcludeStack?: string[];
  onlyInScope?: boolean;
  savedOnlyInScope?: boolean;
  keyDeps?: string | number;
  srcdoc?: string;
  onCommitDraft: (draft: Partial<PointDraft>) => void;
  onUndoExclude?: () => void;
  onResetAll?: () => void;
  onRemoveExcludeAt?: (index: number, selector: string) => void;
  onExit: () => void;
  onRestoreOnlyInScope?: (value: boolean) => void;
  onHoverCandidateChange?: (candidate: Element | null) => void;
  onDuplicateExclude?: (selector: string) => void;
}

function isEditableTarget(target: EventTarget | null): boolean {
  // 跨 realm 安全判定（iframe 内元素不是父窗口 Element 的 instanceof 实例）
  if (!target || (target as Node).nodeType !== 1) return false;
  const el = target as Element;
  const tag = el.tagName.toUpperCase();
  if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return true;
  if ((el as HTMLElement).isContentEditable || el.getAttribute('contenteditable') === 'true') return true;
  return Boolean(el.closest('.cm-editor, [contenteditable="true"], [contenteditable=""]'));
}

function safeContentDocument(iframe: HTMLIFrameElement, sandboxValue: string): Document | null {
  if (sandboxValue !== 'allow-same-origin') return null;
  try {
    return iframe.contentDocument;
  } catch {
    return null;
  }
}

function shortenSelector(sel: string, max = 42): string {
  return sel.length <= max ? sel : `${sel.slice(0, max - 1)}…`;
}

/**
 * 可视化点选器覆盖层：顶部单行点选条、排除 chips、悬停块级提升与父容器橙色高亮、捕获防跳转、
 * 父 window Escape/方向键监听（输入区不劫持方向键）与幂等全量清理。
 * 预览 iframe 沙箱权限令牌只接受 'allow-same-origin' 单值（无脚本权限令牌）。
 */
export function PickerOverlay(props: PickerOverlayProps) {
  const {
    active,
    subMode,
    onSubModeChange,
    leftView = 'preview',
    onLeftViewChange,
    iframe = null,
    container = null,
    sandbox,
    pickedExcludeStack = [],
    onlyInScope = true,
    savedOnlyInScope,
    keyDeps,
    srcdoc,
  } = props;

  const [localSubMode, setLocalSubMode] = useState<'include' | 'exclude'>('include');
  const [notice, setNotice] = useState<string | null>(null);
  const effectiveSubMode = subMode ?? localSubMode;

  const currentCandidateRef = useRef<Element | null>(null);
  const historyRef = useRef<Element[]>([]);
  const stackRef = useRef<string[]>(pickedExcludeStack);
  stackRef.current = pickedExcludeStack;
  const redrawRef = useRef<((el: Element | null) => void) | null>(null);
  const exitRef = useRef<() => void>(() => {});
  const cleanupRef = useRef<(() => void) | null>(null);
  const savedOnlyInScopeRef = useRef(onlyInScope);

  const onlyInScopeRef = useRef(onlyInScope);
  onlyInScopeRef.current = onlyInScope;
  const savedOnlyInScopePropRef = useRef(savedOnlyInScope);
  savedOnlyInScopePropRef.current = savedOnlyInScope;

  const callbacksRef = useRef({
    onSubModeChange,
    onLeftViewChange,
    onCommitDraft: props.onCommitDraft,
    onUndoExclude: props.onUndoExclude,
    onResetAll: props.onResetAll,
    onRemoveExcludeAt: props.onRemoveExcludeAt,
    onExit: props.onExit,
    onRestoreOnlyInScope: props.onRestoreOnlyInScope,
    onHoverCandidateChange: props.onHoverCandidateChange,
    onDuplicateExclude: props.onDuplicateExclude,
  });
  callbacksRef.current = {
    onSubModeChange,
    onLeftViewChange,
    onCommitDraft: props.onCommitDraft,
    onUndoExclude: props.onUndoExclude,
    onResetAll: props.onResetAll,
    onRemoveExcludeAt: props.onRemoveExcludeAt,
    onExit: props.onExit,
    onRestoreOnlyInScope: props.onRestoreOnlyInScope,
    onHoverCandidateChange: props.onHoverCandidateChange,
    onDuplicateExclude: props.onDuplicateExclude,
  };

  // 进入点选会话时捕获进入前 onlyInScope（外部传 savedOnlyInScope 时优先）
  useEffect(() => {
    if (active) {
      savedOnlyInScopeRef.current =
        savedOnlyInScopePropRef.current !== undefined ? savedOnlyInScopePropRef.current : onlyInScopeRef.current;
      currentCandidateRef.current = null;
      historyRef.current = [];
      setNotice(null);
    }
  }, [active]);

  useEffect(() => {
    if (!active) return;
    if (leftView === 'source') {
      callbacksRef.current.onLeftViewChange?.('preview');
      return;
    }

    const targetIframe = iframe;
    const effectiveSandbox = sandbox !== undefined ? sandbox : targetIframe?.getAttribute('sandbox') || '';
    if (!targetIframe || effectiveSandbox !== 'allow-same-origin') return;
    const frameEl: HTMLIFrameElement = targetIframe;
    const host: HTMLElement = container || frameEl.parentElement || document.body;

    const box = document.createElement('div');
    box.className = 'pick-hover-box';
    box.setAttribute('data-testid', 'pick-hover-box');
    box.style.display = 'none';
    box.style.position = 'absolute';
    box.style.outline = '2px solid #F59E0B';
    box.style.background = 'rgba(245, 158, 11, 0.08)';

    const tag = document.createElement('div');
    tag.className = 'pick-tag';
    tag.setAttribute('data-testid', 'pick-hover-tag');
    tag.style.display = 'none';
    tag.style.position = 'absolute';

    host.appendChild(box);
    host.appendChild(tag);

    let disposed = false;
    let rafId: number | null = null;
    let pendingMouseTarget: EventTarget | null = null;
    let boundDoc: Document | null = null;
    let docCheckTimer: ReturnType<typeof setInterval> | null = null;
    const docCleanups: Array<() => void> = [];
    const cleanups: Array<() => void> = [];

    function currentDoc(): Document {
      return boundDoc || docMaybeFallback();
    }

    function docMaybeFallback(): Document {
      return frameEl.contentDocument || document;
    }

    function currentBoundary(): Element {
      const d = currentDoc();
      return d.body || d.documentElement;
    }

    function drawHover(el: Element | null) {
      if (disposed) return;
      if (!el) {
        box.style.display = 'none';
        tag.style.display = 'none';
        return;
      }
      const offsetParentEl = (box.offsetParent as HTMLElement | null) || host;
      const iframeRect = frameEl.getBoundingClientRect();
      const hostRect = offsetParentEl.getBoundingClientRect();
      const r = el.getBoundingClientRect();
      const left = iframeRect.left - hostRect.left + r.left;
      const top = iframeRect.top - hostRect.top + r.top;

      box.style.left = `${Math.round(left)}px`;
      box.style.top = `${Math.round(top)}px`;
      box.style.width = `${Math.max(0, Math.round(r.width))}px`;
      box.style.height = `${Math.max(0, Math.round(r.height))}px`;
      box.style.display = 'block';

      tag.textContent = formatCandidateLabel(el);
      tag.style.left = `${Math.round(left)}px`;
      tag.style.top = `${Math.round(Math.max(0, top - 24))}px`;
      tag.style.display = 'block';
    }

    redrawRef.current = drawHover;

    function setCandidate(next: Element | null, resetHistory: boolean) {
      currentCandidateRef.current = next;
      if (resetHistory) historyRef.current = [];
      drawHover(next);
      callbacksRef.current.onHoverCandidateChange?.(next);
    }

    function onHoverEvent(e: Event) {
      const raw = (e as MouseEvent).target;
      const promoted = promoteToBlockCandidate(raw, currentBoundary());
      if (promoted) setCandidate(promoted, true);
    }

    function onMouseMove(e: MouseEvent) {
      pendingMouseTarget = e.target;
      if (rafId !== null) return;
      if (typeof requestAnimationFrame === 'function') {
        rafId = requestAnimationFrame(() => {
          rafId = null;
          if (disposed) return;
          const promoted = promoteToBlockCandidate(pendingMouseTarget, currentBoundary());
          if (promoted) setCandidate(promoted, true);
        });
      } else {
        const promoted = promoteToBlockCandidate(pendingMouseTarget, currentBoundary());
        if (promoted) setCandidate(promoted, true);
      }
    }

    function adjustBy(direction: 'up' | 'down') {
      const boundary = currentBoundary();
      const base = currentCandidateRef.current || boundary;
      const next = adjustCandidate(base, direction, historyRef.current, boundary);
      currentCandidateRef.current = next;
      drawHover(next);
      callbacksRef.current.onHoverCandidateChange?.(next);
    }

    const commitForCandidate = (candidate: Element) => {
      const selector = buildUniqueSelector(currentDoc(), candidate, currentBoundary());
      const uid = candidate.getAttribute('data-w2m-uid');

      if (effectiveSubMode === 'include') {
        callbacksRef.current.onCommitDraft({
          includeSelector: selector,
          includeTargetUid: uid,
        });
        setNotice(`已提交正文锁定候选：${selector}（手改保护开启时将先请求确认）`);
        return;
      }

      const currentStack = stackRef.current;
      if (currentStack.includes(selector)) {
        setNotice(`已排除该项（${shortenSelector(selector)}），未重复追加`);
        callbacksRef.current.onDuplicateExclude?.(selector);
        return;
      }
      callbacksRef.current.onCommitDraft({
        pickedExcludeStack: [...currentStack, selector],
      });
      setNotice(`已提交排除规则：${shortenSelector(selector)}`);
    };

    function onClickCapture(e: MouseEvent) {
      e.preventDefault();
      e.stopPropagation();

      const rawTarget = e.target;
      let candidate: Element | null;
      // 用户通过 ↑/↓ 调整过粒度且点击落在调整候选内时使用调整后的候选，否则按当前点击目标提升块级容器
      if (
        historyRef.current.length > 0 &&
        currentCandidateRef.current &&
        rawTarget !== null &&
        typeof (rawTarget as Node).nodeType === 'number' &&
        currentCandidateRef.current.contains(rawTarget as Node)
      ) {
        candidate = currentCandidateRef.current;
      } else {
        candidate = promoteToBlockCandidate(rawTarget, currentBoundary());
      }
      if (!candidate || candidate.tagName === 'HTML') return;
      commitForCandidate(candidate);
    }

    function onSubmitCapture(e: Event) {
      e.preventDefault();
      e.stopPropagation();
    }

    function onKeyDownCapture(e: KeyboardEvent) {
      if (disposed) return;
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        exitRef.current();
        return;
      }
      if (e.key !== 'ArrowUp' && e.key !== 'ArrowDown') return;
      if (isEditableTarget(e.target)) return; // 输入框/文本域/CodeMirror 内不劫持方向键
      e.preventDefault();
      e.stopPropagation();
      adjustBy(e.key === 'ArrowUp' ? 'up' : 'down');
    }

    function listenDoc(target: EventTarget, type: string, fn: EventListener) {
      target.addEventListener(type, fn, true);
      docCleanups.push(() => {
        target.removeEventListener(type, fn, true);
      });
    }

    function unbindCurrentDoc() {
      for (let i = docCleanups.length - 1; i >= 0; i--) {
        try {
          docCleanups[i]();
        } catch {
          // 忽略单点解绑异常
        }
      }
      docCleanups.length = 0;
      boundDoc = null;
    }

    function bindCurrentDoc() {
      if (disposed) return;
      const fresh = safeContentDocument(frameEl, effectiveSandbox);
      if (fresh === boundDoc) return;
      unbindCurrentDoc();
      boundDoc = fresh;
      if (fresh) {
        listenDoc(fresh, 'mouseover', onHoverEvent as EventListener);
        listenDoc(fresh, 'mousemove', onMouseMove as EventListener);
        listenDoc(fresh, 'click', onClickCapture as EventListener);
        listenDoc(fresh, 'submit', onSubmitCapture);
        listenDoc(fresh, 'keydown', onKeyDownCapture as EventListener);
      } else {
        drawHover(null);
      }
    }

    window.addEventListener('keydown', onKeyDownCapture as EventListener, true);
    cleanups.push(() => {
      window.removeEventListener('keydown', onKeyDownCapture as EventListener, true);
    });

    frameEl.addEventListener('load', bindCurrentDoc, false);
    cleanups.push(() => {
      frameEl.removeEventListener('load', bindCurrentDoc, false);
    });

    bindCurrentDoc();
    // srcdoc 异步加载可能替换 contentDocument 文档实例；指针比较无变化时零开销返回
    docCheckTimer = setInterval(() => {
      bindCurrentDoc();
    }, 150);

    const cleanupNow = () => {
      if (disposed) return;
      if (docCheckTimer !== null) {
        clearInterval(docCheckTimer);
        docCheckTimer = null;
      }
      unbindCurrentDoc();
      disposed = true;
      if (rafId !== null) {
        if (typeof cancelAnimationFrame === 'function') cancelAnimationFrame(rafId);
        else clearTimeout(rafId as unknown as ReturnType<typeof setTimeout>);
        rafId = null;
      }
      for (let i = cleanups.length - 1; i >= 0; i--) {
        try {
          cleanups[i]();
        } catch {
          // 忽略单点清理异常
        }
      }
      cleanups.length = 0;
      box.remove();
      tag.remove();
      if (redrawRef.current === drawHover) redrawRef.current = null;
      currentCandidateRef.current = null;
      historyRef.current = [];
      callbacksRef.current.onHoverCandidateChange?.(null);
    };

    cleanupRef.current = cleanupNow;

    exitRef.current = () => {
      const saved = savedOnlyInScopeRef.current;
      cleanupNow();
      callbacksRef.current.onExit();
      callbacksRef.current.onRestoreOnlyInScope?.(saved);
    };

    return () => {
      cleanupNow();
      if (cleanupRef.current === cleanupNow) cleanupRef.current = null;
    };
  }, [active, effectiveSubMode, leftView, iframe, container, sandbox, keyDeps, srcdoc]);

  function triggerAdjust(direction: 'up' | 'down') {
    if (!iframe) return;
    const effectiveSb = sandbox !== undefined ? sandbox : iframe.getAttribute('sandbox') || '';
    const doc = safeContentDocument(iframe, effectiveSb);
    const boundary = doc?.body || doc?.documentElement;
    if (!boundary) return;
    const base = currentCandidateRef.current || boundary;
    const next = adjustCandidate(base, direction, historyRef.current, boundary);
    currentCandidateRef.current = next;
    redrawRef.current?.(next);
    callbacksRef.current.onHoverCandidateChange?.(next);
  }

  if (!active) return null;

  return (
    <>
      <div className="picker-bar" data-testid="picker-bar" role="region" aria-label="点选操作条" style={{ order: -1, flexShrink: 0 }}>
        <div className="seg-group" role="radiogroup" aria-label="点选子模式">
          {(['include', 'exclude'] as const).map((mode) => (
            <button
              key={mode}
              type="button"
              role="radio"
              className="seg-item"
              data-point-mode={mode}
              aria-checked={effectiveSubMode === mode}
              onClick={() => {
                if (onSubModeChange) onSubModeChange(mode);
                else setLocalSubMode(mode);
              }}
            >
              {mode === 'include' ? '点选正文' : '点选排除'}
            </button>
          ))}
        </div>

        <span className="picker-tip" data-testid="picker-tip" title={effectiveSubMode === 'include' ? '点击要转换的正文块 · ↑/↓ 调范围' : '点击要去掉的区块 · ↑/↓ 调范围'}>
          {effectiveSubMode === 'include' ? '点击要转换的正文块 · ↑/↓ 调范围' : '点击要去掉的区块 · ↑/↓ 调范围'}
        </span>

        <button type="button" className="btn btn-secondary btn-sm" data-role="picker-expand" title="扩大粒度（↑）" onClick={() => triggerAdjust('up')}>
          ↑ 扩大
        </button>
        <button
          type="button"
          className="btn btn-secondary btn-sm"
          data-role="picker-shrink"
          title="缩小粒度（↓）"
          onClick={() => triggerAdjust('down')}
        >
          ↓ 缩小
        </button>
        <button
          type="button"
          className="btn btn-ghost btn-sm"
          data-role="picker-undo"
          disabled={pickedExcludeStack.length === 0}
          onClick={() => {
            if (props.onUndoExclude) props.onUndoExclude();
            else props.onCommitDraft({ pickedExcludeStack: pickedExcludeStack.slice(0, -1) });
          }}
        >
          撤销上次
        </button>
        <button
          type="button"
          className="btn btn-ghost btn-sm"
          data-role="picker-reset"
          onClick={() => {
            if (props.onResetAll) props.onResetAll();
            else props.onCommitDraft({ includeSelector: '', includeTargetUid: null, pickedExcludeStack: [] });
          }}
        >
          全部重置
        </button>
        <button
          type="button"
          className="btn btn-primary btn-sm"
          data-role="picker-done"
          onClick={() => {
            exitRef.current();
          }}
        >
          完成
        </button>
      </div>

      {pickedExcludeStack.length > 0 ? (
        <div className="chips-bar" data-testid="picker-chips-bar" style={{ order: -1, flexShrink: 0 }}>
          <span className="chips-label">点选排除</span>
          <div className="chips-list" aria-label="当前点选排除栈">
            {pickedExcludeStack.map((sel, idx) => (
              <span key={`${sel}-${idx}`} className="chip" data-chip-index={idx} title={sel}>
                <span className="chip-text">
                  #{idx + 1} {shortenSelector(sel, 32)}
                </span>
                <button
                  type="button"
                  className="chip-close"
                  aria-label={`移除第 ${idx + 1} 条排除规则`}
                  data-role="remove-chip"
                  data-chip-index={idx}
                  onClick={() => {
                    if (props.onRemoveExcludeAt) props.onRemoveExcludeAt(idx, sel);
                    else props.onCommitDraft({ pickedExcludeStack: pickedExcludeStack.filter((_, i) => i !== idx) });
                  }}
                >
                  ×
                </button>
              </span>
            ))}
          </div>
        </div>
      ) : null}

      {notice ? (
        <div className="px-3 py-1 text-xs" role="status" data-testid="picker-notice" style={{ background: 'var(--pick-bar-bg)', color: 'var(--text-warning)', order: -1 }}>
          {notice}
        </div>
      ) : null}
    </>
  );
}
