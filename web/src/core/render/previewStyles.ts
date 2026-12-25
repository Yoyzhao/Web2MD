export const W2M_HTML_CSS_VERSION = 'w2m-html-css-1';

/**
 * 应用内右栏渲染预览与导出单 HTML 同源排版 CSS（纯内联、零外部字体与样式表请求）。
 */
export const W2M_PREVIEW_CSS = [
  `:root{color-scheme:light;}`,
  `body{margin:0;padding:24px 28px;background:#ffffff;color:#1e293b;font-family:-apple-system,BlinkMacSystemFont,"Segoe UI","PingFang SC","Microsoft YaHei",sans-serif;line-height:1.7;font-size:15px;}`,
  `.w2m-doc{max-width:860px;margin:0 auto;}`,
  `.w2m-doc h1,.w2m-doc h2,.w2m-doc h3,.w2m-doc h4,.w2m-doc h5,.w2m-doc h6{line-height:1.35;margin:1.4em 0 .6em;color:#0f172a;font-weight:650;}`,
  `.w2m-doc h1{font-size:1.75em;padding-bottom:.3em;border-bottom:1px solid #e2e8f0;}`,
  `.w2m-doc h2{font-size:1.4em;}`,
  `.w2m-doc h3{font-size:1.2em;}`,
  `.w2m-doc p{margin:.8em 0;}`,
  `.w2m-doc a{color:#4f46e5;text-decoration:underline;text-underline-offset:2px;}`,
  `.w2m-doc table{border-collapse:collapse;width:100%;margin:1em 0;display:block;overflow-x:auto;}`,
  `.w2m-doc th,.w2m-doc td{border:1px solid #cbd5e1;padding:8px 10px;text-align:left;vertical-align:top;min-width:2.5em;}`,
  `.w2m-doc thead th{background:#f1f5f9;font-weight:600;}`,
  `.w2m-doc tbody tr:nth-child(even){background:#f8fafc;}`,
  `.w2m-doc pre{background:#f8fafc;border:1px solid #e2e8f0;border-radius:6px;padding:12px 14px;overflow-x:auto;line-height:1.55;margin:1em 0;}`,
  `.w2m-doc code{font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,"Liberation Mono",monospace;font-size:.9em;background:#f1f5f9;padding:1px 4px;border-radius:4px;}`,
  `.w2m-doc pre code{background:transparent;padding:0;border-radius:0;font-size:.9em;}`,
  `.w2m-doc blockquote{margin:1em 0;padding:.4em 1em;border-left:3px solid #4f46e5;background:#f8fafc;color:#334155;}`,
  `.w2m-doc blockquote p{margin:.3em 0;}`,
  `.w2m-doc img{max-width:100%;height:auto;}`,
  `.w2m-doc ul:has(> li > input[type="checkbox"]){list-style:none;padding-left:1.2em;}`,
  `.w2m-doc input[type="checkbox"]{margin:0 .45em 0 0;vertical-align:middle;}`,
  `.w2m-meta-details{max-width:860px;margin:0 auto 16px;border:1px solid #e2e8f0;border-radius:6px;padding:8px 12px;background:#f8fafc;font-size:13px;line-height:1.5;}`,
  `.w2m-meta-details summary{cursor:pointer;font-weight:600;color:#334155;outline-offset:2px;}`,
  `.w2m-meta-details dl{display:grid;grid-template-columns:max-content 1fr;gap:4px 14px;margin:8px 0 2px;}`,
  `.w2m-meta-details dt{font-weight:600;color:#475569;}`,
  `.w2m-meta-details dd{margin:0;color:#1e293b;word-break:break-all;}`,
].join('\n');
