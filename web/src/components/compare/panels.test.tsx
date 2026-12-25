// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act } from 'react';
import type { ReactNode } from 'react';
import { createRoot } from 'react-dom/client';
import type { Root } from 'react-dom/client';
import type { EditorView } from '@codemirror/view';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { CodeEditor } from './CodeEditor';
import { LeftPanel, RAW_FULL_SCOPE_DISABLED_NOTE } from './LeftPanel';
import type { LeftPanelProps } from './LeftPanel';
import { RightPanel } from './RightPanel';

(globalThis as unknown as { IS_REACT_ACT_ENVIRONMENT: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

if (typeof Range !== 'undefined') {
  if (!Range.prototype.getClientRects) {
    Range.prototype.getClientRects = function getClientRects() {
      return { length: 0, item: () => null } as unknown as DOMRectList;
    };
  }
  if (!Range.prototype.getBoundingClientRect) {
    Range.prototype.getBoundingClientRect = function getBoundingClientRect() {
      return { x: 0, y: 0, left: 0, top: 0, right: 0, bottom: 0, width: 0, height: 0, toJSON: () => ({}) } as DOMRect;
    };
  }
}
if (typeof document !== 'undefined' && !document.elementFromPoint) {
  document.elementFromPoint = () => null;
}
if (typeof window !== 'undefined' && !window.ResizeObserver) {
  class StubResizeObserver {
    observe(): void {}
    unobserve(): void {}
    disconnect(): void {}
  }
  (window as unknown as { ResizeObserver: typeof StubResizeObserver }).ResizeObserver = StubResizeObserver;
}
if (typeof window !== 'undefined' && !window.requestAnimationFrame) {
  window.requestAnimationFrame = (cb: FrameRequestCallback) => window.setTimeout(() => cb(performance.now()), 16);
  window.cancelAnimationFrame = (id: number) => window.clearTimeout(id);
}

interface MountedRoot {
  root: Root;
  container: HTMLElement;
  unmounted: boolean;
}

const mountedList: MountedRoot[] = [];

function mountNode(node: ReactNode): MountedRoot {
  const container = document.createElement('div');
  document.body.appendChild(container);
  const root = createRoot(container);
  const item: MountedRoot = { root, container, unmounted: false };
  mountedList.push(item);
  act(() => {
    root.render(node);
  });
  return item;
}

async function unmountItem(item: MountedRoot): Promise<void> {
  if (item.unmounted) return;
  item.unmounted = true;
  await act(async () => {
    item.root.unmount();
  });
  item.container.remove();
  const idx = mountedList.indexOf(item);
  if (idx >= 0) mountedList.splice(idx, 1);
}

function updateNode(item: MountedRoot, node: ReactNode): void {
  act(() => {
    item.root.render(node);
  });
}

async function waitFor(cond: () => boolean, label: string, timeoutMs = 2500): Promise<void> {
  const start = Date.now();
  while (!cond()) {
    if (Date.now() - start > timeoutMs) {
      throw new Error(`等待超时：${label}（${timeoutMs}ms 内条件未满足）`);
    }
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 20));
    });
  }
}

async function findEditorView(container: HTMLElement): Promise<EditorView | null> {
  const viewMod = await import('@codemirror/view');
  const el = container.querySelector<HTMLElement>('.cm-editor');
  return el ? viewMod.EditorView.findFromDOM(el) : null;
}

function listSourceFiles(dir: string): string[] {
  const out: string[] = [];
  for (const entry of readdirSync(dir)) {
    const full = join(dir, entry);
    if (statSync(full).isDirectory()) out.push(...listSourceFiles(full));
    else if (/\.(ts|tsx)$/.test(entry) && !/\.test\.(ts|tsx)$/.test(entry)) out.push(full);
  }
  return out;
}

const CONVERTED_HTML = '<!DOCTYPE html><html><head><title>转换</title></head><body><article><h1>正文标题</h1><p>ONLY_CONVERTED_SENTINEL</p><a href="https://example.com/doc">正文链接</a></article></body></html>';
const ORIGINAL_HTML = '<!DOCTYPE html><html><head><title>原始</title></head><body><aside>NOISE_SIDEBAR_BLOCK</aside><article data-w2m-uid="1001"><h1>正文标题</h1><p>正文段落</p></article></body></html>';

const forbiddenScriptToken = 'allow-' + 'scripts';
const forbiddenDomHtmlProp = 'dangerously' + 'SetInnerHTML';

