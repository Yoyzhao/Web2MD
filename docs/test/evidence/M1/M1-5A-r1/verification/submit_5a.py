# -*- coding: utf-8 -*-
"""提交 M1-5A-r1：写入验收记录（待验收/待结论）并生成不可变提交快照与 manifest，校验三方一致。"""
from pathlib import Path
import hashlib
import json
import re
import sys

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))
import progress_helper_5a as h

ROOT = Path(r"E:\Desktop\Workspace2\Web2MD")
PROG = ROOT / "docs/plan/project-progress.md"
EVID = ROOT / "docs/test/evidence/M1/M1-5A-r1"
SNAP = EVID / "submission-snapshot"

assert not SNAP.exists(), f"Snapshot already exists (must be immutable): {SNAP}"


def sha256_of(p: Path) -> str:
    return hashlib.sha256(p.read_bytes()).hexdigest()


# 1. 更新进度与任务状态
text = h.load()
hm = h.now_hm()
text = h.set_task_status(
    text, "T-003", "已完成",
    actual="已产出完整可交互对比工作区、三色标记（覆盖层与 chips）、点选浮条、三段漏斗、5 个弹窗与 Popover，并完成 `design-spec.md`（含交互草案、状态说明、组件映射、5B 待细化清单）与 `index.md` 更新",
    evidence="PRD 6.3 五条流程在 Chrome 隔离上下文交互断言全通过、console 0 错误、iframe 无 allow-scripts；证据见 [interaction-test-results.json](../test/evidence/M1/M1-5A-r1/interaction-test-results.json) 与多视口截图",
    next_step="T-001～T-003 全部完成，5A 以 `M1-5A-r1` 提交用户验收，等待用户审阅原型视觉与交互。",
)
text = h.set_stage_row(text, "5A", "待验收", "待结论", "[M1-5A-r1](#m1-5a-r1)（2026-12-24 提交：3/3 任务完成，含唯一权威设计入口 `docs/prototype/index.md` 与持久提交快照，等待用户审阅原型视觉与交互）")
text = h.update_top_5a(text, "submit", hm)

# 2. 准备快照材料与哈希表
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
    "docs/test/evidence/M1/M1-5A-r1/contrast-report.md",
    "docs/test/evidence/M1/M1-5A-r1/contrast-report.json",
    "docs/test/evidence/M1/M1-5A-r1/interaction-test-results.json",
]

