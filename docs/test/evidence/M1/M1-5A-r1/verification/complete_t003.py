# -*- coding: utf-8 -*-
"""完成 T-003 设计规格、index.md、STEP-5A 验证结果回填与进度收尾（提交验收态）。"""
from pathlib import Path
import hashlib
import sys

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))
import progress_helper_5a as h
import fill_step_verification as fv

ROOT = Path(r"E:\Desktop\Workspace2\Web2MD")

# ---------- 1. design-spec.md 补 T-003 章节 ----------
spec_p = ROOT / "docs/prototype/design-spec.md"
spec = spec_p.read_text(encoding="utf-8")
t003_sec = """## 3. 左右对比、三色标记、点选、漏斗与弹窗规格（T-003）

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
"""
assert "<!-- SECTION-T003 -->" in spec
spec = spec.replace("<!-- SECTION-T003 -->", t003_sec, 1)
spec_p.write_text(spec, encoding="utf-8")

# ---------- 2. 更新 index.md ----------
idx_p = ROOT / "docs/prototype/index.md"
idx = idx_p.read_text(encoding="utf-8")
idx = idx.replace("当前阶段状态：5A 原型设计中（任务进度与正式验收结论以 [project-progress.md](../plan/project-progress.md) 为准）。",
                  "当前阶段状态：5A 原型设计已完成并提交 `M1-5A-r1` 用户验收（任务进度与正式验收结论以 [project-progress.md](../plan/project-progress.md) 为准）。")
old_evid = "## 2. 验证与证据链接（随阶段推进更新）\n\n- 对比度核算报告：[contrast-report.md](../test/evidence/M1/M1-5A-r1/contrast-report.md)（配套 JSON 同目录）\n- 浏览器隔离环境与截图证据目录：`docs/test/evidence/M1/M1-5A-r1/`（`screenshots/` 存各视口截图）"
new_evid = """## 2. 主路径与关键交互速览（供评审快速定位）

- **主路径**：三输入（URL 默认 / 网页文件 / 粘贴 HTML）→ 智能正文转换 → 左栏源预览对照右栏 Markdown 与三段漏斗 → 需要纠偏时切「点选」（正文单选锁定 / 排除栈）或取消「仅看转换范围」看三色标记 → 导出 `.md` / `.html` / 离线 ZIP。
- **快捷演示链接参数**（直接拼接在 `index.html` 后）：`#demo=1`（转换视图）、`#marks=1`（三色标记视图）、`#pick=1`（点选模式）、`#drawer=1`（高级抽屉）、`#modal=dirty` / `#modal=export` / `#modal=help`（各弹窗）。
- **沙箱与安全说明**：原型中沙箱切换真实演示了矩阵规则——默认 `onlyInScope=true` 用 `sandbox=""` 纯净预览；点选或完整原网页+标记开启时切换为 `sandbox="allow-same-origin"`（仅以替换 iframe 节点模拟 React `key` 重建，且任何时刻绝不出现 `allow-scripts`）。原型覆盖标记绘制在父页面覆盖容器（不修改被预览网页样式），点选捕获在原型父容器层模拟鼠标穿透命中（5C 正式版直接在可读沙箱 iframe 文档内挂捕获监听）。

## 3. 验证与证据链接（随阶段推进更新）

- 对比度核算报告：[contrast-report.md](../test/evidence/M1/M1-5A-r1/contrast-report.md)（20/20 组合 ≥4.5:1，最低 5.91:1；配套 JSON 同目录）
- 5A 验收记录与不可变快照：见 [project-progress.md](../plan/project-progress.md) 中 `M1-5A-r1` 与 `docs/test/evidence/M1/M1-5A-r1/submission-snapshot/`"""
assert old_evid in idx
idx = idx.replace(old_evid, new_evid, 1)
idx = idx.replace("## 3. 设计依据与工具留痕（一次记录）", "## 4. 设计依据与工具留痕（一次记录）")
idx_p.write_text(idx, encoding="utf-8")

