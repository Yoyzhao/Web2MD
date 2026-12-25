// T-042 子报告 B：四种导出真实落盘（P0-7 用例 1～10、TTL 过期存活终检、目录直写同名确认、下载中导出分支）。
// 所有落盘文件均由独立 Python 进程从磁盘读取校验（不读前端内存）。
// 用法：& 'D:\nvm\v24.24.0\node.exe' tests/e2e/t042ExportFlows.cjs

const fs = require('fs');
const path = require('path');
const { launchBrowser } = require('./cdpBrowser.cjs');
const { startFixtureServer, makeUiHelpers } = require('./s6TestCommon.cjs');
const {
  sleep,
  waitForAsync,
  runPythonVerify,
  exportViaDialog,
  setupDirectoryBridge,
  restoreDirectoryPicker,
  userEditMarkdownAppend,
} = require('./s6ExportHelpers.cjs');

const ROOT = path.resolve(__dirname, '..', '..');
const EVID = process.env.S6_EVIDENCE_DIR
  ? path.resolve(process.env.S6_EVIDENCE_DIR)
  : path.join(ROOT, 'docs', 'test', 'evidence', 'M1', 'M1-6-r1');
const SHOTS = path.join(EVID, 'screenshots');
const DL_ROOT = path.join(ROOT, 'tests', '.artifacts', 't042-dl-export');

function todayLocal() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

async function fetchPage(b, ui, fx, urlPath, allowPrivate = true) {
  await ui.submitUrl(`${fx.baseUrl}${urlPath}`, { allowPrivate, charset: 'auto' });
  await ui.waitUrlSettled(25000);
  return ui.getSessionState();
}

async function switchLocalReady(ui, b, timeoutMs = 35000) {
  await ui.setUrlPrivateBox(true);
  await sleep(80);
  await ui.switchImageMode('local');
  return waitForAsync(async () => {
    const s = await ui.getSessionState();
    return s && s.imageMode === 'local' && !s.imageDownload.running && s.imageAssets.every((a) => a.status === 'ready' || a.status === 'failed') ? s : null;
  }, timeoutMs, 150, 'local 图片下载完成');
}

async function runCoreExportsOn5180(fx) {
  const b = await launchBrowser();
  const ui = makeUiHelpers(b);
  const results = [];
  const record = (id, pass, detail) => results.push({ entry: 'http://127.0.0.1:5180', id, pass: Boolean(pass), detail });
  const dirFor = (n) => path.join(DL_ROOT, '5180-' + n);

  try {
    await ui.openFresh('http://127.0.0.1:5180');

    // .md 导出
    await fetchPage(b, ui, fx, '/article');
    await ui.switchImageMode('online');
    await sleep(300);
    const mdOnline = (await ui.getSessionState()).markdown;
    const dMd = dirFor('md');
    fs.rmSync(dMd, { recursive: true, force: true });
    const eMd = await exportViaDialog(b, '[data-role="export-main"]', { downloadDir: dMd, fileName: '5180在线导出' });
    let r1 = null;
    try {
      r1 = runPythonVerify({ cases: [{ id: 'md', kind: 'markdown', path: eMd.files[0], expectExactText: mdOnline }] }, ROOT);
    } catch (e) {
      r1 = { allPassed: false, error: e.message };
    }
    record('5180 online 导出 .md 真实落盘 UTF-8 无 BOM 全 LF 且与右栏逐字一致', r1.allPassed === true && path.basename(eMd.files[0]) === '5180在线导出.md', { files: eMd.files.map((f) => path.basename(f)), r1 });

    // 离线 ZIP 导出
    await switchLocalReady(ui, b);
    const dZip = dirFor('zip');
    fs.rmSync(dZip, { recursive: true, force: true });
    const eZip = await exportViaDialog(b, '[data-role="export-main"]', { downloadDir: dZip });
    let r2 = null;
    try {
      r2 = runPythonVerify({ cases: [{ id: 'zip', kind: 'zip', path: eZip.files[0] }] }, ROOT);
    } catch (e) {
      r2 = { allPassed: false, error: e.message };
    }
    record('5180 local 导出离线 ZIP 真实落盘且图片引用零死链', Boolean(eZip.files[0]?.endsWith('.zip')) && r2.allPassed === true && r2.cases[0].localRefCount > 0, { files: eZip.files.map((f) => path.basename(f)), r2 });

    // 单 HTML 导出（local 自动 Base64 内嵌）
    await ui.switchImageMode('local');
    await sleep(300);
    const dHtml = dirFor('html');
    fs.rmSync(dHtml, { recursive: true, force: true });
    const eHtml = await exportViaDialog(b, '[data-role="export-html"]', { downloadDir: dHtml, fileName: '5180单HTML' });
    let r3 = null;
    try {
      r3 = runPythonVerify({ cases: [{ id: 'html', kind: 'html', path: eHtml.files[0], minDataImages: 1 }] }, ROOT);
    } catch (e) {
      r3 = { allPassed: false, error: e.message };
    }
    record('5180 导出单 HTML 自动 Base64 内嵌且无 script、无 images/ 残留', r3.allPassed === true, { files: eHtml.files.map((f) => path.basename(f)), r3 });

    // 目录直写首次落盘
    const folderDir = dirFor('folder');
    fs.rmSync(folderDir, { recursive: true, force: true });
    await setupDirectoryBridge(b, folderDir);
    await b.click('[data-role="export-folder"]');
    await b.waitFor(`Boolean(document.querySelector('[data-testid="export-confirm-dialog"]'))`, 8000);
    await b.setValue('#export-filename', '5180目录直写');
    await b.click('[data-role="export-confirm-submit"]');
    await waitForAsync(() => fs.existsSync(path.join(folderDir, '5180目录直写.md')), 20000, 200, '目录直写 .md 落盘');
    await sleep(500);
    let r4 = null;
    try {
      r4 = runPythonVerify({ cases: [{ id: 'folder', kind: 'folder', dir: folderDir, mdName: '5180目录直写.md' }] }, ROOT);
    } catch (e) {
      r4 = { allPassed: false, error: e.message };
    }
    await restoreDirectoryPicker(b);
    record('5180 目录直写经授权目录桥真实落盘 .md 与 images/（零死链）', r4.allPassed === true, { r4 });

    record('5180 运行无未捕获页面 JS 异常', b.pageErrors.filter((e) => !/ResizeObserver loop/i.test(e)).length === 0, { pageErrors: b.pageErrors });
  } catch (err) {
    record('5180 导出整合异常中断', false, { error: String(err?.stack || err) });
  } finally {
    await b.close();
  }
  return results;
}

