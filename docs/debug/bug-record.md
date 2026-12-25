# Bug 原始记录

## [Bug-006] 生产入口 App.tsx 以渲染期 ref 作 getState 导致点选/撤销/重置按上一次 settings 重算不生效

- **ID**：Bug-006
- **日期**：2026-12-26
- **发生阶段/切片**：步骤 7 系统联调（`T-043` 点选正文+点选排除+恢复三件套真实 Chrome 跨模块联调发现，归属 `App.tsx` 状态装配与 `sessionController` 即时重算衔接）
- **严重程度**：High（P0-10 核心人工纠偏在真实入口首次操作普遍失效：点选正文锁定后右栏不按容器裁剪、点选排除后右栏不去除被排除块、撤销/重置后右栏不恢复，仅选择器设置字段变化与界面徽标/chips 变化，出现“栈里有规则但正文没排除”的状态与结果错位）
- **关联任务/变更**：`T-043`（联调发现并按纯实现缺陷在联调范围最小修复）；根因涉及 `App.tsx` 装配方式，不修改已验收冻结 PRD/API 契约字段或 `sessionReducer` 状态语义，无 CHG
- **影响对象/影响范围**：生产真实入口 `<App />`（`5180` 开发与 `18080` 同源构建产物）下所有立即触发本地重算的点选会话动作（`requestPointCommit` 点选正文锁定/点选排除、`undoPointExclude` 撤销上次、`removePointExcludeAt` chip 删除与红标恢复、`resetPointAll` 全部重置、`unlockSelection` 徽标解锁）。走 300ms 防抖的 `updateSettings`（三档切换、手输 CSS 输入）因防抖窗口大于 React 重渲染耗时通常不受影响。
- **现象**：在隔离 Chrome 中对真实入口执行「开启点选 → 点选正文锁定 `#main-article` → 切点选排除点击框内块」，`state.settings.includeSelector` 与 `state.settings.pickedExcludeStack` 已正确更新、锁定徽标与 chips 已显示，但右栏 Markdown（`state.result.markdown` 与编辑器文本）仍保留被排除的推广块，`convertedSourceHtml` 也未按新栈剔除，`removedRegions` 无对应 `manual` 项；连续操作时每次重算使用的都是「上一次」的选择器/排除栈，出现滞后一拍的效果。
- **复现步骤**：
  1. 隔离 Chrome 打开 `http://127.0.0.1:5180` 或 `http://127.0.0.1:18080`，抓取一篇 `<article id="main-article">` 内含可见残留块（`id` 非噪声词根、正文长度充足）的文章。
  2. 点「点选」开启点选，点选正文锁定 `#main-article`（`includeSelector` 变为 `#main-article`），切「点选排除」点击框内残留块（`pickedExcludeStack` 变为非空），等待本地重算完成。
  3. 观察右栏 Markdown：仍包含刚被点选排除块的文本；再点「撤销上次」或「全部重置」，`settings` 已清空但右栏 Markdown 未恢复。
  4. 最小自动化复现：挂载真实 `<App />`（`useReducer` + `stateRef` + `getState: () => stateRef.current`），调用 `await controller.requestPointCommit({ includeSelector: '#main-post' })` 并检查传给 `convertSourceDocument` 的 `settings.includeSelector`。
- **根因**：`App.tsx` 中 `const [state, dispatch] = useReducer(sessionReducer, ...)`，控制器以 `getState: () => stateRef.current` 读取状态，而 `stateRef.current = state` 只在 React 组件渲染期间赋值。`sessionController` 的所有立即点选动作实现均为同步执行 `dispatch(action)` 后紧接着 `await afterPointActionIfApplied()` → 立即 `runRecomputeNow()` → `const s = getState()` 构造 `settingsSnapshot`：此时 React 尚未重渲染，`stateRef.current` 仍是 **dispatch 之前**的旧状态快照，因此流水线以旧 `includeSelector`/`pickedExcludeStack` 完成重算并经 `recomputeCompleted` 正常落库，无任何报错或警告。既有单元测试均使用「同步可变闭包 `let s` 立即更新」的 mock store 注入 `dispatch`/`getState`，从未模拟 React `useReducer` 的延迟渲染语义，导致漏检。
- **解决方式**：在 `App.tsx` 中为控制器与挂载 effect 提供同步镜像 `dispatch` 包装：内部保留 `baseDispatch`（React `useReducer` 派发函数），包装 `dispatch(action)` 先执行 `stateRef.current = sessionReducer(stateRef.current, action)` 同步推进 `stateRef` 镜像，再调用 `baseDispatch(action)` 派发 React 状态更新；`getState: () => stateRef.current` 因此在同一同步 tick 内即可读到刚派发生效的最新 `SessionState`。`sessionReducer` 已核实为纯函数（无 `Date.now`/`Math.random`/`crypto` 等非确定性调用），同一前置状态与同一 action 分别计算出的 React state 与 ref 镜像完全一致；挂载 `prefsLoaded` 也走同一包装 `dispatch` 保证镜像同步。不改动 `sessionReducer` 任何业务分支、不改 `sessionController` 接口签名。
- **修复产物/版本**：`web/src/App.tsx`（生产代码，2 处最小修改）；新增 `web/src/views/bug006AppPointSync.test.tsx`（真实 `<App />` 集成测试）；纳入当前工作区步骤 7 联调修复候选（未执行 Git 提交）。
- **验证证据**：
  - 测试先行失败复现：`docs/test/evidence/M1/M1-7-r1/logs/bug006-repro-fail.log`（未修复代码真实 `<App />` 挂载后执行 `requestPointCommit({ includeSelector: '#main-post' })`，传给 `convertSourceDocument` 的 `settings.includeSelector` 实测为 `''` 而非 `'#main-post'`，断言失败 exit 1）。
  - 修复后同测试转绿：`docs/test/evidence/M1/M1-7-r1/logs/bug006-repro-pass.log`（锁定 `#main-post`、排除 `#promo-in`、撤销恢复、再排除后 `resetPointAll` 清空解锁四步控制器实参 `settings` 与 CodeMirror 实际文本均即时一致，1/1 通过 exit 0）。
  - 全量前端 Vitest：`docs/test/evidence/M1/M1-7-r1/logs/vitest-after-bug006.log`（**194/194 通过、28 文件**，exit 0，原 188 项无回归）；`tsc`/`eslint`/`vite build` 全 exit 0。
  - 真实 Chrome 跨模块联调：T-043 点选正文/排除/撤销/chip/红标/重置保留手输 CSS/Esc 退出全链路在 `5180` 与 `18080` 通过（报告 `docs/test/evidence/M1/M1-7-r1/t043-main-link-report.json`，`row2` 两组 `pass=true`）。
