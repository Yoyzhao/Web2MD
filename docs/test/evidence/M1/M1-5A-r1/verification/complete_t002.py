# -*- coding: utf-8 -*-
from pathlib import Path
import sys

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))
import progress_helper_5a as h
import fill_step_verification as fv

ROOT = Path(r"E:\Desktop\Workspace2\Web2MD")
spec_path = ROOT / "docs/prototype/design-spec.md"
spec = spec_path.read_text(encoding="utf-8")

t002_sec = """## 2. 页面骨架、布局分区与响应式策略（T-002）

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

"""

assert "<!-- SECTION-T002 -->" in spec
spec = spec.replace("<!-- SECTION-T002 -->", t002_sec.rstrip() + "\n")
spec_path.write_text(spec, encoding="utf-8")

fv.fill_rows("T-002", [
    (
        "已通过：隔离浏览器实测默认 URL 链接/智能正文/在线链接/frontmatter 全部选中；工具条无 Turndown 参数词（仅 1 个出处 select、0 个 checkbox）",
        "截图：[T-002-shell-1280x800.png](../test/evidence/M1/M1-5A-r1/screenshots/T-002-shell-1280x800.png) 与 [T-002-shell-1440x900.png](../test/evidence/M1/M1-5A-r1/screenshots/T-002-shell-1440x900.png)；交互脚本 `docs/prototype/app.js`",
    ),
    (
        "已通过（Agent 实测）：抽屉表单宽 545px（≤560）居中且关闭时 display:none 不占位；分段 flexWrap=nowrap；4 视口无横向溢出；三输入切换与 linkStyle 联动通过；Esc 关闭且焦点精确归还 btn-open-drawer",
        "抽屉截图：[T-002-drawer-open-1280x800.png](../test/evidence/M1/M1-5A-r1/screenshots/T-002-drawer-open-1280x800.png)、[1440x900](../test/evidence/M1/M1-5A-r1/screenshots/T-002-drawer-open-1440x900.png)；窄屏截图：[900x800](../test/evidence/M1/M1-5A-r1/screenshots/T-002-shell-900x800.png)；[1920x1080](../test/evidence/M1/M1-5A-r1/screenshots/T-002-shell-1920x1080.png)",
    ),
])

text = h.load()
hm = h.now_hm()
text = h.set_task_status(
    text, "T-002", "已完成",
    actual="已产出 `index.html` 顶部栏/三输入/精简工具条与高级抽屉骨架并扩展 `styles.css`、`app.js` 与 `design-spec.md`；4 视口与抽屉键盘实测通过",
    evidence="4 视口与抽屉打开截图（`docs/test/evidence/M1/M1-5A-r1/screenshots/T-002-*`）及隔离上下文 DOM/键盘断言（详见 [STEP-5A.md](tasks/M1/STEP-5A.md#t-002)）",
    next_step="已完成任务级验证；流转至 T-003 左右对比、三色标记、点选与弹窗交互。",
)
text = h.set_task_status(
    text, "T-003", "开发中",
    actual="进行中（实现左右对比、三色覆盖标记、点选浮条、漏斗弹层与确认弹窗及全流程走查）",
    next_step="当前开发中：填充 `index.html` 对比工作区与弹窗、扩展 `app.js` 交互并编写完整 `design-spec.md`。",
)
text = h.update_top_5a(text, "running", hm, extra_note="T-001、T-002 已完成，当前 T-003 开发中")
h.save(text)
print("T-002 completed; T-003 in progress")
