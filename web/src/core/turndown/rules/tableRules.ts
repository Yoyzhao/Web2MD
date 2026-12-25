/**
 * 复杂表格判定：含 <pre> 代码块、嵌套 <table> 或非 1 的 colspan/rowspan 合并单元格。
 * 外层普通表内嵌复杂表时 querySelector 命中内层 table，外层一并按复杂表保留 HTML 防压平。
 */
export function isComplexTable(tableEl: Element | null): boolean {
  if (!tableEl || tableEl.tagName !== 'TABLE') return false;
  return !!tableEl.querySelector('pre, table, [colspan]:not([colspan="1"]), [rowspan]:not([rowspan="1"])');
}

/**
 * 复杂表干净 HTML 序列化（纯字符串变换，不改 DOM）：
 * 1) 将 <pre>...</pre> 内已转义源码中的换行 \n 写为字符引用 &#10;（HTML 解析后仍解码为 \n，文本逐字相等）；
 * 2) 压缩标签间纯空白换行，使整个 <table> 无内部空行——避免 markdown-it({html:true}) 的 html_block(type 6, <table>)
 *    因 <pre> 内空行提前闭合 HTML 块并插入 <p> 标签破坏代码与表格结构。
 */
export function serializeComplexTableHtml(tableEl: Element): string {
  let html = tableEl.outerHTML;
  html = html.replace(/<pre\b[^>]*>[\s\S]*?<\/pre>/gi, (seg) => seg.replace(/\r\n/g, '\n').replace(/\n/g, '&#10;'));
  html = html.replace(/>\s*\n\s*</g, '><');
  return html;
}

function isHeadingRowByStructure(tr: HTMLTableRowElement | null | undefined): boolean {
  if (!tr) return false;
  const parent = tr.parentElement;
  if (!parent || parent.tagName !== 'TABLE') {
    if (!parent || parent.tagName !== 'TBODY') return false;
  }
  if (Array.from(parent.children)[0] !== tr) return false;

  if (parent.tagName === 'TABLE') return true;
  const tableEl = parent.parentElement;
  if (!tableEl || tableEl.tagName !== 'TABLE') return false;
  // 跳过完全空白且无 th/td 的 THEAD 后，当前 TBODY 须是首个有内容的表格节
  const meaningfulSections = Array.from(tableEl.children).filter((sec) => {
    if (sec.tagName !== 'THEAD') return true;
    return sec.querySelectorAll('th, td').length > 0 || (sec.textContent || '').trim() !== '';
  });
  return meaningfulSections[0] === parent;
}

export function isHeadingRowW2M(tr: HTMLTableRowElement | null | undefined): boolean {
  if (!tr) return false;
  const cells = Array.from(tr.children).filter((el) => el.tagName === 'TH' || el.tagName === 'TD');
  if (cells.length === 0) return false;
  if (tr.parentElement?.tagName === 'THEAD') return true;
  return isHeadingRowByStructure(tr) && cells.every((el) => el.tagName === 'TH');
}

/**
 * 普通表格单元格防错列：块级换行折叠为 <br>、残余换行转空格、单层反斜杠奇偶转义 |、按元素兄弟索引拼接列首。
 */
export function w2mCell(content: string, cellEl: Element): string {
  let out = content.replace(/\r\n/g, '\n').replace(/^\s+|\s+$/g, '');
  out = out
    .replace(/ {2,}\n|\n{2,}/g, '<br>')
    .replace(/\n/g, ' ')
    .replace(/(?:<br>\s*){2,}/g, '<br>')
    .replace(/^(?:<br>\s*)+|\s*(?:<br>\s*)+$/g, '')
    .trim();
  out = out.replace(/((?:\\)*)\|/g, (_m, bs: string) => (bs.length % 2 === 0 ? `${bs}\\|` : `${bs}|`));

  const siblings = Array.from(cellEl.parentElement?.children ?? []).filter(
    (el) => el.tagName === 'TH' || el.tagName === 'TD',
  );
  const prefix = siblings.indexOf(cellEl) === 0 ? '| ' : ' ';
  return `${prefix}${out} |`;
}

function alignSeparator(cell: Element): string {
  const align = (cell.getAttribute('align') || '').trim().toLowerCase();
  if (align === 'left') return ':--';
  if (align === 'right') return '--:';
  if (align === 'center') return ':-:';
  return '---';
}

export function w2mRow(content: string, rowEl: HTMLTableRowElement): string {
  const cells = Array.from(rowEl.children).filter((el) => el.tagName === 'TH' || el.tagName === 'TD');
  if (isHeadingRowW2M(rowEl)) {
    const seps = cells.map(alignSeparator);
    const sepLine = seps.map((s, i) => (i === 0 ? '| ' : ' ') + s + ' |').join('');
    return '\n' + content.trim() + '\n' + sepLine;
  }
  return '\n' + content.trim();
}