# 验收记录（相对 docs/plan/project-progress.md 的链接）
record = f"""<a id="m1-5a-r1"></a>
### M1-5A-r1

- **里程碑 / 版本**：`M1` / `v1.0.0` / 步骤 `5A`（前端原型设计）
- **提交时间范围**：2026-12-24 20:32 ～ {hm}（UTC+8）
- **基线 / 版本**：冻结 PRD v0.7（SHA256 `5d0668b3a0d640a84784837504ef084030889c73afe8d6b05cdfb20b0e0fc480`）、`tech-arch.md` v1.1、`api-contract.md` v1.1、规则基线 `general-1.71.8`；本地 Git 基线 `0dbe0f56b6665746da62675c4ec79bdd8a60fcd6`（仅本地 commit，未 push；本阶段未执行任何新 `git commit`）
- **主要交付材料（含当前 SHA256 与不可变快照链接）**：
  - 唯一权威设计入口：[index.md](../prototype/index.md)（SHA256 `{sha256_of(ROOT / 'docs/prototype/index.md')}`）— 链接原型、样张页、规格详表、证据与使用说明
  - 原型代码与设计规格（全部归档于 `docs/prototype/` 并收入快照）：
    - [index.html](../prototype/index.html)（SHA256 `{sha256_of(ROOT / 'docs/prototype/index.html')}`）
    - [tokens.html](../prototype/tokens.html)（SHA256 `{sha256_of(ROOT / 'docs/prototype/tokens.html')}`）
    - [styles.css](../prototype/styles.css)（SHA256 `{sha256_of(ROOT / 'docs/prototype/styles.css')}`）
    - [app.js](../prototype/app.js)（SHA256 `{sha256_of(ROOT / 'docs/prototype/app.js')}`）
    - [design-spec.md](../prototype/design-spec.md)（SHA256 `{sha256_of(ROOT / 'docs/prototype/design-spec.md')}`）
  - 任务与基线材料（均含在快照中）：[STEP-5A.md](tasks/M1/STEP-5A.md)、[prd.md](../prd/prd.md)、[tech-arch.md](../tech/tech-arch.md)、[api-contract.md](../tech/api-contract.md)、[project-rules.md](../rules/project-rules.md)、[dev-info.md](../info/dev/dev-info.md)
  - 持久提交快照与清单（原路径镜像、自包含）：
    - 快照目录：`docs/test/evidence/M1/M1-5A-r1/submission-snapshot/`
    - [manifest.json](../test/evidence/M1/M1-5A-r1/submission-snapshot/manifest.json)（含上述全部 16 个文件的仓库相对路径、字节数与 SHA256；另在快照内同名镜像路径保存了一份 manifest 便于内部链接解析）
    - 快照内进度文件副本：[project-progress.md（快照）](../test/evidence/M1/M1-5A-r1/submission-snapshot/docs/plan/project-progress.md)
- **验证证据**（全部持久归档于 `docs/test/evidence/M1/M1-5A-r1/`，非临时目录）：
  - **Token 与对比度（T-001）**：浅色基调 token 对比度 20/20 组合达到 WCAG AA ≥4.5:1，最低对比度 5.91:1（见 [contrast-report.md](../test/evidence/M1/M1-5A-r1/contrast-report.md) 与 [contrast-report.json](../test/evidence/M1/M1-5A-r1/contrast-report.json)）；[tokens.html](../prototype/tokens.html) 提供完整色板与组件样张。
  - **工作台布局与抽屉（T-002）**：默认选中态核对（URL / 智能正文 / 在线链接 / `frontmatter`）正确，工具条仅 1 个出处下拉、0 个 Turndown 参数开关（参数全部进高级抽屉）；抽屉表单宽 545px（≤560）居中且关闭时 `display:none` 不占位；Esc 关闭抽屉焦点精确归还触发按钮；1920×1080、1440×900、1280×800、900×800 截图无页面横向溢出（截图位于 `screenshots/`：`T-002-shell-*.png`、`T-002-drawer-open-*.png`）。
  - **全流程与三色/点选/弹窗（T-003）**：Chrome DevTools MCP `isolatedContext="w2m-5a-t003-incognito"` 隔离浏览器（不加载插件）实测，PRD 6.3 五条主流程交互断言全部通过（完整机器可读结果见 [interaction-test-results.json](../test/evidence/M1/M1-5A-r1/interaction-test-results.json)）：
    - 三色语义：取消「仅看转换范围」后沙箱切为 `allow-same-origin`（无 `allow-scripts`），点浅灰角标 Markdown 内容 0 改动只弹说明 Popover，点红标或 chip `×` 恢复对应排除并更新内容；
    - 点选闭环：进入自动展示完整原网页并保存原 `onlyInScope`，默认「点选正文」、支持排除/撤销/全部重置（保留手输 CSS）；真实键盘 `Escape` 退出后捕获层从 DOM 清理且 `onlyInScope` 恢复进入前 `true`；
    - dirty 保护：手改出现徽标与「重置」可用；切出处样式精准替换不冲手改、不弹重转；切三档弹 dirty 确认，取消原样保留、确认重转并保留会话临时副本；
    - 导出与图片弹窗：导出确认（`.html` 带 Base64 选项）、图片下载中分支弹窗、失败明细重试（3→2）与二次确认移除（→0）全部走通；
    - 点选浮条待验证线索闭环：1280×800 半栏（可用 620px）内 6 组控件单行 40px 放下无溢出；
    - 运行健康与边界：测试全程 console **0 error / 0 warn**，`app.js` 通过 `node --check`；所有 iframe 任何状态均无 `allow-scripts`；无外部 CDN、无 `fetch`、无 `localStorage.setItem`/`sessionStorage` 写入、无原生 `alert/confirm/prompt`；未占用本机 5173/8000 端口（全程 `file://` 打开）。截图位于 `screenshots/`：`T-003-empty-*.png`、`T-003-marks-*.png`、`T-003-picker-*.png`、`T-003-modal-*.png`。
- **请用户判断**（L3 视觉与体验确认）：
  1. **整体视觉与风格**：浅色开发者工具基调（浅灰画布、白面板、靛蓝主强调、实色角标）是否符合预期？
  2. **布局骨架**：顶部「三输入 + 精简工具条」+ 下方「漏斗条 + 左右 50:50 对比 + 右侧高级抽屉」的分区与信息密度是否顺手？
  3. **关键交互草案**：三色标记（浅灰只看说明、红标恢复）、点选浮条（正文/排除切换、↑↓ 粒度、撤销/重置、Esc 恢复）、手改保护与导出确认流程是否符合使用直觉？
  4. **试用方式**：直接双击本地文件 [index.html](../prototype/index.html) 与 [tokens.html](../prototype/tokens.html) 即可体验；也可快速用 URL hash 打开指定状态（`#marks=1` 三色、`#pick=1` 点选、`#drawer=1` 抽屉、`#modal=dirty` 覆盖确认弹窗）。
- **结论**：`待结论 / 无 / 无`（无历史通过回退，待用户审阅后给出结论）
- **事件说明**：本修订提交事件为用户 2026-12-24 指令“进入步骤 5A”。该授权仅覆盖步骤 5A 原型设计，**不含进入 5B、初始化 `web/` 包清单或写生产代码、Git commit/push 的授权**。本记录提交后步骤 5A 停在 `待验收 + 待结论`；若验收不通过或提出调整，将在步骤 5A 内修订并新建 `M1-5A-r2` 重新提交，不覆盖本快照。

"""
text = text.replace("## 用户确认记录\n", record + "## 用户确认记录\n", 1)
text = text.rstrip() + "\n\n| 2026-12-24 " + hm + " | 步骤 5A 提交 `M1-5A-r1`（待验收） | [M1-5A-r1](#m1-5a-r1)（T-001～T-003 已完成，持久提交快照与 manifest 已生成） | [STEP-5A.md](tasks/M1/STEP-5A.md) |\n"

