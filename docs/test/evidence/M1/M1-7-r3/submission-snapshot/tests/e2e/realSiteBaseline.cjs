// 典型真实网页原页独立基准采集（不经 Web2MD 后端/流水线，避免自证循环）。
// 使用无痕隔离 Chrome 直接打开目标公开页面，记录 HTTP 状态、渲染后结构指标、核心候选容器、表格/代码/图片/链接特征与截图。
// 第三方完整渲染 HTML 仅写入已被 .gitignore 忽略的 tests/.artifacts/，持久证据只存哈希、统计与特征摘要。

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { launchBrowser } = require('./cdpBrowser.cjs');

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const DEFAULT_CANDIDATES = [
  { id: 'vllm-ascend-doc', category: '技术文档', url: 'https://docs.vllm.ai/projects/ascend/zh-cn/latest/tutorials/models/HY4.1-Flash.html' },
  { id: 'wechat-article', category: '微信公众号图文', url: 'https://mp.weixin.qq.com/s/Y2Yy3NM16FfT-Edqi_SI1w' },
  { id: 'dingtalk-api-doc', category: '接口API文档', url: 'https://open.dingtalk.com/document/development/group-assistant-sends-a-message' },
  { id: 'modelscope-quickstart', category: '平台快速上手文档', url: 'https://modelscope.cn/docs/intro/quickstart' },
  { id: 'wiki-markdown', category: '图文同排候选(百科浮动缩略图/信息框)', url: 'https://zh.wikipedia.org/wiki/Markdown' },
  { id: 'mdn-css-float', category: '图文同排候选(CSS float/示例/代码)', url: 'https://developer.mozilla.org/zh-CN/docs/Web/CSS/float' },
  { id: 'mdn-http-status', category: '大表参考候选(HTTP状态码表)', url: 'https://developer.mozilla.org/zh-CN/docs/Web/HTTP/Status' },
  { id: 'owid-charts', category: '图表页面候选(OWID数据图表与正文)', url: 'https://ourworldindata.org/energy' },
];

function sha256(text) {
  return crypto.createHash('sha256').update(text, 'utf8').digest('hex');
}

async function inspectPage(b) {
  return b.evalJs(`(() => {
    const norm = (s) => (s || '').replace(/\\u00a0/g, ' ').replace(/\\s+/g, ' ').trim();
    const visible = (el) => {
      if (!el) return false;
      const cs = getComputedStyle(el);
      if (cs.display === 'none' || cs.visibility === 'hidden' || Number(cs.opacity) === 0) return false;
      const r = el.getBoundingClientRect();
      return r.width > 1 && r.height > 1;
    };
    const bodyText = document.body ? (document.body.innerText || '') : '';
    const headings = Array.from(document.querySelectorAll('h1, h2, h3'))
      .filter(visible)
      .slice(0, 60)
      .map((h) => ({ tag: h.tagName.toLowerCase(), text: norm(h.innerText).slice(0, 140) }))
      .filter((h) => h.text);

    const sels = ['#js_content', 'article', 'main', '.markdown-body', '.theme-doc-markdown', '.doc-content', '.document', '.content', '[role="main"]'];
    const candidates = [];
    const seen = new Set();
    for (const sel of sels) {
      for (const el of Array.from(document.querySelectorAll(sel)).slice(0, 6)) {
        if (seen.has(el)) continue;
        seen.add(el);
        const t = norm(el.innerText || '');
        candidates.push({
          selector: sel,
          id: el.id || '',
          cls: (el.getAttribute('class') || '').slice(0, 120),
          tag: el.tagName.toLowerCase(),
          visible: visible(el),
          textChars: t.length,
          textHead: t.slice(0, 240),
          textTail: t.slice(-240),
          h1h2Count: el.querySelectorAll('h1, h2').length,
          preCount: el.querySelectorAll('pre').length,
          tableCount: el.querySelectorAll('table').length,
          imgCount: el.querySelectorAll('img').length,
          iframeCount: el.querySelectorAll('iframe').length,
        });
      }
    }
    candidates.sort((a, b) => b.textChars - a.textChars);

    const pres = Array.from(document.querySelectorAll('pre'))
      .filter(visible)
      .slice(0, 15)
      .map((p) => norm(p.innerText).slice(0, 160));

    const tables = Array.from(document.querySelectorAll('table'))
      .filter(visible)
      .slice(0, 15)
      .map((tb) => ({
        rows: tb.querySelectorAll('tr').length,
        head: Array.from(tb.querySelectorAll('th, tr:first-child td')).slice(0, 8).map((c) => norm(c.innerText).slice(0, 50)),
      }));

    const imgs = Array.from(document.querySelectorAll('img'))
      .slice(0, 30)
      .map((im) => {
        const r = im.getBoundingClientRect();
        const cs = getComputedStyle(im);
        return {
          src: (im.currentSrc || im.getAttribute('src') || '').slice(0, 220),
          dataSrc: (im.getAttribute('data-src') || '').slice(0, 180),
          alt: (im.getAttribute('alt') || '').slice(0, 80),
          w: Math.round(r.width),
          h: Math.round(r.height),
          naturalWidth: im.naturalWidth || 0,
          visible: visible(im),
          position: cs.position,
          float: cs.float,
        };
      });

    const iframes = Array.from(document.querySelectorAll('iframe'))
      .slice(0, 12)
      .map((f) => ({ src: (f.src || '').slice(0, 200), w: Math.round(f.getBoundingClientRect().width), h: Math.round(f.getBoundingClientRect().height) }));

    const bodyNorm = norm(bodyText);
    const riskWords = ['环境异常', '完成验证', '安全验证', '访问过于频繁', '验证码', '登录后查看', '请登录', 'Access Denied', 'Just a moment', 'Enable JavaScript'];
    const riskHits = riskWords.filter((w) => bodyNorm.includes(w));
    const scripts = Array.from(document.scripts);
    const inlineScriptIds = scripts.filter((s) => s.id || /__NEXT_DATA__|__INITIAL|nuxt/i.test(s.type || '')).map((s) => ({ id: s.id, type: s.type, len: (s.textContent || '').length })).slice(0, 10);

    return {
      url: location.href,
      title: document.title || '',
      h1: Array.from(document.querySelectorAll('h1')).filter(visible).map((h) => norm(h.innerText)).slice(0, 5),
      readyState: document.readyState,
      bodyTextChars: bodyNorm.length,
      bodyTextHead: bodyNorm.slice(0, 400),
      bodyTextTail: bodyNorm.slice(-400),
      scriptCount: scripts.length,
      inlineScriptIds,
      headings,
      candidates: candidates.slice(0, 10),
      pres,
      tables,
      imgs,
      iframes,
      riskHits,
      lang: document.documentElement.lang || '',
    };
  })()`);
}

