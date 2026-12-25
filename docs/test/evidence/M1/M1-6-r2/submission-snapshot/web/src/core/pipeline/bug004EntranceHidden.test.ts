// @vitest-environment jsdom
import { describe, expect, it } from 'vitest';
import { runPipeline } from './index';
import { createMemoryDomHost } from '../domHost';
import { createBrowserStyleProbe, type StyleProbe } from '../styleProbe';
import { createDefaultSettings } from '../constants';
import { buildPreviewSrcdoc } from '../render/previewDoc';
import type { ContentMode } from '../../types/models';

const PARA_1 =
  '正文第一段落核心哨兵：通过将 vllm-ascend 升级到 v0.35.0rc1 并开启图捕获与异步调度，单流 decode 在 4k、128k 与 512k 上下文下吞吐提升显著，延迟持续下降。';
const PARA_2 =
  '正文第二段落核心哨兵：在双机与单机对比测试中，W4A8 量化方案配合 HCCL 环境变量调优后，8 并发吞吐从 262.6 tok/s 提升至 518.3 tok/s，接近翻倍。';
const PARA_3 =
  '正文第三段落核心哨兵：最终配置明确了哪些开关必须开启、哪些开关存在精度风险不能直接启用，读者可以直接复制启动脚本并在昇腾机器上复现基准数据。';
const TABLE_CELL_SENTINEL = 'TABLE_DECISION_CELL_512k_提升66%';

function buildWechatLikeHtml(): string {
  return `<!DOCTYPE html><html><head><meta charset="utf-8"><title></title></head>
<body id="activity-detail">
  <h1 class="rich_media_title" id="activity-name">DeepSeek 昇腾调优：单流 decode 提升实测</h1>
  <div id="meta_content"><span id="js_name">模型实验室</span></div>
  <div style="position: fixed; bottom: 0; left: 0; z-index: 10; background: #fff;">
    <pre>在小说阅读器读本章 去阅读</pre>
  </div>
  <div class="rich_media_content" id="js_content" style="visibility: hidden; opacity: 0; ">
    <section><p>${PARA_1}</p></section>
    <section><p>${PARA_2}</p></section>
    <section><p>${PARA_3}</p></section>
    <section><table><tbody><tr><td>测试场景</td><td>${TABLE_CELL_SENTINEL}</td></tr><tr><td>256-token 延迟</td><td>5.12s 降至 2.99s（降低 42%）</td></tr></tbody></table></section>
  </div>
  <div id="real-hidden-display" style="display: none;"><p>DISPLAY_NONE_AD_SENTINEL_不应出现</p></div>
  <div id="real-hidden-both" style="visibility: hidden; display: none;"><p>BOTH_HIDDEN_SENTINEL_不应出现</p></div>
  <div id="real-hidden-attr" hidden><p>HTML_HIDDEN_ATTR_SENTINEL_不应出现</p></div>
  <div id="aria-hidden-box" aria-hidden="true" style="visibility: hidden;"><p>ARIA_HIDDEN 不改写内联样式哨兵</p></div>
  <div id="pure-opacity-box" style="opacity: 0;"><p>纯透明无visibility块文本保持不强制改透明</p></div>
</body></html>`;
}

/**
 * jsdom 的 getComputedStyle 对 visibility 继承未返回父级 hidden；本探针叠加 CSS 规范继承规则模拟真实 Chrome 计算样式。
 */
function makeInheritingStyleProbe(): StyleProbe {
  const base = createBrowserStyleProbe(window);
  return {
    captureBatch(els, doc) {
      const map = base.captureBatch(els, doc);
      for (const el of els) {
        const cur = map.get(el);
        if (!cur) continue;
        let vis = cur.visibility;
        let p: Element | null = el;
        while (p) {
          if (p.hasAttribute('hidden')) {
            vis = 'hidden';
            break;
          }
          const inline = (p.getAttribute('style') || '').replace(/\s+/g, '').toLowerCase();
          const m = inline.match(/visibility:([^;]+)/);
          if (m) {
            if (m[1] === 'hidden') {
              vis = 'hidden';
              break;
            }
            if (m[1] === 'visible') break;
          }
          p = p.parentElement;
        }
        map.set(el, { ...cur, visibility: vis });
      }
      return map;
    },
  };
}

