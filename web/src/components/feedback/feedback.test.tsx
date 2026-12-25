// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, useState } from 'react';
import type { ReactNode } from 'react';
import { createRoot } from 'react-dom/client';
import type { Root } from 'react-dom/client';
import type { ImageAsset, QualityWarningAction, UiWarningView } from '../../types/models';
import {
  ExportDialogs,
  ExportConfirmDialog,
  DownloadingExportDialog,
  OverwriteConfirmDialog,
  buildImageSummaryText,
} from '../export/ExportDialogs';
import { ImageFailurePanel } from '../export/ImageFailurePanel';
import { EmptyGuide } from './EmptyGuide';
import { WarningSummary, mapBackendWarningToView } from './WarningSummary';
import { BUILTIN_SAMPLES } from '../../core/samples';
import { sanitizeFileBaseName } from '../../core/export/fileName';

(globalThis as unknown as { IS_REACT_ACT_ENVIRONMENT: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

interface Mounted {
  container: HTMLElement;
  root: Root;
}
const mounted: Mounted[] = [];

function mount(node: ReactNode): Mounted {
  const container = document.createElement('div');
  document.body.appendChild(container);
  const root = createRoot(container);
  mounted.push({ container, root });
  act(() => {
    root.render(node);
  });
  return { container, root };
}

function makeAsset(partial: Partial<ImageAsset> & Pick<ImageAsset, 'imageId' | 'status'>): ImageAsset {
  return {
    originalUrl: `https://example.com/${partial.imageId}.png`,
    sourceRef: { type: 'url', key: `https://example.com/${partial.imageId}.png` },
    localPath: partial.status === 'ready' ? `images/${partial.imageId}.png` : null,
    mimeType: partial.status === 'ready' ? 'image/png' : null,
    ext: partial.status === 'ready' ? 'png' : null,
    byteSize: partial.status === 'ready' ? 1024 : 0,
    resourceId: null,
    previewUrl: partial.status === 'ready' ? `/api/v1/resources/${partial.imageId.padEnd(32, '0').slice(0, 32)}` : null,
    errorCode: partial.status === 'failed' ? 'UPSTREAM_403' : null,
    errorMessage: partial.status === 'failed' ? '目标图床返回 403 防盗链拒绝访问' : null,
    ...partial,
  };
}

beforeEach(() => {
  document.body.innerHTML = '';
});

afterEach(() => {
  for (const item of mounted.splice(0).reverse()) {
    act(() => item.root.unmount());
    item.container.remove();
  }
  vi.restoreAllMocks();
});

describe('T-029 导出弹窗、图片明细、空态示例与警告汇总', () => {
  it('5 种 QualityWarning.action 映射按钮文字与点击分发精确覆盖，null 不渲染按钮，后端 code 不自造 action', () => {
    const actions: QualityWarningAction[] = [null, 'switch-to-file', 'view-original', 'unlock', 'clear-invalid-selectors'];
    const onQualityAction = vi.fn();

    for (const action of actions) {
      const item: UiWarningView = {
        key: `q-${String(action)}`,
        source: 'quality',
        code: `TEST_${action}`,
        severity: 'warning',
        title: '测试质量警告',
        message: `动作类型 ${action}`,
        action,
        recoveryActions: [],
        requestId: null,
        dismissible: true,
        count: 1,
      };
      onQualityAction.mockClear();
      const { container, root } = mount(<WarningSummary warnings={[item]} onQualityAction={onQualityAction} />);
      const buttons = container.querySelectorAll('button[data-action]');
      if (action === null) {
        expect(buttons.length).toBe(0);
      } else {
        expect(buttons.length).toBe(1);
        if (action === 'switch-to-file') expect(buttons[0].textContent).toBe('改用网页文件导入');
        else expect((buttons[0].textContent || '').trim().length).toBeGreaterThan(0);
        act(() => (buttons[0] as HTMLButtonElement).click());
        expect(onQualityAction).toHaveBeenCalledTimes(1);
        expect(onQualityAction).toHaveBeenCalledWith(action);
      }
      act(() => root.unmount());
    }

    for (const code of ['LIKELY_SPA_SHELL', 'REDIRECTED', 'NO_BASE_URL', 'ZIP_MAIN_HTML_FALLBACK']) {
      const mapped = mapBackendWarningToView({ code, message: `后端提示 ${code}`, details: {} });
      expect(mapped.action).toBeNull();
    }
  });

  it('导出确认文件名清洗与记忆、单 HTML 默认保留链接、下载中两分支与完成摘要严格按 imageSummary 5 键', () => {
    const summaryInput = { localReady: 8, embedded: 7, keptOnline: 2, removed: 1, inlinedBytes: 1048576 };
    const summaryText = buildImageSummaryText(summaryInput);
    expect(summaryText).toContain('已内嵌 7 张图片，2 张保留在线链接');
    expect(summaryText).toContain('8');
    expect(summaryText).toContain('移除 1');
    expect(summaryInput).toEqual({ localReady: 8, embedded: 7, keptOnline: 2, removed: 1, inlinedBytes: 1048576 });

    function SessionHost() {
      const [open, setOpen] = useState(true);
      const [confirmed, setConfirmed] = useState<{ fileName: string; inlineImages: boolean } | null>(null);
      return (
        <>
          <button type="button" data-role="reopen-export" onClick={() => setOpen(true)}>
            重新打开
          </button>
          <ExportConfirmDialog
            open={open}
            format="html"
            defaultFileName="a/b:c*d? 标题"
            imageMode="online"
            onConfirm={(r) => {
              setConfirmed(r);
              setOpen(false);
            }}
            onCancel={() => setOpen(false)}
          />
          {confirmed ? <output data-testid="confirmed-out">{JSON.stringify(confirmed)}</output> : null}
        </>
      );
    }

    const { container } = mount(<SessionHost />);
    const nameInput = container.querySelector('#export-filename') as HTMLInputElement;
    expect(nameInput.value).toBe(sanitizeFileBaseName('a/b:c*d? 标题'));
    const linkRadio = container.querySelector('input[name="html-img-policy"][value="link"]') as HTMLInputElement;
    const base64Radio = container.querySelector('input[name="html-img-policy"][value="base64"]') as HTMLInputElement;
    expect(linkRadio.checked).toBe(true);
    expect(base64Radio.checked).toBe(false);

    act(() => base64Radio.click());
    const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')?.set;
    act(() => {
      setter?.call(nameInput, '我的自定义/导出名');
      nameInput.dispatchEvent(new Event('input', { bubbles: true }));
      nameInput.dispatchEvent(new Event('change', { bubbles: true }));
    });
    act(() => (container.querySelector('[data-role="export-confirm-submit"]') as HTMLButtonElement).click());

    expect(container.querySelector('[data-testid="confirmed-out"]')?.textContent).toContain('inlineImages');
    expect(container.querySelector('[data-testid="confirmed-out"]')?.textContent).toContain('"inlineImages":true');

    // 再次打开：记忆本次会话自定义名并清洗非法字符
    act(() => (container.querySelector('[data-role="reopen-export"]') as HTMLButtonElement).click());
    const reopenedInput = container.querySelector('#export-filename') as HTMLInputElement;
    expect(reopenedInput.value).toBe('我的自定义-导出名');
    expect((container.querySelector('input[name="html-img-policy"][value="link"]') as HTMLInputElement).checked).toBe(true);

    // 下载中弹窗与同名覆盖弹窗通过统一 ExportDialogs 挂载
    const onWait = vi.fn();
    const onPartial = vi.fn();
    const onOverConfirm = vi.fn();
    const onOverCancel = vi.fn();
    const host2 = mount(
      <>
        <ExportDialogs
          downloading={{ open: true, done: 14, total: 20, onWait, onExportPartial: onPartial }}
          summary={{ summary: summaryInput }}
        />
        <DownloadingExportDialog open={false} done={0} total={0} onWait={onWait} onExportPartial={onPartial} />
        <OverwriteConfirmDialog open={true} fileName="测试.md" onConfirm={onOverConfirm} onCancel={onOverCancel} />
      </>,
    );

    const dlDialog = host2.container.querySelector('[data-testid="downloading-export-dialog"]') as HTMLElement;
    expect(dlDialog.textContent).toContain('等待下载完成');
    expect(dlDialog.textContent).toContain('按当前已完成部分导出');
    act(() => (dlDialog.querySelector('[data-role="export-wait"]') as HTMLButtonElement).click());
    act(() => (dlDialog.querySelector('[data-role="export-partial"]') as HTMLButtonElement).click());
    expect(onWait).toHaveBeenCalledTimes(1);
    expect(onPartial).toHaveBeenCalledTimes(1);

    expect(host2.container.querySelector('[data-testid="export-summary-toast"]')?.textContent).toContain('已内嵌 7 张图片，2 张保留在线链接');
    act(() => (host2.container.querySelector('[data-role="overwrite-confirm"]') as HTMLButtonElement).click());
    act(() => (host2.container.querySelector('[data-role="overwrite-cancel"]') as HTMLButtonElement).click());
    expect(onOverConfirm).toHaveBeenCalledTimes(1);
    expect(onOverCancel).toHaveBeenCalledTimes(1);
  });

  it('相同 code 后端与前端警告合并一条可展开明细；错误 requestId 与复制摘要；图片失败重试子集与二次确认移除', () => {
    const onQualityAction = vi.fn();
    const onCopyErrorSummary = vi.fn();
    const onConsumeWasReset = vi.fn();

    const sessionItems: UiWarningView[] = [
      {
        key: 'session:1',
        source: 'quality',
        code: 'SHARED_CODE',
        severity: 'warning',
        title: '共享警告',
        message: '会话内第三条消息',
        action: null,
        recoveryActions: [],
        requestId: null,
        dismissible: true,
        count: 2,
      },
      {
        key: 'http:UPSTREAM_403',
        source: 'http',
        code: 'UPSTREAM_403',
        severity: 'error',
        title: '目标站点拒绝访问',
        message: 'HTTP 403 防盗链拦截',
        action: null,
        recoveryActions: [],
        requestId: 'req-abcdef-123456',
        dismissible: true,
        count: 1,
      },
    ];

    const { container } = mount(
      <WarningSummary
        warnings={sessionItems}
        backendWarnings={[{ code: 'SHARED_CODE', message: '后端第一条消息', details: { hop: 1 } }]}
        qualityWarnings={[{ code: 'SHARED_CODE' as never, message: '前端第二条消息', action: null }]}
        backendOnline={false}
        wasReset={true}
        onConsumeWasReset={onConsumeWasReset}
        onQualityAction={onQualityAction}
        onCopyErrorSummary={onCopyErrorSummary}
      />,
    );

    expect(container.querySelectorAll('[data-code="SHARED_CODE"]').length).toBe(1);
    const sharedBar = container.querySelector('[data-code="SHARED_CODE"]') as HTMLElement;
    expect(sharedBar.textContent).toContain('已合并 4 次');
    // 折叠态只展示首条，展开后可见全部三条合并消息
    expect(sharedBar.textContent).toContain('会话内第三条消息');
    expect(sharedBar.textContent).not.toContain('前端第二条消息');
    act(() => (sharedBar.querySelector('button[data-role="toggle-warning-details"]') as HTMLButtonElement).click());
    const popover = sharedBar.querySelector('[data-testid="warning-detail-popover"]') as HTMLElement;
    expect(popover.textContent).toContain('后端第一条消息');
    expect(popover.textContent).toContain('前端第二条消息');
    expect(popover.textContent).toContain('会话内第三条消息');
    expect(sharedBar.querySelector('button[data-action]')).toBeNull();

    // 错误常驻 requestId 与复制摘要
    const errBar = container.querySelector('div[role="alert"][data-code="UPSTREAM_403"]') as HTMLElement;
    expect(errBar).not.toBeNull();
    expect(errBar.getAttribute('data-request-id')).toBe('req-abcdef-123456');
    expect(errBar.textContent).toContain('req-abcdef-123456');
    act(() => (errBar.querySelector('button[data-ui-action="copy-error-summary"]') as HTMLButtonElement).click());
    expect(onCopyErrorSummary).toHaveBeenCalledTimes(1);
    expect(onCopyErrorSummary.mock.calls[0][0]).toContain('req-abcdef-123456');
    expect(onCopyErrorSummary.mock.calls[0][0]).toContain('UPSTREAM_403');

    expect(container.querySelector('[data-testid="offline-banner"]')?.textContent).toContain(
      '后端未连接：URL 抓取与文件解析暂不可用，粘贴 HTML 转换仍可正常使用',
    );
    expect(container.querySelector('[data-testid="prefs-reset-toast"]')?.textContent).toContain('本地参数偏好已重置为默认');
    expect(onConsumeWasReset).toHaveBeenCalledTimes(1);

    // 图片失败明细面板
    const assets: ImageAsset[] = [
      makeAsset({ imageId: 'r1', status: 'ready' }),
      makeAsset({ imageId: 'r2', status: 'ready' }),
      makeAsset({ imageId: 'f1', status: 'failed', originalUrl: 'https://img.example.com/very/long/path/image-one.png?size=large' }),
      makeAsset({ imageId: 'f2', status: 'failed', errorMessage: '连接超时' }),
      makeAsset({ imageId: 'f3', status: 'failed', errorMessage: '非图片内容，疑似防盗链页面' }),
    ];
    const onRetryFailed = vi.fn();
    const onRemoveFailed = vi.fn((subset: ImageAsset[]) => subset.length);
    const panel = mount(
      <ImageFailurePanel assets={assets} onRetryFailed={onRetryFailed} onRemoveFailed={onRemoveFailed} />,
    );

    expect(panel.container.querySelector('[data-testid="image-failure-summary"]')?.textContent).toContain('共 5 张图片：成功 2 张');
    const rows = panel.container.querySelectorAll('tbody tr');
    expect(rows.length).toBe(3);
    expect(panel.container.textContent).toContain('防盗链');
    expect(panel.container.textContent).toContain('连接超时');

    act(() => (panel.container.querySelector('button[data-role="copy-image-url"]') as HTMLButtonElement).click());
    expect(panel.container.querySelector('[data-testid="copy-url-feedback"]')?.textContent).toContain(
      'https://img.example.com/very/long/path/image-one.png?size=large',
    );

    // 重试只回调失败子集
    act(() => (panel.container.querySelector('button[data-role="retry-failed-images"]') as HTMLButtonElement).click());
    expect(onRetryFailed).toHaveBeenCalledTimes(1);
    const retried = onRetryFailed.mock.calls[0][0] as ImageAsset[];
    expect(retried.map((a) => a.imageId)).toEqual(['f1', 'f2', 'f3']);

    // 移除必须先二次确认
    act(() => (panel.container.querySelector('button[data-role="request-remove-failed"]') as HTMLButtonElement).click());
    expect(onRemoveFailed).not.toHaveBeenCalled();
    expect(panel.container.querySelector('[data-testid="remove-confirm-box"]')).not.toBeNull();
    act(() => (panel.container.querySelector('button[data-role="confirm-remove-failed"]') as HTMLButtonElement).click());
    expect(onRemoveFailed).toHaveBeenCalledTimes(1);
    expect(panel.container.querySelector('[data-testid="removed-images-notice"]')?.textContent).toContain('已移除 3 张失败图片引用');
  });

  it('空态引导渲染 4 个 data-sample-id 内置示例卡片并回调对应示例（零外部请求）', () => {
    const onSelectSample = vi.fn();
    const { container } = mount(<EmptyGuide samples={BUILTIN_SAMPLES} onSelectSample={onSelectSample} />);
    const cards = container.querySelectorAll('button[data-sample-id]');
    expect(cards.length).toBe(4);
    act(() => (cards[2] as HTMLButtonElement).click());
    expect(onSelectSample).toHaveBeenCalledWith(BUILTIN_SAMPLES[2]);
    expect(container.querySelectorAll('.showcase-card .sc-thumb').length).toBe(4);
  });
});
