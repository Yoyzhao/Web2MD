// 步骤 7 T-043 跨模块主链路真实浏览器系统联调（隔离 Chrome BrowserContext + 真实 CDP 输入 + 独立 Python 磁盘回读）。
// 覆盖：
//   1) URL→去噪→三档切换→三段漏斗→导出 .md（5180/18080 双入口，可控文章 + 公开文章 URL，smart 回退 SMART_FALLBACK 与多栏找回）
//   2) 点选正文/点选排除/三色标记/撤销、chip×、红标移除、全部重置（保留手输 CSS）/Esc 退出恢复视图与 onlyInScope（全程无 allow-scripts）
//   3) 图片本地下载（含取消/重试未完成与 403 失败明细/重试失败项）→ 离线 ZIP 解压断网渲染 + 单 HTML data URI 断网渲染、失败回退原 URL
//   4) 文件导入链路（403 recovery / 登录墙 warning 快捷跳转变文件页并展开另存指引 → 上传真实 Chrome .mhtml 与 .zip → 复用点选与导出）
// 用法：& 'D:\nvm\v24.24.0\node.exe' tests/e2e/t043SystemMainLink.cjs

const { spawn, execFileSync } = require('child_process');
const fs = require('fs');
const path = require('path');
const { pathToFileURL } = require('url');

const { launchBrowser } = require('./cdpBrowser.cjs');
const { makeUiHelpers } = require('./s6TestCommon.cjs');
const { sleep, waitForAsync, runPythonVerify, exportViaDialog } = require('./s6ExportHelpers.cjs');

const ROOT = path.resolve(__dirname, '..', '..');
const EVID = process.env.S7_EVIDENCE_DIR
  ? path.resolve(process.env.S7_EVIDENCE_DIR)
  : path.join(ROOT, 'docs', 'test', 'evidence', 'M1', 'M1-7-r1');
const SHOTS = path.join(EVID, 'screenshots');
const ART = path.join(ROOT, 'tests', '.artifacts', `t043-${Date.now()}`);

