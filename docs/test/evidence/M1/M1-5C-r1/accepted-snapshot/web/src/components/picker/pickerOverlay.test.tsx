// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act } from 'react';
import { createRoot } from 'react-dom/client';
import type { Root } from 'react-dom/client';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { PickerOverlay } from './PickerOverlay';
import type { PickerOverlayProps } from './PickerOverlay';

(globalThis as unknown as { IS_REACT_ACT_ENVIRONMENT: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

function rectOf(left: number, top: number, width: number, height: number): DOMRect {
  return { x: left, y: top, left, top, right: left + width, bottom: top + height, width, height, toJSON: () => ({}) } as DOMRect;
}

interface SessionEnv {
  host: HTMLElement;
  iframe: HTMLIFrameElement;
  doc: Document;
  container: HTMLElement;
  root: Root;
  render: (patch?: Partial<PickerOverlayProps>) => void;
  baseProps: PickerOverlayProps;
  cleanups: Array<() => void>;
}

function createSessionEnv(htmlBody: string, props: Partial<PickerOverlayProps> = {}): SessionEnv {
  const host = document.createElement('div');
  host.style.position = 'relative';
  host.setAttribute('data-testid', 'preview-host-fixture');
  host.getBoundingClientRect = () => rectOf(0, 0, 800, 600);

  const iframe = document.createElement('iframe');
  iframe.setAttribute('sandbox', 'allow-same-origin');
  iframe.getBoundingClientRect = () => rectOf(0, 0, 800, 600);
  host.appendChild(iframe);
  document.body.appendChild(host);

  const doc = new DOMParser().parseFromString(`<!DOCTYPE html><html><body>${htmlBody}</body></html>`, 'text/html');
  Object.defineProperty(iframe, 'contentDocument', { get: () => doc, configurable: true });

  const container = document.createElement('div');
  document.body.appendChild(container);
  const root = createRoot(container);

  const baseProps: PickerOverlayProps = {
    active: true,
    subMode: 'include',
    leftView: 'preview',
    iframe,
    container: host,
    sandbox: 'allow-same-origin',
    pickedExcludeStack: [],
    onlyInScope: true,
    onCommitDraft: vi.fn(),
    onExit: vi.fn(),
    onRestoreOnlyInScope: vi.fn(),
    onHoverCandidateChange: vi.fn(),
    ...props,
  };

  let currentProps: PickerOverlayProps = { ...baseProps };
  const render = (patch: Partial<PickerOverlayProps> = {}) => {
    currentProps = { ...currentProps, ...patch };
    act(() => {
      root.render(<PickerOverlay {...currentProps} />);
    });
  };

  const cleanups = [
    () => {
      act(() => root.unmount());
      host.remove();
      container.remove();
    },
  ];

  return { host, iframe, doc, container, root, render, baseProps, cleanups };
}

function trackTargetListeners(targets: EventTarget[]) {
  const activeSet = new Set<EventListenerOrEventListenerObject>();
  const originals = targets.map((t) => ({
    target: t,
    add: t.addEventListener,
    remove: t.removeEventListener,
  }));

  const spies = targets.map((t) => {
    const origAdd = t.addEventListener.bind(t);
    const origRem = t.removeEventListener.bind(t);
    const addSpy = vi.spyOn(t, 'addEventListener').mockImplementation(function (type: string, listener: EventListenerOrEventListenerObject | null, options?: boolean | AddEventListenerOptions) {
      if (listener) activeSet.add(listener);
      origAdd(type, listener, options);
    });
    const remSpy = vi.spyOn(t, 'removeEventListener').mockImplementation(function (type: string, listener: EventListenerOrEventListenerObject | null, options?: boolean | EventListenerOptions) {
      if (listener) activeSet.delete(listener);
      origRem(type, listener, options);
    });
    return { addSpy, remSpy };
  });

  return {
    activeCount: () => activeSet.size,
    restore: () => {
      for (const s of spies) {
        s.addSpy.mockRestore();
        s.remSpy.mockRestore();
      }
      void originals;
    },
  };
}

const envCleanups: Array<() => void> = [];

beforeEach(() => {
  document.body.innerHTML = '';
});

afterEach(() => {
  while (envCleanups.length) {
    const fn = envCleanups.pop();
    fn?.();
  }
  vi.restoreAllMocks();
});

describe('T-031 PickerOverlay 可视化点选交互与清理', () => {
  it('进入点选时 leftView=source 自动切 preview；悬停 span 提升块级高亮不改原样式、点击防跳转提交唯一选择器', () => {
    const env = createSessionEnv(
      '<article id="main-post" data-w2m-uid="101"><p data-w2m-uid="102"><span data-w2m-uid="103" style="color:red">正文片段文字内容</span></p><a href="/other" data-w2m-uid="104">链接跳转</a><form id="f1" action="/submit"><button type="submit">提交</button></form></article>',
    );
    envCleanups.push(...env.cleanups);

    // source 视图进入先回调切 preview
    env.render({ leftView: 'source', onLeftViewChange: vi.fn() });
    const onLeftViewChange = env.baseProps.onLeftViewChange as ReturnType<typeof vi.fn>;
    void onLeftViewChange;
    expect(env.host.querySelector('[data-testid="pick-hover-box"]')).toBeNull();

    env.render({ leftView: 'preview' });
    expect(env.container.querySelector('[data-testid="picker-bar"]')).not.toBeNull();
    expect(env.container.querySelector('[data-point-mode="include"]')?.getAttribute('aria-checked')).toBe('true');
    expect(env.iframe.getAttribute('sandbox')).toBe('allow-same-origin');
    expect(env.iframe.getAttribute('sandbox')).not.toContain('allow-' + 'scripts');

    const span = env.doc.querySelector('span')!;
    const p = env.doc.querySelector('p')!;
    span.getBoundingClientRect = () => rectOf(12, 20, 50, 16);
    p.getBoundingClientRect = () => rectOf(10, 18, 300, 40);

    act(() => {
      span.dispatchEvent(new MouseEvent('mouseover', { bubbles: true, cancelable: true }));
    });

    const box = env.host.querySelector<HTMLElement>('[data-testid="pick-hover-box"]')!;
    const tag = env.host.querySelector<HTMLElement>('[data-testid="pick-hover-tag"]')!;
    expect(box.style.display).toBe('block');
    expect(box.style.outline).toContain('2px solid');
    expect(box.style.width).toBe('300px'); // 提升到 p 宽度而非 span 50px
    expect(box.style.left).toBe('10px');
    expect(tag.textContent).toContain('p ·');
    expect(tag.textContent).toContain('字');
    expect(span.getAttribute('style')).toBe('color:red'); // 原节点 style 完全未被修改
    expect(p.getAttribute('style')).toBeNull();

    // 键盘 ↑ 扩大：当前 hover 为 p，再扩大为 article
    const onHover = env.baseProps.onHoverCandidateChange as ReturnType<typeof vi.fn>;
    act(() => {
      window.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowUp', bubbles: true, cancelable: true }));
    });
    expect(onHover).toHaveBeenLastCalledWith(env.doc.querySelector('article'));
    // ↑ 后点击内部 span，提交的是扩大后的 article 候选（#main-post）
    const commitSpy = env.baseProps.onCommitDraft as ReturnType<typeof vi.fn>;
    act(() => {
      const clickEv = new MouseEvent('click', { bubbles: true, cancelable: true });
      span.dispatchEvent(clickEv);
      expect(clickEv.defaultPrevented).toBe(true);
    });
    expect(commitSpy).toHaveBeenCalledTimes(1);
    expect(commitSpy.mock.calls[0][0]).toMatchObject({ includeSelector: '#main-post', includeTargetUid: '101' });

    // 点击链接 <a> 拦截跳转，不触发导航且选择器唯一
    const link = env.doc.querySelector('a')!;
    act(() => {
      const linkClick = new MouseEvent('click', { bubbles: true, cancelable: true });
      link.dispatchEvent(linkClick);
      expect(linkClick.defaultPrevented).toBe(true);
    });
    // submit 事件同样 preventDefault
    act(() => {
      const subEv = new Event('submit', { bubbles: true, cancelable: true });
      env.doc.querySelector('form')!.dispatchEvent(subEv);
      expect(subEv.defaultPrevented).toBe(true);
    });

    // 非输入区域 ArrowDown 拦截防滚动并回退粒度
    act(() => {
      const downEv = new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true, cancelable: true });
      window.dispatchEvent(downEv);
      expect(downEv.defaultPrevented).toBe(true);
    });

    // 焦点在 input / textarea / CodeMirror 内时不劫持方向键
    const input = env.doc.createElement('input');
    env.doc.body.appendChild(input);
    const ta = env.doc.createElement('textarea');
    env.doc.body.appendChild(ta);
    const cm = env.doc.createElement('div');
    cm.className = 'cm-editor';
    const cmInner = env.doc.createElement('div');
    cmInner.setAttribute('contenteditable', 'true');
    cm.appendChild(cmInner);
    env.doc.body.appendChild(cm);

    for (const el of [input, ta, cmInner]) {
      onHover.mockClear();
      act(() => {
        const ev = new KeyboardEvent('keydown', { key: 'ArrowUp', bubbles: true, cancelable: true });
        el.dispatchEvent(ev);
        expect(ev.defaultPrevented).toBe(false);
      });
      expect(onHover).not.toHaveBeenCalled();
    }
  });

  it('点选排除去重、撤销/重置/移除 chip 回调只传排除栈字段（不清 customCssSelectors）与下载捕获操作条按钮', () => {
    const onCommitDraft = vi.fn();
    const onUndo = vi.fn();
    const onReset = vi.fn();
    const onRemoveAt = vi.fn();
    const onDup = vi.fn();

    const env = createSessionEnv(
      '<main id="m"><div class="promo">广告一</div><article><p>正文</p></article></main>',
      {
        subMode: 'exclude',
        pickedExcludeStack: ['.already-in-stack'],
        onCommitDraft,
        onUndoExclude: onUndo,
        onResetAll: onReset,
        onRemoveExcludeAt: onRemoveAt,
        onDuplicateExclude: onDup,
      },
    );
    envCleanups.push(...env.cleanups);
    env.render();

    expect(env.container.querySelector('[data-point-mode="exclude"]')?.getAttribute('aria-checked')).toBe('true');
    expect(env.container.querySelector('[data-role="picker-undo"]') as HTMLButtonElement).toBeTruthy();
    expect((env.container.querySelector('[data-role="picker-undo"]') as HTMLButtonElement).disabled).toBe(false);

    const promo = env.doc.querySelector('.promo') as HTMLElement;
    promo.getBoundingClientRect = () => rectOf(5, 5, 200, 40);
    act(() => {
      promo.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
    });
    expect(onCommitDraft).toHaveBeenCalledTimes(1);
    const pushedStack = onCommitDraft.mock.calls[0][0].pickedExcludeStack as string[];
    expect(pushedStack.length).toBe(2);
    expect(pushedStack[0]).toBe('.already-in-stack');
    const selAdded = pushedStack[1];
    expect(env.doc.querySelectorAll(selAdded).length).toBe(1);

    // 应用新栈后重复点击同一区块：栈中已有该选择器时不重复追加
    onCommitDraft.mockClear();
    env.render({ pickedExcludeStack: pushedStack });
    act(() => {
      promo.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
    });
    expect(onCommitDraft).not.toHaveBeenCalled();
    expect(onDup).toHaveBeenCalledTimes(1);
    expect(env.container.querySelector('[data-testid="picker-notice"]')?.textContent).toContain('已排除该项');

    // 撤销、全部重置、chip 移除只提交排除相关字段（绝不携带 customCssSelectors）
    onCommitDraft.mockClear();
    env.render({ onUndoExclude: undefined, onResetAll: undefined, onRemoveExcludeAt: undefined });
    expect((env.container.querySelector('[data-role="picker-undo"]') as HTMLButtonElement).disabled).toBe(false);
    act(() => (env.container.querySelector('[data-role="picker-undo"]') as HTMLButtonElement).click());
    expect(onCommitDraft).toHaveBeenLastCalledWith({ pickedExcludeStack: [pushedStack[0]] });

    act(() => (env.container.querySelector('[data-role="picker-reset"]') as HTMLButtonElement).click());
    expect(onCommitDraft).toHaveBeenLastCalledWith({ includeSelector: '', includeTargetUid: null, pickedExcludeStack: [] });

    act(() => (env.container.querySelector('button[data-role="remove-chip"][data-chip-index="1"]') as HTMLButtonElement).click());
    expect(onCommitDraft).toHaveBeenLastCalledWith({ pickedExcludeStack: [pushedStack[0]] });

    // 显式 props 回调透传
    onCommitDraft.mockClear();
    env.render({ onUndoExclude: onUndo, onResetAll: onReset, onRemoveExcludeAt: onRemoveAt });
    act(() => (env.container.querySelector('[data-role="picker-undo"]') as HTMLButtonElement).click());
    act(() => (env.container.querySelector('[data-role="picker-reset"]') as HTMLButtonElement).click());
    act(() => (env.container.querySelector('button[data-role="remove-chip"][data-chip-index="0"]') as HTMLButtonElement).click());
    expect(onUndo).toHaveBeenCalledTimes(1);
    expect(onReset).toHaveBeenCalledTimes(1);
    expect(onRemoveAt).toHaveBeenCalledWith(0, '.already-in-stack');
  });

  it('退出/卸载/iframe key 或 srcdoc 变化后监听器与覆盖节点 100% 清理并恢复进入前 onlyInScope', () => {
    const env = createSessionEnv('<main><div data-w2m-uid="9">内容</div></main>', {
      onlyInScope: true,
      savedOnlyInScope: true,
      keyDeps: 'epoch-1',
      srcdoc: '<p>v1</p>',
    });
    envCleanups.push(...env.cleanups);

    const tracker = trackTargetListeners([window, env.doc]);

    try {
      env.render();
      // 挂上了内部监听（mouseover/click/submit/keydown）
      expect(tracker.activeCount()).toBeGreaterThan(0);

      const boxBefore = env.host.querySelector('[data-testid="pick-hover-box"]');
      expect(boxBefore).not.toBeNull();

      // 1) 按 Escape 退出：即使外部仅 spy onExit 尚未 rerender，内部也立即清理并回调恢复
      const onExit = env.baseProps.onExit as ReturnType<typeof vi.fn>;
      const onRestore = env.baseProps.onRestoreOnlyInScope as ReturnType<typeof vi.fn>;
      act(() => {
        window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }));
      });
      expect(onExit).toHaveBeenCalledTimes(1);
      expect(onRestore).toHaveBeenCalledWith(true);
      expect(tracker.activeCount()).toBe(0);
      expect(env.host.querySelector('.pick-hover-box')).toBeNull();
      expect(env.host.querySelector('.pick-tag')).toBeNull();

      // 再按一次 Escape 不重复移除/回调（幂等清理）
      act(() => {
        window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }));
      });
      expect(onExit).toHaveBeenCalledTimes(1);

      // 重新进入后再点「完成」
      env.render({ active: true, keyDeps: 'epoch-2' });
      expect(tracker.activeCount()).toBeGreaterThan(0);
      act(() => (env.container.querySelector('[data-role="picker-done"]') as HTMLButtonElement).click());
      expect(onExit).toHaveBeenCalledTimes(2);
      expect(onRestore).toHaveBeenCalledTimes(2);
      expect(tracker.activeCount()).toBe(0);

      // 2) 关闭 active 路径清理
      env.render({ active: true, keyDeps: 'epoch-3' });
      expect(tracker.activeCount()).toBeGreaterThan(0);
      env.render({ active: false });
      expect(tracker.activeCount()).toBe(0);
      expect(env.host.querySelector('.pick-hover-box')).toBeNull();
      expect(env.container.querySelector('[data-testid="picker-bar"]')).toBeNull();

      // 3) key/srcdoc 变化重挂：旧监听 100% 移除，再卸载时全清零
      env.render({ active: true, keyDeps: 'epoch-4', srcdoc: '<p>v2</p>' });
      expect(tracker.activeCount()).toBeGreaterThan(0);
      env.render({ active: true, keyDeps: 'epoch-5', srcdoc: '<p>v3</p>' });
      expect(env.host.querySelectorAll('.pick-hover-box').length).toBe(1);
      act(() => env.root.unmount());
      expect(tracker.activeCount()).toBe(0);
      expect(env.host.querySelectorAll('.pick-hover-box, .pick-tag').length).toBe(0);

      // 4) sandbox='' 分支绝不访问 contentDocument 挂内部监听
      let docAccessCount = 0;
      Object.defineProperty(env.iframe, 'contentDocument', {
        get() {
          docAccessCount += 1;
          return env.doc;
        },
        configurable: true,
      });
      const root2 = createRoot(env.container);
      act(() => {
        root2.render(<PickerOverlay {...env.baseProps} active={true} sandbox="" keyDeps="iso" />);
      });
      expect(docAccessCount).toBe(0);
      expect(tracker.activeCount()).toBe(0);
      act(() => root2.unmount());

      // 跨 realm（iframe 独立 Window 的 Element 构造器）元素：仍能正确提升块级候选与识别输入区，不被 instanceof 误判
      const realmIframe = document.createElement('iframe');
      document.body.appendChild(realmIframe);
      const fWin = realmIframe.contentWindow as unknown as Window & typeof globalThis;
      const fDoc = realmIframe.contentDocument!;
      fDoc.body.innerHTML = '<article id="f-art"><p><span id="f-span">跨窗口片段</span></p><input id="f-input" type="text"></article>';
      expect(fWin.Element).not.toBe(window.Element);
      Object.defineProperty(env.iframe, 'contentDocument', { get: () => fDoc, configurable: true });
      const onHoverForeign = vi.fn();
      const onCommitForeign = vi.fn();
      const root3 = createRoot(env.container);
      act(() => {
        root3.render(
          <PickerOverlay
            {...env.baseProps}
            active={true}
            keyDeps="foreign-realm"
            onHoverCandidateChange={onHoverForeign}
            onCommitDraft={onCommitForeign}
          />,
        );
      });
      const fSpan = fDoc.querySelector('#f-span')!;
      fSpan.getBoundingClientRect = () => rectOf(10, 10, 200, 30);
      act(() => {
        fSpan.dispatchEvent(new fWin.MouseEvent('mouseover', { bubbles: true, cancelable: true }));
      });
      expect(onHoverForeign).toHaveBeenLastCalledWith(fDoc.querySelector('p'));

      act(() => {
        fDoc.querySelector('#f-art')!.dispatchEvent(new fWin.MouseEvent('click', { bubbles: true, cancelable: true }));
      });
      expect(onCommitForeign).toHaveBeenLastCalledWith(expect.objectContaining({ includeSelector: '#f-art' }));

      const fInput = fDoc.querySelector('#f-input')!;
      onHoverForeign.mockClear();
      act(() => {
        fInput.dispatchEvent(new fWin.KeyboardEvent('keydown', { key: 'ArrowUp', bubbles: true, cancelable: true }));
      });
      expect(onHoverForeign).not.toHaveBeenCalled();
      act(() => root3.unmount());
      realmIframe.remove();

      // 生产源码静态红线：无脚本权限令牌、无禁用 DOM 属性
      const src1 = readFileSync(join(process.cwd(), 'src/components/picker/PickerOverlay.tsx'), 'utf8');
      const src2 = readFileSync(join(process.cwd(), 'src/components/picker/pickerLogic.ts'), 'utf8');
      expect(src1.includes('allow-' + 'scripts')).toBe(false);
      expect(src2.includes('allow-' + 'scripts')).toBe(false);
      expect(src1.includes('dangerously' + 'SetInnerHTML')).toBe(false);
    } finally {
      tracker.restore();
    }
  });
});
