import http from 'node:http';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const WEB_DIR = 'e:\\Desktop\\Workspace2\\Web2MD\\web';

export default async function run(ctx) {
  const buildDir = fs.mkdtempSync(path.join(os.tmpdir(), 'w2m-t014-build-'));
  const outDir = path.join(buildDir, 'out');
  const entryPath = path.join(buildDir, 'entry.ts');
  const fwdWeb = WEB_DIR.replace(/\\/g, '/');

  const entryCode = `
import { buildPreviewSrcdoc, buildRightPreviewSrcdoc, renderMarkdownToSafeHtml, resolvePreviewSandbox } from '${fwdWeb}/src/core/render/index';
export const T014 = { buildPreviewSrcdoc, buildRightPreviewSrcdoc, renderMarkdownToSafeHtml, resolvePreviewSandbox };
`;
  fs.writeFileSync(entryPath, entryCode, 'utf8');
  const vite = await import(pathToFileURL(path.join(WEB_DIR, 'node_modules/vite/dist/node/index.js')).href);
  await vite.build({
    root: WEB_DIR,
    configFile: false,
    logLevel: 'silent',
    build: {
      lib: { entry: entryPath, formats: ['iife'], name: 'T014Bundle', fileName: () => 'bundle.js' },
      outDir,
      emptyOutDir: true,
      target: 'es2022',
    },
  });
  const outFile = path.join(outDir, 'bundle.js');
  const bridgeHtml = '<script src="/bundle.js"></script><script>window.__T014 = window.T014Bundle.T014 || window.T014Bundle;</script>';

  let navHits = [];
  const server = http.createServer((req, res) => {
    if (req.url === '/bundle.js') {
      res.writeHead(200, { 'Content-Type': 'application/javascript; charset=utf-8' });
      res.end(fs.readFileSync(outFile));
      return;
    }
    if (req.url && req.url.startsWith('/target-page')) {
      navHits.push({ url: req.url, time: Date.now() });
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
      res.end('<!DOCTYPE html><html><body>NAVIGATED_TO_TARGET_PAGE</body></html>');
      return;
    }
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
    res.end('<!DOCTYPE html><html><head><meta charset="utf-8"><title>T014 Chrome Sandbox Check</title></head><body><div id="host"></div>' + bridgeHtml + '</body></html>');
  });
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const addr = server.address();
  const baseUrl = `http://127.0.0.1:${addr.port}/`;

  let pageApi;
  try {
    pageApi = await ctx.newPage(baseUrl);
    await pageApi.evaluate('window.__T014 ? true : Promise.reject(new Error("bundle not loaded"))');

    // 1. 挂载正式左栏 iframe（sandbox=""，由 resolvePreviewSandbox 计算 key 与 sandbox）
    const setup = await pageApi.evaluate(`(async () => {
      const T = window.__T014;
      const host = document.getElementById('host');
      const sandboxDecision = T.resolvePreviewSandbox({ pointSelectActive: false, onlyInScope: true, markRemoved: true, docId: 'doc1', srcHash: 'h1' });
      const sourceHtml = '<!DOCTYPE html><html><head><title>原始页</title></head><body style="margin:0;padding:10px">' +
        '<script>try{parent.document.documentElement.setAttribute("data-w2m-pwn","1")}catch(e){}</script>' +
        '<h1 style="margin:0 0 8px">左栏预览标题</h1>' +
        '<p style="margin:4px 0"><a id="link1" style="display:inline-block;font-size:20px;padding:8px;background:#eef" href="' + ${JSON.stringify(baseUrl)} + 'target-page?from=link1">目标链接甲</a></p>' +
        '<p style="margin:4px 0"><a id="link2" style="display:inline-block;font-size:20px;padding:8px;background:#eef" href="' + ${JSON.stringify(baseUrl)} + 'target-page?from=link2">目标链接乙</a></p>' +
        '</body></html>';
      const srcdoc = T.buildPreviewSrcdoc(sourceHtml, { baseUrl: ${JSON.stringify(baseUrl)} });

      const iframe = document.createElement('iframe');
      iframe.id = 'left-preview';
      iframe.setAttribute('sandbox', sandboxDecision.sandbox);
      iframe.style.width = '700px';
      iframe.style.height = '360px';
      iframe.style.border = '1px solid #ccc';
      let loadCount = 0;
      iframe.addEventListener('load', () => { loadCount++; });
      window.__leftLoadCount = () => loadCount;
      iframe.setAttribute('srcdoc', srcdoc);
      host.appendChild(iframe);

      await new Promise((resolve) => {
        const check = () => {
          if (loadCount >= 1) resolve();
          else setTimeout(check, 25);
        };
        setTimeout(check, 25);
      });
      await new Promise((r) => setTimeout(r, 200));

      const cs = iframe.getAttribute('sandbox');
      const rect = iframe.getBoundingClientRect();
      return {
        sandboxAttr: cs,
        iframeKeyPrefix: sandboxDecision.iframeKey,
        loadCount,
        contentDocumentIsNull: iframe.contentDocument === null,
        rect: { left: rect.left, top: rect.top, width: rect.width, height: rect.height },
        srcdocHasNoAnchorHref: srcdoc.indexOf('<a') >= 0 && !/<a[^>]*\\shref=/i.test(srcdoc),
        outerPwnAttr: document.documentElement.getAttribute('data-w2m-pwn'),
      };
    })()`);

    // 2. 真实鼠标点击链接视觉位置 + 真实键盘 Tab / Enter / Space 尝试激活
    const rects = setup.rect;
    const clickPoints = [
      [rects.left + 50, rects.top + 70],
      [rects.left + 50, rects.top + 115],
      [rects.left + 90, rects.top + 75],
    ];
    for (const [x, y] of clickPoints) {
      await pageApi.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x, y });
      await pageApi.send('Input.dispatchMouseEvent', { type: 'mousePressed', x, y, button: 'left', clickCount: 1 });
      await pageApi.send('Input.dispatchMouseEvent', { type: 'mouseReleased', x, y, button: 'left', clickCount: 1 });
      await ctx.sleep(60);
    }

    // 聚焦 iframe 后连续发送真实键盘 Tab 与 Enter（CDP Input.dispatchKeyEvent）
    await pageApi.evaluate('document.getElementById("left-preview").focus(); true');
    for (let round = 0; round < 4; round++) {
      await pageApi.pressKey('Tab', 'Tab', 9);
      await ctx.sleep(50);
      await pageApi.pressKey('Enter', 'Enter', 13);
      await ctx.sleep(50);
      await pageApi.pressKey(' ', 'Space', 32);
      await ctx.sleep(50);
    }
    await ctx.sleep(500);

    const afterRealInteractions = await pageApi.evaluate(`(() => ({
      loadCount: window.__leftLoadCount(),
      contentDocumentIsNull: document.getElementById('left-preview').contentDocument === null,
      locationHref: window.location.href,
      pwnAttr: document.documentElement.getAttribute('data-w2m-pwn'),
    }))()`);
    const navHitsAfterRealPanel = navHits.filter((n) => n.url.includes('from=link')).length;

    // 3. 阳性对照组：同样 sandbox="" 但保留 href 的对照 iframe，验证同样鼠标点击确实会造成 iframe 内自导航（证明检测非假阳性）
    const controlSetup = await pageApi.evaluate(`(() => {
      const iframe = document.createElement('iframe');
      iframe.id = 'control-iframe';
      iframe.setAttribute('sandbox', '');
      iframe.style.width = '500px';
      iframe.style.height = '200px';
      let loadCount = 0;
      iframe.addEventListener('load', () => { loadCount++; });
      window.__ctrlLoadCount = () => loadCount;
      iframe.setAttribute('srcdoc', '<!DOCTYPE html><html><body style="margin:0;padding:10px"><a id="ctrl-link" style="display:inline-block;font-size:24px;padding:10px" href="${baseUrl}target-page?from=control">控制组链接</a></body></html>');
      document.getElementById('host').appendChild(iframe);
      return new Promise((resolve) => {
        const t = () => {
          if (loadCount >= 1) {
            const r = iframe.getBoundingClientRect();
            resolve({ left: r.left, top: r.top });
          } else setTimeout(t, 25);
        };
        setTimeout(t, 25);
      });
    })()`);
    const ctrlX = controlSetup.left + 60;
    const ctrlY = controlSetup.top + 30;
    await pageApi.send('Input.dispatchMouseEvent', { type: 'mousePressed', x: ctrlX, y: ctrlY, button: 'left', clickCount: 1 });
    await pageApi.send('Input.dispatchMouseEvent', { type: 'mouseReleased', x: ctrlX, y: ctrlY, button: 'left', clickCount: 1 });
    await ctx.sleep(600);
    const controlResult = await pageApi.evaluate(`(() => ({
      loadCount: window.__ctrlLoadCount(),
      contentDocumentIsNull: document.getElementById('control-iframe').contentDocument === null,
    }))()`);
    const controlNavHits = navHits.filter((n) => n.url.includes('from=control')).length;

    // 4. 右栏渲染预览 sandbox="" 与禁脚本验证
    const rightCheck = await pageApi.evaluate(`(async () => {
      const T = window.__T014;
      const md = '---\\ntitle: 测试标题\\n---\\n\\n# 正文H1\\n\\n- [x] 任务项\\n\\n<script>window.__rightPwn = 1;</script>';
      const res = T.renderMarkdownToSafeHtml(md);
      const iframe = document.createElement('iframe');
      iframe.id = 'right-preview';
      iframe.setAttribute('sandbox', '');
      let loadCount = 0;
      iframe.addEventListener('load', () => { loadCount++; });
      iframe.setAttribute('srcdoc', T.buildRightPreviewSrcdoc(res.html, res.frontmatterData));
      document.getElementById('host').appendChild(iframe);
      await new Promise((r) => setTimeout(r, 300));
      return {
        sandboxAttr: iframe.getAttribute('sandbox'),
        loadCount,
        contentDocumentIsNull: iframe.contentDocument === null,
        rightPwn: window.__rightPwn,
        htmlHasH1: res.html.indexOf('<h1') >= 0,
        htmlHasScript: res.html.indexOf('<script') >= 0,
      };
    })()`);

    const checks = {
      sandboxExactEmpty: setup.sandboxAttr === '',
      isolatedKeyPrefix: setup.iframeKeyPrefix.startsWith('sandbox-isolated-'),
      srcdocLinkHrefRemoved: setup.srcdocHasNoAnchorHref,
      contentDocumentNullBeforeAndAfter: setup.contentDocumentIsNull && afterRealInteractions.contentDocumentIsNull,
      loadCountStayedOneAfterRealClicksAndKeys: setup.loadCount === 1 && afterRealInteractions.loadCount === 1,
      zeroNavigationRequestsFromRealPanel: navHitsAfterRealPanel === 0,
      mainWindowUrlUnchanged: afterRealInteractions.locationHref === baseUrl,
      noScriptExecutionFromPreview: setup.outerPwnAttr === null && afterRealInteractions.pwnAttr === null,
      positiveControlNavigatedProvesTestSensitivity: controlNavHits === 1 && controlResult.loadCount === 2 && controlResult.contentDocumentIsNull,
      rightPreviewSandboxAlwaysEmpty: rightCheck.sandboxAttr === '' && rightCheck.contentDocumentIsNull && rightCheck.loadCount === 1,
      rightPreviewCleanAndNoScript: rightCheck.rightPwn === undefined && rightCheck.htmlHasH1 && !rightCheck.htmlHasScript,
    };
    const allPassed = Object.values(checks).every(Boolean);
    await pageApi.close();
    return {
      allPassed,
      checks,
      detail: {
        setup,
        afterRealInteractions,
        controlResult,
        controlNavHits,
        navHitsTotal: navHits,
        rightCheck,
      },
      browser: { mode: 'headless=new --incognito (isolated temp user-data-dir)', chromePid: ctx.pid, testServerUrl: baseUrl, testServerPid: process.pid },
    };
  } finally {
    server.closeAllConnections?.();
    server.close();
    try { fs.rmSync(buildDir, { recursive: true, force: true }); } catch {}
  }
}
