"""对 tech-arch.md 应用 M1-3-r2 评审整改（原子校验全部替换后才写盘）。"""
from __future__ import annotations

import re
from pathlib import Path

P = Path(r"E:\Desktop\Workspace2\Web2MD\docs\tech\tech-arch.md")
orig = P.read_text(encoding="utf-8")
text = orig

def replace_once(t: str, old: str, new: str) -> str:
    cnt = t.count(old)
    assert cnt == 1, f"Expected 1 occurrence, got {cnt} for: {old[:90]!r}"
    return t.replace(old, new, 1)

def replace_line(t: str, marker: str, new_line: str) -> str:
    lines = t.split("\n")
    hits = [i for i, l in enumerate(lines) if marker in l]
    assert len(hits) == 1, f"Expected 1 line with marker {marker!r}, got {len(hits)}"
    lines[hits[0]] = new_line
    return "\n".join(lines)

def insert_after_line(t: str, marker: str, extra_line: str) -> str:
    lines = t.split("\n")
    hits = [i for i, l in enumerate(lines) if marker in l]
    assert len(hits) == 1, f"Expected 1 line for insert marker {marker!r}, got {len(hits)}"
    lines.insert(hits[0] + 1, extra_line)
    return "\n".join(lines)

# 0. Version & effective basis: replace current M1-3-r1 refs with M1-3-r2 (preserve history note explicitly)
text = text.replace("M1-3-r1", "M1-3-r2").replace("#m1-3-r1", "#m1-3-r2")
text = replace_once(
    text,
    "- 版本：`v1.0`（步骤 3 技术架构基线稿）",
    "- 版本：`v1.1`（步骤 3 技术架构评审整改修订稿，对应验收修订 `M1-3-r2`；原 `M1-3-r1` 已按待验收提交失效作废）",
)
# Insert revision note after 生效依据/阶段状态 header block (after the line containing 阶段与验收状态)
text = insert_after_line(
    text,
    "- 阶段与验收状态：统一引用",
    "- 修订说明（2026-12-24）：按用户“按建议修订修复”授权落实独立架构评审整改，修复阻断级 B1（空基准下 Readability 改写相对 URL 为 localhost）、B2（主标题带站点后缀导致双标题）、B3（Tab 激活快照缺失）、B4（子树豁免夹带隐藏广告），影响级 I1（预览链接自导航）～I5（`raw-full` 用例断言口径、持久快照改存工作区 `.artifacts/`）以及建议级 S1～S4（`tailwindcss` 归入 `devDependencies` 等）。全部 B/I 修复点已在隔离环境以 11 项 Node 回归测试与真实 Chrome 隔离上下文实测验证通过（证据见 [project-progress.md](../plan/project-progress.md#m1-3-r2) 与 [tech-stack-selection.md](research/tech-stack-selection.md) 5.6 节）。冻结 PRD v0.7 正文与哈希未改动。",
)

# 1. Module tables: domHost + styleProbe, pipeline deps, render, state
text = insert_after_line(
    text,
    "| `core/domHost.ts` |",
    "| `core/styleProbe.ts` | 批量采集计算样式与几何矩形快照（先读后写），为去噪/折叠判定提供可注入的样式数据源 | `ElementStyleSnapshot`（`display`、`visibility`、`contentVisibility`、`opacity`、`position`、`top`、`bottom`、`left`、`right`、`width`、`height`）与 `StyleProbe` 接口；浏览器实现与 Vitest 快照注入实现 | `export interface ElementStyleSnapshot { display: string; visibility: string; contentVisibility: string; opacity: number; position: string; top: number; bottom: number; left: number; right: number; width: number; height: number }`；`export interface StyleProbe { captureBatch(els: readonly Element[], doc: Document): Map<Element, ElementStyleSnapshot> }`；`export function createBrowserStyleProbe(win: Window): StyleProbe`；`export function createSnapshotMapStyleProbe(map: Map<Element, ElementStyleSnapshot>): StyleProbe`（测试用） | 浏览器 `Window`/`getComputedStyle`/`getBoundingClientRect` | 不做删除决策、不含阈值规则（阈值归 `core/pipeline` 与 `constants`） |",
)
text = replace_line(
    text,
    "| `core/pipeline/`（`index.ts` 导出公开函数",
    "| `core/pipeline/`（`index.ts` 导出公开函数，内部按 `step0Base.ts`…`step8Output.ts` 分文件） | 执行唯一线性流水线 Step 0–8、范围决策、去噪、排除、绝对化、漏斗与 `removedRegions`、质量启发式警告 | 三档 `contentMode` 与锁定优先级、样式表保留到 Step 7 生命周期、`uid` 绑定与 `tabMeta`（含激活状态快照）/`restored` 根豁免规则、各 Step 选择器与阈值规则 | `export async function runPipeline(input: PipelineInput, deps: PipelineDeps): Promise<PipelineOutput>`（`PipelineInput` 含 `html`、`baseUrl`、`settings`；`PipelineDeps` 含 `domHost: PipelineDomHost`、**`styleProbe: StyleProbe`**、`onProgress?: (stage: string) => void`、`signal?: AbortSignal`；`PipelineOutput` 含 `convertedSourceHtml`、漏斗 `source`/`original` 计数基础、`removedRegions`、`warnings`、`sourceMeta` 提取素材等） | `types`、`core/constants`、Readability（只在 `step4Scope.ts` 内 import）、`core/domHost` 与 `core/styleProbe` 接口类型 | **禁止 import** `turndown` 包或 `core/turndown`、`core/export`、React、主页面 DOM 写操作；**禁止绕过 `styleProbe` 直接调用 `window.getComputedStyle`/`getBoundingClientRect`**（统一走快照先读后写） |",
)
text = replace_line(
    text,
    "| `core/render/`（`markdownRenderer.ts`",
    "| `core/render/`（`markdownRenderer.ts`、`taskListRule.ts`、`previewDoc.ts`） | Markdown→HTML 渲染与 DOMPurify 消毒、任务列表 core rule、左栏预览 srcdoc 包装（CSP meta 注入与**预览链接去 `href` 防自导航**） | `markdown-it` `html:true, linkify:true`、任务列表 `- [x]` 转 disabled checkbox、消毒前预删非 checkbox `input` + DOMPurify `FORBID_TAGS` 与 input 属性强制 hook、预览 CSP `<meta>` 位于 `<head>` 首位（DOM API 插入序列化）、预览 `<a>` 的 `href` 移除并转存 `data-preview-href`（附 `title`） | `export function renderMarkdownToSafeHtml(markdown: string, opts?: { resolveImagePreview?: (target: string) => string }): { html: string; headings: number; tables: number; codeBlocks: number; images: number; textChars: number }`；`export function buildPreviewSrcdoc(sourceHtml: string, opts: { baseUrl?: string; extraCss?: string; resources?: EmbeddedResource[] }): string`（只用于左栏预览 HTML 构造，不改动转换源 HTML） | `markdown-it`、`dompurify`、`core/metadata`（`stripFrontmatter`） | 禁止允许 `<script>`/`on*` 进入预览或输出；预览 srcdoc 中不得残留可导航的 `a[href]`（原始链接地址仅以非导航属性 `data-preview-href`/`title` 保留） |",
)
text = replace_line(
    text,
    "| `state/`（`sessionReducer.ts`",
    "| `state/`（`sessionReducer.ts`、`sessionController.ts`、`prefs.ts`） | 会话状态唯一 reducer、异步副作用编排（请求取消、防抖、子批图片调度、dirty 确认快照）、白名单偏好持久化 | 会话状态唯一数据源（`SourceDocument`、`ConversionResult`、`ImageAsset`、`ConversionSettings`、`imageMode`、`backendOnline`、弹窗与加载态、`manualBackup`）；`isDirty` 转移规则；点选快照延迟提交原子性；`localStorage` 白名单读写；**`markdown` 派生更新原子归并** | `export function sessionReducer(state: SessionState, action: SessionAction): SessionState`（`Action` 覆盖 `recomputeCompleted`、`imageBatchCompleted`、`imageModeChanged`、`metadataStyleChanged`、`markdownEdited` 等所有修改 `markdown` 的事件，reducer 内部校验 `documentId`/`computeSeq`/`batchSeq` 并以最新 `state` 纯函数归并图片映射）；`export function createSessionController(dispatch: Dispatch, deps: ControllerDeps): SessionController`；`export function loadPrefs(storage: Storage): Partial<PersistedPrefs>` / `savePrefs(storage: Storage, settings: ConversionSettings, ui: UiPrefs): void` | `types`、`core/engine`（类型或纯入口）、`core/images`、`core/metadata`、`api/` | 组件不绕过 reducer 直接改共享状态对象；**控制器禁止闭包缓存旧 `markdown` 字符串拼好后整体 `dispatch` 覆盖**；`prefs.ts` 绝不写入黑名单字段 |",
)

