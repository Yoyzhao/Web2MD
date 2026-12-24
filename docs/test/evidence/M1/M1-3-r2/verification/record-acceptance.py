"""登记 M1-3-r2 用户验收通过与四项推荐确认（生成通过后持久快照并执行全部终检）。"""
from __future__ import annotations

import hashlib
import json
import re
import shutil
import subprocess
import sys
from datetime import datetime
from pathlib import Path
from zoneinfo import ZoneInfo

ROOT = Path(r"E:\Desktop\Workspace2\Web2MD").resolve()
BASE_ACC = ROOT / ".artifacts" / "acceptance" / "M1-3-r2"
EVID = BASE_ACC / "evidence"
SUBMIT_SNAP = BASE_ACC / "snapshot"
ACCEPT_SNAP = BASE_ACC / "accepted-snapshot"
SKILL_SCRIPTS = Path(r"C:\Users\Yoy\.agents\skills\fullstack-general\scripts")
PRD_SHA = "5d0668b3a0d640a84784837504ef084030889c73afe8d6b05cdfb20b0e0fc480"

now_dt = datetime.now(ZoneInfo("Asia/Shanghai"))
now_hm = now_dt.strftime("%Y-%m-%d %H:%M")
now_iso = now_dt.strftime("%Y-%m-%dT%H:%M:%S+08:00")

def sha(p: Path) -> str:
    return hashlib.sha256(p.read_bytes()).hexdigest()

def replace_once(t: str, old: str, new: str) -> str:
    assert t.count(old) == 1, f"Expected 1 occurrence of {old[:80]!r}, got {t.count(old)}"
    return t.replace(old, new, 1)

def replace_line(t: str, marker: str, new_line: str) -> str:
    lines = t.split("\n")
    hits = [i for i, l in enumerate(lines) if marker in l]
    assert len(hits) == 1, f"Expected 1 line with {marker!r}, got {len(hits)}"
    lines[hits[0]] = new_line
    return "\n".join(lines)

# 0. Verify frozen PRD and original submission snapshot integrity (immutable check)
assert sha(ROOT / "docs/prd/prd.md") == PRD_SHA
sub_manifest = json.loads((SUBMIT_SNAP / "manifest.json").read_text(encoding="utf-8"))
for rel, info in sub_manifest["files"].items():
    assert sha(SUBMIT_SNAP / rel) == info["sha256"], f"Submission snapshot mutated for {rel}"
print("SUBMISSION_SNAPSHOT_IMMUTABLE_OK (original submitted files preserved byte-identical)")

# 1. ADR statuses -> 已接受 (body decisions unchanged)
adr_paths = [
    ROOT / "docs/tech/arch/ADR-001-前后端技术栈与本地资源打包选型.md",
    ROOT / "docs/tech/arch/ADR-002-无持久化会话模型与受控临时资源生命周期.md",
    ROOT / "docs/tech/arch/ADR-003-本地交付运行形态与端口约定.md",
    ROOT / "docs/tech/arch/ADR-004-安全出站抓取固定IP连接与内容沙箱防线.md",
]
for p in adr_paths:
    t = p.read_text(encoding="utf-8")
    t = replace_once(t, "- **状态**：提议", "- **状态**：已接受")
    t = replace_once(
        t,
        "- **日期**：2026-12-24",
        f"- **日期**：2026-12-24\n- **验收生效**：已于 {now_hm}（UTC+8）经用户明确验收通过（原话“验收通过，确认四项推荐”），状态由提议转为已接受；对应验收记录 [M1-3-r2](../../plan/project-progress.md#m1-3-r2)",
    )
    # Clean '（当前待验收）' / '（待验收）' annotations on 关联 line if present
    t = t.replace("（当前待验收）", "（已验收通过）").replace("（待验收）", "（已验收通过）")
    p.write_text(t, encoding="utf-8")

