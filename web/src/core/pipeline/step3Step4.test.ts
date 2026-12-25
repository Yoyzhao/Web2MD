// @vitest-environment jsdom
import { describe, expect, it } from 'vitest';
import { createMemoryDomHost } from '../domHost';
import { createFallbackStyleProbe, makeStyleSnapshot } from '../styleProbe';
import { createDefaultSettings } from '../constants';
import type { ConversionSettings } from '../../types/models';
import { runStep0Base } from './step0Base';
import { runStep1Extract } from './step1Extract';
import { runStep2Sanitize } from './step2Sanitize';
import { runStep3CodeFold } from './step3CodeFold';
import { restoreMainHeading, restoreRawImgSrc, runStep4Scope } from './step4Scope';
import type { PipelineContext, PipelineDeps } from './types';

const para120 =
  '智能制造系统的核心在于边缘计算节点与云端调度平台之间建立低延迟高可靠的通信链路，确保海量传感器数据能够被实时采集准确解析并持久化存储。'.repeat(2);
const para110 =
  '在异常断电或网络中断场景下，本地缓存队列必须按照先进先出原则保留未确认消息，并在连接恢复后依据幂等序列号完成断点续传与去重校验工作。'.repeat(2);

function makeDeps(snapFn?: (el: Element) => Partial<ReturnType<typeof makeStyleSnapshot>>): PipelineDeps {
  const hostDoc = document.implementation.createHTMLDocument('host');
  const styleProbe = createFallbackStyleProbe(new Map(), (el) =>
    makeStyleSnapshot({ width: 400, height: 200, display: 'block', ...(snapFn ? snapFn(el) : {}) }),
  );
  return { domHost: createMemoryDomHost(hostDoc), styleProbe };
}

async function runThroughStep4(
  html: string,
  baseUrl = 'https://target-site.com/post/',
  overrides: Partial<ConversionSettings> = {},
  deps = makeDeps(),
): Promise<PipelineContext> {
  const settings = { ...createDefaultSettings(), ...overrides };
  const ctx = await runStep0Base({ html, baseUrl, settings }, deps);
  runStep1Extract(ctx);
  runStep2Sanitize(ctx, deps);
  runStep3CodeFold(ctx, deps);
  runStep4Scope(ctx, deps);
  return ctx;
}

describe('T-010 锁定按 uid 取 workDoc 与失效回退（P0-5 用例 15）', () => {
  it('锁定根为已完成 Step 1～3 的 workDoc 同一 uid 节点，公式与代码成果保留且无外部导航', async () => {
    const html = `<!DOCTYPE html><html><body><nav>外部导航文字绝不可混入</nav>
      <section id="custom"><h2>自定义容器</h2>
      <span class="katex"><annotation encoding="application/x-tex">E=mc^2</annotation><span class="katex-html">DUP</span></span>
      <pre class="language-python"><span class="gutter">1 2</span><div class="line">def f():</div><div class="line">    return 1</div></pre>
      </section><p>${para120}</p></body></html>`;
    const deps = makeDeps();
    const ctx = await runStep0Base({ html, baseUrl: 'https://example.com/', settings: createDefaultSettings() }, deps);
    const targetUid = ctx.sourceDoc.querySelector('#custom')?.getAttribute('data-w2m-uid') || '';
    expect(targetUid).toMatch(/^\d+$/);
    ctx.settings.includeSelector = '#custom';
    ctx.settings.includeTargetUid = targetUid;

    runStep1Extract(ctx);
    runStep2Sanitize(ctx, deps);
    runStep3CodeFold(ctx, deps);
    runStep4Scope(ctx, deps);

    expect(ctx.lockedScopeActive).toBe(true);
    expect(ctx.scopeRoot?.id).toBe('custom');
    expect(ctx.scopeRoot?.getAttribute('data-w2m-uid')).toBe(targetUid);
    expect(ctx.scopeRoot).toBe(ctx.workDoc.querySelector(`[data-w2m-uid="${targetUid}"]`));
    expect(ctx.scopeRoot?.querySelector('[data-tex]')?.getAttribute('data-tex')).toBe('E=mc^2');
    expect(ctx.scopeRoot?.querySelector('.katex-html')).toBeNull();
    const code = ctx.scopeRoot?.querySelector('code');
    expect(code?.getAttribute('data-code-lang')).toBe('python');
    expect(code?.textContent).toBe('def f():\n    return 1');
    expect(ctx.scopeRoot?.textContent).not.toContain('外部导航文字绝不可混入');
  });

  it('失效 uid 与失效选择器触发 LOCK_TARGET_LOST(action=unlock) 并回退三档', async () => {
    const html = `<article><h1>标题</h1><p>${para120}${para110}</p></article>`;
    const ctx = await runThroughStep4(html, 'https://example.com/', {
      includeSelector: '#no-such-lock-id',
      includeTargetUid: '999999',
    });
    expect(ctx.lockedScopeActive).toBe(false);
    expect(ctx.scopeRoot).not.toBeNull();
    const w = ctx.warnings.find((x) => x.code === 'LOCK_TARGET_LOST');
    expect(w).toBeDefined();
    expect(w?.action).toBe('unlock');
  });

  it('非法锁定选择器不抛异常并回退', async () => {
    const ctx = await runThroughStep4(`<article><p>${para120}${para110}</p></article>`, 'https://example.com/', {
      includeSelector: '[[[',
      includeTargetUid: null,
    });
    expect(ctx.scopeRoot).not.toBeNull();
    expect(ctx.warnings.some((w) => w.code === 'LOCK_TARGET_LOST')).toBe(true);
  });
});

