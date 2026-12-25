// 步骤 6 T-042 导出整合共享辅助：浏览器真实下载捕获、独立 Python 磁盘回读、File System Access 授权目录桥接。

const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function waitForAsync(fn, timeoutMs = 25000, intervalMs = 150, label = 'condition') {
  const t0 = Date.now();
  while (Date.now() - t0 < timeoutMs) {
    const v = await fn();
    if (v) return v;
    await sleep(intervalMs);
  }
  throw new Error(`waitForAsync 超时 (${timeoutMs}ms): ${label}`);
}

function runPythonVerify(specObj, rootDir) {
  const art = path.join(rootDir, 'tests', '.artifacts');
  fs.mkdirSync(art, { recursive: true });
  const specFile = path.join(art, `verify-spec-${process.pid}-${Date.now()}-${Math.floor(Math.random() * 1e5)}.json`);
  fs.writeFileSync(specFile, JSON.stringify(specObj, null, 2), 'utf8');
  try {
    const out = execFileSync('python', [path.join(rootDir, 'tests', 'e2e', 'verify_exported_files.py'), '--spec', specFile], {
      cwd: rootDir,
      encoding: 'utf8',
      timeout: 60000,
    });
    return JSON.parse(out.trim());
  } finally {
    try {
      fs.unlinkSync(specFile);
    } catch {}
  }
}

async function setDownloadDir(b, dir) {
  fs.mkdirSync(dir, { recursive: true });
  if (typeof b.setDownloadDir === 'function') {
    await b.setDownloadDir(dir);
    return;
  }
  await b.send('Browser.setDownloadBehavior', { behavior: 'allow', downloadPath: path.resolve(dir), eventsEnabled: true });
}

function listFinalFiles(dir) {
  if (!fs.existsSync(dir)) return [];
  return fs.readdirSync(dir).filter((f) => !f.endsWith('.crdownload') && !f.endsWith('.tmp')).map((f) => path.join(dir, f));
}

async function waitDownloadedFiles(dir, minCount = 1, timeoutMs = 20000) {
  let prevSizes = '';
  let stableHits = 0;
  const t0 = Date.now();
  while (Date.now() - t0 < timeoutMs) {
    const files = listFinalFiles(dir);
    const sizes = files.map((f) => fs.statSync(f).size).join(',');
    if (files.length >= minCount && sizes === prevSizes && sizes.length > 0) {
      stableHits++;
      if (stableHits >= 2) return files;
    } else {
      stableHits = 0;
      prevSizes = sizes;
    }
    await sleep(200);
  }
  throw new Error(`等待浏览器下载文件超时 (${timeoutMs}ms): dir=${dir}, 当前文件=${JSON.stringify(listFinalFiles(dir))}`);
}

async function readToast(b, timeoutMs = 6000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    const t = await b.evalJs(`document.querySelector('[data-testid="export-summary-toast"]')?.innerText || ''`);
    if (t && t.trim()) return t.replace(/\s+/g, ' ').trim();
    await sleep(150);
  }
  return '';
}

/**
 * 走真实导出确认弹窗导出（非目录直写）：点击工具条导出按钮 → 确认文件名/内嵌策略 → 确认导出 → 捕获浏览器落盘文件。
 */
async function exportViaDialog(b, buttonSelector, opts = {}) {
  const dir = opts.downloadDir;
  await setDownloadDir(b, dir);
  await b.click(buttonSelector);
  await b.waitFor(`Boolean(document.querySelector('[data-testid="export-confirm-dialog"]'))`, 10000);
  if (opts.fileName !== undefined) await b.setValue('#export-filename', opts.fileName);
  if (opts.htmlPolicy) {
    await b.click(`input[name="html-img-policy"][value="${opts.htmlPolicy}"]`);
    await sleep(60);
  }
  await b.click('[data-role="export-confirm-submit"]');
  await b.waitFor(`!document.querySelector('[data-testid="export-confirm-dialog"]')`, 5000);
  const files = await waitDownloadedFiles(dir, 1, opts.timeoutMs || 30000);
  const toast = await readToast(b);
  return { files, toast };
}

/**
 * 绑定受控磁盘目录作为 File System Access API 的「测试授权目录」（等价于用户选择并授权该目录），
 * 生产 writeToDirectory / OverwriteConfirmDialog 代码全部真实执行，落盘到 targetDir。
 */
