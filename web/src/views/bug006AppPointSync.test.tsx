// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act } from 'react';
import { createRoot } from 'react-dom/client';
import type { Root } from 'react-dom/client';
import { App } from '../App';
import { httpAdapter } from '../api/httpAdapter';
import type { FetchResponse } from '../types/api';
import type { ConversionResult, ConversionSettings, SourceDocument } from '../types/models';
import { buildMetadataBlock } from '../core/metadata/frontmatter';
import type { SessionController } from '../state/sessionController';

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

function faithfulConvert(source: SourceDocument, settings: ConversionSettings): ConversionResult {
  const doc = new DOMParser().parseFromString(source.html, 'text/html');
  const removeRules = (rules: string[]) => {
    for (const r of rules || []) {
      try {
        for (const el of Array.from(doc.body.querySelectorAll(r))) {
          if (el !== doc.body && el !== doc.documentElement) el.remove();
        }
      } catch {
        // 忽略非法选择器
      }
    }
  };
  removeRules(settings.pickedExcludeStack || []);
  removeRules(settings.customCssSelectors || []);
  let scopeHtml = doc.body.innerHTML;
  if (settings.includeSelector) {
    const locked = doc.querySelector(settings.includeSelector);
    if (locked) scopeHtml = locked.outerHTML;
  }
  const text = (new DOMParser().parseFromString(scopeHtml, 'text/html').body.textContent || '').replace(/\s+/g, ' ').trim();
  const sourceMeta = {
    title: source.title || '点选测试',
    source: source.baseUrl || null,
    author: null,
    published: null,
    created: '2026-12-26',
  };
  const metadataBlock = buildMetadataBlock(sourceMeta, settings.metadataStyle);
  return {
    rawBodyMarkdown: text,
    metadataBlock,
    metadataLength: metadataBlock.length,
    markdown: metadataBlock + text,
    isDirty: false,
    metrics: {
      original: { images: 0, tables: 0, codeBlocks: 0, headings: 1, textChars: text.length },
      source: { images: 0, tables: 0, codeBlocks: 0, headings: 1, textChars: text.length },
      markdown: { images: 0, tables: 0, codeBlocks: 0, headings: 1, textChars: text.length },
      pipelineMs: 1,
      turndownMs: 1,
      totalMs: 2,
    },
    removedRegions: [],
    sourceMeta,
    warnings: [],
  };
}

const PAGE_HTML = `<!DOCTYPE html><html><body>
<aside>SidebarNoiseBlock 侧栏干扰文字</aside>
<article id="main-post"><p>MainArticleBody 主正文段落内容完整保留</p><div id="promo-in"><p>PromoCardText 框内推广卡待点选排除文字</p></div><p>MainTailBody 尾部正文段落保留</p></article>
</body></html>`;

async function getEditorDoc(container: HTMLElement): Promise<string> {
  const viewMod = await import('@codemirror/view');
  const start = Date.now();
  while (Date.now() - start < 4000) {
    const cmEl = container.querySelector('.cm-editor') as HTMLElement | null;
    const view = cmEl ? viewMod.EditorView.findFromDOM(cmEl) : undefined;
    if (view && view.state.doc.length > 0) return view.state.doc.toString();
    await act(async () => {
      await new Promise((r) => setTimeout(r, 20));
    });
  }
  return '';
}

function findController(container: HTMLElement): SessionController | null {
  const rootEl = container.querySelector('[data-testid="left-panel"]') || container.firstElementChild || container;
  const key = Object.keys(rootEl).find((k) => k.startsWith('__reactFiber$'));
  let f = key ? (rootEl as unknown as Record<string, { return?: unknown }>)[key] : null;
  while (f) {
    const props = (f as { memoizedProps?: { value?: unknown } }).memoizedProps;
    if (props && props.value && typeof props.value === 'object' && 'controller' in (props.value as Record<string, unknown>)) {
      return (props.value as { controller: SessionController }).controller;
    }
    f = (f as { return?: unknown }).return as never;
  }
  return null;
}