- **受影响阶段重验**：按 `STEP-7.md`「纯实现缺陷在当前联调范围按 Bug 分级记录修复；修复后重跑受影响链路」在步骤 7 `T-043` 内闭环，步骤 5C 历史已验收阶段与快照保持不动；相关全量 Vitest/tsc/eslint 与 T-043 主链路 E2E 已重跑通过。
- **关联 Bug**：无
- **状态**：已解决

### 时间线

- 2026-12-26 00:25～00:33（UTC+8）：`T-043` Row 2/Row 4 出现「排除栈与 chips 已变、右栏正文未排除」现象；通过纯引擎直调对照（引擎结果正常剔除）与 `querySelectorAll`/`DOMParser` 跨 realm 插桩确认 Step 6 未收到新栈，沿 `runRecomputeNow` → `getState` 追溯到 `App.tsx` `stateRef.current` 渲染期更新滞后于同步 `dispatch`。
- 2026-12-26 00:37～00:38（UTC+8）：登记 `Bug-006`，编写真实 `<App />` 测试先行跑出 `includeSelector` 实测 `''` 失败（`bug006-repro-fail.log`）→ 在 `App.tsx` 加同步镜像 `dispatch` 后 1/1 转绿，全量 Vitest 194/194 通过并重新构建 `web/dist`，T-043 真实浏览器 Row 2 联调通过，`Bug-006` 更新为 `已解决`。

---

## [Bug-005] smart 默认模式下手输 CSS 与非 #id 点选排除被 Readability 属性/结构改写屏蔽而静默失效

- **ID**：Bug-005
- **日期**：2026-12-26
- **发生阶段/切片**：步骤 7 系统联调（`T-043` 点选与手输 CSS 联动验证发现，归属流水线 Step 4 `smart` 范围提取与 Step 6 排除规则执行模块 `step4Scope.ts` / `step6Exclude.ts`）
- **严重程度**：High（默认 `smart` 模式下用户明确配置的 `.类名` 手输 CSS 忽略规则和非 `#id` 的点选排除选择器在转换结果中不生效、正文仍输出被排除内容，且不产生 `manual`/`manual-css` 移除记录导致左栏红斜纹/手动 CSS 忽略标记缺失）
- **关联任务/变更**：`T-043`（纯实现缺陷在联调范围最小修复，不改冻结 PRD、不改 `api-contract.md`、不改 `ConversionSettings`/`removedRegions` 字段），无 CHG
- **影响对象/影响范围**：非锁定的 `smart`（智能正文，默认模式）路径下所有通过 `class`、带 `div` 标签路径或非 `#id` 复合选择器指定的 `customCssSelectors` 与 `pickedExcludeStack` 规则（含 Readability 将 `<div>` 重写为无类 `<p>` 或剥除 `class` 的所有目标块）。`denoised-full`、`raw-full` 及 `includeSelector` 锁定的路径原逻辑在 `workDoc` 原生子树上匹配，不受影响。
- **现象**：
  - 在 `smart` 模式输入框输入手输 CSS 忽略规则 `.css-hide-block`（目标块确在 `convertedSourceHtml` 中），`settings.customCssSelectors` 已更新且本地重算已执行（`computeSeq` 递增），但 Markdown 仍包含该块文字、`removedRegions` 中 `manual-css` 记录为 0 条，左栏也无「手动 CSS 忽略」标记。
  - 未锁定时点选排除一个无 `id` 的残留块（生成选择器如 `.promo-inner-box` 或类路径），排除栈 `pickedExcludeStack` 已追加该规则，右栏 Markdown 却仍保留被排除内容。
  - 对照实验：同一选择器 `#id` 在 `smart` 下可命中；`.class` 选择器在 `denoised-full`/`raw-full` 下可正常移除并记录 `manual-css`。
- **复现步骤**：
  1. 构造正文页：`<article><h1>标题</h1><p>长正文段落...</p><section class="css-hide-block"><p>需剔除内容...</p></section><p>长正文段落2...</p></article>`。
  2. 以 `contentMode: 'smart'`、`customCssSelectors: ['.css-hide-block']` 调用 `convertSourceDocument` / `runPipeline`（非锁定）。
  3. 观察 `convertedSourceHtml`：`<section>` 仍在且 `class="css-hide-block"` 已消失，文本未被移除；`removedRegions` 无 `manual-css` 项。同样传入 `pickedExcludeStack: ['.promo-inner-box']` 时目标 `<div>` 被 Readability 改写为 `<p>`，`pickedExcludeStack` 选择器同样无法命中。
- **根因**：`smart` 模式 Step 4 `trySmartMode` 使用 `@mozilla/readability`（`0.6.0`）提取正文并 `importNode` 到新建的 `wrapper` 作为 `ctx.scopeRoot`：Readability 在 `_clean` 中按 `classesToPreserve` 白名单剥除普通元素的 `class` 属性（`Readability.js:418-427`），并将部分仅含内联内容的 `<div>` 重写为 `<p>` 或解包容器，使原 DOM 的类名、标签路径丢失。而 Step 6 `runStep6Exclude`（`step6Exclude.ts`）只对 Readability 重建后的 `ctx.scopeRoot` 执行 `root.querySelectorAll(rule)` 匹配字符串选择器（插桩实测 `root.querySelectorAll('.manual-hide-me')` 返回 `count: 0`），导致所有非 `#id` 选择器静默命中 0 个节点，`removeWithRecord` 从未调用。PRD Step 6 与 P0-10 要求手输 CSS 与点选排除选择器在转换源内部子节点命中即移除并记录原因，该实现对 Readability DOM 改写后的节点直接做原选择器匹配未考虑属性丢失，属实现层对上游库行为假设偏差的纯实现缺陷。
- **解决方式**：
  1. `step6Exclude.ts`：内部 `applySelectorRules` 增加可选 `rootOverride` 参数（默认仍为 `ctx.scopeRoot`，原 `runStep6Exclude` 行为完全不变）；新增导出 `runSmartPreReadabilityExclude(ctx)`，在 `workDoc.body`（保留完整 `class`/`id`/标签结构与 `data-w2m-uid`）子树上复用**同一** `applySelectorRules` 函数执行 `pickedExcludeStack`（`manual`）与 `customCssSelectors`（`manual-css`）去重后的规则——保留 `body` 根保护（`el !== body && root.contains(el)`）、`EXCLUDE_ROOT_SKIPPED` 根跳过警告、`INVALID_SELECTOR` 单规则异常隔离跳过及精确 `reasonLabel`/`excludeSelector` 记录。
  2. `step4Scope.ts`：在 `runStep4Scope` 非锁定 `smart` 分支调用 `trySmartMode` 之前调用 `runSmartPreReadabilityExclude(ctx)`。被排除节点在 Readability 提取前已从 `workDoc` 移除，故既不进入 `wrapper`/`convertedSourceHtml`/Markdown，又携带原 `data-w2m-uid` 进入 `ctx.removedItems` 与 `removedRegions`（`finalizeRemovedRegions` 按 `record.uid` 聚合且 `manual`/`manual-css` 优先级高于范围裁减类），左栏预览按 `uid` 精准叠加红色「已排除」与浅灰蓝「手动 CSS 忽略」标记；Step 6 常规调用保留作幂等兜底（已移除节点不会重复命中）。锁定、`denoised-full`、`raw-full` 路径完全不改。