function runWithBrowserProbe(html: string, mode: ContentMode) {
  const doc = document.implementation.createHTMLDocument('host');
  const domHost = createMemoryDomHost(doc);
  return runPipeline(
    {
      html,
      baseUrl: 'https://mp.weixin.qq.com/s/test-bug004',
      inputUrl: 'https://mp.weixin.qq.com/s/test-bug004',
      settings: { ...createDefaultSettings(), contentMode: mode },
    },
    {
      domHost,
      styleProbe: makeInheritingStyleProbe(),
    },
  );
}

describe('Bug-004 内联 JS 入场占位隐藏（visibility:hidden / opacity:0）正文揭示与真实隐藏保护', () => {
  it('smart 模式不被小说阅读器 <pre> 浮层误导：保留正文全部段落与表格，且真实隐藏块仍被清理', async () => {
    const out = await runWithBrowserProbe(buildWechatLikeHtml(), 'smart');
    expect(out.convertedSourceHtml).toContain('正文第一段落核心哨兵');
    expect(out.convertedSourceHtml).toContain('正文第二段落核心哨兵');
    expect(out.convertedSourceHtml).toContain('正文第三段落核心哨兵');
    expect(out.convertedSourceHtml).toContain(TABLE_CELL_SENTINEL);
    expect(out.sourceCounts.textChars).toBeGreaterThanOrEqual(250);
    expect(out.sourceCounts.tables).toBeGreaterThanOrEqual(1);
    expect(out.convertedSourceHtml).not.toContain('在小说阅读器读本章');

    for (const bad of [
      'DISPLAY_NONE_AD_SENTINEL_不应出现',
      'BOTH_HIDDEN_SENTINEL_不应出现',
      'HTML_HIDDEN_ATTR_SENTINEL_不应出现',
    ]) {
      expect(out.convertedSourceHtml).not.toContain(bad);
    }
  });

  it.each(['denoised-full', 'raw-full'] as const)(
    '%s 模式不被父容器计算样式 visibility:hidden 继承误导删除整棵正文',
    async (mode) => {
      const out = await runWithBrowserProbe(buildWechatLikeHtml(), mode);
      expect(out.convertedSourceHtml).toContain('正文第一段落核心哨兵');
      expect(out.convertedSourceHtml).toContain('正文第二段落核心哨兵');
      expect(out.convertedSourceHtml).toContain('正文第三段落核心哨兵');
      expect(out.convertedSourceHtml).toContain(TABLE_CELL_SENTINEL);

      for (const bad of [
        'DISPLAY_NONE_AD_SENTINEL_不应出现',
        'BOTH_HIDDEN_SENTINEL_不应出现',
        'HTML_HIDDEN_ATTR_SENTINEL_不应出现',
      ]) {
        expect(out.convertedSourceHtml).not.toContain(bad);
      }
    },
  );

  it('纯 opacity:0（无 visibility:hidden）与 aria-hidden 元素的内联样式不被改写', () => {
    const srcdoc = buildPreviewSrcdoc(buildWechatLikeHtml(), {
      baseUrl: 'https://mp.weixin.qq.com/s/test-bug004',
      keepUids: true,
    });
    const doc = new DOMParser().parseFromString(srcdoc, 'text/html');
    const pureOp = doc.getElementById('pure-opacity-box');
    expect(pureOp).not.toBeNull();
    expect(pureOp!.style.opacity).toBe('0');

    const ariaBox = doc.getElementById('aria-hidden-box');
    expect(ariaBox).not.toBeNull();
    expect(ariaBox!.style.visibility).toBe('hidden');
  });

  it('buildPreviewSrcdoc 左栏预览副本揭示内联占位隐藏正文，同时保留 display:none 隐藏块', () => {
    const srcdoc = buildPreviewSrcdoc(buildWechatLikeHtml(), {
      baseUrl: 'https://mp.weixin.qq.com/s/test-bug004',
      keepUids: true,
    });
    const doc = new DOMParser().parseFromString(srcdoc, 'text/html');
    const jc = doc.getElementById('js_content');
    expect(jc).not.toBeNull();
    expect(jc!.style.visibility).not.toBe('hidden');
    expect(jc!.style.opacity).not.toBe('0');
    expect(jc!.textContent).toContain('正文第一段落核心哨兵');

    const dispNone = doc.getElementById('real-hidden-display');
    expect(dispNone).not.toBeNull();
    expect(dispNone!.style.display).toBe('none');

    const bothHidden = doc.getElementById('real-hidden-both');
    expect(bothHidden).not.toBeNull();
    expect(bothHidden!.style.display).toBe('none');
  });
});
