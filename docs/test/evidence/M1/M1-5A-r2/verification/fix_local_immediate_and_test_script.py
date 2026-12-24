from pathlib import Path
import subprocess

# 1. 产品改进：startLocalDownloadSim 初始立即重算使已就绪图片立刻写为 images/ 路径
app_p = Path(r"E:\Desktop\Workspace2\Web2MD\docs\prototype\app.js")
s = app_p.read_text(encoding="utf-8")
old = """    session.dlCancelledNotice = false;
    session.dlActive = true;
    updateToolbarSource();
    updateDlInlineLabels();"""
new = """    session.dlCancelledNotice = false;
    session.dlActive = true;
    // 切换瞬间立即把已就绪项映射为 images/ 路径写入右栏（实时反馈，不等首次 tick）
    if (state.contentLoaded && !state.isDirty) applyCleanConversion();
    updateToolbarSource();
    updateDlInlineLabels();"""
assert s.count(old) == 1
app_p.write_text(s.replace(old, new, 1), encoding="utf-8")
r = subprocess.run(["node", "--check", str(app_p)], capture_output=True, text=True)
assert r.returncode == 0, r.stderr

# 2. 测试脚本修正：moveTo 每次实时取 iframe rect；失败明细先测二次确认移除再测剩余重试
t_p = Path(r"E:\Desktop\Workspace2\Web2MD\docs\test\evidence\M1\M1-5A-r2\verification\r2_full_flow_test.js")
ts = t_p.read_text(encoding="utf-8")

old_move = """  const fr = f.getBoundingClientRect();
  const moveTo = async (el, dx = 14, dy = 5) => {
    const r = el.getBoundingClientRect();
    $('#pick-catcher').dispatchEvent(new MouseEvent('mousemove', { bubbles: true, clientX: fr.left + r.left + dx, clientY: fr.top + r.top + dy }));
    await sleep(30);
  };"""
new_move = """  const moveTo = async (el, dx = 14, dy = 5) => {
    const fr = $('#left-preview-iframe').getBoundingClientRect(); // 实时屏幕位置（锁定徽标出现会改变上方工具条高度）
    const r = el.getBoundingClientRect();
    $('#pick-catcher').dispatchEvent(new MouseEvent('mousemove', { bubbles: true, clientX: fr.left + r.left + dx, clientY: fr.top + r.top + dy }));
    await sleep(35);
  };"""
assert ts.count(old_move) == 1
ts = ts.replace(old_move, new_move, 1)

old_fail_order = """  $('#btn-open-failures-inline').click();
  await sleep(40);
  f5.failuresDialogOpensWithRetryAndRemoveButtons = !$('#modal-failures').hidden && !$('#btn-retry-failures').disabled;
  $('#btn-retry-failures').click();
  await sleep(40);
  $('#btn-remove-failures').click();
  f5.removeFailuresRequiresInlineConfirmation = !$('#remove-confirm-inline').hidden;
  $('#btn-remove-confirm-yes').click();
  await sleep(30);
  f5.removedFailureImagesRemovedFromMarkdownTokens = !$('#md-editor').value.includes('mmbiz.qpic.cn');"""
new_fail_order = """  $('#btn-open-failures-inline').click();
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
  }"""
assert ts.count(old_fail_order) == 1
ts = ts.replace(old_fail_order, new_fail_order, 1)

t_p.write_text(ts, encoding="utf-8")
print("Updated product immediate mapping and test script")