- **修复产物/版本**：`web/src/core/pipeline/step6Exclude.ts`、`web/src/core/pipeline/step4Scope.ts`（生产代码）；新增 `web/src/core/pipeline/bug005SmartExclude.test.ts`（5 个用例）；纳入当前工作区步骤 7 联调修复候选（未执行 Git 提交）。
- **验证证据**：
  - 测试先行失败复现：`docs/test/evidence/M1/M1-7-r1/logs/bug005-repro-fail.log`（未修复代码 5 项用例 **4 项失败** exit 1：类选择器手输 CSS 未移除且无 `manual-css` 记录、非 id 点选排除未移除、非锁定 `body` 根选择器未产 `EXCLUDE_ROOT_SKIPPED`、非法选择器同批合法规则未生效；锁定根保护基线用例通过）。
  - 修复后同测试转绿：`docs/test/evidence/M1/M1-7-r1/logs/bug005-repro-pass.log`（**5/5 通过** exit 0）。
  - 全量前端 Vitest：`docs/test/evidence/M1/M1-7-r1/logs/vitest-after-bug005.log`（Bug-005 修复时 **193/193** 通过；叠加 Bug-006 后最新 **194/194** 通过）；`tsc`/`eslint`/`vite build` 全 exit 0；后端 `ruff`/`mypy`/`pytest` 全 exit 0。
  - 真实 Chrome 跨模块联调：T-043 双入口点选正文/点选排除/三色红标/浅灰说明/恢复三件套/手输 CSS 保留与文件导入后点选复用全部通过（`docs/test/evidence/M1/M1-7-r1/t043-main-link-report.json`）。
- **受影响阶段重验**：按 `STEP-7.md`「纯实现缺陷在当前联调范围按 Bug 分级记录修复」在步骤 7 `T-043` 内闭环；已验收的 5C/5D/6 历史阶段结论与快照未回退未改动；受影响流水线单测、全量前端测试与 T-043 真实链路重跑全部通过。
- **关联 Bug**：无
- **状态**：已解决

### 时间线

- 2026-12-26 00:20～00:27（UTC+8）：`T-043` 首轮实测发现 `customCssSelectors` 已写入 `settings` 且重算已跑，但 `convertedSourceHtml` 仍含目标块；通过直接调用 `convertSourceDocument` 三档对照与 iframe realm `querySelectorAll` 插桩，定位为 Readability 剥除 `class`/改写标签导致 `scopeRoot.querySelectorAll` 0 命中。
- 2026-12-26 00:30～00:31（UTC+8）：登记 `Bug-005`，编写 `bug005SmartExclude.test.ts` 测试先行跑出 4/5 失败（`bug005-repro-fail.log`）→ 在 `step6Exclude.ts`/`step4Scope.ts` 实施共享函数预排除最小修复后 5/5 转绿、全量 Vitest 193/193 通过；随 `Bug-006` 一并重新构建并在 T-043 真实 Chrome 全链路复测通过，`Bug-005` 更新为 `已解决`。

---

## [Bug-004] 含 JS 入场占位隐藏（内联 visibility:hidden / opacity:0）的正文容器在静态抓取后被误判不可见丢弃，转换与网页预览仅剩标题几字

- **ID**：Bug-004
- **日期**：2026-12-25
- **发生阶段/切片**：步骤 6 前后端整合（用户 L3 试用候选 `M1-6-r1` 时发现，归属 URL 主链路转换正文提取与预览 `T-040`）
- **严重程度**：High（北极星「内容不缺失」核心链路：约 3.5 万字符公众号正文与 11 张表格全部丢失，仅剩 73 字且无任何告警）
- **关联任务/变更**：`T-040`；无 CHG（不改变接口路径、字段或 UI 结构，仅修正静态无脚本环境下正文提取与预览对「JS 就绪前占位隐藏内联样式」的识别）
- **影响对象/影响范围**：内联使用 `visibility: hidden`（常伴随 `opacity: 0`）且依赖页面 JS 执行后再揭示正文的网站（典型如微信公众号 `#js_content`，以及 Webflow/Framer/GSAP 等入场动画初始隐藏正文的站点）。在 `smart`、`denoised-full`、`raw-full` 三种正文模式及左栏「网页预览」均会表现为正文丢失或不可见。
- **现象**：用户以微信公众号文章 `https://mp.weixin.qq.com/s/Y2Yy3NM16FfT-Edqi_SI1w` 点击「解析并转化」后，界面出现报错反馈，且「网页预览」里面只有几个字。Agent 在隔离 Chrome 对 `18080` 复现：API-2 返回 HTTP 200、HTML 4.48 MB（正文容器 `#js_content` 内真实文本约 3.5 万字符），但漏斗显示「原始输入 11196 字 / 图 6 / 表 11 / 标题 21 → 转换源 73 字 / 图 0 / 表 0 / 代码 1 → Markdown 73 字」，正文 Markdown 只剩标题和一段「在小说阅读器读本章 / 去阅读」代码块，`warnings` 与界面 `notices` 均为空；关闭「仅看转换范围」查看完整原网页时，预览 iframe 中 `#js_content` 计算样式仍为 `visibility: hidden`、`opacity: 0`，可见正文文本长度仅 68 字符。
- **复现步骤**：
  1. 在 `http://127.0.0.1:18080`（或 `5180`）URL 输入框填入 `https://mp.weixin.qq.com/s/Y2Yy3NM16FfT-Edqi_SI1w`（编码自动识别，不勾选内网放行），点击「解析并转换」。
  2. 观察右侧 Markdown 与左侧「网页预览」：正文与表格全部消失，仅剩标题与「在小说阅读器读本章」短文本（73 字）；开启「原始全文」或关闭「仅看转换范围」同样看不到正文（被内联 `visibility: hidden; opacity: 0` 隐藏）。
  3. 离线最小复现素材：原始 HTML 中正文容器形如 `<div id="js_content" style="visibility: hidden; opacity: 0;">...大段正文/表格...</div>`（含丰富正文文本），外层有正常可见 `<h1>` 标题与一个可见的含 `<pre>` 的小浮层。