async function setupDirectoryBridge(b, targetDir) {
  fs.mkdirSync(targetDir, { recursive: true });
  const safeJoin = (parts) => {
    for (const p of parts) {
      if (typeof p !== 'string' || p.includes('/') || p.includes('\\') || p === '..' || p.includes('\x00')) {
        throw new Error(`非法路径段: ${p}`);
      }
    }
    const full = path.resolve(targetDir, ...parts);
    const rootAbs = path.resolve(targetDir);
    if (full !== rootAbs && !full.startsWith(rootAbs + path.sep)) throw new Error(`目录穿越被拒绝: ${full}`);
    return full;
  };

  await b.send('Runtime.addBinding', { name: '__w2mDirBridge' });
  b.onEvent('Runtime.bindingCalled', async (ev) => {
    if (ev.name !== '__w2mDirBridge') return;
    let req;
    try {
      req = JSON.parse(ev.payload);
    } catch {
      return;
    }
    let result = { ok: false };
    try {
      if (req.op === 'existsFile') {
        result = { exists: fs.existsSync(safeJoin(req.parts)) };
      } else if (req.op === 'writeFile') {
        const fp = safeJoin(req.parts);
        fs.mkdirSync(path.dirname(fp), { recursive: true });
        fs.writeFileSync(fp, Buffer.from(req.dataB64 || '', 'base64'));
        result = { ok: true, bytes: fs.statSync(fp).size };
      } else if (req.op === 'mkdir') {
        fs.mkdirSync(safeJoin(req.parts), { recursive: true });
        result = { ok: true };
      } else {
        result = { ok: false, error: 'unknown op ' + req.op };
      }
    } catch (e) {
      result = { ok: false, error: String(e?.message || e) };
    }
    try {
      await b.send('Runtime.evaluate', {
        expression: `window.__w2mBridgeResolve && window.__w2mBridgeResolve(${JSON.stringify(req.reqId)}, ${JSON.stringify(JSON.stringify(result))})`,
      });
    } catch {}
  });

  await b.evalJs(`(() => {
    window.__w2mBridgePending = {};
    window.__w2mBridgeSeq = 0;
    window.__w2mBridgeResolve = (reqId, jsonStr) => {
      const r = window.__w2mBridgePending[reqId];
      if (r) { delete window.__w2mBridgePending[reqId]; r(JSON.parse(jsonStr)); }
    };
    window.__w2mCallBridge = (msg) => new Promise((resolve) => {
      const id = 'r' + (++window.__w2mBridgeSeq) + '-' + Date.now();
      window.__w2mBridgePending[id] = resolve;
      msg.reqId = id;
      window.__w2mDirBridge(JSON.stringify(msg));
    });
    function makeFileHandle(parts) {
      return {
        kind: 'file',
        name: parts[parts.length - 1],
        async createWritable() {
          return {
            async write(data) {
              const u8 = data instanceof Uint8Array ? data : new Uint8Array(await data.arrayBuffer());
              const chunks = [];
              for (let i = 0; i < u8.length; i += 0x8000) chunks.push(String.fromCharCode.apply(null, Array.from(u8.subarray(i, i + 0x8000))));
              await window.__w2mCallBridge({ op: 'writeFile', parts, dataB64: btoa(chunks.join('')) });
            },
            async close() {},
          };
        },
      };
    }
    function makeDirHandle(parts) {
      return {
        kind: 'directory',
        name: parts[parts.length - 1] || 'w2m-folder',
        async getFileHandle(name, opts = {}) {
          const st = await window.__w2mCallBridge({ op: 'existsFile', parts: parts.concat([name]) });
          if (!st.exists && !opts.create) throw new DOMException('File not found', 'NotFoundError');
          return makeFileHandle(parts.concat([name]));
        },
        async getDirectoryHandle(name, opts = {}) {
          await window.__w2mCallBridge({ op: 'mkdir', parts: parts.concat([name]) });
          return makeDirHandle(parts.concat([name]));
        },
      };
    }
    if (!window.__w2mOrigShowDirPicker) window.__w2mOrigShowDirPicker = window.showDirectoryPicker;
    window.showDirectoryPicker = async () => makeDirHandle([]);
    return true;
  })()`);
  return targetDir;
}

async function restoreDirectoryPicker(b) {
  await b.evalJs(`(() => {
    if (window.__w2mOrigShowDirPicker) window.showDirectoryPicker = window.__w2mOrigShowDirPicker;
    else delete window.showDirectoryPicker;
    return true;
  })()`);
}

/**
 * 在右栏 CodeMirror 末尾模拟真实键盘插入文本（触发用户手改 isDirty=true）。
 */
async function userEditMarkdownAppend(b, text) {
  const focused = await b.evalJs(`(() => {
    const root = document.querySelector('[data-testid="right-panel"]');
    const cm = root && root.querySelector('.cm-content');
    if (!cm) return false;
    cm.focus();
    const sel = window.getSelection();
    const range = document.createRange();
    range.selectNodeContents(cm);
    range.collapse(false);
    sel.removeAllRanges();
    sel.addRange(range);
    return true;
  })()`);
  if (!focused) throw new Error('未找到右栏 CodeMirror 可编辑区域 .cm-content');
  await sleep(80);
  await b.send('Input.insertText', { text });
}

module.exports = {
  sleep,
  waitForAsync,
  runPythonVerify,
  setDownloadDir,
  waitDownloadedFiles,
  readToast,
  exportViaDialog,
  setupDirectoryBridge,
  restoreDirectoryPicker,
  userEditMarkdownAppend,
};
