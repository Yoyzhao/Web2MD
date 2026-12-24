from pathlib import Path
import subprocess

p = Path(r"E:\Desktop\Workspace2\Web2MD\docs\prototype\app.js")
s = p.read_text(encoding="utf-8")
old = """    $('#drawer-form').addEventListener('change', function (e) {
      const el = e.target.closest('[data-setting]');
      if (!el) return;
      const key = el.getAttribute('data-setting');
      if (key === 'customCssSelectors') return; // 由 input 防抖处理
      const val = el.type === 'checkbox' ? el.checked : el.value;
      applySettingChange(key, val, function (prevSnap) { syncSettingControlsFromState(); });
    });"""
new = """    $('#drawer-form').addEventListener('change', function (e) {
      const el = e.target.closest('[data-setting]');
      if (!el) return;
      const key = el.getAttribute('data-setting');
      if (key === 'customCssSelectors') return; // 由 input 防抖处理
      const val = el.type === 'checkbox' ? el.checked : el.value;
      applySettingChange(key, val, function (prevSnap) { syncSettingControlsFromState(); });
    }, true); // 捕获阶段监听：兼容冒泡与非冒泡派发"""
assert s.count(old) == 1
p.write_text(s.replace(old, new, 1), encoding="utf-8")
r = subprocess.run(["node", "--check", str(p)], capture_output=True, text=True)
assert r.returncode == 0, r.stderr
print("Drawer change delegated in capture phase OK")
