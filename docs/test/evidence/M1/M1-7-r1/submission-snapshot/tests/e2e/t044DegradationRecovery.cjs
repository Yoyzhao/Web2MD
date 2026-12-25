// 步骤 7 T-044 异常降级、请求竞态、资源过期与服务重启恢复跨模块联调。
// 覆盖：
//   Row2 慢请求取消（按钮恢复、无红错、保留上次结果、上游 TCP 断开）+ loading 中 Enter 防重复提交 + A/B 8s/0.3s 竞态零串扰 + 10 次快速调参防抖仅末次重算
//   Row4 外部 CSS 立即拒连/挂起 10s 降级长正文保留 + 防盗链 403 与不安全 SVG 保留在线并给原因 + HTML >5MB LARGE_HTML_PERFORMANCE + 非法选择器 [[[ 与 SELECTION_EMPTY 恢复 + localStorage 无正文污染
//   Row3 TTL 过期（重启清空 TempStore 模拟）导出离线 ZIP：2 张在线自动重下入包、1 张下线重下失败回退 originalUrl 并提示、本地死链 0、右栏手改原文逐字不变
//   Row1 后端停止后离线提示与红点、粘贴 HTML 与内置示例零后端转换及导出 .md/单 HTML、重启后重新检测绿点、旧 resourceId 404 提示重新导入文件并恢复、URL 抓取恢复
// 用法：& 'D:\nvm\v24.24.0\node.exe' tests/e2e/t044DegradationRecovery.cjs

const { spawn, execFileSync, execSync } = require('child_process');
const fs = require('fs');
const path = require('path');
const { pathToFileURL } = require('url');

const { launchBrowser, killTree } = require('./cdpBrowser.cjs');
const { makeUiHelpers } = require('./s6TestCommon.cjs');
const { sleep, waitForAsync, runPythonVerify, exportViaDialog, userEditMarkdownAppend } = require('./s6ExportHelpers.cjs');

const ROOT = path.resolve(__dirname, '..', '..');
const EVID = process.env.S7_EVIDENCE_DIR
  ? path.resolve(process.env.S7_EVIDENCE_DIR)
  : path.join(ROOT, 'docs', 'test', 'evidence', 'M1', 'M1-7-r1');
const SHOTS = path.join(EVID, 'screenshots');
const LOGS = path.join(EVID, 'logs');
const ART = path.join(ROOT, 'tests', '.artifacts', `t044-${Date.now()}`);
const BACKEND_LOG = path.join(LOGS, 't044-backend-stdio.log');
const PY_EXE = path.join(ROOT, 'server', '.venv', 'Scripts', 'python.exe');
const SECRET_QUERY_VALUE = 'QUERY_SECRET_NEVER_IN_BACKEND_LOG_9f8e7d6c';

for (const d of [SHOTS, LOGS, ART]) fs.mkdirSync(d, { recursive: true });

