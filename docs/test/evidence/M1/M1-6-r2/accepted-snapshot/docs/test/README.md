# 测试说明与验证证据导航（`docs/test/`）

> 本文件说明本项目的测试分层、现有测试资产、执行命令与持久证据位置。
> - 测试与验证结论的**阶段验收状态**唯一以 [project-progress.md](../plan/project-progress.md) 为准，本文件只做导航索引，不另建验收结论字段。
> - 浏览器开发验证一律遵循工作区规则使用**无痕隔离环境**（Chrome DevTools MCP `isolatedContext` 或 `--headless=new --incognito` + 独立临时 `--user-data-dir` + `--disable-extensions`，必要时加禁外网 `--host-resolver-rules`），避免插件与缓存干扰。

## 1. 为什么 `test-plan.md` / `test-cases.md` / `test-report.md` 目前不存在

按 `fullstack-general` `15-testing-rules.md` 与已验收任务拆解（步骤 4 `M1-4-r2`），这三份正式步骤 8 产物**在步骤 8 开始时创建**，当前步骤 8 状态为 `待启动 + 未提交`（未获启动授权），按「未发生的事件不建空记录」规则**不预建空壳文件**。其明确归属任务如下：

| 规划文件（当前未创建） | 归属任务（`STEP-8.md`） | 创建时点与内容 |
|---|---|---|
| `docs/test/test-plan.md` | `T-045`（测试计划与用例，`待开发`） | 步骤 8 开始时创建并在完整测试执行前完成：范围、策略、环境、准入/退出标准、进度与风险 |
| `docs/test/test-cases.md`（及按需 `cases/<模块>.md`） | `T-045`（`T-050` 回归沿用） | 将 PRD 71 个 Given/When/Then 场景、北极星指标、NFR 与安全专项映射为 `TC-<模块>-XXX` 用例并自检 |
| `docs/test/test-report.md` | `T-047` 起记录 `RUN` 条目，`T-050` 汇总提交 8 验收 | 每轮测试后在文件前部新增 `RUN-M1-XXX` 执行记录、覆盖对账、缺陷汇总与证据链接（最新在前，不改写历史轮次） |

步骤 8 其余相关前置/执行任务（均 `待开发`）：`T-046`（H-18 基准资产固化：≥12 合成样本 + ≥10 公开网页清单与标注、独立解析器回读脚本）、`T-047`（71 场景功能与导出回读测试）、`T-048`（北极星与性能测试：召回/重复块/P95/并发/内存/首屏 gzip）、`T-049`（专项安全测试）、`T-050`（缺陷闭环与整版回归）。

## 2. 当前已存在的测试资产与执行命令

> 以下均为开发期分层验证资产，用于阶段内质量门控与任务验收，**不等同于步骤 8 全量整版测试结论**。在本机执行前端命令时须确保子进程 Node `>=22.22.2`（本机当前 Node 24 位于 `D:\nvm\v24.24.0\node.exe`，显式用它经 corepack 驱动 pnpm；其他机器替换为本地 Node 24 路径即可，详见 [dev-info.md 第 4 节](../info/dev/dev-info.md)）。

