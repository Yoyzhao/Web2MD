// @vitest-environment jsdom
import { describe, expect, it } from 'vitest';
import { createMemoryDomHost } from '../domHost';
import { createSnapshotMapStyleProbe, makeStyleSnapshot } from '../styleProbe';
import { createDefaultSettings } from '../constants';
import type { ConversionSettings, RemovedRegionCategory } from '../../types/models';
import { REMOVED_REGION_CATEGORIES } from '../../types/models';
import { runStep0Base } from './step0Base';
import { runStep1Extract } from './step1Extract';
import { runStep2Sanitize } from './step2Sanitize';
import { runStep3CodeFold } from './step3CodeFold';
import { runStep5Denoise } from './step5Denoise';
import { runStep6Exclude } from './step6Exclude';
import type { PipelineContext } from './types';

const p100 =
  '这一段落用于验证正文长文本保护机制在真实中文字符数统计下必须稳定工作且不被广告词根或链接密度规则误删。'.repeat(2);

interface BuildOpts {
  settings?: Partial<ConversionSettings>;
  scopeSelector?: string;
  locked?: boolean;
  mode?: 'smart' | 'denoised-full' | 'raw-full';
  snapshotFor?: (el: Element, ctx: PipelineContext) => Partial<ReturnType<typeof makeStyleSnapshot>> | null;
}

async function buildCtx(html: string, opts: BuildOpts = {}): Promise<{ ctx: PipelineContext; probe: ReturnType<typeof createSnapshotMapStyleProbe> }> {
  const settings = { ...createDefaultSettings(), ...(opts.settings || {}) };
  const hostDoc = document.implementation.createHTMLDocument('host');
  // 先用全量默认探针跑 Step 0–3，随后注入指定快照跑 Step 5–6。
  const defaultProbe = createSnapshotMapStyleProbe(new Map());
  const deps0 = { domHost: createMemoryDomHost(hostDoc), styleProbe: defaultProbe };
  const ctx = await runStep0Base({ html, baseUrl: 'https://example.com/post/', settings }, deps0);
  runStep1Extract(ctx);
  runStep2Sanitize(ctx, deps0);
  runStep3CodeFold(ctx, deps0);

  const map = new Map<Element, ReturnType<typeof makeStyleSnapshot>>();
  if (opts.snapshotFor) {
    for (const el of ctx.workDoc.querySelectorAll('*')) {
      const partial = opts.snapshotFor(el, ctx);
      if (partial) map.set(el, makeStyleSnapshot(partial));
    }
  }
  const probe = createSnapshotMapStyleProbe(map);

  if (opts.scopeSelector) {
    ctx.scopeRoot = ctx.workDoc.querySelector(opts.scopeSelector);
  } else {
    ctx.scopeRoot = ctx.workDoc.body;
  }
  expect(ctx.scopeRoot).not.toBeNull();
  ctx.lockedScopeActive = opts.locked ?? false;
  ctx.effectiveContentMode = opts.mode ?? settings.contentMode;
  return { ctx, probe };
}

function run5And6(ctx: PipelineContext, probe: ReturnType<typeof createSnapshotMapStyleProbe>): void {
  runStep5Denoise(ctx, { domHost: createMemoryDomHost(document), styleProbe: probe });
  runStep6Exclude(ctx);
}