async function main() {
  const rootDir = path.resolve(__dirname, '..', '..');
  const outDir = path.join(rootDir, 'docs', 'test', 'evidence', 'M1', 'M1-7-r2');
  const artDir = path.join(rootDir, 'tests', '.artifacts', 'typical-real-sites');
  fs.mkdirSync(outDir, { recursive: true });
  fs.mkdirSync(path.join(outDir, 'screenshots'), { recursive: true });
  fs.mkdirSync(artDir, { recursive: true });

  const onlyArg = process.argv.find((a) => a.startsWith('--only='));
  const only = onlyArg ? onlyArg.slice('--only='.length).split(',') : null;
  const list = DEFAULT_CANDIDATES.filter((c) => !only || only.includes(c.id));
  const results = [];

  for (const c of list) {
    const b = await launchBrowser();
    const t0 = Date.now();
    const row = { ...c, collectedAt: new Date().toISOString(), entry: 'direct-browser-original-page' };
    try {
      await b.send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 1000, deviceScaleFactor: 1, mobile: false });
      await b.navigate(c.url);
      await b.sleep(3500);
      const info = await inspectPage(b);
      const html = await b.evalJs('document.documentElement.outerHTML');
      const htmlPath = path.join(artDir, `${c.id}-rendered.html`);
      fs.writeFileSync(htmlPath, html, 'utf8');
      const mainDoc = b.getNetwork((r) => r.url.startsWith('http')).find((r) => r.mimeType && String(r.mimeType).includes('html')) ||
        b.getNetwork((r) => r.url === c.url || (info.url && r.url === info.url))[0];
      row.ok = true;
      row.httpStatus = mainDoc ? mainDoc.status : null;
      row.htmlBytes = Buffer.byteLength(html, 'utf8');
      row.htmlSha256 = sha256(html);
      row.info = info;
      row.elapsedMs = Date.now() - t0;
      row.pageErrors = b.pageErrors.slice(0, 10);
      row.consoleErrorCount = b.consoleErrors.length;
      row.screenshot = path.relative(rootDir, await b.screenshot(path.join(outDir, 'screenshots', `original-${c.id}.png`)));
      console.log(`[OK] ${c.id} status=${row.httpStatus} final=${info.url} bodyChars=${info.bodyTextChars} cands=${info.candidates.slice(0, 3).map((x) => `${x.tag}#${x.id}.${x.selector}(${x.textChars}字,pre=${x.preCount},tb=${x.tableCount},img=${x.imgCount})`).join(' | ')} risks=${info.riskHits.join(',')} ms=${row.elapsedMs}`);
    } catch (e) {
      row.ok = false;
      row.error = String(e && e.message ? e.message : e).slice(0, 800);
      row.elapsedMs = Date.now() - t0;
      try {
        row.screenshot = path.relative(rootDir, await b.screenshot(path.join(outDir, 'screenshots', `original-${c.id}-error.png`)));
      } catch {}
      console.log(`[ERR] ${c.id}: ${row.error}`);
    } finally {
      await b.close();
    }
    results.push(row);
    fs.writeFileSync(path.join(outDir, 'original-recon.partial.json'), JSON.stringify(results, null, 2), 'utf8');
    await sleep(1200);
  }

  fs.writeFileSync(path.join(outDir, 'original-recon.json'), JSON.stringify({ collectedAt: new Date().toISOString(), results }, null, 2), 'utf8');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
