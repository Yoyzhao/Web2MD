// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, useEffect, useReducer, useState } from 'react';
import type { ReactNode } from 'react';
import { createRoot } from 'react-dom/client';
import type { Root } from 'react-dom/client';
import type { ConversionResult, ConversionSettings, FunnelMetrics, SourceDocument } from '../types/models';
import { createInitialSessionState, sessionReducer } from '../state/sessionReducer';
import type { SessionAction, SessionState } from '../state/sessionReducer';
import { createSessionController } from '../state/sessionController';
import type { SessionController } from '../state/sessionController';
import { SessionContext } from '../state/sessionContext';
import type { ApiAdapter } from '../api/types';
import { buildMetadataBlock } from '../core/metadata/frontmatter';
import { MetricsStrip } from '../components/compare/MetricsStrip';
import { SplitPane } from '../components/compare/SplitPane';
import { WorkbenchPage } from './WorkbenchPage';

(globalThis as unknown as { IS_REACT_ACT_ENVIRONMENT: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

if (typeof Range !== 'undefined') {
  if (!Range.prototype.getClientRects) Range.prototype.getClientRects = () => ({ length: 0, item: () => null }) as unknown as DOMRectList;
  if (!Range.prototype.getBoundingClientRect) Range.prototype.getBoundingClientRect = () => ({ x: 0, y: 0, left: 0, top: 0, right: 0, bottom: 0, width: 0, height: 0, toJSON: () => ({}) }) as DOMRect;
}
if (typeof window !== 'undefined' && !window.ResizeObserver) {
  class StubRO {
    observe(): void {}
    unobserve(): void {}
    disconnect(): void {}
  }
  (window as unknown as { ResizeObserver: typeof StubRO }).ResizeObserver = StubRO;
}

const FORBIDDEN_SCRIPT_TOKEN = 'allow-' + 'scripts';

function rectOf(left: number, top: number, width: number, height: number): DOMRect {
  return { x: left, y: top, left, top, right: left + width, bottom: top + height, width, height, toJSON: () => ({}) } as DOMRect;
}

function makeMetrics(oText = 120, sText = 100, mText = 95): FunnelMetrics {
  return {
    original: { images: 2, tables: 1, codeBlocks: 1, headings: 3, textChars: oText },
    source: { images: 1, tables: 1, codeBlocks: 1, headings: 2, textChars: sText },
    markdown: { images: 1, tables: 1, codeBlocks: 1, headings: 2, textChars: mText },
    pipelineMs: 12,
    turndownMs: 4,
    totalMs: 18,
  };
}

async function fakeConvert(source: SourceDocument, settings: ConversionSettings): Promise<ConversionResult> {
  const doc = new DOMParser().parseFromString(source.html, 'text/html');
  const includeText = settings.includeSelector
    ? Array.from(doc.querySelectorAll(settings.includeSelector))
        .map((e) => e.textContent || '')
        .join(' ')
    : '';
  const rawBody = settings.includeSelector
    ? `## 锁定正文\n\n${includeText || '锁定内容'}`
    : settings.contentMode === 'smart'
      ? `## 智能正文\n\n${(doc.querySelector('article')?.textContent || doc.body.textContent || '').trim()}`
      : `## ${settings.contentMode === 'denoised-full' ? '全文去噪' : '原始全文'}\n\n${(doc.body.textContent || '').trim()}`;

  const bodyWithStack = settings.pickedExcludeStack.length > 0 ? `${rawBody}\n\n（点选排除 ${settings.pickedExcludeStack.length} 项）` : rawBody;
  const sourceMeta = {
    title: source.title || '测试文档',
    source: source.baseUrl || null,
    author: null,
    published: null,
    created: '2026-12-25',
  };
  const metadataBlock = buildMetadataBlock(sourceMeta, settings.metadataStyle);
  const metrics = makeMetrics(
    (doc.body.textContent || '').replace(/\s+/g, '').length,
    rawBody.replace(/\s+/g, '').length,
    rawBody.replace(/\s+/g, '').length,
  );

  return {
    rawBodyMarkdown: bodyWithStack,
    metadataBlock,
    metadataLength: metadataBlock.length,
    markdown: metadataBlock + bodyWithStack,
    isDirty: false,
    metrics,
    removedRegions: [
      { uid: '9001', category: 'feature', reasonLabel: '分词特征去噪', excludeSelector: null },
      { uid: '9002', category: 'float', reasonLabel: '悬浮挂件过滤', excludeSelector: null },
    ],
    sourceMeta,
    warnings: [],
  };
}

function makeFakeApi(): ApiAdapter {
  const pngBytes = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 1, 2, 3]);
  return {
    checkHealth: vi.fn(async () => ({ status: 'ok' as const, version: '0.1.0', apiVersion: 'v1' as const })),
    fetchByUrl: vi.fn(async (req) => ({
      html: '<article><h1>远程标题</h1><p>远程正文内容足够长用于测试完整工作台渲染效果。</p></article>',
      baseUrl: req.url,
      finalUrl: req.url,
      title: '远程标题',
      charset: 'utf-8',
      sourceType: 'url' as const,
      warnings: [],
    })),
    parseFile: vi.fn(async (file: File) => ({
      sourceType: 'html' as const,
      html: '<article><h1>文件标题</h1><p>来自本地文件的正文内容用于验证文件输入完整链路。</p></article>',
      baseUrl: 'https://file.example.com/page',
      title: file.name || '文件标题',
      charset: 'utf-8',
      warnings: [],
      resourceSetId: '1'.repeat(32),
      resources: [],
    })),
    downloadImages: vi.fn(async (req: import('../types/api').ImageDownloadRequest) => {
      const items = req.items.map((it, idx) => {
        const hex = String(idx + 1).padStart(32, '0');
        return {
          clientKey: it.clientKey,
          status: 'ready' as const,
          fileName: `img-${String(idx + 1).padStart(3, '0')}.png`,
          relativePath: `images/img-${String(idx + 1).padStart(3, '0')}.png`,
          mimeType: 'image/png',
          ext: 'png',
          byteSize: pngBytes.byteLength,
          resourceId: hex,
          previewUrl: `/api/v1/resources/${hex}`,
          fromCache: false,
          error: null,
        };
      });
      return {
        batchId: 'f'.repeat(32),
        items,
        summary: { total: items.length, ready: items.length, failed: 0, skipped: 0 },
      };
    }),
    fetchResourceBytes: vi.fn(async () => ({ bytes: pngBytes, mimeType: 'image/png' })),
  } as unknown as ApiAdapter;
}

