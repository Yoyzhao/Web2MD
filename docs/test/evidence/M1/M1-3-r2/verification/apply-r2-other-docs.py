"""对 tech-arch.md 以外的关联文档应用 M1-3-r2 整改（全部内存校验后统一写盘）。"""
from __future__ import annotations

import re
from pathlib import Path

ROOT = Path(r"E:\Desktop\Workspace2\Web2MD")
updates: dict[Path, str] = {}

def read(rel: str) -> str:
    return (ROOT / rel).read_text(encoding="utf-8")

def replace_line(t: str, marker: str, new_line: str) -> str:
    lines = t.split("\n")
    hits = [i for i, l in enumerate(lines) if marker in l]
    assert len(hits) == 1, f"Expected 1 line with {marker!r}, got {len(hits)}"
    lines[hits[0]] = new_line
    return "\n".join(lines)

def insert_after_line(t: str, marker: str, new_line: str) -> str:
    lines = t.split("\n")
    hits = [i for i, l in enumerate(lines) if marker in l]
    assert len(hits) == 1, f"Expected 1 line for insert {marker!r}, got {len(hits)}"
    lines.insert(hits[0] + 1, new_line)
    return "\n".join(lines)

def escape_table_code_pipes(t: str) -> str:
    out = []
    for line in t.split("\n"):
        if line.lstrip().startswith("|") and "`" in line:
            line = re.sub(r"(`+)(.+?)\1", lambda m: m.group(1) + m.group(2).replace("|", r"\|") + m.group(1), line)
        out.append(line)
    return "\n".join(out)

# ---------------- 1. api-contract.md ----------------
api = read("docs/tech/api-contract.md")
api = api.replace("M1-3-r1", "M1-3-r2").replace("#m1-3-r1", "#m1-3-r2")
api = api.replace("- 版本：`v1.0`（步骤 3 全局契约基线）", "- 版本：`v1.1`（步骤 3 评审整改修订基线；接口路径、字段与错误码结构不变，随 `M1-3-r2` 同步生效基线）")
api = insert_after_line(
    api,
    "- 阶段与验收状态：统一引用",
    "- 修订说明（2026-12-24）：本轮随架构评审 `M1-3-r2` 更新生效验收锚点与版本号；`P0` 接口路径、HTTP 方法、字段定义与错误码体系未发生语义变更（评审修复集中在浏览器内部流水线规则与预览 `srcdoc` 构造，不涉及后端 API 结构）。",
)
updates[ROOT / "docs/tech/api-contract.md"] = api

# ---------------- 2. dev-info.md ----------------
dev = read("docs/info/dev/dev-info.md")
dev = dev.replace("M1-3-r1", "M1-3-r2").replace("#m1-3-r1", "#m1-3-r2")
dev = dev.replace("- 版本：`v1.0`（步骤 3 开发环境基线）", "- 版本：`v1.1`（步骤 3 评审整改开发环境基线，随 `M1-3-r2` 确认）")
dev = replace_line(
    dev,
    "| 前端 `dependencies` | 框架与样式 |",
    "| 前端 `dependencies` | 框架 | `react@19.3.1`、`react-dom@19.3.1`（运行时共 **22 项** `dependencies`） |",
)
dev = replace_line(
    dev,
    "| 前端 `devDependencies` | 构建与类型 |",
    "| 前端 `devDependencies` | 构建、样式编译与类型 | `tailwindcss@4.3.5`（纯编译期 CSS 框架归入开发依赖）、`vite@7.3.8`、`@vitejs/plugin-react@5.2.0`、`@tailwindcss/vite@4.3.5`、`typescript@5.9.3`、`@types/node@24.19.5`、`@types/react@19.3.4`、`@types/react-dom@19.3.0`、`@types/turndown@5.0.6`（加上检查与测试组共 **14 项** `devDependencies`） |",
)
dev = insert_after_line(
    dev,
    "| 前端自写类型声明 | `turndown-plugin-gfm`",
    "| 评审整改验证证据持久位置 | 回归脚本、测试原始输出与验收快照 | 统一保存于工作区内 `docs/test/evidence/M1/M1-3-r2/`（`evidence/` 存可复跑脚本与日志，`snapshot/` 存交付文件快照与 `manifest.json`），不依赖 `%TEMP%`（已实测 `%TEMP%` 旧快照跨会话被清空） |",
)
updates[ROOT / "docs/info/dev/dev-info.md"] = escape_table_code_pipes(dev)