| 测试层 | 位置与规模（截至 2026-12-25） | 执行命令（PowerShell 7） | 最近一次实测结果 |
|---|---|---|---|
| 前端单元测试（Vitest） | `web/src/**/*.test.ts`、`web/src/**/*.test.tsx`（`vite.config.ts` `test.include` 配置），共 **26 个测试文件 188 个用例**（含 `Bug-002` 健康轮询回归、步骤 6 `T-041` 包内映射/提示/探活与编码徽标用例，以及 `Bug-004` 内联 JS 入场占位隐藏正文揭示与预览回归用例） | `& 'D:\nvm\v24.24.0\node.exe' 'D:\nvm\v24.24.0\node_modules\corepack\dist\corepack.js' pnpm --dir web test` | **188/188 通过**（2026-12-25 步骤 6 修订候选 `M1-6-r2` 门控实测 exit 0，Vite 8.4.6 工具链） |
| 前端类型与静态检查 | `web/tsconfig.json`（strict）、`web/eslint.config.mjs`（含 `core` 禁 import `react`/`jsdom` 与全局禁 JSX `dangerouslySetInnerHTML` 规则） | corepack pnpm `pnpm --dir web typecheck` 与 `pnpm --dir web lint` | 均 exit 0；负向越界/危险属性探针实测 exit 1 拦截（测后删除探针） |
| 前端构建产物检查 | `web/package.json` `build`（`tsc && vite build`），产物 `web/dist/` | corepack pnpm `pnpm --dir web build` | exit 0；`.vite/manifest.json` 7 条目、5 个懒加载分包、HTML 外部 CDN 0、入口 gzip `258,753 B` |
| 后端单元与 ASGI 集成测试（Pytest） | `server/tests/` 共 **14 个测试文件**：原 5D 与 `Bug-001` 的 13 个测试文件，以及步骤 6 整合 `Bug-003` 回归新增 `test_fetch_disconnect.py`（客户端断开取消抓取任务与真实 TCP 上游 EOF 关闭测试；仅动态空闲端口） | 在 `server/` 目录执行：`uv run --locked pytest` | **200 passed**（2026-12-25 步骤 6 候选 `M1-6-r1` 门控实测 exit 0） |
| 跨端整合与接口契约验证（步骤 6） | `tests/contract/api_contract_check.py`（全 5 接口真实 HTTP 契约回归，零第三方依赖，字段差集即时 fail）与 `tests/e2e/`（本机可控测试站 `localFixtureServer.py`、无痕隔离 BrowserContext CDP 驱动 `cdpBrowser.cjs`、文件样本生成 `makeFileFixtures.py`、独立磁盘回读 `verify_exported_files.py` 及 `t040UrlIntegration.cjs`/`t041FileIntegration.cjs`/`t042ImageModes.cjs`/`t042ExportFlows.cjs`） | 需在线 `5180` 与 `18080`：`python tests/contract/api_contract_check.py`；前端整合脚本用 Node 24 执行：`& 'D:\nvm\v24.24.0\node.exe' tests/e2e/t040UrlIntegration.cjs`（其余 T-041/T-042 脚本同理替换文件名；注意 T-041 与 T-042 导出流程含真实后端重启步骤） | 步骤 6 候选实测：契约 **79/79**、T-040 **36/36**、T-041 **32/32**、P0-9 **19/19**、P0-7 **17/17**（均 exit 0） |
| 后端静态检查与漏洞审计 | Ruff、MyPy strict（配置于 `server/pyproject.toml`）；`pip-audit` 通过 `uvx` 隔离运行 | `Set-Location server; uv run --locked ruff check .`；`uv run --locked mypy app`；`uvx pip-audit==2.10.1 ...` | Ruff / MyPy 均 exit 0（`M1-5D-r2` 实测 **36 个源文件**无类型错误）；`M1-5D-r2` 未改 `pyproject.toml`/`uv.lock`（SHA-256 不变），沿用 `M1-5D-r1` 全量与生产 `--no-dev` 环境 `pip-audit` 0 已知漏洞结论 |
| 真实链路开发期验证（`T-026`） | 独立脚本通过真实运行后端（`18080`）与前端 + 无痕隔离 Chrome CDP 对真实链路做断言 | 归档脚本/输出位于 `docs/test/evidence/M1/url-slice-early-check/`（复跑方法见 `STEP-5D.md` `T-026` 卡） | 达成「URL 切片早期真实链路验证已完成（开发期检查点）」（20/20 断言通过） |
| 原型（5A/5B）交互验证 | `docs/prototype/` 静态原型（HTML/CSS/JS），使用隔离 Chrome 驱动验证 | 依据 `STEP-5A.md` / `STEP-5B.md` 验证表复跑 | 5A 76 项交互断言通过；5B 12 状态 228 布尔断言通过（详见下方证据索引） |

## 3. 持久验证证据索引（均在工作区内，不依赖系统临时目录）

> 所有正式证据归档在 `docs/test/evidence/M1/` 下（遵循长期证据归档约定，未获授权不改写历史目录字节）。`.gitignore` 忽略 `docs/test/evidence/**/*.png`，因此干净克隆下图片截图若需查看需按对应验证脚本复跑生成；JSON、日志、Markdown 报告均已纳入版本管理。