beforeEach(() => {
  document.body.innerHTML = '';
});

afterEach(async () => {
  for (const item of mountedList.slice().reverse()) {
    await unmountItem(item);
  }
  mountedList.length = 0;
  vi.restoreAllMocks();
});

describe('T-020 CodeMirror 懒加载与左右基础面板', () => {
  it('CodeEditor 静态扫描只动态 import 批准的 5 个子包，全局源码零禁入 DOM 属性字面', () => {
    const src = readFileSync(join(process.cwd(), 'src', 'components', 'compare', 'CodeEditor.tsx'), 'utf8');
    const staticImportLines = src
      .split('\n')
      .map((l) => l.trim())
      .filter((l) => /^import\s+(?!type\b)[^=]*from\s+['"]/.test(l));
    expect(staticImportLines.length).toBeGreaterThan(0);
    for (const line of staticImportLines) {
      expect(line).toContain("from 'react'");
      expect(line).not.toContain('@codemirror');
    }

    const dynImports = Array.from(src.matchAll(/import\(\s*['"]([^'"]+)['"]\s*\)/g)).map((m) => m[1]).sort();
    expect(dynImports).toEqual(
      ['@codemirror/commands', '@codemirror/lang-html', '@codemirror/lang-markdown', '@codemirror/state', '@codemirror/view'].sort(),
    );
    expect(src).not.toContain('basic-setup');
    expect(src).toContain('.destroy()');

    for (const file of listSourceFiles(join(process.cwd(), 'src'))) {
      const content = readFileSync(file, 'utf8');
      expect(content.includes(forbiddenDomHtmlProp)).toBe(false);
    }
  });

  it('CodeEditor 懒加载挂载、行号、外部 value 同步不回环、真实事务触发 onChange、Compartment 原地重配不重建视图、卸载 destroy 无残留', async () => {
    const viewMod = await import('@codemirror/view');
    const destroySpy = vi.spyOn(viewMod.EditorView.prototype, 'destroy');

    const onChange = vi.fn();
    const onReady = vi.fn();
    const item = mountNode(
      <CodeEditor
        value={'初始第一行\n第二行'}
        language="markdown"
        ariaLabel="Markdown 可编辑源码"
        onChange={onChange}
        onEditorReady={onReady}
      />,
    );

    expect(item.container.querySelector('.cm-editor')).toBeNull();
    await waitFor(() => item.container.querySelector('.cm-editor') !== null, 'CodeMirror 懒加载挂载');
    const viewInstance = (await findEditorView(item.container))!;

    expect(viewInstance).not.toBeNull();
    expect(viewInstance.state.doc.toString()).toBe('初始第一行\n第二行');
    expect(onReady).toHaveBeenCalledTimes(1);
    expect(item.container.querySelector('.cm-lineNumbers')).not.toBeNull();
    expect(item.container.querySelector('.cm-content')?.getAttribute('aria-label')).toBe('Markdown 可编辑源码');
    const editorDomBefore = item.container.querySelector('.cm-editor')!;

    updateNode(
      item,
      <CodeEditor value="外部受控更新文本" language="markdown" ariaLabel="Markdown 可编辑源码" onChange={onChange} onEditorReady={onReady} />,
    );
    await waitFor(() => viewInstance.state.doc.toString() === '外部受控更新文本', '外部 value 同步到内部 doc');
    expect(onChange).not.toHaveBeenCalled();
    expect(onReady).toHaveBeenCalledTimes(1);

    // 真实 CodeMirror 文档插入事务触发 onChange
    act(() => {
      viewInstance.dispatch({
        changes: { from: viewInstance.state.doc.length, insert: '（用户真实输入追加）' },
      });
    });
    expect(onChange).toHaveBeenCalledTimes(1);
    expect(onChange.mock.calls[0][0]).toBe('外部受控更新文本（用户真实输入追加）');

    // readOnly / language 切换通过 Compartment 原地重配：同一个 .cm-editor DOM 节点不变（证明未重建实例）
    updateNode(item, <CodeEditor value="外部受控更新文本" language="html" ariaLabel="HTML 只读" readOnly={true} />);
    await waitFor(() => item.container.querySelector('.cm-content')?.getAttribute('contenteditable') === 'false', 'readOnly 生效');
    expect(item.container.querySelector('.cm-editor')).toBe(editorDomBefore);
    expect(item.container.querySelector('.cm-content')?.getAttribute('aria-label')).toBe('HTML 只读');

    updateNode(item, <CodeEditor value="外部受控更新文本" language="html" ariaLabel="HTML 只读" readOnly={false} />);
    await waitFor(() => item.container.querySelector('.cm-content')?.getAttribute('contenteditable') === 'true', '可编辑恢复');
    expect(item.container.querySelector('.cm-editor')).toBe(editorDomBefore);

    const destroyBefore = destroySpy.mock.calls.length;
    await unmountItem(item);
    expect(destroySpy.mock.calls.length).toBeGreaterThan(destroyBefore);
    expect(destroySpy.mock.instances).toContain(viewInstance);
    expect(editorDomBefore.isConnected).toBe(false);
    expect(item.container.querySelector('.cm-editor')).toBeNull();

    const fresh = mountNode(<CodeEditor value="第二次挂载内容" language="html" ariaLabel="HTML 编辑器" />);
    await waitFor(() => fresh.container.querySelector('.cm-editor') !== null, '二次挂载');
    expect(fresh.container.querySelectorAll('.cm-editor')).toHaveLength(1);
    const freshView = (await findEditorView(fresh.container))!;
    expect(freshView).not.toBe(viewInstance);
    expect(freshView.state.doc.toString()).toBe('第二次挂载内容');
  });

  it('左栏 onlyInScope 同源一致（预览与源码 doc 严格等于 convertedSourceHtml 或原始输入）、raw-full 无裁剪置灰精确说明与回调分发', async () => {
    const onLeftViewChange = vi.fn();
    const onOnlyInScopeChange = vi.fn();
    const onTogglePointSelect = vi.fn();

    const baseProps: LeftPanelProps = {
      leftView: 'preview',
      onLeftViewChange,
      onlyInScope: true,
      onOnlyInScopeChange,
      onTogglePointSelect,
      contentMode: 'smart',
      convertedSourceHtml: CONVERTED_HTML,
      originalHtmlWithUids: ORIGINAL_HTML,
      baseUrl: 'https://example.com/post/',
      docId: 'doc-left-1',
    };

    const item = mountNode(<LeftPanel {...baseProps} />);
    let iframe = item.container.querySelector('iframe')!;
    expect(iframe).not.toBeNull();
    expect(iframe.getAttribute('sandbox')).toBe('');
    const srcdoc = iframe.getAttribute('srcdoc') || '';
    expect(srcdoc).toContain('ONLY_CONVERTED_SENTINEL');
    expect(srcdoc).not.toContain('NOISE_SIDEBAR_BLOCK');
    expect(srcdoc).toContain("script-src 'none'; object-src 'none'");
    expect(srcdoc).not.toContain(forbiddenScriptToken);
    expect(srcdoc).toContain('data-preview-href=');
    expect(item.container.querySelector('[data-testid="left-body"]')?.getAttribute('data-show-converted')).toBe('true');

    updateNode(item, <LeftPanel {...baseProps} onlyInScope={false} />);
    iframe = item.container.querySelector('iframe')!;
    expect(iframe.getAttribute('srcdoc') || '').toContain('NOISE_SIDEBAR_BLOCK');
    expect(item.container.querySelector('[data-testid="left-body"]')?.getAttribute('data-show-converted')).toBe('false');

    // HTML 源码视图 onlyInScope=true：CodeMirror 内部完整文档字符串严格等于 convertedSourceHtml
    updateNode(item, <LeftPanel {...baseProps} leftView="source" onlyInScope={true} />);
    await waitFor(() => item.container.querySelector('.cm-editor') !== null, 'HTML 源码 CodeEditor 挂载');
    const sourceView = (await findEditorView(item.container))!;
    await waitFor(() => sourceView.state.doc.toString() === CONVERTED_HTML, '源码 doc 与 convertedSourceHtml 100% 一致');
    expect(item.container.querySelector('[data-readonly="true"]')).not.toBeNull();

    // 关闭 onlyInScope 后源码严格等于原始输入 HTML（同时验证只读模式拦截非 remote 的用户事务修改）
    updateNode(item, <LeftPanel {...baseProps} leftView="source" onlyInScope={false} />);
    await waitFor(() => sourceView.state.doc.toString() === ORIGINAL_HTML, '源码 doc 与原始 HTML 100% 一致');
    act(() => {
      sourceView.dispatch({ changes: { from: 0, to: sourceView.state.doc.length, insert: '用户试图篡改只读源码' } });
    });
    expect(sourceView.state.doc.toString()).toBe(ORIGINAL_HTML); // 只读 changeFilter 仍有效拦截非受控修改
    expect(item.container.textContent).not.toContain(RAW_FULL_SCOPE_DISABLED_NOTE);
    expect(onOnlyInScopeChange).not.toHaveBeenCalled();

    const previewBtn = item.container.querySelector('button[data-left-view="preview"]') as HTMLButtonElement;
    act(() => previewBtn.click());
    expect(onLeftViewChange).toHaveBeenCalledWith('preview');

    const pickBtn = item.container.querySelector('button[data-role="toggle-point-select"]') as HTMLButtonElement;
    act(() => pickBtn.click());
    expect(onTogglePointSelect).toHaveBeenCalledWith(true);

    const rawFullProps: LeftPanelProps = {
      ...baseProps,
      contentMode: 'raw-full',
      pickedExcludeStack: [],
      customCssSelectors: [],
      includeSelector: '',
    };
    updateNode(item, <LeftPanel {...rawFullProps} />);
    const cb = item.container.querySelector('#left-only-in-scope') as HTMLInputElement;
    expect(cb.disabled).toBe(true);
    expect(item.container.querySelector('[data-testid="only-in-scope-disabled-note"]')?.textContent).toBe(
      '原始全文不做正文范围裁剪（仍清理隐藏重复副本），无需切换转换范围',
    );

    updateNode(item, <LeftPanel {...rawFullProps} customCssSelectors={['.my-hide']} />);
    expect((item.container.querySelector('#left-only-in-scope') as HTMLInputElement).disabled).toBe(false);

    updateNode(item, <LeftPanel {...rawFullProps} pickedExcludeStack={['.ad']} />);
    expect((item.container.querySelector('#left-only-in-scope') as HTMLInputElement).disabled).toBe(false);

    updateNode(item, <LeftPanel {...rawFullProps} includeSelector="#main" />);
    expect((item.container.querySelector('#left-only-in-scope') as HTMLInputElement).disabled).toBe(false);
  });

  it('左栏沙箱 8 组合真值表全对、永不包含脚本权限令牌，sandbox 值变化时 iframe DOM 节点引用更换销毁重建', () => {
    const item = mountNode(<LeftPanel leftView="preview" onlyInScope={true} contentMode="smart" convertedSourceHtml={CONVERTED_HTML} originalHtmlWithUids={ORIGINAL_HTML} />);
    const base: LeftPanelProps = {
      leftView: 'preview',
      onlyInScope: true,
      contentMode: 'smart',
      convertedSourceHtml: CONVERTED_HTML,
      originalHtmlWithUids: ORIGINAL_HTML,
      docId: 'doc-truth-table',
    };

    let prevSandbox: string | null = null;
    let prevIframe: HTMLIFrameElement | null = null;

    for (const pointSelectActive of [false, true]) {
      for (const onlyInScope of [true, false]) {
        for (const markRemoved of [true, false]) {
          updateNode(
            item,
            <LeftPanel {...base} pointSelectActive={pointSelectActive} onlyInScope={onlyInScope} markRemoved={markRemoved} />,
          );
          const iframe = item.container.querySelector('iframe')!;
          const sandboxAttr = iframe.getAttribute('sandbox');
          const expected = pointSelectActive || (!onlyInScope && markRemoved) ? 'allow-same-origin' : '';
          expect(sandboxAttr).toBe(expected);
          expect(sandboxAttr || '').not.toContain(forbiddenScriptToken);

          if (prevSandbox !== null && sandboxAttr !== prevSandbox) {
            expect(iframe).not.toBe(prevIframe);
          }
          prevSandbox = sandboxAttr;
          prevIframe = iframe;
        }
      }
    }

    const activeSrcdoc = item.container.querySelector('iframe')!.getAttribute('srcdoc') || '';
    expect(activeSrcdoc).toContain('NOISE_SIDEBAR_BLOCK');
  });

  it('右栏手改回调、dirty 徽标与重置可用态、渲染预览永远 sandbox="" 且 Frontmatter 进折叠属性条无 h2 标题、XSS 被消毒', async () => {
    const onMarkdownChange = vi.fn();
    const onResetMarkdown = vi.fn();
    const initialMd = '## 初始标题\n\n正文初始文字';

    const item = mountNode(
      <RightPanel markdown={initialMd} isDirty={false} rightView="markdown" onMarkdownChange={onMarkdownChange} onResetMarkdown={onResetMarkdown} />,
    );
    expect(item.container.querySelector('[data-testid="dirty-badge"]')).toBeNull();
    const resetBtn = item.container.querySelector('[data-role="reset-markdown"]') as HTMLButtonElement;
    expect(resetBtn.disabled).toBe(true);

    await waitFor(() => item.container.querySelector('.cm-editor') !== null, 'Markdown CodeEditor 懒加载');
    const v = (await findEditorView(item.container))!;
    await waitFor(() => v.state.doc.toString() === initialMd, '初始 Markdown 进入编辑器');

    // 真实 CodeMirror 文档插入事务触发 onMarkdownChange
    act(() => {
      v.dispatch({ changes: { from: v.state.doc.length, insert: '\n\n真实手改追加文字XYZ' } });
    });
    expect(onMarkdownChange).toHaveBeenCalledTimes(1);
    expect(onMarkdownChange.mock.calls[0][0]).toContain('真实手改追加文字XYZ');

    // 外部 value 同步不触发 onChange 回环
    updateNode(item, <RightPanel markdown={initialMd + '\n\n外部同步一句'} isDirty={false} rightView="markdown" onMarkdownChange={onMarkdownChange} onResetMarkdown={onResetMarkdown} />);
    await waitFor(() => v.state.doc.toString() === initialMd + '\n\n外部同步一句', '外部同步就绪');
    expect(onMarkdownChange).toHaveBeenCalledTimes(1);

    updateNode(item, <RightPanel markdown={initialMd} isDirty={true} rightView="markdown" onMarkdownChange={onMarkdownChange} onResetMarkdown={onResetMarkdown} />);
    expect(item.container.querySelector('[data-testid="dirty-badge"]')?.textContent).toBe('已手动修改');
    const activeReset = item.container.querySelector('[data-role="reset-markdown"]') as HTMLButtonElement;
    expect(activeReset.disabled).toBe(false);
    act(() => activeReset.click());
    expect(onResetMarkdown).toHaveBeenCalledTimes(1);

    const richMd = [
      '---',
      'title: "我的文档标题"',
      'source: "https://example.com/a"',
      '---',
      '',
      '# 正文一级标题',
      '',
      '<script>window.__evil = 1;</script>',
      '',
      '| 名称 | 数值 |',
      '| --- | --- |',
      '| 甲 | 1 |',
      '',
      '- [x] 已完成事项',
      '',
    ].join('\n');
    updateNode(item, <RightPanel markdown={richMd} isDirty={true} rightView="preview" onMarkdownChange={onMarkdownChange} onResetMarkdown={onResetMarkdown} />);
    const iframe = item.container.querySelector('[data-testid="right-preview-iframe"]') as HTMLIFrameElement;
    expect(iframe).not.toBeNull();
    expect(iframe.getAttribute('sandbox')).toBe('');
    const srcdoc = iframe.getAttribute('srcdoc') || iframe.srcdoc || '';
    expect(srcdoc).toContain("script-src 'none'; object-src 'none'");
    expect(srcdoc).not.toContain(forbiddenScriptToken);
    expect(srcdoc).not.toContain('<script');
    expect(srcdoc).not.toContain('window.__evil');
    expect(srcdoc).toContain('<table');
    expect(srcdoc).toContain('type="checkbox"');
    expect(srcdoc).toContain('<details');
    expect(srcdoc).not.toMatch(/<details[^>]*\sopen[\s=>]/);
    expect(srcdoc).toContain('<dt>title</dt>');
    expect(srcdoc).not.toMatch(/<h[1-6][^>]*>\s*title\s*:/i);

    updateNode(item, <RightPanel markdown={richMd + '\n\n新增预览段落'} isDirty={false} rightView="preview" onMarkdownChange={onMarkdownChange} onResetMarkdown={onResetMarkdown} />);
    const iframe2 = item.container.querySelector('[data-testid="right-preview-iframe"]') as HTMLIFrameElement;
    expect(iframe2.getAttribute('sandbox')).toBe('');
    expect(iframe2.getAttribute('srcdoc') || '').toContain('新增预览段落');

    const onRightViewChange = vi.fn();
    updateNode(item, <RightPanel markdown={richMd} isDirty={false} rightView="preview" onRightViewChange={onRightViewChange} />);
    act(() => (item.container.querySelector('button[data-right-tab="markdown"]') as HTMLButtonElement).click());
    expect(onRightViewChange).toHaveBeenCalledWith('markdown');
  });
});
