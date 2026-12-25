import { PIPELINE_LIMITS } from '../constants';
import type { RawMetaSnapshot, PipelineContext } from './types';
import { makeQualityWarning, pushWarningUnique } from './types';
import { tryNormalizeHttpUrl } from './step0Base';
import { normalizeWsStrip } from './step3CodeFold';

export function snapshotRawMeta(sourceDoc: Document, rawHtml: string): RawMetaSnapshot {
  const authorRaw = sourceDoc.querySelector('meta[name="author" i]')?.getAttribute('content')?.trim() || '';
  const pubMeta = sourceDoc.querySelector('meta[property="article:published_time" i]')?.getAttribute('content')?.trim() || '';
  const timeAttr = sourceDoc.querySelector('time[datetime]')?.getAttribute('datetime')?.trim() || '';
  const canonicalRaw = sourceDoc.querySelector('link[rel="canonical" i]')?.getAttribute('href') || '';
  const ogRaw = sourceDoc.querySelector('meta[property="og:url" i]')?.getAttribute('content') || '';
  const titleText = (sourceDoc.title || '').replace(/\s+/g, ' ').trim();
  const h1Text = (sourceDoc.querySelector('h1')?.textContent || '').replace(/\s+/g, ' ').trim();

  let hasHiddenBlocks = false;
  for (const el of Array.from(sourceDoc.body?.querySelectorAll('[hidden], [style]') || [])) {
    if (el.hasAttribute('hidden')) { hasHiddenBlocks = true; break; }
    if (/display\s*:\s*none/i.test(el.getAttribute('style') || '')) { hasHiddenBlocks = true; break; }
  }

  return {
    author: authorRaw || null,
    published: pubMeta || timeAttr || null,
    canonical: tryNormalizeHttpUrl(canonicalRaw) || null,
    ogUrl: tryNormalizeHttpUrl(ogRaw) || null,
    docTitle: titleText || null,
    firstH1Text: h1Text || null,
    htmlBytes: new TextEncoder().encode(rawHtml || '').length,
    hasHiddenBlocks,
    hasVisiblePassword: false,
  };
}

const TRUNCATE_PHRASES = ['登录后查看全文', '阅读全文请登录', '开通会员继续阅读', '关注公众号阅读全文'];

function nodeFollows(node: Node, anchor: Node | null): boolean {
  if (!anchor) return true;
  return (anchor.compareDocumentPosition(node) & 4 /* DOCUMENT_POSITION_FOLLOWING */) !== 0;
}

function detectPaginationPartial(sourceDoc: Document): { found: boolean; nextHref?: string; pageLinksCount: number } {
  const container = sourceDoc.querySelector('main, article') || sourceDoc.body || sourceDoc.documentElement;
  const longParas = Array.from(container.querySelectorAll('p')).filter(
    (p) => normalizeWsStrip(p.textContent || '').length >= 20,
  );
  const lastLongPara = longParas.length > 0 ? longParas[longParas.length - 1] : null;

  // 仅检查正文最后一个长段之后（或末尾 3 个块内无后续长段落的紧邻区域）的分页信号。
  const tailLinks = Array.from(container.querySelectorAll('a')).filter((a) => nodeFollows(a, lastLongPara));
  const tailButtons = Array.from(container.querySelectorAll('button, [role="button"]')).filter((b) => nodeFollows(b, lastLongPara));

  // 找到 lastLongPara 之后尾部文本片段（限制最后 400 个非空白字符内，防页脚无关命中）
  const fullTailText = (container.textContent || '').replace(/\s+/g, ' ').trim();
  const tailSlice = fullTailText.slice(-400);

  const nextLink = tailLinks.find((a) => /下一页|next\s*page/i.test((a.textContent || '').trim()));
  if (nextLink) {
    return { found: true, nextHref: nextLink.getAttribute('href') || undefined, pageLinksCount: tailLinks.length };
  }

  const pageM = /第\s*(\d+)\s*[/／]\s*共?\s*(\d+)\s*页/.exec(tailSlice);
  if (pageM) {
    const x = Number.parseInt(pageM[1], 10);
    const y = Number.parseInt(pageM[2], 10);
    if (x < y || (y > 1 && x <= y)) {
      return { found: true, pageLinksCount: tailLinks.length };
    }
  }

  const pageNoLink = tailLinks.find((a) => {
    const t = a.textContent || '';
    const h = a.getAttribute('href') || '';
    return /第\s*\d+\s*页/.test(t) && /[?&](?:page|p)=/i.test(h);
  });
  if (pageNoLink) {
    return { found: true, nextHref: pageNoLink.getAttribute('href') || undefined, pageLinksCount: tailLinks.length };
  }

  for (const b of tailButtons) {
    if (/加载更多|查看更多/.test(b.textContent || '')) {
      // 其后无后续正文长段落
      const parasAfter = longParas.filter((p) => nodeFollows(p, b)).length;
      if (parasAfter === 0) {
        return { found: true, pageLinksCount: tailLinks.length };
      }
    }
  }

  return { found: false, pageLinksCount: 0 };
}

