# Web2MD 前端原型与唯一权威设计入口（M1）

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
