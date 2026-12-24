from pathlib import Path

t_p = Path(r"E:\Desktop\Workspace2\Web2MD\docs\test\evidence\M1\M1-5A-r2\verification\r2_full_flow_test.js")
ts = t_p.read_text(encoding="utf-8")

old_move = """  const moveTo = async (el, dx = 14, dy = 5) => {
    const fr = $('#left-preview-iframe').getBoundingClientRect(); // 实时屏幕位置（锁定徽标出现会改变上方工具条高度）
    const r = el.getBoundingClientRect();
    $('#pick-catcher').dispatchEvent(new MouseEvent('mousemove', { bubbles: true, clientX: fr.left + r.left + dx, clientY: fr.top + r.top + dy }));
    await sleep(35);
  };"""
new_move = """  const moveTo = async (el, dx = 14, dy = 5) => {
    // 模拟真实用户：若目标块不在预览可视区内先滚动预览使其居中，再实时测量鼠标坐标
    try { el.scrollIntoView({ block: 'center' }); } catch (e) {}
    await sleep(25);
    const fr = $('#left-preview-iframe').getBoundingClientRect();
    const r = el.getBoundingClientRect();
    $('#pick-catcher').dispatchEvent(new MouseEvent('mousemove', { bubbles: true, clientX: fr.left + r.left + dx, clientY: fr.top + r.top + dy }));
    await sleep(35);
  };"""
assert ts.count(old_move) == 1
ts = ts.replace(old_move, new_move, 1)

old_assert = "f5.renderPreviewShowsLocalImagesAndOnlineFallbackCards = dlRenderSrc.includes('data:image/svg+xml') && dlRenderSrc.includes('本地图片已就绪') && dlRenderSrc.includes('在线链接');"
new_assert = "f5.renderPreviewShowsLocalImagesAndOnlineFallbackCards = dlRenderSrc.includes('data:image/svg+xml') && dlRenderSrc.includes('images/img-01.png') && dlRenderSrc.includes('在线链接');"
assert ts.count(old_assert) == 1
ts = ts.replace(old_assert, new_assert, 1)

t_p.write_text(ts, encoding="utf-8")
print("Test script scroll-into-view and image assertion fixed")