async function startSysFixture() {
  const stateFile = path.join(ART, 'sys-fixture-state.json');
  const pyScript = path.join(ROOT, 'tests', 'e2e', 'sysJointFixtureServer.py');
  const child = spawn('python', [pyScript, '--state-file', stateFile], {
    cwd: ROOT,
    windowsHide: true,
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  let stderr = '';
  child.stderr.on('data', (d) => {
    stderr += d.toString();
  });
  let state = null;
  for (let i = 0; i < 60; i++) {
    if (fs.existsSync(stateFile)) {
      try {
        state = JSON.parse(fs.readFileSync(stateFile, 'utf8'));
        if ((await fetch(`${state.baseUrl}/__health`)).ok) break;
      } catch {}
    }
    await sleep(200);
  }
  if (!state || !state.baseUrl) throw new Error(`sys fixture 启动失败: ${stderr}`);
  return {
    baseUrl: state.baseUrl,
    port: state.port,
    deadPort: state.deadPort,
    pid: state.pid,
    stats: async () => (await fetch(`${state.baseUrl}/__stats`)).json(),
    reset: async () => {
      await fetch(`${state.baseUrl}/__reset`, { method: 'POST' });
    },
    setControl: async (obj) => {
      await fetch(`${state.baseUrl}/__control`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(obj),
      });
    },
    close: () => {
      try {
        execFileSync('taskkill', ['/PID', String(state.pid), '/T', '/F'], { stdio: 'ignore' });
      } catch {}
    },
  };
}

function safeVerify(spec) {
  try {
    return runPythonVerify(spec, ROOT);
  } catch (e) {
    let parsed = null;
    try {
      if (e.stdout) parsed = JSON.parse(String(e.stdout).trim());
    } catch {}
    return { allPassed: false, error: String(e.message || e), detail: parsed || String(e.stderr || e.stdout || '').slice(0, 800) };
  }
}

async function isBackendHealthy(timeoutMs = 2500) {
  try {
    const r = await fetch('http://127.0.0.1:18080/api/v1/health', { signal: AbortSignal.timeout(timeoutMs) });
    return r.ok;
  } catch {
    return false;
  }
}

async function stopBackend18080() {
  const pids = new Set();
  try {
    const out = execFileSync('powershell.exe', [
      '-NoProfile',
      '-Command',
      "(Get-NetTCPConnection -State Listen -LocalPort 18080 -ErrorAction SilentlyContinue).OwningProcess",
    ], { encoding: 'utf8' }).trim();
    out.split(/\s+/).map(Number).filter(Boolean).forEach((x) => pids.add(x));
  } catch {}
  try {
    const raw = execFileSync('powershell.exe', [
      '-NoProfile',
      '-Command',
      "Get-CimInstance Win32_Process | Where-Object { $_.Name -match 'python|uvicorn' -and $_.CommandLine -like '*18080*' } | Select-Object -ExpandProperty ProcessId | ConvertTo-Json",
    ], { encoding: 'utf8' }).trim();
    const arr = raw ? JSON.parse(raw) : [];
    for (const x of Array.isArray(arr) ? arr : [arr]) pids.add(Number(x));
  } catch {}
  for (const pid of pids) {
    try {
      execFileSync('taskkill', ['/PID', String(pid), '/T', '/F'], { stdio: 'ignore' });
    } catch {}
  }
  await waitForAsync(async () => (!(await isBackendHealthy(800)) ? true : null), 15000, 300, '18080 停止监听');
  await sleep(500);
  return Array.from(pids);
}

function startBackend18080(reasonTag) {
  const fd = fs.openSync(BACKEND_LOG, 'a');
  fs.writeSync(fd, `\n\n===== T-044 backend start (${reasonTag}) at ${new Date().toISOString()} =====\n`);
  const child = spawn(PY_EXE, ['-m', 'app', '--host', '127.0.0.1', '--port', '18080'], {
    cwd: path.join(ROOT, 'server'),
    detached: true,
    windowsHide: true,
    stdio: ['ignore', fd, fd],
  });
  fs.closeSync(fd);
  child.unref();
  return child.pid;
}

async function ensureBackendRunning(reasonTag) {
  if (await isBackendHealthy(1500)) return { alreadyRunning: true };
  const pid = startBackend18080(reasonTag);
  await waitForAsync(async () => ((await isBackendHealthy(1500)) ? true : null), 30000, 300, `18080 重启健康恢复 (${reasonTag})`);
  await sleep(800);
  return { alreadyRunning: false, spawnedPid: pid };
}

async function getFullState(b) {
  return b.evalJs(`(() => {
    const rootEl = document.getElementById('root');
    if (!rootEl) return null;
    const key = Object.keys(rootEl).find((k) => k.startsWith('__reactContainer$'));
    if (!key) return null;
    const seen = new Set();
    let found = null;
    function visit(f) {
      if (!f || typeof f !== 'object' || seen.has(f) || found) return;
      seen.add(f);
      let h = f.memoizedState, g = 0;
      while (h && typeof h === 'object' && g < 30) {
        const ms = h.memoizedState;
        if (ms && typeof ms === 'object' && Array.isArray(ms.imageAssets) && ms.load && 'imageMode' in ms && 'settings' in ms) {
          found = ms; return;
        }
        h = h.next; g++;
      }
      visit(f.child); visit(f.sibling);
    }
    const hr = rootEl[key];
    visit((hr.stateNode && hr.stateNode.current) || hr);
    if (!found) return null;
    const s = found;
    const scopeCb = document.querySelector('#left-only-in-scope');
    const saveGuide = document.querySelector('#save-guide-box');
    const healthBadge = document.querySelector('[data-testid="health-badge"]');
    const urlBtn = document.querySelector('#url-submit-btn');
    return JSON.parse(JSON.stringify({
      imageMode: s.imageMode,
      allowPrivate: s.allowPrivate,
      imageAssets: s.imageAssets || [],
      imageDownload: s.imageDownload || {},
      isLoading: Boolean(s.load && s.load.isLoading),
      isRecomputing: Boolean(s.load && s.load.isRecomputing),
      computeSeq: Number(s.load && s.load.computeSeq) || 0,
      backendOnline: Boolean(s.load && s.load.backendOnline),
      markdown: s.result && typeof s.result.markdown === 'string' ? s.result.markdown : '',
      isDirty: Boolean(s.result && s.result.isDirty),
      sourceType: s.source ? s.source.sourceType : null,
      title: s.source ? s.source.title : null,
      baseUrl: s.source ? s.source.baseUrl : null,
      resources: s.source && Array.isArray(s.source.resources) ? s.source.resources : [],
      warnings: (s.warnings || []).map((w) => ({ key: w.key, code: w.code, action: w.action, severity: w.severity, message: (w.message || '').slice(0, 260), recoveryActions: w.recoveryActions || [] })),
      inputTab: s.ui ? s.ui.inputTab : null,
      saveGuideExpanded: s.ui ? Boolean(s.ui.saveGuideExpanded) : null,
      customCssSelectors: s.settings && Array.isArray(s.settings.customCssSelectors) ? s.settings.customCssSelectors : [],
      pickedExcludeStack: s.settings && Array.isArray(s.settings.pickedExcludeStack) ? s.settings.pickedExcludeStack : [],
      contentMode: s.settings ? s.settings.contentMode : null,
      dom: {
        healthOnlineAttr: healthBadge ? healthBadge.getAttribute('data-online') : null,
        offlineBannerText: document.querySelector('[data-testid="offline-banner"]')?.innerText || '',
        urlBtnDisabled: urlBtn ? Boolean(urlBtn.disabled) : null,
        urlBtnLoading: urlBtn ? urlBtn.getAttribute('data-loading') : null,
        urlBtnText: urlBtn ? (urlBtn.innerText || '').trim() : null,
        saveGuideOpen: saveGuide ? Boolean(saveGuide.open) : null,
        scopeChecked: scopeCb ? scopeCb.checked : null,
        bodyChildren: document.getElementById('root')?.childElementCount || 0,
      },
    }));
  })()`);
}

async function submitUrlAndWait(b, ui, url, allowPrivate, timeoutMs = 35000) {
  await ui.ensureInputTab('url');
  await ui.submitUrl(url, { allowPrivate });
  await ui.waitUrlSettled(timeoutMs);
  return getFullState(b);
}

async function waitRecomputed(b, timeoutMs = 15000, pred = null) {
  await sleep(360);
  return waitForAsync(async () => {
    const s = await getFullState(b);
    if (!s || s.isRecomputing || s.isLoading) return null;
    if (pred && !pred(s)) return null;
    return s;
  }, timeoutMs, 120, '本地重算完成');
}

async function switchLocalAndSettle(b, ui, timeoutMs = 40000) {
  await ui.setUrlPrivateBox(true);
  await sleep(80);
  await ui.switchImageMode('local');
  return waitForAsync(async () => {
    const s = await getFullState(b);
    if (s && s.imageMode === 'local' && !(s.imageDownload && s.imageDownload.running) && s.imageAssets.length > 0 && s.imageAssets.every((a) => a.status === 'ready' || a.status === 'failed')) {
      return s;
    }
    return null;
  }, timeoutMs, 200, '本地下载图片完成');
}

function pressEnterOnInput(b) {
  return (async () => {
    await b.evalJs(`document.querySelector('#url-input').focus()`);
    await b.send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Enter', code: 'Enter', windowsVirtualKeyCode: 13, nativeVirtualKeyCode: 13 });
    await b.send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Enter', code: 'Enter', windowsVirtualKeyCode: 13, nativeVirtualKeyCode: 13 });
  })();
}

function makeZipWithResource(outZipPath, fixtureBaseUrl) {
  const py = [
    'import sys, zipfile, struct, zlib',
    'zp, base = sys.argv[1], sys.argv[2]',
    'html = "<!DOCTYPE html><html lang=\\"zh-CN\\"><head><meta charset=\\"utf-8\\"><title>重启资源恢复ZIP样本</title></head><body><article id=\\"main-article\\"><h1>重启资源恢复ZIP样本</h1><p>ReimportZipSentinelA 重新导入后恢复验证第一段正文内容，具备充足长度确保转换稳定保留且图片正常映射。</p><p>ReimportZipSentinelB 第二段正文包含内嵌图片 <img src=\\"./assets/a.png\\" alt=\\"图A\\" width=\\"120\\" height=\\"80\\"> 供临时资源 resourceId 验证。</p></article></body></html>"',
    'def ch(t, d): return struct.pack(">I", len(d)) + t + d + struct.pack(">I", zlib.crc32(t+d) & 0xffffffff)',
    'raw = b"".join(b"\\x00" + b"\\x16\\xa3\\x4a"*120 for _ in range(80))',
    'png = b"\\x89PNG\\r\\n\\x1a\\n" + ch(b"IHDR", struct.pack(">IIBBBBB", 120, 80, 8, 2, 0, 0, 0)) + ch(b"IDAT", zlib.compress(raw)) + ch(b"IEND", b"")',
    'with zipfile.ZipFile(zp, "w", zipfile.ZIP_DEFLATED) as zf:',
    '    zf.writestr("index.html", html.encode("utf-8"))',
    '    zf.writestr("assets/a.png", png)',
  ].join('\n');
  execFileSync('python', ['-c', py, outZipPath, fixtureBaseUrl], { cwd: ROOT });
  return outZipPath;
}

async function submitZipFile(b, ui, zipPath) {
  await ui.ensureInputTab('file');
  await b.setFiles('[data-testid="file-input"]', [path.resolve(zipPath)]);
  await b.waitFor(`(() => { const btn = document.querySelector('[data-role="submit-file"]'); return Boolean(btn && !btn.disabled); })()`, 10000);
  await b.click('[data-role="submit-file"]');
  await ui.waitUrlSettled(30000);
  return getFullState(b);
}

function injectAlertCounter(b) {
  return b.send('Page.addScriptToEvaluateOnNewDocument', {
    source: 'window.__nativeAlertCount = 0; window.alert = function(){ window.__nativeAlertCount += 1; }; window.confirm = function(){ window.__nativeAlertCount += 1; return false; };',
  });
}

// ---------------- Phase 1：慢请求取消/防重、A/B 竞态、10 次调参防抖 ----------------
async function runPhase1CancelRaceDebounce(fx) {
  const b = await launchBrowser();
  const ui = makeUiHelpers(b);
  const out = {};
  try {
    await injectAlertCounter(b);
    await ui.openFresh('http://127.0.0.1:5180');

    // 控制器引用（供 A/B 在途并发提交 B）
    await b.evalJs(`(() => {
      const rootEl = document.getElementById('root');
      const key = Object.keys(rootEl).find((k) => k.startsWith('__reactContainer$'));
      const seen = new Set(); let ctrl = null;
      function visit(f) {
        if (!f || typeof f !== 'object' || seen.has(f) || ctrl) return;
        seen.add(f);
        const v = f.memoizedProps && f.memoizedProps.value;
        if (v && typeof v === 'object' && v.controller && typeof v.controller.submitUrl === 'function') { ctrl = v.controller; return; }
        visit(f.child); visit(f.sibling);
      }
      const hr = rootEl[key]; visit((hr.stateNode && hr.stateNode.current) || hr);
      window.__w2mCtrl = ctrl;
      window.__readComputeSeq = () => {
        let cs = null;
        function v2(f) {
          if (!f || typeof f !== 'object' || cs !== null) return;
          let h = f.memoizedState, g = 0;
          while (h && typeof h === 'object' && g < 30) {
            const ms = h.memoizedState;
            if (ms && ms.load && Array.isArray(ms.imageAssets) && typeof ms.load.computeSeq === 'number') { cs = ms.load.computeSeq; return; }
            h = h.next; g++;
          }
          v2(f.child); v2(f.sibling);
        }
        v2(hr.stateNode.current);
        return cs;
      };
      return Boolean(ctrl);
    })()`);

    // A. 慢请求取消 + loading 防重复提交 + 上游 TCP 断开
    const baseSt = await submitUrlAndWait(b, ui, `${fx.baseUrl}/sys-main-article`, true);
    const mdBaseline = baseSt.markdown;
    await fx.reset();
    b.clearNetwork();
    const urlCancel = `${fx.baseUrl}/sys-slow-page?ms=8000&tag=Cancel&nonce=${Date.now()}&secretQuery=${SECRET_QUERY_VALUE}`;
    await ui.submitUrl(urlCancel, { allowPrivate: true });
    await b.waitFor(`document.querySelector('#url-submit-btn')?.getAttribute('data-loading') === 'true'`, 5000);
    await b.waitFor(`(document.querySelector('#url-submit-btn')?.innerText || '').includes('取消抓取')`, 5000);
    // loading 中重复按 Enter 3 次（输入框内真实 Enter 提交尝试）
    for (let i = 0; i < 3; i++) {
      await pressEnterOnInput(b);
      await sleep(80);
    }
    await sleep(300);
    const fetchPostDuringLoading = b.getNetwork((n) => n.method === 'POST' && n.url.includes('/api/v1/fetch')).length;
    const stLoading = await getFullState(b);
    const fixtureStatsLoading = await fx.stats();
    const fixtureSlowHitsLoading = fixtureStatsLoading.requests.filter((r) => r.path === '/sys-slow-page').length;
    const btnTextInLoading = stLoading.dom.urlBtnText;

    // 点击「取消抓取」按钮
    await b.click('#url-submit-btn');
    await b.waitFor(`document.querySelector('#url-submit-btn')?.getAttribute('data-loading') === 'false'`, 5000);
    await sleep(600);
    const stAfterCancel = await getFullState(b);
    const noticesAfterCancel = await ui.readNotices();
    const errorNoticesAfterCancel = noticesAfterCancel.filter((n) => n.severity === 'error');
    const fixtureStatsCancel = await fx.stats();
    let disconnectEntry = null;
    for (let i = 0; i < 25; i++) {
      const stNow = await fx.stats();
      disconnectEntry = stNow.disconnects.find((d) => String(d.path).startsWith('/sys-slow-page')) || null;
      if (disconnectEntry) break;
      await sleep(200);
    }
    fixtureStatsCancel.disconnects = (await fx.stats()).disconnects;
    const upstreamClosed = Boolean(disconnectEntry && disconnectEntry.afterMs < 7000);
    out.cancelAndDuplicate = {
      btnTextInLoading,
      fetchPostDuringLoading,
      fixtureSlowHitsLoading,
      btnLoadingAfterCancel: stAfterCancel.dom.urlBtnLoading,
      btnTextAfterCancel: stAfterCancel.dom.urlBtnText,
      errorNoticesAfterCancel,
      mdPreservedBaseline: stAfterCancel.markdown === mdBaseline && stAfterCancel.markdown.includes('MainPara1Sentinel'),
      upstreamDisconnectDetected: Boolean(disconnectEntry),
      upstreamDisconnectAfterMs: disconnectEntry ? disconnectEntry.afterMs : null,
      upstreamClosedBeforeTimeout: upstreamClosed,
      pass:
        btnTextInLoading.includes('取消抓取') &&
        fetchPostDuringLoading === 1 &&
        fixtureSlowHitsLoading === 1 &&
        stAfterCancel.dom.urlBtnLoading === 'false' &&
        stAfterCancel.dom.urlBtnText.includes('解析并转换') &&
        errorNoticesAfterCancel.length === 0 &&
        stAfterCancel.markdown === mdBaseline &&
        upstreamClosed,
    };
    await b.screenshot(path.join(SHOTS, 't044-p1-after-cancel.png'));

    // B. A/B 竞态：真实后端抓取 A/B HTML；A 响应在传输层延迟至原 8s 时刻才交付（模拟 A 响应迟到且不随 abort 提前消失），1s 后取消旧请求并发快 B（0.3s）
    // 注：PRD P0-8 用例 2 与控制器设计在 loading 期间阻止并发重复提交；按 NFR 3.1「取消旧请求或忽略先发过期响应」验证旧响应迟到不覆盖新结果。
    const urlAReal = `${fx.baseUrl}/sys-fast-page?tag=A&ms=150&nonce=${Date.now()}A`;
    const urlAInput = `${fx.baseUrl}/sys-slow-page?ms=8000&tag=A&nonce=${Date.now()}Ain&secretQuery=${SECRET_QUERY_VALUE}`;
    const urlB = `${fx.baseUrl}/sys-fast-page?ms=300&tag=B&nonce=${Date.now()}B`;
    const tA0 = Date.now();
    await b.evalJs(`(async () => {
      const mod = await import('/src/api/httpAdapter.ts');
      const adapter = mod.httpAdapter;
      window.__origFetchByUrl = adapter.fetchByUrl;
      window.__raceADeliveredLate = false;
      window.__raceASignalAbortedAtDelivery = null;
      const deliverAt = performance.now() + 8000;
      const urlAReal = ${JSON.stringify(urlAReal)};
      adapter.fetchByUrl = async function(req, signal) {
        if (String(req.url).includes('tag=A') && String(req.url).includes('ms=8000')) {
          // A 的 HTML 也从真实后端抓取（不等后端 8s 慢滴漏，聚焦前端响应交付时刻的乱序守卫）
          const resp = await window.__origFetchByUrl({ url: urlAReal, allowPrivate: true, forcedCharset: null }, undefined);
          const waitMs = Math.max(0, deliverAt - performance.now());
          await new Promise((r) => setTimeout(r, waitMs));
          window.__raceASignalAbortedAtDelivery = Boolean(signal && signal.aborted);
          window.__raceADeliveredLate = true;
          return resp;
        }
        return window.__origFetchByUrl.call(this, req, signal);
      };
      return true;
    })()`);
    b.clearNetwork();
    await ui.submitUrl(urlAInput, { allowPrivate: true });
    await b.waitFor(`document.querySelector('#url-submit-btn')?.getAttribute('data-loading') === 'true'`, 5000);
    await sleep(1000);
    const stAtA1s = await getFullState(b);
    const aStillLoadingAt1s = stAtA1s.isLoading;
    // t=1s：点击真实「取消抓取」按钮取消慢 A，紧接着用真实 UI 提交快 B
    await b.click('#url-submit-btn');
    await b.waitFor(`document.querySelector('#url-submit-btn')?.getAttribute('data-loading') === 'false'`, 5000);
    await ui.submitUrl(urlB, { allowPrivate: true });
    const tB0 = Date.now();
    let bShownMs = -1;
    await waitForAsync(async () => {
      const s = await getFullState(b);
      if (s && s.markdown.includes('SlowPageTagB1Sentinel') && !s.isLoading) {
        bShownMs = Date.now() - tB0;
        return true;
      }
      return null;
    }, 15000, 100, 'B 结果展示');
    const bShownAtFromA0 = Date.now() - tA0;
    let allKeptB = true;
    const mdSamplesAfterB = [];
    while (Date.now() - tA0 < 9600) {
      const s = await getFullState(b);
      const isB = Boolean(s && s.markdown.includes('SlowPageTagB1Sentinel') && !s.markdown.includes('SlowPageTagA1Sentinel'));
      if (!isB) allKeptB = false;
      mdSamplesAfterB.push({ tFromA0: Date.now() - tA0, isB, title: s ? s.title : null });
      await sleep(200);
    }
    const raceFlags = await b.evalJs(`({
      deliveredLate: Boolean(window.__raceADeliveredLate),
      signalAbortedAtDelivery: window.__raceASignalAbortedAtDelivery,
    })`);
    await b.evalJs(`(async () => {
      const mod = await import('/src/api/httpAdapter.ts');
      if (window.__origFetchByUrl) mod.httpAdapter.fetchByUrl = window.__origFetchByUrl;
      return true;
    })()`);
    const stFinalB = await getFullState(b);
    out.raceAB = {
      mechanism: 'A 真实经后端取回 HTML 后由适配器传输包装层延迟至 A 起始后 8000ms 才 resolve（不随 signal abort 消失，专测 requestSeq/documentId 迟到响应守卫）；t=1s 点击真实取消按钮并发真实 UI 提交 B（0.3s）',
      aStillLoadingAt1s,
      bShownMsAfterSubmitB: bShownMs,
      bShownMsAfterAStart: bShownAtFromA0,
      ...raceFlags,
      pollCountUntilPastAOriginalReturn: mdSamplesAfterB.length,
      samplesAfterLateADelivery: mdSamplesAfterB.filter((x) => x.tFromA0 > 8000).length,
      allKeptB,
      finalTitle: stFinalB.title,
      fetchRequestsSeen: b.getNetwork((n) => n.method === 'POST' && n.url.includes('/api/v1/fetch')).length,
      pass:
        aStillLoadingAt1s &&
        bShownMs > 0 &&
        bShownMs < 6000 &&
        raceFlags.deliveredLate === true &&
        mdSamplesAfterB.filter((x) => x.tFromA0 > 8000).length >= 2 &&
        allKeptB &&
        stFinalB.title === '慢速页面B标题' &&
        stFinalB.markdown.includes('SlowPageTagB1Sentinel') &&
        !stFinalB.markdown.includes('SlowPageTagA1Sentinel'),
    };

    // C. 参数快速连续修改 10 次防抖：只执行末次重算且右栏无中间闪烁回退
    await submitUrlAndWait(b, ui, `${fx.baseUrl}/sys-main-article`, true);
    await b.click('[data-role="open-advanced-drawer"]');
    await b.waitFor(`document.querySelector('[data-testid="advanced-drawer"]')?.getAttribute('aria-hidden') === 'false'`, 5000);
    await sleep(200);
    const values10 = [
      '#in-article-extra',
      '.manual-hide-me',
      '#main-article table',
      '#main-article pre',
      '#in-article-extra, .manual-hide-me',
      '.manual-hide-me',
      '#in-article-extra',
      '#main-article pre',
      '.manual-hide-me',
      '#in-article-extra',
    ];
    const seqBefore = (await getFullState(b)).computeSeq;
    // 页面内 40ms 高频采样右栏 state.markdown 长度（检测是否有中间结果闪烁）
    await b.evalJs(`(() => {
      window.__mdLenTimeline = [];
      window.__mdSampleTimer = setInterval(() => {
        try {
          const rootEl = document.getElementById('root');
          const key = Object.keys(rootEl).find((k) => k.startsWith('__reactContainer$'));
          let found = null; const seen = new Set();
          function visit(f) {
            if (!f || typeof f !== 'object' || seen.has(f) || found) return;
            seen.add(f);
            let h = f.memoizedState, g = 0;
            while (h && typeof h === 'object' && g < 30) {
              const ms = h.memoizedState;
              if (ms && ms.load && Array.isArray(ms.imageAssets) && ms.settings) { found = ms; return; }
              h = h.next; g++;
            }
            visit(f.child); visit(f.sibling);
          }
          const hr = rootEl[key]; visit((hr.stateNode && hr.stateNode.current) || hr);
          if (found && found.result) window.__mdLenTimeline.push((found.result.markdown || '').length);
        } catch (e) {}
      }, 25);
    })()`);
    for (const v of values10) {
      await b.setValue('#custom-css-selectors', v);
      await sleep(40);
    }
    const lastValue = values10[values10.length - 1];
    await b.waitFor(`document.querySelector('#custom-css-selectors')?.value === ${JSON.stringify(lastValue)}`, 5000);
    const stDebounce = await waitRecomputed(b, 15000, (s) => s.customCssSelectors.length === 1 && s.customCssSelectors[0] === lastValue);
    await sleep(600);
    const stAfterDebounceSettled = await getFullState(b);
    const seqAfter = stAfterDebounceSettled.computeSeq;
    const timelineLens = await b.evalJs(`(() => { clearInterval(window.__mdSampleTimer); return window.__mdLenTimeline || []; })()`);
    const distinctLensAfterDebounce = Array.from(new Set(timelineLens.slice(-8)));
    // 期望末次选择器仅排除 #in-article-extra，保留表格与 .manual-hide-me
    const mdFinal = stAfterDebounceSettled.markdown;
    const lastOnlyMatches =
      !mdFinal.includes('InArticlePromoSentinel') &&
      mdFinal.includes('TableAlphaCell') &&
      mdFinal.includes('MainPara1Sentinel') &&
      stAfterDebounceSettled.customCssSelectors[0] === '#in-article-extra';
    // 高频采样中出现的不同 markdown 长度不超过 3（最后一帧基线 + 一次重算结果，允许元数据/前帧过渡 1 帧；严格主判据 computeSeq 增量==1）
    const uniqueLensWhole = Array.from(new Set(timelineLens));
    out.debounce10 = {
      computeSeqBefore: seqBefore,
      computeSeqAfter: seqAfter,
      computeSeqDelta: seqAfter - seqBefore,
      lastValue,
      lastOnlyMatches,
      distinctLensInTail: distinctLensAfterDebounce,
      uniqueLensWholeCount: uniqueLensWhole.length,
      pass: seqAfter - seqBefore === 1 && lastOnlyMatches && stDebounce.customCssSelectors[0] === lastValue,
    };
    await b.click('button[aria-label="关闭高级设置"]');
    await b.waitFor(`document.querySelector('[data-testid="advanced-drawer"]')?.getAttribute('aria-hidden') === 'true'`, 5000);

    const alerts = await b.evalJs(`window.__nativeAlertCount || 0`);
    out.nativeAlertCount = alerts;
    out.pageErrors = b.pageErrors.filter((e) => !/ResizeObserver loop/i.test(e));
    out.pass =
      out.cancelAndDuplicate.pass &&
      out.raceAB.pass &&
      out.debounce10.pass &&
      alerts === 0 &&
      out.pageErrors.length === 0;
  } catch (err) {
    out.pass = false;
    out.error = String(err?.stack || err);
    out.lastState = await getFullState(b).catch(() => null);
    out.notices = await ui.readNotices().catch(() => []);
    out.pageErrors = b.pageErrors;
    await b.screenshot(path.join(SHOTS, 't044-p1-error.png')).catch(() => {});
  } finally {
    await b.close();
  }
  return out;
}

// ---------------- Phase 2：外部 CSS/防盗链/SVG/>5MB/非法 CSS/SELECTION_EMPTY/localStorage ----------------
async function runPhase2ExternalAndInputs(fx) {
  const b = await launchBrowser();
  const ui = makeUiHelpers(b);
  const out = {};
  try {
    await injectAlertCounter(b);
    await ui.openFresh('http://127.0.0.1:5180');

    // A. 外部 CSS 不可达：连接立即拒绝（未监听端口 RST）与挂起 10s 断开
    const cssModes = {};
    for (const mode of ['refuse', 'hang']) {
      await ui.ensureInputTab('url');
      await ui.submitUrl(`${fx.baseUrl}/sys-external-css-page?mode=${mode}&nonce=${Date.now()}`, { allowPrivate: true });
      const t0 = Date.now();
      await ui.waitUrlSettled(25000);
      // 若首次 settled 太早（加载完成前 120ms），确保 markdown 已含长正文
      const s = await waitForAsync(async () => {
        const cur = await getFullState(b);
        return cur && cur.markdown.includes('CssFallbackLongPara6Sentinel') && !cur.isLoading ? cur : null;
      }, 15000, 150, `外部 CSS ${mode} 长正文就绪`);
      const elapsedMs = Date.now() - t0;
      const allSixKept = [1, 2, 3, 4, 5, 6].every((i) => s.markdown.includes(`CssFallbackLongPara${i}Sentinel`));
      const whiteScreen = s.dom.bodyChildren === 0;
      cssModes[mode] = {
        elapsedMsToBodyReady: elapsedMs,
        mdLen: s.markdown.length,
        allSixLongParasKept: allSixKept,
        whiteScreen,
        warnings: s.warnings.map((w) => w.code),
        pass: allSixKept && !whiteScreen && elapsedMs < 8000,
      };
    }
    await b.screenshot(path.join(SHOTS, 't044-p2-css-hang-fallback.png'));

    // B. 防盗链 403 与不安全 SVG 保留在线 URL 并给失败原因
    await submitUrlAndWait(b, ui, `${fx.baseUrl}/sys-security-images-article`, true);
    const stSecLocal = await switchLocalAndSettle(b, ui, 40000);
    const secAssets = stSecLocal.imageAssets.map((a) => ({
      originalUrl: a.originalUrl,
      status: a.status,
      localPath: a.localPath || null,
      errorCode: a.errorCode || null,
      errorMessage: a.errorMessage || null,
    }));
    const failedSec = stSecLocal.imageAssets.filter((a) => a.status === 'failed');
    const hotlinkFail = failedSec.find((a) => (a.originalUrl || '').includes('hotlink-blocked'));
    const svgFail = failedSec.find((a) => (a.originalUrl || '').includes('unsafe.svg'));
    const okCtrl = stSecLocal.imageAssets.find((a) => (a.originalUrl || '').includes('ok-a.png'));
    await b.click('[data-role="open-image-details"]');
    await b.waitFor(`Boolean(document.querySelector('[data-testid="image-failure-panel"]'))`, 6000);
    const secFailMsgs = await b.evalJs(`Array.from(document.querySelectorAll('[data-testid="image-error-message"]')).map((x) => (x.textContent || '').trim())`);
    await b.screenshot(path.join(SHOTS, 't044-p2-hotlink-svg-failures.png'));
    await b.evalJs(`(() => { const btn = document.querySelector('button[aria-label="关闭图片明细"]'); if (btn) btn.click(); })()`);
    await b.waitFor(`!document.querySelector('[data-testid="image-failure-panel"]')`, 5000);

    const hotlinkReasonText = secFailMsgs.find((m) => m.includes('403')) || '';
    const svgReason = svgFail ? `${svgFail.errorCode || ''} ${svgFail.errorMessage || ''}` : '';
    const secOk =
      failedSec.length >= 2 &&
      Boolean(hotlinkFail && !hotlinkFail.localPath && stSecLocal.markdown.includes(hotlinkFail.originalUrl) && (hotlinkReasonText.includes('403') || (hotlinkFail.errorMessage || '').length > 0)) &&
      Boolean(svgFail && !svgFail.localPath && stSecLocal.markdown.includes(svgFail.originalUrl) && /svg/i.test(svgReason)) &&
      Boolean(okCtrl && okCtrl.status === 'ready');
    out.securityImages = {
      assets: secAssets,
      panelErrorMessages: secFailMsgs,
      pass: secOk,
    };

    // C. HTML > 5MB 粘贴转换触发 LARGE_HTML_PERFORMANCE 警告且不崩溃
    const bigPad = '<!-- pad-' + 'x'.repeat(1024) + ' -->';
    let bigHtml = '<!DOCTYPE html><html lang="zh-CN"><head><meta charset="utf-8"><title>超大HTML体积测试页</title></head><body><article id="big-article"><h1>超大HTML体积测试页标题</h1>';
    bigHtml += `<p>BigHtmlBodySentinel 大文档正文首段哨兵，确保超过五兆字节时仍完成本地转换并保留主体内容。</p>`;
    while (Buffer.byteLength(bigHtml, 'utf8') < 5 * 1024 * 1024 + 300 * 1024) bigHtml += bigPad;
    bigHtml += `<p>BigHtmlTailSentinel 大文档正文尾段哨兵保留。</p></article></body></html>`;
    const bigBytes = Buffer.byteLength(bigHtml, 'utf8');
    await ui.ensureInputTab('paste');
    await b.setValue('#paste-html-input', bigHtml);
    b.clearNetwork();
    await b.click('#paste-submit-btn');
    await ui.waitUrlSettled(90000);
    const stBig = await waitForAsync(async () => {
      const s = await getFullState(b);
      return s && s.markdown.includes('BigHtmlTailSentinel') && s.warnings.some((w) => w.code === 'LARGE_HTML_PERFORMANCE') ? s : null;
    }, 60000, 300, 'LARGE_HTML_PERFORMANCE 警告与正文就绪');
    const bigNotices = await ui.readNotices();
    const bigNotice = bigNotices.find((n) => n.code === 'LARGE_HTML_PERFORMANCE');
    out.largeHtml = {
      htmlBytes: bigBytes,
      mb: Number((bigBytes / 1024 / 1024).toFixed(2)),
      hasWarningCode: stBig.warnings.some((w) => w.code === 'LARGE_HTML_PERFORMANCE'),
      noticeVisible: Boolean(bigNotice),
      mdHasHeadAndTail: stBig.markdown.includes('BigHtmlBodySentinel') && stBig.markdown.includes('BigHtmlTailSentinel'),
      bodyChildren: stBig.dom.bodyChildren,
      zeroApiRequestsDuringPaste: b.getNetwork((n) => n.url.includes('/api/v1/fetch') || n.url.includes('/api/v1/files')).length,
      pass: stBig.warnings.some((w) => w.code === 'LARGE_HTML_PERFORMANCE') && Boolean(bigNotice) && stBig.markdown.includes('BigHtmlBodySentinel') && stBig.markdown.includes('BigHtmlTailSentinel') && stBig.dom.bodyChildren > 0,
    };

    // D. 非法 CSS 选择器 [[[ 标红警告不白屏
    await b.click('[data-role="open-advanced-drawer"]');
    await b.waitFor(`document.querySelector('[data-testid="advanced-drawer"]')?.getAttribute('aria-hidden') === 'false'`, 5000);
    await b.setValue('#custom-css-selectors', '[[[');
    await b.waitFor(`Boolean(document.querySelector('[data-testid="custom-css-errors"]'))`, 8000);
    await sleep(500);
    const cssErrText = await b.evalJs(`document.querySelector('[data-testid="custom-css-errors"]')?.textContent || ''`);
    const ariaInvalid = await b.evalJs(`document.querySelector('#custom-css-selectors')?.getAttribute('aria-invalid')`);
    const stAfterBadCss = await getFullState(b);
    await b.screenshot(path.join(SHOTS, 't044-p2-invalid-css-marked.png'));
    const badCssOk =
      cssErrText.includes('INVALID_SELECTOR') &&
      cssErrText.includes('[[[') &&
      ariaInvalid === 'true' &&
      stAfterBadCss.markdown.includes('BigHtmlBodySentinel') &&
      stAfterBadCss.dom.bodyChildren > 0;
    // 清理非法项恢复
    await b.setValue('#custom-css-selectors', '');
    await b.waitFor(`!document.querySelector('[data-testid="custom-css-errors"]')`, 8000);
    await b.click('button[aria-label="关闭高级设置"]');
    await b.waitFor(`document.querySelector('[data-testid="advanced-drawer"]')?.getAttribute('aria-hidden') === 'true'`, 5000);
    out.invalidCss = { cssErrText, ariaInvalid, mdKept: stAfterBadCss.markdown.includes('BigHtmlBodySentinel'), pass: badCssOk };

    // E. SELECTION_EMPTY 全删空可恢复提示（手输 CSS 排除唯一正文块 → 出现提示 → 移除排除规则恢复）
    const onlyBlockHtml = `<!DOCTYPE html><html><head><title>全删空测试页</title></head><body><div id="only-block">OnlyBlockBodySentinel 唯一正文块内容，长度足够充足用于排除全部正文后触发空结果可恢复提示验证，确保内容清晰无歧义。</div></body></html>`;
    await ui.ensureInputTab('paste');
    await b.setValue('#paste-html-input', onlyBlockHtml);
    await b.click('#paste-submit-btn');
    await ui.waitUrlSettled(20000);
    await b.click('button[data-content-mode="raw-full"]');
    await waitRecomputed(b, 12000, (s) => s.contentMode === 'raw-full' && s.markdown.includes('OnlyBlockBodySentinel'));
    await b.click('[data-role="open-advanced-drawer"]');
    await b.waitFor(`document.querySelector('[data-testid="advanced-drawer"]')?.getAttribute('aria-hidden') === 'false'`, 5000);
    await b.setValue('#custom-css-selectors', '#only-block');
    const stEmpty = await waitRecomputed(b, 12000, (s) => s.customCssSelectors.includes('#only-block'));
    const emptyNotices = await ui.readNotices();
    const hasEmptyWarning = stEmpty.warnings.some((w) => w.code === 'SELECTION_EMPTY') || emptyNotices.some((n) => n.code === 'SELECTION_EMPTY');
    const emptyWarnText = (emptyNotices.find((n) => n.code === 'SELECTION_EMPTY') || {}).text || (stEmpty.warnings.find((w) => w.code === 'SELECTION_EMPTY') || {}).message || '';
    await b.screenshot(path.join(SHOTS, 't044-p2-selection-empty-notice.png'));
    // 按提示移除排除规则（清空手输规则）恢复正文
    await b.setValue('#custom-css-selectors', '');
    const stRestored = await waitRecomputed(b, 12000, (s) => s.customCssSelectors.length === 0 && s.markdown.includes('OnlyBlockBodySentinel'));
    await sleep(500);
    const stRestoredFinal = await getFullState(b);
    const emptyClearedAfterRecovery = !stRestoredFinal.warnings.some((w) => w.code === 'SELECTION_EMPTY');
    out.selectionEmptyRecovery = {
      hasEmptyWarning,
      emptyWarnText,
      mdEmptyBeforeRecover: !stEmpty.markdown.includes('OnlyBlockBodySentinel'),
      restoredMdHasSentinel: stRestoredFinal.markdown.includes('OnlyBlockBodySentinel'),
      emptyClearedAfterRecovery,
      bodyChildren: stRestoredFinal.dom.bodyChildren,
      pass: hasEmptyWarning && !stEmpty.markdown.includes('OnlyBlockBodySentinel') && stRestoredFinal.markdown.includes('OnlyBlockBodySentinel') && emptyClearedAfterRecovery && stRestoredFinal.dom.bodyChildren > 0,
    };
    await b.click('button[aria-label="关闭高级设置"]').catch(() => {});

    // F. localStorage 无正文污染复核（在承载过大文档/粘贴正文/多次转换后的同一 profile 下读取）
    const lsDump = await b.evalJs(`(() => {
      const out = [];
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i);
        const v = localStorage.getItem(k) || '';
        out.push({ key: k, length: v.length, preview: v.slice(0, 300) });
      }
      return out;
    })()`);
    const forbiddenNeedles = [
      'BigHtmlBodySentinel',
      'OnlyBlockBodySentinel',
      'ManualCssSmartSentinel',
      'MainPara1Sentinel',
      'x'.repeat(200),
    ];
    const pollutedEntries = lsDump.filter((e) => forbiddenNeedles.some((n) => e.preview.includes(n)) || e.length > 16384);
    out.localStorageAudit = {
      entries: lsDump,
      maxValueBytes: lsDump.reduce((m, e) => Math.max(m, e.length), 0),
      pollutedCount: pollutedEntries.length,
      pass: pollutedEntries.length === 0,
    };

    const alerts = await b.evalJs(`window.__nativeAlertCount || 0`);
    out.nativeAlertCount = alerts;
    out.pageErrors = b.pageErrors.filter((e) => !/ResizeObserver loop/i.test(e));
    out.pass =
      cssModes.refuse.pass &&
      cssModes.hang.pass &&
      out.securityImages.pass &&
      out.largeHtml.pass &&
      out.invalidCss.pass &&
      out.selectionEmptyRecovery.pass &&
      out.localStorageAudit.pass &&
      alerts === 0 &&
      out.pageErrors.length === 0;
    out.externalCss = cssModes;
  } catch (err) {
    out.pass = false;
    out.error = String(err?.stack || err);
    out.lastState = await getFullState(b).catch(() => null);
    out.notices = await ui.readNotices().catch(() => []);
    out.pageErrors = b.pageErrors;
    await b.screenshot(path.join(SHOTS, 't044-p2-error.png')).catch(() => {});
  } finally {
    await b.close();
  }
  return out;
}

// ---------------- Phase 3：TTL 过期导出存活终检（自动重下 + 在线回退 + 零死链 + 手改不变） ----------------
async function runPhase3TtlLiveness(fx) {
  const b = await launchBrowser();
  const ui = makeUiHelpers(b);
  const out = {};
  try {
    await injectAlertCounter(b);
    await fx.setControl({ offlineImages: [] });
    await ui.openFresh('http://127.0.0.1:5180');
    await submitUrlAndWait(b, ui, `${fx.baseUrl}/sys-ttl-images-article`, true);
    const stLocal = await switchLocalAndSettle(b, ui, 40000);
    const allReadyBefore = stLocal.imageAssets.length >= 3 && stLocal.imageAssets.every((a) => a.status === 'ready' && a.localPath);

    // 用户手改原文
    await b.click('button[data-right-tab="markdown"]').catch(() => {});
    await userEditMarkdownAppend(b, '\n\nUSER_MANUAL_EDIT_TTL_SENTINEL 手改内容必须保持不变。');
    await sleep(300);
    const stEdited = await getFullState(b);
    const mdBeforeExport = stEdited.markdown;
    const deadAsset = stLocal.imageAssets.find((a) => (a.originalUrl || '').includes('ttl-dead-c'));
    const liveAssets = stLocal.imageAssets.filter((a) => !(a.originalUrl || '').includes('ttl-dead-c'));
    const oldPreviewUrl = stLocal.imageAssets[0].previewUrl;

    // 模拟 TTL 到期/缓存失效与第 3 张原图已下线：下线控制 + 重启后端清空内存 TempStore（任务卡允许两种手段之一/结合）
    await fx.setControl({ offlineImages: ['/img/ttl-dead-c.png'] });
    await stopBackend18080();
    startBackend18080('phase3-ttl-expiry');
    await waitForAsync(async () => ((await isBackendHealthy(1500)) ? true : null), 30000, 300, 'TTL 模拟后端重启恢复');
    await sleep(800);
    await fx.reset(); // 清零测试站计数，观察导出存活终检触发的真实重下请求

    const oldPreviewStatus = await b.evalJs(`(async () => { const r = await fetch(${JSON.stringify(oldPreviewUrl)}, { cache: 'no-store' }); return r.status; })()`);
    const oldStatusJson = await b.evalJs(`(async () => { const r = await fetch(${JSON.stringify(oldPreviewUrl)}, { cache: 'no-store' }); const j = await r.json().catch(() => ({})); return j.error ? j.error.code : ''; })()`);
    // 触发资源探活（窗口 focus）观察界面过期/失效提示
    await b.evalJs(`window.dispatchEvent(new Event('focus'))`);
    await sleep(1500);
    const ttlNotices = await ui.readNotices();
    await b.screenshot(path.join(SHOTS, 't044-p3-before-ttl-export.png'));

    // 执行离线 ZIP 导出（触发 API-5 实拉失败 → API-4 originalUrl 自动重下）
    const dZip = path.join(ART, 'ttl-zip');
    fs.rmSync(dZip, { recursive: true, force: true });
    const eZip = await exportViaDialog(b, '[data-role="export-main"]', { downloadDir: dZip, fileName: 't044-ttl-liveness', timeoutMs: 90000 });
    await sleep(500);
    const mdAfterExport = (await getFullState(b)).markdown;
    const stAfterZip = await getFullState(b);
    const vZip = safeVerify({ cases: [{ id: 'ttl-zip', kind: 'zip', path: eZip.files[0] }] });
    const zipCase = vZip.allPassed ? vZip.cases[0] : null;
    const mdInZip = zipCase ? zipCase.mdText : '';
    const zipRefs = zipCase ? zipCase.uniqueLocalRefs || [] : [];
    const zipLocalRefCount = zipCase ? zipCase.localRefCount : -1;

    // 本地死链数显式计算：每个 images/ 引用在 ZIP 中是否存在且非空
    let deadLocalLinks = -1;
    if (vZip.allPassed) {
      const pyCheck = [
        'import sys, zipfile, re, json',
        'with zipfile.ZipFile(sys.argv[1]) as zf:',
        '    names = set(zf.namelist())',
        '    mds = [n for n in names if "/" not in n and n.endswith(".md")]',
        '    md = zf.read(mds[0]).decode("utf-8")',
        '    refs = sorted(set(r for r in re.findall(r"!\\[[^\\]]*\\]\\(([^)\\s]+)\\)", md) if r.startswith("images/")))',
        '    dead = [r for r in refs if r not in names or len(zf.read(r)) == 0]',
        '    print(json.dumps({"refs": refs, "deadLocalLinks": len(dead), "deadList": dead}))',
      ].join('\n');
      const info = JSON.parse(execFileSync('python', ['-c', pyCheck, eZip.files[0]], { cwd: ROOT, encoding: 'utf8' }).trim());
      deadLocalLinks = info.deadLocalLinks;
      out.zipDeadLinksDetail = info;
    }

    const fellBackOnlineInZip = deadAsset ? mdInZip.includes(`](${deadAsset.originalUrl})`) || mdInZip.includes(deadAsset.originalUrl) : false;
    const toastHasFallback = /回退/.test(eZip.toast || '');
    const fallbackNoticePresent = ttlNotices.some((n) => /过期|失效|回退|重新导入/.test(n.text || ''));

    // 统计后端重下真实访问原图 URL 次数（排除我们对 API-5 previewUrl 的两次 fetch，只统计对 fixture 原图的请求）
    const statsAfterExport = await fx.stats();
    const upstreamImgHits = statsAfterExport.requests.filter((r) => r.path.startsWith('/img/ttl-live-'));
    const liveRedownloadHitA = upstreamImgHits.some((r) => r.path.includes('ttl-live-a'));
    const liveRedownloadHitB = upstreamImgHits.some((r) => r.path.includes('ttl-live-b'));
    const deadRedownloadAttempted = statsAfterExport.requests.some((r) => r.path.includes('ttl-dead-c'));

    // 解压 ZIP 离线 file:// 打开本地图验证可见
    const extractDir = path.join(ART, 'ttl-zip-extract');
    fs.mkdirSync(extractDir, { recursive: true });
    if (vZip.allPassed) {
      const py = 'import sys, zipfile; zf = zipfile.ZipFile(sys.argv[1]); zf.extractall(sys.argv[2])';
      execFileSync('python', ['-c', py, eZip.files[0], extractDir], { cwd: ROOT });
      const readerHtml =
        '<!DOCTYPE html><html><head><meta charset="utf-8"><title>TTL离线包验证</title></head><body>' +
        zipRefs.map((r) => `<img class="pkg-pic" src="${r}" style="width:120px;height:80px">`).join('') +
        '</body></html>';
      fs.writeFileSync(path.join(extractDir, 'reader.html'), readerHtml, 'utf8');
      await b.send('Network.setBlockedURLs', { urls: ['http://*', 'https://*'] });
      await b.navigate(pathToFileURL(path.join(extractDir, 'reader.html')).href);
      await b.waitFor(`Array.from(document.querySelectorAll('img.pkg-pic')).every((i) => i.complete)`, 15000);
      const offlineImgs = await b.evalJs(`Array.from(document.querySelectorAll('img.pkg-pic')).map((i) => ({ src: i.getAttribute('src'), nw: i.naturalWidth, cur: i.currentSrc.slice(0, 20) }))`);
      await b.send('Network.setBlockedURLs', { urls: [] });
      out.offlineZipImgs = offlineImgs;
    }

    out.main = {
      allReadyBefore,
      isDirtyBeforeExport: stEdited.isDirty,
      mdHasUserEditBefore: mdBeforeExport.includes('USER_MANUAL_EDIT_TTL_SENTINEL'),
      oldResourcePreviewUrlStatusAfterExpirySim: oldPreviewStatus,
      oldResourceErrorCode: oldStatusJson,
      oldPreviewUrl,
      ttlNoticesBeforeExport: ttlNotices.map((n) => ({ code: n.code, text: (n.text || '').slice(0, 120) })),
      zipExportFile: path.basename(eZip.files[0]),
      zipVerifyPassed: vZip.allPassed,
      zipVerifyError: vZip.allPassed ? null : vZip,
      zipLocalRefCount,
      deadLocalLinks,
      fellBackOnlineInZip,
      deadAssetOriginalUrl: deadAsset ? deadAsset.originalUrl : null,
      toast: eZip.toast,
      toastHasFallback,
      fallbackNoticePresent,
      userEditorMdUnchanged: mdAfterExport === mdBeforeExport && mdAfterExport.includes('USER_MANUAL_EDIT_TTL_SENTINEL'),
      imageModeAfterExport: stAfterZip.imageMode,
      liveRedownloadHitA,
      liveRedownloadHitB,
      deadRedownloadAttempted,
      upstreamLiveImageRequestsDuringExport: upstreamImgHits.length,
    };
    out.pass = Boolean(
      allReadyBefore &&
        stEdited.isDirty &&
        oldPreviewStatus === 404 &&
        vZip.allPassed &&
        zipLocalRefCount === 2 &&
        deadLocalLinks === 0 &&
        fellBackOnlineInZip &&
        toastHasFallback &&
        (liveRedownloadHitA || upstreamImgHits.length >= 2) &&
        liveRedownloadHitB &&
        deadRedownloadAttempted &&
        mdAfterExport === mdBeforeExport &&
        mdAfterExport.includes('USER_MANUAL_EDIT_TTL_SENTINEL') &&
        out.offlineZipImgs &&
        out.offlineZipImgs.length === 2 &&
        out.offlineZipImgs.every((i) => i.nw > 0),
    );
  } catch (err) {
    out.pass = false;
    out.error = String(err?.stack || err);
    out.pageErrors = b.pageErrors;
    await b.screenshot(path.join(SHOTS, 't044-p3-error.png')).catch(() => {});
  } finally {
    await b.send('Network.setBlockedURLs', { urls: [] }).catch(() => {});
    await b.close();
  }
  return out;
}

// ---------------- Phase 4：后端离线粘贴/示例/导出、重启恢复、旧 resourceId 404 重新导入 ----------------
async function runPhase4OfflineRestartRecovery(fx, zipPath) {
  const b = await launchBrowser();
  const ui = makeUiHelpers(b);
  const out = {};
  try {
    await injectAlertCounter(b);
    await ui.openFresh('http://127.0.0.1:5180');
    await b.waitFor(`document.querySelector('[data-testid="health-badge"]')?.getAttribute('data-online') === 'true'`, 10000);

    // ===== Cycle A：后端离线期间的红点/横幅/URL 禁用 + 新粘贴 HTML 转换与导出 .md/单 HTML + 零外网内置示例 → 重启恢复绿点与 URL 抓取 =====
    const killedPidsA = await stopBackend18080();
    await b.click('[data-role="recheck-health"]').catch(() => {});
    await b.waitFor(`document.querySelector('[data-testid="health-badge"]')?.getAttribute('data-online') === 'false'`, 15000);
    await ui.ensureInputTab('url');
    await sleep(500);
    const stOffline = await getFullState(b);
    const offlineUiOk =
      stOffline.backendOnline === false &&
      stOffline.dom.healthOnlineAttr === 'false' &&
      stOffline.dom.offlineBannerText.trim().length > 0 &&
      stOffline.dom.urlBtnDisabled === true;
    await b.screenshot(path.join(SHOTS, 't044-p4-backend-offline-red.png'));

    const pasteHtml = '<!DOCTYPE html><html><head><meta charset="utf-8"><title>离线粘贴恢复验证标题</title></head><body><article><h1>离线粘贴恢复验证标题</h1><p>OfflinePasteSentinelOne 后端停止期间新粘贴 HTML 第一段正文完整保留，验证纯前端零后端转换能力。</p><p>OfflinePasteSentinelTwo 第二段正文与 <a href="https://example.org/ref">参考链接</a> 一起保留。</p><table><thead><tr><th>列A</th></tr></thead><tbody><tr><td>OfflineCellSentinel</td></tr></tbody></table></article></body></html>';
    await ui.ensureInputTab('paste');
    b.clearNetwork();
    await b.setValue('#paste-html-input', pasteHtml);
    await b.click('#paste-submit-btn');
    await ui.waitUrlSettled(25000);
    const stPasteOff = await getFullState(b);
    const pasteOfflineOk = stPasteOff.markdown.includes('OfflinePasteSentinelOne') && stPasteOff.markdown.includes('OfflinePasteSentinelTwo') && stPasteOff.markdown.includes('OfflineCellSentinel');

    const dPasteMd = path.join(ART, 'offline-paste-md');
    const ePasteMd = await exportViaDialog(b, '[data-role="export-main"]', { downloadDir: dPasteMd, fileName: 'offline-paste-md' });
    const vPasteMd = safeVerify({ cases: [{ id: 'paste-md', kind: 'markdown', path: ePasteMd.files[0], expectExactText: stPasteOff.markdown, expectIncludes: ['OfflinePasteSentinelOne'] }] });
    const dPasteHtml = path.join(ART, 'offline-paste-html');
    const ePasteHtml = await exportViaDialog(b, '[data-role="export-html"]', { downloadDir: dPasteHtml, fileName: 'offline-paste-html' });
    const vPasteHtml = safeVerify({ cases: [{ id: 'paste-html', kind: 'html', path: ePasteHtml.files[0], minDataImages: 0 }] });
    const netDuringOfflinePaste = b.getNetwork().filter((n) => n.url.includes('/api/v1/'));

    // 零外网可达环境（CDP Fetch 域仅放行本机 5180 与 data/blob，其余网络请求立即以断网失败拦截）下点击内置示例
    const blockedExternal = [];
    const onPaused = (params) => {
      const u = params.request ? params.request.url : '';
      if (u.startsWith('http://127.0.0.1:5180') || u.startsWith('data:') || u.startsWith('blob:')) {
        b.send('Fetch.continueRequest', { requestId: params.requestId }).catch(() => {});
      } else {
        blockedExternal.push(u.slice(0, 120));
        b.send('Fetch.failRequest', { requestId: params.requestId, errorReason: 'InternetDisconnected' }).catch(() => {});
      }
    };
    b.onEvent('Fetch.requestPaused', onPaused);
    await b.send('Fetch.enable', { patterns: [{ urlPattern: 'http*://*' }] });
    b.clearNetwork();
    await b.evalJs(`(() => {
      const btn = Array.from(document.querySelectorAll('header button')).find((el) => (el.textContent || '').includes('内置示例'));
      if (btn) btn.click();
    })()`);
    await b.waitFor(`Boolean(document.querySelector('[data-testid="sample-picker-backdrop"]'))`, 5000);
    await b.click('button[data-modal-sample-id]');
    await b.waitFor(`!document.querySelector('[data-testid="sample-picker-backdrop"]')`, 5000);
    const stSample = await waitForAsync(async () => {
      const s = await getFullState(b);
      return s && !s.isLoading && !s.isRecomputing && !s.markdown.includes('OfflinePasteSentinelOne') && s.markdown.length > 200 ? s : null;
    }, 25000, 200, '零外网环境下内置示例转换完成');
    await sleep(800);
    await b.screenshot(path.join(SHOTS, 't044-p4-offline-builtin-sample.png'));
    const sampleApiUrls = b.getNetwork().filter((n) => n.url.includes('/api/v1/') && !n.url.includes('/api/v1/health')).map((n) => n.url);
    const sampleApiRequests = sampleApiUrls.length;
    await b.send('Fetch.disable').catch(() => {});

    // 重启后端 #1 → 点重新检测恢复绿点 → URL 抓取恢复
    startBackend18080('phase4-cycleA-recovery');
    await waitForAsync(async () => ((await isBackendHealthy(1500)) ? true : null), 30000, 300, 'Cycle A 后端重启健康');
    await sleep(600);
    await b.click('[data-role="recheck-health"]');
    await b.waitFor(`document.querySelector('[data-testid="health-badge"]')?.getAttribute('data-online') === 'true'`, 15000);
    await sleep(400);
    const stBackOnline = await getFullState(b);
    const stUrlRestored = await submitUrlAndWait(b, ui, `${fx.baseUrl}/sys-main-article`, true);

    out.offlineStage = {
      killedPidsA,
      offlineUiOk,
      offlineBannerText: stOffline.dom.offlineBannerText.slice(0, 180),
      urlBtnDisabledWhileOffline: stOffline.dom.urlBtnDisabled,
      pasteOfflineOk,
      exportMdPassed: vPasteMd.allPassed,
      exportHtmlPassed: vPasteHtml.allPassed,
      exportMdError: vPasteMd.allPassed ? undefined : vPasteMd,
      exportHtmlError: vPasteHtml.allPassed ? undefined : vPasteHtml,
      noApiDuringOfflinePaste: netDuringOfflinePaste.length === 0,
      builtinSampleZeroExternalEnvOk: Boolean(stSample && sampleApiRequests === 0 && stSample.markdown.length > 200),
      sampleMarkdownLength: stSample ? stSample.markdown.length : 0,
      sampleApiRequests,
      sampleNonHealthApiUrls: sampleApiUrls,
      blockedExternalResourceAttemptsByOfflineEnv: blockedExternal,
      urlFetchRestoredAfterCycleA: stUrlRestored.markdown.includes('MainPara1Sentinel') && stUrlRestored.backendOnline,
    };

    // ===== Cycle B：独立载入带内嵌临时 resourceId 的 ZIP → 停止并重启后端使内存 TempStore 失效 → 当前文档仍是该 ZIP → 旧 resourceId 404 focus 探活提示与重新导入恢复 =====
    const stZipB = await submitZipFile(b, ui, zipPath);
    const firstOldPreview = stZipB.resources.map((r) => r.previewUrl).filter(Boolean)[0] || '';
    const hasZipB = stZipB.markdown.includes('ReimportZipSentinelA') && Boolean(firstOldPreview);

    await stopBackend18080();
    startBackend18080('phase4-cycleB-tempstore-cleared');
    await waitForAsync(async () => ((await isBackendHealthy(1500)) ? true : null), 30000, 300, 'Cycle B 后端重启健康');
    await sleep(600);
    await b.click('[data-role="recheck-health"]').catch(() => {});
    await b.waitFor(`document.querySelector('[data-testid="health-badge"]')?.getAttribute('data-online') === 'true'`, 15000);
    await sleep(500);

    // 确认当前 s.source 仍是该 ZIP（含 resources）
    const stBeforeProbe = await getFullState(b);
    let oldResourceHttpStatus = -1;
    let oldResourceApiCode = '';
    const rOld = await b.evalJs(`(async () => { const resp = await fetch(${JSON.stringify(firstOldPreview)}, { cache: 'no-store' }); const j = await resp.json().catch(() => ({})); return { status: resp.status, code: j.error ? j.error.code : '' }; })()`);
    oldResourceHttpStatus = rOld.status;
    oldResourceApiCode = rOld.code;

    await b.evalJs(`window.dispatchEvent(new Event('focus'))`);
    let invalidNotice = null;
    try {
      invalidNotice = await waitForAsync(async () => {
        const s = await getFullState(b);
        return s.warnings.find((w) => w.code === 'RESOURCE_NOT_FOUND' || w.code === 'RESOURCE_EXPIRED') || null;
      }, 12000, 200, '当前 ZIP 文档旧资源 404 探活提示');
    } catch {
      invalidNotice = null;
    }
    const noticesAtInvalid = await ui.readNotices();
    const invalidDomNotice = noticesAtInvalid.find((n) => n.code === 'RESOURCE_NOT_FOUND' || n.code === 'RESOURCE_EXPIRED');
    const hasReimportBtn = await b.evalJs(`Boolean(document.querySelector('button[data-recovery-action="reimport-source-file"]'))`);
    await b.screenshot(path.join(SHOTS, 't044-p4-old-resource-404-notice.png'));

    let reimportJumpOk = false;
    if (hasReimportBtn) {
      await b.click('button[data-recovery-action="reimport-source-file"]');
      await sleep(300);
      const stJump = await getFullState(b);
      reimportJumpOk = stJump.inputTab === 'file' && stJump.saveGuideExpanded === true && stJump.dom.saveGuideOpen === true;
    }
    const stReimported = await submitZipFile(b, ui, zipPath);
    const newPreviewUrls = stReimported.resources.map((r) => r.previewUrl).filter(Boolean);
    const newPreviewStatus = newPreviewUrls[0]
      ? await b.evalJs(`(async () => { const r = await fetch(${JSON.stringify(newPreviewUrls[0])}, { cache: 'no-store' }); return r.status; })()`)
      : -1;

    out.recoveryStage = {
      hasZipB,
      currentSourceResourcesCountBeforeProbe: stBeforeProbe.resources.length,
      backendOnlineAfterRecheck: stBackOnline.backendOnline && stBackOnline.dom.healthOnlineAttr === 'true',
      offlineBannerGoneAfterRecovery: stBackOnline.dom.offlineBannerText.trim() === '',
      oldResourceHttpStatus,
      oldResourceApiCode,
      invalidNotice: invalidNotice
        ? { key: invalidNotice.key, code: invalidNotice.code, message: invalidNotice.message, recoveryActions: invalidNotice.recoveryActions }
        : null,
      invalidDomNoticeText: invalidDomNotice ? invalidDomNotice.text.slice(0, 220) : '',
      hasReimportBtn,
      reimportJumpOk,
      reimportedMarkdownHasSentinel: stReimported.markdown.includes('ReimportZipSentinelA'),
      newPreviewUrl: newPreviewUrls[0] || null,
      newPreviewHttpStatusAfterReimport: newPreviewStatus,
    };

    out.pass = Boolean(
      out.offlineStage.offlineUiOk &&
        pasteOfflineOk &&
        vPasteMd.allPassed &&
        vPasteHtml.allPassed &&
        netDuringOfflinePaste.length === 0 &&
        out.offlineStage.builtinSampleZeroExternalEnvOk &&
        stBackOnline.backendOnline &&
        stBackOnline.dom.healthOnlineAttr === 'true' &&
        stUrlRestored.markdown.includes('MainPara1Sentinel') &&
        hasZipB &&
        oldResourceHttpStatus === 404 &&
        invalidNotice &&
        (String(invalidNotice.message || '').includes('重新导入原文件') || (invalidNotice.recoveryActions || []).some((a) => a.key === 'reimport-source-file')) &&
        hasReimportBtn &&
        reimportJumpOk &&
        stReimported.markdown.includes('ReimportZipSentinelA') &&
        newPreviewStatus === 200,
    );
    const alerts = await b.evalJs(`window.__nativeAlertCount || 0`);
    out.nativeAlertCount = alerts;
    out.pageErrors = b.pageErrors.filter((e) => !/ResizeObserver loop/i.test(e));
    if (alerts !== 0 || out.pageErrors.length > 0) out.pass = false;
  } catch (err) {
    out.pass = false;
    out.error = String(err?.stack || err);
    out.lastState = await getFullState(b).catch(() => null);
    out.notices = await ui.readNotices().catch(() => []);
    await b.screenshot(path.join(SHOTS, 't044-p4-error.png')).catch(() => {});
  } finally {
    try {
      await b.send('Fetch.disable');
    } catch {}
    await b.close();
  }
  return out;
}

async function main() {
  const report = {
    task: 'T-044',
    startedAt: new Date().toISOString(),
    ttlSimulationMethod: '通过真实重启后端进程清空内存 TempStore 使旧 resourceId 的 API-5 访问真实返回 404（模拟临时资源 TTL 到期失效，不修改生产代码与阈值），同时通过测试站 __control 将其中 1 张原图下线返回 404 模拟原图失效；TTL 单调时钟精确过期逻辑由后端 pytest 单测覆盖',
    phases: {},
  };
  const fx = await startSysFixture();
  report.fixture = { baseUrl: fx.baseUrl, port: fx.port, deadPort: fx.deadPort };
  console.log('T-044 测试站:', fx.baseUrl, '拒连端口:', fx.deadPort);

  // 初始后端控制到本任务可检查的 stdio 日志文件
  fs.writeFileSync(BACKEND_LOG, '', 'utf8');
  await stopBackend18080();
  startBackend18080('t044-initial');
  await waitForAsync(async () => ((await isBackendHealthy(1500)) ? true : null), 30000, 300, 'T-044 初始后端就绪');
  await sleep(1000);

  const zipPath = makeZipWithResource(path.join(ART, 'reimport-pack.zip'), fx.baseUrl);

  try {
    console.log('\n[Phase 1] 慢请求取消/防重、A/B 竞态、10 次调参防抖...');
    report.phases.phase1 = await runPhase1CancelRaceDebounce(fx);
    console.log(`[Phase 1] pass=${report.phases.phase1.pass}`);

    await ensureBackendRunning('between-phase1-2');
    console.log('\n[Phase 2] 外部 CSS 降级/防盗链/SVG/>5MB/非法 CSS/全删空恢复/localStorage...');
    report.phases.phase2 = await runPhase2ExternalAndInputs(fx);
    console.log(`[Phase 2] pass=${report.phases.phase2.pass}`);

    await ensureBackendRunning('between-phase2-3');
    console.log('\n[Phase 3] TTL 过期导出存活终检...');
    report.phases.phase3 = await runPhase3TtlLiveness(fx);
    console.log(`[Phase 3] pass=${report.phases.phase3.pass}`);

    await ensureBackendRunning('between-phase3-4');
    console.log('\n[Phase 4] 后端离线粘贴/示例/导出与重启恢复、旧资源 404 重新导入...');
    report.phases.phase4 = await runPhase4OfflineRestartRecovery(fx, zipPath);
    console.log(`[Phase 4] pass=${report.phases.phase4.pass}`);
  } finally {
    // 无论成败，确保共享后端 18080 正常在线（脚本结束后仍须由外层 Shell 复核并处理后台回收）
    try {
      await ensureBackendRunning('final-finally-restore');
    } catch (e) {
      report.restoreBackendError = String(e);
    }
    fx.close();

    // 后端日志敏感 query 泄露检查：扫描整个 T-044 后端 stdout/stderr 日志是否出现测试注入的 secretQuery 值
    let backendLogText = '';
    try {
      backendLogText = fs.readFileSync(BACKEND_LOG, 'utf8');
    } catch {}
    report.backendLogAudit = {
      logFile: path.relative(ROOT, BACKEND_LOG).replace(/\\/g, '/'),
      logBytes: Buffer.byteLength(backendLogText, 'utf8'),
      containsSecretQueryValue: backendLogText.includes(SECRET_QUERY_VALUE),
      containsQuerySecretKey: /secretQuery=/i.test(backendLogText),
      pass: !backendLogText.includes(SECRET_QUERY_VALUE),
    };

    const keys = ['phase1', 'phase2', 'phase3', 'phase4'];
    const passCount = keys.filter((k) => report.phases[k] && report.phases[k].pass).length;
    report.summary = { phaseTotal: 4, phasePassed: passCount, logAuditPassed: report.backendLogAudit.pass, allPassed: passCount === 4 && report.backendLogAudit.pass };
    report.finishedAt = new Date().toISOString();
    const outFile = path.join(EVID, 't044-degradation-recovery-report.json');
    fs.writeFileSync(outFile, JSON.stringify(report, null, 2), 'utf8');
    if (!report.summary.allPassed) {
      report.keptArtifactsDir = ART;
      fs.writeFileSync(outFile, JSON.stringify(report, null, 2), 'utf8');
      console.log('保留失败现场目录:', ART);
    } else {
      try {
        fs.rmSync(ART, { recursive: true, force: true });
      } catch {}
    }
    console.log(`\nT-044 汇总: phase ${passCount}/4 通过, 后端日志脱敏=${report.backendLogAudit.pass}, allPassed=${report.summary.allPassed}`);
    console.log('报告:', outFile);
    process.exit(report.summary.allPassed ? 0 : 1);
  }
}

main().catch((e) => {
  console.error('T-044 未捕获异常:', e);
  process.exit(2);
});
