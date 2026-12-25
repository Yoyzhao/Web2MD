const SAFE_LANG_RE = /^[a-z0-9+#._-]{1,30}$/;

/**
 * 代码围栏/缩进块格式化：保留首行前导空格与内部竖线，不经过 Turndown 段落转义，语言标签严格白名单校验。
 */
export function formatCodeBlock(preEl: HTMLElement, codeBlockStyle: 'fenced' | 'indented'): string {
  const codeEl = preEl.querySelector('code');
  const rawText = codeEl ? (codeEl.textContent ?? '') : (preEl.textContent ?? '');
  const code = rawText.replace(/\r\n/g, '\n').replace(/\n+$/g, '');

  const langCandidate = (codeEl?.getAttribute('data-code-lang') || preEl.getAttribute('data-code-lang') || '')
    .trim()
    .toLowerCase();
  const lang = SAFE_LANG_RE.test(langCandidate) ? langCandidate : '';

  if (codeBlockStyle === 'indented') {
    const body = code
      .split('\n')
      .map((line) => (line.length ? '    ' + line : ''))
      .join('\n');
    return `\n\n${body}\n\n`;
  }

  let maxRun = 0;
  const runRe = /`+/g;
  let m: RegExpExecArray | null;
  while ((m = runRe.exec(code)) !== null) {
    if (m[0].length > maxRun) maxRun = m[0].length;
  }
  const fence = '`'.repeat(Math.max(3, maxRun + 1));
  return `\n\n${fence}${lang}\n${code}\n${fence}\n\n`;
}
