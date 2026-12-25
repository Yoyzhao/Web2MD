import TurndownService from 'turndown';
import { tables, taskListItems } from 'turndown-plugin-gfm';
import type { ConversionSettings } from '../../types/models';
import { formatCodeBlock } from './rules/codeRule';
import { isComplexTable, isHeadingRowW2M, serializeComplexTableHtml, w2mCell, w2mRow } from './rules/tableRules';
import {
  createEmptyLinkRule,
  createInlineCodeRule,
  createMathRule,
  createSkipImageRule,
  createStrikethroughRule,
  createStrongRule,
} from './rules/textRules';

/**
 * 每次调用新建隔离实例，严格按 tech-arch 5.2 顺序挂载 GFM 子插件与自定义 addRule 规则。
 */
export function createTurndownService(s: ConversionSettings): TurndownService {
  const td = new TurndownService({
    headingStyle: s.headingStyle,
    bulletListMarker: s.bulletListMarker,
    codeBlockStyle: s.codeBlockStyle,
    emDelimiter: s.emDelimiter,
    strongDelimiter: s.strongDelimiter,
    linkStyle: s.linkStyle,
    linkReferenceStyle: s.linkReferenceStyle,
    hr: s.hr,
  });

  // 1. GFM 子插件按开关单独挂载（不整体挂载 gfm 总包，绝不使用原生单波浪 strikethrough）
  if (s.tables) {
    td.use(tables);
    td.addRule('w2mComplexTableHtml', {
      filter: (node: HTMLElement) => node.nodeName === 'TABLE' && isComplexTable(node),
      replacement: (_content: string, node: HTMLElement) => '\n\n' + serializeComplexTableHtml(node) + '\n\n',
    });
  }
  if (s.taskListItems) td.use(taskListItems);

  // 2. addRule 内部 unshift，后注册者优先级最高；各规则 filter 互斥保证不重复命中
  if (s.strikethrough) {
    td.addRule('w2mStrikethrough', createStrikethroughRule());
  }

  if (s.tables && s.tableSafety) {
    td.addRule('w2mTableCell', {
      filter: (node: HTMLElement) => {
        const el = node as HTMLElement;
        return (el.tagName === 'TH' || el.tagName === 'TD') && !isComplexTable(el.closest('table'));
      },
      replacement: (content: string, node: HTMLElement) => w2mCell(content, node as HTMLElement),
    });
    td.addRule('w2mTableRow', {
      filter: (node: HTMLElement) => node.nodeName === 'TR' && !isComplexTable((node as HTMLElement).closest('table')),
      replacement: (content: string, node: HTMLElement) => w2mRow(content, node as HTMLTableRowElement),
    });
    td.addRule('w2mTable', {
      filter: (node: HTMLElement) => {
        const t = node as HTMLTableElement;
        const firstRow = t.rows && t.rows.length > 0 ? t.rows[0] : null;
        return t.nodeName === 'TABLE' && !isComplexTable(t) && isHeadingRowW2M(firstRow);
      },
      replacement: (content: string) => '\n\n' + content.replace(/\n{2,}/g, '\n').trim() + '\n\n',
    });
  }

  if (s.smartCodeBlock) {
    td.addRule('w2mPre', {
      filter: 'pre',
      replacement: (_content: string, node: HTMLElement) => formatCodeBlock(node as HTMLElement, s.codeBlockStyle),
    });
  }

  if (s.keepMathLatex) {
    td.addRule('w2mMath', createMathRule());
  }

  if (!s.keepImages) {
    td.addRule('w2mSkipImage', createSkipImageRule());
  }

  if (s.removeEmptyLinks) {
    td.addRule('w2mEmptyLink', createEmptyLinkRule());
  }

  // 3. 行内代码与粗体保真规则（filter 与 pre/table 互斥；addRule 后注册优先命中）
  td.addRule('w2mInlineCode', createInlineCodeRule());
  td.addRule('w2mStrong', createStrongRule(s.strongDelimiter));

  return td;
}

export function convertHtmlToMarkdown(
  convertedSourceHtml: string,
  settings: ConversionSettings,
): { markdown: string; turndownMs: number } {
  const startMs = performance.now();
  const td = createTurndownService(settings);
  const markdown = td.turndown(convertedSourceHtml).replace(/\r\n/g, '\n');
  return {
    markdown,
    turndownMs: Math.max(0, performance.now() - startMs),
  };
}