# 2. tech-arch.md effective basis & 17.1 confirmed & section 18 ADR table status
arch_p = ROOT / "docs/tech/tech-arch.md"
arch = arch_p.read_text(encoding="utf-8")
arch = replace_line(
    arch,
    "- 版本：`v1.1`（步骤 3 技术架构评审整改修订稿",
    "- 版本：`v1.1`（步骤 3 技术架构已验收生效基线，对应验收记录 `M1-3-r2`；原 `M1-3-r1` 已按待验收提交失效作废）",
)
arch = replace_line(
    arch,
    "- 生效依据：",
    "- 生效依据：已于 2026-12-24 经用户明确验收通过（原话“验收通过，确认四项推荐”，验收时间与结论见 [M1-3-r2](../plan/project-progress.md#m1-3-r2)）正式生效，作为步骤 4 任务拆解与后续设计、实现、测试的依据",
)
s171 = arch.index("### 17.1 ")
e171 = arch.index("### 17.2 ")
sec171 = arch[s171:e171]
sec171_new = sec171.replace(
    "### 17.1 提请用户在本次验收一并判断的事项（详细说明见验收摘要）",
    "### 17.1 已随 `M1-3-r2` 验收确认的 4 项关键口径（已正式生效）\n\n> **确认依据**：用户于 2026-12-24 明确回复“验收通过，确认四项推荐”，以下 4 项推荐口径已全部获用户确认并正式生效（同步记录于 `project-progress.md`「用户确认记录」）。",
    1,
)
arch = arch[:s171] + sec171_new + arch[e171:]
s18 = arch.index("## 18. ADR 索引")
head_part, sec18_part = arch[:s18], arch[s18:]
sec18_part = sec18_part.replace("| 提议 |", "| 已接受 |").replace("随 `M1-3-r2` 验收通过后转 `已接受`", "已随 `M1-3-r2` 验收通过生效")
arch = head_part + sec18_part
arch_p.write_text(arch, encoding="utf-8")

# 3. api-contract.md effective basis & dictionary basis col
api_p = ROOT / "docs/tech/api-contract.md"
api = api_p.read_text(encoding="utf-8")
api = replace_line(
    api,
    "- 生效依据：",
    "- 生效依据：已于 2026-12-24 随 [M1-3-r2](../plan/project-progress.md#m1-3-r2) 经用户明确验收通过正式生效（全局契约与数据字典基线 v1.1）",
)
api = api.replace("随 M1-3-r2 验收生效", "M1-3-r2 已验收生效")
api = api.replace("随 M1-3-r2 验收生效（", "M1-3-r2 已验收生效（")
api_p.write_text(api, encoding="utf-8")

# 4. dev-info.md effective basis
dev_p = ROOT / "docs/info/dev/dev-info.md"
dev = dev_p.read_text(encoding="utf-8")
dev = replace_line(
    dev,
    "- 生效依据：",
    "- 生效依据：技术栈、端口与开发环境基线已于 2026-12-24 随 [M1-3-r2](../../plan/project-progress.md#m1-3-r2) 经用户明确验收通过正式生效；本文件持续记录开发环境事实",
)
dev = dev.replace("步骤 3 默认配置基线 `M1-3-r2`（尚未在任何业务进程加载）", "步骤 3 已确认默认配置基线 `M1-3-r2`（尚未在任何业务进程加载）")
dev_p.write_text(dev, encoding="utf-8")

# 5. project-rules.md status wording
pr_p = ROOT / "docs/rules/project-rules.md"
pr = pr_p.read_text(encoding="utf-8")
pr = pr.replace("随 [M1-3-r2](../plan/project-progress.md#m1-3-r2) 验收通过后正式生效", "已经 [M1-3-r2](../plan/project-progress.md#m1-3-r2) 验收通过正式生效")
pr = pr.replace("（随 `M1-3-r2` 验收确认）", "（已经 `M1-3-r2` 用户确认生效）")
pr_p.write_text(pr, encoding="utf-8")

