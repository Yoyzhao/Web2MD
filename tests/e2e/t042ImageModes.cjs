// T-042 子报告 A：图片双模式（P0-9 用例 1～8 + 防盗链 + 子批进度/重试/二次确认移除）真实整合验证。
// 用法：& 'D:\nvm\v24.24.0\node.exe' tests/e2e/t042ImageModes.cjs

const fs = require('fs');
const path = require('path');
const { launchBrowser } = require('./cdpBrowser.cjs');
const { startFixtureServer, makeUiHelpers } = require('./s6TestCommon.cjs');
const { sleep, waitForAsync, runPythonVerify, exportViaDialog } = require('./s6ExportHelpers.cjs');

const ROOT = path.resolve(__dirname, '..', '..');
const EVID = process.env.S6_EVIDENCE_DIR
  ? path.resolve(process.env.S6_EVIDENCE_DIR)
  : path.join(ROOT, 'docs', 'test', 'evidence', 'M1', 'M1-6-r1');
const SHOTS = path.join(EVID, 'screenshots');
const DL_ROOT = path.join(ROOT, 'tests', '.artifacts', 't042-dl-modes');

function collectBatchRequests(b) {
  return b
    .getNetwork((r) => r.url.includes('/api/v1/images/download') && r.method === 'POST')
    .map((r) => {
      try {
        return { status: r.status, body: JSON.parse(r.postData || '{}') };
      } catch {
        return { status: r.status, body: null };
      }
    });
}

async function waitImageBatchIdle(ui, timeoutMs = 35000) {
  return waitForAsync(
    async () => {
      const st = await ui.getSessionState();
      if (st && st.imageMode === 'local' && !st.imageDownload.running && st.imageAssets.length > 0 && st.imageAssets.every((a) => a.status === 'ready' || a.status === 'failed')) {
        return st;
      }
      return null;
    },
    timeoutMs,
    150,
    '图片批次下载进入终态',
  );
}

async function fetchImgPage(b, ui, fx, scenario) {
  await ui.submitUrl(`${fx.baseUrl}/img-page/${scenario}`, { allowPrivate: true, charset: 'auto' });
  await ui.waitUrlSettled(25000);
  // 若前端 local 模式因 prefs 或残留触发自动下载，等待其空闲
  const st0 = await ui.getSessionState();
  if (st0.imageMode !== 'online') {
    await ui.switchImageMode('online');
    await sleep(300);
  }
  return ui.getSessionState();
}

