# -*- coding: utf-8 -*-
"""步骤 4 待验收提交失效处理（M1-4-r1 -> 进行中+未提交），并扫描旧任务数据中的 T 编号引用位置。"""
from __future__ import annotations

import datetime
import re
from pathlib import Path

ROOT = Path(r"E:\Desktop\Workspace2\Web2MD").resolve()
PROG = ROOT / "docs/plan/project-progress.md"
OLD_VER = ROOT / "docs/test/evidence/M1/M1-4-r1/verification"


def scan_old_refs() -> None:
    import sys
    sys.path.insert(0, str(OLD_VER))
    from tasks_data_a import TASKS_A
    from tasks_data_b import TASKS_B
    from tasks_data_c import TASKS_C
    from tasks_data_d import TASKS_D
    from tasks_data_e import TASKS_E

    all_old = TASKS_A + TASKS_B + TASKS_C + TASKS_D + TASKS_E
    print("=== 旧任务数据非 deps 字段中的 T-xxx 引用扫描 ===")

    def walk(obj, path):
        if isinstance(obj, str):
            refs = re.findall(r"T-\d{3}", obj)
            if refs and not path.endswith(".deps"):
                print(f"  {path}: {refs} -> {obj[:110]}")
        elif isinstance(obj, (list, tuple)):
            for i, x in enumerate(obj):
                walk(x, f"{path}[{i}]")
        elif isinstance(obj, dict):
            for k, v in obj.items():
                if k == "id":
                    continue
                walk(v, f"{path}.{k}")

    for t in all_old:
        walk(t, t["id"])


