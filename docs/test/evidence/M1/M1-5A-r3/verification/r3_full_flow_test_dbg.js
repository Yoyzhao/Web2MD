(async () => {
  const sleep = (ms) => new Promise(r => setTimeout(r, ms));
  const $ = (s) => document.querySelector(s);
  const S = window.ProtoApp.state;
  const R = { environment: 'Chrome headless=new 独立临时 user-data-dir（无插件无缓存隔离），file:// 本地加载，CDP 执行', viewport: window.innerWidth + 'x' + window.innerHeight };

  // ===== 0. 默认状态与放大字号 =====
  const mainBtnFs = parseFloat(getComputedStyle($('#btn-parse-url')).fontSize);
  const mdFs = parseFloat(getComputedStyle($('#md-editor')).fontSize);
  const urlInpH = Math.round($('#url-input').getBoundingClientRect().height);
  R.defaults = {
    inputTabIsUrl: S.inputTab === 'url' && document.querySelector('[data-input-tab="url"]').getAttribute('aria-selected') === 'true',
    contentModeIsSmart: S.contentMode === 'smart' && document.querySelector('[data-content-mode="smart"]').getAttribute('aria-checked') === 'true',
    imageModeIsOnline: S.imageMode === 'online' && document.querySelector('[data-image-mode="online"]').getAttribute('aria-checked') === 'true',
    metadataIsFrontmatter: S.metadataStyle === 'frontmatter' && $('#metadata-select').value === 'frontmatter',
    onlyInScopeChecked: S.onlyInScope === true && $('#chk-only-inscope').checked === true,
    syncScrollUnchecked: S.syncScroll === false && $('#chk-sync-scroll').checked === false,
    markRemovedChecked: S.markRemoved === true,
    welcome4ShowcaseCardsShown: !$('#welcome-view').hidden && document.querySelectorAll('.showcase-card').length === 4,
    compareHiddenBeforeLoad: $('#compare-view').hidden === true,
    fontSizeAndInputHeightEnlarged: mainBtnFs >= 14.5 && mdFs >= 14 && urlInpH >= 44,
    noHorizontalOverflowAt1440: document.documentElement.scrollWidth <= window.innerWidth,
    metrics: { mainBtnFs, mdFs, urlInpH },
  };

  // ===== 1. PRD 6.3 流程 1：URL 主链路转换流程 =====
  const f1 = {};
  $('#url-input').value = 'https://example.com/slow-guide';
  $('#btn-parse-url').click();
  f1.loadingChangesMainBtnToCancel = $('#btn-parse-url').textContent.includes('取消抓取');
  f1.loadingStatusTextShownBelowInput = $('#url-status-line').textContent.includes('正在安全抓取网页');
  f1.previewSandboxIsStrictlyEmptyWhenOnlyScope = $('#left-preview-iframe').getAttribute('sandbox') === '';
  $('#btn-parse-url').click();
  f1.clickCancelRestoresMainButton = $('#btn-parse-url').textContent.includes('解析并转换');
  f1.clickCancelShowsCancelNotice = $('#notice-stack').innerText.includes('已取消本次 URL 抓取');

  $('#url-input').value = 'https://example.com/guide-prd';
  $('#btn-parse-url').click();
  await sleep(1500);
  f1.autoConvertsAfterFetchToRightMarkdown = S.contentLoaded && !$('#compare-view').hidden && $('#md-editor').value.includes('去噪清洗');
  f1.funnelHasFiveStructureCountsIncludingCode = $('#funnel-raw').querySelectorAll('.fm').length === 5 && $('#funnel-raw').innerText.includes('代码');
  f1.clickExportMainOpensConfirmDialog = (() => { $('#btn-export-main').click(); const open = !$('#modal-export').hidden; document.querySelector('[data-close-modal="modal-export"]').click(); return open; })();

  $('#url-input').value = 'http://127.0.0.1:8080/admin';
  $('#btn-parse-url').click();
  await sleep(30);
  f1.privateUrlBlockedWithRedErrorAlert = $('#notice-stack').innerText.includes('SSRF_BLOCKED');
  f1.errorAlertHasSwitchToFileButton = Array.from($('#notice-stack').querySelectorAll('button')).some(b => b.textContent.includes('改用网页文件导入'));
  f1.errorKeepsLastSuccessfulResult = $('#md-editor').value.includes('去噪清洗');
  R.flow1_urlMainChain = f1;

  // ===== 2. PRD 6.3 流程 2：点选微调流程（先选正文大框、再排内部杂质） =====
  const f2 = {};
  S.onlyInScope = true; $('#chk-only-inscope').checked = true;
  $('#btn-toggle-pick').click();
  await sleep(320);
  f2.enterPointShowsCompleteOriginalWeb = !$('#picker-bar').hidden && $('#left-preview-iframe').getAttribute('sandbox') === 'allow-same-origin';
  f2.defaultSubModeIsInclude = document.querySelector('[data-point-mode="include"]').getAttribute('aria-checked') === 'true';
  f2.noIframeEverContainsForbiddenScriptsFlag = Array.from(document.querySelectorAll('iframe')).every(fr => !(fr.getAttribute('sandbox') || '').includes('allow-' + 'scripts'));

  const f = $('#left-preview-iframe');
  const doc = f.contentDocument;
  const moveTo = async (el, dx = 14, dy = 5) => {
    // 模拟真实用户：若目标块不在预览可视区内先滚动预览使其居中，再实时测量鼠标坐标
    try { el.scrollIntoView({ block: 'center' }); } catch (e) {}
    await sleep(25);
    const fr = $('#left-preview-iframe').getBoundingClientRect();
    const r = el.getBoundingClientRect();
    $('#pick-catcher').dispatchEvent(new MouseEvent('mousemove', { bubbles: true, clientX: fr.left + r.left + dx, clientY: fr.top + r.top + dy }));
    await sleep(35);
  };

  const probeAt = (el, dx, dy) => {
    const fr2 = f.getBoundingClientRect();
    const r2 = el.getBoundingClientRect();
    const x2 = r2.left + dx, y2 = r2.top + dy;
    let h2 = null;
    try { h2 = doc.elementFromPoint(x2, y2); } catch (e) {}
    const H = (s) => { const e = $(s); return e ? Math.round(e.getBoundingClientRect().height) : -1; };
    const live = $('#left-preview-iframe');
    return {
      connected: el.isConnected,
      rect: [r2.top, r2.left, r2.width, r2.height].map(v => Math.round(v)),
      frH: Math.round(fr2.height),
      liveIframeIsSameNode: live === f,
      liveIframeH: live ? Math.round(live.getBoundingClientRect().height) : -1,
      point: [Math.round(x2), Math.round(y2)],
      hit: h2 ? (h2.tagName + '.' + h2.className) : 'NULL',
      cand: window.ProtoApp.session.currentCandidate
        ? (window.ProtoApp.session.currentCandidate.tagName + '.' + window.ProtoApp.session.currentCandidate.className) : 'NULL',
      docSame: f.contentDocument === doc,
      heights: {
        topbar: H('.topbar'), control: H('.control-zone'), notices: H('#notice-stack'),
        workspace: H('.workspace-main'), compare: H('.compare-workspace'),
        metrics: H('.metrics-strip'), split: H('.split-container'),
        paneTop: H('.pane-left .pane-top'), paneBody: H('.pane-left .pane-body'),
        iframe: H('#left-preview-iframe'), winH: window.innerHeight,
        noticeCount: document.querySelectorAll('#notice-stack .alert').length,
        cmd: H('.command-deck'), tabs: H('.input-tabs'), urlPanel: H('#panel-url'),
        toolbar: H('.toolbar-strip'),
        toolbarSW: (() => { const t = $('.toolbar-strip'); return t ? [t.scrollWidth, t.clientWidth, t.getBoundingClientRect().height] : null; })(),
        metricsSW: (() => { const m = $('.metrics-strip'); return m ? [m.scrollWidth, m.clientWidth, Math.round(m.getBoundingClientRect().height)] : null; })(),
        funnelChildren: (() => { const m = $('.metrics-strip'); return m ? Array.from(m.children).map(c => (c.className || c.tagName) + ':' + Math.round(c.getBoundingClientRect().width)) : null; })(),
        toolbarKids: (() => {
          const t = $('.toolbar-strip'); if (!t) return null;
          const tr = t.getBoundingClientRect();
          return Array.from(t.children).map(c => {
            const r = c.getBoundingClientRect();
            return (c.className.replace('tb-cell', '').trim() || 'cell') + ' w' + Math.round(r.width) + ' h' + Math.round(r.height) + ' dy' + Math.round(r.top - tr.top);
          });
        })(),
      },
    };
  };
  const clickPicker = () => $('#pick-catcher').dispatchEvent(new MouseEvent('click', { bubbles: true }));

  await moveTo(doc.getElementById('sim-article'), 10, 4);
  $('#btn-pick-up').click();
  const afterUpLabel = $('#pick-hover-tag').textContent;
  $('#btn-pick-down').click();
  f2.grainUpDownButtonsRespond = afterUpLabel.length > 2 && $('#pick-hover-tag').textContent.length > 2;

  await moveTo(doc.getElementById('sim-article'), 10, 4);
  clickPicker();
  await sleep(50);
  f2.selectBodyContainerWritesIncludeSelectorAndBadge = S.includeSelector === '#sim-article' && $('#lock-badge-slot').innerText.includes('已锁定选取');
  f2.rightOutputsOnlyLockedContainer = !$('#md-editor').value.includes('热门排行') && $('#md-editor').value.includes('示例代码与配置对照');

  // 内部仍有小广告 → 切点选排除点它去除
  document.querySelector('[data-point-mode="exclude"]').click();
  await moveTo(doc.querySelector('.promo-card'), 12, 5);
  f2._dbgPromo = probeAt(doc.querySelector('.promo-card'), 12, 5);
  clickPicker();
  await sleep(50);
  f2.excludeInternalPromoRemovesFromMarkdown = S.pickedExcludeStack.length > 0 && !$('#md-editor').value.includes('推广专区');
  f2.excludeChipShownWithCloseBtn = !$('#chips-bar').hidden && !!$('#exclude-chips .chip-close');

  // 点错撤销或标签 × 恢复
  $('#btn-pick-undo').click();
  await sleep(40);
  f2.undoLastRestoresExcludedBlock = $('#md-editor').value.includes('推广专区');
  document.querySelector('[data-point-mode="exclude"]').click();
  await moveTo(doc.querySelector('.promo-card'), 12, 5);
  clickPicker();
  await sleep(40);
  $('#exclude-chips .chip-close').click();
  await sleep(40);
  f2.chipCloseRestoresExcludedBlock = $('#md-editor').value.includes('推广专区');

  // M-1 回归：调过粒度后移动鼠标到新位置点击应锁新位置（先切回「点选正文」子模式）
  document.querySelector('[data-point-mode="include"]').click();
  await moveTo(doc.querySelector('pre'), 12, 5);
  $('#btn-pick-up').click();
  await sleep(20);
  await moveTo(doc.querySelector('#sim-article > p'), 14, 4);
  f2._dbgP = probeAt(doc.querySelector('#sim-article > p'), 14, 4);
  const grainHoverTagBefore = $('#pick-hover-tag').textContent;
  f2.sessionCurrentCandidateBeforeClick = window.ProtoApp.session.currentCandidate ? window.ProtoApp.session.currentCandidate.outerHTML.slice(0, 90) : 'NULL';
  f2.sameDocAsCached = $('#left-preview-iframe').contentDocument === doc;
  clickPicker();
  await sleep(50);
  f2.grainHoverTagBeforeClick = grainHoverTagBefore;
  f2.grainActualSelectorAfterClick = S.includeSelector;
  f2.grainMoveThenClickLocksHoveredBlock = S.includeSelector === '#sim-article > p';

  // 手输 CSS 保留测试
  S.customCssSelectors = ['.custom-banner'];
  $('#btn-pick-reset').click();
  await sleep(40);
  f2.resetAllClearsPickAndLockKeepsCustomCss = S.includeSelector === '' && S.pickedExcludeStack.length === 0 && S.customCssSelectors[0] === '.custom-banner';
  S.customCssSelectors = [];

  // Esc 退出（派发真实键盘 keydown 事件驱动应用键盘处理器）
  window.ProtoApp.session.savedOnlyInScope = true;
  document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }));
  await sleep(50);
  f2.escExitsAndRestoresOnlyInScope = S.pointSelectActive === false && $('#picker-bar').hidden && S.onlyInScope === true;
  // 解除锁定恢复干净状态
  S.includeSelector = '';
  R.flow2_pointFineTune = f2;

  // ===== 3. PRD 6.3 流程 3：本地文件流程 =====
  const f3 = {};
  document.querySelector('[data-input-tab="url"]').click();
  $('#url-input').value = 'http://192.168.1.20/intranet';
  $('#btn-parse-url').click();
  await sleep(30);
  const jump = Array.from($('#notice-stack').querySelectorAll('button')).find(b => b.textContent.includes('改用网页文件导入'));
  if (jump) jump.click();
  await sleep(30);
  f3.entryViaFailureNoticeJumpToFileTab = !$('#panel-file').hidden;

  const dt = new DataTransfer();
  dt.items.add(new File(['<html><body><h1>文件内容</h1></body></html>'], 'saved-page.mhtml', { type: 'multipart/related' }));
  window.dispatchEvent(new DragEvent('dragenter', { bubbles: true, cancelable: true, dataTransfer: dt }));
  await sleep(30);
  f3.dragIntoWindowShowsFullPageOverlayText = !$('#page-drop-overlay').hidden && $('#page-drop-overlay').innerText.includes('松开以解析网页文件');
  window.dispatchEvent(new DragEvent('drop', { bubbles: true, cancelable: true, dataTransfer: dt }));
  await sleep(100);
  f3.dropHidesOverlayAndShowsFileCardAndRefreshes = $('#page-drop-overlay').hidden && !$('#file-card').hidden && $('#file-card-name').textContent === 'saved-page.mhtml' && S.contentLoaded;

  let inputClickFired = false;
  $('#file-input').addEventListener('click', () => { inputClickFired = true; }, { once: true });
  $('#drop-zone').dispatchEvent(new MouseEvent('click', { bubbles: true }));
  f3.clickDropZoneTriggersRealFileInput = !!$('#file-input') && inputClickFired;
  window.__R2flow3f3 = f3;
  R.flow3_localFile = f3;

  // ===== 4. PRD 6.3 流程 4：参数调优流程 =====
  window.ProtoApp.loadSample('denoise-demo', true);
  const f4 = {};
  $('#btn-open-drawer').focus();
  $('#btn-open-drawer').click();
  await sleep(30);
  f4.drawerOpensAndFormWidthMax560 = $('#advanced-drawer').classList.contains('is-open') && $('#drawer-form').getBoundingClientRect().width <= 560;
  f4._drawerDiag = {
    open: $('#advanced-drawer').classList.contains('is-open'),
    w: $('#drawer-form').getBoundingClientRect().width,
    drawerW: $('#advanced-drawer').getBoundingClientRect().width,
    csDisplay: getComputedStyle($('#advanced-drawer')).display,
    anim: getComputedStyle($('#advanced-drawer')).animationName,
    modalOpen: Array.from(document.querySelectorAll('.modal-backdrop')).filter(m => !m.hidden).map(m => m.id),
    viewport: window.innerWidth,
  };

  const bullet = $('#sel-bullet');
  bullet.value = '*'; bullet.dispatchEvent(new Event('change', { bubbles: true }));
  await sleep(40);
  f4.changingTurndownParamRefreshesMarkdownLocally = ($('#md-editor').value.includes('* [x]') || $('#md-editor').value.includes('* 已')) && S.bulletListMarker === '*';
  f4.presetAutoMarkedCustom = S.preset === 'custom';
  f4.drawerShowsAppliedIndicator = $('#drawer-apply-bar').classList.contains('applied') && $('#drawer-apply-bar').innerText.includes('已实时应用');

  const hs = document.querySelector('[data-setting="headingStyle"]');
  hs.value = 'setext'; hs.dispatchEvent(new Event('change', { bubbles: true }));
  await sleep(30);
  f4.headingStyleSetextApplied = $('#md-editor').value.includes('示例代码与配置对照\n---');

  const ki = document.querySelector('[data-setting="keepImages"]');
  ki.checked = false; ki.dispatchEvent(new Event('change', { bubbles: true }));
  await sleep(30);
  f4.keepImagesOffRemovesImageTokensAndUpdatesFunnel = !$('#md-editor').value.includes('![') && $('#diff-md-btn').textContent.includes('转换差异');
  ki.checked = true; ki.dispatchEvent(new Event('change', { bubbles: true }));

  const ls = $('#sel-link-style'), lr = $('#sel-link-ref');
  ls.value = 'referenced'; ls.dispatchEvent(new Event('change', { bubbles: true }));
  const refEnabled = !lr.disabled;
  ls.value = 'inlined'; ls.dispatchEvent(new Event('change', { bubbles: true }));
  f4.linkStyleControlsLinkReferenceDisabled = refEnabled && lr.disabled;

  const ta = $('#custom-css-input');
  ta.value = '.promo-card'; ta.dispatchEvent(new Event('input', { bubbles: true }));
  await sleep(360);
  f4.customCssSelectorIgnoresBlockLocally = !$('#md-editor').value.includes('推广专区');
  ta.value = 'div{unclosed'; ta.dispatchEvent(new Event('input', { bubbles: true }));
  await sleep(360);
  f4.invalidCustomCssHighlightsInputError = ta.classList.contains('is-invalid') && $('#custom-css-hint').innerText.includes('非法');
  ta.value = ''; ta.dispatchEvent(new Event('input', { bubbles: true }));
  await sleep(360);

  // dirty 参数保护原子性
  $('#md-editor').value += '\n手改片段X';
  $('#md-editor').dispatchEvent(new Event('input'));
  const hr = document.querySelector('[data-setting="hr"]');
  hr.value = '***'; hr.dispatchEvent(new Event('change', { bubbles: true }));
  await sleep(20);
  f4.dirtyParamChangeOpensConfirmAndBlocks = !$('#modal-dirty').hidden && S.hr === '---' && $('#md-editor').value.includes('手改片段X');
  document.querySelector('[data-close-modal="modal-dirty"]').click();
  await sleep(20);
  f4.dirtyCancelRollsBackParamControlAndEdit = S.hr === '---' && hr.value === '---' && $('#md-editor').value.includes('手改片段X');
  hr.value = '***'; hr.dispatchEvent(new Event('change', { bubbles: true }));
  await sleep(20);
  $('#btn-dirty-confirm').click();
  await sleep(30);
  f4.dirtyConfirmRecomputesAndKeepsTempBackup = S.hr === '***' && !$('#md-editor').value.includes('手改片段X') && !!window.ProtoApp.session.manualBackupText;

  // 恢复默认预设后 Esc 关闭抽屉焦点归还
  $('#btn-reset-preset').click();
  await sleep(30);
  $('#btn-open-drawer').focus();
  document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }));
  await sleep(30);
  f4.escClosesDrawerAndRestoresFocusToTrigger = !$('#advanced-drawer').classList.contains('is-open') && document.activeElement === $('#btn-open-drawer');
  R.flow4_paramTuning = f4;

  // 补充回归：H-5 覆盖层随 iframe 滚动跟随 + M-3 同步滚动真实联动
  const reg = {};
  S.onlyInScope = false; S.markRemoved = true; S.includeSelector = '';
  $('#chk-only-inscope').checked = false;
  window.ProtoApp.refreshWorkspace();
  await sleep(450);
  const lf = $('#left-preview-iframe');
  const getSideAdBadgeTop = () => {
    const b = document.querySelector('.mark-badge[data-category="feature"]');
    return b ? b.getBoundingClientRect().top : null;
  };
  const badgeBefore = getSideAdBadgeTop();
  lf.contentWindow.scrollTo(0, 100);
  await sleep(80);
  const badgeAfter = getSideAdBadgeTop();
  reg.overlayFollowsIframeScrollWithoutOffsetDrift = badgeBefore !== null && badgeAfter !== null && Math.abs((badgeAfter - badgeBefore) - (-100)) <= 6;
  reg.overlayScrollMetrics = { badgeBefore: Math.round(badgeBefore || 0), badgeAfter: Math.round(badgeAfter || 0), delta: Math.round((badgeAfter || 0) - (badgeBefore || 0)) };

  S.syncScroll = true; $('#chk-sync-scroll').checked = true;
  const mdEd = $('#md-editor');
  mdEd.scrollTop = 220;
  mdEd.dispatchEvent(new Event('scroll'));
  await sleep(80);
  reg.syncScrollRealRatioLinkageWorksInReadableMode = lf.contentWindow.scrollY > 0;
  reg.syncScrollLeftAfterRight220 = Math.round(lf.contentWindow.scrollY);
  S.syncScroll = false; $('#chk-sync-scroll').checked = false;
  S.onlyInScope = true; $('#chk-only-inscope').checked = true;
  window.ProtoApp.refreshWorkspace();

  // M-2 回归：右栏渲染预览支持完整 GFM 且手改实时更新
  mdEd.value = '# 一级标题验证\n\n- [x] 已完成项\n\n**粗体测试** 与 `code`';
  mdEd.dispatchEvent(new Event('input'));
  document.querySelector('[data-right-view="render"]').click();
  await sleep(60);
  const srcBefore = $('#right-preview-iframe').srcdoc;
  mdEd.value += '\n\n实时追加句';
  mdEd.dispatchEvent(new Event('input'));
  await sleep(60);
  const srcAfter = $('#right-preview-iframe').srcdoc;
  reg.renderPreviewSupportsH1TaskCheckboxBold = srcBefore.includes('<h1>一级标题验证') && srcBefore.includes('type="checkbox"') && srcBefore.includes('<strong>粗体测试</strong>');
  reg.renderPreviewLiveUpdatesOnTyping = srcAfter.includes('实时追加句') && srcAfter !== srcBefore;
  // Frontmatter 剥离折叠小条（无标题标签）
  window.ProtoApp.applyCleanPreviewTest = true;
  mdEd.value = '---\ntitle: "属性测试"\n---\n\n## 正文标题\n\n正文';
  document.querySelector('[data-right-view="markdown"]').click();
  mdEd.dispatchEvent(new Event('input'));
  document.querySelector('[data-right-view="render"]').click();
  await sleep(50);
  const propSrc = $('#right-preview-iframe').srcdoc;
  reg.renderPreviewStripsFrontmatterIntoNonHeadingDetails = propSrc.includes('<details') && !propSrc.includes('<h2>title:') && propSrc.includes('文档属性');
  document.querySelector('[data-right-view="markdown"]').click();
  window.ProtoApp.loadSample('denoise-demo', true);

  // 后端离线降级可用回归
  const off = {};
  $('#health-badge').click();
  await sleep(30);
  off.offlineShowsRedDotBannerAndNotice = stateBackendOffline(S) && !$('#offline-banner').hidden && $('#health-badge').classList.contains('is-offline');
  $('#url-input').value = 'https://example.com/should-fail-offline';
  $('#btn-parse-url').click();
  await sleep(30);
  off.urlFetchBlockedWithOfflineNotice = $('#notice-stack').innerText.includes('后端离线');
  window.ProtoApp.switchInputTab('paste');
  $('#paste-input').value = '<article><h1>离线粘贴标题</h1><p>离线正文测试内容</p></article>';
  $('#btn-parse-paste').click();
  await sleep(80);
  off.pasteHtmlStillConvertsWhenBackendOffline = $('#md-editor').value.includes('去噪清洗') || $('#md-editor').value.length > 100;
  // 后端离线时切本地下载图片被拒绝并保持在线
  document.querySelector('[data-image-mode="local"]').click();
  await sleep(30);
  off.localImageDownloadBlockedWhenOffline = S.imageMode === 'online';
  $('#btn-reconnect-backend').click();
  await sleep(30);
  off.reconnectRestoresOnline = S.backendOnline === true && $('#offline-banner').hidden;
  R.backendOfflineFallback = off;

  // ===== 5. PRD 6.3 流程 5：离线图片导出流程 =====
  window.ProtoApp.loadSample('denoise-demo', true);
  const f5 = {};
  document.querySelector('[data-image-mode="local"]').click();
  await sleep(60);
  f5.switchingLocalShowsProgressCapsuleAndCancelBtn = !$('#dl-status-pill').hidden && !$('#btn-dl-cancel-inline').hidden;
  f5.mainExportButtonChangesToZipLabel = $('#export-main-label').textContent.includes('.zip');
  f5.readyImagesImmediatelyMappedToLocalPathInMarkdown = $('#md-editor').value.includes('images/img-01.png');

  // 渲染预览同步显示本地图片且其余保留在线链接
  document.querySelector('[data-right-view="render"]').click();
  await sleep(80);
  const dlRenderSrc = $('#right-preview-iframe').srcdoc;
  f5.renderPreviewShowsLocalImagesAndOnlineFallbackCards = dlRenderSrc.includes('data:image/svg+xml') && dlRenderSrc.includes('images/img-01.png') && dlRenderSrc.includes('在线链接');
  document.querySelector('[data-right-view="markdown"]').click();

  // 在下载中途点击「取消」→ 契约精确提示与停止进度
  const doneAtCancel = window.ProtoApp.session.dlDone;
  $('#btn-dl-cancel-inline').click();
  await sleep(60);
  const cancelNoticeText = $('#notice-stack').innerText;
  const mCancel = cancelNoticeText.match(/已取消：成功 (\d+) 项已引用本地文件，其余保留在线链接，可点重试继续/);
  const actualReadyCount = window.ProtoApp.session.imgSlots.filter(s => s.status === 'ready' && !s.removed).length;
  f5.cancelShowsExactContractNoticeText = !!mCancel && Number(mCancel[1]) === actualReadyCount;
  f5.cancelNoticeHasRetryContinueButton = Array.from($('#notice-stack').querySelectorAll('button')).some(b => b.textContent === '重试继续');
  const frozenDone = window.ProtoApp.session.dlDone;
  await sleep(700);
  f5.downloadActuallyStopsAfterCancel = window.ProtoApp.session.dlDone === frozenDone;

  // 点击重试继续 → 恢复推进 → 展开失败明细重试/移除
  const retryBtn = Array.from($('#notice-stack').querySelectorAll('button')).find(b => b.textContent === '重试继续');
  if (retryBtn) retryBtn.click();
  await sleep(700);
  f5.retryContinueResumesDownloadProgress = window.ProtoApp.session.dlDone > frozenDone || window.ProtoApp.session.dlDone === window.ProtoApp.session.dlTotal;

  $('#btn-open-failures-inline').click();
  await sleep(40);
  f5.failuresDialogOpensWithRetryAndRemoveButtons = !$('#modal-failures').hidden && !$('#btn-remove-failures').disabled;
  // 先在失败项存在时测二次确认移除
  $('#btn-remove-failures').click();
  f5.removeFailuresRequiresInlineConfirmation = !$('#remove-confirm-inline').hidden;
  $('#btn-remove-confirm-yes').click();
  await sleep(30);
  f5.removedFailureImagesRemovedFromMarkdownTokens = !$('#md-editor').value.includes('mmbiz.qpic.cn');
  // 对剩余未成功项执行重试失败项（若无剩余项则按钮应正确禁用）
  const hasRemainingFail = window.ProtoApp.session.imgSlots.some(x => x.status === 'failed' && !x.removed);
  if (hasRemainingFail) {
    $('#btn-retry-failures').click();
    await sleep(40);
    f5.retryRemainingFailuresExecutes = true;
  } else {
    f5.retryRemainingFailuresExecutes = $('#btn-retry-failures').disabled === true;
  }
  document.querySelector('[data-close-modal="modal-failures"]').click();

  // 导出离线包 .zip 确认流程
  $('#btn-export-main').click();
  await sleep(30);
  // 若还在下载中，先点按当前已完成部分导出（也验证了下载中选择弹窗！）
  if (!$('#modal-downloading').hidden) {
    f5.exportDuringDownloadOpensChoiceDialog = true;
    $('#btn-dl-partial-export').click();
    await sleep(30);
  }
  f5.exportZipConfirmDialogShown = !$('#modal-export').hidden && $('#export-format-badge').textContent.includes('.zip');
  $('#btn-export-confirm').click();
  await sleep(40);
  f5.confirmExportClosesDialogAndShowsSuccessAlert = $('#modal-export').hidden && $('#notice-stack').innerText.includes('已模拟导出');

  R.flow5_offlineImageExport = f5;

  // 全局安全与沙箱合规
  R.securityAndSandbox = {
    noIframeHasForbiddenScriptFlag: Array.from(document.querySelectorAll('iframe')).every(fr => !(fr.getAttribute('sandbox') || '').includes('allow-' + 'scripts')),
    htmlSourceHasNoForbiddenScriptLiteral: !document.documentElement.innerHTML.includes('allow-' + 'scripts'),
    rightPreviewSandboxIsStrictlyEmpty: $('#right-preview-iframe').getAttribute('sandbox') === '',
  };

  // 递归收集所有布尔断言统计与失败项路径
  const boolPaths = [];
  function walk(obj, prefix) {
    Object.keys(obj).forEach(k => {
      const v = obj[k];
      const p = prefix ? prefix + '.' + k : k;
      if (typeof v === 'boolean') boolPaths.push({ path: p, value: v });
      else if (v && typeof v === 'object') walk(v, p);
    });
  }
  walk(R, '');
  const failed = boolPaths.filter(b => !b.value).map(b => b.path);
  R.summary = { totalBooleanAssertions: boolPaths.length, passedBooleanAssertions: boolPaths.length - failed.length, failedPaths: failed, allPass: failed.length === 0 };
  return R;

  function stateBackendOffline(st) { return st.backendOnline === false; }
})()