- **根因**：微信等服务端渲染页面为防止 FOUC 给正文容器内联写入 `style="visibility: hidden; opacity: 0; "`，依赖客户端 JS 加载后改为可见；本工具后端静态抓取（契约 P0-1 无头浏览器不进入 P0）与前端禁脚本预览 iframe 均不执行目标页 JS，导致该「JS 入场占位隐藏」永久残留并触发三处连锁失效：① Step 4 `smart` 模式的 `@mozilla/readability` 在 `Readability.js:2698` `_isProbablyVisible` 直接判断 `node.style.visibility != "hidden"`（内联样式），将整个 `#js_content` 子树跳过，只抓到标题与可见浮层（73 字）；而 `step4Scope.ts` `evaluateExtractedScope` 因提取残留里含一个 `<pre>`（浮层代码框）使 `hasPreOrTable=true`，绕过 `effectiveTextMinChars=80` 字数门槛误判 `valid=true`，未触发 `SMART_FALLBACK` 也无警告（`removedRegions` 全部为 `scope`）。② 若改用 `denoised-full`/`raw-full` 绕过 Readability，因 CSS `visibility` 可继承，父容器 `visibility:hidden` 使全部子元素计算样式均为 `visibility: hidden`，Step 3 `step3CodeFold.ts` 与 Step 5 `step5Denoise.ts` `runHiddenAndDuplicatePass`（L147）读取计算样式后把整棵正文子树当「不可见隐藏块」删除。③ 左栏预览 `previewDoc.ts` `buildPreviewSrcdoc` 保留内联 `visibility: hidden; opacity: 0` 而预览沙箱禁脚本，正文在预览中永远透明不可见。此外该页 `<title>` 为空字符串导致后端 `title` 返回 `null`（前端已通过 `<h1>`/meta 回退取得正确标题，非主因）。
- **解决方式**：新增纯函数 `revealInlineJsPlaceholderHidden(doc)`（定义于 `web/src/core/pipeline/step2Sanitize.ts`）并在两处调用：① `runStep2Sanitize` 末尾（Step 3 代码折叠与 Step 4 Readability `outerHTML` 序列化及 Step 5 `styleProbe` 之前，使 `workDoc` 计算样式同步变为可见）；② 左栏预览 `previewDoc.ts` `buildPreviewSrcdoc` 第 2 步清洗之后（仅改预览副本，解决禁脚本预览 iframe 永远等不到微信 JS 揭示的问题）。函数**仅**对同时满足「无 `hidden` 属性、非 `aria-hidden="true"`、内联 `style` 含 `visibility: hidden` 且不含 `display: none`」的元素移除内联 `visibility` 声明及同元素 `opacity: 0` 声明（若 `style` 清空则一并移除空 `style` 属性）；`display: none`（含与 `visibility:hidden` 同时出现的元素）、单独 `opacity: 0`、`hidden` 属性、`aria-hidden="true"` 一律保持原有语义不改写。未改 `evaluateExtractedScope` 阈值、未改 `Readability` 第三方库、未改任何接口字段或 UI 结构。
- **修复产物/版本**：`web/src/core/pipeline/step2Sanitize.ts`、`web/src/core/render/previewDoc.ts`（生产代码）；新增 `web/src/core/pipeline/bug004EntranceHidden.test.ts`（5 个用例）；`tests/contract/api_contract_check.py` 与 `tests/e2e/t040UrlIntegration.cjs`、`t041FileIntegration.cjs`、`t042ImageModes.cjs`、`t042ExportFlows.cjs` 仅新增可选环境变量 `S6_EVIDENCE_DIR`（默认仍输出 `M1-6-r1` 不变）以便修订回归写入独立目录 `docs/test/evidence/M1/M1-6-r2/`；纳入步骤 6 修订候选 `M1-6-r2`（`M1-6-r1` 的 `submission-snapshot/` 与其目录下 5 份原报告均已核验 SHA-256 原字节未动）。
- **验证证据**：
  - 测试先行失败复现：`docs/test/evidence/M1/M1-6-r2/logs/bug004-repro-fail.log`（未修复代码 5 项测试中 **4 项失败**，exit 1：`smart` 缺正文哨兵、`denoised-full` 缺正文哨兵、`raw-full` 缺正文哨兵、预览 `#js_content` 仍 `visibility === 'hidden'`；负向保护用例基线通过）。
  - 修复后同测试转绿：`docs/test/evidence/M1/M1-6-r2/logs/bug004-repro-pass.log`（**5/5 通过**，exit 0；确认 `display:none`、同时含 `display:none`、`hidden` 属性、纯 `opacity:0`、`aria-hidden="true"` 的内联样式/隐藏语义均未被误改）。
  - 真实微信公众号 URL 双入口隔离 Chrome 实测：**16/16 全部通过**（报告 `docs/test/evidence/M1/M1-6-r2/wx-bug004-browser-verify.json`，复跑脚本 `docs/test/evidence/M1/M1-6-r2/scripts/verify-wx-article.cjs`；截图 `wx-18080-full-preview.png`、`wx-5180-full-preview.png` 等已目视核对正文清晰可读）。实测指标：`18080` 与 `5180` 的 `smart` 模式均从修复前 `textChars=73`（表 0、标题 1）恢复为 **`textChars=10914`（原始 11196，保留率 97.5%）、表格 11/11、标题 21/21、代码块 2/2**；左栏「仅看转换范围」预览 `innerTextLen=13035`（`#js_content` `visibility: visible`、`opacity: 1`），关闭「仅看转换范围」完整预览 `innerTextLen=13294` 且正文首段完整可见；`denoised-full` 与 `raw-full` 亦完整保留正文；全程无错误级提示、无未捕获页面异常。
  - 整阶段质量门控与整合回归（同一 `M1-6-r2` 候选全绿，报告与日志均在 `docs/test/evidence/M1/M1-6-r2/`）：前端 `tsc`/`eslint` exit 0、`Vitest` **188/188**（26 文件，`logs/final-web-vitest.log`）、`vite build` exit 0；后端 `ruff`/`mypy` exit 0、`pytest` **200/200**（`logs/final-backend-pytest.log`）；全 5 接口契约 **79/79**（`api-contract-regression-report.json`）、T-040 URL 整合 **36/36**（`t040-url-integration-report.json`）、T-041 文件导入 **32/32**（`t041-file-integration-report.json`）、图片双模式 **19/19**（`t042-image-modes-report.json`）、四种导出 **17/17**（`t042-export-flows-report.json`）。