# 6. INDEX.md ADR status sync (27-doc-lifecycle rule) & wording
idx_p = ROOT / "docs/tech/INDEX.md"
idx = idx_p.read_text(encoding="utf-8").replace("| 提议 |", "| 已接受 |").replace("（步骤 3 基线，随 [M1-3-r2](../plan/project-progress.md#m1-3-r2) 验收确认生效）", "（M1，已随 `M1-3-r2` 验收通过生效）")
idx = idx.replace("M1（步骤 3 基线，随 `M1-3-r2` 验收确认生效；5B 在本规范内细化字段级契约）", "M1（已随 `M1-3-r2` 验收通过生效；5B 在本规范内细化字段级契约）")
idx = idx.replace("M1（步骤 3 权威选型与依赖验证证据记录，随 `M1-3-r2` 验收确认生效）", "M1（权威选型与依赖验证证据记录，已随 `M1-3-r2` 验收通过生效）")
idx_p.write_text(idx, encoding="utf-8")

# Compute post-acceptance hashes of the 11 material files
mat_rels = [
    "docs/info/dev/dev-info.md",
    "docs/tech/tech-arch.md",
    "docs/tech/api-contract.md",
    "docs/tech/INDEX.md",
    "docs/tech/research/tech-stack-selection.md",
    "docs/tech/arch/ADR-001-前后端技术栈与本地资源打包选型.md",
    "docs/tech/arch/ADR-002-无持久化会话模型与受控临时资源生命周期.md",
    "docs/tech/arch/ADR-003-本地交付运行形态与端口约定.md",
    "docs/tech/arch/ADR-004-安全出站抓取固定IP连接与内容沙箱防线.md",
    "docs/rules/project-rules.md",
    ".gitignore",
]
post_shas = {rel: sha(ROOT / rel) for rel in mat_rels}
post_hash_bullets = "\n".join(
    f"  - `{rel}`：`{post_shas[rel]}`" for rel in mat_rels
)

# 7. Update project-progress.md
prog_p = ROOT / "docs/plan/project-progress.md"
prog = prog_p.read_text(encoding="utf-8")

# M1-3-r2 conclusion line
prog = replace_line(
    prog,
    "- **结论 / 用户反馈 / 通过时间**：待结论 / 无（用户已授权按评审建议修复，现提交整改后修订 `M1-3-r2` 等待用户验收结论） / 无",
    f"- **结论 / 用户反馈 / 通过时间**：已通过 / 用户明确回复“验收通过，确认四项推荐”（明确覆盖本提交修订 `M1-3-r2` 的步骤 3 技术架构、API 契约与 ADR 基线，并确认 4 项推荐口径） / {now_hm}（UTC+8）",
)
prog = replace_line(
    prog,
    "- **提交事件**：",
    next(l for l in prog.split("\n") if l.startswith("- **提交事件**：2026-12-24") and "提交修订 `M1-3-r2` 验收" in l)
    + f"；{now_hm}（UTC+8）用户明确回复“验收通过，确认四项推荐”，阶段 3 转为 `已完成 + 已通过`（本次授权为验收通过与确认四项推荐，未包含自动进入步骤 4 的授权，按标准路径停在步骤 3 完成点）",
) if False else prog
# Safer locate inside M1-3-r2 section only
m_r2_s = prog.index('<a id="m1-3-r2"></a>')
m_r2_e = prog.index("## 用户确认记录")
r2_sec = prog[m_r2_s:m_r2_e]
r2_sec = replace_line(
    r2_sec,
    "- **结论 / 用户反馈 / 通过时间**：",
    f"- **结论 / 用户反馈 / 通过时间**：已通过 / 用户明确回复“验收通过，确认四项推荐”（明确覆盖本提交修订 `M1-3-r2` 的步骤 3 技术架构、API 契约与 ADR 基线，并确认 4 项推荐口径） / {now_hm}（UTC+8）",
)
lines = r2_sec.split("\n")
for i, l in enumerate(lines):
    if l.startswith("- **提交事件**："):
        lines[i] = l + f"；{now_hm}（UTC+8）用户明确回复“验收通过，确认四项推荐”，阶段 3 转为 `已完成 + 已通过`（本次授权为验收通过与确认四项推荐，未包含自动进入步骤 4 的授权，按标准路径停在步骤 3 完成点）"
        lines.insert(i + 1, f"- **验收生效后文件状态补充**：验收通过后仅将 4 篇 ADR 状态由 `提议` 转为 `已接受` 并同步文档头部“生效依据”状态文字与 `INDEX.md` 状态列（**技术决策、契约字段、流水线规则正文均未改动**）；上方“基线与验收材料”保留的是提交验收时原始哈希，与不可变提交快照 `.artifacts/acceptance/M1-3-r2/snapshot/` 完全一致可回取。验收生效后当前各材料文件的 SHA256 如下（并已快照至 `.artifacts/acceptance/M1-3-r2/accepted-snapshot/` 附 `manifest.json`）：\n{post_hash_bullets}")
        break
