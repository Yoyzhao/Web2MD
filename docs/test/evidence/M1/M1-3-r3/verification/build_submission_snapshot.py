"""生成 M1-3-r3 验收记录文本（回填真实 SHA256）、持久不可变提交快照与 manifest.json，并回读核对三方哈希。

运行前提：其余被快照材料文件已定稿；本脚本只执行一次（若 submission-snapshot 已存在则拒绝覆盖）。
"""
from __future__ import annotations

import hashlib
import json
import shutil
from datetime import datetime
from pathlib import Path

REPO = Path.cwd()
EV_DIR = Path("docs/test/evidence/M1/M1-3-r3")
SNAP_DIR = EV_DIR / "submission-snapshot"
PROGRESS = Path("docs/plan/project-progress.md")

MATERIALS = [
    ("docs/prd/prd.md", "../prd/prd.md", "PRD v0.7（定稿冻结，本轮零改动，SHA256 与 `M1-1-2-r7` 完全一致）"),
    ("docs/tech/tech-arch.md", "../tech/tech-arch.md", "`v1.2` 提交候选（前端构建工具链 Vite 8 修订；用户 L3 通过前已验收基线仍为 `M1-3-r2` 的 v1.1）"),
    ("docs/tech/api-contract.md", "../tech/api-contract.md", "`v1.2`（本轮零修改，接口与数据字典字段不变）"),
    ("docs/tech/arch/ADR-005-前端构建工具链升级至Vite8与Rolldown.md", "../tech/arch/ADR-005-前端构建工具链升级至Vite8与Rolldown.md", "ADR-005（状态 `提议`，用户 L3 验收通过后转 `已接受`）"),
    ("docs/tech/arch/ADR-001-前后端技术栈与本地资源打包选型.md", "../tech/arch/ADR-001-前后端技术栈与本地资源打包选型.md", "ADR-001（状态 `已接受` 不变，仅在文末追加部分取代待生效关联注记，历史正文零改动）"),
    ("docs/tech/功能变更.md", "../tech/功能变更.md", "新建功能变更记录，`CHG-20261225-01`（变更决策 `已确认`，执行进度引用 progress）"),
    ("docs/tech/research/vite8-toolchain-upgrade-research.md", "../tech/research/vite8-toolchain-upgrade-research.md", "新建本轮候选权威调研与依赖变更门控记录（含候选矩阵、包龄、锁图、性能、安全审计、浏览器与回滚全字段）"),
    ("docs/tech/research/tech-stack-selection.md", "../tech/research/tech-stack-selection.md", "在 `M1-3-r2` 历史记录文首增补指向本轮 Vite 8 调研记录的指针（历史包龄表格不改写）"),
    ("docs/tech/INDEX.md", "../tech/INDEX.md", "tech 索引同步登记新 CHG、ADR-005 与新调研文档（全部 tech 域文档零漏登）"),
    ("docs/rules/project-rules.md", "../rules/project-rules.md", "第 3 节同步前端精确版本与候选待验收说明（明确生效以 `M1-3-r3` 验收为准）"),
    ("docs/info/dev/dev-info.md", "../info/dev/dev-info.md", "`v1.4`（版本清单、`engines.node`、Node/pnpm 多版本与 corepack 命令、`5180` 重启后实跑 Vite 8 事实）"),
    ("docs/plan/tasks/M1/STEP-5C.md", "tasks/M1/STEP-5C.md", "T-007 卡内精确版本文字与验证表 3 行回填本轮重验证据，文末补工具链重验记录（5C 验收未提交）"),
    ("web/package.json", "../../web/package.json", "前端包清单：4 项精确版本升级 + `engines.node >=22.22.2`（22+14 分组、`typescript@5.9.3` 不变）"),
    ("web/pnpm-lock.yaml", "../../web/pnpm-lock.yaml", "重生成的前端锁文件（项目包条目 368→321，`rolldown@1.6.0`，24h 冷静期零豁免）"),
    ("web/pnpm-workspace.yaml", "../../web/pnpm-workspace.yaml", "供应链冷静期与构建授权配置（与 Git `HEAD` 零差异核对：`minimumReleaseAge: 1440`、`allowBuilds: { esbuild: true }`）"),
]

