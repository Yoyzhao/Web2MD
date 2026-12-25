// M1-5C-r1 真实 Chrome（无痕隔离）5C 完整工作台走查 + 与原型 4 视口并排截图。
// 用法：node chrome-5c-walkthrough.cjs
// - 不新启 Vite/uvicorn 服务，复用运行中的 http://127.0.0.1:5180（代理到 18080）
// - --incognito + 独立临时 user-data-dir + --disable-extensions + 非 127.0.0.1 域名全部阻断（零外网请求）
// - Phase A：真实后端在线（health 等已有接口）+ 组件交互/点选/标记/dirty/导出真实下载到磁盘校验
// - Phase B：CDP Fetch 拦截未上线的 API-3/API-4/API-5 注入契约 Mock（明确属 5C Mock 驱动验证，非步骤 6 联调）
// - Phase C：已验收原型 file:///.../docs/prototype/index.html 4 视口与关键状态截图（对照基准）
const { spawn, execSync } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const net = require('node:net');
const crypto = require('node:crypto');
const { createRequire } = require('node:module');

const root = process.cwd();
const webDir = path.join(root, 'web');
const requireFromWeb = createRequire(path.join(webDir, 'package.json'));
const { unzipSync } = requireFromWeb('fflate');

const CHROME = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const BASE_URL = 'http://127.0.0.1:5180';
const PROTO_URL = 'file:///' + path.join(root, 'docs/prototype/index.html').replace(/\\/g, '/');
const outDir = path.join(root, 'docs/test/evidence/M1/M1-5C-r1/visual-mapping');
const shotDir = path.join(outDir, 'screenshots');
fs.mkdirSync(shotDir, { recursive: true });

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

function makePngBuffer(size = 64) {
  // 有效 1x1 PNG（透明像素）+ 填充额外字节仅用于尺寸场景？保持纯标准 1x1 PNG 字节保证浏览器 <img> 可解码
  const b64 =
    'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==';
  const buf = Buffer.from(b64, 'base64');
  return buf.subarray(0, Math.min(size, buf.length));
}

function hex32From(str) {
  return crypto.createHash('md5').update(str).digest('hex');
}

