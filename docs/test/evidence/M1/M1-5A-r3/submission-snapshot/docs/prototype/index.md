# Web2MD 前端原型与唯一权威设计入口（M1）

> 本文件是 Web2MD 工作台在 5A/5B 阶段的**唯一权威设计入口**（依据 `6-frontend-rules.md`「设计依据与工具选择」与「原型设计输出要求」登记）。各材料通过链接引用本入口或由其引用，不多头维护正文。
> 当前有效设计版本：**`M1-5A-r3`**（因用户对 `M1-5A-r2` 提出“原型设计的布局和UI再调整美化一下，比现在好看100倍，做点设计美感，不要AI味”而在 5A 内完成的第三轮视觉修订）。`M1-5A-r1` / `M1-5A-r2` 的历史记录与不可变快照保留备查，进度与验收结论以 [project-progress.md](../plan/project-progress.md) 为准。

## 1. 权威载体与引用材料索引

| 角色 | 载体路径（相对本目录） | 说明 |
|---|---|---|
| **工作台交互原型（主试用入口）** | [index.html](index.html) | 完整可点击原生 HTML/CSS/JS 代码原型：统一命令台、图标化 Tab、眉标分组工具条、横跨双栏缩略图示例空态、左右对比/三色标记/点选、抽屉调参与完整弹窗演示；r3 增加图纸网格画布、等宽编号（Tab/眉标/分栏铭牌）、刻度尺工具条、导出动作区着色、画廊卡悬停强调条与一次性错峰入场动效 |
| 设计 Token 与组件样张 | [tokens.html](tokens.html) | 新字号阶梯、22 组达标配色、5 类按钮层级、分段、表单错误态、实色角标与 Radix 映射样张；r3 增设「仪器化细节样张」（序号眉标、基准线、铭牌序号、仪表面读数） |
| 样式源与 Token 变量 | [styles.css](styles.css) | 全部设计 Token（CSS 自定义属性）与组件样式唯一实现源（r3 含 `--index-ink`、图纸网格与动效 keyframes） |
| 原型交互脚本 | [app.js](app.js) | 原型状态机与事件逻辑（契约字段同名、PRD 6.3 原文五条流程、沙箱矩阵、覆盖层滚动跟随、dirty 原子保护）；**r3 未改动** |
| **交互与视觉规格详表（本入口引用）** | [design-spec.md](design-spec.md) | 设计方向（r3 技术图纸 / 精密仪器面板）、用户反馈对策、Token 与对比度结论、模块分区与断点实测（含宽度预算红线）、PRD 6.3 五条流程映射、9 枚举三色表、5C 组件映射与 5B 待细化清单 |

## 2. 设计基调与主路径速览

- **视觉基调**：技术图纸 / 精密仪器面板（严格遵守 PRD 6.2 浅色 token 与圆角约束，阴影仅抽屉与弹窗）——图纸网格画布、等宽编号体系（`01·` 眉标、分栏 `01/02` 铭牌、`SAMPLES · 04` 基准线注记）、刻度尺工具条、浅靛蓝导出动作区、画廊卡悬停顶强调条；字号保持 r2 放大档（主输入 15px、标准按钮 13.5px、编辑器 14px、空态标题 25px）。
- **主路径**：三输入（URL 默认 / 网页文件 .mhtml/.zip / 粘贴 HTML）→ 自动进入智能正文转换与左右对照、三段漏斗五指标核对 → 需纠偏时开启「点选」（先锁正文大框再排杂质）或关闭「仅看转换范围」查看三色标记（浅灰只说明、红斜纹恢复）→ 导出 `.md` / `.html` / 离线 `.zip`。
- **快速体验建议**：
  1. 打开页面直接点下方任一张示例缩略图卡（推荐第 3 张「广告浮窗与懒加载去噪」）进入对比视图；
  2. 取消左栏「仅看转换范围」查看三色标记，点击浅灰角标看原因说明（不改内容），点击「点选」排除正文里的橙色推广卡片产生红标再点红标恢复；
  3. 点「高级设置」修改列表符号或标题样式，观察右栏实时本地重算与「已实时应用」提示；
  4. 切「图片处理 → 本地下载」观察右栏实时出现 `images/` 本地路径，点进度旁「取消」查看契约取消提示与「重试继续」。

