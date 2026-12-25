import http from 'node:http';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const WEB_DIR = 'e:\\Desktop\\Workspace2\\Web2MD\\web';

export default async function run(ctx) {
  const buildDir = fs.mkdtempSync(path.join(os.tmpdir(), 'w2m-t012-build-'));
  const outDir = path.join(buildDir, 'out');
  const entryPath = path.join(buildDir, 'entry.ts');
  const fwdWeb = WEB_DIR.replace(/\\/g, '/');

  const entryCode = `
import { runPipeline } from '${fwdWeb}/src/core/pipeline/index';
import { createBrowserIframeDomHost } from '${fwdWeb}/src/core/domHost';
import { createBrowserStyleProbe } from '${fwdWeb}/src/core/styleProbe';
import { createDefaultSettings } from '${fwdWeb}/src/core/constants';
export const T012 = { runPipeline, createBrowserIframeDomHost, createBrowserStyleProbe, createDefaultSettings };
`;
  fs.writeFileSync(entryPath, entryCode, 'utf8');
  const vite = await import(pathToFileURL(path.join(WEB_DIR, 'node_modules/vite/dist/node/index.js')).href);
  await vite.build({
    root: WEB_DIR,
    configFile: false,
    logLevel: 'silent',
    build: {
      lib: { entry: entryPath, formats: ['iife'], name: 'T012Bundle', fileName: () => 'bundle.js' },
      outDir,
      emptyOutDir: true,
      target: 'es2022',
    },
  });
  const outFile = path.join(outDir, 'bundle.js');
  const bridgeHtml = '<script src="/bundle.js"></script><script>window.__T012 = window.T012Bundle.T012 || window.T012Bundle;</script>';

  const server = http.createServer((req, res) => {
    if (req.url === '/pending-img') {
      // 只发响应头不发响应体，让图片持续处于加载中（布局 0×0），流水线结束后再关闭连接。
      res.writeHead(200, { 'Content-Type': 'image/png', 'Cache-Control': 'no-store' });
      res.flushHeaders();
      return;
    }
    if (req.url === '/bundle.js') {
      res.writeHead(200, { 'Content-Type': 'application/javascript; charset=utf-8' });
      res.end(fs.readFileSync(outFile));
      return;
    }
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
    res.end('<!DOCTYPE html><html><head><meta charset="utf-8"><title>T012 Chrome Check</title></head><body><div id="host"></div>' + bridgeHtml + '</body></html>');
  });
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const addr = server.address();
  const baseUrl = `http://127.0.0.1:${addr.port}/`;

  let pageApi;
  try {
    pageApi = await ctx.newPage(baseUrl);
    await pageApi.evaluate('window.__T012 ? true : Promise.reject(new Error("bundle not loaded"))');

    const sampleHtml = `<!DOCTYPE html><html><head><meta charset="utf-8"><title>响应式去噪验证文章</title>
      <style>
        .mobile-copy { display: none; }
        .side-float { position: fixed; bottom: 0; left: 0; height: 60px; width: 80px; background: #fff; }
        .desktop-main { font-size: 16px; line-height: 1.8; }
      </style>
    </head><body>
      <nav><a href="/">首页</a> <a href="/list">列表</a></nav>
      <div class="mobile-copy">CSS隐藏重复副本文字移动端专属隐藏层内容</div>
      <div class="side-float"><a href="/kf">客服</a></div>
      <main class="desktop-main"><article>
        <h1>响应式去噪验证文章</h1>
        <p>${'这是一段用于验证类样式隐藏和固定悬浮去噪的正文段落内容，包含足够长度以确保阅读器稳定提取正文主体不被误判。'.repeat(3)}</p>
        <p>${'第二段核心正文继续补充关于转换源一致性与固定基准视口独立性的说明文字，确保两种窗口宽度下结果完全一致。'.repeat(3)}</p>
        <table><tr><th>项目</th><th>数值</th></tr><tr><td>甲</td><td>100</td></tr></table>
        <pre data-lang="python"><code>print("ok")</code></pre>
        <img src="/img/pic.png" alt="正文配图">
        <div id="pending-wrap"><img src="${baseUrl}pending-img" alt=""></div>
        <img src="/img/pixel.gif" width="1" height="1" alt="">
      </article></main>
    </body></html>`;

    const runAtWidth = async (width) => {
      await pageApi.send('Emulation.setDeviceMetricsOverride', { width, height: 1000, deviceScaleFactor: 1, mobile: false });
      await pageApi.evaluate('new Promise((r) => requestAnimationFrame(() => r(window.innerWidth)))');
      return pageApi.evaluate(`(async () => {
        const T = window.__T012;
        const container = document.getElementById('host');
        const host = T.createBrowserIframeDomHost(container);
        const probe = T.createBrowserStyleProbe(window);
        const sample = ${JSON.stringify(sampleHtml)};
        const modes = ['smart', 'denoised-full', 'raw-full'];
        const results = {};
        const timings = {};
        for (const m of modes) {
          const t0 = performance.now();
          const out = await T.runPipeline(
            { html: sample, baseUrl: 'https://example.com/post/', inputUrl: 'https://example.com/post/', settings: { ...T.createDefaultSettings(), contentMode: m } },
            { domHost: host, styleProbe: probe },
          );
          timings[m] = Math.round(performance.now() - t0);
          results[m] = {
            html: out.convertedSourceHtml,
            originalImages: out.originalCounts.images,
            sourceImages: out.sourceCounts.images,
            textChars: out.sourceCounts.textChars,
            removedCount: out.removedRegions.length,
            categories: Array.from(new Set(out.removedRegions.map((r) => r.category))),
          };
        }
        return { innerWidth: window.innerWidth, remainingIframes: container.querySelectorAll('iframe').length, timings, results };
      })()`);
    };

    const r1920 = await runAtWidth(1920);
    const r1200 = await runAtWidth(1200);

    // 异常路径 + 主动取消路径真实 iframe 销毁验证
    const cleanupCheck = await pageApi.evaluate(`(async () => {
      const T = window.__T012;
      const container = document.getElementById('host');
      const sample = ${JSON.stringify(sampleHtml)};
      // A. styleProbe 第 2 次抛错
      const hostA = T.createBrowserIframeDomHost(container);
      let calls = 0;
      const flakyProbe = {
        captureBatch(els, doc) {
          calls++;
          if (calls >= 2) throw new Error('injected styleProbe failure');
          return T.createBrowserStyleProbe(window).captureBatch(els, doc);
        },
      };
      let errCaught = null;
      try {
        await T.runPipeline({ html: sample, baseUrl: 'https://example.com/', settings: T.createDefaultSettings() }, { domHost: hostA, styleProbe: flakyProbe });
      } catch (e) { errCaught = String(e && e.message || e); }
      const iframesAfterError = container.querySelectorAll('iframe').length;

      // B. onProgress 在 step3 触发 AbortController.abort()
      const hostB = T.createBrowserIframeDomHost(container);
      const ac = new AbortController();
      let abortErrName = null;
      try {
        await T.runPipeline(
          { html: sample, baseUrl: 'https://example.com/', settings: T.createDefaultSettings() },
          {
            domHost: hostB,
            styleProbe: T.createBrowserStyleProbe(window),
            signal: ac.signal,
            onProgress: (stage) => { if (stage === 'step3') ac.abort(); },
          },
        );
      } catch (e) { abortErrName = e && e.name; }
      const iframesAfterAbort = container.querySelectorAll('iframe').length;
      return { errCaught, iframesAfterError, abortErrName, iframesAfterAbort };
    })()`);

    await pageApi.send('Emulation.clearDeviceMetricsOverride');

    const modeChecks = {};
    for (const m of ['smart', 'denoised-full', 'raw-full']) {
      const h = r1920.results[m].html;
      modeChecks[m] = {
        cssHiddenTextAbsent: !h.includes('CSS隐藏重复副本文字') && !h.includes('移动端专属隐藏层'),
        sideFloatAbsent: !h.includes('客服') && !h.includes('/kf'),
        coreTextPresent: h.includes('这是一段用于验证类样式隐藏和固定悬浮去噪的正文段落内容') && h.includes('第二段核心正文'),
        noStyleOrLinkTags: !/<style[\s>]/i.test(h) && !/<link[\s>]/i.test(h),
        imageAbsolutized: h.includes('https://example.com/img/pic.png'),
        pending0x0ImagePreserved: h.includes(baseUrl + 'pending-img'),
        explicit1pxTrackerRemoved: !h.includes('pixel.gif'),
        identical1920vs1200: h === r1200.results[m].html,
      };
    }

    const allModesOk = Object.values(modeChecks).every((mc) => Object.values(mc).every(Boolean));
    const checks = {
      innerWidth1920: r1920.innerWidth === 1920,
      innerWidth1200: r1200.innerWidth === 1200,
      allModesPassStyleAndViewportChecks: allModesOk,
      smartAndFullRemovedNonEmpty: r1920.results.smart.removedCount > 0 && r1920.results['denoised-full'].removedCount > 0,
      noLeftoverIframesAfterNormal: r1920.remainingIframes === 0 && r1200.remainingIframes === 0,
      pendingImageDoesNotBlockMountUnder2s: Object.values(r1920.timings).every((ms) => ms < 2000) && Object.values(r1200.timings).every((ms) => ms < 2000),
      errorPathRejectsAndDisposesIframe: !!cleanupCheck.errCaught && cleanupCheck.errCaught.includes('injected styleProbe failure') && cleanupCheck.iframesAfterError === 0,
      abortPathThrowsAbortErrorAndDisposesIframe: cleanupCheck.abortErrName === 'AbortError' && cleanupCheck.iframesAfterAbort === 0,
    };
    const allPassed = Object.values(checks).every(Boolean);
    await pageApi.close();
    return {
      allPassed,
      checks,
      modeChecks,
      timingsMs: { w1920: r1920.timings, w1200: r1200.timings },
      summary: {
        smart: { textChars: r1920.results.smart.textChars, removedCount: r1920.results.smart.removedCount, categories: r1920.results.smart.categories },
        denoisedFull: { textChars: r1920.results['denoised-full'].textChars, removedCount: r1920.results['denoised-full'].removedCount, categories: r1920.results['denoised-full'].categories },
        rawFull: { textChars: r1920.results['raw-full'].textChars, removedCount: r1920.results['raw-full'].removedCount, categories: r1920.results['raw-full'].categories },
      },
      cleanupCheck,
      browser: {
        mode: 'headless=new --incognito (isolated temp user-data-dir)',
        chromePid: ctx.pid,
        testServerUrl: baseUrl,
        testServerPid: process.pid,
        widthsTested: [1920, 1200],
      },
    };
  } finally {
    try { server.closeAllConnections?.(); } catch {}
    server.close();
    try { fs.rmSync(buildDir, { recursive: true, force: true }); } catch {}
  }
}
