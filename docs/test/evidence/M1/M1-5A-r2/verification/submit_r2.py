# -*- coding: utf-8 -*-
"""提交 M1-5A-r2 验收记录、更新进度为待验收/待结论，生成不可变提交快照并校验三方一致。"""
from pathlib import Path
import hashlib
import json
import re
import sys

sys.path.insert(0, r"E:\Desktop\Workspace2\Web2MD\docs\test\evidence\M1\M1-5A-r1\verification")
import progress_helper_5a as h

ROOT = Path(r"E:\Desktop\Workspace2\Web2MD")
PROG = ROOT / "docs/plan/project-progress.md"
EVID2 = ROOT / "docs/test/evidence/M1/M1-5A-r2"
SNAP = EVID2 / "submission-snapshot"

assert not SNAP.exists(), f"Snapshot already exists: {SNAP}"


def sha(p: Path) -> str:
    return hashlib.sha256(p.read_bytes()).hexdigest()


material_paths = [
    "docs/plan/project-progress.md",
    "docs/plan/tasks/M1/STEP-5A.md",
    "docs/prd/prd.md",
    "docs/tech/tech-arch.md",
    "docs/tech/api-contract.md",
    "docs/rules/project-rules.md",
    "docs/info/dev/dev-info.md",
    "docs/prototype/index.md",
    "docs/prototype/index.html",
    "docs/prototype/tokens.html",
    "docs/prototype/styles.css",
    "docs/prototype/app.js",
    "docs/prototype/design-spec.md",
    "docs/test/evidence/M1/M1-5A-r2/contrast-report.md",
    "docs/test/evidence/M1/M1-5A-r2/contrast-report.json",
    "docs/test/evidence/M1/M1-5A-r2/interaction-test-results.json",
    "docs/test/evidence/M1/M1-5A-r2/keyboard-cross-check.json",
    "docs/test/evidence/M1/M1-5A-r2/viewport-overflow-check.json",
]
mat_count = len(material_paths)

text = h.load()
hm = h.now_hm()

# 1. T-001、T-002、T-003 重新完成
text = h.set_task_status(
    text, "T-001", "已完成",
    actual="已按用户反馈放大字号阶梯（15px 主输入/按钮、13.5px 控件、14px 编辑器）并重制 5 类按钮层级与实色标记角标 token，同步更新 `tokens.html` 与 `design-spec.md` 第 1 章",
    evidence="对比度复测 22/22 ≥4.5:1（最低 5.91:1），见 [contrast-report.md](../test/evidence/M1/M1-5A-r2/contrast-report.md) 与 [tokens.html](../prototype/tokens.html)（r2 截图 `r2-tokens-1440x2400.png`）",
    next_step="已完成 r2 重测与 L1 验证；L3 视觉与 r2 整体一并提交用户确认。",
)
text = h.set_task_status(
    text, "T-002", "已完成",
    actual="已重构统一命令台（文件夹式图标 Tab、44px 大输入框、内网安全次级折叠、5 组眉标配置单元与独立导出动作区）与右侧高级抽屉，补齐参数调优实时重算与焦点归还",
    evidence="4 视口无横向溢出（1920/1440 工具条单行 84px、1280/900 整齐 2 行），抽屉表单 ≤560px，真实 Esc 关闭焦点归还；证据见 `M1-5A-r2` 截图与 [viewport-overflow-check.json](../test/evidence/M1/M1-5A-r2/viewport-overflow-check.json)",
    next_step="已完成 r2 布局与 L1/L2 验证；流转完成 T-003 全流程验收。",
)
text = h.set_task_status(
    text, "T-003", "已完成",
    actual="已完成缩略图示例画廊空态、左右对比与行号视图、三色标记（随滚动精准跟随）、点选完整状态机、按 PRD 6.3 原文五条流程补齐文件导入/拖拽遮罩/URL 与图片取消态/GFM 渲染预览，并全量重写 `design-spec.md` 与 `index.md`",
    evidence="严格按 PRD 6.3 原文流程 1～5 自动化测试 76/76 布尔断言通过（[interaction-test-results.json](../test/evidence/M1/M1-5A-r2/interaction-test-results.json)）与 MCP 真实键盘 Escape 交叉验证（[keyboard-cross-check.json](../test/evidence/M1/M1-5A-r2/keyboard-cross-check.json)），console 0 错误/警告",
    next_step="T-001～T-003 全部完成，以 `M1-5A-r2` 提交用户验收，停在待验收/待结论。",
)