describe('T-010 B1 防 localhost 污染与 B2 主标题唯一（P0-5 用例 7/9）', () => {
  it('有 baseUrl 时链接与图片绝对化且不含 localhost，20 图 <80 字仍判 smart 有效', async () => {
    const imgs = Array.from({ length: 20 }, (_, i) => `<img src="/img/p${i}.png" alt="p${i}"><p>图${i}</p>`).join('');
    const html = `<html><head><title>图集标题 - 站点后缀</title></head><body><article><h1>图片型教程</h1>${imgs}<p><a href="./doc">查看文档</a></p></article></body></html>`;
    const ctx = await runThroughStep4(html, 'https://target-site.com/post/');
    expect(ctx.effectiveContentMode).toBe('smart');
    expect(ctx.warnings.some((w) => w.code === 'SMART_FALLBACK')).toBe(false);
    expect(ctx.scopeRoot?.querySelectorAll('img').length).toBe(20);
    const firstImg = ctx.scopeRoot?.querySelector('img');
    expect(firstImg?.getAttribute('src')).toBe('https://target-site.com/img/p0.png');
    const docLink = Array.from(ctx.scopeRoot?.querySelectorAll('a') || []).find((a) => (a.textContent || '').includes('查看文档'));
    expect(docLink?.getAttribute('href')).toBe('https://target-site.com/post/doc');
    expect(ctx.scopeRoot?.innerHTML || '').not.toContain('localhost');
    expect(ctx.scopeRoot?.innerHTML || '').not.toContain('127.0.0.1');
    expect(ctx.scopeRoot?.querySelectorAll('h1')).toHaveLength(1);
    expect(ctx.scopeRoot?.querySelector('h1')?.textContent).toBe('图片型教程');
  });

  it('空 baseUrl 时 B1 剥离相对 href 并暂存 img src，restoreRawImgSrc 恢复原 src 且无残留', async () => {
    const html = `<article><h1>本地相对资源</h1><p>${para120}${para110}</p><p><a href="./doc">相对链接</a> <a href="https://abs.example.com/ok">绝对链接</a> <a href="mailto:a@b.com">邮件</a></p><img src="./img/rel.png" alt="相对图"><img src="/img/root.png" alt="根图"></article>`;
    const ctx = await runThroughStep4(html, '');
    restoreRawImgSrc(ctx.scopeRoot!);
    expect(ctx.scopeRoot?.innerHTML || '').not.toContain('localhost');
    expect(ctx.scopeRoot?.innerHTML || '').not.toContain('127.0.0.1');
    expect(ctx.scopeRoot?.querySelectorAll('[data-w2m-raw-src]').length).toBe(0);
    const imgs = ctx.scopeRoot?.querySelectorAll('img') || [];
    expect(imgs.length).toBe(2);
    expect(imgs[0].getAttribute('src')).toBe('./img/rel.png');
    expect(imgs[1].getAttribute('src')).toBe('/img/root.png');

    const anchors = Array.from(ctx.scopeRoot?.querySelectorAll('a') || []);
    const relA = anchors.find((a) => a.textContent === '相对链接');
    if (relA) expect(relA.getAttribute('href') || '').not.toContain('./doc');
    const absA = anchors.find((a) => a.textContent === '绝对链接');
    expect(absA?.getAttribute('href')).toBe('https://abs.example.com/ok');
  });

  it('restoreMainHeading 原地改名已有标题且不重复插入 h1', () => {
    const d = document.createElement('div');
    d.innerHTML = '<h2>正文大标题</h2><h3>正文大标题</h3><p>正文</p>';
    restoreMainHeading(d, '正文大标题', '正文大标题 - 站点');
    expect(d.querySelectorAll('h1')).toHaveLength(1);
    expect(d.querySelectorAll('h3')).toHaveLength(1);

    const d2 = document.createElement('div');
    d2.innerHTML = '<p>正文段落</p>';
    restoreMainHeading(d2, '正文大标题', '后缀标题');
    expect(d2.querySelectorAll('h1')).toHaveLength(1);
    expect(d2.querySelector('h1')?.textContent).toBe('正文大标题');

    const d3 = document.createElement('div');
    d3.innerHTML = '<h1>原有标题</h1><p>x</p>';
    restoreMainHeading(d3, null, '别的新标题');
    expect(d3.querySelectorAll('h1')).toHaveLength(1);
  });

  it('smart 下带后缀 title 的页面恢复正文唯一 h1（P0-5 用例 9 B2）', async () => {
    const html = `<html><head><title>正文大标题 - 某技术社区</title></head><body><article><h1>正文大标题</h1><p>${para120}${para110}</p></article></body></html>`;
    const ctx = await runThroughStep4(html, 'https://blog.example.com/p/1');
    const h1s = ctx.scopeRoot?.querySelectorAll('h1') || [];
    expect(h1s).toHaveLength(1);
    expect(h1s[0].textContent?.trim()).toBe('正文大标题');
  });
});

