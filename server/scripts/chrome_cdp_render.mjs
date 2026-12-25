// SPA 空壳本机 Chrome CDP 渲染助手（零第三方依赖：仅 Node 内置模块与 Node >=22 全局 WebSocket）。
// 通过 stdin 接收 JSON 参数（避免 URL query 出现在 OS 命令行 argv 中），stdout 仅输出一份 JSON 结果。
import { spawn, execFileSync } from 'node:child_process';
import fs from 'node:fs';
import dns from 'node:dns';
import net from 'node:net';
import { pathToFileURL } from 'node:url';

const IS_WIN = process.platform === 'win32';

export function createPolicyBlocks() {
  const always = new net.BlockList();
  for (const [subnet, prefix] of [
    ['0.0.0.0', 8],
    ['169.254.0.0', 16],
    ['224.0.0.0', 4],
    ['255.255.255.255', 32],
  ]) always.addSubnet(subnet, prefix, 'ipv4');
  for (const [subnet, prefix] of [
    ['fe80::', 10],
    ['::', 128],
    ['ff00::', 8],
  ]) always.addSubnet(subnet, prefix, 'ipv6');

  const privateOnly = new net.BlockList();
  for (const [subnet, prefix] of [
    ['127.0.0.0', 8],
    ['10.0.0.0', 8],
    ['172.16.0.0', 12],
    ['192.168.0.0', 16],
    ['100.64.0.0', 10],
  ]) privateOnly.addSubnet(subnet, prefix, 'ipv4');
  for (const [subnet, prefix] of [
    ['::1', 128],
    ['fc00::', 7],
  ]) privateOnly.addSubnet(subnet, prefix, 'ipv6');

  const nonGlobal = new net.BlockList();
  for (const [subnet, prefix] of [
    ['192.0.0.0', 24],
    ['192.0.2.0', 24],
    ['192.88.99.0', 24],
    ['198.18.0.0', 15],
    ['198.51.100.0', 24],
    ['203.0.113.0', 24],
    ['240.0.0.0', 4],
  ]) nonGlobal.addSubnet(subnet, prefix, 'ipv4');
  for (const [subnet, prefix] of [
    ['100::', 64],
    ['2001:db8::', 32],
    ['2001:2::', 48],
    ['2001:10::', 28],
  ]) nonGlobal.addSubnet(subnet, prefix, 'ipv6');

  return { always, privateOnly, nonGlobal };
}

function normalizeIpString(ipRaw) {
  if (typeof ipRaw !== 'string') return '';
  let ip = ipRaw.trim().toLowerCase();
  const pct = ip.indexOf('%');
  if (pct >= 0) ip = ip.slice(0, pct);
  if (ip.startsWith('::ffff:')) {
    const tail = ip.slice(7);
    if (net.isIP(tail) === 4) return tail;
    if (/^[0-9a-f]{1,4}:[0-9a-f]{1,4}$/.test(tail)) {
      const [hi, lo] = tail.split(':').map((h) => parseInt(h, 16));
      const v = (hi << 16) | lo;
      return [(v >>> 24) & 255, (v >>> 16) & 255, (v >>> 8) & 255, v & 255].join('.');
    }
  }
  return ip;
}

export function isIpAllowedByPolicy(blocks, ipInput, allowPrivate) {
  const ip = normalizeIpString(ipInput);
  const ver = net.isIP(ip);
  if (!ver) return false;
  const family = ver === 4 ? 'ipv4' : 'ipv6';
  if (blocks.always.check(ip, family)) return false;
  if (blocks.privateOnly.check(ip, family)) return Boolean(allowPrivate);
  if (blocks.nonGlobal.check(ip, family)) return false;
  return true;
}

