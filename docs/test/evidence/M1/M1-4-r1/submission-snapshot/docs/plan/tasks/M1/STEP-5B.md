# STEP-5B 前端调整完善

## 任务索引

- **里程碑**：M1
- **阶段**：5B
- **本轮基线**：无（首轮开发；前置已验收基线为冻结 PRD v0.7 与技术架构/契约 v1.1，不含旧版本交付 CHG）
- **进度入口**：[project-progress.md](../../project-progress.md)
- **项目拓扑**：分离式

## 阶段任务清单

| 任务 ID | 业务切片（如有） | 一句话范围 | 影响位置 | 详情 |
|---|---|---|---|---|
| T-004 | 状态与交互细化 | 按 PRD 6.4 全部 12 类场景细化界面状态、文案、恢复动作与点选 dirty 原子回滚交互并更新可交互原型 | `docs/prototype/index.html`、`docs/prototype/app.js`、`docs/prototype/design-spec.md` | [任务详情](#t-004) |
| T-005 | 共享契约细化 | 在 `api-contract.md` 全局规范内补齐字段级 UI 校验、zod schema 约定、封闭错误码与警告视图模型映射并冻结 5B 契约版本 | `docs/tech/api-contract.md`、`docs/tech/INDEX.md`、`docs/prototype/design-spec.md` | [任务详情](#t-005) |
| T-006 | 前端边界冻结 | 冻结 `resolvePreviewSandbox`、预览 srcdoc、点选覆盖层与事件清理、CodeMirror 懒加载封装接口契约并完成 5B 整阶段一致性核对 | `docs/prototype/design-spec.md`、`docs/tech/api-contract.md`（仅交叉引用核对） | [任务详情](#t-006) |

> 本表只用于阶段内任务定位。状态、负责人、优先级、调度依赖、阻塞和下一步以 [project-progress.md](../../project-progress.md) 任务池为准，不在此复制。

<a id="t-004"></a>
## 全量状态矩阵、异常恢复与点选原子交互细化

任务 ID：T-004

### 目标与边界

#### 目标
将 5A 草案补齐为覆盖空/加载/警告/错误/dirty/过期/离线/图片部分失败/截断/点选全状态的 5B 交互定稿。

#### 范围内
- 逐项细化 PRD 6.4 表 12 行（初始空态、解析/抓取中、成功且有警告、业务错误、手动修改后重转冲突、临时资源过期、后端离线、图片本地下载中、图片部分下载失败、智能正文回退全文去噪、点选模式开启中、疑似登录墙/正文截断警告）
- 明确加载中保留上次结果的呈现方式（本设计选用：保留上次结果 + 顶部非遮挡“正在更新…”进度条与结果区轻半透明，不白屏闪骨架），按钮禁用并显示“取消”
- 定义错误/警告条堆叠去重键（按 `code` 去重更新详情）、常驻与可关闭规则、`requestId` 展示与复制错误摘要动作
- 定义 `isDirty` 时两类触发源分流：新输入（新 URL/新文件/确认粘贴）正常替换；同输入重转（改参数/切模式/排除/点选）先弹确认（覆盖重转并存 `manualBackup` / 取消原样回滚）
- 细化点选 `pendingPointDraft` 原子快照交互：dirty 时预览仅高亮暂存，已生效选择器与右栏不变，取消完全回滚，确认一次性提交；退出点选清理监听与恢复 `onlyInScope`
- 在 `docs/prototype/` 增加“状态演示切换器”（仅原型工具条，标注 5C 不交付该调试开关），可一键预览全部 12 类状态

#### 范围外
- 不修改已冻结 PRD v0.7 与业务规则，不新增第 13 类业务场景或 P1 功能（如 Diff 视图、撤销栈跨输入保留）
- 不实现真实后端请求或 Turndown 流水线（原型用模拟状态驱动）
- 不做字段级 zod/错误码契约落盘（归 T-005）

#### 不变项（重构任务必填）
- 无（非重构任务）

### 技术方案

#### 影响位置
- **页面/组件/状态**：`docs/prototype/index.html`、`docs/prototype/app.js`、`docs/prototype/design-spec.md`
- **服务端路由/服务/API**：无（消费契约字段说明，正式映射归 T-005）
- **数据模型/迁移/存储**：原型状态切换内存模型（对应未来 `SessionState` 切片草图写入 `design-spec.md`）

#### 模块协作（新增模块或跨模块时按需填写）

`sessionReducer` 状态切片（未来 `state/sessionReducer.ts`）→ 状态矩阵各场景 props 派生 → `StatusBanner`/`WarningSummary`/确认弹窗/输入与对比面板；5B 产出供 5C T-019（reducer/controller）与 T-020/T-021（组件）直接按表实现。

#### 实现说明

- 严格区分“新输入”与“同输入重转”：新 URL、上传新文件、粘贴确认属于新输入，成功后清空 `includeSelector`、`includeTargetUid`、`pickedExcludeStack` 与 `customCssSelectors`（注意 H-13/规则：`customCssSelectors` 在 P0-10 写加载新文档清空——执行口径以 PRD P0-10“`includeSelector`、`pickedExcludeStack` 与手输 `customCssSelectors` 均仅对当前文档会话有效，加载新 URL/新文件/粘贴新 HTML 时全部自动清空”为准，而“全部重置”按钮只清前两者保留 `customCssSelectors`）。
- 在 `design-spec.md` 明确写出上述区分，避免把“全部重置按钮保留手输 CSS”误套到“加载新文档清空手输 CSS”上（对应 P0-10 用例 4 与用例 6 各自不同断言）。
- 后端离线态：URL/文件解析按钮禁用或点击提示不可用，`本地下载` 切换提示需后端在线；粘贴 HTML 与内置示例保持可点可用，健康徽标提供“重新检测”按钮。
- 资源过期恢复：区分预览恢复（提示“重新上传原 ZIP/MHTML 文件”或“重新下载图片”）与导出自动恢复（触发存活终检无需用户先手动重导）。
- 所有警告条文案与按钮严格使用数据字典 `QualityWarning` 的 `message`/`action` 语义（`switch-to-file` 固定按钮文字 `改用网页文件导入`）。

#### 权威文档引用
- **API 契约**：[api-contract.md](../../../tech/api-contract.md) 第 3 节错误码表、数据字典 `WarningItem` 与 `QualityWarning` 行
- **技术架构**：[tech-arch.md](../../../tech/tech-arch.md) 7.1 节（点选进入/退出与 `savedOnlyInScopeBeforePick`）、7.3 节第 5 点（`requestPointCommit` 原子快照）
- **环境事实**：[dev-info.md](../../../info/dev/dev-info.md) 3 节（`state/sessionReducer.ts` 职责说明）
- **项目规则**：[project-rules.md](../../../rules/project-rules.md) 2、4 节（术语一致性与 `localStorage` 禁存正文）

### 实施步骤

1. 在 `design-spec.md` 建立 12 行状态矩阵详表，逐行写明触发条件、界面组件表现、主按钮状态、保留/清空的数据字段与恢复路径。
2. 补充“新输入 vs 同输入重转 vs 全部重置 vs 加载新文档”对四类选择器字段影响的对照表（防止 5C 实现混淆）。
3. 在原型中实现状态演示切换器与各状态条、确认弹窗、失败明细、离线横幅、过期提示的真实切换交互。
4. 用 Chrome DevTools MCP 在隔离上下文逐一触发 12 类状态，核对文案、按钮可用性与恢复行为并截图归档。

### 技术输入与交付

- **输入产物**：已验收的 5A 原型（T-001～T-003）；PRD 6.4、P0-5～P0-10 异常与边界、H-4/H-10/H-11/H-13/H-17
- **历史关联**：无（首轮开发，无既有旧版本功能或历史返工任务）
- **输出产物**：`docs/prototype/` 5B 交互定稿原型、`docs/prototype/design-spec.md`（状态矩阵详表与选择器生命周期对照表）、`docs/test/evidence/M1/M1-5B-r1/` 12 状态截图（计划路径以代码格式列出，待本任务执行时创建）
- **对接阶段**：步骤 5C 会话状态与组件开发（T-019/T-020/T-021）

### 验证与验收

> 实现前列计划，执行后补实际结果。验证按 [project-rules.md](../../../rules/project-rules.md) 与 [tech-arch.md](../../../tech/tech-arch.md) 的分层工具矩阵执行，必验项与阶段反馈按 `22-stage-gates.md` 验收分工区分。

| 验收内容与依据 | 必验或阶段反馈 | 前置条件与验证步骤 | 预期结果 | 工具或确认人 | 实际结果与判定 | 证据或补证动作 |
|---|---|---|---|---|---|---|
| PRD 6.4 全部 12 类状态在原型与 `design-spec.md` 中逐一有定义且可演示 | 必验（L2 功能） | 通过原型状态切换器依次激活 12 类状态，对照 PRD 6.4 表逐项检查表现与恢复按钮 | 12/12 场景表现与恢复路径一致，业务错误与失败不清空上次成功左右栏结果 | Agent（Chrome 实测 + DOM 断言） | 未验证（步骤 4 计划阶段，尚未执行） | 计划归档至 `docs/test/evidence/M1/M1-5B-r1/`；失败时保留原始命令输出/截图并登记 Bug 或差异，修复重跑后补证归档 |
| 选择器字段生命周期与 dirty 原子回滚规则无歧义（P0-10 用例 4、6，P0-6 用例 3） | 必验（L1 技术） | 核对 `design-spec.md` 对照表与原型 dirty 点选取消演示（取消前后 `includeSelector`/排除栈/右栏文本快照比对） | 全部重置保留 `customCssSelectors`；新文档清空三者；dirty 点选取消后已生效配置与 Markdown 完全不变 | Agent（DOM 状态断言） | 未验证（步骤 4 计划阶段，尚未执行） | 计划归档至 `docs/test/evidence/M1/M1-5B-r1/`；失败时保留原始命令输出/截图并登记 Bug 或差异，修复重跑后补证归档 |

- **验证步骤**：全部验证在 Chrome DevTools MCP `isolatedContext` 隔离上下文中执行，不使用用户日常浏览器配置。
- **质量门控**：原型 console 零未捕获异常；无外部 CDN；`design-spec.md` 相对链接与表格列数校验通过。
- **验收标准**：
  - 12 类状态矩阵均有可执行交互原型与书面规格，加载态保留上次结果、业务错误保留上次结果、后端离线本地粘贴可用均有明确演示。
  - 四类选择器/锁定字段在“全部重置 / 撤销 / chip 删除 / 加载新文档 / 确认重转”下的变化表与 PRD 完全一致。
  - 5A 用户反馈（若有）已全部吸收到原型并记录差异。
- **基线证据**：无（非重构任务；前置需求与架构基线为已验收 PRD v0.7 与 `M1-3-r2` 技术架构 v1.1）
- **证据落点**：计划统一归档至工作区持久目录 `docs/test/evidence/M1/M1-5B-r1/`（未被 `.gitignore` 忽略，本地持久保留；任务执行后回填实际存在的报告、日志与截图链接，不将长期证据只放在 `%TEMP%` 或 `.artifacts/`）

### 待验证线索

- 2026-12-24 待验证线索：加载中保留上次结果叠加“半透明 + 顶部进度条”是否会让用户误以为旧结果已更新；验证方式：5B 原型走查确认加明确“更新中”文字标签，5C/7 真实慢请求联调复核。

### 风险与恢复

- **风险**：手输 `customCssSelectors` 在“全部重置保留”与“新文档清空”两处规则相近，实现时易混用同一 action。
- **兼容性**：对 5A 原型为原地细化（同一入口 `docs/prototype/index.html`）；若 5A 用户提出修改意见按意见调整草案，不改变已冻结 PRD 范围。
- **回滚/恢复**：原型与说明文档按文件回退至 5A 验收快照版本即可。

<a id="t-005"></a>
## 字段级共享契约、zod 边界与错误/警告映射冻结

任务 ID：T-005

### 目标与边界

#### 目标
在不触发步骤 3 回退的前提下，冻结前后端字段级共享契约细节，作为 5C Mock 与 5D 实现及步骤 6 整合的唯一契约基线。

#### 范围内
- 逐字段核对 5 个接口请求/响应与 `api-contract.md` 数据字典的一致性（`FetchRequest`/`FetchResponse`、`FileParseResponse`/`EmbeddedResource`、`ImageDownloadRequest`/`ImageBatchResponse`/`ImageItemResult`、`HealthResponse`、`ErrorBody`）
- 补充前端 `zod` 边界 schema 细化规范（字段类型、可空/可选、枚举字面量、`resourceId` 32 hex 正则、`clientKey` 长度、响应解析失败统一提示语）
- 补充前端表单预校验与后端 `error.code` → 输入框/弹窗/Alert 动作映射表（含 `details.reason = EMPTY_FILE` 空文件分支、`details.upstreamStatus` 403/404/其他分支、`SSRF_BLOCKED` 仅环回/私网/CGNAT 提示开内网开关而链路本地恒拒地址不诱导开开关）
- 补充图片单项 `error.code`（含 `NON_IMAGE_CONTENT`、`SVG_UNSAFE`、`IMAGE_TOO_LARGE`、`BATCH_BYTES_LIMIT_REACHED` 等）中文友好文案与“重试/保留/移除”可用动作表
- 明确后端 `WarningItem`（`code`/`message`/相关详情字段以数据字典为准）与前端 `QualityWarning` 12 个枚举到统一 UI 警告列表项视图模型的映射、去重键（`code`）与 `action` 分发（`switch-to-file`/`view-original`/`unlock`/`clear-invalid-selectors`）
- 明确 `QualityWarning.PLAIN_TEXT_PASTE`（粘贴纯文本确认仍按段落转换）与 `SELECTION_EMPTY`（转换结果为空可恢复提示）的触发与交互出口

#### 范围外
- 禁止修改 `/api/v1` 前缀、camelCase 命名规则、`allowPrivate` 单次授权模型、封闭错误码核心语义或数据字典核心实体语义（一旦确需改变须先暂停并按回退规则回步骤 3）
- 不新增后端接口、不引入“提交 HTML 换 Markdown”转换接口
- 不修改冻结 `docs/prd/prd.md`

#### 不变项（重构任务必填）
- 无（非重构任务）

### 技术方案

#### 影响位置
- **页面/组件/状态**：`docs/prototype/design-spec.md`（错误/警告视图映射章节）
- **服务端路由/服务/API**：`docs/tech/api-contract.md`（原地增补 5B 字段级细化章节与冻结版本说明）、`docs/tech/INDEX.md`（版本/说明同步）
- **数据模型/迁移/存储**：共享字段约束与 `zod` schema 规格（文档级冻结，5C T-008 落为 `types/` 代码）

#### 模块协作（新增模块或跨模块时按需填写）

5B 交互状态（T-004）与错误恢复入口 → 在 `api-contract.md` 原地细化字段约束与错误/警告映射 → 5C `types/`（T-008）、`api/`（T-019）与 5D `schemas/`/错误码（T-023/T-025）共同消费同一冻结版本 → 步骤 6 按此契约验收。

#### 实现说明

- 严格遵守 `api-contract.md` 第 1 节与 `22-stage-gates.md` 回退失效条款：5B 细化仅限字段级校验细节、非破坏性 UI 提示映射、`zod` 校验规格与可选非破坏补充；全部既有必填/可选属性、类型与枚举值不得收紧或改名。
- 在 `api-contract.md` 新增独立小节（如“第 6 节 5B 字段级共享契约细化与冻结记录”或在第 5 节后追加明确标题小节），不改动第 1～5 节已生效表格语义；数据字典如需补充仅追加新行，不删改既有 166 行键值，且保持 8 列规范。
- 响应 `zod` 解析失败的契约提示固定为 `api-contract.md` 第 1 节已定文案：“后端响应格式异常或与当前页面版本不一致，请刷新页面重试”。
- `ErrorBody` 前端统一类型含 `code`、`message`、`details`（`Record<string, unknown>`）与 `requestId`（可空时从响应头 `X-Request-Id` 回填）；网络层 `TypeError`/超时/主动取消分开处理：主动取消不弹错误条。
- 明确 `ImageItemResult.status` 仅 `"ready"` / `"failed"`，前端 `pending`/`downloading` 只在本地 `ImageAsset` 生命周期内出现；`summary.total = items.length` 且 `summary.ready + summary.failed = summary.total`。

#### 权威文档引用
- **API 契约**：[api-contract.md](../../../tech/api-contract.md) 全文（重点第 1、2、3、4、5 节与数据字典）
- **技术架构**：[tech-arch.md](../../../tech/tech-arch.md) 8.1 节数据模型、9 章 API 交互规范摘要、15.1 节错误与异常约定
- **环境事实**：[dev-info.md](../../../info/dev/dev-info.md) 2.2 节（`zod@4.6.7` 版本与类型声明约束）
- **项目规则**：[project-rules.md](../../../rules/project-rules.md) 2、4 节（跨层字段命名一致、SSRF 与内网开关单次语义）

### 实施步骤

1. 用 Python 脚本解析 `api-contract.md` 数据字典现有全部实体/字段清单，与 PRD 4.1、tech-arch 8.1 及第 5 章接口表交叉核对字段名与可空性，列出字段核对清单。
2. 起草字段级 `zod` 约束规格表、表单预校验规则、整体错误码与图片单项错误码的 UI 处理映射表（每条错误码都有明确文案、是否保留上次结果、是否有动作按钮）。
3. 起草后端 `WarningItem` 与前端 `QualityWarning` 合并展示映射表（含 12 个 `QualityWarning.code` 与 `action` 按钮文案及点击后 reducer action）。
4. 将上述内容原地追加写入 `docs/tech/api-contract.md`（版本升至 `v1.2`，注明为 5B 字段级细化、不改动第 1～5 节全局规范语义），同步 `INDEX.md` 描述并标注待 5B 阶段验收冻结。
5. 运行数据字典 8 列与唯一性检查、文档链接检查，并逐条核对没有修改任何既有全局契约或错误码语义。

### 技术输入与交付

- **输入产物**：T-004 错误与恢复交互定稿；已生效 `api-contract.md` v1.1（M1-3-r2 验收）与 `tech-arch.md` v1.1
- **历史关联**：无（首轮开发，无既有旧版本功能或历史返工任务）
- **输出产物**：`docs/tech/api-contract.md`（v1.2，含 5B 字段级细化章节）、`docs/tech/INDEX.md`、`docs/prototype/design-spec.md`（契约消费说明）、`docs/test/evidence/M1/M1-5B-r1/` 字段核对与差异比对报告（计划路径以代码格式列出，待本任务执行时创建）
- **对接阶段**：步骤 5C 类型/Mock/API 封装（T-008/T-019）与步骤 5D DTO/接口（T-023～T-029）、步骤 6 整合

### 验证与验收

> 实现前列计划，执行后补实际结果。验证按 [project-rules.md](../../../rules/project-rules.md) 与 [tech-arch.md](../../../tech/tech-arch.md) 的分层工具矩阵执行，必验项与阶段反馈按 `22-stage-gates.md` 验收分工区分。

| 验收内容与依据 | 必验或阶段反馈 | 前置条件与验证步骤 | 预期结果 | 工具或确认人 | 实际结果与判定 | 证据或补证动作 |
|---|---|---|---|---|---|---|
| 契约细化不触碰步骤 3 回退红线且数据字典结构合规 | 必验（L1 技术） | 对比修改前后 `api-contract.md` 第 1～5 节表格与数据字典既有行（用 Python diff 脚本提取键值比对），运行数据字典 8 列/唯一性检查 | 接口路径、HTTP 方法、camelCase 规则、`allowPrivate` 语义、既有错误码与数据字典既有字段键零语义变更；新增内容均在全局规范内 | Agent（Python diff 与校验脚本） | 未验证（步骤 4 计划阶段，尚未执行） | 计划归档至 `docs/test/evidence/M1/M1-5B-r1/`；失败时保留原始命令输出/截图并登记 Bug 或差异，修复重跑后补证归档 |
| 全部整体错误码、图片单项错误码与 12 个 `QualityWarning` 均有明确前端映射 | 必验（L1 技术） | 用脚本从第 3 节错误码表与数据字典提取 code 集合，与 T-005 映射表键集合求差集 | 整体错误码覆盖率 100%、图片单项错误码覆盖率 100%、`QualityWarning.code` 12/12 与 `action` 枚举 5/5 全覆盖，无未映射项 | Agent（Python 集合比对） | 未验证（步骤 4 计划阶段，尚未执行） | 计划归档至 `docs/test/evidence/M1/M1-5B-r1/`；失败时保留原始命令输出/截图并登记 Bug 或差异，修复重跑后补证归档 |

- **验证步骤**：本任务为文档契约冻结任务，在改动前后分别保存契约快照与哈希用于比对；验证在本地只读脚本中完成。
- **质量门控**：`api-contract.md` 数据字典保持 8 列且无重复、必填核心列非空；全部相对 Markdown 链接有效；无 `<中文>` 非代码占位。
- **验收标准**：
  - `api-contract.md` 包含完整的 `zod` 边界约束规格、整体/单项错误码映射表与前后端警告视图模型映射表，且经脚本核对 100% 覆盖。
  - 第 1～5 节全局 API 规范与数据字典既有字段语义未发生破坏性变更，未触发步骤 3 回退条件。
  - 契约细化版本（v1.2）与冻结说明写入文档头部，并在 5B 阶段验收记录中固定哈希。
- **基线证据**：无（非重构任务；前置需求与架构基线为已验收 PRD v0.7 与 `M1-3-r2` 技术架构 v1.1）
- **证据落点**：计划统一归档至工作区持久目录 `docs/test/evidence/M1/M1-5B-r1/`（未被 `.gitignore` 忽略，本地持久保留；任务执行后回填实际存在的报告、日志与截图链接，不将长期证据只放在 `%TEMP%` 或 `.artifacts/`）

### 待验证线索

- 2026-12-24 待验证线索：`zod` v4.6.7 对 `z.strictObject` 与 `z.record` 的精确类型推断在 TS 5.9.3 下是否与 `Record<string, unknown>` 完全匹配；验证方式：5C T-008 初始化后在 `tsc --noEmit` 下实测类型声明。

### 风险与恢复

- **风险**：细化时不慎把可选字段改成必填或修改既有错误提示触发条件，导致步骤 5D 与步骤 3 契约产生分歧。
- **兼容性**：向后兼容：只允许在全局规范内明确细节与追加说明，不改变已验收接口线上报文格式。
- **回滚/恢复**：若字段核对发现必须改变核心契约，停止本任务并上报用户确认是否回退步骤 3，不在 5B 强行修改；文档本身可按快照回退 v1.1。

<a id="t-006"></a>
## 沙箱、预览构造、点选覆盖层与编辑器接口冻结核对及 5B 汇总

任务 ID：T-006

### 目标与边界

#### 目标
把前端高风险交互模块（沙箱预览、三色覆盖层、点选器、CodeMirror 懒加载）的公开函数签名与清理契约在 5B 定稿，消除 5C 歧义。

#### 范围内
- 确认 `resolvePreviewSandbox(opts)` 纯函数输入输出与 7.1 沙箱矩阵两行规则（含 React `key` 前缀 `sandbox-isolated-`/`sandbox-dom-` 生成规则与 `modeEpoch` 递增时机），明确单元测试枚举全部布尔组合
- 确认 `buildPreviewSrcdoc(sourceHtml, opts)` 处理顺序（清 `meta[http-equiv]`/`<script>`/`on*`/`srcdoc` → `<head>` 首位 CSP meta → 次位合法 http(s) `<base>` → 包内资源 `refs` 替换为 `previewUrl` 绝对形式 → 全部 `<a>` 去 `href`/`target`/`ping`/`download` 存 `data-preview-href`/`title` → 内联样式）
- 冻结 `CodeEditor` 组件 props 契约（`value`、`onChange`、`readOnly`、`language: "html" | "markdown"`、`onBlur`/`aria-label` 与加载 fallback 骨架），明确动态 `import()` 子包清单与卸载 `editorView.destroy()`
- 冻结点选器纯函数接口（`buildUniqueSelector`、`adjustCandidate`、`computeOverlayRects`）与 `OverlayManager`/`PickerOverlay` 的 `cleanups` 生命周期（挂载时机：`iframe` `load` 后且 `contentDocument` 非空、仅 `sandbox="allow-same-origin"` 分支；清理时机：卸载/srcdoc 变更/`key` 变化/退出点选）
- 核对右栏预览 `<iframe sandbox="">`（无 `allow-same-origin`）+ `srcdoc` 与“文档属性”非标题折叠条（不产生 `<h1>`～`<h6>`）的 props 数据流
- 汇总 5B 验收材料：原型最终版、状态矩阵、已细化 `api-contract.md`、本契约核对清单，确认 5C 准入条件（共享契约冻结 + 页面设计达准入口径）全部满足

#### 范围外
- 不写 `web/src/` 业务组件实现代码（归 5C）
- 不更改 `api-contract.md` 已由 T-005 冻结的字段语义
- 不启用 `multi_agent` 或改变阶段验收节奏

#### 不变项（重构任务必填）
- 无（非重构任务）

### 技术方案

#### 影响位置
- **页面/组件/状态**：`docs/prototype/design-spec.md`（前端模块公开接口与沙箱契约冻结章节）
- **服务端路由/服务/API**：无改动（仅只读核对与 T-005 字段契约交叉一致）
- **数据模型/迁移/存储**：前端模块接口签名规格（文档级冻结，5C 落为 TS 类型）

#### 模块协作（新增模块或跨模块时按需填写）

`LeftPanel`/`RightPanel`（5C `components/compare/`）→ 调用 `core/render` 的 `resolvePreviewSandbox`/`buildPreviewSrcdoc`/`renderMarkdownToSafeHtml` 与 `pickerLogic` → `sessionReducer` 状态切片；冻结签名使 T-017、T-019、T-021 可独立开发并直接对接。

#### 实现说明

- 沙箱矩阵严格对齐已生效的确认项 3：需父页面读 DOM 的点选场景，以及非点选但 `onlyInScope=false` 且 `markRemoved=true` 的完整原网页标记场景，使用 `sandbox="allow-same-origin"`（仅此令牌）+ CSP `script-src 'none'; object-src 'none'`；其余场景用 `sandbox=""`。
- `resolvePreviewSandbox` 返回值在函数末尾硬断言：永不含 `allow-scripts`，且永不同时含 `allow-same-origin` 与 `allow-scripts`；`key` 规则保证 `sandbox` 字符串变化时 React 销毁重建 iframe 而非原地改属性。
- `iframe.contentDocument` 读取前必须先判空（`sandbox=""` 下实测返回 `null` 不抛错），且代码中禁止在 `sandbox=""` 分支注册任何内部 DOM 监听。
- 点选键盘监听绑定在父 `window` 捕获阶段，且当 `document.activeElement` 位于 `input`/`textarea`/CodeMirror 编辑区时不劫持 `ArrowUp`/`ArrowDown`（仅 `Escape` 在非编辑态或明确点选焦点下处理退出，按 tech-arch 7.3 执行）。
- 覆盖层 DOM 只放在父页面左栏预览外层容器（`pointer-events: none` 容器 + 可点击角标 `pointer-events: auto`），不往 iframe 文档内插入任何覆盖元素。

#### 权威文档引用
- **API 契约**：[api-contract.md](../../../tech/api-contract.md) 第 5.4 节（`EmbeddedResource` 的 `refs`/`previewUrl` 消费契约）与数据字典（`ConversionSettings`、`ImageAsset`）
- **技术架构**：[tech-arch.md](../../../tech/tech-arch.md) 2.3 节模块公开契约表、7.1 节沙箱矩阵、7.2 节覆盖标记、7.3 节点选状态机、15.2 节 ESLint 边界
- **环境事实**：[dev-info.md](../../../info/dev/dev-info.md) 2.1 节（CodeMirror 6 细分子包精确版本，不装 meta `codemirror`）
- **项目规则**：[project-rules.md](../../../rules/project-rules.md) 3、4 节（左栏预览去 `href` 防自导航、`StyleProbe` 与沙箱红线、主页面禁 `dangerouslySetInnerHTML`）

### 实施步骤

1. 将 `resolvePreviewSandbox`、`buildPreviewSrcdoc`、`CodeEditor`、`pickerLogic` 三函数与覆盖层生命周期整理为接口签名表（含每个参数与返回类型、抛出/边界行为）。
2. 列出沙箱决策矩阵全部输入组合（`pointSelectActive` × `onlyInScope` × `markRemoved` × `leftView`）的期望 `sandbox` 值、`key` 前缀与父页面是否挂监听真值表。
3. 编写点选/标记事件清理核对清单（挂载、滚动/resize 重绘 rAF、清理函数数组 `cleanups` 执行顺序），补充进 `design-spec.md`。
4. 对照 T-004 状态矩阵与 T-005 `api-contract.md` v1.2 做 5B 交叉一致性检查（组件 props 引用的字段均存在于冻结契约，警告按钮 action 均能分发），形成 5B 验收材料索引。

### 技术输入与交付

- **输入产物**：T-004 状态矩阵定稿；T-005 `api-contract.md` v1.2 字段级契约；`tech-arch.md` 第 7、15 章
- **历史关联**：无（首轮开发，无既有旧版本功能或历史返工任务）
- **输出产物**：`docs/prototype/design-spec.md`（前端公开接口契约与 5B 冻结清单章节）、`docs/test/evidence/M1/M1-5B-r1/` 沙箱真值表与 5B 一致性核对报告（计划路径以代码格式列出，待本任务执行时创建）
- **对接阶段**：步骤 5C 全部前端实现任务（前置 5B 阶段验收通过）

### 验证与验收

> 实现前列计划，执行后补实际结果。验证按 [project-rules.md](../../../rules/project-rules.md) 与 [tech-arch.md](../../../tech/tech-arch.md) 的分层工具矩阵执行，必验项与阶段反馈按 `22-stage-gates.md` 验收分工区分。

| 验收内容与依据 | 必验或阶段反馈 | 前置条件与验证步骤 | 预期结果 | 工具或确认人 | 实际结果与判定 | 证据或补证动作 |
|---|---|---|---|---|---|---|
| 沙箱真值表覆盖全部状态组合且永不产生危险 `sandbox` 令牌 | 必验（L1 技术） | 用 Python 脚本展开 `pointSelectActive`/`onlyInScope`/`markRemoved`/`leftView` 全部布尔组合并套用 5B 真值表规则断言 | 所有组合下 `sandbox` 仅为 `""` 或 `"allow-same-origin"`，永不含 `allow-scripts`；只有 `sandbox="allow-same-origin"` 分支允许父页面挂内部监听 | Agent（Python 真值表断言脚本） | 未验证（步骤 4 计划阶段，尚未执行） | 计划归档至 `docs/test/evidence/M1/M1-5B-r1/`；失败时保留原始命令输出/截图并登记 Bug 或差异，修复重跑后补证归档 |
| 5B 冻结的接口字段与 `api-contract.md`、数据字典引用一致且 5B 交付物齐备 | 必验（L1 技术）+ 阶段反馈（L3 设计确认） | 脚本扫描 `design-spec.md` 中接口表引用的契约字段名是否均在数据字典/接口表存在；人工核对 5B 验收清单完整性 | 引用的契约字段 100% 存在且无拼写漂移；5B 原型、状态矩阵、`api-contract.md` v1.2、接口冻结清单齐备可提交验收 | Agent（脚本核对）+ 用户（5B 验收） | 未验证（步骤 4 计划阶段，尚未执行） | 计划归档至 `docs/test/evidence/M1/M1-5B-r1/`；失败时保留原始命令输出/截图并登记 Bug 或差异，修复重跑后补证归档 |

- **验证步骤**：文档与脚本只读核对为主；原型复核沿用 Chrome DevTools MCP `isolatedContext` 隔离环境。
- **质量门控**：`design-spec.md` 链接与表格列数检查通过；`api-contract.md` 数据字典 8 列检查通过；PRD SHA256 保持不变。
- **验收标准**：
  - `design-spec.md` 包含完整的沙箱真值表、`buildPreviewSrcdoc` 步骤顺序、`CodeEditor` props、`pickerLogic` 签名与事件清理清单。
  - 沙箱真值表经脚本全组合断言无任何 `allow-scripts` 或危险组合，且父页面 DOM 访问仅限 `allow-same-origin` 分支。
  - 5B 全部产物齐备、与已验收 PRD 和 `api-contract.md` 一致，可提交 5B 阶段用户验收。
- **基线证据**：无（非重构任务；前置需求与架构基线为已验收 PRD v0.7 与 `M1-3-r2` 技术架构 v1.1）
- **证据落点**：计划统一归档至工作区持久目录 `docs/test/evidence/M1/M1-5B-r1/`（未被 `.gitignore` 忽略，本地持久保留；任务执行后回填实际存在的报告、日志与截图链接，不将长期证据只放在 `%TEMP%` 或 `.artifacts/`）

### 待验证线索

- 2026-12-24 待验证线索：CodeMirror 6 按需引入 `@codemirror/view`/`state`/`commands`/`lang-html`/`lang-markdown`（不装 `basicSetup` meta 包）时行号与语法高亮扩展的精确导出名；验证方式：5C T-007 安装锁文件后查包导出并用 T-021 `tsc` 实测确认（如需新增扩展依赖须先走依赖门控，不得擅自加装）。

### 风险与恢复

- **风险**：在不装 `codemirror` meta 包的前提下漏配行号/高亮基础扩展，或沙箱切换时忘记更新 `key` 导致权限残留。
- **兼容性**：无破坏性变更；所有接口为 5C 新建模块的公开契约。
- **回滚/恢复**：文档级修改可直接回退 `design-spec.md` 快照版本；不影响任何运行代码。

---

## 阶段完成结果

> 阶段完成时只记录实际产出与偏差；任务状态和阶段验收结论统一写入 [project-progress.md](../../project-progress.md)。

- **实际产出**：未执行（当前为步骤 4 任务拆解与开发计划阶段，本阶段尚未启动实施）
- **方案偏差**：无（尚未执行）
- **外溢发现**：无（步骤 4 计划阶段未开展本阶段业务实施）
- **遗留项**：无
- **验收摘要**：未提交（本阶段尚未进入实施；正式提交验收时按 `22-stage-gates.md` 第九节在本节追加当次验收摘要并关联进度文件中的稳定提交锚点，不覆盖历史修订摘要）
- **关联记录**：PRD [prd.md](../../../prd/prd.md)、技术架构 [tech-arch.md](../../../tech/tech-arch.md)、API 契约 [api-contract.md](../../../tech/api-contract.md)、开发环境 [dev-info.md](../../../info/dev/dev-info.md)、进度 [project-progress.md](../../project-progress.md)；当前无 CHG 或 Bug
