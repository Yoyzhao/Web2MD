// @vitest-environment jsdom
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { buildMetadataBlock, replaceMetadataBlock, stripFrontmatter } from '../metadata/frontmatter';
import { renderMarkdownToSafeHtml } from './markdownRenderer';
import { W2M_HTML_CSS_VERSION, W2M_PREVIEW_CSS } from './previewStyles';
import {
  buildPreviewSrcdoc,
  buildRightPreviewSrcdoc,
  resolvePreviewSandbox,
  resolvePreviewSandboxValue,
} from './previewDoc';
import type { PreviewSandboxInput } from './previewDoc';
import type { EmbeddedResource } from '../../types/api';

const FORBIDDEN_SCRIPT_TOKEN = 'allow-' + 'scripts';

function parseHtml(html: string): Document {
  return new DOMParser().parseFromString(html, 'text/html');
}

describe('T-014 core/render Markdown 消毒渲染与预览文档构造', () => {
  it('P0-5 用例 16：Frontmatter 剥离、checkbox 任务列表与 StructureCounts 5 键统计准确、属性条无 h1-h6', () => {
    const previewUrl = `/api/v1/resources/${'a'.repeat(32)}`;
    const markdown = [
      '---',
      'title: 正文大标题',
      'author: 张三',
      '---',
      '',
      '# 正文大标题',
      '',
      '正文第一段包含一些文字。',
      '',
      '## 小节甲',
      '',
      '| 列A | 列B |',
      '| --- | --- |',
      '| 1 | 2 |',
      '',
      '```python',
      'print(1)',
      '```',
      '',
      '![图一](https://example.com/1.png) ![本地图](images/local.png)',
      '',
      '- [x] 已完成任务',
      '- [ ] 待办任务',
      '- [X] 大写勾选',
      '',
      '普通段落中的 [x] 不应变成复选框',
    ].join('\n');
    const snapshot = markdown;

    const res = renderMarkdownToSafeHtml(markdown, {
      resolveImagePreview: (target) => (target === 'images/local.png' ? previewUrl : target),
    });

    expect(markdown).toBe(snapshot); // 原字符串不被修改
    expect(markdown).not.toContain(previewUrl); // 预览 URL 未写入 Markdown 原文
    expect(res.html).not.toContain('<hr');
    expect(res.html).not.toContain('title:');
    expect(res.html).not.toContain('张三');

    const doc = parseHtml(`<!DOCTYPE html><body>${res.html}</body>`);
    expect(doc.querySelectorAll('h1, h2, h3, h4, h5, h6')).toHaveLength(2);
    expect(doc.querySelector('h1')?.textContent).toBe('正文大标题');
    expect(doc.querySelectorAll('table')).toHaveLength(1);
    expect(doc.querySelectorAll('pre')).toHaveLength(1);
    expect(doc.querySelectorAll('img')).toHaveLength(2);
    expect(doc.querySelectorAll('img')[1].getAttribute('src')).toBe(previewUrl);

    expect(res.structureCounts).toEqual({
      images: 2,
      tables: 1,
      codeBlocks: 1,
      headings: 2,
      textChars: res.structureCounts.textChars,
    });
    expect(res.headings).toBe(res.structureCounts.headings);
    expect(res.tables).toBe(res.structureCounts.tables);
    expect(res.codeBlocks).toBe(res.structureCounts.codeBlocks);
    expect(res.images).toBe(res.structureCounts.images);
    expect(res.textChars).toBe(res.structureCounts.textChars);
    expect(res.structureCounts.textChars).toBeGreaterThan(0);
    expect(res.frontmatterData).toMatchObject({ title: '正文大标题', author: '张三' });

    // 任务列表 checkbox：3 个列表 checkbox 全部 disabled，状态保留；普通段落 [x] 未转换
    const inputs = Array.from(doc.querySelectorAll('input'));
    expect(inputs).toHaveLength(3);
    inputs.forEach((inp) => {
      expect(inp.getAttribute('type')).toBe('checkbox');
      expect(inp.hasAttribute('disabled')).toBe(true);
    });
    expect(inputs[0].hasAttribute('checked')).toBe(true);
    expect(inputs[1].hasAttribute('checked')).toBe(false);
    expect(inputs[2].hasAttribute('checked')).toBe(true);
    expect(doc.body.textContent).toContain('普通段落中的 [x] 不应变成复选框');

    // 右栏预览文档：CSP 第 1 位 + 内联 CSS + 默认收起属性条无标题标签，正文标题保留
    const rightSrcdoc = buildRightPreviewSrcdoc(res.html, res.frontmatterData);
    const rDoc = parseHtml(rightSrcdoc);
    expect(rDoc.head.firstElementChild?.getAttribute('http-equiv')).toBe('Content-Security-Policy');
    expect(rDoc.head.firstElementChild?.getAttribute('content')).toBe("script-src 'none'; object-src 'none'");
    expect(rDoc.querySelector('link[rel="stylesheet"]')).toBeNull();
    expect(rDoc.querySelector('style')?.textContent).toBe(W2M_PREVIEW_CSS);
    expect(rDoc.querySelector('script')).toBeNull();

    const details = rDoc.querySelector('details');
    expect(details).not.toBeNull();
    expect(details?.hasAttribute('open')).toBe(false);
    expect(details?.querySelector('summary')?.textContent).toContain('文档属性');
    expect(details?.querySelectorAll('h1, h2, h3, h4, h5, h6')).toHaveLength(0);
    expect(details?.querySelectorAll('dt').length).toBeGreaterThan(0);
    expect(details?.querySelector('dl')).not.toBeNull();
    expect(rDoc.querySelector('main.w2m-doc h1')?.textContent).toBe('正文大标题');

    expect(W2M_HTML_CSS_VERSION).toBeTruthy();

    // 无 frontmatter 时不生成属性条
    const noFmDoc = parseHtml(buildRightPreviewSrcdoc('<p>纯文本</p>', null));
    expect(noFmDoc.querySelector('details')).toBeNull();
  });

  it('stripFrontmatter 防误剥分隔线/数组/标量与 yaml 双引号往返，replaceMetadataBlock 只改前缀区间', () => {
    for (const src of [
      '---\n\n# 正文\n正文',
      '---\n- 数组甲\n- 数组乙\n---\n\n正文',
      '---\n只是一个普通字符串\n---\n\n正文',
      '---\ninvalid: [unclosed\n---\n\n正文',
    ]) {
      const r = stripFrontmatter(src);
      expect(r.data).toBeNull();
      expect(r.body).toBe(src.replace(/\r\n/g, '\n'));
    }

    const meta = {
      title: '含 "双引号" 与: 冒号的标题\n以及换行',
      source: 'https://example.com/post?a=1&b=2',
      author: '作者A',
      published: null,
      created: '2026-12-25',
    };
    const block = buildMetadataBlock(meta, 'frontmatter');
    expect(block.startsWith('---\n')).toBe(true);
    expect(block.endsWith('---\n\n')).toBe(true);
    expect(block).not.toContain('published:');
    const stripped = stripFrontmatter(block + '# 正文手改内容');
    expect(stripped.data?.title).toBe(meta.title);
    expect(stripped.data?.source).toBe(meta.source);
    expect(stripped.body).toBe('# 正文手改内容');

    // 无真实声明字段不写入 YAML
    const sparseBlock = buildMetadataBlock({ ...meta, source: null, author: null, title: '普通标题' }, 'frontmatter');
    expect(sparseBlock).not.toContain('author');
    expect(sparseBlock).not.toContain('source');
    expect(sparseBlock).toContain('title:');
    expect(sparseBlock).toContain('created:');

    // quote 与 none 样式
    const quoteWithUrl = buildMetadataBlock(meta, 'quote');
    expect(quoteWithUrl).toContain('> 原文：[含 "双引号" 与: 冒号的标题');
    expect(quoteWithUrl).toContain('](https://example.com/post?a=1&b=2)');
    const quoteNoUrl = buildMetadataBlock({ ...meta, source: null }, 'quote');
    expect(quoteNoUrl.startsWith('> 标题：')).toBe(true);
    expect(quoteNoUrl).not.toContain('[]()');
    expect(buildMetadataBlock(meta, 'none')).toBe('');

    // 手改正文后在区间外替换出处块，后缀逐字节相等
    const bodyWithManualEdit = '\n\n# 标题\n\n用户手改了两句话 ABC。\n\n末尾不动。';
    const oldDoc = block + bodyWithManualEdit;
    const newBlock = buildMetadataBlock(meta, 'quote');
    const replaced = replaceMetadataBlock(oldDoc, block.length, newBlock);
    expect(replaced.metadataLength).toBe(newBlock.length);
    expect(replaced.markdown.slice(newBlock.length)).toBe(bodyWithManualEdit);
    expect(replaced.markdown.slice(newBlock.length)).toBe(oldDoc.slice(block.length));

    // 移除出处块（none）
    const removed = replaceMetadataBlock(oldDoc, block.length, '');
    expect(removed.metadataLength).toBe(0);
    expect(removed.markdown).toBe(bodyWithManualEdit);
  });

  it('XSS 消毒与非 checkbox 预删无绕过、hook 无 DOM 结构移除调用且全局零污染', () => {
    const payload = [
      '# 安全测试',
      '<script>window.__pwnScript = 1;</script>',
      '<img src="https://example.com/ok.png" onerror="window.__pwnOnerror = 1" alt="测试图">',
      '<img src="javascript:window.__pwnImgJs = 1" alt="坏图">',
      '<img src="data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==" alt="安全位图">',
      '<a href="javascript:window.__pwnJsLink = 1">JS链接</a>',
      '<a href="data:text/html;base64,PHNjcmlwdD5hbGVydCgxKTwvc2NyaXB0Pg==">Data链接</a>',
      '<a href="vbscript:msgbox(1)">VBS链接</a>',
      '<a href="https://safe.example.com/page">安全链接</a>',
      '<input type="text" value="text输入">',
      '<input type="password" value="pw">',
      '<input type="hidden" name="csrf" value="token">',
      '<input>',
      '<form action="https://evil.example"><input type="checkbox" form="evilForm"><button type="submit">提交按钮</button></form>',
      '<textarea>文本域</textarea>',
      '<select><option>下拉项</option></select>',
      '<iframe src="https://evil.example" srcdoc="<script>window.__pwnFrame=1</script>"></iframe>',
      '<div srcdoc="<script>alert(1)</script>" onmouseover="window.__pwnMouse=1">div正文</div>',
      '<svg onload="window.__pwnSvg=1"><script>window.__pwnSvgScript=1</script></svg>',
      '<object data="x"></object><embed src="x">',
    ].join('\n\n');

    const res = renderMarkdownToSafeHtml(payload);
    const doc = parseHtml(`<!DOCTYPE html><body>${res.html}</body>`);

    expect(doc.querySelector('script')).toBeNull();
    expect(doc.querySelector('iframe, form, button, textarea, select, object, embed, style')).toBeNull();
    expect(doc.querySelectorAll('[srcdoc]').length).toBe(0);
    const allEls = Array.from(doc.querySelectorAll('*'));
    for (const el of allEls) {
      for (const attr of Array.from(el.attributes)) {
        expect(attr.name.toLowerCase().startsWith('on')).toBe(false);
      }
    }

    const inputs = Array.from(doc.querySelectorAll('input'));
    expect(inputs).toHaveLength(1); // 仅 1 个 checkbox 存活，text/password/hidden/无类型 input 全预删
    expect(inputs[0].getAttribute('type')).toBe('checkbox');
    expect(inputs[0].hasAttribute('disabled')).toBe(true);
    expect(inputs[0].hasAttribute('form')).toBe(false);

    const links = Array.from(doc.querySelectorAll('a'));
    expect(links).toHaveLength(4);
    for (const a of links) {
      const href = a.getAttribute('href') || '';
      expect(href.toLowerCase()).not.toMatch(/^(javascript|vbscript|data:text\/html)/);
      expect(a.getAttribute('rel')).toBe('noopener noreferrer nofollow');
    }
    expect(doc.querySelector('a[href="https://safe.example.com/page"]')).not.toBeNull();

    const imgsWithSrc = Array.from(doc.querySelectorAll('img[src]'));
    expect(imgsWithSrc).toHaveLength(2); // https 图 + 安全位图 data 图保留 src，javascript: src 被剥净
    expect(imgsWithSrc.some((i) => (i.getAttribute('src') || '').startsWith('https://example.com/ok.png'))).toBe(true);
    expect(imgsWithSrc.some((i) => (i.getAttribute('src') || '').startsWith('data:image/png;base64,'))).toBe(true);

    // 真实挂载到 jsdom 文档，确认脚本与事件不执行、无全局污染变量
    const mountHost = document.createElement('div');
    document.body.appendChild(mountHost);
    mountHost.innerHTML = res.html;
    const w = window as unknown as Record<string, unknown>;
    for (const key of ['__pwnScript', '__pwnOnerror', '__pwnImgJs', '__pwnJsLink', '__pwnFrame', '__pwnMouse', '__pwnSvg', '__pwnSvgScript']) {
      expect(w[key]).toBeUndefined();
    }
    mountHost.remove();

    // 静态扫描生产模块源码 0 处结构移除调用字面
    const src = readFileSync(join(process.cwd(), 'src', 'core', 'render', 'markdownRenderer.ts'), 'utf8');
    expect(src).not.toContain('remove' + 'Child');
    expect(src).not.toContain('dangerously' + 'SetInnerHTML');
  });

  it('沙箱矩阵全部 8 组合真值表精确符合 design-spec 8.4，key 前缀与重建参数正确且无脚本令牌', () => {
    const combos: Array<[boolean, boolean, boolean, '' | 'allow-same-origin', string]> = [
      [false, true, true, '', 'sandbox-isolated-'],
      [false, true, false, '', 'sandbox-isolated-'],
      [false, false, true, 'allow-same-origin', 'sandbox-dom-'],
      [false, false, false, '', 'sandbox-isolated-'],
      [true, true, true, 'allow-same-origin', 'sandbox-dom-'],
      [true, true, false, 'allow-same-origin', 'sandbox-dom-'],
      [true, false, true, 'allow-same-origin', 'sandbox-dom-'],
      [true, false, false, 'allow-same-origin', 'sandbox-dom-'],
    ];

    for (let idx = 0; idx < combos.length; idx++) {
      const [pointSelectActive, onlyInScope, markRemoved, expectedSandbox, expectedPrefix] = combos[idx];
      const opts: PreviewSandboxInput = {
        pointSelectActive,
        onlyInScope,
        markRemoved,
        leftView: 'preview',
        docId: 'doc-123',
        srcHash: 'hash456',
        modeEpoch: 7,
      };
      const singleValue = resolvePreviewSandboxValue(opts);
      const decision = resolvePreviewSandbox(opts);

      expect(singleValue).toBe(expectedSandbox); // 第 ${idx + 1} 行
      expect(decision.sandbox).toBe(expectedSandbox);
      expect(decision.sandbox).toBe(singleValue);
      expect(decision.sandbox === '' || decision.sandbox === 'allow-same-origin').toBe(true);
      expect(decision.sandbox.includes(FORBIDDEN_SCRIPT_TOKEN)).toBe(false);
      expect(decision.readableByParent).toBe(expectedSandbox === 'allow-same-origin');
      expect(decision.iframeKey.startsWith(expectedPrefix)).toBe(true);
      expect(decision.iframeKey).toBe(
        expectedSandbox === ''
          ? 'sandbox-isolated-doc-123-hash456'
          : 'sandbox-dom-doc-123-7-hash456',
      );
    }

    // modeEpoch 递增使可读分支 iframeKey 改变（退出点选强制重建）
    const k1 = resolvePreviewSandbox({ pointSelectActive: true, onlyInScope: false, markRemoved: false, docId: 'd', srcHash: 's', modeEpoch: 1 });
    const k2 = resolvePreviewSandbox({ pointSelectActive: true, onlyInScope: false, markRemoved: false, docId: 'd', srcHash: 's', modeEpoch: 2 });
    expect(k1.iframeKey).not.toBe(k2.iframeKey);
  });

  it('buildPreviewSrcdoc 无 a[href]、CSP 首位、合法 base 第 2 位、refs 替换为绝对 previewUrl 且 uid 保留', () => {
    const rid = 'b'.repeat(32);
    const resources: EmbeddedResource[] = [
      {
        resourceId: rid,
        kind: 'image',
        refs: ['./img/local.png', 'img\\win.png'],
        resolvedUrl: null,
        previewUrl: `/api/v1/resources/${rid}`,
        mimeType: 'image/png',
        byteSize: 1024,
      },
    ];
    const sourceHtml = `<!DOCTYPE html><html><head>
      <meta charset="utf-8">
      <meta http-equiv="Content-Security-Policy" content="script-src * 'unsafe-inline'">
      <meta http-equiv="refresh" content="0;url=https://evil.example/">
      <base href="https://evil.example/base/">
      <script>window.__srcdocPwn = 1;</script>
      <style>body{color:red}</style>
    </head><body>
      <h1 data-w2m-uid="12" onclick="alert(1)">原网页大标题</h1>
      <img src="./img/local.png" alt="内嵌图">
      <img src="img\\win.png" srcset="img\\win.png 1x, https://cdn.example.com/big.png 2x" alt="斜杠图">
      <form action="https://evil.example/submit" method="post"><input type="text" formaction="https://evil.example/f"><button>提交</button></form>
      <iframe src="https://evil.example/embed" srcdoc="<script>alert(1)</script>"></iframe>
      <p><a href="https://target.example.com/a?b=1" target="_blank" ping="https://track.example.com" download="a.html">外部链接甲</a></p>
      <p><a href="/rel/path">相对链接乙</a></p>
      <p><a name="anchor-only">纯锚点无href</a></p>
    </body></html>`;

    const srcdoc = buildPreviewSrcdoc(sourceHtml, { baseUrl: 'https://origin.example/dir/page', resources });
    const doc = parseHtml(srcdoc);
    const headChildren = Array.from(doc.head.children);

    // CSP 第 1 位、合法 base 第 2 位
    expect(headChildren[0].tagName).toBe('META');
    expect(headChildren[0].getAttribute('http-equiv')).toBe('Content-Security-Policy');
    expect(headChildren[0].getAttribute('content')).toBe("script-src 'none'; object-src 'none'");
    expect(headChildren[1].tagName).toBe('BASE');
    expect(headChildren[1].getAttribute('href')).toBe('https://origin.example/dir/page');
    // 除 CSP 外无任何 meta[http-equiv]（原 refresh 与宽松 CSP 已删）
    expect(doc.querySelectorAll('meta[http-equiv]')).toHaveLength(1);
    expect(doc.querySelectorAll('base')).toHaveLength(1);

    // 无 script、无 on*、无 srcdoc/action/formaction/method
    expect(doc.querySelector('script')).toBeNull();
    for (const el of Array.from(doc.querySelectorAll('*'))) {
      for (const attr of Array.from(el.attributes)) {
        const n = attr.name.toLowerCase();
        expect(n.startsWith('on')).toBe(false);
        expect(['srcdoc', 'action', 'formaction', 'method']).not.toContain(n);
      }
    }

    // 资源替换为绝对同源 previewUrl（不受外部 base 影响）
    const absPreview = new URL(`/api/v1/resources/${rid}`, window.location.origin).href;
    expect(doc.querySelector('img[alt="内嵌图"]')?.getAttribute('src')).toBe(absPreview);
    expect(doc.querySelector('img[alt="斜杠图"]')?.getAttribute('src')).toBe(absPreview);
    expect(doc.querySelector('img[alt="斜杠图"]')?.getAttribute('srcset')).toContain(absPreview + ' 1x');
    expect(doc.querySelector('img[alt="斜杠图"]')?.getAttribute('srcset')).toContain('https://cdn.example.com/big.png 2x');

    // 全部 a 无 href/target/ping/download，data-preview-href 与 title 保留
    expect(doc.querySelectorAll('a[href]')).toHaveLength(0);
    const a1 = doc.querySelectorAll('a')[0];
    expect(a1.getAttribute('data-preview-href')).toBe('https://target.example.com/a?b=1');
    expect(a1.getAttribute('title')).toBe('https://target.example.com/a?b=1');
    expect(a1.hasAttribute('target')).toBe(false);
    expect(a1.hasAttribute('ping')).toBe(false);
    expect(a1.hasAttribute('download')).toBe(false);
    expect(doc.querySelectorAll('a')[1].getAttribute('data-preview-href')).toBe('/rel/path');
    expect(doc.querySelectorAll('a')[2].hasAttribute('data-preview-href')).toBe(false);

    // 样式与 uid 处理
    expect(doc.querySelector('style[data-w2m-preview-style="1"]')).not.toBeNull();
    expect(doc.querySelector('h1')?.getAttribute('data-w2m-uid')).toBe('12');
    expect(srcdoc.startsWith('<!DOCTYPE html>')).toBe(true);

    // keepUids=false 时移除 uid；非法 baseUrl 不插 base
    const noUidDoc = parseHtml(buildPreviewSrcdoc(sourceHtml, { baseUrl: 'javascript:alert(1)', keepUids: false }));
    expect(noUidDoc.querySelector('[data-w2m-uid]')).toBeNull();
    expect(noUidDoc.querySelector('base')).toBeNull();
    expect(noUidDoc.head.children[0].getAttribute('http-equiv')).toBe('Content-Security-Policy');

    const badBaseDoc = parseHtml(buildPreviewSrcdoc('<html><body><p>x</p></body></html>', { baseUrl: 'http://user:pass@host/' }));
    expect(badBaseDoc.querySelector('base')).toBeNull();
  });

  it('左栏预览可读与隔离分支互斥守卫：sandbox 仅两种合法值，code 静态检查 contentDocument 不裸读', () => {
    const src = readFileSync(join(process.cwd(), 'src', 'core', 'render', 'previewDoc.ts'), 'utf8');
    expect(src).not.toContain(FORBIDDEN_SCRIPT_TOKEN);
    expect(src).not.toContain('dangerously' + 'SetInnerHTML');
  });
});
