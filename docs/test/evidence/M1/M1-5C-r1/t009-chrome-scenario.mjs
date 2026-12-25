import http from 'node:http';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const WEB_DIR = 'e:\\Desktop\\Workspace2\\Web2MD\\web';

export default async function run(ctx) {
  const buildDir = fs.mkdtempSync(path.join(os.tmpdir(), 'w2m-t009-build-'));
  const outDir = path.join(buildDir, 'out');
  const entryPath = path.join(buildDir, 'entry.ts');
  const fwdWeb = WEB_DIR.replace(/\\/g, '/');

  const entryCode = `
import { createBrowserIframeDomHost } from '${fwdWeb}/src/core/domHost';
import { createBrowserStyleProbe, createSnapshotMapStyleProbe } from '${fwdWeb}/src/core/styleProbe';
import { runStep0Base } from '${fwdWeb}/src/core/pipeline/step0Base';
import { runStep1Extract } from '${fwdWeb}/src/core/pipeline/step1Extract';
import { runStep2Sanitize } from '${fwdWeb}/src/core/pipeline/step2Sanitize';
import { createDefaultSettings } from '${fwdWeb}/src/core/constants';
export const T009 = { createBrowserIframeDomHost, createBrowserStyleProbe, createSnapshotMapStyleProbe, runStep0Base, runStep1Extract, runStep2Sanitize, createDefaultSettings };
`;
  fs.writeFileSync(entryPath, entryCode, 'utf8');
  const vite = await import(pathToFileURL(path.join(WEB_DIR, 'node_modules/vite/dist/node/index.js')).href);
  await vite.build({
    root: WEB_DIR,
    configFile: false,
    logLevel: 'silent',
    build: {
      lib: { entry: entryPath, formats: ['iife'], name: 'T009Bundle', fileName: () => 'bundle.js' },
      outDir,
      emptyOutDir: true,
      target: 'es2022',
    },
  });
  const outFile = path.join(outDir, 'bundle.js');
  const bridgeHtml = '<script src="/bundle.js"></script><script>window.__T009 = window.T009Bundle.T009 || window.T009Bundle;</script>';

  const server = http.createServer((req, res) => {
    if (req.url === '/bundle.js') {
      res.writeHead(200, { 'Content-Type': 'application/javascript; charset=utf-8' });
      res.end(fs.readFileSync(outFile));
      return;
    }
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
    res.end('<!DOCTYPE html><html><head><meta charset="utf-8"><title>T009 Chrome Check</title></head><body><div id="host"></div>' + bridgeHtml + '</body></html>');
  });
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const addr = server.address();
  const baseUrl = `http://127.0.0.1:${addr.port}/`;

  let pageApi;
  try {
    pageApi = await ctx.newPage(baseUrl);
    await pageApi.evaluate('window.__T009 ? true : Promise.reject(new Error("bundle not loaded"))');

    const r1 = await pageApi.evaluate(`(async () => {
      const T = window.__T009;
      const container = document.getElementById('host');
      const host = T.createBrowserIframeDomHost(container);
      const probe = T.createBrowserStyleProbe(window);
      const handle = await host.mount('<!DOCTYPE html><html><head><style>.a{display:none}</style></head><body><div class="a">hide</div><script>window.__pwn=1</script></body></html>');
      const iframe = handle.iframe;
      const cs = iframe.ownerDocument.defaultView.getComputedStyle(iframe);
      const computedDisplayBefore = cs.display;
      const computedVisibilityBefore = cs.visibility;
      const computedOpacityBefore = cs.opacity;
      const connectedBeforeDispose = iframe.isConnected;
      const rect = iframe.getBoundingClientRect();
      const target = handle.doc.querySelector('.a');
      const snaps = probe.captureBatch([target], handle.doc);
      const innerSnap = snaps.get(target);
      const sandboxAttr = iframe.getAttribute('sandbox');
      const innerPwn = handle.doc.defaultView.__pwn;
      const outerPwn = window.__pwn;
      host.dispose(handle);
      return {
        sandboxAttr,
        rectWidth: rect.width,
        rectHeight: rect.height,
        styleLeft: iframe.style.left,
        iframeConnected: connectedBeforeDispose,
        computedDisplay: computedDisplayBefore,
        computedVisibility: computedVisibilityBefore,
        computedOpacity: computedOpacityBefore,
        innerADisplay: innerSnap ? innerSnap.display : null,
        innerPwnType: typeof innerPwn,
        outerPwnType: typeof outerPwn,
        iframesAfterDispose: container.querySelectorAll('iframe').length,
        handleConnectedAfterDispose: iframe.isConnected,
      };
    })()`);

    const r2 = await pageApi.evaluate(`(async () => {
      const T = window.__T009;
      const container = document.getElementById('host');
      const host = T.createBrowserIframeDomHost(container);
      const probe = T.createBrowserStyleProbe(window);
      const deps = { domHost: host, styleProbe: probe };
      const ctx0 = await T.runStep0Base({
        html: '<!DOCTYPE html><html><head><style>.cls-hide{display:none}</style></head><body><div class="cls-hide" data-probe="1">class hidden text</div><script type="math/tex">a+b</script><input type="checkbox" checked><style>.keep{color:red}</style></body></html>',
        baseUrl: 'https://example.com/',
        settings: T.createDefaultSettings(),
      }, deps);
      const clsEl = ctx0.workDoc.querySelector('[data-probe="1"]');
      const stSnap = probe.captureBatch([clsEl], ctx0.workDoc).get(clsEl);
      const clsDisplayAtStep1 = stSnap ? stSnap.display : null;
      const styleCountAtStep1 = ctx0.workDoc.querySelectorAll('style').length;
      T.runStep1Extract(ctx0);
      T.runStep2Sanitize(ctx0, deps);
      const styleCountAfterStep2 = ctx0.workDoc.querySelectorAll('style').length;
      const mathTex = ctx0.workDoc.querySelector('[data-tex]')?.getAttribute('data-tex') || null;
      const cbCount = ctx0.workDoc.querySelectorAll('input[type="checkbox"]').length;
      const scriptCount = ctx0.workDoc.querySelectorAll('script').length;
      host.dispose(ctx0.handle);
      return { clsDisplayAtStep1, styleCountAtStep1, styleCountAfterStep2, mathTex, cbCount, scriptCount, iframesAfter: container.querySelectorAll('iframe').length };
    })()`);

    const checks = {
      sandboxExactAllowSameOrigin: r1.sandboxAttr === 'allow-same-origin',
      viewport1280x800: Math.round(r1.rectWidth) === 1280 && Math.round(r1.rectHeight) === 800,
      negativeLeftNotHidden: r1.styleLeft === '-10000px' && r1.iframeConnected === true && r1.computedDisplay !== '' && r1.computedDisplay !== 'none' && r1.computedVisibility === 'visible' && Number(r1.computedOpacity) === 1,
      computedDisplayReadable: r1.innerADisplay === 'none',
      scriptBlockedBySandboxAndCsp: r1.innerPwnType === 'undefined' && r1.outerPwnType === 'undefined',
      disposeRemovesIframe: r1.iframesAfterDispose === 0 && r1.handleConnectedAfterDispose === false,
      pipelineClassHiddenDetected: r2.clsDisplayAtStep1 === 'none',
      stylesRetainedThroughStep2: r2.styleCountAtStep1 === 2 && r2.styleCountAfterStep2 === 2,
      mathExtractedOnMountedTree: r2.mathTex === 'a+b',
      checkboxKeptScriptRemoved: r2.cbCount === 1 && r2.scriptCount === 0,
      pipelineIframeDisposed: r2.iframesAfter === 0,
    };
    const allPassed = Object.values(checks).every(Boolean);
    await pageApi.close();
    return {
      allPassed,
      checks,
      detail: { offscreen: r1, pipeline: r2 },
      browser: { mode: 'headless=new --incognito', profileDir: ctx.profileDir, chromePid: ctx.pid, testServerUrl: baseUrl, testServerPid: process.pid },
    };
  } finally {
    server.close();
    try { fs.rmSync(buildDir, { recursive: true, force: true }); } catch {}
  }
}