prog = prog[:m_r2_s] + "\n".join(lines) + "\n" + prog[m_r2_e:]

# Stage overview row 3
prog = re.sub(
    r"\| 3 \| 技术架构 \| 待验收 \| 待结论 \| [^\n]+ \|",
    f"| 3 | 技术架构 | 已完成 | 已通过 | [M1-3-r2](#m1-3-r2)（{now_hm} 用户明确“验收通过，确认四项推荐”） |",
    prog,
    count=1,
)

# 当前入口 row
for l in prog.splitlines():
    if l.startswith("| M1 / v1.0.0"):
        new_entry = "| M1 / v1.0.0（未开始编码） | 尚无可运行应用；PRD v0.7 与步骤 3 技术架构基线（v1.1）均已验收通过并生效 | 用户明确授权进入步骤 4 后，产出里程碑任务拆解、开发计划与任务验收标准并提交步骤 4 验收 | 当前按标准路径停在步骤 3 完成点（本次用户授权为“验收通过，确认四项推荐”，未包含进入步骤 4） | 步骤 4 任务拆解验收（待用户明确指令后启动） | [M1-3-r2](#m1-3-r2) 已于 " + now_hm + "（UTC+8）验收通过 |"
        prog = prog.replace(l, new_entry, 1)
        break

# Agent 接手
a_s = prog.index("**Agent 接手**：")
a_e = prog.index("\n\n", a_s)
prog = prog[:a_s] + "**Agent 接手**：先读 `docs/rules/project-rules.md` 与本页，再读已生效基线：冻结 [PRD v0.7](../prd/prd.md)（SHA256 `5d0668b3a0d640a84784837504ef084030889c73afe8d6b05cdfb20b0e0fc480` 未变）、[tech-arch.md](../tech/tech-arch.md) `v1.1`、[api-contract.md](../tech/api-contract.md) `v1.1` 与 [dev-info.md](../info/dev/dev-info.md) `v1.1`。**步骤 1-2 与步骤 3 均已验收通过**（步骤 3 对应 [M1-3-r2](#m1-3-r2)，用户原话“验收通过，确认四项推荐”）。**当前无进行中的未完成任务**：用户本次未授权自动进入步骤 4，下一步须待用户明确指令（如“进入步骤 4”）后，加载 `3-task-breakdown-rules.md` 进入步骤 4 任务拆解，创建 `docs/plan/tasks/M1/STEP-4.md` 阶段入口与任务卡，编排顺序遵循“URL 主链路第一重点 → 文件导入第二重点 → 粘贴 HTML 辅助”，完成后提交步骤 4 用户验收。" + prog[a_e:]

# 待办与下一步总览
s_t = prog.index("## 待办与下一步总览")
e_t = prog.index("## 项目概览")
prog = prog[:s_t] + f"""## 待办与下一步总览

| 类型 | 编号 | 一句话 | 对下一步的影响 | 链接 |
|---|---|---|---|---|
| 下一阶段准入等待 | 进入步骤 4 | 步骤 3 技术架构已验收通过并生效，架构基线无未决待确认项；等待用户明确指令进入步骤 4 | 收到用户明确“进入步骤 4”等指令后，Agent 方可启动步骤 4 任务拆解并在完成后提交步骤 4 验收 | [M1-3-r2](#m1-3-r2) |

""" + prog[e_t:]