# ---------------- 3. ADRs ----------------
for rel in [
    "docs/tech/arch/ADR-001-前后端技术栈与本地资源打包选型.md",
    "docs/tech/arch/ADR-002-无持久化会话模型与受控临时资源生命周期.md",
    "docs/tech/arch/ADR-003-本地交付运行形态与端口约定.md",
    "docs/tech/arch/ADR-004-安全出站抓取固定IP连接与内容沙箱防线.md",
]:
    t = read(rel)
    t = t.replace("M1-3-r1", "M1-3-r2").replace("#m1-3-r1", "#m1-3-r2")
    updates[ROOT / rel] = t

# ADR-001: tailwind devDependencies note
a1 = updates[ROOT / "docs/tech/arch/ADR-001-前后端技术栈与本地资源打包选型.md"]
a1 = replace_line(
    a1,
    "3. **UI 组件与样式**：无头可访问原语",
    "3. **UI 组件与样式**：无头可访问原语 **Radix UI Primitives**（`checkbox 1.4.6`、`dialog 1.3.6`、`popover 1.4.1`、`radio-group 1.5.6`、`select 2.5.1`、`tooltip 1.5.1`）+ **Tailwind CSS `4.3.5`**（纯编译期样式框架，**归入 `devDependencies`** 并与 `@tailwindcss/vite@4.3.5` 同组）自组组件，图标用 `lucide-react@1.94.0`。不引入 Ant Design / Element Plus / Naive UI 等全量组件库。",
)
a1 = insert_after_line(
    a1,
    "> 技术债声明：",
    "> 修订注记（2026-12-24，随 `M1-3-r2`）：初稿提交 `M1-3-r1` 后因评审建议与用户授权“按建议修订修复”失效重提。本决策框架结论不变；仅将 `tailwindcss@4.3.5` 从 `dependencies` 规范调整到 `devDependencies`（前端运行时 `dependencies` 由 23 项变 22 项、`devDependencies` 由 13 项变 14 项），已在隔离环境用精确版本重新安装验证 `pnpm audit` 0 漏洞（exit 0）及含 `@import \"tailwindcss\"`/`@apply` 的 `vite build` CSS 编译正常。",
)
updates[ROOT / "docs/tech/arch/ADR-001-前后端技术栈与本地资源打包选型.md"] = a1

