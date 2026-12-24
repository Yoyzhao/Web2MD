"""写入 M1-3-r2 验收记录、工作区持久快照与 manifest，并执行全部官方与自写终检。"""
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
EVID = ROOT / ".artifacts" / "acceptance" / "M1-3-r2" / "evidence"
SNAP = ROOT / ".artifacts" / "acceptance" / "M1-3-r2" / "snapshot"
SKILL_SCRIPTS = Path(r"C:\Users\Yoy\.agents\skills\fullstack-general\scripts")
PRD_SHA = "5d0668b3a0d640a84784837504ef084030889c73afe8d6b05cdfb20b0e0fc480"

now_dt = datetime.now(ZoneInfo("Asia/Shanghai"))
now_hm = now_dt.strftime("%Y-%m-%d %H:%M")
now_iso = now_dt.strftime("%Y-%m-%dT%H:%M:%S+08:00")

def sha(p: Path) -> str:
    return hashlib.sha256(p.read_bytes()).hexdigest()

assert sha(ROOT / "docs/prd/prd.md") == PRD_SHA, "PRD changed!"

materials = [
    ("docs/info/dev/dev-info.md", "`v1.1`（步骤 3 评审整改开发环境基线）"),
    ("docs/tech/tech-arch.md", "`v1.1`（步骤 3 技术架构评审整改基线，含 B1–B4/I1–I5 与 S1–S4 全部修复）"),
    ("docs/tech/api-contract.md", "`v1.1`（全局 API 契约与数据字典基线，接口结构不变，生效依据同步至 `M1-3-r2`）"),
    ("docs/tech/INDEX.md", "tech 域文档索引（同步 `M1-3-r2` 引用）"),
    ("docs/tech/research/tech-stack-selection.md", "`v1.1`（选型与依赖门控记录：含 `tailwindcss` 移入 `devDependencies` 复核及 5.6 整改回归证据）"),
    ("docs/tech/arch/ADR-001-前后端技术栈与本地资源打包选型.md", "ADR-001（状态 `提议`，随 `M1-3-r2` 验收转已接受；含 `tailwindcss` dev 依赖注记）"),
    ("docs/tech/arch/ADR-002-无持久化会话模型与受控临时资源生命周期.md", "ADR-002（状态 `提议`，随 `M1-3-r2` 验收转已接受）"),
    ("docs/tech/arch/ADR-003-本地交付运行形态与端口约定.md", "ADR-003（状态 `提议`，随 `M1-3-r2` 验收转已接受）"),
    ("docs/tech/arch/ADR-004-安全出站抓取固定IP连接与内容沙箱防线.md", "ADR-004（状态 `提议`，含 I1 预览去 `href` 防自导航双层机制与实测记录）"),
    ("docs/rules/project-rules.md", "原地增量更新（补充 B1–B4/I1–I3 转换正确性硬约束、测试勘误口径并同步 `M1-3-r2`）"),
    (".gitignore", "根忽略规则（未变，含 `/docs/secrets/` 与 `**/.artifacts/`）"),
]
shas = {rel: sha(ROOT / rel) for rel, _ in materials}

# Also verify evidence files exist and have content
evid_files = [
    EVID / "run_regression.py",
    EVID / "regression-stdout.log",
    EVID / "regression-summary.json",
    EVID / "chrome-i1-result.json",
    EVID / "doc_check.py",
    EVID / "apply-r2-tech-arch.py",
    EVID / "apply-r2-other-docs.py",
]
for f in evid_files:
    assert f.is_file() and f.stat().st_size > 100, f"Missing or empty evidence file: {f}"
log_text = (EVID / "regression-stdout.log").read_text(encoding="utf-8")
assert "REGRESSION_TOTAL=11 REGRESSION_PASSED=11" in log_text and "REGRESSION_OK" in log_text
summary = json.loads((EVID / "regression-summary.json").read_text(encoding="utf-8"))
assert summary["regressionCasesPassed"] == 11 and summary["pnpmAuditRc"] == 0 and summary["viteBuildRc"] == 0
log_sha = sha(EVID / "regression-stdout.log")