fs.mkdirSync(SHOTS, { recursive: true });
fs.mkdirSync(ART, { recursive: true });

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
        const r = await fetch(`${state.baseUrl}/__health`);
        if (r.ok) break;
      } catch {}
    }
    await sleep(200);
  }
  if (!state || !state.baseUrl) {
    throw new Error(`sys fixture 启动失败: ${stderr}`);
  }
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
      let h = f.memoizedState;
      let guard = 0;
      while (h && typeof h === 'object' && guard < 30) {
        const ms = h.memoizedState;
        if (ms && typeof ms === 'object' && Array.isArray(ms.imageAssets) && ms.load && 'imageMode' in ms && 'settings' in ms) {
          found = ms;
          return;
        }
        h = h.next;
        guard++;
      }
      visit(f.child);
      visit(f.sibling);
    }
    const hostRoot = rootEl[key];
    visit((hostRoot.stateNode && hostRoot.stateNode.current) || hostRoot);
    if (!found) return null;
    const s = found;
    const iframe = document.querySelector('[data-testid="left-body"] iframe');
    const scopeCb = document.querySelector('#left-only-in-scope');
    const saveGuide = document.querySelector('#save-guide-box');
    return JSON.parse(JSON.stringify({
      imageMode: s.imageMode,
      allowPrivate: s.allowPrivate,
      imageAssets: s.imageAssets || [],
      imageDownload: s.imageDownload || {},
      isLoading: Boolean(s.load && s.load.isLoading),
      isRecomputing: Boolean(s.load && s.load.isRecomputing),
      backendOnline: Boolean(s.load && s.load.backendOnline),
      markdown: s.result && typeof s.result.markdown === 'string' ? s.result.markdown : '',
      isDirty: Boolean(s.result && s.result.isDirty),
      sourceType: s.source ? s.source.sourceType : null,
      charset: s.source ? s.source.charset : null,
      title: s.source ? s.source.title : null,
      baseUrl: s.source ? s.source.baseUrl : null,
      fileName: s.source ? s.source.fileName : null,
      warnings: (s.warnings || []).map((w) => ({ code: w.code, action: w.action, severity: w.severity, message: (w.message || '').slice(0, 200) })),
      onlyInScope: s.ui ? s.ui.onlyInScope : null,
      leftView: s.ui ? s.ui.leftView : null,
      rightView: s.ui ? s.ui.rightView : null,
      inputTab: s.ui ? s.ui.inputTab : null,
      saveGuideExpanded: s.ui ? Boolean(s.ui.saveGuideExpanded) : null,
      contentMode: s.settings ? s.settings.contentMode : null,
      includeSelector: s.settings ? s.settings.includeSelector : '',
      pickedExcludeStack: s.settings && Array.isArray(s.settings.pickedExcludeStack) ? s.settings.pickedExcludeStack : [],
      customCssSelectors: s.settings && Array.isArray(s.settings.customCssSelectors) ? s.settings.customCssSelectors : [],
      pointSelectActive: Boolean(s.pointSelect && s.pointSelect.active),
      pointSubMode: s.pointSelect ? s.pointSelect.subMode : null,
      confirmDialogType: s.confirmDialog ? s.confirmDialog.type : null,
      dom: {
        scopeChecked: scopeCb ? scopeCb.checked : null,
        scopeDisabled: scopeCb ? scopeCb.disabled : null,
        saveGuideOpen: saveGuide ? Boolean(saveGuide.open) : null,
        iframeSandbox: iframe ? iframe.getAttribute('sandbox') : null,
        hasPickerBar: Boolean(document.querySelector('[data-testid="picker-bar"]')),
        hasHoverBox: Boolean(document.querySelector('[data-testid="pick-hover-box"]')),
        hasLockBadge: Boolean(document.querySelector('[data-testid="lock-badge"]')),
        funnelStages: document.querySelectorAll('.funnel-stage').length,
        funnelMarkdownText: document.querySelector('[data-testid="funnel-markdown"]')?.textContent || '',
        onlyInScopeDisabledNote: Boolean(document.querySelector('[data-testid="only-in-scope-disabled-note"]')),
      },
    }));
  })()`);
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

async function submitUrlAndWait(b, ui, url, allowPrivate, byEnter = false) {
  await ui.ensureInputTab('url');
  await b.waitFor(`!document.querySelector('#url-submit-btn') || document.querySelector('#url-submit-btn').getAttribute('data-loading') !== 'true'`, 8000);
  await ui.setUrlPrivateBox(Boolean(allowPrivate));
  await b.setValue('#url-charset-select', 'auto');
  await b.setValue('#url-input', url);
  await b.sleep(40);
  b.clearNetwork();
  if (byEnter) {
    await b.evalJs(`document.querySelector('#url-input').focus()`);
    await b.send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Enter', code: 'Enter', windowsVirtualKeyCode: 13, nativeVirtualKeyCode: 13 });
    await b.send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Enter', code: 'Enter', windowsVirtualKeyCode: 13, nativeVirtualKeyCode: 13 });
  } else {
    await b.click('#url-submit-btn');
  }
  await ui.waitUrlSettled(35000);
  return getFullState(b);
}

async function switchLocalAndSettle(b, ui, timeoutMs = 40000) {
  await ui.setUrlPrivateBox(true);
  await sleep(80);
  await ui.switchImageMode('local');
  return waitForAsync(async () => {
    const s = await getFullState(b);
    if (
      s &&
      s.imageMode === 'local' &&
      !(s.imageDownload && s.imageDownload.running) &&
      s.imageAssets.length > 0 &&
      s.imageAssets.every((a) => a.status === 'ready' || a.status === 'failed')
    ) {
      return s;
    }
    return null;
  }, timeoutMs, 200, '本地下载图片完成');
}

async function switchContentMode(b, mode) {
  await b.click(`button[data-content-mode="${mode}"]`);
  return waitRecomputed(b, 15000, (s) => s.contentMode === mode);
}

async function mouseClickAt(b, x, y) {
  await b.send('Input.dispatchMouseEvent', { type: 'mousePressed', x, y, button: 'left', clickCount: 1 });
  await b.send('Input.dispatchMouseEvent', { type: 'mouseReleased', x, y, button: 'left', clickCount: 1 });
}

async function getCleanIframePoint(b, innerSelector) {
  return b.evalJs(`(() => {
    const fr = document.querySelector('[data-testid="left-body"] iframe');
    if (!fr || !fr.contentDocument) return { err: 'no-iframe-or-no-doc' };
    const el = fr.contentDocument.querySelector(${JSON.stringify(innerSelector)});
    if (!el) return { err: 'no-element: ' + ${JSON.stringify(innerSelector)} };
    el.scrollIntoView({ block: 'center', inline: 'nearest' });
    window.scrollTo(0, 0);
    const frR = fr.getBoundingClientRect();
    const r = el.getBoundingClientRect();
    const cys = [0.5, 0.35, 0.65, 0.25, 0.75];
    const cxs = [0.5, 0.3, 0.7, 0.2, 0.8];
    for (const cy of cys) {
      for (const cx of cxs) {
        const x = frR.left + r.left + Math.min(Math.max(4, r.width - 4), Math.max(4, r.width * cx));
        const y = frR.top + r.top + Math.min(Math.max(4, r.height - 4), Math.max(4, r.height * cy));
        if (y < frR.top + 4 || y > frR.bottom - 4 || x < frR.left + 4 || x > frR.right - 4) continue;
        if (document.elementFromPoint(x, y) === fr) return { x: Math.round(x), y: Math.round(y), tag: el.tagName, id: el.id };
      }
    }
    return { err: 'no-clean-point', rect: { top: r.top, left: r.left, w: r.width, h: r.height, frTop: frR.top, frBottom: frR.bottom } };
  })()`);
}

async function pressArrowUp(b) {
  await b.send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'ArrowUp', code: 'ArrowUp', windowsVirtualKeyCode: 38, nativeVirtualKeyCode: 38 });
  await b.send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'ArrowUp', code: 'ArrowUp', windowsVirtualKeyCode: 38, nativeVirtualKeyCode: 38 });
}

async function hoverAndExpandTo(b, innerSelector, expandTimes, expectedTagPrefix) {
  let lastInfo = null;
  let lastErr = null;
  for (let attempt = 0; attempt < 4; attempt++) {
    const pt = await getCleanIframePoint(b, innerSelector);
    if (pt.err) throw new Error(`定位 iframe 内元素坐标失败: ${JSON.stringify(pt)}`);
    await b.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: pt.x, y: pt.y });
    let hoverInitial = '';
    for (let w = 0; w < 15; w++) {
      await sleep(120);
      hoverInitial = await b.evalJs(`document.querySelector('[data-testid="pick-hover-tag"]')?.textContent || ''`);
      if (hoverInitial) break;
      // 微调 1px 再移回确保触发新的 mousemove 事件（覆盖 srcdoc 重绑定窗口期）
      await b.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: pt.x + 1, y: pt.y });
      await b.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: pt.x, y: pt.y });
    }
    for (let i = 0; i < expandTimes; i++) {
      await pressArrowUp(b);
      await sleep(100);
    }
    const hoverFinal = await b.evalJs(`document.querySelector('[data-testid="pick-hover-tag"]')?.textContent || ''`);
    lastInfo = { hoverInitial, hoverFinal, point: pt };
    if (!hoverInitial || (expectedTagPrefix && !hoverFinal.startsWith(expectedTagPrefix))) {
      lastErr = new Error(`悬停/调范围候选不符预期: 预期前缀 ${expectedTagPrefix}，实际 ${hoverFinal}（初始 ${hoverInitial}）`);
      await sleep(250);
      continue;
    }
    const pt2 = await b.evalJs(`(() => {
      const fr = document.querySelector('[data-testid="left-body"] iframe');
      const hit = document.elementFromPoint(${pt.x}, ${pt.y});
      return { isIframe: hit === fr, hitTag: hit ? hit.tagName : null, hitHtml: hit && hit !== fr ? hit.outerHTML.slice(0, 160) : '' };
    })()`);
    if (!pt2.isIframe) {
      lastErr = new Error(`点击坐标被非 iframe 元素遮挡: ${JSON.stringify(pt2)}`);
      await sleep(200);
      continue;
    }
    await mouseClickAt(b, pt.x, pt.y);
    await sleep(150);
    return lastInfo;
  }
  throw lastErr || new Error('hoverAndExpandTo 重试耗尽');
}

async function assertSandboxClean(b, label) {
  const info = await b.evalJs(`Array.from(document.querySelectorAll('iframe')).map((f) => ({
    title: f.title,
    sandbox: f.getAttribute('sandbox'),
    allowScripts: (f.getAttribute('sandbox') || '').includes('allow-scripts'),
    bothDangerous: (f.getAttribute('sandbox') || '').includes('allow-scripts') && (f.getAttribute('sandbox') || '').includes('allow-same-origin'),
  }))`);
  const bad = info.filter((x) => x.allowScripts || x.bothDangerous || x.sandbox === null);
  if (bad.length > 0) throw new Error(`${label}: iframe 沙箱违规 ${JSON.stringify(bad)}`);
  return info;
}

async function testRow1UrlMainLink(origin, b, ui, fx, tag, publicSampleCollector) {
  const details = {};
  await ui.openFresh(origin);
  await assertSandboxClean(b, `${origin} 初始`);

  // 1. 可控文章 URL：Enter 提交
  const localUrl = `${fx.baseUrl}/sys-main-article`;
  const st0 = await submitUrlAndWait(b, ui, localUrl, true, true);
  const mdSmart = st0.markdown;
  details.initial = {
    title: st0.title,
    sourceType: st0.sourceType,
    charset: st0.charset,
    backendOnline: st0.backendOnline,
    allowPrivateAfter: st0.allowPrivate,
    mdLen: mdSmart.length,
  };
  const okInitial =
    st0.sourceType === 'url' &&
    st0.backendOnline === true &&
    mdSmart.includes('MainPara1Sentinel') &&
    mdSmart.includes('MainPara4Sentinel') &&
    !mdSmart.includes('NavNoiseSentinel') &&
    !mdSmart.includes('SidebarNoiseSentinel') &&
    mdSmart.includes('InArticlePromoSentinel') &&
    mdSmart.includes(`${fx.baseUrl}/docs/chapter-2.html`) &&
    mdSmart.includes(`${fx.baseUrl}/img/ok-a.png`) &&
    mdSmart.includes(`${fx.baseUrl}/img/lazy-1.png`) &&
    !mdSmart.includes('localhost') &&
    !mdSmart.includes('127.0.0.1:5180') &&
    !mdSmart.includes('127.0.0.1:18080') &&
    !mdSmart.includes('\uFFFD');

  // 三段漏斗
  const funnelOk = st0.dom.funnelStages === 3 && st0.dom.funnelMarkdownText.trim().length > 0;

  // 三档切换：denoised-full → raw-full → smart
  const stDen = await switchContentMode(b, 'denoised-full');
  const denOk =
    stDen.contentMode === 'denoised-full' &&
    stDen.markdown.includes('MainPara1Sentinel') &&
    stDen.markdown.includes('TableAlphaCell') &&
    !stDen.markdown.includes('NavNoiseSentinel');
  const stRaw = await switchContentMode(b, 'raw-full');
  const rawOk =
    stRaw.contentMode === 'raw-full' &&
    stRaw.markdown.includes('MainPara1Sentinel') &&
    stRaw.markdown.length >= stDen.markdown.length - 50 &&
    stRaw.dom.onlyInScopeDisabledNote === true;
  const stBack = await switchContentMode(b, 'smart');
  const backOk = stBack.contentMode === 'smart' && stBack.markdown.includes('MainPara1Sentinel') && !stBack.markdown.includes('NavNoiseSentinel');

  // 导出 .md（online 模式）
  await ui.switchImageMode('online');
  await sleep(200);
  const mdBeforeExp = (await getFullState(b)).markdown;
  const dMd = path.join(ART, `${tag}-md-online`);
  fs.rmSync(dMd, { recursive: true, force: true });
  const eMd = await exportViaDialog(b, '[data-role="export-main"]', { downloadDir: dMd, fileName: `${tag}-online-md` });
  const vMd = safeVerify({
    cases: [
      {
        id: 'md-online',
        kind: 'markdown',
        path: eMd.files[0],
        expectExactText: mdBeforeExp,
        expectIncludes: ['MainPara1Sentinel', 'TableAlphaCell', `${fx.baseUrl}/sys-main-article`],
        expectExcludes: ['NavNoiseSentinel', 'SidebarNoiseSentinel', 'localhost', '127.0.0.1:5180', '127.0.0.1:18080', 'images/'],
      },
    ],
  });
  await b.screenshot(path.join(SHOTS, `t043-row1-${tag}-local-smart.png`));
  details.localUrlRow = { okInitial, funnelOk, denOk, rawOk, backOk, mdFile: path.basename(eMd.files[0]), verifyPassed: vMd.allPassed, verify: vMd };

  // 2. smart 失败回退 SMART_FALLBACK + 多栏找回 + view-original 动作
  const stFb = await submitUrlAndWait(b, ui, `${fx.baseUrl}/sys-smart-fallback`, true, false);
  const wFb = stFb.warnings.find((w) => w.code === 'SMART_FALLBACK');
  const noticesFb = await ui.readNotices();
  const noticeFb = noticesFb.find((n) => n.code === 'SMART_FALLBACK');
  const hasViewOrigBtn = await b.evalJs(`Boolean(document.querySelector('button[data-action="view-original"]'))`);
  // 先切到 onlyInScope=true 与源码视图，再点 view-original 验证联动
  await b.setChecked('#left-only-in-scope', true);
  await b.click('[data-left-view="source"]');
  await sleep(250);
  await b.click('button[data-action="view-original"]');
  await sleep(300);
  const stAfterVO = await getFullState(b);
  const fallbackOk =
    Boolean(wFb && wFb.action === 'view-original') &&
    Boolean(noticeFb && noticeFb.severity === 'warning') &&
    stFb.contentMode === 'smart' &&
    stFb.markdown.includes('MulticolLeftSentinel') &&
    stFb.markdown.includes('MulticolRightSentinel') &&
    hasViewOrigBtn &&
    stAfterVO.onlyInScope === false &&
    stAfterVO.leftView === 'preview';
  details.smartFallback = {
    fallbackOk,
    warning: wFb || null,
    notice: noticeFb || null,
    mdHasLeft: stFb.markdown.includes('MulticolLeftSentinel'),
    mdHasRight: stFb.markdown.includes('MulticolRightSentinel'),
    afterViewOriginal: { onlyInScope: stAfterVO.onlyInScope, leftView: stAfterVO.leftView },
  };

  // 3. 公开技术文章 URL：完整转换 + 三档抽验 + 导出 .md（选用实测 0.2~2s 稳定秒开的 MDN HTTP 文档）
  const publicUrl = 'https://developer.mozilla.org/en-US/docs/Web/HTTP';
  const stPub = await submitUrlAndWait(b, ui, publicUrl, false, false);
  const pubSmartOk =
    stPub.backendOnline === true &&
    stPub.markdown.length > 2000 &&
    !stPub.markdown.includes('localhost') &&
    !stPub.markdown.includes('127.0.0.1:5180') &&
    !stPub.markdown.includes('127.0.0.1:18080') &&
    stPub.markdown.includes('HTTP') &&
    stPub.markdown.includes('developer.mozilla.org');
  const stPubDen = await switchContentMode(b, 'denoised-full');
  const stPubRaw = await switchContentMode(b, 'raw-full');
  const stPubBack = await switchContentMode(b, 'smart');
  const pubModesOk =
    stPubDen.markdown.length > 1000 &&
    stPubRaw.markdown.length > 1000 &&
    stPubBack.markdown.includes('HTTP') &&
    stPubBack.contentMode === 'smart';
  const dPubMd = path.join(ART, `${tag}-md-public`);
  fs.rmSync(dPubMd, { recursive: true, force: true });
  const ePubMd = await exportViaDialog(b, '[data-role="export-main"]', { downloadDir: dPubMd, fileName: `${tag}-public-md` });
  const vPubMd = safeVerify({
    cases: [
      {
        id: 'pub-md',
        kind: 'markdown',
        path: ePubMd.files[0],
        expectExactText: stPubBack.markdown,
        expectIncludes: ['developer.mozilla.org'],
        expectExcludes: ['localhost', '127.0.0.1:5180', '127.0.0.1:18080'],
      },
    ],
  });
  details.publicUrlRow = {
    pubSmartOk,
    pubModesOk,
    charset: stPub.charset,
    title: stPub.title,
    mdLenSmart: stPub.markdown.length,
    mdLenDen: stPubDen.markdown.length,
    mdLenRaw: stPubRaw.markdown.length,
    warnings: stPub.warnings,
    pubMdFile: path.basename(ePubMd.files[0]),
    pubVerifyPassed: vPubMd.allPassed,
    pubVerify: vPubMd.allPassed ? { allPassed: true } : vPubMd,
  };
  publicSampleCollector.push({
    origin,
    kind: 'public-full-browser',
    url: publicUrl,
    ok: pubSmartOk && pubModesOk && vPubMd.allPassed,
    charset: stPub.charset,
    title: stPub.title,
    warnings: stPub.warnings.map((w) => w.code),
  });

  return {
    pass: okInitial && funnelOk && denOk && rawOk && backOk && vMd.allPassed && fallbackOk && pubSmartOk && pubModesOk && vPubMd.allPassed,
    details,
  };
}

async function testRow2PointSelect(origin, b, ui, fx, tag, full = true) {
  const details = { steps: {} };
  if (!(await b.evalJs(`location.origin === ${JSON.stringify(origin)}`))) {
    await ui.openFresh(origin);
  }
  await submitUrlAndWait(b, ui, `${fx.baseUrl}/sys-main-article`, true, false);

  // 预置手输 CSS（打开高级抽屉输入 .manual-hide-me；抽屉常驻 DOM，以 aria-hidden 判开关）
  await b.click('[data-role="open-advanced-drawer"]');
  await b.waitFor(`document.querySelector('[data-testid="advanced-drawer"]')?.getAttribute('aria-hidden') === 'false'`, 5000);
  await b.setValue('#custom-css-selectors', '.manual-hide-me');
  await waitRecomputed(b, 12000, (s) => s.customCssSelectors.includes('.manual-hide-me') && !s.markdown.includes('ManualCssTargetSentinel'));
  await b.click('button[aria-label="关闭高级设置"]');
  await b.waitFor(`document.querySelector('[data-testid="advanced-drawer"]')?.getAttribute('aria-hidden') === 'true'`, 5000);

  // 进入点选前：onlyInScope=true，leftView='preview'
  await b.setChecked('#left-only-in-scope', true);
  await b.click('[data-left-view="preview"]');
  await sleep(200);
  const beforeEnter = await getFullState(b);

  // 开启点选：自动展示完整原网页、沙箱 allow-same-origin 无脚本、picker-bar 出现
  await b.click('[data-role="toggle-point-select"]');
  await b.waitFor(`Boolean(document.querySelector('[data-testid="picker-bar"]'))`, 5000);
  await b.waitFor(
    `(() => { const f = document.querySelector('[data-testid="left-body"] iframe'); return Boolean(f && f.getAttribute('sandbox') === 'allow-same-origin' && f.contentDocument && f.contentDocument.querySelector('#main-article')); })()`,
    10000,
  );
  const sbPick = await assertSandboxClean(b, `${origin} 点选中`);
  const stPickOn = await getFullState(b);
  details.steps.enter = {
    onlyInScopeBefore: beforeEnter.onlyInScope,
    onlyInScopeInPick: stPickOn.onlyInScope,
    leftViewInPick: stPickOn.leftView,
    sandbox: stPickOn.dom.iframeSandbox,
    sandboxAll: sbPick,
  };

  // 1. 点选正文：悬停段落 → ↑ 提升到 article#main-article → 点击锁定
  const incClick = await hoverAndExpandTo(b, '#main-article p', 1, 'article#main-article');
  const stLocked = await waitRecomputed(b, 12000, (s) => s.includeSelector !== '' && s.markdown.includes('MainPara1Sentinel'));
  await sleep(300);
  const stLocked2 = await getFullState(b);
  const lockMd = stLocked2.markdown;
  const lockOk =
    stLocked2.includeSelector.includes('main-article') &&
    stLocked2.dom.hasLockBadge === true &&
    lockMd.includes('MainPara1Sentinel') &&
    lockMd.includes('CodeLineSentinel') &&
    lockMd.includes('TableAlphaCell') &&
    lockMd.includes('E = mc^2') &&
    lockMd.includes('InArticlePromoSentinel') &&
    !lockMd.includes('SidebarNoiseSentinel') &&
    !lockMd.includes('NavNoiseSentinel') &&
    !lockMd.includes('FooterNoiseSentinel') &&
    !lockMd.includes('ManualCssTargetSentinel') &&
    !lockMd.includes('lineno');
  // 检查代码块内无行号独立数字行/前缀
  const codeBlockMatch = lockMd.match(/```[\s\S]*?CodeLineSentinel[\s\S]*?```/);
  const codeNoLineNums = Boolean(codeBlockMatch) && !/```[^\n]*\n1\s*\n/.test(codeBlockMatch[0]) && !codeBlockMatch[0].includes('1const');
  details.steps.lock = { incClick, lockOk, codeNoLineNums, selector: stLocked2.includeSelector, hasBadge: stLocked2.dom.hasLockBadge };
  await b.screenshot(path.join(SHOTS, `t043-row2-${tag}-locked.png`));

  // 2. 切点选排除：点框内推广卡 → 红标与 chip 出现，正文保留
  await b.click('button[data-point-mode="exclude"]');
  await sleep(300);
  const excClick = await hoverAndExpandTo(b, '#in-article-extra p', 1, 'div#in-article-extra');
  const stEx1 = await waitRecomputed(b, 12000, (s) => s.pickedExcludeStack.length === 1 && !s.markdown.includes('InArticlePromoSentinel'));
  await sleep(500); // 等 OverlayManager 绘制
  const markInfo1 = await b.evalJs(`(() => {
    const host = document.querySelector('[data-testid="left-body"]');
    const redBoxes = host.querySelectorAll('.mark-box-abs.mark-manual, [data-category="manual"]').length;
    const redBadges = host.querySelectorAll('button[data-manual-selector]').length;
    const chips = document.querySelectorAll('[data-testid="picker-chips-bar"] button[data-role="remove-chip"]').length;
    const chipBarText = document.querySelector('[data-testid="picker-chips-bar"]')?.textContent || '';
    return { redBoxes, redBadges, chips, chipBarText };
  })()`);
  const excOk =
    stEx1.markdown.includes('MainPara1Sentinel') &&
    !stEx1.markdown.includes('InArticlePromoSentinel') &&
    markInfo1.chips >= 1 &&
    markInfo1.redBoxes >= 1;
  details.steps.exclude1 = { excClick, excOk, markInfo: markInfo1, stack: stEx1.pickedExcludeStack };
  await b.screenshot(path.join(SHOTS, `t043-row2-${tag}-excluded.png`));

  if (full) {
    // 3a. 撤销上次
    await b.click('[data-role="picker-undo"]');
    const stUndo = await waitRecomputed(b, 10000, (s) => s.pickedExcludeStack.length === 0 && s.markdown.includes('InArticlePromoSentinel'));
    const undoOk = stUndo.pickedExcludeStack.length === 0 && stUndo.customCssSelectors.includes('.manual-hide-me');

    // 3b. 再排除 → chip × 移除（同时测一次排除 2 项，分别用 chip 和撤销/红标恢复）
    await hoverAndExpandTo(b, '#in-article-extra p', 1, 'div#in-article-extra');
    await waitRecomputed(b, 10000, (s) => s.pickedExcludeStack.length === 1);
    await b.click('button[data-role="remove-chip"][data-chip-index="0"]');
    const stChipRm = await waitRecomputed(b, 10000, (s) => s.pickedExcludeStack.length === 0 && s.markdown.includes('InArticlePromoSentinel'));

    // 3c. 再排除 → 点红标移除排除（三色红标点击恢复）
    await hoverAndExpandTo(b, '#in-article-extra p', 1, 'div#in-article-extra');
    await waitRecomputed(b, 10000, (s) => s.pickedExcludeStack.length === 1 && !s.markdown.includes('InArticlePromoSentinel'));
    await b.waitFor(`document.querySelectorAll('[data-testid="left-body"] button.mark-badge-manual').length > 0`, 8000);
    await b.click(`[data-testid="left-body"] button.mark-badge-manual`);
    const stRedRm = await waitRecomputed(b, 10000, (s) => s.pickedExcludeStack.length === 0 && s.markdown.includes('InArticlePromoSentinel'));

    // 3d. 浅灰标记点击只弹说明不改正文：退出点选/保持点选均可，覆盖层浅灰角标（非 manual）
    const mdBeforeGrey = stRedRm.markdown;
    const greyInfo = await b.evalJs(`(() => {
      const btns = Array.from(document.querySelectorAll('[data-testid="left-body"] button[data-overlay-region-index]'));
      if (!btns.length) return { count: 0 };
      btns[0].click();
      return { count: btns.length, clickedText: btns[0].textContent || '' };
    })()`);
    await b.waitFor(`Boolean(document.querySelector('[data-overlay-popover="1"]'))`, 5000);
    const popText = await b.evalJs(`document.querySelector('[data-overlay-popover="1"]')?.textContent || ''`);
    const stAfterGrey = await getFullState(b);
    await b.click('[data-overlay-close="1"]').catch(() => {});
    const greyOk =
      greyInfo.count > 0 &&
      popText.includes('原因说明') &&
      stAfterGrey.markdown === mdBeforeGrey &&
      stAfterGrey.pickedExcludeStack.length === 0;

    // 3e. 再排除两项（推广卡 + 表格）→ 全部重置：清 include/exclude，但保留 customCssSelectors
    await hoverAndExpandTo(b, '#in-article-extra p', 1, 'div#in-article-extra');
    await waitRecomputed(b, 10000, (s) => s.pickedExcludeStack.length === 1);
    await hoverAndExpandTo(b, '#main-article > p', 0, 'p');
    await waitRecomputed(b, 10000, (s) => s.pickedExcludeStack.length === 2);
    await b.click('[data-role="picker-reset"]');
    const stReset = await waitRecomputed(b, 12000, (s) => s.pickedExcludeStack.length === 0 && s.includeSelector === '' && s.markdown.includes('InArticlePromoSentinel') && s.markdown.includes('TableAlphaCell'));

    const recoverAllOk =
      undoOk &&
      stChipRm.pickedExcludeStack.length === 0 &&
      stRedRm.pickedExcludeStack.length === 0 &&
      greyOk &&
      stReset.pickedExcludeStack.length === 0 &&
      stReset.includeSelector === '' &&
      stReset.customCssSelectors.length === 1 &&
      stReset.customCssSelectors[0] === '.manual-hide-me' &&
      !stReset.markdown.includes('ManualCssTargetSentinel') &&
      stReset.markdown.includes('InArticlePromoSentinel') &&
      stReset.markdown.includes('TableAlphaCell') &&
      !stReset.dom.hasLockBadge;

    details.steps.recovery = {
      undoOk,
      chipRemoveOk: stChipRm.pickedExcludeStack.length === 0 && stChipRm.markdown.includes('InArticlePromoSentinel'),
      redBadgeRemoveOk: stRedRm.pickedExcludeStack.length === 0 && stRedRm.markdown.includes('InArticlePromoSentinel'),
      greyOnlyExplain: { greyOk, greyInfo, popText: popText.slice(0, 160) },
      resetKeepsCustomCss: {
        stack: stReset.pickedExcludeStack,
        includeSelector: stReset.includeSelector,
        customCssSelectors: stReset.customCssSelectors,
        mdHasPromo: stReset.markdown.includes('InArticlePromoSentinel'),
        mdHasManualCssHidden: stReset.markdown.includes('ManualCssTargetSentinel'),
      },
      recoverAllOk,
    };

    // 4. 再次锁定子容器后按 Esc 退出：恢复进入前 onlyInScope=true 与 preview 视图、清理覆盖与监听
    await b.click('button[data-point-mode="include"]');
    await hoverAndExpandTo(b, '#main-article p', 1, 'article#main-article');
    await waitRecomputed(b, 10000, (s) => s.includeSelector !== '');
    await b.evalJs(`document.activeElement && document.activeElement.blur && document.activeElement.blur()`);
    await b.send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27, nativeVirtualKeyCode: 27 });
    await b.send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27, nativeVirtualKeyCode: 27 });
    await b.waitFor(`!document.querySelector('[data-testid="picker-bar"]')`, 6000);
    await sleep(600);
    const stEsc = await getFullState(b);
    const overlayLeft = await b.evalJs(`({
      hoverBoxes: document.querySelectorAll('[data-testid="pick-hover-box"]').length,
      overlayBoxes: document.querySelectorAll('[data-testid="left-body"] .mark-box-abs').length,
      lockBadge: Boolean(document.querySelector('[data-testid="lock-badge"]')),
    })`);
    // Esc 后再按方向键不应触发点选悬停框
    await b.send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'ArrowUp', code: 'ArrowUp', windowsVirtualKeyCode: 38 });
    await b.send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'ArrowUp', code: 'ArrowUp', windowsVirtualKeyCode: 38 });
    await sleep(200);
    const stEsc2 = await getFullState(b);
    const escOk =
      !stEsc.pointSelectActive &&
      !stEsc.dom.hasPickerBar &&
      overlayLeft.hoverBoxes === 0 &&
      stEsc.onlyInScope === true &&
      stEsc.dom.scopeChecked === true &&
      stEsc.leftView === beforeEnter.leftView &&
      stEsc.dom.iframeSandbox === '' &&
      stEsc2.dom.hasHoverBox === false;
    const sbEsc = await assertSandboxClean(b, `${origin} Esc 退出后`);
    details.steps.escExit = { escOk, stEscOnlyInScope: stEsc.onlyInScope, leftView: stEsc.leftView, sandbox: stEsc.dom.iframeSandbox, overlayLeft, sbEsc };
    await b.screenshot(path.join(SHOTS, `t043-row2-${tag}-after-esc.png`));

    details.pass =
      lockOk &&
      codeNoLineNums &&
      excOk &&
      recoverAllOk &&
      escOk &&
      stPickOn.dom.iframeSandbox === 'allow-same-origin' &&
      beforeEnter.onlyInScope === true;
  } else {
    // 精简同源复核：Esc 退出后清锁定复位
    await b.click('[data-role="picker-done"]').catch(() => {});
    await b.evalJs(`(() => { const u = document.querySelector('[data-role="unlock-selection"]'); if (u) u.click(); })()`);
    await sleep(400);
    details.pass = lockOk && codeNoLineNums && excOk && stPickOn.dom.iframeSandbox === 'allow-same-origin';
  }
  return details;
}