# UI tech table row: tailwind in devDependencies
text = replace_line(
    text,
    "| UI 组件与样式 | Radix UI Primitives",
    "| UI 组件与样式 | Radix UI Primitives（`checkbox 1.4.6`、`dialog 1.3.6`、`popover 1.4.1`、`radio-group 1.5.6`、`select 2.5.1`、`tooltip 1.5.1`）+ Tailwind CSS `4.3.5`（**归入 `devDependencies`**，与 `@tailwindcss/vite 4.3.5` 同为构建期依赖）+ `lucide-react 1.94.0`（运行时 `dependencies`） | Vite 本地打包全部 CSS/图标，无外部 CDN | 无头可访问原语（键盘、焦点管理、aria 内置）与 Tailwind 设计 token 完全贴合 PRD 6.2 浅色开发者工具风；`tailwindcss` 只在构建时生成静态 CSS，运行时不依赖其 JS 包（归入 devDependencies 语义更规范，已实测移组后 `vite build` CSS 编译正常、`pnpm audit` 0 漏洞） | ADR-001；步骤 5A 据此固化为视觉与组件样式基线 |",
)

# 4.1 PipelineDomHost section: add StyleProbe contract paragraph after it
style_probe_block = (
    "- **`StyleProbe` 几何与计算样式快照接口（I3 整改，强制所有样式/几何读取走此接口）**：`pipeline` 内部在 Step 3③、Step 4 尺寸判定与 Step 5 开始时统一调用 `styleProbe.captureBatch(elements, workDoc)` 一次性批量读取 `getComputedStyle` 与 `getBoundingClientRect()` 生成 `Map<Element, ElementStyleSnapshot>`，读取阶段**零 DOM 写操作**，随后所有隐藏/悬浮/尺寸判断只查快照 Map 不碰实时 DOM。Vitest 单元测试通过 `createSnapshotMapStyleProbe(预置快照 Map)` 注入明确的浏览器级矩形与样式值（例如 `width:1400, height:300` 的大横幅不被当作 `0×0` 小浮层误删）；涉及真实 CSS 级联与布局的用例在真实 Chrome 离屏 iframe 中执行（实测 jsdom 默认 `getBoundingClientRect()` 恒返回 `0×0`，直接依赖它会导致测试失真，禁止在 jsdom 默认零矩形上做几何断言）。"
)
text = insert_after_line(text, "Vitest 单元测试注入 jsdom 文档宿主测试纯 DOM 规则", style_probe_block)

# Step 1, 2, 3, 4, 5, 7 rows rewritten cleanly and completely
step1_line = "| **Step 1** | 源信息抢救（先于删 `script`/`iframe`/`button`） | ① **公式 LaTeX 提取**（在删 `script` 前）：`.katex` 节点在 `keepMathLatex=true` 时优先取 `annotation[encoding=\"application/x-tex\"]` 文本，无则取 `.katex-mathml` 文本（剔除 `.katex-html` 视觉叠字层），`keepMathLatex=false` 时仍删除 `.katex-html` 只留单份可读文本；`mjx-container` 取 `alttext` 或内部 `annotation` 文本（`display=\"true\"` 视为块级）；`<script>` 按 `getAttribute('type')` 小写去空白后等于 `math/tex`（行内）或 `math/tex;mode=display`（块级）识别 TeX 脚本直接读 `textContent`（不受属性内空格格式差异影响）。开启 `keepMathLatex` 时将上述公式原位替换为行内 `<span data-w2m-math=\"inline\" data-tex=\"...\">回退可读文本</span>` 或块级 `<div data-w2m-math=\"block\" data-tex=\"...\">...</div>`（`setAttribute` 自动转义，内部放非空可读回退文本避免 Turndown `isBlank` 短路并供预览正常显示）。② **白名单媒体占位**（`keepMediaPlaceholders=true` 且在删 `iframe` 前）：`<video>`/`<audio>` 取 `src` 属性（无则取内部 `<source src>`）与 `<iframe src>` 解析后的地址，仅对合法 `http(s)` URL 生成 `<blockquote><p>[嵌入视频] </p></blockquote>`（后接 `<a href=\"absUrl\">absUrl</a>`，音频写 `[嵌入音频]`）；`<iframe>` 仅当 `hostname` 去尾点后等于或 `.后缀` 匹配 `MEDIA_HOST_ALLOWLIST` 时才视为视频白名单（拒绝 `evil-bilibili.com` 类伪装域名）；剩余非白名单 `<iframe>` 统计数量与快照尺寸（在已挂载树上），≥2 个或单个渲染宽高 ≥300×200 时生成非阻断警告 `NON_WHITELIST_IFRAMES_REMOVED`（文案含移除数量）。③ **Tab 元数据快照（删按钮前必须完成，B3 整改）**：遍历每个 `[role=\"tablist\"]` 分配组键 `groupKey`（无 `tablist` 归属的独立 `[role=\"tab\"]` 归入就近父容器或单组 `groupKey`），对组内每个 `[role=\"tab\"]` 的 `aria-controls` 找到目标面板元素，以**面板元素的 `data-w2m-uid`** 为键写入内存 `tabMeta: Map<panelUid, { groupKey: string, label: string, selected: boolean, order: number }>`（`label` 为 tab `textContent` 去多余空白，`selected` 为 `aria-selected=\"true\"`）。**必须快照激活状态与分组，不能只存标签文本**，因为 Step 2 将物理删除所有 `button` 与 `tablist` | 公式/媒体占位属等价结构替换，不记 `removedRegions` 裁减；非白名单 iframe 在 Step 2 删除时可按 `category=\"scope\"`、原因“非白名单外部嵌入框架已移除”记录或直接仅计入警告汇总（保持全站一致：仅记汇总警告与外部嵌入计数，不把嵌入框当侧栏标灰——采用仅警告汇总口径，不记入 `removedRegions`） |"
text = replace_line(text, "| **Step 1** | 源信息抢救", step1_line)

