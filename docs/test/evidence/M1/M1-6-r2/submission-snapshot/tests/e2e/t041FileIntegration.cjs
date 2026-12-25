// T-041 本地文件导入与包内资源全链路真实对接整合回归（5180 代理与 18080 同源双入口 + 后端重启恢复）。
// 用法：& 'D:\nvm\v24.24.0\node.exe' tests/e2e/t041FileIntegration.cjs

const fs = require('fs');
const os = require('os');
const path = require('path');
const { spawn, execSync, execFileSync } = require('child_process');
const { launchBrowser, sleep } = require('./cdpBrowser.cjs');
const { startFixtureServer, makeUiHelpers } = require('./s6TestCommon.cjs');

const ROOT = path.resolve(__dirname, '..', '..');
const EVID = process.env.S6_EVIDENCE_DIR
  ? path.resolve(process.env.S6_EVIDENCE_DIR)
  : path.join(ROOT, 'docs', 'test', 'evidence', 'M1', 'M1-6-r1');
const SHOTS = path.join(EVID, 'screenshots');
const FIXTURES = path.join(ROOT, 'tests', '.artifacts', 't041-fixtures');
const BACKEND = 'http://127.0.0.1:18080';
const ORIGINS = ['http://127.0.0.1:5180', 'http://127.0.0.1:18080'];

function getHeader(headers, name) {
  if (!headers) return null;
  if (typeof headers.get === 'function') return headers.get(name);
  const k = Object.keys(headers).find((key) => key.toLowerCase() === name.toLowerCase());
  return k ? String(headers[k]) : null;
}

async function postMultipart(pathname, fields, filePath) {
  const form = new FormData();
  if (filePath) {
    const buf = fs.readFileSync(filePath);
    form.append('file', new Blob([buf]), path.basename(filePath));
  }
  for (const [k, v] of Object.entries(fields || {})) form.append(k, v);
  return fetch(`${BACKEND}${pathname}`, { method: 'POST', body: form });
}

async function l1FileContractChecks(fxBase) {
  const checks = [];
  const push = (name, pass, detail) => checks.push({ name, pass: Boolean(pass), detail });

  const rZip = await postMultipart('/api/v1/files/parse', {}, path.join(FIXTURES, 'saved-all-sample.zip'));
  const jZip = await rZip.json();
  const keys = Object.keys(jZip).sort();
  const expectKeys = ['baseUrl', 'charset', 'html', 'resourceSetId', 'resources', 'sourceType', 'title', 'warnings'].sort();
  const rKeysOk =
    rZip.status === 200 &&
    JSON.stringify(keys) === JSON.stringify(expectKeys) &&
    jZip.sourceType === 'zip' &&
    /^[0-9a-f]{32}$/.test(jZip.resourceSetId) &&
    Array.isArray(jZip.resources) &&
    jZip.resources.length > 0 &&
    jZip.resources.every((r) => {
      const rk = Object.keys(r).sort().join(',');
      return (
        rk === ['byteSize', 'kind', 'mimeType', 'previewUrl', 'refs', 'resolvedUrl', 'resourceId'].sort().join(',') &&
        /^[0-9a-f]{32}$/.test(r.resourceId) &&
        r.previewUrl === `/api/v1/resources/${r.resourceId}` &&
        Array.isArray(r.refs) &&
        r.refs.length >= 1 &&
        Number.isInteger(r.byteSize) &&
        r.byteSize >= 1 &&
        r.byteSize <= 10485760
      );
    });
  push('API-3 ZIP 成功响应精确 8 键与 EmbeddedResource 精确 7 键、zod 对应不变量', rKeysOk, {
    status: rZip.status,
    keys,
    resourceCount: jZip.resources?.length,
    baseUrl: jZip.baseUrl,
  });

  // multipart forcedCharset 别名与 422 非法编码分支
  const rGb = await postMultipart('/api/v1/files/parse', { forcedCharset: 'gb2312' }, path.join(FIXTURES, 'gbk-sample.htm'));
  const jGb = await rGb.json();
  push(
    'API-3 multipart forcedCharset=gb2312 归一 gb18030',
    rGb.status === 200 && jGb.charset === 'gb18030' && jGb.html.includes('GBK另存网页主标题') && jGb.warnings.some((w) => w.code === 'CHARSET_FORCED'),
    { status: rGb.status, charset: jGb.charset },
  );
  const rBadCs = await postMultipart('/api/v1/files/parse', { forcedCharset: 'not-a-charset' }, path.join(FIXTURES, 'gbk-sample.htm'));
  const jBadCs = await rBadCs.json();
  push(
    'API-3 forcedCharset 非允许值返回 422 INVALID_PARAMS（与 400 空文件区分）',
    rBadCs.status === 422 && jBadCs.error?.code === 'INVALID_PARAMS' && jBadCs.error?.details?.reason !== 'EMPTY_FILE',
    { status: rBadCs.status, body: jBadCs },
  );

  // 空文件 400 INVALID_PARAMS reason=EMPTY_FILE byteSize=0
  const rEmpty = await postMultipart('/api/v1/files/parse', {}, path.join(FIXTURES, 'empty.html'));
  const jEmpty = await rEmpty.json();
  push(
    'API-3 0 字节空文件返回精确 HTTP 400 INVALID_PARAMS + reason=EMPTY_FILE + byteSize=0',
    rEmpty.status === 400 &&
      jEmpty.error?.code === 'INVALID_PARAMS' &&
      jEmpty.error?.details?.reason === 'EMPTY_FILE' &&
      jEmpty.error?.details?.byteSize === 0 &&
      jEmpty.error?.message === '上传的文件为空（0 字节）' &&
      jEmpty.error?.requestId === getHeader(rEmpty.headers, 'x-request-id'),
    { status: rEmpty.status, body: jEmpty },
  );

  // 伪装 pdf 的 zip 返回 415 UNSUPPORTED_FILE_TYPE
  const rFake = await postMultipart('/api/v1/files/parse', {}, path.join(FIXTURES, 'disguised-pdf.zip'));
  const jFake = await rFake.json();
  const rPdf = await postMultipart('/api/v1/files/parse', {}, path.join(FIXTURES, 'sample.pdf'));
  const jPdf = await rPdf.json();
  push(
    'API-3 .pdf 与伪装 .zip 的 PDF 魔数返回 415 UNSUPPORTED_FILE_TYPE',
    rFake.status === 415 && jFake.error?.code === 'UNSUPPORTED_FILE_TYPE' && rPdf.status === 415 && jPdf.error?.code === 'UNSUPPORTED_FILE_TYPE',
    { fakeZip: [rFake.status, jFake.error?.code], pdf: [rPdf.status, jPdf.error?.code] },
  );

  // API-5 读取与 no-store / nosniff / 无 304 保证
  const imgRes = jZip.resources.find((r) => r.kind === 'image');
  const rApi5 = await fetch(`${BACKEND}${imgRes.previewUrl}`);
  const buf5 = new Uint8Array(await rApi5.arrayBuffer());
  const rApi5b = await fetch(`${BACKEND}${imgRes.previewUrl}`, { headers: { 'If-None-Match': '*' } });
  const buf5b = new Uint8Array(await rApi5b.arrayBuffer());
  const cd = rApi5.headers.get('content-disposition') || '';
  push(
    'API-5 200 实读字节非空且 Content-Length/no-store/nosniff/inline 头齐全，If-None-Match 不返回 304',
    rApi5.status === 200 &&
      buf5.byteLength === imgRes.byteSize &&
      buf5.byteLength > 0 &&
      rApi5.headers.get('cache-control') === 'no-store' &&
      rApi5.headers.get('x-content-type-options') === 'nosniff' &&
      cd.startsWith('inline; filename="') &&
      rApi5b.status === 200 &&
      buf5b.byteLength === buf5.byteLength,
    { status1: rApi5.status, status2: rApi5b.status, bytes: buf5.byteLength, cd },
  );

  return checks;
}

