// 独立原页基准（不经 Web2MD）：真实 Chrome 无痕打开纯 SPA 目标页，采集用户可见正文容器、标题字号/层级、Monaco 完整模型文本与渲染 HTML 快照。
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { launchBrowser } = require('./cdpBrowser.cjs');

const OUT_DIR = path.resolve(__dirname, '../.artifacts/typical-real-sites');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const TARGETS = [
  {
    id: 'dingtalk-api-doc',
    url: 'https://open.dingtalk.com/document/development/group-assistant-sends-a-message',
    rootSelector: '.doc-content',
  },
  {
    id: 'modelscope-quickstart',
    url: 'https://modelscope.cn/docs/intro/quickstart',
    rootSelector: '.markdown-body',
  },
];

async function main() {
  fs.mkdirSync(OUT_DIR, { recursive: true });
  const b = await launchBrowser();
  const results = [];
  try {
    for (const t of TARGETS) {
      await b.send('Page.navigate', { url: t.url });
      let lastChars = -1;
      let stable = 0;
      const t0 = Date.now();
      while (Date.now() - t0 < 20000) {
        await sleep(400);
        const info = await b.evalJs(`(() => {
          const root = document.querySelector(${JSON.stringify(t.rootSelector)});
          const chars = root ? (root.innerText || '').replace(/\\s+/g, '').length : 0;
          const editors = document.querySelectorAll('.monaco-editor').length;
          const models = (window.monaco && window.monaco.editor) ? window.monaco.editor.getModels().length : 0;
          return { ready: document.readyState, chars, editors, models, href: location.href };
        })()`);
        if (info.chars >= 800 && info.chars === lastChars && info.models >= (info.editors > 0 ? info.editors : 0) - 0) {
          stable += 1;
          if (stable >= 4) break;
        } else {
          stable = 0;
        }
        lastChars = info.chars;
      }

      // 有界懒加载滚动与回到顶部
      await b.evalJs(`(async () => {
        const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
        const maxY = Math.max(0, document.body.scrollHeight - window.innerHeight);
        const steps = Math.min(24, Math.max(6, Math.ceil(maxY / 900)));
        for (let i = 1; i <= steps; i++) { window.scrollTo(0, Math.round(maxY * i / steps)); await sleep(90); }
        window.scrollTo(0, 0);
        await sleep(500);
        return true;
      })()`);

      const data = await b.evalJs(`(() => {
        const rootSel = ${JSON.stringify(t.rootSelector)};
        const root = document.querySelector(rootSel);
        const monacoModels = (window.monaco && window.monaco.editor) ? window.monaco.editor.getModels().map((m) => ({
          uri: m.uri.toString(), lang: (m.getLanguageId && m.getLanguageId()) || '', value: m.getValue(),
        })) : [];
        const modelByUri = {};
        for (const m of monacoModels) modelByUri[m.uri] = m;

        const headings = root ? Array.from(root.querySelectorAll('h1,h2,h3,h4,h5,h6')).map((h) => {
          const cs = getComputedStyle(h);
          return {
            tag: h.tagName.toLowerCase(),
            level: Number(h.tagName.slice(1)),
            text: (h.innerText || h.textContent || '').replace(/\\s+/g, ' ').trim(),
            fontSizePx: parseFloat(cs.fontSize) || 0,
            fontWeight: cs.fontWeight,
            display: cs.display,
          };
        }).filter((x) => x.text) : [];

        const codeBlockInfo = root ? Array.from(root.querySelectorAll('pre, .monaco-editor')).slice(0, 40).map((el) => ({
          kind: el.classList.contains('monaco-editor') ? 'monaco' : 'pre',
          uri: el.getAttribute('data-uri') || '',
          lines: el.classList.contains('monaco-editor') ? el.querySelectorAll('.view-line').length : (el.textContent || '').split('\\n').length,
          parentCls: (el.parentElement && el.parentElement.className ? String(el.parentElement.className) : '').slice(0, 80),
        })) : [];

        const clone = document.documentElement.cloneNode(true);
        const cloneEditors = Array.from(clone.querySelectorAll('.monaco-editor'));
        let materialized = 0;
        for (const ed of cloneEditors) {
          if (ed.parentElement && ed.parentElement.closest('.monaco-editor')) continue;
          const uri = ed.getAttribute('data-uri') || '';
          const m = uri ? modelByUri[uri] : null;
          if (m && m.value && m.value.trim()) {
            const pre = document.createElement('pre');
            const code = document.createElement('code');
            code.setAttribute('data-code-lang', m.lang || '');
            code.setAttribute('data-w2m-model-lines', String(m.value.replace(/\\r\\n?/g, '\\n').split('\\n').length));
            code.textContent = m.value.replace(/\\r\\n?/g, '\\n');
            pre.appendChild(code);
            ed.parentNode.replaceChild(pre, ed);
            materialized++;
          }
        }
        return {
          finalUrl: location.href,
          title: document.title,
          rootChars: root ? (root.innerText || '').replace(/\\s+/g, '').length : 0,
          bodyChars: (document.body.innerText || '').replace(/\\s+/g, '').length,
          headings,
          monacoModels,
          materializedEditors: materialized,
          codeBlockInfo,
          html: '<!DOCTYPE html>\\n' + clone.outerHTML,
        };
      })()`);

      const htmlPath = path.join(OUT_DIR, `${t.id}-rendered-main.html`);
      fs.writeFileSync(htmlPath, data.html, 'utf8');
      const shotPath = path.join(OUT_DIR, `${t.id}-rendered-top.png`);
      const shot = await b.send('Page.captureScreenshot', { format: 'png' });
      fs.writeFileSync(shotPath, Buffer.from(shot.data, 'base64'));

      const summary = {
        id: t.id,
        url: t.url,
        finalUrl: data.finalUrl,
        title: data.title,
        rootChars: data.rootChars,
        bodyChars: data.bodyChars,
        headings: data.headings,
        monacoModels: data.monacoModels.map((m) => ({ uri: m.uri, lang: m.lang, lines: m.value.split(/\r?\n/).length, value: m.value })),
        materializedEditors: data.materializedEditors,
        codeBlockInfo: data.codeBlockInfo,
        htmlBytes: Buffer.byteLength(data.html, 'utf8'),
        htmlSha256: crypto.createHash('sha256').update(data.html, 'utf8').digest('hex'),
        renderedHtmlFile: htmlPath,
        screenshotFile: shotPath,
      };
      fs.writeFileSync(path.join(OUT_DIR, `${t.id}-rendered-baseline.json`), JSON.stringify(summary, null, 2), 'utf8');
      results.push({
        id: t.id, finalUrl: summary.finalUrl, title: summary.title, rootChars: summary.rootChars, bodyChars: summary.bodyChars,
        htmlBytes: summary.htmlBytes, materializedEditors: summary.materializedEditors,
        monacoModels: summary.monacoModels.map((m) => ({ lang: m.lang, lines: m.lines })),
        headings: summary.headings,
      });
    }
  } finally {
    await b.close();
  }
  console.log(JSON.stringify(results, null, 2));
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