step2_line = "| **Step 2** | 基础标签清洗（**豁免任务 checkbox**，**统一清除按钮/表单控件**，**保留 `<base>`/`<style>`/`<link rel=\"stylesheet\">`**） | 在已挂载离屏树的 `workDoc` 上执行：① 移除剩余 `script`（TeX 脚本已在 Step 1 替换）、`noscript`、`template`、`meta`、未被 Step 1 替换的 `iframe`、`object`、`embed`；② 移除装饰小 `<svg>`（计算快照宽高均 ≤24px，或位于 `button`/`[aria-hidden=\"true\"]` 内且自身无 ≥20 字 `textContent` 的 svg；正文大图示 svg 不删）；③ 用 `TreeWalker` 收集后批量删除 HTML 注释节点；④ 遍历全部元素移除 `on*` 事件属性与 `srcdoc` 属性；⑤ **统一移除全部表单控件与普通按钮**（消除与 Step 3 职责重叠，S2 整改）：移除所有 `<button>`（Tab 标签与激活状态已在 Step 1③ 快照，复制按钮也一并在此清除）、所有 `<select>`、所有 `<textarea>`，以及 `type`（小写）**不等于 `checkbox`** 的所有 `<input>`（含 `text`/`password`/`search`/`hidden`/`radio` 等）；⑥ **严格豁免保留 `<input type=\"checkbox\">`**：保留节点本身并同步 `checked`（`el.checked` 为真则设 `checked` 属性）与 `disabled` 属性供 GFM `taskListItems` 输出勾选状态；⑦ 移除残留的 `[role=\"tablist\"]` 空容器（避免无归属选项卡文字行）。**全程保留 `<base>`、`<style>`、`<link rel=\"stylesheet\">`**（它们不产生正文 Markdown 文本，但是 Step 3/5 计算样式的来源红线） | 基础格式净化删除的标签不记入 `removedRegions`（避免表单按钮/脚本被误标为侧栏去噪浅灰区）；Step 5 起的外部用户可见内容裁减才记 `removedRegions` |"
text = replace_line(text, "| **Step 2** | 基础标签清洗", step2_line)

step3_line = "| **Step 3** | 代码规范化与折叠内容恢复（先于一切隐藏过滤） | ① **代码块规范化**（`smartCodeBlock=true`；按钮与 `<textarea>` 已在 Step 2 移除，本步不重复处理，S2 整改）：仅处理 `<pre>` 或类名含 `language-`/`lang-`/`highlight` 或带 `data-lang`/`data-language` 的代码容器——在代码容器作用域内移除行号列（`.gutter`、`.lineno`、`td.gutter`、类含 `line-numbers-rows` 的元素，绝不作用于普通数据表格）；容器内 `div.line`/`span.line` 行元素数 ≥2 时按文档顺序取 `textContent`（`\\u00a0`→普通空格，保留行首缩进，去行尾 `\\r`）用单个 `\\n` 连接并去末尾多余空行，否则取容器 `textContent`；语言标识按 `data-code-lang` → `data-lang` → `data-language` → 类名正则 `/(?:language|lang|highlight)-([a-zA-Z0-9+#._-]{1,30})/` 提取并小写化，须匹配 `^[a-z0-9+#._-]{1,30}$` 才合法；将代码容器规范为 `<pre><code>`（用 `codeEl.textContent = codeText` 写回防止代码中 HTML 字符被解析为标签），有合法语言时设 `data-code-lang`；删除代码容器内或紧邻展示 `<pre>` 且规范化文本完全相同的隐藏 `<pre>` 副本（记 `removedRegions` `category=\"hidden\"`）。② **`<details>` 固定展开（所有模式执行）**：把 `<summary>` 替换为 `<p><strong>summary 文本</strong></p>`（富文本 summary 取其文本内容），再将 `<details>` 原位替换为普通 `<div>` 并移入其余全部子节点，彻底解除折叠隐藏态（内容未丢失不记 `removedRegions`）。③ **折叠正文恢复（含可见签名去重预检）**：候选为计算快照 `display === 'none'` 或内联样式含 `display:none` 或带 `hidden` 属性的元素，排除 `[role=\"dialog\"]`/`[aria-modal=\"true\"]`/`nav`/`footer` 及已选候选的子孙（只取最外层候选）；候选内去空白长度 ≥80 字的 `<p>` 数量 ≥2 且链接文本占比 <60%。**去重预检**：计算 `body` 下当前非隐藏可见块级容器（`main, article, section, div`）去全部空白规范化文本签名集合 `visibleSigs`，仅当候选规范化签名 `candSig` **与某个可见容器签名完全相同**时不恢复（精准拦截响应式 `.mobile` 隐藏副本，避免把它恢复成可见后绕过 Step 5② 产生双份正文；含可见首段外新增后半篇的候选签名不相等，正常恢复）。需要恢复的候选：移除 `hidden`、`setAttribute('data-w2m-restored', '1')`、`style.setProperty('display', 'block', 'important')`（覆盖带 `!important` 的隐藏类规则） | `data-w2m-restored` **只豁免被打标记的根容器自身**不被 Step 5② 误删，**绝不豁免其内部独立的隐藏广告/隐藏副本**（Step 5② 明确按自身标记判定，B4 整改）；临时属性在 Step 7③ 清除 |"
text = replace_line(text, "| **Step 3** | 代码规范化与折叠内容恢复", step3_line)