async function generateRealChromeMhtml(fxBase) {
  const b = await launchBrowser();
  try {
    await b.navigate(`${fxBase}/rich-page`);
    await b.waitFor(
      `Array.from(document.querySelectorAll('img')).every(im => im.complete && im.naturalWidth > 0)`,
      10000,
    );
    await sleep(500);
    const snap = await b.send('Page.captureSnapshot', { format: 'mhtml' });
    const content = snap.data;
    const filePath = path.join(FIXTURES, 'chrome-real.mhtml');
    fs.writeFileSync(filePath, content, 'utf8');
    const head = content.slice(0, 700);
    return {
      filePath,
      sizeBytes: fs.statSync(filePath).size,
      isBlinkNative: content.includes('Saved by Blink') || content.includes('Snapshot-Content-Location') || content.includes('Chrome'),
      headerExcerpt: head.slice(0, 400),
    };
  } finally {
    await b.close();
  }
}

async function setFileAndWait(b, ui, filePath, opts = {}) {
  await ui.ensureInputTab('file');
  await b.setValue('#file-charset-select', opts.charset || 'auto');
  b.clearNetwork();
  await b.setFiles('#file-input', [filePath]);
  await sleep(150);
  const start = Date.now();
  while (Date.now() - start < (opts.timeoutMs || 30000)) {
    const st = await ui.getSessionState();
    const stillLoading = st && st.isLoading;
    const precheckMsg = await b.evalJs(`document.querySelector('[data-testid="file-precheck-notice"]')?.innerText || ''`);
    if (opts.expectPrecheckBlock) {
      if (precheckMsg.trim().length > 0) {
        await sleep(200);
        return;
      }
    } else if (st && !stillLoading) {
      // 确保不是尚未开始的窗口（有网络请求发出或 state 已变化）
      const net = b.getNetwork((r) => r.url.includes('/api/v1/files/parse'));
      if (net.length > 0 && net.every((r) => r.status !== null || r.failed)) {
        await sleep(350);
        return;
      }
      if (Date.now() - start > 1500 && !stillLoading && net.length === 0) {
        await sleep(300);
        return;
      }
    }
    await sleep(120);
  }
  throw new Error(`setFileAndWait 超时: ${path.basename(filePath)}`);
}

async function inspectLeftPreviewImages(b) {
  return b.evalInIframe(
    '[data-testid="left-panel"] iframe',
    `(async () => {
      const imgs = Array.from(document.querySelectorAll('img'));
      const t0 = Date.now();
      while (Date.now() - t0 < 5000) {
        if (imgs.length > 0 && imgs.every(im => im.complete)) break;
        await new Promise(r => setTimeout(r, 150));
      }
      return imgs.map(im => ({
        src: im.getAttribute('src') || '',
        currentSrc: im.currentSrc || '',
        complete: im.complete,
        naturalWidth: im.naturalWidth,
        naturalHeight: im.naturalHeight,
      }));
    })()`,
  );
}

