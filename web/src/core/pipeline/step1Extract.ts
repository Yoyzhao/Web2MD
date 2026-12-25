import { MEDIA_HOST_ALLOWLIST, UID_ATTR } from '../constants';
import { isTexScript } from './securityHtml';
import { tryNormalizeHttpUrl } from './step0Base';
import type { PipelineContext } from './types';

export function isMediaHostAllowed(hostname: string): boolean {
  const host = hostname.trim().toLowerCase().replace(/\.$/, '');
  if (!host) return false;
  return MEDIA_HOST_ALLOWLIST.some((domain) => host === domain || host.endsWith('.' + domain));
}

function makeMathNode(ctx: PipelineContext, tex: string, mode: 'inline' | 'block'): Element {
  const cleanTex = tex.trim();
  const doc = ctx.workDoc;
  const node = doc.createElement(mode === 'block' ? 'div' : 'span');
  node.setAttribute('data-w2m-math', mode);
  node.setAttribute('data-tex', cleanTex);
  node.textContent = cleanTex;
  return node;
}

function extractMath(ctx: PipelineContext): void {
  const doc = ctx.workDoc;
  const keep = ctx.settings.keepMathLatex;

  // 先处理块级 .katex-display 外层容器，避免内层 .katex 被重复替换；回退文本用 tex 不取视觉层。
  for (const disp of Array.from(doc.querySelectorAll('.katex-display'))) {
    if (disp.closest('.katex')) continue;
    const katex = disp.querySelector('.katex') || disp;
    if (keep) {
      const ann = katex.querySelector('annotation[encoding="application/x-tex"]');
      const mathml = katex.querySelector('.katex-mathml');
      const tex = (ann?.textContent || mathml?.textContent || '').trim();
      if (tex) {
        disp.replaceWith(makeMathNode(ctx, tex, 'block'));
        continue;
      }
    }
    disp.querySelectorAll('.katex-html').forEach((el) => el.remove());
  }

  for (const katex of Array.from(doc.querySelectorAll('.katex'))) {
    if (katex.closest('[data-w2m-math]')) continue;
    if (!keep) {
      katex.querySelectorAll('.katex-html').forEach((el) => el.remove());
      continue;
    }
    const ann = katex.querySelector('annotation[encoding="application/x-tex"]');
    const mathml = katex.querySelector('.katex-mathml');
    const tex = (ann?.textContent || mathml?.textContent || '').trim();
    if (!tex) {
      katex.querySelectorAll('.katex-html').forEach((el) => el.remove());
      continue;
    }
    katex.replaceWith(makeMathNode(ctx, tex, 'inline'));
  }

  for (const mjx of Array.from(doc.querySelectorAll('mjx-container'))) {
    if (mjx.closest('[data-w2m-math]')) continue;
    if (!keep) continue;
    const alt = (mjx.getAttribute('alttext') || '').trim();
    const ann = (mjx.querySelector('annotation')?.textContent || '').trim();
    const tex = alt || ann || (mjx.textContent || '').trim();
    const mode = mjx.getAttribute('display') === 'true' ? 'block' : 'inline';
    if (tex) mjx.replaceWith(makeMathNode(ctx, tex, mode));
    else mjx.remove();
  }

  for (const s of Array.from(doc.querySelectorAll('script'))) {
    const mode = isTexScript(s);
    if (mode === null) continue;
    if (!keep) {
      s.remove();
      continue;
    }
    const tex = (s.textContent || '').trim();
    if (!tex) {
      s.remove();
      continue;
    }
    s.replaceWith(makeMathNode(ctx, tex, mode));
  }
}

function buildMediaBlockquote(doc: Document, absUrl: string, isAudio: boolean): Element {
  const bq = doc.createElement('blockquote');
  const p = doc.createElement('p');
  p.appendChild(doc.createTextNode(isAudio ? '[嵌入音频] ' : '[嵌入视频] '));
  const a = doc.createElement('a');
  a.setAttribute('href', absUrl);
  a.textContent = absUrl;
  p.appendChild(a);
  bq.appendChild(p);
  return bq;
}

function extractMedia(ctx: PipelineContext): void {
  const doc = ctx.workDoc;
  const keep = ctx.settings.keepMediaPlaceholders;

  for (const tag of ['video', 'audio'] as const) {
    for (const media of Array.from(doc.querySelectorAll(tag))) {
      const rawSrc = media.getAttribute('src') || media.querySelector('source[src]')?.getAttribute('src') || '';
      const abs = tryNormalizeHttpUrl(rawSrc, ctx.resolvedBaseUrl || undefined);
      if (keep && abs) {
        media.replaceWith(buildMediaBlockquote(doc, abs, tag === 'audio'));
      } else {
        media.remove();
      }
    }
  }

  for (const iframe of Array.from(doc.querySelectorAll('iframe'))) {
    const rawSrc = iframe.getAttribute('src') || '';
    let abs: string | null = tryNormalizeHttpUrl(rawSrc, ctx.resolvedBaseUrl || undefined);
    if (!abs && rawSrc && ctx.resolvedBaseUrl) {
      try {
        const u = new URL(rawSrc, ctx.resolvedBaseUrl);
        if (u.protocol === 'http:' || u.protocol === 'https:') abs = u.href;
      } catch {
        abs = null;
      }
    }
    if (abs) {
      try {
        const u = new URL(abs);
        if (isMediaHostAllowed(u.hostname)) {
          if (keep) iframe.replaceWith(buildMediaBlockquote(doc, abs, false));
          else iframe.remove();
        }
      } catch {
        // 非白名单 iframe 留给 Step 2 统一计数并移除。
      }
    }
  }
}

function snapshotTabs(ctx: PipelineContext): void {
  const doc = ctx.workDoc;
  const tablists = Array.from(doc.querySelectorAll('[role="tablist"]'));
  const coveredTabs = new Set<Element>();
  let fallbackGroup = 1;

  for (const list of tablists) {
    const groupKey = list.getAttribute(UID_ATTR) || `group-${fallbackGroup++}`;
    const tabs = Array.from(list.querySelectorAll('[role="tab"]'));
    tabs.forEach((tab, order) => {
      coveredTabs.add(tab);
      recordTab(ctx, tab, groupKey, order);
    });
  }

  // 处理不在 tablist 内的独立 [role="tab"]（归入就近父容器 uid 组）。
  for (const tab of Array.from(doc.querySelectorAll('[role="tab"]'))) {
    if (coveredTabs.has(tab)) continue;
    const parent = tab.parentElement || doc.body || doc.documentElement;
    const groupKey = parent.getAttribute(UID_ATTR) || `orphan-${fallbackGroup++}`;
    const siblings = Array.from(parent.querySelectorAll(':scope > [role="tab"]'));
    recordTab(ctx, tab, groupKey, Math.max(0, siblings.indexOf(tab)));
  }
}

function recordTab(ctx: PipelineContext, tab: Element, groupKey: string, order: number): void {
  const controls = tab.getAttribute('aria-controls');
  if (!controls) return;
  const panel = ctx.workDoc.getElementById(controls);
  if (!panel) return;
  const panelUid = panel.getAttribute(UID_ATTR);
  if (!panelUid || ctx.tabMeta.has(panelUid)) return;
  ctx.tabMeta.set(panelUid, {
    groupKey,
    label: (tab.textContent || '').replace(/\s+/g, ' ').trim(),
    selected: tab.getAttribute('aria-selected') === 'true',
    order,
  });
}

export function runStep1Extract(ctx: PipelineContext): void {
  extractMath(ctx);
  extractMedia(ctx);
  snapshotTabs(ctx);
}
