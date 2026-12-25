# Web2MD 设计规格详表（M1-5B 细化修订版 · 基于已验收 M1-5A-r3 基线）

> 本文件是 [index.md](index.md)（唯一权威设计入口）引用的规格详表，不单独充当入口。与 `api-contract.md` 数据字典字段命名保持一致。
> 版本说明：第 1～6 章为已验收通过的 `M1-5A-r3` 设计基线（其中 2.2 与第 5 章补注了 5B 对下载进度内联两行形态的口径说明）；第 7～8 章为 5B（`T-004`～`T-006`）细化定稿，已随 **`M1-5B-r2`** 于 **2026-12-25** 经用户原话「验收通过 5B」验收通过。**当前正式生效设计基线为 `M1-5B-r2`**（承接 `M1-5A-r3` 并包含第 7～8 章及 2.2 等 5B 口径补充；前一提交 `M1-5B-r1` 复核失效记录与 `M1-5A-r3` 历史快照均原样保留备查）。

## 1. 设计方向与用户视觉反馈落实（T-001）

### 1.1 设计方向：技术图纸 / 精密仪器面板（r3 演进）

面向开发者与内容处理者的本地转换工具，不采用营销落地页大 Hero、紫渐变大背景或营销卡片语言，而是在冻结 PRD 6.2 浅色 token（画布 `#F6F7F9`、面板 `#FFFFFF`、边框 `#E5E7EB`、品牌靛蓝 `#4F46E5`、面板圆角 8px、控件 6px、阴影仅抽屉/弹窗）之内，通过**秩序、留白、层级与图标语义**建立专业工具质感：

- **统一容器消除碎片盒子**：输入区与工具条合并为**一张统一的命令台（Command Deck）**——顶部文件夹式图标 Tab 栏（选中页与下方白色内容区无缝融合），中部大输入行，底部浅灰眉标分组工具条。
- **信息降噪**：次级展开项默认收起，`已手动修改` 徽标、`重置` 按钮、下载进度胶囊、锁定徽标、排除 chips 全部**按状态条件出现**，空闲时不占视觉噪音。
- **r3 仪器化升级（回应“好看 100 倍、做点设计美感、不要 AI 味”）**：在上述冻结约束内把“精密仪器级”从口号落成可感知的制图台语言，全部为纯 CSS/结构细节、零外部资源、不改任何交互契约：
  1. **图纸网格氛围**：画布与空态面板叠加 26px 极淡网格线（`--grid-ink` 4.5% / `--grid-ink-soft` 3%），示例缩略图卡采用 14px 网格纸底，呈现“制图台”质感；
  2. **等宽编号体系**：输入 Tab `01/02/03`、工具条眉标 `01·～05·`（CSS counter 自动生成）、左右分栏铭牌序号 `01/02`（`.pane-idx` 描边小牌）、空态基准线注记 `SAMPLES · 04`，全部等宽字体小号灰墨（`--index-ink #64748B`，≥4.5:1）；
  3. **刻度尺与基准线**：工具条顶沿 4px 细密刻度纹（repeating-linear-gradient），空态标题区与画廊之间设“左段靛蓝 + 全宽细线 + 等宽注记”基准线行；
  4. **导出动作区着色**：工具条第 5 单元改为浅靛蓝渐变底 + 左侧 `--brand-200` 细线的独立“动作区”，与配置区一眼分区；
  5. **画廊卡悬停语言**：顶部门 2px 品牌强调条从左展开（scaleX）、卡片轻抬升 2px、箭头右移 3px——**无阴影抬升**（遵守 PRD 6.2 阴影红线）；
  6. **一次性错峰入场**：顶栏淡入 → 命令台上升 → 空态标题区四级错峰 → 4 卡片 0.06s 递进（`backwards` 填充，不影响悬停 transform），抽屉 `right` 位移滑入、弹窗上升缩放、Toast 上浮——全部 one-shot，遵守 `prefers-reduced-motion`，无闲置循环动画（健康点不闪烁）；
  7. **全局精修**：细滚动条（10px 圆头 thumb）、`::selection` 靛蓝选区、等宽数字 `tabular-nums`（漏斗计数/字数徽标/耗时）、URL 输入等宽字体、告警左侧 3px 语义强调条、弹窗标题左侧品牌强调条、抽屉标题英文铭牌眉标 `ADVANCED SETTINGS`、帮助卡菱形项目符、抽屉展开组左侧 2px 靛蓝刻线。

### 1.2 针对用户视觉反馈的逐项设计对策与实测结果（r2 五点 + r3 复审）

| 用户反馈 | 设计对策（`styles.css` 与原型实证） | 实测结果 |
|---|---|---|
| 布局/UI 丑、没设计感（r2） | 品牌线性 SVG 徽标、文件夹式 Tab 融合态、全组件统一 1.8px 线性 SVG 图标（16 个 symbol 内联零 CDN）、空态 4 张**带浏览器窗口缩略示意图**的示例画廊卡、HTML/Markdown 源码带行号栏与轻量着色、正文三色用实色角标与斜纹覆盖 | 3 轮亲自截图走查并修正细节（见下方截图证据） |
| 没有设计美感、不要 AI 味（r3） | 上节 7 项仪器化升级：图纸网格、等宽编号、刻度尺、动作区着色、悬停强调条、错峰入场、全局精修；拒绝紫渐变大背景、玻璃拟态、通用卡片墙等泛 AI 模板 | r3 全套截图逐张走查；对比度 22/22 复检通过；交互 76/76 两轮稳定 |
| 信息密度较大（r2） | 内网安全说明默认折叠；眉标分组把 6 个杂散控件收敛为 5 个职责单元；未触发状态不占位 | 1920/1440 工具条**单行 84px**；1280/900 整齐 2 行 149px（r3 复测一致） |
| 按钮和功能难以区分（r2） | **配置区**与**导出动作区**分区（r3 再加浅靛蓝着色强化）；主按钮靛蓝实底、次按钮白底强边框、幽灵按钮无底透明、危险红字描边、加载取消琥珀描边；每个按钮配语义图标 | 主按钮边界与白色面板对比 6.29:1，点选高亮描边 3.19:1 |
| 字体偏小（r2） | 字号整体上调一档：输入框/主按钮/Tab **15px**，工具条与标准按钮 **13.5px**，Markdown 编辑器 **14px / 行高 24px**，栏标题 **15px 700**，主标题 **19px / 空态标题 25px** | 浏览器实测主按钮字号 15px、编辑器字号 14px、URL 输入框高 44px |
| （合并复核问题）关键交互断链或状态缺失 | 严格按 PRD 6.3 **原文五条流程**实现与测试；补齐 loading/取消、文件拖拽与选择、抽屉实时调参、覆盖层滚动跟随等 | 隔离浏览器 76/76 布尔断言 **两轮连续通过** + MCP 真实键盘 Esc 交叉验证通过 |

### 1.3 颜色、字号、圆角、阴影 Token 摘要与对比度结论

- 圆角：面板 `--radius-panel: 8px`，控件 `--radius-control: 6px`；阴影变量 `--shadow-overlay` 仅施加于抽屉与模态弹窗，工作台面板全部无阴影（r3 画廊卡悬停抬升仅用 `transform`，不引入阴影）。
- 字体栈（纯本地回退，无外部字体请求）：UI `"Segoe UI Variable Text", "Segoe UI", "PingFang SC", "Microsoft YaHei", sans-serif`；代码 `"JetBrains Mono", "Cascadia Code", "Cascadia Mono", Consolas, monospace`。
- r3 新增 token：`--index-ink #64748B`（等宽编号墨色）、`--grid-ink / --grid-ink-soft / --grid-size / --grid-size-sm`（图纸网格）；全部文字颜色仍取自既有语义 token。
- 文字对比度：W3C 相对亮度公式脚本 `contrast_check_r3.py` 直接解析 `styles.css` 变量实跑 **22/22 组合 ≥4.5:1（最低 5.91:1）**，报告见 [contrast-report.md](../test/evidence/M1/M1-5A-r3/contrast-report.md) 与 [contrast-report.json](../test/evidence/M1/M1-5A-r3/contrast-report.json)。
- 三色标记角标一律采用**实色底**以保证叠在彩色网页上可读（浅灰角标 `#E2E8F0` 底 + `#1E293B` 字；红排除角标 `#FFFFFF` 底 + `#B91C1C` 红字；点选悬停标签 `#1E293B` 深底 + `#FFFFFF` 白字）。

### 1.4 基础组件与 Radix 映射

| 组件 | 原型实现与无障碍属性 | 5C Radix / 实现映射 |
|---|---|---|
| 按钮 Button | 原生 `<button>`，5 个语义变体（`btn-primary`/`btn-secondary`/`btn-ghost`/`btn-danger`/`btn-cancel-loading`），含 SVG 图标位 | 统一封装 `components/ui/Button.tsx`（可用 Radix Slot） |
| 分段选择 Segmented | `role="radiogroup"` + `role="radio"` `aria-checked`，选中态为底色+边框+字重+深字色多重区分，`flex-wrap: nowrap` | Radix `RadioGroup` 或统一 `SegmentedControl` 封装 |
| 输入 Tab | `role="tablist"` / `role="tab"` `aria-selected` + `role="tabpanel"` | 原生受控按钮组或 Radix `Tabs` |
| 输入/下拉/复选框 | `<input>` `<select>` `<textarea>` `<input type="checkbox">`，全部带 `aria-label` 或可见 `<label>` | 原生 + 统一 class（避免 5C 下拉细节漂移） |
| 高级抽屉 | 右侧固定覆盖 `<aside role="dialog" aria-modal="true">`，`display:none` ↔ `display:flex` 显隐，Esc 关闭并归还焦点 | Radix `Dialog`（非模态或模态按 5B 决策）右侧定位 |
| 弹窗 Dialog | `.modal-backdrop` + `.proto-modal`（`role="dialog" aria-modal="true"`），支持 Esc 关闭与 dirty 回滚 | Radix `Dialog` + Promise 确认辅助函数 |
| 说明 Popover | 非模态浮层，点外部或 Esc 收起 | Radix `Popover` |
| Alert 与轻提示 | 顶部非遮挡 Alert（`role="status"`/`role="alert"`，按内容去重键堆叠，错误/警告常驻可关，成功定时淡出）+ 底部 Toast | 自研 `NoticeStack` + 可选 Radix Toast |

## 2. 页面骨架、分区与响应式策略（T-002）

### 2.1 模块分区（单页无多级路由）

1. **顶部品牌栏（Header，约 56px）**：左为品牌 SVG 徽记 + `Web2MD` + PRD 指定副标题「HTML / 网页 → Markdown 对比转换工具」；右为可点击健康状态胶囊（点击可演示后端在线/离线切换）、内置示例按钮、使用帮助按钮。
2. **统一命令台（Command Deck）**：
   - 输入 Tab 栏：`URL 链接`（默认）/ `网页文件` / `粘贴 HTML` + 右侧当前通道安全/处理特征短提示。
   - URL 面板：44px 高 URL 输入框（内嵌链条图标）+ 编码下拉 + 44px 主按钮「解析并转换」（加载态变为琥珀描边「取消抓取」）；下方左侧次级折叠链「网络与安全选项（内网抓取默认关闭）」，右侧状态文案（常态说明 / 加载时旋转图标+「正在安全抓取网页…」）。
   - 文件面板：可点击/拖拽区域（内含真实 `<input type="file">` 支持 `.html/.htm/.mhtml/.mht/.zip`）+ 文件卡片（文件名、类型徽章、大小、编码、更换/移除按钮）+ 编码下拉、「载入演示 .mhtml 文件」演示按钮、「浏览器另存指引」折叠块。
   - 粘贴面板：等宽多行输入框 + 可选基准 URL 输入 + 主按钮「转换」+「清空」+ 后端离线可用说明。
   - 工具条（5 个带眉标的单元，竖分隔线划分，最后导出组独立成区）：`当前文档`（来源标题/字数/清空钮/锁定徽标位）、`正文范围`（三档分段+当前短说明）、`图片处理`（在线/本地分段+`?`+下载进度胶囊与取消/明细钮）、`出处与参数`（Frontmatter/引用块/不加下拉 + 高级设置按钮及自定义参数提示蓝点）、`导出结果`（导出 .md 或导出离线包 .zip / 导出 .html / 存目录 / 复制）。工具条内无 Turndown 原生参数开关（参数全部收抽屉）。
3. **主工作区（弹性占满剩余视口高度）**：
   - **未载入（空态）**：横跨整工作区的白色面板，内部 4 列（≤1260px 为 2×2）缩略图示例画廊（代码与表格 / 任务与引用 / 去噪与三色对照 / 公式与多 Tab），无营销大横幅、无左右分裂空白框。
   - **已载入（对比态）**：顶部**三段漏斗统计条**（原始输入 → 转换源 → Markdown，每段展示**图、表、代码、题、字 5 项结构计数**对齐契约 `StructureCounts`；中间独立按钮「范围/去噪裁减 ▾」与「转换差异 ▾」分别弹出各自归因 Popover；右侧流水线/转换耗时与「归因说明」入口）→ 条件出现的排除 chips 行 → 50:50 左右分栏与可拖拽分隔条（支持双击或「等宽」按钮复位）。
4. **左右栏细节**：
   - 左栏：标题 `输入网页` + `网页预览`/`HTML 源码` + `点选`（激活变主按钮「退出点选」）与「等宽」；工具行含 `仅看转换范围`（默认开）、`标记已去噪区域`（默认开）、`同步滚动`（默认关）与**常驻三色图例条**（已转换/自动去噪/点选排除，点击弹出 9 枚举完整说明）；下方小字状态行解释当前预览与沙箱同源关系。HTML 源码视图为带行号、标签着色和查找高亮输入框的只读视图。
   - 右栏：标题 `Markdown`（手改时出现 `已手动修改` 徽标与「重置」按钮）+ `Markdown 源码`/`渲染预览` 分段；源码编辑器带行号 gutter 同步滚动。

### 2.2 响应式断点与实测结果（默认响应式，r3 复测）

- **≥1440px（含 1920×1080）**：工具条单行排列（空态实测高 **84px**，与 r2 一致），URL 行单行；四列示例画廊横排；三段漏斗单行 **50px**。
- **1280×800（标准工具屏）**：工具条自然分成上下两行（实测高 **149px**，与 r2 一致）：第一行「当前文档 / 正文范围 / 图片处理 / 出处与参数」，第二行「导出结果」，分段控件自身 `nowrap` 不折行；三段漏斗两行 88px（与 r2 换行形态一致）；URL 输入框保持 44px 高不截断。
- **900×800（窄屏）**：顶部副标题收起为标题态，工具条分组为 2 行，4 张示例卡片自动降为 2×2 网格；实测 `scrollWidth === innerWidth` 无横向溢出。
- **<768px 辅助约定（供 5B 补充）**：对比区提供左右标签快速切换（当前默认面向桌面宽屏开发者工作台）。
- **r3 版式红线（宽度预算教训）**：工具条 5 单元与三段漏斗在 1440 均为**贴边单行**（内容宽约 1356px / 1319px，可用约 1394px），任何新增单元格内容、序号或内边距都可能触发换行并连锁挤压左右分栏（3 条通知堆叠时垂直预算仅约 270px）；后续 5B/5C 调整这两处时必须复测默认态 1440 单行与 `#demo=1` 下左栏 iframe 高度 ≥ 60px。
- **5B 对「本地下载进度胶囊」与 1440 折行的口径补充（`M1-5B-r2` 按 PRD 修正）**：PRD P0-9「可见进度」与 PRD 6.4 明确要求进度胶囊位于**图片模式控件旁**（`图片处理` 单元内联位置），该位置不可让渡。默认「在线链接」模式下工具条在 1440 保持**单行 84px**；切换到「本地下载」使进度胶囊在控件旁显示时，工具条允许按既有 `flex-wrap` 自然分为两行（实测约 **149px**，与 1280 两行形态一致），此时必须满足 **`scrollWidth <= innerWidth` 零横向溢出、分段控件自身 `nowrap` 不折行、左栏预览 iframe 高度 ≥60px** 三条硬门控（`M1-5B-r2` 实测本地态下 iframe 高度远大于该下限）。不为强行保持本地态单行而把进度胶囊移离控件旁，也不为胶囊新增抽屉/弹窗之外的阴影（遵循 PRD 6.2「轻阴影仅抽屉与弹窗使用」）。5B 状态演示切换器为 `position: fixed` 的原型调试浮层（标注 5C 不交付），不占用工具条宽度预算。

## 3. 核心交互流程草案（严格对齐 PRD 6.3 原文五条流程）

### 3.1 PRD 6.3 流程 1～5 映射表（`M1-5A-r3` 复验对象，76/76 两轮连续通过）