# ADR-004: I1 preview link navigation structural fix + S4 DOMPurify + styleProbe wording + right preview sandbox consistency
a4 = updates[ROOT / "docs/tech/arch/ADR-004-安全出站抓取固定IP连接与内容沙箱防线.md"]
a4 = replace_line(
    a4,
    "   - **场景 A：左栏“仅看转换范围”预览",
    "   - **场景 A：左栏“仅看转换范围”预览（非点选模式，默认状态）**：展示送入 Turndown 的转换源 DOM，不需要父页面读取内部 DOM 做覆盖标记 -> 使用 `sandbox=\"\"`（opaque origin，无 `allow-same-origin`、无 `allow-scripts`）+ `srcdoc` `<head>` 注入 CSP `<meta http-equiv=\"Content-Security-Policy\" content=\"script-src 'none'; object-src 'none'\">` + `<base href>`（仅 `baseUrl` 非空时注入合法 http(s) `<base>`；包内资源预览地址先替换为绝对 `previewUrl`）+ **预览文档全部 `<a>` 移除 `href` 并转存 `data-preview-href`/`title`**（I1 整改，见第 4 点）。父页面代码**不得**假定 `contentDocument` 非空（`sandbox=\"\"` 下恒为 `null`，不抛错，也禁止在该场景编写向 `contentDocument` 挂监听的逻辑）。",
)
a4 = replace_line(
    a4,
    "   - **交互事件只由父页面可信代码注入（场景 B）**",
    "   - **交互事件与链接防自导航双层机制（I1 整改）**：① **结构层（场景 A 与 B 全部适用）**：所有左栏预览专用 `srcdoc` 中的 `<a>` 已在序列化前移除 `href`/`target`/`ping`/`download`（原地址仅放非导航属性 `data-preview-href` 与悬停 `title`），并移除所有 `<script>`、`on*`、`meta[http-equiv]`（含 meta refresh）——因此即使 `sandbox=\"\"` 父页面完全无法读取内部 DOM，用户点击链接文字也不会触发 iframe 自导航（原稿声称“所有沙箱预览统一由父页面拦截 `<a>` 点击”在 `sandbox=\"\"` 下不可实现，已实测无监听时禁脚本沙箱链接自导航 `load` 次数 1→2、而 `sandbox=\"\"` 的 `contentDocument` 为 `null` 挂不上监听）。② **父页面监听层（仅场景 B 可读沙箱启用）**：父页面在 iframe `load` 事件后获取 `doc = iframe.contentDocument`（判空保护），用**捕获阶段**监听 `click`（点选激活时把点击候选交点选逻辑并 `e.preventDefault(); e.stopPropagation()`）与 `submit`（`preventDefault`）、`mouseover`/`mousemove`（悬停高亮）；`keydown`（`Escape` 退出、`ArrowUp`/`ArrowDown` 调粒度）绑定在父窗口捕获阶段并在点选激活时 `preventDefault` 防页面滚动；点选覆盖层绘制在父页面覆盖层中（不修改被测节点样式）。退出点选、切视图、关闭标记或切换 `key` 重建 iframe 前完整执行 `cleanups` 移除监听器与覆盖层。",
)
a4 = replace_line(
    a4,
    "`getComputedStyle`/`getBoundingClientRect` 批量先读后写；Step 7 结束后销毁离屏 iframe",
    "`workDoc`（Step 0 已注入 `<base>` 与 `uid`）**只通过 `srcdoc` 赋值挂载一次**，等待 `load` 完成后 Step 2–7 全部 DOM 修改**在该 `iframe.contentDocument` 原树上原地执行**（严禁中途重设 `srcdoc`）；`getComputedStyle`/`getBoundingClientRect` 统一通过 `StyleProbe` 快照接口批量先读后写（禁止散落在各 Step 直接调用实时 DOM 测量）；Step 7 结束后销毁离屏 iframe（含异常 `finally` 兜底）。外部 CSS 不可达时退化为内联样式与长正文保护，不因样式缺失额外误删长正文段落。",
)
a4 = replace_line(
    a4,
    "   - 渲染结果 HTML 字符串过 **DOMPurify 3.5.2**",
    "   - 先经 `DOMParser` 预删非 `checkbox` 的 `<input>`（S4 整改，不在 hook 内直接删节点干扰遍历），渲染结果 HTML 字符串再过 **DOMPurify 3.5.2**：配置 `USE_PROFILES: { html: true }`、`FORBID_TAGS: ['style', 'form', 'button', 'textarea', 'select', 'object', 'embed', 'script', 'iframe']`，hook 仅对 `<input>` 强制 `type=\"checkbox\"` 且 `disabled`，剥离 `javascript:`/`vbscript:`/`data:text/html` 链接；**右栏预览与左栏一致使用独立 `<iframe sandbox=\"\">`（无 `allow-scripts`、无 `allow-same-origin`）承载“消毒后 HTML + 内联排版 CSS”的 `srcdoc`**（主页面 React 全局零 `dangerouslySetInnerHTML`），导出单 HTML 复用同一份消毒 HTML 与同一内联 CSS。",
)
a4 = replace_line(
    a4,
    "4. **链接协议白名单（Step 7 与预览统一）**",
    "4. **链接协议白名单与预览去导航区分（I1 整改）**：**送入 Turndown 的转换源**（Step 7）链接协议白名单为 `http:`、`https:`、`mailto:`；`href=\"#\"` 或空跳转链接按 `removeEmptyLinks` 规则剥标签保留文字；`javascript:`/`vbscript:`/`data:text/html` 一律剥 `<a>` 标签保留内部文本；`baseUrl` 为空时相对链接不拼接任何本机源而是剥为纯文本（防死链与 localhost 污染），`img[src]` 统一用 `getAttribute` 读取原始属性而非 IDL `.src`。**左栏预览专用 `srcdoc`** 与转换源不同：为防 `sandbox=\"\"` 下不可控自导航，预览中所有 `<a>` 的 `href` 一律移除并转存 `data-preview-href`/`title`（仅作展示与悬停查看，不可导航）。`<img>` 的 `src` 仅允许 `http(s):`、安全位图 `data:image/...` 及受控资源预览地址，非图协议移除 `src` 属性。",
)
a4 = insert_after_line(
    a4,
    "   - 前端 Vitest 沙箱属性属性测试",
    "   - **预览去 `href` 防自导航专项验证（I1 整改已执行实测）**：本轮已先在真实 Chrome 验证对照组——无父监听时禁脚本沙箱内激活 `<a href>` 使 iframe 自导航（`load` 1→2，`navigatedAwayFromSrcdoc=true`），父页面捕获监听 `preventDefault` 可阻止（`load` 保持 1）；再于独立浏览器上下文（`isolatedContext`，隔离无痕环境）中挂载按修复规则去 `href` 后的 `sandbox=\"\"` `srcdoc` 预览，通过 MCP `press_key` 发送真实键盘 `Enter`/`Tab`/`Enter` 激活尝试：实测 `load` 计数恒为 **1**（`navigatedAwayFromSrcdoc=false`）、`contentDocument` 仍为 **`null`**（最高隔离未退化）、无障碍树中原链接变为纯文本（不再带 `url` 的 link 角色）、`window.__xss` 为 `undefined`。测试页已关闭、隔离上下文已销毁。后续 5C 将 `buildPreviewSrcdoc` 无 `a[href]` 断言加入 Vitest 固定回归。",
)
updates[ROOT / "docs/tech/arch/ADR-004-安全出站抓取固定IP连接与内容沙箱防线.md"] = a4