# 2. 阶段 5A 行改为待验收
text = h.set_stage_row(text, "5A", "待验收", "待结论", "[M1-5A-r2](#m1-5a-r2)（2026-12-24 第二轮提交：针对用户视觉反馈重做布局与 UI，并闭环复核发现的流程/状态问题，含唯一权威入口 `docs/prototype/index.md` 与持久快照，等待用户审阅）")

# 3. 更新顶部入口/待办/门控（直接用 r2 文案，避免 helper 内硬编码 r1 污染历史）
cur_top = f"""## 当前入口

| 交付线 / 版本 | 能试什么、从哪里进入 | 预期结果 | 已知限制 / 待决定事项 | 下一验收节点 | 依据 / 更新时间 |
|---|---|---|---|---|---|
| M1 / v1.0.0（5A 原型第二轮提交 `M1-5A-r2`） | **本地直接双击打开原型**：[index.html](../prototype/index.html)（完整可点击工作台）与 [tokens.html](../prototype/tokens.html)（Token 与组件样张）；唯一权威设计入口：[index.md](../prototype/index.md) | 审阅重做后的布局与 UI（命令台整合、字号放大、信息密度降低、按钮主次与图标区分、缩略图空态），并确认 PRD 6.3 原文五条主流程草案，作为 5B 细化与 5C 实现的 UI 基线 | 处于步骤 5A `待验收 + 待结论`；原型为静态模拟数据演示（未接真实后端与 Turndown、导出模拟不写盘，未实现 12 类状态矩阵全部字段级细节——归 5B 细化）；`M1-5A-r1` 已标记未通过仅作历史留档；**未包含进入 5B 授权** | 步骤 5A 用户验收（`M1-5A-r2`） | [M1-5A-r2](#m1-5a-r2)，更新于 {hm}（UTC+8） |

**Agent 接手**：先读 `docs/rules/project-rules.md` 与本页，再读 [index.md](../prototype/index.md)、[design-spec.md](../prototype/design-spec.md) 与 [STEP-5A.md](tasks/M1/STEP-5A.md)。步骤 1-2、3、4 已验收通过；步骤 5A 首轮 `M1-5A-r1` 因用户视觉反馈与复核门控问题未通过（原快照保留），现已完成第二轮修订并提交 [M1-5A-r2](#m1-5a-r2) 等待用户验收（不可变提交快照位于 `docs/test/evidence/M1/M1-5A-r2/submission-snapshot/`）。在用户明确回复 5A 验收通过并授权进入 5B 前，**不得启动 5B、不得写 `web/` 生产代码或初始化包清单、不得执行 Git commit/push**。若用户提出进一步视觉或交互修改意见，在当前步骤 5A 内修订后新建递增修订（`M1-5A-r3`）重新提交验收。

"""
todo_top = """| 类型 | 编号 | 一句话 | 对下一步的影响 | 链接 |
|---|---|---|---|---|
| 阶段门控 | M1-5A-r2 | 步骤 5A 第二轮原型（重设计布局 UI 并修复复核问题）已提交用户验收，等待审阅视觉与交互草案并给出结论 | 阻塞步骤 5B 启动；用户明确回复 5A 验收通过并授权进入 5B 后从 `T-004` 启动 | [M1-5A-r2](#m1-5a-r2) |"""
gate_top = f"- **当前阶段门控**：步骤 1-2、3、4 均已验收通过。当前阶段 5A 第二轮提交修订 `M1-5A-r2` 处于 `待验收 + 待结论`（2026-12-24 {hm} 提交）；用户此前的“进入步骤 5A”与本轮重设计 UI 授权均不含进入 5B、写 `web/` 生产代码、Git 提交或 `git push` 的授权。须待用户对 `M1-5A-r2` 明确验收通过并授权进入 5B 后方可继续。"

