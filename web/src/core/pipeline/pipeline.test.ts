// @vitest-environment jsdom
import { describe, expect, it, vi } from 'vitest';
import { createMemoryDomHost, type OffscreenDocHandle, type PipelineDomHost } from '../domHost';
import { createFallbackStyleProbe, type StyleProbe } from '../styleProbe';
import { createDefaultSettings } from '../constants';
import {
  ConversionResultSchema,
  QualityWarningSchema,
  RemovedRegionSchema,
  StructureCountsSchema,
} from '../../types/models';
import { QUALITY_WARNING_CODES, REMOVED_REGION_CATEGORIES } from '../../types/models';
import { runPipeline } from './index';
import type { PipelineInput } from './types';

function makeDeps(overrides: Partial<Parameters<typeof runPipeline>[1]> = {}) {
  const doc = document.implementation.createHTMLDocument('host');
  const disposeSpy = vi.fn();
  const baseHost = createMemoryDomHost(doc);
  const domHost: PipelineDomHost = {
    mount: (srcdoc, signal) => baseHost.mount(srcdoc, signal),
    dispose: (handle) => {
      disposeSpy(handle);
      baseHost.dispose(handle);
    },
  };
  const styleProbe: StyleProbe = createFallbackStyleProbe(new Map(), (el) =>
    el.tagName === 'IFRAME' ? { width: 640, height: 360 } : {},
  );
  return {
    deps: { domHost, styleProbe, ...overrides },
    disposeSpy,
  };
}

function makeInput(html: string, settingsPartial: Record<string, unknown> = {}, extra: Partial<PipelineInput> = {}): PipelineInput {
  return {
    html,
    baseUrl: 'https://example.com/a/',
    settings: { ...createDefaultSettings(), ...settingsPartial },
    ...extra,
  };
}