describe('T-010 Step 3 代码/details 与折叠恢复防重（P0-5 用例 5/9）', () => {
  it('代码去行号保留缩进写 data-code-lang，普通两列数据表 td.gutter 绝不动，details 展开为加粗引导段', async () => {
    const html = `<div>
      <div class="highlight" data-lang="python"><table><tr><td class="gutter">1<br>2</td><td><div class="line">def f():</div><div class="line">    return a | b</div></td></tr></table><button class="copy-btn">复制</button></div>
      <table id="normal-t"><tr><td class="gutter">保留格</td><td>业务数据A</td></tr><tr><td>2</td><td>业务数据B</td></tr></table>
      <details open><summary>查看答案</summary><p>详细解答段落内容</p></details>
    </div>`;
    const deps = makeDeps();
    const ctx = await runStep0Base({ html, settings: createDefaultSettings() }, deps);
    runStep1Extract(ctx);
    runStep2Sanitize(ctx, deps);
    runStep3CodeFold(ctx, deps);

    const code = ctx.workDoc.querySelector('pre code');
    expect(code?.getAttribute('data-code-lang')).toBe('python');
    expect(code?.textContent).toBe('def f():\n    return a | b');
    expect(ctx.workDoc.querySelector('#normal-t .gutter')?.textContent).toBe('保留格');
    expect(ctx.workDoc.querySelector('#normal-t')?.textContent).toContain('业务数据A');
    expect(ctx.workDoc.querySelector('details')).toBeNull();
    expect(ctx.workDoc.querySelector('p > strong')?.textContent).toBe('查看答案');
    expect(ctx.workDoc.body.textContent).toContain('详细解答段落内容');
  });

  it('隐藏长文恢复（仅根打 data-w2m-restored），短隐藏广告/弹窗不恢复，响应式同签名副本不恢复', async () => {
    expect(para120.replace(/\s+/g, '').length).toBeGreaterThanOrEqual(100);
    expect(para110.replace(/\s+/g, '').length).toBeGreaterThanOrEqual(100);
    const html = `<main>
      <div class="desktop"><p>${para120}</p><p>${para110}</p></div>
      <div class="mobile-copy" style="display:none"><p>${para120}</p><p>${para110}</p></div>
      <div class="fold-content" style="display:none"><p>${para110}</p><p>${para120}</p>
        <div class="ad-slot-inner" style="display:none">内部隐藏广告</div>
      </div>
      <div class="ad-short" style="display:none">隐藏广告词</div>
      <div role="dialog" style="display:none"><p>${para120}</p><p>${para110}</p></div>
    </main>`;
    const deps = makeDeps();
    const ctx = await runStep0Base({ html, settings: createDefaultSettings() }, deps);
    runStep1Extract(ctx);
    runStep2Sanitize(ctx, deps);
    runStep3CodeFold(ctx, deps);

    const fold = ctx.workDoc.querySelector('.fold-content');
    expect(fold?.getAttribute('data-w2m-restored')).toBe('1');
    expect(fold?.hasAttribute('hidden')).toBe(false);
    expect(fold?.getAttribute('style')).toContain('display: block');
    expect(ctx.restoredRootUids.has(fold?.getAttribute('data-w2m-uid') || '')).toBe(true);
    // B4：内部隐藏广告未打恢复标记
    expect(fold?.querySelector('.ad-slot-inner')?.hasAttribute('data-w2m-restored')).toBe(false);

    expect(ctx.workDoc.querySelector('.ad-short')?.hasAttribute('data-w2m-restored')).toBe(false);
    expect(ctx.workDoc.querySelector('[role="dialog"]')?.hasAttribute('data-w2m-restored')).toBe(false);
    expect(ctx.workDoc.querySelector('.mobile-copy')?.hasAttribute('data-w2m-restored')).toBe(false);
    expect(ctx.workDoc.querySelector('.mobile-copy')?.getAttribute('style')).toContain('display:none');
  });

  it('含可见首段加新增后半篇的折叠候选签名不同则正常恢复（不漏后半篇）', async () => {
    const paraNew = '后半篇新增核心结论：经过多轮基准压测验证该流水线在十万级节点规模下依然能够在秒级时间内完成稳定转换且内存占用保持平稳。'.repeat(2);
    const html = `<main><div class="vis-part"><p>${para120}</p></div><div class="more-part" style="display:none"><p>${para120}</p><p>${paraNew}</p></div></main>`;
    const deps = makeDeps();
    const ctx = await runStep0Base({ html, settings: createDefaultSettings() }, deps);
    runStep1Extract(ctx);
    runStep2Sanitize(ctx, deps);
    runStep3CodeFold(ctx, deps);
    expect(ctx.workDoc.querySelector('.more-part')?.hasAttribute('data-w2m-restored')).toBe(true);
  });

  it('smart 识别失败回退 denoised-full 并产 SMART_FALLBACK(action=view-original)', async () => {
    const html = '<html><body><nav><a href="/">首页</a><a href="/a">链接甲</a></nav><div>极短</div></body></html>';
    const ctx = await runThroughStep4(html, 'https://example.com/', { contentMode: 'smart' });
    expect(ctx.effectiveContentMode).toBe('denoised-full');
    const w = ctx.warnings.find((x) => x.code === 'SMART_FALLBACK');
    expect(w?.action).toBe('view-original');
  });
});