| PRD 6.3 流程（原文编号与名称） | 原型中已实现的入口、状态流转与恢复路径 | L2 实测结果 |
|---|---|---|
| **流程 1：URL 主链路转换流程** | 默认选中 URL 链接 → 输入链接按 Enter 或点「解析并转换」→ 主按钮变为「取消抓取」并显示「正在安全抓取网页…」，已有结果盖半透明“正在更新”遮罩 → 完成后右栏直接呈现去噪 Markdown、漏斗 5 指标刷新；点「取消抓取」立即终止并提示保留上次结果；URL 含 `wall`/`fallback` 或内网地址时展示琥珀色警告或红色 SSRF 拦截条（不清空上次结果，内嵌「改用网页文件导入」跳转按钮）→ 点「导出 .md」立即进入导出确认。 | 全部断言通过 |
| **流程 2：点选微调流程（先选正文大框、再排内部杂质）** | 左栏点「点选」→ 默认「点选正文」、展示完整原网页 → 鼠标移动实时琥珀高亮框+深底标签（标签名+字数），`↑ 扩大`/`↓ 缩小`（按钮或键盘方向键，上限 `body`）调准后点击写 `includeSelector` → 右栏只输出该容器内容并显示 `已锁定选取 ×` 徽标（工具条）→ 切「点选排除」点击内部推广卡加入 `pickedExcludeStack`、生成红色斜纹标记与 chips → 支持 `撤销上次`（栈空禁用）、chip `×`、红标点击恢复、全部重置（保留 `customCssSelectors` 手输 CSS）→ 按 Esc 或「完成」退出并清理捕获层、恢复进入前的 `onlyInScope`。 | 全部断言通过（含真实 MCP `press_key` Escape 复核） |
| **流程 3：本地文件流程** | 点击「网页文件」Tab **或**在 URL 失败/内网拦截警告条点击「改用网页文件导入」→ 拖入窗口时显示**全页拖拽遮罩「松开以解析网页文件」**，或点击拖拽区触发系统文件选择 → 文件卡片出现（文件名/大小/编码/类型标签，支持更换/移除）并模拟解析刷新左右栏与漏斗（新输入清空会话选择器并复位 `isDirty`）。 | 全部断言通过 |
| **流程 4：参数调优流程** | 点「高级设置」打开右侧抽屉 → 修改 Turndown 参数、GFM/去噪开关或手输 CSS → `preset` 自动标记为 `custom`（选预设可一键恢复或应用简洁预设）→ 抽屉顶部显示绿底「已实时应用 · 本地重算 X ms（未重新抓取网页）」提示 → 右栏 Markdown 与漏斗按新参数**实时本地重算**（原型用结构化内容块模板模拟各参数效果：列表符、setext 标题、缩进代码块、引用式链接、图片开关、表格开关、CSS 忽略等），未请求后端 → 若 `isDirty` 先弹覆盖确认（取消时**同时回滚控件值、参数与手改文本**；确认时保存临时副本再重算）→ Esc 关闭抽屉焦点归还「高级设置」按钮。 | 全部断言通过 |
| **流程 5：离线图片导出流程** | 载入网页后将「图片处理」切到「本地下载」（后端离线时提示需后端并阻止切换）→ 工具条图片模式旁出现进度胶囊（含「取消」「明细」入口）→ 右栏已就绪图片地址**实时变为 `images/img-XX.png`** 且「渲染预览」同步显示本地图片（原型用内联 SVG 模拟，零外部请求），未完成项保持在线链接 → 下载中点击主按钮「导出离线包 .zip」（导出离线 Markdown 包）弹出「图片仍在下载中」选择弹窗（等待完成/按当前部分导出）→ 随时点「取消」停止进度并显示契约精确提示「已取消：成功 X 项已引用本地文件，其余保留在线链接，可点重试继续」与「重试继续」按钮 → 明细弹窗支持「重试失败项」与二次确认后「移除失败图片引用」→ 导出确认弹窗（文件名清洗与记忆、单 HTML 可选链接/Base64）确认导出。 | 全部断言通过 |

### 3.2 三色标记与 `RemovedRegion.category`（9 枚举）映射表

| `category` 枚举 | 标记颜色与实色角标文案 | 点击行为 | 原型中的呈现方式 |
|---|---|---|---|
| `manual` | 红色斜纹覆盖 + 白底红字「已排除（点击恢复）」 | 从 `pickedExcludeStack` 移除对应选择器并重转恢复（dirty 先确认） | 点选排除后自动出现；或在图例说明查看 |
| `manual-css` | 浅灰覆盖 + 实灰底深字「手动 CSS 忽略」 | 只弹原因说明（引导去高级设置修改手输 CSS），不改配置 | 高级设置手输 CSS 框填入非空规则后自动出现 |
| `outside-lock` | 浅灰角标「未在选取范围内」+ 锁定容器蓝色描边框 | 只弹锁定说明与解除锁定建议 | 点选锁定正文后完整原网页显示锁定框与区外说明 |
| `scope` | 浅灰覆盖 + 「相关阅读 · 范围裁剪」角标 | 只弹原因与切全文/点选扩大找回建议 | 完整原网页默认展示（`scope-extra` 块） |
| `hidden` | 无独立假位置框（元素本身 `display:none` 无盒模型） | 在图例说明与漏斗「范围/去噪裁减」归因中列出说明 | 图例与漏斗归因说明中明确解释防重复底线 |
| `float` | 浅灰覆盖 + 「悬浮订阅条 · 弹窗」「客服挂件 · 悬浮」角标 | 只弹原因与「悬浮与挂件过滤」开关建议 | 完整原网页默认展示（顶横幅与右下挂件） |
| `feature` | 浅灰覆盖 + 「侧栏广告 · 特征词根」角标 | 只弹原因与关闭特征去噪/切原始全文建议 | 完整原网页默认展示（侧栏黄色赞助卡） |
| `link-density` | 浅灰覆盖 + 「侧栏排行 · 高链接密度」角标 | 只弹原因与切原始全文建议 | 完整原网页默认展示（侧栏排行榜卡） |
| `structure` | 浅灰覆盖 + 「顶部导航 · 外围结构」角标 | 只弹原因与模式切换建议 | 完整原网页默认展示（顶部 `<nav>` 导航条） |

### 3.3 沙箱矩阵与覆盖层机制（原型演示版，已按安全红线实测）

- **沙箱切换矩阵**（与 PRD/tech-arch 对齐）：
  - 非点选且 `onlyInScope=true`（仅看转换范围）：`iframe` 的 `sandbox` 属性为 `""`（最严隔离，不执行脚本也不共享同源），预览由 `DOMParser` 去除已裁减区域构造与转换源同源的 HTML，覆盖层清空。
  - 点选激活 或（非点选且 `onlyInScope=false` 且 `markRemoved=true`）：`iframe` 的 `sandbox` 属性为 `"allow-same-origin"`（**绝不含脚本执行权限**），内置 CSP `<meta>` `script-src 'none'; object-src 'none'`，由父页面可信 JS 读取元素矩形在父容器覆盖层绘制标记。
  - 非点选、`onlyInScope=false` 但 `markRemoved=false`：`sandbox` 回到 `""` 展示完整原网页且不画覆盖层。
  - 切换 `sandbox` 属性时通过 `replaceChild` 替换新 `iframe` 节点（等价 React `key` 销毁重建），仅当 `srcdoc` 字符串变化时才重设属性（避免无谓重载）。
  - **右栏渲染预览 iframe 始终为 `sandbox=""`**（在完整测试流程后由父页面试图读取其 `contentDocument` 被浏览器同源策略拦截，反向验证最严隔离生效）。
- **覆盖层与滚动同步（修复 r1 复核问题）**：标记数据数组驱动，`scroll` 事件触发 `positionOverlays()` 仅更新已有 DOM 节点的位置属性（不销毁重建），实测 iframe 滚动 100px 时角标同步位移 100px（误差 ≤6px），无错位；点选捕获层 `#pick-catcher` 与悬停高亮节点常驻 DOM，只改样式不重建，鼠标移动无闪烁。
- **同步滚动（原型真实联动）**：在可读同源沙箱预览下，开启「同步滚动」后左右按比例同步 `scrollTop`（带防循环锁）；在最严沙箱 `""` 下因跨源限制不能读取内部滚动，原型提示“切到完整原网页对照即可实时比例联动”而不抛出异常。
- **原型边界如实说明（不虚报）**：5A 原型点选鼠标捕获在父页面覆盖层（捕获层临时穿透读取可读沙箱 `elementFromPoint`）模拟命中；5C 正式版在可读沙箱 iframe 文档内直接绑定捕获监听并由 `OverlayManager` 统一管理 `cleanups`。原型点选命中算法与 Turndown 转换使用内置内容块模拟数据演示，不接后端 API。

## 4. 组件映射与 5C 复用规划

| 原型模块 | 5C 计划组件路径（计划路径，5A 未创建生产文件） | 关键契约/复用要点 |
|---|---|---|
| 三输入 Tab 与面板 | `components/input/InputSection.tsx`、`UrlPanel.tsx`、`FileDropzone.tsx`、`PastePanel.tsx` | `inputTab` 受控切换；文件输入绑定 `input[type=file]` 与 `window` 拖拽计数器；内网单次勾选不持久化 |
| 眉标分组工具条 | `components/toolbar/ConfigToolbar.tsx`、`AdvancedDrawer.tsx` | 眉标单元化布局（`ToolbarField` 封装 label+hint+control）；抽屉参数用 `ConversionSettings` schema 驱动并统一 dirty 包装 |
| 漏斗与图例 Popover | `components/compare/FunnelStrip.tsx` | 直接消费 `FunnelMetrics`（`StructureCounts` 五键 `images/tables/codeBlocks/headings/textChars`），差额 Popover 分“范围裁减”与“转换差异”两个独立说明 |
| 左右分栏与源码视图 | `components/compare/SplitPane.tsx`、`LeftPanel.tsx`、`HtmlSourceView.tsx` | 分隔条 `pointer` 拖拽限幅 20%～80%，双击复位 50:50 |
| Markdown 源码与渲染预览 | `components/compare/RightPanel.tsx`、`MarkdownEditor.tsx`、`MarkdownPreview.tsx` | 5C 用 CodeMirror 6（懒加载）替换 textarea；渲染预览用 `markdown-it` + 插件并严格剥离 Frontmatter 至非标题 `<details>`，经 DOMPurify 消毒且 iframe 保持最严沙箱；图片在线 URL 在真实预览中按 CSP/安全策略显示，导出单 HTML 剥离出处 |
| 三色覆盖与点选 | `components/compare/OverlayManager.ts`、`components/picker/pickerController.ts`、`PickerToolbar.tsx` | 覆盖层复用节点池 + 监听 iframe scroll 更新坐标；点选 `currentCandidate` 随 hover 同步更新避免粒度劫持；撤销栈快照原子性；退出恢复 `onlyInScope` |
| 图片下载与导出弹窗 | `components/export/ExportDialogs.tsx`、`ImageFailureDialog.tsx` | 已就绪图片实时映射 `images/...`、未完成保留在线；取消时显示契约固定文案与重试入口；下载中导出弹“等待/按当前部分导出”选择窗 |

## 5. 关键状态覆盖情况（5A 演示 vs 5B 细化）

- **已在 5A 原型可交互演示的状态**：
  - `empty` 初始空态（4 缩略图卡片引导，左右对比区不显示报错框）；
  - `loading` 加载态（URL 抓取主按钮变「取消抓取」、旋转加载图标、“正在安全抓取网页…”文案与已有结果半透明更新遮罩；文件解析即时反馈）；
  - `cancelled` 取消态（URL 抓取取消提示保留上次结果；图片下载取消显示契约原文提示与重试继续按钮）；
  - `success` 成功态与 `success + warning` 警告态（成功绿条；URL 含 `wall`/`fallback` 或智能正文回退时顶部琥珀色汇总警告条含「改用网页文件导入」「开启点选正文」快捷按钮）；
  - `error` 业务/安全错误态（内网 SSRF 拦截红条与后端离线红条均不清空上一次成功结果，内嵌「改用网页文件导入」或「切换到粘贴 HTML」恢复按钮）；
  - `offline` 后端离线降级（点击健康徽标演示：红点状态与横幅、URL/文件/本地下载图片受阻提示，而「粘贴 HTML」与「内置示例」照常转换成功）；
  - `disabled` 禁用态（`linkReferenceStyle` 随 `linkStyle` 禁用、`撤销上次` 空栈禁用、`onlyInScope` 在 `raw-full` 无排除或点选开启时置灰并附说明、失败明细按钮在 0 失败时禁用）；
  - `dirty` 手改冲突保护（取消完全回滚 vs 确认重转留会话临时副本、出处切换只改 `metadataLength` 区间且保持 `isDirty`）；
  - `downloading` / `partial-failures` 下载中与部分失败（进度胶囊、等待/按当前部分导出选择窗、失败明细重试与二次确认移除）；
  - `point-selecting` / `locked` 点选与锁定态（单行浮条、琥珀悬停高亮、锁定蓝框与 chips/徽标）。
- **明确留待 5B（`T-004`～`T-006`）细化的内容**：
  - PRD 6.4 全部 12 类状态的精确触发条件、优先级去重与持久堆叠规则、临时资源过期（30 分钟 TTL 外图片失效提示与重新导入流程）的字段级文案；
  - 字段级 `zod` schema 校验与错误码→中文提示→按钮 `action`（`switch-to-file`/`view-original`/`unlock`/`clear-invalid-selectors`）完整映射表冻结；
  - 点选捕获正式移入 iframe 文档内的 `cleanups` 契约、预览链接点击拦截与资源过期通信、真实 Turndown/GFM 在预览中的渲染一致性核对。
- **5B 已细化收口说明**：上述 5B 细化项已在下方第 7 章（状态矩阵、点选原子回滚、警告映射与动作分发）与第 8 章（模型归属、白黑名单、沙箱与点选/编辑器接口）定稿，并同步至原型（已随 `M1-5B-r2` 于 2026-12-25 验收通过，正式成为当前生效设计基线；`M1-5B-r1` 已被取代备查）。

## 6. 原型使用与快捷演示参数

直接双击本地 `index.html`（`file://` 打开即可，零依赖、零端口、零外部请求）。URL hash 快捷查看指定状态（同步初始化、不弹多余遮挡提示）：

| hash 参数 | 呈现状态 |
|---|---|
| （无 hash） | 默认空态：URL 输入/智能正文/在线链接/仅看转换范围开/同步滚动关，4 张缩略图示例画廊 |
| `#demo=1` | URL 转换完成后的左右对比态（纯净转换源同源预览） |
| `#marks=1` | 完整原网页 + 三色标记对照（浅灰自动去噪 + 预置 1 条手动排除红斜纹） |
| `#pick=1` | 点选模式开启（浮条 + 示例橙色悬停高亮框展示） |
| `#drawer=1` | 高级设置抽屉打开 |
| `#modal=dirty` / `#modal=export` / `#modal=help` | 分别直接打开手改覆盖确认 / 导出确认 / 使用帮助弹窗 |
| `#offline=1` | 后端离线横幅与红点状态 |
| `#cancelled=1` | 图片下载取消后的契约提示条与「重试继续」按钮 |
| `#state=<key>`（5B 新增） | 直接激活指定 5B 状态演示：`<key>` 取第 7.1 节 12 个状态键之一（例如 `#state=dirty-conflict`、`#state=resource-expired`、`#state=login-wall-truncated`）；追加 `&lab=1` 可同时展开状态切换器面板 |

**5B 状态演示切换器（T-004 新增，原型调试用，5C 不交付）**：
- 页面右下角常驻深色胶囊「5B 状态预览」（当前有演示状态时显示 `5B · 状态名`），点击展开 2×6 面板，包含 12 个状态按钮（`data-state-key` 与 7.1 表完全一致）与「恢复干净对比态（清除演示）」。
- 切换器使用 `position: fixed` 浮层，**不占用工具条与漏斗条的任何宽度预算**，不改变文档流高度；面板标注「原型调试专用 · 5C 不交付」。
- 每次切换先重置为干净演示前置现场再进入目标状态（幂等）；`#state=<key>` 直达时保留目标状态的通知条，不被 5A 截图清理逻辑误删。
- 原型边界声明：所有数据均为原型内存模拟数据；不写 `localStorage`/`sessionStorage`，不请求外部 CDN 或图片地址，不执行真实文件落盘导出。

## 7. 5B 状态矩阵与交互定稿（T-004）

> 本章覆盖 [STEP-5B.md](../plan/tasks/M1/STEP-5B.md) `T-004` 全部范围并严格对齐冻结 PRD v0.7 6.4 表 12 行、P0-5～P0-10、H-4/H-10/H-11/H-13/H-17 与 [api-contract.md](../tech/api-contract.md)（v1.2 第 6 节）数据字典与错误/警告规范。契约权威字段以 `api-contract.md` 数据字典与第 6 节为准，本章定义原型与 5C 组件表现、字段保留和动作分发。

### 7.1 12 行状态矩阵详表（PRD 6.4 全覆盖）

