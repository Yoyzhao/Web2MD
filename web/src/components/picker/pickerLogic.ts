const STATE_CLASSES = new Set([
  'active',
  'open',
  'show',
  'showing',
  'selected',
  'checked',
  'disabled',
  'hidden',
  'visible',
  'expanded',
  'collapsed',
  'current',
  'is-active',
  'is-open',
  'on',
  'hover',
  'focus',
  'focus-visible',
]);

const BLOCK_TAGS = new Set([
  'DIV',
  'SECTION',
  'ARTICLE',
  'MAIN',
  'ASIDE',
  'HEADER',
  'FOOTER',
  'NAV',
  'UL',
  'OL',
  'TABLE',
  'TBODY',
  'THEAD',
  'TR',
  'TD',
  'TH',
  'PRE',
  'BLOCKQUOTE',
  'FIGURE',
  'FIGCAPTION',
  'P',
  'LI',
  'DL',
  'DD',
  'DT',
  'H1',
  'H2',
  'H3',
  'H4',
  'H5',
  'H6',
  'FORM',
  'FIELDSET',
]);

function cssEscape(raw: string): string {
  if (typeof CSS !== 'undefined' && typeof CSS.escape === 'function') return CSS.escape(raw);
  return String(raw).replace(/([^a-zA-Z0-9_-])/g, '\\$1');
}

function isHashLikeClass(cls: string): boolean {
  if (/^[a-f0-9]{6,}$/i.test(cls)) return true;
  if (/^[a-z0-9]{10,}$/i.test(cls) && /\d/.test(cls)) return true;
  if (/^(css|sc|jsx)-[a-z0-9]{4,}$/i.test(cls)) return true;
  return false;
}

function validClassesOf(el: Element): string[] {
  return Array.from(el.classList || [])
    .filter((cls) => /^[a-zA-Z][\w-]{1,30}$/.test(cls))
    .filter((cls) => !STATE_CLASSES.has(cls.toLowerCase()))
    .filter((cls) => !isHashLikeClass(cls))
    .slice(0, 2)
    .map(cssEscape);
}

function nthOfType(el: Element): number {
  const parent = el.parentElement;
  if (!parent) return 1;
  let idx = 0;
  for (const sib of Array.from(parent.children)) {
    if (sib.tagName === el.tagName) {
      idx += 1;
      if (sib === el) return idx;
    }
  }
  return idx + 1;
}

function segmentFor(el: Element, withNth: boolean): string {
  const tag = el.tagName.toLowerCase();
  const classes = validClassesOf(el);
  let seg = tag + (classes.length > 0 ? `.${classes.join('.')}` : '');
  if (withNth) seg += `:nth-of-type(${nthOfType(el)})`;
  return seg;
}

function isBareForbiddenSelector(sel: string): boolean {
  return /^(div|p|span)$/i.test(sel.trim());
}

function matchesExactlyOne(boundary: Element, selector: string, target: Element): boolean {
  if (isBareForbiddenSelector(selector)) return false;
  try {
    const found = boundary.querySelectorAll(selector);
    return found.length === 1 && found[0] === target;
  } catch {
    return false;
  }
}

/**
 * 生成严格唯一命中的短 CSS 选择器：唯一 #id > 标签+有效类短路径（过滤状态类与哈希类）或父 #id 锚点 > :nth-of-type 逐级收窄。
 * 最终执行 boundary.querySelectorAll 预检，保证命中数严格为 1 且等于 target，绝不返回裸 div/p/span 全局单标签。
 */
export function buildUniqueSelector(doc: Document, target: Element, boundary?: Element): string {
  const scope: Element = boundary || doc.body || doc.documentElement;

  if (target === scope && scope.tagName.toLowerCase() === 'body') return 'body';

  // 1. 唯一 #id 优先（CSS.escape）
  if (target.id) {
    const idSel = `#${cssEscape(target.id)}`;
    try {
      if (doc.querySelectorAll(idSel).length === 1 && matchesExactlyOne(scope, idSel, target)) {
        return idSel;
      }
    } catch {
      // 继续构造路径
    }
  }

  // 向上寻找最近的唯一 #id 锚点（在 boundary 内或文档内唯一）
  let anchorEl: Element | null = null;
  let anchorSelector = '';
  let parent: Element | null = target.parentElement;
  while (parent && parent !== scope.parentElement) {
    if (parent === scope && parent.tagName.toLowerCase() === 'body') break;
    if (parent.id) {
      const ancSel = `#${cssEscape(parent.id)}`;
      try {
        const allInDoc = doc.querySelectorAll(ancSel);
        const inScope = scope.querySelectorAll(ancSel);
        if (allInDoc.length === 1 && inScope.length === 1 && inScope[0] === parent && parent !== target) {
          anchorEl = parent;
          anchorSelector = ancSel;
          break;
        }
      } catch {
        // 忽略非法 id 转义异常
      }
    }
    parent = parent.parentElement;
  }

  // 收集从 target 向上的各层片段（不含 anchor / body 根）
  const chain: Element[] = [];
  let cursor: Element | null = target;
  const stopEl = anchorEl || (scope.tagName.toLowerCase() === 'body' ? null : scope);
  while (cursor && cursor !== stopEl && cursor.tagName !== 'HTML') {
    chain.push(cursor);
    cursor = cursor.parentElement;
  }

  const rootPrefix = anchorSelector || 'body';

  // 变体 A：纯标签+有效类短路径，按层数递增拼接（若中间层无有效类且多兄弟，先给该层加 :nth-of-type）
  for (let take = 1; take <= chain.length; take++) {
    const segs = chain
      .slice(0, take)
      .reverse()
      .map((el) => segmentFor(el, false));
    const candidate = `${rootPrefix} > ${segs.join(' > ')}`;
    if (matchesExactlyOne(scope, candidate, target)) return candidate;
  }

  // 变体 B：目标层附加 :nth-of-type，仍不足则向上逐层附加 :nth-of-type 直到严格唯一
  for (let take = 1; take <= chain.length; take++) {
    for (let nthCount = 1; nthCount <= take; nthCount++) {
      const segs = chain
        .slice(0, take)
        .reverse()
        .map((el, idx) => segmentFor(el, take - 1 - idx < nthCount));
      const candidate = `${rootPrefix} > ${segs.join(' > ')}`;
      if (matchesExactlyOne(scope, candidate, target)) return candidate;
    }
  }

  // 极端兜底：从 documentElement 向下的完整 tag + :nth-of-type 子组合器绝对链（数学上必唯一，且非裸标签）
  const fullChain: Element[] = [];
  let fullCursor: Element | null = target;
  while (fullCursor && fullCursor.tagName !== 'HTML') {
    fullChain.unshift(fullCursor);
    fullCursor = fullCursor.parentElement;
  }
  const fallback = fullChain.map((el) => `${el.tagName.toLowerCase()}:nth-of-type(${nthOfType(el)})`).join(' > ');
  if (matchesExactlyOne(scope, fallback, target)) return fallback;

  return `${rootPrefix} > ${chain
    .slice()
    .reverse()
    .map((el) => segmentFor(el, true))
    .join(' > ')}`;
}

