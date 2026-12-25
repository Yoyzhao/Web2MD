// @vitest-environment jsdom
import { describe, expect, it } from 'vitest';
import { createMemoryDomHost } from '../domHost';
import {
  createFallbackStyleProbe,
  createSnapshotMapStyleProbe,
  makeStyleSnapshot,
} from '../styleProbe';
import { CSP_META_CONTENT, buildOffscreenMountDoc, isTexScript } from './securityHtml';
import { runStep0Base } from './step0Base';
import { isMediaHostAllowed, runStep1Extract } from './step1Extract';
import { runStep2Sanitize } from './step2Sanitize';
import { createDefaultSettings } from '../constants';
import type { ConversionSettings } from '../../types/models';
import type { PipelineContext, PipelineDeps } from './types';

function setupDeps(htmlForSnap?: (el: Element) => Partial<ReturnType<typeof makeStyleSnapshot>>): PipelineDeps {
  const hostDoc = document.implementation.createHTMLDocument('host');
  const probe = createFallbackStyleProbe(new Map(), (el) =>
    htmlForSnap ? makeStyleSnapshot(htmlForSnap(el)) : makeStyleSnapshot({ width: 400, height: 200 }),
  );
  return { domHost: createMemoryDomHost(hostDoc), styleProbe: probe };
}

async function run0(html: string, baseUrl = '', settings?: ConversionSettings, deps = setupDeps()): Promise<PipelineContext> {
  return runStep0Base({ html, baseUrl, settings: settings || createDefaultSettings() }, deps);
}

describe('T-009 StyleProbe 与 securityHtml', () => {
  it('快照 Map 探针与回退探针支持按元素注入快照', () => {
    const a = document.createElement('div');
    const b = document.createElement('div');
    const m = new Map([[a, makeStyleSnapshot({ display: 'none', width: 0, height: 0 })]]);
    const p1 = createSnapshotMapStyleProbe(m);
    const r1 = p1.captureBatch([a, b], document);
    expect(r1.get(a)?.display).toBe('none');
    expect(r1.has(b)).toBe(false);

    const p2 = createFallbackStyleProbe(m, { width: 10, height: 20 });
    const r2 = p2.captureBatch([a, b], document);
    expect(r2.get(b)).toMatchObject({ width: 10, height: 20 });
  });

  it('CSP meta 位于 head 首位、http-equiv 被中性化、on*/srcdoc 清除且 base/style 保留', () => {
    const parser = new DOMParser();
    const doc = parser.parseFromString(
      '<html><head><meta http-equiv="refresh" content="0;url=https://evil.com"><base href="https://ok.com/"><style>.a{color:red}</style></head><body onclick="x=1"><div srcdoc="<script>bad</script>">hi</div></body></html>',
      'text/html',
    );
    const mount = buildOffscreenMountDoc(doc);
    const headChildren = Array.from(mount.head.children);
    expect(headChildren[0].tagName).toBe('META');
    expect(headChildren[0].getAttribute('http-equiv')).toBe('Content-Security-Policy');
    expect(headChildren[0].getAttribute('content')).toBe(CSP_META_CONTENT);
    expect(CSP_META_CONTENT).toBe("script-src 'none'; object-src 'none'");
    expect(mount.querySelector('meta[http-equiv="refresh"]')).toBeNull();
    expect(mount.querySelector('meta[content]')?.getAttribute('http-equiv')).toBe('Content-Security-Policy');
    expect(mount.querySelector('body')?.hasAttribute('onclick')).toBe(false);
    expect(mount.querySelector('div')?.hasAttribute('srcdoc')).toBe(false);
    expect(mount.querySelector('style')?.textContent).toContain('.a');
    expect(mount.querySelector('base')?.getAttribute('href')).toBe('https://ok.com/');

    expect(isTexScript(mount.createElement('script'))).toBeNull();
    const s1 = mount.createElement('script');
    s1.setAttribute('type', ' Math/TeX ');
    expect(isTexScript(s1)).toBe('inline');
    const s2 = mount.createElement('script');
    s2.setAttribute('type', 'math/tex; mode=display');
    expect(isTexScript(s2)).toBe('block');
  });
});

