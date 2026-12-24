# Web2MD 5A 设计规格说明（引用材料，归属 `index.md`）

> 本文件为 [index.md](index.md)（唯一权威设计入口）引用的详细规格材料，不替代 `index.md` 的入口地位；API 共享契约唯一权威见 [api-contract.md](../tech/api-contract.md)。

## 1. 视觉方向与样式 Token（T-001 基线）

### 1.1 视觉基调定位

现代浅色开发者工具风（参照 Linear / VS Code 浅色工作台的克制分层）：强调**一屏内完成输入 → 对比 → 纠偏 → 导出**的高密度效率，默认不用卡片阴影堆叠（用 1px 边框和浅灰画布/白面板对比建立层级），仅弹窗、抽屉、Popover 使用柔和浮层阴影。主按钮全局每屏主提交仅保留一个实底靛蓝高强调按钮，其余操作使用次按钮或幽灵按钮。深色主题列 PRD P1，本阶段不实现。

### 1.2 CSS Token 汇总（与 `styles.css` `:root` 一致）

| 类别 | Token 变量 | 值 / 用途 |
|---|---|---|
| 背景表面 | `--bg-canvas` | `#F6F7F9` 页面画布底色（PRD 6.2 指定） |
| 背景表面 | `--bg-panel` | `#FFFFFF` 面板/抽屉/弹窗/卡片背景 |
| 背景表面 | `--bg-subtle` / `--bg-muted` / `--bg-code` | `#F8FAFC` / `#F1F5F9` / `#F8FAFC` 表头浅底、分段容器底色、代码与源码视图底色 |
| 边框 | `--border-default` / `--border-strong` | `#E5E7EB`（面板 1px 边框）/ `#CBD5E1`（输入框与次按钮描边） |
| 文字 | `--text-primary` / `--text-body` / `--text-secondary` | `#0F172A`（标题）/ `#1E293B`（正文）/ `#475569`（次要说明与 placeholder，全部 ≥4.5:1） |
| 品牌 | `--brand-600` / `--brand-700` / `--brand-50` / `--brand-100` / `--brand-200` / `--brand-800` | `#4F46E5`（主按钮/焦点环）/ `#4338CA`（hover 与链接文字 `--text-link`）/ `#EEF2FF`（选中底）/ `#E0E7FF`（焦点浅环）/ `#C7D2FE`（选中边框）/ `#3730A3`（选中文字） |
| 语义状态 | 成功 `--success-bg`/`--success-border`/`--text-success` | `#ECFDF5` / `#A7F3D0` / `#065F46`（低饱和底+深绿字） |
| 语义状态 | 警告 `--warning-bg`/`--warning-border`/`--text-warning` | `#FFFBEB` / `#FCD34D` / `#92400E`（浅琥珀底+深琥珀字） |
| 语义状态 | 错误 `--error-bg`/`--error-border`/`--text-error`/`--btn-danger-bg` | `#FEF2F2` / `#FECACA` / `#B91C1C`（浅红底深红字，危险按钮实底 `#B91C1C`） |
| 三色标记 | `--mark-auto-fill` / `--mark-auto-border` | `rgba(100, 116, 139, 0.13)` 半透明覆盖 + 灰虚线边界（覆盖色本身非文字，不遮排版） |
| 三色标记 | `--mark-badge-bg` / `--mark-badge-text` | `#E2E8F0` 实色角标底 + `#1E293B` 深字（手动 CSS 忽略也用此浅灰角标并配左侧深灰边条） |
| 三色标记 | `--mark-manual-fill` / `--mark-manual-stripe` / `--mark-manual-badge-bg` / `--mark-manual-badge-text` | 红斜纹覆盖（0.08～0.12 alpha）+ 实白底角标 `#FFFFFF` 配红字 `#B91C1C` |
| 点选 | `--pick-highlight-border` / `--pick-tag-bg` / `--pick-tag-text` | 2px 琥珀描边 `#D97706` + 深墨蓝实底标签 `#1E293B` 白字 `#FFFFFF` |
| 字体 | `--font-sans` / `--font-mono` | 本地系统栈（Segoe UI / Microsoft YaHei / PingFang SC 回退）与 Consolas / Cascadia Code 等宽栈，零外部字体 CDN |
| 字号行高 | `--fs-xs`/`sm`/`base`/`lg`/`xl`/`2xl` | 12 / 13 / 14 / 16 / 18 / 20px，行高 1.35（标题）与 1.55（正文） |
| 间距 | `--sp-1`～`--sp-6` | 4 / 8 / 12 / 16 / 20 / 24px（4px 基准刻度） |
| 圆角 | `--radius-panel` / `--radius-control` / `--radius-pill` | 面板 8px / 控件 6px / 药丸 999px |
| 阴影与焦点 | `--shadow-overlay` / `--focus-ring` | 仅浮层阴影；`:focus-visible` 2px 实色 `#4F46E5` 外扩焦点环（键盘可见） |

