// @vitest-environment jsdom
import { describe, expect, it } from 'vitest';
import { createMemoryDomHost } from '../domHost';
import { createFallbackStyleProbe, type ElementStyleSnapshot, type StyleProbe } from '../styleProbe';
import { createDefaultSettings } from '../constants';
import type { ConversionSettings } from '../../types/models';
import { runPipeline } from './index';
import type { PipelineOutput } from './types';
import { convertHtmlToMarkdown } from '../turndown/factory';
import { extractSourceMeta } from '../metadata/sourceMeta';

const longP1 =
  '本段落用于提供足够长度且语义真实的正文内容，验证网页转换流水线在真实文档结构下能够稳定识别主体章节并完整保留关键说明文字，不发生静默裁切。'.repeat(2);
const longP2 =
  '第二段独立正文进一步描述部署拓扑与运行参数之间的关系，确保每个章节均具备多句连续论述而非纯链接导航，满足正文提取评分与内容保留要求。'.repeat(2);
const longP3 =
  '第三段补充说明常见故障的排查步骤与验证命令输出含义，帮助读者在离线阅读转换后的 Markdown 时仍然能够完整复现原始网页的核心知识。'.repeat(2);

function makeDeps(styleFn?: (el: Element) => Partial<ElementStyleSnapshot>) {
  const hostDoc = document.implementation.createHTMLDocument('host');
  const styleProbe: StyleProbe = createFallbackStyleProbe(new Map(), (el) => ({
    width: 800,
    height: 200,
    ...styleFn?.(el),
  }));
  return { domHost: createMemoryDomHost(hostDoc), styleProbe };
}

async function convert(
  bodyHtml: string,
  opts: { settings?: Partial<ConversionSettings>; baseUrl?: string; styleFn?: (el: Element) => Partial<ElementStyleSnapshot>; title?: string } = {},
): Promise<{ out: PipelineOutput; md: string }> {
  const settings = { ...createDefaultSettings(), ...(opts.settings || {}) };
  const html = `<!DOCTYPE html><html><head><meta charset="utf-8"><title>${opts.title || '测试标题'}</title></head><body>${bodyHtml}</body></html>`;
  const out = await runPipeline(
    {
      html,
      baseUrl: opts.baseUrl || 'https://docs.example.com/guide/page.html',
      settings,
    },
    makeDeps(opts.styleFn),
  );
  const { markdown } = convertHtmlToMarkdown(out.convertedSourceHtml, settings);
  return { out, md: markdown };
}

function unescapedPipeCount(line: string): number {
  return line.replace(/\\\|/g, '').split('|').length - 1;
}

function expectPipeTablesRectangular(md: string): void {
  const lines = md.split('\n');
  let group: string[] = [];
  const flush = () => {
    if (group.length > 0) {
      const counts = group.map(unescapedPipeCount);
      expect(new Set(counts).size, `表格行列管道数不一致: ${JSON.stringify(group)}`).toBe(1);
    }
    group = [];
  };
  for (const line of lines) {
    if (line.trimStart().startsWith('|')) group.push(line);
    else flush();
  }
  flush();
}

describe('典型真实网页回归：表格矩形保护与链接密度边界（Bug-007）', () => {
  const tableHtml = `
    <article>
      <h1>浮动属性参考</h1>
      <p>${longP1}</p>
      <p>${longP2}</p>
      <table id="prop-table">
        <thead><tr><th>属性</th><th>描述</th><th>值</th><th>CSS</th></tr></thead>
        <tbody>
          <tr><td><a href="/cssref/pr-class-clear.html">clear</a></td><td>指定不允许元素周围有浮动元素。</td><td>left</td><td>1</td></tr>
          <tr><td><a href="/cssref/pr-class-float.html">float</a></td><td>指定一个盒子是否可以浮动。</td><td>left</td><td>1</td></tr>
        </tbody>
      </table>
      <p>${longP3}</p>
      <table id="download-table">
        <thead><tr><th>权重版本</th><th>部署角色</th><th>下载链接</th></tr></thead>
        <tbody>
          <tr><td>Hy4.1-Flash W4A4</td><td>Prefill (DP4)</td><td><a href="https://modelscope.cn/models/a">ModelScope</a></td></tr>
          <tr><td>Hy4.1-Flash W4A8</td><td>Decode (DP8)</td><td><a href="https://modelscope.cn/models/b">ModelScope</a></td></tr>
        </tbody>
      </table>
      <div id="link-pile"><a href="/r1">推荐甲</a><a href="/r2">推荐乙</a><a href="/r3">推荐丙</a></div>
    </article>`;

  for (const mode of ['smart', 'denoised-full'] as const) {
    it(`${mode} 模式保留全部含链接 <td> 与整张下载表，行列矩形不错列，纯链接堆仍去除`, async () => {
      const { out, md } = await convert(tableHtml, { settings: { contentMode: mode } });
      expect(out.sourceCounts.tables).toBe(2);
      expect(md).toContain('clear');
      expect(md).toContain('float');
      expect(md).toContain('ModelScope');
      expect(md).not.toContain('推荐甲');
      expectPipeTablesRectangular(md);

      const d = new DOMParser().parseFromString(out.convertedSourceHtml, 'text/html');
      const propRows = Array.from(d.querySelectorAll('#prop-table tr, table tr')).filter((r) => (r.textContent || '').includes('指定'));
      expect(propRows.length).toBe(2);
      for (const r of propRows) {
        expect(r.querySelectorAll('td, th').length).toBe(4);
      }
      const convRows = Array.from(d.querySelectorAll('table tr'));
      expect(convRows.some((r) => (r.textContent || '').includes('ModelScope') && r.querySelectorAll('td, th').length === 3)).toBe(true);
    });
  }
});

