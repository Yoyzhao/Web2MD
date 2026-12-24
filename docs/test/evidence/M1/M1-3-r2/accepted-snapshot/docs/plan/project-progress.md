# 项目进度跟踪 — Web2MD

> 本文件是项目进度、阶段状态与验收结论的唯一权威入口。流程：`fullstack-general`（Skill 版本基线 `general-1.71.8`），工作模式：标准路径（未叠加托管授权）。

## 当前入口

| 交付线 / 版本 | 能试什么、从哪里进入 | 预期结果 | 已知限制 / 待决定事项 | 下一验收节点 | 依据 / 更新时间 |
|---|---|---|---|---|---|
| M1 / v1.0.0（未开始编码） | 尚无可运行应用；PRD v0.7 与步骤 3 技术架构基线（v1.1）均已验收通过并生效 | 用户明确授权进入步骤 4 后，产出里程碑任务拆解、开发计划与任务验收标准并提交步骤 4 验收 | 当前按标准路径停在步骤 3 完成点（本次用户授权为“验收通过，确认四项推荐”，未包含进入步骤 4） | 步骤 4 任务拆解验收（待用户明确指令后启动） | [M1-3-r2](#m1-3-r2) 已于 2026-12-24 14:04（UTC+8）验收通过 |

**Agent 接手**：先读 `docs/rules/project-rules.md` 与本页，再读已生效基线：冻结 [PRD v0.7](../prd/prd.md)（SHA256 `5d0668b3a0d640a84784837504ef084030889c73afe8d6b05cdfb20b0e0fc480` 未变）、[tech-arch.md](../tech/tech-arch.md) `v1.1`、[api-contract.md](../tech/api-contract.md) `v1.1` 与 [dev-info.md](../info/dev/dev-info.md) `v1.1`。**步骤 1-2 与步骤 3 均已验收通过**（步骤 3 对应 [M1-3-r2](#m1-3-r2)，用户原话“验收通过，确认四项推荐”）。**当前无进行中的未完成任务**：用户本次未授权自动进入步骤 4，下一步须待用户明确指令（如“进入步骤 4”）后，加载 `3-task-breakdown-rules.md` 进入步骤 4 任务拆解，创建 `docs/plan/tasks/M1/STEP-4.md` 阶段入口与任务卡，编排顺序遵循“URL 主链路第一重点 → 文件导入第二重点 → 粘贴 HTML 辅助”，完成后提交步骤 4 用户验收。

## 待办与下一步总览

| 类型 | 编号 | 一句话 | 对下一步的影响 | 链接 |
|---|---|---|---|---|
| 下一阶段准入等待 | 进入步骤 4 | 步骤 3 技术架构已验收通过并生效，架构基线无未决待确认项；等待用户明确指令进入步骤 4 | 收到用户明确“进入步骤 4”等指令后，Agent 方可启动步骤 4 任务拆解并在完成后提交步骤 4 验收 | [M1-3-r2](#m1-3-r2) |

## 项目概览

| 项目名称 | Web2MD（HTML / 网页转 Markdown 对比工具） |
|---------|-----------|
| 项目拓扑 | 分离式（前端 TypeScript + 浏览器内 Turndown；后端 Python 轻量 API 负责 URL 抓取与本地网页文件解析） |
| 开始日期 | 2026-12-23（UTC+8） |
| 预计结束 | 待定（不预设无依据日期，步骤 4 制定开发计划时明确） |
| 交付基线 | 无（首轮开发） |
| 最后更新 | 2026-12-24 14:04（UTC+8） |

## 里程碑概览

- [ ] **M1** Web2MD 核心转换与对比导出工具 — 候选版本：v1.0.0（步骤 3 已验收确认基线）；预计完成日期：待定

## 阶段推进概览

| 阶段/切片 | 名称 | 状态 | 验收状态 | 当前修订或依据 |
|----------|------|------|---------|----------------|
| 1-2 | PRD | 已完成 | 已通过 | [M1-1-2-r7](#m1-1-2-r7)（PRD v0.7 定稿冻结，2026-12-23 用户明确“验收通过，进入步骤3”） |
| 3 | 技术架构 | 已完成 | 已通过 | [M1-3-r2](#m1-3-r2)（2026-12-24 14:04 用户明确“验收通过，确认四项推荐”） |
| 4 | 任务拆解 | 待启动 | 未提交 | |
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
- **提交时间 / 范围**：2026-12-24 13:22（UTC+8） / 架构评审整改后的步骤 3 全量修订：按用户明确指示“按建议修订修复”，按 `22-stage-gates.md`「待验收提交失效」先将 `M1-3-r1` 作废并转 `进行中 + 未提交`（见 [M1-3-r1](#m1-3-r1) 事件记录，原历史保留），完成：① 4 项阻断级修复——B1（`baseUrl` 为空时交 Readability 前清理不可解析相对 `href`/`src` 防 `doc.baseURI` 改写为 `localhost`）、B2（主标题恢复优先按原 `<h1>` 文本 `sourceH1Text` 原地改名匹配，只在无 `<h1>` 且匹配不到时才补，杜绝 `<title>` 带站点后缀产生双标题）、B3（Step 1③ 按面板 `uid` 快照 Tab 标签、`aria-selected` 与分组 `tabMeta`，Step 5① 读快照选激活面板）、B4（Step 5② 隐藏豁免仅限标记根容器自身 `hasAttribute`，禁止 `closest` 子树豁免，默认保留面板根也打豁免标记）；② 5 项影响级修复——I1（左栏预览 `srcdoc` 移除所有 `<a>` 的 `href`/`target`/`ping`/`download` 转存 `data-preview-href`/`title`，结构层消除 `sandbox=""` 下不可拦截的自导航；可读沙箱再叠加父页面监听）、I2（含 `<pre>`/嵌套表/`colspan`/`rowspan` 复杂表格由 `w2mComplexTableHtml` 保留 HTML `<table>`，与管道规则互斥，关闭 `tables` 时不输出表格）、I3（新增 `StyleProbe` 快照接口统一计算样式与矩形先读后写，禁止 jsdom 默认 `0×0` 矩形断言几何规则）、I4（验收快照、回归脚本与原始日志改存**工作区持久目录** `.artifacts/acceptance/M1-3-r2/`，废弃已验证不可靠的 `%TEMP%` 快照路径）、I5（明确 PRD 用例 1 `raw-full` 测试断言口径，列入请用户判断）；③ 4 项建议级落实——S1（`tailwindcss` 归入 `devDependencies`，前端变为 22 生产 + 14 开发依赖并实测构建与审计通过）、S2（YAML 只用 `yaml` 库双引号序列化、按钮/表单统一在 Step 2 删除、统一 `scopeRoot` 变量名）、S3（`markdown` 派生更新统一在 `sessionReducer` 内基于最新 `state` 原子归并）、S4（DOMPurify 前预删非 checkbox `input`，hook 内不 `removeChild`）。未修改冻结 PRD v0.7，未写业务源码，未进入步骤 4
- **基线与验收材料**：
  - 仓库检出基线：`main` 分支，HEAD `3e5731ffa804f2b86795cc6917942f9bb166f508`（未执行 `git init`/`git add`/`git commit`）。**工作区持久快照目录**：`E:\Desktop\Workspace2\Web2MD\.artifacts\acceptance\M1-3-r2\snapshot\`（含下列全部材料、冻结 PRD、写入后的 `project-progress.md` 快照副本及 `manifest.json` 哈希清单；该目录在工作区内持久保存且被 `.gitignore` 忽略不进 Git 索引）。历史快照说明：原 `M1-3-r1` 存于 `%TEMP%` 的快照经后续实测已被环境清空（目录文件数为 0），但本次修订前已核对当时工作区 12 项文件哈希与 `M1-3-r1` 记录 **12/12 一致**、基线正文未丢失；本修订不再使用 `%TEMP%` 作为回取位置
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
  - **整改专项回归（本轮新增并真实执行，全部通过）**：可复跑脚本 `.artifacts/acceptance/M1-3-r2/evidence/run_regression.py`（SHA256 记录见快照 manifest 与 evidence 目录）在干净临时环境用精确版本依赖实跑 Node 断言测试，输出 **`REGRESSION_TOTAL=11 REGRESSION_PASSED=11`**、**`REGRESSION_OK`**（退出码 0；原始日志 `.artifacts/acceptance/M1-3-r2/evidence/regression-stdout.log`，SHA256：`5c8d19d157aa74c8d4bfa5bc3f134374ac97a29eff1b47e582a9af8653ddce76`）。11 项覆盖：B1 空基准不产 `localhost`（链接转纯文本、图片恢复相对 `src`）与有基准正常绝对化（2 项）、B2 带后缀 `title` 仅一个 `<h1>` 及补/不补边界（2 项）、B3 非第一激活 Tab 选中 `p2`（1 项）、B4/`keepAllTabs` 面板内隐藏广告被删且正文完整（2 项）、I2 混合表普通表管道正确且含 `<pre>` 表回读 `<pre>` 内代码逐字相等（1 项）、I2 `tables=false` 不输出表格（1 项）、I3 注入 `StyleProbe` 快照正确区分 1400×300 横幅与 100×60 挂件（1 项）、I1 预览构造无 `a[href]` 且 CSP meta 居 `<head>` 首位（1 项）。
  - **S1 分组调整与依赖安全实测**：含 `tailwindcss@4.3.5` 在 `devDependencies` 的精确依赖集重新安装（`minimumReleaseAge: 1440` 零豁免），`pnpm audit --registry=https://registry.npmjs.org` 输出 `No known vulnerabilities found`（exit 0）；含 `@import "tailwindcss"` 与 `@apply` 的入口经 `vite build` 成功编译生成 6070 字节 CSS（exit 0）。
  - **真实 Chrome 隔离上下文验证 I1（无痕隔离环境）**：在 `isolatedContext=w2m-arch-review-incognito` 独立浏览器上下文中，用真实 `DOMParser` 构造修复后预览并挂载 `<iframe sandbox="">`，通过 MCP `press_key` 发送真实键盘 `Enter`/`Tab`/`Enter` 激活尝试：iframe `load` 次数保持 **1**（无自导航离开 `about:srcdoc`）、`contentDocument` 仍为 **`null`**、无障碍树中链接文字变为纯文本（非带 URL 链接角色）、正文完整、`window.__xss` 为 `undefined`（记录于 `.artifacts/acceptance/M1-3-r2/evidence/chrome-i1-result.json`）。测试后已关闭该页并销毁隔离上下文。对照基线（无监听时链接激活 `load` 1→2）证明原方案在 `sandbox=""` 下的漏洞真实存在、修复有效。
  - **评审中的客观证伪记录（未误报问题）**：评审时对“纯图教程会被 Readability 判失败回退”与“Readability 会导致 `uid` 重复”的怀疑经真实运行证伪（20 图 20 字图注在 `charThreshold: 80` 下提取出全部 20 图；测试输出中 `data-w2m-uid` 无重复），已在 `tech-stack-selection.md` 5.6 与架构正文中如实区分，未将未证实怀疑写入设计缺陷。
  - **此前已完成的底座验证结论仍然有效（选型版本与后端代码未变）**：后端 51 项安全/解析 spike 全过（`ALL 51 BACKEND SPIKE CHECKS PASSED`）、不含 `cryptography` 的最终依赖 `uv.lock` 36 非根包 / 生产 23 包 `pip-audit` 均 0 漏洞（exit 0）；前端 `pnpm audit` 0 漏洞；选定 React+Radix+Tailwind 首屏静态闭包 248.5 KB gzip（懒加载 +172.0 KB，预算 ≤800 KB）；后端真实监听空闲内存 WorkingSet 47.4 MB（预算 ≤150 MB）。诚实边界同前：spike 草稿脚本本身未按生产规范标注类型，其 lint 结果不作为正式门禁依据，正式 Ruff/mypy/pytest-asyncio 配置已单独实测通过。
  - **官方脚本与串行终检**：`check_local_secrets.py --root .` exit 0；`check_project_info.py --root . docs/info/dev/dev-info.md` exit 0（`核对 1 条事实，0 个错误`）。持久化自写终检 `.artifacts/acceptance/M1-3-r2/evidence/doc_check.py` 与终检汇总脚本核对通过（输出 `ALL_M1_3_R2_VERIFIED`）：冻结 PRD SHA256 未变；本记录全部材料 SHA256 与磁盘一致；所有交付文档相对链接与锚点（含 `#m1-3-r2` 与保留的 `#m1-3-r1` 历史锚点）全部有效；全部表格列数一致（含代码内联转义）；数据字典 8 列规范无重复；覆盖矩阵含 `P0-1`～`P0-10` 与 NFR；B1–B4 旧错误写法已清除且新规则已写入；工作区持久快照目录与 `manifest.json` 哈希回读一致。
- **结论 / 用户反馈 / 通过时间**：已通过 / 用户明确回复“验收通过，确认四项推荐”（明确覆盖本提交修订 `M1-3-r2` 的步骤 3 技术架构、API 契约与 ADR 基线，并确认 4 项推荐口径） / 2026-12-24 14:04（UTC+8）
- **提交事件**：2026-12-24 13:22（UTC+8）在完成评审整改、11 项回归与 Chrome 隔离环境实测、持久快照及全部终检通过后，提交修订 `M1-3-r2` 验收（关联原提交 [M1-3-r1](#m1-3-r1)，原提交已按待验收提交失效作废）；冻结 PRD v0.7 哈希未变；停在 `待验收 + 待结论` 不进入步骤 4。；2026-12-24 14:04（UTC+8）用户明确回复“验收通过，确认四项推荐”，阶段 3 转为 `已完成 + 已通过`（本次授权为验收通过与确认四项推荐，未包含自动进入步骤 4 的授权，按标准路径停在步骤 3 完成点）
- **验收生效后文件状态补充**：验收通过后仅将 4 篇 ADR 状态由 `提议` 转为 `已接受` 并同步文档头部“生效依据”状态文字与 `INDEX.md` 状态列（**技术决策、契约字段、流水线规则正文均未改动**）；上方“基线与验收材料”保留的是提交验收时原始哈希，与不可变提交快照 `.artifacts/acceptance/M1-3-r2/snapshot/` 完全一致可回取。验收生效后当前各材料文件的 SHA256 如下（并已快照至 `.artifacts/acceptance/M1-3-r2/accepted-snapshot/` 附 `manifest.json`）：
  - `docs/info/dev/dev-info.md`：`316a1166761da762da34558382831d0759ff80de3ed5937e40453d9815fefc6d`
  - `docs/tech/tech-arch.md`：`059dae31bf7689431996c39dd286726bd13bbac57f5de2045c91b2cff0b709cc`
  - `docs/tech/api-contract.md`：`33157a2327ce478431c3fec1ae1d70382d73a61359a42f06322faeb1829cfee1`
  - `docs/tech/INDEX.md`：`210f1c37280322a1f9cfe788fab6881de783f6ff79e7361b92e4040b22333435`
  - `docs/tech/research/tech-stack-selection.md`：`66bfed9b4d9be1bfc0d1dfc74ddc45cf02af9440e47926e1e99845496247b61b`
  - `docs/tech/arch/ADR-001-前后端技术栈与本地资源打包选型.md`：`e805b87345adc2fce45eb01d5a7226c6db15991cd7c13882d4baf2ee86e73fe1`
  - `docs/tech/arch/ADR-002-无持久化会话模型与受控临时资源生命周期.md`：`9cd19c7240a12072dad9bbf09d2a7c83c0545a12232e22260ff7ff2227489f52`
  - `docs/tech/arch/ADR-003-本地交付运行形态与端口约定.md`：`c8227d999745e342676f14f18fc613142ae6dbd94bb3b7b6e21c6d2ede08b65c`
  - `docs/tech/arch/ADR-004-安全出站抓取固定IP连接与内容沙箱防线.md`：`b641bc721e039304e6c8bd9040f7d494d7b761f1d6b5c2d2d068754d75c7a86d`
  - `docs/rules/project-rules.md`：`5fea8337626d8d372d72d00a5de5d46632d23a961962cb148bb75ecd1b5f5193`
  - `.gitignore`：`fed878aed4eab9daffd109918055093162d99033d38fc99778b392289c8ce295`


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

## 风险与阻塞

- **当前阶段门控**：步骤 1-2（PRD v0.7）与步骤 3（技术架构，`M1-3-r2`）均已验收通过，无阶段门控阻塞或待验收提交。用户本次授权仅为“验收通过，确认四项推荐”，**未包含进入步骤 4 的授权、未授予跨阶段托管**；Agent 已按标准路径停在步骤 3 完成点，须待用户明确指令后进入步骤 4。
- **已确认生效的 4 项口径（不再是待确认事项）**：技术栈精确基线（`tailwindcss` 在 `devDependencies`）、PRD 用例 7 URL 测试预期 `https://target-site.com/post/doc`（不改 PRD）、去噪标记/点选沙箱 `allow-same-origin`（无 `allow-scripts`）细化与 `sandbox=""` 预览去 `href`、`raw-full` 用例 1 分模式断言口径（不改 PRD）——均已登记在上方「用户确认记录」，后续步骤 4/5/8 直接遵循。
- **验收基线可回取性**：`M1-3-r2` 提交时原始文件快照保存在工作区 `.artifacts/acceptance/M1-3-r2/snapshot/`（不可变，已验证哈希一致）；验收生效后（仅 ADR 状态与头部生效标记更新）的文件快照保存在 `.artifacts/acceptance/M1-3-r2/accepted-snapshot/`；回归脚本与原始测试日志在 `.artifacts/acceptance/M1-3-r2/evidence/`。均在**工作区内持久保存**且被 `.gitignore` 忽略。
- **留待后续阶段（步骤 4/5/8）完成的工作与未验证项**：
  - 基准标注集（≥12 固定合成样本 + ≥10 公开网页及核心元素人工标注清单，H-18）需在步骤 4 拆解为明确任务，并在步骤 8 前固化。
  - 冻结 PRD 全部 71 个 Given/When/Then 业务场景须在 5C/5D/6/7/8 对实际应用代码执行并达到 100% 通过（现有 spike/回归证明底层机制可行，不替代业务验收）。
  - 步骤 4 拆解时需覆盖：正式应用全链路 50,000 节点/2MB P95 ≤2.5s 实测、≥5 并发、导出文件独立解析器回读、外部 CSS 不可达降级、复杂行号 DOM 与 KaTeX 长尾边界、固定 IP/SNI 回归测试等验证项，以及步骤 5C/5D 前依赖锁文件初始化与审计门控任务（22 生产 + 14 开发前端依赖、8 生产 + 4 开发后端依赖）。
  - `httpx._pool` 私有字段耦合已锁版本并约束升级回归；后端重启后无外部在线 URL 的内嵌图片需重新导入源文件恢复（界面提示，不产本地死链）。
- **PRD 产品风险继续适用**（PRD 7.3）：SPA/反爬静态抓取受限（空壳/截断警告 + 浏览器另存导入兜底）、合并单元格表格语法边界（架构已对复杂表保留 HTML `<table>` 并在界面说明）、图片防盗链部分失败保留在线 URL（H-10）、真实网页去噪长尾由三档模式与点选模式人工闭环兜底。