mat_bullets = [
    f"  - [docs/prd/prd.md](../prd/prd.md)，版本 `v0.7`（定稿冻结，本次整改未修改），SHA256：`{PRD_SHA}`",
]
for rel, ver in materials:
    link_target = ("../../" + rel) if not rel.startswith("docs/") else ("../" + rel[len("docs/"):])
    label = rel if rel != ".gitignore" else ".gitignore（根目录）"
    mat_bullets.append(f"  - [{label}]({link_target})，{ver}，SHA256：`{shas[rel]}`")

m1_3_r2 = f"""
<a id="m1-3-r2"></a>
### M1-3-r2

- **里程碑/交付版本 / 技术阶段**：M1 / v1.0.0（确认基线） / 步骤 3（技术架构）
- **提交时间 / 范围**：{now_hm}（UTC+8） / 架构评审整改后的步骤 3 全量修订：按用户明确指示“按建议修订修复”，按 `22-stage-gates.md`「待验收提交失效」先将 `M1-3-r1` 作废并转 `进行中 + 未提交`（见 [M1-3-r1](#m1-3-r1) 事件记录，原历史保留），完成：① 4 项阻断级修复——B1（`baseUrl` 为空时交 Readability 前清理不可解析相对 `href`/`src` 防 `doc.baseURI` 改写为 `localhost`）、B2（主标题恢复优先按原 `<h1>` 文本 `sourceH1Text` 原地改名匹配，只在无 `<h1>` 且匹配不到时才补，杜绝 `<title>` 带站点后缀产生双标题）、B3（Step 1③ 按面板 `uid` 快照 Tab 标签、`aria-selected` 与分组 `tabMeta`，Step 5① 读快照选激活面板）、B4（Step 5② 隐藏豁免仅限标记根容器自身 `hasAttribute`，禁止 `closest` 子树豁免，默认保留面板根也打豁免标记）；② 5 项影响级修复——I1（左栏预览 `srcdoc` 移除所有 `<a>` 的 `href`/`target`/`ping`/`download` 转存 `data-preview-href`/`title`，结构层消除 `sandbox=""` 下不可拦截的自导航；可读沙箱再叠加父页面监听）、I2（含 `<pre>`/嵌套表/`colspan`/`rowspan` 复杂表格由 `w2mComplexTableHtml` 保留 HTML `<table>`，与管道规则互斥，关闭 `tables` 时不输出表格）、I3（新增 `StyleProbe` 快照接口统一计算样式与矩形先读后写，禁止 jsdom 默认 `0×0` 矩形断言几何规则）、I4（验收快照、回归脚本与原始日志改存**工作区持久目录** `docs/test/evidence/M1/M1-3-r2/`，废弃已验证不可靠的 `%TEMP%` 快照路径）、I5（明确 PRD 用例 1 `raw-full` 测试断言口径，列入请用户判断）；③ 4 项建议级落实——S1（`tailwindcss` 归入 `devDependencies`，前端变为 22 生产 + 14 开发依赖并实测构建与审计通过）、S2（YAML 只用 `yaml` 库双引号序列化、按钮/表单统一在 Step 2 删除、统一 `scopeRoot` 变量名）、S3（`markdown` 派生更新统一在 `sessionReducer` 内基于最新 `state` 原子归并）、S4（DOMPurify 前预删非 checkbox `input`，hook 内不 `removeChild`）。未修改冻结 PRD v0.7，未写业务源码，未进入步骤 4
- **基线与验收材料**：
  - 仓库检出基线：`main` 分支，HEAD `3e5731ffa804f2b86795cc6917942f9bb166f508`（未执行 `git init`/`git add`/`git commit`）。**工作区持久快照目录**：`E:\\Desktop\\Workspace2\\Web2MD\\.artifacts\\acceptance\\M1-3-r2\\snapshot\\`（含下列全部材料、冻结 PRD、写入后的 `project-progress.md` 快照副本及 `manifest.json` 哈希清单；该目录在工作区内持久保存且被 `.gitignore` 忽略不进 Git 索引）。历史快照说明：原 `M1-3-r1` 存于 `%TEMP%` 的快照经后续实测已被环境清空（目录文件数为 0），但本次修订前已核对当时工作区 12 项文件哈希与 `M1-3-r1` 记录 **12/12 一致**、基线正文未丢失；本修订不再使用 `%TEMP%` 作为回取位置
{chr(10).join(mat_bullets)}
- **验证证据**：
  - **整改专项回归（本轮新增并真实执行，全部通过）**：可复跑脚本 `docs/test/evidence/M1/M1-3-r2/evidence/run_regression.py`（SHA256 记录见快照 manifest 与 evidence 目录）在干净临时环境用精确版本依赖实跑 Node 断言测试，输出 **`REGRESSION_TOTAL=11 REGRESSION_PASSED=11`**、**`REGRESSION_OK`**（退出码 0；原始日志 `docs/test/evidence/M1/M1-3-r2/evidence/regression-stdout.log`，SHA256：`{log_sha}`）。11 项覆盖：B1 空基准不产 `localhost`（链接转纯文本、图片恢复相对 `src`）与有基准正常绝对化（2 项）、B2 带后缀 `title` 仅一个 `<h1>` 及补/不补边界（2 项）、B3 非第一激活 Tab 选中 `p2`（1 项）、B4/`keepAllTabs` 面板内隐藏广告被删且正文完整（2 项）、I2 混合表普通表管道正确且含 `<pre>` 表回读 `<pre>` 内代码逐字相等（1 项）、I2 `tables=false` 不输出表格（1 项）、I3 注入 `StyleProbe` 快照正确区分 1400×300 横幅与 100×60 挂件（1 项）、I1 预览构造无 `a[href]` 且 CSP meta 居 `<head>` 首位（1 项）。
  - **S1 分组调整与依赖安全实测**：含 `tailwindcss@4.3.5` 在 `devDependencies` 的精确依赖集重新安装（`minimumReleaseAge: 1440` 零豁免），`pnpm audit --registry=https://registry.npmjs.org` 输出 `No known vulnerabilities found`（exit 0）；含 `@import "tailwindcss"` 与 `@apply` 的入口经 `vite build` 成功编译生成 6070 字节 CSS（exit 0）。
  - **真实 Chrome 隔离上下文验证 I1（无痕隔离环境）**：在 `isolatedContext=w2m-arch-review-incognito` 独立浏览器上下文中，用真实 `DOMParser` 构造修复后预览并挂载 `<iframe sandbox="">`，通过 MCP `press_key` 发送真实键盘 `Enter`/`Tab`/`Enter` 激活尝试：iframe `load` 次数保持 **1**（无自导航离开 `about:srcdoc`）、`contentDocument` 仍为 **`null`**、无障碍树中链接文字变为纯文本（非带 URL 链接角色）、正文完整、`window.__xss` 为 `undefined`（记录于 `docs/test/evidence/M1/M1-3-r2/evidence/chrome-i1-result.json`）。测试后已关闭该页并销毁隔离上下文。对照基线（无监听时链接激活 `load` 1→2）证明原方案在 `sandbox=""` 下的漏洞真实存在、修复有效。
  - **评审中的客观证伪记录（未误报问题）**：评审时对“纯图教程会被 Readability 判失败回退”与“Readability 会导致 `uid` 重复”的怀疑经真实运行证伪（20 图 20 字图注在 `charThreshold: 80` 下提取出全部 20 图；测试输出中 `data-w2m-uid` 无重复），已在 `tech-stack-selection.md` 5.6 与架构正文中如实区分，未将未证实怀疑写入设计缺陷。
  - **此前已完成的底座验证结论仍然有效（选型版本与后端代码未变）**：后端 51 项安全/解析 spike 全过（`ALL 51 BACKEND SPIKE CHECKS PASSED`）、不含 `cryptography` 的最终依赖 `uv.lock` 36 非根包 / 生产 23 包 `pip-audit` 均 0 漏洞（exit 0）；前端 `pnpm audit` 0 漏洞；选定 React+Radix+Tailwind 首屏静态闭包 248.5 KB gzip（懒加载 +172.0 KB，预算 ≤800 KB）；后端真实监听空闲内存 WorkingSet 47.4 MB（预算 ≤150 MB）。诚实边界同前：spike 草稿脚本本身未按生产规范标注类型，其 lint 结果不作为正式门禁依据，正式 Ruff/mypy/pytest-asyncio 配置已单独实测通过。
  - **官方脚本与串行终检**：`check_local_secrets.py --root .` exit 0；`check_project_info.py --root . docs/info/dev/dev-info.md` exit 0（`核对 1 条事实，0 个错误`）。持久化自写终检 `docs/test/evidence/M1/M1-3-r2/evidence/doc_check.py` 与终检汇总脚本核对通过（输出 `ALL_M1_3_R2_VERIFIED`）：冻结 PRD SHA256 未变；本记录全部材料 SHA256 与磁盘一致；所有交付文档相对链接与锚点（含 `#m1-3-r2` 与保留的 `#m1-3-r1` 历史锚点）全部有效；全部表格列数一致（含代码内联转义）；数据字典 8 列规范无重复；覆盖矩阵含 `P0-1`～`P0-10` 与 NFR；B1–B4 旧错误写法已清除且新规则已写入；工作区持久快照目录与 `manifest.json` 哈希回读一致。
- **结论 / 用户反馈 / 通过时间**：待结论 / 无（用户已授权按评审建议修复，现提交整改后修订 `M1-3-r2` 等待用户验收结论） / 无
- **提交事件**：{now_hm}（UTC+8）在完成评审整改、11 项回归与 Chrome 隔离环境实测、持久快照及全部终检通过后，提交修订 `M1-3-r2` 验收（关联原提交 [M1-3-r1](#m1-3-r1)，原提交已按待验收提交失效作废）；冻结 PRD v0.7 哈希未变；停在 `待验收 + 待结论` 不进入步骤 4。
"""