/**
 * 粒度调整（↑ 扩大 / ↓ 缩小）：
 * - up：current 非 BODY/HTML 且未达 body 上限时 push 进 history（原地更新传入数组），返回 parentElement（上限 body 绝不选 html）；
 * - down：history 非空时 pop() 回上一次子级候选，栈空保持 current 不变。
 */
export function adjustCandidate(
  current: Element,
  direction: 'up' | 'down',
  history: Element[] = [],
  boundary?: Element | null,
): Element {
  const doc = current.ownerDocument || document;
  const bodyCeiling: Element = doc.body || boundary || doc.documentElement;

  if (direction === 'up') {
    const tag = current.tagName.toUpperCase();
    if (tag === 'BODY' || tag === 'HTML') return bodyCeiling;

    const parent = current.parentElement;
    if (!parent || parent.tagName === 'HTML') {
      if (current !== bodyCeiling) history.push(current);
      return bodyCeiling;
    }

    // 上限为 boundary（若传入且低于 body）或 body
    const ceiling = boundary && bodyCeiling.contains(boundary) ? boundary : bodyCeiling;
    if (current === ceiling) return current;
    if (ceiling !== current && !ceiling.contains(parent) && parent !== ceiling) {
      // parent 已超出边界上限：保持不动
      return current;
    }

    history.push(current);
    return parent;
  }

  // direction === 'down'
  if (history.length > 0) {
    const prev = history.pop();
    if (prev && prev.tagName.toUpperCase() !== 'HTML') return prev;
  }
  return current;
}

export interface OverlayRectItem {
  uid: string;
  left: number;
  top: number;
  width: number;
  height: number;
}

/**
 * 批量计算指定 uid 列表的高亮矩形（相对 iframe 视口 rect + iframeRect 偏移）。
 */
export function computeOverlayRects(
  doc: Document,
  uids: string[],
  iframeRect?: { left: number; top: number; width?: number; height?: number },
): OverlayRectItem[] {
  const ox = iframeRect?.left || 0;
  const oy = iframeRect?.top || 0;
  const out: OverlayRectItem[] = [];
  for (const uid of uids) {
    if (!uid) continue;
    try {
      const el = doc.querySelector(`[data-w2m-uid="${cssEscape(uid)}"]`);
      if (!el) continue;
      const r = el.getBoundingClientRect();
      out.push({ uid, left: ox + r.left, top: oy + r.top, width: r.width, height: r.height });
    } catch {
      // 非法 uid 跳过
    }
  }
  return out;
}

/**
 * 将行内碎片（span/em/strong/code/a 等）向上提升为最近的有意义块级容器（上限 boundary/body，不选 html）。
 */
export function promoteToBlockCandidate(target: EventTarget | null, boundary?: Element | null): Element | null {
  if (!target) return null;
  // 注意跨 realm（iframe contentDocument 内元素属于 iframe.contentWindow.Element）：必须用 nodeType 判定，禁止用父窗口 instanceof Element
  let el: Element | null =
    (target as Node).nodeType === 3
      ? (target as Node).parentElement
      : (target as Node).nodeType === 1
        ? (target as Element)
        : null;
  const ceiling = boundary || (el?.ownerDocument.body ?? null);

  while (el) {
    const tag = el.tagName.toUpperCase();
    if (tag === 'BODY') return el;
    if (tag === 'HTML') return ceiling;
    if (BLOCK_TAGS.has(tag)) return el;
    if (ceiling && el === ceiling) return el;
    el = el.parentElement;
  }
  return ceiling;
}

/**
 * 生成悬停标签摘要：标签#id或前2个有效类 · N 字（字数去空白）。
 */
export function formatCandidateLabel(el: Element): string {
  const tag = el.tagName.toLowerCase();
  let ident = '';
  if (el.id) {
    ident = `#${el.id}`;
  } else {
    const cls = validClassesOf(el).slice(0, 2);
    if (cls.length > 0) ident = `.${cls.join('.')}`;
  }
  const chars = (el.textContent || '').replace(/\s+/g, '').length;
  return `${tag}${ident} · ${chars} 字`;
}