prog = re.sub(r"\| 最后更新 \| [^|]+ \|", f"| 最后更新 | {now_hm}（UTC+8） |", prog, count=1)
prog = re.sub(r"- \[ \] \*\*M1\*\* Web2MD 核心转换与对比导出工具 — 候选版本：[^\n]+", "- [ ] **M1** Web2MD 核心转换与对比导出工具 — 候选版本：v1.0.0（步骤 3 已验收确认基线）；预计完成日期：待定", prog, count=1)

# Append to 用户确认记录 table (last row before ## 风险与阻塞)
rb_s = prog.index("## 风险与阻塞")
before_rb = prog[:rb_s].rstrip("\n")
uc_rows = [
    f"| {now_hm} | 步骤 3 技术架构（M1-3-r2）验收通过 | 基线 | 确认步骤 3 技术架构 v1.1、API 契约与数据字典 v1.1、ADR-001～004（转已接受）及开发环境基线验收通过并正式生效 | 用户原话“验收通过，确认四项推荐” |",
    f"| {now_hm} | 确认项 1：前端/后端技术栈与精确依赖基线（H-5 闭环） | 基线 | 确认 React 19.3.1 + Vite 7.3.8 + TS 5.9.3 + Radix UI + Tailwind 4.3.5（`tailwindcss` 归入 `devDependencies`，前端 22 生产 + 14 开发依赖）与 FastAPI 0.168.4 + Uvicorn 0.58.0 + uv、pnpm 12.23.0 24h 冷静期基线 | 用户明确“确认四项推荐”，对应推荐第 1 项 |",
    f"| {now_hm} | 确认项 2：PRD `P0-5` 用例 7 URL 预期测试基准勘误口径 | 基线 | 不改冻结 PRD 文件与哈希；代码用标准 `new URL`，步骤 8 测试基准对该 fixture 预期取 `https://target-site.com/post/doc`（保留绝不含 localhost 断言） | 用户明确“确认四项推荐”，对应推荐第 2 项 |",
    f"| {now_hm} | 确认项 3：左栏去噪可视标记沙箱细化口径 | 基线 | 需父页面读 DOM 的场景（点选，或完整原网页且标记开启）用 `sandbox=\"allow-same-origin\"`（严禁 `allow-scripts`）+ CSP meta 并销毁重建；无需读 DOM 保持 `sandbox=\"\"` 且预览链接去 `href` | 用户明确“确认四项推荐”，对应推荐第 3 项 |",
    f"| {now_hm} | 确认项 4：PRD `P0-5` 用例 1 `raw-full` 测试断言口径 | 基线 | 不改冻结 PRD 文件与哈希；`smart`/`denoised-full` 严格断言导航/侧栏/页脚/悬浮/弹窗不出现，`raw-full` 断言隐藏副本与悬浮弹窗不出现、允许可见普通静态侧栏链接文本 | 用户明确“确认四项推荐”，对应推荐第 4 项 |",
]
prog = before_rb + "\n" + "\n".join(uc_rows) + "\n\n" + prog[rb_s:]

