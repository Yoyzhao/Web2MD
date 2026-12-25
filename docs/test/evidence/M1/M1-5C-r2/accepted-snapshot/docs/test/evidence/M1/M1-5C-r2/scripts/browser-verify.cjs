// M1-5C-r2 Bug-002 真实 Chrome 无痕验证：
// 1) 开发态 5180（StrictMode）首屏无 net::ERR_ABORTED 且徽标 <1s 变绿
// 2) 正式构建 18080 同源页面无 ERR_ABORTED 且徽标 <1s 变绿
// 3) 断连负向：拦截 /api/v1/health 失败时徽标正确转离线，解除拦截后恢复在线（不回归离线检测能力）
// 用法：从仓库根目录运行 node browser-verify.cjs（需 5180 与 18080 在线，复用不重启）
const { spawn, execSync } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const net = require('node:net');

const CHROME = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const OUT_DIR = path.join(process.cwd(), 'docs/test/evidence/M1/M1-5C-r2');

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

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

function killTree(pid) {
  if (!pid) return;
  try {
    execSync(`taskkill /PID ${pid} /T /F`, { stdio: 'ignore' });
  } catch {}
}

function connectWs(wsUrl) {
  return new Promise((resolve, reject) => {
    const ws = new WebSocket(wsUrl);
    ws.onopen = () => {
      let nextId = 1;
      const pending = new Map();
      const handlers = [];
      ws.onmessage = (ev) => {
        const msg = JSON.parse(typeof ev.data === 'string' ? ev.data : ev.data.toString('utf8'));
        if (msg.id && pending.has(msg.id)) {
          const { resolve: res, reject: rej } = pending.get(msg.id);
          pending.delete(msg.id);
          if (msg.error) rej(new Error(JSON.stringify(msg.error)));
          else res(msg.result);
        } else if (msg.method) {
          for (const fn of handlers) fn(msg.method, msg.params || {});
        }
      };
      ws.onclose = () => {
        for (const p of pending.values()) p.reject(new Error('WS closed'));
        pending.clear();
      };
      resolve({
        send(method, params = {}) {
          return new Promise((res, rej) => {
            const id = nextId++;
            pending.set(id, { resolve: res, reject: rej });
            ws.send(JSON.stringify({ id, method, params }));
          });
        },
        on(fn) {
          handlers.push(fn);
        },
        close() {
          try { ws.close(); } catch {}
        },
      });
    };
    ws.onerror = reject;
  });
}

const WATCH_SCRIPT = `
window.__healthWatch = { firstOnlineAt: null };
const timer = setInterval(() => {
  const b = document.querySelector('[data-testid="health-badge"]');
  if (b && b.getAttribute('data-online') === 'true') {
    window.__healthWatch.firstOnlineAt = performance.now();
    clearInterval(timer);
  }
}, 5);
setTimeout(() => clearInterval(timer), 10000);
`;

async function measureHealthyTarget(browserWs, url, label) {
  const { targetId } = await browserWs.send('Target.createTarget', { url: 'about:blank' });
  const targets = await (await fetch('http://127.0.0.1:' + browserWs.cdpPort + '/json/list')).json();
  const t = targets.find((x) => x.id === targetId);
  const c = await connectWs(t.webSocketDebuggerUrl);
  const state = {
    label,
    url,
    healthRequests: 0,
    healthFailedOrAborted: [],
    errAbortedInLog: [],
    consoleErrors: [],
    uncaughtExceptions: [],
    watch: null,
    badgeAtEnd: null,
    passed: false,
  };
  try {
    c.on((method, p) => {
      if (method === 'Network.requestWillBeSent' && p.request && p.request.url.includes('/api/v1/health')) {
        state.healthRequests += 1;
      }
      if (method === 'Network.loadingFailed') {
        // 记录所有失败请求（含 requestId 关联或 errorText），health 失败按 canceled/errorText 归入
        if (p.errorText === 'net::ERR_ABORTED' || p.canceled) {
          state.healthFailedOrAborted.push({ errorText: p.errorText, canceled: p.canceled, requestId: p.requestId });
        }
      }
      if (method === 'Log.entryAdded' && p.entry) {
        if (String(p.entry.text).includes('ERR_ABORTED')) state.errAbortedInLog.push(p.entry.text);
      }
      if (method === 'Runtime.consoleAPICalled' && p.type === 'error') {
        state.consoleErrors.push((p.args || []).map((a) => a.value || a.description || '').join(' '));
      }
      if (method === 'Runtime.exceptionThrown') state.uncaughtExceptions.push(p.exceptionDetails.text);
    });
    await c.send('Page.enable');
    await c.send('Runtime.enable');
    await c.send('Log.enable');
    await c.send('Network.enable');
    await c.send('Page.addScriptToEvaluateOnNewDocument', { source: WATCH_SCRIPT });
    await c.send('Page.navigate', { url });
    // 观察 6 秒：覆盖 StrictMode 首轮 + 旧版会触发的 5s 周期点
    await sleep(6000);
    const evalRes = await c.send('Runtime.evaluate', {
      expression: `JSON.stringify({
        watch: window.__healthWatch,
        badgeOnline: document.querySelector('[data-testid="health-badge"]')?.getAttribute('data-online'),
        badgeText: document.getElementById('health-label')?.textContent
      })`,
      returnByValue: true,
    });
    const parsed = JSON.parse(evalRes.result.value);
    state.watch = parsed.watch;
    state.badgeAtEnd = { online: parsed.badgeOnline, text: parsed.badgeText };
    // healthRequests 过滤本次导航期间 aborted 的 loadingFailed（按时间窗内全部收集）
    state.passed =
      state.errAbortedInLog.length === 0 &&
      state.healthFailedOrAborted.length === 0 &&
      state.uncaughtExceptions.length === 0 &&
      state.healthRequests === 2 && // 立即首检 1 次 + 5s 周期第 2 次，StrictMode 下未多刷/未取消重发
      parsed.watch.firstOnlineAt !== null &&
      parsed.watch.firstOnlineAt < 1000 &&
      parsed.badgeOnline === 'true';
  } finally {
    c.close();
    await browserWs.send('Target.closeTarget', { targetId }).catch(() => {});
  }
  return state;
}