### 1.3 对比度实测结论（T-001）

由 `contrast_check.py` 直接解析 `styles.css` 的 hex 变量并套用 WCAG 相对亮度公式核算：**20 个文本前景/背景组合全部 ≥4.5:1（20/20 通过），最低实测比值 5.91:1**（为「成功提示文字」或「选中分段文字」等最低余量项，详见 [contrast-report.md](../test/evidence/M1/M1-5A-r1/contrast-report.md)）。

关键可读性设计决策（闭环 T-001 待验证线索）：
- **角标一律使用实色不透明底**（浅灰角标 `#E2E8F0` 配深字 `#1E293B`；红色排除角标 `#FFFFFF` 白底配红字 `#B91C1C`），绝不在半透明覆盖层上直接放文字，确保叠加在彩色网页原色背景上时角标文字与底色对比度仍为确定值（≥5.91:1）。
- 非颜色提示：选中分段有字重 600 + 浅靛蓝底 + 边框；健康状态同时显示文字标签（“后端正常”/“后端未连接”）与状态点；错误/警告条有图标字符与标题字重。

### 1.4 基础组件与 Radix 映射（T-001）

| 组件族 | 原型 CSS 类 | 5C Radix Primitives 映射 | 变体/复用策略 |
|---|---|---|---|
| Button | `.btn` + `btn-primary`/`secondary`/`ghost`/`danger` + `btn-sm`/`btn-lg` | 原生 `<button>` + Tailwind variant 统一封装 | 主操作每屏唯一 primary；导出/抽屉用 secondary；取消/重置用 ghost |
| 分段选择 | `.seg-group` / `.seg-item[role=radio]` | `@radix-ui/react-radio-group` | 输入三模式、图片双模式、三档内容模式、左右视图、点选子模式全部复用同一家族（强制单行不换行） |
| 表单输入 | `.field-input`/`field-select`/`field-textarea`（`.is-invalid`） | 原生 input/select/textarea + 统一样式（或 Radix `Select`） | 错误态红边浅红底 + 下方文字错误说明 |
| 勾选框 | `.checkbox-row input[type=checkbox]` | `@radix-ui/react-checkbox` 或原生 checkbox | 高级抽屉开关、内网开关、onlyInScope 等 |
| 徽标/chips | `.badge`（brand/success/warning/error）、`.chip` | 轻封装 Badge + chip 关闭按钮 | 锁定徽标、dirty 徽标、排除栈 chips |
| Alert 条 | `.alert`（info/warning/error/success） | 轻封装 Alert（关闭按钮可控） | 错误常驻可关；警告按 code 汇总 |
| 弹窗/抽屉 | `dialog.proto-dialog`、`.dialog-*` | `@radix-ui/react-dialog` | 确认弹窗居中、高级设置右抽屉（表单限宽 ≤560px 居中） |
| 说明浮层 | `.popover-card` | `@radix-ui/react-popover`（帮助提示可用 `@radix-ui/react-tooltip`） | 漏斗原因明细、浅灰标记说明、帮助说明 |
| 下拉选择 | `.field-select` | `@radix-ui/react-select` 或原生 select | 编码下拉、出处样式下拉、高级设置枚举项 |

