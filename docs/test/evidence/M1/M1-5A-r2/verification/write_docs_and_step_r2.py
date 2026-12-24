# -*- coding: utf-8 -*-
"""全量重写 r2 design-spec.md 与 index.md，回填 STEP-5A 三个任务验证表与阶段完成结果。"""
from pathlib import Path
import re

ROOT = Path(r"E:\Desktop\Workspace2\Web2MD")
PROTO = ROOT / "docs/prototype"

# ==================== 1. design-spec.md（规格详表，由 index.md 引用） ====================
design_spec = """# Web2MD 设计规格详表（M1-5A-r2 修订版）

> 本文件是 [index.md](index.md)（唯一权威设计入口）引用的规格详表，不单独充当入口。与 `api-contract.md` 数据字典字段命名保持一致。

## 1. 设计方向与用户视觉反馈落实（T-001）

### 1.1 设计方向：精密仪器级浅色开发者工作台

面向开发者与内容处理者的本地转换工具，不采用营销落地页大 Hero、紫渐变大背景或营销卡片语言，而是在冻结 PRD 6.2 浅色 token（画布 `#F6F7F9`、面板 `#FFFFFF`、边框 `#E5E7EB`、品牌靛蓝 `#4F46E5`、面板圆角 8px、控件 6px、阴影仅抽屉/弹窗）之内，通过**秩序、留白、层级与图标语义**建立专业工具质感：

- **统一容器消除碎片盒子**：输入区与工具条不再是两张孤立白卡加散行说明，而是合并为**一张统一的命令台（Command Deck）**——顶部文件夹式图标 Tab 栏（选中页与下方白色内容区无缝融合），中部大输入行，底部浅灰眉标分组工具条。
- **信息降噪**：PRD 6.1 规定的“次级展开项（内网开关）”默认收起为一行轻量折叠链 `网络与安全选项（内网抓取默认关闭）`，展开后才显示开关与安全说明/测试地址入口；`已手动修改` 徽标、`重置` 按钮、下载进度胶囊、锁定徽标、排除 chips 全部**按状态条件出现**，空闲时不占视觉噪音。

### 1.2 针对用户 5 点视觉反馈的逐项设计对策与实测结果

| 用户反馈 | 设计对策（`styles.css` 与原型实证） | 实测结果 |
|---|---|---|
| 布局/UI 丑、没设计感 | 品牌线性 SVG 徽标、文件夹式 Tab 融合态、全组件统一 1.8px 线性 SVG 图标（16 个 symbol 内联零 CDN）、空态 4 张**带浏览器窗口缩略示意图**的示例画廊卡、HTML/Markdown 源码带行号栏与轻量着色、正文三色用实色角标与斜纹覆盖 | 3 轮亲自截图走查并修正细节（见下方截图证据） |
| 信息密度较大 | 内网安全说明默认折叠；眉标分组把 6 个杂散控件收敛为 5 个职责单元（当前文档/正文范围/图片处理/出处与参数/导出结果）；未触发状态（dirty、下载、排除）不占位 | 1920/1440 工具条**单行 84px**；1280/900 整齐 2 行 149px（无散乱换行） |
| 按钮和功能难以区分 | **配置区**（三档分段、图片分段、出处下拉、高级设置）与**执行导出动作区**（导出 .md / .html / 存目录 / 复制）用分隔线分区；主按钮靛蓝实底（`#4F46E5`）、次按钮白底强边框、幽灵按钮无底透明、危险操作红字描边、加载取消态琥珀描边；每个按钮配语义图标 | 主按钮边界与白色面板对比 6.29:1，点选高亮描边 3.19:1 |
| 字体偏小 | 字号整体上调一档：输入框/主按钮/Tab **15px**，工具条与标准按钮 **13.5px**，Markdown 编辑器 **14px / 行高 24px**（固定行高精准对行号），栏标题 **15px 700**，主标题 **19px / 空态标题 22px**，眉标 11.5px 700 字距 3% | 浏览器实测主按钮字号 15px、编辑器字号 14px、URL 输入框高 44px |
| （合并复核问题）关键交互断链或状态缺失 | 严格按 PRD 6.3 **原文五条流程**实现与测试；补齐 loading/取消、文件拖拽与选择、抽屉实时调参、覆盖层滚动跟随等 | 隔离浏览器 76/76 布尔断言全部通过 + MCP 真实键盘 Esc 交叉验证通过 |

### 1.3 颜色、字号、圆角、阴影 Token 摘要与对比度结论

- 圆角：面板 `--radius-panel: 8px`，控件 `--radius-control: 6px`；阴影变量 `--shadow-overlay` 仅施加于抽屉与模态弹窗，工作台面板全部无阴影。
- 字体栈（纯本地回退，无外部字体请求）：UI `"Segoe UI", "PingFang SC", "Microsoft YaHei", sans-serif`；代码 `"JetBrains Mono", "Cascadia Code", Consolas, monospace`。
- 文字对比度：W3C 相对亮度公式脚本 `contrast_check_r2.py` 直接解析 `styles.css` 变量实跑 **22/22 组合 ≥4.5:1（最低 5.91:1）**，报告见 [contrast-report.md](../test/evidence/M1/M1-5A-r2/contrast-report.md) 与 [contrast-report.json](../test/evidence/M1/M1-5A-r2/contrast-report.json)。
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

### 2.2 响应式断点与实测结果（默认响应式）

- **≥1440px（含 1920×1080）**：工具条单行排列（实测高 84px），URL 行单行；四列示例画廊横排。
- **1280×800（标准工具屏）**：工具条自然分成上下两行（实测高 149px）：第一行「当前文档 / 正文范围 / 图片处理 / 出处与参数」，第二行「导出结果」整齐靠左/按网格对齐（见截图 `r2-work-main-1280x800.png`），分段控件自身 `nowrap` 不折行；URL 输入框保持 44px 高不截断。
- **900×800（窄屏）**：顶部副标题收起为标题态（避免拥挤，鼠标悬停标题可见品牌全称），工具条分组为 2 行，4 张示例卡片自动降为 2×2 网格；实测 `scrollWidth === innerWidth` 无横向溢出。
- **<768px 辅助约定（供 5B 补充）**：对比区提供左右标签快速切换（当前默认面向桌面宽屏开发者工作台）。

## 3. 核心交互流程草案（严格对齐 PRD 6.3 原文五条流程）

### 3.1 PRD 6.3 流程 1～5 映射表（`M1-5A-r2` 实测验证对象）

| PRD 6.3 流程（原文编号与名称） | 原型中已实现的入口、状态流转与恢复路径 | L2 实测结果 |
|---|---|---|
| **流程 1：URL 主链路转换流程** | 默认选中 URL 链接 → 输入链接按 Enter 或点「解析并转换」→ 主按钮变为「取消抓取」并显示「正在安全抓取网页…」，已有结果盖半透明“正在更新”遮罩 → 完成后右栏直接呈现去噪 Markdown、漏斗 5 指标刷新；点「取消抓取」立即终止并提示保留上次结果；URL 含 `wall`/`fallback` 或内网地址时展示琥珀色警告或红色 SSRF 拦截条（不清空上次结果，内嵌「改用网页文件导入」跳转按钮）→ 点「导出 .md」立即进入导出确认。 | 全部断言通过 |
| **流程 2：点选微调流程（先选正文大框、再排内部杂质）** | 左栏点「点选」→ 默认「点选正文」、展示完整原网页 → 鼠标移动实时琥珀高亮框+深底标签（标签名+字数），`↑ 扩大`/`↓ 缩小`（按钮或键盘方向键，上限 `body`）调准后点击写 `includeSelector` → 右栏只输出该容器内容并显示 `已锁定选取 ×` 徽标（工具条）→ 切「点选排除」点击内部推广卡加入 `pickedExcludeStack`、生成红色斜纹标记与 chips → 支持 `撤销上次`（栈空禁用）、chip `×`、红标点击恢复、全部重置（保留 `customCssSelectors` 手输 CSS）→ 按 Esc 或「完成」退出并清理捕获层、恢复进入前的 `onlyInScope`。 | 全部断言通过（含真实 MCP `press_key` Escape 复核） |
| **流程 3：本地文件流程** | 点击「网页文件」Tab **或**在 URL 失败/内网拦截警告条点击「改用网页文件导入」→ 拖入窗口时显示**全页拖拽遮罩「松开以解析网页文件」**，或点击拖拽区触发系统文件选择 → 文件卡片出现（文件名/大小/编码/类型标签，支持更换/移除）并模拟解析刷新左右栏与漏斗（新输入清空会话选择器并复位 `isDirty`）。 | 全部断言通过 |
| **流程 4：参数调优流程** | 点「高级设置」打开右侧抽屉 → 修改 Turndown 参数、GFM/去噪开关或手输 CSS → `preset` 自动标记为 `custom`（选预设可一键恢复或应用简洁预设）→ 抽屉顶部显示绿底「已实时应用 · 本地重算 X ms（未重新抓取网页）」提示 → 右栏 Markdown 与漏斗按新参数**实时本地重算**（原型用结构化内容块模板模拟各参数效果：列表符、setext 标题、缩进代码块、引用式链接、图片开关、表格开关、CSS 忽略等），未请求后端 → 若 `isDirty` 先弹覆盖确认（取消时**同时回滚控件值、参数与手改文本**；确认时保存临时副本再重算）→ Esc 关闭抽屉焦点归还「高级设置」按钮。 | 全部断言通过 |
| **流程 5：离线图片导出流程** | 载入网页后将「图片处理」切到「本地下载」（后端离线时提示需后端并阻止切换）→ 工具条图片模式旁出现进度胶囊（含「取消」「明细」入口）→ 右栏已就绪图片地址**实时变为 `images/img-XX.png`** 且「渲染预览」同步显示本地图片（原型用内联 SVG 模拟，零外部请求），未完成项保持在线链接 → 下载中点击主按钮「导出离线包 .zip」弹出「图片仍在下载中」选择弹窗（等待完成/按当前部分导出）→ 随时点「取消」停止进度并显示契约精确提示「已取消：成功 X 项已引用本地文件，其余保留在线链接，可点重试继续」与「重试继续」按钮 → 明细弹窗支持「重试失败项」与二次确认后「移除失败图片引用」→ 导出确认弹窗（文件名清洗与记忆、单 HTML 可选链接/Base64）确认导出。 | 全部断言通过 |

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

原型边界声明：所有数据均为原型内存模拟数据；不写 `localStorage`/`sessionStorage`，不请求外部 CDN 或图片地址，不执行真实文件落盘导出。
"""
(PROTO / "design-spec.md").write_text(design_spec, encoding="utf-8")

