const { spawn, execSync } = require('child_process');
const fs = require('fs');
const os = require('os');
const path = require('path');
const net = require('net');

const [dir, mode, outPath] = process.argv.slice(2);
const CHROME = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';

function getFreePort() {
  return new Promise((resolve, reject) => {
    const srv = net.createServer();
    srv.on('error', reject);
    srv.listen(0, '127.0.0.1', () => {
      const p = srv.address().port;
      srv.close(() => resolve(p));
    });
  });
}
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function waitHttp(url, timeoutMs) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try {
      const r = await fetch(url);
      if (r.status === 200) return true;
    } catch {}
    await sleep(250);
  }
  return false;
}

function killTree(pid) {
  if (!pid) return;
  try { execSync(`taskkill /PID ${pid} /T /F`, { stdio: 'ignore' }); } catch {}
}

async function main() {
  const res = { mode, checks: {}, exceptions: [], consoleErrors: [], logErrors: [], allPassed: false };
  const port = await getFreePort();
  const cdpPort = await getFreePort();
  const profileDir = path.join(os.tmpdir(), `w2m-chrome-${Date.now()}-${Math.floor(Math.random() * 1e6)}`);
  fs.mkdirSync(profileDir, { recursive: true });

  const viteBin = path.join(dir, 'node_modules', 'vite', 'bin', 'vite.js');
  const srvArgs = [viteBin, ...(mode === 'preview' ? ['preview'] : []), '--host', '127.0.0.1', '--port', String(port), '--strictPort'];
  let srvLog = '';
  const srv = spawn(process.execPath, srvArgs, { cwd: dir, windowsHide: true });
  srv.stdout.on('data', (d) => { srvLog += d.toString(); });
  srv.stderr.on('data', (d) => { srvLog += d.toString(); });

  let chrome = null;
  let ws = null;
  try {
    const up = await waitHttp(`http://127.0.0.1:${port}/`, 20000);
    res.checks.serverUp = up;
    if (!up) throw new Error('Server failed to start: ' + srvLog.slice(-1500));

    chrome = spawn(CHROME, [
      '--headless=new', '--incognito', `--user-data-dir=${profileDir}`,
      '--disable-extensions', '--no-first-run', '--no-default-browser-check',
      '--disable-background-networking',
      '--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1',
      `--remote-debugging-port=${cdpPort}`, 'about:blank',
    ], { windowsHide: true, stdio: 'ignore' });

    let targets = null;
    for (let i = 0; i < 60; i++) {
      try {
        const r = await fetch(`http://127.0.0.1:${cdpPort}/json/list`);
        targets = await r.json();
        if (targets.some((t) => t.type === 'page')) break;
      } catch {}
      await sleep(250);
    }
    const page = targets && targets.find((t) => t.type === 'page');
    if (!page) throw new Error('Chrome CDP page target not found');

    ws = new WebSocket(page.webSocketDebuggerUrl);
    await new Promise((resolve, reject) => { ws.onopen = resolve; ws.onerror = reject; });

    let nextId = 1;
    const pending = new Map();
    ws.onmessage = (ev) => {
      const msg = JSON.parse(typeof ev.data === 'string' ? ev.data : Buffer.from(ev.data).toString());
      if (msg.id && pending.has(msg.id)) {
        const { resolve, reject } = pending.get(msg.id);
        pending.delete(msg.id);
        if (msg.error) reject(new Error(JSON.stringify(msg.error)));
        else resolve(msg.result);
      } else if (msg.method === 'Runtime.exceptionThrown') {
        res.exceptions.push(msg.params.exceptionDetails.text + ' ' + (msg.params.exceptionDetails.exception?.description || '').slice(0, 300));
      } else if (msg.method === 'Runtime.consoleAPICalled' && msg.params.type === 'error') {
        res.consoleErrors.push(msg.params.args.map((a) => a.value ?? a.description ?? '').join(' ').slice(0, 300));
      } else if (msg.method === 'Log.entryAdded' && msg.params.entry.level === 'error') {
        res.logErrors.push(`${msg.params.entry.source}: ${msg.params.entry.text}`.slice(0, 300));
      }
    };
    const send = (method, params = {}) => new Promise((resolve, reject) => {
      const id = nextId++;
      pending.set(id, { resolve, reject });
      ws.send(JSON.stringify({ id, method, params }));
    });
    const evalJs = async (expression) => {
      const r = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
      if (r.exceptionDetails) throw new Error('Eval exception: ' + JSON.stringify(r.exceptionDetails).slice(0, 400));
      return r.result.value;
    };

    await send('Page.enable');
    await send('Runtime.enable');
    await send('Log.enable');
    await send('Page.navigate', { url: `http://127.0.0.1:${port}/` });

    res.checks.mounted = await evalJs(`(async () => {
      for (let i = 0; i < 60; i++) {
        if (document.querySelector('#url-input')) return true;
        await new Promise(r => setTimeout(r, 150));
      }
      return false;
    })()`);

    if (mode === 'dev') {
      res.checks.healthConnected = await evalJs(`(async () => {
        for (let i = 0; i < 60; i++) {
          if (document.body.innerText.includes('后端已连接')) return true;
          await new Promise(r => setTimeout(r, 150));
        }
        return false;
      })()`);
    }

    res.checks.pasteTabClicked = await evalJs(`(() => {
      const b = document.querySelector('[data-input-tab="paste"]');
      if (b) b.click();
      return !!b;
    })()`);
    await sleep(350);

    const htmlSample = [
      '<html><head><title>深测文章Zeta</title></head><body>',
      '<article><h1>深测主标题Zeta</h1>',
      '<p>这是用于验证真实浏览器本地转换链路的第一段正文，包含足够多的文字以确保正文提取器将其识别为有效内容块而不会被误判为空壳。</p>',
      '<p>第二段正文继续补充实际技术细节，例如流水线顺序、样式表保留、基准地址注入以及任务列表勾选状态必须完整保留。</p>',
      '<p>第三段正文确保总字数充分超过阈值，并附带相对链接以便验证基准 URL 是否正确改写为原站绝对地址。</p>',
      '<pre><code class="language-python">def compute():\n    return 42\n</code></pre>',
      '<ul><li><input type="checkbox" checked disabled> 已完成事项甲</li><li><input type="checkbox" disabled> 待办事项乙</li></ul>',
      '<p>参考文档请见 <a href="./rel-doc">相对文档链接</a>。</p>',
      '</article><aside>右侧推广广告不应进入智能正文</aside></body></html>',
    ].join('');

    await evalJs(`(() => {
      const ta = document.querySelector('#paste-html-input');
      const bu = document.querySelector('#paste-base-url');
      if (!ta || !bu) return { found: false };
      const setVal = (el, proto, v) => {
        Object.getOwnPropertyDescriptor(proto, 'value').set.call(el, v);
        el.dispatchEvent(new Event('input', { bubbles: true }));
      };
      setVal(ta, HTMLTextAreaElement.prototype, ${JSON.stringify(htmlSample)});
      setVal(bu, HTMLInputElement.prototype, 'https://deep-probe.example.org/blog/post/');
      document.querySelector('#paste-submit-btn').click();
      return { found: true };
    })()`);

    res.checks.pasteMarkdown = await evalJs(`(async () => {
      const getMd = () => [...document.querySelectorAll('.cm-content')].map(e => e.innerText).find(t => t.includes('深测主标题Zeta') && t.includes('rel-doc')) || '';
      for (let i = 0; i < 80; i++) {
        const t = getMd();
        if (t.includes('深测主标题Zeta') && t.includes('rel-doc')) return { ok: true, text: t.slice(0, 1200) };
        await new Promise(r => setTimeout(r, 150));
      }
      return { ok: false, text: getMd(), editors: [...document.querySelectorAll('.cm-content')].map(e => e.innerText.slice(0, 200)), alerts: document.querySelector('[role="alert"]') ? document.querySelector('[role="alert"]').innerText : '' };
    })()`);

    const mdText = res.checks.pasteMarkdown && res.checks.pasteMarkdown.text ? res.checks.pasteMarkdown.text : '';
    res.checks.hasH1 = mdText.includes('深测主标题Zeta');
    res.checks.hasCheckbox = /- \[x\]/i.test(mdText) || mdText.includes('[x]');
    res.checks.hasAbsLink = mdText.includes('https://deep-probe.example.org/blog/post/rel-doc');
    res.checks.hasCode = mdText.includes('def compute') && mdText.includes('42');
    res.checks.noAdText = !mdText.includes('右侧推广广告不应进入智能正文');

    res.checks.switchModeWorks = await evalJs(`(async () => {
      const b = [...document.querySelectorAll('button')].find(x => x.textContent.trim() === '原始全文');
      if (!b) return false;
      b.click();
      await new Promise(r => setTimeout(r, 700));
      const texts = [...document.querySelectorAll('.cm-content')].map(e => e.innerText);
      return texts.some(t => t.includes('深测主标题Zeta')) && document.body.innerText.includes('深测主标题Zeta');
    })()`);

    res.checks.uncaughtExceptionsZero = res.exceptions.length === 0;
    // Ignore network fetch errors in preview mode when /api proxy isn't attached
    const realConsoleErrs = mode === 'preview'
      ? res.consoleErrors.filter((e) => !e.includes('Failed to load resource') && !e.includes('ERR_'))
      : res.consoleErrors;
    res.checks.consoleErrorsFilteredZero = realConsoleErrs.length === 0;
    res.filteredConsoleErrors = realConsoleErrs;

    const c = res.checks;
    const basePass = c.serverUp && c.mounted && c.pasteTabClicked && c.pasteMarkdown && c.pasteMarkdown.ok && c.hasH1 && c.hasCheckbox && c.hasAbsLink && c.hasCode && c.noAdText && c.switchModeWorks && c.uncaughtExceptionsZero && c.consoleErrorsFilteredZero;
    res.allPassed = Boolean(basePass && (mode === 'preview' ? true : c.healthConnected));
  } catch (e) {
    res.fatalError = String(e && e.stack ? e.stack : e);
  } finally {
    try { if (ws) ws.close(); } catch {}
    if (chrome) killTree(chrome.pid);
    killTree(srv.pid);
    await sleep(400);
    try { fs.rmSync(profileDir, { recursive: true, force: true }); } catch {}
  }
  fs.writeFileSync(outPath, JSON.stringify(res, null, 2), 'utf8');
  console.log(JSON.stringify({ mode, allPassed: res.allPassed, checks: { ...res.checks, pasteMarkdown: undefined }, exceptions: res.exceptions, filteredConsoleErrors: res.filteredConsoleErrors, fatalError: res.fatalError }));
}

main().then(() => process.exit(0)).catch((e) => { console.error(e); process.exit(1); });
