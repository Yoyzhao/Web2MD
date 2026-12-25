// @vitest-environment jsdom
import MarkdownIt from 'markdown-it';
import { describe, expect, it } from 'vitest';
import { convertHtmlToMarkdown } from './factory';
import { createDefaultSettings } from '../constants';

const mdIt = new MarkdownIt({ html: true, linkify: true });

function renderBody(markdown: string): HTMLElement {
  return new DOMParser().parseFromString(mdIt.render(markdown), 'text/html').body;
}

describe('Bug-021 / Bug-022 行内 code 内嵌加粗与 CJK 标点边界粗体渲染保真', () => {
  it('Bug-021：行内 code 内嵌 b/strong 不输出反引号包裹的 **，渲染文本不含字面星号', () => {
    const html =
      '<ul><li><p><b>Q：</b><code><b>robotCode</b><span><svg width="16"></svg></span></code><b>和</b>' +
      '<code><b>template_id</b></code><b>的获取方式是什么？</b></p></li></ul>';
    const md = convertHtmlToMarkdown(html, createDefaultSettings()).markdown;
    expect(md).toContain('`robotCode`');
    expect(md).toContain('`template_id`');
    const body = renderBody(md);
    expect(body.textContent || '').not.toContain('**');
    const codes = Array.from(body.querySelectorAll('code'));
    expect(codes.length).toBeGreaterThanOrEqual(2);
    for (const c of codes) {
      expect(c.textContent || '').not.toContain('**');
    }
    expect(codes.some((c) => (c.textContent || '').trim() === 'robotCode')).toBe(true);
    expect(codes.some((c) => (c.textContent || '').trim() === 'template_id')).toBe(true);
    expect(body.textContent || '').toContain('Q：robotCode和template_id的获取方式是什么？');
  });

  it('Bug-022：strong 内以全角标点结尾且紧邻后文汉字时渲染仍闭合为 strong 而无字面 **', () => {
    const html =
      '<div><p><strong>备注：</strong>为了更容易理解下面的内容，请阅读说明。</p>' +
      '<p>有时被称为<strong>可替换元素（replaced elements）</strong>。结尾正常。</p>' +
      '<p>包含<strong>内部（含标点）：</strong><code>code</code>衔接文本。</p></div>';
    const md = convertHtmlToMarkdown(html, createDefaultSettings()).markdown;
    const body = renderBody(md);
    const nonCodeClone = body.cloneNode(true) as HTMLElement;
    nonCodeClone.querySelectorAll('pre, code').forEach((n) => n.remove());
    expect(nonCodeClone.textContent || '').not.toContain('**');
    expect(body.querySelectorAll('strong').length).toBe(3);
    expect(body.textContent || '').toContain('备注：为了更容易理解');
    expect(body.textContent || '').toContain('可替换元素（replaced elements）。');
  });

  it('普通无边界问题的粗体仍输出纯 Markdown 定界符而非 HTML', () => {
    const md = convertHtmlToMarkdown('<p>这是 <strong>普通加粗</strong> 文本。</p>', createDefaultSettings()).markdown;
    expect(md).toContain('**普通加粗**');
    expect(md).not.toContain('<strong>');
  });
});
