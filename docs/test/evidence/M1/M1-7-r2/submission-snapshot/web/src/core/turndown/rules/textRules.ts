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