def invalidate() -> None:
    now = datetime.datetime.now().astimezone()
    now_hm = now.strftime("%H:%M")
    text = PROG.read_text(encoding="utf-8")

    # 1. 阶段 4 行转回 进行中 + 未提交
    s4_pattern = r"^\| 4 \| 任务拆解 \| 待验收 \| 待结论 \|[^\n]*\|$"
    assert len(re.findall(s4_pattern, text, flags=re.M)) == 1, "stage 4 row not in expected 待验收 state"
    text = re.sub(
        s4_pattern,
        f"| 4 | 任务拆解 | 进行中 | 未提交 | `M1-4-r1` 经复核发现问题失效（2026-12-24 {now_hm}），正按用户选项 A 修订为 `M1-4-r2` |",
        text,
        count=1,
        flags=re.M,
    )

    # 2. M1-4-r1 提交事件追加失效说明（保留原结论字段、原哈希与原快照引用不动）
    anchor = '<a id="m1-4-r1"></a>'
    s = text.index(anchor)
    e = text.index("\n---", s)
    rec = text[s:e]
    ce_m = re.search(r"^- \*\*提交事件\*\*：(.*)$", rec, flags=re.M)
    assert ce_m, "M1-4-r1 提交事件 line missing"
    old_ce = ce_m.group(0)
    new_ce = old_ce + (
        f"；2026-12-24 {now_hm}（UTC+8）用户指令“检查复核”后完成独立交叉复核（对照 `api-contract.md` 数据字典与 `tech-arch.md`），"
        "确认 `M1-4-r1` 存在 5 项高严重度与 6 项中严重度实质问题（多处字段名/枚举值与数据字典不符、`denoiseHiddenFloat`/`denoiseFeatureDensity` 开关逻辑漏写、"
        "API-4 并发返回顺序与缓存独立 TTL 规则漏写、契约 2.5/2.6 安全头与客户端超时/JSON 25MB 上限漏项、超大任务粒度与 URL 真实链路验证后置）。"
        "用户明确回复“选项 A，全量修订并拆细超大任务，同时把 URL 真实链路验证前置”，按 `22-stage-gates.md`「待验收提交失效」将 `M1-4-r1` 作废为历史提交，"
        "阶段 4 转为 `进行中 + 未提交`（原提交材料哈希与不可变快照目录 `docs/test/evidence/M1/M1-4-r1/submission-snapshot/` 保留不覆盖，原结论字段保持未获通过的历史事实），"
        "完成修订后重提后继修订 `M1-4-r2`"
    )
    rec_new = rec.replace(old_ce, new_ce, 1)
    text = text[:s] + rec_new + text[e:]

    # 3. 用户确认记录追加选项 A 授权行
    uc_hdr = text.index("| 2026-12-24 17:30 | 进入步骤 4 任务拆解授权 |")
    line_end = text.index("\n", uc_hdr)
    confirm_row = (
        f"\n| 2026-12-24 {now_hm} | 步骤 4 复核修订授权（选项 A） | 基线 | "
        "确认复核结论并授权全量修订任务拆解与开发计划：修复全部 11 项复核问题，拆分超大任务使单任务保持单一可验证交付物，"
        "并依据 `22-stage-gates.md`「业务切片的真实链路验证」将 URL 切片两侧实现与开发期真实链路验证前置（5C/5D 整阶段仍各自验收一次）；"
        "修订完成后以 `M1-4-r2` 重新提请步骤 4 验收，不含进入 5A 授权 | "
        "用户原话“选项 A，全量修订并拆细超大任务，同时把 URL 真实链路验证前置” |"
    )
    text = text[:line_end] + confirm_row + text[line_end:]

    # 4. 顶部当前入口与风险门控同步为修订进行中（保留 M1-4-r1 历史锚点引用）
    cur_start = text.index("## 当前入口")
    cur_end = text.index("## 待办与下一步总览")
    cur_block = f"""## 当前入口

| 交付线 / 版本 | 能试什么、从哪里进入 | 预期结果 | 已知限制 / 待决定事项 | 下一验收节点 | 依据 / 更新时间 |
|---|---|---|---|---|---|
| M1 / v1.0.0（未开始编码） | 尚无可运行应用；`M1-4-r1` 计划经只读复核发现实质问题已按门控失效；步骤 4 正按用户确认的选项 A 进行全量修订 | 产出修订后的 `M1-4-r2`：契约字段/枚举全对齐、补全漏项与开关、拆细超大任务并将 URL 切片真实链路验证前置，重新提交步骤 4 验收 | 处于步骤 4 修订期（`进行中 + 未提交`）；无业务代码可试用，不含进入 5A 或编码授权 | 修订后的 `M1-4-r2` 步骤 4 用户验收 | [M1-4-r1](#m1-4-r1)（已失效保留历史）；修订授权见「用户确认记录」2026-12-24 {now_hm} 行 |

**Agent 接手**：先读 `docs/rules/project-rules.md` 与本页。当前正在执行步骤 4 复核修订（用户明确选择“选项 A，全量修订并拆细超大任务，同时把 URL 真实链路验证前置”）。原提交 [M1-4-r1](#m1-4-r1) 已失效（其不可变快照保留在 `docs/test/evidence/M1/M1-4-r1/submission-snapshot/` 不覆盖）；本轮修订在持久目录 `docs/test/evidence/M1/M1-4-r2/` 生成新计划、任务卡与验证脚本。修订后须重跑全部终检（含新增的数据字典字段/枚举自动比对检查），以 `M1-4-r2` 提交 `待验收 + 待结论` 并停在步骤 4，**不得自动进入 5A、写业务源码或初始化包清单/锁文件**。

"""
    text = text[:cur_start] + cur_block + text[cur_end:]

    # 待办总览同步
    t_start = text.index("| 类型 | 编号 | 一句话 | 对下一步的影响 | 链接 |")
    t_end = text.index("## 项目概览")
    todo_rows = f"""| 类型 | 编号 | 一句话 | 对下一步的影响 | 链接 |
|---|---|---|---|---|
| 当前阶段任务 | 步骤 4 修订（选项 A） | 按复核结果全量修订契约字段/枚举/开关/安全头超时项，拆细超大任务并前置 URL 真实链路验证，重提 `M1-4-r2` | 修订与终检完成前不提交验收、不启动 5A；完成后提交 `M1-4-r2` 待用户验收 | [M1-4-r1 失效事件](#m1-4-r1) |"""
    text = text[:t_start] + todo_rows + "\n\n---\n\n" + text[t_end:]

    text = re.sub(r"\| 最后更新 \| [^\n]*\|", f"| 最后更新 | 2026-12-24 {now_hm}（UTC+8） |", text, count=1)

    gate_pos = text.index("- **当前阶段门控**：")
    gate_end = text.index("\n", gate_pos)
    gate_new = (
        f"- **当前阶段门控**：步骤 1-2（PRD v0.7）与步骤 3（技术架构，`M1-3-r2`）均已验收通过。当前阶段 4 处于 `进行中 + 未提交`"
        f"（原提交 `M1-4-r1` 于 2026-12-24 {now_hm} 因复核问题按「待验收提交失效」作废）。用户本次授权为“选项 A，全量修订并拆细超大任务，同时把 URL 真实链路验证前置”，"
        "**仅覆盖步骤 4 计划修订与重提 `M1-4-r2` 验收，不含进入步骤 5A、写业务源码、初始化 `web/package.json`/`server/pyproject.toml` 或 Git 提交的授权**。"
    )
    text = text[:gate_pos] + gate_new + text[gate_end:]

    PROG.write_text(text, encoding="utf-8")
    print(f"INVALIDATED M1-4-r1 at 2026-12-24 {now_hm}; stage 4 -> 进行中 + 未提交")


if __name__ == "__main__":
    invalidate()
    scan_old_refs()