| 序号与场景 | 原型 state key | 触发条件与对应契约 code | 界面组件表现（含加载反馈与旧结果保留） | 主按钮与次按钮可用态及文案 | 保留与清空的数据字段 | 恢复路径与 5B 原型实测结果 |
|---|---|---|---|---|---|---|
| 1. 初始空态 | `empty` | 首次打开未载入文档或点切换器 01；无错误码 | 横跨工作区展示三输入方式说明与 4 张缩略示例画廊；左右对比区隐藏、不显示报错框；健康徽标绿点「后端已连接」 | 三个输入 Tab 可切换；「解析并转换」可点（空 URL 提示输入）；未载入时导出/复制给 Toast 提示 | 4 个选择器字段均为空（`""`、`null`、`[]`、`[]`），`contentLoaded=false`、`isDirty=false`、`onlyInScope=true` | 输入 URL / 选文件 / 粘贴 / 点示例卡片立即载入。实测 4 卡齐全、0 报错条，点击示例卡片成功载入并进入对比态 |
| 2. 解析/抓取中 | `loading` | 提交合法 URL 或文件解析未返回；原型切换器用不自动完成的模拟定时器保持现场，无业务 code | **保留上次成功左右栏结果**；左栏盖半透明白色遮罩（`left-updating-veil`）显示旋转图标与明确文字「更新中… 正在安全抓取并更新网页（当前仍展示上次成功结果）」；工具条下方非遮挡细进度条 `#updating-strip` 显示「更新中… 正在解析/抓取并转换新输入，下方保留上一次成功的左右栏结果（尚未替换）」；输入下方状态行显示「正在安全抓取网页…」 | 主按钮变琥珀描边可点击「取消抓取」（重复点击只执行取消、绝不发第二次请求）；输入框与编码下拉可编辑下次输入；取消后还原「解析并转换」 | 保留上次 `markdown`、已生效选择器与预览；`isLoading=true`；`allowPrivate` 单次勾选在本次结束后复位 `false` 不持久化 | 等待完成自动替换 / 点「取消抓取」/ 超时（客户端 18s）自动恢复。实测「更新中」标签与遮罩同时可见、左栏 iframe 高度 ≥60px，点取消后按钮还原、右栏文本与取消前逐字相等、遮罩与进度条隐藏 |
| 3. 成功且有警告 | `success-warning` | 转换成功并返回 `WarningItem`（9 个封闭 code，如 `NON_UTF8_CONVERTED`、`META_CHARSET_MISMATCH`、`CHARSET_FORCED`、`REDIRECTED` 等）或 `QualityWarning` | 右栏正常展示结果；顶部琥珀色警告汇总条（`data-role="warning-summary"`）+ 警告条列表：同 `code` 去重替换详情并显示「（已合并 N 次）」，单条「明细」展开参数 JSON，`×` 手动关闭；≥2 条时启用紧凑单行模式（约 42px/条）并提供「仅看汇总」折叠成一行 code 清单。警告常驻不自动消失 | 警告条支持「明细」展开与 `×` 关闭；`QualityWarning` 携带的 `action` 按钮按 7.4 分发；汇总条支持「仅看汇总 / 展开警告列表」与「展开全部明细」 | 完整保留 `source.warnings`（`WarningItem[]`）与 `result.warnings`（`QualityWarning[]`）及左右栏结果 | 用户查看后忽略关闭或按建议改编码/切文件导入。实测 `NON_UTF8_CONVERTED` 连推 2 次 DOM 仅 1 条且显示合并 2 次，`META_CHARSET_MISMATCH` 独立 1 条，展开全部明细与单条关闭均生效 |
| 4. 业务错误 | `error` | 整体非 2xx 错误（示例 `UPSTREAM_HTTP_ERROR` HTTP 502 上游 `upstreamStatus=403`；同规则适用 `INVALID_URL`、`SSRF_BLOCKED` 等封闭码） | 顶部红色 `role="alert"` 错误条显示原因、code 徽标、32 位 `requestId`（与 `data-request-id` 和正文一致）与建议；**保留上一次成功左右栏结果不清空**；错误常驻直至手动关闭、执行恢复成功或下一次新输入成功（与 7.4 生命周期规则一致） | 内嵌恢复按钮来自 `recoveryActions`（如「改用网页文件导入」`switch-to-file` / 「重试」`retry-request`），通用「复制错误摘要」与关闭 `×`；主输入按钮保持可修改重试 | 保留 `result.markdown`、左栏预览、`settings`、4 个选择器字段与 `isDirty`；新输入成功前不替换 | 修改输入重试 / 改走文件导入 / 手动关闭。实测错误前后 `#md-editor.value` 完全不变；`M1-5B-r2` 实测下一次新 URL 成功后旧 `UPSTREAM_HTTP_ERROR` 红错条自动清除（不与成功绿条并存），新结果正常展示 |
| 5. 手动修改后重转冲突 | `dirty-conflict` | `isDirty=true` 时触发同输入重转（点选锁定/排除、chip `×`、撤销、全部重置、Turndown 参数、切三档等） | 弹出 `#modal-dirty`（「重新转换将覆盖手动修改」）展示当前手改预览；点选来源额外显示弹窗内 `#dirty-pending-point-note` 与左栏 `#point-draft-banner`：「待确认后应用，取消保持原样」；已生效 `state` 选择器与 `#md-editor.value` 不变 | 主按钮「覆盖重转并保留副本」；次按钮「取消（保留编辑）」；弹窗 `×`、遮罩关闭与 `Esc` 全部等效取消 | 仅内存写 `session.pendingPointDraft`（严格 3 键 `includeSelector`/`includeTargetUid`/`pickedExcludeStack`），确认时先把旧手改全文存 `session.manualBackupText` 再重算并置 `isDirty=false`；取消清空草稿不动备份 | 取消/Esc 回原样，确认一次性提交。实测 7 类点选触发源 ×（按钮取消 / Esc 取消 / 确认）共 21 组原子比对全过；原生 MCP `press_key` 与 CDP 原生键盘 Esc 均验证通过 |
| 6. 临时资源过期 | `resource-expired` | 拉取 `/api/v1/resources/{id}` 返回 404 `RESOURCE_EXPIRED`（超 30 分钟 TTL）或 `RESOURCE_NOT_FOUND`（重启清理） | 顶部琥珀警告（`RESOURCE_EXPIRED`）+ 左栏预览内常驻 `#resource-expired-bar`；左栏预览把失效本地图替换为虚线琥珀占位框「图片缓存已过期…」而不发坏图请求；Markdown 中仅 `status="ready"` 项保留 `images/` 引用，非 `ready` 保持在线 URL（**不写入不存在的本地死链**） | 主按钮「重新导入原文件」（通知与内联提示条均可点）；次按钮「去文件导入页」；导出按钮可用（自动走存活终检） | 保留右栏 Markdown、`ImageAsset.originalUrl` 与 `imageId` 映射；恢复后 `session.resourceExpired=false` 并重新映射临时资源 | 预览恢复：重新上传原 ZIP/MHTML（原型「重新导入原文件」一键恢复）；导出恢复：无需先手动重导，导出存活终检自动按 `originalUrl` 重下一次，仍失败在导出副本回退在线 URL。实测占位生成与消除、无 `images/img-03.png` 死链、恢复后通知与提示条清除 |
| 7. 后端离线 | `backend-offline` | `GET /api/v1/health` 失败（2s 超时）或网络层抓取失败触发重检；原型点健康徽标模拟切换 | 健康胶囊红点「后端离线」+ 顶部 `#offline-banner` 常驻横幅与错误提示；URL 抓取、文件解析与「本地下载」点击给不可用提示（满足 PRD「禁用或提示不可用」，保留可点引导以便一键跳粘贴/重检）；粘贴 HTML 与内置示例照常转换 | 横幅「重新检测连接」、通知内「重新检测后端连接」「切换到粘贴 HTML」可用；URL 解析可点但提示离线并给替代通道 | 保留已载入文档与 Markdown；离线时切本地下载被拒绝并保持 `imageMode='online'`；`allowPrivate` 不持久化 | 启动后端后点「重新检测」。探测节奏：启动探测 1 次 + **每 5s 周期探测（页面隐藏 `document.hidden` 时暂停）** + 用户点健康徽标重检 + 网络失败后立即探测（原型模拟定时器只更新时间与提示，不发真实请求避免 `file://` 报错）。实测离线粘贴转换成功、本地下载被拒保持在线、重检恢复在线横幅隐藏 |
| 8. 图片本地下载中 | `image-downloading` | `imageMode='local'` 且批次下载进行中（前端 10 项/子批串行调用 API-4） | 按 PRD P0-9 在**工具条「图片处理」模式控件旁内联**显示无阴影进度胶囊 `#dl-status-pill`「正在下载 X/Y」，已就绪项实时写 `images/...` 并在渲染预览同步显示，未完成项保持在线 URL；1440 下控件旁内联胶囊使工具条自然两行（约 149px），左栏预览不被挤压 | 胶囊「取消」「明细」可用；主导出按钮显示「导出离线包 .zip」，下载中点击弹出「图片仍在下载中」提供「等待下载完成」「按当前已完成部分导出」 | 已完成 `ready` 项 `localPath` 实时保留；取消中止未完成子批但保留已完成成果，`imageMode` 维持 `local` | 等待完成或点「取消」。取消提示严格使用契约原文「已取消：成功 X 项已引用本地文件，其余保留在线链接，可点重试继续」并附「重试继续」按钮。实测进度胶囊位于 `图片处理` `.tb-cell` 内、无 `box-shadow` 非弹窗阴影、主按钮文案为 `导出离线包 .zip`、`正在下载 X/Y` 文案匹配、取消后进度停止且提示数字等于真实 `ready` 数 |
| 9. 图片部分下载失败 | `image-partial-fail` | 批次 HTTP 200 中部分 `ImageItemResult.status='failed'`（如 `UPSTREAM_HTTP_ERROR` 403、`IMAGE_TOO_LARGE`、`UPSTREAM_TIMEOUT`） | 控件旁内联胶囊显示「3 项失败」（`.has-failed` 强调色，无阴影）；顶部琥珀警告「3 张图片下载未成功，已保留在线链接」；Markdown 成功项写本地路径、失败项保留原在线 URL（零本地死链） | 胶囊「明细」、警告「查看失败明细」「重试失败项」可用；明细弹窗「重试失败项」与「移除失败图片引用」（内联二次确认）可用 | 保留 `originalUrl`、`errorCode`、`errorMessage`；确认移除只把失败项标记移除并以 token 级替换去除图片语法（不伤代码块与普通正文） | 重试 / 显式移除 / 切回在线链接。实测胶囊「3 项失败」、明细弹窗 3 行且重试可用，Markdown 含 `images/img-01.png` 与 `images/img-02.png`、不含 `images/img-03.png` 且含失败图在线 `mmbiz.qpic.cn` |
| 10. 智能正文回退全文去噪 | `smart-fallback` | 主体评分未识别到唯一正文，回退全文去噪，产生 `QualityWarning` `SMART_FALLBACK`（唯一 `action='view-original'`） | 正常展示去噪后全文结果；顶部琥珀警告标题精确为「未识别到明确单一正文，已按全文去噪转换」并附 `SMART_FALLBACK` 徽标，按 code 去重常驻可关（直至本次回退条件解除） | 警告动作按钮「查看完整原网页对照」（`data-action="view-original"`）与关闭 `×`；三档按钮与「点选」可用 | 保留转换结果与选择器；执行 `view-original` 后 `onlyInScope=false`、`markRemoved=true`、`leftView='preview'` | 查看完整原网页对照 / 开点选锁定主体 / 手动切全文去噪 / 点选排除清残留。实测警告文案精确、点击 `view-original` 后左栏显示完整原网页；`M1-5B-r2` 实测按恢复路径切到「全文去噪」或手动锁定正文后 `SMART_FALLBACK` 警告随重算自动移除（不再残留过期警告） |
| 11. 点选模式开启中 | `point-selecting` | 点击左栏「点选」开启（默认子模式 `include`）；后端离线也可点选 | 左栏展示完整原网页并保留浅灰/红标，出现单行 `#picker-bar`（点选正文/点选排除分段、`↑ 扩大`/`↓ 缩小`、`撤销上次`/`全部重置`/`完成`）、橙色悬停框与标签；锁定出徽标蓝框、排除出红斜纹与 chips | `撤销上次` 仅 `pickedExcludeStack.length > 0` 时可用（严格 PRD 口径）；`↑/↓` 可用且上限 `body`；栏头按钮变「退出点选」 | 进入保存 `session.savedOnlyInScope`；退出（Esc / 完成 / 退出点选）恢复 `onlyInScope`、执行 `pickerCleanups` 移除监听、隐藏捕获层与高亮、清空 `pendingPointDraft` | 点击区块锁定或排除、撤销/重置，按 Esc 或「完成」退出。实测 `ArrowUp` 从 `p` 扩大到 `article#sim-article`、锁定 `#sim-article` 写数字 `includeTargetUid`、Esc 退出后 `onlyInScope=true`、`pickerCleanups` 长度为 0、沙箱回到 `""` |
| 12. 疑似登录墙/正文截断警告 | `login-wall-truncated` | 命中登录提示/字数过少（`LOGIN_WALL_SUSPECTED`）或截断（`TRUNCATED_SUSPECTED`）或分页不全（`PAGINATION_PARTIAL`） | 正常展示当前结果不阻断导出；顶部按精确 code 显示琥珀警告（不同 code 各 1 条、同 code 合并，多码时顶部有紧凑汇总条），内嵌固定文字按钮「改用网页文件导入」 | 内嵌主按钮「改用网页文件导入」（`action="switch-to-file"`）与关闭 `×`；导出按钮保持可用 | 保留当前 Markdown 与所有选择器；点跳转只切 `inputTab='file'` 与展开另存指引，未上传新文件前不清空旧结果 | 点 `改用网页文件导入` 后按另存指引导入文件，或直接关闭警告继续导出。实测 `LOGIN_WALL_SUSPECTED` 与 `TRUNCATED_SUSPECTED` 各 1 条、按钮文字逐字为 `改用网页文件导入`，点击后 `#panel-file` 可见且 `#save-guide-box` 展开 |

### 7.2 选择器字段生命周期对照表（P0-10 用例 4、6 与 P0-6 用例 3 硬对齐）

> 四个字段精确为：`includeSelector`（空串 `""` 表示未锁定）、`includeTargetUid`（纯数字字符串或 `null`）、`pickedExcludeStack`（去重数组）、`customCssSelectors`（手输 CSS 数组）。区分三条最易混淆的规则：① 「全部重置」保留 `customCssSelectors`；② 「加载新输入」清空包括 `customCssSelectors` 在内的全部 4 个字段；③ 「撤销上次」按 PRD P0-10 只弹 `pickedExcludeStack` 末条（不动 `includeSelector`），栈空时按钮禁用。

| 操作 / 场景 | includeSelector | includeTargetUid | pickedExcludeStack | customCssSelectors | isDirty | manualBackup（会话内存 manualBackupText） | PRD 依据与原型实测 |
|---|---|---|---|---|---|---|---|
| 点选正文锁定（非 dirty） | 写为新目标选择器（单选覆盖旧锁定） | 写为新目标 `data-uid`（纯数字字符串） | 保留原栈不动 | 保留不动 | 保持 `false` | 不变 | P0-10 用例 1、2；原型点击实测通过 |
| 点选排除追加（非 dirty） | 保留不动 | 保留不动 | 若未包含则追加 `[...stack, sel]`（精确去重） | 保留不动 | 保持 `false` | 不变 | P0-10 用例 3；重复点击提示已排除，实测通过 |
| 撤销上次（`#btn-pick-undo`） | **保留不动** | **保留不动** | **仅弹出末条** `stack.slice(0, -1)`；栈空时按钮 `disabled` | **保留不动** | 非 dirty 不变（dirty 见下） | 不变 | PRD P0-10 操作条「仅点选排除栈非空时可用」与用例 4；实测从 2 条弹到 1 条且锁定与 `.my-hide` 不变 |
| 排除 chip `×` 或点击红标（非 dirty） | 保留不动 | 保留不动 | 按索引或 `RemovedRegion.excludeSelector` 删除对应那 1 条 | 保留不动 | 非 dirty 不变 | 不变 | P0-10 轻量恢复三件套；chip 与红标点击均实测通过 |
| 锁定徽标 `×`（非 dirty） | 清空为 `""` | 清空为 `null` | 保留不动 | 保留不动 | 非 dirty 不变 | 不变 | P0-10 用例 2；实测锁定清空而 2 条排除与 `.my-hide` 保留 |
| 点击三档任一自动模式按钮（非 dirty，含当前已选档） | **清空为 `""`** | **清空为 `null`** | 保留不动 | 保留不动 | 非 dirty 不变 | 不变 | P0-10「点击三档任一模式按钮清空 `includeSelector`」；切其他档与点当前档均实测清锁定 |
| 全部重置（`#btn-pick-reset`，非 dirty） | 清空为 `""` | 清空为 `null` | 清空为 `[]` | **原样保留不清除** | 非 dirty 保持 `false` | 不变 | P0-10 用例 4 硬断言；实测 `.my-hide` 仍在数组且生效 |
| 新 URL 抓取成功（真实 URL 提交流程） | 清空为 `""` | 清空为 `null` | 清空为 `[]` | **清空为 `[]`** | **复位为 `false`** | **清空为 `null`** | P0-10 用例 6 与 H-13 换文档清空手输 CSS；真实 1.1s URL 定时完成路径实测通过 |
| 新文件解析成功（`handleFiles`） | 清空为 `""` | 清空为 `null` | 清空为 `[]` | **清空为 `[]`** | **复位为 `false`** | **清空为 `null`** | 同上；非 0 字节合法 `.html` 上传实测 4 字段全清 |
| 粘贴新 HTML 确认转换 | 清空为 `""` | 清空为 `null` | 清空为 `[]` | **清空为 `[]`** | **复位为 `false`** | **清空为 `null`** | 同上；含 HTML 标签粘贴直接转换实测通过 |
| 点击新内置示例卡片 | 清空为 `""` | 清空为 `null` | 清空为 `[]` | **清空为 `[]`** | **复位为 `false`** | **清空为 `null`** | 新文档加载同规则；点击示例卡片实测通过 |
| dirty 时点选变更后取消（取消按钮 / `×` / Esc） | **保持原值不变** | **保持原值不变** | **保持原数组内容不变** | 保持原数组不变 | **保持 `true`** | **保持不变**（不写入新备份） | P0-10 手动修改保护联动；7 类触发源 × 2 种取消共 14 组逐字快照比对通过，`pendingPointDraft` 清为 `null` |
| dirty 时点选变更后确认重转 | 一次性写入草稿 `includeSelector` | 一次性写入草稿 `includeTargetUid` | 一次性写入草稿 `pickedExcludeStack` 副本 | 保留不动 | 置为 `false` | **保存重转前旧手改全文** | `tech-arch` 7.3 与 P0-6；7 类触发源确认共 7 组实测草稿全字段应用且 `manualBackupText === before.md` |
| dirty 时修改 Turndown 参数或手输 CSS 后取消 | 保持原值（CSS 输入框文本回滚为 `state.customCssSelectors`） | 保持原值 | 保持原值 | 保持原值（控件值同步回滚） | 保持 `true` | 不变 | P0-6 用例 3；实测 `bulletListMarker` 控件与 state 双回滚且手改文本不变 |
| dirty 时切三档模式后取消 | 保留原锁定不动 | 保留原值 | 保留原值 | 保留不动 | 保持 `true` | 不变 | P0-6 用例 3；实测取消后 `contentMode='smart'`、`includeSelector='#sim-article'` 不变 |
| dirty 时确认参数或切三档重转 | 按确认参数（切三档时清 `""`） | 切三档时 `null`，其余保留 | 保留不动 | 按确认值（切三档不动） | 置为 `false` | 保存旧手改全文 | P0-6 用例 3；实测 `hr`/`bulletListMarker` 确认后 `manualBackupText` 含旧手改 |
| 恢复默认安全预设（`#btn-reset-preset`） | **保留不动** | **保留不动** | **保留不动** | **保留不动（预设只复位全局转换参数）** | 非 dirty 置 `false`；dirty 先确认 | dirty 确认时备份旧手改 | 5B 明确预设与会话选择器边界；实测 `preset` 回 `default-gfm` 而 4 个会话字段不变 |
| 切换 `metadataStyle`（文首出处样式） | 保留不动 | 保留不动 | 保留不动 | 保留不动 | **保持不变**（只精准替换 `[0, metadataLength)` 区间） | 不变 | 契约 `ConversionResult.isDirty` 行与 P0-7；5A 已验收行为保持不变 |
| 退出点选模式（Esc / 完成 / 退出点选） | 保持当前已生效锁定 | 保持 | 保持已提交栈 | 保持 | 不变（未确认点选草稿不提交） | 不变 | 同时清空 `pendingPointDraft`、若有点选草稿弹窗则关闭并回滚、`pickerCleanups` 执行清空，已实测 |