describe('T-011 两个去噪开关分支与底线不丢', () => {
  const switchFixture = `
    <div>
      <p>正常正文段落内容保留在此处不会被误删，用来确认清理范围合理。</p>
      <div id="hid-dup" style="display:none">隐藏重复副本文字</div>
      <span id="sr-label" class="sr-only">屏幕阅读器短标签</span>
      <div id="fixed-kf">悬浮客服挂件说明文字部分使整体链接占比低于阈值用于隔离悬浮开关测试<a href="/kf">咨询</a></div>
      <div id="modal-box" role="dialog"><p>模态弹窗推广内容</p></div>
      <div id="ad-block" class="ad-slot-unit"><p>广告短文案</p></div>
      <div id="density-block" class="quick-links"><a href="/r1">推荐甲</a><a href="/r2">推荐乙</a><a href="/r3">推荐丙</a></div>
    </div>`;

  const fixedSnap = (el: Element) =>
    el.id === 'fixed-kf' ? { position: 'fixed', left: 0, bottom: 10, width: 100, height: 60, display: 'block' } : null;

  it('(true,true) 时悬浮/弹窗/.sr-only/词根块/密度块全部移除且类别归因准确', async () => {
    const { ctx, probe } = await buildCtx(switchFixture, {
      settings: { denoiseHiddenFloat: true, denoiseFeatureDensity: true },
      mode: 'smart',
      snapshotFor: fixedSnap,
    });
    run5And6(ctx, probe);

    expect(ctx.workDoc.querySelector('#fixed-kf')).toBeNull();
    expect(ctx.workDoc.querySelector('#modal-box')).toBeNull();
    expect(ctx.workDoc.querySelector('#sr-label')).toBeNull();
    expect(ctx.workDoc.querySelector('#ad-block')).toBeNull();
    expect(ctx.workDoc.querySelector('#density-block')).toBeNull();
    expect(ctx.workDoc.querySelector('#hid-dup')).toBeNull();
    expect(ctx.workDoc.body.textContent).toContain('正常正文段落内容保留在此处');

    const cats = ctx.removedItems.map((r) => r.record.category);
    expect(cats).toContain('float');
    expect(cats).toContain('hidden');
    expect(cats).toContain('feature');
    expect(cats).toContain('link-density');
  });

  it('(false,false) 时挂件/弹窗/.sr-only/词根/密度块保留，但 display:none 隐藏副本底线仍删', async () => {
    const { ctx, probe } = await buildCtx(switchFixture, {
      settings: { denoiseHiddenFloat: false, denoiseFeatureDensity: false },
      mode: 'smart',
      snapshotFor: fixedSnap,
    });
    run5And6(ctx, probe);

    expect(ctx.workDoc.querySelector('#fixed-kf')).not.toBeNull();
    expect(ctx.workDoc.querySelector('#modal-box')).not.toBeNull();
    expect(ctx.workDoc.querySelector('#sr-label')).not.toBeNull();
    expect(ctx.workDoc.querySelector('#ad-block')).not.toBeNull();
    expect(ctx.workDoc.querySelector('#density-block')).not.toBeNull();
    expect(ctx.workDoc.querySelector('#hid-dup')).toBeNull();
    expect(ctx.removedItems.some((r) => r.record.category === 'float' || r.record.category === 'feature' || r.record.category === 'link-density')).toBe(false);
  });

  it('T-026 链接密度去噪保护标题与段落内部行内节点（自锚点标题不被误删），真实链接堆仍清除', async () => {
    const html = `
      <article>
        <h1>主标题保持不变</h1>
        <p>${p100}</p>
        <h2 id="description" class="heading"><a class="heading-anchor" href="#description">Description</a></h2>
        <h3 id="sub"><span><a href="#sub">内层行内标签包裹的标题</a></span></h3>
        <p id="link-para"><span><a href="https://example.com/ref">段落内部单一引用链接文本也不被内层容器掏空</a></span></p>
        <div id="nav-stack" class="quick-links"><a href="/r1">推荐甲</a><a href="/r2">推荐乙</a><a href="/r3">推荐丙</a></div>
      </article>`;
    const { ctx, probe } = await buildCtx(html, {
      settings: { denoiseFeatureDensity: true },
      mode: 'smart',
    });
    run5And6(ctx, probe);

    expect(ctx.workDoc.querySelector('h2')?.textContent?.trim()).toBe('Description');
    expect(ctx.workDoc.querySelector('h3')?.textContent?.trim()).toBe('内层行内标签包裹的标题');
    expect(ctx.workDoc.querySelector('#link-para')?.textContent).toContain('段落内部单一引用链接文本');
    expect(ctx.workDoc.querySelector('#nav-stack')).toBeNull();
    expect(ctx.removedItems.some((r) => r.record.category === 'link-density')).toBe(true);
  });

  it('交叉组合 (true,false) 与 (false,true) 各自独立控制对应规则，raw-full 与锁定仍跳过 ④', async () => {
    const tf = await buildCtx(switchFixture, {
      settings: { denoiseHiddenFloat: true, denoiseFeatureDensity: false },
      mode: 'smart',
      snapshotFor: fixedSnap,
    });
    run5And6(tf.ctx, tf.probe);
    expect(tf.ctx.workDoc.querySelector('#fixed-kf')).toBeNull();
    expect(tf.ctx.workDoc.querySelector('#ad-block')).not.toBeNull();
    expect(tf.ctx.workDoc.querySelector('#density-block')).not.toBeNull();

    const ft = await buildCtx(switchFixture, {
      settings: { denoiseHiddenFloat: false, denoiseFeatureDensity: true },
      mode: 'smart',
      snapshotFor: fixedSnap,
    });
    run5And6(ft.ctx, ft.probe);
    expect(ft.ctx.workDoc.querySelector('#fixed-kf')).not.toBeNull();
    expect(ft.ctx.workDoc.querySelector('#sr-label')).not.toBeNull();
    expect(ft.ctx.workDoc.querySelector('#ad-block')).toBeNull();
    expect(ft.ctx.workDoc.querySelector('#density-block')).toBeNull();

    const raw = await buildCtx(switchFixture, {
      settings: { denoiseHiddenFloat: true, denoiseFeatureDensity: true, contentMode: 'raw-full' },
      mode: 'raw-full',
      snapshotFor: fixedSnap,
    });
    run5And6(raw.ctx, raw.probe);
    expect(raw.ctx.workDoc.querySelector('#ad-block')).not.toBeNull();
    expect(raw.ctx.workDoc.querySelector('#density-block')).not.toBeNull();
    expect(raw.ctx.workDoc.querySelector('#fixed-kf')).toBeNull();
    expect(raw.ctx.workDoc.querySelector('#hid-dup')).toBeNull();

    const locked = await buildCtx(switchFixture, {
      settings: { denoiseHiddenFloat: true, denoiseFeatureDensity: true },
      mode: 'smart',
      locked: true,
      snapshotFor: fixedSnap,
    });
    run5And6(locked.ctx, locked.probe);
    expect(locked.ctx.workDoc.querySelector('#ad-block')).not.toBeNull();
    expect(locked.ctx.workDoc.querySelector('#density-block')).not.toBeNull();
  });

  it('Step 6 排除不受两个去噪开关影响', async () => {
    const { ctx, probe } = await buildCtx('<div><p id="keep-p">保留</p><div class="excl">手输排除块</div></div>', {
      settings: { denoiseHiddenFloat: false, denoiseFeatureDensity: false, customCssSelectors: ['.excl'] },
    });
    run5And6(ctx, probe);
    expect(ctx.workDoc.querySelector('.excl')).toBeNull();
    expect(ctx.workDoc.querySelector('#keep-p')).not.toBeNull();
  });
});