- **受影响阶段重验**：步骤 6 已于发现时从 `待验收 + 待结论` 按规则转回 `进行中 + 未提交`，`T-040` 退回 `开发中` 完成上述全部重验后恢复 `已完成`（任务池恢复 42/52）；步骤 6 重新提交修订候选 `M1-6-r2` 处于 `待验收 + 待结论` 待用户 L3 复验（L3 未通过前正式生效实现基线仍为 5C `M1-5C-r2` 与 5D `M1-5D-r2`）。已验收通过的 5C（`M1-5C-r2`）与 5D（`M1-5D-r2`）阶段结论与快照未回退、未改动；步骤 7～9 继续 `待启动 + 未提交`。
- **关联 Bug**：无
- **状态**：已解决

### 时间线

- 2026-12-25 23:39:45（UTC+8）：用户 L3 试用步骤 6 候选 `M1-6-r1` 反馈微信公众号文章解析报错且预览只有几个字（用户原话：「我刚才使用 https://mp.weixin.qq.com/s/Y2Yy3NM16FfT-Edqi_SI1w 测试解析并转化就出现这个报错了，网页预览里面只有几个字」）。
- 2026-12-25 23:39:45（UTC+8）：直连 API-2 取得 200 完整 4.48 MB HTML，隔离 Chrome 复现 11196→73 字无告警截断；通过 `removedRegions`（全 `scope`）与 `Readability.js` L2694-2707 源码定位到内联 `visibility: hidden` 占位隐藏被 Readability 跳过 + 计算样式继承触发隐藏清理 + 预览无 JS 永久隐藏三重根因；按待验收提交失效回退步骤 6 并登记 `Bug-004`（状态 `待处理`）。
- 2026-12-25 23:40～23:49（UTC+8）：`bug004EntranceHidden.test.ts` 测试先行跑出 4/4 目标断言失败（`bug004-repro-fail.log`）→ 在 `step2Sanitize.ts` 与 `previewDoc.ts` 实施最小占位揭示修复后 5/5 转绿（`bug004-repro-pass.log`）；前端 `Vitest` 188/188 与后端 `pytest` 200/200 全绿；真实微信公众号 URL 在 `18080`/`5180` 双入口实测 16/16 通过（正文恢复 10914 字、11 表全保留、预览正文可见）；契约 79/79、T-040 36/36、T-041 32/32、图片双模式 19/19、导出 17/17 全部在 `M1-6-r2` 最终候选重跑通过并写入独立目录（`M1-6-r1` 目录文件 SHA-256 原字节未动），`Bug-004` 更新为 `已解决`，提交 `M1-6-r2` 待用户 L3 复验。

---

## [Bug-003] URL 抓取（API-2）前端取消断开后后端未取消抓取任务，上游 TCP 连接空跑至 15s 超时才关闭

- **ID**：Bug-003
- **日期**：2026-12-25
- **发生阶段/切片**：步骤 6 前后端整合（`T-040` URL 主链路正式汇合整合回归；归属后端 API-2 路由层取消桥接）
- **严重程度**：Medium
- **关联任务/变更**：`T-040`；无 CHG（不改变接口路径、字段、错误码或授权模型，仅恢复契约 2.6 已冻结的「客户端断开/取消时 ASGI 任务取消并立即关闭上游 TCP 连接」行为）
- **影响对象/影响范围**：用户在 URL 抓取慢响应页面时点击「取消抓取」（或关闭页面/断开网络），前端按钮虽已立即恢复并保留上次结果，但后端抓取协程未取消，继续占用后端出站连接与目标站带宽直至 15s 服务端超时才释放。
- **现象**：无痕 Chrome 在 `5180` 与 `18080` 抓取慢滴漏端点 `/slow-hang` 后点击「取消抓取」，前端在 <3s 内恢复可输入、无红色错误且保留上次 Markdown；但本机测试站在随后 6s 内未检测到上游 TCP 断开，上游连接实际在请求开始后约 15.5s（15s 总超时触发）才收到关闭。
- **复现步骤**：
  - 启动本机慢滴漏 HTTP 端点（发送 `200` 响应头后每 0.5s 写小块数据，持续 35~40s）与计数观测接口。
  - 用 `AbortController` 调用 `POST http://127.0.0.1:18080/api/v1/fetch`（`{url: <慢流端点>, allowPrivate: true}`），在 t≈2s 时 `abort()` 断开客户端到后端连接，持续轮询测试站上游 socket 写失败/关闭记录：未修复时上游连接在请求开始后 `15.515s` 才收到 `ConnectionAbortedError`（客户端断开后的空跑时长 ≈13.8s）。
  - 最小确定性测试 `server/tests/test_fetch_disconnect.py`：① mock 慢抓取协程 + ASGI `http.disconnect` 断言 1.5s 内任务被取消并执行 `finally`；② 真实 `asyncio.start_server` TCP 慢流上游断言客户端断开后 2.5s 内上游 `reader.read()` 收到 EOF。
- **根因**：`server/app/api/fetch.py` 路由 `fetch_by_url_endpoint` 仅 `return await fetch_webpage(req, settings)`，未注入 `Request` 监听 `request.is_disconnected()`。Starlette/uvicorn 对普通 `async def` handler 在请求体已消费完毕后，客户端断开连接不会自动取消 handler 协程，导致前端 `AbortController` 取消仅关闭「浏览器 ↔ 后端」连接，后端「后端 ↔ 目标站」抓取协程继续阻塞在 `pinned_http.safe_get_stream` 的流式读取中直到 15s `asyncio.timeout` 到期。底层 `pinned_http.py` 与 `fetch_service.py` 均未吞 `CancelledError`（`BaseException`），任务一旦 `cancel()` 即可正常沿 `async with client.stream` / `async with httpx.AsyncClient` 退出关闭上游 TCP。
- **解决方式**：在 `server/app/api/fetch.py` 路由内将 `fetch_webpage(req, settings)` 包装为独立 `asyncio.Task`，启动轻量监听协程每 50ms 检查 `await request.is_disconnected()`，一旦客户端断开立即 `work.cancel()` 并退出；主协程 `await work` 传播正常结果或业务异常，外层 `finally` 清理监听任务并确保未完成 `work` 被取消收尾。未修改 `fetch_service`/`pinned_http` 核心出站逻辑与任何契约字段。
- **修复产物/版本**：`server/app/api/fetch.py`、`server/tests/test_fetch_disconnect.py`；纳入步骤 6 整阶段候选 `M1-6-r1`（步骤 6 未验收前由 `M1-6-r1` 阶段验收覆盖，不回改已通过的 `M1-5D-r2` 历史结论；本次变更同步使后端与 `M1-5D-r2` 快照差异在 `M1-6-r1` 说明中登记）。
- **验证证据**：
  - 测试先行失败复现：`docs/test/evidence/M1/M1-6-r1/logs/bug003-repro-fail.log`（未修复时 2/2 失败，均 `TimeoutError`，客户端断开后任务未取消、上游 3s 内未关 EOF，exit 1）。
  - 修复后转绿：`docs/test/evidence/M1/M1-6-r1/logs/bug003-repro-pass.log`（新增 2 项 + 既有 `test_fetch_api.py` 7 项共 9/9 通过；`ruff check`、`mypy app` 均 exit 0）。
  - 在线 `18080` 热重载实测：客户端 t=1514ms `abort()` 后，上游测试站在请求开始后 2108ms（距客户端断开约 0.59s）检测到 `ConnectionAbortedError`（`elapsedSec=2.002s`），上游 TCP 立即关闭。