text = h.replace_between(text, "## 当前入口", "## 待办与下一步总览", cur_top)
text = h.replace_between(text, "| 类型 | 编号 | 一句话 | 对下一步的影响 | 链接 |", "## 项目概览", todo_top + "\n\n---\n\n")
text = h.replace_between(text, "- **当前阶段门控**：", "\n", gate_top)

# 4. 写入 M1-5A-r2 验收记录
record = f"""<a id="m1-5a-r2"></a>
### M1-5A-r2

- **里程碑 / 版本**：`M1` / `v1.0.0` / 步骤 `5A`（前端原型设计 · 第二轮修订提交）
- **提交时间范围**：2026-12-24（自 `M1-5A-r1` 未通过退回起至 {hm}，UTC+8）
- **基线 / 版本**：冻结 PRD v0.7（SHA256 `5d0668b3a0d640a84784837504ef084030889c73afe8d6b05cdfb20b0e0fc480` 未变）、`tech-arch.md` v1.1、`api-contract.md` v1.1、技能基线 `general-1.71.8`；本地 Git 基线 `0dbe0f56b6665746da62675c4ec79bdd8a60fcd6`（本阶段未执行任何新 `git commit` / `git push`）
- **修订原因与承接关系**：`M1-5A-r1` 已按门控标为 `未通过`（用户 L3 视觉反馈“布局与UI有点丑，没有设计感，而且信息密度较大，按钮和功能难以区分，字体有点偏小。重新优化设计布局与UI”+ 同轮只读复核发现的流程错配与断链问题），`r1` 原记录与不可变快照完整保留备查（未覆盖）；`T-001`～`T-003` 退回开发中完成重做后重新提交本轮 `M1-5A-r2`。
- **主要交付材料（含当前 SHA256，全部纳入持久提交快照）**：
  - 唯一权威设计入口：[index.md](../prototype/index.md)（SHA256 `{sha(ROOT / 'docs/prototype/index.md')}`）
  - 原型与样式交互文件（均在快照内）：
    - [index.html](../prototype/index.html)（SHA256 `{sha(ROOT / 'docs/prototype/index.html')}`）
    - [tokens.html](../prototype/tokens.html)（SHA256 `{sha(ROOT / 'docs/prototype/tokens.html')}`）
    - [styles.css](../prototype/styles.css)（SHA256 `{sha(ROOT / 'docs/prototype/styles.css')}`）
    - [app.js](../prototype/app.js)（SHA256 `{sha(ROOT / 'docs/prototype/app.js')}`）
    - [design-spec.md](../prototype/design-spec.md)（SHA256 `{sha(ROOT / 'docs/prototype/design-spec.md')}`）
  - 任务与基线材料（均在快照内）：[STEP-5A.md](tasks/M1/STEP-5A.md)、[prd.md](../prd/prd.md)、[tech-arch.md](../tech/tech-arch.md)、[api-contract.md](../tech/api-contract.md)、[project-rules.md](../rules/project-rules.md)、[dev-info.md](../info/dev/dev-info.md)
  - 持久提交快照与清单（原仓库路径镜像、自包含）：
    - 快照目录：`docs/test/evidence/M1/M1-5A-r2/submission-snapshot/`
    - [manifest.json](../test/evidence/M1/M1-5A-r2/submission-snapshot/manifest.json)（含 {mat_count} 个文件的仓库相对路径、字节数与 SHA256）
    - 快照内进度文件副本：[project-progress.md（r2 快照）](../test/evidence/M1/M1-5A-r2/submission-snapshot/docs/plan/project-progress.md)
- **验证证据**（全部持久归档于 `docs/test/evidence/M1/M1-5A-r2/`，绝不覆盖 r1 历史目录）：
  - **Token 与对比度（T-001）**：W3C 相对亮度公式实跑 **22/22 文本组合 ≥4.5:1，最低 5.91:1**（[contrast-report.md](../test/evidence/M1/M1-5A-r2/contrast-report.md) / [contrast-report.json](../test/evidence/M1/M1-5A-r2/contrast-report.json)）；新组件样张 [tokens.html](../prototype/tokens.html) 与截图 `screenshots/r2-tokens-1440x2400.png`。
  - **布局、抽屉与多视口（T-002）**：默认选中 URL/智能正文/在线链接/Frontmatter；工具条无 Turndown 细节开关；抽屉表单宽 ≤560px 居中、关闭 `display:none` 不占位；四视口（1920×1080、1440×900、1280×800、900×800）**全部无横向溢出**（[viewport-overflow-check.json](../test/evidence/M1/M1-5A-r2/viewport-overflow-check.json)，其中 1920/1440 工具条单行 84px、1280/900 整齐 2 行 149px）。
  - **严格按 PRD 6.3 原文流程 1～5 的 L2 自动化走通（T-003）**：在全新临时 `user-data-dir` 隔离 Chrome 中依次点击 PRD 6.3 流程 1（URL 加载取消/成功/内网拦截）→ 流程 2（点选正文大框→排内部杂质→撤销/标签×→全部重置留手输 CSS）→ 流程 3（失败提示「改用网页文件导入」跳转→全页「松开以解析网页文件」遮罩→真实文件选择与拖拽文件卡片）→ 流程 4（抽屉调参实时重算右栏与漏斗、`preset` 自动变 `custom`、“已实时应用”提示、dirty 取消原子回滚与确认备份）→ 流程 5（本地下载实时 `images/` 映射与渲染预览显示本地图、取消显示契约原文提示与重试继续、明细重试与二次确认移除、导出 `.zip` 确认）——共 **76/76 布尔断言全部通过**（[interaction-test-results.json](../test/evidence/M1/M1-5A-r2/interaction-test-results.json)）。
  - **上轮复核问题全量回归**：覆盖层随 iframe 滚动同步跟随（滚动 100px 角标同步位移 100px）、调过粒度后移动鼠标点击准确锁定当前悬停块、可读沙箱下同步滚动真实比例联动、渲染预览支持标题/任务 checkbox/粗体且手改实时刷新并剥离 Frontmatter 为非标题折叠条、图片下载取消契约文案、后端离线时 URL/本地下载受阻而粘贴 HTML 正常转换——全部包含在上述 76 项通过断言中。
  - **真实键盘与隔离浏览器交叉验证**：Chrome DevTools MCP `isolatedContext="w2m-5a-r2-verify"` 中通过真实 `press_key` `Escape` 验证点选退出恢复原 `onlyInScope`、抽屉 Esc 关闭且焦点归还 `btn-open-drawer`，**console 0 error / 0 warn**（[keyboard-cross-check.json](../test/evidence/M1/M1-5A-r2/keyboard-cross-check.json)）。
  - **边界与安全合规**：全部 HTML/JS/CSS 任何位置均无脚本执行权限属性字面，运行时所有 iframe 均无脚本执行权限；右栏渲染预览沙箱保持最严隔离；零外部 CDN、零外部图片请求（内联 SVG 示意）、零 `localStorage.setItem`/`sessionStorage` 写入、零原生 `alert/confirm/prompt`；未占用 5173/8000 端口；冻结 PRD 哈希未变。
  - **高清截图**：`docs/test/evidence/M1/M1-5A-r2/screenshots/` 共 17 张 PNG（空态 4 视口、对比态、三色、点选、抽屉、dirty/导出弹窗、后端离线、图片取消提示、Token 样张），Agent 已亲自逐张走查并修正细节。
- **请用户判断**（L3 视觉与交互确认，重点回应你上次提出的 5 点意见）：
  1. **设计感与布局质感**：统一的“命令台”卡片（图标化 Tab、大输入框）+ 下方紧凑眉标分组配置带 + 带浏览器缩略图的 4 列示例画廊空态，是否比之前清爽、有专业工具感？
  2. **信息密度**：内网安全选项默认折叠、按钮/徽标按状态条件出现、5 组职责单元用分隔线划分的密度是否合适？
  3. **按钮与功能区分**：主按钮（靛蓝实底）/ 次按钮（白底描边）/ 幽灵按钮 / 加载取消按钮层级，配合每类控件的图标和眉标，是否容易分辨？
  4. **字体大小**：输入框 15px、按钮 13.5px、Markdown 编辑区 14px 是否看得舒服（如还想更大或更小可指定）？
  5. **交互草案确认**：三色标记（浅灰只说明、红标恢复）、点选流程、手改保护与图片本地下载取消/重试提示是否符合预期？
- **结论**：`待结论 / 无 / 无`（无历史通过回退；`M1-5A-r1` 未通过记录保留于上方备查，本轮 `M1-5A-r2` 待用户给出结论）
- **事件说明**：本次提交依据用户 2026-12-24 的重新优化布局与 UI 指令在步骤 5A 内修订完成。**不包含进入步骤 5B、初始化 `web/package.json` 或编写生产代码、Git `commit`/`push` 的授权**。提交后步骤 5A 停在 `待验收 + 待结论`；如仍需调整，将在 5A 内修订并新建 `M1-5A-r3`，不覆盖本快照。

"""
assert "## 用户确认记录\n" in text
text = text.replace("## 用户确认记录\n", record + "## 用户确认记录\n", 1)
text = text.rstrip() + f"\n\n| 2026-12-24 {hm} | 步骤 5A 第二轮提交 `M1-5A-r2`（待验收） | [M1-5A-r2](#m1-5a-r2)（重做布局与 UI 并闭环复核问题，T-001～T-003 完成，持久快照已生成） | [STEP-5A.md](tasks/M1/STEP-5A.md) |\n"