| 批次 / 目录 | 覆盖范围 | 代表性证据入口（可点击打开） |
|---|---|---|
| `docs/test/evidence/M1/M1-3-r2/` | 步骤 3 架构评审整改 B1–B4 / I1–I5 独立 Node 回归（11/11）、I1 沙箱自导航 Chrome 隔离验证、验收提交与生效快照 | 复跑脚本 `docs/test/evidence/M1/M1-3-r2/verification/run_regression.py`（代码路径）；[chrome-i1-result.json](evidence/M1/M1-3-r2/verification/chrome-i1-result.json)；[EVIDENCE-MANIFEST.json](evidence/M1/M1-3-r2/EVIDENCE-MANIFEST.json) |
| `docs/test/evidence/M1/M1-4-r1/`、`M1-4-r2/` | 步骤 4 任务拆解与开发计划验收材料快照与校验记录 | [project-dev-plan.md 当前计划](../plan/project-dev-plan.md)（历史快照见各目录 `manifest.json`） |
| `docs/test/evidence/M1/M1-5A-r1/`～`M1-5A-r3/` | 步骤 5A 三轮视觉原型与交互验证（`r1` 视觉未通过历史、`r2` 被取代留痕、`r3` 验收通过） | [accepted-snapshot manifest](evidence/M1/M1-5A-r3/accepted-snapshot/manifest.json)；`r3` 目录下视觉/交互对比度与零溢出报告（按 `STEP-5A.md` 索引） |
| `docs/test/evidence/M1/M1-5B-r1/`、`M1-5B-r2/` | 步骤 5B 状态矩阵、契约 v1.2 与模型/白名单验证（含 `r1` 首跑与失效留痕、`r2` 修复重验） | [t004-state-matrix-results.json](evidence/M1/M1-5B-r2/t004-state-matrix-results.json)、[5a-regression-results.json](evidence/M1/M1-5B-r2/5a-regression-results.json)、[t005-contract-check.json](evidence/M1/M1-5B-r2/t005-contract-check.json)、[t006-model-prefs-check.json](evidence/M1/M1-5B-r2/t006-model-prefs-check.json) |
| `docs/test/evidence/M1/M1-5C-r1/` | 5C 全部 21 个任务（`T-007`～`T-021`、`T-027`～`T-032`）验证报告、原型视觉核对、沙箱/流水线 Chrome 实测记录，以及 `M1-5C-r1` 验收提交快照与验收生效快照（均已验收通过） | [t007-verification.json](evidence/M1/M1-5C-r1/t007-verification.json)、[t027-verification.json](evidence/M1/M1-5C-r1/t027-verification.json)、[t032-verification.json](evidence/M1/M1-5C-r1/t032-verification.json)、[提交快照 manifest](evidence/M1/M1-5C-r1/submission-snapshot/manifest.json)、[生效快照 manifest](evidence/M1/M1-5C-r1/accepted-snapshot/manifest.json)（其余 `t008`～`t031` 报告同目录，逐项链接见 `STEP-5C.md` 验证表） |
| `docs/test/evidence/M1/M1-5D-r1/` | 5D 全部 12 个任务（`T-022`～`T-026`、`T-033`～`T-039`）验证报告、全量门控/真实端口冒烟/结构边界报告、L1/L2 复核报告（37/37）与 L3 验收结果，以及 `M1-5D-r1` 验收提交快照与验收生效快照（均已验收通过） | [m1-5d-verification.json](evidence/M1/M1-5D-r1/m1-5d-verification.json)、[t039-real-port-smoke.json](evidence/M1/M1-5D-r1/t039-real-port-smoke.json)、[acceptance-recheck-5d.json](evidence/M1/M1-5D-r1/acceptance-recheck-5d.json)、[acceptance-l3-result.json](evidence/M1/M1-5D-r1/acceptance-l3-result.json)、[提交快照 manifest](evidence/M1/M1-5D-r1/submission-snapshot/manifest.json) |
| `docs/test/evidence/M1/M1-5D-r2/` | `Bug-001` 方案 A 修复后的 5D 局部回退重验：`python -m app` 标准入口、真实子进程监听优先级与告警、全量 198/198 门控、动态端口冒烟与 `18080` 冲突不递增证据，及 `M1-5D-r2` 提交快照与验收生效快照（均已验收通过） | [m1-5d-r2-verification.json](evidence/M1/M1-5D-r2/m1-5d-r2-verification.json)、[acceptance-l3-result.json](evidence/M1/M1-5D-r2/acceptance-l3-result.json)、[提交快照 manifest](evidence/M1/M1-5D-r2/submission-snapshot/manifest.json)、[生效快照 manifest](evidence/M1/M1-5D-r2/accepted-snapshot/manifest.json)（门控脚本与原始日志在同目录 `scripts/`、`logs/`） |
| `docs/test/evidence/M1/M1-5C-r2/` | `Bug-002` 局部回退重验：StrictMode 在途健康请求同步重挂载先失败复现后转绿、全量 179/179 门控、Chrome 无痕 `ERR_ABORTED` 与徽标变绿实测，以及 `M1-5C-r2` 提交快照与验收生效快照（均已验收通过） | [browser-health-verify.json](evidence/M1/M1-5C-r2/browser-health-verify.json)、[修复前复现失败日志](evidence/M1/M1-5C-r2/logs/t019-bug002-repro-fail.log)、[全量 vitest 日志](evidence/M1/M1-5C-r2/logs/vitest-all.log)、[acceptance-l3-result.json](evidence/M1/M1-5C-r2/acceptance-l3-result.json)、[提交快照 manifest](evidence/M1/M1-5C-r2/submission-snapshot/manifest.json)、[生效快照 manifest](evidence/M1/M1-5C-r2/accepted-snapshot/manifest.json) |
| `docs/test/evidence/M1/url-slice-early-check/` | `T-026` URL 切片早期真实链路端到端验证（含首跑/中间轮失败原始输出留痕与最终通过报告） | [summary.json](evidence/M1/url-slice-early-check/summary.json)、[cdp-run-output.json](evidence/M1/url-slice-early-check/cdp-run-output.json)、[network-requests.json](evidence/M1/url-slice-early-check/network-requests.json) |
| `docs/test/evidence/M1/M1-3-r3/` | 2026-12-25 Vite 8 构建工具链升级与 `T-007` 重验全量证据（11 门控日志、负向 ESLint、无痕浏览器 dev/preview/5180、后端回归、不可变提交快照与终检） | [t007-r3-verification.json](evidence/M1/M1-3-r3/t007-r3-verification.json)、[gate-results.json](evidence/M1/M1-3-r3/gate-results.json)、[browser-running-5180.json](evidence/M1/M1-3-r3/browser-running-5180.json)、[final-audit.json](evidence/M1/M1-3-r3/final-audit.json)、[manifest.json](evidence/M1/M1-3-r3/submission-snapshot/manifest.json) |
| `docs/test/evidence/M1/M1-6-r1/` | 步骤 6 首次提交 `M1-6-r1`（L3 用户实测反馈 `Bug-004` 判为 `未通过`，全部快照与报告原字节保留留痕）：URL/文件/图片/导出/契约报告及提交快照 | [T-040 报告](evidence/M1/M1-6-r1/t040-url-integration-report.json)、[提交快照 manifest](evidence/M1/M1-6-r1/submission-snapshot/manifest.json)、[三方一致性核验](evidence/M1/M1-6-r1/submission-snapshot-verification.json) |
| `docs/test/evidence/M1/M1-6-r2/` | 步骤 6 生效整合实现基线 `M1-6-r2`（已验收通过，`已完成 + 已通过`，含 `Bug-004` 微信公众号/JS 占位隐藏正文揭示修复）：`Bug-004` 测试先行复现失败与转绿日志、微信 URL 双入口实测报告与截图、前后端全量门控日志及全部整合回归重跑报告、修订提交快照 | [微信实测报告](evidence/M1/M1-6-r2/wx-bug004-browser-verify.json)、[复现失败日志](evidence/M1/M1-6-r2/logs/bug004-repro-fail.log)、[转绿日志](evidence/M1/M1-6-r2/logs/bug004-repro-pass.log)、[T-040 报告](evidence/M1/M1-6-r2/t040-url-integration-report.json)、[T-041 报告](evidence/M1/M1-6-r2/t041-file-integration-report.json)、[导出落盘报告](evidence/M1/M1-6-r2/t042-export-flows-report.json)、[契约回归报告](evidence/M1/M1-6-r2/api-contract-regression-report.json)、[提交快照 manifest](evidence/M1/M1-6-r2/submission-snapshot/manifest.json)、[提交三方一致性核验](evidence/M1/M1-6-r2/submission-snapshot-verification.json)、[生效快照 manifest](evidence/M1/M1-6-r2/accepted-snapshot/manifest.json)、[L3 验收结果](evidence/M1/M1-6-r2/acceptance-l3-result.json) |

