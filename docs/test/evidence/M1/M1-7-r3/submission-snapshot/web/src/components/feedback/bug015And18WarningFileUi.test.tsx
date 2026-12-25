// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { act } from 'react';
import type { ReactNode } from 'react';
import { createRoot } from 'react-dom/client';
import type { Root } from 'react-dom/client';
import { WarningSummary } from './WarningSummary';
import { buildSourceWarningViews } from '../../state/sessionReducer';
import { FileInputPanel } from '../input/FileInputPanel';

(globalThis as unknown as { IS_REACT_ACT_ENVIRONMENT: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const mounted: Array<{ container: HTMLElement; root: Root }> = [];
function mount(node: ReactNode) {
  const container = document.createElement('div');
  document.body.appendChild(container);
  const root = createRoot(container);
  mounted.push({ container, root });
  act(() => {
    root.render(node);
  });
  return { container, root };
}

afterEach(() => {
  for (const m of mounted.splice(0)) {
    act(() => m.root.unmount());
    m.container.remove();
  }
});

describe('Bug-015：SPA 空壳警告带一键「改用网页文件导入」恢复按钮', () => {
  it('buildSourceWarningViews 为 LIKELY_SPA_SHELL 配置 switch-to-file recoveryActions，WarningSummary 真实渲染并回调', () => {
    const views = buildSourceWarningViews(
      [{ code: 'LIKELY_SPA_SHELL', message: '该页面可能依赖 JavaScript 动态渲染，若内容不完整请用浏览器另存为网页后导入' }],
      'url',
    );
    expect(views[0].recoveryActions.some((a) => a.key === 'switch-to-file' && a.label === '改用网页文件导入')).toBe(true);

    const onRecoveryAction = vi.fn();
    const { container } = mount(
      <WarningSummary warnings={views} backendOnline={true} onRecoveryAction={onRecoveryAction} />,
    );
    const btn = container.querySelector('button[data-recovery-action="switch-to-file"]') as HTMLButtonElement | null;
    expect(btn).not.toBeNull();
    expect(btn?.textContent).toContain('改用网页文件导入');
    act(() => {
      btn?.click();
    });
    expect(onRecoveryAction).toHaveBeenCalledWith('switch-to-file');

    // 普通 REDIRECTED 后端提示不附带文件导入按钮
    const redir = buildSourceWarningViews([{ code: 'REDIRECTED', message: '页面发生了 1 次重定向' }], 'url');
    expect(redir[0].recoveryActions.length).toBe(0);
  });
});

describe('Bug-018：暂存文件与已载入文件卡片状态文案区分', () => {
  it('loadedFile.charset 为 auto 的暂存态显示已选待解析而非已载入，已解码 charset 显示已载入', () => {
    const onSubmitFile = vi.fn();
    const { container, root } = mount(
      <FileInputPanel
        backendOnline={true}
        loadedFile={{ fileName: 'staged.mhtml', byteSize: 1024, charset: 'auto', sourceType: 'mhtml' }}
        onSubmitFile={onSubmitFile}
      />,
    );
    const stagedCard = container.querySelector('[data-testid="file-card"]');
    expect(stagedCard?.textContent).toContain('已选待解析');
    expect(stagedCard?.textContent).not.toContain('已载入');

    act(() => {
      root.render(
        <FileInputPanel
          backendOnline={true}
          loadedFile={{ fileName: 'loaded.mhtml', byteSize: 2048, charset: 'utf-8', sourceType: 'mhtml' }}
          onSubmitFile={onSubmitFile}
        />,
      );
    });
    const loadedCard = container.querySelector('[data-testid="file-card"]');
    expect(loadedCard?.textContent).toContain('已载入');
    expect(loadedCard?.textContent).toContain('utf-8');
  });
});
