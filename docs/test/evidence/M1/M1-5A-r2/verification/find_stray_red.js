(() => {
  const els = Array.from(document.querySelectorAll('.chip, .mark-badge, .alert'));
  return els.map(e => {
    const r = e.getBoundingClientRect();
    return { cls: e.className, text: (e.textContent || '').slice(0, 28), top: Math.round(r.top), left: Math.round(r.left), w: Math.round(r.width), h: Math.round(r.height) };
  });
})()