function sanitizeErrorText(text) {
  return String(text || '')
    .replace(/https?:\/\/[^\s"'`<>]+/gi, '<url>')
    .slice(0, 300);
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

// 在目标页面上下文执行的纯函数（无外部闭包依赖，经 .toString() 注入 Runtime.evaluate）
function collectRenderedSnapshotInPage() {
  const models = {};
  try {
    if (window.monaco && window.monaco.editor && typeof window.monaco.editor.getModels === 'function') {
      const ms = window.monaco.editor.getModels() || [];
      for (const m of ms) {
        const uri = m && m.uri ? m.uri.toString() : '';
        if (uri) {
          models[uri] = {
            value: typeof m.getValue === 'function' ? m.getValue() : '',
            lang: m.getLanguageId ? m.getLanguageId() : '',
          };
        }
      }
    }
  } catch (e) {
    void e;
  }
  const bodyChars = (document.body && document.body.innerText ? document.body.innerText : '').replace(/\s+/g, '').length;
  const clone = document.documentElement.cloneNode(true);
  const usedUris = new Set();
  let materializedCount = 0;
  const editors = Array.from(clone.querySelectorAll('.monaco-editor')).filter(
    (ed) => !ed.parentElement || !ed.parentElement.closest('.monaco-editor'),
  );
  for (const ed of editors) {
    const uri = ed.getAttribute('data-uri') || '';
    const m = uri ? models[uri] : null;
    if (m && typeof m.value === 'string' && m.value.trim().length > 0) {
      if (usedUris.has(uri)) {
        if (ed.parentNode) ed.parentNode.removeChild(ed);
        continue;
      }
      usedUris.add(uri);
      const pre = document.createElement('pre');
      const code = document.createElement('code');
      const rawLang = String(m.lang || '').trim().toLowerCase();
      if (/^[a-z0-9+#._-]{1,24}$/.test(rawLang) && ['plaintext', 'plain', 'text'].indexOf(rawLang) < 0) {
        code.setAttribute('data-code-lang', rawLang);
      }
      code.textContent = m.value.replace(/\r\n?/g, '\n');
      pre.appendChild(code);
      if (ed.parentNode) {
        ed.parentNode.replaceChild(pre, ed);
        materializedCount++;
      }
    }
  }
  const html = '<!DOCTYPE html>\n' + clone.outerHTML;
  return {
    html,
    finalUrl: location.href,
    title: document.title || '',
    visibleChars: bodyChars,
    materializedCount,
  };
}

async function readStdinJson() {
  const chunks = [];
  for await (const c of process.stdin) chunks.push(Buffer.from(c));
  return JSON.parse(Buffer.concat(chunks).toString('utf8'));
}

async function runRender(input) {
  const started = Date.now();
  const timeoutMs = Math.max(4000, Number(input.timeoutMs) || 12000);
  const deadline = started + timeoutMs - 400;
  const remainingMs = () => Math.max(1000, deadline - Date.now());
  const url = String(input.url || '');
  const u0 = new URL(url);
  if ((u0.protocol !== 'http:' && u0.protocol !== 'https:') || u0.username || u0.password) {
    throw new Error('INVALID_URL_SCHEME_OR_USERINFO');
  }
  const chromePath = String(input.chromePath || '');
  const userDataDir = String(input.userDataDir || '');
  const allowPrivate = Boolean(input.allowPrivate);
  const maxBytes = Number(input.maxBytes) || 10 * 1024 * 1024;
  fs.mkdirSync(userDataDir, { recursive: true });

  const chromeArgs = [
    '--headless=new',
    '--no-first-run',
    '--no-default-browser-check',
    '--disable-extensions',
    '--disable-background-networking',
    '--disable-sync',
    '--disable-component-update',
    '--disable-domain-reliability',
    '--disable-features=Translate,OptimizationHints,MediaRouter,InterestFeedContentSuggestions',
    '--no-proxy-server',
    '--disable-dev-shm-usage',
    '--window-size=1440,1000',
    `--user-data-dir=${userDataDir}`,
    '--remote-debugging-port=0',
    '--remote-allow-origins=*',
  ];
  if (input.userAgent && typeof input.userAgent === 'string') chromeArgs.push(`--user-agent=${input.userAgent}`);
  chromeArgs.push('about:blank');

  const chrome = spawn(chromePath, chromeArgs, {
    stdio: ['ignore', 'ignore', 'pipe'],
    windowsHide: true,
    detached: !IS_WIN,
  });

  let killed = false;
  const killChromeTree = () => {
    if (killed) return;
    killed = true;
    if (chrome.pid) {
      try {
        if (IS_WIN) {
          execFileSync('taskkill', ['/PID', String(chrome.pid), '/T', '/F'], { stdio: 'ignore', timeout: 5000, windowsHide: true });
        } else {
          try { process.kill(-chrome.pid, 'SIGKILL'); } catch { chrome.kill('SIGKILL'); }
        }
      } catch {
        try { chrome.kill('SIGKILL'); } catch { /* already exited */ }
      }
    }
  };
  const cleanupProfile = () => {
    try {
      fs.rmSync(userDataDir, { recursive: true, force: true, maxRetries: 6, retryDelay: 120 });
    } catch { /* best effort */ }
  };
  const onSignal = () => {
    killChromeTree();
    cleanupProfile();
    process.exit(143);
  };
  process.on('SIGTERM', onSignal);
  process.on('SIGINT', onSignal);
  process.on('exit', killChromeTree);

  const wsUrlPromise = new Promise((resolve, reject) => {
    let stderrBuf = '';
    let settled = false;
    const timer = setTimeout(() => {
      if (!settled) { settled = true; reject(new Error('CHROME_DEVTOOLS_ENDPOINT_TIMEOUT')); }
    }, Math.min(6000, timeoutMs - 1500));
    timer.unref?.();
    chrome.stderr.on('data', (chunk) => {
      stderrBuf = (stderrBuf + chunk.toString('utf8')).slice(-65536);
      const m = stderrBuf.match(/DevTools listening on (ws:\/\/[^\s]+)/);
      if (m && !settled) {
        settled = true;
        clearTimeout(timer);
        resolve(m[1]);
      }
    });
    chrome.on('exit', (code) => {
      if (!settled) { settled = true; clearTimeout(timer); reject(new Error(`CHROME_EXITED_EARLY:${code}`)); }
    });
    chrome.on('error', (err) => {
      if (!settled) { settled = true; clearTimeout(timer); reject(err); }
    });
  });

  const blocks = createPolicyBlocks();
  const hostCache = new Map();
  const activeSessions = new Set();
  let ws = null;

  try {
    const browserWsUrl = await wsUrlPromise;
    ws = new WebSocket(browserWsUrl);
    ws.binaryType = 'arraybuffer';

    let nextId = 1;
    const pending = new Map();
    let closedReject = null;
    const closedPromise = new Promise((_, reject) => { closedReject = reject; });

    ws.addEventListener('message', (ev) => {
      let msg;
      try {
        const raw = typeof ev.data === 'string' ? ev.data : Buffer.from(ev.data).toString('utf8');
        msg = JSON.parse(raw);
      } catch {
        return;
      }
      if (msg.id && pending.has(msg.id)) {
        const p = pending.get(msg.id);
        pending.delete(msg.id);
        clearTimeout(p.timer);
        if (msg.error) p.reject(new Error(msg.error.message || 'CDP_COMMAND_ERROR'));
        else p.resolve(msg.result || {});
        return;
      }
      if (msg.method === 'Fetch.requestPaused' && msg.sessionId && activeSessions.has(msg.sessionId)) {
        void handlePaused(msg.sessionId, msg.params || {});
      }
    });
    ws.addEventListener('close', () => {
      for (const [, p] of pending) { clearTimeout(p.timer); p.reject(new Error('CDP_SOCKET_CLOSED')); }
      pending.clear();
      if (closedReject) closedReject(new Error('CDP_SOCKET_CLOSED'));
    });
    ws.addEventListener('error', () => {
      if (closedReject) closedReject(new Error('CDP_SOCKET_ERROR'));
    });

    const openPromise = new Promise((resolve, reject) => {
      ws.addEventListener('open', resolve, { once: true });
      ws.addEventListener('error', () => reject(new Error('CDP_WS_OPEN_ERROR')), { once: true });
    });
    await Promise.race([openPromise, closedPromise]);

    function send(method, params = {}, sessionId, cmdTimeoutMs = 8000) {
      const id = nextId++;
      const payload = { id, method, params };
      if (sessionId) payload.sessionId = sessionId;
      return new Promise((resolve, reject) => {
        const timer = setTimeout(() => {
          if (pending.has(id)) {
            pending.delete(id);
            reject(new Error(`CDP_CMD_TIMEOUT:${method}`));
          }
        }, Math.max(500, cmdTimeoutMs));
        timer.unref?.();
        pending.set(id, { resolve, reject, timer });
        try {
          ws.send(JSON.stringify(payload));
        } catch (err) {
          clearTimeout(timer);
          pending.delete(id);
          reject(err);
        }
      });
    }

    function sendFireAndForget(method, params, sessionId) {
      if (!ws || ws.readyState !== WebSocket.OPEN) return;
      try {
        ws.send(JSON.stringify({ id: nextId++, method, params, sessionId }));
      } catch { /* socket closing */ }
    }

    async function checkHostAllowed(hostRaw) {
      let host = String(hostRaw || '').toLowerCase();
      if (host.startsWith('[') && host.endsWith(']')) host = host.slice(1, -1);
      if (!host) return false;
      if (net.isIP(host)) return isIpAllowedByPolicy(blocks, host, allowPrivate);
      if (host === 'localhost' || host.endsWith('.localhost')) return allowPrivate;
      const key = `${host}|${allowPrivate ? 1 : 0}`;
      if (!hostCache.has(key)) {
        const p = (async () => {
          let timer;
          try {
            const infos = await Promise.race([
              dns.promises.lookup(host, { all: true, verbatim: true }),
              new Promise((_, rej) => { timer = setTimeout(() => rej(new Error('__DNS_TIMEOUT__')), 2200); timer.unref?.(); }),
            ]);
            if (!Array.isArray(infos) || infos.length === 0) return true;
            return infos.every((info) => isIpAllowedByPolicy(blocks, info.address, allowPrivate));
          } catch (err) {
            return String(err && err.message).includes('__DNS_TIMEOUT__') ? false : true;
          } finally {
            if (timer) clearTimeout(timer);
          }
        })();
        hostCache.set(key, p);
      }
      try {
        return await Promise.race([
          hostCache.get(key),
          sleep(2600).then(() => false),
        ]);
      } catch {
        return false;
      }
    }

    async function handlePaused(sessionId, params) {
      const requestId = params.requestId;
      let replied = false;
      const reply = (method, extra) => {
        if (replied) return;
        replied = true;
        sendFireAndForget(method, { requestId, ...extra }, sessionId);
      };
      try {
        const rawUrl = (params.request && params.request.url) || '';
        if (rawUrl.startsWith('data:') || rawUrl.startsWith('blob:')) {
          reply('Fetch.continueRequest', {});
          return;
        }
        const u = new URL(rawUrl);
        if (u.protocol !== 'http:' && u.protocol !== 'https:') {
          reply('Fetch.failRequest', { errorReason: 'BlockedByClient' });
          return;
        }
        if (u.username || u.password) {
          reply('Fetch.failRequest', { errorReason: 'BlockedByClient' });
          return;
        }
        const allowed = await checkHostAllowed(u.hostname);
        if (allowed) reply('Fetch.continueRequest', {});
        else reply('Fetch.failRequest', { errorReason: 'AccessDenied' });
      } catch {
        reply('Fetch.failRequest', { errorReason: 'BlockedByClient' });
      }
    }

    const ctxRes = await send('Target.createBrowserContext', { disposeOnDetach: true }, undefined, Math.min(8000, remainingMs()));
    const browserContextId = ctxRes.browserContextId;
    const targetRes = await send(
      'Target.createTarget',
      { url: 'about:blank', browserContextId, width: 1440, height: 1000 },
      undefined,
      Math.min(8000, remainingMs()),
    );
    const targetId = targetRes.targetId;
    const attRes = await send('Target.attachToTarget', { targetId, flatten: true }, undefined, Math.min(8000, remainingMs()));
    const sessionId = attRes.sessionId;
    activeSessions.add(sessionId);

    await send('Page.enable', {}, sessionId, 5000);
    await send('Runtime.enable', {}, sessionId, 5000);
    await send('Fetch.enable', { patterns: [{ urlPattern: '*' }] }, sessionId, 5000);
    await send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 1000, deviceScaleFactor: 1, mobile: false }, sessionId, 5000);

    const nav = await send('Page.navigate', { url }, sessionId, Math.min(10000, remainingMs()));
    if (nav && nav.errorText && nav.errorText !== 'net::ERR_ABORTED') {
      throw new Error(`NAV_FAILED:${nav.errorText}`);
    }

    // 可见文本稳定轮询（通用正文稳定判定，不绑定站点私有选择器）
    const readyDeadline = Math.min(deadline - 3000, Date.now() + Math.min(7500, Math.floor(timeoutMs * 0.62)));
    let lastChars = -1;
    let stableHits = 0;
    while (Date.now() < readyDeadline) {
      await sleep(250);
      try {
        const r = await send('Runtime.evaluate', {
          expression: `(() => ({ ready: document.readyState !== 'loading', chars: (document.body && document.body.innerText ? document.body.innerText : '').replace(/\\s+/g, '').length, href: location.href }))()`,
          returnByValue: true,
        }, sessionId, Math.min(2500, Math.max(800, readyDeadline - Date.now())));
        const info = (r.result && r.result.value) || {};
        const chars = Number(info.chars) || 0;
        stableHits = chars === lastChars ? stableHits + 1 : 0;
        lastChars = chars;
        if (info.ready && chars >= 150 && stableHits >= 3) break;
      } catch {
        if (Date.now() >= readyDeadline) break;
      }
    }

    // 有界懒加载滚动 + 回到顶部（超时或异常不丢弃已就绪正文，尽力继续快照）
    const scrollBudget = Math.min(3200, Math.max(1200, Math.floor(remainingMs() * 0.35)));
    const scrollExpr = `(async () => {
      const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
      const maxY = Math.max(0, document.body ? document.body.scrollHeight - window.innerHeight : 0);
      const steps = Math.min(18, Math.max(4, Math.ceil(maxY / 900)));
      for (let i = 1; i <= steps; i++) {
        window.scrollTo(0, Math.round((maxY * i) / steps));
        await sleep(65);
      }
      window.scrollTo(0, 0);
      await sleep(260);
      return true;
    })()`;
    try {
      await send('Runtime.evaluate', { expression: scrollExpr, awaitPromise: true, returnByValue: true }, sessionId, scrollBudget);
    } catch { /* best effort lazy trigger */ }

    const snap = await send('Runtime.evaluate', {
      expression: `(${collectRenderedSnapshotInPage.toString()})()`,
      returnByValue: true,
      awaitPromise: false,
    }, sessionId, Math.min(7000, Math.max(3000, remainingMs())));
    const val = snap.result && snap.result.value;
    if (!val || typeof val.html !== 'string' || !val.html) throw new Error('SNAPSHOT_EMPTY');
    if (String(val.finalUrl || '').startsWith('chrome-error://')) throw new Error('CHROME_ERROR_PAGE');

    clearTimeout(overallSafetyTimer);
    process.removeListener('SIGTERM', onSignal);
    process.removeListener('SIGINT', onSignal);
    try { activeSessions.delete(sessionId); } catch { /* noop */ }
    try { ws.close(); } catch { /* noop */ }
    killChromeTree();
    cleanupProfile();

    const byteLen = Buffer.byteLength(val.html, 'utf8');
    if (byteLen > maxBytes) throw new Error('RENDER_HTML_TOO_LARGE');
    fs.writeSync(1, JSON.stringify({
      html: val.html,
      finalUrl: val.finalUrl,
      title: val.title,
      visibleChars: Number(val.visibleChars) || 0,
      materializedCount: Number(val.materializedCount) || 0,
    }));
    process.exit(0);
  } catch (err) {
    try { if (ws) ws.close(); } catch { /* noop */ }
    killChromeTree();
    cleanupProfile();
    throw err;
  }
}

let overallSafetyTimer = null;

async function mainEntry() {
  const input = await readStdinJson();
  const hardTimeoutMs = Math.max(5000, (Number(input.timeoutMs) || 12000) + 800);
  overallSafetyTimer = setTimeout(() => {
    process.stderr.write('RENDER_HARD_TIMEOUT\n');
    process.exit(2);
  }, hardTimeoutMs);
  overallSafetyTimer.unref?.();
  await runRender(input);
  clearTimeout(overallSafetyTimer);
}

const invokedDirectly = process.argv.includes('--run-render') && Boolean(process.argv[1]) && import.meta.url === pathToFileURL(process.argv[1]).href;
if (invokedDirectly) {
  mainEntry().catch((err) => {
    process.stderr.write(`RENDER_FAIL:${sanitizeErrorText(err && err.message ? err.message : err)}\n`);
    process.exit(1);
  });
}
