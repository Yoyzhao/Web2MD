import type { MarkdownIt, StateCore, Token } from 'markdown-it';

const TASK_PREFIX_RE = /^\[[ xX]\]\s+/;

function transformInlineStart(state: StateCore, inlineToken: Token): void {
  const children = inlineToken.children;
  if (!children || children.length === 0) return;
  const first = children[0];
  if (!first || first.type !== 'text') return;
  const m = TASK_PREFIX_RE.exec(first.content);
  if (!m) return;

  const checked = first.content.slice(1, 2).toLowerCase() === 'x';
  const htmlToken = new state.Token('html_inline', '', 0);
  htmlToken.content = checked
    ? '<input type="checkbox" disabled checked>'
    : '<input type="checkbox" disabled>';

  const rest = first.content.slice(m[0].length);
  if (rest.length > 0) {
    first.content = rest;
    children.splice(0, 0, htmlToken);
  } else {
    children[0] = htmlToken;
  }
}

/**
 * markdown-it core ruler（在 inline 后执行）：仅把列表项第一个段落开头的 `[x]`/`[ ]` 文本转为只读 checkbox html_inline。
 * 不引入第三方插件，普通正文段落里的 `[x]` 文本不受影响。
 */
export function taskListCheckboxRule(md: MarkdownIt): void {
  md.core.ruler.after('inline', 'w2m_task_list_checkbox', (state: StateCore) => {
    const tokens = state.tokens;
    for (let i = 0; i < tokens.length; i++) {
      if (tokens[i].type !== 'list_item_open') continue;
      // 本列表项的首个 inline 位于嵌套子列表之前，遇到嵌套 list_item_open 或闭合 list_item_close 即停止
      for (let j = i + 1; j < tokens.length; j++) {
        const t = tokens[j];
        if (t.type === 'list_item_open' || t.type === 'list_item_close') break;
        if (t.type === 'inline') {
          transformInlineStart(state, t);
          break;
        }
      }
    }
  });
}