### 7.3 点选 `pendingPointDraft` 原子状态机与字段命名统一

- **唯一函数入口**：所有会重算 Markdown 的点选/锁定变更（预览点击 include/exclude、锁定徽标 `×`、排除 chip `×`、红标恢复、`撤销上次`、`全部重置`，以及 `unlock` 警告动作）统一调用 `requestPointCommit(nextSettings, opts)`；Turndown 参数与三档 `contentMode` 变更走 `runWithDirtyGuard`（共用同一 `#modal-dirty` 弹窗、取消回滚与 `manualBackupText` 备份机制）。
- **`nextSettings` 提交载荷**：`{ includeSelector: string, includeTargetUid: string|null, pickedExcludeStack: string[], includeTargetKind?: string }`。其中 `includeTargetKind`（`article`/`pre`/`table`/`p`）为原型辅助渲染参数；写入 `session.pendingPointDraft` 时**严格只保留契约三键** `{ includeSelector, includeTargetUid, pickedExcludeStack }`（实测 `Object.keys(pendingPointDraft)` 排序等于这三键），`includeTargetKind` 旁存 `session.pendingPointKind`。
- **命名统一说明**：`tech-arch.md` 7.3 状态机列表写 `pendingPointDraft`，同节第 5 点散文写 `pendingPointCommit`；5B 冻结统一名称为 **`session.pendingPointDraft`**（对应 `PointSelectState.pendingPointDraft`），`pendingPointCommit` 仅视为早期散文别名不再使用。
- **状态流转**：
  1. `!isDirty`：立即将 `next` 写入已生效 `state.includeSelector`/`includeTargetUid`/`state.pickedExcludeStack` 与 `session.includeTargetKind`，清空草稿并调用 `applyCleanConversion()` 重算右栏（保持 `isDirty=false`），刷新预览 chips/徽标/红标。
  2. `isDirty=true`：只写 `session.pendingPointDraft` 与 `pendingPointKind`、`session.pendingAction = { kind: 'point', run, rollbackUi }`，显示弹窗内「待确认后应用，取消保持原样」提示与左栏 `#point-draft-banner`；**已生效 `state` 与右栏 `#md-editor.value` 零改动**，左栏预览仅展示提示横幅不改实际选中配置。
  3. 取消（按钮、关闭 `×`、遮罩或 Esc）：统一进入 `cancelDirtyModal()` → 执行 `rollbackUi`（清草稿与提示横幅、按原 `state` 重绘预览覆盖层）→ 置 `session.pendingAction=null`。全程 `isDirty` 保持 `true`、`manualBackupText` 不变。
  4. 确认（`#btn-dirty-confirm`）：先把当前 `#md-editor.value` 全文写入 `session.manualBackupText`，再调用暂存 `run` 一次性提交 `pendingPointDraft` 并 `applyCleanConversion()`（`isDirty=false`），清空草稿。
  5. 退出点选 / 清空文档 / 加载新文档 / 切换器重置：幂等清理 `pendingPointDraft`、`pendingPointKind`、相关未确认 point `pendingAction` 并执行 `pickerCleanups` 移除会话期监听（`tech-arch` 正式 `cleanups` 模式的原型对应），退出点选恢复原 `savedOnlyInScope`。

### 7.4 错误/警告视图去重、常驻、生命周期与动作分发表（与 `api-contract.md` 6.4 完全一致）

- **统一去重键与 `source` 封闭四值**：契约条目的去重键严格为 **`key = source + ':' + code`**，`source` 只取四值 `'fetch'`（URL 抓取 `WarningItem`）、`'file'`（文件解析 `WarningItem`）、`'quality'`（流水线 `QualityWarning`）、`'http'`（接口整体 `ApiError` 错误及 `RESOURCE_EXPIRED`/`RESOURCE_NOT_FOUND`/`INVALID_RESOURCE_ID` 等临时资源读取错误提示）。DOM 中同步写入 `data-source` 与 `data-code`，去重键前缀与 `data-source` 字段**逐字相等**（原型与 5C 均禁止再使用 `'error'` 或 `'resource'` 作为 `source` 值）；同键再次到达替换原节点、更新文案与详情并把合并计数 `count` 加 1，**列表内同 `key` 恒最多 1 条**。无契约 `code` 的纯本地操作轻提示（如「已取消本次 URL 抓取」「已载入示例」）使用显式业务 key、不设 `data-code`。
- **常驻与关闭规则**：`error`（`role="alert"`）与 `warning`（琥珀）**默认不设置自动消失定时器**（原型 `session._noticeTimers` 中不登记这两类 timer，实测可查），常驻直至按下方生命周期规则清理；仅 `info`/`success` 轻提示 6s 自动淡出。所有条目均可手动 `×` 关闭；`severity === 'error'` 条目由 UI 固定附带「复制错误摘要」按钮（复制内容含 `code`、`title`、`message`、`requestId`）与关闭 `×`，不占业务恢复动作位。
- **通知生命周期规则（R-1 修订闭环，`M1-5B-r2` 原型已落地实测）**：
  1. **新输入成功替换文档时**（`loadDocument` / reducer 提交新 `SourceDocument`）：调用 `clearNoticesForNewDocument()` 移除全部带 `data-code` 的上一文档旧通知（即全部旧 `fetch`/`file`/`quality`/`http` 四来源 code 条目，防止新文档成功绿条与上一文档失败红条同屏并存）；保留当前仍成立的全局健康状态提示（如后端仍离线时的离线提示与顶部独立 `#offline-banner` 横幅）以及无 `code` 的纯操作反馈；随后由调用方展示新文档自身的警告（`source.warnings` / 新 `result.warnings`）与成功提示。
  2. **同输入重算成功完成时**（`applyCleanConversion` 内调用 `reconcileQualityWarningsAfterRecompute()`）：`source === 'quality'` 警告与最新 `ConversionResult.warnings` 集合同步——本次结果中已不再成立的 `QualityWarning` 立即移除对应 `quality:` 条目。原型以配置条件模拟最新 `result.warnings`：`SMART_FALLBACK` 仅在 `contentMode === 'smart' && !includeSelector`（仍处于智能正文回退）时成立，切到「全文去噪」「原始全文」或手动锁定正文后自动移除；`LOCK_TARGET_LOST` 在本次重算成功后移除；`INVALID_SELECTOR`/`EXCLUDE_ROOT_SKIPPED` 在手输框无 `.is-invalid` 标红非法项时移除；`PLAIN_TEXT_PASTE` 在当前结果仍来自纯文本转换（`session.customBodyMarkdown != null`）时保留。
  3. `http` 来源的接口错误/资源过期提示**不在普通本地重算中静默删除**（保留至用户手动 `×`、执行恢复成功或下一次新输入成功）。
- **动作按钮承载分离（R-3 修订，`action` 与 `recoveryActions` 互斥）**：`QualityWarning` 的内嵌动作由 `action` 字段（5 值之一）驱动，DOM 渲染为 `button[data-action="<action>"]`；`WarningItem` 与全部 `source === 'http'` 的接口错误/资源提示 `action` 恒为 `null`，其恢复按钮由 **`recoveryActions: UiRecoveryAction[]`** 提供，按钮 DOM 标识为 `data-recovery-action="<UiRecoveryAction.key>"`（原型现有测试兼容保留按钮 `data-action` 定位的仅旧 QualityWarning 项；HTTP 错误恢复按钮按下方封闭 key 执行）。`UiRecoveryAction.key` 封闭 11 键与 `api-contract.md` 6.4.5 完全一致（`switch-to-file`、`retry-request`、`focus-url`、`reselect-file`、`expand-save-guide`、`reimport-source-file`、`recheck-health`、`focus-invalid-field`、`focus-charset`、`focus-private-option`、`open-image-help`）。

- **原型 DOM 按钮属性三分法（严格防混写）**：`QualityWarning` 的 `action` 按钮渲染为 `button[data-action="<action>"]`（且通知根节点 `data-action` 仅对 `source === 'quality'` 且 `action` 非空时写入，因此页面上任何 `[data-action]` 只可能是 `switch-to-file`/`view-original`/`unlock`/`clear-invalid-selectors` 四值之一）；接口错误与资源错误的 `recoveryActions` 按钮渲染为 `button[data-recovery-action="<UiRecoveryAction.key>"]`（key 严格属于上述 11 封闭键，由 `dispatchRecoveryAction` 真实分发执行）；原型演示辅助入口（如「切换到粘贴 HTML」`switch-to-paste`、「查看失败明细」等图片明细弹窗专用入口）渲染为 `button[data-ui-action]`，**绝不混入** `data-action` 或 `data-recovery-action`。原型 `pushErrorNotice` 按契约 6.3.1 分支默认构造对应恢复按钮（`INVALID_PARAMS` 空文件 400 给 `reselect-file`、422 给 `focus-invalid-field`，`UPSTREAM_HTTP_ERROR` 按 `upstreamStatus` 分支等），「复制错误摘要」为所有 `error` 固定通用按钮。
- **`action` 5 值分发映射**（`QualityWarning.action` 唯一确定，按钮文字 `switch-to-file` 固定为「改用网页文件导入」）：

| action 值 | 对应 QualityWarning code | 原型分发行为与 5C 目标 | 内嵌按钮文案 | 实测结论 |
|---|---|---|---|---|
| `switch-to-file` | `LOGIN_WALL_SUSPECTED`、`TRUNCATED_SUSPECTED`、`PAGINATION_PARTIAL` | 调用 `goToFileImport()`：切到 `file` Tab、聚焦拖拽区并展开 `#save-guide-box` 另存指引；5C 对应 `dispatch({ type: 'switchInputTab', tab: 'file' })` 加展开指引 | `改用网页文件导入`（固定） | 点击后 `panel-file` 可见、`inputTab='file'`、另存指引展开，实测通过 |
| `view-original` | `SMART_FALLBACK` | 切左栏为完整原网页对照：`onlyInScope=false`、`markRemoved=true`、`leftView='preview'`，重绘预览 | `查看完整原网页对照` | 点击后 `onlyInScope=false` 且沙箱切换为可读标记沙箱，实测通过 |
| `unlock` | `LOCK_TARGET_LOST` | 走 `requestPointCommit` 清 `includeSelector=""` 与 `includeTargetUid=null`（`isDirty` 时自动进入覆盖确认保护） | `解除选取锁定` | dirty 下先弹确认不改锁定、确认后锁定与 uid 清空，实测通过 |
| `clear-invalid-selectors` | `INVALID_SELECTOR`、`EXCLUDE_ROOT_SKIPPED` | 打开高级设置抽屉，展开手输 CSS 所在分组，滚动并聚焦 `#custom-css-input`，标红 `.is-invalid` 并显示定位修正提示 | `检查选择器规则` | 抽屉打开、输入框获焦点且标红，实测通过 |
| `null` | `NON_WHITELIST_IFRAMES_REMOVED`、`IMAGE_CANDIDATES_TRUNCATED`、`LARGE_HTML_PERFORMANCE`、`PLAIN_TEXT_PASTE`、`SELECTION_EMPTY` | 不渲染契约动作按钮（保留「明细」展开与 `×` 关闭）；`WarningItem` 9 个 code 本身无 `action` 字段，也按 `null` 处理 | 无（只显示关闭 `×` 与可选「明细」） | DOM 中契约动作按钮数为 0 且 `data-action` 缺省，实测通过 |

- **接口层 `ErrorBody` 与前端 `ApiError`**：完整序列化方向、HTTP 状态与 code 关系（含 `INVALID_PARAMS` 空文件 400 与其余 422、禁止全局 `code→status` 覆盖）、`requestId` 可空性等字段级规则在 T-005 的 [api-contract.md](../tech/api-contract.md) 第 6 节冻结。原型已落地空文件 `INVALID_PARAMS`（400、`details.reason='EMPTY_FILE'`、文案「上传的文件为空（0 字节）」、保留上次结果）与多文件「当前版本一次处理一个文件」提示（取首个文件处理，其余不读取）。
- **后端离线提示与内网 SSRF 错误**：内网未授权拦截 `SSRF_BLOCKED`（403）仍保留 5A 已验收的固定文字按钮「改用网页文件导入」及单次授权复选框指引，不改 5A 主流程验收路径。

### 7.5 加载反馈「更新中」待验证线索关闭结论与走查记录

- **5B 待验证线索结论（关闭）**：针对 `STEP-5B.md` T-004 待验证线索「加载中半透明 + 进度条是否让用户误以为旧结果已更新」，5B 原型的结论是**必须叠加显式「更新中…」文字标签，不能只靠半透明或旋转图标**：左栏遮罩文字直接写明「更新中…（当前仍展示上次成功结果）」，工具条下方细进度条同步写明「更新中… 下方保留上一次成功的左右栏结果（尚未替换）」。真实 Chrome 在 1440×900 与多视口下实测该文字可见、不遮挡输入区，且 5A `isLoading` 相关断言 100% 兼容。5C/7 联调仍按计划在真实慢请求（`sleep` 接口）下复核用户实际感受（属后续阶段联调复核，不阻塞 5B 定稿）。
- **多视口与 12 状态零溢出实测**：`1920×1080`、`1440×900`、`1280×800`、`900×800` 空态与对比态（含 3 条紧凑警告）均无横向溢出（`scrollWidth <= innerWidth`）；1440 **默认在线态**（空态、普通对比态、`imageMode='online'` 各状态）工具条保持单行 **84px**，本地下载/资源过期/部分失败（`imageMode='local'` 显示控件旁内联进度胶囊）的 3 个状态允许工具条自然两行（约 **149px**），其左栏预览 iframe 实测高度均远大于 **60px** 下限；抽屉表单宽度 ≤560px。`M1-5B-r2` 实测报告见 [viewport-overflow-check.json](../test/evidence/M1/M1-5B-r2/viewport-overflow-check.json)（本地布局事实断言数与数值见报告）。
- **视觉亲自走查**：已查看 r2 复测后的关键截图（dirty 确认弹窗、切换器展开、资源过期占位与内联控件旁胶囊、图片部分失败内联胶囊、点选高亮与紧凑汇总），本地 PNG 留存于 `docs/test/evidence/M1/M1-5B-r2/screenshots/`（按 `.gitignore` 规则不入库、不在正文建链接）。
- **键盘与控制台质量门控**：`M1-5B-r2` 独立复测 **12/12 状态、228/228 布尔断言全部通过**（在 r1 断言基础上扩展了警告生命周期闭环与 DOM 动作属性契约断言），原生 CDP `Input.dispatchKeyEvent` 12 项通过，Chrome DevTools MCP 在 `isolatedContext="w2m-5b-r2-incognito"` 真实 `press_key` 4 组场景全部通过（报告：[t004-state-matrix-results.json](../test/evidence/M1/M1-5B-r2/t004-state-matrix-results.json)、[keyboard-cross-check.json](../test/evidence/M1/M1-5B-r2/keyboard-cross-check.json)）；5A 已验收 76 项回归在 r2 原型上 **76/76 通过**（[5a-regression-results.json](../test/evidence/M1/M1-5B-r2/5a-regression-results.json)）；全部运行 `console` 0 error、0 warning、0 未捕获异常，DOM 与源码均无禁脚本沙箱字面、无外部 CDN、无本地存储写入。

### 7.6 首跑与复核偏差、根因修复及 5A 兼容留痕（诚实记录）

> **`M1-5B-r2` 复核修订记录（2026-12-25）**：用户在 `M1-5B-r1` 待验收期间要求「检查复核5B」，独立只读复核发现 R-1～R-6 修订项，用户确认「全修并提 r2（回控件旁）」。按「待验收提交失效」`M1-5B-r1` 失效且其原快照与全部原报告**字节未动**保留在 `docs/test/evidence/M1/M1-5B-r1/`。逐项修复对应如下：