async function runFullOnOrigin(origin, fx) {
  const b = await launchBrowser();
  const ui = makeUiHelpers(b);
  const label = origin.includes('5180') ? '5180' : '18080';
  const results = [];
  const record = (id, pass, detail) => results.push({ entry: origin, id, pass: Boolean(pass), detail });
  const shot = async (name) => {
    const p = path.join(SHOTS, `t042-modes-${label}-${name}.png`);
    await b.screenshot(p);
    return path.relative(ROOT, p).replace(/\\/g, '/');
  };
  const freshDir = (name) => {
    const d = path.join(DL_ROOT, label + '-' + name);
    fs.rmSync(d, { recursive: true, force: true });
    fs.mkdirSync(d, { recursive: true });
    return d;
  };

  try {
    await ui.openFresh(origin);

    // ---------- P0-9 用例 1：默认 online 不发批量下载，图片为绝对 URL ----------
    let st = await fetchImgPage(b, ui, fx, 'basic3');
    const dlNet1 = b.getNetwork((r) => r.url.includes('/api/v1/images/download')).length;
    const imgAssets1 = st.imageAssets;
    record('P0-9-1 默认「在线链接」转换图片为绝对在线 URL 且未发起批量下载', st.imageMode === 'online' && dlNet1 === 0 && imgAssets1.length === 3 && imgAssets1.every((a) => a.sourceRef.type === 'url' && st.markdown.includes('](' + a.originalUrl + ')')), {
      imageMode: st.imageMode,
      api4Calls: dlNet1,
      imageAssetUrls: imgAssets1.map((a) => a.originalUrl),
      screenshot: await shot('p0-9-1-online-default'),
    });

    // ---------- P0-9 用例 2：切 local 下载（含无后缀 wx_fmt=jpeg → .jpg）并导出 ZIP 磁盘回读 ----------
    b.clearNetwork();
    await ui.setUrlPrivateBox(true); await b.sleep(100); await ui.switchImageMode('local');
    st = await waitImageBatchIdle(ui);
    const wxAsset = st.imageAssets.find((a) => (a.originalUrl || '').includes('wx_fmt=jpeg'));
    const localPaths2 = st.imageAssets.map((a) => a.localPath).filter(Boolean);
    record('P0-9-2 切「本地下载」后图片引用为 images/img-... 且 wx_fmt=jpeg 落盘为真实 .jpg', st.imageAssets.length === 3 && st.imageAssets.every((a) => a.status === 'ready') && localPaths2.every((p) => p.startsWith('images/img-')) && Boolean(wxAsset) && wxAsset.ext === 'jpg' && wxAsset.mimeType === 'image/jpeg' && wxAsset.localPath.endsWith('.jpg'), {
      assets: st.imageAssets.map((a) => ({ ou: a.originalUrl, st: a.status, lp: a.localPath, ext: a.ext, mime: a.mimeType })),
    });

    const dlZip2 = freshDir('p0-9-2-zip');
    const exp2 = await exportViaDialog(b, '[data-role="export-main"]', { downloadDir: dlZip2 });
    const zipPath2 = exp2.files.find((f) => f.toLowerCase().endsWith('.zip'));
    let disk2 = null;
    try {
      disk2 = runPythonVerify({ cases: [{ id: 'p0-9-2-zip', kind: 'zip', path: zipPath2 }] }, ROOT);
    } catch (e) {
      disk2 = { allPassed: false, error: String(e.message || e) };
    }
    record('P0-9-2 导出离线 ZIP 经独立 Python 磁盘回读校验（<标题>.md + images/ 全存在非空魔数通过）', Boolean(zipPath2) && disk2.allPassed === true, {
      downloadedFile: zipPath2 || exp2.files,
      toast: exp2.toast,
      diskVerify: disk2,
      screenshot: await shot('p0-9-2-zip-exported'),
    });

    if (label === '5180') {
      // 5180 核心补充：假图与手改双向切换（用例 5、8 简版）
      await fetchImgPage(b, ui, fx, 'fake');
      b.clearNetwork();
      await ui.setUrlPrivateBox(true); await b.sleep(100); await ui.switchImageMode('local');
      const stF = await waitImageBatchIdle(ui);
      const failedF = stF.imageAssets.find((a) => a.status === 'failed');
      const mdF = stF.markdown;
      record('P0-9-5（5180 复验）HTML 假图判定 NON_IMAGE_CONTENT 不落假文件且保留原链接', Boolean(failedF) && failedF.errorCode === 'NON_IMAGE_CONTENT' && mdF.includes('fake.png'), {
        failedCode: failedF?.errorCode,
        screenshot: await shot('p0-9-5-fake-5180'),
      });
      await fetchImgPage(b, ui, fx, 'basic3');
      await ui.setUrlPrivateBox(true); await b.sleep(100); await ui.switchImageMode('local');
      await waitImageBatchIdle(ui);
      const handTxt = '\n\n用户手改标记句5180：模式切换后必须逐字保留ABC';
      const { userEditMarkdownAppend } = require('./s6ExportHelpers.cjs');
      await userEditMarkdownAppend(b, handTxt);
      await ui.switchImageMode('online');
      await sleep(600);
      const stO = await ui.getSessionState();
      record('P0-9-8（5180 复验）切回在线还原 URL 且手改文字逐字不变', !stO.markdown.includes('](images/') && stO.markdown.includes(handTxt.trim()), {
        imageMode: stO.imageMode,
        hasHandEdit: stO.markdown.includes(handTxt.trim()),
      });
      record('5180 运行无未捕获 JS 异常', b.pageErrors.filter((e) => !/ResizeObserver/i.test(e)).length === 0, { pageErrors: b.pageErrors });
      return results;
    }

    // ================= 以下为 18080 完整 P0-9 场景 =================

    // ---------- P0-9 用例 3：5 处同 URL 去重 + 同名不同 URL 不覆盖 ----------
    await fetchImgPage(b, ui, fx, 'dedupe');
    b.clearNetwork();
    await ui.setUrlPrivateBox(true); await b.sleep(100); await ui.switchImageMode('local');
    st = await waitImageBatchIdle(ui);
    const batches3 = collectBatchRequests(b);
    const allUrlsSent = batches3.flatMap((x) => (x.body?.items || []).map((it) => it.url).filter(Boolean));
    const samePicCount = allUrlsSent.filter((u) => u.endsWith('/img/pic1.png')).length;
    const localPaths3 = st.imageAssets.map((a) => a.localPath);
    const allLpUnique = new Set(localPaths3).size === localPaths3.length && st.imageAssets.every((a) => a.status === 'ready');
    const mdLpCounts = {};
    for (const m of st.markdown.matchAll(/!\[[^\]]*\]\((images\/[^)\s]+)\)/g)) mdLpCounts[m[1]] = (mdLpCounts[m[1]] || 0) + 1;
    const maxLpRepeat = Math.max(...Object.values(mdLpCounts));
    record('P0-9-3 5 处同 URL 只下载一次共享 localPath，同名不同 URL 落盘文件名不同不覆盖', st.imageAssets.length === 3 && allLpUnique && samePicCount === 1 && maxLpRepeat === 5, {
      assetCount: st.imageAssets.length,
      allLocalPathsUnique: allLpUnique,
      pic1SubmittedCount: samePicCount,
      localPathOccurrences: mdLpCounts,
      screenshot: await shot('p0-9-3-dedupe'),
    });

    // ---------- P0-9 用例 4：data:image 内嵌图零外网请求落盘 ----------
    await fetchImgPage(b, ui, fx, 'data-img');
    b.clearNetwork();
    await ui.setUrlPrivateBox(true); await b.sleep(100); await ui.switchImageMode('local');
    st = await waitImageBatchIdle(ui);
    const batches4 = collectBatchRequests(b);
    const items4 = batches4.flatMap((x) => x.body?.items || []);
    record('P0-9-4 data:image 内嵌图以 sourceType=data 零外网请求落盘为 images/...', st.imageAssets.length === 1 && st.imageAssets[0].status === 'ready' && items4.length === 1 && items4[0].sourceType === 'data' && typeof items4[0].dataUri === 'string' && items4[0].dataUri.startsWith('data:image/png;base64,') && st.markdown.includes('![') && st.markdown.includes('images/img-') && !st.markdown.includes('data:image/png'), {
      submittedSourceTypes: items4.map((i) => i.sourceType),
      localPath: st.imageAssets[0].localPath,
      screenshot: await shot('p0-9-4-data-zero-external'),
    });

    // ---------- P0-9 用例 5：HTML 假图 NON_IMAGE_CONTENT 保留原链接 + 失败明细可见 ----------
    await fetchImgPage(b, ui, fx, 'fake');
    b.clearNetwork();
    await ui.setUrlPrivateBox(true); await b.sleep(100); await ui.switchImageMode('local');
    st = await waitImageBatchIdle(ui);
    const failedFake = st.imageAssets.find((a) => a.status === 'failed');
    const readyFake = st.imageAssets.find((a) => a.status === 'ready');
    const mdFakeCount = (st.markdown.match(/!\[[^\]]*\]\(images\//g) || []).length;
    await b.click('[data-role="open-image-details"]');
    await b.waitFor('Boolean(document.querySelector(\'[data-testid="image-failure-panel"]\'))', 5000);
    const summaryText5 = await b.evalJs(`document.querySelector('[data-testid="image-failure-summary"]')?.innerText || ''`);
    const errMsg5 = await b.evalJs(`Array.from(document.querySelectorAll('[data-testid="image-error-message"]')).map(el => el.textContent)`);
    const fullUrlAttr5 = await b.evalJs(`document.querySelector('[data-role="copy-image-url"]')?.getAttribute('data-full-url') || ''`);
    const shot5 = await shot('p0-9-5-fake-detail-panel');
    await b.click('[data-testid="image-failure-panel"] [aria-label="关闭图片明细"]');
    await sleep(200);
    record('P0-9-5 HTML 假图判 NON_IMAGE_CONTENT、不落盘文件、Markdown 保留原 URL 且失败明细可见', (Boolean(failedFake) && failedFake.errorCode === 'NON_IMAGE_CONTENT' && failedFake.localPath === null && Boolean(readyFake) && mdFakeCount === 1 && st.markdown.includes('fake.png') && summaryText5.includes('成功 1 张') && summaryText5.includes('失败 1 张') && errMsg5.length === 1 && fullUrlAttr5.includes('fake.png')), {
      failedAsset: failedFake,
      errMsg5,
      summaryText5,
      mdFakeCount,
      screenshot: shot5,
    });

    // ---------- P0-9 用例 6：内网图关闭开关被拒，开启内网开关重试成功，file:// 仍拒 ----------
    await fetchImgPage(b, ui, fx, 'internal');
    await ui.setUrlPrivateBox(false);
    b.clearNetwork(); await b.sleep(100); await ui.switchImageMode('local');
    st = await waitImageBatchIdle(ui);
    const ssrfFailedAll = st.imageAssets.length === 2 && st.imageAssets.every((a) => a.status === 'failed' && a.errorCode === 'SSRF_BLOCKED');
    // 显式开启内网开关后点「重试失败项」
    await ui.setUrlPrivateBox(true);
    await b.click('[data-role="open-image-details"]');
    await b.waitFor('Boolean(document.querySelector(\'[data-testid="image-failure-panel"]\'))', 5000);
    b.clearNetwork();
    await b.click('[data-role="retry-failed-images"]');
    st = await waitImageBatchIdle(ui);
    const batches6 = collectBatchRequests(b);
    const lastBatch6 = batches6[batches6.length - 1]?.body || {};
    await b.click('[data-testid="image-failure-panel"] [aria-label="关闭图片明细"]').catch(() => {});
    const fileProtoRej = await b.evalJs(`(async () => {
      const r = await fetch('/api/v1/images/download', { method: 'POST', headers: {'Content-Type': 'application/json'}, body: JSON.stringify({ items: [{ clientKey: 'file-probe', sourceType: 'url', url: 'file:///C:/secret.png' }] }) });
      return { status: r.status, code: (await r.json()).error?.code };
    })()`);
    // 确认后端进程在异常输入后仍可正常响应健康检查
    const healthAfter6 = await b.evalJs(`fetch('/api/v1/health').then(r => r.status)`);
    record('P0-9-6 内网图关闭开关按 SSRF_BLOCKED 拦截保留在线；开启内网开关重试后落盘；file:// 恒拒且服务稳定', ssrfFailedAll && st.imageAssets.every((a) => a.status === 'ready') && st.markdown.split('images/img-').length - 1 === 2 && lastBatch6.allowPrivate === true && (lastBatch6.items || []).length === 2 && fileProtoRej.status !== 200 && healthAfter6 === 200, {
      beforeRetryAllSsrfFailed: ssrfFailedAll,
      retryAllowPrivate: lastBatch6.allowPrivate,
      retryItemsCount: (lastBatch6.items || []).length,
      afterRetryStatuses: st.imageAssets.map((a) => a.status),
      fileSchemeRejected: fileProtoRej,
      healthAfter: healthAfter6,
      screenshot: await shot('p0-9-6-internal-retry'),
    });

    // ---------- P0-9 用例 7a：下载中取消（10 快 10 慢）保留已完成部分 + 固定文案 + 立即导出 ZIP 零死链 ----------
    await fetchImgPage(b, ui, fx, 'cancel20');
    b.clearNetwork();
    await ui.setUrlPrivateBox(true); await b.sleep(100); await ui.switchImageMode('local');
    // 等第 1 子批 10 项 ready 且第 2 子批仍在下载
    await waitForAsync(async () => {
      const s = await ui.getSessionState();
      const ready = s.imageAssets.filter((a) => a.status === 'ready').length;
      return ready >= 10 && s.imageDownload.running ? true : null;
    }, 20000, 60, '第 1 子批完成且第 2 子批下载中');
    const progressCapsuleText = await b.evalJs(`document.querySelector('[data-testid="image-download-progress"]')?.innerText || ''`);
    await b.click('[data-role="cancel-image-download"]');
    await sleep(500);
    st = await ui.getSessionState();
    const readyCountAfterCancel = st.imageAssets.filter((a) => a.status === 'ready').length;
    const cancelBarText = await b.evalJs(`document.querySelector('[data-testid="image-cancel-bar"]')?.innerText || document.querySelector('.w2m-notice-stack')?.innerText || ''`);
    const exactCancelRegex = new RegExp(`已取消：成功 ${readyCountAfterCancel} 项已引用本地文件，其余保留在线链接，可点重试继续`);
    const mdLocalRefsCount7 = (st.markdown.match(/!\[[^\]]*\]\(images\//g) || []).length;
    const mdOnlineLeft7 = (st.markdown.match(/!\[[^\]]*\]\(http/g) || []).length;
    const cancelBatches = collectBatchRequests(b);
    const maxSubBatchItems = Math.max(...cancelBatches.map((x) => x.body?.items?.length || 0));
    const shot7 = await shot('p0-9-7-cancelled-partial-ready');

    const dlZip7 = freshDir('p0-9-7-cancel-zip');
    // 导出 ZIP：local 且 running=false，直接走主按钮
    const exp7 = await exportViaDialog(b, '[data-role="export-main"]', { downloadDir: dlZip7 });
    const zipPath7 = exp7.files.find((f) => f.toLowerCase().endsWith('.zip'));
    let disk7 = null;
    try {
      disk7 = runPythonVerify({ cases: [{ id: 'p0-9-7-zip', kind: 'zip', path: zipPath7 }] }, ROOT);
    } catch (e) {
      disk7 = { allPassed: false, error: String(e.message || e) };
    }
    const tenSlowOnlinePresent = st.markdown.includes('images/') && st.imageAssets.filter((a) => a.status !== 'ready').every((a) => st.markdown.includes(a.originalUrl));
    record('P0-9-7 下载中点击取消：固定文案且 X=ready 数、只有 ready 写 images/、立即导出 ZIP 零本地死链且子批 ≤10 项', readyCountAfterCancel === 10 && exactCancelRegex.test(cancelBarText.replace(/\s+/g, ' ')) && mdLocalRefsCount7 === 10 && mdOnlineLeft7 === 11 && tenSlowOnlinePresent && Boolean(zipPath7) && disk7.allPassed === true && maxSubBatchItems <= 10 && cancelBatches.length >= 2, {
      readyCount: readyCountAfterCancel,
      cancelBarText: cancelBarText.replace(/\s+/g, ' ').slice(0, 160),
      mdLocalRefsCount: mdLocalRefsCount7,
      mdOnlineLeftCount: mdOnlineLeft7,
      progressCapsuleText,
      subBatchCountObserved: cancelBatches.length,
      maxSubBatchItems,
      diskVerify: disk7,
      screenshot: shot7,
    });

    // ---------- P0-9 附加：防盗链 403 自动 Referer 重试成功与持续 403 失败 ----------
    await fetchImgPage(b, ui, fx, 'hotlink');
    await ui.setUrlPrivateBox(true);
    b.clearNetwork();
    await ui.setUrlPrivateBox(true); await b.sleep(100); await ui.switchImageMode('local');
    st = await waitImageBatchIdle(ui, 40000);
    const hotOk = st.imageAssets.find((a) => (a.originalUrl || '').endsWith('/img/hotlink'));
    const hot403 = st.imageAssets.find((a) => (a.originalUrl || '').endsWith('/img/hotlink403'));
    record('防盗链图片首次 403 自动带 Referer 重试成功；持续 403 记 UPSTREAM_HTTP_ERROR 并保留在线 URL', Boolean(hotOk) && hotOk.status === 'ready' && Boolean(hot403) && hot403.status === 'failed' && hot403.errorCode === 'UPSTREAM_HTTP_ERROR' && st.markdown.includes('/img/hotlink403'), {
      hotlinkStatus: hotOk?.status,
      hotlinkExt: hotOk?.ext,
      hot403Status: hot403?.status,
      hot403Code: hot403?.errorCode,
      screenshot: await shot('hotlink-referer-retry'),
    });

    // ---------- P0-9 附加：10 张中 3 张失败 → 重试只提交失败子集；二次确认移除失败引用 ----------
    await fx.setControl({ 'retry-flaky': 'fail' });
    await fetchImgPage(b, ui, fx, 'partial3');
    b.clearNetwork();
    await ui.setUrlPrivateBox(true); await b.sleep(100); await ui.switchImageMode('local');
    st = await waitImageBatchIdle(ui, 40000);
    const failedIdsBefore = st.imageAssets.filter((a) => a.status === 'failed').map((a) => a.imageId);
    await fx.setControl({ 'retry-flaky': 'ok' });
    await b.click('[data-role="open-image-details"]');
    await b.waitFor('Boolean(document.querySelector(\'[data-testid="image-failure-panel"]\'))', 5000);
    b.clearNetwork();
    await b.click('[data-role="retry-failed-images"]');
    st = await waitImageBatchIdle(ui, 40000);
    const retryBatches = collectBatchRequests(b);
    const retryItemsSent = retryBatches.flatMap((x) => x.body?.items || []);
    const onlyFailedRetried = retryItemsSent.length === 3 && retryItemsSent.every((it) => failedIdsBefore.includes(it.clientKey)) && st.imageAssets.every((a) => a.status === 'ready');
    await b.click('[data-testid="image-failure-panel"] [aria-label="关闭图片明细"]').catch(() => {});
    await sleep(200);

    record('图片「重试失败项」仅提交失败子集（3 张，不重下已 ready 的 7 张），重试后全部成功', onlyFailedRetried && failedIdsBefore.length === 3, {
      retriedItemCount: retryItemsSent.length,
      expectedRetryCount: 3,
      retriedOnlyFailed: onlyFailedRetried,
    });

    // 二次确认移除失败图片（用未缓存过的全新失败 URL 避免后端 URL 缓存复用）
    await fx.setControl({ 'retry-flaky': 'fail' });
    await fetchImgPage(b, ui, fx, 'remove-test');
    await ui.setUrlPrivateBox(true);
    await b.sleep(80);
    await ui.switchImageMode('local');
    st = await waitImageBatchIdle(ui, 40000);
    const mdBeforeRemove = st.markdown;
    const failedCountBeforeRm = st.imageAssets.filter((a) => a.status === 'failed').length;
    await b.click('[data-role="open-image-details"]');
    await b.waitFor('Boolean(document.querySelector(\'[data-testid="image-failure-panel"]\'))', 5000);
    await b.click('[data-role="request-remove-failed"]');
    await b.waitFor('Boolean(document.querySelector(\'[data-testid="remove-confirm-box"]\'))', 5000);
    const mdAtConfirmBox = (await ui.getSessionState()).markdown;
    await b.click('[data-role="confirm-remove-failed"]');
    await sleep(400);
    const stAfterRemove = await ui.getSessionState();
    const removedNoticeText = await b.evalJs(`document.querySelector('[data-testid="removed-images-notice"]')?.innerText || ''`);
    const failedUrlsAfterRemove = stAfterRemove.imageAssets.filter((a) => a.status === 'failed').map((a) => a.originalUrl);
    const failedTokensGone = failedUrlsAfterRemove.every((u) => !stAfterRemove.markdown.includes('](' + u + ')')) && !stAfterRemove.markdown.includes('fake.png?rm=');
    await shot('p0-9-remove-failed-confirmed');
    await b.click('[data-testid="image-failure-panel"] [aria-label="关闭图片明细"]').catch(() => {});
    record('移除失败图片先弹二次确认（确认前不改 Markdown）、确认后才移除全部失败引用并提示移除数量', failedCountBeforeRm === 2 && mdAtConfirmBox === mdBeforeRemove && failedTokensGone && removedNoticeText.includes('2'), {
      failedCountBeforeRemove: failedCountBeforeRm,
      unchangedBeforeConfirm: mdAtConfirmBox === mdBeforeRemove,
      failedTokensGone,
      removedNoticeText,
    });

    // ---------- P0-9 用例 8：双向切换保手改、代码块字符串不动、右预览正常 ----------
    await fetchImgPage(b, ui, fx, 'basic3');
    await ui.setUrlPrivateBox(true); await b.sleep(100); await ui.switchImageMode('local');
    st = await waitImageBatchIdle(ui);
    const { userEditMarkdownAppend } = require('./s6ExportHelpers.cjs');
    const handSentence = '用户手改标记句：这句话必须在模式切换后逐字保留XYZ987';
    await userEditMarkdownAppend(b, `\n\n${handSentence}`);
    await sleep(300);
    const stDirty = await ui.getSessionState();
    // 查看渲染预览
    await b.click('[data-right-tab="preview"]');
    await sleep(1200);
    const rightImgsLocal = await b.evalInIframe('[data-testid="right-preview-iframe"]', `Array.from(document.querySelectorAll('img')).map(im => ({ src: im.getAttribute('src') || '', nw: im.naturalWidth, complete: im.complete }))`);
    const localSrcMd = (await ui.getSessionState()).markdown;
    const shotLocalPrev = await shot('p0-9-8-right-preview-local');
    // 切回 online
    await ui.switchImageMode('online');
    await sleep(800);
    const stOnline8 = await ui.getSessionState();
    // 再切回 local
    await ui.setUrlPrivateBox(true); await b.sleep(100); await ui.switchImageMode('local');
    await sleep(800);
    const stLocal8b = await ui.getSessionState();
    await b.click('[data-right-tab="markdown"]').catch(() => {});

    record('P0-9-8 local 渲染预览正常且源码保持 images/，切回 online 还原原 URL 且手改文字与代码块字符串逐字不变', stDirty.isDirty === true && localSrcMd.includes('images/img-') && rightImgsLocal.length >= 3 && rightImgsLocal.every((im) => im.nw > 0) && !stOnline8.markdown.includes('](images/') && stOnline8.markdown.includes(handSentence) && stOnline8.markdown.includes('![](https://example.com/in-code.png)') && stLocal8b.markdown.includes('images/img-') && stLocal8b.markdown.includes(handSentence), {
      isDirtyAfterEdit: stDirty.isDirty,
      rightImgsLocal,
      onlineHasLocalRefs: stOnline8.markdown.includes('](images/'),
      handPreservedOnline: stOnline8.markdown.includes(handSentence),
      codeBlockStringPreserved: stOnline8.markdown.includes('![](https://example.com/in-code.png)'),
      handPreservedBackLocal: stLocal8b.markdown.includes(handSentence),
      screenshot: shotLocalPrev,
    });

    record('18080 运行无未捕获页面 JS 异常', b.pageErrors.filter((e) => !/ResizeObserver loop/i.test(e)).length === 0, { pageErrors: b.pageErrors });
  } catch (err) {
    record('T042-MODES 异常中断', false, { error: String(err?.stack || err), screenshot: await shot('exception').catch(() => '') });
  } finally {
    await b.close();
  }
  return results;
}

async function main() {

  // 生成 32x32 真实 JPEG（避免 1x1 像素被流水线追踪像素规则过滤）
  const { launchBrowser: launchTmp } = require('./cdpBrowser.cjs');
  const tb = await launchTmp();
  try {
    await tb.navigate('about:blank');
    const dataUrl = await tb.evalJs(`(() => { const c = document.createElement('canvas'); c.width=32; c.height=32; const ctx=c.getContext('2d'); ctx.fillStyle='#d97706'; ctx.fillRect(0,0,32,32); ctx.fillStyle='#1d4ed8'; ctx.fillRect(4,4,24,24); return c.toDataURL('image/jpeg', 0.92); })()`);
    const b64 = dataUrl.split(',')[1];
    fs.mkdirSync(path.join(ROOT, 'tests', '.artifacts'), { recursive: true });
    fs.writeFileSync(path.join(ROOT, 'tests', '.artifacts', 'wx-photo.jpg'), Buffer.from(b64, 'base64'));
  } finally { await tb.close(); }
  const fx = await startFixtureServer(ROOT);
  const report = {
    task: 'T-042-image-modes',
    startedAt: new Date().toISOString(),
    entries: {},
    summary: { total: 0, passed: 0, failed: 0 },
  };
  try {
    for (const origin of ['http://127.0.0.1:18080', 'http://127.0.0.1:5180']) {
      console.log(`\n=== P0-9 图片双模式整合验证入口 ${origin} ===`);
      report.entries[origin] = await runFullOnOrigin(origin, fx);
      const arr = report.entries[origin];
      console.log(`${origin}: ${arr.filter((r) => r.pass).length}/${arr.length} 通过`);
      for (const r of arr.filter((x) => !x.pass)) console.log(`  FAIL: ${r.id}`, JSON.stringify(r.detail, null, 1).slice(0, 1200));
    }
  } finally {
    fx.close();
  }
  const all = [...report.entries['http://127.0.0.1:18080'], ...report.entries['http://127.0.0.1:5180']];
  report.summary = { total: all.length, passed: all.filter((x) => x.pass).length, failed: all.filter((x) => !x.pass).length };
  report.finishedAt = new Date().toISOString();
  const out = path.join(EVID, 't042-image-modes-report.json');
  fs.writeFileSync(out, JSON.stringify(report, null, 2), 'utf8');
  console.log(`\nP0-9 汇总: ${report.summary.passed}/${report.summary.total} 通过，报告: ${out}`);
  process.exit(report.summary.failed === 0 ? 0 : 1);
}

main().catch((err) => {
  console.error(err);
  process.exit(2);
});