describe('Bug-006 App.tsx 的 useReducer+stateRef getState 滞后导致点选操作按旧 settings 重算', () => {
  let host: HTMLDivElement | null = null;
  let root: Root | null = null;

  beforeEach(() => {
    window.localStorage.clear();
    engineMocks.convertSourceDocument.mockReset();
    engineMocks.convertSourceDocument.mockImplementation(async (source: SourceDocument, settings: ConversionSettings) => {
      await Promise.resolve();
      return faithfulConvert(source, settings);
    });
  });

  afterEach(async () => {
    if (root) {
      await act(async () => root!.unmount());
    }
    root = null;
    if (host) host.remove();
    host = null;
    vi.restoreAllMocks();
  });

  it('真实 <App /> 中点选锁定/排除/撤销/重置均按刚提交的最新 settings 重算并更新右栏 Markdown', async () => {
    vi.spyOn(httpAdapter, 'checkHealth').mockResolvedValue({ status: 'ok', version: '1.0.0', apiVersion: 'v1' });
    vi.spyOn(httpAdapter, 'fetchByUrl').mockResolvedValue({
      html: PAGE_HTML,
      baseUrl: 'https://example.com/page',
      finalUrl: 'https://example.com/page',
      title: '点选测试页',
      charset: 'utf-8',
      sourceType: 'url',
      warnings: [],
    } as FetchResponse);

    host = document.createElement('div');
    document.body.appendChild(host);
    root = createRoot(host);
    await act(async () => {
      root!.render(<App />);
    });

    const urlInput = host.querySelector('#url-input') as HTMLInputElement;
    await act(async () => {
      const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')?.set;
      setter?.call(urlInput, 'https://example.com/page');
      urlInput.dispatchEvent(new Event('input', { bubbles: true }));
      (host!.querySelector('#url-submit-btn') as HTMLButtonElement).click();
      await new Promise((r) => setTimeout(r, 50));
    });

    const ctrl = findController(host!);
    expect(ctrl).not.toBeNull();
    expect(engineMocks.convertSourceDocument.mock.calls.length).toBeGreaterThan(0);

    // 1. 点选锁定 #main-post
    await act(async () => {
      await ctrl!.requestPointCommit({ includeSelector: '#main-post', includeTargetUid: null });
      await new Promise((r) => setTimeout(r, 30));
    });
    const lastSettings1 = engineMocks.convertSourceDocument.mock.lastCall?.[1] as ConversionSettings;
    expect(lastSettings1.includeSelector).toBe('#main-post');
    const mdAfterLock = await getEditorDoc(host!);
    expect(mdAfterLock).toContain('MainArticleBody');
    expect(mdAfterLock).not.toContain('SidebarNoiseBlock');

    // 2. 点选排除框内推广卡
    await act(async () => {
      await ctrl!.requestPointCommit({ pickedExcludeStack: ['#promo-in'] });
      await new Promise((r) => setTimeout(r, 30));
    });
    const lastSettings2 = engineMocks.convertSourceDocument.mock.lastCall?.[1] as ConversionSettings;
    expect(lastSettings2.pickedExcludeStack).toEqual(['#promo-in']);
    const mdAfterExclude = await getEditorDoc(host!);
    expect(mdAfterExclude).not.toContain('PromoCardText');
    expect(mdAfterExclude).toContain('MainTailBody');

    // 3. 撤销上次排除恢复推广卡
    await act(async () => {
      await ctrl!.undoPointExclude();
      await new Promise((r) => setTimeout(r, 30));
    });
    const lastSettings3 = engineMocks.convertSourceDocument.mock.lastCall?.[1] as ConversionSettings;
    expect(lastSettings3.pickedExcludeStack).toEqual([]);
    const mdAfterUndo = await getEditorDoc(host!);
    expect(mdAfterUndo).toContain('PromoCardText');

    // 4. 再排除后全部重置：解锁 + 清栈立即生效
    await act(async () => {
      await ctrl!.requestPointCommit({ pickedExcludeStack: ['#promo-in'] });
      await new Promise((r) => setTimeout(r, 20));
    });
    await act(async () => {
      await ctrl!.resetPointAll();
      await new Promise((r) => setTimeout(r, 30));
    });
    const lastSettings4 = engineMocks.convertSourceDocument.mock.lastCall?.[1] as ConversionSettings;
    expect(lastSettings4.includeSelector).toBe('');
    expect(lastSettings4.pickedExcludeStack).toEqual([]);
    const mdAfterReset = await getEditorDoc(host!);
    expect(mdAfterReset).toContain('PromoCardText');
    expect(mdAfterReset).toContain('SidebarNoiseBlock');
  });
});
