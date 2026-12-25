# ADR-005 前端构建工具链升级至 Vite 8 与 Rolldown

- **编号**：ADR-005
- **标题**：前端构建工具链升级至 Vite 8.4.6（Rolldown/OXC）与配套版本决策
- **状态**：已接受
- **日期**：2026-12-25
- **生效依据 / 验收状态**：已于 2026-12-25 17:38（UTC+8） 经用户明确原话「验收通过 M1-3-r3」L3 验收通过（[M1-3-r3](../../plan/project-progress.md#m1-3-r3)），状态由 `提议` 正式转为 `已接受`；ADR-001 中被部分取代的 Vite 构建工具链及 `lucide-react`/`markdown-it` 版本子项同步生效标注。决策前的依赖选择与本地实施已由用户 2026-12-25 在会话选项中明确采纳，工作区已按该选择实施并验证通过（见下）。
- **关联**：CHG [CHG-20261225-01](../功能变更.md)；任务 `T-007`（[STEP-5C.md](../../plan/tasks/M1/STEP-5C.md#t-007)）；权威调研与依赖验证记录 [vite8-toolchain-upgrade-research.md](../research/vite8-toolchain-upgrade-research.md)；[ADR-001](ADR-001-前后端技术栈与本地资源打包选型.md)；[tech-arch.md](../tech-arch.md)；[dev-info.md](../../info/dev/dev-info.md)

## 背景

1. ADR-001（`M1-3-r2` 于 2026-12-24 验收通过）选定 `vite@7.3.8` + `@vitejs/plugin-react@5.2.0`（Rollup + esbuild 构建线）时，Vite 8 新架构发布时间短，且 `markdown-it@15.2.1`（当时 12.9h）与 `lucide-react@1.96.0`（当时 10.5h）因未满项目 24 小时供应链冷静期（`minimumReleaseAge: 1440`）而暂缓，分别选了 `15.2.0` 与 `1.94.0`。
2. 截至 2026-12-25 13:27（UTC+8），`markdown-it@15.2.1`（包龄 49.67h）与 `lucide-react@1.96.0`（包龄 47.21h）以及 Vite 最新稳定版 `8.4.6`（包龄 24.20h，发布于 `2026-12-24T05:15:29Z`）均已超过 24h 冷静期，可在**零 `minimumReleaseAgeExclude` 豁免**前提下安装。`@vitejs/plugin-react` 最新稳定版 `6.4.0` 的 peer 声明为 `vite ^8.0.0`。
3. 用户提出「检查升级项目组件，最好使用最新的组件和新特性，比如vite 8」，并在 Agent 完成隔离候选比较与实测后，明确选择：
   - 「Vite 8 组合（TS 5.9.3 保持，推荐）」（不采用与 `typescript-eslint@8.77.0` peer `<6.1.0` 硬冲突的 TS 7.1.2）；
   - 「包含 engines 下限收紧」（`engines.node` 由 `>=22.0.0` 改为 `>=22.22.2`）；
   - 「验证通过后本地提交并推送」（提交当时 `M1-3-r3` 为 `待验收 + 待结论` 工作区检查点；其后已于 2026-12-25 17:38（UTC+8） 经用户「验收通过 M1-3-r3」L3 通过）。
4. 本机实测发现工具链运行环境坑：`D:\.nodejs\pnpm.exe` 独立二进制固定使用 Node `v22.14.0` 并把 `D:\.nodejs` 注入子进程 `PATH`，即使外层 `PATH` 首位是 Node `24.22.3` 亦如此；Node `22.14.0` 缺 `zlib.createZstdDecompress`，会让 Vitest 加载的 `undici@8.14.1` 崩溃。

## 决策

1. **前端构建工具链升级为 Vite 8 + Rolldown 线**（仅改动 `web/package.json` 精确声明与 `web/pnpm-lock.yaml` 解析结果）：
   - `vite`：`7.3.8` → `8.4.6`（精确版本，`devDependencies`）；
   - `@vitejs/plugin-react`：`5.2.0` → `6.4.0`（精确版本，`devDependencies`）；
   - `lucide-react`：`1.94.0` → `1.96.0`（精确版本，`dependencies`）；
   - `markdown-it`：`15.2.0` → `15.2.1`（精确版本，`dependencies`，自带 `.d.mts` 类型，不装 `@types/markdown-it`）；
   - `engines.node`：`>=22.0.0` → `>=22.22.2`。
2. **保持不变的核心架构与配置**：
   - `typescript` 保持 `5.9.3`，`@types/node` 保持 `24.19.5`，`@codemirror/view` 保持 `6.44.4`（`6.44.5` 安装时包龄 19.60h 未满 24h），其余前端依赖保持已核对最新且兼容的现行精确版本；依赖分组保持 **22 项 `dependencies` + 14 项 `devDependencies`**（`tailwindcss` 仍在 `devDependencies`）。
   - 不启用 React Compiler，不安装 `@vitejs/plugin-react` 的 3 个 optional peer（`oxc-transform-react`、`@rolldown/plugin-babel`、`babel-plugin-react-compiler`）。
   - `web/pnpm-workspace.yaml`（`minimumReleaseAge: 1440`、零豁免、`allowBuilds: { esbuild: true }`）、`vite.config.ts`、`tsconfig.json`、`eslint.config.mjs` 全部零改动；Vite `engines.node` 的 optional peer `esbuild@0.28.2` 仍在锁图中，保留 `esbuild` 构建授权白名单仍然必要。
   - 后端 `server/pyproject.toml` 与 `uv.lock` 零改动（后端 12 个直接依赖与核心传递包均已为 PyPI 最新稳定版）。
3. **工具链运行命令口径**：在本机运行前端 `pnpm` 脚本（`test`/`build`/`typecheck`/`lint`/`exec`）时，使用 Node 24 驱动 corepack 中的 pnpm `12.23.0`（`D:\nvm\v24.22.3\node.exe D:\nvm\v24.22.3\node_modules\corepack\dist\corepack.js pnpm ...`），确保子进程运行时为 Node `v24.22.3`（含 `createZstdDecompress`），而非 `D:\.nodejs\pnpm.exe` 绑定的 `v22.14.0`。
4. **与 ADR-001 的取代关系（部分取代，非整体废弃）**：本 ADR 已经用户随 `M1-3-r3` 于 2026-12-25 验收通过（原话「验收通过 M1-3-r3」）生效，**仅部分取代 ADR-001 中「Vite `7.3.8` + `@vitejs/plugin-react` `5.2.0`（Vite 7 Rollup/esbuild 构建线）」以及 `lucide-react 1.94.0`、`markdown-it 15.2.0` 的版本锁定子项**；ADR-001 关于 React 19、TS 5.9、Radix + Tailwind 4 无头 UI、Turndown 浏览器执行与细粒度规则、CodeMirror 6 懒加载、FastAPI/uv 后端、无数据库与本地资源打包禁 CDN 等其余决策继续有效，ADR-001 状态保持 `已接受`（仅追加部分取代注记，不改写历史正文）。
5. **生效门控（已达成）**：`M1-3-r3` 于 2026-12-25 13:44 提交时为 `待验收 + 待结论`（当时历史已验收基线为 `M1-3-r2`）；其后用户于 2026-12-25 17:38（UTC+8） 明确给出「验收通过 M1-3-r3」，L3 门控达成，本 ADR 正式转为 `已接受` 并成为当前生效构建工具链决策。工作区源码、锁文件与开发进程在验收前已先行验证到 Vite `8.4.6`。

## 适用范围

- M1（v1.0）`web/` 前端构建、开发服务器、单元测试运行、静态检查与产物打包工具链；`T-007` 工程初始化与工具链门控及复用该工具链的 `T-008`～`T-032`。
- 不改变 PRD v0.7 功能范围、NFR 指标（首屏 ≤800 KB gzip 等）、API 契约 `v1.2`、数据模型、Step 0–8 流水线规则或 5B 已验收 UI/交互基线。
- 不改变部署形态与固定端口约定（`5180`/`18080`、FastAPI 同源托管目标仍按 ADR-003 与 `T-038` 执行）。

## 后果

### 正面影响

- **构建显著提速**：同机同输入隔离实测 Vite 内部构建 `3,070 ms`（Vite 7.3.8）→ `495 ms`（Vite 8.4.6，其他次 331～495 ms，约 6.2～9.6 倍提速）；工作区升级后实测 `vite build` 内部 `344～346ms`。
- **默认 JS 压缩与打包进入 Rolldown / OXC 线**：Vite `8.4.6` 默认打包器为 Rolldown（解析 `1.6.0`），默认 JS 压缩器 `build.minify = 'oxc'`（`resolveConfig` 实测），减少旧 Babel/Rollup 插件链负担——锁图项目包条目 **368 → 321**（净减 47），含 `babel` 包名条目 **23 → 0**。
- **体积略降、预算余量更大**：首屏入口 JS+CSS gzip 由 `267,825 B` 降至 `258,753 B`（-9,072 B），动态懒加载分包 5 个不变，`index.html` 外部 CDN 为 0。
- **清偿了仅因 24h 冷静期暂缓的两个补丁版本**：`lucide-react@1.96.0` 与 `markdown-it@15.2.1` 均为原生自带类型的稳定版，零冷静期豁免。
- **消除本机 Node 版本陷阱的隐性误用**：明确 `engines.node >=22.22.2` 与 corepack+Node 24 调用方式，避免在 Node `22.14.0` 下跑 Vitest 出现 `createZstdDecompress` 崩溃却误判为依赖回归。

### 负面影响与代价

- **大入口 chunk 告警仍存在（非本轮新增）**：构建输出 `Some chunks are larger than 500 kB after minification`（Vite 7 基线同样存在），提示使用 `rolldownOptions.output.codeSplitting`；本轮保持 `vite.config.ts` 不动，后续如需手工分包须按变更评估单独处理。
- **多版本 Node 环境对命令入口敏感**：若开发者/脚本直接调用 `D:\.nodejs\pnpm.exe test`，子进程仍会被切到 Node `22.14.0` 并触发 zstd 崩溃；必须遵循第 3 条决策的 corepack+Node 24 入口（或在自有终端将 `D:\nvm\v24.22.3` 的 pnpm/corepack 置于 `D:\.nodejs` 之前且不使用独立 `pnpm.exe`）。
- **Vite 8 属较新主架构（Rolldown/OXC）**：虽经全量单测、静态检查与真实浏览器 dev/preview/5180 冒烟验证（Markdown 输出与 Vite 7 基线逐字节一致），但 PRD 71 场景整版测试与 5 万节点性能压测仍在后续阶段执行，存在后续阶段暴露长尾构建兼容问题的可能（回滚路径明确，见验证记录第 7 节）。

## 替代方案与代价

| 替代方案 | 实测 / 核对结论 | 未选原因 |
|---|---|---|
| 保持 Vite `7.3.8` + plugin-react `5.2.0`（仅升 lucide/markdown-it 或全不升） | 现有基线稳定、147/147 测试通过 | 用户明确要求检查并升级至 Vite 8 等新组件；Vite 8 组合经隔离与工作区全量实测全过且构建提速约一个数量级，收益明确 |
| Vite 8.4.6 + TypeScript `7.1.2`（追 npm `latest`） | 隔离 `TS7-probe` 实测 `eslint` exit 2 崩溃：`typescript-eslint does not support TS 7.0`（peer `<6.1.0`） | 破坏静态检查硬门控，违背「受支持、兼容、可验证」选版原则；用户亦明确选择 TS `5.9.3` 保持 |
| Vite 8.4.6 + TypeScript `6.0.3` | 隔离实测需改 tsconfig `"types":["node"]` 且 tsc 无明显提速 | 改动 tsconfig 契约外配置却无速度收益，用户未采纳 |
| 启用 React Compiler / 安装 plugin-react 6 的 optional peers | 需额外引入 `babel-plugin-react-compiler` 或 `oxc-transform-react` 编译转换链 | 超出「工具链版本升级、行为不变」授权范围，未经专项兼容验证，默认不启用 |

## 验证方式

1. **已执行（候选与工作区实测，证据持久归档于 `docs/test/evidence/M1/M1-3-r3/`）**：
   - 锁文件重生成后 `--frozen-lockfile` 复装 exit 0（含 pnpm 24h 供应链策略通过校验），`minimumReleaseAge: 1440` 零豁免，`allowBuilds` 未改。
   - `pnpm audit --registry=https://registry.npmjs.org` 对完整解析依赖图返回 `No known vulnerabilities found`（exit 0）。
   - Node 24 下 `tsc --noEmit`、`eslint .`、`vitest run`（18 文件 147/147）、`vite build` 全部 exit 0；T-007 两项 ESLint 负向边界探针实测 exit 1 被拦截且测后删除。
   - 后端 `uv run --locked pytest`（113 passed）、`ruff check .`、`mypy app` 全 exit 0。
   - 真实 Chrome（`--incognito` + 独立临时 profile + 禁外网 DNS 规则）在隔离 dev/preview 服务与运行中的 `http://127.0.0.1:5180` 上均通过核心功能断言，输出 Markdown 与 Vite 7.3.8 基线逐字节一致。
   - 运行中 `5180`（PID `37192`）内存内 `/@vite/client` 已核实为 Vite `8.4.6` 代码（非仅磁盘版本变更）。
2. **L3 验收已完成（已生效）**：用户已于 2026-12-25 17:38（UTC+8） 明确给出「验收通过 M1-3-r3」，本 ADR 已由 `提议` 改为 `已接受`，并同步完成 ADR-001 部分取代注记与 `tech-arch.md`、`INDEX.md` 生效说明收尾（提交时 `submission-snapshot/` 不可变快照保持原字节不变，验收生效版本另存 `accepted-snapshot/`）。

## 重评触发条件

- 用户在 `M1-3-r3` 验收时否决或要求调整版本组合；
- Vite 8 / Rolldown 或 plugin-react 6 出现阻断性构建错误、产物运行异常或高危安全公告；
- `typescript-eslint` 正式支持 TypeScript 7（或项目重新决定评估 TS 6/7）；
- 步骤 8 实测首屏 gzip 超 800 KB 或转换/交互性能、兼容不达标（先按门控分析，必要时回滚至 Vite 7 基线）。