- **受影响阶段重验**：步骤 6 `T-040` 内复测通过（双入口慢请求主动取消断言上游在取消后 5s 内断开）；后端全量 `pytest` 与 `M1-6-r1` 整阶段质量门控统一回归（已验收历史基线 `M1-5D-r2` 快照与结论保持原样，步骤 6 完成后如用户对受影响面有要求再按门控评估，不擅自回退已验收里程碑记录）。
- **关联 Bug**：无
- **状态**：已解决

### 时间线

- 2026-12-25 22:25 左右：步骤 6 `T-040` 慢请求取消整合测试首次发现「前端取消后 6s 内测试站未记录上游断开」，直连 `AbortController` 诊断确认上游在 15.5s（服务端总超时）才关闭，定位为 `api/fetch.py` 未监听客户端断开。
- 2026-12-25：编写 `test_fetch_disconnect.py` 两项测试先行复现失败（2/2 `TimeoutError`）并留存 `bug003-repro-fail.log`；在 `api/fetch.py` 实施断开监听取消桥接后 2/2 转绿，`ruff`/`mypy` 通过，在线 `18080` `--reload` 自动热加载实测客户端断开约 0.59s 后上游 TCP 即关闭，`Bug-003` 更新为 `已解决`（步骤 6 阶段 L3 待 `M1-6-r1` 用户验收）。

---

## [Bug-002] 开发态 StrictMode 首屏健康请求被 `dispose` 取消且未清去重引用，出现 `ERR_ABORTED` 与徽标 ≤5s 变绿延迟

- **ID**：Bug-002
- **日期**：2026-12-25
- **发生阶段/切片**：5C-前端实现（`M1-5C-r1` 已验收基线内局部开发态体验缺陷，归属 `T-019` `sessionController` 健康轮询生命周期）
- **严重程度**：Low
- **关联任务/变更**：`T-019`（异步会话控制器 `sessionController`）；无 CHG（不改变接口、UI 结构或视觉契约，仅修复控制器生命周期清理缺陷）
- **影响对象/影响范围**：仅 React `<StrictMode>` 开发模式（`http://127.0.0.1:5180`）首屏挂载过程的控制台日志与后端连接徽标变绿时机；正式生产构建产物（`web/dist` 经 `18080` 同源托管）不做 StrictMode 模拟卸载，不触发该链路
- **现象**：开发模式 `5180` 首屏刷新时，浏览器 DevTools 控制台偶发/固定出现 `net::ERR_ABORTED http://127.0.0.1:5180/api/v1/health`，且右上角后端连接徽标需等约 5 秒才变绿（后端实际一直在线）。JS 层未抛未捕获异常、不显示错误横幅，后续接口功能正常。
- **复现步骤**：
  - 保持前端 `5180`（Vite dev）与后端 `18080` 在线，用无痕浏览器打开 `http://127.0.0.1:5180`，观察 Console 网络日志与右上角后端徽标变绿耗时：可见 `/api/v1/health` 请求状态为 `(aborted)` / `net::ERR_ABORTED`，随后约 5s 后才出现成功 200 并把徽标变绿。
  - 控制器级最小复现：mock `checkHealth` 返回可控未完成 Promise，捕获传入 `signal`；同步依次执行 `startHealthPolling()` → `dispose()` → `startHealthPolling()`（不推进任何微任务/定时器）→ 观察到第一次请求的 `signal.aborted === true`（被 `dispose` 主动取消），且第二次 `startHealthPolling` 未发起新请求，resolve 原 Promise 也不会使 `backendOnline` 变 true。
- **根因**：`App.tsx:102` 通过 `useState(() => createSessionController(...))` 使 `controller` 实例在 StrictMode 模拟卸载-重挂载间复用。首次挂载 `startHealthPolling()` 发起健康请求并设置 `healthAbort` 与 `healthInflight`；模拟卸载执行 `dispose()`（`sessionController.ts:1457`）立即 `healthAbort.abort()` 取消该请求，却**未同步清空 `healthInflight`**（其仅在请求 settle 后的 `finally`（line 968）清空）；紧接着同步重挂载 `startHealthPolling()` 调 `checkHealthInternal()` 时撞上 line 926 的 `if (healthInflight) return healthInflight;` 守卫，复用了已被 abort 的旧 Promise 而不发起新请求——旧 Promise 因 `hac.signal.aborted` 为 true 只 `return lastKnownOnline` 不 `dispatch`，故须等 5s 周期定时器下一次 tick 才探测成功。浏览器对任何被 abort 的 `fetch` 固定打印 `net::ERR_ABORTED`（JS 捕获无法抑制）。既有单测（`sessionController.test.ts:749`）因先调 `stopHealthPolling` 清空 `healthAbort`、且 mock 立即 resolved 并在 `flushAsync(0)` 后才断言，未覆盖在途请求同步重挂载场景，导致漏检。
- **解决方式**：在 `sessionController.ts` 中将 `dispose()` 对未完成的 `healthAbort` 的取消延迟到下一轮宏任务（`setTimeout(..., 0)`）并校验 `!healthPollingActive`，在 `checkHealthInternal()` 入口取消该待执行清理：① StrictMode 同步重挂载会在 timer 触发前撤销延迟 abort 并通过 `healthInflight` 正常复用仍在途的请求 #1，使其自然完成后立即把徽标置为在线，不产生 `ERR_ABORTED` 也不等 5s；② 真实卸载（未重新挂载）时 timer 正常执行 `abort()` 并清空 `healthInflight`，确保不遗留未完成请求。同时 `stopHealthPolling()` 同步清理 `healthInflight = null` 保持显式停止后立即重启的一致性。
- **修复产物/版本**：`web/src/state/sessionController.ts`、`web/src/state/sessionController.test.ts`；前端修订候选 `M1-5C-r2`（本地工作区版本，未执行 Git 提交，代码与不可变提交快照一致）
- **验证证据**：
  - 测试先行失败复现：[t019-bug002-repro-fail.log](../test/evidence/M1/M1-5C-r2/logs/t019-bug002-repro-fail.log)（未修复代码在同断言 `expect(signals[0]?.aborted).toBe(false)` 处失败，`signals[0].aborted` 实测 `true`，exit 1）；修复后同断言转绿：[t019-bug002-repro-pass.log](../test/evidence/M1/M1-5C-r2/logs/t019-bug002-repro-pass.log)（13/13 通过）。
  - 全量前端门控全 exit 0：日志 `docs/test/evidence/M1/M1-5C-r2/logs/` 下 `tsc.log`、`eslint.log`、`vitest-all.log`（**179/179 通过**）、`vite-build.log`（入口 gzip 306.08 kB ≤ 800 KiB）。
  - 真实 Chrome 无痕验证报告 [browser-health-verify.json](../test/evidence/M1/M1-5C-r2/browser-health-verify.json)（`allPassed=true`）：开发态 `5180`（StrictMode）`ERR_ABORTED=0`、取消/失败请求 `0`、6s 内 health 请求恰 `2` 次、徽标 **737.4ms** 变绿；正式构建 `18080` `ERR_ABORTED=0`、徽标 **284.1ms** 变绿；断连拦截 `/api/v1/health` 时徽标正确转离线（`data-online=false`），解除拦截后恢复在线（`offlineObserved=true`、`recoveredOnline=true`）。测试脚本 `docs/test/evidence/M1/M1-5C-r2/scripts/browser-verify.cjs`。
