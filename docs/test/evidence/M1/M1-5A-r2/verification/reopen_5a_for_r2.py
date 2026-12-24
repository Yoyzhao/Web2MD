# -*- coding: utf-8 -*-
"""登记 M1-5A-r1 未通过（用户视觉反馈 + 复核门控问题），阶段退回进行中，任务重开为开发中。"""
from pathlib import Path
import sys

VER = Path(r"E:\Desktop\Workspace2\Web2MD\docs\test\evidence\M1\M1-5A-r2\verification")
sys.path.insert(0, str(VER))

# 复用 r1 的进度辅助函数（只 import，不改 r1 文件）
sys.path.insert(0, r"E:\Desktop\Workspace2\Web2MD\docs\test\evidence\M1\M1-5A-r1\verification")
import progress_helper_5a as h

text = h.load()
hm = h.now_hm()

# 1. r1 验收记录结论更新为未通过（保留 r1 历史原文与提交快照不变，按门控如实记录后续复核与用户反馈结论）
old_conc = "- **结论**：`待结论 / 无 / 无`（无历史通过回退，待用户审阅后给出结论）"
new_conc = (
    "- **结论**：`未通过 / 用户 L3 视觉反馈 + Agent 复核发现门控问题 / 新建修订 M1-5A-r2`（原提交快照 `docs/test/evidence/M1/M1-5A-r1/submission-snapshot/` 保持不变；"
    "2026-12-24 用户试用反馈“布局与UI有点丑，没有设计感，而且信息密度较大，按钮和功能难以区分，字体有点偏小。重新优化设计布局与UI”，"
    "同轮只读复核另发现必验 L2 按自定流程顶替 PRD 6.3 原文流程、本地文件导入无控件绑定、抽屉参数调优未接线、URL/图片加载取消态缺失、覆盖层滚动不跟随等问题，原验证记录中“已通过”的 L2 结论按门控失效处理）"
)
assert text.count(old_conc) == 1
text = text.replace(old_conc, new_conc, 1)

# 2. 阶段 5A 退回 进行中 | 未提交
text = h.set_stage_row(text, "5A", "进行中", "未提交", "2026-12-24 因用户视觉修改意见与复核门控问题退回修订（`M1-5A-r1` 未通过保留历史快照），正在重做布局与 UI 并闭环复核问题，完成后提交 `M1-5A-r2`")

# 3. T-001、T-002、T-003 重开退回开发中（同一未交付里程碑内重开合规）
reasons = {
    "T-001": "按用户视觉反馈放大基础字号并优化字体/间距/组件 token，同步更新 tokens.html 与对比度复核",
    "T-002": "重构顶部命令台布局（图标化 Tab、大输入框、眉标分组配置、导出动作分离、次级安全折叠项）降低信息密度、强化主次",
    "T-003": "重做横跨双栏缩略图空态与工作区视觉；按 PRD 6.3 原文五条流程补齐文件导入/拖拽遮罩、抽屉实时调优、URL 与图片取消态、覆盖层滚动跟随、点选粒度状态一致与 GFM 渲染预览",
}
for tid, rsn in reasons.items():
    text = h.set_task_status(text, tid, "开发中", actual=f"退回开发中（{rsn}）", next_step=f"当前开发中：{rsn}")

# 4. 用户确认记录追加原话（保留视觉反馈原话原文，去掉插件指令噪音）
uc_anchor = "## 用户确认记录"
uc_pos = text.index(uc_anchor)
# 在确认记录表末尾追加一行
import re
next_hdr = text.index("\n## ", uc_pos + len(uc_anchor))
uc_sec = text[uc_pos:next_hdr]
last_row_m = None
for m in re.finditer(r"^\| 2026-12-24 .*$", uc_sec, flags=re.M):
    last_row_m = m
assert last_row_m is not None
row_end = uc_pos + last_row_m.end()
user_row = (
    f"\n| 2026-12-24 {hm} | 5A | 用户原话：“布局与UI有点丑，没有设计感，而且信息密度较大，按钮和功能难以区分，字体有点偏小。重新优化设计布局与UI”"
    "（同轮并要求检查复核；另指定使用 frontend-design 插件能力） | `M1-5A-r1` 视觉/L3 未通过验收，结合只读复核门控问题在步骤 5A 内修订并新建 `M1-5A-r2`；未授权进入 5B 或 Git 提交 |"
)
text = text[:row_end] + user_row + text[row_end:]

# 5. 顶部当前入口/待办/门控更新为修订进行中
text = h.update_top_5a(text, "running", hm, extra_note="M1-5A-r1 因视觉反馈与复核问题未通过；正在重做布局 UI 并闭环 PRD 6.3 原文流程")
text = text.rstrip() + f"\n\n| 2026-12-24 {hm} | 步骤 5A 修订重开（r1 未通过保留快照） | 用户视觉反馈与只读复核发现门控问题，T-001～T-003 退回开发中 | [STEP-5A.md](tasks/M1/STEP-5A.md) |\n"
h.save(text)

# 6. STEP-5A.md 任务标题状态不变（STEP 不维护任务状态），但 T-003 验证表将在重测后统一重写第 6/7 列
print("Recorded r1 rejection and reopened T-001..T-003 for revision M1-5A-r2")
