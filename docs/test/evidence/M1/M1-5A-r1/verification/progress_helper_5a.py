# -*- coding: utf-8 -*-
"""5A 阶段 project-progress.md 安全原子更新辅助函数（每次写盘前断言替换次数）。"""
from __future__ import annotations

import datetime
from pathlib import Path

ROOT = Path(r"E:\Desktop\Workspace2\Web2MD").resolve()
PROG = ROOT / "docs/plan/project-progress.md"


def now_str() -> str:
    return datetime.datetime.now().astimezone().strftime("%Y-%m-%d %H:%M")


def now_hm() -> str:
    return datetime.datetime.now().astimezone().strftime("%H:%M")


def load() -> str:
    return PROG.read_text(encoding="utf-8")


def save(text: str) -> None:
    text = re_sub_last_update(text)
    PROG.write_text(text, encoding="utf-8")


def re_sub_last_update(text: str) -> str:
    import re
    return re.sub(r"\| 最后更新 \| [^\n]*\|", f"| 最后更新 | {now_str()}（UTC+8） |", text, count=1)


def set_stage_row(text: str, stage_code: str, status: str, verif: str, note: str) -> str:
    import re
    lines = text.splitlines()
    out = []
    hits = 0
    for l in lines:
        if l.startswith(f"| {stage_code} |"):
            parts = [p.strip() for p in l.strip().strip("|").split("|")]
            # 阶段概览行格式：| 5A | 前端原型设计 | 待启动 | 未提交 | 备注 |
            assert len(parts) >= 4, l
            parts[2] = status
            parts[3] = verif
            parts = parts[:4] + [note]
            l = "| " + " | ".join(parts) + " |"
            hits += 1
        out.append(l)
    assert hits == 1, f"stage {stage_code} row hits={hits}"
    return "\n".join(out) + ("\n" if text.endswith("\n") else "")


def set_task_status(text: str, tid: str, status: str, actual: str | None = None, evidence: str | None = None, next_step: str | None = None) -> str:
    import re
    assert status in ("待开发", "开发中", "已完成"), status
    # 1) 总表行
    pattern = rf"^\| {tid} \| ([^\n]+?) \| ([^\n]+?) \| 待开发 \| ([^\n]+?) \| ([^\n]+?) \| ([^\n]+?) \|$"
    m = re.search(pattern, text, flags=re.M)
    if m:
        text = re.sub(pattern, f"| {tid} | {m.group(1)} | {m.group(2)} | {status} | {m.group(3)} | {m.group(4)} | {m.group(5)} |", text, count=1, flags=re.M)
    else:
        # 非待开发状态：宽松匹配并替换第 4 列
        mpat = rf"^\| {tid} \| ([^\n]+?)$"
        mm = re.search(mpat, text, flags=re.M)
        assert mm, f"master row for {tid} missing"
        cells = [c.strip() for c in mm.group(0).strip().strip("|").split("|")]
        assert len(cells) == 7
        cells[3] = status
        text = re.sub(mpat, "| " + " | ".join(cells) + " |", text, count=1, flags=re.M)

    # 2) 调度块字段
    anchor = f'<a id="{tid.lower()}-调度"></a>'
    s = text.index(anchor)
    nxt = text.find("<a id=\"t-", s + len(anchor))
    end = nxt if nxt != -1 else text.index("\n## 模块索引", s)
    blk = text[s:end]
    if actual is not None or evidence is not None:
        em = re.search(r"^- \*\*预期产出 / 实际产出 / 验证证据\*\*：(.*)$", blk, flags=re.M)
        assert em, f"no output line in {tid}"
        old_val = em.group(1)
        pre_part = old_val.split("；实际产出：")[0]
        new_actual = actual if actual is not None else ("进行中（开发中）" if status == "开发中" else "未产生（待开发）")
        new_evid = evidence if evidence is not None else "未验证（待执行）"
        new_line = f"- **预期产出 / 实际产出 / 验证证据**：{pre_part}；实际产出：{new_actual}；验证证据：{new_evid}"
        blk = blk.replace(em.group(0), new_line, 1)
    if next_step is not None:
        nm = re.search(r"^- \*\*阻塞 / 下一步\*\*：(.*)$", blk, flags=re.M)
        assert nm
        blk = blk.replace(nm.group(0), f"- **阻塞 / 下一步**：{next_step}", 1)
    return text[:s] + blk + text[end:]