async function runFullP07On18080(fx) {
  const b = await launchBrowser();
  const ui = makeUiHelpers(b);
  const results = [];
  const record = (id, pass, detail) => results.push({ entry: 'http://127.0.0.1:18080', id, pass: Boolean(pass), detail });
  const shot = async (name) => {
    const p = path.join(SHOTS, `t042-export-${name}.png`);
    await b.screenshot(p);
    return path.relative(ROOT, p).replace(/\\/g, '/');
  };
  const freshDir = (name) => {
    const d = path.join(DL_ROOT, '18080-' + name);
    fs.rmSync(d, { recursive: true, force: true });
    fs.mkdirSync(d, { recursive: true });
    return d;
  };
  const safeVerify = (spec) => {
    try {
      return runPythonVerify(spec, ROOT);
    } catch (e) {
      return { allPassed: false, error: String(e.message || e) };
    }
  };

  try {
    await ui.openFresh('http://127.0.0.1:18080');

    // 确保初始 online / frontmatter / metadataStyle 设置明确
    await b.setValue('#metadata-style-select', 'frontmatter');
    await ui.switchImageMode('online');
    await sleep(300);

    // ---------- P0-7 用例 1：online 导出 .md 与右栏一致 ----------
    await fetchPage(b, ui, fx, '/article');
    await ui.switchImageMode('online');
    await sleep(300);
    const mdOnline1 = (await ui.getSessionState()).markdown;
    const e1 = await exportViaDialog(b, '[data-role="export-main"]', { downloadDir: freshDir('p0-7-1'), fileName: '在线笔记导出' });
    const r1 = safeVerify({ cases: [{ id: 'md', kind: 'markdown', path: e1.files[0], expectExactText: mdOnline1 }] });
    record('P0-7-1 online 模式导出安全文件名 .md 为 UTF-8 无 BOM 全 LF 且内容与右栏完全一致', e1.files.length === 1 && path.basename(e1.files[0]) === '在线笔记导出.md' && r1.allPassed === true, {
      fileName: path.basename(e1.files[0] || ''),
      r1,
      toast: e1.toast,
      screenshot: await shot('p0-7-1-md'),
    });

    // ---------- P0-7 用例 2：local 全部下载成功导出离线 ZIP（默认标题命名） ----------
    await switchLocalReady(ui, b);
    const e2 = await exportViaDialog(b, '[data-role="export-main"]', { downloadDir: freshDir('p0-7-2') });
    const r2 = safeVerify({ cases: [{ id: 'zip', kind: 'zip', path: e2.files[0] }] });
    record('P0-7-2 local 模式离线包 .zip 含 <标题>.md 与 images/ 且每个引用内容一致存在', Boolean(e2.files[0]?.endsWith('.zip')) && r2.allPassed === true && r2.cases[0].localRefCount > 0, {
      zipFileName: path.basename(e2.files[0] || ''),
      r2: r2.cases ? r2.cases[0] : r2,
    });

    // ---------- P0-7 用例 3：目录直写与同名覆盖确认（取消不改写、确认才覆盖） ----------
    await switchLocalReady(ui, b);
    const folderDir = path.join(DL_ROOT, '18080-folder-bridge');
    fs.rmSync(folderDir, { recursive: true, force: true });
    await setupDirectoryBridge(b, folderDir);
    await b.click('[data-role="export-folder"]');
    await b.waitFor(`Boolean(document.querySelector('[data-testid="export-confirm-dialog"]'))`, 8000);
    await b.setValue('#export-filename', '目录直写样本');
    await b.click('[data-role="export-confirm-submit"]');
    await waitForAsync(() => fs.existsSync(path.join(folderDir, '目录直写样本.md')), 25000, 150, '首次目录直写 .md');
    await sleep(600);
    const r3a = safeVerify({ cases: [{ id: 'folder1', kind: 'folder', dir: folderDir, mdName: '目录直写样本.md' }] });
    const firstMdBytes = fs.readFileSync(path.join(folderDir, '目录直写样本.md'));
    await shot('p0-7-3-folder-first');

    // 修改正文（metadataStyle 改为 none 使 .md 内容改变）后以同一文件名再次直写
    await b.setValue('#metadata-style-select', 'none');
    await sleep(300);
    await b.click('[data-role="export-folder"]');
    await b.waitFor(`Boolean(document.querySelector('[data-testid="export-confirm-dialog"]'))`, 8000);
    await b.setValue('#export-filename', '目录直写样本');
    await b.click('[data-role="export-confirm-submit"]');
    await b.waitFor(`Boolean(document.querySelector('[data-testid="overwrite-confirm-dialog"]'))`, 15000);
    const shotOverwrite = await shot('p0-7-3-overwrite-dialog');
    // 先点取消覆盖：磁盘文件必须不变
    await b.click('[data-role="overwrite-cancel"]');
    await sleep(800);
    const mdAfterCancelOverwrite = fs.readFileSync(path.join(folderDir, '目录直写样本.md'));

    // 再触发并点确认覆盖
    await b.click('[data-role="export-folder"]');
    await b.waitFor(`Boolean(document.querySelector('[data-testid="export-confirm-dialog"]'))`, 8000);
    await b.setValue('#export-filename', '目录直写样本');
    await b.click('[data-role="export-confirm-submit"]');
    await b.waitFor(`Boolean(document.querySelector('[data-testid="overwrite-confirm-dialog"]'))`, 15000);
    await b.click('[data-role="overwrite-confirm"]');
    await waitForAsync(() => {
      const cur = fs.readFileSync(path.join(folderDir, '目录直写样本.md'));
      return !cur.equals(firstMdBytes) ? cur : null;
    }, 20000, 200, '确认覆盖后 .md 内容更新');
    await sleep(500);
    await restoreDirectoryPicker(b);
    const r3b = safeVerify({ cases: [{ id: 'folder2', kind: 'folder', dir: folderDir, mdName: '目录直写样本.md' }] });
    record('P0-7-3 目录直写生成 .md 与 images/，同名文件弹覆盖确认：取消不改写、确认覆盖更新', r3a.allPassed === true && firstMdBytes.equals(mdAfterCancelOverwrite) && r3b.allPassed === true, {
      firstWriteDisk: r3a.cases ? r3a.cases[0] : r3a,
      cancelKeptUnchanged: firstMdBytes.equals(mdAfterCancelOverwrite),
      overwriteApplied: !firstMdBytes.equals(mdAfterCancelOverwrite),
      finalDisk: r3b.cases ? r3b.cases[0] : r3b,
      screenshot: shotOverwrite,
    });

    // ---------- P0-7 用例 4：online「保留图片链接」导出单 HTML ----------
    await b.setValue('#metadata-style-select', 'frontmatter');
    await ui.switchImageMode('online');
    await sleep(400);
    await fetchPage(b, ui, fx, '/article');
    await ui.switchImageMode('online');
    await sleep(200);
    const e4 = await exportViaDialog(b, '[data-role="export-html"]', { downloadDir: freshDir('p0-7-4'), htmlPolicy: 'link' });
    const r4 = safeVerify({ cases: [{ id: 'html-link', kind: 'html', path: e4.files[0], maxDataImages: 0, expectIncludes: ['<table'] }] });
    record('P0-7-4 单 HTML（保留图片链接）含完整内联样式与排版、无 script 无 Frontmatter 泄漏', Boolean(e4.files[0]?.endsWith('.html')) && r4.allPassed === true, {
      r4: r4.cases ? r4.cases[0] : r4,
      screenshot: await shot('p0-7-4-html-link'),
    });

    // ---------- P0-7 用例 5：local 2 张成功 1 张失败导出单 HTML：2 张内嵌 1 张保留原链接并提示数量 ----------
    await fetchPage(b, ui, fx, '/img-page/two-ok-one-fail');
    await switchLocalReady(ui, b);
    const st5 = await ui.getSessionState();
    const failedAsset5 = st5.imageAssets.find((a) => a.status === 'failed');
    const e5 = await exportViaDialog(b, '[data-role="export-html"]', { downloadDir: freshDir('p0-7-5'), fileName: '两张内嵌一张在线' });
    const r5 = safeVerify({
      cases: [
        {
          id: 'html-local-2-1',
          kind: 'html',
          path: e5.files[0],
          minDataImages: 2,
          maxDataImages: 2,
          expectIncludes: failedAsset5 ? [failedAsset5.originalUrl] : [],
        },
      ],
    });
    record('P0-7-5 local 模式 2 张成功 1 张失败：单 HTML 内嵌 2 张 Base64、1 张保留原链接且无 script/images/ 残留并提示数量', r5.allPassed === true && Boolean(failedAsset5) && r5.cases[0].dataImageCount === 2 && r5.cases[0].onlineImageCount >= 1 && /内嵌\s*2|已内嵌/.test(e5.toast), {
      readyCount: st5.imageAssets.filter((a) => a.status === 'ready').length,
      failedUrl: failedAsset5?.originalUrl,
      r5: r5.cases ? r5.cases[0] : r5,
      toast: e5.toast,
      screenshot: await shot('p0-7-5-html-local-embed'),
    });

    // 补充：online 模式选「内嵌图片（Base64）」选项导出单 HTML（验证 ExportIo 主动拉取字节辅助内嵌）
    await ui.switchImageMode('online');
    await sleep(300);
    const e5b = await exportViaDialog(b, '[data-role="export-html"]', { downloadDir: freshDir('p0-7-5-online-inline'), htmlPolicy: 'base64' });
    const r5b = safeVerify({ cases: [{ id: 'html-online-base64', kind: 'html', path: e5b.files[0], minDataImages: 1 }] });
    record('补充：online 单 HTML 选择「内嵌图片（Base64）」经 ExportIo 拉字节内嵌成功且无 images/ 残留', r5b.allPassed === true, {
      r5b: r5b.cases ? r5b.cases[0] : r5b,
      toast: e5b.toast,
    });

    // ---------- P0-7 用例 6：非法字符标题清洗与用户自定义文件名 ----------
    const dirtyTitleHtml = `<!DOCTYPE html><html><head><meta charset="utf-8"><title>a/b:c*d?</title></head><body><article><h1>非法字符标题清洗测试</h1><p>标题包含斜杠冒号星号问号等 Windows 非法文件名字符，导出时自动清洗并补正确扩展名。</p><p>第二段正文内容确保结构完整可导出。</p></article></body></html>`;
    await ui.ensureInputTab('paste');
    // 用控制器对应的 textarea 粘贴提交：PasteInputPanel 找 textarea
    const pastedOk = await b.evalJs(`(() => {
      const ta = document.querySelector('textarea[placeholder*="HTML"], textarea');
      if (!ta) return false;
      const setter = Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value').set;
      setter.call(ta, ${JSON.stringify(dirtyTitleHtml)});
      ta.dispatchEvent(new Event('input', { bubbles: true }));
      ta.dispatchEvent(new Event('change', { bubbles: true }));
      return true;
    })()`);
    void pastedOk;
    await sleep(100);
    // 找粘贴面板提交按钮
    const pasteBtnSel = await b.evalJs(`(() => {
      const btns = Array.from(document.querySelectorAll('button'));
      const b = btns.find(x => /粘贴转换|转换 HTML|粘贴并转换/.test(x.textContent || '') && !x.disabled);
      if (b) { b.click(); return true; }
      const cand = document.querySelector('[data-role="submit-paste"]');
      if (cand) { cand.click(); return true; }
      return false;
    })()`);
    if (!pasteBtnSel) {
      // 直接键盘 Ctrl+Enter 或检查面板按钮
      await b.evalJs(`(() => { const btns = Array.from(document.querySelectorAll('[data-testid="input-section"] button')); const b = btns.find(x => x.type === 'submit' || /转换/.test(x.textContent)); if (b) b.click(); return true; })()`);
    }
    await sleep(2000);
    const st6 = await ui.getSessionState();
    const titleDomText6 = await b.evalJs(`document.querySelector('.source-title-text')?.textContent || ''`);
    const hasTitle6 = titleDomText6.includes('a/b:c*d?');
    await ui.switchImageMode('online');
    await sleep(200);
    const e6a = await exportViaDialog(b, '[data-role="export-main"]', { downloadDir: freshDir('p0-7-6a') });
    const name6a = path.basename(e6a.files[0] || '');
    const illegalRe = /[\\/:*?"<>|]/;
    const e6b = await exportViaDialog(b, '[data-role="export-main"]', { downloadDir: freshDir('p0-7-6b'), fileName: '我的自定义文件名' });
    const name6b = path.basename(e6b.files[0] || '');
    record('P0-7-6 标题 a/b:c*d? 导出文件名与扩展名清洗合法，自定义文件名后再次导出使用自定义名', Boolean(hasTitle6) && !illegalRe.test(name6a) && name6a.endsWith('.md') && name6a !== 'a/b:c*d?.md' && name6b === '我的自定义文件名.md', {
      sourceTitleDomText: titleDomText6,
      autoName: name6a,
      customName: name6b,
    });

    // ---------- P0-7 用例 7：三档 metadataStyle 导出（frontmatter / quote / none） ----------
    await fetchPage(b, ui, fx, '/gbk-undeclared');
    const today = todayLocal();
    const st7base = await ui.getSessionState();
    await b.setValue('#metadata-style-select', 'frontmatter');
    await sleep(200);
    const e7a = await exportViaDialog(b, '[data-role="export-main"]', { downloadDir: freshDir('p0-7-7-fm'), fileName: '出处样式FM' });
    await b.setValue('#metadata-style-select', 'quote');
    await sleep(200);
    const e7b = await exportViaDialog(b, '[data-role="export-main"]', { downloadDir: freshDir('p0-7-7-quote'), fileName: '出处样式引用' });
    await b.setValue('#metadata-style-select', 'none');
    await sleep(200);
    const e7c = await exportViaDialog(b, '[data-role="export-main"]', { downloadDir: freshDir('p0-7-7-none'), fileName: '出处样式无' });
    const srcUrl7 = st7base.baseUrl;
    const r7 = safeVerify({
      cases: [
        { id: 'fm', kind: 'markdown', path: e7a.files[0], expectIncludes: ['title:', 'source:', srcUrl7, today], expectExcludes: ['author:', 'published:'] },
        { id: 'quote', kind: 'markdown', path: e7b.files[0], expectIncludes: [srcUrl7, today] },
      ],
    });
    const mdFm = fs.readFileSync(e7a.files[0], 'utf8');
    const mdQuote = fs.readFileSync(e7b.files[0], 'utf8');
    const mdNone = fs.readFileSync(e7c.files[0], 'utf8');
    const fmOk = mdFm.startsWith('---') && !mdFm.includes('author') && !mdFm.includes('published');
    const quoteOk = mdQuote.startsWith('>') && mdQuote.includes(srcUrl7) && mdQuote.includes(today);
    const noneOk = !mdNone.startsWith('---') && !mdNone.startsWith('> ');
    record('P0-7-7 frontmatter/quote/none 三档导出含真实 title/source/created 不编造 author/published 且 UTF-8 无 BOM 全 LF', fmOk && quoteOk && noneOk && r7.allPassed === true, {
      fmHead: mdFm.slice(0, 120),
      quoteHead: mdQuote.slice(0, 120),
      noneHead: mdNone.slice(0, 80),
      r7AllPassed: r7.allPassed,
    });

    // ---------- P0-7 用例 8：手改两句后切 metadataStyle，仅出处块变化正文逐字保留 ----------
    await b.setValue('#metadata-style-select', 'frontmatter');
    await sleep(200);
    await userEditMarkdownAppend(b, '\n\n用户手工修改的第一句话标记 Alpha999。\n\n用户手工修改的第二句话标记 Beta888。');
    await sleep(200);
    const dirtyBefore8 = (await ui.getSessionState()).isDirty;
    const e8before = await exportViaDialog(b, '[data-role="export-main"]', { downloadDir: freshDir('p0-7-8-before'), fileName: '切出处前' });
    await b.setValue('#metadata-style-select', 'quote');
    await sleep(400);
    const dirtyAfter8 = (await ui.getSessionState()).isDirty;
    const dirtyConfirmShown = await b.evalJs(`Boolean(document.querySelector('[data-testid="session-confirm-dialog"]'))`);
    const e8after = await exportViaDialog(b, '[data-role="export-main"]', { downloadDir: freshDir('p0-7-8-after'), fileName: '切出处后' });
    const r8 = safeVerify({
      cases: [
        { id: 'after-body-eq', kind: 'markdown', path: e8after.files[0], expectIncludes: ['Alpha999', 'Beta888'], expectBodyEqualsFile: e8before.files[0] },
      ],
    });
    record('P0-7-8 用户手改两话后将出处从 frontmatter 切为 quote：仅文首块变化、正文手改逐字保留且不触发重转确认', dirtyBefore8 === true && dirtyAfter8 === true && !dirtyConfirmShown && r8.allPassed === true, {
      dirtyBefore: dirtyBefore8,
      dirtyAfter: dirtyAfter8,
      dirtyDialogOpened: dirtyConfirmShown,
      r8: r8.cases ? r8.cases[0] : r8,
    });

    // ---------- P0-7 规则：图片仍在下载中点击导出的两分支（放在真实重启后端的用例 9 之前，避免重启波动） ----------
    await fetchPage(b, ui, fx, '/img-page/cancel20');
    await ui.setUrlPrivateBox(true);
    await b.sleep(80);
    await ui.switchImageMode('local');
    await waitForAsync(async () => {
      const s = await ui.getSessionState();
      return s && s.imageDownload.running ? true : null;
    }, 15000, 60, '图片下载 running');
    await b.click('[data-role="export-main"]');
    await b.waitFor(`Boolean(document.querySelector('[data-testid="downloading-export-dialog"]'))`, 5000);
    const shotDlBranch = await shot('p0-7-downloading-branch-dialog');
    const dlProgressText = await b.evalJs(`document.querySelector('[data-testid="downloading-export-dialog"]')?.innerText || ''`);
    await b.click('[data-role="export-partial"]');
    await b.waitFor(`Boolean(document.querySelector('[data-testid="export-confirm-dialog"]'))`, 8000);
    // 导出按当前部分落盘 ZIP 并独立磁盘回读（部分导出前可能仍在下载，导出器存活终检只处理当前 images/ 引用）
    const { setDownloadDir: setDlDir, waitDownloadedFiles: waitDlFiles } = require('./s6ExportHelpers.cjs');
    const partialDir = freshDir('p0-7-downloading-partial-zip');
    await setDlDir(b, partialDir);
    await b.click('[data-role="export-confirm-submit"]');
    await b.waitFor(`!document.querySelector('[data-testid="export-confirm-dialog"]')`, 5000);
    const partialFiles = await waitDlFiles(partialDir, 1, 30000);
    const rPartialZip = safeVerify({ cases: [{ id: 'partial-zip', kind: 'zip', path: partialFiles[0] }] });

    // 等待后续子批跑完，再测「等待下载完成」分支（重抓新查询避免已 ready 直接完成）
    await switchLocalReady(ui, b, 40000).catch(() => null);
    await fetchPage(b, ui, fx, '/img-page/cancel20?round=wait-branch');
    await ui.setUrlPrivateBox(true);
    await b.sleep(80);
    await ui.switchImageMode('local');
    await waitForAsync(async () => (await ui.getSessionState()).imageDownload.running, 15000, 60, '第二次图片下载 running');
    await b.click('[data-role="export-main"]');
    await b.waitFor(`Boolean(document.querySelector('[data-testid="downloading-export-dialog"]'))`, 5000);
    await b.click('[data-role="export-wait"]');
    await b.waitFor(`Boolean(document.querySelector('[data-testid="export-confirm-dialog"]'))`, 45000);
    const autoOpenedAfterWait = true;
    await b.click('[data-role="export-confirm-cancel"]');
    await sleep(200);
    record('图片仍在下载中导出提示「等待下载完成 / 按当前已完成部分导出」分支正常（部分导出 ZIP 零死链且等待完成自动弹确认）', rPartialZip.allPassed === true && autoOpenedAfterWait && dlProgressText.includes('等待下载完成') && dlProgressText.includes('按当前已完成部分导出'), {
      partialZipDiskPassed: rPartialZip.allPassed,
      progressDialogText: dlProgressText.replace(/\s+/g, ' ').slice(0, 160),
      screenshot: shotDlBranch,
    });

    // ---------- P0-7 用例 9：TTL 过期存活终检（2 张自动重下进包、1 张重下失败回退在线 URL，原文不改零死链） ----------
    await fetchPage(b, ui, fx, '/article'); // 先重置手改 dirty 文档
    await b.setValue('#metadata-style-select', 'frontmatter');
    await sleep(200);
    await fx.setControl({ 'retry-flaky': 'ok' });
    await fetchPage(b, ui, fx, '/img-page/ttl3');
    const st9 = await switchLocalReady(ui, b);
    const allReady9 = st9.imageAssets.length === 3 && st9.imageAssets.every((a) => a.status === 'ready');
    const oldRids9 = st9.imageAssets.map((a) => a.resourceId).filter(Boolean);
    const mdBeforeExp9 = st9.markdown;
    const failAsset9 = st9.imageAssets.find((a) => (a.originalUrl || '').includes('retry-flaky'));
    await fx.setControl({ 'retry-flaky': 'fail' });

    // 真实重启后端：清空内存 TempStore 与 URL 缓存索引，使旧临时资源真实失效（旧 resourceId 真实返回 404，重下真实访问上游）
    const { execFileSync, spawn } = require('child_process');
    const listenScript = "(Get-NetTCPConnection -State Listen -LocalPort 18080 -ErrorAction SilentlyContinue).OwningProcess";
    const pids = new Set();
    try {
      const out = execFileSync('powershell.exe', ['-NoProfile', '-Command', listenScript], { encoding: 'utf8' }).trim();
      out.split(/\s+/).map(Number).filter(Boolean).forEach((x) => pids.add(x));
    } catch {}
    try {
      const allPyRaw = execFileSync('powershell.exe', ['-NoProfile', '-Command', "Get-CimInstance Win32_Process | Where-Object { $_.Name -match 'python|uvicorn' -and $_.CommandLine -like '*18080*' } | Select-Object -ExpandProperty ProcessId | ConvertTo-Json"], { encoding: 'utf8' }).trim();
      const allPy = allPyRaw ? JSON.parse(allPyRaw) : [];
      for (const x of Array.isArray(allPy) ? allPy : [allPy]) pids.add(Number(x));
    } catch {}
    for (const pid of pids) {
      try {
        execFileSync('taskkill', ['/PID', String(pid), '/T', '/F'], { stdio: 'ignore' });
      } catch {}
    }
    await sleep(800);
    const pyExe = path.join(ROOT, 'server', '.venv', 'Scripts', 'python.exe');
    const child = spawn(pyExe, ['-m', 'app', '--host', '127.0.0.1', '--port', '18080'], { cwd: path.join(ROOT, 'server'), detached: true, windowsHide: true, stdio: 'ignore' });
    child.unref();
    await waitForAsync(async () => {
      try {
        const r = await fetch('http://127.0.0.1:18080/api/v1/health');
        return r.ok ? true : null;
      } catch {
        return null;
      }
    }, 20000, 300, '重启后 18080 健康恢复');
    await sleep(1200);
    const firstOldPreview = st9.imageAssets[0].previewUrl;
    const oldStatusAfterRestart = await b.evalJs(`(async () => { const r = await fetch(${JSON.stringify(firstOldPreview)}, {cache:'no-store'}); return r.status; })()`);
    const e9 = await exportViaDialog(b, '[data-role="export-main"]', { downloadDir: freshDir('p0-7-9'), fileName: '过期存活终检包', timeoutMs: 45000 });
    await shot('p0-7-9-after-liveness-export');
    const mdAfterExp9 = (await ui.getSessionState()).markdown;
    const r9 = safeVerify({ cases: [{ id: 'zip9', kind: 'zip', path: e9.files[0] }] });
    const zInfo9 = r9.cases ? r9.cases[0] : {};
    const mdText9 = zInfo9.mdText || '';
    const twoLocalKept = zInfo9.localRefCount === 2;
    const failedFellBackOnline = mdText9.includes('](http') && mdText9.includes('retry-flaky.png') && failAsset9 && mdText9.includes(failAsset9.originalUrl);
    // 再导出单 HTML 检查无 images/ 残留与用例 10 代码块字符串不动
    const e9Html = await exportViaDialog(b, '[data-role="export-html"]', { downloadDir: freshDir('p0-7-9-html'), fileName: '过期后单HTML' });
    const r9Html = safeVerify({ cases: [{ id: 'html9', kind: 'html', path: e9Html.files[0], expectIncludes: ['in-code.png'] }] });

    record('P0-7-9 / 用例10 本地图片过期存活终检：可重下 2 张打入 ZIP 本地引用、1 张重下失败回退在线 URL、零死链并提示回退且不修改右栏原文；单 HTML 无 images/ 残留且代码块字符串不动', allReady9 && oldStatusAfterRestart === 404 && r9.allPassed === true && twoLocalKept && Boolean(failedFellBackOnline) && mdAfterExp9 === mdBeforeExp9 && /回退/.test(e9.toast) && r9Html.allPassed === true, {
      oldResourceHttpStatusAfterRestart: oldStatusAfterRestart,
      twoLocalRefsInZip: zInfo9.localRefCount,
      zipReferences: zInfo9.uniqueLocalRefs,
      fallbackOnlinePresent: failedFellBackOnline,
      userEditorMarkdownUnchanged: mdAfterExp9 === mdBeforeExp9,
      zipToast: e9.toast,
      htmlCheck: r9Html.cases ? r9Html.cases[0] : r9Html,
      zipDiskCheckPassed: r9.allPassed,
    });

    record('18080 P0-7 全流程运行无未捕获页面 JS 异常', b.pageErrors.filter((e) => !/ResizeObserver loop/i.test(e)).length === 0, { pageErrors: b.pageErrors });
  } catch (err) {
    record('P0-7 导出整合异常中断', false, { error: String(err?.stack || err), screenshot: await shot('exception').catch(() => '') });
  } finally {
    await b.close();
  }
  return results;
}

async function main() {
  const fx = await startFixtureServer(ROOT);
  const report = {
    task: 'T-042-export-flows',
    startedAt: new Date().toISOString(),
    entries: {},
    summary: { total: 0, passed: 0, failed: 0 },
  };
  try {
    console.log('=== P0-7 全场景导出真实落盘验证（18080）===');
    report.entries['http://127.0.0.1:18080'] = await runFullP07On18080(fx);
    console.log('18080:', report.entries['http://127.0.0.1:18080'].filter((r) => r.pass).length + '/' + report.entries['http://127.0.0.1:18080'].length);
    for (const r of report.entries['http://127.0.0.1:18080'].filter((x) => !x.pass)) console.log('  FAIL:', r.id, JSON.stringify(r.detail, null, 1).slice(0, 1500));

    console.log('\n=== 四种导出双入口复验（5180）===');
    report.entries['http://127.0.0.1:5180'] = await runCoreExportsOn5180(fx);
    console.log('5180:', report.entries['http://127.0.0.1:5180'].filter((r) => r.pass).length + '/' + report.entries['http://127.0.0.1:5180'].length);
    for (const r of report.entries['http://127.0.0.1:5180'].filter((x) => !x.pass)) console.log('  FAIL:', r.id, JSON.stringify(r.detail, null, 1).slice(0, 1500));
  } finally {
    fx.close();
  }
  const all = [...report.entries['http://127.0.0.1:18080'], ...report.entries['http://127.0.0.1:5180']];
  report.summary = { total: all.length, passed: all.filter((x) => x.pass).length, failed: all.filter((x) => !x.pass).length };
  report.finishedAt = new Date().toISOString();
  const out = path.join(EVID, 't042-export-flows-report.json');
  fs.writeFileSync(out, JSON.stringify(report, null, 2), 'utf8');
  console.log(`\nP0-7 汇总: ${report.summary.passed}/${report.summary.total} 通过，报告: ${out}`);
  process.exit(report.summary.failed === 0 ? 0 : 1);
}

main().catch((err) => {
  console.error(err);
  process.exit(2);
});
