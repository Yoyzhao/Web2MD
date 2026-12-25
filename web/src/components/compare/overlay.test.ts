// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, createElement } from 'react';
import type { ReactElement } from 'react';
import { createRoot } from 'react-dom/client';
import type { Root } from 'react-dom/client';
import { REMOVED_REGION_CATEGORIES } from '../../types/models';
import type { RemovedRegion, RemovedRegionCategory } from '../../types/models';
import { OverlayManager, styleForCategory } from './OverlayManager';
import { LeftPanel } from './LeftPanel';
import type { LeftPanelProps } from './LeftPanel';

(globalThis as unknown as { IS_REACT_ACT_ENVIRONMENT: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

function rectOf(left: number, top: number, width: number, height: number): DOMRect {
  return { x: left, y: top, left, top, right: left + width, bottom: top + height, width, height, toJSON: () => ({}) } as DOMRect;
}

function makeRegion(uid: string, category: RemovedRegionCategory, extra: Partial<RemovedRegion> = {}): RemovedRegion {
  return {
    uid,
    category,
    reasonLabel: `原因-${category}`,
    excludeSelector: category === 'manual' || category === 'manual-css' ? `.sel-${uid}` : null,
    ...extra,
  };
}

interface ListenerRecord {
  add: number;
  remove: number;
}

function trackListeners() {
  const counts = new Map<string, ListenerRecord>();
  const proto = EventTarget.prototype;
  const origAdd = proto.addEventListener;
  const origRemove = proto.removeEventListener;

  const addSpy = vi.spyOn(proto, 'addEventListener').mockImplementation(function (
    this: EventTarget,
    type: string,
    listener: EventListenerOrEventListenerObject | null,
    options?: boolean | AddEventListenerOptions,
  ) {
    if (typeof listener === 'function') {
      const key = `${listener.name}|${type}|${typeof options === 'object' ? Boolean(options?.capture) : Boolean(options)}`;
      const rec = counts.get(key) || { add: 0, remove: 0 };
      rec.add += 1;
      counts.set(key, rec);
    }
    return origAdd.call(this, type, listener, options as never);
  });

  const removeSpy = vi.spyOn(proto, 'removeEventListener').mockImplementation(function (
    this: EventTarget,
    type: string,
    listener: EventListenerOrEventListenerObject | null,
    options?: boolean | EventListenerOptions,
  ) {
    if (typeof listener === 'function') {
      const key = `${listener.name}|${type}|${typeof options === 'object' ? Boolean(options?.capture) : Boolean(options)}`;
      const rec = counts.get(key) || { add: 0, remove: 0 };
      rec.remove += 1;
      counts.set(key, rec);
    }
    return origRemove.call(this, type, listener, options as never);
  });

  return {
    snapshotActiveFor(fnNames: string[]) {
      let active = 0;
      for (const [key, rec] of counts) {
        if (fnNames.some((n) => key.startsWith(`${n}|`))) {
          active += rec.add - rec.remove;
        }
      }
      return active;
    },
    restore() {
      addSpy.mockRestore();
      removeSpy.mockRestore();
    },
  };
}

const cleanups: Array<() => void> = [];

beforeEach(() => {
  document.body.innerHTML = '';
});

afterEach(() => {
  while (cleanups.length) {
    const fn = cleanups.pop();
    try {
      fn?.();
    } catch {
      // ignore cleanup errors
    }
  }
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('T-030 三色去噪覆盖层 OverlayManager 与 LeftPanel 集成', () => {
  it('9 种 category 颜色、角标与点击行为精确映射契约（manual 红斜纹恢复、manual-css 只提示编辑入口、其余只弹说明）', () => {
    const styles = REMOVED_REGION_CATEGORIES.map((category) => ({
      category,
      style: styleForCategory(makeRegion(String(100 + REMOVED_REGION_CATEGORIES.indexOf(category)), category)),
    }));
    expect(styles.length).toBe(9);

    for (const { category, style } of styles) {
      expect(style.colorClass === 'mark-manual' || style.colorClass === 'mark-auto').toBe(true);
      expect(style.badgeText.trim().length).toBeGreaterThan(0);
      if (category === 'manual') {
        expect(style.colorClass).toBe('mark-manual');
        expect(style.badgeText).toBe('已排除');
        expect(style.clickableBehavior).toBe('remove-exclude');
      } else if (category === 'manual-css') {
        expect(style.colorClass).toBe('mark-auto');
        expect(style.badgeText).toBe('手动 CSS 忽略');
        expect(style.clickableBehavior).toBe('open-css-settings');
      } else {
        expect(style.colorClass).toBe('mark-auto');
        expect(style.clickableBehavior).toBe('show-explanation');
        if (category === 'outside-lock') expect(style.badgeText).toBe('未在选取范围内');
        else expect(style.badgeText).toBe(`原因-${category}`);
      }
    }

    // DOM 点击分发验证
    const container = document.createElement('div');
    const iframe = document.createElement('iframe');
    container.appendChild(iframe);
    document.body.appendChild(container);

    const doc = document.implementation.createHTMLDocument('preview');
    REMOVED_REGION_CATEGORIES.forEach((cat, i) => {
      const el = doc.createElement('section');
      el.setAttribute('data-w2m-uid', String(i + 1));
      el.textContent = `区块 ${cat}`;
      el.getBoundingClientRect = () => rectOf(20, 20 + i * 50, 220, 32);
      doc.body.appendChild(el);
    });
    const innerCountBefore = doc.body.querySelectorAll('*').length;

    Object.defineProperty(iframe, 'contentDocument', { get: () => doc, configurable: true });
    iframe.getBoundingClientRect = () => rectOf(110, 210, 780, 580);
    container.getBoundingClientRect = () => rectOf(100, 200, 800, 600);

    const onRemoveExclude = vi.fn();
    const onOpenCssSettings = vi.fn();
    const onExplain = vi.fn();
    const regions = REMOVED_REGION_CATEGORIES.map((cat, i) => makeRegion(String(i + 1), cat));

    const mgr = new OverlayManager({
      container,
      iframe,
      sandbox: 'allow-same-origin',
      removedRegions: regions,
      callbacks: { onRemoveExclude, onOpenCssSettings, onExplain },
    });
    mgr.start();
    cleanups.push(() => mgr.destroy());

    const overlayLayer = container.querySelector<HTMLElement>('[data-testid="overlay-layer"]')!;
    expect(overlayLayer).not.toBeNull();
    expect(overlayLayer.style.pointerEvents).toBe('none');

    // 不往 iframe 文档内插入任何覆盖元素
    expect(doc.body.querySelectorAll('*').length).toBe(innerCountBefore);
    expect(doc.body.querySelector('.mark-box-abs')).toBeNull();

    // 坐标 = 元素 rect + (iframeRect - containerRect)：20 + 10 = 30，20 + 10 = 30
    const manualBox = overlayLayer.querySelector<HTMLElement>('[data-overlay-box="1"]')!;
    expect(manualBox.classList.contains('mark-manual')).toBe(true);
    expect(manualBox.style.left).toBe('30px');
    expect(manualBox.style.top).toBe('30px');

    // 点击 manual 触发移除 excludeSelector 回调
    act(() => (overlayLayer.querySelector('button[data-category="manual"]') as HTMLButtonElement).click());
    expect(onRemoveExclude).toHaveBeenCalledTimes(1);
    expect(onRemoveExclude.mock.calls[0][0]).toBe('.sel-1');
    expect(onExplain).not.toHaveBeenCalled();

    // 点击 manual-css 只出说明（含编辑入口指引），不触发 remove 回调
    act(() => (overlayLayer.querySelector('button[data-category="manual-css"]') as HTMLButtonElement).click());
    expect(onRemoveExclude).toHaveBeenCalledTimes(1);
    expect(onExplain).toHaveBeenCalledTimes(1);
    const popover = overlayLayer.querySelector<HTMLElement>('[data-overlay-popover]')!;
    expect(popover.textContent).toContain('手动 CSS 忽略');
    expect(popover.textContent).toContain('.sel-2');
    const editBtn = popover.querySelector<HTMLButtonElement>('[data-overlay-open-css]')!;
    expect(editBtn.textContent).toContain('高级设置');
    act(() => editBtn.click());
    expect(onOpenCssSettings).toHaveBeenCalledTimes(1);
    expect(onOpenCssSettings.mock.calls[0][0]).toBe('.sel-2');
    act(() => (popover.querySelector('[data-overlay-close]') as HTMLButtonElement).click());
    expect(overlayLayer.querySelector('[data-overlay-popover]')).toBeNull();

    // 其余 7 种（含 outside-lock）点击只弹说明 Popover，0 次状态修改回调
    for (const cat of REMOVED_REGION_CATEGORIES.filter((c) => c !== 'manual' && c !== 'manual-css')) {
      const badge = overlayLayer.querySelector<HTMLButtonElement>(`button[data-category="${cat}"]`)!;
      if (cat === 'outside-lock') expect(badge.textContent).toBe('未在选取范围内');
      act(() => badge.click());
      expect(overlayLayer.querySelector('[data-overlay-popover]')).not.toBeNull();
    }
    expect(onExplain.mock.calls.length).toBe(1 + 7);
    expect(onRemoveExclude).toHaveBeenCalledTimes(1);

    // pickedExcludeStack 显示层补齐：即使 removedRegions 汇总省略了 manual 记录，当前排除栈中的规则仍显示红标且点击移除对应 selector
    const extraDoc = document.implementation.createHTMLDocument('supplement');
    const adBox = extraDoc.createElement('div');
    adBox.className = 'ad-slot';
    adBox.textContent = '被排除广告';
    adBox.getBoundingClientRect = () => rectOf(15, 25, 180, 40);
    extraDoc.body.appendChild(adBox);
    Object.defineProperty(iframe, 'contentDocument', { get: () => extraDoc, configurable: true });
    mgr.update({ removedRegions: [makeRegion('1', 'outside-lock')], pickedExcludeStack: ['.ad-slot'] });
    const supBtn = container.querySelector<HTMLButtonElement>('button[data-manual-selector=".ad-slot"]');
    expect(supBtn).not.toBeNull();
    expect(supBtn!.textContent).toBe('已排除');
    expect(supBtn!.classList.contains('mark-badge-manual')).toBe(true);
    act(() => supBtn!.click());
    expect(onRemoveExclude).toHaveBeenLastCalledWith('.ad-slot', '');
    // 恢复原始 doc 引用供后续锁定区外补充测试
    Object.defineProperty(iframe, 'contentDocument', { get: () => doc, configurable: true });

    // 锁定区外补充：锁定根之外顶层块级兄弟（宽>4 高>4 且含文本）补浅灰标记；小尺寸块不补
    const lockDoc = document.implementation.createHTMLDocument('lock');
    const lockRoot = lockDoc.createElement('main');
    lockRoot.setAttribute('data-w2m-uid', '999');
    lockRoot.textContent = '锁定正文';
    lockRoot.getBoundingClientRect = () => rectOf(150, 60, 300, 200);
    lockDoc.body.appendChild(lockRoot);

    const bigSibling = lockDoc.createElement('aside');
    bigSibling.setAttribute('data-w2m-uid', '888');
    bigSibling.textContent = '侧栏大块内容';
    bigSibling.getBoundingClientRect = () => rectOf(10, 60, 120, 200);
    lockDoc.body.appendChild(bigSibling);

    const tinySibling = lockDoc.createElement('div');
    tinySibling.setAttribute('data-w2m-uid', '777');
    tinySibling.textContent = '小';
    tinySibling.getBoundingClientRect = () => rectOf(10, 300, 3, 3);
    lockDoc.body.appendChild(tinySibling);

    Object.defineProperty(iframe, 'contentDocument', { get: () => lockDoc, configurable: true });
    mgr.update({ removedRegions: [], includeTargetUid: '999', includeSelector: '#lock' });
    expect(container.querySelector('[data-testid="lock-ribbon"]')).not.toBeNull();
    const outsideBoxes = container.querySelectorAll('[data-outside-supplement="1"]');
    expect(outsideBoxes.length).toBe(1);
    const outsideBtn = container.querySelector('button[data-overlay-outside-uid]') as HTMLButtonElement;
    expect(outsideBtn.textContent).toBe('未在选取范围内');
    act(() => outsideBtn.click());
    expect(onRemoveExclude).toHaveBeenCalledTimes(2);

    // >500 虚拟化窗口裁剪：只绘制与当前可视区相交的项
    const bigDoc = document.implementation.createHTMLDocument('big');
    const bigRegions: RemovedRegion[] = [];
    for (let i = 0; i < 600; i++) {
      const el = bigDoc.createElement('div');
      el.setAttribute('data-w2m-uid', String(2000 + i));
      el.textContent = `块 ${i}`;
      const visible = i % 2 === 0;
      el.getBoundingClientRect = () => (visible ? rectOf(10, (i % 20) * 20, 100, 15) : rectOf(10, 5000 + i, 100, 15));
      bigDoc.body.appendChild(el);
      bigRegions.push(makeRegion(String(2000 + i), 'feature', { reasonLabel: '特征去噪' }));
    }
    Object.defineProperty(iframe, 'contentDocument', { get: () => bigDoc, configurable: true });
    mgr.update({ removedRegions: bigRegions, includeTargetUid: null, includeSelector: '' });
    const drawnBoxes = container.querySelectorAll('div[data-overlay-box]');
    expect(drawnBoxes.length).toBe(300);
    expect(drawnBoxes.length).toBeLessThan(bigRegions.length);
  });

  it('rAF 滚动合并、监听器 add/remove 配对与覆盖层销毁清零（含 pending rAF 取消）', () => {
    const container = document.createElement('div');
    const iframe = document.createElement('iframe');
    container.appendChild(iframe);
    document.body.appendChild(container);

    const doc = document.implementation.createHTMLDocument('rAF');
    const el = doc.createElement('p');
    el.setAttribute('data-w2m-uid', '5');
    el.getBoundingClientRect = () => rectOf(0, 10, 200, 30);
    doc.body.appendChild(el);
    Object.defineProperty(iframe, 'contentDocument', { get: () => doc, configurable: true });

    let rafCallback: FrameRequestCallback | null = null;
    const rafSpy = vi.fn((cb: FrameRequestCallback) => {
      rafCallback = cb;
      return 777;
    });
    const cancelSpy = vi.fn();
    vi.stubGlobal('requestAnimationFrame', rafSpy);
    vi.stubGlobal('cancelAnimationFrame', cancelSpy);

    const winAdd = vi.spyOn(window, 'addEventListener');
    const winRem = vi.spyOn(window, 'removeEventListener');
    const docAdd = vi.spyOn(doc, 'addEventListener');
    const docRem = vi.spyOn(doc, 'removeEventListener');
    const ifAdd = vi.spyOn(iframe, 'addEventListener');
    const ifRem = vi.spyOn(iframe, 'removeEventListener');
    try {
      const mgr = new OverlayManager({
        container,
        iframe,
        sandbox: 'allow-same-origin',
        removedRegions: [makeRegion('5', 'feature')],
      });
      mgr.start();
      expect(ifAdd.mock.calls.filter((c) => c[0] === 'load').length).toBe(1);
      expect(docAdd.mock.calls.filter((c) => c[0] === 'scroll').length).toBe(1);
      expect(winAdd.mock.calls.filter((c) => c[0] === 'resize').length).toBe(1);

      doc.dispatchEvent(new Event('scroll'));
      doc.dispatchEvent(new Event('scroll'));
      window.dispatchEvent(new Event('resize'));
      expect(rafSpy).toHaveBeenCalledTimes(1);
      expect(rafCallback).not.toBeNull();
      act(() => (rafCallback as unknown as FrameRequestCallback)(16));
      expect(rafSpy).toHaveBeenCalledTimes(1);

      // 再制造一个 pending rAF 后销毁，必须 cancelAnimationFrame、add/remove 次数严格相等且不再响应事件
      window.dispatchEvent(new Event('resize'));
      expect(rafSpy).toHaveBeenCalledTimes(2);
      mgr.destroy();
      expect(cancelSpy).toHaveBeenCalledWith(777);
      expect(ifRem.mock.calls.filter((c) => c[0] === 'load').length).toBe(1);
      expect(docRem.mock.calls.filter((c) => c[0] === 'scroll').length).toBe(1);
      expect(winRem.mock.calls.filter((c) => c[0] === 'resize').length).toBe(1);
      expect(container.querySelector('[data-testid="overlay-layer"]')).toBeNull();
      expect(mgr.getCleanupsCount()).toBe(0);

      rafSpy.mockClear();
      doc.dispatchEvent(new Event('scroll'));
      window.dispatchEvent(new Event('resize'));
      iframe.dispatchEvent(new Event('load'));
      expect(rafSpy).not.toHaveBeenCalled();

      // sandbox='' 时即使 contentDocument 非空也不挂载/访问标记层
      const isolated = new OverlayManager({
        container,
        iframe,
        sandbox: '',
        removedRegions: [makeRegion('5', 'manual')],
      });
      isolated.start();
      expect(container.querySelector('[data-testid="overlay-layer"]')).toBeNull();
      isolated.destroy();
    } finally {
      winAdd.mockRestore();
      winRem.mockRestore();
      docAdd.mockRestore();
      docRem.mockRestore();
      ifAdd.mockRestore();
      ifRem.mockRestore();
    }
  });

  it('LeftPanel 在切回 onlyInScope=true、切 HTML 源码、关闭 markRemoved 与卸载时立即清空覆盖层与监听', () => {
    const tracker = trackListeners();
    const host = document.createElement('div');
    document.body.appendChild(host);
    const root: Root = createRoot(host);
    cleanups.push(() => {
      act(() => root.unmount());
      host.remove();
      tracker.restore();
    });

    const baseProps: LeftPanelProps = {
      leftView: 'preview',
      onlyInScope: false,
      markRemoved: true,
      pointSelectActive: false,
      contentMode: 'smart',
      convertedSourceHtml: '<article><p>同源正文</p></article>',
      originalHtmlWithUids: '<div data-w2m-uid="42" class="ad">广告区块文字</div><article data-w2m-uid="43"><p>正文</p></article>',
      removedRegions: [makeRegion('42', 'manual', { excludeSelector: '.ad' })],
      docId: 'left-overlay-doc',
    };

    function injectDocAndLoad(containerEl: HTMLElement, mountFresh: boolean): HTMLIFrameElement {
      const iframe = containerEl.querySelector('iframe') as HTMLIFrameElement;
      expect(iframe.getAttribute('sandbox')).toBe('allow-same-origin');
      expect(iframe.getAttribute('sandbox')).not.toContain('allow-' + 'scripts');

      const previewDoc = document.implementation.createHTMLDocument('left-preview');
      const ad = previewDoc.createElement('div');
      ad.setAttribute('data-w2m-uid', '42');
      ad.textContent = '广告区块文字';
      ad.getBoundingClientRect = () => rectOf(10, 10, 200, 40);
      previewDoc.body.appendChild(ad);

      Object.defineProperty(iframe, 'contentDocument', { get: () => previewDoc, configurable: true });
      act(() => {
        iframe.dispatchEvent(new Event('load'));
      });
      if (mountFresh) {
        expect(containerEl.querySelector('[data-testid="overlay-layer"]')).not.toBeNull();
        expect(containerEl.querySelector('button[data-category="manual"]')?.textContent).toBe('已排除');
        // 覆盖节点不在 iframe 文档内
        expect(previewDoc.body.querySelectorAll('.mark-box-abs').length).toBe(0);
      }
      return iframe;
    }

    // 1) 切回 onlyInScope=true 立即清空
    act(() => {
      root.render(createElement(LeftPanel, baseProps) as ReactElement);
    });
    const hostContainer = host;
    injectDocAndLoad(hostContainer, true);
    act(() => {
      root.render(createElement(LeftPanel, { ...baseProps, onlyInScope: true }) as ReactElement);
    });
    expect(hostContainer.querySelector('[data-testid="overlay-layer"]')).toBeNull();
    expect(tracker.snapshotActiveFor(['onIframeLoad', 'scheduleRedraw'])).toBe(0);

    // 2) 切到 HTML 源码视图清空
    act(() => {
      root.render(createElement(LeftPanel, baseProps) as ReactElement);
    });
    const iframe2 = injectDocAndLoad(hostContainer, true);
    act(() => {
      root.render(createElement(LeftPanel, { ...baseProps, leftView: 'source' }) as ReactElement);
    });
    expect(iframe2.isConnected).toBe(false);
    expect(hostContainer.querySelector('[data-testid="overlay-layer"]')).toBeNull();
    expect(tracker.snapshotActiveFor(['onIframeLoad', 'scheduleRedraw'])).toBe(0);

    // 3) 关闭 markRemoved 清空
    act(() => {
      root.render(createElement(LeftPanel, baseProps) as ReactElement);
    });
    injectDocAndLoad(hostContainer, true);
    act(() => {
      root.render(createElement(LeftPanel, { ...baseProps, markRemoved: false }) as ReactElement);
    });
    expect(hostContainer.querySelector('[data-testid="overlay-layer"]')).toBeNull();
    expect(tracker.snapshotActiveFor(['onIframeLoad', 'scheduleRedraw'])).toBe(0);

    // 4) unmount 清空
    act(() => {
      root.render(createElement(LeftPanel, baseProps) as ReactElement);
    });
    injectDocAndLoad(hostContainer, true);
    act(() => {
      root.unmount();
    });
    expect(hostContainer.querySelector('[data-testid="overlay-layer"]')).toBeNull();
    expect(tracker.snapshotActiveFor(['onIframeLoad', 'scheduleRedraw'])).toBe(0);
  });
});