describe('T-009 Step 0 baseUrl 优先级与纯数字字符串 uid', () => {
  it('显式 baseUrl 优先于 HTML <base>，<base> 居首且两树 uid 集合完全一致', async () => {
    const ctx = await run0(
      '<html><head><base href="https://html.example.com/other/"><title>t</title></head><body><p>hello</p></body></html>',
      'https://explicit.example.com/post/',
    );
    expect(ctx.resolvedBaseUrl).toBe('https://explicit.example.com/post/');
    expect(ctx.sourceDoc.querySelectorAll('base')).toHaveLength(1);
    expect(ctx.sourceDoc.head.firstElementChild?.tagName).toBe('BASE');
    expect(ctx.sourceDoc.head.firstElementChild?.getAttribute('href')).toBe('https://explicit.example.com/post/');
    expect(ctx.workDoc.querySelectorAll('base')).toHaveLength(1);
    const workHeadFirst = ctx.workDoc.head.firstElementChild;
    expect(workHeadFirst?.tagName).toBe('META');
    expect(workHeadFirst?.getAttribute('http-equiv')).toBe('Content-Security-Policy');
    expect(ctx.workDoc.head.children[1]?.tagName).toBe('BASE');

    const srcUids = Array.from(ctx.sourceDoc.querySelectorAll('[data-w2m-uid]')).map((e) => e.getAttribute('data-w2m-uid') || '');
    const workUids = Array.from(ctx.workDoc.querySelectorAll('[data-w2m-uid]')).map((e) => e.getAttribute('data-w2m-uid') || '');
    expect(srcUids.length).toBeGreaterThan(5);
    expect(new Set(srcUids).size).toBe(srcUids.length);
    for (const u of srcUids) expect(u).toMatch(/^\d+$/);
    expect(srcUids[0]).toBe('1');
    expect(new Set(workUids)).toEqual(new Set(srcUids));
  });

  it('HTML <base> 优先于来源 URL，javascript: base 被拒，全空不伪造 baseUrl', async () => {
    const c1 = await run0('<html><head><base href="https://html-base.com/dir/"></head><body>x</body></html>', '');
    expect(c1.resolvedBaseUrl).toBe('https://html-base.com/dir/');

    const c2 = await run0('<html><head><base href="javascript:alert(1)"></head><body>x</body></html>', 'javascript:alert(2)');
    expect(c2.resolvedBaseUrl).toBe('');

    const c3 = await runStep0Base(
      { html: '<html><head><base href="javascript:evil()"></head><body>x</body></html>', baseUrl: '', inputUrl: 'https://src.example.com/p', settings: createDefaultSettings() },
      setupDeps(),
    );
    expect(c3.resolvedBaseUrl).toBe('https://src.example.com/p');

    const c4 = await run0('<html><body><p>no base</p></body></html>', '');
    expect(c4.resolvedBaseUrl).toBe('');
    expect(c4.sourceDoc.querySelector('base')).toBeNull();
    expect(c4.workDoc.querySelector('base')).toBeNull();
  });

  it('signal 取消时 Step 0 不挂载或抛 AbortError', async () => {
    const ac = new AbortController();
    ac.abort();
    await expect(runStep0Base({ html: '<p>x</p>', settings: createDefaultSettings() }, { ...setupDeps(), signal: ac.signal })).rejects.toThrow();
  });
});