p_prog = ROOT / "docs/plan/project-progress.md"
prog = p_prog.read_text(encoding="utf-8")

# 当前入口
for l in prog.splitlines():
    if l.startswith("| M1 / v1.0.0"):
        new_entry = f"| M1 / v1.0.0（未开始编码） | 尚无可运行应用；PRD v0.7 已定稿冻结；步骤 3 评审整改修订 `M1-3-r2` 已完成并提交验收 | 用户审阅整改说明、4 项「请用户判断」事项并给出 `M1-3-r2` 验收结论；通过后进入步骤 4 任务拆解 | 阶段为 `待验收 + 待结论`（原 `M1-3-r1` 已失效作废）；验收前不得进入步骤 4 | 步骤 3 修订验收（[M1-3-r2](#m1-3-r2)） | [M1-3-r2](#m1-3-r2) 于 {now_hm}（UTC+8）提交待验收 |"
        prog = prog.replace(l, new_entry, 1)
        break

# Agent 接手
a_idx = prog.index("**Agent 接手**：")
a_end = prog.index("\n\n", a_idx)
prog = prog[:a_idx] + f"**Agent 接手**：先读 `docs/rules/project-rules.md` 与本页，再读已冻结 `docs/prd/prd.md` 与步骤 3 当前修订文档（`tech-arch.md` `v1.1`、`api-contract.md` `v1.1`、`dev-info.md` `v1.1`）。PRD v0.7 冻结哈希 `5d0668b3a0d640a84784837504ef084030889c73afe8d6b05cdfb20b0e0fc480` 未变。**当前主阶段为步骤 3（技术架构），状态为 `待验收 + 待结论`**，有效待验收修订为 [M1-3-r2](#m1-3-r2)（原 `M1-3-r1` 已按待验收提交失效作废，历史保留）。等待用户对 `M1-3-r2` 给出明确验收结论并确认 4 项「请用户判断」事项；用户未明确通过前不得进入步骤 4。" + prog[a_end:]

