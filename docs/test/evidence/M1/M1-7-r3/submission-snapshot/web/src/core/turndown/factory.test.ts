// @vitest-environment jsdom
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import MarkdownIt from 'markdown-it';
import { createDefaultSettings } from '../constants';
import type { ConversionSettings } from '../../types/models';
import { convertHtmlToMarkdown, createTurndownService } from './factory';

function makeSettings(partial: Partial<ConversionSettings> = {}): ConversionSettings {
  return { ...createDefaultSettings(), ...partial };
}

function convert(html: string, partial: Partial<ConversionSettings> = {}) {
  return convertHtmlToMarkdown(html, makeSettings(partial));
}

const mdReader = new MarkdownIt({ html: true, linkify: true });

function parseRendered(markdown: string): Document {
  return new DOMParser().parseFromString(mdReader.render(markdown), 'text/html');
}

function readTableMatrix(doc: Document, tableIndex = 0): string[][] {
  const table = doc.querySelectorAll('table')[tableIndex];
  expect(table, `expected table at index ${tableIndex}`).toBeTruthy();
  return Array.from(table.querySelectorAll('tr')).map((tr) =>
    Array.from(tr.children)
      .filter((c) => c.tagName === 'TH' || c.tagName === 'TD')
      .map((c) => (c.textContent || '').replace(/\s+/g, ' ').trim()),
  );
}