# ==================== 2. index.md（唯一权威设计入口） ====================
index_md = """# Web2MD 前端原型与唯一权威设计入口（M1）

> 本文件是 Web2MD 工作台在 5A/5B 阶段的**唯一权威设计入口**（依据 `6-frontend-rules.md`「设计依据与工具选择」与「原型设计输出要求」登记）。各材料通过链接引用本入口或由其引用，不多头维护正文。
> 当前有效设计版本：**`M1-5A-r2`**（因用户对 `M1-5A-r1` 的视觉反馈“布局与UI有点丑、没设计感、信息密度较大、按钮和功能难以区分、字体偏小”及只读复核门控问题退回修订后的第二轮提交）。`M1-5A-r1` 的历史记录与不可变快照保留备查，进度与验收结论以 [project-progress.md](../plan/project-progress.md) 为准。

## 1. 权威载体与引用材料索引

| 角色 | 载体路径（相对本目录） | 说明 |
|---|---|---|
| **工作台交互原型（主试用入口）** | [index.html](index.html) | 完整可点击原生 HTML/CSS/JS 代码原型：统一命令台、图标化控件、眉标分组工具条、横跨双栏缩略图示例空态、左右对比/三色标记/点选、抽屉调参与完整弹窗演示 |
| 设计 Token 与组件样张 | [tokens.html](tokens.html) | 新字号阶梯（15px 输入/14px 编辑器）、22 组达标配色、5 类按钮层级、分段、表单错误态、实色角标与 Radix 映射样张 |
| 样式源与 Token 变量 | [styles.css](styles.css) | 全部设计 Token（CSS 自定义属性）与组件样式唯一实现源 |
| 原型交互脚本 | [app.js](app.js) | 原型状态机与事件逻辑（契约字段同名、PRD 6.3 原文五条流程、沙箱矩阵、覆盖层滚动跟随、dirty 原子保护） |
| **交互与视觉规格详表（本入口引用）** | [design-spec.md](design-spec.md) | 设计方向与用户反馈对策、Token 与对比度结论、模块分区与断点实测、PRD 6.3 原文五条流程映射、9 枚举三色表、5C 组件映射与 5B 待细化清单 |

## 2. 设计基调与主路径速览

- **视觉基调**：精密仪器级浅色开发者工作台（严格遵守 PRD 6.2 浅色 token 与圆角约束）——白色命令台、图标化 Tab 与主按钮、眉标分组配置、独立导出动作区、缩略图示例画廊空态；字号放大（主输入 15px、标准按钮 13.5px、编辑器 14px），阴影仅抽屉与弹窗。
- **主路径**：三输入（URL 默认 / 网页文件 .mhtml/.zip / 粘贴 HTML）→ 自动进入智能正文转换与左右对照、三段漏斗五指标核对 → 需纠偏时开启「点选」（先锁正文大框再排杂质）或关闭「仅看转换范围」查看三色标记（浅灰只说明、红斜纹恢复）→ 导出 `.md` / `.html` / 离线 `.zip`。
- **快速体验建议**：
  1. 打开页面直接点下方任一张示例缩略图卡（推荐第 3 张「广告浮窗与懒加载去噪」）进入对比视图；
  2. 取消左栏「仅看转换范围」查看三色标记，点击浅灰角标看原因说明（不改内容），点击「点选」排除正文里的橙色推广卡片产生红标再点红标恢复；
  3. 点「高级设置」修改列表符号或标题样式，观察右栏实时本地重算与「已实时应用」提示；
  4. 切「图片处理 → 本地下载」观察右栏实时出现 `images/` 本地路径，点进度旁「取消」查看契约取消提示与「重试继续」。

## 3. 快捷 URL hash 预览参数

直接拼在 `index.html` 后（例如 `index.html#marks=1`）：`#demo=1`（对比完成态）、`#marks=1`（三色对照）、`#pick=1`（点选模式）、`#drawer=1`（高级抽屉）、`#modal=dirty` / `#modal=export` / `#modal=help`（对应弹窗）、`#offline=1`（后端离线降级）、`#cancelled=1`（图片取消契约提示）。

## 4. 验证与证据链接（持久归档目录 `docs/test/evidence/M1/M1-5A-r2/`）

- **对比度核算**：[contrast-report.md](../test/evidence/M1/M1-5A-r2/contrast-report.md) 与 [contrast-report.json](../test/evidence/M1/M1-5A-r2/contrast-report.json)（22/22 文字组合 ≥4.5:1，最低 5.91:1）。
- **全流程自动化交互结果**：[interaction-test-results.json](../test/evidence/M1/M1-5A-r2/interaction-test-results.json)（独立全新 profile 隔离 Chrome，严格按 PRD 6.3 原文流程 1～5 + 复核回归项共 **76/76 布尔断言通过**）。
- **真实键盘与隔离上下文交叉验证**：[keyboard-cross-check.json](../test/evidence/M1/M1-5A-r2/keyboard-cross-check.json)（Chrome DevTools MCP `isolatedContext` 内真实 `press_key` Escape 退出点选恢复 `onlyInScope`、关闭抽屉焦点归还 `btn-open-drawer`，console 0 error/warn）。
- **多视口横向溢出实测**：[viewport-overflow-check.json](../test/evidence/M1/M1-5A-r2/viewport-overflow-check.json)（1920×1080、1440×900、1280×800、900×800 全部无横向溢出）。
- **高清截图目录**（`docs/test/evidence/M1/M1-5A-r2/screenshots/`）：包含空态 4 视口、`r2-work-main`（对比态）、`r2-marks`（三色）、`r2-picker`（点选）、`r2-drawer`（抽屉）、`r2-modal-dirty` / `r2-modal-export`（弹窗）、`r2-offline`（后端离线）、`r2-cancelled`（取消提示）与 `r2-tokens`（样张）共 17 张 PNG。

## 5. 设计依据与工具留痕

- 设计依据：冻结 PRD v0.7 第 3.3、6.1～6.4 与 P0-1～P0-10、已验收 `tech-arch.md` v1.1 与 `api-contract.md` v1.1、`project-rules.md`。
- 工具链：本次 `M1-5A-r2` 按用户指定加载了 `trae-remote-official:frontend-design` 插件技能指导视觉方向（经 `plugin-discovery` 判断现有能力与本地工具足够完成，未额外安装插件），实现采用原生 HTML/CSS/JS 代码原型（沿用 `STEP-5A.md` 已验收路径 `docs/prototype/`），未写 `web/` 生产代码。
"""
(PROTO / "index.md").write_text(index_md, encoding="utf-8")

