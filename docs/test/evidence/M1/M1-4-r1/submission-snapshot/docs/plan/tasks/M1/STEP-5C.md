# STEP-5C 前端开发

## 任务索引

- **里程碑**：M1
- **阶段**：5C
- **本轮基线**：无（首轮开发；前置已验收基线为冻结 PRD v0.7 与技术架构/契约 v1.1，不含旧版本交付 CHG）
- **进度入口**：[project-progress.md](../../project-progress.md)
- **项目拓扑**：分离式

## 阶段任务清单

| 任务 ID | 业务切片（如有） | 一句话范围 | 影响位置 | 详情 |
|---|---|---|---|---|
| T-007 | 工程初始化 | 初始化 `web/` Vite+React+TS 工程、22 项生产 + 14 项开发精确依赖与锁文件，配置 strictPort/ESLint 边界并通过 0 漏洞审计 | `web/package.json`、`web/pnpm-lock.yaml`、`web/pnpm-workspace.yaml`、`web/vite.config.ts`、`web/tsconfig.json`、`web/eslint.config.mjs` | [任务详情](#t-007) |
| T-008 | 类型与常量 | 实现 `types/models.ts`、`types/api.ts`、`core/constants.ts` 与 `core/samples/` 4 个内置示例，建立 Vitest 配置与基础单测 | `web/src/types/models.ts`、`web/src/types/api.ts`、`web/src/core/constants.ts`、`web/src/core/samples/` | [任务详情](#t-008) |
| T-009 | 流水线宿主与Step0 | 实现 `PipelineDomHost`、`StyleProbe` 与流水线安全预处理/`securityHtml`、Step 0 `<base>` 注入与全树 `uid` 预绑定 | `web/src/core/domHost.ts`、`web/src/core/styleProbe.ts`、`web/src/core/pipeline/securityHtml.ts`、`web/src/core/pipeline/step0Base.ts` | [任务详情](#t-009) |
| T-010 | 流水线Step1-2 | 实现公式 LaTeX 提取、白名单媒体占位、`tabMeta` 快照（B3）与 Step 2 保留样式/checkbox 豁免的基础标签清洗 | `web/src/core/pipeline/step1Extract.ts`、`web/src/core/pipeline/step2Sanitize.ts` | [任务详情](#t-010) |
| T-011 | 流水线Step3 | 实现代码行号/复制层清理与语言标识、`<details>` 展开及隐藏长正文恢复（含可见文本签名预检防响应式重复） | `web/src/core/pipeline/step3CodeFold.ts` | [任务详情](#t-011) |
| T-012 | 流水线Step4范围 | 实现 `includeSelector`/`includeTargetUid` 锁定分支、`prepareDocForReadability` 防空基准污染、`restoreMainHeading` 主标题唯一与三档范围选择及 Readability 回退 | `web/src/core/pipeline/step4Scope.ts` | [任务详情](#t-012) |
| T-013 | 流水线Step5-6去噪排除 | 实现 `tabMeta` 驱动的 Tab 面板保留/带标题全保留、隐藏与悬浮几何去噪（仅自身根豁免 B4）、分词/密度去噪与手输/点选排除规则 | `web/src/core/pipeline/step5Denoise.ts`、`web/src/core/pipeline/step6Exclude.ts` | [任务详情](#t-013) |
| T-014 | 流水线Step7-8与编排 | 实现懒加载回填、`new URL` 绝对化、样式与临时标记清理、零宽清理、同源输出/三段漏斗/差集映射与质量警告并完整串接 `runPipeline` | `web/src/core/pipeline/step7Normalize.ts`、`step8Output.ts`、`index.ts` | [任务详情](#t-014) |
| T-015 | Turndown引擎 | 实现 `createTurndownService(settings)` 与 `convertHtmlToMarkdown`，落实 GFM 子插件独立挂载、自研删除线与防错列/复杂表互斥规则 | `web/src/core/turndown/factory.ts`、规则子文件与测试 | [任务详情](#t-015) |
| T-016 | 出处与图片映射 | 实现真实元数据提取、Frontmatter/quote 生成解析与区间精准替换，以及跳过代码块的图片语法词法替换与 `ImageAsset` 合并 | `web/src/core/metadata/`、`web/src/core/images/` | [任务详情](#t-016) |
| T-017 | 渲染与引擎门面 | 实现任务列表 core rule、DOMPurify 消毒渲染、`buildPreviewSrcdoc`/`resolvePreviewSandbox` 与 `convertSourceDocument` 门面 | `web/src/core/render/`、`web/src/core/engine.ts` | [任务详情](#t-017) |
| T-018 | 导出与偏好 | 实现文件名清洗、导出前图片存活终检、`.md`/离线 ZIP/单 HTML 生成、File System Access 目录直写与 `localStorage` 白名单读写 | `web/src/core/export/`、`web/src/state/prefs.ts` | [任务详情](#t-018) |
| T-019 | 状态与控制器 | 实现 `api/` 真实协议封装、`sessionReducer` 原子状态归并与 `sessionController` 防抖/取消/图片子批调度，配套 5C Mock 适配器 | `web/src/api/`、`web/src/state/sessionReducer.ts`、`sessionController.ts`、`mockAdapter.ts` | [任务详情](#t-019) |
| T-020 | 输入工具栏与反馈组件 | 实现 `components/input/`、`components/toolbar/`、`components/export/`、`components/feedback/` 受控组件并与 5B 状态/契约对齐 | `web/src/components/input/`、`toolbar/`、`export/`、`feedback/` | [任务详情](#t-020) |
| T-021 | 对比点选与工作台整合 | 实现 `CodeEditor`、`SplitPane`、`MetricsStrip`、左右面板、三色覆盖层与点选器并组装 `WorkbenchPage` 完成 5C Mock 全链路 | `web/src/components/compare/`、`components/picker/`、`views/WorkbenchPage.tsx`、`App.tsx` | [任务详情](#t-021) |

> 本表只用于阶段内任务定位。状态、负责人、优先级、调度依赖、阻塞和下一步以 [project-progress.md](../../project-progress.md) 任务池为准，不在此复制。

<a id="t-007"></a>
## 前端子项目初始化、精确依赖锁文件与供应链/静态边界门控

任务 ID：T-007

### 目标与边界

#### 目标
按已验收技术栈基线在 `web/` 建立可安装、可构建、可测试的前端工程底座，锁死依赖版本与模块依赖方向。

#### 范围内
- 创建 `web/package.json`（`packageManager: "pnpm@12.23.0"`、脚本 `dev`/`build`/`test`/`typecheck`/`lint`）与 22 项 `dependencies`、14 项 `devDependencies` 精确版本清单（`tailwindcss` 在 `devDependencies`）
- 创建 `web/pnpm-workspace.yaml`（`minimumReleaseAge: 1440`、`allowBuilds: { esbuild: true }`，零 `minimumReleaseAgeExclude` 豁免）并生成 `web/pnpm-lock.yaml`
- 创建 `vite.config.ts`（`host: '127.0.0.1'`、`port: 5180`、`strictPort: true`、`/api` 代理 `http://127.0.0.1:18080` 且 `changeOrigin: false`、`build.manifest: true`、`build.target: 'es2022'`）、`tsconfig.json`、`eslint.config.mjs`、`index.html`
- 创建 `web/src/types/turndown-plugin-gfm.d.ts`（声明 `gfm`/`tables`/`strikethrough`/`taskListItems` 导出类型）与最小占位入口（仅用于验证工程编译，正式页面在 T-021 替换）
- 执行依赖安装、`pnpm audit` 0 漏洞审计、`--frozen-lockfile` 复装与空壳构建/类型/lint 基线验证，并记录依赖变更门控证据

#### 范围外
- 严禁安装 `@types/dompurify`、`codemirror` meta 包、暗色主题包、`jsdom` 进 `dependencies`（`jsdom` 仅在 dev）、任何 `latest` 范围版本或未经门控的新依赖
- 不写流水线、Turndown 规则或业务 UI 实现（归 T-009 起）
- 不启动或终止本机 `5173`/`8000` 进程；端口占用时不自动递增
- 不执行 `git add`/`git commit`

#### 不变项（重构任务必填）
- 无（非重构任务）

### 技术方案

#### 影响位置
- **页面/组件/状态**：`web/index.html`、`web/src/main.tsx`（最小挂载占位）、`web/src/vite-env.d.ts`
- **服务端路由/服务/API**：`web/vite.config.ts` 开发代理 `/api` → `http://127.0.0.1:18080`（`changeOrigin: false`）
- **数据模型/迁移/存储**：`web/package.json`、`web/pnpm-lock.yaml`（本任务首次生成锁文件）

#### 模块协作（新增模块或跨模块时按需填写）

本任务产出 `web/` 工程与工具链 → T-008～T-021 全部前端源码在其内开发 → 质量门控（`tsc`/`eslint`/`vitest`/`vite build`/`pnpm audit`）被后续所有 5C 任务与步骤 6/7/8 复用。

#### 实现说明

- 精确版本严格逐项对齐 `dev-info.md` 2.2 节（已随 `M1-3-r2` 用户确认）：生产 `dependencies` 恰 22 项——`react@19.3.1`、`react-dom@19.3.1`、`lucide-react@1.94.0`、6 项 Radix（`react-checkbox@1.4.6`、`react-dialog@1.3.6`、`react-popover@1.4.1`、`react-radio-group@1.5.6`、`react-select@2.5.1`、`react-tooltip@1.5.1`）、8 项转换渲染导出库（`turndown@7.2.5`、`turndown-plugin-gfm@1.0.2`、`@mozilla/readability@0.6.0`、`markdown-it@15.2.0`、`dompurify@3.5.2`、`yaml@2.9.1`、`fflate@0.8.4`、`zod@4.6.7`）、5 项 CodeMirror 子包（`@codemirror/commands@6.11.2`、`@codemirror/lang-html@6.4.12`、`@codemirror/lang-markdown@6.5.3`、`@codemirror/state@6.7.6`、`@codemirror/view@6.44.4`）。
- 开发 `devDependencies` 恰 14 项——9 项构建/样式/类型（`tailwindcss@4.3.5`、`vite@7.3.8`、`@vitejs/plugin-react@5.2.0`、`@tailwindcss/vite@4.3.5`、`typescript@5.9.3`、`@types/node@24.19.5`、`@types/react@19.3.4`、`@types/react-dom@19.3.0`、`@types/turndown@5.0.6`）与 5 项检查测试（`eslint@10.17.0`、`@eslint/js@10.0.1`、`typescript-eslint@8.77.0`、`vitest@5.1.2`、`jsdom@31.3.0`）。写入后用脚本断言两组键集合与上述清单逐项相等。
- `tsconfig.json`：`strict: true`、`esModuleInterop: true`、`skipLibCheck: true`、`noUnusedLocals: true`、`noUnusedParameters: true`、`noFallthroughCasesInSwitch: true`、`moduleResolution: "bundler"`、`jsx: "react-jsx"`，`include` 覆盖 `src`（含 `turndown-plugin-gfm.d.ts`）与测试文件，排除 `dist`。
- ESLint 10 flat config：`js.configs.recommended` + `typescript-eslint` `recommended`；`no-restricted-imports` 禁止 `core/**` import `react`、`react-dom`、`jsdom` 与 `components/` 路径；`no-restricted-syntax` 全局禁止 JSX `dangerouslySetInnerHTML` 属性；测试文件放开测试全局规则。
- `package.json` 的 `dev` 固定为 `vite --host 127.0.0.1 --port 5180 --strictPort`，`build` 固定为 `tsc --noEmit -p tsconfig.json && vite build`，`test` 固定为 `vitest run`。安装时用默认 npm 官方源或显式 `--registry=https://registry.npmjs.org`（本机全局 npmmirror 无 audit 接口，不修改用户全局 registry 配置）。

#### 权威文档引用
- **API 契约**：[api-contract.md](../../../tech/api-contract.md) 2.1 节（`/api/v1` 相对路径约定，决定 Vite `/api` 代理行为）
- **技术架构**：[tech-arch.md](../../../tech/tech-arch.md) 15.2 节（TS/ESLint 精确配置与模块边界规则）、3.1 节技术栈
- **环境事实**：[dev-info.md](../../../info/dev/dev-info.md) 2.1/2.2 节（精确版本清单）、4 节（命令契约）、5 节（固定端口与占用红线）
- **项目规则**：[project-rules.md](../../../rules/project-rules.md) 3、4 节（React/Vite/TS 精确版本、`tailwindcss` dev 依赖、pnpm 24h 冷静期、固定端口与禁外部 CDN）

### 实施步骤

1. 运行解析脚本从 `dev-info.md` 2.2 节与 `tech-stack-selection.md` 提取已确认的前端 22 项 `dependencies` 与 14 项 `devDependencies` 精确版本映射并保存核对快照。
2. 写入 `package.json`、`pnpm-workspace.yaml`（`minimumReleaseAge: 1440` 且无豁免）、`vite.config.ts`、`tsconfig.json`、`eslint.config.mjs`、`index.html` 与 `src/types/turndown-plugin-gfm.d.ts`、最小 `main.tsx`/`App.tsx` 占位。
3. 在 `web/` 执行 `pnpm install` 生成 `pnpm-lock.yaml`，核对 `package.json` 无 `^`/`~` 范围、无 `minimumReleaseAgeExclude`，再用 `pnpm install --frozen-lockfile` 复装验证锁文件一致。
4. 执行 `pnpm audit --registry=https://registry.npmjs.org` 确认 `No known vulnerabilities found`（exit 0）。
5. 执行 `pnpm --dir web build`、`pnpm --dir web exec eslint .` 与 `pnpm --dir web test`（无测试时可先放一个 smoke 测试）确认全部 exit 0；核验构建产物 `web/dist` 无外部 CDN 引用。

### 技术输入与交付

- **输入产物**：已生效 `dev-info.md` v1.1 第 2.1/2.2/4/5 节、[tech-stack-selection.md](../../../tech/research/tech-stack-selection.md) 依赖门控记录、[ADR-001](../../../tech/arch/ADR-001-前后端技术栈与本地资源打包选型.md)
- **历史关联**：无（首轮开发，无既有旧版本功能或历史返工任务）
- **输出产物**：`web/package.json`、`web/pnpm-lock.yaml`、`web/pnpm-workspace.yaml`、`web/vite.config.ts`、`web/tsconfig.json`、`web/eslint.config.mjs`、`web/index.html`、`web/src/types/turndown-plugin-gfm.d.ts`、`web/src/main.tsx`（占位）（计划路径以代码格式列出，待本任务执行时创建）
- **对接阶段**：5C 全部后续任务（T-008～T-021）的编译、测试与构建底座

### 验证与验收

> 实现前列计划，执行后补实际结果。验证按 [project-rules.md](../../../rules/project-rules.md) 与 [tech-arch.md](../../../tech/tech-arch.md) 的分层工具矩阵执行，必验项与阶段反馈按 `22-stage-gates.md` 验收分工区分。

| 验收内容与依据 | 必验或阶段反馈 | 前置条件与验证步骤 | 预期结果 | 工具或确认人 | 实际结果与判定 | 证据或补证动作 |
|---|---|---|---|---|---|---|
| 前端依赖清单与已确认精确版本完全一致，含 `tailwindcss` 在 dev 且 24h 冷静期零豁免（确认项 1 / S1） | 必验（L1 技术） | 用 Python/Node 脚本读取 `package.json` 与 `pnpm-workspace.yaml` 对比基线清单，检查版本前缀与豁免键 | 版本逐项等于精确基线、无 `^`/`~`；`tailwindcss@4.3.5` 在 `devDependencies`；`dependencies`/`devDependencies` 项数与基线一致；`minimumReleaseAge` 为 1440 且无 `minimumReleaseAgeExclude` | Agent（脚本断言） | 未验证（步骤 4 计划阶段，尚未执行） | 计划归档至 `docs/test/evidence/M1/M1-5C-r1/`；失败时保留原始命令输出/截图并登记 Bug 或差异，修复重跑后补证归档 |
| 供应链审计 0 已知漏洞且冻结锁文件可重复安装 | 必验（L1 技术） | 在 `web/` 执行 `pnpm audit --registry=https://registry.npmjs.org` 与 `pnpm install --frozen-lockfile` | 两条命令 exit 0，audit 输出 `No known vulnerabilities found` | Agent（命令行） | 未验证（步骤 4 计划阶段，尚未执行） | 计划归档至 `docs/test/evidence/M1/M1-5C-r1/`；失败时保留原始命令输出/截图并登记 Bug 或差异，修复重跑后补证归档 |
| TS strict、ESLint 边界与 Vite 固定端口配置生效（NFR 3.4 / ADR-003） | 必验（L1 技术） | 运行 `pnpm --dir web exec tsc --noEmit`、`pnpm --dir web exec eslint .`、`pnpm --dir web build`；检查 `vite.config.ts` 配置项并临时写入一个跨边界 import 测试 ESLint 拦截后删除该测试文件 | tsc、eslint、build 均 exit 0；故意写的 `core` import `react` 被 ESLint 报错拦截；`strictPort` 为 `true`、`port` 为 5180 | Agent（命令行与负向测试） | 未验证（步骤 4 计划阶段，尚未执行） | 计划归档至 `docs/test/evidence/M1/M1-5C-r1/`；失败时保留原始命令输出/截图并登记 Bug 或差异，修复重跑后补证归档 |

- **验证步骤**：命令统一在 PowerShell 7 下执行；需要验证 dev server 启动时先检查 5180 端口监听 PID，确认未被非目标进程占用后启动，验证完停止本任务进程并核对端口已释放，绝不触碰 5173/8000。
- **质量门控**：`pnpm install --frozen-lockfile`、`pnpm audit --registry=https://registry.npmjs.org`、`tsc --noEmit`、`eslint .`、`vite build` 全部 exit 0。
- **验收标准**：
  - `web/package.json` 精确依赖与已验收基线一致，`pnpm-lock.yaml` 已生成且通过冻结复装。
  - `minimumReleaseAge: 1440` 零豁免生效，`pnpm audit` 对官方 registry 返回 0 已知漏洞。
  - TS 严格配置与 ESLint 模块边界/禁 `dangerouslySetInnerHTML` 规则真实生效（负向用例可触发报错），构建产物无 CDN 外链。
- **基线证据**：无（非重构任务；前置需求与架构基线为已验收 PRD v0.7 与 `M1-3-r2` 技术架构 v1.1）
- **证据落点**：计划统一归档至工作区持久目录 `docs/test/evidence/M1/M1-5C-r1/`（未被 `.gitignore` 忽略，本地持久保留；任务执行后回填实际存在的报告、日志与截图链接，不将长期证据只放在 `%TEMP%` 或 `.artifacts/`）

### 待验证线索

- 2026-12-24 待验证线索：首次在工作区 `web/` 执行 `pnpm install` 生成 `pnpm-lock.yaml` 时，本机代理/网络下 npmjs registry 元数据拉取与 `minimumReleaseAge: 1440` 判定耗时及完整性；验证方式：安装命令实测记录输出与退出码，若遇镜像网络抖动保持官方 registry 有限重试，不关闭冷静期。

### 风险与恢复

- **风险**：若只照抄某行文字而漏掉 Radix 或类型子包导致项数不足 22/14，或误把 `tailwindcss` 放入 dependencies。
- **兼容性**：首次创建 `web/` 工程文件，无旧代码兼容问题；不修改用户全局 npm/pnpm 配置。
- **回滚/恢复**：删除本任务新建的 `web/` 配置文件、`package.json`、`pnpm-lock.yaml`、`node_modules` 与 `src` 占位文件即可回到空骨架状态（仅删本任务创建且路径校验在 `web/` 内的目录）。

<a id="t-008"></a>
## 领域类型、zod 契约模型、集中常量与 4 个内置示例数据

任务 ID：T-008

### 目标与边界

#### 目标
建立全前端共享的强类型叶子层与单一常量来源，消除魔法数字、字段名漂移与硬编码词根散落。

#### 范围内
- `types/models.ts`：`SourceDocument`、`ConversionSettings`、`ConversionResult`、`ImageAsset`、`ExportArtifact`、`SourceMeta`、`RemovedRegion`、`QualityWarning` 等 TS 类型与对应 `zod` schema、`PrefsSchema`（`.strict()` 白名单）
- `types/api.ts`：按 T-005 冻结的 `api-contract.md` v1.2 字段级契约编写 5 个接口 Request/Response、`EmbeddedResource`、`WarningItem`、`ErrorBody` 的 `zod` schema 与推导 TS 类型（`camelCase` 键名）
- `core/constants.ts`：`CONTENT_MODES`、`NOISE_CLASS_TOKENS`（噪音词根集合）、`MEDIA_HOST_ALLOWLIST`（B 站/YouTube/腾讯视频/优酷/Vimeo 等白名单）、`PIPELINE_LIMITS`（阈值/字数/几何/链接密度/防抖 300ms/大 HTML 5MB 提示）、`IMAGE_LIMITS`（200 张/10 项子批/100MB 累计/单张 10MB 等）、`PREF_STORAGE_KEY`（`web2md:prefs:v1`）与 `API_BASE_PATH`（`/api/v1`）
- `core/samples/`：4 个纯 TS 字符串常量内置示例（普通代码表格文章、任务列表与引用、多广告/浮窗/侧栏与懒加载去噪演示、公式+多系统 Tab 行号+折叠 FAQ+媒体 iframe 演示），零网络请求
- 配置 Vitest（纯函数默认 `node` 环境，DOM 测试文件用 `// @vitest-environment jsdom` 文档块或局部配置指定 `jsdom` 且不进生产构建）与类型/常量单测

#### 范围外
- 不实现流水线规则、网络请求或 React 组件
- `types/` 与 `core/constants.ts` 不得 import React 或业务模块；示例 HTML 中不得使用外部脚本

#### 不变项（重构任务必填）
- 无（非重构任务）

### 技术方案

#### 影响位置
- **页面/组件/状态**：无
- **服务端路由/服务/API**：`web/src/types/api.ts` 与后端 `/api/v1` 线上 `camelCase` JSON 结构一一对应
- **数据模型/迁移/存储**：`web/src/types/models.ts`（内存模型与 zod 契约）、`web/src/core/constants.ts`

#### 模块协作（新增模块或跨模块时按需填写）

本任务为纯叶子模块 → 被 `core/pipeline`、`core/turndown`、`core/metadata`、`core/images`、`core/render`、`core/export`、`state/`、`api/` 与 `components/` 全量依赖；字段名与枚举值由单测对照 `api-contract.md` 冻结表核对。

#### 实现说明

- `SourceDocument.sourceType` 联合类型固定为 `"url" | "html" | "mhtml" | "zip" | "paste" | "sample"`；`ConversionSettings.contentMode` 为 `"smart" | "denoised-full" | "raw-full"`；`imageMode` 为 `"online" | "local"`（写在会话状态）；`metadataStyle` 为 `"frontmatter" | "quote" | "none"`。
- 默认配置工厂 `createDefaultSettings()` 显式给出 `bulletListMarker: '-'`、`headingStyle: 'atx'`、`codeBlockStyle: 'fenced'`、`emDelimiter: '_'`（或按 tech-arch 5.2 精确默认值执行）、`strongDelimiter: '**'`、`linkStyle: 'inlined'`、`hr: '---'`、GFM 三开关与四个正确性开关全 `true`、`keepMediaPlaceholders: true`、`keepAllTabs: false`、`metadataStyle: 'frontmatter'`、忽略与锁定选择器为空——所有默认值集中在 `core/constants.ts` 或工厂一处导出，逐项对齐 tech-arch 5.2 节。
- 噪音词根匹配用 token 精确集合（`ad`、`ads`、`advert`、`popup`、`modal`、`sidebar`、`recommend`、`related`、`share`、`qrcode` 等按 tech-arch 常量表），严禁裸子串匹配误伤 `header`。
- `PrefsSchema` 使用 `z.strictObject`（或 `.strict()`）只含全局 Turndown/去噪/GFM/正确性开关与 `onlyInScope` 等白名单界面偏好，绝不含 `includeSelector`、`includeTargetUid`、`pickedExcludeStack`、`customCssSelectors`、`html`、`markdown` 等会话或正文字段（H-13 与 4.2 隐私约束）。
- 内置示例中的公式、KaTeX annotation、代码行号、Tab `aria-controls`/`aria-selected` 与隐藏长段落构造真实可测（长段落使用真实 ≥100 字中文句子填充而非短标签重复凑数），可直接作为流水线单测 fixture。

#### 权威文档引用
- **API 契约**：[api-contract.md](../../../tech/api-contract.md) 第 4 节限额常量表、第 5 节接口定义与数据字典全部实体字段
- **技术架构**：[tech-arch.md](../../../tech/tech-arch.md) 2.3 节（`types`/`constants` 契约）、5.2 节参数默认表、8.1 节实体字段、8.3 节 `localStorage` 白名单
- **环境事实**：[dev-info.md](../../../info/dev/dev-info.md) 2.2 节（`zod@4.6.7`）、3 节与 8 节（内置示例四个场景要求）
- **项目规则**：[project-rules.md](../../../rules/project-rules.md) 2、3 节（跨层实体命名、`bulletListMarker: '-'`、默认值约束）

### 实施步骤

1. 依据 T-005 冻结的数据字典编写 `types/api.ts` 的 `zod` schema 与 `z.infer` 类型导出，确保与后端 `camelCase` 键名完全一致。
2. 编写 `types/models.ts` 全部业务实体类型、`QualityWarning` 12 种 `code` 与 5 种 `action` 字面量联合类型、`PrefsSchema` 严格白名单。
3. 编写 `core/constants.ts` 集中常量（只读 `as const`）与默认设置工厂函数。
4. 编写 `core/samples/` 四个内置示例 HTML 常量并导出示例元信息列表（id、标题、简介、html、默认 baseUrl）。
5. 编写 Vitest 单测：默认设置快照核对、`PrefsSchema` 拒绝多余字段与正文键、API 响应样例 `zod` 解析通过/错键拒绝、4 示例可被 DOMParser 解析出预期结构；跑通 `vitest run` 与 `tsc --noEmit`。

### 技术输入与交付

- **输入产物**：T-007 前端工程与依赖；T-005 冻结的 `api-contract.md` v1.2；`tech-arch.md` 5.2/8.1/8.3 节
- **历史关联**：无（首轮开发，无既有旧版本功能或历史返工任务）
- **输出产物**：`web/src/types/models.ts`、`web/src/types/api.ts`、`web/src/core/constants.ts`、`web/src/core/samples/index.ts`（及分文件示例常量）、`web/src/types/models.test.ts`、`web/src/core/constants.test.ts`（计划路径以代码格式列出，待本任务执行时创建）
- **对接阶段**：5C 全部核心与 UI 任务（类型与常量唯一来源）

### 验证与验收

> 实现前列计划，执行后补实际结果。验证按 [project-rules.md](../../../rules/project-rules.md) 与 [tech-arch.md](../../../tech/tech-arch.md) 的分层工具矩阵执行，必验项与阶段反馈按 `22-stage-gates.md` 验收分工区分。

| 验收内容与依据 | 必验或阶段反馈 | 前置条件与验证步骤 | 预期结果 | 工具或确认人 | 实际结果与判定 | 证据或补证动作 |
|---|---|---|---|---|---|---|
| `zod` 契约模型与 `api-contract.md` v1.2 字段名、必填/可空完全一致 | 必验（L1 技术） | 用合法样例与缺字段/多字段/错误 `resourceId` 样例调用各 schema `safeParse`，并比对推导类型键集合 | 合法样例全部通过；未知多余字段或非法 `resourceId` 被拦截；TS 类型键与契约 `camelCase` 键一致 | Agent（Vitest） | 未验证（步骤 4 计划阶段，尚未执行） | 计划归档至 `docs/test/evidence/M1/M1-5C-r1/`；失败时保留原始命令输出/截图并登记 Bug 或差异，修复重跑后补证归档 |
| 默认值与常量满足 PRD P0-4/P0-5 和硬上限约束 | 必验（L1 技术） | 运行单测断言 `createDefaultSettings()` 各默认值、`PIPELINE_LIMITS` 与 `IMAGE_LIMITS` 数值 | `bulletListMarker` 为 `'-'`、`keepAllTabs` 为 `false`、`contentMode` 默认 `smart`、四个正确性开关全 `true`；200/10/50/20MB/100MB 等上限与契约第 4 节一致 | Agent（Vitest） | 未验证（步骤 4 计划阶段，尚未执行） | 计划归档至 `docs/test/evidence/M1/M1-5C-r1/`；失败时保留原始命令输出/截图并登记 Bug 或差异，修复重跑后补证归档 |
| `PrefsSchema` 白名单不含正文与点选会话字段，4 个内置示例结构有效 | 必验（L1 技术） | 向 `PrefsSchema` 传入含 `html`、`markdown`、`customCssSelectors`、`includeSelector` 的对象测试拒绝；解析 4 个示例 HTML 检查核心特征节点 | 黑名单字段全部校验失败；4 个示例分别含代码表格、checkbox 任务列表、去噪噪音+懒加载图、KaTeX/Tab 行号/折叠/媒体结构 | Agent（Vitest + DOMParser） | 未验证（步骤 4 计划阶段，尚未执行） | 计划归档至 `docs/test/evidence/M1/M1-5C-r1/`；失败时保留原始命令输出/截图并登记 Bug 或差异，修复重跑后补证归档 |

- **验证步骤**：在 `web/` 下执行 `pnpm test` 与 `pnpm exec tsc --noEmit`；纯模块测试不得依赖后端进程在线。
- **质量门控**：`tsc --noEmit`、`eslint .`（检查纯叶子模块零 React import）、`vitest run` 全部 exit 0。
- **验收标准**：
  - 所有共享领域类型与 API `zod` schema 集中定义且通过 `tsc` 严格类型检查，无 `any` 滥用。
  - 默认设置、限额与词根/媒体白名单集中在 `core/constants.ts`，与契约常量表数值一致。
  - `PrefsSchema` 严格拒绝非白名单字段；4 个内置示例完整覆盖 PRD P0-8 列明场景且单测通过。
- **基线证据**：无（非重构任务；前置需求与架构基线为已验收 PRD v0.7 与 `M1-3-r2` 技术架构 v1.1）
- **证据落点**：计划统一归档至工作区持久目录 `docs/test/evidence/M1/M1-5C-r1/`（未被 `.gitignore` 忽略，本地持久保留；任务执行后回填实际存在的报告、日志与截图链接，不将长期证据只放在 `%TEMP%` 或 `.artifacts/`）

### 待验证线索

- 2026-12-24 待验证线索：`zod` 4.6.7 严格对象推导类型在 `exactOptionalPropertyTypes`（本基线未开启）下的可空/可选推断表现；验证方式：T-008 `tsc --noEmit` 类型断言测试（用 `expectTypeOf` 或赋值测试）确认编译通过。

### 风险与恢复

- **风险**：默认值散落在组件与核心两处导致预设恢复不一致，或 `PrefsSchema` 漏拦会话字段导致刷新残留锁定。
- **兼容性**：无旧数据迁移；`localStorage` key 固定 `web2md:prefs:v1`，解析失败时降级默认参数。
- **回滚/恢复**：回退或删除本任务新建的 `types/`、`constants.ts`、`samples/` 与测试文件（前置仅 T-007 占位入口，无下游依赖时删除安全）。

<a id="t-009"></a>
## 离屏沙箱 DOM 宿主、StyleProbe 样式快照与流水线 Step 0（基准与 uid）

任务 ID：T-009

### 目标与边界

#### 目标
提供固定 1280×800 禁脚本离屏渲染宿主、可注入的批量先读后写样式快照接口与稳定的跨树 `uid` 身份体系。

#### 范围内
- `core/domHost.ts`：`PipelineDomHost` 接口、`createBrowserIframeDomHost(container)`（离屏隐藏容器内创建固定 `1280×800` 尺寸、`sandbox="allow-same-origin"`（严禁 `allow-scripts`）的 iframe，`srcdoc` 只挂载一次并等待 `load`，返回 `OffscreenDocHandle`，`dispose` 移除 iframe 与容器并清理引用）
- `core/styleProbe.ts`：`ElementStyleSnapshot` 类型、`StyleProbe` 接口、`createBrowserStyleProbe(win)`（`getComputedStyle` 与 `getBoundingClientRect` 批量采集 `display`/`visibility`/`contentVisibility`/`opacity`/`position`/`top`/`bottom`/`left`/`right`/`width`/`height` 快照）与 `createSnapshotMapStyleProbe(map)`（测试注入用）
- `core/pipeline/securityHtml.ts`：纯字符串/DOM 预处理辅助（确保合法 http(s) `<base href>` 插入 `head` 首位、协议安全判定 `isSafeLinkProtocol` 仅允许 `http`/`https`/`mailto`/相对锚点）
- `core/pipeline/step0Base.ts`：解析输入 HTML 为 `sourceDoc`（DOMParser），按优先级确定 `baseUrl`（`input.baseUrl`（接口 `finalUrl` 或来源基准）> 原 HTML 合法 http(s) `<base href>` > `input.fallbackBaseUrl` 来源 URL；空则保持空串不伪造），注入 `<base>` 最前节点，为 `sourceDoc` 全部元素按文档序分配唯一 `data-w2m-uid`（如 `u-1`、`u-2`…），深克隆得到 `workDoc` 并挂载进 `domHost`
- `pipeline/types.ts`（内部共享类型 `PipelineInput`、`PipelineDeps`、`PipelineOutput`、`PipelineContext` 等）与 `index.ts` 公开入口骨架（`runPipeline` 在 T-014 完整串接，本任务先导出宿主与 Step 0 能力）

#### 范围外
- 不实现 Step 1～8 清洗规则（归 T-010～T-014）
- 不在业务流水线代码里直接调用 `window.getComputedStyle` 或 `el.getBoundingClientRect()`（必须走 `deps.styleProbe`）
- 不在 `srcdoc` 挂载后中途重设 `srcdoc`（Step 2～7 全部在已挂载 `contentDocument` 原地改）

#### 不变项（重构任务必填）
- 无（非重构任务）

### 技术方案

#### 影响位置
- **页面/组件/状态**：无（`domHost` 挂载到 `document.body` 下离屏不可见且 `aria-hidden` 的容器，不干扰主页面布局）
- **服务端路由/服务/API**：无
- **数据模型/迁移/存储**：内存 DOM `sourceDoc`/`workDoc` 与 `uid` 映射（不写入 HTML 字符串输出之外的持久存储，Step 7 清除属性）

#### 模块协作（新增模块或跨模块时按需填写）

`core/engine.ts`（T-017）调用 `runPipeline(input, { domHost, styleProbe, signal })` → 本任务 `domHost` 提供已挂载 `workDoc` → T-010～T-014 各 Step 在该文档原地读写并经 `styleProbe` 读取样式快照 → `domHost.dispose(handle)` 在 Step 7 完成后释放。

#### 实现说明

- 离屏 iframe 样式设为固定像素宽高（`width: 1280px; height: 800px`）、位置移出可视区（如 `position: fixed; left: -10000px; top: 0;` 而非 `display:none`，否则离屏文档本身不参与排版导致计算样式全为隐藏），外层容器 `visibility: hidden` 但不用 `display:none`（注意：外层 `visibility:hidden` 会继承给子元素使 `visibility` 判定受影响！因此正确做法是只用 `position: fixed; left: -10000px; top: 0; pointer-events: none;` 移出屏幕，不设 `visibility:hidden`/`display:none`/`opacity:0` 在 iframe 或外层容器上）。
- CSP `<meta http-equiv="Content-Security-Policy" content="script-src 'none'; object-src 'none'">` 必须在 `srcdoc` 序列化前通过 DOM API 插入 `<head>` 第一个子节点；同时剥离原 HTML 的 `<script>` 或依赖沙箱无 `allow-scripts` + CSP 双保险（注意：`<script>` 节点统一在 Step 2 删除，Step 0/挂载阶段已有沙箱与 CSP 保证不执行；`on*` 内联事件属性也在挂载前由 `securityHtml` 预清理以防加载事件触发——稳妥做法是在 `srcdoc` 序列化前先剥离 `on*` 属性与 `srcdoc` 属性，业务转换源 `sourceDoc` 保持原样供 `removedRegions` 对照）。
- `baseUrl` 判定用标准 `new URL` 校验协议必须为 `http:` 或 `https:`；若 `input.baseUrl` 为空但原 HTML 有合法 `<base href>` 则采用之；两者皆无且来源非 URL 时 `baseUrl` 为 `""`，不注入空 `<base>`（防 `doc.baseURI` 落到 `127.0.0.1:5180` 污染）。
- `uid` 生成用单调递增计数器并保证单次流水线内唯一；`sourceDoc` 与深克隆后的 `workDoc` 对应节点共享同一 `data-w2m-uid` 值；`OffscreenDocHandle` 持有 `iframe`、`doc`、`win`、`uidMap`（`uid → sourceDoc 元素`）以便差集定位。
- `createBrowserStyleProbe` 对同一批 `els` 先在一个循环里读完全部 `getComputedStyle` 属性与 `getBoundingClientRect`，函数内部绝不穿插 DOM 写操作，天然避免 layout thrashing。

#### 权威文档引用
- **API 契约**：无（纯前端内部模块；输出 `convertedSourceHtml` 后续映射见 `api-contract.md` 数据字典 `ConversionResult`）
- **技术架构**：[tech-arch.md](../../../tech/tech-arch.md) 2.3 节（`domHost`/`styleProbe` 签名表）、4.1～4.3 节（Step 0 规范与基准优先级）
- **环境事实**：[dev-info.md](../../../info/dev/dev-info.md) 3 节（`core/pipeline/` 目录结构）、8 节（测试方式）
- **项目规则**：[project-rules.md](../../../rules/project-rules.md) 3、4 节（`<base>` 先注入、`uid` 生命周期、样式读取统一 `StyleProbe`、离屏 iframe 禁 `allow-scripts` 且单次挂载）

### 实施步骤

1. 编写 `core/styleProbe.ts` 与快照表注入实现，写 Vitest 单测验证 `captureBatch` 返回键值完整且不依赖 jsdom 默认布局。
2. 编写 `core/pipeline/securityHtml.ts`（协议判定、CSP meta 构造、离屏挂载前 `on*`/`srcdoc`/`meta[http-equiv]` 清理纯函数）与单测。
3. 实现 `core/domHost.ts`：创建离屏容器（仅负坐标定位，无 `display:none`/`visibility:hidden`/`opacity:0`）、`srcdoc` 一次性挂载、`load` 等待（带超时保护与 `signal` 取消）、`dispose` 清理。
4. 实现 `step0Base.ts`：`baseUrl` 优先级解析、`<base>` 注入、`uid` 分配与 `sourceDoc` 深克隆为 `workDoc`；编写 Vitest + jsdom 单测（mock `PipelineDomHost` 用 jsdom Document）覆盖空基准不伪造、优先级回退、`<base>` 位于 `head` 首位、`uid` 无重复且两树一致。
5. 用 Chrome DevTools MCP 隔离上下文在真实浏览器执行一次挂载+`getComputedStyle`+`dispose` 冒烟脚本，验证 `1280×800` 视口内尺寸、外部 `<style>` 生效且脚本不执行。

### 技术输入与交付

- **输入产物**：T-008 类型与常量；`tech-arch.md` 4.1/4.2 节与项目规则样式生命周期约束
- **历史关联**：无（首轮开发，无既有旧版本功能或历史返工任务）
- **输出产物**：`web/src/core/domHost.ts`、`web/src/core/styleProbe.ts`、`web/src/core/pipeline/securityHtml.ts`、`web/src/core/pipeline/step0Base.ts`、`web/src/core/pipeline/types.ts`、`web/src/core/domHost.test.ts`（或拆分单测文件）（计划路径以代码格式列出，待本任务执行时创建）
- **对接阶段**：T-010～T-014 流水线各 Step（共享 `workDoc`、`uid`、`styleProbe`）

### 验证与验收

> 实现前列计划，执行后补实际结果。验证按 [project-rules.md](../../../rules/project-rules.md) 与 [tech-arch.md](../../../tech/tech-arch.md) 的分层工具矩阵执行，必验项与阶段反馈按 `22-stage-gates.md` 验收分工区分。

| 验收内容与依据 | 必验或阶段反馈 | 前置条件与验证步骤 | 预期结果 | 工具或确认人 | 实际结果与判定 | 证据或补证动作 |
|---|---|---|---|---|---|---|
| 离屏宿主固定 1280×800 且无 `allow-scripts`、脚本被拦截、计算样式可读 | 必验（L1 技术） | 在真实 Chrome 隔离上下文挂载含 `<style>.a{display:none}</style>` 与 `<script>window.__pwn=1</script>` 的 HTML，读取类隐藏元素计算样式与 `contentWindow.__pwn`，随后 `dispose` | iframe `sandbox` 严格等于 `'allow-same-origin'`、无 `allow-scripts`；`getBoundingClientRect` 视口宽 1280；`.a` 计算 `display` 为 `'none'`；`window.__pwn` 未设置（脚本未执行）；`dispose` 后 DOM 中 iframe 数为 0 | Agent（Chrome DevTools MCP `evaluate_script`） | 未验证（步骤 4 计划阶段，尚未执行） | 计划归档至 `docs/test/evidence/M1/M1-5C-r1/`；失败时保留原始命令输出/截图并登记 Bug 或差异，修复重跑后补证归档 |
| `styleProbe` 支持批量真实读取与预置快照注入，流水线内无直接样式 API 调用 | 必验（L1 技术） | 用预置快照表 `createSnapshotMapStyleProbe` 读取指定尺寸，并用 `rg` 扫描 `web/src/core/pipeline/` 是否出现 `getComputedStyle` 或 `getBoundingClientRect` | 快照注入原样返回（如宽 1400 高 300）；`core/pipeline/` 内 `getComputedStyle`/`getBoundingClientRect` 直接调用为 0 处（ESLint/脚本双重校验） | Agent（Vitest + 脚本扫描） | 未验证（步骤 4 计划阶段，尚未执行） | 计划归档至 `docs/test/evidence/M1/M1-5C-r1/`；失败时保留原始命令输出/截图并登记 Bug 或差异，修复重跑后补证归档 |
| Step 0 正确解析 `baseUrl` 优先级、注入 `<base>` 首位并保证跨树 `uid` 一一对应（P0-5 基础） | 必验（L1 技术） | 分别用显式 `baseUrl`、仅 HTML 内合法 `<base>`、非法 `javascript:` base 与全空输入运行 Step 0，比较 `sourceDoc`/`workDoc` 节点 `uid` 集合 | `baseUrl` 按优先级取值且拒绝非 http(s) 值；合法 `baseUrl` 时 `<base>` 为 `head` 第一个元素子节点且 `doc.baseURI` 匹配；两树元素 `uid` 集合完全相同且无重复；全空基准不伪造 URL | Agent（Vitest） | 未验证（步骤 4 计划阶段，尚未执行） | 计划归档至 `docs/test/evidence/M1/M1-5C-r1/`；失败时保留原始命令输出/截图并登记 Bug 或差异，修复重跑后补证归档 |

- **验证步骤**：jsdom 测试只验证 DOM 结构与属性；计算样式与视口尺寸验证必须在真实 Chrome 隔离上下文执行。验证结束后调用 `dispose` 并关闭临时页面。
- **质量门控**：`tsc --noEmit`、`eslint .`、`vitest run` 全部 exit 0；自定义边界扫描脚本确认 `core/pipeline/` 无直接 `getComputedStyle`/`getBoundingClientRect` 与无 `react`/`turndown` import。
- **验收标准**：
  - `PipelineDomHost` 与 `StyleProbe` 公开签名与 `tech-arch.md` 2.3 节一致，真实 Chrome 中样式读取与脚本拦截实测通过。
  - 离屏宿主容器不设置导致子树不可见的 CSS（`display:none`/`visibility:hidden`/`opacity:0`），确保 fixed/隐藏计算判定真实有效。
  - Step 0 `baseUrl` 优先级、`<base>` 首位注入与 `sourceDoc`/`workDoc` 共享 `uid` 单测全部通过。
- **基线证据**：无（非重构任务；前置需求与架构基线为已验收 PRD v0.7 与 `M1-3-r2` 技术架构 v1.1）
- **证据落点**：计划统一归档至工作区持久目录 `docs/test/evidence/M1/M1-5C-r1/`（未被 `.gitignore` 忽略，本地持久保留；任务执行后回填实际存在的报告、日志与截图链接，不将长期证据只放在 `%TEMP%` 或 `.artifacts/`）

### 待验证线索

- 2026-12-24 待验证线索：外部 `<link rel="stylesheet">` 跨域加载完成时机早于 iframe `load` 还是可能晚于 `load`；验证方式：在 Chrome 冒烟中用本地可控 HTTP 服务延迟返回 CSS 测量 `load` 时计算样式是否已包含外链规则，若存在未就绪样式表需等待 `document.fonts.ready` 或带超时的样式表就绪检查（写入待验证结论并反馈 T-014/架构）。

### 风险与恢复

- **风险**：外层容器误用 `display:none` 或 `visibility:hidden` 会使离屏所有元素 `getComputedStyle` 返回非预期值，导致折叠/悬浮误判。
- **兼容性**：新建模块无兼容负担；不改动主页面可见 DOM。
- **回滚/恢复**：删除 `domHost.ts`、`styleProbe.ts`、`securityHtml.ts`、`step0Base.ts` 及对应测试文件；调用方尚未接入（T-014 才接），回退零副作用。

<a id="t-010"></a>
## 流水线 Step 1 源信息抢救与 Step 2 基础清洗（含 tabMeta 快照与 checkbox 豁免）

任务 ID：T-010

### 目标与边界

#### 目标
在删除 script/iframe/button 之前抢救公式、白名单媒体与 Tab 激活元数据，并完成保留 checkbox 与样式表的清洗。

#### 范围内
- Step 1① 公式提取（`keepMathLatex` 开）：`.katex`（优先 `annotation[encoding="application/x-tex"]`，次选 `.katex-mathml` 文本，剔除 `.katex-html`）、`mjx-container`（`alttext` 或内部 `annotation`）、`script[type="math/tex"]` 与 `script[type="math/tex; mode=display"]`（区分行内/块级），原位替换为带 `data-w2m-math` 与 `data-tex` 及可读回退文本的 `<span>`/`<div>`；`keepMathLatex` 关闭时仍删 `.katex-html` 只留单份可读文本
- Step 1② 白名单媒体占位（`keepMediaPlaceholders` 开）：`<video>`（`src` 或 `<source src>`）、`<audio>` 与 `src` 主机命中 `MEDIA_HOST_ALLOWLIST` 的 `<iframe>` 原位替换为 `<blockquote>` 链接占位（`[嵌入视频]`/`[嵌入音频]` + 绝对 URL，相对地址基于 `baseUrl` 解析，无合法地址不造链接）；非白名单 `iframe` 记录计数（统计 ≥2 个或单个大尺寸/正文内框架供后续警告）
- Step 1③ `tabMeta` 快照（B3）：在删按钮前遍历 `[role="tablist"]` 与 `[role="tab"]`，按面板元素 `data-w2m-uid` 索引存储 `tabMeta: Map<panelUid, { groupKey, label, selected, order }>`（同时保留 `panelId` 查找信息供无 uid 边界定位），识别 `aria-controls` 关联面板、解析 `aria-selected` 与顺序；无显式 `aria-selected` 的组记录可见性/首个候选供 Step 5 决策
- Step 2 基础清洗（在已挂载离屏 iframe 的 `workDoc` 原地执行）：删除 `script`、`noscript`、`template`、`meta`、未占位 `iframe`/`object`/`embed`、装饰小 `svg`、HTML 注释、全部 `on*` 事件属性与 `srcdoc` 属性；删除普通输入控件（非 checkbox 的 `input`）与非 Tab 按钮/表单提交控件（`button` 非公式/媒体占位内部、`select`、`textarea` 等，保留 `<input type="checkbox">` 的 `type`/`checked`/`disabled` 原属性）；已建 `tabMeta` 的 `tablist` 控件容器整体移除
- 严格保留 `<base>`、`<style>`、`<link rel="stylesheet">` 到 Step 7；记录 `removedRegions` 累加辅助（按被删顶层节点 `uid` 归类原因）供 Step 8 汇总

#### 范围外
- 不执行 Readability 或三档范围选择（归 Step 4 / T-012）
- 不删除 `<style>`/`<link>`（留 T-014 Step 7）
- 不在这里决定 Tab 面板最终保留谁（只存 `tabMeta` 快照，面板删留归 Step 5① / T-013）

#### 不变项（重构任务必填）
- 无（非重构任务）

### 技术方案

#### 影响位置
- **页面/组件/状态**：无（纯 DOM 转换模块）
- **服务端路由/服务/API**：无
- **数据模型/迁移/存储**：`workDoc` DOM 修改；`PipelineContext` 增加 `tabMeta`、`mathCount`、`removedIframes` 计数与排除元数据

#### 模块协作（新增模块或跨模块时按需填写）

Step 0 `workDoc`（T-009）→ Step 1 抢救写入占位与 `ctx.tabMeta` → Step 2 原地清洗 `ctx.workDoc`（保留 `<style>` 供 Step 3/5 `styleProbe` 使用）→ 传递给 Step 3（T-011）。

#### 实现说明

- 公式 `data-tex` 属性通过 DOM `setAttribute` 写入自动转义特殊字符；占位节点内部放可读纯文本（如 `tex` 原文或纯文本摘要），供左栏“仅看转换范围”预览显示，Turndown 只读 `data-tex` 属性。
- 媒体白名单判定对 `src` 用 `new URL(src, baseUrl || undefined)` 解析 hostname 小写后匹配 `MEDIA_HOST_ALLOWLIST` 后缀域名（防 `evilbilibili.com` 伪后缀，匹配规则为相等或以 `.`+白名单域结尾），非 `http(s)` 不转链接。
- 非白名单 iframe 的尺寸判定若需几何数据，通过 `deps.styleProbe.captureBatch` 读取快照（或读取 `width`/`height` 属性兜底），避免绕过快照接口。
- Tab 分组键 `groupKey` 取 `tablist` 元素 `uid`（无 `tablist` 祖先时按 `aria-controls` 公共前缀或父容器 `uid` 归组），`order` 为同组内 0 起始序号；`selected` 存 `el.getAttribute('aria-selected') === 'true'` 布尔快照。
- Step 2 删除按钮时豁免白名单媒体/公式占位（它们已是 `blockquote`/`span`/`div` 不是 button）；删除 `button` 后 Tab 面板的 `aria-selected` 已由 `tabMeta` 保存，绝不依赖 Step 5 再查 `[role=tab]`（B3 红线）。
- `removedRegions` 收集只在节点被移除时读取其 `data-w2m-uid` 与类别（如 `script`/`hidden-copy`/`iframe-unlisted`/`manual` 等，映射到 tech-arch `RemovedRegion` 类别枚举），父节点移除时不重复把其子节点逐个塞进 `removedRegions`（防覆盖层嵌套爆炸，Step 8 做顶层去重）。

#### 权威文档引用
- **API 契约**：[api-contract.md](../../../tech/api-contract.md) 数据字典（`QualityWarning` 的 `NON_WHITELIST_IFRAMES_REMOVED` 触发条件说明）
- **技术架构**：[tech-arch.md](../../../tech/tech-arch.md) 4.3 节 Step 1/Step 2 规范、4.4 节模式边界表；B3 修复说明
- **环境事实**：[dev-info.md](../../../info/dev/dev-info.md) 3 节（`core/pipeline/` 子文件组织）
- **项目规则**：[project-rules.md](../../../rules/project-rules.md) 3 节（公式/媒体先抢救、checkbox 豁免、样式表 Step 7 才删、Tab `tabMeta` 快照与按钮删除顺序）

### 实施步骤

1. 在 `pipeline/types.ts` 补充 `PipelineContext` 与 `TabMetaEntry` 类型；实现 `step1Extract.ts` 的公式三源提取与 `.katex-html` 去重。
2. 实现 `step1Extract.ts` 的白名单视频/音频占位与非白名单 iframe 统计（含几何阈值判断接入 `styleProbe`）。
3. 实现 `step1Extract.ts` 的 `tabMeta` 按面板 `uid` 快照函数（含嵌套 tablist、多组 tab、无 `aria-selected` 回退信息）。
4. 实现 `step2Sanitize.ts`：注释/`on*` 清理、标签白名单清理、`checkbox` 严格豁免、按钮/tablist 移除与 `<base>`/`<style>`/`<link>` 完整保留。
5. 编写 Vitest（jsdom + `createSnapshotMapStyleProbe`）覆盖：KaTeX annotation 优先/MathML 兜底/MathJax 行内与块级、开关关闭无叠字、B 站 iframe 与 `<video>` 白名单绝对化、普通广告 iframe 移除计数、`tabMeta` 在非第一激活 Tab 时快照 `selected=true` 落在正确面板、checkbox `checked disabled` 保留而 text input 删除、`<style>` 仍存在。

### 技术输入与交付

- **输入产物**：T-009 `workDoc`/`uid`/`styleProbe` 基础设施与 `PipelineContext`；T-008 `MEDIA_HOST_ALLOWLIST` 等常量
- **历史关联**：无（首轮开发，无既有旧版本功能或历史返工任务）
- **输出产物**：`web/src/core/pipeline/step1Extract.ts`、`web/src/core/pipeline/step2Sanitize.ts`、`web/src/core/pipeline/step1Step2.test.ts`（计划路径以代码格式列出，待本任务执行时创建）
- **对接阶段**：T-011（Step 3）与 T-013（Step 5 消费 `tabMeta`）

### 验证与验收

> 实现前列计划，执行后补实际结果。验证按 [project-rules.md](../../../rules/project-rules.md) 与 [tech-arch.md](../../../tech/tech-arch.md) 的分层工具矩阵执行，必验项与阶段反馈按 `22-stage-gates.md` 验收分工区分。

| 验收内容与依据 | 必验或阶段反馈 | 前置条件与验证步骤 | 预期结果 | 工具或确认人 | 实际结果与判定 | 证据或补证动作 |
|---|---|---|---|---|---|---|
| 公式 LaTeX 提取无叠字且尊重 `keepMathLatex` 开关（P0-5 用例 9 相关，P0-4 用例 6 前置） | 必验（L1 技术） | 运行 Vitest 用例：含 KaTeX `annotation` + `.katex-html`、无 `annotation` 仅 `.katex-mathml`、MathJax display script 三类样本分别在开关开/关下执行 Step 1+2 | 开启时生成唯一 `data-w2m-math` 节点且 `data-tex` 精确（display 类型可区分）；关闭时 `.katex-html` 仍被删且无双份文本；后续 Step 2 不删占位 | Agent（Vitest） | 未验证（步骤 4 计划阶段，尚未执行） | 计划归档至 `docs/test/evidence/M1/M1-5C-r1/`；失败时保留原始命令输出/截图并登记 Bug 或差异，修复重跑后补证归档 |
| 媒体白名单占位与外部嵌入统计准确（P0-5 用例 10 核心） | 必验（L1 技术） | 输入含 B 站 iframe、`<video src="/media/intro.mp4">`、`ads.example.com` 2 个框架的 fixture（`baseUrl=https://example.com/post/`）运行 Step 1+2 | B 站与视频生成指向 `https://example.com/...` 等合法绝对 URL 的占位块；2 个非白名单广告 iframe 被删且计数为 2（无残留 `ads.example.com` 链接） | Agent（Vitest） | 未验证（步骤 4 计划阶段，尚未执行） | 计划归档至 `docs/test/evidence/M1/M1-5C-r1/`；失败时保留原始命令输出/截图并登记 Bug 或差异，修复重跑后补证归档 |
| `tabMeta` 在删按钮前准确捕获激活态（B3 红线）且 Step 2 保留 checkbox 与样式表 | 必验（L1 技术） | 构造 `aria-selected="true"` 在第 2 个 Tab（p2 面板可见、p1/p3 `display:none`）与 checkbox 列表 + `<input type=text>` + `.keep-me` `<style>` 的样本运行 Step 1+2 | `tabMeta` 中 p2 面板 `uid` 对应项 `selected === true` 且 `label` 正确；DOM 中已无 `[role=tab]` 按钮但 p2 内容仍在；`input[type=checkbox]` 的 `checked`/`disabled` 属性完整保留，text input 被删；`<style>` 节点数不变 | Agent（Vitest，对应 B3 与 P0-5 用例 6/14 前置断言） | 未验证（步骤 4 计划阶段，尚未执行） | 计划归档至 `docs/test/evidence/M1/M1-5C-r1/`；失败时保留原始命令输出/截图并登记 Bug 或差异，修复重跑后补证归档 |

- **验证步骤**：本任务在 jsdom + `createSnapshotMapStyleProbe` 中执行单元测试（不测试真实 CSS 计算，仅断言传入快照表与 DOM 属性逻辑）；几何阈值单测通过快照表传入非零宽高。
- **质量门控**：`tsc --noEmit`、`eslint .`、`vitest run` 全部 exit 0。
- **验收标准**：
  - 公式、媒体、Tab 三类信息全部在 script/iframe/button 删除前完成提取或快照。
  - Step 2 严格保留 `<input type="checkbox">` 与 `<style>`/`<link rel="stylesheet">`/`<base>`，清除 script、`on*`、普通输入与非占位按钮。
  - 非第一激活 Tab 的 `tabMeta` 快照测试与媒体/公式 fixture 测试 100% 通过。
- **基线证据**：无（非重构任务；前置需求与架构基线为已验收 PRD v0.7 与 `M1-3-r2` 技术架构 v1.1）
- **证据落点**：计划统一归档至工作区持久目录 `docs/test/evidence/M1/M1-5C-r1/`（未被 `.gitignore` 忽略，本地持久保留；任务执行后回填实际存在的报告、日志与截图链接，不将长期证据只放在 `%TEMP%` 或 `.artifacts/`）

### 待验证线索

- 2026-12-24 待验证线索：部分文档站 Tab 使用 `aria-selected` 在外层 wrapper 而非 `role=tab` 元素、或用 `class="active"` 标记；验证方式：用真实公开技术文档 Tab HTML 片段运行 `tabMeta` 快照检查 `selected` 命中，漏检时在快照函数补 `active` 类回退（不改变默认 `aria-selected` 优先顺序）。

### 风险与恢复

- **风险**：非白名单 iframe 若含正文（如嵌入式文档）被直接删除导致漏内容——PRD 要求通过 `NON_WHITELIST_IFRAMES_REMOVED` 警告提示“如正文在框架内请使用浏览器另存”，必须确保该警告计数传入上下文不丢失。
- **兼容性**：无外部兼容影响；不触碰网络与后端接口。
- **回滚/恢复**：删除 `step1Extract.ts`、`step2Sanitize.ts` 与测试文件，还原 `PipelineContext` 类型扩展即可。

<a id="t-011"></a>
## 流水线 Step 3 代码块规范化与折叠正文恢复（防重复签名预检）

任务 ID：T-011

### 目标与边界

#### 目标
恢复被折叠/“展开全文”隐藏的真实正文与 `<details>` 内容，规范代码块去行号与隐藏复制源，同时绝不放进响应式隐藏副本。

#### 范围内
- Step 3① 代码块规范化（`smartCodeBlock` 开）：仅在代码高亮容器内（`<pre>` 或带 `language-*`/`lang-*`/`highlight`/`data-lang` 特征的容器）清理行号列（`.gutter`/`.lineno`/`td.gutter` 等）与复制按钮，绝不动普通两列数据表格
- 将代码容器内 `<div class="line">`/`<span class="line">` 规范为单 `\n` 连接并保留前导缩进（去末尾多余空行），把纯文本 `<pre><code>` 文本规范化结果保留缩进写入 `<pre><code>`，提取语言标识写入 `<code data-code-lang="...">`
- 清除代码容器内明确的隐藏复制源副本（隐藏 `<textarea>`、紧邻展示 `pre` 且规范化文本相同的隐藏 `<pre>`）
- Step 3② `<details>` 固定展开（所有模式执行）：去除折叠隐藏属性与限制高度样式并解包/展开为普通容器，`<summary>` 文本转为加粗引导段（`<p><strong>...</strong></p>`）
- Step 3③ 折叠长正文恢复：基于 `deps.styleProbe.captureBatch` 快照或内联 `style`/`hidden` 属性找 `display:none` 候选容器，满足“含 ≥2 个每个 `<p>` 文本去空白长度 ≥80 字的长段落且非 `[role=dialog]`/`[aria-modal=true]`/弹窗类”才恢复
- 恢复执行前做**可见文本签名预检**：构建当前 `workDoc` 中可见长文本块（去空白规范化后 ≥40 字的段落/代码块文本）签名集合，若候选隐藏容器的主要内容签名已存在于可见集合（如 `.mobile` 与 `.desktop` 响应式副本）则**不恢复**，留给 Step 5② 按隐藏删除；恢复时移除 `hidden` 属性并设置内联 `style` 覆盖 `display:block`（及必要 `visibility` 复位）、给根容器打 `data-w2m-restored` 标记并记入内存 `restoredRootUids` 集合

#### 范围外
- 不做 Step 4 范围裁剪或 Readability（归 T-012）
- 不在 Step 3 删除 `display:none` 元素（统一留 Step 5②，恢复失败的候选交由 Step 5② 清理）
- 不处理 Tab 面板保留策略（归 Step 5①）

#### 不变项（重构任务必填）
- 无（非重构任务）

### 技术方案

#### 影响位置
- **页面/组件/状态**：无
- **服务端路由/服务/API**：无
- **数据模型/迁移/存储**：`workDoc` DOM 与 `ctx.restoredRootUids: Set<string>`（内存集合，Step 7 清理 DOM 属性）

#### 模块协作（新增模块或跨模块时按需填写）

Step 2 后的 `workDoc`（保留 `<style>`）→ 本任务先读 `styleProbe` 快照 → 完成代码规范化/`<details>` 展开/防重折叠恢复 → 打 `data-w2m-restored` 根标记供 Step 5② 根豁免（T-013）→ 进入 Step 4（T-012）。

#### 实现说明

- 普通数据表保护：只有命中代码特征容器（`pre` 自身、`code` 父容器带语言类、`highlight`/`code-block`/`codehilite` 等类特征或 `data-lang`）才清理 `.gutter`/`.lineno`，禁止在任何普通 `<table>` 内无差别删 `td` 导致数据错列。
- `data-code-lang` 清洗仅保留小写字母数字与 `+ - # .`（如 `c++`、`c#`、`cpp`），去除反引号/换行/空格，防止注入破坏 Markdown 围栏。
- 代码 `<pre>` 文本提取时先剔除已删除的行号/按钮/复制源节点再聚合文本，保留每行前导空格（` ` 转普通空格），保证 `return a` 缩进不丢。
- `styleProbe.captureBatch` 一次性批量读取候选隐藏容器及 `<p>` 计算样式快照后再批量写恢复样式，遵循先读后写红线。
- 恢复标记只打在**被恢复的根容器自身**（`data-w2m-restored` 属性），不往所有后代子孙逐个打属性——与 B4“仅自身 `hasAttribute` 根豁免、禁止 `closest`”配套，保证恢复块内部藏着的 `display:none` 广告在 Step 5② 仍会被删（P0-5 用例 5 核心）。
- 恢复根 `data-w2m-restored` 与保留面板 `data-w2m-keep-panel`（Step 5① 打）两个属性名明确区分，临时属性统一在 Step 7③ 清理。

#### 权威文档引用
- **API 契约**：[api-contract.md](../../../tech/api-contract.md) 数据字典（`ConversionSettings.smartCodeBlock` 说明）
- **技术架构**：[tech-arch.md](../../../tech/tech-arch.md) 4.3 节 Step 3 规范、4.4 节折叠策略、`project-rules` 引用的折叠恢复防重复硬约束
- **环境事实**：[dev-info.md](../../../info/dev/dev-info.md) 8 节（≥100 字真实段落测试 fixture 构造要求）
- **项目规则**：[project-rules.md](../../../rules/project-rules.md) 3 节（折叠先恢复、恢复去 `hidden` 并覆盖内联 `display:none`、可见签名预检防双份正文、按钮表单统一清除与根豁免）

### 实施步骤

1. 实现代码容器识别、行号/复制控件清理、隐藏 `<textarea>`/重复隐藏 `<pre>` 清除与 `data-code-lang` 提取函数。
2. 实现 `<details>` 展开与 `<summary>` 转加粗引导段（移除 `open` 依赖与 `hidden`/内联 `display:none` 限制）。
3. 实现可见长文本规范化签名预收集（候选恢复前先快照 DOM 可见段落集合），遍历隐藏候选并批量经 `styleProbe` 判可见性、统计 ≥80 字段落数与排除弹窗角色。
4. 执行签名预检去重：内容签名已见于可见集合的候选跳过恢复；未重复的候选去 `hidden`、覆盖内联 `display:block`、打根 `data-w2m-restored` 并记录 `restoredRootUids`。
5. 编写 Vitest（注入 `StyleProbe` 快照表模拟类样式 `display:none`）覆盖 P0-5 用例 5（长文恢复而短广告不恢复）、用例 9（Python 代码去行号缩进正确与 `<details>` 展开）、响应式 `.desktop` 可见 + `.mobile` `display:none` 相同长文（签名预检不恢复移动副本）、代码容器内嵌套隐藏小广告（只打根标记供后续验证 B4）与普通两列数据表格行号类文本不误删。

### 技术输入与交付

- **输入产物**：T-010 清洗后 `workDoc`（含 `<style>` 与 checkbox）；`styleProbe`（T-009）
- **历史关联**：无（首轮开发，无既有旧版本功能或历史返工任务）
- **输出产物**：`web/src/core/pipeline/step3CodeFold.ts`、`web/src/core/pipeline/step3CodeFold.test.ts`（计划路径以代码格式列出，待本任务执行时创建）
- **对接阶段**：T-012（Step 4 范围决策）

### 验证与验收

> 实现前列计划，执行后补实际结果。验证按 [project-rules.md](../../../rules/project-rules.md) 与 [tech-arch.md](../../../tech/tech-arch.md) 的分层工具矩阵执行，必验项与阶段反馈按 `22-stage-gates.md` 验收分工区分。

| 验收内容与依据 | 必验或阶段反馈 | 前置条件与验证步骤 | 预期结果 | 工具或确认人 | 实际结果与判定 | 证据或补证动作 |
|---|---|---|---|---|---|---|
| 折叠正文恢复与隐藏短广告不混淆（P0-5 用例 5） | 必验（L1 技术） | 构造可见第一段 + `<div style="display:none">` 含两段真实 ≥100 字中文正文 + 页脚外 `display:none` 短文本 `ad-slot` 样本，注入 `StyleProbe` 快照执行 Step 3 后检查候选恢复结果并接 Step 5② 隐藏清理模拟断言 | 两段长正文容器被去掉 `display:none` 且根节点带 `data-w2m-restored`；短 `ad-slot` 未恢复未打标记；恢复根内部另放的隐藏小广告不被打标记（留给 Step 5 删除） | Agent（Vitest + `StyleProbe` 快照注入） | 未验证（步骤 4 计划阶段，尚未执行） | 计划归档至 `docs/test/evidence/M1/M1-5C-r1/`；失败时保留原始命令输出/截图并登记 Bug 或差异，修复重跑后补证归档 |
| 代码块去行号、语言与缩进正确且不破坏普通表格与 `<details>`（P0-5 用例 9 代码与折叠部分） | 必验（L1 技术） | 输入带 `.gutter` 行号、`div.line` 多行 Python（含 `def f():` 缩进与含竖线字符行）、语言 `language-python`、隐藏 `<textarea>` 复制源与普通两列数据表运行 Step 3①② | `code` 文本含正确 `\n` 与前导空格、无行号数字前缀，`<code data-code-lang="python">` 存在，隐藏复制源消失；普通数据表行列单元格数量不变；`<details>` 展开且 `summary` 变 `<strong>` 文本 | Agent（Vitest） | 未验证（步骤 4 计划阶段，尚未执行） | 计划归档至 `docs/test/evidence/M1/M1-5C-r1/`；失败时保留原始命令输出/截图并登记 Bug 或差异，修复重跑后补证归档 |
| 响应式双份 DOM 不被折叠恢复误放进两份（北极星不重复红线） | 必验（L1 技术） | 构造可见 `.desktop` 含两段 120 字正文 + 隐藏 `.mobile`（注入 `StyleProbe` 快照 `display:none`）含完全相同两段文字，执行 Step 3③ 预检 | `.mobile` 候选因文本签名已存在于可见集合而**不恢复**、无 `data-w2m-restored` 属性，仍为隐藏待 Step 5② 删除 | Agent（Vitest） | 未验证（步骤 4 计划阶段，尚未执行） | 计划归档至 `docs/test/evidence/M1/M1-5C-r1/`；失败时保留原始命令输出/截图并登记 Bug 或差异，修复重跑后补证归档 |

- **验证步骤**：全部测试在 Vitest 中通过 `createSnapshotMapStyleProbe` 注入明确样式/矩形快照；不在 jsdom 下用默认 `0×0` 矩形或缺省 `display` 猜测类样式。
- **质量门控**：`tsc --noEmit`、`eslint .`、`vitest run` 全部 exit 0。
- **验收标准**：
  - 代码规范化仅在代码容器内生效，去行号/去复制源/语言提取与缩进保留测试通过，普通数据表格零误伤。
  - `<details>` 展开与隐藏长正文恢复满足段落数、字数、非弹窗与可见签名预检四重条件。
  - 恢复标记只打在恢复根容器自身，不在子树每个节点打豁免标记（为 B4 根豁免提供精确输入）。
- **基线证据**：无（非重构任务；前置需求与架构基线为已验收 PRD v0.7 与 `M1-3-r2` 技术架构 v1.1）
- **证据落点**：计划统一归档至工作区持久目录 `docs/test/evidence/M1/M1-5C-r1/`（未被 `.gitignore` 忽略，本地持久保留；任务执行后回填实际存在的报告、日志与截图链接，不将长期证据只放在 `%TEMP%` 或 `.artifacts/`）

### 待验证线索

- 2026-12-24 待验证线索：高亮代码容器内行号以 CSS `::before { counter-increment }` 伪元素生成时 DOM 中无 `.gutter` 节点；验证方式：确认伪元素行号本身不产生文本节点进入 `textContent`（天然无行号混入），用真实 highlight.js/Prism 样本测试代码文本不含行号。

### 风险与恢复

- **风险**：可见签名预检若把“仅部分重叠”误判为完全相同，可能漏恢复真正被折叠的后半篇；签名比对须以规范化段落文本块级精确匹配而非模糊相似度。
- **兼容性**：无
- **回滚/恢复**：删除 `step3CodeFold.ts` 与测试文件即可。

<a id="t-012"></a>
## 流水线 Step 4 范围决策（锁定 uid 取 workDoc、B1 空基准防污染、B2 主标题唯一与三档模式）

任务 ID：T-012

### 目标与边界

#### 目标
按优先级确定唯一 `scopeRoot` 范围根：锁定在清洗后 `workDoc` 按 `uid` 取子树，否则 `smart`（Readability 带有效正文与图片维度判定和回退）/ `denoised-full` / `raw-full`。

#### 范围内
- ① 点选锁定分支：`settings.includeSelector` 非空时，优先用 `includeTargetUid` 在**已完成 Step 1～3 的 `workDoc`** 中查 `[data-w2m-uid="<uid>"]` 定位子树（若 `uid` 缺失/未匹配则用 `includeSelector` 先在 `sourceDoc` 找目标节点读取其 `data-w2m-uid` 再映射到 `workDoc`，或最后兜底 `workDoc.querySelector` 合法选择器）；跳过 Readability 与外围侧栏范围裁剪，`scopeRoot` 为该容器子树（保留 Step 1～3 公式/媒体占位、代码规范化与折叠成果）
- 锁定失效保护：若 `uid` 与选择器均匹配不到节点（或匹配节点已不在 `workDoc` 文档树内），自动清空本次转换的锁定视图状态并产生 `QualityWarning`（`code: "LOCK_TARGET_LOST"`, `action: "unlock"`），落入三档模式转换
- B1 空基准防污染：交 Readability 前在深克隆的 Readability 输入文档上执行 `prepareDocForReadability`——当 `baseUrl` 为空时，移除不能解析为绝对 `http(s)`/`mailto:` 的 `<a href>` 属性（保留文字），将非绝对相对 `<img src>` 暂存 `data-w2m-raw-src` 后移除 `src`，保证 Readability 内部 `doc.baseURI` 不把相对链接改写成 `127.0.0.1`/`localhost`；在 Step 5 开始前对带 `data-w2m-raw-src` 的图片用 `getAttribute` 恢复原始 `src` 字符串并移除该暂存属性
- ② `smart` 智能正文：把 Step 1～3 后的 `workDoc` 深克隆（保留 `<base>` 与属性）交 `new Readability(doc, { charThreshold: 80, ... }).parse()`（参数按 tech-arch 4.3 精确配置）；提取成功判定（含图片维度）：去空白正文字数 ≥80 **或** 含 `<pre>`/代码块 **或** 含 `<table>` **或** 含 ≥3 张非追踪内容图片（用 `styleProbe` 快照排除 ≤2px 图片）；不满足或抛异常则回退 `denoised-full` 逻辑并产出 `QualityWarning`（`code: "SMART_FALLBACK"`, `action: "view-original"`）
- B2 主标题唯一恢复 `restoreMainHeading`：Step 4 进 Readability 前记录 `workDoc` 首个 `<h1>` 去空白文本 `sourceH1Text`；提取结果 `article.content` 解析后，优先查找文本去空白等于 `sourceH1Text`（次选 `article.title` 去空白）的已有标题节点并**原地改标签名为 `<h1>`**（保留属性/内容，不新增副本），同时若结果中因改标签产生重复 `h1` 只保留首个；只有完全匹配不到且结果中不存在 `<h1>` 时才在文首补一个 `<h1>`（文本优先 `sourceH1Text`，为空用 `article.title`），绝不因 `<title>` 带站点后缀额外多插一个标题
- `denoised-full` 取 `<main>`（存在且有可见内容）否则 `body` 作为 `scopeRoot`；`raw-full` 取 `body`（后续仍走 Step 5② 隐藏清理）
- 统一 `scopeRoot` 变量名与 `effectiveScopeMode`（记录实际生效模式供 `SMART_FALLBACK` 与漏斗归因），用 `uid` 集合差集记录 Step 4 范围裁剪掉的最外层 `sourceDoc` 对应节点（类别 `scope` 或 `mode-crop`）

#### 范围外
- 不重复克隆原始 HTML 覆盖 `workDoc`（严禁 N-2 错误：从 `sourceDoc` 取未清洗节点）
- 不在本步删除 Step 5 负责的悬浮/隐藏/链接密度噪音（只定 `scopeRoot`）
- 不修改传入的原始 `SourceDocument.html` 字符串（所有改动只在内存 `workDoc`）

#### 不变项（重构任务必填）
- 无（非重构任务）

### 技术方案

#### 影响位置
- **页面/组件/状态**：无
- **服务端路由/服务/API**：无
- **数据模型/迁移/存储**：`PipelineContext.scopeRoot: Element`、`effectiveContentMode`、`includeSelector` 生效解析结果、`QualityWarning[]` 累积

#### 模块协作（新增模块或跨模块时按需填写）

Step 3 后 `workDoc`（T-011）→ 本任务产出唯一 `scopeRoot`（及其内部已恢复的 `src`）与范围裁减记录 → 交 Step 5（T-013）在 `scopeRoot` 上做去噪 → Step 6 排除 → Step 7/8。

#### 实现说明

- Readability 只在本文件 `step4Scope.ts` 中 `import { Readability } from '@mozilla/readability'`，其他 Step 文件不得 import Readability（遵守模块依赖约束）。
- Readability 提取出 `article.content`（HTML 字符串）时，用 DOMParser 解析为文档片段并挂载回当前已渲染 `workDoc` 的临时位置（或直接在 `workDoc` 内将 `body`/`scopeRoot` 替换为解析后的节点），确保后续 Step 5 的 `styleProbe` 仍在**已挂载渲染树**上计算样式，而非游离节点。
- 提取节点从 Readability 输出回来后核对 `data-w2m-uid` 是否保留（`core-probe` 与 `M1-3-r2` 实测 Readability 保留该属性且无重复）；若个别节点 `uid` 被 Readability 丢弃，以保留的子节点 `uid` 或原容器最近祖先 `uid` 映射 `removedRegions`，绝不因 `uid` 缺失崩溃。
- `prepareDocForReadability` 恢复 `src` 的时机严格在进入 Step 5 `styleProbe.captureBatch` **之前**（本任务末尾或 Step 5 入口第一件事执行恢复函数，二者选一处并写注释保证唯一调用点）。
- 绝对地址判断用 `getAttribute('href')`/`getAttribute('src')` 字符串加 `new URL(raw)`（不传 base）尝试解析：协议为 `http:`/`https:`/`mailto:` 视为已绝对；相对地址在 `baseUrl` 为空时按 B1 清理，在 `baseUrl` 非空时保留让 `<base>` 或 Readability 正常解析。
- 标题改标签名用 `replaceWith(newH1)` 并把原子节点全部移入新元素（不复制 innerHTML 避免重复绑定丢失），保证 DOM 内主标题只出现一次。

#### 权威文档引用
- **API 契约**：[api-contract.md](../../../tech/api-contract.md) 数据字典（`QualityWarning` 中 `SMART_FALLBACK`、`LOCK_TARGET_LOST` 枚举与 `action`）
- **技术架构**：[tech-arch.md](../../../tech/tech-arch.md) 4.3 节 Step 4 规范、4.4 节模式速查、B1/B2 整改说明（M1-3-r2）
- **环境事实**：[dev-info.md](../../../info/dev/dev-info.md) 2.2 节（`@mozilla/readability@0.6.0`）
- **项目规则**：[project-rules.md](../../../rules/project-rules.md) 3、4 节（B1 空基准防 localhost、B2 主标题唯一恢复、锁定取 `workDoc` 按 `uid`、用 `getAttribute` 不用 IDL `.href`）

### 实施步骤

1. 实现 `resolveLockedScope(workDoc, sourceDoc, settings)`：按 `uid` 优先、选择器回退在 `workDoc` 定位锁定子树，未命中返回 null 由上层触发解锁回退。
2. 实现 `prepareDocForReadability(doc, baseUrl)` 与 `restoreRawImgSrc(doc)`（恢复函数导出供流水线 Step 5 入口前调用一次），编写 B1 单测（空基准下相对 `<a>` 与相对 `<img>` 不含 `localhost`/`127.0.0.1` 且原相对 `src` 恢复、有 `baseUrl` 时正常解析）。
3. 实现 `restoreMainHeading(container, sourceH1Text, articleTitle)` 原地改名与单例保护，覆盖 `<title>` 为“正文大标题 - 某某博客”而 `<h1>` 为“正文大标题”场景。
4. 实现 `step4Scope` 主函数：锁定优先 → 三档分支（`smart` 调 Readability + 图片维度有效判定与 `SMART_FALLBACK` / `denoised-full` 选 `main`/`body` / `raw-full` 选 `body`）+ 范围裁减 `removedRegions` 记录。
5. 编写 Vitest 覆盖 P0-5 用例 4（`smart` 不含附录切 `denoised-full` 找回附录）、用例 7（`finalUrl=https://target-site.com/post/` 下 `./doc` 经后续绝对化解析预期为 `https://target-site.com/post/doc`（用户确认项 2 口径）且不含 localhost；20 图 3 字图注总字数 <80 样本 `smart` 成功保留全部 20 图）、用例 15（锁定特殊容器保留公式占位与去行号代码且无容器外导航）、空基准粘贴相对链接不含 `localhost`（B1）、带站点后缀 `<title>` 正文只有一个主标题（B2）。

### 技术输入与交付

- **输入产物**：T-011 完成 Step 1～3 的 `workDoc` 与 `sourceDoc`；`settings`（T-008）
- **历史关联**：无（首轮开发，无既有旧版本功能或历史返工任务）
- **输出产物**：`web/src/core/pipeline/step4Scope.ts`、`web/src/core/pipeline/step4Scope.test.ts`（计划路径以代码格式列出，待本任务执行时创建）
- **对接阶段**：T-013（Step 5–6 去噪与排除）

### 验证与验收

> 实现前列计划，执行后补实际结果。验证按 [project-rules.md](../../../rules/project-rules.md) 与 [tech-arch.md](../../../tech/tech-arch.md) 的分层工具矩阵执行，必验项与阶段反馈按 `22-stage-gates.md` 验收分工区分。

| 验收内容与依据 | 必验或阶段反馈 | 前置条件与验证步骤 | 预期结果 | 工具或确认人 | 实际结果与判定 | 证据或补证动作 |
|---|---|---|---|---|---|---|
| 锁定模式在 `workDoc` 按 `uid` 取子树并保留 Step 1～3 成果（P0-5 用例 15） | 必验（L1 技术） | 构造含导航与 `<section id="custom">`（内嵌 KaTeX、带行号代码与折叠段落）HTML，设置 `includeSelector="#custom"` 与对应 `includeTargetUid` 跑 Step 1～4 | `scopeRoot` 为已清洗 `workDoc` 中该 `uid` 节点（或同根子树），含 `data-tex` 公式占位、`data-code-lang` 代码、无行号，不含导航文字；选择器失效时触发 `LOCK_TARGET_LOST` 并回退三档 | Agent（Vitest） | 未验证（步骤 4 计划阶段，尚未执行） | 计划归档至 `docs/test/evidence/M1/M1-5C-r1/`；失败时保留原始命令输出/截图并登记 Bug 或差异，修复重跑后补证归档 |
| B1 空基准与标准 `baseUrl` 下链接图片地址不被改写成 localhost（P0-5 用例 7 + 确认项 2 口径） | 必验（L1 技术） | 样本 A：`finalUrl=https://target-site.com/post/` 含 `<img src="/img/a.png">` 与 `<a href="./doc">`；样本 B：`baseUrl=""` 粘贴片段含 `<a href="./doc">` 与 `<img src="img/a.png">`。运行 Step 4 与 `restoreRawImgSrc` 并用 `new URL(raw, baseUrl)` 核对 | 样本 A 图片解析为 `https://target-site.com/img/a.png`、链接解析为 `https://target-site.com/post/doc`（标准 `new URL` 结果，绝不含 `localhost`/`127.0.0.1`）；样本 B 无 `localhost` 污染、图片原 `src` 字符串恢复且未残留 `data-w2m-raw-src` | Agent（Vitest） | 未验证（步骤 4 计划阶段，尚未执行） | 计划归档至 `docs/test/evidence/M1/M1-5C-r1/`；失败时保留原始命令输出/截图并登记 Bug 或差异，修复重跑后补证归档 |
| B2 主标题唯一恢复与图片型短文有效判定（P0-5 用例 7 图教程 + 用例 9 标题 + B2） | 必验（L1 技术） | ① `<title>正文大标题 - 站点名</title>` + `<article><h1>正文大标题</h1>...长文</article>`；② 20 张非追踪图（注入 `StyleProbe` 尺寸 >2px）+ 每图 3 字图注（总字数 <80）；分别跑 `smart` 范围决策 | ① 结果 `scopeRoot` 内 `<h1>` 恰 1 个且文本为 `正文大标题`、文首不重复插标题；② `smart` 判有效不触发 `SMART_FALLBACK`，20 张图全部保留 | Agent（Vitest） | 未验证（步骤 4 计划阶段，尚未执行） | 计划归档至 `docs/test/evidence/M1/M1-5C-r1/`；失败时保留原始命令输出/截图并登记 Bug 或差异，修复重跑后补证归档 |
| 多栏文档三档范围差异符合速查表（P0-5 用例 4） | 必验（L2 功能） | 构造左 `nav`、中多节正文+尾部附录、右 `aside` 多栏样本，分别取 `smart`（模拟正文未含附录）与 `denoised-full` 的 `scopeRoot` | `denoised-full` 的 `scopeRoot` 覆盖 `<main>`（含附录），后续 Step 5④ 由 T-013 移除 nav/aside；范围切换逻辑本身按模式选择正确根 | Agent（Vitest） | 未验证（步骤 4 计划阶段，尚未执行） | 计划归档至 `docs/test/evidence/M1/M1-5C-r1/`；失败时保留原始命令输出/截图并登记 Bug 或差异，修复重跑后补证归档 |

- **验证步骤**：单测使用 jsdom 解析 HTML 并以 `createSnapshotMapStyleProbe` 注入图片尺寸快照；`Readability` 用真实 npm 包（`@mozilla/readability@0.6.0`）运行，不用手写 mock 替代正文提取行为。
- **质量门控**：`tsc --noEmit`、`eslint .`（仅 `step4Scope.ts` import Readability）、`vitest run` 全部 exit 0。
- **验收标准**：
  - 锁定优先级最高，严格从完成 Step 1～3 的 `workDoc` 按 `uid` 取节点，失效自动解锁并告警回退。
  - B1 空基准保护、原 `src` 恢复时机与 `getAttribute` 读取红线落实，任何分支均无 `localhost`/`127.0.0.1` 混入链接图片。
  - B2 主标题原地改名唯一、`sourceH1Text` 优先逻辑与含图片维度的有效正文判定全部通过测试（用例 7 链接预期按确认项 2 取 `https://target-site.com/post/doc`）。
- **基线证据**：无（非重构任务；前置需求与架构基线为已验收 PRD v0.7 与 `M1-3-r2` 技术架构 v1.1）
- **证据落点**：计划统一归档至工作区持久目录 `docs/test/evidence/M1/M1-5C-r1/`（未被 `.gitignore` 忽略，本地持久保留；任务执行后回填实际存在的报告、日志与截图链接，不将长期证据只放在 `%TEMP%` 或 `.artifacts/`）

### 待验证线索

- 2026-12-24 待验证线索：Readability 对特定复杂自定义标签（如 `<section>` 嵌套 `<table>` 纯表正文）提取时是否会把 `<base>` 属性或 `data-w2m-uid` 意外剥除；验证方式：在 T-012 单测中加入纯表格长文档样本检查提取后 `uid` 保留率与表格完整性。

### 风险与恢复

- **风险**：Readability 返回的 `article.content` 若替换整个 `body` 会丢失原 `body` 上的 `<base>`（`<base>` 在 `<head>` 不受影响，但若实现误新建游离 Document 挂载则样式读取失效）——必须保留在已挂载离屏 `workDoc` 文档树内替换。
- **兼容性**：无
- **回滚/恢复**：删除 `step4Scope.ts` 与测试文件即可。

<a id="t-013"></a>
## 流水线 Step 5–6 去噪、Tab 策略、仅自身根豁免（B4）与排除规则保护

任务 ID：T-013

### 目标与边界

#### 目标
在选定 `scopeRoot` 内完成不缺失、不重复的去噪与排除，保证恢复正文和激活 Tab 不被误删，而内部隐藏广告照常清除。

#### 范围内
- 进入 Step 5 第一件事调用 T-012 `restoreRawImgSrc`（若上游尚未恢复），随后一次性 `deps.styleProbe.captureBatch` 采集候选元素样式与矩形快照（先读后写）
- Step 5① Tab 面板策略（在隐藏删除前）：按 `ctx.tabMeta` 分组（不查已删除的 `[role=tab]`）——`keepAllTabs=false` 时优先选组内 `selected=true` 面板（多个取 order 最小者），无标记时取第一个非隐藏面板，全隐藏取第一个，其余同组面板删除并记录检测到的 Tab 组数/面板数供“检测到 N 个选项卡，已保留当前显示项”提示；给保留面板根打 `data-w2m-keep-panel`；`keepAllTabs=true` 时保留全部面板并在每个面板开头插入 `<h3>` 标签名小标题（取 `tabMeta.label`，为空用 `选项卡 N`）并全部打 `data-w2m-keep-panel`
- Step 5② 不可见与隐藏重复删除（所有模式含 `raw-full` 与锁定均执行）：删除非豁免的 `display:none`/`visibility:hidden`/`content-visibility:hidden`/`hidden` 属性节点、非正文 `opacity:0` 空文本浮层、≤2px 追踪块（按 `styleProbe` 宽高均 ≤2px 判定）、`.sr-only`/`visually-hidden` 类下 <80 字纯标签文本；豁免**仅限节点自身 `hasAttribute('data-w2m-restored')` 或 `hasAttribute('data-w2m-keep-panel')`**（B4：严禁 `el.closest('[data-w2m-restored], [data-w2m-keep-panel]')` 祖先子树豁免）；在相邻兄弟层级对规范化文本完全相同（≥20 字）的 `<p>`/`<pre>` 副本只保留第一个可见实例
- Step 5③ 悬浮窗与弹窗移除（读快照几何）：删除 `[role="dialog"]`/`[aria-modal="true"]` 容器，以及满足保守几何且含链接/按钮/关闭图标特征的 `position:fixed` 或贴边 `sticky`（贴顶/底 ≤20px 且高 ≤140px 横条、贴左/右宽 ≤120px 挂件、面积 <15% 视口的浮层；大面积正文容器不删）
- Step 5④ 分词特征、链接密度与外围结构去噪（仅 `smart`（含回退 `denoised-full` 后按 denoised 规则）与 `denoised-full` 执行；**点选锁定与 `raw-full` 跳过本步④**，但仍执行①②③）：按 `-`/`_`/空白分 token 精确匹配 `NOISE_CLASS_TOKENS`（防误伤 `header-section`）；长段落与配图双重保护（含 ≥2 个 ≥80 字段落或 ≥3 张内容图不按词根删）；非 `<p>` 且文本 <200 字链接占比 ≥60% 高链接密度块删除（保护 `<main>`/`<article>` 内每条目均 ≥25 字的 `<ol>`/`<ul>` 与长段落 `<p>`）；`denoised-full` 额外移除页面级 `nav`、`footer` 及主内容区外 `aside`
- Step 6 排除规则：合并 `customCssSelectors`（按逗号拆分单条校验后展开或整体选择器列表）与 `pickedExcludeStack` 去重为 `ignoreSelectors`；逐条 `querySelectorAll` 包 `try/catch`——非法选择器跳过执行并产生 `QualityWarning`（`code: "INVALID_SELECTOR"`, `action: "clear-invalid-selectors"`）；只移除 `scopeRoot` **内部后代子节点**（不含 `scopeRoot` 自身），若选择器只命中 `includeSelector` 锁定根容器本身则跳过并提示（`EXCLUDE_ROOT_SKIPPED`）；有效移除记 `removedRegions`（`category` 为 `manual` 当来自 `pickedExcludeStack`，来自 `customCssSelectors` 记对应手动忽略类别，与 tech-arch `RemovedRegion` 定义一致）

#### 范围外
- 不在 Step 5② 误删 `includeSelector` 锁定根本身（锁定根不被隐藏规则或排除规则删空）
- 不让 `raw-full` 或锁定模式执行分词/链接密度裁剪（速查表硬约束）
- 不在 jsdom 测试里用默认 `0×0` 矩形做几何断言（全部注入 `StyleProbe` 快照）

#### 不变项（重构任务必填）
- 无（非重构任务）

### 技术方案

#### 影响位置
- **页面/组件/状态**：无（输出警告与提示数据供 UI 展示 Tab 保留提示）
- **服务端路由/服务/API**：无
- **数据模型/迁移/存储**：`scopeRoot` 内 DOM 删除、临时根豁免属性、`removedRegions` 条目（含 `excludeSelector` 关联点选规则的选择器供红色标记点击删除）

#### 模块协作（新增模块或跨模块时按需填写）

`ctx.scopeRoot`（T-012）与 `ctx.tabMeta`（T-010）+ `styleProbe` 快照（T-009）→ 本任务 Step 5①→②→③→④ 与 Step 6 → 输出干净 `scopeRoot` 与去噪/排除统计给 Step 7–8（T-014）。

#### 实现说明

- Step 5 内部顺序固定：① Tab 策略（打 `data-w2m-keep-panel`）→ ② 隐藏/重复清理（先收集完整删除候选列表并过滤掉“自身是豁免根”或“属于锁定根本身且必须保留的根”的节点，再一次性 remove，注意若豁免根内部有非豁免隐藏广告节点，该广告节点自身无豁免属性故正常被删——B4 关键）→ ③ 弹窗悬浮（复用或重读一次剩余元素快照）→ ④ 特征/密度去噪。
- 为防止 `querySelectorAll` 选出父子都在待删列表时重复操作报错或差集统计失真，批量删除前先过滤掉“祖先也在本次删除集”的节点（只删最外层待删根），`removedRegions` 只记录这些最外层被删根的 `uid`（若某被删根无 `uid` 则记录其最近有 `uid` 祖先链信息到 `RemovedRegion` 允许字段，按 tech-arch 类型定义执行）。
- `data-w2m-keep-panel` 只给 Step 5① 按策略保留的 Tab 面板根节点打；`keepAllTabs=true` 插入的 `<h3>` 标题无 `data-w2m-restored`，不会被隐藏规则删（因为它本身无隐藏样式）。
- 链接占比计算：链接文本去空白字数 / 块自身文本去空白总字数（总字数 0 不除零）；图片占位 `<img>` 不按链接文字算，保护含 ≥3 内容图的图集容器。
- `RemovedRegion` 对点选排除项额外记录 `excludeSelector`（对应 `pickedExcludeStack` 中的选择器字符串），供左栏点击红色标记或 chip `×` 精确定位删除该条点选规则（tech-arch 7.3 第 6 点）。
- 性能保护：遍历候选按批（如每批 2000 元素）处理并在批次间 `await` 让出宏任务（如需异步 Step 函数，保持签名返回 Promise 由 `runPipeline` await），避免 5 万节点同步长任务卡死输入（NFR 3.1）。

#### 权威文档引用
- **API 契约**：[api-contract.md](../../../tech/api-contract.md) 数据字典（`QualityWarning` 的 `INVALID_SELECTOR`、`EXCLUDE_ROOT_SKIPPED` 与 `action`）
- **技术架构**：[tech-arch.md](../../../tech/tech-arch.md) 4.3 节 Step 5/6 规范、4.4 节模式边界表、7.2 节 `removedRegions` 类别与标记语义
- **环境事实**：[dev-info.md](../../../info/dev/dev-info.md) 3 节（流水线分文件职责）
- **项目规则**：[project-rules.md](../../../rules/project-rules.md) 3 节（B4 仅自身 `hasAttribute` 根豁免禁 `closest`、Tab 读 `tabMeta` 快照、相邻兄弟去重、`I3` 快照几何断言红线）

### 实施步骤

1. 实现 Step 5① Tab 面板选择器函数（基于 `ctx.tabMeta`）与保留/插入 `<h3>` 标题逻辑，打 `data-w2m-keep-panel`。
2. 实现 Step 5② 批量快照隐藏判定（仅自身 `hasAttribute` 豁免）与相邻兄弟 ≥20 字规范化文本去重、追踪块/短 sr-only 清理。
3. 实现 Step 5③ 基于 `StyleProbe` 快照的 `dialog` 与保守 fixed/sticky 几何阈值过滤（含链接/按钮/关闭特征判定与 <15% 视口面积规则）。
4. 实现 Step 5④ token 分词词根匹配、长段落/配图保护、链接密度阈值与 `denoised-full` 的 `nav`/`footer`/`aside` 清理，并严格按模式/锁定开关跳过。
5. 实现 `step6Exclude.ts` 选择器合法性检查、内部后代移除、锁定根保护（`EXCLUDE_ROOT_SKIPPED`）与 `manual`/`custom` 原因记录（带 `excludeSelector`）。
6. 编写 Vitest（全部几何用 `createSnapshotMapStyleProbe` 注入非零宽高）覆盖 P0-5 用例 1（核心段落只出现 1 次与模式差异，按确认项 4 `raw-full` 允许可见侧栏链接文本断言）、用例 2（推荐高链接密度删、300 字内嵌 2 链接 `<p>` 保留）、用例 3（`header-section` 与 4 图 `promo-gallery` 保留）、用例 8（默认只留 `tabMeta` 激活面板且无按钮文字行 + `keepAllTabs` 三面板各带对应 `<h3>` 不重复）、用例 12（非法 `[[[` 报 `INVALID_SELECTOR` 不抛异常、排除指向锁定根触发 `EXCLUDE_ROOT_SKIPPED` 根不删空）、B4（恢复块和默认激活面板内部各放一个隐藏广告均被删、正文保留）与 I3（1400×300 横幅保留 vs 100×60 含链接贴边挂件删除）。

### 技术输入与交付

- **输入产物**：T-012 `scopeRoot` 与 `restoreRawImgSrc`；T-010 `ctx.tabMeta`；T-009 `styleProbe`
- **历史关联**：无（首轮开发，无既有旧版本功能或历史返工任务）
- **输出产物**：`web/src/core/pipeline/step5Denoise.ts`、`web/src/core/pipeline/step6Exclude.ts`、`web/src/core/pipeline/step5Step6.test.ts`（计划路径以代码格式列出，待本任务执行时创建）
- **对接阶段**：T-014（Step 7–8 净化、漏斗与质量警告）

### 验证与验收

> 实现前列计划，执行后补实际结果。验证按 [project-rules.md](../../../rules/project-rules.md) 与 [tech-arch.md](../../../tech/tech-arch.md) 的分层工具矩阵执行，必验项与阶段反馈按 `22-stage-gates.md` 验收分工区分。

| 验收内容与依据 | 必验或阶段反馈 | 前置条件与验证步骤 | 预期结果 | 工具或确认人 | 实际结果与判定 | 证据或补证动作 |
|---|---|---|---|---|---|---|
| 隐藏/悬浮/弹窗/特征去噪在三档与锁定下的边界符合速查表（P0-5 用例 1/2/3 + 确认项 4 口径） | 必验（L1 技术） | 运行用例 1 复合 fixture 三档断言（`smart`/`denoised-full` 无导航侧栏页脚悬浮弹窗；`raw-full` 无隐藏副本与悬浮弹窗但允许可见侧栏普通链接文本，三档正文核心段落重复块数均 = 0），及用例 2/3 链接密度与词根保护断言 | 所有模式正文只出现 1 次；`smart`/`denoised-full` 噪音区 0 残留；`raw-full` 按确认口径通过；`header-section` 长文与 `promo-gallery` 4 图完整保留 | Agent（Vitest + 快照表） | 未验证（步骤 4 计划阶段，尚未执行） | 计划归档至 `docs/test/evidence/M1/M1-5C-r1/`；失败时保留原始命令输出/截图并登记 Bug 或差异，修复重跑后补证归档 |
| Tab 默认激活与 `keepAllTabs` 带标题全保留基于 `tabMeta` 快照（P0-5 用例 8） | 必验（L1 技术） | 用 T-010 `tabMeta` 快照（非第一激活场景另测 p2 激活）在按钮已删情况下分别 `keepAllTabs=false/true` 跑 Step 5①+② | 默认仅保留激活面板内容且不含未激活 `brew i`/`apt i` 与按钮文字行，上下文记录 Tab 数提示数据；开启后三面板全部输出且各自前带 `Windows`/`macOS`/`Linux` 的 `<h3>`，无重复 | Agent（Vitest） | 未验证（步骤 4 计划阶段，尚未执行） | 计划归档至 `docs/test/evidence/M1/M1-5C-r1/`；失败时保留原始命令输出/截图并登记 Bug 或差异，修复重跑后补证归档 |
| B4 仅自身根豁免与 I3 快照几何阈值精确生效 | 必验（L1 技术） | ① 恢复根（`data-w2m-restored`）与默认激活面板根（`data-w2m-keep-panel`）内部各藏一个 `display:none` 广告块；② 注入 `1400×300` fixed 正文横幅与 `100×60` 贴边带链接挂件两份 `StyleProbe` 快照 | ① 两个豁免根本身与正文保留，但内部隐藏广告块全部被删除（代码中 0 处 `closest` 豁免写法）；② `1400×300` 横幅保留、`100×60` 挂件被删（绝未因 jsdom 0×0 误判横幅） | Agent（Vitest + 代码静态扫描） | 未验证（步骤 4 计划阶段，尚未执行） | 计划归档至 `docs/test/evidence/M1/M1-5C-r1/`；失败时保留原始命令输出/截图并登记 Bug 或差异，修复重跑后补证归档 |
| 排除规则不崩、不伤锁定根并保留手输 CSS 作用域（P0-5 用例 12、P0-10 用例 3/4 转换侧） | 必验（L2 功能） | 输入非法选择器 `[[[`、指向锁定根的 `#lock`、指向锁定内部广告的 `.ad-inner` 与手输 `.my-hide` 组合执行 Step 6 | 非法选择器产生 `INVALID_SELECTOR` 警告且不中断；锁定根自身不被删并产出 `EXCLUDE_ROOT_SKIPPED`；`.ad-inner` 与 `.my-hide` 正常从转换源移除并标手动原因 | Agent（Vitest） | 未验证（步骤 4 计划阶段，尚未执行） | 计划归档至 `docs/test/evidence/M1/M1-5C-r1/`；失败时保留原始命令输出/截图并登记 Bug 或差异，修复重跑后补证归档 |

- **验证步骤**：测试严禁依赖 jsdom 默认 `getBoundingClientRect()`；所有 `display:none` 模拟优先通过内联样式或注入 `StyleProbe` 快照表（`styleProbe` 内实现以快照 `display` 字段为准判定 `display:none`），确保与真实浏览器路径同一代码分支。
- **质量门控**：`tsc --noEmit`、`eslint .`、`vitest run` 全部 exit 0；静态扫描确认 `step5Denoise.ts` 中 `closest(` 用于豁免判断为 0 处、直接 `getComputedStyle`/`getBoundingClientRect` 调用为 0 处。
- **验收标准**：
  - Tab 策略完全由 `tabMeta` 驱动，默认保留激活面板、全保留时每个面板带对应标签名 `<h3>` 且不重复。
  - 隐藏删除豁免严格为自身 `hasAttribute('data-w2m-restored')` 或 `hasAttribute('data-w2m-keep-panel')`，恢复块/面板内部隐藏广告正常删除（B4 用例通过）。
  - 分词、链接密度、几何悬浮规则在对应模式生效且受正文/配图/列表保护，排除规则非法不崩、不伤锁定根（用例 1/2/3/8/12 全过）。
- **基线证据**：无（非重构任务；前置需求与架构基线为已验收 PRD v0.7 与 `M1-3-r2` 技术架构 v1.1）
- **证据落点**：计划统一归档至工作区持久目录 `docs/test/evidence/M1/M1-5C-r1/`（未被 `.gitignore` 忽略，本地持久保留；任务执行后回填实际存在的报告、日志与截图链接，不将长期证据只放在 `%TEMP%` 或 `.artifacts/`）

### 待验证线索

- 2026-12-24 待验证线索：链接占比 `60%` 与高链接密度块文本 `<200 字` 阈值在真实导航侧栏与正文标签云网页上是否过严/过松（H-11 给定经验阈值）；验证方式：在步骤 7/8 基准集（`syn-01`/`syn-09`）实测，若偏差只通过集中常量调优并同步 PRD 允许的 H-11 阈值口径，不改规则结构。
- 2026-12-24 待验证线索：`opacity:0` 删除限定“空文本浮层”与正文含透明动画容器的边界；验证方式：真实网页样本（步骤 7）核对无正文容器因 `opacity:0` 被误删。

### 风险与恢复

- **风险**：删除父子嵌套候选时若未先过滤祖先已删节点，会导致 `removedRegions` 产生重复嵌套记录与覆盖标记重叠；必须先做最外层根过滤。
- **兼容性**：无
- **回滚/恢复**：删除 `step5Denoise.ts`、`step6Exclude.ts` 与对应测试文件。

<a id="t-014"></a>
## 流水线 Step 7–8 净化、三段漏斗、`removedRegions`、登录墙/截断启发式与 `runPipeline` 串联

任务 ID：T-014

### 目标与边界

#### 目标
产出严格同源的 `convertedSourceHtml`、准确三段漏斗计数基础、按 `uid` 对齐的 `removedRegions` 与全部质量警告，完成可独立调用的 `runPipeline`。

#### 范围内
- Step 7① 懒加载图片回填：`img` 的 `src` 缺失/空或为已知占位（≤2px 透明 gif/data URI 占位且存在懒加载属性）时按 `data-src` → `data-original` → `data-lazy-src` → `data-url` → `srcset` 最大候选（解析 `srcset` 描述符宽度/密度取最大者）顺序回填 `src`
- Step 7② URL 兜底绝对化：用 `new URL(raw, baseUrl)` 规范剩余相对 `a[href]`/`img[src]`（读取一律用 `getAttribute`），解析后协议为 `javascript:`/`vbscript:` 或 `data:text/html` 的 `<a>` 剥离链接属性还原为纯文本（图片非 http(s)/安全 data:image 按规则清理或保留原样由后续图片规则处理），完成后移除 `<base>` 标签
- Step 7③ 移除 `<style>`、`<link rel="stylesheet">` 与全部临时辅助属性（`data-w2m-uid`、`data-w2m-restored`、`data-w2m-keep-panel` 等流水线标记），**保留** `data-tex` 与 `data-code-lang`；执行完成后由 `runPipeline` 在 `finally` 语义下确保调用 `domHost.dispose(handle)` 销毁离屏 iframe（异常路径也不泄漏 iframe）
- Step 7④ 非 `<pre>`/`<code>` 文本节点零宽字符清理（`stripZeroWidth` 开时去 `U+200B/C/D/FEFF`，` ` 转普通空格；跳过 `<pre>`/`<code>` 子树）
- Step 8 同源输出与统计：序列化最终 `scopeRoot`（若为 `<body>` 则取其内部 HTML 或直接 outerHTML 统一约定，供 Turndown 与左栏预览同源使用——明确 `convertedSourceHtml` 为送入 Turndown 的同一 HTML 字符串）得到 `convertedSourceHtml`；计算原始 `sourceDoc` 与转换源的原始计数（图片数、表格数、代码块数、标题数、有效字数去空白），并给出 `removedRegions` 顶层去重列表（按 `uid` 回指 `sourceDoc` 元素）与原因类别
- 来源质量启发式警告（基于原始 `sourceDoc` 与转换源文本综合判定，只警告不拦截）：① `LOGIN_WALL_SUSPECTED`（可见密码框 `input[type=password]` 且转换源去空白 <300 字）；② `TRUNCATED_SUSPECTED`（含“登录后查看全文/阅读全文请登录/开通会员继续阅读/关注公众号阅读全文”短语且转换源 <500 字且原页存在隐藏正文块）；③ `PAGINATION_PARTIAL`（正文末尾紧邻“下一页/Next Page”或“第 X / 共 Y 页”且 `X < Y` 或 `Y > 1`，或末尾紧邻“加载更多”且后续无正文段落）；三类警告均配置 `action: "switch-to-file"`（数据字典允许值，对应固定按钮文字“改用网页文件导入”）
- 外部嵌入警告 `NON_WHITELIST_IFRAMES_REMOVED`（Step 1/2 移除非白名单 iframe ≥2 个或单个渲染宽 ≥300 且高 ≥200，消息含移除数量 N 与另存提示）、`LARGE_HTML_PERFORMANCE`（输入 HTML >5MB 提示可能较慢不阻断）、`SELECTION_EMPTY`（转换源去空白有效内容为空时给出可恢复空态警告指引撤销排除/解锁）
- `core/pipeline/index.ts` 完整实现 `runPipeline(input, deps): Promise<PipelineOutput>`：串接 Step 0→1→2（挂载后原地）→3→4（含恢复 `src`）→5→6→7→8，支持 `deps.signal` 取消检查、`deps.onProgress` 阶段回调与 `try/finally` 离屏销毁

#### 范围外
- 不在这里调用 Turndown 生成 Markdown（漏斗第三段 Markdown 计数由 `core/engine.ts` 渲染后统计补全）
- 不删除 `data-tex`/`data-code-lang`（供 Turndown 规则读取）
- 不在 `convertedSourceHtml` 中保留 `data-w2m-uid` 或 `<style>`/`<base>`（硬约束）

#### 不变项（重构任务必填）
- 无（非重构任务）

### 技术方案

#### 影响位置
- **页面/组件/状态**：无（向 `state` 与 `components/feedback` 提供 `warnings` 和 `removedRegions` 数据）
- **服务端路由/服务/API**：无
- **数据模型/迁移/存储**：`PipelineOutput`（`convertedSourceHtml`、`originalCounts`/`sourceCounts` 或等价漏斗字段、`removedRegions`、`warnings`、`sourceMeta` 提取素材、`effectiveContentMode`、Tab 提示信息等，字段名与 tech-arch/`types` 一致）

#### 模块协作（新增模块或跨模块时按需填写）

本任务输出 `PipelineOutput` → `core/engine.ts`（T-017）消费 `convertedSourceHtml` 交 Turndown → 用 `renderMarkdownToSafeHtml` 统计得到漏斗第三段 Markdown 计数并合并成 `ConversionResult` → 左栏 `onlyInScope=true` 直接渲染 `convertedSourceHtml`，右栏/漏斗同源一致。

#### 实现说明

- `srcset` 解析：按逗号拆分候选（注意 URL 中一般不含逗号，若含编码逗号 `%2C` 不受影响），每项取第一个空白前 URL 与末尾宽度 `w` 或密度 `x` 数值，优先按 `w` 最大否则按 `x` 最大选择。
- 相对 URL 绝对化与恢复 `src` 一律用 `getAttribute('src')`/`getAttribute('href')` 再 `new URL(raw, baseUrl).href`，严禁用 IDL `el.src`（它会自动基于文档 baseURI 把空基准相对路径解析成 `http://127.0.0.1:5180/...` 污染结果）。
- 链接协议白名单：仅 `http:`/`https:`/`mailto:`（以及合法的页内 `#` 片段，若 PRD 要求空锚点 `#` 由 Turndown 空链接规则处理则保留 `#` 至 Turndown 还原纯文本）；`javascript:`/`vbscript:`/`data:text/html` 一律去掉 `<a>` 链接性保留内部文本。
- `removedRegions` 只输出**顶层互不为祖先**的记录（若记录 A 的 `uid` 对应元素包含记录 B 的 `uid` 元素，去掉 B），并为每条附 `uid`、`category`、`reasonLabel`（中文原因短标签）、`excludeSelector`（仅点选手动排除有值）；锁定模式下锁定根之外的内容在 `removedRegions` 用 `category: 'outside-lock'` 或由覆盖层按 `includeTargetUid` 补充绘制（与 tech-arch 7.2 对齐，本模块按 Step 4 差集记录类别）。
- 分页正则避免把代码示例中的“第 1 页”误判：要求位于正文末尾附近（最后一个文本块之后或末尾紧邻元素）且含可点击分页链接或明确“加载更多”文本，正常 180 字短文无分页链接不触发（P0-5 用例 13 ③）。
- `sourceMeta` 提取素材在此输出原始 `<meta>` 已删注意——**关键顺序风险**：Step 2 会删除 `<meta>` 标签，因此 `author`/`published` 等元数据提取必须在 Step 2 之前从 `sourceDoc` 读取（或由 T-016 `extractSourceMeta` 直接接收 `sourceDoc`/`sourceHtml` 与 Readability 元数据，不经 `workDoc`）！本任务把 `sourceDoc` 的 meta/时间信息快照存入 `PipelineOutput` 元数据素材（或在 `runPipeline` Step 0 后调用只读提取函数），绝不从已删 `<meta>` 的 `workDoc` 里找 `author`/`published`。

#### 权威文档引用
- **API 契约**：[api-contract.md](../../../tech/api-contract.md) 数据字典（`QualityWarning` 全部 12 项中的 `LOGIN_WALL_SUSPECTED`、`TRUNCATED_SUSPECTED`、`PAGINATION_PARTIAL`、`NON_WHITELIST_IFRAMES_REMOVED`、`LARGE_HTML_PERFORMANCE`、`SELECTION_EMPTY` 及 `action` 允许值）
- **技术架构**：[tech-arch.md](../../../tech/tech-arch.md) 4.3 节 Step 7/8、5.4 节同源统计输入、P0-5 来源质量启发式规则
- **环境事实**：[dev-info.md](../../../info/dev/dev-info.md) 8 节（测试夹具与真实 Chrome 验证约定）
- **项目规则**：[project-rules.md](../../../rules/project-rules.md) 3 节（懒加载/绝对化/样式 Step 7 清理/零宽跳过代码/同源转换源/`removedRegions` 按 `uid` 关联 `sourceDoc`）

### 实施步骤

1. 实现 `step7Normalize.ts` 懒加载回填（含 `srcset` 解析）、`new URL` 兜底绝对化与危险协议剥离、`<style>`/`<link>`/临时属性清理及 `<pre>`/`<code>` 外零宽清理。
2. 编写 `sourceMeta` 素材早期提取函数（在 Step 2 前从 `sourceDoc` 读取 `meta[name=author]`、`article:published_time`、`time[datetime]` 等真实声明，防 Step 2 删 meta 丢字段）。
3. 实现 `step8Output.ts` 序列化同源 `convertedSourceHtml`、计算原始/转换源结构计数（标题只计 h1–h6 节点）、最外层 `removedRegions` 去重与类别映射。
4. 实现质量启发式函数（登录墙、截断短语+隐藏块+字数、末尾分页/加载更多、外部 iframe 计数/尺寸、>5MB 大 HTML、转换结果为空）并映射标准 `QualityWarning` 枚举与 `action`。
5. 编写 `core/pipeline/index.ts` 串联 Step 0→8（接入取消信号、进度回调与 `try/finally` 销毁离屏 iframe），先跑通 jsdom 模拟 `domHost` 单测，再用 Chrome DevTools MCP 隔离上下文对真实 `<style>` 类隐藏、外链样式（本地可控样式表）与 fixed 悬浮执行 `runPipeline` 实测，并检查 1920px 与 1200px 主窗口宽度下 `convertedSourceHtml` 完全一致。

### 技术输入与交付

- **输入产物**：T-009～T-013 各 Step 模块与常量；T-008 `QualityWarning` 类型
- **历史关联**：无（首轮开发，无既有旧版本功能或历史返工任务）
- **输出产物**：`web/src/core/pipeline/step7Normalize.ts`、`web/src/core/pipeline/step8Output.ts`、`web/src/core/pipeline/index.ts`（导出 `runPipeline`）、`web/src/core/pipeline/step7Step8.test.ts`、`web/src/core/pipeline/pipeline.test.ts`（端到端流水线集成测试）（计划路径以代码格式列出，待本任务执行时创建）
- **对接阶段**：T-017（`core/engine.ts` 组合门面）与步骤 8（P0-5 全部 16 场景与浏览器样式用例）

### 验证与验收

> 实现前列计划，执行后补实际结果。验证按 [project-rules.md](../../../rules/project-rules.md) 与 [tech-arch.md](../../../tech/tech-arch.md) 的分层工具矩阵执行，必验项与阶段反馈按 `22-stage-gates.md` 验收分工区分。

| 验收内容与依据 | 必验或阶段反馈 | 前置条件与验证步骤 | 预期结果 | 工具或确认人 | 实际结果与判定 | 证据或补证动作 |
|---|---|---|---|---|---|---|
| 懒加载回填、绝对化、零宽清理与样式/临时标记清理正确（P0-5 用例 11、14 后半） | 必验（L1 技术） | 输入 `data-src="/img/real.png"`（`src` 为 1px 占位）与含 `\u200b` 段落及 `<code>` 内特殊空格、`<style>` 与 `data-w2m-uid` 节点（`baseUrl=https://example.com/a/`）跑完整 `runPipeline` | `convertedSourceHtml` 中图片为 `https://example.com/img/real.png`，正文无零宽字符而 `<code>` 内字符不被误改；输出无 `<style>`、`<link rel="stylesheet">`、`<base>`、`data-w2m-uid`/`data-w2m-restored`/`data-w2m-keep-panel`，保留 `data-tex`/`data-code-lang`；运行后离屏 iframe 已销毁 | Agent（Vitest） | 未验证（步骤 4 计划阶段，尚未执行） | 计划归档至 `docs/test/evidence/M1/M1-5C-r1/`；失败时保留原始命令输出/截图并登记 Bug 或差异，修复重跑后补证归档 |
| CSS 类隐藏与 fixed 悬浮在真实浏览器样式表下被准确移除（P0-5 用例 14 真实样式 + 用例 12 基准视口稳定） | 必验（L1 技术） | 在真实 Chrome 隔离上下文调用 `runPipeline` 处理 `<style>.mobile-copy{display:none}.side-float{position:fixed;bottom:0;left:0;height:60px;width:80px}</style>` 样本（含类隐藏重复文字与带链接客服浮层）；另将主窗口 viewport 分别设为 1920px 与 1200px 跑同一 HTML | 真实 Chrome 下 `CSS隐藏重复副本文字` 与 `客服` 均不出现在 `convertedSourceHtml`（证明 `<style>` 活到 Step 5 计算后才删）；1920px 与 1200px 窗口宽得到的 `convertedSourceHtml` 字符串完全一致 | Agent（Chrome DevTools MCP 真实浏览器断言） | 未验证（步骤 4 计划阶段，尚未执行） | 计划归档至 `docs/test/evidence/M1/M1-5C-r1/`；失败时保留原始命令输出/截图并登记 Bug 或差异，修复重跑后补证归档 |
| 登录墙、分页截断与正常短文三分支及外部 iframe/空结果警告准确（P0-5 用例 13 + P0-8 联动） | 必验（L1 技术） | 分别输入 ① 可见密码框+80 字正文、② 800 字正文末尾 `第 1 / 共 5 页` 与 `<a href="?page=2">下一页</a>`、③ 无密码框 180 字正常短文、④ 2 个非白名单大 iframe 页面，运行 `runPipeline` | ① 产生 `LOGIN_WALL_SUSPECTED` 且 `action === 'switch-to-file'`；② 产生 `PAGINATION_PARTIAL` 且带跳转文件导入动作；③ 不产生任何登录墙/截断/分页警告；④ 产生 `NON_WHITELIST_IFRAMES_REMOVED`（消息含 2 个） | Agent（Vitest） | 未验证（步骤 4 计划阶段，尚未执行） | 计划归档至 `docs/test/evidence/M1/M1-5C-r1/`；失败时保留原始命令输出/截图并登记 Bug 或差异，修复重跑后补证归档 |
| `author`/`published` 在 `<meta>` 被删前提取且只取真实声明（H-14 / P0-7 用例 7 前置） | 必验（L1 技术） | 构造无 `author`/`published` meta 与有 `meta[name=author]`/`article:published_time` 两组 HTML 跑 `runPipeline` 检查 `sourceMeta` 素材 | 无声明时字段为空不编造抓取日期；有声明时准确提取（未因 Step 2 删 `<meta>` 丢失） | Agent（Vitest） | 未验证（步骤 4 计划阶段，尚未执行） | 计划归档至 `docs/test/evidence/M1/M1-5C-r1/`；失败时保留原始命令输出/截图并登记 Bug 或差异，修复重跑后补证归档 |

- **验证步骤**：jsdom 单测验证 DOM 规则；用例 14 CSS 类隐藏/外链样式/真实 fixed 尺寸与视口稳定性必须在真实 Chrome 隔离上下文执行，禁止拿 jsdom 默认行为冒充通过证据。测试脚本用受控临时 HTML 字符串（`page.setContent` 或 `evaluate` 注入打包后的 ESM bundle / dev server 模块）调用 `runPipeline`，执行后清理离屏节点。
- **质量门控**：`tsc --noEmit`、`eslint .`、`vitest run` 全部 exit 0；真实 Chrome 脚本断言通过且 console 零未捕获错误。
- **验收标准**：
  - `runPipeline` 公开签名与 `PipelineDeps`（含 `domHost`、`styleProbe`、`onProgress`、`signal`）符合架构契约，支持取消并在成功/异常后都销毁离屏 iframe。
  - `convertedSourceHtml` 不含样式表、`<base>` 或任何临时 `data-w2m-*` 辅助属性（除保留的 `data-tex`/`data-code-lang`），真实 Chrome 中类隐藏与 fixed 悬浮被删、不同窗口宽度输出一致。
  - 登录墙/截断/分页三类警告准确率满足用例 13（正常短文零误报）且动作字段与数据字典一致；`author`/`published` 在 Step 2 删 meta 前提取不丢失。
- **基线证据**：无（非重构任务；前置需求与架构基线为已验收 PRD v0.7 与 `M1-3-r2` 技术架构 v1.1）
- **证据落点**：计划统一归档至工作区持久目录 `docs/test/evidence/M1/M1-5C-r1/`（未被 `.gitignore` 忽略，本地持久保留；任务执行后回填实际存在的报告、日志与截图链接，不将长期证据只放在 `%TEMP%` 或 `.artifacts/`）

### 待验证线索

- 2026-12-24 待验证线索：分页“下一页/第 X 共 Y 页”启发式在代码教程（正文本就讲分页接口并含 `page=2` 示例链接）上是否可能误报；验证方式：用 `syn-12` 与正常 API 文档样本测试，误报时收紧为“正文末尾最后一个非空块紧邻且非 `<pre>`/`<code>` 内”。
- 2026-12-24 待验证线索：5 万节点 HTML 跑完整 `runPipeline` 的真实耗时（目标全链路含 Turndown P95 ≤2.5s）；验证方式：本任务 Chrome 冒烟顺带测一次 5 万节点耗时分布，最终正式 P95 在步骤 8 按 NFR 3.1 测量并记录 `RUN`。

### 风险与恢复

- **风险**：外链 `<link rel="stylesheet">` 加载慢于离屏 iframe `load` 事件，导致 Step 5 读取计算样式时 CSS 尚未应用。缓解：挂载后除 `load` 外，若 `document.styleSheets` 中有 `link` 尚未 `sheet` 可访问加载状态，带短上限等待（如最多 300ms 或样式 `load` 事件 Promise.race），超时按内联样式降级不阻塞。
- **兼容性**：无
- **回滚/恢复**：删除 `step7Normalize.ts`、`step8Output.ts` 与测试文件，`index.ts` 还原为空导出骨架。

<a id="t-015"></a>
## Turndown 实例工厂与自定义正确性规则（表格/删除线/代码/公式/去图片/空链接）

任务 ID：T-015

### 目标与边界

#### 目标
提供每次调用隔离实例、严格服从 `ConversionSettings` 开关与北极星防错规则的 HTML→Markdown 纯前端转换模块。

#### 范围内
- `core/turndown/factory.ts`：`createTurndownService(s)` 每次 `new TurndownService({...})` 显式传入 `headingStyle`/`bulletListMarker`/`codeBlockStyle`/`emDelimiter`/`strongDelimiter`/`linkStyle`/`linkReferenceStyle`/`hr`，并按 tech-arch 5.2 精确顺序挂载 GFM 子插件与 `addRule` 自定义规则
- GFM 子插件：`tables` 开时 `.use(tables)`（且在 `if (s.tables)` 内注册 `w2mComplexTableHtml`）；`taskListItems` 开时 `.use(taskListItems)`；不整体 `.use(gfm)`，绝不使用原生 `strikethrough`
- `w2mStrikethrough`（`strikethrough` 开时）：`filter: ['del', 's', 'strike']` 输出 `~~content~~`（内容 trim 后为空则输出空）
- 普通管道表三规则（仅 `tables && tableSafety` 同开）：`w2mTableCell`/`w2mTableRow`/`w2mTable`，`filter` 显式排除 `isComplexTable(el.closest('table'))` 与复杂表自身，单元格块级换行折叠 `<br>`、残余换行转空格、按奇偶反斜杠前缀单层转义半角竖线（不重复转义已转义竖线）、按过滤后元素兄弟索引生成列首/分隔符
- `w2mComplexTableHtml`（在 `tables` 开内）：`isComplexTable`（含 `<pre>`、嵌套 `<table>` 或非 1 的 `colspan`/`rowspan`）保留清理后的 HTML `<table>` 原结构（`outerHTML` 前后空行），与管道规则互斥；`tables=false` 时不注册任何表格规则（GFM 管道与 HTML `<table>` 均不输出）
- `w2mPre`（`smartCodeBlock` 开）：`formatCodeBlock` 读取 `<code>` 文本（保留首行前导空格，去末尾多余换行）与 `data-code-lang`（正则 `^[a-z0-9+#._-]{1,30}$` 小写校验）；`fenced` 按内容最大连续反引号数 +1 且最小 3 计算围栏长度；`indented` 每非空行前加 4 空格不带语言
- `w2mMath`（`keepMathLatex` 开）：匹配 `data-w2m-math` + `data-tex` 节点，块级输出独立段 `$$...$$`、行内输出 `$...$`（tex 去首尾空白、内部空白折叠单空格）
- `keepImages=false` 时用 `addRule('w2mSkipImage')` 去图片；`removeEmptyLinks=true` 时用 `addRule` 注册高优先级空链接规则（匹配 `href` 为空、`#` 或解析后仅为当前页裸 `#` 且不含图片/子块链接的 `<a>`，还原内部纯文本），不用 `td.remove` 破坏内置规则表
- `convertHtmlToMarkdown(convertedSourceHtml, settings)`：新建实例调用 `.turndown(html)`，测量 `turndownMs` 耗时并返回 `{ markdown, turndownMs }`

#### 范围外
- 不 import `core/pipeline` 或 React（单向由 `core/engine.ts` 组合 `pipeline` 与 `turndown`）
- 不修改流水线输出的 `data-tex`/`data-code-lang` 来源逻辑（只消费属性）
- 不对 `<pre>`/`<code>` 内的竖线字符做任何表格转义

#### 不变项（重构任务必填）
- 无（非重构任务）

### 技术方案

#### 影响位置
- **页面/组件/状态**：无
- **服务端路由/服务/API**：无
- **数据模型/迁移/存储**：纯函数输入 `convertedSourceHtml` + `ConversionSettings` → 输出 `{ markdown, turndownMs }`

#### 模块协作（新增模块或跨模块时按需填写）

`runPipeline` 输出的 `convertedSourceHtml`（T-014）→ `convertHtmlToMarkdown` → `core/engine.ts`（T-017）拼接出处块与图片映射；`renderMarkdownToSafeHtml`（T-017）后续负责把 `~~`、GFM 表、回退 HTML `<table>` 正确渲染。

#### 实现说明

- 严格按 tech-arch 5.2 代码顺序注册规则：先 `.use(tables)` 与复杂表规则、`.use(taskListItems)`，再用 `addRule`（内部 unshift 排最前）注册 `w2mStrikethrough`、管道表三规则、`w2mPre`、`w2mMath`、`w2mSkipImage`、去空链接规则——确保 `w2mComplexTableHtml` 不被 `w2mTable` 覆盖（两者 filter 已互斥：复杂表不匹配 `w2mTable`，复杂表内单元格 `closest('table')` 为复杂表故不匹配 `w2mTableCell`）。
- 注意嵌套表边界：外层普通表内嵌了一个复杂表时，外层表因 `querySelector('table')` 被 `isComplexTable` 判为复杂表整体保留 HTML，防止嵌套表结构被压平错列。
- `w2mCell` 单层竖线转义严格按 tech-arch 5.3 正则 `(\*)\|` 等价逻辑（奇数反斜杠前缀不补、偶数补一个反斜杠），换行折叠先合并硬换行/空行为 `<br>` 再把残余 `\n` 替换为空格，保证单元格永远单行。
- 无 `<th>` 表头（首行非全 `th`）的普通 `<table>` 不匹配 `w2mTable`，自然落入 GFM `tables` 插件的 `keep` 回退输出 HTML `<table>`（tech-arch 5.3 已确认语义），不强行造空表头。
- 测试 `taskListItems` 输出断言用正则匹配 `/^-\s+\[[ xX]\]/m`（插件默认输出形如 `-   [x]  完成`，3 空格合法等价，禁止硬编码死字符串 `- [x]` 误判失败——PRD P0-4 用例 1 明确要求）。

#### 权威文档引用
- **API 契约**：[api-contract.md](../../../tech/api-contract.md) 数据字典 `ConversionSettings`（`keepImages`、`removeEmptyLinks`、`tables`、`tableSafety`、`strikethrough` 等开关）
- **技术架构**：[tech-arch.md](../../../tech/tech-arch.md) 5.1 节源码事实、5.2 节精确装配代码、5.3 节核心算法、I2 复杂表规则
- **环境事实**：[dev-info.md](../../../info/dev/dev-info.md) 2.2 节（`turndown@7.2.5`、`turndown-plugin-gfm@1.0.2` 与自写 `d.ts`）
- **项目规则**：[project-rules.md](../../../rules/project-rules.md) 3 节（`bulletListMarker: '-'`、删除线双波浪、表格防错列单层处理、复杂表 HTML 保留且 `tables=false` 不输出表）

### 实施步骤

1. 创建 `web/src/core/turndown/rules/` 下 `tableRules.ts`（`isComplexTable`、`w2mCell`/`w2mRow`/分隔线函数）、`codeRule.ts`（`formatCodeBlock`）、`textRules.ts`（删除线、公式、去图片、空链接规则构造函数）。
2. 编写 `factory.ts` 按 tech-arch 5.2 顺序装配 `createTurndownService` 与 `convertHtmlToMarkdown`。
3. 编写 Vitest 覆盖 P0-4 用例 1（GFM 表、`~~删除线~~`、正则 `/^-\s+\[[ xX]\]/m` 任务项、围栏代码块）、用例 3（`tables=false` 时输出既无 GFM 管道表也无 `<table>`；重开恢复）、用例 5（Python 含竖线代码在 fenced 下完整包裹且不被表格转义，切 `indented` 输出缩进块；代码含三反引号时自动用四反引号围栏）、用例 6（行内公式 `$E=mc^2$`、多行+含竖线单元格折叠 `<br>` 且竖线转义、关闭开关按降级输出）、`keepImages=false` 不含 `![` 与 `removeEmptyLinks` 清 `href="#"` 保留文字。
4. 补充 I2 互斥用例：普通文本表仍输出管道表且用 `markdown-it({html:true})` 回读列数一致；含 `<pre>` 表与含 `colspan` 表输出 HTML `<table>` 且回读后 `<pre>` 内多行代码逐字相等；无 `<th>` 表回退 HTML `<table>` 可回读；`tableSafety=false` 普通表回落原生 GFM 行为。

### 技术输入与交付

- **输入产物**：T-008 `ConversionSettings` 与常量；T-007 安装好的 Turndown 与 GFM 插件；T-014 产物结构约定（可用 fixture HTML 独立单测）
- **历史关联**：无（首轮开发，无既有旧版本功能或历史返工任务）
- **输出产物**：`web/src/core/turndown/factory.ts`、`web/src/core/turndown/rules/tableRules.ts`、`web/src/core/turndown/rules/codeRule.ts`、`web/src/core/turndown/rules/textRules.ts`、`web/src/core/turndown/factory.test.ts`（计划路径以代码格式列出，待本任务执行时创建）
- **对接阶段**：T-017（`core/engine.ts` 组合门面）与右栏预览渲染

### 验证与验收

> 实现前列计划，执行后补实际结果。验证按 [project-rules.md](../../../rules/project-rules.md) 与 [tech-arch.md](../../../tech/tech-arch.md) 的分层工具矩阵执行，必验项与阶段反馈按 `22-stage-gates.md` 验收分工区分。

| 验收内容与依据 | 必验或阶段反馈 | 前置条件与验证步骤 | 预期结果 | 工具或确认人 | 实际结果与判定 | 证据或补证动作 |
|---|---|---|---|---|---|---|
| 默认 GFM/删除线/任务列表/代码围栏与参数开关行为正确（P0-4 用例 1、3、5、6） | 必验（L1 技术） | 运行 `factory.test.ts` 全部用例（`tsc` 与 `vitest run`） | 默认输出含 GFM 管道表、`~~...~~`、匹配 `/^-\s+\[[ xX]\]/m` 任务项和带 `python` 语言标签的三反引号围栏；`headingStyle`/`linkStyle` 等参数变更输出随之改变；`tables=false` 零表格输出；竖线代码不被转义；`$E=mc^2$` 与单元格反斜杠竖线转义正确 | Agent（Vitest） | 未验证（步骤 4 计划阶段，尚未执行） | 计划归档至 `docs/test/evidence/M1/M1-5C-r1/`；失败时保留原始命令输出/截图并登记 Bug 或差异，修复重跑后补证归档 |
| 复杂表格互斥 HTML 回退与 `tables`/`tableSafety` 优先级正确（I2 规则） | 必验（L1 技术） | 用独立 `markdown-it({html:true})`（不调用应用渲染模块）回读含普通表、含 `<pre>` 表、`colspan` 表与无 `<th>` 表的混合输入输出 | 普通表 GFM 回读行列矩阵正确；复杂表 `<pre>` 内代码逐字相等无被 `<br>` 压扁；无 `<th>` 表保留 HTML `<table>` 可回读；代码块内 `![](...)` 或竖线不受规则污染 | Agent（Vitest 独立回读断言） | 未验证（步骤 4 计划阶段，尚未执行） | 计划归档至 `docs/test/evidence/M1/M1-5C-r1/`；失败时保留原始命令输出/截图并登记 Bug 或差异，修复重跑后补证归档 |
| 多次实例化无规则污染且模块依赖单向 | 必验（L1 技术） | 先用 `tables=false, strikethrough=false` 实例转换，再用默认实例转换同一 HTML；`rg` 扫描 `core/turndown/` import 路径 | 后一次转换不受前一次关闭开关影响（输出完整表格和双波浪删除线）；`core/turndown/` 无 `pipeline`、`export` 或 `react` import | Agent（Vitest + 静态扫描脚本） | 未验证（步骤 4 计划阶段，尚未执行） | 计划归档至 `docs/test/evidence/M1/M1-5C-r1/`；失败时保留原始命令输出/截图并登记 Bug 或差异，修复重跑后补证归档 |

- **验证步骤**：本任务测试环境默认 `node`（Turndown 自带浏览器/Node 根节点处理，输入字符串 HTML）或在需要 `window` 时用 jsdom 测试环境，不修改生产包依赖。
- **质量门控**：`tsc --noEmit`、`eslint .`、`vitest run` 全部 exit 0。
- **验收标准**：
  - `createTurndownService` 每次新建隔离实例且装配顺序与 tech-arch 5.2 完全一致。
  - 删除线输出双波浪 `~~`、表格单层转义不重复转义已转义竖线、复杂表保留 HTML 且与管道规则互斥、`tables=false` 不输出任何表格。
  - P0-4 用例 1/3/5/6 及 I2 互斥测试全部通过，断言使用正则匹配 GFM 任务项而非死字符串。
- **基线证据**：无（非重构任务；前置需求与架构基线为已验收 PRD v0.7 与 `M1-3-r2` 技术架构 v1.1）
- **证据落点**：计划统一归档至工作区持久目录 `docs/test/evidence/M1/M1-5C-r1/`（未被 `.gitignore` 忽略，本地持久保留；任务执行后回填实际存在的报告、日志与截图链接，不将长期证据只放在 `%TEMP%` 或 `.artifacts/`）

### 待验证线索

- 2026-12-24 待验证线索：`linkStyle: 'referenced'` 与自定义规则返回块级 `\n\n` 组合时引用链接定义 `[1]: url` 是否会被插入到 HTML `<table>` 内部中间；验证方式：补充 `linkStyle=referenced` + 含链接复杂表组合单测，若发生则调整自定义块输出空白边界。

### 风险与恢复

- **风险**：`addRule` 的 unshift 优先级导致 `w2mTableCell` 与复杂表 HTML 规则同时命中子单元格产生双重输出；必须严格保持 tech-arch 5.2 的 `closest('table')` 互斥 filter。
- **兼容性**：无
- **回滚/恢复**：删除 `core/turndown/` 目录下本任务文件（不影响其他模块，调用方 T-017 尚未接入）。

<a id="t-016"></a>
## 出处块 `metadata` 精准替换与图片 token 词法映射 `images` 模块

任务 ID：T-016

### 目标与边界

#### 目标
保证文首出处信息真实可切换且不冲手改，图片地址只改真正的 Markdown 图片节点且仅 `ready` 写本地路径。

#### 范围内
- `metadata/sourceMeta.ts`：`extractSourceMeta` 从输入元数据素材（title、baseUrl/来源 URL、Step 2 前提取的 `author`/`published` 声明、本地导出日期 `YYYY-MM-DD`）构造 `SourceMeta`，`author`/`published` 无真实声明一律省略不编造
- `metadata/frontmatter.ts`：`buildMetadataBlock(meta, style)`（`frontmatter` 用 `yaml` 库序列化/双引号安全转义非空 `title`/`source`/`author`/`published`/`created`，首尾 `---` 加空行；`quote` 输出 `> 原文：[标题](url) ｜ 抓取日期：YYYY-MM-DD` 或 URL 无效时 `> 标题：... ｜ 抓取日期：...` 绝不输出空链接 `[]()`；`none` 返回空串）；`stripFrontmatter(markdown)` 严格按 tech-arch 5.4 规则（`---\n` 开头、单独 `---` 或 `...` 结束行、`yaml.parse` 为非数组普通对象才剥离，否则返回 `{ body: markdown, data: null }` 不误剥正文分隔线）；`replaceMetadataBlock(currentMarkdown, oldLength, newBlock)` 只替换 `[0, oldLength)` 区间（`currentMarkdown.slice(oldLength)` 原样拼接）返回 `{ markdown, metadataLength: newBlock.length }`
- `images/markdownTokens.ts`：`replaceImageTargets(markdown, resolve)` 手写词法状态机——跳过围栏代码块（三反引号或更长反引号/波浪围栏整块跳过）与行内代码（单反引号或匹配长度反引号 span），仅匹配真正的 `![alt](target)` 图片语法（处理 alt 内转义括号与 title 可选部分）并对每个图片 target 调用 `resolve(target, alt)`：返回非空字符串则替换目标地址、返回 `null` 保持原目标不变；`collectMarkdownImages(markdown)` 只收集非代码块图片目标
- `images/assetMap.ts`：按规范化图片 key（远程规范化 URL 保留 query、内嵌 `resourceId` 或 data 内容哈希）去重生成/维护 `ImageAsset`（`imageId` 稳定唯一）；收集去重项超过 200 时只取前 200 个可提交项，其余标记保留在线并产出 `IMAGE_CANDIDATES_TRUNCATED` 警告数据；`mergeImageResults(assets, batch)` 仅对 `status === 'ready'` 且有 `fileName`/`localPath` 的项写入 `localPath`（`images/<安全文件名>`）与 `previewUrl`，失败项保持原状态/在线链接不写不存在本地路径
- 图片地址映射辅助函数：给定 `markdown` 与 `ImageAsset[]`、`imageMode`（`online`/`local`），构造 `resolve` 回调把图片目标在 `images/...` 与 `originalUrl`/`sourceRef` 可显示地址间双向无损转换（跳过未 `ready` 项保持原在线/内嵌引用）

#### 范围外
- 不直接发 `fetch` 调后端图片接口（网络调用归 `state/sessionController`）
- 不用全文裸 `String.replace` 替换图片 URL（防代码示例被误改）
- 不在 `stripFrontmatter` 中把正文以 `---` 分隔线开头的普通 Markdown 误剥成属性（必须经 YAML 键值对象验证）

#### 不变项（重构任务必填）
- 无（非重构任务）

### 技术方案

#### 影响位置
- **页面/组件/状态**：无
- **服务端路由/服务/API**：消费 `api-contract.md` 的 `ImageBatchResponse`/`ImageItemResult` 类型（只读消费不请求）
- **数据模型/迁移/存储**：`SourceMeta`、出处块字符串与 `metadataLength` 整数边界、`ImageAsset[]` 映射表（纯内存）

#### 模块协作（新增模块或跨模块时按需填写）

`runPipeline` 元数据素材 → `buildMetadataBlock` 生成文首块拼到正文前；`sessionReducer`（T-019）在 `metadataStyleChanged` 时调 `replaceMetadataBlock` 不重转正文；`sessionController` 图片批次返回 → `mergeImageResults` → reducer 调 `replaceImageTargets` 原子更新 `markdown`。

#### 实现说明

- YAML 转义禁止手写拼字符串加引号：用 `yaml` 包的 `stringify`/`Scalar`（设置 `defaultStringType: 'QUOTE_DOUBLE'` 或等价双引号配置，纯对象值序列化）确保中文、冒号、引号、换行不会破坏 YAML 语法；`source` 仅在合法 `http(s)` URL 时写入，`created` 取 `new Date().toLocaleDateString('sv-SE')`（本地 `YYYY-MM-DD` 格式，注意不受系统时区偏移为 UTC 昨日影响）或显式本地年月日拼接。
- `replaceMetadataBlock` 的 `oldLength` 上限保护：`Math.min(Math.max(0, oldLength), currentMarkdown.length)`，绝不触碰 `[oldLength, ...)` 的任何字符（含用户手改标点和空格），满足 P0-7 用例 8。
- 图片词法状态机对行内代码反引号串精确配对（用双反引号定界且内部含单反引号的代码片段，其内部单反引号不应提前闭合定界符），围栏代码块识别行首最多 3 空格 + ≥3 个连续反引号或 `~` 到对应闭合围栏；`images/a.png` 若出现在普通正文非图片语法（如反引号外纯文本）也不被 `replaceImageTargets` 改动。
- 图片 URL 规范化去重键：绝对 URL 用 `new URL(raw, baseUrl).href`（保留 query 参数不剥离防盗链 `wx_fmt` 等参数），无法绝对化的保留原字符串作 key；`localPath` 统一正斜杠 `/`，文件名直接采用后端返回的安全 `fileName`（前端不自造远端文件名）。
- 失败图片移除辅助函数 `removeFailedImageTargets(markdown, failedKeys, assets)` 也走同一词法扫描器：只把用户显式确认移除的失败图片整个 `![alt](target)` 语法移除（返回新字符串与移除数），不触碰其他文字。

#### 权威文档引用
- **API 契约**：[api-contract.md](../../../tech/api-contract.md) 5.5 节（图片逐项 `fileName`/`status`/`localPath` 与 `summary` 恒等式）与数据字典（`SourceMeta`、`ImageAsset`、`ImageAsset.status`）
- **技术架构**：[tech-arch.md](../../../tech/tech-arch.md) 5.4 节 `stripFrontmatter` 规则、6.1 节图片地址模型与词法替换、2.3 节公开契约签名
- **环境事实**：[dev-info.md](../../../info/dev/dev-info.md) 2.2 节（`yaml@2.9.1`）、12 节（`created` 本地日期口径）
- **项目规则**：[project-rules.md](../../../rules/project-rules.md) 2、3 节（`metadataStyle` 三档、出处精准替换不动手改、图片 token 替换仅 `ready` 写本地路径）

### 实施步骤

1. 实现 `sourceMeta.ts` 与 `frontmatter.ts`（`buildMetadataBlock`、`stripFrontmatter`、`replaceMetadataBlock`），编写 Frontmatter/quote/none 序列化与解析往返测试。
2. 实现 `markdownTokens.ts` 词法状态机（围栏代码块、行内代码、图片节点扫描）与 `assetMap.ts`（`collect`/`mergeImageResults`/双向映射/超 200 截取警告/失败项显式移除辅助）。
3. 编写 Vitest 覆盖 P0-7 用例 7（无 author/published 声明时 frontmatter 不含这两个键、`quote` 真实 URL 与日期、`none` 直接正文、无 BOM LF 由字符串保证无 `\r`）、用例 8（手改正文两句后切 `metadataStyle` 只改文首、正文手改逐字保留）、用例 10（代码块内含 `![](https://example.com/a.png)` 示例字符串在模式切换与替换时原样不动，正文图片正常切换）、P0-9 用例 3（5 处同 URL 去重共用一个 localPath、2 个同名不同 URL 各自不同文件名）、用例 8（local 切 online 只改图片 token、手改非图片文字逐字不变）与 `stripFrontmatter` 不误剥正文 `---` 分隔线测试。

### 技术输入与交付

- **输入产物**：T-008 类型与 `zod` 模型；`yaml` 依赖（T-007）；`tech-arch.md` 5.4/6.1 规则
- **历史关联**：无（首轮开发，无既有旧版本功能或历史返工任务）
- **输出产物**：`web/src/core/metadata/sourceMeta.ts`、`web/src/core/metadata/frontmatter.ts`、`web/src/core/metadata/frontmatter.test.ts`、`web/src/core/images/markdownTokens.ts`、`web/src/core/images/assetMap.ts`、`web/src/core/images/images.test.ts`（计划路径以代码格式列出，待本任务执行时创建）
- **对接阶段**：T-017（engine/render）、T-018（export）、T-019（reducer/controller）

### 验证与验收

> 实现前列计划，执行后补实际结果。验证按 [project-rules.md](../../../rules/project-rules.md) 与 [tech-arch.md](../../../tech/tech-arch.md) 的分层工具矩阵执行，必验项与阶段反馈按 `22-stage-gates.md` 验收分工区分。

| 验收内容与依据 | 必验或阶段反馈 | 前置条件与验证步骤 | 预期结果 | 工具或确认人 | 实际结果与判定 | 证据或补证动作 |
|---|---|---|---|---|---|---|
| 出处块三档生成/剥离与 `[0, metadataLength)` 精准替换不动手改（P0-7 用例 7、8、P0-5 用例 16 前置） | 必验（L1 技术） | 运行 `frontmatter.test.ts`：构造含冒号引号中文标题与多行 URL 生成 Frontmatter 经 `yaml.parse` 回读，正文手动改两句后 `replaceMetadataBlock` 切换 quote/none 比对后缀；输入 `---\n---\n正文` 非键值测试 `stripFrontmatter` | YAML 回读键值无损坏且无编造 `author`/`published`；后缀 `currentMarkdown.slice(oldLength)` 与新输出后缀逐字节相等；非对象分隔线不误剥 | Agent（Vitest） | 未验证（步骤 4 计划阶段，尚未执行） | 计划归档至 `docs/test/evidence/M1/M1-5C-r1/`；失败时保留原始命令输出/截图并登记 Bug 或差异，修复重跑后补证归档 |
| 图片 token 替换跳过代码块、仅 `ready` 写本地路径并双向无损切换（P0-7 用例 10、P0-9 用例 3/8） | 必验（L1 技术） | 构造含围栏代码块（内含 `![](https://example.com/a.png)`）、行内代码 `![x](images/a.png)`、5 处重复 URL、2 个同名不同 URL、失败与未 ready 图片的 Markdown，执行 `mergeImageResults` 与双向模式映射 | 代码块与行内代码内字符串逐字不变；仅 `status='ready'` 图片变 `images/...`，pending/failed 保持原在线链接；重复 URL 共用同一 `localPath`；手改正文逐字保留 | Agent（Vitest） | 未验证（步骤 4 计划阶段，尚未执行） | 计划归档至 `docs/test/evidence/M1/M1-5C-r1/`；失败时保留原始命令输出/截图并登记 Bug 或差异，修复重跑后补证归档 |
| 超过 200 张图片截取前 200 并给出保留提示数据 | 必验（L1 技术） | 输入 205 个不同 URL 图片生成去重映射与提交列表 | 去重总数 205，建议提交列表长度恰 200，并产出 `IMAGE_CANDIDATES_TRUNCATED` 警告数据说明其余 5 张保留在线 | Agent（Vitest） | 未验证（步骤 4 计划阶段，尚未执行） | 计划归档至 `docs/test/evidence/M1/M1-5C-r1/`；失败时保留原始命令输出/截图并登记 Bug 或差异，修复重跑后补证归档 |

- **验证步骤**：纯 TS 模块测试默认在 `node` 环境运行，不依赖 DOM 或后端服务。
- **质量门控**：`tsc --noEmit`、`eslint .`、`vitest run` 全部 exit 0。
- **验收标准**：
  - `metadata` 只序列化真实非空元数据，YAML 可安全解析，`replaceMetadataBlock` 绝不修改 `[oldLength, ...)` 区间字符。
  - `stripFrontmatter` 只在文首合法 YAML 键值对象时剥离，不误伤以 `---` 分隔线开头的正文。
  - `images` 词法替换对代码块/行内代码零误伤、仅 `ready` 写 `localPath`、URL 去重与 200 张上限逻辑全部通过测试。
- **基线证据**：无（非重构任务；前置需求与架构基线为已验收 PRD v0.7 与 `M1-3-r2` 技术架构 v1.1）
- **证据落点**：计划统一归档至工作区持久目录 `docs/test/evidence/M1/M1-5C-r1/`（未被 `.gitignore` 忽略，本地持久保留；任务执行后回填实际存在的报告、日志与截图链接，不将长期证据只放在 `%TEMP%` 或 `.artifacts/`）

### 待验证线索

- 2026-12-24 待验证线索：含未闭合方括号或嵌套括号 alt 文本的畸形 Markdown 图片语法在自写词法状态机中的边界行为；验证方式：补充畸形输入 fuzz 用例（随机截断括号串）断言函数不抛异常且不产生死循环。

### 风险与恢复

- **风险**：手写正则匹配图片语法遇到嵌套 `]` 或 URL 内括号时误吞后续文本；必须用带状态游标的词法扫描而非单条贪婪正则。
- **兼容性**：无
- **回滚/恢复**：删除 `core/metadata/` 与 `core/images/` 本任务新建文件（T-017/T-018/T-019 接入前回退无级联影响）。

<a id="t-017"></a>
## Markdown 消毒渲染 `render`、沙箱/预览构造与转换门面 `core/engine`

任务 ID：T-017

### 目标与边界

#### 目标
提供安全的 Markdown→HTML 渲染（无脚本、剥 Frontmatter、任务列表只读框、准确标题计数）、防自导航预览 srcdoc 与端到端本地转换门面。

#### 范围内
- `core/render/taskListRule.ts`：`markdown-it` core ruler（在 `inline` 后执行）：遍历列表项内容开头 `inline` token children，将匹配 `/^\[[ xX]\]\s+/` 的文本片段替换为 `html_inline` token `<input type="checkbox" disabled>`（`[x]`/`[X]` 加 ` checked`），不引入第三方插件
- `core/render/markdownRenderer.ts`：`renderMarkdownToSafeHtml(markdown, opts)`——先 `stripFrontmatter`（或由调用方传入正文切片时内部仍做一次 `stripFrontmatter` 兜底），用 `MarkdownIt({ html: true, linkify: true, breaks: false })` + 自研任务列表 rule 渲染；**消毒前预清洗**：用 `DOMParser` 解析渲染结果移除所有 `type` 非 `checkbox` 的 `<input>` 并序列化回字符串；再交 DOMPurify（jsdom 测试环境用 `createDOMPurify(window)` 实例）配置 `{ USE_PROFILES: { html: true }, FORBID_TAGS: ['style','form','button','textarea','select','object','embed','script','iframe'], FORBID_ATTR: ['srcdoc'], ADD_DATA_URI_TAGS: ['img'] }`；`uponSanitizeElement` hook 仅对保留的 `<input>` 强制 `type=checkbox`、`disabled` 并移除 `form` 属性（绝不调用 `removeChild`）；`afterSanitizeAttributes` 对 `<a>` 去 `javascript:`/`vbscript:`/`data:text/html` href 并加 `rel="noopener noreferrer nofollow"`；图片 `src` 在渲染前或安全回调 `resolveImagePreview(target)` 中把 `images/...` 映射为受控 `previewUrl` 再消毒（保留 http(s) 与安全位图 `data:image/...`）
- 渲染统计与属性数据：返回 `{ html, headings, tables, codeBlocks, images, textChars, frontmatterData }`（或 `{ ...stats, html, frontmatterData }` 符合 tech-arch 2.3 字段名 `headings`/`tables`/`codeBlocks`/`images`/`textChars` 并附 `frontmatterData` 供 UI 属性条展示）——在消毒后 HTML 上用 `DOMParser` 统计 `<h1>`–`<h6>`、`<table>`、`<pre>`、`<img>` 与正文去空白字数，保证 `headings` 不含 Frontmatter
- 内置排版 CSS 常量 `W2M_PREVIEW_CSS` 与 `W2M_HTML_CSS_VERSION`（供右栏预览 iframe srcdoc 与 T-018 单 HTML 导出共用同一套样式字符串）
- `core/render/previewDoc.ts`：`buildPreviewSrcdoc(sourceHtml, opts)` 严格按 tech-arch 7.1 顺序用 DOM API 构造（删全部 `meta[http-equiv]`/`<script>`/`on*`/`srcdoc` 属性 → `<head>` 首位 `insertBefore` 插 CSP meta `script-src 'none'; object-src 'none'` → 第 2 位插合法 http(s) `<base href>`（若有）→ 包内资源 `refs` 匹配替换 `src`/`href`/`data-src` 为 `previewUrl` 绝对同源地址 → 遍历全部 `<a>` 把 `href` 存 `data-preview-href` 与 `title` 后 `removeAttribute('href')`/`target`/`ping`/`download` → 附加 `a[data-preview-href]` 样式 → 返回 `<!DOCTYPE html>` + `outerHTML`）
- `resolvePreviewSandbox(opts)`：按沙箱矩阵返回 `sandbox` 字符串与 `key` 字符串（输入含 `pointSelectActive`、`onlyInScope`、`markRemoved`、`leftView`、`docId`、`srcHash`/`modeEpoch` 等，返回结构如 `{ sandbox, iframeKey, readableByParent }`），末尾断言永不包含 `allow-scripts` 且绝不与 `allow-same-origin` 危险并存
- `core/engine.ts`：`convertSourceDocument(source, settings, imageAssets, deps)`——调 `runPipeline` → `convertHtmlToMarkdown(convertedSourceHtml, settings)` → `buildMetadataBlock(sourceMeta, settings.metadataStyle)` 拼接文首得到当前 `markdown`（同时记录 `metadataLength`）与 `rawMarkdown` → 若 `imageMode` 为 local 立即在当前图片映射上做一次 token 同步 → 调 `renderMarkdownToSafeHtml`（剥离 Frontmatter）获取 Markdown 段结构统计组装 `ConversionResult`（含三段漏斗 `original`/`source`/`markdown` 计数与差额归因基础、`removedRegions`、`isDirty: false`、`warnings`、耗时）

#### 范围外
- 主页面 React 组件内绝不使用 `dangerouslySetInnerHTML`（本模块只产出 HTML 字符串供 `<iframe srcdoc>` 和 Blob 导出）
- 不在 DOMPurify hook 内调用 `parentNode.removeChild`（S4 红线）
- `buildPreviewSrcdoc` 输出的预览 HTML 绝不回传给 Turndown 或 Step 0（预览专用副本，防去 `href` 后链接丢失——架构红线！）

#### 不变项（重构任务必填）
- 无（非重构任务）

### 技术方案

#### 影响位置
- **页面/组件/状态**：无 React 组件（产出字符串供 T-021 iframe `srcdoc` 绑定）
- **服务端路由/服务/API**：`renderMarkdownToSafeHtml` 的 `resolveImagePreview` 回调由调用方注入映射，不直接请求接口
- **数据模型/迁移/存储**：返回消毒 HTML 字符串、统计数字与 `ConversionResult` 结构

#### 模块协作（新增模块或跨模块时按需填写）

`runPipeline`（T-014）+ `convertHtmlToMarkdown`（T-015）+ `metadata`/`images`（T-016）→ `core/engine.ts` 一次生成自洽 `ConversionResult` → T-019 `sessionReducer` 保存 → T-021 左栏/右栏 `<iframe>` 渲染 `srcdoc`。

#### 实现说明

- 右栏渲染预览文档构造辅助 `buildRightPreviewSrcdoc(rendered: { html, frontmatterData }, css)`（可放 `previewDoc.ts` 或独立函数）：在沙箱 `sandbox=""` iframe 内构造完整 HTML（`<head>` 首位插同一 CSP meta `script-src 'none'; object-src 'none'`，内联 `<style>` 引 `W2M_PREVIEW_CSS`；若 `frontmatterData` 非空，在最上方用 DOM API 生成 `<details><summary>文档属性：...</summary><dl>...</dl></details>`，所有文本节点用 `textContent` 赋值，标签仅用 `details`/`summary`/`dl`/`dt`/`dd`，绝不用 `<h1>`～`<h6>`；正文容器放消毒后的 `rendered.html`）。
- 注意 DOMPurify 默认会保留 `data-*` 属性（除非禁止），`FORBID_ATTR` 明确禁 `srcdoc` 与事件属性（DOMPurify 默认已禁 `on*`）；测试断言最终 `html` 字符串中无 `<script`、无 ` onerror=`/`onclick=`、无 `<style` 标签（样式只在外层模板 `<head>` 内联）。
- `renderMarkdownToSafeHtml` 在 Node/jsdom 测试环境检测全局 `DOMPurify`/`window`：用 `import DOMPurify from 'dompurify'` 默认工厂——若 `typeof window !== 'undefined'` 浏览器/ jsdom 环境直接使用其 sanitize，否则用 `createDOMPurify` 绑定 jsdom window（Vitest 配置 jsdom 测试环境即可直接使用浏览器分支，与生产完全一致）。
- 图片预览替换顺序：先把 `markdown`（剥离 Frontmatter 后正文）通过 `replaceImageTargets` 用 `resolveImagePreview` 把 `images/...` 映射成受控 `previewUrl`（注意这一步只发生在渲染副本字符串，不改 `ConversionResult.markdown` 原文！），再交 `markdown-it` 解析并消毒；这样渲染预览里图片显示正常而源码仍是 `images/...`（P0-9 用例 8）。
- `resolvePreviewSandbox` 沙箱真值：当 `pointSelectActive` 为真（此时左栏强制展示完整原网页）或（`!onlyInScope && markRemoved && leftView === 'preview'`）时返回 `sandbox: "allow-same-origin"`、key 前缀 `sandbox-dom-`、`readableByParent: true`；否则返回 `sandbox: ""`、key 前缀 `sandbox-isolated-`、`readableByParent: false`（注意：`leftView === 'source'` 时根本不渲染预览 iframe，由 `LeftPanel` 条件渲染处理，`resolvePreviewSandbox` 仍给出纯函数确定结果供测试）。
- `ConversionResult.markdown` 中的 `images/...` 保持干净相对路径；三段漏斗 `markdown` 段计数用剥离 Frontmatter 后渲染 HTML 统计（图片数按渲染前 `![...]` 目标或渲染后 `<img>` 数一致口径，与 PRD P0-6 用例 7 `原始 20 → 转换源 8 → Markdown 8` 对齐）。

#### 权威文档引用
- **API 契约**：[api-contract.md](../../../tech/api-contract.md) 数据字典（`ConversionResult`、`EmbeddedResource`、`QualityWarning`）
- **技术架构**：[tech-arch.md](../../../tech/tech-arch.md) 5.4 节渲染管线精确步骤、7.1 节沙箱矩阵与 `srcdoc` 构造顺序、2.3 节 `render`/`engine` 签名
- **环境事实**：[dev-info.md](../../../info/dev/dev-info.md) 2.2 节（`markdown-it@15.2.0`、`dompurify@3.5.2` 不装 `@types/dompurify`）
- **项目规则**：[project-rules.md](../../../rules/project-rules.md) 3、4 节（Frontmatter 剥离渲染、主页面禁 `dangerouslySetInnerHTML`、预览去 `href`、沙箱红线）

### 实施步骤

1. 实现 `taskListRule.ts` 与 `W2M_PREVIEW_CSS` 常量，编写 `markdownRenderer.ts`（预删非 checkbox input → DOMPurify 配置与两个 hook → 图片预览映射回调 → 消毒后 DOM 统计）。
2. 编写 `previewDoc.ts` 的 `buildPreviewSrcdoc`（严格 DOM API 顺序构造与去 `href`）、`resolvePreviewSandbox` 与右栏预览 `srcdoc` 包装函数。
3. 编写 `core/engine.ts` 串接 `runPipeline`、`convertHtmlToMarkdown`、`metadata`、`images` 与 `renderMarkdownToSafeHtml` 产出 `ConversionResult`（纯 TS 不碰 React/`localStorage`/`fetch`）。
4. 编写 Vitest 覆盖：P0-5 用例 16（`metadataStyle='frontmatter'` 默认下渲染预览与单 HTML 正文均无 `<h2>title:` 无元数据横线泄漏、`<h1>` 正常且 `headings` 与实际一致，返回 `markdown` 保留完整 YAML Frontmatter；若生成属性条 HTML 检查不含 h1–h6）；P0-6 用例 4 前半（Markdown 含 `<img onerror=...>`、`<script>alert(1)</script>`、`<a href="javascript:...">` 渲染后无 script/on*、jsdom 加载不执行全局污染）；P0-9 预览映射（Markdown 为 `images/x.png` 且传入 `resolveImagePreview` 时返回 HTML 中 `img src` 为预览地址而原输入 `markdown` 字符串未变）；`resolvePreviewSandbox` 全部输入组合无 `allow-scripts`；`buildPreviewSrcdoc` 断言 CSP meta 为 `<head>` 第一个子元素、原 `meta[http-equiv]` 被清、无任何 `a[href]` 且 `data-preview-href` 保留原值、包内 `refs` 图片被替换为 `previewUrl`。
5. 在真实 Chrome 隔离上下文把 `buildPreviewSrcdoc` 输出放入 `<iframe sandbox="">` 并用键盘 `Tab`/`Enter` 尝试激活链接，验证 iframe `load` 次数恒为 1、`contentDocument === null` 无异常、`window` 无注入全局变量。

### 技术输入与交付

- **输入产物**：T-014 `runPipeline`、T-015 `convertHtmlToMarkdown`、T-016 `metadata`/`images` 均已完成
- **历史关联**：无（首轮开发，无既有旧版本功能或历史返工任务）
- **输出产物**：`web/src/core/render/taskListRule.ts`、`web/src/core/render/markdownRenderer.ts`、`web/src/core/render/previewStyles.ts`、`web/src/core/render/previewDoc.ts`、`web/src/core/render/index.ts`、`web/src/core/engine.ts`、`web/src/core/render/render.test.ts`、`web/src/core/engine.test.ts`（计划路径以代码格式列出，待本任务执行时创建）
- **对接阶段**：T-018（导出 HTML 复用渲染与 CSS）、T-019（reducer 调 engine）、T-021（左右预览 iframe）

### 验证与验收

> 实现前列计划，执行后补实际结果。验证按 [project-rules.md](../../../rules/project-rules.md) 与 [tech-arch.md](../../../tech/tech-arch.md) 的分层工具矩阵执行，必验项与阶段反馈按 `22-stage-gates.md` 验收分工区分。

| 验收内容与依据 | 必验或阶段反馈 | 前置条件与验证步骤 | 预期结果 | 工具或确认人 | 实际结果与判定 | 证据或补证动作 |
|---|---|---|---|---|---|---|
| Frontmatter 剥离、任务列表 checkbox 渲染与标题计数准确（P0-5 用例 16） | 必验（L1 技术） | 运行 `render.test.ts` 与 `engine.test.ts`：默认 `metadataStyle='frontmatter'` 标题为“正文大标题”的文档经 `convertSourceDocument` 与 `renderMarkdownToSafeHtml` 检查 HTML、`frontmatterData` 与标题数 | 渲染 HTML 正文无 `<h2>title:` 文本、无 Frontmatter 产生的 `<hr>` 泄漏，正文 `<h1>正文大标题</h1>` 存在且 `headings` 等于正文实际标题数；原始 `markdown` 仍含完整合法 Frontmatter；任务列表项渲染为 `disabled` checkbox 且 checked 状态正确 | Agent（Vitest） | 未验证（步骤 4 计划阶段，尚未执行） | 计划归档至 `docs/test/evidence/M1/M1-5C-r1/`；失败时保留原始命令输出/截图并登记 Bug 或差异，修复重跑后补证归档 |
| XSS 消毒与非 checkbox 预删可靠，hook 不破坏 DOM 遍历（P0-6 用例 4 渲染侧） | 必验（L1 技术） | 输入含 `<script>`、`<img onerror="window.__xss=1">`、`<a href="javascript:alert(1)">`、`data:text/html` 链接、多个混合 `<input type=text>` 与 checkbox 的 Markdown 渲染并挂载测试容器 | 输出无 `<script>`、无任何 `on*` 属性、无危险协议 `href`；非 checkbox `<input>` 为 0 个；checkbox `<input>` 全部 `type=checkbox` 且 `disabled`；挂载 jsdom 容器后 `window.__xss` 为 `undefined` | Agent（Vitest + DOM 挂载断言） | 未验证（步骤 4 计划阶段，尚未执行） | 计划归档至 `docs/test/evidence/M1/M1-5C-r1/`；失败时保留原始命令输出/截图并登记 Bug 或差异，修复重跑后补证归档 |
| 左栏预览 srcdoc 结构层去 `href`、CSP 首位与沙箱矩阵红线（P0-6 用例 4/5/6、P0-10 安全约束） | 必验（L1 技术） | ① Vitest 断言 `buildPreviewSrcdoc` 序列化结果无 `a[href]`、CSP meta 居 `<head>` 首位、`key`/`sandbox` 全组合无 `allow-scripts`；② 真实 Chrome 隔离上下文挂载 `sandbox=""` 预览并发送真实键盘 `Tab`/`Enter` | 所有 `<a>` 均无 `href`/`target`/`ping`/`download` 且有 `data-preview-href`；真实 Chrome 键盘激活后 iframe `load` 次数保持 1（无自导航）、`contentDocument` 为 `null` 且访问代码不抛错、`window.__xss` 未定义 | Agent（Vitest + Chrome DevTools MCP `press_key`） | 未验证（步骤 4 计划阶段，尚未执行） | 计划归档至 `docs/test/evidence/M1/M1-5C-r1/`；失败时保留原始命令输出/截图并登记 Bug 或差异，修复重跑后补证归档 |
| `core/engine` 端到端一次生成自洽 `ConversionResult`（P0-6 用例 7 数据基础） | 必验（L2 功能） | 用 20 图含导航侧栏噪音 HTML 在 Chrome 或 jsdom（注入 `domHost`/`styleProbe` 替身）跑 `convertSourceDocument`，核对 `convertedSourceHtml` 同源图片计数（8）与 Markdown 图片计数（8） | `ConversionResult` 包含 `rawMarkdown`、带出处 `markdown`、`metadataLength`、`isDirty=false`、三段漏斗计数（原始/转换源/Markdown 图片数为 20/8/8）与 `removedRegions` | Agent（Vitest） | 未验证（步骤 4 计划阶段，尚未执行） | 计划归档至 `docs/test/evidence/M1/M1-5C-r1/`；失败时保留原始命令输出/截图并登记 Bug 或差异，修复重跑后补证归档 |

- **验证步骤**：沙箱键盘激活测试必须在 Chrome DevTools MCP `isolatedContext` 中用真实 `press_key` 发送（不能只在页面 JS 里合成不可信 KeyboardEvent 冒充用户激活，M1-3-r2 已用真实 `press_key` 验证方法）。
- **质量门控**：`tsc --noEmit`、`eslint .`（含主页面禁 `dangerouslySetInnerHTML` 规则）、`vitest run` 全部 exit 0；Chrome 隔离测试断言通过。
- **验收标准**：
  - `renderMarkdownToSafeHtml` 剥离 Frontmatter 并输出非标题属性数据，消毒后无脚本/事件属性/非 checkbox input，hook 内无 `removeChild`。
  - `buildPreviewSrcdoc` 经 DOM 解析检查 CSP meta 在 `<head>` 首位、零 `a[href]`，在真实 Chrome `sandbox=""` 下键盘激活零自导航。
  - `resolvePreviewSandbox` 全组合符合已确认沙箱矩阵；`convertSourceDocument` 一次返回自洽 `ConversionResult` 且不改写原始输入。
- **基线证据**：无（非重构任务；前置需求与架构基线为已验收 PRD v0.7 与 `M1-3-r2` 技术架构 v1.1）
- **证据落点**：计划统一归档至工作区持久目录 `docs/test/evidence/M1/M1-5C-r1/`（未被 `.gitignore` 忽略，本地持久保留；任务执行后回填实际存在的报告、日志与截图链接，不将长期证据只放在 `%TEMP%` 或 `.artifacts/`）

### 待验证线索

- 2026-12-24 待验证线索：DOMPurify 3.5.2 的 `USE_PROFILES: { html: true }` 与 `FORBID_TAGS` 同时使用 `<style>` 时，`html` profile 默认是否允许 `style` 属性（内联样式保留 vs 去除）对回退 HTML `<table>` 的显示影响；验证方式：实测消毒后 HTML 是否保留安全内联样式且绝无脚本事件，确保复杂表可读且不执行代码。

### 风险与恢复

- **风险**：在 `renderMarkdownToSafeHtml` 里把 `resolveImagePreview` 映射直接作用到外部传入的 `markdown` 引用或把预览 HTML 误用于导出 `.md`，会污染导出文本；必须只在渲染副本字符串上替换。
- **兼容性**：无
- **回滚/恢复**：删除 `core/render/` 与 `core/engine.ts` 及对应测试文件（在下游接入前回退无副作用）。

<a id="t-018"></a>
## 导出器 `core/export`（存活终检/ZIP/单 HTML/目录直写/下载）与白名单偏好 `prefs`

任务 ID：T-018

### 目标与边界

#### 目标
保证所有导出通道零 `images/` 死链、UTF-8 无 BOM LF、无脚本且样式与预览一致，并安全持久化参数偏好。

#### 范围内
- `fileName.ts`：`sanitizeFileBaseName(raw)` 去除 Windows 非法字符（反斜杠、斜杠、冒号、星号、问号、双引号、尖括号、竖线）与控制字符、去首尾空格和点、截断至 80 字符、结果为空回退 `web2md-export`
- `liveness.ts`：导出前对最终 Markdown（当前右栏生效文本）中的 `![...](images/...)` 图片节点执行存活终检（注入 `io.fetchResourceBytes(asset)` 与 `io.downloadImageItems(...)` 回调，纯函数不直接写网络）：① 实际调 API-5 拉取字节验证非空（绝不因内存 `status=ready` 跳过网络校验）；② 拉取失败/过期则按该 `ImageAsset.originalUrl` 调 API-4 重下一次（仅当 `originalUrl` 为合法 http(s)）；③ 重下仍失败则在**导出副本 Markdown** 中把该图片地址回退为 `originalUrl`（无可用 `originalUrl` 时移除该失效本地引用避免死链），返回新 bundle Markdown 与回退数量、已就绪本地图片字节映射；绝不修改编辑器原文
- `exportMarkdown.ts`：组装当前 Markdown 规范为 LF（`\r\n`→`\n`、`\r`→`\n`）生成 `text/markdown;charset=utf-8` 的 `Uint8Array`/Blob（不添加 BOM）与 `triggerBlobDownload(blob, fileName)`（`URL.createObjectURL` → `<a download>` 点击 → `setTimeout` 后 `URL.revokeObjectURL` 释放）
- `exportZip.ts`：用 `fflate`（`zipSync`）打包 `<安全标题>.md`（根目录平级）与 `images/<fileName>`（仅终检确认存在且字节非空的文件），返回 `Uint8Array`，压缩内容不含目录穿越路径
- `exportHtml.ts`：`buildStandaloneHtml(bundle, title, inlineImages, io)`——取 bundle Markdown 剥离 Frontmatter 后的正文（`stripFrontmatter`），HTML `<title>` 优先 Frontmatter 非空 `title` 否则 `title`（转义 `&<>`）或来源标题；调 `renderMarkdownToSafeHtml` 消毒渲染，套用 tech-arch 5.4 内联 CSS 模板（与 `W2M_PREVIEW_CSS` 同源排版），生成含 `<!DOCTYPE html>`、`<html lang="zh-CN">`、`<meta charset="utf-8">`、viewport meta 的完整 HTML；图片策略：`local` 模式自动把终检可用且单张 ≤5MB、累计 ≤50MB 的本地图片字节转 `data:image/<mime>;base64,...` 内嵌（超限项回退 `originalUrl`），`online` 模式按 `inlineImages` 参数选保留链接或经 `io.downloadImageItems` 尽力转 Base64（同样受单张 5MB/总 50MB 限制，失败保留原 URL）；**单 HTML 绝不出现 `images/` 相对路径**；输出前用 `DOMParser` 硬断言无 `<script>`、无 `on*` 属性、无 `src="images/`/`href="images/` 残留，返回 `{ html, summary: { inlinedCount, keptOnlineCount } }`
- `folderWrite.ts`：`writeToDirectory(handle, bundle, confirmOverwrite)` 使用 File System Access API 写 `<标题>.md` 与 `images/`（先 `handle.getDirectoryHandle('images', { create: true })` 再 `getFileHandle` + `createWritable` 写入），同名 `.md` 存在时先 `await confirmOverwrite()` 确认覆盖（用户取消不写入）；不支持 `window.showDirectoryPicker` 时提供能力检测函数 `supportsDirectoryPicker()` 返回 `false`
- `core/export/index.ts`：`prepareExportBundle(input, io): Promise<ExportBundle>` 组合存活终检与文件清单；`ExportFormat` 对齐 `markdown`/`markdown-zip`/`markdown-folder`/`html`
- `state/prefs.ts`：`loadPrefs(storage)` 用 `PrefsSchema`（`safeParse`）读取 `web2md:prefs:v1`（解析失败/非对象返回 `{}` 不抛错）；`savePrefs(storage, settings, ui)` 显式挑选白名单字段构造纯对象写入（绝不写入网页 HTML、Markdown、出处内容、`includeSelector`、`pickedExcludeStack`、`customCssSelectors`）

#### 范围外
- 不在导出模块直接改右栏编辑器 `state.markdown`（所有回退只发生在导出副本 bundle 上）
- 不在单 HTML 中嵌入 `<script>`、外部 `<link rel="stylesheet">` 或残留 `images/...` 相对引用
- 不在 `localStorage` 持久化任何正文或文档会话选择器

#### 不变项（重构任务必填）
- 无（非重构任务）

### 技术方案

#### 影响位置
- **页面/组件/状态**：无（导出确认弹窗在 T-020 调用本模块）
- **服务端路由/服务/API**：`ExportIo` 注入 `fetchResourceBytes(resourceId)`（对应 API-5）与 `downloadImageItems(req)`（对应 API-4），5C 单测注入 Mock，步骤 6 绑真实 API
- **数据模型/迁移/存储**：`Uint8Array`/Blob 产物与 `ExportArtifact` 元数据摘要

#### 模块协作（新增模块或跨模块时按需填写）

用户点击导出（T-020）→ 调 `prepareExportBundle`（注入 API-5/API-4 实现）执行存活终检 → 按格式调 `buildOfflineZip` / `buildStandaloneHtml` / `writeToDirectory` 或 Blob 下载 → 提示内嵌 X 张/回退 Y 张摘要。

#### 实现说明

- 单 HTML 本地图片 Base64 编码在浏览器用分块 `btoa`（避免 `String.fromCharCode(...largeUint8Array)` 参数过多栈溢出：每 0x8000 字节分块拼接二进制字符串再 `btoa`），Node 测试环境可用 `Buffer` 分支保证 Vitest 通过。
- `liveness` 终检并发控制：实拉 API-5 可做小并发（如 5 个一组 `Promise.all`）减少多图导出等待，重下失败项调用 API-4 时传 `baseUrl` 作防盗链基准并携带用户当前 `allowPrivate` 显式授权；所有字节入包前断言 `byteLength > 0`。
- ZIP 内文件路径只用 `sanitizeFileBaseName` 清洗后的标题加 `.md` 和固定的 `images/` + 后端安全 `fileName`，确保 ZIP 条目不含 `..`、盘符或前导斜杠（自身产出的包天然安全，独立回读再验证）。
- `prepareExportBundle` 处理“仍有图片 downloading”分支的输入标记（调用方 T-020 弹窗用户选择“等待完成”则不进入导出继续等，选择“按当前已完成部分导出”则 `allowPartial` 传入，未完成项在存活终检后自然保留/回退在线 URL）。
- `prefs.ts` 读取兼容部分字段（如版本升级后旧偏好缺新字段）：用 `PrefsSchema.partial().safeParse(raw)` 或 `.strict()` 仅对已知键做默认值合并——为严格满足“不存非法键”与兼容性平衡，先用 `PrefsSchema.safeParse` 严格校验白名单 schema，失败时逐键过滤仅保留 `PrefsSchema` shape 内的合法键值（丢弃未知键与非法值）再返回 `Partial`，写回时总是完整白名单对象。

#### 权威文档引用
- **API 契约**：[api-contract.md](../../../tech/api-contract.md) 5.5 节（API-4 请求 `sourceType=url` 与 `baseUrl` 参数）与 5.6 节（API-5 读取与 `RESOURCE_EXPIRED`/`RESOURCE_NOT_FOUND`）
- **技术架构**：[tech-arch.md](../../../tech/tech-arch.md) 5.4 节单 HTML 模板、6.2/6.3 节导出规则与各通道硬保证、8.3 节 `localStorage` 白名单
- **环境事实**：[dev-info.md](../../../info/dev/dev-info.md) 2.2 节（`fflate@0.8.4`）
- **项目规则**：[project-rules.md](../../../rules/project-rules.md) 2、3、4 节（单 HTML 含义、UTF-8 无 BOM LF、存活终检零死链、不冲手改、偏好白名单）

### 实施步骤

1. 实现 `fileName.ts`、`exportMarkdown.ts`（LF 规范化、无 BOM Blob 与 ObjectURL 下载回收）。
2. 实现 `liveness.ts` 存活终检与 `prepareExportBundle`（注入 `ExportIo`），写 Mock IO 单测覆盖“实拉成功 / 过期重下成功 / 重下失败副本回退 `originalUrl` / 代码块含 `images/` 文本不动”。
3. 实现 `exportZip.ts`（`fflate`）与 `exportHtml.ts`（模板、Base64 分块编码、内嵌上限与回退、输出前 DOM 安全断言）。
4. 实现 `folderWrite.ts`（能力检测、目录/文件写入、同名覆盖确认回调）与 `state/prefs.ts`（白名单加载/保存与异常 storage 容错）。
5. 编写 Vitest 覆盖 P0-7 用例 1（无 BOM 全 LF 与右栏一致）、用例 2（ZIP 解压后根含 `<标题>.md` 与 `images/` 且每个引用都存在——测试中用 `fflate.unzipSync` 解压核对字节）、用例 3（Mock `FileSystemDirectoryHandle` 验证写入与同名确认取消不覆盖）、用例 4（单 HTML 保留链接内联样式无 script）、用例 5（2 成功 1 失败导单 HTML 2 内嵌 1 保留原链接并给计数）、用例 6（`a/b:c*d?` 清洗合法与自定义名）、用例 9（模拟 2 过期重下成功 + 1 重下失败副本回退，ZIP 内 `.md` 每个 `images/...` 引用都有真实非空文件且原右栏字符串不变）、用例 10（单 HTML 无 `images/` 残留）与 `prefs` 持久化恢复/黑名单键不写入测试。

### 技术输入与交付

- **输入产物**：T-016（metadata/images）、T-017（render 与 `W2M_PREVIEW_CSS`）、`fflate`（T-007）；`ExportIo` 接口定义
- **历史关联**：无（首轮开发，无既有旧版本功能或历史返工任务）
- **输出产物**：`web/src/core/export/fileName.ts`、`web/src/core/export/liveness.ts`、`web/src/core/export/exportMarkdown.ts`、`web/src/core/export/exportZip.ts`、`web/src/core/export/exportHtml.ts`、`web/src/core/export/folderWrite.ts`、`web/src/core/export/index.ts`、`web/src/state/prefs.ts`、`web/src/core/export/export.test.ts`、`web/src/state/prefs.test.ts`（计划路径以代码格式列出，待本任务执行时创建）
- **对接阶段**：T-020（导出确认 UI 调用）、步骤 6（绑定真实 API-5/API-4 网络 IO）、步骤 8（独立解析器回读）

### 验证与验收

> 实现前列计划，执行后补实际结果。验证按 [project-rules.md](../../../rules/project-rules.md) 与 [tech-arch.md](../../../tech/tech-arch.md) 的分层工具矩阵执行，必验项与阶段反馈按 `22-stage-gates.md` 验收分工区分。

| 验收内容与依据 | 必验或阶段反馈 | 前置条件与验证步骤 | 预期结果 | 工具或确认人 | 实际结果与判定 | 证据或补证动作 |
|---|---|---|---|---|---|---|
| `.md` 编码与文件名清洗满足 P0-7 用例 1、6 | 必验（L1 技术） | 生成 `markdown` 产物检查字节头与换行符；对 `a/b:c*d?`、纯空格点号、超 100 字标题与自定义文件名运行 `sanitizeFileBaseName` | 字节不以 `EF BB BF` 开头、全文不含 `\r`；文件名不含 Windows 非法字符、长度 ≤80、空回退 `web2md-export`，扩展名按导出格式正确附加 | Agent（Vitest） | 未验证（步骤 4 计划阶段，尚未执行） | 计划归档至 `docs/test/evidence/M1/M1-5C-r1/`；失败时保留原始命令输出/截图并登记 Bug 或差异，修复重跑后补证归档 |
| 离线 ZIP 图片引用 100% 有真实文件且死链为零（P0-7 用例 2、9 核心） | 必验（L1 技术） | 模拟 2 张 `images/...` 缓存过期重下成功、1 张过期且重下失败，导出 `buildOfflineZip` 后用 `fflate.unzipSync` 在测试内独立解压并用独立正则扫 Markdown `images/` 引用 | 解压根目录含 `<安全标题>.md` 与 `images/`；2 张重下成功文件写入且非空，1 张失败在 ZIP 内 `.md` 已回退为 `originalUrl` 在线链接；所有残留 `images/` 引用在 ZIP 内 100% 存在且字节 >0；原输入编辑器 `markdown` 字符串未被改动 | Agent（Vitest + `fflate` 独立解压） | 未验证（步骤 4 计划阶段，尚未执行） | 计划归档至 `docs/test/evidence/M1/M1-5C-r1/`；失败时保留原始命令输出/截图并登记 Bug 或差异，修复重跑后补证归档 |
| 单 HTML 无脚本/无 `images/` 残留且图片策略符合用例 4、5、10（P0-5 用例 16 导出侧） | 必验（L1 技术） | 分别生成 `online` 保留链接、`online` Base64 内嵌（含 >5MB 图）与 `local`（2 成功 1 失败）单 HTML，用独立 `DOMParser` 解析断言 | 包含完整 doctype/meta/viewport/内联 `<style>` 与 `<main>` 正文，正文无 `<h2>title:`；`querySelector('script')` 为 null、所有元素无 `on*` 属性、无任何 `src` 以 `images/` 开头的 `<img>`；内嵌成功数/保留在线数 `summary` 与实际 `data:` 图片数吻合 | Agent（Vitest + DOMParser 独立断言） | 未验证（步骤 4 计划阶段，尚未执行） | 计划归档至 `docs/test/evidence/M1/M1-5C-r1/`；失败时保留原始命令输出/截图并登记 Bug 或差异，修复重跑后补证归档 |
| 目录直写覆盖确认与白名单偏好隐私（P0-7 用例 3、P0-4 用例 4） | 必验（L1 技术） | Mock `FileSystemDirectoryHandle` 测试同名确认返回 false/true 两路径；用内存 `Storage` mock 写入含正文/选择器的设置对象后检查 `localStorage` 原始字符串键名 | 确认返回 false 时不调用可写流覆写，返回 true 时写入 `.md` 与 `images/`；持久化 JSON 键名仅为白名单参数/界面键，不含 `html`/`markdown`/`customCssSelectors`/`includeSelector` 字样 | Agent（Vitest） | 未验证（步骤 4 计划阶段，尚未执行） | 计划归档至 `docs/test/evidence/M1/M1-5C-r1/`；失败时保留原始命令输出/截图并登记 Bug 或差异，修复重跑后补证归档 |

- **验证步骤**：导出文件写入磁盘做独立解析器回读属步骤 8 必验项（T-038）；本任务在 Vitest 内用 `fflate.unzipSync` 与 DOMParser 做模块级独立解析断言（不借用模块内部状态）。
- **质量门控**：`tsc --noEmit`、`eslint .`、`vitest run` 全部 exit 0。
- **验收标准**：
  - `prepareExportBundle` 严格执行 API-5 实拉→API-4 重下一次→副本回退 `originalUrl` 三步存活终检，不修改编辑器原文。
  - 离线 ZIP、单 HTML、目录直写三条通道全部满足零本地死链硬保证；单 HTML 不含 `<script>`、`on*` 和 `images/` 路径。
  - `prefs.ts` 只持久化白名单键并在异常 JSON/未知键下安全降级，绝不写入网页正文或文档级选择器。
- **基线证据**：无（非重构任务；前置需求与架构基线为已验收 PRD v0.7 与 `M1-3-r2` 技术架构 v1.1）
- **证据落点**：计划统一归档至工作区持久目录 `docs/test/evidence/M1/M1-5C-r1/`（未被 `.gitignore` 忽略，本地持久保留；任务执行后回填实际存在的报告、日志与截图链接，不将长期证据只放在 `%TEMP%` 或 `.artifacts/`）

### 待验证线索

- 2026-12-24 待验证线索：`fflate.zipSync` 默认压缩级别对大批量已压缩 PNG/JPEG 图片打包耗时与内存占用；验证方式：用 20 张共约 20MB 图片样本测打包耗时（若耗时明显，可对已压缩图片设置 `level: 0` 仅存储不重复压缩，属实现内部优化）。

### 风险与恢复

- **风险**：存活终检只检查内存 `status==='ready'` 而跳过 API-5 实拉，会导致 TTL 过期后打包出缺文件的 ZIP——本任务验收专门用 Mock 令内存 ready 但 API-5 返回过期来验证真实网络校验被调用。
- **兼容性**：File System Access API 仅在支持浏览器显示入口（T-020 用 `supportsDirectoryPicker` 控制显隐），Firefox 等不支持时隐藏并提示用 ZIP，符合 PRD P0-7。
- **回滚/恢复**：删除 `core/export/` 与 `state/prefs.ts` 及测试文件（在 T-019/T-020 接入前回退无级联）。

<a id="t-019"></a>
## API 请求封装、会话 `sessionReducer`/`sessionController` 与 5C Mock 适配器

任务 ID：T-019

### 目标与边界

#### 目标
建立唯一状态源与异步编排控制器，保证防抖、竞态丢弃、dirty 确认、点选快照回滚与图片子批原子更新正确，并支持 5C 纯 Mock 独立运行。

#### 范围内
- `api/client.ts`：`ApiError` 类（`status`、`code`、`message`、`details`、`requestId`）、`requestJson` 统一封装（`VITE_API_BASE_URL` 默认 `''` 同源相对 `/api/v1`、合并超时与外部 `AbortSignal`、解析非 2xx `{error:{...}}` 转 `ApiError` 并用响应头 `X-Request-Id` 兜底、`zod` schema 边界校验失败返回明确“后端响应格式异常或与当前页面版本不一致，请刷新页面重试” `ApiError`）
- `api/health.ts`/`fetchApi.ts`/`fileApi.ts`/`imageApi.ts`/`resourceUrl.ts`：`checkHealth`、`fetchByUrl`（`url`/`allowPrivate`/`forcedCharset` camelCase）、`parseFile`（`FormData` 字段 `file` 与 `forcedCharset`，不手动设 `Content-Type` 让浏览器带 boundary）、`downloadImages`、`resourceAbsoluteUrl`
- `api/mockAdapter.ts`：实现与真实 `api/` 完全同签名的 `ApiAdapter` 接口 Mock（返回符合 `api-contract.md` v1.2 的 fixture `FetchResponse`/`FileParseResponse`/`ImageBatchResponse`/`HealthResponse`，支持模拟延迟、403/PDF 错误、慢响应取消、部分图片失败、资源过期与本地 blob 预览 URL，供 5C `sessionController` 默认注入；**明确标注 5C Mock 专用，步骤 6 默认切换为真实 `httpAdapter`**）
- `state/sessionReducer.ts`：唯一纯函数 reducer 管理 `SessionState`（`documentId`、`computeSeq`、`batchSeq`、`sourceDoc`、`settings`、`result`（含 `isDirty`、`manualBackup`、`metadataLength`）、`imageAssets`、`imageMode`、`pointSelect` 子状态、`pendingPointCommit`、`ui`（`onlyInScope`/`savedOnlyInScope`/`markRemoved`/`activeInputTab`/`syncScroll` 等）、`backendOnline`、`loading`/`error`/`warnings`、`confirmDialog`）；覆盖全部修改 `markdown` 的 action（`recomputeCompleted`、`imageBatchCompleted`、`imageModeChanged`、`metadataStyleChanged`、`markdownEdited`、`resetMarkdownToRaw`）并在 reducer 内部基于**最新 `state`** 纯函数原子归并图片 token 映射与出处区间（校验 `documentId`/`computeSeq`/`batchSeq` 丢弃过期回执）；点选 action（`enterPointSelect`/`exitPointSelect`（恢复 `savedOnlyInScope`）/`setPointSubMode`/`requestPointCommit`（dirty 存 `pendingPointCommit` 不改生效配置）/`confirmPointCommit`（备份手改进 `manualBackup` 后提交）/`cancelPointCommit`/`commitPointSettings`/`undoPointExclude`/`removePointExcludeAt`/`resetPointAll`（保留 `customCssSelectors`）/`clearLock`）与新文档加载 `sourceLoaded`（清空 `includeSelector`/`includeTargetUid`/`pickedExcludeStack`/`customCssSelectors`、重置 `isDirty` 与临时资源过期提示）
- `state/sessionController.ts`：`createSessionController(dispatch, deps)`（`deps` 注入 `api: ApiAdapter`、`engine`/`convertFn`、`domHost`/`styleProbe` 工厂、`storage` 与 `now`/定时器以方便测试）实现：`submitUrl`/`submitFile`/`submitPaste`（`submitPaste` 对应 PRD `P0-3` 与用例 1/2 前端侧：纯前端本地转换不请求后端、空输入提示与 `PLAIN_TEXT_PASTE` 纯文本确认转换；新输入前置 dirty 处理按 PRD：新输入正常替换不弹重转覆盖窗，或按 PRD 6.3 输入为空确认；支持纯文本粘贴检测产生 `PLAIN_TEXT_PASTE` 待确认选项）；参数/内容模式/排除 CSS 变更 `updateSettings`（300ms 防抖，`isDirty` 时先触发确认弹窗不立即覆盖；`metadataStyle` 变更**不防抖不重转**，直接 dispatch 精准替换出处块 action）；单例 `AbortController`（新网络请求先 abort 旧请求，按钮 loading 时 UI 禁用但控制器自身也拦截重复并发 `submit`）与 `requestSeq`/`documentId` 最新序号守卫（旧响应晚到一律丢弃不覆盖新结果）；图片模式切换与下载调度 `startImageLocalMode`（`collectMarkdownImages` 收集当前生效 Markdown 去重 → 截取前 200 → 按 **10 项/子批** 顺序串行调 `downloadImages`，每子批完成即 dispatch `imageBatchCompleted` 立即把已 `ready` 图片写入 Markdown，跨子批累计字节达 100MB 停止派发后续子批并标记剩余项保留在线，`cancelImageBatch` abort 当前子批并保留已完成子批已落盘结果，失败项 `retryFailedImages` 只重提失败子集）与 `removeFailedImages`（用户显式确认后才移除失败图片 token）；后端网络层失败自动触发 `checkHealth` 更新 `backendOnline`；`prefs` 变更调用 `savePrefs`

#### 范围外
- 组件不得绕过 `sessionReducer` 直接修改共享 `state` 对象（controller 只 `dispatch` action）
- `sessionController` 禁止在闭包里缓存旧 `markdown` 字符串拼好后整体 dispatch 覆盖（S3 红线：派生更新一律在 reducer 内基于最新 state 归并）
- `sessionController` 不在自身闭包缓存可变 `markdown` 来拼图片替换结果；图片子批回执 dispatch `{ assets, batchSeq }`，由 reducer 用最新 `state.markdown` 和 `state.imageAssets` 计算新 Markdown
- 5C Mock 适配器不请求真实后端端口，不发外网请求

#### 不变项（重构任务必填）
- 无（非重构任务）

### 技术方案

#### 影响位置
- **页面/组件/状态**：无 React 组件（导出纯函数与控制器供 T-020/T-021 通过 Context/hook 绑定）
- **服务端路由/服务/API**：`api/` 封装 `/api/v1` 全部 5 接口；`ApiAdapter` 接口隔离 Mock 与真实 HTTP（步骤 6 替换实现不改 reducer）
- **数据模型/迁移/存储**：`SessionState`（内存）、`PrefsSchema` 白名单持久化

#### 模块协作（新增模块或跨模块时按需填写）

UI 组件（T-020/T-021）事件 → `sessionController` 方法（防抖/取消/防抖后调 `engine`）→ `sessionReducer` 统一归并（原子处理 `markdown`/`imageAssets`/`metadataLength`/`pointSelect`）→ React 状态订阅刷新视图；`api/` 与 `mockAdapter` 通过 `ControllerDeps.api` 注入切换。

#### 实现说明

- AbortController 合并信号工具：优先用标准 `AbortSignal.any([callerSignal, timeoutSignal])`（Chrome/Edge 现代版本与 Node 24 均原生支持），并清理超时 timer（`finally` `clearTimeout`）防 timer 泄漏。
- `requestPointCommit(nextSettings)` 与 `isDirty` 联动：非 dirty 立即 dispatch `commitPointSettings`；dirty 仅设置 `state.pendingPointCommit = nextSettings` 并打开确认弹窗（不更新已生效 `settings.includeSelector`/`pickedExcludeStack`）；确认时把当前 `markdown` 存入 `manualBackup` 并清 `isDirty`，再提交 `pendingPointCommit` 触发重算；取消仅清 `pendingPointCommit`。`undoPointExclude`/`removePointExcludeAt`/`resetPointAll` 全部走同一 `requestPointCommit` 保护（满足 P0-10 快照原子性）。
- 新输入加载顺序：拿到新 `FetchResponse`/`FileParseResponse` 或粘贴确认后构造新 `SourceDocument`（分配新 `documentId`）→ 清空点选与手输选择器、重置 `ImageAsset`（按新文档图片重建，不继承旧文档 `localPath` 防跨文档错图！）→ 立即跑一次转换 → 若 `state.imageMode === 'local'` 在新文档 Markdown 生成后再自动触发一次新文档的图片子批下载（新 `batchSeq` 使旧文档未完成的图片回执自动失效）。
- 图片子批调度中，子批请求体每项 `clientKey` 用 `ImageAsset.imageId`，`sourceType` 三分支映射：`sourceRef.type === 'url'` → `sourceType: 'url'` + `url`；`sourceRef.type === 'data'` → `sourceType: 'data'` + `dataUri`；`sourceRef.type === 'resource'` → `sourceType: 'resource'` + `sourceResourceId`（精确字段名按 `api-contract.md` 5.5 表格核对）；传 `baseUrl` 与 `allowPrivate`。
- 重算序号 `computeSeq`：每次触发本地重算前 `++computeSeq` 并随 action 携带；本地同步/快速异步转换完成回执 `recomputeCompleted` 带 `computeSeq`，reducer 发现不等于当前 `state.computeSeq` 直接返回原 state，防快速连续调参时旧结果覆盖新结果。
- Mock 适配器要支持真实 Turndown/engine 链路：URL 抓取 Mock 返回多组内置示例/带侧栏广告与表格图片的 HTML 字符串，让 5C 前端在浏览器里真实执行流水线与 Turndown 而非只显示写死 Markdown（这样 5C 能提前验证 P0-5/P0-6 大部分前端链路，图片 API 回执返回真实可显示的本地 SVG/PNG data 预览 URL）。

#### 权威文档引用
- **API 契约**：[api-contract.md](../../../tech/api-contract.md) v1.2（第 2～5 节全部接口、错误体、超时取消语义与 T-005 字段级 `zod` 约束）
- **技术架构**：[tech-arch.md](../../../tech/tech-arch.md) 2.5 节调用链与竞态守卫、8.1/8.2 节状态模型、7.3 节点选快照提交、6.1 节图片子批调度
- **环境事实**：[dev-info.md](../../../info/dev/dev-info.md) 3 节（`state/`、`api/` 文件清单）、4 节（`VITE_API_BASE_URL`）
- **项目规则**：[project-rules.md](../../../rules/project-rules.md) 3 节（S3 reducer 原子归并、出处精准替换、图片 token 仅 ready）与 4 节（内网开关单次）

### 实施步骤

1. 实现 `api/client.ts`（超时合并信号、`ApiError`、`zod` 响应校验与错误体解析）与 5 个接口封装文件和 `resourceUrl.ts`，定义 `ApiAdapter` 接口类型。
2. 实现 `api/mockAdapter.ts`（含可控延迟/错误/部分失败开关的 fixture 响应，图片项返回合法小尺寸示例图片字节引用供预览）。
3. 实现 `state/sessionReducer.ts` 全部状态与 action（重点保证所有改 `markdown` 的 action 集中走内部纯函数 `applyMarkdownDerivation` 原子合并图片 token 映射与 `metadataLength`），编写 reducer 单测。
4. 实现 `state/sessionController.ts`（防抖、单例取消、序号守卫、点选 dirty 确认包装、10 项子批串行图片调度与 100MB 跨子批累计/取消/重试、`prefs` 保存、健康状态联动）。
5. 编写 Vitest（`vi.useFakeTimers()` + 注入可控延迟 Promise 的 fake `ApiAdapter`）覆盖：P0-4 用例 2（改参数推进 300ms 防抖后本地重算且 `fetchByUrl` 调用次数为 0）、防抖期间连续修改只算最后一次；P0-8 用例 2 控制器侧（loading 中重复 `submitUrl` 不发出第 2 次 API 调用、调用 `cancel` 后旧请求 reject/resolve 均不改变结果）；旧响应竞态（先发慢请求 A 后发快请求 B，B 先完成 A 后完成，最终 state 保持 B）；图片子批调度（25 张图片分 3 子批（10/10/5）顺序调用，取消第 2 子批后第 3 子批不再发送且第 1 子批已 `ready` 图片保留在 Markdown 中，`api-contract` 100MB 上限停止后续子批）；P0-9 用例 7（3 失败时只有 ready 写 `images/...`）；P0-10 用例 4/6 reducer 侧（撤销、chip 删除、全部重置保留 `customCssSelectors`，dirty 点选取消原样回滚/确认一次提交存 `manualBackup`，新 `sourceLoaded` 清空全部点选手输字段）；`metadataStyle` 变更不经 engine 重转函数（spy 断言 `convertFn` 调用次数不变）只精准改文首。

### 技术输入与交付

- **输入产物**：T-017 `core/engine.ts`、T-018 `prefs.ts`、T-016 图片映射纯函数；`api-contract.md` v1.2 冻结契约
- **历史关联**：无（首轮开发，无既有旧版本功能或历史返工任务）
- **输出产物**：`web/src/api/client.ts`、`web/src/api/health.ts`、`web/src/api/fetchApi.ts`、`web/src/api/fileApi.ts`、`web/src/api/imageApi.ts`、`web/src/api/resourceUrl.ts`、`web/src/api/types.ts`（`ApiAdapter` 接口）、`web/src/api/mockAdapter.ts`、`web/src/state/sessionReducer.ts`、`web/src/state/sessionController.ts`、`web/src/state/session.test.ts`、`web/src/api/client.test.ts`（计划路径以代码格式列出，待本任务执行时创建）
- **对接阶段**：T-020/T-021（UI 绑定）与步骤 6（替换 `httpAdapter` 真实接口整合）

### 验证与验收

> 实现前列计划，执行后补实际结果。验证按 [project-rules.md](../../../rules/project-rules.md) 与 [tech-arch.md](../../../tech/tech-arch.md) 的分层工具矩阵执行，必验项与阶段反馈按 `22-stage-gates.md` 验收分工区分。

| 验收内容与依据 | 必验或阶段反馈 | 前置条件与验证步骤 | 预期结果 | 工具或确认人 | 实际结果与判定 | 证据或补证动作 |
|---|---|---|---|---|---|---|
| 防抖 300ms 本地重算与参数持久化不请求后端（P0-4 用例 2） | 必验（L1 技术） | Vitest fake timers：加载文档后 spy `convertFn` 与 `api.fetchByUrl`，连续 3 次 `updateSettings` 改 `bulletListMarker`，推进 299ms 再推进 1ms | 299ms 内不重算，第 300ms 触发恰好 1 次重算；`api.fetchByUrl` 调用次数保持初始加载的 1 次不新增 | Agent（Vitest fake timers） | 未验证（步骤 4 计划阶段，尚未执行） | 计划归档至 `docs/test/evidence/M1/M1-5C-r1/`；失败时保留原始命令输出/截图并登记 Bug 或差异，修复重跑后补证归档 |
| 防重复提交、请求取消与新旧响应竞态守卫有效（P0-8 用例 2 控制器侧） | 必验（L1 技术） | 用可控 Promise fake `api` 测试 ① loading 中连点 3 次提交；② 发出慢请求 A 后提交快请求 B，让 A 在 B 之后 resolve；③ 提交后立即 `cancel()` | ① `fetchByUrl` 只被调用 1 次；② A 后 resolve 被序号守卫丢弃，最终 `sourceDoc`/`result` 为 B；③ 取消后 signal `aborted` 为 true 且恢复非 loading 态，右栏保留上一次结果 | Agent（Vitest） | 未验证（步骤 4 计划阶段，尚未执行） | 计划归档至 `docs/test/evidence/M1/M1-5C-r1/`；失败时保留原始命令输出/截图并登记 Bug 或差异，修复重跑后补证归档 |
| 图片 10 项子批串行、跨子批累计/取消与失败保留在线正确（P0-9 用例 7 控制器侧） | 必验（L1 技术） | 25 张图 Mock `downloadImages`（第 2 子批部分失败/取消、累计字节测试）执行 `startImageLocalMode` 与 `cancelImageBatch` | 子批请求长度依次为 10、10、5；每个子批完成立即原子更新 `state.markdown` 对应 ready 项为 `images/...`；取消或达累计上限后不再派发后续子批；任何时刻 `markdown` 中 `images/...` 数量 == `imageAssets` 中 `status==='ready'` 被引用数；手改非图片文字不变 | Agent（Vitest） | 未验证（步骤 4 计划阶段，尚未执行） | 计划归档至 `docs/test/evidence/M1/M1-5C-r1/`；失败时保留原始命令输出/截图并登记 Bug 或差异，修复重跑后补证归档 |
| 点选原子快照回滚/确认与 `metadata` 精准替换（P0-10 用例 4/6、P0-6 用例 3、P0-7 用例 8 reducer 侧） | 必验（L1 技术） | reducer 单测模拟 `isDirty=true` 下发点选锁定/撤销/重置 → 取消 vs 确认两路径，及 `metadataStyleChanged` action | dirty 取消时已生效 `includeSelector`/`pickedExcludeStack` 与 `markdown` 逐字节不变；确认时 `manualBackup` 保存旧手改文本并一次应用新配置；`metadataStyleChanged` 不改变文首区间以外任何字符 | Agent（Vitest） | 未验证（步骤 4 计划阶段，尚未执行） | 计划归档至 `docs/test/evidence/M1/M1-5C-r1/`；失败时保留原始命令输出/截图并登记 Bug 或差异，修复重跑后补证归档 |
| API 边界 `zod` 校验与 `ApiError` 映射准确 | 必验（L1 技术） | 用 mock `fetch` 返回 400 业务错误体、无 `error` 键的 502 HTML、缺少必填字段的 200 JSON | 前两者分别抛 `ApiError`（带 `code`/`requestId`）与统一协议错误；200 但字段不符时抛出带固定文案“后端响应格式异常或与当前页面版本不一致，请刷新页面重试”的 `ApiError` | Agent（Vitest） | 未验证（步骤 4 计划阶段，尚未执行） | 计划归档至 `docs/test/evidence/M1/M1-5C-r1/`；失败时保留原始命令输出/截图并登记 Bug 或差异，修复重跑后补证归档 |

- **验证步骤**：单测全部注入 fake `ApiAdapter` 与 fake timers，无需启动真实后端或前端服务；控制器测试注意每个用例 `vi.useRealTimers()` 清理，避免 timer 泄漏串扰。
- **质量门控**：`tsc --noEmit`、`eslint .`、`vitest run` 全部 exit 0。
- **验收标准**：
  - `sessionReducer` 是所有共享状态的唯一修改入口，所有派生 `markdown` 更新都在 reducer 内基于最新 state 计算，控制器无闭包缓存 `markdown` 覆盖行为。
  - 防抖、防重复提交、AbortController 取消、`requestSeq`/`computeSeq`/`batchSeq` 过期丢弃经 fake timers/可控 Promise 测试全部通过。
  - 图片 10 项子批串行、跨子批 100MB 累计、取消保留已完成、仅 `ready` 写本地路径与点选 dirty 原子快照回滚全部通过测试。
  - `mockAdapter.ts` 符合 `ApiAdapter` 接口与 `api-contract.md` v1.2 响应 schema，支撑 5C 无后端独立运行。
- **基线证据**：无（非重构任务；前置需求与架构基线为已验收 PRD v0.7 与 `M1-3-r2` 技术架构 v1.1）
- **证据落点**：计划统一归档至工作区持久目录 `docs/test/evidence/M1/M1-5C-r1/`（未被 `.gitignore` 忽略，本地持久保留；任务执行后回填实际存在的报告、日志与截图链接，不将长期证据只放在 `%TEMP%` 或 `.artifacts/`）

### 待验证线索

- 2026-12-24 待验证线索：大文档本地重算在 300ms 防抖窗口内连续输入时 `computeSeq` 自增与 Web Worker 需求——当前架构在主线程分片执行流水线（tech-arch 12.1），若 5 万节点实测单次超 50ms 影响键盘输入，验证方式：T-021 Chrome 交互实测长任务，必要时在步骤 8 前评估是否仅拆分异步宏任务让出主线程（不引新库）。

### 风险与恢复

- **风险**：`prefs` 自动保存在每次 `updateSettings` 时把文档级点选字段一并序列化（若直接序列化整个 `settings` 对象就会泄漏点选字段）——必须只经 `prefs.savePrefs` 白名单函数写入。
- **兼容性**：无外部存储迁移；localStorage 损坏或旧版本结构自动忽略回默认参数。
- **回滚/恢复**：删除 `api/`（除 T-007 外无其他写入者）与 `state/sessionReducer.ts`、`sessionController.ts` 及测试文件。

<a id="t-020"></a>
## 输入区、配置工具栏、高级设置抽屉、导出确认与状态反馈组件实现

任务 ID：T-020

### 目标与边界

#### 目标
完成工作台除左右对比面板外的全部控制与反馈组件，严格按 5B 冻结状态矩阵呈现，逻辑与视图解耦。

#### 范围内
- `components/input/`：`InputSection`（三模式分段 `URL 链接`/`网页文件`/`粘贴 HTML`，默认 URL）+ `UrlInputPanel`（URL 输入框 Enter 提交、编码下拉（自动识别/UTF-8/GBK/GB18030/Big5）、主按钮 loading 变“取消”、`allowPrivate` 复选框与常驻安全说明）+ `FileInputPanel`（拖拽高亮与全页拖拽遮罩“松开以解析网页文件”、点击文件选择、多文件拖入取首个合法文件并提示“当前版本一次处理一个文件”、扩展名与大小预检、编码下拉、已加载文件卡片（文件名/大小/检测编码/来源标签/移除或更换）、登录墙警告“改用文件导入”跳转后展开浏览器另存指引）+ `PasteInputPanel`（多行 textarea、“转换”与“清空”按钮、可选“基准 URL（用于补全相对链接）”输入、纯文本待确认提示与空输入提示，对应 P0-3 用例 1/2）
- `components/toolbar/`：`ConfigToolbar`（左侧文档标题/来源摘要与字符数；中部 `在线链接`/`本地下载` Radix RadioGroup 分段 + 常驻问号说明 Popover + 本地下载时进度胶囊 `正在下载 X/Y`/`图片 28/30`/`2 项失败` + 取消按钮 + 明细入口；右侧三档 `智能正文`/`全文去噪`/`原始全文` 分段 + 简短可见说明 + `已锁定选取：<选择器摘要> ×` 徽标 + 出处样式下拉（`Frontmatter`/`引用块`/`不加`）+ `高级设置` 按钮 + 主导出按钮（online `导出 .md` / local `导出离线包 .zip`）+ 导出下拉/次按钮（`导出 .html`、`保存到本地文件夹` 按 `supportsDirectoryPicker()` 条件显示否则隐藏并在说明提示 ZIP）+ `复制 Markdown` 按钮）
- `components/toolbar/AdvancedDrawer.tsx`：Radix Dialog/Drawer 右侧抽屉（~560px 内容限宽居中、顶部“恢复默认安全预设”与“已实时应用”/重算指示、底部/顶部关闭）；分组含基础 Turndown（`headingStyle`/`bulletListMarker`/`codeBlockStyle`（带缩进不支持语言提示）/`emDelimiter`/`strongDelimiter`/`linkStyle`/`linkReferenceStyle`（仅 referenced 可用）/`hr`）、GFM 三开关（`tables`/`strikethrough`/`taskListItems`）、内容与媒体开关（`keepImages`、`removeEmptyLinks`、`keepMediaPlaceholders`）、自动去噪开关（按 `ConversionSettings` 去噪子开关字段渲染）、选项卡 `keepAllTabs`（默认关并说明带标签全保留）、正确性四开关（`keepMathLatex` 关闭提示公式变纯文本、`smartCodeBlock`、`tableSafety`、`stripZeroWidth`）与手输 `customCssSelectors` 多行输入（非法 CSS 标红并提示对应 `INVALID_SELECTOR` 信息；有去空/清空提示）、预设方案选择（`默认（GFM 标准）`/`简洁文档`/`自定义`——预设只改参数不改当前锁定）
- `components/export/ExportDialogs.tsx`：导出确认弹窗（文件名输入默认 `sanitizeFileBaseName` 结果、记忆上次修改名至会话内；`online` 导出单 HTML 提供 `保留图片链接`（默认）/`内嵌图片（Base64）` 单选；`downloading` 中触发导出弹“等待下载完成”或“按当前已完成部分导出（未完成项保留在线链接）”；目录直写同名覆盖确认）与图片失败明细面板（Radix Dialog/Popover，逐条显示截断 URL（点击复制完整 URL）与中文失败原因、`重试失败项`（仅失败子集非空时可用）与 `移除失败图片引用`（二次确认并显示移除数量）按钮）
- `components/feedback/`：`HealthBadge`（绿点正常/红点断开 + 点击“重新检测”触发 `checkHealth`，后端离线时显示非遮挡横幅“后端未连接：URL 抓取与文件解析暂不可用，粘贴 HTML 转换仍可正常使用”并禁用 URL/文件主按钮或提示）、`EmptyGuide`（三输入方式引导 + 4 个内置示例卡片点击一键载入）、`AlertStack`/`WarningSummary`（错误条常驻可手动关含建议动作与 `requestId` 显示；琥珀警告汇总按 `code` 去重可展开明细 Popover；内嵌动作按钮按 `QualityWarning.action` 分发：`switch-to-file` → 切文件输入页并展开另存指引、`view-original` → 关闭 `onlyInScope` 查看完整原网页、`unlock` → 解除锁定、`clear-invalid-selectors` → 打开高级抽屉聚焦手输 CSS 输入框并清空非法规则待用户确认）

#### 范围外
- 组件内禁止写去噪/Turndown 业务规则或直接读写 `localStorage` 或直接裸 `fetch`（只通过 props 回调与 controller 交互）
- 禁止 `dangerouslySetInnerHTML`（含本任务全部组件）
- 不实现左栏/右栏预览与 CodeMirror 编辑器（归 T-021）

#### 不变项（重构任务必填）
- 无（非重构任务）

### 技术方案

#### 影响位置
- **页面/组件/状态**：`web/src/components/input/*.tsx`、`web/src/components/toolbar/*.tsx`、`web/src/components/export/*.tsx`、`web/src/components/feedback/*.tsx`
- **服务端路由/服务/API**：通过回调调 `sessionController` 方法与只读 `api` 类型，不直接拼装接口报文
- **数据模型/迁移/存储**：仅局部视图态（如抽屉打开中、输入框草稿、弹窗打开状态）；持久状态全部经 props 从 `SessionState` 读取

#### 模块协作（新增模块或跨模块时按需填写）

`WorkbenchPage`（T-021）传入 `state` 切片与 controller 回调 → 本任务各 Panel 渲染对应 5B 状态并回传用户事件 → `sessionController`/`sessionReducer` 处理。

#### 实现说明

- 所有分段选择控件用 Radix `RadioGroup`（或 `@radix-ui/react-toggle-group` 未安装故统一用已装的 `@radix-ui/react-radio-group`）实现 `role="radiogroup"`/`radio` 键盘方向键原生可达；选中项样式应用 T-001/5A token（底色 + 字重 + 边框三重区分），外层 `whitespace-nowrap` 保证强制单行。
- Tailwind v4 在入口 `src/styles/index.css`（或 `app.css`，T-021 汇总到全局样式）使用 `@import "tailwindcss";` 并用 `@theme` 映射 5A/5B token（背景 `#F6F7F9`、品牌 `#4F46E5` 等），不引入外部 CDN。
- 可访问性：所有纯图标按钮（如 `×`、问号、关闭）必须有可见文本或 `aria-label`（PRD 3.3）；分段控件选中态除颜色外有 `font-semibold` 与边框/底色差；抽屉/弹窗使用 Radix `Dialog`（自带焦点锁定、Esc 关闭与 aria 属性）。
- 禁用态逻辑严格按 T-004 状态矩阵：URL/文件主按钮在 `backendOnline === false` 或对应加载中禁用（URL 加载中自身按钮变为“取消”可点）；内置示例在初始空态与工具区示例菜单均可点；`onlyInScope` 开关（归 T-021 工具区但遵循本规则）在 `raw-full` 且无排除/锁定裁剪时置灰并显示 PRD 指定说明。
- 参数抽屉里 `customCssSelectors` 编辑采用本地草稿 + 失焦或“应用”提交（或输入防抖由 controller 300ms 处理），非法选择器标红时保留用户输入文本便于修正，不把非法字符串静默写进有效执行规则（controller/reducer 按 `INVALID_SELECTOR` 口径执行）。

#### 权威文档引用
- **API 契约**：[api-contract.md](../../../tech/api-contract.md) 第 3 节错误码前端处理列、5B 字段级映射表（T-005）与数据字典 `QualityWarning`
- **技术架构**：[tech-arch.md](../../../tech/tech-arch.md) 2.3 节 `views/`/`components/` 约束、10.1 节 P0-4/P0-8 组件映射
- **环境事实**：[dev-info.md](../../../info/dev/dev-info.md) 3 节（组件目录规划）、2.2 节（Radix 与 lucide-react 精确包名）
- **项目规则**：[project-rules.md](../../../rules/project-rules.md) 2 节（界面中文术语固定称谓）与 3 节（主界面禁 `dangerouslySetInnerHTML`、参数开关归属）

### 实施步骤

1. 建立 `src/styles/index.css`（Tailwind 入口与 `@theme` token 映射），实现通用小组件封装（分段 RadioGroup 统一样式、开关行、字段标签与常驻说明组件），保持无额外依赖。
2. 实现 `components/input/` 三个面板与容器（含拖拽事件 `dragenter`/`dragover`/`dragleave`/`drop` 计数器防子元素闪烁与全页遮罩、文件卡片与另存指引折叠块）。
3. 实现 `components/toolbar/ConfigToolbar.tsx` 与 `AdvancedDrawer.tsx`（受控渲染全部 `ConversionSettings` 字段与锁定徽标）。
4. 实现 `components/export/ExportDialogs.tsx`（导出确认、单 HTML 选项、下载中分支、失败明细与重试/移除二次确认）与 `components/feedback/`（健康徽标与离线横幅、空态引导 4 卡片、错误/警告堆叠及 5 种 `QualityWarning.action` 分发回调）。
5. 编写组件渲染与交互测试（用 React 自带 `act` + `react-dom/client` `createRoot` 挂载 jsdom 容器，不额外安装 `@testing-library/react`）：测试默认选中 URL/智能正文/在线链接、按钮 loading 禁用与取消回调、离线时 URL/文件禁用而粘贴可用、警告按钮 `switch-to-file` 触发正确回调、`linkStyle` 联动 `linkReferenceStyle` disabled、失败明细重试仅传失败项、全部组件无 `dangerouslySetInnerHTML` 且关键控件有 `aria-label`/文本。

### 技术输入与交付

- **输入产物**：T-019 `sessionController` 与 `SessionState` 类型；T-018 `sanitizeFileBaseName`/`supportsDirectoryPicker`；5B `design-spec.md` 状态矩阵与 T-001 token
- **历史关联**：无（首轮开发，无既有旧版本功能或历史返工任务）
- **输出产物**：`web/src/styles/index.css`、`web/src/components/input/InputSection.tsx` 及子面板、`web/src/components/toolbar/ConfigToolbar.tsx`、`web/src/components/toolbar/AdvancedDrawer.tsx`、`web/src/components/export/ExportDialogs.tsx`（含失败明细）、`web/src/components/feedback/HealthBadge.tsx`、`EmptyGuide.tsx`、`AlertStack.tsx`、`web/src/components/controls/controls.test.tsx`（计划路径以代码格式列出，待本任务执行时创建）
- **对接阶段**：T-021 工作台整页组装与 5C 阶段验收

### 验证与验收

> 实现前列计划，执行后补实际结果。验证按 [project-rules.md](../../../rules/project-rules.md) 与 [tech-arch.md](../../../tech/tech-arch.md) 的分层工具矩阵执行，必验项与阶段反馈按 `22-stage-gates.md` 验收分工区分。

| 验收内容与依据 | 必验或阶段反馈 | 前置条件与验证步骤 | 预期结果 | 工具或确认人 | 实际结果与判定 | 证据或补证动作 |
|---|---|---|---|---|---|---|
| 主界面默认选中态、参数收纳与联动禁用符合 PRD 6.1 和 P0-4 配置分层 | 必验（L2 功能） | 在 jsdom 用 `createRoot` 挂载 `ConfigToolbar`/`InputSection`/`AdvancedDrawer`（关闭态仅按钮，打开态渲染抽屉内容）并模拟点击切换 | 默认激活 `URL 链接`/`智能正文`/`在线链接`/`frontmatter`；主工具条无 Turndown 细节开关；`linkStyle` 非 `referenced` 时 `linkReferenceStyle` 控件 disabled；三档/图片模式/出处切换触发对应回调 | Agent（Vitest jsdom + `act`） | 未验证（步骤 4 计划阶段，尚未执行） | 计划归档至 `docs/test/evidence/M1/M1-5C-r1/`；失败时保留原始命令输出/截图并登记 Bug 或差异，修复重跑后补证归档 |
| 后端离线、加载中、警告快捷动作与失败明细交互符合 5B 状态矩阵（P0-8 用例 2/3 UI 侧） | 必验（L2 功能） | 传入 `backendOnline=false`、URL `loading=true`、含 `switch-to-file` 警告与 2 条失败图片的 props 渲染并触发点击 | 后端离线时 URL/文件提交被禁用且有离线提示横幅，粘贴面板转换按钮可用；加载中主按钮显示“取消”并触发取消回调；点击“改用网页文件导入”触发切到文件页回调；失败明细重试回调携带且仅携带失败项 | Agent（Vitest jsdom） | 未验证（步骤 4 计划阶段，尚未执行） | 计划归档至 `docs/test/evidence/M1/M1-5C-r1/`；失败时保留原始命令输出/截图并登记 Bug 或差异，修复重跑后补证归档 |
| 可访问性基础与禁内联 HTML 红线 | 必验（L1 技术） | 扫描所有渲染组件 DOM 检查无文本按钮的 `aria-label`，`rg` 扫描本任务组件目录无 `dangerouslySetInnerHTML`，`eslint` 检查通过 | 所有 button 有可访问名称；分段控件为 radiogroup 语义且键盘可切换；零 `dangerouslySetInnerHTML`；`eslint` exit 0 | Agent（Vitest DOM 断言 + ESLint） | 未验证（步骤 4 计划阶段，尚未执行） | 计划归档至 `docs/test/evidence/M1/M1-5C-r1/`；失败时保留原始命令输出/截图并登记 Bug 或差异，修复重跑后补证归档 |

- **验证步骤**：组件测试在 `// @vitest-environment jsdom` 文件中用 `react-dom/client` + React `act` 执行（环境开启 `globalThis.IS_REACT_ACT_ENVIRONMENT = true`），测试后 `root.unmount()` 清理容器。
- **质量门控**：`tsc --noEmit`、`eslint .`、`vitest run` 全部 exit 0。
- **验收标准**：
  - PRD 6.1 顶部/输入/工具栏/抽屉/通知区控件全部实现并受控于 `SessionState` props，默认选中项与开关初值符合 PRD/H 假设。
  - 5B 状态矩阵中属于本批组件的离线、加载取消、警告动作、失败明细重试/移除、下载中导出分支均有可执行测试通过。
  - 主界面未出现 Turndown 高级开关（全部收在抽屉），组件零 `dangerouslySetInnerHTML`、零直接 `localStorage`/`fetch` 调用。
- **基线证据**：无（非重构任务；前置需求与架构基线为已验收 PRD v0.7 与 `M1-3-r2` 技术架构 v1.1）
- **证据落点**：计划统一归档至工作区持久目录 `docs/test/evidence/M1/M1-5C-r1/`（未被 `.gitignore` 忽略，本地持久保留；任务执行后回填实际存在的报告、日志与截图链接，不将长期证据只放在 `%TEMP%` 或 `.artifacts/`）

### 待验证线索

- 2026-12-24 待验证线索：Tailwind v4 `@theme` 自定义颜色 token 在 `vite build` 后生成 CSS 是否被正确摇树保留（动态拼接类名如 `bg-${color}` 会被漏扫）；验证方式：要求源码全部使用完整字面量类名或 `styles/index.css` 显式 utility，构建后 grep `dist/assets/*.css` 确认 token 类存在。

### 风险与恢复

- **风险**：Tailwind v4 动态拼接类名导致构建产物丢失样式；统一在代码中使用完整静态类名字符串。
- **兼容性**：无
- **回滚/恢复**：删除本任务新增的 `components/input`、`toolbar`、`export`、`feedback` 目录与测试文件（不影响 T-021 前状态）。

<a id="t-021"></a>
## 左右对比、CodeMirror 懒加载、三色标记、点选器与工作台页面组装（5C Mock 闭环）

任务 ID：T-021

### 目标与边界

#### 目标
把全部组件、纯 TS 引擎与状态控制器组装成可在浏览器独立运行的完整工作台（5C 默认 Mock 数据驱动），并通过 5C 质量门控。

#### 范围内
- `CodeEditor.tsx`：内部 `useEffect` 动态 `import()` CodeMirror 子包（`@codemirror/view`（`EditorView`/`keymap`/`lineNumbers` 等包内实际导出，以安装包导出核实为准）、`@codemirror/state`、`@codemirror/commands`（`defaultKeymap`/`history` 等包内导出）、`@codemirror/lang-html` 或 `@codemirror/lang-markdown`）创建只读（HTML 源码视图）或可编辑（Markdown 源码视图）编辑器；`value` 外部变化同步不循环触发 `onChange`（用内部 doc 比对）；卸载时 `editorView.destroy()`；加载完成前显示代码骨架占位；不装/不 import `codemirror` meta 包
- `SplitPane.tsx`：50:50 可拖拽分隔条（`pointerdown`/`pointermove`/`pointerup` 或鼠标事件 + 百分比宽度约束 20%～80%）、双击或“等宽”按钮恢复 50:50、窄屏 `<1024px` 显示 `左栏`/`右栏` 快速切换按钮（或上下布局切换）
- `MetricsStrip.tsx`：三段漏斗 `原始输入 N → 转换源 M（范围/去噪裁减 K） → Markdown P（转换差异 D）`（图片/表格/代码块/标题/有效字数与耗时展示），标题数不含 Frontmatter；每段差额旁可见说明按钮打开 Radix Popover 原因明细（含“查看完整原网页对照” `view-original` 与“切全文去噪/原始全文”快捷按钮）
- `LeftPanel.tsx`：栏头 `输入网页` + `网页预览`/`HTML 源码` 分段 + `点选` 开关按钮；工具开关行含 `仅看转换范围`（默认开，`raw-full` 且无 `pickedExcludeStack`/`customCssSelectors`/`includeSelector` 时按 PRD 置灰并显示“原始全文不做正文范围裁剪（仍清理隐藏重复副本），无需切换转换范围”说明；`onlyInScope=true` 且非点选时预览/源码展示 `convertedSourceHtml`，关闭时点选/完整原网页展示原始 `sourceDoc.html` 预览）与 `标记已去噪区域`（仅完整原网页预览态可用，切回 `onlyInScope`/`source`/关开关时立即清空覆盖层）与 `同步滚动`（默认关，开启按比例同步左右滚动容器）；预览 iframe 绑定 `resolvePreviewSandbox` 的 `sandbox` 与 `iframeKey` 及 `buildPreviewSrcdoc` 产出的 `srcdoc`，**代码层只在 `sandbox === 'allow-same-origin'` 分支读 `iframe.contentDocument` 并先判空**；`HTML 源码` 用只读 `CodeEditor`
- `OverlayManager`（`LeftPanel` 内逻辑子模块）：在父页面预览容器内绘制绝对定位三色覆盖层（容器 `position:relative; overflow:hidden`，覆盖层 `pointer-events:none`，可点击角标 `pointer-events:auto`）——`removedRegions` 非 manual/outside-lock 画浅灰蓝半透明 + 原因短角标，`category === 'manual'` 画红色斜纹 + `已排除` 角标，锁定模式对锁定根外可见顶层块补“未在选取范围内”浅灰标；坐标用 `el.getBoundingClientRect()` 加 `iframe.getBoundingClientRect()` 相对覆盖容器偏移修正，`scroll`（捕获）/`resize` 事件用 `requestAnimationFrame` 合并重绘；`removedRegions` 顶层 >500 时只绘制与当前滚动可视区相交项（窗口裁剪）；点击浅灰标仅弹原因/找回方式 Popover（不改转换状态），点击红标走点选移除对应 `excludeSelector`（经 dirty 确认）；退出视图/关闭标记/卸载完整 `cleanups` 清理
- `components/picker/`：`pickerLogic.ts`（`buildUniqueSelector` 按 `#id` → 父 `#id` 短路径/标签+有效类（过滤状态类）/`nth-of-type` 生成并 `querySelectorAll` 预检收窄到命中数严格 =1 且等于目标；`adjustCandidate` ↑ 沿 `parentElement` 上推入栈但上限 `body` 永不选 `html`，↓ 从 `history` 弹回子级；`computeOverlayRects`）与 `PickerOverlay.tsx`（进入点选自动切 `leftView='preview'`、存 `savedOnlyInScope`、显示完整原网页；父容器渲染悬停橙色 `2px solid #F59E0B` 高亮框与标签 `标签#id或前2类 · N 字`（目标取有意义块级元素提升 `span`/`em` 等行内碎片）；单行操作条（`点选正文`/`点选排除` 默认正文、提示短句、`↑ 扩大`/`↓ 缩小`、`撤销上次`（空栈禁用）/`全部重置`/`完成`）；左栏下方排除 chips 行 `#序号 选择器摘要 ×`；监听仅在 `sandbox='allow-same-origin'` 且 `contentDocument` 非空时挂 `click`（捕获 `preventDefault`+`stopPropagation`）、`submit`（`preventDefault`）、`mouseover`（rAF 节流），键盘 `Escape`/`ArrowUp`/`ArrowDown` 绑父 window 捕获且事件目标不在 `input`/`textarea`/CodeMirror 内时拦截方向键防滚动；所有清理函数存 `cleanups` 在卸载/`key` 变化/退出点选时执行并清空覆盖节点、恢复 `savedOnlyInScope`）
- `RightPanel.tsx`：栏头 `Markdown` + `已手动修改` 徽标（`isDirty` 时显示）+ 仅在 `isDirty` 时可点的 `重置` 按钮（恢复 `rawMarkdown` 对应出处）+ `Markdown 源码`（默认，或可记忆非敏感界面偏好）/`渲染预览` 分段；源码用可编辑 `CodeEditor`（`onChange` 调 `markdownEdited` 置 `isDirty=true`）；渲染预览用 `<iframe sandbox="">`（无 `allow-same-origin` 无 `allow-scripts`）`srcdoc` 加载 T-017 右栏预览包装 HTML（含非标题 `<details>` 文档属性折叠条），若 `sandbox` 恒 `''` 不挂内部监听
- `views/WorkbenchPage.tsx`、`App.tsx` 与 `main.tsx` 正式替换：通过 React Context 提供 `SessionState` 与 `sessionController`（初始化 `domHost` 容器、`createBrowserStyleProbe`、5C 默认注入 `mockAdapter` 作为 `deps.api`、启动时 `loadPrefs` 恢复全局偏好并 `checkHealth`（Mock 下返回在线示例，同时保留“模拟后端离线”仅开发用入口或仅在真实模式探测））；同步滚动监听按比例同步两侧；`WorkbenchPage` 用例断言非点选 `onlyInScope=true` 时左栏预览 HTML 与送入 Turndown 的 `convertedSourceHtml` 100% 同源

#### 范围外
- 主页面任何组件绝不使用 `dangerouslySetInnerHTML`，绝不给任何 iframe 设置 `allow-scripts`
- 5C 默认不调用真实后端接口（用 `mockAdapter`），但代码结构上 `ApiAdapter` 可在步骤 6 一行配置替换为真实 `httpAdapter`
- 不做深色主题、Diff 视图或快捷键小套件（P1）

#### 不变项（重构任务必填）
- 无（非重构任务）

### 技术方案

#### 影响位置
- **页面/组件/状态**：`web/src/components/compare/`、`web/src/components/picker/`、`web/src/views/WorkbenchPage.tsx`、`web/src/App.tsx`、`web/src/main.tsx`
- **服务端路由/服务/API**：5C 经 `sessionController` 调注入的 `mockAdapter`；`LeftPanel` 预览读取 `EmbeddedResource.previewUrl`（Mock 提供）
- **数据模型/迁移/存储**：组件局部视图状态（分栏比例、抽屉开关、hover 候选 DOM 引用——不写入全局持久存储）

#### 模块协作（新增模块或跨模块时按需填写）

用户在 `WorkbenchPage` 操作 → `sessionController`（T-019）→ `sessionReducer` → props 下传至 `LeftPanel`（`resolvePreviewSandbox`/`buildPreviewSrcdoc`/覆盖层/`pickerLogic`）与 `RightPanel`（`renderMarkdownToSafeHtml`/CodeMirror）及 T-020 控制组件。

#### 实现说明

- CodeMirror 动态 import 精确子包验证：T-021 实施第一步先在已装 `node_modules/@codemirror/*` 中核实 `lineNumbers`、`history`、`defaultKeymap`、`EditorState` 的实际导出子包（`lineNumbers` 在 `@codemirror/view`、`history`/`defaultKeymap` 在 `@codemirror/commands`），用现有已确认 5 个 CodeMirror 子包组合出 `lineNumbers` + 语法高亮所需扩展；`lang-html`/`lang-markdown` 自带 `syntaxHighlighting` 基础或默认高亮（如语法着色样式需 `@codemirror/language` 而尚未直接安装——它是 `lang-html` 传递依赖但**禁止 import 未在 package.json 声明的传递依赖**！严格只 import `package.json` 已声明的 5 个 CodeMirror 子包内符号，若基础 `lineNumbers`/`EditorView` 足够则直接用，语法着色依赖包本身扩展内部完成）。绝不擅自新增 `@codemirror/*` 直接依赖（如确需新增必须走依赖门控评估）。
- 覆盖层与点选高亮**坐标系一致性**：左栏预览容器 `position:relative`，覆盖层根 `position:absolute; inset:0`；目标矩形 `r`（相对 iframe 视口）加上 `iframe.getBoundingClientRect()` 相对覆盖容器 `getBoundingClientRect()` 的偏移 `dx = iframeRect.left - containerRect.left`（通常为 0，若有内边距不为 0），`top = r.top + dy`，防止 iframe 内部滚动后错位。
- 覆盖层监听清理必须可测试：将挂载时注册的所有 `removeEventListener` 闭包与 rAF cancel id 集中存入 ref 数组 `cleanupsRef.current`，清理时倒序执行并置空；用测试 spy `addEventListener`/`removeEventListener` 配对计数断言退出点选后 `added === removed`。
- CodeMirror 懒加载分包验证：`vite build` 后检查 `dist/.vite/manifest.json` 与 `dist/assets/`，确认存在独立的 CodeMirror 异步 chunk 且首屏入口 chunk 静态 import 不含 CodeMirror（首屏 `index.html` 未直接预加载编辑器大 chunk，或记录入口静态闭包 gzip 实测 ≤800KB）。
- `OnlyInScope` 同源一致性测试：`LeftPanel` 在 `onlyInScope && !pointSelectActive` 时传给 `buildPreviewSrcdoc` 的 HTML 源字符串就是 `state.result.convertedSourceHtml`（`buildPreviewSrcdoc` 仅为预览副本加 CSP/base/去 href，不改正文文本节点），左栏 HTML 源码视图展示同一 `convertedSourceHtml` 字符串。

#### 权威文档引用
- **API 契约**：[api-contract.md](../../../tech/api-contract.md) 5.4 节 `EmbeddedResource` 预览地址消费规则与数据字典（`ConversionResult`、`ImageAsset`）
- **技术架构**：[tech-arch.md](../../../tech/tech-arch.md) 2.3 节（`picker`/`views` 公开契约）、7.1 节沙箱矩阵、7.2 节三色覆盖、7.3 节点选器精确算法、13.1 节测试策略
- **环境事实**：[dev-info.md](../../../info/dev/dev-info.md) 2.2 节（CodeMirror 5 子包精确版本与禁 meta 包）、4/5 节（构建产物与固定端口 5180）
- **项目规则**：[project-rules.md](../../../rules/project-rules.md) 3、4 节（沙箱红线、`key` 销毁重建、退出清理、点选预览去 `href`、禁外部 CDN）

### 实施步骤

1. 核实 `node_modules` 中 5 个 CodeMirror 子包实际导出符号，实现 `CodeEditor.tsx`（动态 `import()`、`value` 受控同步、`readOnly` 分支与卸载 `destroy()`）与 `SplitPane.tsx`。
2. 实现 `pickerLogic.ts` 纯函数（唯一选择器生成与预检收窄、候选上下移动历史栈、矩形计算）并先写纯函数 Vitest 单测（唯一命中、`#id` 优先级、过滤 `active` 状态类、`↑` 不超 `body`、`↓` 回退原栈节点）。
3. 实现 `LeftPanel.tsx`（沙箱切换 `key` 重建、`onlyInScope` 置灰与说明、视图切换）与 `OverlayManager` 三色标记绘制（窗口裁剪、rAF 滚动重绘、浅灰提示/红标删除回调）。
4. 实现 `PickerOverlay.tsx`（浮条、chips 行、悬停块级高亮、捕获事件防跳转、`cleanups` 全清理与恢复 `savedOnlyInScope`）与 `RightPanel.tsx`（CodeMirror 编辑 + dirty 徽标重置 + `<iframe sandbox="">` 渲染预览）。
5. 实现 `MetricsStrip.tsx`（三段计数、差额归因 Popover 与快捷动作）并组装 `WorkbenchPage.tsx`/`App.tsx`/`main.tsx`（Context 注入 controller，5C 默认 `mockAdapter`）。
6. 执行完整 5C 质量门控：`tsc --noEmit`、`eslint .`、`vitest run`（含新增组件/集成测试：非点选 `onlyInScope` 同源一致、沙箱属性全排列无 `allow-scripts`、点选取消/退出 `cleanups` 清理、dirty 重置恢复）；执行 `pnpm --dir web build` 并计算首屏入口静态闭包 gzip 体积确认 ≤800KB、扫描 `dist` 无 CDN 静态资源引用。
7. 启动前端开发服务（先查 5180 端口 PID 归属，固定 `127.0.0.1:5180` `strictPort`），用 Chrome DevTools MCP 隔离上下文（无痕隔离）打开 `http://127.0.0.1:5180` 执行 5C 全链路视觉与交互冒烟（空态 4 示例零外网点击载入、URL Mock 转换、三档切换、点选正文/排除/撤销/全部重置、三色标记开关、右栏源码手改触发 dirty 确认、切渲染预览与导出下载事件触发）；检查 console 零错误、网络请求无外部 CDN 且全部图片/字体/JS 本地；按 1920×1080、1440×900、1280×800 与 900×800 截图归档后关闭服务与隔离上下文。

### 技术输入与交付

- **输入产物**：T-017 `render`/沙箱函数、T-018 导出器、T-019 controller/reducer/Mock、T-020 外围组件；5A/5B 原型与状态契约
- **历史关联**：无（首轮开发，无既有旧版本功能或历史返工任务）
- **输出产物**：`web/src/components/compare/CodeEditor.tsx`、`web/src/components/compare/SplitPane.tsx`、`web/src/components/compare/MetricsStrip.tsx`、`web/src/components/compare/LeftPanel.tsx`、`web/src/components/compare/RightPanel.tsx`、`web/src/components/compare/OverlayManager.ts`、`web/src/components/picker/pickerLogic.ts`、`web/src/components/picker/PickerOverlay.tsx`、`web/src/views/WorkbenchPage.tsx`、`web/src/App.tsx`、`web/src/main.tsx`、`web/src/components/picker/pickerLogic.test.ts`、`web/src/views/workbench.test.tsx`（计划路径以代码格式列出，待本任务执行时创建）
- **对接阶段**：步骤 5D 后端独立实现（并行后续）与步骤 6 真实接口替换整合

### 验证与验收

> 实现前列计划，执行后补实际结果。验证按 [project-rules.md](../../../rules/project-rules.md) 与 [tech-arch.md](../../../tech/tech-arch.md) 的分层工具矩阵执行，必验项与阶段反馈按 `22-stage-gates.md` 验收分工区分。

| 验收内容与依据 | 必验或阶段反馈 | 前置条件与验证步骤 | 预期结果 | 工具或确认人 | 实际结果与判定 | 证据或补证动作 |
|---|---|---|---|---|---|---|
| `pickerLogic` 选择器唯一收窄与粒度上下限正确（P0-10 用例 1/5 纯逻辑侧） | 必验（L1 技术） | Vitest jsdom 构造重复类名兄弟、`active` 状态类干扰、深层嵌套 span 样本运行 `buildUniqueSelector` 与 `adjustCandidate` | 返回选择器在 `boundary.querySelectorAll(sel)` 命中长度严格 =1 且等于目标节点；类名片段不含 `active`/`selected` 状态类；连续 ↑ 不超过 `body`（永不等于 `html`）；↓ 按 history 回退到之前子级 | Agent（Vitest） | 未验证（步骤 4 计划阶段，尚未执行） | 计划归档至 `docs/test/evidence/M1/M1-5C-r1/`；失败时保留原始命令输出/截图并登记 Bug 或差异，修复重跑后补证归档 |
| 左栏沙箱切换销毁重建与同源一致、三色覆盖与退出清理（P0-6 用例 2/5/6、P0-10 用例 7 前端侧） | 必验（L1 技术） | 在 jsdom 挂载 `<WorkbenchPage>`（或组件级 mock iframe load）触发 `onlyInScope` 开关、`markRemoved` 开关、进入/退出点选并 spy `addEventListener`/`removeEventListener` 配对；真实 Chrome 在 5180 实测 DOM | 任何状态下 iframe `sandbox` 不含 `allow-scripts` 且不同时含 `allow-same-origin` 与脚本权限；`sandbox` 从 `""` 切到 `'allow-same-origin'` 时 iframe 节点引用变化（`key` 前缀不同触发重建）；非点选 `onlyInScope` 开启时左栏数据源与 `convertedSourceHtml` 同源一致；退出点选后监听器 `add`/`remove` 配对清零、覆盖容器子节点为 0、恢复进入前 `onlyInScope` | Agent（Vitest + Chrome DevTools MCP） | 未验证（步骤 4 计划阶段，尚未执行） | 计划归档至 `docs/test/evidence/M1/M1-5C-r1/`；失败时保留原始命令输出/截图并登记 Bug 或差异，修复重跑后补证归档 |
| 5C Mock 全链路页面交互可用且构建/体积/CDN 门控达标（P0-6/P0-8/P0-9/P0-10 主流程 5C 验证） | 必验（L1+L2）+ 阶段反馈（L3 试用） | 运行 `tsc`/`eslint`/`vitest`/`vite build`；固定 5180 启动后用 Chrome 隔离上下文访问页面：点 4 内置示例（断外网语义下无外部请求）、提交 Mock URL、切三档、点选正文锁定+排除推广卡+撤销+重置、手改 Markdown 后改参数看确认弹窗、切预览与导出 `.md` 下载 | 全部静态检查与测试 exit 0；首屏入口静态闭包 gzip ≤800KB（CodeMirror 独立分包懒加载）；Chrome 交互流程走通、三色可区分、dirty 弹窗不确认不覆盖、导出事件触发文件名合法；console 零未捕获异常、网络面板零外部 CDN 请求；截图归档 | Agent（命令 + Chrome DevTools MCP 无痕隔离实测）+ 用户（5C 验收） | 未验证（步骤 4 计划阶段，尚未执行） | 计划归档至 `docs/test/evidence/M1/M1-5C-r1/`；失败时保留原始命令输出/截图并登记 Bug 或差异，修复重跑后补证归档 |

- **验证步骤**：真实浏览器验证统一使用 Chrome DevTools MCP 的独立 `isolatedContext`（无痕隔离环境），访问前用 `Get-NetTCPConnection -LocalPort 5180` 核实监听归属为本项目 Vite 进程，严禁占用或 kill 5173/8000 进程；验证结束关闭测试页、停止本服务并核对 5180 释放。
- **质量门控**：`pnpm --dir web exec tsc --noEmit`、`pnpm --dir web exec eslint .`、`pnpm --dir web test`、`pnpm --dir web build` 全部 exit 0；首屏静态资源 gzip ≤800KB；全页面零 `dangerouslySetInnerHTML`、零外部 CDN。
- **验收标准**：
  - `CodeEditor` 动态 `import()` 懒加载 CodeMirror 且卸载调用 `destroy()`，未安装/引入未声明依赖；首屏入口 gzip ≤800KB。
  - 左栏 `onlyInScope` 与非点选转换源同源一致，三色标记与点选操作按沙箱矩阵运行，所有状态下无 `allow-scripts`，退出点选监听与覆盖清零并恢复原视图。
  - 5C 以 Mock 适配器驱动完整工作台交互链路跑通（内置示例、三档、点选双子模式、dirty 保护、图片模式展示与导出触发），真实 Chrome 隔离环境截图证据归档至 `docs/test/evidence/M1/M1-5C-r1/`。
  - 5C 整阶段质量门控全过并提交用户验收（未通过前不进入 5D，遵循本计划整阶段 `5A→5B→5C→5D` 串行门控）。
- **基线证据**：无（非重构任务；前置需求与架构基线为已验收 PRD v0.7 与 `M1-3-r2` 技术架构 v1.1）
- **证据落点**：计划统一归档至工作区持久目录 `docs/test/evidence/M1/M1-5C-r1/`（未被 `.gitignore` 忽略，本地持久保留；任务执行后回填实际存在的报告、日志与截图链接，不将长期证据只放在 `%TEMP%` 或 `.artifacts/`）

### 待验证线索

- 2026-12-24 待验证线索：首屏入口静态闭包 gzip 实测值（步骤 3 选型实测 React+Radix+Tailwind 为 248.5 KB，本任务叠加 controller/页面壳后预计仍远低于 800 KB）；验证方式：构建后用脚本解析 `dist/.vite/manifest.json` 入口 `imports` 递归求和 gzip 字节并记录实测数。
- 2026-12-24 待验证线索：Firefox 最新两稳定版实机兼容性（本机若未安装 Firefox 则如实登记“Firefox 未实机验证”，不冒充通过）；验证方式：步骤 7/8 检查本机 Firefox 可用性，可用则抽查布局与下载，不可用列入测试报告未验证环境说明。

### 风险与恢复

- **风险**：沙箱从 `allow-same-origin` 原地改属性为 `""` 而不换 `key` 会导致浏览器沿用旧权限；必须依赖 `resolvePreviewSandbox` 的 `key` 前缀强制 React 卸载重建。
- **兼容性**：5C 页面默认走 `mockAdapter`，不影响后端独立开发；步骤 6 通过配置切换为真实 HTTP 适配器时页面组件无需改写（只换 controller 注入依赖与联调差异）。
- **回滚/恢复**：按任务快照恢复 T-020 完成时的 `src/`（保留 `state`、`core`、`api`），`App.tsx`/`main.tsx` 回退占位；或局部回退本任务文件并修正 import。

---

## 阶段完成结果

> 阶段完成时只记录实际产出与偏差；任务状态和阶段验收结论统一写入 [project-progress.md](../../project-progress.md)。

- **实际产出**：未执行（当前为步骤 4 任务拆解与开发计划阶段，本阶段尚未启动实施）
- **方案偏差**：无（尚未执行）
- **外溢发现**：无（步骤 4 计划阶段未开展本阶段业务实施）
- **遗留项**：无
- **验收摘要**：未提交（本阶段尚未进入实施；正式提交验收时按 `22-stage-gates.md` 第九节在本节追加当次验收摘要并关联进度文件中的稳定提交锚点，不覆盖历史修订摘要）
- **关联记录**：PRD [prd.md](../../../prd/prd.md)、技术架构 [tech-arch.md](../../../tech/tech-arch.md)、API 契约 [api-contract.md](../../../tech/api-contract.md)、开发环境 [dev-info.md](../../../info/dev/dev-info.md)、进度 [project-progress.md](../../project-progress.md)；当前无 CHG 或 Bug
