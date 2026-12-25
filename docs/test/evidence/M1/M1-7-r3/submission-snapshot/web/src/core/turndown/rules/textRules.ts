const BLOCK_INSIDE_LINK_SELECTOR = 'img, p, div, section, article, table, pre, blockquote, ul, ol, h1, h2, h3, h4, h5, h6';

export function createStrikethroughRule() {
  return {
    filter: (node: HTMLElement): boolean => node.nodeName === 'DEL' || node.nodeName === 'S' || node.nodeName === 'STRIKE',
    replacement: (content: string): string => (content.trim() ? `~~${content}~~` : ''),
  };
}

export function createMathRule() {
  return {
    filter: (node: HTMLElement): boolean =>
      node.nodeType === 1 && node.hasAttribute('data-w2m-math') && node.hasAttribute('data-tex'),
    replacement: (_content: string, node: HTMLElement): string => {
      const tex = (node.getAttribute('data-tex') || '').trim().replace(/\s+/g, ' ');
      if (!tex) return '';
      return node.getAttribute('data-w2m-math') === 'block'
        ? `\n\n$$${tex}$$\n\n`
        : `$${tex}$`;
    },
  };
}

export function createSkipImageRule() {
  return {
    filter: (node: HTMLElement): boolean => node.nodeName === 'IMG',
    replacement: (): string => '',
  };
}

function isEmptyHrefValue(a: Element): boolean {
  const raw = (a.getAttribute('href') || '').trim();
  if (raw === '' || raw === '#') return true;

  const baseUri = a.ownerDocument?.baseURI || '';
  if (baseUri && baseUri !== 'about:blank') {
    const baseNoHash = baseUri.replace(/#.*$/, '');
    if (raw === `${baseNoHash}#`) return true;
    try {
      const u = new URL(raw, baseUri);
      const b = new URL(baseUri);
      if (u.hash === '#' && u.origin === b.origin && u.pathname === b.pathname && u.search === b.search) {
        return true;
      }
    } catch {
      // URL 解析失败不视为空链接，交默认链接规则。
    }
  }
  return false;
}

/**
 * 高优先级去空链接规则：匹配 href 为空、# 或当前页裸 # 且不含图片/子块结构的 <a>（还原纯文本），
 * 以及内部无文本无媒体图片的空文本链接（如仅含 svg 图标的链接，避免输出 [](url)）。
 */
export function createEmptyLinkRule() {
  return {
    filter: (node: HTMLElement): boolean => {
      if (node.nodeName !== 'A') return false;
      if (node.querySelector(BLOCK_INSIDE_LINK_SELECTOR)) return false;
      if (!(node.textContent || '').trim() && !node.querySelector('img, video, audio')) return true;
      return isEmptyHrefValue(node);
    },
    replacement: (content: string): string => content,
  };
}

/**
 * Bug-021：行内 <code> 使用元素纯 textContent 而非递归转换 content，
 * 避免 <code><b>x</b></code> 被转成 `**x**`（反引号内出现字面 ** 加粗符）；反引号定界沿用原生规则。
 */
export function createInlineCodeRule() {
  return {
    filter: (node: HTMLElement): boolean => {
      if (node.nodeName !== 'CODE') return false;
      const hasSiblings = Boolean(node.previousSibling || node.nextSibling);
      const isCodeBlockChild = Boolean(node.parentNode && node.parentNode.nodeName === 'PRE' && !hasSiblings);
      return !isCodeBlockChild;
    },
    replacement: (_content: string, node: HTMLElement): string => {
      const content = (node.textContent || '').replace(/\r?\n|\r/g, ' ');
      if (!content) return '';
      const extraSpace = /^`|^ .*?[^ ].* $|`$/.test(content) ? ' ' : '';
      let delimiter = '`';
      const matches: string[] = content.match(/`+/gm) ?? [];
      while (matches.indexOf(delimiter) !== -1) delimiter += '`';
      return `${delimiter}${extraSpace}${content}${extraSpace}${delimiter}`;
    },
  };
}

const ASCII_PUNCT_RE = /[!"#$%&'()*+,\-./:;<=>?@[\\\]^_`{|}~]/;
const UNICODE_PUNCT_RE = /\p{P}/u;

function isWsChar(ch: string): boolean {
  return ch === '' || /\s/u.test(ch);
}

function isPunctChar(ch: string): boolean {
  return ch !== '' && (ASCII_PUNCT_RE.test(ch) || UNICODE_PUNCT_RE.test(ch));
}

function lastNonSpaceChar(text: string): string {
  const t = text.replace(/\s+$/g, '');
  if (!t) return '';
  const arr = Array.from(t);
  return arr[arr.length - 1];
}

function firstNonSpaceChar(text: string): string {
  const t = text.replace(/^\s+/g, '');
  if (!t) return '';
  return Array.from(t)[0];
}

function outerNeighborChar(node: Node, direction: 'before' | 'after'): string {
  let cur = direction === 'before' ? node.previousSibling : node.nextSibling;
  while (cur) {
    if (cur.nodeType === 1) {
      const el = cur as Element;
      if (direction === 'after' && el.nodeName === 'A') return '[';
      if (direction === 'before' && el.nodeName === 'A') return ')';
      if (el.nodeName === 'CODE') return '`';
    }
    const txt = cur.textContent || '';
    const ch = direction === 'before' ? lastNonSpaceChar(txt) : firstNonSpaceChar(txt);
    if (ch) return ch;
    cur = direction === 'before' ? cur.previousSibling : cur.nextSibling;
  }
  return ' ';
}

/**
 * Bug-022：CommonMark 对「内邻标点、外邻汉字/字母」的 ** 定界符不判为闭合（如 **备注：**为了… 会渲染字面 **）。
 * 先按左右侧翼规则精确判断，满足时保持原 strongDelimiter 纯 Markdown 输出；不满足时回退内联 <strong> 标签保证闭合渲染。
 */
export function createStrongRule(strongDelimiter: string) {
  const delim = strongDelimiter || '**';
  return {
    filter: (node: HTMLElement): boolean =>
      (node.nodeName === 'STRONG' || node.nodeName === 'B') && !node.closest('pre'),
    replacement: (content: string, node: HTMLElement): string => {
      const leadMatch = content.match(/^\s+/);
      const trailMatch = content.match(/\s+$/);
      const lead = leadMatch ? leadMatch[0] : '';
      const trail = trailMatch ? trailMatch[0] : '';
      const core = content.trim();
      if (!core) return '';
      const chars = Array.from(core);
      const firstInner = chars[0];
      const lastInner = chars[chars.length - 1];
      const beforeOuter = lead ? ' ' : outerNeighborChar(node, 'before');
      const afterOuter = trail ? ' ' : outerNeighborChar(node, 'after');

      const leftFlanking =
        !isWsChar(firstInner) && (!isPunctChar(firstInner) || isWsChar(beforeOuter) || isPunctChar(beforeOuter));
      const rightFlanking =
        !isWsChar(lastInner) && (!isPunctChar(lastInner) || isWsChar(afterOuter) || isPunctChar(afterOuter));

      if (leftFlanking && rightFlanking) return `${lead}${delim}${core}${delim}${trail}`;
      const inlineCore = core.replace(/\n{2,}/g, ' ');
      return `${lead}<strong>${inlineCore}</strong>${trail}`;
    },
  };
}
