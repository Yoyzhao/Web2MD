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
| T-005 | 共享契约细化 | 在 `api-contract.md` 全局规范内补齐字段级 zod 规则、错误/警告枚举映射与契约张力统一口径并冻结 v1.2 | `docs/tech/api-contract.md`、`docs/tech/INDEX.md`、`docs/prototype/design-spec.md` | [任务详情](#t-005) |
| T-006 | 前端边界冻结 | 冻结前端模型字段归属、`localStorage` 白黑名单精确键、`resolvePreviewSandbox`/`buildPreviewSrcdoc` 与点选/编辑器接口并汇总 5B 验收材料 | `docs/prototype/design-spec.md`、`docs/tech/api-contract.md`（只读交叉核对） | [任务详情](#t-006) |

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
- 明确图片下载取消提示文案（契约 2.6 节）：点击取消中止当前子批与后续子批，已完成子批保留，提示“已取消：成功 X 项已引用本地文件，其余保留在线链接，可点重试继续”。
- 明确后端健康探测交互节奏：页面启动探测一次，后端在线/离线探测以每 5s 周期（页面隐藏时暂停）与用户点击状态徽标重新检测、URL 输入失败后触发探测相结合（对齐 `api-contract.md` 2.6 节）。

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

`sessionReducer` 状态切片（未来 `state/sessionReducer.ts`）→ 状态矩阵各场景 props 派生 → `StatusBanner`/`WarningSummary`/确认弹窗/输入与对比面板；5B 产出供 5C T-019（reducer/controller）与 T-028/T-032（组件）直接按表实现。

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
- **对接阶段**：步骤 5C 会话状态与组件开发（T-019/T-028/T-032）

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
## 字段级共享契约、错误/警告枚举与上游契约张力澄清冻结

任务 ID：T-005

### 目标与边界

#### 目标
在不改变全局 API 规范与触发步骤 3 回退的前提下，冻结可直接编码的字段级契约细节与错误/警告映射。

#### 范围内
- 核对全部 5 接口 DTO 与数据字典字段名/类型/可空性（重点核对 `ConversionResult` 9 字段含 `rawBodyMarkdown`/`metadataBlock`/`metrics: FunnelMetrics`、`ImageItemResult` 11 字段含 `relativePath`/`fromCache`、`ImageBatchResponse` 的 `batchId`、`HealthResponse` 的 `status`/`version`/`apiVersion`、`ErrorBody` 四键）
- 明确序列化校验方向差异：后端 Pydantic 请求模型 `extra='forbid'` 拒绝未知请求键；前端响应 `zod` 模型按契约 2.6 节默认剥离（strip）未知响应键实现向前兼容，但对全部已知必填字段、类型与枚举做严格校验（响应解析失败提示“后端响应格式异常或与当前页面版本不一致，请刷新页面重试”）
- 区分服务端 `ErrorBody` 与前端 `ApiError` 类型：服务端 `ErrorBody.error` 严格四键 `code`/`message`/`details`（默认 `{}` 不为 `null`）/`requestId`（必填 `string` 非空，与响应头 `X-Request-Id` 一致）；前端 `ApiError` 类属性 `requestId: string | null`（网络层无 HTTP 响应或超时取消时为 `null`）
- 建立封闭错误码与 `QualityWarning` 完整映射表：第 3 节全部整体错误码 + 7 个补充图片单项码（`NON_IMAGE_CONTENT`/`UNSUPPORTED_IMAGE_FORMAT`/`IMAGE_TOO_LARGE`/`BATCH_BYTES_LIMIT_REACHED`/`BATCH_DEADLINE_EXCEEDED`/`SVG_UNSAFE`/`INVALID_DATA_URI`）各自的中文文案、保留上次结果规则与可用动作（图片 `PAYLOAD_TOO_LARGE` 在 service 边界翻译为单项 `IMAGE_TOO_LARGE`）；`QualityWarning` 12 个精确 code 全部逐一枚举列出并指定触发与动作：`LOGIN_WALL_SUSPECTED`（`switch-to-file`）、`TRUNCATED_SUSPECTED`（`switch-to-file`）、`PAGINATION_PARTIAL`（`switch-to-file`）、`SMART_FALLBACK`（`view-original`）、`NON_WHITELIST_IFRAMES_REMOVED`（`null`，纯提示可关闭）、`LOCK_TARGET_LOST`（`unlock`）、`INVALID_SELECTOR`（`clear-invalid-selectors`）、`EXCLUDE_ROOT_SKIPPED`（`clear-invalid-selectors`，打开高级设置定位触发跳过的规则）、`IMAGE_CANDIDATES_TRUNCATED`（`null`）、`LARGE_HTML_PERFORMANCE`（`null`）、`PLAIN_TEXT_PASTE`（`null`）、`SELECTION_EMPTY`（`null`）——每个 `QualityWarning.code` 对应唯一确定的 action 值，5B 直接写入映射表无二义
- 明确 `WarningItem` 9 个精确 code（`REDIRECTED`/`NON_UTF8_CONVERTED`/`CHARSET_FORCED`/`META_CHARSET_MISMATCH`/`LIKELY_SPA_SHELL`/`NO_BASE_URL`/`ZIP_MAIN_HTML_FALLBACK`/`LOCAL_RELATIVE_RESOURCE_UNMAPPED`/`MHTML_RESOURCE_UNMAPPED`）与 `QualityWarning` 12 个精确 code 到统一 UI 警告视图模型（按 `code` 去重、`action` 分发）的映射
- 在全局规范内非破坏性澄清两处上游契约张力（写入新增的 5B 细化小节，不改动第 1～5 节表格与数据字典既有行）：① `INVALID_PARAMS` 的 HTTP 状态按场景判定——0 字节空文件按 5.4 节返回 **400**（`details.reason='EMPTY_FILE'`），其余参数结构/枚举/`clientKey` 重复错误返回 **422**；实现以 `DomainError.http_status` 为准，禁止全局 `code→status` 单值字典覆盖；② `TempResourceRecord.byteSize` 上限 10MB 与 ZIP 包 50MB 并存时，包内单资源 >10MB 跳过登记进 `resources` 并计入 `LOCAL_RELATIVE_RESOURCE_UNMAPPED` 等允许警告（`details.reason` 说明超限未登记），不抛 500 不中断整包解析

#### 范围外
- 不得修改 `/api/v1` 前缀、camelCase 规则、`allowPrivate` 单次模型、封闭错误码集合或数据字典既有行语义（否则须暂停回步骤 3）
- 不修改冻结 PRD 或新增转换接口

#### 不变项（重构任务必填）
- 无（非重构任务）

### 技术方案

#### 影响位置
- **页面/组件/状态**：`docs/prototype/design-spec.md`（错误与警告视图映射更新）
- **服务端路由/服务/API**：`docs/tech/api-contract.md`（原地追加第 6 节“5B 字段级契约细化与冻结记录”，版本升 `v1.2`）、`docs/tech/INDEX.md`
- **数据模型/迁移/存储**：字段级 `zod` 规则与映射规格（文档冻结，5C T-008 与 5D DTO 落代码）

#### 模块协作（新增模块或跨模块时按需填写）

T-004 交互恢复动作 → 本任务字段级契约冻结 → T-008 与 T-023 共同按此契约生成 `zod` 与 Pydantic 模型。

#### 实现说明

- 追加前用 Python diff 脚本提取修改前后第 1～5 节表格与数据字典既有 166 行的完整文本，断言 0 行语义改动（只在文末新增第 6 节与更新头部版本/生效说明文字）。
- 映射表必须用脚本从第 3 节错误码表和数据字典自动提取 key 集合求差集验证 100% 覆盖：`WarningItem` 9/9、`QualityWarning` 12/12、`action` 5/5（含 `null`）全部有前端展示/动作分支。
- 记录 `X-Request-Id` 暴露口径：开发态前端走 Vite `/api` 代理与同源运行无需跨域读头；若浏览器跨域直连需读 `X-Request-Id`，在 5B 第 6 节注明可在后端 CORS 非破坏性配置 `expose_headers=['X-Request-Id']` 并在 T-029 同步契约文字，不影响请求字段。

#### 权威文档引用
- **API 契约**：[api-contract.md](../../../tech/api-contract.md) 全文（第 1～5 节与数据字典）
- **技术架构**：[tech-arch.md](../../../tech/tech-arch.md) 15.1 节错误约定（`DomainError(code, http_status, message, details)` 自带状态码）、8.1/8.3 节模型与白名单
- **环境事实**：[dev-info.md](../../../info/dev/dev-info.md) 第 1～5 节与第 7 节（精确版本、目录入口、命令、固定端口 5180/18080、环境变量键名）
- **项目规则**：[project-rules.md](../../../rules/project-rules.md) 第 1～4 节（北极星最高准则、术语、技术栈与转换正确性硬约束、安全与数据边界）

### 实施步骤

1. 用脚本提取数据字典 166 行字段清单、第 3 节错误码与图片单项码清单、`WarningItem`/`QualityWarning` 枚举值。
2. 编写第 6 节内容：请求 strict/响应 strip 规则、`ErrorBody` 与 `ApiError` 分离定义、完整错误码/警告码映射表、上述两处张力的统一执行口径（明确写出 400 空文件与 422 参数错误分支、禁止全局 code→status 覆盖、>10MB 单资源跳过登记规则）。
3. 原地追加至 `docs/tech/api-contract.md` 并同步 `INDEX.md`（标记随 5B 验收冻结），运行前后文本 diff 脚本证明第 1～5 节与数据字典既有行零改动。
4. 运行集合覆盖检查脚本确认错误码/警告码/动作枚举映射覆盖率 100%，输出报告归档。

### 技术输入与交付

- **输入产物**：T-004 交互与错误恢复定稿；现行 `api-contract.md` v1.1
- **历史关联**：无（首轮开发，无既有旧版本功能或历史返工任务）
- **输出产物**：`docs/tech/api-contract.md`（v1.2，新增第 6 节）、`docs/tech/INDEX.md`、`docs/prototype/design-spec.md`（计划路径以代码格式列出，待本任务执行时创建）
- **对接阶段**：5C 类型/API/状态任务与 5D DTO/服务任务、步骤 6 契约回归

### 验证与验收

> 实现前列计划，执行后补实际结果。验证按 [project-rules.md](../../../rules/project-rules.md) 与 [tech-arch.md](../../../tech/tech-arch.md) 的分层工具矩阵执行，必验项与阶段反馈按 `22-stage-gates.md` 验收分工区分。

| 验收内容与依据 | 必验或阶段反馈 | 前置条件与验证步骤 | 预期结果 | 工具或确认人 | 实际结果与判定 | 证据或补证动作 |
|---|---|---|---|---|---|---|
| 5B 细化不触碰步骤 3 回退红线且数据字典 8 列规范保持 | 必验（L1 技术） | 运行修改前后第 1～5 节与数据字典文本 diff 脚本及数据字典 8 列检查 | 既有表格与 166 行数据字典 0 改动；新增内容仅在第 6 节与头部版本说明 | Agent（Python diff 脚本） | 未验证（步骤 4 计划阶段，尚未执行） | 计划归档至 `docs/test/evidence/M1/M1-5B-r1/`；失败时保留原始命令输出/截图并登记 Bug 或差异，修复重跑后补证归档 |
| 错误码、`WarningItem` 9 code、`QualityWarning` 12 code 与 `action` 5 值映射 100% 覆盖 | 必验（L1 技术） | 运行集合差集脚本比对契约提取集合与第 6 节映射表 key 集合 | 各类集合差集均为空（0 遗漏、0 契约外自创 code），含 `gb2312` 别名与空文件 400 状态说明 | Agent（Python 集合脚本） | 未验证（步骤 4 计划阶段，尚未执行） | 计划归档至 `docs/test/evidence/M1/M1-5B-r1/`；失败时保留原始命令输出/截图并登记 Bug 或差异，修复重跑后补证归档 |
| 请求/响应校验方向与 `requestId` 类型在契约中表述唯一无歧义 | 必验（L1 技术） | 人工与脚本检索第 6 节确认响应 strip、后端请求 forbid、`ErrorBody.requestId` 必填 string 与 `ApiError.requestId` 可空场景区分清晰 | 4 项规则均明确成文且互相不矛盾 | Agent（脚本断言） | 未验证（步骤 4 计划阶段，尚未执行） | 计划归档至 `docs/test/evidence/M1/M1-5B-r1/`；失败时保留原始命令输出/截图并登记 Bug 或差异，修复重跑后补证归档 |

- **验证步骤**：在对应包工作目录执行测试与静态检查，测试临时文件用受控临时目录并在结束后清理；浏览器验证使用独立隔离环境。
- **质量门控**：文档 diff 脚本与集合覆盖脚本 exit 0；数据字典 8 列规范与相对链接检查通过。
- **验收标准**：
  - `api-contract.md` v1.2 包含完整第 6 节细化规则且通过全部字段/枚举映射覆盖脚本核对。
  - 第 1～5 节与数据字典既有行零改动，未触发步骤 3 回退条件。
- **基线证据**：无（非重构任务；前置需求与架构基线为已验收 PRD v0.7 与 `M1-3-r2` 技术架构 v1.1）
- **证据落点**：计划统一归档至工作区持久目录 `docs/test/evidence/M1/M1-5B-r1/`（未被 `.gitignore` 忽略，本地持久保留；任务执行后回填实际存在的报告、日志与截图链接，不将长期证据只放在 `%TEMP%` 或 `.artifacts/`）

### 待验证线索

- 2026-12-24 待验证线索：无额外未证实假设；实现阈值与行为以已验收 PRD、tech-arch 与 api-contract 数据字典为准。

### 风险与恢复

- **风险**：局部实现偏差导致与契约不一致。
- **兼容性**：无（首轮开发，严格遵循已冻结共享契约）。
- **回滚/恢复**：回退本任务新增文件或按本任务前快照恢复对应改动文件，保留验证证据。

<a id="t-006"></a>
## 前端模型归属、`PrefsSchema` 白黑名单、沙箱与点选接口冻结及 5B 汇总

任务 ID：T-006

### 目标与边界

#### 目标
消除前端模块边界与持久化字段歧义，使 5C 纯 TS 与 UI 拆细任务按统一契约独立实现。

#### 范围内
- 核对并列出 `SessionState` 顶层字段与 `ConversionResult` 9 字段边界：`manualBackup: string | null` 归属 **`SessionState` 顶层**（不在 `result` 内），`ConversionResult` 严格为 `rawBodyMarkdown`/`metadataBlock`/`metadataLength`/`markdown`/`isDirty`/`metrics`/`removedRegions`/`sourceMeta`/`warnings`；漏斗结构为 `metrics.original/source/markdown`（`StructureCounts` 五键 `images`/`tables`/`codeBlocks`/`headings`/`textChars`）加 `pipelineMs`/`turndownMs`/`totalMs`
- 冻结 `ImageSourceRef` 为 `{ type: 'url' | 'data' | 'resource', key: string }`（键名 `key`），`type='data'` 时 `key` 为前端旁表 `Map<string, string>`（`dataUriStore`）索引键避免大 Base64 反复复制；冻结 `ImageAsset` 12 字段与 `RemovedRegion` 4 字段（`uid` 为数字字符串，`category` 严格 9 枚举 `manual`/`manual-css`/`outside-lock`/`scope`/`hidden`/`float`/`feature`/`link-density`/`structure`，`reasonLabel`、`excludeSelector` 非排除为 `null`）
- 冻结 `PrefsSchema` 精确白名单（对齐 `tech-arch.md` 8.3）：转换偏好含 `contentMode`/`metadataStyle`/`preset`/8 个 Turndown 参数/GFM 三开关/正确性与去噪开关（含 **`denoiseHiddenFloat`/`denoiseFeatureDensity`**）共 24 项 + 界面偏好 **`splitRatio`（0.2～0.8 默认 0.5）/`leftView`/`rightView`/`onlyInScope`**；冻结黑名单：`allowPrivate`、`imageMode`、`includeSelector`、`includeTargetUid`、`pickedExcludeStack`、`customCssSelectors` 及任何 HTML/Markdown/URL 正文；冻结 `loadPrefs` 失败删键回默认并一次性轻提示、`savePrefs` 异常静默降级行为
- 复核 `resolvePreviewSandbox` 沙箱真值表（点选或完整原网页且标记开启用 `sandbox='allow-same-origin'`，其余 `sandbox=''`；`key` 前缀区分销毁重建）、`buildPreviewSrcdoc` 顺序（含全部 `<a>` 去 `href` 存 `data-preview-href`）与 CodeMirror `CodeEditor` 懒加载 props 接口
- 整理 5B 全部交付物索引与一致性核对报告，提交 5B 阶段验收

#### 范围外
- 不写 `web/src/` 代码、不改变 T-005 已追加的契约规则
- 不将 `splitRatio`/`leftView`/`rightView` 以外的临时交互态（如抽屉打开中、hover 元素引用）放入持久白名单

#### 不变项（重构任务必填）
- 无（非重构任务）

### 技术方案

#### 影响位置
- **页面/组件/状态**：`docs/prototype/design-spec.md`（前端模型与接口冻结章节）
- **服务端路由/服务/API**：无改动（只读核对 `api-contract.md` v1.2 字段名一致）
- **数据模型/迁移/存储**：前端模型/白名单规格（文档级冻结）

#### 模块协作（新增模块或跨模块时按需填写）

本任务冻结的模型与白名单规格直接约束 T-008（`models.ts`/`PrefsSchema`）与 T-018（`SessionState`/`prefs.ts`）。

#### 实现说明

- 脚本对照 `api-contract.md` 数据字典验证 `design-spec.md` 中列出的 `ConversionResult`（9）、`ImageAsset`（12）、`RemovedRegion`（4）、`FunnelMetrics`（6）字段集合完全相等（差集为 0）。
- 脚本对照 `tech-arch.md` 8.3 节白名单文字列表验证 `PrefsSchema` 白名单键集合完整，且与黑名单无交集。
- 沙箱与预览 `uid` 统一写为 Step 0 分配的纯数字字符串（例如数字 1 到 N 的字符串形式，不带字母前缀）。

#### 权威文档引用
- **API 契约**：[api-contract.md](../../../tech/api-contract.md) 数据字典（`ConversionResult`/`ImageAsset`/`RemovedRegion`/`FunnelMetrics`）
- **技术架构**：[tech-arch.md](../../../tech/tech-arch.md) 7.1～7.3 节、8.1 节 mermaid `SessionState`、8.3 节 `localStorage` 白名单与读写防护
- **环境事实**：[dev-info.md](../../../info/dev/dev-info.md) 第 1～5 节与第 7 节（精确版本、目录入口、命令、固定端口 5180/18080、环境变量键名）
- **项目规则**：[project-rules.md](../../../rules/project-rules.md) 第 1～4 节（北极星最高准则、术语、技术栈与转换正确性硬约束、安全与数据边界）

### 实施步骤

1. 用脚本从数据字典抽取上述 4 个实体的精确字段列表并写入 `design-spec.md` 模型对照表。
2. 编写 `PrefsSchema` 白名单/黑名单精确键表（标注每个键类型与默认值）与 `loadPrefs`/`savePrefs` 异常处理流程图（文字步骤）。
3. 整理沙箱真值表与点选/编辑器接口签名，用脚本核对字段集合与数据字典零差集。
4. 汇总 5B 验收材料与证据索引至 `docs/test/evidence/M1/M1-5B-r1/` 并提交 5B 阶段验收。

### 技术输入与交付

- **输入产物**：T-005 冻结的 `api-contract.md` v1.2；`tech-arch.md` 8.1/8.3 节
- **历史关联**：无（首轮开发，无既有旧版本功能或历史返工任务）
- **输出产物**：`docs/prototype/design-spec.md`（前端模型/白名单/接口冻结版）（计划路径以代码格式列出，待本任务执行时创建）
- **对接阶段**：步骤 5C 全部前端实现任务（5B 阶段验收通过后启动）

### 验证与验收

> 实现前列计划，执行后补实际结果。验证按 [project-rules.md](../../../rules/project-rules.md) 与 [tech-arch.md](../../../tech/tech-arch.md) 的分层工具矩阵执行，必验项与阶段反馈按 `22-stage-gates.md` 验收分工区分。

| 验收内容与依据 | 必验或阶段反馈 | 前置条件与验证步骤 | 预期结果 | 工具或确认人 | 实际结果与判定 | 证据或补证动作 |
|---|---|---|---|---|---|---|
| 前端核心模型字段集合与数据字典完全一致 | 必验（L1 技术） | 脚本解析 `design-spec.md` 模型表字段名与数据字典对应实体字段集合求对称差 | `ConversionResult` 9、`ImageAsset` 12、`RemovedRegion` 4、`FunnelMetrics` 6、`ImageItemResult` 11 的对称差全部为空 | Agent（Python 脚本） | 未验证（步骤 4 计划阶段，尚未执行） | 计划归档至 `docs/test/evidence/M1/M1-5B-r1/`；失败时保留原始命令输出/截图并登记 Bug 或差异，修复重跑后补证归档 |
| `PrefsSchema` 白黑名单与 `tech-arch.md` 8.3 一致且互斥 | 必验（L1 技术） | 脚本比对白名单键集合与 8.3 节允许键集合，检查黑名单 6 类键均不在白名单 | 白名单包含 `preset`/`denoiseHiddenFloat`/`denoiseFeatureDensity`/`splitRatio`/`leftView`/`rightView`/`onlyInScope`；黑名单键 0 个混入 | Agent（Python 脚本） | 未验证（步骤 4 计划阶段，尚未执行） | 计划归档至 `docs/test/evidence/M1/M1-5B-r1/`；失败时保留原始命令输出/截图并登记 Bug 或差异，修复重跑后补证归档 |

- **验证步骤**：在对应包工作目录执行测试与静态检查，测试临时文件用受控临时目录并在结束后清理；浏览器验证使用独立隔离环境。
- **质量门控**：字段集合比对脚本与链接/表格检查 exit 0。
- **验收标准**：
  - `design-spec.md` 完整冻结模型归属（`manualBackup` 顶层）、`ImageSourceRef.key`、白黑名单与沙箱真值表，脚本核对零差集。
  - 5B 阶段交付物齐备可提交用户验收（未通过前不启动任何 5C 编码）。
- **基线证据**：无（非重构任务；前置需求与架构基线为已验收 PRD v0.7 与 `M1-3-r2` 技术架构 v1.1）
- **证据落点**：计划统一归档至工作区持久目录 `docs/test/evidence/M1/M1-5B-r1/`（未被 `.gitignore` 忽略，本地持久保留；任务执行后回填实际存在的报告、日志与截图链接，不将长期证据只放在 `%TEMP%` 或 `.artifacts/`）

### 待验证线索

- 2026-12-24 待验证线索：无额外未证实假设；实现阈值与行为以已验收 PRD、tech-arch 与 api-contract 数据字典为准。

### 风险与恢复

- **风险**：局部实现偏差导致与契约不一致。
- **兼容性**：无（首轮开发，严格遵循已冻结共享契约）。
- **回滚/恢复**：回退本任务新增文件或按本任务前快照恢复对应改动文件，保留验证证据。

---

## 阶段完成结果

> 阶段完成时只记录实际产出与偏差；任务状态和阶段验收结论统一写入 [project-progress.md](../../project-progress.md)。

- **实际产出**：未执行（当前为步骤 4 任务拆解与开发计划阶段，本阶段尚未启动实施）
- **方案偏差**：无（尚未执行）
- **外溢发现**：无（步骤 4 计划阶段未开展本阶段业务实施）
- **遗留项**：无
- **验收摘要**：未提交（本阶段尚未进入实施；正式提交验收时按 `22-stage-gates.md` 第九节在本节追加当次验收摘要并关联进度文件中的稳定提交锚点，不覆盖历史修订摘要）
- **关联记录**：PRD [prd.md](../../../prd/prd.md)、技术架构 [tech-arch.md](../../../tech/tech-arch.md)、API 契约 [api-contract.md](../../../tech/api-contract.md)、开发环境 [dev-info.md](../../../info/dev/dev-info.md)、进度 [project-progress.md](../../project-progress.md)；当前无 CHG 或 Bug