describe('T-011 Tab 策略、9 枚举归因与 B4/I3 规则', () => {
  const tabHtml = `<div><div role="tablist">
    <button role="tab" aria-controls="p1" aria-selected="true">Windows</button>
    <button role="tab" aria-controls="p2" aria-selected="false">macOS</button>
    <button role="tab" aria-controls="p3" aria-selected="false">Linux</button>
  </div>
  <div id="p1" role="tabpanel"><p>npm i 安装命令说明</p></div>
  <div id="p2" role="tabpanel" style="display:none"><p>brew i 安装命令说明</p></div>
  <div id="p3" role="tabpanel" style="display:none"><p>apt i 安装命令说明</p></div></div>`;

  it('keepAllTabs=false 只留激活面板、提示精确文案且无无归属按钮文字行', async () => {
    const { ctx, probe } = await buildCtx(tabHtml, { settings: { keepAllTabs: false } });
    run5And6(ctx, probe);
    expect(ctx.workDoc.querySelector('#p1')).not.toBeNull();
    expect(ctx.workDoc.querySelector('#p1')?.getAttribute('data-w2m-keep-panel')).toBe('1');
    expect(ctx.workDoc.querySelector('#p2')).toBeNull();
    expect(ctx.workDoc.querySelector('#p3')).toBeNull();
    expect(ctx.tabNotice).toBe('检测到 3 个选项卡，已保留当前显示项');
    const text = ctx.workDoc.body.textContent || '';
    expect(text).not.toContain('macOS');
    expect(text).not.toContain('Linux');
    expect(text).toContain('npm i');
    const scopeCats = ctx.removedItems.filter((r) => r.record.category === 'scope').map((r) => r.record.uid);
    expect(scopeCats.length).toBe(2);
  });

  it('keepAllTabs=true 三个面板全保留且各带 <h3> 标签名不重复输出', async () => {
    const { ctx, probe } = await buildCtx(tabHtml, { settings: { keepAllTabs: true } });
    run5And6(ctx, probe);
    const panels = ['#p1', '#p2', '#p3'];
    for (const sel of panels) {
      const p = ctx.workDoc.querySelector(sel);
      expect(p).not.toBeNull();
      expect(p?.getAttribute('data-w2m-keep-panel')).toBe('1');
      expect(p?.firstElementChild?.tagName).toBe('H3');
    }
    expect(ctx.workDoc.querySelector('#p1 > h3')?.textContent).toBe('Windows');
    expect(ctx.workDoc.querySelector('#p2 > h3')?.textContent).toBe('macOS');
    expect(ctx.workDoc.querySelector('#p3 > h3')?.textContent).toBe('Linux');
    const text = ctx.workDoc.body.textContent || '';
    expect(text.split('npm i').length - 1).toBe(1);
    expect(text.split('brew i').length - 1).toBe(1);
    expect(text.split('apt i').length - 1).toBe(1);
  });

  it('B4 仅自身根豁免：恢复根与保留面板内部隐藏广告/辅助标签仍被删而正文保留', async () => {
    const html = `<div>
      <div id="restored-root" data-w2m-restored="1"><p>${p100}</p><div style="display:none">恢复块内隐藏广告</div><span class="sr-only">辅助短标签</span></div>
      <div id="keep-panel" data-w2m-keep-panel="1"><p>面板正文保留</p><div style="display:none">面板内隐藏副本</div></div>
    </div>`;
    const { ctx, probe } = await buildCtx(html, { settings: { denoiseHiddenFloat: true } });
    run5And6(ctx, probe);

    expect(ctx.workDoc.querySelector('#restored-root')).not.toBeNull();
    expect(ctx.workDoc.querySelector('#restored-root')?.textContent).toContain(p100.slice(0, 20));
    expect(ctx.workDoc.querySelector('#restored-root')?.textContent).not.toContain('恢复块内隐藏广告');
    expect(ctx.workDoc.querySelector('#restored-root .sr-only')).toBeNull();
    expect(ctx.workDoc.querySelector('#keep-panel')).not.toBeNull();
    expect(ctx.workDoc.querySelector('#keep-panel')?.textContent).not.toContain('面板内隐藏副本');
  });

  it('I3 几何：1400×300 大横幅保留而 100×60 客服挂件与 80×60 fixed 浮层删除', async () => {
    const html = `<div><div id="big-banner">品牌年度主题宣传横幅介绍文字内容说明部分占比超过四成用于测试大面积横幅保护效果<a href="/promo">活动</a></div><div id="side-widget"><a href="/kf">客服</a></div><div id="tiny-float"><a href="/ad">小浮窗</a></div></div>`;
    const { ctx, probe } = await buildCtx(html, {
      mode: 'smart',
      snapshotFor: (el) => {
        if (el.id === 'big-banner') return { position: 'fixed', top: 0, left: 0, width: 1400, height: 300 };
        if (el.id === 'side-widget') return { position: 'fixed', left: 0, bottom: 0, width: 100, height: 60 };
        if (el.id === 'tiny-float') return { position: 'fixed', right: 10, top: 200, width: 80, height: 60 };
        return null;
      },
    });
    run5And6(ctx, probe);
    expect(ctx.workDoc.querySelector('#big-banner')).not.toBeNull();
    expect(ctx.workDoc.querySelector('#side-widget')).toBeNull();
    expect(ctx.workDoc.querySelector('#tiny-float')).toBeNull();
    const removedIds = ctx.removedItems.map((r) => r.el.getAttribute('id'));
    expect(removedIds).not.toContain('big-banner');
  });

  it('归因 category 严格属于 9 枚举、manual/manual-css 与 excludeSelector 区分正确', async () => {
    const html = `<div>
      <div class="pick-me">点选排除内容</div>
      <div class="css-me">手输 CSS 内容</div>
      <div class="hidden-one" style="display:none">隐藏块</div>
      <div role="dialog">模态框</div>
      <div class="ad-box-x">广告词根短块</div>
      <div class="density-zone"><a href="/x1">甲链接</a><a href="/x2">乙链接</a></div>
      <nav><a href="/">导航</a></nav>
      <footer><p>页脚</p></footer>
      <p>保留正文段落文本用于确认非空。</p>
    </div>`;
    const { ctx, probe } = await buildCtx(html, {
      mode: 'denoised-full',
      settings: {
        pickedExcludeStack: ['.pick-me'],
        customCssSelectors: ['.css-me'],
        denoiseHiddenFloat: true,
        denoiseFeatureDensity: true,
      },
    });
    run5And6(ctx, probe);

    const legal = new Set<string>(REMOVED_REGION_CATEGORIES);
    expect(legal.size).toBe(9);
    const seenCats = new Set<RemovedRegionCategory>();
    for (const item of ctx.removedItems) {
      const r = item.record;
      expect(legal.has(r.category)).toBe(true);
      seenCats.add(r.category);
      expect(r.uid).toMatch(/^\d+$/);
      expect(r.reasonLabel.length).toBeGreaterThan(0);
      if (r.category === 'manual') expect(r.excludeSelector).toBe('.pick-me');
      else if (r.category === 'manual-css') expect(r.excludeSelector).toBe('.css-me');
      else expect(r.excludeSelector).toBeNull();
    }
    expect(seenCats.has('manual')).toBe(true);
    expect(seenCats.has('manual-css')).toBe(true);
    expect(seenCats.has('hidden')).toBe(true);
    expect(seenCats.has('float')).toBe(true);
    expect(seenCats.has('feature')).toBe(true);
    expect(seenCats.has('link-density')).toBe(true);
    expect(seenCats.has('structure')).toBe(true);
  });
});

