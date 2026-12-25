// Web2MD 步骤 6 无痕隔离 Chrome CDP 驱动（零第三方依赖，Node 24 内置 WebSocket / fetch）。
// 每个 launchBrowser() 均使用 --incognito + 全新临时 user-data-dir，结束后强杀进程树并清理临时目录，不触碰用户日常浏览器。

const { spawn, execSync } = require('child_process');
const fs = require('fs');
const os = require('os');
const path = require('path');
const net = require('net');

const CHROME = process.env.W2M_CHROME_PATH || 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';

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

function killTree(pid) {
  if (!pid) return;
  try {
    execSync(`taskkill /PID ${pid} /T /F`, { stdio: 'ignore' });
  } catch {}
}

async function rmDirWithRetry(dir) {
  for (let i = 0; i < 8; i++) {
    try {
      fs.rmSync(dir, { recursive: true, force: true });
      if (!fs.existsSync(dir)) return;
    } catch {}
    await sleep(300);
  }
}

async function launchBrowser(options = {}) {
  const cdpPort = await getFreePort();
  const profileDir = fs.mkdtempSync(path.join(os.tmpdir(), 'w2m-s6-incog-'));
  const downloadDir = options.downloadDir || path.join(profileDir, 'downloads');
  fs.mkdirSync(downloadDir, { recursive: true });

  const args = [
    '--headless=new',
    `--user-data-dir=${profileDir}`,
    '--disable-extensions',
    '--no-first-run',
    '--no-default-browser-check',
    '--disable-background-networking',
    '--no-proxy-server',
    '--window-size=1440,960',
    `--remote-debugging-port=${cdpPort}`,
    'about:blank',
  ];
  const chrome = spawn(CHROME, args, { windowsHide: true, stdio: 'ignore' });

  // 先连 browser 级 CDP：显式创建隔离 BrowserContext（等价 DevTools MCP isolatedContext，无共享插件/缓存，下载行为精确按 context 生效）
  let bws = null;
  let bNextId = 1;
  const bPending = new Map();
  async function browserSend(method, params = {}) {
    return new Promise((resolve, reject) => {
      const id = bNextId++;
      bPending.set(id, { resolve, reject });
      bws.send(JSON.stringify({ id, method, params }));
    });
  }

  let browserContextId = null;
  let target = null;
  try {
    let verObj = null;
    for (let i = 0; i < 60 && !verObj; i++) {
      try {
        verObj = await (await fetch(`http://127.0.0.1:${cdpPort}/json/version`)).json();
      } catch {
        await sleep(200);
      }
    }
    if (!verObj) throw new Error('Chrome /json/version not reachable');
    bws = new WebSocket(verObj.webSocketDebuggerUrl);
    bws.onmessage = (ev) => {
      const msg = JSON.parse(typeof ev.data === 'string' ? ev.data : Buffer.from(ev.data).toString());
      if (msg.id && bPending.has(msg.id)) {
        const { resolve: rs, reject: rj } = bPending.get(msg.id);
        bPending.delete(msg.id);
        if (msg.error) rj(new Error(msg.error.message || 'browser CDP error'));
        else rs(msg.result);
      }
    };
    await new Promise((resolve, reject) => {
      bws.onopen = resolve;
      bws.onerror = (e) => reject(new Error('browser WS error: ' + (e.message || 'unknown')));
    });
    const ctx = await browserSend('Target.createBrowserContext', { disposeOnDetach: true });
    browserContextId = ctx.browserContextId;
    const created = await browserSend('Target.createTarget', { url: 'about:blank', browserContextId });
    const newTargetId = created.targetId;

    for (let i = 0; i < 40; i++) {
      const r = await fetch(`http://127.0.0.1:${cdpPort}/json/list`);
      const targets = await r.json();
      target = targets.find((t) => t.type === 'page' && t.id === newTargetId);
      if (target) break;
      await sleep(150);
    }
    if (!target) throw new Error('isolated context page target not found');
  } catch (e) {
    killTree(chrome.pid);
    await rmDirWithRetry(profileDir);
    throw e;
  }

  const ws = new WebSocket(target.webSocketDebuggerUrl);
  await new Promise((resolve, reject) => {
    ws.onopen = resolve;
    ws.onerror = (e) => reject(new Error('WS connect error: ' + (e.message || 'unknown')));
  });

  let nextId = 1;
  const pending = new Map();
  const network = [];
  const netById = new Map();
  const consoleErrors = [];
  const pageErrors = [];
  const eventHandlers = new Map();

  ws.onmessage = (ev) => {
    const msg = JSON.parse(typeof ev.data === 'string' ? ev.data : Buffer.from(ev.data).toString());
    if (msg.id && pending.has(msg.id)) {
      const { resolve, reject } = pending.get(msg.id);
      pending.delete(msg.id);
      if (msg.error) reject(new Error(`${msg.error.message || 'CDP error'} (${JSON.stringify(msg.error)})`));
      else resolve(msg.result);
      return;
    }
    if (msg.method === 'Network.requestWillBeSent') {
      const p = msg.params;
      const rec = {
        requestId: p.requestId,
        url: p.request.url,
        method: p.request.method,
        postData: p.request.postData || null,
        headers: p.request.headers || {},
        timestamp: p.timestamp,
        status: null,
        mimeType: null,
        responseHeaders: null,
        failed: false,
        errorText: null,
      };
      network.push(rec);
      netById.set(p.requestId, rec);
      if (p.request.hasPostData && !p.request.postData) {
        send('Network.getRequestPostData', { requestId: p.requestId })
          .then((r) => {
            rec.postData = r.postData ? String(r.postData).slice(0, 2000) : null;
          })
          .catch(() => {});
      }
    } else if (msg.method === 'Network.responseReceived') {
      const rec = netById.get(msg.params.requestId);
      if (rec) {
        rec.status = msg.params.response.status;
        rec.mimeType = msg.params.response.mimeType;
        rec.responseHeaders = msg.params.response.headers || {};
      }
    } else if (msg.method === 'Network.loadingFailed') {
      const rec = netById.get(msg.params.requestId);
      if (rec) {
        rec.failed = true;
        rec.errorText = msg.params.errorText || '';
      }
    } else if (msg.method === 'Runtime.consoleAPICalled' && msg.params.type === 'error') {
      consoleErrors.push(msg.params.args.map((a) => a.value ?? a.description ?? '').join(' ').slice(0, 400));
    } else if (msg.method === 'Runtime.exceptionThrown') {
      pageErrors.push((msg.params.exceptionDetails.exception?.description || msg.params.exceptionDetails.text || '').slice(0, 400));
    }
    if (msg.method && eventHandlers.has(msg.method)) {
      for (const fn of eventHandlers.get(msg.method)) {
        try {
          fn(msg.params);
        } catch {}
      }
    }
  };

  const send = (method, params = {}) =>
    new Promise((resolve, reject) => {
      const id = nextId++;
      pending.set(id, { resolve, reject });
      ws.send(JSON.stringify({ id, method, params }));
    });

  await send('Page.enable');
  await send('Runtime.enable');
  await send('Network.enable');
  await send('DOM.enable');
  async function setDownloadDir(absDir) {
    fs.mkdirSync(absDir, { recursive: true });
    await browserSend('Browser.setDownloadBehavior', {
      behavior: 'allow',
      downloadPath: path.resolve(absDir),
      browserContextId,
      eventsEnabled: true,
    });
    return browserContextId;
  }

  await setDownloadDir(downloadDir);

  async function evalJs(expression) {
    const res = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
    if (res.exceptionDetails) {
      const desc = res.exceptionDetails.exception?.description || res.exceptionDetails.text || 'eval error';
      throw new Error(`页面脚本异常: ${desc}\n表达式: ${String(expression).slice(0, 300)}`);
    }
    return res.result ? res.result.value : undefined;
  }

  async function navigate(url) {
    await send('Page.navigate', { url });
    await waitFor('document.readyState === "complete"', 30000, 150);
  }

  async function waitFor(expr, timeoutMs = 15000, intervalMs = 150) {
    const start = Date.now();
    let lastErr = null;
    while (Date.now() - start < timeoutMs) {
      try {
        const ok = await evalJs(`Boolean(${expr})`);
        if (ok) return Date.now() - start;
      } catch (e) {
        lastErr = e;
      }
      await sleep(intervalMs);
    }
    let pageHint = '';
    try {
      pageHint = await evalJs('document.body ? document.body.innerText.slice(0, 500) : "(no body)"');
    } catch {}
    throw new Error(`waitFor 超时 (${timeoutMs}ms): ${expr}\n页面文本片段: ${pageHint}\nlastErr=${lastErr ? lastErr.message : 'none'}`);
  }

  async function click(selector) {
    const ok = await evalJs(`(() => {
      const el = document.querySelector(${JSON.stringify(selector)});
      if (!el) return false;
      el.scrollIntoView({ block: 'center' });
      el.click();
      return true;
    })()`);
    if (!ok) throw new Error(`click 未找到元素: ${selector}`);
  }

  async function setValue(selector, value) {
    const ok = await evalJs(`(() => {
      const el = document.querySelector(${JSON.stringify(selector)});
      if (!el) return false;
      const proto = el instanceof HTMLTextAreaElement ? HTMLTextAreaElement.prototype
        : el instanceof HTMLSelectElement ? HTMLSelectElement.prototype
        : HTMLInputElement.prototype;
      const desc = Object.getOwnPropertyDescriptor(proto, 'value');
      if (desc && desc.set) desc.set.call(el, ${JSON.stringify(value)});
      else el.value = ${JSON.stringify(value)};
      el.dispatchEvent(new Event('input', { bubbles: true }));
      el.dispatchEvent(new Event('change', { bubbles: true }));
      return true;
    })()`);
    if (!ok) throw new Error(`setValue 未找到元素: ${selector}`);
  }

  async function setFiles(selector, filePaths) {
    const doc = await send('DOM.getDocument', { depth: 0 });
    const q = await send('DOM.querySelector', { nodeId: doc.root.nodeId, selector });
    if (!q.nodeId) throw new Error(`setFiles 未找到文件输入框: ${selector}`);
    await send('DOM.setFileInputFiles', { nodeId: q.nodeId, files: filePaths.map((p) => path.resolve(p)) });
  }

  async function setChecked(selector, want) {
    const cur = await evalJs(`(() => { const el = document.querySelector(${JSON.stringify(selector)}); return el ? Boolean(el.checked) : null; })()`);
    if (cur === null) throw new Error(`setChecked 未找到 checkbox: ${selector}`);
    if (cur !== Boolean(want)) await click(selector);
    await sleep(50);
  }

  const iframeSessions = new Map(); // targetId -> { ws, send }

  function getIframeSession(targetId, wsUrl) {
    const cached = iframeSessions.get(targetId);
    if (cached && cached.ws.readyState === WebSocket.OPEN) return Promise.resolve(cached);
    const p = new Promise((resolve, reject) => {
      const iws = new WebSocket(wsUrl);
      let idSeq = 1;
      const pend = new Map();
      iws.onmessage = (ev) => {
        const msg = JSON.parse(typeof ev.data === 'string' ? ev.data : Buffer.from(ev.data).toString());
        if (msg.id && pend.has(msg.id)) {
          const { resolve: rs, reject: rj } = pend.get(msg.id);
          pend.delete(msg.id);
          if (msg.error) rj(new Error(msg.error.message || 'iframe CDP error'));
          else rs(msg.result);
        }
      };
      iws.onopen = () => {
        const isend = (method, params = {}) =>
          new Promise((rs, rj) => {
            const id = idSeq++;
            pend.set(id, { resolve: rs, reject: rj });
            iws.send(JSON.stringify({ id, method, params }));
          });
        const entry = { ws: iws, send: isend };
        iframeSessions.set(targetId, entry);
        resolve(entry);
      };
      iws.onerror = (e) => reject(new Error('iframe WS error: ' + (e.message || 'unknown')));
    });
    iframeSessions.set(targetId, { ws: { readyState: WebSocket.CONNECTING }, readyPromise: p });
    const existing = iframeSessions.get(targetId);
    return existing.readyPromise || p;
  }

  async function evalInIframe(selector, expression, timeoutMs = 10000) {
    const start = Date.now();
    let lastErr = null;
    while (Date.now() - start < timeoutMs) {
      try {
        const doc = await send('DOM.getDocument', { depth: 0 });
        const q = await send('DOM.querySelector', { nodeId: doc.root.nodeId, selector });
        if (!q.nodeId) throw new Error(`evalInIframe 未找到 iframe: ${selector}`);
        const desc = await send('DOM.describeNode', { nodeId: q.nodeId });
        const frameId = desc.node.frameId;
        if (!frameId) throw new Error(`evalInIframe 元素无 frameId: ${selector}`);

        // sandbox 不含 allow-same-origin 的 srcdoc iframe 在 Chrome 中常为 OOPIF 独立 target
        const listRes = await fetch(`http://127.0.0.1:${cdpPort}/json/list`);
        const targets = await listRes.json();
        const iTarget = targets.find((t) => t.type === 'iframe' && t.id === frameId);
        let res;
        if (iTarget) {
          const sess = await getIframeSession(frameId, iTarget.webSocketDebuggerUrl);
          res = await sess.send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
        } else {
          const world = await send('Page.createIsolatedWorld', { frameId, worldName: 'w2m-s6-verify' });
          res = await send('Runtime.evaluate', {
            contextId: world.executionContextId,
            expression,
            awaitPromise: true,
            returnByValue: true,
          });
        }
        if (res.exceptionDetails) {
          throw new Error(`iframe 脚本异常: ${res.exceptionDetails.exception?.description || res.exceptionDetails.text}`);
        }
        return res.result ? res.result.value : undefined;
      } catch (e) {
        lastErr = e;
        await sleep(200);
      }
    }
    throw lastErr || new Error(`evalInIframe 超时: ${selector}`);
  }

  async function getMarkdown() {
    return evalJs(`(() => {
      const root = document.querySelector('[data-testid="right-panel"]');
      if (!root) return '';
      const candidates = root.querySelectorAll('div, textarea');
      for (const el of candidates) {
        const k = Object.keys(el).find((key) => key.startsWith('__reactFiber$'));
        let f = k ? el[k] : null;
        let depth = 0;
        while (f && depth < 15) {
          if (f.memoizedProps && typeof f.memoizedProps.value === 'string' && f.memoizedProps.language === 'markdown') {
            return f.memoizedProps.value;
          }
          f = f.return;
          depth++;
        }
      }
      const ed = root.querySelector('.cm-editor');
      if (ed) {
        if (ed.cmView && ed.cmView.view && ed.cmView.view.state) return ed.cmView.view.state.doc.toString();
        if (ed.cmView && ed.cmView.state && ed.cmView.state.doc) return ed.cmView.state.doc.toString();
      }
      const cm = root.querySelector('.cm-content');
      return cm ? cm.textContent || '' : '';
    })()`);
  }

  async function editMarkdown(nextText) {
    // 聚焦 CodeMirror 后用剪贴板粘贴/全选替换或 CDP Input.insertText 不可靠于大文本；直接调用 React onChange 对应 contenteditable 输入模拟
    return evalJs(`(() => {
      const root = document.querySelector('[data-testid="right-panel"]');
      const cm = root && root.querySelector('.cm-content');
      if (!cm) return false;
      cm.focus();
      const sel = window.getSelection();
      const range = document.createRange();
      range.selectNodeContents(cm);
      sel.removeAllRanges();
      sel.addRange(range);
      return document.execCommand('insertText', false, ${JSON.stringify(nextText)});
    })()`);
  }

  async function screenshot(filePath) {
    fs.mkdirSync(path.dirname(filePath), { recursive: true });
    const r = await send('Page.captureScreenshot', { format: 'png' });
    fs.writeFileSync(filePath, Buffer.from(r.data, 'base64'));
    return filePath;
  }

  function getNetwork(filterFn) {
    return filterFn ? network.filter(filterFn) : network.slice();
  }

  function clearNetwork() {
    network.length = 0;
    netById.clear();
  }

  async function close() {
    for (const entry of iframeSessions.values()) {
      try {
        if (entry.ws && typeof entry.ws.close === 'function') entry.ws.close();
      } catch {}
    }
    iframeSessions.clear();
    try {
      if (bws) bws.close();
    } catch {}
    try {
      ws.close();
    } catch {}
    killTree(chrome.pid);
    await sleep(300);
    await rmDirWithRetry(profileDir);
  }

  return {
    cdpPort,
    profileDir,
    downloadDir,
    send,
    evalJs,
    evalInIframe,
    navigate,
    waitFor,
    click,
    setValue,
    setFiles,
    setChecked,
    getMarkdown,
    editMarkdown,
    screenshot,
    getNetwork,
    clearNetwork,
    consoleErrors,
    pageErrors,
    sleep,
    setDownloadDir,
    close,
    onEvent(method, handler) {
      if (!eventHandlers.has(method)) eventHandlers.set(method, new Set());
      eventHandlers.get(method).add(handler);
    },
  };
}

module.exports = { launchBrowser, sleep, killTree };
