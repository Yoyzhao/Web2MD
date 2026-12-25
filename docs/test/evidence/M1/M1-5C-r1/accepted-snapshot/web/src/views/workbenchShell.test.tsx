// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, useEffect, useReducer } from 'react';
import type { ReactNode } from 'react';
import { createRoot } from 'react-dom/client';
import type { Root } from 'react-dom/client';
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import type { EditorView } from '@codemirror/view';
import { App } from '../App';
import { WorkbenchPage } from './WorkbenchPage';
import { SessionContext } from '../state/sessionContext';
import { createInitialSessionState, sessionReducer } from '../state/sessionReducer';
import type { SessionAction, SessionState } from '../state/sessionReducer';
import { createSessionController } from '../state/sessionController';
import type { SessionController } from '../state/sessionController';
import { httpAdapter } from '../api/httpAdapter';
import type { ApiAdapter } from '../api/types';
import { ApiError } from '../api/client';
import type { FetchResponse } from '../types/api';
import type { ConversionResult, ConversionSettings, SourceDocument } from '../types/models';
import { buildMetadataBlock } from '../core/metadata/frontmatter';
import { PREF_STORAGE_KEY, PREFS_RESET_NOTICE_TEXT } from '../core/constants';

(globalThis as unknown as { IS_REACT_ACT_ENVIRONMENT: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

if (typeof Range !== 'undefined') {
  if (!Range.prototype.getClientRects) {
    Range.prototype.getClientRects = () => ({ length: 0, item: () => null }) as unknown as DOMRectList;
  }
  if (!Range.prototype.getBoundingClientRect) {
    Range.prototype.getBoundingClientRect = () => ({ x: 0, y: 0, left: 0, top: 0, right: 0, bottom: 0, width: 0, height: 0, toJSON: () => ({}) }) as DOMRect;
  }
}
if (typeof window !== 'undefined' && !window.ResizeObserver) {
  class StubRO {
    observe(): void {}
    unobserve(): void {}
    disconnect(): void {}
  }
  (window as unknown as { ResizeObserver: typeof StubRO }).ResizeObserver = StubRO;
}

const engineMocks = vi.hoisted(() => ({
  convertSourceDocument: vi.fn(),
}));

vi.mock('../core/engine', () => ({
  convertSourceDocument: engineMocks.convertSourceDocument,
}));

function buildMockResult(source: SourceDocument, settings: ConversionSettings): ConversionResult {
  const d = new DOMParser().parseFromString(source.html, 'text/html');
  const text = (d.body.textContent || '').replace(/\s+/g, ' ').trim();
  const sourceMeta = {
    title: source.title || '测试文章',
    source: source.baseUrl || null,
    author: null,
    published: null,
    created: '2026-12-25',
  };
  const rawBody = `## ${sourceMeta.title}\n\n${text || '正文内容'}。`;
  const metadataBlock = buildMetadataBlock(sourceMeta, settings.metadataStyle);
  return {
    rawBodyMarkdown: rawBody,
    metadataBlock,
    metadataLength: metadataBlock.length,
    markdown: metadataBlock + rawBody,
    isDirty: false,
    metrics: {
      original: { images: 1, tables: 1, codeBlocks: 0, headings: 1, textChars: 120 },
      source: { images: 1, tables: 1, codeBlocks: 0, headings: 1, textChars: 100 },
      markdown: { images: 1, tables: 1, codeBlocks: 0, headings: 1, textChars: 95 },
      pipelineMs: 8,
      turndownMs: 3,
      totalMs: 11,
    },
    removedRegions: [],
    sourceMeta,
    warnings: [],
  };
}

interface StoreHandle {
  getState: () => SessionState;
  subscribe: (fn: () => void) => () => void;
  apply: (a: SessionAction) => void;
  controller: SessionController;
}

function createStore(api: ApiAdapter, useMockConvert = true): StoreHandle {
  let state = createInitialSessionState();
  const listeners = new Set<() => void>();
  const getState = () => state;
  const controller = createSessionController(
    (action) => {
      state = sessionReducer(state, action);
      listeners.forEach((fn) => fn());
    },
    {
      api,
      getState,
      prefsStorage: null,
      ...(useMockConvert ? { convert: engineMocks.convertSourceDocument } : {}),
    },
  );
  return {
    getState,
    subscribe: (fn) => {
      listeners.add(fn);
      return () => {
        listeners.delete(fn);
      };
    },
    apply: (a) => {
      state = sessionReducer(state, a);
      listeners.forEach((fn) => fn());
    },
    controller,
  };
}

function ReactiveProvider(props: { store: StoreHandle; children: ReactNode; resetNotice?: string | null }) {
  const { store, children, resetNotice = null } = props;
  const [, forceRender] = useReducer((n: number) => n + 1, 0);
  useEffect(() => store.subscribe(() => forceRender()), [store]);
  return (
    <SessionContext.Provider value={{ state: store.getState(), controller: store.controller, resetNotice, dismissResetNotice: () => undefined }}>
      {children}
    </SessionContext.Provider>
  );
}

function makeFakeApi(): ApiAdapter {
  return {
    checkHealth: vi.fn(async () => ({ status: 'ok' as const, version: '1.0.0', apiVersion: 'v1' as const })),
    fetchByUrl: vi.fn(async (req) => ({
      html: `<article><h1>抓取正文标题</h1><p>这是抓取到的正文内容段落，长度足够用于验证工作台 Markdown 转换。</p></article>`,
      baseUrl: req.url,
      finalUrl: req.url,
      title: '抓取正文标题',
      charset: 'utf-8',
      sourceType: 'url' as const,
      warnings: [],
    })),
    parseFile: vi.fn(),
    downloadImages: vi.fn(),
    fetchResourceBytes: vi.fn(),
  } as unknown as ApiAdapter;
}

const forbiddenDomHtmlProp = 'dangerously' + 'SetInnerHTML';
const forbiddenScriptToken = 'allow-' + 'scripts';

interface LiveItem {
  root: Root;
  container: HTMLElement;
}

const liveItems: LiveItem[] = [];

function mountNode(node: ReactNode): LiveItem {
  const container = document.createElement('div');
  document.body.appendChild(container);
  const root = createRoot(container);
  const item = { root, container };
  liveItems.push(item);
  act(() => {
    root.render(node);
  });
  return item;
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

function setInputValue(input: HTMLInputElement, value: string): void {
  const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')?.set;
  act(() => {
    setter?.call(input, value);
    input.dispatchEvent(new Event('input', { bubbles: true }));
    input.dispatchEvent(new Event('change', { bubbles: true }));
  });
}

function setSelectValue(select: HTMLSelectElement, value: string): void {
  const setter = Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, 'value')?.set;
  act(() => {
    setter?.call(select, value);
    select.dispatchEvent(new Event('change', { bubbles: true }));
  });
}

function listProdSrcFiles(dir: string): string[] {
  const out: string[] = [];
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) out.push(...listProdSrcFiles(p));
    else if (/\.(ts|tsx)$/.test(name) && !/\.test\.(ts|tsx)$/.test(name)) out.push(p);
  }
  return out;
}