interface Store {
  getState: () => SessionState;
  controller: SessionController;
  apply: (action: SessionAction) => void;
  subscribe: (fn: () => void) => () => void;
}

function createStore(api: ApiAdapter): Store {
  let state = createInitialSessionState();
  const listeners = new Set<() => void>();
  const dispatch = (action: SessionAction) => {
    state = sessionReducer(state, action);
    for (const fn of listeners) fn();
  };
  const controller = createSessionController(dispatch, {
    api,
    getState: () => state,
    prefsStorage: null,
    debounceMs: 10,
    convert: fakeConvert,
  });
  return {
    getState: () => state,
    controller,
    apply: dispatch,
    subscribe: (fn) => {
      listeners.add(fn);
      return () => listeners.delete(fn);
    },
  };
}

function ReactiveProvider(props: { store: Store; api: ApiAdapter; resetNotice?: string | null }) {
  const [, force] = useReducer((n: number) => n + 1, 0);
  const { store } = props;
  useEffect(() => store.subscribe(() => force()), [store]);
  return (
    <SessionContext.Provider
      value={{
        state: props.store.getState(),
        controller: props.store.controller,
        resetNotice: props.resetNotice ?? null,
        dismissResetNotice: () => undefined,
      }}
    >
      <WorkbenchPage api={props.api} />
    </SessionContext.Provider>
  );
}

const liveRoots: Array<{ root: Root; el: HTMLElement; store?: Store }> = [];

function mountNode(node: ReactNode, store?: Store): HTMLElement {
  const el = document.createElement('div');
  document.body.appendChild(el);
  const root = createRoot(el);
  liveRoots.push({ root, el, store });
  act(() => root.render(node));
  return el;
}

async function waitFor(cond: () => boolean, label: string, timeoutMs = 4000): Promise<void> {
  const start = Date.now();
  while (!cond()) {
    if (Date.now() - start > timeoutMs) throw new Error('等待超时：' + label);
    await act(async () => {
      await new Promise((r) => setTimeout(r, 20));
    });
  }
}

let origIframeContentDocDesc: PropertyDescriptor | undefined;
let previewDocByIframe: WeakMap<HTMLIFrameElement, Document>;