# ==================== 3. STEP-5A.md 三张验证表回填 + 阶段完成结果 ====================
step_p = ROOT / "docs/plan/tasks/M1/STEP-5A.md"
st = step_p.read_text(encoding="utf-8")


def replace_table_row(text, first_cell_prefix, col6, col7):
    lines = text.splitlines(True)
    found = 0
    for i, l in enumerate(lines):
        if l.startswith("| " + first_cell_prefix):
            parts = [p.strip() for p in l.strip().strip("|").split("|")]
            assert len(parts) == 7, (first_cell_prefix, len(parts))
            parts[5] = col6
            parts[6] = col7
            lines[i] = "| " + " | ".join(parts) + " |\n"
            found += 1
    assert found == 1, f"{first_cell_prefix} matched {found} rows"
    return "".join(lines)


# T-001 两行
st = replace_table_row(
    st, "全部文本前景/背景 token 组合满足 WCAG AA",
    "已通过（L1 客观）：r2 修订后 contrast_check_r2.py 直接解析新版 styles.css 实跑 22/22 文本组合 ≥4.5:1，最低 5.91:1",
    "报告 [contrast-report.md](../../../test/evidence/M1/M1-5A-r2/contrast-report.md) 与 [contrast-report.json](../../../test/evidence/M1/M1-5A-r2/contrast-report.json)，脚本位于 `docs/test/evidence/M1/M1-5A-r2/verification/contrast_check_r2.py`",
)
st = replace_table_row(
    st, "组件样张视觉方向符合现代浅色开发者工具基调",
    "待用户确认（L3 视觉；Agent 已完成走查）：tokens.html 与主原型已按用户反馈放大字号、加入统一线性 SVG 图标与 5 类按钮层级，Agent 截图走查无外部请求与样式错乱，待用户确认视觉基调",
    "样张 [tokens.html](../../../prototype/tokens.html)，截图 [r2-tokens-1440x2400.png](../../../test/evidence/M1/M1-5A-r2/screenshots/r2-tokens-1440x2400.png)；规格见 [design-spec.md](../../../prototype/design-spec.md) 第 1 章",
)