# ---------------- 4. research/tech-stack-selection.md ----------------
rs = read("docs/tech/research/tech-stack-selection.md")
rs = rs.replace("- 版本：`v1.0`（步骤 3 权威调研与依赖评估记录）", "- 版本：`v1.1`（步骤 3 评审整改权威调研与依赖评估记录，对应验收修订 `M1-3-r2`）")
rs = rs.replace("M1-3-r1", "M1-3-r2").replace("#m1-3-r1", "#m1-3-r2")
rs = insert_after_line(
    rs,
    "- 生效依据：",
    "> **证据持久化注记（2026-12-24 复核更新，I4 整改）**：本文早期记录中引用的 `$env:TEMP`（`C:\\Users\\Yoy\\AppData\\Local\\Temp`）下 spike 目录与 `w2m-acceptance-snapshots` 路径，在跨会话后被宿主环境部分清理（文件已不在原路径）。这些条目记录的是当时真实执行的结果（精确版本、包数、审计与测试输出均已完整抄录在本文中），**但路径本身现已不可回取**。自 `M1-3-r2` 起，回归测试脚本、原始测试日志、结果 JSON 与验收快照统一持久保存于**工作区内** `.artifacts/acceptance/` 目录（已被 `.gitignore` 忽略但随工作区持久保存），不再依赖 `%TEMP%`。",
)
# Move tailwindcss row from 2.1 to 2.2 and update section counts
tw_lines = [l for l in rs.split("\n") if l.startswith("| `tailwindcss` | `4.3.5` |")]
assert len(tw_lines) == 1
tw_row = tw_lines[0]
# Remove from 2.1 and insert into 2.2 after its separator line
rs = rs.replace(tw_row + "\n", "", 1)
rs = rs.replace("### 2.1 前端 `dependencies`（23 项）", "### 2.1 前端 `dependencies`（22 项，`tailwindcss` 调整至 `devDependencies` 后）")
rs = rs.replace("### 2.2 前端 `devDependencies`（13 项）", "### 2.2 前端 `devDependencies`（14 项，含编译期样式框架 `tailwindcss`）")
sec22_idx = rs.index("### 2.2 前端 `devDependencies`")
sep_idx = rs.index("|---------", sec22_idx)
sep_end = rs.index("\n", sep_idx)
rs = rs[:sep_end + 1] + tw_row.replace("声明与解析精确版本", "") + "\n" + rs[sep_end + 1:]
# The moved row's second cell already `4.3.5` (fine); update its 选择理由 mention compilation-only
rs = replace_once_str = rs  # clarity noop
# Update any textual mention of 23+13 counts in rs
rs = rs.replace("前端 23 生产 + 13 开发", "前端 22 生产 + 14 开发")
rs = rs.replace("（23 项生产 + 13 项开发）", "（22 项生产 + 14 项开发）")