| 复核编号与问题 | 根因 | `M1-5B-r2` 修复动作 | r2 复验 |
|---|---|---|---|
| R-1：契约 6.4.4 警告清理规则未在原型落地（新输入成功后旧红错条残留、切全文去噪/锁定后 `SMART_FALLBACK` 残留） | `loadDocument` 与 `applyCleanConversion` 未同步清理过期 `code` 通知与 `quality` 警告；6.4.4 原文「`fetch`/`file` 来源错误条」措辞也含混 | 原型新增 `clearNoticesForNewDocument`（新输入成功清除全部带 `data-code` 旧条目，保留离线健康提醒）与 `reconcileQualityWarningsAfterRecompute`（按本次配置模拟最新 `result.warnings` 集合移除不再成立的 `quality` 条目）；契约 6.4.4 与 7.4 同步改写为精确无歧义两条规则 | 新增生命周期专项断言：新 URL 成功后 `UPSTREAM_HTTP_ERROR` 残留数为 0；切「全文去噪」与锁定正文后 `SMART_FALLBACK` 均移除；本地参数微调不误删 `http` 错误 |
| R-2：下载胶囊浮动远离 PRD「控件旁」且带非弹窗阴影、`导出 .zip` 偏离 PRD 文案；摘要未显式披露偏差 | 误把「本地态也必须 84px 单行」当硬红线，牺牲了 PRD P0-9 位置与 PRD 6.2 阴影约束 | 下载进度胶囊恢复 `#dl-status-pill` 在「图片处理」单元内联显示（去掉 fixed 与 box-shadow），主按钮文案恢复 `导出离线包 .zip`（title 全称保留）；在 2.2/7.1/7.5 写明在线态 84px 单行、本地态允许自然两行（约 149px）但须零溢出与 iframe ≥60px；`M1-5B-r2` 摘要显式说明切换器仍为右下角调试浮层（5C 不交付）请你知悉 | 实测进度胶囊父级位于 `图片处理` `.tb-cell` 内且 `box-shadow === 'none'`，本地态 `正在下载 X/Y` 与 `导出离线包 .zip` 齐全；本地态两行下 iframe 高度与零溢出实测通过 |
| R-3：`UiWarningView.source` 枚举、`key` 示例前缀与原型不一致；接口错误恢复按钮无模型字段承载 | `source` 用 `http` 而 `key` 示例与原型用 `error`/`resource`；`action` 仅 5 个质量动作值 | 原型 `source` 统一为 `'http'`（`http:` 前缀去重键）等四值并写 `data-source`；契约新增 `recoveryActions: UiRecoveryAction[]` 与 6.4.5 封闭 11 键 `UiRecoveryAction.key`，6.3.1 全部 28 行恢复动作列收敛到这 11 键，原型 `pushErrorNotice` 默认按同表分支生成并 `dispatchRecoveryAction` 真实分发 | 脚本核对 6.3.1 恢复动作 key 并集 == 6.4.5 集合（11/11 差集 0）；浏览器断言 DOM 中全部 `[data-action]` 值属于 4 个 QualityWarning 动作值、`[data-recovery-action]` 属于 11 封闭键，关键恢复按钮点击实测生效 |
| R-4：6.2.3 `details` 白名单漏 3 键；6.1.3 `hasUserInfo` 未定义 | 6.5.1 示例写了 `byteSize`、6.3.1 引用 `contentType`/`redirected` 但未入表；示例漏写辅助函数 | 6.2.3 补 `byteSize`/`contentType`/`redirected` 并说明与 2.4「等」开放关系；6.3.1 第 7 列括号内取值示例去反引号、空对象写普通文本以便精确机检；6.1.3 代码块内置完整 `hasUserInfo` 实现 | 脚本核对 6.3.1 details 键集合 ⊆ 6.2.3 键集合（差集 0）；用 Node 对 `hasUserInfo` 真实执行正/反/userinfo 边界样例断言通过 |
| R-5：T-004 验证步骤写「全部在 MCP `isolatedContext`」与实际 CDP Chrome 不符 | 主测试载体是隔离 CDP Chrome，仅键盘交叉验证用 MCP | `STEP-5B` T-004 验证步骤如实写明两种隔离载体分工；`r2` 全部报告在独立 `M1-5B-r2/` 目录生成，不覆写 r1 报告 | `M1-5B-r1` 原 5 项 `SHA-256` 配对继续全部匹配，同时新增 r2 配对核验全部通过 |
| R-6：日期重复、元话语与草稿问号残留等笔误 | r1 字符串拼接与草稿说明残留 | 修正 `project-progress.md` 日期、删除 `design-spec` L330 元话语与 8.5 草稿问号、`itemsMax=200` 改 `'batchItems'` | 文稿扫描脚本断言上述 5B 笔误模式在活动文档中 0 命中 |

> **`M1-5B-r2` 首轮测试执行留痕（测试脚本修正记录，产品原型未因这两项改动）**：r2 首轮全量测试报告原样保留于 [t004-state-matrix-first-run.json](../test/evidence/M1/M1-5B-r2/t004-state-matrix-first-run.json)（223/227）与第二轮 [t004-state-matrix-second-run.json](../test/evidence/M1/M1-5B-r2/t004-state-matrix-second-run.json)（227/228），失败根因经独立探针定位为**测试脚本断言迁移遗漏**：① r2 已把非契约的原型辅助按钮（图片失败摘要里的「查看失败明细」`open-failures`、「重试失败项」`retry-failures`）按契约三分法正确归入 `button[data-ui-action]`，但测试脚本第 8 行状态检查仍在查找旧的 `button[data-action="open-failures"]`；② 新断言在纯 HTTP 错误现场断言 `#notice-stack [data-action]` 非空数 > 0（该场景按契约 `data-action` 本就应为 0 个，正确断言应为「所有存在的 `data-action` 值都属于 4 个质量动作值」，并另在含 `QualityWarning` 的场景断言其 `data-action` 正常存在）；③ 新增断言把 `allRecAttrVals` 的收集语句放在了随后切换到不含恢复按钮的 `login-wall-truncated` 场景之后执行，导致对空列表做长度断言。探针证实当时原型 DOM 属性值与按钮行为 100% 符合契约（`acts` 仅含 4 个合法质量值、`recs` 全部为 `switch-to-file`/`reselect-file` 等合法 11 键值）；仅修正测试脚本的选择器与收集顺序后，第三次运行即 **12/12 状态、228/228 布尔断言、12 项原生 CDP 键盘断言、console 0 error/0 warning/0 异常**全部通过。

**以下为 `M1-5B-r1` 首跑历史留痕（原报告保留于 `M1-5B-r1/` 未改动）**：

按任务验收规则保留 r1 首次失败原始报告 [t004-state-matrix-first-run.json](../test/evidence/M1/M1-5B-r1/t004-state-matrix-first-run.json) 与首次截图预算检查 [viewport-overflow-first-run.json](../test/evidence/M1/M1-5B-r1/viewport-overflow-first-run.json)，r1 首跑失败与修复对应如下（r1 当时已复跑通过；其中最后一行的 r1 版式方案已在 r2 再次按 PRD 纠正）：

| 首跑现象 | 根因定位 | 修复动作（原型或测试） | 修复后复测 |
|---|---|---|---|
| 原生 Esc 关闭纯文本弹窗后 `pendingPlainText` 未清空 | `closeModals` 只隐藏弹窗未清 `session.pendingPlainText`（原型状态清理缺陷） | 原型 `closeModals` 补充清 `pendingPlainText = null`，与「取消」按钮行为一致 | 原生 CDP 键盘与 MCP `press_key` Esc 均断言通过 |
| 非点选状态下调用 `exitPointSelect` 残留草稿 | `exitPointSelect` 首行 `if (!pointSelectActive) return` 跳过草稿与弹窗清理 | 改为先幂等执行 `cleanups`、清 `pendingPointDraft` 并关闭 point 草稿弹窗，仅在 `wasActive` 时恢复 `onlyInScope` 与重绘 | `exitPointSelectClearsPendingDraftModalAndListeners` 通过 |
| 预览未预置 `data-uid` 的节点锁定时 `includeTargetUid` 退化为固定 `'1001'` | `SIM_BODY` 仅部分节点带 `data-uid`，原代码兜底写死 `'1001'` | `buildLeftHtml` 为未预置 `uid` 的预览元素分配唯一递增纯数字 `uid`，`includeTargetUid` 始终对应实际节点 | 锁定 `#sim-article` 为 `'1001'`，锁定段落等其他节点为各自唯一数字 uid，测试通过 |
| `includePickSetsLockAndNumericUid` 首跑未得到 `#sim-article`；4 个 `action` 分发测试首跑 false | 测试脚本问题（非产品缺陷）：`scrollIntoView({block:'center'})` 使高容器顶部落在视口外导致命中子 `<p>`；`[data-action]` 选择器选中了外层通知容器 `div` 而非内部按钮 | 测试改为 `block:'start'` 并夹紧在 iframe 可视区内取点；选择器明确用 `button[data-action="..."]` | 修正测试后真实点击通过，未放宽任何预期结果 |
| 多视口检查首跑 11 个 `#state=` 状态未切换 | 测试 runner 从 `index.html#a` 导航到 `index.html#b` 属同文档 hash 跳转不重载页面 | 每次导航前先跳 `about:blank` 强制完整文档加载 | 12 个 `#state=` hash 直达均正确激活 |
| 图片本地态工具条在 1440 折行为 149px（及 3 警告下左栏 iframe 压至 38px） | ① `#dl-status-pill` 与 `导出离线包 .zip` 文本使本地态工具条自然宽度超 1366px 单行预算；② 3 条全尺寸警告堆叠挤压主工作区高度 | **r1 阶段应对**：当时采用浮动下载胶囊 + `导出 .zip` 文案保持全 84px，多警告紧凑汇总。**r2 复核纠正**：复核指出「本地态也必须 84px」是自加约束，而 r1 浮动胶囊偏离了 PRD P0-9「图片模式控件旁」位置且新加了非抽屉/弹窗阴影。故 `M1-5B-r2` **撤销浮动下载胶囊与 `导出 .zip` 简写**，恢复控件旁内联无阴影胶囊与 `导出离线包 .zip` 原文，明确 1440 本地态允许自然两行（约 149px）并守住零横向溢出与 iframe ≥60px；**保留**「≥2 条警告紧凑汇总 + 去重合并」方案（直接落实 PRD P0-8 琥珀警告汇总展开且解决多警告压扁预览问题） | `M1-5B-r2` 实测：在线态工具条 84px、本地态内联胶囊两行下零溢出且左栏 iframe 高度充足 ≥60px；5A 76/76 回归保持通过 |

## 8. 前端模型归属、`PrefsSchema` 白黑名单与沙箱/点选/编辑器接口冻结（T-006）

> 本章为 5C 前端类型定义（`T-008` `models.ts`/`PrefsSchema`）、状态切片（`T-018` `SessionState`/`prefs.ts`）、预览与点选模块（`T-025`～`T-033` 等）提供**唯一字段与接口冻结依据**。所有跨层字段名、类型与枚举严格对齐 [api-contract.md](../tech/api-contract.md) 数据字典与第 6 节、已验收 [tech-arch.md](../tech/tech-arch.md) 7.1～7.3 与 8.1～8.3，以及 [dev-info.md](../info/dev/dev-info.md) 已批准依赖版本。本章已随 `M1-5B-r2` 于 2026-12-25 经用户验收通过正式生效（`M1-5B-r1` 已被取代备查）。

### 8.1 核心模型字段集合与 `SessionState` 归属冻结

#### 8.1.1 五个核心实体精确字段表（与数据字典零对称差）

下表每一行对应一个且仅一个字段（脚本按第一列实体名提取第二列字段名求集合对称差）：

| 实体 | 字段 | 类型与约束 | 归属与不变量说明 |
|---|---|---|---|
| `ConversionResult` | `rawBodyMarkdown` | `string`（LF 换行） | 当前 `ConversionSettings` 经 Step 0–8 与 Turndown 直接生成的正文，不含出处块、不含图片本地路径改写 |
| `ConversionResult` | `metadataBlock` | `string` | 按 `metadataStyle` 与 `sourceMeta` 生成的文首出处块；`metadataStyle='none'` 时为 `""` |
| `ConversionResult` | `metadataLength` | `number` 整数 | `0` 至 `markdown.length`；文首出处块占据区间 `[0, metadataLength)`，切换 `metadataStyle` 只替换该区间 |
| `ConversionResult` | `markdown` | `string`（UTF-8 / LF） | 当前生效 Markdown（含出处块、图片 token 映射与用户手动修改）；右栏源码直接编辑此字段 |
| `ConversionResult` | `isDirty` | `boolean` | 手改保护唯一字段名（禁止另起别名）；手改置 `true`，重置为转换结果、确认覆盖重转或加载新输入置 `false`；仅切 `metadataStyle` 保持不变 |
| `ConversionResult` | `metrics` | `FunnelMetrics` | 三段式漏斗与耗时统计对象（见 `FunnelMetrics` 6 字段与 `StructureCounts` 五键说明） |
| `ConversionResult` | `removedRegions` | `RemovedRegion[]` | 去噪/裁剪/手动排除移除区域列表，仅存内存，不写进 HTML 或导出文件（默认 `[]`） |
| `ConversionResult` | `sourceMeta` | `SourceMeta` | 文首出处元数据（`title`、`source`、`author`、`published`、`created` 5 键；只填真实提取值，缺失为 `null` 不编造） |
| `ConversionResult` | `warnings` | `QualityWarning[]` | 流水线与质量启发式警告列表（默认 `[]`）；**注意 `tech-arch.md` 8.1 mermaid 漏画了此第 9 字段，以数据字典与本表 9 字段为准** |
| `ImageAsset` | `imageId` | `string`（会话内唯一） | 当前文档内图片资产唯一 ID，同时作为 API-4 请求项的 `clientKey` |
| `ImageAsset` | `originalUrl` | `string` | 原始在线图片 http(s) URL；不可还原的内嵌图填 `""`（用于导出回退与在线链接引用） |
| `ImageAsset` | `sourceRef` | `ImageSourceRef` | 定位引用对象 `{ type, key }`（键名 **`key`**，冻结见 8.2；不是 `ref`） |
| `ImageAsset` | `localPath` | `string` 或 `null` | Markdown 引用的本地相对路径 `images/<fileName>`；**仅当 `status='ready'` 时非空，其余状态一律 `null`** |
| `ImageAsset` | `status` | `string` 枚举 | 生命周期 `'pending'` → `'downloading'` → `'ready'` 或 `'failed'`（重试 `failed → downloading`）；前端本地状态可有 `pending`/`downloading`，后端 HTTP 响应终态仅 `ready`/`failed` |
| `ImageAsset` | `mimeType` | `string` 或 `null` | 服务端魔数确认的安全 MIME；`ready` 非空，其他状态为 `null` |
| `ImageAsset` | `ext` | `string` 或 `null` | 真实扩展名不带点（`jpg`/`png`/`gif`/`webp`/`bmp`/`avif`/`ico`/`svg`）；`ready` 非空，其他为 `null` |
| `ImageAsset` | `byteSize` | `number` 整数 | 已落盘字节数 `0` 至 `10485760`（非 `ready` 为 `0`），默认 `0` |
| `ImageAsset` | `resourceId` | `string` 或 `null` | 受控临时资源 32 hex ID；`ready` 非空，其他为 `null` |
| `ImageAsset` | `previewUrl` | `string` 或 `null` | 预览映射用受控相对 URL `/api/v1/resources/<resourceId>`；`ready` 非空，其他为 `null` |
| `ImageAsset` | `errorCode` | `string` 或 `null` | 失败原因码（API-4 单项 `error.code` 封闭集合内值）；`failed` 非空，否则 `null` |
| `ImageAsset` | `errorMessage` | `string` 或 `null` | 失败原因中文可读说明（映射见 `api-contract.md` 6.3）；`failed` 非空，否则 `null` |
| `RemovedRegion` | `uid` | `string` | **Step 0 预绑定的纯数字字符串 `uid`**（`'1'` 到 `'N'`，如 `'1001'`，绝不带字母前缀）；对应 `sourceDoc` 与预览 DOM 中 `data-w2m-uid` |
| `RemovedRegion` | `category` | `string` 9 枚举之一 | 严格为 `manual`、`manual-css`、`outside-lock`、`scope`、`hidden`、`float`、`feature`、`link-density`、`structure` 之一（三色与角标语义见 3.2） |
| `RemovedRegion` | `reasonLabel` | `string` 非空 | 浅灰/红色标记点击弹出的原因与找回建议中文短文案 |
| `RemovedRegion` | `excludeSelector` | `string` 或 `null` | `category='manual'` 时为 `pickedExcludeStack` 中对应选择器（供红标移除对应项）；`category='manual-css'` 时为手输 CSS 选择器（仅展示定位，点击不改配置）；非排除规则导致为 `null` |
| `FunnelMetrics` | `original` | `StructureCounts` | 原始输入段（完整 `sourceDoc`）五项结构计数 |
| `FunnelMetrics` | `source` | `StructureCounts` | 转换源段（送入 Turndown 的同一 DOM）五项结构计数 |
| `FunnelMetrics` | `markdown` | `StructureCounts` | 最终 Markdown 段计数（剥离文首 Frontmatter/出处块后解析正文得到；`headings` 不计 Frontmatter `title`） |
| `FunnelMetrics` | `pipelineMs` | `number` | Step 0–8 预处理耗时（毫秒，`>=0`） |
| `FunnelMetrics` | `turndownMs` | `number` | Turndown 纯转换耗时（毫秒，`>=0`） |
| `FunnelMetrics` | `totalMs` | `number` | 本次端到端本地转换总耗时（`pipelineMs` + Turndown + 统计等本地耗时，`>=0`；**不含网络抓取与图片下载**） |
| `ImageItemResult` | `clientKey` | `string` | 与请求项 `clientKey` 完全相等（前端同时按数组位置与 `clientKey` 双核对） |
| `ImageItemResult` | `status` | `string` 二值枚举 | 仅 `'ready'` 或 `'failed'`（后端绝不返回 `pending`/`downloading`/`skipped`） |
| `ImageItemResult` | `fileName` | `string` 或 `null` | `ready` 为 ASCII 纯文件名（如 `img-001-a1b2c3d4.png`），`failed` 为 `null` |
| `ImageItemResult` | `relativePath` | `string` 或 `null` | `ready` 为 `images/<fileName>`，`failed` 为 `null` |
| `ImageItemResult` | `mimeType` | `string` 或 `null` | `ready` 为真实图片 MIME，`failed` 为 `null` |
| `ImageItemResult` | `ext` | `string` 或 `null` | `ready` 为扩展名（不带点），`failed` 为 `null` |
| `ImageItemResult` | `byteSize` | `number` 整数 | `ready` 为 `1..10485760`；`failed` 为 `0`（键必填非 `null`） |
| `ImageItemResult` | `resourceId` | `string` 或 `null` | `ready` 为 32 hex，`failed` 为 `null` |
| `ImageItemResult` | `previewUrl` | `string` 或 `null` | `ready` 为 `/api/v1/resources/<resourceId>`，`failed` 为 `null` |
| `ImageItemResult` | `fromCache` | `boolean` | 是否复用本地缓存字节（未发外网下载）而非网络重下；键必填布尔值（默认语义 `false`） |
| `ImageItemResult` | `error` | `object` 或 `null` | `failed` 为 `{ code: string, message: string, details: Record<string, unknown> }`；`ready` 固定为 `null` |