# T-002 两行
st = replace_table_row(
    st, "默认选中态与主界面精简符合 PRD 6.1",
    "已通过（L2 功能）：隔离环境实测默认 URL 链接 / 智能正文 / 在线链接 / Frontmatter 选中；工具条无 Turndown 细节参数（仅 1 个出处 select、0 个 Turndown checkbox），参数全部收纳在高级抽屉内",
    "截图 [r2-hero-empty-1440x900.png](../../../test/evidence/M1/M1-5A-r2/screenshots/r2-hero-empty-1440x900.png) 与 [r2-hero-empty-1920x1080.png](../../../test/evidence/M1/M1-5A-r2/screenshots/r2-hero-empty-1920x1080.png)；断言归档于 [interaction-test-results.json](../../../test/evidence/M1/M1-5A-r2/interaction-test-results.json)",
)
st = replace_table_row(
    st, "抽屉限宽、窄屏适配与键盘可达满足",
    "L1 客观项已通过：抽屉表单宽 ≤560px 居中且 display:none 关闭不占位、分段 flexWrap=nowrap、1920/1440/1280/900 四视口无横向溢出（1280/900 工具条整齐 2 行）、三输入切换与 linkStyle 联动通过；真实键盘 Escape 关闭抽屉且焦点归还 btn-open-drawer。L3 视觉体验部分待用户确认。",
    "抽屉截图 [1440x900](../../../test/evidence/M1/M1-5A-r2/screenshots/r2-drawer-1440x900.png)、[1280x800](../../../test/evidence/M1/M1-5A-r2/screenshots/r2-drawer-1280x800.png)；窄屏空态 [900x800](../../../test/evidence/M1/M1-5A-r2/screenshots/r2-hero-empty-900x800.png)；键盘交叉验证 [keyboard-cross-check.json](../../../test/evidence/M1/M1-5A-r2/keyboard-cross-check.json)、溢出检查 [viewport-overflow-check.json](../../../test/evidence/M1/M1-5A-r2/viewport-overflow-check.json)",
)