# 保存进度文件（此后不再改动进度文件，保证快照哈希三方一致）
PROG.write_text(text, encoding="utf-8")

# 3. 计算全部材料 SHA256 并生成不可变快照（独占创建模式 'x'）
files_manifest = []
for rel in material_paths:
    src = ROOT / rel
    assert src.is_file(), f"material missing: {rel}"
    data = src.read_bytes()
    digest = hashlib.sha256(data).hexdigest()
    files_manifest.append({"path": rel, "sha256": digest, "sizeBytes": len(data)})

manifest_obj = {
    "recordId": "M1-5A-r1",
    "milestone": "M1",
    "stage": "5A",
    "statusAtSubmission": "待验收 + 待结论",
    "submittedAt": f"2026-12-24 {hm}（UTC+8）",
    "baseline": {
        "prdSha256": sha256_of(ROOT / "docs/prd/prd.md"),
        "localGitCommitBaseline": "0dbe0f56b6665746da62675c4ec79bdd8a60fcd6",
        "skillVersion": "general-1.71.8",
    },
    "snapshotDirRepoRelative": "docs/test/evidence/M1/M1-5A-r1/submission-snapshot",
    "files": files_manifest,
}
m_bytes = (json.dumps(manifest_obj, ensure_ascii=False, indent=2) + "\n").encode("utf-8")

for rel in material_paths:
    src = ROOT / rel
    dst = SNAP / rel
    dst.parent.mkdir(parents=True, exist_ok=True)
    with open(dst, "xb") as f:  # 独占创建，绝不覆盖
        f.write(src.read_bytes())

# 外层 manifest（进度文件链接指向）与内层自包含 manifest
manifest_outer = SNAP / "manifest.json"
with open(manifest_outer, "xb") as f:
    f.write(m_bytes)

manifest_inner = SNAP / "docs/test/evidence/M1/M1-5A-r1/submission-snapshot/manifest.json"
manifest_inner.parent.mkdir(parents=True, exist_ok=True)
with open(manifest_inner, "xb") as f:
    f.write(m_bytes)

# 4. 三方哈希一致性校验：当前工作区 == manifest == 快照内文件
for item in files_manifest:
    p_now = ROOT / item["path"]
    p_snap = SNAP / item["path"]
    s_now = sha256_of(p_now)
    s_snap = sha256_of(p_snap)
    assert s_now == item["sha256"] == s_snap, f"hash mismatch at {item['path']}"
print(f"THREE-WAY HASH MATCH OK ({len(files_manifest)} files), manifest sha256={sha256_of(manifest_outer)[:16]}...")

# 5. 校验进度文件内全部相对链接文件在磁盘真实存在
prog_txt = PROG.read_text(encoding="utf-8")
missing = []
for m in re.finditer(r"\]\(([^)\s]+)(?:\s+[^)]*)?\)", prog_txt):
    link = m.group(1)
    if link.startswith(("http://", "https://", "#", "mailto:", "file://")):
        continue
    clean = link.split("#", 1)[0]
    if not clean:
        continue
    if not (PROG.parent / clean).resolve().exists():
        missing.append(link)
assert not missing, f"Missing links in project-progress.md: {missing[:10]}"
print("All relative links in project-progress.md exist OK")