describe('典型真实网页回归：<pre> 行级子元素换行恢复（Bug-008）', () => {
  it('48 行式多子 <code> 且无换行文本节点的 pre 恢复逐行换行，保留全部代码字符', async () => {
    const lines = [
      '#!/usr/bin/env bash',
      '# DeepSeek 启动脚本第一段注释',
      '# 拓扑参数说明第二行注释文字',
      'set -euo pipefail',
      'export IMAGE="registry.example.com/vllm:latest"',
      'export ROLE=prefill',
      'export PORT=8000',
      'docker run --rm --network host "$IMAGE"',
      'python3 -m vllm.entrypoints.openai.api_server --port 8000',
      'echo "READY"',
    ];
    const preInner = lines.map((l) => `<code><span>${l}</span></code>`).join('');
    const html = `<article><h1>启动脚本</h1><p>${longP1}</p><pre class="code-snippet__js">${preInner}</pre><p>${longP2}</p></article>`;
    const { out, md } = await convert(html, {
      styleFn: (el) => (el.tagName === 'CODE' && el.parentElement?.tagName === 'PRE' ? { display: 'block' } : {}),
    });
    void out;
    const fences = md.match(/```[\s\S]*?```/g) || [];
    const target = fences.find((f) => f.includes('#!/usr/bin/env bash')) || '';
    expect(target).not.toBe('');
    const bodyLines = target.split('\n');
    const idxShebang = bodyLines.findIndex((l) => l.includes('#!/usr/bin/env bash'));
    const idxComment = bodyLines.findIndex((l) => l.includes('# DeepSeek 启动脚本第一段注释'));
    expect(idxShebang).toBeGreaterThanOrEqual(0);
    expect(idxComment).toBe(idxShebang + 1);
    expect(target).toContain('set -euo pipefail\n');
    expect(target.split('\n').filter((l) => l.trim()).length).toBeGreaterThanOrEqual(lines.length - 1);
  });

  it('原本已带显式 \\n 的 pre 不重复插入空行（负向保护）', async () => {
    const html = `<article><h1>Python 示例</h1><p>${longP1}</p><pre><code>def hello():\n    return "ok"\n</code></pre><p>${longP2}</p></article>`;
    const { md } = await convert(html);
    expect(md).toContain('def hello():\n    return "ok"');
    expect(md).not.toContain('def hello():\n\n    return "ok"');
  });
});