export function collectHeuristicWarnings(ctx: PipelineContext, convertedTextChars: number, convertedHasStructure: boolean): void {
  const meta = ctx.metaSnapshot;
  const bodyTextChars = convertedTextChars;

  if (meta?.hasVisiblePassword && bodyTextChars < PIPELINE_LIMITS.loginWallMaxBodyChars) {
    pushWarningUnique(
      ctx,
      makeQualityWarning(
        'LOGIN_WALL_SUSPECTED',
        '疑似登录墙（正文有效字数偏少或含登录提示）。当前结果正常展示且不阻断导出，建议改用浏览器另存网页文件导入完整已登录页面',
      ),
    );
  }

  const rawBodyText = ctx.sourceDoc.body?.textContent || '';
  const hitPhrase = TRUNCATE_PHRASES.some((phrase) => rawBodyText.includes(phrase));
  if (hitPhrase && bodyTextChars < PIPELINE_LIMITS.truncatedMaxBodyChars && meta?.hasHiddenBlocks) {
    pushWarningUnique(
      ctx,
      makeQualityWarning(
        'TRUNCATED_SUSPECTED',
        '疑似正文截断：当前结果仍可正常查看与导出，建议改用浏览器另存网页文件导入完整页面',
      ),
    );
  }

  const pg = detectPaginationPartial(ctx.sourceDoc);
  if (pg.found) {
    pushWarningUnique(
      ctx,
      makeQualityWarning('PAGINATION_PARTIAL', '多页分页仅转换当前页：需要完整多页内容时请改用浏览器另存后导入'),
    );
  }

  if (
    ctx.nonWhitelistIframeCount >= PIPELINE_LIMITS.nonWhitelistIframeWarnCount ||
    (ctx.nonWhitelistIframeCount >= 1 && ctx.nonWhitelistIframeLarge)
  ) {
    pushWarningUnique(
      ctx,
      makeQualityWarning(
        'NON_WHITELIST_IFRAMES_REMOVED',
        `已移除 ${ctx.nonWhitelistIframeCount} 个非白名单外部 iframe（嵌入内容未进入正文）。如需查看原嵌入内容可查看完整原网页对照`,
      ),
    );
  }

  if (meta && meta.htmlBytes > PIPELINE_LIMITS.largeHtmlBytes) {
    pushWarningUnique(
      ctx,
      makeQualityWarning('LARGE_HTML_PERFORMANCE', '文档体积较大（超过 5MB），本地转换耗时可能较长，仍可正常等待与导出'),
    );
  }

  const hasUserScopeRules =
    ctx.lockedScopeActive ||
    (ctx.settings.includeSelector || '').trim() !== '' ||
    ctx.settings.pickedExcludeStack.length > 0 ||
    ctx.settings.customCssSelectors.length > 0;
  if (bodyTextChars === 0 && !convertedHasStructure && hasUserScopeRules) {
    pushWarningUnique(
      ctx,
      makeQualityWarning('SELECTION_EMPTY', '当前选取/排除规则下转换结果为空，请检查锁定范围或排除规则'),
    );
  }
}