async function testRow3ImagesOffline(origin, b, ui, fx, tag) {
  const details = {};
  if (!(await b.evalJs(`location.origin === ${JSON.stringify(origin)}`))) {
    await ui.openFresh(origin);
  }

  // A. 慢图片本地下载：进度胶囊 → 取消 → 取消提示条 + 重试未完成 → 全部就绪
  await submitUrlAndWait(b, ui, `${fx.baseUrl}/sys-slow-images-article?nonce=${tag}-${Date.now()}`, true, false);
  await ui.setUrlPrivateBox(true);
  await sleep(80);
  await ui.switchImageMode('local');
  await b.waitFor(
    `(() => { const btn = document.querySelector('[data-role="cancel-image-download"]'); return Boolean(btn && !btn.disabled); })()`,
    15000,
  );
  await b.screenshot(path.join(SHOTS, `t043-row3-${tag}-img-progress.png`));
  const sawProgressOrCancel = await b.evalJs(`Boolean(document.querySelector('[data-testid="image-download-progress"]')) || Boolean(document.querySelector('[data-role="cancel-image-download"]'))`);
  await b.click('[data-role="cancel-image-download"]');
  await b.waitFor(`Boolean(document.querySelector('[data-testid="image-cancel-bar"]'))`, 15000);
  const cancelBarText = await b.evalJs(`document.querySelector('[data-testid="image-cancel-bar"]')?.textContent || ''`);
  const hasRetryIncompleteBtn = await b.evalJs(`Boolean(document.querySelector('[data-role="retry-incomplete-images"]'))`);
  await b.screenshot(path.join(SHOTS, `t043-row3-${tag}-img-cancelled.png`));
  let stCancel = await getFullState(b);
  await b.click('[data-role="retry-incomplete-images"]');
  await sleep(600);
  const stAfterRetryInc = await waitForAsync(async () => {
    const s = await getFullState(b);
    if (s && s.imageMode === 'local' && !(s.imageDownload && s.imageDownload.running) && s.imageAssets.length >= 4 && s.imageAssets.every((a) => a.status === 'ready' || a.status === 'failed')) {
      return s;
    }
    return null;
  }, 35000, 200, '重试未完成图片完成');
  const cancelRetryOk =
    sawProgressOrCancel &&
    hasRetryIncompleteBtn &&
    cancelBarText.length > 0 &&
    stAfterRetryInc.imageAssets.filter((a) => a.status === 'ready').length >= 4;
  details.slowCancelRetry = {
    cancelRetryOk,
    sawProgressOrCancel,
    cancelBarText,
    hasRetryIncompleteBtn,
    runningAtCancelCheck: Boolean(stCancel.imageDownload && stCancel.imageDownload.running),
    readyAfterRetry: stAfterRetryInc.imageAssets.filter((a) => a.status === 'ready').length,
    totalAfterRetry: stAfterRetryInc.imageAssets.length,
  };

  // B. 混合图片页（3 正常含懒加载 + 2 故意 403 失败）
  await ui.switchImageMode('online');
  await sleep(300);
  await submitUrlAndWait(b, ui, `${fx.baseUrl}/sys-mixed-images-article`, true, false);
  const stLocal = await switchLocalAndSettle(b, ui, 40000);
  const readyAssets = stLocal.imageAssets.filter((a) => a.status === 'ready');
  const failedAssets = stLocal.imageAssets.filter((a) => a.status === 'failed');
  const mdLocal = stLocal.markdown;
  const localPathsOk = readyAssets.length >= 2 && readyAssets.every((a) => a.localPath && a.localPath.startsWith('images/'));
  const failedKeptOnline = failedAssets.length >= 1 && failedAssets.every((a) => mdLocal.includes(a.originalUrl));
  const readyWrittenLocal = readyAssets.every((a) => mdLocal.includes(a.localPath));

  // 右栏渲染预览图片真实显示（iframe sandbox="" 通过 isolated world 读取）
  await b.click('button[data-right-tab="preview"]');
  await b.waitFor(`Boolean(document.querySelector('iframe[data-testid="right-preview-iframe"]'))`, 5000);
  await sleep(1200);
  const previewImgs = await b.evalInIframe(
    'iframe[data-testid="right-preview-iframe"]',
    `Array.from(document.querySelectorAll('img')).map((i) => ({ src: (i.getAttribute('src') || '').slice(0, 120), naturalWidth: i.naturalWidth, complete: i.complete }))`,
  );
  const localPreviewRendered = previewImgs.filter((i) => i.naturalWidth > 0).length >= readyAssets.length;
  await b.click('button[data-right-tab="markdown"]');

  // 打开失败明细面板：失败原因可见、失败图计数一致 → 点重试失败项触发新 API-4 请求且仍保留失败回退
  await b.click('[data-role="open-image-details"]');
  await b.waitFor(`Boolean(document.querySelector('[data-testid="image-failure-panel"]'))`, 6000);
  const failSummary = await b.evalJs(`document.querySelector('[data-testid="image-failure-summary"]')?.textContent || ''`);
  const failMsgs = await b.evalJs(`Array.from(document.querySelectorAll('[data-testid="image-error-message"]')).map((x) => x.textContent || '')`);
  await b.screenshot(path.join(SHOTS, `t043-row3-${tag}-img-failures.png`));
  b.clearNetwork();
  await b.click('[data-role="retry-failed-images"]');
  await sleep(800);
  for (let i = 0; i < 60; i++) {
    const netNow = b.getNetwork((n) => n.method === 'POST' && n.url.includes('/api/v1/images'));
    const sNow = await getFullState(b);
    if (netNow.length > 0 && !(sNow.imageDownload && sNow.imageDownload.running)) {
      const statuses = sNow.imageAssets.map((a) => a.status);
      if (!statuses.includes('downloading') && !statuses.includes('pending')) break;
    }
    await sleep(400);
  }
  await sleep(1200);
  const retryNet = b.getNetwork((n) => n.method === 'POST' && n.url.includes('/api/v1/images'));
  const stAfterRetryFail = await getFullState(b);
  const stillFailed = stAfterRetryFail.imageAssets.filter((a) => a.status === 'failed').length;
  // 关闭明细面板
  await b.evalJs(`(() => {
    const p = document.querySelector('[data-testid="image-failure-panel"]');
    if (!p) return;
    const btn = p.querySelector('button[aria-label="关闭图片明细"]') || Array.from(p.querySelectorAll('button')).find((x) => (x.textContent || '').trim() === '关闭');
    if (btn) btn.click();
  })()`);
  await b.waitFor(`!document.querySelector('[data-testid="image-failure-panel"]')`, 5000);

  // C. 导出离线 ZIP 并解压准备离线阅读器（稍后与单 HTML 一起在 file:// 断网环境打开）
  const dZip = path.join(ART, `${tag}-zip`);
  fs.rmSync(dZip, { recursive: true, force: true });
  const eZip = await exportViaDialog(b, '[data-role="export-main"]', { downloadDir: dZip, fileName: `${tag}-offline-zip`, timeoutMs: 60000 });
  const vZip = safeVerify({ cases: [{ id: 'zip', kind: 'zip', path: eZip.files[0] }] });
  const extractDir = path.join(ART, `${tag}-zip-extract`);
  fs.rmSync(extractDir, { recursive: true, force: true });
  fs.mkdirSync(extractDir, { recursive: true });

  let readerFilePath = null;
  let zipMeta = { localRefs: [], onlineFallbackRefs: [] };
  if (vZip.allPassed) {
    const py = [
      'import json, sys, zipfile, pathlib',
      'zp, out = sys.argv[1], sys.argv[2]',
      'with zipfile.ZipFile(zp) as zf:',
      '    zf.extractall(out)',
      '    names = [n for n in zf.namelist() if n.startswith("images/") and not n.endswith("/")]',
      '    mds = [n for n in zf.namelist() if "/" not in n and n.endswith(".md")]',
      '    md = zf.read(mds[0]).decode("utf-8")',
      'pathlib.Path(out, "extract-info.json").write_text(json.dumps({"mdName": mds[0], "md": md, "images": names}), encoding="utf-8")',
    ].join('\n');
    execFileSync('python', ['-c', py, eZip.files[0], extractDir], { cwd: ROOT });
    const info = JSON.parse(fs.readFileSync(path.join(extractDir, 'extract-info.json'), 'utf8'));
    const mdRefs = [];
    let inFence = false;
    for (const line of info.md.split('\n')) {
      const t = line.trim();
      if (t.startsWith('```') || t.startsWith('~~~')) {
        inFence = !inFence;
        continue;
      }
      if (inFence) continue;
      const re = /!\[[^\]]*\]\(\s*<?([^)\s>]+)>?/g;
      let m;
      while ((m = re.exec(line))) mdRefs.push(m[1]);
    }
    const localRefs = Array.from(new Set(mdRefs.filter((r) => r.startsWith('images/'))));
    const onlineFallbackRefs = Array.from(new Set(mdRefs.filter((r) => r.startsWith('http://') || r.startsWith('https://'))));
    zipMeta = { localRefs, onlineFallbackRefs, zipImageFiles: info.images.length };
    const readerHtml =
      '<!DOCTYPE html><html lang="zh-CN"><head><meta charset="utf-8"><title>离线ZIP阅读器验证</title></head><body><h1>离线阅读器</h1>' +
      localRefs.map((r) => `<img class="local-pic" src="${r}" alt="local" style="width:120px;height:80px">`).join('') +
      '<hr>' +
      onlineFallbackRefs.map((r) => `<img class="online-pic" src="${r}" alt="online" style="width:120px;height:80px">`).join('') +
      `<pre id="raw-md">${info.md.replace(/&/g, '&amp;').replace(/</g, '&lt;')}</pre></body></html>`;
    readerFilePath = path.join(extractDir, 'offline-reader.html');
    fs.writeFileSync(readerFilePath, readerHtml, 'utf8');
  }

  // D. 单 HTML 导出：成功图 data URI、失败图回退原 URL、0 images/ 引用
  const stBeforeHtml = await getFullState(b);
  if (stBeforeHtml.imageMode !== 'local') {
    await ui.switchImageMode('local');
    await sleep(300);
  }
  const dHtml = path.join(ART, `${tag}-html`);
  fs.rmSync(dHtml, { recursive: true, force: true });
  const eHtml = await exportViaDialog(b, '[data-role="export-html"]', {
    downloadDir: dHtml,
    fileName: `${tag}-single-html`,
    timeoutMs: 60000,
  });
  const failedOrigUrls = stLocal.imageAssets.filter((a) => a.status === 'failed').map((a) => a.originalUrl);
  const vHtml = safeVerify({
    cases: [
      {
        id: 'single-html',
        kind: 'html',
        path: eHtml.files[0],
        minDataImages: readyAssets.length,
        expectNoStrings: ['images/', '/api/v1/resources/', '<script'],
      },
    ],
  });

  // E. 浏览器断网/拦截外部 HTTP(S) 环境直开 file:// 验证 ZIP 阅读器与单 HTML
  let offlineZipCheck = { ok: false };
  let htmlBrowserCheck = { dataImgs: [], httpImgs: [], relImgs: [] };
  if (readerFilePath) {
    await b.send('Network.setBlockedURLs', { urls: ['http://*', 'https://*'] });
    b.clearNetwork();
    await b.navigate(pathToFileURL(readerFilePath).href);
    await b.waitFor(`Array.from(document.querySelectorAll('img.local-pic')).every((i) => i.complete)`, 15000);
    const zipBrowserCheck = await b.evalJs(`({
      localImgs: Array.from(document.querySelectorAll('img.local-pic')).map((i) => ({ src: i.getAttribute('src'), nw: i.naturalWidth, cur: i.currentSrc.slice(0, 30) })),
    })`);
    const netDuringZipOpen = b.getNetwork();
    await b.send('Network.setBlockedURLs', { urls: [] });

    const allLocalRendered =
      zipBrowserCheck.localImgs.length === zipMeta.localRefs.length &&
      zipMeta.localRefs.length >= 2 &&
      zipBrowserCheck.localImgs.every((i) => i.nw > 0 && i.cur.startsWith('file:///'));
    const unexpectedZipNet = netDuringZipOpen.filter(
      (n) => !n.url.startsWith('file://') && !n.url.startsWith('data:') && !zipMeta.onlineFallbackRefs.includes(n.url),
    );
    const fallbackNetBlocked = netDuringZipOpen
      .filter((n) => zipMeta.onlineFallbackRefs.includes(n.url))
      .every((n) => n.failed || n.status === null || n.status >= 400);
    const noImageNetwork = unexpectedZipNet.length === 0 && fallbackNetBlocked;
    offlineZipCheck = {
      ok: allLocalRendered && noImageNetwork && vZip.allPassed,
      allLocalRendered,
      noImageNetwork,
      localRefCount: zipMeta.localRefs.length,
      zipImageFiles: zipMeta.zipImageFiles,
      localImgs: zipBrowserCheck.localImgs,
      onlineFallbackCount: zipMeta.onlineFallbackRefs.length,
    };
  }

  await b.send('Network.setBlockedURLs', { urls: ['http://*', 'https://*'] });
  b.clearNetwork();
  await b.navigate(pathToFileURL(eHtml.files[0]).href);
  await b.waitFor(`Array.from(document.querySelectorAll('img')).filter((i) => (i.getAttribute('src') || '').startsWith('data:image/')).every((i) => i.complete)`, 15000);
  await sleep(300);
  htmlBrowserCheck = await b.evalJs(`(() => {
    const imgs = Array.from(document.querySelectorAll('img'));
    return {
      total: imgs.length,
      dataImgs: imgs.filter((i) => (i.getAttribute('src') || '').startsWith('data:image/')).map((i) => ({ nw: i.naturalWidth })),
      httpImgs: imgs.filter((i) => (i.getAttribute('src') || '').startsWith('http')).map((i) => i.getAttribute('src')),
      relImgs: imgs.filter((i) => { const s = i.getAttribute('src') || ''; return !s.startsWith('data:image/') && !s.startsWith('http'); }).map((i) => i.getAttribute('src')),
    };
  })()`);
  const netDuringHtmlOpen = b.getNetwork();
  await b.send('Network.setBlockedURLs', { urls: [] });
  await b.screenshot(path.join(SHOTS, `t043-row3-${tag}-single-html-offline.png`));

  const unexpectedHtmlNet = netDuringHtmlOpen.filter(
    (n) => !n.url.startsWith('file://') && !n.url.startsWith('data:') && !failedOrigUrls.includes(n.url),
  );
  const htmlFallbacksBlocked = netDuringHtmlOpen
    .filter((n) => failedOrigUrls.includes(n.url))
    .every((n) => n.failed || n.status === null || n.status >= 400);
  const htmlOfflineOk =
    vHtml.allPassed &&
    htmlBrowserCheck.dataImgs.length >= readyAssets.length &&
    htmlBrowserCheck.dataImgs.every((x) => x.nw > 0) &&
    htmlBrowserCheck.relImgs.length === 0 &&
    failedOrigUrls.every((u) => htmlBrowserCheck.httpImgs.includes(u)) &&
    htmlBrowserCheck.httpImgs.length === failedOrigUrls.length &&
    unexpectedHtmlNet.length === 0 &&
    htmlFallbacksBlocked;

  details.mixedImages = {
    totalAssets: stLocal.imageAssets.length,
    readyCount: readyAssets.length,
    failedCount: failedAssets.length,
    localPathsOk,
    readyWrittenLocal,
    failedKeptOnline,
    failSummary,
    failMsgs,
    retryFailedTriggeredRequest: retryNet.length > 0,
    stillFailedAfterRetry: stillFailed,
    localPreviewRendered,
    previewImgs,
    zipDiskCheck: vZip.allPassed ? { passed: true, localRefCount: vZip.cases[0].localRefCount } : vZip,
    offlineZipCheck,
    htmlDiskCheck: vHtml.allPassed ? { passed: true } : vHtml,
    htmlBrowserCheck,
    htmlOfflineOk,
  };

  details.pass =
    cancelRetryOk &&
    readyAssets.length >= 2 &&
    failedAssets.length >= 2 &&
    localPathsOk &&
    readyWrittenLocal &&
    failedKeptOnline &&
    localPreviewRendered &&
    failMsgs.length >= 2 &&
    failMsgs.every((m) => m.trim().length > 0) &&
    retryNet.length > 0 &&
    stillFailed >= 2 &&
    offlineZipCheck.ok &&
    htmlOfflineOk;
  return details;
}

