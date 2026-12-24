from pathlib import Path
import subprocess

p = Path(r"E:\Desktop\Workspace2\Web2MD\docs\prototype\app.js")
s = p.read_text(encoding="utf-8")

old = """  function bindLeftIframeScroll() {
    const f = $('#left-preview-iframe');
    if (!f.contentWindow) return;
    f.contentWindow.addEventListener('scroll', function () {
      // 滚动时只更新已有覆盖框坐标（不重建 DOM）
      positionOverlays();
      if (state.syncScroll && !session.syncLock) syncScrollFromLeft();
    }, { passive: true });
  }"""
new = """  function bindLeftIframeScroll() {
    const f = $('#left-preview-iframe');
    // 仅在同源可读沙箱（allow-same-origin）下才能安全读取/监听 iframe 内部滚动；sandbox="" 下跨源访问会抛 SecurityError
    if (f.getAttribute('sandbox') !== 'allow-same-origin' || !isReadablePreview() || !f.contentWindow) return;
    try {
      f.contentWindow.addEventListener('scroll', function () {
        positionOverlays();
        if (state.syncScroll && !session.syncLock) syncScrollFromLeft();
      }, { passive: true });
    } catch (err) { /* 跨源沙箱安全跳过 */ }
  }"""
assert s.count(old) == 1
s = s.replace(old, new, 1)

old_sc = """    $('#chk-sync-scroll').addEventListener('change', function () {
      state.syncScroll = this.checked;
      showToast(state.syncScroll ? '已开启同步滚动：左右滚动将按比例联动' : '已关闭同步滚动');
    });"""
new_sc = """    $('#chk-sync-scroll').addEventListener('change', function () {
      state.syncScroll = this.checked;
      if (state.syncScroll && $('#left-preview-iframe').getAttribute('sandbox') !== 'allow-same-origin') {
        showToast('已开启同步滚动（左栏最严沙箱隔离下，切到完整原网页对照即可实时比例联动）');
      } else {
        showToast(state.syncScroll ? '已开启同步滚动：左右滚动将按比例联动' : '已关闭同步滚动');
      }
    });"""
assert s.count(old_sc) == 1
s = s.replace(old_sc, new_sc, 1)

# 同步滚动从右栏向沙箱 "" 左栏滚动时同样保护 try/catch（syncScrollFromRight 已有 try/catch 保护，核实确认）
p.write_text(s, encoding="utf-8")
r = subprocess.run(["node", "--check", str(p)], capture_output=True, text=True)
assert r.returncode == 0, r.stderr
print("Sandbox scroll guard fixed and syntax OK")