beforeEach(() => {
  document.body.innerHTML = '';
  window.localStorage.clear();
  engineMocks.convertSourceDocument.mockReset();
  engineMocks.convertSourceDocument.mockImplementation(async (source: SourceDocument, settings: ConversionSettings, _a: unknown, _m: unknown, deps?: { onPreviewSources?: (p: { convertedSourceHtml: string; sourceHtmlWithUids: string }) => void }) => {
    deps?.onPreviewSources?.({ convertedSourceHtml: source.html, sourceHtmlWithUids: source.html });
    return buildMockResult(source, settings);
  });
});

afterEach(async () => {
  for (const item of liveItems.splice(0).reverse()) {
    await act(async () => {
      item.root.unmount();
    });
    item.container.remove();
  }
  vi.restoreAllMocks();
  window.localStorage.clear();
});

describe('T-021 最小工作台壳组装与交互', () => {
  it('L1 静态检查：App 默认注入 httpAdapter、全局源码零禁入 DOM 属性与禁脚本沙箱字面、index.css 与 main.tsx 入口齐备', () => {
    const appSrc = readFileSync(join(process.cwd(), 'src', 'App.tsx'), 'utf8');
    expect(appSrc).toContain("import { httpAdapter } from './api/httpAdapter'");
    expect(appSrc).toContain('api: httpAdapter');
    expect(appSrc).toContain('sessionReducer');
    expect(appSrc).toContain('startHealthPolling()');

    const mainSrc = readFileSync(join(process.cwd(), 'src', 'main.tsx'), 'utf8');
    expect(mainSrc).toContain('./styles/index.css');

    const cssSrc = readFileSync(join(process.cwd(), 'src', 'styles', 'index.css'), 'utf8');
    expect(cssSrc).toContain('@import "tailwindcss"');
    expect(cssSrc).not.toContain('@import url(http');

    for (const file of listProdSrcFiles(join(process.cwd(), 'src'))) {
      const text = readFileSync(file, 'utf8');
      expect(text.includes(forbiddenDomHtmlProp)).toBe(false);
      expect(text.includes(forbiddenScriptToken)).toBe(false);
    }

    // 若本机已有构建产物（如在 build 后单独重跑 vitest），顺带核验无外部 CDN 脚本/样式
    const distIndex = join(process.cwd(), 'dist', 'index.html');
    if (existsSync(distIndex)) {
      const html = readFileSync(distIndex, 'utf8');
      expect(html).not.toMatch(/<script[^>]+src=["']https?:\/\//i);
      expect(html).not.toMatch(/<link[^>]+href=["']https?:\/\//i);
    }
  });

  it('L2 通过 Context 注入渲染 WorkbenchPage：默认 URL/智能正文/在线链接，Enter 与主按钮提交 URL、三档切换调 updateSettings、加载中按钮变取消调 cancelCurrentLoad', async () => {
    const store = createStore(makeFakeApi());
    const submitSpy = vi.spyOn(store.controller, 'submitUrl');
    const updateSpy = vi.spyOn(store.controller, 'updateSettings');
    const cancelSpy = vi.spyOn(store.controller, 'cancelCurrentLoad');

    const host = mountNode(
      <ReactiveProvider store={store}>
        <WorkbenchPage />
      </ReactiveProvider>,
    );

    // 默认断言：URL Tab 激活、智能正文 aria-pressed=true、在线链接激活、allowPrivate 默认未勾选
    expect(host.container.querySelector('button[data-input-tab="url"]')?.getAttribute('aria-selected')).toBe('true');
    expect(host.container.querySelector('button[data-content-mode="smart"]')?.getAttribute('aria-pressed')).toBe('true');
    expect(host.container.querySelector('button[data-image-mode="online"]')?.getAttribute('aria-pressed')).toBe('true');
    expect((host.container.querySelector('#allow-private-checkbox') as HTMLInputElement).checked).toBe(false);
    expect(host.container.textContent).toContain('单次有效');

    // 输入 URL、选 GBK，按 Enter 提交 → 触发 submitUrl
    const urlInput = host.container.querySelector('#url-input') as HTMLInputElement;
    setInputValue(urlInput, 'https://example.com/article-1');
    setSelectValue(host.container.querySelector('#url-charset-select') as HTMLSelectElement, 'gbk');
    act(() => {
      urlInput.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', code: 'Enter', bubbles: true, cancelable: true }));
    });
    expect(submitSpy).toHaveBeenCalledTimes(1);
    expect(submitSpy.mock.calls[0][0]).toBe('https://example.com/article-1');
    expect(submitSpy.mock.calls[0][1]).toBe('gbk');
    await waitFor(() => host.container.querySelector('[data-testid="compare-workspace"]') !== null, 'URL 转换完成出现左右对比区');

    // 三档切换：点击「全文去噪」「原始全文」触发 updateSettings({ contentMode })
    act(() => {
      (host.container.querySelector('button[data-content-mode="denoised-full"]') as HTMLButtonElement).click();
    });
    expect(updateSpy).toHaveBeenCalledWith({ contentMode: 'denoised-full' });
    act(() => {
      (host.container.querySelector('button[data-content-mode="raw-full"]') as HTMLButtonElement).click();
    });
    expect(updateSpy).toHaveBeenCalledWith({ contentMode: 'raw-full' });

    // 锁定徽标点击三档解除锁定：设置锁定并等 300ms 防抖重算完成后验证
    act(() => {
      store.apply({ type: 'commitPointSettings', draft: { includeSelector: '#locked-body', includeTargetUid: '1001' } });
    });
    await waitFor(() => host.container.querySelector('[data-testid="lock-badge"]') !== null, '锁定徽标出现');
    act(() => {
      (host.container.querySelector('button[data-content-mode="smart"]') as HTMLButtonElement).click();
    });
    expect(store.getState().settings.includeSelector).toBe('');
    expect(store.getState().settings.includeTargetUid).toBeNull();

    // loading 态主按钮变「取消」且可点击，点击触发 cancelCurrentLoad 且不触发 submitUrl
    act(() => {
      store.apply({ type: 'loadStarted', requestSeq: store.getState().load.requestSeq + 1 });
    });
    const submitBtn = host.container.querySelector('#url-submit-btn') as HTMLButtonElement;
    expect(submitBtn.textContent).toContain('取消');
    expect(submitBtn.disabled).toBe(false);
    submitSpy.mockClear();
    cancelSpy.mockClear();

    // 契约加载态防重：键盘 Enter 与表单隐式提交在加载中必须忽略，既不重复提交也不误取消
    act(() => {
      urlInput.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', code: 'Enter', bubbles: true, cancelable: true }));
    });
    const formEl = host.container.querySelector('form[data-testid="url-input-panel"]') as HTMLFormElement;
    act(() => {
      formEl.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
    });
    expect(submitSpy).not.toHaveBeenCalled();
    expect(cancelSpy).not.toHaveBeenCalled();
    expect((host.container.querySelector('#url-submit-btn') as HTMLButtonElement).getAttribute('data-loading')).toBe('true');

    // 点击「取消抓取」按钮执行取消且不发新请求
    act(() => submitBtn.click());
    expect(cancelSpy).toHaveBeenCalledTimes(1);
    expect(submitSpy).not.toHaveBeenCalled();
    store.controller.dispose();
  });

  it('L2 错误保留旧结果（右栏 CodeMirror doc 不变）、琥珀警告 switch-to-file 动作切文件页占位且保留结果、手动关闭错误条', async () => {
    const store = createStore(makeFakeApi());
    await act(async () => {
      await store.controller.submitPaste('<article><h1>保留文档标题</h1><p>KEEP_THIS_MARKDOWN_SENTINEL 旧正文内容绝不能被错误清空</p></article>');
    });
    const savedMarkdown = store.getState().result!.markdown;
    expect(savedMarkdown).toContain('KEEP_THIS_MARKDOWN_SENTINEL');

    store.apply({
      type: 'loadFailed',
      error: {
        status: 502,
        code: 'NON_HTML_RESPONSE',
        message: '该链接返回的不是 HTML 网页（application/pdf）',
        details: { contentType: 'application/pdf' },
        requestId: 'req-abcdef1234567890',
      },
    });
    store.apply({
      type: 'noticeUpserted',
      notice: {
        key: 'quality:LOGIN_WALL_SUSPECTED',
        source: 'quality',
        code: 'LOGIN_WALL_SUSPECTED',
        severity: 'warning',
        title: '疑似登录墙',
        message: '疑似登录墙（正文有效字数偏少），建议改用浏览器另存网页文件导入',
        action: 'switch-to-file',
        recoveryActions: [],
        requestId: null,
        dismissible: true,
        count: 1,
      },
    });

    const item = mountNode(
      <ReactiveProvider store={store}>
        <WorkbenchPage />
      </ReactiveProvider>,
    );

    const alertEls = Array.from(item.container.querySelectorAll('[role="alert"]'));
    const errorBar = alertEls.find((el) => el.getAttribute('data-code') === 'NON_HTML_RESPONSE') as HTMLElement;
    expect(errorBar).toBeDefined();
    expect(errorBar.textContent).toContain('不是 HTML 网页');
    expect(errorBar.textContent).toContain('req-abcdef1234567890');
    expect(errorBar.getAttribute('data-request-id')).toBe('req-abcdef1234567890');

    // 右栏 CodeMirror 文档保持旧 Markdown 不变
    await waitFor(() => item.container.querySelector('.cm-editor') !== null, '右栏 CodeMirror 懒加载挂载');
    const cmEl = item.container.querySelector('.cm-editor') as HTMLElement;
    const viewMod = await import('@codemirror/view');
    const view = viewMod.EditorView.findFromDOM(cmEl) as EditorView;
    expect(view.state.doc.toString()).toContain('KEEP_THIS_MARKDOWN_SENTINEL');

    const switchBtn = item.container.querySelector('button[data-action="switch-to-file"]') as HTMLButtonElement;
    expect(switchBtn).not.toBeNull();
    expect(switchBtn.textContent).toBe('改用网页文件导入');
    act(() => switchBtn.click());
    await waitFor(() => store.getState().ui.inputTab === 'file' && item.container.querySelector('[data-testid="file-input-panel"]') !== null, '切换到文件页完整面板');
    expect(item.container.querySelector('[data-testid="file-panel-placeholder"]')).toBeNull();
    expect((item.container.querySelector('#save-guide-box') as HTMLDetailsElement).open).toBe(true);
    expect(view.state.doc.toString()).toContain('KEEP_THIS_MARKDOWN_SENTINEL');

    act(() => (errorBar.querySelector('button[data-role="dismiss-notice"]') as HTMLButtonElement).click());
    expect(store.getState().warnings.some((w) => w.key === 'http:NON_HTML_RESPONSE')).toBe(false);
    expect(view.state.doc.toString()).toContain('KEEP_THIS_MARKDOWN_SENTINEL');
    store.controller.dispose();
  });

  it('纯文本粘贴确认弹窗、锁定徽标解除、后端离线横幅精确文案与重置提示', async () => {
    const fakeApi = makeFakeApi();
    const store = createStore(fakeApi);
    const item = mountNode(
      <ReactiveProvider store={store} resetNotice={PREFS_RESET_NOTICE_TEXT}>
        <WorkbenchPage />
      </ReactiveProvider>,
    );
    expect(item.container.querySelector('[data-testid="prefs-reset-toast"]')?.textContent).toContain('本地参数偏好已重置为默认');
    expect(item.container.querySelectorAll('[data-sample-id]').length).toBe(4);

    act(() => (item.container.querySelector('button[data-input-tab="paste"]') as HTMLButtonElement).click());
    const ta = item.container.querySelector('#paste-html-input') as HTMLTextAreaElement;
    const taSetter = Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value')?.set;
    act(() => {
      taSetter?.call(ta, '第一段纯文本内容\n第二段纯文本内容');
      ta.dispatchEvent(new Event('input', { bubbles: true }));
    });
    act(() => (item.container.querySelector('#paste-submit-btn') as HTMLButtonElement).click());
    await waitFor(() => item.container.querySelector('[role="dialog"]') !== null, '纯文本确认弹窗出现');
    expect(item.container.querySelector('[role="dialog"]')!.textContent).toContain('纯文本');

    await act(async () => {
      (item.container.querySelector('button[data-role="confirm-dialog-confirm"]') as HTMLButtonElement).click();
    });
    await waitFor(() => store.getState().source?.sourceType === 'paste' && item.container.querySelector('[data-testid="compare-workspace"]') !== null, '纯文本确认后完成转换');
    expect(store.getState().result!.warnings.some((w) => w.code === 'PLAIN_TEXT_PASTE')).toBe(true);
    expect(fakeApi.fetchByUrl).not.toHaveBeenCalled();
    expect(fakeApi.parseFile).not.toHaveBeenCalled();
    expect(fakeApi.downloadImages).not.toHaveBeenCalled();
    expect(store.getState().warnings.some((w) => w.key === 'quality:PLAIN_TEXT_PASTE')).toBe(true);

    // 锁定徽标与解除按钮
    act(() => {
      store.apply({ type: 'commitPointSettings', draft: { includeSelector: '.article-main', includeTargetUid: '1002' } });
    });
    await waitFor(() => item.container.querySelector('[data-testid="lock-badge"]') !== null, '锁定徽标渲染');
    expect(item.container.querySelector('[data-testid="lock-badge"]')!.textContent).toContain('已锁定选取：.article-main');
    await act(async () => {
      (item.container.querySelector('button[data-role="unlock-selection"]') as HTMLButtonElement).click();
    });
    await waitFor(() => store.getState().settings.includeSelector === '', '解除锁定已生效');

    // 后端离线横幅精确文案
    act(() => {
      store.apply({ type: 'backendOnlineChanged', online: false, checkedAt: 100, notice: null });
    });
    const offlineBanner = item.container.querySelector('[data-testid="offline-banner"]')!;
    expect(offlineBanner).not.toBeNull();
    expect(offlineBanner.textContent).toContain('后端未连接：URL 抓取与文件解析暂不可用，粘贴 HTML 转换仍可正常使用');
    store.controller.dispose();
  });

  it('真实 App 组件集成：httpAdapter 默认注入被真实调用、损坏 prefs 一次性提示、错误保留旧 Markdown、内网开关单次有效', async () => {
    window.localStorage.setItem(PREF_STORAGE_KEY, JSON.stringify({ bulletListMarker: '*', customCssSelectors: ['.bad'] }));

    const healthSpy = vi.spyOn(httpAdapter, 'checkHealth').mockResolvedValue({ status: 'ok', version: '1.0.0', apiVersion: 'v1' });
    const fetchSpy = vi
      .spyOn(httpAdapter, 'fetchByUrl')
      .mockResolvedValueOnce({
        html: '<article><h1>内网单次授权页</h1><p>这是一次真实组件集成链路转换出的正文内容，带有足够的文字用于阅读。</p></article>',
        baseUrl: 'http://127.0.0.1:19090/page',
        finalUrl: 'http://127.0.0.1:19090/page',
        title: '内网单次授权页',
        charset: 'utf-8',
        sourceType: 'url',
        warnings: [],
      } as FetchResponse)
      .mockRejectedValueOnce(
        new ApiError({
          status: 502,
          code: 'UPSTREAM_HTTP_ERROR',
          message: '目标站点拒绝访问（HTTP 403）',
          details: { upstreamStatus: 403 },
          requestId: 'req-integration-403-xyz',
        }),
      );

    const item = mountNode(<App />);
    await waitFor(() => healthSpy.mock.calls.length >= 1, 'App 挂载触发健康探测');
    expect(item.container.querySelector('[data-testid="prefs-reset-toast"]')?.textContent).toContain(PREFS_RESET_NOTICE_TEXT);
    expect(window.localStorage.getItem(PREF_STORAGE_KEY)).toBeNull();

    act(() => (item.container.querySelector('#allow-private-checkbox') as HTMLInputElement).click());
    const urlInput = item.container.querySelector('#url-input') as HTMLInputElement;
    setInputValue(urlInput, 'http://127.0.0.1:19090/page');
    await act(async () => {
      (item.container.querySelector('#url-submit-btn') as HTMLButtonElement).click();
      await new Promise((r) => setTimeout(r, 20));
    });

    await waitFor(() => item.container.querySelector('[data-testid="compare-workspace"]') !== null, '真实 App 集成抓取转换成功');
    expect(fetchSpy).toHaveBeenCalledTimes(1);
    expect(fetchSpy.mock.calls[0][0]).toMatchObject({ url: 'http://127.0.0.1:19090/page', allowPrivate: true });
    expect((item.container.querySelector('#allow-private-checkbox') as HTMLInputElement).checked).toBe(false);

    const cmEl = item.container.querySelector('.cm-editor') as HTMLElement;
    const viewMod = await import('@codemirror/view');
    const view = viewMod.EditorView.findFromDOM(cmEl)!;
    expect(view.state.doc.toString()).toContain('内网单次授权页');
    const mdBeforeError = view.state.doc.toString();

    setInputValue(urlInput, 'https://forbidden.example.com/denied');
    await act(async () => {
      (item.container.querySelector('#url-submit-btn') as HTMLButtonElement).click();
      await new Promise((r) => setTimeout(r, 20));
    });
    await waitFor(() => Array.from(item.container.querySelectorAll('[role="alert"]')).some((el) => el.getAttribute('data-code') === 'UPSTREAM_HTTP_ERROR'), '上游 403 错误条出现');
    const errBar = Array.from(item.container.querySelectorAll('[role="alert"]')).find((el) => el.getAttribute('data-code') === 'UPSTREAM_HTTP_ERROR')!;
    expect(errBar.textContent).toContain('req-integration-403-xyz');
    expect(errBar.textContent).toContain('目标站点拒绝访问');
    expect(view.state.doc.toString()).toBe(mdBeforeError);

    act(() => (item.container.querySelector('button[data-input-tab="file"]') as HTMLButtonElement).click());
    expect(item.container.querySelector('[data-testid="file-input-panel"]')).not.toBeNull();
    expect(item.container.querySelector('[data-testid="file-panel-placeholder"]')).toBeNull();
  });
});
