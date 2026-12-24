# 项目进度跟踪 — Web2MD

> 本文件是项目进度、阶段状态与验收结论的唯一权威入口。流程：`fullstack-general`（Skill 版本基线 `general-1.71.8`），工作模式：标准路径（未叠加托管授权）。

## 当前入口

| 交付线 / 版本 | 能试什么、从哪里进入 | 预期结果 | 已知限制 / 待决定事项 | 下一验收节点 | 依据 / 更新时间 |
|---|---|---|---|---|---|
| M1 / v1.0.0（未开始编码） | 尚无可运行应用；步骤 4 计划文档已产出：[project-dev-plan.md](project-dev-plan.md) 与 `docs/plan/tasks/M1/STEP-5A.md`～`STEP-9.md`（43 个任务卡）供审阅 | 审阅里程碑范围覆盖、43 个任务粒度/归属/依赖与验收计划是否满足预期，确认后作为后续 5A～9 的开发与验收拆解基线 | 处于步骤 4 `待验收 + 待结论`；**无业务代码可试用**，71 场景/性能/安全测试均未执行；待用户拍板：① 整阶段串行顺序（`5C→5D` 分别验收）编排；② 步骤 9 届时按门控提交适用性确认的编排原则 | 步骤 4（`M1-4-r1`）用户验收 | [M1-4-r1](#m1-4-r1)，更新于 2026-12-24 17:56（UTC+8） |

**Agent 接手**：先读 `docs/rules/project-rules.md` 与本页，再读 [project-dev-plan.md](project-dev-plan.md)、本页「任务池」及用户批准的下一步范围。**步骤 1-2 与步骤 3 已验收通过，步骤 4 已提交 `M1-4-r1` 等待用户验收**（锚点 [M1-4-r1](#m1-4-r1)，不可变提交快照位于 `docs/test/evidence/M1/M1-4-r1/submission-snapshot/`）。在用户明确给出步骤 4 验收通过结论并授权进入步骤 5A 前，**不得启动 5A、不得写业务源码、不得初始化 `web/package.json` 或 `server/pyproject.toml` 与锁文件**。若用户提出修改意见或验收不通过，按反馈修订任务卡后新建递增修订（如 `M1-4-r2`）重新提交验收，不覆盖历史结论。

## 待办与下一步总览

| 类型 | 编号 | 一句话 | 对下一步的影响 | 链接 |
|---|---|---|---|---|
| 阶段门控 | M1-4-r1 | 步骤 4 任务拆解与开发计划已提交用户验收，等待用户给出结论与进入 5A 指令 | 阻塞步骤 5A 及所有下游开发阶段启动；用户验收通过并明确授权进入 5A 后从 `T-001` 开始执行 | [M1-4-r1](#m1-4-r1) |
| 任务 | T-001 | 设计 Token、色彩对比度与基础组件样式原型（步骤 5A 第 1 个任务，共 43 个待开发任务详见任务总表） | 前置未满足（待步骤 4 验收通过与 5A 启动授权）；满足后作为 5A 首个任务启动 | [详情](#t-001-调度) |

---

## 项目概览

| 项目名称 | Web2MD（HTML / 网页转 Markdown 对比工具） |
|---------|-----------|
| 项目拓扑 | 分离式（前端 TypeScript + 浏览器内 Turndown；后端 Python 轻量 API 负责 URL 抓取与本地网页文件解析） |
| 开始日期 | 2026-12-23（UTC+8） |
| 预计结束 | 待定（不预设无依据日历日期，按任务依赖顺序与阶段验收门控推进） |
| 交付基线 | 无（首轮开发；前置已验收基线为 PRD v0.7 与技术架构 v1.1） |
| 最后更新 | 2026-12-24 17:56（UTC+8） |

## 里程碑概览

- [ ] **M1** Web2MD 核心转换与对比导出工具 — 候选版本：v1.0.0（步骤 3 已验收确认基线）；预计完成日期：待定

## 阶段推进概览

| 阶段/切片 | 名称 | 状态 | 验收状态 | 当前修订或依据 |
|----------|------|------|---------|----------------|
| 1-2 | PRD | 已完成 | 已通过 | [M1-1-2-r7](#m1-1-2-r7)（PRD v0.7 定稿冻结，2026-12-23 用户明确“验收通过，进入步骤3”） |
| 3 | 技术架构 | 已完成 | 已通过 | [M1-3-r2](#m1-3-r2)（2026-12-24 14:04 用户明确“验收通过，确认四项推荐”） |
| 4 | 任务拆解 | 待验收 | 待结论 | [M1-4-r1](#m1-4-r1)（2026-12-24 提交任务拆解与开发计划验收） |
| 5A | 前端原型 | 待启动 | 未提交 | |
| 5B | 前端细化/契约 | 待启动 | 未提交 | |
| 5C | 前端实现 | 待启动 | 未提交 | |
| 5D | 后端实现 | 待启动 | 未提交 | |
| 6 | 整合 | 待启动 | 未提交 | |
| 7 | 联调 | 待启动 | 未提交 | |
| 8 | 测试 | 待启动 | 未提交 | |
| 9 | 部署 | 待启动 | 未提交 | |

## 阶段/切片验收记录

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
- **提交事件**：2026-12-24 17:56（UTC+8）在完成 `project-dev-plan.md`、8 个 `STEP` 阶段入口（43 个任务卡）与任务池/模块索引编制、通过全部官方脚本与自写终检并生成 `docs/test/evidence/M1/M1-4-r1/submission-snapshot/` 不可变持久快照后，首次提交步骤 4 任务拆解与开发计划验收；阶段 4 状态置为 `待验收 + 待结论`。按标准路径停在步骤 4 完成点，**不自动进入步骤 5A 或任何编码/依赖初始化工作**。

---

## 用户确认记录

| 日期时间 | 事项 | 类型（不适用/豁免/基线/变更/托管授权/有条件通过） | 结论 | 依据（一句话） |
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

---

## 任务池

> 本任务池是任务状态、负责人、优先级、调度依赖与验收引用的唯一权威来源。正常流转按 `待开发 → 开发中 → 已完成`；阶段验收结论只在上方「阶段/切片验收记录」维护。
> 当前里程碑 M1 共拆解 **43** 个任务（`T-001`～`T-043`），按 8 个执行阶段归属（`M1/5A`～`M1/9`），单 Agent（负责人固定 `main`，`multi_agent: false`）串行执行；任务在所属阶段内按「顺序/并行条件」依次推进。

### 任务总表

| 任务ID | 名称 | 阶段/切片 | 状态 | 优先级 | 负责人 | 调度详情 |
|--------|------|-----------|------|--------|--------|----------|
| T-001 | 设计 Token、色彩对比度与基础组件样式原型 | M1/5A | 待开发 | P0 | main | [详情](#t-001-调度) |
| T-002 | 工作台总体布局、三输入区、工具栏与高级设置抽屉原型 | M1/5A | 待开发 | P0 | main | [详情](#t-002-调度) |
| T-003 | 左右对比、三色标记、点选操作条、漏斗弹层与确认弹窗交互原型 | M1/5A | 待开发 | P0 | main | [详情](#t-003-调度) |
| T-004 | 全量状态矩阵、异常恢复与点选原子交互细化 | M1/5B | 待开发 | P0 | main | [详情](#t-004-调度) |
| T-005 | 字段级共享契约、zod 边界与错误/警告映射冻结 | M1/5B | 待开发 | P0 | main | [详情](#t-005-调度) |
| T-006 | 沙箱、预览构造、点选覆盖层与编辑器接口冻结核对及 5B 汇总 | M1/5B | 待开发 | P0 | main | [详情](#t-006-调度) |
| T-007 | 前端子项目初始化、精确依赖锁文件与供应链/静态边界门控 | M1/5C | 待开发 | P0 | main | [详情](#t-007-调度) |
| T-008 | 领域类型、zod 契约模型、集中常量与 4 个内置示例数据 | M1/5C | 待开发 | P0 | main | [详情](#t-008-调度) |
| T-009 | 离屏沙箱 DOM 宿主、StyleProbe 样式快照与流水线 Step 0（基准与 uid） | M1/5C | 待开发 | P0 | main | [详情](#t-009-调度) |
| T-010 | 流水线 Step 1 源信息抢救与 Step 2 基础清洗（含 tabMeta 快照与 checkbox 豁免） | M1/5C | 待开发 | P0 | main | [详情](#t-010-调度) |
| T-011 | 流水线 Step 3 代码块规范化与折叠正文恢复（防重复签名预检） | M1/5C | 待开发 | P0 | main | [详情](#t-011-调度) |
| T-012 | 流水线 Step 4 范围决策（锁定 uid 取 workDoc、B1 空基准防污染、B2 主标题唯一与三档模式） | M1/5C | 待开发 | P0 | main | [详情](#t-012-调度) |
| T-013 | 流水线 Step 5–6 去噪、Tab 策略、仅自身根豁免（B4）与排除规则保护 | M1/5C | 待开发 | P0 | main | [详情](#t-013-调度) |
| T-014 | 流水线 Step 7–8 净化、三段漏斗、`removedRegions`、登录墙/截断启发式与 `runPipeline` 串联 | M1/5C | 待开发 | P0 | main | [详情](#t-014-调度) |
| T-015 | Turndown 实例工厂与自定义正确性规则（表格/删除线/代码/公式/去图片/空链接） | M1/5C | 待开发 | P0 | main | [详情](#t-015-调度) |
| T-016 | 出处块 `metadata` 精准替换与图片 token 词法映射 `images` 模块 | M1/5C | 待开发 | P0 | main | [详情](#t-016-调度) |
| T-017 | Markdown 消毒渲染 `render`、沙箱/预览构造与转换门面 `core/engine` | M1/5C | 待开发 | P0 | main | [详情](#t-017-调度) |
| T-018 | 导出器 `core/export`（存活终检/ZIP/单 HTML/目录直写/下载）与白名单偏好 `prefs` | M1/5C | 待开发 | P0 | main | [详情](#t-018-调度) |
| T-019 | API 请求封装、会话 `sessionReducer`/`sessionController` 与 5C Mock 适配器 | M1/5C | 待开发 | P0 | main | [详情](#t-019-调度) |
| T-020 | 输入区、配置工具栏、高级设置抽屉、导出确认与状态反馈组件实现 | M1/5C | 待开发 | P0 | main | [详情](#t-020-调度) |
| T-021 | 左右对比、CodeMirror 懒加载、三色标记、点选器与工作台页面组装（5C Mock 闭环） | M1/5C | 待开发 | P0 | main | [详情](#t-021-调度) |
| T-022 | 后端 `pyproject.toml`/`uv.lock` 初始化与依赖审计及 Ruff/mypy/pytest 门禁 | M1/5D | 待开发 | P0 | main | [详情](#t-022-调度) |
| T-023 | 后端配置 `Settings`、限额常量、脱敏结构化日志与 Pydantic DTO 模型 | M1/5D | 待开发 | P0 | main | [详情](#t-023-调度) |
| T-024 | URL/IP SSRF 防线与固定已验证 IP 出站传输（`pinned_http`） | M1/5D | 待开发 | P0 | main | [详情](#t-024-调度) |
| T-025 | 编码嗅探 `charset_sniff`、URL 抓取服务 `fetch_service` 与 API-2 路由 | M1/5D | 待开发 | P0 | main | [详情](#t-025-调度) |
| T-026 | 受控临时资源存储 `TempStore`（原子落盘、单调时钟 TTL、三重清理与缓存安全索引） | M1/5D | 待开发 | P0 | main | [详情](#t-026-调度) |
| T-027 | ZIP/MHTML 安全解析规则、文件解析服务 `file_parse_service` 与 API-3 路由 | M1/5D | 待开发 | P0 | main | [详情](#t-027-调度) |
| T-028 | 图片魔数/SVG 安全校验、批量下载服务 `image_service` 与 API-4 路由 | M1/5D | 待开发 | P0 | main | [详情](#t-028-调度) |
| T-029 | 健康检查、受控资源读取、安全中间件、CORS、SPA 同源托管与 `main.py` 生命周期装配 | M1/5D | 待开发 | P0 | main | [详情](#t-029-调度) |
| T-030 | `.env.example` 配置示例、后端全量质量门控、安全回归与真实端口运行冒烟 | M1/5D | 待开发 | P0 | main | [详情](#t-030-调度) |
| T-031 | 真实 HTTP 适配器绑定、URL 抓取整合与后端健康状态联动 | M1/6 | 待开发 | P0 | main | [详情](#t-031-调度) |
| T-032 | 文件上传解析与包内资源 `previewUrl`/`resolvedUrl` 全链路对接 | M1/6 | 待开发 | P0 | main | [详情](#t-032-调度) |
| T-033 | 图片本地下载双模式、受控字节拉取与四种导出通道真实接口整合及契约回归 | M1/6 | 待开发 | P0 | main | [详情](#t-033-调度) |
| T-034 | 跨模块主链路真实浏览器系统联调（URL、点选、三色、图片双模式与导出） | M1/7 | 待开发 | P0 | main | [详情](#t-034-调度) |
| T-035 | 异常降级、请求竞态、资源过期与服务重启恢复跨模块联调 | M1/7 | 待开发 | P0 | main | [详情](#t-035-调度) |
| T-036 | 制定系统测试计划 `test-plan.md` 与全量测试用例 `test-cases.md` | M1/8 | 待开发 | P0 | main | [详情](#t-036-调度) |
| T-037 | 固化 H-18 基准样本与人工标注集及独立解析器回读工具链 | M1/8 | 待开发 | P0 | main | [详情](#t-037-调度) |
| T-038 | 执行 71 个 Given/When/Then 全量功能/边界/异常测试与导出独立解析器回读 | M1/8 | 待开发 | P0 | main | [详情](#t-038-调度) |
| T-039 | 执行北极星指标、性能、容量、并发与资源占用测试 | M1/8 | 待开发 | P0 | main | [详情](#t-039-调度) |
| T-040 | 执行专项安全与隐私测试（SSRF/CSRF-CORS/XSS 沙箱/压缩炸弹/SVG/路径遍历/日志脱敏） | M1/8 | 待开发 | P0 | main | [详情](#t-040-调度) |
| T-041 | 缺陷闭环、整版全量回归与测试报告 `test-report.md` 汇总归档 | M1/8 | 待开发 | P0 | main | [详情](#t-041-调度) |
| T-042 | 编写本地运行与部署说明文档 `docs/deploy/项目部署文档.md` | M1/9 | 待开发 | P0 | main | [详情](#t-042-调度) |
| T-043 | 步骤 9 适用性核对、本地单端口运行交付实操验证与 M1 最终交付验收 | M1/9 | 待开发 | P0 | main | [详情](#t-043-调度) |

<a id="t-001-调度"></a>
### T-001 调度

- **拓扑 / 来源**：分离式 / PRD
- **影响位置**：前端/原型：`docs/prototype/styles.css`、`docs/prototype/tokens.html`、`docs/prototype/design-spec.md`（新建原型资产，非生产代码）；模型/存储/数据：设计 token CSS 自定义属性（纯原型静态文件）
- **依赖任务/契约**：无任务前置（上游基线为已验收 PRD v0.7 与 tech-arch v1.1）。契约依据：PRD 6.2、3.3、NFR 3.3 与 `project-rules.md` 术语表。
- **顺序/并行条件**：本阶段串行第 1 个任务，先行完成 token 基线供 T-002、T-003 直接引用 `styles.css`。 项目 `multi_agent: false`，单 Agent 串行执行，无并行派发。
- **阶段任务文档**：[STEP-5A.md 中 T-001 章节](tasks/M1/STEP-5A.md#t-001)
- **预期产出 / 实际产出 / 验证证据**：预期产出：`docs/prototype/styles.css`、`docs/prototype/tokens.html`、`docs/prototype/design-spec.md`（视觉与 token 章节）、`docs/test/evidence/M1/M1-5A-r1/` 下对比度报告与截图；实际产出：未产生（待开发）；验证证据：未验证（步骤 4 计划阶段尚未执行；执行后归档至 `docs/test/evidence/M1/M1-5A-r1/` 并在所属阶段 STEP「验证与验收」回填实际证据链接）
- **阻塞 / 下一步**：前置已满足（步骤 4 验收通过后启动 5A 即解锁）/ 第一步：建立 `styles.css` token 变量与对比度核算脚本。
- **正式验收记录**：未提交（归属步骤 5A 阶段整体验收；该阶段提交修订时在上方「阶段/切片验收记录」建立链接，此处不另填用户结论）

<a id="t-002-调度"></a>
### T-002 调度

- **拓扑 / 来源**：分离式 / PRD
- **影响位置**：前端/原型：`docs/prototype/index.html`、`docs/prototype/styles.css`、`docs/prototype/design-spec.md`；服务端/API：无（表单字段名对照 API 契约标注于 `design-spec.md`）；模型/存储/数据：原型内模拟表单状态（纯前端静态原型 JS，不写 `localStorage` 真实业务数据）
- **依赖任务/契约**：T-001（复用其 CSS 变量与基础组件样式）；契约参考 `api-contract.md` 第 4、5 节参数枚举。
- **顺序/并行条件**：5A 串行第 2 个任务，必须在 T-001 完成后开始。 项目 `multi_agent: false`，单 Agent 串行执行，无并行派发。
- **阶段任务文档**：[STEP-5A.md 中 T-002 章节](tasks/M1/STEP-5A.md#t-002)
- **预期产出 / 实际产出 / 验证证据**：预期产出：`docs/prototype/index.html`（布局骨架与输入/工具条部分）、`docs/prototype/styles.css`（布局增量）、`docs/prototype/design-spec.md`（布局与组件映射章节）；实际产出：未产生（待开发）；验证证据：未验证（步骤 4 计划阶段尚未执行；执行后归档至 `docs/test/evidence/M1/M1-5A-r1/` 并在所属阶段 STEP「验证与验收」回填实际证据链接）
- **阻塞 / 下一步**：前置 T-001 未完成前不启动（同阶段串行）/ 启动第一步：复制 token 样式并搭建 `index.html` 顶部与输入骨架。
- **正式验收记录**：未提交（归属步骤 5A 阶段整体验收；该阶段提交修订时在上方「阶段/切片验收记录」建立链接，此处不另填用户结论）

<a id="t-003-调度"></a>
### T-003 调度

- **拓扑 / 来源**：分离式 / PRD
- **影响位置**：前端/原型：`docs/prototype/index.html`、`docs/prototype/app.js`、`docs/prototype/styles.css`、`docs/prototype/design-spec.md`；模型/存储/数据：原型内置演示数据常量（仅驻留原型页面内存）
- **依赖任务/契约**：T-001、T-002（5A 前序原型产物）；参考 `tech-arch.md` 第 7 章与 `api-contract.md` 数据字典 `QualityWarning`。
- **顺序/并行条件**：5A 串行第 3 个任务（阶段收尾任务），T-001、T-002 完成后执行；全部完成后提交 5A 阶段验收（不自动进入 5B）。 项目 `multi_agent: false`，单 Agent 串行执行，无并行派发。
- **阶段任务文档**：[STEP-5A.md 中 T-003 章节](tasks/M1/STEP-5A.md#t-003)
- **预期产出 / 实际产出 / 验证证据**：预期产出：`docs/prototype/index.html`（完整 5A 原型页）、`docs/prototype/app.js`、`docs/prototype/design-spec.md`（5A 完整版）、`docs/test/evidence/M1/M1-5A-r1/` 全流程走查截图与记录；实际产出：未产生（待开发）；验证证据：未验证（步骤 4 计划阶段尚未执行；执行后归档至 `docs/test/evidence/M1/M1-5A-r1/` 并在所属阶段 STEP「验证与验收」回填实际证据链接）
- **阻塞 / 下一步**：前置 T-001、T-002 未完成前不启动 / 启动第一步：在 `index.html` 搭建左右对比容器与覆盖标记层。
- **正式验收记录**：未提交（归属步骤 5A 阶段整体验收；该阶段提交修订时在上方「阶段/切片验收记录」建立链接，此处不另填用户结论）

<a id="t-004-调度"></a>
### T-004 调度

- **拓扑 / 来源**：分离式 / PRD
- **影响位置**：前端/原型：`docs/prototype/index.html`、`docs/prototype/app.js`、`docs/prototype/design-spec.md`；服务端/API：无（消费契约字段说明，正式映射归 T-005）；模型/存储/数据：原型状态切换内存模型（对应未来 `SessionState` 切片草图写入 `design-spec.md`）
- **依赖任务/契约**：步骤 5A 已验收通过（`project-progress.md` 5A 行为 `已完成 + 已通过`）；T-001～T-003 原型产物。
- **顺序/并行条件**：5B 串行第 1 个任务，5A 整阶段验收通过后启动；与 T-005 串行（先定交互状态再定字段级错误/契约映射）。 项目 `multi_agent: false`，单 Agent 串行执行，无并行派发。
- **阶段任务文档**：[STEP-5B.md 中 T-004 章节](tasks/M1/STEP-5B.md#t-004)
- **预期产出 / 实际产出 / 验证证据**：预期产出：`docs/prototype/` 5B 交互定稿原型、`docs/prototype/design-spec.md`（状态矩阵详表与选择器生命周期对照表）、`docs/test/evidence/M1/M1-5B-r1/` 12 状态截图；实际产出：未产生（待开发）；验证证据：未验证（步骤 4 计划阶段尚未执行；执行后归档至 `docs/test/evidence/M1/M1-5B-r1/` 并在所属阶段 STEP「验证与验收」回填实际证据链接）
- **阻塞 / 下一步**：前置步骤 5A 验收通过未满足前不启动 / 启动第一步：编写 `design-spec.md` 12 行状态矩阵详表。
- **正式验收记录**：未提交（归属步骤 5B 阶段整体验收；该阶段提交修订时在上方「阶段/切片验收记录」建立链接，此处不另填用户结论）

<a id="t-005-调度"></a>
### T-005 调度

- **拓扑 / 来源**：分离式 / PRD
- **影响位置**：前端/原型：`docs/prototype/design-spec.md`（错误/警告视图映射章节）；服务端/API：`docs/tech/api-contract.md`（原地增补 5B 字段级细化章节与冻结版本说明）、`docs/tech/INDEX.md`（版本/说明同步）；模型/存储/数据：共享字段约束与 `zod` schema 规格（文档级冻结，5C T-008 落为 `types/` 代码）
- **依赖任务/契约**：步骤 5A 验收通过；T-004 交互与恢复动作定稿；`api-contract.md` v1.1 与数据字典。
- **顺序/并行条件**：5B 串行第 2 个任务，在 T-004 之后、T-006 之前执行；契约冻结结论在 5B 整阶段验收通过后正式生效。 项目 `multi_agent: false`，单 Agent 串行执行，无并行派发。
- **阶段任务文档**：[STEP-5B.md 中 T-005 章节](tasks/M1/STEP-5B.md#t-005)
- **预期产出 / 实际产出 / 验证证据**：预期产出：`docs/tech/api-contract.md`（v1.2，含 5B 字段级细化章节）、`docs/tech/INDEX.md`、`docs/prototype/design-spec.md`（契约消费说明）、`docs/test/evidence/M1/M1-5B-r1/` 字段核对与差异比对报告；实际产出：未产生（待开发）；验证证据：未验证（步骤 4 计划阶段尚未执行；执行后归档至 `docs/test/evidence/M1/M1-5B-r1/` 并在所属阶段 STEP「验证与验收」回填实际证据链接）
- **阻塞 / 下一步**：前置 T-004 未完成前不启动 / 启动第一步：运行脚本提取数据字典与错误码清单并生成核对基线。
- **正式验收记录**：未提交（归属步骤 5B 阶段整体验收；该阶段提交修订时在上方「阶段/切片验收记录」建立链接，此处不另填用户结论）

<a id="t-006-调度"></a>
### T-006 调度

- **拓扑 / 来源**：分离式 / PRD
- **影响位置**：前端/原型：`docs/prototype/design-spec.md`（前端模块公开接口与沙箱契约冻结章节）；服务端/API：无改动（仅只读核对与 T-005 字段契约交叉一致）；模型/存储/数据：前端模块接口签名规格（文档级冻结，5C 落为 TS 类型）
- **依赖任务/契约**：T-004、T-005（5B 前两项任务完成）；`tech-arch.md` 2.3/7.1～7.3/15.2 与 `api-contract.md` v1.2。
- **顺序/并行条件**：5B 串行收尾任务（第 3 个），在 T-004、T-005 完成后执行；完成后提交 5B 阶段验收，未经用户通过不得进入 5C。 项目 `multi_agent: false`，单 Agent 串行执行，无并行派发。
- **阶段任务文档**：[STEP-5B.md 中 T-006 章节](tasks/M1/STEP-5B.md#t-006)
- **预期产出 / 实际产出 / 验证证据**：预期产出：`docs/prototype/design-spec.md`（前端公开接口契约与 5B 冻结清单章节）、`docs/test/evidence/M1/M1-5B-r1/` 沙箱真值表与 5B 一致性核对报告；实际产出：未产生（待开发）；验证证据：未验证（步骤 4 计划阶段尚未执行；执行后归档至 `docs/test/evidence/M1/M1-5B-r1/` 并在所属阶段 STEP「验证与验收」回填实际证据链接）
- **阻塞 / 下一步**：前置 T-004、T-005 未完成前不启动 / 启动第一步：编写 4 组接口签名表与 16 组沙箱布尔真值表。
- **正式验收记录**：未提交（归属步骤 5B 阶段整体验收；该阶段提交修订时在上方「阶段/切片验收记录」建立链接，此处不另填用户结论）

<a id="t-007-调度"></a>
### T-007 调度

- **拓扑 / 来源**：分离式 / PRD
- **影响位置**：前端/原型：`web/index.html`、`web/src/main.tsx`（最小挂载占位）、`web/src/vite-env.d.ts`；服务端/API：`web/vite.config.ts` 开发代理 `/api` → `http://127.0.0.1:18080`（`changeOrigin: false`）；模型/存储/数据：`web/package.json`、`web/pnpm-lock.yaml`（本任务首次生成锁文件）
- **依赖任务/契约**：步骤 5B 已验收通过（共享契约与视觉基线冻结）+ 本任务步骤 4 计划已通过；权威依据 `dev-info.md` 2.2 与 `ADR-001`。
- **顺序/并行条件**：5C 串行第 1 个任务（基础设施硬前提，按排序裁决最优先）；仅在 5C 阶段准入通过后启动，完成后解锁 T-008。 项目 `multi_agent: false`，单 Agent 串行执行，无并行派发。
- **阶段任务文档**：[STEP-5C.md 中 T-007 章节](tasks/M1/STEP-5C.md#t-007)
- **预期产出 / 实际产出 / 验证证据**：预期产出：`web/package.json`、`web/pnpm-lock.yaml`、`web/pnpm-workspace.yaml`、`web/vite.config.ts`、`web/tsconfig.json`、`web/eslint.config.mjs`、`web/index.html`、`web/src/types/turndown-plugin-gfm.d.ts`、`web/src/main.tsx`（占位）；实际产出：未产生（待开发）；验证证据：未验证（步骤 4 计划阶段尚未执行；执行后归档至 `docs/test/evidence/M1/M1-5C-r1/` 并在所属阶段 STEP「验证与验收」回填实际证据链接）
- **阻塞 / 下一步**：前置步骤 4 与 5A、5B 验收通过未满足前不启动 / 启动第一步：解析核对精确依赖集合清单并写 `package.json` 与 `pnpm-workspace.yaml`。
- **正式验收记录**：未提交（归属步骤 5C 阶段整体验收；该阶段提交修订时在上方「阶段/切片验收记录」建立链接，此处不另填用户结论）

<a id="t-008-调度"></a>
### T-008 调度

- **拓扑 / 来源**：分离式 / PRD
- **影响位置**：服务端/API：`web/src/types/api.ts` 与后端 `/api/v1` 线上 `camelCase` JSON 结构一一对应；模型/存储/数据：`web/src/types/models.ts`（内存模型与 zod 契约）、`web/src/core/constants.ts`
- **依赖任务/契约**：T-007（工程与 `zod` 依赖就绪）；契约 `api-contract.md` v1.2 数据字典与第 4 节常量表、`tech-arch.md` 5.2/8 章。
- **顺序/并行条件**：5C 串行第 2 个任务，T-007 验收（任务级自检）通过后立即执行，是所有核心模块的前置。 项目 `multi_agent: false`，单 Agent 串行执行，无并行派发。
- **阶段任务文档**：[STEP-5C.md 中 T-008 章节](tasks/M1/STEP-5C.md#t-008)
- **预期产出 / 实际产出 / 验证证据**：预期产出：`web/src/types/models.ts`、`web/src/types/api.ts`、`web/src/core/constants.ts`、`web/src/core/samples/index.ts`（及分文件示例常量）、`web/src/types/models.test.ts`、`web/src/core/constants.test.ts`；实际产出：未产生（待开发）；验证证据：未验证（步骤 4 计划阶段尚未执行；执行后归档至 `docs/test/evidence/M1/M1-5C-r1/` 并在所属阶段 STEP「验证与验收」回填实际证据链接）
- **阻塞 / 下一步**：前置 T-007 未完成前不启动 / 启动第一步：编写 `types/api.ts` 的 `zod` schema 并写边界解析测试。
- **正式验收记录**：未提交（归属步骤 5C 阶段整体验收；该阶段提交修订时在上方「阶段/切片验收记录」建立链接，此处不另填用户结论）

<a id="t-009-调度"></a>
### T-009 调度

- **拓扑 / 来源**：分离式 / PRD
- **影响位置**：前端/原型：无（`domHost` 挂载到 `document.body` 下离屏不可见且 `aria-hidden` 的容器，不干扰主页面布局）；模型/存储/数据：内存 DOM `sourceDoc`/`workDoc` 与 `uid` 映射（不写入 HTML 字符串输出之外的持久存储，Step 7 清除属性）
- **依赖任务/契约**：T-007（`web` 工程与 Vitest）、T-008（类型与常量）；契约 `tech-arch.md` 2.3/4.1/4.2 与项目规则 3 节。
- **顺序/并行条件**：5C 串行第 3 个任务，T-008 完成后执行；所有涉及计算样式的 Step 3/5 任务必须等本任务 `styleProbe` 接口可用。 项目 `multi_agent: false`，单 Agent 串行执行，无并行派发。
- **阶段任务文档**：[STEP-5C.md 中 T-009 章节](tasks/M1/STEP-5C.md#t-009)
- **预期产出 / 实际产出 / 验证证据**：预期产出：`web/src/core/domHost.ts`、`web/src/core/styleProbe.ts`、`web/src/core/pipeline/securityHtml.ts`、`web/src/core/pipeline/step0Base.ts`、`web/src/core/pipeline/types.ts`、`web/src/core/domHost.test.ts`（或拆分单测文件）；实际产出：未产生（待开发）；验证证据：未验证（步骤 4 计划阶段尚未执行；执行后归档至 `docs/test/evidence/M1/M1-5C-r1/` 并在所属阶段 STEP「验证与验收」回填实际证据链接）
- **阻塞 / 下一步**：前置 T-007、T-008 未完成前不启动 / 启动第一步：实现 `styleProbe.ts` 接口与快照注入测试替身。
- **正式验收记录**：未提交（归属步骤 5C 阶段整体验收；该阶段提交修订时在上方「阶段/切片验收记录」建立链接，此处不另填用户结论）

<a id="t-010-调度"></a>
### T-010 调度

- **拓扑 / 来源**：分离式 / PRD
- **影响位置**：前端/原型：无（纯 DOM 转换模块）；模型/存储/数据：`workDoc` DOM 修改；`PipelineContext` 增加 `tabMeta`、`mathCount`、`removedIframes` 计数与排除元数据
- **依赖任务/契约**：T-009（`workDoc`/`styleProbe`/`uid` 上下文）；T-008 常量与类型。
- **顺序/并行条件**：5C 串行第 4 个任务，T-009 完成后执行；必须在 Step 3/4/5 之前完成。 项目 `multi_agent: false`，单 Agent 串行执行，无并行派发。
- **阶段任务文档**：[STEP-5C.md 中 T-010 章节](tasks/M1/STEP-5C.md#t-010)
- **预期产出 / 实际产出 / 验证证据**：预期产出：`web/src/core/pipeline/step1Extract.ts`、`web/src/core/pipeline/step2Sanitize.ts`、`web/src/core/pipeline/step1Step2.test.ts`；实际产出：未产生（待开发）；验证证据：未验证（步骤 4 计划阶段尚未执行；执行后归档至 `docs/test/evidence/M1/M1-5C-r1/` 并在所属阶段 STEP「验证与验收」回填实际证据链接）
- **阻塞 / 下一步**：前置 T-009 未完成前不启动 / 启动第一步：实现 `step1Extract.ts` 公式提取与单测。
- **正式验收记录**：未提交（归属步骤 5C 阶段整体验收；该阶段提交修订时在上方「阶段/切片验收记录」建立链接，此处不另填用户结论）

<a id="t-011-调度"></a>
### T-011 调度

- **拓扑 / 来源**：分离式 / PRD
- **影响位置**：模型/存储/数据：`workDoc` DOM 与 `ctx.restoredRootUids: Set<string>`（内存集合，Step 7 清理 DOM 属性）
- **依赖任务/契约**：T-010（Step 1/2 完成、`workDoc` 保留 `<style>`）；T-009 `styleProbe`。
- **顺序/并行条件**：5C 串行第 5 个任务，在 T-010 之后、T-012 之前执行（折叠必须先于隐藏过滤和范围裁剪恢复）。 项目 `multi_agent: false`，单 Agent 串行执行，无并行派发。
- **阶段任务文档**：[STEP-5C.md 中 T-011 章节](tasks/M1/STEP-5C.md#t-011)
- **预期产出 / 实际产出 / 验证证据**：预期产出：`web/src/core/pipeline/step3CodeFold.ts`、`web/src/core/pipeline/step3CodeFold.test.ts`；实际产出：未产生（待开发）；验证证据：未验证（步骤 4 计划阶段尚未执行；执行后归档至 `docs/test/evidence/M1/M1-5C-r1/` 并在所属阶段 STEP「验证与验收」回填实际证据链接）
- **阻塞 / 下一步**：前置 T-010 未完成前不启动 / 启动第一步：实现代码容器特征识别与行号清理单测。
- **正式验收记录**：未提交（归属步骤 5C 阶段整体验收；该阶段提交修订时在上方「阶段/切片验收记录」建立链接，此处不另填用户结论）

<a id="t-012-调度"></a>
### T-012 调度

- **拓扑 / 来源**：分离式 / PRD
- **影响位置**：模型/存储/数据：`PipelineContext.scopeRoot: Element`、`effectiveContentMode`、`includeSelector` 生效解析结果、`QualityWarning[]` 累积
- **依赖任务/契约**：T-011（Step 3 完成）；T-008 常量；`@mozilla/readability@0.6.0`（T-007 已装）。
- **顺序/并行条件**：5C 串行第 6 个任务，T-011 完成后执行；依赖 T-010/T-011 已验证的清洗成果。 项目 `multi_agent: false`，单 Agent 串行执行，无并行派发。
- **阶段任务文档**：[STEP-5C.md 中 T-012 章节](tasks/M1/STEP-5C.md#t-012)
- **预期产出 / 实际产出 / 验证证据**：预期产出：`web/src/core/pipeline/step4Scope.ts`、`web/src/core/pipeline/step4Scope.test.ts`；实际产出：未产生（待开发）；验证证据：未验证（步骤 4 计划阶段尚未执行；执行后归档至 `docs/test/evidence/M1/M1-5C-r1/` 并在所属阶段 STEP「验证与验收」回填实际证据链接）
- **阻塞 / 下一步**：前置 T-011 未完成前不启动 / 启动第一步：实现 `prepareDocForReadability` 与 B1 单测。
- **正式验收记录**：未提交（归属步骤 5C 阶段整体验收；该阶段提交修订时在上方「阶段/切片验收记录」建立链接，此处不另填用户结论）

<a id="t-013-调度"></a>
### T-013 调度

- **拓扑 / 来源**：分离式 / PRD
- **影响位置**：前端/原型：无（输出警告与提示数据供 UI 展示 Tab 保留提示）；模型/存储/数据：`scopeRoot` 内 DOM 删除、临时根豁免属性、`removedRegions` 条目（含 `excludeSelector` 关联点选规则的选择器供红色标记点击删除）
- **依赖任务/契约**：T-012（`scopeRoot` 与 `restoreRawImgSrc`）、T-010（`tabMeta`）、T-009（`styleProbe`）均完成。
- **顺序/并行条件**：5C 串行第 7 个任务，在 T-012 之后执行；Step 5①→②→③→④ 与 Step 6 顺序在模块内固定不可倒置。 项目 `multi_agent: false`，单 Agent 串行执行，无并行派发。
- **阶段任务文档**：[STEP-5C.md 中 T-013 章节](tasks/M1/STEP-5C.md#t-013)
- **预期产出 / 实际产出 / 验证证据**：预期产出：`web/src/core/pipeline/step5Denoise.ts`、`web/src/core/pipeline/step6Exclude.ts`、`web/src/core/pipeline/step5Step6.test.ts`；实际产出：未产生（待开发）；验证证据：未验证（步骤 4 计划阶段尚未执行；执行后归档至 `docs/test/evidence/M1/M1-5C-r1/` 并在所属阶段 STEP「验证与验收」回填实际证据链接）
- **阻塞 / 下一步**：前置 T-012 未完成前不启动 / 启动第一步：实现 Step 5① `tabMeta` 分组与保留面板标记函数。
- **正式验收记录**：未提交（归属步骤 5C 阶段整体验收；该阶段提交修订时在上方「阶段/切片验收记录」建立链接，此处不另填用户结论）

<a id="t-014-调度"></a>
### T-014 调度

- **拓扑 / 来源**：分离式 / PRD
- **影响位置**：前端/原型：无（向 `state` 与 `components/feedback` 提供 `warnings` 和 `removedRegions` 数据）；模型/存储/数据：`PipelineOutput`（`convertedSourceHtml`、`originalCounts`/`sourceCounts` 或等价漏斗字段、`removedRegions`、`warnings`、`sourceMeta` 提取素材、`effectiveContentMode`、Tab 提示信息等，字段名与 tech-arch/`types` 一致）
- **依赖任务/契约**：T-009、T-010、T-011、T-012、T-013 全部完成（其内部按 Step 0→8 串接）。
- **顺序/并行条件**：5C 串行第 8 个任务，在 T-013 之后执行；是流水线子树（Step 0–8）的收口任务，完成后流水线可供 Turndown/engine 组合。 项目 `multi_agent: false`，单 Agent 串行执行，无并行派发。
- **阶段任务文档**：[STEP-5C.md 中 T-014 章节](tasks/M1/STEP-5C.md#t-014)
- **预期产出 / 实际产出 / 验证证据**：预期产出：`web/src/core/pipeline/step7Normalize.ts`、`web/src/core/pipeline/step8Output.ts`、`web/src/core/pipeline/index.ts`（导出 `runPipeline`）、`web/src/core/pipeline/step7Step8.test.ts`、`web/src/core/pipeline/pipeline.test.ts`（端到端流水线集成测试）；实际产出：未产生（待开发）；验证证据：未验证（步骤 4 计划阶段尚未执行；执行后归档至 `docs/test/evidence/M1/M1-5C-r1/` 并在所属阶段 STEP「验证与验收」回填实际证据链接）
- **阻塞 / 下一步**：前置 T-013 未完成前不启动 / 启动第一步：实现 `step7Normalize.ts` 懒加载与绝对化函数单测。
- **正式验收记录**：未提交（归属步骤 5C 阶段整体验收；该阶段提交修订时在上方「阶段/切片验收记录」建立链接，此处不另填用户结论）

<a id="t-015-调度"></a>
### T-015 调度

- **拓扑 / 来源**：分离式 / PRD
- **影响位置**：模型/存储/数据：纯函数输入 `convertedSourceHtml` + `ConversionSettings` → 输出 `{ markdown, turndownMs }`
- **依赖任务/契约**：T-007（`turndown`/`turndown-plugin-gfm` 依赖与 `d.ts`）、T-008（`ConversionSettings`）；契约 `tech-arch.md` 第 5.1～5.3 节。
- **顺序/并行条件**：5C 串行第 9 个任务，与 T-014 流水线收尾衔接（纯输入字符串可并行准备测试思路，但本计划单 Agent 串行排在 T-014 之后）。 项目 `multi_agent: false`，单 Agent 串行执行，无并行派发。
- **阶段任务文档**：[STEP-5C.md 中 T-015 章节](tasks/M1/STEP-5C.md#t-015)
- **预期产出 / 实际产出 / 验证证据**：预期产出：`web/src/core/turndown/factory.ts`、`web/src/core/turndown/rules/tableRules.ts`、`web/src/core/turndown/rules/codeRule.ts`、`web/src/core/turndown/rules/textRules.ts`、`web/src/core/turndown/factory.test.ts`；实际产出：未产生（待开发）；验证证据：未验证（步骤 4 计划阶段尚未执行；执行后归档至 `docs/test/evidence/M1/M1-5C-r1/` 并在所属阶段 STEP「验证与验收」回填实际证据链接）
- **阻塞 / 下一步**：前置 T-014 未完成前不启动（按本计划 5C 串行顺序） / 启动第一步：编写 `tableRules.ts` 的 `isComplexTable` 与单层竖线转义函数。
- **正式验收记录**：未提交（归属步骤 5C 阶段整体验收；该阶段提交修订时在上方「阶段/切片验收记录」建立链接，此处不另填用户结论）

<a id="t-016-调度"></a>
### T-016 调度

- **拓扑 / 来源**：分离式 / PRD
- **影响位置**：服务端/API：消费 `api-contract.md` 的 `ImageBatchResponse`/`ImageItemResult` 类型（只读消费不请求）；模型/存储/数据：`SourceMeta`、出处块字符串与 `metadataLength` 整数边界、`ImageAsset[]` 映射表（纯内存）
- **依赖任务/契约**：T-008 类型；`yaml` 包（T-007）；`tech-arch.md` 5.4/6.1 与 `api-contract.md` 数据字典。
- **顺序/并行条件**：5C 串行第 10 个任务，排在 T-015 之后（与 Turndown 无代码耦合，但单 Agent 串行依序推进）。 项目 `multi_agent: false`，单 Agent 串行执行，无并行派发。
- **阶段任务文档**：[STEP-5C.md 中 T-016 章节](tasks/M1/STEP-5C.md#t-016)
- **预期产出 / 实际产出 / 验证证据**：预期产出：`web/src/core/metadata/sourceMeta.ts`、`web/src/core/metadata/frontmatter.ts`、`web/src/core/metadata/frontmatter.test.ts`、`web/src/core/images/markdownTokens.ts`、`web/src/core/images/assetMap.ts`、`web/src/core/images/images.test.ts`；实际产出：未产生（待开发）；验证证据：未验证（步骤 4 计划阶段尚未执行；执行后归档至 `docs/test/evidence/M1/M1-5C-r1/` 并在所属阶段 STEP「验证与验收」回填实际证据链接）
- **阻塞 / 下一步**：前置 T-015 未完成前不启动（按计划串行顺序） / 启动第一步：实现 `frontmatter.ts` 并用 `yaml` 库验证双引号转义。
- **正式验收记录**：未提交（归属步骤 5C 阶段整体验收；该阶段提交修订时在上方「阶段/切片验收记录」建立链接，此处不另填用户结论）

<a id="t-017-调度"></a>
### T-017 调度

- **拓扑 / 来源**：分离式 / PRD
- **影响位置**：前端/原型：无 React 组件（产出字符串供 T-021 iframe `srcdoc` 绑定）；服务端/API：`renderMarkdownToSafeHtml` 的 `resolveImagePreview` 回调由调用方注入映射，不直接请求接口；模型/存储/数据：返回消毒 HTML 字符串、统计数字与 `ConversionResult` 结构
- **依赖任务/契约**：T-014（流水线门面）、T-015（Turndown）、T-016（metadata 与 images）；`markdown-it`、`dompurify`（T-007）。
- **顺序/并行条件**：5C 串行第 11 个任务，在 T-015、T-016 完成后执行；完成后前端核心转换链路（HTML → Markdown + 消毒 HTML）完整可用。 项目 `multi_agent: false`，单 Agent 串行执行，无并行派发。
- **阶段任务文档**：[STEP-5C.md 中 T-017 章节](tasks/M1/STEP-5C.md#t-017)
- **预期产出 / 实际产出 / 验证证据**：预期产出：`web/src/core/render/taskListRule.ts`、`web/src/core/render/markdownRenderer.ts`、`web/src/core/render/previewStyles.ts`、`web/src/core/render/previewDoc.ts`、`web/src/core/render/index.ts`、`web/src/core/engine.ts`、`web/src/core/render/render.test.ts`、`web/src/core/engine.test.ts`；实际产出：未产生（待开发）；验证证据：未验证（步骤 4 计划阶段尚未执行；执行后归档至 `docs/test/evidence/M1/M1-5C-r1/` 并在所属阶段 STEP「验证与验收」回填实际证据链接）
- **阻塞 / 下一步**：前置 T-015、T-016 未完成前不启动 / 启动第一步：实现 `taskListRule.ts` 与 `markdownRenderer.ts` 消毒主链路。
- **正式验收记录**：未提交（归属步骤 5C 阶段整体验收；该阶段提交修订时在上方「阶段/切片验收记录」建立链接，此处不另填用户结论）

<a id="t-018-调度"></a>
### T-018 调度

- **拓扑 / 来源**：分离式 / PRD
- **影响位置**：前端/原型：无（导出确认弹窗在 T-020 调用本模块）；服务端/API：`ExportIo` 注入 `fetchResourceBytes(resourceId)`（对应 API-5）与 `downloadImageItems(req)`（对应 API-4），5C 单测注入 Mock，步骤 6 绑真实 API；模型/存储/数据：`Uint8Array`/Blob 产物与 `ExportArtifact` 元数据摘要
- **依赖任务/契约**：T-016（metadata/images）、T-017（render/CSS）完成；`fflate` 已安装。
- **顺序/并行条件**：5C 串行第 12 个任务，在 T-017 完成后执行。 项目 `multi_agent: false`，单 Agent 串行执行，无并行派发。
- **阶段任务文档**：[STEP-5C.md 中 T-018 章节](tasks/M1/STEP-5C.md#t-018)
- **预期产出 / 实际产出 / 验证证据**：预期产出：`web/src/core/export/fileName.ts`、`web/src/core/export/liveness.ts`、`web/src/core/export/exportMarkdown.ts`、`web/src/core/export/exportZip.ts`、`web/src/core/export/exportHtml.ts`、`web/src/core/export/folderWrite.ts`、`web/src/core/export/index.ts`、`web/src/state/prefs.ts`、`web/src/core/export/export.test.ts`、`web/src/state/prefs.test.ts`；实际产出：未产生（待开发）；验证证据：未验证（步骤 4 计划阶段尚未执行；执行后归档至 `docs/test/evidence/M1/M1-5C-r1/` 并在所属阶段 STEP「验证与验收」回填实际证据链接）
- **阻塞 / 下一步**：前置 T-017 未完成前不启动 / 启动第一步：实现 `fileName.ts` 与 `liveness.ts` 接口及过期模拟测试。
- **正式验收记录**：未提交（归属步骤 5C 阶段整体验收；该阶段提交修订时在上方「阶段/切片验收记录」建立链接，此处不另填用户结论）

<a id="t-019-调度"></a>
### T-019 调度

- **拓扑 / 来源**：分离式 / PRD
- **影响位置**：前端/原型：无 React 组件（导出纯函数与控制器供 T-020/T-021 通过 Context/hook 绑定）；服务端/API：`api/` 封装 `/api/v1` 全部 5 接口；`ApiAdapter` 接口隔离 Mock 与真实 HTTP（步骤 6 替换实现不改 reducer）；模型/存储/数据：`SessionState`（内存）、`PrefsSchema` 白名单持久化
- **依赖任务/契约**：T-008（类型/zod）、T-017（engine）、T-018（prefs/images 映射）；`api-contract.md` v1.2。
- **顺序/并行条件**：5C 串行第 13 个任务，在 T-018 之后执行；完成后状态与控制器就绪，UI 任务直接对接。 项目 `multi_agent: false`，单 Agent 串行执行，无并行派发。
- **阶段任务文档**：[STEP-5C.md 中 T-019 章节](tasks/M1/STEP-5C.md#t-019)
- **预期产出 / 实际产出 / 验证证据**：预期产出：`web/src/api/client.ts`、`web/src/api/health.ts`、`web/src/api/fetchApi.ts`、`web/src/api/fileApi.ts`、`web/src/api/imageApi.ts`、`web/src/api/resourceUrl.ts`、`web/src/api/types.ts`（`ApiAdapter` 接口）、`web/src/api/mockAdapter.ts`、`web/src/state/sessionReducer.ts`、`web/src/state/sessionController.ts`、`web/src/state/session.test.ts`、`web/src/api/client.test.ts`；实际产出：未产生（待开发）；验证证据：未验证（步骤 4 计划阶段尚未执行；执行后归档至 `docs/test/evidence/M1/M1-5C-r1/` 并在所属阶段 STEP「验证与验收」回填实际证据链接）
- **阻塞 / 下一步**：前置 T-018 未完成前不启动 / 启动第一步：实现 `api/client.ts` 与 `ApiAdapter` 接口签名。
- **正式验收记录**：未提交（归属步骤 5C 阶段整体验收；该阶段提交修订时在上方「阶段/切片验收记录」建立链接，此处不另填用户结论）

<a id="t-020-调度"></a>
### T-020 调度

- **拓扑 / 来源**：分离式 / PRD
- **影响位置**：前端/原型：`web/src/components/input/*.tsx`、`web/src/components/toolbar/*.tsx`、`web/src/components/export/*.tsx`、`web/src/components/feedback/*.tsx`；服务端/API：通过回调调 `sessionController` 方法与只读 `api` 类型，不直接拼装接口报文；模型/存储/数据：仅局部视图态（如抽屉打开中、输入框草稿、弹窗打开状态）；持久状态全部经 props 从 `SessionState` 读取
- **依赖任务/契约**：T-019（控制器与状态类型）、T-018（导出辅助函数）、T-001/T-004（5A/5B 视觉与状态基线）；Radix/lucide-react（T-007）。
- **顺序/并行条件**：5C 串行第 14 个任务，在 T-019 之后执行，与 T-021 串行（先完成外围控制与反馈组件，再完成对比区并整页组装）。 项目 `multi_agent: false`，单 Agent 串行执行，无并行派发。
- **阶段任务文档**：[STEP-5C.md 中 T-020 章节](tasks/M1/STEP-5C.md#t-020)
- **预期产出 / 实际产出 / 验证证据**：预期产出：`web/src/styles/index.css`、`web/src/components/input/InputSection.tsx` 及子面板、`web/src/components/toolbar/ConfigToolbar.tsx`、`web/src/components/toolbar/AdvancedDrawer.tsx`、`web/src/components/export/ExportDialogs.tsx`（含失败明细）、`web/src/components/feedback/HealthBadge.tsx`、`EmptyGuide.tsx`、`AlertStack.tsx`、`web/src/components/controls/controls.test.tsx`；实际产出：未产生（待开发）；验证证据：未验证（步骤 4 计划阶段尚未执行；执行后归档至 `docs/test/evidence/M1/M1-5C-r1/` 并在所属阶段 STEP「验证与验收」回填实际证据链接）
- **阻塞 / 下一步**：前置 T-019 未完成前不启动 / 启动第一步：建立 `src/styles/index.css` 与通用分段控件封装。
- **正式验收记录**：未提交（归属步骤 5C 阶段整体验收；该阶段提交修订时在上方「阶段/切片验收记录」建立链接，此处不另填用户结论）

<a id="t-021-调度"></a>
### T-021 调度

- **拓扑 / 来源**：分离式 / PRD
- **影响位置**：前端/原型：`web/src/components/compare/`、`web/src/components/picker/`、`web/src/views/WorkbenchPage.tsx`、`web/src/App.tsx`、`web/src/main.tsx`；服务端/API：5C 经 `sessionController` 调注入的 `mockAdapter`；`LeftPanel` 预览读取 `EmbeddedResource.previewUrl`（Mock 提供）；模型/存储/数据：组件局部视图状态（分栏比例、抽屉开关、hover 候选 DOM 引用——不写入全局持久存储）
- **依赖任务/契约**：T-019（controller/reducer/mock）、T-020（外围组件）、T-017（render/沙箱）；CodeMirror 5 子包（T-007 已装）。
- **顺序/并行条件**：5C 串行收口任务（第 15 个），在 T-020 完成后执行；完成后 5C 全部 15 个任务完成，执行 5C 整阶段验收（通过后按本计划进入 5D）。 项目 `multi_agent: false`，单 Agent 串行执行，无并行派发。
- **阶段任务文档**：[STEP-5C.md 中 T-021 章节](tasks/M1/STEP-5C.md#t-021)
- **预期产出 / 实际产出 / 验证证据**：预期产出：`web/src/components/compare/CodeEditor.tsx`、`web/src/components/compare/SplitPane.tsx`、`web/src/components/compare/MetricsStrip.tsx`、`web/src/components/compare/LeftPanel.tsx`、`web/src/components/compare/RightPanel.tsx`、`web/src/components/compare/OverlayManager.ts`、`web/src/components/picker/pickerLogic.ts`、`web/src/components/picker/PickerOverlay.tsx`、`web/src/views/WorkbenchPage.tsx`、`web/src/App.tsx`、`web/src/main.tsx`、`web/src/components/picker/pickerLogic.test.ts`、`web/src/views/workbench.test.tsx`；实际产出：未产生（待开发）；验证证据：未验证（步骤 4 计划阶段尚未执行；执行后归档至 `docs/test/evidence/M1/M1-5C-r1/` 并在所属阶段 STEP「验证与验收」回填实际证据链接）
- **阻塞 / 下一步**：前置 T-020 未完成前不启动 / 启动第一步：核实已装 CodeMirror 子包导出并实现 `CodeEditor.tsx` 懒加载封装。
- **正式验收记录**：未提交（归属步骤 5C 阶段整体验收；该阶段提交修订时在上方「阶段/切片验收记录」建立链接，此处不另填用户结论）

<a id="t-022-调度"></a>
### T-022 调度

- **拓扑 / 来源**：分离式 / PRD
- **影响位置**：服务端/API：后端包工作目录固定为 `server/`，`server/app/main.py`（T-029 完成，T-025 先建最小版）暴露 `app`；模型/存储/数据：`server/pyproject.toml`、`server/uv.lock`（本任务首次生成后端锁文件）
- **依赖任务/契约**：步骤 5B 契约冻结（`api-contract.md` v1.2）且按本计划阶段顺序步骤 5C 整阶段验收通过；`dev-info.md` 2.2 与 `ADR-001`。
- **顺序/并行条件**：5D 串行第 1 个任务（基础设施硬前提）；5D 阶段准入通过（5B 契约冻结 + 本计划前序阶段按门控获准）后启动，先于 T-023。 项目 `multi_agent: false`，单 Agent 串行执行，无并行派发。
- **阶段任务文档**：[STEP-5D.md 中 T-022 章节](tasks/M1/STEP-5D.md#t-022)
- **预期产出 / 实际产出 / 验证证据**：预期产出：`server/pyproject.toml`、`server/uv.lock`、`server/app/__init__.py`、`server/tests/test_smoke.py`；实际产出：未产生（待开发）；验证证据：未验证（步骤 4 计划阶段尚未执行；执行后归档至 `docs/test/evidence/M1/M1-5D-r1/` 并在所属阶段 STEP「验证与验收」回填实际证据链接）
- **阻塞 / 下一步**：前置阶段门控未满足前不启动 / 启动第一步：写 `server/pyproject.toml` 精确依赖与三项质量工具配置。
- **正式验收记录**：未提交（归属步骤 5D 阶段整体验收；该阶段提交修订时在上方「阶段/切片验收记录」建立链接，此处不另填用户结论）

<a id="t-023-调度"></a>
### T-023 调度

- **拓扑 / 来源**：分离式 / PRD
- **影响位置**：服务端/API：为全部 5 接口提供 Request/Response DTO 与统一错误模型；模型/存储/数据：`Settings`（环境变量）、`TempResourceRecord` 相关枚举类型（`OriginKind` 等，放 `schemas/` 或 `temp_store` 强类型定义处统一）
- **依赖任务/契约**：T-022（`pyproject.toml`/`uv` 环境与质量门禁）；`api-contract.md` v1.2 数据字典。
- **顺序/并行条件**：5D 串行第 2 个任务，在 T-022 完成后立即执行（所有领域/服务/DTO 测试的前置）。 项目 `multi_agent: false`，单 Agent 串行执行，无并行派发。
- **阶段任务文档**：[STEP-5D.md 中 T-023 章节](tasks/M1/STEP-5D.md#t-023)
- **预期产出 / 实际产出 / 验证证据**：预期产出：`server/app/core/config.py`、`server/app/core/constants.py`、`server/app/core/logging.py`、`server/app/domain/errors.py`、`server/app/schemas/common.py` 及各接口 DTO 文件、`server/tests/test_config_logging_schemas.py`；实际产出：未产生（待开发）；验证证据：未验证（步骤 4 计划阶段尚未执行；执行后归档至 `docs/test/evidence/M1/M1-5D-r1/` 并在所属阶段 STEP「验证与验收」回填实际证据链接）
- **阻塞 / 下一步**：前置 T-022 未完成前不启动 / 启动第一步：实现 `core/constants.py` 与 `schemas/common.py` 基类。
- **正式验收记录**：未提交（归属步骤 5D 阶段整体验收；该阶段提交修订时在上方「阶段/切片验收记录」建立链接，此处不另填用户结论）

<a id="t-024-调度"></a>
### T-024 调度

- **拓扑 / 来源**：分离式 / PRD
- **影响位置**：服务端/API：内部服务层统一出站安全函数（API-2 与 API-4 唯一出站调用入口）；模型/存储/数据：内存 DNS 解析与连接目标状态（无持久化）
- **依赖任务/契约**：T-023（`Settings`/`DomainError`/限额常量）；`httpx`/`httpcore`（T-022）。
- **顺序/并行条件**：5D 串行第 3 个任务，在 T-023 之后执行；是 URL 抓取与图片下载两条安全链路的共同前置底座（按用户场景优先级 URL 链路优先，故早于文件与图片服务）。 项目 `multi_agent: false`，单 Agent 串行执行，无并行派发。
- **阶段任务文档**：[STEP-5D.md 中 T-024 章节](tasks/M1/STEP-5D.md#t-024)
- **预期产出 / 实际产出 / 验证证据**：预期产出：`server/app/domain/url_guard.py`、`server/app/domain/ip_policy.py`、`server/app/services/pinned_http.py`、`server/tests/test_url_guard_ip_policy.py`、`server/tests/test_pinned_http_security.py`；实际产出：未产生（待开发）；验证证据：未验证（步骤 4 计划阶段尚未执行；执行后归档至 `docs/test/evidence/M1/M1-5D-r1/` 并在所属阶段 STEP「验证与验收」回填实际证据链接）
- **阻塞 / 下一步**：前置 T-023 未完成前不启动 / 启动第一步：实现 `url_guard.py` 与 `ip_policy.py` 纯函数及参数化单测。
- **正式验收记录**：未提交（归属步骤 5D 阶段整体验收；该阶段提交修订时在上方「阶段/切片验收记录」建立链接，此处不另填用户结论）

<a id="t-025-调度"></a>
### T-025 调度

- **拓扑 / 来源**：分离式 / PRD
- **影响位置**：服务端/API：`POST /api/v1/fetch`（API-2，字段 `url`/`allowPrivate`/`forcedCharset` 对齐 `api-contract.md` 5.3）；模型/存储/数据：无持久存储（请求级内存处理）
- **依赖任务/契约**：T-024（`safe_get_stream`/`url_guard`）、T-023（DTO/`DomainError`/`Settings`）。
- **顺序/并行条件**：5D 串行第 4 个任务，在 T-024 完成后立即执行（兑现“URL 主链路第一重点优先”编排原则）；早于文件解析与图片下载服务。 项目 `multi_agent: false`，单 Agent 串行执行，无并行派发。
- **阶段任务文档**：[STEP-5D.md 中 T-025 章节](tasks/M1/STEP-5D.md#t-025)
- **预期产出 / 实际产出 / 验证证据**：预期产出：`server/app/domain/charset_sniff.py`、`server/app/services/fetch_service.py`、`server/app/api/errors.py`、`server/app/api/fetch.py`、`server/app/api/router.py`、`server/app/main.py`（最小装配）、`server/tests/test_charset_sniff.py`、`server/tests/test_fetch_api.py`；实际产出：未产生（待开发）；验证证据：未验证（步骤 4 计划阶段尚未执行；执行后归档至 `docs/test/evidence/M1/M1-5D-r1/` 并在所属阶段 STEP「验证与验收」回填实际证据链接）
- **阻塞 / 下一步**：前置 T-024 未完成前不启动 / 启动第一步：核对数据字典枚举并编写 `charset_sniff.py` 单测。
- **正式验收记录**：未提交（归属步骤 5D 阶段整体验收；该阶段提交修订时在上方「阶段/切片验收记录」建立链接，此处不另填用户结论）

<a id="t-026-调度"></a>
### T-026 调度

- **拓扑 / 来源**：分离式 / PRD
- **影响位置**：服务端/API：为 API-5（T-029）和 API-3/API-4 提供内部读写对象，接口本身不接收文件路径；模型/存储/数据：文件系统受控临时目录 `<W2M_TEMP_DIR>/<setId>/`（随机 32 hex 子目录）与进程内存登记表/缓存索引
- **依赖任务/契约**：T-023（`Settings`/常量/`DomainError`）、T-024（`url_guard`/`ip_policy` 缓存策略校验）。
- **顺序/并行条件**：5D 串行第 5 个任务（URL 抓取不依赖落盘已在 T-025 先行完成），在 T-027 与 T-028 之前完成存储底座。 项目 `multi_agent: false`，单 Agent 串行执行，无并行派发。
- **阶段任务文档**：[STEP-5D.md 中 T-026 章节](tasks/M1/STEP-5D.md#t-026)
- **预期产出 / 实际产出 / 验证证据**：预期产出：`server/app/services/temp_store.py`、`server/tests/test_temp_store.py`；实际产出：未产生（待开发）；验证证据：未验证（步骤 4 计划阶段尚未执行；执行后归档至 `docs/test/evidence/M1/M1-5D-r1/` 并在所属阶段 STEP「验证与验收」回填实际证据链接）
- **阻塞 / 下一步**：前置 T-024 未完成前不启动 / 启动第一步：实现 `TempStore.save_bytes` 与 `.part` 原子写入单测。
- **正式验收记录**：未提交（归属步骤 5D 阶段整体验收；该阶段提交修订时在上方「阶段/切片验收记录」建立链接，此处不另填用户结论）

<a id="t-027-调度"></a>
### T-027 调度

- **拓扑 / 来源**：分离式 / PRD
- **影响位置**：服务端/API：`POST /api/v1/files/parse`（API-3，multipart 字段 `file`/`forcedCharset`，挂载到 `/api/v1` 的 `api/router.py`）；模型/存储/数据：`TempStore` 中的临时资源文件（TTL 30 分钟、失败即清）
- **依赖任务/契约**：T-026（`TempStore`）、T-025（`decode_html`）、T-023（DTO/常量）均完成。
- **顺序/并行条件**：5D 串行第 6 个任务，在 T-026 之后执行（按场景优先级排在 URL 安全链路之后，第二重点文件导入）。 项目 `multi_agent: false`，单 Agent 串行执行，无并行派发。
- **阶段任务文档**：[STEP-5D.md 中 T-027 章节](tasks/M1/STEP-5D.md#t-027)
- **预期产出 / 实际产出 / 验证证据**：预期产出：`server/app/domain/archive_rules.py`、`server/app/domain/mhtml_parser.py`、`server/app/services/file_parse_service.py`、`server/app/api/files.py`、`server/app/api/router.py`（挂接 files 子路由）、`server/tests/test_archive_rules.py`、`server/tests/test_mhtml_parser.py`、`server/tests/test_files_api.py`；实际产出：未产生（待开发）；验证证据：未验证（步骤 4 计划阶段尚未执行；执行后归档至 `docs/test/evidence/M1/M1-5D-r1/` 并在所属阶段 STEP「验证与验收」回填实际证据链接）
- **阻塞 / 下一步**：前置 T-026 未完成前不启动 / 启动第一步：实现 `archive_rules.py` 路径与流式字节计数规则单测。
- **正式验收记录**：未提交（归属步骤 5D 阶段整体验收；该阶段提交修订时在上方「阶段/切片验收记录」建立链接，此处不另填用户结论）

<a id="t-028-调度"></a>
### T-028 调度

- **拓扑 / 来源**：分离式 / PRD
- **影响位置**：服务端/API：`POST /api/v1/images/download`（API-4，契约 `api-contract.md` 5.5）；模型/存储/数据：`TempStore` 落盘的 `images/` 对应源字节文件与图片缓存索引
- **依赖任务/契约**：T-026（`TempStore`）、T-024（`safe_get_stream`）、T-023（DTO/常量）；`defusedxml` 已装。
- **顺序/并行条件**：5D 串行第 7 个任务，在 T-027 之后执行（先完成文件解析存储与 URL 抓取安全底座，再完成图片下载闭环）。 项目 `multi_agent: false`，单 Agent 串行执行，无并行派发。
- **阶段任务文档**：[STEP-5D.md 中 T-028 章节](tasks/M1/STEP-5D.md#t-028)
- **预期产出 / 实际产出 / 验证证据**：预期产出：`server/app/domain/image_guard.py`、`server/app/services/image_service.py`、`server/app/api/images.py`、`server/app/api/deps.py`、`server/app/api/router.py`（挂接 images 路由）、`server/app/main.py`（挂 `app.state.temp_store`）、`server/tests/test_image_guard.py`、`server/tests/test_images_api.py`；实际产出：未产生（待开发）；验证证据：未验证（步骤 4 计划阶段尚未执行；执行后归档至 `docs/test/evidence/M1/M1-5D-r1/` 并在所属阶段 STEP「验证与验收」回填实际证据链接）
- **阻塞 / 下一步**：前置 T-026 未完成前不启动 / 启动第一步：核对 5.5 节字段表并实现 `image_guard.py` 魔数与 SVG 测试。
- **正式验收记录**：未提交（归属步骤 5D 阶段整体验收；该阶段提交修订时在上方「阶段/切片验收记录」建立链接，此处不另填用户结论）

<a id="t-029-调度"></a>
### T-029 调度

- **拓扑 / 来源**：分离式 / PRD
- **影响位置**：前端/原型：无（托管前端构建产物 `web/dist`）；服务端/API：API-1 `/api/v1/health`、API-5 `/api/v1/resources/{resourceId}`，以及 `/api/v1` 全部路由与静态回退边界；模型/存储/数据：`app.state.temp_store` 生命周期与 `lifespan` 临时目录清理
- **依赖任务/契约**：T-025、T-026、T-027、T-028 均完成（其 router 子模块齐备）。
- **顺序/并行条件**：5D 串行第 8 个任务，在 T-028 之后执行（全部 API 子模块就绪后统一总装）。 项目 `multi_agent: false`，单 Agent 串行执行，无并行派发。
- **阶段任务文档**：[STEP-5D.md 中 T-029 章节](tasks/M1/STEP-5D.md#t-029)
- **预期产出 / 实际产出 / 验证证据**：预期产出：`server/app/api/health.py`、`server/app/api/resources.py`、`server/app/api/router.py`、`server/app/api/errors.py`、`server/app/main.py`、`server/tests/test_app_assembly.py`；实际产出：未产生（待开发）；验证证据：未验证（步骤 4 计划阶段尚未执行；执行后归档至 `docs/test/evidence/M1/M1-5D-r1/` 并在所属阶段 STEP「验证与验收」回填实际证据链接）
- **阻塞 / 下一步**：前置 T-028 未完成前不启动 / 启动第一步：实现 `health.py` 与 `resources.py` 并核对 API-1/API-5 契约字段。
- **正式验收记录**：未提交（归属步骤 5D 阶段整体验收；该阶段提交修订时在上方「阶段/切片验收记录」建立链接，此处不另填用户结论）

<a id="t-030-调度"></a>
### T-030 调度

- **拓扑 / 来源**：分离式 / PRD
- **影响位置**：服务端/API：真实进程 `http://127.0.0.1:18080/api/v1/*` 全部 5 接口可独立调用；模型/存储/数据：`server/.env.example`（入库文本）、`server/.env.dev`（本地未跟踪文件）
- **依赖任务/契约**：T-022、T-023、T-024、T-025、T-026、T-027、T-028、T-029 全部完成并通过任务级验证。
- **顺序/并行条件**：5D 串行收口任务（第 9 个），在所有后端功能任务完成后执行；完成后提交 5D 整阶段用户验收（通过后进入步骤 6）。 项目 `multi_agent: false`，单 Agent 串行执行，无并行派发。
- **阶段任务文档**：[STEP-5D.md 中 T-030 章节](tasks/M1/STEP-5D.md#t-030)
- **预期产出 / 实际产出 / 验证证据**：预期产出：`server/.env.example`、`server/.env.dev`（本地忽略）、`docs/test/evidence/M1/M1-5D-r1/` 质量门控、审计与运行冒烟报告；实际产出：未产生（待开发）；验证证据：未验证（步骤 4 计划阶段尚未执行；执行后归档至 `docs/test/evidence/M1/M1-5D-r1/` 并在所属阶段 STEP「验证与验收」回填实际证据链接）
- **阻塞 / 下一步**：前置 T-029 未完成前不启动 / 启动第一步：编写 `.env.example` 与 `.env.dev` 并校验键集合一致。
- **正式验收记录**：未提交（归属步骤 5D 阶段整体验收；该阶段提交修订时在上方「阶段/切片验收记录」建立链接，此处不另填用户结论）

<a id="t-031-调度"></a>
### T-031 调度

- **拓扑 / 来源**：分离式 / PRD
- **影响位置**：前端/原型：`web/src/App.tsx`（注入绑定）、`web/src/api/httpAdapter.ts`；服务端/API：前端请求 `http://127.0.0.1:5180/api/v1/*`（开发代理）与 `http://127.0.0.1:18080/api/v1/*`（同源/直连）；模型/存储/数据：`localStorage` 仅白名单偏好（整合回归验证不存 URL 正文）
- **依赖任务/契约**：步骤 5C 已验收通过 + 步骤 5D 已验收通过（步骤 6 准入双上游要求）；`api-contract.md` v1.2。
- **顺序/并行条件**：步骤 6 串行第 1 个任务（URL 第一重点主链路优先整合），5C 与 5D 整阶段均验收通过后启动。 项目 `multi_agent: false`，单 Agent 串行执行，无并行派发。
- **阶段任务文档**：[STEP-6.md 中 T-031 章节](tasks/M1/STEP-6.md#t-031)
- **预期产出 / 实际产出 / 验证证据**：预期产出：`web/src/api/httpAdapter.ts`、`web/src/App.tsx`（真实适配器绑定）、`docs/test/evidence/M1/M1-6-r1/` 整合请求/响应与页面截图记录；实际产出：未产生（待开发）；验证证据：未验证（步骤 4 计划阶段尚未执行；执行后归档至 `docs/test/evidence/M1/M1-6-r1/` 并在所属阶段 STEP「验证与验收」回填实际证据链接）
- **阻塞 / 下一步**：前置步骤 5C/5D 验收通过未满足前不启动 / 启动第一步：编写 `httpAdapter.ts` 并绑定默认入口。
- **正式验收记录**：未提交（归属步骤 6 阶段整体验收；该阶段提交修订时在上方「阶段/切片验收记录」建立链接，此处不另填用户结论）

<a id="t-032-调度"></a>
### T-032 调度

- **拓扑 / 来源**：分离式 / PRD
- **影响位置**：前端/原型：`components/input/FileInputPanel.tsx`（文件卡片/指引）、`components/feedback/`（过期提示核对）；服务端/API：`POST /api/v1/files/parse`（API-3）、`GET /api/v1/resources/{resourceId}`（API-5 预览读取）、`POST /api/v1/images/download`（API-4 `resource` 分支）；模型/存储/数据：`SourceDocument.resources`、`ImageAsset.sourceRef`（仅会话内存）
- **依赖任务/契约**：T-031 完成（真实适配器与基础环境联调就绪）；API-3/API-4/API-5 已在 5D 就绪。
- **顺序/并行条件**：步骤 6 串行第 2 个任务（URL 主链路整合完成后紧接着做第二重点文件导入整合）。 项目 `multi_agent: false`，单 Agent 串行执行，无并行派发。
- **阶段任务文档**：[STEP-6.md 中 T-032 章节](tasks/M1/STEP-6.md#t-032)
- **预期产出 / 实际产出 / 验证证据**：预期产出：`web/src/api/httpAdapter.ts`（`parseFile` 真实对接）、`web/src/state/`（`refs` 匹配与资源初始化核对）、`docs/test/evidence/M1/M1-6-r1/` 文件导入真实链路证据；实际产出：未产生（待开发）；验证证据：未验证（步骤 4 计划阶段尚未执行；执行后归档至 `docs/test/evidence/M1/M1-6-r1/` 并在所属阶段 STEP「验证与验收」回填实际证据链接）
- **阻塞 / 下一步**：前置 T-031 未完成前不启动 / 启动第一步：实现 `httpAdapter.parseFile` 与 `refs` 前端匹配测试。
- **正式验收记录**：未提交（归属步骤 6 阶段整体验收；该阶段提交修订时在上方「阶段/切片验收记录」建立链接，此处不另填用户结论）

<a id="t-033-调度"></a>
### T-033 调度

- **拓扑 / 来源**：分离式 / PRD
- **影响位置**：前端/原型：`components/export/`（确认弹窗与导出进度/摘要回调核对）；服务端/API：API-4 `POST /api/v1/images/download`、API-5 `GET /api/v1/resources/{resourceId}` 与全部 5 接口契约回归；模型/存储/数据：Blob 下载、离线 ZIP、本地目录写入文件（用户本地持有）
- **依赖任务/契约**：T-031、T-032（步骤 6 前两项整合完成）；`api-contract.md` v1.2。
- **顺序/并行条件**：步骤 6 串行第 3 个收口任务，在 T-032 完成后执行；全部完成后提交步骤 6 阶段验收（通过后方可进入步骤 7）。 项目 `multi_agent: false`，单 Agent 串行执行，无并行派发。
- **阶段任务文档**：[STEP-6.md 中 T-033 章节](tasks/M1/STEP-6.md#t-033)
- **预期产出 / 实际产出 / 验证证据**：预期产出：`web/src/api/httpAdapter.ts`（全量真实接口完成）、导出 `ExportIo` 绑定模块/控制器更新、`tests/contract/`（或 `scripts/`）接口契约回归脚本、`docs/test/evidence/M1/M1-6-r1/` 导出落盘校验与契约回归报告；实际产出：未产生（待开发）；验证证据：未验证（步骤 4 计划阶段尚未执行；执行后归档至 `docs/test/evidence/M1/M1-6-r1/` 并在所属阶段 STEP「验证与验收」回填实际证据链接）
- **阻塞 / 下一步**：前置 T-032 未完成前不启动 / 启动第一步：实现真实 `downloadImages` 绑定与 `ExportIo` 字节拉取。
- **正式验收记录**：未提交（归属步骤 6 阶段整体验收；该阶段提交修订时在上方「阶段/切片验收记录」建立链接，此处不另填用户结论）

<a id="t-034-调度"></a>
### T-034 调度

- **拓扑 / 来源**：分离式 / PRD
- **影响位置**：前端/原型：工作台全部页面组件（跨模块组合验证）；服务端/API：真实前后端全部 5 个接口与 Vite 代理/同源双形态；模型/存储/数据：会话内存状态与导出落盘文件
- **依赖任务/契约**：步骤 6 已验收通过（`已完成 + 已通过` 或按规则获准口径）。
- **顺序/并行条件**：步骤 7 串行第 1 个任务（先跑通主链路，再跑 T-035 异常降级与竞态联调）。 项目 `multi_agent: false`，单 Agent 串行执行，无并行派发。
- **阶段任务文档**：[STEP-7.md 中 T-034 章节](tasks/M1/STEP-7.md#t-034)
- **预期产出 / 实际产出 / 验证证据**：预期产出：`tests/e2e/` 跨模块主链路可重复测试脚本、`docs/test/evidence/M1/M1-7-r1/` 联调截图、日志摘要与链路校验报告；实际产出：未产生（待开发）；验证证据：未验证（步骤 4 计划阶段尚未执行；执行后归档至 `docs/test/evidence/M1/M1-7-r1/` 并在所属阶段 STEP「验证与验收」回填实际证据链接）
- **阻塞 / 下一步**：前置步骤 6 验收通过未满足前不启动 / 启动第一步：搭建可控测试站与 CDP 驱动脚本。
- **正式验收记录**：未提交（归属步骤 7 阶段整体验收；该阶段提交修订时在上方「阶段/切片验收记录」建立链接，此处不另填用户结论）

<a id="t-035-调度"></a>
### T-035 调度

- **拓扑 / 来源**：分离式 / PRD
- **影响位置**：前端/原型：状态矩阵全部异常/恢复分支的实际跨模块表现；服务端/API：超时、取消、TTL 过期、4xx/5xx 错误在真实进程下的行为；模型/存储/数据：`localStorage` 无正文污染复核；`manualBackup` 恢复行为
- **依赖任务/契约**：T-034（主链路联调任务）完成。
- **顺序/并行条件**：步骤 7 串行第 2 个（收口）任务；完成后提交步骤 7 阶段用户验收（通过后进入步骤 8）。 项目 `multi_agent: false`，单 Agent 串行执行，无并行派发。
- **阶段任务文档**：[STEP-7.md 中 T-035 章节](tasks/M1/STEP-7.md#t-035)
- **预期产出 / 实际产出 / 验证证据**：预期产出：`tests/e2e/` 降级与竞态恢复联调脚本、`docs/test/evidence/M1/M1-7-r1/` 异常降级、竞态与恢复联调报告；实际产出：未产生（待开发）；验证证据：未验证（步骤 4 计划阶段尚未执行；执行后归档至 `docs/test/evidence/M1/M1-7-r1/` 并在所属阶段 STEP「验证与验收」回填实际证据链接）
- **阻塞 / 下一步**：前置 T-034 未完成前不启动 / 启动第一步：编写可控故障测试端点与慢响应测试页。
- **正式验收记录**：未提交（归属步骤 7 阶段整体验收；该阶段提交修订时在上方「阶段/切片验收记录」建立链接，此处不另填用户结论）

<a id="t-036-调度"></a>
### T-036 调度

- **拓扑 / 来源**：分离式 / PRD
- **影响位置**：前端/原型：无代码改动（测试基线文档）；服务端/API：用例引用冻结 `api-contract.md` 接口路径/错误码，不改契约；模型/存储/数据：`docs/test/test-plan.md` 与 `docs/test/test-cases.md` 测试基线文档
- **依赖任务/契约**：步骤 7 已验收通过（步骤 8 准入硬条件）且主链路已跑通。
- **顺序/并行条件**：步骤 8 串行第 1 个任务（规则强制“先建立测试计划和用例，再按用例执行”）；完成后解锁 T-037/T-038。 项目 `multi_agent: false`，单 Agent 串行执行，无并行派发。
- **阶段任务文档**：[STEP-8.md 中 T-036 章节](tasks/M1/STEP-8.md#t-036)
- **预期产出 / 实际产出 / 验证证据**：预期产出：`docs/test/test-plan.md`、`docs/test/test-cases.md`、`docs/test/evidence/M1/M1-8-r1/` 用例完整性核对报告；实际产出：未产生（待开发）；验证证据：未验证（步骤 4 计划阶段尚未执行；执行后归档至 `docs/test/evidence/M1/M1-8-r1/` 并在所属阶段 STEP「验证与验收」回填实际证据链接）
- **阻塞 / 下一步**：前置步骤 7 验收通过未满足前不启动 / 启动第一步：加载 `15-testing-rules.md` 与模板并解析 PRD 71 场景清单。
- **正式验收记录**：未提交（归属步骤 8 阶段整体验收；该阶段提交修订时在上方「阶段/切片验收记录」建立链接，此处不另填用户结论）

<a id="t-037-调度"></a>
### T-037 调度

- **拓扑 / 来源**：分离式 / PRD
- **影响位置**：模型/存储/数据：仓库测试夹具资产（`tests/fixtures/benchmark/` 下合成 HTML、标注 JSON、URL 清单 JSON）与测试脚本（不进 `web/dist` 或后端运行包）
- **依赖任务/契约**：T-036（测试计划与用例已建立）；可访问的公开网页与本机 Chrome。
- **顺序/并行条件**：步骤 8 串行第 2 个任务（测试执行前资产必须固化，同时满足步骤 8 准入与 T-038/T-039 输入）。 项目 `multi_agent: false`，单 Agent 串行执行，无并行派发。
- **阶段任务文档**：[STEP-8.md 中 T-037 章节](tasks/M1/STEP-8.md#t-037)
- **预期产出 / 实际产出 / 验证证据**：预期产出：`tests/fixtures/benchmark/` 合成 HTML 与人工标注 JSON（≥12 组）、`tests/fixtures/benchmark/real-sites.json`（≥10 跨域名清单与标注）、`tests/fixtures/` 另存 MHTML/ZIP 样本、`tests/benchmark/`（`readback.py`、`md-readback.mjs`、`metrics.py` 与自测）；实际产出：未产生（待开发）；验证证据：未验证（步骤 4 计划阶段尚未执行；执行后归档至 `docs/test/evidence/M1/M1-8-r1/` 并在所属阶段 STEP「验证与验收」回填实际证据链接）
- **阻塞 / 下一步**：前置 T-036 未完成前不启动 / 启动第一步：编写 ≥12 合成样本 HTML 生成脚本并做人工标注。
- **正式验收记录**：未提交（归属步骤 8 阶段整体验收；该阶段提交修订时在上方「阶段/切片验收记录」建立链接，此处不另填用户结论）

<a id="t-038-调度"></a>
### T-038 调度

- **拓扑 / 来源**：分离式 / PRD
- **影响位置**：前端/原型：被测对象为运行中的真实前端应用（`5180` 开发或 `18080` 运行交付同源）；服务端/API：被测对象为真实后端 `18080` 与本机可控测试服务端点；模型/存储/数据：测试证据 JSON/截图/下载回读记录归档到 `docs/test/evidence/M1/`；`docs/test/test-report.md`
- **依赖任务/契约**：T-036（计划与用例）与 T-037（基准资产与独立回读工具）完成；步骤 7 已验收通过。
- **顺序/并行条件**：步骤 8 串行第 3 个任务，在 T-037 之后执行（计划用例与资产齐备才开测）；产出问题交由后续闭环。 项目 `multi_agent: false`，单 Agent 串行执行，无并行派发。
- **阶段任务文档**：[STEP-8.md 中 T-038 章节](tasks/M1/STEP-8.md#t-038)
- **预期产出 / 实际产出 / 验证证据**：预期产出：`docs/test/test-report.md`（首轮 `RUN-M1-001` 记录）、`docs/test/evidence/M1/RUN-M1-001/`（机器可读结果 JSON、截图、独立回读报告）、`tests/e2e/` 全量功能场景脚本；实际产出：未产生（待开发）；验证证据：未验证（步骤 4 计划阶段尚未执行；执行后归档至 `docs/test/evidence/M1/RUN-M1-001/` 并在所属阶段 STEP「验证与验收」回填实际证据链接）
- **阻塞 / 下一步**：前置 T-037 未完成前不启动 / 启动第一步：核对准入并运行前后端全量单元/接口测试基线。
- **正式验收记录**：未提交（归属步骤 8 阶段整体验收；该阶段提交修订时在上方「阶段/切片验收记录」建立链接，此处不另填用户结论）

<a id="t-039-调度"></a>
### T-039 调度

- **拓扑 / 来源**：分离式 / PRD
- **影响位置**：前端/原型：真实浏览器工作台性能与内存表现；服务端/API：真实后端进程在本机回环下的吞吐、并发与内存；模型/存储/数据：测量原始数组与统计报告 JSON/MD（持久归档）
- **依赖任务/契约**：T-037（基准样本与标注）与 T-038（首轮功能测试环境就绪）完成。
- **顺序/并行条件**：步骤 8 串行第 4 个任务，在 T-038 功能测试跑通后执行性能与指标测量（避免带基础功能 Bug 做压测）。 项目 `multi_agent: false`，单 Agent 串行执行，无并行派发。
- **阶段任务文档**：[STEP-8.md 中 T-039 章节](tasks/M1/STEP-8.md#t-039)
- **预期产出 / 实际产出 / 验证证据**：预期产出：`tests/benchmark/` 指标与性能测量脚本、`docs/test/test-report.md` 新增 `RUN-M1-002` 记录、`docs/test/evidence/M1/RUN-M1-002/` 原始测量 JSON 与分析报告；实际产出：未产生（待开发）；验证证据：未验证（步骤 4 计划阶段尚未执行；执行后归档至 `docs/test/evidence/M1/RUN-M1-002/` 并在所属阶段 STEP「验证与验收」回填实际证据链接）
- **阻塞 / 下一步**：前置 T-038 未完成前不启动 / 启动第一步：生成并校验 50,000 节点性能样本与节点计数。
- **正式验收记录**：未提交（归属步骤 8 阶段整体验收；该阶段提交修订时在上方「阶段/切片验收记录」建立链接，此处不另填用户结论）

<a id="t-040-调度"></a>
### T-040 调度

- **拓扑 / 来源**：分离式 / PRD
- **影响位置**：前端/原型：左右沙箱预览、点选覆盖层与导出单 HTML 的安全边界；服务端/API：全部 5 个后端接口的安全与异常输入边界；模型/存储/数据：日志文件、临时目录落盘文件、`localStorage` 内容的安全审计
- **依赖任务/契约**：T-036（安全用例定义）完成；系统已在真实环境可运行（T-038 环境就绪）。
- **顺序/并行条件**：步骤 8 串行第 5 个任务，与 T-038/T-039 顺序执行（单 Agent 串行）；所有测试完成后统一在 T-041 做缺陷闭环与整版回归。 项目 `multi_agent: false`，单 Agent 串行执行，无并行派发。
- **阶段任务文档**：[STEP-8.md 中 T-040 章节](tasks/M1/STEP-8.md#t-040)
- **预期产出 / 实际产出 / 验证证据**：预期产出：`tests/security/` 安全专项测试脚本与用例集、`docs/test/test-report.md` 新增安全测试 `RUN` 记录、`docs/test/evidence/M1/RUN-M1-003/` 安全测试脱敏证据；实际产出：未产生（待开发）；验证证据：未验证（步骤 4 计划阶段尚未执行；执行后归档至 `docs/test/evidence/M1/RUN-M1-003/` 并在所属阶段 STEP「验证与验收」回填实际证据链接）
- **阻塞 / 下一步**：前置 T-039 未完成前不启动（按计划串行） / 启动第一步：启动本机蜜罐服务并编写 SSRF 零到达测试脚本。
- **正式验收记录**：未提交（归属步骤 8 阶段整体验收；该阶段提交修订时在上方「阶段/切片验收记录」建立链接，此处不另填用户结论）

<a id="t-041-调度"></a>
### T-041 调度

- **拓扑 / 来源**：分离式 / PRD
- **影响位置**：前端/原型：所有修复涉及的前端模块与回归测试；服务端/API：所有修复涉及的后端模块与回归测试；模型/存储/数据：Bug 记录文档（按需）、`docs/test/test-report.md`、持久证据目录
- **依赖任务/契约**：T-036、T-037、T-038、T-039、T-040 全部完成并留有真实执行结果。
- **顺序/并行条件**：步骤 8 串行收口任务（第 6 个）；全部测试执行完成后统一做缺陷闭环与整版回归，最后提交步骤 8 阶段验收。 项目 `multi_agent: false`，单 Agent 串行执行，无并行派发。
- **阶段任务文档**：[STEP-8.md 中 T-041 章节](tasks/M1/STEP-8.md#t-041)
- **预期产出 / 实际产出 / 验证证据**：预期产出：`docs/test/test-report.md`（完整逐轮与最终汇总）、缺陷修复代码与新增回归测试、`docs/test/evidence/M1/` 下各 `RUN-*` 与 `M1-8-r1` 长期证据目录、`project-progress.md` 步骤 8 验收记录；实际产出：未产生（待开发）；验证证据：未验证（步骤 4 计划阶段尚未执行；执行后归档至 `docs/test/evidence/M1/M1-8-r1/` 并在所属阶段 STEP「验证与验收」回填实际证据链接）
- **阻塞 / 下一步**：前置 T-040 未完成前不启动 / 启动第一步：汇总各轮未过项并逐条核对 Bug 登记完整性。
- **正式验收记录**：未提交（归属步骤 8 阶段整体验收；该阶段提交修订时在上方「阶段/切片验收记录」建立链接，此处不另填用户结论）

<a id="t-042-调度"></a>
### T-042 调度

- **拓扑 / 来源**：分离式 / PRD
- **影响位置**：前端/原型：无代码功能变更（纯运行交付文档）；服务端/API：文档记录真实运行的 API 前缀与健康检查入口；模型/存储/数据：`docs/deploy/项目部署文档.md`
- **依赖任务/契约**：步骤 8 已验收通过（`22-stage-gates.md` 步骤 9 最低前置件要求步骤 8 达准入口径）。
- **顺序/并行条件**：步骤 9 第 1 个任务，在步骤 8 验收通过后执行；先备好运行说明再按说明做真实运行验证与适用性核对。 项目 `multi_agent: false`，单 Agent 串行执行，无并行派发。
- **阶段任务文档**：[STEP-9.md 中 T-042 章节](tasks/M1/STEP-9.md#t-042)
- **预期产出 / 实际产出 / 验证证据**：预期产出：`docs/deploy/项目部署文档.md`、`docs/test/evidence/M1/M1-9-r1/` 部署文档命令与键名自检报告；实际产出：未产生（待开发）；验证证据：未验证（步骤 4 计划阶段尚未执行；执行后归档至 `docs/test/evidence/M1/M1-9-r1/` 并在所属阶段 STEP「验证与验收」回填实际证据链接）
- **阻塞 / 下一步**：前置步骤 8 验收通过未满足前不启动 / 启动第一步：读取实际包配置与 `.env.example` 并核对命令清单。
- **正式验收记录**：未提交（归属步骤 9 阶段整体验收；该阶段提交修订时在上方「阶段/切片验收记录」建立链接，此处不另填用户结论）

<a id="t-043-调度"></a>
### T-043 调度

- **拓扑 / 来源**：分离式 / PRD
- **影响位置**：前端/原型：本地运行交付页面（由 FastAPI `127.0.0.1:18080` 同源提供）；服务端/API：同源 `/api/v1/*` 与健康检查（固定端口 `18080`）；模型/存储/数据：`project-progress.md`（步骤 9 状态/确认/最终验收与快照）、`project-dev-plan.md`（M1 完结字段）、STEP 文件完结标记、`dev-info.md` 运行基线表
- **依赖任务/契约**：T-042（部署说明文档）完成，且步骤 8 已达准入口径（`已完成 + 已通过` 或按门控获准的条件通过）。
- **顺序/并行条件**：步骤 9 收口任务（第 2 个），在 T-042 完成后执行；内含两个顺序门控：先步骤 9 适用性确认，再最终交付验收，最后完结收尾。 项目 `multi_agent: false`，单 Agent 串行执行，无并行派发。
- **阶段任务文档**：[STEP-9.md 中 T-043 章节](tasks/M1/STEP-9.md#t-043)
- **预期产出 / 实际产出 / 验证证据**：预期产出：`docs/deploy/项目部署文档.md`（经实操校准定稿）、`docs/test/evidence/M1/M1-9-r1/` 干净副本从零运行交付验证证据包、`docs/info/dev/dev-info.md`（运行版本基线更新）、`project-progress.md`（步骤 9 适用性确认/验收与最终交付记录、里程碑完结快照）、`project-dev-plan.md` 与相关 STEP 的完结标记（仅在最终交付验收通过后填写）；实际产出：未产生（待开发）；验证证据：未验证（步骤 4 计划阶段尚未执行；执行后归档至 `docs/test/evidence/M1/M1-9-r1/` 并在所属阶段 STEP「验证与验收」回填实际证据链接）
- **阻塞 / 下一步**：前置步骤 8 验收通过未满足前不启动 / 启动第一步：核对步骤 8 准入口径并向用户提交步骤 9 适用性核对说明。
- **正式验收记录**：未提交（归属步骤 9 阶段整体验收；该阶段提交修订时在上方「阶段/切片验收记录」建立链接，此处不另填用户结论）

---

## 模块索引

> 只记录模块到任务 ID 与阶段任务文档的索引，不重复任务状态、负责人、优先级或阻塞信息（均以「任务池」为准）。

| 模块 | 任务 ID | 阶段任务文档 |
|---|---|---|
| 工作台 UI 与设计基线 | T-001、T-002、T-003、T-004、T-006、T-020、T-021 | [STEP-5A](tasks/M1/STEP-5A.md)、[STEP-5B](tasks/M1/STEP-5B.md)、[STEP-5C](tasks/M1/STEP-5C.md) |
| 点选与三色标记交互 | T-003、T-004、T-006、T-019、T-021、T-034、T-040 | [STEP-5A](tasks/M1/STEP-5A.md)、[STEP-5B](tasks/M1/STEP-5B.md)、[STEP-5C](tasks/M1/STEP-5C.md)、[STEP-7](tasks/M1/STEP-7.md)、[STEP-8](tasks/M1/STEP-8.md) |
| 会话状态与请求 | T-004、T-005、T-019、T-031、T-032、T-035 | [STEP-5B](tasks/M1/STEP-5B.md)、[STEP-5C](tasks/M1/STEP-5C.md)、[STEP-6](tasks/M1/STEP-6.md)、[STEP-7](tasks/M1/STEP-7.md) |
| 后端契约与接口装配 | T-005、T-022、T-023、T-025、T-029、T-030、T-031、T-033、T-034 | [STEP-5B](tasks/M1/STEP-5B.md)、[STEP-5D](tasks/M1/STEP-5D.md)、[STEP-6](tasks/M1/STEP-6.md)、[STEP-7](tasks/M1/STEP-7.md) |
| 核心渲染与消毒 | T-006、T-017、T-021、T-040 | [STEP-5B](tasks/M1/STEP-5B.md)、[STEP-5C](tasks/M1/STEP-5C.md)、[STEP-8](tasks/M1/STEP-8.md) |
| 工程与工具链门控 | T-007、T-022、T-030、T-039、T-041、T-043 | [STEP-5C](tasks/M1/STEP-5C.md)、[STEP-5D](tasks/M1/STEP-5D.md)、[STEP-8](tasks/M1/STEP-8.md)、[STEP-9](tasks/M1/STEP-9.md) |
| 类型、常量与共享契约 | T-008 | [STEP-5C](tasks/M1/STEP-5C.md) |
| 核心转换流水线 | T-009、T-010、T-011、T-012、T-013、T-014、T-034、T-035、T-039 | [STEP-5C](tasks/M1/STEP-5C.md)、[STEP-7](tasks/M1/STEP-7.md)、[STEP-8](tasks/M1/STEP-8.md) |
| Turndown 与正确性规则 | T-015、T-017 | [STEP-5C](tasks/M1/STEP-5C.md) |
| 导出与元数据 | T-016、T-018、T-020、T-033、T-034、T-035 | [STEP-5C](tasks/M1/STEP-5C.md)、[STEP-6](tasks/M1/STEP-6.md)、[STEP-7](tasks/M1/STEP-7.md) |
| 图片双模式 | T-016、T-019、T-032、T-033、T-034 | [STEP-5C](tasks/M1/STEP-5C.md)、[STEP-6](tasks/M1/STEP-6.md)、[STEP-7](tasks/M1/STEP-7.md) |
| 后端安全出站 | T-024、T-025、T-028、T-031、T-040 | [STEP-5D](tasks/M1/STEP-5D.md)、[STEP-6](tasks/M1/STEP-6.md)、[STEP-8](tasks/M1/STEP-8.md) |
| 后端文件与编码解析 | T-025、T-027、T-032 | [STEP-5D](tasks/M1/STEP-5D.md)、[STEP-6](tasks/M1/STEP-6.md) |
| 临时资源与图片下载 | T-026、T-028、T-029、T-033、T-035 | [STEP-5D](tasks/M1/STEP-5D.md)、[STEP-6](tasks/M1/STEP-6.md)、[STEP-7](tasks/M1/STEP-7.md) |
| 测试与基准资产 | T-036、T-037、T-038、T-039、T-040、T-041 | [STEP-8](tasks/M1/STEP-8.md) |
| 交付与运行文档 | T-042、T-043 | [STEP-9](tasks/M1/STEP-9.md) |

---

## 风险与阻塞

- **当前阶段门控**：步骤 1-2（PRD v0.7）与步骤 3（技术架构，`M1-3-r2`）均已验收通过。当前阶段 4 处于 `待验收 + 待结论`（提交修订 [M1-4-r1](#m1-4-r1)，提交时间 2026-12-24 17:56）；用户此前的“进入步骤 4”授权仅覆盖步骤 4 拆解本身，**不含进入步骤 5A 的授权、未授予跨阶段托管，也不授权写业务源码或初始化 `web/package.json`、`server/pyproject.toml` 与锁文件**。须待用户对 `M1-4-r1` 明确验收通过并授权进入 5A 后方可继续。
- **已确认生效的 4 项口径（不再是待确认事项）**：技术栈精确基线（`tailwindcss` 在 `devDependencies`）、PRD 用例 7 URL 测试预期 `https://target-site.com/post/doc`（不改 PRD）、去噪标记/点选沙箱 `allow-same-origin`（无 `allow-scripts`）细化与 `sandbox=""` 预览去 `href`、`raw-full` 用例 1 分模式断言口径（不改 PRD）——均已登记在上方「用户确认记录」，后续步骤 4/5/8 直接遵循。
- **验收基线可回取性**：`M1-3-r2` 提交时原始文件快照保存在工作区 `docs/test/evidence/M1/M1-3-r2/submission-snapshot/`（不可变，已验证哈希一致）；验收生效后（仅 ADR 状态与头部生效标记更新）的文件快照保存在 `docs/test/evidence/M1/M1-3-r2/accepted-snapshot/`；回归脚本与原始测试日志在 `docs/test/evidence/M1/M1-3-r2/verification/`。均在**工作区内持久保存**且未被 `.gitignore` 忽略，可纳入版本管理（尚未执行 Git 提交）。
- **留待后续阶段（步骤 4/5/8）完成的工作与未验证项**：
  - 基准标注集（≥12 固定合成样本 + ≥10 公开网页及核心元素人工标注清单，H-18）需在步骤 4 拆解为明确任务，并在步骤 8 前固化。
  - 冻结 PRD 全部 71 个 Given/When/Then 业务场景须在 5C/5D/6/7/8 对实际应用代码执行并达到 100% 通过（现有 spike/回归证明底层机制可行，不替代业务验收）。
  - 步骤 4 拆解时需覆盖：正式应用全链路 50,000 节点/2MB P95 ≤2.5s 实测、≥5 并发、导出文件独立解析器回读、外部 CSS 不可达降级、复杂行号 DOM 与 KaTeX 长尾边界、固定 IP/SNI 回归测试等验证项，以及步骤 5C/5D 前依赖锁文件初始化与审计门控任务（22 生产 + 14 开发前端依赖、8 生产 + 4 开发后端依赖）。
  - `httpx._pool` 私有字段耦合已锁版本并约束升级回归；后端重启后无外部在线 URL 的内嵌图片需重新导入源文件恢复（界面提示，不产本地死链）。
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

### 2026-12-24 17:56 进度快照

**当前进度**：步骤 4 任务拆解与开发计划已提交验收；里程碑 M1 共 43 个开发/验证任务全部进入任务池（状态均 `待开发`，完成 0/43）

**已完成**：
- 步骤 4 高层里程碑计划 `docs/plan/project-dev-plan.md`、8 个执行阶段入口 `STEP-5A.md`～`STEP-9.md`（43 个任务卡与验收计划）、任务池调度详情与模块索引编制完成

**进行中**：
- 无开发中业务任务（步骤 4 提交后停在阶段验收门控）

**下一步**：
- 等待用户审阅步骤 4 验收摘要并给出验收结论；验收通过且用户明确授权进入 5A 后，从 `T-001` 启动前端原型设计

**风险与阻塞**：
- 当前唯一门控为步骤 4 待用户验收（阶段 4 状态 `待验收 + 待结论`），阻塞 5A 启动；不阻塞用户对计划文档的只读审阅

**关键决策/变更**：
- 阶段编排建议采用整阶段串行 `5A → 5B → 5C → 5D → 6 → 7 → 8 → 9`（单 Agent 分别验收，不合并 5C/5D），5C 用 Mock 适配器闭环前端、5D 内部 URL 安全链路优先于文件/图片服务；步骤 9 适用性留待届时按门控提交用户确认，不预签

**验证与验收状态**：
- 文档终检、任务一致性检查、官方只读脚本与 `M1-4-r1` 持久快照哈希回读全部通过；业务功能、71 场景、性能与渗透测试均未执行（属计划阶段未验证项）