beforeEach(() => {
  document.body.innerHTML = '';
  previewDocByIframe = new WeakMap();
  origIframeContentDocDesc = Object.getOwnPropertyDescriptor(HTMLIFrameElement.prototype, 'contentDocument');
  Object.defineProperty(HTMLIFrameElement.prototype, 'contentDocument', {
    configurable: true,
    get(this: HTMLIFrameElement) {
      if (this.getAttribute('title') === '输入网页预览') {
        let doc = previewDocByIframe.get(this);
        if (!doc) {
          const html = this.getAttribute('srcdoc') || '<body></body>';
          doc = new DOMParser().parseFromString(html, 'text/html');
          doc.querySelectorAll('*').forEach((el, idx) => {
            (el as HTMLElement).getBoundingClientRect = () => rectOf(10, 20 + (idx % 15) * 30, 300, 28);
          });
          previewDocByIframe.set(this, doc);
        }
        return doc;
      }
      return origIframeContentDocDesc?.get?.call(this) ?? null;
    },
  });
});

afterEach(async () => {
  for (const item of liveRoots.splice(0).reverse()) {
    await act(async () => item.root.unmount());
    item.store?.controller.dispose();
    item.el.remove();
  }
  if (origIframeContentDocDesc) {
    Object.defineProperty(HTMLIFrameElement.prototype, 'contentDocument', origIframeContentDocDesc);
  }
  vi.restoreAllMocks();
  window.localStorage.clear();
});

