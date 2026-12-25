# Web2MD 前端原型与唯一权威设计入口（M1）

> 本文件是 Web2MD 工作台在 5A/5B 阶段的**唯一权威设计入口**（依据 `6-frontend-rules.md`「设计依据与工具选择」与「原型设计输出要求」登记）。各材料通过链接引用本入口或由其引用，不多头维护正文。
> 当前版本状态：**当前正式验收生效的设计基线为 `M1-5B-r2`**（2026-12-25 用户原话「验收通过 5B」，覆盖 5B 全部细化范围与 R-1～R-6 复核修订：状态矩阵与警告清理闭环、下载进度回图片模式控件旁与 `导出离线包 .zip`、契约 `UiRecoveryAction` 与 `UiWarningView` 定稿、第 7～8 章模型/接口冻结）。本基线承接前一已验收基线 `M1-5A-r3`（2026-12-24 视觉验收通过，历史快照保留备查）；更早的 5B 提交 `M1-5B-r1` 经复核失效（原记录与快照保留备查）。提交时不可变快照位于 `docs/test/evidence/M1/M1-5B-r2/submission-snapshot/`，验收通过时生效快照位于同目录 `accepted-snapshot/`。进度与验收结论以 [project-progress.md](../plan/project-progress.md) 为准。

## 1. 权威载体与引用材料索引

| 角色 | 载体路径（相对本目录） | 说明 |
|---|---|---|
| **工作台交互原型（主试用入口）** | [index.html](index.html) | 完整可点击原生 HTML/CSS/JS 代码原型：在 5A 已验收命令台/工具条/画廊/三色/抽屉基础上（已并入 5B 已验收基线 `M1-5B-r2`）新增纯文本粘贴确认弹窗、点选待确认提示条、资源过期内联提示与占位、纯文本/多文件/空文件提示、加载「更新中」进度条与右下角「5B 状态预览」切换器（原型调试用，5C 不交付） |
| 设计 Token 与组件样张 | [tokens.html](tokens.html) | 新字号阶梯、22 组达标配色、5 类按钮层级、分段、表单错误态、实色角标与 Radix 映射样张；r3 增设「仪器化细节样张」（序号眉标、基准线、铭牌序号、仪表面读数）（5B 未改本文件，沿用已验收样张） |
| 样式源与 Token 变量 | [styles.css](styles.css) | 全部设计 Token 与组件样式唯一实现源；5B 追加「更新中」进度条、点选草稿提示、资源过期提示、警告紧凑汇总/去重徽标/明细展开、图片模式控件旁内联下载进度胶囊与右下角状态切换器面板样式 |
| 原型交互脚本 | [app.js](app.js) | 原型状态机与事件逻辑；5B 在 5A 五条主流程上原地细化：`applyStateDemo`（12 状态幂等演示）、`requestPointCommit` 与 `session.pendingPointDraft`（3 键）原子提交、警告按 `source:code` 去重常驻与合并计数、`action` 5 值真实分发、0 字节空文件（400 `INVALID_PARAMS`/`EMPTY_FILE`）与多文件提示、粘贴纯文本确认（`PLAIN_TEXT_PASTE`）、临时资源过期占位与重新导入恢复、5s 健康探测节奏模拟（隐藏暂停、不发外部请求） |
| **交互与视觉规格详表（本入口引用）** | [design-spec.md](design-spec.md) | 第 1～6 章为已验收 5A 基线（技术图纸/精密仪器面板）；第 7 章为 5B 状态矩阵详表（12 行）、选择器字段生命周期对照表、`pendingPointDraft` 原子状态机与动作分发表；第 8 章为模型归属（`manualBackup` 顶层）、`PrefsSchema` 28 键白黑名单、`resolvePreviewSandbox` 8 组合真值表、`buildPreviewSrcdoc` 顺序与点选/`CodeEditor` 接口冻结 |
| **共享 API 契约（外部技术文档）** | [api-contract.md](../tech/api-contract.md) | 第 1～5 节与数据字典 166 行保持 `M1-3-r2` 已验收 v1.1 基线零改动；文末第 6 节「5B 字段级契约细化与冻结记录」为 `v1.2` 已生效细化（已随 `M1-5B-r2` 于 2026-12-25 验收通过正式生效） |

## 2. 设计基调与主路径速览