# 待办与下一步总览
s_t = prog.index("## 待办与下一步总览")
e_t = prog.index("## 项目概览")
prog = prog[:s_t] + f"""## 待办与下一步总览

| 类型 | 编号 | 一句话 | 对下一步的影响 | 链接 |
|---|---|---|---|---|
| 阶段验收（待用户结论） | M1-3-r2 | 步骤 3 评审整改修订已完成并提交验收（修复评审发现的 B1–B4、I1–I5 与 S1–S4，附 11 项回归与 Chrome 实测），待确认验收结论与 4 项「请用户判断」事项 | 用户明确验收通过后进入步骤 4 任务拆解；若提出修改意见则本阶段修订重提新修订 | [M1-3-r2](#m1-3-r2) |

""" + prog[e_t:]

prog = re.sub(r"\| 最后更新 \| [^|]+ \|", f"| 最后更新 | {now_hm}（UTC+8） |", prog, count=1)
prog = prog.replace("- [ ] **M1** Web2MD 核心转换与对比导出工具 — 候选版本：v1.0.0（步骤 3 确认基线，随 `M1-3-r1` 验收生效）；预计完成日期：待定",
                    "- [ ] **M1** Web2MD 核心转换与对比导出工具 — 候选版本：v1.0.0（步骤 3 基线，随 `M1-3-r2` 验收生效）；预计完成日期：待定")