---

## 2. 页面骨架、布局分区与响应式策略（T-002）

### 2.1 页面骨架类型与模块分区

工作台属于**单页三带式开发者工作台**（`height: 100vh` 应用壳，保证操作锚点固定在顶部不随长文滚动丢失）：
1. **顶部栏（固定 48px）**：左侧 Logo/名称/副标题；右侧后端健康徽标（绿点/红点 + 文字，状态不只靠颜色）、内置示例入口、使用帮助入口。
2. **输入与配置控制带（顶部固定 `flex-shrink: 0`）**：
   - 输入卡：三输入分段 `URL 链接`（默认选中）/ `网页文件` / `粘贴 HTML` + 三模式面板（URL 行含编码下拉、`allowPrivate` 内网单次开关与常驻安全说明；文件页含拖拽区、文件卡片与浏览器另存指引折叠块；粘贴页含多行输入、可选基准 URL、转换/清空按钮）。
   - 工具条（严格遵循 P0-4 主界面精简）：来源摘要与字数、`图片`（`在线链接` 默认 / `本地下载` + `?` 说明）、三档（`智能正文` 默认 / `全文去噪` / `原始全文` + 简短可见说明）、出处下拉（`frontmatter` 默认 / `quote` / `none`）+ 右侧操作组（高级设置、主按钮 `导出 .md`（本地下载时文案变为 `导出离线包 .zip`）、`导出 .html`、`保存到文件夹`、`复制 Markdown`）。
   - 参数收纳边界：Turndown 原生参数、`linkReferenceStyle` 与正确性开关**全部在高级抽屉内**，工具条内 `select` 数量实测仅 1 个（出处下拉）、checkbox 数量为 0。
3. **左右对比主区（`flex: 1; min-height: 280px; overflow: hidden`）**：T-003 填充三段漏斗、左右面板、三色覆盖与点选浮层。
4. **右侧高级设置抽屉（覆盖层）**：默认收起（`display: none` 不占布局空间）；打开时右侧面板宽 `min(600px, 94vw)`，内部表单容器 `.drawer-form` 限宽 `max-width: 560px` 居中（1280px 视口实测宽 545px、居中偏移 -7px 源于滚动条占位），含 5 个可折叠分组、顶部“恢复默认安全预设”按钮与底部“完成”按钮。

### 2.2 响应式断点与换行策略（默认响应式）

- **桌面宽屏（≥1440px）**：工具条单行排布，左右对比区 50:50 等分（可拖拽调整）。
- **标准工具屏（1280×800）**：URL 行（输入框 + 编码 + 主按钮）保持单行不截断；工具条按 `flex-wrap: wrap` 分组换行，右侧操作组 `margin-left: auto` 保证换行后靠右对齐，主按钮位置稳定；分段控件自身 `flex-wrap: nowrap` 强制单行不折行（实测确认）。
- **窄屏/半屏（<1280px 且 ≥900px，如 900×800）**：工具条自然按组分 2～3 行排列，分段控件保持完整单行不截断；URL 安全说明文字折行到下一行；抽屉宽度随 `94vw` 上限收缩，表单容器仍 ≤560px 居中。
- **超窄屏（<768px，补充适配）**：隐藏顶部副标题文字，保留品牌与操作按钮；对比区提供左右快速切换（见 T-003）。

---

## 3. 左右对比、三色标记、点选、漏斗与弹窗规格（T-003）

### 3.1 主工作区分区与主次信息层级