step4_line = "| **Step 4** | 范围决策（锁定优先，否则三档模式；统一变量名 `scopeRoot`） | **① 点选正文锁定分支（`includeSelector` 非空）**：优先用 `includeTargetUid` 在已完成 Step 1–3 的 `workDoc` 中按 `[data-w2m-uid=\"...\"]` 定位节点（缺失时用 `includeSelector` 先在 `sourceDoc` 查节点取 `uid` 再回 `workDoc` 查，最后在 `workDoc` 直接用合法 `includeSelector` 兜底一次）。找到则 `scopeRoot = 该元素`（保留 Step 1–3 公式/代码/折叠恢复成果，绝不从原始树重克隆），跳过 Readability 与 Step 5④ 范围特征裁剪，进入 Step 5；找不到则清空锁定并在 `warnings` 记 `LOCK_TARGET_LOST`，落入②。**② 三档内容模式**：<br>• `smart`（默认）：<br>　a. **记录原主标题文本 `sourceH1Text`（B2 整改）**：在 `workDoc` 的 `main/article/body` 候选区域内取第一个 `textContent` 去空白后长度在 1–150 之间的 `<h1>` 文本（`trim()` 保留单空格），无则 `null`。<br>　b. 将 `workDoc.documentElement` 深克隆序列化后经 `DOMParser` 解析为 `readDoc`（若 `resolvedBaseUrl` 非空确保 `<base href>` 在 `head`），调用 **`prepareDocForReadability(readDoc, resolvedBaseUrl)`（B1 整改，防 Readability 把相对地址改写成 localhost）**：遍历 `readDoc` 中 `a[href]`——`resolvedBaseUrl` 非空合法 http(s) 时尝试 `u = new URL(raw, resolvedBaseUrl)`，仅当 `u.protocol` 为 `http:`/`https:`/`mailto:` 时写入绝对 `u.href`，否则 `removeAttribute('href')`；`resolvedBaseUrl` 为空时，仅当 `raw` 本身可 `new URL(raw)` 解析为绝对 `http:`/`https:`/`mailto:` 时保留（统一规范为 `u.href`），其余（`./doc`、裸文件名等一切相对地址）一律 `removeAttribute('href')`。遍历 `img` 的非 `data:image/` `src` 属性：能安全解析为绝对 http(s) URL 时写绝对 `src`，否则把原 `src` 字符串 `setAttribute('data-w2m-raw-src', rawSrc)` 后 **`removeAttribute('src')`**（`data-*` 属性已实测穿过 Readability 保留，而移除 `src` 使 Readability `_fixRelativeUris` 无 `src` 可读、不会拼出 `http://127.0.0.1:5180/...` 假地址）。<br>　c. 执行 `new Readability(readDoc, { charThreshold: 80 }).parse()`。有效正文判定：返回非空且解析后去空白字数 ≥80 **或** 含 `<pre>`/`<table>` **或** 含 ≥3 张非 ≤2px 内容图片；不满足或异常则回退 `denoised-full` 范围并在 `warnings` 加 `SMART_FALLBACK`（已实测 20 张图 20 字图注的纯图教程在 `charThreshold: 80` 下可正常返回 20 图并通过图片判定）。<br>　d. 提取成功时：把 `article.content` 解析为片段容器 `scopeRoot`（元素带原 `data-w2m-uid`），将其内容挂到 `workDoc.body` 下作为当前工作根（供 Step 5 在已挂载渲染树读取样式）；执行 **`restoreMainHeading(scopeRoot, sourceH1Text, article.title)`（B2 整改）**：在 `scopeRoot` 内查 `h1, h2, h3` 节点，优先找去全部空白后等于 `sourceH1Text`（`sourceH1Text` 非空时）者，找不到再找等于 `article.title`（去空白）者——找到则**原地将该节点标签改名为 `<h1>`**（替换标签保留内部子节点，不新增标题节点）；仅当完全匹配不到且 `scopeRoot.querySelector('h1')` 不存在时才补一个 `<h1>`（文本优先用 `sourceH1Text`，为空才用 `article.title`）；若结果已有 `<h1>` 绝不补第二个。<br>　e. **恢复图片原始 `src` 属性字符串（必须在 Step 5 快照前做，防无 `src` 图片尺寸变 0 被误删）**：遍历 `scopeRoot` 中 `[data-w2m-raw-src]`，执行 `img.setAttribute('src', img.getAttribute('data-w2m-raw-src'))` 后移除 `data-w2m-raw-src`（恢复的是 `getAttribute` 原字符串如 `./img/pic.png` 而非解析后的 URL）。<br>• `denoised-full`：`scopeRoot` 取 `workDoc` 中 `main`（存在且去空白文本 ≥80 字或含表格/代码块）否则 `workDoc.body`。<br>• `raw-full`：`scopeRoot` 固定取 `workDoc.body`（Step 5 跳过④但执行隐藏重复与弹窗清理） | 锁定模式下 `scopeRoot` 外的区域在 Step 8 差集中统一归 `outside-lock`（不逐个生成冗余子节点记录） |"
text = replace_line(text, "| **Step 4** | 范围决策", step4_line)

step5_line = "| **Step 5** | 噪音与重复副本清理（作用于 `scopeRoot`，**经 `styleProbe` 先批量读快照再批量写删除**） | 开始先通过 `deps.styleProbe.captureBatch` 一次性采集 `scopeRoot` 子树所有元素的样式与矩形快照存入 Map（此阶段零 DOM 增删改），后续判定只读快照（已脱离文档的节点用祖先引用检查跳过）：<br>**① Tab 面板策略（读 Step 1③ `tabMeta` 快照，按 `groupKey` 分组处理）**：收集 `scopeRoot` 内在 `tabMeta` 中有记录的面板元素，按 `groupKey` 分组。`keepAllTabs=false`（默认）：组内**优先选快照中 `meta.selected === true` 的面板**（不再查已被 Step 2 删除的 `role=tab`），无快照选中项时取组内第一个快照 `display !== 'none'` 的面板，全隐藏取第一个；给选中保留面板的**根节点**设置 `data-w2m-keep-panel=\"1\"`，其余面板用 `removeWithRecord` 删除并记 `category=\"scope\"`、`reasonLabel=\"未激活的选项卡面板（默认仅保留当前显示项）\"`；对被处理的组统计去重后的选项卡/面板总数 `N`，写入提示“检测到 N 个选项卡，已保留当前显示项”（3 个面板即严格输出“检测到 3 个选项卡，已保留当前显示项”，对齐用例 8）。`keepAllTabs=true`：组内全部面板保留并在每个面板**根节点**设 `data-w2m-keep-panel=\"1\"`，每个面板开头插入 `<h3>`（`textContent` 取 `meta.label` 非空值或 `选项卡 ${序号}`），提示已保留全部选项卡并标注标签。<br>**② 不可见与隐藏重复层删除（所有模式含 `raw-full` 与锁定均执行；豁免仅看节点自身根标记，B4 整改）**：删除满足任一条件且 **`!el.hasAttribute('data-w2m-restored') && !el.hasAttribute('data-w2m-keep-panel')`** 的元素（**严禁用 `el.closest(...)` 祖先豁免**，确保恢复块/保留面板内部独立的隐藏广告与隐藏副本照常清理；豁免根节点本身已被 Step 3 恢复为 `display:block` 或属选中面板，自身也不会被删）：快照 `display === 'none'`、`visibility === 'hidden'`、`contentVisibility === 'hidden'`、带 `hidden` 属性、（快照 `opacity === 0` 且去空白文本为空且无图片）的非正文透明浮层、（快照 `width <= 2` 且 `height <= 2`）的追踪块、以及当 `denoiseHiddenFloat=true` 时 `.sr-only`/`.visually-hidden` 类下文本 <80 字的辅助标签副本；记 `category=\"hidden\"`。**相邻兄弟去重（所有模式执行）**：忽略纯空白文本节点后相邻的两个兄弟元素若同为 `<p>` 或同为 `<pre>`，且 `textContent` 去全部空白后相等且长度 ≥20 字，删除后一个并记 `category=\"hidden\"`。<br>**③ 悬浮窗与弹窗移除（读快照几何）**：`[role=\"dialog\"]`、`[aria-modal=\"true\"]` 容器在所有模式移除（记 `category=\"float\"`）；当 `denoiseHiddenFloat=true` 时，对快照 `position` 为 `fixed` 或 `sticky` 且含链接/按钮/关闭图标（`aria-label` 含 close/关闭）特征的节点按保守几何条件删除（记 `category=\"float\"`）：贴顶或贴底偏移 ≤20px 且高 ≤140px 的横条；贴左或贴右偏移 ≤20px 且宽 ≤120px 的侧挂件；面积 <15% 基准视口（`1280×800`）的小浮层（要求面积占比 <15% 且高度 ≤240px）；大面积正文容器（≥15% 视口或高 >240px）不按 `fixed` 删。<br>**④ 分词特征、链接密度与外围结构去噪（仅 `smart` 与 `denoised-full` 执行；锁定与 `raw-full` 跳过；受 `denoiseFeatureDensity` 开关控制）**：<br>• 分词特征：候选容器（`div, section, aside, nav, ul, ol, form, header, footer`，不含 `scopeRoot` 自身根节点）的 `class` 与 `id` 按 `[-_\\s]+` 拆成小写 token，若命中 `NOISE_CLASS_TOKENS`（精确 token 匹配，严禁裸子串），先检查**长段落/配图保护**（内部 ≥80 字 `<p>` ≥2 个或内容图 ≥3 张则跳过不删），未受保护才删并记 `category=\"feature\"`；<br>• 链接密度：非 `<p>` 候选容器去空白文本长度 <200 且 >0，且所有后代 `<a>` 文本去空白总长 ÷ 容器去空白文本总长 ≥0.6：若为 `<ol>/<ul>` 或含列表且位于 `<main>`/`<article>`/`scopeRoot` 内、每条 `<li>` 去空白文本均 ≥25 字则保护跳过；否则删除记 `category=\"link-density\"`；<br>• `denoised-full` 额外结构清理：移除 `scopeRoot` 内页面级 `<nav>`、`<footer>` 及不在 `<main>`/`<article>` 内的 `<aside>`（同样受 ≥2 长段落或 ≥3 内容图保护，防误删正文提示块），记 `category=\"structure\"` | 与 PRD 速查表严格一致：锁定/raw-full 跳过④但执行①②③与排除规则；所有模式的隐藏重复底线不关闭 |"
text = replace_line(text, "| **Step 5** | 噪音与重复副本清理", step5_line)