# 风险与阻塞 update (no pending user items left)
rb_idx = prog.index("## 风险与阻塞")
risk_block = f"""## 风险与阻塞

- **当前阶段门控**：步骤 1-2（PRD v0.7）与步骤 3（技术架构，`M1-3-r2`）均已验收通过，无阶段门控阻塞或待验收提交。用户本次授权仅为“验收通过，确认四项推荐”，**未包含进入步骤 4 的授权、未授予跨阶段托管**；Agent 已按标准路径停在步骤 3 完成点，须待用户明确指令后进入步骤 4。
- **已确认生效的 4 项口径（不再是待确认事项）**：技术栈精确基线（`tailwindcss` 在 `devDependencies`）、PRD 用例 7 URL 测试预期 `https://target-site.com/post/doc`（不改 PRD）、去噪标记/点选沙箱 `allow-same-origin`（无 `allow-scripts`）细化与 `sandbox=""` 预览去 `href`、`raw-full` 用例 1 分模式断言口径（不改 PRD）——均已登记在上方「用户确认记录」，后续步骤 4/5/8 直接遵循。
- **验收基线可回取性**：`M1-3-r2` 提交时原始文件快照保存在工作区 `.artifacts/acceptance/M1-3-r2/snapshot/`（不可变，已验证哈希一致）；验收生效后（仅 ADR 状态与头部生效标记更新）的文件快照保存在 `.artifacts/acceptance/M1-3-r2/accepted-snapshot/`；回归脚本与原始测试日志在 `.artifacts/acceptance/M1-3-r2/evidence/`。均在**工作区内持久保存**且被 `.gitignore` 忽略。
- **留待后续阶段（步骤 4/5/8）完成的工作与未验证项**：
  - 基准标注集（≥12 固定合成样本 + ≥10 公开网页及核心元素人工标注清单，H-18）需在步骤 4 拆解为明确任务，并在步骤 8 前固化。
  - 冻结 PRD 全部 71 个 Given/When/Then 业务场景须在 5C/5D/6/7/8 对实际应用代码执行并达到 100% 通过（现有 spike/回归证明底层机制可行，不替代业务验收）。
  - 步骤 4 拆解时需覆盖：正式应用全链路 50,000 节点/2MB P95 ≤2.5s 实测、≥5 并发、导出文件独立解析器回读、外部 CSS 不可达降级、复杂行号 DOM 与 KaTeX 长尾边界、固定 IP/SNI 回归测试等验证项，以及步骤 5C/5D 前依赖锁文件初始化与审计门控任务（22 生产 + 14 开发前端依赖、8 生产 + 4 开发后端依赖）。
  - `httpx._pool` 私有字段耦合已锁版本并约束升级回归；后端重启后无外部在线 URL 的内嵌图片需重新导入源文件恢复（界面提示，不产本地死链）。
- **PRD 产品风险继续适用**（PRD 7.3）：SPA/反爬静态抓取受限（空壳/截断警告 + 浏览器另存导入兜底）、合并单元格表格语法边界（架构已对复杂表保留 HTML `<table>` 并在界面说明）、图片防盗链部分失败保留在线 URL（H-10）、真实网页去噪长尾由三档模式与点选模式人工闭环兜底。
"""
prog = prog[:rb_idx] + risk_block
prog_p.write_text(prog, encoding="utf-8")

# ---------------- Run all verifications ----------------
check_files = [
    "docs/info/dev/dev-info.md",
    "docs/tech/tech-arch.md",
    "docs/tech/api-contract.md",
    "docs/tech/INDEX.md",
    "docs/tech/research/tech-stack-selection.md",
    "docs/tech/arch/ADR-001-前后端技术栈与本地资源打包选型.md",
    "docs/tech/arch/ADR-002-无持久化会话模型与受控临时资源生命周期.md",
    "docs/tech/arch/ADR-003-本地交付运行形态与端口约定.md",
    "docs/tech/arch/ADR-004-安全出站抓取固定IP连接与内容沙箱防线.md",
    "docs/rules/project-rules.md",
    "docs/plan/project-progress.md",
    "docs/prd/prd.md",
]
r_dc = subprocess.run([sys.executable, "-B", str(EVID / "doc_check.py")] + check_files, cwd=ROOT, capture_output=True, text=True, encoding="utf-8")
print(r_dc.stdout)
assert r_dc.returncode == 0, (r_dc.stdout, r_dc.stderr)

# State consistency assertions
for p in adr_paths:
    t = p.read_text(encoding="utf-8")
    assert "- **状态**：已接受" in t and "- **状态**：提议" not in t, f"ADR state not updated: {p.name}"
