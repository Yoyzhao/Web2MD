(async () => {
  const sleep = (ms) => new Promise(r => setTimeout(r, ms));
  const $ = (s) => document.querySelector(s);
  const S = window.ProtoApp.state;
  const out = {};

  // 1. 点选移到 promo 命中轨迹
  window.ProtoApp.loadSample('denoise-demo', true);
  S.onlyInScope = true; $('#chk-only-inscope').checked = true;
  $('#btn-toggle-pick').click();
  await sleep(350);
  const f = $('#left-preview-iframe');
  const doc = f.contentDocument;
  const fr = f.getBoundingClientRect();
  const promo = doc.querySelector('.promo-card');
  const pr = promo.getBoundingClientRect();
  const cx = fr.left + pr.left + 12, cy = fr.top + pr.top + 5;
  $('#pick-catcher').dispatchEvent(new MouseEvent('mousemove', { bubbles: true, clientX: cx, clientY: cy }));
  await sleep(40);
  document.querySelector('[data-point-mode="exclude"]').click();
  $('#pick-catcher').dispatchEvent(new MouseEvent('click', { bubbles: true }));
  await sleep(50);
  out.promoTrace = {
    iframeClientH: f.clientHeight,
    iframeTopOnScreen: Math.round(fr.top),
    promoTopInIframe: Math.round(pr.top),
    computedClientY: Math.round(cy),
    isPointInsideIframeViewport: (cy >= fr.top && cy <= fr.bottom),
    hitTagAtPoint: doc.elementFromPoint(cx - fr.left, cy - fr.top) ? doc.elementFromPoint(cx - fr.left, cy - fr.top).tagName + '.' + doc.elementFromPoint(cx - fr.left, cy - fr.top).className : 'NULL',
    hoverTagText: $('#pick-hover-tag').textContent,
    hoverTagDisplay: $('#pick-hover-tag').style.display,
    pickedStackAfterClick: S.pickedExcludeStack,
    subModeAfterClick: S.pointSubMode,
  };
  // 测 pre 与 p
  const pre = doc.querySelector('pre');
  const p1 = doc.querySelector('#sim-article > p');
  const prr = pre.getBoundingClientRect(), p1r = p1.getBoundingClientRect();
  out.elPositionsInIframe = { preTop: Math.round(prr.top), pTop: Math.round(p1r.top) };

  // 退出点选
  window.ProtoApp.exitPointSelect();

  // 2. 图片本地下载渲染预览 srcdoc
  window.ProtoApp.loadSample('denoise-demo', true);
  document.querySelector('[data-image-mode="local"]').click();
  await sleep(80);
  out.mdSnippetWithImg = $('#md-editor').value.split('\n').filter(l => l.includes('![')).join(' || ');
  document.querySelector('[data-right-view="render"]').click();
  await sleep(80);
  const src = $('#right-preview-iframe').srcdoc;
  out.renderSrcHasLocalSvg = src.includes('本地图片已就绪');
  out.renderSrcHasOnlineCard = src.includes('在线链接');
  out.renderSrcImgFragments = src.split('\n').filter(s => s.includes('img-fig') || s.includes('img-online-card')).map(s => s.slice(0, 140));
  document.querySelector('[data-right-view="markdown"]').click();
  document.querySelector('[data-image-mode="online"]').click();
  return out;
})()
