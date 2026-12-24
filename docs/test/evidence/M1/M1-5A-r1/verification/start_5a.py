# -*- coding: utf-8 -*-
"""登记进入步骤 5A 授权，阶段 5A 转 进行中+未提交，T-001 转 开发中。"""
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))
import progress_helper_5a as h  # noqa: E402

text = h.load()
hm = h.now_hm()
text = h.set_stage_row(text, "5A", "进行中", "未提交", f"用户 2026-12-24 指令“进入步骤 5A”（{hm} 启动，未提交验收修订）")
text = h.set_task_status(text, "T-001", "开发中", actual="进行中（编写 token 样式、对比度脚本与组件样张）", next_step="当前开发中：编写 `docs/prototype/styles.css` 与对比度核算脚本。")
confirm = f"| 2026-12-24 {hm} | 进入步骤 5A 前端原型设计授权 | 基线 | 允许执行步骤 5A 三个原型任务（T-001～T-003），在 `docs/prototype/` 构建静态可交互原型并提交 `M1-5A-r1` 验收；不含进入 5B、写 `web/` 生产代码、Git 提交或 push 授权 | 用户原话“进入步骤 5A” |"
snap = f"""### 2026-12-24 {hm} 进度快照

**当前进度**：步骤 5A（前端原型设计）启动，任务 `T-001` 开发中、`T-002`/`T-003` 待开发；前置步骤 1-2、3、4 均已验收通过。

**已完成**：
- 步骤 4 计划与任务拆解基线（`M1-4-r2`）验收通过并完成本地 Git 提交 `0dbe0f5`（用户已确认）。

**进行中**：
- `T-001` 设计 Token、色彩对比度与基础组件样式原型。

**下一步**：
- 完成 `T-001` 并自验通过后依次推进 `T-002`、`T-003`，全阶段通过门控后提交 `M1-5A-r1` 验收。

**风险与阻塞**：
- 无阻塞；本次授权不含进入 5B、写生产代码或 Git 提交/push。

**关键决策/变更**：
- 原型采用原生 HTML/CSS/JS 代码原型落 `docs/prototype/`（遵循 `STEP-5A.md` 已验收路径），并以 `docs/prototype/index.md` 作为唯一权威设计入口满足 `6-frontend-rules.md` 入口要求；零外部 CDN。

**验证与验收状态**：
- 5A 业务验证尚未执行；后续用 Python 对比度脚本与 Chrome DevTools MCP `isolatedContext` 无痕隔离实测。"""

text = h.update_top_5a(text, "running", hm, extra_note="T-001 开发中；T-002、T-003 待开发")
text = h.append_confirm_and_snapshot(text, confirm, snap)
h.save(text)
print(f"5A started at {hm}; T-001 -> 开发中")