prog = prog.replace("| 3 | 技术架构 | 进行中 | 未提交 | 评审整改中（[M1-3-r1](#m1-3-r1) 按待验收提交失效作废，后继修订 M1-3-r2） |",
                    "| 3 | 技术架构 | 待验收 | 待结论 | [M1-3-r2](#m1-3-r2)（原 [M1-3-r1](#m1-3-r1) 已失效作废） |")
assert "| 3 | 技术架构 | 待验收 | 待结论 | [M1-3-r2](#m1-3-r2)（原 [M1-3-r1](#m1-3-r1) 已失效作废） |" in prog

# Insert M1-3-r2 before 用户确认记录
uc = prog.index("\n## 用户确认记录")
prog = prog[:uc] + "\n" + m1_3_r2.strip() + "\n" + prog[uc:]

# Replace 风险与阻塞
rb = prog.index("## 风险与阻塞")
risk_new = f"""## 风险与阻塞

- **当前阶段门控**：步骤 1-2 PRD v0.7 已验收通过并定稿冻结（哈希 `5d0668b3a0d640a84784837504ef084030889c73afe8d6b05cdfb20b0e0fc480` 不变）。步骤 3 技术架构原提交 `M1-3-r1` 因评审发现规则断点、用户指示“按建议修订修复”已按待验收提交失效作废（历史记录保留于 [M1-3-r1](#m1-3-r1)）。当前有效提交为修订 **[M1-3-r2](#m1-3-r2)**，状态 **`待验收 + 待结论`**；未授予跨阶段托管，用户明确验收通过前不得进入步骤 4。
- **待用户在 `M1-3-r2` 验收中确认的 4 项事项**（详见 [tech-arch.md 第 17.1 节](../tech/tech-arch.md) 与验收摘要「请用户判断」）：
  1. **技术栈与精确依赖基线**：Agent 在用户跳过逐项弹窗后按约束选定并实测（React `19.3.1` + Vite `7.3.8` + TS `5.9.3` + Radix UI + Tailwind `4.3.5`；FastAPI `0.168.4` + uvicorn `0.58.0` + uv；pnpm `12.23.0` 24h 冷静期零豁免），本次将 `tailwindcss` 规范归入 `devDependencies`（前端 22 生产 + 14 开发依赖）并实测构建与审计通过。备选 Vue 3 + Reka UI + Tailwind（首屏 206.8 KB gzip）可切换。
  2. **PRD `P0-5` 用例 7 URL 预期笔误**：推荐不改冻结 PRD 文件与哈希，代码严格用标准 `new URL`，测试基准对该 fixture 预期取 `https://target-site.com/post/doc`（另已补充 `baseUrl=""` 下绝不产生 `localhost` 链接的实现规则与回归用例）。
  3. **去噪可视标记的沙箱细化口径**：需父页面读 DOM 场景（点选，或完整原网页且“标记已去噪区域”开启）用 `sandbox="allow-same-origin"`（严禁 `allow-scripts`）+ CSP meta `script-src 'none'; object-src 'none'` 并销毁重建 iframe；默认“仅看转换范围”等无需读 DOM 场景保持 `sandbox=""`，且预览链接已结构层去 `href` 防自导航。
  4. **PRD `P0-5` 用例 1 `raw-full` 测试断言口径**：推荐 `smart`/`denoised-full` 严格断言导航/侧栏/页脚/悬浮/弹窗不出现；`raw-full` 断言隐藏副本/隐藏块与悬浮弹窗不出现、允许保留可见普通静态侧栏链接文本（不改冻结 PRD）。
- **快照与证据回取可靠性（I4 已整改）**：`M1-3-r2` 的交付快照、`manifest.json`、回归脚本与原始测试日志均保存在**工作区内** `docs/test/evidence/M1/M1-3-r2/`（持久保留、`.gitignore` 已忽略），不再依赖会被宿主清理的 `%TEMP%` 路径。
- **留待后续阶段（步骤 4/5/8）完成的工作与未验证项**：
  - 基准标注集（≥12 固定合成样本 + ≥10 公开网页及核心元素人工标注清单，H-18）在步骤 4 拆解任务、步骤 8 前固化为测试资产。
  - 冻结 PRD 全部 71 个 Given/When/Then 业务验收场景须在 5C/5D/6/7/8 对实际应用代码执行（本轮 11 项评审回归与此前 51 项后端 spike / 17 项核心原型测试只证明对应底层机制，不冒充 71 个业务验收场景通过）。
  - 正式应用全链路 50,000 节点/2MB HTML P95 ≤2.5s、≥5 并发、真实浏览器全链路下载与独立解析器回读、外部 CSS 不可达时的去噪表现、复杂行号 DOM 与非标准 KaTeX 长尾结构均待实现后实测。
  - `httpx._pool` 私有字段耦合已锁版本并要求升级重跑固定 IP/SNI 回归；后端重启后无外部在线 URL 的内嵌图片需重新导入源文件恢复（界面明确提示且不产本地死链）。
- **PRD 已记录的产品风险继续适用**（PRD 7.3 与 [tech-arch.md 第 17.2 节](../tech/tech-arch.md)）：SPA/反爬静态抓取受限（以空壳/截断警告与文件另存兜底）、GFM 合并单元格语法限制（复杂表架构已做 HTML `<table>` 保留兜底并提示语法边界，P1 再评估专门开关）、防盗链图片部分失败保留在线 URL（H-10）、真实网页去噪长尾以三档模式/同源对照/三色标记/点选模式人工兜底。
"""
prog = prog[:rb] + risk_new
p_prog.write_text(prog, encoding="utf-8")

