from pathlib import Path

VER = Path(r"E:\Desktop\Workspace2\Web2MD\docs\test\evidence\M1\M1-5A-r1\verification")
p = VER / "t003_js_part.py"
js = p.read_text(encoding="utf-8")

old_block = """      if (iframe.getAttribute('sandbox') !== targetSandbox) {
        const clone = iframe.cloneNode(false);
        clone.setAttribute('sandbox', targetSandbox);
        clone.id = 'left-preview-iframe';
        clone.dataset.keyPrefix = targetSandbox ? 'sandbox-dom-' : 'sandbox-isolated-';
        iframe.parentNode.replaceChild(clone, iframe);
        clone.srcdoc = html;
        clone.addEventListener('load', function () { drawOverlays(); });
      } else {
        iframe.dataset.keyPrefix = targetSandbox ? 'sandbox-dom-' : 'sandbox-isolated-';
        iframe.srcdoc = html;
      }"""

new_block = """      if (iframe.getAttribute('sandbox') !== targetSandbox) {
        const clone = iframe.cloneNode(false);
        clone.setAttribute('sandbox', targetSandbox);
        clone.id = 'left-preview-iframe';
        clone.dataset.keyPrefix = targetSandbox ? 'sandbox-dom-' : 'sandbox-isolated-';
        clone._lastSrcdoc = html;
        session.hoverEl = null; session.currentCandidate = null;
        iframe.parentNode.replaceChild(clone, iframe);
        clone.addEventListener('load', function () { drawOverlays(); });
        clone.srcdoc = html;
      } else if (iframe._lastSrcdoc !== html) {
        iframe.dataset.keyPrefix = targetSandbox ? 'sandbox-dom-' : 'sandbox-isolated-';
        iframe._lastSrcdoc = html;
        session.hoverEl = null; session.currentCandidate = null;
        iframe.addEventListener('load', function onL() { iframe.removeEventListener('load', onL); drawOverlays(); });
        iframe.srcdoc = html;
      }"""
assert js.count(old_block) == 1, f"count={js.count(old_block)}"
p.write_text(js.replace(old_block, new_block, 1), encoding="utf-8")
print("srcdoc cache fix applied")
