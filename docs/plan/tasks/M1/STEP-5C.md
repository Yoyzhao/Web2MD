# STEP-5C 前端开发

## 任务索引

- **里程碑**：M1
- **阶段**：5C
- **本轮基线**：无（首轮开发；前置已验收基线为冻结 PRD v0.7、技术架构 `v1.1` 与 API 契约 `v1.2`（第 1～5 节与数据字典承 `v1.1` 零改动，第 6 节随 `M1-5B-r2` 生效），不含旧版本交付 CHG）
- **进度入口**：[project-progress.md](../../project-progress.md)
- **项目拓扑**：分离式

## 阶段任务清单

| 任务 ID | 业务切片（如有） | 一句话范围 | 影响位置 | 详情 |
|---|---|---|---|---|
| T-007 | 工程初始化 | 初始化 `web/` Vite+React+TS 工程、22 项生产 + 14 项开发精确依赖与锁文件，配置 strictPort/ESLint 边界并通过 0 漏洞审计 | `web/package.json`、`web/pnpm-lock.yaml`、`web/pnpm-workspace.yaml`、`web/vite.config.ts`、`web/tsconfig.json`、`web/eslint.config.mjs` | [任务详情](#t-007) |
| T-008 | 类型与常量 | 实现 `types/models.ts`、`types/api.ts`、`core/constants.ts`（含完整 28 项设置默认值与超时/白名单常量）与 4 个内置示例 | `web/src/types/models.ts`、`web/src/types/api.ts`、`web/src/core/constants.ts`、`web/src/core/samples/` | [任务详情](#t-008) |
| T-009 | 流水线Step0-2 | 实现 `domHost`、`styleProbe` 与流水线 Step 0（数字字符串 uid）、Step 1（公式/媒体/tabMeta 抢救）与 Step 2（checkbox/样式保留清洗） | `web/src/core/domHost.ts`、`styleProbe.ts`、`core/pipeline/step0Base.ts`、`step1Extract.ts`、`step2Sanitize.ts`、`securityHtml.ts`、`types.ts` | [任务详情](#t-009) |
| T-010 | 流水线Step3-4 | 实现 Step 3（代码规范化/`<details>`/折叠长文签名预检恢复）与 Step 4（锁定按 `uid` 取 `workDoc`、B1 空基准防污染、B2 主标题唯一与三档范围） | `web/src/core/pipeline/step3CodeFold.ts`、`step4Scope.ts` | [任务详情](#t-010) |
| T-011 | 流水线Step5-6 | 实现基于 `tabMeta` 与 `StyleProbe` 的 Tab 策略、含 `denoiseHiddenFloat`/`denoiseFeatureDensity` 开关的隐藏/悬浮/特征去噪与排除规则 | `web/src/core/pipeline/step5Denoise.ts`、`step6Exclude.ts` | [任务详情](#t-011) |
| T-012 | 流水线Step7-8 | 实现 Step 7 回填/绝对化/样式与临时标记清理/零宽、Step 8 同源输出/归因去重/`StructureCounts` 计数与质量警告并完整串联 `runPipeline` | `web/src/core/pipeline/step7Normalize.ts`、`step8Output.ts`、`index.ts`、`pipelineMeta.ts` | [任务详情](#t-012) |
| T-013 | Turndown引擎 | 实现 `createTurndownService(settings)` 与 `convertHtmlToMarkdown`，落实 GFM 子插件独立挂载、自研删除线与防错列/复杂表互斥规则 | `web/src/core/turndown/factory.ts`、规则子文件与测试 | [任务详情](#t-013) |
| T-014 | 渲染与沙箱构造 | 实现任务列表 core rule、DOMPurify 消毒渲染与 5 键结构统计、左栏 `buildPreviewSrcdoc`/`resolvePreviewSandbox` 与右栏预览 srcdoc 包装 | `web/src/core/render/taskListRule.ts`、`markdownRenderer.ts`、`previewStyles.ts`、`previewDoc.ts`、`index.ts` | [任务详情](#t-014) |
| T-015 | 出处与图片映射 | 实现真实 `SourceMeta`/出处块生成剥离与精准替换，以及 `ImageSourceRef`（`key`）+ data 旁表、完整 `ImageAsset` 合并与跳过代码块词法替换 | `web/src/core/metadata/`、`web/src/core/images/` | [任务详情](#t-015) |
| T-016 | 转换门面 | 实现 `convertSourceDocument` 门面，将流水线、Turndown、出处块、图片 token 映射与渲染统计串成一次自洽调用 | `web/src/core/engine.ts` | [任务详情](#t-016) |
| T-017 | API 协议适配层 | 实现 `api/client.ts`（分接口超时、请求 strict/响应 strip 的 zod 校验、`ApiError`）、5 接口封装、`ApiAdapter` 接口与真实/Mock 两个适配器 | `web/src/api/client.ts` 等接口文件、`httpAdapter.ts`、`mockAdapter.ts`、`types.ts` | [任务详情](#t-017) |
| T-018 | 纯状态机与偏好 | 实现纯函数 `sessionReducer`（含 `SessionState` 顶层 `manualBackup`、原子图片 token 归并、点选快照回滚）与严格白黑名单 `prefs.ts` | `web/src/state/sessionReducer.ts`、`web/src/state/prefs.ts` | [任务详情](#t-018) |
| T-019 | 异步会话控制器 | 实现 `createSessionController` 编排输入提交、防抖重算、取消与序号守卫、图片 10 项子批调度和健康状态轮询 | `web/src/state/sessionController.ts` | [任务详情](#t-019) |
| T-020 | 基础对比面板 | 实现 `CodeEditor` 懒加载封装、基础 `LeftPanel`（预览/源码/`onlyInScope` 与沙箱重建）与 `RightPanel`（编辑/重置/沙箱渲染预览） | `web/src/components/compare/CodeEditor.tsx`、`LeftPanel.tsx`、`RightPanel.tsx` | [任务详情](#t-020) |
| T-021 | URL 最小工作台壳 | 实现 URL 输入面板（编码/内网开关/取消）、基础健康徽标与警告/错误条、三档与锁定基础展示、简洁粘贴框与最小 `WorkbenchPage` 接线 | `web/src/components/input/UrlInputPanel.tsx`、`components/feedback/` 基础组件、`views/WorkbenchPage.tsx`、`App.tsx`、`main.tsx` | [任务详情](#t-021) |
| T-027 | 导出核心 | 实现文件名清洗、存活终检（引用与文件严格集合相等）、`.md`/ZIP/单 HTML/目录直写与完整 `ExportArtifact.imageSummary` 5 键统计 | `web/src/core/export/`（fileName/liveness/exportMarkdown/exportZip/exportHtml/folderWrite/index） | [任务详情](#t-027) |
| T-028 | 输入与参数工具栏 | 实现三输入分段容器与文件/粘贴面板、完整配置工具栏（图片模式/三档/锁定/出处/导出组）与覆盖全量字段的高级设置抽屉 | `web/src/components/input/`（InputSection/FileInputPanel/PasteInputPanel）、`components/toolbar/`（ConfigToolbar/AdvancedDrawer） | [任务详情](#t-028) |
| T-029 | 导出弹窗与反馈 | 实现导出确认与下载中分支弹窗、图片失败明细（重试/移除）、空态 4 示例引导与完整警告动作分发组件 | `web/src/components/export/ExportDialogs.tsx`、`components/feedback/`（WarningSummary/EmptyGuide） | [任务详情](#t-029) |
| T-030 | 三色覆盖标记 | 实现父容器绝对定位三色覆盖层（严格按 `category` 9 枚举着色与交互）、坐标同步与虚拟化窗口裁剪，并接入 `LeftPanel` | `web/src/components/compare/OverlayManager.ts`、`LeftPanel.tsx`（标记开关集成增量） | [任务详情](#t-030) |
| T-031 | 可视化点选器 | 实现选择器唯一性预检与粒度栈纯函数、悬停高亮、点选操作条与排除 chips、双层防跳转事件与完整清理 | `web/src/components/picker/pickerLogic.ts`、`PickerOverlay.tsx` | [任务详情](#t-031) |
| T-032 | 工作台完整组装 | 实现 `MetricsStrip` 漏斗组件与组装全部输入/工具栏/弹窗/覆盖层/点选/对比面板，跑通 5C 质量门控与 Chrome 走查提交 5C 整阶段验收 | `web/src/components/compare/MetricsStrip.tsx`、`SplitPane.tsx`、`views/WorkbenchPage.tsx`（完整组装）与 5C 验收记录 | [任务详情](#t-032) |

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
- 创建 `web/src/types/turndown-plugin-gfm.d.ts`（声明 `gfm`/`tables`/`strikethrough`/`taskListItems` 导出类型）与最小占位入口（仅用于验证工程编译，正式页面在 T-032 替换）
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

本任务产出 `web/` 工程与工具链 → T-008～T-032 全部前端源码在其内开发 → 质量门控（`tsc`/`eslint`/`vitest`/`vite build`/`pnpm audit`）被后续所有 5C 任务与步骤 6/7/8 复用。

#### 实现说明

- 精确版本严格逐项对齐 `dev-info.md` 2.2 节：生产 `dependencies` 恰 22 项——`react@19.3.1`、`react-dom@19.3.1`、`lucide-react@1.96.0`、6 项 Radix（`react-checkbox@1.4.6`、`react-dialog@1.3.6`、`react-popover@1.4.1`、`react-radio-group@1.5.6`、`react-select@2.5.1`、`react-tooltip@1.5.1`）、8 项转换渲染导出库（`turndown@7.2.5`、`turndown-plugin-gfm@1.0.2`、`@mozilla/readability@0.6.0`、`markdown-it@15.2.1`、`dompurify@3.5.2`、`yaml@2.9.1`、`fflate@0.8.4`、`zod@4.6.7`）、5 项 CodeMirror 子包（`@codemirror/commands@6.11.2`、`@codemirror/lang-html@6.4.12`、`@codemirror/lang-markdown@6.5.3`、`@codemirror/state@6.7.6`、`@codemirror/view@6.44.4`）。（版本修订说明：`lucide-react` `1.94.0→1.96.0` 与 `markdown-it` `15.2.0→15.2.1` 原 `M1-3-r2` 为 `1.94.0`/`15.2.0`，2026-12-25 经用户选择采纳随 `CHG-20261225-01` / `M1-3-r3` 候选同步，满 24h 冷静期且零豁免；`M1-3-r3` 经 L3 验收通过后为正式生效基线。）
- 开发 `devDependencies` 恰 14 项——9 项构建/样式/类型（`tailwindcss@4.3.5`、`vite@8.4.6`、`@vitejs/plugin-react@6.4.0`、`@tailwindcss/vite@4.3.5`、`typescript@5.9.3`、`@types/node@24.19.5`、`@types/react@19.3.4`、`@types/react-dom@19.3.0`、`@types/turndown@5.0.6`）与 5 项检查测试（`eslint@10.17.0`、`@eslint/js@10.0.1`、`typescript-eslint@8.77.0`、`vitest@5.1.2`、`jsdom@31.3.0`）。写入后用脚本断言两组键集合与上述清单逐项相等。（`vite` `7.3.8→8.4.6` 与 `@vitejs/plugin-react` `5.2.0→6.4.0` 为 `CHG-20261225-01` / `M1-3-r3` 已生效同步项；另 `package.json` `engines.node` 由 `>=22.0.0` 收紧为 `>=22.22.2`，`typescript@5.9.3`、22+14 分组与 `pnpm-workspace.yaml` 配置保持不变。）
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
- **对接阶段**：5C 全部后续任务（T-008～T-032）的编译、测试与构建底座

### 验证与验收

> 实现前列计划，执行后补实际结果。验证按 [project-rules.md](../../../rules/project-rules.md) 与 [tech-arch.md](../../../tech/tech-arch.md) 的分层工具矩阵执行，必验项与阶段反馈按 `22-stage-gates.md` 验收分工区分。

| 验收内容与依据 | 必验或阶段反馈 | 前置条件与验证步骤 | 预期结果 | 工具或确认人 | 实际结果与判定 | 证据或补证动作 |
|---|---|---|---|---|---|---|
| 前端依赖清单与已确认精确版本完全一致，含 `tailwindcss` 在 dev 且 24h 冷静期零豁免（确认项 1 / S1） | 必验（L1 技术） | 用 Python/Node 脚本读取 `package.json` 与 `pnpm-workspace.yaml` 对比基线清单，检查版本前缀与豁免键 | 版本逐项等于精确基线、无 `^`/`~`；`tailwindcss@4.3.5` 在 `devDependencies`；`dependencies`/`devDependencies` 项数与基线一致；`minimumReleaseAge` 为 1440 且无 `minimumReleaseAgeExclude` | Agent（脚本断言） | 已通过（L1 技术）：脚本从 `dev-info.md` 2.2 节解析并与 T-007 实现说明独立清单交叉核对一致，`package.json` 中 `dependencies` 恰 22 项、`devDependencies` 恰 14 项且逐包版本等于精确基线（无 `^`/`~` 等范围符）；`tailwindcss@4.3.5` 在 `devDependencies`；`pnpm-workspace.yaml` 配置 `minimumReleaseAge: 1440` 且零 `minimumReleaseAgeExclude` 豁免、`allowBuilds` 仅含 `esbuild: true`；`packageManager` 为 `pnpm@12.23.0`，安装过程未修改用户全局 registry 配置。**2026-12-25 Vite 8 工具链重验（CHG-20261225-01 / M1-3-r3 候选，T-007 曾退回 `开发中` 重跑门控后恢复 `已完成`）：已通过（L1 技术）**——脚本断言 22 项生产（含 `lucide-react@1.96.0`、`markdown-it@15.2.1`）与 14 项开发（含 `vite@8.4.6`、`@vitejs/plugin-react@6.4.0`、`typescript@5.9.3`、`tailwindcss@4.3.5`）精确相等、无 `^`/`~`；`engines.node` 已收紧为 `>=22.22.2`；`pnpm-workspace.yaml`、`vite.config.ts`、`tsconfig.json`、`eslint.config.mjs` 与 Git `HEAD` 无差异（`git diff --quiet` 通过），零豁免与 `allowBuilds: { esbuild: true }` 原样保留 | [t007-baseline-deps.json](../../../test/evidence/M1/M1-5C-r1/t007-baseline-deps.json)、[t007-verification.json](../../../test/evidence/M1/M1-5C-r1/t007-verification.json)、[t007-r3-verification.json](../../../test/evidence/M1/M1-3-r3/t007-r3-verification.json)、`web/package.json` |
| 供应链审计 0 已知漏洞且冻结锁文件可重复安装 | 必验（L1 技术） | 在 `web/` 执行 `pnpm audit --registry=https://registry.npmjs.org` 与 `pnpm install --frozen-lockfile` | 两条命令 exit 0，audit 输出 `No known vulnerabilities found` | Agent（命令行） | 已通过（L1 技术）：首次 `pnpm install --registry=https://registry.npmjs.org` 44.2s 成功生成 `web/pnpm-lock.yaml`（298 个包解析，`esbuild` postinstall 按白名单执行完成）；随后 `pnpm install --frozen-lockfile` 复装 exit 0（3.67s 锁文件一致）；`pnpm audit --registry=https://registry.npmjs.org` exit 0 且输出精确为 `No known vulnerabilities found`。**2026-12-25 Vite 8 工具链重验（M1-3-r3 候选）：已通过（L1 技术）**——在 Node 24（`v24.22.3`）下经 corepack 驱动 pnpm `12.23.0` 执行 `install --no-frozen-lockfile` 重生成锁文件后，`install --frozen-lockfile` exit 0（输出 `✓ Lockfile passes supply-chain policies`，含 24h 冷静期校验）且 `audit --registry=https://registry.npmjs.org` exit 0 输出 `No known vulnerabilities found`；锁文件项目包条目由 368 减至 321（净减 47），`rolldown` 解析 `1.6.0`，含 `babel` 条目 23→0，`esbuild@0.28.2` 作为 Vite 8 optional peer 保留（`allowBuilds` 覆盖有效） | [t007-pnpm-install.log](../../../test/evidence/M1/M1-5C-r1/t007-pnpm-install.log)、[t007-frozen-install.log](../../../test/evidence/M1/M1-5C-r1/t007-frozen-install.log)、[t007-pnpm-audit.log](../../../test/evidence/M1/M1-5C-r1/t007-pnpm-audit.log)、[install-frozen.log](../../../test/evidence/M1/M1-3-r3/gates/install-frozen.log)、[pnpm-audit.log](../../../test/evidence/M1/M1-3-r3/gates/pnpm-audit.log)、`web/pnpm-lock.yaml` |
| TS strict、ESLint 边界与 Vite 固定端口配置生效（NFR 3.4 / ADR-003） | 必验（L1 技术） | 运行 `pnpm --dir web exec tsc --noEmit`、`pnpm --dir web exec eslint .`、`pnpm --dir web build`；检查 `vite.config.ts` 配置项并临时写入一个跨边界 import 测试 ESLint 拦截后删除该测试文件 | tsc、eslint、build 均 exit 0；故意写的 `core` import `react` 被 ESLint 报错拦截；`strictPort` 为 `true`、`port` 为 5180 | Agent（命令行与负向测试） | 已通过（L1 技术）：`tsc --noEmit -p tsconfig.json`、`eslint .`、`pnpm build`（`tsc && vite build`）与 `vitest run`（smoke 测试）全部 exit 0；负向实测临时写入 `src/core` 内 `import React from 'react'` 被 ESLint `no-restricted-imports` 拦截（exit 1），临时写入 JSX `dangerouslySetInnerHTML` 被 `no-restricted-syntax` 拦截（exit 1），探针文件测后均已删除；`vite.config.ts` 实测含 `host: '127.0.0.1'`、`port: 5180`、`strictPort: true`、`/api` 代理 `http://127.0.0.1:18080` 且 `changeOrigin: false`、`build.manifest: true`、`build.target: 'es2022'`；`web/dist` 已生成且 `.vite/manifest.json` 存在、全部 html/js/css 零外部 CDN 域名引用。**2026-12-25 Vite 8 工具链重验（M1-3-r3 候选）：已通过（L1 技术）**——在 Node `v24.22.3` 下 `typecheck`、`lint`、`vitest run`（18 文件 147/147）、`build`（`tsc` 加 `vite build`，Vite 内部构建 346ms）全 exit 0；`vite.config.ts` 与 `tsconfig.json`、`eslint.config.mjs` 对 `HEAD` 零改动；两条 ESLint 负向探针再次实测 exit 1 拦截并测后删除；`dist` `.vite/manifest.json` 7 条目、5 个动态分包、HTML 外部 CDN 为 0、入口 gzip `258,753 B`（低于 800 KB 预算）；另在隔离动态端口 dev/preview 与运行中的 `http://127.0.0.1:5180`（已重启核实进程内跑 Vite `8.4.6`，PID `37192`）用无痕 Chrome 验证核心链路全过且 Markdown 输出与 Vite 7.3.8 基线逐字节一致，后端 `pytest` 113/113、`ruff`、`mypy` 全 exit 0 | [t007-verification.json](../../../test/evidence/M1/M1-5C-r1/t007-verification.json)、[t007-r3-verification.json](../../../test/evidence/M1/M1-3-r3/t007-r3-verification.json)、[gate-results.json](../../../test/evidence/M1/M1-3-r3/gate-results.json)、[t007-negative-eslint.log](../../../test/evidence/M1/M1-3-r3/t007-negative-eslint.log)、[dist-stats.json](../../../test/evidence/M1/M1-3-r3/dist-stats.json)、[browser-running-5180.json](../../../test/evidence/M1/M1-3-r3/browser-running-5180.json) |

- **验证步骤**：命令统一在 PowerShell 7 下执行；需要验证 dev server 启动时先检查 5180 端口监听 PID，确认未被非目标进程占用后启动，验证完停止本任务进程并核对端口已释放，绝不触碰 5173/8000。
- **质量门控**：`pnpm install --frozen-lockfile`、`pnpm audit --registry=https://registry.npmjs.org`、`tsc --noEmit`、`eslint .`、`vite build` 全部 exit 0。
- **验收标准**：
  - `web/package.json` 精确依赖与已验收基线一致，`pnpm-lock.yaml` 已生成且通过冻结复装。
  - `minimumReleaseAge: 1440` 零豁免生效，`pnpm audit` 对官方 registry 返回 0 已知漏洞。
  - TS 严格配置与 ESLint 模块边界/禁 `dangerouslySetInnerHTML` 规则真实生效（负向用例可触发报错），构建产物无 CDN 外链。
- **基线证据**：无（非重构任务；前置需求与架构基线为已验收 PRD v0.7 与 `M1-3-r2` 技术架构 v1.1）
- **证据落点**：原始执行统一归档至工作区持久目录 `docs/test/evidence/M1/M1-5C-r1/`（位于工作区持久证据目录、未被 .gitignore 忽略；任务执行后回填实际报告、日志与证据链接，临时目录禁用规则遵循 Skill 长期证据归档约定）；2026-12-25 Vite 8 工具链重验（`CHG-20261225-01` / `M1-3-r3`）的可复跑脚本、门控日志、JSON 与验收快照持久归档至工作区 `docs/test/evidence/M1/M1-3-r3/`（索引见 [t007-r3-verification.json](../../../test/evidence/M1/M1-3-r3/t007-r3-verification.json) 与 [vite8-toolchain-upgrade-research.md](../../../tech/research/vite8-toolchain-upgrade-research.md)）

### 待验证线索

- 2026-12-24 待验证线索：首次在工作区 `web/` 执行 `pnpm install` 生成 `pnpm-lock.yaml` 时，本机代理/网络下 npmjs registry 元数据拉取与 `minimumReleaseAge: 1440` 判定耗时及完整性；验证方式：安装命令实测记录输出与退出码，若遇镜像网络抖动保持官方 registry 有限重试，不关闭冷静期。
- 2026-12-25 仅建议域观察（不在本轮修改代码）：`browser-smoke.cjs` 探针含 `disabled` 属性的 checkbox 样本在 Turndown Markdown 中输出为普通列表文本（`-   已完成事项甲`）而非 `- [x]`，Vite 7.3.8 基线 `C-B0` 与 Vite `8.4.6` 输出逐字节一致（同一 SHA256），证实为既有行为而非 Vite 8 回归；具体所处清洗/Turndown 环节未在本轮定位，建议后续单独核查任务列表输出契约时检查。另：本机 `D:\.nodejs\pnpm.exe` 固定子进程到 Node `v22.14.0`（即使外层 PATH 首位为 Node 24），跑 `test`/`build` 需按 `dev-info.md` 第 4 节使用 Node 24 经 corepack 驱动 pnpm。

### 风险与恢复

- **风险**：若只照抄某行文字而漏掉 Radix 或类型子包导致项数不足 22/14，或误把 `tailwindcss` 放入 dependencies。
- **兼容性**：首次创建 `web/` 工程文件，无旧代码兼容问题；不修改用户全局 npm/pnpm 配置。
- **回滚/恢复**：删除本任务新建的 `web/` 配置文件、`package.json`、`pnpm-lock.yaml`、`node_modules` 与 `src` 占位文件即可回到空骨架状态（仅删本任务创建且路径校验在 `web/` 内的目录）。

<a id="t-008"></a>
## 领域类型、请求/响应 zod 模型、集中常量与内置示例（对齐数据字典）

任务 ID：T-008

### 目标与边界

#### 目标
提供与 `api-contract.md` v1.2 数据字典字段 100% 一致的类型叶子层与常量源，杜绝后续模块字段名漂移。

#### 范围内
- `types/models.ts`：`SourceDocument`（含 `documentId`/`inputUrl`/`fileName`/`resourceSetId` 等数据字典 11 字段）、`ConversionSettings`（数据字典全部 **28 字段**含 `preset`/`denoiseHiddenFloat`/`denoiseFeatureDensity`）、`ConversionResult`（严格 **9 字段**：`rawBodyMarkdown`/`metadataBlock`/`metadataLength`/`markdown`/`isDirty`/`metrics`/`removedRegions`/`sourceMeta`/`warnings`）、`FunnelMetrics`（`original`/`source`/`markdown` 三个 `StructureCounts` + `pipelineMs`/`turndownMs`/`totalMs`）、`StructureCounts`（`images`/`tables`/`codeBlocks`/`headings`/`textChars`）、`RemovedRegion`（4 字段）、`SourceMeta`（5 字段）、`ImageSourceRef`（`{ type: 'url'|'data'|'resource', key: string }`）、`ImageAsset`（**严格 12 字段**：`imageId`/`sourceRef`/`originalUrl`/`localPath`/`mimeType`/`ext`/`byteSize`/`resourceId`/`previewUrl`/`status`/`errorCode`/`errorMessage`）、`QualityWarning`（12 code × 5 action）、`ExportArtifact`（**9 字段**含 `imageSummary` 5 键 `localReady`/`embedded`/`keptOnline`/`removed`/`inlinedBytes`）、`PrefsSchema` 与 `UiPrefs` 类型
- `types/api.ts`：按接口与数据字典编写 5 接口 Request/Response `zod` schema（`HealthResponse` 含 `apiVersion`；`FetchResponse.title` 为 `string | null`；`ImageItemResult` **11 字段**含 **`relativePath`/`fromCache`** 与 `error` 子对象；`ImageBatchResponse` 含 **`batchId`**；`WarningItem` `code` 为 9 枚举联合类型）——**请求 schema 用 `.strict()` 拒绝未知请求键；响应 schema 默认剥离（strip）未知键但严格校验全部已知必填字段/类型/枚举**（对齐契约 2.6 向前兼容规则）；定义 `ErrorBodySchema`（`error` 严格四键，`details` 默认 `{}` 不为 null，`requestId` 必填非空 `string`）
- `PrefsSchema` 精确白名单（`z.object(...).strict()`）：24 个转换偏好键（`contentMode`/`metadataStyle`/`preset`/`headingStyle`/`bulletListMarker`/`codeBlockStyle`/`emDelimiter`/`strongDelimiter`/`linkStyle`/`linkReferenceStyle`/`hr`/`tables`/`strikethrough`/`taskListItems`/`keepImages`/`removeEmptyLinks`/`keepMathLatex`/`smartCodeBlock`/`tableSafety`/`stripZeroWidth`/`keepAllTabs`/`keepMediaPlaceholders`/`denoiseHiddenFloat`/`denoiseFeatureDensity`）+ 4 个界面偏好键（`splitRatio`（0.2～0.8 默认 0.5）/`leftView`/`rightView`/`onlyInScope`），绝不包含黑名单键
- `core/constants.ts`：`CONTENT_MODES`、`NOISE_CLASS_TOKENS`、`MEDIA_HOST_ALLOWLIST`、`PIPELINE_LIMITS`、`IMAGE_LIMITS`（前端子批大小 **10**、上限 200、跨子批累计 100MB）、`API_CLIENT_TIMEOUTS`（按接口毫秒数：health **2000**、fetch **18000**、files **35000**、images **150000**、resource **15000**）、`HEALTH_POLL_INTERVAL_MS = 5000`、`PREF_STORAGE_KEY = 'web2md:prefs:v1'` 与 `createDefaultSettings()`（28 字段默认值精确：含 `preset: 'default-gfm'`、`emDelimiter: '_'`、`linkReferenceStyle: 'full'`、`denoiseHiddenFloat: true`、`denoiseFeatureDensity: true`、`bulletListMarker: '-'`、`keepAllTabs: false`）及 `createDefaultUiPrefs()`（`splitRatio: 0.5`、`leftView: 'preview'`、`rightView: 'markdown'`、`onlyInScope: true`）
- `core/samples/` 4 个内置示例（普通代码表格文章、任务列表引用、多广告/浮窗/侧栏+懒加载图、公式+多系统 Tab 行号+折叠 FAQ+白名单媒体）并额外提供 1 个贴近真实复杂网页的测试 fixture（多栏嵌套、内联 `<style>` 类隐藏、相对链接与懒加载图）供流水线/URL 链路测试复用

#### 范围外
- 不实现任何流水线/Turndown/网络逻辑；`types` 与 `constants` 不得 import React 或业务模块
- 不在 `PrefsSchema` 中包含 `allowPrivate`/`imageMode`/`includeSelector`/`includeTargetUid`/`pickedExcludeStack`/`customCssSelectors`/`html`/`markdown`

#### 不变项（重构任务必填）
- 无（非重构任务）

### 技术方案

#### 影响位置
- **页面/组件/状态**：无
- **服务端路由/服务/API**：`types/api.ts` 与后端 `/api/v1` JSON 键名（camelCase）及 v1.2 第 6 节规则一致
- **数据模型/迁移/存储**：`types/models.ts`（TS 类型与 zod）、`core/constants.ts`

#### 模块协作（新增模块或跨模块时按需填写）

本任务为纯叶子模块 → 被流水线、Turndown、render、metadata/images、engine、api、state 与 UI 全量依赖。

#### 实现说明

- 先用 Python 脚本从 `api-contract.md` 数据字典导出 `ConversionSettings`/`ConversionResult`/`ImageAsset`/`ImageItemResult`/`RemovedRegion`/`ExportArtifact`/`FunnelMetrics` 的精确字段名 JSON 基线，开发测试脚本直接读取该基线比对 TS 类型/schema 键集合，保证机械一致。
- `RemovedRegion.category` 类型定义为 9 个字面量联合：`manual`/`manual-css`/`outside-lock`/`scope`/`hidden`/`float`/`feature`/`link-density`/`structure`；`uid` 类型为 `string`（约定纯数字字符串）。
- `ImageAsset` 初始默认值按数据字典 `必填/默认值` 列：非 ready 时 `localPath`/`mimeType`/`ext`/`resourceId`/`previewUrl`/`errorCode`/`errorMessage` 为 `null`、`byteSize` 为 `0`、`status` 默认 `'pending'`。

#### 权威文档引用
- **API 契约**：[api-contract.md](../../../tech/api-contract.md) v1.2 数据字典、第 2.6/4/5 节与第 6 节（5B 细化规则）
- **技术架构**：[tech-arch.md](../../../tech/tech-arch.md) 2.3 节 `types`/`constants` 签名、5.2 节默认参数、8.3 节白名单
- **环境事实**：[dev-info.md](../../../info/dev/dev-info.md) 第 1～5 节与第 7 节（精确版本、目录入口、命令、固定端口 5180/18080、环境变量键名）
- **项目规则**：[project-rules.md](../../../rules/project-rules.md) 第 1～4 节（北极星最高准则、术语、技术栈与转换正确性硬约束、安全与数据边界）

### 实施步骤

1. 运行数据字典字段抽取脚本保存字段基线 JSON 到测试 fixture（用于自动比对）。
2. 实现 `types/api.ts`（请求 `.strict()`、响应默认 strip、错误体 schema）与 `types/models.ts`（全部实体类型与 `PrefsSchema` 精确白名单）。
3. 实现 `core/constants.ts` 常量与 `createDefaultSettings()`/`createDefaultUiPrefs()`，编写 `core/samples/` 示例与复杂测试 fixture。
4. 编写 Vitest 单测核对字段键集合与基线 JSON 完全相等、默认值精确、请求 strict 拒未知键而响应 strip 剥离未知键、`PrefsSchema` 拒绝黑名单键与超范围 `splitRatio`，跑通 `tsc`/`eslint`/`vitest`。

### 技术输入与交付

- **输入产物**：T-007 工程环境；`api-contract.md` v1.2 与 5B 冻结 `design-spec.md`
- **历史关联**：无（首轮开发，无既有旧版本功能或历史返工任务）
- **输出产物**：`web/src/types/models.ts`、`web/src/types/api.ts`、`web/src/core/constants.ts`、`web/src/core/samples/index.ts`、`web/src/types/models.test.ts`、`web/src/core/constants.test.ts`（计划路径以代码格式列出，待本任务执行时创建）
- **对接阶段**：全部前端核心与状态/API 模块

### 验证与验收

> 实现前列计划，执行后补实际结果。验证按 [project-rules.md](../../../rules/project-rules.md) 与 [tech-arch.md](../../../tech/tech-arch.md) 的分层工具矩阵执行，必验项与阶段反馈按 `22-stage-gates.md` 验收分工区分。

| 验收内容与依据 | 必验或阶段反馈 | 前置条件与验证步骤 | 预期结果 | 工具或确认人 | 实际结果与判定 | 证据或补证动作 |
|---|---|---|---|---|---|---|
|模型字段集合与数据字典机械比对零差集（重点 5 实体）|必验（L1 技术）|Vitest/脚本提取各 zod schema 的 shape 键集合（或模型序列化键）与数据字典基线 JSON 比对|`ConversionResult`(9)、`ImageAsset`(12)、`ImageItemResult`(11)、`RemovedRegion`(4)、`ExportArtifact`(9)、`ConversionSettings`(28) 对称差均为 0；`ImageItemResult` 含 `relativePath`/`fromCache`、结果含 `rawBodyMarkdown`|Agent（Vitest + Python 基线脚本）| 已通过（L1 技术）：21 个实体 zod schema 键集合与数据字典机械提取基线对称差全部为 0；ConversionResult(9 含 rawBodyMarkdown)、ImageAsset(12 含 sourceRef.key)、ImageItemResult(11 含 relativePath/fromCache)、RemovedRegion(4)、ExportArtifact(9 含 5 键 imageSummary)、ConversionSettings(28) 精确相符，expectTypeOf 编译期检查同步通过（Vitest 3 文件 17 测试全过；首跑漏导出 ConversionResultSchema 已归档 first-run 日志并修复） | [t008-verification.json](../../../test/evidence/M1/M1-5C-r1/t008-verification.json)、[t008-dict-baseline.json](../../../test/evidence/M1/M1-5C-r1/t008-dict-baseline.json)、[t008-vitest.log](../../../test/evidence/M1/M1-5C-r1/t008-vitest.log) |
|请求 strict 与响应 strip 行为符合契约 2.6，错误体 schema 非空约束生效|必验（L1 技术）|传入多余键请求对象与多余键合法响应对象、含 `requestId: null` 或 `details: null` 的错误体分别测试 `safeParse`|请求 schema 拒绝多余键；响应 schema 通过并剥离多余未知键；`ErrorBodySchema` 拒绝 `null` requestId/details|Agent（Vitest）| 已通过（L1 技术）：FetchRequest/ImageDownloadItem/ImageDownloadRequest 等请求 schema .strict() 全部拒绝多余键（clientKey 重复亦拒）；FetchResponse/HealthResponse/ImageItemResult/ImageBatchResponse 等响应默认 strip 剥离未知键且严格校验必填、条件非空与 ready+failed=total 等跨字段不变量；ErrorBodySchema 拒绝 requestId:null/'' 与 details:null，剥离多余键后 error 严格 4 键 | [t008-vitest.log](../../../test/evidence/M1/M1-5C-r1/t008-vitest.log)、[t008-verification.json](../../../test/evidence/M1/M1-5C-r1/t008-verification.json) |
|默认值、`PrefsSchema` 白黑名单与客户端超时常量正确|必验（L1 技术）|断言 `createDefaultSettings()` 28 键默认值与 `PrefsSchema` 对黑名单键/非法 `splitRatio` 拒绝行为及超时数值|两个去噪开关默认 `true`、`preset` 默认 `'default-gfm'`；黑名单键（含 `allowPrivate`/`imageMode`）全被拒；超时分别为 2000/18000/35000/150000/15000ms|Agent（Vitest）| 已通过（L1 技术）：createDefaultSettings() 恰 28 键（denoiseHiddenFloat/denoiseFeatureDensity=true、preset='default-gfm'、bulletListMarker='-'、keepAllTabs=false 等逐项断言）；PrefsSchema.strict() 28 白名单拒绝 allowPrivate/imageMode/includeSelector 等 15 个黑名单键及 splitRatio<0.2/>0.8；超时精确 2000/18000/35000/150000/15000ms；4 个内置示例与 1 个复杂 fixture 契约校验通过 | [t008-verification.json](../../../test/evidence/M1/M1-5C-r1/t008-verification.json)、[t008-eslint.log](../../../test/evidence/M1/M1-5C-r1/t008-eslint.log)、[t008-tsc.log](../../../test/evidence/M1/M1-5C-r1/t008-tsc.log) |

- **验证步骤**：在对应包工作目录执行测试与静态检查，测试临时文件用受控临时目录并在结束后清理；浏览器验证使用独立隔离环境。
- **质量门控**：`tsc --noEmit`、`eslint .`、`vitest run` 全部 exit 0。
- **验收标准**：
  - 全部共享实体与 API schema 的字段集合经数据字典机械比对零差集，且实现请求 strict/响应 strip 分离。
  - `PrefsSchema` 白黑名单、`createDefaultSettings` 28 字段与超时/常量全部集中且通过测试。
- **基线证据**：无（非重构任务；前置需求与架构基线为已验收 PRD v0.7 与 `M1-3-r2` 技术架构 v1.1）
- **证据落点**：计划统一归档至工作区持久目录 `docs/test/evidence/M1/M1-5C-r1/`（位于工作区持久证据目录、未被 .gitignore 忽略；任务执行后回填实际报告、日志与证据链接，临时目录禁用规则遵循 Skill 长期证据归档约定）

### 待验证线索

- 2026-12-24 待验证线索：无额外未证实假设；实现阈值与行为以已验收 PRD、tech-arch 与 api-contract 数据字典为准。

### 风险与恢复

- **风险**：局部实现偏差导致与契约不一致。
- **兼容性**：无（首轮开发，严格遵循已冻结共享契约）。
- **回滚/恢复**：回退本任务新增文件或按本任务前快照恢复对应改动文件，保留验证证据。

<a id="t-009"></a>
## 流水线准备段：离屏宿主、`StyleProbe` 与 Step 0–2（基准/uid/抢救/清洗）

任务 ID：T-009

### 目标与边界

#### 目标
交付可挂载离屏禁脚本渲染树并完成 Step 0～2 的单一内聚准备模块，产出干净的 `workDoc` 与抢救元数据上下文。

#### 范围内
- `core/domHost.ts`：`PipelineDomHost` 接口与 `createBrowserIframeDomHost(container)`——固定 `1280×800` 离屏 iframe（`sandbox='allow-same-origin'` 仅此令牌，严禁 `allow-scripts`），外层容器只用负坐标移出屏幕（`position:fixed; left:-10000px; top:0; pointer-events:none`，**严禁 `display:none`/`visibility:hidden`/`opacity:0`**），`srcdoc` 单次挂载原地修改、`dispose` 完整移除清理
- `core/styleProbe.ts`：`ElementStyleSnapshot`（`display`/`visibility`/`contentVisibility`/`opacity`/`position`/`top`/`bottom`/`left`/`right`/`width`/`height`）、`StyleProbe` 接口、`createBrowserStyleProbe(win)`（批量先读后写采集快照）与 `createSnapshotMapStyleProbe(map)`（测试注入用）
- Step 0（`step0Base.ts` + `securityHtml.ts`）：解析 `sourceDoc`；`baseUrl` 优先级 `input.baseUrl`（接口 `finalUrl`/来源基准）> 原 HTML 合法 http(s) `<base href>` > 来源 URL，全空保持 `''` 不伪造；合法 `baseUrl` 时在 `head` 最前插 `<base href>`；挂载前在 srcdoc 副本剥离 `<script>`/`on*`/`srcdoc` 属性与原 `meta[http-equiv]` 并在 `<head>` 首位 DOM 插入 CSP meta（`script-src 'none'; object-src 'none'`），**为全部元素分配纯数字字符串 `data-w2m-uid`（`'1'..'N'`，非 `'u-1'`）**，深克隆 `workDoc` 挂载到 `domHost`（两树共享 `uid`，`sourceDoc` 保留供对照）
- Step 1（`step1Extract.ts`）：① 公式提取（`keepMathLatex` 开时 KaTeX annotation/MathML、MathJax `alttext`/annotation/`script[type='math/tex']` 原位替换为带 `data-w2m-math`（行内 `'inline'`/块级 `'block'`）与 `data-tex` 的可读回退占位节点；关闭时仍删 `.katex-html` 防叠字）；② 媒体占位（`keepMediaPlaceholders` 开时 `<video>`/`<audio>`/白名单域 `<iframe>` 原位替换为 `<blockquote>` 链接块，hostname 后缀安全匹配 `MEDIA_HOST_ALLOWLIST`；非白名单 iframe 移除计数供警告）；③ `tabMeta` 快照（删按钮前遍历 `[role='tablist']`/`[role='tab']`，按面板元素 `uid` 存 `{ groupKey, label, selected, order }`，`groupKey` 用 `tablist` 的 `uid`）
- Step 2（`step2Sanitize.ts`）：在已挂载 `workDoc` 原地删除 `script`/`noscript`/`template`/`meta`、未占位 `iframe`/`object`/`embed`、装饰小 `svg`、HTML 注释、`on*` 与 `srcdoc` 属性、非 checkbox `<input>` 与非 Tab 按钮/表单控件；**严格豁免 `<input type='checkbox'>`（保留 `type`/`checked`/`disabled`）**；已建 `tabMeta` 的 `tablist` 容器整体移除；**保留 `<base>`、`<style>`、`<link rel='stylesheet'>` 到 Step 7**
- `core/pipeline/types.ts`：`PipelineInput`/`PipelineDeps`（含 `domHost`/`styleProbe`/`onProgress`/`signal`）/`PipelineContext`/`PipelineOutput` 共享类型（本任务定义类型骨架，T-012 补齐 `runPipeline`）

#### 范围外
- 不实现 Step 3～8 规则（归后续流水线段任务）
- **Step 1/2 删除 script/meta/iframe 等基础清理只记录 `nonWhitelistIframeCount`/统计数到上下文供警告，绝不写入 `removedRegions` 可视标记列表**（`removedRegions` 只收契约 9 类有视觉归因的区域）
- 不在流水线业务代码中直接调用 `getComputedStyle`/`getBoundingClientRect`（统一经 `deps.styleProbe`）

#### 不变项（重构任务必填）
- 无（非重构任务）

### 技术方案

#### 影响位置
- **页面/组件/状态**：无（`domHost` 仅挂载负坐标离屏容器）
- **服务端路由/服务/API**：无
- **数据模型/迁移/存储**：内存 `sourceDoc`/已挂载 `workDoc`、`tabMeta: Map<string, TabMetaEntry>`、非白名单 iframe 统计与 `data-w2m-math` 占位

#### 模块协作（新增模块或跨模块时按需填写）

本任务输出准备完成的 `workDoc`（含 `<base>`/`<style>`、纯数字 `uid`、`tabMeta` 与非白名单 iframe 统计）→ 直接交给流水线范围段 T-010。

#### 实现说明

- `uid` 用单调递增整数计数 `String(i)`（从 `'1'` 开始），满足数据字典 `非空数字字符串` 与 `tech-arch.md` L652；`RemovedRegion.uid` 引用同一值。
- `tabMeta` 的 `label` 取 `tab` 按钮 `textContent` 去空白；`selected` 为 `aria-selected==='true'` 快照；无显式 `selected` 的组记录 `order` 供 Step 5① 选第一个非隐藏面板。
- 媒体链接占位 href 用 `getAttribute('src')` 相对 `baseUrl` 经 `new URL` 解析（`baseUrl` 为空时只保留原绝对 http(s) 地址，不把相对地址解析成 localhost）。

#### 权威文档引用
- **API 契约**：[api-contract.md](../../../tech/api-contract.md) 数据字典（`RemovedRegion.uid` 数字字符串规则、`QualityWarning` 媒体提示枚举）
- **技术架构**：[tech-arch.md](../../../tech/tech-arch.md) 2.3 节 `domHost`/`styleProbe` 签名、4.1～4.3 节 Step 0–2 规范、7.1 节 CSP meta 规范
- **环境事实**：[dev-info.md](../../../info/dev/dev-info.md) 第 1～5 节与第 7 节（精确版本、目录入口、命令、固定端口 5180/18080、环境变量键名）
- **项目规则**：[project-rules.md](../../../rules/project-rules.md) 第 1～4 节（北极星最高准则、术语、技术栈与转换正确性硬约束、安全与数据边界）

### 实施步骤

1. 实现 `core/styleProbe.ts` 与快照注入实现及单测，实现 `securityHtml.ts`（CSP meta 构造与挂载前安全剥离纯函数）。
2. 实现 `core/domHost.ts`（负坐标定位、`srcdoc` 单次挂载 `load` 等待与超时/signal 取消、`dispose` 清理）并写 Chrome 实测脚本。
3. 实现 `step0Base.ts`（`baseUrl` 优先级、`<base>` 首位、数字字符串 `uid` 分配与深克隆挂载）及单测。
4. 实现 `step1Extract.ts`（公式三源提取/去叠字、白名单媒体占位与非白名单 iframe 计数、`tabMeta` 按面板 `uid` 快照）与 `step2Sanitize.ts`（标签/属性清理、checkbox 豁免、样式表保留）。
5. 编写 Vitest（jsdom + `createSnapshotMapStyleProbe`）覆盖全部规则并在真实 Chrome 隔离上下文验证离屏视口与样式计算，跑通 `tsc`/`eslint`/`vitest`。

### 技术输入与交付

- **输入产物**：T-008 类型与常量
- **历史关联**：无（首轮开发，无既有旧版本功能或历史返工任务）
- **输出产物**：`web/src/core/domHost.ts`、`web/src/core/styleProbe.ts`、`web/src/core/pipeline/securityHtml.ts`、`web/src/core/pipeline/types.ts`、`web/src/core/pipeline/step0Base.ts`、`web/src/core/pipeline/step1Extract.ts`、`web/src/core/pipeline/step2Sanitize.ts`（计划路径以代码格式列出，待本任务执行时创建）
- **对接阶段**：流水线范围段 T-010

### 验证与验收

> 实现前列计划，执行后补实际结果。验证按 [project-rules.md](../../../rules/project-rules.md) 与 [tech-arch.md](../../../tech/tech-arch.md) 的分层工具矩阵执行，必验项与阶段反馈按 `22-stage-gates.md` 验收分工区分。

| 验收内容与依据 | 必验或阶段反馈 | 前置条件与验证步骤 | 预期结果 | 工具或确认人 | 实际结果与判定 | 证据或补证动作 |
|---|---|---|---|---|---|---|
|离屏宿主 1280×800 禁脚本且计算样式可读，`StyleProbe` 支持快照注入|必验（L1 技术）|真实 Chrome 隔离上下文挂载含 `<style>.a{display:none}</style>` 与 `<script>window.__pwn=1</script>` 的文档读取样式后 `dispose`；`rg` 扫描 `core/pipeline/` 直接样式 API|`sandbox` 严格 `'allow-same-origin'` 无 `allow-scripts`；`.a` 计算 `display='none'`；`__pwn` 未定义（脚本被拦）；`dispose` 后 iframe 清零；`core/pipeline/` 内直接 `getComputedStyle`/`getBoundingClientRect` 调用为 0 处|Agent（Chrome DevTools MCP + 脚本扫描）| 已通过（L1 技术）：真实 Chrome 隔离无痕临时 profile 实测——iframe sandbox 严格 'allow-same-origin'、尺寸 1280×800、left=-10000px 且计算样式 display='block'/visibility='visible'/opacity='1'（无隐藏 CSS）；内部 .a 经 StyleProbe 读得 display='none'；<script>window.__pwn=1</script> 内外 __pwn 均 undefined（sandbox+CSP meta 双重拦截）；dispose 后 iframe 数量 0 且 isConnected=false；core/pipeline/ 非测试代码直接 getComputedStyle/getBoundingClientRect 扫描为 0 处；Chrome 中类隐藏 .cls-hide 读得 display='none'、<style> 2→2 保留至 Step 2 后、挂载树上 math/tex 提取 data-tex='a+b'。首跑暴露的初始 about:blank load 竞态已修复为先设 srcdoc 再挂载并过滤 about:blank（失败证据留存） | [t009-verification.json](../../../test/evidence/M1/M1-5C-r1/t009-verification.json)、[t009-chrome-offscreen.json](../../../test/evidence/M1/M1-5C-r1/t009-chrome-offscreen.json)、[t009-style-api-scan.log](../../../test/evidence/M1/M1-5C-r1/t009-style-api-scan.log)、[t009-chrome-first-run-failed.json](../../../test/evidence/M1/M1-5C-r1/t009-chrome-first-run-failed.json) |
|Step 0 `baseUrl` 优先级与纯数字字符串 `uid` 跨树一致|必验（L1 技术）|用显式 baseUrl、仅 HTML `<base>`、非法 `javascript:` base、全空四种输入运行 Step 0，比较两树 `data-w2m-uid` 值集合与格式|优先级正确、`<base>` 居 `head` 首位；两树 `uid` 集合相同且每个值匹配 `/^\d+$/`（纯数字字符串无 `u-` 前缀）无重复；全空不伪造 URL|Agent（Vitest）| 已通过（L1 技术）：显式 baseUrl、仅 HTML <base href>、非法 javascript: base（input 与 HTML base 均拒）、全空四种输入实测优先级正确，全空时不注入 <base> 不伪造 URL；sourceDoc <base> 居 head 首位，挂载树 CSP meta 第 1 位、<base> 第 2 位；sourceDoc 与挂载后 workDoc 的 data-w2m-uid 值集合完全相等、每个值匹配 /^\d+$/（从 '1' 递增）且无重复（Vitest 全绿） | [t009-verification.json](../../../test/evidence/M1/M1-5C-r1/t009-verification.json)、[t009-vitest.log](../../../test/evidence/M1/M1-5C-r1/t009-vitest.log)、[t009-tsc.log](../../../test/evidence/M1/M1-5C-r1/t009-tsc.log) |
|公式/媒体/`tabMeta` 抢救与 Step 2 checkbox/样式豁免且不乱记 `removedRegions`|必验（L1 技术）|输入 KaTeX/MathJax、B 站 iframe + 2 个广告 iframe、`aria-selected` 在第 2 个 Tab 的 tablist + checkbox 与 text input + `<style>` 执行 Step 1–2|公式占位无 `.katex-html` 叠字且 `data-tex` 正确；白名单媒体生成合法绝对 URL 块、广告 iframe 计数为 2 被删；`tabMeta` 中第 2 面板 `uid` 对应项 `selected===true` 且按钮已删；checkbox 保留 text 框删；`<style>` 保留；无 script 类别混入标记映射|Agent（Vitest）| 已通过（L1 技术）：KaTeX annotation（E=mc^2）与 MathJax math/tex;mode=display 原位替换为带 data-w2m-math/data-tex 占位且回退文本不含视觉叠字；B站白名单 iframe 与 video 生成绝对 URL blockquote，3 个非白名单 iframe（含 bilibili.com.evil.com 伪装域）计数 nonWhitelistIframeCount=3 被删；tabMeta 第 2 面板 uid 对应 selected===true、label='Tab乙'，按钮与 tablist 已删；2 个 checkbox 保留 checked/disabled 而 text/password/button 删除，<style>/<base> 保留，HTML 注释/on*/srcdoc/svg 小图标清理；removedItems 长度为 0（Step 1/2 零污染 removedRegions）。首跑视觉回退与 svg 快照夹具修正日志均已归档 | [t009-vitest.log](../../../test/evidence/M1/M1-5C-r1/t009-vitest.log)、[t009-eslint.log](../../../test/evidence/M1/M1-5C-r1/t009-eslint.log)、[t009-verification-first-run.json](../../../test/evidence/M1/M1-5C-r1/t009-verification-first-run.json) |

- **验证步骤**：在对应包工作目录执行测试与静态检查，测试临时文件用受控临时目录并在结束后清理；浏览器验证使用独立隔离环境。
- **质量门控**：`tsc --noEmit`、`eslint .`（含 `core` 禁 React/jsdom 规则）、`vitest run` 全过；真实 Chrome 离屏冒烟脚本通过。
- **验收标准**：
  - 离屏宿主与 `StyleProbe` 符合签名与红线（无隐藏 CSS、只单次挂载 srcdoc、脚本零执行）。
  - `uid` 为纯数字字符串，`tabMeta` 在删按钮前快照，checkbox 与 `<style>` 完整保留，Step 1/2 清理不污染 `removedRegions`。
- **基线证据**：无（非重构任务；前置需求与架构基线为已验收 PRD v0.7 与 `M1-3-r2` 技术架构 v1.1）
- **证据落点**：计划统一归档至工作区持久目录 `docs/test/evidence/M1/M1-5C-r1/`（位于工作区持久证据目录、未被 .gitignore 忽略；任务执行后回填实际报告、日志与证据链接，临时目录禁用规则遵循 Skill 长期证据归档约定）

### 待验证线索

- 2026-12-24 待验证线索：离屏 iframe 外链 `<link rel='stylesheet'>` 是否均早于 iframe `load` 完成加载；验证方式：Chrome 本地延迟 CSS 服务实测 `load` 时样式是否就绪，未就绪时补充带短超时上限（≤300ms）的样式表加载等待（在输出段总装时统一处理）。

### 风险与恢复

- **风险**：局部实现偏差导致与契约不一致。
- **兼容性**：无（首轮开发，严格遵循已冻结共享契约）。
- **回滚/恢复**：回退本任务新增文件或按本任务前快照恢复对应改动文件，保留验证证据。

<a id="t-010"></a>
## 流水线范围段：Step 3 代码/折叠恢复与 Step 4 范围决策（B1/B2/锁定 `workDoc`）

任务 ID：T-010

### 目标与边界

#### 目标
交付确定唯一转换范围根 `scopeRoot` 的内聚模块，保证恢复不漏不重、锁定保留清洗成果、正文提取防 localhost 污染且主标题唯一。

#### 范围内
- Step 3① 代码规范化（`smartCodeBlock` 开）：仅在代码特征容器（`pre` 或含 `language-*`/`lang-*`/`highlight`/`codehilite`/`data-lang` 容器）内清理行号（`.gutter`/`.lineno`/`td.gutter`）与复制按钮（普通两列数据表格绝不动），清除隐藏 `<textarea>` 与紧邻同文本隐藏 `<pre>` 复制源；行容器按单换行合并保留前导缩进（去末尾多余空行），语言标识经 `^[a-z0-9+#._-]{1,30}$` 小写校验写入 `<code data-code-lang='...'>`
- Step 3② `<details>` 展开（所有模式）：去折叠隐藏态并展开为普通容器，`<summary>` 转为加粗引导段（`<p><strong>`）
- Step 3③ 折叠长正文恢复：基于 `deps.styleProbe.captureBatch` 快照找 `display:none` 且含 ≥2 个每个 `<p>` ≥80 字长段落、非弹窗（非 `[role=dialog]`/`[aria-modal=true]`）的隐藏子树；恢复前做**可见规范化段落文本签名预检**（内容已存在于可见块则跳过恢复留给后续隐藏删除），恢复时去 `hidden`、内联覆盖 `display:block`、仅在**恢复根自身**打 `data-w2m-restored` 并记 `restoredRootUids`
- Step 4① 点选锁定优先：`includeSelector` 非空时按 `includeTargetUid`（或先在 `sourceDoc` 用选择器解析出数字 `uid`）在**已完成 Step 1～3 的已挂载 `workDoc`** 中定位锁定子树为 `scopeRoot`，保留 Step 1～3 公式/媒体/代码/折叠成果，跳过 Readability 与外围范围裁剪；失效（`uid` 与选择器均匹配不到或节点已脱离文档）自动落入三档模式并产 `QualityWarning`（`code:'LOCK_TARGET_LOST'`, `action:'unlock'`）
- Step 4② 三档模式与 B1/B2：`smart` 深克隆交 `@mozilla/readability`（`charThreshold` 按架构配置）前执行 `prepareDocForReadability`（**B1：当 `baseUrl` 为空时移除不可解析为绝对 http(s)/mailto 的 `<a href>` 属性保留文字，非绝对相对 `<img src>` 存 `data-w2m-raw-src` 后移除 `src`**）；有效正文判定含图片维度（去空白 ≥80 字 **或** 含代码块/表格 **或** 含 ≥3 张非 ≤2px 内容图），不满足或异常回退 `denoised-full` 并产 `SMART_FALLBACK`（`action:'view-original'`）；提取结果插回已挂载 `workDoc` 文档树内执行 `restoreMainHeading`（**B2：进 Readability 前记录原首个 `<h1>` 文本 `sourceH1Text`，提取后优先找文本等于 `sourceH1Text`（次选 `article.title`）的已有标题原地改名为 `<h1>`，完全匹配不到且结果无 `<h1>` 才补一个**，保证不重复插标题）；导出 `restoreRawImgSrc(doc)` 供进入 Step 5 快照采集前调用（用 `getAttribute` 恢复原 `src` 并删 `data-w2m-raw-src`）；`denoised-full` 取 `<main>`（有内容）否则 `body`；`raw-full` 取 `body`
- 记录 Step 4 范围裁减的最外层移除区域归因（统一用契约类别 **`scope`**，`uid` 取源元素数字 `uid`，供 Step 8 汇总）与 `effectiveContentMode`（实际生效模式）

#### 范围外
- 禁止从原始 `sourceDoc` 重新克隆锁定子树覆盖 `workDoc`（必须从清洗后 `workDoc` 取）
- 不执行 Step 5 隐藏/悬浮/特征删除（归下一段）；只用 `scope` 记录范围归因，不自造契约外类别
- Readability 只允许在本文件 import

#### 不变项（重构任务必填）
- 无（非重构任务）

### 技术方案

#### 影响位置
- **页面/组件/状态**：无
- **服务端路由/服务/API**：无
- **数据模型/迁移/存储**：`ctx.scopeRoot`、`ctx.effectiveContentMode`、`restoredRootUids`、范围裁减归因（`scope` 类）与 `QualityWarning[]` 累积

#### 模块协作（新增模块或跨模块时按需填写）

输入为 T-009 的 `workDoc` → 输出 `scopeRoot`（含恢复后的图片 `src`）给 T-011 执行 Step 5–6。

#### 实现说明

- `restoreRawImgSrc` 在 Step 4 末尾、Step 5 快照采集前调用一次（由后续 `runPipeline` 在 Step 4 与 Step 5 之间显式调用并写注释保证唯一时机），读取一律用 `getAttribute('src')` 不用 IDL `.src`。
- Readability 提取 `article.content` 解析成节点后插回当前已挂载离屏 `workDoc` 内，确保后续 `styleProbe` 读取真实渲染样式；`data-w2m-uid` 保留供归因。
- 标题原地改名用 `replaceWith` 移入原子节点，保证 DOM 中主标题 `<h1>` 恰好一个。

#### 权威文档引用
- **API 契约**：[api-contract.md](../../../tech/api-contract.md) 数据字典（`QualityWarning` 的 `SMART_FALLBACK`/`LOCK_TARGET_LOST` 枚举与 `RemovedRegion.category` 的 `scope`）
- **技术架构**：[tech-arch.md](../../../tech/tech-arch.md) 4.3/4.4 节 Step 3–4 规范、B1/B2 修复规则
- **环境事实**：[dev-info.md](../../../info/dev/dev-info.md) 第 1～5 节与第 7 节（精确版本、目录入口、命令、固定端口 5180/18080、环境变量键名）
- **项目规则**：[project-rules.md](../../../rules/project-rules.md) 第 1～4 节（北极星最高准则、术语、技术栈与转换正确性硬约束、安全与数据边界）

### 实施步骤

1. 实现 `step3CodeFold.ts`（代码容器识别与清理、`data-code-lang`、`<details>` 展开、快照判定折叠与可见签名预检恢复）。
2. 实现 `step4Scope.ts` 的 `resolveLockedScope`、`prepareDocForReadability`/`restoreRawImgSrc`（B1）与 `restoreMainHeading`（B2）。
3. 实现 Step 4 三档分支（Readability 调用、含图片维度有效判定与 `SMART_FALLBACK`、`denoised-full`/`raw-full` 根选择）与 `scope` 归因记录。
4. 编写 Vitest 覆盖 P0-5 用例 4/5/7/9/15 及 B1/B2（用例 7 链接按确认项 2 预期 `https://target-site.com/post/doc`，20 图 <80 字判有效），跑通 `tsc`/`eslint`/`vitest`。

### 技术输入与交付

- **输入产物**：T-009 清洗后 `workDoc`；`StyleProbe` 接口
- **历史关联**：无（首轮开发，无既有旧版本功能或历史返工任务）
- **输出产物**：`web/src/core/pipeline/step3CodeFold.ts`、`web/src/core/pipeline/step4Scope.ts`、`web/src/core/pipeline/step3Step4.test.ts`（计划路径以代码格式列出，待本任务执行时创建）
- **对接阶段**：流水线去噪排除段 T-011

### 验证与验收

> 实现前列计划，执行后补实际结果。验证按 [project-rules.md](../../../rules/project-rules.md) 与 [tech-arch.md](../../../tech/tech-arch.md) 的分层工具矩阵执行，必验项与阶段反馈按 `22-stage-gates.md` 验收分工区分。

| 验收内容与依据 | 必验或阶段反馈 | 前置条件与验证步骤 | 预期结果 | 工具或确认人 | 实际结果与判定 | 证据或补证动作 |
|---|---|---|---|---|---|---|
|锁定按 `uid` 取 `workDoc` 保留清洗成果（P0-5 用例 15）与失效解锁回退|必验（L1 技术）|含公式与带行号代码的 `#custom` 容器设 `includeTargetUid` 跑 Step 1～4；再用失效 uid/选择器测试|锁定根内公式已为 `data-tex` 占位、代码已去行号、无容器外导航；失效时触发 `LOCK_TARGET_LOST`（`action='unlock'`）并回退三档|Agent（Vitest）| 已通过（L1 技术）：锁定 #custom 时 scopeRoot 与已挂载 workDoc 中同一 data-w2m-uid 节点引用全等（===），公式已为 data-tex='E=mc^2' 占位（无 katex-html 叠字）、代码去行号保留缩进且 data-code-lang='python'，无外部导航文字混入；失效 uid='999999'+选择器或非法 '[[[' 均触发 LOCK_TARGET_LOST 且 action='unlock'，回退三档且不清改外部传入 settings 对象（Vitest 通过） | [t010-verification.json](../../../test/evidence/M1/M1-5C-r1/t010-verification.json)、[t010-vitest.log](../../../test/evidence/M1/M1-5C-r1/t010-vitest.log) |
|B1 空基准不产 localhost 且恢复 `src`、B2 主标题唯一（P0-5 用例 7/9）|必验（L1 技术）|有 `baseUrl` 样本（`https://target-site.com/post/` + `./doc`）与空 `baseUrl` 样本分别跑 Step 4 + `restoreRawImgSrc`；带站点后缀 `<title>` 样本测试主标题|前者解析为 `https://target-site.com/img/a.png` 与 `https://target-site.com/post/doc`；后者无 localhost 污染且原相对 `src` 恢复、无 `data-w2m-raw-src` 残留；正文只含 1 个 `<h1>正文大标题</h1>`|Agent（Vitest）| 已通过（L1 技术）：有 baseUrl（https://target-site.com/post/）时 <img src="/img/a.png"> 解析为 https://target-site.com/img/... 且 <a href="./doc"> 为 https://target-site.com/post/doc（按确认项 2 勘误口径），输出不含 localhost/127.0.0.1；空 baseUrl 时 B1 剥离相对 href、img 暂存 data-w2m-raw-src，restoreRawImgSrc 后恢复原相对 src 且零 data-w2m-raw-src 残留；20 张配图（总字数 <80）判 smart 有效无 SMART_FALLBACK；带站点后缀 title 页面正文仅 1 个 <h1>正文大标题</h1>（restoreMainHeading 原地改名不重复插 h1 另有单测） | [t010-vitest.log](../../../test/evidence/M1/M1-5C-r1/t010-vitest.log)、[t010-verification.json](../../../test/evidence/M1/M1-5C-r1/t010-verification.json)、[t010-readability-scan.log](../../../test/evidence/M1/M1-5C-r1/t010-readability-scan.log) |
|代码/折叠恢复准确、响应式双份不重复且不恢复隐藏广告（P0-5 用例 5/9）|必验（L1 技术）|注入 `StyleProbe` 快照测含两段 ≥100 字隐藏正文+短隐藏广告、可见/隐藏双份相同文本、代码行号与普通表格|长文恢复且根带 `data-w2m-restored`（内部小广告不打标记）、短广告不恢复；相同可见文本的移动副本不恢复；代码语言与缩进正确、普通表格行列不变|Agent（Vitest + 快照注入）| 已通过（L1 技术）：注入 ≥100 字真实长度段落快照测试——隐藏两段长文 fold-content 正常恢复（去 hidden、display:block !important、仅恢复根自身带 data-w2m-restored 并记 restoredRootUids，内部隐藏广告不打标记），短隐藏广告与 dialog 不恢复，与可见桌面块同签名的 mobile-copy 副本不恢复，含新增后半篇的候选签名不同正常恢复不漏；带 gutter 与 line div 的代码规范为 <pre><code data-code-lang="python"> 且保留 4 空格缩进，普通两列数据表 td.gutter 完全未动；details 展开为 p>strong 引导段（首跑测试段落实长不足 80 字及可见签名混入隐藏文本修正日志已归档 first-run） | [t010-vitest.log](../../../test/evidence/M1/M1-5C-r1/t010-vitest.log)、[t010-eslint.log](../../../test/evidence/M1/M1-5C-r1/t010-eslint.log)、[t010-verification-first-run.json](../../../test/evidence/M1/M1-5C-r1/t010-verification-first-run.json) |

- **验证步骤**：在对应包工作目录执行测试与静态检查，测试临时文件用受控临时目录并在结束后清理；浏览器验证使用独立隔离环境。
- **质量门控**：`tsc --noEmit`、`eslint .`（仅 `step4Scope.ts` import Readability）、`vitest run` 全部 exit 0。
- **验收标准**：
  - Step 3 恢复顺序先于隐藏过滤且防响应式重复、恢复标记只打根自身。
  - 锁定从 `workDoc` 按数字 `uid` 取节点保留成果；B1/B2 与含图片维度判定全部通过测试，范围归因只用 `scope` 枚举。
- **基线证据**：无（非重构任务；前置需求与架构基线为已验收 PRD v0.7 与 `M1-3-r2` 技术架构 v1.1）
- **证据落点**：计划统一归档至工作区持久目录 `docs/test/evidence/M1/M1-5C-r1/`（位于工作区持久证据目录、未被 .gitignore 忽略；任务执行后回填实际报告、日志与证据链接，临时目录禁用规则遵循 Skill 长期证据归档约定）

### 待验证线索

- 2026-12-24 待验证线索：无额外未证实假设；实现阈值与行为以已验收 PRD、tech-arch 与 api-contract 数据字典为准。

### 风险与恢复

- **风险**：局部实现偏差导致与契约不一致。
- **兼容性**：无（首轮开发，严格遵循已冻结共享契约）。
- **回滚/恢复**：回退本任务新增文件或按本任务前快照恢复对应改动文件，保留验证证据。

<a id="t-011"></a>
## 流水线去噪排除段：Step 5–6（两个去噪开关、仅自身根豁免与 9 枚举归因）

任务 ID：T-011

### 目标与边界

#### 目标
在 `scopeRoot` 内按模式和两个去噪子开关完成不缺失不重复去噪，输出严格 9 类契约枚举的移除归因数据。

#### 范围内
- Step 5① Tab 面板策略（先于隐藏删除）：按 `ctx.tabMeta` 分组（不查已删按钮）——`keepAllTabs=false` 选组内 `selected=true` 面板（多个取 `order` 最小），无标记取第一个非隐藏面板，全隐藏取第一个；其余面板移除归因记 `category:'scope'` 并统计提示“检测到 N 个选项卡，已保留当前显示项”，保留面板根打 `data-w2m-keep-panel`；`keepAllTabs=true` 保留全部面板并在每个面板开头插 `<h3>` 标签名小标题（无标签用“选项卡 N”）并全部打 `data-w2m-keep-panel`
- Step 5② 不可见与重复副本清理（所有模式执行）：**先批量经 `deps.styleProbe.captureBatch` 采集快照再统一写**；删除非豁免的 `display:none`/`visibility:hidden`/`content-visibility:hidden`/`hidden` 节点、非正文 `opacity:0` 空文本浮层、≤2px 追踪块，以及相邻兄弟规范化文本相同（≥20 字）的 `<p>`/`<pre>` 副本（只留第一个可见实例），归因 `category:'hidden'`；豁免**仅限节点自身 `hasAttribute('data-w2m-restored')` 或 `hasAttribute('data-w2m-keep-panel')`**（B4 严禁 `closest` 祖先子树豁免，锁定根自身不删）
- **`denoiseHiddenFloat` 开关分支（契约 L548）**：该开关开启时执行 Step 5③ 悬浮/弹窗移除以及 Step 5② 中的 `.sr-only`/`visually-hidden` 短文本副本（<80 字纯标签）清理；**该开关关闭时保留悬浮挂件与弹窗供对照**（标记供预览查看），但 Step 5② 的 `display:none` 隐藏重复副本删除底线仍照常执行！
- Step 5③ 悬浮与弹窗（受 `denoiseHiddenFloat` 控制）：删除 `[role='dialog']`/`[aria-modal='true']`（归因 `float`），删除满足保守几何阈值且含链接/按钮/关闭图标特征的 `position:fixed` 或贴边 `sticky`（贴顶/底 ≤20px 且高 ≤140px、贴左/右宽 ≤120px、面积 <15% 视口；大面积正文容器不删，归因 `float`）
- **`denoiseFeatureDensity` 开关分支（契约 L549）**：仅当 `settings.denoiseFeatureDensity === true` 且非锁定且非 `raw-full`（`smart`/`denoised-full`）时执行 Step 5④：`-`/`_`/空格分 token 精确匹配 `NOISE_CLASS_TOKENS`（防误伤 `header-section`，归因 `feature`；含 ≥2 个 ≥80 字段落或 ≥3 张内容图保护不删）、非 `<p>` 且文本 <200 字链接占比 ≥60% 高密度块删除（保护 `<main>`/`<article>` 内每条目 ≥25 字列表与正文 `<p>`，归因 `link-density`）、`denoised-full` 额外移除页面级 `nav`/`footer` 及主内容外 `aside`（归因 `structure`）；开关关闭或锁定或 `raw-full` 时跳过 ④
- Step 6 排除规则（不受上述两个开关影响）：合并去重 `customCssSelectors` 与 `pickedExcludeStack`；合法选择器仅匹配 `scopeRoot` **内部后代子节点**移除——来自 `pickedExcludeStack` 的归因 **`category:'manual'`** 且记录 `excludeSelector`（对应栈中选择器字符串），来自 `customCssSelectors` 的归因 **`category:'manual-css'`** 且记录 `excludeSelector`（供界面定位提示），两者 `reasonLabel` 分别为非空中文说明；非法选择器跳过不崩并产 `QualityWarning`（`INVALID_SELECTOR`, `action:'clear-invalid-selectors'`）；只命中锁定根自身则跳过并产 `EXCLUDE_ROOT_SKIPPED`

#### 范围外
- 严禁在豁免判断中使用 `closest('[data-w2m-restored]')` 等祖先子树豁免
- `category` 只允许使用契约 9 个枚举值（`manual`/`manual-css`/`outside-lock`/`scope`/`hidden`/`float`/`feature`/`link-density`/`structure`），不得输出任何契约 9 枚举之外的自造值
- 几何判定全部走 `styleProbe` 快照（单测用 `createSnapshotMapStyleProbe` 注入非零尺寸）

#### 不变项（重构任务必填）
- 无（非重构任务）

### 技术方案

#### 影响位置
- **页面/组件/状态**：无（输出警告与 Tab 提示数据供 UI 展示）
- **服务端路由/服务/API**：无
- **数据模型/迁移/存储**：`scopeRoot` 清理结果、临时根标记属性、内部归因收集列表（严格 9 枚举元素结构 `{ uid, category, reasonLabel, excludeSelector }`）

#### 模块协作（新增模块或跨模块时按需填写）

输入为 T-010 的 `scopeRoot` 与 `tabMeta` → 本任务清理后交 T-012 做 Step 7–8 与 `removedRegions` 终汇总。

#### 实现说明

- Step 5 内部执行顺序固定：① Tab 策略 → ② 快照采集与隐藏/去重清理（含 `.sr-only` 开关判断）→ ③ 悬浮弹窗（若 `denoiseHiddenFloat` 开启，对剩余元素重读快照）→ ④ 特征/密度去噪（若 `denoiseFeatureDensity` 且模式允许）。
- 批量移除前先过滤掉“祖先也在本次待删集合”的节点，只对最外层被删根记录归因（`excludeSelector` 仅 `manual`/`manual-css` 非空，其余类别固定 `null`）。
- 链接密度比值为链接文字去空白长度/块文本去空白长度（除零保护），图片计数用 `styleProbe` 快照排除 ≤2px 图。

#### 权威文档引用
- **API 契约**：[api-contract.md](../../../tech/api-contract.md) 数据字典 L548–549（两个去噪子开关精确语义）、L576–578（`RemovedRegion.category` 9 枚举与 `excludeSelector`）
- **技术架构**：[tech-arch.md](../../../tech/tech-arch.md) 4.3/4.4 节 Step 5–6 与模式速查表、7.2 节标记颜色语义
- **环境事实**：[dev-info.md](../../../info/dev/dev-info.md) 第 1～5 节与第 7 节（精确版本、目录入口、命令、固定端口 5180/18080、环境变量键名）
- **项目规则**：[project-rules.md](../../../rules/project-rules.md) 第 1～4 节（北极星最高准则、术语、技术栈与转换正确性硬约束、安全与数据边界）

### 实施步骤

1. 实现 Step 5① `tabMeta` 分组选择/`<h3>` 标题与 `data-w2m-keep-panel` 标记。
2. 实现 Step 5② 批量快照隐藏判定（仅自身 `hasAttribute` 豁免）与相邻去重、追踪块删除，以及受 `denoiseHiddenFloat` 控制的 `.sr-only` 清理。
3. 实现受 `denoiseHiddenFloat` 控制的 Step 5③ 保守几何悬浮/弹窗移除，和受 `denoiseFeatureDensity` 控制的 Step 5④ 分词/密度/外围去噪（含双重保护）。
4. 实现 `step6Exclude.ts`（`manual` 与 `manual-css` 归因区分及 `excludeSelector` 记录、非法选择器与锁定根保护警告）。
5. 编写 Vitest（快照注入非零尺寸）覆盖 P0-5 用例 1（按确认项 4 分模式断言）、2、3、8、12、B4 内层隐藏广告被删、I3 几何（1400×300 横幅保留 vs 100×60 挂件删除），并**专门写两个去噪开关各 true/false 对照测试**（含 `denoiseHiddenFloat=false` 时挂件保留但隐藏重复副本仍删除的断言）。

### 技术输入与交付

- **输入产物**：T-010 的 `scopeRoot` 与 `fe_types` 的常量/开关默认值
- **历史关联**：无（首轮开发，无既有旧版本功能或历史返工任务）
- **输出产物**：`web/src/core/pipeline/step5Denoise.ts`、`web/src/core/pipeline/step6Exclude.ts`、`web/src/core/pipeline/step5Step6.test.ts`（计划路径以代码格式列出，待本任务执行时创建）
- **对接阶段**：流水线输出段 T-012

### 验证与验收

> 实现前列计划，执行后补实际结果。验证按 [project-rules.md](../../../rules/project-rules.md) 与 [tech-arch.md](../../../tech/tech-arch.md) 的分层工具矩阵执行，必验项与阶段反馈按 `22-stage-gates.md` 验收分工区分。

| 验收内容与依据 | 必验或阶段反馈 | 前置条件与验证步骤 | 预期结果 | 工具或确认人 | 实际结果与判定 | 证据或补证动作 |
|---|---|---|---|---|---|---|
|`denoiseHiddenFloat` 与 `denoiseFeatureDensity` 开关分支严格生效且底线不丢|必验（L1 技术）|固定含隐藏重复副本、`.sr-only` 短标签、fixed 挂件、词根广告块的 fixture，分别用两个开关的 (true,true)/(false,false) 组合测试（同 `smart` 模式）|`true` 时挂件/`.sr-only`/词根块均移除；`denoiseHiddenFloat=false` 时挂件与弹窗保留但隐藏重复副本仍被删；`denoiseFeatureDensity=false` 时词根/密度块保留；锁定与 `raw-full` 模式仍跳过 ④|Agent（Vitest）| 已通过（L1 技术）：固定同一开关对照夹具完成 (true,true)/(false,false)/(true,false)/(false,true) 四组合断言——denoiseHiddenFloat=true 时 fixed 挂件、role=dialog 弹窗与 .sr-only 短标签均移除，false 时三者保留但 display:none 隐藏副本底线照常删除（记 hidden）；denoiseFeatureDensity=true 时词根 ad-slot 与高密度 quick-links 分别记 feature/link-density 移除，false 时保留；raw-full 与锁定模式即便双开也跳过 ④ 词根/密度块，Step 6 排除不受两开关影响（Vitest 13 项本任务测试全过） | [t011-verification.json](../../../test/evidence/M1/M1-5C-r1/t011-verification.json)、[t011-vitest.log](../../../test/evidence/M1/M1-5C-r1/t011-vitest.log) |
|归因 `category` 严格属于 9 枚举且 `manual`/`manual-css` 正确区分并带 `excludeSelector`|必验（L1 技术）|混合触发点选排除、手输 `customCssSelectors`、隐藏块、悬浮窗、词根、密度、结构、Tab 面板裁剪与锁定，收集全部归因类别|所有 `category` 都属于契约 9 枚举集合（无任何契约外自造值）；点选排除为 `manual`、手输 CSS 为 `manual-css` 且 `excludeSelector` 精确等于规则串，非排除项 `excludeSelector` 为 `null`|Agent（Vitest）| 已通过（L1 技术）：混合触发 manual、manual-css、hidden、float、feature、link-density、structure、scope 等归因——所有 record.category 均属于契约 9 枚举（静态脚本扫描非测试源码 0 处非法 category 字面），点选排除为 manual 且 excludeSelector='.pick-me'/'.pick-inner'，手输 CSS 为 manual-css 且 excludeSelector='.inner-ad'/'.css-me'，其余类别 excludeSelector 均为 null，reasonLabel 全非空且 uid 均为纯数字字符串（正则 ^[0-9]+$） | [t011-vitest.log](../../../test/evidence/M1/M1-5C-r1/t011-vitest.log)、[t011-static-scan.log](../../../test/evidence/M1/M1-5C-r1/t011-static-scan.log) |
|B4 仅自身根豁免与 Tab/模式去噪规则通过（P0-5 用例 1/2/3/8/12、I3）|必验（L1 技术）|运行上述全部 fixture 测试与 `closest` 豁免静态扫描|恢复根与默认激活面板内部隐藏广告被删而正文保留；Tab 默认留激活面板、`keepAllTabs` 各带 `<h3>` 不重复；`header-section` 与 4 图保护；非法 `[[[` 告警不崩、锁定根不删空（`EXCLUDE_ROOT_SKIPPED`）；代码 0 处 `closest` 豁免|Agent（Vitest + 静态扫描）| 已通过（L1 技术）：B4 仅自身根豁免——data-w2m-restored 与 data-w2m-keep-panel 根自身保留而内部 display:none 广告与 .sr-only 照常删除，静态 rg 扫描 step5Denoise.ts/step6Exclude.ts 中 closest 为 0 处；Tab 默认留激活面板（tabNotice 精确为 '检测到 3 个选项卡，已保留当前显示项'，无 macOS/Linux 残留文字），keepAllTabs=true 三面板全留且各带对应 h3（npm/brew/apt 各出现 1 次不重复）；header-section 与 4 图容器/≥2 长段落受保护；非法 '[[[' 产 INVALID_SELECTOR(action='clear-invalid-selectors') 不崩，锁定根命中产 EXCLUDE_ROOT_SKIPPED 不删空；I3 1400×300 横幅保留、100×60 与 80×60 挂件删除（首跑夹具链接占比交叉耦合修正日志已归档） | [t011-vitest.log](../../../test/evidence/M1/M1-5C-r1/t011-vitest.log)、[t011-static-scan.log](../../../test/evidence/M1/M1-5C-r1/t011-static-scan.log)、[t011-verification-first-run.json](../../../test/evidence/M1/M1-5C-r1/t011-verification-first-run.json) |

- **验证步骤**：在对应包工作目录执行测试与静态检查，测试临时文件用受控临时目录并在结束后清理；浏览器验证使用独立隔离环境。
- **质量门控**：`tsc --noEmit`、`eslint .`、`vitest run` 全部 exit 0；9 枚举与 `closest` 静态扫描脚本通过。
- **验收标准**：
  - 两个去噪子开关各自控制对应规则且不影响隐藏重复副本防重复底线，均有 true/false 对照单测。
  - Tab 策略基于 `tabMeta`、隐藏豁免仅自身 `hasAttribute`，所有移除归因 `category` 为契约 9 枚举且字段符合 `RemovedRegion` 4 字段定义。
- **基线证据**：无（非重构任务；前置需求与架构基线为已验收 PRD v0.7 与 `M1-3-r2` 技术架构 v1.1）
- **证据落点**：计划统一归档至工作区持久目录 `docs/test/evidence/M1/M1-5C-r1/`（位于工作区持久证据目录、未被 .gitignore 忽略；任务执行后回填实际报告、日志与证据链接，临时目录禁用规则遵循 Skill 长期证据归档约定）

### 待验证线索

- 2026-12-24 待验证线索：无额外未证实假设；实现阈值与行为以已验收 PRD、tech-arch 与 api-contract 数据字典为准。

### 风险与恢复

- **风险**：局部实现偏差导致与契约不一致。
- **兼容性**：无（首轮开发，严格遵循已冻结共享契约）。
- **回滚/恢复**：回退本任务新增文件或按本任务前快照恢复对应改动文件，保留验证证据。

<a id="t-012"></a>
## 流水线输出段：Step 7–8 净化、同源输出、漏斗计数与 `runPipeline` 串联

任务 ID：T-012

### 目标与边界

#### 目标
提供签名完备的 `runPipeline` 公开入口，产出严格同源 `convertedSourceHtml`、原始/转换源 `StructureCounts` 与合法 `removedRegions` 和质量警告。

#### 范围内
- Step 7① 懒加载回填（`step7Normalize.ts`）：`img` `src` 缺失或占位（≤2px/data 透明占位且存在懒加载属性）时按 `data-src` → `data-original` → `data-lazy-src` → `data-url` → `srcset` 最大候选（解析宽度 `w` 或密度 `x`）回填 `src`
- Step 7② URL 兜底绝对化（`getAttribute` 读取）：用 `new URL(raw, baseUrl)` 规范剩余相对 `a[href]`/`img[src]`（`baseUrl` 非空时），剥离 `javascript:`/`vbscript:`/`data:text/html` 链接标签保留纯文本，完成后移除 `<base>`
- Step 7③ 移除 `<style>`、`<link rel='stylesheet'>` 与全部临时辅助属性（`data-w2m-uid`/`data-w2m-restored`/`data-w2m-keep-panel` 等），**保留 `data-tex` 与 `data-code-lang`**
- Step 7④ 零宽清理（`stripZeroWidth` 开时跳过 `<pre>`/`<code>` 子树去除 U+200B/C/D/FEFF 并将 NBSP 转普通空格）
- `pipelineMeta.ts`：在 Step 2 删除 `<meta>` 之前从 `sourceDoc` 只读快照元数据素材（`meta[name=author]`、`article:published_time`、`time[datetime]`、原标题/canonical 等，供 `extractSourceMeta` 使用不丢失）；实现质量启发式（基于原始 `sourceDoc` 与转换源）：`LOGIN_WALL_SUSPECTED`（可见密码框且转换源 <300 字）、`TRUNCATED_SUSPECTED`（截断短语且转换源 <500 字且有隐藏块）、`PAGINATION_PARTIAL`（末尾紧邻下一页或“第 X / 共 Y 页”且 `X<Y` 或 `Y>1` 或末尾“加载更多”无后续正文），三者 `action` 均为 `'switch-to-file'`；`NON_WHITELIST_IFRAMES_REMOVED`（非白名单 iframe ≥2 个或单个快照 ≥300×200，消息含移除数 N，依据上下文计数）；`LARGE_HTML_PERFORMANCE`（输入 HTML >5MB）；`SELECTION_EMPTY`（转换源有效内容为空提示可恢复）
- Step 8（`step8Output.ts`）：序列化唯一同源 `convertedSourceHtml`（与后续 Turndown 输入完全同一字符串）；计算**原始 `sourceDoc` 与转换源 `StructureCounts`（严格 5 键：`images`（`img` 数）/`tables`（`table` 数）/`codeBlocks`（`pre` 数）/`headings`（`h1`–`h6` 数）/`textChars`（去全部空白字数））**供 `FunnelMetrics.original`/`source`；汇总各 Step 归因列表，**只保留契约 9 枚举合法 `category`**、将 `uid` 规范为数字字符串、按祖先包含关系去除嵌套重复项只留最外层记录（产出符合 `RemovedRegion` 4 字段 `{ uid, category, reasonLabel, excludeSelector }` 的列表），汇总 `QualityWarning[]`（去重按 `code`）
- `core/pipeline/index.ts` 完整实现 `runPipeline(input: PipelineInput, deps: PipelineDeps): Promise<PipelineOutput>`：按 Step 0（挂载）→1→2（提前提取元数据）→3→4→`restoreRawImgSrc`→5→6→7→8 固定顺序串联（严格顺序不可倒置），支持 `deps.signal` 取消检查、`deps.onProgress` 阶段回调、`try/finally` 确保任何路径都调用 `domHost.dispose(handle)` 销毁离屏 iframe；`PipelineOutput` 返回 `convertedSourceHtml`、`originalCounts` 与 `sourceCounts`（类型均为 `StructureCounts`，供 engine 组装 `FunnelMetrics`）、`removedRegions: RemovedRegion[]`、`warnings: QualityWarning[]`、`sourceMeta` 素材、`effectiveContentMode`、Tab 保留提示文案与 `pipelineMs`（`performance.now()` 实测）

#### 范围外
- 不在流水线内调用 Turndown 或计算 Markdown 段计数（由 `core/engine` 用 `renderMarkdownToSafeHtml` 统计 `StructureCounts` 组装完整 `FunnelMetrics`）
- 不在输出中残留 `<style>`/`<base>` 或临时 `data-w2m-*` 辅助属性

#### 不变项（重构任务必填）
- 无（非重构任务）

### 技术方案

#### 影响位置
- **页面/组件/状态**：无（向 state 与 UI 提供 `warnings` 与 `removedRegions`）
- **服务端路由/服务/API**：无
- **数据模型/迁移/存储**：`PipelineOutput`（字段如上明确声明）与内存 DOM

#### 模块协作（新增模块或跨模块时按需填写）

组合 T-009、T-010、T-011 各段模块 → 输出 `PipelineOutput` 给转换门面 T-016。

#### 实现说明

- 链接读取一律用 `getAttribute` 配合 `new URL(raw, baseUrl)`，严禁 `el.href`/`el.src` IDL 属性导致空基准解析到 localhost。
- `PipelineOutput` 字段名统一为 `originalCounts`/`sourceCounts` 作为 `PipelineOutput` 内部载体（注意：它们只属于流水线内部返回值，**最终 `ConversionResult` 顶层绝不放这两个字段，而是放进 `metrics.original`/`metrics.source`**——在 `types.ts` 与 `engine` 测试中都做明确断言）。
- 外链 CSS 挂载等待：若 Step 0 挂载后检测到未加载完成的 `<link rel='stylesheet'>`，用短上限（≤300ms `Promise.race`）等待其 `load` 事件后降级继续，防不可达外链卡死流水线（NFR 降级规则）。

#### 权威文档引用
- **API 契约**：[api-contract.md](../../../tech/api-contract.md) 数据字典 `QualityWarning`（12 code 与 5 action 枚举）、`RemovedRegion`、`StructureCounts`
- **技术架构**：[tech-arch.md](../../../tech/tech-arch.md) 4.3 节 Step 7–8 规范、2.3 节 `runPipeline` 签名、10.1 节 P0-5 承接
- **环境事实**：[dev-info.md](../../../info/dev/dev-info.md) 第 1～5 节与第 7 节（精确版本、目录入口、命令、固定端口 5180/18080、环境变量键名）
- **项目规则**：[project-rules.md](../../../rules/project-rules.md) 第 1～4 节（北极星最高准则、术语、技术栈与转换正确性硬约束、安全与数据边界）

### 实施步骤

1. 实现 `step7Normalize.ts` 懒加载回填（含 `srcset` 解析）、`new URL` 绝对化与危险协议剥离、样式/临时属性清理与零宽清理。
2. 实现 `pipelineMeta.ts`（Step 2 前元数据快照提取与全部质量启发式生成，核对每个 `code`/`action` 属于数据字典枚举）与 `step8Output.ts`（同源序列化、`StructureCounts` 计算、`removedRegions` 9 枚举过滤/去祖先嵌套/字段补全）。
3. 在 `core/pipeline/types.ts` 定稿 `PipelineOutput`（含 `originalCounts: StructureCounts`/`sourceCounts: StructureCounts`/`pipelineMs` 等）并在 `index.ts` 串联 Step 0–8（`restoreRawImgSrc` 插在 Step 5 前）与 `try/finally` 销毁。
4. 编写 Vitest 覆盖 P0-5 用例 11/13/14 前半与元数据提前提取、归因过滤，并在真实 Chrome 隔离上下文跑真实 `<style>` 类隐藏+fixed 悬浮（用例 14）与窗口宽 1920/1200 稳定性（用例 12），确认离屏 iframe 异常路径也销毁。

### 技术输入与交付

- **输入产物**：T-009、T-010、T-011 三个流水线分段模块
- **历史关联**：无（首轮开发，无既有旧版本功能或历史返工任务）
- **输出产物**：`web/src/core/pipeline/step7Normalize.ts`、`web/src/core/pipeline/step8Output.ts`、`web/src/core/pipeline/pipelineMeta.ts`、`web/src/core/pipeline/index.ts`、`web/src/core/pipeline/pipeline.test.ts`（计划路径以代码格式列出，待本任务执行时创建）
- **对接阶段**：转换门面 T-016

### 验证与验收

> 实现前列计划，执行后补实际结果。验证按 [project-rules.md](../../../rules/project-rules.md) 与 [tech-arch.md](../../../tech/tech-arch.md) 的分层工具矩阵执行，必验项与阶段反馈按 `22-stage-gates.md` 验收分工区分。

| 验收内容与依据 | 必验或阶段反馈 | 前置条件与验证步骤 | 预期结果 | 工具或确认人 | 实际结果与判定 | 证据或补证动作 |
|---|---|---|---|---|---|---|
|Step 7 回填/绝对化/零宽/清理完整且不残留临时标记（P0-5 用例 11/14 后半）|必验（L1 技术）|输入 `data-src` 占位图、含零宽字符段落与 `<code>` 内特殊字符、`<style>`/`<base>` 跑 `runPipeline` 并检查输出与离屏 DOM|图片绝对化为 `https://example.com/img/real.png`，正文无零宽而 `<code>` 内字符未误改；输出无 `<style>`/`<link>`/`<base>`/`data-w2m-uid` 等临时属性，保留 `data-tex`/`data-code-lang`；离屏 iframe 已销毁|Agent（Vitest + DOM 断言）| 已通过（L1 技术）：Vitest 累计 57/57 通过（本任务 pipeline.test.ts 9 例），tsc --noEmit 与 eslint . 均 exit 0。data-src 占位图回填并绝对化为 https://example.com/img/real.png，srcset 取 1200w 最大候选绝对化；非 pre/code 文本零宽与 NBSP 清理而 code 内零宽保留；输出无 style/link/base/meta 与 data-w2m-uid 等临时属性，保留 data-tex 与 data-code-lang；originalCounts/sourceCounts 严格 5 键；removedRegions 全为 4 字段 9 枚举数字 uid 且无祖先嵌套重复；正常、styleProbe 抛错、AbortController 取消路径均触发 domHost.dispose 且离屏 iframe 数归零 | [t012-verification.json](../../../test/evidence/M1/M1-5C-r1/t012-verification.json)、[t012-vitest.log](../../../test/evidence/M1/M1-5C-r1/t012-vitest.log)、[t012-tsc.log](../../../test/evidence/M1/M1-5C-r1/t012-tsc.log)、[t012-eslint.log](../../../test/evidence/M1/M1-5C-r1/t012-eslint.log)、[t012-chrome.json](../../../test/evidence/M1/M1-5C-r1/t012-chrome.json) |
|真实 Chrome 类隐藏/fixed 去除与 1920/1200 视口稳定性（P0-5 用例 14/12）|必验（L1 技术）|在 Chrome 隔离上下文用 `runPipeline` 处理 `<style>.mobile-copy{display:none}.side-float{position:fixed;...}</style>` 样本并在主窗口宽 1920px/1200px 各跑一次|真实 CSS 计算后类隐藏文字与客服浮层均不在 `convertedSourceHtml`；两种主窗口宽度输出字符串 100% 一致|Agent（Chrome DevTools MCP 隔离实测）| 已通过（L1 技术）：隔离无痕 Chrome（--incognito + 独立临时 user-data-dir）实测 smart/denoised-full/raw-full 三档下 .mobile-copy 类隐藏文字与 .side-float 客服链接均不进入 convertedSourceHtml，style 标签在 Step 5 后全部移除；主窗口宽 1920px 与 1200px（CDP Emulation.setDeviceMetricsOverride，innerWidth 实测 1920/1200）两次转换源 HTML 字符串 100% 全等。实测中额外发现并修复 2 个北极星真实缺陷（0×0 未加载图误删、慢挂起图导致 iframe load 超时），修复后挂起图场景单次转换仅 24~56ms，异常与取消路径 iframe 全部销毁 | [t012-chrome.json](../../../test/evidence/M1/M1-5C-r1/t012-chrome.json)、[t012-chrome-scenario.mjs](../../../test/evidence/M1/M1-5C-r1/t012-chrome-scenario.mjs)、[t012-real-defects.json](../../../test/evidence/M1/M1-5C-r1/t012-real-defects.json)、[t012-chrome-mount-timeout-run.json](../../../test/evidence/M1/M1-5C-r1/t012-chrome-mount-timeout-run.json) |
|质量警告枚举准确且元数据在 `<meta>` 删除前提取（P0-5 用例 13）|必验（L1 技术）|测试登录墙 80 字、800 字末尾分页（第 1/共 5 页+下一页链接）、180 字正常短文、2 个非白名单大 iframe 与含 author/published meta 的样本|前两类分别产生 `LOGIN_WALL_SUSPECTED`/`PAGINATION_PARTIAL` 且 `action==='switch-to-file'`，正常短文零误报；外部 iframe 警告含数量 2；`sourceMeta` 素材拿到真实 `author`/`published`（未因 Step 2 删 meta 丢失）|Agent（Vitest）| 已通过（L1 技术）：80 字可见密码框样本产 LOGIN_WALL_SUSPECTED 且 action=switch-to-file；约 800 字末尾第 1 / 共 5 页 + 下一页链接样本产 PAGINATION_PARTIAL 且 action=switch-to-file；180 字正常短文三类警告零误报；截断短语+隐藏块产 TRUNCATED_SUSPECTED(switch-to-file)；2 个非白名单大 iframe 产 NON_WHITELIST_IFRAMES_REMOVED 且 message 含数量 2；全部排除产 SELECTION_EMPTY。meta[name=author] 与 article:published_time 在 Step 2 删除前快照，sourceMeta.author=李四、published=2026-12-01T08:00:00Z 正确保留。所有 QualityWarning 过 schema 且按 code 去重 | [t012-verification.json](../../../test/evidence/M1/M1-5C-r1/t012-verification.json)、[t012-vitest.log](../../../test/evidence/M1/M1-5C-r1/t012-vitest.log)、[t012-tsc.log](../../../test/evidence/M1/M1-5C-r1/t012-tsc.log)、[t012-eslint.log](../../../test/evidence/M1/M1-5C-r1/t012-eslint.log)、[t012-chrome.json](../../../test/evidence/M1/M1-5C-r1/t012-chrome.json) |

- **验证步骤**：在对应包工作目录执行测试与静态检查，测试临时文件用受控临时目录并在结束后清理；浏览器验证使用独立隔离环境。
- **质量门控**：`tsc --noEmit`、`eslint .`、`vitest run` 全部 exit 0；真实 Chrome 样式与视口测试脚本通过。
- **验收标准**：
  - `runPipeline` 完整串联 Step 0→8 固定顺序、`finally` 销毁离屏 iframe，输出同源 `convertedSourceHtml` 与 5 键 `StructureCounts`（`originalCounts`/`sourceCounts`）。
  - `removedRegions` 严格只含契约 4 字段与 9 枚举 `category`、数字字符串 `uid`；所有 `QualityWarning.code`/`action` 与数据字典枚举一致。
- **基线证据**：无（非重构任务；前置需求与架构基线为已验收 PRD v0.7 与 `M1-3-r2` 技术架构 v1.1）
- **证据落点**：计划统一归档至工作区持久目录 `docs/test/evidence/M1/M1-5C-r1/`（位于工作区持久证据目录、未被 .gitignore 忽略；任务执行后回填实际报告、日志与证据链接，临时目录禁用规则遵循 Skill 长期证据归档约定）

### 待验证线索

- 2026-12-24 待验证线索：无额外未证实假设；实现阈值与行为以已验收 PRD、tech-arch 与 api-contract 数据字典为准。

### 风险与恢复

- **风险**：局部实现偏差导致与契约不一致。
- **兼容性**：无（首轮开发，严格遵循已冻结共享契约）。
- **回滚/恢复**：回退本任务新增文件或按本任务前快照恢复对应改动文件，保留验证证据。

<a id="t-013"></a>
## Turndown 实例工厂与自定义正确性规则（表格/删除线/代码/公式/去图片/空链接）

任务 ID：T-013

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

`runPipeline` 输出的 `convertedSourceHtml`（T-012）→ `convertHtmlToMarkdown` → `core/engine.ts`（T-016）拼接出处块与图片映射；`renderMarkdownToSafeHtml`（T-016）后续负责把 `~~`、GFM 表、回退 HTML `<table>` 正确渲染。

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

- **输入产物**：T-008 `ConversionSettings` 与常量；T-007 安装好的 Turndown 与 GFM 插件；T-012 产物结构约定（可用 fixture HTML 独立单测）
- **历史关联**：无（首轮开发，无既有旧版本功能或历史返工任务）
- **输出产物**：`web/src/core/turndown/factory.ts`、`web/src/core/turndown/rules/tableRules.ts`、`web/src/core/turndown/rules/codeRule.ts`、`web/src/core/turndown/rules/textRules.ts`、`web/src/core/turndown/factory.test.ts`（计划路径以代码格式列出，待本任务执行时创建）
- **对接阶段**：T-016（`core/engine.ts` 组合门面）与右栏预览渲染

### 验证与验收

> 实现前列计划，执行后补实际结果。验证按 [project-rules.md](../../../rules/project-rules.md) 与 [tech-arch.md](../../../tech/tech-arch.md) 的分层工具矩阵执行，必验项与阶段反馈按 `22-stage-gates.md` 验收分工区分。

| 验收内容与依据 | 必验或阶段反馈 | 前置条件与验证步骤 | 预期结果 | 工具或确认人 | 实际结果与判定 | 证据或补证动作 |
|---|---|---|---|---|---|---|
|默认 GFM/删除线/任务列表/代码围栏与参数开关行为正确（P0-4 用例 1、3、5、6）|必验（L1 技术）|运行 `factory.test.ts` 全部用例（`tsc` 与 `vitest run`）|默认输出含 GFM 管道表、`~~...~~`、匹配 `/^-\s+\[[ xX]\]/m` 任务项和带 `python` 语言标签的三反引号围栏；`headingStyle`/`linkStyle` 等参数变更输出随之改变；`tables=false` 零表格输出；竖线代码不被转义；`$E=mc^2$` 与单元格反斜杠竖线转义正确|Agent（Vitest）| 已通过（L1 技术）：factory.test.ts 11 个用例全部通过（全项目累计 68/68），tsc --noEmit 与 eslint . 均 exit 0。默认输出 GFM 管道表、~~双波浪~~（del/s/strike 三标签）、匹配 /^-\s+\[[ xX]\]/m 的 [x]/[ ] 任务项与 ```python 围栏；headingStyle(atx/setext)、bulletListMarker(-/*/+) 、emDelimiter、strongDelimiter、linkStyle(linked/referenced full/shortcut)、hr 参数改变输出随之改变；tables=false 输出无管道表也无 <table> 且重开恢复；Python 竖线代码在 fenced 下原样保留、indented 每行 4 空格不带语言、含三反引号自动用四反引号围栏、非法语言标签过滤；$E=mc^2$ 与 $$a^2 + b^2$$ 正确、关闭 keepMathLatex 按降级文本输出；单元格块级换行折叠 <br>、奇偶反斜杠单层转义使 DOM 回读文本与原网页逐字一致；keepImages=false 无 ![，removeEmptyLinks=true 去空/# 链接保留文字且不误伤含图 <a> 与正常锚点 | [t013-verification.json](../../../test/evidence/M1/M1-5C-r1/t013-verification.json)、[t013-vitest.log](../../../test/evidence/M1/M1-5C-r1/t013-vitest.log)、[t013-tsc.log](../../../test/evidence/M1/M1-5C-r1/t013-tsc.log)、[t013-eslint.log](../../../test/evidence/M1/M1-5C-r1/t013-eslint.log) |
|复杂表格互斥 HTML 回退与 `tables`/`tableSafety` 优先级正确（I2 规则）|必验（L1 技术）|用独立 `markdown-it({html:true})`（不调用应用渲染模块）回读含普通表、含 `<pre>` 表、`colspan` 表与无 `<th>` 表的混合输入输出|普通表 GFM 回读行列矩阵正确；复杂表 `<pre>` 内代码逐字相等无被 `<br>` 压扁；无 `<th>` 表保留 HTML `<table>` 可回读；代码块内 `![](...)` 或竖线不受规则污染|Agent（Vitest 独立回读断言）| 已通过（L1 技术）：用独立 markdown-it({ html: true, linkify: true }) 回读（未调用应用渲染模块）验证：普通文本表含空白文本节点首格仍带 \| 前缀、align left/center/right 分隔符 :--/:-:/ --: 正确、DOM 行列矩阵完全一致；含 <pre> 表、colspan、rowspan 与嵌套表输出 HTML <table> 回读后行列与原结构完整，其中含空行的 <pre> 代码回读后 textContent 逐字相等且 table 内无 <p> 插入（修复了 markdown-it html_block type 6 被 <table> 内空行截断的真实缺陷，详见 t013-notes.json）；无 <th> 表落入 GFM keep 回退输出 HTML <table> 可回读；tableSafety=false 普通表回落 GFM 原生行为；代码块内竖线与图片语法不受表格规则污染 | [t013-verification.json](../../../test/evidence/M1/M1-5C-r1/t013-verification.json)、[t013-vitest.log](../../../test/evidence/M1/M1-5C-r1/t013-vitest.log)、[t013-notes.json](../../../test/evidence/M1/M1-5C-r1/t013-notes.json) |
|多次实例化无规则污染且模块依赖单向|必验（L1 技术）|先用 `tables=false, strikethrough=false` 实例转换，再用默认实例转换同一 HTML；`rg` 扫描 `core/turndown/` import 路径|后一次转换不受前一次关闭开关影响（输出完整表格和双波浪删除线）；`core/turndown/` 无 `pipeline`、`export` 或 `react` import|Agent（Vitest + 静态扫描脚本）| 已通过（L1 技术）：先用 tables=false/strikethrough=false/keepImages=false 实例转换再用默认实例与工厂实例交叉转换，后一次完整输出管道表、~~双波浪~~ 与图片无规则污染；静态扫描 4 个生产文件（剥离注释）无 pipeline、export、react、markdown-it、jsdom import，factory.ts 仅导入 tables 与 taskListItems（无 gfm 总包与原生 strikethrough）。待验证线索 linkStyle=referenced + 含链接复杂表单测通过：引用定义全部位于 </table> 之后，渲染 HTML 无定义文本泄漏、表内外链接 href 回读全部正确 | [t013-verification.json](../../../test/evidence/M1/M1-5C-r1/t013-verification.json)、[t013-vitest.log](../../../test/evidence/M1/M1-5C-r1/t013-vitest.log)、[t013-tsc.log](../../../test/evidence/M1/M1-5C-r1/t013-tsc.log)、[t013-eslint.log](../../../test/evidence/M1/M1-5C-r1/t013-eslint.log)、[t013-notes.json](../../../test/evidence/M1/M1-5C-r1/t013-notes.json) |

- **验证步骤**：本任务测试环境默认 `node`（Turndown 自带浏览器/Node 根节点处理，输入字符串 HTML）或在需要 `window` 时用 jsdom 测试环境，不修改生产包依赖。
- **质量门控**：`tsc --noEmit`、`eslint .`、`vitest run` 全部 exit 0。
- **验收标准**：
  - `createTurndownService` 每次新建隔离实例且装配顺序与 tech-arch 5.2 完全一致。
  - 删除线输出双波浪 `~~`、表格单层转义不重复转义已转义竖线、复杂表保留 HTML 且与管道规则互斥、`tables=false` 不输出任何表格。
  - P0-4 用例 1/3/5/6 及 I2 互斥测试全部通过，断言使用正则匹配 GFM 任务项而非死字符串。
- **基线证据**：无（非重构任务；前置需求与架构基线为已验收 PRD v0.7 与 `M1-3-r2` 技术架构 v1.1）
- **证据落点**：计划统一归档至工作区持久目录 `docs/test/evidence/M1/M1-5C-r1/`（位于工作区持久证据目录、未被 .gitignore 忽略；任务执行后回填实际报告、日志与证据链接，临时目录禁用规则遵循 Skill 长期证据归档约定）

### 待验证线索

- 2026-12-24 待验证线索（2026-12-25 T-013 实测关闭）：`linkStyle: 'referenced'` 与自定义规则返回块级 `\n\n` 组合时引用链接定义 `[1]: url` 不会被插入到 HTML `<table>` 内部中间——引用定义统一追加在 `</table>` 之后的文档末尾；附带实测确认 Turndown 先 `process` 子节点再调用自定义 `replacement` 会使表内 `<a>` 在末尾多出一条未引用编号定义（原 HTML `<table>` 内仍为原生 `<a href>` 无占位符，`markdown-it` 回读与渲染完全正常不泄漏）。同时修复复杂表 `<pre>` 内空行触发 `markdown-it` `html_block` type 6 截断问题（`<pre>` 内换行序列化为 `&#10;` 实体），回读代码逐字相等。实测记录见 `docs/test/evidence/M1/M1-5C-r1/t013-notes.json`。

### 风险与恢复

- **风险**：`addRule` 的 unshift 优先级导致 `w2mTableCell` 与复杂表 HTML 规则同时命中子单元格产生双重输出；必须严格保持 tech-arch 5.2 的 `closest('table')` 互斥 filter。
- **兼容性**：无
- **回滚/恢复**：删除 `core/turndown/` 目录下本任务文件（不影响其他模块，调用方 T-016 尚未接入）。

<a id="t-014"></a>
## Markdown 消毒渲染与预览文档构造模块 `core/render`（不含 engine 门面）

任务 ID：T-014

### 目标与边界

#### 目标
提供独立可验证的安全渲染与预览 srcdoc 构造模块（只输出字符串与统计，不依赖 React、不做端到端转换编排）。

#### 范围内
- `taskListRule.ts`：`markdown-it` core ruler（`inline` 后执行）将列表项开头匹配 `/^\[[ xX]\]\s+/` 的文本片段替换为 `html_inline` token `<input type='checkbox' disabled>`（`[x]`/`[X]` 加 ` checked`），不引第三方插件
- `markdownRenderer.ts`：`renderMarkdownToSafeHtml(markdown, opts?)` 先 `stripFrontmatter`（接收 `frontmatterData`），用 `MarkdownIt({ html: true, linkify: true, breaks: false })` + 任务列表 rule 渲染；**消毒前用 DOMParser 移除所有 `type` 非 `checkbox` 的 `<input>` 并序列化回字符串**；交 DOMPurify `{ USE_PROFILES: { html: true }, FORBID_TAGS: ['style','form','button','textarea','select','object','embed','script','iframe'], FORBID_ATTR: ['srcdoc'], ADD_DATA_URI_TAGS: ['img'] }`；`uponSanitizeElement` hook 仅对保留的 `<input>` 强制 `type=checkbox` 与 `disabled` 并删 `form`（**绝不调用 `removeChild`**）；`afterSanitizeAttributes` 对 `<a>` 去 `javascript:`/`vbscript:`/`data:text/html` 并加 `rel='noopener noreferrer nofollow'`；图片地址只通过 `opts.resolveImagePreview` 在渲染副本上把 `images/...` 映射为 `previewUrl`（支持安全位图 `data:image/...` 与 http(s)）
- 渲染返回结构：`{ html, headings, tables, codeBlocks, images, textChars, structureCounts, frontmatterData }`（其中 `structureCounts` 为 `StructureCounts` 5 键对象供漏斗 `markdown` 段直接复用，`headings` 等 5 个数字与 `structureCounts` 同值兼容公开签名），全部在消毒后且不含 Frontmatter 的 HTML 上用 `DOMParser` 统计
- `previewStyles.ts`：导出内置排版 CSS 常量 `W2M_PREVIEW_CSS`（与单 HTML 导出同源排版）与 `W2M_HTML_CSS_VERSION`（如 `'w2m-html-css-1'`）
- `previewDoc.ts`：`buildPreviewSrcdoc(sourceHtml, opts)` 严格按 tech-arch 7.1 顺序用 DOM API 构造（清 `meta[http-equiv]`/`script`/`on*`/`srcdoc` → `<head>` 首位 CSP meta → 第 2 位合法 http(s) `<base>` → 包内资源 `refs` 替换为 `previewUrl` 绝对同源形式（仅预览副本）→ **全部 `<a>` 移除 `href`/`target`/`ping`/`download` 并把原 `href` 存 `data-preview-href`/`title`** → 附加链接点线下划线提示 CSS）；`buildRightPreviewSrcdoc(renderedHtml, frontmatterData)` 用 DOM API 生成完整 HTML（CSP meta 首位 + 内联 `W2M_PREVIEW_CSS`；若 `frontmatterData` 非空在顶部用 `<details><summary>`/`<dl><dt><dd>` 全 `textContent` 生成默认收起“文档属性”折叠条，**绝不用 `<h1>`～`<h6>`**；正文放消毒 HTML）
- `resolvePreviewSandbox(opts)`：输入 `{ pointSelectActive, onlyInScope, markRemoved, leftView, docId, srcHash, modeEpoch }`，按已确认沙箱矩阵返回 `{ sandbox, iframeKey, readableByParent }`——`pointSelectActive` 或非点选 `!onlyInScope && markRemoved`（预览视图）返回 `{ sandbox: 'allow-same-origin', iframeKey: 'sandbox-dom-...', readableByParent: true }`，其余返回 `{ sandbox: '', iframeKey: 'sandbox-isolated-...', readableByParent: false }`；末尾硬断言永不包含 `allow-scripts`

#### 范围外
- 本模块只产出字符串与统计，不使用 `dangerouslySetInnerHTML`、不实现 `core/engine.ts`（归 T-016）
- 预览 srcdoc 的去 `href` 或 `previewUrl` 替换只作用于预览副本，绝不回传 Turndown

#### 不变项（重构任务必填）
- 无（非重构任务）

### 技术方案

#### 影响位置
- **页面/组件/状态**：无 React 组件（产物供 `<iframe srcdoc>` 消费）
- **服务端路由/服务/API**：`EmbeddedResource.refs`/`previewUrl` 类型（只读消费）
- **数据模型/迁移/存储**：消毒 HTML 字符串、Frontmatter 数据对象与 `StructureCounts`

#### 模块协作（新增模块或跨模块时按需填写）

本任务为 T-016 提供漏斗 Markdown 段统计，为左右面板提供预览 srcdoc 与沙箱参数。

#### 实现说明

- 图片 `resolveImagePreview` 映射必须在 `markdown-it` 解析前的副本字符串或 token 阶段安全进行，且 `markdown` 原字符串不被修改；导出的 `.md` 不使用此替换结果。
- DOMPurify 在浏览器直接用其 sanitize，在 jsdom Vitest 中通过 `createDOMPurify(window)` 绑定测试 window（封装内部 helper 确保两环境行为一致）。

#### 权威文档引用
- **API 契约**：[api-contract.md](../../../tech/api-contract.md) 数据字典 `StructureCounts` 与 `EmbeddedResource`
- **技术架构**：[tech-arch.md](../../../tech/tech-arch.md) 5.4 节渲染管线 4 步、7.1 节沙箱矩阵与 srcdoc 构造顺序
- **环境事实**：[dev-info.md](../../../info/dev/dev-info.md) 第 1～5 节与第 7 节（精确版本、目录入口、命令、固定端口 5180/18080、环境变量键名）
- **项目规则**：[project-rules.md](../../../rules/project-rules.md) 第 1～4 节（北极星最高准则、术语、技术栈与转换正确性硬约束、安全与数据边界）

### 实施步骤

1. 实现 `taskListRule.ts`、`previewStyles.ts` 与 `markdownRenderer.ts`（预删非 checkbox input → DOMPurify 与两个 hook → 统计 `StructureCounts`）。
2. 实现 `previewDoc.ts` 的 `buildPreviewSrcdoc`、`buildRightPreviewSrcdoc` 与 `resolvePreviewSandbox`，写 Vitest 覆盖全部布尔组合与 P0-5 用例 16/P0-6 用例 4 渲染侧。
3. 在真实 Chrome 隔离上下文挂载 `sandbox=''` 左栏预览并发送真实键盘 `Tab`/`Enter` 激活链接，验证 `load` 次数恒为 1、零脚本执行。

### 技术输入与交付

- **输入产物**：T-008；`markdown-it@15.2.0` 与 `dompurify@3.5.2`
- **历史关联**：无（首轮开发，无既有旧版本功能或历史返工任务）
- **输出产物**：`web/src/core/render/taskListRule.ts`、`web/src/core/render/markdownRenderer.ts`、`web/src/core/render/previewStyles.ts`、`web/src/core/render/previewDoc.ts`、`web/src/core/render/index.ts`、`web/src/core/render/render.test.ts`（计划路径以代码格式列出，待本任务执行时创建）
- **对接阶段**：转换门面 T-016、导出器与左右面板

### 验证与验收

> 实现前列计划，执行后补实际结果。验证按 [project-rules.md](../../../rules/project-rules.md) 与 [tech-arch.md](../../../tech/tech-arch.md) 的分层工具矩阵执行，必验项与阶段反馈按 `22-stage-gates.md` 验收分工区分。

| 验收内容与依据 | 必验或阶段反馈 | 前置条件与验证步骤 | 预期结果 | 工具或确认人 | 实际结果与判定 | 证据或补证动作 |
|---|---|---|---|---|---|---|
|Frontmatter 剥离、checkbox 任务列表与 `StructureCounts` 5 键统计准确（P0-5 用例 16）|必验（L1 技术）|渲染含 frontmatter（title）、h1/table/pre/图片和 `- [x]`/`- [ ]` 任务列表的 Markdown，检查返回对象与属性条 HTML|正文无 `<h2>title:` 与 `<hr>` 泄漏；`frontmatterData` 含 title；`structureCounts` 5 键数值与实际正文节点数完全一致；任务列表渲染为 disabled checkbox 且状态正确；`buildRightPreviewSrcdoc` 生成的属性条不含任何 h1–h6 标签|Agent（Vitest）| 已通过（L1 技术）：Vitest 累计 74/74 通过（render.test.ts 6 个综合用例覆盖必验全组合），tsc 与 eslint 均 exit 0。含 title 的 Frontmatter 经 stripFrontmatter 剥离后无 <h2>title: 与 <hr> 泄漏，frontmatterData 含 title；structureCounts 严格 5 键（images=2、tables=1、codeBlocks=1、headings=2、textChars 去空白字数）与实际正文节点完全一致，5 个平铺数字字段与 structureCounts 同值；列表项开头 - [x]/- [ ]/- [X] 均渲染为 disabled checkbox 且 checked 状态准确，普通段落 [x] 不转换；buildRightPreviewSrcdoc 顶部 <details class="w2m-meta-details"> 默认收起（无 open 属性）、含 summary 与 dl/dt/dd 且属性条内 0 个 h1–h6，正文 h1 正常保留在 main.w2m-doc 内，CSP meta 位于 head 首位并内联 W2M_PREVIEW_CSS | [t014-verification.json](../../../test/evidence/M1/M1-5C-r1/t014-verification.json)、[t014-vitest.log](../../../test/evidence/M1/M1-5C-r1/t014-vitest.log)、[t014-tsc.log](../../../test/evidence/M1/M1-5C-r1/t014-tsc.log)、[t014-eslint.log](../../../test/evidence/M1/M1-5C-r1/t014-eslint.log) |
|XSS 消毒与非 checkbox 预删无绕过、hook 无 `removeChild`|必验（L1 技术）|输入 script/img onerror/javascript:/data:text/html 链接/多个 text input 混合 payload，扫描源码并挂载 jsdom 检查|无 script/on*/危险 href，非 checkbox input 为 0；源码 hook 中 0 处 `removeChild`；挂载后全局污染变量未设置|Agent（Vitest + 静态扫描）| 已通过（L1 技术）：输入 script、img onerror、javascript:/vbscript:/data:text/html 链接、text/password/hidden/默认类型 input 与 checkbox form 属性、iframe/srcdoc、svg onload、object/embed 混合 payload，消毒后无 script/on*/srcdoc/iframe/form/button 残留，非 checkbox input 为 0，唯一存活 checkbox 强制 type=checkbox、disabled 且无 form 属性；危险 href 全部剥离且保留的 4 个链接 rel 均为 noopener noreferrer nofollow；图片仅保留 https 与受控白名单 src。挂载到 jsdom 文档后 8 个污染标记全局变量全部 undefined。静态扫描 markdownRenderer.ts 源码 0 处 DOM 结构移除调用字面与 JSX 危险注入属性；DOMPurify 使用模块级单次绑定实例注册一次 hook 不累积 | [t014-verification.json](../../../test/evidence/M1/M1-5C-r1/t014-verification.json)、[t014-vitest.log](../../../test/evidence/M1/M1-5C-r1/t014-vitest.log)、[t014-tsc.log](../../../test/evidence/M1/M1-5C-r1/t014-tsc.log)、[t014-eslint.log](../../../test/evidence/M1/M1-5C-r1/t014-eslint.log) |
|`buildPreviewSrcdoc` 去 `href` 防自导航与沙箱矩阵全组合红线|必验（L1 技术）|Vitest 断言无 `a[href]`、CSP meta 居 `<head>` 首位、`refs` 资源替换为 `previewUrl`；Chrome 隔离环境真实键盘 `Tab`/`Enter` 激活链接|无任何 `a[href]` 且 `data-preview-href` 保留；所有组合 `sandbox` 仅为 `''` 或 `'allow-same-origin'` 无 `allow-scripts`；真实键盘激活后 iframe `load` 保持 1、`contentDocument` 为 null 无报错|Agent（Vitest + Chrome `press_key`）| 已通过（L1 技术）：Vitest 断言 buildPreviewSrcdoc 无任何 a[href]（data-preview-href 与 title 完整保留原值、target/ping/download 已删）、CSP meta 为 head 第 1 个元素且 content 精确等于 script-src 'none'; object-src 'none'、合法 base 第 2 位且原宽松 CSP 与 meta refresh 均清除、refs 资源（含反斜杠与 srcset）替换为绝对同源 previewUrl、data-w2m-uid 默认保留 keepUids=false 可去。沙箱矩阵全部 8 组合真值表逐一核对与 design-spec 8.4 完全一致，sandbox 仅为 '' 或 'allow-same-origin' 无脚本令牌，resolvePreviewSandbox 与 resolvePreviewSandboxValue 双导出均测。真实 Chrome 隔离环境实测：sandbox='' 左栏 iframe 经真实鼠标点击链接位置与多轮 Tab/Enter/Space 键盘激活后 load 恒为 1、contentDocument 恒为 null、服务器收到目标跳转请求 0 次、脚本标记未设置；阳性对照组（同 sandbox='' 但保留 href）同样鼠标点击后 load 由 1 变 2 且服务器收到 1 次跳转请求，证明防自导航结论非假阳性 | [t014-verification.json](../../../test/evidence/M1/M1-5C-r1/t014-verification.json)、[t014-chrome.json](../../../test/evidence/M1/M1-5C-r1/t014-chrome.json)、[t014-chrome-scenario.mjs](../../../test/evidence/M1/M1-5C-r1/t014-chrome-scenario.mjs)、[t014-vitest.log](../../../test/evidence/M1/M1-5C-r1/t014-vitest.log) |

- **验证步骤**：在对应包工作目录执行测试与静态检查，测试临时文件用受控临时目录并在结束后清理；浏览器验证使用独立隔离环境。
- **质量门控**：`tsc --noEmit`、`eslint .`、`vitest run` 全部 exit 0；Chrome 真实键盘激活零自导航测试通过。
- **验收标准**：
  - `core/render` 公开函数签名与统计结构（含 `StructureCounts`）完整正确，无 Frontmatter 渲染泄漏。
  - 左栏预览结构层去 `href` 与 CSP 首位在真实 Chrome 下键盘激活零自导航，沙箱全组合无 `allow-scripts`。
- **基线证据**：无（非重构任务；前置需求与架构基线为已验收 PRD v0.7 与 `M1-3-r2` 技术架构 v1.1）
- **证据落点**：计划统一归档至工作区持久目录 `docs/test/evidence/M1/M1-5C-r1/`（位于工作区持久证据目录、未被 .gitignore 忽略；任务执行后回填实际报告、日志与证据链接，临时目录禁用规则遵循 Skill 长期证据归档约定）

### 待验证线索

- 2026-12-24 待验证线索：无额外未证实假设；实现阈值与行为以已验收 PRD、tech-arch 与 api-contract 数据字典为准。

### 风险与恢复

- **风险**：局部实现偏差导致与契约不一致。
- **兼容性**：无（首轮开发，严格遵循已冻结共享契约）。
- **回滚/恢复**：回退本任务新增文件或按本任务前快照恢复对应改动文件，保留验证证据。

<a id="t-015"></a>
## 出处块 `metadata` 与图片词法映射 `images`（含 `ImageSourceRef.key` 与旁表）

任务 ID：T-015

### 目标与边界

#### 目标
保证出处切换只改文首不动手改，图片源引用结构符合数据字典、合并回填全部 12 个 `ImageAsset` 字段且只改真实图片 token。

#### 范围内
- `metadata/sourceMeta.ts`：`extractSourceMeta(input)` 生成 `SourceMeta` 5 字段（`title` 必填非空回退链 `article.title`/`sourceDoc.title`/首个 h1/`fileName` 去扩展名/`'web2md'`；`source`/`author`/`published` 无真实声明为 **`null`** 绝不编造，`created` 本地日期 `YYYY-MM-DD` 字符串）
- `metadata/frontmatter.ts`：`buildMetadataBlock(meta, style)`——`frontmatter` 用 `yaml` 库双引号安全序列化非空字段（`source`/`author`/`published` 为 `null` 时不写该键），首尾 `---` 加空行；`quote` 输出真实 URL 引用块或无 URL 时 `> 标题：... ｜ 抓取日期：...`（绝不输出空链接 `[]()`）；`none` 返回 `''`；`stripFrontmatter(markdown)` 严格按 tech-arch 5.4 规则（YAML 非数组普通对象才剥离，返回 `{ body, data }`）；`replaceMetadataBlock(currentMarkdown, oldLength, newBlock)` 只替换 `[0, oldLength)` 区间（`oldLength` 夹紧在 `0..length`），返回 `{ markdown, metadataLength: newBlock.length }`
- `images/imageDataStore.ts`（或 `assetMap.ts` 内导出）：维护前端 `data:` 大字符串旁表 `dataUriStore: Map<string, string>`，提供 `putDataUri(dataUri): string`（返回生成旁表 key）、`getDataUri(key): string | undefined` 与按文档清理函数（对应 `tech-arch.md` 8.2）
- `images/assetMap.ts`：`ImageSourceRef` 严格按契约 `{ type: 'url' | 'data' | 'resource', key: string }` 构造（`type='url'` 时 `key` 为规范化 URL，`type='resource'` 时 `key` 为 `resourceId`，`type='data'` 时 `key` 为 `dataUriStore` 索引 key）；按规范化 key 去重维护 `ImageAsset`（**12 字段全部初始化**）；超过 200 去重项截取前 200 并产 `IMAGE_CANDIDATES_TRUNCATED` 警告数据
- `mergeImageResults(assets: ImageAsset[], batch: ImageBatchResponse): ImageAsset[]`——校验 `batch.items` 与已有目标按 `clientKey` 匹配（**优先按 `clientKey` 映射而非数组下标盲合并**；若位置对应则双保险核对），对返回项完整更新 `ImageAsset`：`status`（`'ready'`/`'failed'`）、`localPath`（**取后端 `item.relativePath`，仅当 `item.status==='ready'` 时非空，否则为 `null`**）、`mimeType`/`ext`/`byteSize`/`resourceId`/`previewUrl`（按 `item` 值回填）、`errorCode`/`errorMessage`（失败取 `item.error.code`/`message`，`ready` 时清为 `null`），`originalUrl` 与 `imageId` 保持不变
- `images/markdownTokens.ts`：`replaceImageTargets(markdown, resolve)` 词法状态机（跳过围栏代码块与行内代码，仅匹配 `![alt](target)` 并处理转义括号与可选 title；`resolve` 返回 `null` 保持原目标）；`collectMarkdownImages(markdown)` 只收集非代码图片引用；辅助映射函数 `mapImageTargetsForMode(markdown, assets, imageMode)` 实现 `online`/`local` 双向无损替换（`local` 只把 `ready` 项写 `localPath`，`online` 把已映射 `images/...` 还原为 `originalUrl`（或 `data:` 原引用））与显式 `removeFailedImageTargets`（供用户确认移除）

#### 范围外
- 不用全文裸 `String.replace` 替换图片 URL；不直接发 `fetch`（网络归 controller）
- `sourceRef` 绝不使用 `ref` 属性名（契约键名固定为 `key`）
- 不把 `relativePath` 以外的后端字段当作 `localPath` 来源（后端无 `localPath` 字段）

#### 不变项（重构任务必填）
- 无（非重构任务）

### 技术方案

#### 影响位置
- **页面/组件/状态**：无
- **服务端路由/服务/API**：消费 `ImageBatchResponse`/`ImageItemResult` 11 字段类型（只读）
- **数据模型/迁移/存储**：`SourceMeta`、出处块与 `metadataLength`、`ImageAsset[]` 与 `dataUriStore` 旁表（内存）

#### 模块协作（新增模块或跨模块时按需填写）

供 T-016（初次图片映射）、reducer（原子归并）与 controller（图片批次提交前经 `getDataUri(key)` 取真实 `dataUri`）使用。

#### 实现说明

- 构造 `ImageAsset` 时一次写全 12 个键，配合 `fe_types` 的 schema/TS 类型编译期强制检查少字段立即报错（开启 TS 严格对象字面量检查，禁止 `as ImageAsset` 强转绕过缺字段）。
- 重下或重试更新 `localPath` 时若后端返回新文件名（新 `relativePath`），reducer 基于最新 `state.markdown` 用 `replaceImageTargets` 同步把旧 `images/...` 替换为新 `localPath`（在 reducer 内原子完成）。

#### 权威文档引用
- **API 契约**：[api-contract.md](../../../tech/api-contract.md) 5.5 节 `ImageItemResult` 11 字段、5.6 节、数据字典 `SourceMeta`/`ImageAsset`/`ImageSourceRef`
- **技术架构**：[tech-arch.md](../../../tech/tech-arch.md) 5.4 节 `stripFrontmatter`、6.1 节图片 token 与映射、8.2 节 `data:` 旁表 Map 说明
- **环境事实**：[dev-info.md](../../../info/dev/dev-info.md) 第 1～5 节与第 7 节（精确版本、目录入口、命令、固定端口 5180/18080、环境变量键名）
- **项目规则**：[project-rules.md](../../../rules/project-rules.md) 第 1～4 节（北极星最高准则、术语、技术栈与转换正确性硬约束、安全与数据边界）

### 实施步骤

1. 实现 `sourceMeta.ts` 与 `frontmatter.ts`（用 `yaml` 库安全双引号序列化与区间精准替换）并写单测。
2. 实现 `dataUriStore` 旁表与 `assetMap.ts`（12 字段 `ImageAsset` 构建/去重/200 截取、`mergeImageResults` 按 `clientKey` 匹配 `relativePath` 与全字段回填）及 `markdownTokens.ts` 词法状态机。
3. 编写 Vitest 覆盖 P0-7 用例 7/8/10、P0-9 用例 3/8、乱序返回的批次结果按 `clientKey` 正确归位测试（模拟 `batch.items` 顺序与 assets 不同，验证按 `clientKey` 不错配）及 `data` 旁表存取与全 12 字段断言。

### 技术输入与交付

- **输入产物**：T-008 的完整类型定义；`yaml` 包
- **历史关联**：无（首轮开发，无既有旧版本功能或历史返工任务）
- **输出产物**：`web/src/core/metadata/sourceMeta.ts`、`web/src/core/metadata/frontmatter.ts`、`web/src/core/images/markdownTokens.ts`、`web/src/core/images/assetMap.ts`、`web/src/core/metadata/frontmatter.test.ts`、`web/src/core/images/images.test.ts`（计划路径以代码格式列出，待本任务执行时创建）
- **对接阶段**：转换门面、reducer 与导出器

### 验证与验收

> 实现前列计划，执行后补实际结果。验证按 [project-rules.md](../../../rules/project-rules.md) 与 [tech-arch.md](../../../tech/tech-arch.md) 的分层工具矩阵执行，必验项与阶段反馈按 `22-stage-gates.md` 验收分工区分。

| 验收内容与依据 | 必验或阶段反馈 | 前置条件与验证步骤 | 预期结果 | 工具或确认人 | 实际结果与判定 | 证据或补证动作 |
|---|---|---|---|---|---|---|
|`SourceMeta`/`metadataBlock` 真实字段与 `[0, metadataLength)` 替换（P0-7 用例 7/8）|必验（L1 技术）|生成/解析三档出处块并在正文手改两句后切换 `metadataStyle` 比对区间外文本|`source`/`author`/`published` 无声明为 null 且不写入 YAML；`none` 块为 `''`；替换后后缀 `slice(oldLength)` 逐字节相等，无编造键|Agent（Vitest）| 已通过（L1 技术）：Vitest 累计 84/84 通过（本任务新增 frontmatter.test.ts 4 例 + images.test.ts 6 例；frontmatter.ts 完整实现在 T-014 提前落地，本任务补全验证），tsc 与 eslint 均 exit 0。SourceMeta 严格 5 字段且过 SourceMetaSchema：title 回退链 article.title/readabilityTitle → docTitle/<title>/sourceTitle → 首个 h1 → fileName 去扩展名 → web2md；source 仅合法无 userinfo http(s) URL 否则 null；author 仅从 meta[name=author]/byline 真实提取；published 仅从 article:published_time 或 time[datetime] 提取，无声明严格 null 绝不拿 created 冒充；created 本地时区 YYYY-MM-DD 支持固定防跨午夜跳变。frontmatter 用 yaml 库默认键 PLAIN + 值 QUOTE_DOUBLE 序列化非空字段，首尾 --- 与空行齐全；quote 无 URL 输出 > 标题：... 绝不产 []()；none 返回 ''。三档切换经 replaceMetadataBlock 仅替换 [0, oldLength) 且 oldLength 夹紧 0..length，手改后缀逐字节相等 | [t015-verification.json](../../../test/evidence/M1/M1-5C-r1/t015-verification.json)、[t015-vitest.log](../../../test/evidence/M1/M1-5C-r1/t015-vitest.log)、[t015-tsc.log](../../../test/evidence/M1/M1-5C-r1/t015-tsc.log)、[t015-eslint.log](../../../test/evidence/M1/M1-5C-r1/t015-eslint.log) |
|`ImageSourceRef` 用 `key` 且旁表可用，`mergeImageResults` 按 `clientKey` 回填全部 12 字段|必验（L1 技术）|构造含 `data` 旁表 ref、`resource` ref 的 3 个 `ImageAsset` 与**乱序**返回的 `ImageBatchResponse`（含 ready `relativePath` 与 failed `error`）合并|每项 `sourceRef` 键为 `key`（`ref` 键不存在）；通过 `clientKey` 精确匹配到对应 `imageId` 而非按数组位置错配；`localPath` 精确等于 ready 项 `relativePath`；`mimeType`/`ext`/`byteSize`/`resourceId`/`previewUrl`/`errorCode`/`errorMessage` 等 12 字段全部符合数据字典规则|Agent（Vitest）| 已通过（L1 技术）：全部 ImageAsset 构造与合并均经 ImageAssetSchema 校验且字面量类型显式标注 ImageAsset（静态断言源码 0 处 as ImageAsset 强转），sourceRef 严格 { type, key }（无 ref 属性）。data 类型把完整 dataUri 存 dataUriStore 旁表、getDataUri(key) 可取回且 originalUrl=''；resource 类型 key 为 32 位 hex resourceId 且 resolvedUrl 非空时 originalUrl 取 resolvedUrl。构造 3 类来源资产并用乱序返回 ImageBatchResponse（C ready、A failed、B ready）合并：按 clientKey（对应 asset.imageId）精确归位到对应资产而非数组位置错配；localPath 精确等于 ready 项 item.relativePath（非 ready 为 null）；mimeType/ext/byteSize/resourceId/previewUrl/errorCode/errorMessage 12 字段全部按规则回填，originalUrl 与 imageId 保持不变 | [t015-verification.json](../../../test/evidence/M1/M1-5C-r1/t015-verification.json)、[t015-vitest.log](../../../test/evidence/M1/M1-5C-r1/t015-vitest.log)、[t015-tsc.log](../../../test/evidence/M1/M1-5C-r1/t015-tsc.log)、[t015-eslint.log](../../../test/evidence/M1/M1-5C-r1/t015-eslint.log) |
|图片 token 替换跳过代码块、仅 ready 写本地路径（P0-7 用例 10、P0-9 用例 3/8）|必验（L1 技术）|混合围栏/行内代码示例图片字符串、5 处重复 URL、pending/failed 项做双向模式切换|代码块与行内代码字符串逐字不变；仅 `ready` 写 `images/...`；同 URL 共用 `localPath`；手改文字不变|Agent（Vitest）| 已通过（L1 技术）：词法状态机 replaceImageTargets 跳过 ``` 与 ~~~ 围栏代码块、缩进代码块、按连续反引号长度配对的行内代码与反斜杠转义 \![ 文本，支持 alt 嵌套方括号、<...> 目标、圆括号 URL 深度配对与单双引号/括号 title，仅替换目标区间保留 title 且对含空格新目标正确处理尖括号不重复包裹。P0-9 用例 3 验证 5 处重复 URL 只对应 1 个 ImageAsset 与同一 localPath、2 个同名不同 URL 各自独立 localPath 不覆盖；P0-7 用例 10 与 P0-9 用例 8 验证 local/online 双向切换只改 ready 图片 token（pending/failed 保持原 URL 或原 data: URI 绝不写 images/ 死链），切回 online 把已映射 localPath（含重下新文件名经 oldAssets 映射）与 data 图片原 dataUri 无损还原，代码块与行内代码逐字不变，用户手改文字完全保留；removeFailedImageTargets 准确移除指定 failed 图片并返回 removedCount；超 200 去重项截取前 200 并产 IMAGE_CANDIDATES_TRUNCATED 警告 | [t015-verification.json](../../../test/evidence/M1/M1-5C-r1/t015-verification.json)、[t015-vitest.log](../../../test/evidence/M1/M1-5C-r1/t015-vitest.log)、[t015-tsc.log](../../../test/evidence/M1/M1-5C-r1/t015-tsc.log)、[t015-eslint.log](../../../test/evidence/M1/M1-5C-r1/t015-eslint.log) |

- **验证步骤**：在对应包工作目录执行测试与静态检查，测试临时文件用受控临时目录并在结束后清理；浏览器验证使用独立隔离环境。
- **质量门控**：`tsc --noEmit`、`eslint .`、`vitest run` 全部 exit 0。
- **验收标准**：
  - `metadata` 与 `images` 全部导出结构字段与数据字典一致（`sourceRef.key`、12 个 `ImageAsset` 字段齐全），无 `as` 强转漏字段。
  - `mergeImageResults` 按 `clientKey` 精确归位并正确使用 `relativePath` 与全字段回填；词法替换对代码块零误伤。
- **基线证据**：无（非重构任务；前置需求与架构基线为已验收 PRD v0.7 与 `M1-3-r2` 技术架构 v1.1）
- **证据落点**：计划统一归档至工作区持久目录 `docs/test/evidence/M1/M1-5C-r1/`（位于工作区持久证据目录、未被 .gitignore 忽略；任务执行后回填实际报告、日志与证据链接，临时目录禁用规则遵循 Skill 长期证据归档约定）

### 待验证线索

- 2026-12-24 待验证线索：无额外未证实假设；实现阈值与行为以已验收 PRD、tech-arch 与 api-contract 数据字典为准。

### 风险与恢复

- **风险**：局部实现偏差导致与契约不一致。
- **兼容性**：无（首轮开发，严格遵循已冻结共享契约）。
- **回滚/恢复**：回退本任务新增文件或按本任务前快照恢复对应改动文件，保留验证证据。

<a id="t-016"></a>
## 转换组合门面 `core/engine.ts`（生成严格 9 字段 `ConversionResult`）

任务 ID：T-016

### 目标与边界

#### 目标
单一职责产出完全符合数据字典 9 字段的 `ConversionResult` 与三段 `FunnelMetrics`，保证左栏预览与送入 Turndown 转换源 100% 同源。

#### 范围内
- 定义 `EngineDeps`（含 `domHost` 或 `domHostFactory`、`styleProbe`、`onProgress?`、`signal?`）与 `convertSourceDocument(source: SourceDocument, settings: ConversionSettings, imageAssets: ImageAsset[], imageMode: 'online' | 'local', deps: EngineDeps): Promise<ConversionResult>`（在 tech-arch 2.3 四参签名基础上把当前 `imageMode` 放入显式参数或 `deps.imageMode`，选择一种并在公开类型中固定，保持调用方一致）
- 内部顺序：① 记开始时间调 `runPipeline({ html: source.html, baseUrl: source.baseUrl, settings, fallbackBaseUrl: source.baseUrl }, deps)`（得到 `PipelineOutput`）→ ② 调 `convertHtmlToMarkdown(pipelineOut.convertedSourceHtml, settings)` 得到 Turndown 直接输出 **`rawBodyMarkdown`**（不含出处块、不做本地图片路径改写）与 `turndownMs` → ③ 调 `extractSourceMeta` 与 `buildMetadataBlock(sourceMeta, settings.metadataStyle)` 得到 **`metadataBlock`** 与 `metadataLength`（`metadataStyle='none'` 时 `metadataBlock=''`、`metadataLength=0`）→ ④ 用 `mapImageTargetsForMode(rawBodyMarkdown, imageAssets, imageMode)` 在当前图片模式上只做图片 token 映射（不改正文）得到正文段，与 `metadataBlock` 拼接成当前 **`markdown`** → ⑤ 调 `renderMarkdownToSafeHtml(markdown)`（内部剥离 Frontmatter）得到 `structureCounts` 作为 `metrics.markdown`
- 组装 `ConversionResult` 严格 9 字段：`{ rawBodyMarkdown, metadataBlock, metadataLength, markdown, isDirty: false, metrics: { original: pipelineOut.originalCounts, source: pipelineOut.sourceCounts, markdown: markdownCounts, pipelineMs: pipelineOut.pipelineMs, turndownMs, totalMs }, removedRegions: pipelineOut.removedRegions, sourceMeta, warnings }`（`warnings` 合并 `source.warnings` 后端警告映射或流水线 `warnings` 按 `code` 去重，字段类型统一为 `QualityWarning[]` 并在 controller 层区分来源展示）

#### 范围外
- 禁止在 `ConversionResult` 上输出数据字典 9 字段之外的任何契约外顶层键
- 不访问 `localStorage`、不发网络请求、不依赖 React

#### 不变项（重构任务必填）
- 无（非重构任务）

### 技术方案

#### 影响位置
- **页面/组件/状态**：无
- **服务端路由/服务/API**：无
- **数据模型/迁移/存储**：`ConversionResult`（严格数据字典 9 字段）

#### 模块协作（新增模块或跨模块时按需填写）

接收流水线（`pipe_p4_output`）、Turndown（`turndown`）、metadata/images（`meta_images`）与渲染（`render_mod`）输出，供 reducer 与 controller 调用。

#### 实现说明

- 为 `ConversionResult` 返回值写 TS 显式类型标注（`const result: ConversionResult = {...}`），并用 Vitest 断言 `Object.keys(result).sort()` 严格等于数据字典 9 个键——从编译与运行双层杜绝多键漏键。
- `metrics` 同样断言 `Object.keys(metrics).sort()` 恰为 6 键（`original`/`source`/`markdown`/`pipelineMs`/`turndownMs`/`totalMs`）。

#### 权威文档引用
- **API 契约**：[api-contract.md](../../../tech/api-contract.md) 数据字典 L555–574（`ConversionResult` 9 字段与 `FunnelMetrics` 6 字段）
- **技术架构**：[tech-arch.md](../../../tech/tech-arch.md) 2.3 节 `core/engine.ts` 职责与 8.1 节 `ConversionResult`
- **环境事实**：[dev-info.md](../../../info/dev/dev-info.md) 第 1～5 节与第 7 节（精确版本、目录入口、命令、固定端口 5180/18080、环境变量键名）
- **项目规则**：[project-rules.md](../../../rules/project-rules.md) 第 1～4 节（北极星最高准则、术语、技术栈与转换正确性硬约束、安全与数据边界）

### 实施步骤

1. 实现 `core/engine.ts` 串接 5 个纯核心模块并显式标注返回类型。
2. 编写 Vitest（注入内存 `domHost` 或 jsdom 可用 `domHost` + `createSnapshotMapStyleProbe`）覆盖：返回对象键集合严格为数据字典 9 键、`rawBodyMarkdown` 不含出处块而 `markdown` 含 `metadataBlock` 且切片长度一致、图片 local 模式 `markdown` 中 ready 项为 `images/...` 而 `rawBodyMarkdown` 保持原在线 URL、三段漏斗图片数 20→8→8（P0-6 用例 7 数据基础）。

### 技术输入与交付

- **输入产物**：T-012、turndown、T-014、T-015 四个模块全部就绪
- **历史关联**：无（首轮开发，无既有旧版本功能或历史返工任务）
- **输出产物**：`web/src/core/engine.ts`、`web/src/core/engine.test.ts`（计划路径以代码格式列出，待本任务执行时创建）
- **对接阶段**：reducer 与 controller 本地转换调度

### 验证与验收

> 实现前列计划，执行后补实际结果。验证按 [project-rules.md](../../../rules/project-rules.md) 与 [tech-arch.md](../../../tech/tech-arch.md) 的分层工具矩阵执行，必验项与阶段反馈按 `22-stage-gates.md` 验收分工区分。

| 验收内容与依据 | 必验或阶段反馈 | 前置条件与验证步骤 | 预期结果 | 工具或确认人 | 实际结果与判定 | 证据或补证动作 |
|---|---|---|---|---|---|---|
|`ConversionResult` 与 `FunnelMetrics` 字段集合精确等于数据字典|必验（L1 技术）|Vitest 断言 `Object.keys` 排序数组与数据字典字段列表逐字相等|顶层恰好 9 键（`rawBodyMarkdown`/`metadataBlock`/`metadataLength`/`markdown`/`isDirty`/`metrics`/`removedRegions`/`sourceMeta`/`warnings`），无任何契约外键；`metrics` 恰 6 键|Agent（Vitest）| 已通过（L1 技术）：Vitest 累计 88/88 通过（engine.test.ts 4 个用例），tsc --noEmit 与 eslint . 均 exit 0。返回值用 const result: ConversionResult 显式类型标注并经运行时 ConversionResultSchema 校验通过：Object.keys(result) 排序严格等于数据字典 9 键（rawBodyMarkdown/metadataBlock/metadataLength/markdown/isDirty/metrics/removedRegions/sourceMeta/warnings），Object.keys(metrics) 严格等于 6 键（original/source/markdown/pipelineMs/turndownMs/totalMs），顶层不含 originalCounts/sourceCounts 等契约外键，warnings 保持严格 12 code QualityWarning 枚举（后端 WarningItem 不混入） | [t016-verification.json](../../../test/evidence/M1/M1-5C-r1/t016-verification.json)、[t016-vitest.log](../../../test/evidence/M1/M1-5C-r1/t016-vitest.log)、[t016-tsc.log](../../../test/evidence/M1/M1-5C-r1/t016-tsc.log)、[t016-eslint.log](../../../test/evidence/M1/M1-5C-r1/t016-eslint.log) |
|出处/图片/漏斗同源一致性正确（P0-6 用例 7、P0-9 映射联动）|必验（L2 功能）|用 20 图噪音样本在 `online` 与 `local`（部分 ready）两种模式下调用门面并核对各字段|`rawBodyMarkdown` 不含出处与 `images/` 路径，`markdown` 符合当前 `imageMode` 且出处块长度正确；`metrics.original.images=20`、`source.images=8`、`markdown.images=8`，`markdown` 段 `headings` 不含 Frontmatter|Agent（Vitest）| 已通过（L2 功能）：用 20 图噪音样本（正文 8 图 + aside 广告 12 图，denoised-full）与 6 ready/2 failed 映射表在 online 与 local 两种模式调用门面：原始输入 metrics.original.images=20、转换源 metrics.source.images=8、最终 metrics.markdown.images=8（local 模式下经 resolveImagePreview 在渲染统计副本映射 previewUrl 使漏斗图片数准确为 8，而 markdown 原文只含干净 images/ 路径绝不含 previewUrl）；rawBodyMarkdown 不含出处块也不含 images/ 本地路径始终保持原在线 URL，markdown 按当前 imageMode 与出处样式拼接且 metadataLength 精确等于 metadataBlock.length（metadataStyle=none 时均为 0）；剥离文首出处块后正文主标题恢复为 # 且 headings 不含 Frontmatter title；onPreviewSources 透传 convertedSourceHtml 与带 data-w2m-uid 的 sourceHtmlWithUids 供左栏预览，domHostFactory 与 signal 取消传播正常，resource 类型内嵌图片在无 resolvedUrl 时通过原引用基准正确映射 localPath | [t016-verification.json](../../../test/evidence/M1/M1-5C-r1/t016-verification.json)、[t016-vitest.log](../../../test/evidence/M1/M1-5C-r1/t016-vitest.log)、[t016-tsc.log](../../../test/evidence/M1/M1-5C-r1/t016-tsc.log)、[t016-eslint.log](../../../test/evidence/M1/M1-5C-r1/t016-eslint.log) |

- **验证步骤**：在对应包工作目录执行测试与静态检查，测试临时文件用受控临时目录并在结束后清理；浏览器验证使用独立隔离环境。
- **质量门控**：`tsc --noEmit`、`eslint .`、`vitest run` 全部 exit 0。
- **验收标准**：
  - `core/engine.ts` 一次返回严格符合数据字典的 9 字段 `ConversionResult` 与 6 字段 `FunnelMetrics`，无契约外键。
  - `rawBodyMarkdown` 与 `markdown` 语义区分清晰，同源与图片模式映射测试通过。
- **基线证据**：无（非重构任务；前置需求与架构基线为已验收 PRD v0.7 与 `M1-3-r2` 技术架构 v1.1）
- **证据落点**：计划统一归档至工作区持久目录 `docs/test/evidence/M1/M1-5C-r1/`（位于工作区持久证据目录、未被 .gitignore 忽略；任务执行后回填实际报告、日志与证据链接，临时目录禁用规则遵循 Skill 长期证据归档约定）

### 待验证线索

- 2026-12-24 待验证线索：无额外未证实假设；实现阈值与行为以已验收 PRD、tech-arch 与 api-contract 数据字典为准。

### 风险与恢复

- **风险**：局部实现偏差导致与契约不一致。
- **兼容性**：无（首轮开发，严格遵循已冻结共享契约）。
- **回滚/恢复**：回退本任务新增文件或按本任务前快照恢复对应改动文件，保留验证证据。

<a id="t-017"></a>
## API 请求封装、`httpAdapter` 与 `mockAdapter`（协议层独立任务）

任务 ID：T-017

### 目标与边界

#### 目标
独立交付与状态逻辑解耦的 HTTP 协议适配层，提供与真实接口完全同构的 `httpAdapter`（联调默认可用）和 `mockAdapter`（测试/离线 Mock）。

#### 范围内
- `api/client.ts`：`ApiError` 类（`status: number`、`code: string`、`message: string`、`details: Record<string, unknown>`、`requestId: string | null`——无 HTTP 响应的网络错误为 `null`）；统一请求函数按接口传入 `API_CLIENT_TIMEOUTS` 对应超时（health 2000ms/fetch 18000ms/files 35000ms/images 150000ms/resource 15000ms，与外部 `AbortSignal` 合并并清理 timer）；非 2xx 解析 `ErrorBodySchema` 提取 `code`/`message`/`details`/`requestId`（无 JSON 体时用 HTTP 状态生成通用错误并用响应头 `X-Request-Id` 兜底）；**2xx 响应用对应响应 zod schema 解析（默认剥离未知键但严格校验必填字段）**，解析失败抛 `ApiError`（message 为固定文案“后端响应格式异常或与当前页面版本不一致，请刷新页面重试”）
- 接口函数：`health.ts` `checkHealth`、`fetchApi.ts` `fetchByUrl`（`url`/`allowPrivate`/`forcedCharset` camelCase）、`fileApi.ts` `parseFile`（`FormData` 字段 `file` 与 `forcedCharset`，不手动设 Content-Type）、`imageApi.ts` `downloadImages`、`resourceUrl.ts` `resourceAbsoluteUrl` 与 `fetchResourceBytes`（供预览与导出拉取二进制字节）
- `api/types.ts` 定义 `ApiAdapter` 接口（方法签名与上述真实函数一一对应：`checkHealth`/`fetchByUrl`/`parseFile`/`downloadImages`/`fetchResourceBytes`）
- `api/httpAdapter.ts`：实现 `ApiAdapter` 的真实 HTTP 版本（直接调用上述函数，**作为应用运行默认适配器**供 URL 早期真实链路验证与日常使用）
- `api/mockAdapter.ts`：实现同签名 `ApiAdapter` 的 Mock 版本（返回符合 `api-contract.md` v1.2 全部 schema 的 fixture——`FetchResponse`/`FileParseResponse`/`ImageBatchResponse`（含 `batchId`/`relativePath`/`fromCache` 等全部字段）/`HealthResponse`（含 `apiVersion`）/`ErrorBody`，支持注入延迟与模拟 403/PDF/部分失败/过期，供 Vitest 与后端未启动时的离线演示注入）

#### 范围外
- 本层只处理 HTTP 协议与 `zod` 校验，不写 reducer 状态转移、防抖或弹窗逻辑（归 controller）
- 响应 schema 禁止加 `.strict()` 拒绝未知响应键（遵循契约 2.6 strip 规则）

#### 不变项（重构任务必填）
- 无（非重构任务）

### 技术方案

#### 影响位置
- **页面/组件/状态**：无
- **服务端路由/服务/API**：对接 `/api/v1` 全部 5 接口与 `/api/v1/resources/<id>` 字节读取
- **数据模型/迁移/存储**：无本地存储（纯请求适配）

#### 模块协作（新增模块或跨模块时按需填写）

本任务实现 `ControllerDeps.api` 接口类型供后续 reducer 与 controller 注入；`url_shell_ui` 默认注入 `httpAdapter` 实现真实链路。

#### 实现说明

- 超时错误与主动取消区分：`signal.aborted` 时抛出的 AbortError 原样传递或标记 `code='CANCELLED'` 由 controller 静默处理（不弹错误条）；超时触发单独超时信号时转可读超时提示，且 `fetch` 接口 18s 超时确保服务端 15s 的 504 `UPSTREAM_TIMEOUT` JSON 优先被解析为 `ApiError(code='UPSTREAM_TIMEOUT')`。
- `mockAdapter` 的 fixture 必须先在 Vitest 中通过 `fe_types` 的真实响应 `zod` schema 校验，保证 Mock 与契约 100% 同构。

#### 权威文档引用
- **API 契约**：[api-contract.md](../../../tech/api-contract.md) 2.4/2.6 节（超时与取消/兼容）、第 3 节错误码与第 5 章接口表
- **技术架构**：[tech-arch.md](../../../tech/tech-arch.md) 2.3 节 `api/` 模块契约（`ApiError` 签名）、10.1 节 P0-8 承接
- **环境事实**：[dev-info.md](../../../info/dev/dev-info.md) 第 1～5 节与第 7 节（精确版本、目录入口、命令、固定端口 5180/18080、环境变量键名）
- **项目规则**：[project-rules.md](../../../rules/project-rules.md) 第 1～4 节（北极星最高准则、术语、技术栈与转换正确性硬约束、安全与数据边界）

### 实施步骤

1. 实现 `api/client.ts`（合并 signal/分接口超时、`ErrorBodySchema` 解析、响应 strip 解析与 `ApiError`）及 mock `fetch` 单测。
2. 实现 `health`/`fetch`/`file`/`image`/`resourceUrl` 接口函数与 `ApiAdapter` 接口类型。
3. 实现 `httpAdapter.ts` 与 `mockAdapter.ts`（fixture 过真实 `zod` schema 验证），编写 Vitest 验证各接口超时值正确传入信号、18s 内服务端 504 错误体能优先解析、`zod` 失败固定文案与未知响应键剥离。

### 技术输入与交付

- **输入产物**：T-008 的请求/响应 `zod` schema 与 `API_CLIENT_TIMEOUTS` 常量
- **历史关联**：无（首轮开发，无既有旧版本功能或历史返工任务）
- **输出产物**：`web/src/api/client.ts`、`web/src/api/health.ts`、`web/src/api/fetchApi.ts`、`web/src/api/fileApi.ts`、`web/src/api/imageApi.ts`、`web/src/api/resourceUrl.ts`、`web/src/api/types.ts`、`web/src/api/httpAdapter.ts`、`web/src/api/mockAdapter.ts`（计划路径以代码格式列出，待本任务执行时创建）
- **对接阶段**：controller 注入与步骤 6 整合

### 验证与验收

> 实现前列计划，执行后补实际结果。验证按 [project-rules.md](../../../rules/project-rules.md) 与 [tech-arch.md](../../../tech/tech-arch.md) 的分层工具矩阵执行，必验项与阶段反馈按 `22-stage-gates.md` 验收分工区分。

| 验收内容与依据 | 必验或阶段反馈 | 前置条件与验证步骤 | 预期结果 | 工具或确认人 | 实际结果与判定 | 证据或补证动作 |
|---|---|---|---|---|---|---|
|各接口客户端超时常量独立正确（18s/35s/150s/2s/15s）且优先收到服务端 504 结构化错误|必验（L1 技术）|Vitest fake timers 测试 `/fetch` 在服务端 15s 返回 504 JSON `UPSTREAM_TIMEOUT` 时解析为对应 `ApiError.code`，而非 18s 客户端超时 Abort|`/fetch` 在 15s 收到 504 后 `ApiError.code === 'UPSTREAM_TIMEOUT'` 且 `details.upstreamStatus`/`phase` 可读取；其余接口超时阈值分别等于 2000/18000/35000/150000/15000ms|Agent（Vitest fake timers）| 已通过（L1 技术）：Vitest 累计 92/92 通过（api.test.ts 4 个综合用例），tsc 与 eslint 均 exit 0。常量核对 health=2000、fetch=18000、files=35000、images=150000、resource=15000ms；Vitest fake timers 实测 5 个接口分别在到阈值前（ms-1）保持挂起、到阈值瞬间以 ApiError(code='CLIENT_TIMEOUT', status=0, requestId=null) 拒绝；/fetch 在 15s 收到服务端 504 JSON UPSTREAM_TIMEOUT 时优先解析为 ApiError(code='UPSTREAM_TIMEOUT', status=504, requestId='aaa...32')，details.upstreamStatus=504 与 details.phase='total' 可读，未被 18s 客户端超时覆盖；外部 signal 主动取消抛 ApiError(code='CLIENT_ABORTED', status=0, requestId=null)。withClientTimeout 另加 Promise.race abort 兜底与 finally clearTimeout/移除外部监听 | [t017-verification.json](../../../test/evidence/M1/M1-5C-r1/t017-verification.json)、[t017-vitest.log](../../../test/evidence/M1/M1-5C-r1/t017-vitest.log)、[t017-tsc.log](../../../test/evidence/M1/M1-5C-r1/t017-tsc.log)、[t017-eslint.log](../../../test/evidence/M1/M1-5C-r1/t017-eslint.log) |
|`ErrorBody` 与 `ApiError` 类型区分及响应 strip 边界校验正确|必验（L1 技术）|测试合法错误体、网络 TypeError（无响应）、200 响应含未知新增可选字段、200 缺必填字段四类场景|合法错误体 `requestId` 保留非空字符串；网络 TypeError 转 `ApiError` 且 `requestId` 为 `null`；200 多未知键被 strip 后正常返回；缺必填键抛带固定提示语的 `ApiError`|Agent（Vitest）| 已通过（L1 技术）：合法 ErrorBody 解析后 requestId 保留非空字符串，响应头 X-Request-Id 与 body.requestId 不一致时以 body 为准且仅 console.warn 一次不二次抛错；非 JSON 代理 502 HTML 映射 INTERNAL_ERROR 并用 header requestId 兜底；网络 TypeError 映射 ApiError(code='NETWORK_ERROR', status=0, requestId=null)；200 响应含 futureNewField 等未知可选键被 zod 默认 strip 剥离后正常返回，跨字段不变量（如 baseUrl===finalUrl）严格校验；200 缺 finalUrl 必填键或返回非 JSON 文本均抛 ClientContractError（ApiError 子类，code='CLIENT_CONTRACT_ERROR' 非伪造后端码，message 严格等于固定文案“后端响应格式异常或与当前页面版本不一致，请刷新页面重试”，requestId 取 header 值）。下载批次 clientKey 顺序与请求不一致同样抛该固定契约错误；fileApi 用 FormData 字段 file/forcedCharset 且不手动设 Content-Type；请求体用 .strict() schema 验证 camelCase 字段，6.3 全部错误码文案与恢复动作映射可用 | [t017-verification.json](../../../test/evidence/M1/M1-5C-r1/t017-verification.json)、[t017-vitest.log](../../../test/evidence/M1/M1-5C-r1/t017-vitest.log)、[t017-tsc.log](../../../test/evidence/M1/M1-5C-r1/t017-tsc.log)、[t017-eslint.log](../../../test/evidence/M1/M1-5C-r1/t017-eslint.log) |
|`httpAdapter` 与 `mockAdapter` 同实现 `ApiAdapter` 且 Mock 数据全部通过契约 zod 校验|必验（L1 技术）|用同一组接口函数调用两个适配器并用 `fe_types` 响应 schema 验证返回值|两适配器 TS 类型均满足 `ApiAdapter`（编译期保证），Mock 全部响应样例 100% 通过契约 `zod` 解析|Agent（Vitest）| 已通过（L1 技术）：const httpTyped: ApiAdapter = httpAdapter 与 const mockTyped: ApiAdapter = mockAdapter 编译期满足同一接口；httpAdapter 直接组合 checkHealth/fetchByUrl/parseFile/downloadImages/fetchResourceBytes 真实函数可作默认适配器。mockAdapter 与 createMockAdapter(options) 的全部响应样例（HealthResponse 含 apiVersion、FetchResponse、FileParseResponse 含 resourceSetId/resources、ImageBatchResponse 含 batchId/relativePath/fromCache/summary 恒等式、图片单项 11 字段）100% 通过真实契约 zod schema 校验；支持 delayMs 延迟注入与 signal 取消及 403 SSRF_BLOCKED、PDF NON_HTML_RESPONSE、上传 PDF UNSUPPORTED_FILE_TYPE、空文件 400 EMPTY_FILE、图片部分/全部失败 NON_IMAGE_CONTENT、资源过期 404 RESOURCE_EXPIRED 场景模拟 | [t017-verification.json](../../../test/evidence/M1/M1-5C-r1/t017-verification.json)、[t017-vitest.log](../../../test/evidence/M1/M1-5C-r1/t017-vitest.log)、[t017-tsc.log](../../../test/evidence/M1/M1-5C-r1/t017-tsc.log)、[t017-eslint.log](../../../test/evidence/M1/M1-5C-r1/t017-eslint.log) |

- **验证步骤**：在对应包工作目录执行测试与静态检查，测试临时文件用受控临时目录并在结束后清理；浏览器验证使用独立隔离环境。
- **质量门控**：`tsc --noEmit`、`eslint .`、`vitest run` 全部 exit 0。
- **验收标准**：
  - 协议层独立交付，`ApiAdapter` 接口统一真实与 Mock 实现，默认 `httpAdapter` 可直接用于真实后端联调。
  - 分接口超时与 `requestId` 可空边界、响应 strip/请求 strict 规则全部通过测试。
- **基线证据**：无（非重构任务；前置需求与架构基线为已验收 PRD v0.7 与 `M1-3-r2` 技术架构 v1.1）
- **证据落点**：计划统一归档至工作区持久目录 `docs/test/evidence/M1/M1-5C-r1/`（位于工作区持久证据目录、未被 .gitignore 忽略；任务执行后回填实际报告、日志与证据链接，临时目录禁用规则遵循 Skill 长期证据归档约定）

### 待验证线索

- 2026-12-24 待验证线索：无额外未证实假设；实现阈值与行为以已验收 PRD、tech-arch 与 api-contract 数据字典为准。

### 风险与恢复

- **风险**：局部实现偏差导致与契约不一致。
- **兼容性**：无（首轮开发，严格遵循已冻结共享契约）。
- **回滚/恢复**：回退本任务新增文件或按本任务前快照恢复对应改动文件，保留验证证据。

<a id="t-018"></a>
## 会话纯状态机 `sessionReducer` 与白名单 `prefs` 模块（无网络副作用）

任务 ID：T-018

### 目标与边界

#### 目标
交付唯一纯函数状态转移源与白名单持久化模块，所有修改 `markdown` 的派生计算都在 reducer 内基于最新 state 原子完成。

#### 范围内
- `SessionState` 与 `SessionAction` 类型：顶层含 `source: SourceDocument | null`、`settings: ConversionSettings`、`result: ConversionResult | null`、`imageAssets: ImageAsset[]`、`imageMode: 'online' | 'local'`（会话态默认 `'online'`）、`pointSelect`（`active`/`subMode`/`savedOnlyInScope`/`hoverUid` 等纯可序列化字段）、`ui`（含 `splitRatio`/`leftView`/`rightView`/`onlyInScope`/`markRemoved`/`syncScroll`/`activeInputTab` 等）、`backendOnline`、`load`/`error`/`warnings`/`confirmDialog`、`computeSeq`/`batchSeq`、**`manualBackup: string | null`（顶层，绝不在 `result` 内）** 与 `pendingPointCommit`
- `sessionReducer(state, action): SessionState` 纯函数覆盖全部修改 `markdown` 的 action（`recomputeCompleted`、`imageBatchCompleted`、`imageModeChanged`、`metadataStyleChanged`、`markdownEdited`、`resetMarkdown`、`commitPointSettings` 等）：统一走内部纯函数 `deriveMarkdown(state)`——基于 `state.result.rawBodyMarkdown`（或当前最新基准）、当前 `imageMode` 与 `state.imageAssets` 做图片 token 映射、按 `metadataBlock` 拼接并同步 `metadataLength`；`imageBatchCompleted` 先调 `mergeImageResults` 更新 `imageAssets`（按 `clientKey` 归位，新 `relativePath` 自动同步）再派生 `markdown`，用 `documentId`/`computeSeq`/`batchSeq` 丢弃过期回执
- `isDirty` 与重置规则：`markdownEdited` 置 `isDirty=true`；`resetMarkdown` 恢复当前配置转换结果（`rawBodyMarkdown` + 当前 `metadataBlock` 并同步当前图片模式 token，保证 local 模式不丢失已 ready 图片映射）并置 `isDirty=false`、清 `manualBackup`；`metadataStyleChanged` 用 `replaceMetadataBlock` 只改 `[0, metadataLength)` 区间且 **`isDirty` 保持不变**（数据字典 L559）
- 点选原子快照 action：非 dirty 时 `requestPointCommit` 立即更新生效选择器；dirty 时只写 `pendingPointCommit` 打开确认（**已生效 `includeSelector`/`pickedExcludeStack` 与 `markdown` 不变**），确认时把当前 `markdown` 存顶层 `manualBackup`、置 `isDirty=false` 并一次应用 `pendingPointCommit`，取消仅清 `pendingPointCommit` 零副作用；`undoPointExclude`/`removePointExcludeAt` 也走该保护；`resetPointAll` 清 `includeSelector`/`includeTargetUid`/`pickedExcludeStack` 但**保留 `customCssSelectors`**；`sourceLoaded`（新 URL/新文件/新粘贴）清空 `includeSelector`/`includeTargetUid`/`pickedExcludeStack`/`customCssSelectors` 全部 4 项、重建空 `ImageAsset`、重置 `isDirty`
- `state/prefs.ts`：`loadPrefs(storage): { prefs: Partial<PersistedPrefs>, wasReset: boolean }`（`try/catch` 包 `getItem`/`JSON.parse`，用 `PrefsSchema.safeParse`；解析失败/含黑名单多余键时 `removeItem` 删键返回默认并置 `wasReset=true` 供 UI 一次性轻提示“本地参数偏好已重置为默认”）；`savePrefs(storage, settings, ui)`（只显式挑选白名单 28 个键构造新对象写入，绝不 `{...settings}` 展开，`try/catch` 捕获 `QuotaExceededError`/`SecurityError` 静默降级）

#### 范围外
- reducer 必须为纯函数（无 `fetch`/定时器/`localStorage` 直接读写/副作用）
- 绝不把 `manualBackup` 存进 `ConversionResult`，也不持久化黑名单字段（`allowPrivate`/`imageMode`/选择器/正文）

#### 不变项（重构任务必填）
- 无（非重构任务）

### 技术方案

#### 影响位置
- **页面/组件/状态**：无（导出类型供组件订阅）
- **服务端路由/服务/API**：无
- **数据模型/迁移/存储**：`SessionState`（内存）与 `localStorage` 白名单 JSON 字符串

#### 模块协作（新增模块或跨模块时按需填写）

供 controller（派发 action 与调用 `savePrefs`）与 React 组件（`useReducer` 订阅）使用。

#### 实现说明

- 为 `SessionState` 显式写 TS interface（`manualBackup` 在顶层），编译期与单测双层确保 `state.result` 内不存在 `manualBackup`。
- `loadPrefs` 失败判定严格按 `tech-arch.md` L661：遇到非 strict 对象或多黑名单键时按整体解析失败处理（删键回默认），不做逐键拼合。

#### 权威文档引用
- **API 契约**：[api-contract.md](../../../tech/api-contract.md) 数据字典（`ConversionResult` L559 `isDirty` 与 `metadataStyle` 规则）
- **技术架构**：[tech-arch.md](../../../tech/tech-arch.md) 7.3 节点选快照提交、8.1 节 mermaid `SessionState`、8.3 节 `PrefsSchema` 读写防护
- **环境事实**：[dev-info.md](../../../info/dev/dev-info.md) 第 1～5 节与第 7 节（精确版本、目录入口、命令、固定端口 5180/18080、环境变量键名）
- **项目规则**：[project-rules.md](../../../rules/project-rules.md) 第 1～4 节（北极星最高准则、术语、技术栈与转换正确性硬约束、安全与数据边界）

### 实施步骤

1. 实现 `sessionReducer.ts` 的 `SessionState`/`SessionAction` 类型与全部纯函数 action（统一 `deriveMarkdown` 归并）。
2. 实现 `state/prefs.ts` 严格白名单读写与失败删键/`QuotaExceededError` 降级。
3. 编写 Vitest 覆盖 P0-10 用例 4/6（撤销/chip/全部重置保留 `customCssSelectors`、新文档清空全部 4 项、dirty 点选取消与确认两路径）、P0-6 用例 3（dirty 保护）、P0-7 用例 8（`metadataStyle` 只改文首且 `isDirty` 不变）、图片批次按 `clientKey` 归并原子更新 `markdown` 与 `localPath`，以及 prefs 黑名单拒绝/损坏删键回默认（`wasReset=true`）/QuotaExceeded 静默测试。

### 技术输入与交付

- **输入产物**：T-008 类型与 `PrefsSchema`；`meta_images` 的纯映射函数
- **历史关联**：无（首轮开发，无既有旧版本功能或历史返工任务）
- **输出产物**：`web/src/state/sessionReducer.ts`、`web/src/state/prefs.ts`、`web/src/state/sessionReducer.test.ts`、`web/src/state/prefs.test.ts`（计划路径以代码格式列出，待本任务执行时创建）
- **对接阶段**：controller 派发动作与组件订阅

### 验证与验收

> 实现前列计划，执行后补实际结果。验证按 [project-rules.md](../../../rules/project-rules.md) 与 [tech-arch.md](../../../tech/tech-arch.md) 的分层工具矩阵执行，必验项与阶段反馈按 `22-stage-gates.md` 验收分工区分。

| 验收内容与依据 | 必验或阶段反馈 | 前置条件与验证步骤 | 预期结果 | 工具或确认人 | 实际结果与判定 | 证据或补证动作 |
|---|---|---|---|---|---|---|
|`manualBackup` 位于顶层且所有派生更新原子归并图片映射与 `isDirty` 规则|必验（L1 技术）|测试 `markdownEdited`→`metadataStyleChanged`、`imageBatchCompleted`（含新 `localPath`）、`resetMarkdown` 序列|`manualBackup` 只在 `state` 顶层出现；`metadataStyleChanged` 后正文手改逐字保留且 `isDirty` 仍为 `true`；图片更新后 `markdown` 中 `images/` 仅对应最新 `ready` 项且不错配；重置恢复当前转换结果且 `isDirty=false`|Agent（Vitest）| 已通过（L1 技术）：manualBackup 仅在 SessionState 顶层，ConversionResult 严格 9 键；markdownEdited 后切 metadataStyle 后缀逐字保留且 isDirty 保持 true；local 模式下 imageBatchCompleted 按 clientKey 乱序归并精准写 images/ 路径且代码块与手改不动，过期 documentId/batchSeq 回执丢弃；resetMarkdown 保留 local ready 映射并复位 isDirty、清 manualBackup | [t018-verification.json](../../../test/evidence/M1/M1-5C-r1/t018-verification.json)、[t018-vitest.log](../../../test/evidence/M1/M1-5C-r1/t018-vitest.log)、[t018-tsc.log](../../../test/evidence/M1/M1-5C-r1/t018-tsc.log)、[t018-eslint.log](../../../test/evidence/M1/M1-5C-r1/t018-eslint.log) |
|点选快照回滚/确认与文档级字段清空规则（P0-10 用例 4/6）|必验（L1 技术）|dirty 与非 dirty 两路测试点选锁定、排除、撤销、全部重置与新 `sourceLoaded`|dirty 取消时已生效选择器与 `markdown` 零变化；确认存顶层 `manualBackup`；`全部重置` 清锁定与点选栈但保留 `customCssSelectors`；新文档 `sourceLoaded` 清空全部 4 个选择器字段|Agent（Vitest）| 已通过（L1 技术）：非 dirty 点选立即生效；dirty 下 requestPointCommit/undo/chip/resetPointAll/unlock 只写严格 3 键 pointSelect.pendingPointDraft，取消已生效选择器与 markdown 逐字零变化，确认写顶层 manualBackup 并一次性应用且保留 customCssSelectors；全部重置保留手输 CSS；sourceLoaded 清空 4 个选择器字段并清理旧文档通知 | [t018-verification.json](../../../test/evidence/M1/M1-5C-r1/t018-verification.json)、[t018-vitest.log](../../../test/evidence/M1/M1-5C-r1/t018-vitest.log)、[t018-tsc.log](../../../test/evidence/M1/M1-5C-r1/t018-tsc.log)、[t018-eslint.log](../../../test/evidence/M1/M1-5C-r1/t018-eslint.log) |
|`prefs` 白名单完整、黑名单零持久化且失败删键回默认提示|必验（L1 技术）|Memory Storage 测试含 `allowPrivate`/`imageMode` 输入、损坏 JSON、混入 `customCssSelectors` 的存储值及抛 `QuotaExceededError` 的 storage|写入 JSON 键集合严格等于 28 个白名单键；`allowPrivate`/`imageMode`/选择器不出现在 JSON；失败读取调用 `removeItem` 返回默认且 `wasReset=true`；写超限静默不抛错|Agent（Vitest）| 已通过（L1 技术）：savePrefs 三种签名写入键集合严格等于 28 白名单键（源码与运行时双重验证零 spread、零黑名单）；损坏 JSON 与混入 customCssSelectors/allowPrivate/imageMode 等全部整体拒绝、removeItem 删键返回默认且 wasReset=true；QuotaExceededError/SecurityError/removeItem 异常全部静默不抛错 | [t018-verification.json](../../../test/evidence/M1/M1-5C-r1/t018-verification.json)、[t018-vitest.log](../../../test/evidence/M1/M1-5C-r1/t018-vitest.log)、[t018-tsc.log](../../../test/evidence/M1/M1-5C-r1/t018-tsc.log)、[t018-eslint.log](../../../test/evidence/M1/M1-5C-r1/t018-eslint.log) |

- **验证步骤**：在对应包工作目录执行测试与静态检查，测试临时文件用受控临时目录并在结束后清理；浏览器验证使用独立隔离环境。
- **质量门控**：`tsc --noEmit`、`eslint .`、`vitest run` 全部 exit 0。
- **验收标准**：
  - `sessionReducer` 为无副作用纯函数，状态字段归属与模型字段严格符合架构和数据字典，所有 `markdown` 变更在 reducer 内基于最新 state 原子计算。
  - `prefs.ts` 严格实现 8.3 白黑名单、失败删键回默认一次性提示标志与配额异常降级。
- **基线证据**：无（非重构任务；前置需求与架构基线为已验收 PRD v0.7 与 `M1-3-r2` 技术架构 v1.1）
- **证据落点**：计划统一归档至工作区持久目录 `docs/test/evidence/M1/M1-5C-r1/`（位于工作区持久证据目录、未被 .gitignore 忽略；任务执行后回填实际报告、日志与证据链接，临时目录禁用规则遵循 Skill 长期证据归档约定）

### 待验证线索

- 2026-12-24 待验证线索：无额外未证实假设；实现阈值与行为以已验收 PRD、tech-arch 与 api-contract 数据字典为准。

### 风险与恢复

- **风险**：局部实现偏差导致与契约不一致。
- **兼容性**：无（首轮开发，严格遵循已冻结共享契约）。
- **回滚/恢复**：回退本任务新增文件或按本任务前快照恢复对应改动文件，保留验证证据。

<a id="t-019"></a>
## 异步会话控制器 `sessionController`（防抖/取消/竞态/子批图片/健康探测）

任务 ID：T-019

### 目标与边界

#### 目标
独立交付纯副作用编排控制器（只通过注入的 `ApiAdapter`/`engine` 与 `dispatch` 工作），把 30+ action 的状态转移留给已验证的 reducer。

#### 范围内
- `createSessionController(dispatch, deps: ControllerDeps)`：`ControllerDeps` 注入 `api: ApiAdapter`（真实 `httpAdapter` 或 `mockAdapter`/测试 fake）、`convert: (source, settings, imageAssets, imageMode, deps) => Promise<ConversionResult>`（默认 `core/engine`）、`prefsStorage?: Storage` 与定时器接口（支持测试 fake timers）
- 三类新输入入口：`submitUrl(url, forcedCharset)`/`submitFile(file, forcedCharset)`/`submitPaste(html, baseUrl?)`（`submitPaste` 对应 P0-3 用例 1/2：**纯本地不调 `api`**，空输入提示、纯文本无 HTML 标签时产 `PLAIN_TEXT_PASTE` 确认“仍按纯文本段落转换”后转义包 `<p>` 处理；新输入成功生成新 `documentId` 的 `SourceDocument`，dispatch `sourceLoaded` 清空文档级选择器并执行一次转换，若当前 `imageMode==='local'` 随后自动触发新文档图片下载；新输入正常替换已加载内容不弹“重转覆盖”窗）
- 同输入配置更新 `updateSettings(partial)`：300ms 防抖本地重算（**绝不重新请求后端 `/fetch` 或 `/files/parse`**），若 `isDirty` 先触发统一覆盖确认流程（取消保留手改，确认备份后重算），防抖合并连续修改为最后一次；`metadataStyle` 变更单独走 `metadataStyleChanged` action（不防抖不重新跑 engine，只精准替换文首）；全局白名单参数变化同步调 `savePrefs`
- 并发与取消：单例请求 `AbortController`（`submitUrl`/`submitFile` 进行中重复触发被拦截不发出第 2 次请求，按钮层另有禁用），`cancelCurrentLoad()` abort 当前请求恢复可输入并保留上一次成功结果；维护单调递增 `requestSeq`/`computeSeq`/`batchSeq` 与当前 `documentId` 守卫，旧响应晚到一律 dispatch 后由序号守卫丢弃或控制器直接不派发
- 图片双模式调度 `startImageLocalMode`/`cancelImageBatch`/`retryFailedImages`/`removeFailedImages`：从当前生效 Markdown 收集图片去重（≤200 截取），把 `ImageAsset` 按 `sourceRef.type` 构造 API-4 项（`url` → `sourceType:'url'` + `url`；`data` → 经 `getDataUri(sourceRef.key)` 从旁表取真实 `dataUri` 传 `sourceType:'data'` + `dataUri`；`resource` → `sourceType:'resource'` + `sourceResourceId: sourceRef.key`），`clientKey = imageId`，传 `baseUrl` 与当前显式 `allowPrivate`；按 **10 项/子批** 顺序串行调 `api.downloadImages`，每子批返回立即 dispatch 更新（已 ready 项即时写 `images/...`），跨子批累计字节达 **100MB** 停止派发后续子批并提示剩余保留在线；取消时 abort 当前子批、不再发后续子批、保留已完成子批，提示“**已取消：成功 X 项已引用本地文件，其余保留在线链接，可点重试继续**”；`retryFailedImages` 只提交 `failed` 子集；`removeFailedImages` 经用户显式确认后移除失败图片 token（提示移除数量）
- 健康探测与健康联动：网络层 `ApiError`（`status===0` 或连接类错误）后自动触发 `checkHealth` 更新 `backendOnline`；提供 `startHealthPolling()`/`stopHealthPolling()`（**每 5s** `HEALTH_POLL_INTERVAL_MS` 调用一次轻量 `checkHealth`（`signal` 独立、超时 2s），页面 `document.hidden` 时跳过本次探测），供 `App` 挂载启动与卸载清理；手动重检 `recheckHealth()` 立即探测

#### 范围外
- 禁止在控制器闭包缓存旧 `markdown` 字符串拼好后整体 dispatch 覆盖（S3 红线：派生 `markdown` 更新一律 dispatch action 由 reducer 基于最新 state 计算）
- 控制器不直接渲染弹窗 DOM（通过 action 设置 `confirmDialog` 状态由 UI 组件渲染）

#### 不变项（重构任务必填）
- 无（非重构任务）

### 技术方案

#### 影响位置
- **页面/组件/状态**：无 React 组件（导出控制器工厂供 Context 注入）
- **服务端路由/服务/API**：只通过 `ControllerDeps.api: ApiAdapter` 调用后端，绝不绕过封装裸写 `fetch`
- **数据模型/迁移/存储**：内存定时器与 AbortController 句柄（提供 `dispose()` 全部清理）

#### 模块协作（新增模块或跨模块时按需填写）

绑定 reducer（`reducer_prefs`）与 API 层（`api_layer`），供 URL 最小工作台壳与完整工作台通过 React Context 调用。

#### 实现说明

- 控制器只保存请求控制元数据（seq 计数器、AbortController 引用、定时器 id），不保存业务 `markdown` 副本；重算触发时从最近一次已提交 `SourceDocument`/`ConversionSettings` 入参构造输入，结果回执携带 `computeSeq` 由 reducer 基于当前 state 原子合并。
- 提供 `controller.dispose()` 清除全部 timer 与 abort 监听，供测试 teardown 与组件卸载调用防泄漏。

#### 权威文档引用
- **API 契约**：[api-contract.md](../../../tech/api-contract.md) 2.6 节（取消/竞态/5s 健康探测/图片取消提示原文）与 5.5 节 API-4 参数
- **技术架构**：[tech-arch.md](../../../tech/tech-arch.md) 2.3 节 `state/` 契约与 S3 原子归并、6.1 节图片子批与映射、7.3 节确认快照
- **环境事实**：[dev-info.md](../../../info/dev/dev-info.md) 第 1～5 节与第 7 节（精确版本、目录入口、命令、固定端口 5180/18080、环境变量键名）
- **项目规则**：[project-rules.md](../../../rules/project-rules.md) 第 1～4 节（北极星最高准则、术语、技术栈与转换正确性硬约束、安全与数据边界）

### 实施步骤

1. 实现 `sessionController.ts` 骨架、`ControllerDeps`/`SessionController` 类型与 `submitUrl`/`submitFile`/`submitPaste` 入口。
2. 实现 `updateSettings`（300ms 防抖、`isDirty` 确认流与 `metadataStyle` 不重转直改）与 `savePrefs` 联动。
3. 实现图片 10 项子批串行/100MB 跨子批累计/取消保留与文案/重试失败/移除确认逻辑，和健康探测（5s 周期跳过 hidden + 失败触发 + 手动重检）与 `dispose()`。
4. 编写 Vitest（`vi.useFakeTimers()` + 可控 Promise fake `ApiAdapter`）覆盖 P0-4 用例 2（改参数防抖 300ms 本地重算且 `fetchByUrl` 调用 0 次新增）、P0-8 用例 2（防重复提交/取消后 signal 终止保留旧结果）、慢 A 快 B 竞态不覆盖、快速连续调参只算末次、`metadataStyle` 不重跑 engine、25 图分 10/10/5 子批顺序与第 2 子批取消后不再发第 3 子批且第 1 子批保留（含取消提示文案断言）、`data` 图片从 `dataUriStore` 旁表正确取出 `dataUri` 提交。

### 技术输入与交付

- **输入产物**：T-017 的 `ApiAdapter` 与 `reducer_prefs` 的 action 接口；`engine_facade` 转换入口
- **历史关联**：无（首轮开发，无既有旧版本功能或历史返工任务）
- **输出产物**：`web/src/state/sessionController.ts`、`web/src/state/sessionController.test.ts`（计划路径以代码格式列出，待本任务执行时创建）
- **对接阶段**：URL 最小工作台壳与完整工作台 Context 绑定

### 验证与验收

> 实现前列计划，执行后补实际结果。验证按 [project-rules.md](../../../rules/project-rules.md) 与 [tech-arch.md](../../../tech/tech-arch.md) 的分层工具矩阵执行，必验项与阶段反馈按 `22-stage-gates.md` 验收分工区分。

| 验收内容与依据 | 必验或阶段反馈 | 前置条件与验证步骤 | 预期结果 | 工具或确认人 | 实际结果与判定 | 证据或补证动作 |
|---|---|---|---|---|---|---|
|防抖 300ms 纯本地重算与 `metadataStyle` 不重转（P0-4 用例 2）|必验（L1 技术）|fake timers 下连续改参数与单独改 `metadataStyle`，spy `convert` 与 `api.fetchByUrl`|299ms 不重算，300ms 恰重算 1 次且不新增 `/fetch` 请求；`metadataStyle` 变更调用 `convert` 次数为 0 而 `markdown` 文首已更新|Agent（Vitest fake timers）| 已通过（L1 技术）：fake timers 下连续改参距末次 299ms 不触发、300ms 仅执行 1 次 convert 且参数为末次合并值，api.fetchByUrl/parseFile 新增调用均为 0；metadataStyle 单独变更立即精准替换文首且 convert 调用增加 0 次、不防抖；prefs 同步写入 28 白名单键 | [t019-verification.json](../../../test/evidence/M1/M1-5C-r1/t019-verification.json)、[t019-vitest.log](../../../test/evidence/M1/M1-5C-r1/t019-vitest.log)、[t019-tsc.log](../../../test/evidence/M1/M1-5C-r1/t019-tsc.log)、[t019-eslint.log](../../../test/evidence/M1/M1-5C-r1/t019-eslint.log) |
|防重复提交、取消与新旧响应竞态零串扰（P0-8 用例 2 控制器侧）|必验（L1 技术）|可控 Promise fake `api` 测 loading 连点、慢 A 后发快 B（A 后 resolve）、立即取消|`fetchByUrl` 只调 1 次；B 结果保持不被 A 覆盖；取消后 signal `aborted=true`、恢复可输入并保留上次结果|Agent（Vitest）| 已通过（L1 技术）：loading 连点（含跨 URL/文件入口）fetchByUrl 仅调 1 次；cancelCurrentLoad 使 signal.aborted=true、立即恢复可输入并保留上次 Markdown 且不弹错误不触发健康重检；慢 A 取消后快 B 先完成、A 强行迟到 resolve 不覆盖 B；并发重算旧 computeSeq 回执不覆盖新结果；403 SSRF 与网络层 status=0 错误保留旧结果且仅后者自动触发健康探测 | [t019-verification.json](../../../test/evidence/M1/M1-5C-r1/t019-verification.json)、[t019-vitest.log](../../../test/evidence/M1/M1-5C-r1/t019-vitest.log)、[t019-tsc.log](../../../test/evidence/M1/M1-5C-r1/t019-tsc.log)、[t019-eslint.log](../../../test/evidence/M1/M1-5C-r1/t019-eslint.log) |
|图片 10 项子批串行、取消保留已完成与提示文案、data 旁表取值正确|必验（L1 技术）|25 图（含 `url`/`data`/`resource` 三种 `sourceRef`）在第 2 子批取消，以及累计超 100MB 模拟|子批请求长度依次 10/10/5；第 2 子批取消后第 3 子批不发且提示含“已取消：成功 X 项已引用本地文件”；已 ready 子批写 `images/...`；`data` 项请求中的 `dataUri` 等于旁表真实字符串而非 `sourceRef.key` 索引名|Agent（Vitest）| 已通过（L1 技术）：30 图交错三类 sourceRef 按 10/10/10 串行、25 图取消用例验证子批长度序列 [10,10] 且第 3 子批（5 项）取消后未发出，第 1 子批 10 张 ready 实时写 images/ 保留，取消提示逐字等于「已取消：成功 10 项已引用本地文件，其余保留在线链接，可点重试继续」；data 项 dataUri 等于旁表真实完整字符串而非 sourceRef.key，resource 项 sourceResourceId 为 32 hex；首子批 10×10MB 达 100MB 后停止后续子批；retryFailedImages 只发 failed 子集；移除失败图片经确认执行且 manualBackup 可撤销。发现并修复 1 处真实死链缺陷：ready 资产重试转 failed 后旧 images/ 目标残留，已在 mapImageTargetsForMode 修复回退 originalUrl 并补 images.test.ts 回归 | [t019-verification.json](../../../test/evidence/M1/M1-5C-r1/t019-verification.json)、[t019-vitest.log](../../../test/evidence/M1/M1-5C-r1/t019-vitest.log)、[t019-tsc.log](../../../test/evidence/M1/M1-5C-r1/t019-tsc.log)、[t019-eslint.log](../../../test/evidence/M1/M1-5C-r1/t019-eslint.log)（上方 3 行为 `M1-5C-r1` 历史结果原样保留） |
| `M1-5C-r2` 重验（`Bug-002`）：StrictMode 在途健康请求同步 `dispose → startHealthPolling` 不取消、不丢首检且快速变绿，真实卸载仍正常取消 | 必验（L1 技术） | 前置：5C 因 `Bug-002` 退回进行中，`T-019` 处于开发中；在 `web/`（Node 24 corepack pnpm）先写可控 pending Promise 单测跑出失败复现，再做最小修复并跑 tsc/eslint/全量 Vitest | ① 同步执行 `startHealthPolling() → dispose() → startHealthPolling()`（不推进时间/微任务）时：请求 #1 的 signal 未被 abort、`checkHealth` 调用总次数为 1（复用在途请求不重复发），请求 #1 resolve 后无需等待 5s 定时器 `backendOnline` 即为 `true`；② 真实卸载（`dispose()` 后不重挂载）推进宏任务后：在途请求 signal `aborted === true`，后续不再发新健康请求；③ 既有健康轮询/防抖/竞态等单测不放宽全部通过，`tsc --noEmit`、`eslint .`、全量 `vitest run` 全 exit 0；④ 真实 Chrome 无痕打开 `http://127.0.0.1:5180` 首屏控制台无 `net::ERR_ABORTED /api/v1/health` 且后端徽标在 <1s 内显示已连接 | Agent（Vitest fake timers + 真实 Chrome 无痕） | 已通过（`M1-5C-r2` 实测全过）：① **测试先行复现**——未修复代码在同断言下失败（[首跑失败日志](../../../test/evidence/M1/M1-5C-r2/logs/t019-bug002-repro-fail.log)：`signals[0].aborted` 实测 `true` 预期 `false`，exit 1），证明测试精确命中根因；② **修复后同断言通过**——同步 `startHealthPolling → dispose → startHealthPolling`（不推进时间/微任务）时请求 #1 `signal.aborted === false`、未发新请求（`checkHealth` 调用次数保持 1，正确复用在途请求），请求 #1 resolve 后立即 `backendOnline === true`（不等 5s 周期）；真实卸载 `dispose()` 后同步未 abort、推进宏任务后 `signal.aborted === true` 且 20s 内无任何新增轮询（[修复后目标测试日志](../../../test/evidence/M1/M1-5C-r2/logs/t019-bug002-repro-pass.log) 13/13 通过）；③ 全量 `tsc --noEmit`、`eslint .`、`vitest run`（**179/179** 通过）与 `vite build` 全 exit 0，入口 chunk gzip 306.08 kB ≤ 800 KiB；④ 真实 Chrome 无痕（`--incognito` + 独立临时 `user-data-dir`）实测：开发态 `5180` 首屏 `ERR_ABORTED=0`、加载失败/取消数 `0`、6s 内 health 请求恰 2 次、徽标 **737.4ms** 变绿，正式构建 `18080` **284.1ms** 变绿且零 `ERR_ABORTED`，断连拦截变灰与恢复在线负向验证通过（[无痕验证报告](../../../test/evidence/M1/M1-5C-r2/browser-health-verify.json) `allPassed=true`） | [browser-health-verify.json](../../../test/evidence/M1/M1-5C-r2/browser-health-verify.json)、[tsc 日志](../../../test/evidence/M1/M1-5C-r2/logs/tsc.log)、[eslint 日志](../../../test/evidence/M1/M1-5C-r2/logs/eslint.log)、[全量 vitest 日志](../../../test/evidence/M1/M1-5C-r2/logs/vitest-all.log)、[vite build 日志](../../../test/evidence/M1/M1-5C-r2/logs/vite-build.log)、[无痕验证脚本](../../../test/evidence/M1/M1-5C-r2/scripts/browser-verify.cjs) |

- **验证步骤**：在对应包工作目录执行测试与静态检查，测试临时文件用受控临时目录并在结束后清理；浏览器验证使用独立隔离环境。
- **质量门控**：`tsc --noEmit`、`eslint .`、`vitest run` 全部 exit 0。
- **验收标准**：
  - `sessionController` 无闭包 `markdown` 缓存覆盖行为，全部状态派生由 reducer 完成。
  - 防抖/取消/竞态/图片子批与健康轮询全部经 fake timers 测试验证，单任务代码聚焦异步编排单一职责。
- **基线证据**：无（非重构任务；前置需求与架构基线为已验收 PRD v0.7 与 `M1-3-r2` 技术架构 v1.1）
- **证据落点**：计划统一归档至工作区持久目录 `docs/test/evidence/M1/M1-5C-r1/`（位于工作区持久证据目录、未被 .gitignore 忽略；任务执行后回填实际报告、日志与证据链接，临时目录禁用规则遵循 Skill 长期证据归档约定）

### 待验证线索

- 2026-12-24 待验证线索：无额外未证实假设；实现阈值与行为以已验收 PRD、tech-arch 与 api-contract 数据字典为准。

### 风险与恢复

- **风险**：局部实现偏差导致与契约不一致。
- **兼容性**：无（首轮开发，严格遵循已冻结共享契约）。
- **回滚/恢复**：回退本任务新增文件或按本任务前快照恢复对应改动文件，保留验证证据。

<a id="t-020"></a>
## CodeMirror 懒加载编辑器与左右基础对比面板（不含覆盖层与点选器）

任务 ID：T-020

### 目标与边界

#### 目标
交付纯展示受控的左右基础视图组件（不含三色覆盖层与点选交互，保证组件聚焦可独立测试）。

#### 范围内
- `CodeEditor.tsx`：props `{ value: string, onChange?: (v: string) => void, readOnly: boolean, language: 'html' | 'markdown', ariaLabel: string }`；`useEffect` 动态 `import()` 已声明的 5 个 `@codemirror/*` 子包（实施第一步核实 `@codemirror/view`/`state`/`commands`/`lang-html`/`lang-markdown` 导出符号，只用 package.json 已声明子包，不 import 传递依赖），创建含行号的编辑器实例；外部 `value` 与内部 doc 比对后同步防循环；`readOnly` 用 Compartment 或受控更新；卸载 `editorView.destroy()`；未加载完成显示轻量骨架
- `LeftPanel.tsx`：栏头 `输入网页` + `网页预览`/`HTML 源码` 分段（Radix RadioGroup）+ `点选` 开关按钮（props 回调，本卡只渲染按钮与激活态，点选浮层后续接入）；`onlyInScope`（默认 true）开关与说明（`raw-full` 且无排除/手输 CSS/锁定裁剪时按 PRD 置灰并显示“原始全文不做正文范围裁剪（仍清理隐藏重复副本），无需切换转换范围”）；`onlyInScope && !pointSelectActive` 时预览 srcdoc 与 HTML 源码严格展示 `convertedSourceHtml`（100% 同源），否则展示原始输入预览；预览 iframe 绑定 `resolvePreviewSandbox` 的 `sandbox` 与 `iframeKey`（React `key` 强制切换重建）和 `buildPreviewSrcdoc` 结果，代码只在 `sandbox==='allow-same-origin'` 且 `contentDocument` 非空时读取 DOM（本卡不挂内部监听）
- `RightPanel.tsx`：栏头 `Markdown` + `已手动修改` 徽标（`isDirty` 时显示）+ 仅 `isDirty` 可用的 `重置` 按钮（回调触发重置 action）+ `Markdown 源码`/`渲染预览` 分段；源码用可编辑 `CodeEditor`（`onChange` 上抛文本由外层 dispatch）；渲染预览用 `<iframe sandbox=''>`（无 `allow-same-origin` 无 `allow-scripts`）`srcdoc` 加载 `buildRightPreviewSrcdoc` 包装 HTML（含非标题 `<details>` 文档属性条）

#### 范围外
- 不实现三色覆盖层（归 T-030）与点选浮层（归 T-031）
- 组件内禁止 `dangerouslySetInnerHTML`、禁止直接读写 `localStorage` 或裸 `fetch`

#### 不变项（重构任务必填）
- 无（非重构任务）

### 技术方案

#### 影响位置
- **页面/组件/状态**：`web/src/components/compare/CodeEditor.tsx`、`LeftPanel.tsx`、`RightPanel.tsx`（及局部样式类）
- **服务端路由/服务/API**：无直接调用
- **数据模型/迁移/存储**：组件局部视图状态（iframe 引用、加载态）

#### 模块协作（新增模块或跨模块时按需填写）

由 T-021 组装进最小工作台壳验证真实渲染，后续完整组装时接入覆盖层与点选层。

#### 实现说明

- 沙箱 iframe `key` 完全使用 `resolvePreviewSandbox` 返回的 `iframeKey`（`sandbox` 字符串变化时 `key` 前缀从 `sandbox-isolated-` 变为 `sandbox-dom-` 或反向，React 必然销毁旧节点）。
- 所有样式类名使用完整字面量 Tailwind 类（不动态拼接颜色类名），默认浅色排版来自 token。

#### 权威文档引用
- **API 契约**：[api-contract.md](../../../tech/api-contract.md) 数据字典（`ConversionSettings`/`ConversionResult` 字段）
- **技术架构**：[tech-arch.md](../../../tech/tech-arch.md) 7.1 节沙箱矩阵与 `key` 重建、15.2 节主页面零 `dangerouslySetInnerHTML`
- **环境事实**：[dev-info.md](../../../info/dev/dev-info.md) 第 1～5 节与第 7 节（精确版本、目录入口、命令、固定端口 5180/18080、环境变量键名）
- **项目规则**：[project-rules.md](../../../rules/project-rules.md) 第 1～4 节（北极星最高准则、术语、技术栈与转换正确性硬约束、安全与数据边界）

### 实施步骤

1. 核实已安装 5 个 CodeMirror 子包导出并实现 `CodeEditor.tsx`（动态 import、行号、只读/可编辑、卸载 destroy）写 jsdom 挂载单测。
2. 实现 `LeftPanel.tsx`（视图切换、`onlyInScope` 置灰与同源选择、iframe `sandbox`/`key` 绑定）与 `RightPanel.tsx`（dirty 徽标重置、`<iframe sandbox=''>` srcdoc）。
3. 编写组件测试（`createRoot` + React `act`）断言沙箱组合切换时 iframe DOM 节点引用变化（证明销毁重建）、`onlyInScope` 数据源与 `convertedSourceHtml` 一致、`raw-full` 无裁剪置灰、编辑回调与 dirty 徽标/重置可用态，跑通 `tsc`/`eslint`/`vitest`。

### 技术输入与交付

- **输入产物**：T-014 的 srcdoc/沙箱函数与 `fe_types` 模型
- **历史关联**：无（首轮开发，无既有旧版本功能或历史返工任务）
- **输出产物**：`web/src/components/compare/CodeEditor.tsx`、`web/src/components/compare/LeftPanel.tsx`、`web/src/components/compare/RightPanel.tsx`、`web/src/components/compare/panels.test.tsx`（计划路径以代码格式列出，待本任务执行时创建）
- **对接阶段**：URL 最小工作台壳组装与后续覆盖层集成

### 验证与验收

> 实现前列计划，执行后补实际结果。验证按 [project-rules.md](../../../rules/project-rules.md) 与 [tech-arch.md](../../../tech/tech-arch.md) 的分层工具矩阵执行，必验项与阶段反馈按 `22-stage-gates.md` 验收分工区分。

| 验收内容与依据 | 必验或阶段反馈 | 前置条件与验证步骤 | 预期结果 | 工具或确认人 | 实际结果与判定 | 证据或补证动作 |
|---|---|---|---|---|---|---|
|`CodeEditor` 懒加载与卸载 `destroy` 不引未声明依赖|必验（L1 技术）|`rg` 扫描 `CodeEditor.tsx` import 来源并挂载/更新/卸载组件检查实例销毁|只 import package.json 已声明的 5 个 CodeMirror 子包或公开入口；卸载调用 `editorView.destroy()`，再次挂载无残留 DOM|Agent（Vitest + 脚本扫描）| 已通过（L1 技术）：静态扫描确认 CodeEditor.tsx 顶层零运行时 CodeMirror import，动态 import() 精确等于已声明的 5 个子包（state/view/commands/lang-markdown/lang-html），不用 meta/basic-setup；真实 jsdom 挂载生成 .cm-editor 与行号，props.value 变化经 Compartment/事务同步且 onChange 不回环，readOnly/language 切换 DOM 节点引用不变（未重建），卸载真实调用 EditorView.prototype.destroy 且 .cm-editor DOM 脱离文档，二次挂载无残留；发现并修复只读 changeFilter 误拦外部受控同步缺陷（改用 Transaction.remote 注解区分外部同步与用户粘贴/篡改） | [t020-verification.json](../../../test/evidence/M1/M1-5C-r1/t020-verification.json)、[t020-vitest.log](../../../test/evidence/M1/M1-5C-r1/t020-vitest.log)、[t020-tsc.log](../../../test/evidence/M1/M1-5C-r1/t020-tsc.log)、[t020-eslint.log](../../../test/evidence/M1/M1-5C-r1/t020-eslint.log) |
|左栏 `onlyInScope` 同源一致、置灰条件与沙箱切换销毁重建正确|必验（L1 技术）|在 jsdom 挂载 `<LeftPanel>` 切换 `onlyInScope`/`contentMode`/`markRemoved`/`pointSelectActive` props 读取 DOM 与 iframe 引用|`onlyInScope` 开启且非点选时预览/源码输入等于 `convertedSourceHtml`；`raw-full` 无排除时置灰含说明；`sandbox` 从 `''` 变 `'allow-same-origin'` 时 iframe 元素节点更换且任何状态无 `allow-scripts`|Agent（Vitest jsdom）| 已通过（L1 技术）：onlyInScope=true 且非点选时预览 srcdoc 与 HTML 源码内部完整 doc 字符串严格等于 convertedSourceHtml（与原始输入对比一致），关闭 onlyInScope 或开启点选后严格切换为完整原始 HTML；raw-full 且无 pickedExcludeStack/customCssSelectors/includeSelector 时复选框 disabled 且精确显示「原始全文不做正文范围裁剪（仍清理隐藏重复副本），无需切换转换范围」，任一条件满足即恢复可用；8 组合沙箱真值表 sandbox 精确为 '' 或 allow-same-origin（永不包含脚本权限令牌），sandbox 值变化时 iframe DOM 节点引用全部更换（key 前缀 sandbox-isolated- ↔ sandbox-dom- 强制重建） | [t020-verification.json](../../../test/evidence/M1/M1-5C-r1/t020-verification.json)、[t020-vitest.log](../../../test/evidence/M1/M1-5C-r1/t020-vitest.log)、[t020-tsc.log](../../../test/evidence/M1/M1-5C-r1/t020-tsc.log)、[t020-eslint.log](../../../test/evidence/M1/M1-5C-r1/t020-eslint.log) |
|右栏手改回调、dirty 徽标/重置与 `<iframe sandbox=''>` 预览安全|必验（L2 功能）|触发编辑回调、传 `isDirty=true` 点重置、查看预览 iframe 属性|`isDirty=false` 时重置禁用，`true` 时可用且触发回调；渲染预览 iframe `sandbox` 严格 `''` 且 `srcdoc` 含消毒内容无 `<h2>title:`|Agent（Vitest）| 已通过（L2 功能）：isDirty=false 时无「已手动修改」徽标且重置按钮 disabled，isDirty=true 时徽标显示且重置按钮可用、点击触发 onResetMarkdown 回调；真实 CodeMirror 文档插入事务触发 onMarkdownChange 且外部同步不触发回环；渲染预览 iframe 在 dirty 变化、markdown 手改更新下 sandbox 属性严格恒为 ''，srcdoc 含 CSP meta、GFM table、checkbox、默认收起（无 open）的 details 属性条（含 dt title），无 script/脚本变量、无 h2 等标题形式的 title: 文本 | [t020-verification.json](../../../test/evidence/M1/M1-5C-r1/t020-verification.json)、[t020-vitest.log](../../../test/evidence/M1/M1-5C-r1/t020-vitest.log)、[t020-tsc.log](../../../test/evidence/M1/M1-5C-r1/t020-tsc.log)、[t020-eslint.log](../../../test/evidence/M1/M1-5C-r1/t020-eslint.log) |

- **验证步骤**：在对应包工作目录执行测试与静态检查，测试临时文件用受控临时目录并在结束后清理；浏览器验证使用独立隔离环境。
- **质量门控**：`tsc --noEmit`、`eslint .`、`vitest run` 全部 exit 0。
- **验收标准**：
  - 三个组件 props 纯受控、无业务规则硬编码与 `dangerouslySetInnerHTML`，边界清晰可独立测试。
  - 沙箱切换 React `key` 销毁重建与左栏同源展示经测试验证。
- **基线证据**：无（非重构任务；前置需求与架构基线为已验收 PRD v0.7 与 `M1-3-r2` 技术架构 v1.1）
- **证据落点**：计划统一归档至工作区持久目录 `docs/test/evidence/M1/M1-5C-r1/`（位于工作区持久证据目录、未被 .gitignore 忽略；任务执行后回填实际报告、日志与证据链接，临时目录禁用规则遵循 Skill 长期证据归档约定）

### 待验证线索

- 2026-12-24 待验证线索：无额外未证实假设；实现阈值与行为以已验收 PRD、tech-arch 与 api-contract 数据字典为准。

### 风险与恢复

- **风险**：局部实现偏差导致与契约不一致。
- **兼容性**：无（首轮开发，严格遵循已冻结共享契约）。
- **回滚/恢复**：回退本任务新增文件或按本任务前快照恢复对应改动文件，保留验证证据。

<a id="t-021"></a>
## URL 输入面板、基础反馈与最小工作台壳组装（支撑 URL 切片早期真实验证）

任务 ID：T-021

### 目标与边界

#### 目标
交付可在浏览器中运行的最小但真实的 URL 转换工作台壳（默认接真实 `httpAdapter`），用于紧接着做 URL 切片真实链路早期验证。

#### 范围内
- `UrlInputPanel.tsx`：URL 输入框（Enter 提交）、编码下拉（自动识别/`utf-8`/`gbk`/`gb18030`/`big5`/`gb2312` 映射契约值）、`allowPrivate` 复选框与常驻安全说明（默认不勾选，刷新不持久化）、主按钮“解析并转换”与加载中变为“取消”（重复点击由按钮禁用与控制器双保险拦截）
- `components/feedback/` 基础组件：`HealthBadge`（绿点/红点与“重新检测”点击回调）与基础 `AlertStack`（错误条常驻显示原因、`requestId`（非空时）与建议动作且**保留上次成功结果**；琥珀警告条显示 `message` 列表，支持 `switch-to-file` 动作回调切换到文件页占位提示）
- 基础工具区（轻量内联于壳内，后续由完整工具栏替换升级）：内容模式三档分段 `智能正文`/`全文去噪`/`原始全文`（默认 `smart`）、`includeSelector` 非空时显示锁定提示文本与解除按钮、简洁粘贴 textarea + “转换粘贴 HTML”按钮与可选基准 URL 输入（用于验证后端离线降级）
- `views/WorkbenchPage.tsx` + `App.tsx` + `main.tsx`：通过 React Context 提供 `state: SessionState` 与 `controller: SessionController`（`useReducer(sessionReducer)` + `createSessionController`），`controller` 的 `deps.api` **默认注入 `httpAdapter`**（真实后端接口），启动时 `loadPrefs` 恢复白名单偏好（若 `wasReset` 为 true 显示一次性轻提示）并启动 `controller.startHealthPolling()`（卸载时 `dispose`/`stopHealthPolling`）；挂载已有的 `UrlInputPanel`、基础反馈条、三档工具条、`LeftPanel` 与 `RightPanel`；文件上传页签显示“文件导入完整功能将在后续任务接入”的临时占位（**仅作为最小壳过渡，5C 完整组装任务 T-032 会替换为完整文件面板**）

#### 范围外
- 不在壳内硬编码业务规则或直接修改 `SessionState`（事件只调 `controller` 方法）
- 默认运行注入真实 `httpAdapter`（不强制 Mock），单测仍可通过 Context 注入 `mockAdapter`/fake controller 测试

#### 不变项（重构任务必填）
- 无（非重构任务）

### 技术方案

#### 影响位置
- **页面/组件/状态**：上述 6～7 个 TSX 入口文件与 Tailwind 入口 `web/src/styles/index.css`（`@import 'tailwindcss';` 与 `@theme` token 映射）
- **服务端路由/服务/API**：默认经 `httpAdapter` 调 `/api/v1/fetch` 与 `/api/v1/health`（开发态走 Vite `/api` 代理到 `18080`）
- **数据模型/迁移/存储**：`localStorage` 仅经 `prefs` 白名单读写

#### 模块协作（新增模块或跨模块时按需填写）

组装 T-019、T-018 与 T-020，供紧随其后的 URL 切片早期真实链路验证任务直接在浏览器使用。

#### 实现说明

- 根容器挂载 Context Provider，确保 `sessionController` 实例在组件生命周期内单例（`useMemo`/`useRef` 创建一次，`useEffect` cleanup 调 `dispose`）。
- 保持 `WorkbenchPage` 内部结构模块化，后续任务只替换局部面板与补装弹窗，不需要推翻重写 Context/Provider 骨架。

#### 权威文档引用
- **API 契约**：[api-contract.md](../../../tech/api-contract.md) 5.2/5.3 节接口与错误体契约
- **技术架构**：[tech-arch.md](../../../tech/tech-arch.md) 2.5 节链路 A 与 15.2 节全局零 `dangerouslySetInnerHTML`
- **环境事实**：[dev-info.md](../../../info/dev/dev-info.md) 第 1～5 节与第 7 节（精确版本、目录入口、命令、固定端口 5180/18080、环境变量键名）
- **项目规则**：[project-rules.md](../../../rules/project-rules.md) 第 1～4 节（北极星最高准则、术语、技术栈与转换正确性硬约束、安全与数据边界）

### 实施步骤

1. 编写 `src/styles/index.css`（Tailwind v4 入口与 token 映射）与 `UrlInputPanel`、`HealthBadge`、基础 `AlertStack`。
2. 实现 `WorkbenchPage.tsx` 最小组装与 `App.tsx`/`main.tsx`（Context 注入 `httpAdapter` 与 controller，加载 `prefs` 与 5s 健康轮询生命周期）。
3. 编写 Vitest 组件测试（注入 fake controller/Mock adapter）验证默认激活 URL/智能正文/在线链接、loading 时按钮变取消、错误显示不清空结果、三档切换回调；运行 `tsc`/`eslint`/`vitest`/`vite build` 确认可构建且首屏产物无 CDN。

### 技术输入与交付

- **输入产物**：T-020 面板组件与 T-019 控制器
- **历史关联**：无（首轮开发，无既有旧版本功能或历史返工任务）
- **输出产物**：`web/src/styles/index.css`、`web/src/components/input/UrlInputPanel.tsx`、`web/src/components/feedback/HealthBadge.tsx`、`web/src/components/feedback/AlertStack.tsx`、`web/src/views/WorkbenchPage.tsx`、`web/src/App.tsx`、`web/src/main.tsx`、`web/src/views/workbenchShell.test.tsx`（计划路径以代码格式列出，待本任务执行时创建）
- **对接阶段**：URL 切片早期真实链路验证任务 T-026

### 验证与验收

> 实现前列计划，执行后补实际结果。验证按 [project-rules.md](../../../rules/project-rules.md) 与 [tech-arch.md](../../../tech/tech-arch.md) 的分层工具矩阵执行，必验项与阶段反馈按 `22-stage-gates.md` 验收分工区分。

| 验收内容与依据 | 必验或阶段反馈 | 前置条件与验证步骤 | 预期结果 | 工具或确认人 | 实际结果与判定 | 证据或补证动作 |
|---|---|---|---|---|---|---|
|最小工作台壳可编译构建、默认注入真实适配器且静态检查全绿|必验（L1 技术）|运行 `pnpm --dir web build`、`tsc`、`eslint`、`vitest`，脚本扫描 `App.tsx` 默认依赖注入与 `dangerouslySetInnerHTML`|构建成功生成 `web/dist` 与 manifest；默认 `api` 注入为 `httpAdapter`（真实接口）；全局零 `dangerouslySetInnerHTML`、产物无外部 CDN|Agent（命令行 + 静态扫描）| 已通过（L1 技术）：pnpm build（tsc + vite build）exit 0 生成 web/dist 与 dist/.vite/manifest.json；App.tsx 静态检查默认 api 注入为 httpAdapter，全局 src 生产代码零 dangerouslySetInnerHTML 与脚本权限令牌字面；独立产物扫描确认 index.html 无外部 http(s) script/link、CSS 无外部 @import/字体 URL、manifest 中 index.html imports 为空且 CodeMirror 5 子包全部位于非入口动态分包（入口 JS 不含 cm-lineNumbers 库代码），首屏 JS+CSS gzip 约 258.6 KB（远低于 800 KB 预算）；Vitest 146/146 全过 | [t021-verification.json](../../../test/evidence/M1/M1-5C-r1/t021-verification.json)、[t021-build-cdn-scan.json](../../../test/evidence/M1/M1-5C-r1/t021-build-cdn-scan.json)、[t021-build.log](../../../test/evidence/M1/M1-5C-r1/t021-build.log)、[t021-vitest.log](../../../test/evidence/M1/M1-5C-r1/t021-vitest.log) |
|URL 输入、三档切换、加载取消与错误保留旧结果组件交互正确|必验（L2 功能）|在 jsdom 用 fake controller/Mock 渲染 `WorkbenchPage` 触发 Enter、点三档、loading 点取消与错误回执|URL 非空提交触发 `submitUrl`；三档切换触发 `updateSettings`；loading 主按钮显示取消并触发 `cancelCurrentLoad`；错误条显示原因且原 Markdown 未被清空|Agent（Vitest + `act`）| 已通过（L2 功能）：通过 SessionContext 注入渲染 WorkbenchPage 及真实 App 集成测试——默认激活 URL 链接、智能正文与在线链接，内网复选框默认未勾选；非空 URL 按 Enter 或点主按钮触发 submitUrl（编码下拉 auto→null、gbk 等契约值透传）；三档按钮触发 updateSettings({contentMode}) 并清锁定；loading 主按钮显示「取消抓取」且不禁用，点击触发 cancelCurrentLoad 不发新提交；上游 403/PDF NON_HTML_RESPONSE 错误条常驻 role="alert" 显示原因与 requestId 且右栏 CodeMirror 中原 Markdown 逐字保留；LOGIN_WALL_SUSPECTED switch-to-file 按钮文案精确「改用网页文件导入」，点击切到文件 Tab 占位并展开另存指引；纯文本粘贴弹确认后本地转换成功；后端离线显示 PRD 精确横幅；损坏 prefs 弹一次性「本地参数偏好已重置为默认」并删键 | [t021-verification.json](../../../test/evidence/M1/M1-5C-r1/t021-verification.json)、[t021-vitest.log](../../../test/evidence/M1/M1-5C-r1/t021-vitest.log)、[t021-tsc.log](../../../test/evidence/M1/M1-5C-r1/t021-tsc.log)、[t021-eslint.log](../../../test/evidence/M1/M1-5C-r1/t021-eslint.log) |

- **验证步骤**：在对应包工作目录执行测试与静态检查，测试临时文件用受控临时目录并在结束后清理；浏览器验证使用独立隔离环境。
- **质量门控**：前端 `tsc --noEmit`、`eslint .`、`vitest run`、`vite build` 全部 exit 0。
- **验收标准**：
  - 最小工作台壳默认通过真实 `httpAdapter` 请求后端 `/fetch` 与 `/health`，UI 受控于 `SessionState`。
  - 编码/内网开关/取消/三档/离线粘贴入口齐备，编译与组件测试全绿，可立即支撑真实链路验证。
- **基线证据**：无（非重构任务；前置需求与架构基线为已验收 PRD v0.7 与 `M1-3-r2` 技术架构 v1.1）
- **证据落点**：计划统一归档至工作区持久目录 `docs/test/evidence/M1/M1-5C-r1/`（位于工作区持久证据目录、未被 .gitignore 忽略；任务执行后回填实际报告、日志与证据链接，临时目录禁用规则遵循 Skill 长期证据归档约定）

### 待验证线索

- 2026-12-24 待验证线索：无额外未证实假设；实现阈值与行为以已验收 PRD、tech-arch 与 api-contract 数据字典为准。

### 风险与恢复

- **风险**：局部实现偏差导致与契约不一致。
- **兼容性**：无（首轮开发，严格遵循已冻结共享契约）。
- **回滚/恢复**：回退本任务新增文件或按本任务前快照恢复对应改动文件，保留验证证据。

<a id="t-027"></a>
## 导出器核心 `core/export`（存活终检/ZIP/单 HTML/目录直写/完整 ExportArtifact）

任务 ID：T-027

### 目标与边界

#### 目标
交付独立的导出核心纯用例模块，保证零本地死链、无脚本、UTF-8 无 BOM LF 与手改原文不被修改。

#### 范围内
- `fileName.ts`：`sanitizeFileBaseName(raw)` 清洗 Windows 非法字符（反斜杠、斜杠、冒号、星号、问号、双引号、尖括号、竖线）与控制字符、去首尾空格和点、主体截断 ≤80 字符、空回退 `'web2md-export'`
- `liveness.ts` 存活终检（严格按契约 5.6 第 440–444 行）：对导出副本 Markdown 中所有 `images/...` 图片语法节点（跳过代码块）查找对应 `ImageAsset`（`localPath` 匹配）：① 用 `io.fetchResourceBytes(asset)`（内部 `fetch(previewUrl, { cache: 'no-store' })`）**实拉字节**并校验字节非空且非 HTML 头，**绝不因内存 `status=ready` 跳过网络校验**，直接使用本次实拉字节入包消除 TOCTOU 竞态；② 404/失败时用 `asset.originalUrl`（合法 http(s) 时）或可用 `sourceRef` 源调 `io.downloadImageItems` 重下一次，重下成功若返回新 `fileName`/`relativePath` 则同步在导出副本更新图片 token 并把新字节写入对应文件名；③ 重下仍失败在**导出副本**替换为合法 `originalUrl`，若无合法在线源则移除该失效图片语法并计入 **`removed`**（绝不改右栏原文）；维护 `exportImageMap`（最终文件名 → 字节）并在写入前硬断言：**导出副本 Markdown 的所有 `images/...` 引用集合与待打包图片文件键集合严格相等（无死引用也无未引用冗余）且每个字节 >0 魔数通过**
- `exportMarkdown.ts`：规范为全 LF、UTF-8 无 BOM 的 Blob/`Uint8Array`（`text/markdown;charset=utf-8`）与 `triggerBlobDownload(blob, fileName)`（`<a download>` 触发后延迟约 1s `URL.revokeObjectURL`）
- `exportZip.ts`：`fflate.zipSync` 打包 `<安全标题>.md` + `images/<file>`，返回 `Uint8Array`（条目无 `..`/绝对路径）
- `exportHtml.ts`：`buildStandaloneHtml` 剥离 Frontmatter 后渲染（复用 `renderMarkdownToSafeHtml` 与 `W2M_PREVIEW_CSS`/`W2M_HTML_CSS_VERSION`），`<title>` 优先 Frontmatter 非空 `title` 否则来源标题（转义），含完整 doctype/`html lang='zh-CN'`/meta charset/viewport/纯内联 `<style>`；图片策略：`local` 自动内嵌 ready 图（受单张 ≤5MB、总 ≤50MB 解码字节上限约束，超限或失败回退 `originalUrl`），`online` 按参数 `inlineImages` 保留链接或经 `io` 尽力 Base64 内嵌；返回对象含 `html` 与符合契约的 **`imageSummary`（严格 5 键：`localReady`、`embedded`、`keptOnline`、`removed`、`inlinedBytes`）**，同时组装完整 `ExportArtifact` 元信息字段（`format`/`fileName`/`encoding: 'UTF-8'`/`bom: false`/`lineEnding: 'LF'`/`cssVersion`/`imageMode`/`byteSize`/`imageSummary`）；输出前 DOMParser 硬断言无 `<script>`、无 `on*`、无 `<h2>title:` 泄漏、无任何 `src='images/`/`href='images/`
- `folderWrite.ts`：`supportsDirectoryPicker()` 检测 `window.showDirectoryPicker`；`writeToDirectory(handle, bundle, confirmOverwrite)` 写 `<标题>.md` 与 `images/`（仅 local 模式），同名文件 `await confirmOverwrite()` 为 false 时不覆写
- `index.ts` 导出 `prepareExportBundle(input, io)` 与各构建/触发函数（`ExportIo` 只定义接口：`fetchResourceBytes` 与 `downloadImageItems` 注入，本任务不直接依赖 React，网络 IO 在测试注入 Mock、在 UI/整合任务绑定真实 API）

#### 范围外
- 不改右栏编辑器 `markdown` 原文（所有回退/移除只发生在导出副本）
- 不实现 `prefs.ts`（已在 T-018 独立交付）；单 HTML 绝不残留 `images/` 相对路径

#### 不变项（重构任务必填）
- 无（非重构任务）

### 技术方案

#### 影响位置
- **页面/组件/状态**：无（UI 弹窗在后续组件任务调用）
- **服务端路由/服务/API**：通过注入的 `ExportIo` 消费 API-5 与 API-4（契约字段 `relativePath`/`resourceId`/`previewUrl`）
- **数据模型/迁移/存储**：Blob/`Uint8Array` 产物与 `ExportArtifact` 元数据对象

#### 模块协作（新增模块或跨模块时按需填写）

被导出确认弹窗与 controller 导出方法调用；`liveness` 与 `buildStandaloneHtml` 直接复用 `meta_images` 词法函数与 `render_mod` 渲染/CSS。

#### 实现说明

- Base64 编码在浏览器用 0x8000 字节分块 `btoa` 防栈溢出（Node 测试环境兼容 Buffer）。
- 所有摘要计数键名只用契约 5 键（`localReady`/`embedded`/`keptOnline`/`removed`/`inlinedBytes`），不使用任何契约外自造键。

#### 权威文档引用
- **API 契约**：[api-contract.md](../../../tech/api-contract.md) 5.6 节 L440–444（存活终检精确步骤与集合断言）与数据字典 `ExportArtifact`（L599–607）
- **技术架构**：[tech-arch.md](../../../tech/tech-arch.md) 6.2/6.3 节导出规则与单 HTML 模板（5.4 节）
- **环境事实**：[dev-info.md](../../../info/dev/dev-info.md) 第 1～5 节与第 7 节（精确版本、目录入口、命令、固定端口 5180/18080、环境变量键名）
- **项目规则**：[project-rules.md](../../../rules/project-rules.md) 第 1～4 节（北极星最高准则、术语、技术栈与转换正确性硬约束、安全与数据边界）

### 实施步骤

1. 实现 `fileName.ts`、`exportMarkdown.ts` 与 `liveness.ts`（Mock `ExportIo` 注入编写过期/重下/新文件名同步/移除分支单测）。
2. 实现 `exportZip.ts` 与 `exportHtml.ts`（内嵌上限、5 键 `imageSummary` 与完整 `ExportArtifact` 组装、输出前 DOM 安全硬断言）。
3. 实现 `folderWrite.ts`（覆盖确认）与 `index.ts` 汇总。
4. 编写 Vitest 覆盖 P0-7 用例 1～10（ZIP 用 `fflate.unzipSync` 独立解压核对每个 `images/` 引用存在且非空、单 HTML 独立 DOMParser 检查 0 script/0 `images/` 引用、用例 9 模拟缓存过期 2 重下成功+1 失败回退在线与 `removed` 计数正确、摘要键严格等于 5 键）。

### 技术输入与交付

- **输入产物**：T-015 词法映射与 T-014 渲染/CSS；`fflate`
- **历史关联**：无（首轮开发，无既有旧版本功能或历史返工任务）
- **输出产物**：`web/src/core/export/fileName.ts`、`web/src/core/export/liveness.ts`、`web/src/core/export/exportMarkdown.ts`、`web/src/core/export/exportZip.ts`、`web/src/core/export/exportHtml.ts`、`web/src/core/export/folderWrite.ts`、`web/src/core/export/index.ts`、`web/src/core/export/export.test.ts`（计划路径以代码格式列出，待本任务执行时创建）
- **对接阶段**：导出确认 UI 组件与步骤 6 真实 IO 绑定

### 验证与验收

> 实现前列计划，执行后补实际结果。验证按 [project-rules.md](../../../rules/project-rules.md) 与 [tech-arch.md](../../../tech/tech-arch.md) 的分层工具矩阵执行，必验项与阶段反馈按 `22-stage-gates.md` 验收分工区分。

| 验收内容与依据 | 必验或阶段反馈 | 前置条件与验证步骤 | 预期结果 | 工具或确认人 | 实际结果与判定 | 证据或补证动作 |
|---|---|---|---|---|---|---|
| `imageSummary` 严格 5 键且 `ExportArtifact` 9 字段齐全（L599–607） | 必验（L1 技术） | 运行导出函数检查返回对象键集合 | `imageSummary` 恰为 `localReady`/`embedded`/`keptOnline`/`removed`/`inlinedBytes`（无任何契约外自造键），各为非负整数且与实际产物一致；`ExportArtifact` 恰 9 键 | Agent（Vitest） | 实测通过（L1/L2）：4 种 `format` 均通过 zod 校验与严格键集合断言，5 键均为非负整数并与实际产物一致；判定：已通过 | [t027-verification.json](../../../test/evidence/M1/M1-5C-r1/t027-verification.json)、[t027-vitest.log](../../../test/evidence/M1/M1-5C-r1/t027-vitest.log)（12/12 通过） |
| 存活终检与引用/文件集合严格相等保证零死链且不改右栏原文（P0-7 用例 2/9/10） | 必验（L1 技术） | Mock `ExportIo` 模拟内存 ready 但 API-5 404、重下成功返回新文件名与重下失败三种情形后导出 ZIP 解压核对 | 即使内存 `status=ready` 也真实调用了 `fetchResourceBytes`；重下新文件名时导出副本 `.md` 引用同步更新；无在线源项被移除并计入 `removed`；所有残留 `images/` 引用 100% 有非空对应文件；原输入 `markdown` 字符串不变 | Agent（Vitest + `fflate` 解压） | 实测通过（L1）：`status=ready` 仍调用 `fetchResourceBytes` 实拉；重下新文件名 `images/img-renamed-1.png` 同步更新导出副本；失败回退在线与无源移除 `removed=1` 正确；`unzipSync` 核对引用与文件集合严格相等且非空魔数通过；原输入字符串逐字不变；判定：已通过 | [t027-verification.json](../../../test/evidence/M1/M1-5C-r1/t027-verification.json)、[t027-vitest.log](../../../test/evidence/M1/M1-5C-r1/t027-vitest.log) |
| `.md`/目录直写/单 HTML 编码、无脚本与内嵌上限规则（P0-7 用例 1/3/4/5/6） | 必验（L1 技术） | 测试 BOM/LF、文件名清洗、Mock 目录句柄覆盖取消/确认、单 HTML local 与 online 内嵌策略及超 5MB/50MB 边界 | 无 BOM 全 LF；文件名合法；取消覆盖不写文件；单 HTML 无 script/on*/`images/` 残留，内嵌计数与 `embedded`/`keptOnline` 匹配 | Agent（Vitest + DOMParser） | 实测通过（L1/L2）：`.md` 无 BOM 全 LF 且与右栏一致；`a/b:c*d?` 清洗为 `a-b-c-d`；目录覆盖取消 0 写入；单 HTML DOMParser 检查 0 script/0 on 属性/0 `images/` 引用/0 Frontmatter h2 泄漏，5MB 单张与 50MB 累计边界回退准确；tsc、eslint、全量 159/159 单测 exit 0；判定：已通过 | [t027-verification.json](../../../test/evidence/M1/M1-5C-r1/t027-verification.json)、[t027-tsc.log](../../../test/evidence/M1/M1-5C-r1/t027-tsc.log)、[t027-eslint.log](../../../test/evidence/M1/M1-5C-r1/t027-eslint.log)、[t027-vitest-all.log](../../../test/evidence/M1/M1-5C-r1/t027-vitest-all.log) |

- **验证步骤**：在对应包工作目录执行测试与静态检查，测试临时文件用受控临时目录并在结束后清理；浏览器验证使用独立隔离环境。
- **质量门控**：`tsc --noEmit`、`eslint .`、`vitest run` 全部 exit 0。
- **验收标准**：
  - 导出模块独立可测，`ExportIo` 接口解耦网络，存活终检严格按 API-5 实拉→API-4 重下→副本回退/移除执行。
  - `ExportArtifact` 9 字段与 `imageSummary` 5 键完全符合数据字典，三种文件通道零本地死链零脚本。
- **基线证据**：无（非重构任务；前置需求与架构基线为已验收 PRD v0.7 与 `M1-3-r2` 技术架构 v1.1）
- **证据落点**：计划统一归档至工作区持久目录 `docs/test/evidence/M1/M1-5C-r1/`（位于工作区持久证据目录、未被 .gitignore 忽略；任务执行后回填实际报告、日志与证据链接，临时目录禁用规则遵循 Skill 长期证据归档约定）

### 待验证线索

- 2026-12-24 待验证线索：无额外未证实假设；实现阈值与行为以已验收 PRD、tech-arch 与 api-contract 数据字典为准。

### 风险与恢复

- **风险**：局部实现偏差导致与契约不一致。
- **兼容性**：无（首轮开发，严格遵循已冻结共享契约）。
- **回滚/恢复**：回退本任务新增文件或按本任务前快照恢复对应改动文件，保留验证证据。

<a id="t-028"></a>
## 完整输入区、配置工具栏与高级设置抽屉视图组件

任务 ID：T-028

### 目标与边界

#### 目标
交付纯受控输入与参数控制视图组件集（只反映 props 与触发回调），明确绑定全部持久化设置键。

#### 范围内
- `input/InputSection.tsx`：三输入分段 `URL 链接`（默认）/`网页文件`/`粘贴 HTML`（Radix RadioGroup，单行不换行、选中态字重+底色+边框）；整合已有 `UrlInputPanel`（回调保持兼容）与后端离线禁用态
- `input/FileInputPanel.tsx`：拖拽 `dragenter`/`leave`/`over`/`drop` 计数器防闪烁与全页拖拽遮罩“松开以解析网页文件”、点击文件选择、多文件拖入取首个合法文件并提示“当前版本一次处理一个文件”、扩展名/20MB 大小预检、编码下拉（含 `gb2312` 选项标签映射）、已加载文件卡片（文件名/大小/检测编码/来源类型标签/移除或更换）与浏览器另存指引折叠区（供 `switch-to-file` 自动展开）
- `input/PasteInputPanel.tsx`：完整多行输入、“转换”与“清空”按钮、可选“基准 URL（用于补全相对链接）”输入与 `PLAIN_TEXT_PASTE` 纯文本确认选项
- `toolbar/ConfigToolbar.tsx`：左来源摘要/标题与字数；中部 `在线链接`/`本地下载` 分段 + 问号说明 Popover + `local` 时进度胶囊（`正在下载 X/Y`/`图片 X/Y`/`N 项失败`）+ 取消按钮 + 明细入口；右侧三档 `智能正文`/`全文去噪`/`原始全文` 与简短可见说明 + `已锁定选取：<选择器摘要> ×` 徽标 + 出处样式下拉（`frontmatter`/`quote`/`none`）+ `高级设置` 按钮 + 导出主按钮（online `导出 .md` / local `导出离线包 .zip`）+ 次按钮（`导出 .html`、按 `supportsDirectoryPicker()` 显隐的 `保存到本地文件夹`）+ `复制 Markdown`
- `toolbar/AdvancedDrawer.tsx`：右侧抽屉表单居中限宽 **≤560px**，顶部“恢复默认安全预设”与实时应用/重算指示，分组折叠覆盖数据字典全部可持久化设置项：**预设选择 `preset`（`default-gfm`/`concise`/`custom`）**、Turndown 参数（`headingStyle`/`bulletListMarker`/`codeBlockStyle`（带缩进不支持语言提示）/`emDelimiter`/`strongDelimiter`/`linkStyle`/`linkReferenceStyle`（仅 `linkStyle='referenced'` 时可用）/`hr`）、GFM 三开关（`tables`/`strikethrough`/`taskListItems`）、内容与媒体开关（`keepImages`/`removeEmptyLinks`/`keepMediaPlaceholders`/`keepAllTabs`）、**自动去噪两开关（明确绑定 `denoiseHiddenFloat`（悬浮与挂件过滤及短无障碍标签清理，注明不影响隐藏副本清理底线）与 `denoiseFeatureDensity`（分词特征与链接密度去噪））**、四个正确性开关（`keepMathLatex`（关闭提示公式可能显示纯文本）/`smartCodeBlock`/`tableSafety`/`stripZeroWidth`）与手输 CSS 列表输入（`customCssSelectors` 编辑，非法 CSS 标红并显示 `INVALID_SELECTOR` 提示）

#### 范围外
- 组件不写去噪/Turndown 规则、不直接读写 `localStorage`、不用 `dangerouslySetInnerHTML`
- 不实现导出确认弹窗与失败明细面板内部（归 T-029，本组件只暴露打开/导出回调）

#### 不变项（重构任务必填）
- 无（非重构任务）

### 技术方案

#### 影响位置
- **页面/组件/状态**：`web/src/components/input/` 与 `web/src/components/toolbar/` 下 TSX 组件
- **服务端路由/服务/API**：通过回调调 controller（不直接拼接口报文）
- **数据模型/迁移/存储**：仅局部草稿/展开视图态，持久字段全受控于 `ConversionSettings` props

#### 模块协作（新增模块或跨模块时按需填写）

在 `workbench_full` 组装时替换最小壳基础工具条并接入 `InputSection` 全部三页签。

#### 实现说明

- 所有 28 个 `ConversionSettings` 字段键名直接从 `fe_types` 类型引用（TS 编译期检查拼写），两个去噪开关使用明确的 label/description 对应契约语义。
- `customCssSelectors` 在类型中为 `string[]`，输入框按行/逗号解析成数组但保留用户原始草稿态用于标红显示非法项。

#### 权威文档引用
- **API 契约**：[api-contract.md](../../../tech/api-contract.md) 数据字典 `ConversionSettings` 28 字段与 `QualityWarning`
- **技术架构**：[tech-arch.md](../../../tech/tech-arch.md) 8.3 节白名单、2.3 节 `components` 约束与 PRD 6.1 主界面精简
- **环境事实**：[dev-info.md](../../../info/dev/dev-info.md) 第 1～5 节与第 7 节（精确版本、目录入口、命令、固定端口 5180/18080、环境变量键名）
- **项目规则**：[project-rules.md](../../../rules/project-rules.md) 第 1～4 节（北极星最高准则、术语、技术栈与转换正确性硬约束、安全与数据边界）

### 实施步骤

1. 实现 `FileInputPanel.tsx` 与 `PasteInputPanel.tsx` 并用 `InputSection` 整合三输入分段。
2. 实现 `ConfigToolbar.tsx`（图片模式进度胶囊、三档、锁定徽标、出处、导出组按目录能力显隐与复制按钮）。
3. 实现 `AdvancedDrawer.tsx`（全部白名单参数分组与联动禁用、去噪两开关独立说明、恢复默认按钮与 CSS 错误标红）。
4. 用 `createRoot`+`act` 编写 Vitest 测试（默认选中态、链接风格联动禁用、两去噪开关 onChange 分别提交正确字段名、抽屉限宽类存在、离线时 URL/文件禁用但粘贴可用、目录入口按能力显隐）。

### 技术输入与交付

- **输入产物**：T-021 基础输入组件与 `fe_types` 模型；Radix/lucide-react
- **历史关联**：无（首轮开发，无既有旧版本功能或历史返工任务）
- **输出产物**：`web/src/components/input/InputSection.tsx`、`web/src/components/input/FileInputPanel.tsx`、`web/src/components/input/PasteInputPanel.tsx`、`web/src/components/toolbar/ConfigToolbar.tsx`、`web/src/components/toolbar/AdvancedDrawer.tsx`、`web/src/components/toolbar/toolbar.test.tsx`（计划路径以代码格式列出，待本任务执行时创建）
- **对接阶段**：完整工作台组装 T-032

### 验证与验收

> 实现前列计划，执行后补实际结果。验证按 [project-rules.md](../../../rules/project-rules.md) 与 [tech-arch.md](../../../tech/tech-arch.md) 的分层工具矩阵执行，必验项与阶段反馈按 `22-stage-gates.md` 验收分工区分。

| 验收内容与依据 | 必验或阶段反馈 | 前置条件与验证步骤 | 预期结果 | 工具或确认人 | 实际结果与判定 | 证据或补证动作 |
|---|---|---|---|---|---|---|
| 主界面精简与高级抽屉覆盖全部持久化参数含 `preset` 和两个去噪开关 | 必验（L1+L2） | DOM 检查工具条可见控件，再打开抽屉检查全部表单控件并触发 `denoiseHiddenFloat`/`denoiseFeatureDensity` 切换 | 工具条无 Turndown 细节开关；抽屉内两个去噪开关切换回调分别携带 `{ denoiseHiddenFloat: false }` / `{ denoiseFeatureDensity: false }` 精确键名；`linkStyle != referenced` 时 `linkReferenceStyle` 禁用 | Agent（Vitest jsdom） | 实测通过（L1+L2）：工具条 0 个 Turndown 细节 `data-setting`；抽屉覆盖 23 个设置控件（其余 contentMode/metadataStyle 在工具条、3 个会话点选键不持久化）；两去噪开关点击回调精确为 `{ denoiseHiddenFloat: false }` 与 `{ denoiseFeatureDensity: false }`；`linkStyle='inlined'` 时 `linkReferenceStyle` disabled=true、切 `referenced` 后启用；抽屉内联 `maxWidth: 560px`、宽 `min(540px, 94vw)`；判定：已通过 | [t028-verification.json](../../../test/evidence/M1/M1-5C-r1/t028-verification.json)、[t028-vitest.log](../../../test/evidence/M1/M1-5C-r1/t028-vitest.log)（3/3 通过） |
| 文件拖拽/多文件提示/文件卡片与后端离线输入可用性符合状态矩阵 | 必验（L2 功能） | 模拟 drop 多文件、文件卡片 props、`backendOnline=false` 渲染与点击 | 多文件拖入提示只处理一个并取首合法文件；文件卡片展示名称/大小/编码/类型；后端离线时 URL/文件提交禁用而粘贴转换可用 | Agent（Vitest） | 实测通过（L2）：两次 dragenter + 一次 dragleave 遮罩仍在、归零消失并显示「松开以解析网页文件」；拖入 `[txt, mhtml, html]` 仅提交首个合法 `first.mhtml` 并提示「当前版本一次处理一个文件」；超 20MB 拒绝；文件卡片显示文件名/2.0 KB/gb18030/MHTML；`backendOnline=false` 时 URL 提交与回车均禁用不触发、文件提交禁用不触发，粘贴转换按钮启用且正常回调；判定：已通过 | [t028-verification.json](../../../test/evidence/M1/M1-5C-r1/t028-verification.json)、[t028-vitest.log](../../../test/evidence/M1/M1-5C-r1/t028-vitest.log) |
| 组件无 `dangerouslySetInnerHTML` 且可访问名称与 `aria` 语义完整 | 必验（L1 技术） | 扫描渲染 DOM 与源码 ESLint | 所有 icon 按钮有 `aria-label` 或文本；分段控件为 radiogroup 键盘可切；零 `dangerouslySetInnerHTML` | Agent（Vitest + eslint） | 实测通过（L1）：输入分段 Radix `role="radiogroup"` + 3 个 `role="radio"`（`aria-checked` 与 `aria-selected` 同步，兼容原型 `.input-tab[aria-selected=true]`），ArrowRight 回调切到 `file`；内容模式/图片模式 radiogroup 同样支持方向键；所有按钮具备文本或 `aria-label` 可访问名；5 个组件源码扫描 0 禁用属性词、eslint 0 问题、tsc 与全量 162/162 单测 exit 0；判定：已通过 | [t028-verification.json](../../../test/evidence/M1/M1-5C-r1/t028-verification.json)、[t028-tsc.log](../../../test/evidence/M1/M1-5C-r1/t028-tsc.log)、[t028-eslint.log](../../../test/evidence/M1/M1-5C-r1/t028-eslint.log)、[t028-vitest-all.log](../../../test/evidence/M1/M1-5C-r1/t028-vitest-all.log) |

- **验证步骤**：在对应包工作目录执行测试与静态检查，测试临时文件用受控临时目录并在结束后清理；浏览器验证使用独立隔离环境。
- **质量门控**：`tsc --noEmit`、`eslint .`、`vitest run` 全部 exit 0。
- **验收标准**：
  - 输入区三模式与完整工具栏、高级抽屉全部实现且受控，主界面只保留核心控件。
  - 抽屉精确绑定全部白名单设置字段（含 `preset`、`denoiseHiddenFloat`、`denoiseFeatureDensity`）并有测试证明回调键名正确。
- **基线证据**：无（非重构任务；前置需求与架构基线为已验收 PRD v0.7 与 `M1-3-r2` 技术架构 v1.1）
- **证据落点**：计划统一归档至工作区持久目录 `docs/test/evidence/M1/M1-5C-r1/`（位于工作区持久证据目录、未被 .gitignore 忽略；任务执行后回填实际报告、日志与证据链接，临时目录禁用规则遵循 Skill 长期证据归档约定）

### 待验证线索

- 2026-12-24 待验证线索：无额外未证实假设；实现阈值与行为以已验收 PRD、tech-arch 与 api-contract 数据字典为准。

### 风险与恢复

- **风险**：局部实现偏差导致与契约不一致。
- **兼容性**：无（首轮开发，严格遵循已冻结共享契约）。
- **回滚/恢复**：回退本任务新增文件或按本任务前快照恢复对应改动文件，保留验证证据。

<a id="t-029"></a>
## 导出确认/图片明细弹窗与完整警告错误汇总反馈组件

任务 ID：T-029

### 目标与边界

#### 目标
交付导出与反馈的交互弹层组件集，完整覆盖数据字典 5 种 `QualityWarning.action` 与图片处理摘要展示。

#### 范围内
- `export/ExportDialogs.tsx`：① 导出确认弹窗（文件名输入默认 `sanitizeFileBaseName` 结果并记忆本次会话自定义名；`online` 模式导出单 HTML 提供 `保留图片链接`（默认）/`内嵌图片（Base64）` 单选）；② `downloading` 中点击导出时的选择弹窗（`等待下载完成` / `按当前已完成部分导出（未完成项保留在线链接）`）；③ 目录直写同名文件覆盖确认弹窗（`confirmOverwrite` Promise resolve）；④ 导出完成摘要轻提示（使用契约 `imageSummary` 文案：“已内嵌 X 张图片，Y 张保留在线链接”或本地引用/移除计数，其中 `removed` 非 0 时明确提示移除失效引用数）
- 图片失败明细面板（同文件或独立组件）：显示成功/失败汇总，逐条列出原 URL（截断显示、点击复制完整 URL）与 `errorMessage` 中文原因；`重试失败项`（仅失败项非空可用）与 `移除失败图片引用`（二次确认后执行并提示移除数量）
- `feedback/EmptyGuide.tsx`：初始三输入方式引导卡片与 4 个内置示例卡片（点击一键载入，零外部请求）
- `feedback/WarningSummary.tsx` 与完善 `AlertStack`：后端 `WarningItem` 与前端 `QualityWarning` 映射为统一视图项按 `code` 去重，琥珀警告条可展开明细 Popover；按 `action` 分发 5 种枚举值——`switch-to-file` 显示按钮 `改用网页文件导入`（切输入页到文件并展开另存指引）、`view-original` 按钮（切左栏查看完整原网页对照）、`unlock` 按钮（解除选取锁定）、`clear-invalid-selectors` 按钮（打开高级抽屉定位手输 CSS 输入框）、`null` 不渲染按钮；红色错误条常驻显示原因、建议动作、`requestId`（非空时）与“复制错误摘要”；显示 `loadPrefs` `wasReset=true` 时的一次性轻提示“本地参数偏好已重置为默认”（提示后消费清除该标志）

#### 范围外
- 组件不直接发请求或改全局状态（全部经回调 props）；不使用 `dangerouslySetInnerHTML`
- 不实现 `core/export` 算法本身（已在 T-027 完成）

#### 不变项（重构任务必填）
- 无（非重构任务）

### 技术方案

#### 影响位置
- **页面/组件/状态**：`web/src/components/export/` 与 `web/src/components/feedback/` 下 TSX
- **服务端路由/服务/API**：消费 `QualityWarning`/`WarningItem`/`imageSummary` 只读类型
- **数据模型/迁移/存储**：弹窗输入草稿与 Popover 开关局部态

#### 模块协作（新增模块或跨模块时按需填写）

与 `ConfigToolbar`/`InputSection`/`WorkbenchPage` 在 `workbench_full` 中通过 props 回调组装。

#### 实现说明

- 对后端 `WarningItem.code`（如 `LIKELY_SPA_SHELL`/`REDIRECTED`）无对应 `QualityWarning.action` 的条目统一给 `action: null`（纯提示可关闭）或为 `NO_BASE_URL`/文件类提示提供说明，不为后端 code 自造不在契约 5 值内的 action。
- 导出摘要提示文案严格对应 `imageSummary.embedded`/`keptOnline`/`removed`/`localReady` 键值。

#### 权威文档引用
- **API 契约**：[api-contract.md](../../../tech/api-contract.md) 数据字典 `QualityWarning`（L584–586 action 5 枚举）、`WarningItem` 9 code 与 `imageSummary`
- **技术架构**：[tech-arch.md](../../../tech/tech-arch.md) 15.1 节错误展示约定（不裸 `alert`）与 PRD 6.4 状态矩阵
- **环境事实**：[dev-info.md](../../../info/dev/dev-info.md) 第 1～5 节与第 7 节（精确版本、目录入口、命令、固定端口 5180/18080、环境变量键名）
- **项目规则**：[project-rules.md](../../../rules/project-rules.md) 第 1～4 节（北极星最高准则、术语、技术栈与转换正确性硬约束、安全与数据边界）

### 实施步骤

1. 实现 `ExportDialogs.tsx`（含文件名、单 HTML 选项、下载中分支、覆盖确认与完成摘要提示）与图片失败明细面板。
2. 实现 `EmptyGuide.tsx` 与 `WarningSummary.tsx`（去重展开、5 种 action 按钮渲染分发、后端警告合并、requestId 与错误摘要复制）及 `wasReset` 轻提示。
3. 编写 Vitest 组件测试覆盖 5 种 `action` 各自的按钮文字与点击回调（含 `switch-to-file` 跳转文件页动作）、`null` 无按钮、失败重试仅回调失败子集与移除二次确认、导出完成提示按 `imageSummary` 5 键数值渲染。

### 技术输入与交付

- **输入产物**：T-027 的 `imageSummary`/`sanitizeFileBaseName` 与 `fe_types` 警告模型
- **历史关联**：无（首轮开发，无既有旧版本功能或历史返工任务）
- **输出产物**：`web/src/components/export/ExportDialogs.tsx`、`web/src/components/export/ImageFailurePanel.tsx`、`web/src/components/feedback/EmptyGuide.tsx`、`web/src/components/feedback/WarningSummary.tsx`、`web/src/components/feedback/feedback.test.tsx`（计划路径以代码格式列出，待本任务执行时创建）
- **对接阶段**：完整工作台组装 T-032

### 验证与验收

> 实现前列计划，执行后补实际结果。验证按 [project-rules.md](../../../rules/project-rules.md) 与 [tech-arch.md](../../../tech/tech-arch.md) 的分层工具矩阵执行，必验项与阶段反馈按 `22-stage-gates.md` 验收分工区分。

| 验收内容与依据 | 必验或阶段反馈 | 前置条件与验证步骤 | 预期结果 | 工具或确认人 | 实际结果与判定 | 证据或补证动作 |
|---|---|---|---|---|---|---|
| 5 种 `QualityWarning.action` 映射按钮与分发行为 100% 覆盖契约枚举 | 必验（L1 技术） | 脚本与组件测试遍历 `null`/`switch-to-file`/`view-original`/`unlock`/`clear-invalid-selectors` 五种 action 渲染并点击 | `switch-to-file` 按钮文字为“改用网页文件导入”且触发切文件页回调；`null` 无按钮；其余三种分别触发查看原网页/解除锁定/定位非法 CSS 回调，无未定义 action 类型 | Agent（Vitest） | 实测通过（L1）：遍历 5 种 `action` 各渲染点击一次，`switch-to-file` 按钮文字精确为「改用网页文件导入」且回调携带 `'switch-to-file'`，`null` 时 0 个 `button[data-action]`，其余三种分别精确回调各自枚举值；后端 `LIKELY_SPA_SHELL`/`REDIRECTED`/`NO_BASE_URL` 等映射均为 `action: null`；外层接 `controller.dispatchQualityAction` 完成切文件页并展开另存指引/查看原网页/解锁/定位手输 CSS；判定：已通过 | [t029-verification.json](../../../test/evidence/M1/M1-5C-r1/t029-verification.json)、[t029-vitest.log](../../../test/evidence/M1/M1-5C-r1/t029-vitest.log)（4/4 通过） |
| 导出确认选项、下载中分支与完成摘要严格使用 `imageSummary` 5 键数值 | 必验（L2 功能） | 传入 `imageSummary={ localReady: 8, embedded: 7, keptOnline: 2, removed: 1, inlinedBytes: ... }` 及三种模式弹窗交互 | 完成提示准确显示内嵌 7 张/保留在线/移除 1 等相关计数；下载中弹窗提供“等待下载完成”与“按当前已完成部分导出”两选项；单 HTML 默认保留图片链接 | Agent（Vitest） | 实测通过（L2）：传入 `localReady:8/embedded:7/keptOnline:2/removed:1` 的 `.proto-toast` 文本含「已内嵌 7 张图片，2 张保留在线链接」、本地就绪 8 张与移除 1 条失效引用提示，输入对象未被修改；下载中弹窗同时提供「等待下载完成」与「按当前已完成部分导出」按钮并分别触发回调；单 HTML 默认选中 `保留图片链接`，自定义文件名记忆会话并清洗非法字符；判定：已通过 | [t029-verification.json](../../../test/evidence/M1/M1-5C-r1/t029-verification.json)、[t029-vitest.log](../../../test/evidence/M1/M1-5C-r1/t029-vitest.log) |
| 图片失败明细重试/二次确认移除与后端警告合并去重展示 | 必验（L2 功能） | 构造含重复 code 的后端警告与前端警告及 3 条失败图片项渲染交互 | 相同 `code` 警告合并为一条可展开明细；重试回调只带失败子集；移除需二次确认后才回调并显示移除数量 | Agent（Vitest） | 实测通过（L2）：后端 1 条 + 前端 1 条 + 会话 `count:2` 的同 code 警告合并为唯一 `[data-code="SHARED_CODE"]` 节点并显示「已合并 4 次」，展开明细后三条消息全部可见；3 条失败项重试回调数组精确为 `[f1,f2,f3]`（不含 2 张成功图），点击「移除失败图片引用」后未确认前 0 次回调、确认后回调 1 次并显示「已移除 3 张失败图片引用」；`wasReset` 轻提示显示且 `onConsumeWasReset` 仅消费 1 次；tsc/eslint 与全量 166/166 单测通过；判定：已通过 | [t029-verification.json](../../../test/evidence/M1/M1-5C-r1/t029-verification.json)、[t029-tsc.log](../../../test/evidence/M1/M1-5C-r1/t029-tsc.log)、[t029-eslint.log](../../../test/evidence/M1/M1-5C-r1/t029-eslint.log)、[t029-vitest-all.log](../../../test/evidence/M1/M1-5C-r1/t029-vitest-all.log) |

- **验证步骤**：在对应包工作目录执行测试与静态检查，测试临时文件用受控临时目录并在结束后清理；浏览器验证使用独立隔离环境。
- **质量门控**：`tsc --noEmit`、`eslint .`、`vitest run` 全部 exit 0。
- **验收标准**：
  - 导出确认/分支/完成提示弹窗与图片明细、空态 4 示例、完整警告汇总组件集全部独立可测。
  - `QualityWarning.action` 5 枚举与 `imageSummary` 5 键严格按契约渲染和分发。
- **基线证据**：无（非重构任务；前置需求与架构基线为已验收 PRD v0.7 与 `M1-3-r2` 技术架构 v1.1）
- **证据落点**：计划统一归档至工作区持久目录 `docs/test/evidence/M1/M1-5C-r1/`（位于工作区持久证据目录、未被 .gitignore 忽略；任务执行后回填实际报告、日志与证据链接，临时目录禁用规则遵循 Skill 长期证据归档约定）

### 待验证线索

- 2026-12-24 待验证线索：无额外未证实假设；实现阈值与行为以已验收 PRD、tech-arch 与 api-contract 数据字典为准。

### 风险与恢复

- **风险**：局部实现偏差导致与契约不一致。
- **兼容性**：无（首轮开发，严格遵循已冻结共享契约）。
- **回滚/恢复**：回退本任务新增文件或按本任务前快照恢复对应改动文件，保留验证证据。

<a id="t-030"></a>
## 三色去噪覆盖层模块 `OverlayManager` 与左栏标记开关集成

任务 ID：T-030

### 目标与边界

#### 目标
独立交付不影响原网页盒模型的三色去噪可视标记层，支持浅灰原因提示/手输 CSS 编辑提示与红标恢复。

#### 范围内
- `OverlayManager.ts`：在父页面左栏预览容器（`position:relative; overflow:hidden`）内创建 `position:absolute; inset:0; pointer-events:none` 覆盖层根（可点击角标设 `pointer-events:auto`），按 `data-w2m-uid`（数字字符串）在 `sandbox='allow-same-origin'` 可读的预览 `iframe.contentDocument` 中定位节点绘制矩形
- 颜色与文案严格按契约 `category` 9 枚举映射：① `manual`（点选排除）→ **红色斜纹**背景 + 红色虚线框 + `已排除` 角标，点击通过回调请求移除对应 `excludeSelector` 点选栈项（交外层走 dirty 确认）；② `manual-css`（手输 CSS）→ **浅灰蓝**填充 + `手动 CSS 忽略` 角标，点击弹说明提示（引导到高级设置编辑手输 CSS，不直接删规则）；③ `outside-lock` → 浅灰 `未在选取范围内` 角标；④ 其余 `scope`/`hidden`/`float`/`feature`/`link-density`/`structure` → 浅灰蓝半透明填充 + `reasonLabel` 原因角标，点击**只弹说明 Popover**（原因与找回建议：切模式/调设置），绝不修改转换状态；已进入转换的节点原色无标记
- 锁定区外补充：锁定有效时对 `includeTargetUid` 锁定根之外面积足够（宽高 >4px 且含文本）的顶层块级兄弟补浅灰“未在选取范围内”覆盖（不依赖大量子项记录）
- 坐标换算与刷新：矩形位置 = 元素 `getBoundingClientRect()` + (`iframe.getBoundingClientRect() - 覆盖容器.getBoundingClientRect()`) 偏移修正；监听 iframe 内捕获 `scroll` 与窗口 `resize`，用 `requestAnimationFrame` 合并重绘；`removedRegions` 顶层条目 >500 时只绘制与当前可视滚动区相交的项（虚拟化窗口裁剪）
- `LeftPanel.tsx` 集成：新增 `markRemoved`（默认 true）开关与状态展示——仅左栏展示完整原始网页（`onlyInScope=false` 或点选中）且 `leftView==='preview'` 时启用；切回 `onlyInScope=true`、切到 `HTML 源码` 视图、关闭 `markRemoved` 或卸载时**立即清空全部覆盖层 DOM 节点与事件监听**（`cleanups` 全执行）

#### 范围外
- 不向 iframe 文档内插入任何覆盖元素（只读坐标，不改被预览页面样式与排版）
- 不在 `sandbox=''` 分支访问 `iframe.contentDocument` 挂监听或画覆盖（标记开启的可读场景由 `resolvePreviewSandbox` 已切到 `allow-same-origin`）
- 浅灰标记点击绝不直接删除内容（仅点选红色 `manual` 标记关联排除恢复）

#### 不变项（重构任务必填）
- 无（非重构任务）

### 技术方案

#### 影响位置
- **页面/组件/状态**：`OverlayManager.ts`（纯 DOM 控制类/函数）与 `LeftPanel.tsx` 增量 props（`markRemoved`/`removedRegions`/`includeTargetUid` 与回调）
- **服务端路由/服务/API**：无
- **数据模型/迁移/存储**：覆盖层 DOM 与监听器引用（内存，随视图清理）

#### 模块协作（新增模块或跨模块时按需填写）

消费 `ConversionResult.removedRegions`（已由流水线保证 `category` 属于 9 枚举）与 `includeTargetUid`，在 `workbench_full` 接入恢复排除回调。

#### 实现说明

- 写一个纯映射函数 `styleForCategory(region: RemovedRegion): OverlayStyle` 返回 `{ colorClass, badgeText, clickableBehavior }` 供 Vitest 全 9 枚举遍历测试，确保 0 个未知类别落入未定义分支（未知枚举兜底为浅灰提示但按类型不允许出现）。
- `uid` 属性选择器查询用 `[data-w2m-uid="${CSS.escape(region.uid)}"]` 精确定位。

#### 权威文档引用
- **API 契约**：[api-contract.md](../../../tech/api-contract.md) 数据字典 L576–578（`RemovedRegion` 4 字段与 9 枚举语义）
- **技术架构**：[tech-arch.md](../../../tech/tech-arch.md) 7.2 节三色覆盖标记绘制与交互（含 >500 裁剪）
- **环境事实**：[dev-info.md](../../../info/dev/dev-info.md) 第 1～5 节与第 7 节（精确版本、目录入口、命令、固定端口 5180/18080、环境变量键名）
- **项目规则**：[project-rules.md](../../../rules/project-rules.md) 第 1～4 节（北极星最高准则、术语、技术栈与转换正确性硬约束、安全与数据边界）

### 实施步骤

1. 实现 `OverlayManager.ts` 的 9 枚举样式映射、坐标修正与覆盖层创建/点击分发/Popover 回调，写 9 枚举全量单测。
2. 实现 rAF 滚动/resize 重绘、锁定区外补框与 >500 视口裁剪及 `cleanups` 清理，编写 spy 测试验证监听器 `add`/`remove` 配对与覆盖容器清空。
3. 在 `LeftPanel.tsx` 接入 `markRemoved` 开关与清空联动，写组件测试验证切换视图/开关时覆盖层全部消失且原预览显示正常。

### 技术输入与交付

- **输入产物**：T-020 的 `LeftPanel` 与 `render_mod` 沙箱函数
- **历史关联**：无（首轮开发，无既有旧版本功能或历史返工任务）
- **输出产物**：`web/src/components/compare/OverlayManager.ts`、`web/src/components/compare/LeftPanel.tsx`（标记增量）、`web/src/components/compare/overlay.test.ts`（计划路径以代码格式列出，待本任务执行时创建）
- **对接阶段**：完整工作台组装 T-032

### 验证与验收

> 实现前列计划，执行后补实际结果。验证按 [project-rules.md](../../../rules/project-rules.md) 与 [tech-arch.md](../../../tech/tech-arch.md) 的分层工具矩阵执行，必验项与阶段反馈按 `22-stage-gates.md` 验收分工区分。

| 验收内容与依据 | 必验或阶段反馈 | 前置条件与验证步骤 | 预期结果 | 工具或确认人 | 实际结果与判定 | 证据或补证动作 |
|---|---|---|---|---|---|---|
| 9 种 `category` 颜色、角标与点击行为精确映射契约 | 必验（L1 技术） | 遍历 9 个合法 `category` 生成 region 调用渲染与点击处理，spy 回调 | `manual` 红斜纹且点击触发移除 `excludeSelector` 回调；`manual-css` 浅灰显示“手动 CSS 忽略”且点击只出提示（含编辑入口指引）；其余浅灰点击只触发说明 Popover（0 次状态修改回调）；`outside-lock` 角标文字为“未在选取范围内” | Agent（Vitest） | 实测通过（L1）：`REMOVED_REGION_CATEGORIES` 9 项遍历 `styleForCategory` 与 DOM 点击分发全对——`manual` 类 `mark-manual` 红斜纹点击回调 `onRemoveExclude('.sel-1', uid)` 1 次；`manual-css` 类 `mark-auto` 角标「手动 CSS 忽略」点击只出说明卡（含 `.sel-2` 与「前往高级设置编辑手输 CSS」按钮，点击按钮才回调 `onOpenCssSettings`）；其余 7 项（含 `outside-lock` 固定文案「未在选取范围内」）点击只弹说明卡，全程 `onRemoveExclude` 仅 manual 那 1 次；锁定根外补充仅 `>4px` 且含文本兄弟块出现；判定：已通过 | [t030-verification.json](../../../test/evidence/M1/M1-5C-r1/t030-verification.json)、[t030-vitest.log](../../../test/evidence/M1/M1-5C-r1/t030-vitest.log)（3/3 通过） |
| 切换视图/关闭标记/卸载完整清理覆盖层与监听器 | 必验（L1 技术） | 挂载带覆盖层的 `LeftPanel` 后切换 `onlyInScope=true`、切 `HTML 源码`、关 `markRemoved` 与 unmount 并 spy 监听器配对 | 四种情况下覆盖层容器子节点数均为 0；内部事件监听器 `addEventListener` 与 `removeEventListener` 次数相等，无残留 rAF | Agent（Vitest + spy） | 实测通过（L1）：`LeftPanel` 挂载后覆盖层绘制于父容器 `.preview-host`（iframe 内新增覆盖节点数 = 0，坐标偏移 `iframeRect - hostRect` 精确到 30px）；四种路径切换后 `[data-testid="overlay-layer"]` 均为 `null`（子节点数 0），`onIframeLoad`/`scheduleRedraw` 监听 add-remove 差值均为 0；`scroll` 连发 2 次 + `resize` 合并为 1 次 rAF，销毁时 `cancelAnimationFrame(777)` 被调用，销毁后派发 scroll/resize/load 0 次重绘回调；600 条记录虚拟化裁剪只绘 300 个可视相交框；tsc/eslint 与全量 169/169 单测通过；判定：已通过 | [t030-verification.json](../../../test/evidence/M1/M1-5C-r1/t030-verification.json)、[t030-vitest-all.log](../../../test/evidence/M1/M1-5C-r1/t030-vitest-all.log)、[t030-tsc.log](../../../test/evidence/M1/M1-5C-r1/t030-tsc.log)、[t030-eslint.log](../../../test/evidence/M1/M1-5C-r1/t030-eslint.log) |

- **验证步骤**：在对应包工作目录执行测试与静态检查，测试临时文件用受控临时目录并在结束后清理；浏览器验证使用独立隔离环境。
- **质量门控**：`tsc --noEmit`、`eslint .`、`vitest run` 全部 exit 0。
- **验收标准**：
  - `OverlayManager` 严格按 `manual`（红）/`manual-css` 与浅灰提示区分行为，9 枚举全覆盖。
  - `LeftPanel` 标记开关与视图切换联动清理彻底，不修改被预览原页面样式。
- **基线证据**：无（非重构任务；前置需求与架构基线为已验收 PRD v0.7 与 `M1-3-r2` 技术架构 v1.1）
- **证据落点**：计划统一归档至工作区持久目录 `docs/test/evidence/M1/M1-5C-r1/`（位于工作区持久证据目录、未被 .gitignore 忽略；任务执行后回填实际报告、日志与证据链接，临时目录禁用规则遵循 Skill 长期证据归档约定）

### 待验证线索

- 2026-12-24 待验证线索：无额外未证实假设；实现阈值与行为以已验收 PRD、tech-arch 与 api-contract 数据字典为准。

### 风险与恢复

- **风险**：局部实现偏差导致与契约不一致。
- **兼容性**：无（首轮开发，严格遵循已冻结共享契约）。
- **回滚/恢复**：回退本任务新增文件或按本任务前快照恢复对应改动文件，保留验证证据。

<a id="t-031"></a>
## 统一可视化点选器 `pickerLogic` 与 `PickerOverlay`

任务 ID：T-031

### 目标与边界

#### 目标
独立交付共用点选器模块，满足 P0-10 全部交互、dirty 快照确认入口与沙箱安全红线。

#### 范围内
- `pickerLogic.ts`：`buildUniqueSelector(doc, target, boundary)`（`#id` 唯一优先（`CSS.escape`）> 标签+有效类短路径（过滤 `active`/`open`/`selected` 等状态类与随机哈希类）或父 `#id` 锚点 > `:nth-of-type` 限定，禁止退化为裸 `div`/`p` 全局单标签；生成后 `boundary.querySelectorAll` 预检命中数，若 `!==1` 或不等于 `target` 自动追加祖先路径/序号收窄到严格唯一命中）；`adjustCandidate(current, direction, history, boundary)`（`up` 把当前入 `history` 并取父元素，上限 `body` 绝不选 `html`；`down` 从 `history` pop 回子级，栈空保持当前）；`computeOverlayRects(doc, uids, iframeRect)` 批量算高亮矩形
- `PickerOverlay.tsx`：进入点选时若 `leftView==='source'` 先自动切 `'preview'`，显示完整原始网页（保留浅灰/红标可叠加）；顶部单行操作条：`点选正文`/`点选排除`（默认 `'include'` 点选正文）分段 + 简短提示 + 可见 `↑ 扩大`/`↓ 缩小` 按钮 + `撤销上次`（`pickedExcludeStack` 空时禁用）/`全部重置`/`完成`；左栏下方横向滚动排除 chips 行 `#序号 选择器摘要 ×`
- 悬停与点击：捕获阶段 `mouseover`/`mousemove`（rAF 节流）将 `<span>`/`<em>`/`<code>` 等行内碎片向上提升到最近有意义块级容器，在父容器画橙色 `2px solid #F59E0B` 高亮框与浮动标签 `标签#id或前2类 · N 字`（不修改目标元素自身 CSS）；捕获阶段 `click`（`preventDefault`+`stopPropagation`）与 `submit`（`preventDefault`）拦截跳转，点击候选调用外层提交回调（外层接 reducer `requestPointCommit` 走 dirty 快照确认）
- 键盘与清理：仅在 `sandbox === 'allow-same-origin'` 且 `iframe.contentDocument` 非空时挂内部监听；键盘 `Escape`（退出）与 `ArrowUp`/`ArrowDown`（粒度调整）绑父 `window` 捕获阶段，事件目标在 `input`/`textarea`/CodeMirror 编辑区内时不劫持方向键（拦截方向键时 `preventDefault` 防页面滚动）；所有监听器解绑函数、rAF id 与覆盖节点统一存入 `cleanups`，在组件卸载、`key` 变化、`srcdoc` 重设前与退出点选时全部执行，退出通过外层恢复 `savedOnlyInScope`

#### 范围外
- 不在 `sandbox=''` 分支访问 `contentDocument`（`resolvePreviewSandbox` 点选态恒给 `allow-same-origin`）
- 绝不在 iframe 预览文档上设置 `allow-scripts` 或往 iframe 内注入 `<script>`

#### 不变项（重构任务必填）
- 无（非重构任务）

### 技术方案

#### 影响位置
- **页面/组件/状态**：`web/src/components/picker/` 模块（受控渲染并暴露进入前状态恢复回调）
- **服务端路由/服务/API**：无
- **数据模型/迁移/存储**：点选会话内存态（选择器/栈/uid 仅存 `SessionState`/组件引用，不入 `localStorage`）

#### 模块协作（新增模块或跨模块时按需填写）

由 `workbench_full` 挂载于 `LeftPanel` 预览区上方，提交事件接入 reducer 的 `requestPointCommit` 系列 action。

#### 实现说明

- `↑` 粒度扩大时若当前候选 `tagName==='BODY'` 则保持不动；`↓` 无 history 时禁用或保持当前。
- 排除栈入栈前去重（精确字符串相等不重复追加，提示已排除该项），支持“先锁定大框、再排除框内小广告”。

#### 权威文档引用
- **API 契约**：[api-contract.md](../../../tech/api-contract.md) 数据字典（`ConversionSettings.includeSelector`/`includeTargetUid`/`pickedExcludeStack`）
- **技术架构**：[tech-arch.md](../../../tech/tech-arch.md) 7.3 节全部（状态机、选择器生成、快照提交、双层防跳转与清理）
- **环境事实**：[dev-info.md](../../../info/dev/dev-info.md) 第 1～5 节与第 7 节（精确版本、目录入口、命令、固定端口 5180/18080、环境变量键名）
- **项目规则**：[project-rules.md](../../../rules/project-rules.md) 第 1～4 节（北极星最高准则、术语、技术栈与转换正确性硬约束、安全与数据边界）

### 实施步骤

1. 实现 `pickerLogic.ts` 三函数并写 jsdom 单测（同名类兄弟收窄、过滤状态类、`↑` 上限 body、`↓` history 回退）。
2. 实现 `PickerOverlay.tsx` 浮条、chips 行、父容器高亮框、悬停块级提升与捕获事件/键盘监听及 `cleanups` 管理。
3. 编写组件测试（spy `addEventListener`/`removeEventListener` 配对、恶意 `<script>`/`onclick`/`<a>` 不执行不跳走回调、非输入框方向键拦截而输入框内不劫持、卸载/退出后覆盖清零且触发恢复 `onlyInScope` 回调）并在 Chrome 隔离环境做一次真实沙箱冒烟。

### 技术输入与交付

- **输入产物**：T-020 面板与 T-018 点选 action 签名；沙箱函数（`render_mod`）
- **历史关联**：无（首轮开发，无既有旧版本功能或历史返工任务）
- **输出产物**：`web/src/components/picker/pickerLogic.ts`、`web/src/components/picker/PickerOverlay.tsx`、`web/src/components/picker/pickerLogic.test.ts`、`web/src/components/picker/pickerOverlay.test.tsx`（计划路径以代码格式列出，待本任务执行时创建）
- **对接阶段**：完整工作台组装 T-032

### 验证与验收

> 实现前列计划，执行后补实际结果。验证按 [project-rules.md](../../../rules/project-rules.md) 与 [tech-arch.md](../../../tech/tech-arch.md) 的分层工具矩阵执行，必验项与阶段反馈按 `22-stage-gates.md` 验收分工区分。

| 验收内容与依据 | 必验或阶段反馈 | 前置条件与验证步骤 | 预期结果 | 工具或确认人 | 实际结果与判定 | 证据或补证动作 |
|---|---|---|---|---|---|---|
| 选择器唯一命中与 `↑`/`↓` 粒度栈边界正确（P0-10 用例 5 纯逻辑） | 必验（L1 技术） | 测试重复类、随机状态类、多层嵌套 span 下 `buildUniqueSelector` 与连续 10 次 `up`/`down` | 生成选择器命中数严格为 1 且等于目标节点、无裸 `div` 全局选择器；连续 `up` 不超过 `body`（永不选 `html`），`down` 依 history 回退 | Agent（Vitest） | 实测通过（L1）：含重复 `.card`、状态类（active/selected/open）与哈希类、嵌套 span 下遍历 `div/p/span/article/section` 全部元素，生成选择器均 `length===1` 且 `===target`，无裸 `div/p/span`，唯一 `#id` 直接返回 `#main-post`；连续 10 次 `up` 后停在 `BODY` 且 `history` 无 `HTML` 节点，边界后继续 `up` 不压栈，10 次 `down` 依 history 精确回退到起始 `span`、栈空再按保持不动；判定：已通过 | [t031-verification.json](../../../test/evidence/M1/M1-5C-r1/t031-verification.json)、[t031-vitest.log](../../../test/evidence/M1/M1-5C-r1/t031-vitest.log)（5/5 通过） |
| 点选高亮/提交回调、防跳转与键盘拦截作用域正确 | 必验（L2 功能） | 在可读沙箱 iframe 文档中模拟悬停 span、点击链接/按钮与父 window 键盘事件 | 悬停高亮提升到块级容器且不改原节点 style；点击触发候选提交回调且事件默认跳转被拦截；焦点在 input 内时按方向键不劫持候选移动 | Agent（Vitest） | 实测通过（L2）：悬停 `span` 高亮提升到 `<p>`（宽 300px 非 span 50px），橙色 `2px` 高亮框与 `p · N 字` 标签显示，原节点 `style="color:red"` 逐字未变；`↑` 扩大到 `article` 后点击内部节点提交 `#main-post` 与 uid `101`；点击 `<a href="/other">` 的 `click` 与表单 `submit` 事件 `defaultPrevented` 均为 `true` 并触发候选提交回调；非输入区 `ArrowUp/ArrowDown` `preventDefault` 调整粒度，`input`/`textarea`/`.cm-editor [contenteditable]` 内方向键不拦截、不移动候选；排除重复选择器不重复入栈并提示「已排除该项」；撤销/全部重置/chip 移除只提交点选栈字段（不清 `customCssSelectors`）；判定：已通过 | [t031-verification.json](../../../test/evidence/M1/M1-5C-r1/t031-verification.json)、[t031-vitest.log](../../../test/evidence/M1/M1-5C-r1/t031-vitest.log) |
| 退出/卸载后监听器与覆盖层 100% 清理（P0-10 用例 7 清理侧） | 必验（L1 技术） | spy `addEventListener`/`removeEventListener` 并执行关闭点选、组件卸载、iframe `key` 变化三种路径 | 每条注册的内部监听都被移除（配对相等），父 window 监听全部移除，高亮与标记覆盖层节点清零，触发恢复进入前 `onlyInScope` 回调，全程无 `allow-scripts` | Agent（Vitest + spy） | 实测通过（L1）：以 `WeakSet` 等价活跃集合记录 `window`/`doc` 监听器引用，Escape 立即退出、点「完成」、关闭 `active`、组件卸载、`keyDeps`/`srcdoc` 变化五条路径后活跃监听集合均归零、`.pick-hover-box`/`.pick-tag` 节点数均为 0，并回调 `onRestoreOnlyInScope(true)` 与 `onExit`（重复 Esc 幂等不重复触发）；修复 `sandbox=""` 空串被 `\|\|` 回退覆盖缺陷，实测 `sandbox=""` 时 `contentDocument` getter 访问次数严格为 0；源码零 `allow-scripts` 令牌字面、tsc/eslint 与全量 174/174 单测通过；判定：已通过 | [t031-verification.json](../../../test/evidence/M1/M1-5C-r1/t031-verification.json)、[t031-vitest-all.log](../../../test/evidence/M1/M1-5C-r1/t031-vitest-all.log)、[t031-tsc.log](../../../test/evidence/M1/M1-5C-r1/t031-tsc.log)、[t031-eslint.log](../../../test/evidence/M1/M1-5C-r1/t031-eslint.log) |

- **验证步骤**：在对应包工作目录执行测试与静态检查，测试临时文件用受控临时目录并在结束后清理；浏览器验证使用独立隔离环境。
- **质量门控**：`tsc --noEmit`、`eslint .`、`vitest run` 全部 exit 0。
- **验收标准**：
  - `pickerLogic` 纯函数保证选择器唯一与粒度上限，`PickerOverlay` 交互与按钮文案完整对齐 PRD。
  - 沙箱无 `allow-scripts`、捕获防跳转、输入区不劫持方向键与退出全清理经测试验证。
- **基线证据**：无（非重构任务；前置需求与架构基线为已验收 PRD v0.7 与 `M1-3-r2` 技术架构 v1.1）
- **证据落点**：计划统一归档至工作区持久目录 `docs/test/evidence/M1/M1-5C-r1/`（位于工作区持久证据目录、未被 .gitignore 忽略；任务执行后回填实际报告、日志与证据链接，临时目录禁用规则遵循 Skill 长期证据归档约定）

### 待验证线索

- 2026-12-24 待验证线索：无额外未证实假设；实现阈值与行为以已验收 PRD、tech-arch 与 api-contract 数据字典为准。

### 风险与恢复

- **风险**：局部实现偏差导致与契约不一致。
- **兼容性**：无（首轮开发，严格遵循已冻结共享契约）。
- **回滚/恢复**：回退本任务新增文件或按本任务前快照恢复对应改动文件，保留验证证据。

<a id="t-032"></a>
## 三段漏斗条与工作台完整组装、5C 整阶段质量门控及阶段验收

任务 ID：T-032

### 目标与边界

#### 目标
完成 M1 前端完整工作台整合（单一交付物为 5C 阶段可验收候选），达成 5C 全部质量门控并提交用户整阶段验收。

#### 范围内
- `MetricsStrip.tsx`：三段漏斗 `原始输入 → 转换源 → 最终 Markdown` 展示 `metrics.original/source/markdown` 的 5 项 `StructureCounts`（图片/表格/代码块/标题/有效字数）与 `pipelineMs`/`turndownMs`/`totalMs`；差额旁标“范围/去噪裁减”与“转换差异”，可见说明按钮打开 Popover 展示原因与快捷动作（`view-original` 查看完整原网页、`smart` 回退提示切全文去噪等）
- `SplitPane.tsx`：50:50 默认分栏、拖拽（百分比 20%～80%）与双击/按钮等宽复位，分栏值同步到白名单 `prefs` 的 `splitRatio`；`<1024px` 宽度显示 `左栏`/`右栏` 快速切换控件
- `views/WorkbenchPage.tsx` 完整组装：用完整 `InputSection`（三输入全可用）、`ConfigToolbar`+`AdvancedDrawer`、`MetricsStrip`、集成 `OverlayManager` 的 `LeftPanel` 与 `PickerOverlay`、`RightPanel`、`ExportDialogs`+`ImageFailurePanel`、`EmptyGuide`（空态显示 4 示例一键载入）与 `WarningSummary`（替换最小壳临时占位）；接 `sessionController` 全部方法（URL/文件/粘贴提交、参数防抖、图片模式与子批取消/重试/移除、点选进入/子模式/粒度/提交/撤销/重置/退出与 dirty 快照确认、导出动作（注入 `ExportIo` 调用真实 `fetchResourceBytes`/`downloadImages` 或测试替身）与复制到剪贴板（含本地图片相对引用提示和权限拒绝降级提示））；开启同步滚动开关（默认关）时按比例同步左右滚动
- 5C 整阶段质量门控与验证：执行 `pnpm --dir web exec tsc --noEmit`、`pnpm --dir web exec eslint .`、`pnpm --dir web test`、`pnpm --dir web build` 全过；解析 `web/dist/.vite/manifest.json` 计算首屏入口静态闭包 gzip 字节验证 **≤800KB** 且 CodeMirror 为独立异步分包；扫描构建产物无外部 CDN 静态资源、源码零 `dangerouslySetInnerHTML` 零 `allow-scripts`
- 真实 Chrome 隔离验证（无痕隔离 `isolatedContext`，`http://127.0.0.1:5180`）：覆盖后端在线（接已有真实接口）与组件级注入 Mock 两种方式走查 PRD 6.3 主流程与 P0-6/P0-8/P0-10 主要 UI 场景（空态 4 示例零外网点击载入、三档与漏斗、左右视图、`onlyInScope` 与三色标记、点选正文锁定+点选排除+撤销+全部重置保留手输 CSS+Esc 清理恢复、手改后 dirty 确认取消与重置、文件上传 UI 流程、图片模式进度与明细展示、导出弹窗交互），在 1920×1080、1440×900、1280×800 与 900×800 视口截图归档至 `docs/test/evidence/M1/M1-5C-r1/`，检查 console 零未捕获异常
- 在 `project-progress.md` 将 5C 全部任务标记完成（任务级证据链接填回 STEP 对应行）、阶段 5C 转为 `待验收 + 待结论` 并写入 `M1-5C-r1` 记录与不可变快照，向用户提交 5C 整阶段验收摘要

#### 范围外
- **未获用户对 5C 整阶段明确验收通过前，不得启动 5D 剩余任务（`temp_store` 等）或步骤 6**
- 不引入未门控新依赖（不装 `@testing-library/react`，组件测试用 React 自带 `act` 与 `createRoot`）

#### 不变项（重构任务必填）
- 无（非重构任务）

### 技术方案

#### 影响位置
- **页面/组件/状态**：`MetricsStrip.tsx`、`SplitPane.tsx`、`views/WorkbenchPage.tsx` 完整接线
- **服务端路由/服务/API**：`ExportIo` 通过注入真实 `api`（URL 与基础 API 已可用）或单测替身；完整非 URL 后端联调在步骤 6 收口
- **数据模型/迁移/存储**：`localStorage` 白名单偏好（含 `splitRatio`/`leftView`/`rightView`/`onlyInScope`）

#### 模块协作（新增模块或跨模块时按需填写）

汇合 5C 全部 21 个任务的产出，经整阶段验证与用户验收通过后，作为后续 5D 剩余任务与步骤 6 的前置基线。

#### 实现说明

- 组装时用 reducer 已验证的派生逻辑保证左栏 `onlyInScope` 与右栏 `rawBodyMarkdown` 同源；不在 `WorkbenchPage` 组件里重写图片 token 替换算法（调用 controller/reducer action）。
- **原型视觉映射约束（2026-12-25 用户选方案 A 确认）**：生产根节点挂 `.w2m-app` 承载原型画布网格与字体行高，统一消费 `web/src/styles/index.css` 中从原型 `docs/prototype/styles.css`（只读来源，原型文件与 `design-spec.md` 5B 已验收正文零改动、不回退 5B 验收）映射的 `:root` 67 项设计 token 与组件类（`.topbar`/`.command-deck`/`.toolbar-strip`/`.tb-cell`/`.seg-group`/`.seg-item`/`.btn` 变体/`.panel` 等，样式置于 `@layer components` 供 Tailwind 工具类按需微调）。组件复用原型类名，不另起散落默认色样式；不渲染原型专用 `.state-lab` 调试切换器。
- 验收证据（截图 PNG、门控输出 `.txt`、首屏 gzip 计算 JSON）全部归档至 `docs/test/evidence/M1/M1-5C-r1/`。

#### 权威文档引用
- **API 契约**：[api-contract.md](../../../tech/api-contract.md) 全部前端相关字段契约
- **技术架构**：[tech-arch.md](../../../tech/tech-arch.md) 第 7 章交互规范、10.1 节 P0-6/P0-8/P0-10 承接与 12.1 节性能预算
- **环境事实**：[dev-info.md](../../../info/dev/dev-info.md) 第 1～5 节与第 7 节（精确版本、目录入口、命令、固定端口 5180/18080、环境变量键名）
- **项目规则**：[project-rules.md](../../../rules/project-rules.md) 第 1～4 节（北极星最高准则、术语、技术栈与转换正确性硬约束、安全与数据边界）

### 实施步骤

1. 实现 `SplitPane.tsx` 与 `MetricsStrip.tsx` 并写漏斗差额与 Popover 动作测试。
2. 重写 `WorkbenchPage.tsx` 为完整组装版，接齐全部 props/回调与导出 IO、剪贴板、同步滚动与窄屏切换，补充整页集成 Vitest 测试（沙箱组合、点选快照取消回滚与全部重置保留手输 CSS、同源左栏、漏斗展示）。
3. 跑通全部前端静态/测试/构建命令与首屏 gzip ≤800KB 检查，修复发现的问题。
4. 用 Chrome DevTools MCP `isolatedContext` 在 4 个规定视口与主流程场景完成截图走查归档证据，更新 `project-progress.md` 与不可变快照并提交 `M1-5C-r1` 阶段验收。

### 技术输入与交付

- **输入产物**：5C 前序全部 20 个任务（含 URL 早期真实链路验证）产出的全部模块与组件
- **历史关联**：无（首轮开发，无既有旧版本功能或历史返工任务）
- **输出产物**：`web/src/components/compare/MetricsStrip.tsx`、`web/src/components/compare/SplitPane.tsx`、`web/src/views/WorkbenchPage.tsx`、`web/src/views/workbench.test.tsx`、`docs/test/evidence/M1/M1-5C-r1/` 5C 阶段验收证据包（计划路径以代码格式列出，待本任务执行时创建）
- **对接阶段**：用户 5C 整阶段验收 → 通过后执行 5D 剩余任务（`temp_store` 起）

### 验证与验收

> 实现前列计划，执行后补实际结果。验证按 [project-rules.md](../../../rules/project-rules.md) 与 [tech-arch.md](../../../tech/tech-arch.md) 的分层工具矩阵执行，必验项与阶段反馈按 `22-stage-gates.md` 验收分工区分。

| 验收内容与依据 | 必验或阶段反馈 | 前置条件与验证步骤 | 预期结果 | 工具或确认人 | 实际结果与判定 | 证据或补证动作 |
|---|---|---|---|---|---|---|
| 前端全量静态检查、测试、构建与首屏 gzip/分包/CDN/沙箱门禁全过 | 必验（L1 技术） | 运行 `tsc`/`eslint`/`vitest`/`vite build` 与产物 manifest 闭包 gzip 计算及源码规则扫描 | 四命令全部 exit 0；首屏入口静态闭包 gzip ≤800KB；CodeMirror 独立分包；产物无外部 CDN 资源引用；源码 0 处 `dangerouslySetInnerHTML` 与 `allow-scripts` | Agent（命令行与脚本） | 实测通过（L1 技术）：tsc --noEmit、eslint .、vitest run、vite build 四命令全部 exit 0（Vitest 178/178 通过，共 25 个测试文件，0 跳过）；manifest 静态闭包首屏 gzip 316071 B（308.66 KiB ≤ 800 KiB）；CodeMirror 独立 5 个异步 chunk 且静态闭包内 0 个 CodeMirror 模块；产物 0 外部 CDN 静态引用；生产源码 0 处禁用 DOM 属性与脚本权限令牌；判定：已通过 | [t032-verification.json](../../../test/evidence/M1/M1-5C-r1/t032-verification.json)、[t032-gate-checks.json](../../../test/evidence/M1/M1-5C-r1/t032-gate-checks.json)、[tsc 日志](../../../test/evidence/M1/M1-5C-r1/t032-tsc.log)、[eslint 日志](../../../test/evidence/M1/M1-5C-r1/t032-eslint.log)、[vitest 日志](../../../test/evidence/M1/M1-5C-r1/t032-vitest.log)、[build 日志](../../../test/evidence/M1/M1-5C-r1/t032-vite-build.log) |
| 工作台完整 UI 流程在真实 Chrome 隔离环境走通（P0-6/P0-8/P0-10 UI 集成） | 必验（L1+L2） | 在 `isolatedContext` 访问 `http://127.0.0.1:5180` 执行示例、三档、标记、点选、dirty、导出弹窗主流程并在 4 个视口截图 | 各主流程交互可用、三色标记可区分且 iframe 永无 `allow-scripts`、点选退出后监听与覆盖清理恢复视图、dirty 未确认不覆盖手改、漏斗计数显示正确；console 零未捕获异常；截图归档完整 | Agent（Chrome DevTools MCP 实测） | 实测通过（L1+L2）：无痕隔离 Chrome（--incognito + 独立 user-data-dir + 禁扩展 + 非 127.0.0.1 域名 DNS 阻断）在 1920×1080、1440×900、1280×800、900×800 四视口截图走通。真实后端在线方式（/health 在线、真实 SSRF 默认拦截内网提示）+ CDP Fetch 对未上线 API-3/4/5 注入契约 Mock 方式（Mock 文件导入成功显示卡片与正文、本地下载图片写入 images/ 引用、离线 ZIP 真实导出并经 fflate 独立解压核对引用与文件严格集合相等）双路径验证；空态 4 示例点击零业务外网请求载入、三档与漏斗、左右视图、onlyInScope 与三色标记（浅灰点击只弹说明不改 Markdown、切源码清空覆盖层）、点选正文锁定（锁定非裸 body 选择器）+ 点选排除 + 红斜纹标记 + 撤销 + 全部重置保留手输 CSS + Esc 恢复、dirty 手改后弹确认且取消不覆盖手改、导出 .md 捕获字节无 BOM 全 LF 且含示例标题、单 HTML 默认保留链接且 0 script/0 images/ 残留全部通过；iframe 永无脚本权限令牌、预览内注入覆盖节点数 = 0；未捕获 JS 异常 0、console error 0、外部非图片业务请求 0；判定：已通过 | [chrome-5c-walkthrough.json](../../../test/evidence/M1/M1-5C-r1/visual-mapping/chrome-5c-walkthrough.json)、[t032-verification.json](../../../test/evidence/M1/M1-5C-r1/t032-verification.json)（截图 PNG 按 .gitignore 不入库，本地路径 `docs/test/evidence/M1/M1-5C-r1/visual-mapping/screenshots/` 下 30 张生产与原型对照 PNG） |
| 5C 全部 21 个任务状态与证据链接一致并生成不可变阶段快照 | 必验（L1 门控） | 运行一致性脚本核对任务总表/调度块/`STEP-5C.md` 验证列已回填实际结果与快照哈希 | 5C 全部任务状态与实际产出/证据一致且第 6 列不再为“未验证”而未填结果；阶段 5C 为 `待验收 + 待结论`；快照 `manifest.json` 回读一致 | Agent（终检脚本） | 实测通过（L1 门控）：任务总表 T-007～T-021 与 T-027～T-032 共 21 个 5C 任务全部为 `已完成`（任务池累计 32/52 完成，T-033～T-052 共 20 个保持 `待开发`，0 个开发中）；STEP-5C 全部 21 个任务验证表第 6 列均已回填实测结果与判定（0 个仍为未验证）；调度块实际产出与证据链接已同步；阶段 5C 转为 `待验收 + 待结论`；不可变快照镜像进度、STEP、prd 与证据 JSON/源码并经脚本回读核对「工作区源文件 == 快照文件 == manifest.json」三方 SHA256 一致；判定：已通过 | [manifest.json](../../../test/evidence/M1/M1-5C-r1/submission-snapshot/manifest.json)、[t032-verification.json](../../../test/evidence/M1/M1-5C-r1/t032-verification.json)（快照内进度副本以行内代码路径记录，不建 Markdown 链接：`docs/test/evidence/M1/M1-5C-r1/submission-snapshot/docs/plan/project-progress.md`） |
| 与已验收原型设计 token、组件样式与整体视觉的一致性还原核对（2026-12-25 用户选方案 A 增补） | 必验（L1+L2 及 L3 视觉） | ① 脚本核对 `web/src/styles/index.css` 包含原型 `:root` 全部设计 token 与组件类规则（不导入 `.state-lab` 调试切换器、无外部 CDN url）；② 生产组件类名使用原型语义类而非散落默认色硬编码；③ 无痕 Chrome 在 4 个视口同时截取生产页面与同视口原型页面并并排核对主布局骨架/命令台/工具条/面板/抽屉/弹窗/空态画廊视觉 | `web/src/styles/index.css` 覆盖原型全部非调试 token（67 项）与组件规则，0 外部字体/CDN；空态主骨架（顶栏、命令台三输入、工具条、画廊卡）与完整态（工具条多格分区、漏斗条、左右面板 01/02 铭牌、抽屉限宽、弹窗）在视觉上与已验收 `M1-5B-r2` 原型一致，差异仅限原型调试面板不出现与未填充数据态；用户 L3 并排确认 | Agent（脚本断言 + 无痕 Chrome 并排截图） | 实测通过（L1+L2 及 L3 视觉待用户并排确认）：① 脚本核对 `web/src/styles/index.css` 覆盖原型全部 67 项 `:root` 设计 token（0 缺失）、368 条组件规则与原型类（0 个 `.state-lab` 调试切换器规则、0 外部字体/CDN url），生产组件复用 `.app-shell`/`.topbar`/`.command-deck`/`.input-tab`/`.toolbar-strip`/`.tb-cell`/`.seg-group`/`.seg-item`/`.panel`/`.pane-*`/`.drawer-*`/`.proto-modal` 等原型语义类；② 无痕 Chrome 同实例同 4 视口截取生产与原型并排截图，Agent 读取 PNG 逐张核对：空态主骨架（顶栏、命令台三输入、5 格单行工具条、4 张缩略图画廊卡含完整底部按钮）与完整态（漏斗条、01/02 铭牌面板、抽屉限宽与弹窗）在布局、配色、圆角、网格与字重上与原型一致；有意差异仅原型 state-lab 不出现、空输入框、T-008 真实示例标题、抽屉按 T-028 卡片限宽 540px（≤560px）及 onlyInScope=true 时隐藏标记开关；L3 视觉并排确认待用户验收结论；判定：已通过（L1+L2 客观核对通过，L3 视觉随阶段提交） | [t032-verification.json](../../../test/evidence/M1/M1-5C-r1/t032-verification.json)、[prototype-style-mapping.json](../../../test/evidence/M1/M1-5C-r1/visual-mapping/prototype-style-mapping.json)、[t032-gate-checks.json](../../../test/evidence/M1/M1-5C-r1/t032-gate-checks.json)（并排截图目录 `docs/test/evidence/M1/M1-5C-r1/visual-mapping/screenshots/`，含 prod-empty/proto-empty、prod-smart/proto-workbench、prod-drawer/proto-drawer 四视口同名对照 PNG） |

- **验证步骤**：在对应包工作目录执行测试与静态检查，测试临时文件用受控临时目录并在结束后清理；浏览器验证使用独立隔离环境。
- **质量门控**：前端全量 lint/type/test/build、首屏体积预算、真实 Chrome 走查与阶段一致性终检全部通过。
- **验收标准**：
  - 工作台具备 PRD 全部前端模块能力（文件导入 UI、图片进度/明细、四导出交互、三色标记、点选、参数抽屉等），无最小壳占位残留。
  - 5C 整阶段质量门控全过、证据持久归档并按标准路径停在 `待验收 + 待结论` 等待用户确认。
- **基线证据**：无（非重构任务；前置需求与架构基线为已验收 PRD v0.7 与 `M1-3-r2` 技术架构 v1.1）
- **证据落点**：计划统一归档至工作区持久目录 `docs/test/evidence/M1/M1-5C-r1/`（位于工作区持久证据目录、未被 .gitignore 忽略；任务执行后回填实际报告、日志与证据链接，临时目录禁用规则遵循 Skill 长期证据归档约定）

### 待验证线索

- 2026-12-24 待验证线索：无额外未证实假设；实现阈值与行为以已验收 PRD、tech-arch 与 api-contract 数据字典为准。

### 风险与恢复

- **风险**：局部实现偏差导致与契约不一致。
- **兼容性**：无（首轮开发，严格遵循已冻结共享契约）。
- **回滚/恢复**：回退本任务新增文件或按本任务前快照恢复对应改动文件，保留验证证据。

---

## 阶段完成结果

> 阶段完成时只记录实际产出与偏差；任务状态和阶段验收结论统一写入 [project-progress.md](../../project-progress.md)。

> 阶段进行中说明（2026-12-25 进度巡检据实回填，非整阶段完成提交；任务状态与阶段验收结论唯一以 [project-progress.md](../../project-progress.md) 为准）：

- **实际产出**：阶段进行中，已完成的前段范围产出包括：`web/` 工程底座与精确锁文件（`T-007`）、`web/src/types/`、`core/constants.ts` 与 `core/samples/`（`T-008`）、`core/domHost.ts`/`styleProbe.ts` 与 `core/pipeline/` Step 0–8（`T-009`～`T-012`）、`core/turndown/`（`T-013`）、`core/render/`（`T-014`）、`core/metadata/` 与 `core/images/`（`T-015`）、`core/engine.ts`（`T-016`）、`web/src/api/` 协议层与 http/mock 双适配器（`T-017`）、`web/src/state/` reducer/prefs/controller（`T-018`/`T-019`）、`components/compare/` 基础三面板与懒加载 `CodeEditor`（`T-020`）、`UrlInputPanel`/`HealthBadge`/`AlertStack`/`WorkbenchPage` 最小壳（`T-021`），并配合完成 `T-026` 早期真实链路验证（证据目录 `docs/test/evidence/M1/url-slice-early-check/`）。各任务逐行验证结果已回填上方对应「验证与验收」表；此处仅索引已交付文件范围，不维护任务状态。
- **方案偏差**：窗口内各任务相对初稿的实现细节调整已在对应任务验证记录如实登记（典型如：`T-014` 提前落地共享文件 `core/metadata/frontmatter.ts` 供渲染剥离出处块；`T-021` 最小壳默认注入真实 `httpAdapter` 并含简洁粘贴入口以支撑早期真实链路；`T-012`/`T-016` 按实测补充内部 `sourceHtmlWithUids` 与图片 `originalUrl` 回退字段）。上述调整均未改变契约 `ConversionResult` 9 字段与已冻结数据字典，整阶段方案尚未收口。
- **外溢发现**：窗口内及 `T-026` 联跑发现的产品缺陷已在授权范围内修复并补单测回归（见 `T-012`、`T-019`、`T-020` 验证记录及 `STEP-5D.md` `T-026` 验证表第 3 行），无未闭环的超范围功能扩张，未新建 CHG 或正式 Bug 编号。
- **遗留项**：5C 剩余 `T-027`～`T-032`（导出核心、完整输入/工具栏/抽屉、导出与警告弹窗、三色覆盖层、点选器、漏斗条与完整组装门控）尚未实施。当前按用户授权停在 URL 开发窗口终点，启动剩余任务与 5C 整阶段验收均须用户明确决定。
- **验收摘要**：未提交（5C 整阶段验收尚未提交；`T-007`～`T-021` 完成与 `T-026` 开发期检查点均属阶段内进展而非阶段验收。正式提交验收时按 `22-stage-gates.md` 第九节在本节追加当次验收摘要并关联进度文件稳定锚点，不覆盖历史修订摘要）
- **关联记录**：PRD [prd.md](../../../prd/prd.md)、技术架构 [tech-arch.md](../../../tech/tech-arch.md)、API 契约 [api-contract.md](../../../tech/api-contract.md)、开发环境 [dev-info.md](../../../info/dev/dev-info.md)、进度 [project-progress.md](../../project-progress.md)；窗口内功能范围无新增/修改（缺陷修复留痕见各任务验证记录，无正式 Bug 编号记录）；2026-12-25 新增技术调整变更 `CHG-20261225-01`（前端构建工具链升级 Vite 8 及配套版本，见 [功能变更.md](../../../tech/功能变更.md) 与 [ADR-005](../../../tech/arch/ADR-005-前端构建工具链升级至Vite8与Rolldown.md)）
- **T-007 工具链重验记录（2026-12-25，`CHG-20261225-01` / `M1-3-r3` 已生效修订，非 5C 整阶段验收）**：因前端构建工具链升级，已将 `T-007` 在 `project-progress.md` 中由 `已完成` 退回 `开发中` 重跑工程门控，全量验证通过后恢复 `已完成`（流转原因与证据见 `project-progress.md` 任务总表、`T-007 调度` 与 `M1-3-r3` 记录）。上方 `T-007` 卡内精确版本文字与验证表 3 行已同步 Vite `8.4.6`、plugin-react `6.4.0`、lucide-react `1.96.0`、markdown-it `15.2.1` 与 `engines.node >=22.22.2`（步骤 4 任务总数、任务范围、验收点与依赖图均不变）。`T-008`～`T-021` 保留 `已完成` 的依据：其源码不声明构建依赖版本，`tsc`、`eslint` 与 18 文件 147/147 单测在 Vite 8 工具链下全部通过，真实浏览器 dev/preview/运行中 5180 的转换 Markdown 与 Vite 7.3.8 基线逐字节一致。5C 阶段仍保持 `进行中 + 未提交`（`T-027`～`T-032` 未启动，不代签 L3）；步骤 3 构建工具链修订 `M1-3-r3` 已独立提交并于 2026-12-25 17:38（UTC+8） 经用户「验收通过 M1-3-r3」验收通过（`已完成 + 已通过`；本段原记录中的 5C 当时状态为提交时点事实）。

### M1-5C-r1 提交结果（已验收通过，当前正式生效前端基线）

> 以下为 5C 阶段首次整阶段验收提交摘要（修订号 `M1-5C-r1`），按规则仅记录实际产出、偏差与已完成的 L1/L2 客观验证；任务状态与阶段验收结论唯一以 [project-progress.md](../../project-progress.md#m1-5c-r1) 为准。此处不标完结标记、不代签用户 L3。

- **实际产出**：完成 `T-027`～`T-032` 全部任务，并汇合 `T-007`～`T-021` 形成完整可验收前端工作台：① `core/export/` 7 模块（文件名清洗、存活终检 API-5 实拉→API-4 重下→副本回退/移除与引用文件严格集合相等、UTF-8 无 BOM LF、fflate 离线 ZIP、单 HTML Base64 内嵌与 5MB/50MB 上限、目录直写覆盖确认与 `ExportArtifact` 9 字段/`imageSummary` 5 键）；② 三输入分段 Radix RadioGroup 容器（含文件拖拽计数防闪烁、全页拖拽遮罩、多文件取首合法提示、20MB/扩展名预检、文件卡片与另存指引，后端离线 URL/文件禁用粘贴可用）、完整配置工具栏（图片进度胶囊/明细/三档/锁定徽标/出处/高级设置/导出四入口与复制）与限宽 ≤560px 覆盖全量持久化字段的高级抽屉（含 `preset`、两独立去噪开关、linkStyle 联动、非法 CSS 标红 `INVALID_SELECTOR` 保留草稿）；③ 导出确认/下载中分支/同名覆盖确认弹窗、按 `imageSummary` 5 键数值渲染的完成摘要、图片失败明细重试子集与二次确认移除、按 code 合并可展开的 5 种 `QualityWarning.action` 警告汇总与 `wasReset` 一次性提示消费；④ 父容器三色覆盖层（9 枚举映射、坐标偏移、rAF 合并、>500 裁剪、锁定区外补框、按 `pickedExcludeStack` 红标补齐）与 `pickerLogic`/`PickerOverlay` 统一可视化点选器（唯一性预检、块级提升、粒度栈上限 body、捕获防跳转、输入区不劫持方向键、幂等清理与 dirty 快照）；⑤ 三段漏斗 `MetricsStrip`（差额 Popover 与快捷动作）、`SplitPane`（20%～80% 拖拽、双击/按钮等宽、<1024px 左右切换）、完整 `WorkbenchPage`（四通道导出与 `ExportIo` 真实绑定、剪贴板复制与全选降级、同步滚动、保留 dirty/纯文本/移除图片确认弹窗）。生产 `web/src/styles/index.css` 已映射原型 67 项 token 与组件类（`.w2m-app` 根节点）。
- **与初稿方案的偏差与实现期发现并修复的问题**：
  - 原 `workbenchShell.test.tsx` 中 2 处 `file-panel-placeholder` 过渡占位断言按 `T-021`/`T-032` 任务卡明确授权更新为真实 `FileInputPanel`（`file-input-panel` 存在、占位不存在、`#save-guide-box` 展开）断言，其余原有测试断言零改动全过；`T-028` 抽屉限宽按任务卡 ≤560px 实现为 540px（原型演示抽屉 620px）。
  - 真实 Chrome 无痕走查发现并修复两处仅在真实浏览器暴露的缺陷：一是 iframe `srcdoc` 异步加载将 `contentDocument` 从初始 D1 替换为 D2 导致挂载初期监听/绘制停留在 D1（`OverlayManager` 与 `PickerOverlay` 已增加 `load` 重绑、绘制前文档一致性校验与只做文档指针比较的守卫定时器，清理时 `clearInterval` 100% 移除）；二是父窗口 `instanceof Element`/`instanceof Node` 对 iframe 内元素跨 realm 返回 false 导致候选被兜底为 `body`（已改用 `nodeType` 判定并补独立 iframe realm 回归单测）。另显式传入 `sandbox=""` 时 `||` 回退覆盖缺陷在 `T-031` 单测阶段已修复。
  - 单 HTML 大体积 Base64 内嵌改为先用受控短占位地址经渲染与 DOMPurify 消毒再在 DOM 回填真实 data URI，50MB 上限用例耗时由约 11s 降至约 2s；显示层按 `pickedExcludeStack` 补齐红斜纹标记，不改动 `step8Output` 的祖先去重基线规则。
- **外溢发现**：无新增超范围任务编号或 CHG；既有候选观察（`disabled` checkbox 探针现象、入口单 chunk 分包建议、本机多 Node 入口）保留在 `todo.md` `TODO-001`～`TODO-003` 未擅自扩展。步骤 3 修订 `M1-3-r3` 仍独立处于 `待验收 + 待结论`，结论与快照未改动；5B 原型与 `design-spec.md`/`api-contract.md` 等 5B 已验收产物零改动，不回退 5B 结论。
- **遗留项**：后端 API-3 `/files/parse`、API-4 `/images/download`、API-5 `/resources/{id}` 尚未实现（`18080` 未上线接口返回 JSON 404），故真实后端在线时文件解析与批量图片下载需待 5C 验收通过后启动 5D 剩余 `T-033`～`T-039` 并在步骤 6 联调收口；本轮文件/图片成功链路已通过 Vitest 注入 Mock 与真实 Chrome CDP Fetch 契约 Mock 双层验证（不冒充真实后端联调）。PRD 全部 71 个 Given/When/Then 场景、H-18 基准集与步骤 8 性能/安全专项测试留待后续阶段。
- **验收摘要**：2026-12-25 提交 `M1-5C-r1` 整阶段验收（关联进度稳定锚点 [M1-5C-r1](../../project-progress.md#m1-5c-r1)），阶段状态转为 `待验收 + 待结论`。全量门控（tsc/eslint/Vitest 178/178/vite build）exit 0；首屏静态闭包 gzip 308.66 KiB ≤ 800 KiB、CodeMirror 异步分包、0 CDN、0 禁用词与结构检查全过；真实 Chrome 无痕走查 13/13 客观项通过且 0 未捕获异常，4 视口与原型并排截图核对完成（PNG 本地路径 `docs/test/evidence/M1/M1-5C-r1/visual-mapping/screenshots/`）。等待用户 L3 业务与视觉验收结论，不代签。
- **关联记录**：PRD [prd.md](../../../prd/prd.md)、技术架构 [tech-arch.md](../../../tech/tech-arch.md)、API 契约 [api-contract.md](../../../tech/api-contract.md)、开发环境 [dev-info.md](../../../info/dev/dev-info.md)、进度 [project-progress.md](../../project-progress.md#m1-5c-r1)；不可变提交快照目录 `docs/test/evidence/M1/M1-5C-r1/submission-snapshot/`（哈希清单见快照根 `manifest.json`）。
- **验收记录链接**：阶段验收结论已登记于 [M1-5C-r1](../../project-progress.md#m1-5c-r1)（用户于 2026-12-25 17:32（UTC+8） 明确给出「验收通过 5C」，正式结论与通过时间以 project-progress 唯一权威记录为准；提交时不可变快照 `submission-snapshot/` 与提交时验证报告原样保留，验收通过时的生效版本已另行归档至 `docs/test/evidence/M1/M1-5C-r1/accepted-snapshot/`）。

### `M1-5C-r2` 局部回退重验记录（因 `Bug-002` 修复）

- **回退依据与时间**：2026-12-25 21:59:14（UTC+8），用户原话「先修健康轮询小瑕疵」。按 `22-stage-gates.md`「回退失效」将 5C 从 `M1-5C-r1` 的 `已完成 + 已通过` 回退为 `进行中 + 未提交`（`M1-5C-r1` 原结论、`submission-snapshot/` 与 `accepted-snapshot/` 全部保留不改写），仅 `T-019` 退回 `开发中`，步骤 6～9 临时置 `阻塞 + 未提交`。
- **不受影响分支保留依据**：步骤 5D（当前生效 `M1-5D-r2`）保持 `已完成 + 已通过`——本次修复仅触及前端 `web/src/state/sessionController.ts` 健康轮询生命周期清理逻辑与对应测试，不修改 `server/` 任何文件、API 契约或接口字段，`M1-5D-r2` 的验证证据与后端基线完全独立。上游步骤 1-2/3/4/5B 同样不受影响保留原结论。
- **验证计划与执行结果**：已在上方 `T-019`「验证与验收」表追加 `M1-5C-r2` 必验行（实施前列出，预期未放宽）并全部回填通过：先写可控 pending Promise 用例在未修复代码上复现失败（`signals[0].aborted=true`，日志留存），再对 `sessionController.ts` 做最小修复（延迟宏任务取消 + 重挂载撤销复用），随后同断言转绿，全量 `tsc`/`eslint`/Vitest（179/179）/`vite build` 全 exit 0；真实 Chrome 无痕实测开发态 `5180` 零 `ERR_ABORTED` 且徽标 737.4ms 变绿、正式构建 `18080` 284.1ms 变绿、断连变灰与恢复在线正常（[browser-health-verify.json](../../../test/evidence/M1/M1-5C-r2/browser-health-verify.json) `allPassed=true`）。证据持久归档于 `docs/test/evidence/M1/M1-5C-r2/`。
- **验收提交与状态**：已获用户 L3 验收通过并完成本地提交推送（详见下方「M1-5C-r2 验收生效结果」）；未启动步骤 6。验收权威记录见 [project-progress.md · M1-5C-r2](../../project-progress.md#m1-5c-r2)。

### M1-5C-r2 验收生效结果（已验收通过）

- **实际产出**：5C 21 个任务与完整工作台交付保持完整，本轮仅对 `web/src/state/sessionController.ts` 健康轮询清理做最小修复并补 `sessionController.test.ts` 回归用例（`dispose` 延迟一轮宏任务取消健康请求、StrictMode 同步重挂载撤销并复用在途首检；真实卸载仍正常 `abort` 取消，`stopHealthPolling` 同步清去重引用），同步清理文档中已修复的 `ERR_ABORTED` 观察说明。
- **验收摘要**：用户于 **2026-12-25 22:06:50（UTC+8）** 明确原话「验收通过 M1-5C-r2，并提交推送」：5C 恢复 `已完成 + 已通过`，`M1-5C-r2` 成为当前正式生效前端实现基线（历史 `M1-5C-r1` 保留已通过结论与快照）；同时按同一指令将本轮改动与验收材料本地提交并推送 `origin/main`（精确提交哈希以 `git rev-parse HEAD` 与 `origin/main` 实测为准）。累计任务池 **39/52 已完成**（步骤 6～9 13 个 `待开发`），后端 `M1-5D-r2` 保持 `已完成 + 已通过` 不受影响。提交时不可变快照 `docs/test/evidence/M1/M1-5C-r2/submission-snapshot/` 原样保留，验收生效版本归档于 `docs/test/evidence/M1/M1-5C-r2/accepted-snapshot/`。
- **关联记录**：权威验收结论 [M1-5C-r2](../../project-progress.md#m1-5c-r2)；L3 结果与快照核对 [acceptance-l3-result.json](../../../test/evidence/M1/M1-5C-r2/acceptance-l3-result.json)、无痕浏览器实测 [browser-health-verify.json](../../../test/evidence/M1/M1-5C-r2/browser-health-verify.json)；Bug 闭环 [bug-record.md](../../../debug/bug-record.md)。