async function generateRealMhtml(fx) {
  const b = await launchBrowser();
  try {
    await b.navigate(`${fx.baseUrl}/sys-main-article`);
    await sleep(800);
    const snap = await b.send('Page.captureSnapshot', { format: 'mhtml' });
    const mhtmlPath = path.join(ART, 'chrome-saved-main.mhtml');
    fs.writeFileSync(mhtmlPath, snap.data, 'utf8');
    return mhtmlPath;
  } finally {
    await b.close();
  }
}

function generateChromeStyleZip(fx) {
  const zipPath = path.join(ART, 'chrome-saved-all.zip');
  const py = [
    'import sys, zipfile',
    'zp, base = sys.argv[1], sys.argv[2]',
    'base_page = base + "/sys-main-article"',
    'head_comment = "<!-- saved from url=(" + str(len(base_page)) + ")" + base_page + " -->"',
    'html = ("<!DOCTYPE html>\\n" + head_comment + """',
    '<html lang="zh-CN"><head><meta charset="utf-8"><title>ZIP另存主链路样本</title></head><body>',
    '<nav><a href="/">首页</a> ZipNavNoise</nav>',
    '<article id="main-article"><h1>ZIP另存主链路样本标题</h1>',
    '<p>ZipImportSentinelA 浏览器另存完整网页打包导入第一段正文，包含足够长度用于智能正文提取与去噪验证，确保内容完整不丢失。</p>',
    '<p>ZipImportSentinelB 第二段正文包含相对链接 <a href="./docs/chapter-2.html">第二章相对链接</a> 验证基准地址还原与绝对化。</p>',
    '<div id="in-article-extra"><p>ZipInArticlePromo 框内推广卡用于复用点选排除验证</p></div>',
    '<p><img src="./index_files/pic1.png" alt="ZIP打包内图片" width="120" height="80"></p>',
    '</article></body></html>""")',
    'with zipfile.ZipFile(zp, "w", zipfile.ZIP_DEFLATED) as zf:',
    '    zf.writestr("index.html", html.encode("utf-8"))',
    '    # 最小合法 PNG',
    '    import zlib, struct',
    '    def ch(t, d): return struct.pack(">I", len(d)) + t + d + struct.pack(">I", zlib.crc32(t+d) & 0xffffffff)',
    '    raw = b"".join(b"\\x00" + b"\\x25\\x63\\xeb"*120 for _ in range(80))',
    '    png = b"\\x89PNG\\r\\n\\x1a\\n" + ch(b"IHDR", struct.pack(">IIBBBBB", 120, 80, 8, 2, 0, 0, 0)) + ch(b"IDAT", zlib.compress(raw)) + ch(b"IEND", b"")',
    '    zf.writestr("index_files/pic1.png", png)',
  ].join('\n');
  execFileSync('python', ['-c', py, zipPath, fx.baseUrl], { cwd: ROOT });
  return zipPath;
}