- **受影响阶段重验**：步骤 5C 已完成局部回退重验，`T-019` 已按 `已完成 → 开发中 → 已完成` 恢复（5C 21/21 任务 `已完成`，任务池 39/52）；`M1-5C-r2` 已于 2026-12-25 22:06:50（UTC+8）经用户明确原话「验收通过 M1-5C-r2，并提交推送」L3 验收通过（5C 恢复 `已完成 + 已通过`，`M1-5C-r2` 成为当前正式生效前端实现基线；`accepted-snapshot/` 已归档，代码与验收材料已本地提交并推送 `origin/main`）。后端 `M1-5D-r2` 保持 `已完成 + 已通过`。
- **关联 Bug**：无
- **状态**：已解决

### 时间线

- 2026-12-25 早前：5C/5D 验收时已记录为「开发态 StrictMode `ERR_ABORTED` 与首屏 ≤5s 徽标延迟」观察项，用户当时未授权修改，保留原样。
- 2026-12-25 21:52 后：用户在看到日志后先询问 `ERR_ABORTED` 成因，随后明确指令「先修健康轮询小瑕疵」授权修复；登记 `Bug-002` 并按回退失效规则回退 5C（仅 `T-019` 转 `开发中`），开始测试先行修复。
- 2026-12-25 22:00：测试先行写入可控 pending Promise 的 StrictMode 同步重挂载测试，在未修复代码上复现失败（`signals[0].aborted` 实测 `true`）；实施最小修复后同一断言转绿，全量 tsc/eslint/Vitest（179/179）/vite build 全过，`T-019` 恢复 `已完成`。
- 2026-12-25 22:02：真实 Chrome 无痕实测全过（开发态 `5180` `ERR_ABORTED=0`、徽标 737.4ms 变绿；正式构建 `18080` 284.1ms 变绿；断连变灰与恢复在线负向验证通过）。注：首轮测量脚本因在文档创建早期对未生成的 `document.documentElement` 调 `MutationObserver.observe` 导致计时字段为 `null`（但失败/取消/请求计数指标已全对），已留存首测报告 `browser-health-verify-sampler-fix-before.json` 并将计时采样改为不依赖根节点存在的 5ms 轮询后复测通过；`Bug-002` 更新为 `已解决`（阶段 L3 待 `M1-5C-r2` 用户验收）。

## [Bug-001] `W2M_HOST`/`W2M_PORT` 未接入 uvicorn 监听绑定且非回环安全告警与实际监听地址不一致

- **ID**：Bug-001
- **日期**：2026-12-25
- **发生阶段/切片**：5D-后端实现（`M1-5D-r1` 已验收基线内局部偏差，波及启动/配置层 `T-023`、`T-038`、`T-039`）
- **严重程度**：Medium
- **关联任务/变更**：`T-023`（配置 `Settings`）、`T-038`（后端启动装配）、`T-039`（`.env.example` 与真实端口冒烟）；无 CHG（恢复原已验收契约 `api-contract.md` 2.2 节与 ADR-003 设计，不改契约）
- **影响对象/影响范围**：后端监听地址与端口配置（`W2M_HOST`/`W2M_PORT`/`.env.dev`/`--env-file`）、非回环监听安全告警的真实性，以及据此阅读环境/运行文档进行局域网部署的用户
- **现象**：
  1. 通过 OS 环境变量或 `.env.dev`（`--env-file`）设置 `W2M_HOST`/`W2M_PORT` 后，实际 TCP 监听地址与端口仍由 uvicorn 自身 CLI 参数决定（不传 `--port` 时监听 uvicorn 默认 `8000` 而非 `18080` 或 `W2M_PORT`），`W2M_HOST=0.0.0.0` 也不会开放局域网监听；
  2. 非回环告警挂在 `Settings` 的 `@model_validator` 上按 `settings.host` 判定：当 `W2M_HOST=0.0.0.0` 但命令行显式传 `--host 127.0.0.1` 时，实际只听回环却打印非回环安全警告（误报）；当命令行显式传 `--host 0.0.0.0` 而 `W2M_HOST` 保持默认时，实际对局域网开放却不打印非回环安全警告（漏报）。
- **复现步骤**：
  - 环境与版本：Python `3.13.12`、uvicorn `0.58.0`、pydantic-settings `2.16.4`，工作目录 `server/`。
  - 复现 A（配置不生效 + 误报）：设置 `W2M_HOST=0.0.0.0` 与 `W2M_PORT=<临时空闲端口>`，执行 `uv run --locked uvicorn app.main:app --host 127.0.0.1 --port <另一空闲端口>`——服务监听在 CLI 指定端口（若省略 `--port` 则监听 `8000`），而 `W2M_PORT` 未生效；同时日志出现 `安全警告：后端绑定非回环地址 0.0.0.0` 误报。
  - 复现 B（漏报）：保持 `W2M_HOST` 默认（`127.0.0.1`），执行 `uv run --locked uvicorn app.main:app --host 0.0.0.0 --port <临时空闲端口>`——`Get-NetTCPConnection -LocalPort <临时端口>` 显示 `LocalAddress=0.0.0.0`（实际已对非回环开放），但启动日志无任何非回环安全告警。
  - 只读代码证据：`server/app/` 全仓除 `config.py` 的 `Settings.host`/`Settings.port` 定义与告警 validator 外，无任何 `settings.host`/`settings.port` 传给 uvicorn `Config`/`Server` 的消费点；uvicorn `main.py` click 选项 `--host`/`--port` 默认值分别为 `127.0.0.1`/`8000`（`auto_envvar_prefix="UVICORN"`，只识别 `UVICORN_*`），`Config.__init__` 在解析赋值 `self.host`/`self.port` 之后才执行 `env_file` 的 `load_dotenv`（默认 `override=False` 且晚于 host/port 赋值）。
