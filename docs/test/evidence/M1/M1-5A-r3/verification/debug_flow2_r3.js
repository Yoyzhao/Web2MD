(async () => {
  const sleep = (ms) => new Promise(r => setTimeout(r, ms));
  const $ = (s) => document.querySelector(s);
  const D = {};

  // 复刻 flow1：载入 URL 内容进入对比态
  $('#url-input').value = 'https://example.com/guide-prd';
  $('#btn-parse-url').click();
  await sleep(1500);
  D.contentLoaded = window.ProtoApp.state.contentLoaded;

  // 复刻 flow2 前半：进入点选
  window.ProtoApp.state.onlyInScope = true; $('#chk-only-inscope').checked = true;
  $('#btn-toggle-pick').click();
  await sleep(320);

  const f = $('#left-preview-iframe');
  const doc = f.contentDocument;
  D.docSameAtStart = f.contentDocument === doc;
  D.iframeSrcdocLen = (f.getAttribute('srcdoc') || '').length;

  const probe = (el, dx, dy, tag) => {
    const o = { tag, elConnected: !!(el && el.isConnected) };
    try { el.scrollIntoView({ block: 'center' }); o.scrolled = true; } catch (e) { o.scrollErr = String(e); }
    return o;
  };

  // 步骤 A：锁正文大框（应通过）
  let el = doc.getElementById('sim-article');
  let o = probe(el, 10, 4, 'lock-article');
  await sleep(25);
  let fr = f.getBoundingClientRect();
  let r = el.getBoundingClientRect();
  o.rect = { t: Math.round(r.top), l: Math.round(r.left), w: Math.round(r.width), h: Math.round(r.height) };
  o.fr = { t: Math.round(fr.top), l: Math.round(fr.left), w: Math.round(fr.width), h: Math.round(fr.height) };
  let x = r.left + 10, y = r.top + 4;
  o.point = { x: Math.round(x), y: Math.round(y) };
  o.hit = (() => { const h = doc.elementFromPoint(x, y); return h ? h.tagName + '.' + h.className : 'NULL'; })();
  $('#pick-catcher').dispatchEvent(new MouseEvent('mousemove', { bubbles: true, clientX: fr.left + x, clientY: fr.top + y }));
  await sleep(35);
  o.candidate = window.ProtoApp.session.currentCandidate
    ? window.ProtoApp.session.currentCandidate.tagName + '.' + window.ProtoApp.session.currentCandidate.className : 'NULL';
  D.stepA = o;

  $('#pick-catcher').dispatchEvent(new MouseEvent('click', { bubbles: true }));
  await sleep(50);
  D.afterLockIncludeSelector = window.ProtoApp.state.includeSelector;
  D.srcdocLenAfterLock = (f.getAttribute('srcdoc') || '').length;
  D.docSameAfterLock = f.contentDocument === doc;

  // 步骤 B：切排除，命中 promo-card（r3 失败点）
  document.querySelector('[data-point-mode="exclude"]').click();
  el = doc.querySelector('.promo-card');
  o = probe(el, 12, 5, 'exclude-promo');
  await sleep(25);
  fr = f.getBoundingClientRect();
  r = el.getBoundingClientRect();
  o.rect = { t: Math.round(r.top), l: Math.round(r.left), w: Math.round(r.width), h: Math.round(r.height) };
  o.iframeViewport = { w: Math.round(fr.width), h: Math.round(fr.height) };
  x = r.left + 12; y = r.top + 5;
  o.point = { x: Math.round(x), y: Math.round(y), insideViewport: x >= 0 && y >= 0 && x < fr.width && y < fr.height };
  o.hit = (() => { const h = doc.elementFromPoint(x, y); return h ? h.tagName + '.' + h.className : 'NULL'; })();
  o.topLayer = doc.elementsFromPoint(x, y).slice(0, 5).map(e => e.tagName + '.' + e.className);
  $('#pick-catcher').dispatchEvent(new MouseEvent('mousemove', { bubbles: true, clientX: fr.left + x, clientY: fr.top + y }));
  await sleep(35);
  o.candidate = window.ProtoApp.session.currentCandidate
    ? window.ProtoApp.session.currentCandidate.tagName + '.' + window.ProtoApp.session.currentCandidate.className : 'NULL';
  D.stepB = o;

  $('#pick-catcher').dispatchEvent(new MouseEvent('click', { bubbles: true }));
  await sleep(80);
  D.excludeStack = JSON.stringify(window.ProtoApp.state.pickedExcludeStack);
  D.mdHasPromo = $('#md-editor').value.includes('推广专区');
  D.docSameAtEnd = f.contentDocument === doc;
  return D;
})()