主工作区从上到下依次为（弹性高度撑满剩余视口，面板内部滚动）：
1. **三段漏斗统计条**：原始输入（图/表/题/有效字数）→ 转换源 → 最终 Markdown；差额胶囊标注“范围/去噪裁减 N 张图”与“转换差异说明”（点击展开原因明细 Popover，内含「查看完整原网页」「切全文去噪对比」快捷入口），右端等宽字体显示耗时与「为什么变少？」说明按钮。
2. **排除 chips 行（仅在有锁定或排除项时出现）**：左侧横向 chips 列表（`#序号 选择器摘要 ×`），右侧/上方联动工具条 `已锁定选取 <选择器> ×` 徽标。
3. **左右 50:50 分栏 + 拖拽分隔条（8px 宽，双击或点「等宽」复位，拖拽范围 20%～80%）**：
   - **左栏**：标题「输入网页」+ `网页预览`/`HTML 源码` 分段 + `点选`（激活时变主按钮「退出点选」）+「等宽」；工具开关行含 `仅看转换范围`（默认开）、`标记已去噪区域`（默认开）、`同步滚动`（默认关）及当前沙箱/同源状态小字提示；点选激活时在头部下方显示**浅琥珀色单行操作浮条**。
   - **右栏**：标题「Markdown」+ `已手动修改` 橙色徽标（仅 `isDirty` 显示）+ `重置` 按钮（仅 `isDirty` 可用）+ `Markdown 源码`/`渲染预览` 分段；源码为等宽浅底可编辑文本区，渲染预览为 `<iframe sandbox="">` 展示消毒后正文排版（顶部带 `<details>` 非标题文档属性折叠条，不产生 h1～h6）。

### 3.2 视觉层级与按钮主次规则

- **每屏唯一主提交**：输入区主按钮（解析并转换/转换粘贴内容）使用品牌实底；工具条主导出按钮（`导出 .md` 或 `导出离线包 .zip`）使用次高强调小主按钮，次导出（`.html`、保存到文件夹）用白底次按钮，复制用幽灵按钮。
- **点选操作锚点**：浮条中仅「完成」用主按钮突出退出确认，其余 `↑ 扩大`/`↓ 缩小` 为次按钮，`撤销上次`/`全部重置` 为幽灵按钮（`撤销上次` 无可撤销操作时禁用）。
- **状态语义一致**：错误用浅红底深红字 Alert（保留上次结果），警告用浅琥珀底深琥珀字（带快捷动作按钮），成功用浅绿提示，dirty 用橙色 `已手动修改` 徽标（字重+边框+底色三重提示非仅颜色）。

### 3.3 PRD 6.3 五条关键交互流程草案（原型已可点击走通）