describe('T-011 P0-5 用例 2/3/12 保护与边界', () => {
  it('用例 2：高密度推荐链接列表移除，正文 300 字含 2 链接 <p> 完整保留', async () => {
    const longP = '正文内容文字段落'.repeat(40); // >200 字（300+ 字）
    const html = `<main><div class="quick-links"><a href="/1">推荐链接一</a><a href="/2">推荐链接二</a></div><p id="body-p">${longP}<a href="https://example.com/a">内嵌链接甲</a>中间过渡文字内容继续补充完整语义表达以便阅读顺畅自然。<a href="https://example.com/b">内嵌链接乙</a></p></main>`;
    const { ctx, probe } = await buildCtx(html, { mode: 'denoised-full', scopeSelector: 'main' });
    run5And6(ctx, probe);
    expect(ctx.workDoc.querySelector('.quick-links')).toBeNull();
    const bp = ctx.workDoc.querySelector('#body-p');
    expect(bp).not.toBeNull();
    expect(bp?.querySelectorAll('a').length).toBe(2);
    expect((bp?.textContent || '').replace(/\s+/g, '').length).toBeGreaterThan(300);
  });

  it('用例 3：header-section 不误伤，长段落与 ≥3 图容器受保护，普通广告块被移除', async () => {
    const html = `<main>
      <div class="header-section"><p>头部说明段落文本内容保持完整，验证分词精确匹配不会把 header 误判为广告噪音。</p></div>
      <div class="sidebar" id="long-sidebar"><p>${p100}</p><p>${p100}附加补充语义使第二段与第一段不同避免触发相邻去重。</p></div>
      <div class="ad-gallery" id="gallery-protect"><img src="https://a.com/1.png"><img src="https://a.com/2.png"><img src="https://a.com/3.png"><img src="https://a.com/4.png"><p>图注说明</p></div>
      <div class="ad-banner-x" id="pure-ad"><span>促销</span></div>
    </main>`;
    const { ctx, probe } = await buildCtx(html, {
      mode: 'smart',
      scopeSelector: 'main',
      snapshotFor: (el) => (el.tagName === 'IMG' ? { width: 600, height: 400, display: 'inline' } : null),
    });
    run5And6(ctx, probe);
    expect(ctx.workDoc.querySelector('.header-section')).not.toBeNull();
    expect(ctx.workDoc.querySelector('#long-sidebar')).not.toBeNull();
    expect(ctx.workDoc.querySelector('#gallery-protect')?.querySelectorAll('img').length).toBe(4);
    expect(ctx.workDoc.querySelector('#pure-ad')).toBeNull();
  });

  it('用例 12：非法选择器 [[[ 告警不崩、锁定根不被排除规则删空（EXCLUDE_ROOT_SKIPPED）', async () => {
    const html = `<div><section id="lock-root"><p>${p100}</p><div class="inner-ad">锁定内广告</div><div class="pick-inner">点选内排除</div></section></div>`;
    const { ctx, probe } = await buildCtx(html, {
      scopeSelector: '#lock-root',
      locked: true,
      settings: {
        includeSelector: '#lock-root',
        customCssSelectors: ['[[[', '#lock-root', '.inner-ad'],
        pickedExcludeStack: ['#lock-root', '.pick-inner', '.pick-inner'],
      },
    });
    run5And6(ctx, probe);

    expect(ctx.workDoc.querySelector('#lock-root')).not.toBeNull();
    expect(ctx.workDoc.querySelector('#lock-root')?.textContent).toContain(p100.slice(0, 10));
    expect(ctx.workDoc.querySelector('.inner-ad')).toBeNull();
    expect(ctx.workDoc.querySelector('.pick-inner')).toBeNull();

    const codes = ctx.warnings.map((w) => w.code);
    expect(codes).toContain('INVALID_SELECTOR');
    expect(codes).toContain('EXCLUDE_ROOT_SKIPPED');
    expect(ctx.warnings.find((w) => w.code === 'INVALID_SELECTOR')?.action).toBe('clear-invalid-selectors');
    expect(ctx.warnings.find((w) => w.code === 'EXCLUDE_ROOT_SKIPPED')?.action).toBe('clear-invalid-selectors');

    const cssRecs = ctx.removedItems.filter((r) => r.record.category === 'manual-css');
    expect(cssRecs.length).toBe(1);
    expect(cssRecs[0].record.excludeSelector).toBe('.inner-ad');
    const manualRecs = ctx.removedItems.filter((r) => r.record.category === 'manual');
    expect(manualRecs.length).toBe(1);
    expect(manualRecs[0].record.excludeSelector).toBe('.pick-inner');
  });

  it('Step 5/6 源码零 closest 调用（静态防祖先子树豁免）', async () => {
    // 由 Shell rg 扫描交叉验证；此处验证运行时子节点不会依赖祖先标记存活
    const html = `<div id="restored-x" data-w2m-restored="1"><div id="inner-hidden" hidden>内部隐藏内容</div></div>`;
    const { ctx, probe } = await buildCtx(html, {});
    run5And6(ctx, probe);
    expect(ctx.workDoc.querySelector('#restored-x')).not.toBeNull();
    expect(ctx.workDoc.querySelector('#inner-hidden')).toBeNull();
  });
});