describe('T-012 流水线 Step 7–8 与 runPipeline 串联', () => {
  it('Step 7 懒加载回填、URL 绝对化、零宽清理与临时标记清理，保留 data-tex 与 data-code-lang', async () => {
    const html = `<!DOCTYPE html><html><head>
      <base href="https://wrong.example/">
      <style>.x{color:red}</style>
      <link rel="stylesheet" href="https://example.com/a.css">
      <meta name="author" content="张三">
    </head><body><article>
      <h1>完整标题</h1>
      <p>首段正文足够长用来确保 Readability 正文提取可以稳定命中这篇文章内容，验证懒加载图片、零宽字符和样式清理行为，继续补充文字使正文更加充实完整。</p>
      <p>正\u200B文\u200C零\u200D宽\uFEFF与\u00A0空格</p>
      <p><code>const inlineZero = "a\u200Bb";</code></p>
      <p>公式 <span class="katex"><span class="katex-mathml"><math><semantics><annotation encoding="application/x-tex">a^2+b^2=c^2</annotation></semantics></math></span><span class="katex-html">a2+b2=c2_visual</span></span></p>
      <pre class="language-python"><code>print("a | b")</code></pre>
      <img src="data:image/gif;base64,R0lGODlhAQABAAAAACw=" data-src="/img/real.png" alt="懒加载图">
      <img srcset="small.png 400w, large.png 1200w, mid.png 800w" alt="srcset图">
      <a href="./doc">相对文档</a>
      <a href="javascript:alert(1)">危险链接文字</a>
    </article></body></html>`;

    const { deps, disposeSpy } = makeDeps();
    const out = await runPipeline(makeInput(html), deps);
    const parsed = new DOMParser().parseFromString(out.convertedSourceHtml, 'text/html');

    expect(parsed.querySelector('img[alt="懒加载图"]')?.getAttribute('src')).toBe('https://example.com/img/real.png');
    expect(parsed.querySelector('img[alt="srcset图"]')?.getAttribute('src')).toBe('https://example.com/a/large.png');
    expect(parsed.querySelector('a[href="https://example.com/a/doc"]')?.textContent).toContain('相对文档');
    expect(out.convertedSourceHtml).not.toContain('javascript:');
    expect(out.convertedSourceHtml).toContain('危险链接文字');

    const pTexts = Array.from(parsed.querySelectorAll('p'))
      .filter((p) => !p.querySelector('code'))
      .map((p) => p.textContent || '');
    expect(pTexts.some((t) => t.includes('正文零宽与 空格'))).toBe(true);
    for (const t of pTexts) {
      expect(t.includes('\u200B')).toBe(false);
      expect(t.includes('\u200C')).toBe(false);
      expect(t.includes('\u200D')).toBe(false);
      expect(t.includes('\uFEFF')).toBe(false);
      expect(t).not.toContain('\u00A0');
    }
    const codeEl = parsed.querySelector('p code');
    expect(codeEl?.textContent).toContain('\u200B');

    expect(parsed.querySelector('style, link, base, meta')).toBeNull();
    expect(out.convertedSourceHtml).not.toContain('data-w2m-uid');
    expect(out.convertedSourceHtml).not.toContain('data-w2m-restored');
    expect(out.convertedSourceHtml).not.toContain('data-w2m-keep-panel');
    expect(parsed.querySelector('[data-tex]')?.getAttribute('data-tex')).toBe('a^2+b^2=c^2');
    expect(parsed.querySelector('code[data-code-lang]')?.getAttribute('data-code-lang')).toBe('python');

    expect(StructureCountsSchema.parse(out.originalCounts)).toEqual(out.originalCounts);
    expect(StructureCountsSchema.parse(out.sourceCounts)).toEqual(out.sourceCounts);
    expect(Object.keys(out.originalCounts).sort()).toEqual(['codeBlocks', 'headings', 'images', 'tables', 'textChars']);
    expect(out.originalCounts.images).toBe(2);
    expect(out.sourceCounts.images).toBe(2);
    expect(out.sourceCounts.codeBlocks).toBe(1);
    expect(disposeSpy).toHaveBeenCalledTimes(1);

    // sourceHtmlWithUids 保留与 removedRegions.uid 对齐的 data-w2m-uid（供左栏原网页预览使用）
    const srcWithUidDoc = new DOMParser().parseFromString(out.sourceHtmlWithUids, 'text/html');
    expect(srcWithUidDoc.querySelectorAll('[data-w2m-uid]').length).toBeGreaterThan(0);
  });

  it('P0-5 用例 15：锁定 #custom 在 workDoc 同 uid 取节点，公式与代码去行号成果保留且无 uid 残留', async () => {
    const html = `<html><body>
      <nav>外部导航文字绝不可混入外部导航文字绝不可混入</nav>
      <section id="custom">
        <h2>专属小节标题</h2>
        <p>专属容器正文段落，包含足够文字内容用于验证锁定模式下的正文完整保留与清洗成果继承。</p>
        <div class="math"><span class="katex"><span class="katex-mathml"><math><semantics><annotation encoding="application/x-tex">E=mc^2</annotation></semantics></math></span><span class="katex-html">E=mc2_dup</span></span></div>
        <div class="highlight" data-lang="python"><table><tr><td class="gutter">1<br>2</td><td><div class="line">def f():</div><div class="line">    return 1</div></td></tr></table></div>
      </section>
    </body></html>`;
    const { deps, disposeSpy } = makeDeps();
    const out = await runPipeline(makeInput(html, { includeSelector: '#custom' }), deps);
    expect(out.convertedSourceHtml).toContain('data-tex="E=mc^2"');
    expect(out.convertedSourceHtml).toContain('data-code-lang="python"');
    expect(out.convertedSourceHtml).not.toContain('E=mc2_dup');
    expect(out.convertedSourceHtml).not.toContain('gutter');
    expect(out.convertedSourceHtml).toContain('return 1');
    expect(out.convertedSourceHtml).not.toContain('外部导航文字绝不可混入');
    expect(out.convertedSourceHtml).not.toContain('data-w2m-uid');
    expect(out.effectiveContentMode).toBe('smart');
    expect(out.removedRegions.some((r) => r.category === 'outside-lock')).toBe(true);
    expect(disposeSpy).toHaveBeenCalledTimes(1);
  });

  it('P0-5 用例 12：非法排除选择器与误指向锁定根容器的选择器不报错不删空锁定根', async () => {
    const html = `<html><body>
      <section id="lock-root"><h2>锁定标题</h2><p>${'锁定范围内的有效正文内容需要完整保留下来用于测试非法和自指排除规则的安全性。'.repeat(3)}</p></section>
      <div>其他内容</div>
    </body></html>`;
    const { deps, disposeSpy } = makeDeps();
    const out = await runPipeline(
      makeInput(html, {
        includeSelector: '#lock-root',
        customCssSelectors: ['[[[', '#lock-root'],
      }),
      deps,
    );
    expect(out.convertedSourceHtml).toContain('锁定范围内的有效正文内容');
    expect(disposeSpy).toHaveBeenCalledTimes(1);
  });

  it('P0-5 用例 13 与 iframe/meta：登录墙、分页、正常短文、截断与外部 iframe 警告准确', async () => {
    const loginHtml = `<html><head><meta name="author" content="李四"><meta property="article:published_time" content="2026-12-01T08:00:00Z"></head><body>
      <form><input type="password" name="pwd"></form>
      <article><p>${'请登录后查看完整内容这是八十个字的登录墙正文测试文本内容用于精确凑够八十个汉字左右的长度。'.slice(0, 80)}</p></article>
    </body></html>`;
    const r1 = await runPipeline(makeInput(loginHtml), makeDeps().deps);
    const loginW = r1.warnings.find((w) => w.code === 'LOGIN_WALL_SUSPECTED');
    expect(loginW).toBeDefined();
    expect(loginW?.action).toBe('switch-to-file');
    expect(r1.warnings.some((w) => w.code === 'PAGINATION_PARTIAL')).toBe(false);
    expect(r1.sourceMeta.author).toBe('李四');
    expect(r1.sourceMeta.published).toBe('2026-12-01T08:00:00Z');

    const manyParas = Array.from(
      { length: 10 },
      (_, i) => `<p>第${i + 1}段正文内容：${'这是一段互不相同的分页测试正文段落文字，确保不被相邻去重合并且总字数超过八百字。'.repeat(2)}${i * 37}</p>`,
    ).join('');
    const pagHtml = `<html><body><article>${manyParas}<p>第 1 / 共 5 页</p><a href="?page=2">下一页</a></article></body></html>`;
    const r2 = await runPipeline(makeInput(pagHtml, { contentMode: 'denoised-full' }), makeDeps().deps);
    expect(r2.sourceCounts.textChars).toBeGreaterThanOrEqual(500);
    const pgW = r2.warnings.find((w) => w.code === 'PAGINATION_PARTIAL');
    expect(pgW).toBeDefined();
    expect(pgW?.action).toBe('switch-to-file');
    expect(r2.warnings.some((w) => w.code === 'LOGIN_WALL_SUSPECTED')).toBe(false);
    expect(r2.warnings.some((w) => w.code === 'TRUNCATED_SUSPECTED')).toBe(false);

    const shortHtml = `<html><body><article><h1>短博文</h1><p>${'今天天气晴朗适合外出散步和阅读技术书籍这是一篇正常短博文不包含任何需要登录或分页的提示信息字数大约一百八十个字左右刚刚好满足短文长度要求。'.repeat(2).slice(0, 180)}</p></article></body></html>`;
    const r3 = await runPipeline(makeInput(shortHtml, { contentMode: 'denoised-full' }), makeDeps().deps);
    expect(r3.warnings.filter((w) => w.code === 'LOGIN_WALL_SUSPECTED' || w.code === 'PAGINATION_PARTIAL' || w.code === 'TRUNCATED_SUSPECTED')).toHaveLength(0);

    const iframeHtml = `<html><body><article><p>${'正文内容用于配合两个外部广告框架测试非白名单iframe数量提示是否包含具体移除数量二。'.repeat(4)}</p>
      <iframe src="https://ads.example.com/1"></iframe><iframe src="https://ads.example.com/2"></iframe></article></body></html>`;
    const r4 = await runPipeline(makeInput(iframeHtml, { contentMode: 'denoised-full' }), makeDeps().deps);
    const iframeW = r4.warnings.find((w) => w.code === 'NON_WHITELIST_IFRAMES_REMOVED');
    expect(iframeW).toBeDefined();
    expect(iframeW?.message).toContain('2');

    // 截断提示 + 隐藏块
    const truncHtml = `<html><body><article><p>${'前面可见的一小段预览文字内容。'.repeat(5)}</p><p>登录后查看全文</p></article><div style="display:none">${'隐藏起来的后续正文段落内容需要足够长。'.repeat(10)}</div></body></html>`;
    const r5 = await runPipeline(makeInput(truncHtml, { contentMode: 'raw-full' }), makeDeps().deps);
    expect(r5.warnings.some((w) => w.code === 'TRUNCATED_SUSPECTED' && w.action === 'switch-to-file')).toBe(true);

    // 全部被排除时产生 SELECTION_EMPTY
    const emptyOut = await runPipeline(
      makeInput('<html><body><div id="only">全部正文</div></body></html>', {
        contentMode: 'raw-full',
        customCssSelectors: ['#only'],
      }),
      makeDeps().deps,
    );
    expect(emptyOut.warnings.some((w) => w.code === 'SELECTION_EMPTY')).toBe(true);
  });

  it('removedRegions 严格符合契约 4 字段、9 枚举与数字 uid 且无祖先嵌套重复，warnings 去重合法', async () => {
    const longP = `<p>${'这是一段足够长的正文段落用来确保智能正文与全文去噪模式都能保留主体内容不被误判。'.repeat(4)}</p>`;
    const html = `<html><body>
      <nav><ul><li><a href="/a">导航一</a></li><li><a href="/b">导航二</a></li></ul></nav>
      <aside class="sidebar"><div class="ad-slot">广告位招租</div><div style="display:none">隐藏推广</div></aside>
      <main><article><h1>主标题</h1>${longP}${longP}<div class="recommend">相关推荐链接列表</div></article></main>
      <footer>页脚版权信息</footer>
    </body></html>`;
    const { deps } = makeDeps();
    const out = await runPipeline(makeInput(html, { contentMode: 'denoised-full' }), deps);

    expect(out.removedRegions.length).toBeGreaterThan(0);
    for (const r of out.removedRegions) {
      const parsed = RemovedRegionSchema.parse(r);
      expect(Object.keys(parsed).sort()).toEqual(['category', 'excludeSelector', 'reasonLabel', 'uid']);
      expect(REMOVED_REGION_CATEGORIES).toContain(parsed.category);
      expect(parsed.uid).toMatch(/^\d+$/);
    }
    const uids = out.removedRegions.map((r) => r.uid);
    expect(new Set(uids).size).toBe(uids.length);

    // 祖先去重校验：任一保留 uid 的祖先 uid 不得也在列表里（uid 按文档序递增分配，祖先 uid < 子孙 uid 且祖先包含关系通过 sourceHtmlWithUids 验证）
    const srcDoc = new DOMParser().parseFromString(out.sourceHtmlWithUids, 'text/html');
    const keptUids = new Set(uids);
    for (const uid of uids) {
      const el = srcDoc.querySelector(`[data-w2m-uid="${uid}"]`);
      expect(el).not.toBeNull();
      for (let p = el?.parentElement; p; p = p.parentElement) {
        const pu = p.getAttribute('data-w2m-uid');
        if (pu) expect(keptUids.has(pu)).toBe(false);
      }
    }

    const codes = out.warnings.map((w) => w.code);
    expect(new Set(codes).size).toBe(codes.length);
    for (const w of out.warnings) {
      const pw = QualityWarningSchema.parse(w);
      expect(QUALITY_WARNING_CODES).toContain(pw.code);
    }
    expect(out.pipelineMs).toBeGreaterThanOrEqual(0);
  });

  it('正常与异常路径均通过 try/finally 调用 domHost.dispose 销毁离屏句柄，onProgress 按序触发', async () => {
    const html = `<html><body><article><h1>测试标题</h1><p>${'正常流程正文内容长度需要超过八十个字符才能被 Readability 视为有效正文并保留下来输出。'.repeat(2)}</p></article></body></html>`;

    // 1. 正常路径
    const stages: string[] = [];
    const okSpy = vi.fn();
    const okHost: PipelineDomHost = {
      ...createMemoryDomHost(document),
      dispose: (h) => okSpy(h),
    };
    await runPipeline(makeInput(html), {
      domHost: okHost,
      styleProbe: createFallbackStyleProbe(new Map(), {}),
      onProgress: (s) => stages.push(s),
    });
    expect(stages).toEqual(['step0', 'step1', 'step2', 'step3', 'step4', 'step5', 'step6', 'step7', 'step8']);
    expect(okSpy).toHaveBeenCalledTimes(1);

    // 2. Step 5 阶段 styleProbe 抛错 → finally 仍 dispose
    const errSpy = vi.fn();
    let callCount = 0;
    const flakyProbe: StyleProbe = {
      captureBatch(els, doc) {
        callCount++;
        if (callCount >= 2) throw new Error('模拟 styleProbe 计算样式异常');
        return createFallbackStyleProbe(new Map(), {}).captureBatch(els, doc);
      },
    };
    const baseHost = createMemoryDomHost(document);
    const errHost: PipelineDomHost = {
      mount: (s, sig) => baseHost.mount(s, sig),
      dispose: (h: OffscreenDocHandle) => {
        errSpy(h);
        baseHost.dispose(h);
      },
    };
    await expect(
      runPipeline(makeInput(html), { domHost: errHost, styleProbe: flakyProbe }),
    ).rejects.toThrow('模拟 styleProbe 计算样式异常');
    expect(errSpy).toHaveBeenCalledTimes(1);

    // 3. mount 失败时不抛未处理异常给 dispose(undefined)
    const failMountSpy = vi.fn();
    const failHost: PipelineDomHost = {
      mount: async () => {
        throw new Error('模拟挂载失败');
      },
      dispose: failMountSpy,
    };
    await expect(
      runPipeline(makeInput(html), { domHost: failHost, styleProbe: createFallbackStyleProbe(new Map(), {}) }),
    ).rejects.toThrow('模拟挂载失败');
    expect(failMountSpy).not.toHaveBeenCalled();
  });

  it('挂载文档带唯一 http(s) base 时 sourceDoc.baseURI 正确，转换源链接绝不指向 localhost', async () => {
    const html = `<html><body><article><h1>防污染测试</h1><p>${'正文内容用于验证base前置注入后相对链接不会被解析到前端开发服务器地址去。'.repeat(4)}</p><p><a href="./doc">文档链接</a>与<img src="/img/a.png" alt="配图"></p></article></body></html>`;
    const out = await runPipeline(
      makeInput(html, {}, { baseUrl: 'https://target-site.com/post/', fallbackBaseUrl: 'https://target-site.com/post/' }),
      makeDeps().deps,
    );
    expect(out.convertedSourceHtml).toContain('href="https://target-site.com/post/doc"');
    expect(out.convertedSourceHtml).toContain('src="https://target-site.com/img/a.png"');
    expect(out.convertedSourceHtml).not.toContain('localhost');
    expect(out.convertedSourceHtml).not.toContain('127.0.0.1');
  });

  it('防误删回归（北极星）：0×0 未加载正文图及其 0×0 包裹容器保留，显式 1×1 追踪像素仍移除', async () => {
    const html = `<html><body><article>
      <h1>图片教程标题</h1>
      <div class="unloaded-wrap"><img src="/img/unloaded.png" alt="尚未加载的正文配图"></div>
      <p>图注文字说明这张截图展示了关键配置步骤的具体界面与参数含义。</p>
      <img src="https://cdn.example.com/pixel.gif" width="1" height="1" alt="">
      <img src="data:image/gif;base64,R0lGODlhAQABAIAAAP///////ywAAAAAAQABAAACAkQBADs=" alt="无显式属性像素">
      <div id="css-bead" style="width:1px;height:1px"></div>
    </article></body></html>`;
    // 模拟离屏 iframe 内图片尚未完成网络加载：IMG 与纯图片容器 DIV 矩形均为 0×0
    const probe = createFallbackStyleProbe(new Map(), (el) => {
      const cls = el.getAttribute('class') || '';
      if (el.tagName === 'IMG' && el.getAttribute('id') !== 'never') {
        if (el.hasAttribute('width')) return { width: 1, height: 1 };
        if (el.getAttribute('src')?.startsWith('data:image/')) return { width: 1, height: 1 };
        return { width: 0, height: 0 };
      }
      if (cls === 'unloaded-wrap') return { width: 0, height: 0 };
      return {};
    });
    const { deps } = makeDeps({ styleProbe: probe });
    const out = await runPipeline(makeInput(html, { contentMode: 'denoised-full' }), deps);

    expect(out.convertedSourceHtml).toContain('src="https://example.com/img/unloaded.png"');
    expect(out.convertedSourceHtml).toContain('unloaded-wrap');
    expect(out.convertedSourceHtml).not.toContain('cdn.example.com/pixel.gif');
    expect(out.convertedSourceHtml).not.toContain('css-bead');
    // 无显式属性但自然渲染尺寸确为 1×1 的像素仍视为追踪像素移除
    expect(out.convertedSourceHtml).not.toContain('R0lGODlhAQABAIAAAP');
  });

  it('契约边界自洽：originalCounts/sourceCounts 只属于 PipelineOutput 内部载体，不进入 ConversionResult 字段集', () => {
    const conversionKeys = Object.keys(ConversionResultSchema.shape);
    expect(conversionKeys).toHaveLength(9);
    expect(conversionKeys).not.toContain('originalCounts');
    expect(conversionKeys).not.toContain('sourceCounts');
    expect(conversionKeys).toContain('metrics');
  });
});