| 流程 | 原型操作路径与状态变化 |
|---|---|
| 1. URL 抓取转换主流程 | 在 `URL 链接` 输入 URL（或回车）→ 点「解析并转换」→ 模拟自动转换 → 工具条来源标题/字数更新，左栏出现原网页预览（默认 `onlyInScope=true` 纯净转换源预览），右栏出现带出处块的 Markdown，三段漏斗显示计数。输入内网地址且未勾选内网开关时演示安全拦截错误提示并保留上次结果。 |
| 2. 三色核对与找回 | 默认 `onlyInScope=true`（沙箱 `""`）预览纯净转换源；取消勾选「仅看转换范围」→ 左栏 iframe 通过节点替换（模拟 React `key` 变化）切至 `sandbox="allow-same-origin"`（无 `allow-scripts` + CSP meta）显示完整原网页，父容器出现三色标记：点击浅灰角标只弹原因/找回建议 Popover（Markdown 不变）；点击红标「已排除」或 chips `×` 恢复对应点选排除并更新 Markdown。 |
| 3. 可视化点选纠偏 | 点击「点选」→ 自动切预览与完整原网页（沙箱切 `allow-same-origin` 无 `allow-scripts`），记录进入前 `savedOnlyInScope` → 默认 `点选正文`：移动鼠标实时穿透取沙箱内块级元素画 2px 琥珀高亮与深底标签，点击锁定正文 → 切「点选排除」点击推广卡片加入排除栈与红标/chip → 支持 `↑ 扩大`/`↓ 缩小`（上限 `body`）、`撤销上次`（空栈禁用）、`全部重置`（清锁定与排除栈但保留手输 CSS）→ 按 `Esc` 或「完成」退出，清理捕获层与高亮并恢复进入前的 `onlyInScope`。 |
| 4. 手改保护（dirty）与出处切换 | 在右栏 `md-editor` 中编辑任意字符 → 立即出现「已手动修改」徽标且「重置」可用 → 切换三档内容模式（重转类动作）被拦截弹出 dirty 覆盖确认弹窗（「取消」原样保留手改与旧模式；「覆盖重转并保留副本」保存临时副本后重算并清除 dirty）→ 单独切换出处样式（`frontmatter`/`quote`/`none`）只精准替换文首出处区间，不弹窗、不冲手改且 `isDirty` 保持不变 → 点「重置」恢复干净转换结果。 |
| 5. 导出与图片反馈 | 切 `本地下载` → 出现模拟下载进度条与「查看失败明细」「模拟下载中导出提示」按钮 → 进度未完成时导出弹出「图片仍在下载中」选择弹窗（等待完成/按当前部分导出）→ 导出按钮打开「导出确认弹窗」（文件名清洗说明；`.html` 显示保留链接/Base64 单选）→ 「查看失败明细」展示 3 项失败原因，支持只重试失败子集与二次确认后移除失败图片引用 → 顶部「使用帮助」弹窗汇总 6 块使用与边界说明。 |

### 3.4 三色标记与 `RemovedRegion.category` 映射表

| category 值 | 视觉样式（角标实色底） | 点击行为 | 来源 |
|---|---|---|---|
| `manual` | 红色斜纹覆盖 + 实白底红字药丸「已排除（点击恢复）」 | 恢复对应排除栈项（`excludeSelector`），dirty 时先确认 | 点选排除栈 `pickedExcludeStack` |
| `manual-css` | 浅灰覆盖 + 实色浅灰底深字药丸「手动 CSS 忽略」 | 只弹说明 Popover（引导到高级设置编辑手输 CSS），不直接改配置 | 手输 `customCssSelectors` |
| `outside-lock` | 浅灰覆盖 + 实色浅灰药丸「未在选取范围内」 | 只弹锁定范围说明（提供解除锁定按钮） | 锁定态根外区域 |
| `scope` / `hidden` / `float` / `feature` / `link-density` / `structure` | 浅灰蓝覆盖（13% alpha）+ 实色 `#E2E8F0` 药丸配对应 `reasonLabel` | 只弹移除原因与找回方式说明，不改转换结果 | 自动流水线去噪与 Tab/范围裁剪 |

### 3.5 组件映射与 5C 复用策略

