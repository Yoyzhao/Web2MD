# Web2MD 前端原型与唯一权威设计入口（M1）

> 本文件是 Web2MD 工作台（单页工作台）在 5A/5B 阶段的**唯一权威设计入口**（依据 `6-frontend-rules.md`「设计依据与工具选择」与「原型设计输出要求」登记；各材料通过链接引用，不多头维护正文）。
> 文件落点说明：因已验收的 `docs/plan/tasks/M1/STEP-5A.md` 明确约定原型文件位于 `docs/prototype/` 根下（`index.html`、`tokens.html`、`styles.css`、`app.js`），本目录沿用该已验收路径；M1 仅有单一工作台页面，不拆多页面目录。
> 当前阶段状态：5A 原型设计已完成并提交 `M1-5A-r1` 用户验收（任务进度与正式验收结论以 [project-progress.md](../plan/project-progress.md) 为准）。

## 1. 权威载体与引用材料索引

| 角色 | 载体路径（相对本目录） | 说明 |
|---|---|---|
| **工作台交互原型（主入口）** | [index.html](index.html) | 完整可点击原生 HTML/CSS/JS 代码原型（零外部 CDN、不接真实后端/Turndown、用内存模拟数据演示主路径） |
| 设计 Token 与基础组件样张 | [tokens.html](tokens.html) | 色彩、字体、按钮、分段、表单、Alert、三色标记、抽屉/弹窗外观样张与 Radix 映射 |
| 样式 Token 源 | [styles.css](styles.css) | CSS 自定义属性 token（色彩/字号/间距/圆角/边框/阴影/焦点环）与基础组件类，5C 直接映射 Tailwind `@theme` |
| 原型交互脚本 | [app.js](app.js) | 原型内存态交互（视图切换、抽屉、点选模拟、标记弹层、确认弹窗等），不写入 `localStorage` |
| **详细设计规格与映射（引用材料）** | [design-spec.md](design-spec.md) | Token 与对比度表、页面骨架与分区、视觉层级与响应式策略、组件映射与复用、状态覆盖说明、5B 待细化清单 |

## 2. 主路径与关键交互速览（供评审快速定位）

- **主路径**：三输入（URL 默认 / 网页文件 / 粘贴 HTML）→ 智能正文转换 → 左栏源预览对照右栏 Markdown 与三段漏斗 → 需要纠偏时切「点选」（正文单选锁定 / 排除栈）或取消「仅看转换范围」看三色标记 → 导出 `.md` / `.html` / 离线 ZIP。
- **快捷演示链接参数**（直接拼接在 `index.html` 后）：`#demo=1`（转换视图）、`#marks=1`（三色标记视图）、`#pick=1`（点选模式）、`#drawer=1`（高级抽屉）、`#modal=dirty` / `#modal=export` / `#modal=help`（各弹窗）。
- **沙箱与安全说明**：原型中沙箱切换真实演示了矩阵规则——默认 `onlyInScope=true` 用 `sandbox=""` 纯净预览；点选或完整原网页+标记开启时切换为 `sandbox="allow-same-origin"`（仅以替换 iframe 节点模拟 React `key` 重建，且任何时刻绝不出现 `allow-scripts`）。原型覆盖标记绘制在父页面覆盖容器（不修改被预览网页样式），点选捕获在原型父容器层模拟鼠标穿透命中（5C 正式版直接在可读沙箱 iframe 文档内挂捕获监听）。

## 3. 验证与证据链接（随阶段推进更新）

- 对比度核算报告：[contrast-report.md](../test/evidence/M1/M1-5A-r1/contrast-report.md)（20/20 组合 ≥4.5:1，最低 5.91:1；配套 JSON 同目录）
- 5A 验收记录与不可变快照：见 [project-progress.md](../plan/project-progress.md) 中 `M1-5A-r1` 与 `docs/test/evidence/M1/M1-5A-r1/submission-snapshot/`

## 4. 设计依据与工具留痕（一次记录）

- **设计来源**：冻结 [PRD v0.7](../prd/prd.md) 第 6.1/6.2/6.3 节、3.3 节可访问性与 H-4/H-6/H-11/H-14～H-17；已验收 [tech-arch.md](../tech/tech-arch.md) 第 7 章与 10.2 节 NFR 3.3 行；[api-contract.md](../tech/api-contract.md) 数据字典枚举与字段；[project-rules.md](../rules/project-rules.md) 术语与沙箱红线。
- **实际调用工具与用途**：原生 HTML/CSS/JS 手写代码原型（不引入额外设计依赖）；Python 脚本 `contrast_check.py` 核算 W3C 对比度；独立临时 `--user-data-dir` 的 Chrome（`--headless=new`）批量落盘视口截图；Chrome DevTools MCP 在 `isolatedContext`（隔离无缓存上下文）中执行真实点击、键盘 Tab/Enter 交互与 DOM/console 断言。
- **采纳说明**：`index.md` 为唯一权威设计入口，`design-spec.md` 为其引用的规格详表，`index.html` 为可交互等价原型载体。
