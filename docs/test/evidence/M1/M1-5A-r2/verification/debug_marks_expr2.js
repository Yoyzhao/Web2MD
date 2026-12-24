(() => {
  const f = document.getElementById('left-preview-iframe');
  const doc = f.contentDocument;
  const before = {
    keysInDoc: Array.from(doc.querySelectorAll('[data-mark-key]')).map(e => e.getAttribute('data-mark-key')),
    qsTopNav: !!doc.querySelector('[data-mark-key="top-nav"]'),
    badgeCountBefore: document.querySelectorAll('.mark-badge').length,
  };
  // 手动触发一次取消再开启“标记已去噪区域”看 drawOverlays 结果
  const chk = document.getElementById('chk-mark-removed');
  chk.checked = false; chk.dispatchEvent(new Event('change'));
  chk.checked = true; chk.dispatchEvent(new Event('change'));
  return {
    before,
    afterToggleBadges: Array.from(document.querySelectorAll('.mark-badge')).map(b => b.textContent),
    layerChildCount: document.getElementById('overlay-layer').children.length,
    layerFirst300: document.getElementById('overlay-layer').innerHTML.slice(0, 300),
  };
})()