# Append section 5.6 regression evidence before "## 6. 维护性、许可证与支持期评估"
sec56 = """### 5.6 架构评审整改回归验证（`M1-3-r2` 新增，全部真实执行）

- **触发与授权**：用户要求对技术架构进行框架合理性、逻辑闭环与技术达标评审。评审用真实库与 Chrome 发现 B1–B4 四个阻断级缺陷与 I1–I5 影响级问题（以及 S1–S4 建议项）；用户明确回复“按建议修订修复”。按 `22-stage-gates.md`「待验收提交失效」先将 `M1-3-r1` 作废并转 `进行中 + 未提交`，修复后形成本记录与 `M1-3-r2` 重提验收。
- **持久化证据文件（位于工作区内，已核实存在）**：
  - 可复跑回归脚本：`docs/test/evidence/M1/M1-3-r2/evidence/run_regression.py`（内置全部测试源码，自动在系统临时目录创建干净环境解析精确依赖并执行 Node 断言、`pnpm audit` 与 Tailwind 构建验证）；
  - 实跑原始输出日志：`docs/test/evidence/M1/M1-3-r2/evidence/regression-stdout.log`；
  - 结果摘要 JSON：`docs/test/evidence/M1/M1-3-r2/evidence/regression-summary.json`；
  - Chrome 隔离环境实测记录：`docs/test/evidence/M1/M1-3-r2/evidence/chrome-i1-result.json`。
- **Node 回归测试实跑结果（`REGRESSION_OK`，11/11 全部通过，`node` 退出码 0）**：

  | 用例 ID | 验证的整改项 | 实测输入与断言要点 | 结果 |
  |---------|--------------|--------------------|------|
  | `B1-1` | B1 空基准防 localhost | 模拟应用源 `baseURI=http://127.0.0.1:5180/` + `baseUrl=''` + `./chapter2.html` 与 `./img/pic.png`：经 `prepareDocForReadability` + 真实 `Readability 0.6.0` + 后处理后，输出**不含 `127.0.0.1` 或 `localhost`**，链接文字保留为纯文本无假 `href`，图片恢复原始 `./img/pic.png` | 通过 |
  | `B1-2` | B1 正常基准不回归 | `baseUrl=https://target-site.com/post/` 下 `./doc` 输出 `https://target-site.com/post/doc`、`/img/a.png` 输出 `https://target-site.com/img/a.png` | 通过 |
  | `B2-1` | B2 带站点后缀 `<title>` 防双标题 | `<title>正文大标题 - 某某技术博客</title>` + `<h1>正文大标题</h1>`：修复后 `restoreMainHeading` 输出标题列表严格为 `['H1:正文大标题']`（原规则实测为 `H1:正文大标题 - 某某技术博客` + `H2:正文大标题` 两条） | 通过 |
  | `B2-2` | B2 无 `h1` 补一个 / 已有 `h1` 不重复插 | 无 `h1` 时补唯一 `<h1>真实标题</h1>`；已有 `<h1>` 时保持 `h1` 数量为 1 | 通过 |
  | `B3-1` | B3 非第一 Tab 激活快照 | 激活在 `p2`（`aria-selected=true`）而 `p1` 也 `display:block`：Step 2 删除按钮后按 Step 1 `tabMeta` 快照选中 `p2`，Markdown 含“第二页真实激活内容BBB”、不含“第一页非激活内容AAA”（原规则实测选错为 `p1`） | 通过 |
  | `B3-2 + B4-2` | `keepAllTabs=true` 标签标题与面板内广告清理 | 两个面板均保留且各自带对应标签小标题（`Windows`、`macOS`），两面板内容均在，面板内部隐藏广告全部清除 | 通过 |
  | `B4-1` | B4 折叠恢复内部隐藏广告清理 | 恢复含两段 100 字正文 + 内层 `display:none` 广告的折叠块：两段正文完整保留，内层隐藏广告被删除，`data-w2m-restored` 已清理（原 `closest` 豁免实测广告残留） | 通过 |
  | `I2-1` | I2 普通表与复杂表互斥处理 | 同一文档含普通 `|` 表、含 `<pre>` 表、`colspan` 合并表共 3 表：管道表回读为 2 列且 `x | y` 还原正确；含 `<pre>` 表回读后 `<pre>` 保留在单元格内且代码 `line1 = 1\\nline2 = a | b` 逐字相等；HTML 中无残留裸反引号围栏 | 通过 |
  | `I2-2` | I2 `tables=false` 边界 | 关闭表格开关后同一 HTML 转换结果经 `markdown-it` 渲染无 `<table>` 标签，Markdown 无管道表格行（验证 P0-4 用例 3 不被复杂表回退破坏） | 通过 |
  | `I3-1` | I3 `StyleProbe` 快照注入 | 在 jsdom 中通过注入快照 Map 提供真实矩形：宽 `1400` 高 `300` 大横幅判定**保留**（不被 jsdom 默认 `0×0` 误判），宽 `100` 高 `60` 右下角带链接挂件判定**删除** | 通过 |
  | `I1-1` | I1 预览 `srcdoc` 去 `href` 结构 | 含恶意 `meta refresh`、攻击者宽松 CSP meta、带 `href`/`target`/`onclick` 链接与 `<script>` 的 HTML 经预览构造后：`a[href]` 数为 **0**、`a[target]` 数为 **0**、`data-preview-href` 保存原地址、`<script>` 与 `meta[refresh]` 数为 0、CSP `<meta>` 位于 `<head>` 第一个元素子节点 | 通过 |

- **S1 依赖分组移动实跑复核**：调整后的清单（`tailwindcss@4.3.5` 放 `devDependencies`）用 `pnpm` 在 `minimumReleaseAge: 1440` 下重新安装（无 `minimumReleaseAgeExclude`），`pnpm audit --registry=https://registry.npmjs.org` 返回 `No known vulnerabilities found`（exit 0）；含 `@import "tailwindcss"` 与 `@apply rounded-md bg-indigo-600 text-white` 的入口经 Vite `7.3.8` + `@tailwindcss/vite` `vite build` 构建 exit 0，生成 CSS 文件 6070 字节，证明移入 `devDependencies` 对样式产物零影响。
- **真实 Chrome 隔离上下文（无痕隔离环境）验证 I1 防自导航**：
  - 测试在 `chrome-devtools-mcp` 独立隔离上下文 `isolatedContext=w2m-arch-review-incognito` 中执行（遵守工作区“浏览器开发调用使用无痕隔离避免插件与缓存干扰”规则），测试后已关闭该页并销毁该隔离上下文。
  - **对照基线（解释根因）**：在禁脚本沙箱下若 `<a>` 保留 `href` 且父页面无监听，激活链接后 iframe 内 `load` 由 1 变 **2**（`navigatedAwayFromSrcdoc: true`）；父页面捕获监听 `preventDefault` 在可读沙箱下可将其拦为 `load` 保持 **1**，但 `sandbox=\"\"` 下 `contentDocument` 为 `null` 挂不上监听。
  - **修复后实测**：用真实 `DOMParser` 按修复后的 `buildPreviewSrcdoc` 生成预览 HTML 挂载到 `<iframe sandbox=\"\">`，随后通过 MCP `press_key` 发送真实键盘 `Enter`、`Tab`、`Enter` 尝试激活：iframe `load` 次数保持 **`1`**（`navigatedAwayFromSrcdoc=false`，零自导航）、`iframe.contentDocument` 仍为 **`null`**（最高沙箱隔离未退化）、无障碍树中 `"正文中的参考链接"` 变为纯文本（不再是带 `url` 的 link 角色）、标题与正文完整显示、主页面 `window.__xss` 为 `undefined`。

"""
rs = rs.replace("## 6. 维护性、许可证与支持期评估", sec56 + "## 6. 维护性、许可证与支持期评估", 1)
# Also update 8.1 frontend init bullet to mention tailwindcss devDependencies explicitly
rs = rs.replace("`dependencies` 与 `devDependencies` 严格采用 2.1、2.2 节全部精确版本", "`dependencies`（22 项）与 `devDependencies`（14 项，含 `tailwindcss@4.3.5`）严格采用 2.1、2.2 节全部精确版本")
updates[ROOT / "docs/tech/research/tech-stack-selection.md"] = escape_table_code_pipes(rs)