step7_line = "| **Step 7** | 通用修复、净化与临时标记清理（产出唯一转换源） | 从 `workDoc` 取出 `scopeRoot` 构建干净输出子树（或原地清理后序列化，完成后统一销毁离屏 iframe——外层 `try/finally` 保证异常与取消也销毁）：① **懒加载图片回填**：兜底先将任何残留 `[data-w2m-raw-src]` 恢复为原 `src` 属性字符串并移除该属性；再对 `src` 缺失、为空或为已知 1×1 占位 data URI（如长度 <200 的 `data:image/gif;base64,R0lGODlhAQAB` 前缀）的 `<img>` 按 `data-src` → `data-original` → `data-lazy-src` → `data-url` → `srcset`（解析描述符取最大宽度/密度候选 URL，避免对含 `data:` 的 `srcset` 按逗号盲切）顺序回填到 `src` 属性。② **URL 兜底绝对化与链接白名单（全部用 `getAttribute` 读原始属性字符串，严禁读 IDL `.href`/`.src`）**：当 `resolvedBaseUrl` 为合法 http(s) 时，对 `a[href]`、`img[src]` 尝试 `new URL(raw, resolvedBaseUrl)`，成功则写回绝对 URL；当 `resolvedBaseUrl` 为空（`\"\"`）时**不做 `new URL` 改写**：对仍带非绝对相对 `href` 的 `<a>` 剥掉标签保留内部文本（不生成不可跳转的伪链接），对相对 `img[src]` 保留原始相对字符串并在界面警告中提示“无原始页面基准，相对图片需在 `online` 模式外结合上下文查看或切 `本地下载` 获取可用文件”（**绝不写入 `http://127.0.0.1:...` 或任何前端源地址**）。对所有 `<a>`：若 `href` 解析后协议非 `http:`/`https:`/`mailto:`（如 `javascript:`、`vbscript:`、`data:text/html`）或为无 `href` 空链接，则将 `<a>` 替换为其子节点（剥标签保留文字）；`removeEmptyLinks=true` 时把 `href=\"#\"` 或等于 `resolvedBaseUrl + \"#\"` 的空跳转链接同样还原为纯文本。移除输出子树中任何 `<base>`。③ **移除样式表与临时标记**：移除 `<style>`、`<link rel=\"stylesheet\">`、`<meta>`、残留 `<script>` 与 `<link>`；移除全部元素的 `data-w2m-uid`、`data-w2m-restored`、`data-w2m-keep-panel`、`data-w2m-raw-src` 属性（**保留 `data-tex`、`data-w2m-math`、`data-code-lang`**）。④ **零宽字符与 NBSP 清理**（`stripZeroWidth=true`）：`TreeWalker` 遍历文本节点跳过 `<pre>`/`<code>` 内部，删除 `U+200B/C/D/FEFF` 并将 `\\u00A0` 替换为普通空格 `' '` | 产出唯一 `convertedSourceHtml` 与对应的 `convertedSourceDoc`，同时供 Turndown、左栏“仅看转换范围”预览与漏斗 `source` 段统计使用 |"
text = replace_line(text, "| **Step 7** | 通用修复、净化", step7_line)

