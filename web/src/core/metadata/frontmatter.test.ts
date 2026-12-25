// @vitest-environment jsdom
import { describe, expect, it } from 'vitest';
import { SourceMetaSchema } from '../../types/models';
import { extractSourceMeta, getLocalDateString } from './sourceMeta';
import { buildMetadataBlock, replaceMetadataBlock, stripFrontmatter } from './frontmatter';

describe('T-015 SourceMeta 真实元数据与出处块格式（P0-7 用例 7/8）', () => {
  it('P0-7 用例 7：仅有 title 与来源 URL 时 author/published 为 null 且不写入 YAML/引用块，created 为本地当天日期', () => {
    const today = getLocalDateString();
    const meta = extractSourceMeta({
      title: '真实文章标题',
      inputUrl: 'https://example.com/p',
      author: null,
      published: null,
      fileName: null,
    });
    expect(SourceMetaSchema.safeParse(meta).success).toBe(true);
    expect(meta.title).toBe('真实文章标题');
    expect(meta.source).toBe('https://example.com/p');
    expect(meta.author).toBeNull();
    expect(meta.published).toBeNull();
    expect(meta.created).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    expect(meta.created).toBe(today);

    const fm = buildMetadataBlock(meta, 'frontmatter');
    expect(fm.startsWith('---\n')).toBe(true);
    expect(fm.endsWith('---\n\n')).toBe(true);
    expect(fm).not.toContain('\r');
    expect(fm).toContain('title: "真实文章标题"');
    expect(fm).toContain('source: "https://example.com/p"');
    expect(fm).toContain(`created: "${today}"`);
    expect(fm).not.toMatch(/^author:/m);
    expect(fm).not.toMatch(/^published:/m);

    // 往返 YAML 解析验证键集合恰好 3 个非空键
    const parsed = stripFrontmatter(fm + '# 正文');
    expect(Object.keys(parsed.data || {}).sort()).toEqual(['created', 'source', 'title']);
    expect(parsed.body).toBe('# 正文');

    const quote = buildMetadataBlock(meta, 'quote');
    expect(quote).toBe(`> 原文：[真实文章标题](https://example.com/p) ｜ 抓取日期：${today}\n\n`);
    expect(buildMetadataBlock(meta, 'none')).toBe('');
  });

  it('title 回退链严格按 article.title → sourceDoc.title → 首个 h1 → fileName 去扩展名 → web2md，不编造字段', () => {
    const fromH1 = extractSourceMeta({ title: '', docTitle: '   ', firstH1Text: '页面一级标题', fileName: 'a.html' });
    expect(fromH1.title).toBe('页面一级标题');
    expect(fromH1.source).toBeNull();
    expect(fromH1.author).toBeNull();
    expect(fromH1.published).toBeNull();

    const fromFile = extractSourceMeta({ title: null, docTitle: null, firstH1Text: '', fileName: '目录/我的文章.html' });
    expect(fromFile.title).toBe('我的文章');

    const fallback = extractSourceMeta({});
    expect(fallback.title).toBe('web2md');

    // 非法 source URL（javascript/file/userinfo）一律为 null
    const badUrls = extractSourceMeta({ inputUrl: 'javascript:alert(1)', baseUrl: 'file:///C:/a.html', canonical: 'https://u:p@x.com' });
    expect(badUrls.source).toBeNull();
  });

  it('HTML meta 提取：meta[name=author]、article:published_time 或 time[datetime] 真实提取，绝不拿 created 冒充 published', () => {
    const html = `<html><head><title>网页原标题</title><meta name="author" content="陈作者"><meta property="article:published_time" content="2026-11-20T10:30:00+08:00"></head><body><h1>正文H1</h1></body></html>`;
    const meta = extractSourceMeta({ html, inputUrl: 'https://blog.example.com/p/1' });
    expect(meta.title).toBe('网页原标题');
    expect(meta.author).toBe('陈作者');
    expect(meta.published).toBe('2026-11-20T10:30:00+08:00');
    expect(meta.source).toBe('https://blog.example.com/p/1');

    // time[datetime] 兜底与 createdDate 固定（跨午夜不跳变）
    const html2 = `<html><body><article><h1>时间元素测试</h1><time datetime="2026-12-01">12月1日</time></article></body></html>`;
    const meta2 = extractSourceMeta({ html: html2, inputUrl: 'https://blog.example.com/2', createdDate: '2026-12-24' });
    expect(meta2.title).toBe('时间元素测试');
    expect(meta2.published).toBe('2026-12-01');
    expect(meta2.created).toBe('2026-12-24');
    expect(meta2.author).toBeNull();

    // 无发布声明时 published 严格 null
    const meta3 = extractSourceMeta({ title: '无时间文章', inputUrl: 'https://example.com/3' });
    expect(meta3.published).toBeNull();
  });

  it('P0-7 用例 8：三档出处块切换只精准替换 [0, metadataLength) 区间，手改正文逐字节保留且 oldLength 夹紧', () => {
    const meta = extractSourceMeta({
      title: '测试出处切换',
      inputUrl: 'https://example.com/switch',
      html: '<meta name="author" content="王小明">',
    });
    const body = '# 测试出处切换\n\n用户手动修改的第一句话（加粗 **重要**）。\n\n第二段手改内容与链接 [链接](https://other.example)。\n';

    const fm = buildMetadataBlock(meta, 'frontmatter');
    let current = fm + body;
    let len = fm.length;

    const toQuote = buildMetadataBlock(meta, 'quote');
    const step1 = replaceMetadataBlock(current, len, toQuote);
    expect(step1.markdown.slice(step1.metadataLength)).toBe(body);
    expect(step1.markdown).toBe(toQuote + body);
    current = step1.markdown;
    len = step1.metadataLength;

    const toNone = buildMetadataBlock(meta, 'none');
    const step2 = replaceMetadataBlock(current, len, toNone);
    expect(step2.markdown).toBe(body);
    expect(step2.metadataLength).toBe(0);
    current = step2.markdown;
    len = step2.metadataLength;

    // 再次加回 frontmatter，区间外正文完全不变
    const backToFm = replaceMetadataBlock(current, len, fm);
    expect(backToFm.markdown.slice(backToFm.metadataLength)).toBe(body);

    // oldLength 越界夹紧测试
    expect(replaceMetadataBlock('abcd', 999, 'X')).toEqual({ markdown: 'X', metadataLength: 1 });
    expect(replaceMetadataBlock('abcd', -5, 'Y')).toEqual({ markdown: 'Yabcd', metadataLength: 1 });

    // 含特殊字符标题的 quote 不破坏链接括号
    const bracketMeta = { ...meta, title: '带 [方括号] 的标题' };
    const bq = buildMetadataBlock(bracketMeta, 'quote');
    expect(bq).not.toContain('[]()');
    expect(bq).toContain('\\[方括号\\]');
  });
});