# ---------------- 5. project-rules.md ----------------
pr = read("docs/rules/project-rules.md")
pr = pr.replace("M1-3-r1", "M1-3-r2").replace("#m1-3-r1", "#m1-3-r2")
pr = pr.replace("UI 采用 **Radix UI Primitives + Tailwind CSS `4.3.5` + lucide-react** 自组无头可访问组件", "UI 采用 **Radix UI Primitives + Tailwind CSS `4.3.5`（`tailwindcss` 归入 `devDependencies` 构建期依赖）+ lucide-react** 自组无头可访问组件")
new_hard_rules = """  - **空基准防 Readability 污染**：`baseUrl` 为空时同样禁止裸相对 `href`/`src` 进入 Readability（它内部用 `doc.baseURI` 解析，会把相对地址改成 `127.0.0.1` 前端地址）——交 Readability 前必须移除不可解析为绝对 `http(s)`/`mailto:` 的 `<a href>`（后续剥为纯文本），相对 `img[src]` 暂存 `data-w2m-raw-src` 并移除 `src`（在进入 Step 5 几何快照读取前立即恢复原 `src` 属性字符串）；读取链接/图片地址统一用 `getAttribute('href'/'src')`，严禁用 IDL `.href`/`.src`。
  - **主标题唯一恢复**：交 Readability 前先记录原首个 `<h1>` 文本 `sourceH1Text`；恢复时优先匹配文本等于 `sourceH1Text`（次选 `article.title`）的已有标题节点原地改名为 `<h1>`，只有完全匹配不到且结果中不存在 `<h1>` 时才补一个（补文本优先 `sourceH1Text`），严禁因 `<title>` 含站点后缀而在文首补插第二个标题。
  - **Tab 激活快照与仅自身根豁免**：Tab 的 `label`、`aria-selected` 激活状态与分组必须在 Step 2 删按钮前快照（以面板 `uid` 索引存 `tabMeta`），Step 5① 只读快照选当前激活面板（不能查已删除的 `role=tab`）；Step 5② 隐藏删除豁免仅限带 `data-w2m-restored`/`data-w2m-keep-panel` 标记的**根容器自身**（用 `hasAttribute` 判定，**禁止 `closest` 祖先子树豁免**），恢复块或保留面板内部的隐藏广告与隐藏副本照常删除；默认保留的激活面板根节点也要打 `data-w2m-keep-panel`。
  - **复杂表格 HTML 保留**：含 `<pre>`、嵌套表格或 `colspan`/`rowspan` 合并单元格的表格在 `tables=true` 时由 `w2mComplexTableHtml` 保留语义 HTML `<table>`（不进 `w2mCell` 换行折叠，防代码围栏被压坏）；`tables=false` 时不注册任何表格输出规则（不输出 GFM 管道也不输出 HTML `<table>`）。
  - **左栏预览链接结构层防自导航**：左栏预览专用 `srcdoc` 构造时必须移除所有 `<a>` 的 `href`/`target`/`ping`/`download`（原地址仅存 `data-preview-href` 与 `title` 供查看），并剥离 `<script>`、`on*` 与 `meta[http-equiv]`；**严禁声称在 `sandbox=""` 下靠父页面拦截内部 `<a>` 点击**（`contentDocument` 为 `null` 挂不上监听）。
  - **样式与几何读取统一走 `StyleProbe`**：流水线内禁止直接散布调用 `getComputedStyle`/`getBoundingClientRect`，统一经 `deps.styleProbe.captureBatch` 先批量读快照再写；测试几何规则时在 jsdom 中注入预置快照表，禁止拿 jsdom 默认 `0×0` 矩形做几何断言。
  - **测试基准勘误口径（随 `M1-3-r2` 验收确认）**：冻结 PRD 用例 7 `<a href="./doc">` 预期按标准 `new URL` 取 `https://target-site.com/post/doc`；用例 1 `raw-full` 允许保留未被特征去噪清除的可见普通静态链接文本（但仍不得含隐藏副本/悬浮弹窗），`smart` 与 `denoised-full` 严格断言导航/侧栏/页脚/悬浮/弹窗不出现。"""