async function runEntryFileScenarios(origin, fx, mhtmlInfo) {
  const b = await launchBrowser();
  const ui = makeUiHelpers(b);
  const label = origin.includes('5180') ? '5180' : '18080';
  const results = [];
  const record = (id, pass, detail) => results.push({ entry: origin, id, pass: Boolean(pass), detail });
  const shot = async (name) => {
    const p = path.join(SHOTS, `t041-${label}-${name}.png`);
    await b.screenshot(p);
    return path.relative(ROOT, p).replace(/\\/g, '/');
  };
  const srcRefAllKey = () =>
    b.evalJs('true'); // 占位，源码扫描在 main 统一记录
  void srcRefAllKey;

  try {
    await ui.openFresh(origin);

    // ---------- 用例 1：UTF-8 .html ----------
    await setFileAndWait(b, ui, path.join(FIXTURES, 'utf8-sample.html'));
    const st1 = await ui.getSessionState();
    const md1 = st1.markdown;
    const net1 = b.getNetwork((r) => r.url.includes('/api/v1/files/parse')).pop();
    const ct1 = getHeader(net1?.headers, 'content-type') || '';
    const leftPreviewText1 = await b.evalInIframe('[data-testid="left-panel"] iframe', 'document.body.innerText');
    record('P0-2-1 UTF-8 .html 导入解析成功自动转换，左预览与相对链接绝对化正确', st1.sourceType === 'html' && md1.includes('UTF8本地网页样本') && md1.includes('https://blog.example.com/posts/chapter/section.html') && leftPreviewText1.includes('UTF8本地网页样本') && net1?.status === 200 && ct1.toLowerCase().startsWith('multipart/form-data; boundary=') && !md1.includes('http://127.0.0.1:18080/api/'), {
      sourceType: st1.sourceType,
      charset: st1.charset,
      baseUrl: st1.baseUrl,
      hasAbsLink: md1.includes('https://blog.example.com/posts/chapter/section.html'),
      multipartContentType: ct1,
      screenshot: await shot('p0-2-1-utf8-html'),
    });
    const prevMd1 = md1;

    // ---------- 用例 2：GBK .htm ----------
    await setFileAndWait(b, ui, path.join(FIXTURES, 'gbk-sample.htm'));
    const st2 = await ui.getSessionState();
    const badge2 = await b.evalJs(`document.querySelector('[data-testid="source-charset-badge"]')?.textContent || document.querySelector('[data-testid="file-card-meta"]')?.textContent || ''`);
    record('P0-2-2 GBK .htm 上传中文无乱码且界面展示实际检测编码', st2.sourceType === 'html' && st2.charset.length > 0 && st2.markdown.includes('GBK另存网页主标题') && st2.markdown.includes('GBK编码文件导入第二段') && !st2.markdown.includes('\uFFFD') && badge2.includes(st2.charset), {
      charset: st2.charset,
      badgeText: badge2,
      clean: !st2.markdown.includes('\uFFFD'),
      screenshot: await shot('p0-2-2-gbk-htm'),
    });

    // ---------- 用例 3：Chrome 真实另存 .mhtml（内嵌图片左预览、onlyInScope 两种态不裂图、链接绝对化） ----------
    await setFileAndWait(b, ui, path.join(FIXTURES, 'chrome-real.mhtml'));
    const st3 = await ui.getSessionState();
    const onlyScopeBefore = st3.onlyInScope;
    // 记录 online 模式未触发批量下载
    const dlNetInOnline = b.getNetwork((r) => r.url.includes('/api/v1/images/download')).length;
    const imgsOnlyScopeTrue = await inspectLeftPreviewImages(b);
    // 切换 onlyInScope=false 检查完整原网页预览态包内图也正常
    await b.click('#left-only-in-scope');
    await sleep(800);
    const imgsOnlyScopeFalse = await inspectLeftPreviewImages(b);
    // 切回 true 检查同源转换源预览
    await b.click('#left-only-in-scope');
    await sleep(800);
    const st3Back = await ui.getSessionState();

    const embeddedSrcHitTrue = imgsOnlyScopeTrue.filter((im) => im.src.includes('/api/v1/resources/') || im.currentSrc.includes('/api/v1/resources/'));
    const allPreviewImgsOk =
      imgsOnlyScopeTrue.length > 0 &&
      imgsOnlyScopeFalse.length > 0 &&
      imgsOnlyScopeTrue.every((im) => im.complete && im.naturalWidth > 0) &&
      imgsOnlyScopeFalse.every((im) => im.complete && im.naturalWidth > 0);
    const resourceAssets = st3.imageAssets.filter((a) => a.sourceRef.type === 'resource');
    record('P0-2-3 Chrome 原生另存 .mhtml 提取正文与内嵌图映射（含 onlyInScope 两种态预览不裂图、链接不含临时后端地址）', st3.sourceType === 'mhtml' && st3.markdown.includes('Chrome另存富资源文章页') && st3.resources.filter((r) => r.kind === 'image').length > 0 && resourceAssets.length > 0 && resourceAssets.every((a) => a.sourceRef.key === a.resourceId) && allPreviewImgsOk && dlNetInOnline === 0 && !st3.markdown.includes('/api/v1/resources/') && !st3.markdown.includes('127.0.0.1:18080'), {
      sourceType: st3.sourceType,
      baseUrl: st3.baseUrl,
      resourcesCount: st3.resources.length,
      resourceAssetsCount: resourceAssets.length,
      sourceRefsAllKey: resourceAssets.every((a) => Boolean(a.sourceRef.key) && !('ref' in a.sourceRef)),
      onlyScopeBefore,
      onlyScopeAfterBack: st3Back.onlyInScope,
      imgsOnlyScopeTrue,
      imgsOnlyScopeFalse,
      dlNetInOnline,
      screenshot: await shot('p0-2-3-mhtml-preview'),
    });

    // ---------- P0-9 内嵌 MHTML local 零外网落盘（API-4 sourceType='resource' + 外网图片请求 0） ----------
    await fx.reset();
    b.clearNetwork();
    await ui.switchImageMode('local');
    // 等待下载结束
    let stLocal = null;
    const tLocalStart = Date.now();
    while (Date.now() - tLocalStart < 25000) {
      stLocal = await ui.getSessionState();
      if (stLocal && stLocal.imageMode === 'local' && !stLocal.imageDownload.running && stLocal.imageAssets.every((a) => a.status === 'ready' || a.status === 'failed') && stLocal.imageAssets.length > 0) break;
      await sleep(200);
    }
    await sleep(500);
    stLocal = await ui.getSessionState();
    const netImgDl = b.getNetwork((r) => r.url.includes('/api/v1/images/download') && r.method === 'POST');
    let submittedAllResource = netImgDl.length > 0;
    const submittedTypes = [];
    for (const r of netImgDl) {
      try {
        const body = JSON.parse(r.postData || '{}');
        for (const it of body.items || []) {
          submittedTypes.push(it.sourceType);
          if (it.sourceType !== 'resource') submittedAllResource = false;
        }
      } catch {
        submittedAllResource = false;
      }
    }
    await sleep(300);
    const statsAfterLocal = await fx.stats();
    const externalImgHitsDuringLocal = statsAfterLocal.requests.filter((r) => r.path.startsWith('/img/')).length;
    const localReadyCount = stLocal.imageAssets.filter((a) => a.status === 'ready' && a.localPath && a.localPath.startsWith('images/img-')).length;
    const mdLocal = stLocal.markdown;
    // 右栏渲染预览本地 images/... 映射 previewUrl 不裂图
    await b.click('[data-right-tab="preview"]');
    await sleep(800);
    const rightPreviewImgs = await b.evalInIframe('[data-testid="right-preview-iframe"]', `Array.from(document.querySelectorAll('img')).map(im => ({ src: im.getAttribute('src'), naturalWidth: im.naturalWidth, complete: im.complete }))`).catch((e) => [{ error: String(e) }]);
    const rightImgsOk = Array.isArray(rightPreviewImgs) && rightPreviewImgs.length > 0 && rightPreviewImgs.every((im) => im.naturalWidth > 0);
    await b.click('[data-right-tab="markdown"]');
    await sleep(200);
    record('P0-9 / T-041 local 对包内资源 sourceType=resource 零外网落盘、Markdown 写 images/ 且右预览不裂图', localReadyCount > 0 && submittedAllResource && externalImgHitsDuringLocal === 0 && mdLocal.includes('images/img-') && !mdLocal.includes('/api/v1/resources/') && !mdLocal.includes('127.0.0.1:18080') && rightImgsOk, {
      localReadyCount,
      api4RequestCount: netImgDl.length,
      submittedItemSourceTypes: submittedTypes,
      externalImgHitsOnFixture: externalImgHitsDuringLocal,
      rightPreviewImgs,
      screenshot: await shot('p0-9-resource-local-zero-external'),
    });

    // 切回 online 检查还原为原在线 URL
    await ui.switchImageMode('online');
    await sleep(500);
    const stBackOnline = await ui.getSessionState();
    record('T-041 local → online 切换还原为原在线地址且无临时资源地址残留', stBackOnline.imageMode === 'online' && !stBackOnline.markdown.includes('images/img-') && !stBackOnline.markdown.includes('/api/v1/resources/'), {
      mdHasImagesLocal: stBackOnline.markdown.includes('images/img-'),
      mdExcerpt: stBackOnline.markdown.split('\n').filter((l) => l.includes('![')).slice(0, 4),
    });

    // ---------- 用例 4：ZIP（网页全部另存打包）与无基准 ZIP ----------
    await setFileAndWait(b, ui, path.join(FIXTURES, 'saved-all-sample.zip'));
    const st4 = await ui.getSessionState();
    const zImgs = await inspectLeftPreviewImages(b);
    const zImgsOk = zImgs.some((im) => im.src.includes('/api/v1/resources/')) && zImgs.filter((im) => im.src.includes('/api/v1/resources/')).every((im) => im.naturalWidth > 0);
    record('P0-2-4 ZIP 完整网页定位主 HTML 并映射 _files 图片预览与链接绝对化（不含 localhost）', st4.sourceType === 'zip' && st4.markdown.includes('ZIP完整网页导入样本') && zImgsOk && st4.baseUrl.includes('/rich-page') && st4.markdown.includes('/sub/page2.html') && !st4.markdown.includes('localhost'), {
      sourceType: st4.sourceType,
      baseUrl: st4.baseUrl,
      zImgs,
      screenshot: await shot('p0-2-4-zip-package'),
    });

    // 无在线地址 ZIP：online 保留相对引用与提示；local 零外网落盘
    await setFileAndWait(b, ui, path.join(FIXTURES, 'no-base-package.zip'));
    const stNoBase = await ui.getSessionState();
    const noBaseResAssets = stNoBase.imageAssets.filter((a) => a.sourceRef.type === 'resource');
    const tipVisible = await b.evalJs(`Array.from(document.querySelectorAll('.w2m-notice-stack .alert')).some(el => (el.innerText||'').includes('建议切换到「本地下载」导出离线包'))`);
    await fx.reset();
    await ui.switchImageMode('local');
    const tNb = Date.now();
    while (Date.now() - tNb < 20000) {
      const cur = await ui.getSessionState();
      if (cur && !cur.imageDownload.running && cur.imageAssets.length > 0 && cur.imageAssets.every((a) => a.status === 'ready' || a.status === 'failed')) break;
      await sleep(200);
    }
    await sleep(400);
    const stNoBaseLocal = await ui.getSessionState();
    const statsNb = await fx.stats();
    const nbExternalHits = statsNb.requests.filter((r) => r.path.startsWith('/assets/') || r.path.startsWith('/img/')).length;
    record('无基准内嵌 ZIP：online 保留原相对引用并提示切本地下载（零临时地址污染），local 全部 resource 零外网落盘', stNoBase.baseUrl === '' && noBaseResAssets.length === 2 && noBaseResAssets.every((a) => a.originalUrl === '') && stNoBase.markdown.includes('assets/a.png') && !stNoBase.markdown.includes('/api/v1/resources/') && tipVisible && stNoBaseLocal.imageAssets.filter((a) => a.status === 'ready').length === 2 && stNoBaseLocal.markdown.includes('images/img-') && nbExternalHits === 0, {
      baseUrl: stNoBase.baseUrl,
      originalUrls: noBaseResAssets.map((a) => a.originalUrl),
      tipVisible,
      nbExternalHits,
      localStatuses: stNoBaseLocal.imageAssets.map((a) => a.status),
      screenshot: await shot('no-base-local-zero-external'),
    });

    // ---------- 用例 5：恶意 Zip Slip ZIP 与超 50MB 解压 ZIP ----------
    // 先恢复一个有成功结果的文档
    await ui.switchImageMode('online');
    await setFileAndWait(b, ui, path.join(FIXTURES, 'saved-all-sample.zip'));
    const prevMdBeforeErr = (await ui.getSessionState()).markdown;
    const evilOutsidePath = path.join(os.tmpdir(), 'evil.html');
    const evilExistedBefore = fs.existsSync(evilOutsidePath);

    await setFileAndWait(b, ui, path.join(FIXTURES, 'evil-slip.zip'));
    const n5a = await ui.readNotices();
    const zipSlipNotice = n5a.find((n) => n.code === 'ZIP_SLIP_DETECTED');
    const mdAfterSlip = (await ui.getSessionState()).markdown;

    await setFileAndWait(b, ui, path.join(FIXTURES, 'oversize-total.zip'), { timeoutMs: 45000 });
    const n5b = await ui.readNotices();
    const zipLimitNotice = n5b.find((n) => n.code === 'ZIP_LIMIT_EXCEEDED');
    const mdAfterLimit = (await ui.getSessionState()).markdown;
    const evilExistsAfter = fs.existsSync(evilOutsidePath);
    record('P0-2-5 恶意 Zip Slip ZIP 与超 50MB ZIP 被拒且保留上次结果、未写出目录外文件', Boolean(zipSlipNotice) && Boolean(zipLimitNotice) && mdAfterSlip === prevMdBeforeErr && mdAfterLimit === prevMdBeforeErr && evilExistedBefore === evilExistsAfter, {
      zipSlipNotice: zipSlipNotice || null,
      zipLimitNotice: zipLimitNotice || null,
      slipMdPreserved: mdAfterSlip === prevMdBeforeErr,
      limitMdPreserved: mdAfterLimit === prevMdBeforeErr,
      outsideEvilFileWritten: !evilExistedBefore && evilExistsAfter,
      screenshot: await shot('p0-2-5-malicious-zip-rejected'),
    });

    // ---------- 用例 6：.pdf 与 0 字节空 .html（及伪装 pdf zip 后端 415） ----------
    await setFileAndWait(b, ui, path.join(FIXTURES, 'sample.pdf'), { expectPrecheckBlock: true });
    const precheckPdfText = await b.evalJs(`document.querySelector('[data-testid="file-precheck-notice"]')?.innerText || ''`);
    const mdAfterPdfPrecheck = (await ui.getSessionState()).markdown;

    await setFileAndWait(b, ui, path.join(FIXTURES, 'disguised-pdf.zip'));
    const nPdf415 = await ui.readNotices();
    const n415 = nPdf415.find((n) => n.code === 'UNSUPPORTED_FILE_TYPE');
    const mdAfterPdf415 = (await ui.getSessionState()).markdown;

    await setFileAndWait(b, ui, path.join(FIXTURES, 'empty.html'));
    const nEmpty = await ui.readNotices();
    const emptyNotice = nEmpty.find((n) => n.code === 'INVALID_PARAMS' && n.source === 'http');
    const mdAfterEmpty = (await ui.getSessionState()).markdown;
    const netEmpty = b.getNetwork((r) => r.url.includes('/api/v1/files/parse')).pop();
    record('P0-2-6 .pdf 提示格式不支持、0 字节提示「上传的文件为空（0 字节）」且保留右栏原 Markdown', precheckPdfText.includes('仅支持 .html/.htm/.mhtml/.mht/.zip') && Boolean(n415) && Boolean(emptyNotice) && emptyNotice.text.includes('上传的文件为空（0 字节）') && emptyNotice.requestId.length > 0 && netEmpty?.status === 400 && mdAfterPdfPrecheck === prevMdBeforeErr && mdAfterPdf415 === prevMdBeforeErr && mdAfterEmpty === prevMdBeforeErr, {
      precheckPdfText,
      disguisedZipNotice: n415 || null,
      emptyNotice: emptyNotice || null,
      emptyHttpStatus: netEmpty?.status,
      mdUnchangedAll: mdAfterPdfPrecheck === prevMdBeforeErr && mdAfterPdf415 === prevMdBeforeErr && mdAfterEmpty === prevMdBeforeErr,
      screenshot: await shot('p0-2-6-pdf-empty-preserve'),
    });

    // ---------- 单资源 >10MB 跳过登记警告且其他图不受影响 ----------
    await setFileAndWait(b, ui, path.join(FIXTURES, 'oversize-one-resource.zip'));
    const stBig = await ui.getSessionState();
    const unmappedWarn = stBig.warnings.find((w) => w.code === 'LOCAL_RELATIVE_RESOURCE_UNMAPPED' || (w.code === 'LOCAL_RELATIVE_RESOURCE_UNMAPPED' && w.source === 'file'));
    const oversizeNet = b.getNetwork((r) => r.url.includes('/api/v1/files/parse')).pop();
    // 从 Network 响应或后端直验 details（前端 UiWarningView 不含完整 details 时核对警告文案与 resources 列表）
    const bigImgs = await inspectLeftPreviewImages(b);
    const okImgInRes = stBig.resources.filter((r) => r.refs.some((x) => x.includes('ok.png')) && !r.refs.some((y) => y.includes('big.png')));
    record('包内单资源 >10MB 跳过登记、给出未映射/超限提示且不影响其他图片预览与转换', stBig.sourceType === 'zip' && stBig.resources.every((r) => !r.refs.some((x) => x.includes('big.png'))) && stBig.resources.length === 1 && oversizeNet?.status === 200 && (unmappedWarn || stBig.warnings.some((w) => w.code === 'LOCAL_RELATIVE_RESOURCE_UNMAPPED')) && bigImgs.some((im) => im.src.includes('/api/v1/resources/') && im.naturalWidth > 0) && okImgInRes.length === 1, {
      resourcesCount: stBig.resources.length,
      unmappedWarn: unmappedWarn || null,
      bigImgs,
      screenshot: await shot('oversize-one-resource-warn'),
    });

    record('页面运行无未捕获 JS 异常', b.pageErrors.filter((e) => !/ResizeObserver loop/i.test(e)).length === 0, { pageErrors: b.pageErrors });
  } catch (err) {
    record('T041-ENTRY-ABORTED 异常中断', false, { error: String(err?.stack || err), screenshot: await shot('exception').catch(() => '') });
  }

  return { b, ui, results };
}