## 3. 快捷 URL hash 预览参数

直接拼在 `index.html` 后（例如 `index.html#marks=1`）：`#demo=1`（对比完成态）、`#marks=1`（三色对照）、`#pick=1`（点选模式）、`#drawer=1`（高级抽屉）、`#modal=dirty` / `#modal=export` / `#modal=help`（对应弹窗）、`#offline=1`（后端离线降级）、`#cancelled=1`（图片取消契约提示）。

## 4. 验证与证据链接（持久归档目录 `docs/test/evidence/M1/M1-5A-r3/`）

- **对比度核算**：[contrast-report.md](../test/evidence/M1/M1-5A-r3/contrast-report.md) 与 [contrast-report.json](../test/evidence/M1/M1-5A-r3/contrast-report.json)（`contrast_check_r3.py` 实跑 22/22 文字组合 ≥4.5:1，最低 5.91:1）。
- **全流程自动化交互结果**：[interaction-test-results.json](../test/evidence/M1/M1-5A-r3/interaction-test-results.json)（独立临时 `user-data-dir` 隔离 headless Chrome，严格按 PRD 6.3 原文流程 1～5 + 回归项共 **76/76 布尔断言，连续两轮全部通过**）。
- **真实键盘与隔离上下文交叉验证**：[keyboard-cross-check.json](../test/evidence/M1/M1-5A-r3/keyboard-cross-check.json)（Chrome DevTools MCP `isolatedContext` 内真实 `press_key` Escape 退出点选恢复 `onlyInScope`、关闭抽屉焦点归还 `btn-open-drawer`，console 0 error/warn）。
- **多视口与全状态横向溢出实测**：[viewport-overflow-check.json](../test/evidence/M1/M1-5A-r3/viewport-overflow-check.json)（1920×1080、1440×900、1280×800、900×800 空态 + 对比/三色/点选/抽屉/三弹窗/离线/取消/样张共 16 项全部 `scrollWidth − innerWidth = 0`；工具条 1440 单行 84px、1280/900 两行 149px 与 r2 一致）。
- **高清截图目录**（`docs/test/evidence/M1/M1-5A-r3/screenshots/`）：空态 4 视口、`r3-work-main`（对比态 2 视口）、`r3-marks`、`r3-picker`、`r3-drawer`（2 视口）、`r3-modal-dirty` / `r3-modal-export` / `r3-modal-help`、`r3-offline`、`r3-cancelled`、`r3-tokens` 共 **15 张 PNG**，Agent 已逐张走查。
- **r3 回归排障留痕**：`verification/` 内含带探针的调试套件与 A/B 对照记录（详见 STEP-5A r3 执行记录）。

## 5. 设计依据与工具留痕

- 设计依据：冻结 PRD v0.7 第 3.3、6.1～6.4 与 P0-1～P0-10、已验收 `tech-arch.md` v1.1 与 `api-contract.md` v1.1、`project-rules.md`。
- 工具链：本次 `M1-5A-r3` 按用户指定经 `trae-remote-official:trae-capabilities` 插件的 `plugin-discovery` 能力检索（结论：最佳匹配的「前端设计工具集 UICraft」「前端设计 frontend-design」均已安装，无需新增安装），并加载 `trae-remote-official:frontend-design` skill 指导“去 AI 味”视觉方向；实现采用原生 HTML/CSS/JS 代码原型（沿用 `STEP-5A.md` 已验收路径 `docs/prototype/`），**未改动 app.js、未写 `web/` 生产代码、未执行 Git 提交**。