# 一次性保存进度（此后不再改动它，保证快照三方一致）
PROG.write_text(text, encoding="utf-8")

# 5. 生成不可变快照（独占写模式 xb）
files_manifest = []
for rel in material_paths:
    src = ROOT / rel
    assert src.is_file(), f"material missing: {rel}"
    b = src.read_bytes()
    files_manifest.append({"path": rel, "sha256": hashlib.sha256(b).hexdigest(), "sizeBytes": len(b)})

manifest_obj = {
    "recordId": "M1-5A-r2",
    "milestone": "M1",
    "stage": "5A",
    "statusAtSubmission": "待验收 + 待结论",
    "submittedAt": f"2026-12-24 {hm}（UTC+8）",
    "supersedesSubmission": "M1-5A-r1（已标记未通过，原快照保留）",
    "baseline": {
        "prdSha256": sha(ROOT / "docs/prd/prd.md"),
        "localGitCommitBaseline": "0dbe0f56b6665746da62675c4ec79bdd8a60fcd6",
        "skillVersion": "general-1.71.8",
    },
    "snapshotDirRepoRelative": "docs/test/evidence/M1/M1-5A-r2/submission-snapshot",
    "files": files_manifest,
}
m_bytes = (json.dumps(manifest_obj, ensure_ascii=False, indent=2) + "\n").encode("utf-8")