EVIDENCE_JSONS_TO_MIRROR = [
    "docs/test/evidence/M1/M1-3-r3/t007-r3-verification.json",
    "docs/test/evidence/M1/M1-3-r3/gate-results.json",
    "docs/test/evidence/M1/M1-3-r3/dist-stats.json",
    "docs/test/evidence/M1/M1-3-r3/browser-dev.json",
    "docs/test/evidence/M1/M1-3-r3/browser-preview.json",
    "docs/test/evidence/M1/M1-3-r3/browser-running-5180.json",
    "docs/test/evidence/M1/M1-3-r3/dev-server-5180-status.json",
]


def sha256_bytes(b: bytes) -> str:
    return hashlib.sha256(b).hexdigest()


def read_preserve(p: Path) -> tuple[str, bool]:
    raw = p.read_bytes()
    crlf = b"\r\n" in raw
    return raw.decode("utf-8").replace("\r\n", "\n"), crlf


def write_preserve(p: Path, text: str, crlf: bool) -> None:
    out = text.replace("\n", "\r\n") if crlf else text
    p.write_bytes(out.encode("utf-8"))


def main() -> None:
    if SNAP_DIR.exists():
        raise SystemExit(f"REFUSE_OVERWRITE: {SNAP_DIR} 已存在")

    now = datetime.now().astimezone()
    stamp = now.strftime("%Y-%m-%d %H:%M")
    iso_date = now.strftime("%Y-%m-%d")

    text, crlf = read_preserve(PROGRESS)
    text = text.replace("__NOW_STAMP__", stamp)

    mat_lines = []
    for rel, link, desc in MATERIALS:
        digest = sha256_bytes((REPO / rel).read_bytes())
        mat_lines.append(f"  - [{rel}]({link})：{desc}，SHA256：`{digest}`")

    v_t007_hash = sha256_bytes((EV_DIR / "t007-r3-verification.json").read_bytes())
    v_gate_hash = sha256_bytes((EV_DIR / "gate-results.json").read_bytes())

    record = f"""
<a id="m1-3-r3"></a>
### M1-3-r3

- **里程碑/交付版本 / 技术阶段**：M1 / v1.0.0 / 步骤 3（技术架构——前端构建工具链与配套依赖精确版本修订；属已验收阶段在 M1 未交付里程碑内的构建工具链变更回退重验）
- **提交时间 / 范围**：{stamp}（UTC+8） / 步骤 3 前端构建工具链子集修订候选（关联变更 `CHG-20261225-01`、任务 `T-007` 重验）：① `vite` `7.3.8`→`8.4.6`、`@vitejs/plugin-react` `5.2.0`→`6.4.0`（均 `devDependencies`）、`lucide-react` `1.94.0`→`1.96.0`（`dependencies`）、`markdown-it` `15.2.0`→`15.2.1`（`dependencies`），全部精确版本不带 `^`/`~`；② `web/package.json` `engines.node` `>=22.0.0`→`>=22.22.2`；③ 同步架构 3.1 节/ADR 索引/头部生效说明（标记为 `v1.2` 提交候选）、新建 ADR-005（`提议`）与 ADR-001 文末关联注记、新建 `功能变更.md` 与本论调研记录、更新 `INDEX.md`、`project-rules.md`、`dev-info.md`（v1.4）、`STEP-5C.md` T-007 卡与快照/progress。**严格不变项**：冻结 PRD v0.7 与 SHA256、`api-contract.md` v1.2 与数据字典、Step 0–8 流水线与去噪/导出/沙箱规则、22 项生产 + 14 项开发依赖分组（`tailwindcss` 仍在 dev）、`typescript@5.9.3`、`pnpm-workspace.yaml`（`minimumReleaseAge: 1440`、零豁免、`allowBuilds: {{ esbuild: true }}`）、`vite.config.ts`/`tsconfig.json`/`eslint.config.mjs`、后端 `pyproject.toml` 与 `uv.lock` 与源码、任务总数 52 与全部任务范围/验收点/依赖图。本次未启动 `T-027`，未写新功能代码。
- **基线与验收材料**：
{chr(10).join(mat_lines)}
  - 前置已验收历史基线：步骤 3 原修订 [M1-3-r2](#m1-3-r2)（`2026-12-24 14:04` 用户明确「验收通过，确认四项推荐」），其历史结论、`submission-snapshot/` 与 `accepted-snapshot/` 原样保留；本轮回退前的 Git 仓库基准提交为 `10917f33118265ca9d1aba691bf3a3f58ced8562`（升级前 `HEAD` 与 `origin/main` 一致）。**不可变提交快照目录**：`docs/test/evidence/M1/M1-3-r3/submission-snapshot/`（按仓库相对路径镜像上述全部材料、`web/` 三件套与本轮定稿验证 JSON，另含写入本记录后的 `project-progress.md` 快照副本）；[manifest.json](../test/evidence/M1/M1-3-r3/submission-snapshot/manifest.json) 记录每个镜像文件的 `path`、`sha256` 与 `sizeBytes`。快照内进度副本路径以代码给出（避免递归加载为活动进度分卷）：`docs/test/evidence/M1/M1-3-r3/submission-snapshot/docs/plan/project-progress.md`。
- **验证证据**：综合断言报告 [t007-r3-verification.json](../test/evidence/M1/M1-3-r3/t007-r3-verification.json) SHA-256={v_t007_hash}；门控结构化结果 [gate-results.json](../test/evidence/M1/M1-3-r3/gate-results.json) SHA-256={v_gate_hash}
- **验证详情补充**（全部脚本、原始日志与 JSON 持久归档于 `docs/test/evidence/M1/M1-3-r3/`，完整方法与数据见 [vite8-toolchain-upgrade-research.md](../tech/research/vite8-toolchain-upgrade-research.md) 第 5～6 节）：
  - **Node 24 运行口径实证**：本机 `D:\\.nodejs\\pnpm.exe` 独立二进制固定用同目录 Node `v22.14.0` 运行并注入子进程 PATH（实测外层 PATH 前置 Node 24 后 `pnpm --dir web exec node -v` 仍为 `v22.14.0`，缺 `createZstdDecompress` 会致 Vitest 的 undici 崩溃）。本轮所有前端门控统一以 `D:\\nvm\\v24.22.3\\node.exe` 驱动 corepack `pnpm@12.23.0`（缓存离线可用），实测子进程 `v24.22.3 ... zstd=function`（`gates/pnpm-via-node24-exec-node.log`）。另实证 Agent Shell `CI=true` 下 `pnpm install` 默认强制 frozen，故重生成锁文件显式执行一次 `install --no-frozen-lockfile`，随后恢复 `--frozen-lockfile` 复核。
  - **隔离候选与性能基线**：同机同输入隔离实测 `C-B0`（Vite `7.3.8`）对比 `C-B3`（Vite `8.4.6` 组合）：内部构建 `3,070 ms`（`built in 3.20s`）→ `495 ms`（区间 331～495 ms，约 6.2～9.6 倍提速），`tsc + vite build` 总耗时 `7,869 ms → 5,473 ms`。Vite `8.4.6` 安装时（`13:27`）包龄 24.20h、lucide `1.96.0` 47.21h、markdown-it `15.2.1` 49.67h 均满 24h 冷静期。原始隔离汇总镜像于 [C-B0-summary.json](../test/evidence/M1/M1-3-r3/isolation-reference/C-B0-summary.json) 与 [C-B3-summary.json](../test/evidence/M1/M1-3-r3/isolation-reference/C-B3-summary.json)。
  - **工作区全量门控（`run_gates.ps1` 可复跑，`gate-results.json` 11/11 exit 0）**：`install --frozen-lockfile` exit 0（含 `✓ Lockfile passes supply-chain policies` 24h 冷静期策略校验）、官方源 `audit --registry=https://registry.npmjs.org` exit 0 输出 `No known vulnerabilities found`（覆盖完整解析依赖图）、`typecheck`（tsc strict）exit 0、`eslint .` exit 0、`vitest run` 18 文件 **147/147** exit 0、`build`（`tsc && vite build`）exit 0（Vite 内部 `built in 346ms`，单独 `vite build` 344ms / 进程总耗时 713ms）；后端 `uv run --locked pytest` **113 passed**、`ruff check .` 与 `mypy app` 全 exit 0。注：门控脚本首跑因脚本内仓库根相对路径多写一级 `..` 未在正确目录运行而失败，首跑记录原样保留于 `docs/test/evidence/M1/M1-3-r3/gate-results-first-run-scriptpath-bug.json`（验证脚本路径笔误，非产品/依赖失败），修正后 11/11 通过。
  - **T-007 供应链与静态边界复验**：`verify_t007_r3.py` 断言 22+14 键集与精确版本逐项相等、无 `^`/`~`、`engines.node >=22.22.2`、TS `5.9.3`、`pnpm-workspace.yaml`/`vite.config.ts`/`tsconfig.json`/`eslint.config.mjs` 对 `HEAD` 零差异、零豁免、`esbuild` 构建授权不变（`esbuild@0.28.2` 为 Vite 8 optional peer 仍在锁图），锁项目包 368→321、babel 条目 23→0、rolldown `1.6.0`。负向 ESLint 探针（`src/core` import `react` 与 JSX `dangerouslySetInnerHTML`）均 exit 1 被 `no-restricted-imports` / `no-restricted-syntax` 拦截，探针文件测后删除（见 [t007-negative-eslint.log](../test/evidence/M1/M1-3-r3/t007-negative-eslint.log)）。
  - **产物与分包**：`web/dist` `.vite/manifest.json` 7 条目、动态懒加载分包 **5 个**不变、HTML 外部 CDN 引用 **0**、未打包 jsdom 构造器（粗匹配 `JSDOM` 仅命中 Readability 内部属性 `__JSDOMParser__`）；首屏入口 JS+CSS gzip `258,753 B`（较基线 `267,825 B` 少 `9,072 B`，约为 800 KB 预算的 31.6%，见 [dist-stats.json](../test/evidence/M1/M1-3-r3/dist-stats.json)）。入口 >500 kB chunk 告警在 Vite 7 基线同样存在，保持 `vite.config.ts` 零改动。
  - **真实浏览器无痕隔离验证（`--headless=new --incognito` + 独立临时 `user-data-dir` + `--disable-extensions` + 禁外网 `host-resolver-rules`）**：隔离动态端口 dev（代理至运行中 18080 显示「后端已连接」）、preview（Vite 8 构建产物）及运行中的 `http://127.0.0.1:5180` 三处实测：挂载、粘贴转换 H1/代码块/去广告/相对链接绝对化、三档切换、0 未捕获异常与 0 console error 核心断言全过，且三处输出的 Markdown（369 字符，SHA256 `71c9ae100c4948d2894207eadcb78f825335a550936d69b9819ac8d17bea0b87`）与 Vite 7.3.8 隔离基线 `C-B0` **逐字节一致**（证据：[browser-dev.json](../test/evidence/M1/M1-3-r3/browser-dev.json)、[browser-preview.json](../test/evidence/M1/M1-3-r3/browser-preview.json)、[browser-running-5180.json](../test/evidence/M1/M1-3-r3/browser-running-5180.json)）。
  - **5180 运行版本实测（「环境运行版本」规则，不用磁盘版本冒充进程版本）**：原 PID `24988` 热加载后 `/@vite/client` source map 内 `client.mjs` 长度约 33.9KB，仍与 Vite 7.3.8（33,862B）一致（服务端内核未换）。按规则 9 核实进程链（`34988→5380→11588→2996→24988` 均属本工作区 dev，保留用户终端外壳 PID `7736`）停旧后，经 `Win32_Process.Create` 以 `D:\\nvm\\v24.22.3\\node.exe` 直接运行 `vite.js --host 127.0.0.1 --port 5180 --strictPort` 启动新实例（PID `37192`，启动于 `13:33:50`，跨 Shell 调用存活已复验，5180 仅 1 个监听实例）。新进程 `/@vite/client` source map 首行 import 明确指向 `.pnpm/vite@8.4.6_.../env.mjs` 且与 Vite `8.4.6` 磁盘 `client.mjs` 仅差标准 define/import 重写，证实内存实跑 Vite `8.4.6`（见 [dev-server-5180-status.json](../test/evidence/M1/M1-3-r3/dev-server-5180-status.json)）。后端 `18080`（PID `34240`）未触碰。
- **受影响与未受影响分支核对（用户已确认轻量回退编排）**：
  - 被改阶段（步骤 3）：原 `已完成 + 已通过` 在实施期回退为 `进行中 + 未提交`，完成重验与快照后于本次提交转为 `待验收 + 待结论`；历史 `M1-3-r2` 结论与快照不改写。
  - 受影响任务：`T-007` 按 `已完成 → 开发中 → 已完成` 流转（重验原因与证据见 `T-007 调度` 与 `STEP-5C.md` T-007 卡）；`T-008`～`T-021` 源码不声明构建版本且在 Vite 8 下 tsc/eslint/Vitest 147/147 与浏览器输出均一致，保留任务级 `已完成`，最终统一由 5C 整阶段验收覆盖。
  - 保留结论的分支：步骤 4（任务总数 52、范围、验收点、依赖图不变）、5A/5B（纯静态 HTML/CSS/JS 原型，不经 Vite 构建，API 契约 v1.2 字段零改动）保留 `已完成 + 已通过` 并在「阶段推进概览」注明不受影响依据；5D 后端依赖/代码零改动（pytest 113/113、ruff、mypy 全过）且本就 `进行中 + 未提交`，保持原状。
  - 未提交/未启动的下游：5C/5D 保持 `进行中 + 未提交`（本就未做阶段验收）；步骤 6～9 本就 `待启动 + 未提交`（无已通过结论可失效），其阶段准入仍要求步骤 3 等前置验收通过，故 `M1-3-r3` 通过前自然阻断进入步骤 6 及以后。
- **任务核对**：`T-007` 验证表 3 行必验全部通过并在 `STEP-5C.md` 回填本轮证据链接；任务总表 `T-007` 恢复为 `已完成`，`T-001`～`T-026` 仍累计 **26/52 已完成**（50%），`T-027`～`T-052` 仍为 `待开发`（`T-027` 未启动）；步骤 4 任务拆解基线不变。
- **剩余风险与未验证项**：① 本提交及 ADR-005 尚未经用户 L3 验收，正式生效前步骤 3 已验收基线仍为 `M1-3-r2`；② 探针 `hasCheckbox` 在 Vite 7 基线与 Vite 8 下同为 false（普通列表文本输出，两者逐字节一致），属既有流水线行为，具体环节根因未在本轮定位，按仅建议域记录待后续单独核查，未在本轮改转换代码；③ 入口 chunk >500 kB 构建警告为基线既有现象，未改分包策略；④ 本机 `D:\\.nodejs\\pnpm.exe` 绑定 Node 22.14 的命令入口风险需持续按 `dev-info.md` 第 4/11 节规避；⑤ PRD 全量 71 个 Given/When/Then 场景、H-18 基准集与步骤 8 性能/安全整版测试未在本轮执行，留待后续授权阶段。
- **请用户判断**（仅 L3 业务与基线接受判断，L1/L2 客观检查已由 Agent 独立全部完成）：
  1. **是否确认 Vite 8 前端构建工具链修订正式成为步骤 3 生效基线**：即 `vite@8.4.6`（Rolldown `1.6.0` / OXC minify）+ `@vitejs/plugin-react@6.4.0` + `lucide-react@1.96.0` + `markdown-it@15.2.1`、`engines.node >=22.22.2`，TS 保持 `5.9.3`、22+14 分组与 24h 冷静期零豁免不变（已在 `http://127.0.0.1:5180` 实跑 Vite 8 供直接试用）。
  2. **是否确认 ADR-005 生效与 ADR-001 部分取代关系**：`M1-3-r3` 通过后，ADR-005 由 `提议` 转 `已接受`，仅取代 ADR-001 中 Vite 7 构建工具链及 `lucide-react 1.94.0`/`markdown-it 15.2.0` 版本子项；ADR-001 其余 React/Radix/Tailwind/Turndown/CodeMirror/FastAPI/无数据库/本地打包决策继续 `已接受` 有效，`tech-arch.md` `v1.2` 同步生效。
  3. **验收结论回复方式**：确认通过请明确回复「验收通过 M1-3-r3」（或「验收通过步骤 3」并指明 r3）；若有修改意见请说明。通过后 Agent 仅同步生效状态文字（ADR-005 状态、ADR-001/`tech-arch.md`/`INDEX.md` 生效标注）并另存 `accepted-snapshot/`，不改不可变 `submission-snapshot/` 与本次配对哈希；**验收通过本身不包含启动 `T-027`～`T-032` 的授权**，后续是否继续 5C 剩余任务由您另行决定。本轮本地 Git 提交与推送属您已授权的工作区检查点操作，不代表 L3 验收通过。
- **结论 / 用户反馈 / 通过时间**：待结论 / 无 / 无
- **提交事件**：{stamp}（UTC+8）按用户 2026-12-25 明确的 Vite 8 升级组合、engines 收紧与门控编排授权，将步骤 3 由 `已完成 + 已通过`（`M1-3-r2`）按回退规则转为 `进行中 + 未提交` 实施，`T-007` 退回 `开发中` 重验；完成全量门控、浏览器与后端回归、5180 运行版本替换核实、文档同步与不可变提交快照三方 SHA256 核对后，首次提交修订 `M1-3-r3` 验收，步骤 3 当前修订转为 `待验收 + 待结论`，`T-007` 恢复 `已完成`（关联历史已通过记录 [M1-3-r2](#m1-3-r2)，原结论与快照保留不改写）。冻结 PRD v0.7 哈希未变（`5d0668b3…0480`）。停在 `待验收 + 待结论` 门控等待用户 L3 结论，不代签，不自动进入 `T-027`。随后按用户「验证通过后本地提交并推送」授权执行 Git `commit` 与 `git push origin main`（工作区检查点入库，非阶段验收通过）。
"""

    marker = "\n---\n\n<a id=\"m1-4-r1\"></a>"
    if marker not in text:
        raise SystemExit("未找到 M1-4-r1 前的插入锚点")
    text = text.replace(marker, record.rstrip() + "\n\n---\n\n<a id=\"m1-4-r1\"></a>", 1)

    snapshot_block = f"""
### {stamp} 进度快照

**当前进度**：里程碑 M1 共 11 个阶段中 4 个已验收通过（步骤 1-2、4、5A、5B），步骤 3 已验收历史基线 `M1-3-r2` 保留、当前修订 `M1-3-r3`（Vite 8 构建工具链升级候选）已提交验收（`待验收 + 待结论`）；任务池 52 个任务中 `T-001`～`T-026` 共 **26/52 已完成（50%）**，`T-027`～`T-052` 共 **26 个 `待开发`**（0 个开发中）。5C/5D 阶段验收均为 `进行中 + 未提交`，步骤 6～9 均为 `待启动 + 未提交`。

**已完成**：
- 前端构建工具链升级实施与全量客观验证：`vite@8.4.6`、`@vitejs/plugin-react@6.4.0`、`lucide-react@1.96.0`、`markdown-it@15.2.1` 精确升级，`engines.node` 收紧为 `>=22.22.2`，TS `5.9.3`、22+14 分组、24h 冷静期零豁免与 `allowBuilds` 不变；锁文件重生成（项目包条目 368→321，rolldown `1.6.0`），冻结复装与官方源 audit 0 漏洞通过。
- 质量与回归门控：Node `24.22.3` 下 tsc、eslint、Vitest 147/147、vite build 全 exit 0（Vite 内部构建 346ms），T-007 两项 ESLint 负向边界拦截 exit 1 生效；后端 pytest 113/113、ruff、mypy 全 exit 0；无痕隔离 Chrome 在隔离 dev/preview 与运行中 `5180` 输出 Markdown 与 Vite 7.3.8 基线逐字节一致。
- `T-007` 工具链重验（`已完成 → 开发中 → 已完成`）与文档/追溯同步：新建 `CHG-20261225-01`、调研记录 `vite8-toolchain-upgrade-research.md`、`ADR-005`（`提议`），ADR-001 追加只读关联注记，`tech-arch.md` 标记 `v1.2` 候选，同步 `project-rules.md`、`dev-info.md`（v1.4）、`STEP-5C.md` T-007 与 `INDEX.md`；不可变提交快照与 `manifest.json` 三方哈希一致。
- `5180` 前端运行进程版本替换：原进程热加载后内存仍为 Vite 7 客户端，已核实归属停旧并启动新实例（PID `37192`），实测内存执行 Vite `8.4.6`（Node `v24.22.3`），后端 `18080` 服务持续运行未受影响。

**进行中**：
- 无正在编码的业务任务（`T-007`～`T-026` 均 `已完成`，`T-027`～`T-052` 均 `待开发`）；步骤 3 修订 `M1-3-r3` 处于 `待验收 + 待结论`，等待用户 L3 验收结论。

**下一步**：
- 等待用户对 [M1-3-r3](#m1-3-r3) 给出明确 L3 结论：通过（如回复「验收通过 M1-3-r3」）后同步 ADR-005 转 `已接受`、ADR-001 部分取代注记与 `tech-arch.md`/`INDEX.md` 生效文字并另存 `accepted-snapshot/`；若有修改意见按「待验收提交失效」保留本次快照并新建 `M1-3-r4` 修订。
- 在 `M1-3-r3` 验收结论与后续授权明确前，不启动 `T-027`～`T-032`、不提交 5C/5D 阶段验收；后续 Git 提交推送亦须另行授权（本轮升级检查点提交推送已获专项授权执行）。

**风险与阻塞**：
- 唯一推进门控为 `M1-3-r3` 的 L3 用户验收（无技术阻塞）；已验收历史基线 `M1-3-r2` 与不可变快照未被改写，可回退路径明确（见调研记录第 7 节）。
- 本机 `D:\\.nodejs\\pnpm.exe` 绑定 Node `22.14.0` 的调用陷阱已在 `dev-info.md` 第 4/11 节写明规避命令；`hasCheckbox` 探针差异为基线相同既有行为（仅建议域待后续核查）；>500 kB chunk 警告为基线既有现象。

**关键决策/变更**：
- 用户明确采纳「Vite 8 组合（TS 5.9.3 保持）」「包含 engines 下限收紧（`>=22.22.2`）」「验证通过后本地提交并推送」，并确认轻量回退编排（仅步骤 3 提交 `M1-3-r3` 待验收、`T-007` 重验，4/5A/5B 保留已通过并记录依据，5C/5D 保持进行中+未提交）；建立 `CHG-20261225-01` 与 `ADR-005`，按只增不改原则保留 `M1-3-r2` 全部历史验收记录与快照。

**验证与验收状态**：
- 官方只读脚本检查、不可变历史快照零改动核对、PRD 哈希核对与 `--verify-snapshots` 自动哈希配对均在提交前独立执行通过（结果记录于当轮交付汇报与 `docs/test/evidence/M1/M1-3-r3/` 终检输出）；L3 结论保持 `待结论`，未代签。
"""
    text = text.rstrip("\n") + "\n" + snapshot_block
    write_preserve(PROGRESS, text, crlf)

    # 生成不可变提交快照（禁止覆盖）
    mirror_files = [m[0] for m in MATERIALS] + ["docs/plan/project-progress.md"] + EVIDENCE_JSONS_TO_MIRROR
    for rel in mirror_files:
        src = REPO / rel
        dst = SNAP_DIR / rel
        dst.parent.mkdir(parents=True, exist_ok=True)
        shutil.copyfile(src, dst)

    manifest_files = []
    for rel in sorted(mirror_files):
        b = (REPO / rel).read_bytes()
        manifest_files.append({
            "path": rel.replace("\\", "/"),
            "sha256": sha256_bytes(b),
            "sizeBytes": len(b),
        })
    manifest = {
        "recordId": "M1-3-r3",
        "milestone": "M1",
        "stage": "3",
        "statusAtSubmission": "待验收 + 待结论",
        "submittedAt": f"{stamp}（UTC+8）",
        "date": iso_date,
        "supersedesSubmission": "无（M1-3-r2 为上一轮已验收通过基线，非待验收失效；本轮为已验收阶段工具链子集修订后的首次 r3 提交，M1-3-r2 记录与快照原样保留）",
        "changeId": "CHG-20261225-01",
        "adrIds": ["ADR-005（提议）", "ADR-001（部分子项拟被取代，已接受历史记录保留）"],
        "baseline": {
            "prdSha256": sha256_bytes((REPO / "docs/prd/prd.md").read_bytes()),
            "localGitBaselineCommit": "10917f33118265ca9d1aba691bf3a3f58ced8562",
            "gitCommitAuthorizedByUser": "验证通过后本地提交并推送（检查点提交，非 L3 验收通过）",
            "skillVersionCreatedBaseline": "general-1.71.8",
            "skillVersionExecuting": "general-1.72.0",
            "apiContractUnchanged": "api-contract.md v1.2 本轮零修改",
            "acceptedStep3BaselineBeforeSubmission": "M1-3-r2（tech-arch v1.1）在 M1-3-r3 L3 通过前仍为已验收历史基线",
        },
        "snapshotDirRepoRelative": "docs/test/evidence/M1/M1-3-r3/submission-snapshot",
        "files": manifest_files,
    }
    (SNAP_DIR / "manifest.json").write_text(
        json.dumps(manifest, ensure_ascii=False, indent=2) + "\n", encoding="utf-8"
    )

    # 三方回读核对
    m_read = json.loads((SNAP_DIR / "manifest.json").read_text(encoding="utf-8"))
    assert len(m_read["files"]) == len(mirror_files)
    for item in m_read["files"]:
        src_b = (REPO / item["path"]).read_bytes()
        snap_b = (SNAP_DIR / item["path"]).read_bytes()
        assert sha256_bytes(src_b) == item["sha256"], f"src mismatch {item['path']}"
        assert sha256_bytes(snap_b) == item["sha256"], f"snap mismatch {item['path']}"
        assert len(src_b) == item["sizeBytes"] and len(snap_b) == item["sizeBytes"]
    assert sha256_bytes((REPO / "docs/prd/prd.md").read_bytes()) == "5d0668b3a0d640a84784837504ef084030889c73afe8d6b05cdfb20b0e0fc480"
    print(f"THREE_WAY_VERIFIED files={len(m_read['files'])} prd_frozen_ok=True stamp={stamp}")


if __name__ == "__main__":
    main()