async function measureOfflineRecovery(browserWs, url) {
  const { targetId } = await browserWs.send('Target.createTarget', { url: 'about:blank' });
  const targets = await (await fetch('http://127.0.0.1:' + browserWs.cdpPort + '/json/list')).json();
  const t = targets.find((x) => x.id === targetId);
  const c = await connectWs(t.webSocketDebuggerUrl);
  const res = { url, offlineObserved: false, recoveredOnline: false, passed: false };
  try {
    await c.send('Page.enable');
    await c.send('Runtime.enable');
    await c.send('Fetch.enable', { patterns: [{ urlPattern: '*://127.0.0.1:*/api/v1/health*' }] });
    c.on((method, p) => {
      if (method === 'Fetch.requestPaused') {
        c.send('Fetch.failRequest', { requestId: p.requestId, errorReason: 'ConnectionRefused' }).catch(() => {});
      }
    });
    await c.send('Page.navigate', { url });
    // 首轮健康检查被 failRequest 拒绝 -> 徽标应变 data-online=false（且 observe ≤3s）
    for (let i = 0; i < 30; i++) {
      await sleep(100);
      const r = await c.send('Runtime.evaluate', {
        expression: `document.querySelector('[data-testid="health-badge"]')?.getAttribute('data-online') || ''`,
        returnByValue: true,
      });
      if (r.result.value === 'false') { res.offlineObserved = true; break; }
    }
    // 解除拦截 -> 点重检或等周期恢复在线
    await c.send('Fetch.disable');
    for (let i = 0; i < 40; i++) {
      await sleep(150);
      const r = await c.send('Runtime.evaluate', {
        expression: `document.querySelector('[data-testid="health-badge"]')?.getAttribute('data-online') || ''`,
        returnByValue: true,
      });
      if (r.result.value === 'true') { res.recoveredOnline = true; break; }
    }
    res.passed = res.offlineObserved && res.recoveredOnline;
  } finally {
    c.close();
    await browserWs.send('Target.closeTarget', { targetId }).catch(() => {});
  }
  return res;
}

async function main() {
  const cdpPort = await getFreePort();
  const profileDir = path.join(os.tmpdir(), `w2m-5c-r2-incognito-${Date.now()}`);
  fs.mkdirSync(profileDir, { recursive: true });
  let chrome = null;
  let browserWs = null;
  const report = { startedAt: new Date().toISOString(), incognito: true, profileDirUsed: true, targets: [] };

  try {
    chrome = spawn(
      CHROME,
      [
        '--headless=new',
        '--incognito',
        `--user-data-dir=${profileDir}`,
        '--disable-extensions',
        '--no-first-run',
        '--no-default-browser-check',
        '--disable-background-networking',
        '--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1, EXCLUDE localhost',
        `--remote-debugging-port=${cdpPort}`,
        'about:blank',
      ],
      { windowsHide: true, stdio: 'ignore' },
    );
    let ver = null;
    for (let i = 0; i < 80; i++) {
      try {
        const r = await fetch(`http://127.0.0.1:${cdpPort}/json/version`);
        ver = await r.json();
        if (ver && ver.webSocketDebuggerUrl) break;
      } catch {}
      await sleep(200);
    }
    browserWs = await connectWs(ver.webSocketDebuggerUrl);
    browserWs.cdpPort = cdpPort;

    report.targets.push(await measureHealthyTarget(browserWs, 'http://127.0.0.1:5180', 'dev-5180-StrictMode'));
    report.targets.push(await measureHealthyTarget(browserWs, 'http://127.0.0.1:18080', 'prod-18080-spa'));
    report.offlineRecovery = await measureOfflineRecovery(browserWs, 'http://127.0.0.1:5180');
    report.allPassed = report.targets.every((t) => t.passed) && report.offlineRecovery.passed;
  } finally {
    if (browserWs) browserWs.close();
    killTree(chrome && chrome.pid);
    await sleep(500);
    try { fs.rmSync(profileDir, { recursive: true, force: true }); } catch {}
  }

  report.finishedAt = new Date().toISOString();
  fs.writeFileSync(path.join(OUT_DIR, 'browser-health-verify.json'), JSON.stringify(report, null, 2), 'utf8');
  console.log(JSON.stringify({
    allPassed: report.allPassed,
    summary: report.targets.map((t) => ({
      label: t.label, passed: t.passed, firstOnlineMs: t.watch && t.watch.firstOnlineAt,
      healthRequests: t.healthRequests, errAbortedCount: t.errAbortedInLog.length,
      failedOrAbortedCount: t.healthFailedOrAborted.length, badge: t.badgeAtEnd, consoleErrors: t.consoleErrors,
    })),
    offlineRecovery: report.offlineRecovery,
  }, null, 2));
  process.exit(report.allPassed ? 0 : 1);
}

main().catch((e) => { console.error(e); process.exit(1); });