# 5.2 createTurndownService code block replacement
code_start = text.index("export function createTurndownService(s: ConversionSettings): TurndownService {")
fence_open = text.rfind("```ts", 0, code_start)
fence_close = text.index("\n```", code_start) + len("\n```")
new_code_block = '''```ts
import TurndownService from 'turndown';
import { tables, taskListItems } from 'turndown-plugin-gfm';

// 含代码块、嵌套表格或合并单元格的表格无法用单行 GFM 管道安全表达 -> 保留语义 HTML
export function isComplexTable(tableEl: Element | null): boolean {
  if (!tableEl || tableEl.tagName !== 'TABLE') return false;
  return !!tableEl.querySelector('pre, table, [colspan]:not([colspan="1"]), [rowspan]:not([rowspan="1"])');
}

export function createTurndownService(s: ConversionSettings): TurndownService {
  const td = new TurndownService({
    headingStyle: s.headingStyle,
    bulletListMarker: s.bulletListMarker, // 默认显式 '-'
    codeBlockStyle: s.codeBlockStyle,
    emDelimiter: s.emDelimiter,
    strongDelimiter: s.strongDelimiter,
    linkStyle: s.linkStyle,
    linkReferenceStyle: s.linkReferenceStyle,
    hr: s.hr,
  });

  // 1. GFM 子插件按开关单独挂载（不整体 .use(gfm)）
  if (s.tables) {
    td.use(tables); // 含非标题行表格的 GFM keep 回退
    // 复杂表格（pre/嵌套/colspan/rowspan）保留干净 HTML <table>，不进管道折叠（I2 整改）
    // 注意：必须在 if (s.tables) 内注册，tables=false 时不注册（满足 P0-4 用例 3）
    td.addRule('w2mComplexTableHtml', {
      filter: (node) => node.nodeName === 'TABLE' && isComplexTable(node as HTMLElement),
      replacement: (_content, node) => '\\n\\n' + (node as HTMLElement).outerHTML + '\\n\\n',
    });
  }
  if (s.taskListItems) td.use(taskListItems);

  // 2. 自定义规则在 .use() 后注册（addRule 的 unshift 使其排在内置/GFM 规则之前）
  if (s.strikethrough) {
    td.addRule('w2mStrikethrough', {
      filter: ['del', 's', 'strike'],
      replacement: (content) => (content.trim() ? `~~${content}~~` : ''),
    });
  }

  // 非复杂表格的管道转换规则：filter 与 w2mComplexTableHtml 互斥（排除 closest table 为复杂表的单元格）
  if (s.tables && s.tableSafety) {
    td.addRule('w2mTableCell', {
      filter: (node) => {
        const el = node as HTMLElement;
        return (el.tagName === 'TH' || el.tagName === 'TD') && !isComplexTable(el.closest('table'));
      },
      replacement: (content, node) => w2mCell(content, node as HTMLElement),
    });
    td.addRule('w2mTableRow', {
      filter: (node) => node.nodeName === 'TR' && !isComplexTable((node as HTMLElement).closest('table')),
      replacement: (content, node) => w2mRow(content, node as HTMLTableRowElement),
    });
    td.addRule('w2mTable', {
      filter: (node) => {
        const t = node as HTMLTableElement;
        return t.nodeName === 'TABLE' && !isComplexTable(t) && isHeadingRowW2M(t.rows[0]);
      },
      replacement: (content) => '\\n\\n' + content.replace(/\\n{2,}/g, '\\n').trim() + '\\n\\n',
    });
  }

  if (s.smartCodeBlock) {
    td.addRule('w2mPre', {
      filter: 'pre',
      replacement: (_content, node) => formatCodeBlock(node as HTMLElement, s.codeBlockStyle),
    });
  }

  if (s.keepMathLatex) {
    td.addRule('w2mMath', {
      filter: (node) => node.nodeType === 1 && node.hasAttribute('data-w2m-math') && node.hasAttribute('data-tex'),
      replacement: (_content, node) => {
        const el = node as HTMLElement;
        const tex = (el.getAttribute('data-tex') || '').trim().replace(/\\s+/g, ' ');
        if (!tex) return '';
        return el.getAttribute('data-w2m-math') === 'block' ? `\\n\\n$$${tex}$$\\n\\n` : `$${tex}$`;
      },
    });
  }

  if (!s.keepImages) {
    td.addRule('w2mSkipImage', { filter: 'img', replacement: () => '' });
  }

  return td;
}
```'''
text = text[:fence_open] + new_code_block + text[fence_close:]

# Note after w2mCell bullet about complex table fallback (I2 evidence)
text = insert_after_line(
    text,
    "`w2mCell(content, cellEl)`：",
    "  - **复杂表格互斥回退说明（I2 整改）**：上述 `w2mCell` 换行折叠只作用于普通文本单元格。含 `<pre>` 代码块、嵌套 `<table>` 或 `colspan`/`rowspan` 合并单元格的表格由 `isComplexTable` 识别后走 `w2mComplexTableHtml`（保留清理后的语义 HTML `<table>` 原结构，Step 2/7 已去除 `script`/`on*` 与临时属性），不进入单元格折叠。评审前实测曾把单元格 `<pre>` 压成一行 `` ``` line1 = 1 ... ``` `` 导致回读后 `<pre>` 消失；采用互斥回退后实测普通表仍为正常 GFM 管道（回读列数与文本一致），含 `<pre>` 表回读后 `<pre>` 保留在 `<td>` 内且代码文本逐字不变（详见 `M1-3-r2` 回归记录 `I2-1`/`I2-2`）。",
)
# Fix nested code backticks in markdown text: replace the inline `` ``` `` with code span of 3 backticks safely? Simplify wording without literal triple backticks outside fence:
text = text.replace("曾把单元格 `<pre>` 压成一行 `` ``` line1 = 1 ... ``` `` 导致回读后 `<pre>` 消失", "曾把单元格 `<pre>` 的多行围栏压成一行反引号文本导致回读后 `<pre>` 元素消失")

# S4: DOMPurify hook pre-clean non-checkbox input instead of removeChild inside hook
text = replace_line(
    text,
    "`uponSanitizeElement(node, data)`：若 `data.tagName === 'input'`",
    "     - **消毒前预清洗（S4 整改，不在 hook 内直接改 DOM 结构）**：在把渲染 HTML 交给 DOMPurify 前，先用 `DOMParser` 解析并移除其中所有 `type` 非 `checkbox` 的 `<input>`（序列化回字符串后再调 DOMPurify）；`uponSanitizeElement(node, data)` hook 只对保留的 `<input>` 强制 `setAttribute('type', 'checkbox')` 与 `setAttribute('disabled', '')` 并删除 `form` 属性（不调用 `parentNode.removeChild`，避免干扰 DOMPurify 内部遍历状态）：",
)

# S2: YAML single serializer wording
text = replace_line(
    text,
    "字符串统一用 `yaml.stringify({ ... })`",
    "  - `frontmatter`（默认）：`---\\n` 开始，按字段顺序输出非空真实字段（`title` 必写；`source` 仅合法 http(s) 写；`author` 仅非空写；`published` 仅非空写；`created` 必写本地 `YYYY-MM-DD`），**字符串序列化统一只用 `yaml` 库**（S2 整改：通过 `yaml` 库将标量设为双引号风格节点（`Scalar` type 设为 `QUOTE_DOUBLE`）后用 `YAML.stringify(doc)` 输出，全项目只有这一条 YAML 序列化路径，不与 `JSON.stringify` 手工拼接混用），结束 `---\\n\\n` 后接正文（不额外制造正文重复大标题）。",
)