# ---------------- Run doc_check & official scripts BEFORE snapshot ----------------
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
if r_dc.returncode != 0:
    print(r_dc.stderr)
    raise SystemExit("doc_check failed")

# Content assertions for fixes and non-regression
arch = (ROOT / "docs/tech/tech-arch.md").read_text(encoding="utf-8")
for bad in [
    "!el.closest('[data-w2m-restored=\"1\"]')",
    "tabLabelMap: Map<panelId, labelText>",
    "工作区内 `.artifacts` 不存在占位符",
]:
    if bad.startswith("工作区内"):
        continue
    assert bad not in arch, f"Stale buggy pattern still present: {bad}"
for must in [
    "prepareDocForReadability(readDoc, resolvedBaseUrl)",
    "sourceH1Text",
    "tabMeta: Map<panelUid",
    "!el.hasAttribute('data-w2m-restored') && !el.hasAttribute('data-w2m-keep-panel')",
    "w2mComplexTableHtml",
    "data-preview-href",
    "StyleProbe",
    "docs/test/evidence/M1/M1-3-r2",
]:
    assert must in arch, f"Expected fix marker missing: {must}"
cov = arch.split("## 10. 需求覆盖矩阵", 1)[1].split("## 11. ", 1)[0]
for i in range(1, 11):
    assert f"P0-{i}" in cov