| 原型区域/组件 | 计划 5C 路径（计划路径，非本次产出） | Radix / 库映射 | 复用策略 |
|---|---|---|---|
| 三输入分段与各面板 | `components/input/InputSection.tsx`、`UrlInputPanel.tsx`、`FileInputPanel.tsx`、`PasteInputPanel.tsx` | Radix `RadioGroup` + 原生表单 | 分段样式统一封装 `SegmentedControl`（选中态字重+底色+边框） |
| 配置工具条与抽屉 | `components/toolbar/ConfigToolbar.tsx`、`AdvancedDrawer.tsx` | Radix `Dialog`（右侧抽屉）+ `RadioGroup`/`Select`/`Checkbox`/`Popover` | 工具条参数抽屉用 schema/字段数组驱动渲染避免 28 个手写重复块 |
| 左右分栏与右栏 | `components/compare/SplitPane.tsx`、`RightPanel.tsx`、`CodeEditor.tsx` | CodeMirror 6 动态 `import()`（懒加载，5 子包） | 编辑器组件 props 仅 `value`/`onChange`/`readOnly`/`language` |
| 左栏与三色覆盖 | `components/compare/LeftPanel.tsx`、`OverlayManager.ts` | 原生 `<iframe>`（React `key` 切沙箱）+ 父容器绝对定位 div | 覆盖层计算与渲染纯函数化（输入 `removedRegions` + 矩形表 → 覆盖描述数组） |
| 点选逻辑与浮层 | `components/picker/pickerLogic.ts`、`PickerOverlay.tsx` | 原生捕获监听 + `cleanups` 统一清理 | `buildUniqueSelector`/`adjustCandidate` 保持纯函数单测覆盖 |
| 漏斗与说明 Popover | `components/compare/MetricsStrip.tsx` | Radix `Popover` | 漏斗数据由 `FunnelMetrics` 驱动，差额说明按 category 聚合 |
| 导出与反馈弹窗 | `components/export/ExportDialogs.tsx`、`ImageFailurePanel.tsx`、`components/feedback/WarningSummary.tsx`、`EmptyGuide.tsx` | Radix `Dialog`/`Popover` | 确认弹窗统一 Promise 化确认辅助函数（避免全局散落回调） |

### 3.6 路由与状态说明（对应 5A 检查清单）

- **路由结构**：单页应用（无多级路由、无 React Router），仅 `location.hash` 用于原型快捷演示定位；URL 参数不承载正文。
- **关键状态覆盖情况（5A 范围 vs 5B 待细化）**：
  - 已在 5A 原型提供可点击演示：空态（4 示例卡片与引导）、成功态（转换后左右与漏斗更新）、安全错误态（内网默认拦截保留上次结果）、禁用态（加载/重置/撤销/`linkReferenceStyle` 联动禁用）、`isDirty` 手改确认与重置、下载中分支选择、部分失败明细重试/二次移除、点选激活/退出恢复。
  - **5B 必须细化（归 T-004 与 T-005）**：PRD 6.4 全部 12 类状态矩阵逐行文案与持久堆叠规则（特别是加载中保留上次结果的视觉形式、“已取消：成功 X 项…”精确提示、资源过期区分预览恢复与导出自动恢复、后端离线横幅与健康每 5s 探测协同、非法 CSS `INVALID_SELECTOR` 输入框标红与 `clear-invalid-selectors` 聚焦联动、字段级 `zod` 与错误码映射表及 `api-contract.md` 第 6 节冻结）。

### 3.7 5A 待验证线索闭环与原型使用方式

- **线索 1（点选浮条在 1280px 半栏能否单行放下）——已闭环通过**：实测 1280×800 视口下左栏宽 622px、浮条可用宽 620px，`scrollWidth = 620` 且高度 40px，6 组控件在采用短提示文案（“点区域锁正文”/“点区域加排除”）时单行完整放下、无折行与横向溢出。5B/5C 沿用紧凑短提示并保留完整按钮文字。
- **线索 2（浅灰透明覆盖上角标可读性）——已闭环通过**：角标采用实色 `#E2E8F0` 底 + 深字（对比度 5.91+），实白底红字红标（>5.9），在彩色模拟网页背景上实测清晰；角标间加入垂直碰撞避让避免相互覆盖。
- **原型打开与快捷演示 hash**（直接双击本地 `index.html` 或用任意静态服务打开，零网络零依赖）：
  - `index.html`：默认空态（4 示例卡片），URL 输入/智能正文/在线链接/仅看转换范围开/同步滚动关；
  - `index.html#demo=1`：直接载入示例对比视图（纯净转换源预览）；
  - `index.html#marks=1`：完整原网页 + 三色标记对照视图；
  - `index.html#pick=1`：点选模式开启视图；
  - `index.html#drawer=1`：高级设置抽屉打开视图；
  - `index.html#modal=dirty` / `#modal=export` / `#modal=help`：直接打开对应弹窗预览。