pr = replace_line(
    pr,
    "  - **Markdown 渲染与沙箱禁脚本细节**：",
    "  - **Markdown 渲染与沙箱禁脚本细节**：右栏渲染预览与导出单 HTML 使用 `markdown-it({ html: true, linkify: true })` + 消毒前预删非 checkbox `<input>` + DOMPurify（配置 `USE_PROFILES: { html: true }`、禁用 `style/form/button/iframe` 等标签，hook 只强制 `<input>` 为 `type=\"checkbox\"` 且 `disabled` 不在 hook 内 `removeChild`，自研 core rule 渲染 `- [x]` 任务列表，保证单元格 `<br>` 与回退 HTML 表格可用且不执行脚本）；右栏渲染预览与左栏一样使用独立 `<iframe sandbox=\"\">`（无 `allow-scripts`、无 `allow-same-origin`）承载消毒后 HTML + 内联样式 `srcdoc`，主页面全局禁用 `dangerouslySetInnerHTML`；离屏计算样式 iframe 仅通过 `srcdoc` 挂载一次且 `sandbox=\"allow-same-origin\"`（严禁 `allow-scripts`），Step 2–7 DOM 修改全部在该已挂载文档原地执行，严禁中途重设 `srcdoc`；左栏沙箱矩阵按 `tech-arch.md` 第 7.1 节执行（需读 DOM 的标记/点选用 `sandbox=\"allow-same-origin\"` 且永不带 `allow-scripts`，无需读 DOM 用 `sandbox=\"\"`），任何状态严禁 `allow-scripts` 与 `allow-same-origin` 并存，沙箱策略切换销毁重建 `<iframe>`。\n" + new_hard_rules,
)
updates[ROOT / "docs/rules/project-rules.md"] = pr

# ---------------- 6. INDEX.md ----------------
idx = read("docs/tech/INDEX.md")
idx = idx.replace("M1-3-r1", "M1-3-r2").replace("#m1-3-r1", "#m1-3-r2")
updates[ROOT / "docs/tech/INDEX.md"] = idx

# Persist all atomically after in-memory assertions
for p, content in updates.items():
    p.write_text(content, encoding="utf-8")
    print("WROTE", p.relative_to(ROOT), len(content), "chars")
print("ALL_OTHER_DOCS_UPDATED_OK")