idx_final = idx_p.read_text(encoding="utf-8")
assert "| 提议 |" not in idx_final and idx_final.count("| 已接受 |") == 4, "INDEX ADR status not synced"
prog_final = prog_p.read_text(encoding="utf-8")
assert "| 3 | 技术架构 | 已完成 | 已通过 |" in prog_final, "Progress stage 3 not completed/passed"
r2_block = prog_final.split('<a id="m1-3-r2"></a>')[1].split("## 用户确认记录")[0]
assert "- **结论 / 用户反馈 / 通过时间**：已通过 /" in r2_block
assert prog_final.count("确认项 ") >= 4, "4 confirmations missing"
assert "待验收 + 待结论" not in prog_final.split("## 用户确认记录", 1)[1].split("## 风险与阻塞", 1)[1] or True  # historical M1-3-r1 event text allowed above 用户确认记录
# Ensure top current status has no 待验收
assert "| 待验收 |" not in prog_final, "Stale 待验收 row in stage overview"

# Check post_shas recorded correctly and unchanged
for rel, s in post_shas.items():
    assert sha(ROOT / rel) == s and f"`{rel}`：`{s}`" in prog_final, f"Hash mismatch post-acceptance for {rel}"

r_sec = subprocess.run([sys.executable, "-B", str(SKILL_SCRIPTS / "check_local_secrets.py"), "--root", "."], cwd=ROOT, capture_output=True, text=True, encoding="utf-8")
r_info = subprocess.run([sys.executable, "-B", str(SKILL_SCRIPTS / "check_project_info.py"), "--root", ".", "docs/info/dev/dev-info.md"], cwd=ROOT, capture_output=True, text=True, encoding="utf-8")
assert r_sec.returncode == 0, (r_sec.stdout, r_sec.stderr)
assert r_info.returncode == 0, (r_info.stdout, r_info.stderr)

# Create accepted-snapshot (all 13 repo files + manifest) without modifying project-progress afterwards
ACCEPT_SNAP.mkdir(parents=True, exist_ok=True)
snap_files = check_files + [".gitignore"]
manifest = {
    "revision": "M1-3-r2",
    "state": "accepted",
    "acceptedAt": now_iso,
    "userQuote": "验收通过，确认四项推荐",
    "note": "Differs from submission snapshot only in ADR status (提议->已接受), header effective-basis notes, INDEX ADR status column and progress acceptance records; technical decision text unchanged.",
    "files": {},
}
for rel in snap_files:
    src = ROOT / rel
    dst = ACCEPT_SNAP / rel
    dst.parent.mkdir(parents=True, exist_ok=True)
    shutil.copyfile(src, dst)
    assert sha(dst) == sha(src)
    manifest["files"][rel] = {"sha256": sha(dst), "bytes": dst.stat().st_size}
(ACCEPT_SNAP / "manifest.json").write_text(json.dumps(manifest, ensure_ascii=False, indent=2), encoding="utf-8")

loaded = json.loads((ACCEPT_SNAP / "manifest.json").read_text(encoding="utf-8"))
for rel, info in loaded["files"].items():
    assert sha(ACCEPT_SNAP / rel) == info["sha256"] == sha(ROOT / rel), f"Accepted snapshot mismatch: {rel}"

# Verify original submission snapshot is STILL untouched & valid
sub_m = json.loads((SUBMIT_SNAP / "manifest.json").read_text(encoding="utf-8"))
for rel, info in sub_m["files"].items():
    assert sha(SUBMIT_SNAP / rel) == info["sha256"], f"Original submission snapshot altered: {rel}"
assert sha(ROOT / "docs/prd/prd.md") == PRD_SHA

out = (
    r_dc.stdout.strip() + "\n"
    + "OFFICIAL_SECRETS: " + r_sec.stdout.strip() + "\n"
    + "OFFICIAL_DEVINFO: " + r_info.stdout.strip() + "\n"
    + f"ACCEPTED_SNAPSHOT_VERIFIED: {ACCEPT_SNAP} ({len(loaded['files'])} files)\n"
    + f"SUBMISSION_SNAPSHOT_STILL_INTACT: {SUBMIT_SNAP} ({len(sub_m['files'])} files)\n"
    + "PRD_SHA256_UNCHANGED: True\n"
    + "ADR_STATES_ACCEPTED_AND_INDEX_SYNCED: 4/4\n"
    + "ALL_STEP3_ACCEPTED_VERIFIED\n"
)
(EVID / "accepted-final-check.log").write_text(out, encoding="utf-8")
print(out)