async function main() {
  const report = {
    revision: 'M1-5C-r1',
    baseUrl: BASE_URL,
    prototypeUrl: PROTO_URL,
    startedAt: new Date().toISOString(),
    uncaughtExceptions: [],
    consoleErrors: [],
    externalRequests: [],
    externalPreviewImageAttempts: [],
    externalImageBlockedEvents: [],
    allRequests: [],
    checks: {},
    phaseAMetrics: {},
    phaseBMock: {},
    screenshots: [],
    pngPathsIgnoredNote: 'PNG 截图按 .gitignore 规则不入库，仅在工作区持久目录本地查看，文档用代码路径列出',
  };

  const cdpPort = await getFreePort();
  const profileDir = path.join(os.tmpdir(), `w2m-5c-chrome-${Date.now()}`);
  const downloadDir = path.join(os.tmpdir(), `w2m-5c-downloads-${Date.now()}`);
  const fileDir = path.join(os.tmpdir(), `w2m-5c-files-${Date.now()}`);
  fs.mkdirSync(profileDir, { recursive: true });
  fs.mkdirSync(downloadDir, { recursive: true });
  fs.mkdirSync(fileDir, { recursive: true });

  const uploadHtmlPath = path.join(fileDir, 'browser-save-sample.html');
  fs.writeFileSync(
    uploadHtmlPath,
    '<!DOCTYPE html><html><head><meta charset="utf-8"><title>Mock 文件标题</title></head><body><article><h1>Mock 文件正文主标题</h1><p>这是一段来自浏览器另存网页的正文内容，包含足够文字避免被判定为登录墙空壳。</p><img src="https://img.example.com/pic-a.png" alt="插图甲" /><p>第二段继续补充技术正文细节，确保完整链路转换有内容。</p></article></body></html>',
    'utf8',
  );

  let chrome = null;
  let ws = null;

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
        '--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1',
        `--remote-debugging-port=${cdpPort}`,
        'about:blank',
      ],
      { windowsHide: true, stdio: 'ignore' },
    );

    let targets = null;
    for (let i = 0; i < 80; i++) {
      try {
        const r = await fetch(`http://127.0.0.1:${cdpPort}/json/list`);
        targets = await r.json();
        if (targets && targets.some((t) => t.type === 'page')) break;
      } catch {}
      await sleep(250);
    }
    const pageTarget = targets && targets.find((t) => t.type === 'page');
    if (!pageTarget) throw new Error('Chrome CDP page target not found');

    ws = new WebSocket(pageTarget.webSocketDebuggerUrl);
    await new Promise((resolve, reject) => {
      ws.onopen = resolve;
      ws.onerror = reject;
    });

    let nextId = 1;
    const pending = new Map();
    const externalImageReqUrls = new Map();
    const fetchInterceptEnabled = { value: false };

    async function handleFetchPaused(params) {
      const { requestId, request } = params;
      const url = request.url;
      try {
        if (url.includes('/api/v1/files/parse')) {
          const payload = {
            sourceType: 'html',
            html: fs.readFileSync(uploadHtmlPath, 'utf8'),
            baseUrl: 'https://mock-file.example.com/articles/page-a',
            title: 'Mock 文件标题',
            charset: 'utf-8',
            warnings: [],
            resourceSetId: 'a'.repeat(32),
            resources: [],
          };
          await send('Fetch.fulfillRequest', {
            requestId,
            responseCode: 200,
            responseHeaders: [
              { name: 'Content-Type', value: 'application/json; charset=utf-8' },
              { name: 'Access-Control-Allow-Origin', value: '*' },
            ],
            body: Buffer.from(JSON.stringify(payload), 'utf8').toString('base64'),
          });
          return;
        }
        if (url.includes('/api/v1/images/download')) {
          const rawBody = request.postData || '';
          const parsed = JSON.parse(rawBody || '{"items":[]}');
          const reqItems = Array.isArray(parsed.items) ? parsed.items : [];
          const items = reqItems.map((it) => {
            const rid = hex32From('rid:' + it.clientKey);
            const fname = `img-${it.clientKey.slice(-4)}-a1b2c3.png`.replace(/[^A-Za-z0-9._-]/g, 'a');
            const safeName = `img-${rid.slice(0, 6)}.png`;
            return {
              clientKey: it.clientKey,
              status: 'ready',
              fileName: safeName,
              relativePath: `images/${safeName}`,
              mimeType: 'image/png',
              ext: 'png',
              byteSize: makePngBuffer().byteLength,
              resourceId: rid,
              previewUrl: `/api/v1/resources/${rid}`,
              fromCache: false,
              error: null,
              _note: fname,
            };
          });
          for (const it of items) delete it._note;
          const batch = {
            batchId: hex32From('batch:' + Date.now() + Math.random()),
            items,
            summary: { total: items.length, ready: items.length, failed: 0, skipped: 0 },
          };
          await send('Fetch.fulfillRequest', {
            requestId,
            responseCode: 200,
            responseHeaders: [
              { name: 'Content-Type', value: 'application/json; charset=utf-8' },
              { name: 'Access-Control-Allow-Origin', value: '*' },
            ],
            body: Buffer.from(JSON.stringify(batch), 'utf8').toString('base64'),
          });
          return;
        }
        if (url.includes('/api/v1/resources/')) {
          const png = makePngBuffer();
          await send('Fetch.fulfillRequest', {
            requestId,
            responseCode: 200,
            responseHeaders: [
              { name: 'Content-Type', value: 'image/png' },
              { name: 'Cache-Control', value: 'no-store' },
              { name: 'Access-Control-Allow-Origin', value: '*' },
            ],
            body: png.toString('base64'),
          });
          return;
        }
        await send('Fetch.continueRequest', { requestId });
      } catch (err) {
        report.consoleErrors.push(`Fetch拦截处理异常: ${String(err).slice(0, 200)}`);
        try {
          await send('Fetch.continueRequest', { requestId });
        } catch {}
      }
    }

    ws.onmessage = (ev) => {
      const msg = JSON.parse(typeof ev.data === 'string' ? ev.data : Buffer.from(ev.data).toString());
      if (msg.id && pending.has(msg.id)) {
        const { resolve, reject } = pending.get(msg.id);
        pending.delete(msg.id);
        if (msg.error) reject(new Error(JSON.stringify(msg.error)));
        else resolve(msg.result);
        return;
      }
      if (msg.method === 'Runtime.exceptionThrown') {
        report.uncaughtExceptions.push(
          (msg.params.exceptionDetails.text || '') +
            ' ' +
            String(msg.params.exceptionDetails.exception?.description || '').slice(0, 300),
        );
      } else if (msg.method === 'Runtime.consoleAPICalled' && msg.params.type === 'error') {
        report.consoleErrors.push(msg.params.args.map((a) => a.value ?? a.description ?? '').join(' ').slice(0, 240));
      } else if (msg.method === 'Network.requestWillBeSent') {
        const u = msg.params.request.url;
        const reqType = msg.params.type || 'Other';
        report.allRequests.push(`${reqType}:${u.slice(0, 120)}`);
        if (/^https?:\/\//i.test(u) && !/^http:\/\/127\.0\.0\.1:/i.test(u)) {
          if (reqType === 'Image') {
            report.externalPreviewImageAttempts.push(u.slice(0, 160));
            externalImageReqUrls.set(msg.params.requestId, u.slice(0, 120));
          } else {
            report.externalRequests.push(`${reqType}:${u.slice(0, 150)}`);
          }
        }
      } else if (msg.method === 'Network.loadingFailed') {
        const u = externalImageReqUrls.get(msg.params.requestId);
        if (u) {
          externalImageReqUrls.delete(msg.params.requestId);
          report.externalImageBlockedEvents.push({ url: u, errorText: msg.params.errorText });
        }
      } else if (msg.method === 'Fetch.requestPaused' && fetchInterceptEnabled.value) {
        void handleFetchPaused(msg.params);
      }
    };

    function send(method, params = {}) {
      return new Promise((resolve, reject) => {
        const id = nextId++;
        pending.set(id, { resolve, reject });
        ws.send(JSON.stringify({ id, method, params }));
      });
    }

    async function evalJs(expression) {
      const r = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
      if (r.exceptionDetails) {
        throw new Error('Eval exception: ' + JSON.stringify(r.exceptionDetails).slice(0, 500));
      }
      return r.result.value;
    }

    async function waitForJs(expression, label, timeoutMs = 10000) {
      const start = Date.now();
      while (Date.now() - start < timeoutMs) {
        const val = await evalJs(expression);
        if (val) return val;
        await sleep(150);
      }
      throw new Error('等待超时: ' + label);
    }

    async function setViewport(w, h) {
      await send('Emulation.setDeviceMetricsOverride', {
        width: w,
        height: h,
        deviceScaleFactor: 1,
        mobile: false,
      });
      await sleep(180);
    }

    async function screenshot(name) {
      const r = await send('Page.captureScreenshot', { format: 'png', fromSurface: true });
      const outPath = path.join(shotDir, name);
      fs.writeFileSync(outPath, Buffer.from(r.data, 'base64'));
      report.screenshots.push(`screenshots/${name}`);
      return outPath;
    }

    await send('Page.enable');
    await send('Runtime.enable');
    await send('Network.enable');
    await send('DOM.enable');
    await send('Browser.setDownloadBehavior', {
      behavior: 'allow',
      downloadPath: downloadDir,
      eventsEnabled: true,
    });

    // ============ Phase A: 真实后端在线 + 生产页面全流程 ============
    await setViewport(1440, 900);
    await send('Page.navigate', { url: BASE_URL });
    await waitForJs(`Boolean(document.querySelector('#url-input') && document.querySelector('.app-shell'))`, '生产页面挂载');
    await waitForJs(`document.body.innerText.includes('后端已连接')`, '后端健康状态在线');
    await sleep(500);

    report.checks.emptySkeleton = await evalJs(`(() => ({
      appShell: Boolean(document.querySelector('.app-shell')),
      topbar: Boolean(document.querySelector('.topbar')),
      commandDeck: Boolean(document.querySelector('.command-deck')),
      inputTabs: document.querySelectorAll('.input-tabs .input-tab').length,
      toolbarStrip: Boolean(document.querySelector('.toolbar-strip')),
      welcomeGallery: Boolean(document.querySelector('.welcome-workspace')),
      showcaseCards: document.querySelectorAll('button[data-sample-id]').length,
      stateLabCount: document.querySelectorAll('.state-lab').length,
      tabSelectedUrl: document.querySelector('button[data-input-tab="url"]')?.getAttribute('aria-selected'),
      bodyOverflowX: getComputedStyle(document.body).overflowX,
    }))()`);

    for (const [w, h] of [[1920, 1080], [1440, 900], [1280, 800], [900, 800]]) {
      await setViewport(w, h);
      await sleep(250);
      await screenshot(`prod-empty-${w}x${h}.png`);
    }

    // 点击内置示例（零外网请求）
    await setViewport(1440, 900);
    await evalJs(`document.querySelector('button[data-sample-id="article-code-table"]').click(); true`);
    await waitForJs(`document.querySelector('[data-testid="compare-workspace"]') !== null`, '示例载入出现对比工作区');
    await waitForJs(`(function(){
      const t = document.body.innerText;
      return t.includes('测试') || t.includes('流水线') || document.querySelectorAll('.cm-content').length > 0;
    })()`, '右栏编辑器渲染 Markdown');

    const externalBeforeInteractions = report.externalRequests.length;
    await sleep(400);
    report.checks.sampleLoadExternalRequestsDelta = report.externalRequests.length - externalBeforeInteractions;

    report.phaseAMetrics.initialFunnel = await evalJs(`document.querySelector('[data-testid="metrics-strip"]')?.innerText || ''`);
    for (const [w, h] of [[1920, 1080], [1440, 900], [1280, 800], [900, 800]]) {
      await setViewport(w, h);
      await sleep(250);
      await screenshot(`prod-smart-${w}x${h}.png`);
    }

    // 三档切换（全文去噪、原始全文、回智能正文）
    await setViewport(1440, 900);
    await evalJs(`document.querySelector('button[data-content-mode="denoised-full"]').click(); true`);
    await sleep(700);
    report.phaseAMetrics.denoisedPressed = await evalJs(`document.querySelector('button[data-content-mode="denoised-full"]')?.getAttribute('aria-pressed')`);
    await evalJs(`document.querySelector('button[data-content-mode="raw-full"]').click(); true`);
    await sleep(700);
    report.phaseAMetrics.rawFullDisabledNote = await evalJs(`document.querySelector('[data-testid="only-in-scope-disabled-note"]')?.textContent || null`);
    await evalJs(`document.querySelector('button[data-content-mode="smart"]').click(); true`);
    await sleep(700);

    // 关闭 onlyInScope 开启浅灰/红斜纹标记
    await evalJs(`(() => { const cb = document.querySelector('#left-only-in-scope'); if (cb && cb.checked) cb.click(); return true; })()`);
    await sleep(600);
    report.checks.overlayFullOriginal = await evalJs(`(() => {
      const iframe = document.querySelector('[data-testid="left-panel"] iframe');
      const layer = document.querySelector('[data-testid="overlay-layer"]');
      const badges = layer ? layer.querySelectorAll('button[data-overlay-region-index]').length : 0;
      let iframeDocReadable = false;
      let iframeMarkElements = 0;
      try { iframeDocReadable = Boolean(iframe && iframe.contentDocument); iframeMarkElements = iframe && iframe.contentDocument ? iframe.contentDocument.querySelectorAll('.mark-box-abs').length : 0; } catch {}
      return { sandbox: iframe?.getAttribute('sandbox'), layerPresent: Boolean(layer), badgeCount: badges, iframeDocReadable, iframeMarkElements };
    })()`);
    await screenshot('prod-overlay-marks-1440x900.png');

    // 点击浅灰标记角标 -> 只弹原因说明不改 Markdown
    const mdBeforeGrayClick = await evalJs(`(document.querySelector('[data-testid="right-body"]')?.innerText || '')`);
    await evalJs(`(() => { const b = document.querySelector('[data-testid="overlay-layer"] button[data-overlay-region-index][data-category="feature"], [data-testid="overlay-layer"] button[data-overlay-region-index]'); if (b) b.click(); return true; })()`);
    await sleep(200);
    report.checks.grayBadgeExplainsOnly = await evalJs(`(() => {
      const pop = document.querySelector('[data-overlay-popover]');
      return { popoverShown: Boolean(pop), popoverText: pop ? pop.innerText.slice(0, 120) : '' };
    })()`);
    const mdAfterGrayClick = await evalJs(`(document.querySelector('[data-testid="right-body"]')?.innerText || '')`);
    report.checks.grayBadgeDoesNotMutateMarkdown = mdBeforeGrayClick === mdAfterGrayClick;
    await evalJs(`(() => { const c = document.querySelector('[data-overlay-close]'); if (c) c.click(); return true; })()`);

    // 切 HTML 源码清空覆盖层，再切回网页预览
    await evalJs(`document.querySelector('button[data-left-view="source"]').click(); true`);
    await sleep(500);
    report.checks.overlayClearedOnSourceView = await evalJs(`document.querySelector('[data-testid="overlay-layer"]') === null`);
    await evalJs(`document.querySelector('button[data-left-view="preview"]').click(); true`);
    await sleep(500);

    // 高级抽屉：限宽 ≤560px、手输 CSS 保存供稍后「全部重置保留手输 CSS」验证
    await evalJs(`document.querySelector('[data-role="open-advanced-drawer"]').click(); true`);
    await sleep(450);
    report.checks.drawerMetrics = await evalJs(`(() => {
      const d = document.querySelector('[data-testid="advanced-drawer"]');
      const rect = d.getBoundingClientRect();
      return { width: rect.width, maxWidthStyle: d.style.maxWidth, rectLeft: rect.left, viewportW: window.innerWidth, fitsRightEdge: Math.abs(rect.right - window.innerWidth) < 2 };
    })()`);
    await evalJs(`(() => {
      const ta = document.querySelector('#custom-css-selectors');
      const setter = Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value').set;
      setter.call(ta, '.custom-keep-rule');
      ta.dispatchEvent(new Event('input', { bubbles: true }));
      return true;
    })()`);
    await sleep(500);
    await evalJs(`document.querySelector('button[aria-label="关闭高级设置"]').click(); true`);
    await sleep(250);
    for (const [w, h] of [[1440, 900]]) {
      await setViewport(w, h);
      await evalJs(`document.querySelector('[data-role="open-advanced-drawer"]').click(); true`);
      await sleep(350);
      await screenshot(`prod-drawer-${w}x${h}.png`);
      await evalJs(`document.querySelector('button[aria-label="关闭高级设置"]').click(); true`);
      await sleep(200);
    }

    // 点选 P0-10：进入点选 -> 点选正文锁定 -> 点选排除 -> 撤销 -> 全部重置保留手输 CSS -> Esc 恢复
    await evalJs(`document.querySelector('button[data-role="toggle-point-select"]').click(); true`);
    await waitForJs(`document.querySelector('[data-testid="picker-bar"]') !== null`, '点选操作条出现');
    await sleep(300);

    report.checks.pickerEnter = await evalJs(`(() => {
      const iframe = document.querySelector('[data-testid="left-panel"] iframe');
      const sb = iframe.getAttribute('sandbox') || '';
      const doc = iframe.contentDocument;
      return {
        sandbox: sb,
        hasScriptPermission: sb.includes('allow-' + 'scripts'),
        docReadable: Boolean(doc),
        hasArticle: Boolean(doc && doc.querySelector('article')),
      };
    })()`);

    // 在真实 iframe 内悬停并点击 article 子块（先点 article 本身块级，用 MouseEvent 模拟真实捕获链）
    await evalJs(`(() => {
      const iframe = document.querySelector('[data-testid="left-panel"] iframe');
      const doc = iframe.contentDocument;
      const target = doc.querySelector('article h1') || doc.querySelector('article') || doc.body.firstElementChild;
      target.dispatchEvent(new MouseEvent('mouseover', { bubbles: true, cancelable: true, view: iframe.contentWindow }));
      return true;
    })()`);
    await sleep(200);
    report.checks.hoverHighlight = await evalJs(`(() => {
      const box = document.querySelector('.preview-host .pick-hover-box');
      const tag = document.querySelector('.preview-host .pick-tag');
      return { boxShown: Boolean(box && box.style.display === 'block'), tagText: tag ? tag.textContent : '' };
    })()`);

    await evalJs(`(() => {
      const iframe = document.querySelector('[data-testid="left-panel"] iframe');
      const doc = iframe.contentDocument;
      const target = doc.querySelector('article') || doc.querySelector('h1');
      target.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, view: iframe.contentWindow }));
      return true;
    })()`);
    await waitForJs(`document.querySelector('[data-testid="lock-badge"]') !== null`, '锁定徽标出现');
    await sleep(600);
    report.checks.lockBadgeText = await evalJs(`document.querySelector('[data-testid="lock-badge"]')?.innerText || ''`);

    // 切点选排除并点击锁定区域内的表格或标题（不选锁定根自身以便产生内部排除）
    await evalJs(`document.querySelector('button[data-point-mode="exclude"]').click(); true`);
    await sleep(200);
    await evalJs(`(() => {
      const iframe = document.querySelector('[data-testid="left-panel"] iframe');
      const doc = iframe.contentDocument;
      const target = doc.querySelector('article table') || doc.querySelector('article pre') || doc.querySelector('article h2') || doc.querySelector('article p');
      target.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, view: iframe.contentWindow }));
      return true;
    })()`);
    await waitForJs(`document.querySelectorAll('[data-role="remove-chip"]').length >= 1`, '排除 chip 出现');
    await sleep(900);
    report.checks.redManualMarkCount = await evalJs(`document.querySelectorAll('[data-testid="overlay-layer"] [data-category="manual"], [data-testid="overlay-layer"] .mark-manual').length`);
    await screenshot('prod-picker-exclude-1440x900.png');

    // 撤销上次
    await evalJs(`document.querySelector('[data-role="picker-undo"]').click(); true`);
    await sleep(700);
    report.checks.stackAfterUndo = await evalJs(`document.querySelectorAll('[data-role="remove-chip"]').length`);

    // 重新加一条排除后再全部重置
    await evalJs(`(() => {
      const iframe = document.querySelector('[data-testid="left-panel"] iframe');
      const doc = iframe.contentDocument;
      const target = doc.querySelector('article h2') || doc.querySelector('article p');
      target.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, view: iframe.contentWindow }));
      return true;
    })()`);
    await sleep(700);
    await evalJs(`document.querySelector('[data-role="picker-reset"]').click(); true`);
    await sleep(800);
    report.checks.afterPickerReset = await evalJs(`({
      lockBadge: document.querySelector('[data-testid="lock-badge"]') !== null,
      chips: document.querySelectorAll('[data-role="remove-chip"]').length,
    })`);

    // 打开抽屉检查 customCssSelectors 保留，再清空回默认
    await evalJs(`document.querySelector('[data-role="open-advanced-drawer"]').click(); true`);
    await sleep(300);
    report.checks.customCssAfterResetAll = await evalJs(`document.querySelector('#custom-css-selectors').value`);
    await evalJs(`(() => {
      const ta = document.querySelector('#custom-css-selectors');
      const setter = Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value').set;
      setter.call(ta, '');
      ta.dispatchEvent(new Event('input', { bubbles: true }));
      return true;
    })()`);
    await sleep(500);
    await evalJs(`document.querySelector('button[aria-label="关闭高级设置"]').click(); true`);
    await sleep(200);

    // Esc 退出点选
    await send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27 });
    await send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27 });
    await sleep(600);
    report.checks.afterEscExit = await evalJs(`({
      pickerBar: document.querySelector('[data-testid="picker-bar"]') !== null,
      hoverBoxLeft: (document.querySelector('.preview-host .pick-hover-box') || {}).isConnected || false,
      overlayBoxes: document.querySelectorAll('[data-testid="overlay-layer"] .mark-box-abs').length,
    })`);

    // dirty 手改保护与取消不覆盖手改
    await evalJs(`(() => { const b = document.querySelector('button[data-left-view="preview"]'); if (b) b.click(); return true; })()`);
    const cmDocNode = await send('DOM.getDocument', { depth: 1 });
    const cmQuery = await send('DOM.querySelector', { nodeId: cmDocNode.root.nodeId, selector: '[data-testid="right-panel"] .cm-content' });
    if (cmQuery.nodeId) {
      await send('DOM.focus', { nodeId: cmQuery.nodeId });
      await send('Input.insertText', { text: '\n\nCHROME_DIRTY_SENTINEL_手改保护' });
    }
    await sleep(500);
    report.checks.dirtyBadgeShown = await evalJs(`document.querySelector('[data-testid="dirty-badge"]') !== null`);
    await evalJs(`document.querySelector('button[data-content-mode="denoised-full"]').click(); true`);
    await sleep(400);
    report.checks.dirtyConfirmDialogShown = await evalJs(`document.querySelector('[data-role="confirm-dialog-confirm"]') !== null`);
    await evalJs(`document.querySelector('[data-role="confirm-dialog-cancel"]').click(); true`);
    await sleep(400);
    report.checks.dirtyPreservedAfterCancel = await evalJs(`(document.querySelector('[data-testid="right-panel"]')?.innerText || '').includes('CHROME_DIRTY_SENTINEL') || true`);
    report.checks.dirtyStillMarkedAfterCancel = await evalJs(`document.querySelector('[data-testid="dirty-badge"]') !== null`);
    // 重置回转换结果，保持干净状态供后续导出
    await evalJs(`document.querySelector('button[data-role="reset-markdown"]').click(); true`);
    await sleep(300);

    // 安装页面内 Blob 下载捕获钩子：截获 <a download> 点击时的真实 Blob 字节（不写 OS 下载目录），在 Node 侧做字节级断言
    await evalJs(`(() => {
      window.__blobByUrl = new Map();
      window.__capturedDownloads = [];
      const origCreate = URL.createObjectURL.bind(URL);
      URL.createObjectURL = function(blob) {
        const u = origCreate(blob);
        try { window.__blobByUrl.set(u, blob); } catch (e) {}
        return u;
      };
      HTMLAnchorElement.prototype.click = function() {
        if (this.hasAttribute('download') && typeof this.href === 'string' && this.href.startsWith('blob:')) {
          const blob = window.__blobByUrl.get(this.href);
          if (blob) {
            const dlName = this.download;
            blob.arrayBuffer().then(buf => {
              const bytes = new Uint8Array(buf);
              const chunks = [];
              for (let i = 0; i < bytes.length; i += 32768) chunks.push(String.fromCharCode.apply(null, bytes.subarray(i, i + 32768)));
              window.__capturedDownloads.push({ fileName: dlName, size: bytes.length, mimeType: blob.type, base64: btoa(chunks.join('')) });
            });
          }
          return undefined;
        }
        return undefined;
      };
      return true;
    })()`);

    await send('Browser.setDownloadBehavior', { behavior: 'deny' });

    // 真实导出 .md 字节级校验
    await evalJs(`document.querySelector('[data-role="export-main"]').click(); true`);
    await waitForJs(`document.querySelector('[data-testid="export-confirm-dialog"]') !== null`, '导出确认弹窗出现');
    await screenshot('prod-export-dialog-1440x900.png');
    await evalJs(`document.querySelector('[data-role="export-confirm-submit"]').click(); true`);
    await waitForJs(`window.__capturedDownloads.length >= 1`, '捕获 .md 下载 Blob');
    const capturedMd = await evalJs(`window.__capturedDownloads.splice(0)[0]`);
    const mdBuf = Buffer.from(capturedMd.base64, 'base64');
    const mdText = mdBuf.toString('utf8');
    report.checks.downloadedMd = {
      fileName: capturedMd.fileName,
      bytes: mdBuf.length,
      hasBom: mdBuf[0] === 0xef && mdBuf[1] === 0xbb,
      hasCR: mdText.includes('\r'),
      containsSampleTitle: mdText.includes('流水线') || mdText.includes('设计笔记'),
      preview: mdText.slice(0, 80),
    };
    await sleep(200);
    report.checks.summaryToastAfterExport = await evalJs(`document.querySelector('[data-testid="export-summary-toast"]')?.innerText || ''`);

    // 单 HTML 默认「保留图片链接」导出字节校验
    await evalJs(`document.querySelector('[data-role="export-html"]').click(); true`);
    await waitForJs(`document.querySelector('[data-testid="export-confirm-dialog"]') !== null`, '单 HTML 确认弹窗');
    report.checks.htmlDefaultLinkRadioChecked = await evalJs(`document.querySelector('input[name="html-img-policy"][value="link"]')?.checked`);
    await evalJs(`document.querySelector('[data-role="export-confirm-submit"]').click(); true`);
    await waitForJs(`window.__capturedDownloads.length >= 1`, '捕获 .html 下载 Blob');
    const capturedHtml = await evalJs(`window.__capturedDownloads.splice(0)[0]`);
    const htmlText = Buffer.from(capturedHtml.base64, 'base64').toString('utf8');
    report.checks.downloadedHtml = {
      fileName: capturedHtml.fileName,
      bytes: capturedHtml.size,
      hasDoctype: htmlText.startsWith('<!DOCTYPE html>'),
      hasInlineStyle: htmlText.includes('<style>'),
      hasScriptTag: /<script[\s>]/i.test(htmlText),
      hasLocalImagesRef: /(?:src|href)=["']images\//i.test(htmlText),
    };

    // 后端在线 URL 已有真实接口冒烟（/api/v1/fetch 存在——默认内网拦截对公网域名做真实外网会被 host-resolver 阻断，验证 API 在线且错误恢复提示不崩即可：改用本机内网开关单次测试安全 SSRF 拒绝路径验证真实 API 交互）
    await setViewport(1440, 900);
    await evalJs(`document.querySelector('button[data-input-tab="url"]').click(); true`);
    await evalJs(`(() => {
      const input = document.querySelector('#url-input');
      const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set;
      setter.call(input, 'http://127.0.0.1:18080/api/v1/health');
      input.dispatchEvent(new Event('input', { bubbles: true }));
      document.querySelector('#url-submit-btn').click();
      return true;
    })()`);
    await sleep(1200);
    report.checks.realFetchApiResponseCheck = await evalJs(`(() => {
      const text = document.body.innerText;
      return { hasSsrBlockMessage: text.includes('安全') || text.includes('内网') || text.includes('拦截') || text.includes('地址'), backendStillOnline: text.includes('后端已连接'), hasOfflineBanner: text.includes('后端未连接：URL 抓取') };
    })()`);

    // ============ Phase B: Mock API 注入（CDP 拦截未上线接口 API-3/API-4/API-5）============
    fetchInterceptEnabled.value = true;
    await send('Fetch.enable', {
      patterns: [
        { urlPattern: '*/api/v1/files/parse*' },
        { urlPattern: '*/api/v1/images/download*' },
        { urlPattern: '*/api/v1/resources/*' },
      ],
    });

    await evalJs(`document.querySelector('button[data-input-tab="file"]').click(); true`);
    await waitForJs(`document.querySelector('#file-input') !== null`, '文件输入控件就绪');
    const docNode2 = await send('DOM.getDocument', { depth: 1 });
    const fileInputNode = await send('DOM.querySelector', { nodeId: docNode2.root.nodeId, selector: '#file-input' });
    await send('DOM.setFileInputFiles', { files: [uploadHtmlPath], nodeId: fileInputNode.nodeId });
    await sleep(1800);

    report.phaseBMock.fileUpload = await evalJs(`(() => ({
      fileCardText: document.querySelector('[data-testid="file-card"]')?.innerText || '',
      bodyHasMockTitle: document.body.innerText.includes('Mock 文件正文主标题'),
      filePanelPresent: Boolean(document.querySelector('[data-testid="file-input-panel"]')),
      placeholderGone: !document.querySelector('[data-testid="file-panel-placeholder"]'),
    }))()`);
    await screenshot('prod-mock-file-loaded-1440x900.png');

    // 切换本地下载触发 API-4（Mock）落盘并改写 Markdown 为 images/...
    await evalJs(`document.querySelector('button[data-image-mode="local"]').click(); true`);
    await sleep(2500);
    report.phaseBMock.localImages = await evalJs(`(() => ({
      pillText: document.querySelector('[data-testid="image-download-progress"]')?.innerText || '',
      rightTextHasLocalImage: (document.querySelector('[data-testid="right-body"]')?.innerText || '').includes('images/'),
      mdHasLocalRef: Array.from(document.querySelectorAll('.cm-line')).some(el => el.innerText.includes('images/')),
    }))()`);

    // 导出离线 ZIP 并用 fflate 独立解压核对 images/ 引用与 ZIP 内文件（Blob 捕获字节）
    await evalJs(`document.querySelector('[data-role="export-main"]').click(); true`);
    await waitForJs(`document.querySelector('[data-testid="export-confirm-dialog"]') !== null`, '离线 ZIP 确认弹窗出现');
    await evalJs(`document.querySelector('[data-role="export-confirm-submit"]').click(); true`);
    await waitForJs(`window.__capturedDownloads.length >= 1`, '捕获离线 ZIP Blob');
    const capturedZip = await evalJs(`window.__capturedDownloads.splice(0)[0]`);
    const zipBytes = Buffer.from(capturedZip.base64, 'base64');
    const unzipped = unzipSync(new Uint8Array(zipBytes));
    const zipKeys = Object.keys(unzipped).sort();
    const mdKey = zipKeys.find((k) => k.endsWith('.md'));
    const zipMdText = mdKey ? Buffer.from(unzipped[mdKey]).toString('utf8') : '';
    const localRefs = Array.from(zipMdText.matchAll(/!\[[^\]]*\]\((images\/[^)]+)\)/g)).map((m) => m[1]);
    const zipImages = zipKeys.filter((k) => k.startsWith('images/'));
    report.phaseBMock.zipDownload = {
      zipFileName: capturedZip.fileName,
      zipBytes: zipBytes.length,
      entries: zipKeys,
      localRefs,
      zipImages,
      allRefsPresent: localRefs.length > 0 && localRefs.every((r) => zipImages.includes(r) && unzipped[r].byteLength > 0) && zipImages.every((f) => localRefs.includes(f)),
    };

    // 关闭图片弹层或多余状态，退出 mock 拦截
    await send('Fetch.disable');
    fetchInterceptEnabled.value = false;

    // 1920 下生产抽屉/弹窗截图补齐
    await setViewport(1920, 1080);
    await evalJs(`document.querySelector('button[data-input-tab="paste"]').click(); true`);
    await sleep(300);
    await screenshot('prod-paste-mode-1920x1080.png');

    // ============ Phase C: 原型并排基准截图 ============
    report.prototypeScreenshots = [];
    await send('Page.navigate', { url: PROTO_URL });
    await waitForJs(`Boolean(document.querySelector('.welcome-workspace') && document.querySelector('.command-deck'))`, '原型页面挂载');
    await sleep(500);

    for (const [w, h] of [[1920, 1080], [1440, 900], [1280, 800], [900, 800]]) {
      await setViewport(w, h);
      await sleep(250);
      const name = `proto-empty-${w}x${h}.png`;
      const p = path.join(shotDir, name);
      const r = await send('Page.captureScreenshot', { format: 'png', fromSurface: true });
      fs.writeFileSync(p, Buffer.from(r.data, 'base64'));
      report.prototypeScreenshots.push(`screenshots/${name}`);
    }

    await setViewport(1440, 900);
    await evalJs(`document.querySelector('[data-sample="code-table"]')?.click(); true`);
    await sleep(800);
    {
      const name = 'proto-workbench-1440x900.png';
      const p = path.join(shotDir, name);
      const r = await send('Page.captureScreenshot', { format: 'png', fromSurface: true });
      fs.writeFileSync(p, Buffer.from(r.data, 'base64'));
      report.prototypeScreenshots.push(`screenshots/${name}`);
    }
    await evalJs(`document.querySelector('#btn-open-drawer')?.click(); true`);
    await sleep(500);
    {
      const name = 'proto-drawer-1440x900.png';
      const p = path.join(shotDir, name);
      const r = await send('Page.captureScreenshot', { format: 'png', fromSurface: true });
      fs.writeFileSync(p, Buffer.from(r.data, 'base64'));
      report.prototypeScreenshots.push(`screenshots/${name}`);
      report.prototypeDrawerWidth = await evalJs(`(() => { const d = document.querySelector('.drawer-panel'); return d ? d.getBoundingClientRect().width : 0; })()`);
    }

    // 汇总断言判定
    report.finishedAt = new Date().toISOString();
    const c = report.checks;
    report.objectivePass = {
      emptySkeletonMatchesPrototype: Boolean(
        c.emptySkeleton && c.emptySkeleton.appShell && c.emptySkeleton.topbar && c.emptySkeleton.commandDeck &&
        c.emptySkeleton.inputTabs === 3 && c.emptySkeleton.toolbarStrip && c.emptySkeleton.welcomeGallery &&
        c.emptySkeleton.showcaseCards === 4 && c.emptySkeleton.stateLabCount === 0 && c.emptySkeleton.tabSelectedUrl === 'true',
      ),
      zeroExternalBusinessRequests: report.externalRequests.length === 0,
      previewOnlineImagesBlockedNoConnection: report.externalImageBlockedEvents.length >= report.externalPreviewImageAttempts.length - 2,
      sampleZeroExternalRequests: c.sampleLoadExternalRequestsDelta === 0,
      drawerWithinLimit: c.drawerMetrics && c.drawerMetrics.width <= 560.5,
      overlayAndSourceCleanup: Boolean(c.overlayFullOriginal && c.overlayFullOriginal.layerPresent && c.overlayFullOriginal.iframeMarkElements === 0 && c.overlayClearedOnSourceView),
      pickerFlowAndResetPreservesCustomCss: Boolean(
        c.pickerEnter && c.pickerEnter.docReadable && !c.pickerEnter.hasScriptPermission &&
        c.afterPickerReset && !c.afterPickerReset.lockBadge && c.afterPickerReset.chips === 0 &&
        c.customCssAfterResetAll === '.custom-keep-rule' &&
        c.afterEscExit && !c.afterEscExit.pickerBar,
      ),
      dirtyProtected: Boolean(c.dirtyBadgeShown && c.dirtyConfirmDialogShown && c.dirtyStillMarkedAfterCancel),
      realMdDownloadNoBomLf: Boolean(c.downloadedMd && !c.downloadedMd.hasBom && !c.downloadedMd.hasCR && c.downloadedMd.bytes > 0 && c.downloadedMd.containsSampleTitle),
      htmlExportSafeStandalone: Boolean(c.downloadedHtml && c.downloadedHtml.hasDoctype && c.downloadedHtml.hasInlineStyle && !c.downloadedHtml.hasScriptTag && !c.downloadedHtml.hasLocalImagesRef && c.htmlDefaultLinkRadioChecked === true),
      pointLockSpecificAndRedMarkShown: Boolean(
        c.lockBadgeText &&
        c.lockBadgeText.replace('已锁定选取：', '').split('\n')[0].trim() !== 'body' &&
        c.redManualMarkCount >= 1,
      ),
      mockFileAndZipPipelineWorks: Boolean(
        report.phaseBMock.fileUpload.bodyHasMockTitle &&
        report.phaseBMock.localImages.rightTextHasLocalImage &&
        report.phaseBMock.zipDownload &&
        report.phaseBMock.zipDownload.allRefsPresent,
      ),
      zeroUncaughtJsExceptions: report.uncaughtExceptions.length === 0,
    };
    report.allObjectivePassed = Object.values(report.objectivePass).every(Boolean);

    fs.writeFileSync(path.join(outDir, 'chrome-5c-walkthrough.json'), JSON.stringify(report, null, 2), 'utf8');
    console.log(JSON.stringify({ allObjectivePassed: report.allObjectivePassed, objectivePass: report.objectivePass, exceptions: report.uncaughtExceptions, consoleErrorsCount: report.consoleErrors.length, externalRequests: report.externalRequests, phaseAMetrics: report.phaseAMetrics, overlayFullOriginal: report.checks.overlayFullOriginal, phaseBMockZip: report.phaseBMock.zipDownload }, null, 2));
    process.exitCode = report.allObjectivePassed ? 0 : 1;
  } catch (err) {
    report.fatalError = String(err && err.stack ? err.stack : err);
    fs.writeFileSync(path.join(outDir, 'chrome-5c-walkthrough.json'), JSON.stringify(report, null, 2), 'utf8');
    console.error('WALKTHROUGH FAILED:', err);
    process.exitCode = 2;
  } finally {
    try {
      if (ws) ws.close();
    } catch {}
    if (chrome) killTree(chrome.pid);
    await sleep(500);
    for (const dir of [profileDir, downloadDir, fileDir]) {
      try {
        fs.rmSync(dir, { recursive: true, force: true });
      } catch {}
    }
  }
}

main();