- **`StructureCounts` 五键补充说明**（`FunnelMetrics` 的 `original`/`source`/`markdown` 的类型，不计入 `FunnelMetrics` 自身 6 字段集合）：`StructureCounts` 恰含 `images`、`tables`、`codeBlocks`、`headings`、`textChars` 五个非负整数（`>=0`）字段；`textChars` 为去除全部空白字符后的有效字符数。`metrics` 与 `markdown` 字段变更同步：`FunnelMetrics.markdown` 统计基于当前生效 `markdown`（剥离出处区间后）计算，手改后同步刷新对应计数。
- **`ImageItemResult` 与 `ImageAsset` 边界区分**：`ImageItemResult` 是 API-4 单次批次 HTTP 200 响应中的接口 DTO（11 字段，由 `api-contract.md` 数据字典权威定义），不可直接替换整个 `ImageAsset` 数组；`core/images.mergeImageResults` 按 `clientKey` 找到对应 `ImageAsset` 后**仅合并允许映射的字段**（`status`、`localPath`、`mimeType`、`ext`、`byteSize`、`resourceId`、`previewUrl`、`errorCode`、`errorMessage`），保留原 `imageId`、`originalUrl` 与 `sourceRef` 不丢失。

#### 8.1.2 `SessionState` 顶层字段归属表（`manualBackup` 在顶层，不在 `result` 内）

| SessionState 顶层字段 | 类型（TS 记法） | 持久化边界 | 职责与生命周期说明 |
|---|---|---|---|
| `source` | `SourceDocument`（可 `null`） | 仅内存，不持久化 | 当前唯一来源文档（11 字段，见数据字典），新输入加载成功整体替换并生成新 `documentId`；初始为 `null` |
| `settings` | `ConversionSettings` | **仅其中 24 个全局转换键入白名单持久化**；4 个选择器键仅内存 | 28 字段 = 24 个持久转换键（见 8.3）+ 4 个会话文档级字段 `includeSelector`、`includeTargetUid`、`pickedExcludeStack`、`customCssSelectors`；4 个会话键换文档全清、`全部重置` 只清前三个 |
| `result` | `ConversionResult \| null` | 仅内存，不持久化 | 当前唯一转换结果（严格 9 字段，**不含 `manualBackup`**）；未加载文档时为 `null`；手改标记读 `result.isDirty` |
| `imageAssets` | `ImageAsset[]` | 仅内存，不持久化 | 当前文档图片资产列表；`data:` 大字符串本体不放在数组元素内而放内存旁表 `dataUriStore`（见 8.2） |
| `imageMode` | `'online'` 或 `'local'`（TS `'online' \| 'local'`） | **黑名单，不持久化**（每次打开默认 `'online'`） | 会话当前图片处理模式；归属 `SessionState` 顶层，与 `ConversionSettings` 解耦（`ConversionSettings` 数据字典不含 `imageMode`），与单次导出记录 `ExportArtifact.imageMode` 区分 |
| `ui` | `UiViewState` 对象 | 仅 `splitRatio`、`leftView`、`rightView`、`onlyInScope` 4 个白名单键可持久化 | 建议子字段：`splitRatio`（0.2–0.8 默认 0.5）、`leftView`（`'preview'`/`'source'` 默认 `'preview'`）、`rightView`（`'markdown'`/`'preview'` 默认 `'markdown'`）、`onlyInScope`（默认 `true`）、`markRemoved`（默认 `true`，仅会话）、`syncScroll`（默认 `false`，仅会话）、`inputTab`（默认 `'url'`，仅会话）、`drawerOpen`（默认 `false`，仅会话）、`activeModal`（默认 `null`，仅会话）；左栏 `leftView` 与白名单同步 |
| `pointSelect` | `PointSelectState` 对象 | 全部仅会话内存，不持久化 | 子字段：`active: boolean`、`subMode: 'include' \| 'exclude'`（开启默认 `'include'`）、`hoverCandidate: Element \| null`（DOM 引用绝不可入 JSON 存储）、`historyStack: Element[]`、`savedOnlyInScope: boolean`（即进入点选前保存的原值，对应 `tech-arch` 7.1 散文 `savedOnlyInScopeBeforePick`）、`pendingPointDraft: { includeSelector: string, includeTargetUid: string \| null, pickedExcludeStack: string[] } \| null`（统一字段名，见 8.1.3） |
| `load` | `LoadState` 对象 | 仅内存 | 子字段：`isLoading`（URL 抓取或文件解析进行中）、`error: ApiErrorShape \| null`（见 `api-contract.md` 6.2 `requestId: string \| null`）、`requestSeq: number`、`computeSeq: number`、`batchSeq: number`、`healthCheckAt: number \| null`、`backendOnline: boolean`（运行时状态，不入 `localStorage`） |
| `manualBackup` | `string \| null`（TS 代码中写 `manualBackup: string \| null`） | 仅内存，不持久化 | **归属 `SessionState` 顶层**（与 `source`/`result` 平级，严禁移入 `ConversionResult`）：重转覆盖前把旧 `result.markdown` 全文保存到此处；新输入加载成功、清空文档时重置为 `null`；用户可从提示条「查看/恢复本次手改副本」读取或恢复（恢复回编辑器时仍走 reducer 同步 `isDirty`）。原型中的 `session.manualBackupText` 在 5C 正式代码里即对应此顶层 `manualBackup` |

#### 8.1.3 `ConversionSettings` 拆分、`pendingPointDraft` 命名与属性名统一

- **`ConversionSettings` 28 字段二分法**：24 个持久全局转换键（`contentMode`、`preset`、`metadataStyle` + 8 个 Turndown 参数 + 3 个 GFM 开关 + 10 个正确性/内容/去噪开关）与 4 个文档会话键（`includeSelector`、`includeTargetUid`、`pickedExcludeStack`、`customCssSelectors`）同处一个 TS `ConversionSettings` 接口便于纯函数 `convertSourceDocument(source, settings)` 读取，但在**写入存储层**严格按 8.3 `PrefsSchema` 挑选，4 个会话键永不落盘。另注意 `imageMode` 与 `allowPrivate` **不在数据字典 `ConversionSettings` 28 字段内**（原型演示为方便曾把 `imageMode` 放 `state` 顶层，正式 reducer 按 `SessionState.imageMode` 顶层与 `PrefsSchema` 黑名单处理；若 5C 想在运行时类型上合并读取，也必须放在非持久 `RuntimeSettingsView` 类型而非写入 `ConversionSettings` schema）。
- **点选暂存快照命名统一**：正式字段名冻结为 `pendingPointDraft`（`SessionState.pointSelect.pendingPointDraft`），类型精确为 `{ includeSelector: string; includeTargetUid: string | null; pickedExcludeStack: string[] } | null`。`tech-arch.md` 7.3 第 5 点散文出现的 `pendingPointCommit` 仅为同义别名，5C 代码中**禁止再声明 `pendingPointCommit` 变量或字段**（函数名 `requestPointCommit` 保留不变）。
- **预览 DOM 的 `uid` 属性名统一**：正式流水线 Step 0 与预览 DOM 统一使用属性 **`data-w2m-uid`**（读取代码 `el.getAttribute('data-w2m-uid')`，单一常量 `export const UID_ATTR = 'data-w2m-uid'`，值为纯数字字符串）。5B 原型 `SIM_BODY`/`buildLeftHtml` 沿用了 5A 演示用的 `data-uid` 简写属性，5C 正式实现时一律以 `UID_ATTR = 'data-w2m-uid'` 为准（导出 HTML/Markdown 前 Step 7/导出器已清除所有 `data-w2m-uid` 属性，不进入交付文件）。

### 8.2 `ImageSourceRef` 与 `dataUriStore` 内存旁表冻结

```ts
export type ImageSourceType = 'url' | 'data' | 'resource';

export interface ImageSourceRef {
  type: ImageSourceType;
  key: string; // 属性键名固定为 key（禁止 ref）
  // type === 'url'      → key 为规范化后的 http(s) 原始图片 URL（与 originalUrl 一致，便于索引去重）
  // type === 'data'     → key 为前端内存旁表 dataUriStore 的索引键（如 imageId），不存大段 Base64 本体
  // type === 'resource' → key 为已登记的 32 位 hex resourceId
}

export interface RuntimeImageSideTables {
  // 仅存活于 reducer/控制器内存，绝不 JSON.stringify 进 localStorage/IndexedDB
  dataUriStore: Map<string, string>; // key（对应 ImageSourceRef.key）→ 完整 "data:image/<subtype>;base64,..." 字符串
}
```

- **旁表生命周期**：`dataUriStore` 中的条目在新文档加载（`SourceDocument.documentId` 变化）或图片候选集合重建时清理旧 `documentId` 归属的键（建议 `Map` 键用 `${documentId}:${imageId}` 或在 `ImageSourceRef.key` 直接存该复合键字符串，避免跨文档键冲突）；导出 `data:` 图片走 API-4 `sourceType='data'` 时从 `dataUriStore.get(asset.sourceRef.key)` 取回完整字符串赋给 `ImageDownloadItem.dataUri`（映射细则见 `api-contract.md` 6.6 第 5 条）。
- **容量与不变量**：旁表字符串单项解码后 ≤10MB（编码后 `dataUri` 长度 ≤14,000,000 字符），超限项在提取 `ImageAsset` 阶段就不进旁表而按失败/在线提示处理；`ImageAsset.sourceRef` 对象本身只有 `type` 与 `key` 两个键（`z.object({ type: z.enum(['url', 'data', 'resource']), key: z.string().min(1) }).strict()` 内部模型校验可用 `.strict()`，因为它不是 HTTP 响应 schema）。

### 8.3 `PrefsSchema` 精确白名单（28 键）、黑名单与读写防护流程

- **唯一存储键名**：`web2md:prefs:v1`（字符串常量 `PREFS_STORAGE_KEY = 'web2md:prefs:v1'`；未来破坏性结构升级改为 `v2` 并忽略旧 `v1` 键）。
- **白名单精确 28 键**（24 个全局转换键 + 4 个界面偏好键；与 `tech-arch.md` 8.3 集合完全一致，脚本对称差为 0）：

| 白名单键 | 类型 | zod 校验规则 | 默认值 |
|---|---|---|---|
| `preset` | `string` 枚举 | `z.enum(['default-gfm', 'concise', 'custom'])` | `'default-gfm'` |
| `contentMode` | `string` 枚举 | `z.enum(['smart', 'denoised-full', 'raw-full'])` | `'smart'` |
| `metadataStyle` | `string` 枚举 | `z.enum(['frontmatter', 'quote', 'none'])` | `'frontmatter'` |
| `headingStyle` | `string` 枚举 | `z.enum(['atx', 'setext'])` | `'atx'` |
| `bulletListMarker` | `string` 枚举 | `z.enum(['-', '*', '+'])`（显式默认 `-`） | `'-'` |
| `codeBlockStyle` | `string` 枚举 | `z.enum(['fenced', 'indented'])` | `'fenced'` |
| `emDelimiter` | `string` 枚举 | `z.enum(['_', '*'])` | `'_'` |
| `strongDelimiter` | `string` 枚举 | `z.enum(['**', '__'])` | `'**'` |
| `linkStyle` | `string` 枚举 | `z.enum(['inlined', 'referenced'])` | `'inlined'` |
| `linkReferenceStyle` | `string` 枚举 | `z.enum(['full', 'collapsed', 'shortcut'])` | `'full'` |
| `hr` | `string` | `z.string().min(1).max(32)`（常用 `'---'`、`'***'`、`'___'`） | `'---'` |
| `tables` | `boolean` | `z.boolean()` | `true` |
| `strikethrough` | `boolean` | `z.boolean()` | `true` |
| `taskListItems` | `boolean` | `z.boolean()` | `true` |
| `keepImages` | `boolean` | `z.boolean()` | `true` |
| `removeEmptyLinks` | `boolean` | `z.boolean()` | `true` |
| `keepMathLatex` | `boolean` | `z.boolean()` | `true` |
| `smartCodeBlock` | `boolean` | `z.boolean()` | `true` |
| `tableSafety` | `boolean` | `z.boolean()` | `true` |
| `stripZeroWidth` | `boolean` | `z.boolean()` | `true` |
| `keepAllTabs` | `boolean` | `z.boolean()` | `false` |
| `keepMediaPlaceholders` | `boolean` | `z.boolean()` | `true` |
| `denoiseHiddenFloat` | `boolean` | `z.boolean()` | `true` |
| `denoiseFeatureDensity` | `boolean` | `z.boolean()` | `true` |
| `splitRatio` | `number` | `z.number().min(0.2).max(0.8)` | `0.5` |
| `leftView` | `string` 枚举 | `z.enum(['preview', 'source'])` | `'preview'` |
| `rightView` | `string` 枚举 | `z.enum(['markdown', 'preview'])`（右栏渲染预览持久值为 `'preview'`） | `'markdown'` |
| `onlyInScope` | `boolean` | `z.boolean()` | `true` |

```ts
// 5C state/prefs.ts 直接落地的精确 schema（注意 .strict() 用于本地偏好而非 HTTP 响应）
export const PrefsSchema = z.object({
  preset: z.enum(['default-gfm', 'concise', 'custom']),
  contentMode: z.enum(['smart', 'denoised-full', 'raw-full']),
  metadataStyle: z.enum(['frontmatter', 'quote', 'none']),
  headingStyle: z.enum(['atx', 'setext']),
  bulletListMarker: z.enum(['-', '*', '+']),
  codeBlockStyle: z.enum(['fenced', 'indented']),
  emDelimiter: z.enum(['_', '*']),
  strongDelimiter: z.enum(['**', '__']),
  linkStyle: z.enum(['inlined', 'referenced']),
  linkReferenceStyle: z.enum(['full', 'collapsed', 'shortcut']),
  hr: z.string().min(1).max(32),
  tables: z.boolean(),
  strikethrough: z.boolean(),
  taskListItems: z.boolean(),
  keepImages: z.boolean(),
  removeEmptyLinks: z.boolean(),
  keepMathLatex: z.boolean(),
  smartCodeBlock: z.boolean(),
  tableSafety: z.boolean(),
  stripZeroWidth: z.boolean(),
  keepAllTabs: z.boolean(),
  keepMediaPlaceholders: z.boolean(),
  denoiseHiddenFloat: z.boolean(),
  denoiseFeatureDensity: z.boolean(),
  splitRatio: z.number().min(0.2).max(0.8),
  leftView: z.enum(['preview', 'source']),
  rightView: z.enum(['markdown', 'preview']),
  onlyInScope: z.boolean(),
}).strict(); // 共 28 个键，strict 拒绝一切额外键与黑名单键

export type Prefs = z.infer<typeof PrefsSchema>;
```

- **`rightView` 契约值与原型 DOM 属性值映射**：`PrefsSchema` 与正式 `SessionState.ui.rightView` 严格使用 `'markdown'`（Markdown 源码）或 `'preview'`（渲染预览）。5B 原型为兼容 5A 测试保留了 `state.rightView = 'markdown' | 'render'` 及按钮 `data-right-view="render"`；5C 在视图层若保留 DOM 测试选择器 `data-right-view="render"`，通过纯映射函数 `rightViewToDomAttr(v: Prefs['rightView']): string`（`'markdown' → 'markdown'`，`'preview' → 'render'`）与 `domAttrToRightView(a: string): Prefs['rightView']` 双向转换，**存储与 state 内永远只写 `'markdown'`/`'preview'`**。
- **黑名单表（永不写入 `localStorage`）**：

