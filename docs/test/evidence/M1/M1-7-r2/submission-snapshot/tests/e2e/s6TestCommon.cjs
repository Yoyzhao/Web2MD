// 步骤 6 整合测试共享工具：本机 fixture 服务生命周期与页面通用操作。

const { spawn, execSync } = require('child_process');
const fs = require('fs');
const path = require('path');

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function startFixtureServer(rootDir) {
  const artDir = path.join(rootDir, 'tests', '.artifacts');
  fs.mkdirSync(artDir, { recursive: true });
  const stateFile = path.join(artDir, `fixture-state-${process.pid}-${Date.now()}.json`);
  try {
    fs.unlinkSync(stateFile);
  } catch {}
  const script = path.join(rootDir, 'tests', 'e2e', 'localFixtureServer.py');
  const child = spawn('python', [script, '--state-file', stateFile], { cwd: rootDir, windowsHide: true, stdio: ['ignore', 'pipe', 'pipe'] });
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
    try {
      execSync(`taskkill /PID ${child.pid} /T /F`, { stdio: 'ignore' });
    } catch {}
    throw new Error(`fixture server 启动失败: ${stderr}`);
  }

  const baseUrl = state.baseUrl;
  async function reset() {
    await fetch(`${baseUrl}/__reset`, { method: 'POST' });
  }
  async function stats() {
    const r = await fetch(`${baseUrl}/__stats`);
    return r.json();
  }
  async function setControl(obj) {
    await fetch(`${baseUrl}/__control`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(obj),
    });
  }
  function countPath(list, predicate) {
    return list.filter(typeof predicate === 'function' ? predicate : (r) => r.path === predicate).length;
  }
  function close() {
    try {
      execSync(`taskkill /PID ${state.pid} /T /F`, { stdio: 'ignore' });
    } catch {}
    try {
      fs.unlinkSync(stateFile);
    } catch {}
  }

  return { baseUrl, port: state.port, pid: state.pid, reset, stats, setControl, countPath, close };
}

function makeUiHelpers(b) {
  async function openFresh(origin) {
    await b.navigate(origin);
    await b.waitFor('document.querySelector(\'[data-testid="health-badge"]\')?.getAttribute("data-online") === "true"', 10000);
    await b.sleep(300);
  }

  async function readNotices() {
    return b.evalJs(`(() => {
      const out = [];
      document.querySelectorAll('.w2m-notice-stack .alert[data-key]').forEach((el) => {
        out.push({
          key: el.getAttribute('data-key') || '',
          code: el.getAttribute('data-code') || '',
          source: el.getAttribute('data-source') || '',
          role: el.getAttribute('role') || '',
          severity: el.classList.contains('alert-error') ? 'error' : el.classList.contains('alert-warning') ? 'warning' : 'info',
          requestId: el.getAttribute('data-request-id') || '',
          text: (el.innerText || '').replace(/\\s+/g, ' ').trim(),
        });
      });
      return out;
    })()`);
  }

  async function ensureInputTab(tab) {
    const sel = `[data-input-tab="${tab}"]`;
    const cur = await b.evalJs(`document.querySelector('${sel}')?.getAttribute('aria-selected')`);
    if (cur !== 'true') {
      await b.click(sel);
      await b.sleep(120);
    }
  }

  async function setUrlPrivateBox(want) {
    const expanded = await b.evalJs(`document.querySelector('[data-role="toggle-private-box"]')?.getAttribute('aria-expanded') === 'true'`);
    if (!expanded) {
      await b.click('[data-role="toggle-private-box"]');
      await b.sleep(80);
    }
    await b.setChecked('#allow-private-checkbox', want);
  }

  async function submitUrl(url, opts = {}) {
    await ensureInputTab('url');
    // 确保上一请求已收尾（避免点在 loading 按钮上触发取消）
    await b.waitFor(`!document.querySelector('#url-submit-btn') || document.querySelector('#url-submit-btn').getAttribute('data-loading') !== 'true'`, 5000, 80);
    if (opts.allowPrivate !== undefined) await setUrlPrivateBox(Boolean(opts.allowPrivate));
    // 编码显式归位，默认回到 auto 防止上一次手动编码残留
    await b.setValue('#url-charset-select', opts.charset !== undefined ? opts.charset || 'auto' : 'auto');
    await b.setValue('#url-input', url);
    await b.sleep(40);
    if (opts.clearNetwork !== false) b.clearNetwork();
    await b.click('#url-submit-btn');
  }

  async function waitUrlSettled(timeoutMs = 25000) {
    await b.sleep(120);
    const start = Date.now();
    while (Date.now() - start < timeoutMs) {
      const st = await getSessionState();
      const domLoading = await b.evalJs(`document.querySelector('#url-submit-btn')?.getAttribute('data-loading') === 'true'`);
      if (st && !st.isLoading && !domLoading) {
        await b.sleep(300);
        return;
      }
      await b.sleep(100);
    }
    throw new Error(`waitUrlSettled 超时 (${timeoutMs}ms)`);
  }

  async function switchImageMode(mode) {
    await b.click(`[data-image-mode="${mode}"]`);
  }

  function getSessionState() {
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
      const currentHostRoot = (hostRoot.stateNode && hostRoot.stateNode.current) || hostRoot;
      visit(currentHostRoot);
      if (!found) return null;
      const s = found;
      return JSON.parse(JSON.stringify({
        imageMode: s.imageMode,
        allowPrivate: s.allowPrivate,
        imageAssets: s.imageAssets,
        imageDownload: s.imageDownload,
        isLoading: Boolean(s.load && s.load.isLoading),
        backendOnline: Boolean(s.load && s.load.backendOnline),
        markdown: s.result && typeof s.result.markdown === 'string' ? s.result.markdown : '',
        isDirty: Boolean(s.result && s.result.isDirty),
        sourceType: s.source ? s.source.sourceType : null,
        charset: s.source ? s.source.charset : null,
        title: s.source ? s.source.title : null,
        baseUrl: s.source ? s.source.baseUrl : null,
        fileName: s.source ? s.source.fileName : null,
        resourceSetId: s.source ? s.source.resourceSetId : null,
        resources: s.source && Array.isArray(s.source.resources) ? s.source.resources : [],
        documentId: s.source ? s.source.documentId : null,
        warnings: s.warnings || [],
        convertedSourceHtml: s.convertedSourceHtml || '',
        sourcePreviewHtml: s.sourcePreviewHtml || '',
        onlyInScope: s.ui ? s.ui.onlyInScope : null,
        leftView: s.ui ? s.ui.leftView : null,
        rightView: s.ui ? s.ui.rightView : null,
        inputTab: s.ui ? s.ui.inputTab : null,
      }));
    })()`);
  }

  async function getMarkdownFromState() {
    const st = await getSessionState();
    return st && typeof st.markdown === 'string' ? st.markdown : '';
  }

  // 覆盖测试实例上的 getMarkdown：直接读取当前 reducer state.result.markdown（避免 DOM alternate fiber 旧值）
  b.getMarkdown = getMarkdownFromState;

  return {
    openFresh,
    readNotices,
    ensureInputTab,
    setUrlPrivateBox,
    submitUrl,
    waitUrlSettled,
    switchImageMode,
    getSessionState,
    getImageAssets: async () => getSessionState(),
  };
}

module.exports = { startFixtureServer, makeUiHelpers, sleep };
