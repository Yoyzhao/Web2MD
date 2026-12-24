(() => {
  return Array.from(document.querySelectorAll('.chip, .mark-badge')).map(e => {
    const r = e.getBoundingClientRect();
    return `${e.className.slice(0,10)}|${(e.textContent||'').slice(0,12)}|t=${Math.round(r.top)},l=${Math.round(r.left)},w=${Math.round(r.width)},h=${Math.round(r.height)},parent=${e.parentElement.id || e.parentElement.className}`;
  }).join('\n');
})()