async function inspect18080Processes() {
  const script = `
    $listen = (Get-NetTCPConnection -State Listen -LocalPort 18080 -ErrorAction SilentlyContinue).OwningProcess;
    $all = Get-CimInstance Win32_Process;
    $procs = @();
    foreach ($p in $all) {
      if ($p.Name -match 'python|uvicorn' -and $p.CommandLine -like '*18080*') {
        $procs += [PSCustomObject]@{ pid = [int]$p.ProcessId; ppid = [int]$p.ParentProcessId; name = $p.Name; cmd = $p.CommandLine }
      }
    }
    [PSCustomObject]@{ listenPid = [int]$listen; procs = $procs } | ConvertTo-Json -Compress -Depth 4
  `;
  const out = execFileSync('powershell.exe', ['-NoProfile', '-NonInteractive', '-Command', script], { encoding: 'utf8' }).trim();
  return JSON.parse(out);
}

async function restartBackendForTest(report) {
  const before = await inspect18080Processes();
  report.backendRestart = { before };
  const cInit = await inspect18080Processes();
  const pidsToStop = new Set();
  if (cInit.listenPid) pidsToStop.add(Number(cInit.listenPid));
  for (const pr of cInit.procs || []) pidsToStop.add(Number(pr.pid));
  // 同时包含其父级 python launcher（如 venv launcher / spawn_main 父进程），但仅限 python/uvicorn 进程
  const parentScript = "Get-CimInstance Win32_Process | Where-Object { $_.Name -match 'python|uvicorn' } | Select-Object ProcessId,ParentProcessId | ConvertTo-Json -Compress";
  let pyAll = [];
  try { pyAll = JSON.parse(execFileSync('powershell.exe', ['-NoProfile', '-NonInteractive', '-Command', parentScript], { encoding: 'utf8' }).trim() || '[]'); } catch {}
  if (!Array.isArray(pyAll)) pyAll = [pyAll];
  const pyIds = new Set(pyAll.map((x) => Number(x.ProcessId)));
  for (const pr of cInit.procs || []) { if (pyIds.has(Number(pr.ppid))) pidsToStop.add(Number(pr.ppid)); }
  for (const pid of pidsToStop) {
    try { execFileSync('taskkill', ['/PID', String(pid), '/T', '/F'], { stdio: 'ignore' }); } catch {}
  }
  await sleep(800);
  // 二次兜底：再次查询并停止残留监听 PID
  try {
    const c2 = await inspect18080Processes();
    if (c2.listenPid) { try { execFileSync('taskkill', ['/PID', String(c2.listenPid), '/T', '/F'], { stdio: 'ignore' }); } catch {} }
  } catch {}
  for (let i = 0; i < 30; i++) {
    const c = await inspect18080Processes();
    if (!c.listenPid) break;
    await sleep(300);
  }

  const serverDir = path.join(ROOT, "server");
  const pyExe = path.join(serverDir, ".venv", "Scripts", "python.exe");
  const child = spawn(pyExe, ["-m", "app", "--host", "127.0.0.1", "--port", "18080"], {
    cwd: serverDir,
    detached: true,
    windowsHide: true,
    stdio: "ignore",
  });
  child.unref();

  let healthy = false;
  for (let i = 0; i < 60; i++) {
    try {
      const r = await fetch(BACKEND + "/api/v1/health");
      if (r.ok) { healthy = true; break; }
    } catch {}
    await sleep(300);
  }
  if (!healthy) throw new Error("重启后 18080 后端健康检查失败");
  await sleep(500);
  const after = await inspect18080Processes();
  report.backendRestart.after = { ...after, spawnedPid: child.pid, healthy, command: `${pyExe} -m app --host 127.0.0.1 --port 18080` };
}

