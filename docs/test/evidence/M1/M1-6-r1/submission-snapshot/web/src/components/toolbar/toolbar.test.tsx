// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, useState } from 'react';
import type { ReactNode } from 'react';
import { createRoot } from 'react-dom/client';
import type { Root } from 'react-dom/client';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { createDefaultSettings } from '../../core/constants';
import type { ConversionSettings } from '../../types/models';
import { InputSection } from '../input/InputSection';
import { FileInputPanel } from '../input/FileInputPanel';
import { ConfigToolbar } from './ConfigToolbar';
import { AdvancedDrawer } from './AdvancedDrawer';

(globalThis as unknown as { IS_REACT_ACT_ENVIRONMENT: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

interface Mounted {
  container: HTMLElement;
  root: Root;
}

const mountedList: Mounted[] = [];

function mount(node: ReactNode): Mounted {
  const container = document.createElement('div');
  document.body.appendChild(container);
  const root = createRoot(container);
  mountedList.push({ container, root });
  act(() => {
    root.render(node);
  });
  return { container, root };
}

function setInputValue(input: HTMLInputElement | HTMLTextAreaElement, value: string) {
  const proto = input instanceof HTMLTextAreaElement ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
  const setter = Object.getOwnPropertyDescriptor(proto, 'value')?.set;
  act(() => {
    setter?.call(input, value);
    input.dispatchEvent(new Event('input', { bubbles: true }));
    input.dispatchEvent(new Event('change', { bubbles: true }));
  });
}

function setSelectValue(select: HTMLSelectElement, value: string) {
  const setter = Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, 'value')?.set;
  act(() => {
    setter?.call(select, value);
    select.dispatchEvent(new Event('change', { bubbles: true }));
  });
}

function dispatchDrag(type: string, files: File[] = []) {
  const ev = new Event(type, { bubbles: true, cancelable: true });
  Object.defineProperty(ev, 'dataTransfer', { value: { files } });
  act(() => {
    window.dispatchEvent(ev);
  });
}

beforeEach(() => {
  document.body.innerHTML = '';
});

afterEach(() => {
  for (const item of mountedList.splice(0).reverse()) {
    act(() => {
      item.root.unmount();
    });
    item.container.remove();
  }
  vi.restoreAllMocks();
});

describe('T-028 输入区、配置工具栏与高级设置抽屉', () => {
  it('展示当前文档真实解码编码徽标（契约 5.3：UI 直接展示真实编码）', () => {
    const props = {
      contentMode: 'smart' as const,
      onContentModeChange: () => undefined,
      imageMode: 'online' as const,
      onImageModeChange: () => undefined,
      metadataStyle: 'frontmatter' as const,
      onMetadataStyleChange: () => undefined,
      onOpenDrawer: () => undefined,
      onExportMain: () => undefined,
      onExportHtml: () => undefined,
      onExportFolder: () => undefined,
      onCopyMarkdown: () => undefined,
    };
    const m = mount(<ConfigToolbar {...props} sourceCharset="gb18030" />);
    expect(m.container.querySelector('[data-testid="source-charset-badge"]')?.textContent).toContain('gb18030');
    const m2 = mount(<ConfigToolbar {...props} />);
    expect(m2.container.querySelector('[data-testid="source-charset-badge"]')).toBeNull();
  });

  it('主界面精简无 Turndown 细节；抽屉覆盖全量持久化键、两去噪开关精确键名、linkStyle 联动与抽屉限宽 ≤560px', () => {
    const onChange = vi.fn();
    const onResetDefaults = vi.fn();
    const onToolbarMode = vi.fn();

    function Harness() {
      const [settings, setSettings] = useState<ConversionSettings>(createDefaultSettings());
      const [open, setOpen] = useState(true);
      const [preset, setPreset] = useState(settings.preset);
      return (
        <>
          <ConfigToolbar
            title="测试文章标题"
            textChars={1234}
            contentMode={settings.contentMode}
            onContentModeChange={(m) => {
              onToolbarMode(m);
              setSettings((s) => ({ ...s, contentMode: m }));
            }}
            imageMode="online"
            onImageModeChange={() => undefined}
            metadataStyle={settings.metadataStyle}
            onMetadataStyleChange={(metadataStyle) => setSettings((s) => ({ ...s, metadataStyle }))}
            preset={preset}
            onOpenDrawer={() => setOpen(true)}
            onExportMain={() => undefined}
            onExportHtml={() => undefined}
            onExportFolder={() => undefined}
            onCopyMarkdown={() => undefined}
          />
          <AdvancedDrawer
            open={open}
            onClose={() => setOpen(false)}
            settings={settings}
            isRecomputing={false}
            onChange={(patch) => {
              onChange(patch);
              if (patch.preset) setPreset(patch.preset);
              setSettings((s) => ({ ...s, ...patch }));
            }}
            onResetDefaults={() => {
              onResetDefaults();
              setSettings(createDefaultSettings());
              setPreset('default-gfm');
            }}
          />
        </>
      );
    }

    const { container } = mount(<Harness />);
    const toolbar = container.querySelector('[data-testid="config-toolbar"]') as HTMLElement;
    expect(toolbar).not.toBeNull();

    // 工具条精简：无 Turndown 细节下拉与抽屉内部字段控件
    for (const k of ['preset', 'headingStyle', 'bulletListMarker', 'codeBlockStyle', 'linkStyle', 'tables', 'denoiseHiddenFloat']) {
      expect(toolbar.querySelector(`[data-setting="${k}"]`)).toBeNull();
    }
    expect(toolbar.querySelector('button[data-content-mode="smart"]')?.getAttribute('aria-checked')).toBe('true');

    const drawer = container.querySelector('[data-testid="advanced-drawer"]') as HTMLElement;
    expect(drawer.classList.contains('is-open')).toBe(true);
    expect(drawer.style.maxWidth).toBe('560px');
    expect(parseFloat(drawer.style.maxWidth)).toBeLessThanOrEqual(560);
    expect(drawer.style.width).toContain('540px');

    // 抽屉覆盖全部持久化设置键（除工具条承载的 contentMode/metadataStyle 与会话内存 3 键）
    const expectedDrawerKeys = [
      'preset',
      'headingStyle',
      'bulletListMarker',
      'codeBlockStyle',
      'emDelimiter',
      'strongDelimiter',
      'linkStyle',
      'linkReferenceStyle',
      'hr',
      'tables',
      'strikethrough',
      'taskListItems',
      'keepImages',
      'removeEmptyLinks',
      'keepMathLatex',
      'smartCodeBlock',
      'tableSafety',
      'stripZeroWidth',
      'keepAllTabs',
      'keepMediaPlaceholders',
      'denoiseHiddenFloat',
      'denoiseFeatureDensity',
      'customCssSelectors',
    ];
    for (const k of expectedDrawerKeys) {
      expect(drawer.querySelector(`[data-setting="${k}"]`), `missing drawer control ${k}`).not.toBeNull();
    }

    // 两个独立去噪开关切换分别提交精确键名
    const denoiseFloat = drawer.querySelector('input[data-setting="denoiseHiddenFloat"]') as HTMLInputElement;
    const denoiseFeat = drawer.querySelector('input[data-setting="denoiseFeatureDensity"]') as HTMLInputElement;
    act(() => denoiseFloat.click());
    act(() => denoiseFeat.click());
    expect(onChange).toHaveBeenCalledWith({ denoiseHiddenFloat: false });
    expect(onChange).toHaveBeenCalledWith({ denoiseFeatureDensity: false });

    // linkStyle != referenced 时 linkReferenceStyle 禁用
    const linkRef = drawer.querySelector('select[data-setting="linkReferenceStyle"]') as HTMLSelectElement;
    expect(linkRef.disabled).toBe(true);
    setSelectValue(drawer.querySelector('select[data-setting="linkStyle"]') as HTMLSelectElement, 'referenced');
    expect((drawer.querySelector('select[data-setting="linkReferenceStyle"]') as HTMLSelectElement).disabled).toBe(false);
    setSelectValue(drawer.querySelector('select[data-setting="linkReferenceStyle"]') as HTMLSelectElement, 'shortcut');
    expect(onChange).toHaveBeenLastCalledWith({ linkReferenceStyle: 'shortcut' });

    // preset 切换
    setSelectValue(drawer.querySelector('select[data-setting="preset"]') as HTMLSelectElement, 'concise');
    expect(onChange).toHaveBeenLastCalledWith({ preset: 'concise' });

    // 代码块缩进提示与公式关闭提示
    setSelectValue(drawer.querySelector('select[data-setting="codeBlockStyle"]') as HTMLSelectElement, 'indented');
    expect(drawer.querySelector('[data-testid="code-block-indented-note"]')).not.toBeNull();
    act(() => (drawer.querySelector('input[data-setting="keepMathLatex"]') as HTMLInputElement).click());
    expect(drawer.querySelector('[data-testid="keep-math-latex-off-note"]')?.textContent).toContain('纯文本');

    // 手输 CSS 保留原始草稿态、标红非法项并显示 INVALID_SELECTOR、合法子集提交
    const cssArea = drawer.querySelector('#custom-css-selectors') as HTMLTextAreaElement;
    setInputValue(cssArea, '.promo-card, ??bad??\n.side');
    expect(cssArea.value).toBe('.promo-card, ??bad??\n.side');
    expect(cssArea.classList.contains('is-invalid')).toBe(true);
    expect(drawer.querySelector('[data-testid="custom-css-errors"]')?.textContent).toContain('INVALID_SELECTOR');
    expect(drawer.querySelector('[data-testid="custom-css-errors"]')?.textContent).toContain('??bad??');
    expect(onChange).toHaveBeenLastCalledWith({ customCssSelectors: ['.promo-card', '.side'] });

    // 恢复默认安全预设回调与草稿外部同步清空
    act(() => (drawer.querySelector('[data-role="reset-preset"]') as HTMLButtonElement).click());
    expect(onResetDefaults).toHaveBeenCalledTimes(1);
    expect((drawer.querySelector('#custom-css-selectors') as HTMLTextAreaElement).value).toBe('');

    // 工具条三档按钮回调
    act(() => (toolbar.querySelector('button[data-content-mode="denoised-full"]') as HTMLButtonElement).click());
    expect(onToolbarMode).toHaveBeenCalledWith('denoised-full');
  });

  it('文件拖拽计数防闪烁、多文件取首合法并提示、20MB 预检、文件卡片字段与后端离线输入可用性矩阵', () => {
    const onSubmitFile = vi.fn();
    const onPrecheck = vi.fn();
    const { container, root } = mount(
      <FileInputPanel backendOnline={true} onSubmitFile={onSubmitFile} onPrecheckMessage={onPrecheck} />,
    );

    // 计数器：两次 dragenter + 一次 dragleave 仍显示遮罩，再一次离开才消失
    dispatchDrag('dragenter');
    dispatchDrag('dragenter');
    expect(container.querySelector('[data-testid="page-drop-overlay"]')?.textContent).toContain('松开以解析网页文件');
    dispatchDrag('dragleave');
    expect(container.querySelector('[data-testid="page-drop-overlay"]')).not.toBeNull();
    dispatchDrag('dragleave');
    expect(container.querySelector('[data-testid="page-drop-overlay"]')).toBeNull();

    const invalidTxt = new File(['x'], 'notes.txt', { type: 'text/plain' });
    const f1 = new File(['<html><body>one</body></html>'], 'first.mhtml', { type: 'multipart/related' });
    const f2 = new File(['<html><body>two</body></html>'], 'second.html', { type: 'text/html' });
    dispatchDrag('drop', [invalidTxt, f1, f2]);

    expect(onSubmitFile).toHaveBeenCalledTimes(1);
    expect(onSubmitFile.mock.calls[0][0].name).toBe('first.mhtml');
    expect(container.querySelector('[data-testid="file-precheck-notice"]')?.textContent).toContain('当前版本一次处理一个文件');

    // 单个超 20MB 预检拒绝
    onSubmitFile.mockClear();
    const big = new File(['big'], 'huge.html', { type: 'text/html' });
    Object.defineProperty(big, 'size', { value: 21 * 1024 * 1024 });
    dispatchDrag('drop', [big]);
    expect(onSubmitFile).not.toHaveBeenCalled();
    expect(container.querySelector('[data-testid="file-precheck-notice"]')?.textContent).toContain('20MB');

    act(() => {
      root.render(
        <FileInputPanel
          backendOnline={true}
          loadedFile={{ fileName: 'saved-page.mhtml', byteSize: 2048, charset: 'gb18030', sourceType: 'mhtml' }}
          onSubmitFile={onSubmitFile}
        />,
      );
    });
    const card = container.querySelector('[data-testid="file-card"]') as HTMLElement;
    expect(card).not.toBeNull();
    expect(card.textContent).toContain('saved-page.mhtml');
    expect(card.textContent).toContain('MHTML');
    expect(card.textContent).toContain('gb18030');
    expect(card.textContent).toContain('2.0 KB');

    // 编码下拉含 gb2312 标签映射
    const csSelect = container.querySelector('#file-charset-select') as HTMLSelectElement;
    expect(Array.from(csSelect.options).some((o) => o.value === 'gb2312' && o.textContent.includes('GB18030'))).toBe(true);

    // 后端离线：URL/文件提交禁用，粘贴可用
    const onSubmitUrl = vi.fn();
    const onSubmitPaste = vi.fn();
    act(() => {
      root.render(
        <InputSection
          activeTab="url"
          onTabChange={() => undefined}
          backendOnline={false}
          isLoading={false}
          onSubmitUrl={onSubmitUrl}
          onSubmitFile={onSubmitFile}
          onSubmitPaste={onSubmitPaste}
        />,
      );
    });
    expect((container.querySelector('#url-submit-btn') as HTMLButtonElement).disabled).toBe(true);
    setInputValue(container.querySelector('#url-input') as HTMLInputElement, 'https://example.com');
    act(() => {
      (container.querySelector('#url-input') as HTMLInputElement).dispatchEvent(
        new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true }),
      );
    });
    expect(onSubmitUrl).not.toHaveBeenCalled();

    act(() => {
      root.render(
        <InputSection
          activeTab="paste"
          onTabChange={() => undefined}
          backendOnline={false}
          isLoading={false}
          onSubmitUrl={onSubmitUrl}
          onSubmitFile={onSubmitFile}
          onSubmitPaste={onSubmitPaste}
        />,
      );
    });
    const pasteBtn = container.querySelector('#paste-submit-btn') as HTMLButtonElement;
    expect(pasteBtn.disabled).toBe(false);
    setInputValue(container.querySelector('#paste-html-input') as HTMLTextAreaElement, '<p>离线粘贴正文</p>');
    act(() => pasteBtn.click());
    expect(onSubmitPaste).toHaveBeenCalledTimes(1);
    expect(onSubmitPaste.mock.calls[0][0]).toBe('<p>离线粘贴正文</p>');

    // 离线文件面板暂存但不触发提交
    const fileSubmitSpy = vi.fn();
    act(() => {
      root.render(
        <InputSection
          activeTab="file"
          onTabChange={() => undefined}
          backendOnline={false}
          isLoading={false}
          onSubmitUrl={onSubmitUrl}
          onSubmitFile={fileSubmitSpy}
          onSubmitPaste={onSubmitPaste}
        />,
      );
    });
    const hiddenFileInput = container.querySelector('#file-input') as HTMLInputElement;
    Object.defineProperty(hiddenFileInput, 'files', { value: [f1], configurable: true });
    act(() => {
      hiddenFileInput.dispatchEvent(new Event('change', { bubbles: true }));
    });
    expect(fileSubmitSpy).not.toHaveBeenCalled();
    expect((container.querySelector('[data-role="submit-file"]') as HTMLButtonElement).disabled).toBe(true);
    expect(container.querySelector('[data-testid="file-offline-note"]')?.textContent).toContain('暂不可用');
  });

  it('无障碍与 radiogroup 键盘可切、图标按钮可访问名完整、生产组件源码零禁用属性字符串', () => {
    const onTabChange = vi.fn();
    const { container } = mount(
      <InputSection
        activeTab="url"
        onTabChange={onTabChange}
        backendOnline={true}
        isLoading={false}
        onSubmitUrl={() => undefined}
        onSubmitFile={() => undefined}
        onSubmitPaste={() => undefined}
      />,
    );

    expect(container.querySelector('button[data-input-tab="url"]')?.getAttribute('aria-selected')).toBe('true');
    const radioGroup = container.querySelector('[role="radiogroup"][aria-label="输入方式"]') as HTMLElement;
    expect(radioGroup).not.toBeNull();
    const radios = Array.from(radioGroup.querySelectorAll<HTMLButtonElement>('button[role="radio"]'));
    expect(radios.length).toBe(3);
    expect(radios[0].getAttribute('aria-checked')).toBe('true');
    expect(radios[1].getAttribute('aria-checked')).toBe('false');

    act(() => {
      radios[0].focus();
      radios[0].dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true, cancelable: true }));
    });
    expect(onTabChange).toHaveBeenCalledWith('file');

    // 检查所有按钮具备非空可访问名称（文本或 aria-label 或 title）
    const buttons = Array.from(container.querySelectorAll('button'));
    expect(buttons.length).toBeGreaterThan(0);
    for (const btn of buttons) {
      const name = (btn.textContent || '').trim() || btn.getAttribute('aria-label') || btn.getAttribute('title') || '';
      expect(name.trim().length, `unnamed button: ${btn.outerHTML}`).toBeGreaterThan(0);
    }

    const files = [
      'src/components/input/InputSection.tsx',
      'src/components/input/FileInputPanel.tsx',
      'src/components/input/PasteInputPanel.tsx',
      'src/components/toolbar/ConfigToolbar.tsx',
      'src/components/toolbar/AdvancedDrawer.tsx',
    ];
    const forbidden = 'dangerously' + 'SetInnerHTML';
    for (const rel of files) {
      const text = readFileSync(join(process.cwd(), rel), 'utf8');
      expect(text.includes(forbidden)).toBe(false);
    }
  });
});
