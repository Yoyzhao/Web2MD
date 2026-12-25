# 候选诉求（TODO）

> 本文件按 `fullstack-general` `todo-template.md` 维护**需要独立复看的候选诉求与技术观察**（`TODO-XXX`）。
> - 本文件不是任务队列、不代表已承诺执行、不计入 `project-progress.md` 任务统计与完成率；条目默认**未评估、未授权开工**，转入正式执行须先完成适用评估与用户确认，关联 CHG 或任务 `T-XXX`。
> - 分工边界：已有任务内的剩余工作直接更新 progress/STEP（不在此重复登记）；用户临时想到、需要保留原话的后续想法在首次出现时另建 `user-todo.md`（当前尚未建立）；尚无任务承接的已授权执行遗留（当前无）在首次出现时另建 `agent-todo.md`。
> - 所有条目中的源码/日志结论均来自已执行验证记录，验证证据见对应链接。

| 编号 | 候选诉求（保留事实描述） | 来源 | 提出日期 | 影响与建议 | 解除条件 / 重评触发点 | 关联 CHG 或任务 | 状态 |
|---|---|---|---|---|---|---|---|
| TODO-001 | 任务列表在 Markdown 中的 `- [x]` 输出形态核查：Vite 8 升级浏览器冒烟探针发现，含 `<input type="checkbox" checked disabled>` 的列表项经当前 `smart` 流水线输出为普通列表文本 `-   已完成事项甲` 而非 `- [x]`（右栏预览使用自研任务列表 core rule 渲染）。已确认 Vite 7.3.8 基线与 Vite 8.4.6 输出逐字节一致（非本次升级回归），但具体是 Step 2 清洗/Turndown `taskListItems` 规则匹配条件还是预期设计口径尚未单独定位 | M1-3-r3 升级真实浏览器验证与仅建议域观察（[STEP-5C.md T-007 待验证线索](tasks/M1/STEP-5C.md#t-007)、[vite8-toolchain-upgrade-research.md](../tech/research/vite8-toolchain-upgrade-research.md) 第 5.4 节） | 2026-12-25 | 若 PRD `P0-4` 用例 5 等任务列表场景要求导出的 `.md` 保留 `- [x]` 任务语法，则当前导出结果在 `smart` 模式下可能不符合预期（尽管现有单测断言已通过）；建议后续在步骤 8 功能测试前先以最小探针单测定位到具体流水线环节，判定是契约误解还是实现偏差，再决定并入对应现有任务（如 `T-009`/`T-013` 相关规则所属任务）或按 CHG 处理，本轮不擅自改业务代码 | 完成最小复现定位并与冻结 PRD `P0-4` / `tech-arch.md` 第 5 节任务列表契约核对；如需用户判断产品口径则提请用户确认 | 待评估关联（候选归口：步骤 5C 流水线/Turndown 所属任务或步骤 8 `T-047` 用例前置核查） | 待评估 |
| TODO-002 | 首屏入口 JS 单 chunk 分包优化候选：Vite 8（及 Vite 7 基线）构建均提示 `Some chunks are larger than 500 kB after minification`，主入口 JS minified 约 775 KB（gzip 入口合计 `258,753 B`），当前已拆出 5 个 CodeMirror 动态分包；候选方向为评估用 Vite 8 `build.rolldownOptions.output.codeSplitting` 手工细分业务/供应商 chunk | M1-3-r3 构建产物实测（[dist-stats.json](../test/evidence/M1/M1-3-r3/dist-stats.json)、`gates/build.log`） | 2026-12-25 | 当前首屏 gzip 远低于 800 KB 预算（约 31.6%），不影响达标；若后续实测弱网首屏加载或长任务解析阻塞明显，手工分包可改善并行下载/缓存粒度，但过度分包会增加请求开销。仅建议项，本轮保持 `vite.config.ts` 零改动 | 步骤 8 `T-048` 性能测试（首屏加载/网络面板实测）或用户提出首屏加载优化诉求时重评收益 | 无（当前未建任务；性能验证归后续 `T-048`） | 待评估 |
| TODO-003 | 本机多版本 Node 环境下前端命令入口统一封装评估：本机 `D:\.nodejs\pnpm.exe` 独立二进制固定子进程使用 Node `v22.14.0`（缺 `createZstdDecompress` 致 Vitest 崩溃），非交互 Shell 默认 `node` 亦为 `22.14.0`；当前已在 `dev-info.md`、根 `README.md` 与 [项目部署文档](../deploy/项目部署文档.md) 中以 Node 24 经 corepack pnpm 的完整命令规避。候选方向为后续评估提供仓库级启动/测试辅助脚本（如 `scripts/` 下 PowerShell 脚本）自动定位 Node 24 并转发 pnpm 调用，减少长命令手敲出错 | M1-3-r3 工具链门控排障实证（[vite8-toolchain-upgrade-research.md](../tech/research/vite8-toolchain-upgrade-research.md) 第 2 节、[dev-info.md](../info/dev/dev-info.md) 第 4、11 节） | 2026-12-25 | 若每位开发者/Agent 都手敲长 corepack 路径命令容易漏写而误触 Node 22.14 崩溃；封装成短脚本可降低环境误用概率。但新增脚本也需维护并测试跨机器通用性（不同机器 Node 24 路径可能不同，不可硬编码唯一路径） | 用户明确要求提供一键启动/测试脚本，或后续步骤 6/7/8 频繁联调证明手工命令错误率高时重评；若采纳须按项目规则归档 `scripts/` 并同步 `dev-info.md` | 无（当前未建任务） | 待评估 |

## 已关闭记录

> 当前暂无已关闭条目。条目完成、转出为正式任务或经用户决定放弃时，将完整原行移入下表（保留原编号与原话），补填 `关闭日期` 与 `关闭依据`，不删除历史、不复用编号。

| 编号 | 候选诉求（保留原话） | 来源 | 提出日期 | 影响与建议 | 解除条件 / 重评触发点 | 关联 CHG 或任务 | 状态 | 关闭日期 | 关闭依据 |
|---|---|---|---|---|---|---|---|---|---|