def replace_between(text: str, start_marker: str, end_marker: str, new_block: str) -> str:
    a = text.index(start_marker)
    b = text.index(end_marker, a + len(start_marker))
    return text[:a] + new_block + text[b:]


def update_top_5a(text: str, mode: str, hm: str, extra_note: str = "") -> str:
    """mode: 'running' 或 'submit'"""
    if mode == "running":
        cur = f"""## 当前入口

| 交付线 / 版本 | 能试什么、从哪里进入 | 预期结果 | 已知限制 / 待决定事项 | 下一验收节点 | 依据 / 更新时间 |
|---|---|---|---|---|---|
| M1 / v1.0.0（5A 原型阶段） | 步骤 1-2、3、4 已验收通过；步骤 5A 原型设计中（`docs/prototype/` 原型文件） | 交付可交互静态原型 `docs/prototype/index.html`、token 样张 `tokens.html` 与唯一权威设计入口 `docs/prototype/index.md`（含视觉与组件映射说明）并提交 `M1-5A-r1` 验收 | 当前处于步骤 5A（`进行中 + 未提交`）；**授权仅限 5A 原型设计，未授权进入 5B 或在 `web/` 编写生产代码**；本次原型用内存模拟数据，不接真实后端或 Turndown | 步骤 5A 前端原型设计验收（`M1-5A-r1`） | 用户 2026-12-24 指令“进入步骤 5A”（见「用户确认记录」），更新于 {hm}（UTC+8） |

**Agent 接手**：先读 `docs/rules/project-rules.md` 与本页，再读 [STEP-5A.md](tasks/M1/STEP-5A.md) 和 [project-dev-plan.md](project-dev-plan.md)。**步骤 1-2、3、4 均已验收通过**（步骤 4 为 `M1-4-r2`，52 个任务基线）。当前正在执行**步骤 5A（前端原型设计）**，用户授权原话为“进入步骤 5A”（标准路径，`multi_agent: false` 单 Agent 串行，无托管）。按 `6-frontend-rules.md` 使用原生 HTML/CSS/JS 静态代码原型在 `docs/prototype/` 构建（零外部 CDN、零 `web/` 生产改动、原型文件可交互），唯一权威设计入口为 `docs/prototype/index.md`。浏览器验证统一用 Chrome DevTools MCP 的 `isolatedContext`（无痕隔离，不加载用户插件与缓存），验证结束关闭测试页；截图与报告归档到 `docs/test/evidence/M1/M1-5A-r1/`。完成后提交 `M1-5A-r1` 停在 `待验收 + 待结论`，**不得自动进入 5B**。

"""
        todo_rows = """| 类型 | 编号 | 一句话 | 对下一步的影响 | 链接 |
|---|---|---|---|---|
| 任务 | 步骤 5A 原型 | 执行 5A 三个任务 `T-001`～`T-003` 并在隔离浏览器完成视觉/交互走查与证据归档 | 全部通过质量门控后提交 `M1-5A-r1` 验收；未获用户验收通过前不进入 5B | [STEP-5A.md](tasks/M1/STEP-5A.md) |"""
        gate = f"- **当前阶段门控**：步骤 1-2、3、4 均已验收通过。当前阶段 5A 处于 `进行中 + 未提交`（开始于用户 2026-12-24 指令“进入步骤 5A”）。用户本次授权仅覆盖 5A 原型设计，**不含进入步骤 5B、初始化 `web/package.json` 或在 `web/src/` 写生产代码、执行 Git 提交或 `git push` 的授权**。完成后按标准路径提交 `M1-5A-r1` 并停在 `待验收 + 待结论`。"
        if extra_note:
            todo_rows = f"""| 类型 | 编号 | 一句话 | 对下一步的影响 | 链接 |
|---|---|---|---|---|
| 当前任务 | 步骤 5A 原型 | 当前进度：{extra_note} | 按 T-001 → T-002 → T-003 串行推进，完成后提交 `M1-5A-r1` 验收 | [STEP-5A.md](tasks/M1/STEP-5A.md) |"""
    else:
        cur = f"""## 当前入口

| 交付线 / 版本 | 能试什么、从哪里进入 | 预期结果 | 已知限制 / 待决定事项 | 下一验收节点 | 依据 / 更新时间 |
|---|---|---|---|---|---|
| M1 / v1.0.0（5A 原型已提交验收） | **可本地打开试用原型**：用浏览器直接打开 `docs/prototype/index.html`（完整可点击原型）与 `docs/prototype/tokens.html`（设计 token 与组件样张）；设计与交互规格见 [index.md](../prototype/index.md) | 审阅页面布局骨架、浅色开发者工具视觉基调、三色标记语义、点选浮条与主流程交互草案，确认后作为 5B 细化与 5C 实现的 UI 基线 | 处于步骤 5A `待验收 + 待结论`；原型为静态模拟数据演示（不接真实后端/Turndown，下载/导出为模拟提示）；**未包含进入 5B 授权** | 步骤 5A 用户验收（`M1-5A-r1`） | [M1-5A-r1](#m1-5a-r1)，更新于 {hm}（UTC+8） |

**Agent 接手**：先读 `docs/rules/project-rules.md` 与本页，再读 [index.md](../prototype/index.md) 和 [STEP-5A.md](tasks/M1/STEP-5A.md)。步骤 1-2、3、4 已验收通过，步骤 5A 已提交 [M1-5A-r1](#m1-5a-r1) 等待用户验收（不可变提交快照位于 `docs/test/evidence/M1/M1-5A-r1/submission-snapshot/`）。在用户明确回复 5A 验收通过并授权进入 5B 前，**不得启动 5B、不得写 `web/` 生产代码或初始化包清单**。若用户提出视觉或交互修改意见，在当前步骤 5A 内修订后新建递增修订（如 `M1-5A-r2`）重新提交验收，不覆盖历史记录。

"""
        todo_rows = """| 类型 | 编号 | 一句话 | 对下一步的影响 | 链接 |
|---|---|---|---|---|
| 阶段门控 | M1-5A-r1 | 步骤 5A 前端原型设计已提交用户验收，等待审阅原型与交互草案并给出结论 | 阻塞步骤 5B 启动；用户明确通过并授权进入 5B 后从 `T-004` 启动 | [M1-5A-r1](#m1-5a-r1) |"""
        gate = f"- **当前阶段门控**：步骤 1-2、3、4 均已验收通过。当前阶段 5A 提交修订 `M1-5A-r1` 处于 `待验收 + 待结论`（2026-12-24 {hm} 提交）；用户此前的“进入步骤 5A”授权不含进入 5B、写 `web/` 生产代码、Git 提交或 `git push` 的授权。须待用户对 `M1-5A-r1` 明确验收通过并授权进入 5B 后方可继续。"

    text = replace_between(text, "## 当前入口", "## 待办与下一步总览", cur)
    text = replace_between(text, "| 类型 | 编号 | 一句话 | 对下一步的影响 | 链接 |", "## 项目概览", todo_rows + "\n\n---\n\n")
    text = replace_between(text, "- **当前阶段门控**：", "\n", gate)
    return text


def append_confirm_and_snapshot(text: str, confirm_row: str | None, snap_block: str | None) -> str:
    if confirm_row:
        uc_hdr = text.index("## 用户确认记录")
        u_end = text.index("\n## 任务池", uc_hdr)
        pos = text.rfind("\n| 2026-12-24 ", uc_hdr, u_end)
        line_end = text.index("\n", pos + 1)
        text = text[:line_end] + "\n" + confirm_row + text[line_end:]
    if snap_block:
        text = text.rstrip() + "\n\n" + snap_block + "\n"
    return text