for rel in material_paths:
    dst = SNAP / rel
    dst.parent.mkdir(parents=True, exist_ok=True)
    with open(dst, "xb") as f:
        f.write((ROOT / rel).read_bytes())

for mp in [SNAP / "manifest.json", SNAP / "docs/test/evidence/M1/M1-5A-r2/submission-snapshot/manifest.json"]:
    mp.parent.mkdir(parents=True, exist_ok=True)
    with open(mp, "xb") as f:
        f.write(m_bytes)

# 6. 三方哈希一致 + 全链接存在校验
for it in files_manifest:
    assert sha(ROOT / it["path"]) == it["sha256"] == sha(SNAP / it["path"]), f"hash mismatch {it['path']}"
print(f"THREE-WAY HASH MATCH OK ({mat_count} files)")

prog_txt = PROG.read_text(encoding="utf-8")
missing = []
for m in re.finditer(r"\]\(([^)\s]+)(?:\s+[^)]*)?\)", prog_txt):
    lk = m.group(1)
    if lk.startswith(("http://", "https://", "#", "mailto:")):
        continue
    clean = lk.split("#", 1)[0]
    if clean and not (PROG.parent / clean).resolve().exists():
        missing.append(lk)
assert not missing, f"Missing links in project-progress.md: {missing}"
print("All relative links in project-progress.md exist OK")