async function submitFileAndWait(b, ui, filePath) {
  await ui.ensureInputTab('file');
  await b.setFiles('[data-testid="file-input"]', [path.resolve(filePath)]);
  await b.waitFor(
    `(() => { const btn = document.querySelector('[data-role="submit-file"]'); return Boolean(btn && !btn.disabled); })()`,
    10000,
  );
  b.clearNetwork();
  await b.click('[data-role="submit-file"]');
  await ui.waitUrlSettled(30000);
  return getFullState(b);
}

async function testRow4FileImport(origin, b, ui, fx, tag, samples) {
  const details = {};
  await ui.openFresh(origin);

  // 先跑一篇正常文档作为「上次结果」哨兵，验证 403/警告跳转不会清空保留旧结果（在文件提交前）
  await submitUrlAndWait(b, ui, `${fx.baseUrl}/sys-main-article`, true, false);
  const prevDocMd = (await getFullState(b)).markdown;

  // 1) 触发 URL 403 → 错误恢复按钮 recovery-action=switch-to-file
  const st403 = await submitUrlAndWait(b, ui, `${fx.baseUrl}/sys-403`, true, false);
  const notices403 = await ui.readNotices();
  const has403RecBtn = await b.evalJs(`Boolean(document.querySelector('button[data-recovery-action="switch-to-file"]'))`);
  const recBtnText403 = await b.evalJs(`document.querySelector('button[data-recovery-action="switch-to-file"]')?.textContent?.trim() || ''`);
  const keptAfter403 = st403.markdown === prevDocMd && st403.markdown.length > 0;
  details.url403 = {
    notices: notices403.map((n) => ({ code: n.code, severity: n.severity, text: n.text.slice(0, 120) })),
    has403RecBtn,
    recBtnText403,
    keptAfter403,
    st403Len: st403.markdown.length,
  };

  if (!has403RecBtn) {
    details.pass = false;
    details.reason = '403 未出现 recovery-action=switch-to-file 按钮';
    return details;
  }

  await b.click('button[data-recovery-action="switch-to-file"]');
  await b.waitFor(`Boolean(document.querySelector('[data-testid="file-input-panel"]'))`, 5000);
  await sleep(300);
  const stFileTab1 = await getFullState(b);
  const jumpOk1 =
    stFileTab1.inputTab === 'file' &&
    stFileTab1.saveGuideExpanded === true &&
    stFileTab1.dom.saveGuideOpen === true;
  await b.screenshot(path.join(SHOTS, `t043-row4-${tag}-403-jump-file.png`));

  // 上传真实 Chrome MHTML（由 Chrome Page.captureSnapshot 生成）
  const mhtmlPath = samples.mhtmlPath;
  const stMhtml = await submitFileAndWait(b, ui, mhtmlPath);
  const mhtmlOk =
    stMhtml.markdown.includes('MainPara1Sentinel') &&
    stMhtml.markdown.includes('TableAlphaCell') &&
    stMhtml.markdown.includes('系统联调主链路样本文章');

  // 在 MHTML 结果上复用点选能力（锁定正文后排除框内推广卡）
  await b.click('[data-role="toggle-point-select"]');
  await b.waitFor(`Boolean(document.querySelector('[data-testid="picker-bar"]'))`, 5000);
  await b.waitFor(
    `(() => { const f = document.querySelector('[data-testid="left-body"] iframe'); return Boolean(f && f.getAttribute('sandbox') === 'allow-same-origin' && f.contentDocument && f.contentDocument.querySelector('#main-article')); })()`,
    10000,
  );
  await hoverAndExpandTo(b, '#main-article p', 1, 'article#main-article');
  const stMhtmlLock = await waitRecomputed(b, 10000, (s) => s.includeSelector !== '' && s.markdown.includes('MainPara1Sentinel'));
  await b.click('button[data-point-mode="exclude"]');
  await sleep(300);
  await hoverAndExpandTo(b, '#in-article-extra p', 1, 'div#in-article-extra');
  const stMhtmlExc = await waitRecomputed(b, 10000, (s) => s.pickedExcludeStack.length === 1 && !s.markdown.includes('InArticlePromoSentinel'));
  const reusePickerOk =
    stMhtmlLock.markdown.includes('InArticlePromoSentinel') &&
    !stMhtmlLock.markdown.includes('SidebarNoiseSentinel') &&
    stMhtmlExc.pickedExcludeStack.length === 1 &&
    !stMhtmlExc.markdown.includes('InArticlePromoSentinel');
  // 完成点选退出（picker-done）
  await b.click('[data-role="picker-done"]');
  await b.waitFor(`!document.querySelector('[data-testid="picker-bar"]')`, 5000);

  // 在文件导入结果上复用导出 .md 能力
  const dMhtmlMd = path.join(ART, `${tag}-mhtml-md`);
  fs.rmSync(dMhtmlMd, { recursive: true, force: true });
  const eMhtmlMd = await exportViaDialog(b, '[data-role="export-main"]', { downloadDir: dMhtmlMd, fileName: `${tag}-mhtml-import` });
  const mdAfterPickMhtml = (await getFullState(b)).markdown;
  const vMhtmlMd = safeVerify({
    cases: [
      {
        id: 'mhtml-md',
        kind: 'markdown',
        path: eMhtmlMd.files[0],
        expectExactText: mdAfterPickMhtml,
        expectIncludes: ['MainPara1Sentinel'],
        expectExcludes: ['InArticlePromoSentinel'],
      },
    ],
  });

  // 2) 触发疑似登录墙琥珀警告 LOGIN_WALL_SUSPECTED → 点击 button[data-action="switch-to-file"]
  await submitUrlAndWait(b, ui, `${fx.baseUrl}/sys-login-wall`, true, false);
  const stLogin = await getFullState(b);
  const noticesLogin = await ui.readNotices();
  const warnLogin = stLogin.warnings.find((w) => w.code === 'LOGIN_WALL_SUSPECTED');
  const noticeLogin = noticesLogin.find((n) => n.code === 'LOGIN_WALL_SUSPECTED');
  const hasQualitySwitchBtn = await b.evalJs(`Boolean(document.querySelector('button[data-action="switch-to-file"]'))`);
  const qualityBtnText = await b.evalJs(`document.querySelector('button[data-action="switch-to-file"]')?.textContent?.trim() || ''`);
  details.loginWall = {
    warning: warnLogin || null,
    notice: noticeLogin || null,
    hasQualitySwitchBtn,
    qualityBtnText,
  };

  if (hasQualitySwitchBtn) {
    await b.click('button[data-action="switch-to-file"]');
    await b.waitFor(`Boolean(document.querySelector('[data-testid="file-input-panel"]'))`, 5000);
    await sleep(300);
  }
  const stFileTab2 = await getFullState(b);
  const jumpOk2 =
    hasQualitySwitchBtn &&
    warnLogin &&
    warnLogin.action === 'switch-to-file' &&
    noticeLogin &&
    noticeLogin.severity === 'warning' &&
    qualityBtnText.includes('改用网页文件导入') &&
    stFileTab2.inputTab === 'file' &&
    stFileTab2.saveGuideExpanded === true &&
    stFileTab2.dom.saveGuideOpen === true;
  await b.screenshot(path.join(SHOTS, `t043-row4-${tag}-loginwall-jump-file.png`));

  // 上传规范 Chrome「网页，全部」.zip
  const stZip = await submitFileAndWait(b, ui, samples.zipPath);
  const zipConvertOk =
    stZip.markdown.includes('ZipImportSentinelA') &&
    stZip.markdown.includes('ZipImportSentinelB') &&
    !stZip.markdown.includes('ZipNavNoise');

  // ZIP 结果复用导出 .md
  const dZipMd = path.join(ART, `${tag}-zip-md`);
  fs.rmSync(dZipMd, { recursive: true, force: true });
  const eZipMd = await exportViaDialog(b, '[data-role="export-main"]', { downloadDir: dZipMd, fileName: `${tag}-zip-import` });
  const stZipNow = await getFullState(b);
  const vZipMd = safeVerify({
    cases: [
      {
        id: 'zip-md',
        kind: 'markdown',
        path: eZipMd.files[0],
        expectExactText: stZipNow.markdown,
        expectIncludes: ['ZipImportSentinelA'],
      },
    ],
  });

  details.mhtmlRow = { mhtmlOk, reusePickerOk, mhtmlExportOk: vMhtmlMd.allPassed, verify: vMhtmlMd.allPassed ? undefined : vMhtmlMd, title: stMhtml.title };
  details.zipRow = { zipConvertOk, zipExportOk: vZipMd.allPassed, baseUrl: stZip.baseUrl, mdSnippet: stZipNow.markdown.slice(0, 260), verify: vZipMd.allPassed ? undefined : vZipMd };

  details.pass = Boolean(
    has403RecBtn &&
      recBtnText403.includes('改用网页文件导入') &&
      keptAfter403 &&
      jumpOk1 &&
      mhtmlOk &&
      reusePickerOk &&
      vMhtmlMd.allPassed &&
      jumpOk2 &&
      stZip.markdown.includes('ZipImportSentinelA') &&
      stZip.markdown.includes('ZipImportSentinelB') &&
      !stZip.markdown.includes('ZipNavNoise') &&
      vZipMd.allPassed,
  );
  return details;
}

