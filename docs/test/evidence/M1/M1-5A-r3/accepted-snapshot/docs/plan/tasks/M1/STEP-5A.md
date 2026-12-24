# STEP-5A 前端原型设计

## 任务索引

- **里程碑**：M1
- **阶段**：5A
- **本轮基线**：无（首轮开发；前置已验收基线为冻结 PRD v0.7 与技术架构/契约 v1.1，不含旧版本交付 CHG）
- **进度入口**：[project-progress.md](../../project-progress.md)
- **项目拓扑**：分离式

## 阶段任务清单

| 任务 ID | 业务切片（如有） | 一句话范围 | 影响位置 | 详情 |
|---|---|---|---|---|
| T-001 | 视觉基线 | 建立浅色开发者工具风设计 token、W3C 对比度核算与按钮/分段/输入/弹窗/标签基础样式原型 | `docs/prototype/styles.css`、`docs/prototype/design-spec.md`、`docs/prototype/tokens.html` | [任务详情](#t-001) |
| T-002 | 主框架与输入 | 实现单页工作台整体栅格、顶部栏、三输入分段区、配置工具条与 560px 高级设置抽屉静态/半交互原型 | `docs/prototype/index.html`、`docs/prototype/styles.css`、`docs/prototype/design-spec.md` | [任务详情](#t-002) |
| T-003 | 对比与点选交互 | 完成左右对比区、三色去噪标记、统一点选浮条与排除 chips、三段漏斗说明、dirty/导出确认弹窗与内置示例/帮助交互原型并汇总 5A 走查 | `docs/prototype/index.html`、`docs/prototype/app.js`、`docs/prototype/design-spec.md` | [任务详情](#t-003) |

> 本表只用于阶段内任务定位。状态、负责人、优先级、调度依赖、阻塞和下一步以 [project-progress.md](../../project-progress.md) 任务池为准，不在此复制。

<a id="t-001"></a>
## 设计 Token、色彩对比度与基础组件样式原型

任务 ID：T-001

### 目标与边界

#### 目标
形成可复用、对比度达标的浅色现代开发者工具视觉基线，供 5A 页面原型与后续 5C Tailwind 主题直接映射。

#### 范围内
- 定义色彩、字号行高、间距、圆角（面板 8px / 控件 6px）、边框（1px `#E5E7EB`）、阴影（仅抽屉/弹窗）与焦点环 token 表，落为 CSS 自定义属性
- 用 W3C 相对亮度公式脚本核算正文、次要文字、主按钮、成功/警告/错误、浅灰去噪标记角标、红色斜纹排除标签、点选高亮标签等全部前景/背景组合对比度
- 用原生 HTML + CSS 制作 Button、RadioGroup 分段控件、Input/Select、Checkbox、Badge/chip、Alert 条、Dialog/Drawer/Popover 外观样张（标注对应 Radix Primitives 映射）
- 明确本地字体回退栈（系统无衬线 + Consolas 等宽，不依赖外部字体 CDN）与代码/编辑器浅灰底色方案

#### 范围外
- 不实现完整工作台页面业务交互（归 T-002/T-003）
- 不初始化 `web/package.json`、不安装 Tailwind/Radix 依赖、不写 `web/src/` 生产代码（归 5C）
- 不做深色主题（PRD 明确列 P1）

#### 不变项（重构任务必填）
- 无（非重构任务）

### 技术方案

#### 影响位置
- **页面/组件/状态**：`docs/prototype/styles.css`、`docs/prototype/tokens.html`、`docs/prototype/design-spec.md`（新建原型资产，非生产代码）
- **服务端路由/服务/API**：无
- **数据模型/迁移/存储**：设计 token CSS 自定义属性（纯原型静态文件）

#### 模块协作（新增模块或跨模块时按需填写）

PRD 6.2 视觉基调与 NFR 3.3 可访问性 → `docs/prototype/tokens.html` 与 `styles.css` → 5A 其余原型页（T-002/T-003）复用同一 CSS 变量 → 5B 视觉冻结（T-006）与 5C Tailwind `@theme` 映射（T-028）。

#### 实现说明

- 基调按 PRD 6.2：背景 `#F6F7F9`、面板 `#FFFFFF`、边框 `#E5E7EB`、品牌靛蓝 `#4F46E5`；成功/警告/错误采用低饱和底色配深色文字，避免大面积高饱和铺色。
- 分段控件选中态必须同时具备字重（`font-semibold`）、底色与边框三重区分，不仅靠颜色；`:focus-visible` 统一 2px 靛蓝焦点环并保留键盘可见焦点。
- 对比度脚本按 WCAG 相对亮度公式计算 `(L1+0.05)/(L2+0.05)`：普通文本与按钮文字组合要求 ≥4.5:1，非文本边框/焦点指示组合记录并尽量 ≥3:1；计算脚本与原始结果 JSON 一并归档。
- 原型所有资源内联或本地相对引用，严禁引用任何 `http(s)` 外部字体、图标库或脚本 CDN。

#### 权威文档引用
- **API 契约**：无（纯视觉 token 阶段；组件文案与状态术语对照 [api-contract.md](../../../tech/api-contract.md) 数据字典保持一致）
- **技术架构**：[tech-arch.md](../../../tech/tech-arch.md) 10.2 节 NFR 3.3 行（对比度公式核验与 token 参考值）、15.1 节文件命名约定
- **环境事实**：[dev-info.md](../../../info/dev/dev-info.md) 1、5 节（技术栈与本地资源禁 CDN 约束）
- **项目规则**：[project-rules.md](../../../rules/project-rules.md) 2 节（三档模式、图片双模式、三色标记术语固定称谓）

### 实施步骤

1. 编写 token 表与 CSS 变量文件 `docs/prototype/styles.css`，整理 `docs/prototype/design-spec.md` 视觉章节初稿。
2. 编写 Python 对比度核算脚本计算全部文字/背景与关键 UI 边界组合，输出 JSON 与 Markdown 表格，对低于 4.5:1 的文字组合调整色值直至全部达标。
3. 制作 `docs/prototype/tokens.html` 组件样张页（色板、字体层级、按钮各态、分段控件、输入框错误态、chips、Alert、标记角标、抽屉/弹窗示意）。
4. 用 Chrome DevTools MCP 在隔离上下文（`isolatedContext`）打开本地原型文件，检查键盘 Tab 焦点顺序与可见性并截图归档。

### 技术输入与交付

- **输入产物**：冻结 [PRD v0.7](../../../prd/prd.md) 6.1/6.2 与 3.3 节、H-6 假设；[tech-arch.md](../../../tech/tech-arch.md) 10.2 节 NFR 3.3 承接结论
- **历史关联**：无（首轮开发，无既有旧版本功能或历史返工任务）
- **输出产物**：`docs/prototype/styles.css`、`docs/prototype/tokens.html`、`docs/prototype/design-spec.md`（视觉与 token 章节）、`docs/test/evidence/M1/M1-5A-r1/` 下对比度报告与截图（计划路径以代码格式列出，待本任务执行时创建）
- **对接阶段**：步骤 5A 后续原型任务（T-002/T-003）与步骤 5B 视觉冻结

### 验证与验收

> 实现前列计划，执行后补实际结果。验证按 [project-rules.md](../../../rules/project-rules.md) 与 [tech-arch.md](../../../tech/tech-arch.md) 的分层工具矩阵执行，必验项与阶段反馈按 `22-stage-gates.md` 验收分工区分。

| 验收内容与依据 | 必验或阶段反馈 | 前置条件与验证步骤 | 预期结果 | 工具或确认人 | 实际结果与判定 | 证据或补证动作 |
|---|---|---|---|---|---|---|
| 全部文本前景/背景 token 组合满足 WCAG AA ≥4.5:1（PRD 3.3 可访问性） | 必验（L1 技术） | 运行对比度脚本读取 token 色值表计算对比度，检查输出 JSON | 普通文本与按钮文字组合 100% ≥4.5:1，无未核算的硬编码文字色 | Agent（Python 脚本） | 已通过（L1 客观）：r2 修订后 contrast_check_r2.py 直接解析新版 styles.css 实跑 22/22 文本组合 ≥4.5:1，最低 5.91:1 | 报告 [contrast-report.md](../../../test/evidence/M1/M1-5A-r2/contrast-report.md) 与 [contrast-report.json](../../../test/evidence/M1/M1-5A-r2/contrast-report.json)，脚本位于 `docs/test/evidence/M1/M1-5A-r2/verification/contrast_check_r2.py` |
| 组件样张视觉方向符合现代浅色开发者工具基调（PRD 6.2） | 阶段反馈（L3 视觉） | 在 Chrome 隔离上下文打开 `tokens.html`，截图并在 1440×900 视口走查圆角、边框、间距与选中态 | 页面无外部网络请求、无样式错乱；分段选中态非仅靠颜色区分；焦点环清晰可见 | Agent 截图走查 + 用户 5A 验收 | 待用户确认（L3 视觉；Agent 已完成走查）：tokens.html 与主原型已按用户反馈放大字号、加入统一线性 SVG 图标与 5 类按钮层级，Agent 截图走查无外部请求与样式错乱，待用户确认视觉基调 | 样张 [tokens.html](../../../prototype/tokens.html)，截图 [r2-tokens-1440x2400.png](../../../test/evidence/M1/M1-5A-r2/screenshots/r2-tokens-1440x2400.png)；规格见 [design-spec.md](../../../prototype/design-spec.md) 第 1 章 |

- **验证步骤**：原型通过本地静态文件直接打开（`file://` 或临时只读静态服务动态端口，禁止占用 5180/18080），验证完成后关闭临时页与服务。
- **质量门控**：无 lint/单测要求（未进入 5C 工程）；执行 HTML 链接与本地资源引用扫描确认零外部 CDN；对比度脚本 exit 0。
- **验收标准**：
  - token 表与 CSS 变量完整覆盖 PRD 6.2 要求的色彩、字体、圆角、边框、阴影与间距维度。
  - 全部文本 token 组合对比度实测 ≥4.5:1，核算脚本与结果 JSON 已归档。
  - `tokens.html` 在隔离浏览器中正常渲染，键盘焦点可见，未引用外部 CDN 资源。
- **基线证据**：无（非重构任务；前置需求与架构基线为已验收 PRD v0.7 与 `M1-3-r2` 技术架构 v1.1）
- **证据落点**：计划统一归档至工作区持久目录 `docs/test/evidence/M1/M1-5A-r1/`（未被 `.gitignore` 忽略，本地持久保留；任务执行后回填实际存在的报告、日志与截图链接，不将长期证据只放在 `%TEMP%` 或 `.artifacts/`）

### 待验证线索

- 2026-12-24 待验证线索：浅灰蓝去噪覆盖（`rgba(100, 116, 139, 0.14)`）叠加在复杂网页原色背景上的角标可读性，需在 T-003 带真实文章样张的原型中实测确认；验证方式：Chrome 截图对比角标文字与底色。

### 风险与恢复

- **风险**：浅灰标记在彩色广告/图片背景上对比不足或角标过密遮挡正文。
- **兼容性**：无（新建原型文件，不影响既有文档与代码）。
- **回滚/恢复**：删除 `docs/prototype/` 下本任务新增文件即可完全回退，不涉及依赖或 Git 历史。
<a id="t-002"></a>
## 工作台总体布局、三输入区、工具栏与高级设置抽屉原型

任务 ID：T-002

### 目标与边界

#### 目标
固化 PRD 6.1 页面布局骨架、默认选中 URL 链接、主界面精简与高级参数抽屉收纳方案，明确各区域组件映射。

#### 范围内
- 顶部栏（Logo/名称/副标题、后端健康绿/红点徽标、内置示例入口、帮助弹层入口）单行紧凑布局
- 输入与工具条区：三输入分段控件 `URL 链接`（默认选中）/ `网页文件` / `粘贴 HTML` 各自完整控件与说明（编码下拉、内网开关安全说明、拖拽区、文件卡片、基准 URL 输入）
- 配置与对比工具条：来源摘要与字数、图片模式 `在线链接`/`本地下载`（默认在线）与帮助说明、内容模式三档（默认 `智能正文`）与简短可见说明、出处样式下拉、高级设置入口、导出主按钮/次按钮/目录直写与复制按钮
- 高级设置右侧抽屉原型（默认收起、打开后表单居中限宽 ~560px、基础/GFM/正确性/去噪分组折叠、`keepAllTabs` 默认关、`customCssSelectors` 输入框与顶部“恢复默认安全预设”按钮）

#### 范围外
- 不实现三段漏斗与左右对比细节、三色标记、点选交互（归 T-003）
- 不接真实后端 API 或真实 Turndown（5A 原型阶段）
- 不新增 PRD 之外的参数开关（不提前做 P1 深色主题、效率快捷键套件、Token 估算等）

#### 不变项（重构任务必填）
- 无（非重构任务）

### 技术方案

#### 影响位置
- **页面/组件/状态**：`docs/prototype/index.html`、`docs/prototype/styles.css`、`docs/prototype/design-spec.md`
- **服务端路由/服务/API**：无（表单字段名对照 API 契约标注于 `design-spec.md`）
- **数据模型/迁移/存储**：原型内模拟表单状态（纯前端静态原型 JS，不写 `localStorage` 真实业务数据）

#### 模块协作（新增模块或跨模块时按需填写）

用户打开工作台 → 顶部栏/输入分段区/工具条 → 触发输入切换与高级抽屉显隐 → 5B 状态细化（T-004）补充加载/错误/警告态 → 5C 组件拆分（T-028 `components/input/`、`components/toolbar/`）。

#### 实现说明

- 严格遵守 PRD 2.4 P0-4“主界面精简”：Turndown 原生参数、`linkReferenceStyle`（仅 `linkStyle=referenced` 时可用）与四个正确性开关全部收进高级抽屉，主工具条只保留图片模式、三档内容模式、出处下拉、导出与复制。
- `linkStyle=referenced` 切换联动 `linkReferenceStyle` 可用态、`codeBlockStyle=indented` 旁注“缩进块不支持语言标记”、关闭公式开关提示“复杂公式可能显示为网页纯文本”等 PRD 明确说明直接写在原型可见文案中。
- URL 输入框支持 Enter 触发主按钮（原型中演示焦点与点击反馈），内网开关复选框旁常驻安全说明文字；窄屏（<1280px）工具条分组换行但分段控件本身强制单行不换行。
- 在 `design-spec.md` 中登记每个区域到 5C 组件目录与 Radix Primitive 的映射表（例如 URL 输入区 → `components/input/UrlInputPanel.tsx` 等计划路径）。
- 高级设置抽屉原型包含自动去噪两个子开关项（悬浮与挂件过滤 `denoiseHiddenFloat`、特征与链接密度去噪 `denoiseFeatureDensity`，默认均开启）并标注其边界说明。

#### 权威文档引用
- **API 契约**：[api-contract.md](../../../tech/api-contract.md) 5.2/5.3/5.4 节（`forcedCharset`、`allowPrivate` 请求字段与编码枚举展示名）
- **技术架构**：[tech-arch.md](../../../tech/tech-arch.md) 7.1 节视图状态初值、10.1 节 P0-4 主界面精简行
- **环境事实**：[dev-info.md](../../../info/dev/dev-info.md) 1 节（Radix Primitives + Tailwind 方案、无多级路由）
- **项目规则**：[project-rules.md](../../../rules/project-rules.md) 2 节（三档模式中文称谓与取值、图片双模式称谓、出处样式 `metadataStyle` 取值）

### 实施步骤

1. 基于 T-001 `styles.css` 搭建 `docs/prototype/index.html` 顶部栏、输入分段区与工具条骨架，默认激活 `URL 链接` 与 `智能正文` 和 `在线链接`。
2. 实现三种输入模式的静态切换脚本与文件卡片示例、内网授权展开说明、错误输入红框示例。
3. 实现 Radix 对应的右侧抽屉原型（可用原生 `<dialog>` 或绝对定位 aside 模拟），放入全部高级参数分组与控件，表单容器限宽 560px 居中。
4. 编写 `design-spec.md` 布局与组件映射章节，在 Chrome 隔离上下文 1920×1080、1440×900、1280×800 与 900×800 视口截图检查溢出与换行。

### 技术输入与交付

- **输入产物**：T-001 设计 token 与样式基线；PRD 6.1/6.2/6.3 与 P0-1～P0-4 输入约束
- **历史关联**：无（首轮开发，无既有旧版本功能或历史返工任务）
- **输出产物**：`docs/prototype/index.html`（布局骨架与输入/工具条部分）、`docs/prototype/styles.css`（布局增量）、`docs/prototype/design-spec.md`（布局与组件映射章节）（计划路径以代码格式列出，待本任务执行时创建）
- **对接阶段**：T-003 对比区原型组装与步骤 5B 交互细化

### 验证与验收

> 实现前列计划，执行后补实际结果。验证按 [project-rules.md](../../../rules/project-rules.md) 与 [tech-arch.md](../../../tech/tech-arch.md) 的分层工具矩阵执行，必验项与阶段反馈按 `22-stage-gates.md` 验收分工区分。

| 验收内容与依据 | 必验或阶段反馈 | 前置条件与验证步骤 | 预期结果 | 工具或确认人 | 实际结果与判定 | 证据或补证动作 |
|---|---|---|---|---|---|---|
| 默认选中态与主界面精简符合 PRD 6.1 和 P0-4 配置分层 | 必验（L2 功能） | 打开 `index.html` 读取分段控件选中态与工具条可见控件清单 | 默认 `URL 链接`、`智能正文`、`在线链接`、`frontmatter` 选中；工具条无 Turndown 细节开关，全部在抽屉内 | Agent（DOM 断言脚本） | 已通过（L2 功能）：隔离环境实测默认 URL 链接 / 智能正文 / 在线链接 / Frontmatter 选中；工具条无 Turndown 细节参数（仅 1 个出处 select、0 个 Turndown checkbox），参数全部收纳在高级抽屉内 | 截图 [r2-hero-empty-1440x900.png](../../../test/evidence/M1/M1-5A-r2/screenshots/r2-hero-empty-1440x900.png) 与 [r2-hero-empty-1920x1080.png](../../../test/evidence/M1/M1-5A-r2/screenshots/r2-hero-empty-1920x1080.png)；断言归档于 [interaction-test-results.json](../../../test/evidence/M1/M1-5A-r2/interaction-test-results.json) |
| 抽屉限宽、窄屏适配与键盘可达满足 PRD 6.2/3.3 | 必验（L1 技术）+ 阶段反馈（L3 视觉） | 在 Chrome 隔离上下文分别设置 1920×1080、1440×900、1280×800、900×800 视口，键盘 Tab 遍历并截图 | 抽屉表单宽 ≤560px 居中；分段控件自身不换行；1280px 及以上三输入与主按钮无截断；900px 宽度工具条正常分组换行 | Agent（Chrome DevTools MCP 截图与 DOM 测量） | L1 客观项已通过：抽屉表单宽 ≤560px 居中且 display:none 关闭不占位、分段 flexWrap=nowrap、1920/1440/1280/900 四视口无横向溢出（1280/900 工具条整齐 2 行）、三输入切换与 linkStyle 联动通过；真实键盘 Escape 关闭抽屉且焦点归还 btn-open-drawer。L3 视觉体验部分待用户确认。 | 抽屉截图 [1440x900](../../../test/evidence/M1/M1-5A-r2/screenshots/r2-drawer-1440x900.png)、[1280x800](../../../test/evidence/M1/M1-5A-r2/screenshots/r2-drawer-1280x800.png)；窄屏空态 [900x800](../../../test/evidence/M1/M1-5A-r2/screenshots/r2-hero-empty-900x800.png)；键盘交叉验证 [keyboard-cross-check.json](../../../test/evidence/M1/M1-5A-r2/keyboard-cross-check.json)、溢出检查 [viewport-overflow-check.json](../../../test/evidence/M1/M1-5A-r2/viewport-overflow-check.json) |

- **验证步骤**：原型在 Chrome DevTools MCP 隔离上下文（无痕隔离 `isolatedContext`）中打开验证，结束关闭页签并清理上下文。
- **质量门控**：原型 HTML 无外部脚本/样式/字体请求；所有控件有可访问名称（文本标签或 `aria-label`）；对比度引用 T-001 已达标 token。
- **验收标准**：
  - 顶部栏、三种输入模式、工具条与高级设置抽屉全部在原型中可查看，默认选中项与 PRD 完全一致。
  - 抽屉表单最大宽度约 560px 且居中，含恢复默认按钮与全部分组开关，关闭后表单不残留占位挤压主区。
  - 四种规定视口截图归档且无横向溢出破版。
- **基线证据**：无（非重构任务；前置需求与架构基线为已验收 PRD v0.7 与 `M1-3-r2` 技术架构 v1.1）
- **证据落点**：计划统一归档至工作区持久目录 `docs/test/evidence/M1/M1-5A-r1/`（未被 `.gitignore` 忽略，本地持久保留；任务执行后回填实际存在的报告、日志与截图链接，不将长期证据只放在 `%TEMP%` 或 `.artifacts/`）

### 待验证线索

- 2026-12-24 待验证线索：1280×800 视口下工具条同时容纳来源摘要、图片模式+说明、三档模式+说明、出处下拉、高级设置、导出组与复制按钮可能出现单行拥挤；验证方式：T-002 1280px 截图实测，若超出允许工具条右侧分组换行（PRD 6.1 第 3 条允许窄屏分组换行）。

### 风险与恢复

- **风险**：工具条按钮与说明文字过多导致 1280px 宽度拥挤误点。
- **兼容性**：无。
- **回滚/恢复**：回退 `docs/prototype/index.html` 与样式增量即可，不影响生产环境。
<a id="t-003"></a>
## 左右对比、三色标记、点选操作条、漏斗弹层与确认弹窗交互原型

任务 ID：T-003

### 目标与边界

#### 目标
形成覆盖 PRD 核心用户流程的可点击工作台原型，作为 5A 整阶段视觉与交互草案验收载体。

#### 范围内
- 左右对比主区：50:50 可拖拽分隔条与等宽复位、左栏 `网页预览`/`HTML 源码` 与 `点选` 按钮、右栏 `Markdown 源码`（含 `已手动修改` 徽标与重置）/`渲染预览`
- 左栏 `仅看转换范围` 与 `标记已去噪区域` 开关（含 `raw-full` 无裁剪置灰说明）、同步滚动开关与可见说明
- 三色标记模拟展示（原色正文、浅灰蓝自动去噪带原因角标（含手输 CSS 导致的“手动 CSS 忽略”浅灰标记）、红色斜纹手动排除；锁定模式下锁定区外“未在选取范围内”提示）与点击浅灰仅弹说明、点击红色关联排除恢复的差异
- 点选模式单行浮条（`点选正文`/`点选排除` 默认正文、`↑ 扩大`/`↓ 缩小`、`撤销上次`/`全部重置`/`完成`）、排除 chips 行与工具条 `已锁定选取 ×` 徽标
- 三段式漏斗统计条（原始 → 转换源 → Markdown，差额标“范围/去噪裁减”与“转换差异”）及点击展开原因明细 Popover（含快捷切全文去噪/查看原网页对照入口）
- 手动修改覆盖确认弹窗（取消保留编辑 / 覆盖重转并保留临时副本说明）、导出确认弹窗（文件名输入、单 HTML 图片链接/Base64 选项）、“图片仍在下载中”选择弹窗、图片失败明细/重试面板、使用帮助弹层
- 初始空态（三输入引导 + 4 个内置示例卡片）与点选示例一键填充演示

#### 范围外
- 不在原型 iframe 内开启任何脚本（原型预览区域用静态内联示意或 `sandbox=""` srcdoc 静态片段演示，不演示真实 DOM 注入业务）
- 不实现真实点选命中算法、真实 Turndown 计算与真实文件下载（归 5C）
- 不合并 5A 与 5B 验收（标准路径 5A 独立验收）

#### 不变项（重构任务必填）
- 无（非重构任务）

### 技术方案

#### 影响位置
- **页面/组件/状态**：`docs/prototype/index.html`、`docs/prototype/app.js`、`docs/prototype/styles.css`、`docs/prototype/design-spec.md`
- **服务端路由/服务/API**：无
- **数据模型/迁移/存储**：原型内置演示数据常量（仅驻留原型页面内存）

#### 模块协作（新增模块或跨模块时按需填写）

用户在原型中走通“URL 输入 → 对比查看 → 点选纠偏/三色核对 → 漏斗归因 → dirty 确认 → 导出确认”动作链 → 形成 5A 主流程草案 → 供 5B 状态矩阵细化（T-004）与沙箱/点选契约核对（T-006）使用。

#### 实现说明

- 原型中展示的 iframe 外观框严格按 `sandbox` 红线标注说明（原型不渲染可执行脚本）；覆盖标记用父容器绝对定位层模拟，标注“不插入 iframe 内部 DOM、不修改原网页盒模型”的 5C 实现意图。
- 明确演示浅灰标记点击只出找回说明 Popover（切模式/解除锁定/删排除规则）而不直接改内容，红色标记或 chip `×` 才触发排除恢复，且点选开启期间隐藏或禁用不适用的“仅看转换范围”状态显示。
- `onlyInScope` 默认开启、同步滚动默认关闭、`markRemoved` 默认开启（H-4/H-16）；点选开启自动展示完整原网页并在操作条注明退出后恢复原 `onlyInScope`。
- 内置示例在空态展示 4 张卡片（普通代码表格文章、任务列表引用、广告浮窗懒加载去噪、公式+多 Tab 行号+折叠 FAQ+媒体占位），与 PRD P0-8 规则一一对应。
- 三色标记图例与 5B 契约 `RemovedRegion.category` 对齐：仅点选排除（`manual`）为红色斜纹可恢复；手输 CSS（`manual-css`）为浅灰“手动 CSS 忽略”提示到高级设置编辑；其余自动去噪/范围外（含 `outside-lock`/`scope`/`hidden`/`float`/`feature`/`link-density`/`structure`）为浅灰原因角标。

#### 权威文档引用
- **API 契约**：[api-contract.md](../../../tech/api-contract.md) 数据字典（`QualityWarning` 文案与 `action` 按钮语义，含 `switch-to-file`/`view-original`/`unlock`/`clear-invalid-selectors`）
- **技术架构**：[tech-arch.md](../../../tech/tech-arch.md) 第 7 章（7.1 视图状态、7.2 三色标记语义与覆盖层、7.3 点选状态机与操作条）
- **环境事实**：[dev-info.md](../../../info/dev/dev-info.md) 3 节（`components/compare/`、`picker/`、`export/`、`feedback/` 计划组件目录）
- **项目规则**：[project-rules.md](../../../rules/project-rules.md) 2、4 节（三色语义术语、沙箱禁 `allow-scripts` 与禁 `allow-scripts`+`allow-same-origin` 并存）

### 实施步骤

1. 在 `index.html` 补齐左右对比主区、漏斗统计条、排除 chips 行与锁定徽标，使用 `position:relative` 覆盖容器展示三色标记样例。
2. 编写 `app.js` 原型交互：分栏拖拽与等宽复位、左右视图切换、点选模式进入/子模式切换/模拟点选高亮与粒度提示/撤销/重置/完成退出、浅灰说明弹层。
3. 补齐 dirty 覆盖确认、导出确认（含单 HTML Base64 选项与文件名输入）、图片下载中提示、失败明细面板与帮助弹层，以及空态 4 示例一键填充。
4. 在 `design-spec.md` 汇总主流程交互草案、组件清单与 5B 待细化点清单；在 Chrome 隔离上下文逐流程点击走查并截图（含 1280×800 与 1920×1080）。

### 技术输入与交付

- **输入产物**：T-001 样式 token 与组件样张；T-002 页面骨架、输入区与抽屉原型；PRD 6.1/6.3 与 P0-6/P0-7/P0-9/P0-10 规则
- **历史关联**：无（首轮开发，无既有旧版本功能或历史返工任务）
- **输出产物**：`docs/prototype/index.html`（完整 5A 原型页）、`docs/prototype/app.js`、`docs/prototype/design-spec.md`（5A 完整版）、`docs/test/evidence/M1/M1-5A-r1/` 全流程走查截图与记录（计划路径以代码格式列出，待本任务执行时创建）
- **对接阶段**：步骤 5B 前端调整完善（T-004～T-006）

### 验证与验收

> 实现前列计划，执行后补实际结果。验证按 [project-rules.md](../../../rules/project-rules.md) 与 [tech-arch.md](../../../tech/tech-arch.md) 的分层工具矩阵执行，必验项与阶段反馈按 `22-stage-gates.md` 验收分工区分。

| 验收内容与依据 | 必验或阶段反馈 | 前置条件与验证步骤 | 预期结果 | 工具或确认人 | 实际结果与判定 | 证据或补证动作 |
|---|---|---|---|---|---|---|
| 原型覆盖 PRD 6.1 全部区域与 6.3 五条关键流程的可视路径（P0-6/P0-8/P0-10 主流程草案） | 必验（L2 功能） | 在 Chrome 隔离上下文按 PRD 6.3 流程 1～5 依次点击原型控件，记录每步可见状态变化 | 五条流程均可在原型中找到明确入口、反馈与结果展示，无死按钮或断链入口 | Agent（Chrome DevTools MCP 交互与截图） | 已通过（Agent L2 实测）：严格按 PRD 6.3 原文流程 1～5 依次点击验证全部通过——流程1 URL 加载变取消/正在抓取提示/取消保留旧果/成功后右栏与漏斗更新/内网红条含跳转按钮；流程2 点选先锁正文大框再点选排除杂质、撤销/chip×恢复、全部重置留手输 CSS、Esc 恢复原 onlyInScope；流程3 失败提示跳转文件页/全页松开以解析网页文件遮罩/真实文件选择与 drop 出文件卡片刷新；流程4 抽屉调参实时本地重算右栏与漏斗、preset 自动变 custom、显示已实时应用提示且 dirty 取消原子回滚；流程5 本地下载实时写 images/ 且渲染预览显示本地图、取消显示契约原文提示与重试继续、明细重试与二次确认移除、导出 ZIP 确认。自动化 76/76 布尔断言全过 | 完整机器可读结果 [interaction-test-results.json](../../../test/evidence/M1/M1-5A-r2/interaction-test-results.json)（流程1～5 分项布尔结果）与真实键盘交叉验证 [keyboard-cross-check.json](../../../test/evidence/M1/M1-5A-r2/keyboard-cross-check.json)；流程截图 [对比态](../../../test/evidence/M1/M1-5A-r2/screenshots/r2-work-main-1440x900.png)、[三色](../../../test/evidence/M1/M1-5A-r2/screenshots/r2-marks-1440x900.png)、[点选](../../../test/evidence/M1/M1-5A-r2/screenshots/r2-picker-1440x900.png)、[取消提示](../../../test/evidence/M1/M1-5A-r2/screenshots/r2-cancelled-1440x900.png) |
| 三色标记语义与沙箱视觉说明准确（P0-6 用例 5/6/7、P0-10 安全约束的草案承接） | 必验（L1 技术） | 检查原型中浅灰/红标/区外标记样式与点击行为、点选浮条按钮可用态，检索原型 DOM 无 `allow-scripts` | 浅灰点击仅出说明、红标与 chip 关联排除恢复；锁定区外有“未在选取范围内”示意；原型任何 iframe 均无 `allow-scripts` | Agent（脚本断言 + 截图） | 已通过（L1 技术）：三色与契约 9 个 category 枚举对齐——manual 红斜纹点击恢复排除、manual-css 浅灰提示去高级设置、其余浅灰类别点击只出说明 Popover 不改内容；锁定区外有锁定框与未在选取范围说明；any iframe 任何时刻均无禁脚本权限标志；onlyInScope=true 沙箱为严格空值，点选/完整标记切为可读同源沙箱且带 CSP script-src none；同源沙箱下覆盖层随 iframe 滚动精准跟随（滚动 100px 角标同步位移 100px） | 断言记录于 [interaction-test-results.json](../../../test/evidence/M1/M1-5A-r2/interaction-test-results.json)（含三色/沙箱/滚动跟随与安全字面断言），规格见 [design-spec.md](../../../prototype/design-spec.md) 第 3.2～3.3 节 |
| 整体视觉质感、信息密度与文案可读性符合用户预期 | 阶段反馈（L3 业务/体验） | 在 1920×1080、1440×900、1280×800 截图审阅后随 5A 验收摘要提交用户确认 | 用户确认布局方向、色彩基调与交互草案，或给出具体修改意见 | 用户（L3 验收） | 待用户确认（L3 视觉体验）：已针对用户 r1 反馈完成重做（放大字号、降信息密度、主次与功能图标区分、命令台整合与缩略图示例画廊空态），Agent 已对 1920/1440/1280/900 多视口与全流程截图完成 3 轮走查微调，现提交用户审阅 | 预览入口：直接打开 [index.html](../../../prototype/index.html) 与 [tokens.html](../../../prototype/tokens.html)；截图 [1920 空态](../../../test/evidence/M1/M1-5A-r2/screenshots/r2-hero-empty-1920x1080.png)、[1440 空态](../../../test/evidence/M1/M1-5A-r2/screenshots/r2-hero-empty-1440x900.png)、[dirty 弹窗](../../../test/evidence/M1/M1-5A-r2/screenshots/r2-modal-dirty-1440x900.png)、[导出弹窗](../../../test/evidence/M1/M1-5A-r2/screenshots/r2-modal-export-1440x900.png) |

- **验证步骤**：使用 Chrome DevTools MCP 新建 `isolatedContext` 隔离浏览器上下文（不加载用户浏览器插件与缓存）验证，验证结束关闭页面并销毁隔离上下文。
- **质量门控**：原型无外部 CDN 请求；无未捕获 JS 异常（检查 console）；iframe 相关标记说明不出现 `allow-scripts`；`design-spec.md` 相对链接有效。
- **验收标准**：
  - 5A 原型完整呈现 PRD 6.1 六块区域与 6.3 五条关键交互流程，且默认状态（URL 输入、智能正文、在线链接、仅看转换范围开、同步滚动关）正确。
  - 三色标记、点选浮条、漏斗说明、dirty/导出/下载中确认弹窗与 4 内置示例空态均可交互演示。
  - `design-spec.md` 清晰记录页面结构、组件映射、交互草案和需 5B 细化的事项清单。
- **基线证据**：无（非重构任务；前置需求与架构基线为已验收 PRD v0.7 与 `M1-3-r2` 技术架构 v1.1）
- **证据落点**：计划统一归档至工作区持久目录 `docs/test/evidence/M1/M1-5A-r1/`（未被 `.gitignore` 忽略，本地持久保留；任务执行后回填实际存在的报告、日志与截图链接，不将长期证据只放在 `%TEMP%` 或 `.artifacts/`）

### 待验证线索

- 2026-12-24 待验证线索：点选操作条（子模式分段 + 提示文案 + ↑/↓ 按钮 + 撤销/重置/完成共 6 组元素）在 1280px 半栏（约 620px）内能否单行放下；验证方式：T-003 在 1280×800 视口实测浮条宽度，超出则在 5B 收敛提示文案为短句（PRD 允许提示简短化但不减可见按钮）。
- 2026-12-24 待验证线索：浅灰蓝覆盖层叠加在复杂原网页上的视觉干扰程度；验证方式：在含彩色侧栏的原型样例上截图供 5A 用户视觉确认。

### 风险与恢复

- **风险**：点选浮条在半栏宽度下折行遮挡网页内容，或三色角标过密影响核对体验。
- **兼容性**：无（原型资产独立演进，不改动已验收 PRD 与架构）。
- **回滚/恢复**：将 `index.html`、`app.js`、`styles.css` 回退至 T-002 后快照或移除新增节点即可。

---
## 阶段完成结果

> 阶段完成时只记录实际产出与偏差；任务状态和阶段验收结论统一写入 [project-progress.md](../../project-progress.md)。

- **实际产出**（对应 `M1-5A-r3` 修订版，唯一权威设计入口为 `docs/prototype/index.md`）：
  - 唯一权威设计入口：[index.md](../../../prototype/index.md)
  - 可交互工作台原型与交互逻辑：[index.html](../../../prototype/index.html)、[app.js](../../../prototype/app.js)（**r3 未改动 app.js**）
  - Token 与样式源、组件样张：[styles.css](../../../prototype/styles.css)、[tokens.html](../../../prototype/tokens.html)
  - 规格详表（由入口引用）：[design-spec.md](../../../prototype/design-spec.md)
  - 持久验证证据：`docs/test/evidence/M1/M1-5A-r3/`（对比度报告、76/76 全流程断言 JSON（两轮连续通过）、真实键盘交叉验证 JSON、全状态视口溢出检查 JSON、15 张多状态高清截图、排障探针脚本与提交快照；`M1-5A-r1` / `M1-5A-r2` 历史证据与快照未改动保留备查）。
- **r3 修订范围**（用户指令“布局和UI再调整美化一下，比现在好看100倍，做点设计美感，不要AI味”）：仅 `styles.css` 视觉层重写 + `index.html` 4 处装饰性结构（版本标记、`SAMPLES·04` 基准线行、分栏 `01/02` 铭牌序号、导出格 `tb-export` class）+ `tokens.html` 样张同步；冻结 PRD 6.2 token、全部交互契约与 `app.js` 零改动。视觉方案为「技术图纸 / 精密仪器面板」：图纸网格画布、等宽编号体系、刻度尺工具条、导出动作区着色、画廊卡悬停强调条、一次性错峰入场动效、细滚动条与全局精修（详见 `design-spec.md` 1.1）。
- **方案偏差**（相对步骤 4 任务卡约定的非语义性实现与原型边界说明）：
  1. 原型文件落点沿用已验收任务卡的 `docs/prototype/` 根目录；为落实 `6-frontend-rules.md` 的“唯一权威设计入口”，以 `docs/prototype/index.md` 为唯一入口，`design-spec.md` 作为其引用详表。
  2. r3 起抽屉/弹窗/Toast 增加**一次性**入场动效（抽屉用 `right` 位移滑入而非 `transform`，规避动画期亚像素宽度抖动；弹窗上升缩放、Toast 上浮），全部受 `prefers-reduced-motion` 全局归零，无闲置循环动画；`display:none` ↔ `display:flex` 即时显隐与焦点归还行为不变。
  3. 原型为演示三色对齐与点选命中，在可读同源沙箱（仅允许同源访问、禁脚本且带 CSP）下由父页面读取矩形画覆盖层，鼠标捕获在父容器捕获层模拟穿透命中；5C 正式版按架构在可读 iframe 文档内直接监听并统一 `cleanups`。
  4. 原型参数重算与 Turndown 输出采用内置内容块模板模拟（能真实反映列表符/标题/代码围栏/图片/链接/GFM 开关等参数差异），不引入真实 Turndown 或调用后端 API（严格遵循 T-003 范围外约束）。
  5. 原无头截图工具 `--virtual-time-budget` 会导致 iframe 子文档光栅化不全，r2 起改用自写纯标准库 CDP WebSocket 工具（`screenshot_cdp.py`）在真实时间等待加载完成后截图，保证截图与真实浏览器一致；r3 复用该工具并将其复制到 r3 证据目录（r2 目录保持只读）。
- **r3 版式回归教训（供 5B/5C 直接复用，已写入 design-spec 2.2 红线）**：1440 下工具条 5 单元与三段漏斗均为**贴边单行**（内容约 1356px / 1319px，可用约 1394px），首版新增的漏斗阶段序号与加宽内边距使其换行（漏斗 2 行、工具条导出格掉行），在 3 条通知堆叠的全流程状态下把左右分栏挤压到左栏 iframe 高度为 0，导致点选 `elementFromPoint` 命中断言失败 2 项；通过 A/B 对照（换回 r2 快照文件复跑）定位后，撤回漏斗序号、恢复 r2 度量并收紧单元格内边距，最终几何与 r2 完全一致（工具条 84/149px、iframe 91px ≥ r2 的 89px），76/76 两轮连续通过。另发现抽屉 transform 滑入动画会造成子元素宽度 1/64px 抖动（偶发 560.0156 > 560 触发断言失败），改为 `right` 位移动画后宽度恒定精确。
- **外溢发现**：5A 原型中发现的通用 CSS `[hidden]` 需防 `display:flex` 覆盖、跨源沙箱 `contentWindow` 不可直接绑监听、iframe 滚动需重算覆盖层坐标、**贴边单行布局的宽度预算必须留缓冲并纳入回归**等经验已在 `design-spec.md` 与代码中落实，可供 5C 借鉴。
- **遗留项**：无阻断性技术遗留；L3 视觉/体验确认（T-001 第 2 行、T-002 第 2 行混合 L3、T-003 第 3 行）待用户审阅拍板；12 类状态矩阵的字段级细化与 `zod` 契约核对按计划在 5B（`T-004`～`T-006`）完成。
- **验收摘要**：
  - 提交修订：`M1-5A-r3`（承接 `M1-5A-r2` 待验收期间用户的进一步美化指令，在 5A 内完成的第三轮修订提交）
  - 固定基线：冻结 PRD v0.7（SHA256 `5d0668b3…0480` 未变）、`tech-arch.md` v1.1、`api-contract.md` v1.1、技能基线 `general-1.71.8` 与本地 Git 提交基线 `0dbe0f56b6665746da62675c4ec79bdd8a60fcd6`。
  - 范围与产出：修订 `docs/prototype/`（styles.css / index.html / tokens.html / index.md / design-spec.md）、STEP-5A 记录与 `project-progress.md`，证据存于 `docs/test/evidence/M1/M1-5A-r3/`；未进入 5B、未写 `web/` 生产代码。Git：5A 证据与原型由 `c9268d3` 本地入库（测试截图 PNG 按 `.gitignore` 排除不入库），验收登记另行本地提交，未执行 `git push`。
  - 关键证据：对比度 22/22 ≥4.5:1（最低 5.91:1）；PRD 6.3 原文流程 1～5 自动化 **76/76 断言两轮连续通过**；MCP 隔离上下文真实 `press_key` Escape 键盘交叉验证通过且 console 0 error/warn；4 视口空态 + 12 项状态/样张共 16 项全部零横向溢出；15 张截图逐张走查。
  - 未验证与风险：原型用模拟数据演示（未接真实后端抓取与 Turndown、导出模拟不写盘）；12 类完整状态矩阵的字段级契约与 `zod` 细化归 5B 范围。
  - 结论：`M1-5A-r3` 于 2026-12-24 23:55（UTC+8）经用户 L3 视觉验收**通过**，步骤 5A 标记已完成/已通过（`M1-5A-r1` 未通过与 `M1-5A-r2` 被取代记录保留备查）；验收通过同轮授权检查并提交 evidence 文本文件（文本证据入库提交 `c9268d3`，测试截图 PNG 按 `.gitignore` 排除）。
  - 正式验收记录链接：[project-progress.md 中 M1-5A-r3](../../project-progress.md#m1-5a-r3)
- **关联记录**：PRD [prd.md](../../../prd/prd.md)、技术架构 [tech-arch.md](../../../tech/tech-arch.md)、API 契约 [api-contract.md](../../../tech/api-contract.md)、进度 [project-progress.md](../../project-progress.md)；本轮为验收反馈修订（非独立 CHG），未新建 Bug 单。