## 4. 缺陷记录与测试分工约定

- **缺陷分级与落点**：按 `SKILL.md` 原则 10.2，获准记录且需留痕的正式 Bug 写入 [bug-record.md](../debug/bug-record.md)，达到 L2 检索条件的同步维护 [bug-index.md](../debug/bug-index.md)；进入任务池、改变任务状态或影响里程碑时同步 `project-progress.md`。当前已登记 `Bug-001`（`W2M_HOST`/`W2M_PORT` 监听绑定偏差，已按方案 A 修复并验证通过，随步骤 5D 修订 `M1-5D-r2` 经用户 L3 验收通过正式闭环）、`Bug-002`（StrictMode 健康轮询，随 `M1-5C-r2` 验收通过）与 `Bug-003`（URL 抓取客户端取消断开后后端未取消抓取任务导致上游 TCP 空跑至 15s，已在步骤 6 `T-040` 内修复并经测试先行与双入口实测闭环，随步骤 6 `M1-6-r1` 待用户 L3 验收）。URL 切片窗口内与 5D 首轮任务内已在授权任务内即时修复并补单测回归的缺陷，按任务留痕在 `STEP-5C.md`/`STEP-5D.md` 验证记录中（未另编 Bug 编号）。
- **开发期轻量验证与步骤 8 边界**：开发期单任务验证、类型/lint/单测门控与早期切片检查点不要求为形式补建独立 `TC-XXX` 编号；步骤 8 整版测试则**必须先有 `test-plan.md` 与 `test-cases.md` 并固定版本再执行**，执行中不得为匹配实际结果修改预期。
- **快照引用规则**：在 `project-progress.md` 或 `STEP` 引用验证证据时优先使用仓库内相对 Markdown 链接指向持久归档文件；引用验收快照时按官方 `--verify-snapshots` 配对语法核对，不引用系统临时目录路径。