# T-003 三行（严格按 PRD 6.3 原文流程 1～5）
st = replace_table_row(
    st, "原型覆盖 PRD 6.1 全部区域与 6.3 五条关键流程",
    "已通过（Agent L2 实测）：严格按 PRD 6.3 原文流程 1～5 依次点击验证全部通过——流程1 URL 加载变取消/正在抓取提示/取消保留旧果/成功后右栏与漏斗更新/内网红条含跳转按钮；流程2 点选先锁正文大框再点选排除杂质、撤销/chip×恢复、全部重置留手输 CSS、Esc 恢复原 onlyInScope；流程3 失败提示跳转文件页/全页松开以解析网页文件遮罩/真实文件选择与 drop 出文件卡片刷新；流程4 抽屉调参实时本地重算右栏与漏斗、preset 自动变 custom、显示已实时应用提示且 dirty 取消原子回滚；流程5 本地下载实时写 images/ 且渲染预览显示本地图、取消显示契约原文提示与重试继续、明细重试与二次确认移除、导出 ZIP 确认。自动化 76/76 布尔断言全过",
    "完整机器可读结果 [interaction-test-results.json](../../../test/evidence/M1/M1-5A-r2/interaction-test-results.json)（流程1～5 分项布尔结果）与真实键盘交叉验证 [keyboard-cross-check.json](../../../test/evidence/M1/M1-5A-r2/keyboard-cross-check.json)；流程截图 [对比态](../../../test/evidence/M1/M1-5A-r2/screenshots/r2-work-main-1440x900.png)、[三色](../../../test/evidence/M1/M1-5A-r2/screenshots/r2-marks-1440x900.png)、[点选](../../../test/evidence/M1/M1-5A-r2/screenshots/r2-picker-1440x900.png)、[取消提示](../../../test/evidence/M1/M1-5A-r2/screenshots/r2-cancelled-1440x900.png)",
)
st = replace_table_row(
    st, "三色标记语义与沙箱视觉说明准确",
    "已通过（L1 技术）：三色与契约 9 个 category 枚举对齐——manual 红斜纹点击恢复排除、manual-css 浅灰提示去高级设置、其余浅灰类别点击只出说明 Popover 不改内容；锁定区外有锁定框与未在选取范围说明；any iframe 任何时刻均无禁脚本权限标志；onlyInScope=true 沙箱为严格空值，点选/完整标记切为可读同源沙箱且带 CSP script-src none；同源沙箱下覆盖层随 iframe 滚动精准跟随（滚动 100px 角标同步位移 100px）",
    "断言记录于 [interaction-test-results.json](../../../test/evidence/M1/M1-5A-r2/interaction-test-results.json)（含三色/沙箱/滚动跟随与安全字面断言），规格见 [design-spec.md](../../../prototype/design-spec.md) 第 3.2～3.3 节",
)
st = replace_table_row(
    st, "整体视觉质感、信息密度与文案可读性符合用户预期",
    "待用户确认（L3 视觉体验）：已针对用户 r1 反馈完成重做（放大字号、降信息密度、主次与功能图标区分、命令台整合与缩略图示例画廊空态），Agent 已对 1920/1440/1280/900 多视口与全流程截图完成 3 轮走查微调，现提交用户审阅",
    "预览入口：直接打开 [index.html](../../../prototype/index.html) 与 [tokens.html](../../../prototype/tokens.html)；截图 [1920 空态](../../../test/evidence/M1/M1-5A-r2/screenshots/r2-hero-empty-1920x1080.png)、[1440 空态](../../../test/evidence/M1/M1-5A-r2/screenshots/r2-hero-empty-1440x900.png)、[dirty 弹窗](../../../test/evidence/M1/M1-5A-r2/screenshots/r2-modal-dirty-1440x900.png)、[导出弹窗](../../../test/evidence/M1/M1-5A-r2/screenshots/r2-modal-export-1440x900.png)",
)