- **视觉基调**：技术图纸 / 精密仪器面板（严格遵守 PRD 6.2 浅色 token 与圆角约束，阴影仅抽屉与弹窗）——图纸网格画布、等宽编号体系（`01·` 眉标、分栏 `01/02` 铭牌、`SAMPLES · 04` 基准线注记）、刻度尺工具条、浅靛蓝导出动作区、画廊卡悬停顶强调条；字号保持 r2 放大档（主输入 15px、标准按钮 13.5px、编辑器 14px、空态标题 25px）。
- **主路径**：三输入（URL 默认 / 网页文件 .mhtml/.zip / 粘贴 HTML）→ 自动进入智能正文转换与左右对照、三段漏斗五指标核对 → 需纠偏时开启「点选」（先锁正文大框再排杂质）或关闭「仅看转换范围」查看三色标记（浅灰只说明、红斜纹恢复）→ 导出 `.md` / `.html` / 离线 `.zip`。
- **快速体验建议**：
  1. 打开页面直接点下方任一张示例缩略图卡（推荐第 3 张「广告浮窗与懒加载去噪」）进入对比视图；
  2. 取消左栏「仅看转换范围」查看三色标记，点击浅灰角标看原因说明（不改内容），点击「点选」排除正文里的橙色推广卡片产生红标再点红标恢复；
  3. 点「高级设置」修改列表符号或标题样式，观察右栏实时本地重算与「已实时应用」提示；
  4. 切「图片处理 → 本地下载」观察右栏实时出现 `images/` 本地路径，看**工具条图片模式控件旁**出现的进度胶囊显示「正在下载 X/Y」并点「取消」查看契约取消提示与「重试继续」（此时工具条自然两行，右栏与左栏对照保持完整可用）；
  5. **5B 推荐验收体验**：点右下角深色胶囊「5B 状态预览」（原型调试浮层，5C 不交付）打开状态演示切换器，逐个查看 PRD 6.4 的 12 类状态（重点试用：`05 手改重转冲突` 分别点「取消」和「覆盖重转并保留副本」验证点选草稿与手改保护；`06 临时资源过期` 点「重新导入原文件」看预览恢复；`10 智能回退去噪` 出现后切工具条「全文去噪」观察过期回退警告自动消除；`04 业务错误` 出现后重新提交一个普通公网 URL 观察成功后旧红错条自动清除；`03 成功且有警告` 体验按 code 去重合并与汇总展开）。按 `Esc` 也可随时取消 dirty 弹窗或退出点选。

## 3. 快捷 URL hash 预览参数

直接拼在 `index.html` 后（例如 `index.html#marks=1`）：`#demo=1`（对比完成态）、`#marks=1`（三色对照）、`#pick=1`（点选模式）、`#drawer=1`（高级抽屉）、`#modal=dirty` / `#modal=export` / `#modal=help`（对应弹窗）、`#offline=1`（后端离线降级）、`#cancelled=1`（图片取消契约提示）。

5B 新增直达参数：`#state=<key>`（直接同步激活指定 5B 状态，保留该状态应展示的警告/提示通知）。`<key>` 可取：`empty`、`loading`、`success-warning`、`error`、`dirty-conflict`、`resource-expired`、`backend-offline`、`image-downloading`、`image-partial-fail`、`smart-fallback`、`point-selecting`、`login-wall-truncated`。示例：`index.html#state=dirty-conflict`、`index.html#state=resource-expired`、`index.html#state=login-wall-truncated`；追加 `&lab=1`（如 `index.html#state=empty&lab=1`）可同时展开切换器面板。

## 4. 验证与证据链接

### 4.1 当前已验收生效基线 `M1-5B-r2` 验证证据（目录 `docs/test/evidence/M1/M1-5B-r2/`）

- **12 状态矩阵、警告生命周期与选择器原子全量实测**：[t004-state-matrix-results.json](../test/evidence/M1/M1-5B-r2/t004-state-matrix-results.json) —— 独立隔离 Chrome（`--incognito` + 独立临时 `user-data-dir`，CDP 随机端口）12/12 状态与全部布尔断言 0 失败；在 r1 基础上新增「新输入成功清除旧接口错误」「切全文去噪/锁定正文消除不再成立的 `SMART_FALLBACK`」「DOM 中 `data-action`/`data-recovery-action` 值域属于封闭契约集合」与「下载进度胶囊在图片模式控件旁且无非弹窗阴影、主按钮为 `导出离线包 .zip`」断言。
- **真实键盘 MCP `press_key` 交叉验证**：[keyboard-cross-check.json](../test/evidence/M1/M1-5B-r2/keyboard-cross-check.json) —— Chrome DevTools MCP 在 `isolatedContext` 隔离上下文真实 `press_key` 复验 dirty 弹窗 Esc、点选 `ArrowUp` 与 Esc 退出恢复、纯文本弹窗 Esc（测后关闭测试页）。
- **多视口零溢出与高度预算实测**：[viewport-overflow-check.json](../test/evidence/M1/M1-5B-r2/viewport-overflow-check.json) —— 4 视口无横向溢出且左栏 iframe ≥60px；1440 在线默认态工具条 84px 单行，`imageMode='local'` 内联进度胶囊状态允许自然两行（约 149px）且左栏 iframe 高度充足 ≥60px；抽屉宽 ≤560px。PNG 留存于本地目录 `docs/test/evidence/M1/M1-5B-r2/screenshots/`（按规则不入库、不建链接）。
- **5A 已验收回归复跑**：[5a-regression-results.json](../test/evidence/M1/M1-5B-r2/5a-regression-results.json) —— 在 r2 最新原型代码上复跑 5A 验收脚本（副本执行，未改历史目录）76/76 布尔断言通过。
- **T-005 共享契约 v1.2 一致性核对**：[t005-contract-check.json](../test/evidence/M1/M1-5B-r2/t005-contract-check.json) 与 [t005-contract-check.md](../test/evidence/M1/M1-5B-r2/t005-contract-check.md) —— 第 1～5 节与 166 行数据字典逐字 0 diff；35/9/12/5 封闭集合差集全空；新增 `UiRecoveryAction` 11 键封闭集合核对（6.3.1 并集与 6.4.5 表一致）、6.2.3 `details` 键覆盖核对（差集 0）、`UiWarningView` `source`/`key` 同源核对与 `hasUserInfo` 示例代码 Node 实测通过。
- **T-006 模型/白黑名单/接口核对**：[t006-model-prefs-check.json](../test/evidence/M1/M1-5B-r2/t006-model-prefs-check.json) 与 [t006-model-prefs-check.md](../test/evidence/M1/M1-5B-r2/t006-model-prefs-check.md) —— 5 实体字段与数据字典零对称差；28 白名单与 `tech-arch` 8.3 一致且与黑名单互斥；沙箱 8 组合与接口断言全过，文稿笔误扫描 0 命中。
- **复核与历史留痕**：`M1-5B-r1`（已失效）的原提交报告、快照与首跑失败 JSON 原样保留在 `docs/test/evidence/M1/M1-5B-r1/`（未覆盖，r1 记录的 `SHA-256=` 配对仍可在官方 `--verify-snapshots` 中通过核验）；`M1-5B-r1` 复核发现与逐项修复对照表见 [design-spec.md](design-spec.md) 7.6。