| 黑名单键或状态标识 | 禁止持久化原因与处理 |
|---|---|
| `allowPrivate` | 内网/环回访问单次授权标志，刷新后必须回到 `false`（安全硬边界，H/2.2 契约）；不存表单持久态 |
| `imageMode` | 图片处理模式每次打开默认 `'online'`（避免刷新后静默写本地路径语义），仅会话内存 |
| `includeSelector` | 点选正文锁定选择器仅对当前文档有效（H-13），换页/刷新清空 |
| `includeTargetUid` | 与特定文档 `uid` 绑定的定位键，跨文档无意义，仅内存且换文档清空 |
| `pickedExcludeStack` | 点选排除栈仅当前文档会话有效，刷新清空 |
| `customCssSelectors` | 用户手输忽略规则按 H-13 仅当前文档会话有效（新文档清空），不入全局偏好 |
| `markRemoved` | 三色覆盖开关属于临时视图状态（默认 `true`），不入 `localStorage`（`onlyInScope` 在白名单内，`markRemoved` 不在） |
| `syncScroll` | 同步滚动开关默认关闭，不入持久白名单 |
| `drawerOpen` | 抽屉开关等瞬时界面状态不入白名单 |
| `activeModal` | 当前打开的弹窗标识属瞬时状态，不入白名单 |
| `inputTab` | 当前输入 Tab 不入 8.3 白名单（每次打开默认 `url`） |
| `pointSelectActive` | 点选激活态、`hoverCandidate` DOM 引用、`historyStack` DOM 引用均不可序列化且必须默认复位 |

- **非键类别黑名单（同样严禁写入 `web2md:prefs:v1`）**：任何网页原始 HTML、`SourceDocument.html`、Markdown 正文（`markdown`/`rawBodyMarkdown`/`manualBackup`）、URL 输入历史或来源链接记录、页面标题历史、`sourceMeta`/`removedRegions`/`warnings` 对象、`dataUriStore` 旁表内容或 `ImageAsset` 列表、`ErrorBody`/`ApiError` 详情。此外组件内部 UI 临时态（鼠标 hover 位置、拖拽中临时 `left`/`top` 像素值、toast 计时器句柄）均不持久化。
- **`loadPrefs` 流程（文字流程图 + 签名）**：
  1. 初始化常量 `DEFAULT_PREFS: Prefs`（上表 28 个默认值对象，`Object.freeze` 保护）与模块级内存标志 `let resetToastShownThisSession = false`（只在内存，不写 `sessionStorage`）。
  2. `try { raw = storage.getItem('web2md:prefs:v1'); } catch (e) { return { prefs: DEFAULT_PREFS, resetNotice: false, storageAvailable: false }; }`（隐私模式抛 `SecurityError` 时直接回退内存默认值，不白屏也不乱删键）。
  3. 若 `raw === null`（首次访问）：返回 `{ prefs: DEFAULT_PREFS, resetNotice: false }`。
  4. `try { parsed = JSON.parse(raw); } catch (e) { parsed = INVALID_JSON; }`：JSON 损坏直接进入第 5 步失败分支。
  5. 若 JSON 可解析则执行 `const r = PrefsSchema.safeParse(parsed);`：若 `r.success === false`（含损坏 JSON、非法枚举/类型、数值越界或 `.strict()` 检出的多余/黑名单键）：执行 `try { storage.removeItem('web2md:prefs:v1'); } catch (e) {}` 删除坏键，返回 `{ prefs: DEFAULT_PREFS, resetNotice: !resetToastShownThisSession }`；调用方（`App` 挂载 effect）看到 `resetNotice === true` 时弹出**一次性轻提示**（Toast）精确文案「本地参数偏好已重置为默认」并把 `resetToastShownThisSession = true`，页面正常渲染不白屏。
  6. 若 `r.success === true`：返回 `{ prefs: r.data, resetNotice: false }`（`r.data` 已经是 `.strict()` 精确 28 键新对象，直接替换对应偏好字段）。
- **`savePrefs` 流程（显式逐键挑选 28 键，严禁 spread）**：
  1. 签名 `savePrefs(input: { settings: ConversionSettings; ui: UiViewState }, storage?: StorageLike): void`（`input` 同时传入转换设置与界面状态，因为白名单含 24 转换键 + 4 UI 键）。
  2. **显式逐键构造新对象** `const candidate: Prefs = { preset: input.settings.preset, contentMode: input.settings.contentMode, /* …24 个转换键逐一显式列出… */ denoiseFeatureDensity: input.settings.denoiseFeatureDensity, splitRatio: input.ui.splitRatio, leftView: input.ui.leftView, rightView: input.ui.rightView, onlyInScope: input.ui.onlyInScope };` —— **严禁写 `{ ...input.settings }` 或 `{ ...settings, ... }` 全量展开**（从代码结构上保证未来新增会话字段永远不会被误存）；测试代码通过静态检索与运行时写入 mock `Storage` 断言 `Object.keys(JSON.parse(writtenValue)).sort()` 精确等于 28 白名单键且不含任何黑名单键。
  3. 写入前用 `PrefsSchema.parse(candidate)` 自检一次（开发期捕获非法状态）。
  4. `try { storage.setItem('web2md:prefs:v1', JSON.stringify(candidate)); } catch (e) { /* 捕获 QuotaExceededError、SecurityError 及任意存储异常：静默降级，仅本次会话内存有效，不弹错误提示影响转换 */ }`。
  5. 触发时机：参数抽屉实时应用后（300ms 防抖尾随写一次）、切换三档/出处/左右视图/`onlyInScope` 后（200ms 防抖）、分隔条拖拽结束（`pointerup`）后；页面卸载前不做同步阻塞写依赖。

### 8.4 `resolvePreviewSandbox` 签名与 8 组合完整真值表

```ts
export interface PreviewSandboxInput {
  pointSelectActive: boolean;
  onlyInScope: boolean;
  markRemoved: boolean;
}
export type PreviewSandboxValue = '' | 'allow-same-origin';

export function resolvePreviewSandbox(opts: PreviewSandboxInput): PreviewSandboxValue {
  // 唯一计算式：点选开启，或非点选但展示完整原网页且开启去噪标记 → 需要父页面读 DOM
  const needReadableDom = opts.pointSelectActive || (!opts.onlyInScope && opts.markRemoved);
  const value: PreviewSandboxValue = needReadableDom ? 'allow-same-origin' : '';
  // 安全不变量（单元测试同步断言）：返回值只能是 '' 或 'allow-same-origin' 二者之一；
  // 永不包含脚本执行权限令牌，也永不在字符串中拼接第二个权限令牌。
  if (value !== '' && value !== 'allow-same-origin') throw new Error('invalid preview sandbox value');
  return value;
}
```

8 组合完整真值表（下表顺序固定，脚本逐行核对布尔与字符串）：

| 组合 | pointSelectActive | onlyInScope | markRemoved | sandbox 属性值 | React key 前缀 | srcdoc CSP meta | 父页面读 contentDocument |
|---|---|---|---|---|---|---|---|
| 1 | `false` | `true` | `true` | `''` | `sandbox-isolated-` | 有（`script-src 'none'; object-src 'none'`） | 否（`contentDocument` 为 `null`，代码禁止访问） |
| 2 | `false` | `true` | `false` | `''` | `sandbox-isolated-` | 有（`script-src 'none'; object-src 'none'`） | 否（`contentDocument` 为 `null`，代码禁止访问） |
| 3 | `false` | `false` | `true` | `'allow-same-origin'` | `sandbox-dom-` | 有（`script-src 'none'; object-src 'none'`） | 是（仅用于坐标与标记映射） |
| 4 | `false` | `false` | `false` | `''` | `sandbox-isolated-` | 有（`script-src 'none'; object-src 'none'`） | 否（`contentDocument` 为 `null`，代码禁止访问） |
| 5 | `true` | `true` | `true` | `'allow-same-origin'` | `sandbox-dom-` | 有（`script-src 'none'; object-src 'none'`） | 是（点选命中与标记映射） |
| 6 | `true` | `true` | `false` | `'allow-same-origin'` | `sandbox-dom-` | 有（`script-src 'none'; object-src 'none'`） | 是（点选命中；不画标记框） |
| 7 | `true` | `false` | `true` | `'allow-same-origin'` | `sandbox-dom-` | 有（`script-src 'none'; object-src 'none'`） | 是（点选命中与标记映射） |
| 8 | `true` | `false` | `false` | `'allow-same-origin'` | `sandbox-dom-` | 有（`script-src 'none'; object-src 'none'`） | 是（点选命中；不画标记框） |

- **读取规则总结**：点选开启（`pointSelectActive=true`，无论 `onlyInScope`/`markRemoved` 原值）→ `'allow-same-origin'`；非点选且 `onlyInScope=true`（无论 `markRemoved` 值）→ `''`；非点选且 `onlyInScope=false` 且 `markRemoved=true` → `'allow-same-origin'`；非点选且 `onlyInScope=false` 且 `markRemoved=false` → `''`。
- **React `key` 与销毁重建契约**：
  - `key` 计算：`const keyPrefix = sandbox === '' ? 'sandbox-isolated-' : 'sandbox-dom-';` 最严模式 `key = keyPrefix + documentId + '-' + srcHash`；可读模式 `key = keyPrefix + documentId + '-' + modeEpoch + '-' + srcHash`（`modeEpoch` 在进入与退出点选时各递增一次，确保退出点选即使回到同一 `srcdoc` 也强制干净重建一次 DOM，清掉任何预览内残余状态）。
  - **严禁原地修改 `sandbox` 属性**：当 `resolvePreviewSandbox` 结果在 `''` 与 `'allow-same-origin'` 间变化时，`key` 前缀不同使 React 卸载旧 `<iframe>` 并挂载全新节点（原型用 `replaceChild` 新 `iframe` 节点模拟）；同时保证旧 iframe 上挂载的父页面监听器已在卸载前执行 `cleanups` 移除。
  - **右栏渲染预览沙箱**：右栏渲染预览 `<iframe>` 的 `sandbox` 属性**永远固定为 `''`**（不经过 `resolvePreviewSandbox` 的可读分支），CSP `<meta>` 禁脚本与对象、经 DOMPurify 消毒。

### 8.5 `buildPreviewSrcdoc(sourceHtml, opts)` 固定执行顺序与防自导航契约

```ts
export interface PreviewSrcdocOptions {
  baseUrl: string;                       // 合法 http(s) 才插 <base>；空串或非 http(s) 不插
  resources?: EmbeddedResource[];        // 包内资源映射（API-3 返回；无则空数组）
  keepUids?: boolean;                    // 点选/标记预览保留 Step 0 的 data-w2m-uid（默认 true；纯隔离视图也可保留不影响安全）
}

export function buildPreviewSrcdoc(sourceHtml: string, opts: PreviewSrcdocOptions): string;
```

**固定 9 步执行顺序（严格不可颠倒，尤其 `<base>` 必须在 CSP 之后且资源替换与去 `href` 在序列化之前）**：

1. **DOM 解析**：用浏览器原生 `new DOMParser().parseFromString(sourceHtml, 'text/html')` 解析出独立 `Document`（不在主文档执行任何 HTML 插入）；若缺 `<html>`/`<head>`/`<body>` 浏览器已自动补齐。
2. **剔除脚本、元跳转与事件属性**：删除 `doc` 中所有 `<script>` 元素；删除所有 `meta[http-equiv]` 元素（**必须删掉原文档自带的 CSP meta 与 `meta refresh`**，否则攻击者可用提前声明的宽松 CSP 或 refresh 跳转干扰预览，或阻止我们的 `<base>` 生效——HTML 规范中 `<base>` 之前的 `http-equiv` 声明才会生效，故先删尽再放首位最稳）；遍历所有元素删除全部以 `on` 开头（不区分大小写）的事件属性、`srcdoc` 属性以及 `formaction`/`action` 属性（防表单提交跳转），并移除 `<form>` 标签或保留只读展示但去 `action`/`method`（保留 `<form>` 视觉但移除 `action` 且监听层 `submit` preventDefault，另建议在 `<form>` 上不设提交目标——统一删除 `action`/`formaction`）。
3. **`<head>` 第 1 位插入 CSP `<meta>`**：若 `doc.head` 不存在则创建并插入 `<html>` 最前；用 `doc.head.insertBefore(cspMeta, doc.head.firstChild)` 插入 `meta`（`http-equiv="Content-Security-Policy"`），`content` 固定为 `script-src 'none'; object-src 'none'`（严格沿用 `tech-arch` 7.1 已验收基线 CSP 字面值，**不擅自改动 CSP 字符串**；防表单自提交已由第 2 步去 `action`/`formaction` 与监听层 `submit` `preventDefault` 双保险承担。原型 `CSP_META` 额外含 `img-src data:` 仅服务于离线内联 SVG 模拟图预览，正式 5C 预览需加载同源 `previewUrl` 与在线原图，故正式实现采用架构基线 CSP 值）。`script-src 'none'` 确保即使存在漏网内联脚本块也绝不执行。
4. **第 2 位插入合法 `<base>`**：若 `opts.baseUrl` 非空、通过 `new URL(opts.baseUrl)` 解析成功且协议为 `http:`/`https:`、无 `username`/`password`，则把 `doc.head.querySelector('base')` 旧节点全部移除后，在 CSP meta 之后 `doc.head.insertBefore(baseEl, cspMeta.nextSibling)` 插入 `<base href="opts.baseUrl">`（使相对链接展示文本与资源解析相对正确基准）。若 `opts.baseUrl === ''` 或不合法则**不插入任何 `<base>`**（绝不用 `http://localhost:5173` 或 `127.0.0.1:18080` 兜底当外部基准）。
5. **包内资源替换为绝对受控 `previewUrl`**（仅改预览副本，不改 `sourceDoc.html`）：遍历 `opts.resources || []`，对 DOM 中 `img[src]`、`img[data-src]`、`source[src]`、`link[href]`、`video[poster]` 属性值与 `item.refs` 做精确匹配（同时尝试原始值、`URL` decode 后值与 `\` 归一为 `/` 的值；`srcset` 候选逐个按逗号拆分匹配），命中的图片 `src`（以及回填用 `data-src` 对应预览属性）替换为 `new URL(item.previewUrl, window.location.origin).href`（形如同源 `/api/v1/resources/<id>` 的绝对 URL，使其不受第 4 步 `<base>` 指向外部域影响而加载失败！）。**这就是为什么 `<base>` 在第 4 步、资源绝对化在第 5 步：替换后的绝对同源 URL 不受 `<base>` 干扰。**
6. **结构层去除 `<a>` 可导航属性（防 iframe 自导航核心）**：遍历 `doc` 中全部 `<a>` 元素：读取原 `href`（若存在）先 `setAttribute('data-preview-href', rawHref)` 并 `setAttribute('title', rawHref)`（悬停原生提示展示真实地址），随后逐一 `removeAttribute('href')`、`removeAttribute('target')`、`removeAttribute('ping')`、`removeAttribute('download')`（同时移除 `hreflang` 非必须可保留）。处理后 `<a>` 不再具备导航能力，无障碍树中不可聚焦激活，键盘 `Tab`+`Enter` 不会触发跳转。
7. **附加内联预览样式**：在 `<head>` 末尾追加 `<style data-w2m-preview-style="1">a[data-preview-href]{color:inherit;text-decoration:underline dotted;cursor:help;} img{max-width:100%;}</style>`（纯内联 CSS，零外部样式表请求；不改写被预览业务元素的内联 `style` 属性以免影响盒模型计算与三色覆盖框位置）。
8. **保留 `uid` 并做禁脚本自检**：若 `opts.keepUids !== false` 确保来自 Step 0 的 `data-w2m-uid` 属性原样保留（纯数字字符串，不在预览中重新随机编号）；自检 `doc.querySelectorAll('script').length === 0`、所有元素无 `on*` 属性，否则再次清除兜底。
9. **序列化返回**：返回 `'<!DOCTYPE html>' + doc.documentElement.outerHTML`（UTF-8 字符串，赋给 `<iframe>` 的 `srcdoc` 属性）。

- **为什么在结构层去 `href`（`tech-arch` I1 实证依据）**：`sandbox=''` 下浏览器隔离 opaque origin，父页面读取 `iframe.contentDocument` 恒为 `null`，无法挂载内部点击拦截监听；而禁脚本沙箱默认**仍允许 iframe 内链接点击自导航**（`load` 事件次数会从 1 变 2）。去掉 `href`/`target` 后链接变为不可激活纯文本，配合无脚本与 CSP meta 三层防线，实测隔离上下文 `Tab`+`Enter` 尝试后 `load` 次数恒为 1 且 `contentDocument` 恒为 `null`（`M1-3-r2` 已有实测证据）。
- **读取与通信边界**：父页面仅在 `sandbox === 'allow-same-origin'` 且 `iframe.contentDocument` 非空时读取节点矩形/`elementFromPoint`/`querySelector`；`sandbox === ''` 分支代码中**绝不出现访问 `iframe.contentDocument` 的子分支逻辑**（封装成 `if (sandbox !== 'allow-same-origin') return;` 守卫函数，Vitest/静态检查可直接断言）。

### 8.6 点选纯函数、`OverlayBox`/`PickerOverlay` 职责与 `cleanups` 监听清理契约

#### 8.6.1 三个公开纯函数 TS 签名（逐字对齐 `tech-arch.md` 模块边界表）

```ts
// web/src/components/picker/pickerLogic.ts（纯函数，不直接改 DOM 属性、不注入脚本、无副作用）
export function buildUniqueSelector(doc: Document, target: Element, boundary: Element): string;

export function adjustCandidate(
  current: Element,
  direction: "up" | "down",
  history: Element[],
  boundary: Element
): { next: Element; history: Element[] };

export function computeOverlayRects(doc: Document, uids: string[], iframeRect: DOMRect): OverlayBox[];