# 更新证据落点目录描述（STEP 中“计划统一归档至... M1-5A-r1”是计划阶段描述，为避免误导读者的计划落点，保留计划原句不改属于历史计划文本；但在阶段完成结果中说明 r2 持久目录）

# 重写「阶段完成结果」
s_idx = st.index("## 阶段完成结果")
head_part = st[:s_idx]
end_sec = """## 阶段完成结果

> 阶段完成时只记录实际产出与偏差；任务状态和阶段验收结论统一写入 [project-progress.md](../../project-progress.md)。

- **实际产出**（对应 `M1-5A-r2` 修订版，唯一权威设计入口为 `docs/prototype/index.md`）：
  - 唯一权威设计入口：[index.md](../../../prototype/index.md)
  - 可交互工作台原型与交互逻辑：[index.html](../../../prototype/index.html)、[app.js](../../../prototype/app.js)
  - Token 与样式源、组件样张：[styles.css](../../../prototype/styles.css)、[tokens.html](../../../prototype/tokens.html)
  - 规格详表（由入口引用）：[design-spec.md](../../../prototype/design-spec.md)
  - 持久验证证据：`docs/test/evidence/M1/M1-5A-r2/`（对比度报告、76/76 全流程断言 JSON、真实键盘交叉验证 JSON、视口溢出检查 JSON、17 张多状态高清截图、终检脚本日志与提交快照；`M1-5A-r1` 历史证据与快照未改动保留备查）。
- **方案偏差**（相对步骤 4 任务卡约定的非语义性实现与原型边界说明）：
  1. 原型文件落点沿用已验收任务卡的 `docs/prototype/` 根目录；为落实 `6-frontend-rules.md` 的“唯一权威设计入口”，以 `docs/prototype/index.md` 为唯一入口，`design-spec.md` 作为其引用详表。
  2. 抽屉与弹窗采用 `display:none` ↔ `display:flex` 即时开合（不做滑入动画），适配 `prefers-reduced-motion` 并保证键盘/截图渲染稳定。
  3. 原型为演示三色对齐与点选命中，在可读同源沙箱（仅允许同源访问、禁脚本且带 CSP）下由父页面读取矩形画覆盖层，鼠标捕获在父容器捕获层模拟穿透命中；5C 正式版按架构在可读 iframe 文档内直接监听并统一 `cleanups`。
  4. 原型参数重算与 Turndown 输出采用内置内容块模板模拟（能真实反映列表符/标题/代码围栏/图片/链接/GFM 开关等参数差异），不引入真实 Turndown 或调用后端 API（严格遵循 T-003 范围外约束）。
  5. 原无头截图工具 `--virtual-time-budget` 会导致 iframe 子文档光栅化不全，r2 改用自写纯标准库 CDP WebSocket 工具（`screenshot_cdp.py`）在真实时间等待加载完成后截图，保证截图与真实浏览器一致。
- **外溢发现**：5A 原型中发现的通用 CSS `[hidden]` 需防 `display:flex` 覆盖、跨源沙箱 `contentWindow` 不可直接绑监听、iframe 滚动需重算覆盖层坐标等经验已在 `design-spec.md` 与代码中落实，可供 5C 借鉴。
- **遗留项**：无阻断性技术遗留；L3 视觉/体验确认（T-001 第 2 行、T-002 第 2 行混合 L3、T-003 第 3 行）待用户审阅拍板；12 类状态矩阵的字段级细化与 `zod` 契约核对按计划在 5B（`T-004`～`T-006`）完成。
- **验收摘要**：
  - 提交修订：`M1-5A-r2`（承接 `M1-5A-r1` 未通过后的第二轮修订提交）
  - 固定基线：冻结 PRD v0.7（SHA256 `5d0668b3…0480` 未变）、`tech-arch.md` v1.1、`api-contract.md` v1.1、技能基线 `general-1.71.8` 与本地 Git 提交基线 `0dbe0f56b6665746da62675c4ec79bdd8a60fcd6`。
  - 范围与产出：仅修改 `docs/prototype/` 原型文件、STEP-5A 验证/完成记录与 `project-progress.md` 进度/验收记录，证据存于 `docs/test/evidence/M1/M1-5A-r2/`；未进入 5B、未写 `web/` 生产代码、未执行任何 Git 提交。
  - 关键证据：对比度 22/22 ≥4.5:1（最低 5.91:1）；PRD 6.3 原文流程 1～5 自动化 76/76 断言通过；MCP 隔离上下文真实 `press_key` Escape 键盘交叉验证通过且 console 0 error/warn；4 视口无横向溢出。
  - 未验证与风险：原型用模拟数据演示（未接真实后端抓取与 Turndown、导出模拟不写盘）；12 类完整状态矩阵的字段级契约与 `zod` 细化归 5B 范围。
  - 正式验收记录链接：[project-progress.md 中 M1-5A-r2](../../project-progress.md#m1-5a-r2)
- **关联记录**：PRD [prd.md](../../../prd/prd.md)、技术架构 [tech-arch.md](../../../tech/tech-arch.md)、API 契约 [api-contract.md](../../../tech/api-contract.md)、进度 [project-progress.md](../../project-progress.md)；本轮为验收反馈修订（非独立 CHG），未新建 Bug 单。
"""
step_p.write_text(head_part + end_sec, encoding="utf-8")

# 预检 3 个 Markdown 文件的所有相对链接存在性
for p in [PROTO / "index.md", PROTO / "design-spec.md", step_p]:
    txt = p.read_text(encoding="utf-8")
    missing = []
    for m in re.finditer(r"\]\(([^)\s]+)(?:\s+[^)]*)?\)", txt):
        lk = m.group(1)
        if lk.startswith(("http://", "https://", "#", "mailto:")):
            continue
        clean = lk.split("#", 1)[0]
        if clean and not (p.parent / clean).resolve().exists():
            missing.append(lk)
    assert not missing, f"{p.name} missing links: {missing}"
    assert "<!-- SECTION-" not in txt, f"{p.name} leftover placeholder"
print("design-spec.md, index.md, STEP-5A written and all links verified OK")