# ---------- 3. STEP-5A T-003 验证表回填与阶段完成结果 ----------
fv.fill_rows("T-003", [
    (
        "已通过（Agent L2 实测）：隔离上下文按 PRD 6.3 五条流程同步顺序执行断言全部通过（URL 载入/三档、浅灰点击内容不变只弹说明+红标恢复排除、点选锁定/排除/撤销/重置保留手输 CSS、dirty 取消与确认覆盖分支、导出弹窗与下载中/失败明细重试移除），console 0 error/warn",
        "走查脚本结果记录于验收证据 `docs/test/evidence/M1/M1-5A-r1/`；流程截图见 [空态](\"../../../prototype/index.html\") 与下方截图集（位于 `docs/test/evidence/M1/M1-5A-r1/screenshots/`）",
    ),
    (
        "已通过（L1 技术）：三色角标语义与契约 category 对齐（manual 红标恢复、manual-css 浅灰提示、9 枚举浅灰），沙箱随场景按矩阵切换（onlyInScope=true 用 sandbox=''；点选或原网页标记用 allow-same-origin 且无 allow-scripts）；Esc 退出清理捕获层并恢复原 onlyInScope=true 实测通过",
        "隔离上下文 DOM 断言记录（sandbox 切换与全 iframe 无 allow-scripts 均为 true）与 [三色标记截图](../test/evidence/M1/M1-5A-r1/screenshots/T-003-marks-1440x900.png)、[点选截图](../test/evidence/M1/M1-5A-r1/screenshots/T-003-picker-1440x900.png)",
    ),
    (
        "待用户确认（L3 视觉体验）：Agent 已完成 1920×1080、1440×900、1280×800、900×800 视口及弹窗截图走查并修复视觉问题（hidden 覆盖、角标避让等），现提交用户审阅",
        "预览入口：本地直接打开 [index.html](../../../prototype/index.html) 与 [tokens.html](../../../prototype/tokens.html)；多视口截图位于 `docs/test/evidence/M1/M1-5A-r1/screenshots/`（[1440 空态](../test/evidence/M1/M1-5A-r1/screenshots/T-003-empty-1440x900.png)、[dirty 弹窗](../test/evidence/M1/M1-5A-r1/screenshots/T-003-modal-dirty-1440x900.png)）",
    ),
])

# 修正第一行证据文字中的占位引号，改成规范链接
stp = ROOT / "docs/plan/tasks/M1/STEP-5A.md"
st = stp.read_text(encoding="utf-8")
st = st.replace(
    "走查脚本结果记录于验收证据 `docs/test/evidence/M1/M1-5A-r1/`；流程截图见 [空态](\"../../../prototype/index.html\") 与下方截图集（位于 `docs/test/evidence/M1/M1-5A-r1/screenshots/`）",
    "交互断言原始结果归档于 [interaction-test-results.json](../test/evidence/M1/M1-5A-r1/interaction-test-results.json)；流程截图见 [三色对照](../test/evidence/M1/M1-5A-r1/screenshots/T-003-marks-1440x900.png) 与 [点选模式](../test/evidence/M1/M1-5A-r1/screenshots/T-003-picker-1440x900.png)",
)
# 修正证据链接的相对路径：STEP-5A.md 位于 docs/plan/tasks/M1/，到 docs/test 是 ../../../test/，不是 ../test/
# 注意上面 fv.fill_rows 里我们写的是 ../test/evidence/...（从 docs/plan 出发是对的，但从 STEP 出发错！统一修正 STEP 内刚写入的链接前缀）
# 先只在本步骤写入的行里把 ../test/evidence/M1/M1-5A-r1/ 改为 ../../../test/evidence/M1/M1-5A-r1/ 以保证相对路径准确
t3_anchor = st.index('<a id="t-003"></a>')
part_before, part_t3 = st[:t3_anchor], st[t3_anchor:]
part_t3 = part_t3.replace("](../test/evidence/M1/M1-5A-r1/", "](../../../test/evidence/M1/M1-5A-r1/")
# 同样检查 T-001/T-002 之前回填时写的 ../test/evidence 是否也错：它们在 STEP 里也需要 ../../../test/
# 对全 STEP 中指向 test/evidence 的错误 ../test 前缀修正为 ../../../test
st = part_before.replace("](../test/evidence/M1/M1-5A-r1/", "](../../../test/evidence/M1/M1-5A-r1/") + part_t3
st = st.replace("../../../test/evidence", "../../../../test/evidence") if False else st
# 计算正确相对路径：docs/plan/tasks/M1/STEP-5A.md -> 上1级 tasks, 上2级 plan, 上3级 docs, 然后进 test => ../../../test/... （3级）
# 上面替换用的是 ../../../test，正好就是 3 级 ../，正确！
stp.write_text(st, encoding="utf-8")

# 同时修正 progress 中指向 test/evidence 的链接：project-progress.md 位于 docs/plan/，到 docs/test 应为 ../test（1 级 ../，正确！）
print("STEP link prefix check ok")

