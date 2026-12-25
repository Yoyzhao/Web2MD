(async () => {
  const sleep = (ms) => new Promise(r => setTimeout(r, ms));
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  const P = window.ProtoApp;
  const S = P.state;
  const SS = P.session;
  const report = { states: [], lifecycle: {}, extras: {}, notes: [] };

  function collectBooleans(obj) {
    const out = [];
    function walk(o, prefix) {
      Object.keys(o).forEach(k => {
        const v = o[k];
        const p = prefix ? prefix + '.' + k : k;
        if (typeof v === 'boolean') out.push({ path: p, value: v });
        else if (Array.isArray(v)) v.forEach((item, idx) => { if (typeof item === 'boolean') out.push({ path: p + '[' + idx + ']', value: item }); else if (item && typeof item === 'object') walk(item, p + '[' + idx + ']'); });
        else if (v && typeof v === 'object') walk(v, p);
      });
    }
    walk(obj, '');
    return out;
  }

  const snap = () => ({
    includeSelector: S.includeSelector,
    includeTargetUid: S.includeTargetUid,
    pickedExcludeStack: S.pickedExcludeStack.slice(),
    customCssSelectors: S.customCssSelectors.slice(),
    isDirty: S.isDirty,
    md: $('#md-editor').value,
    manualBackup: SS.manualBackupText,
  });
  const eqSnapFields = (a, b) => a.includeSelector === b.includeSelector &&
    a.includeTargetUid === b.includeTargetUid &&
    JSON.stringify(a.pickedExcludeStack) === JSON.stringify(b.pickedExcludeStack) &&
    JSON.stringify(a.customCssSelectors) === JSON.stringify(b.customCssSelectors);

  // 用真实点选捕获层点选指定 iframe 选择器元素
  async function pickElementBySelector(innerSel, subMode) {
    document.querySelector('[data-point-mode="' + subMode + '"]').click();
    const f = $('#left-preview-iframe');
    for (let i = 0; i < 20 && !(f.getAttribute('sandbox') === 'allow-same-origin' && f.contentDocument && f.contentDocument.querySelector(innerSel)); i++) {
      await sleep(50);
    }
    if (!(f.contentDocument && f.contentDocument.querySelector(innerSel))) return false;
    const el = f.contentDocument.querySelector(innerSel);
    try { el.scrollIntoView({ block: 'start' }); } catch (e) {}
    await sleep(40);
    const fr = f.getBoundingClientRect();
    const r = el.getBoundingClientRect();
    const vw = f.contentDocument.documentElement.clientWidth || fr.width;
    const vh = f.contentDocument.documentElement.clientHeight || fr.height;
    const localX = Math.min(Math.max(8, r.left + 10), vw - 8);
    const localY = Math.min(Math.max(4, r.top + 4), vh - 8);
    $('#pick-catcher').dispatchEvent(new MouseEvent('mousemove', { bubbles: true, clientX: fr.left + localX, clientY: fr.top + localY }));
    await sleep(40);
    $('#pick-catcher').dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
    await sleep(40);
    return true;
  }

  // ============ A. 12 类状态逐一通过真实切换器按钮触发 ============
  $('#btn-state-lab').click();
  const labOpenedByClick = !$('#state-lab-panel').hidden && $('#btn-state-lab').getAttribute('aria-expanded') === 'true';

  const stateKeys = P.STATES_12.map(s => s.key);

  for (const key of stateKeys) {
    const btn = $('#state-lab-panel [data-state-key="' + key + '"]');
    if (btn) btn.click();
    else P.applyStateDemo(key);
    await sleep(key === 'point-selecting' ? 320 : 90);
    const c = {};
    c.activatedKeyMatches = SS.activeStateDemo === key;
    c.switcherButtonAriaPressedTrue = !!btn && btn.getAttribute('aria-pressed') === 'true';
    c.noHorizontalOverflow1440 = document.documentElement.scrollWidth <= window.innerWidth;
    c.noForbiddenSandboxLiteralInDom = !document.documentElement.innerHTML.includes('allow-' + 'scripts');
    c.allIframesNeverAllowScripts = $$('iframe').every(fr => !(fr.getAttribute('sandbox') || '').includes('allow-' + 'scripts'));
    c.switcherMarkedNotDeliveredIn5C = $('#state-lab').innerText.includes('5C 不交付');

    if (key === 'empty') {
      c.initialNotLoaded = S.contentLoaded === false;
      c.welcomeGalleryShown4Cards = !$('#welcome-view').hidden && $$('.showcase-card').length === 4;
      c.compareHiddenNoErrorFrame = $('#compare-view').hidden === true;
      c.noErrorAlertInEmpty = $$('#notice-stack .alert-error').length === 0;
      c.threeInputTabsPresent = $$('button[data-input-tab]').length === 3;
      $('[data-sample="code-table"]').click();
      await sleep(60);
      c.recoverViaSampleClickLoads = S.contentLoaded === true && $('#md-editor').value.length > 100;
    } else if (key === 'loading') {
      c.loadingFlagTrue = S.isLoading === true;
      c.mainBtnIsCancelAndClickable = $('#btn-parse-url').textContent.includes('取消抓取') && !$('#btn-parse-url').disabled;
      c.statusLineLoadingText = $('#url-status-line').textContent.includes('正在安全抓取网页');
      c.explicitUpdatingTextStripVisible = !$('#updating-strip').hidden && $('#updating-strip').innerText.includes('更新中') && $('#updating-strip').innerText.includes('上一次成功');
      c.leftUpdatingVeilShown = !$('#left-updating-veil').hidden && $('#left-updating-veil').innerText.includes('更新中');
      const mdBefore = $('#md-editor').value;
      c.lastResultMarkdownRetained = mdBefore.length > 100;
      c.leftIframeHeightAtLeast60 = $('#left-preview-iframe').getBoundingClientRect().height >= 60;
      $('#btn-parse-url').click();
      await sleep(60);
      c.clickCancelRestoresButtonAndKeepsResult = S.isLoading === false && $('#btn-parse-url').textContent.includes('解析并转换') && $('#md-editor').value === mdBefore && $('#updating-strip').hidden === true;
    } else if (key === 'success-warning') {
      c.resultShownNormally = S.contentLoaded === true && $('#md-editor').value.length > 100;
      const wNonUtf = $$('#notice-stack .alert-warning[data-code="NON_UTF8_CONVERTED"]');
      const wMeta = $$('#notice-stack .alert-warning[data-code="META_CHARSET_MISMATCH"]');
      c.bothWarningCodesShown = wNonUtf.length === 1 && wMeta.length === 1;
      c.sameCodeDedupedAndCounted = wNonUtf.length === 1 && wNonUtf[0].innerText.includes('已合并 2 次');
      c.warningSummaryBarPresent = !!$('[data-role="warning-summary"]');
      const summaryBtn = $('.warning-summary-bar .summary-expand-btn');
      if (summaryBtn) summaryBtn.click();
      await sleep(20);
      c.expandDetailsWorks = $$('#notice-stack .alert-detail').length > 0 && $$('#notice-stack .alert-detail').every(d => !d.hidden);
      if (summaryBtn) summaryBtn.click();
      const beforeClose = $$('#notice-stack .alert-warning').length;
      wMeta[0].querySelector('.close-x').click();
      await sleep(20);
      c.dismissByCloseXWorks = $$('#notice-stack .alert-warning').length === beforeClose - 1;
      c.warningHasNoAutoDismissTimer = SS._noticeTimers.get('fetch:META_CHARSET_MISMATCH') === undefined;
    } else if (key === 'error') {
      c.lastLeftRightResultsKept = S.contentLoaded === true && !$('#compare-view').hidden && $('#md-editor').value.length > 100;
      const err = $('#notice-stack .alert-error[data-code="UPSTREAM_HTTP_ERROR"]');
      c.errorAlertRoleAndCode = !!err && err.getAttribute('role') === 'alert';
      c.requestIdPresentAndMatchesDataset = !!err && !!err.dataset.requestId && err.dataset.requestId.length === 32 && err.innerText.includes(err.dataset.requestId);
      c.hasCopySummaryAndSwitchToFileButtons = !!err && !!err.querySelector('.alert-copy-btn') && Array.from(err.querySelectorAll('button')).some(b => b.textContent === '改用网页文件导入');
      c.errorNoticeNoAutoTimer = SS._noticeTimers.get('http:UPSTREAM_HTTP_ERROR') === undefined;
      if (err) err.querySelector('.alert-copy-btn').click();
      await sleep(30);
      c.copySummaryRunsWithoutError = !$('#proto-toast').hidden;
      const mdBeforeErrRetry = $('#md-editor').value;
      $('#url-input').value = 'https://example.com/recover-after-error';
      $('#btn-parse-url').click();
      await sleep(1300);
      c.retryValidUrlRecoversWithNewResult = S.contentLoaded === true && $('#md-editor').value.length > 100 && $('#md-editor').value !== mdBeforeErrRetry;
    } else if (key === 'dirty-conflict') {
      c.isDirtyTrueAndBadgeShown = S.isDirty === true && !$('#dirty-badge').hidden;
      c.dirtyModalOpen = !$('#modal-dirty').hidden;
      c.pendingPointDraftStoredOnlyInMemory = !!SS.pendingPointDraft && JSON.stringify(SS.pendingPointDraft.pickedExcludeStack) === JSON.stringify(['.promo-card']) &&
        Object.keys(SS.pendingPointDraft).sort().join(',') === 'includeSelector,includeTargetUid,pickedExcludeStack';
      c.effectiveSelectorsUnchangedBeforeConfirm = S.pickedExcludeStack.length === 0;
      c.manualMarkdownUntouched = $('#md-editor').value.includes('手动批注：这段业务备注必须保留');
      c.pendingHintShownInModalAndBanner = !$('#dirty-pending-point-note').hidden && $('#dirty-pending-point-note').innerText.includes('待确认后应用，取消保持原样') &&
        !$('#point-draft-banner').hidden && $('#point-draft-banner').innerText.includes('待确认后应用，取消保持原样');
      $('[data-close-modal="modal-dirty"]').click();
      await sleep(20);
      c.cancelKeepsDirtyAndManualTextAndClearsDraft = $('#modal-dirty').hidden && S.isDirty === true && $('#md-editor').value.includes('手动批注') &&
        S.pickedExcludeStack.length === 0 && SS.pendingPointDraft === null;
    } else if (key === 'resource-expired') {
      c.resourceExpiredFlagAndInlineBar = SS.resourceExpired === true && !$('#resource-expired-bar').hidden;
      c.previewUsesExpiredPlaceholderNotBrokenImg = $('#left-preview-iframe').srcdoc.includes('data-expired-placeholder') && $('#left-preview-iframe').srcdoc.includes('图片缓存已过期');
      c.markdownHasNoFailedLocalPathDeadLink = $('#md-editor').value.includes('images/img-01.png') && !$('#md-editor').value.includes('images/img-03.png') && $('#md-editor').value.includes('mmbiz.qpic.cn');
      const expNotice = $('#notice-stack .alert-warning[data-code="RESOURCE_EXPIRED"]');
      c.expiredNoticeHasReimportButton = !!expNotice && !!expNotice.querySelector('button[data-recovery-action="reimport-source-file"]');
      if (expNotice) expNotice.querySelector('button[data-recovery-action="reimport-source-file"]').click();
      await sleep(100);
      c.recoverReimportRestoresPreviewAndClearsNotice = SS.resourceExpired === false && $('#resource-expired-bar').hidden === true &&
        !$('#left-preview-iframe').srcdoc.includes('data-expired-placeholder') && !$('#notice-stack [data-code="RESOURCE_EXPIRED"]') && S.contentLoaded === true;
    } else if (key === 'backend-offline') {
      c.offlineBadgeDotBannerAndErrorNotice = S.backendOnline === false && $('#health-badge').classList.contains('is-offline') && !$('#offline-banner').hidden && !!$('#notice-stack .alert-error');
      document.querySelector('[data-image-mode="local"]').click();
      await sleep(30);
      c.localImageBlockedAndStaysOnline = S.imageMode === 'online' && $('#notice-stack').innerText.includes('需要后端在线');
      P.switchInputTab('paste');
      $('#paste-input').value = '<article><h1>离线正文标题</h1><p>后端离线时纯前端粘贴转换仍可用。</p></article>';
      $('#btn-parse-paste').click();
      await sleep(60);
      c.pasteHtmlConvertsWhileOffline = $('#modal-plain-text').hidden && $('#md-editor').value.length > 50 && S.isDirty === false;
      const recheckBtn = $('#notice-stack button[data-recovery-action="recheck-health"]');
      if (recheckBtn) recheckBtn.click();
      await sleep(30);
      c.recheckRestoresOnline = S.backendOnline === true && $('#offline-banner').hidden && !$('#health-badge').classList.contains('is-offline');
    } else if (key === 'image-downloading') {
      c.localModeAndDlActive = S.imageMode === 'local' && SS.dlActive === true;
      c.progressCapsuleShowsDownloadingXYAndCancel = !$('#dl-status-pill').hidden && /正在下载 \d+\/10/.test($('#dl-status-text').textContent) && !$('#btn-dl-cancel-inline').hidden;
      c.readyMappedLocalAndUnreadyOnline = $('#md-editor').value.includes('images/img-01.png');
      const doneBeforeCancel = SS.dlDone;
      $('#btn-dl-cancel-inline').click();
      await sleep(60);
      const cancelText = $('#notice-stack').innerText;
      c.cancelStopsAndShowsExactContractText = SS.dlActive === false && new RegExp('已取消：成功 \\d+ 项已引用本地文件，其余保留在线链接，可点重试继续').test(cancelText) && doneBeforeCancel === SS.dlDone;
    } else if (key === 'image-partial-fail') {
      c.idleWithAmberFailurePill = S.imageMode === 'local' && SS.dlActive === false && !$('#dl-status-pill').hidden && $('#dl-status-pill').classList.contains('has-failed') && $('#dl-status-text').textContent.includes('3 项失败');
      c.failNoticeWithDetailAndRetryButtons = $('#notice-stack').innerText.includes('3 张图片下载未成功') && !!$('#notice-stack button[data-ui-action="open-failures"]') && !!$('#notice-stack button[data-ui-action="retry-failures"]');
      c.readyLocalAndFailedOnlineZeroDeadPath = $('#md-editor').value.includes('images/img-01.png') && $('#md-editor').value.includes('images/img-02.png') &&
        !$('#md-editor').value.includes('images/img-03.png') && $('#md-editor').value.includes('mmbiz.qpic.cn');
      const openDetailBtn = $('#notice-stack button[data-ui-action="open-failures"]');
      if (openDetailBtn) openDetailBtn.click();
      await sleep(40);
      c.failureDialogShows3FailedRows = !$('#modal-failures').hidden && $$('#fail-tbody tr').length === 3 && $('#btn-retry-failures').disabled === false;
      $('[data-close-modal="modal-failures"]').click();
    } else if (key === 'smart-fallback') {
      const n = $('#notice-stack .alert-warning[data-code="SMART_FALLBACK"]');
      c.fallbackWarningTextExact = !!n && n.innerText.includes('未识别到明确单一正文，已按全文去噪转换');
      c.actionIsViewOriginalButton = !!n && n.dataset.action === 'view-original' && !!n.querySelector('button[data-action="view-original"]');
      c.resultNotBlocked = $('#md-editor').value.length > 100;
      if (n) n.querySelector('button[data-action="view-original"]').click();
      await sleep(50);
      c.viewOriginalActionShowsFullPage = S.onlyInScope === false && S.markRemoved === true && $('#chk-only-inscope').checked === false && $('#left-preview-iframe').getAttribute('sandbox') === 'allow-same-origin';
    } else if (key === 'point-selecting') {
      c.pointSelectActiveWithBarAndDefaultInclude = S.pointSelectActive === true && !$('#picker-bar').hidden && $('[data-point-mode="include"]').getAttribute('aria-checked') === 'true';
      c.leftSandboxDomReadableNoScripts = $('#left-preview-iframe').getAttribute('sandbox') === 'allow-same-origin';
      c.undoDisabledWhenExcludeStackEmpty = $('#btn-pick-undo').disabled === true && S.pickedExcludeStack.length === 0;
      const okPick = await pickElementBySelector('.promo-card', 'exclude');
      c.excludePickAddsStackAndChip = okPick && S.pickedExcludeStack.length === 1 && !$('#chips-bar').hidden;
      c.undoEnabledAfterExclude = $('#btn-pick-undo').disabled === false;
      const okLock = await pickElementBySelector('#sim-article', 'include');
      c.includePickSetsLockAndNumericUid = okLock && S.includeSelector === '#sim-article' && S.includeTargetUid === '1001' && /^\d+$/.test(String(S.includeTargetUid));
      document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }));
      await sleep(60);
      c.escExitsRestoresOnlyInScopeAndCleansListeners = S.pointSelectActive === false && $('#picker-bar').hidden === true && S.onlyInScope === true &&
        (SS.pickerCleanups || []).length === 0 && $('#pick-hover-box').style.display === 'none' && $('#pick-catcher').hidden === true &&
        $('#left-preview-iframe').getAttribute('sandbox') === '';
    } else if (key === 'login-wall-truncated') {
      const w1 = $('#notice-stack .alert-warning[data-code="LOGIN_WALL_SUSPECTED"]');
      const w2 = $('#notice-stack .alert-warning[data-code="TRUNCATED_SUSPECTED"]');
      c.bothQualityCodesShownAsSeparateDedupedAlerts = !!w1 && !!w2 && $$('#notice-stack .alert-warning').length === 2;
      c.bothHaveExactSwitchToFileButton = [w1, w2].every(w => w && w.dataset.action === 'switch-to-file' &&
        Array.from(w.querySelectorAll('button[data-action="switch-to-file"]')).some(b => b.textContent === '改用网页文件导入'));
      c.resultNotBlocked = $('#md-editor').value.length > 100 && S.contentLoaded === true;
      w1.querySelector('button[data-action="switch-to-file"]').click();
      await sleep(40);
      c.clickSwitchToFileSwitchesTabAndGuide = !$('#panel-file').hidden && S.inputTab === 'file' && $('#save-guide-box').hidden === false;
    }
    const bools = collectBooleans(c);
    report.states.push({ key: key, label: (P.STATES_12.find(s => s.key === key) || {}).label, checks: c, total: bools.length, passed: bools.filter(b => b.value).length, failed: bools.filter(b => !b.value).map(b => b.path), allPass: bools.every(b => b.value) });
  }

  // ============ B. 选择器字段生命周期与 dirty 原子回滚（L1） ============
  const L = {};
  function seedComplex() {
    P.applyStateDemo('');
    P.requestPointCommit({ includeSelector: '#sim-article', includeTargetUid: '1001', includeTargetKind: 'article', pickedExcludeStack: ['.promo-card', '.side-ad'] });
    S.customCssSelectors = ['.my-hide'];
    $('#custom-css-input').value = '.my-hide';
  }
  function markDirty(extraText) {
    const ed = $('#md-editor');
    ed.value += extraText || '\n\n手改标记-原子性';
    ed.dispatchEvent(new Event('input'));
  }

  // B1. 撤销上次：只弹 pickedExcludeStack 末条
  seedComplex();
  $('#btn-pick-undo').click();
  await sleep(30);
  L.undoPopsOnlyLastExcludeKeepsLockAndCustomCss = S.includeSelector === '#sim-article' && S.includeTargetUid === '1001' &&
    JSON.stringify(S.pickedExcludeStack) === JSON.stringify(['.promo-card']) && JSON.stringify(S.customCssSelectors) === JSON.stringify(['.my-hide']) && S.isDirty === false;
  $('#btn-pick-undo').click();
  await sleep(20);
  L.undoDisabledWhenStackEmpty = S.pickedExcludeStack.length === 0 && $('#btn-pick-undo').disabled === true;

  // B2. chip × 删除单条
  seedComplex();
  $$('#exclude-chips .chip-close')[1].click();
  await sleep(30);
  L.chipCloseRemovesOnlyTargetKeepsLockAndCss = JSON.stringify(S.pickedExcludeStack) === JSON.stringify(['.promo-card']) && S.includeSelector === '#sim-article' && S.customCssSelectors[0] === '.my-hide';

  // B3. 红色标记点击恢复对应排除项
  seedComplex();
  S.onlyInScope = false; S.markRemoved = true; P.refreshWorkspace();
  await sleep(350);
  const redBadge = $('#overlay-layer .mark-badge[data-category="manual"]');
  if (redBadge) redBadge.click();
  await sleep(40);
  L.redBadgeRestoresItsExcludeRule = !!redBadge && JSON.stringify(S.pickedExcludeStack) === JSON.stringify(['.side-ad']) &&
    S.includeSelector === '#sim-article' && S.customCssSelectors[0] === '.my-hide';

  // B4. 锁定徽标 × 仅解除锁定
  seedComplex();
  $('#lock-badge-slot .chip-close').click();
  await sleep(30);
  L.lockBadgeCloseClearsOnlyLockKeepsExcludesAndCss = S.includeSelector === '' && S.includeTargetUid === null &&
    S.pickedExcludeStack.length === 2 && S.customCssSelectors[0] === '.my-hide';

  // B5. 三档自动模式按钮清空 includeSelector/includeTargetUid（含点击当前已选档位）
  seedComplex();
  document.querySelector('[data-content-mode="denoised-full"]').click();
  await sleep(30);
  L.modeSwitchClearsLockKeepsExcludesAndCss = S.contentMode === 'denoised-full' && S.includeSelector === '' && S.includeTargetUid === null &&
    S.pickedExcludeStack.length === 2 && S.customCssSelectors[0] === '.my-hide';
  seedComplex(); // contentMode smart + lock
  document.querySelector('[data-content-mode="smart"]').click();
  await sleep(30);
  L.clickingAlreadyActiveModeButtonAlsoClearsLock = S.includeSelector === '' && S.includeTargetUid === null && S.contentMode === 'smart';

  // B6. 全部重置：清锁定+排除栈，保留 customCssSelectors（P0-10 用例 4）
  seedComplex();
  $('#btn-pick-reset').click();
  await sleep(30);
  L.resetAllClearsLockAndStackKeepsCustomCss = S.includeSelector === '' && S.includeTargetUid === null && S.pickedExcludeStack.length === 0 &&
    JSON.stringify(S.customCssSelectors) === JSON.stringify(['.my-hide']);

  // B7. 四种新输入加载清空全部 4 个选择器字段且 isDirty=false、manualBackup 清空
  const newInputChecks = {};
  // 7a 新 URL（真实 submitUrl 定时完成路径）
  seedComplex();
  markDirty('\n手改-before-new-url');
  $('#url-input').value = 'https://example.com/brand-new-doc';
  $('#btn-parse-url').click();
  await sleep(1300);
  newInputChecks.newUrl = S.includeSelector === '' && S.includeTargetUid === null && S.pickedExcludeStack.length === 0 &&
    S.customCssSelectors.length === 0 && S.isDirty === false && SS.manualBackupText === null && SS.sourceUrl === 'https://example.com/brand-new-doc';
  // 7b 新文件
  seedComplex();
  markDirty('\n手改-before-file');
  P.handleFiles([new File(['<html><body><p>新文件正文内容测试</p></body></html>'], 'brand-new.html')]);
  await sleep(30);
  newInputChecks.newFile = S.includeSelector === '' && S.includeTargetUid === null && S.pickedExcludeStack.length === 0 &&
    S.customCssSelectors.length === 0 && S.isDirty === false && $('#file-card-name').textContent === 'brand-new.html';
  // 7c 粘贴新 HTML
  seedComplex();
  markDirty('\n手改-before-paste');
  P.switchInputTab('paste');
  $('#paste-input').value = '<section><p>新粘贴的 HTML 正文内容</p></section>';
  $('#btn-parse-paste').click();
  await sleep(30);
  newInputChecks.newPasteHtml = S.includeSelector === '' && S.includeTargetUid === null && S.pickedExcludeStack.length === 0 &&
    S.customCssSelectors.length === 0 && S.isDirty === false && $('#modal-plain-text').hidden;
  // 7d 新示例
  seedComplex();
  markDirty('\n手改-before-sample');
  $('[data-sample="math-tab"]').click();
  await sleep(30);
  newInputChecks.newSample = S.includeSelector === '' && S.includeTargetUid === null && S.pickedExcludeStack.length === 0 &&
    S.customCssSelectors.length === 0 && S.isDirty === false;
  L.newInputClearsAllFourSelectorFieldsAndDirty = newInputChecks;

  // B8. dirty 点选 7 类触发源 × 取消（按钮关闭 + Esc）/ 确认原子快照比对
  // 触发器定义：返回执行真实 UI 触发并给出期望提议值
  const triggers = {
    pickerInclude: { run: () => pickElementBySelector('#sim-article > p', 'include'), expect: { inc: '#sim-article > p' } },
    pickerExclude: { run: () => pickElementBySelector('.side-card', 'exclude'), expect: { addExclude: true } },
    chipClose: { run: () => { $$('#exclude-chips .chip-close')[0].click(); return Promise.resolve(true); }, expect: { removeFirstExclude: true } },
    pickUndo: { run: () => { $('#btn-pick-undo').click(); return Promise.resolve(true); }, expect: { popLastExclude: true } },
    pickReset: { run: () => { $('#btn-pick-reset').click(); return Promise.resolve(true); }, expect: { clearLockAndStack: true } },
    lockBadgeClose: { run: () => { $('#lock-badge-slot .chip-close').click(); return Promise.resolve(true); }, expect: { clearLock: true } },
    redBadgeRestore: {
      run: async () => {
        S.onlyInScope = false; S.markRemoved = true; P.refreshWorkspace();
        await sleep(320);
        const b = $('#overlay-layer .mark-badge[data-category="manual"]');
        if (b) b.click();
        return !!b;
      },
      expect: { removePromo: true },
    },
  };

  L.dirtyPointCancelConfirmMatrix = {};
  for (const name of Object.keys(triggers)) {
    for (const mode of ['cancelButton', 'cancelEsc', 'confirm']) {
      seedComplex();
      P.enterPointSelect();
      await sleep(120);
      markDirty('\n手改快照-' + name + '-' + mode);
      const before = snap();
      const tr = triggers[name];
      const okTrig = await tr.run();
      const mid = snap();
      const draft = SS.pendingPointDraft;
      const modalOpenNow = !$('#modal-dirty').hidden;
      const draftKeysOk = !!draft && Object.keys(draft).sort().join(',') === 'includeSelector,includeTargetUid,pickedExcludeStack';
      const unchangedBeforeDecision = okTrig && modalOpenNow && draftKeysOk && S.isDirty === true &&
        mid.includeSelector === before.includeSelector && mid.includeTargetUid === before.includeTargetUid &&
        JSON.stringify(mid.pickedExcludeStack) === JSON.stringify(before.pickedExcludeStack) &&
        JSON.stringify(mid.customCssSelectors) === JSON.stringify(before.customCssSelectors) && mid.md === before.md;

      let expectedDraft = null;
      if (unchangedBeforeDecision && draft) {
        if (mode !== 'confirm') {
          if (mode === 'cancelButton') $('[data-close-modal="modal-dirty"]').click();
          else document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }));
          await sleep(30);
          const after = snap();
          L.dirtyPointCancelConfirmMatrix[name + '_' + mode] = unchangedBeforeDecision &&
            eqSnapFields(after, before) && after.isDirty === true && after.md === before.md && after.manualBackup === before.manualBackup &&
            SS.pendingPointDraft === null && SS.pendingAction === null && $('#modal-dirty').hidden === true &&
            $('#point-draft-banner').hidden === true;
        } else {
          expectedDraft = { inc: draft.includeSelector, uid: draft.includeTargetUid, stack: draft.pickedExcludeStack.slice() };
          $('#btn-dirty-confirm').click();
          await sleep(40);
          const after = snap();
          L.dirtyPointCancelConfirmMatrix[name + '_' + mode] = unchangedBeforeDecision &&
            after.includeSelector === expectedDraft.inc && after.includeTargetUid === expectedDraft.uid &&
            JSON.stringify(after.pickedExcludeStack) === JSON.stringify(expectedDraft.stack) &&
            JSON.stringify(after.customCssSelectors) === JSON.stringify(before.customCssSelectors) &&
            after.isDirty === false && after.manualBackup === before.md && after.md !== before.md && SS.pendingPointDraft === null;
        }
      } else {
        L.dirtyPointCancelConfirmMatrix[name + '_' + mode] = false;
      }
      if (mode !== 'cancelButton' && !$('#modal-dirty').hidden) P.cancelDirtyModal();
      P.exitPointSelect();
    }
  }

  // B9. dirty 参数修改取消回滚控件值 + 确认存副本；dirty 切三档取消；dirty 全部重置确认保留 customCss
  seedComplex();
  markDirty('\n手改参数保护');
  const beforeParamMd = $('#md-editor').value;
  $('#sel-bullet').value = '*';
  $('#sel-bullet').dispatchEvent(new Event('change', { bubbles: true }));
  await sleep(20);
  const blockedOk = !$('#modal-dirty').hidden && S.bulletListMarker === '-' && $('#md-editor').value === beforeParamMd;
  document.querySelector('[data-close-modal="modal-dirty"]').click();
  await sleep(20);
  L.dirtyParamCancelRollsBackControlAndText = blockedOk && S.bulletListMarker === '-' && $('#sel-bullet').value === '-' && $('#md-editor').value === beforeParamMd;

  $('#sel-bullet').value = '*';
  $('#sel-bullet').dispatchEvent(new Event('change', { bubbles: true }));
  await sleep(20);
  $('#btn-dirty-confirm').click();
  await sleep(20);
  L.dirtyParamConfirmBacksUpAndRecomputes = S.bulletListMarker === '*' && SS.manualBackupText === beforeParamMd && S.isDirty === false;

  seedComplex();
  markDirty('\n手改三档切换');
  document.querySelector('[data-content-mode="denoised-full"]').click();
  await sleep(20);
  const modeBlocked = !$('#modal-dirty').hidden && S.contentMode === 'smart' && S.includeSelector === '#sim-article';
  document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }));
  await sleep(20);
  L.dirtyModeSwitchCancelKeepsModeLockAndText = modeBlocked && S.contentMode === 'smart' && S.includeSelector === '#sim-article' && S.includeTargetUid === '1001' && $('#md-editor').value.includes('手改三档切换');

  seedComplex();
  markDirty('\n手改全部重置确认');
  $('#btn-pick-reset').click();
  await sleep(20);
  $('#btn-dirty-confirm').click();
  await sleep(30);
  L.dirtyResetConfirmClearsPointKeepsCustomCssAndBacksUp = S.includeSelector === '' && S.pickedExcludeStack.length === 0 &&
    S.customCssSelectors[0] === '.my-hide' && !!SS.manualBackupText && SS.manualBackupText.includes('手改全部重置确认') && S.isDirty === false;

  // B10. 恢复默认安全预设只重置全局转换参数，不动 4 个会话选择器字段
  seedComplex();
  S.bulletListMarker = '*';
  P.applyCleanConversion();
  $('#btn-reset-preset').click();
  await sleep(30);
  L.resetDefaultPresetLeavesSessionSelectorsUntouched = S.bulletListMarker === '-' && S.preset === 'default-gfm' &&
    S.includeSelector === '#sim-article' && S.pickedExcludeStack.length === 2 && S.customCssSelectors[0] === '.my-hide';

  // B11. 点选 pending 时退出点选清理草稿与弹窗
  seedComplex();
  P.enterPointSelect();
  await sleep(80);
  markDirty('\n手改退出点选');
  P.requestPointCommit({ includeSelector: '#other', includeTargetUid: '1002', pickedExcludeStack: [] });
  P.exitPointSelect();
  await sleep(20);
  L.exitPointSelectClearsPendingDraftModalAndListeners = !S.pointSelectActive && SS.pendingPointDraft === null &&
    SS.pendingAction === null && $('#modal-dirty').hidden && (SS.pickerCleanups || []).length === 0 && S.includeSelector === '#sim-article';

  report.lifecycle = L;

  // ============ B+. M1-5B-r2 复核修订专项：警告生命周期闭环与契约 DOM/内联胶囊断言 ============
  const RL = {};
  // N1. 业务错误后新 URL 成功加载 → 旧 http 错误条必须清除，不再与成功提示并存
  P.applyStateDemo('error');
  $('#url-input').value = 'https://example.com/r2-new-input-clean-error';
  $('#btn-parse-url').click();
  await sleep(1350);
  RL.newInputSuccessClearsOldHttpError = S.contentLoaded === true && $('#md-editor').value.length > 100 &&
    !$('#notice-stack [data-code="UPSTREAM_HTTP_ERROR"]') && S.isLoading === false;

  // N2. SMART_FALLBACK 后切「全文去噪」→ 不再回退，警告随重算移除
  P.applyStateDemo('smart-fallback');
  const sbPresentBefore = !!$('#notice-stack [data-code="SMART_FALLBACK"]');
  document.querySelector('[data-content-mode="denoised-full"]').click();
  await sleep(40);
  RL.smartFallbackClearedWhenSwitchToDenoisedFull = sbPresentBefore && S.contentMode === 'denoised-full' && !$('#notice-stack [data-code="SMART_FALLBACK"]');

  // N3. SMART_FALLBACK 后手动锁定正文 → 警告随重算移除
  P.applyStateDemo('smart-fallback');
  P.requestPointCommit({ includeSelector: '#sim-article', includeTargetUid: '1001', pickedExcludeStack: [] });
  await sleep(40);
  RL.smartFallbackClearedWhenManualLock = S.includeSelector === '#sim-article' && !$('#notice-stack [data-code="SMART_FALLBACK"]');

  // N4. 普通本地参数重算不误删尚未处理的 http 接口错误
  P.applyStateDemo('error');
  const hrBefore = document.querySelector('[data-setting="hr"]').value;
  const hrSel = document.querySelector('[data-setting="hr"]');
  hrSel.value = '***'; hrSel.dispatchEvent(new Event('change', { bubbles: true }));
  await sleep(40);
  RL.localRecomputeKeepsUnhandledHttpError = !!$('#notice-stack [data-code="UPSTREAM_HTTP_ERROR"]') && S.hr === '***';
  hrSel.value = hrBefore; hrSel.dispatchEvent(new Event('change', { bubbles: true }));
  await sleep(30);

  // N5. 无非法标红时干净重算消除 INVALID_SELECTOR 提示
  $('#custom-css-input').classList.remove('is-invalid');
  P.pushQualityWarning('INVALID_SELECTOR');
  P.applyCleanConversion();
  await sleep(20);
  RL.resolvedInvalidSelectorWarningRemovedOnCleanRecompute = !$('#notice-stack [data-code="INVALID_SELECTOR"]');

  // N6. 四类典型通知后收集全部带 code 通知：source 属于封闭四值，且 notice key 严格为 source:code
  const collectedCoded = [];
  for (const k of ['error', 'resource-expired', 'success-warning', 'login-wall-truncated']) {
    P.applyStateDemo(k);
    await sleep(30);
    document.querySelectorAll('#notice-stack .alert[data-code]').forEach(el => {
      collectedCoded.push({ source: el.dataset.source || '', code: el.dataset.code || '', key: el.getAttribute('data-notice-key') || '' });
    });
  }
  RL.collectedCodedCountPositive = collectedCoded.length >= 6;
  RL.everyCodedSourceInClosedFourValues = collectedCoded.every(x => ['fetch', 'file', 'quality', 'http'].includes(x.source));
  RL.everyNoticeKeyEqualsSourcePlusColonCode = collectedCoded.every(x => x.key === (x.source + ':' + x.code));

  // N7/N8. 遍历混合场景后 DOM 中 data-action 只属于 4 个 QualityWarning 值，data-recovery-action 只属于 11 封闭键
  RL.prototypeRecoveryKeysCount11 = Array.isArray(P.UI_RECOVERY_KEYS) && P.UI_RECOVERY_KEYS.length === 11;
  P.applyStateDemo('error');
  P.handleFiles([new File([], 'zero.mhtml')]); // 额外产生一个 INVALID_PARAMS 400 错误（未 dirty 不加载新文档，保留 error 与空文件错误并存测试）
  const allActionAttrVals = Array.from(document.querySelectorAll('#notice-stack [data-action]')).map(e => e.getAttribute('data-action'));
  const allRecAttrValsEarly = Array.from(document.querySelectorAll('#notice-stack button[data-recovery-action]')).map(e => e.getAttribute('data-recovery-action'));
  RL.domDataActionStrictlyQualityActionValues = allActionAttrVals.every(v => ['switch-to-file', 'view-original', 'unlock', 'clear-invalid-selectors'].includes(v));
  // 在 HTTP 错误堆栈中确认没有任何 HTTP 错误占用 data-action，且切到含 QualityWarning 场景确认 data-action 正常工作
  const httpOnlyStateHasZeroDataAction = allActionAttrVals.length === 0;
  P.applyStateDemo('login-wall-truncated');
  await sleep(30);
  const qActBtns = Array.from(document.querySelectorAll('#notice-stack button[data-action]')).map(b => b.getAttribute('data-action'));
  RL.qualityWarningStillUsesDataActionAndHttpDoesNot = httpOnlyStateHasZeroDataAction && qActBtns.length > 0 && qActBtns.every(v => v === 'switch-to-file');
  RL.domDataRecoveryActionStrictlyIn11Keys = allRecAttrValsEarly.length > 0 && allRecAttrValsEarly.every(v => P.UI_RECOVERY_KEYS.includes(v));

  // N9. 本地态三个状态：进度胶囊位于「图片处理」模式控件旁单元内、非 fixed 浮动、无 box-shadow，主按钮为「导出离线包 .zip」
  RL.capsulesInlineBesideControlChecks = [];
  for (const k of ['image-downloading', 'image-partial-fail', 'resource-expired']) {
    P.applyStateDemo(k);
    await sleep(40);
    const pill = $('#dl-status-pill');
    const cell = pill.closest('.tb-cell');
    const cs = getComputedStyle(pill);
    const ok = pill.hidden === false && !!cell && !!cell.querySelector('[data-image-mode="local"]') &&
      cs.position !== 'fixed' && cs.boxShadow === 'none' &&
      $('#export-main-label').textContent === '导出离线包 .zip' &&
      (pill.textContent.includes('正在下载') || pill.textContent.includes('失败') || pill.textContent.includes('图片'));
    RL.capsulesInlineBesideControlChecks.push(ok);
  }
  RL.allLocalCapsulesInlineNoShadowPrdLabel = RL.capsulesInlineBesideControlChecks.length === 3 && RL.capsulesInlineBesideControlChecks.every(Boolean);

  // N10. 关键 UiRecoveryAction 按钮与分发函数真实执行
  P.applyStateDemo('');
  P.pushErrorNotice('INVALID_PARAMS', 400, '上传的文件为空（0 字节）', { reason: 'EMPTY_FILE', byteSize: 0 });
  const reselectBtn = $('#notice-stack button[data-recovery-action="reselect-file"]');
  if (reselectBtn) reselectBtn.click();
  await sleep(40);
  RL.emptyFileRecoveryButtonReselectFileWorks = !!reselectBtn && S.inputTab === 'file' && !$('#panel-file').hidden;

  $('#url-input').value = 'https://example.com/slow-retry-after-timeout';
  P.pushErrorNotice('UPSTREAM_TIMEOUT', 504, '目标站点响应超时', { phase: 'total' });
  const retryBtn = $('#notice-stack button[data-recovery-action="retry-request"]');
  if (retryBtn) retryBtn.click();
  await sleep(40);
  RL.timeoutRetryButtonStartsNewFetch = !!retryBtn && S.isLoading === true;
  $('#btn-parse-url').click(); // 取消进行中的重试保持干净现场
  await sleep(30);
  RL.cancelRetryRestoresStable = S.isLoading === false;

  const pfOk = P.dispatchRecoveryAction('focus-private-option');
  RL.privateOptionRecoveryDispatchesAndExpands = pfOk === true && !$('#private-box').hidden;
  $('#private-box').hidden = true;

  L.r2NoticeLifecycleAndContractDom = RL;


  // ============ C. 其他 T-004 范围内异常、契约映射与动作分发 ============
  const E = {};
  // C1. 0 字节空文件与多文件、非法扩展名
  P.applyStateDemo('');
  P.loadDocument({ title: '原有文档', url: 'https://example.com/original' });
  const prevMdForFile = $('#md-editor').value;
  const prevFileCardHidden = $('#file-card').hidden;
  P.handleFiles([new File([], 'zero-byte.mhtml')]);
  await sleep(30);
  const emptyErr = $('#notice-stack .alert-error[data-code="INVALID_PARAMS"]');
  E.emptyZeroByteFileReturns400KeepsLastResult = !!emptyErr && emptyErr.innerText.includes('上传的文件为空（0 字节）') &&
    emptyErr.innerText.includes('400') && emptyErr.innerText.includes('EMPTY_FILE') && $('#md-editor').value === prevMdForFile &&
    S.contentLoaded === true && ($('#file-card').hidden === prevFileCardHidden) && $('#file-card-name').textContent !== 'zero-byte.mhtml';

  P.handleFiles([new File(['<p>第一份文件</p>'], 'first-file.html'), new File(['<p>第二份文件</p>'], 'second-file.html')]);
  await sleep(30);
  E.multiFileShowsOneFileNoticeAndUsesFirst = $('#notice-stack').innerText.includes('当前版本一次处理一个文件') && $('#file-card-name').textContent === 'first-file.html';

  P.handleFiles([new File(['%PDF-1.4'], 'fake.pdf')]);
  await sleep(30);
  E.badExtensionRejectedAndKeepsResult = !!$('#notice-stack .alert-error[data-code="UNSUPPORTED_FILE_TYPE"]') && $('#file-card-name').textContent === 'first-file.html';

  // C2. 粘贴纯文本确认与 PLAIN_TEXT_PASTE action=null
  P.switchInputTab('paste');
  $('#paste-input').value = '这是第一段纯文本内容\n这是第二行补充说明';
  $('#btn-parse-paste').click();
  await sleep(30);
  const plainOpenBeforeConfirm = !$('#modal-plain-text').hidden && !$('#md-editor').value.includes('这是第一段纯文本内容');
  $('[data-close-modal="modal-plain-text"]').click();
  await sleep(20);
  E.plainTextPasteCancelDoesNotConvert = plainOpenBeforeConfirm && $('#modal-plain-text').hidden && !$('#md-editor').value.includes('这是第一段纯文本内容') &&
    !$('#notice-stack [data-code="PLAIN_TEXT_PASTE"]');

  $('#btn-parse-paste').click();
  await sleep(20);
  $('#btn-plain-text-confirm').click();
  await sleep(40);
  const ptWarn = $('#notice-stack .alert-warning[data-code="PLAIN_TEXT_PASTE"]');
  E.plainTextPasteConfirmConvertsParagraphsWithActionNullWarning = $('#modal-plain-text').hidden &&
    $('#md-editor').value.includes('这是第一段纯文本内容') && $('#md-editor').value.includes('这是第二行补充说明') &&
    !!ptWarn && ptWarn.innerText.includes('PLAIN_TEXT_PASTE') &&
    ptWarn.querySelectorAll('.alert-actions button:not(.alert-detail-btn)').length === 0 && S.isDirty === false;

  // C3. QualityWarning 12 code ↔ action 5 值精确映射与真实 DOM 分发
  const expectedMap = {
    LOGIN_WALL_SUSPECTED: 'switch-to-file',
    TRUNCATED_SUSPECTED: 'switch-to-file',
    PAGINATION_PARTIAL: 'switch-to-file',
    SMART_FALLBACK: 'view-original',
    NON_WHITELIST_IFRAMES_REMOVED: null,
    LOCK_TARGET_LOST: 'unlock',
    INVALID_SELECTOR: 'clear-invalid-selectors',
    EXCLUDE_ROOT_SKIPPED: 'clear-invalid-selectors',
    IMAGE_CANDIDATES_TRUNCATED: null,
    LARGE_HTML_PERFORMANCE: null,
    PLAIN_TEXT_PASTE: null,
    SELECTION_EMPTY: null,
  };
  const actualCodes = Object.keys(P.QUALITY_WARNING_MAP);
  E.qualityWarning12CodesExactMatch = actualCodes.length === 12 && Object.keys(expectedMap).every(k => P.QUALITY_WARNING_MAP[k].action === expectedMap[k]);
  E.warningItem9CodesPresent = Object.keys(P.WARNING_ITEM_MAP).length === 9;

  // action: switch-to-file
  P.applyStateDemo('');
  P.pushQualityWarning('PAGINATION_PARTIAL');
  $('#notice-stack button[data-action="switch-to-file"]').click();
  E.actionSwitchToFileDispatches = S.inputTab === 'file' && !$('#panel-file').hidden;

  // action: view-original
  P.applyStateDemo('');
  P.pushQualityWarning('SMART_FALLBACK');
  $('#notice-stack button[data-action="view-original"]').click();
  await sleep(20);
  E.actionViewOriginalDispatches = S.onlyInScope === false && S.markRemoved === true;

  // action: unlock（含 dirty 时经原子确认保护）
  P.applyStateDemo('');
  P.requestPointCommit({ includeSelector: '#sim-article', includeTargetUid: '1001', pickedExcludeStack: [] });
  markDirty('\n手改解锁前');
  P.pushQualityWarning('LOCK_TARGET_LOST');
  $('#notice-stack button[data-action="unlock"]').click();
  await sleep(20);
  const unlockDeferredOk = !$('#modal-dirty').hidden && S.includeSelector === '#sim-article' && SS.pendingPointDraft !== null;
  $('#btn-dirty-confirm').click();
  await sleep(30);
  E.actionUnlockDispatchesWithDirtyProtection = unlockDeferredOk && S.includeSelector === '' && S.includeTargetUid === null;

  // action: clear-invalid-selectors
  P.closeDrawer();
  S.customCssSelectors = [];
  $('#custom-css-input').classList.remove('is-invalid');
  P.applyStateDemo('');
  P.pushQualityWarning('INVALID_SELECTOR');
  $('#notice-stack button[data-action="clear-invalid-selectors"]').click();
  await sleep(120);
  E.actionClearInvalidSelectorsOpensDrawerFocusesField = $('#advanced-drawer').classList.contains('is-open') &&
    $('#custom-css-input').classList.contains('is-invalid') && document.activeElement === $('#custom-css-input');
  P.closeDrawer();

  // action: null（无契约动作按钮、只有可关闭与明细）
  P.applyStateDemo('');
  P.pushQualityWarning('NON_WHITELIST_IFRAMES_REMOVED', null, { count: 2 });
  P.pushQualityWarning('SELECTION_EMPTY');
  const nullActionAlerts = $$('#notice-stack .alert-warning[data-code="NON_WHITELIST_IFRAMES_REMOVED"], #notice-stack .alert-warning[data-code="SELECTION_EMPTY"]');
  E.actionNullRendersNoActionButton = nullActionAlerts.length === 2 && nullActionAlerts.every(el => !el.dataset.action && el.querySelectorAll('.alert-actions button:not(.alert-detail-btn)').length === 0);

  // C4. 警告按 code 去重、常驻不自动消失、手动关闭
  P.applyStateDemo('');
  P.pushQualityWarning('TRUNCATED_SUSPECTED', null, { n: 1 });
  await sleep(20);
  P.pushQualityWarning('TRUNCATED_SUSPECTED', null, { n: 2 });
  await sleep(20);
  const tw = $$('#notice-stack .alert-warning[data-code="TRUNCATED_SUSPECTED"]');
  const staysWithoutTimer = SS._noticeTimers.get('quality:TRUNCATED_SUSPECTED') === undefined;
  await sleep(300);
  const stillThere = $$('#notice-stack .alert-warning[data-code="TRUNCATED_SUSPECTED"]').length === 1;
  if (tw[0]) tw[0].querySelector('.close-x').click();
  await sleep(20);
  E.warningDedupeByCodeStickyAndClosable = tw.length === 1 && staysWithoutTimer && stillThere && $$('#notice-stack .alert-warning[data-code="TRUNCATED_SUSPECTED"]').length === 0;

  // C5. 临时资源过期：内联按钮恢复同样有效 + 预览不发起外部坏图请求
  P.applyStateDemo('resource-expired');
  await sleep(80);
  const iframeSrcHasNoDeadHttpLocal = !$('#left-preview-iframe').srcdoc.includes('/api/v1/resources/');
  $('#btn-expired-reimport-inline').click();
  await sleep(60);
  E.expiredInlineReimportWorksAndNoResourceUrlDeadLinks = iframeSrcHasNoDeadHttpLocal && SS.resourceExpired === false &&
    $('#resource-expired-bar').hidden && $('#md-editor').value.includes('images/img-01.png');

  // C6. 安全红线：零外链 CDN、右栏最严沙箱、DOM 无禁脚本字面、Web 存储零写入
  E.rightPreviewStrictlySandboxEmpty = $('#right-preview-iframe').getAttribute('sandbox') === '';
  E.documentInnerHtmlNoForbiddenScriptFlag = !document.documentElement.innerHTML.includes('allow-' + 'scripts');
  E.noExternalCdnScriptOrStylesheet = $$('script[src], link[rel="stylesheet"]').every(el => {
    const u = el.getAttribute('src') || el.getAttribute('href') || '';
    return !/^https?:\/\//i.test(u);
  });

  report.extras = E;
  report.labOpenedByClick = labOpenedByClick;

  const allSections = { labOpenedByClick: labOpenedByClick, statesSummary: report.states.map(s => s.allPass), statesDetail: report.states.map(s => ({ key: s.key, checks: s.checks })), lifecycle: L, extras: E };
  const bools = collectBooleans(allSections);
  report.summary = {
    totalBooleanAssertions: bools.length,
    passedBooleanAssertions: bools.filter(b => b.value).length,
    failedPaths: bools.filter(b => !b.value).map(b => b.path),
    statesPassedCount: report.states.filter(s => s.allPass).length,
    statesTotalCount: report.states.length,
  };
  report.summary.allPass = report.summary.failedPaths.length === 0 && report.summary.statesPassedCount === 12;
  return report;
})()