describe('T-013 Turndown 工厂与自定义规则', () => {
  it('P0-4 用例 1：默认输出 GFM 管道表、双波浪删除线、正则匹配任务列表与 python 围栏代码块', () => {
    const html = `
      <table>
        <thead><tr><th>功能</th><th>状态</th></tr></thead>
        <tbody><tr><td>导出</td><td>可用</td></tr></tbody>
      </table>
      <p><del>已废弃</del>与<s>旧名</s>与<strike>划线</strike></p>
      <ul>
        <li><input type="checkbox" checked disabled> 已完成任务</li>
        <li><input type="checkbox" disabled> 待办任务</li>
      </ul>
      <pre><code data-code-lang="python">def hello():
    print("hi")</code></pre>
    `;
    const { markdown, turndownMs } = convert(html);
    expect(turndownMs).toBeGreaterThanOrEqual(0);
    expect(markdown).toContain('| 功能 | 状态 |');
    expect(markdown).toContain('~~已废弃~~');
    expect(markdown).toContain('~~旧名~~');
    expect(markdown).toContain('~~划线~~');
    expect(markdown).not.toMatch(/(?<!~)~已废弃~(?!~)/);
    expect(markdown).toMatch(/^-\s+\[[xX]\]/m);
    expect(markdown).toMatch(/^-\s+\[ \]/m);
    expect(markdown).toContain('```python\ndef hello():\n    print("hi")\n```');

    // 普通无序列表默认 bulletListMarker 为 '-'（Turndown 原生默认是 '*'，必须显式覆盖）
    const ul = convert('<ul><li>苹果</li><li>香蕉</li></ul>').markdown;
    expect(ul).toMatch(/^-\s+苹果/m);
  });

  it('P0-4 用例 2：Turndown 原生参数变更后输出随之改变', () => {
    const baseHtml = '<h1>主标题</h1><h2>次标题</h2><p><em>斜</em><strong>粗</strong></p><p><a href="https://example.com/a">参考链接</a></p><hr>';
    const atx = convert(baseHtml, { headingStyle: 'atx' }).markdown;
    const setext = convert(baseHtml, { headingStyle: 'setext' }).markdown;
    expect(atx).toContain('# 主标题');
    expect(setext).toContain('主标题\n===');
    expect(setext).toContain('次标题\n---');

    const ulStar = convert('<ul><li>甲</li></ul>', { bulletListMarker: '*' }).markdown;
    expect(ulStar).toMatch(/^\*\s+甲/m);
    const ulPlus = convert('<ul><li>甲</li></ul>', { bulletListMarker: '+' }).markdown;
    expect(ulPlus).toMatch(/^\+\s+甲/m);

    const emStrong = convert('<p><em>斜</em><strong>粗</strong></p>', {
      emDelimiter: '*',
      strongDelimiter: '__',
    }).markdown;
    expect(emStrong).toContain('*斜*');
    expect(emStrong).toContain('__粗__');

    const refFull = convert(baseHtml, { linkStyle: 'referenced', linkReferenceStyle: 'full' }).markdown;
    expect(refFull).toContain('[参考链接][1]');
    expect(refFull).toContain('[1]: https://example.com/a');

    const refShortcut = convert(baseHtml, { linkStyle: 'referenced', linkReferenceStyle: 'shortcut' }).markdown;
    expect(refShortcut).toContain('[参考链接]');
    expect(refShortcut).toContain('[参考链接]: https://example.com/a');

    const hr = convert('<hr>', { hr: '***' }).markdown;
    expect(hr).toContain('***');
  });

  it('P0-4 用例 3：tables=false 时零表格输出，重开后恢复', () => {
    const html = '<table><tr><th>名称</th><th>值</th></tr><tr><td>甲</td><td>1</td></tr></table>';
    const on = convert(html).markdown;
    expect(on).toContain('| 名称 | 值 |');
    expect(on).toContain('| 甲 | 1 |');

    const off = convert(html, { tables: false }).markdown;
    expect(off).not.toContain('<table');
    expect(off).not.toMatch(/^\s*\|.*\|\s*$/m);
    expect(off).not.toMatch(/\|[\s:-]+\|/);
    expect(off).toContain('甲');
    expect(off).toContain('名称');

    // tables=false 时复杂表同样不输出 HTML table 标签
    const complexOff = convert('<table><tr><td><pre>code line</pre></td></tr></table>', { tables: false }).markdown;
    expect(complexOff).not.toContain('<table');
  });

  it('P0-4 用例 5 与围栏安全：竖线代码不被表格转义，indented 四空格，内嵌三反引号用四反引号围栏，非法语言过滤', () => {
    const py = '<pre><code data-code-lang="python">def f():\n    return a | b</code></pre>';
    const fenced = convert(py).markdown;
    expect(fenced).toContain('```python\ndef f():\n    return a | b\n```');
    expect(fenced).not.toContain('\\|');

    const indented = convert(py, { codeBlockStyle: 'indented' }).markdown;
    expect(indented).not.toContain('```');
    expect(indented).not.toContain('python');
    expect(indented).toContain('    def f():\n        return a | b');

    const withBackticks = '<pre><code data-code-lang="markdown">示例围栏：\n```js\nconsole.log(1)\n```\n结束</code></pre>';
    const btMd = convert(withBackticks).markdown;
    expect(btMd).toContain('````markdown\n');
    expect(btMd).toMatch(/\n````(?:\n|$)/);
    expect(btMd).toContain('```js\nconsole.log(1)\n```');

    // 首行前导空格保留
    const leadSpace = convert('<pre><code data-code-lang="python">  indented_first()\n  next()</code></pre>').markdown;
    expect(leadSpace).toContain('```python\n  indented_first()\n  next()\n```');

    // 非法语言标签不注入围栏行
    const evilLang = '<pre><code data-code-lang="py` \nalert(1)">x = 1</code></pre>';
    const evilMd = convert(evilLang).markdown;
    expect(evilMd).toContain('```\nx = 1\n```');
    expect(evilMd).not.toContain('py`');

    // smartCodeBlock=false 时不注册 w2mPre，仍不抛错
    const smartOff = convert(py, { smartCodeBlock: false }).markdown;
    expect(smartOff).toContain('def f():');
    expect(smartOff).not.toContain('```python');
  });

  it('P0-4 用例 6：公式行内/块级与开关降级、单元格换行折叠与单层竖线转义', () => {
    const mathHtml = '<p>能量公式 <span data-w2m-math="inline" data-tex="  E=mc^2  ">E=mc²</span></p><div data-w2m-math="block" data-tex="a^2 +\n  b^2 = c^2">a²+b²=c²</div>';
    const mathMd = convert(mathHtml).markdown;
    expect(mathMd).toContain('$E=mc^2$');
    expect(mathMd).toContain('$$a^2 + b^2 = c^2$$');
    expect(mathMd).not.toContain('E=mc²');

    const mathOff = convert(mathHtml, { keepMathLatex: false }).markdown;
    expect(mathOff).not.toContain('$E=mc^2$');
    expect(mathOff).not.toContain('$$');
    expect(mathOff).toContain('E=mc');

    // 含换行、硬换行、多段落、未转义 |、已转义 \|、字面双反斜杠 \\| 的单元格
    const cellHtml = `<table><thead><tr><th>列1</th><th>列2</th><th>列3</th></tr></thead>
      <tbody><tr>
        <td>第一行<br>第二行 a | b</td>
        <td>已转义 \\| 保留</td>
        <td><p>段落甲</p><p>段落乙</p></td>
      </tr></tbody></table>`;
    const cellMd = convert(cellHtml).markdown;
    expect(cellMd).toContain('a \\| b');
    expect(cellMd).not.toContain('a \\\\| b');
    expect(cellMd).toContain('<br>');
    const matrix = readTableMatrix(parseRendered(cellMd));
    expect(matrix).toHaveLength(2);
    expect(matrix[0]).toEqual(['列1', '列2', '列3']);
    expect(matrix[1]).toHaveLength(3);
    // DOM 回读文本逐字还原原始网页文本（含原始反斜杠竖线 \| 与竖线 |），列数不增不减
    expect(matrix[1][0]).toBe('第一行第二行 a | b');
    expect(matrix[1][1]).toBe('已转义 \\| 保留');
    expect(matrix[1][2]).toContain('段落甲');
    expect(matrix[1][2]).toContain('段落乙');

    // tableSafety=false 回落 GFM 原生行为（原生不转义单元格内 |）
    const unsafeMd = convert('<table><tr><th>H</th></tr><tr><td>a | b</td></tr></table>', { tableSafety: false }).markdown;
    expect(unsafeMd).toContain('a | b');
    expect(unsafeMd).not.toContain('a \\| b');
  });

  it('Bug-020 表格单元格块级包装首尾不产生多余 <br> 空行且内部换行保留', () => {
    const md = convert(
      `<table><thead><tr><th><section>列名</section></th><th>多行</th></tr></thead><tbody><tr><td><section><span>升级到哪个版本</span></section></td><td><section>第一行</section><section>第二行</section></td></tr></tbody></table>`,
    ).markdown;
    const doc = parseRendered(md);
    const cells = Array.from(doc.querySelectorAll('th, td')) as HTMLTableCellElement[];
    expect(cells.length).toBe(4);
    for (const c of cells) {
      const html = (c.innerHTML || '').trim();
      expect(/^<br\s*\/?>/i.test(html)).toBe(false);
      expect(/<br\s*\/?>$/i.test(html)).toBe(false);
    }
    expect(cells[0].textContent?.trim()).toBe('列名');
    expect(cells[2].textContent?.trim()).toBe('升级到哪个版本');
    expect(cells[3].textContent?.replace(/\s+/g, '')).toBe('第一行第二行');
    expect(md).toContain('第一行<br>第二行');
  });

  it('删除线/图片/空链接开关行为与含图片空链接保护', () => {
    const strikeOff = convert('<del>保留纯文本</del>', { strikethrough: false }).markdown;
    expect(strikeOff).not.toContain('~~');
    expect(strikeOff).toContain('保留纯文本');

    const imgHtml = '<p>前文 <img src="https://example.com/a.png" alt="示意图"> 后文</p>';
    expect(convert(imgHtml).markdown).toContain('![示意图](https://example.com/a.png)');
    const noImg = convert(imgHtml, { keepImages: false }).markdown;
    expect(noImg).not.toContain('![');
    expect(noImg).toContain('前文');
    expect(noImg).toContain('后文');

    const linksHtml = `<p>
      <a href="#">空锚点文字</a> ｜
      <a href="">空href文字</a> ｜
      <a>无href文字</a> ｜
      <a href="https://example.com/post#section">有效锚点</a> ｜
      <a href="https://example.com/real">真实链接</a>
    </p>`;
    const cleaned = convert(linksHtml).markdown;
    expect(cleaned).toContain('空锚点文字');
    expect(cleaned).toContain('空href文字');
    expect(cleaned).toContain('无href文字');
    expect(cleaned).not.toContain('(#)');
    expect(cleaned).not.toContain('()');
    expect(cleaned).toContain('[有效锚点](https://example.com/post#section)');
    expect(cleaned).toContain('[真实链接](https://example.com/real)');

    const linksKept = convert(linksHtml, { removeEmptyLinks: false }).markdown;
    expect(linksKept).toContain('[空锚点文字](#)');

    // 含图片的 <a href="#"> 不剥图片本身（防止误删图片语法）
    const imgInEmptyA = convert('<a href="#"><img src="https://example.com/pic.png" alt="图标图"></a>').markdown;
    expect(imgInEmptyA).toContain('![图标图](https://example.com/pic.png)');
  });

  it('I2 互斥：普通表管道回读行列矩阵正确、空白文本节点不影响首格管道、align 分隔符正确', () => {
    const html = `<table>
      <tr>
        <th align="left">左列</th>
        <th align="center">中列</th>
        <th align="right">右列</th>
        <th>默认列</th>
      </tr>
      <tr>
        <td>A1</td>
        <td>B1</td>
        <td>C1</td>
        <td>D1</td>
      </tr>
      <tr>
        <td>A2</td>
        <td>B2</td>
        <td>C2</td>
        <td>D2</td>
      </tr>
    </table>`;
    const md = convert(html).markdown;
    expect(md).toContain('| 左列 | 中列 | 右列 | 默认列 |');
    expect(md).toMatch(/\|\s*:--\s*\|\s*:-:\s*\|\s*--:\s*\|\s*---\s*\|/);
    const matrix = readTableMatrix(parseRendered(md));
    expect(matrix).toEqual([
      ['左列', '中列', '右列', '默认列'],
      ['A1', 'B1', 'C1', 'D1'],
      ['A2', 'B2', 'C2', 'D2'],
    ]);
  });

  it('I2 复杂表 HTML 互斥回退：含 pre、colspan、rowspan 与嵌套表保留 HTML，回读后 pre 逐字相等', () => {
    const preCode = 'if a | b:\n    print("x | y")\n\nnext_line()';
    const preTable = `<table><thead><tr><th>名称</th><th>代码</th></tr></thead><tbody><tr><td>示例</td><td><pre><code>${preCode.replace(/</g, '&lt;')}</code></pre></td></tr></tbody></table>`;
    const preMd = convert(preTable).markdown;
    expect(preMd).toContain('<table>');
    expect(preMd).not.toContain('| 名称 | 代码 |');
    const preDoc = parseRendered(preMd);
    expect(preDoc.querySelectorAll('table')).toHaveLength(1);
    const preEl = preDoc.querySelector('td pre');
    expect(preEl?.textContent).toBe(preCode);
    expect(preDoc.querySelector('table p')).toBeNull(); // 代码内空行不得触发 html_block 截断插入 <p>

    const colspanMd = convert('<table><tr><th>标题</th></tr><tr><td colspan="2">合并两列</td></tr></table>').markdown;
    expect(colspanMd).toContain('<table>');
    expect(parseRendered(colspanMd).querySelector('td[colspan="2"]')?.textContent).toBe('合并两列');

    const rowspanMd = convert('<table><tr><th>A</th><th>B</th></tr><tr><td rowspan="3">跨三行</td><td>1</td></tr></table>').markdown;
    expect(parseRendered(rowspanMd).querySelector('td[rowspan="3"]')?.textContent).toBe('跨三行');

    const nestedHtml = '<table><tr><th>外层</th></tr><tr><td><table><tr><td>内层单元格</td></tr></table></td></tr></table>';
    const nestedMd = convert(nestedHtml).markdown;
    const nestedDoc = parseRendered(nestedMd);
    expect(nestedDoc.querySelectorAll('table').length).toBe(2);
    expect(nestedDoc.body?.textContent).toContain('内层单元格');
  });

  it('无 th 表头的普通表不匹配 w2mTable，落入 GFM keep 回退输出 HTML table 且可回读', () => {
    const html = '<table><tbody><tr><td>第一列甲</td><td>第二列乙</td></tr><tr><td>甲2</td><td>乙2</td></tr></tbody></table>';
    const md = convert(html).markdown;
    expect(md).toContain('<table');
    expect(md).not.toMatch(/\|\s*-{3,}/);
    const matrix = readTableMatrix(parseRendered(md));
    expect(matrix).toEqual([
      ['第一列甲', '第二列乙'],
      ['甲2', '乙2'],
    ]);
  });

  it('待验证线索闭环：linkStyle=referenced + 含链接复杂表时引用定义不插入 HTML table 内部且可回读', () => {
    const html = `<p>前文引用 <a href="https://example.com/ref1">外部资料一</a>。</p>
      <table><tr><td><pre>code</pre> <a href="https://example.com/in-table">表内原生链接</a></td></tr></table>
      <p>后文引用 <a href="https://example.com/ref2">外部资料二</a>。</p>`;
    const md = convert(html, { linkStyle: 'referenced', linkReferenceStyle: 'full' }).markdown;
    expect(md).toContain('<table>');
    const tableStart = md.indexOf('<table>');
    const tableEnd = md.indexOf('</table>');
    expect(tableStart).toBeGreaterThanOrEqual(0);
    expect(tableEnd).toBeGreaterThan(tableStart);
    const insideTable = md.slice(tableStart, tableEnd + '</table>'.length);
    expect(insideTable).not.toMatch(/\[\d+\]:\s+https?:/);
    expect(md).toContain('[1]: https://example.com/ref1');
    expect(md).toMatch(/\[\d+\]: https:\/\/example\.com\/ref2/);
    // 表内原生链接定义可能在文档末尾产生未引用定义，但绝不出现在 <table> 内部，且渲染 HTML 不泄漏定义文本
    const ref2DefIdx = md.search(/\[\d+\]: https:\/\/example\.com\/ref2/);
    expect(ref2DefIdx).toBeGreaterThan(tableEnd);
    expect(mdReader.render(md)).not.toContain(']: https://example.com');

    const doc = parseRendered(md);
    const hrefs = Array.from(doc.querySelectorAll('a')).map((a) => a.getAttribute('href'));
    expect(hrefs).toContain('https://example.com/ref1');
    expect(hrefs).toContain('https://example.com/ref2');
    expect(hrefs).toContain('https://example.com/in-table');
    expect(doc.querySelector('table pre')?.textContent).toBe('code');
  });

  it('多次实例化无规则污染且生产模块单向依赖静态扫描通过', () => {
    const sample = '<table><tr><th>H</th></tr><tr><td>单元格</td></tr></table><p><del>删除</del> <img src="https://example.com/i.png" alt="图"></p>';
    const first = convert(sample, { tables: false, strikethrough: false, keepImages: false, taskListItems: false }).markdown;
    expect(first).not.toContain('~~');
    expect(first).not.toContain('![');

    const second = convert(sample).markdown;
    expect(second).toContain('| H |');
    expect(second).toContain('~~删除~~');
    expect(second).toContain('![图](https://example.com/i.png)');

    // 直接使用工厂实例亦互不污染
    const tdA = createTurndownService(makeSettings({ strikethrough: false }));
    const tdB = createTurndownService(makeSettings({ strikethrough: true }));
    expect(tdA.turndown('<del>x</del>')).not.toContain('~~');
    expect(tdB.turndown('<del>x</del>')).toContain('~~x~~');

    const prodFiles = ['factory.ts', 'rules/tableRules.ts', 'rules/codeRule.ts', 'rules/textRules.ts'];
    for (const rel of prodFiles) {
      const rawSrc = readFileSync(join(process.cwd(), 'src', 'core', 'turndown', rel), 'utf8');
      const src = rawSrc.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');
      expect(src).not.toMatch(/from\s+['"]react/);
      expect(src).not.toMatch(/from\s+['"]react-dom/);
      expect(src).not.toMatch(/from\s+['"]markdown-it/);
      expect(src).not.toMatch(/from\s+['"]jsdom/);
      expect(src).not.toContain('core/pipeline');
      expect(src).not.toContain('core/export');
      if (rel !== 'factory.ts') expect(src).not.toContain('turndown-plugin-gfm');
    }
    const factorySrc = readFileSync(join(process.cwd(), 'src', 'core', 'turndown', 'factory.ts'), 'utf8');
    expect(factorySrc).toContain("import { tables, taskListItems } from 'turndown-plugin-gfm'");
    expect(factorySrc).not.toContain('strikethrough }');
    expect(factorySrc).not.toContain('.use(gfm)');
  });
});