async function runPublicSampleSurvey(fx) {
  // 待验证线索：低频抽样 5 个公开样本，如实记录抓取成功率与警告/错误
  const urls = [
    'https://www.rfc-editor.org/rfc/rfc9110.html',
    'https://www.rfc-editor.org/rfc/rfc8259.html',
    'https://docs.python.org/3/tutorial/classes.html',
    'https://developer.mozilla.org/en-US/docs/Web/HTTP',
    'https://example.com/',
  ];
  const out = [];
  for (const u of urls) {
    const t0 = Date.now();
    try {
      const r = await fetch('http://127.0.0.1:18080/api/v1/fetch', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url: u, allowPrivate: false }),
      });
      const text = await r.text();
      let j = {};
      try {
        j = JSON.parse(text);
      } catch {}
      out.push({
        url: u,
        status: r.status,
        elapsedMs: Date.now() - t0,
        htmlChars: typeof j.html === 'string' ? j.html.length : 0,
        charset: j.charset || null,
        title: j.title || null,
        warnings: Array.isArray(j.warnings) ? j.warnings.map((w) => (typeof w === 'string' ? w : w.code)) : [],
        errorCode: j.error ? j.error.code : null,
        requestId: (j.error && j.error.requestId) || null,
      });
    } catch (e) {
      out.push({ url: u, status: 0, error: String(e.message || e) });
    }
    await sleep(1200);
  }
  return out;
}