# I1: preview srcdoc builder line (line containing srcdoc 预览文档构造安全)
preview_builder_line = "   - **srcdoc 预览文档构造安全与防链接自导航（I1 整改）**：用浏览器原生 DOM 解析原输入 HTML → 先删除原文档中所有 `meta[http-equiv]`（含攻击者自带 CSP meta 与 `meta refresh` 跳转）、所有 `<script>` 节点与所有元素的 `on*` 属性及 `srcdoc` 属性（点选预览面向原始可见结构，`uid` 属性保留用于映射）→ 在 `<head>` 第一个子节点位置用 `insertBefore` 插入 CSP `<meta http-equiv=\"Content-Security-Policy\" content=\"script-src 'none'; object-src 'none'\">`，第 2 个位置插入合法 http(s) `<base href=\"baseUrl\">`（若 `baseUrl` 非空；包内已映射资源已替换为绝对 `previewUrl` 不受 `<base>` 影响）→ 包内资源 `src`/`href`/`data-src` 匹配 `EmbeddedResource.refs` 的替换为绝对 `previewUrl` → **移除全部可导航链接属性（防 iframe 自导航核心）**：遍历所有 `<a>`，若有 `href` 属性则把原值 `setAttribute('data-preview-href', rawHref)` 并 `setAttribute('title', rawHref)`（用户悬停可在原生提示中看到原 URL），随后 `removeAttribute('href')`、`removeAttribute('target')`、`removeAttribute('ping')`、`removeAttribute('download')` → 附加内联预览样式 `a[data-preview-href]{color:inherit;text-decoration:underline dotted;cursor:help;}` → 序列化 `<!DOCTYPE html>` + `documentElement.outerHTML` 作为 `srcdoc`。**为什么必须在结构层去 `href`**：真实 Chrome 已实测 `sandbox=\"\"` 下 `iframe.contentDocument === null`（父页面无法挂内部监听），而禁脚本沙箱**允许链接在 iframe 内部自导航**（无监听实测 `load` 次数 1→2）；去掉 `href` 后链接在无障碍树中为纯文本不可聚焦激活，实测隔离上下文中键盘 `Enter`/`Tab`/`Enter` 尝试后 `load` 恒为 1、`contentDocument` 仍为 `null`（证据见 `M1-3-r2`）。"
text = replace_line(text, "**srcdoc 预览文档构造安全", preview_builder_line)

# I1: event interception & cleanup bullet replacement
event_line = "- **事件拦截双层机制与清理（P0-10 安全约束、验收 7 与 I1 整改）**：① **结构层（覆盖全部左栏预览，含 `sandbox=\"\"`）**：预览 `srcdoc` 已在构造时移除所有 `<a>` 的 `href`/`target`/`ping`/`download` 属性（转存 `data-preview-href`/`title`），沙箱内不存在可导航超链接，同时移除了所有 `<script>` 与 `meta[http-equiv]`，因此 `sandbox=\"\"` 不可读 DOM 也不会发生链接自导航或 meta refresh 跳转；② **监听层（仅在 `sandbox=\"allow-same-origin\"` 且 `iframe.contentDocument` 可读的点选/标记场景启用）**：父页面在 iframe `load` 事件后于 `iframe.contentDocument` 捕获阶段监听 `click`（对交互元素执行 `e.preventDefault(); e.stopPropagation()` 防残余行为，点选激活时把点击候选交点选逻辑处理）与 `submit`（`preventDefault`），键盘 `keydown`（`Escape` 退出、`ArrowUp`/`ArrowDown` 调整粒度）绑定在**父窗口**捕获阶段（当焦点不在输入框/编辑器内且点选激活时拦截方向键并 `preventDefault` 防页面滚动）；③ **清理**：所有监听器函数引用存入 `cleanups: (() => void)[]`，在组件卸载、`srcdoc` 重新赋值前、React `key` 变化销毁旧 iframe 前、退出点选时逐个执行 `removeEventListener` 并清空覆盖层容器 `replaceChildren()`（P0-10 验收 7 断言退出后监听器与覆盖层全部清理、恢复进入前视图与“仅看转换范围”状态）。**明确禁止**在 `sandbox=\"\"` 场景编写访问 `iframe.contentDocument` 挂监听的代码（该值恒为 `null`）。"
text = replace_line(text, "**事件拦截与清理（P0-10 安全约束与验收 7）**", event_line)

# Also fix any remaining mention in 7.1 sandbox table or 7.3 text about "预览内链接已阻止跳转" old line? Replace line containing "提示“预览内链接已阻止跳转" if still exists (was inside old event line, already replaced).

# S3: concurrency reducer merge note in link C and link D
text = insert_after_line(
    text,
    "5. 未手改或确认后重算：控制器在后台异步执行 `convertSourceDocument`",
    "6. **并发归并红线（S3 整改）**：重算完成不通过 `setMarkdown(控制器缓存的旧字符串)` 方式写状态，而是 `dispatch({ type: 'recomputeCompleted', documentId, computeSeq, result })`；reducer 核对 `documentId` 与 `computeSeq` 仍为当前最新才原子替换 `ConversionResult`（手改 `isDirty` 已在重算前经确认清零或保留用户确认后的新值）。",
)
text = replace_line(
    text,
    "- **关键防覆盖设计**：图片下载过程中用户仍可浏览左栏和修改右栏文字",
    "- **关键防覆盖设计（reducer 原子归并，S3 整改）**：图片下载过程中用户仍可浏览左栏、修改右栏文字或调整参数。子批 API-4 返回后，控制器**不缓存不拼接 `markdown`**，只派发 `dispatch({ type: 'imageBatchCompleted', documentId, batchSeq, response })`；由 `sessionReducer` 以当前最新 `state` 中的 `markdown` 调用 `replaceImageTargets` 做图片 token 级纯函数合并并同步更新 `ImageAsset[]`（reducer 核对 `documentId` 一致且该项仍处于对应下载任务批次），这样用户在下载/重算交叉期间的手改正文与最新重算结果绝不会被旧闭包覆盖。",
)

# 13.1 jsdom geometry note after frontend unit test row
text = insert_after_line(
    text,
    "| 前端纯函数单元与属性测试 |",
    "| 流水线几何与计算样式快照测试 | Step 3③ 折叠恢复可见判定、Step 5② ≤2px 追踪块与隐藏判定、Step 5③ fixed/sticky 几何阈值 | Vitest + `createSnapshotMapStyleProbe(预置 ElementStyleSnapshot Map)` 注入明确矩形/样式快照（不依赖 jsdom 默认布局） | 注入不同几何/样式快照断言预期保留或删除（如 `1400×300` 大横幅保留、`100×60` 贴边含链接挂件删除） | 5C |",
)
text = insert_after_line(
    text,
    "> **使用 Node 24 原生 WebSocket + CDP",
    "",
) if False else text
# Insert jsdom warning paragraph right before "### 13.2" heading instead (safer placement)
jsdom_warn = "> **jsdom 几何测试红线（I3 整改）**：jsdom 没有真实排版引擎，`getBoundingClientRect()` 默认对所有元素返回 `{width:0, height:0}`（已实测宽 `1400` 高 `300` 的 fixed 大横幅在 jsdom 中被误算为 `0×0` 触发小挂件删除规则，注入真实尺寸快照后判定正确）。因此：① 业务流水线代码中**禁止直接调用 `getBoundingClientRect()`/`getComputedStyle`**，统一通过 `deps.styleProbe` 快照读取；② Vitest 中测试几何阈值一律用快照表注入具体数值；③ 类样式隐藏、外链 `<link>` CSS、真实 fixed 尺寸判定用例（P0-5 用例 1、5、12、14、15）必须在**真实 Chrome**离屏 iframe 中执行，不得用 jsdom 默认行为充当通过证据。\n\n"
text = text.replace("### 13.2 “独立解析器在干净环境回读”验收方法", jsdom_warn + "### 13.2 “独立解析器在干净环境回读”验收方法", 1)