- **根因**：将「期望监听参数」只放进了应用内 `pydantic-settings` 模型（应用 import/lifespan 阶段才构造），未提供在 `uvicorn` `Config` 构造之前读取 `Settings` 与 CLI 覆盖项的启动装配入口；同时把「非回环安全告警」错误地绑定在 `Settings` 字段校验器上，而非按最终传给服务器的实际生效 `host` 触发，导致配置模型状态与进程真实监听 socket 状态脱节。
- **解决方式**（用户 2026-12-25 方案 A 授权）：新增标准后端启动入口 `python -m app`（`server/app/__main__.py`），在构造 uvicorn `Config` 前解析 CLI（`--host`/`--port` 默认 `None` 哨兵、`--env-file`、`--reload`、`--reload-dir`）并读取 `Settings(_env_file=...)`，按「显式 CLI `--host`/`--port` > `W2M_HOST`/`W2M_PORT`（OS 环境变量优先于 `.env`） > `Settings` 默认 `127.0.0.1`/`18080`」解析生效监听参数并直接传入 `uvicorn.run`；将非回环告警从 `Settings` validator 移出为纯函数 `warn_non_loopback_host`，由标准入口按最终生效 `host` 输出多行安全告警。同步更新 `.env.example` 注释、`dev-info.md`、README、部署文档中的标准启动命令。
- **修复产物/版本**：`server/app/core/config.py`、`server/app/__main__.py`、`server/.env.example`、`server/tests/test_config_logging_schemas.py`、新增 `server/tests/test_startup_bind.py`；阶段修复候选 `M1-5D-r2`（未执行 Git 提交，本地工作区版本）
- **验证证据**：
  - 门控与冒烟汇总报告：[m1-5d-r2-verification.json](../test/evidence/M1/M1-5D-r2/m1-5d-r2-verification.json)（`allChecksPassed=true`）；结构检查 [structure-check-5d-r2.json](../test/evidence/M1/M1-5D-r2/structure-check-5d-r2.json)；原始日志在 `docs/test/evidence/M1/M1-5D-r2/logs/`。
  - 单测与真实子进程回归：新增 `server/tests/test_startup_bind.py`（6 个测试，其中 3 个真实拉起 `python -m app` 子进程并核验 `netstat` 监听地址与 HTTP health）+ 更新 `test_config_logging_schemas.py` 告警断言；全量 `pytest -W error::DeprecationWarning` **198/198** 通过（0 弃用警告），`ruff check .` 与 `mypy app`（strict 36 文件）均 exit 0。
  - 独立真实端口冒烟：动态端口 `13605` 经 `python -m app --env-file`（`W2M_PORT` 驱动）监听 `127.0.0.1`、health 0.82ms、安全头/SPA/5 接口全过、WorkingSet 63.61MB、停止后端口释放 0 残留；`18080` 被在线进程占用时运行无参 `python -m app` 以退出码 `3` 失败退出，未自动递增到 `18081`、未终止原进程（PID `2864` 前后不变且 health 200）。
  - 前后受保护基线核对：冻结 PRD SHA-256 未变，`api-contract.md`/`tech-arch.md`/ADR/`pyproject.toml`/`uv.lock`/`web/` 全部零改动，`M1-5D-r1` 提交与生效快照原字节未动，前端 178/178 复跑全过。
- **受影响阶段重验**：步骤 5D 按 `22-stage-gates.md`「回退失效」由 `M1-5D-r1`（历史已通过保留）回退修复，`T-023`/`T-038`/`T-039` 经任务级验证已全部恢复 `已完成`（12/12 任务完成）；`M1-5D-r2` 已于 2026-12-25 21:47:52（UTC+8）经用户明确原话「验收通过 M1-5D-r2」L3 验收通过（5D 恢复 `已完成 + 已通过`，正式成为当前生效后端实现基线；`accepted-snapshot/` 已归档）。
- **关联 Bug**：无
- **状态**：已解决

### 时间线

- 2026-12-25 20:02：进度巡检只读核对代码与 uvicorn `0.58.0` 源码发现该偏差，登记于 `project-progress.md`「风险与阻塞」，未改代码。
- 2026-12-25 20:20:11：用户明确授权「按方案 A 修复 W2M_HOST/W2M_PORT 监听绑定偏差」；创建 `Bug-001`（L1 原始记录 + L2 检索索引），按回退失效规则将步骤 5D 转为 `进行中 + 未提交`，受影响任务 `T-023`/`T-038`/`T-039` 转为 `开发中`，下游步骤 6～9 临时转为 `阻塞 + 未提交`；开始实施修复。
- 2026-12-25 20:22：首跑目标单测暴露 3 类问题并已区分根因修复——① 代码告警文案漏含契约原词「局域网」（已补回）；② mypy strict 不认 `Settings` dunder 参数 `_env_file` 与 `__main__.py` docstring 超 120 字符（已加定向 `# type: ignore[call-arg]` 与折行）；③ 测试脚本自身预期方向写反（OS 环境变量优先于 dotenv、仅传 `--port` 时 host 仍取 `W2M_HOST`）及 `.venv` `python.exe` 启动器 PID 与实际子解释器监听 PID 不同导致按父 PID 过滤 `netstat` 为空（修正测试断言与按测试自启根 PID 用 `taskkill /T` 清理整个进程树，未放宽任何产品验收标准）。
- 2026-12-25 20:26：按序完成 `T-023`（配置解析与告警）、`T-038`（`python -m app` 标准入口与真实子进程绑定测试）任务级恢复 `已完成`；`T-039` 执行全量门控与独立动态端口冒烟 + 在线 `18080` 冲突不递增验证全部通过（198/198），恢复 `已完成`；Bug 记录与索引更新为 `已解决`（5D 整阶段仍须提交 `M1-5D-r2` 经用户 L3 验收）。
- 2026-12-25 21:47:52：用户明确回复「验收通过 M1-5D-r2」，5D 恢复 `已完成 + 已通过`，`M1-5D-r2` 成为当前正式生效后端实现基线；`Bug-001` 随本阶段正式闭环（阶段未启动步骤 6，未执行 Git 提交推送）。