async function runRestartRecoveryScenario(fx, zipFile) {
  const b5180 = await launchBrowser();
  const b18080 = await launchBrowser();
  const b1 = b5180;
  const b2 = b18080;
  const u1 = makeUiHelpers(b1);
  const u2 = makeUiHelpers(b2);
  const results = [];
  const record = (id, pass, detail) => results.push({ entry: 'restart-recovery(5180+18080)', id, pass: Boolean(pass), detail });
  const report = {};
  try {
    await u1.openFresh('http://127.0.0.1:5180');
    await u2.openFresh('http://127.0.0.1:18080');
    for (const pair of [
      [b1, u1],
      [b2, u2],
    ]) {
      await setFileAndWait(pair[0], pair[1], zipFile);
    }
    const pre1 = await u1.getSessionState();
    const pre2 = await u2.getSessionState();
    const imgsBefore1 = await inspectLeftPreviewImages(b1);
    record('重启前双入口 ZIP 包内预览图片均正常显示', imgsBefore1.some((im) => im.naturalWidth > 0) && pre1.resources.length > 0 && pre2.resources.length > 0, {
      preResIds1: pre1.resources.map((r) => r.resourceId),
      imgsBefore1: imgsBefore1.map((i) => i.naturalWidth),
    });

    // 执行后端重启（使内存 TempStore 登记表清空，旧 resourceId 全部失效）
    await restartBackendForTest(report);

    // 在不刷新浏览器页面的前提下触发窗口 focus 探活（真实用户切回窗口的触发方式），并实测旧 previewUrl 404
    const resultsState = [];
    for (const pair of [
      [b1, u1, '5180'],
      [b2, u2, '18080'],
    ]) {
      const [b, u, name] = pair;
      await b.evalJs('window.dispatchEvent(new Event("focus"))');
      const start = Date.now();
      let st = null;
      let expiredNotice = null;
      while (Date.now() - start < 8000) {
        const notices = await u.readNotices();
        expiredNotice = notices.find((n) => n.code === 'RESOURCE_NOT_FOUND' || n.code === 'RESOURCE_EXPIRED') || null;
        if (expiredNotice) {
          st = await u.getSessionState();
          break;
        }
        await sleep(250);
      }
      const oldPreview = pre1.resources.find((r) => r.kind === 'image').previewUrl;
      const oldResCheck = await b.evalJs(`(async () => {
        const r = await fetch(${JSON.stringify(oldPreview)}, { cache: 'no-store' });
        const j = await r.json();
        return { status: r.status, code: j.error && j.error.code };
      })()`);
      const btnExists = await b.evalJs(`Boolean(document.querySelector('[data-recovery-action="reimport-source-file"]'))`);
      const shotPath = path.join(SHOTS, `t041-${name}-resource-expired-after-restart.png`);
      await b.screenshot(shotPath);
      resultsState.push({
        name,
        expiredNotice,
        btnExists,
        oldResCheck,
        mdNoTempAddress: st ? !st.markdown.includes('/api/v1/resources/') && !st.markdown.includes('18080') : false,
      });
    }
    record('后端重启后旧 resourceId 返回 404 且双入口页面出现明确「重新导入原文件」提示（不刷新页面）', resultsState.every((r) => r.expiredNotice && r.expiredNotice.text.includes('重新导入') && r.btnExists && r.oldResCheck.status === 404 && r.mdNoTempAddress), resultsState);

    // 点击「重新导入原文件」恢复按钮 → 切文件 Tab 并展开指引 → 重新上传原 ZIP → 新 resourceId 恢复预览
    const recoverDetails = [];
    for (const pair of [
      [b1, u1, zipFile],
      [b2, u2, zipFile],
    ]) {
      const [b, u] = pair;
      await b.click('[data-recovery-action="reimport-source-file"]');
      await sleep(250);
      const afterAction = await u.getSessionState();
      const guideOpen = await b.evalJs(`document.querySelector('#save-guide-box')?.open === true`);
      await b.setFiles('#file-input', [zipFile]);
      await sleep(200);
      const t0 = Date.now();
      while (Date.now() - t0 < 20000) {
        const st = await u.getSessionState();
        if (st && !st.isLoading && st.resourceSetId && st.resourceSetId !== pre1.resourceSetId) break;
        await sleep(150);
      }
      await sleep(1000);
      const stRec = await u.getSessionState();
      const noticesAfter = await u.readNotices();
      const imgsAfter = await inspectLeftPreviewImages(b);
      recoverDetails.push({
        inputTabAfterAction: afterAction.inputTab,
        guideOpen,
        newResourceSetId: stRec.resourceSetId,
        newResourceIds: stRec.resources.map((r) => r.resourceId),
        oldResourceErrorCleared: !noticesAfter.some((n) => n.code === 'RESOURCE_NOT_FOUND' || n.code === 'RESOURCE_EXPIRED'), remainingNotices: noticesAfter.map((n) => ({ code: n.code, text: n.text.slice(0, 120), requestId: n.requestId })),
        imgsAfter: imgsAfter.map((im) => ({ src: im.src, naturalWidth: im.naturalWidth })),
      });
    }
    record('点击「重新导入原文件」切文件 Tab 并展开指引；重新上传后新 resourceId 生效、旧过期提示清除、左预览恢复', recoverDetails.every((d, idx) => d.inputTabAfterAction === 'file' && d.guideOpen && d.newResourceSetId && d.newResourceSetId !== pre1.resourceSetId && d.newResourceIds.every((id) => !pre1.resources.some((r) => r.resourceId === id)) && d.oldResourceErrorCleared && d.imgsAfter.some((im) => im.src.includes(d.newResourceIds[0]) && im.naturalWidth > 0)), recoverDetails.map((d) => ({ ...d, screenshotNote: '见前一步截图' })));
    await b1.screenshot(path.join(SHOTS, 't041-5180-recovered-after-reimport.png'));
    await b2.screenshot(path.join(SHOTS, 't041-18080-recovered-after-reimport.png'));
  } catch (err) {
    record('重启恢复流程异常中断', false, { error: String(err?.stack || err) });
  } finally {
    await b5180.close();
    await b18080.close();
  }
  return { results, report };
}