# I5: add PRD case 1 raw-full test baseline note after use case 7 paragraph
case7_line_marker = "- **用例 7（P0-5）预期笔误处理**"
case1_note = "- **用例 1（P0-5）`raw-full` 预期断言口径（消除主句与括号例外张力，I5 整改）**：冻结 PRD 用例 1 主句写“导航/侧栏/页脚/悬浮广告/弹窗均不进入 Markdown”，括号内补充“`原始全文` 允许保留未被特征去噪清除的普通静态链接文本”。若按主句对三档一刀切写断言，`raw-full` 保留可见侧栏链接的行为会误判失败。测试基准统一采用以下分模式断言口径（**不改冻结 PRD 文件与哈希**）：① `smart` 与 `denoised-full`：断言导航、左右侧栏、页脚、悬浮广告与弹窗均不进入 Markdown；② `raw-full`：断言隐藏重复副本、非豁免隐藏块、`position:fixed` 悬浮广告与 `role=dialog` 弹窗均不进入 Markdown，但**允许**未被特征去噪移除的可见普通静态链接文本（如侧栏链接文字）存在。此口径列入 `M1-3-r2` 验收摘要「请用户判断」请用户确认。"
text = insert_after_line(text, case7_line_marker, case1_note)

# Update 17.1 section: 4 items to confirm
s171 = text.index("### 17.1 提请用户在本次验收一并判断的事项")
e171 = text.index("### 17.2 已识别的技术风险与应对")
new_171 = """### 17.1 提请用户在本次验收一并判断的事项（详细说明见验收摘要）

1. **技术栈与精确依赖基线确认（H-5）**：你跳过了逐项选型弹窗，Agent 已按约束选定并实测推荐：React `19.3.1` + Vite `7.3.8` + TS `5.9.3` + Radix Primitives + Tailwind `4.3.5`（评审整改后归入 `devDependencies` 构建期依赖）+ `lucide-react` + CodeMirror 6 子包懒加载；后端 FastAPI `0.168.4`（不加 `[standard]`）+ Uvicorn `0.58.0` + uv；包管理 `pnpm 12.23.0`（24h 冷静期零豁免）+ `uv.lock`。移动分组后前端 `dependencies` 为 **22 项**、`devDependencies` 为 **14 项**。备选 `Vue 3.5.48 + Reka UI + Tailwind` 实测首屏更小（206.8 KB vs 248.5 KB），若你偏好 Vue 可在验收时提出。
2. **PRD `P0-5` 用例 7 URL 预期笔误勘误**：冻结 PRD 用例 7 `finalUrl=https://target-site.com/post/` + `href="./doc"` 期望写为 `https://target-site.com/doc`，标准 `new URL` 结果为 `https://target-site.com/post/doc`。**推荐不改冻结 PRD**，代码严格用标准 `new URL`，测试基准预期勘误为 `https://target-site.com/post/doc`（保留“绝不含 localhost”核心断言，且新增空 `baseUrl` 下绝不产生 localhost 链接的回归用例）。
3. **非点选完整原网页去噪标记的沙箱细化口径**：需要父页面读 DOM 的场景（点选模式，或完整原网页且“标记已去噪区域”开启时）采用 `sandbox="allow-same-origin"`（**永不带 `allow-scripts`**）+ `<head>` 首位 CSP meta `script-src 'none'; object-src 'none'` 并销毁重建 `<iframe>`；无需读 DOM 的隔离预览（含默认“仅看转换范围”）保持 `sandbox=""` 最高隔离，且预览 `srcdoc` 已通过结构层移除 `a[href]` 保证不会自导航。
4. **PRD `P0-5` 用例 1 `raw-full` 断言口径**：主句与括号例外存在字面张力，推荐测试断言按分模式执行——`smart`/`denoised-full` 严格断言导航/侧栏/页脚/悬浮/弹窗不出现；`raw-full` 断言隐藏副本、非豁免隐藏块与悬浮弹窗不出现，允许可见普通静态侧栏链接文本保留（不改冻结 PRD 文件与哈希）。

"""
text = text[:s171] + new_171 + text[e171:]

# Update 17.3 snapshot note to reflect persistent workspace .artifacts storage (I4 fix)
text = replace_line(
    text,
    "**系统临时目录下的 spike 产物保留说明**",
    "- **快照与验证证据持久化位置（I4 整改）**：评审复核发现，先前存放在系统临时目录 `%TEMP%` 的验收快照与 spike 工作目录文件在跨会话后被宿主环境清理（目录仍在但内部文件为 0，原 `M1-3-r1` 的临时快照路径已不可回取；当时工作区 `docs/` 文件与记录哈希 12/12 一致未丢）。因此 `M1-3-r2` 起**验收快照、`manifest.json`、可复跑回归脚本与原始测试日志统一持久保存在工作区 `docs/test/evidence/M1/M1-3-r2/` 目录内**（该路径已被 `.gitignore` 的 `**/.artifacts/` 忽略，不进 Git 索引，但随工作区文件系统持久保存），不再把 `%TEMP%` 当作基线回取位置。",
)

# Add coverage matrix regression supplement note right before ### 10.2
cov_note = "> **评审整改验证补充（M1-3-r2）**：针对本轮评审修复的 B1（空基准防 localhost）、B2（主标题唯一恢复）、B3（Tab 激活快照）、B4（根节点自身豁免防内层广告）、I1（预览去 `href` 防自导航）、I2（复杂表格 HTML 回退）、I3（`StyleProbe` 注入防 jsdom 零矩形误判）已编写 11 项针对性回归用例并全部实跑通过，同时在真实 Chrome 隔离上下文中验证预览去 `href` 后键盘激活零自导航（证据与脚本见 `M1-3-r2` 记录与工作区 `docs/test/evidence/M1/M1-3-r2/evidence/`）。\n\n"
text = text.replace("### 10.2 NFR 与关键约束承接矩阵", cov_note + "### 10.2 NFR 与关键约束承接矩阵", 1)

# Also update 18 ADR table text "随 M1-3-r1 验收" already replaced by M1-3-r2 global replace; update 17.3 mentions if any other temp snapshot wording exists:
# Escape pipes inside inline code spans in table rows to guarantee column counts
def escape_pipes_in_code(line: str) -> str:
    if not line.lstrip().startswith("|"):
        return line
    return re.sub(r"(`+)(.+?)\1", lambda m: m.group(1) + m.group(2).replace("|", r"\|") + m.group(1), line)

final_lines = [escape_pipes_in_code(l) for l in text.split("\n")]
final_text = "\n".join(final_lines)
P.write_text(final_text, encoding="utf-8")
print("TECH_ARCH_UPDATED_OK, lines =", len(final_lines), "bytes =", P.stat().st_size)
