// @vitest-environment jsdom
import { describe, expect, it } from 'vitest';
import { createMemoryDomHost } from '../domHost';
import { createFallbackStyleProbe } from '../styleProbe';
import { createDefaultSettings } from '../constants';
import { runPipeline } from './index';
import type { PipelineInput } from './types';

function runCase(html: string, settingsPartial: Record<string, unknown> = {}) {
  const hostDoc = document.implementation.createHTMLDocument('host');
  const domHost = createMemoryDomHost(hostDoc);
  const styleProbe = createFallbackStyleProbe(new Map(), (el) =>
    el.tagName === 'IFRAME' ? { width: 640, height: 360 } : { width: 120, height: 80 },
  );
  const input: PipelineInput = {
    html,
    baseUrl: 'https://example.com/post/',
    settings: { ...createDefaultSettings(), ...settingsPartial },
  };
  return runPipeline(input, { domHost, styleProbe });
}

const LONG_P1 =
  '第一段核心正文内容用于验证排除规则生效后其余主体段落完整保留不被连带误删，'.repeat(4);
const LONG_P2 =
  '第二段核心正文内容同样具备充足长度确保智能正文提取稳定命中文章主体容器范围，'.repeat(4);

const BASE_HTML = `<!DOCTYPE html><html><head><title>智能模式排除规则测试文章</title></head><body>
<article id="main-article">
  <h1>智能模式排除规则测试文章</h1>
  <p>${LONG_P1}</p>
  <section class="css-hide-block"><p>ManualCssSmartSentinel 手输类选择器忽略目标区块文字内容，需要被 customCssSelectors 精准剔除且不影响上下文段落。</p></section>
  <div class="promo-inner-box"><p>PickedSmartSentinel 点选排除无ID推广卡片正文内容，通过类名路径选择器在默认智能模式下点选排除。</p></div>
  <p>${LONG_P2}</p>
</article>
</body></html>`;

describe('Bug-005 smart 模式手输 CSS 与点选排除规则被 Readability 属性清洗屏蔽', () => {
  it('smart 非锁定模式 customCssSelectors 类选择器移除目标区块并记 manual-css（保留上下文）', async () => {
    const out = await runCase(BASE_HTML, { contentMode: 'smart', customCssSelectors: ['.css-hide-block'] });
    expect(out.warnings.some((w) => w.code === 'SMART_FALLBACK')).toBe(false);
    expect(out.convertedSourceHtml).not.toContain('ManualCssSmartSentinel');
    expect(out.sourceCounts.textChars).toBeGreaterThan(300);
    const manualCss = out.removedRegions.find((r) => r.category === 'manual-css' && r.excludeSelector === '.css-hide-block');
    expect(manualCss).toBeDefined();
  });

  it('smart 非锁定模式 pickedExcludeStack 非 id 类选择器移除目标并记 manual（剔除后正文不含被排除块）', async () => {
    const out = await runCase(BASE_HTML, { contentMode: 'smart', pickedExcludeStack: ['.promo-inner-box'] });
    expect(out.convertedSourceHtml).not.toContain('PickedSmartSentinel');
    expect(out.convertedSourceHtml).toContain('ManualCssSmartSentinel');
    const manual = out.removedRegions.find((r) => r.category === 'manual' && r.excludeSelector === '.promo-inner-box');
    expect(manual).toBeDefined();
  });

  it('smart 非锁定模式 body 根选择器受保护跳过（EXCLUDE_ROOT_SKIPPED）不清空整篇正文', async () => {
    const out = await runCase(BASE_HTML, { contentMode: 'smart', customCssSelectors: ['body'] });
    expect(out.warnings.some((w) => w.code === 'EXCLUDE_ROOT_SKIPPED')).toBe(true);
    expect(out.convertedSourceHtml).toContain('ManualCssSmartSentinel');
    expect(out.convertedSourceHtml).toContain('PickedSmartSentinel');
  });

  it('smart 非锁定模式非法选择器 [[[ 产 INVALID_SELECTOR 警告且不影响同批合法规则生效', async () => {
    const out = await runCase(BASE_HTML, {
      contentMode: 'smart',
      pickedExcludeStack: ['[[['],
      customCssSelectors: ['[[[', '.css-hide-block'],
    });
    expect(out.warnings.some((w) => w.code === 'INVALID_SELECTOR')).toBe(true);
    expect(out.convertedSourceHtml).not.toContain('ManualCssSmartSentinel');
    expect(out.convertedSourceHtml).toContain('PickedSmartSentinel');
  });

  it('锁定模式原有根保护不回归：排除锁定根本身被跳过，内部类选择器排除仍生效', async () => {
    const out = await runCase(BASE_HTML, {
      contentMode: 'smart',
      includeSelector: '#main-article',
      pickedExcludeStack: ['#main-article', '.promo-inner-box'],
    });
    expect(out.warnings.some((w) => w.code === 'EXCLUDE_ROOT_SKIPPED')).toBe(true);
    expect(out.convertedSourceHtml).toContain('ManualCssSmartSentinel');
    expect(out.convertedSourceHtml).not.toContain('PickedSmartSentinel');
    expect(out.removedRegions.some((r) => r.category === 'manual' && r.excludeSelector === '.promo-inner-box')).toBe(true);
  });
});