async function main() {
  fs.mkdirSync(FIXTURES, { recursive: true });
  fs.mkdirSync(SHOTS, { recursive: true });
  const fx = await startFixtureServer(ROOT);
  const report = {
    task: 'T-041',
    startedAt: new Date().toISOString(),
    fixtureBase: fx.baseUrl,
    sourceRefDotRefScanCount: 0,
    l1FileContractChecks: [],
    entries: {},
    restartRecovery: null,
    summary: { total: 0, passed: 0, failed: 0 },
  };
  try {
    // 按本次 fixture 端口重新生成样本
    execSync(`python "${path.join(ROOT, 'tests', 'e2e', 'makeFileFixtures.py')}" --port ${fx.port} --out-dir "${FIXTURES}"`, {
      cwd: ROOT,
      stdio: 'pipe',
    });
    const mhtmlInfo = await generateRealChromeMhtml(fx.baseUrl);
    report.chromeRealMhtml = mhtmlInfo;

    // sourceRef.ref 静态扫描（排除 node_modules 与 .test 全库 web/src 均查）
    const rgOut = execSync(`rg -n "sourceRef\\.ref\\b" web/src || exit 0`, { cwd: ROOT, encoding: 'utf8', shell: 'cmd.exe' });
    report.sourceRefDotRefScanCount = rgOut.trim() ? rgOut.trim().split(/\r?\n/).length : 0;

    report.l1FileContractChecks = await l1FileContractChecks(fx.baseUrl);
    console.log('L1 API-3/API-5 契约检查:', report.l1FileContractChecks.map((c) => `${c.pass ? 'PASS' : 'FAIL'} ${c.name}`).join(' | '));

    for (const origin of ORIGINS) {
      console.log(`\n=== 开始入口 ${origin} 文件导入整合场景 ===`);
      const { b, results } = await runEntryFileScenarios(origin, fx, mhtmlInfo);
      await b.close();
      report.entries[origin] = results;
      console.log(`${origin}: ${results.filter((r) => r.pass).length}/${results.length} 通过`);
      for (const r of results.filter((x) => !x.pass)) console.log(`  FAIL: ${r.id}`, JSON.stringify(r.detail).slice(0, 600));
    }

    console.log('\n=== 开始后端重启资源失效与重传恢复验证 ===');
    const zipFile = path.join(FIXTURES, 'saved-all-sample.zip');
    const rec = await runRestartRecoveryScenario(fx, zipFile);
    report.restartRecovery = rec.results;
    report.backendRestartInfo = rec.report.backendRestart || null;
    for (const r of rec.results) console.log(`${r.pass ? 'PASS' : 'FAIL'} ${r.id}`, r.pass ? '' : JSON.stringify(r.detail).slice(0, 600));
  } finally {
    fx.close();
  }

  const all = [
    { id: 'STATIC sourceRef.ref == 0', pass: report.sourceRefDotRefScanCount === 0 },
    ...report.l1FileContractChecks.map((c) => ({ id: c.name, pass: c.pass })),
    ...ORIGINS.flatMap((o) => (report.entries[o] || []).map((c) => ({ id: `${o} ${c.id}`, pass: c.pass }))),
    ...(report.restartRecovery || []).map((c) => ({ id: c.id, pass: c.pass })),
  ];
  report.summary.total = all.length;
  report.summary.passed = all.filter((c) => c.pass).length;
  report.summary.failed = all.length - report.summary.passed;
  report.finishedAt = new Date().toISOString();

  const outPath = path.join(EVID, 't041-file-integration-report.json');
  fs.writeFileSync(outPath, JSON.stringify(report, null, 2), 'utf8');
  console.log(`\nT-041 汇总: ${report.summary.passed}/${report.summary.total} 通过，报告: ${outPath}`);
  process.exit(report.summary.failed === 0 ? 0 : 1);
}

main().catch((err) => {
  console.error(err);
  process.exit(2);
});

