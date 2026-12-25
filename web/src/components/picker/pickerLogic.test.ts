// @vitest-environment jsdom
import { describe, expect, it } from 'vitest';
import { adjustCandidate, buildUniqueSelector, computeOverlayRects, promoteToBlockCandidate } from './pickerLogic';

function makeDoc(html: string): Document {
  return new DOMParser().parseFromString(`<!DOCTYPE html><html><body>${html}</body></html>`, 'text/html');
}

describe('T-031 pickerLogic 选择器唯一性与粒度栈纯函数', () => {
  it('重复类、状态类与哈希类下生成严格唯一命中选择器，非裸 div/p 单标签，优先唯一 #id 与父 #id 锚点', () => {
    const doc = makeDoc(`
      <div id="wrap">
        <div class="card active css-8f7a2b1c">
          <p class="text open"><span data-w2m-uid="11">第一段</span></p>
        </div>
        <div class="card selected ab12cd34ef56">
          <p class="text"><span data-w2m-uid="12">第二段</span></p>
          <div><p>嵌套重复段落</p></div>
        </div>
        <article id="main-post" class="post selected open">
          <section class="body-block"><div><span>深层行内碎片</span></div></section>
        </article>
        <p>孤立全局 p 标签</p>
      </div>
    `);
    const body = doc.body;

    const span2 = doc.querySelector('[data-w2m-uid="12"]')!;
    const sel2 = buildUniqueSelector(doc, span2, body);
    const m2 = body.querySelectorAll(sel2);
    expect(m2.length).toBe(1);
    expect(m2[0]).toBe(span2);
    expect(sel2).not.toMatch(/^(div|p|span)$/);
    expect(sel2.includes('active')).toBe(false);
    expect(sel2.includes('selected')).toBe(false);
    expect(sel2.includes('open')).toBe(false);
    expect(sel2).not.toContain('css-8f7a2b1c');

    // 遍历文档所有元素（除 html/head/script 外）验证全部唯一命中且不裸标签
    const allTargets = Array.from(doc.body.querySelectorAll('div, p, span, article, section'));
    for (const t of allTargets) {
      const s = buildUniqueSelector(doc, t, body);
      expect(s).not.toMatch(/^(div|p|span)$/);
      const found = body.querySelectorAll(s);
      expect(found.length, `selector ${s} matched ${found.length}`).toBe(1);
      expect(found[0]).toBe(t);
    }

    const article = doc.querySelector('#main-post')!;
    expect(buildUniqueSelector(doc, article, body)).toBe('#main-post');

    // 深层片段提升到块级且不选 span/html
    const deepSpan = article.querySelector('section span')!;
    const promoted = promoteToBlockCandidate(deepSpan, body);
    expect(promoted).not.toBeNull();
    expect(['SECTION', 'DIV', 'P', 'ARTICLE']).toContain(promoted!.tagName);

    // uid 批量矩形
    const rects = computeOverlayRects(doc, ['11', '999'], { left: 100, top: 200 });
    expect(rects.length).toBe(1);
    expect(rects[0].uid).toBe('11');
    expect(rects[0].left).toBe(100);
    expect(rects[0].top).toBe(200);
  });

  it('↑ 连续扩大上限 body 永不选 html 且入 history，↓ 依 history 回退到原子级、空栈保持不动', () => {
    const doc = makeDoc('<main class="l1"><div class="l2"><section class="l3"><p class="p1"><span>字</span></p></section></div></main>');
    const body = doc.body;
    const startSpan = doc.querySelector('span')!;
    const history: Element[] = [];

    let current: Element = startSpan;
    for (let i = 0; i < 10; i++) {
      current = adjustCandidate(current, 'up', history, body);
      expect(current.tagName.toUpperCase()).not.toBe('HTML');
      expect(current.tagName.toUpperCase()).toBeTruthy();
    }
    expect(current.tagName.toUpperCase()).toBe('BODY');
    // body 上限后继续按 up 不压栈不越界
    const histLenAtBody = history.length;
    current = adjustCandidate(current, 'up', history, body);
    expect(current.tagName.toUpperCase()).toBe('BODY');
    expect(history.length).toBe(histLenAtBody);
    expect(history.some((el) => el.tagName === 'HTML')).toBe(false);

    for (let i = 0; i < 10; i++) {
      current = adjustCandidate(current, 'down', history, body);
      expect(current.tagName.toUpperCase()).not.toBe('HTML');
    }
    expect(history.length).toBe(0);
    expect(current).toBe(startSpan);

    // 栈空再按 down 保持当前
    const stay = adjustCandidate(startSpan, 'down', history, body);
    expect(stay).toBe(startSpan);
  });
});