### 4.2 5A 已验收基线证据（持久归档目录 `docs/test/evidence/M1/M1-5A-r3/`；`M1-5B-r1` 为已失效历史快照）

- **对比度核算**：[contrast-report.md](../test/evidence/M1/M1-5A-r3/contrast-report.md) 与 [contrast-report.json](../test/evidence/M1/M1-5A-r3/contrast-report.json)（`contrast_check_r3.py` 实跑 22/22 文字组合 ≥4.5:1，最低 5.91:1）。
- **全流程自动化交互结果**：[interaction-test-results.json](../test/evidence/M1/M1-5A-r3/interaction-test-results.json)（独立临时 `user-data-dir` 隔离 headless Chrome，严格按 PRD 6.3 原文流程 1～5 + 回归项共 **76/76 布尔断言，连续两轮全部通过**）。
- **真实键盘与隔离上下文交叉验证**：[keyboard-cross-check.json](../test/evidence/M1/M1-5A-r3/keyboard-cross-check.json)（Chrome DevTools MCP `isolatedContext` 内真实 `press_key` Escape 退出点选恢复 `onlyInScope`、关闭抽屉焦点归还 `btn-open-drawer`，console 0 error/warn）。
- **多视口与全状态横向溢出实测**：[viewport-overflow-check.json](../test/evidence/M1/M1-5A-r3/viewport-overflow-check.json)（1920×1080、1440×900、1280×800、900×800 空态 + 对比/三色/点选/抽屉/三弹窗/离线/取消/样张共 16 项全部 `scrollWidth − innerWidth = 0`；工具条 1440 单行 84px、1280/900 两行 149px 与 r2 一致）。
- **高清截图目录**（`docs/test/evidence/M1/M1-5A-r3/screenshots/`）：空态 4 视口、`r3-work-main`（对比态 2 视口）、`r3-marks`、`r3-picker`、`r3-drawer`（2 视口）、`r3-modal-dirty` / `r3-modal-export` / `r3-modal-help`、`r3-offline`、`r3-cancelled`、`r3-tokens` 共 **15 张 PNG**，Agent 已逐张走查。
- **r3 回归排障留痕**：`verification/` 内含带探针的调试套件与 A/B 对照记录（详见 STEP-5A r3 执行记录）。

## 5. 设计依据与工具留痕

- 设计依据：冻结 PRD v0.7 第 3.3、6.1～6.4 与 P0-1～P0-10、已验收 `tech-arch.md` v1.1 与 `api-contract.md`（v1.2 已生效：第 1～5 节与数据字典承自 v1.1，第 6 节已随 `M1-5B-r2` 验收生效）、`project-rules.md`。
- 工具链（5A）：`M1-5A-r3` 按用户指定经 `trae-remote-official:trae-capabilities` 插件的 `plugin-discovery` 能力检索（结论：最佳匹配的「前端设计工具集 UICraft」「前端设计 frontend-design」均已安装，无需新增安装），并加载 `trae-remote-official:frontend-design` skill 指导“去 AI 味”视觉方向；实现采用原生 HTML/CSS/JS 代码原型（路径 `docs/prototype/`）。
- 工具链（5B）：未引入任何新的设计工具、包依赖或外部 CDN，直接在已验收原生代码原型上原地细化（`index.html`/`app.js`/`styles.css`/`design-spec.md`），契约追加在 `api-contract.md` 第 6 节；浏览器验证使用独立临时 `user-data-dir` + `--incognito` + `--disable-extensions` 隔离 Chrome 与 MCP `isolatedContext` 隔离上下文，**未写 `web/` 生产代码、未初始化包清单、未安装依赖、未执行 Git `add`/`commit`/`push`**。
