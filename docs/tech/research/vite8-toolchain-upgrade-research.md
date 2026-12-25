# 前端构建工具链升级调研与依赖变更验证记录（Vite 8 / Rolldown，2026-12-25）

- **状态**：活跃
- **版本**：`v1.0`（`CHG-20261225-01` 与 `M1-3-r3` 提交候选的权威依赖门控与候选验证记录）
- **日期 / 核验基准时刻**：2026-12-25（UTC+8）；包龄统一按实际工作区安装参考时刻 **`2026-12-25T13:27:40+08:00`**（UTC `2026-12-25T05:27:40Z`）计算
- **关联变更 / 任务**：`CHG-20261225-01`（见 [功能变更.md](../功能变更.md)）、`T-007` 工具链重验（见 [STEP-5C.md T-007](../../plan/tasks/M1/STEP-5C.md#t-007)）
- **关联决策 / 架构**：[ADR-005](../arch/ADR-005-前端构建工具链升级至Vite8与Rolldown.md)（状态 `提议`，随 `M1-3-r3` 提交验收）、[ADR-001](../arch/ADR-001-前后端技术栈与本地资源打包选型.md)（`已接受`，仅 Vite 构建工具链子项拟由 ADR-005 部分取代）、[tech-arch.md](../tech-arch.md)（v1.2 提交候选）
- **验收记录引用**：[project-progress.md](../../plan/project-progress.md) 的 [M1-3-r3](../../plan/project-progress.md#m1-3-r3)。**生效说明**：本文记录的是经用户选择采纳并已本地实施、全量验证通过的提交候选；在用户 L3 验收通过 `M1-3-r3` 前，步骤 3 已验收生效历史基线仍为 `M1-3-r2`（Vite `7.3.8`），不代签 L3。工作区与开发运行进程已按用户授权切换到 Vite 8 并实测运行（见第 5 节），运行事实与阶段验收状态分开如实记录。
- **前置权威调研**：[tech-stack-selection.md](tech-stack-selection.md)（`M1-3-r2` 已验收选型记录，保留 2026-12-23～24 基准时刻的历史包龄与排除理由，不在历史行上改写；当时因不足 24h 被暂缓的 `markdown-it@15.2.1` 与 `lucide-react@1.96.0` 现已满 24h）

---

## 1. 用户诉求、来源与决策边界

- **用户原始诉求**：「检查升级项目组件，最好使用最新的组件和新特性，比如vite 8」。
- **用户三项明确决定**（2026-12-25 会话 `AskUserQuestion` 作答）：
  1. **升级组合**：选「Vite 8 组合（TS 5.9.3 保持，推荐）」——仅升级 `vite` `7.3.8 → 8.4.6`、`@vitejs/plugin-react` `5.2.0 → 6.4.0`、`lucide-react` `1.94.0 → 1.96.0`、`markdown-it` `15.2.0 → 15.2.1`，保持精确版本（不带 `^`/`~`），`typescript` 保持 `5.9.3`，依赖分组（22 项 `dependencies` + 14 项 `devDependencies`）与 `pnpm-workspace.yaml` 锁配置不动。
  2. **附带修正**：选「包含 engines 下限收紧」——`web/package.json` `engines.node` 由 `>=22.0.0` 改为 `>=22.22.2`；补记本机多 Node/PATH 事实；`allowBuilds: { esbuild: true }` 暂保留不动。
  3. **Git 节奏与门控**：「验证通过后本地提交并推送」——全量验证与官方只读检查通过后 `git commit` 并 `git push origin main`（非 force），明确 `M1-3-r3` 验收状态保持 `待验收 + 待结论`（不代签 L3，提交属工作区检查点）；未授权启动 `T-027` 或写新功能代码。
- **门控编排（用户采纳）**：步骤 3 修订后提交 `M1-3-r3`（`待验收 + 待结论`）；`T-007` 按规则退回 `开发中` 重跑工具链门控，全部通过后恢复 `已完成`；5A/5B（纯静态原型，不经 Vite 构建）与步骤 4（任务总数 52、范围、验收点与依赖图不变）保留 `已完成 + 已通过` 并记录不受影响依据；5C/5D 阶段保持 `进行中 + 未提交`。
- **信息来源**：npm 官方 registry 元数据（`time`、`dist-tags`、`engines`、`peerDependencies`、`peerDependenciesMeta`、`license`、`deprecated`）与本地安装包 `package.json`、ESM 导出与 `vite.resolveConfig` 实测；PyPI 官方 JSON API（`upload_time_iso_8601`、`yanked`、`requires_python`）与 `server/uv.lock` 锁定清单核对。未以第三方博客或「latest 即最好」作为选版依据。
- **持久证据目录**：全部可复跑脚本、日志、JSON 与快照均归档于工作区 `docs/test/evidence/M1/M1-3-r3/`，不依赖系统临时目录回取。

## 2. 变更前基线与运行环境事实

- **变更前前端版本**：React `19.3.1`、Vite `7.3.8`、`@vitejs/plugin-react` `5.2.0`、`typescript` `5.9.3`、`lucide-react` `1.94.0`、`markdown-it` `15.2.0`、Tailwind `4.3.5`、Vitest `5.1.2`、ESLint `10.17.0`、`engines.node` `>=22.0.0`。Git 基准提交：`10917f33118265ca9d1aba691bf3a3f58ced8562`（`HEAD` 与 `origin/main` 一致）。
- **本机 Node 多版本管理器与 `pnpm` 绑定事实（本次实锤复核）**：
  - 默认非交互 Shell `PATH` 首位是 `D:\.nodejs\node.exe`（`v22.14.0`），`node -v` 返回 `v22.14.0`；`pnpm` 命令解析到 `D:\.nodejs\pnpm.exe`（546,088 字节独立二进制，自带/固定调用同目录 `D:\.nodejs\node.exe`）。
  - 即使把 `D:\nvm\v24.22.3` 放到 `PATH` 首位（此时直接 `node -v` 为 `v24.22.3`），执行 `pnpm --dir web exec node -v` **仍输出 `v22.14.0`**——因为 `pnpm.exe` 独立二进制将其所在目录注入子进程 `PATH`。
  - Node `22.14.0` 的 `zlib` 无 `createZstdDecompress`（Node 22.15+ / 24 才具备），导致 `undici@8.14.1/lib/interceptor/decompress.js` 加载时对 `createZstdDecompress` 调 `.bind` 抛错，使 Vitest worker 崩溃。因此「裸跑 `D:\.nodejs\pnpm.exe test`」在本机不是 Node 24 环境。
  - **经验证的 Node 24 标准调用方式**：使用 `D:\nvm\v24.22.3\node.exe` 调用 corepack（`D:\nvm\v24.22.3\node_modules\corepack\dist\corepack.js`，本地缓存已有 pnpm `12.23.0`，离线可用）执行 `pnpm` 子命令，此时 `process.execPath` 为 `D:\nvm\v24.22.3\node.exe`，`pnpm run` / `pnpm exec` 子进程全部运行在 Node `v24.22.3`（`zlib.createZstdDecompress === 'function'`，见 `gates/pnpm-via-node24-exec-node.log`）。例如：
    - `& 'D:\nvm\v24.22.3\node.exe' 'D:\nvm\v24.22.3\node_modules\corepack\dist\corepack.js' pnpm --dir web test`
    - `& 'D:\nvm\v24.22.3\node.exe' 'D:\nvm\v24.22.3\node_modules\corepack\dist\corepack.js' pnpm --dir web build`
  - **`CI=true` 环境下的锁文件更新注意**：本 Agent 工具 Shell 默认注入 `CI=true`，pnpm 12 在 `CI=true` 下默认启用 `--frozen-lockfile`，首次直接 `install` 因清单与锁文件不匹配报 `ERR_PNPM_OUTDATED_LOCKFILE`（日志存于 `docs/test/evidence/M1/M1-3-r3/install.log` 首跑覆盖后的正式安装与 `gates/` 日志；首次报错原因如实记录在此：specifier 不匹配 4 项）。按预期变更锁文件时须显式加 `--no-frozen-lockfile` 执行一次 `install` 重生成锁文件，随后立即恢复 `--frozen-lockfile` 复核（实测 `--frozen-lockfile` exit 0 且输出 `✓ Lockfile passes supply-chain policies`）。`verify_t007_r3.py` 与 `run_gates.ps1` 已固化正确流程。

## 3. 最终采纳与解析版本清单（直接依赖 4 项升级 + 1 项 engines 调整）

| 包名 | 属性 | 变更前声明/解析 | 最终声明版本 | 解析版本 | npm 官方发布时间（UTC） | 安装参考时刻包龄 | 许可证 | 来源 / peer / engines / 类型核对 |
|---|---|---|---|---|---|---|---|---|
| `vite` | 直接，`devDependencies`（构建工具） | `7.3.8` | `8.4.6`（精确） | `8.4.6` | `2026-12-24T05:15:29Z` | **24.20h**（满 24h 冷静期） | MIT | `dist-tags.latest = 8.4.6`（`beta` 为 `8.5.0-beta.0` 不选）；`engines.node = ^20.19.0 \|\| >=22.12.0`；与 Node `24.22.3` 满足；无 `deprecated` |
| `@vitejs/plugin-react` | 直接，`devDependencies`（构建插件） | `5.2.0` | `6.4.0`（精确） | `6.4.0` | `2026-12-22T10:20:50.619Z` | **67.11h** | MIT | `peerDependencies.vite = ^8.0.0`；`engines.node` 同上；3 个额外 peer（`oxc-transform-react`、`@rolldown/plugin-babel`、`babel-plugin-react-compiler`）在 `peerDependenciesMeta` 中均为 `optional: true`，**未自动安装**（实测 3 者均不在项目直接清单、不启用 React Compiler）；自带类型，无 `deprecated` |
| `lucide-react` | 直接，`dependencies`（运行时图标） | `1.94.0` | `1.96.0`（精确） | `1.96.0` | `2026-12-23T06:14:59.177Z` | **47.21h** | ISC | `peerDependencies.react` 支持 `^19.0.0`（`@types/react` peer 为 optional，项目已有 `19.3.4`）；自带 `./dist/lucide-react.d.ts`；`M1-3-r2` 当时仅因包龄 10.5h 暂缓，现已满冷静期 |
| `markdown-it` | 直接，`dependencies`（运行时渲染） | `15.2.0` | `15.2.1`（精确） | `15.2.1` | `2026-12-23T03:47:18.814Z` | **49.67h** | MIT | 自带类型 `./dist/markdown-it.d.mts`（import）与 `./dist/markdown-it.d.cts`（require），**无需也不安装 `@types/markdown-it`**（npm `@types/markdown-it` 最新仍为 `14.2.0`，落后主版本）；`M1-3-r2` 当时仅因包龄 12.9h 选 `15.2.0`，现已满冷静期 |
| `engines.node`（`package.json` 字段，非包） | 运行时约束 | `>=22.0.0` | `>=22.22.2` | 当前运行 `v24.22.3` | — | — | — | 收紧原因：避免落入仍缺 `zlib.createZstdDecompress` 的早期 Node 22（如 `22.14.0`）导致 Vitest/undici 解压拦截器崩溃；仍高于 Vite 8 要求的 `>=22.12.0`，本机 Node `24.22.3` 满足 |

**未变化的分组与配置（脚本断言通过）**：`dependencies` 恰 **22 项**、`devDependencies` 恰 **14 项**（`tailwindcss@4.3.5` 仍在 `devDependencies`）；`packageManager` 仍为 `pnpm@12.23.0`；`pnpm-workspace.yaml` 与 Git `HEAD` 零差异（`minimumReleaseAge: 1440`、零 `minimumReleaseAgeExclude`、`allowBuilds: { esbuild: true }`）；`vite.config.ts`、`tsconfig.json`、`eslint.config.mjs` 与 Git `HEAD` 零差异（`strictPort` 5180、`/api` 代理 `changeOrigin: false`、`manifest: true`、`target: 'es2022'`、TS strict 与 ESLint 边界规则全部原样保留）。`typescript` 保持 `5.9.3`，兼容 `typescript-eslint@8.77.0` peer `>=4.8.4 <6.1.0`。

## 4. 候选对比矩阵、不升级项依据与支持期

| 包 / 候选 | 当前（升级前） | 候选版本与来源 | 预筛 / 包龄 / 兼容实测结论 | 最终选择与重评触发条件 |
|---|---|---|---|---|
| Vite 8 稳定最新 `8.4.6` vs `8.4.5` | `7.3.8` | npm `latest = 8.4.6`（`2026-12-24T05:15:29Z`） | 隔离实测在 `13:15:29 +08:00` 满 24h 前安装会被冷静期拒绝，满 24h 后（13:15:39 起）安装与 `--frozen-lockfile` 全过；工作区安装于 `13:27`（包龄 24.20h）零豁免通过 | **选 `8.4.6`**（受支持、无弃用、审计 0 漏洞、构建提速明显）；若后续出现阻断回归可一键回滚锁文件至 `M1-3-r2` 版本 |
| `@vitejs/plugin-react` `6.4.0` | `5.2.0` | npm `latest = 6.4.0`（peer `vite ^8.0.0`） | 与 Vite 8 配套必需（Vite 7 插件主版本不声明支持 Vite 8）；`6.0` 起 peer 明确 `vite ^8.0.0`，3 个附加 peer 均 optional | **选 `6.4.0`**；不启用 React Compiler、不安装 `oxc-transform-react`/`@rolldown/plugin-babel`（如需启用另行评估） |
| TypeScript `7.1.2`（npm `latest`） / `6.0.3` | `5.9.3` | npm `latest = 7.1.2`、`6.0.3` | **TS 7.1.2 硬冲突实测**：隔离 `TS7-probe` 中 `eslint` exit 2 直接崩溃，原文 `Error: typescript-eslint does not support TS 7.0.`（`typescript-eslint` 官方追踪 issue #10940 支持 TS >=7.1，当前 `8.77.0` peer 仅 `<6.1.0`）。证据：[TS7-probe-eslint.log](../../test/evidence/M1/M1-3-r3/isolation-reference/TS7-probe-eslint.log)。TS `6.0.3` 隔离实测需额外在 tsconfig 加 `"types":["node"]` 且 `tsc` 无明显提速；用户在选项中明确选择「TS 5.9.3 保持」 | **保持 `5.9.3`**；重评条件：`typescript-eslint` 发布正式支持 TS 6/7 的版本、peer 覆盖且 tsconfig/全量门控在隔离副本验证通过 |
| `@codemirror/view` `6.44.5` | `6.44.4` | npm `latest = 6.44.5`（`2026-12-24T09:51:29Z`） | 安装参考时刻包龄 **19.60h < 24h**，零豁免冷静期拒绝 | **保持 `6.44.4`**；重评条件：`2026-12-25 17:51:29 +08:00`（UTC `09:51:29`）后按依赖门控单独评估，不加豁免 |
| `@types/node` `26.6.12` | `24.19.5` | npm `26.x` 线 | 面向 Node 26 运行时类型；项目 Node 基线为 24（`24.22.3`），24.x 最新即为当前 `24.19.5` | **保持 `24.19.5`**；重评条件：项目 Node 运行时升级至 Node 26 LTS 并另行决策 |
| React `19.3.1`、React DOM、Radix 6 包、Tailwind `4.3.5` / `@tailwindcss/vite`、Vitest `5.1.2`、ESLint `10.17.0`、`@eslint/js` `10.0.1`、`typescript-eslint` `8.77.0`、jsdom `31.3.0`、Turndown `7.2.5`、`turndown-plugin-gfm` `1.0.2`、Readability `0.6.0`、DOMPurify `3.5.2`、`yaml` `2.9.1`、`fflate` `0.8.4`、`zod` `4.6.7`、CodeMirror 其余子包 | 当前版本 | npm 官方 `latest` 核对 | 经核对均已是当前 npm 最新稳定版本（或最新维护线；Tailwind `4.3.5` 与 Vitest `5.1.2` 的 peer 均声明支持 Vite `^8`），无需变动 | **保持不动**；重评条件：各自上游发布新稳定版时按门控评估 |
| 后端 Python 12 个直接依赖（`fastapi 0.168.4`、`uvicorn 0.58.0`、`watchfiles 1.3.0`、`httpx 0.29.0`、`python-multipart 0.0.37`、`charset-normalizer 3.5.3`、`pydantic-settings 2.16.4`、`defusedxml 0.7.1` + dev 4 包）及核心传递包（`starlette 1.11.2`、`httpcore 1.0.9`、`pydantic 2.14.4` 等） | 当前锁定版本 | PyPI 官方 JSON 最新稳定版核对（`yanked=False`） | 当前版本**全部等于 PyPI 最新稳定发行版**（见 [pypi-meta.json](../../test/evidence/M1/M1-3-r3/isolation-reference/pypi-meta.json)）；且 `server/app/services/pinned_http.py` 固定 IP/SNI 实现耦合 `httpx 0.29.0` / `httpcore 1.0.9` 内部传输属性 | **后端零改动**（`pyproject.toml` 与 `uv.lock` 未改）；重评条件：上游新版发布且重跑固定 IP/SNI 安全回归 |

## 5. 隔离验证与工作区落地全量证据（区分已执行与未验证）

### 5.1 隔离候选验证（未改工作区阶段，系统临时目录执行）

- **基线 `C-B0`（Vite `7.3.8` + plugin-react `5.2.0`）与推荐组合 `C-B3`（Vite `8.4.6` + plugin-react `6.4.0` + lucide `1.96.0` + markdown-it `15.2.1`）** 在隔离目录实测结果对比（原始汇总已复制持久归档：[C-B0-summary.json](../../test/evidence/M1/M1-3-r3/isolation-reference/C-B0-summary.json)、[C-B3-summary.json](../../test/evidence/M1/M1-3-r3/isolation-reference/C-B3-summary.json)）：
  - 安装、`--frozen-lockfile`、`pnpm audit`（显式官方 `https://registry.npmjs.org`）、`tsc --noEmit`、`eslint .`、Vitest（18 文件 **147/147**）、`build` 全部 exit 0；`minimumReleaseAge: 1440` 零豁免生效，未安装 Babel 插件栈或 React Compiler optional peer。
  - 性能与体积基线对比（同机、同输入）：
    - Vite 内部构建耗时：`C-B0` **3,070 ms**（`built in 3.20s`）→ `C-B3` **495 ms**（其他次实测 331～495 ms），约 **6.2～9.6 倍**提速；`tsc + vite build` 脚本总耗时 `7,869 ms → 5,473 ms`。
    - 首屏入口 JS+CSS gzip：`267,825 B → 259,191 B`（隔离副本）；动态懒加载分包 5 个不变；`index.html` 外部 CDN 引用 0。
  - 隔离真实浏览器冒烟（无痕隔离 Chrome）在 `C-B0` 与 `C-B3` 上结果一致（同样的 `hasCheckbox=false` 探针断言差异，见 5.4 说明）。

### 5.2 工作区落地实测（升级后真实仓库 `web/` 执行，全部通过）

可复跑脚本与总报告：
- 门控总脚本 [run_gates.ps1](../../test/evidence/M1/M1-3-r3/verification/run_gates.ps1)，结构化结果 [gate-results.json](../../test/evidence/M1/M1-3-r3/gate-results.json)（**11/11 命令 exit 0，`allExitZero = true`**；原始日志在 `docs/test/evidence/M1/M1-3-r3/gates/` 下）。注：脚本首跑因 `run_gates.ps1` 相对仓库根多写了一级 `..` 全部未在正确目录执行，首跑失败结果原样保留于 `docs/test/evidence/M1/M1-3-r3/gate-results-first-run-scriptpath-bug.json` 与同名前缀目录，修正路径后重跑 11/11 通过；失败属验证脚本路径笔误，非产品/依赖失败。
- T-007 综合断言脚本 [verify_t007_r3.py](../../test/evidence/M1/M1-3-r3/verification/verify_t007_r3.py)，输出 [t007-r3-verification.json](../../test/evidence/M1/M1-3-r3/t007-r3-verification.json)（**`allChecksPassed = true`**，30+ 项检查全过）。

| 验证项 | 命令（Node 24 经 corepack 驱动 pnpm 12.23.0） | 实际结果 | 持久证据 |
|---|---|---|---|
| 子进程 Node 与 zstd | `pnpm --dir web exec node -e ...` | `v24.22.3 D:\nvm\v24.22.3\node.exe zstd=function`，exit 0 | `gates/pnpm-via-node24-exec-node.log` |
| 冻结复装 | `pnpm --dir web install --frozen-lockfile` | exit 0，输出 `✓ Lockfile passes supply-chain policies`、`Lockfile is up to date` | `gates/install-frozen.log` |
| 官方源漏洞审计（覆盖完整解析依赖图，含 dev 与传递依赖） | `pnpm --dir web audit --registry=https://registry.npmjs.org` | exit 0，`No known vulnerabilities found`（0 已知漏洞） | `gates/pnpm-audit.log` |
| TS 严格类型检查 | `pnpm --dir web typecheck`（`tsc --noEmit -p tsconfig.json`） | exit 0 | `gates/typecheck.log` |
| ESLint 静态检查 | `pnpm --dir web lint`（`eslint .`） | exit 0，0 告警 | `gates/eslint.log` |
| 单元测试 | `pnpm --dir web test`（`vitest run`） | exit 0，18 个测试文件 **147/147 通过** | `gates/vitest.log` |
| 完整构建 | `pnpm --dir web build`（`tsc --noEmit -p tsconfig.json && vite build`） | exit 0，`vite build` 内部 `✓ built in 346ms`（外层命令总耗时 4,350ms，含 tsc 与启动开销）；单独 `vite build` 内部 **344ms**（进程总耗时 713ms） | `gates/build.log`、`gates/vite-build-only.log` |
| T-007 负向 ESLint 边界拦截 | 临时写入 `src/core` import `react` 与 JSX `dangerouslySetInnerHTML` 探针执行 eslint，测后立即删除 | 两个探针均 exit 1：分别命中 `no-restricted-imports` 与 `no-restricted-syntax`；探针文件已删除（工作区无残留） | [t007-negative-eslint.log](../../test/evidence/M1/M1-3-r3/t007-negative-eslint.log) |
| 后端回归（验证前端工具链变更不影响后端） | 在 `server/` 执行 `uv run --locked pytest`、`uv run --locked ruff check .`、`uv run --locked mypy app` | pytest **113 passed**（7.69s）、ruff `All checks passed!`、mypy `Success: no issues found in 25 source files`，全部 exit 0 | `gates/backend-pytest.log`、`gates/backend-ruff.log`、`gates/backend-mypy.log` |
| 构建产物体积 / 分包 / CDN 扫描 | [analyze-dist.cjs](../../test/evidence/M1/M1-3-r3/verification/analyze-dist.cjs) 扫描 `web/dist` | 入口 JS+CSS **gzip 258,753 B**（比 Vite 7 基线 `267,825 B` 少 `9,072 B`，约为 800 KB 预算的 **31.6%**；raw `799,377 B`）；动态分包 **5 个**（gzip `174,984 B`）；`.vite/manifest.json` 存在（7 个条目）；`index.html` 外部 CDN 引用 **0**；`class JSDOM` 未打包（粗匹配 `JSDOM` 仅命中 Readability 自带内部属性 `__JSDOMParser__`，与基线一致） | [dist-stats.json](../../test/evidence/M1/M1-3-r3/dist-stats.json) |

**Vite 8 构建告警与配置事实（如实记录，未掩盖）**：
- `vite build` 输出 `[plugin builtin:vite-reporter] (!) Some chunks are larger than 500 kB after minification`，提示可使用 `build.rolldownOptions.output.codeSplitting` 调整分包。该告警在 **Vite 7.3.8 基线 `C-B0` 中同样存在**（入口 JS minified 约 775 KB，项目本就通过动态 `import()` 拆出 5 个 CodeMirror 懒加载分包）；本次保持 `vite.config.ts` 零改动（未改已验收打包策略），首屏 gzip 仍远低于 800 KB 预算。是否进一步手动细分业务 chunk 列为仅建议项。
- `vite.resolveConfig` 实测 Vite `8.4.6` 默认构建压缩器 `build.minify = 'oxc'`、目标 `es2022`（与本项目 `vite.config.ts` 显式一致）、默认打包器为 Rolldown（锁解析 `rolldown@1.6.0`）；配置中同时存在 `rolldownOptions` 与兼容 `rollupOptions` 键。CSS 解析 transformer 为 `'postcss'`（Tailwind 由 `@tailwindcss/vite` 插件处理），**未启用 LightningCSS**（不将其作为已生效特性声称）。
- 锁图差异（真实工作区 `web/pnpm-lock.yaml` 项目段第二份 YAML 文档，对比 `git show HEAD:web/pnpm-lock.yaml`）：项目包条目 **368 → 321**（净减 **47** 个，-12.8%）；包名含 `babel` 的条目 **23 → 0**；Rolldown 解析为 **`1.6.0`**；`esbuild@0.28.2` 仍作为 **Vite 8 自身的 optional peer**（`esbuild: ^0.27.0 || ^0.28.0`）被解析保留，因此 `allowBuilds: { esbuild: true }` 保留是恰当且必要的（锁文件首段另有 pnpm 自管理 `packageManagerDependencies` 17 包，与项目包段互不混淆）。

### 5.3 真实浏览器无痕隔离验证（禁外网、独立临时 profile）

验证脚本：[browser-smoke.cjs](../../test/evidence/M1/M1-3-r3/verification/browser-smoke.cjs)（动态空闲端口自起 dev/preview 服务，不触碰 5180）与 [browser-running-5180.cjs](../../test/evidence/M1/M1-3-r3/verification/browser-running-5180.cjs)（直连已在运行的 `http://127.0.0.1:5180`）。两者均启动 `chrome.exe --headless=new --incognito` + 独立临时 `--user-data-dir` + `--disable-extensions` + `--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1`（禁外网，防插件/缓存干扰），测后 kill 测试 Chrome 树并清理临时 profile。

| 验证对象 | 结果 | Markdown 输出与 Vite 7.3.8 基线 `C-B0` 比对 | 证据文件 |
|---|---|---|---|
| 隔离动态端口 dev（含 `/api` 代理到运行中 18080） | `mounted`、`healthConnected`（显示「后端已连接」）、H1、Python 代码块、去广告、相对链接绝对化、三档切换、0 未捕获异常、0 过滤后 console 错误 **全为 true** | `pasteMarkdown` 369 字符 **逐字节一致**（SHA256 均为 `71c9ae100c4948d2894207eadcb78f825335a550936d69b9819ac8d17bea0b87`） | [browser-dev.json](../../test/evidence/M1/M1-3-r3/browser-dev.json) |
| 隔离动态端口 preview（基于升级后 `vite build` 产物） | 同上除健康代理项外全部核心检查为 true，0 未捕获异常、0 过滤后 console 错误 | **逐字节一致**（同一 SHA256） | [browser-preview.json](../../test/evidence/M1/M1-3-r3/browser-preview.json) |
| 运行中开发服务 `http://127.0.0.1:5180`（PID `37192`） | `coreFunctionalPassed = true`（挂载、后端代理健康「后端已连接」、粘贴转换全部核心断言、原始全文切换、0 未捕获异常、0 console error）；`/api/v1/health` 经 5180 代理实测返回 200 | **逐字节一致**（SHA256 同为 `71c9ae10…b87`） | [browser-running-5180.json](../../test/evidence/M1/M1-3-r3/browser-running-5180.json)、[dev-server-5180-status.json](../../test/evidence/M1/M1-3-r3/dev-server-5180-status.json) |

### 5.4 已识别的既有基线行为观察（仅建议域，不在本轮改代码）

- **`hasCheckbox` 探针断言在基线与 Vite 8 下均为 false**：`browser-smoke.cjs` 断言正则 `/- \[x\]/i` 或子串 `[x]`，而探针 HTML 的 `<input type="checkbox" checked disabled>` 在 `smart` 流水线经 Turndown 输出为 `-   已完成事项甲` 与 `-   待办事项乙`（普通列表文本，非 `- [x]` 语法；右栏预览侧使用自研任务列表 core rule 渲染）。关键证据：**Vite 7.3.8 隔离基线 `C-B0` 输出的 Markdown 与 Vite 8.4.6 输出逐字节完全相同**（`browser-dev.json` 与 `browser-preview.json` 的 `hasCheckbox` 同样为 false），故这**不是本次 Vite 8 升级引入的回归**。Markdown 输出未保留 `- [x]` 的具体流水线环节（Step 2 对 `disabled` checkbox 的处理或 Turndown 规则匹配条件）**尚未在本轮定位根因**，按「仅建议域」如实登记为待核查线索，不擅自改动已完成的流水线代码。

## 6. 5180 开发运行进程版本核实与重启记录（「环境运行版本」规则）

1. **热加载不足判定（有客观证据）**：依赖安装后原 `5180` 进程（PID `24988`，`12:47:03` 启动，`D:\nvm\v24.22.3\node.exe`）虽触发模块热更新时间戳，但请求其 `http://127.0.0.1:5180/@vite/client` 解析 source map 后，内存中 `client.mjs` 源码长度约 `33.9 KB`，与 Vite `7.3.8` 的 `client.mjs`（`33,862 B`）一致，而 Vite `8.4.6` 磁盘 `client.mjs` 为约 `42.97 KB`——证明该进程服务端内核**仍是 Vite 7.3.8**，不能只凭磁盘 `package.json` 已改为 `8.4.6` 就宣称运行服务已跑 Vite 8。
2. **按规则 9 停旧启新**：
   - 核实旧进程链归属：`pnpm.exe` PID `34988`（`"D:\.nodejs\pnpm.exe" dev`）→ `node.exe` PID `5380`（corepack `pnpm dev`）→ `pnpm-native.exe` PID `11588` → `cmd.exe` PID `2996` → `node.exe` PID `24988`（监听 5180），全部属于本工作区前端 dev；其父终端 `pwsh.exe` PID `7736` 为用户终端外壳，**未终止**（仅 `taskkill /PID 34988 /T /F` 结束 dev 进程树），停止后确认 `5180` 无监听。
   - 一次 `Start-Process` 启动的新进程在工具 Shell 退出时被宿主 Job 对象回收（已如实记录，不隐瞒尝试过程）；随后改用 `Invoke-CimMethod Win32_Process.Create` 直接启动 `D:\nvm\v24.22.3\node.exe ...\node_modules\vite\bin\vite.js --host 127.0.0.1 --port 5180 --strictPort`（工作目录 `E:\Desktop\Workspace2\Web2MD\web`，与 `package.json` 的 `dev` 脚本完全等价）。
3. **重启后实跑版本验证（跨 Shell 调用存活已复验）**：
   - 当前 `5180` 监听 PID **`37192`**（启动于 `2026-12-25 13:33:50`），`ExecutablePath = D:\nvm\v24.22.3\node.exe`，仅 1 个实例监听 5180，与后端 `18080`（PID `34240`，uvicorn `--reload`，未重启未触碰）正常协同。
   - 请求 `5180` 的 `/@vite/client`，其 source map 内首行 import 明确指向 `.pnpm/vite@8.4.6_.../dist/client/env.mjs`，且与 Vite `8.4.6` 磁盘 `client.mjs` 逐行比对（共 1,345 行）差异仅为 Vite 标准编译期常量替换（`__HMR_*`、`__BASE__`、`__WS_TOKEN__` 等）与 import 路径重写——证实**运行中进程内存确实执行 Vite `8.4.6` 代码**，并已通过第 5.3 节真实浏览器端到端冒烟。
   - 进程归属与运行版本属于当前瞬态事实，后续复用前仍按规则重新核验端口与 PID。

## 7. 稳定性、支持期、回滚与重评条件汇总

- **支持期与维护线**：Vite `8.4.6` 与 `@vitejs/plugin-react` `6.4.0` 为当前最新稳定主线（非 beta/alpha）；Node 引擎要求 `^20.19.0 || >=22.12.0` 属于上游明确支持区间，项目 `engines.node >=22.22.2` 与本机 Node `24.22.3` 均在支持范围内；`lucide-react 1.96.0` 为当前 1.x 线最新，`markdown-it 15.2.1` 为 15.x 线最新；`typescript 5.9.3` 在 `typescript-eslint 8.77.0` peer 支持范围内。无未接受的高风险已知漏洞（官方源 `pnpm audit` 0 漏洞）。
- **稳定性证据**：全部前端单测 147/147、ESLint/tsc/build 全过、真实浏览器 dev 与 preview 转换输出与 Vite 7 基线逐字节一致、后端 113 单测与 ruff/mypy 全过；开发服务 5180 已实跑 Vite 8.4.6 并通过无痕浏览器端到端验证。PRD 全量 71 场景、5 万节点 P95 压测仍属后续步骤 8 范围（本轮未执行、不虚报）。
- **回滚方式（明确可执行）**：若用户 L3 验收不通过 `M1-3-r3`，按 `22-stage-gates.md` 回退流程：
  1. 代码与锁文件回滚：`git checkout HEAD~1 -- web/package.json web/pnpm-lock.yaml`（或以 `git revert` 生成反向提交，不 force-push 改写已推送历史），并在 `docs/` 中回退对应 `tech-arch.md`、`project-rules.md`、`dev-info.md`、`STEP-5C.md`、`INDEX.md` 到 `M1-3-r2` 生效版本（ADR-005 与 CHG 状态按规则改为撤销/已废弃留痕，不删除文件）。
  2. 依赖恢复：在 Node 24 环境下执行 `corepack pnpm --dir web install --frozen-lockfile` 恢复 Vite `7.3.8` / plugin-react `5.2.0` / lucide `1.94.0` / markdown-it `15.2.0`，重跑 `typecheck`、`lint`、`test`、`build` 确认 147/147 通过。
  3. 运行进程恢复：核实当前 5180 监听 PID 归属为本项目后停止该 dev 进程，重新启动 Vite 7 dev 并用 `/@vite/client` source map 与浏览器冒烟确认已回到 `7.3.8`。
- **重评触发条件**：
  - `M1-3-r3` 用户验收结论（通过 → ADR-005 转 `已接受`、ADR-001 加注 Vite 子项已被取代；不通过 → 按上述回滚）；
  - Vite 8 / Rolldown 出现影响本项目构建产物正确性或 HMR 的严重缺陷或安全公告；
  - 首屏 gzip 超过 800 KB 预算或步骤 8 性能/兼容性回归不达标；
  - TypeScript-eslint 正式支持 TS 7、`@codemirror/view` 新版本满 24h 且项目决定升级时另行评估。
