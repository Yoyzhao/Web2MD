(() => {
  const f = document.getElementById('left-preview-iframe');
  return {
    onlyInScope: ProtoApp.state.onlyInScope,
    sandbox: f.getAttribute('sandbox'),
    srcdocHasMark: (f.srcdoc || '').indexOf('data-mark-key') >= 0,
    srcdocLastInApp: (f._lastSrcdoc || '').indexOf('data-mark-key') >= 0,
    docHasMark: f.contentDocument.body.innerHTML.indexOf('data-mark-key') >= 0,
    srcdocLen: (f.srcdoc || '').length,
    _lastLen: (f._lastSrcdoc || '').length,
    bodyHead: f.contentDocument.body.innerHTML.slice(0, 260),
    markBadgeCount: document.querySelectorAll('.mark-badge').length,
  };
})()