async function main() {
  const report = {
    task: 'T-043',
    startedAt: new Date().toISOString(),
    isolation: 'CDP Target.createBrowserContext({ disposeOnDetach: true }) + 独立临时 user-data-dir + --incognito + --disable-extensions',
    rows: { row1: {}, row2: {}, row3: {}, row4: {} },
    publicSamples: {},
  };
  const fx = await startSysFixture();
  report.fixture = { baseUrl: fx.baseUrl, port: fx.port, deadPort: fx.deadPort };
  console.log('步骤 7 可控测试站:', fx.baseUrl, '立即拒连端口:', fx.deadPort);

  const origins = ['http://127.0.0.1:5180', 'http://127.0.0.1:18080'];
  const publicSampleCollector = [];
  try {
    report.publicSamples.lowFreqApiSurvey = await runPublicSampleSurvey(fx);

    // ---------- Row 1：双入口完整执行 ----------
    for (const origin of origins) {
      const tag = origin.endsWith('5180') ? '5180' : '18080';
      console.log(`\n[Row1] ${origin} URL→三档→导出 .md 与回退`);
      const b = await launchBrowser();
      const ui = makeUiHelpers(b);
      try {
        report.rows.row1[origin] = await testRow1UrlMainLink(origin, b, ui, fx, tag, publicSampleCollector);
        report.rows.row1[origin].pageErrors = b.pageErrors.filter((e) => !/ResizeObserver loop/i.test(e));
        if (report.rows.row1[origin].pageErrors.length > 0) report.rows.row1[origin].pass = false;
      } catch (err) {
        report.rows.row1[origin] = { pass: false, error: String(err?.stack || err), lastState: await getFullState(b).catch(() => null), notices: await ui.readNotices().catch(() => []), pageErrors: b.pageErrors };
        await b.screenshot(path.join(SHOTS, `t043-row1-${tag}-error.png`)).catch(() => {});
      } finally {
        await b.close();
      }
      console.log(`[Row1] ${origin} pass=${report.rows.row1[origin].pass}`);
    }

    // ---------- Row 2：点选正文/排除/三色/恢复三件套/Esc ----------
    for (const origin of origins) {
      const tag = origin.endsWith('5180') ? '5180' : '18080';
      console.log(`\n[Row2] ${origin} 点选与三色恢复（full=${origin.endsWith('5180')}）`);
      const b = await launchBrowser();
      const ui = makeUiHelpers(b);
      try {
        const r = await testRow2PointSelect(origin, b, ui, fx, tag, origin.endsWith('5180'));
        r.pageErrors = b.pageErrors.filter((e) => !/ResizeObserver loop/i.test(e));
        if (r.pageErrors.length > 0) r.pass = false;
        report.rows.row2[origin] = r;
      } catch (err) {
        report.rows.row2[origin] = { pass: false, error: String(err?.stack || err), lastState: await getFullState(b).catch(() => null), notices: await ui.readNotices().catch(() => []), pageErrors: b.pageErrors };
        await b.screenshot(path.join(SHOTS, `t043-row2-${tag}-error.png`)).catch(() => {});
      } finally {
        await b.close();
      }
      console.log(`[Row2] ${origin} pass=${report.rows.row2[origin].pass}`);
    }

    // ---------- Row 3：图片双模式到离线 ZIP / 单 HTML 断网可用（双入口） ----------
    for (const origin of origins) {
      const tag = origin.endsWith('5180') ? '5180' : '18080';
      console.log(`\n[Row3] ${origin} 图片本地/取消重试/离线 ZIP/单 HTML 断网`);
      const b = await launchBrowser();
      const ui = makeUiHelpers(b);
      try {
        const r = await testRow3ImagesOffline(origin, b, ui, fx, tag);
        r.pageErrors = b.pageErrors.filter((e) => !/ResizeObserver loop/i.test(e));
        if (r.pageErrors.length > 0) r.pass = false;
        report.rows.row3[origin] = r;
      } catch (err) {
        report.rows.row3[origin] = { pass: false, error: String(err?.stack || err), lastState: await getFullState(b).catch(() => null), notices: await ui.readNotices().catch(() => []), pageErrors: b.pageErrors };
        await b.screenshot(path.join(SHOTS, `t043-row3-${tag}-error.png`)).catch(() => {});
      } finally {
        await b.close();
      }
      console.log(`[Row3] ${origin} pass=${report.rows.row3[origin].pass}`);
    }

    // ---------- Row 4：警告/403 快捷跳文件导入 + 真实 .mhtml/.zip 复用点选与导出 ----------
    console.log('\n[Row4] 生成真实 Chrome .mhtml 与 .zip 样本');
    const mhtmlPath = await generateRealMhtml(fx);
    const zipPath = generateChromeStyleZip(fx);
    const samples = { mhtmlPath, zipPath };
    for (const origin of origins) {
      const tag = origin.endsWith('5180') ? '5180' : '18080';
      console.log(`\n[Row4] ${origin} 文件导入与警告跳转`);
      const b = await launchBrowser();
      const ui = makeUiHelpers(b);
      try {
        const r = await testRow4FileImport(origin, b, ui, fx, tag, samples);
        r.pageErrors = b.pageErrors.filter((e) => !/ResizeObserver loop/i.test(e));
        if (r.pageErrors.length > 0) r.pass = false;
        report.rows.row4[origin] = r;
      } catch (err) {
        report.rows.row4[origin] = { pass: false, error: String(err?.stack || err), lastState: await getFullState(b).catch(() => null), notices: await ui.readNotices().catch(() => []), pageErrors: b.pageErrors };
        await b.screenshot(path.join(SHOTS, `t043-row4-${tag}-error.png`)).catch(() => {});
      } finally {
        await b.close();
      }
      console.log(`[Row4] ${origin} pass=${report.rows.row4[origin].pass}`);
    }
  } finally {
    fx.close();
    report.publicSamples.browserRecords = publicSampleCollector;
    report.finishedAt = new Date().toISOString();
    const summary = { total: 0, passed: 0, failed: 0 };
    for (const rk of Object.keys(report.rows)) {
      for (const [origin, r] of Object.entries(report.rows[rk])) {
        summary.total++;
        if (r.pass) summary.passed++;
        else summary.failed++;
      }
    }
    report.summary = { ...summary, allPassed: summary.failed === 0 };
    fs.mkdirSync(EVID, { recursive: true });
    const outFile = path.join(EVID, 't043-main-link-report.json');
    fs.writeFileSync(outFile, JSON.stringify(report, null, 2), 'utf8');
    console.log(`\nT-043 汇总: ${summary.passed}/${summary.total} 组通过 (allPassed=${report.summary.allPassed})`);
    console.log('报告:', outFile);
    if (report.summary.allPassed) {
      try {
        fs.rmSync(ART, { recursive: true, force: true });
      } catch {}
    } else {
      report.keptArtifactsDir = ART;
      fs.writeFileSync(outFile, JSON.stringify(report, null, 2), 'utf8');
      console.log('保留失败现场产物目录:', ART);
    }
    process.exit(report.summary.allPassed ? 0 : 1);
  }
}

main().catch((e) => {
  console.error('T-043 未捕获异常:', e);
  process.exit(2);
});