describe('T-032 MetricsStrip / SplitPane / 工作台完整组装集成', () => {
  it('MetricsStrip 三段五键计数与耗时展示、裁减/转换差异 Popover 与快捷动作', () => {
    const onQualityAction = vi.fn();
    const onSwitchContentMode = vi.fn();
    const container = mountNode(
      <MetricsStrip
        metrics={makeMetrics()}
        contentMode="smart"
        onQualityAction={onQualityAction}
        onSwitchContentMode={onSwitchContentMode}
      />,
    );

    const strip = container.querySelector('[data-testid="metrics-strip"]') as HTMLElement;
    expect(strip.querySelector('[data-stage="original"]')?.textContent).toContain('120');
    expect(strip.querySelector('[data-stage="source"]')?.textContent).toContain('100');
    expect(strip.querySelector('[data-stage="markdown"]')?.textContent).toContain('95');
    expect(strip.querySelector('[data-testid="funnel-cost"]')?.textContent).toContain('12ms');
    expect(strip.querySelector('[data-testid="funnel-cost"]')?.textContent).toContain('4ms');
    expect(strip.querySelector('[data-testid="funnel-cost"]')?.textContent).toContain('18ms');

    act(() => (strip.querySelector('[data-testid="diff-scope-btn"]') as HTMLButtonElement).click());
    expect(strip.querySelector('[data-testid="metrics-popover"]')).not.toBeNull();
    act(() => (strip.querySelector('button[data-action="view-original"]') as HTMLButtonElement).click());
    expect(onQualityAction).toHaveBeenCalledWith('view-original');

    act(() => (strip.querySelector('[data-testid="diff-scope-btn"]') as HTMLButtonElement).click());
    act(() => (strip.querySelector('[data-role="switch-denoised-full"]') as HTMLButtonElement).click());
    expect(onSwitchContentMode).toHaveBeenCalledWith('denoised-full');

    act(() => (strip.querySelector('[data-testid="diff-md-btn"]') as HTMLButtonElement).click());
    expect(strip.querySelector('[data-testid="metrics-popover"]')?.textContent).toContain('转换差异');
  });

  it('SplitPane 50:50 默认、拖拽 20%～80% 夹紧、双击等宽与 <1024px 窄屏左右切换', () => {
    const onRatio = vi.fn();
    function Host() {
      const [ratio, setRatio] = useState(0.5);
      return (
        <SplitPane
          splitRatio={ratio}
          onSplitRatioChange={(r) => {
            onRatio(r);
            setRatio(r);
          }}
          left={<section className="panel pane-left">左面板</section>}
          right={<section className="panel pane-right">右面板</section>}
        />
      );
    }

    const initialInnerWidth = window.innerWidth;
    Object.defineProperty(window, 'innerWidth', { value: 1280, configurable: true, writable: true });
    const el = mountNode(<Host />);
    const container = el.querySelector('[data-testid="split-container"]') as HTMLElement;
    expect(container.getAttribute('data-split-ratio')).toBe('0.5');
    container.getBoundingClientRect = () => rectOf(0, 0, 1000, 600);

    const divider = el.querySelector('[data-testid="split-divider"]') as HTMLElement;
    act(() => divider.dispatchEvent(new MouseEvent('mousedown', { clientX: 500, bubbles: true, cancelable: true })));
    act(() => window.dispatchEvent(new MouseEvent('mousemove', { clientX: 50 })));
    expect(onRatio).toHaveBeenLastCalledWith(0.2);
    act(() => window.dispatchEvent(new MouseEvent('mouseup', { clientX: 50 })));

    act(() => divider.dispatchEvent(new MouseEvent('mousedown', { clientX: 200, bubbles: true, cancelable: true })));
    act(() => window.dispatchEvent(new MouseEvent('mousemove', { clientX: 950 })));
    expect(onRatio).toHaveBeenLastCalledWith(0.8);
    act(() => window.dispatchEvent(new MouseEvent('mouseup', { clientX: 950 })));

    act(() => divider.dispatchEvent(new MouseEvent('dblclick', { bubbles: true, cancelable: true })));
    expect(onRatio).toHaveBeenLastCalledWith(0.5);

    Object.defineProperty(window, 'innerWidth', { value: 900, configurable: true, writable: true });
    act(() => window.dispatchEvent(new Event('resize')));
    expect(el.querySelector('[data-testid="narrow-pane-switch"]')).not.toBeNull();
    act(() => (el.querySelector('button[data-narrow-pane="right"]') as HTMLButtonElement).click());
    const leftSec = el.querySelector('.pane-left') as HTMLElement;
    const rightSec = el.querySelector('.pane-right') as HTMLElement;
    expect(leftSec.style.display).toBe('none');
    expect(rightSec.style.display).not.toBe('none');

    Object.defineProperty(window, 'innerWidth', { value: initialInnerWidth, configurable: true, writable: true });
  });

  it('完整工作台沙箱组合、同源左栏、点选 dirty 快照取消回滚与全部重置保留手输 CSS、Esc 恢复与沙箱红线', async () => {
    const api = makeFakeApi();
    const store = createStore(api);

    const container = mountNode(<ReactiveProvider store={store} api={api} />, store);

    await act(async () => {
      await store.controller.loadSample({
        id: 's1',
        title: '集成测试文章',
        description: '测试',
        baseUrl: 'https://example.com/post',
        html: '<!DOCTYPE html><html><body><aside data-w2m-uid="9001">广告侧栏内容</aside><article id="main-body" data-w2m-uid="9003"><h1>测试主标题</h1><p data-w2m-uid="9004">第一段核心正文内容用于验证同源与锁定范围切换是否正常显示。</p><div class="promo" data-w2m-uid="9002">框内推广小广告</div><p>第二段正文</p></article></body></html>',
      });
    });
    await waitFor(() => container.querySelector('[data-testid="compare-workspace"]') !== null, '载入后出现对比工作区');

    // 非点选且 onlyInScope=true -> 左栏 sandbox="" 且 srcdoc 使用转换源
    const leftIframe1 = container.querySelector('[data-testid="left-panel"] iframe') as HTMLIFrameElement;
    expect(leftIframe1.getAttribute('sandbox')).toBe('');
    expect(leftIframe1.getAttribute('srcdoc') || '').toContain('测试主标题');

    // 关闭 onlyInScope + markRemoved -> sandbox='allow-same-origin' 且展示完整原始 HTML，右栏 markdown 不变
    const mdBeforeScope = store.getState().result!.markdown;
    act(() => store.controller.setOnlyInScope(false));
    const leftIframe2 = container.querySelector('[data-testid="left-panel"] iframe') as HTMLIFrameElement;
    expect(leftIframe2).not.toBe(leftIframe1);
    expect(leftIframe2.getAttribute('sandbox')).toBe('allow-same-origin');
    expect(leftIframe2.getAttribute('sandbox')).not.toContain(FORBIDDEN_SCRIPT_TOKEN);
    expect(leftIframe2.getAttribute('srcdoc') || '').toContain('广告侧栏内容');
    expect(store.getState().result!.markdown).toBe(mdBeforeScope);

    // 开启手输 CSS 并制造手改 dirty
    act(() => store.controller.updateSettings({ customCssSelectors: ['.my-keep-css'] }));
    await waitFor(() => !store.getState().load.isRecomputing, '手输 CSS 重算完成');
    act(() => store.controller.editMarkdown(store.getState().result!.markdown + '\n\n用户手改标记句'));
    expect(store.getState().result!.isDirty).toBe(true);
    const handEditedMarkdown = store.getState().result!.markdown;

    // 进入点选：恢复点选可读沙箱，进入前 savedOnlyInScope=false
    act(() => (container.querySelector('button[data-role="toggle-point-select"]') as HTMLButtonElement).click());
    expect(store.getState().pointSelect.active).toBe(true);
    expect(container.querySelector('[data-testid="picker-bar"]')).not.toBeNull();

    const pickIframe = container.querySelector('[data-testid="left-panel"] iframe') as HTMLIFrameElement;
    expect(pickIframe.getAttribute('sandbox')).toBe('allow-same-origin');
    expect(pickIframe.getAttribute('sandbox')).not.toContain(FORBIDDEN_SCRIPT_TOKEN);

    const previewDoc = pickIframe.contentDocument!;
    const targetP = previewDoc.querySelector('[data-w2m-uid="9004"]') as HTMLElement;
    expect(targetP).not.toBeNull();

    // dirty 下点选提交 -> 弹确认，已生效 includeSelector 与 markdown 不变
    act(() => {
      targetP.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
    });
    expect(store.getState().confirmDialog?.type).toBe('point-commit');
    expect(store.getState().settings.includeSelector).toBe('');
    expect(store.getState().result!.markdown).toBe(handEditedMarkdown);
    expect(container.querySelector('[data-role="confirm-dialog-confirm"]')).not.toBeNull();

    // 取消确认 -> 快照回滚，markdown 手改保留
    act(() => (container.querySelector('button[data-role="confirm-dialog-cancel"]') as HTMLButtonElement).click());
    expect(store.getState().confirmDialog).toBeNull();
    expect(store.getState().pointSelect.pendingPointDraft).toBeNull();
    expect(store.getState().settings.includeSelector).toBe('');
    expect(store.getState().result!.markdown).toBe(handEditedMarkdown);

    // 再次点选并确认 -> includeSelector 生效且手改文本存入 manualBackup
    act(() => {
      targetP.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
    });
    await act(async () => {
      (container.querySelector('button[data-role="confirm-dialog-confirm"]') as HTMLButtonElement).click();
    });
    await waitFor(() => Boolean(store.getState().settings.includeSelector) && !store.getState().load.isRecomputing, '锁定点选生效重算完成');
    expect(store.getState().settings.includeSelector).toBeTruthy();
    expect(store.getState().result!.markdown).not.toContain('用户手改标记句');
    expect(store.getState().manualBackup).toBe(handEditedMarkdown);

    // 子模式切点选排除并排除 .promo
    act(() => (container.querySelector('button[data-point-mode="exclude"]') as HTMLButtonElement).click());
    const promoEl = pickIframe.contentDocument!.querySelector('.promo') as HTMLElement;
    expect(promoEl).not.toBeNull();
    act(() => {
      promoEl.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
    });
    await waitFor(() => store.getState().settings.pickedExcludeStack.length === 1, '排除栈 1 条');
    expect(container.querySelectorAll('[data-role="remove-chip"]').length).toBe(1);

    // 撤销上次 + 再排除 + 全部重置保留 customCssSelectors
    await act(async () => {
      await store.controller.undoPointExclude();
    });
    expect(store.getState().settings.pickedExcludeStack.length).toBe(0);

    act(() => {
      promoEl.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
    });
    await waitFor(() => store.getState().settings.pickedExcludeStack.length === 1, '再次排除入栈');

    await act(async () => {
      await store.controller.resetPointAll();
    });
    await waitFor(() => !store.getState().settings.includeSelector && store.getState().settings.pickedExcludeStack.length === 0, '全部重置点选');
    expect(store.getState().settings.customCssSelectors).toEqual(['.my-keep-css']);

    // Esc 退出点选：操作条消失、恢复进入前 onlyInScope=false、sandbox 组合回到非点选可读状态
    act(() => {
      window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }));
    });
    await waitFor(() => !store.getState().pointSelect.active, 'Esc 退出点选');
    expect(container.querySelector('[data-testid="picker-bar"]')).toBeNull();
    expect(store.getState().ui.onlyInScope).toBe(false);
    const allIframes = Array.from(container.querySelectorAll('iframe'));
    for (const frame of allIframes) {
      expect(frame.getAttribute('sandbox') || '').not.toContain(FORBIDDEN_SCRIPT_TOKEN);
    }
    expect(store.getState().settings.customCssSelectors).toEqual(['.my-keep-css']);
  });

  it('完整工作台导出 .md/.html 回调链路、文件输入面板替换占位与剪贴板复制降级', async () => {
    const api = makeFakeApi();
    const store = createStore(api);
    const container = mountNode(<ReactiveProvider store={store} api={api} />, store);

    const createObjectUrl = vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:mock-download-1');
    const revokeObjectUrl = vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => {});
    const anchorClick = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});
    void revokeObjectUrl;

    await act(async () => {
      await store.controller.loadSample({
        id: 's-exp',
        title: '导出集成标题',
        description: '导出测试',
        baseUrl: 'https://example.com/export',
        html: '<article><h1>导出集成标题</h1><p>用于测试导出链路的正文内容。</p></article>',
      });
    });
    await waitFor(() => container.querySelector('[data-role="export-main"]') !== null, '主导出按钮渲染');

    // 导出 .md 确认弹窗 -> 触发 Blob 下载与完成摘要
    act(() => (container.querySelector('[data-role="export-main"]') as HTMLButtonElement).click());
    expect(container.querySelector('[data-testid="export-confirm-dialog"]')).not.toBeNull();
    await act(async () => {
      (container.querySelector('[data-role="export-confirm-submit"]') as HTMLButtonElement).click();
      await new Promise((r) => setTimeout(r, 20));
    });
    await waitFor(() => container.querySelector('[data-testid="export-summary-toast"]') !== null, '导出完成摘要轻提示出现');
    expect(anchorClick).toHaveBeenCalled();
    expect(createObjectUrl).toHaveBeenCalled();
    expect(container.querySelector('[data-testid="export-summary-toast"]')?.textContent).toContain('.md');

    // 单 HTML 导出弹窗默认保留图片链接 -> 确认导出 .html
    act(() => (container.querySelector('[data-role="export-html"]') as HTMLButtonElement).click());
    const htmlDialog = container.querySelector('[data-testid="export-confirm-dialog"]') as HTMLElement;
    expect(htmlDialog.querySelector('input[name="html-img-policy"][value="link"]')).not.toBeNull();
    await act(async () => {
      (htmlDialog.querySelector('[data-role="export-confirm-submit"]') as HTMLButtonElement).click();
      await new Promise((r) => setTimeout(r, 20));
    });
    await waitFor(() => (container.querySelector('[data-testid="export-summary-toast"]')?.textContent || '').includes('.html'), 'HTML 导出完成摘要');

    // 文件输入面板存在且占位不存在；文件选择提交调用 parseFile 并显示卡片
    act(() => (container.querySelector('button[data-input-tab="file"]') as HTMLButtonElement).click());
    expect(container.querySelector('[data-testid="file-input-panel"]')).not.toBeNull();
    expect(container.querySelector('[data-testid="file-panel-placeholder"]')).toBeNull();
    const fileInput = container.querySelector('#file-input') as HTMLInputElement;
    const htmlFile = new File(['<article><h1>本地文件</h1></article>'], 'demo.html', { type: 'text/html' });
    Object.defineProperty(fileInput, 'files', { value: [htmlFile], configurable: true });
    await act(async () => {
      fileInput.dispatchEvent(new Event('change', { bubbles: true }));
      await new Promise((r) => setTimeout(r, 30));
    });
    await waitFor(() => vi.mocked(api.parseFile).mock.calls.length >= 1, '文件解析 API 被调用');
    expect(container.querySelector('[data-testid="file-card"]')).not.toBeNull();

    // 剪贴板复制成功与权限拒绝降级全选框
    const writeText = vi.fn().mockResolvedValueOnce(undefined).mockRejectedValueOnce(new Error('NotAllowedError'));
    Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true });

    act(() => (container.querySelector('[data-role="copy-markdown"]') as HTMLButtonElement).click());
    await waitFor(() => writeText.mock.calls.length === 1, '调用 clipboard.writeText');

    act(() => (container.querySelector('[data-role="copy-markdown"]') as HTMLButtonElement).click());
    await waitFor(() => container.querySelector('[data-testid="copy-fallback-backdrop"]') !== null, '剪贴板拒绝时显示手动全选复制弹窗');
    const fallbackArea = container.querySelector('textarea[aria-label="待手动复制的 Markdown 全文"]') as HTMLTextAreaElement;
    expect(fallbackArea.value.length).toBeGreaterThan(0);
  });
});