# 更新阶段完成结果（记录方案与实际，不复制任务状态）
s_idx = st.index("## 阶段完成结果")
head_part = st[:s_idx]
end_sec = """## 阶段完成结果

> 阶段完成时只记录实际产出与偏差；任务状态和阶段验收结论统一写入 [project-progress.md](../../project-progress.md)。

- **实际产出**：
  - 唯一权威设计入口：[index.md](../../../prototype/index.md)
  - 5A 可交互工作台代码原型：[index.html](../../../prototype/index.html) 与交互脚本 [app.js](../../../prototype/app.js)
  - 样式 Token 与组件样式源：[styles.css](../../../prototype/styles.css)
  - Token 与组件样张：[tokens.html](../../../prototype/tokens.html)
  - 设计规格详表（引用材料）：[design-spec.md](../../../prototype/design-spec.md)
  - 验证证据：持久目录 `docs/test/evidence/M1/M1-5A-r1/`（含对比度报告 JSON/MD、多视口与多状态截图、`interaction-test-results.json`、终检脚本与日志及提交快照）
- **方案偏差**（相对步骤 4 任务卡的非语义性实现微调）：
  1. 原型文件落点沿用已验收任务卡指定的 `docs/prototype/` 根目录；为满足 `6-frontend-rules.md`「唯一权威设计入口」要求，补充 `docs/prototype/index.md` 作为唯一权威入口，`design-spec.md` 作为其引用规格材料（不多头维护正文）。
  2. 高级抽屉采用 `display: none` ↔ `display: flex` 即时开合（未加滑入过渡），避免动画中间态截图与合成层光栅化差异，并适配系统 `prefers-reduced-motion`。
  3. 原型三色覆盖层与点选捕获在父容器覆盖层上通过读取可读沙箱（`allow-same-origin` 无 `allow-scripts`）内的真实元素矩形模拟实现；点选鼠标捕获在原型父容器捕获层模拟穿透命中（非向 iframe 内注入监听），已在入口与规格中如实注明，5C 正式版改为直接监听可读 iframe 内事件。
- **外溢发现**：无超出本阶段范围的功能变更；原型测试过程发现的通用 CSS `[hidden]` 被 `display: flex` 覆盖坑已用全局 `[hidden]{display:none!important}` 解决，供 5C Tailwind 组件开发借鉴（Tailwind 默认 preflight 已含 `[hidden]{display:none}`，5C 仍需留意自定义 display 类覆盖顺序）。
- **遗留项**：无阻断遗留；L3 视觉/业务体验确认（验收表第 3 行）与 5B 需细化的状态矩阵/契约细化清单已在 `design-spec.md` 第 3.6 节列明，待用户 5A 验收确认。
- **验收摘要**：
  - 提交修订：`M1-5A-r1`（步骤 5A 首轮提交）
  - 固定基线：冻结 PRD v0.7（SHA256 `5d0668b3…0480` 未变）、`tech-arch.md` v1.1、`api-contract.md` v1.1 与本地提交基线 `0dbe0f56b6665746da62675c4ec79bdd8a60fcd6`
  - 范围与产出：完成 T-001（Token 与对比度样张）、T-002（骨架/三输入/精简工具条/抽屉）、T-003（对比区/三色/点选/漏斗/弹窗与完整规格），仅改 `docs/prototype/` 与本阶段进度/验收记录，未写 `web/` 生产代码。
  - 关键证据：文本 token 对比度 20/20 ≥4.5:1（最低 5.91:1）；Chrome 隔离上下文 5 条主流程交互断言全通过、console 0 错误/警告、任何 iframe 均无 `allow-scripts`；4 个规定视口截图无横向溢出。
  - 未验证与风险：原型为静态模拟数据演示（未接真实后端与 Turndown、导出模拟不写盘、未做完整 12 类异常状态矩阵），完整状态矩阵与字段级契约细化留待 5B（`T-004`～`T-006`）。
  - 正式验收记录链接：[project-progress.md 中 M1-5A-r1](../../project-progress.md#m1-5a-r1)
- **关联记录**：PRD [prd.md](../../../prd/prd.md)、技术架构 [tech-arch.md](../../../tech/tech-arch.md)、API 契约 [api-contract.md](../../../tech/api-contract.md)、进度 [project-progress.md](../../project-progress.md)；无 CHG 或 Bug
"""
stp.write_text(head_part + end_sec, encoding="utf-8")
print("design-spec.md, index.md, STEP-5A verification and completion updated")
