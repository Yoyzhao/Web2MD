# 项目进度跟踪 — Web2MD

> 本文件是项目进度、阶段状态与验收结论的唯一权威入口。流程：`fullstack-general`（项目创建与步骤 1-5A 验收基线 `general-1.71.8`；2026-12-25 起本机原位接续执行版本 `general-1.72.0`，见 [dev-info.md](../info/dev/dev-info.md)「Skill 使用记录」），工作模式：标准路径（未叠加托管授权）。

## 当前入口

| 交付线 / 版本 | 能试什么、从哪里进入 | 预期结果 | 已知限制 / 待决定事项 | 下一验收节点 | 依据 / 更新时间 |
|---|---|---|---|---|---|
| M1 / v1.0.0（步骤 1-2～6 历史已验收通过；步骤 7 修订候选 `M1-7-r3` 待用户 L3 复验） | 可直接打开试用：`http://127.0.0.1:18080`（标准 `python -m app` 单进程实例，同源托管含全部本轮修复的最新 `web/dist`）与 `http://127.0.0.1:5180`（Vite dev HMR）双在线。原型见 [index.html](../prototype/index.html) | 步骤 1-2、3、4、5A、5B、5C、5D、6 历史已通过结论与快照保留（`CHG-20261226-01` 对应 PRD v0.8 / 架构 v1.3 / ADR-006 候选修订统一随 [M1-7-r3](#m1-7-r3) 提请 L3 一并确认）；步骤 7 首提 `M1-7-r1` 历史通过保留；`M1-7-r2` 未获 L3 失效（快照保留），现完成纯 SPA URL 浏览器真实渲染直转与格式层级一致性联调及 `Bug-007`～`Bug-022` 修复，步骤 7 修订为 **`待验收 + 待结论`**、候选 [M1-7-r3](#m1-7-r3)，`T-043`/`T-044` 均 `已完成`（任务池恢复 **44/52 已完成**）；步骤 8～9 恢复 `待启动 + 未提交`（未启动） | ① 纯 CSR SPA（钉钉 API、ModelScope）现在**仅粘贴 URL**即可经本机 Chrome 渲染回退直出正文/代码（约 6.5～7.8s API 耗时，仍走前端 Turndown），回退失败或本机无 Chrome 时仍退回原空壳告警与一键文件导入；② 需登录态的 SPA 页面（无头实例不带用户 Cookie）仍建议浏览器另存文件导入；③ 步骤 8 整版测试未获启动授权；④ 本轮改动未获 Git `commit`/`push` 授权（`HEAD` 与 `origin/main` 均为 `b3f31fb`） | 请用户试用并给出步骤 7 修订结论：认可回复 **「验收通过 M1-7-r3」**（或「验收通过步骤 7」），本条 L3 同时确认 `CHG-20261226-01` 对应的 PRD v0.8、架构 v1.3 与 ADR-006 修订 | 2026-12-26 03:12（UTC+8）提交 `M1-7-r3` 待 L3 复验 |

**Agent 接手**：仓库根指引见 [README.md](../../README.md)。先读 `docs/rules/project-rules.md` 与本页「当前入口」「待办与下一步总览」。步骤 1-2、3、4、5A、5B、5C（`M1-5C-r2`）、5D（`M1-5D-r2`）、6（`M1-6-r2`）历史已通过结论与快照保留；步骤 7 首提 `M1-7-r1` 于 2026-12-26 01:11:43（UTC+8）获用户 L3 通过并随 `b3f31fb` 提交推送（历史快照与结论保留）。按用户 `/goal` 补充目标口径「网页看到的主要内容与转化后的 markdown 要一致、格式层级尽量一致」，前一未获 L3 的 `M1-7-r2` 已失效（快照保留、口令作废）；当前修订候选 **`[M1-7-r3](#m1-7-r3)`（`待验收 + 待结论`）** 已完成全部 L1/L2 验证：`T-043`/`T-044` 均 `已完成`（任务池 **44/52**），步骤 8～9 `待启动 + 未提交`（任务 `待开发`）。本轮按用户目标授权落地 `CHG-20261226-01` 与 `ADR-006`（PRD `v0.8`、架构 `v1.3`、契约 5.3 行为口径修订统一随 `M1-7-r3` 提请 L3 一并确认），测试先行闭环 `Bug-020`～`Bug-022`（连同此前 `Bug-007`～`Bug-019` 全部 `已解决`）。后端标准启动命令 **`uv run --locked python -m app`**（`server/`）；当前在线 `18080` 为标准入口 `python -m app` 单进程实例（运行最终代码并托管最新 `web/dist`；因本机 `--reload` 复现 T-039 热替换挂起边界而不再用 `--reload`），`5180`（Vite dev HMR）在线。浏览器验证统一使用无痕隔离上下文。**授权边界**：`M1-7-r3` 未经用户 L3 通过前不得代签或自动进入步骤 8；未执行 Git `add`/`commit`/`push`。

## 待办与下一步总览

| 类型 | 编号 | 一句话 | 对下一步的影响 | 链接 |
|---|---|---|---|---|
| 验收 | 步骤 7 修订候选 [M1-7-r3](#m1-7-r3)（待用户 L3 复验） | 纯 SPA 钉钉/ModelScope 仅粘贴 URL 经本机 Chrome 渲染回退直出完整正文与代码，`Bug-020`～`Bug-022` 格式瑕疵修复；7 URL 直抓 + 2 MHTML 双入口 18/18、层级/顺序、T-043 8/8、契约 79/79 与全量门控全部通过 | 当前无 Agent 可独立推进的同轮必验工作；等待用户对 `M1-7-r3` 的 L3 结论（含 `CHG-20261226-01` 对应 PRD v0.8/架构 v1.3/ADR-006 确认）；步骤 8 与 Git 提交推送仍需另行授权 | [M1-7-r3](#m1-7-r3) 与 [STEP-7.md](tasks/M1/STEP-7.md) |
| 变更 | CHG-20261226-01 | SPA 空壳 URL 本机浏览器渲染回退抓取与页面可见正文/格式层级一致（PRD v0.8 / 架构 v1.3 / ADR-006 / 契约 5.3 行为口径） | 已实施并通过 L1/L2；生效 L3 确认随 `M1-7-r3` 一并进行（通过前 ADR-006 保持 `提议`） | [功能变更.md](../tech/功能变更.md) 与 [ADR-006](../tech/arch/ADR-006-SPA空壳本机浏览器渲染回退抓取.md) |
| 候选诉求 | TODO-001 | 探针含 `disabled` 属性 checkbox 在 `smart` 流水线 Markdown 中输出普通列表文本而非 `- [x]` 的既有现象定位与契约核对（Vite 7/8 输出一致，非升级回归） | 仅登记候选、未评估未授权；不因此改动业务代码或改变当前阶段状态，待用户决定是否排期核查 | [todo.md](todo.md) |
| 候选诉求 | TODO-002 | 入口 JS 单 chunk（minified 约 775 KB、>500 kB 构建提示）是否用 `rolldownOptions.output.codeSplitting` 手工分包（当前 gzip 预算余量充足） | 仅建议项，保持 `vite.config.ts` 不动；建议留待步骤 8 `T-048` 性能实测或用户提出优化诉求时再评估 | [todo.md](todo.md) |
| 候选诉求 | TODO-003 | 本机多版本 Node 下避免误用 `D:\.nodejs\pnpm.exe`（绑 Node 22.14）的统一启动/测试辅助脚本封装候选 | 当前已在 `README.md`/`dev-info.md` 以完整命令规避；是否封装 `scripts/` 脚本待用户决定（未建脚本任务） | [todo.md](todo.md) |

---

## 项目概览

| 项目名称 | Web2MD（HTML / 网页转 Markdown 对比工具） |
|---------|-----------|
| 项目拓扑 | 分离式（前端 TypeScript + 浏览器内 Turndown；后端 Python 轻量 API 负责 URL 抓取与本地网页文件解析） |
| 开始日期 | 2026-12-23（UTC+8） |
| 预计结束 | 待定（不预设无依据日历日期，按任务依赖顺序与阶段验收门控推进） |
| 交付基线 | 首轮开发中；当前已验收生效基线：PRD v0.7、技术架构 v1.2（`M1-3-r3`，2026-12-25 用户「验收通过 M1-3-r3」正式生效；非构建工具链子项承 `M1-3-r2` v1.1，历史记录保留）、`api-contract.md` v1.2（第 1～5 节与数据字典承 v1.1 原文、第 6 节随 `M1-5B-r2` 生效）与原型设计基线 `M1-5B-r2`、前端实现基线 5C（`M1-5C-r1`）、后端实现基线 5D（`M1-5D-r1`） |
| 最后更新 | 2026-12-26 03:12（UTC+8） |

## 里程碑概览

- [ ] **M1** Web2MD 核心转换与对比导出工具 — 候选版本：v1.0.0（步骤 3 当前基线 `M1-3-r3`（`v1.2`，含 Vite 8 构建工具链）已验收确认，历史基线 `M1-3-r2` 保留）；预计完成日期：待定

## 阶段推进概览

| 阶段/切片 | 名称 | 状态 | 验收状态 | 当前修订或依据 |
|----------|------|------|---------|----------------|
| 1-2 | PRD | 已完成 | 已通过 | [M1-1-2-r7](#m1-1-2-r7)（PRD v0.7 定稿冻结 L3 结论与快照保留）；按用户 `/goal` 新目标口径登记的 `CHG-20261226-01` 叠加修订（PRD `v0.8`）统一随步骤 7 [M1-7-r3](#m1-7-r3) 一并提交用户 L3 确认 |
| 3 | 技术架构 | 已完成 | 已通过 | [M1-3-r3](#m1-3-r3)（`v1.2` 已验收基线，结论与快照保留）与 [M1-3-r2](#m1-3-r2)；`CHG-20261226-01` 叠加修订（架构 `v1.3` 候选与 `ADR-006` 提议状态）统一随 [M1-7-r3](#m1-7-r3) 一并提交用户 L3 确认 |
| 4 | 任务拆解 | 已完成 | 已通过 | [M1-4-r2](#m1-4-r2)（2026-12-24 18:38 验收通过）；本轮仅升级既有依赖精确版本，任务总数 52、各任务范围、验收点与依赖图均不变，确认不受影响，保留原已通过结论 |
| 5A | 前端原型 | 已完成 | 已通过 | [M1-5A-r3](#m1-5a-r3)（2026-12-24 23:55 用户视觉验收通过：技术图纸/仪器面板方向美化，交互 76/76 两轮连续通过、对比度 22/22、16 项零溢出；唯一权威入口 `docs/prototype/index.md`，accepted-snapshot 与持久证据归档于 `docs/test/evidence/M1/M1-5A-r3/`）；5A 为纯静态 HTML/CSS/JS 原型，不经 Vite 构建，本轮前端构建工具链升级不影响其交付物与运行方式，保留原已通过结论 |
| 5B | 前端细化/契约 | 已完成 | 已通过 | [M1-5B-r2](#m1-5b-r2)（2026-12-25 10:18 用户明确原话「验收通过 5B」：`M1-5B-r1` 经复核失效后由 r2 修复 R-1～R-6 并验收通过；设计基线与契约 v1.2 第 6 节正式生效，验收快照 `docs/test/evidence/M1/M1-5B-r2/accepted-snapshot/`）；5B 原型同为不经 Vite 的纯静态资产，API 契约 v1.2 字段与交互规则本轮零改动，确认不受影响，保留原已通过结论 |
| 5C | 前端实现 | 已完成 | 已通过 | 当前生效修订 [M1-5C-r2](#m1-5c-r2)（2026-12-25 22:06:50（UTC+8）用户明确原话「验收通过 M1-5C-r2，并提交推送」：`Bug-002` 健康轮询修复后的 5C 修订正式 `已完成 + 已通过`，成为当前生效前端实现基线；21 个 5C 任务全部 `已完成`、累计 39/52，前端 tsc/eslint/Vitest 179/179 与 Chrome 无痕实测通过；不可变提交快照 `submission-snapshot/` 与验收生效快照 `docs/test/evidence/M1/M1-5C-r2/accepted-snapshot/` 均已归档并随本次指令本地提交推送；历史 [M1-5C-r1](#m1-5c-r1) 原已通过结论与快照原样保留） |
| 5D | 后端实现 | 已完成 | 已通过 | 当前生效修订 [M1-5D-r2](#m1-5d-r2)（2026-12-25 21:47:52（UTC+8）用户明确原话「验收通过 M1-5D-r2」：`Bug-001` 修复后的 5D 修订正式 `已完成 + 已通过`，成为当前生效后端实现基线；含标准启动入口 `python -m app` 监听 `W2M_HOST`/`W2M_PORT` 与按实际生效地址告警、12 个 5D 任务全部完成、后端 198/198 与 5 接口 + SPA 同源托管上线；不可变提交快照 `submission-snapshot/` 与验收生效快照 `docs/test/evidence/M1/M1-5D-r2/accepted-snapshot/` 均已归档。历史 [M1-5D-r1](#m1-5d-r1) 原已通过结论与快照原样保留） |
| 6 | 整合 | 已完成 | 已通过 | 当前生效整合实现基线 [M1-6-r2](#m1-6-r2)：于 2026-12-26 00:03:32（UTC+8）经用户明确原话「验收通过 M1-6-r2」L3 验收通过，转为 `已完成 + 已通过` 并归档验收生效快照 `accepted-snapshot/` 与 L3 核验报告（首提 [M1-6-r1](#m1-6-r1) 因 `Bug-004` 未通过的历史结论与原字节快照保留）。`T-040`/`T-041`/`T-042` 全部 `已完成`（任务池 **42/52**）。步骤 1-2、3、4、5A、5B、5C、5D 与步骤 6 全部 `已完成 + 已通过`，当前无待验收阶段；步骤 7～9 保持 `待启动 + 未提交`，未获启动授权 |
| 7 | 联调 | 待验收 | 待结论 | 首提 [M1-7-r1](#m1-7-r1) 历史 `已通过` 结论与快照保留；`M1-7-r2` 未获 L3 因 `/goal` 目标口径扩展失效（快照保留、口令作废）；当前修订候选 [M1-7-r3](#m1-7-r3) 于 2026-12-26 03:12（UTC+8）完成纯 SPA URL 渲染直转、格式层级一致性修复与全部重验后提交（`待验收 + 待结论`）：`T-043`/`T-044` 均 `已完成`（任务池恢复 **44/52**），并一并提请确认 `CHG-20261226-01`（PRD v0.8 / 架构 v1.3 / ADR-006） |
| 8 | 测试 | 待启动 | 未提交 | 步骤 7 提交后由返工期临时 `阻塞` 恢复 `待启动 + 未提交`（`T-045`～`T-050` 保持 `待开发` 未启动）；准入依赖步骤 7 最新修订 L3 通过且用户明确启动指令 |
| 9 | 部署 | 待启动 | 未提交 | 由临时 `阻塞` 恢复 `待启动 + 未提交`（`T-051`～`T-052` 保持 `待开发` 未启动）；准入依赖步骤 8 验收通过 |

## 阶段/切片验收记录

<a id="m1-7-r3"></a>
### M1-7-r3

- **里程碑/交付版本 / 技术阶段**：M1 / v1.0.0 / 步骤 7（系统联调目标修订记录——当前处于 `进行中 + 未提交` 联调期，尚未提交 L3；关联 `CHG-20261226-01` 与 [ADR-006](../tech/arch/ADR-006-SPA空壳本机浏览器渲染回退抓取.md)，历史首提 [M1-7-r1](#m1-7-r1) 已通过结论保留，前一未获验收候选 [M1-7-r2](#m1-7-r2) 已失效）
- **提交时间 / 范围**：2026-12-26 03:12（UTC+8） / 步骤 7 系统联调目标口径修订候选（`multi_agent: false`，单 Agent 串行）。范围依据用户 `/goal` 持续目标明确补充原话「如发现问题，请修复，直至所有典型链接的转化没有问题，即网页看到的主要内容与转化后的markdown内容要一致，格式层级也尽量一致」及点名的纯 CSR SPA 参考链接：① 后端 API-2 新增 SPA 空壳本机 Chrome CDP 渲染回退（`CHG-20261226-01`），使纯 SPA 链接仅粘贴 URL 也产出与页面可见主要内容一致的 HTML 交前端流水线；② 修复格式层级与渲染保真缺陷 `Bug-020`～`Bug-022`（连同前次 `Bug-007`～`Bug-019` 共 16 个典型实测缺陷全部 `已解决`）；③ 7 个 URL 直抓全内容场景（vLLM、微信、Runoob、OWID、MDN + 钉钉、ModelScope）+ 2 个真实 Chrome MHTML 导入场景共 **9 场景**在 `18080` 与 `5180` 双入口共 **18 次**真实 UI 提交/上传/导出/回读验证，并新增 `expectedHeadingLevels`、`orderedSectionAnchors`、Monaco 完整模型行数、表格首尾 `<br>`、渲染正文无字面 `**` 与非代码文本保留率断言；④ 回退安全边界单测与真实本地 Chrome 集成测试、全量前后端门控、T-043 8/8 与契约 79/79 隔离回归。步骤 8 不启动，Git `add`/`commit`/`push` 未执行。
- **基线与验收材料**：
  - 历史基线与快照完整性：步骤 1-2（`M1-1-2-r7` PRD v0.7 快照内文件 SHA256 保持 `5d0668b3…0480`）、3（`M1-3-r2`/`M1-3-r3`）、5D（`M1-5D-r2`）、6（`M1-6-r2`）与步骤 7 首提 `M1-7-r1` 的已通过结论及快照目录**零字节改动**；`M1-7-r2/submission-snapshot/` 71 个镜像文件与自身 `manifest.json` 哈希逐一比对 **0 差异、文件集合完全相等**（不可变保留）。
  - 上游候选修订（统一随本条记录 L3 一并确认，L3 前保持候选状态）：[功能变更.md](../tech/功能变更.md) `CHG-20261226-01`（已确认采纳，验证证据已回填）、[ADR-006](../tech/arch/ADR-006-SPA空壳本机浏览器渲染回退抓取.md)（`提议`）、`prd.md`（`v0.8` 候选修订，v0.7 历史快照保留）、`tech-arch.md`（`v1.3` 候选，含 `w2mInlineCode`/`w2mStrong` 与 `w2mCell` 规则说明同步）、`api-contract.md`（`v1.2` 字段、错误码与 9 码 `WarningItem` 枚举零变化，仅 5.3 用途/字段说明/`LIKELY_SPA_SHELL` 触发条件与 15s 共享预算行为口径细化）、`project-rules.md` 后端约束措辞。接口请求/响应字段、zod schema 与 `WarningCode` 9 码未改。
  - 生产运行代码改动（相对 Git `HEAD b3f31fb` 累计 17 个文件 = 12 前端 + 4 后端 Python + 1 后端 CDP 脚本）：前端 12 个（M1-7-r2 的 10 个：`step5Denoise.ts`、`step3CodeFold.ts`、`step2Sanitize.ts`、`step7Normalize.ts`、`step4Scope.ts`、`pipelineMeta.ts`、`sourceMeta.ts`、`sessionReducer.ts`、`FileInputPanel.tsx` 与 `textRules.ts`（亦含 Bug-021/022 新增规则），M1-7-r3 新增/追加 `tableRules.ts`（`Bug-020`）、`factory.ts`（注册 `w2mInlineCode`/`w2mStrong`）、`textRules.ts`（`Bug-021`/`Bug-022`））；后端 4 个 Python 文件：`file_parse_service.py`（`Bug-016` 单遍扫描）、`fetch_service.py`（SPA 空壳回退编排与预算/结果校验/告警组装）、`core/constants.py`（回退预算与并发常量）、新增 `services/browser_render_service.py`（Chrome/Node 探测、并发 ≤2、stdin 传参、超时/取消无 await 同步杀进程树与删临时目录、stderr 脱敏诊断）；新增运行辅助脚本 `server/scripts/chrome_cdp_render.mjs`（Node 内置模块 CDP 客户端、`net.BlockList` 逐请求拦截、稳定轮询与懒加载、Monaco 模型物化）。
  - 测试与验证脚本：新增后端 `server/tests/conftest.py`（单测默认关闭回退）、`test_browser_render_fallback.py`（16 用例，含 2 项真实 Chrome 集成测试），修改 `web/src/core/turndown/factory.test.ts`（+`Bug-020` 1 用例）、新增 `web/src/core/turndown/bug021InlineAndCjkBold.test.ts`（3 用例），保留前次 `realSiteRegression.test.ts` 与 `bug015And18WarningFileUi.test.tsx`；E2E 与基准脚本 `tests/e2e/typicalSpaRenderedBaseline.cjs`（独立 Chrome 原页 Monaco 模型与字号基准）、`buildTypicalAnnotations.cjs`（7 URL 全内容 + 2 MHTML 标注与层级/顺序期望，标注 SHA-256 `59ab8292…56e5939e4`）、`typicalRealSitesVerify.cjs`（支持 `W2M_TYPICAL_EVIDENCE_DIR` 隔离输出，默认 `M1-7-r3`）与 `tests/fixtures/typical-real-sites/annotations.json`。
  - 不可变提交快照：`docs/test/evidence/M1/M1-7-r3/submission-snapshot/` 与哈希清单 [manifest.json](../test/evidence/M1/M1-7-r3/submission-snapshot/manifest.json)，三方一致性核验 [submission-snapshot-verification.json](../test/evidence/M1/M1-7-r3/submission-snapshot-verification.json) 与构建脚本 `docs/test/evidence/M1/M1-7-r3/scripts/build_submission_snapshot.py`。
- **验证证据**：
  - **测试先行失败 → 同目标转绿（未放宽验收目标，测试侧勘误如实留痕）**：
    - SPA 渲染回退能力：后端新测试未实现前 [bug-spa-render-repro-fail.log](../test/evidence/M1/M1-7-r3/logs/bug-spa-render-repro-fail.log)（`ImportError: cannot import name 'browser_render_service'`，exit 2）；E2E 未改旧后端在 18080 跑新全内容断言 [typical-real-sites-pre-r3-baseline.json](../test/evidence/M1/M1-7-r3/typical-real-sites-pre-r3-baseline.json)（**0/3 通过、allPassed=false**，钉钉/ModelScope URL 在文本/标题/代码/层级/顺序/预览/告警等 15 项内容断言失败，微信新格式检查亦失败）→ 实现后 [bug-spa-render-new-tests-pass.log](../test/evidence/M1/M1-7-r3/logs/bug-spa-render-new-tests-pass.log)（22/22 通过，含既有 fetch 测试；期间测试脚本 `node -e` 下 `process.argv[1]` 误判直接执行致多读 stdin，改为显式 `--run-render` 参数区分入口，产品采集与断言未变）。实现首轮 E2E [post-spa-render-r1-e2e.log](../test/evidence/M1/M1-7-r3/logs/post-spa-render-r1-e2e.log) 15/18（`18080` 未重建 dist 致微信首尾 `<br>` 未生效、钉钉 FAQ 因 `Bug-021` 差 1 片段）→ 定位修复后终验全过。
    - 格式一致性 `Bug-020`/`Bug-021`/`Bug-022`：分别记录于 [bug-record.md](../debug/bug-record.md) 与 [bug-index.md](../debug/bug-index.md)（状态均 `已解决`）。`Bug-020` [bug020-table-cell-br-fail.log](../test/evidence/M1/M1-7-r3/logs/bug020-table-cell-br-fail.log)（`<section>` 包裹单元格首尾出现 `<br>`）→ [bug020-table-cell-br-pass.log](../test/evidence/M1/M1-7-r3/logs/bug020-table-cell-br-pass.log)；`Bug-021`/`Bug-022` [bug021-022-repro-fail.log](../test/evidence/M1/M1-7-r3/logs/bug021-022-repro-fail.log)（3 例 2 红 1 绿，普通粗体负向保护通过）与 [bug021-022-e2e-fail.log](../test/evidence/M1/M1-7-r3/logs/bug021-022-e2e-fail.log)（MDN 失败 `noLiteralDoubleAsterisksInRenderedProse`）→ [bug021-022-repro-pass.log](../test/evidence/M1/M1-7-r3/logs/bug021-022-repro-pass.log)。测试断言与夹具勘误（`Bug-021` 裸子串 `` `** `` 误伤合法闭合反引号紧邻 `**和**`，改为断言渲染 DOM 文本与 `<code>` 文本无 `**`；新测试文件补 `// @vitest-environment jsdom`）均在记录中如实注明，业务验收检查只增不减。
  - **典型真实链接双入口终验 18/18（最终标签 `final`）**：报告 [typical-real-sites-final.json](../test/evidence/M1/M1-7-r3/typical-real-sites-final.json)（`allPassed=true`，`18080` 9/9 与 `5180` 9/9）与日志 [final-real-sites-e2e.log](../test/evidence/M1/M1-7-r3/logs/final-real-sites-e2e.log)。9 个场景在 `18080` 的检查通过率分别为：vLLM 30/30、微信 32/32、Runoob 29/29、OWID 27/27、MDN 31/31、钉钉 URL 31/31、钉钉 MHTML 28/28、ModelScope URL 31/31、ModelScope MHTML 27/27（`5180` 亦 9/9 全过）。全部样本核心标注召回 **100%**、非预期重复块 **0**、H1 唯一且匹配标注（vLLM `Hy4.1-Flash`、微信长标题、Runoob `CSS Float(浮动)`、OWID `Energy`、MDN `HTML 中的图片`、钉钉长标题、ModelScope `快速开始`）、`expectedHeadingLevels` 与 `orderedSectionAnchors` **100% 通过**；纯 SPA 两条 URL 直抓均无 `LIKELY_SPA_SHELL`/`SMART_FALLBACK`/`SELECTION_EMPTY` 警告（仅有非正文白名单外 iframe 移除提示——钉钉为跨域存储辅助帧与「钉钉开发助手」AI 问答挂件 iframe，符合契约提示规则）；全程 iframe 零 `allow-scripts`、零页面 JS 异常、导出 `.md` 无 BOM 纯 LF 且与界面逐字一致。
  - **渲染预览人工与 DOM 对照（「用户看到的 Markdown 预览」直接核验）**：在真实 UI 点击右栏「渲染预览」并截图，指标记录于 [render-preview-visual-check.json](../test/evidence/M1/M1-7-r3/render-preview-visual-check.json)（微信渲染表格 11 张、`edgeBrCount=0`、正文无字面 `**`；MDN `备注：` 为真 `<strong>`（`hasNoteStrong=true`）、正文无字面 `**`）与 [code-pair-preview-check.json](../test/evidence/M1/M1-7-r3/code-pair-preview-check.json)（钉钉左预览与右渲染预览均为 3 个 `<pre>`，第 2 段两边均 **29 行**且首尾行一致；ModelScope 两边均 15 个 `<pre>`、对应代码块逐字一致）；人工目视核对 `screenshots/preview-check-dingtalk-code-pair.png`、`preview-check-modelscope-code-pair.png`、`preview-check-wechat-table.png` 与 `preview-check-mdn-note.png`，确认代码、表格、加粗与标题层级与原页一致（PNG 按 `.gitignore` 规则本地保留）。
  - **全量质量门控与既有回归（同一最终候选）**：前端 `tsc`（`logs/r3-web-tsc.log`）、`eslint`（`logs/r3-web-eslint.log`）、`vitest` **214/214（31 文件）**（`logs/r3-web-vitest-full.log`）、`build`（`logs/r3-web-build.log`）均 exit 0，`web/dist` 已最新构建并由 `18080` 托管；后端 `ruff`（`logs/r3-backend-ruff.log`）、`mypy` strict（`logs/r3-backend-mypy.log`）、`pytest` **217/217**（`logs/r3-backend-pytest.log`）均 exit 0；既有 T-043 跨模块主链路隔离回归 **8/8 组**（[t043-main-link-report.json](../test/evidence/M1/M1-7-r3/t043-regression/t043-main-link-report.json)）与全接口契约 `18080` 40/40 + `5180` 39/39 = **79/79**（[api-contract-regression-report.json](../test/evidence/M1/M1-7-r3/contract-regression/api-contract-regression-report.json)）均 exit 0。终测后系统内测试用 Chrome（`w2m-chrome-render-*`/`w2m-s6-incog`）残留进程 **0**，`5180` 与 `18080` 保持在线健康；`pyproject.toml`/`uv.lock`/`package.json`/锁文件/`.env.example` 零改动。官方 4 项只读检查在快照构建后实跑（结果记录于 `logs/official-checks.log`，三方一致性另见上方 `submission-snapshot-verification.json`）。
- **任务核对**：`T-043` 按 `已完成 → 开发中 → 已完成` 完成本轮补充目标联调重验，`T-044` 保持 `已完成`（`T-044` 覆盖的 `SELECTION_EMPTY` 不空报与 `switch-to-file` 恢复规则由单测与 T-043 回归共同确认未回退），累计任务池恢复 **44/52 已完成**；步骤 7 转为 `待验收 + 待结论` 提交 `M1-7-r3`，下游步骤 8～9 恢复 `待启动 + 未提交`（`T-045`～`T-052` 仍 `待开发` 未启动）。
- **剩余风险与未验证项**：
  1. **L3 复验与上游候选确认待结论**：本条只代表 Agent L1/L2 完成，未获您明确通过前步骤 7 保持 `待验收 + 待结论`；PRD `v0.8`、架构 `v1.3` 与 `ADR-006`（`提议`）亦在收到本条 L3 通过后才转正式生效（`M1-7-r1` 历史已通过结论与全部历史快照保留）。
  2. **本机渲染依赖与耗时边界**：SPA 渲染回退依赖本机已安装 Chrome 与 Node ≥22（默认自动探测；可通过 `W2M_BROWSER_RENDER_FALLBACK=0` 关闭，`CHROME_PATH`/`W2M_NODE_PATH` 指定路径）；纯静态页面零额外开销，纯 SPA URL 后端 API 总耗时约 **6.5～7.8s**（单次 ≤15s 总预算，回退失败退回静态告警与一键文件导入）。一次性无头上下文**不携带用户 Cookie/登录态**，需要登录鉴权或复杂人机验证的 SPA 页面仍需浏览器另存文件导入。
  3. **浏览器 SSRF 残余理论窗口与非正文嵌入**：Node CDP 请求前 DNS/IP 拦截与 Chrome 内核建连时的二次 DNS 解析之间存在理论快速切换窗口（已在 ADR-006 如实记录；由前置固定 IP 静态链路与默认禁内网/恒拒链路本地缓解，彻底消除需独立受控出站代理，未夸大当前防护）。页内白名单外 iframe（如钉钉 AI 助手、MDN 嵌入的外域 frame）按既定契约移除并在警告区明示「嵌入内容未进入正文」，不静默混入也不冒充已转。
  4. **既有非阻断事项与未执行范围**：vLLM Frontmatter `title` 仍按 `api-contract` `article.title` 优先取 `Flash - vLLM Ascend (中文)`（正文 H1 准确，契约优先级未改）；OWID 卡片链接分区标题可在「全文去噪」本地找回（`smart` 保留主叙事，零重抓已验证）。步骤 8 全量 71 场景、性能/压测与专项安全测试（含 SSRF/浏览器渲染专项渗透矩阵）未执行；本轮全部改动在工作区未提交 Git。
- **请用户判断**（仅 L3 业务与体验接受判断）：
  1. **可直接打开双入口试用**：`http://127.0.0.1:18080`（推荐：标准单进程后端 + 最新构建产物）与 `http://127.0.0.1:5180`（Vite dev）。建议重点粘贴测试：① 钉钉 `https://open.dingtalk.com/document/development/group-assistant-sends-a-message`（仅粘贴 URL 无需另存，等约 7～10s 即直接出正文，切换右栏「渲染预览」对比左侧原页，代码块为完整 `java` 代码）；② ModelScope `https://modelscope.cn/docs/intro/quickstart`（仅粘贴 URL 直接出全文与 15 段代码，`快速开始`/`环境安装` 层级清晰）；③ MDN 图片教程链接（首段导语在、`备注：` 为真加粗不显示字面 `**`）；④ 微信链接（11 张表单元格紧凑无多余空行、代码逐行）；⑤ 也可复看 vLLM、Runoob CSS Float 与 OWID Energy。
  2. **验收结论回复方式**：若认可，请明确回复 **「验收通过 M1-7-r3」** 或 **「验收通过步骤 7」**——本条 L3 同时视为确认 `CHG-20261226-01`、PRD v0.8、技术架构 v1.3 与 ADR-006 正式生效；如有不符请指出具体链接与现象，将继续修复重验。通过后步骤 7 转 `已完成 + 已通过` 并归档 `accepted-snapshot/`（步骤 8 启动与 Git 提交/推送均须您另行明确授权）。
- **结论 / 用户反馈 / 通过时间**：待结论 / 无 / 无
- **提交事件**：2026-12-26 03:12（UTC+8）在完成 `CHG-20261226-01` SPA 渲染回退与 `Bug-020`～`Bug-022` 测试先行闭环、终标签 `final` 双入口典型链接 E2E **18/18**、标题层级与顺序断言全过、渲染预览人工与 DOM 并排核对一致、T-043 **8/8**、契约 **79/79**、前端 Vitest **214/214** 与后端 pytest **217/217** 全绿后，生成独立不可变 `M1-7-r3` 提交快照并完成三方 SHA-256 核验，将步骤 7 由 `进行中 + 未提交` 转为 `待验收 + 待结论` 提交 `M1-7-r3` 等待用户 L3；`M1-7-r2` 快照与历史已通过快照原字节保留，不代签 L3、不启动步骤 8、不执行 Git 提交推送。

<a id="m1-7-r2"></a>
### M1-7-r2

- **里程碑/交付版本 / 技术阶段**：M1 / v1.0.0 / 步骤 7（系统联调修订候选——针对用户 `/goal` 典型真实网页链接补充实测与缺陷修复指令，覆盖 `T-043` 补充真实网页场景、文件导入兜底与 `T-044` 相关告警/排除/恢复单测回归；首提记录 [M1-7-r1](#m1-7-r1)）
- **提交时间 / 范围**：2026-12-26 02:22:24（UTC+8） / 步骤 7 `T-043` 典型真实网页链接补充联调与缺陷修复范围（`multi_agent: false`，单 Agent 串行推进）。范围包括：用户给定 4 条链接（粘连首行拆分为 vLLM Ascend `HY4.1-Flash` 与微信文章两条）+ 补充典型图文同排（菜鸟 CSS Float）、图表页面（OWID Energy）、图文教程（MDN HTML 图片）共 **7 个真实 URL、9 个场景**在 `18080` 同源构建与 `5180` Vite dev 双入口真实 UI 操作联调（URL 真实抓取、SPA 警告一键切文件页、真实 Chrome 快照 `.mhtml` 上传、三档内容模式本地重算、左预览可见性、三段漏斗、告警、导出 `.md` 独立解析与磁盘逐字回读）；实测发现的 `Bug-007`～`Bug-019` 13 个纯实现缺陷测试先行最小修复；既有 T-043 主链路 8 组回归与全 5 接口契约 79 项回归。冻结 PRD、`api-contract.md`、技术架构、包清单与锁文件零改动，未引入后端 Playwright/Chromium 或任何新依赖。
- **基线与验收材料**：
  - 前置已通过基线保留：步骤 1-2、3（`M1-3-r3`）、4、5A、5B、5C（`M1-5C-r2`）、5D（`M1-5D-r2`）、6（`M1-6-r2`）与步骤 7 首提 [M1-7-r1](#m1-7-r1) 历史 L3 结论均保留原样，`M1-7-r1` 的 `submission-snapshot/`、`accepted-snapshot/` 与根目录报告原字节未动。
  - 最小修改生产代码（11 个文件：10 个前端 + 1 个后端）：前端 `web/src/core/pipeline/step5Denoise.ts`（`Bug-007`）、`step3CodeFold.ts`（`Bug-008`/`009`/`010`）、`step2Sanitize.ts`（`Bug-011`/`019`）、`step7Normalize.ts`（`Bug-012`/`019`）、`step4Scope.ts`（`Bug-013`/`014`）、`pipelineMeta.ts`（`Bug-015`）、`web/src/core/metadata/sourceMeta.ts`（`Bug-017`）、`web/src/core/turndown/rules/textRules.ts`（`Bug-019`）、`web/src/state/sessionReducer.ts`（`Bug-015`）、`web/src/components/input/FileInputPanel.tsx`（`Bug-018`）；后端 `server/app/services/file_parse_service.py`（`Bug-016` 单遍扫描与唯一值预映射）。
  - 测试与证据脚本：新增单测 `web/src/core/pipeline/realSiteRegression.test.ts`（14 用例）与 `web/src/components/feedback/bug015And18WarningFileUi.test.tsx`（2 用例）、后端 `server/tests/test_mhtml_resource_scan.py`（1 用例）；新增 `tests/e2e/realSiteBaseline.cjs`、`tests/e2e/buildTypicalAnnotations.cjs`、`tests/e2e/typicalRealSitesVerify.cjs` 与标注夹具 `tests/fixtures/typical-real-sites/annotations.json`。先标注后实测：标注从独立静态 HTTP 响应与 Python `email` 标准库解析的 Chrome `Page.captureSnapshot` MHTML 主 HTML 部件生成，不用被测输出反推标注。
  - 不可变提交快照：`docs/test/evidence/M1/M1-7-r2/submission-snapshot/`（镜像代码、测试、脚本、进度/STEP/dev-info/Bug 记录/测试导航、报告与日志）及哈希清单 [manifest.json](../test/evidence/M1/M1-7-r2/submission-snapshot/manifest.json)，三方 SHA-256 一致性核验 [submission-snapshot-verification.json](../test/evidence/M1/M1-7-r2/submission-snapshot-verification.json) 与构建脚本 `docs/test/evidence/M1/M1-7-r2/scripts/build_submission_snapshot.py`。
- **验证证据**：
  - **测试先行失败→同断言转绿（断言未放宽）**：首轮 Vitest 未修复日志 [bug007-015-017-018-web-repro-fail.log](../test/evidence/M1/M1-7-r2/logs/bug007-015-017-018-web-repro-fail.log)（14 项中 **13 项失败** exit 1，仅原有 `<pre>` 显式换行负向保护通过）→ 修复后同断言转绿；`Bug-016` [bug016-mhtml-repro-fail.log](../test/evidence/M1/M1-7-r2/logs/bug016-mhtml-repro-fail.log)（`feed` 重复全量解析 49 次失败）→ 修复后转绿；`Bug-013`/`Bug-014` 首轮部分方案在真实网页不足后追加同根因强化测试第二轮先红（[bug013-014-round2-repro-fail.log](../test/evidence/M1/M1-7-r2/logs/bug013-014-round2-repro-fail.log)）后绿（[bug013-014-round2-repro-pass.log](../test/evidence/M1/M1-7-r2/logs/bug013-014-round2-repro-pass.log)）；`Bug-019` 单独先红（[bug019-repro-fail.log](../test/evidence/M1/M1-7-r2/logs/bug019-repro-fail.log)）后绿（[bug019-repro-pass.log](../test/evidence/M1/M1-7-r2/logs/bug019-repro-pass.log)）。测试过程中两处测试侧勘误如实留痕（pytest 夹具 `set_content` 清除 `Content-*` 头改在之后设头；E2E 空链接正则漏排 `!` 误匹配 `![](url)` 改为 `/(?<!!)\[\]\(/`），均未改动产品验收断言。
  - **典型真实链接双入口终验 18/18 通过**：报告 [typical-real-sites-final.json](../test/evidence/M1/M1-7-r2/typical-real-sites-final.json)（`allPassed=true`，`18080` 9/9 与 `5180` 9/9）与运行日志 [final-real-sites-e2e.log](../test/evidence/M1/M1-7-r2/logs/final-real-sites-e2e.log)——① 5 条 URL 直抓样本输入源标注项召回 **100%**、非预期重复块 **0**、H1 全部唯一且匹配标注（vLLM `Hy4.1-Flash`、微信长标题、Runoob `CSS Float(浮动)`、OWID `Energy`、MDN `HTML 中的图片`），表格 vLLM 8/8、微信 11/11、Runoob 与 MDN 表矩形无误列，微信 bash 逐行分行、MDN 17 个 `html` 语言代码块无孤立语言行、Runoob 4 张浮动图与 MDN 5 图与 OWID 22 张图表图片绝对化正确且无回环地址污染、无空链接 `[]()` 与标题 `**`/`¶` 残迹；② OWID `全文去噪` 切换找回卡片分区标题且后端抓取请求数前后均为 **1**（零重抓）；③ 钉钉与 ModelScope URL 均准确给出 `LIKELY_SPA_SHELL` 和「改用网页文件导入」按钮、零误报 `SELECTION_EMPTY`、点击后切文件页并展开另存指引；④ 两者的真实 Chrome MHTML 经 UI 导入后 DOM 实际包含的正文/标题/代码 100% 保留（钉钉 3 段 Java 输出 `java` 围栏、ModelScope 15 个代码块完整）；全程 `pageErrors` 为空、iframe 无 `allow-scripts`。关键截图已人工目视核对并抽查导出代码块文本（vLLM 左预览已无巨型图标）。
  - **MHTML 性能根因修复与语义等价性**：离线 `_parse_mhtml_branch` 在真实 ModelScope 5.72MB MHTML（856 资源）上由修复前 **123.30s**（[mhtml-branch-baseline-123s.log](../test/evidence/M1/M1-7-r2/logs/mhtml-branch-baseline-123s.log)）降至 **6.216s**；真实 HTTP `POST /api/v1/files/parse` 实测 **200、5.455s**（证明后端热重载已生效）；与原朴素参考算法逐资源比对 `refs` 与 `resolved_url` **856/856 完全一致、0 差异**，报告 [mhtml-branch-after-fix.json](../test/evidence/M1/M1-7-r2/mhtml-branch-after-fix.json)。
  - **全量质量门控与既有主链路/契约回归（同一最终候选）**：前端 `tsc`（[final-web-tsc.log](../test/evidence/M1/M1-7-r2/logs/final-web-tsc.log)）、`eslint`（[final-web-eslint.log](../test/evidence/M1/M1-7-r2/logs/final-web-eslint.log)）、`vitest` **210/210（30 文件）**（[final-web-vitest.log](../test/evidence/M1/M1-7-r2/logs/final-web-vitest.log)）、`build`（[final-web-build.log](../test/evidence/M1/M1-7-r2/logs/final-web-build.log)）均 exit 0，最新 `web/dist` 已由 `18080` 同源托管；后端 `ruff`（[final-backend-ruff.log](../test/evidence/M1/M1-7-r2/logs/final-backend-ruff.log)）、`mypy` strict（[final-backend-mypy.log](../test/evidence/M1/M1-7-r2/logs/final-backend-mypy.log)）、`pytest` **201/201**（[final-backend-pytest.log](../test/evidence/M1/M1-7-r2/logs/final-backend-pytest.log)）均 exit 0；既有 T-043 跨模块主链路联调回归 **8/8 组**（[t043-main-link-report.json](../test/evidence/M1/M1-7-r2/t043-regression/t043-main-link-report.json)，经 `S7_EVIDENCE_DIR` 隔离输出）；全接口契约回归 `18080` **40/40** + `5180` **39/39** 合计 **79/79**（[api-contract-regression-report.json](../test/evidence/M1/M1-7-r2/contract-regression/api-contract-regression-report.json)，经 `S6_EVIDENCE_DIR` 隔离输出）。
  - **浏览器隔离与官方检查**：全部测试浏览器均用独立临时 `user-data-dir`、`--disable-extensions` 与 CDP `Target.createBrowserContext({ disposeOnDetach: true })` 无痕隔离上下文，测后销毁进程树与临时目录，不触碰用户日常浏览器；`5180`/`18080` 保持在线健康。官方只读检查（`check_project_docs.py --strict`、`--strict --verify-snapshots`、`check_project_info.py`、`check_local_secrets.py`）在快照构建后实跑，记录见 [official-checks.log](../test/evidence/M1/M1-7-r2/logs/official-checks.log)。
- **任务核对**：`T-043` 按 `已完成 → 开发中 → 已完成` 完成补充重验并恢复 `已完成`，`T-044` 保持 `已完成`，累计任务池恢复 **44/52 已完成**；步骤 7 阶段转为 `待验收 + 待结论` 提交 `M1-7-r2`，下游步骤 8～9 由修复期临时 `阻塞` 恢复 `待启动 + 未提交`（`T-045`～`T-052` 仍 `待开发` 未启动）。
- **剩余风险与未验证项**：
  1. **L3 复验待结论**：当前完成的是 Agent L1 技术验收与 L2 功能验收，不代表用户 L3 通过；在您明确给出通过结论前步骤 7 保持 `待验收 + 待结论`，历史 `M1-7-r1` 结论与快照原样保留。
  2. **纯 CSR SPA 的 URL 直抓边界（冻结 PRD 非目标）**：钉钉 API 与 ModelScope 快速开始经独立静态 GET 证实为纯客户端渲染（返回空壳，去脚本可见文本仅约 31 字与 4 字；ModelScope 虽有 `<link rel="alternate" type="text/markdown">` 声明，但 P0-1 冻结契约对非 HTML Content-Type 返回 `NON_HTML_RESPONSE`）。按 PRD 2.1「P0 内置 Playwright/Chromium 无头浏览器抓取 SPA」为非目标（列 P1）及 P0-1 空壳告警规则，URL 模式现准确告警并提供一键文件导入，经浏览器另存 MHTML 导入已完整转换。若希望只输入这两个纯 SPA URL 不经另存就直接转出全文，属于扩大已确认范围/变更冻结非目标或契约（如无头渲染开关，或支持跟随声明的 `text/markdown` 资源），须您另行明确授权后按变更流程评估，本轮未擅自实施。
  3. **外部渲染 DOM 固有限制与上游库冻结行为**：Monaco 采用视口虚拟化，未渲染进 DOM 的行在浏览器保存的 HTML 中本身不存在（钉钉第二段 29 行代码模型在快照 DOM 中为前 21 行），本轮保证输入 HTML 中存在的代码行 100% 无损转换，未从 JS 内存伪造输入；OWID 为含卡片链接区的主题门户，`smart` 保留主叙事与图表，`全文去噪` 可本地找回卡片分区标题（均已验证）。vLLM Frontmatter `title` 按 `api-contract` 冻结优先级（`article.title` 优先）取 Readability 清洗值 `Flash - vLLM Ascend (中文)`（`<title>` 原文为 `Hy4.1-Flash - ...`，正文 H1 准确为 `Hy4.1-Flash`），属冻结优先级内的上游库标题裁剪特性，未改契约；Runoob 示例区保留可见「尝试一下」链接与 1 枚教程小图标（非隐藏/悬浮噪声）；微信代码中的弯引号为源文原样字符。
  4. **步骤 8/9 与 Git 边界**：步骤 8 全量 71 场景、性能/容量/压测与专项安全测试、正式 `test-plan.md`/`test-cases.md` 均未执行；本轮改动全部留在工作区，**未执行 Git `add`/`commit`/`push`**（`HEAD` 与 `origin/main` 均为 `b3f31fb`）。
- **请用户判断**（仅 L3 业务与体验接受判断）：
  1. **可直接打开双入口试用**（均已加载本轮全部修复）：`http://127.0.0.1:18080`（同源最新构建产物，推荐先看此入口）与 `http://127.0.0.1:5180`（Vite dev HMR）。建议重点复核：① 粘贴 vLLM 链接 `https://docs.vllm.ai/projects/ascend/zh-cn/latest/tutorials/models/HY4.1-Flash.html` 看左预览正文（不再有顶部巨大黑图标）、标题无 `¶`、8 张表与 21 段代码完整；② 粘贴微信链接 `https://mp.weixin.qq.com/s/Y2Yy3NM16FfT-Edqi_SI1w` 看正文与代码逐行展示；③ 粘贴钉钉 `https://open.dingtalk.com/document/development/group-assistant-sends-a-message` 或 ModelScope `https://modelscope.cn/docs/intro/quickstart` 看琥珀色 SPA 警告上的「改用网页文件导入」按钮（点击直达文件页并展开另存指引），再用浏览器 Ctrl+S 存成 `.mhtml` 导入看正文与代码块完整恢复（约 5～6s 解析完成）；④ 也可直接试用菜鸟 CSS Float、OWID Energy、MDN 图片教程链接。
  2. **验收结论回复方式**：若认可本轮步骤 7 修订成果，请明确回复 **「验收通过 M1-7-r2」** 或 **「验收通过步骤 7」**；如有不符预期请描述具体链接与现象。通过后步骤 7 转为 `已完成 + 已通过`、归档 `accepted-snapshot/` 并同步生效基线（步骤 8 启动与 Git 提交/推送均需您另行明确授权，本次均不自动执行）。
- **结论 / 用户反馈 / 通过时间**：待结论 / 无 / 无
- **提交事件**：2026-12-26 02:22:24（UTC+8）在 `T-043` 恢复 `已完成`、13 个典型实测 Bug 测试先行闭环、典型链接双入口 18/18、T-043 回归 8/8、契约 79/79、全量前后端质量门控全绿后，生成独立不可变 `submission-snapshot/` 与 `manifest.json` 并完成三方 SHA-256 核验，将步骤 7 由修复期 `进行中 + 未提交` 转为 `待验收 + 待结论` 提交 `M1-7-r2` 等待用户 L3 复验；不代签 L3、不启动步骤 8、不执行 Git 提交推送。关联首提 [M1-7-r1](#m1-7-r1)（历史 `已通过` 记录与快照保留）。
- **待验收提交失效回退注记（2026-12-26 02:33 UTC+8）**：`M1-7-r2` 尚未获用户 L3 结论；用户在持续目标 `/goal` 续接中进一步明确「即网页看到的主要内容与转化后的markdown内容要一致，格式层级也尽量一致」，点名纯 SPA 钉钉与 ModelScope 参考链接仅给静态空壳告警不满足该口径，且原「不改 PRD/契约、不引入无头渲染」边界被用户目标授权修订（`CHG-20261226-01`）。按 `22-stage-gates.md`「待验收提交失效」将步骤 7 退回 `进行中 + 未提交`、`T-043` 退回 `开发中`，本条「请用户判断」及「验收通过 M1-7-r2」口令**作废**；`docs/test/evidence/M1/M1-7-r2/submission-snapshot/` 与 `manifest.json` **保持原字节不可变**（其镜像源文件此后继续演进属正常后续提交行为，三方一致性由快照内镜像自洽核验）。后续以修订记录 [M1-7-r3](#m1-7-r3) 提交验收。

<a id="m1-7-r1"></a>
### M1-7-r1

- **里程碑/交付版本 / 技术阶段**：M1 / v1.0.0 / 步骤 7（系统联调——整阶段首次提交验收，覆盖 `T-043`、`T-044` 全部 2 个任务）
- **提交时间 / 范围**：2026-12-26 01:06:30（UTC+8） / 步骤 7 跨模块系统联调整阶段范围（`multi_agent: false`，单 Agent 串行先 `T-043` 后 `T-044`）。范围包括：跨模块主链路真实 Chrome 隔离上下文联调（URL→去噪三档→三段漏斗→导出 `.md`、开发代理 `5180` 与同源交付 `18080` 双形态、可控文章与公开技术文章 URL、`SMART_FALLBACK` 回退与多栏找回及 `view-original` 动作、点选正文锁定/点选排除/三色标记/撤销/chip/红标恢复/全部重置保留手输 CSS/`Esc` 退出清理与恢复 `onlyInScope`、图片本地取消重试与 403 明细/失败重试、离线 ZIP 与单 HTML 断网可用性、403/登录墙快捷跳转文件导入并复用点选与导出）；异常降级与恢复联调（后端真实停启下离线粘贴 HTML 转换导出 `.md`/单 HTML、零外网内置示例、重启重新检测绿点与 URL 恢复、旧 `resourceId` 404 探活提示与重新导入恢复、慢请求取消与 loading 防重、A/B 迟到响应竞态守卫、10 次快速调参防抖、TTL 缓存失效导出自动重下与在线回退零死链且手改不变、外部 CSS 拒连与挂起降级、防盗链 403/不安全 SVG、>5MB `LARGE_HTML_PERFORMANCE`、`[[[` 非法 CSS 与 `SELECTION_EMPTY` 恢复、`localStorage` 无正文污染与后端日志敏感 query 零泄露）；联调中发现的纯实现缺陷 `Bug-005` 与 `Bug-006` 修复及防退化单测。
- **基线与验收材料**：
  - [prd.md](../prd/prd.md)（PRD v0.7 冻结）、[api-contract.md](../tech/api-contract.md) `v1.2`、[tech-arch.md](../tech/tech-arch.md) `v1.2`、前端/后端依赖清单与锁文件：**零改动**。步骤 1-2～6 已验收结论及全部历史 `submission-snapshot`/`accepted-snapshot` 目录原字节未动。
  - [STEP-7.md](tasks/M1/STEP-7.md)（`T-043` 4 行与 `T-044` 4 行必验表全部回填实际结果与判定，`待验证线索` 与文末「阶段完成结果」均已同步）、[dev-info.md](../info/dev/dev-info.md)（同步候选 `M1-7-r1` 状态、检出哈希 `491221b` 与测试规模）、[README.md 测试导航](../test/README.md)、[bug-record.md](../debug/bug-record.md)、[bug-index.md](../debug/bug-index.md) 与新建 [bug-taxonomy.md](../debug/bug-taxonomy.md)（`Bug-005`、`Bug-006` 完整 L1/L2/L3 记录，状态均 `已解决`）。
  - 本轮代码与测试资产：生产代码仅最小修改 `web/src/core/pipeline/step6Exclude.ts`、`web/src/core/pipeline/step4Scope.ts`（`Bug-005`）与 `web/src/App.tsx`（`Bug-006`），并已构建最新 `web/dist` 供 `18080` 同源托管；新增防退化测试 `web/src/core/pipeline/bug005SmartExclude.test.ts`（5 用例）与 `web/src/views/bug006AppPointSync.test.tsx`（1 用例）；新增联调脚本 `tests/e2e/sysJointFixtureServer.py`、`tests/e2e/t043SystemMainLink.cjs`、`tests/e2e/t044DegradationRecovery.cjs`；步骤 6 共享 E2E 脚本与契约脚本零改动。
  - 不可变提交快照目录（按仓库相对路径镜像代码、测试、进度、STEP-7、dev-info、Bug 记录与验证报告/构建脚本/日志）：`docs/test/evidence/M1/M1-7-r1/submission-snapshot/`；哈希清单 [manifest.json](../test/evidence/M1/M1-7-r1/submission-snapshot/manifest.json)，三方 SHA-256 一致性核验报告 [submission-snapshot-verification.json](../test/evidence/M1/M1-7-r1/submission-snapshot-verification.json) 与构建核验脚本 `docs/test/evidence/M1/M1-7-r1/scripts/build_submission_snapshot.py`。
- **验证证据**：
  - **测试先行失败复现与修复后转绿（断言未放宽）**：
    - `Bug-005`：未修复代码 [bug005-repro-fail.log](../test/evidence/M1/M1-7-r1/logs/bug005-repro-fail.log)（5 项 **4 项失败** exit 1：`smart` 非锁定下手输类选择器未移除且无 `manual-css` 记录、非 id 点选排除未移除、非锁定 `body` 根选择器未产 `EXCLUDE_ROOT_SKIPPED`、非法选择器同批合法规则未生效；锁定根保护基线通过）；修复后同文件 [bug005-repro-pass.log](../test/evidence/M1/M1-7-r1/logs/bug005-repro-pass.log)（**5/5 通过** exit 0）。
    - `Bug-006`：未修复代码真实 `<App />` 集成 [bug006-repro-fail.log](../test/evidence/M1/M1-7-r1/logs/bug006-repro-fail.log)（`requestPointCommit({ includeSelector: '#main-post' })` 后重算实参 `includeSelector` 实测为 `''`，exit 1）；修复后同文件 [bug006-repro-pass.log](../test/evidence/M1/M1-7-r1/logs/bug006-repro-pass.log)（锁定/排除/撤销/全部重置四步控制器实参与 CodeMirror 文本即时一致，1/1 通过 exit 0）。
  - **T-043 跨模块主链路真实 Chrome 联调（8/8 组通过，报告 [t043-main-link-report.json](../test/evidence/M1/M1-7-r1/t043-main-link-report.json)）**：`5180` 与 `18080` 双入口全部通过 URL Enter 抓取三档切换与 `.md` 逐字磁盘回读（UTF-8 无 BOM 纯 LF、无 `localhost` 污染、frontmatter 出处真实）、公开 MDN 文章双入口三档与导出、`SMART_FALLBACK` 多栏找回与 `view-original` 联动；`5180` 全流程点选（真实 CDP 鼠标/键盘 `ArrowUp` 坐标点击）覆盖锁定无行号徽标、点选排除红标 chip、撤销/chip×/红标三种恢复、浅灰只弹说明不改内容、全部重置保留手输 CSS、Esc 退出清理覆盖与监听恢复沙箱（全程无 `allow-scripts`），`18080` 同源精简复核通过；图片本地取消与重试继续、403 明细与重试失败请求实测、ZIP 解压断网 `file://` 本地图全部解码可见、单 HTML 成功图 data URI 内嵌与失败图原 URL 回退、0 `images/` 残留双入口通过；403 recovery 与 `LOGIN_WALL_SUSPECTED` 双快捷跳转文件页并展开指引、真实 Chrome `Page.captureSnapshot` `.mhtml` 与规范 `.zip` 导入后复用点选与导出双入口通过；5 个公开样本低频抽样与「60% 稳定 200、40% 上游超时/连接失败并受控兜底」如实记录于 STEP-7 待验证线索。运行 `pageErrors` 全部为空。
  - **T-044 异常降级与恢复联调（4/4 阶段通过，报告 [t044-degradation-recovery-report.json](../test/evidence/M1/M1-7-r1/t044-degradation-recovery-report.json)）**：取消后上游 TCP 在 **608ms** 断开、loading 中重复 Enter 零新增请求、取消无红错保留上次结果；A/B 竞态在 A 延迟至 8s 真实迟到交付条件下持续 38 次采样全保持 B（B 提交后 435ms 展示）；10 次调参 `computeSeq` 增量为 1 仅末次重算。外部 CSS 拒连/挂起 10s 分别 426ms/828ms 完成且 6 段长正文全保留；防盗链 403 与 `SVG_UNSAFE` 保留在线并给具体原因；5.29MB 粘贴触发 `LARGE_HTML_PERFORMANCE` 正常转换；`[[[` 标红 `INVALID_SELECTOR` 不白屏；`SELECTION_EMPTY` 提示后移除规则正文恢复；`localStorage` 仅 617 字节偏好配置零正文污染。TTL 模拟（重启清空内存 `TempStore` 致旧 `previewUrl` 404 + 第 3 张原图下线）下导出离线 ZIP：2 张经 API-4 真实重下原图入包、1 张回退 `originalUrl` 并提示回退、本地死链 **0**、右栏手改原文逐字未改。后端离线红点/横幅/URL 禁用下粘贴转换导出 `.md`/单 HTML 与零外网环境内置示例均可用，重启重新检测恢复绿点与 URL 抓取；旧 `resourceId` 404 focus 探活弹 `RESOURCE_NOT_FOUND` 与「重新导入原文件」按钮，点击跳转后重传 ZIP 新资源恢复 200。后端 stdio 日志脱敏审计通过，全程无原生 alert 循环。
  - **全量质量门控与双入口契约回归（同一最终生产候选全绿，日志位于 `docs/test/evidence/M1/M1-7-r1/logs/final-*`）**：前端 `tsc`（[final-web-tsc.log](../test/evidence/M1/M1-7-r1/logs/final-web-tsc.log)）、`eslint`（[final-web-eslint.log](../test/evidence/M1/M1-7-r1/logs/final-web-eslint.log)）、`vitest` **194/194（28 文件）**（[final-web-vitest.log](../test/evidence/M1/M1-7-r1/logs/final-web-vitest.log)）、`vite build`（[final-web-build.log](../test/evidence/M1/M1-7-r1/logs/final-web-build.log)）均 exit 0；后端 `ruff`（[final-backend-ruff.log](../test/evidence/M1/M1-7-r1/logs/final-backend-ruff.log)）、`mypy` strict（[final-backend-mypy.log](../test/evidence/M1/M1-7-r1/logs/final-backend-mypy.log)）、`pytest` **200/200**（[final-backend-pytest.log](../test/evidence/M1/M1-7-r1/logs/final-backend-pytest.log)）均 exit 0；全 5 接口真实 HTTP 契约回归 `18080` **40/40**（[api-contract-18080-report.json](../test/evidence/M1/M1-7-r1/api-contract-18080-report.json)）与 `5180` **39/39**（[api-contract-5180-report.json](../test/evidence/M1/M1-7-r1/api-contract-5180-report.json)），合计 **79/79**。
  - **浏览器隔离与历史完整性**：统一使用 CDP `Target.createBrowserContext({ disposeOnDetach: true })` 显式隔离上下文 + 独立临时 `--user-data-dir` + `--disable-extensions`，不触碰用户日常浏览器；共享 `18080`/`5180` 已恢复在线健康。官方 `--verify-snapshots` 核对历史快照通过。
- **任务核对**：步骤 7 全部 2 个任务（`T-043`、`T-044`）均按 `待开发 → 开发中 → 已完成` 流转并状态为 `已完成`，与 [STEP-7.md](tasks/M1/STEP-7.md) 验证表逐项对应；累计任务池 **44/52 已完成**，步骤 8～9 `T-045`～`T-052` 共 8 个任务保持 `待开发`、阶段保持 `待启动 + 未提交`（未启动）。
- **剩余风险与未验证项**：
  1. **L3 业务验收待结论**：当前完成的是 Agent 客观 L1 技术验收与 L2 功能验收，不代表用户 L3 业务通过；您明确给出通过结论前步骤 7 保持 `待验收 + 待结论`，正式生效整合实现基线仍为 `M1-6-r2`。
  2. **公网静态抓取预期内受限与演示图片说明**：5 个公开样本低频抽样中有 1 个（`docs.python.org`）出现 15s `UPSTREAM_TIMEOUT`、1 个（`example.com`）出现 `UPSTREAM_CONNECT_FAILED`，均由受控提示与文件导入兜底（不承诺 100% 公网静态直抓成功）；内置示例含 1 张演示用在线图片 URL，默认在线链接模式下左栏预览会加载该图（断外网时图片像素不显示但正文转换完整）。
  3. **步骤 8/9 与 Git 边界未触碰**：步骤 8 全量 71 场景、性能/压测与正式测试文档均未执行；本轮步骤 7 全部新增与修改文件留在工作区**未执行 Git `add`/`commit`/`push`**（`HEAD` 与 `origin/main` 均为 `491221b`）。`TODO-001`～`TODO-003` 保持未评估未改动。
- **请用户判断**（仅 L3 业务与体验接受判断）：
  1. **可直接打开双入口试用**（两实例均在线且已含 `Bug-005`/`Bug-006` 修复）：
     - `http://127.0.0.1:18080`（同源交付形态：托管最新 `web/dist` 与全部 5 个真实接口）；
     - `http://127.0.0.1:5180`（Vite dev + HMR 开发代理形态）。
     - 建议重点体验：① 打开 `http://127.0.0.1:18080` 抓一篇正文里夹有推广块的网页，开启「点选」锁定正文、切「点选排除」点掉残留推广卡，验证红标/chips、撤销、全部重置与 Esc 恢复（本轮已修复默认 `smart` 下类选择器排除失效与点选慢一拍问题）；② 输入 `.my-hide` 类名手输 CSS 忽略规则验证立即剔除；③ 在图片「本地下载」后导出离线 ZIP 与单 HTML，断开外网打开核对图片；④ 在高级设置输入 `.自定义类` 或测试文件导入 `.mhtml`/`.zip` 与异常恢复按钮。
  2. **验收结论回复方式**：若认可本轮步骤 7 系统联调成果，请明确回复 **「验收通过 M1-7-r1」** 或 **「验收通过步骤 7」**；如有不符预期请描述现象，将按规则在本阶段内修复重验并提交修订候选。通过后步骤 7 转为 `已完成 + 已通过`、归档 `accepted-snapshot/` 并据实更新生效实现基线（**步骤 8 启动与 Git 提交/推送均需您另行授权**，本次均不自动执行）。
- **结论 / 用户反馈 / 通过时间**：已通过 / 用户原话「验收通过 M1-7-r1」 / 2026-12-26 01:11:43（UTC+8）
- **L3 验收落盘与生效快照归档（2026-12-26 01:11:43 UTC+8）**：用户明确给出「验收通过 M1-7-r1」，本条记录结论更新为 `已通过`，步骤 7 由 `待验收 + 待结论` 转为 **`已完成 + 已通过`**，以 `M1-7-r1` 成为当前正式生效的系统联调基线（整合实现基线 `M1-6-r2` 叠加本轮已验收的 `Bug-005`/`Bug-006` 联调最小修复一并生效）。落盘前已核验提交时 `submission-snapshot/` 内部文件与 `manifest.json` SHA-256 100% 一致；生效归档文件已另行复制至 `accepted-snapshot/`（含更新为 `已通过` 后的进度与验收记录副本，附 [accepted-snapshot manifest.json](../test/evidence/M1/M1-7-r1/accepted-snapshot/manifest.json)），提交时的 `submission-snapshot/` 与 `manifest.json` **原字节未动**；L3 结果与三方 SHA-256 一致性核验记录见 [acceptance-l3-result.json](../test/evidence/M1/M1-7-r1/acceptance-l3-result.json)。**授权边界**：本次用户指令仅含验收通过结论，**不包含**启动步骤 8 或 Git 提交/推送授权（`HEAD` 与 `origin/main` 仍为 `491221b`），故停在步骤 8 门控前。
- **提交事件**：2026-12-26 01:06:30（UTC+8）在 `T-043`（8/8 组）、`T-044`（4/4 阶段）、`Bug-005`/`Bug-006` 测试先行闭环、全量前后端门控与双入口契约回归（79/79）全部通过后，生成独立不可变 `submission-snapshot/` 与 `manifest.json` 并完成三方 SHA-256 核验，将步骤 7 阶段状态从 `进行中 + 未提交` 转为 `待验收 + 待结论`，提交 `M1-7-r1` 等待用户 L3 验收，停在门控不代签、不进入步骤 8、不 Git 提交。关联前置已通过基线 [M1-6-r2](#m1-6-r2)。

<a id="m1-6-r2"></a>
### M1-6-r2

- **里程碑/交付版本 / 技术阶段**：M1 / v1.0.0 / 步骤 6（前后端整合——针对首提 `M1-6-r1` 用户 L3 反馈缺陷 `Bug-004` 修复后的修订提交，关联首提记录 [M1-6-r1](#m1-6-r1)）
- **提交时间 / 范围**：2026-12-25 23:50:27（UTC+8） / 步骤 6 修订候选范围（仅修复用户 L3 实测反馈的 `Bug-004` 内联 JS 入场占位隐藏正文丢失/预览不可见缺陷并做全量回归重验；首提 [M1-6-r1](#m1-6-r1) 中已包含的 `Bug-003` 后端取消桥接、包内 `sourceRef.key` 对齐、提示/探活/编码徽标等整合改动一并作为本修订候选组成部分继续生效，PRD v0.7 与 `api-contract.md` v1.2 字段零改动，依赖清单与锁文件零改动）。
- **基线与验收材料**：
  - [prd.md](../prd/prd.md)（PRD v0.7 冻结零改动）、[api-contract.md](../tech/api-contract.md) `v1.2`、[tech-arch.md](../tech/tech-arch.md) `v1.2`：**零改动**。历史 `M1-5C-r1/r2`、`M1-5D-r1/r2` 及首提 `M1-6-r1` 的快照目录与报告均已保持原字节不变。
  - [STEP-6.md](tasks/M1/STEP-6.md)（`T-040` 验证表新增并回填 `Bug-004` 必验行；文末「阶段完成结果」在保留 `M1-6-r1` 历史段的基础上追加 `M1-6-r2` 修订摘要）、[dev-info.md](../info/dev/dev-info.md)、[README.md 测试导航](../test/README.md)、[bug-record.md](../debug/bug-record.md) 与 [bug-index.md](../debug/bug-index.md)（`Bug-004` 状态已闭环更新为 `已解决`）。
  - 本轮修订代码与测试：`web/src/core/pipeline/step2Sanitize.ts`（新增 `revealInlineJsPlaceholderHidden` 并在 `runStep2Sanitize` 末尾调用）、`web/src/core/render/previewDoc.ts`（预览 srcdoc 副本同步调用揭示）、新增 `web/src/core/pipeline/bug004EntranceHidden.test.ts`（5 个单测）；可复跑测试脚本仅新增可选 `S6_EVIDENCE_DIR` 环境变量（默认输出仍指向 `M1-6-r1` 不变）以便修订证据隔离归档至 `docs/test/evidence/M1/M1-6-r2/`。
  - 不可变提交快照目录（按仓库相对路径镜像代码、测试、进度、STEP-6、dev-info、Bug 记录与验证报告/脚本/日志）：`docs/test/evidence/M1/M1-6-r2/submission-snapshot/`；哈希清单 [manifest.json](../test/evidence/M1/M1-6-r2/submission-snapshot/manifest.json)，三方 SHA-256 一致性核验报告 [submission-snapshot-verification.json](../test/evidence/M1/M1-6-r2/submission-snapshot-verification.json) 与构建核验脚本 `docs/test/evidence/M1/M1-6-r2/scripts/build_submission_snapshot.py`。
- **验证证据**：
  - **测试先行失败复现与修复后转绿（断言未放宽）**：未修复代码 [bug004-repro-fail.log](../test/evidence/M1/M1-6-r2/logs/bug004-repro-fail.log)（5 项测试 **4 项失败** exit 1：`smart`/`denoised-full`/`raw-full` 均缺正文哨兵、左栏预览 srcdoc 中 `#js_content` 计算 `style.visibility` 仍为 `hidden`）；修复后同一文件 [bug004-repro-pass.log](../test/evidence/M1/M1-6-r2/logs/bug004-repro-pass.log)（**5/5 通过** exit 0，含 `display:none`、`display:none`+`visibility:hidden` 组合、`hidden` 属性仍正常去除及纯 `opacity:0`、`aria-hidden="true"` 内联样式不被改写的负向保护）。
  - **用户实测微信公众号 URL 真实双入口浏览器隔离验证（16/16 通过）**：报告 [wx-bug004-browser-verify.json](../test/evidence/M1/M1-6-r2/wx-bug004-browser-verify.json)，复跑脚本 `docs/test/evidence/M1/M1-6-r2/scripts/verify-wx-article.cjs`，截图 `docs/test/evidence/M1/M1-6-r2/screenshots/wx-*.png`（已目视核对正文排版清晰可读）。`18080` 与 `5180` 结果一致：`smart` 模式正文 `textChars` 由首提实测 **73** 恢复至 **10914**（原始 11196，保留率 97.5%），**表格 11/11、标题 21/21、代码块 2/2** 全部恢复，包含正文开篇「前两篇文章给大家分享了…」与「vllm-ascend」内容；左栏默认「仅看转换范围」网页预览可见文本 **13035 字符**（`#js_content` `visibility: visible`、`opacity: 1`），关闭「仅看转换范围」完整原网页预览可见文本 **13294 字符**；`denoised-full`（全文去噪）与 `raw-full`（原始全文）亦完整保留正文；全程错误级提示 **0**、未捕获页面异常 **0**。说明：本轮自动化复现与复验中页面本身未弹出红色错误级横幅（`alert-error=0`、Console 未捕获异常 0），若您试用界面仍有特定报错提示文字，请把该提示文字补充发我核对。
  - **步骤 6 全部整合回归在同一最终候选重跑通过（报告均写入 `docs/test/evidence/M1/M1-6-r2/`）**：全 5 接口契约回归 [api-contract-regression-report.json](../test/evidence/M1/M1-6-r2/api-contract-regression-report.json) **79/79**；URL 主链路整合 [t040-url-integration-report.json](../test/evidence/M1/M1-6-r2/t040-url-integration-report.json) **36/36**；文件导入与包内资源 [t041-file-integration-report.json](../test/evidence/M1/M1-6-r2/t041-file-integration-report.json) **32/32**；图片双模式 [t042-image-modes-report.json](../test/evidence/M1/M1-6-r2/t042-image-modes-report.json) **19/19**；四种导出与 P0-7 [t042-export-flows-report.json](../test/evidence/M1/M1-6-r2/t042-export-flows-report.json) **17/17**（`Bug-003` 取消断开上游修复已在本次 T-040 主动取消回归中同步复验通过；`M1-6-r1` 目录仅作历史快照与首提证据保留，不回写）。
  - **前后端全量质量门控全绿**：前端 `tsc`（[final-web-tsc.log](../test/evidence/M1/M1-6-r2/logs/final-web-tsc.log)）、`eslint`（[final-web-eslint.log](../test/evidence/M1/M1-6-r2/logs/final-web-eslint.log)）、`vitest` **188/188**（26 文件，[final-web-vitest.log](../test/evidence/M1/M1-6-r2/logs/final-web-vitest.log)）、`vite build`（[final-web-build.log](../test/evidence/M1/M1-6-r2/logs/final-web-build.log)）均 exit 0；后端 `ruff`（[final-backend-ruff.log](../test/evidence/M1/M1-6-r2/logs/final-backend-ruff.log)）、`mypy`（[final-backend-mypy.log](../test/evidence/M1/M1-6-r2/logs/final-backend-mypy.log)）、`pytest` **200/200**（[final-backend-pytest.log](../test/evidence/M1/M1-6-r2/logs/final-backend-pytest.log)）均 exit 0。
  - **历史完整性核对**：`M1-6-r1` 的 `submission-snapshot/` 内 53 个镜像文件 SHA-256 与 `manifest.json` 全部一致，其根目录 5 份报告 JSON 与快照内对应副本 SHA-256 也全部一致（0 处差异）；5C/5D 既有 `submission-snapshot`/`accepted-snapshot` 未改动（官方 `--verify-snapshots` 核对通过）。
- **任务核对**：步骤 6 全部 3 个任务（`T-040`、`T-041`、`T-042`）均为 `已完成`（其中 `T-040` 因 `Bug-004` 按规则经历 `已完成 → 开发中 → 已完成` 流转并已在调度块留痕），与 [STEP-6.md](tasks/M1/STEP-6.md) 验证表一致；累计任务池 **42/52 已完成**，步骤 7～9 `T-043`～`T-052` 共 10 个任务保持 `待开发`、阶段保持 `待启动 + 未提交`。
- **剩余风险与未验证项**：
  1. **L3 复验待结论**：`Bug-004` 的 L1/L2 修复验证已闭环，但步骤 6 是否通过仍以您本人 L3 复验为准；通过前步骤 6 保持 `待验收 + 待结论`，正式生效实现基线仍为 `M1-5C-r2`（前端）与 `M1-5D-r2`（后端）。
  2. **报错提示复核边界**：您反馈原话提到「出现这个报错了」，本次实测相同 URL 在双入口均未出现错误级弹窗（根因导致正文只剩标题与阅读器提示块已修复）；若您当时看到的报错是特定提示文字或特定入口（如内置浏览器/插件环境），请补充文字或截图以便精准核对。
  3. **其他边界不变**：步骤 7 系统联调、步骤 8 全量 71 场景/性能/专项安全测试均未提前执行；`TODO-001`～`TODO-003` 保持未评估；本轮改动未执行 Git `add`/`commit`/`push`（`HEAD` 与 `origin/main` 仍为 `1b2185b`）。
- **请用户判断**（仅 L3 业务与体验接受判断）：
  1. **请直接复测您刚才的链接**（若浏览器原标签页仍开着旧结果，建议 **刷新页面或按 Ctrl+F5** 后重新输入链接点「解析并转换」，避免看到内存中的旧结果）：
     - 微信公众号链接：`https://mp.weixin.qq.com/s/Y2Yy3NM16FfT-Edqi_SI1w`
     - 打开 `http://127.0.0.1:18080`（同源交付形态，已含最新 `web/dist`）或 `http://127.0.0.1:5180`（Vite dev HMR，已含最新前端代码），预期右侧 Markdown 正文恢复为上万字符级完整文章与 11 张表格，左栏「网页预览」显示完整正文（而不是只有标题几个字）。也可以顺带试用此前的 RFC 网页、`.mhtml`/`.zip` 导入与导出功能确认无回归。
  2. **验收结论回复方式**：若确认本次修复符合预期，请明确回复 **「验收通过 M1-6-r2」** 或 **「验收通过步骤 6」**；若仍有问题（包括您之前提到的具体报错文字），请直接描述现象。通过后步骤 6 转为 `已完成 + 已通过`、归档 `accepted-snapshot/` 并据实更新生效实现基线（步骤 7 与 Git 提交/推送仍需您另行授权）。
- **结论 / 用户反馈 / 通过时间**：已通过 / 用户原话「验收通过 M1-6-r2」 / 2026-12-26 00:03:32（UTC+8）
- **L3 验收落盘与生效快照归档（2026-12-26 00:03:32 UTC+8）**：用户明确给出「验收通过 M1-6-r2」，本条记录结论更新为 `已通过`，步骤 6 由 `待验收 + 待结论` 转为 **`已完成 + 已通过`** 并以 `M1-6-r2` 成为当前正式生效的前后端的整合实现基线（首提 [M1-6-r1](#m1-6-r1) 的 `未通过` 结论与提交快照原样保留作历史留痕）。落盘前已核验工作区全部 48 个提交清单文件 SHA-256 与 `submission-snapshot/` **100% 一致**；生效归档文件已另行复制至 `docs/test/evidence/M1/M1-6-r2/accepted-snapshot/`（含更新为 `已通过` 后的进度与验收记录副本，附 [accepted-snapshot manifest.json](../test/evidence/M1/M1-6-r2/accepted-snapshot/manifest.json)），提交时的 `submission-snapshot/` 与 `manifest.json` **原字节未动**；L3 结果与三方 SHA-256 一致性核验记录见 [acceptance-l3-result.json](../test/evidence/M1/M1-6-r2/acceptance-l3-result.json)。**授权边界**：本次用户指令仅含验收通过结论，**不包含**启动步骤 7 或 Git 提交/推送授权（`HEAD` 与 `origin/main` 仍为 `1b2185b`），故停在步骤 7 门控前。
- **提交事件**：2026-12-25 23:50:27（UTC+8）按 `22-stage-gates.md` 在 `M1-6-r1` 标记 `未通过` 并转回 `进行中 + 未提交` 完成 `Bug-004` 测试先行修复、全量门控、微信双入口实测与全部整合回归后，`T-040` 恢复 `已完成`、任务池恢复 42/52，生成独立不可变 `submission-snapshot/` 并完成三方 SHA-256 核验，将步骤 6 转为 `待验收 + 待结论` 提交 `M1-6-r2` 待用户 L3 复验，停在门控不代签。关联首提记录 [M1-6-r1](#m1-6-r1)。

<a id="m1-6-r1"></a>
### M1-6-r1

- **里程碑/交付版本 / 技术阶段**：M1 / v1.0.0 / 步骤 6（前后端整合——整阶段首次提交验收，覆盖 `T-040`、`T-041`、`T-042` 全部 3 个任务）
- **提交时间 / 范围**：2026-12-25 23:29:08（UTC+8） / 步骤 6 前后端整合整阶段范围（单 Agent 串行按 `T-040`→`T-041`→`T-042` 执行并完成必要整合缺陷修复与 L1/L2 回归）。范围包括：URL 双入口正式汇合全边界回归（P0-1 六场景、15s 服务端超时与主动取消、`httpAdapter`/Mock 隔离）；本地文件导入与包内资源 `sourceRef.key` 对齐、预览替换、`online`/`local` 零外网与过期/重启恢复；图片双模式与真实 `ExportIo` 四种导出真实落盘、存活终检与全 5 接口真实 HTTP 契约回归；整合期归属缺陷 `Bug-003`（后端取消未断上游）修复及最小前端契约对齐（包内资源 `sourceRef` 优先 `resource` 与 `originalUrl` 空值口径、`targetAliases` 映射、无在线内嵌图提示、临时资源探活与序号守卫、真实解码编码展示徽标、协议预检提示文案）。
- **基线与验收材料**：
  - [prd.md](../prd/prd.md)（PRD v0.7 冻结零改动）、[api-contract.md](../tech/api-contract.md) `v1.2`、[tech-arch.md](../tech/tech-arch.md) `v1.2`、前端/后端依赖清单与锁文件：**零改动**。历史 `M1-5C-r1/r2` 与 `M1-5D-r1/r2` 快照及已通过结论原字节保留。
  - [STEP-6.md](tasks/M1/STEP-6.md)（3 张任务卡验证表全部回填实测结果，「阶段完成结果」小节已记录本轮产出与验收摘要；步骤 6 执行前仅按规范补齐了 T-040 警告/取消计划行）、[dev-info.md](../info/dev/dev-info.md)（同步候选状态与运行入口）、[README.md 测试导航](../test/README.md)、[bug-record.md](../debug/bug-record.md) 与 [bug-index.md](../debug/bug-index.md)（新增 `Bug-003`，状态 `已解决`）。
  - 不可变提交快照目录（按仓库相对路径镜像代码、测试、进度、STEP-6、dev-info、Bug 记录与验证报告/脚本/日志）：`docs/test/evidence/M1/M1-6-r1/submission-snapshot/`；哈希清单 [manifest.json](../test/evidence/M1/M1-6-r1/submission-snapshot/manifest.json)，三方 SHA-256 一致性核验报告 [submission-snapshot-verification.json](../test/evidence/M1/M1-6-r1/submission-snapshot-verification.json) 与构建核验脚本 `docs/test/evidence/M1/M1-6-r1/scripts/build_submission_snapshot.py`。
- **验证证据**：
  - **T-040 URL 主链路正式汇合（36/36 通过，报告 [t040-url-integration-report.json](../test/evidence/M1/M1-6-r1/t040-url-integration-report.json)）**：`5180` 15/15、`18080` 15/15、L1 静态/直连 6/6。P0-1 六场景双入口 100% 通过（公网 RFC 9110 标准文章抓取转换；`127.0.0.1` 关闭内网 `SSRF_BLOCKED` 且目标 TCP 命中 0；开启后成功且 `allowPrivate` 单次自动复位不残留，`file://` 恒拒；GBK 自动识别与 `gb2312` 别名归一 `gb18030` 无乱码且界面编码徽标如实展示；重定向仅跟随 5 跳与重定向恒拒拦截；PDF 与 HTTP 403 保留上次左右栏结果）；15s 服务端超时浏览器实测 **15047ms/15060ms**（<18s 客户端超时）返回 504 `UPSTREAM_TIMEOUT`，`requestId` 非空且与 `X-Request-Id` 一致并显示服务端友好文案；主动取消无红色 `CLIENT_ABORTED`、保留上次结果，上游 TCP 在取消后 **1054ms/643ms** 被后端关闭；默认 `httpAdapter`、生产 chunk 零 Mock 特征串、`sourceRef.ref` 扫描 0 处。
  - **T-041 文件导入与包内资源（32/32 通过，报告 [t041-file-integration-report.json](../test/evidence/M1/M1-6-r1/t041-file-integration-report.json)）**：L1 API-3/5 契约 6/6；`5180` 11/11、`18080` 11/11；后端重启恢复 3/3。使用本机 Chrome 原生 Blink 生成 `.mhtml`（含 `From: <Saved by Blink>` / `Snapshot-Content-Location`）与规范 ZIP；P0-2 六场景双入口全过（含 0 字节 400「上传的文件为空（0 字节）」与 PDF/415 保留上次结果、恶意 Zip Slip 与 >50MB ZIP 拒绝且无目录外落盘）；包内图在 `onlyInScope=true/false` 两态均用受控 `previewUrl` 显示不裂图；MHTML 与无基准 ZIP 在 `local` 下全部经 `sourceType='resource'` 零外网落盘（测试站外网图片请求为 **0**）；后端真实重启后旧 `resourceId` 返回 404 并弹出「重新导入原文件」提示与按钮，点击切文件 Tab 展开指引，重传后新 `resourceId` 恢复预览且清除旧提示。
  - **T-042 图片双模式、四种导出与契约回归（三组报告全部通过）**：
    - 全 5 接口契约回归 **79/79（exit 0）**：[api-contract-regression-report.json](../test/evidence/M1/M1-6-r1/api-contract-regression-report.json)（`18080` 40 项、`5180` 39 项），脚本 `tests/contract/api_contract_check.py` 可重复执行；覆盖 11 键 `ImageItemResult`（`relativePath`/`fromCache`/`byteSize`）、`batchId`、`apiVersion`、空文件 **400** 与参数错 **422** 区分、`BATCH_EMPTY`/`BATCH_ITEMS_EXCEEDED` 400、`ErrorBody` 四键非空 `requestId` 与头一致、`forcedCharset` 归一、API-5 `no-store`/`nosniff`/`If-None-Match` 不 304、CORS 精确白名单与静态托管缓存/安全头。
    - P0-9 图片双模式 **19/19**（`18080` 13/13、`5180` 6/6）：[t042-image-modes-report.json](../test/evidence/M1/M1-6-r1/t042-image-modes-report.json)（用例 1～8 全覆盖，另含防盗链 `Referer` 重试、10 项子批进度、失败子集重试、二次确认移除）。
    - P0-7 四种导出与用例 1～10 **17/17**（`18080` 12/12、`5180` 5/5，单次完整运行）：[t042-export-flows-report.json](../test/evidence/M1/M1-6-r1/t042-export-flows-report.json)；所有落盘 `.md`/离线 ZIP/单 `.html`/目录直写文件均由独立 Python 进程（`tests/e2e/verify_exported_files.py`）从磁盘读取校验（无 BOM 全 LF、ZIP 引用与文件集合严格相等且非空魔数通过、单 HTML 无 `<script>` 无 `images/` 残留）；用例 9 经真实重启后端清空 `TempStore` 与 URL 缓存（旧资源真实 404）与第 3 张上游真实 403 验证自动重下 2 张入包、1 张回退在线 URL 零死链且不修改用户右栏原文。
  - **整合缺陷测试先行闭环（`Bug-003`）**：未修复代码复现失败日志 [bug003-repro-fail.log](../test/evidence/M1/M1-6-r1/logs/bug003-repro-fail.log)（客户端断开 3s 内上游未关 EOF / 抓取任务未取消，2 项 `TimeoutError`，exit 1）；修复后转绿日志 [bug003-repro-pass.log](../test/evidence/M1/M1-6-r1/logs/bug003-repro-pass.log)（新增 2 项 + 既有 fetch 测试共 9/9 通过）。
  - **整阶段质量门控全绿（同一最终候选代码，日志位于 `docs/test/evidence/M1/M1-6-r1/logs/final-*`）**：前端 `typecheck`、[tsc 日志](../test/evidence/M1/M1-6-r1/logs/final-web-tsc.log) exit 0；`eslint`、[eslint 日志](../test/evidence/M1/M1-6-r1/logs/final-web-eslint.log) exit 0；`vitest` **183/183**、[vitest 日志](../test/evidence/M1/M1-6-r1/logs/final-web-vitest.log) exit 0；`vite build`、[build 日志](../test/evidence/M1/M1-6-r1/logs/final-web-build.log) exit 0（入口 chunk gzip 约 306 KiB，无外部 CDN）。后端 `ruff check .`、[ruff 日志](../test/evidence/M1/M1-6-r1/logs/final-backend-ruff.log) exit 0；`mypy app`（strict）、[mypy 日志](../test/evidence/M1/M1-6-r1/logs/final-backend-mypy.log) exit 0；`pytest` **200/200**（198 + 新增 2）、[pytest 日志](../test/evidence/M1/M1-6-r1/logs/final-backend-pytest.log) exit 0。
  - **浏览器隔离方式说明**：测试统一使用 CDP `Target.createBrowserContext({ disposeOnDetach: true })` 显式创建独立非持久隔离 BrowserContext（与 Chrome DevTools MCP `isolatedContext` 同源机制），独立临时 `user-data-dir`、禁用扩展、无缓存共享，测试结束关闭连接自动销毁上下文并清理临时目录，不触碰用户日常浏览器。
- **任务核对**：步骤 6 全部 3 个任务（`T-040`、`T-041`、`T-042`）均按 `待开发 → 开发中 → 已完成` 流转并状态为 `已完成`，与 [STEP-6.md](tasks/M1/STEP-6.md) 验证表逐项对应；累计任务池 **42/52 已完成**，步骤 7～9 `T-043`～`T-052` 共 10 个任务保持 `待开发`、阶段保持 `待启动 + 未提交`（未启动）。
- **剩余风险与未验证项**：
  1. **L3 业务验收待结论**：当前只完成整合期客观 L1 技术验收与 L2 功能验收，不代表用户 L3 业务通过；在您明确给出通过结论前步骤 6 保持 `待验收 + 待结论`，正式生效实现基线仍为 `M1-5C-r2`（前端）与 `M1-5D-r2`（后端）。
  2. **步骤 7/8 边界未提前执行**：系统级跨模块联调矩阵（步骤 7）、PRD 全量 71 场景与基准召回/重复块指标、50 次 P95 性能、并发/内存/首屏与专项安全测试（步骤 8）均未在步骤 6 执行，不以本轮整合结果冒充其结论；`TODO-001`～`TODO-003` 候选诉求保持未评估未改动。
  3. **测试方式边界与 Git 状态**：目录直写按任务卡「测试授权目录」通过 `DirectoryHandle` 接口桥接绑定真实受控磁盘目录验证（生产目录选择调用点之后的写入与同名确认逻辑全部真实执行），用户可在桌面 Chrome 原生「存目录」进一步体验系统目录授权框；后端在 T-041/T-042 重启测试后已由持久标准入口 `python -m app` 在 18080 重新拉起供在线试用。本轮全部改动留在工作区，**未执行 Git `add`/`commit`/`push`**（`HEAD` 与 `origin/main` 仍为 `1b2185b`）。
- **请用户判断**（仅 L3 业务与体验接受判断）：
  1. **可直接打开双入口试用**（两实例均在线）：
     - `http://127.0.0.1:18080`（同源交付形态：托管最新 `web/dist` 与全部 5 接口，含 `Bug-003` 取消修复）；
     - `http://127.0.0.1:5180`（Vite dev + HMR 形态：同样包含步骤 6 前端改动）。
     - 建议体验重点：① 输入公开网页 URL 抓取并切换图片「本地下载」导出离线 ZIP；② 在「网页文件」导入浏览器 Ctrl+S 另存的 `.mhtml` 或完整网页 `.zip`，看左栏内嵌图预览并切「本地下载」导出；③ 导出单 `.html` 或点击「存目录」在系统授权目录下选择文件夹并验证同名覆盖确认；④ 抓取慢页面时点「取消抓取」看按钮恢复与上次结果保留。
  2. **验收结论回复方式**：若认可本轮步骤 6 整合交付，请明确回复 **「验收通过 M1-6-r1」** 或 **「验收通过步骤 6」**；如有不符预期之处请描述现象，将按调试规则在本阶段内修复重验并更新快照。通过后将把步骤 6 转为 `已完成 + 已通过`、归档 `accepted-snapshot/` 并据实更新生效实现基线（步骤 7 仍需您另行明确授权后启动；Git 提交/推送亦须单独授权）。
- **结论 / 用户反馈 / 通过时间**：未通过 / 用户 L3 试用反馈原话：「我刚才使用 https://mp.weixin.qq.com/s/Y2Yy3NM16FfT-Edqi_SI1w 测试解析并转化就出现这个报错了，网页预览里面只有几个字」（Agent 隔离实测确认 `M1-6-r1` 对该 URL 抓取 200 后将 11196 字正文裁减为 73 字且无任何告警，预览正文 `visibility:hidden` 不可见，登记 `Bug-004`） / 无
- **待验收提交失效回退注记（2026-12-25 23:39:45 UTC+8）**：上方用户 L3 试用反馈与 `未通过` 结论据实保留，`M1-6-r1` 的 `submission-snapshot/` 目录与 `manifest.json` **原字节不动**（提交时哈希继续有效）；按 `22-stage-gates.md`「待验收提交失效 / 验收失败」步骤 6 转为 `进行中 + 未提交`、受影响任务 `T-040` 退回 `开发中`，本条原「请用户判断 / 验收口令」不再作为当前验收依据。修复完成后将新建修订验收记录 `M1-6-r2`（单独快照目录）并重新提交 L3 验收。（**后续关联**：已于 2026-12-25 23:50:27（UTC+8）完成修复与重验并提交修订验收记录 [M1-6-r2](#m1-6-r2)，当前待用户 L3 复验记录以 `M1-6-r2` 为准。）
- **提交事件**：2026-12-25 23:29:08（UTC+8）在 `T-040`（36/36）、`T-041`（32/32）、`T-042`（契约 79/79、P0-9 19/19、P0-7 17/17）及全量前后端门控（Vitest 183/183、pytest 200/200、ruff/mypy/tsc/eslint/build 均 exit 0）全部通过后，生成不可变 `submission-snapshot/` 与 `manifest.json` 并完成三方 SHA-256 核验，将步骤 6 阶段状态从 `进行中 + 未提交` 转为 `待验收 + 待结论`，提交 `M1-6-r1` 等待用户 L3 验收，停在门控不代签。关联前置生效基线 [M1-5C-r2](#m1-5c-r2)、[M1-5D-r2](#m1-5d-r2)。

<a id="m1-1-2-r1"></a>
### M1-1-2-r1

- **里程碑/交付版本 / 技术阶段**：M1 / v1.0（拟定） / 步骤 1-2（PRD）
- **提交时间 / 范围**：2026-12-23 21:34（UTC+8） / PRD 全篇（P0-1～P0-8、非目标与 P1 边界、NFR、数据与接口业务需求、交互体验、安全约束与假设 H-1～H-7）
- **基线与验收材料**：
  - [docs/prd/prd.md](../prd/prd.md)，版本 `v0.1`，SHA256：`884b6ab52104c4eb7172007da51407d9d7e61785fa3ef1cfe11d37f98230e766`
  - [docs/rules/project-rules.md](../rules/project-rules.md)（用户确认技术约束、术语与安全红线）
  - 事实核查依据：npm registry 查询结果 `turndown@7.2.5`（MIT，含浏览器原生构建）、`turndown-plugin-gfm@1.0.2`；本机环境 Python `3.13.12`、Node `v24.22.3`、pnpm `12.23.0`；全局经验库 EXP-20261210-1715-001 等
- **结论 / 用户反馈 / 通过时间**：待结论 / 无（已先完成 4 项红线选择题澄清，尚未对整份 PRD 给出验收结论） / 无
- **提交事件**：2026-12-23 21:34 首次提交步骤 1-2 验收；2026-12-23 21:39 因用户新增“图片处理双模式（在线 URL / 本地下载引用本地文件）”P0 范围要求，影响本次提交覆盖的功能与导出契约，按「待验收提交失效」转为 `进行中+未提交`，原结论保留，后继修订见 [M1-1-2-r2](#m1-1-2-r2)

<a id="m1-1-2-r2"></a>
### M1-1-2-r2

- **里程碑/交付版本 / 技术阶段**：M1 / v1.0（拟定） / 步骤 1-2（PRD）
- **提交时间 / 范围**：2026-12-23 21:44（UTC+8） / PRD v0.2 全篇：新增 `P0-9` 图片处理双模式（在线链接 / 本地下载引用本地文件），联动修订 `P0-7` 导出（离线 ZIP / 目录直写 / 本地图片 Base64 内嵌单 HTML）、范围边界、数据实体 `ImageAsset`、接口 5.3 图片批量下载与 5.4 受控资源、NFR 图片限额与落盘安全、工具条图片分段控件与流程/状态矩阵/风险、假设 H-1～H-10
- **基线与验收材料**：
  - [docs/prd/prd.md](../prd/prd.md)，版本 `v0.2`，SHA256：`672f581cd6a9bf7b1550b0fcc0cce7362cfae8c7b51e51ee163060f30ce11a86`（替代 `M1-1-2-r1` 对应 v0.1 基线）
  - [docs/rules/project-rules.md](../rules/project-rules.md)（已同步图片双模式术语与图片下载落盘安全规则）
  - 事实与规则依据：用户原话“对于含有图片的网页，需要有两种处理方式，1是使用在线URL链接，2是把图片下载下来，markdown中引用本地文件（适用于离线环境）”；`22-stage-gates.md`「待验收提交失效」；`1-prd-rules.md` 稳定编号规则（保留 `P0-1`～`P0-8` 不变，新增 `P0-9`）
- **验证证据**：Python 校验脚本通过——`P0-1`～`P0-9` 详细功能章节齐全、文档真实文件链接均可解析、PRD 文件 SHA256 与本记录一致
- **结论 / 用户反馈 / 通过时间**：待结论 / 无 / 无
- **提交事件**：2026-12-23 21:44 在 `M1-1-2-r1` 失效并修订完成后，首次提交 PRD v0.2 验收；2026-12-23 21:46 因用户明确场景优先级（重点在线 URL 转 MD，其次浏览器另存网页转 MD）并提出去除广告/浮动窗口/左右侧栏的方案诉求，影响 P0 范围与验收口径，按「待验收提交失效」转为 `进行中+未提交`，后继修订见 [M1-1-2-r3](#m1-1-2-r3)

<a id="m1-1-2-r3"></a>
### M1-1-2-r3

- **里程碑/交付版本 / 技术阶段**：M1 / v1.0（拟定） / 步骤 1-2（PRD）
- **提交时间 / 范围**：2026-12-23 21:51（UTC+8） / PRD v0.3 全篇：场景优先级定序（URL 第一重点、浏览器另存网页第二重点且仍为 P0、界面默认 URL 链接、开发联调 URL 先行）；去噪方案落地——重写 `P0-5`（四层自动去噪 + 智能正文/全文去噪/原始全文三档模式 + 固定 1280×800 基准视口保证确定性），新增 `P0-10` 可视化点选去噪与忽略规则 chips 管理；同步更新成功指标、P0-6 预览与手改保护、用户故事、流程图、模块表、NFR 性能与 iframe 沙箱红线、数据模型、UI 工具条与状态矩阵、风险表与假设 H-11～H-13
- **基线与验收材料**：
  - [docs/prd/prd.md](../prd/prd.md)，版本 `v0.3`，SHA256：`3f31b05bd93e90a2d8fb4714c129f49087ae3f741b803627b150974eab5e7595`（替代 `M1-1-2-r2` 对应 v0.2 基线）
  - [docs/rules/project-rules.md](../rules/project-rules.md)（已同步三档内容模式、点选去噪术语与 iframe 沙箱禁脚本红线）
  - 事实与规则依据：用户原话“重点是在线URL转md，其次是将通过浏览器另存为的网页转为markdown，有些网页可能有广告，浮动窗口，左右侧栏的无关内容，这些不需要转markdown，有没有好的方案”；npm registry 核实 `@mozilla/readability@0.6.0`（Apache-2.0，Firefox Reader View 官方独立库）；`22-stage-gates.md`「待验收提交失效」；`1-prd-rules.md` 稳定编号规则
- **验证证据**：Python 校验脚本通过——`P0-1`～`P0-10` 十个详细功能章节齐全、文档间真实文件链接与锚点全部可解析、PRD 文件 SHA256 与本记录一致
- **结论 / 用户反馈 / 通过时间**：待结论 / 无 / 无
- **提交事件**：2026-12-23 21:51 在 `M1-1-2-r2` 失效并修订完成后，提交 PRD v0.3 验收；2026-12-23 22:03 用户要求查漏补缺并确认采纳 A 组 5 项防乱码正确性规则与 B 组 3 项补充功能（原文出处、媒体占位、去噪可视标记），影响 P0 规则与验收口径，按「待验收提交失效」转为 `进行中+未提交`，后继修订见 [M1-1-2-r4](#m1-1-2-r4)

<a id="m1-1-2-r4"></a>
### M1-1-2-r4

- **里程碑/交付版本 / 技术阶段**：M1 / v1.0（拟定） / 步骤 1-2（PRD）
- **提交时间 / 范围**：2026-12-23 22:07（UTC+8） / PRD v0.4 全篇：A 组 5 项防乱码/防丢内容规则（公式 LaTeX 提取、代码块去行号与语言标识、表格 `<br>`/竖线防错列、`<details>`/Tab 折叠保护、登录墙/截断警告）+ 零宽字符清理与 LF 换行纳入 `P0-4`/`P0-5`；B 组勾选 3 项（`P0-7` 原文出处引用块/Frontmatter、`P0-5` 白名单媒体占位、`P0-6` 去噪区域三色可视标记）纳入 P0；未选效率小套件与手改 Diff 列入 P1；补齐公司代理网络约束、数据模型、UI 与状态矩阵、风险表、假设 H-14～H-16
- **基线与验收材料**：
  - [docs/prd/prd.md](../prd/prd.md)，版本 `v0.4`，SHA256：`00d87d2b868fcbf60aee6f291cca648ec7cf9faf86f4b5d150f19cfe34c38414`（替代 `M1-1-2-r3` 对应 v0.3 基线）
  - [docs/rules/project-rules.md](../rules/project-rules.md)（已同步 `ImageAsset`/`removedRegions`/`metadataStyle` 与三色对照语义术语）
  - 决策依据：用户在会话 AskUserQuestion 中明确选择 A 组“全部纳入 P0”，B 组勾选“原文出处信息、嵌入媒体占位链接、去噪区域可视标记”；`22-stage-gates.md`「待验收提交失效」
- **验证证据**：Python 串行终检脚本已通过——`P0-1`～`P0-10` 章节齐全、`M1-1-2-r1`～`r4` 历史锚点完整、跨文档文件链接与锚点全部有效、PRD 文件 SHA256 与本记录 `00d87d2b…3414` 完全一致
- **结论 / 用户反馈 / 通过时间**：待结论 / 无 / 无
- **提交事件**：2026-12-23 22:07 在 `M1-1-2-r3` 失效并修订完成后，提交 PRD v0.4 验收；2026-12-23 22:09 用户确认点选排除保留 P0 轻量版、点选选取纳入 P0 与排除共用点选器（合并至 `P0-10`），影响 P0 范围与验收口径，按「待验收提交失效」转为 `进行中+未提交`，后继修订见 [M1-1-2-r5](#m1-1-2-r5)

<a id="m1-1-2-r5"></a>
### M1-1-2-r5

- **里程碑/交付版本 / 技术阶段**：M1 / v1.0（拟定） / 步骤 1-2（PRD）
- **提交时间 / 范围**：2026-12-23 22:13（UTC+8） / PRD v0.5 全篇：`P0-10` 统一为“可视化点选模式（点选正文 + 点选排除）”——点选排除保留 P0 轻量版（撤销上一次 / 排除标签 `×` / 全部重置且不影响手输 CSS `customCssSelectors`）；点选选取纳入 P0（单选锁定 `includeSelector`、单选覆盖防父子重复、锁定期间跳过自动去噪与 Readability 严格“选什么转什么”、徽标 `×` 一键解除），共用悬停高亮、键盘/可见按钮粒度调整与选择器防过宽预检；同步 P0-5 前置锁定分支、P0-6 三色标记（锁定区外标“未在选取范围内”）与 dirty 保护、数据模型、UI 操作条与状态矩阵、流程图、风险表，H-12 转正关闭并新增 H-17
- **基线与验收材料**：
  - [docs/prd/prd.md](../prd/prd.md)，版本 `v0.5`，SHA256：`6980e928d32b8748265a60c9fd6fa7391626b626f06dd653be00c62400058085`（替代 `M1-1-2-r4` 对应 v0.4 基线）
  - [docs/rules/project-rules.md](../rules/project-rules.md)（已同步“点选模式 / 点选正文 / 点选排除”术语、`customCssSelectors` 区分与三色语义）
  - 决策依据：用户会话 AskUserQuestion 明确选择“点选排除保留 P0 轻量版”与“点选选取纳入 P0 与排除共用点选器”
- **验证证据**：Python 串行终检脚本已通过（输出 `VERIFIED_OK`）——`P0-1`～`P0-10` 章节齐全、`M1-1-2-r1`～`r5` 历史锚点完整、跨文档文件链接与锚点全部有效、PRD 文件 SHA256 `6980e928…085` 与本记录一致
- **结论 / 用户反馈 / 通过时间**：待结论 / 无 / 无
- **提交事件**：2026-12-23 22:13 在 `M1-1-2-r4` 失效并修订完成后，提交 PRD v0.5 验收；2026-12-23 22:14 用户给出北极星目标并要求按目标评审 PRD；评审结论为 r5 有 5 项阻断级缺陷不建议直接验收，用户于本轮明确授权“全面按目标修订”，按「待验收提交失效」转为 `进行中+未提交`，后继修订见 [M1-1-2-r6](#m1-1-2-r6)

<a id="m1-1-2-r6"></a>
### M1-1-2-r6

- **里程碑/交付版本 / 技术阶段**：M1 / v1.0（拟定） / 步骤 1-2（PRD）
- **提交时间 / 范围**：2026-12-23 22:27（UTC+8） / PRD v0.6 全面整改：北极星目标写入 1.2 最高准则；1.5 写入召回率/非预期重复=0/导出回读与零死链三指标；修复全部 5 阻断 + 5 影响 + 3 建议（`P0-5` 重写为 Step 0～8 线性流水线与 13 条新验收用例，修复 checkbox 保留、`<base>` 先注入、折叠正文先恢复、Tab 默认激活与全保留带标题、Readability h1→h2 恢复不重复；`P0-7` 新增第 6 点导出存活终检与在线回退，默认 `frontmatter`；`P0-6` 改三段式漏斗归因；`P0-9` 图片 token 级替换；高级设置抽屉收敛 25+ 开关）；保留全部已确认 P0 范围（`P0-1`～`P0-10` 等）不删减
- **基线与验收材料**：
  - [docs/prd/prd.md](../prd/prd.md)，版本 `v0.6`，SHA256：`3b4a33e6bdf4895a7ddf0e475b8a3b60498ee6068bf6a6a300b1c1934faf88ec`（替代 `M1-1-2-r5` 对应 v0.5 基线）
  - [docs/rules/project-rules.md](../rules/project-rules.md)（已写入北极星最高准则与转换正确性硬约束）
  - **实测证据（独立于文档自述）**：在系统临时目录 `$env:TEMP\w2m-prd-review-spike` 用真实版本 `turndown@7.2.5`、`turndown-plugin-gfm@1.0.2`、`@mozilla/readability@0.6.0`、`jsdom` 运行验证——① 删 checkbox input 后 GFM 任务状态丢失，保留且设 `bulletListMarker:'-'` 时输出 `-   [x]`；② 未注入 `<base>` 时 Readability 输出 `http://localhost:5173/img/a.png`，注入目标 `<base>` 后正确输出 `https://target-site.com/img/a.png`，`data-tex` 属性完整保留，`<h1>` 被改为 `<h2>`；③ 先删 `display:none` 再 Readability 只剩首段正文。用户授权：本轮 AskUserQuestion 选择“全面按目标修订（推荐）”
- **验证证据**：Python 串行终检脚本已通过（输出 `ALL_V06_VERIFIED`）——`P0-1`～`P0-10` 章节齐全、无残留 `keepHiddenPanels`/旧四层术语（变更记录历史除外）、`M1-1-2-r1`～`r6` 锚点完整、跨文档链接与锚点全部有效、PRD 文件 SHA256 与本记录 `3b4a33e6…88ec` 完全一致
- **结论 / 用户反馈 / 通过时间**：待结论 / 无 / 无
- **提交事件**：2026-12-23 22:27 完成北极星评审整改后，提交 PRD v0.6 验收；2026-12-23 22:34 用户要求“再检查一遍”，二次复核发现 3 项新问题（N-1 Step 2 早删 `<style>/<link>` 使计算样式失去 CSS 来源（实测 `styleSheets=0`）、N-2 点选锁定误写“在原始树取克隆”丢失 Step 1～3 成果与节点错位、N-3 默认 YAML Frontmatter 未剥离导致 `markdown-it` 渲染成 `<h2>title:...</h2>`（实测）及 4 处文字不一致）；用户于 22:38 授权修补后重提，按「待验收提交失效」转为 `进行中+未提交`，后继修订见 [M1-1-2-r7](#m1-1-2-r7)

<a id="m1-1-2-r7"></a>
### M1-1-2-r7

- **里程碑/交付版本 / 技术阶段**：M1 / v1.0（拟定） / 步骤 1-2（PRD）
- **提交时间 / 范围**：2026-12-23 22:40（UTC+8） / PRD v0.7：① 样式表生命周期修补（Step 2 保留 `<style>`/`<link>`，Step 3 前挂载离屏 iframe，Step 7③ 才移除样式表与 `data-w2m-uid`）；② 锁定节点定位修补（Step 0 预绑定 `uid`，点选记录 `includeTargetUid`，Step 4① 在已完成 Step 1～3 的 `workDoc` 按 `uid` 取节点，P0-10 记录 uid，`removedRegions` 以 uid 关联 `sourceDoc`）；③ Frontmatter 渲染与统计口径（P0-6 渲染预览与 P0-7 单 HTML 均先剥离 Frontmatter 再解析，属性以非标题折叠条展示，标题数只计正文标题节点）；同步速查表 4 行与 Step 5② 字面一致、2.3 表与详节 10 个名称完全一致、用例 5 fixture 与用例 9 断言口径、新增用例 14～16（P0-5 达 16 场景，全文共 71 个 Given/When/Then 编号场景）、Obsidian 内联标题提示；未改动任何已确认 P0 范围
- **基线与验收材料**：
  - [docs/prd/prd.md](../prd/prd.md)，版本 `v0.7`，SHA256：`5d0668b3a0d640a84784837504ef084030889c73afe8d6b05cdfb20b0e0fc480`（替代 `M1-1-2-r6` 对应 v0.6 基线）
  - [docs/rules/project-rules.md](../rules/project-rules.md)（已同步样式表生命周期、uid 锁定与 Frontmatter 剥离硬约束）
  - **二次复核证据**：临时目录实测 `markdown-it` 默认渲染 Frontmatter 产出 `<hr><h2>title:...</h2>`；DOM 模拟 Step 2 移除 style/link 后 `styleSheets=0`；Python 审计核对 10 个表/节名称一致与 71 个场景 Given 配对。用户授权：AskUserQuestion 选择“授权修补后重提”
- **验证证据**：Python 串行终检脚本已通过（输出 `ALL_V07_VERIFIED`）——10 个 P0 表/节标题完全一致、71 个编号场景与 Given 全部配对、`r1`～`r7` 锚点完整、跨文档文件链接与锚点全部有效、PRD 文件 SHA256 `5d0668b3…0480` 与本记录完全一致
- **结论 / 用户反馈 / 通过时间**：已通过 / 用户明确回复“验收通过，进入步骤3”，明确覆盖本提交修订 `M1-1-2-r7`（PRD v0.7 全部范围、P0 验收标准、NFR 与第 8.2 节假设 H-1～H-18，其中 H-12 已转正）/ 2026-12-23 23:41（UTC+8）
- **提交事件**：2026-12-23 22:40 完成二次复核修补后，提交 PRD v0.7 验收；2026-12-23 23:41 用户明确验收通过，阶段 1-2 转为 `已完成+已通过`，PRD 定稿冻结（验收后文件哈希保持不变：`5d0668b3a0d640a84784837504ef084030889c73afe8d6b05cdfb20b0e0fc480`）

<a id="m1-3-r1"></a>
### M1-3-r1

- **里程碑/交付版本 / 技术阶段**：M1 / v1.0.0（确认基线） / 步骤 3（技术架构）
- **提交时间 / 范围**：2026-12-24 01:17（UTC+8） / 步骤 3 全量架构产出：① 开发环境基线 `dev-info.md`（全部 12 节含「当前运行版本基线」与 AI Coding 工具链扫描、时区策略、环境变量键名与固定端口）；② `tech-arch.md`（分离式系统架构、模块公开契约与依赖方向、Step 0–8 流水线工程规范、Turndown 自定义规则与 GFM 优先级实测修正、图片/导出/点选与三色标记规范、数据模型、P0-1～P0-10 与全部适用 NFR/约束覆盖矩阵、安全信任边界设计评审、性能预算、测试与基准样本计划、统一约定与演进路径）；③ `api-contract.md`（`/api/v1` 五个接口全局规范、camelCase Pydantic 映射、封闭错误码表、限额常量与内嵌 8 列数据字典）；④ `ADR-001`～`ADR-004`（状态 `提议`）；⑤ 技术选型调研与依赖门控记录 `tech-stack-selection.md` 与 `tech/INDEX.md`；⑥ 增量更新 `project-rules.md` 与新建 `.gitignore`。未修改冻结 PRD v0.7，未初始化业务包清单/锁文件（留 5C/5D 前），未写业务源码，未进入步骤 4
- **基线与验收材料**：
  - 仓库检出基线：`main` 分支，HEAD `3e5731ffa804f2b86795cc6917942f9bb166f508`（Trae 自建仓库首个提交；本流程未执行 `git init`/`git add`/`git commit`，下列新增/修改文件当前为未提交工作区状态）。基线回取依靠各文件 SHA256 与固定快照目录：`C:\Users\Yoy\AppData\Local\Temp\w2m-acceptance-snapshots\M1-3-r1\`（内含按仓库相对路径保存的全部交付文件快照、写入后的 `project-progress.md` 副本及 `manifest.json` 哈希清单）
  - [docs/prd/prd.md](../prd/prd.md)，版本 `v0.7`（已定稿冻结，本次未修改），SHA256：`5d0668b3a0d640a84784837504ef084030889c73afe8d6b05cdfb20b0e0fc480`（与 `M1-1-2-r7` 验收哈希一致）
  - [docs/info/dev/dev-info.md](../info/dev/dev-info.md)，v1.0（步骤 3 开发环境基线），SHA256：`2cad5fbcedbeaaf58acadba810fae05185f26ce164ee60a25dd496e7c7d69164`
  - [docs/tech/tech-arch.md](../tech/tech-arch.md)，v1.0（步骤 3 技术架构基线），SHA256：`66f900d4520fb599157f4a0fd044b75375ed5340eb6a36429d5f027b0e666187`
  - [docs/tech/api-contract.md](../tech/api-contract.md)，v1.0（步骤 3 全局 API 契约与数据字典基线），SHA256：`53b3b3bfacf9c3d541d19fae22edff430f80eedf8ffbfb8275644205b08e3824`
  - [docs/tech/INDEX.md](../tech/INDEX.md)，v1.0（tech 域文档索引），SHA256：`a5f0b9c570d1013d6a9f41b85c7ef815f11f6fe09aef2833e3e9a9d59628def5`
  - [docs/tech/research/tech-stack-selection.md](../tech/research/tech-stack-selection.md)，v1.0（选型调研与依赖版本门控权威记录），SHA256：`39c0f3fb2f86c974678fd834a91289cc1ac831420e2419d4596d10ee542fc07d`
  - [docs/tech/arch/ADR-001-前后端技术栈与本地资源打包选型.md](../tech/arch/ADR-001-前后端技术栈与本地资源打包选型.md)，ADR-001（状态：提议，随本验收转已接受），SHA256：`5f829a9cbd64efb5f84782dabb7269610ae4aac6b1a22eda67b78353ec80d382`
  - [docs/tech/arch/ADR-002-无持久化会话模型与受控临时资源生命周期.md](../tech/arch/ADR-002-无持久化会话模型与受控临时资源生命周期.md)，ADR-002（状态：提议，随本验收转已接受），SHA256：`301b814eaa9dd847c2a3a695d0d55359b17acf9a32da7d0d0ec89677bceac450`
  - [docs/tech/arch/ADR-003-本地交付运行形态与端口约定.md](../tech/arch/ADR-003-本地交付运行形态与端口约定.md)，ADR-003（状态：提议，随本验收转已接受），SHA256：`c88c85d9c60f88c3b5581ddf95ef5e6125d25e42e88b2844a73f3049e3c7fa87`
  - [docs/tech/arch/ADR-004-安全出站抓取固定IP连接与内容沙箱防线.md](../tech/arch/ADR-004-安全出站抓取固定IP连接与内容沙箱防线.md)，ADR-004（状态：提议，随本验收转已接受），SHA256：`e308a352e093865d40ff32d6bc0c165d07194e19e50009e321809cee57ace30a`
  - [docs/rules/project-rules.md](../rules/project-rules.md)，原地增量更新（补充步骤 3 技术栈/端口与实测转换正确性硬约束，原有红线保留），SHA256：`9dcaaaf455d9e013943e9a322b17050b0195e77cbbf3e6c02b415a18bf4c49ec`
  - [.gitignore（根目录）](../../.gitignore)，新建根忽略规则（含 `/docs/secrets/` 私密区隔离、依赖/构建/缓存/环境文件忽略），SHA256：`fed878aed4eab9daffd109918055093162d99033d38fc99778b392289c8ce295`
- **验证证据**（全部为隔离环境与本机真实执行结果，详细数据与命令见 [tech-stack-selection.md](../tech/research/tech-stack-selection.md) 第 4、5 节）：
  - **依赖版本与供应链门控**：全部选定直接依赖（前端 23 生产 + 13 开发、后端 8 生产 + 4 开发）均为正式非预发行版、无 `deprecated`、PyPI 侧 `yanked=False`，且在基准时刻（`2026-12-24T00:43:52+08:00`）包龄全部 >24h（最年轻 npm 包 `@codemirror/view@6.44.4` 32.9h、PyPI 包 `fastapi==0.168.4` 50.1h）；排除 `typescript@7.1.2`（超 `typescript-eslint` peer `<6.1.0`）、`vite@8.4.5`（新 Rolldown 大版本仅发布 2.35 天）、`markdown-it@15.2.1`（12.9h）、`lucide-react@1.96.0`（10.5h）、已弃用 `eslint@9.39.5` 与 `lucide-vue(-next)`。前端 `pnpm-workspace.yaml` `minimumReleaseAge: 1440` **零 `minimumReleaseAgeExclude` 豁免**。
  - **后端锁文件与漏洞审计**：不含 spike 专用 `cryptography` 的最终精确依赖集在 `$env:TEMP\w2m-final-lockcheck` 执行 `uv lock`（exit 0，`uv.lock` **36 个非根包**）与 `uv sync --frozen`（exit 0）；在 `$env:TEMP\w2m-final-prodonly2` 以 `uv sync --frozen --no-dev` 安装生产环境（**23 个生产包**），分别对生产环境 `site-packages` 和全量环境 `site-packages` 执行 `uvx pip-audit==2.10.1 --path ...` 均输出 `No known vulnerabilities found`（**0 已知漏洞，exit 0**；曾一次 `-r` 在线 dry-run 因镜像 `IncompleteRead` 网络中断失败，改用对已同步锁定环境 `--path` 审计规避网络下载波动）。
  - **前端锁图审计与质量/构建**：6 组前端目录（5 组候选 + 核心原型 `core-probe`）执行 `pnpm audit --registry=https://registry.npmjs.org` 全部 **`No known vulnerabilities found`（exit 0）**。`core-probe` 在 `strict: true` 且 `skipLibCheck: false` 下 `tsc --noEmit` exit 0、ESLint 10 exit 0、Vitest `5.1.2` **17/17 通过**（2026-12-24 00:48 复跑确认，日志 `$env:TEMP\w2m-step3-reverify.log`）；5 组候选 `vite build` 与 `tsc`/`vue-tsc`（`skipLibCheck: true`）全部 exit 0。静态入口闭包实测 gzip：React+Radix+Tailwind（选定）**248.5 KB**（JS 245.3 + CSS 3.2，懒加载 +172.0 KB），React+AntD 342.5 KB，Vue+Reka+Tailwind 206.8 KB，Vue+Element Plus 286.7 KB，Vue+Naive UI 257.0 KB（均远低于 800 KB 预算）。
  - **后端安全与解析限时验证（51 项）**：在 `$env:TEMP\w2m-arch-spike\server` 运行 `uv run --frozen python spike_backend.py` 退出码 `0`，输出 **`ALL 51 BACKEND SPIKE CHECKS PASSED`**（`PASS=51`、`FAIL=0`，日志 `$env:TEMP\w2m-spike-backend-run.log`）：覆盖 fail-closed IP 策略（`::1`/IPv4-mapped/链路本地 `169.254.169.254` 恒拒/CGNAT 开关）、十进制/十六进制/短写/userinfo 混淆与零 TCP 到达、固定 IP 连接保留 SNI 与 Host（自签 CA HTTPS 200）、手动重定向逐跳拦截、禁环境代理、编码嗅探 GBK 回退 `gb18030`、MHTML QP/base64 与多别名索引、ZIP Slip/符号链接/加密/伪造 `file_size` 与真实超 50MB 流式中止、图片魔数假图拒绝与 SVG fail-closed、ASGI `httpx` 测试、`422`/`404` JSON 错误体与 SPA 回退。`pytest -q` **11 passed**（spike `pytest.ini` 有 1 条 `asyncio_default_fixture_loop_scope` 未设弃用警告，正式配置已在隔离样本中以 `asyncio_mode="strict"`、`asyncio_default_fixture_loop_scope="function"`、`@pytest_asyncio.fixture` 实测 `-W error::DeprecationWarning` **exit 0 零警告**）。
  - **代码质量边界诚实记录与配置实测**：`ip_policy.py` 通过 `ruff check` 与 `mypy --strict`（均 exit 0）。复核发现一次性 spike 草稿 `spike_backend.py`/`idle_app.py` 因未按生产规范整理（未写全类型注解、`File(...)` 参数默认触发 `B008` 等）在全目录 `ruff`/`mypy --strict` 下分别有 22/32 项与 1/1 项问题——**已在调研文档如实披露，未声称“spike 全目录 lint 通过”**；据此在 `$env:TEMP\w2m-ruff-cfg-check` 用生产版本 `ruff 0.17.8`/`mypy 2.5.0` 实测了正式项目配置（`lint.select` 含 `S`、`extend-immutable-calls` 放行 FastAPI 依赖调用、`tests/**` 忽略 `S101`、完整类型注解与 `strict` 模式），`ruff check .`、`mypy` 与 `pytest -W error::DeprecationWarning` 全部 **exit 0**，该配置已写入架构与 `dev-info.md` 作为正式编码门禁。
  - **真实 Chrome 与资源实测**：Chrome DevTools MCP 真实浏览器验证：离屏 `sandbox="allow-same-origin"`（无 `allow-scripts`）+ CSP meta 下脚本被拦截、父页面可读 DOM、视口 `1280×800`；保留 `<style>` 时类隐藏 `display:none` 与 fixed 悬浮计算样式生效，提前删 `<style>` 后 `.mobile-copy` 立即变 `display:block`（实证样式生命周期红线）；2 万元素批量 `getComputedStyle` 约 **30ms**；`sandbox=""` 下脚本同样被拦截、`contentDocument === null`（不抛错，代码须判空）。后端真实监听端口 PID 空闲内存 WorkingSet **47.4 MB**、Private **35.0 MB**（≤150 MB 目标）。`5180`/`18080` 实测空闲，本机既有 `5173`/`8000` 被 LLMRouter 占用未触碰，所有临时 spike 端口已释放。
  - **官方只读脚本与串行终检**：`check_local_secrets.py --root .` exit 0（`docs/secrets/` 已忽略，索引与 HEAD 无条目）；`check_project_info.py --root . docs/info/dev/dev-info.md` exit 0（`核对 1 条事实，0 个错误`）。自写串行终检脚本核对通过（输出 `ALL_STEP3_VERIFIED`）：PRD SHA256 与 `M1-1-2-r7` 冻结哈希完全一致；`M1-3-r1` 记录的全部材料 SHA256 与磁盘文件一致；全部交付文档的相对 Markdown 链接与 `#` 锚点（含显式 `<a id="m1-3-r1">` 与标题 slug）可解析；所有 Markdown 表格列数一致（含代码内联 `\|` 转义）；`tech-arch.md` 覆盖矩阵含 `P0-1`～`P0-10` 与 NFR 3.1–3.4 承接；`api-contract.md` 数据字典 8 列规范、166 行字段无重复必填项齐全；ADR 编号 `ADR-001`～`ADR-004` 唯一；无中文 `<占位>` 残留；快照目录文件与 `manifest.json` 哈希一致。
- **结论 / 用户反馈 / 通过时间**：待结论 / 无（已提交步骤 3 验收摘要，待用户给出验收结论并确认 3 项「请用户判断」事项） / 无
- **提交事件**：2026-12-24 01:17（UTC+8）首次提交步骤 3 技术架构验收（修订 `M1-3-r1`）；冻结 PRD v0.7 保持原哈希未动；按标准路径停在 `待验收 + 待结论`，不进入步骤 4。；2026-12-24 13:15（UTC+8）架构独立评审发现 4 项阻断级规则断点（空基准相对 URL 被 Readability 改写为 localhost、主标题按带后缀 title 匹配失败补 h1 导致双标题、Step 2 删按钮致 Tab 激活判断成死规则、折叠恢复子树豁免夹带隐藏广告）与 5 项影响级问题；用户明确回复“按建议修订修复”，按「待验收提交失效」将阶段转为 `进行中 + 未提交`，本次提交作废不再作为验收依据（原哈希与历史结论保留），后继修订 [M1-3-r2](#m1-3-r2)


<a id="m1-3-r2"></a>
### M1-3-r2

- **里程碑/交付版本 / 技术阶段**：M1 / v1.0.0（确认基线） / 步骤 3（技术架构）
- **提交时间 / 范围**：2026-12-24 13:22（UTC+8） / 架构评审整改后的步骤 3 全量修订：按用户明确指示“按建议修订修复”，按 `22-stage-gates.md`「待验收提交失效」先将 `M1-3-r1` 作废并转 `进行中 + 未提交`（见 [M1-3-r1](#m1-3-r1) 事件记录，原历史保留），完成：① 4 项阻断级修复——B1（`baseUrl` 为空时交 Readability 前清理不可解析相对 `href`/`src` 防 `doc.baseURI` 改写为 `localhost`）、B2（主标题恢复优先按原 `<h1>` 文本 `sourceH1Text` 原地改名匹配，只在无 `<h1>` 且匹配不到时才补，杜绝 `<title>` 带站点后缀产生双标题）、B3（Step 1③ 按面板 `uid` 快照 Tab 标签、`aria-selected` 与分组 `tabMeta`，Step 5① 读快照选激活面板）、B4（Step 5② 隐藏豁免仅限标记根容器自身 `hasAttribute`，禁止 `closest` 子树豁免，默认保留面板根也打豁免标记）；② 5 项影响级修复——I1（左栏预览 `srcdoc` 移除所有 `<a>` 的 `href`/`target`/`ping`/`download` 转存 `data-preview-href`/`title`，结构层消除 `sandbox=""` 下不可拦截的自导航；可读沙箱再叠加父页面监听）、I2（含 `<pre>`/嵌套表/`colspan`/`rowspan` 复杂表格由 `w2mComplexTableHtml` 保留 HTML `<table>`，与管道规则互斥，关闭 `tables` 时不输出表格）、I3（新增 `StyleProbe` 快照接口统一计算样式与矩形先读后写，禁止 jsdom 默认 `0×0` 矩形断言几何规则）、I4（验收快照、回归脚本与原始日志改存**工作区持久目录** `docs/test/evidence/M1/M1-3-r2/`，废弃已验证不可靠的 `%TEMP%` 快照路径）、I5（明确 PRD 用例 1 `raw-full` 测试断言口径，列入请用户判断）；③ 4 项建议级落实——S1（`tailwindcss` 归入 `devDependencies`，前端变为 22 生产 + 14 开发依赖并实测构建与审计通过）、S2（YAML 只用 `yaml` 库双引号序列化、按钮/表单统一在 Step 2 删除、统一 `scopeRoot` 变量名）、S3（`markdown` 派生更新统一在 `sessionReducer` 内基于最新 `state` 原子归并）、S4（DOMPurify 前预删非 checkbox `input`，hook 内不 `removeChild`）。未修改冻结 PRD v0.7，未写业务源码，未进入步骤 4
- **基线与验收材料**：
  - 仓库检出基线：`main` 分支，HEAD `3e5731ffa804f2b86795cc6917942f9bb166f508`（未执行 `git init`/`git add`/`git commit`）。**工作区持久快照目录**：`E:\Desktop\Workspace2\Web2MD\.artifacts\acceptance\M1-3-r2\snapshot\`（含下列全部材料、冻结 PRD、写入后的 `project-progress.md` 快照副本及 `manifest.json` 哈希清单；该目录在工作区内持久保存且未被 `.gitignore` 忽略，可纳入版本管理（尚未执行 Git 提交）不进 Git 索引）。历史快照说明：原 `M1-3-r1` 存于 `%TEMP%` 的快照经后续实测已被环境清空（目录文件数为 0），但本次修订前已核对当时工作区 12 项文件哈希与 `M1-3-r1` 记录 **12/12 一致**、基线正文未丢失；本修订不再使用 `%TEMP%` 作为回取位置
  - [docs/prd/prd.md](../prd/prd.md)，版本 `v0.7`（定稿冻结，本次整改未修改），SHA256：`5d0668b3a0d640a84784837504ef084030889c73afe8d6b05cdfb20b0e0fc480`
  - [docs/info/dev/dev-info.md](../info/dev/dev-info.md)，`v1.1`（步骤 3 评审整改开发环境基线），SHA256：`157ccdde23bf460719f761bc6f1a77d0a5d18ea5e581073b8f5bc49adc93f3d0`
  - [docs/tech/tech-arch.md](../tech/tech-arch.md)，`v1.1`（步骤 3 技术架构评审整改基线，含 B1–B4/I1–I5 与 S1–S4 全部修复），SHA256：`f155fde4d4c2a94fd05d8ff3130062e4d30f282c8034ca33a1031b64ebfb53db`
  - [docs/tech/api-contract.md](../tech/api-contract.md)，`v1.1`（全局 API 契约与数据字典基线，接口结构不变，生效依据同步至 `M1-3-r2`），SHA256：`d18b1a62a009dcf0f3f48bf54f5734b28c2d61463144e90b2048c3c8bee79eb1`
  - [docs/tech/INDEX.md](../tech/INDEX.md)，tech 域文档索引（同步 `M1-3-r2` 引用），SHA256：`1ad54e136c163705794be76edc853822e905c8b96f2bfb04d4e789157f4185a4`
  - [docs/tech/research/tech-stack-selection.md](../tech/research/tech-stack-selection.md)，`v1.1`（选型与依赖门控记录：含 `tailwindcss` 移入 `devDependencies` 复核及 5.6 整改回归证据），SHA256：`66bfed9b4d9be1bfc0d1dfc74ddc45cf02af9440e47926e1e99845496247b61b`
  - [docs/tech/arch/ADR-001-前后端技术栈与本地资源打包选型.md](../tech/arch/ADR-001-前后端技术栈与本地资源打包选型.md)，ADR-001（状态 `提议`，随 `M1-3-r2` 验收转已接受；含 `tailwindcss` dev 依赖注记），SHA256：`b4f9b44c2435ea1f1f5b9a1506a74f091b041beb77f4b6f901595ea931736f35`
  - [docs/tech/arch/ADR-002-无持久化会话模型与受控临时资源生命周期.md](../tech/arch/ADR-002-无持久化会话模型与受控临时资源生命周期.md)，ADR-002（状态 `提议`，随 `M1-3-r2` 验收转已接受），SHA256：`80134401ab5d17caa022a94732970dffdc4ee7e78655b496c01ae07116eceb3f`
  - [docs/tech/arch/ADR-003-本地交付运行形态与端口约定.md](../tech/arch/ADR-003-本地交付运行形态与端口约定.md)，ADR-003（状态 `提议`，随 `M1-3-r2` 验收转已接受），SHA256：`3ff38f99fed880a4b5f19f2f6fb4cecf38a9e5f7b1e20d93f1cfe224a52e4b9b`
  - [docs/tech/arch/ADR-004-安全出站抓取固定IP连接与内容沙箱防线.md](../tech/arch/ADR-004-安全出站抓取固定IP连接与内容沙箱防线.md)，ADR-004（状态 `提议`，含 I1 预览去 `href` 防自导航双层机制与实测记录），SHA256：`e25cccf5e985aaa43afaf68865694b45fc5f7f4465d1a100f239f3a706a376a9`
  - [docs/rules/project-rules.md](../rules/project-rules.md)，原地增量更新（补充 B1–B4/I1–I3 转换正确性硬约束、测试勘误口径并同步 `M1-3-r2`），SHA256：`0b91cd79e2b946d75fbe610661810fbe7479c66c27b24148df34530539f5af2f`
  - [.gitignore（根目录）](../../.gitignore)，根忽略规则（未变，含 `/docs/secrets/` 与 `**/.artifacts/`），SHA256：`fed878aed4eab9daffd109918055093162d99033d38fc99778b392289c8ce295`
- **验证证据**：
  - **整改专项回归（本轮新增并真实执行，全部通过）**：可复跑脚本 `docs/test/evidence/M1/M1-3-r2/verification/run_regression.py`（SHA256 记录见快照 manifest 与 evidence 目录）在干净临时环境用精确版本依赖实跑 Node 断言测试，输出 **`REGRESSION_TOTAL=11 REGRESSION_PASSED=11`**、**`REGRESSION_OK`**（退出码 0；原始日志 `docs/test/evidence/M1/M1-3-r2/verification/regression-stdout.log`，SHA256：`5c8d19d157aa74c8d4bfa5bc3f134374ac97a29eff1b47e582a9af8653ddce76`）。11 项覆盖：B1 空基准不产 `localhost`（链接转纯文本、图片恢复相对 `src`）与有基准正常绝对化（2 项）、B2 带后缀 `title` 仅一个 `<h1>` 及补/不补边界（2 项）、B3 非第一激活 Tab 选中 `p2`（1 项）、B4/`keepAllTabs` 面板内隐藏广告被删且正文完整（2 项）、I2 混合表普通表管道正确且含 `<pre>` 表回读 `<pre>` 内代码逐字相等（1 项）、I2 `tables=false` 不输出表格（1 项）、I3 注入 `StyleProbe` 快照正确区分 1400×300 横幅与 100×60 挂件（1 项）、I1 预览构造无 `a[href]` 且 CSP meta 居 `<head>` 首位（1 项）。
  - **S1 分组调整与依赖安全实测**：含 `tailwindcss@4.3.5` 在 `devDependencies` 的精确依赖集重新安装（`minimumReleaseAge: 1440` 零豁免），`pnpm audit --registry=https://registry.npmjs.org` 输出 `No known vulnerabilities found`（exit 0）；含 `@import "tailwindcss"` 与 `@apply` 的入口经 `vite build` 成功编译生成 6070 字节 CSS（exit 0）。
  - **真实 Chrome 隔离上下文验证 I1（无痕隔离环境）**：在 `isolatedContext=w2m-arch-review-incognito` 独立浏览器上下文中，用真实 `DOMParser` 构造修复后预览并挂载 `<iframe sandbox="">`，通过 MCP `press_key` 发送真实键盘 `Enter`/`Tab`/`Enter` 激活尝试：iframe `load` 次数保持 **1**（无自导航离开 `about:srcdoc`）、`contentDocument` 仍为 **`null`**、无障碍树中链接文字变为纯文本（非带 URL 链接角色）、正文完整、`window.__xss` 为 `undefined`（记录于 `docs/test/evidence/M1/M1-3-r2/verification/chrome-i1-result.json`）。测试后已关闭该页并销毁隔离上下文。对照基线（无监听时链接激活 `load` 1→2）证明原方案在 `sandbox=""` 下的漏洞真实存在、修复有效。
  - **评审中的客观证伪记录（未误报问题）**：评审时对“纯图教程会被 Readability 判失败回退”与“Readability 会导致 `uid` 重复”的怀疑经真实运行证伪（20 图 20 字图注在 `charThreshold: 80` 下提取出全部 20 图；测试输出中 `data-w2m-uid` 无重复），已在 `tech-stack-selection.md` 5.6 与架构正文中如实区分，未将未证实怀疑写入设计缺陷。
  - **此前已完成的底座验证结论仍然有效（选型版本与后端代码未变）**：后端 51 项安全/解析 spike 全过（`ALL 51 BACKEND SPIKE CHECKS PASSED`）、不含 `cryptography` 的最终依赖 `uv.lock` 36 非根包 / 生产 23 包 `pip-audit` 均 0 漏洞（exit 0）；前端 `pnpm audit` 0 漏洞；选定 React+Radix+Tailwind 首屏静态闭包 248.5 KB gzip（懒加载 +172.0 KB，预算 ≤800 KB）；后端真实监听空闲内存 WorkingSet 47.4 MB（预算 ≤150 MB）。诚实边界同前：spike 草稿脚本本身未按生产规范标注类型，其 lint 结果不作为正式门禁依据，正式 Ruff/mypy/pytest-asyncio 配置已单独实测通过。
  - **官方脚本与串行终检**：`check_local_secrets.py --root .` exit 0；`check_project_info.py --root . docs/info/dev/dev-info.md` exit 0（`核对 1 条事实，0 个错误`）。持久化自写终检 `docs/test/evidence/M1/M1-3-r2/verification/doc_check.py` 与终检汇总脚本核对通过（输出 `ALL_M1_3_R2_VERIFIED`）：冻结 PRD SHA256 未变；本记录全部材料 SHA256 与磁盘一致；所有交付文档相对链接与锚点（含 `#m1-3-r2` 与保留的 `#m1-3-r1` 历史锚点）全部有效；全部表格列数一致（含代码内联转义）；数据字典 8 列规范无重复；覆盖矩阵含 `P0-1`～`P0-10` 与 NFR；B1–B4 旧错误写法已清除且新规则已写入；工作区持久快照目录与 `manifest.json` 哈希回读一致。
- **结论 / 用户反馈 / 通过时间**：已通过 / 用户明确回复“验收通过，确认四项推荐”（明确覆盖本提交修订 `M1-3-r2` 的步骤 3 技术架构、API 契约与 ADR 基线，并确认 4 项推荐口径） / 2026-12-24 14:04（UTC+8）
- **提交事件**：2026-12-24 13:22（UTC+8）在完成评审整改、11 项回归与 Chrome 隔离环境实测、持久快照及全部终检通过后，提交修订 `M1-3-r2` 验收（关联原提交 [M1-3-r1](#m1-3-r1)，原提交已按待验收提交失效作废）；冻结 PRD v0.7 哈希未变；停在 `待验收 + 待结论` 不进入步骤 4。；2026-12-24 14:04（UTC+8）用户明确回复“验收通过，确认四项推荐”，阶段 3 转为 `已完成 + 已通过`（本次授权为验收通过与确认四项推荐，未包含自动进入步骤 4 的授权，按标准路径停在步骤 3 完成点）
- **验收生效后文件状态补充**：验收通过后仅将 4 篇 ADR 状态由 `提议` 转为 `已接受` 并同步文档头部“生效依据”状态文字与 `INDEX.md` 状态列（**技术决策、契约字段、流水线规则正文均未改动**）；上方“基线与验收材料”保留的是提交验收时原始哈希，与不可变提交快照 `docs/test/evidence/M1/M1-3-r2/submission-snapshot/` 完全一致可回取。验收生效后当前各材料文件的 SHA256 如下（2026-12-24 17:27 按 Skill「长期证据归档」硬约束将证据位置从 `.artifacts/` 迁至 `docs/test/evidence/M1/M1-3-r2/`，仅同步了上述路径引用文字，技术正文未变，不触发验收失效）（并已快照至 `docs/test/evidence/M1/M1-3-r2/accepted-snapshot/` 附 `manifest.json`）：
  - `docs/info/dev/dev-info.md`：`e63c3fae8b3c7d9ee5a57e142e271285524967466431133c43f24457f79c79d1`
  - `docs/tech/tech-arch.md`：`8d40fd61d730361166624518968166695035e2e55cb84eff794e7a5e6fb70dec`
  - `docs/tech/api-contract.md`：`33157a2327ce478431c3fec1ae1d70382d73a61359a42f06322faeb1829cfee1`
  - `docs/tech/INDEX.md`：`210f1c37280322a1f9cfe788fab6881de783f6ff79e7361b92e4040b22333435`
  - `docs/tech/research/tech-stack-selection.md`：`099be946173665e633d1531eb4fba77c013dc0ed3a816227f91c86b0600c2584`
  - `docs/tech/arch/ADR-001-前后端技术栈与本地资源打包选型.md`：`e805b87345adc2fce45eb01d5a7226c6db15991cd7c13882d4baf2ee86e73fe1`
  - `docs/tech/arch/ADR-002-无持久化会话模型与受控临时资源生命周期.md`：`9cd19c7240a12072dad9bbf09d2a7c83c0545a12232e22260ff7ff2227489f52`
  - `docs/tech/arch/ADR-003-本地交付运行形态与端口约定.md`：`c8227d999745e342676f14f18fc613142ae6dbd94bb3b7b6e21c6d2ede08b65c`
  - `docs/tech/arch/ADR-004-安全出站抓取固定IP连接与内容沙箱防线.md`：`b641bc721e039304e6c8bd9040f7d494d7b761f1d6b5c2d2d068754d75c7a86d`
  - `docs/rules/project-rules.md`：`5fea8337626d8d372d72d00a5de5d46632d23a961962cb148bb75ecd1b5f5193`
  - `.gitignore`：`fed878aed4eab9daffd109918055093162d99033d38fc99778b392289c8ce295`

<a id="m1-3-r3"></a>
### M1-3-r3

- **里程碑/交付版本 / 技术阶段**：M1 / v1.0.0 / 步骤 3（技术架构——前端构建工具链与配套依赖精确版本修订；属已验收阶段在 M1 未交付里程碑内的构建工具链变更回退重验）
- **提交时间 / 范围**：2026-12-25 13:44（UTC+8） / 步骤 3 前端构建工具链子集修订候选（关联变更 `CHG-20261225-01`、任务 `T-007` 重验）：① `vite` `7.3.8`→`8.4.6`、`@vitejs/plugin-react` `5.2.0`→`6.4.0`（均 `devDependencies`）、`lucide-react` `1.94.0`→`1.96.0`（`dependencies`）、`markdown-it` `15.2.0`→`15.2.1`（`dependencies`），全部精确版本不带 `^`/`~`；② `web/package.json` `engines.node` `>=22.0.0`→`>=22.22.2`；③ 同步架构 3.1 节/ADR 索引/头部生效说明（标记为 `v1.2` 提交候选）、新建 ADR-005（`提议`）与 ADR-001 文末关联注记、新建 `功能变更.md` 与本论调研记录、更新 `INDEX.md`、`project-rules.md`、`dev-info.md`（v1.4）、`STEP-5C.md` T-007 卡与快照/progress。**严格不变项**：冻结 PRD v0.7 与 SHA256、`api-contract.md` v1.2 与数据字典、Step 0–8 流水线与去噪/导出/沙箱规则、22 项生产 + 14 项开发依赖分组（`tailwindcss` 仍在 dev）、`typescript@5.9.3`、`pnpm-workspace.yaml`（`minimumReleaseAge: 1440`、零豁免、`allowBuilds: { esbuild: true }`）、`vite.config.ts`/`tsconfig.json`/`eslint.config.mjs`、后端 `pyproject.toml` 与 `uv.lock` 与源码、任务总数 52 与全部任务范围/验收点/依赖图。本次未启动 `T-027`，未写新功能代码。
- **基线与验收材料**：
  - [docs/prd/prd.md](../prd/prd.md)：PRD v0.7（定稿冻结，本轮零改动，SHA256 与 `M1-1-2-r7` 完全一致），SHA256：`5d0668b3a0d640a84784837504ef084030889c73afe8d6b05cdfb20b0e0fc480`
  - [docs/tech/tech-arch.md](../tech/tech-arch.md)：`v1.2` 提交候选（前端构建工具链 Vite 8 修订；用户 L3 通过前已验收基线仍为 `M1-3-r2` 的 v1.1），SHA256：`274e7bd002769b86810b2a43f3ff17b416f729d9d7291c6e8c6acc1c8d5bef18`
  - [docs/tech/api-contract.md](../tech/api-contract.md)：`v1.2`（本轮零修改，接口与数据字典字段不变），SHA256：`4750fbb685cb4cf12493f55ebfcac3b5733e7345f5b12e567c8f09f94f7a98e6`
  - [docs/tech/arch/ADR-005-前端构建工具链升级至Vite8与Rolldown.md](../tech/arch/ADR-005-前端构建工具链升级至Vite8与Rolldown.md)：ADR-005（状态 `提议`，用户 L3 验收通过后转 `已接受`），SHA256：`382118fa3f7536715078b191548c68603a10eb6cebbf56b497cf1ad168118b1c`
  - [docs/tech/arch/ADR-001-前后端技术栈与本地资源打包选型.md](../tech/arch/ADR-001-前后端技术栈与本地资源打包选型.md)：ADR-001（状态 `已接受` 不变，仅在文末追加部分取代待生效关联注记，历史正文零改动），SHA256：`68263899b49b1305f1a9c0b047a9391407894f73c18dc2eb37c5e2a5c0541fe8`
  - [docs/tech/功能变更.md](../tech/功能变更.md)：新建功能变更记录，`CHG-20261225-01`（变更决策 `已确认`，执行进度引用 progress），SHA256：`4762c5951d056c04fb82692f5ede3ee75d37944cf6470a41b24793bd22250fa5`
  - [docs/tech/research/vite8-toolchain-upgrade-research.md](../tech/research/vite8-toolchain-upgrade-research.md)：新建本轮候选权威调研与依赖变更门控记录（含候选矩阵、包龄、锁图、性能、安全审计、浏览器与回滚全字段），SHA256：`f4c747f9ac51f48a6637c7274bef60568bb646e9c9cf784bc71a37a136fae167`
  - [docs/tech/research/tech-stack-selection.md](../tech/research/tech-stack-selection.md)：在 `M1-3-r2` 历史记录文首增补指向本轮 Vite 8 调研记录的指针（历史包龄表格不改写），SHA256：`6a046f5b0af8c88a0fe21cf30a9f5c830a22463bc3e92f2044b211e12a2e5db9`
  - [docs/tech/INDEX.md](../tech/INDEX.md)：tech 索引同步登记新 CHG、ADR-005 与新调研文档（全部 tech 域文档零漏登），SHA256：`1839d6cabe5cf83f7ecc1687c46018051bd2120e3fe24789e2bae85e66fae374`
  - [docs/rules/project-rules.md](../rules/project-rules.md)：第 3 节同步前端精确版本与候选待验收说明（明确生效以 `M1-3-r3` 验收为准），SHA256：`03c33cae852e58898bf3564c309d3899adfb875a580ae07028f6b223cc5f4d30`
  - [docs/info/dev/dev-info.md](../info/dev/dev-info.md)：`v1.4`（版本清单、`engines.node`、Node/pnpm 多版本与 corepack 命令、`5180` 重启后实跑 Vite 8 事实），SHA256：`b91ee7f1832328558e38ec141c9f91d64caa700c874609de88b71b9a77a51433`
  - [docs/plan/tasks/M1/STEP-5C.md](tasks/M1/STEP-5C.md)：T-007 卡内精确版本文字与验证表 3 行回填本轮重验证据，文末补工具链重验记录（5C 验收未提交），SHA256：`63675d785ef302008a4d8e9f746952b6036c4120a69f2eac67afdb020940a620`
  - [web/package.json](../../web/package.json)：前端包清单：4 项精确版本升级 + `engines.node >=22.22.2`（22+14 分组、`typescript@5.9.3` 不变），SHA256：`eea4b175866d23e0b36f1ce5248d828fa59034cf792c737e44916265af045542`
  - [web/pnpm-lock.yaml](../../web/pnpm-lock.yaml)：重生成的前端锁文件（项目包条目 368→321，`rolldown@1.6.0`，24h 冷静期零豁免），SHA256：`a4c74b1a25cb2774b6a21dbf1a0d83bbe9be301fe3476d8dae027edc7ab54fab`
  - [web/pnpm-workspace.yaml](../../web/pnpm-workspace.yaml)：供应链冷静期与构建授权配置（与 Git `HEAD` 零差异核对：`minimumReleaseAge: 1440`、`allowBuilds: { esbuild: true }`），SHA256：`6e16f16183b597a244afe5210c178ee6e9b9e13bcc953d2f9caaca8ea8e998dd`
  - 前置已验收历史基线：步骤 3 原修订 [M1-3-r2](#m1-3-r2)（`2026-12-24 14:04` 用户明确「验收通过，确认四项推荐」），其历史结论、`submission-snapshot/` 与 `accepted-snapshot/` 原样保留；本轮回退前的 Git 仓库基准提交为 `10917f33118265ca9d1aba691bf3a3f58ced8562`（升级前 `HEAD` 与 `origin/main` 一致）。**不可变提交快照目录**：`docs/test/evidence/M1/M1-3-r3/submission-snapshot/`（按仓库相对路径镜像上述全部材料、`web/` 三件套与本轮定稿验证 JSON，另含写入本记录后的 `project-progress.md` 快照副本）；[manifest.json](../test/evidence/M1/M1-3-r3/submission-snapshot/manifest.json) 记录每个镜像文件的 `path`、`sha256` 与 `sizeBytes`。快照内进度副本路径以代码给出（避免递归加载为活动进度分卷）：`docs/test/evidence/M1/M1-3-r3/submission-snapshot/docs/plan/project-progress.md`。
- **验证证据**：综合断言报告 [t007-r3-verification.json](../test/evidence/M1/M1-3-r3/t007-r3-verification.json) SHA-256=1fddbbf50f6239ba628e585505e5834012afa7290d3f866001f073cbb9950fd3；门控结构化结果 [gate-results.json](../test/evidence/M1/M1-3-r3/gate-results.json) SHA-256=30b7baa66202a32bab03e914732d8468e4e659d684f3472218402c27d64b7fc0
- **验证详情补充**（全部脚本、原始日志与 JSON 持久归档于 `docs/test/evidence/M1/M1-3-r3/`，完整方法与数据见 [vite8-toolchain-upgrade-research.md](../tech/research/vite8-toolchain-upgrade-research.md) 第 5～6 节）：
  - **Node 24 运行口径实证**：本机 `D:\.nodejs\pnpm.exe` 独立二进制固定用同目录 Node `v22.14.0` 运行并注入子进程 PATH（实测外层 PATH 前置 Node 24 后 `pnpm --dir web exec node -v` 仍为 `v22.14.0`，缺 `createZstdDecompress` 会致 Vitest 的 undici 崩溃）。本轮所有前端门控统一以 `D:\nvm\v24.22.3\node.exe` 驱动 corepack `pnpm@12.23.0`（缓存离线可用），实测子进程 `v24.22.3 ... zstd=function`（`gates/pnpm-via-node24-exec-node.log`）。另实证 Agent Shell `CI=true` 下 `pnpm install` 默认强制 frozen，故重生成锁文件显式执行一次 `install --no-frozen-lockfile`，随后恢复 `--frozen-lockfile` 复核。
  - **隔离候选与性能基线**：同机同输入隔离实测 `C-B0`（Vite `7.3.8`）对比 `C-B3`（Vite `8.4.6` 组合）：内部构建 `3,070 ms`（`built in 3.20s`）→ `495 ms`（区间 331～495 ms，约 6.2～9.6 倍提速），`tsc + vite build` 总耗时 `7,869 ms → 5,473 ms`。Vite `8.4.6` 安装时（`13:27`）包龄 24.20h、lucide `1.96.0` 47.21h、markdown-it `15.2.1` 49.67h 均满 24h 冷静期。原始隔离汇总镜像于 [C-B0-summary.json](../test/evidence/M1/M1-3-r3/isolation-reference/C-B0-summary.json) 与 [C-B3-summary.json](../test/evidence/M1/M1-3-r3/isolation-reference/C-B3-summary.json)。
  - **工作区全量门控（`run_gates.ps1` 可复跑，`gate-results.json` 11/11 exit 0）**：`install --frozen-lockfile` exit 0（含 `✓ Lockfile passes supply-chain policies` 24h 冷静期策略校验）、官方源 `audit --registry=https://registry.npmjs.org` exit 0 输出 `No known vulnerabilities found`（覆盖完整解析依赖图）、`typecheck`（tsc strict）exit 0、`eslint .` exit 0、`vitest run` 18 文件 **147/147** exit 0、`build`（`tsc && vite build`）exit 0（Vite 内部 `built in 346ms`，单独 `vite build` 344ms / 进程总耗时 713ms）；后端 `uv run --locked pytest` **113 passed**、`ruff check .` 与 `mypy app` 全 exit 0。注：门控脚本首跑因脚本内仓库根相对路径多写一级 `..` 未在正确目录运行而失败，首跑记录原样保留于 `docs/test/evidence/M1/M1-3-r3/gate-results-first-run-scriptpath-bug.json`（验证脚本路径笔误，非产品/依赖失败），修正后 11/11 通过。
  - **T-007 供应链与静态边界复验**：`verify_t007_r3.py` 断言 22+14 键集与精确版本逐项相等、无 `^`/`~`、`engines.node >=22.22.2`、TS `5.9.3`、`pnpm-workspace.yaml`/`vite.config.ts`/`tsconfig.json`/`eslint.config.mjs` 对 `HEAD` 零差异、零豁免、`esbuild` 构建授权不变（`esbuild@0.28.2` 为 Vite 8 optional peer 仍在锁图），锁项目包 368→321、babel 条目 23→0、rolldown `1.6.0`。负向 ESLint 探针（`src/core` import `react` 与 JSX `dangerouslySetInnerHTML`）均 exit 1 被 `no-restricted-imports` / `no-restricted-syntax` 拦截，探针文件测后删除（见 [t007-negative-eslint.log](../test/evidence/M1/M1-3-r3/t007-negative-eslint.log)）。
  - **产物与分包**：`web/dist` `.vite/manifest.json` 7 条目、动态懒加载分包 **5 个**不变、HTML 外部 CDN 引用 **0**、未打包 jsdom 构造器（粗匹配 `JSDOM` 仅命中 Readability 内部属性 `__JSDOMParser__`）；首屏入口 JS+CSS gzip `258,753 B`（较基线 `267,825 B` 少 `9,072 B`，约为 800 KB 预算的 31.6%，见 [dist-stats.json](../test/evidence/M1/M1-3-r3/dist-stats.json)）。入口 >500 kB chunk 告警在 Vite 7 基线同样存在，保持 `vite.config.ts` 零改动。
  - **真实浏览器无痕隔离验证（`--headless=new --incognito` + 独立临时 `user-data-dir` + `--disable-extensions` + 禁外网 `host-resolver-rules`）**：隔离动态端口 dev（代理至运行中 18080 显示「后端已连接」）、preview（Vite 8 构建产物）及运行中的 `http://127.0.0.1:5180` 三处实测：挂载、粘贴转换 H1/代码块/去广告/相对链接绝对化、三档切换、0 未捕获异常与 0 console error 核心断言全过，且三处输出的 Markdown（369 字符，SHA256 `71c9ae100c4948d2894207eadcb78f825335a550936d69b9819ac8d17bea0b87`）与 Vite 7.3.8 隔离基线 `C-B0` **逐字节一致**（证据：[browser-dev.json](../test/evidence/M1/M1-3-r3/browser-dev.json)、[browser-preview.json](../test/evidence/M1/M1-3-r3/browser-preview.json)、[browser-running-5180.json](../test/evidence/M1/M1-3-r3/browser-running-5180.json)）。
  - **5180 运行版本实测（「环境运行版本」规则，不用磁盘版本冒充进程版本）**：原 PID `24988` 热加载后 `/@vite/client` source map 内 `client.mjs` 长度约 33.9KB，仍与 Vite 7.3.8（33,862B）一致（服务端内核未换）。按规则 9 核实进程链（`34988→5380→11588→2996→24988` 均属本工作区 dev，保留用户终端外壳 PID `7736`）停旧后，经 `Win32_Process.Create` 以 `D:\nvm\v24.22.3\node.exe` 直接运行 `vite.js --host 127.0.0.1 --port 5180 --strictPort` 启动新实例（PID `37192`，启动于 `13:33:50`，跨 Shell 调用存活已复验，5180 仅 1 个监听实例）。新进程 `/@vite/client` source map 首行 import 明确指向 `.pnpm/vite@8.4.6_.../env.mjs` 且与 Vite `8.4.6` 磁盘 `client.mjs` 仅差标准 define/import 重写，证实内存实跑 Vite `8.4.6`（见 [dev-server-5180-status.json](../test/evidence/M1/M1-3-r3/dev-server-5180-status.json)）。后端 `18080`（PID `34240`）未触碰。
- **受影响与未受影响分支核对（用户已确认轻量回退编排）**：
  - 被改阶段（步骤 3）：原 `已完成 + 已通过` 在实施期回退为 `进行中 + 未提交`，完成重验与快照后于本次提交转为 `待验收 + 待结论`；历史 `M1-3-r2` 结论与快照不改写。
  - 受影响任务：`T-007` 按 `已完成 → 开发中 → 已完成` 流转（重验原因与证据见 `T-007 调度` 与 `STEP-5C.md` T-007 卡）；`T-008`～`T-021` 源码不声明构建版本且在 Vite 8 下 tsc/eslint/Vitest 147/147 与浏览器输出均一致，保留任务级 `已完成`，最终统一由 5C 整阶段验收覆盖。
  - 保留结论的分支：步骤 4（任务总数 52、范围、验收点、依赖图不变）、5A/5B（纯静态 HTML/CSS/JS 原型，不经 Vite 构建，API 契约 v1.2 字段零改动）保留 `已完成 + 已通过` 并在「阶段推进概览」注明不受影响依据；5D 后端依赖/代码零改动（pytest 113/113、ruff、mypy 全过）且本就 `进行中 + 未提交`，保持原状。
  - 未提交/未启动的下游：5C/5D 保持 `进行中 + 未提交`（本就未做阶段验收）；步骤 6～9 本就 `待启动 + 未提交`（无已通过结论可失效），其阶段准入仍要求步骤 3 等前置验收通过，故 `M1-3-r3` 通过前自然阻断进入步骤 6 及以后。
- **任务核对**：`T-007` 验证表 3 行必验全部通过并在 `STEP-5C.md` 回填本轮证据链接；任务总表 `T-007` 恢复为 `已完成`，`T-001`～`T-026` 仍累计 **26/52 已完成**（50%），`T-027`～`T-052` 仍为 `待开发`（`T-027` 未启动）；步骤 4 任务拆解基线不变。
- **剩余风险与未验证项**：① 本提交及 ADR-005 尚未经用户 L3 验收，正式生效前步骤 3 已验收基线仍为 `M1-3-r2`；② 探针 `hasCheckbox` 在 Vite 7 基线与 Vite 8 下同为 false（普通列表文本输出，两者逐字节一致），属既有流水线行为，具体环节根因未在本轮定位，按仅建议域记录待后续单独核查，未在本轮改转换代码；③ 入口 chunk >500 kB 构建警告为基线既有现象，未改分包策略；④ 本机 `D:\.nodejs\pnpm.exe` 绑定 Node 22.14 的命令入口风险需持续按 `dev-info.md` 第 4/11 节规避；⑤ PRD 全量 71 个 Given/When/Then 场景、H-18 基准集与步骤 8 性能/安全整版测试未在本轮执行，留待后续授权阶段。
- **请用户判断**（仅 L3 业务与基线接受判断，L1/L2 客观检查已由 Agent 独立全部完成）：
  1. **是否确认 Vite 8 前端构建工具链修订正式成为步骤 3 生效基线**：即 `vite@8.4.6`（Rolldown `1.6.0` / OXC minify）+ `@vitejs/plugin-react@6.4.0` + `lucide-react@1.96.0` + `markdown-it@15.2.1`、`engines.node >=22.22.2`，TS 保持 `5.9.3`、22+14 分组与 24h 冷静期零豁免不变（已在 `http://127.0.0.1:5180` 实跑 Vite 8 供直接试用）。
  2. **是否确认 ADR-005 生效与 ADR-001 部分取代关系**：`M1-3-r3` 通过后，ADR-005 由 `提议` 转 `已接受`，仅取代 ADR-001 中 Vite 7 构建工具链及 `lucide-react 1.94.0`/`markdown-it 15.2.0` 版本子项；ADR-001 其余 React/Radix/Tailwind/Turndown/CodeMirror/FastAPI/无数据库/本地打包决策继续 `已接受` 有效，`tech-arch.md` `v1.2` 同步生效。
  3. **验收结论回复方式**：确认通过请明确回复「验收通过 M1-3-r3」（或「验收通过步骤 3」并指明 r3）；若有修改意见请说明。通过后 Agent 仅同步生效状态文字（ADR-005 状态、ADR-001/`tech-arch.md`/`INDEX.md` 生效标注）并另存 `accepted-snapshot/`，不改不可变 `submission-snapshot/` 与本次配对哈希；**验收通过本身不包含启动 `T-027`～`T-032` 的授权**，后续是否继续 5C 剩余任务由您另行决定。本轮本地 Git 提交与推送属您已授权的工作区检查点操作，不代表 L3 验收通过。
- **结论 / 用户反馈 / 通过时间**：已通过 / 用户明确原话「验收通过 M1-3-r3」，确认前端构建工具链精确版本修订（Vite 8.4.6、plugin-react 6.4.0、lucide-react 1.96.0、markdown-it 15.2.1、engines.node >=22.22.2）、ADR-005 转 已接受 及 ADR-001 相关子项部分取代生效 / 2026-12-25 17:38（UTC+8）
- **提交事件**：2026-12-25 13:44（UTC+8）按用户 2026-12-25 明确的 Vite 8 升级组合、engines 收紧与门控编排授权，将步骤 3 由 `已完成 + 已通过`（`M1-3-r2`）按回退规则转为 `进行中 + 未提交` 实施，`T-007` 退回 `开发中` 重验；完成全量门控、浏览器与后端回归、5180 运行版本替换核实、文档同步与不可变提交快照三方 SHA256 核对后，首次提交修订 `M1-3-r3` 验收，步骤 3 当前修订转为 `待验收 + 待结论`，`T-007` 恢复 `已完成`（关联历史已通过记录 [M1-3-r2](#m1-3-r2)，原结论与快照保留不改写）。冻结 PRD v0.7 哈希未变（`5d0668b3…0480`）。停在 `待验收 + 待结论` 门控等待用户 L3 结论，不代签，不自动进入 `T-027`。随后按用户「验证通过后本地提交并推送」授权执行 Git `commit` 与 `git push origin main`（工作区检查点入库，非阶段验收通过）。；2026-12-25 17:38（UTC+8） 验收通过事件：用户明确给出结论「验收通过 M1-3-r3」，本提交 `M1-3-r3` 正式验收通过，步骤 3 由 `待验收 + 待结论` 转为 `已完成 + 已通过`（当前生效修订为 `M1-3-r3` `v1.2`），ADR-005 由 `提议` 转 `已接受`，ADR-001 的 Vite 7 构建线及 `lucide-react 1.94.0`/`markdown-it 15.2.0` 版本子项被部分取代生效；历史已验收记录 `M1-3-r2` 的结论与快照继续原样保留。提交时不可变快照 `submission-snapshot/` 与验证报告保持原字节不变（上方材料子项中的 `SHA256：` 为提交时原始哈希，可在 `submission-snapshot/` 中精确回取；上方两项哈希配对验证证据的目标文件未改动），验收通过时的生效版本已另行归档至 `docs/test/evidence/M1/M1-3-r3/accepted-snapshot/` 并附 `manifest.json`。本次验收通过**不包含自动启动 5D 剩余 `T-033`～`T-039`、步骤 6 或执行 Git `add`/`commit`/`push` 的授权**。
- **验收生效快照**：验收通过时生效版本已归档至目录 `docs/test/evidence/M1/M1-3-r3/accepted-snapshot/`（按仓库相对路径镜像提交清单中的 23 个材料文件），哈希清单 [manifest.json](../test/evidence/M1/M1-3-r3/accepted-snapshot/manifest.json)（同时记录生效 `sha256` 与提交时 `submissionSha256`；生效状态同步仅改动验收相关状态文字与 `dev-info.md` 当前运行进程事实，不改任何精确版本、契约或验证结论）。

<a id="m1-5d-r2"></a>
### M1-5D-r2

- **里程碑/交付版本 / 技术阶段**：M1 / v1.0.0 / 步骤 5D（后端实现——因 `Bug-001` 监听绑定偏差局部回退修复后的修订提交，关联原已验收记录 [M1-5D-r1](#m1-5d-r1)）
- **提交时间 / 范围**：2026-12-25 20:32:00（UTC+8） / 步骤 5D 局部修复范围（`Bug-001` 方案 A）：`server/app/core/config.py`（`Settings` 纯配置化并设 `env_file_encoding="utf-8"`、新增 `host` 非空校验、`resolve_listen_address` 优先级解析与 `warn_non_loopback_host` 按最终生效地址多行告警）与新增标准启动入口 `server/app/__main__.py`（`python -m app`：在 uvicorn `Config` 前合并 CLI `--host`/`--port` 与 `Settings`、显式 `--env-file` 校验与 dotenv 加载、透传 `--reload`/`--reload-dir` 至 `uvicorn.run`），同步 `server/.env.example` 注释与本地忽略 `.env.dev`（键值原行未变、键集合一致），更新 `server/tests/test_config_logging_schemas.py` 并新增 `server/tests/test_startup_bind.py`，同步运行/部署/测试/环境文档（标准入口统一 `python -m app`）与新建 `docs/debug/bug-record.md`/`bug-index.md`。关联回退重验任务 `T-023`、`T-038`、`T-039`（均已按序 `开发中 → 已完成` 恢复）。
- **基线与验收材料**：
  - [prd.md](../prd/prd.md)：冻结 PRD v0.7（零改动，SHA-256 与 `M1-1-2-r7` 完全一致）；[api-contract.md](../tech/api-contract.md) `v1.2`、[tech-arch.md](../tech/tech-arch.md) `v1.2` 与 ADR-001～005：**本轮零修改**（本次修复为代码向已验收契约 2.2 节与 ADR-003 靠拢，不改契约与架构基线）。
  - [STEP-5D.md](tasks/M1/STEP-5D.md)（`T-023`/`T-038`/`T-039` 已追加并回填 `M1-5D-r2` 必验行；文末含 `M1-5D-r2` 局部回退重验记录；`M1-5D-r1` 历史验证结果原样保留）、[dev-info.md](../info/dev/dev-info.md)（`v1.5` 命令与配置运行事实）、[bug-record.md](../debug/bug-record.md) 与 [bug-index.md](../debug/bug-index.md)（`Bug-001`，`已解决`）。
  - 代码与配置（以行内代码路径列出并全部镜像入提交快照）：`server/app/core/config.py`、`server/app/__main__.py`、`server/.env.example`、`server/tests/test_config_logging_schemas.py`、`server/tests/test_startup_bind.py`。
  - 不可变提交快照目录：`docs/test/evidence/M1/M1-5D-r2/submission-snapshot/`（按仓库相对路径镜像上述材料、进度文件、STEP 与验证报告；快照内进度副本路径仅以代码路径给出避免被递归加载为活动进度分卷）；哈希清单 [manifest.json](../test/evidence/M1/M1-5D-r2/submission-snapshot/manifest.json)，三方 SHA-256 核对报告 `docs/test/evidence/M1/M1-5D-r2/submission-snapshot-verification.json`。
- **验证证据**：
  - 综合门控与真实冒烟汇总报告 [m1-5d-r2-verification.json](../test/evidence/M1/M1-5D-r2/m1-5d-r2-verification.json)（`allChecksPassed=true`，SHA-256 见 `submission-snapshot/manifest.json` 对应条目；原始命令日志与可复跑脚本位于 `docs/test/evidence/M1/M1-5D-r2/logs/` 与 `scripts/run_m1_5d_r2_gates.py`）。
  - **后端全量质量门控与结构/依赖边界（全部 exit 0）**：`uv sync --frozen` 且 `pyproject.toml`/`uv.lock` SHA-256 前后零变化（沿用 `M1-5D-r1` 已验证 0 漏洞审计基线，未新增任何依赖）；`ruff check .` exit 0、`mypy app`（strict **36 文件**）exit 0、`pytest -W error::DeprecationWarning` **198/198 通过**（含 `test_startup_bind.py` 新增 6 项，0 弃用警告）；AST 边界检查 0 越界、0 全局 `code→status` 字典、0 循环依赖；`.env.example` 与本地 `.env.dev` 7 键完全一致且 `.env.dev` 被忽略。
  - **真实子进程 socket 绑定回归（`Bug-001` 修复核心证据，`netstat` 监听表 + HTTP 实测）**：① 仅 `--env-file` 指定 `W2M_PORT` 不传 `--port` 时真实监听该 `W2M_PORT`（非 `8000`/`18080`）；② CLI `--port` 覆盖 `W2M_PORT`（仅监听 CLI 端口，`W2M_PORT` 端口无监听）；③ CLI `--host 0.0.0.0` 真实监听非回环且打印含「无登录鉴权/局域网/内网」多行告警（原漏报消除）；④ `W2M_HOST=0.0.0.0` + CLI `--host 127.0.0.1` 仅监听回环且无告警（原误报消除），仅设 `W2M_HOST=0.0.0.0` 不传 `--host` 时真实绑定 `0.0.0.0` 并告警（契约 2.2/ADR-003 达成）；⑤ 非法参数/缺失 `--env-file` 退出码 `2` 不绑端口，端口冲突退出码 `3` 不自动递增。所有自启测试进程树停止后 0 残留、端口全部释放。
  - **独立真实端口冒烟与固定端口保护**：动态端口 `13605` 上 `python -m app --env-file` 监听 `127.0.0.1`、health 延迟 **0.82ms**（≤200ms）、安全头/缓存策略/SPA 深链/未知 API 四键 JSON 404 全过、5 个接口端到端通过（回环 `allowPrivate` 200、默认 SSRF 403、ZIP→API-5 字节一致、图片下载→API-5 字节一致、0 字节 400 `EMPTY_FILE`），WorkingSet **63.61MB**（≤150MB），停止后干净释放。在在线 `18080`（用户 PID `2864`）运行时执行无参 `python -m app`，进程以退出码 `3` 因地址占用报错退出，**未自动递增 `18081`、未终止 PID `2864`**，`18080` 与 `5180` 全程保持健康 200。
  - **前端与冻结基线零回归**：`web/src`、`package.json`、两份锁/工作区配置、`server/pyproject.toml`、`uv.lock`、PRD、`api-contract.md`、`tech-arch.md`、ADR 及 `M1-5D-r1` 全部历史证据/快照相对 `HEAD` 零改动（PRD SHA-256 不变）；前端 `tsc`/`eslint` exit 0、Vitest **178/178** 通过。另沉淀 1 条跨项目脱敏经验至全局库 `deployment/EXP-20261225-2030-001`（`证据强度：单次验证`）。
- **任务核对**：5D `T-022`～`T-026`、`T-033`～`T-039` 共 **12/12 个任务状态均为 `已完成`**（`T-023`/`T-038`/`T-039` 已按 `已完成 → 开发中 → 已完成` 正常回退与恢复流转，`project-progress.md` 任务表与 `STEP-5D.md` 一致）；累计任务池 **39/52 已完成**，步骤 6～9 `T-040`～`T-052` 共 **13 个保持 `待开发`**（0 个开发中）。`Bug-001` 缺陷代码与 L1/L2 回归已闭环（`已解决`）。
- **剩余风险与未验证项**：
  1. **L3 业务验收待结论**：当前仅完成修复与 L1/L2 客观重验，5D 阶段当前修订 `M1-5D-r2` 须您本人确认；在您 L3 通过前，5D 不恢复 `已完成 + 已通过`，正式生效后端基线地位以 `project-progress.md` 为准。
  2. **标准入口边界（设计取舍）**：`W2M_HOST`/`W2M_PORT` 与入口告警由标准入口 `python -m app` 统一保证；若人为绕过入口直接执行原生 `uvicorn app.main:app` 且省略 `--host`/`--port`，仍会走 uvicorn 自身默认（`127.0.0.1:8000`）且不触发入口告警。已在 `dev-info.md`、README、部署文档明确统一使用 `python -m app`（原生显式 `--host`/`--port` 仅留测试夹具兼容）。
  3. **下游阶段未执行**：跨端正式汇合整合（步骤 6）、跨模块联调（步骤 7）、71 场景整版测试/性能/专项安全（步骤 8）及 Windows 无头会话 `--reload` 上游 `CTRL_C_EVENT` 边界维持 `M1-5D-r1` 已披露结论，本轮未改变。当前工作区全部改动（含上轮巡检文档与本轮修复）**均未执行 Git `add`/`commit`/`push`**。
- **请用户判断**（仅 L3 业务与基线接受判断，L1/L2 客观检查已由 Agent 独立完成）：
  1. **是否确认 `Bug-001` 修复符合预期并通过 5D 修订验收**：即标准入口 `python -m app` 下 `W2M_HOST`/`W2M_PORT` 驱动实际监听、显式 CLI 优先、非回环告警按最终生效地址零误报漏报，接受「后端运行统一使用 `python -m app` 入口」这一使用方式。您可在终端实测（无需停止当前 `18080`，可用任一空闲端口如 `--port 18082` 试后停止）：`cd server; uv run --locked python -m app --port 18082`；或设 `$env:W2M_HOST="0.0.0.0"` 后试 `python -m app --host 127.0.0.1` 对比告警行为（测完关闭该测试进程）。
  2. **验收结论回复方式**：确认通过请明确回复 **「验收通过 5D」** 或 **「验收通过 M1-5D-r2」**；通过后 5D 恢复 `已完成 + 已通过`、`M1-5D-r2` 成为当前正式生效后端实现基线并另存 `accepted-snapshot/`。本次修复授权**不包含**自动进入步骤 6、不包含 `git push`；如需本地入库或推送请一并明确说明。
- **结论 / 用户反馈 / 通过时间**：已通过 / 用户原话「验收通过 M1-5D-r2」（明确针对 `M1-5D-r2` 给出 L3 通过结论） / 2026-12-25 21:47:52（UTC+8）
- **提交事件**：2026-12-25 20:20:11（UTC+8）按用户「按方案 A 修复 W2M_HOST/W2M_PORT 监听绑定偏差」授权与「回退失效」规则将 5D 从 `M1-5D-r1`（`已完成 + 已通过`，历史保留）回退为 `进行中 + 未提交`，`T-023`/`T-038`/`T-039` 退回 `开发中`、下游 6～9 临时 `阻塞 + 未提交`，登记 `Bug-001`；完成代码修复与任务级验证后三任务按依赖顺序恢复 `已完成`，于 20:26 全量门控、真实动态端口冒烟与冲突验证一次全过，新建 `submission-snapshot/` 并核对源文件、快照与 manifest 三方 SHA-256 一致后提交 `M1-5D-r2`，阶段 5D 转为 `待验收 + 待结论`，下游步骤 6～9 按规则 4 恢复 `待启动 + 未提交`（前置仍须 `M1-5D-r2` L3 通过及用户明确启动授权），停在门控不代签。关联 [M1-5D-r1](#m1-5d-r1)。
- **L3 验收落盘与生效快照（2026-12-25 21:47:52 UTC+8）**：用户明确给出「验收通过 M1-5D-r2」，本条记录结论为 `已通过`，5D 阶段恢复 `已完成 + 已通过`，`M1-5D-r2` 成为当前正式生效后端实现基线（历史 [M1-5D-r1](#m1-5d-r1) 原已通过结论继续作为历史基线保留）。验收落盘前已核验后端代码与配置（`server/` 5 个文件）SHA-256 与本修订 `submission-snapshot/` 完全一致；验收落盘后的生效文件另行归档至 `docs/test/evidence/M1/M1-5D-r2/accepted-snapshot/`（附 `manifest.json`，见 [生效快照清单](../test/evidence/M1/M1-5D-r2/accepted-snapshot/manifest.json)，代码路径写入快照说明不覆盖原快照），提交时 `submission-snapshot/` 与 `submission-snapshot/manifest.json` 保持不可变原字节不动。L3 结果与一致性核验记录见 [acceptance-l3-result.json](../test/evidence/M1/M1-5D-r2/acceptance-l3-result.json)。授权边界：本次回复仅构成 `M1-5D-r2` 阶段 L3 验收通过，**不构成启动步骤 6、Git `add`/`commit`/`push` 或修改前端健康轮询小瑕疵的授权**。

<a id="m1-5d-r1"></a>
### M1-5D-r1

- **里程碑/交付版本 / 技术阶段**：M1 / v1.0.0 / 步骤 5D（后端实现——整阶段首次提交验收，覆盖全部 12 个 5D 任务与全部 5 个契约接口）
- **提交时间 / 范围**：2026-12-25 18:32:21（UTC+8） / 步骤 5D 全部范围（URL 段 `T-022`～`T-026` 已验收任务级成果复核 + 本轮新增 `T-033`～`T-039`：`TempStore` 受控临时存储与复制式缓存、ZIP/MHTML 安全解析规则与 API-3 文件解析、图片魔数与 SVG 安全规则与 API-4 图片批量下载、API-5 资源读取/安全与限体中间件/SPA 托管/`main.py` 生命周期总装、`.env.example` 与后端全量收口门控及真实端口冒烟）。本轮授权依据为用户原话「启动 5D 剩余」，前置 5C `M1-5C-r1` 与步骤 3 `M1-3-r3` 均已在启动前经用户 L3 验收通过。
- **基线与验收材料**：
  - [docs/prd/prd.md](../prd/prd.md)：冻结 PRD v0.7（零改动），SHA256：`5d0668b3a0d640a84784837504ef084030889c73afe8d6b05cdfb20b0e0fc480`
  - [api-contract.md](../tech/api-contract.md)：冻结 API 契约 v1.2（零改动），SHA256：`4750fbb685cb4cf12493f55ebfcac3b5733e7345f5b12e567c8f09f94f7a98e6`
  - [tech-arch.md](../tech/tech-arch.md)：已验收技术架构 `v1.2`（`M1-3-r3`）与 [STEP-5D.md](tasks/M1/STEP-5D.md)（当前生效文件：12 个 5D 任务验证表全部回填实测结果并含验收记录链接；验收生效版 SHA256：`51526b4a01695d48127a4a08ea7df729f3dcf87751752bf9a56494ecf49f24e9`，提交时快照内副本 SHA256 见提交 `manifest.json`）
  - 代码与配置（以行内代码路径列出，全部镜像入下方不可变提交快照）：`server/app/` 全部后端模块（`domain/` 纯规则无 FastAPI、`services/` 用例编排、`api/` 薄路由与异常封装、`main.py` 总装）、`server/tests/` 测试与夹具、`server/pyproject.toml` 与 `server/uv.lock`（未变）、`server/.env.example`（`server/.env.dev` 为本地忽略文件不入库）
  - 不可变提交快照目录：`docs/test/evidence/M1/M1-5D-r1/submission-snapshot/`（按仓库相对路径镜像进度、STEP、基线文档、后端代码/测试与验证报告；快照内进度副本仅以代码路径给出，不建 Markdown 链接避免被递归加载为活动分卷）；哈希清单 [manifest.json](../test/evidence/M1/M1-5D-r1/submission-snapshot/manifest.json)，外部核对报告 `docs/test/evidence/M1/M1-5D-r1/submission-snapshot-verification.json`。
  - 验收通过生效快照：目录 `docs/test/evidence/M1/M1-5D-r1/accepted-snapshot/`（按仓库相对路径镜像 98 个材料文件），清单 [manifest.json](../test/evidence/M1/M1-5D-r1/accepted-snapshot/manifest.json)（同时记录 `sha256` 与提交时 `submissionSha256`，区分提交快照与验收生效快照）。
- **验证证据**：5D 整阶段综合质量与验证报告 [m1-5d-verification.json](../test/evidence/M1/M1-5D-r1/m1-5d-verification.json) SHA-256=210a542b6bb5ecfe0dfb6e7faf8b2c16f08068337918aeb7f8f140d560dddd1f；真实 127.0.0.1:18080 进程冒烟与干净停止报告 [t039-real-port-smoke.json](../test/evidence/M1/M1-5D-r1/t039-real-port-smoke.json) SHA-256=511a34df6c7c64c09ee6cb2a84c6110a0070bec9c92f891ea41bb9af7fb192fa
- **验证详情补充**（原始命令输出、测试与冒烟报告均持久归档于 `docs/test/evidence/M1/M1-5D-r1/`）：
  - **后端全量质量门控（全部 exit 0）**：`uv sync --frozen`（`pyproject.toml`/`uv.lock` SHA256 前后零变化）、`ruff check .`、`mypy app`（strict 35 个源文件）、`pytest -W error::DeprecationWarning` **192/192** 通过（含 0 字节 HTTP 400、并发乱序保序、SSRF/Zip Slip/SVG XXE、100MB/deadline 限额、取消零 `.part` 等 5D 新增 79 个测试）；依赖树核对无 `cryptography` 与 Pillow 且所有已装包均在锁文件；`uvx pip-audit==2.10.1` 对全量与生产 `--no-dev` 隔离环境均返回 `No known vulnerabilities found`（报告见 `t039-gates-summary.json`、`t039-pip-audit-all.txt`、`t039-pip-audit-prod.txt`）。
  - **真实进程与契约冒烟**：非 reload 单服务进程在固定 `127.0.0.1:18080`（非 `0.0.0.0`）实测 `/api/v1/health` 200 三字段 **20.95ms（≤200ms）**、WorkingSet **58.48MB**（≤150MB）、`nosniff`/`Referrer-Policy: no-referrer`/非空 `X-Request-Id`、页面 `X-Frame-Options: SAMEORIGIN`、无 restrictive `img-src` CSP、未知 API 四键 JSON `404 NOT_FOUND`；5 接口在真实端口端到端通过（API-2 本地回环抓取与 SSRF 拒绝、API-3 ZIP 解析→API-5 字节一致、API-4 图片下载→API-5 字节一致、空文件 400 `INVALID_PARAMS`/`EMPTY_FILE`）；停止后无 `spawn_main` 残留且 `18080` 释放。
  - **结构边界与前端零回归**：后端 AST 导入核对（`domain/` 不依赖 FastAPI/httpx/services/api、`services/` 不依赖 FastAPI/api、`schemas/` 不依赖 services/domain/api、无全局 code→status 映射字典）0 越界、模块依赖图 0 环（`structure-check-5d.json`）；前端 5C `web/src`、包清单与锁文件相对 `HEAD` 零改动，复跑 `tsc --noEmit`、`eslint .`、`vitest run` 全 exit 0（178/178 通过，日志 `t039-fe-*.log`）。
- **任务核对**：5D `T-022`～`T-026` 与 `T-033`～`T-039` 共 **12/12 个任务状态均为 `已完成`**，`STEP-5D.md` 对应验证表必验行全部回填实测结果与持久证据、无「未验证」残留；累计任务池 **39/52 已完成**，步骤 6～9 `T-040`～`T-052` 共 **13 个保持 `待开发`**（0 个开发中）。
- **验收前独立复核记录**（2026-12-25 19:26:54（UTC+8），用户指令原话「检查验收5D」触发 `25-quick-commands.md` 指令二自动验收复核）：本轮为 Agent 按授权执行的 L1/L2 检查与闭环核验，**非用户本人 L3「已通过」声明**，因此未代签，`M1-5D-r1` 继续保持 `待验收 + 待结论`。复核报告 [acceptance-recheck-5d.json](../test/evidence/M1/M1-5D-r1/acceptance-recheck-5d.json)（普通证据链接，未作快照 SHA-256 配对；原始命令日志在 `acceptance-recheck/` 下），结果 **37/37 项通过、闭环结论：已闭环（缺口 0），L1 技术验收与 L2 功能验收均通过**：
  - **任务维度**：5D 12/12 任务均为 `已完成`；`STEP-5D.md` 35 行验证记录无「未验证」残留且全部本地证据链接指向真实存在文件；`submission-snapshot/` 内 98 项文件哈希与 manifest 完全一致，`server/` 源码相对提交时点**零漂移**。
  - **全局维度（重跑非引用旧报告）**：冻结 PRD SHA256 未变（`5d0668b3...`），PRD/`api-contract.md`/原型/`pyproject.toml`/`uv.lock`/前端包清单与锁文件相对 Git 零 diff；后端重跑 `ruff check .`、`mypy app`（strict 35 文件）、`pytest -W error::DeprecationWarning` **192/192** 全 exit 0；AST 结构边界 0 越界、0 全局状态映射字典、0 循环依赖；5C `web/src` 零改动且 `tsc`/`eslint`/`vitest` 重跑全 exit 0（178/178）。
  - **用户要求维度与 L2 真实运行链路**：全程复用用户自行在 `127.0.0.1:18080` 启动的 `--reload` 后端实例（验收前后监听 PID 均为 `2864`，未停止未重启）与 `5180` Vite 代理，在真实 HTTP 上完成 26 项 L2 检查：`health`（10～23ms、三字段、安全头与精确 CORS 拒绝 evil Origin、预检通过）、`/fetch`（本地回环显式授权 200 中文正文、强制 GBK 解码正确、默认 `allowPrivate=false` 403 `SSRF_BLOCKED`、`file://` 400 `UNSUPPORTED_PROTOCOL`）、`/files/parse`（HTML 空 `baseUrl`+`NO_BASE_URL` 与 canonical 优先级、ZIP 与 MHTML `cid:` 内嵌图映射且经 API-5 字节一致、0 字节 400 `EMPTY_FILE`、Zip Slip 400 `ZIP_SLIP_DETECTED`、多余表单/非法 `forcedCharset` 422、约 21MB 超限 413 `PAYLOAD_TOO_LARGE`）、`/images/download`（`data:` 11 字段与 summary 恒等、慢/快/中并发完成乱序下返回顺序严格一致、图片通道 SSRF 拦截与部分失败、危险 SVG `SVG_UNSAFE` 与假图 `NON_IMAGE_CONTENT` 拒绝、相同 URL 缓存 `fromCache=true` 且独立 `resourceId`、`sourceType=resource` 零外网复用忽略干扰 `url`、空批 400 `BATCH_EMPTY`、>200 400 `BATCH_ITEMS_EXCEEDED`、重复 `clientKey` 422）、`/resources/{resourceId}`（非法 ID 400 `INVALID_RESOURCE_ID` 与不存在 404 `RESOURCE_NOT_FOUND` 区分、`If-None-Match: *` 仍 200 不 304、MIME/nosniff/inline 头正确）、同源 SPA（`/` XFO SAMEORIGIN/no-cache、`/assets/*.js` immutable、深链回退 HTML、未知 `/api` JSON `NOT_FOUND`）、`5180` Vite 代理端到端透传全部通过。所有非 2xx JSON 错误体严格符合契约 2.4 `{error:{code,message,details,requestId}}` 且 `error.requestId` 与响应头 `X-Request-Id` 一致。另用 **无痕模式** Chrome（`--headless=new --incognito` + 独立临时 `user-data-dir`，测后已清理）实测 `http://127.0.0.1:5180`：工作台根节点正常渲染且健康徽标显示**「后端已连接」**。
  - **复核过程勘误留痕（仅脚本断言口径，非后端缺陷）**：首轮复核脚本曾按记忆中的「顶层平铺 4 键」断言错误体，导致 10 个错误分支报 `code: null`（其 HTTP 状态码实际全部正确）；对照冻结 `api-contract.md` 第 2.4 节与 `domain/errors.py` 核实契约规定结构为 `{"error":{code,message,details,requestId}}`（后端实现与前端 `client.ts` 解析均一致无误），修正复核脚本为严格校验外层 `error` 包装与内层 4 键后，**未改动任何后端业务代码或已提交快照文件**，重跑 37 项全过。
- **剩余风险与未验证项**：
  1. **L3 业务验收待结论**：当前仅完成 L1/L2 客观验证，5D 整阶段业务与基线接受须您本人确认（不代签）。
  2. **未与前端完整页面联调**：API-3/4/5 虽已上线并经独立真实冒烟与 ASGI 契约测试，但「用户在前端导入本地文件→点选/预览→下载图片→导出离线包」的真实跨端链路属**未启动的步骤 6**（`T-041`/`T-042` 等），须 5D 验收通过后另行授权整合。
  3. **`18080` 当前已释放未常驻**：遵循 T-039 验证表「停止后无 `spawn_main` 残留且 18080 释放」标准，冒烟结束后后端进程已停止。前端 `5180` 仍在线，未启动后端时访问前端的真实接口会失败（粘贴 HTML/内置示例本地转换可用）；试用完整功能前请先启动后端。
  4. **Windows 无头会话 `--reload` 热替换边界（已实测披露）**：在无头非交互测试会话以脚本子进程启动 `uvicorn --reload` 时，`watchfiles` 能捕获文件变更并触发 `Reloading...`（监控生效），但 uvicorn 0.58 在 Windows 发送的 `CTRL_C_EVENT` 对非 `CREATE_NEW_PROCESS_GROUP` 的 `multiprocessing` spawn 子进程不被投递（Win32 `GenerateConsoleCtrlEvent` 返回成功但实际不送达），导致 `restart()` 的 `process.join()` 挂起、未在无头会话中观察到 worker 完成热替换。该会话进程树经精确 PID 停止后 **0 `spawn_main` 残留、`18080` 干净释放**；正式运行交付形态为非 `--reload` 单进程（ADR-003），不受此边界影响。
  5. **后续阶段范围外未验证项与未入库状态**：PRD 全部 71 个 Given/When/Then 场景、H-18 基准集、北极星指标与性能/压力/专项安全测试属步骤 8 未执行；本轮 5D 全部新增代码与验收材料**尚未执行 Git 提交/推送**（保留在工作区，已验收不可变快照已固定哈希）。
- **请用户判断**（仅 L3 业务与基线接受判断，L1/L2 客观检查已由 Agent 独立完成）：
  1. **是否确认 5D 后端实现整阶段验收通过**：确认全部 5 个契约接口、受控临时资源与图片/文件安全规则、同源托管与安全头、`dev-info.md` 与 `.env.example` 配置基线达到预期。如需先在线体验完整链路（含文件上传导入与图片下载），可回复「启动后端」让我启动 `18080`（或直接自行运行 `cd server; uv run uvicorn app.main:app --host 127.0.0.1 --port 18080`），再到 `http://127.0.0.1:5180` 实测后给结论。
  2. **是否知悉并接受上述已披露边界**：`18080` 当前已释放、无头环境 `--reload` worker 热替换挂起的 Windows 上游边界（正式非 reload 运行不受影响），以及步骤 6 真实整合与步骤 8 整版测试尚未执行。
  3. **验收结论回复方式与门控**：确认 5D 通过请明确回复 **「验收通过 5D」**（或「验收通过 M1-5D-r1」）；如需修改请说明具体项。5D 通过后若您希望立即进入前后端整合，请同时明确回复是否授权启动步骤 6；在获明确授权前 Agent 不自动启动步骤 6、不执行 Git `commit`/`push`。
- **结论 / 用户反馈 / 通过时间**：已通过 / 用户明确原话「验收通过 5D，并提交」，确认 5D 后端实现整阶段（M1-5D-r1，含 T-022～T-026、T-033～T-039 共 12 个任务、全部 5 个契约接口与 SPA 同源托管）及已披露边界（步骤 6 跨端整合与步骤 8 专项测试留待后续阶段、Windows 无头 --reload 热替换边界）验收通过 / 2026-12-25 19:40（UTC+8）
- **提交事件**：2026-12-25 18:32:21（UTC+8） 完成 `T-033`～`T-039` 全部实现与任务级流转（全部按 `待开发 → 开发中 → 已完成` 顺序逐个回填验证表与持久证据），核对 5D 12 个任务全部 `已完成` 并跑通后端全量门控、结构边界检查、前端 5C 零改动回归与真实 `127.0.0.1:18080` 进程冒烟，生成 `docs/test/evidence/M1/M1-5D-r1/submission-snapshot/` 不可变提交快照与 `manifest.json`（源文件、快照文件与 manifest 三方 SHA-256 一致），首次提交 5D 整阶段验收 `M1-5D-r1`，阶段 5D 由 `进行中 + 未提交` 转为 `待验收 + 待结论`。本提交停在 `待验收 + 待结论` 门控，**不含进入步骤 6 整合或执行 Git `commit`/`push` 的授权**，不代签 L3。；2026-12-25 19:40（UTC+8） 验收通过事件：用户明确给出结论「验收通过 5D，并提交」，本提交 `M1-5D-r1` 正式验收通过，阶段 5D 由 `待验收 + 待结论` 转为 `已完成 + 已通过`，成为当前正式生效后端实现基线。提交时不可变快照 `submission-snapshot/` 与验证报告保持原字节不变（原 `SHA-256=` 配对继续有效，官方核对仍为 21 项）；验收通过时的生效版本已另行归档至 `docs/test/evidence/M1/M1-5D-r1/accepted-snapshot/` 并附 `manifest.json`。同时按用户「并提交」授权执行**本地 Git `git add`/`git commit`**（提交精确哈希以 `git rev-parse HEAD` 实测为准；用户未说推送，故**不执行 `git push`**），`accepted-snapshot/` 与全部交付代码/测试/证据随本次本地提交入库。**不包含启动步骤 6、推送远端或修改前端健康轮询小瑕疵的授权**。
- **后续回退注记（2026-12-25 20:20:11 UTC+8）**：上方用户 L3 结论「已通过」与通过时间 `2026-12-25 19:40（UTC+8）` 永久保留不改写，`submission-snapshot/` 与 `accepted-snapshot/` 原字节不动（本地提交 `8939565` 已固定）；因用户授权「按方案 A 修复 W2M_HOST/W2M_PORT 监听绑定偏差」修复 `Bug-001`，按 `22-stage-gates.md`「回退失效」将步骤 5D 当前修订转为 `进行中 + 未提交` 局部重验，`M1-5D-r1` 作为历史基线保留而不再代表修复后的当前工作区代码状态，后继修订为 [M1-5D-r2](#m1-5d-r2)。

<a id="m1-5c-r2"></a>
### M1-5C-r2

- **里程碑/交付版本 / 技术阶段**：M1 / v1.0.0 / 步骤 5C（前端实现——因 `Bug-002` 开发态健康轮询瑕疵局部回退修复后的修订提交，关联原已验收记录 [M1-5C-r1](#m1-5c-r1)）
- **提交时间 / 范围**：2026-12-25 22:03:18（UTC+8） / 步骤 5C 局部修复范围（`Bug-002`，对应任务 `T-019`）：仅修改 `web/src/state/sessionController.ts`（新增 `healthDisposeTimer` 与 `cancelPendingHealthDispose`：`dispose()` 将健康请求 `abort` 延迟到 `setTimeout(..., 0)` 并在触发时校验 `!healthPollingActive`；`checkHealthInternal()` 入口先撤销该待执行延迟取消，使 StrictMode 同步重挂载正常复用未被取消的在途请求 #1；真实卸载 timer 执行 `abort` 并清空 `healthInflight`；`stopHealthPolling()` 同步清理 `healthInflight`）与 `web/src/state/sessionController.test.ts`（新增 1 条可控 pending Promise 的 StrictMode 同步重挂载与真实卸载测试）；文档同步清理已过期 `ERR_ABORTED` 描述、回填进度与 Bug 记录。关联回退重验任务 `T-019`（已按 `已完成 → 开发中 → 已完成` 恢复）。
- **基线与验收材料**：
  - [prd.md](../prd/prd.md)（PRD v0.7 冻结零改动）、[api-contract.md](../tech/api-contract.md) `v1.2`、[tech-arch.md](../tech/tech-arch.md) `v1.2` 与 ADR：**零改动**；后端 `server/`、`server/pyproject.toml`/`uv.lock` **零改动**；`package.json`/锁文件与 UI 结构/视觉 token **零改动**。
  - [STEP-5C.md](tasks/M1/STEP-5C.md)（`T-019` 验证表已追加并回填 `M1-5C-r2` 必验行；文末含 `M1-5C-r2` 局部回退重验记录；`M1-5C-r1` 历史验证结果原样保留）、[dev-info.md](../info/dev/dev-info.md)（运行检出状态同步）、[bug-record.md](../debug/bug-record.md) 与 [bug-index.md](../debug/bug-index.md)（`Bug-002`，`已解决`）。
  - 代码与测试（行内代码路径列出并镜像入快照）：`web/src/state/sessionController.ts`、`web/src/state/sessionController.test.ts`。
  - 不可变提交快照目录：`docs/test/evidence/M1/M1-5C-r2/submission-snapshot/`（按仓库相对路径镜像上述材料与验证报告，快照内进度副本路径以代码路径给出）；哈希清单 [manifest.json](../test/evidence/M1/M1-5C-r2/submission-snapshot/manifest.json)，三方 SHA-256 核对报告 `docs/test/evidence/M1/M1-5C-r2/submission-snapshot-verification.json`。
- **验证证据**：
  - **测试先行失败复现（修复前同断言）**：[t019-bug002-repro-fail.log](../test/evidence/M1/M1-5C-r2/logs/t019-bug002-repro-fail.log)——未修复代码在 `sessionController.test.ts:776` 失败：`AssertionError: expected true to be false`（同步 `startHealthPolling() → dispose() → startHealthPolling()` 后 `signals[0].aborted === true`，且未发新请求复用了已取消 Promise），13 项中恰新增 1 项失败、其余 12 项通过（exit 1）。
  - **修复后同一测试与全量门控全部通过（断言未放宽）**：[t019-bug002-repro-pass.log](../test/evidence/M1/M1-5C-r2/logs/t019-bug002-repro-pass.log)（目标测试 13/13 通过 exit 0）；全量门控日志：[tsc.log](../test/evidence/M1/M1-5C-r2/logs/tsc.log)（`tsc --noEmit` exit 0）、[eslint.log](../test/evidence/M1/M1-5C-r2/logs/eslint.log)（`eslint .` exit 0）、[vitest-all.log](../test/evidence/M1/M1-5C-r2/logs/vitest-all.log)（全量 **179/179 通过** exit 0，原 178 + 新增 1）、[vite-build.log](../test/evidence/M1/M1-5C-r2/logs/vite-build.log)（`vite build` exit 0，入口 `index` chunk gzip **306.08 kB** ≤ 800 KiB 预算，无外部 CDN）。Node 均经 `D:\nvm\v24.24.0` corepack pnpm 执行。
  - **真实 Chrome 无痕浏览器验证**（`--headless=new --incognito` + 独立临时 `user-data-dir` + `--disable-extensions` + 非本机 DNS 阻断，复用在线 `5180`/`18080` 不重启；报告 [browser-health-verify.json](../test/evidence/M1/M1-5C-r2/browser-health-verify.json)，`allPassed=true`；脚本 `docs/test/evidence/M1/M1-5C-r2/scripts/browser-verify.cjs`）：
    - **开发态 `http://127.0.0.1:5180`（StrictMode）**：首屏观察 6 秒窗口内 `/api/v1/health` 请求数 **2 次**（立即首检 1 次 + 5s 周期第 2 次，无取消重发、无 StrictMode 多刷）、`ERR_ABORTED` 日志 **0** 条、加载失败/取消请求 **0** 个、未捕获异常 **0**、控制台 error **0** 条；徽标 `[data-online="true"]`（显示「后端已连接」）首次变绿耗时 **737.4ms**（含 dev 模块编译加载；阈值 <1000ms，远优于原 ~5s 行为）。
    - **正式构建 `http://127.0.0.1:18080`（`web/dist` 同源托管）**：`ERR_ABORTED` **0** 条、失败/取消 **0** 个、6 秒内 health 请求 **2 次**、首次变绿耗时 **284.1ms**、未捕获异常 0。
    - **断连负向不回归**：CDP `Fetch.failRequest(ConnectionRefused)` 拦截 `/api/v1/health` 时徽标正确转为离线（`data-online="false"`，`offlineObserved=true`），解除拦截后自动恢复在线（`recoveredOnline=true`）——证明修复只消除了「模拟卸载误取消在途首检」，未削弱真实的后端离线检测能力。
  - **基线与快照完整性**：后端 `M1-5D-r2` 已通过且后端文件零改动；`M1-5C-r1` 提交/生效快照、`M1-5D-r2` 提交/生效快照均未修改（官方 `--verify-snapshots` 通过）。按回退规则验证后，下游步骤 6～9 从临时 `阻塞` 恢复为 `待启动 + 未提交`。
- **任务核对**：5C 全部 21 个任务（`T-007`～`T-021`、`T-027`～`T-032`）状态均为 `已完成`（`T-019` 已走完 `已完成 → 开发中 → 已完成` 流转，`project-progress.md` 与 `STEP-5C.md` 一致）；累计任务池 **39/52 已完成**，步骤 6～9 `T-040`～`T-052` 共 **13 个 `待开发`**（0 个开发中）。`Bug-002` 代码与 L1/L2 回归闭环（`已解决`）。
- **剩余风险与未验证项**：
  1. **L3 验收待结论**：当前仅完成修复与客观 L1/L2 验证，5C 阶段当前修订 `M1-5C-r2` 须您本人确认；在 L3 通过前 5C 不恢复 `已完成 + 已通过`（当前生效前端基线身份以本文件记录为准）。
  2. **回退临时影响已消除**：修复期间下游 6～9 曾按规则临时置 `阻塞`，验证通过后已恢复 `待启动 + 未提交`；后端 5D `M1-5D-r2` 保留 `已完成 + 已通过`（纯前端控制器内部定时清理调整，API 行为不变）。
  3. **其他既有边界不变**：候选诉求 `TODO-001`～`TODO-003` 保持 `待评估` 未动；跨端正式整合（步骤 6）、联调（步骤 7）与全量 71 场景/性能/专项安全（步骤 8）尚未执行；本轮 `M1-5C-r2` 工作区改动**未执行 Git `add`/`commit`/`push`**（本地与 `origin/main` 同步基线仍为 `23ac00c`）。
- **请用户判断**（仅 L3 业务与体验接受判断）：
  1. **请直接刷新 `http://127.0.0.1:5180` 试用确认**：按 `Ctrl+F5`（或无痕窗口打开）刷新 1～2 次，看浏览器 Console 是否还有 `/api/v1/health` 的 `net::ERR_ABORTED`、右上角后端徽标是否快速变绿（预期 1 秒内且无红色 `ERR_ABORTED`）；也可顺带验证断网/关后端时徽标仍会正常变灰提示。
  2. **验收结论回复方式**：满意请明确回复 **「验收通过 5C」** 或 **「验收通过 M1-5C-r2」**；通过后 5C 恢复 `已完成 + 已通过`、`M1-5C-r2` 成为当前正式生效前端实现基线并归档 `accepted-snapshot/`。本次修复授权**不包含**启动步骤 6、**不包含** Git 提交/推送；如需把这次前端小修也提交推送，请在回复验收时一并说明。
- **结论 / 用户反馈 / 通过时间**：已通过 / 用户原话「验收通过 M1-5C-r2，并提交推送」 / 2026-12-25 22:06:50（UTC+8）
- **L3 验收落盘与 Git 提交推送（2026-12-25 22:06:50 UTC+8）**：用户明确给出「验收通过 M1-5C-r2，并提交推送」，本条记录结论更新为 `已通过`，5C 恢复 `已完成 + 已通过` 并以 `M1-5C-r2` 为当前正式生效前端实现基线（历史 [M1-5C-r1](#m1-5c-r1) 原已通过结论与快照继续保留）。落盘前已核验 `sessionController.ts` 与 `sessionController.test.ts` SHA-256 与本修订 `submission-snapshot/` 完全一致；验收落盘后的生效文件已另行归档至 `docs/test/evidence/M1/M1-5C-r2/accepted-snapshot/`（附 [manifest.json](../test/evidence/M1/M1-5C-r2/accepted-snapshot/manifest.json)，提交时 `submission-snapshot/` 原字节未动），L3 结果与一致性核验记录见 [acceptance-l3-result.json](../test/evidence/M1/M1-5C-r2/acceptance-l3-result.json)。用户同一指令包含 Git 本地提交并推送授权：已按授权将全部本轮已验证工作区改动（含上轮修复后未提交的 `Bug-002` 代码/测试、文档与验收快照）执行 `git commit` 并快进推送至 `origin/main`（精确提交哈希以 `git rev-parse HEAD` 与 `origin/main` 实测为准）。**授权边界**：本指令仍**不包含启动步骤 6**；步骤 6 虽前置门控已全部满足，仍须用户另行明确指令授权后启动。
- **提交事件**：2026-12-25 21:59:14（UTC+8）按用户「先修健康轮询小瑕疵」授权与「回退失效」规则将 5C 从 `M1-5C-r1`（`已完成 + 已通过`，历史保留）回退为 `进行中 + 未提交`，仅 `T-019` 退回 `开发中`、下游 6～9 临时 `阻塞 + 未提交`，登记 `Bug-002`；22:00 测试先行复现失败（`t019-bug002-repro-fail.log`），最小修复后目标测试与全量门控（Vitest 179/179）及 Chrome 无痕实测全部通过，`T-019` 恢复 `已完成`，归档不可变 `submission-snapshot/` 并核对三方 SHA-256 一致后提交 `M1-5C-r2`，5C 转为 `待验收 + 待结论`，步骤 6～9 恢复 `待启动 + 未提交`，停在门控不代签。关联 [M1-5C-r1](#m1-5c-r1)。

<a id="m1-5c-r1"></a>
### M1-5C-r1

- **里程碑/交付版本 / 技术阶段**：M1 / v1.0.0 / 步骤 5C（前端实现——整阶段首次提交验收，覆盖全部 21 个 5C 任务与已确认的原型视觉映射方案）
- **提交时间 / 范围**：2026-12-25 17:25:39（UTC+8） / 依据用户 2026-12-25 选择方案 A 原话「A」的明确授权，完成：① 将已验收原型 `docs/prototype/styles.css` 的 67 项设计 token 与 368 条组件样式规则映射至生产 `web/src/styles/index.css`（`@layer components` + `@theme` + `.w2m-app` 图纸画布，剔除 `.state-lab` 调试器、无外部字体/CDN），生产组件统一复用原型类名；在 `STEP-5C.md` `T-032` 验证表增补第 4 行「与原型视觉还原核对」必验项（任务总数仍 52、T-032 原范围不扩大）。② 单 Agent 串行完成 `T-027`～`T-032`（均按 `待开发 → 开发中 → 已完成` 流转）并回填各任务验证表与调度证据。③ 完成 `T-032` 全量质量门控、真实 Chrome 无痕隔离主流程与原型 4 视口并排截图核对，将 5C 由 `进行中 + 未提交` 转为 `待验收 + 待结论` 提交整阶段验收。**严格不变项与边界**：冻结 PRD v0.7 及 SHA256 未变（5d0668b3a0d640a84784837504ef084030889c73afe8d6b05cdfb20b0e0fc480）；`docs/prototype/`、`design-spec.md`、`api-contract.md` 等 5B 已验收文件零改动、5B `已完成 + 已通过` 不回退；`M1-3-r3` 记录、结论、快照与 `t007-r3-verification.json`/`gate-results.json` 零改动（保持 `待验收 + 待结论`）；任务总数 52、任务范围与验收点不变；依赖清单与锁文件零改动；未启动 5D 剩余 `T-033`～`T-039` 或步骤 6；未执行 `git add`/`commit`/`push`。
- **基线与验收材料**：
  - [docs/prd/prd.md](../prd/prd.md)：冻结 PRD v0.7（本轮零改动），SHA256：`5d0668b3a0d640a84784837504ef084030889c73afe8d6b05cdfb20b0e0fc480`
  - [STEP-5C.md](tasks/M1/STEP-5C.md)：当前生效文件（21 个 5C 任务验证表全部回填实测结果并含验收记录链接；5C 验收通过后最新生效版 SHA256：`7c4fec49f8dd98fe1b9fed8baf8a0a051cd0a850d8d3e1680e6a7d66a22f3359`，提交时快照内副本 SHA256 见提交 `manifest.json`）（后续仅 T-007 卡同步 M1-3-r3 生效文字，5C 验收时点版本仍完整保存在 `M1-5C-r1/accepted-snapshot/`）
  - [docs/prototype/styles.css](../prototype/styles.css)：已验收原型样式只读来源（零修改），SHA256：`0e970f9f24fbefa37271c38c8dc596dc9d61f29c38e25d9f5f4a508a68e5d5cd`
  - [prototype-style-mapping.json](../test/evidence/M1/M1-5C-r1/visual-mapping/prototype-style-mapping.json)：原型 token 与组件规则映射清单，SHA256：`bcd5962ab9c7ea7fd5222b13658b3967a89d09914ae9b9e4961ecf848b8ef963`
  - 前置已验收设计基线：5A `M1-5A-r3`、5B `M1-5B-r2`（原型视觉对照基准）；Git 基准提交 `b4f8bf2ea3c20501e51e0f511c390193ea5a85ed`（本轮未提交 Git）。**不可变提交快照目录**：`docs/test/evidence/M1/M1-5C-r1/submission-snapshot/`（按仓库相对路径镜像进度、STEP、PRD、`t027`～`t032` 验证 JSON、门控与 Chrome 报告及前端交付源码；快照内进度副本仅以行内代码路径给出 `docs/test/evidence/M1/M1-5C-r1/submission-snapshot/docs/plan/project-progress.md`，不建 Markdown 链接以免被递归当作活动进度分卷）；哈希清单链接 [manifest.json](../test/evidence/M1/M1-5C-r1/submission-snapshot/manifest.json)。
  - 验收通过生效快照：目录 `docs/test/evidence/M1/M1-5C-r1/accepted-snapshot/`（按仓库相对路径镜像 52 个材料文件），清单 [manifest.json](../test/evidence/M1/M1-5C-r1/accepted-snapshot/manifest.json)（同时记录 `sha256` 与提交时 `submissionSha256`，区分提交快照与验收生效快照）。
- **验证证据**：5C 整阶段综合门控与验证报告 [t032-verification.json](../test/evidence/M1/M1-5C-r1/t032-verification.json) SHA-256=80d6027929bfd1dfd4284571a7fbbc202fad2b33f3939f29954de286518ff594；真实 Chrome 无痕走查与原型对照报告 [chrome-5c-walkthrough.json](../test/evidence/M1/M1-5C-r1/visual-mapping/chrome-5c-walkthrough.json) SHA-256=b80e32b167dcf6c7cc1f1a457bd37ca90920e870ac0b905757e6b0796ec266e8
- **验证详情补充**（原始命令日志、脚本与 JSON 均持久归档于 `docs/test/evidence/M1/M1-5C-r1/`）：
  - **L1 全量门控与打包**：在 Node `v24.24.0` 下执行 tsc `--noEmit`、eslint `.`、vitest `run`、vite `build` 全部 exit 0；Vitest **25 个测试文件 178/178 通过**（含新增 `export.test.ts` 12 项、`toolbar.test.tsx` 3 项、`feedback.test.tsx` 4 项、`overlay.test.ts` 3 项、`pickerLogic.test.ts` 2 项、`pickerOverlay.test.tsx` 3 项、`workbench.test.tsx` 4 项及全部 T-007～T-021 既有测试回归；原壳测试 2 处文件占位断言按任务卡授权更新为真实 `FileInputPanel`）。脚本解析 `web/dist/.vite/manifest.json` 计算入口静态闭包 gzip 为 **316071 B（308.66 KiB）≤ 819200 B 预算**；CodeMirror 独立 5 个异步 chunk 且静态闭包内 CodeMirror 为 0；产物 0 外部 CDN 静态资源引用；生产 `web/src` 源码 0 禁用 DOM 属性与脚本权限令牌字面；报告 [t032-gate-checks.json](../test/evidence/M1/M1-5C-r1/t032-gate-checks.json)。
  - **结构检查（`14-code-quality-rules`）**：`core/export` 无 React/UI 运行时依赖（仅纯 TS、DOM/Blob/fflate、`core/images`/`core/render` 复用及 `import type` 类型接口）；`components` 无 `core/pipeline` 直接依赖；依赖方向无环无越界；新增展示组件只接 props 回调或组装层 `controller` 调用，无通用控件按具体页面分派业务动作的新增越界（ESLint `no-restricted-imports`/`no-restricted-syntax` 全量 0 问题）。
  - **L1+L2 真实 Chrome 无痕走查**：运行中的 `http://127.0.0.1:5180`（Vite 8.4.6 热加载，PID `14008`）与 `18080`（PID `25480`），Chrome `--headless=new --incognito` + 独立临时 `user-data-dir` + `--disable-extensions` + `MAP * ~NOTFOUND, EXCLUDE 127.0.0.1`。两种方式覆盖：① **真实后端在线**（`/api/v1/health` 在线徽标、真实 `/api/v1/fetch` 内网默认 SSRF 安全拦截中文提示）；② **CDP Fetch 对未上线 API-3/API-4/API-5 注入契约 Mock**（5C Mock 驱动验证，非步骤 6 联调）跑通文件选择/上传解析成功→图片本地下载写入 `images/`→离线 ZIP 导出捕获字节经 `fflate.unzipSync` 独立解压验证本地引用集合与 ZIP 图片集合严格相等。另 Vitest 层 `WorkbenchPage` 亦注入 Mock `api` 验证整页集成。13/13 客观断言全 true：空态骨架与 4 示例零外网业务请求、三档与漏斗、左右视图、`onlyInScope` 与三色标记（浅灰点击只弹说明 0 状态修改、iframe 内覆盖节点 0、切源码清空）、点选正文锁定（非裸 body 选择器）+ 点选排除 + 红斜纹标记 + 撤销 + 全部重置保留手输 CSS + Esc 恢复、dirty 取消不覆盖手改、真实 `.md` 下载字节无 BOM 全 LF、单 HTML 0 script/0 `images/`、抽屉 540px ≤560px；iframe 任何状态均无脚本权限令牌；未捕获 JS 异常 **0**、console error **0**、外部非图片业务请求 **0**（预览 `<img>` 的在线图片 URL 请求全部被 DNS 规则拦截为加载失败、零外部 TCP 连接，证据在 `externalImageBlockedEvents`）。
  - **原型视觉还原核对（第 4 行）**：`index.css` 覆盖原型 67/67 项 token、0 缺失、0 `.state-lab` 规则、0 外部字体/CDN。同一无痕 Chrome 实例在 1920×1080、1440×900、1280×800、900×800 四视口分别截取生产与 `docs/prototype/index.html` 同名状态图（空态、完整工作台/智能正文、抽屉、点选排除、导出弹窗、图片明细等，PNG 按 `.gitignore` 不入库，本地目录 `docs/test/evidence/M1/M1-5C-r1/visual-mapping/screenshots/`）。Agent 已用读图工具逐张比对：顶栏、命令台三输入、5 格单行眉标工具条与主按钮、漏斗条、01/02 铭牌面板与图例、抽屉分组表单与限宽、画廊缩略图卡片在视觉上与原型一致。有意差异：原型 `state-lab` 不交付、生产空 URL 输入框、T-008 真实示例标题、抽屉按 T-028 限宽 540px（原型 620px）、`onlyInScope=true` 时按契约隐藏标记开关、空态多一行 30px 高三输入快捷按钮。用户 L3 视觉并排确认随本次验收提交。
- **受影响与未受影响范围核对**：步骤 1-2（PRD v0.7）、4、5A、5B 保持 `已完成 + 已通过`（5B 原型/设计契约零改动，视觉映射仅在 5C 生产 CSS 与组件类中消费原型，不回退 5B）；步骤 3 修订 `M1-3-r3` 保持 `待验收 + 待结论` 不动（5C 在其待验收知情下经用户方案 A 授权先行完成实现）；5D URL 段 `T-022`～`T-026` 已完成部分保持不动，5D 阶段整体保持 `进行中 + 未提交` 且 `T-033`～`T-039` 未启动；步骤 6～9 保持 `待启动 + 未提交`（步骤 6 准入同时受步骤 3 与 5C 验收状态门控）。
- **任务核对**：任务总表 `T-001`～`T-032` 共 **32 个 `已完成`**（其中 5C `T-007`～`T-021` 15 个 + `T-027`～`T-032` 6 个 = **21/21 个 5C 任务 `已完成`**；前置 5A 3 个、5B 3 个、5D URL 段 5 个均 `已完成`），任务总数 **52**，累计完成率 **32/52（61.5%）**；`T-033`～`T-052` 共 **20 个 `待开发`**，0 个开发中；`STEP-5C.md` 全部 21 个 5C 任务验证表第 6 列均已回填实测结果（无未验证残留），各任务证据 JSON 与日志归档于 `docs/test/evidence/M1/M1-5C-r1/`（`t027-verification.json`～`t031-verification.json` 各自独立，不覆盖历史报告）。
- **剩余风险与未验证项**：① 5C 尚未获用户 L3 验收，步骤 3 `M1-3-r3` 也仍待用户 L3 结论，二者均不代签；② 后端文件解析/图片批量下载/临时资源读取接口尚未开发（5D `T-033`～`T-038`），真实后端联调只能在 5C 通过并启动 5D 剩余后于步骤 6 收口，本轮文件/图片成功路径以注入 Mock 与 Chrome 契约 Mock 验证；③ 真实 URL 公网抓取链路已在先前 `T-026` 验证，本轮 DNS 全阻断环境未重跑外网抓取（重测了健康检查与内网 SSRF 拦截）；④ PRD 全部 71 个 Given/When/Then 场景、H-18 基准集、50,000 节点性能与步骤 8 安全专项未在本阶段执行；⑤ 本地产物截图 PNG 不入 Git，跨机查看需本地持久目录或复跑脚本。
- **请用户判断**（仅 L3 业务、视觉与基线接受判断，L1/L2 客观检查已由 Agent 独立完成）：
  1. **是否确认 5C 前端实现整阶段验收通过（含原型视觉还原）**：可直接刷新 `http://127.0.0.1:5180` 体验完整工作台，并与 `docs/prototype/index.html` 并排对照（重点看空态主骨架、工具条、左右面板、抽屉与弹窗样式是否达到预期）。
  2. **是否知悉并接受的当前边界**：文件解析与批量图片下载在后端 5D 剩余任务（`T-033`～`T-039`）完成前，真实后端在线时接口返回 404（前端已有错误提示与恢复路径，粘贴 HTML 与内置示例全链路立即可用）；5C 验收通过后是否按任务池顺序启动 5D 剩余任务（另：步骤 3 修订 `M1-3-r3` 也仍在等您的 L3 结论，可在本轮一并给出「验收通过 M1-3-r3」或修改意见）。
  3. **验收结论回复方式**：确认 5C 通过请明确回复「验收通过 5C」（或「验收通过 M1-5C-r1」）；如需调整请说明具体项。通过前 Agent 停在 `待验收 + 待结论`，不代签、不自动启动 5D/步骤 6，也不执行 Git 提交推送。
- **结论 / 用户反馈 / 通过时间**：已通过 / 用户明确原话「验收通过 5C」，确认 5C 前端实现整阶段（M1-5C-r1，含 T-007～T-021、T-027～T-032 共 21 个任务与原型视觉还原核对）以及当前文件/图片接口待 5D 实现的边界验收通过 / 2026-12-25 17:33（UTC+8）
- **提交事件**：2026-12-25 17:25:39（UTC+8） 首次提交 5C 整阶段验收（`M1-5C-r1`）：用户选择方案 A（原话「A」）明确授权映射原型视觉 token/样式并完成 `T-027`～`T-032` 后提交 5C 验收；各任务按 `待开发 → 开发中 → 已完成` 顺序流转并逐个回填验证表与证据，5C 21 个任务全部完成后执行全量质量门控、真实 Chrome 无痕隔离主流程与 Mock API 验证、4 视口生产/原型并排截图核对、结构检查与不可变快照三方 SHA256 生成。随后将 5C 阶段状态由 `进行中 + 未提交` 更新为 `待验收 + 待结论`，任务总表累计 32/52 完成；5B 已通过结论与原型文件、`M1-3-r3` 记录与快照、冻结 PRD 均未改动，未执行 Git 写操作。停在 `待验收 + 待结论` 等待用户 L3 结论。；2026-12-25 17:33（UTC+8） 验收通过事件：用户明确给出结论「验收通过 5C」，本提交 `M1-5C-r1` 正式验收通过，阶段 5C 由 `待验收 + 待结论` 转为 `已完成 + 已通过`，成为当前正式生效前端实现基线。提交时不可变快照 `submission-snapshot/` 与验证报告保持原字节不变（原 `SHA-256=` 配对继续有效）；验收通过时的生效版本已另行归档至 `docs/test/evidence/M1/M1-5C-r1/accepted-snapshot/` 并附 `manifest.json`。本次验收通过**不包含自动启动 5D 剩余 `T-033`～`T-039`、步骤 6 或执行 Git `add`/`commit`/`push` 的授权**；`M1-3-r3` 用户本轮未给结论，继续保持 `待验收 + 待结论`。

---

<a id="m1-4-r1"></a>
### M1-4-r1

- **里程碑/交付版本 / 技术阶段**：M1 / v1.0.0（候选版本） / 步骤 4（任务拆解与开发计划）
- **提交时间 / 范围**：2026-12-24 17:56（UTC+8） / 里程碑 M1 全量开发计划与任务拆解：`project-dev-plan.md`（高层里程碑与大致功能点）、8 个后续执行阶段入口 `STEP-5A`～`STEP-9`（步骤 4 本身为规划阶段不建 `STEP-4.md`）、本页「任务池」（任务总表 + 43 个调度详情）、「模块索引」与「进度快照」。共 **43** 个任务（`T-001`～`T-043`）：5A 3 个（`T-001`～`T-003`）、5B 3 个（`T-004`～`T-006`）、5C 15 个（`T-007`～`T-021`）、5D 9 个（`T-022`～`T-030`）、步骤 6 3 个（`T-031`～`T-033`）、步骤 7 2 个（`T-034`～`T-035`）、步骤 8 6 个（`T-036`～`T-041`）、步骤 9 2 个（`T-042`～`T-043`）。全部任务来源主来源为 `PRD`（P0 及 M1 必验 NFR/交付约束），优先级 `P0`，负责人 `main`（`multi_agent: false`，单 Agent 串行）。**未修改冻结 PRD v0.7，未写任何业务源码，未初始化 `web/package.json`/`pnpm-lock.yaml` 或 `server/pyproject.toml`/`uv.lock`，未创建 `web/.env` 或后端配置模板，未执行任何 `git add`/`git commit`**。无新建 CHG、Bug、AT/UT/TODO（无遗留无承接事项）。
- **基线与验收材料**：
  - 仓库检出基线：`main` 分支，当前 HEAD `4bbe4aae5af82bd9dd09571004945b943468a9e8`（2026-12-24 实测；步骤 4 过程中未执行任何 Git 提交/暂存操作）。**不可变提交快照目录**：`E:\Desktop\Workspace2\Web2MD\docs\test\evidence\M1\M1-4-r1\submission-snapshot\`（按仓库相对路径保存下列全部材料与写入本记录后的 `project-progress.md` 副本及 `manifest.json` 哈希清单，见下方验证证据链接）。本快照位于工作区持久目录，不依赖 `%TEMP%`，未被 `.gitignore` 忽略；仅本地持久保留、尚未执行 Git 提交，不宣称已上传或跨机备份。
  - [docs/prd/prd.md](../prd/prd.md)：版本 `v0.7`（定稿冻结，本次未修改，SHA256 与 `M1-1-2-r7` 完全一致），SHA256：`5d0668b3a0d640a84784837504ef084030889c73afe8d6b05cdfb20b0e0fc480`
  - [docs/rules/project-rules.md](../rules/project-rules.md)：项目规则（步骤 3 生效后现行版本，本次未修改），SHA256：`5fea8337626d8d372d72d00a5de5d46632d23a961962cb148bb75ecd1b5f5193`
  - [docs/info/dev/dev-info.md](../info/dev/dev-info.md)：`v1.1`（步骤 3 生效开发环境基线，本次未修改），SHA256：`e63c3fae8b3c7d9ee5a57e142e271285524967466431133c43f24457f79c79d1`
  - [docs/tech/tech-arch.md](../tech/tech-arch.md)：`v1.1`（步骤 3 生效技术架构基线，本次未修改），SHA256：`8d40fd61d730361166624518968166695035e2e55cb84eff794e7a5e6fb70dec`
  - [docs/tech/api-contract.md](../tech/api-contract.md)：`v1.1`（全局 API 契约与数据字典基线，5B 将在其规范内细化，本次未修改），SHA256：`33157a2327ce478431c3fec1ae1d70382d73a61359a42f06322faeb1829cfee1`
  - [docs/tech/INDEX.md](../tech/INDEX.md)：tech 域文档索引（现行生效版，本次未修改），SHA256：`210f1c37280322a1f9cfe788fab6881de783f6ff79e7361b92e4040b22333435`
  - [docs/tech/research/tech-stack-selection.md](../tech/research/tech-stack-selection.md)：`v1.1`（选型与依赖门控权威记录，本次未修改），SHA256：`099be946173665e633d1531eb4fba77c013dc0ed3a816227f91c86b0600c2584`
  - [docs/tech/arch/ADR-001-前后端技术栈与本地资源打包选型.md](../tech/arch/ADR-001-前后端技术栈与本地资源打包选型.md)：`ADR-001`（状态 `已接受`，本次未修改），SHA256：`e805b87345adc2fce45eb01d5a7226c6db15991cd7c13882d4baf2ee86e73fe1`
  - [docs/tech/arch/ADR-002-无持久化会话模型与受控临时资源生命周期.md](../tech/arch/ADR-002-无持久化会话模型与受控临时资源生命周期.md)：`ADR-002`（状态 `已接受`，本次未修改），SHA256：`9cd19c7240a12072dad9bbf09d2a7c83c0545a12232e22260ff7ff2227489f52`
  - [docs/tech/arch/ADR-003-本地交付运行形态与端口约定.md](../tech/arch/ADR-003-本地交付运行形态与端口约定.md)：`ADR-003`（状态 `已接受`，本次未修改），SHA256：`c8227d999745e342676f14f18fc613142ae6dbd94bb3b7b6e21c6d2ede08b65c`
  - [docs/tech/arch/ADR-004-安全出站抓取固定IP连接与内容沙箱防线.md](../tech/arch/ADR-004-安全出站抓取固定IP连接与内容沙箱防线.md)：`ADR-004`（状态 `已接受`，本次未修改），SHA256：`b641bc721e039304e6c8bd9040f7d494d7b761f1d6b5c2d2d068754d75c7a86d`
  - [.gitignore](../../.gitignore)：根忽略规则（未修改；已核实 `docs/test/evidence/` 未被忽略），SHA256：`fed878aed4eab9daffd109918055093162d99033d38fc99778b392289c8ce295`
  - [docs/plan/project-dev-plan.md](project-dev-plan.md)：新建：M1 高层里程碑计划（候选版本 v1.0.0，大致功能点与阶段编排原则，未复制任务状态），SHA256：`12aa8d298ece841797ffd47654ae27db973be5c2d53b57ab7450175dd8867915`
  - [docs/plan/tasks/M1/STEP-5A.md](tasks/M1/STEP-5A.md)：新建：步骤 5A 前端原型设计阶段入口与 3 个任务卡（`T-001`～`T-003`），SHA256：`15a5a8fbdd85be9f26a8622f96b45e55a97f75bbf57a8d4484a37526fa628c6c`
  - [docs/plan/tasks/M1/STEP-5B.md](tasks/M1/STEP-5B.md)：新建：步骤 5B 前端细化与契约冻结阶段入口与 3 个任务卡（`T-004`～`T-006`），SHA256：`d6a560a4f45cb7320f0f12c70d34031c1d2c54506c4b95da56cc8245645df374`
  - [docs/plan/tasks/M1/STEP-5C.md](tasks/M1/STEP-5C.md)：新建：步骤 5C 前端开发阶段入口与 15 个任务卡（`T-007`～`T-021`，Mock 驱动），SHA256：`6f28cd5797a8324fa426f038770b0df11ab1ded5a9cdc8a11b39a29e2717ff7a`
  - [docs/plan/tasks/M1/STEP-5D.md](tasks/M1/STEP-5D.md)：新建：步骤 5D 后端开发阶段入口与 9 个任务卡（`T-022`～`T-030`，URL 安全链路优先），SHA256：`f3fc63958c194c570c003bd964e52134801b1467ec89ab1276dc86a9d577be77`
  - [docs/plan/tasks/M1/STEP-6.md](tasks/M1/STEP-6.md)：新建：步骤 6 前后端整合阶段入口与 3 个任务卡（`T-031`～`T-033`），SHA256：`cffe0119a5ae128d568115e4c5e5d1d398e6edc155eed47645d7980b0b3772e5`
  - [docs/plan/tasks/M1/STEP-7.md](tasks/M1/STEP-7.md)：新建：步骤 7 系统联调阶段入口与 2 个任务卡（`T-034`～`T-035`），SHA256：`9c8dbcc8e14cd51bc20e60ee24ed54f9a0c7cb6387e794ee3cf25e5b2b6d8e8e`
  - [docs/plan/tasks/M1/STEP-8.md](tasks/M1/STEP-8.md)：新建：步骤 8 系统测试阶段入口与 6 个任务卡（`T-036`～`T-041`，先计划用例再执行），SHA256：`deb25c2e4e423af20de825e50019ee79dd75d97fcf5b5c34980fc7b13a4742e8`
  - [docs/plan/tasks/M1/STEP-9.md](tasks/M1/STEP-9.md)：新建：步骤 9 部署与运行交付阶段入口与 2 个任务卡（`T-042`～`T-043`，含适用性核对门控），SHA256：`a5851dd03cdba194c6003a115f73eff1c65b9e2b3850931933920e28ff518eef`
  - [docs/plan/project-progress.md](project-progress.md)：本进度首页当前提交版本已完整快照于 `submission-snapshot/docs/plan/project-progress.md`，其精确 SHA256 记录在 [manifest.json](../test/evidence/M1/M1-4-r1/submission-snapshot/manifest.json) 中（避免在文件内写入自身哈希造成循环依赖），快照哈希与磁盘一致已由终检脚本回读验证。
- **验证证据**：
  - **官方只读脚本（真实执行 exit 0）**：`python -B C:\Users\Yoy\.agents\skills\fullstack-general\scripts\check_local_secrets.py --root .`（exit 0，`docs/secrets/` 忽略与索引检查通过）与 `python -B C:\Users\Yoy\.agents\skills\fullstack-general\scripts\check_project_info.py --root . docs/info/dev/dev-info.md`（exit 0，环境事实核对 0 错误）。
  - **文档链接/锚点/表格/中文占位/数据字典/PRD 哈希检查**：基于步骤 3 持久检查脚本扩展检查范围（覆盖 PRD、`project-rules.md`、`dev-info.md`、`tech-arch.md`、`api-contract.md`、`INDEX.md`、4 篇 ADR、选型调研、`project-dev-plan.md`、8 个 `STEP-*.md` 与本文件），全部相对 Markdown 文件链接与 `#` 锚点（含 `<a id="t-xxx">` 显式锚点与调度块锚点）均可解析、Markdown 表格列数 100% 一致（无未转义竖线错位）、无未放在代码 span 中的中文尖括号占位、数据字典 8 列规范且行键无重复、冻结 PRD SHA256 恒为 `5d0668b3a0d640a84784837504ef084030889c73afe8d6b05cdfb20b0e0fc480`。
  - **任务拆解一致性与模板合规自写终检**（持久脚本 `docs/test/evidence/M1/M1-4-r1/verification/check_tasks_consistency.py`）：① 43 个任务 ID `T-001`～`T-043` 连续唯一；任务总表行、调度块标题/锚点、`STEP` 中的 `任务 ID：T-xxx`、`<a id="t-xxx"></a>` 与 `阶段任务文档` 链接**四向一一对应、无重复无遗漏无孤儿锚点**；② 任务总表状态全为 `待开发`、优先级合法（全 `P0` 对应 PRD 来源）、负责人全 `main`、阶段/切片均为 `M1/<阶段>` 合法值；来源均为合规枚举 `PRD`；调度块 8 个核心字段全部齐备非空；③ 依赖图检查：`deps` 引用的任务 ID 全部存在且编号严格小于当前任务（DAG 无环，无跨阶段反向依赖）；④ STEP 模板合规：索引表无状态/负责人/优先级列，正文无 `- **任务状态**：`/`- **负责人**：`/`- **优先级**：` 等维护字段，未完结 STEP 省略「完结标记」行，每个任务含完整模板子节与固定 7 列验证表（规划期第 6 列如实标 `未验证`）；⑤ 覆盖核对：`P0-1`～`P0-10` 全部有实现任务承接，71 个 Given/When/Then 场景在步骤 8 测试计划/用例/执行映射任务（`T-036`/`T-038`）中完整规划（分布 6+6+2+6+16+7+10+3+8+7=71），4 项用户已确认口径与 H-18 基准资产（≥12 合成 + ≥10 公开网页）、依赖初始化与审计门控（前端 22+14、后端 8+4）均有专属任务承接；⑥ `git check-ignore` 确认 `docs/test/evidence/M1/M1-4-r1/` 下归档文件不被忽略。
  - **快照一致性与可回取验证**：`submission-snapshot/manifest.json` 记录每个快照文件的仓库相对路径、字节数与 SHA256；脚本回读核对磁盘文件 == 快照文件 == manifest 记录三方哈希 100% 一致，并验证快照目录内自包含的 `docs/` 结构中的 Markdown 相对链接可互相解析。可复跑验证脚本与原始输出归档于 `docs/test/evidence/M1/M1-4-r1/verification/`。
  - **规划期未执行声明**：本阶段交付物为计划与任务卡，**未执行任何业务单元测试、API 测试、浏览器功能测试、71 场景验收、P95 性能测量或渗透测试**；STEP 验证表中所有「实际结果与判定」均如实填写 `未验证（步骤 4 计划阶段，尚未执行）`。
- **请用户判断（L3 计划编排确认项，不影响本次文档技术完整性结论）**：① 确认阶段顺序采用分离式标准串行 `5A → 5B → 5C → 5D → 6 → 7 → 8 → 9` 整阶段分别验收（5C 用 Mock 适配器先行完成前端闭环，5D 随后独立完成后端并在 5D 内部优先 URL 安全抓取链路，步骤 6 再整合真实接口），或用户更希望按切片/5D 先行等其他节奏（如改节奏属阶段顺序编排调整，确认后将同步更新任务卡顺序字段）；② 知悉并确认步骤 9 编排原则：本轮交付为本地运行工具、无外部主机发布动作，届时（步骤 8 通过后）按 `22-stage-gates.md` 第三节提交步骤 9 适用性依据与替代验证证据供用户确认（登记不适用或保留本地运行交付验收），步骤 4 不预签不适用/豁免。除上述计划编排确认外，无阻断 PRD/架构的未决业务问题。
- **结论 / 用户反馈 / 通过时间**：待结论 / 无 / 无
- **提交事件**：2026-12-24 17:56（UTC+8）在完成 `project-dev-plan.md`、8 个 `STEP` 阶段入口（43 个任务卡）与任务池/模块索引编制、通过全部官方脚本与自写终检并生成 `docs/test/evidence/M1/M1-4-r1/submission-snapshot/` 不可变持久快照后，首次提交步骤 4 任务拆解与开发计划验收；阶段 4 状态置为 `待验收 + 待结论`。按标准路径停在步骤 4 完成点，**不自动进入步骤 5A 或任何编码/依赖初始化工作**。；2026-12-24 18:09（UTC+8）用户指令“检查复核”后完成独立交叉复核（对照 `api-contract.md` 数据字典与 `tech-arch.md`），确认 `M1-4-r1` 存在 5 项高严重度与 6 项中严重度实质问题（多处字段名/枚举值与数据字典不符、`denoiseHiddenFloat`/`denoiseFeatureDensity` 开关逻辑漏写、API-4 并发返回顺序与缓存独立 TTL 规则漏写、契约 2.5/2.6 安全头与客户端超时/JSON 25MB 上限漏项、超大任务粒度与 URL 真实链路验证后置）。用户明确回复“选项 A，全量修订并拆细超大任务，同时把 URL 真实链路验证前置”，按 `22-stage-gates.md`「待验收提交失效」将 `M1-4-r1` 作废为历史提交，阶段 4 转为 `进行中 + 未提交`（原提交材料哈希与不可变快照目录 `docs/test/evidence/M1/M1-4-r1/submission-snapshot/` 保留不覆盖，原结论字段保持未获通过的历史事实），完成修订后重提后继修订 `M1-4-r2`

---

<a id="m1-4-r2"></a>
### M1-4-r2

- **里程碑/交付版本 / 技术阶段**：M1 / v1.0.0（候选版本） / 步骤 4（任务拆解与开发计划，复核后全量修订重提）
- **提交时间 / 范围**：2026-12-24 18:24（UTC+8） / 关联前次提交：[M1-4-r1](#m1-4-r1)（2026-12-24 18:09 经只读复核发现问题，按 `22-stage-gates.md`「待验收提交失效」作废转 `进行中 + 未提交`；`M1-4-r1` 原记录、原结论字段与原不可变快照 `docs/test/evidence/M1/M1-4-r1/submission-snapshot/` 完整保留未覆盖）。本次按用户明确选择的**选项 A**（原话：“选项 A，全量修订并拆细超大任务，同时把 URL 真实链路验证前置”）全量重编里程碑计划与任务池：共 **52** 个任务（`T-001`～`T-052`），分布为 `5A` 3、`5B` 3、`5C` 21、`5D` 12、步骤 6 3、步骤 7 2、步骤 8 6、步骤 9 2；来源全 `PRD`、优先级全 `P0`、负责人全 `main`、状态全 `待开发`、单 Agent 串行。**未修改冻结 PRD 与契约/架构基线文档，未写业务源码，未初始化 `web/package.json` 或 `server/pyproject.toml`，未执行 Git 提交。**
- **11 项复核问题修复闭环对照（全部闭环）**：
  - **H-1（模型字段名/结构错配）**：按 `api-contract.md` 数据字典机械对齐——`ConversionResult` 严格 9 字段（`rawBodyMarkdown`/`metadataBlock`/`FunnelMetrics` 等，见 `T-016`）；`ImageSourceRef` 统一 `{ type, key }` 并补 data 旁表 `Map`（`T-015`/`T-041`）；补 `relativePath`/`fromCache`/`batchId` 映射与 `ImageAsset` 全部 12 字段回填（`T-008`/`T-015`/`T-023`/`T-037`）；`TempResourceRecord` 对齐 12 字段（`resourceSetId`/`sha256`/`sourceUrlHash`/`state` 与 4 个 `originKind` 枚举，`T-033`）；`ExportArtifact` 9 字段与 `imageSummary` 5 键（`localReady`/`embedded`/`keptOnline`/`removed`/`inlinedBytes`，`T-027`）；`manualBackup` 归位 `SessionState` 顶层（`T-018`/`T-006`）。
  - **H-2（`uid` 与 `category` 枚举）**：`uid` 统一纯数字字符串 `"1".."N"`（`T-009`）；`RemovedRegion.category` 严格限定契约 9 枚举（补 `manual-css` 区分浅灰提示，范围归因统一 `scope`；Step 1/2 删 script 不写入 `removedRegions`，见 `T-011`/`T-012`/`T-030`）。
  - **H-3（两个去噪开关漏逻辑）**：补全 `denoiseHiddenFloat`（控制悬浮挂件与 `.sr-only` 清理但保留隐藏副本防重复底线）与 `denoiseFeatureDensity`（控制 Step 5④）分支及 true/false 对照单测（`T-011`/`T-028`/`T-008`）。
  - **H-4（API-4 顺序与缓存生命周期）**：后端并发结果按请求索引槽位归位保证顺序一一对应与 `clientKey` 双保险、前端按 `clientKey` 合并（`T-037`/`T-015`）；缓存命中按契约 L425 复制到新 `batchId` 目录生成新 `resourceId` 独立 TTL 并标 `fromCache=true`，策略重查失败直接记失败（`T-033`/`T-037`）。
  - **H-5（2.5/2.6 安全头/超时/限额漏项）**：补齐 `Referrer-Policy: no-referrer`、`X-Frame-Options: SAMEORIGIN`、JSON `no-store`、`/assets/*` `immutable` 与 `index.html` `no-cache`（`T-038`/`T-049`）；补齐分接口客户端超时（2s/18s/35s/150s/15s）与 5s 健康探测（`T-008`/`T-017`/`T-019`）；补齐 JSON 请求体 25MB 上限与出站全局信号量 20（`T-023`/`T-024`/`T-038`）。
  - **中-1（`prefs` 行为冲突与白黑名单）**：改为 `safeParse` 失败删键回默认并一次性轻提示、`QuotaExceededError`/`SecurityError` 静默降级，补全 `splitRatio`/`leftView`/`rightView`/`preset`/两去噪开关白名单与 `allowPrivate`/`imageMode` 黑名单（`T-008`/`T-018`）。
  - **中-2（响应 zod 与 `ErrorBody` 边界）**：明确后端请求 `extra="forbid"` 而前端响应 `zod` 默认剥离未知键向前兼容（`T-005`/`T-008`/`T-017`）；区分服务端 `ErrorBody.requestId` 必填非空与前端 `ApiError.requestId: string | null`（`T-005`/`T-017`/`T-023`）。
  - **中-3（编码/title/baseUrl 细节）**：补 `forcedCharset` 的 `gb2312` 别名归一、`utf-8-sig`/`utf-16` BOM 解码与 `META_CHARSET_MISMATCH` 冲突警告及 `WarningItem` 9 枚举精确映射（`T-025`）；`title` 无值返回 `null`（`T-025`）；`.html` 按 `canonical`→`og:url`→注释、`.zip` 按注释→`canonical`→`og:url` 各自正确顺序（`T-035`）。
  - **中-4（上游契约两处张力设防）**：在 5B `T-005` 第 6 节非破坏性澄清 `INVALID_PARAMS` 空文件 400/参数错 422 且禁止全局 `code→status` 覆盖（`T-023`/`T-035` 落实）与单内嵌资源 >10MB 跳过登记警告不抛 500（`T-035` 落实）。
  - **中-5（超大任务粒度）**：拆细原 `T-017`、`T-019`、`T-020`、`T-021`、`T-027`、`T-028`（以及流水线准备/范围段内聚重组为四段），将任务由 43 个调整为 **52 个**，使每个任务聚焦单一可验证交付物（任务卡数据体量从原最大约 12.3KB 全部压至合理规模）。
  - **中-6（URL 真实验证时点）**：采用规则「业务切片的真实链路验证」前置机制，新增 `T-026` 早期真实链路验证任务（在 5B 通过后先完成前端 `T-007`～`T-021` 与后端 `T-022`～`T-025` 最小闭环即执行真实联调，不等待全部 UI 和后端模块写完）；如实说明：因拆细后各模块均不可再合并回大块，首次完整流水线真实端到端验证落点为第 **26** 个任务（`T-026`），较原第 31 个任务提前 5 个任务（且原 5C 需先全部完成并依赖 Mock 页才能联调，现最小壳与 API 层提前独立就位、默认直绑真实 `httpAdapter`，后续 26 个非 URL 模块任务均在该真实链路验证通过之后才继续开发）。`T-026` 仅为开发期检查点，5C/5D 随后仍各自独立整阶段验收一次，正式步骤 6 仍严格在 5C 与 5D 均通过后启动。
- **基线与验收材料**：
  - 仓库检出基线：`main` 分支 HEAD `4bbe4aae5af82bd9dd09571004945b943468a9e8`（本流程未执行任何 Git 操作）。**不可变提交快照目录**：`docs/test/evidence/M1/M1-4-r2/submission-snapshot/`（保存下列全部材料与写入本记录后的 `project-progress.md` 副本及 `manifest.json`）。本地持久保留、未执行 Git 提交，不宣称已推送或跨机备份。
  - [docs/prd/prd.md](../prd/prd.md)：版本 `v0.7`（定稿冻结，未修改），SHA256：`5d0668b3a0d640a84784837504ef084030889c73afe8d6b05cdfb20b0e0fc480`
  - [docs/rules/project-rules.md](../rules/project-rules.md)：项目规则（现行生效版，未修改），SHA256：`5fea8337626d8d372d72d00a5de5d46632d23a961962cb148bb75ecd1b5f5193`
  - [docs/info/dev/dev-info.md](../info/dev/dev-info.md)：`v1.1`（步骤 3 生效环境基线，本次未修改），SHA256：`e63c3fae8b3c7d9ee5a57e142e271285524967466431133c43f24457f79c79d1`
  - [docs/tech/tech-arch.md](../tech/tech-arch.md)：`v1.1`（步骤 3 生效架构基线，本次未修改），SHA256：`8d40fd61d730361166624518968166695035e2e55cb84eff794e7a5e6fb70dec`
  - [docs/tech/api-contract.md](../tech/api-contract.md)：`v1.1`（全局 API 契约与数据字典，本次未修改；5B 将在其内追加第 6 节细化），SHA256：`33157a2327ce478431c3fec1ae1d70382d73a61359a42f06322faeb1829cfee1`
  - [docs/tech/INDEX.md](../tech/INDEX.md)：tech 域索引（未修改），SHA256：`210f1c37280322a1f9cfe788fab6881de783f6ff79e7361b92e4040b22333435`
  - [docs/tech/research/tech-stack-selection.md](../tech/research/tech-stack-selection.md)：`v1.1`（选型与依赖门控权威记录，未修改），SHA256：`099be946173665e633d1531eb4fba77c013dc0ed3a816227f91c86b0600c2584`
  - [docs/tech/arch/ADR-001-前后端技术栈与本地资源打包选型.md](../tech/arch/ADR-001-前后端技术栈与本地资源打包选型.md)：`ADR-001`（`已接受`，未修改），SHA256：`e805b87345adc2fce45eb01d5a7226c6db15991cd7c13882d4baf2ee86e73fe1`
  - [docs/tech/arch/ADR-002-无持久化会话模型与受控临时资源生命周期.md](../tech/arch/ADR-002-无持久化会话模型与受控临时资源生命周期.md)：`ADR-002`（`已接受`，未修改），SHA256：`9cd19c7240a12072dad9bbf09d2a7c83c0545a12232e22260ff7ff2227489f52`
  - [docs/tech/arch/ADR-003-本地交付运行形态与端口约定.md](../tech/arch/ADR-003-本地交付运行形态与端口约定.md)：`ADR-003`（`已接受`，未修改），SHA256：`c8227d999745e342676f14f18fc613142ae6dbd94bb3b7b6e21c6d2ede08b65c`
  - [docs/tech/arch/ADR-004-安全出站抓取固定IP连接与内容沙箱防线.md](../tech/arch/ADR-004-安全出站抓取固定IP连接与内容沙箱防线.md)：`ADR-004`（`已接受`，未修改），SHA256：`b641bc721e039304e6c8bd9040f7d494d7b761f1d6b5c2d2d068754d75c7a86d`
  - [.gitignore](../../.gitignore)：根忽略规则（未修改；已核实 `docs/test/evidence/` 未被忽略），SHA256：`fed878aed4eab9daffd109918055093162d99033d38fc99778b392289c8ce295`
  - [docs/plan/project-dev-plan.md](project-dev-plan.md)：修订：M1 高层里程碑计划（更新为 URL 切片开发期验证窗口与 52 任务说明，未复制任务状态），SHA256：`d1ec73e0218df5d4f73dbc3c85670901d1dcf14a3cefd285c5a8d404e1969f01`
  - [docs/plan/tasks/M1/STEP-5A.md](tasks/M1/STEP-5A.md)：修订：5A 3 个任务（`T-001`～`T-003`，补充 `manual-css` 标记语义与去噪开关原型），SHA256：`40af108e2d475eabab436b30bc56360c8538fc4024d2198bc564869e7b9b9663`
  - [docs/plan/tasks/M1/STEP-5B.md](tasks/M1/STEP-5B.md)：修订：5B 3 个任务（`T-004`～`T-006`，补 5s 探测/取消提示、请求 strict 响应 strip、9+12 枚举映射与上游契约张力澄清），SHA256：`ae3e3d7b9ce1fab836331a73da5af5f9d395d79e9a704881512dbbde43a9803b`
  - [docs/plan/tasks/M1/STEP-5C.md](tasks/M1/STEP-5C.md)：修订：5C 21 个拆细任务（`T-007`～`T-021` 与 `T-027`～`T-032`，拆细原超大任务、全字段对齐、补两个去噪开关分支），SHA256：`a66525aec21e7359ca62dbc9205ff1b830aee674fbe49ada434fa29dffa4ca4a`
  - [docs/plan/tasks/M1/STEP-5D.md](tasks/M1/STEP-5D.md)：修订：5D 12 个任务（`T-022`～`T-026` 与 `T-033`～`T-039`，含 URL 早期验证 `T-026`、后端拆细与 2.5/2.6 安全头超时限额补全），SHA256：`53cf5ba633d195e053a5bd92cb20a9e43c454ccf538dab272ec1ac784738b8ac`
  - [docs/plan/tasks/M1/STEP-6.md](tasks/M1/STEP-6.md)：修订：步骤 6 3 个任务（`T-040`～`T-042`，正式汇合回归 + `sourceRef.key`/`ExportIo` 对齐），SHA256：`8011c32850965409b25a89d505b99156230520338b2f1915207cbece03331f24`
  - [docs/plan/tasks/M1/STEP-7.md](tasks/M1/STEP-7.md)：保留：步骤 7 系统联调 2 个任务（更新任务引用编号与阶段顺序），SHA256：`87cb8204429c2a09f85d587b690d23eec1e4a56894be78297ebca3eb91eee210`
  - [docs/plan/tasks/M1/STEP-8.md](tasks/M1/STEP-8.md)：修订：步骤 8 6 个任务（含 71 场景映射、H-18 基准、独立回读与安全头/25MB 安全断言补全），SHA256：`b963500603b6a0dfc1f99b8deb827c6032ff30c6852496bc0dd645de2602b3bd`
  - [docs/plan/tasks/M1/STEP-9.md](tasks/M1/STEP-9.md)：保留：步骤 9 运行交付 2 个任务（更新任务引用编号与门控说明），SHA256：`de6381cca7cfddcfa7ba4c7b509bc9d6a61d902548b354923261aa1022ef8572`
  - [project-progress.md](project-progress.md)：当前提交版本已完整快照于 `submission-snapshot/docs/plan/project-progress.md`，其 SHA256 记录在 [manifest.json](../test/evidence/M1/M1-4-r2/submission-snapshot/manifest.json) 中（避免文件自哈希循环），快照与磁盘三方哈希一致已由终检脚本回读核对。
- **验证证据**：
  - **官方只读脚本（真实执行 exit 0）**：`check_local_secrets.py --root .`（`docs/secrets/` 忽略合规）与 `check_project_info.py --root . docs/info/dev/dev-info.md` 全部 exit 0。
  - **文档链接/锚点/表格/数据字典/PRD 哈希检查**：持久 `doc_check.py` 对全部 21 个交付/基线文件检查 `errors=0`，PRD SHA256 恒为 `5d0668b3a0d640a84784837504ef084030889c73afe8d6b05cdfb20b0e0fc480`。
  - **新增数据字典字段/枚举自动比对终检**（`verification/check_contract_alignment.py`）：从 `api-contract.md` 数据字典动态解析 `ConversionResult`（9）、`FunnelMetrics`（6）、`ImageAsset`（12）、`ImageItemResult`（11）、`ImageBatchResponse`（3）、`HealthResponse`、`TempResourceRecord`（12）、`ExportArtifact`（9）、`RemovedRegion`（4 字段 + `category` 9 枚举）、`WarningItem.code`（9）与 `QualityWarning.code`（12）字段/枚举集合，逐一向对应任务卡核对零遗漏；同时断言旧错误写法（`rawMarkdown`/`sourceRef.ref`/`u-1`/`mode-crop`/`inlinedCount`/`setId` 字段名/“逐键过滤”/顶层 `manualBackup` 错位等）在全部任务卡与任务池中 0 残留，且 2.5/2.6 安全头与超时/限额/开关关键词全部存在。
  - **跨文档一致性终检**（`verification/check_tasks_v2.py --expect-submit`）：52 个任务 `T-001`～`T-052` 总表/调度块/STEP 章节/锚点四向一一对应无孤儿；状态全 `待开发`、优先级 `P0`、负责人 `main`、来源 `PRD`；`deps` 引用 T 编号均严格小于当前编号（无环）；STEP 无禁止维护字段、7 列验证表第 6 列如实为 `未验证`；`P0-1`～`P0-10` 均有 5C/5D 实现任务承接；从冻结 PRD 实测 71 场景数不变；`M1-4-r1` 失效事件与原不可变快照哈希未篡改核对通过；`web/` 与 `server/` 目录为空；`git check-ignore` 确认本轮持久归档文件 0 个被忽略。
  - **快照一致性与未验证声明**：`M1-4-r2` 快照三方哈希一致且快照内自包含链接可解析；全部验证日志与可复跑脚本归档于 `docs/test/evidence/M1/M1-4-r2/verification/`。本阶段为规划修订，**未执行任何业务单元测试、71 场景测试、性能测试或安全渗透测试**。
- **请用户判断**：
  1. 确认本次复核修订（52 个任务粒度、11 项问题修复与 `T-026` URL 切片早期真实链路验证窗口安排）达到预期，是否验收通过。
  2. 知悉 URL 首次完整流水线真实端到端验证落点为 `T-026`（第 26 个任务，早于原第 31 个任务；原因如上：拆细后前端 15 个聚焦任务与后端 4 个 URL 安全任务构成最小可运行闭环，不可为凑编号重新合并成大任务）。5C 与 5D 整阶段验收仍各自独立进行，正式步骤 6 在两者均通过后开始。
  3. 知悉步骤 9 编排原则不变：届时（步骤 8 通过后）按 `22-stage-gates.md` 第三节提交本地运行交付适用性依据供用户确认，步骤 4 不预签不适用/豁免。
- **结论 / 用户反馈 / 通过时间**：已通过 / 用户明确回复“验收通过，检查项目还有哪些文件不需要提交，然后提交”（确认通过 `M1-4-r2` 任务拆解基线，含 52 个拆细任务与 `T-026` URL 早期真实验证落点安排及步骤 9 原则知悉；另授权检查排除不需提交文件并执行本地 Git commit，未授权进入 5A 或 git push） / 2026-12-24 18:38（UTC+8）
- **提交事件**：2026-12-24 18:24（UTC+8）在完成选项 A 全量修订、通过全部官方脚本与新增契约字段/枚举自动比对终检并生成 `docs/test/evidence/M1/M1-4-r2/submission-snapshot/` 不可变持久快照后，提交步骤 4 复核修订验收；阶段 4 转为 `待验收 + 待结论`。停在步骤 4 完成点，不自动进入 5A 或任何编码/依赖初始化工作。；2026-12-24 18:38（UTC+8）用户明确回复“验收通过，检查项目还有哪些文件不需要提交，然后提交”，阶段 4 转为 `已完成 + 已通过`（用户未指示进入步骤 5A，按标准路径停在步骤 4 完成点；后续 5A 须待用户明确指令后启动）
- **验收生效后文件状态补充**：验收通过后上方“基线与验收材料”保留提交时原始哈希，与不可变提交快照 `docs/test/evidence/M1/M1-4-r2/submission-snapshot/` 完全一致可回取。本次在验收登记与 Git 提交整理中仅修改了 `project-progress.md` 自身的状态/结论字段，并在 `.gitignore` 的 `*.log` 规则后增加 `!docs/test/evidence/**/*.log` 白名单（为消除已验收文档对 `M1-3-r2` 正式回归日志的引用断链，仅放行持久验收证据目录内 `.log`，普通运行 `.log` 继续忽略）；其余全部材料文件内容与提交快照逐字节一致。验收通过时刻各材料文件当前 SHA256 如下（已同步快照至 `docs/test/evidence/M1/M1-4-r2/accepted-snapshot/` 并附 [accepted-snapshot/manifest.json](../test/evidence/M1/M1-4-r2/accepted-snapshot/manifest.json)）：
  - `.gitignore`：`65542d05b395bae15504b6703737433da5a66156e0839622480f09dfe3ca803c`
  - `docs/prd/prd.md`：`5d0668b3a0d640a84784837504ef084030889c73afe8d6b05cdfb20b0e0fc480`
  - `docs/rules/project-rules.md`：`5fea8337626d8d372d72d00a5de5d46632d23a961962cb148bb75ecd1b5f5193`
  - `docs/info/dev/dev-info.md`：`e63c3fae8b3c7d9ee5a57e142e271285524967466431133c43f24457f79c79d1`
  - `docs/tech/tech-arch.md`：`8d40fd61d730361166624518968166695035e2e55cb84eff794e7a5e6fb70dec`
  - `docs/tech/api-contract.md`：`33157a2327ce478431c3fec1ae1d70382d73a61359a42f06322faeb1829cfee1`
  - `docs/tech/INDEX.md`：`210f1c37280322a1f9cfe788fab6881de783f6ff79e7361b92e4040b22333435`
  - `docs/tech/research/tech-stack-selection.md`：`099be946173665e633d1531eb4fba77c013dc0ed3a816227f91c86b0600c2584`
  - `docs/tech/arch/ADR-001-前后端技术栈与本地资源打包选型.md`：`e805b87345adc2fce45eb01d5a7226c6db15991cd7c13882d4baf2ee86e73fe1`
  - `docs/tech/arch/ADR-002-无持久化会话模型与受控临时资源生命周期.md`：`9cd19c7240a12072dad9bbf09d2a7c83c0545a12232e22260ff7ff2227489f52`
  - `docs/tech/arch/ADR-003-本地交付运行形态与端口约定.md`：`c8227d999745e342676f14f18fc613142ae6dbd94bb3b7b6e21c6d2ede08b65c`
  - `docs/tech/arch/ADR-004-安全出站抓取固定IP连接与内容沙箱防线.md`：`b641bc721e039304e6c8bd9040f7d494d7b761f1d6b5c2d2d068754d75c7a86d`
  - `.gitignore`：`65542d05b395bae15504b6703737433da5a66156e0839622480f09dfe3ca803c`
  - `docs/plan/project-dev-plan.md`：`d1ec73e0218df5d4f73dbc3c85670901d1dcf14a3cefd285c5a8d404e1969f01`
  - `docs/plan/tasks/M1/STEP-5A.md`：`40af108e2d475eabab436b30bc56360c8538fc4024d2198bc564869e7b9b9663`
  - `docs/plan/tasks/M1/STEP-5B.md`：`ae3e3d7b9ce1fab836331a73da5af5f9d395d79e9a704881512dbbde43a9803b`
  - `docs/plan/tasks/M1/STEP-5C.md`：`a66525aec21e7359ca62dbc9205ff1b830aee674fbe49ada434fa29dffa4ca4a`
  - `docs/plan/tasks/M1/STEP-5D.md`：`53cf5ba633d195e053a5bd92cb20a9e43c454ccf538dab272ec1ac784738b8ac`
  - `docs/plan/tasks/M1/STEP-6.md`：`8011c32850965409b25a89d505b99156230520338b2f1915207cbece03331f24`
  - `docs/plan/tasks/M1/STEP-7.md`：`87cb8204429c2a09f85d587b690d23eec1e4a56894be78297ebca3eb91eee210`
  - `docs/plan/tasks/M1/STEP-8.md`：`b963500603b6a0dfc1f99b8deb827c6032ff30c6852496bc0dd645de2602b3bd`
  - `docs/plan/tasks/M1/STEP-9.md`：`de6381cca7cfddcfa7ba4c7b509bc9d6a61d902548b354923261aa1022ef8572`

---

<a id="m1-5a-r1"></a>
### M1-5A-r1

- **里程碑 / 版本**：`M1` / `v1.0.0` / 步骤 `5A`（前端原型设计）
- **提交时间范围**：2026-12-24 20:32 ～ 20:52（UTC+8）
- **基线 / 版本**：冻结 PRD v0.7（SHA256 `5d0668b3a0d640a84784837504ef084030889c73afe8d6b05cdfb20b0e0fc480`）、`tech-arch.md` v1.1、`api-contract.md` v1.1、规则基线 `general-1.71.8`；本地 Git 基线 `0dbe0f56b6665746da62675c4ec79bdd8a60fcd6`（仅本地 commit，未 push；本阶段未执行任何新 `git commit`）
- **主要交付材料（含当前 SHA256 与不可变快照链接）**：
  - 唯一权威设计入口：[index.md](../prototype/index.md)（SHA256 `7976c17576436aafcdbfb6ae119608832632c3bab6c86024b3abeef5f962e522`）— 链接原型、样张页、规格详表、证据与使用说明
  - 原型代码与设计规格（全部归档于 `docs/prototype/` 并收入快照）：
    - [index.html](../prototype/index.html)（SHA256 `b79db328806b82e8f740cd59f091ac4171c53d1497abb00c294f4d871c4d3ac4`）
    - [tokens.html](../prototype/tokens.html)（SHA256 `c0a262fca42175b6e36deb004de4b6fded901648134c38c56379e13a7f424396`）
    - [styles.css](../prototype/styles.css)（SHA256 `884d53e5e67493f2dfd0a396a5709fa899c89031086e8df87107fc2293a22912`）
    - [app.js](../prototype/app.js)（SHA256 `e7865c19bca999a5d151a89925ed42be50dafc4af60ef14f05ad59f433577bde`）
    - [design-spec.md](../prototype/design-spec.md)（SHA256 `e8051eb5fa16b00a73a03502e3348aa971c5056c08ca9acd5f22d92e0c3502f3`）
  - 任务与基线材料（均含在快照中）：[STEP-5A.md](tasks/M1/STEP-5A.md)、[prd.md](../prd/prd.md)、[tech-arch.md](../tech/tech-arch.md)、[api-contract.md](../tech/api-contract.md)、[project-rules.md](../rules/project-rules.md)、[dev-info.md](../info/dev/dev-info.md)
  - 持久提交快照与清单（原路径镜像、自包含）：
    - 快照目录：`docs/test/evidence/M1/M1-5A-r1/submission-snapshot/`
    - [manifest.json](../test/evidence/M1/M1-5A-r1/submission-snapshot/manifest.json)（含上述全部 16 个文件的仓库相对路径、字节数与 SHA256；另在快照内同名镜像路径保存了一份 manifest 便于内部链接解析）
    - 快照内进度文件副本（路径以代码列出，避免进度校验工具将不可变快照内的进度副本加载为活动分卷）：`docs/test/evidence/M1/M1-5A-r1/submission-snapshot/docs/plan/project-progress.md`（SHA256 以本行上方 manifest.json 记录为准）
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
- **结论**：`未通过 / 用户 L3 视觉反馈 + Agent 复核发现门控问题 / 新建修订 M1-5A-r2`（原提交快照 `docs/test/evidence/M1/M1-5A-r1/submission-snapshot/` 保持不变；2026-12-24 用户试用反馈“布局与UI有点丑，没有设计感，而且信息密度较大，按钮和功能难以区分，字体有点偏小。重新优化设计布局与UI”，同轮只读复核另发现必验 L2 按自定流程顶替 PRD 6.3 原文流程、本地文件导入无控件绑定、抽屉参数调优未接线、URL/图片加载取消态缺失、覆盖层滚动不跟随等问题，原验证记录中“已通过”的 L2 结论按门控失效处理）
- **事件说明**：本修订提交事件为用户 2026-12-24 指令“进入步骤 5A”。该授权仅覆盖步骤 5A 原型设计，**不含进入 5B、初始化 `web/` 包清单或写生产代码、Git commit/push 的授权**。本记录提交后步骤 5A 停在 `待验收 + 待结论`；若验收不通过或提出调整，将在步骤 5A 内修订并新建 `M1-5A-r2` 重新提交，不覆盖本快照。

<a id="m1-5a-r2"></a>
### M1-5A-r2

- **里程碑 / 版本**：`M1` / `v1.0.0` / 步骤 `5A`（前端原型设计 · 第二轮修订提交）
- **提交时间范围**：2026-12-24（自 `M1-5A-r1` 未通过退回起至 21:49，UTC+8）
- **基线 / 版本**：冻结 PRD v0.7（SHA256 `5d0668b3a0d640a84784837504ef084030889c73afe8d6b05cdfb20b0e0fc480` 未变）、`tech-arch.md` v1.1、`api-contract.md` v1.1、技能基线 `general-1.71.8`；本地 Git 基线 `0dbe0f56b6665746da62675c4ec79bdd8a60fcd6`（本阶段未执行任何新 `git commit` / `git push`）
- **修订原因与承接关系**：`M1-5A-r1` 已按门控标为 `未通过`（用户 L3 视觉反馈“布局与UI有点丑，没有设计感，而且信息密度较大，按钮和功能难以区分，字体有点偏小。重新优化设计布局与UI”+ 同轮只读复核发现的流程错配与断链问题），`r1` 原记录与不可变快照完整保留备查（未覆盖）；`T-001`～`T-003` 退回开发中完成重做后重新提交本轮 `M1-5A-r2`。
- **主要交付材料（含当前 SHA256，全部纳入持久提交快照）**：
  - 唯一权威设计入口：[index.md](../prototype/index.md)（SHA256 `04fa16a1d46ada19d0870e3fa8f7f09f0a912e985fb544e3114bea70d62d068f`）
  - 原型与样式交互文件（均在快照内）：
    - [index.html](../prototype/index.html)（SHA256 `2852683b188555a2b4602ffc72adc3edb5daaa1871b4cb355effd4406704aa05`）
    - [tokens.html](../prototype/tokens.html)（SHA256 `0c37ac0061a8c0be5be25268ae337840ce8060d86fb2ed93c3f56583ba071d59`）
    - [styles.css](../prototype/styles.css)（SHA256 `13ba278ba3de476819ffcfc541ff6f1597accb562a1b8c17f597775ce3b5aa5a`）
    - [app.js](../prototype/app.js)（SHA256 `39e99458e5667d42e41d9732208fe11168efa30a7d181d3b08fd82ed338c2267`）
    - [design-spec.md](../prototype/design-spec.md)（SHA256 `dc8ba3566a571087a5eb33b2a45358cd492486cc3cebf377c7a7b2f2efbfa3b4`）
  - 任务与基线材料（均在快照内）：[STEP-5A.md](tasks/M1/STEP-5A.md)、[prd.md](../prd/prd.md)、[tech-arch.md](../tech/tech-arch.md)、[api-contract.md](../tech/api-contract.md)、[project-rules.md](../rules/project-rules.md)、[dev-info.md](../info/dev/dev-info.md)
  - 持久提交快照与清单（原仓库路径镜像、自包含）：
    - 快照目录：`docs/test/evidence/M1/M1-5A-r2/submission-snapshot/`
    - [manifest.json](../test/evidence/M1/M1-5A-r2/submission-snapshot/manifest.json)（含 18 个文件的仓库相对路径、字节数与 SHA256）
    - 快照内进度文件副本（代码路径，原因同上）：`docs/test/evidence/M1/M1-5A-r2/submission-snapshot/docs/plan/project-progress.md`（SHA256 以本行上方 manifest.json 记录为准）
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
- **事件说明**：本次提交依据用户 2026-12-24 的重新优化布局与 UI 指令在步骤 5A 内修订完成。**不包含进入步骤 5B、初始化 `web/package.json` 或编写生产代码、Git `commit`/`push` 的授权**。提交后步骤 5A 停在 `待验收 + 待结论`；如仍需调整，将在 5A 内修订并新建 `M1-5A-r3`，不覆盖本快照。（后按此约定执行，见下方 [M1-5A-r3](#m1-5a-r3)。）

<a id="m1-5a-r3"></a>
### M1-5A-r3

- **里程碑 / 版本**：`M1` / `v1.0.0` / 步骤 `5A`（前端原型设计 · 第三轮修订提交）
- **提交时间范围**：2026-12-24（`M1-5A-r2` 待验收期间用户提出进一步美化指令后至 23:51，UTC+8；入库提交 `c9268d3` author time 23:51:59）
- **基线 / 版本**：冻结 PRD v0.7（SHA256 `5d0668b3a0d640a84784837504ef084030889c73afe8d6b05cdfb20b0e0fc480` 未变）、`tech-arch.md` v1.1、`api-contract.md` v1.1、技能基线 `general-1.71.8`；本地 Git 基线：5A 工作起点 `0dbe0f56b6665746da62675c4ec79bdd8a60fcd6` → 5A 证据与原型入库 `c9268d33d3888a753258b9b201499b3a354a94f3`（2026-12-24 23:51，含 evidence 文本、原型与截图 PNG 排除规则）；验收登记提交见其后 `git log`，仅本地 commit，未执行 `git push`
- **修订原因与承接关系**：`M1-5A-r2` 提交后待验收期间，用户于 2026-12-24 提出“原型设计的布局和UI再调整美化一下，比现在好看100倍，做点设计美感，不要AI味”（并指定使用 `trae-remote-official:trae-capabilities` 插件），按进度入口约定在步骤 5A 内修订并新建本轮 `M1-5A-r3`；`r1` / `r2` 原记录与不可变快照完整保留备查（未覆盖）。
- **主要交付材料（含当前 SHA256，全部纳入持久提交快照）**：
  - 唯一权威设计入口：[index.md](../prototype/index.md)（SHA256 `8bc50d089a4703b68004da6b1588257c313231eaccc63282763f71a9497c097c`）
  - 原型与样式交互文件（均在快照内）：
    - [index.html](../prototype/index.html)（SHA256 `357c57db973950603d8fb3446ec68629adff31dc22f3b2e3aab623292a3440fe`）
    - [tokens.html](../prototype/tokens.html)（SHA256 `b6dba37b66d481c119efba359d60b7ce473c8d95220b7bd510ce3f3095f366e4`）
    - [styles.css](../prototype/styles.css)（SHA256 `b4db040aab9f3293d8b89ed81c34ad01dc2e13510032cab30ef96891565b48b8`）
    - [app.js](../prototype/app.js)（SHA256 `39e99458e5667d42e41d9732208fe11168efa30a7d181d3b08fd82ed338c2267`，**与 r2 完全一致未改动**）
    - [design-spec.md](../prototype/design-spec.md)（SHA256 `8a518b3cc03080ab8e2f87ba9e5d1abcdb1650865351cda548bc7f1d4ebd1118`）
  - 任务与基线材料（均在快照内）：[STEP-5A.md](tasks/M1/STEP-5A.md)、[prd.md](../prd/prd.md)、[tech-arch.md](../tech/tech-arch.md)、[api-contract.md](../tech/api-contract.md)、[project-rules.md](../rules/project-rules.md)、[dev-info.md](../info/dev/dev-info.md)
  - 持久提交快照与清单（原仓库路径镜像、自包含）：
    - 快照目录：`docs/test/evidence/M1/M1-5A-r3/submission-snapshot/`
    - [manifest.json](../test/evidence/M1/M1-5A-r3/submission-snapshot/manifest.json)（含全部镜像文件的仓库相对路径、字节数与 SHA256）
  - 验收生效后持久快照（随提交 `f895fc6` 归档，固定保留验收时点版本，后续巡检不回写）：
    - 快照目录：`docs/test/evidence/M1/M1-5A-r3/accepted-snapshot/`（共 19 个文件，含验收时点 `project-progress.md`、`STEP-5A.md` 与 `.gitignore`）
    - [accepted-snapshot/manifest.json](../test/evidence/M1/M1-5A-r3/accepted-snapshot/manifest.json)
- **视觉方案（技术图纸 / 精密仪器面板，冻结 PRD 6.2 约束内）**：图纸网格画布与缩略图网格纸底、等宽编号体系（Tab `01～03`、眉标 `01·～05·`、分栏铭牌 `01/02`、`SAMPLES · 04` 基准线）、工具条顶沿刻度尺、导出动作区浅靛蓝着色、画廊卡悬停顶强调条与箭头位移（无阴影）、一次性错峰入场/抽屉 `right` 滑入/弹窗上升/Toast 上浮（`prefers-reduced-motion` 归零、无闲置循环动画）、细滚动条与选区色、告警与弹窗左侧语义强调条、抽屉英文铭牌眉标——全部纯 CSS/结构细节，零外部资源，详见 [design-spec.md](../prototype/design-spec.md) 1.1。
- **验证证据**：[index.html 验收快照](../test/evidence/M1/M1-5A-r3/accepted-snapshot/docs/prototype/index.html) SHA-256=357c57db973950603d8fb3446ec68629adff31dc22f3b2e3aab623292a3440fe，[app.js 验收快照](../test/evidence/M1/M1-5A-r3/accepted-snapshot/docs/prototype/app.js) SHA-256=39e99458e5667d42e41d9732208fe11168efa30a7d181d3b08fd82ed338c2267，[styles.css 验收快照](../test/evidence/M1/M1-5A-r3/accepted-snapshot/docs/prototype/styles.css) SHA-256=b4db040aab9f3293d8b89ed81c34ad01dc2e13510032cab30ef96891565b48b8，[tokens.html 验收快照](../test/evidence/M1/M1-5A-r3/accepted-snapshot/docs/prototype/tokens.html) SHA-256=b6dba37b66d481c119efba359d60b7ce473c8d95220b7bd510ce3f3095f366e4，[PRD 验收快照](../test/evidence/M1/M1-5A-r3/accepted-snapshot/docs/prd/prd.md) SHA-256=5d0668b3a0d640a84784837504ef084030889c73afe8d6b05cdfb20b0e0fc480。（上述链接均指向不可变验收快照副本，供官方 `--verify-snapshots` 自动配对只读核验。）
- **验证证据**（全部持久归档于 `docs/test/evidence/M1/M1-5A-r3/`，绝不覆盖 r1/r2 历史目录）：
  - **Token 与对比度**：`contrast_check_r3.py` 实跑 **22/22 文本组合 ≥4.5:1，最低 5.91:1**（[contrast-report.md](../test/evidence/M1/M1-5A-r3/contrast-report.md) / [contrast-report.json](../test/evidence/M1/M1-5A-r3/contrast-report.json)）。
  - **严格按 PRD 6.3 原文流程 1～5 的 L2 自动化**：隔离 headless Chrome（独立临时 `user-data-dir`）跑通五条流程与全部回归项，**76/76 布尔断言连续两轮全部通过**（[interaction-test-results.json](../test/evidence/M1/M1-5A-r3/interaction-test-results.json)）。
  - **版式回归排障（r3 关键过程）**：首版新增漏斗阶段序号与加宽内边距使 1440 下漏斗/工具条换行，在 3 条通知堆叠的全流程状态下把左栏 iframe 挤压为 0 高导致点选命中 2 项断言失败；经换回 r2 快照文件 A/B 对照定位，撤回序号、恢复 r2 度量并收紧单元格内边距，最终几何与 r2 一致（工具条 84/149px、漏斗单行 50px、iframe 91px ≥ r2 的 89px）；另将抽屉 transform 滑入改为 `right` 位移动画消除 1/64px 亚像素宽度抖动（`verification/` 留有带探针调试套件与 A/B 记录）。
  - **布局、抽屉与多视口**：四视口空态 + 对比/三色/点选/抽屉/三弹窗/离线/取消/样张共 **16 项全部零横向溢出**（[viewport-overflow-check.json](../test/evidence/M1/M1-5A-r3/viewport-overflow-check.json)）；工具条 1920/1440 单行 84px、1280/900 两行 149px 与 r2 记录一致。
  - **真实键盘与隔离浏览器交叉验证**：Chrome DevTools MCP `isolatedContext="w2md-r3-incognito"` 中真实 `press_key` `Escape` 验证点选退出恢复原 `onlyInScope`、抽屉 Esc 关闭且焦点归还 `btn-open-drawer`，**console 0 error / 0 warn**（[keyboard-cross-check.json](../test/evidence/M1/M1-5A-r3/keyboard-cross-check.json)）。
  - **边界与安全合规**：全部 HTML/JS/CSS 任何位置均无脚本执行权限属性字面，运行时所有 iframe 均无脚本执行权限；零外部 CDN、零外部图片请求、零存储写入、零原生 `alert/confirm/prompt`；未占用 5173/8000 端口；冻结 PRD 哈希未变；`app.js` 未改动。
  - **高清截图**：`docs/test/evidence/M1/M1-5A-r3/screenshots/` 共 15 张 PNG（空态 4 视口、对比态 2 视口、三色、点选、抽屉 2 视口、dirty/导出/帮助弹窗、后端离线、图片取消提示、Token 样张），Agent 已逐张走查。
- **请用户判断**（L3 视觉确认，回应“好看 100 倍、设计美感、不要 AI 味”）：
  1. **整体气质**：图纸网格 + 等宽编号 + 刻度尺的“制图台/仪器面板”语言，是否明显比上一版更有设计感、且不像通用 AI 模板？
  2. **重点细节**：空态画廊的悬停强调条与错峰入场、导出动作区着色、分栏 01/02 铭牌、抽屉铭牌眉标，哪些喜欢/哪些要再调？
  3. **主流程确认**：PRD 6.3 五条主流程草案（三色标记、点选、抽屉调参、离线图片导出）是否符合使用直觉？
  4. **试用方式**：直接双击 [index.html](../prototype/index.html)（或 hash 快捷 `#marks=1` / `#pick=1` / `#drawer=1` / `#modal=dirty`）；样张见 [tokens.html](../prototype/tokens.html) 第 7 节。
- **结论**：`通过 / 用户 L3 视觉验收确认 / 2026-12-24 23:55（UTC+8）`（用户原话“r3 视觉验收通过，按规则检查并提交 evidence 文本文件”；同轮授权检查并提交 evidence 文本文件——文本证据已由提交 `c9268d3` 入库、测试截图 PNG 按 `.gitignore` 规则排除不入库。`M1-5A-r1` 未通过与 `M1-5A-r2` 被取代记录均保留于上方备查）
- **事件说明**：本次提交依据用户 2026-12-24“布局和UI再调整美化、好看100倍、设计美感、不要AI味”指令在步骤 5A 内修订完成，插件使用按其指定经 `trae-capabilities/plugin-discovery` 检索（最佳匹配能力已安装，未新增安装）。**不包含进入步骤 5B、初始化 `web/package.json` 或编写生产代码、Git `commit`/`push` 的授权**。提交时（2026-12-24 23:51）步骤 5A 按流程停在 `待验收 + 待结论`，不覆盖本快照；2026-12-24 23:55（UTC+8）用户明确回复“r3 视觉验收通过，按规则检查并提交 evidence 文本文件”，`M1-5A-r3` 验收通过，阶段 5A 转为 `已完成 + 已通过`（`M1-5A-r2` 待验收提交在 r3 提交时已按约定被取代、原快照保留）；随后执行本地 Git 提交 `f895fc6` 完成验收登记与 `accepted-snapshot` 归档（未 push），停在步骤 5A 完成点等待用户授权进入 5B。若用户在 5B 授权前提出进一步 5A 修改意见，按既有约定在 5A 内修订并新建 `M1-5A-r4` 重新提交验收。

<a id="m1-5b-r1"></a>
### M1-5B-r1

- **里程碑/交付版本 / 技术阶段**：M1 / v1.0.0 / 步骤 5B（前端细化与共享契约冻结，分离式标准路径，无托管）
- **提交时间 / 范围**：2026-12-25 01:05（UTC+8） / 步骤 5B 全部范围（`T-004` 12 类状态矩阵、异常恢复与点选原子交互；`T-005` 字段级共享契约 v1.2 第 6 节与错误/警告/上游张力冻结；`T-006` 前端模型归属、`PrefsSchema` 白黑名单与沙箱/srcdoc/点选/编辑器接口冻结及交付汇总）
- **基线与材料版本**：冻结 PRD v0.7（SHA256 `5d0668b3a0d640a84784837504ef084030889c73afe8d6b05cdfb20b0e0fc480` 未改动）；`tech-arch.md` v1.1 已验收基线（本轮零修改）；`api-contract.md` 第 1～5 节与数据字典 166 行保持 `v1.1` 已生效基线逐字零改动，文末新增第 6 节为 **v1.2 提交候选**（随本次 `M1-5B-r1` 提交，经用户验收通过后正式生效）；前置原型已验收基线 `M1-5A-r3`（`docs/prototype/index.md` 已如实标注当前正式生效设计基线仍为 `M1-5A-r3`）；Skill 创建基线 `general-1.71.8` 保留、本机原位执行版本 `general-1.72.0`（`dev-info.md` v1.2 已登记）；本地 Git 基准 commit `cd1573b58377280c30f734f49f1b215177afc2be`（5B 启动前 HEAD；`origin/main` 为 `c9268d3`）——**本次未执行 `git add`/`git commit`/`git push`，全部 5B 工作区改动已固定于下方持久提交快照**。
- **主要交付材料**（以下交付/基线文件全部镜像存入持久提交快照，源文件与快照哈希一致）：
  - 原型与唯一权威入口：[index.html](../prototype/index.html)、[index.md](../prototype/index.md)、[app.js](../prototype/app.js)、[styles.css](../prototype/styles.css)、[tokens.html](../prototype/tokens.html)
  - 规格、契约与索引：[design-spec.md](../prototype/design-spec.md)（第 7～8 章）、[api-contract.md](../tech/api-contract.md)（v1.2 第 6 节提交候选）、[tech/INDEX.md](../tech/INDEX.md)、[STEP-5B.md](tasks/M1/STEP-5B.md)（验证表与阶段完成结果）
  - 随快照固定的基线文件（路径代码列出）：`docs/prd/prd.md`、`docs/tech/tech-arch.md`、`docs/rules/project-rules.md`、`docs/info/dev/dev-info.md`、`.gitignore`
  - 持久提交快照与清单：快照目录 `docs/test/evidence/M1/M1-5B-r1/submission-snapshot/`（按原仓库相对路径镜像，另含全部定稿验证 JSON/MD 报告镜像）；[manifest.json](../test/evidence/M1/M1-5B-r1/submission-snapshot/manifest.json)（记录每个镜像文件的仓库相对路径、`sha256` 与 `sizeBytes`）；快照内进度副本以代码路径给出（避免递归加载为活动分卷）：`docs/test/evidence/M1/M1-5B-r1/submission-snapshot/docs/plan/project-progress.md`。
- **验证证据**：[T-004 12 状态与点选原子验证报告](../test/evidence/M1/M1-5B-r1/t004-state-matrix-results.json) SHA-256=13aec45a8ee669920162e0ac142fb86448149bdee8d1300a4e92a2865bc40261，[多视口与 12 态 84px 高度预算报告](../test/evidence/M1/M1-5B-r1/viewport-overflow-check.json) SHA-256=740e76830724db57fc4b25b3bcafa8f292e42ccc2174914ae1351f0671e8bd9d，[5A 主流程 76 项回归报告](../test/evidence/M1/M1-5B-r1/5a-regression-results.json) SHA-256=24d2f45e6ddcb711dd4537d5a9a0bb5d9d36a0a9482201e2bfeef8dc09b2df91，[T-005 契约 v1.2 diff 与集合覆盖报告](../test/evidence/M1/M1-5B-r1/t005-contract-check.json) SHA-256=a3f3d67aade0f6a5f0b95491827949c38484f06baaec7620f35cd3d29fc31e91，[T-006 模型/白名单/接口核对报告](../test/evidence/M1/M1-5B-r1/t006-model-prefs-check.json) SHA-256=f72d5311a3796fb2b6f5703efc271cb2724d343a3756815a797485f627250bcb。（以上 5 项链接与 SHA-256 一一配对，供官方 `--verify-snapshots` 自动核验。）
- **验证详情补充**（全部持久归档于 `docs/test/evidence/M1/M1-5B-r1/`，非临时目录）：
  - **T-004（L2 12 状态 + L1 选择器原子回滚）**：隔离无痕真实 Chrome（`--incognito` + 独立临时 `user-data-dir` + `--disable-extensions`，CDP 127.0.0.1 随机端口）逐一通过切换器按钮触发 **12/12 状态通过、208/208 布尔断言通过**；7 类 dirty 点选触发源 ×（按钮取消 / Esc 取消 / 确认）共 21 组快照逐字比对通过；`全部重置` 保留 `customCssSelectors`、4 类新输入清空全部 4 个选择器字段；5 值 `action` 分发全过；0 字节空文件（400 `INVALID_PARAMS`/`EMPTY_FILE`）与多文件提示、纯文本粘贴确认（`PLAIN_TEXT_PASTE`）与临时资源过期恢复均通过。
  - **真实键盘与视口走查**：原生 CDP `Input.dispatchKeyEvent` 12 项键盘断言通过；Chrome DevTools MCP 在 `isolatedContext="w2m-5b-incognito"` 隔离上下文用真实 `press_key` 发送 `Escape`/`ArrowUp` 四组场景全过（见 [keyboard-cross-check.json](../test/evidence/M1/M1-5B-r1/keyboard-cross-check.json)，测后已关闭测试页）；4 视口无横向溢出、1440 全部 12 状态工具条单行 84px、已载入左栏 iframe ≥60px、抽屉宽 ≤560px（见 [viewport-overflow-check.json](../test/evidence/M1/M1-5B-r1/viewport-overflow-check.json)）；本地截图 PNG 位于 `docs/test/evidence/M1/M1-5B-r1/screenshots/`（按 `.gitignore` 规则不入库、不建链接），Agent 已逐张查看关键截图走查。
  - **5A 已验收回归**：在 5B 最终原型代码上复跑 5A 验收脚本（复制执行，不改 `M1-5A-r3` 原目录）**76/76 通过**（见 [5a-regression-results.json](../test/evidence/M1/M1-5B-r1/5a-regression-results.json)）。
  - **T-005 契约核对**：与 v1.1 原件（SHA256 `33157a2327ce478431c3fec1ae1d70382d73a61359a42f06322faeb1829cfee1` 已写入报告）逐行比对第 1～5 节与数据字典及注记 607 行零删改、166 行全 8 列；35 错误码、`WarningItem` 9、`QualityWarning` 12、`action` 5 映射对称差全空且每 code 唯一动作正确；序列化方向与 `requestId` 规则断言全过（[t005-contract-check.md](../test/evidence/M1/M1-5B-r1/t005-contract-check.md)）。
  - **T-006 接口冻结核对**：`ConversionResult` 9、`ImageAsset` 12、`RemovedRegion` 4、`FunnelMetrics` 6、`ImageItemResult` 11 与数据字典对称差全空；`manualBackup` 在 `SessionState` 顶层；`PrefsSchema` 28 白名单键与 `tech-arch` 8.3 完全相等且与黑名单互斥；沙箱 8 组合真值表、`buildPreviewSrcdoc` 顺序、`cleanups` 与 `CodeEditor` 仅 5 个批准 CodeMirror 子包懒加载断言全过（[t006-model-prefs-check.md](../test/evidence/M1/M1-5B-r1/t006-model-prefs-check.md)）。
  - **首跑偏差诚实留痕**：T-004 与视口首跑、T-005 与 T-006 核对首跑中发现的 3 处原型真实缺陷及测试脚本选择器/枚举解析问题均已保留首跑原始 JSON（`t004-state-matrix-first-run.json`、`viewport-overflow-first-run.json`、`t005-contract-check-first-run.json`、`t006-model-prefs-check-first-run.json` 均在本证据目录内）并在 `design-spec.md` 7.6 与 `STEP-5B.md` 逐项登记根因、修复动作和复测结果，未删除失败证据假装一次通过。
  - **质量门控**：所有浏览器实测 `console` 0 error、0 warning、0 未捕获异常；原型源码与运行时 DOM 无禁脚本沙箱字面、零外部 CDN、零 `localStorage`/`sessionStorage` 写入、零原生 `alert/confirm/prompt`；冻结 PRD SHA256 未变；官方只读脚本（`check_project_docs.py --strict`、`--verify-snapshots`、`check_project_info.py`、`check_local_secrets.py`）终检全部 exit 0。
- **任务核对**：`T-004`（2 行必验）、`T-005`（3 行必验）、`T-006`（2 行必验）共 3 个任务 **7/7 行必验项全部已通过**并在 `STEP-5B.md` 第 6、7 列回填实际结果与持久证据链接，任务总表与三个调度块状态均为 `已完成`（正式验收记录统一链接本记录，用户结论以本记录为准不代签）；`T-001`～`T-006` 累计 **6/52 已完成**，其余 `T-007`～`T-052` 共 **46 个仍为 `待开发`**。
- **剩余风险与未验证项**：① 原型仍为内置模拟数据与内容块，未接真实后端 HTTP、真实 Turndown/GFM 流水线与文件落盘，状态切换器为 5C 不交付的调试工具；② 契约第 6 节 zod/Pydantic 规则与 `PrefsSchema`/`CodeEditor` 接口为**文档级冻结规格**，尚未生成 5C/5D 代码与依赖锁文件，真实后端错误码、流式取消、健康探测与真实 Turndown 行为待后续阶段实证；③ 冻结 PRD 全部 71 个 Given/When/Then 业务场景、H-18 基准标注集（`T-046`）与全链路性能/并发/安全测试均未执行（留待对应授权阶段）；④ 5B 改动尚未提交 Git（未获 Git 写授权），跨机或干净克隆回取当前版本需从持久快照 `submission-snapshot/` 提取或在后续获得用户 Git 提交授权后入库。
- **请用户判断**（仅 L3 业务体验与是否接受交付，L1/L2 客观检查已由 Agent 独立完成不重复交签）：
  1. **12 类状态的提示强度与恢复手感**：加载态「更新中…」文字标签 + 半透明遮罩保留旧结果的呈现是否清晰不误导？多警告按 code 去重合并、紧凑汇总条（「仅看汇总 / 展开警告列表」「展开全部明细」）常驻可手动关闭，以及右下角浮动下载进度胶囊是否顺手？（可双击打开 [index.html](../prototype/index.html)，点右下角「5B 状态预览」逐个切换，或直达 `#state=dirty-conflict`、`#state=resource-expired`、`#state=login-wall-truncated`、`#state=success-warning` 试用。）
  2. **点选与手改保护交互**：手改后点选仅暂存「待确认后应用，取消保持原样」，取消/Esc 完全回滚、确认备份旧手改到 `manualBackup` 后重转，以及 `撤销上次` 只弹末条排除、`全部重置` 保留手输 CSS 是否符合你的预期？
  3. **是否确认 v1.2 契约第 6 节与前端接口定稿并验收通过步骤 5B**：是否接受 `api-contract.md` 第 6 节口径（`INVALID_PARAMS` 空文件 400 `EMPTY_FILE` 与其余 422、包内单资源 >`10485760` 跳过统计公式、`ImageSourceRef` 键名 `key`、后端请求 `extra="forbid"`/前端响应 `zod` `strip`、`ErrorBody.requestId` 必填 string 与 `ApiError.requestId` 可空）与 `design-spec.md` 第 7～8 章定稿正式生效，并给出 5B 验收结论？若确认通过请明确回复「验收通过 5B」（或说明验收意见）；**通过后如需进入实现，既定分离式 URL 切片最小闭环计划从 `T-007` 启动，届时仍须用户另行明确授权进入下一实现阶段，本次授权不包含 5C、写生产代码或 Git 提交/推送。**
- **结论 / 用户反馈 / 通过时间**：待结论 / 无 / 无
- **提交事件**：2026-12-25 01:05（UTC+8）完成 `T-004`～`T-006` 全部任务级 L1/L2 必验项与质量门控，生成不可变持久提交快照 `docs/test/evidence/M1/M1-5B-r1/submission-snapshot/` 与 `manifest.json` 后首次提交步骤 5B 整阶段验收，阶段 5B 转为 `待验收 + 待结论`。本提交停在 `待验收 + 待结论` 门控，**不含进入 5C、写 `web/` 生产代码、初始化包清单或执行 Git `commit`/`push` 的授权**。若待验收期间用户提出实质修改，按「待验收提交失效」先将阶段转回 `进行中 + 未提交`、保留 `M1-5B-r1` 原记录与快照不变，修订完成后新建 `M1-5B-r2` 重新提交。；2026-12-25 09:53（UTC+8）失效事件：用户要求「检查复核5B」，独立只读复核发现警告清理与原型不一致、下载进度位置偏离 PRD 字面、`UiWarningView` 模型缺口等 R-1～R-6 修订项，用户在选项中明确确认「全修并提 r2（回控件旁）」，按「待验收提交失效」`M1-5B-r1` 自此时起失效、不再作为验收依据（上方原结论、基线材料、`SHA-256=` 配对与 `submission-snapshot/` 均原样保留未覆盖），后继修订 `M1-5B-r2` 重提后关联链接。新提交已重提并关联（2026-12-25 10:10 UTC+8）：[M1-5B-r2](#m1-5b-r2)。

<a id="m1-5b-r2"></a>
### M1-5B-r2

- **里程碑/交付版本 / 技术阶段**：M1 / v1.0.0 / 步骤 5B（前端细化与共享契约冻结，分离式标准路径，无托管；本记录为 `M1-5B-r1` 待验收复核修订后的重新提交）
- **提交时间 / 范围**：2026-12-25 10:10（UTC+8） / 步骤 5B 全部范围（`T-004` 12 类状态矩阵、异常恢复与点选原子交互复核修订；`T-005` 字段级共享契约 v1.2 第 6 节与 `UiWarningView`/`UiRecoveryAction`/`details` 模型复核修订；`T-006` 前端模型/白名单/接口文稿勘误、证据汇总与整阶段重提）
- **基线与材料版本**：冻结 PRD v0.7（SHA256 `5d0668b3a0d640a84784837504ef084030889c73afe8d6b05cdfb20b0e0fc480` 未改动）；`tech-arch.md` v1.1 已验收基线（本轮零修改）；`api-contract.md` 第 1～5 节与数据字典 166 行保持 `v1.1` 已生效基线逐行零改动（直接以 `git show HEAD:docs/tech/api-contract.md` 比对 607 行相等），文末第 6 节为 **v1.2 提交候选**（随本次 `M1-5B-r2` 提交，经用户验收通过后正式生效；前一候选 `M1-5B-r1` 已失效仅备查）；前置原型已验收基线 `M1-5A-r3`（`docs/prototype/index.md` 已标注当前正式生效设计基线仍为 `M1-5A-r3`）；Skill 创建基线 `general-1.71.8` 保留、本机原位执行版本 `general-1.72.0`；本地 Git 基准 commit `cd1573b58377280c30f734f49f1b215177afc2be`（`HEAD` 未变）——**本次未执行 `git add`/`git commit`/`git push`，全部 5B r2 工作区改动已固定于下方持久提交快照**。
- **主要交付材料**（以下交付/基线文件全部镜像存入 r2 持久提交快照，源文件与快照哈希一致）：
  - 原型与唯一权威入口：[index.html](../prototype/index.html)、[index.md](../prototype/index.md)、[app.js](../prototype/app.js)、[styles.css](../prototype/styles.css)、[tokens.html](../prototype/tokens.html)
  - 规格、契约与索引：[design-spec.md](../prototype/design-spec.md)（第 2.2、7、8 章）、[api-contract.md](../tech/api-contract.md)（v1.2 第 6 节提交候选）、[tech/INDEX.md](../tech/INDEX.md)、[STEP-5B.md](tasks/M1/STEP-5B.md)（验证表与 `M1-5B-r2` 阶段完成结果）
  - 随快照固定的基线文件（路径代码列出）：`docs/prd/prd.md`、`docs/tech/tech-arch.md`、`docs/rules/project-rules.md`、`docs/info/dev/dev-info.md`、`.gitignore`
  - 持久提交快照与清单：快照目录 `docs/test/evidence/M1/M1-5B-r2/submission-snapshot/`（按原仓库相对路径镜像 23 个文件，另含全部定稿验证 JSON/MD 报告镜像）；[manifest.json](../test/evidence/M1/M1-5B-r2/submission-snapshot/manifest.json)（记录每个镜像文件的仓库相对路径、`sha256` 与 `sizeBytes`）；快照内进度副本以代码路径给出（避免递归加载为活动分卷）：`docs/test/evidence/M1/M1-5B-r2/submission-snapshot/docs/plan/project-progress.md`。
- **验证证据**：[T-004 12 状态/生命周期/DOM 契约验证报告](../test/evidence/M1/M1-5B-r2/t004-state-matrix-results.json) SHA-256=036f0119080404f301c292f6becd378f47aced7106faf7d9af25cddb548b5e25，[多视口与在线/本地高度预算报告](../test/evidence/M1/M1-5B-r2/viewport-overflow-check.json) SHA-256=41a1e61629e665f84d83d5611278eadd947e4261046c17bafecb3ccf31ae4e36，[5A 主流程 76 项回归报告](../test/evidence/M1/M1-5B-r2/5a-regression-results.json) SHA-256=b23773a770d3bf015e1d4d2933b764988b45decb70e7e8dcc99a95174b39024c，[T-005 契约 v1.2 与 r2 修订核对报告](../test/evidence/M1/M1-5B-r2/t005-contract-check.json) SHA-256=1466ddeaf8c4e49af51bfba4d25fc561b23ecc45d0b5a73fd6a8dff308ea2306，[T-006 模型/白名单/接口核对报告](../test/evidence/M1/M1-5B-r2/t006-model-prefs-check.json) SHA-256=d10e5ca7cd100732b566ac87faf14644d8452510af960a16093bfacb8668bde6。（以上 5 项链接与 SHA-256 一一配对，供官方 `--verify-snapshots` 自动核验。）
- **验证详情补充**（全部持久归档于 `docs/test/evidence/M1/M1-5B-r2/`，独立目录生成，绝不覆盖 `M1-5B-r1` 历史报告）：
  - **T-004（L2 12 状态 + L1 选择器原子与警告生命周期）**：隔离真实 Chrome（`--incognito` + 独立临时 `user-data-dir` + `--disable-extensions`，CDP 127.0.0.1 随机端口）逐一通过切换器按钮触发 **12/12 状态通过、228/228 布尔断言通过**；7 类 dirty 点选触发源 ×（按钮取消 / Esc 取消 / 确认）21 组快照逐字比对通过；新增复核盲区断言全部通过——新 URL 成功加载后旧 `UPSTREAM_HTTP_ERROR` 残留为 0、切「全文去噪」或手动锁定正文后 `SMART_FALLBACK` 自动消除、本地参数微调不误删未处理 `http` 错误、全部 `data-code` 通知 `source` 属于封闭四值且键等于 `source:code`、DOM 中 `data-action` 仅含 4 个 `QualityWarning` 动作值而 `data-recovery-action` 仅含 11 个 `UiRecoveryAction.key`（空文件 `reselect-file` 与超时 `retry-request` 按钮真实点击生效）。
  - **下载进度位置与键盘/视口实测**：下载进度胶囊 `#dl-status-pill` 在 `image-downloading`、`image-partial-fail`、`resource-expired` 三态均位于「图片处理」分段控件所在 `.tb-cell` 内，`position` 非 `fixed`、`box-shadow === 'none'`，主按钮文案精确为 `导出离线包 .zip`；原生 CDP `Input.dispatchKeyEvent` 12 项键盘断言通过；Chrome DevTools MCP 在 `isolatedContext="w2m-5b-r2-incognito"` 真实 `press_key` 四组场景全过（[keyboard-cross-check.json](../test/evidence/M1/M1-5B-r2/keyboard-cross-check.json)，测后已关闭测试页）；4 视口（1920/1440/1280/900）无横向溢出，1440 在线态工具条保持 84px 单行，本地内联胶囊态工具条自然两行 149px 时左栏 iframe 实测高度 **188～274px**（均 ≥60px），抽屉宽 ≤560px（[viewport-overflow-check.json](../test/evidence/M1/M1-5B-r2/viewport-overflow-check.json)）；本地 PNG 位于 `docs/test/evidence/M1/M1-5B-r2/screenshots/`（按规则不入库不建链接）。
  - **5A 已验收回归**：在 r2 最新原型代码上复跑 5A 76 项验收断言 **76/76 通过**（[5a-regression-results.json](../test/evidence/M1/M1-5B-r2/5a-regression-results.json)）。
  - **T-005 契约核对**：v1.1 原件直接取自 `git show HEAD`（LF 归一后 SHA256 仍为 `33157a23…cfee1`），第 1～5 节与数据字典及注记 607 行逐行零删改、166 行全 8 列；35 错误码、`WarningItem` 9、`QualityWarning` 12、`action` 5 对称差全空；r2 新增 12 项专项核对全部通过（`UiRecoveryAction` 11 键在 6.3.1 与 6.4.5 间差集为空、6.3.1 details 键列全部包含于 6.2.3 白名单、`source` 四值与 `key` 示例前缀一致、`hasUserInfo` 在 TS 代码块内定义且 Node 实测 `[false, true, true, true, false]` 通过、第 6 节与规格无 `？——`/`TS 代码块中写` 等草稿残留），内部联动官方 `--strict` exit 0（[t005-contract-check.md](../test/evidence/M1/M1-5B-r2/t005-contract-check.md)）。
  - **T-006 接口冻结核对**：`ConversionResult` 9、`ImageAsset` 12、`RemovedRegion` 4、`FunnelMetrics` 6、`ImageItemResult` 11 与数据字典对称差全空；`manualBackup` 在 `SessionState` 顶层；`PrefsSchema` 28 白名单键与 `tech-arch` 8.3 完全相等且与黑名单互斥；沙箱 8 组合、`buildPreviewSrcdoc` 顺序、`cleanups` 与 CodeMirror 懒加载断言全过（[t006-model-prefs-check.md](../test/evidence/M1/M1-5B-r2/t006-model-prefs-check.md)）。
  - **首跑与历史不可变留痕**：`M1-5B-r1` 目录（含 5 个原报告、首跑失败报告与 `submission-snapshot/`）本轮**零字节改动**，本记录上方 `M1-5B-r1` 的 5 个 `SHA-256=` 配对继续与现存 r1 报告字节一致、官方自动核验同时匹配 5A 与 r1/r2 配对。`M1-5B-r2` 首轮测试的两次测试脚本选择器/语句顺序失败原始 JSON（`t004-state-matrix-first-run.json`、`t004-state-matrix-second-run.json`）亦原样保留在 r2 证据目录，根因与产品无关的验证过程已写入 `design-spec.md` 7.6。
  - **质量门控**：所有浏览器实测 `console` 0 error、0 warning、0 未捕获异常；原型源码与运行时 DOM 无禁脚本沙箱字面、零外部 CDN、零 `localStorage`/`sessionStorage` 写入、零原生 `alert/confirm/prompt`；冻结 PRD SHA256 与 `tech-arch.md` 未变；`web/` 与 `server/` 无生产代码和包清单新增；官方只读脚本终检结果见本提交后独立终检输出（不改动已快照文件）。
- **任务核对**：`T-004`（2 行）、`T-005`（3 行）、`T-006`（2 行）共 3 个任务 **7/7 行必验项全部已通过**并在 `STEP-5B.md` 第 6、7 列回填 r2 实际结果与持久证据链接，任务总表与三个调度块状态均为 `已完成`（`T-004`/`T-005` 从复核退回的 `开发中` 恢复为 `已完成`）；正式验收记录统一链接本记录 `#m1-5b-r2`，用户结论以本记录为准不代签；累计 `T-001`～`T-006` **6/52 已完成**，其余 `T-007`～`T-052` 共 **46 个仍为 `待开发`**。
- **剩余风险与未验证项**：① 原型仍为内置模拟数据与内容块，未接真实后端 HTTP、真实 Turndown/GFM 流水线与文件落盘，切换器为 5C 不交付的调试浮层；② 契约第 6 节 zod/Pydantic 规则、`UiRecoveryAction` 11 键分发与 `PrefsSchema`/`CodeEditor` 接口为**文档级冻结规格 + 原型演示**，尚未生成 5C/5D 代码，真实后端错误码与恢复、流式取消与 Turndown 行为待后续阶段实证；③ 冻结 PRD 全部 71 个 Given/When/Then 业务场景、H-18 基准集与全链路性能/安全测试未执行（留待对应授权阶段）；④ 5B r2 改动尚未提交 Git（未获 Git 写授权），跨机或干净克隆回取当前版本需从持久快照 `docs/test/evidence/M1/M1-5B-r2/submission-snapshot/` 提取或在后续获得用户 Git 提交授权后入库。
- **请用户判断**（仅 L3 业务体验与是否接受交付，L1/L2 客观检查已由 Agent 独立完成不重复交签）：
  1. **R-2 修订后的下载进度与本地态工具条观感（本次核心调整）**：请打开 [index.html](../prototype/index.html)，切「图片处理 → 本地下载」（或点右下角「5B 状态预览」里的 `08 图片下载中`/`09 部分下载失败`/`06 临时资源过期`），看**图片模式控件旁**的进度胶囊（无阴影、紧贴图片模式按钮）、主按钮「导出离线包 .zip」以及此时工具条自然分为两行（1440 下高约 149px、左右预览内容仍完整不溢出）是否符合你的审美与使用习惯？另右下角「5B 状态预览」深色胶囊为原型调试入口（标注 5C 不交付），请知悉它不是最终产品按钮。
  2. **R-1 警告自动清理手感与 R-3 错误恢复动作**：试用 `04 业务错误` 出现后重新提交普通公网 URL（看成功后旧红错条自动消失）、`10 智能回退去噪` 出现后切工具条「全文去噪」（看回退警告自动消除）、`06 临时资源过期` 点「重新导入原文件」恢复预览；是否接受 `api-contract.md` 新增的 `UiRecoveryAction` 封闭 11 键模型与 `action`/`recoveryActions` 互斥分工、6.4.4 两条生命周期规则？
  3. **是否确认验收通过步骤 5B**：是否确认 `api-contract.md` 第 6 节 v1.2 与 `design-spec.md` 第 7～8 章（含本轮 `M1-5B-r2` 修订）正式生效并验收通过 5B？若确认通过请明确回复「验收通过 5B」（或说明修改意见）；**若需再改，将按「待验收提交失效」保留 r2 快照并新建 `M1-5B-r3` 重提。通过后如需进入实现，按既定 URL 切片最小闭环计划从 `T-007` 启动，届时仍须用户另行明确授权进入下一实现阶段——本次提交不包含 5C、写生产代码或 Git 提交/推送的授权。**
- **结论 / 用户反馈 / 通过时间**：已通过 / 用户明确原话「验收通过 5B」，确认覆盖本提交 M1-5B-r2 全部范围（含 R-1～R-6 复核修订后的 12 类状态与警告清理交互、下载进度回图片模式控件旁与 `导出离线包 .zip`、api-contract.md v1.2 第 6 节 `UiRecoveryAction` 与 `UiWarningView` 契约、design-spec.md 第 7～8 章模型与接口冻结）；L1/L2 客观项此前已 7/7 通过，L3 业务体验与契约接受由用户本人确认 / 2026-12-25 10:18（UTC+8）
- **提交事件**：2026-12-25 10:10（UTC+8）完成 `M1-5B-r1` 失效后的 R-1～R-6 全部复核修订、新目录全套重验（228/228 断言、MCP `press_key` 交叉验证、5A 76/76 回归、契约与模型专项核对全部通过）并生成独立不可变持久提交快照 `docs/test/evidence/M1/M1-5B-r2/submission-snapshot/` 与 `manifest.json`（源文件、快照文件与 manifest 三方 SHA-256 一致），按用户「全修并提 r2（回控件旁）」授权重新提交步骤 5B 整阶段验收，阶段 5B 由 `进行中 + 未提交` 恢复为 `待验收 + 待结论`，`T-004`/`T-005` 恢复 `已完成`。原 `M1-5B-r1` 记录、原结论行、原基线与快照保持原封未动并继续通过官方 SHA-256 配对核验。本提交停在 `待验收 + 待结论` 门控，**不含进入 5C、写 `web/` 生产代码、初始化包清单或执行 Git `commit`/`push` 的授权**。；2026-12-25 10:18（UTC+8）验收通过事件：用户明确给出结论「验收通过 5B」，本提交 `M1-5B-r2` 正式验收通过，阶段 5B 由 `待验收 + 待结论` 转为 `已完成 + 已通过`。`api-contract.md` v1.2 第 6 节、`design-spec.md` 第 7～8 章及原型设计基线在活文档中的生效状态说明已同步更新为正式生效；**提交时不可变快照 `submission-snapshot/` 与验证报告保持原字节不变**（原 `SHA-256=` 配对继续有效），验收通过时的生效版本已另行归档至 `docs/test/evidence/M1/M1-5B-r2/accepted-snapshot/` 并附 `manifest.json`。本次验收通过**不包含进入 5C/5D 编码、写 `web/` 生产代码、初始化包清单、安装依赖或执行 Git `add`/`commit`/`push` 的授权**；本地 Git `HEAD` 保持 `cd1573b` 不变，工作区改动提交须待用户另行明确授权。

---
## 用户确认记录

| 日期时间 | 事项 | 类型（不适用/豁免/基线/变更/托管授权/有条件通过） | 结论 | 依据（一句话） |
| 2026-12-26 01:11 | 步骤 7 候选 `M1-7-r1` 验收通过（L3 结论） | 基线 | 确认 `M1-7-r1` 验收通过，步骤 7 转为 `已完成 + 已通过` 并以 `M1-7-r1` 为当前正式生效系统联调基线（整合实现基线 `M1-6-r2` 与联调修复一并生效；累计任务池 44/52，步骤 1-2～7 全部 `已完成 + 已通过`）。**不包含**启动步骤 8、Git 本地提交或推送的授权 | 用户原话：「验收通过 M1-7-r1」 |
|---------|------|------|------|------|
| 2026-12-23 21:29 | 转换执行位置（共享契约边界） | 基线 | 前端浏览器执行 Turndown；Python 后端负责 URL 抓取与本地文件解析 | 会话 AskUserQuestion 选择“前端执行（推荐）” |
| 2026-12-23 21:29 | “单 HTML 文件”输出含义（范围边界） | 基线 | 指 Markdown 渲染版单 HTML（内嵌样式），非原网页归档 HTML | 会话 AskUserQuestion 选择“Markdown 渲染版 HTML（推荐）” |
| 2026-12-23 21:29 | URL 抓取与 SPA 范围（范围与轻量取舍） | 基线 | P0 以 httpx 静态抓取为主，无头浏览器不进入 P0 | 会话 AskUserQuestion 选择“静态抓取为主（推荐）” |
| 2026-12-23 21:29 | 使用形态与 SSRF 内网策略（权限与安全边界） | 基线 | 本地/内网个人工具，无登录鉴权；默认拦截内网 URL，提供显式开关放行 | 会话 AskUserQuestion 选择“本地/内网个人工具（推荐）” |
| 2026-12-23 21:39 | 图片处理双模式纳入 P0 范围 | 基线 | 含图片网页必须支持两种图片方式：1. 在线 URL 链接；2. 下载图片到本地、Markdown 引用本地文件（离线适用） | 用户会话原话提出，已落 PRD `P0-9` 与第 8.1 节第 5 条 |
| 2026-12-23 21:46 | 场景优先级与无关内容去噪目标 | 基线 | 重点是在线 URL 转 MD，其次是浏览器另存为网页转 MD（仍为 P0）；广告、浮动窗口、左右侧栏无关内容不转 Markdown | 用户会话原话提出，已落 PRD 1.2/2.3/8.1 第 6 条与 `P0-5`/`P0-10` |
| 2026-12-23 22:03 | 查漏补缺范围采纳（防乱码规则与补充功能） | 基线 | A 组 5 项防乱码规则全部纳入 P0；B 组纳入原文出处、媒体占位、去噪区域可视标记；效率小套件留 P1 | 会话 AskUserQuestion 明确作答，已落 PRD v0.4 第 8.1 节第 7 条 |
| 2026-12-23 22:10 | 点选模式双子模式范围确认 | 基线 | 点选排除保留 P0 轻量版；点选选取（点哪块只转哪块）纳入 P0 并与排除共用点选器（合并至 `P0-10`） | 会话 AskUserQuestion 明确作答，已落 PRD v0.5 第 8.1 节第 8 条与 `P0-10` |
| 2026-12-23 22:27 | 北极星目标确认与评审整改授权 | 基线 | 最高目标为“把网页上我想要的主要内容不缺失、不重复地转化保存下来”；授权全面修复评审 5 阻断 + 5 影响 + 3 建议问题（保持已确认 P0 范围不删减） | 用户会话原话 + AskUserQuestion“全面按目标修订”，已落 PRD v0.6 第 1.2/1.5/8.1 第 9 条 |
| 2026-12-23 22:38 | 二次复核修补授权 | 基线 | 授权修补二次复核 3 项实质问题（样式表生命周期、锁定 uid 取 workDoc、Frontmatter 剥离渲染）与 4 处文字统一，不改动已确认范围 | 会话 AskUserQuestion“授权修补后重提”，已落 PRD v0.7 |
| 2026-12-23 23:41 | 步骤 1-2 PRD 验收通过与定稿冻结 | 基线 | 确认 PRD v0.7（M1-1-2-r7）验收通过并定稿冻结；允许进入步骤 3（不含跨阶段托管） | 用户原话“验收通过，进入步骤3” |
| 2026-12-24 14:04 | 步骤 3 技术架构（M1-3-r2）验收通过 | 基线 | 确认步骤 3 技术架构 v1.1、API 契约与数据字典 v1.1、ADR-001～004（转已接受）及开发环境基线验收通过并正式生效 | 用户原话“验收通过，确认四项推荐” |
| 2026-12-24 14:04 | 确认项 1：前端/后端技术栈与精确依赖基线（H-5 闭环） | 基线 | 确认 React 19.3.1 + Vite 7.3.8 + TS 5.9.3 + Radix UI + Tailwind 4.3.5（`tailwindcss` 归入 `devDependencies`，前端 22 生产 + 14 开发依赖）与 FastAPI 0.168.4 + Uvicorn 0.58.0 + uv、pnpm 12.23.0 24h 冷静期基线 | 用户明确“确认四项推荐”，对应推荐第 1 项 |
| 2026-12-24 14:04 | 确认项 2：PRD `P0-5` 用例 7 URL 预期测试基准勘误口径 | 基线 | 不改冻结 PRD 文件与哈希；代码用标准 `new URL`，步骤 8 测试基准对该 fixture 预期取 `https://target-site.com/post/doc`（保留绝不含 localhost 断言） | 用户明确“确认四项推荐”，对应推荐第 2 项 |
| 2026-12-24 14:04 | 确认项 3：左栏去噪可视标记沙箱细化口径 | 基线 | 需父页面读 DOM 的场景（点选，或完整原网页且标记开启）用 `sandbox="allow-same-origin"`（严禁 `allow-scripts`）+ CSP meta 并销毁重建；无需读 DOM 保持 `sandbox=""` 且预览链接去 `href` | 用户明确“确认四项推荐”，对应推荐第 3 项 |
| 2026-12-24 14:04 | 确认项 4：PRD `P0-5` 用例 1 `raw-full` 测试断言口径 | 基线 | 不改冻结 PRD 文件与哈希；`smart`/`denoised-full` 严格断言导航/侧栏/页脚/悬浮/弹窗不出现，`raw-full` 断言隐藏副本与悬浮弹窗不出现、允许可见普通静态侧栏链接文本 | 用户明确“确认四项推荐”，对应推荐第 4 项 |
| 2026-12-24 17:30 | 进入步骤 4 任务拆解授权 | 基线 | 允许进入步骤 4，编制里程碑开发计划、阶段任务拆解与验证计划并在完成后提交步骤 4 验收；不含自动进入步骤 5A、业务编码或前后端依赖初始化的授权，未授予跨阶段托管 | 用户原话“进入步骤 4” |
| 2026-12-24 18:09 | 步骤 4 复核修订授权（选项 A） | 基线 | 确认复核结论并授权全量修订任务拆解与开发计划：修复全部 11 项复核问题，拆分超大任务使单任务保持单一可验证交付物，并依据 `22-stage-gates.md`「业务切片的真实链路验证」将 URL 切片两侧实现与开发期真实链路验证前置（5C/5D 整阶段仍各自验收一次）；修订完成后以 `M1-4-r2` 重新提请步骤 4 验收，不含进入 5A 授权 | 用户原话“选项 A，全量修订并拆细超大任务，同时把 URL 真实链路验证前置” |
| 2026-12-24 18:38 | 步骤 4 `M1-4-r2` 验收通过与本地 Git 提交授权 | 基线 | 确认通过步骤 4 任务拆解与开发计划基线（`M1-4-r2`）；授权检查项目中不需要提交的文件并执行本地 Git 提交（commit）；未授权自动进入步骤 5A，未授权执行 git push | 用户原话“验收通过，检查项目还有哪些文件不需要提交，然后提交” |
| 2026-12-24 20:32 | 进入步骤 5A 前端原型设计授权 | 基线 | 允许执行步骤 5A 三个原型任务（T-001～T-003），在 `docs/prototype/` 构建静态可交互原型并提交 `M1-5A-r1` 验收；不含进入 5B、写 `web/` 生产代码、Git 提交或 push 授权 | 用户原话“进入步骤 5A” |
| 2026-12-24 21:18 | 步骤 5A `M1-5A-r1` 未通过与视觉重优化授权 | 基线 | 确认 `M1-5A-r1` 视觉/L3 未通过，授权在 5A 内重优化布局与 UI 并新建 `M1-5A-r2`；未授权进入 5B 或 Git 提交 | 用户原话：“布局与UI有点丑，没有设计感，而且信息密度较大，按钮和功能难以区分，字体有点偏小。重新优化设计布局与UI”（同轮要求检查复核并指定 frontend-design 能力） |
| 2026-12-24 23:51 | 步骤 5A `M1-5A-r3` 视觉再美化修订 | 基线 | 确认在 5A 内完成第三轮视觉修订并提交 `M1-5A-r3`（`M1-5A-r2` 待验收提交按约定被取代、快照保留）；未授权进入 5B 或 Git 提交 | 用户原话：“原型设计的布局和UI再调整美化一下，比现在好看100倍，做点设计美感不要AI味”（并指定使用 trae-remote-official:trae-capabilities 插件） |
| 2026-12-24 23:55 | 步骤 5A `M1-5A-r3` 验收通过与 evidence 提交授权 | 基线 | 确认 `M1-5A-r3` 验收通过、5A 阶段 `已完成 + 已通过`；授权检查并本地提交 evidence 文本文件（PNG 排除）；**未授权进入 5B、未授权 git push** | 用户原话：“r3 视觉验收通过，按规则检查并提交 evidence 文本文件”（文本证据由 `c9268d3`、验收归档由 `f895fc6` 本地提交完成） |
| 2026-12-25 00:25 | 进度巡检文档本地提交授权 | 基线 | 授权将 2026-12-25 进度巡检涉及的 13 个现行 Markdown 文档改动执行本地 Git commit；**未授权 git push、未授权进入 5B** | 用户原话：“提交本轮 13 个文档改动”（已生成提交 `cd1573b`） |
| 2026-12-25 00:29 | 进入步骤 5B 启动授权 | 基线 | 确认进入步骤 5B 并从 `T-004` 启动；按分离式标准路径串行执行 `T-004`～`T-006` 后提交 5B 整阶段验收；**不含进入 5C、写 `web/` 生产代码、初始化包清单或 Git `commit`/`push` 授权** | 用户原话：“授权进入步骤 5B，从 T-004 启动” |
| 2026-12-25 09:53 | 5B 待验收复核修订与 `M1-5B-r2` 授权 | 基线 | 用户要求「检查复核5B」，只读复核发现 R-1～R-6 后，用户明确选择「全修并提 r2（回控件旁，推荐）」：授权将 5B 转回 `进行中 + 未提交`、保留 `M1-5B-r1` 快照与记录，修复警告清理闭环、下载进度回 PRD 控件旁并去非弹窗阴影、恢复导出离线包文案、修复 `UiWarningView`/details/hasUserInfo 契约缺口与文稿/工具记录问题，重验后以 `M1-5B-r2` 重新提交验收；**不含进入 5C、写 `web/` 生产代码或 Git `commit`/`push` 授权** | 用户原话「检查复核5B」+ AskUserQuestion 明确选择「全修并提 r2（回控件旁，推荐）」 |
| 2026-12-25 10:18 | 步骤 5B（`M1-5B-r2`）验收通过 | 基线 | 确认 `M1-5B-r2` 验收通过，5B 阶段转为 `已完成 + 已通过`，`api-contract.md` v1.2 第 6 节、`design-spec.md` 第 7～8 章与 `M1-5B-r2` 原型设计正式生效；**未授权自动进入 5C/5D、写生产代码或 Git 提交/推送** | 用户原话：「验收通过 5B」 |
| 2026-12-25 17:33 | 步骤 5C（`M1-5C-r1`）验收通过 | 基线 | 确认 `M1-5C-r1` 验收通过，5C 阶段转为 `已完成 + 已通过`，前端实现基线 `M1-5C-r1` 正式生效；**未授权自动进入 5D 剩余 `T-033`～`T-039`、步骤 6 或 Git 提交/推送**；`M1-3-r3` 未给结论保持 `待验收 + 待结论` | 用户原话：「验收通过 5C」 |
| 2026-12-25 17:38 | 步骤 3 修订（`M1-3-r3`）验收通过 | 基线 | 确认 `M1-3-r3` 验收通过，步骤 3 转为 `已完成 + 已通过`（当前修订 `M1-3-r3` `v1.2`），`ADR-005` 由 `提议` 转 `已接受`、`ADR-001` 相关 Vite/lucide/markdown-it 版本子项部分取代正式生效；**未授权自动启动 5D 剩余 `T-033`～`T-039`、步骤 6 或 Git 提交/推送** | 用户原话：「验收通过 M1-3-r3」 |
| 2026-12-25 17:39 | 提交并推送 5C 实现与验收落盘等当前工作区改动 | 基线 | 授权将当前工作区全部未提交改动（5C 前端实现与验收证据/快照、M1-3-r3 生效状态收尾等）执行 `git add` / `git commit` / `git push origin main`（非 force）；**不包含启动 5D 剩余 `T-033`～`T-039` 或步骤 6 的授权** | 用户原话：「提交并推送」 |
| 2026-12-25 18:32 | 启动 5D 剩余后端任务（T-033～T-039）授权 | 基线 | 授权启动并推进 5D 剩余 `T-033`～`T-039`（5C `M1-5C-r1` 与步骤 3 `M1-3-r3` 已验收通过后），按标准路径完成全部 5D 实现并提交 5D 整阶段验收；**不包含 L3 代签、自动进入步骤 6 或本轮 Git 提交/推送授权** | 用户原话：「启动 5D 剩余」 |
| 2026-12-25 10:24 | 本地 Git 提交 5B 验收基线 + 进入实现阶段（URL 切片开发窗口）从 `T-007` 启动 | 基线 | ① 授权将当前 5B 验收通过基线（含 r1/r2 持久证据与快照，排除 PNG）本地提交 Git（已执行 `dc4dbd4`，**当时未授权也未执行 `git push`**，后续推送情况见下一行与「风险与阻塞」）；② 授权进入实现阶段并从 `T-007` 启动，覆盖既定 URL 切片开发窗口（`T-007`～`T-021` 前端、`T-022`～`T-025` 后端、`T-026` 早期真实链路验证），窗口内 5C/5D 保持 `进行中 + 未提交`；**窗口完成后停止汇报，未授权自动跳过整阶段验收或执行后续 Git 提交/push** | 用户原话：「提交Git，授权进入实现阶段，从 T-007 启动」（原记录误置于「进度快照」事件表内，2026-12-25 巡检归位至本表） |
| 2026-12-25 12:51～12:52 | URL 切片开发窗口成果 Git 提交与远端推送事实核对 | 基线 | 用户指令「检查复核并提交」授权窗口成果提交入库，已生成提交 `b0f3d4a`（提交说明注明属开发窗口检查点本地提交、非阶段验收提交）；其后于 `2026-12-25 12:52:22 +0800` 发生向 `origin` 的推送，`origin/main` 已更新至 `b0f3d4a`（本地与远端 `0/0`）。此前文档中「未 push、`origin/main` 仍为 `c9268d3`」的描述已过期并据实测修正；该事实**不授予**后续新增改动自动 `git commit`/`git push`、进入 `T-027` 或提交 5C/5D 阶段验收的权限 | 提交说明记录的授权原话「检查复核并提交」+ 巡检实测 `git reflog show origin/main`（`update by push`）与 `git rev-list --left-right --count origin/main...HEAD`（`0 0`） |
| 2026-12-25 13:04 | 进度巡检文档完善后 Git 提交与推送授权 | 基线 | 授权将本次进度巡检完善后的全部文档改动执行 Git 提交并推送至 `origin`（`main`）；**仅覆盖本次巡检文档入库与推送**，不包含进入 5C 剩余 `T-027`～`T-032`、提交 5C/5D 阶段验收或后续代码改动的 Git 写操作授权 | 用户原话：「完善更新后提交推送」 |
| 2026-12-25 | 选择方案 A：原型视觉映射对齐 + 继续串行完成 5C 剩余 `T-027`～`T-032` 并提交 5C 验收 | 基线 | 用户选择方案 A：① 在 5C 内将已验收原型 token/组件样式映射到 `web/src/styles`（不改原型与 5B 已验收设计产物、不增任务编号、不回退 5B），并在 `STEP-5C.md` `T-032` 验证表补一条「与原型视觉还原核对」必验项（用户明确采纳）；② 按 `T-027`→`T-028`→`T-029`→`T-030`→`T-031`→`T-032` 单 Agent 串行实现，完成后做全量质量门控与无痕 Chrome 4 视口及原型并排验证，提交 `M1-5C-r1` 整阶段验收（停在 `待验收 + 待结论`）。**不含**自动启动 5D 剩余 `T-033`～`T-039` 或步骤 6，不含 Git `commit`/`push` 授权；用户本次未给 `M1-3-r3` 验收结论，`M1-3-r3` 继续保持 `待验收 + 待结论` 不代签（在知情其待验收情况下授权先行继续 5C 前端实现） | 用户原话：「A」（针对方案 A「继续完成 5C 剩余 T-027～T-032，同时把原型视觉 token 与组件样式完整映射 + 与原型并排视觉还原核对明确补进 T-032 并作为 5C 整阶段验收硬指标」） |
| 2026-12-25 | 补建与改写后的文档 Git 提交与推送授权 | 基线 | 授权将本轮全部文档改动（新增根 `README.md`、`docs/deploy/项目部署文档.md`、`docs/test/README.md`、`docs/plan/todo.md`，以及 `docs/plan/project-progress.md` 的视图与记录同步）执行 Git `commit` 并推送至 `origin`（`main`）；**仅覆盖上述文档提交与推送**，不包含修改业务代码、重启开发服务、进入 `T-027`～`T-039` 或代签步骤 3 `M1-3-r3` 验收的授权（`M1-3-r3` 仍保持 `待验收 + 待结论`） | 用户原话：「提交推送文档」 |
| 2026-12-25 | 明确 README 受众定位为其他最终用户而非本机开发/Agent | 基线 | 明确 README 受众为后续其他使用者：README 应聚焦工具介绍、功能亮点、当前可用与未开放边界、通用安装运行、使用指南与 FAQ；去除内部流程/Agent 术语、任务验收编号堆砌与本机私有盘符路径，仅在最末「开发与贡献文档」保留标准开发文档链接与最小一行流程声明。仅改写 README 文档定位，不改变 `M1-3-r3` 验收状态与快照材料，不代签 L3，未授权 Git `commit`/`push` | 用户原话：「更新README这个是以后给其他用户看的，不是给我自己开发和Agent看的」 |
| 2026-12-25 | 补建根 README 与缺失辅助说明文档授权（不含 Git 提交推送） | 基线 | 用户明确要求补上 README 与其他缺失项目文档：授权创建根 `README.md`（兼作 `fullstack-general` 仓库根指引与文档映射入口）、`docs/deploy/项目部署文档.md`（本地运行指引与目标交付说明，非发布）、`docs/test/README.md`（测试资产与证据导航）、`docs/plan/todo.md`（3 条真实候选观察）；按规则不预建步骤 8 专属 `test-plan`/`test-cases`/`test-report`、`T-039` 的 `.env.example`、空 Bug 流水账或空待办模板；不改变 `M1-3-r3` 的 `待验收 + 待结论` 验收状态，不代签 L3，未授权本轮 Git `commit`/`push` | 用户原话「补上README和其他项目确实文档」（“确实”按上下文理解为“缺失”） |
| 2026-12-25 | 前端构建工具链升级至 Vite 8、engines 收紧与验证通过后提交推送授权 | 变更 | ① 升级组合采纳：Vite `8.4.6`、plugin-react `6.4.0`、lucide-react `1.96.0`、markdown-it `15.2.1`（精确版本，22+14 分组与 24h 冷静期零豁免不变），TS 保持 `5.9.3`；② 附带修正采纳：`engines.node` 收紧为 `>=22.22.2`，`allowBuilds` 保留不动；③ 轻量回退编排采纳：`M1-3-r3` 提交 L3 验收不代签，`T-007` 退回 `开发中` 重验后恢复 `已完成`，5A/5B 与步骤 4 保留已通过并记录不受影响依据，5C/5D 保持 `进行中 + 未提交`；④ 授权全量验证与官方只读检查通过后 `git commit` 并 `git push origin main`（非 force，工作区检查点提交，不代签 L3）；**不包含启动 `T-027` 或写新功能代码授权** | 用户原话「检查升级项目组件，最好使用最新的组件和新特性，比如vite 8」+ 会话 `AskUserQuestion` 三项明确选择（Vite 8 组合推荐项、包含 engines 下限收紧、验证通过后本地提交并推送） |
| 2026-12-25 19:40 | 步骤 5D（`M1-5D-r1`）验收通过与本地 Git 提交授权 | 基线 | 确认 `M1-5D-r1` 验收通过，5D 阶段转为 `已完成 + 已通过`（累计 39/52 任务完成），后端实现基线 `M1-5D-r1` 正式生效；同时授权本地 Git `add`/`commit` 入库；**不包含 `git push` 推送、启动步骤 6 或修改前端健康轮询小瑕疵** | 用户原话：「验收通过 5D，并提交」 |
| 2026-12-25 20:20 | `Bug-001` 方案 A 修复与 5D 局部回退重验授权 | 基线 | 授权按方案 A 修复 `W2M_HOST`/`W2M_PORT` 监听绑定与告警偏差：将 5D 由 `已完成 + 已通过`（`M1-5D-r1`）按回退失效规则回退为 `进行中 + 未提交`（`M1-5D-r1` 历史结论与快照保留），`T-023`/`T-038`/`T-039` 退回 `开发中`，登记 `Bug-001`，允许新增标准启动入口 `python -m app` 使配置驱动实际监听、显式 CLI 优先且告警按实际生效地址触发，补单测与真实端口测试并重跑全量后端门控，完成后生成不可变快照并提交 `M1-5D-r2` 验收（停在 `待验收 + 待结论`）。**不包含**：修改冻结 PRD/`api-contract.md`/`tech-arch.md`/ADR 基线、L3 代签、启动步骤 6、Git `add`/`commit`/`push` | 用户原话：「按方案 A 修复 W2M_HOST/W2M_PORT 监听绑定偏差」 |
| 2026-12-25 21:47 | 步骤 5D 修订（`M1-5D-r2`）验收通过（L3 结论） | 基线 | 确认 `M1-5D-r2` 验收通过，5D 恢复 `已完成 + 已通过` 并以 `M1-5D-r2` 为当前正式生效后端实现基线（累计 39/52 任务完成；`M1-5D-r1` 历史通过记录保留）。**不包含**启动步骤 6、Git 本地提交或推送、修改前端健康轮询小瑕疵的授权 | 用户原话：「验收通过 M1-5D-r2」 |
| 2026-12-25 21:55 | 当前工作区改动本地提交并推送远端授权 | 基线 | 授权将当前工作区全部已验证改动（上轮进度巡检文档、`Bug-001` 方案 A 修复代码/测试与 `M1-5D-r2` 验收材料）执行本地 Git `add`/`commit`，并将本地提交（含此前未推送的 `8939565`）`git push` 至 `origin/main`；不包含强制推送、启动步骤 6 或修改前端健康轮询 | 用户原话：「本地提交并推送」 |
| 2026-12-25 21:59 | 前端健康轮询小瑕疵修复与 5C 局部回退重验授权 | 基线 | 授权修复开发态 StrictMode 首屏健康轮询小瑕疵（`Bug-002`：首屏 `ERR_ABORTED` 与徽标 ≤5s 延迟）：按回退失效将 5C 回退为 `进行中 + 未提交`（`M1-5C-r1` 历史结论与快照保留，5D `M1-5D-r2` 不受影响保留已通过），`T-019` 退回 `开发中`，登记 `Bug-002`；补复现测试与最小代码修复、跑全量前端门控与 Chrome 无痕实测后生成不可变快照并提交 `M1-5C-r2` 验收（停在 `待验收 + 待结论`）。**不包含**修改后端/契约、L3 代签、启动步骤 6、Git `add`/`commit`/`push` | 用户原话：「先修健康轮询小瑕疵」 |
| 2026-12-25 22:06 | `M1-5C-r2` 验收通过与本地提交推送授权 | 基线 | ① 确认 `M1-5C-r2` 验收通过，5C 恢复 `已完成 + 已通过` 并以 `M1-5C-r2` 为当前正式生效前端实现基线（累计 39/52 任务完成，`M1-5C-r1` 历史保留）；② 授权将当前工作区本轮修复与验收材料本地 `git add`/`commit` 并快进 `git push` 推送至 `origin/main`（两项均已执行完成）。**不包含**启动步骤 6 或修改其他候选诉求 | 用户原话：「验收通过 M1-5C-r2，并提交推送」 |
| 2026-12-25 22:09 | 启动并执行步骤 6（前后端整合）授权 | 基线 | 授权将步骤 6 从 `待启动 + 未提交` 启动为 `进行中 + 未提交`，按单 Agent 串行推进 `T-040`→`T-041`→`T-042` 任务级实现/回归与验证（允许修复阶段内发现的前后端整合缺陷并留痕），完成后生成不可变提交快照并提交步骤 6 整阶段 `M1-6-r1` 验收（停在 `待验收 + 待结论`）。**不包含** L3 代签、自动进入步骤 7、Git `add`/`commit`/`push` | 用户原话：「进入步骤 6」 |
| 2026-12-26 00:03 | 步骤 6 修订候选 `M1-6-r2` 验收通过（L3 结论） | 基线 | 确认 `M1-6-r2` 验收通过，步骤 6 转为 `已完成 + 已通过` 并以 `M1-6-r2` 为当前正式生效前后端整合实现基线（累计 42/52 任务完成，步骤 1-2～6 全部 `已完成 + 已通过`；首提 `M1-6-r1` 未通过历史结论与快照原字节保留）。**不包含**启动步骤 7、Git 本地提交或推送、修改预览默认勾选状态的授权 | 用户原话：「验收通过 M1-6-r2」 |
| 2026-12-26 00:07 | 步骤 6 成果提交推送与进入步骤 7 系统联调授权 | 基线 | ① 授权将步骤 6 已验收成果（`M1-6-r2` 代码、测试、文档与 `M1-6-r1`/`M1-6-r2` 证据快照）执行本地 Git 提交并推送至 `origin/main`（已执行完成，提交 `491221b` 与远端一致）；② 授权将步骤 7 从 `待启动 + 未提交` 启动为 `进行中 + 未提交`，单 Agent 串行推进 `T-043`、`T-044` 系统联调与阶段内缺陷修复，完成后提交 `M1-7-r1` 待 L3（停在 `待验收 + 待结论`）。**不包含** L3 代签、自动进入步骤 8、步骤 7 后续改动的 Git 提交/推送、修改冻结 PRD/契约的授权 | 用户原话：「本地提交并推送，并进入步骤 7」 |

---

## 任务池

> 本任务池是任务状态、负责人、优先级、调度依赖与验收引用的唯一权威来源。正常流转按 `待开发 → 开发中 → 已完成`；阶段验收结论只在上方「阶段/切片验收记录」维护。
> 当前里程碑 M1 共拆解 **52** 个任务（`T-001`～`T-052`），编号严格按单 Agent 推荐执行先后顺序连续分配（`5A` 3、`5B` 3、`5C` 21、`5D` 12、步骤 6 3、步骤 7 2、步骤 8 6、步骤 9 2），负责人固定 `main`（`multi_agent: false` 单 Agent 串行）。其中 `T-007`～`T-026` 为 URL 切片两侧最小闭环与 `T-026` 开发期真实链路验证窗口（期间 5C/5D 均保持 `进行中 + 未提交`），其后依次完成 5C 剩余并整阶段验收、5D 剩余并整阶段验收。

### 任务总表

| 任务ID | 名称 | 阶段/切片 | 状态 | 优先级 | 负责人 | 调度详情 |
|--------|------|-----------|------|--------|--------|----------|
| T-001 | 设计 Token、色彩对比度与基础组件样式原型 | M1/5A | 已完成 | P0 | main | [详情](#t-001-调度) |
| T-002 | 工作台总体布局、三输入区、工具栏与高级设置抽屉原型 | M1/5A | 已完成 | P0 | main | [详情](#t-002-调度) |
| T-003 | 左右对比、三色标记、点选操作条、漏斗弹层与确认弹窗交互原型 | M1/5A | 已完成 | P0 | main | [详情](#t-003-调度) |
| T-004 | 全量状态矩阵、异常恢复与点选原子交互细化 | M1/5B | 已完成 | P0 | main | [详情](#t-004-调度) |
| T-005 | 字段级共享契约、错误/警告枚举与上游契约张力澄清冻结 | M1/5B | 已完成 | P0 | main | [详情](#t-005-调度) |
| T-006 | 前端模型归属、`PrefsSchema` 白黑名单、沙箱与点选接口冻结及 5B 汇总 | M1/5B | 已完成 | P0 | main | [详情](#t-006-调度) |
| T-007 | 前端子项目初始化、精确依赖锁文件与供应链/静态边界门控 | M1/5C | 已完成 | P0 | main | [详情](#t-007-调度) |
| T-008 | 领域类型、请求/响应 zod 模型、集中常量与内置示例（对齐数据字典） | M1/5C | 已完成 | P0 | main | [详情](#t-008-调度) |
| T-009 | 流水线准备段：离屏宿主、`StyleProbe` 与 Step 0–2（基准/uid/抢救/清洗） | M1/5C | 已完成 | P0 | main | [详情](#t-009-调度) |
| T-010 | 流水线范围段：Step 3 代码/折叠恢复与 Step 4 范围决策（B1/B2/锁定 `workDoc`） | M1/5C | 已完成 | P0 | main | [详情](#t-010-调度) |
| T-011 | 流水线去噪排除段：Step 5–6（两个去噪开关、仅自身根豁免与 9 枚举归因） | M1/5C | 已完成 | P0 | main | [详情](#t-011-调度) |
| T-012 | 流水线输出段：Step 7–8 净化、同源输出、漏斗计数与 `runPipeline` 串联 | M1/5C | 已完成 | P0 | main | [详情](#t-012-调度) |
| T-013 | Turndown 实例工厂与自定义正确性规则（表格/删除线/代码/公式/去图片/空链接） | M1/5C | 已完成 | P0 | main | [详情](#t-013-调度) |
| T-014 | Markdown 消毒渲染与预览文档构造模块 `core/render`（不含 engine 门面） | M1/5C | 已完成 | P0 | main | [详情](#t-014-调度) |
| T-015 | 出处块 `metadata` 与图片词法映射 `images`（含 `ImageSourceRef.key` 与旁表） | M1/5C | 已完成 | P0 | main | [详情](#t-015-调度) |
| T-016 | 转换组合门面 `core/engine.ts`（生成严格 9 字段 `ConversionResult`） | M1/5C | 已完成 | P0 | main | [详情](#t-016-调度) |
| T-017 | API 请求封装、`httpAdapter` 与 `mockAdapter`（协议层独立任务） | M1/5C | 已完成 | P0 | main | [详情](#t-017-调度) |
| T-018 | 会话纯状态机 `sessionReducer` 与白名单 `prefs` 模块（无网络副作用） | M1/5C | 已完成 | P0 | main | [详情](#t-018-调度) |
| T-019 | 异步会话控制器 `sessionController`（防抖/取消/竞态/子批图片/健康探测） | M1/5C | 已完成 | P0 | main | [详情](#t-019-调度) |
| T-020 | CodeMirror 懒加载编辑器与左右基础对比面板（不含覆盖层与点选器） | M1/5C | 已完成 | P0 | main | [详情](#t-020-调度) |
| T-021 | URL 输入面板、基础反馈与最小工作台壳组装（支撑 URL 切片早期真实验证） | M1/5C | 已完成 | P0 | main | [详情](#t-021-调度) |
| T-022 | 后端 `pyproject.toml`/`uv.lock` 初始化与依赖审计及 Ruff/mypy/pytest 门禁 | M1/5D | 已完成 | P0 | main | [详情](#t-022-调度) |
| T-023 | 后端配置 `Settings`、限额常量、脱敏日志、领域异常与全部 Pydantic DTO | M1/5D | 已完成 | P0 | main | [详情](#t-023-调度) |
| T-024 | SSRF URL/IP 防线与固定已验证 IP 出站传输（含全局出站并发 20） | M1/5D | 已完成 | P0 | main | [详情](#t-024-调度) |
| T-025 | 编码嗅探 `charset_sniff`、URL 抓取服务 `fetch_service` 与 API-2 `/fetch` | M1/5D | 已完成 | P0 | main | [详情](#t-025-调度) |
| T-026 | URL 主链路早期真实链路验证（业务切片开发期验证检查点） | M1/5D | 已完成 | P0 | main | [详情](#t-026-调度) |
| T-027 | 导出器核心 `core/export`（存活终检/ZIP/单 HTML/目录直写/完整 ExportArtifact） | M1/5C | 已完成 | P0 | main | [详情](#t-027-调度) |
| T-028 | 完整输入区、配置工具栏与高级设置抽屉视图组件 | M1/5C | 已完成 | P0 | main | [详情](#t-028-调度) |
| T-029 | 导出确认/图片明细弹窗与完整警告错误汇总反馈组件 | M1/5C | 已完成 | P0 | main | [详情](#t-029-调度) |
| T-030 | 三色去噪覆盖层模块 `OverlayManager` 与左栏标记开关集成 | M1/5C | 已完成 | P0 | main | [详情](#t-030-调度) |
| T-031 | 统一可视化点选器 `pickerLogic` 与 `PickerOverlay` | M1/5C | 已完成 | P0 | main | [详情](#t-031-调度) |
| T-032 | 三段漏斗条与工作台完整组装、5C 整阶段质量门控及阶段验收 | M1/5C | 已完成 | P0 | main | [详情](#t-032-调度) |
| T-033 | 受控临时资源存储 `TempStore`（12 字段记录、原子写入、TTL 与缓存复制复用） | M1/5D | 已完成 | P0 | main | [详情](#t-033-调度) |
| T-034 | ZIP 安全与 MHTML 解析纯规则模块（`archive_rules` + `mhtml_parser`） | M1/5D | 已完成 | P0 | main | [详情](#t-034-调度) |
| T-035 | 文件解析服务 `file_parse_service` 与 API-3 `/files/parse`（含基准优先级与 >10MB 口径） | M1/5D | 已完成 | P0 | main | [详情](#t-035-调度) |
| T-036 | 图片魔数与 SVG fail-closed 安全校验纯规则模块 `image_guard` | M1/5D | 已完成 | P0 | main | [详情](#t-036-调度) |
| T-037 | 图片批量下载服务 `image_service` 与 API-4 `/images/download`（顺序对齐与全字段） | M1/5D | 已完成 | P0 | main | [详情](#t-037-调度) |
| T-038 | API-5、安全/限体中间件、缓存策略、CORS、SPA 托管与 `main.py` 生命周期总装 | M1/5D | 已完成 | P0 | main | [详情](#t-038-调度) |
| T-039 | `.env.example` 配置示例、后端全量质量门控、安全回归与真实端口运行冒烟 | M1/5D | 已完成 | P0 | main | [详情](#t-039-调度) |
| T-040 | URL 主链路正式汇合整合回归（双入口形态、全错误边界与接口契约核对） | M1/6 | 已完成 | P0 | main | [详情](#t-040-调度) |
| T-041 | 本地文件导入与包内资源全链路真实对接（`sourceRef.key` 对齐） | M1/6 | 已完成 | P0 | main | [详情](#t-041-调度) |
| T-042 | 图片双模式、受控字节拉取与四种导出真实整合及全接口契约回归 | M1/6 | 已完成 | P0 | main | [详情](#t-042-调度) |
| T-043 | 跨模块主链路真实浏览器系统联调（URL、点选、三色、图片双模式与导出） | M1/7 | 已完成 | P0 | main | [详情](#t-043-调度) |
| T-044 | 异常降级、请求竞态、资源过期与服务重启恢复跨模块联调 | M1/7 | 已完成 | P0 | main | [详情](#t-044-调度) |
| T-045 | 制定系统测试计划 `test-plan.md` 与全量测试用例 `test-cases.md` | M1/8 | 待开发 | P0 | main | [详情](#t-045-调度) |
| T-046 | 固化 H-18 基准样本与人工标注集及独立解析器回读工具链 | M1/8 | 待开发 | P0 | main | [详情](#t-046-调度) |
| T-047 | 执行 71 个 Given/When/Then 全量功能/边界/异常测试与导出独立解析器回读 | M1/8 | 待开发 | P0 | main | [详情](#t-047-调度) |
| T-048 | 执行北极星指标、性能、容量、并发与资源占用测试 | M1/8 | 待开发 | P0 | main | [详情](#t-048-调度) |
| T-049 | 执行专项安全与隐私测试（SSRF/CSRF-CORS/XSS 沙箱/压缩炸弹/SVG/路径遍历/日志脱敏） | M1/8 | 待开发 | P0 | main | [详情](#t-049-调度) |
| T-050 | 缺陷闭环、整版全量回归与测试报告 `test-report.md` 汇总归档 | M1/8 | 待开发 | P0 | main | [详情](#t-050-调度) |
| T-051 | 编写本地运行与部署说明文档 `docs/deploy/项目部署文档.md` | M1/9 | 待开发 | P0 | main | [详情](#t-051-调度) |
| T-052 | 步骤 9 适用性核对、本地单端口运行交付实操验证与 M1 最终交付验收 | M1/9 | 待开发 | P0 | main | [详情](#t-052-调度) |

<a id="t-001-调度"></a>
### T-001 调度

- **拓扑 / 来源**：分离式 / PRD
- **影响位置**：前端/原型：`docs/prototype/styles.css`、`docs/prototype/tokens.html`、`docs/prototype/design-spec.md`（新建原型资产，非生产代码）；模型/存储/数据：设计 token CSS 自定义属性（纯原型静态文件）
- **依赖任务/契约**：无（首个任务；前置基线为已验收 PRD v0.7 与 tech-arch/api-contract v1.1）。
- **顺序/并行条件**：本阶段串行第 1 个任务，先行完成 token 基线供 T-002、T-003 直接引用 `styles.css`。 项目 `multi_agent: false`，单 Agent 串行执行（任务编号顺序即推荐执行顺序），无并行派发。
- **阶段任务文档**：[STEP-5A.md 中 T-001 章节](tasks/M1/STEP-5A.md#t-001)
- **预期产出 / 实际产出 / 验证证据**：预期产出：`docs/prototype/styles.css`、`docs/prototype/tokens.html`、`docs/prototype/design-spec.md`（视觉与 token 章节）、`docs/test/evidence/M1/M1-5A-r1/` 下对比度报告与截图；实际产出：已按用户反馈放大字号阶梯（15px 主输入/按钮、13.5px 控件、14px 编辑器）并重制 5 类按钮层级与实色标记角标 token，`M1-5A-r3` 又叠加技术图纸/仪器面板视觉升级（网格画布、等宽编号、刻度尺、动作区着色）并同步 `tokens.html` 与 `design-spec.md` 第 1 章；验证证据：对比度复测 22/22 ≥4.5:1（最低 5.91:1），见 [contrast-report.md](../test/evidence/M1/M1-5A-r3/contrast-report.md) 与 [tokens.html](../prototype/tokens.html)（r3 截图 `r3-tokens-1440x2400.png`）
- **阻塞 / 下一步**：无（任务已完成，并随步骤 5A 整阶段通过 `M1-5A-r3` 验收）
- **正式验收记录**：[M1-5A-r3](#m1-5a-r3)（步骤 5A 整阶段正式验收记录；用户结论以该记录为准）

<a id="t-002-调度"></a>
### T-002 调度

- **拓扑 / 来源**：分离式 / PRD
- **影响位置**：前端/原型：`docs/prototype/index.html`、`docs/prototype/styles.css`、`docs/prototype/design-spec.md`；服务端/API：无（表单字段名对照 API 契约标注于 `design-spec.md`）；模型/存储/数据：原型内模拟表单状态（纯前端静态原型 JS，不写 `localStorage` 真实业务数据）
- **依赖任务/契约**：前置任务：T-001（均须先完成并通过任务级验证）
- **顺序/并行条件**：5A 串行第 2 个任务，必须在 T-001 完成后开始。 项目 `multi_agent: false`，单 Agent 串行执行（任务编号顺序即推荐执行顺序），无并行派发。
- **阶段任务文档**：[STEP-5A.md 中 T-002 章节](tasks/M1/STEP-5A.md#t-002)
- **预期产出 / 实际产出 / 验证证据**：预期产出：`docs/prototype/index.html`（布局骨架与输入/工具条部分）、`docs/prototype/styles.css`（布局增量）、`docs/prototype/design-spec.md`（布局与组件映射章节）；实际产出：已重构统一命令台（文件夹式图标 Tab、44px 大输入框、内网安全次级折叠、5 组眉标配置单元与独立导出动作区）与右侧高级抽屉，补齐参数调优实时重算与焦点归还；`M1-5A-r3` 保持该骨架不变叠加序号眉标/刻度尺/动作区着色并复制度量；验证证据：4 视口无横向溢出（1920/1440 工具条单行 84px、1280/900 整齐 2 行），抽屉表单 ≤560px，真实 Esc 关闭焦点归还；证据见 `M1-5A-r3` 截图与 [viewport-overflow-check.json](../test/evidence/M1/M1-5A-r3/viewport-overflow-check.json)
- **阻塞 / 下一步**：无（任务已完成，并随步骤 5A 整阶段通过 `M1-5A-r3` 验收）
- **正式验收记录**：[M1-5A-r3](#m1-5a-r3)（步骤 5A 整阶段正式验收记录；用户结论以该记录为准）

<a id="t-003-调度"></a>
### T-003 调度

- **拓扑 / 来源**：分离式 / PRD
- **影响位置**：前端/原型：`docs/prototype/index.html`、`docs/prototype/app.js`、`docs/prototype/styles.css`、`docs/prototype/design-spec.md`；模型/存储/数据：原型内置演示数据常量（仅驻留原型页面内存）
- **依赖任务/契约**：前置任务：T-001、T-002（均须先完成并通过任务级验证）
- **顺序/并行条件**：5A 串行第 3 个任务（阶段收尾任务），T-001、T-002 完成后执行；全部完成后提交 5A 阶段验收（不自动进入 5B）。 项目 `multi_agent: false`，单 Agent 串行执行（任务编号顺序即推荐执行顺序），无并行派发。
- **阶段任务文档**：[STEP-5A.md 中 T-003 章节](tasks/M1/STEP-5A.md#t-003)
- **预期产出 / 实际产出 / 验证证据**：预期产出：`docs/prototype/index.html`（完整 5A 原型页）、`docs/prototype/app.js`、`docs/prototype/design-spec.md`（5A 完整版）、`docs/test/evidence/M1/M1-5A-r1/` 全流程走查截图与记录；实际产出：已完成缩略图示例画廊空态、左右对比与行号视图、三色标记（随滚动精准跟随）、点选完整状态机、按 PRD 6.3 原文五条流程补齐文件导入/拖拽遮罩/URL 与图片取消态/GFM 渲染预览，并全量重写 `design-spec.md` 与 `index.md`；验证证据：严格按 PRD 6.3 原文流程 1～5 自动化测试 **76/76 布尔断言（`M1-5A-r3` 两轮连续通过）**（[interaction-test-results.json](../test/evidence/M1/M1-5A-r3/interaction-test-results.json)）与 MCP 真实键盘 Escape 交叉验证（[keyboard-cross-check.json](../test/evidence/M1/M1-5A-r3/keyboard-cross-check.json)），console 0 错误/警告
- **阻塞 / 下一步**：无（T-001～T-003 全部完成，步骤 5A 已随 `M1-5A-r3` 通过验收） / 本任务已完成；5B 亦已于 2026-12-25 10:18 验收通过，URL 开发窗口已完成并停在授权终点，当前下一步见「当前入口」
- **正式验收记录**：[M1-5A-r3](#m1-5a-r3)（步骤 5A 整阶段正式验收记录；用户结论以该记录为准）

<a id="t-004-调度"></a>
### T-004 调度

- **拓扑 / 来源**：分离式 / PRD
- **影响位置**：前端/原型：`docs/prototype/index.html`、`docs/prototype/app.js`、`docs/prototype/design-spec.md`；服务端/API：无（消费契约字段说明，正式映射归 T-005）；模型/存储/数据：原型状态切换内存模型（对应未来 `SessionState` 切片草图写入 `design-spec.md`）
- **依赖任务/契约**：前置任务：T-003（均须先完成并通过任务级验证）
- **顺序/并行条件**：5B 串行第 1 个任务，5A 整阶段验收通过后启动；与 T-005 串行（先定交互状态再定字段级错误/契约映射）。 项目 `multi_agent: false`，单 Agent 串行执行（任务编号顺序即推荐执行顺序），无并行派发。
- **阶段任务文档**：[STEP-5B.md 中 T-004 章节](tasks/M1/STEP-5B.md#t-004)
- **预期产出 / 实际产出 / 验证证据**：预期产出：12 状态可交互原型、`design-spec.md` 第 7 章状态矩阵与生命周期表、12 状态验证与截图；实际产出：已完成并经 `M1-5B-r2` 复核修订（新增 `clearNoticesForNewDocument` 与 `reconcileQualityWarningsAfterRecompute` 警告清理闭环、下载胶囊回归图片模式控件旁内联且无阴影、主按钮恢复 `导出离线包 .zip`、DOM 按钮属性三分法与 11 键 `dispatchRecoveryAction` 真实分发），`design-spec.md` 第 7 章同步；验证证据：`M1-5B-r2` 实测 12/12 状态与 228/228 布尔断言、原生 CDP 键盘 12 项与 MCP 隔离上下文 `press_key` 4 组全过、本地态零溢出且 iframe 188～274px，5A 回归 76/76（报告位于 `docs/test/evidence/M1/M1-5B-r2/`：[t004-state-matrix-results.json](../test/evidence/M1/M1-5B-r2/t004-state-matrix-results.json)、[keyboard-cross-check.json](../test/evidence/M1/M1-5B-r2/keyboard-cross-check.json)、[viewport-overflow-check.json](../test/evidence/M1/M1-5B-r2/viewport-overflow-check.json)、[5a-regression-results.json](../test/evidence/M1/M1-5B-r2/5a-regression-results.json)）
- **阻塞 / 下一步**：无（任务级必验已全部通过，所属步骤 5B 已于 2026-12-25 10:18 经用户「验收通过 5B」整体验收通过） / 本任务工作已完成；5B 已验收生效，URL 切片开发窗口（`T-007`～`T-026`）已执行完成并停在授权终点，后续启动待用户决定
- **正式验收记录**：[M1-5B-r2](#m1-5b-r2)（步骤 5B 整阶段正式验收记录；用户结论以该记录为准；历史 `M1-5B-r1` 已失效保留于 `#m1-5b-r1`）

<a id="t-005-调度"></a>
### T-005 调度

- **拓扑 / 来源**：分离式 / PRD
- **影响位置**：前端/原型：`docs/prototype/design-spec.md`（错误与警告视图映射更新）；服务端/API：`docs/tech/api-contract.md`（原地追加第 6 节“5B 字段级契约细化与冻结记录”，版本升 `v1.2`）、`docs/tech/INDEX.md`；模型/存储/数据：字段级 `zod` 规则与映射规格（文档冻结，5C T-008 与 5D DTO 落代码）
- **依赖任务/契约**：前置任务：T-004（均须先完成并通过任务级验证）
- **顺序/并行条件**：5B 串行第 2 个任务，在 T-004 之后、T-006 之前执行。 项目 `multi_agent: false`，单 Agent 串行执行（任务编号顺序即推荐执行顺序），无并行派发。
- **阶段任务文档**：[STEP-5B.md 中 T-005 章节](tasks/M1/STEP-5B.md#t-005)
- **预期产出 / 实际产出 / 验证证据**：预期产出：`api-contract.md` v1.2 第 6 节、`tech/INDEX.md`、`design-spec.md` 7.4 视图映射；实际产出：已完成并经 `M1-5B-r2` 复核修订（`UiWarningView.source` 统一封闭四值 `fetch`/`file`/`quality`/`http` 且与 `key` 前缀同源、新增 `recoveryActions` 与 6.4.5 `UiRecoveryAction.key` 封闭 11 键、6.3.1 第 6 列全部收敛至该 11 键、6.2.3 补 `byteSize`/`contentType`/`redirected`、6.1.3 补齐 `hasUserInfo` 可运行实现、6.4.4 生命周期两条细则精确化；第 1～5 节与 166 行数据字典与 `git show HEAD` 零行改动）；验证证据：35/9/12/5 集合差集全空、11 恢复键 6.3.1 并集与 6.4.5 差集为空、details 使用键差集为空、`hasUserInfo` Node 实测通过，官方 `--strict` 0 错 0 警（报告 [t005-contract-check.json](../test/evidence/M1/M1-5B-r2/t005-contract-check.json) 与 [t005-contract-check.md](../test/evidence/M1/M1-5B-r2/t005-contract-check.md)）
- **阻塞 / 下一步**：无（任务级必验已全部通过，所属步骤 5B 已于 2026-12-25 10:18 经用户「验收通过 5B」整体验收通过） / 本任务工作已完成；5B 已验收生效，URL 切片开发窗口（`T-007`～`T-026`）已执行完成并停在授权终点，后续启动待用户决定
- **正式验收记录**：[M1-5B-r2](#m1-5b-r2)（步骤 5B 整阶段正式验收记录；用户结论以该记录为准；历史 `M1-5B-r1` 已失效保留于 `#m1-5b-r1`）

<a id="t-006-调度"></a>
### T-006 调度

- **拓扑 / 来源**：分离式 / PRD
- **影响位置**：前端/原型：`docs/prototype/design-spec.md`（前端模型与接口冻结章节）；服务端/API：无改动（只读核对 `api-contract.md` v1.2 字段名一致）；模型/存储/数据：前端模型/白名单规格（文档级冻结）
- **依赖任务/契约**：前置任务：T-005（均须先完成并通过任务级验证）
- **顺序/并行条件**：5B 串行收口任务（第 3 个），完成后提交 5B 整阶段用户验收；5B 通过后进入 URL 切片最小闭环开发窗口。 项目 `multi_agent: false`，单 Agent 串行执行（任务编号顺序即推荐执行顺序），无并行派发。
- **阶段任务文档**：[STEP-5B.md 中 T-006 章节](tasks/M1/STEP-5B.md#t-006)
- **预期产出 / 实际产出 / 验证证据**：预期产出：`docs/prototype/design-spec.md`（前端模型/白名单/接口冻结版）；实际产出：`design-spec.md` 第 8 章（8.1～8.8 完整模型归属/白黑名单/沙箱/srcdoc/点选/编辑器接口冻结与交付索引），并在 `M1-5B-r2` 完成第 8 章 8.1.2 与 8.5 笔误清理、同步唯一权威入口 `docs/prototype/index.md` 至 `M1-5B-r2` 提交候选；验证证据：5 实体字段对称差全空、28 白名单键与 `tech-arch.md` 8.3 相等且与黑名单互斥、沙箱与接口断言全过、文稿笔误 0 命中，官方 `--strict` 0 错 0 警（`M1-5B-r2` 新报告 [t006-model-prefs-check.json](../test/evidence/M1/M1-5B-r2/t006-model-prefs-check.json) 与 [t006-model-prefs-check.md](../test/evidence/M1/M1-5B-r2/t006-model-prefs-check.md)，r1 原报告保留未覆盖）
- **阻塞 / 下一步**：无（任务级必验已全部通过，所属步骤 5B 已于 2026-12-25 10:18 经用户「验收通过 5B」整体验收通过） / 本任务工作已完成；5B 已验收生效，URL 切片开发窗口（`T-007`～`T-026`）已执行完成并停在授权终点，后续启动待用户决定
- **正式验收记录**：[M1-5B-r2](#m1-5b-r2)（步骤 5B 整阶段正式验收记录；用户结论以该记录为准；历史 `M1-5B-r1` 已失效保留于 `#m1-5b-r1`）

<a id="t-007-调度"></a>
### T-007 调度

- **拓扑 / 来源**：分离式 / PRD
- **影响位置**：前端/原型：`web/index.html`、`web/src/main.tsx`（最小挂载占位）、`web/src/vite-env.d.ts`；服务端/API：`web/vite.config.ts` 开发代理 `/api` → `http://127.0.0.1:18080`（`changeOrigin: false`）；模型/存储/数据：`web/package.json`、`web/pnpm-lock.yaml`（本任务首次生成锁文件）
- **依赖任务/契约**：步骤 5B 整阶段已验收通过且共享契约已冻结（用户明确授权进入 URL 切片开发窗口）；权威依据 `dev-info.md` 2.2（当前 v1.4）、`ADR-001` 及本轮 `CHG-20261225-01` 对应的 [ADR-005](../tech/arch/ADR-005-前端构建工具链升级至Vite8与Rolldown.md)（`已接受`，已随 `M1-3-r3` 于 2026-12-25 验收通过正式生效）。
- **顺序/并行条件**：前置：步骤 5B 已整体验收通过（契约 v1.2 冻结）。本任务为 URL 切片开发窗口第 1 个任务；开发窗口期间 5C 与 5D 在 progress 中均保持 `进行中 + 未提交`，分别待各自全部任务完成后才整阶段验收。 项目 `multi_agent: false`，单 Agent 串行执行（任务编号顺序即推荐执行顺序），无并行派发。
- **阶段任务文档**：[STEP-5C.md 中 T-007 章节](tasks/M1/STEP-5C.md#t-007)
- **预期产出 / 实际产出 / 验证证据**：预期产出：`web/package.json`、`web/pnpm-lock.yaml`、`web/pnpm-workspace.yaml`、`web/vite.config.ts`、`web/tsconfig.json`、`web/eslint.config.mjs`、`web/index.html`、`web/src/main.tsx`（占位）；实际产出：全部已创建（另含 `src/vite-env.d.ts`、`src/types/turndown-plugin-gfm.d.ts`、`src/App.tsx` 占位与 `src/smoke.test.ts`），22+14 精确版本零范围符、`minimumReleaseAge: 1440` 零豁免、`esbuild` 唯一构建授权，`web/pnpm-lock.yaml` 已生成并冻结复装一致；验证证据：官方源 `audit` `No known vulnerabilities found`（exit 0），`tsc`/`eslint`/`build`/`vitest` 全 exit 0，core→react 与 JSX `dangerouslySetInnerHTML` 两条 ESLint 负向拦截实测 exit 1 生效，`dist` 零外部 CDN（报告 [t007-verification.json](../test/evidence/M1/M1-5C-r1/t007-verification.json)、[t007-baseline-deps.json](../test/evidence/M1/M1-5C-r1/t007-baseline-deps.json)，日志在同目录 `t007-*.log`，已回填 `STEP-5C.md` T-007 验证表 3/3 行已通过）。**2026-12-25 工具链升级重验（CHG-20261225-01 / M1-3-r3）**：T-007 状态按规则退回 `开发中` 后升级 `vite@8.4.6`、`@vitejs/plugin-react@6.4.0`、`lucide-react@1.96.0`、`markdown-it@15.2.1` 并将 `engines.node` 收紧为 `>=22.22.2`（TS `5.9.3`、22+14 分组、24h 冷静期零豁免与 `allowBuilds` 不变）；在 Node `v24.22.3` 下重跑冻结复装、官方 audit、typecheck、eslint、vitest（147/147）、build、两条 ESLint 负向拦截及无痕浏览器 dev/preview/运行中 5180 验证全部通过，报告 [t007-r3-verification.json](../test/evidence/M1/M1-3-r3/t007-r3-verification.json) 与 [gate-results.json](../test/evidence/M1/M1-3-r3/gate-results.json)，三行必验再次全部通过
- **阻塞 / 下一步**：无（T-007 三行必验于 2026-12-25 10:27 首次通过，并于 2026-12-25 Vite 8 工具链升级中按 `已完成 → 开发中 → 已完成` 流转重验通过） / 本任务当前为 `已完成`；步骤 3 工具链修订基线 `M1-3-r3` 已于 2026-12-25 17:38（UTC+8） 经用户「验收通过 M1-3-r3」L3 验收通过（ADR-005 `已接受`）；后续 5D 剩余任务待用户授权启动
- **正式验收记录**：所属步骤 5C 整阶段已于 2026-12-25 验收通过（见 [M1-5C-r1](#m1-5c-r1)），本任务的构建工具链修订亦已验收通过（见 [M1-3-r3](#m1-3-r3)）；正式结论以对应里程碑记录为准

<a id="t-008-调度"></a>
### T-008 调度

- **拓扑 / 来源**：分离式 / PRD
- **影响位置**：服务端/API：`types/api.ts` 与后端 `/api/v1` JSON 键名（camelCase）及 v1.2 第 6 节规则一致；模型/存储/数据：`types/models.ts`（TS 类型与 zod）、`core/constants.ts`
- **依赖任务/契约**：前置任务：T-007（均须先完成并通过任务级验证）
- **顺序/并行条件**：URL 切片开发窗口第 2 个任务，在 T-007 后立即执行，是所有前端模块的叶子类型源。 项目 `multi_agent: false`，单 Agent 串行执行（任务编号顺序即推荐执行顺序），无并行派发。
- **阶段任务文档**：[STEP-5C.md 中 T-008 章节](tasks/M1/STEP-5C.md#t-008)
- **预期产出 / 实际产出 / 验证证据**：预期产出：`web/src/types/models.ts`、`web/src/types/api.ts`、`web/src/core/constants.ts`、`web/src/core/samples/index.ts`、`web/src/types/models.test.ts`、`web/src/core/constants.test.ts`；实际产出：全部已创建（`web/src/types/models.ts`、`web/src/types/api.ts`、`web/src/core/constants.ts`、`web/src/core/samples/index.ts` 4 内置示例与 COMPLEX_PAGE_FIXTURE 复杂夹具、`models.test.ts`、`constants.test.ts` 与 `web/tests/fixtures/dict-fields.json` 字段基线）；按契约 v1.2 第 6.1.4/6.6 节 `WarningItemSchema.code` 用 `z.string()` 兼容未来新增码，同时提供 `WarningItemCode` 9 字面量联合与 `isKnownWarningCode` 窄化；验证证据：`tsc`/`eslint`/`vitest` 全 exit 0（Vitest 3 文件 17 测试全过；首跑漏导出 schema 失败日志已存 first-run 文件），21 实体字段对称差=0，报告 [t008-verification.json](../test/evidence/M1/M1-5C-r1/t008-verification.json) 与字段基线 [t008-dict-baseline.json](../test/evidence/M1/M1-5C-r1/t008-dict-baseline.json)，已回填 `STEP-5C.md` T-008 验证表 3/3 行已通过
- **阻塞 / 下一步**：无（T-008 三行必验已于 2026-12-25 全部通过） / 本任务已完成（改动后续已统一随窗口成果提交 `b0f3d4a` 并同步 `origin/main`）；URL 开发窗口已收官，后续任务待用户授权启动
- **正式验收记录**：所属步骤 5C 整阶段已于 2026-12-25 验收通过，见 [M1-5C-r1](#m1-5c-r1)（任务级不重复填写用户结论，统一引用该里程碑验收记录）

<a id="t-009-调度"></a>
### T-009 调度

- **拓扑 / 来源**：分离式 / PRD
- **影响位置**：前端/原型：无（`domHost` 仅挂载负坐标离屏容器）；模型/存储/数据：内存 `sourceDoc`/已挂载 `workDoc`、`tabMeta: Map<string, TabMetaEntry>`、非白名单 iframe 统计与 `data-w2m-math` 占位
- **依赖任务/契约**：前置任务：T-008（均须先完成并通过任务级验证）
- **顺序/并行条件**：URL 切片开发窗口第 3 个任务（流水线第 1 段），T-008 完成后执行。 项目 `multi_agent: false`，单 Agent 串行执行（任务编号顺序即推荐执行顺序），无并行派发。
- **阶段任务文档**：[STEP-5C.md 中 T-009 章节](tasks/M1/STEP-5C.md#t-009)
- **预期产出 / 实际产出 / 验证证据**：预期产出：`web/src/core/domHost.ts`、`web/src/core/styleProbe.ts`、`web/src/core/pipeline/securityHtml.ts`、`web/src/core/pipeline/types.ts`、`web/src/core/pipeline/step0Base.ts`、`web/src/core/pipeline/step1Extract.ts`、`web/src/core/pipeline/step2Sanitize.ts`；实际产出：全部已创建（`web/src/core/domHost.ts` 浏览器负坐标离屏 iframe 与内存宿主、`web/src/core/styleProbe.ts` 三种探针、`securityHtml.ts` CSP/挂载副本、`types.ts` Pipeline 类型与 removeWithRecord、`step0Base.ts`、`step1Extract.ts`、`step2Sanitize.ts` 与测试 `step0Step2.test.ts`）；验证证据：`tsc`/`eslint`/`vitest` 全 exit 0（累计 24 测试通过）；真实 Chrome 无痕隔离实测离屏 1280×800、禁脚本、类隐藏计算样式读取、StyleProbe 快照与 dispose 清零全过，core/pipeline 直接样式 API 0 处；首跑 about:blank 竞态修复与测试修正日志均留存（报告 [t009-verification.json](../test/evidence/M1/M1-5C-r1/t009-verification.json)、[t009-chrome-offscreen.json](../test/evidence/M1/M1-5C-r1/t009-chrome-offscreen.json)），已回填 `STEP-5C.md` T-009 验证表 3/3 行已通过
- **阻塞 / 下一步**：无（T-009 三行必验已于 2026-12-25 全部通过） / 本任务已完成（改动后续已统一随窗口成果提交 `b0f3d4a` 并同步 `origin/main`）；URL 开发窗口已收官，后续任务待用户授权启动
- **正式验收记录**：所属步骤 5C 整阶段已于 2026-12-25 验收通过，见 [M1-5C-r1](#m1-5c-r1)（任务级不重复填写用户结论，统一引用该里程碑验收记录）

<a id="t-010-调度"></a>
### T-010 调度

- **拓扑 / 来源**：分离式 / PRD
- **影响位置**：模型/存储/数据：`ctx.scopeRoot`、`ctx.effectiveContentMode`、`restoredRootUids`、范围裁减归因（`scope` 类）与 `QualityWarning[]` 累积
- **依赖任务/契约**：前置任务：T-009（均须先完成并通过任务级验证）
- **顺序/并行条件**：URL 切片开发窗口第 4 个任务（流水线第 2 段），在 T-009 之后执行。 项目 `multi_agent: false`，单 Agent 串行执行（任务编号顺序即推荐执行顺序），无并行派发。
- **阶段任务文档**：[STEP-5C.md 中 T-010 章节](tasks/M1/STEP-5C.md#t-010)
- **预期产出 / 实际产出 / 验证证据**：预期产出：`web/src/core/pipeline/step3CodeFold.ts`、`web/src/core/pipeline/step4Scope.ts`、`web/src/core/pipeline/step3Step4.test.ts`；实际产出：已创建 `web/src/core/pipeline/step3CodeFold.ts`（代码规范化/语言提取/details 展开/快照判定折叠与可见签名去重预检恢复）与 `web/src/core/pipeline/step4Scope.ts`（锁定按 uid 在 workDoc 定位、B1 prepareDocForReadability/restoreRawImgSrc、B2 restoreMainHeading、含图片维度有效性判定与 SMART_FALLBACK、三档根选择与 effectiveContentMode）及 `step3Step4.test.ts`（11 项测试）；验证证据：`tsc`/`eslint`/`vitest` 全 exit 0（累计 35 测试全过），Readability 仅 `step4Scope.ts` 一处 import（静态扫描日志归档）；首跑段落长度夹具修正日志留存（报告 [t010-verification.json](../test/evidence/M1/M1-5C-r1/t010-verification.json)），已回填 `STEP-5C.md` T-010 验证表 3/3 行已通过
- **阻塞 / 下一步**：无（T-010 三行必验已于 2026-12-25 全部通过） / 本任务已完成（改动后续已统一随窗口成果提交 `b0f3d4a` 并同步 `origin/main`）；URL 开发窗口已收官，后续任务待用户授权启动
- **正式验收记录**：所属步骤 5C 整阶段已于 2026-12-25 验收通过，见 [M1-5C-r1](#m1-5c-r1)（任务级不重复填写用户结论，统一引用该里程碑验收记录）

<a id="t-011-调度"></a>
### T-011 调度

- **拓扑 / 来源**：分离式 / PRD
- **影响位置**：前端/原型：无（输出警告与 Tab 提示数据供 UI 展示）；模型/存储/数据：`scopeRoot` 清理结果、临时根标记属性、内部归因收集列表（严格 9 枚举元素结构 `{ uid, category, reasonLabel, excludeSelector }`）
- **依赖任务/契约**：前置任务：T-010（均须先完成并通过任务级验证）
- **顺序/并行条件**：URL 切片开发窗口第 5 个任务（流水线第 3 段），在 T-010 之后执行。 项目 `multi_agent: false`，单 Agent 串行执行（任务编号顺序即推荐执行顺序），无并行派发。
- **阶段任务文档**：[STEP-5C.md 中 T-011 章节](tasks/M1/STEP-5C.md#t-011)
- **预期产出 / 实际产出 / 验证证据**：预期产出：`web/src/core/pipeline/step5Denoise.ts`、`web/src/core/pipeline/step6Exclude.ts`、`web/src/core/pipeline/step5Step6.test.ts`；实际产出：已创建 `web/src/core/pipeline/step5Denoise.ts`（Tab 面板策略、快照隐藏/透明/追踪/sr-only 与相邻去重、保守几何悬浮弹窗、分词/链接密度/外围去噪与双保护）和 `web/src/core/pipeline/step6Exclude.ts`（manual/manual-css 区分、非法选择器与根保护警告）及 `step5Step6.test.ts`（13 项测试）；验证证据：`tsc`/`eslint`/`vitest` 全 exit 0（累计 48 测试全过），closest 与非法 category 静态扫描均 0 匹配；首跑测试夹具与规则交叉耦合修正日志已留存（报告 [t011-verification.json](../test/evidence/M1/M1-5C-r1/t011-verification.json)、扫描 [t011-static-scan.log](../test/evidence/M1/M1-5C-r1/t011-static-scan.log)），已回填 `STEP-5C.md` T-011 验证表 3/3 行已通过
- **阻塞 / 下一步**：无（T-011 三行必验已于 2026-12-25 全部通过） / 本任务已完成（改动后续已统一随窗口成果提交 `b0f3d4a` 并同步 `origin/main`）；URL 开发窗口已收官，后续任务待用户授权启动
- **正式验收记录**：所属步骤 5C 整阶段已于 2026-12-25 验收通过，见 [M1-5C-r1](#m1-5c-r1)（任务级不重复填写用户结论，统一引用该里程碑验收记录）

<a id="t-012-调度"></a>
### T-012 调度

- **拓扑 / 来源**：分离式 / PRD
- **影响位置**：前端/原型：无（向 state 与 UI 提供 `warnings` 与 `removedRegions`）；模型/存储/数据：`PipelineOutput`（字段如上明确声明）与内存 DOM
- **依赖任务/契约**：前置任务：T-011（均须先完成并通过任务级验证）
- **顺序/并行条件**：URL 切片开发窗口第 6 个任务（流水线收口段），在 T-011 之后执行。 项目 `multi_agent: false`，单 Agent 串行执行（任务编号顺序即推荐执行顺序），无并行派发。
- **阶段任务文档**：[STEP-5C.md 中 T-012 章节](tasks/M1/STEP-5C.md#t-012)
- **预期产出 / 实际产出 / 验证证据**：预期产出：`web/src/core/pipeline/step7Normalize.ts`、`web/src/core/pipeline/step8Output.ts`、`web/src/core/pipeline/pipelineMeta.ts`、`web/src/core/pipeline/index.ts`、`web/src/core/pipeline/pipeline.test.ts`；实际产出：step7Normalize.ts、step8Output.ts、pipelineMeta.ts、index.ts、types.ts（PipelineOutput 增加内部字段 sourceHtmlWithUids 供左栏原网页预览按 uid 对齐）与 pipeline.test.ts；并因 Chrome 实测暴露的真实缺陷修改 step5Denoise.ts（isTrackingPixelBox 防 0×0 未加载图误删）、step4Scope.ts（isContentImage 0×0 回退）、domHost.ts（挂载按 readyState interactive/complete 就绪不等 window load 图片下载）；验证证据：tsc/eslint/vitest（57 passed）exit 0；真实 Chrome 隔离场景三档类隐藏/悬浮清理、1920/1200 100% 一致、24~56ms 慢图不阻塞、异常/取消 iframe 全销毁。证据归档 docs/test/evidence/M1/M1-5C-r1/（t012-verification.json、t012-chrome.json、t012-real-defects.json 等）；首跑失败日志已留存 *-first-run.log
- **阻塞 / 下一步**：无（前置 T-011 已完成） / 本任务已完成；URL 开发窗口已整体收官并入库 `b0f3d4a`，后续任务待用户授权启动
- **正式验收记录**：所属步骤 5C 整阶段已于 2026-12-25 验收通过，见 [M1-5C-r1](#m1-5c-r1)（任务级不重复填写用户结论，统一引用该里程碑验收记录）

<a id="t-013-调度"></a>
### T-013 调度

- **拓扑 / 来源**：分离式 / PRD
- **影响位置**：模型/存储/数据：纯函数输入 `convertedSourceHtml` + `ConversionSettings` → 输出 `{ markdown, turndownMs }`
- **依赖任务/契约**：前置任务：T-008（均须先完成并通过任务级验证）
- **顺序/并行条件**：5C 串行第 9 个任务，与 T-012 流水线收尾衔接（纯输入字符串可并行准备测试思路，但本计划单 Agent 串行排在 T-012 之后）。 项目 `multi_agent: false`，单 Agent 串行执行（任务编号顺序即推荐执行顺序），无并行派发。
- **阶段任务文档**：[STEP-5C.md 中 T-013 章节](tasks/M1/STEP-5C.md#t-013)
- **预期产出 / 实际产出 / 验证证据**：预期产出：`web/src/core/turndown/factory.ts`、`web/src/core/turndown/rules/tableRules.ts`、`web/src/core/turndown/rules/codeRule.ts`、`web/src/core/turndown/rules/textRules.ts`、`web/src/core/turndown/factory.test.ts`；实际产出：web/src/core/turndown/factory.ts、rules/tableRules.ts（含 serializeComplexTableHtml 防 markdown-it html_block 空行截断）、rules/codeRule.ts、rules/textRules.ts 与 factory.test.ts；验证证据：tsc/eslint/vitest（68 passed）全部 exit 0；markdown-it 独立回读矩阵/复杂表 <pre> 逐字相等/无 <th> keep 回退/实例隔离与依赖扫描全过，待验证线索实测关闭。证据 docs/test/evidence/M1/M1-5C-r1/t013-*（首跑失败日志留存 t013-*-first-run.log）
- **阻塞 / 下一步**：无（前置 T-012 已完成） / 本任务已完成；URL 开发窗口已整体收官并入库 `b0f3d4a`，后续任务待用户授权启动
- **正式验收记录**：所属步骤 5C 整阶段已于 2026-12-25 验收通过，见 [M1-5C-r1](#m1-5c-r1)（任务级不重复填写用户结论，统一引用该里程碑验收记录）

<a id="t-014-调度"></a>
### T-014 调度

- **拓扑 / 来源**：分离式 / PRD
- **影响位置**：前端/原型：无 React 组件（产物供 `<iframe srcdoc>` 消费）；服务端/API：`EmbeddedResource.refs`/`previewUrl` 类型（只读消费）；模型/存储/数据：消毒 HTML 字符串、Frontmatter 数据对象与 `StructureCounts`
- **依赖任务/契约**：前置任务：T-008（均须先完成并通过任务级验证）
- **顺序/并行条件**：URL 切片开发窗口第 8 个任务（紧接 Turndown 任务），在 T-013 之后执行。 项目 `multi_agent: false`，单 Agent 串行执行（任务编号顺序即推荐执行顺序），无并行派发。
- **阶段任务文档**：[STEP-5C.md 中 T-014 章节](tasks/M1/STEP-5C.md#t-014)
- **预期产出 / 实际产出 / 验证证据**：预期产出：`web/src/core/render/taskListRule.ts`、`web/src/core/render/markdownRenderer.ts`、`web/src/core/render/previewStyles.ts`、`web/src/core/render/previewDoc.ts`、`web/src/core/render/index.ts`、`web/src/core/render/render.test.ts`；实际产出：web/src/core/render/ 下 taskListRule.ts、markdownRenderer.ts、previewStyles.ts、previewDoc.ts、index.ts、render.test.ts；并提前落地 T-015 共享文件 web/src/core/metadata/frontmatter.ts（完整实现 stripFrontmatter/buildMetadataBlock/replaceMetadataBlock，避免 T-014 引用不存在模块），在 T-015 再补 frontmatter.test.ts 全量用例；验证证据：tsc/eslint/vitest（74 passed）全部 exit 0；真实 Chrome 隔离键盘/鼠标零自导航且含阳性对照通过。证据 docs/test/evidence/M1/M1-5C-r1/t014-*（首跑失败日志留存 t014-*-first-run.log）
- **阻塞 / 下一步**：无（前置 T-013 已完成） / 本任务已完成；URL 开发窗口已整体收官并入库 `b0f3d4a`，后续任务待用户授权启动
- **正式验收记录**：所属步骤 5C 整阶段已于 2026-12-25 验收通过，见 [M1-5C-r1](#m1-5c-r1)（任务级不重复填写用户结论，统一引用该里程碑验收记录）

<a id="t-015-调度"></a>
### T-015 调度

- **拓扑 / 来源**：分离式 / PRD
- **影响位置**：服务端/API：消费 `ImageBatchResponse`/`ImageItemResult` 11 字段类型（只读）；模型/存储/数据：`SourceMeta`、出处块与 `metadataLength`、`ImageAsset[]` 与 `dataUriStore` 旁表（内存）
- **依赖任务/契约**：前置任务：T-008（均须先完成并通过任务级验证）
- **顺序/并行条件**：URL 切片开发窗口第 9 个任务，与核心渲染任务顺序串行（排在 T-014 之后）。 项目 `multi_agent: false`，单 Agent 串行执行（任务编号顺序即推荐执行顺序），无并行派发。
- **阶段任务文档**：[STEP-5C.md 中 T-015 章节](tasks/M1/STEP-5C.md#t-015)
- **预期产出 / 实际产出 / 验证证据**：预期产出：`web/src/core/metadata/sourceMeta.ts`、`web/src/core/metadata/frontmatter.ts`、`web/src/core/images/markdownTokens.ts`、`web/src/core/images/assetMap.ts`、`web/src/core/metadata/frontmatter.test.ts`、`web/src/core/images/images.test.ts`；实际产出：web/src/core/metadata/sourceMeta.ts（extractSourceMeta 真实元数据）、frontmatter.test.ts；images/imageDataStore.ts（dataUriStore 旁表）、assetMap.ts（buildImageAssetsFromMarkdown、mergeImageResults、toImageDownloadItem、createImagePreviewResolver）、markdownTokens.ts（replaceImageTargets、collectMarkdownImages、mapImageTargetsForMode、removeFailedImageTargets）与 images.test.ts；frontmatter.ts 已在 T-014 提前落地共享；验证证据：tsc/eslint/vitest（84 passed）全部 exit 0，全 12 字段无 as 强转与乱序 clientKey 合并实测通过。证据 docs/test/evidence/M1/M1-5C-r1/t015-*（首跑失败日志留存 t015-*-first-run.log）
- **阻塞 / 下一步**：无（前置 T-014 已完成） / 本任务已完成；URL 开发窗口已整体收官并入库 `b0f3d4a`，后续任务待用户授权启动
- **正式验收记录**：所属步骤 5C 整阶段已于 2026-12-25 验收通过，见 [M1-5C-r1](#m1-5c-r1)（任务级不重复填写用户结论，统一引用该里程碑验收记录）

<a id="t-016-调度"></a>
### T-016 调度

- **拓扑 / 来源**：分离式 / PRD
- **影响位置**：模型/存储/数据：`ConversionResult`（严格数据字典 9 字段）
- **依赖任务/契约**：前置任务：T-012、T-013、T-014、T-015（均须先完成并通过任务级验证）
- **顺序/并行条件**：URL 切片开发窗口第 10 个任务，在流水线、Turndown、render、metadata/images 全部完成后执行。 项目 `multi_agent: false`，单 Agent 串行执行（任务编号顺序即推荐执行顺序），无并行派发。
- **阶段任务文档**：[STEP-5C.md 中 T-016 章节](tasks/M1/STEP-5C.md#t-016)
- **预期产出 / 实际产出 / 验证证据**：预期产出：`web/src/core/engine.ts`、`web/src/core/engine.test.ts`；实际产出：web/src/core/engine.ts（EngineDeps 含 domHost/domHostFactory/styleProbe/onProgress/signal/onPreviewSources）与 engine.test.ts；联动微调 images/assetMap.ts 中 resource 无 resolvedUrl 时 originalUrl 保存原 Markdown 引用以便 engine 仅凭 imageAssets 完成三来源 token 映射；验证证据：tsc/eslint/vitest（88 passed）全部 exit 0，ConversionResult 9 键与 FunnelMetrics 6 键运行时 schema 通过、漏斗 20→8→8 实测。证据 docs/test/evidence/M1/M1-5C-r1/t016-*（首跑失败日志留存 t016-*-first-run.log）
- **阻塞 / 下一步**：无（前置 T-015 已完成） / 本任务已完成；URL 开发窗口已整体收官并入库 `b0f3d4a`，后续任务待用户授权启动
- **正式验收记录**：所属步骤 5C 整阶段已于 2026-12-25 验收通过，见 [M1-5C-r1](#m1-5c-r1)（任务级不重复填写用户结论，统一引用该里程碑验收记录）

<a id="t-017-调度"></a>
### T-017 调度

- **拓扑 / 来源**：分离式 / PRD
- **影响位置**：服务端/API：对接 `/api/v1` 全部 5 接口与 `/api/v1/resources/<id>` 字节读取；模型/存储/数据：无本地存储（纯请求适配）
- **依赖任务/契约**：前置任务：T-008（均须先完成并通过任务级验证）
- **顺序/并行条件**：URL 切片开发窗口第 11 个任务（可与 render/meta/engine 串行链按编号顺序执行，排在 T-016 之后）。 项目 `multi_agent: false`，单 Agent 串行执行（任务编号顺序即推荐执行顺序），无并行派发。
- **阶段任务文档**：[STEP-5C.md 中 T-017 章节](tasks/M1/STEP-5C.md#t-017)
- **预期产出 / 实际产出 / 验证证据**：预期产出：`web/src/api/client.ts`、`web/src/api/health.ts`、`web/src/api/fetchApi.ts`、`web/src/api/fileApi.ts`、`web/src/api/imageApi.ts`、`web/src/api/resourceUrl.ts`、`web/src/api/types.ts`、`web/src/api/httpAdapter.ts`、`web/src/api/mockAdapter.ts`；实际产出：web/src/api/ 下 client.ts（ApiError/ClientContractError/超时与 signal 合并/6.3 错误文案与恢复动作映射/requestJson/requestResourceBytes）、types.ts（ApiAdapter）、health.ts、fetchApi.ts、fileApi.ts、imageApi.ts、resourceUrl.ts、httpAdapter.ts、mockAdapter.ts 与 api.test.ts；验证证据：tsc/eslint/vitest（92 passed）全部 exit 0；15s 504 先于 18s 超时、5 接口超时阈值 fake timer、strip/固定契约提示、Mock zod 全过。证据 docs/test/evidence/M1/M1-5C-r1/t017-*（首跑日志留存 t017-*-first-run.log 与 *-second-run.log）
- **阻塞 / 下一步**：无（前置 T-016 已完成） / 本任务已完成；URL 开发窗口已整体收官并入库 `b0f3d4a`，后续任务待用户授权启动
- **正式验收记录**：所属步骤 5C 整阶段已于 2026-12-25 验收通过，见 [M1-5C-r1](#m1-5c-r1)（任务级不重复填写用户结论，统一引用该里程碑验收记录）

<a id="t-018-调度"></a>
### T-018 调度

- **拓扑 / 来源**：分离式 / PRD
- **影响位置**：前端/原型：无（导出类型供组件订阅）；模型/存储/数据：`SessionState`（内存）与 `localStorage` 白名单 JSON 字符串
- **依赖任务/契约**：前置任务：T-008、T-015（均须先完成并通过任务级验证）
- **顺序/并行条件**：URL 切片开发窗口第 12 个任务，在 API 适配层任务之后执行（或按编号顺序接在 api_layer 后）。 项目 `multi_agent: false`，单 Agent 串行执行（任务编号顺序即推荐执行顺序），无并行派发。
- **阶段任务文档**：[STEP-5C.md 中 T-018 章节](tasks/M1/STEP-5C.md#t-018)
- **预期产出 / 实际产出 / 验证证据**：预期产出：`web/src/state/sessionReducer.ts`、`web/src/state/prefs.ts`、`web/src/state/sessionReducer.test.ts`、`web/src/state/prefs.test.ts`；实际产出：web/src/state/sessionReducer.ts、web/src/state/prefs.ts、sessionReducer.test.ts、prefs.test.ts；验证证据：tsc/eslint/vitest 全 exit 0（Vitest 123/123 通过），证据见 docs/test/evidence/M1/M1-5C-r1/t018-verification.json 与 t018-*.log（首跑日志保留 t018-*-first-run.log）
- **阻塞 / 下一步**：无（前置 T-017 已完成） / 已完成并转入 T-019
- **正式验收记录**：所属步骤 5C 整阶段已于 2026-12-25 验收通过，见 [M1-5C-r1](#m1-5c-r1)（任务级不重复填写用户结论，统一引用该里程碑验收记录）

<a id="t-019-调度"></a>
### T-019 调度

- **拓扑 / 来源**：分离式 / PRD
- **影响位置**：前端/原型：无 React 组件（导出控制器工厂供 Context 注入）；服务端/API：只通过 `ControllerDeps.api: ApiAdapter` 调用后端，绝不绕过封装裸写 `fetch`；模型/存储/数据：内存定时器与 AbortController 句柄（提供 `dispose()` 全部清理）
- **依赖任务/契约**：前置任务：T-017、T-018、T-016（均须先完成并通过任务级验证）
- **顺序/并行条件**：URL 切片开发窗口第 13 个任务，在 reducer 与 API 层完成后执行。 项目 `multi_agent: false`，单 Agent 串行执行（任务编号顺序即推荐执行顺序），无并行派发。
- **阶段任务文档**：[STEP-5C.md 中 T-019 章节](tasks/M1/STEP-5C.md#t-019)
- **预期产出 / 实际产出 / 验证证据**：预期产出：`web/src/state/sessionController.ts`、`web/src/state/sessionController.test.ts`；实际产出：web/src/state/sessionController.ts、web/src/state/sessionController.test.ts；顺带修复 core/images/markdownTokens.ts ready→failed 旧 localPath 死链回退缺陷（补 images.test.ts 回归用例）；验证证据：tsc/eslint/vitest 全 exit 0（Vitest 136/136 通过，16 文件）；证据见 docs/test/evidence/M1/M1-5C-r1/t019-verification.json 与 t019-*.log（首跑日志保留 t019-*-first-run.log）
- **阻塞 / 下一步**：无（2026-12-25 21:59 因 `Bug-002` 退回 `开发中`；修复先行复现失败后再最小修复，目标测试、全量 179/179 与 Chrome 无痕实测均通过） / 已恢复 `已完成`（任务级验证通过；本轮验证材料归档 `docs/test/evidence/M1/M1-5C-r2/`，正式阶段结论归属 5C 修订 `M1-5C-r2` L3 验收）
- **正式验收记录**：所属步骤 5C 整阶段已于 2026-12-25 验收通过，见 [M1-5C-r1](#m1-5c-r1)（任务级不重复填写用户结论，统一引用该里程碑验收记录）

<a id="t-020-调度"></a>
### T-020 调度

- **拓扑 / 来源**：分离式 / PRD
- **影响位置**：前端/原型：`web/src/components/compare/CodeEditor.tsx`、`LeftPanel.tsx`、`RightPanel.tsx`（及局部样式类）；服务端/API：无直接调用；模型/存储/数据：组件局部视图状态（iframe 引用、加载态）
- **依赖任务/契约**：前置任务：T-014、T-008（均须先完成并通过任务级验证）
- **顺序/并行条件**：URL 切片开发窗口第 14 个任务（排在 controller 任务之后）。 项目 `multi_agent: false`，单 Agent 串行执行（任务编号顺序即推荐执行顺序），无并行派发。
- **阶段任务文档**：[STEP-5C.md 中 T-020 章节](tasks/M1/STEP-5C.md#t-020)
- **预期产出 / 实际产出 / 验证证据**：预期产出：`web/src/components/compare/CodeEditor.tsx`、`web/src/components/compare/LeftPanel.tsx`、`web/src/components/compare/RightPanel.tsx`、`web/src/components/compare/panels.test.tsx`；实际产出：web/src/components/compare/CodeEditor.tsx、LeftPanel.tsx、RightPanel.tsx、panels.test.tsx（修复只读 changeFilter 误拦外部受控同步缺陷）；验证证据：tsc/eslint/vitest 全 exit 0（Vitest 141/141 通过，17 文件）；证据见 docs/test/evidence/M1/M1-5C-r1/t020-verification.json 与 t020-*.log（首跑/次跑日志留存 *-first-run.log / *-second-run.log）
- **阻塞 / 下一步**：前置 T-019 未完成前不启动（按编号顺序） / 已完成并转入 T-021
- **正式验收记录**：所属步骤 5C 整阶段已于 2026-12-25 验收通过，见 [M1-5C-r1](#m1-5c-r1)（任务级不重复填写用户结论，统一引用该里程碑验收记录）

<a id="t-021-调度"></a>
### T-021 调度

- **拓扑 / 来源**：分离式 / PRD
- **影响位置**：前端/原型：上述 6～7 个 TSX 入口文件与 Tailwind 入口 `web/src/styles/index.css`（`@import 'tailwindcss';` 与 `@theme` token 映射）；服务端/API：默认经 `httpAdapter` 调 `/api/v1/fetch` 与 `/api/v1/health`（开发态走 Vite `/api` 代理到 `18080`）；模型/存储/数据：`localStorage` 仅经 `prefs` 白名单读写
- **依赖任务/契约**：前置任务：T-020、T-019、T-007（均须先完成并通过任务级验证）
- **顺序/并行条件**：URL 切片开发窗口前端段收口任务（第 15 个前端任务）；完成后紧接着执行后端 URL 安全链路 4 个任务，再做真实链路验证。 项目 `multi_agent: false`，单 Agent 串行执行（任务编号顺序即推荐执行顺序），无并行派发。
- **阶段任务文档**：[STEP-5C.md 中 T-021 章节](tasks/M1/STEP-5C.md#t-021)
- **预期产出 / 实际产出 / 验证证据**：预期产出：`web/src/styles/index.css`、`web/src/components/input/UrlInputPanel.tsx`、`web/src/components/feedback/HealthBadge.tsx`、`web/src/components/feedback/AlertStack.tsx`、`web/src/views/WorkbenchPage.tsx`、`web/src/App.tsx`、`web/src/main.tsx`、`web/src/views/workbenchShell.test.tsx`；实际产出：web/src/styles/index.css、components/input/UrlInputPanel.tsx、components/feedback/HealthBadge.tsx、AlertStack.tsx、views/WorkbenchPage.tsx、state/sessionContext.tsx、App.tsx、main.tsx、workbenchShell.test.tsx；验证证据：tsc/eslint/vitest/vite build 全 exit 0（Vitest 146/146 通过，18 文件）；证据见 docs/test/evidence/M1/M1-5C-r1/t021-verification.json、t021-build-cdn-scan.json 与 t021-*.log
- **阻塞 / 下一步**：前置 T-020 与 T-019 未完成前不启动 / T-021 已完成；5C 保持 进行中 + 未提交，按窗口顺序转入 5D URL 段 T-022
- **正式验收记录**：所属步骤 5C 整阶段已于 2026-12-25 验收通过，见 [M1-5C-r1](#m1-5c-r1)（任务级不重复填写用户结论，统一引用该里程碑验收记录）

<a id="t-022-调度"></a>
### T-022 调度

- **拓扑 / 来源**：分离式 / PRD
- **影响位置**：服务端/API：后端包工作目录固定为 `server/`，`server/app/main.py`（T-038 完成，T-025 先建最小版）暴露 `app`；模型/存储/数据：`server/pyproject.toml`、`server/uv.lock`（本任务首次生成后端锁文件）
- **依赖任务/契约**：前置任务：T-006（均须先完成并通过任务级验证）
- **顺序/并行条件**：URL 切片开发窗口后端段第 1 个任务。前置步骤 5B 已验收通过（契约 v1.2 冻结）；按单 Agent 串行排在前端 URL 最小工作台壳（T-021）完成之后执行。开发窗口期间 5C 与 5D 在 progress 中均保持 `进行中 + 未提交`，不提交阶段验收。 项目 `multi_agent: false`，单 Agent 串行执行（任务编号顺序即推荐执行顺序），无并行派发。
- **阶段任务文档**：[STEP-5D.md 中 T-022 章节](tasks/M1/STEP-5D.md#t-022)
- **预期产出 / 实际产出 / 验证证据**：预期产出：`server/pyproject.toml`、`server/uv.lock`、`server/app/__init__.py`、`server/tests/test_smoke.py`；实际产出：server/pyproject.toml（8+4 精确依赖、Ruff/mypy strict/pytest-asyncio strict、pythonpath=["."]）、server/uv.lock、server/app/__init__.py、server/tests/test_smoke.py；验证证据：uv sync --frozen、生产/全量 pip-audit（均 No known vulnerabilities found）、ruff、mypy（含负向拦截）与 pytest -W error::DeprecationWarning 全 exit 0；证据见 docs/test/evidence/M1/M1-5D-r1/t022-verification.json 与 t022-*.txt（首轮参数调整前证据留存 *-first-run.*）
- **阻塞 / 下一步**：前置步骤 5B 验收通过与前端 URL 最小壳任务（T-021）未完成前不启动 / 已完成并转入 T-023
- **正式验收记录**：未提交（归属步骤 5D 阶段整体验收；该阶段提交修订时在上方「阶段/切片验收记录」建立链接，此处不另填用户结论）

<a id="t-023-调度"></a>
### T-023 调度

- **拓扑 / 来源**：分离式 / PRD
- **影响位置**：服务端/API：为全部 5 个后端接口提供强类型 Request/Response DTO 与统一错误体结构；模型/存储/数据：`Settings` 与 `schemas/` 内存 DTO
- **依赖任务/契约**：前置任务：T-022、T-005（均须先完成并通过任务级验证）
- **顺序/并行条件**：URL 切片后端第 2 个任务，在 T-022 之后执行（5B 契约已在窗口前冻结）。 项目 `multi_agent: false`，单 Agent 串行执行（任务编号顺序即推荐执行顺序），无并行派发。
- **阶段任务文档**：[STEP-5D.md 中 T-023 章节](tasks/M1/STEP-5D.md#t-023)
- **预期产出 / 实际产出 / 验证证据**：预期产出：`server/app/core/config.py`、`server/app/core/constants.py`、`server/app/core/logging.py`、`server/app/domain/errors.py`、`server/app/schemas/` 各 DTO 文件、`server/tests/test_config_logging_schemas.py`；实际产出：首轮全部已交付（见 `M1-5D-r1` 历史证据）；本轮因 `Bug-001` 局部重验追加：`core/config.py` 移除 `Settings` 实例化时的非回环误报告警、新增纯函数 `warn_non_loopback_host(host)` 与监听优先级解析函数并补充对应单测（计划路径 `server/tests/test_startup_bind.py`），验证中待回填新证据至 `docs/test/evidence/M1/M1-5D-r2/`；验证证据：首轮 `M1-5D-r1/t023-verification.json` 属历史快照依据，本轮 `M1-5D-r2` 验证证据待重验通过后回填
- **阻塞 / 下一步**：无（2026-12-25 20:20 因 `Bug-001` 退回 `开发中`，本轮配置解析与告警改造及单测已通过） / 已完成（任务级验证通过，转交下一受影响任务 `T-038` 收口启动入口）
- **正式验收记录**：未提交（归属步骤 5D 阶段整体验收；该阶段提交修订时在上方「阶段/切片验收记录」建立链接，此处不另填用户结论）

<a id="t-024-调度"></a>
### T-024 调度

- **拓扑 / 来源**：分离式 / PRD
- **影响位置**：服务端/API：内部统一出站函数供 API-2 与 API-4 调用；模型/存储/数据：内存 DNS 解析与信号量状态（无持久化）
- **依赖任务/契约**：前置任务：T-023（均须先完成并通过任务级验证）
- **顺序/并行条件**：URL 切片后端第 3 个任务，在 T-023 之后执行。 项目 `multi_agent: false`，单 Agent 串行执行（任务编号顺序即推荐执行顺序），无并行派发。
- **阶段任务文档**：[STEP-5D.md 中 T-024 章节](tasks/M1/STEP-5D.md#t-024)
- **预期产出 / 实际产出 / 验证证据**：预期产出：`server/app/domain/url_guard.py`、`server/app/domain/ip_policy.py`、`server/app/services/pinned_http.py`、`server/tests/test_url_guard_ip_policy.py`、`server/tests/test_pinned_http_security.py`；实际产出：server/app/domain/url_guard.py、ip_policy.py、server/app/services/pinned_http.py、server/tests/test_url_guard_ip_policy.py、test_pinned_http_security.py、tests/fixtures/tls/{cert,key}.pem；验证证据：ruff/mypy strict/pytest -W error::DeprecationWarning 全 exit 0；证据见 docs/test/evidence/M1/M1-5D-r1/t024-verification.json 与 t024-*.txt（首跑日志留存 *-first-run.txt，含真实修复的 httpx InvalidURL 边界）
- **阻塞 / 下一步**：前置 T-023 未完成前不启动 / 已完成并转入 T-025
- **正式验收记录**：未提交（归属步骤 5D 阶段整体验收；该阶段提交修订时在上方「阶段/切片验收记录」建立链接，此处不另填用户结论）

<a id="t-025-调度"></a>
### T-025 调度

- **拓扑 / 来源**：分离式 / PRD
- **影响位置**：服务端/API：`POST /api/v1/fetch`（API-2）与统一错误 JSON 封装；模型/存储/数据：请求级内存处理（不建持久缓存）
- **依赖任务/契约**：前置任务：T-024（均须先完成并通过任务级验证）
- **顺序/并行条件**：URL 切片后端第 4 个任务，在 T-024 之后执行；完成后后端 API-1/2 已具备进入真实联调的条件（健康接口在 T-026 前补齐最小可用或随本任务挂载）。 项目 `multi_agent: false`，单 Agent 串行执行（任务编号顺序即推荐执行顺序），无并行派发。
- **阶段任务文档**：[STEP-5D.md 中 T-025 章节](tasks/M1/STEP-5D.md#t-025)
- **预期产出 / 实际产出 / 验证证据**：预期产出：`server/app/domain/charset_sniff.py`、`server/app/services/fetch_service.py`、`server/app/api/errors.py`、`server/app/api/fetch.py`、`server/app/api/router.py`、`server/app/main.py`（最小装配）、`server/tests/test_charset_sniff.py`、`server/tests/test_fetch_api.py`、`server/app/api/health.py`；实际产出：server/app/domain/charset_sniff.py、services/fetch_service.py、api/{__init__,errors,fetch,health,router}.py、main.py（最小装配）、tests/{test_charset_sniff,test_fetch_api}.py；验证证据：ruff/mypy strict/pytest -W error::DeprecationWarning 全 exit 0（后端累计 pytest 113 项通过）；证据见 docs/test/evidence/M1/M1-5D-r1/t025-verification.json 与 t025-*.txt（首跑日志留存 *-first-run.txt）
- **阻塞 / 下一步**：前置 T-024 未完成前不启动 / 已完成并转入 T-026 URL 主链路真实链路早期验证
- **正式验收记录**：未提交（归属步骤 5D 阶段整体验收；该阶段提交修订时在上方「阶段/切片验收记录」建立链接，此处不另填用户结论）

<a id="t-026-调度"></a>
### T-026 调度

- **拓扑 / 来源**：分离式 / PRD
- **影响位置**：前端/原型：已组装的最小工作台壳（不新增复杂 UI 组件，仅修复验证中发现的局部缺陷）；服务端/API：真实 `/api/v1/health` 与 `/api/v1/fetch`（开发代理 `5180` 与直连/同源核对）；模型/存储/数据：开发期验证证据 JSON/截图/文本记录（持久归档，非用户业务数据）
- **依赖任务/契约**：前置任务：T-021、T-025（均须先完成并通过任务级验证）
- **顺序/并行条件**：URL 切片开发窗口收口任务：在前端 T-007～T-021（T-021 前）与后端 T-022～T-025（T-025 前）均完成后单 Agent 串行执行。执行期间及完成后 5C、5D 在 progress 中**均保持 `进行中 + 未提交`**；本任务完成后回到 5C 继续执行剩余任务，先完成并整阶段验收 5C，再完成并整阶段验收 5D。 项目 `multi_agent: false`，单 Agent 串行执行（任务编号顺序即推荐执行顺序），无并行派发。
- **阶段任务文档**：[STEP-5D.md 中 T-026 章节](tasks/M1/STEP-5D.md#t-026)
- **预期产出 / 实际产出 / 验证证据**：预期产出：`docs/test/evidence/M1/url-slice-early-check/`（截图、`summary.json`、请求摘要与复验记录）；实际产出：docs/test/evidence/M1/url-slice-early-check/（summary.json、public-comparison-report.txt、network-requests.json、前后端运行与离线恢复日志 .txt、01～11 截图、前端 t026-fe-final-* 与后端 t026-be-final-* 门控报告）；另在授权范围内局部修复 UrlInputPanel.tsx、step5Denoise.ts、AlertStack.tsx 并补 workbenchShell.test.tsx、step5Step6.test.ts 回归用例；验证证据：T-026 无痕隔离 Chrome 全链路断言 20/20 通过（allPassed: true，0 控制台错误、0 页面异常）；前端 147 测试与后端 113 测试全绿；证据见 docs/test/evidence/M1/url-slice-early-check/summary.json、t026-fe-final-verification.json、t026-be-final-verification.json
- **阻塞 / 下一步**：前置 T-021、T-025 均已通过任务级验证（已完成） / 已完成（URL 切片早期真实链路验证已完成（开发期检查点））；本授权开发窗口（T-007～T-026）到此停止，不自动启动 T-027，待用户决定下一步
- **正式验收记录**：未提交（归属步骤 5D 阶段整体验收；该阶段提交修订时在上方「阶段/切片验收记录」建立链接，此处不另填用户结论）

<a id="t-027-调度"></a>
### T-027 调度

- **拓扑 / 来源**：分离式 / PRD
- **影响位置**：前端/原型：无（UI 弹窗在后续组件任务调用）；服务端/API：通过注入的 `ExportIo` 消费 API-5 与 API-4（契约字段 `relativePath`/`resourceId`/`previewUrl`）；模型/存储/数据：Blob/`Uint8Array` 产物与 `ExportArtifact` 元数据对象
- **依赖任务/契约**：前置任务：T-015、T-014、T-026（均须先完成并通过任务级验证）
- **顺序/并行条件**：开发期 URL 早期真实链路验证完成后回到 5C 的第 1 个剩余任务（需 `url_early_check` 已通过，保证核心 URL 链路已验证再叠加导出）。 项目 `multi_agent: false`，单 Agent 串行执行（任务编号顺序即推荐执行顺序），无并行派发。
- **阶段任务文档**：[STEP-5C.md 中 T-027 章节](tasks/M1/STEP-5C.md#t-027)
- **预期产出 / 实际产出 / 验证证据**：预期产出：`web/src/core/export/fileName.ts` 等 7 个核心模块与 `export.test.ts`；实际产出：已交付 `fileName.ts`、`liveness.ts`、`exportMarkdown.ts`、`exportZip.ts`、`exportHtml.ts`、`folderWrite.ts`、`index.ts` 与 `export.test.ts`（存活终检用短占位地址经渲染消毒后 DOM 回填 Base64，50MB 上限用例由约 11s 优化至约 2s）；验证证据：[t027-verification.json](../test/evidence/M1/M1-5C-r1/t027-verification.json)、[导出单测日志](../test/evidence/M1/M1-5C-r1/t027-vitest.log)、[全量 Vitest 日志](../test/evidence/M1/M1-5C-r1/t027-vitest-all.log)（导出 12/12、全量 159/159、tsc/eslint exit 0）
- **阻塞 / 下一步**：无 / 已完成任务级验证并流转 `已完成`，串行进入 `T-028`。
- **正式验收记录**：所属步骤 5C 整阶段已于 2026-12-25 验收通过，见 [M1-5C-r1](#m1-5c-r1)（任务级不重复填写用户结论，统一引用该里程碑验收记录）

<a id="t-028-调度"></a>
### T-028 调度

- **拓扑 / 来源**：分离式 / PRD
- **影响位置**：前端/原型：`web/src/components/input/` 与 `web/src/components/toolbar/` 下 TSX 组件；服务端/API：通过回调调 controller（不直接拼接口报文）；模型/存储/数据：仅局部草稿/展开视图态，持久字段全受控于 `ConversionSettings` props
- **依赖任务/契约**：前置任务：T-021（均须先完成并通过任务级验证）
- **顺序/并行条件**：5C 剩余 UI 阶段第 2 个任务，在 `export_core` 之后执行。 项目 `multi_agent: false`，单 Agent 串行执行（任务编号顺序即推荐执行顺序），无并行派发。
- **阶段任务文档**：[STEP-5C.md 中 T-028 章节](tasks/M1/STEP-5C.md#t-028)
- **预期产出 / 实际产出 / 验证证据**：预期产出：`InputSection.tsx`、`FileInputPanel.tsx`、`PasteInputPanel.tsx`、`ConfigToolbar.tsx`、`AdvancedDrawer.tsx`、`toolbar.test.tsx`；实际产出：全部交付（另同步 `UrlInputPanel.tsx`/`HealthBadge.tsx` 原型类样式、`sessionController.ts` 补 `setPointSubMode` 受控接口）；验证证据：[t028-verification.json](../test/evidence/M1/M1-5C-r1/t028-verification.json)、[t028-vitest.log](../test/evidence/M1/M1-5C-r1/t028-vitest.log)、[t028-vitest-all.log](../test/evidence/M1/M1-5C-r1/t028-vitest-all.log)（3/3 与全量 162/162 通过，tsc/eslint exit 0）
- **阻塞 / 下一步**：无 / 已完成并流转 `已完成`，串行进入 `T-029`。
- **正式验收记录**：所属步骤 5C 整阶段已于 2026-12-25 验收通过，见 [M1-5C-r1](#m1-5c-r1)（任务级不重复填写用户结论，统一引用该里程碑验收记录）

<a id="t-029-调度"></a>
### T-029 调度

- **拓扑 / 来源**：分离式 / PRD
- **影响位置**：前端/原型：`web/src/components/export/` 与 `web/src/components/feedback/` 下 TSX；服务端/API：消费 `QualityWarning`/`WarningItem`/`imageSummary` 只读类型；模型/存储/数据：弹窗输入草稿与 Popover 开关局部态
- **依赖任务/契约**：前置任务：T-027（均须先完成并通过任务级验证）
- **顺序/并行条件**：5C 剩余 UI 阶段第 3 个任务，在输入与工具栏任务之后执行。 项目 `multi_agent: false`，单 Agent 串行执行（任务编号顺序即推荐执行顺序），无并行派发。
- **阶段任务文档**：[STEP-5C.md 中 T-029 章节](tasks/M1/STEP-5C.md#t-029)
- **预期产出 / 实际产出 / 验证证据**：预期产出：`ExportDialogs.tsx`、`ImageFailurePanel.tsx`、`EmptyGuide.tsx`、`WarningSummary.tsx`、`feedback.test.tsx`；实际产出：全部交付并将 `AlertStack.tsx` 委托给 `WarningSummary` 统一规则与原型视觉（空态画廊同步复刻原型缩略图卡片）；验证证据：[t029-verification.json](../test/evidence/M1/M1-5C-r1/t029-verification.json)、[t029-vitest.log](../test/evidence/M1/M1-5C-r1/t029-vitest.log)、[t029-vitest-all.log](../test/evidence/M1/M1-5C-r1/t029-vitest-all.log)（4/4 与全量 166/166 通过，tsc/eslint exit 0）
- **阻塞 / 下一步**：无 / 已完成并流转 `已完成`，串行进入 `T-030`。
- **正式验收记录**：所属步骤 5C 整阶段已于 2026-12-25 验收通过，见 [M1-5C-r1](#m1-5c-r1)（任务级不重复填写用户结论，统一引用该里程碑验收记录）

<a id="t-030-调度"></a>
### T-030 调度

- **拓扑 / 来源**：分离式 / PRD
- **影响位置**：前端/原型：`OverlayManager.ts`（纯 DOM 控制类/函数）与 `LeftPanel.tsx` 增量 props（`markRemoved`/`removedRegions`/`includeTargetUid` 与回调）；模型/存储/数据：覆盖层 DOM 与监听器引用（内存，随视图清理）
- **依赖任务/契约**：前置任务：T-020（均须先完成并通过任务级验证）
- **顺序/并行条件**：5C 剩余 UI 阶段第 4 个任务，在反馈弹窗组件之后执行。 项目 `multi_agent: false`，单 Agent 串行执行（任务编号顺序即推荐执行顺序），无并行派发。
- **阶段任务文档**：[STEP-5C.md 中 T-030 章节](tasks/M1/STEP-5C.md#t-030)
- **预期产出 / 实际产出 / 验证证据**：预期产出：`OverlayManager.ts`、`LeftPanel.tsx`（标记增量）、`overlay.test.ts`；实际产出：全部交付（`LeftPanel` 同步升级为原型 `.panel.pane-left`/`.pane-top`/`.preview-host` 类名并暴露 T-031 点选槽位与同步滚动开关）；验证证据：[t030-verification.json](../test/evidence/M1/M1-5C-r1/t030-verification.json)、[t030-vitest.log](../test/evidence/M1/M1-5C-r1/t030-vitest.log)、[t030-vitest-all.log](../test/evidence/M1/M1-5C-r1/t030-vitest-all.log)（3/3 与全量 169/169 通过，tsc/eslint exit 0）
- **阻塞 / 下一步**：无 / 已完成并流转 `已完成`，串行进入 `T-031`。
- **正式验收记录**：所属步骤 5C 整阶段已于 2026-12-25 验收通过，见 [M1-5C-r1](#m1-5c-r1)（任务级不重复填写用户结论，统一引用该里程碑验收记录）

<a id="t-031-调度"></a>
### T-031 调度

- **拓扑 / 来源**：分离式 / PRD
- **影响位置**：前端/原型：`web/src/components/picker/` 模块（受控渲染并暴露进入前状态恢复回调）；模型/存储/数据：点选会话内存态（选择器/栈/uid 仅存 `SessionState`/组件引用，不入 `localStorage`）
- **依赖任务/契约**：前置任务：T-020（均须先完成并通过任务级验证）
- **顺序/并行条件**：5C 剩余 UI 阶段第 5 个任务，在覆盖层模块之后执行。 项目 `multi_agent: false`，单 Agent 串行执行（任务编号顺序即推荐执行顺序），无并行派发。
- **阶段任务文档**：[STEP-5C.md 中 T-031 章节](tasks/M1/STEP-5C.md#t-031)
- **预期产出 / 实际产出 / 验证证据**：预期产出：`pickerLogic.ts`、`PickerOverlay.tsx`、`pickerLogic.test.ts`、`pickerOverlay.test.tsx`；实际产出：全部交付（并补 `sessionController.setPointSubMode` 受控接口供完整组装切换子模式）；验证证据：[t031-verification.json](../test/evidence/M1/M1-5C-r1/t031-verification.json)、[t031-vitest.log](../test/evidence/M1/M1-5C-r1/t031-vitest.log)、[t031-vitest-all.log](../test/evidence/M1/M1-5C-r1/t031-vitest-all.log)（5/5 与全量 174/174 通过，tsc/eslint exit 0）
- **阻塞 / 下一步**：无 / 已完成并流转 `已完成`，串行进入 `T-032`。
- **正式验收记录**：所属步骤 5C 整阶段已于 2026-12-25 验收通过，见 [M1-5C-r1](#m1-5c-r1)（任务级不重复填写用户结论，统一引用该里程碑验收记录）

<a id="t-032-调度"></a>
### T-032 调度

- **拓扑 / 来源**：分离式 / PRD
- **影响位置**：前端/原型：`MetricsStrip.tsx`、`SplitPane.tsx`、`WorkbenchPage.tsx` 完整接线与原型样式映射；服务端/API：`ExportIo` 绑定 `httpAdapter`（测试与 Chrome 走查支持 Mock 替身/拦截）；模型/存储/数据：`localStorage` 白名单偏好（含 `splitRatio`/`leftView`/`rightView`/`onlyInScope`）
- **依赖任务/契约**：前置任务：T-027、T-028、T-029、T-030、T-031、T-020（均已完成并通过任务级验证）
- **顺序/并行条件**：5C 收口任务，汇合 5C 全部 21 个任务提交 5C 整阶段验收 `M1-5C-r1`；5C L3 通过前不启动 5D 剩余任务与步骤 6。项目 `multi_agent: false`，单 Agent 串行执行。
- **阶段任务文档**：[STEP-5C.md 中 T-032 章节](tasks/M1/STEP-5C.md#t-032)
- **预期产出 / 实际产出 / 验证证据**：预期产出：`MetricsStrip.tsx`、`SplitPane.tsx`、`WorkbenchPage.tsx`、`workbench.test.tsx` 与 5C 阶段证据包；实际产出：全部交付，并含原型视觉 token/组件样式映射（`styles/index.css`）、6 项组件依赖边界/分包/首屏体积/Chrome 走查脚本与证据归档；验证证据：[t032-verification.json](../test/evidence/M1/M1-5C-r1/t032-verification.json)（Vitest 25 文件 178/178、tsc/eslint/build exit 0、首屏 gzip 308.66 KiB、Chrome 13/13 通过、0 未捕获异常）
- **阻塞 / 下一步**：无（技术门控全部通过） / 已提交 `M1-5C-r1` 整阶段验收（`待验收 + 待结论`），停在门控等待用户 L3 结论，不代签、不自动进入 5D 剩余或步骤 6，未执行 Git 写操作。
- **正式验收记录**：未提交 → 已提交 [M1-5C-r1](#m1-5c-r1)（待用户 L3 结论；此处不另填用户结论）

<a id="t-033-调度"></a>
### T-033 调度

- **拓扑 / 来源**：分离式 / PRD
- **影响位置**：服务端/API：内部存储层供文件解析、图片下载与 API-5 调用；模型/存储/数据：受控临时目录 `<W2M_TEMP_DIR>/<32hex resourceSetId>/<fileName>` 与内存字典/缓存索引
- **依赖任务/契约**：前置任务：T-023、T-024、T-032（均须先完成并通过任务级验证）
- **顺序/并行条件**：5D 剩余任务第 1 个（排在 5C 收口任务之后）：**必须等步骤 5C 整阶段验收通过（用户明确通过 `M1-5C-r1`）后启动**。 项目 `multi_agent: false`，单 Agent 串行执行（任务编号顺序即推荐执行顺序），无并行派发。
- **阶段任务文档**：[STEP-5D.md 中 T-033 章节](tasks/M1/STEP-5D.md#t-033)
- **预期产出 / 实际产出 / 验证证据**：预期产出：`server/app/services/temp_store.py`、`server/tests/test_temp_store.py`；实际产出：全部按任务卡创建并通过全量 pytest/ruff/mypy 门控；验证证据：任务必验项全部通过，报告 [t033-verification.json](../test/evidence/M1/M1-5D-r1/t033-verification.json)（单测 20/20 + 全后端 133/133、ruff/mypy exit 0）
- **阻塞 / 下一步**：无 / 本任务已于 2026-12-25 17:49:58（UTC+8） 完成（任务级 L1/L2 验证通过），状态流转为 `已完成`；正式阶段结论归属步骤 5D 整阶段验收。
- **正式验收记录**：未提交（归属步骤 5D 阶段整体验收；该阶段提交修订时在上方「阶段/切片验收记录」建立链接，此处不另填用户结论）

<a id="t-034-调度"></a>
### T-034 调度

- **拓扑 / 来源**：分离式 / PRD
- **影响位置**：服务端/API：内部纯规则模块；模型/存储/数据：纯内存解析结果 dataclass/TypedDict
- **依赖任务/契约**：前置任务：T-023（均须先完成并通过任务级验证）
- **顺序/并行条件**：排在 `temp_store` 之后（5C 验收通过后的 5D 剩余第 2 个任务；纯规则实现不依赖 store IO，保持顺序串行）。 项目 `multi_agent: false`，单 Agent 串行执行（任务编号顺序即推荐执行顺序），无并行派发。
- **阶段任务文档**：[STEP-5D.md 中 T-034 章节](tasks/M1/STEP-5D.md#t-034)
- **预期产出 / 实际产出 / 验证证据**：预期产出：`server/app/domain/archive_rules.py`、`server/app/domain/mhtml_parser.py`、`server/tests/test_archive_domain.py`；实际产出：全部按任务卡创建并通过全量 pytest/ruff/mypy 门控；验证证据：任务必验项全部通过，报告 [t034-verification.json](../test/evidence/M1/M1-5D-r1/t034-verification.json)（单测 16/16 + 全后端 149/149、ruff/mypy exit 0）
- **阻塞 / 下一步**：无 / 本任务已于 2026-12-25 17:54:26（UTC+8） 完成（任务级 L1/L2 验证通过），状态流转为 `已完成`；正式阶段结论归属步骤 5D 整阶段验收。
- **正式验收记录**：未提交（归属步骤 5D 阶段整体验收；该阶段提交修订时在上方「阶段/切片验收记录」建立链接，此处不另填用户结论）

<a id="t-035-调度"></a>
### T-035 调度

- **拓扑 / 来源**：分离式 / PRD
- **影响位置**：服务端/API：`POST /api/v1/files/parse`（API-3，挂载 `/api/v1`）；模型/存储/数据：`TempStore` 中的包内临时资源（TTL 30 分钟，失败即清）
- **依赖任务/契约**：前置任务：T-033、T-034（均须先完成并通过任务级验证）
- **顺序/并行条件**：5D 剩余任务第 3 个，在 `archive_domain` 之后执行。 项目 `multi_agent: false`，单 Agent 串行执行（任务编号顺序即推荐执行顺序），无并行派发。
- **阶段任务文档**：[STEP-5D.md 中 T-035 章节](tasks/M1/STEP-5D.md#t-035)
- **预期产出 / 实际产出 / 验证证据**：预期产出：`server/app/services/file_parse_service.py`、`server/app/api/files.py`、`server/app/api/router.py`（追加 files）、`server/tests/test_files_api.py`；实际产出：全部按任务卡创建并通过全量 pytest/ruff/mypy 门控；验证证据：任务必验项全部通过，报告 [t035-verification.json](../test/evidence/M1/M1-5D-r1/t035-verification.json)（文件解析 ASGI 测试 6/6 + 全后端 155/155、ruff/mypy exit 0）
- **阻塞 / 下一步**：无 / 本任务已于 2026-12-25 17:59:09（UTC+8） 完成（任务级 L1/L2 验证通过），状态流转为 `已完成`；正式阶段结论归属步骤 5D 整阶段验收。
- **正式验收记录**：未提交（归属步骤 5D 阶段整体验收；该阶段提交修订时在上方「阶段/切片验收记录」建立链接，此处不另填用户结论）

<a id="t-036-调度"></a>
### T-036 调度

- **拓扑 / 来源**：分离式 / PRD
- **影响位置**：服务端/API：内部纯规则供图片服务与文件内嵌资源校验复用；模型/存储/数据：纯内存字节处理
- **依赖任务/契约**：前置任务：T-023（均须先完成并通过任务级验证）
- **顺序/并行条件**：排在 `file_parse_api` 之后（5D 剩余第 4 个任务，内聚纯规则模块；文件服务若已内联简单校验在此处统一收口复用，不重复实现）。 项目 `multi_agent: false`，单 Agent 串行执行（任务编号顺序即推荐执行顺序），无并行派发。
- **阶段任务文档**：[STEP-5D.md 中 T-036 章节](tasks/M1/STEP-5D.md#t-036)
- **预期产出 / 实际产出 / 验证证据**：预期产出：`server/app/domain/image_guard.py`、`server/tests/test_image_guard.py`；实际产出：全部按任务卡创建并通过全量 pytest/ruff/mypy 门控；验证证据：任务必验项全部通过，报告 [t036-verification.json](../test/evidence/M1/M1-5D-r1/t036-verification.json)（image_guard 单测 23/23 + 全后端 179/179、ruff/mypy exit 0）
- **阻塞 / 下一步**：无 / 本任务已于 2026-12-25 18:01:28（UTC+8） 完成（任务级 L1/L2 验证通过），状态流转为 `已完成`；正式阶段结论归属步骤 5D 整阶段验收。
- **正式验收记录**：未提交（归属步骤 5D 阶段整体验收；该阶段提交修订时在上方「阶段/切片验收记录」建立链接，此处不另填用户结论）

<a id="t-037-调度"></a>
### T-037 调度

- **拓扑 / 来源**：分离式 / PRD
- **影响位置**：服务端/API：`POST /api/v1/images/download`（API-4，11 字段 `ImageItemResult` 与 `batchId`）；模型/存储/数据：`TempStore` 中的图片批次目录文件与缓存索引
- **依赖任务/契约**：前置任务：T-036、T-033（均须先完成并通过任务级验证）
- **顺序/并行条件**：5D 剩余任务第 5 个，在 `image_guard` 与 `temp_store` 均完成后执行。 项目 `multi_agent: false`，单 Agent 串行执行（任务编号顺序即推荐执行顺序），无并行派发。
- **阶段任务文档**：[STEP-5D.md 中 T-037 章节](tasks/M1/STEP-5D.md#t-037)
- **预期产出 / 实际产出 / 验证证据**：预期产出：`server/app/services/image_service.py`、`server/app/api/images.py`、`server/app/api/deps.py`、`server/app/api/router.py`（追加 images）、`server/tests/test_images_api.py`；实际产出：全部按任务卡创建并通过全量 pytest/ruff/mypy 门控；验证证据：任务必验项全部通过，报告 [t037-verification.json](../test/evidence/M1/M1-5D-r1/t037-verification.json)（图片下载 ASGI 测试 9/9 + 全后端 188/188、ruff/mypy exit 0）
- **阻塞 / 下一步**：无 / 本任务已于 2026-12-25 18:04:56（UTC+8） 完成（任务级 L1/L2 验证通过），状态流转为 `已完成`；正式阶段结论归属步骤 5D 整阶段验收。
- **正式验收记录**：未提交（归属步骤 5D 阶段整体验收；该阶段提交修订时在上方「阶段/切片验收记录」建立链接，此处不另填用户结论）

<a id="t-038-调度"></a>
### T-038 调度

- **拓扑 / 来源**：分离式 / PRD
- **影响位置**：前端/原型：同源托管 `web/dist` 静态文件与回退；服务端/API：完整挂载 `/api/v1` 全部 5 个接口与 `SpaStaticFiles`；模型/存储/数据：`app.state.temp_store` 生命周期与日志文件（`temp_dir/_logs`）
- **依赖任务/契约**：前置任务：T-035、T-037、T-025（均须先完成并通过任务级验证）
- **顺序/并行条件**：5D 剩余任务第 6 个，在所有业务子路由（health/fetch/files/images）完成后执行总装。 项目 `multi_agent: false`，单 Agent 串行执行（任务编号顺序即推荐执行顺序），无并行派发。
- **阶段任务文档**：[STEP-5D.md 中 T-038 章节](tasks/M1/STEP-5D.md#t-038)
- **预期产出 / 实际产出 / 验证证据**：预期产出：`server/app/api/resources.py`、`server/app/api/router.py`、`server/app/main.py`、`server/tests/test_app_assembly.py`（本轮另含启动入口 `server/app/__main__.py`）；实际产出：首轮全部交付（历史证据 [t038-verification.json](../test/evidence/M1/M1-5D-r1/t038-verification.json)）；本轮因 `Bug-001` 追加标准启动入口 `server/app/__main__.py`（在 uvicorn `Config` 前解析 `Settings` 与 CLI 优先级并驱动实际监听，校验失败退出码非 0 不绑端口）与真实子进程 socket 绑定/告警测试（`server/tests/test_startup_bind.py`），验证中待回填至 `docs/test/evidence/M1/M1-5D-r2/`；验证证据：本轮 `M1-5D-r2` 证据待重验通过后回填
- **阻塞 / 下一步**：无（2026-12-25 20:20 因 `Bug-001` 退回 `开发中`，前置 `T-023` 已恢复完成后收口 `app/__main__.py` 启动入口） / 已完成（真实子进程 socket 绑定优先级与告警测试全部通过，转交 `T-039` 执行全量收口重验）
- **正式验收记录**：未提交（归属步骤 5D 阶段整体验收；该阶段提交修订时在上方「阶段/切片验收记录」建立链接，此处不另填用户结论）

<a id="t-039-调度"></a>
### T-039 调度

- **拓扑 / 来源**：分离式 / PRD
- **影响位置**：服务端/API：真实进程 `http://127.0.0.1:18080/api/v1/*` 全部 5 接口可独立调用；模型/存储/数据：`server/.env.example`（入库文本）、`server/.env.dev`（本地未跟踪文件）
- **依赖任务/契约**：前置任务：T-038（均须先完成并通过任务级验证）
- **顺序/并行条件**：5D 收口任务（5D 剩余最后 1 个任务）。前置步骤 5C 整阶段已验收通过且全部 5D 任务完成；全量门控与真实端口冒烟通过后，提交 **5D 整阶段用户验收（`M1-5D-r1`）** 并停在 `待验收 + 待结论`（通过后进入步骤 6）。 项目 `multi_agent: false`，单 Agent 串行执行（任务编号顺序即推荐执行顺序），无并行派发。
- **阶段任务文档**：[STEP-5D.md 中 T-039 章节](tasks/M1/STEP-5D.md#t-039)
- **预期产出 / 实际产出 / 验证证据**：预期产出：`server/.env.example`、本地 `server/.env.dev`（键集合同步一致）、全量质量门控与真实端口冒烟报告（本轮归档 `docs/test/evidence/M1/M1-5D-r2/`）；实际产出：`server/.env.example` 与本地 `.env.dev` 已按新启动入口更新注释并保持 7 键完全一致（待脚本复核），全量 ruff/mypy strict/pytest/AST 结构检查/独立动态端口 `python -m app` 冒烟与前端零回归待执行回填；验证证据：本轮 `M1-5D-r2` 证据待重验通过后回填（首轮 `M1-5D-r1` 报告仅作历史依据）
- **阻塞 / 下一步**：无（2026-12-25 20:20 因 `Bug-001` 退回 `开发中`；`T-023`/`T-038` 恢复后全量门控与真实端口冒烟一次全过） / 已完成（12/12 个 5D 任务恢复 `已完成`，准备提交 5D 修订验收 `M1-5D-r2` 待用户 L3 结论）
- **正式验收记录**：未提交（归属步骤 5D 阶段整体验收；该阶段提交修订时在上方「阶段/切片验收记录」建立链接，此处不另填用户结论）

<a id="t-040-调度"></a>
### T-040 调度

- **拓扑 / 来源**：分离式 / PRD
- **影响位置**：前端/原型：前端默认适配器与输入/错误展示核对；服务端/API：`POST /api/v1/fetch`、`GET /api/v1/health` 在 5180 代理与 18080 同源下真实调用；模型/存储/数据：测试记录与证据 JSON/截图归档
- **依赖任务/契约**：前置任务：T-039、T-032（均须先完成并通过任务级验证）
- **顺序/并行条件**：步骤 6 第 1 个任务（URL 主链路优先），前置 5C 与 5D **均整阶段验收通过**后单 Agent 串行启动。 项目 `multi_agent: false`，单 Agent 串行执行（任务编号顺序即推荐执行顺序），无并行派发。
- **阶段任务文档**：[STEP-6.md 中 T-040 章节](tasks/M1/STEP-6.md#t-040)
- **预期产出 / 实际产出 / 验证证据**：预期产出：`docs/test/evidence/M1/M1-6-r1/` URL 正式汇合整合测试报告与截图；实际产出：`tests/e2e/localFixtureServer.py`、`tests/e2e/cdpBrowser.cjs`、`tests/e2e/s6TestCommon.cjs`、`tests/e2e/t040UrlIntegration.cjs` 及最小修复（`Bug-003`：`server/app/api/fetch.py` 取消断开桥接 + `server/tests/test_fetch_disconnect.py`；契约 5.3 编码展示：`ConfigToolbar.tsx` 编码徽标与 `fetchApi.ts` 协议预检文案对齐）；验证证据：`docs/test/evidence/M1/M1-6-r1/t040-url-integration-report.json`（**36/36 通过**：5180 15/15、18080 15/15、L1 静态/直连 6/6）、`logs/bug003-repro-fail.log` 与 `bug003-repro-pass.log`、全量前端 tsc/eslint/Vitest 180 全绿与 build、后端 pytest 200/200、ruff、mypy 全绿，详细结果已回填 [STEP-6.md](tasks/M1/STEP-6.md#t-040) 验证表
- **阻塞 / 下一步**：无（`T-040` 曾因 `Bug-004` 退回 `开发中`，完成测试先行、最小修复、双入口微信实测 16/16 与 T-040 全量 36/36 重验后于 2026-12-25 恢复 `已完成`） / 步骤 6 整阶段已重新提交修订候选 `M1-6-r2`，停在 `待验收 + 待结论` 等用户 L3 复验。
- **正式验收记录**：未提交（归属步骤 6 阶段整体验收；该阶段提交修订时在上方「阶段/切片验收记录」建立链接，此处不另填用户结论）

<a id="t-041-调度"></a>
### T-041 调度

- **拓扑 / 来源**：分离式 / PRD
- **影响位置**：前端/原型：文件输入面板反馈与左栏预览资源替换；服务端/API：真实 `POST /api/v1/files/parse`（API-3）、`GET /api/v1/resources/{resourceId}`（API-5）与 API-4 `resource` 分支；模型/存储/数据：`SourceDocument.resources`/`resourceSetId` 与 `ImageAsset.sourceRef`（会话内存）
- **依赖任务/契约**：前置任务：T-040（均须先完成并通过任务级验证）
- **顺序/并行条件**：步骤 6 第 2 个任务，在 `int_url` 之后执行（第二重点文件导入紧随 URL 链路）。 项目 `multi_agent: false`，单 Agent 串行执行（任务编号顺序即推荐执行顺序），无并行派发。
- **阶段任务文档**：[STEP-6.md 中 T-041 章节](tasks/M1/STEP-6.md#t-041)
- **预期产出 / 实际产出 / 验证证据**：预期产出：`docs/test/evidence/M1/M1-6-r1/` 文件导入整合报告与真实另存样本验证记录；实际产出：`assetMap.ts`/`previewDoc.ts`/`engine.ts`/`sessionController.ts` 包内资源匹配与 `sourceRef.key` 对齐、无在线内嵌图提示、资源过期探活与序号守卫（修复重传残留竞态）、`tests/e2e/makeFileFixtures.py`、`tests/e2e/t041FileIntegration.cjs`；验证证据：`docs/test/evidence/M1/M1-6-r1/t041-file-integration-report.json`（**32/32 通过**：5180 11/11、18080 11/11、L1 API-3/5 契约 6/6、重启恢复 3/3、`sourceRef.ref` 扫描 0 处）、Chrome 原生 Blink MHTML（`From: <Saved by Blink>`）验证与多组截图，详细结果已回填 [STEP-6.md](tasks/M1/STEP-6.md#t-041) 验证表
- **阻塞 / 下一步**：无（2026-12-25 22:31:58 进入 `开发中`，2026-12-25 22:55 完成全部必验项并流转 `已完成`） / 下一任务 `T-042` 已启动 `开发中`（归属步骤 6 整阶段 `M1-6-r1` 待用户 L3 验收）
- **正式验收记录**：未提交（归属步骤 6 阶段整体验收；该阶段提交修订时在上方「阶段/切片验收记录」建立链接，此处不另填用户结论）

<a id="t-042-调度"></a>
### T-042 调度

- **拓扑 / 来源**：分离式 / PRD
- **影响位置**：前端/原型：导出确认/完成摘要与图片明细在真实后端下的表现；服务端/API：真实 API-4、API-5 及全部 5 接口契约回归；模型/存储/数据：浏览器真实落盘的导出文件（受控测试目录，验证后清理大体积临时包并保留报告）
- **依赖任务/契约**：前置任务：T-041（均须先完成并通过任务级验证）
- **顺序/并行条件**：步骤 6 收口任务（第 3 个）。全部完成后提交步骤 6 用户验收（`M1-6-r1`），验收通过后进入步骤 7。 项目 `multi_agent: false`，单 Agent 串行执行（任务编号顺序即推荐执行顺序），无并行派发。
- **阶段任务文档**：[STEP-6.md 中 T-042 章节](tasks/M1/STEP-6.md#t-042)
- **预期产出 / 实际产出 / 验证证据**：预期产出：导出 IO 绑定模块/controller 更新、`tests/contract/` 全接口契约回归脚本、`docs/test/evidence/M1/M1-6-r1/` 导出落盘回读与契约回归报告；实际产出：`tests/contract/api_contract_check.py`、`tests/e2e/verify_exported_files.py`、`t042ImageModes.cjs`、`t042ExportFlows.cjs`、`s6ExportHelpers.cjs`（真实 `ExportIo` 经核查已在 5C 绑定 `createApiExportIo`/`WorkbenchPage` 并本轮完成真实后端实测闭环，重下新文件名同步单测在 `export.test.ts` 覆盖）；验证证据：`api-contract-regression-report.json`（79/79）、`t042-image-modes-report.json`（19/19）、`t042-export-flows-report.json`（17/17）全部归档于 `docs/test/evidence/M1/M1-6-r1/`，详细结果已回填 [STEP-6.md](tasks/M1/STEP-6.md#t-042) 验证表
- **阻塞 / 下一步**：无（2026-12-25 22:55:12 进入 `开发中`，全部必验通过后流转 `已完成`；步骤 6 三任务已全部完成并提交 `M1-6-r1`） / 停在步骤 6 整阶段门控 `待验收 + 待结论`，等待用户 L3 结论。
- **正式验收记录**：未提交（归属步骤 6 阶段整体验收；该阶段提交修订时在上方「阶段/切片验收记录」建立链接，此处不另填用户结论）

<a id="t-043-调度"></a>
### T-043 调度

- **拓扑 / 来源**：分离式 / PRD
- **影响位置**：前端/原型：工作台全部页面组件（跨模块组合验证）；服务端/API：真实前后端全部 5 个接口与 Vite 代理/同源双形态；模型/存储/数据：会话内存状态与导出落盘文件
- **依赖任务/契约**：前置任务：T-040、T-041、T-042（均须先完成并通过任务级验证）
- **顺序/并行条件**：步骤 7 串行第 1 个任务（步骤 6 整阶段验收通过后启动）。 项目 `multi_agent: false`，单 Agent 串行执行（任务编号顺序即推荐执行顺序），无并行派发。
- **阶段任务文档**：[STEP-7.md 中 T-043 章节](tasks/M1/STEP-7.md#t-043)
- **预期产出 / 实际产出 / 验证证据**：预期产出：`tests/e2e/` 跨模块主链路可重复测试脚本、`docs/test/evidence/M1/M1-7-r1/` 联调截图、日志摘要与链路校验报告；实际产出：`tests/e2e/sysJointFixtureServer.py`、`tests/e2e/t043SystemMainLink.cjs`、新增单测 `web/src/core/pipeline/bug005SmartExclude.test.ts` 与 `web/src/views/bug006AppPointSync.test.tsx`、`docs/test/evidence/M1/M1-7-r1/t043-main-link-report.json` 及 `logs/` 测试先行与门控日志、`screenshots/` 本地截图；验证证据：[T-043 主链路联调报告](../test/evidence/M1/M1-7-r1/t043-main-link-report.json)（8/8 组通过，独立 Python 磁盘回读全过，`pageErrors` 为空）、[STEP-7.md T-043 验证表](tasks/M1/STEP-7.md#t-043)、`Bug-005`/`Bug-006` 测试先行 fail→pass 日志（`docs/test/evidence/M1/M1-7-r1/logs/`）、全量前端 Vitest 194/194（`vitest-after-bug006.log`）与后端 ruff/mypy/pytest（200 passed）均 exit 0
- **阻塞 / 下一步**：无（2026-12-26 00:07:06 `待开发 → 开发中`，00:49 转 `已完成` 并随 `M1-7-r1` 验收通过；01:37 按典型链接补充实测退回 `开发中`，02:22 修复 `Bug-007`～`Bug-019` 后随 `M1-7-r2` 提交待验但未获 L3；02:33 因 `/goal` 目标口径补充扩展按「待验收提交失效」再次退回 `开发中`；03:12 完成 `CHG-20261226-01` SPA 渲染回退与 `Bug-020`～`Bug-022` 修复、双入口 18/18 与全量回归后恢复 `已完成`） / 步骤 7 修订候选 `M1-7-r3` 已提交 `待验收 + 待结论`，等待用户 L3 复验（不自动进入步骤 8）。
- **正式验收记录**：当前阶段待 L3 记录见上方 [M1-7-r3](#m1-7-r3)（历史首提已通过记录 [M1-7-r1](#m1-7-r1) 保留；未获 L3 的 [M1-7-r2](#m1-7-r2) 失效但快照保留，此处不另填用户结论）。本轮新增 `typicalSpaRenderedBaseline.cjs`、SPA 渲染回退单测 `server/tests/test_browser_render_fallback.py`（16 用例，含真实 Chrome 集成与超时清理）、`bug021InlineAndCjkBold.test.ts`（3 用例）与 `Bug-020` 单元回归，终验报告 [typical-real-sites-final.json](../test/evidence/M1/M1-7-r3/typical-real-sites-final.json)（7 URL 直抓全内容 + 2 MHTML 双入口 18/18 通过）。

<a id="t-044-调度"></a>
### T-044 调度

- **拓扑 / 来源**：分离式 / PRD
- **影响位置**：前端/原型：状态矩阵全部异常/恢复分支的实际跨模块表现；服务端/API：超时、取消、TTL 过期、4xx/5xx 错误在真实进程下的行为；模型/存储/数据：`localStorage` 无正文污染复核；`manualBackup` 恢复行为
- **依赖任务/契约**：前置任务：T-043（均须先完成并通过任务级验证）
- **顺序/并行条件**：步骤 7 串行第 2 个（收口）任务；完成后提交步骤 7 阶段用户验收（通过后进入步骤 8）。 项目 `multi_agent: false`，单 Agent 串行执行（任务编号顺序即推荐执行顺序），无并行派发。
- **阶段任务文档**：[STEP-7.md 中 T-044 章节](tasks/M1/STEP-7.md#t-044)
- **预期产出 / 实际产出 / 验证证据**：预期产出：`tests/e2e/` 降级与竞态恢复联调脚本、`docs/test/evidence/M1/M1-7-r1/` 异常降级、竞态与恢复联调报告；实际产出：`tests/e2e/t044DegradationRecovery.cjs`、扩展端点后的 `tests/e2e/sysJointFixtureServer.py` 及 `docs/test/evidence/M1/M1-7-r1/t044-degradation-recovery-report.json`、`logs/t044-backend-stdio.log` 与本地截图；验证证据：[T-044 报告](../test/evidence/M1/M1-7-r1/t044-degradation-recovery-report.json)（**4/4 阶段通过**、`allPassed=true`、后端日志敏感 query 脱敏审计通过、上游 TCP 取消后 **608ms** 断开）、[STEP-7.md T-044 验证表](tasks/M1/STEP-7.md#t-044) 已回填全部必验行与待验证线索；全量 Vitest 194/194、后端 pytest 200/200 与双入口契约回归 40+39=79 项均 exit 0
- **阻塞 / 下一步**：无（前置 T-043 完成后于 2026-12-26 00:49 流转 `开发中`，完成全部必验项与范围内合并点后于 2026-12-26 01:06 转 `已完成`） / 步骤 7 整阶段已提交候选 `M1-7-r1` 处于 `待验收 + 待结论`，停在门控等用户 L3，不自动进入步骤 8。
- **正式验收记录**：未提交（归属步骤 7 阶段整体验收；该阶段提交修订时在上方「阶段/切片验收记录」建立链接，此处不另填用户结论）

<a id="t-045-调度"></a>
### T-045 调度

- **拓扑 / 来源**：分离式 / PRD
- **影响位置**：前端/原型：无代码改动（测试基线文档）；服务端/API：用例引用冻结 `api-contract.md` 接口路径/错误码，不改契约；模型/存储/数据：`docs/test/test-plan.md` 与 `docs/test/test-cases.md` 测试基线文档
- **依赖任务/契约**：前置任务：T-044（均须先完成并通过任务级验证）
- **顺序/并行条件**：步骤 8 串行第 1 个任务（规则强制“先建立测试计划和用例，再按用例执行”）；完成后解锁 T-046/T-047。 项目 `multi_agent: false`，单 Agent 串行执行（任务编号顺序即推荐执行顺序），无并行派发。
- **阶段任务文档**：[STEP-8.md 中 T-045 章节](tasks/M1/STEP-8.md#t-045)
- **预期产出 / 实际产出 / 验证证据**：预期产出：`docs/test/test-plan.md`、`docs/test/test-cases.md`、`docs/test/evidence/M1/M1-8-r1/` 用例完整性核对报告；实际产出：未产生（待开发）；验证证据：未验证（步骤 4 计划阶段尚未执行；执行后归档至 `docs/test/evidence/M1/M1-8-r1/` 并在所属阶段 STEP「验证与验收」回填实际证据链接）
- **阻塞 / 下一步**：前置步骤 7 验收通过未满足前不启动 / 启动第一步：加载 `15-testing-rules.md` 与模板并解析 PRD 71 场景清单。
- **正式验收记录**：未提交（归属步骤 8 阶段整体验收；该阶段提交修订时在上方「阶段/切片验收记录」建立链接，此处不另填用户结论）

<a id="t-046-调度"></a>
### T-046 调度

- **拓扑 / 来源**：分离式 / PRD
- **影响位置**：模型/存储/数据：仓库测试夹具资产（`tests/fixtures/benchmark/` 下合成 HTML、标注 JSON、URL 清单 JSON）与测试脚本（不进 `web/dist` 或后端运行包）
- **依赖任务/契约**：前置任务：T-045（均须先完成并通过任务级验证）
- **顺序/并行条件**：步骤 8 串行第 2 个任务（测试执行前资产必须固化，同时满足步骤 8 准入与 T-047/T-048 输入）。 项目 `multi_agent: false`，单 Agent 串行执行（任务编号顺序即推荐执行顺序），无并行派发。
- **阶段任务文档**：[STEP-8.md 中 T-046 章节](tasks/M1/STEP-8.md#t-046)
- **预期产出 / 实际产出 / 验证证据**：预期产出：`tests/fixtures/benchmark/` 合成 HTML 与人工标注 JSON（≥12 组）、`tests/fixtures/benchmark/real-sites.json`（≥10 跨域名清单与标注）、`tests/fixtures/` 另存 MHTML/ZIP 样本、`tests/benchmark/`（`readback.py`、`md-readback.mjs`、`metrics.py` 与自测）；实际产出：未产生（待开发）；验证证据：未验证（步骤 4 计划阶段尚未执行；执行后归档至 `docs/test/evidence/M1/M1-8-r1/` 并在所属阶段 STEP「验证与验收」回填实际证据链接）
- **阻塞 / 下一步**：前置 T-045 未完成前不启动 / 启动第一步：编写 ≥12 合成样本 HTML 生成脚本并做人工标注。
- **正式验收记录**：未提交（归属步骤 8 阶段整体验收；该阶段提交修订时在上方「阶段/切片验收记录」建立链接，此处不另填用户结论）

<a id="t-047-调度"></a>
### T-047 调度

- **拓扑 / 来源**：分离式 / PRD
- **影响位置**：前端/原型：被测对象为运行中的真实前端应用（`5180` 开发或 `18080` 运行交付同源）；服务端/API：被测对象为真实后端 `18080` 与本机可控测试服务端点；模型/存储/数据：测试证据 JSON/截图/下载回读记录归档到 `docs/test/evidence/M1/`；`docs/test/test-report.md`
- **依赖任务/契约**：前置任务：T-045、T-046（均须先完成并通过任务级验证）
- **顺序/并行条件**：步骤 8 串行第 3 个任务，在 T-046 之后执行（计划用例与资产齐备才开测）；产出问题交由后续闭环。 项目 `multi_agent: false`，单 Agent 串行执行（任务编号顺序即推荐执行顺序），无并行派发。
- **阶段任务文档**：[STEP-8.md 中 T-047 章节](tasks/M1/STEP-8.md#t-047)
- **预期产出 / 实际产出 / 验证证据**：预期产出：`docs/test/test-report.md`（首轮 `RUN-M1-001` 记录）、`docs/test/evidence/M1/RUN-M1-001/`（机器可读结果 JSON、截图、独立回读报告）、`tests/e2e/` 全量功能场景脚本；实际产出：未产生（待开发）；验证证据：未验证（步骤 4 计划阶段尚未执行；执行后归档至 `docs/test/evidence/M1/RUN-M1-001/` 并在所属阶段 STEP「验证与验收」回填实际证据链接）
- **阻塞 / 下一步**：前置 T-046 未完成前不启动 / 启动第一步：核对准入并运行前后端全量单元/接口测试基线。
- **正式验收记录**：未提交（归属步骤 8 阶段整体验收；该阶段提交修订时在上方「阶段/切片验收记录」建立链接，此处不另填用户结论）

<a id="t-048-调度"></a>
### T-048 调度

- **拓扑 / 来源**：分离式 / PRD
- **影响位置**：前端/原型：真实浏览器工作台性能与内存表现；服务端/API：真实后端进程在本机回环下的吞吐、并发与内存；模型/存储/数据：测量原始数组与统计报告 JSON/MD（持久归档）
- **依赖任务/契约**：前置任务：T-047、T-046（均须先完成并通过任务级验证）
- **顺序/并行条件**：步骤 8 串行第 4 个任务，在 T-047 功能测试跑通后执行性能与指标测量（避免带基础功能 Bug 做压测）。 项目 `multi_agent: false`，单 Agent 串行执行（任务编号顺序即推荐执行顺序），无并行派发。
- **阶段任务文档**：[STEP-8.md 中 T-048 章节](tasks/M1/STEP-8.md#t-048)
- **预期产出 / 实际产出 / 验证证据**：预期产出：`tests/benchmark/` 指标与性能测量脚本、`docs/test/test-report.md` 新增 `RUN-M1-002` 记录、`docs/test/evidence/M1/RUN-M1-002/` 原始测量 JSON 与分析报告；实际产出：未产生（待开发）；验证证据：未验证（步骤 4 计划阶段尚未执行；执行后归档至 `docs/test/evidence/M1/RUN-M1-002/` 并在所属阶段 STEP「验证与验收」回填实际证据链接）
- **阻塞 / 下一步**：前置 T-047 未完成前不启动 / 启动第一步：生成并校验 50,000 节点性能样本与节点计数。
- **正式验收记录**：未提交（归属步骤 8 阶段整体验收；该阶段提交修订时在上方「阶段/切片验收记录」建立链接，此处不另填用户结论）

<a id="t-049-调度"></a>
### T-049 调度

- **拓扑 / 来源**：分离式 / PRD
- **影响位置**：前端/原型：左右沙箱预览、点选覆盖层与导出单 HTML 的安全边界；服务端/API：全部 5 个后端接口的安全与异常输入边界；模型/存储/数据：日志文件、临时目录落盘文件、`localStorage` 内容的安全审计
- **依赖任务/契约**：前置任务：T-048（均须先完成并通过任务级验证）
- **顺序/并行条件**：步骤 8 串行第 5 个任务，与 T-047/T-048 顺序执行（单 Agent 串行）；所有测试完成后统一在 T-050 做缺陷闭环与整版回归。 项目 `multi_agent: false`，单 Agent 串行执行（任务编号顺序即推荐执行顺序），无并行派发。
- **阶段任务文档**：[STEP-8.md 中 T-049 章节](tasks/M1/STEP-8.md#t-049)
- **预期产出 / 实际产出 / 验证证据**：预期产出：`tests/security/` 安全专项测试脚本与用例集、`docs/test/test-report.md` 新增安全测试 `RUN` 记录、`docs/test/evidence/M1/RUN-M1-003/` 安全测试脱敏证据；实际产出：未产生（待开发）；验证证据：未验证（步骤 4 计划阶段尚未执行；执行后归档至 `docs/test/evidence/M1/RUN-M1-003/` 并在所属阶段 STEP「验证与验收」回填实际证据链接）
- **阻塞 / 下一步**：前置 T-048 未完成前不启动（按计划串行） / 启动第一步：启动本机蜜罐服务并编写 SSRF 零到达测试脚本。
- **正式验收记录**：未提交（归属步骤 8 阶段整体验收；该阶段提交修订时在上方「阶段/切片验收记录」建立链接，此处不另填用户结论）

<a id="t-050-调度"></a>
### T-050 调度

- **拓扑 / 来源**：分离式 / PRD
- **影响位置**：前端/原型：所有修复涉及的前端模块与回归测试；服务端/API：所有修复涉及的后端模块与回归测试；模型/存储/数据：Bug 记录文档（按需）、`docs/test/test-report.md`、持久证据目录
- **依赖任务/契约**：前置任务：T-047、T-048、T-049（均须先完成并通过任务级验证）
- **顺序/并行条件**：步骤 8 串行收口任务（第 6 个）；全部测试执行完成后统一做缺陷闭环与整版回归，最后提交步骤 8 阶段验收。 项目 `multi_agent: false`，单 Agent 串行执行（任务编号顺序即推荐执行顺序），无并行派发。
- **阶段任务文档**：[STEP-8.md 中 T-050 章节](tasks/M1/STEP-8.md#t-050)
- **预期产出 / 实际产出 / 验证证据**：预期产出：`docs/test/test-report.md`（完整逐轮与最终汇总）、缺陷修复代码与新增回归测试、`docs/test/evidence/M1/` 下各 `RUN-*` 与 `M1-8-r1` 长期证据目录、`project-progress.md` 步骤 8 验收记录；实际产出：未产生（待开发）；验证证据：未验证（步骤 4 计划阶段尚未执行；执行后归档至 `docs/test/evidence/M1/M1-8-r1/` 并在所属阶段 STEP「验证与验收」回填实际证据链接）
- **阻塞 / 下一步**：前置 T-049 未完成前不启动 / 启动第一步：汇总各轮未过项并逐条核对 Bug 登记完整性。
- **正式验收记录**：未提交（归属步骤 8 阶段整体验收；该阶段提交修订时在上方「阶段/切片验收记录」建立链接，此处不另填用户结论）

<a id="t-051-调度"></a>
### T-051 调度

- **拓扑 / 来源**：分离式 / PRD
- **影响位置**：前端/原型：无代码功能变更（纯运行交付文档）；服务端/API：文档记录真实运行的 API 前缀与健康检查入口；模型/存储/数据：`docs/deploy/项目部署文档.md`
- **依赖任务/契约**：前置任务：T-050（均须先完成并通过任务级验证）
- **顺序/并行条件**：步骤 9 第 1 个任务，在步骤 8 验收通过后执行；先备好运行说明再按说明做真实运行验证与适用性核对。 项目 `multi_agent: false`，单 Agent 串行执行（任务编号顺序即推荐执行顺序），无并行派发。
- **阶段任务文档**：[STEP-9.md 中 T-051 章节](tasks/M1/STEP-9.md#t-051)
- **预期产出 / 实际产出 / 验证证据**：预期产出：`docs/deploy/项目部署文档.md`（正式自检校准定稿版）、`docs/test/evidence/M1/M1-9-r1/` 部署文档命令与键名自检报告；实际产出：`docs/deploy/项目部署文档.md` 预建初稿已在磁盘存在（2026-12-25 用户要求补建项目文档时先行创建，并于本轮进度巡检同步 5C/5D 验收后事实；`docs/test/evidence/M1/M1-9-r1/` 自检报告尚未产生，`T-051` 正式任务自检与定稿未执行）；验证证据：未验证（任务保持 `待开发`，验证表 3 行均未验证；执行后归档至 `docs/test/evidence/M1/M1-9-r1/` 并在所属阶段 STEP「验证与验收」回填实际证据链接）
- **阻塞 / 下一步**：前置步骤 8 验收通过未满足前不启动 / 启动第一步：读取实际包配置与 `.env.example` 并核对命令清单。
- **正式验收记录**：未提交（归属步骤 9 阶段整体验收；该阶段提交修订时在上方「阶段/切片验收记录」建立链接，此处不另填用户结论）

<a id="t-052-调度"></a>
### T-052 调度

- **拓扑 / 来源**：分离式 / PRD
- **影响位置**：前端/原型：本地运行交付页面（由 FastAPI `127.0.0.1:18080` 同源提供）；服务端/API：同源 `/api/v1/*` 与健康检查（固定端口 `18080`）；模型/存储/数据：`project-progress.md`（步骤 9 状态/确认/最终验收与快照）、`project-dev-plan.md`（M1 完结字段）、STEP 文件完结标记、`dev-info.md` 运行基线表
- **依赖任务/契约**：前置任务：T-051（均须先完成并通过任务级验证）
- **顺序/并行条件**：步骤 9 收口任务（第 2 个），在 T-051 完成后执行；内含两个顺序门控：先步骤 9 适用性确认，再最终交付验收，最后完结收尾。 项目 `multi_agent: false`，单 Agent 串行执行（任务编号顺序即推荐执行顺序），无并行派发。
- **阶段任务文档**：[STEP-9.md 中 T-052 章节](tasks/M1/STEP-9.md#t-052)
- **预期产出 / 实际产出 / 验证证据**：预期产出：`docs/deploy/项目部署文档.md`（经实操校准定稿）、`docs/test/evidence/M1/M1-9-r1/` 干净副本从零运行交付验证证据包、`docs/info/dev/dev-info.md`（运行版本基线更新）、`project-progress.md`（步骤 9 适用性确认/验收与最终交付记录、里程碑完结快照）、`project-dev-plan.md` 与相关 STEP 的完结标记（仅在最终交付验收通过后填写）；实际产出：未产生（待开发）；验证证据：未验证（步骤 4 计划阶段尚未执行；执行后归档至 `docs/test/evidence/M1/M1-9-r1/` 并在所属阶段 STEP「验证与验收」回填实际证据链接）
- **阻塞 / 下一步**：前置步骤 8 验收通过未满足前不启动 / 启动第一步：核对步骤 8 准入口径并向用户提交步骤 9 适用性核对说明。
- **正式验收记录**：未提交（归属步骤 9 阶段整体验收；该阶段提交修订时在上方「阶段/切片验收记录」建立链接，此处不另填用户结论）

---

## 模块索引

> 只记录模块到涉及任务与阶段任务文档的索引，不重复任务状态、负责人、优先级或阻塞信息（均以「任务池」为准；每个任务的精确章节链接见「任务总表」与各任务「调度」块）。表头使用「涉及任务」而非「任务ID」，避免单行多任务索引被官方调度链接规则误判为单任务分派表。

| 模块 | 涉及任务 | 阶段任务文档 |
|---|---|---|
| 工作台 UI 与设计基线 | T-001、T-002、T-003、T-004、T-020、T-021、T-028、T-029、T-032 | [STEP-5A](tasks/M1/STEP-5A.md)、[STEP-5B](tasks/M1/STEP-5B.md)、[STEP-5C](tasks/M1/STEP-5C.md) |
| 点选与三色标记交互 | T-003、T-004、T-006、T-018、T-030、T-031、T-032、T-043、T-049 | [STEP-5A](tasks/M1/STEP-5A.md)、[STEP-5B](tasks/M1/STEP-5B.md)、[STEP-5C](tasks/M1/STEP-5C.md)、[STEP-7](tasks/M1/STEP-7.md)、[STEP-8](tasks/M1/STEP-8.md) |
| 会话状态与请求 | T-004、T-005、T-006、T-017、T-018、T-019、T-021、T-040、T-041、T-044 | [STEP-5B](tasks/M1/STEP-5B.md)、[STEP-5C](tasks/M1/STEP-5C.md)、[STEP-6](tasks/M1/STEP-6.md)、[STEP-7](tasks/M1/STEP-7.md) |
| 后端契约与接口装配 | T-005、T-022、T-023、T-025、T-038、T-039、T-040、T-042、T-043 | [STEP-5B](tasks/M1/STEP-5B.md)、[STEP-5D](tasks/M1/STEP-5D.md)、[STEP-6](tasks/M1/STEP-6.md)、[STEP-7](tasks/M1/STEP-7.md) |
| 核心渲染与消毒 | T-006、T-014、T-016、T-020、T-049 | [STEP-5B](tasks/M1/STEP-5B.md)、[STEP-5C](tasks/M1/STEP-5C.md)、[STEP-8](tasks/M1/STEP-8.md) |
| 工程与工具链门控 | T-007、T-022、T-039、T-048、T-050、T-052 | [STEP-5C](tasks/M1/STEP-5C.md)、[STEP-5D](tasks/M1/STEP-5D.md)、[STEP-8](tasks/M1/STEP-8.md)、[STEP-9](tasks/M1/STEP-9.md) |
| 类型、常量与共享契约 | T-008 | [STEP-5C](tasks/M1/STEP-5C.md) |
| 核心转换流水线 | T-009、T-010、T-011、T-012、T-016、T-026、T-043、T-044、T-048 | [STEP-5C](tasks/M1/STEP-5C.md)、[STEP-5D](tasks/M1/STEP-5D.md)、[STEP-7](tasks/M1/STEP-7.md)、[STEP-8](tasks/M1/STEP-8.md) |
| Turndown 与正确性规则 | T-013、T-016 | [STEP-5C](tasks/M1/STEP-5C.md) |
| 导出与元数据 | T-015、T-027、T-029、T-042、T-043、T-044 | [STEP-5C](tasks/M1/STEP-5C.md)、[STEP-6](tasks/M1/STEP-6.md)、[STEP-7](tasks/M1/STEP-7.md) |
| 图片双模式 | T-015、T-019、T-041、T-042、T-043 | [STEP-5C](tasks/M1/STEP-5C.md)、[STEP-6](tasks/M1/STEP-6.md)、[STEP-7](tasks/M1/STEP-7.md) |
| 后端安全出站 | T-024、T-025、T-026、T-037、T-040、T-049 | [STEP-5D](tasks/M1/STEP-5D.md)、[STEP-6](tasks/M1/STEP-6.md)、[STEP-8](tasks/M1/STEP-8.md) |
| 后端文件与编码解析 | T-025、T-034、T-035、T-041 | [STEP-5D](tasks/M1/STEP-5D.md)、[STEP-6](tasks/M1/STEP-6.md) |
| 测试与基准资产 | T-026、T-032、T-045、T-046、T-047、T-048、T-049、T-050 | [STEP-5D](tasks/M1/STEP-5D.md)、[STEP-5C](tasks/M1/STEP-5C.md)、[STEP-8](tasks/M1/STEP-8.md) |
| 临时资源与图片下载 | T-033、T-036、T-037、T-038、T-042、T-044 | [STEP-5D](tasks/M1/STEP-5D.md)、[STEP-6](tasks/M1/STEP-6.md)、[STEP-7](tasks/M1/STEP-7.md) |
| 交付与运行文档 | T-051、T-052 | [STEP-9](tasks/M1/STEP-9.md) |


---

## 风险与阻塞

- **当前阶段门控**：步骤 1-2、3（`M1-3-r3` `v1.2`）、4、5A（`M1-5A-r3`）、5B（`M1-5B-r2`）、**5C（当前生效 [M1-5C-r2](#m1-5c-r2)，2026-12-25 22:06:50（UTC+8）用户明确原话「验收通过 M1-5C-r2，并提交推送」）与 5D（当前生效 [M1-5D-r2](#m1-5d-r2)）均已验收通过（`已完成 + 已通过`）**。步骤 6 的全部前置阶段验收门控（3/5C/5D）已全部满足，但按标准路径须用户明确启动授权后才进入步骤 6（从 `T-040` 起单 Agent 串行推进，未授权前保持 `待启动 + 未提交`）。Git 授权状态：用户同一指令授权的本地提交与推送 `origin/main` 已执行（本地 `HEAD` 与 `origin/main` 一致、工作区干净，精确哈希以 `git rev-parse HEAD` 实测为准）。
- **已确认生效的 4 项口径**：PRD 用例 7 URL 测试预期 `https://target-site.com/post/doc`（不改 PRD）、去噪标记/点选沙箱 `allow-same-origin`（无 `allow-scripts`）细化与 `sandbox=""` 预览去 `href`、`raw-full` 用例 1 分模式断言口径（不改 PRD），以及第 1 项中的 React 19/TS 5.9/Radix/Tailwind `4.3.5`（`tailwindcss` 在 `devDependencies`）/FastAPI 等栈选择均已生效继续遵循；第 1 项中 Vite `7.3.8` 版本号子项已由 `M1-3-r3` 正式修订为 `8.4.6`（已于 2026-12-25 17:38（UTC+8） 经用户「验收通过 M1-3-r3」验收通过生效，`M1-3-r2` 保留为历史已验收基线）。
- **验收基线可回取性**：`M1-3-r2` 提交时原始文件快照保存在 `docs/test/evidence/M1/M1-3-r2/submission-snapshot/`（不可变；更早期临时目录下的 `M1-3-r1` 快照已被清理不可回取，历史记录已如实披露），其验收生效后快照在同目录 `accepted-snapshot/`；`M1-4-r2`、`M1-5A-r1`～`r3`、`M1-5B-r1`～`r2` 等历史快照均位于 `docs/test/evidence/M1/` 持久目录；5C `M1-5C-r1` 的提交快照与验收生效快照分别位于 `docs/test/evidence/M1/M1-5C-r1/submission-snapshot/` 与 `accepted-snapshot/`（前者提交后零字节改动）（`git diff` 对这些已跟踪历史证据目录无修改）。本轮 `M1-3-r3` 新建独立不可变提交快照 `docs/test/evidence/M1/M1-3-r3/submission-snapshot/` 与 `manifest.json`（源文件、快照文件与 manifest 三方 SHA256 一致；验收通过后如需记录生效后状态，另建 `accepted-snapshot/` 而不覆盖 `submission-snapshot/`）。
- **版本管理与跨机可恢复边界**：
  - 本地 `main` 历史提交链含 `c9268d3` → `f895fc6` → `cd1573b` → `dc4dbd4` → `b0f3d4a` → `10917f33118265ca9d1aba691bf3a3f58ced8562`（`10917f3` 已于升级前推送 `origin/main`，升级前 `HEAD == origin/main`、`0/0`）。本轮升级改动经用户授权「验证通过后本地提交并推送」在全部验证与官方只读检查通过后执行本地 `commit` 与 `git push origin main`（非 force；提交精确哈希以 `git rev-parse HEAD` 实测为准，推送后 `HEAD == origin/main`、`0/0`）。该提交为当时（`M1-3-r3` 待验收期间）的工作区检查点；其后用户已于 2026-12-25 17:38（UTC+8） 明确给出「验收通过 M1-3-r3」使 `M1-3-r3` 正式生效，后续 5C 实现与本次验收落盘改动已由用户于 2026-12-25 17:39（UTC+8） 以原话「提交并推送」授权在本检查点提交并推送（精确哈希以 `git rev-parse HEAD` 实测为准）。
  - **本机 Node/pnpm 多版本环境风险（新实证）**：`D:\.nodejs\pnpm.exe` 独立二进制固定让脚本子进程使用 Node `v22.14.0`（缺 `createZstdDecompress` 导致 Vitest 崩溃），非交互 Shell 默认 `node` 也是 `v22.14.0`。运行前端测试/构建脚本须使用 Node 24 经 corepack 驱动 pnpm（完整命令见 `dev-info.md` 第 4、11 节）；Agent 工具 Shell 的 `CI=true` 使 `pnpm install` 默认冻结锁文件，有意改锁文件须显式 `--no-frozen-lockfile` 一次后复核 `--frozen-lockfile`。
  - **工具链既有告警与仅建议域观察**：Vite 8 构建仍提示入口 chunk >500 kB（Vite 7 基线同样存在，5 个动态分包不变，`vite.config.ts` 未改，首屏 gzip `258,753 B` 远低于 800 KB 预算）；浏览器冒烟探针的 `hasCheckbox` 字段在 Vite 7.3.8 基线与 Vite 8.4.6 下同为 false（Markdown 均输出普通列表文本而非 `[x]`，两者输出逐字节一致），属既有流水线输出行为、根因未在本轮定位，作为仅建议域线索记录，不擅自扩展改代码。
  - `docs/test/evidence/**/*.png` 按 `.gitignore` 不入库，仅本地磁盘存在（可由各 `verification/` 脚本复跑生成）；现行 `STEP-5A.md` 已将 PNG 引用改为代码路径并优先链接已入库的 JSON/MD 报告，干净克隆中如需核对截图须先复跑截图脚本。
  - `.artifacts/acceptance/M1-3-r2/` 为早期迁移前遗留的本地未跟踪目录（已被 `**/.artifacts/` 忽略），权威归档以 `docs/test/evidence/M1/M1-3-r2/` 为准，本轮未擅自删除。
  - 官方 `check_project_docs.py`（`general-1.72.0`）会递归加载被 Markdown 链接指向的快照内 `project-progress.md`/`STEP-*.md` 并视为活动分卷；故现行文档对快照内部进度副本改用代码路径与 `manifest.json` 引用，不通过篡改不可变快照来消除误报。
- **留待后续阶段完成的工作与未验证项**：
  - 基准标注集（≥12 固定合成样本 + ≥10 公开网页及核心元素人工标注清单，H-18）已在步骤 4 拆解为任务 `T-046`，留待步骤 8 在 `T-045` 测试计划与用例完成后固化（当前未执行）。
  - 冻结 PRD 全部 71 个 Given/When/Then 业务场景须在 5C/5D/6/7/8 对实际应用代码执行并达到 100% 通过（现有 spike、步骤 3 的 11 项回归与 5A 原型 76 项模拟断言只证明对应范围可行，不替代业务验收）。
  - 步骤 4 验证项执行进度分层：`T-007`（22 生产 + 14 开发）与 `T-022`（8 生产 + 4 开发）依赖锁文件初始化与审计门控、`T-024` 固定 IP/SNI 与 SSRF 防线单测均已完成并通过；全链路 50,000 节点/2MB P95 ≤2.5s、≥5 并发与北极星指标（归 `T-048`）、导出独立解析器回读与 71 场景整版执行（归 `T-047`）、外部 CSS 不可达与复杂行号/KaTeX 全场景（部分归 `T-032`/`T-047`）及步骤 8 专项安全测试（归 `T-049`）尚未执行。
  - `httpx._pool` 私有字段耦合已锁版本并约束升级回归；后端重启后无外部在线 URL 的内嵌图片需重新导入源文件恢复（界面提示，不产本地死链）。
  - **`Bug-001` 已闭环（随 `M1-5D-r2` 于 2026-12-25 21:47:52 经用户 L3 验收通过，详见 [bug-record.md](../debug/bug-record.md)）**：`W2M_HOST`/`W2M_PORT` 经标准入口 `python -m app` 真实驱动监听、CLI 优先且告警按最终生效地址触发已通过全部单测、真实子进程绑定测试、全量门控（198/198）与冒烟验证，阶段已验收通过。**常规运行须知（非缺陷）**：须使用标准入口 `python -m app` 启动后端以获得 `W2M_*` 监听读取与入口告警；直接裸跑原生 `uvicorn app.main:app` 且省略 `--host`/`--port` 时仍走 uvicorn 自身默认 `8000`。已在 `dev-info.md` v1.5、README 与部署文档统一说明。
- **PRD 产品风险继续适用**（PRD 7.3）：SPA/反爬静态抓取受限（空壳/截断警告 + 浏览器另存导入兜底）、合并单元格表格语法边界（架构已对复杂表保留 HTML `<table>` 并在界面说明）、图片防盗链部分失败保留在线 URL（H-10）、真实网页去噪长尾由三档模式与点选模式人工闭环兜底。

---

## 进度快照

### 2026-12-24 14:04 进度快照

**当前进度**：里程碑 M1 需求与技术方案基线确立，业务开发任务 0/43 完成（前置规划阶段完成）

**已完成**：
- 步骤 1-2 PRD v0.7 定稿冻结并验收通过（`M1-1-2-r7`，SHA256 `5d0668b3…0480`）
- 步骤 3 技术架构、API 契约 v1.1、开发环境基线与 `ADR-001`～`ADR-004` 经整改后验收通过（`M1-3-r2`），4 项推荐口径获用户确认

**进行中**：
- 无（步骤 3 已验收完成，等待用户指令进入步骤 4）

**下一步**：
- 用户明确授权后进入步骤 4（任务拆解与开发计划）

**风险与阻塞**：
- 无当前阶段门控阻塞；后续实施风险与未验证项（71 业务场景需在真实应用重跑、H-18 基准样本标注未建、全链路 P95 待实测）已在步骤 3 风险记录中登记

**关键决策/变更**：
- `ADR-001`～`ADR-004` 已接受；确认技术栈精确基线（`tailwindcss` 入 dev，22 生产 + 14 开发前端依赖）、用例 7 URL 标准解析预期、左栏沙箱矩阵细化与用例 1 `raw-full` 断言口径

**验证与验收状态**：
- 步骤 3 整改 11 项回归、真实 Chrome 沙箱隔离测试、依赖 0 漏洞审计、官方只读脚本与持久快照核对均通过（证据归档于 `docs/test/evidence/M1/M1-3-r2/`）；业务代码尚未编写

### 2026-12-24 18:09 进度快照

**当前进度**：步骤 4 原提交 `M1-4-r1` 经用户要求的独立检查复核发现 11 项实质问题，按「待验收提交失效」作废，进入选项 A 全量修订。

**已完成**：
- 完成只读复核（对照数据字典与架构，查明字段/枚举错配、开关/超时/安全头漏项、任务粒度与 URL 验证时点问题）；登记用户选项 A 授权（“全量修订并拆细超大任务，同时把 URL 真实链路验证前置”）。

**进行中**：
- 步骤 4 计划与任务池全量修订（52 个任务，单 Agent 串行）。

**下一步**：
- 修订完成后通过全部终检并提交 `M1-4-r2` 验收。

**风险与阻塞**：
- 步骤 4 待验收门控重新生效（`M1-4-r2` 未提交前不启动 5A）；`M1-4-r1` 历史记录与原快照保留可追溯。

**关键决策/变更**：
- 用户确认选项 A：拆细超大任务保持单卡单一可验证交付物，并利用「业务切片的真实链路验证」规则将 URL 切片早期真实链路验证前置（不合并 5C/5D 整阶段验收）。

**验证与验收状态**：
- `M1-4-r1` 快照哈希回读确认未被篡改；PRD 冻结哈希不变；尚未编写业务代码。

### 2026-12-24 18:24 进度快照

**当前进度**：步骤 4 复核修订版已提交验收（`M1-4-r2`）；里程碑 M1 任务池共 52 个拆细任务（全部 `待开发`，完成 0/52）。

**已完成**：
- 按选项 A 完成 11 项复核问题全部修复与任务拆细（43 → 52 个）；新增数据字典字段/枚举自动比对终检并全部通过；生成不可变持久快照 `docs/test/evidence/M1/M1-4-r2/submission-snapshot/`。

**进行中**：
- 无开发中业务任务（停在步骤 4 阶段验收门控）。

**下一步**：
- 等待用户审阅 `M1-4-r2` 验收摘要并明确给出验收结论与进入 5A 授权；通过后从 `T-001` 按编号顺序执行。

**风险与阻塞**：
- 当前唯一门控为 `M1-4-r2` 待用户验收（阶段 4 `待验收 + 待结论`），阻塞 5A 启动。

**关键决策/变更**：
- 采用 URL 切片最小闭环与 `T-026` 早期真实链路验证窗口（期间 5C/5D 均 `进行中 + 未提交`，不合并验收）；5C 先整阶段验收后再完成 5D 剩余并整阶段验收，均通过后才进正式步骤 6。

**验证与验收状态**：
- 文档终检、52 任务一致性检查、数据字典字段/枚举自动比对、官方只读脚本与快照三方哈希回读全部通过；业务功能、71 场景、性能与安全测试均未执行（规划阶段）。

### 2026-12-24 18:38 进度快照

**当前进度**：步骤 4 任务拆解与开发计划（`M1-4-r2`）经用户明确回复“验收通过”正式通过；里程碑 M1 前置规划阶段（1-2、3、4）全部完成，52 个开发/验证任务全部处于 `待开发`（0/52 完成）。

**已完成**：
- 步骤 1-2 PRD v0.7 定稿冻结验收、步骤 3 技术架构/契约 v1.1 验收、步骤 4 计划与任务拆解 `M1-4-r2` 验收通过（前次 `M1-4-r1` 失效记录与快照完整保留）。

**进行中**：
- 无开发中任务；按用户指令执行验收状态登记与本地 Git 提交整理（排除不需要提交的忽略文件）。

**下一步**：
- 本地 Git 提交完成后停在步骤 4 完成点；待用户明确指令（如“进入步骤 5A”）后从 `T-001` 开始 5A 原型设计。

**风险与阻塞**：
- 无阻塞；业务代码尚未编写，71 场景/性能/安全测试尚未执行（留待后续各阶段完成）。

**关键决策/变更**：
- 确认 52 个任务基线与 URL 早期真实链路验证窗口（`T-026`）；`.gitignore` 新增 `docs/test/evidence/**/*.log` 白名单使正式验收证据日志可入库。

**验证与验收状态**：
- 验收通过终检、通过快照三方哈希与官方只读脚本检查全部通过；冻结 PRD SHA256 未变。

### 2026-12-24 20:32 进度快照

**当前进度**：步骤 5A（前端原型设计）启动，任务 `T-001` 开发中、`T-002`/`T-003` 待开发；前置步骤 1-2、3、4 均已验收通过。

**已完成**：
- 步骤 4 计划与任务拆解基线（`M1-4-r2`）验收通过并完成本地 Git 提交 `0dbe0f5`（用户已确认）。

**进行中**：
- `T-001` 设计 Token、色彩对比度与基础组件样式原型。

**下一步**：
- 完成 `T-001` 并自验通过后依次推进 `T-002`、`T-003`，全阶段通过门控后提交 `M1-5A-r1` 验收。

**风险与阻塞**：
- 无阻塞；本次授权不含进入 5B、写生产代码或 Git 提交/push。

**关键决策/变更**：
- 原型采用原生 HTML/CSS/JS 代码原型落 `docs/prototype/`（遵循 `STEP-5A.md` 已验收路径），并以 `docs/prototype/index.md` 作为唯一权威设计入口满足 `6-frontend-rules.md` 入口要求；零外部 CDN。

**验证与验收状态**：
- 5A 业务验证尚未执行；后续用 Python 对比度脚本与 Chrome DevTools MCP `isolatedContext` 无痕隔离实测。

### 2026-12-24 20:52～23:51 阶段事件补记（原游离表格行归整）

> 以下 4 条原以无表头、隔空行表格行追加在 20:32 快照之后，2026-12-25 进度巡检在不改动各行文字内容的前提下归整为标准表格；对应修订的完整基线与结论见 M1-5A-r1/r2/r3 记录。

| 时间（UTC+8） | 事件 | 说明 | 关联 |
|---|---|---|---|
| 2026-12-24 20:52 | 步骤 5A 提交 `M1-5A-r1`（待验收） | [M1-5A-r1](#m1-5a-r1)（T-001～T-003 已完成，持久提交快照与 manifest 已生成） | [STEP-5A.md](tasks/M1/STEP-5A.md) |
| 2026-12-24 21:18 | 步骤 5A 修订重开（r1 未通过保留快照） | 用户视觉反馈与只读复核发现门控问题，T-001～T-003 退回开发中 | [STEP-5A.md](tasks/M1/STEP-5A.md) |
| 2026-12-24 21:49 | 步骤 5A 第二轮提交 `M1-5A-r2`（待验收） | [M1-5A-r2](#m1-5a-r2)（重做布局与 UI 并闭环复核问题，T-001～T-003 完成，持久快照已生成） | [STEP-5A.md](tasks/M1/STEP-5A.md) |
| 2026-12-24 23:51 | 步骤 5A 第三轮提交 `M1-5A-r3`（待验收） | [M1-5A-r3](#m1-5a-r3)（技术图纸/仪器面板方向美化，76/76 两轮连续通过、22/22 对比度、16 项零溢出，持久快照已生成；r2 待验收提交按约定被取代） | [STEP-5A.md](tasks/M1/STEP-5A.md) |
> 注：原误置于本 4 列事件表内的 `2026-12-25 10:24` 用户授权记录（5 列，含 `类型=基线`）已于 2026-12-25 进度巡检按原文归位至上方「用户确认记录」表；该时点事件事实亦已完整记录于下方「2026-12-25 10:24 进度快照」。

### 2026-12-25 00:14 进度快照

**当前进度**：里程碑 M1 共 11 个阶段中 4 个已完成且验收通过（步骤 1-2、3、4、5A），当前停在步骤 5A 完成点；任务池 52 个任务中 `T-001`～`T-003` 共 3 个 `已完成`（3/52），其余 49 个均为 `待开发`（0 个开发中/已搁置/已取消）。下一阶段为步骤 5B（`T-004`～`T-006`），未获启动授权。

**已完成**：
- 既有阶段验收基线：步骤 1-2 PRD v0.7（`M1-1-2-r7`）、步骤 3 技术架构与契约 v1.1（`M1-3-r2`）、步骤 4 任务拆解 52 任务（`M1-4-r2`）、步骤 5A 原型 `M1-5A-r3`（2026-12-24 23:55 用户 L3 视觉验收通过；`r1` 未通过、`r2` 被取代历史与快照保留）。
- 5A 本地 Git 基线：原型与文本证据由 `c9268d3` 入库，验收登记与 `accepted-snapshot`（19 文件）由 `f895fc6` 归档（本地 HEAD，`origin/main` 停留在 `c9268d3`）。
- 2026-12-25 进度巡检与文档对齐（13 个现行 Markdown 文件）：同步 5A 任务调度「阻塞 / 下一步」与「正式验收记录」（链接 `M1-5A-r3`）、T-004/T-005 门控描述；修复「用户确认记录」3 行缺列（补回 `类型` 列并保持 5 列模板）、「模块索引」表头误触发单任务锚点规则问题与尾部 4 行游离表格；`STEP-5A` 回填 L3 验收通过并改链已入库的 r3 机器可读报告（未入库 PNG 改为代码路径）；`dev-info.md` 升 `v1.2` 同步检出/端口/原型与 Skill 接续事实；清理 5 处已被后续验收推翻的过期状态短语（`project-rules.md`、`tech-stack-selection.md`、`tech-arch.md`）。

**进行中**：
- 无开发中业务任务。本轮进度巡检文档更新已完成并通过只读终检，改动处于未提交工作区状态（未执行 `git add`/`git commit`/`git push`）。

**下一步**：
- 用户明确授权进入步骤 5B 后，从 `T-004`（12 类状态矩阵、异常恢复与点选原子交互细化）启动，随后串行 `T-005`、`T-006` 并提交 5B 整阶段验收。
- 用户如需提交本轮巡检文档或推送本地提交（`f895fc6` 等），可另行下达明确 Git 指令；未授权前保持不动。

**风险与阻塞**：
- 唯一当前阶段门控为「进入 5B 的用户授权」（无技术阻塞）；未授权前不得启动 `T-004`、写 `web/` 生产代码或初始化包清单、执行 Git 提交或推送。
- 本地 `main`（`f895fc6`）领先 `origin/main`（`c9268d3`）1 个提交尚未推送，远端与跨机回取需注意；`docs/test/evidence/**/*.png` 截图按 `.gitignore` 不入库，干净克隆须复跑 `verification/` 脚本生成。
- 5A 原型为模拟数据演示（未接真实后端抓取与 Turndown、导出模拟不写盘）；12 类状态字段级契约与 `zod` 细化、71 业务场景实测、H-18 基准资产（`T-046`）与全链路性能/安全验证均尚未执行。

**关键决策/变更**：
- Skill 版本原位接续：`fullstack-general` 由项目基线 `general-1.71.8`（中间经 `general-1.71.9`）升级至本机实际安装 `general-1.72.0`；按官方 `CHANGELOG` 与 `23-skill-migration.md` 确认沿用原目录/分卷/任务编号/证据格式、无需批量迁移，保留创建时与历史验收基线版本记录，仅更新 `dev-info.md`「Skill 使用记录」并适配现行文档的 1.71.9/1.72.0 校验口径。
- 本轮无需求、范围、优先级、共享契约或阶段验收结论变更，未新建 CHG、Bug、AT/UT/TODO；不可变快照目录（`submission-snapshot/`、`accepted-snapshot/`）与 `docs/test/evidence/` 下历史证据文件零改动（`git diff` 为空），早期遗留的未跟踪目录 `.artifacts/acceptance/M1-3-r2/` 未擅自删除。

**验证与验收状态**：
- 官方只读脚本实跑全部 **exit 0**：`check_project_docs.py --root . --strict`（`0 个错误，0 个警告；校验通过`）；`check_project_docs.py --root . --strict --verify-snapshots`（`0 个错误，0 个警告`，自动配对核验 5 项 `M1-5A-r3` 不可变快照 SHA-256 全部一致）；`check_project_info.py --root . docs/info/dev/dev-info.md`（0 错误）与 `check_local_secrets.py --root .`。
- 手工与自写独立核验通过：9 份主快照 `manifest.json` 共 **165/165** 个文件 SHA256 全部匹配，8 份内嵌镜像 `manifest.json` 均与所属原版清单逐字节一致并按原快照根目录 100% 匹配；冻结 PRD SHA256 仍为 `5d0668b3…0480`，`docs/prototype/` 6 个交付文件当前 SHA256 与 `M1-5A-r3` 记录逐项一致；13 份修改文档表格列数 0 错位、本地 Markdown 链接 0 缺失且目标文件 100% 为 Git 已追踪文件（干净克隆无本地断链）、52 个任务总表/调度块/正式验收引用一致。

### 2026-12-25 01:05 进度快照

**当前进度**：里程碑 M1 共 11 个阶段中 4 个已验收通过（步骤 1-2、3、4、5A），步骤 5B 已提交整阶段验收（`M1-5B-r1`，`待验收 + 待结论`）；任务池 52 个任务中 `T-001`～`T-006` 共 **6/52 已完成**，其余 `T-007`～`T-052` 共 **46 个待开发**（0 个开发中）。

**已完成**：
- 步骤 5B 三个任务全部完成并通过任务级验证：`T-004`（12 状态矩阵、点选 `pendingPointDraft` 原子交互、`design-spec.md` 第 7 章）、`T-005`（`api-contract.md` v1.2 第 6 节提交候选，1～5 节与 166 行数据字典零改动，35/9/12/5 映射零差集）、`T-006`（`design-spec.md` 第 8 章模型归属/`PrefsSchema` 28 白黑名单/沙箱/srcdoc/点选/编辑器接口冻结与 `index.md` 同步）。
- 持久提交快照 `docs/test/evidence/M1/M1-5B-r1/submission-snapshot/` 与 `manifest.json` 已生成，定稿验证报告以 5 项 `SHA-256=` 配对锚定并纳入官方自动核验。

**进行中**：
- 无开发中业务任务；步骤 5B 停在 `待验收 + 待结论` 阶段门控，等待用户验收。

**下一步**：
- 用户审阅 [M1-5B-r1](#m1-5b-r1)（双击 `docs/prototype/index.html` 用右下角「5B 状态预览」或 `#state=<key>` 试用）并给出验收结论。
- 若用户验收通过且明确授权进入下一阶段，再按既定 URL 切片最小闭环计划启动（届时从 `T-007` 起）；若用户提出修改，按「待验收提交失效」转回 `进行中 + 未提交` 新建 `M1-5B-r2`。

**风险与阻塞**：
- 当前唯一门控为 `M1-5B-r1` 待用户验收（无技术阻塞）；5B 验收通过前严禁进入 5C、写 `web/` 生产代码、初始化包清单或执行未授权 Git 提交/推送。
- 5B 改动固定在工作区与持久提交快照中，本地 Git HEAD 仍为 `cd1573b`（未提交、未推送）；PNG 截图按 `.gitignore` 不入库但已由脚本与报告覆盖可复现。

**关键决策/变更**：
- `api-contract.md` 采用非破坏追加：第 1～5 节与 166 行数据字典保持 v1.1 已验收原文零改动，第 6 节为 v1.2 提交候选、用户验收通过后正式生效；上游散文/图示不一致以新增勘误说明统一口径而不改冻结行。
- 版式保护 5A 84px 预算：5B 状态切换器用右下角浮动面板（5C 不交付），下载进度用浮动任务胶囊，≥2 条警告用按 code 去重的紧凑汇总条。

**验证与验收状态**：
- L1/L2 必验 7/7 通过：12/12 状态与 208/208 断言、原生 CDP 键盘与 MCP 真实 `press_key` 交叉验证、4 视口零横向溢出与 1440 全 12 态工具条 84px、5A 回归 76/76、契约与模型/白名单全部核对通过；浏览器 console 0 error/0 warning/0 未捕获异常。
- L3 业务体验与契约接受未代签，明确留给用户；业务代码（`web/`、`server/`）尚未编写，71 个 PRD 业务场景与性能/安全测试未执行。

### 2026-12-25 10:10 进度快照

**当前进度**：里程碑 M1 共 11 个阶段中 4 个已验收通过（步骤 1-2、3、4、5A），步骤 5B 复核修订版已重新提交整阶段验收（`M1-5B-r2`，`待验收 + 待结论`）；任务池 52 个任务中 `T-001`～`T-006` 共 **6/52 已完成**，其余 `T-007`～`T-052` 共 **46 个待开发**（0 个开发中）。

**已完成**：
- `M1-5B-r1` 待验收只读复核发现的 R-1～R-6 全部修复闭环：警告清理按新输入与同输入重算两条规则在原型落地、下载进度胶囊回到图片模式控件旁且无阴影并恢复 `导出离线包 .zip`、契约 `UiWarningView` 补 `recoveryActions` 与封闭 11 键 `UiRecoveryAction`、6.2.3 补 3 个 details 键、6.1.3 补 `hasUserInfo` 可运行实现、工具记录与文稿笔误全部更正。
- 新证据目录 `docs/test/evidence/M1/M1-5B-r2/` 全部验证跑通：12/12 状态与 228/228 布尔断言、MCP 隔离上下文真实 `press_key` 4 组、5A 76/76 回归、多视口与本地内联胶囊高度预算、契约 11 键与 details 键集合覆盖、模型与白黑名单核对，官方 `--strict` 0 错 0 警。
- 独立持久提交快照 `docs/test/evidence/M1/M1-5B-r2/submission-snapshot/` 与 `manifest.json` 已生成（23 文件源/快照/manifest 三方一致），定稿验证报告以 5 项 `SHA-256=` 配对锚定，历史 `M1-5B-r1` 快照与原报告零改动、原配对继续有效。

**进行中**：
- 无开发中业务任务；步骤 5B 停在 `待验收 + 待结论` 阶段门控，等待用户审阅 `M1-5B-r2` 并给出验收结论。

**下一步**：
- 用户审阅 [M1-5B-r2](#m1-5b-r2)（双击 `docs/prototype/index.html`，试用本地下载控件旁进度胶囊、`04 业务错误` 后新输入恢复、`10 智能回退去噪` 切全文去噪等）并给出验收结论。
- 若用户提出修改，按「待验收提交失效」保留 r2 快照与记录并新建 `M1-5B-r3`；只有验收通过且用户另行明确授权后才启动 5C/5D 任务。

**风险与阻塞**：
- 当前唯一门控为 `M1-5B-r2` 待用户验收（无技术阻塞）；5B 验收通过前严禁进入 5C、写 `web/` 生产代码、初始化包清单、安装依赖或执行未授权 Git 提交/推送。
- 本地 Git HEAD 保持 `cd1573b` 未提交未推送；PNG 截图按 `.gitignore` 不入库但可由持久 `verification/` 脚本复现。

**关键决策/变更**：
- 采用 PRD 原文优先于「本地态也强制 84px 单行」的自加约束：在线态工具条保持 84px 单行，本地内联进度胶囊显示时允许工具条自然两行（实测 149px），同时守住零横向溢出与左栏 iframe ≥60px（实测 188～274px）。
- `UiWarningView` 中质量动作 `action` 与接口恢复动作 `recoveryActions` 互斥承载，恢复动作 key 收敛为封闭 11 值 `UiRecoveryAction.key`，原型 DOM 用 `data-action`/`data-recovery-action`/`data-ui-action` 三分隔离。

**验证与验收状态**：
- L1/L2 必验 7/7 通过：12/12 状态与 228/228 断言、原生 CDP 键盘与 MCP 真实 `press_key` 交叉验证、多视口零溢出与 iframe ≥60px、5A 回归 76/76、契约与模型核对全过；浏览器 console 0 error/0 warning/0 未捕获异常；官方只读 strict / `--verify-snapshots` / info / secrets 检查在快照后实跑核验。
- L3 业务体验与契约接受未代签，明确留给用户；`web/` 与 `server/` 生产代码尚未编写，71 个 PRD 业务场景与性能/安全测试未执行。

### 2026-12-25 10:18 进度快照

**当前进度**：里程碑 M1 共 11 个阶段中 **5 个已验收通过**（步骤 1-2、3、4、5A、5B）；步骤 5B 由 `M1-5B-r2` 于 2026-12-25 10:18 经用户原话「验收通过 5B」通过（`已完成 + 已通过`）。任务池 52 个任务中 `T-001`～`T-006` 共 **6/52 已完成**，其余 `T-007`～`T-052` 共 **46 个待开发**（0 个开发中）；5C、5D 均为 `待启动 + 未提交`。

**已完成**：
- 步骤 5B 全部范围与 R-1～R-6 复核修订正式验收生效：共享契约 `api-contract.md` v1.2 第 6 节（`UiRecoveryAction` 11 键、`UiWarningView` 与生命周期、`details` 白名单等）、`design-spec.md` 第 7～8 章及 2.2 等口径、原型 12 状态交互与控件旁下载进度正式成为后续实现基线。
- 验收结论登记于 [M1-5B-r2](#m1-5b-r2)；提交时不可变快照 `M1-5B-r2/submission-snapshot/` 与 5 个验证报告原字节未动（`SHA-256=` 配对继续全部有效），验收通过时生效快照已归档至 `docs/test/evidence/M1/M1-5B-r2/accepted-snapshot/` 并逐文件核验一致。

**进行中**：
- 无开发中任务、无待验收阶段；停在步骤 5B 完成门控。

**下一步**：
- 等待用户明确授权进入下一阶段（按既定分离式 URL 切片最小闭环计划，实现窗口从 `T-007` 前端子项目初始化开始，并按既定计划串行推进 5C/5D 任务）。
- 用户如需先将本轮 5B 验收通过与生效基线改动提交到本地 Git，须另行给出明确的 Git 提交授权。

**风险与阻塞**：
- 当前唯一门控为「进入实现阶段的明确用户授权」（无技术阻塞）；未授权前严禁进入 5C/5D、写 `web/`/`server/` 生产代码、初始化包清单、安装依赖或执行 Git 写操作。
- 本地 Git `HEAD` 仍为 `cd1573b`（工作区包含 5B 全部未提交改动，已同时固定于 `submission-snapshot/` 与 `accepted-snapshot/` 持久快照）。

**关键决策/变更**：
- 用户确认 `M1-5B-r2` 为正式生效设计基线（承接 `M1-5A-r3`），`api-contract.md` 正式版本为 `v1.2`（第 1～5 节与 166 行数据字典承 v1.1 原文零改动，第 6 节新增生效）；实现阶段不得再改已冻结字段语义，若需修改按「回退失效」流程处理。

**验证与验收状态**：
- 5B L1/L2 客观项 7/7 通过（12/12 状态、228/228 断言、MCP 与 CDP 键盘交叉验证、5A 76/76 回归、多视口与本地内联预算、契约与模型核对）；用户 L3 已于 2026-12-25 10:18 明确给出「已通过」结论，验收闭环完成。
- 官方只读检查脚本（`check_project_docs.py --strict` 与 `--verify-snapshots`、`check_project_info.py`、`check_local_secrets.py`）在验收登记后实跑核验；`web/`、`server/` 仍无生产代码。

### 2026-12-25 10:24 进度快照

**当前进度**：里程碑 M1 11 个阶段中 5 个已验收通过（1-2、3、4、5A、5B）；5B 已本地提交 Git（`dc4dbd4`）。已按用户授权进入 **URL 切片开发期实现窗口**：5C 与 5D 均为 `进行中 + 未提交`；`T-007` 为 `开发中`，其余 45 个后续任务为 `待开发`（已完成 `T-001`～`T-006` 共 6 个）。

**已完成**：
- 5B（`M1-5B-r2`）验收通过并正式生效（契约 v1.2 第 6 节、设计规格第 7～8 章与原型设计基线）。
- 本地 Git 提交 `dc4dbd4a4d67e02c4e9f2271e6aac4601effc2ba`（132 个文本/证据文件，PNG 按规则未入库），未执行 `git push`。
- 完成实现阶段准入核对：PRD/架构/契约 v1.2/5B 设计与任务卡齐备，Node `v24.22.3` 与 pnpm `12.23.0` 符合基线，端口 5180/18080 无监听冲突，`web/` 与 `server/` 目录为空待初始化。

**进行中**：
- `T-007`（前端子项目初始化、精确依赖锁文件与供应链/静态边界门控）。

**下一步**：
- 执行 `T-007` 实施步骤并回填 `STEP-5C.md` 与 `project-progress.md`；随后在本授权开发窗口内按序串行推进 `T-008`～`T-021` → `T-022`～`T-025` → `T-026`。

**风险与阻塞**：
- 无当前阻塞；若 npmjs 官方源网络波动导致元数据/audit 拉取失败，按任务卡保持官方 registry 有限重试且不关闭 `minimumReleaseAge: 1440` 冷静期。
- 授权边界硬约束：开发窗口内 5C/5D 不提交整阶段验收；后续 Git 提交与 push 均需另行授权。

**关键决策/变更**：
- 严格遵循 `project-dev-plan.md` 编排：URL 切片开发窗口跨越 5C 与 5D 部分任务（编号连续 `T-007`～`T-026`），5C/5D 整阶段验收顺序与门控不变。

**验证与验收状态**：
- 5B 已正式验收通过；5C/5D 处于开发窗口实施中，尚未做任何阶段级用户验收。

### 2026-12-25 12:57 进度快照

**当前进度**：里程碑 M1 共 11 个阶段中 5 个已验收通过（步骤 1-2、3、4、5A、5B）；URL 切片开发窗口 `T-007`～`T-026` 已全部完成并停在授权窗口终点。任务池 52 个任务中 `T-001`～`T-026` 共 **26/52 已完成（50%）**，其余 `T-027`～`T-052` 共 **26 个 `待开发`**（0 个开发中/已搁置/已取消）；其中 5C 完成 15/21、5D 完成 5/12，5C 与 5D 阶段验收均为 `进行中 + 未提交`。

**已完成**：
- 窗口全部任务与早期真实链路验证：`T-007`～`T-021`（前端工程底座、全字段类型与 zod、流水线 Step 0–8、Turndown 自定义规则、render/metadata/images/engine、API 协议层 http/mock 适配、reducer/prefs/controller、CodeMirror 懒加载基础对比面板、URL 最小工作台壳）、`T-022`～`T-025`（后端工程与 8+4 精确依赖审计、`Settings`/DTO/脱敏日志、SSRF 固定 IP 出站与编码嗅探、`/api/v1/health` 与 `/api/v1/fetch`）、`T-026`（无痕隔离 Chrome 真实链路断言 20/20 通过，公开页对照与内网拦截/错误保留/取消/离线粘贴降级实测通过）。
- Git 入库与远端同步：5B 基线 `dc4dbd4` 与窗口成果 `b0f3d4a`（2026-12-25 12:51:14 提交）均已推送至 `origin/main`（reflog `2026-12-25 12:52:22 +0800 update by push`），本次巡检前本地 `HEAD` 与 `origin/main` 一致（领先/落后 `0/0`）。

**进行中**：
- 无正在开发的业务任务（`T-007`～`T-026` 均为 `已完成`，`T-027`～`T-052` 均为 `待开发`）。前后端开发服务进程仍在运行（`127.0.0.1:5180` Vite dev 与 `127.0.0.1:18080` uvicorn `--reload`），用户可直接访问 `http://127.0.0.1:5180` 试用 URL 最小工作台壳。

**下一步**：
- 等待用户决定是否授权继续 5C 剩余 `T-027`～`T-032`（全部完成后提交 5C 整阶段验收 `M1-5C-r1`；5C 通过后再做 5D 剩余 `T-033`～`T-039` 与 5D 整阶段验收）。
- 本次进度巡检修正的文档改动位于工作区未提交状态，是否执行 Git `commit`/`push` 待用户明确授权。

**风险与阻塞**：
- 当前唯一推进门控为授权窗口终点的用户决定（无技术阻塞）；不得把窗口成果的 Git 提交/推送或 `T-026` 开发期检查点误当作 5C/5D 阶段验收通过。
- `18080` 当前为 `T-025` 最小后端装配（仅挂载 `/api/v1/health` 与 `/api/v1/fetch`，非 `/api` 根路径 `/` 返回统一 JSON 404 `NOT_FOUND`），SPA 同源托管须待 `T-038` 实现；`docs/test/evidence/**/*.png` 截图按 `.gitignore` 不入库，干净克隆须复跑验证脚本生成。

**关键决策/变更**（本次巡检仅修正文档与实况偏差，无需求/范围/契约/验收结论变更）：
- 修正进度首页与 `dev-info.md` 中「未 push、`origin/main` 仍为 `c9268d3`、本地领先 2/3 个提交」的过期表述为实测已同步 `b0f3d4a`（`12:52:22` 推送动作有 git reflog 客观实证，文档此前未记录推送指令原话，已在「用户确认记录」如实注明依据而不虚构引文）。
- 修正 `dev-info.md` 中「`web/`、`server/` 仍为空目录」「锁文件未初始化」「5B 待授权」「无监听服务进程」「`main.py` 已托管 `web/dist` / 健康接口待实现」等过期或不实描述，补登 `W2M_IMAGE_CONCURRENCY` 环境变量并区分当前已存在模块与 `T-027`～`T-039` 待建模块。
- 将误置于「2026-12-24 20:52～23:51 阶段事件补记」4 列表中的 5 列授权记录（`2026-12-25 10:24`）归位至「用户确认记录」并补记 `12:51`～`12:52` 提交/推送事实；同步 `STEP-5C`/`STEP-5D` 文末「阶段完成结果」由「本阶段尚未启动实施」改为阶段进行中实际产出与未验收说明（不新建验收提交）；清理原型入口 `docs/prototype/index.md` 的 `5B 候选` 与「右下角下载浮动任务胶囊」残留。

**验证与验收状态**：
- 官方只读脚本与快照哈希：修正后复跑 `check_project_docs.py --strict` 与 `--strict --verify-snapshots` 均 **exit 0（0 错误 0 警告，`--verify-snapshots` 匹配 15 项）**，`check_project_info.py` 与 `check_local_secrets.py` 均 exit 0；12 份主 `manifest.json` 共 **234/234** 个文件 SHA256 匹配、8 份内嵌镜像 manifest 逐字节一致；8 份修改文档按 CommonMark 代码跨度规则扫描表格列数、链接与锚点 **0 错误**（顺带修复了 `STEP-5C.md` `T-013` 既有验证结果中未转义竖线 `首格仍带 | 前缀` 导致表格多拆一列的格式问题，改为 `\|`，仅修格式不改验证结论）；`git diff --check` exit 0。
- 巡检现场复跑当前代码门控（2026-12-25 12:56）：前端 `tsc --noEmit`、`eslint .`、`vitest run`（18 文件 **147/147** 通过）全部 exit 0；后端 `ruff check .`、`mypy app`（strict，25 个源文件）、`pytest -q -W error::DeprecationWarning`（**113 passed**）全部 exit 0；`GET http://127.0.0.1:18080/api/v1/health` 返回 `200 {"status":"ok","version":"0.1.0","apiVersion":"v1"}`，`GET http://127.0.0.1:5180/` 返回 `200` HTML。
- 5C/5D 未提交阶段验收，L3 业务验收未代签；冻结 PRD v0.7 与已验收契约/设计基线未改动；71 个 PRD 业务场景整版测试、H-18 基准集与全链路性能/专项安全测试仍未执行。

### 2026-12-25 13:44 进度快照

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
- 本机 `D:\.nodejs\pnpm.exe` 绑定 Node `22.14.0` 的调用陷阱已在 `dev-info.md` 第 4/11 节写明规避命令；`hasCheckbox` 探针差异为基线相同既有行为（仅建议域待后续核查）；>500 kB chunk 警告为基线既有现象。

**关键决策/变更**：
- 用户明确采纳「Vite 8 组合（TS 5.9.3 保持）」「包含 engines 下限收紧（`>=22.22.2`）」「验证通过后本地提交并推送」，并确认轻量回退编排（仅步骤 3 提交 `M1-3-r3` 待验收、`T-007` 重验，4/5A/5B 保留已通过并记录依据，5C/5D 保持进行中+未提交）；建立 `CHG-20261225-01` 与 `ADR-005`，按只增不改原则保留 `M1-3-r2` 全部历史验收记录与快照。

**验证与验收状态**：
- 官方只读脚本检查、不可变历史快照零改动核对、PRD 哈希核对与 `--verify-snapshots` 自动哈希配对均在提交前独立执行通过（结果记录于当轮交付汇报与 `docs/test/evidence/M1/M1-3-r3/` 终检输出）；L3 结论保持 `待结论`，未代签。

### 2026-12-25 13:56 进度快照

**当前进度**：里程碑 M1 进度与验收状态较上一快照无变化（步骤 1-2、4、5A、5B 已验收通过；步骤 3 `M1-3-r3` 保持 `待验收 + 待结论`，已验收历史基线 `M1-3-r2` 不变；任务池仍 `26/52` 完成，`T-027` 仍 `待开发`；5C/5D 保持 `进行中 + 未提交`）。本轮仅按用户明确要求补建仓库根指引与辅助说明文档。

**已完成**：
- 新建根 [README.md](../../README.md)：项目简介与北极星、当前可用边界（URL 最小壳可试用，文件/图片/导出/点选与 SPA 同源托管未实现）、精确环境与技术栈、`5180`/`18080` 启动与 Node 24 corepack pnpm 命令、测试/构建/审计命令、目录说明、文档职责到路径映射表、`fullstack-general` 与 Skill 版本声明（含创建基线 `general-1.71.8` 与执行版本记录位置 `dev-info.md`「Skill 使用记录」）以及安全红线。
- 新建 `docs/deploy/项目部署文档.md`（本地运行与目标本地交付指引，六类必备信息，无 Docker、发布台账为空）、`docs/test/README.md`（现有测试资产、命令与持久证据导航）、`docs/plan/todo.md`（按 `todo-template.md` 登记 `TODO-001`～`TODO-003` 三条真实候选观察，状态 `待评估`）；在本页「待办与下一步总览」「用户确认记录」同步视图行，未复制任务状态。

**进行中**：
- 无正在编码的业务任务；`M1-3-r3` 继续等待用户 L3 验收结论（本轮文档补建不影响其提交的功能、契约、精确版本或验证证据结论，故不触发「待验收提交失效」）。

**下一步**：
- 用户决定：① 对 `M1-3-r3` 给出 L3 结论；② 是否授权将本轮新增的 README 与辅助文档执行 Git `commit`/`push`（本轮未授权，当前保留在工作区未提交状态）；③ 是否采纳 `todo.md` 中候选观察（未采纳前不执行）。

**风险与阻塞**：
- 无新增技术阻塞；正式步骤 8 测试文档（`test-plan.md`/`test-cases.md`/`test-report.md`）与 `server/.env.example` 按规则与已验收任务卡分别归 `T-045`/`T-047` 和 `T-039` 创建，提前预建会违反门控或越权，故本轮明确未建并在 `README.md` 说明原因。

**关键决策/变更**：
- 遵循「按需创建、未发生的事件不建空记录、三份待办分工」规则：只写有事实依据的文档，不建空 `bug-record`/`agent-todo`/`user-todo` 模板，不虚构 `user-todo` 条目；项目自身 `LICENSE` 属用户决策（暂未创建，第三方依赖许可证已核为宽松许可）。

**验证与验收状态**：
- 官方只读脚本与链接/表格/哈希终检已执行（结果见本轮回复）；`M1-3-r3` 提交记录与提交快照材料哈希未受本轮影响，`--verify-snapshots` 配对继续全部通过。

### 2026-12-25 14:06 进度快照

**当前进度**：阶段与任务验收状态无变化（步骤 3 `M1-3-r3` 仍为 `待验收 + 待结论`；任务池仍 `26/52` 完成，5C/5D 为 `进行中 + 未提交`）。本轮仅按用户反馈将根 `README.md` 从「开发者/Agent 向入口手册」重写为**面向其他最终用户的使用说明书**。

**已完成**：
- 重写根 `README.md`：包含一句话定位与北极星、核心亮点、面向用户的「当前已可直接使用 vs 开发中/尚未开放」对照表（如实提示图片「本地下载」后端接口未上线、导出按钮未接入但可在右栏复制 Markdown、网页文件上传占位、需前后端两个进程等真实边界）、通用环境安装（无本机盘符路径）与标准 `pnpm`/`uv` 启动命令、按真实界面文案编写的使用指南（URL 解析并转换/取消、编码选择、单次内网授权、粘贴 HTML 基准地址、内置示例、三档选择、左右对比与漏斗、右栏手改/重置/渲染预览/复制保存）、6 条用户 FAQ、隐私安全说明与精简技术栈。
- 仅在最末「开发与贡献文档」保留简短开发文档链接与一行 `fullstack-general` 流程与进度/版本入口声明（满足根可发现入口要求，不干扰普通用户阅读）；本页「用户确认记录」补登用户原话反馈。

**进行中**：
- 无业务编码任务；`M1-3-r3` 等待用户 L3 结论；本轮文档改动继续保留在工作区未提交 Git（未获本轮 Git 写授权）。

**下一步**：
- 待用户确认新 README 风格与定位是否满意，并决定是否授权将本轮全部文档改动（4 个新增文档 + `project-progress.md`）执行 Git 提交推送。
- **环境事实变化（用户侧本机变更）**：本轮实测发现本机 nvm 环境已更新（`node`/`pnpm` 路径切换至新 nvm 目录，Node 版本 `v24.24.0`、`pnpm` `12.23.0` 且 `pnpm exec node -v` 已为 `v24.24.0`），原 `D:\nvm\v24.22.3` 路径已不存在；原先运行的 `5180` 前端与 `18080` 后端进程当前**均已停止监听**。本轮未获重启服务授权，未擅自启动；后续重启或同步 `dev-info.md` 环境记录须按用户指令执行。

**风险与阻塞**：
- 无新增门控阻塞；`dev-info.md` 中记录的旧 Node 路径与运行进程 PID 属于变更前历史时点快照（且该文件为 `M1-3-r3` 已快照材料），本轮未改以免破坏快照材料哈希，后续经授权再统一刷新环境事实。

**关键决策/变更**：
- README 定位按用户原话确定为「给其他最终用户看」，内部开发流程、Agent 规则与本机私有路径不写入用户正文。

**验证与验收状态**：
- 已复跑官方只读检查与 README 链接/表格检查（结果见本轮回复）；`M1-3-r3` 快照材料与 `待验收 + 待结论` 状态保持不变，未代签、未执行 Git 提交推送。

### 2026-12-25 提交推送事件快照

**事件**：用户明确给出指令「提交推送文档」，授权将本轮补建与改写的全部文档改动提交并推送至 `origin/main`。已在提交前将本授权登记于上方「用户确认记录」并复跑官方 4 项只读检查通过后，显式暂存 5 个文档文件（`README.md`、`docs/deploy/项目部署文档.md`、`docs/test/README.md`、`docs/plan/todo.md`、`docs/plan/project-progress.md`）执行 `git commit` 与 `git push origin main`（非 force）。提交精确哈希以 `git rev-parse HEAD` 实测为准；推送后本地 `HEAD` 与 `origin/main` 一致、领先/落后 `0/0`、工作区干净。

**边界与状态不变项**：本次提交属文档入库检查点，非任何阶段的 L3 验收通过记录——步骤 3 `M1-3-r3` 验收状态继续保持 `待验收 + 待结论`（ADR-005 仍为 `提议`），已验收历史基线 `M1-3-r2` 与全部不可变快照未改动；任务池仍 `26/52` 完成，`T-027`～`T-052` 保持 `待开发` 未启动；本机 `5180`/`18080` 服务当前停止监听的状态未擅自改变（未重启服务）。后续 `M1-3-r3` 的 L3 验收结论、开发服务重启或任务推进均须等待用户另行明确指令。

### 2026-12-25 17:25:39 5C 整阶段验收提交快照

**当前进度**：里程碑 M1 任务池 **32/52 已完成**（5A 3、5B 3、5C 21、5D URL 段 5 全部完成），5C 已提交 `M1-5C-r1` 整阶段验收（`待验收 + 待结论`）。

**已完成**：
- `T-027`～`T-032` 全部完成（导出核心、输入与工具栏/高级抽屉、导出与警告反馈、三色覆盖层、可视化点选器、漏斗/分栏/完整组装与门控）
- 原型 67 项设计 token 与 368 条组件样式映射至生产 `web/src/styles`，与原型 4 视口并排核对完成
- 全量 tsc/eslint/Vitest 178/178/vite build exit 0；首屏 gzip 308.66 KiB ≤800 KiB；真实 Chrome 无痕走查 13/13 客观断言通过、0 未捕获异常

**进行中**：
- 无开发中业务编码任务（任务总表 0 个开发中）；`M1-5C-r1` 与 `M1-3-r3` 均在等待用户 L3 验收结论

**下一步**：
- 用户在 `http://127.0.0.1:5180` 试用并对照原型后，对 `M1-5C-r1`（可连同 `M1-3-r3`）给出 L3 验收结论或修改意见
- 仅当 `M1-5C-r1` 获用户明确验收通过后，按门控与用户指令启动 5D 剩余 `T-033`～`T-039`；步骤 6 在两侧满足准入后另行推进

**风险与阻塞**：
- 后端文件/图片/资源接口未上线（属未启动的 5D 剩余），文件与批量图片真实后端联调留待 5C 通过后 5D/步骤 6 完成；本轮未执行 Git `commit`/`push`

### 2026-12-25 17:33:06 5C 整阶段验收通过快照

**当前进度**：里程碑 M1 任务池 **32/52 已完成**；**步骤 5C 已验收通过（`已完成 + 已通过`，`M1-5C-r1`）**，用户原话「验收通过 5C」，正式生效前端实现基线已归档至 `docs/test/evidence/M1/M1-5C-r1/accepted-snapshot/`。

**已完成**：
- 5C 全部 21 个任务（`T-007`～`T-021`、`T-027`～`T-032`）与用户 L3 整阶段业务/视觉验收（含原型视觉还原核对）
- `T-027`～`T-032` 代码、单测、全量质量门控与真实 Chrome 无痕隔离验证已随提交快照固定并通过 L1/L2

**进行中**：
- 5D 阶段整体保持 `进行中 + 未提交`（URL 段 `T-022`～`T-026` 已完成，剩余 `T-033`～`T-039` 共 7 个任务保持 `待开发` 待授权启动）；任务总表 0 个开发中业务任务
- 步骤 3 修订 `M1-3-r3` 保持 `待验收 + 待结论`（用户本轮未给结论，未代签）

**下一步**：
- 待用户明确授权后，从 `T-033`（API-3 本地网页文件解析）起单 Agent 串行启动 5D 剩余 `T-033`～`T-039`；步骤 6 须在 5C 与 5D 均达准入口径并获用户指令后推进
- 用户可对 `M1-3-r3` 单独给出 L3 结论；如需将本轮 5C 代码与文档入库，须另行明确授权 Git `add`/`commit`/`push`

**风险与阻塞**：
- 无 5C 阶段门控阻塞；后端文件/图片/资源接口未上线（属未启动的 5D 剩余），文件导入与批量图片真实后端链路需待 5D 完成及步骤 6 整合后闭环；本轮未执行任何 Git 写操作。

### 2026-12-25 17:38:11 步骤 3 修订 M1-3-r3 验收通过快照

**当前进度**：里程碑 M1 共 11 个阶段中 **6 个已验收通过**（步骤 1-2、3、4、5A、5B、5C），**当前 0 个待验收记录**；任务池 **32/52 已完成**（`T-033`～`T-052` 共 20 个 `待开发`，0 个开发中任务）。

**已完成**：
- 用户于 2026-12-25 17:38（UTC+8） 明确给出「验收通过 M1-3-r3」：步骤 3 恢复为 `已完成 + 已通过`（当前修订 `M1-3-r3` `v1.2`），`tech-arch.md` v1.2、ADR-005（`已接受`）、ADR-001 部分取代注记、`CHG-20261225-01` 完成日期与 `INDEX.md`、`project-rules.md`、`dev-info.md` 生效标注全部同步完成
- 历史已验收修订 `M1-3-r2` 的结论、`submission-snapshot/` 与 `accepted-snapshot/` 原样保留；`M1-3-r3` 提交时 `submission-snapshot/` 零字节改动，本次生效版本已归档至 `docs/test/evidence/M1/M1-3-r3/accepted-snapshot/`

**进行中**：
- 仅步骤 5D 整体为 `进行中 + 未提交`（URL 段 `T-022`～`T-026` 已完成，剩余 `T-033`～`T-039` 待授权启动）；步骤 6～9 为 `待启动 + 未提交`

**下一步**：
- 待用户明确授权后，从 `T-033`（API-3 本地网页文件解析）起单 Agent 串行启动 5D 剩余 `T-033`～`T-039`；步骤 6 须在 5D 整体达准入口径后另行获用户指令推进
- 如需将 5C 前端实现与本轮验收状态收尾入库，须由用户另行明确授权 Git `add`/`commit`/`push`

**风险与阻塞**：
- 无 L3 待验收阻塞；后端文件/图片/资源接口未上线（属未启动的 5D 剩余），文件导入与批量图片真实后端链路需待 5D 完成及步骤 6 整合后闭环。

### 2026-12-25 17:39:40 5C 与 M1-3-r3 验收成果 Git 提交推送事件快照

**事件**：用户明确给出指令「提交并推送」，授权将当前工作区全部未提交改动（5C `T-027`～`T-032` 前端实现、原型 token/样式映射、5C `M1-5C-r1` 与 `M1-3-r3` 的验收记录/不可变提交快照/验收生效快照/验证证据与报告，以及 `M1-3-r3` 生效状态文字收尾）提交并推送至 `origin/main`（非 force）。已在提交前将本授权登记于上方「用户确认记录」并复跑官方 4 项只读检查通过、确认 `docs/secrets/` 与 `.env` 无入库风险、`HEAD` 与 `origin/main` 提交前一致后执行显式 `git add`、`git commit` 与 `git push origin main`。提交精确哈希以推送后 `git rev-parse HEAD` 与 `git ls-remote origin refs/heads/main` 实测一致为准。

**边界与状态不变项**：本次提交为已验收成果与工作区检查点入库，不新增或改变任何阶段 L3 结论：步骤 1-2、3、4、5A、5B、5C 保持 `已完成 + 已通过`，5D 保持 `进行中 + 未提交`（剩余 `T-033`～`T-039` 仍待用户明确授权启动），步骤 6～9 保持 `待启动 + 未提交`；所有 `submission-snapshot/` 与 `accepted-snapshot/` 内部文件在本提交后不再改写；原型截图 PNG 按 `.gitignore` 规则保留本地不入库。

### 2026-12-25 18:32:21 5D 整阶段验收提交快照

**当前进度**：里程碑 M1 任务池 **39/52 已完成**（5A 3、5B 3、5C 21、5D 12 全部完成；步骤 6～9 `T-040`～`T-052` 13 个保持 `待开发`），**步骤 5D 已提交 `M1-5D-r1` 整阶段验收（`待验收 + 待结论`）**，为当前唯一待 L3 验收记录。

**已完成**：
- `T-033`～`T-039` 全部完成（`TempStore`、ZIP/MHTML 规则与文件解析 API-3、图片魔数/SVG 规则与图片下载 API-4、API-5/中间件/SPA 托管/`main.py` 总装、`.env.example` 与全量收口冒烟）
- 后端 ruff/mypy strict/pytest 192/192（零弃用警告）与生产/全量 pip-audit 全 exit 0；真实 `127.0.0.1:18080` 进程冒烟通过且停止后 0 残留、端口释放；前端 5C `web/src` 零改动回归通过

**进行中**：
- 无开发中编码任务；仅 `M1-5D-r1` 在等待用户 L3 验收结论

**下一步**：
- 用户在 `http://127.0.0.1:5180`（可让 Agent 先启动已释放的后端 `18080`）体验后，对 `M1-5D-r1` 给出 L3 验收结论或修改意见
- 仅当 5D 验收通过且获用户明确授权后才启动步骤 6 整合（`T-040`～`T-042`）；本轮改动如需入库须用户另行明确授权 Git 提交推送

**风险与阻塞**：
- 5D 待验收本身非缺陷阻塞；后端 `18080` 当前按 T-039 标准已释放未常驻（启动后端即可恢复 API 访问）；Windows 无头会话 `--reload` 热替换边界已如实披露，不影响非 reload 运行形态。

### 2026-12-25 19:40:57 5D 整阶段验收通过快照

**当前进度**：里程碑 M1 任务池 **39/52 已完成**；**步骤 5D 已验收通过（`已完成 + 已通过`，`M1-5D-r1`）**，用户原话「验收通过 5D，并提交」，正式生效后端实现基线已归档至 `docs/test/evidence/M1/M1-5D-r1/accepted-snapshot/`。

**已完成**：
- 步骤 1-2、3（`M1-3-r3`）、4、5A、5B、5C（`M1-5C-r1`）、5D（`M1-5D-r1`）共 7 个阶段的 L3 业务验收
- 5D 全部 12 个任务（`T-022`～`T-026`、`T-033`～`T-039`）与全部 5 个契约接口、`SpaStaticFiles` 同源托管、`.env.example` 收口

**进行中**：
- 无开发中编码任务（0 个任务 `开发中`）；步骤 6～9 保持 `待启动 + 未提交`、13 个任务 `待开发`

**下一步**：
- 完成用户授权的本地 Git `commit`（不执行 `push`），提交完成后工作区干净、`HEAD` 领先 `origin/main` 1 个提交
- 待用户决定是否授权启动步骤 6 前后端整合（从 `T-040` 起）以及是否执行 `git push` 推送远端

**风险与阻塞**：
- 无 5D 阶段门控阻塞；跨端整合专项回归（步骤 6～7）、71 个 PRD 场景与性能/专项安全测试（步骤 8）按序待后续授权启动；前端开发态 StrictMode 健康轮询取消日志与首屏 ≤5s 延迟仅为开发态观察项（功能已实测正常），未获授权不改动。

### 2026-12-25 20:32:00 5D 修订 `M1-5D-r2` 验收提交快照

**当前进度**：里程碑 M1 任务池 **39/52 已完成**（12/12 个 5D 任务已按 `已完成 → 开发中 → 已完成` 恢复；步骤 6～9 `T-040`～`T-052` 13 个 `待开发`），**步骤 5D 已提交修订验收 [M1-5D-r2](#m1-5d-r2)（`待验收 + 待结论`）**，为当前唯一待 L3 验收记录。

**已完成**：
- `Bug-001` 方案 A 修复：标准入口 `python -m app` 在 uvicorn `Config` 前按「显式 CLI > OS `W2M_*` > `--env-file` dotenv > 默认 `127.0.0.1`/`18080`」解析并真实驱动监听绑定，非回环多行告警按最终生效地址触发
- 后端 ruff / mypy strict（36 文件）/ pytest（198/198，含真实子进程绑定测试 6 项）零警告全 exit 0，AST 边界 0 越界 0 环；`python -m app` 动态端口冒烟 5 接口与安全头全过（WorkingSet 63.61MB）、在线 `18080` 冲突退出码 3 不递增不杀原进程；前端 178/178 零回归

**进行中**：
- 无开发中编码任务；仅 `M1-5D-r2` 在等待用户 L3 验收结论

**下一步**：
- 用户对 `M1-5D-r2` 给出 L3 结论（通过则 5D 恢复 `已完成 + 已通过` 并归档 `accepted-snapshot/`）；如需 Git 提交/推送须用户明确授权

**风险与阻塞**：
- 本修订尚未经用户 L3 验收，未代签；`W2M_*` 保证绑定在 `python -m app` 入口；步骤 6 准入仍须 `M1-5D-r2` L3 通过 + 用户启动授权；工作区未提交改动未执行 Git `add`/`commit`/`push`。
（注：上述 20:32 提交快照为该时点历史状态记录；`M1-5D-r2` 已于 21:47:52 经用户 L3 验收通过，最新状态见上方「当前入口」与下条快照。）

### 2026-12-25 21:47:52 5D 修订 `M1-5D-r2` 验收通过

**当前进度**：里程碑 M1 任务池 **39/52 已完成**（`T-040`～`T-052` 13 个任务 `待开发`）；**步骤 5D 当前生效修订 [M1-5D-r2](#m1-5d-r2) 已 `已完成 + 已通过`**（正式生效后端实现基线），无待验收阶段。

**已完成**：
- 用户在 2026-12-25 21:47:52（UTC+8）明确回复「验收通过 M1-5D-r2」，5D 恢复 `已完成 + 已通过` 并归档验收生效快照 `docs/test/evidence/M1/M1-5D-r2/accepted-snapshot/`（`submission-snapshot/` 与 `M1-5D-r1` 快照保持不可变）
- `Bug-001` 随本阶段正式验收闭环；后端正式运行统一入口为 `uv run --locked python -m app`（工作目录 `server/`）

**进行中**：
- 无

**下一步**：
- 停在步骤 6 门控前；用户明确回复「进入步骤 6」后才从 `T-040` 启动前后端整合
- Git 本地提交（工作区未入库改动）与推送（本地 `HEAD` 及后续提交到 `origin/main`）须用户分别明确授权

**风险与阻塞**：
- 未获步骤 6 启动授权、未获 Git 写授权、未获前端健康轮询小瑕疵修改授权；跨端正式汇合整合（步骤 6）、联调（步骤 7）、全量 71 场景/性能/专项安全（步骤 8）均尚未执行。
（注：上述 21:47 快照为历史时点记录；此后用户于 21:59 授权「先修健康轮询小瑕疵」，最新进度见上方「当前入口」与下条快照。）

### 2026-12-25 22:03:18 5C 修订 `M1-5C-r2` 验收提交快照

**当前进度**：里程碑 M1 任务池 **39/52 已完成**（`T-019` 已恢复 `已完成`；步骤 6～9 `T-040`～`T-052` 13 个 `待开发`）；**5C 当前修订 [M1-5C-r2](#m1-5c-r2) 已提交 `待验收 + 待结论`**，为当前唯一待 L3 验收记录。

**已完成**：
- `Bug-002` 最小修复：健康请求 `abort` 延迟一轮宏任务并由紧随的重挂载撤销，在途首检不被取消也不再丢给 5s 定时器；真实卸载仍在 timer 中正常 `abort` 清理
- 测试先行复现（修复前 `signals[0].aborted=true` 失败）→ 修复后同断言转绿；全量 tsc/eslint/Vitest **179/179**/`vite build` 全 exit 0；Chrome 无痕实测 `5180` 零 `ERR_ABORTED`、徽标 **737.4ms** 变绿（`18080` 为 284.1ms），断连变灰与恢复在线负向验证通过

**进行中**：
- 无开发中编码任务；仅 `M1-5C-r2` 等待用户 L3 验收

**下一步**：
- 用户刷新 `http://127.0.0.1:5180` 核对后回复「验收通过 5C」或「验收通过 M1-5C-r2」；通过后 5C 恢复 `已完成 + 已通过` 并归档 `accepted-snapshot/`

**风险与阻塞**：
- 本修订尚未经用户 L3 验收，未代签；步骤 6 准入仍须 `M1-5C-r2` L3 通过 + 用户启动授权；本轮改动留在工作区未执行 Git `add`/`commit`/`push`。
（注：上述 22:03 提交快照为历史时点记录；`M1-5C-r2` 已于 22:06:50 经用户 L3 验收通过并提交推送，最新状态见上方「当前入口」与下条快照。）

### 2026-12-25 22:06:50 5C 修订 `M1-5C-r2` 验收通过与提交推送

**当前进度**：里程碑 M1 任务池 **39/52 已完成**（步骤 6～9 `T-040`～`T-052` 13 个任务 `待开发`）；**步骤 1-2、3、4、5A、5B、5C（当前生效 [M1-5C-r2](#m1-5c-r2)）、5D（当前生效 [M1-5D-r2](#m1-5d-r2)）全部 `已完成 + 已通过`**，无待验收阶段。

**已完成**：
- 用户明确原话「验收通过 M1-5C-r2，并提交推送」：5C 恢复 `已完成 + 已通过` 并归档验收生效快照 `docs/test/evidence/M1/M1-5C-r2/accepted-snapshot/`（`submission-snapshot/` 与各历史快照保持不可变）
- 已按同一指令将本轮 `Bug-002` 修复与验收材料本地 `commit` 并推送至 `origin/main`（本地 `HEAD` 与 `origin/main` 一致、工作区干净，精确哈希以 `git rev-parse HEAD` 实测为准）

**进行中**：
- 无

**下一步**：
- 停在步骤 6 门控前；用户明确回复「进入步骤 6」后才从 `T-040` 启动前后端整合

**风险与阻塞**：
- 未获步骤 6 启动授权；跨端正式汇合整合（步骤 6）、联调（步骤 7）、全量 71 场景/性能/专项安全（步骤 8）均尚未执行；候选诉求 `TODO-001`～`TODO-003` 仍 `待评估`。

### 2026-12-25 23:29:08 步骤 6 整阶段 `M1-6-r1` 提交待 L3 验收

**当前进度**：里程碑 M1 任务池 **42/52 已完成**（步骤 6 `T-040`/`T-041`/`T-042` 均 `已完成`；步骤 7～9 `T-043`～`T-052` 10 个任务 `待开发` 未启动）；步骤 1-2、3、4、5A、5B、5C（`M1-5C-r2`）、5D（`M1-5D-r2`）保持 `已完成 + 已通过`；**步骤 6 当前为 `待验收 + 待结论`**，唯一待 L3 验收记录为 [M1-6-r1](#m1-6-r1)。

**已完成**：
- URL 双入口正式汇合（36/36，含 `Bug-003` 取消断开上游修复）、文件导入与包内资源 `sourceRef.key`/零外网/重启恢复（32/32）、图片双模式 P0-9（19/19）、四种导出 P0-7 真实落盘独立磁盘回读（17/17）与全 5 接口契约回归（79/79）全部通过
- 前端 tsc/eslint/Vitest 183/183/build 与后端 ruff/mypy/pytest 200/200 全量门控全 exit 0；不可变 `submission-snapshot/` 与 `manifest.json` 三方 SHA-256 核验一致

**进行中**：
- 无开发中编码任务；仅步骤 6 `M1-6-r1` 等待用户 L3 业务验收

**下一步**：
- 用户打开 `http://127.0.0.1:18080` 或 `http://127.0.0.1:5180` 试用后回复「验收通过 M1-6-r1」或「验收通过步骤 6」（或提出修改意见）；L3 通过后归档 `accepted-snapshot/` 并更新生效基线，步骤 7 仍须另行授权启动

**风险与阻塞**：
- 未代签 L3 结论；未执行 Git `add`/`commit`/`push`（`HEAD` 与 `origin/main` 均为 `1b2185b`）；步骤 7～9 未启动。

### 2026-12-25 23:39:45 步骤 6 L3 反馈 `Bug-004` 未通过并回退 `M1-6-r1` 候选

**当前进度**：里程碑 M1 任务池 **41/52 已完成**（步骤 6 `T-040` 因 `Bug-004` 退回 `开发中`；`T-041`/`T-042` 保持 `已完成`；步骤 7～9 10 个任务保持 `待开发`）；步骤 6 阶段当前为 **`进行中 + 未提交`**；[M1-6-r1](#m1-6-r1) 结论据实更新为 **`未通过`**（其不可变提交快照原字节保留）。

**已完成**：
- 隔离环境完整复现用户反馈并确认根因：微信 `#js_content` 内联 `style="visibility: hidden; opacity: 0; "`（JS 就绪前防闪烁隐藏）在静态无脚本环境下被 Readability `_isProbablyVisible` 跳过、被 Step 5 计算样式隐藏清理删除、且在预览 iframe 中永久不可见，11196 字正文只剩 73 字且无告警
- 登记 `Bug-004`（状态 `待处理`）至 `bug-record.md` 与 `bug-index.md`；按门控规则回退步骤 6 与 `T-040` 状态

**进行中**：
- `T-040`（`Bug-004` 修复）：测试先行编写占位隐藏揭示与预览可见性用例复现失败，随后最小修复并全量回归

**下一步**：
- 修复并双入口验证微信公众号链接正文/表格完整恢复、左栏预览正文可见且真实隐藏去噪无回归后，生成独立修订快照 `M1-6-r2` 提交用户 L3 复验

**风险与阻塞**：
- `M1-6-r1` 快照不可覆盖；已通过的 5C/5D 不回退；未执行 Git `add`/`commit`/`push`；未启动步骤 7。

### 2026-12-25 23:50:27 步骤 6 修订 `M1-6-r2` 提交待 L3 复验（`Bug-004` 已闭环）

**当前进度**：里程碑 M1 任务池 **42/52 已完成**（步骤 6 `T-040`/`T-041`/`T-042` 均 `已完成`；步骤 7～9 `T-043`～`T-052` 10 个任务 `待开发` 未启动）；步骤 1-2、3、4、5A、5B、5C（`M1-5C-r2`）、5D（`M1-5D-r2`）保持 `已完成 + 已通过`；**步骤 6 当前为 `待验收 + 待结论`**，唯一待 L3 验收记录为修订候选 [M1-6-r2](#m1-6-r2)（首提 [M1-6-r1](#m1-6-r1) 结论 `未通过`，快照与报告原字节保留）。

**已完成**：
- `Bug-004` 闭环（`已解决`）：测试先行 4 项失败复现 → `step2Sanitize.ts` 与 `previewDoc.ts` 最小揭示内联占位隐藏 → 5/5 转绿且真实隐藏负向保护通过
- 真实微信公众号链接双入口实测 16/16 通过（正文 73→10914 字、11/11 表保留、预览正文可见）；全量门控（Vitest 188/188、pytest 200/200）与全部整合回归（契约 79/79、T-040 36/36、T-041 32/32、图片 19/19、导出 17/17）全绿；不可变快照三方核验一致

**进行中**：
- 无开发中编码任务；仅步骤 6 `M1-6-r2` 等待用户 L3 复验

**下一步**：
- 用户刷新后重新抓取 `https://mp.weixin.qq.com/s/Y2Yy3NM16FfT-Edqi_SI1w` 核对正文与左栏预览，回复「验收通过 M1-6-r2」或「验收通过步骤 6」（或补充反馈/原报错文字）

**风险与阻塞**：
- 未代签 L3；未执行 Git `add`/`commit`/`push`；未启动步骤 7；`M1-6-r1` 与历史已验收快照均未改动。

### 2026-12-26 00:03:32 步骤 6 修订 `M1-6-r2` 验收通过与生效基线归档

**当前进度**：里程碑 M1 任务池 **42/52 已完成**（步骤 6 `T-040`/`T-041`/`T-042` 均 `已完成`；步骤 7～9 `T-043`～`T-052` 10 个任务 `待开发`）；步骤 1-2、3（`M1-3-r3`）、4、5A、5B、5C（`M1-5C-r2`）、5D（`M1-5D-r2`）与 **步骤 6（当前生效整合实现基线 [M1-6-r2](#m1-6-r2)）全部 `已完成 + 已通过`**，当前无待验收阶段。

**已完成**：
- 用户明确原话「验收通过 M1-6-r2」：步骤 6 转为 `已完成 + 已通过` 并归档验收生效快照 `docs/test/evidence/M1/M1-6-r2/accepted-snapshot/` 与 `acceptance-l3-result.json`；落盘前核验工作区与 `submission-snapshot/` 48 个文件 SHA-256 一致，提交快照原字节未动
- 当前正式生效整合实现基线确定为 `M1-6-r2`（5C `M1-5C-r2` 与 5D `M1-5D-r2` 单侧已通过结论保留不回退；首提 `M1-6-r1` 未通过记录与快照原字节保留）

**进行中**：
- 无（无开发中任务、无待验收阶段）

**下一步**：
- 停在**步骤 7 门控前**：待用户明确指令「进入步骤 7」后再从 `T-043` 启动系统联调；如用户希望先将步骤 6 已验收成果提交 Git 并推送，请一并说明

**风险与阻塞**：
- 未启动步骤 7（步骤 7～9 仍为 `待启动 + 未提交`）；未执行 Git `add`/`commit`/`push`（`HEAD` 与 `origin/main` 均为 `1b2185b`）；候选诉求 `TODO-001`～`TODO-003` 仍未评估未处理。

### 2026-12-26 00:07:06 步骤 6 成果提交推送（`491221b`）并启动步骤 7 系统联调

**当前进度**：里程碑 M1 任务池 **42/52 已完成**（步骤 7 `T-043` 已启动 `开发中`、`T-044` `待开发`；步骤 8～9 8 个任务 `待开发`）；步骤 1-2～6（含当前生效整合基线 [M1-6-r2](#m1-6-r2)）全部 `已完成 + 已通过`；**步骤 7 当前为 `进行中 + 未提交`**。

**已完成**：
- 步骤 6 `M1-6-r2` 全部已验收代码、测试、文档与证据快照经官方敏感信息检查后本地提交并推送至 `origin/main`，提交 `491221b`（推送后 `HEAD` 与 `origin/main` 一致、工作树干净，无 PNG 与临时产物入库）
- 按用户同一指令完成步骤 7 准入核对（步骤 6 已通过、`18080`/`5180` 健康在线、`STEP-7.md` 验证计划齐备），将阶段 7 启动为 `进行中 + 未提交`、`T-043` 流转 `开发中`

**进行中**：
- `T-043`：跨模块主链路真实浏览器系统联调（URL 三档与回退、点选正文/排除/三色/恢复/Esc、图片离线 ZIP 与单 HTML 断网可用、警告跳转文件导入，双入口形态）

**下一步**：
- 编写并运行 `T-043` 联调脚本与跨模块断言，回填 `STEP-7.md` 验证表并流转 `T-043` `已完成` → 进入 `T-044`；全部完成后提交 `M1-7-r1` 待 L3

**风险与阻塞**：
- 步骤 7 后续新改动未获 Git 提交/推送授权；未代签 L3；未启动步骤 8；不做全量 71 场景与性能压测（归步骤 8）。

### 2026-12-26 00:49:00 T-043 跨模块主链路系统联调完成并启动 T-044

**当前进度**：里程碑 M1 任务池 **43/52 已完成**（步骤 7 `T-043` 已 `已完成`、`T-044` `开发中`；步骤 8～9 8 个任务 `待开发`）；步骤 1-2～6（含当前生效整合基线 [M1-6-r2](#m1-6-r2)）全部 `已完成 + 已通过`；**步骤 7 当前为 `进行中 + 未提交`**。

**已完成**：
- 新建步骤 7 独立可控测试站 `tests/e2e/sysJointFixtureServer.py` 与真实浏览器联调脚本 `tests/e2e/t043SystemMainLink.cjs`（隔离 CDP BrowserContext + 真实鼠标/键盘输入 + 独立 Python 磁盘回读），在 `5180` 与 `18080` 双入口完成 URL 三档/导出、SMART_FALLBACK 多栏找回、点选与三色恢复三件套、图片取消重试与离线 ZIP/单 HTML 断网渲染、403/登录墙快捷跳转文件导入及真实 `.mhtml`/`.zip` 复用点选导出，最终 **8/8 组全部通过**（`t043-main-link-report.json` `allPassed=true`），5 个公开样本低频抓取抽样与 `view-original` 联动如实记录于 `STEP-7.md`
- 联调发现并按测试先行修复 2 个跨模块纯实现缺陷：[`Bug-005`](../debug/bug-record.md)（`smart` 下 Readability 剥除 `class`/改写标签导致类选择器手输 CSS 与非 `#id` 点选排除 0 命中）与 [`Bug-006`](../debug/bug-record.md)（`App.tsx` 用渲染期 `stateRef` 作 `getState` 导致点选即时重算读到 dispatch 前旧 settings）；均留存 fail→pass 日志，全量前端 Vitest **194/194**、tsc/eslint/build 与后端 ruff/mypy/pytest（**200 passed**）全 exit 0；已同步 `bug-record.md`、`bug-index.md`、`bug-taxonomy.md` 并沉淀 2 条全局 EXP

**进行中**：
- `T-044`（`开发中`）：异常降级、慢请求取消与竞态、TTL 过期导出存活终检、外部资源降级与非法输入恢复跨模块联调

**下一步**：
- 编写并执行 `T-044` 真实浏览器联调脚本，发现并修复跨模块缺陷后回填 `STEP-7.md` T-044 验证表，执行步骤 7 整阶段质量门控、生成不可变快照并提交 `M1-7-r1` 停在 `待验收 + 待结论` 等用户 L3

**风险与阻塞**：
- 步骤 7 新增/修改代码与文档尚未获 Git 提交/推送授权；未代签 L3；未启动步骤 8；未改冻结 PRD v0.7 与 `api-contract.md` v1.2 字段；未修改任何历史 `submission-snapshot/`/`accepted-snapshot/`。

### 2026-12-26 01:06:30 T-044 完成并提交步骤 7 整阶段候选 `M1-7-r1` 待 L3

**当前进度**：里程碑 M1 任务池 **44/52 已完成**（步骤 7 `T-043`/`T-044` 均 `已完成`；步骤 8～9 8 个任务 `待开发`）；步骤 1-2～6（含当前生效整合基线 [M1-6-r2](#m1-6-r2)）全部 `已完成 + 已通过`；**步骤 7 当前为 `待验收 + 待结论`**（首提候选 [M1-7-r1](#m1-7-r1)）。

**已完成**：
- `T-044` 异常降级与恢复跨模块联调 4/4 阶段通过：后端停启离线粘贴导出与内置示例、重启绿点与 URL 恢复、旧资源 404 探活重新导入、慢请求取消与防重（上游 TCP 608ms 断开）、A/B 迟到响应零串扰、10 次调参防抖仅末次重算、TTL 缓存失效重下/回退零死链手改不变、外部 CSS 拒连/挂起降级、防盗链/SVG/>5MB/非法 CSS/全删空恢复、`localStorage` 无正文污染与后端日志脱敏审计全部通过
- 步骤 7 全量质量门控与双入口契约回归全绿（Vitest 194/194、pytest 200/200、tsc/eslint/ruff/mypy/build exit 0、契约 40+39=79 项通过），生成 `M1-7-r1` 不可变 `submission-snapshot/` 与三方 SHA-256 核验报告，阶段状态转为 `待验收 + 待结论`

**进行中**：
- 无 Agent 开发中任务；步骤 7 整阶段停在门控等待用户本人 L3 验收 `M1-7-r1`

**下一步**：
- 用户回复「验收通过 M1-7-r1」或「验收通过步骤 7」后，按规则将步骤 7 转 `已完成 + 已通过` 并归档 `accepted-snapshot/`、更新生效实现基线；步骤 8 启动与步骤 7 改动的 Git 提交/推送均需用户另行授权

**风险与阻塞**：
- 未代签 L3、未启动步骤 8、未执行 Git `add`/`commit`/`push`；步骤 7 新改动均留在工作区；`18080` 与 `5180` 均在线健康供试用。
### 2026-12-26 01:11:43 步骤 7 候选 `M1-7-r1` 经用户 L3 验收通过

**当前进度**：里程碑 M1 任务池 **44/52 已完成**（步骤 7 `T-043`/`T-044` 均 `已完成`；步骤 8～9 `T-045`～`T-052` 8 个任务 `待开发`）；步骤 1-2～7（含整合实现基线 [M1-6-r2](#m1-6-r2) 与系统联调基线 [M1-7-r1](#m1-7-r1)）全部 `已完成 + 已通过`；**当前无待验收阶段，停在步骤 8 门控前**。

**已完成**：
- 用户明确回复原话「验收通过 M1-7-r1」，步骤 7 阶段状态由 `待验收 + 待结论` 转为 `已完成 + 已通过`，`M1-7-r1` 验收记录结论同步为 `已通过` 并在用户确认记录登记基线结论
- 归档 `accepted-snapshot/`（含 `已通过` 后进度与验收记录副本）与 `acceptance-l3-result.json` 三方哈希核验记录，`submission-snapshot/` 与 `manifest.json` 原字节未动，官方 4 项只读检查全部通过

**进行中**：
- 无（本阶段已按用户 L3 结论收口，不自动进入步骤 8）

**下一步**：
- 待用户明确指令后启动步骤 8 系统测试（按规则先编写 `test-plan.md` 与 `test-cases.md` 再执行 71 场景与性能/安全测试）；若用户需要先对步骤 7 成果做本地提交并推送，按明确授权执行

**风险与阻塞**：
- 本轮未执行 Git `add`/`commit`/`push`（`HEAD` 与 `origin/main` 均为 `491221b`），步骤 7 成果与验收落盘文件均在工作区；步骤 8 未启动；`18080` 与 `5180` 保持在线。
- 勘误（2026-12-26 01:37）：上述 01:11 快照写就后，步骤 7 成果已由用户在上一轮本地提交并推送（当前 `HEAD == origin/main == b3f31fb`）；该行 `491221b` 仅为 01:11 时点旧值，本快照正文保留原时点记录不改写。

### 2026-12-26 01:37:00 步骤 7 典型真实网页链接补充实测与修复回退启动

**当前进度**：里程碑 M1 任务池暂为 **43/52 已完成**（`T-043` 由 `已完成` 退回 `开发中`，`T-044` 保持 `已完成`）；步骤 1-2、3、4、5A、5B、5C、5D、6 保持 `已完成 + 已通过`（沿用本项目步骤 6/7 联调期纯实现缺陷最小修复先例，不追溯回退 5C 历史验收）；步骤 7 由 `已完成 + 已通过` 回退为 **`进行中 + 未提交`**（历史 `M1-7-r1` 结论与快照原样保留，修复后另建 `M1-7-r2`）；下游步骤 8～9 临时 `阻塞 + 未提交`（`T-045`～`T-052` 保持 `待开发` 未启动）。

**本轮用户授权原意与边界**：
- 用户原话（`/goal`）：找几种典型的真实 HTML 链接（微信文章、技术文档、图文同排、接口 API、图表页面等），通过调用浏览器真实请求解析并查看结果做功能测试，如发现问题请修复，直至所有典型链接转化没有问题；给定参考链接含粘连书写（`...HY4.1-Flash.htmlhttps://mp.weixin.qq.com/...`），按边界拆分为 vLLM Ascend `HY4.1-Flash` 与微信文章两条独立 URL。
- 明确边界：不启动步骤 8（不建整版 `test-plan.md`/`test-cases.md`，不跑 71 场景/性能压测/专项安全整版测试），不引入后端 Playwright/Chromium 无头抓取依赖，不改变冻结 PRD/API 契约，不执行 Git `commit`/`push`。

**先标注后实测的样本与预登记必验清单（详见 STEP-7 T-043 新增预登记表）**：
1. **URL 直抓 5 条**：`vllm-ascend-doc`（技术文档）、`wechat-article`（微信文章）、`runoob-css-float`（图文同排浮动图）、`owid-charts`（图表页面）、`mdn-learn-images`（图文教程/重定向/代码表格）。先通过独立 `httpx` 静态响应提取人工核对标注并写入 `tests/fixtures/typical-real-sites/annotations.json`，再在被测产品 UI 提交 URL。
2. **CSR SPA 2 条（钉钉 API 文档、ModelScope 快速开始）**：独立静态 GET 已证实返回空壳（去 script/style 后可见文本分别约 31 字与 4 字，浏览器真实渲染后正文分别约 6900 字与 5514 字），且 PRD 2.1 明确「本版 P0 内置 Playwright/Chromium 无头浏览器抓取 SPA」为非目标、PRD P0-1 规定空壳走 `LIKELY_SPA_SHELL` 警告 + 网页文件导入兜底。故每条分两段验收：① URL 模式必须准确给出 `LIKELY_SPA_SHELL` 警告与「改用网页文件导入」恢复动作（不静默输出垃圾）；② 用真实 Chrome `Page.captureSnapshot` 生成 `.mhtml` 走文件导入，验证正文/标题/代码/图注完整转换且不混入 UI 装饰。

**进行中**：
- 编写并运行真实 Chrome 无痕隔离上下文（独立 `BrowserContext` + 临时 `user-data-dir` + 禁扩展）E2E 脚本，在 `18080` 与 `5180` 通过真实 UI 请求解析、检查左右栏预览/漏斗/告警并导出 `.md` 做独立解析回读。

**风险与阻塞**：
- 步骤 8 因上游步骤 7 回退暂为 `阻塞`，未启动；本轮全部新改动未执行 Git `add`/`commit`/`push`；`M1-7-r1` 的 `submission-snapshot/`、`accepted-snapshot/` 与根目录报告保持原字节不动。

### 2026-12-26 02:22:24 步骤 7 典型真实链接缺陷闭环完成并提交修订候选 `M1-7-r2` 待 L3

**当前进度**：里程碑 M1 任务池恢复 **44/52 已完成**（`T-043` 由 `开发中` 恢复 `已完成`，`T-044` 保持 `已完成`；`T-045`～`T-052` 8 个任务保持 `待开发`）；步骤 1-2～6 保持 `已完成 + 已通过`，步骤 7 当前修订转为 **`待验收 + 待结论`**（唯一待 L3 记录 [M1-7-r2](#m1-7-r2)，首提 [M1-7-r1](#m1-7-r1) 历史 `已通过` 结论与快照原字节保留）；下游步骤 8～9 由临时 `阻塞` 恢复 `待启动 + 未提交`。

**已完成**：
- 7 个典型真实 URL、9 个场景在 `18080` 与 `5180` 双入口真实浏览器实测与独立导出回读完成（[typical-real-sites-final.json](../test/evidence/M1/M1-7-r2/typical-real-sites-final.json)，**18/18** 通过），人工抽查导出代码块与目视核对关键截图
- `Bug-007`～`Bug-019` 共 13 个确认缺陷全部按测试先行最小修复并更新为 `已解决`（含 MHTML 856 资源重复解析 123.30s→6.216s、HTTP API-3 5.455s 且 856 项 `refs/resolved_url` 与参考算法 0 差异；Monaco 代码恢复；微信逐行代码分行；表格链接密度防错列；导言前序块找回；SPA 一键文件导入按钮与告警清理）
- 全量前端 `tsc`/`eslint`/Vitest **210/210**/build、后端 `ruff`/`mypy`/pytest **201/201** 均 exit 0，重新构建 `web/dist` 并由 `18080` 同源托管；T-043 主链路回归 **8/8**、全接口契约 **79/79** 通过；不可变 `submission-snapshot/` 三方 SHA-256 核验 100% 一致

**进行中**：
- 无开发中编码任务；仅 `M1-7-r2` 等待用户 L3 复验结论。

**下一步**：
- 用户可直接打开 `http://127.0.0.1:18080` 或 `http://127.0.0.1:5180` 试用本轮典型链接，认可后回复「验收通过 M1-7-r2」；如需启动步骤 8 或提交推送 Git，请另行明确说明。

**风险与阻塞**：
- 纯 CSR SPA URL 不经手动另存直出全文受冻结 PRD 非目标（P0 无头浏览器为非目标）与 P0-1 非 HTML Content-Type 契约约束，本轮未擅自变更；未代签 L3，未执行 Git `add`/`commit`/`push`（`HEAD` 与 `origin/main` 均为 `b3f31fb`）。

### 2026-12-26 02:33 进度快照（`M1-7-r2` 提交失效回退，进入 `M1-7-r3` 目标口径补充联调）

**当前进度**：里程碑 M1 任务池 **43/52 已完成**（`T-043` 退回 `开发中`，其余已完成任务历史结论保留）；步骤 1-2～6 历史已通过结论与快照保留，`M1-7-r1` 历史已通过保留；步骤 7 当前 `进行中 + 未提交`，目标修订记录 [M1-7-r3](#m1-7-r3) 执行中。

**已完成**：
- 上一轮 `Bug-007`～`Bug-019` 13 个纯实现缺陷修复与 `M1-7-r2` 不可变提交快照已持久归档（`docs/test/evidence/M1/M1-7-r2/submission-snapshot/` 原字节保留）。
- 已采集不经 Web2MD 的独立 Chrome 原页渲染基准：钉钉可见正文约 6907 字、Monaco 完整模型 3 段 Java（11/29/14 行），ModelScope 可见正文约 5514 字；确认上一轮「URL 仅给静态空壳告警 + 手动另存」不满足用户 `/goal` 新补充的「网页看到的主要内容与转化后的 markdown 一致、格式层级尽量一致」目标。
- 已登记 `CHG-20261226-01` 与 `ADR-006`（提议），同步 PRD `v0.8`、技术架构 `v1.3` 候选、`api-contract.md` 5.3 行为口径（字段/9 码枚举不变）与 `project-rules.md`，在 `STEP-7.md` 预登记纯 SPA URL 直转与格式层级一致性验证清单。

**进行中**：
- `T-043`：测试先行编写 SPA 渲染回退后端单测/集成测试与典型链接新 E2E 标注断言，在旧后端跑出 fail 基线后实现本机 Chrome CDP 渲染回退。

**下一步**：
- 测试先行 → 最小实现 → 双入口 18/18 与层级/顺序断言全绿 → 全量门控与 T-043/契约回归 → 截图目视与原页对照 → 生成 `M1-7-r3` 不可变快照与官方检查 → 提交用户 L3（口令以届时提交为准，`M1-7-r2` 口令已作废）。

**风险与阻塞**：
- 浏览器渲染回退须严格满足 SSRF 逐请求拦截、≤15s 共享总预算与超时/取消 Chrome 进程树清理；本机无 Chrome/Node 或回退失败时必须优雅退回 `LIKELY_SPA_SHELL` + 文件导入兜底。步骤 8 未授权启动，未执行 Git `add`/`commit`/`push`。

### 2026-12-26 03:12 进度快照（提交 `M1-7-r3` 待用户 L3 复验）

**当前进度**：里程碑 M1 任务池 **44/52 已完成**（`T-043` 恢复 `已完成`，`T-044` 已完成）；步骤 1-2～6 历史已通过结论保留，`M1-7-r1` 历史通过保留；步骤 7 修订候选 [M1-7-r3](#m1-7-r3) `待验收 + 待结论`；步骤 8～9 `待启动 + 未提交`（未启动）。

**已完成**：
- 按用户 `/goal` 补充目标实现纯 SPA 空壳本机 Chrome CDP 渲染回退（`CHG-20261226-01`，零新增依赖、SSRF 逐请求拦截、Monaco 完整模型物化、15s 共享预算、超时/取消进程树清理），钉钉与 ModelScope 仅粘贴 URL 直抓 API 约 6.57s/7.82s 返回完整正文。
- 测试先行修复 `Bug-020`～`Bug-022`（表格首尾 `<br>`、行内 `<code>` 内 `<b>` 污染、CJK 标点边界粗体 CommonMark 不闭合），连同 `Bug-007`～`Bug-019` 全部 `已解决`。
- 最终标签 `final` 双入口 9 场景 **18/18** 通过（含标题层级 `expectedHeadingLevels` 与顺序 `orderedSectionAnchors` 100%）；前端 Vitest **214/214**、后端 pytest **217/217** 及 tsc/eslint/build/ruff/mypy 全 exit 0；T-043 **8/8**、契约 **79/79** 通过；渲染预览人工截图与 DOM 并排核对一致。

**进行中**：
- 无开发中编码任务；`M1-7-r3`（含 `CHG-20261226-01` 对应 PRD v0.8 / 架构 v1.3 / ADR-006）等待用户 L3 结论。

**下一步**：
- 用户试用后回复「验收通过 M1-7-r3」（或反馈问题继续修）；L3 通过后归档 `accepted-snapshot/` 并将 PRD v0.8 / 架构 v1.3 / ADR-006 转正式生效。步骤 8 启动与 Git `commit`/`push` 均须另行授权。

**风险与阻塞**：
- 纯 SPA 渲染依赖本机 Chrome/Node（回退不可用自动退回原空壳告警 + 一键文件导入）；一次性无头实例不带用户登录 Cookie（登录态页面仍走文件导入）；CDP 预检与 Chrome 内核二次 DNS 解析的理论窗口已在 ADR-006 披露；未代签 L3，未执行 Git 提交推送。