describe('典型真实网页回归：Monaco 编辑器代码块抢救（Bug-009）', () => {
  it('顶层 .monaco-editor 按 .view-line 转带语言 pre，排除行号/嵌套编辑器重复/迷你地图并保留缩进空行与 uid', async () => {
    const codeLines = [
      'public void getAccessToken() throws Exception {',
      '  Config config = new Config();',
      '  config.protocol = "https";',
      '',
      '  DingTalkClient client = new DefaultDingTalkClient("https://oapi.dingtalk.com/topapi");',
      '  System.out.println(config.protocol);',
      '}',
    ];
    const viewLinesHtml = codeLines
      .map((l) => `<div class="view-line"><span>${l.replace(/ /g, ' ') || '<br>'}</span></div>`)
      .join('');
    const html = `<article>
      <h1>API 调用实现</h1>
      <p>${longP1}</p>
      <div class="doc-code-block dark">
        <section style="display:flex;height:300px">
          <div data-mode-id="java" style="width:100%">
            <div class="monaco-editor vs-dark" role="code" style="width:780px;height:300px">
              <div class="margin" aria-hidden="true">${codeLines.map((_, i) => `<div class="line-numbers">${i + 1}</div>`).join('')}</div>
              <div class="monaco-scrollable-element"><div class="lines-content"><div class="view-lines">${viewLinesHtml}</div></div></div>
              <div class="overflowingContentWidgets"><div class="monaco-editor rename-box" role="code"><div class="view-lines"><div class="view-line">NESTED_RENAME_BOX_DUP</div></div></div></div>
              <canvas class="minimap-canvas"></canvas>
            </div>
          </div>
        </section>
      </div>
      <p>${longP2}</p>
    </article>`;
    const { out, md } = await convert(html, { settings: { contentMode: 'denoised-full' } });
    expect(out.sourceCounts.codeBlocks).toBeGreaterThanOrEqual(1);
    expect(md).toMatch(/```java\n/);
    expect(md).toContain('public void getAccessToken() throws Exception {');
    expect(md).toContain('\n  Config config = new Config();');
    expect(md).not.toContain('NESTED_RENAME_BOX_DUP');
    expect(md).not.toContain(' ');

    const fence = (md.match(/```java[\s\S]*?```/g) || [])[0] || '';
    const fl = fence.split('\n');
    const iA = fl.findIndex((l) => l.includes('Config config = new Config();'));
    const iB = fl.findIndex((l, idx) => idx > iA && l.includes('config.protocol = "https";'));
    expect(iA).toBeGreaterThanOrEqual(0);
    expect(iB).toBe(iA + 1);
    expect(out.convertedSourceHtml).not.toContain('line-numbers');
  });
});

describe('典型真实网页回归：SyntaxHighlighter brush 语言与代码头标签（Bug-010）', () => {
  it('pre.brush-html 提取 html 语言围栏，紧邻的 example-header 语言标签不再输出孤立 html 行', async () => {
    const html = `<article>
      <h1>图片嵌入</h1>
      <p>${longP1}</p>
      <div class="code-example"><div class="example-header"><span class="language-name">html</span></div><pre class="brush: html notranslate"><code>&lt;img src="dinosaur.jpg" alt="恐龙" /&gt;\n</code></pre></div>
      <p>${longP2}</p>
    </article>`;
    const { md } = await convert(html, { settings: { contentMode: 'denoised-full' } });
    expect(md).toContain('```html\n<img src="dinosaur.jpg" alt="恐龙" />\n```');
    expect(md.split('\n').some((l) => l.trim() === 'html')).toBe(false);
  });
});

describe('典型真实网页回归：标题永久链接/自锚点/粗体片段（Bug-011 / Bug-012）', () => {
  it('清除 ¶ headerlink、md-anchor # 与整标题 heading-anchor 自链接，保留 C# 与普通外部参考链接', async () => {
    const html = `<article>
      <h1>Hy4.1-Flash<a class="headerlink" href="#hy41-flash" title="Permanent link">¶</a></h1>
      <p>${longP1}</p>
      <h2 id="sec1">1 简介<a class="headerlink" href="#sec1">¶</a></h2>
      <p>${longP2}</p>
      <h2 id="ks">快速开始<span class="md-anchor">#</span></h2>
      <p>${longP3}</p>
      <h2 id="mdn"><a class="heading-anchor" href="#mdn">怎样将图片放到网页上？</a></h2>
      <p>${longP1}</p>
      <h2>C# 进阶参考 <a href="https://example.com/ref">参考资料</a></h2>
      <p>${longP2}</p>
    </article>`;
    const { out, md } = await convert(html);
    const srcDom = new DOMParser().parseFromString(out.convertedSourceHtml, 'text/html');
    const hTexts = Array.from(srcDom.querySelectorAll('h1, h2')).map((h) => (h.textContent || '').trim());
    expect(hTexts).toContain('Hy4.1-Flash');
    expect(hTexts).toContain('1 简介');
    expect(hTexts).toContain('快速开始');
    expect(hTexts).toContain('怎样将图片放到网页上？');
    expect(hTexts.some((t) => t.includes('¶'))).toBe(false);
    expect(srcDom.querySelector('h2')?.textContent).toBeTruthy();
    expect(md).toContain('## 怎样将图片放到网页上？');
    expect(md).not.toContain('[¶]');
    expect(md).not.toContain('[怎样将图片放到网页上？]');
    expect(md).toContain('C# 进阶参考');
    expect(md).toContain('[参考资料](https://example.com/ref)');
  });

  it('标题内部 b/strong 解包避免 **** 粘连，标题行不含 ** 且 code 内 __init__ 原样保留', async () => {
    const html = `<article>
      <h1><b>场景群机器人</b>消息推送</h1>
      <p>${longP1}</p>
      <h3><b>步骤一：</b><span><b>获取应用凭证</b></span></h3>
      <p>${longP2}</p>
      <h2><code>__init__</code> 与常量 <b>说明</b></h2>
      <p>${longP3}</p>
    </article>`;
    const { md } = await convert(html, { settings: { contentMode: 'denoised-full' } });
    const headingLines = md.split('\n').filter((l) => /^#{1,6}\s/.test(l));
    expect(headingLines.length).toBeGreaterThanOrEqual(3);
    for (const hl of headingLines) expect(hl.includes('**'), `标题行残留 **: ${hl}`).toBe(false);
    expect(md).toContain('步骤一：获取应用凭证');
    expect(md).toContain('`__init__`');
  });
});

describe('典型真实网页回归：主标题候选排除站点 Logo（Bug-013）', () => {
  it('article 内部 header 标签里的 h1 属于文章主标题候选，不被当作站点页眉排除而错选后文章节 h1', async () => {
    const html = `<article class="centered-article">
      <header class="topic-page-header"><h1>Energy</h1></header>
      <div class="topic-intro"><p>The world lacks a safe, low-carbon energy system and needs clean infrastructure for everyone around the globe today.</p></div>
      <section><h1>Research &amp; Writing</h1><p>${longP1}</p><h2>Overview Articles</h2><p>${longP2}</p><h2>Energy Mix</h2><p>${longP3}</p></section>
    </article>`;
    const { md } = await convert(html, { settings: { contentMode: 'smart' }, title: 'Energy | Our World in Data' });
    const h1Lines = md.split('\n').filter((l) => /^# /.test(l));
    expect(h1Lines.length).toBe(1);
    expect(h1Lines[0]).toBe('# Energy');
  });

  it('logo 容器 h1 不作为 sourceH1Text，文首补回真实文章标题（全半角括号兼容）', async () => {
    const html = `<div class="page">
      <div class="col logo"><a href="/"><h1>菜鸟学堂 -- 学的不仅是技术</h1></a></div>
      <div class="article-body"><div class="article"><div id="content" class="article-intro">
        <h1>CSS <span>Float</span>(浮动)</h1>
        <p>${longP1}</p><h2>什么是 CSS Float</h2><p>${longP2}</p><h2>元素怎样浮动</h2><p>${longP3}</p>
      </div></div></div>
    </div>`;
    const { md } = await convert(html, { settings: { contentMode: 'smart' }, title: 'CSS Float（浮动） - 站点学习网' });
    const h1Lines = md.split('\n').filter((l) => /^# /.test(l));
    expect(h1Lines.length).toBe(1);
    expect(h1Lines[0].replace(/\s+/g, '')).toContain('CSSFloat(浮动)');
    expect(h1Lines[0]).not.toContain('菜鸟学堂');
  });
});

describe('典型真实网页回归：文章导言 header 容器防 Readability 误删（Bug-014）', () => {
  it('smart 模式找回 layout__2-sidebars-inline 下低分导言兄弟 layout__header 的首段导语与原 H1 与前置表格且零重复', async () => {
    // 模拟真实 MDN 结构：外层类含 sidebars 子串、正文块段落远多于导语段使 Readability topCandidate 选正文内部块
    const bodySections = Array.from(
      { length: 8 },
      (_, i) =>
        `<h2>正文第 ${i + 1} 节标题</h2><p>${longP1}</p><p>${longP2}</p><p>${longP3}</p><p>${longP1}${longP2}</p>`,
    ).join('');
    const html = `<main id="main-doc" class="layout__content">
      <div class="layout__2-sidebars-inline reference-layout">
        <div class="layout__header reference-layout__header">
          <section class="content-section">
            <h1>HTML 中的图片</h1>
            <p>最初，web 仅有文字，非常乏味。幸运的是，不久之后，我们就能在网页中嵌入图片和其他更有趣的内容类型了。在这篇文章中我们将详细介绍如何使用图像元素以及它的基本属性与排版关系。</p>
            <figure class="table-container"><table>
              <thead><tr><th>项目</th><th>要求说明</th></tr></thead>
              <tbody><tr><td>前提</td><td><a href="https://docs.example.com/html">HTML 入门</a> 基础文档阅读</td></tr><tr><td>目标</td><td>学会在网页中嵌入图片并添加说明文字</td></tr></tbody>
            </table></figure>
          </section>
        </div>
        <div class="layout__body reference-layout__body">${bodySections}</div>
      </div>
    </main>`;
    const { out, md } = await convert(html, { settings: { contentMode: 'smart' } });
    expect(out.effectiveContentMode).toBe('smart');
    expect(md).toContain('最初，web 仅有文字，非常乏味');
    expect(md).toContain('HTML 入门');
    expect(md).toContain('正文第 8 节标题');
    expect(out.sourceCounts.tables).toBe(1);
    expectPipeTablesRectangular(md);
    const h1Lines = md.split('\n').filter((l) => /^# /.test(l));
    expect(h1Lines).toEqual(['# HTML 中的图片']);
    // 导言前序找回不得把已存在的正文段落再复制一遍
    const countOcc = (s: string, sub: string) => s.split(sub).length - 1;
    expect(countOcc(md, '正文第 1 节标题')).toBe(1);
    expect(countOcc(md, '最初，web 仅有文字，非常乏味')).toBe(1);
    expect(md).not.toContain('w2m-article-intro');
    expect(out.convertedSourceHtml).not.toContain('w2m-article-intro');
  });
});

describe('典型真实网页回归：空结果告警仅在存在选取/排除规则时触发（Bug-015）', () => {
  it('无锁定/排除规则的空 SPA 源不报 SELECTION_EMPTY；用户规则排除全部正文仍报 SELECTION_EMPTY', async () => {
    const spaEmpty = await convert('<div id="app"></div><script>bootApp()</script>', { settings: { contentMode: 'smart' } });
    expect(spaEmpty.out.warnings.some((w) => w.code === 'SELECTION_EMPTY')).toBe(false);

    const excludedAll = await convert('<div id="only-content">这里原本有一段足够长度的正文内容会被用户手输 CSS 规则整体排除掉。</div>', {
      settings: { contentMode: 'denoised-full', customCssSelectors: ['#only-content'] },
    });
    expect(excludedAll.out.warnings.some((w) => w.code === 'SELECTION_EMPTY')).toBe(true);
  });
});

describe('典型真实网页回归：无宽高 viewBox 图标与空文本链接（Bug-019）', () => {
  it('默认 300×150 快照下 viewBox 24 图标 svg 仍清除，纯图标空链接不残留，且带文字链接与含图链接完整保留', async () => {
    const html = `<article>
      <h1>文档标题</h1>
      <a class="md-content__button md-icon" href="https://github.com/org/repo/edit/main/a.md" title="编辑此页"><svg viewBox="0 0 24 24"><path d="M10 20H6V4h7v5z"/></svg></a>
      <p>${longP1}</p>
      <p><a href="/doc"><svg viewBox="0 0 24 24" width="16" height="16"><path d="M0 0h24v24H0z"/></svg> 带图标的文字链接</a></p>
      <p>${longP2}</p>
      <p><a href="https://example.com/pic-page"><img src="https://example.com/pic.png" alt="配图说明"></a></p>
      <p>${longP3}</p>
    </article>`;
    const { out, md } = await convert(html, {
      styleFn: (el) => (el.tagName.toLowerCase() === 'svg' ? { width: 300, height: 150 } : {}),
    });
    const d = new DOMParser().parseFromString(out.convertedSourceHtml, 'text/html');
    expect(d.querySelectorAll('svg').length).toBe(0);
    const emptyAs = Array.from(d.querySelectorAll('a')).filter((a) => !(a.textContent || '').trim() && !a.querySelector('img'));
    expect(emptyAs.length).toBe(0);
    expect(md).not.toMatch(/\[\]\(/);
    expect(md).not.toContain('edit/main/a.md');
    expect(md).toContain('带图标的文字链接');
    expect(md).toContain('[带图标的文字链接](https://docs.example.com/doc)');
    expect(md).toContain('![配图说明](https://example.com/pic.png)');
  });
});

describe('典型真实网页回归：Frontmatter 作者过滤表单噪声（Bug-017）', () => {
  it('拒绝含必填/验证码或超长评论表单文本的 byline，保留正常作者姓名', () => {
    expect(
      extractSourceMeta({ title: 'T', readabilityByline: '昵称昵称 (必填) 邮箱邮箱 (必填) 引用地址引用地址' }).author,
    ).toBeNull();
    expect(extractSourceMeta({ title: 'T', readabilityByline: '请输入验证码后提交' }).author).toBeNull();
    expect(extractSourceMeta({ title: 'T', readabilityByline: 'x'.repeat(120) }).author).toBeNull();
    expect(extractSourceMeta({ title: 'T', readabilityByline: '张三' }).author).toBe('张三');
  });
});