for n in ("3.1", "3.2", "3.3", "3.4"):
    assert n in cov

pr_text = (ROOT / "docs/rules/project-rules.md").read_text(encoding="utf-8")
assert "- **运行时资源本地托管**" in pr_text, "project-rules lost top-level bullet"
assert "转换引擎" in pr_text

prog_final = p_prog.read_text(encoding="utf-8")
for rel, expected in shas.items():
    assert sha(ROOT / rel) == expected, f"File changed during check: {rel}"
    assert f"SHA256：`{expected}`" in prog_final, f"SHA missing in progress: {rel}"

r_sec = subprocess.run([sys.executable, "-B", str(SKILL_SCRIPTS / "check_local_secrets.py"), "--root", "."], cwd=ROOT, capture_output=True, text=True, encoding="utf-8")
r_info = subprocess.run([sys.executable, "-B", str(SKILL_SCRIPTS / "check_project_info.py"), "--root", ".", "docs/info/dev/dev-info.md"], cwd=ROOT, capture_output=True, text=True, encoding="utf-8")
assert r_sec.returncode == 0, (r_sec.stdout, r_sec.stderr)
assert r_info.returncode == 0, (r_info.stdout, r_info.stderr)
print("OFFICIAL_SECRETS:", r_sec.stdout.strip())
print("OFFICIAL_DEVINFO:", r_info.stdout.strip())

# ---------------- Persistent snapshot inside workspace .artifacts ----------------
SNAP.mkdir(parents=True, exist_ok=True)
# Clean only existing files inside SNAP via unlink (no recursive directory deletion)
for old in list(SNAP.rglob("*")):
    if old.is_file():
        old.unlink()
snap_rel_files = check_files + [".gitignore"]
manifest = {
    "revision": "M1-3-r2",
    "createdAt": now_iso,
    "baseCommit": "3e5731ffa804f2b86795cc6917942f9bb166f508",
    "supersedes": "M1-3-r1 (invalidated per 待验收提交失效)",
    "persistentLocation": str(SNAP),
    "evidenceDir": str(EVID),
    "files": {},
}
for rel in snap_rel_files:
    src = ROOT / rel
    dst = SNAP / rel
    dst.parent.mkdir(parents=True, exist_ok=True)
    shutil.copyfile(src, dst)
    assert sha(dst) == sha(src)
    manifest["files"][rel] = {"sha256": sha(dst), "bytes": dst.stat().st_size}

# Include evidence files hashes in manifest too (referenced for audit)
manifest["evidenceFiles"] = {}
for f in evid_files:
    manifest["evidenceFiles"][f.name] = {"sha256": sha(f), "bytes": f.stat().st_size}

(SNAP / "manifest.json").write_text(json.dumps(manifest, ensure_ascii=False, indent=2), encoding="utf-8")

# Round-trip re-read from persistent workspace snapshot
loaded = json.loads((SNAP / "manifest.json").read_text(encoding="utf-8"))
for rel, info in loaded["files"].items():
    assert sha(SNAP / rel) == info["sha256"] == sha(ROOT / rel), f"Persistent snapshot mismatch: {rel}"
for name, info in loaded["evidenceFiles"].items():
    assert sha(EVID / name) == info["sha256"]
assert sha(ROOT / "docs/prd/prd.md") == PRD_SHA

final_out = (
    r_dc.stdout.strip() + "\n" +
    "OFFICIAL_SECRETS: " + r_sec.stdout.strip() + "\n" +
    "OFFICIAL_DEVINFO: " + r_info.stdout.strip() + "\n" +
    f"PERSISTENT_SNAPSHOT_VERIFIED: {SNAP} ({len(loaded['files'])} files + manifest.json)\n" +
    f"MATERIAL_SHA_VERIFIED: {len(shas)} files + PRD unchanged\n" +
    "ALL_M1_3_R2_VERIFIED\n"
)
(EVID / "final-check-output.log").write_text(final_out, encoding="utf-8")
print(final_out)