describe('T-009 Step 1 抢救与 Step 2 清洗（含 checkbox/样式豁免）', () => {
  it('公式/白名单媒体/tabMeta 抢救正确，Step 2 保留 checkbox 与 <style> 且不记 removedRegions', async () => {
    const html = `<!DOCTYPE html><html><head><meta charset="utf-8"><meta property="article:published_time" content="2026-12-01"><style>.hide-me{display:none}</style></head>
<body>
<p>前文</p>
<span class="katex"><span class="katex-mathml"><math><mtext>M</mtext></math><annotation encoding="application/x-tex">E=mc^2</annotation></span><span class="katex-html">E=mc2_visual_dup</span></span>
<script type="math/tex; mode=display">\\frac{a}{b}</script>
<script>window.__evil = 1;</script>
<iframe src="https://player.bilibili.com/player.html?aid=99" width="640" height="360"></iframe>
<iframe src="https://ads.example.com/ad1" width="400" height="300"></iframe>
<iframe src="https://ads.example.com/ad2" width="400" height="300"></iframe>
<iframe src="https://bilibili.com.evil.com/fake" width="100" height="100"></iframe>
<video src="/media/intro.mp4"></video>
<div role="tablist"><button role="tab" aria-controls="tp1" aria-selected="false">Tab甲</button><button role="tab" aria-controls="tp2" aria-selected="true">Tab乙</button></div>
<div id="tp1" role="tabpanel">面板一内容</div><div id="tp2" role="tabpanel">面板二内容</div>
<ul><li><input type="checkbox" checked disabled> 已完成</li><li><input type="checkbox"> 待完成</li></ul>
<input type="text" value="搜索"><input type="password"><button>普通按钮</button>
<svg width="16" height="16"><circle r="2"></circle></svg><!-- secret comment -->
<div onclick="alert(1)" srcdoc="<b>x</b>">正文保留</div>
</body></html>`;
    const settings = { ...createDefaultSettings(), baseUrl: undefined };
    const ctx = await runStep0Base({ html, baseUrl: 'https://example.com/a/', settings: createDefaultSettings() }, setupDeps());
    expect(settings.baseUrl).toBeUndefined();

    runStep1Extract(ctx);
    expect(ctx.workDoc.querySelectorAll('.katex-html')).toHaveLength(0);
    const inlineMath = ctx.workDoc.querySelector('span[data-w2m-math="inline"]');
    expect(inlineMath?.getAttribute('data-tex')).toBe('E=mc^2');
    expect(inlineMath?.textContent).not.toContain('_visual_dup');
    const blockMath = ctx.workDoc.querySelector('div[data-w2m-math="block"]');
    expect(blockMath?.getAttribute('data-tex')).toBe('\\frac{a}{b}');

    const bqLinks = Array.from(ctx.workDoc.querySelectorAll('blockquote a')).map((a) => a.getAttribute('href'));
    expect(bqLinks).toContain('https://player.bilibili.com/player.html?aid=99');
    expect(bqLinks.some((h) => h === 'https://example.com/media/intro.mp4')).toBe(true);

    const panels = Array.from(ctx.workDoc.querySelectorAll('[role="tabpanel"]'));
    expect(panels).toHaveLength(2);
    const p2uid = panels[1].getAttribute('data-w2m-uid') || '';
    expect(ctx.tabMeta.get(p2uid)).toMatchObject({ selected: true, label: 'Tab乙' });
    expect(ctx.workDoc.querySelectorAll('[role="tab"]').length).toBe(2);

    runStep2Sanitize(ctx, {
      ...setupDeps(),
      styleProbe: createFallbackStyleProbe(new Map(), (el) => {
        const tag = el.tagName.toUpperCase();
        if (tag === 'IFRAME') return makeStyleSnapshot({ width: 400, height: 300 });
        if (tag.toLowerCase() === 'svg') return makeStyleSnapshot({ width: 16, height: 16 });
        return makeStyleSnapshot({ width: 100, height: 40 });
      }),
    });

    expect(ctx.nonWhitelistIframeCount).toBe(3);
    expect(ctx.nonWhitelistIframeLarge).toBe(true);
    expect(ctx.workDoc.querySelectorAll('iframe').length).toBe(0);
    expect(ctx.workDoc.querySelectorAll('script').length).toBe(0);
    expect(ctx.workDoc.querySelectorAll('meta').length).toBe(0);
    expect(ctx.workDoc.querySelectorAll('button').length).toBe(0);
    expect(ctx.workDoc.querySelectorAll('[role="tablist"]').length).toBe(0);
    expect(ctx.workDoc.querySelectorAll('input').length).toBe(2);
    const cbs = ctx.workDoc.querySelectorAll('input[type="checkbox"]');
    expect(cbs).toHaveLength(2);
    expect(cbs[0].hasAttribute('checked')).toBe(true);
    expect(cbs[0].hasAttribute('disabled')).toBe(true);
    expect(cbs[1].hasAttribute('checked')).toBe(false);
    expect(ctx.workDoc.querySelector('style')?.textContent).toContain('.hide-me');
    expect(ctx.workDoc.querySelector('base')?.getAttribute('href')).toBe('https://example.com/a/');
    expect(ctx.workDoc.querySelector('svg')).toBeNull();
    expect(ctx.workDoc.documentElement.innerHTML).not.toContain('secret comment');
    expect(ctx.workDoc.querySelector('[onclick]')).toBeNull();
    expect(ctx.removedItems).toHaveLength(0);
    expect(isMediaHostAllowed('player.bilibili.com')).toBe(true);
    expect(isMediaHostAllowed('bilibili.com.')).toBe(true);
    expect(isMediaHostAllowed('bilibili.com.evil.com')).toBe(false);
    expect(isMediaHostAllowed('fake-bilibili.com')).toBe(false);
  });

  it('keepMathLatex=false 时仍删 .katex-html 防叠字且不产 data-tex；keepMediaPlaceholders=false 时媒体移除', async () => {
    const s = { ...createDefaultSettings(), keepMathLatex: false, keepMediaPlaceholders: false };
    const ctx = await run0(
      '<div><span class="katex"><span class="katex-html">DUP</span><span class="katex-mathml">M</span></span><video src="https://a.com/v.mp4"></video><iframe src="https://player.bilibili.com/x"></iframe></div>',
      '',
      s,
    );
    runStep1Extract(ctx);
    runStep2Sanitize(ctx, setupDeps());
    expect(ctx.workDoc.querySelectorAll('.katex-html')).toHaveLength(0);
    expect(ctx.workDoc.querySelectorAll('[data-tex]').length).toBe(0);
    expect(ctx.workDoc.querySelectorAll('blockquote').length).toBe(0);
    expect(ctx.workDoc.querySelectorAll('iframe,video').length).toBe(0);
    expect(ctx.nonWhitelistIframeCount).toBe(0);
  });
});