// 父覆盖层使用的矩形描述（父容器坐标系，单位 CSS px）
export interface OverlayBox {
  uid: string;          // 对应 data-w2m-uid 的纯数字字符串；无 uid 的悬停临时框可传 ''
  selectorKey: string;  // 关联键（如 RemovedRegion 对应选择器或 category，或悬停 'hover'）
  left: number;         // 相对父页面覆盖容器左上角的 x 坐标（已加 iframeRect.left 偏移）
  top: number;          // 相对父页面覆盖容器左上角的 y 坐标（已加 iframeRect.top 偏移）
  width: number;        // 目标节点宽（px）
  height: number;       // 目标节点高（px）
  visible: boolean;     // 是否有非空盒模型且与当前可视区域相交（false 时不绘制浮动 DOM）
}
```

- **`buildUniqueSelector` 规则冻结**：① 若 `target.id` 非空且 `doc.querySelectorAll('#' + CSS.escape(target.id)).length === 1` 直接返回 `'#' + CSS.escape(target.id)`；② 否则从 `target` 向上构造不超过 4 层短路径（层级片段优先 `tag.有效类1.有效类2`，有效类匹配 `^[a-zA-Z][\w-]{1,30}$` 且排除 `active`/`open`/`show`/`selected`/`hover` 等状态类与疑似哈希长随机串，父节点有唯一 `id` 则以 `#父id >` 锚定；无可用类且同标签兄弟多个时补 `:nth-of-type(k)`，`k` 为同 tag 兄弟 1-based 序号），**禁止退化为裸 `div`/`p` 全局选择器**；③ 防过宽预检：用 `boundary.querySelectorAll(sel)` 计算命中列表，仅当 `matches.length === 1 && matches[0] === target` 才返回，否则逐级向上拼接祖先路径或给末级补 `:nth-of-type` 收窄，直到严格命中唯一目标（兜底全路径 `:nth-of-type` 到 `boundary` 内也必唯一）。
- **`adjustCandidate` 纯函数规则**：不得原地 `push`/`pop` 调用方传入的 `history` 数组，返回新的 `{ next, history }`。`direction === 'up'`：若 `current` 已是 `BODY` 或等于 `boundary`（当 `boundary` 为 `body`）则保持 `next = current`、`history` 不变；否则把 `current` 追加进 `history` 新数组尾部，取 `current.parentElement`（跳过非 `boundary` 允许的 `<html>`，上限永远为 `boundary` 即 `body`，**绝不返回 `<html>`**）。`direction === 'down'`：若 `history.length > 0` 则弹出最后一个元素作为 `next` 并返回缩短 1 的新数组；栈空则 `next = current`、`history` 原样副本返回。键盘事件在事件目标位于 `INPUT`/`TEXTAREA`/`SELECT`/`[contenteditable="true"]` 或 CodeMirror 容器（`.cm-editor`）内时**不拦截方向键**（让编辑器正常移动光标）。
- **`computeOverlayRects` 规则**：按传入 `uids`（纯数字字符串数组，长度 >500 时只处理与当前可视区相交的索引或先按 DOM 位置过滤）用 `doc.querySelector('[data-w2m-uid="' + CSS.escape(uid) + '"]')` 定位元素，取 `r = el.getBoundingClientRect()`；若 `r.width <= 4 || r.height <= 4`（不可见或无盒模型，如 `display:none` 隐藏副本）则 `visible = false`（隐藏副本不占视觉位置，在图例与漏斗归因说明，不画错位浮动框）；否则 `left = r.left + iframeRect.left - hostRect.left`（若 `iframeRect` 已相对父覆盖容器坐标系则约定 `iframeRect` 传 iframe 相对覆盖容器的偏移矩形 `{ left, top }`，本节统一约定 **`iframeRect` 的 `left`/`top` 是 iframe 元素相对父覆盖容器左上角的偏移，`width`/`height` 是 iframe 视口宽高，用于裁剪判断 `r.bottom >= 0 && r.top <= iframeRect.height`**，签名仍保持 `iframeRect: DOMRect` 不变，调用方传入 `new DOMRect(offsetLeft, offsetTop, frameW, frameH)`）。

#### 8.6.2 `PickerOverlay`、`OverlayManager` 职责边界与 `cleanups` 契约

- **`PickerOverlay`（`components/picker/PickerOverlay.tsx`）**：负责**点选候选块的橙色悬停高亮框 + 深底标签**（显示 `标签#id或前2个有效类 · N 字`）以及 dirty 暂存时的「待确认后应用」提示条渲染。输入为 `hoverCandidate: Element | null`、`iframeRef` 与当前 `sandbox` 模式（通过 `computeOverlayRects` 或直接 `relRect` 换算），纯受控视图、只改覆盖层 DOM 的位置与文本，**绝不修改被预览元素自身的 `style` 或 class**。它不处理 `removedRegions` 的业务归因列表。
- **`OverlayManager`（`components/compare/OverlayManager.ts`）**：负责 `removedRegions` 与锁定区外 `outside-lock` 的**三色标记覆盖框与可点击角标**（红斜纹 `manual` 点击移除对应 `excludeSelector`、浅灰其余类别点击只弹原因 Popover），复用节点池（不每次重建 DOM），在 iframe `scroll`/`resize`（`requestAnimationFrame` 合并）时只更新已有节点位置；条目 >500 时仅绘制视口可见区 `OverlayBox.visible` 节点。切回「仅看转换范围」、切到 `HTML 源码`、关闭 `markRemoved` 或退出锁定/文档更换时立即 `replaceChildren()` 清空覆盖层并清理监听。
- **`cleanups` 监听注册与销毁硬契约**（满足 P0-10 用例 7）：
  1. 所有事件监听器只在满足 `sandbox === 'allow-same-origin'` 且 `iframe.contentDocument` 可读后注册（`sandbox === ''` 下**严禁写访问 `contentDocument` 挂监听的代码**，仅结构层无 `href` 保护已足够）。
  2. 在 iframe `load` 后向 `iframe.contentDocument` **捕获阶段**（`addEventListener(type, fn, true)` 或 `{ capture: true }`）挂载：`click`（`e.preventDefault(); e.stopPropagation();` 若点选激活则把候选交点选控制器处理）、`submit`（`e.preventDefault()`）、`mouseover`/`mousemove`（`requestAnimationFrame` 节流更新 `hoverCandidate`）；向**父 `window`** 捕获阶段挂载 `keydown`（`Escape` 退出点选、`ArrowUp`/`ArrowDown` 在非输入控件焦点下 `preventDefault()` 防页面滚动并调用 `adjustCandidate`）。
  3. 每个监听器对应一个移除函数存入 `const cleanups: Array<() => void> = []`（内容如 `() => doc.removeEventListener('click', onClick, true)`）。
  4. 在以下四个时机**全部逆序执行 `cleanups` 并清空数组**：① 退出点选（Esc / 完成 / 点「点选」关闭）；② 切换 `leftView` 为 `'source'` 或关闭可读模式；③ iframe 即将重新赋值 `srcdoc` 或 React `key` 变化销毁旧 iframe 之前（在 `useEffect` cleanup 中执行）；④ 组件卸载时。清理同时执行 `overlayContainer.replaceChildren()` 隐藏 `PickerOverlay` 并把 `pointSelect.active` 置 `false`、`pointSelect.hoverCandidate = null`、恢复 `ui.onlyInScope = pointSelect.savedOnlyInScope`（`pendingPointDraft` 若未确认一并置 `null`）。5B 原型通过 `session.pickerCleanups` 实测验证退出后数组长度为 0、捕获层隐藏、沙箱恢复为 `''`。

### 8.7 `CodeEditor`（CodeMirror 6 懒加载）props TS 接口与封装契约

- **组件位置**：`web/src/components/compare/CodeEditor.tsx`（命名导出 `export function CodeEditor(props: CodeEditorProps)`），由右栏 `MarkdownEditor` 与左栏 `HtmlSourceView` 复用。5C 实现前不写 `web/` 文件，本节冻结 props 与行为供直接编码。
- **props TypeScript 接口（逐字段冻结）**：

```ts
// components/compare/CodeEditor.tsx
export interface CodeEditorProps {
  value: string;                                  // 受控文档全文（UTF-8 / LF）
  onChange?: (next: string) => void;              // 可编辑时内容变更回调；readOnly 时不触发外部修改
  readOnly?: boolean;                             // 默认 false；左栏 HTML 源码传 true
  language: 'markdown' | 'html';                  // 语法模式二值枚举
  ariaLabel: string;                              // 无障碍标签（渲染到编辑器外层/内容区 aria-label）
  className?: string;                             // 外层容器附加类名
  placeholder?: string;                           // 可选占位文案（使用 @codemirror/view 的 placeholder）
  onEditorReady?: () => void;                     // 懒加载完成且 EditorView 挂载后回调一次（用于自动化测试等待就绪）
}
```

- **懒加载分包硬约束（严格只用 `dev-info.md` 已批准的 5 个子包）**：
  - 组件顶层**禁止静态 `import` 任何 CodeMirror 包**；只在浏览器端 `useEffect` 内通过一个模块级缓存 Promise（避免每次渲染重复 `import()`）执行以下 **5 个**动态 `import()`（且只从这 5 个包导入符号）：
    1. `import('@codemirror/state')` → `EditorState`
    2. `import('@codemirror/view')` → `EditorView`、`keymap`、`lineNumbers`、`placeholder`（以及视图层 `drawSelection`、`highlightActiveLine` 等，全部出自 `@codemirror/view`）
    3. `import('@codemirror/commands')` → `defaultKeymap`、`history`、`historyKeymap`（以及 `indentWithTab`，均出自 `@codemirror/commands`）
    4. `import('@codemirror/lang-markdown')` → `markdown`
    5. `import('@codemirror/lang-html')` → `html`
  - **明确禁止**：`import('codemirror')` meta 包、`import('@codemirror/basic-setup')`、暗色主题扩展包，以及**业务代码直接 `import('@codemirror/language')`**（该包只作为 `lang-markdown`/`lang-html` 的间接依赖被自动带入，语法高亮直接由 `markdown()`/`html()` 扩展内部启用即可，无需业务侧 import `@codemirror/language`）。如未来确需新增语法包或 `@codemirror/language` 直接依赖，必须先走依赖变更门控并更新 `dev-info.md`。
- **受控同步与光标保护**：
  1. 用 `editorViewRef` 保存 `EditorView` 实例，用 `callbacksRef` 保存最新 `onChange`/`onEditorReady` 回调引用避免 `useEffect` 重建编辑器。
  2. 初始挂载一次 `new EditorView({ state: EditorState.create({ doc: props.value, extensions: [...] }), parent: containerEl })`；扩展列表包含 `lineNumbers()`、`history()`、`keymap.of([...defaultKeymap, ...historyKeymap])`、`props.readOnly ? [EditorState.readOnly.of(true), EditorView.editable.of(false)] : []`（用 `Compartment` 包裹 `readOnly`/`language` 扩展以便 props 变化时 `view.dispatch({ effects: compartment.reconfigure(...) })` 原地切换而不重建编辑器）、语法扩展 `props.language === 'markdown' ? markdown() : html()`、`EditorView.updateListener.of(update => { if (update.docChanged) { const cb = callbacksRef.current.onChange; if (cb && !isApplyingExternalProp) cb(update.state.doc.toString()); } })`、`EditorView.contentAttributes.of({ 'aria-label': props.ariaLabel })`。
  3. `props.value` 外部变化同步：单独 `useEffect([props.value])` 检查 `if (view && props.value !== view.state.doc.toString())`，仅不相等时 dispatch 全文替换 `{ changes: { from: 0, to: view.state.doc.length, insert: props.value } }`（用 `isApplyingExternalProp` 标志或 `update.transactions` 注解防止外部同步回环触发 `onChange`），相等时**绝不 dispatch** 以保证用户连续输入时光标位置不跳动。
  4. `readOnly` 拦截：当 `props.readOnly === true` 时除 `EditorState.readOnly` 与 `EditorView.editable` 外，`EditorState.changeFilter.of(() => false)`（在只读 Compartment 内）确保即使程序化粘贴/拖入也不能改文档；左栏 HTML 源码使用 `readOnly: true` 且父组件不传修改性 `onChange`（即便回调被触发 reducer 也忽略左栏源码编辑）。
- **卸载与异步竞态清理**：懒加载 Promise 未完成时组件卸载，置局部 `let disposed = false` 标志，Promise resolve 后若 `disposed` 则直接 return 不创建实例；已挂载时 `useEffect` 返回 cleanup 执行 `view.destroy()` 并置 `editorViewRef.current = null`、清空容器子节点。`onEditorReady` 在每次实例成功挂载后调用一次（卸载重挂的新实例可再次回调）。
- **两个使用场景与渲染预览边界**：
  - 左栏 HTML 源码（`HtmlSourceView`）：`<CodeEditor value={htmlText} language="html" readOnly={true} ariaLabel="HTML 源码（只读）" />`；展示字符串按 `onlyInScope` 与点选状态取转换源 HTML（非点选且 `onlyInScope=true`）或完整原始输入 HTML（关闭 `onlyInScope` 或点选模式），并提供查找输入框高亮（只读查找不修改文档，源码展示不执行脚本因为编辑器只显示纯文本）。
  - 右栏 Markdown 源码（`MarkdownEditor`）：`<CodeEditor value={result.markdown} language="markdown" ariaLabel="Markdown 可编辑源码" onChange={next => dispatch({ type: 'markdownEdited', value: next })} />`；`markdownEdited` reducer action 是置 `result.isDirty = true` 并更新 `result.markdown` 的唯一入口（`metadataLength` 区间若用户手改了文首则保留原 `metadataLength` 供后续重转保护参考，仅 `metadataStyle` 下拉切换时才按 `[0, metadataLength)` 区间精准替换）。
  - **右栏「渲染预览」不使用 `CodeEditor`**：使用独立 `MarkdownPreview` 组件，经 `renderMarkdownToSafeHtml(result.markdown)`（先 `stripFrontmatter` 剥离文首 YAML Frontmatter 转为默认收起的非标题 `<details>` 文档属性条，再交 `markdown-it` + GFM 渲染，输出经 `DOMPurify.sanitize` 白名单消毒、去掉 `script`/`on*`/`javascript:` URL）生成安全 HTML 字符串，写入**永远 `sandbox=""`** 的右栏预览 iframe 的 `srcdoc`（iframe 内附禁脚本 CSP `<meta>`，样式为内联排版 CSS，不加载外部样式表；Frontmatter 原文绝不被 `markdown-it` 解析成 `<hr>`/`<h2>`）。5B 原型 `renderMarkdownToHtml` 的模拟预览逻辑即对应正式 `renderMarkdownToSafeHtml` 的安全契约方向（正式 5C 用 `markdown-it` + 插件 + DOMPurify 全量 GFM 实现）。

### 8.8 本章机器核对与 5B 交付索引

- **自动核对脚本**：`docs/test/evidence/M1/M1-5B-r2/verification/check_t006_models_prefs.py`（在 r2 独立目录输出 `t006-model-prefs-check.json` 与 `.md`，不覆盖 r1 已归档报告）：
  1. 提取 8.1.1 表中 `ConversionResult`（9）、`ImageAsset`（12）、`RemovedRegion`（4）、`FunnelMetrics`（6）、`ImageItemResult`（11）字段集合，与 `api-contract.md` 数据字典对应实体字段集合逐一求对称差（全部为空）。
  2. 从 `tech-arch.md` 8.3「允许持久化字段」两条项目符号提取允许键集合（过滤 `number` 类型词）与 8.3 白名单表集合求对称差（为空，精确 28 键）；断言白名单与黑名单表第一列标识集合交集为空、6 个指定黑名单键（`allowPrivate`、`imageMode`、`includeSelector`、`includeTargetUid`、`pickedExcludeStack`、`customCssSelectors`）全部不在白名单、指定必含键（`preset`/`denoiseHiddenFloat`/`denoiseFeatureDensity`/`splitRatio`/`leftView`/`rightView`/`onlyInScope`）全部在白名单。
  3. 断言 `manualBackup` 在 `SessionState` 顶层表中且不在 `ConversionResult` 字段集合内；`ImageSourceRef` 接口含 `key: string` 且无 `ref` 字段；沙箱 8 组合真值表齐全且与公式一致、全文不含禁脚本沙箱字面；`buildPreviewSrcdoc` 步骤、`cleanups` 契约、`CodeEditor` 5 个批准动态子包与 `sandbox=""` 渲染预览规则齐全。
- **5B 交付物汇总索引**（当前正式生效设计基线为 **`M1-5B-r2`**，已于 2026-12-25 经用户验收通过；详情与验收结论以 [project-progress.md](../plan/project-progress.md) 中 `M1-5B-r2` 记录为准；前一提交 `M1-5B-r1` 已因复核失效，原目录与快照原样保留备查）：
  - 权威设计入口：[index.md](index.md)；交互原型：[index.html](index.html)（脚本 [app.js](app.js)、样式 [styles.css](styles.css)、Token 样张 [tokens.html](tokens.html)）。
  - 规格与接口冻结：本文件 `design-spec.md` 第 7 章（T-004 状态矩阵/生命周期/动作分发）与第 8 章（T-006 模型/白黑名单/沙箱/srcdoc/点选/编辑器接口）。
  - 字段级共享契约 v1.2（已随 `M1-5B-r2` 验收生效）：[api-contract.md](../tech/api-contract.md) 第 6 节（T-005）与 [INDEX.md](../tech/INDEX.md)。
  - **当前已验收基线**持久验证证据目录 `docs/test/evidence/M1/M1-5B-r2/`（提交快照 `submission-snapshot/` 与验收生效快照 `accepted-snapshot/` 均在其下）：`t004-state-matrix-results.json`、`keyboard-cross-check.json`、`viewport-overflow-check.json`、`5a-regression-results.json`、`t005-contract-check.json`/`t005-contract-check.md`、`t006-model-prefs-check.json`/`t006-model-prefs-check.md`（提交快照位于其子目录 `submission-snapshot/` 并附 `manifest.json`）。
  - 历史已被取代提交目录 `docs/test/evidence/M1/M1-5B-r1/`（含 r1 原报告、首跑失败报告与 r1 `submission-snapshot/`）：按不可变历史规则**不修改、不覆盖**。


