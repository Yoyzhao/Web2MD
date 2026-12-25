# Bug 原始记录

## [Bug-022] `<strong>` 以标点结尾紧邻后文汉字触发 CommonMark 侧翼规则不闭合而渲染出字面 `**`

- **ID**：Bug-022
- **日期**：2026-12-26
- **发生阶段/切片**：步骤 7 系统联调（`M1-7-r3` 按「格式层级尽量一致、预览内容一致」目标做导出 Markdown 渲染文本检查时，在 MDN 样本发现 7 处字面 `**` 残留，归属 Turndown `bold` 规则）
- **严重程度**：Medium（右栏渲染预览与导出 HTML 中直接露出 `**备注：**` 字面星号，粗体样式丢失且干扰阅读；此前仅检查标题内 `**` 未覆盖正文段落）
- **关联任务/变更**：`T-043` 补充联调；随 `CHG-20261226-01` 页面可见格式一致性验证发现并闭环
- **影响对象/影响范围**：粗体内容以标点结尾（如全角冒号 `：`、括号 `）` 等 Unicode P 类标点）且其后紧邻非空白、非标点字符（如汉字、字母）的 `<strong>`/`<b>` 元素——典型 MDN `.notecard` 的 `<p><strong>备注：</strong>为了…</p>` 排版。
- **现象与复现**：MDN 图片教程 URL 转换后，导出的 `.md` 与右栏 markdown-it 渲染结果中出现字面 `**备注：**为了…`，且后文整个段落不再处于 `<strong>` 内（渲染文本实测包含 7 处 `**备注：**`）。
- **根因**：CommonMark 规范对右定界符 `**` 的判定要求：若紧邻其左的字符是标点（全角 `：` 属 Unicode `P` 类标点），则紧邻其右的字符必须是空白或标点才允许闭合。Turndown 原生 `bold` 规则只做 `delim + content + delim` 字符串拼接，不检查相邻上下文，于是 `<strong>备注：</strong>为了` 被输出为 `**备注：**为了`，markdown-it 按 CommonMark 规范拒绝闭合该定界符，渲染出字面 `**`。
- **解决方式**：在 `textRules.ts` 新增 `createStrongRule(strongDelimiter)`，在 `factory.ts` 以 `w2mStrong` 注册（`STRONG`/`B` 且不在 `pre` 内）。规则取 `core = content.trim()` 与 DOM 前后兄弟的非空边界字符（跳过空白节点，`<a>`/`<code>` 按其在 Markdown 中的 `)`/`[`/反引号边界计）：按 CommonMark 左/右侧翼公式判断；满足时仍输出原 `strongDelimiter` 纯 Markdown（普通粗体输出字节完全不变，含正常 `<code>` 紧邻边界如 `` **Q：**`robotCode` ``）；不满足时输出内联 `<strong>${core}</strong>`（CommonMark 中 HTML 内联标签不受 `**` 定界符限制，内部 Markdown 仍正常解析）。
- **验证证据**：测试先行 `logs/bug021-022-repro-fail.log`（未修复 `bug021InlineAndCjkBold.test.ts` 3 例中 2 红 1 绿）与 `logs/bug021-022-e2e-fail.log`（旧构建 `18080` 上 MDN 样本失败 `["noLiteralDoubleAsterisksInRenderedProse"]`）→ 修复后 `logs/bug021-022-repro-pass.log`（目标用例全绿）与 `post-spa-render-r2.json`（MDN 双入口通过 `noLiteralDoubleAsterisksInRenderedProse` 与标题层级断言）；全量 Vitest **214/214**（31 文件）。
- **受影响阶段重验**：随步骤 7 `M1-7-r3` 双入口全量重验（`18080` 已托管含本修复的最新 `web/dist`），待提交用户 L3。
- **关联 Bug**：`similar-to: Bug-012`（同属粗体定界符未闭合留下字面 `**`，Bug-012 为相邻 `<b>` 碎片粘连成 `****`，本条为标点与汉字邻接触发 CommonMark 侧翼规则）
- **状态**：已解决

### 时间线

- 2026-12-26 02:47～02:54（UTC+8）：按新目标对导出 Markdown 做 markdown-it 渲染文本扫描发现 MDN 7 处正文残留 `**备注：**` → 核查源码 `<strong>备注：</strong>为了` 与 CommonMark 侧翼规范定位根因，登记 `Bug-022` 并测试先行复现失败 → 新增 `w2mStrong` 规则后目标单测、全量 Vitest 214/214 与双入口 18/18 E2E 全部通过，状态更新为 `已解决`。

---

## [Bug-021] 行内 `<code>` 内嵌 `<b>`/`<strong>` 被递归转成反引号包裹的 `**` 导致代码文本混入字面星号

- **ID**：Bug-021
- **日期**：2026-12-26
- **发生阶段/切片**：步骤 7 系统联调（`M1-7-r3` 纯 SPA URL 浏览器渲染直转钉钉文档时，导出 FAQ 段落召回比对失败定位发现，归属 Turndown inline `code` 规则）
- **严重程度**：Medium（FAQ 中的参数名渲染成带字面星号的代码文本 `**robotCode**`，既改变所见代码字符串又破坏粗体结构；同时导致源标注文本回读不一致）
- **关联任务/变更**：`T-043` 补充联调；`CHG-20261226-01`
- **影响对象/影响范围**：行内 `<code>` 元素内部嵌套 `<b>`/`<strong>` 等强调标签的网页（钉钉开放平台文档 FAQ 问题句 `<p><b>Q：</b><code><b>robotCode</b></code><b>和</b>…</p>` 等）。
- **现象与复现**：钉钉 API 文档经 URL 浏览器渲染回退后导出 Markdown 含 `` -   **Q：**`**robotCode**`**和**`**template_id**`**的获取方式是什么？** ``；markdown-it 将 `` `**robotCode**` `` 解析为 `<code>**robotCode**</code>`，渲染出的 `<code>` 文本内容为字面 `**robotCode**` 而非 `robotCode`（E2E 实测 `textRecall100OfSourcePresent` 12 中 11、渲染 li 文本含字面 `**`）。
- **根因**：Turndown 原生 `rules.code` 的 `replacement(content)` 接收的是**子树经 Turndown 递归转换后的 Markdown 字符串**，并非原始纯文本；当 `<code>` 内部含 `<b>` 时子节点先被转换成 `**robotCode**`，原生 `code` 规则再在其外层包反引号，导致 Markdown 强调标记被当作代码字面量输出。纯 HTML 字符串还混杂复制按钮 `<span>` 子节点结构。
- **解决方式**：在 `textRules.ts` 新增 `createInlineCodeRule` 并在 `factory.ts` 以 `w2mInlineCode` 高优先级注册：过滤条件与原生 `code` 一致（排除 `<pre>` 唯一子 `<code>`），但内容取自 `node.textContent`（纯文本天然忽略内部 `<b>` 标签标记与已清理的 SVG 图标节点），换行折为空格后按原生反引号长度避让与空格填充逻辑包裹反引号。外部兄弟 `<b>Q：</b>`、`<b>和</b>` 仍由 `w2mStrong` 输出加粗，经 markdown-it 验证相邻反引号与 `**` 正常闭合为 `<strong>Q：</strong><code>robotCode</code><strong>和</strong>`。
- **验证证据**：测试先行 `logs/bug021-022-repro-fail.log`（修复前实测含 `` `** ``，断言失败 exit 1）→ 修复后 `logs/bug021-022-repro-pass.log`（DOM 回读代码文本等于 `robotCode`/`template_id` 且无 `**`，正文无字面 `**`；测试断言过程中的勘误如实说明：首轮裸字符串 `.not.toContain('` + `` ** `` 误将合法「闭合反引号紧邻 `**和**`」当作内部 `**`，已改为检查渲染后 DOM `textContent` 与 `<code>` 文本这一真实目标，不放宽验收标准）；`post-spa-render-r2.json` 钉钉 URL 与 MHTML 双入口 4 次运行全 PASS。
- **受影响阶段重验**：随 `M1-7-r3` 双入口全量重验通过（前端 Vitest **214/214**，`tsc`/`eslint`/`build` 均 exit 0），待提交用户 L3。
- **关联 Bug**：`similar-to: Bug-012`
- **状态**：已解决

### 时间线

- 2026-12-26 02:46～02:54（UTC+8）：`post-spa-render-r1` 全量 E2E 15/18，钉钉 URL 仅剩 1 个 FAQ 片段召回失败 → 检查源 DOM 与导出 `.md` 渲染文本发现 `<code>` 内 `<b>` 被包进反引号成字面 `**` → 登记 `Bug-021` 并测试先行复现失败 → 新增基于 `textContent` 的 `w2mInlineCode` 规则并清理测试侧有歧义子串代理后转绿，全量双入口 18/18 通过，状态更新为 `已解决`。

---

## [Bug-020] 表格单元格首尾块级包装换行被转成 `<br>` 造成每格首尾多余空行

- **ID**：Bug-020
- **日期**：2026-12-26
- **发生阶段/切片**：步骤 7 系统联调（`M1-7-r3` 格式一致性实测中发现微信导出表格每格出现首尾 `<br>`，归属 `tableRules.ts` `w2mCell`）
- **严重程度**：Low（表格数据列数与文字正确、无错列，但每个单元格首行与末行多出空白行，表格视觉与网页原表不一致、排版松散）
- **关联任务/变更**：`T-043` 补充联调；无单独 CHG（纯格式修复）
- **影响对象/影响范围**：单元格内部由 `<section>`/`<div>`/`<p>` 等块级元素包裹文本（Turndown 为块级边界产生首尾 `\n\n`）的普通 GFM 表格单元格——典型微信公众号文章表格 `<td><section><span>…</span></section></td>`。
- **现象与复现**：微信文章导出的 11 张表 Markdown 单元格普遍为 `| <br>基线<br> | <br>最终<br> |`，markdown-it 渲染出的 `<th>/<td>` `innerHTML` 以 `<br>` 开头/结尾（实测 340 个单元格存在首尾 `<br>`，右栏表格每格上下多空白行）。
- **根因**：`w2mCell` 先执行 `.replace(/ {2,}\n|\n{2,}/g, '<br>')` 再 `.trim()`：单元格内容开头的 `\n\n` 在 `.trim()` 之前已被替换成 `<br>`，后续 `.trim()` 无法删除 `<br>` 标签，于是首尾块级空行残留为 `<br>` 标签。
- **解决方式**：在 `w2mCell` 中先用 `.replace(/^\s+|\s+$/g, '')` 去掉内容首尾空白换行，再折叠内部块级换行为 `<br>`，并在末尾补一次 `.replace(/^(?:<br>\s*)+|\s*(?:<br>\s*)+$/g, '')` 清理单元格原始字面首尾 `<br>`；单元格内部真实的多段落/`<br>` 换行仍保留（既有 `factory.test.ts` 换行与竖线转义断言 12/12 全过）。
- **验证证据**：测试先行 `logs/bug020-table-cell-br-fail.log`（新增 `<section>` 包裹单元格断言失败 exit 1）与 E2E 未修复失败 `typical-real-sites-pre-r3-baseline.json`（`tableCellsNoLeadingOrTrailingBrArtifacts` 失败，340 个首尾 `<br>` 单元格）→ 修复后 `logs/bug020-table-cell-br-pass.log`（`factory.test.ts` 12/12）与重建 `web/dist` 后 `post-spa-render-r2.json` 微信样本双入口 `edgeBrCellCount=0` 通过；全量 Vitest **214/214**。
- **受影响阶段重验**：随 `M1-7-r3` 双入口全量重验通过，待提交用户 L3。
- **关联 Bug**：无
- **状态**：已解决

### 时间线

- 2026-12-26 02:35～02:56（UTC+8）：读取真实导出 Markdown 表格时发现微信每格首尾 `<br>` 空行 → 检查 `w2mCell` 先替换后 trim 顺序定位根因，登记 `Bug-020` 并测试先行复现失败 → 前置裁剪首尾空白后单测转绿；重建 `web/dist` 消除 `18080` 托管旧包差异后双入口全过，状态更新为 `已解决`。

---

## [Bug-019] 无宽高 viewBox 小图标 SVG 逃过尺寸检测并残留 `[](url)` 空文本链接

- **ID**：Bug-019
- **日期**：2026-12-26
- **发生阶段/切片**：步骤 7 系统联调（典型真实链接补充实测 `M1-7-r2` 终验人工截图目视复核发现，归属 `step2Sanitize.ts` SVG 图标识别、`step7Normalize.ts`/`textRules.ts` 空链接清理）
- **严重程度**：Medium（左栏「仅看转换范围」网页预览顶部出现巨型黑色图标遮挡正文首屏；Markdown 文首残留 `[]()` 空文本链接）
- **关联任务/变更**：`T-043` 补充联调；无 CHG
- **影响对象/影响范围**：仅含 `viewBox="0 0 24 24"` 等内在小图标尺寸但无显式 `width/height` 属性的图标 `<svg>`（典型 MkDocs `<a class="md-icon" title="编辑此页">`），在外部样式表未加载或超时降级时，离屏快照尺寸为浏览器默认大图标尺寸；以及内部只有图标无文字的无媒体链接。
- **现象与复现**：vLLM Ascend URL 转换后，左栏预览顶部渲染出一个巨大的黑色编辑/放大镜图标（PNG 截图 `baseline` 与修复前 `final-18080-vllm-ascend-doc.png`），导出 `.md` 第 9 行存在 `[](https://github.com/vllm-project/vllm-ascend/edit/main/docs/source/tutorials/models/HY4.1-Flash.md "编辑此页")` 空文本链接（Markdown 解析器与人工截图复核确认）。
- **根因**：① Step 2 装饰小 SVG 删除仅按 `styleProbe` 计算盒宽高 ≤24px 判定，该类 SVG 只有 `viewBox` 无 `width/height` 属性，当外部 CSS 未在短超时内加载时渲染盒退回浏览器默认大尺寸，逃过删除；Step 7 移除 `<style>`/`<link>` 后该无尺寸 SVG 在预览中放大渲染。② Turndown 不输出 `<svg><path>` 文字内容，图标 `<a>` 转换后链接文字为空；而原 `createEmptyLinkRule` 与 Step 7 `removeEmptyLinks` 分支只检查 `href` 是否为空/`#`，未处理「有有效 href 但显示内容为空」的空文本链接，导致输出 `[](url)`。
- **解决方式**：① `step2Sanitize.ts` 新增 `hasSmallIconViewBox`（解析 `viewBox` 4 个数，内在宽高均 >0 且 ≤`decorativeSvgMaxSize`（24）即视为图标尺寸），与快照 ≤24px 并列作为装饰小图标判定，仍要求 `shortText` 不变；② `step7Normalize.ts` 在 `ctx.settings.removeEmptyLinks` 为真时，对无可见文本且不包含 `img/video/audio/table/pre` 的合法链接 `<a>` 直接移除（避免输出空链接与预览空壳位，保留含图链接与 `removeEmptyLinks=false` 行为）；③ `textRules.ts` `createEmptyLinkRule` 同步支持无文本且无媒体图片的空内容 `<a>` 过滤（跳过 `BLOCK_INSIDE_LINK_SELECTOR`），直接 Turndown 调用亦不再产生 `[]()`。
- **验证证据**：测试先行 `logs/bug019-repro-fail.log`（未修复代码残留 2 个 `<svg>`，`expected 2 to be +0` exit 1）→ 修复后 `logs/bug019-repro-pass.log`（同断言转绿 exit 0，含带文字链接 `<a>` 文本与 `![配图说明]` 含图链接保护断言）；全量 Vitest **210/210**、`tsc/eslint/build` exit 0；最终双入口 E2E `typical-real-sites-final.json` **18/18**（含新增的非图片空链接 `/(?<!!)\[\]\(/` 零残留检查），截图 `screenshots/final-18080-vllm-ascend-doc.png` 目视确认左预览直接显示 `Hy4.1-Flash` 标题与正文无大图标。
- **受影响阶段重验**：步骤 7 补充联调内闭环，随步骤 7 修订候选 `M1-7-r2` 提交用户 L3 复验；`M1-7-r1` 历史已通过结论与快照未改动。
- **关联 Bug**：无
- **状态**：已解决

### 时间线

- 2026-12-26 02:10～02:15（UTC+8）：终验截图人工目视复核发现 vLLM 左预览巨型黑图标与导出 `.md` 的 `[](edit)` 空链接 → 登记 `Bug-019` 并以 300×150 快照单测复现失败 → 实施 `viewBox` 内在尺寸识别 + 空文本无媒体链接清理后单测转绿、全量 Vitest 210/210 与双入口 18/18 E2E 通过，状态更新为 `已解决`。

---

## [Bug-018] 暂存未解析成功的文件卡片误显示「已载入」与 `auto` 编码

- **ID**：Bug-018
- **日期**：2026-12-26
- **发生阶段/切片**：步骤 7 系统联调（典型真实链接补充实测 ModelScope MHTML 导入失败场景发现，归属文件卡片状态装配）
- **严重程度**：Low（解析超时失败后文件卡片显示「已载入」而上方「当前文档」显示「尚未载入网页」，状态互相矛盾误导用户）
- **关联任务/变更**：`T-043` 补充联调；无 CHG
- **影响对象/影响范围**：仅选择暂存或解析失败的网页文件时的文件卡片状态文案与编码徽标（`FileInputPanel` / `WorkbenchPage`）。
- **现象与复现**：`modelscope-quickstart.mhtml` 上传触发 `CLIENT_TIMEOUT` 后，红色错误条显示「请求超时，已保留上次结果」，左侧「当前文档」显示「尚未载入网页」，但文件卡片显示 `modelscope-quickstart.mhtml 文件 5.72 MB · auto · 已载入`（截图 `docs/test/evidence/M1/M1-7-r2/screenshots/baseline-spa-18080-18080-modelscope-quickstart-mhtml-exception.png`）。
- **根因**：`WorkbenchPage.tsx` `loadedFileCard` 在 `state.source` 为空时回退返回 `stagedFileInfo`（暂存文件，`charset: 'auto'`），并作为 `loadedFile` prop 传给 `FileInputPanel`；`FileInputPanel.tsx` 对非空 `loadedFile` 分支硬编码 `statusText: '已载入'`，未区分「后端已解析载入」与「仅本地暂存待解析」。
- **解决方式**：`FileInputPanel.tsx` 的 `loadedFile` 分支按 `loadedFile.charset` 区分状态：`charset === 'auto'`（暂存未解码）时 `statusText` 显示「已选待解析」且编码文案显示「自动识别」，已解码真实字符集时显示「已载入」。
- **验证证据**：`logs/bug007-015-017-018-web-repro-fail.log`（修复前卡片实测含 `已载入`、断言失败 exit 1）→ `logs/bug007-015-017-018-web-repro-pass.log`（转绿）；全量 Vitest **210/210**（`logs/final-web-vitest.log`）；ModelScope MHTML 成功载入后最终截图 `screenshots/final-18080-modelscope-quickstart-mhtml.png` 显示真实 `utf-8 · 已载入`。
- **受影响阶段重验**：随步骤 7 修订候选 `M1-7-r2` 双入口验证通过并提交用户 L3 复验。
- **关联 Bug**：`Bug-016`（触发该展示矛盾的解析超时缺陷）
- **状态**：已解决

### 时间线

- 2026-12-26 01:45（UTC+8）：真实 Chrome 上传 ModelScope `.mhtml` 超时截图与代码走读确认状态展示矛盾，登记 `Bug-018`（`待处理`）。
- 2026-12-26 01:57～02:15（UTC+8）：测试先行失败后修复 `FileInputPanel` 状态分支，单测转绿并随 `M1-7-r2` 全量门控与双入口 E2E 复验通过，状态更新为 `已解决`。

---

## [Bug-017] Readability byline 误取评论区表单标签写入 Frontmatter author

- **ID**：Bug-017
- **日期**：2026-12-26
- **发生阶段/切片**：步骤 7 系统联调（典型真实链接补充实测 Runoob 样本发现，归属 `sourceMeta` 作者字段回退链）
- **严重程度**：Low（正文不受影响，Frontmatter 元数据 `author` 被垃圾文本污染，违背「绝不编造 author」原则）
- **关联任务/变更**：`T-043` 补充联调；无 CHG
- **影响对象/影响范围**：无 `meta[name=author]` 且 Readability 把评论/留言表单标签块识别为 `byline` 的网页（如 Runoob）导出的 Frontmatter `author`。
- **现象与复现**：输入 `https://www.runoob.com/css/css-float.html` 转换并导出 `.md`，Frontmatter 出现 `author: "昵称昵称 (必填) 邮箱邮箱 (必填) 引用地址引用地址"`（该文本来自评论区表单标签，非文章作者）。
- **根因**：`sourceMeta.ts` `author` 回退链直接接受 `cleanText(input.readabilityByline)`，未过滤含表单校验提示词（如「必填」「验证码」）或超长多字段串的明显非作者文本；上游 Readability `_grabArticle` 在识别 byline 时已将该节点从正文移除（去除页面表单噪声有益），但把表单文字传到了 `ctx.readabilityByline`。
- **解决方式**：`sourceMeta.ts` 新增 `cleanBylineAuthor` 仅用于 `readabilityByline`/`byline` 回退分支：含「必填」「验证码」「captcha/confirmation code」或长度 >80 字符时返回 `null`；显式 `author` 与 `meta[name=author]` 及正常姓名回退链不变。
- **验证证据**：测试先行失败与修复后通过日志 `logs/bug007-015-017-018-web-repro-fail.log` / `...-pass.log`（表单标签 byline→null、`张三`→`张三`）；全量 Vitest **210/210**；最终 Runoob 双入口导出 Frontmatter 不再含评论表单 author（`typical-real-sites-final.json` 18/18 通过）。
- **受影响阶段重验**：随步骤 7 修订候选 `M1-7-r2` 双入口验证通过并提交用户 L3 复验。
- **关联 Bug**：无
- **状态**：已解决

### 时间线

- 2026-12-26 01:40（UTC+8）：Runoob 导出 `.md` Frontmatter 检查确认 `author` 为评论表单文本（报告 `typical-real-sites-baseline-url5-18080.json` 与本地导出件），登记 `Bug-017`（`待处理`）。
- 2026-12-26 01:57～02:15（UTC+8）：新增 `cleanBylineAuthor` 守卫，单测 fail→pass 且全量回归通过，状态更新为 `已解决`。

---

## [Bug-016] MHTML 解析逐资源循环重复全量解析主 HTML 导致 123s 级超时

- **ID**：Bug-016
- **日期**：2026-12-26
- **发生阶段/切片**：步骤 7 系统联调（典型真实链接补充实测 ModelScope 真实 Chrome `.mhtml` 文件导入发现，归属 `file_parse_service` MHTML 资源匹配算法）
- **严重程度**：High（P0-2 第二重点文件导入链路对常见真实浏览器另存 MHTML 完全超时失败，正文全部无法转换）
- **关联任务/变更**：`T-043` 补充联调（关联 `T-035` 实现）；无 CHG（不改变接口契约/字段/上限，纯算法复杂度修复）
- **影响对象/影响范围**：含较多内嵌资源部件的 MHTML 文件（浏览器真实页面快照常有数百资源），API-3 `POST /api/v1/files/parse` 耗时随资源数线性叠加全量 HTML 解析与全属性 `urljoin` 匹配，超过前端 35s `API_CLIENT_TIMEOUTS.files` 超时。
- **现象与复现**：真实 Chrome 打开 `https://modelscope.cn/docs/intro/quickstart` 后 `Page.captureSnapshot(format='mhtml')` 得到 `modelscope-quickstart.mhtml`（6,000,000 字节级，实测 5,998,210 字节、主 HTML 3,913,437 字节、资源部件 856 个），在 Web2MD「网页文件」页上传，约 35s 后弹出红色 `CLIENT_TIMEOUT`「请求超时，已保留上次结果，请重试」，文档未载入。直接离线调用 `_parse_mhtml_branch`（真实 `TempStore` 落盘）实测耗时 **123.30s**（报告日志 `mhtml-branch-baseline-123s.log`）。
- **根因**：`server/app/services/file_parse_service.py` `_parse_mhtml_branch` 在 `for idx, mp in enumerate(mres.resources)`（本例 856 次）循环体内实例化 `_AttrCollector` 并执行 `collector.feed(main_text)` 全量解析 3.9MB HTML，随后遍历全部属性值调用 `mres.resolve_ref(val)`（每次 `resolve_ref` 生成十余个候选键并执行多次 `urljoin`/`unquote`），复杂度为 **O(资源部件数 × 主 HTML 属性节点数)**（856 次完整 HTML tokenize + 百万级 URL join），落盘 `store.save_bytes` 仅占总耗时极小比例。另循环外又做第二次全量 `_AttrCollector` 扫描用于未映射统计。
- **解决方式**：`server/app/services/file_parse_service.py` `_parse_mhtml_branch` 将 `_AttrCollector.feed(main_text)` 提升到循环外只执行一次；按文档首次出现顺序构建 `unique_attr_values`（`seen_attr_vals` 集合去重），每个唯一值仅调用一次 `mres.resolve_ref(val)` 并按 `id(part)` 归组（上限 200 条与原 `_append_unique` 一致）到 `matched_vals_by_part`；循环内按映射组装 `refs`（含原 `aliases[:40]` 与 `_append_unique` 顺序）与 `resolved_url` 首选规则不变；未映射统计直接复用同一 `collector.entries`，移除 `collector2` 二次解析。不改接口字段、资源落盘命名或限额。
- **验证证据**：测试先行 `logs/bug016-mhtml-repro-fail.log`（`累计 feed 字符 162827 > 2*3323，次数=49`，exit 1）→ 修复后 `logs/bug016-mhtml-repro-pass.log`（`≤2` 次且引用/未映射计数=1 全过）；全量后端 ruff/mypy/pytest **201/201** exit 0（`logs/final-backend-pytest.log`），契约回归 **79/79**（`contract-regression/api-contract-regression-report.json`）。真实 ModelScope 5.72MB MHTML（856 资源）离线 `_parse_mhtml_branch` 耗时由 **123.30s → 6.22s**（日志 `logs/mhtml-branch-baseline-123s.log` vs 报告 `mhtml-branch-after-fix.json`），独立参考算法逐条比对 `refs` 与 `resolved_url` **856/856 完全一致、0 差异**；真实 HTTP `POST /api/v1/files/parse` 返回 **200、耗时 5.455s**（后端热重载生效实证），双入口 UI 上传均转换成功（`typical-real-sites-final.json`）。
- **受影响阶段重验**：随步骤 7 修订候选 `M1-7-r2` 双入口验证与契约/T-043 回归通过，提交用户 L3 复验；历史 `M1-5D`/`M1-6`/`M1-7-r1` 快照未动。
- **关联 Bug**：无
- **状态**：已解决

### 时间线

- 2026-12-26 01:50（UTC+8）：真实 Chrome 在 `18080` 上传 `modelscope-quickstart.mhtml` 35s `CLIENT_TIMEOUT`（报告 `typical-real-sites-baseline-spa-18080.json`）；离线 `_parse_mhtml_branch` 计时 **123.30s**，定位为循环内重复 `HTMLParser.feed(main_text)` 与 `resolve_ref` 全量重扫，登记 `Bug-016`（`待处理`）。
- 2026-12-26 01:58～02:15（UTC+8）：实施单次解析+唯一值预映射修复；期间发现自建 pytest 夹具 `EmailMessage.set_content` 内部 `clear_content` 会清除 `Content-Location` 头导致测试假未匹配，修正夹具在 `set_content` 之后设置 `Content-*` 头（属测试夹具勘误非产品代码放宽）；同断言转绿、201/201 与真实文件 123.3s→6.2s/HTTP 5.46s 及 856 项语义零差异验证通过，状态更新为 `已解决`。

---

## [Bug-015] SPA 空壳警告缺少一键文件导入按钮且无排除规则时误报 SELECTION_EMPTY

- **ID**：Bug-015
- **日期**：2026-12-26
- **发生阶段/切片**：步骤 7 系统联调（典型真实链接补充实测钉钉 API 与 ModelScope 两条 CSR SPA URL 发现，归属来源警告视图映射与启发式告警条件）
- **严重程度**：Medium（P0-1 规定的 SPA 空壳兜底链路不闭环：用户看到三条警告不知下一步点哪，主要相关警告无一键文件导入入口，且误报用户排除规则错误）
- **关联任务/变更**：`T-043` 补充联调；无 CHG（`recoveryActions` 的 `switch-to-file` 与警告组件均为既有能力，不改变 API 契约字段）
- **影响对象/影响范围**：所有返回 `LIKELY_SPA_SHELL` 的后端 URL 静态抓取页面（CSR SPA 空壳）在默认模式下的警告展示与恢复动作。
- **现象与复现**：在 URL 框分别提交 `https://open.dingtalk.com/document/development/group-assistant-sends-a-message` 和 `https://modelscope.cn/docs/intro/quickstart`：API-2 返回 HTTP 200 且 `warnings` 含 `LIKELY_SPA_SHELL`，但页面顶部同时堆叠三条警告（截图 `baseline-spa-18080-18080-dingtalk-api-doc-url.png`）：① `页面疑似前端渲染空壳（SPA Shell）`（按钮只有「展开明细」「×」，**没有「改用网页文件导入」**）；② `SMART_FALLBACK`（按钮「查看完整原网页对照」，查看的仍是空壳）；③ `SELECTION_EMPTY`「当前选取/排除规则下转换结果为空，请检查锁定范围或排除规则」（此时 `includeSelector=''`、`pickedExcludeStack=[]`、`customCssSelectors=[]`，用户根本没有任何选取或排除规则！）。
- **根因**：① `sessionReducer.ts` `buildSourceWarningViews` 构造 `UiWarningView` 时对所有后端 `WarningItem` 固定 `recoveryActions: []`、`action: null`，而 `sessionController.dispatchRecoveryAction('switch-to-file')` 与 `WarningSummary` 的 `button[data-recovery-action]` 能力均已实现却未挂到 `LIKELY_SPA_SHELL` 上；② `pipelineMeta.ts` `collectHeuristicWarnings` 末尾只要 `bodyTextChars === 0 && !convertedHasStructure` 就无条件发 `SELECTION_EMPTY`（文案明确指向锁定/排除规则），未判断是否存在锁定、点选排除或手输 CSS 排除规则。
- **解决方式**：① `sessionReducer.ts` `buildSourceWarningViews` 对 `w.code === 'LIKELY_SPA_SHELL'` 输出 `recoveryActions: [{ key: 'switch-to-file', label: '改用网页文件导入', primary: true }]`（其余后端提示仍 `[]`），复用既有 `WarningSummary` 按钮与 `dispatchRecoveryAction('switch-to-file')`；② `pipelineMeta.ts` `collectHeuristicWarnings` 的 `SELECTION_EMPTY` 增加 `hasUserScopeRules`（`lockedScopeActive` 或 `includeSelector` 非空或 `pickedExcludeStack`/`customCssSelectors` 非空）前置条件。
- **验证证据**：测试先行 `bug015And18WarningFileUi.test.tsx` 与 `realSiteRegression.test.ts` 对应断言在 `logs/bug007-015-017-018-web-repro-fail.log` 失败 → `...-pass.log` 转绿；全量 Vitest **210/210**（保留用户排除全部正文产 `SELECTION_EMPTY` 测试通过）；最终双入口钉钉与 ModelScope URL 场景全部 PASS（`typical-real-sites-final.json`），截图 `screenshots/final-18080-modelscope-quickstart-url.png` 目视确认「改用网页文件导入」主按钮可见、无 `SELECTION_EMPTY`，点击后切到文件页并展开另存指引。
- **受影响阶段重验**：随步骤 7 修订候选 `M1-7-r2` 双入口验证与 T-043 回归通过，提交用户 L3 复验。
- **关联 Bug**：无
- **状态**：已解决

### 时间线

- 2026-12-26 01:46（UTC+8）：钉钉与 ModelScope URL 实测均为 `LIKELY_SPA_SHELL` + `SMART_FALLBACK` + `SELECTION_EMPTY` 三警告且无文件导入按钮（`typical-real-sites-baseline-spa-18080.json`），登记 `Bug-015`（`待处理`）。
- 2026-12-26 01:57～02:15（UTC+8）：完成来源警告 `recoveryActions` 与 `SELECTION_EMPTY` 条件最小修复，单测 fail→pass 与双入口 E2E 通过，状态更新为 `已解决`。

---

## [Bug-014] Readability unlikelyCandidates 子串 header 剥离正文导言容器丢失首段导语与前置表格

- **ID**：Bug-014
- **日期**：2026-12-26
- **发生阶段/切片**：步骤 7 系统联调（典型真实链接补充实测 MDN HTML 图片教程 URL 发现，归属 `step4Scope.ts` `prepareDocForReadability` 对上游清洗规则的保护边界）
- **严重程度**：High（北极星「主要内容不缺失」：文章第一段导语与前置条件表格在 `smart` 默认模式静默丢失，`restoreMainHeading` 补回 `<h1>` 使界面看似标题完整而无任何告警）
- **关联任务/变更**：`T-043` 补充联调；无 CHG
- **影响对象/影响范围**：正文导言/标题容器类名或 id 含 `header` 子串且不含 Readability `okMaybeItsACandidate` 白词（`article|content|main|...`）的文章页（典型如 MDN `<div class="layout__header reference-layout__header">`），其内部首段导语、标题和前置条件表格会被 Readability 当站点页眉删除。
- **现象与复现**：提交 `https://developer.mozilla.org/zh-CN/docs/Learn/HTML/Multimedia_and_embedding/Images_in_HTML`（重定向后 200），`source.html` 中 `main#content` 含首段 `<p>最初，web 仅有文字，非常乏味。...</p>`（位于 `.layout__header` 内）与 1 张前置条件表格（`前提：/目标：`，同样在 `.layout__header` 内）；转换后 `metrics.original.textChars=18396 → source.textChars=13111`、`tables: 1 → 0`，Markdown 直接以合成 `# HTML 中的图片` 接 `## 怎样将图片放到网页上？` 开始，首段导语与前置表格均不在 `convertedSourceHtml` 中。基线报告 `typical-real-sites-baseline-url5-18080.json`。
- **根因**：`Readability.js:140-141` `REGEXPS.unlikelyCandidates` 含裸子串 `header`，而 `okMaybeItsACandidate`（`/and|article|body|column|content|main|shadow/i`）不含 `layout__header reference-layout__header`；`_grabArticle`（`Readability.js:1064` `matchString = node.className + " " + node.id`、1117-1128）按子串匹配将整个 `.layout__header` 判为站点页眉移除。项目自身去噪规则（`NOISE_CLASS_TOKENS` 明确不含 `header`、PRD P0-5 用例 3 严禁误伤 `header`）在 Step 5 是守规矩的，但交 Readability 前未对「包含 `<h1>` + 长导语段落的文章导言容器」做防误删保护。`restoreMainHeading` 随后从文首补 `<h1>` 掩盖了容器被裁的事实。
- **解决方式**（经二轮根因实证修正后的最终方案）：撤掉首轮仅加 `w2m-article-intro` 类的临时方案；在 `step4Scope.ts` `trySmartMode` 构造 `wrapper` 后、`restoreMainHeading` 前调用新增纯函数式内部助手 `recoverArticlePreamble(ctx, wrapper)`——以 `data-w2m-uid` 在已清洗 `workDoc` 上建立 `uid→节点` 映射定位正文所在分支，在其位于 `main/article` 内的容器祖先中查找紧邻正文分支之前的**前序导言兄弟容器**：仅选含 `<h1>` 或 ≥80 字导语 `<p>`、非空白文本 40～8000 字、链接密度 `<0.4`、非 `nav/aside/footer/form/[role=dialog]` 且不含任何已在 `wrapper` 中的 `uid` 节点、前缀 40 字签名未出现在 `wrapper` 中的外层候选（按文档序最多 4 块），从 `workDoc` 用 `cloneNode(true)` 补回 `wrapper` 文首（保留 Step 1-3 成果与原 class/uid，零临时类泄漏）。配合 `Bug-007` 表格链接密度保护确保导言内表格不被 Step 5 二次误删。首轮失败原因实证为：外层 `div.layout__2-sidebars-inline` 因含子串 `sidebar`（`sidebars`）在 Readability 第一轮 `unlikelyCandidates`（`Readability.js:1127`）被整棵删除触发重试，且 Readability 单候选打分与 `max(10, topScore*0.2)` 兄弟提升阈值排除了低分导言兄弟。
- **验证证据**：首轮合成单测虽过但真实 MDN 双入口仍丢导语（`typical-real-sites-post-fix-r1.json`）；据此编写贴近真实 `layout__2-sidebars-inline` + 多正文段落结构的强化测试，未修复代码失败于 `logs/bug013-014-round2-repro-fail.log` → 修复后 `logs/bug013-014-round2-repro-pass.log`（断言导语/前置表/末节保留、单 H1 为 `# HTML 中的图片`、导言与正文标题计数均恰为 1 无重复、无临时类残留）；全量 Vitest **210/210**；最终真实 MDN URL 在 `18080` 与 `5180` 双入口全部 PASS（导语召回、前置表格 1 张矩形一致、H1 `HTML 中的图片` 唯一，见 `typical-real-sites-final.json`）。
- **受影响阶段重验**：随步骤 7 修订候选 `M1-7-r2` 双入口验证与 T-043 回归通过，提交用户 L3 复验。
- **关联 Bug**：`similar-to: Bug-005`（同为上游 Readability 清洗策略与流水线契约假设差异）
- **状态**：已解决

### 时间线

- 2026-12-26 01:44（UTC+8）：MDN URL 导出回读缺首段导语 `最初，web 仅有文字...` 与唯一 1 表；DOM 祖先链与 `Readability.js` 正则源码核对确认根因，登记 `Bug-014`（`待处理`）。
- 2026-12-26 01:58（UTC+8）：首轮在 `prepareDocForReadability` 加 `w2m-article-intro` 类后单测通过但真实 MDN `post-fix-r1` E2E 仍缺导语/表；通过 `Readability.js` 行号堆栈追踪与 `_removeAndGetNext` 插桩查明外层 `layout__2-sidebars-inline` 因 `sidebars` 命中 `sidebar` 子串被删并重试、以及兄弟提升 20% 分数阈值排除导言。
- 2026-12-26 02:05～02:15（UTC+8）：撤掉临时类方案，改为 `recoverArticlePreamble` 基于 uid 的无重复前序导言找回；强化单测先红后绿，真实 MDN 双入口全过，状态更新为 `已解决`。

---

## [Bug-013] 站点 Logo/页眉 h1 被误选为正文 sourceH1Text 补成错误主标题

- **ID**：Bug-013
- **日期**：2026-12-26
- **发生阶段/切片**：步骤 7 系统联调（典型真实链接补充实测 Runoob CSS Float 样本发现，归属 `step4Scope.ts` `findSourceH1Text`）
- **严重程度**：High（文章主标题被替换为站点宣传口号，正文真实标题丢失，违背不缺失/准确原则）
- **关联任务/变更**：`T-043` 补充联调；无 CHG
- **影响对象/影响范围**：页面最前面的 `<h1>` 是站点 Logo/标语（位于 `header`/`nav`/`[role=banner]` 或 class/id 含 `logo`/`brand` 的容器），而文章真实 `<h1>` 在后续内容容器且被 Readability 判重移除的网页。
- **现象与复现**：提交 `https://www.runoob.com/css/css-float.html`，源 HTML 中第一个 `<h1>` 为 `DIV.col.logo` 下的「菜鸟教程 -- 学的不仅是技术，更是梦想！」，正文 `#content` 下真实 `<h1>` 为 `CSS Float(浮动)`（与 `<title>` `CSS Float（浮动）` 对应）。输出 Markdown 文首为 `# 菜鸟教程 -- 学的不仅是技术，更是梦想！`，全篇没有 `CSS Float(浮动)` 标题（基线报告与导出 `.md`）。
- **根因**：`step4Scope.ts` `findSourceH1Text` 先找 `main, article`（Runoob 正文容器是 `<div class="article-intro">` 非 `<article>` 标签，未命中），随后退回 `workDoc.body.querySelectorAll('h1')` 直接取**第一个** `<h1>`，未排除站点 Logo/页眉容器，取到 `菜鸟教程 -- 学的不仅是技术，更是梦想！`。Readability 因该 `<h1>` 在正文外或判重将其排除后，`restoreMainHeading` 在 `scopeRoot` 找不到匹配 `sourceH1Text`（错误标语）的节点，且 `article.title`（全角括号 `CSS Float（浮动）`）也未命中半角括号 `<h1>`，最终在文首补插了错误标语 `<h1>`。
- **解决方式**：`step4Scope.ts` `findSourceH1Text` 用 `isSiteChromeH1` 过滤候选：排除祖先为 `nav`、`role="banner"`、页面级 `<header>`（指**不在 `<article>` 或 `<main>` 内部**的 `<header>`；`<article>/<main>` 内部的 `<header>` 按 HTML5 语义是文章自身标题区，不排除）及 class/id 分词含 `logo`/`brand` 的 `<h1>`；优先返回与 `<title>` 文本（经 `headingMatchKey` 全半角括号与大小写归一）相互包含的非页眉 `<h1>`，其次首个非页眉 `<h1>`；`restoreMainHeading` 匹配键统一走 `headingMatchKey` 兼容全/半角括号。
- **验证证据**：Runoob 合成用例在 `logs/bug007-015-017-018-web-repro-fail.log` 失败 → 修复后通过；补充 OWID 同构「`<article><header class="topic-page-header"><h1>Energy</h1>` + 后置 `<h1>Research & Writing</h1>`」强化用例在未修正 `<header>` 内页眉边界时代码失败（`logs/bug013-014-round2-repro-fail.log`）→ 修正后转绿（`logs/bug013-014-round2-repro-pass.log`）；全量 Vitest **210/210**；最终 Runoob 与 OWID 在 `18080`/`5180` 双入口 H1 分别为唯一 `CSS Float(浮动)` 与 `Energy`（`typical-real-sites-final.json`，`expectedH1Count` 已收紧为 `1` 通过）。
- **受影响阶段重验**：随步骤 7 修订候选 `M1-7-r2` 双入口验证与 T-043 回归通过，提交用户 L3 复验。
- **关联 Bug**：无
- **状态**：已解决

### 时间线

- 2026-12-26 01:42（UTC+8）：Runoob Markdown H1 实测为站点 Logo 标语而真实标题缺失；祖先链与 `findSourceH1Text` 源码核对确认，登记 `Bug-013`（`待处理`）。
- 2026-12-26 02:04～02:15（UTC+8）：首轮修复排除所有 `<header>` 标签祖先后，OWID 实测 `<article>` 内部 `<header class="topic-page-header">` 的 `<h1>Energy</h1>` 被误当站点页眉而错选后置 `Research & Writing`；通过测试先行复现后将 `<header>` 页眉判定收窄为「非 `<article>/<main>` 内页面级 `<header>`」，Runoob/OWID 双入口均恢复正确唯一 H1，状态更新为 `已解决`。

---

## [Bug-012] 标题内相邻 b/strong 输出 **** 触发 CommonMark 解析失败留下字面 **

- **ID**：Bug-012
- **日期**：2026-12-26
- **发生阶段/切片**：步骤 7 系统联调（典型真实链接补充实测钉钉 MHTML 导入转换发现，归属标题内联粗体到 Markdown 的转换边界）
- **严重程度**：Medium（标题文本被字面 `**` 污染，右栏渲染预览与导出 HTML 均出现星号残迹，标题检索与回读也匹配不到原干净标题文本）
- **关联任务/变更**：`T-043` 补充联调；无 CHG
- **影响对象/影响范围**：标题 `<h1>`～`<h6>` 内含分段 `<b>`/`<strong>`（常见于富文本编辑器产出的文档标题，如钉钉文档 `<h3><b>步骤一：</b><span><b>获取应用凭证</b></span></h3>`）的转换输出。
- **现象与复现**：导入钉钉 MHTML 转换后导出 `.md`，出现 `### **步骤一：****获取应用凭证**`、`## **概述**` 等；用独立 `markdown-it` 解析后 `<h3>` 的 `textContent` 为字面 `**步骤一：**获取应用凭证`（残留未闭合的 `**`），导致干净标题 `步骤一：获取应用凭证` 匹配失败。报告 `typical-real-sites-baseline-spa-18080.json`。
- **根因**：`Step 7` 与 Turndown 前未处理标题内部的粗体包装：Turndown 将每个 `<b>` 包成 `**...**`，相邻两个 `<b>` 片段间生成连续 4 个星号 `****`（前闭后开紧贴）；CommonMark 的强调定界符侧翼规则不允许任意把 `****` 拆成右定界 `**` + 左定界 `**`（两侧均为标点/非空白紧邻），`markdown-it` 仅解析其中一段并把余下 `**` 当字面文本输出。标题本身在 Markdown 中已是粗体，`h` 内再套 `**` 属于冗余样式。
- **解决方式**：`step7Normalize.ts` 返回 `outDoc` 前遍历 `h1`～`h6` 内部的 `b, strong` 元素执行 `replaceWith(...childNodes)` 解包（在 DOM 层消除冗余标题粗体包装，不碰 Markdown 字符串，完整保留 code/link/文本节点）。
- **验证证据**：单测 `标题内部 b/strong 解包避免 **** 粘连` 在 `logs/bug007-015-017-018-web-repro-fail.log` 失败（标题行 `# **场景群机器人**消息推送` 残留 `**`）→ `...-pass.log` 转绿（含 `` `__init__` `` 保留断言）；全量 Vitest **210/210**；E2E 新增「独立 markdown-it 渲染后所有标题节点不含字面 `**`/`__`」检查，钉钉与全部样本双入口 `typical-real-sites-final.json` **18/18** 通过（`步骤一：获取应用凭证` 精确匹配）。
- **受影响阶段重验**：随步骤 7 修订候选 `M1-7-r2` 双入口验证与 T-043 回归通过，提交用户 L3 复验。
- **关联 Bug**：无
- **状态**：已解决

### 时间线

- 2026-12-26 01:52（UTC+8）：独立 `markdown-it` 回读钉钉导出 `.md` 发现 H3 文本含字面 `**`；对源 `<h3><b>...` 结构与 Turndown 输出核对确认根因，登记 `Bug-012`（`待处理`）。
- 2026-12-26 01:57～02:15（UTC+8）：实施 Step 7 标题 `b/strong` DOM 解包并增加 E2E 渲染标题检查，单测与双入口实测通过，状态更新为 `已解决`。

---

## [Bug-011] 标题永久链接与自锚点装饰未清理混入 ¶/# 与整标题自链接

- **ID**：Bug-011
- **日期**：2026-12-26
- **发生阶段/切片**：步骤 7 系统联调（典型真实链接补充实测 vLLM 与 MDN 样本发现，归属 `step2Sanitize.ts` 标题装饰清理）
- **严重程度**：Medium（几乎每篇技术文档的每个标题都被追加永久链接符号或整标题变自链接，污染 Markdown 标题与 H1 文本）
- **关联任务/变更**：`T-043` 补充联调；无 CHG
- **影响对象/影响范围**：带标题永久链接 UI 的文档站点：MkDocs Material（`<a class="headerlink" ...>¶</a>`）、VitePress/部分主题（`<span class="md-anchor">#</span>` 或自锚点 `<a>`）、MDN（`<a class="heading-anchor" href="#...">整标题文字</a>`）。
- **现象与复现**：
  1. vLLM Ascend URL 转换后导出 `.md` 31 个标题全部为 `# Hy4.1-Flash[¶](https://...#hy41-flash "Permanent link")`、`## 1 简介[¶](...)` 形式，`mainH1` 文本为 `Hy4.1-Flash¶`（报告 `typical-real-sites-baseline-url5-18080.json`）。
  2. MDN 标题输出为 `## [怎样将图片放到网页上？](https://...#...)`（整个标题变成一个自跳转链接）。
  3. ModelScope MHTML 标题源含 `<span class="md-anchor">#</span>`，若不清理标题尾将带 `#`。
- **根因**：Step 2 仅清理按钮/控件/svg，未清理标题内部的纯 UI 永久链接锚点元素；`findSourceH1Text` 直接读 `<h1>.textContent` 把锚点子元素的 `¶` 也拼进 `sourceH1Text`；Turndown 将含文字的自锚点 `<a class="heading-anchor">` 按普通链接输出 `[标题](url#锚点)`。这些元素属于页面交互装饰而非标题内容。
- **解决方式**：`step2Sanitize.ts` 新增导出 `cleanHeadingSelfAnchors(doc)` 并在 `runStep2Sanitize` 末尾执行：对 `h1-h6` 第一遍移除「自锚点/锚点类链接（`href` 以 `#` 开头或类名 `headerlink|heading-anchor|md-anchor|permalink|anchor-link` 或 title 含 `Permanent link`）且文本仅为空/`#`/`¶` 的 `<a>`」与「带上述锚点类且纯符号的 `<span>`」；第二遍对规范化文本与整个标题完全一致的剩余自锚点 `<a>` 执行解包保留文字。普通外部链接与 `C#` 文本不动。
- **验证证据**：单测在 `logs/bug007-015-017-018-web-repro-fail.log` 失败（实测 `['Hy4.1-Flash¶', '1 简介¶', ...]`）→ `...-pass.log` 转绿（含 `C#` 与 `[参考资料](https://example.com/ref)` 保留断言）；全量 Vitest **210/210**；最终 vLLM（31 标题无 `¶`、H1 `Hy4.1-Flash`）、MDN（标题为纯文本非 `## [..](..)`）与 ModelScope（标题无尾随 `#`）双入口全 PASS（`typical-real-sites-final.json`）。
- **受影响阶段重验**：随步骤 7 修订候选 `M1-7-r2` 双入口验证与 T-043 回归通过，提交用户 L3 复验。
- **关联 Bug**：无
- **状态**：已解决

### 时间线

- 2026-12-26 01:41（UTC+8）：vLLM 导出 `.md` 发现 31 处 `[¶](... "Permanent link")`、H1 带 `¶`，MDN 标题为整标题自链接；登记 `Bug-011`（`待处理`）。
- 2026-12-26 01:57～02:15（UTC+8）：完成 Step 2 标题锚点清理并双入口验证通过，状态更新为 `已解决`。

---

## [Bug-010] SyntaxHighlighter brush: 语言类未识别且代码语言标签残留为围栏外孤立文本

- **ID**：Bug-010
- **日期**：2026-12-26
- **发生阶段/切片**：步骤 7 系统联调（典型真实链接补充实测 MDN HTML 图片教程发现，归属 `step3CodeFold.ts` 语言标识提取与代码头标签清理）
- **严重程度**：Medium（17 个代码块全部丢失语言标记，且每个代码块上方多出一行孤立 `html` 文本，阅读与代码复制体验受损）
- **关联任务/变更**：`T-043` 补充联调；无 CHG
- **影响对象/影响范围**：使用 SyntaxHighlighter 风格 `<pre class="brush: python">`（含 MDN 静态 HTML `<pre class="brush: html notranslate">`）并在外层放 `<div class="example-header"><span class="language-name">html</span></div>` 语言标签的代码块。
- **现象与复现**：MDN URL 导出 `.md` 中每个代码块前都独立出现一行 `html` 段落，随后是无语言的 ```` ``` ```` 围栏（应为 ```` ```html ```` 且不残留孤立 `html` 行）。基线 Markdown 实测片段见 `typical-real-sites-baseline-url5-18080.json` 对应下载件。
- **根因**：① `extractCodeLanguage` 的正则 `LANG_CLASS_RE` 只识别 `language-*`/`lang-*`/`highlight-*`，不识别 SyntaxHighlighter 的 `brush: <lang>` 类，因此语言标识丢失；② `<pre>` 紧邻前置的代码头语言标签容器（`<div class="example-header"><span class="language-name">html</span></div>`）在清洗中未被识别为代码 UI 装饰，被 Readability/Turndown 当普通文本段落输出到代码块上方。
- **解决方式**：`step3CodeFold.ts` 新增 `BRUSH_LANG_RE` 并在 `extractCodeLanguage` 类名循环中同时匹配 `LANG_CLASS_RE`/`BRUSH_LANG_RE`，统一走 `sanitizeCodeLang`（白名单校验且排除 `plaintext`/`plain`/`text`），候选属性增补 `data-language` 与 `data-mode-id`；新增 `cleanupPreLanguageLabel` 在 `<pre>` 规范化后移除紧邻前置且文本与提取语言完全一致、长度 ≤24、class/id 匹配代码头/语言标签特征（`example-header|code-header|code-title|language-name|...`）的小标签元素。
- **验证证据**：单测在 `logs/bug007-015-017-018-web-repro-fail.log` 失败（` ```html\n<img src="dinosaur.jpg"...` 不匹配）→ `...-pass.log` 转绿（含无孤立 `html` 行断言）；全量 Vitest **210/210**；最终 MDN 真实 URL 双入口 17 个代码块全部带 `html` 语言围栏、零孤立 `html` 文本行、零 `localhost` 链接污染（`typical-real-sites-final.json`）。
- **受影响阶段重验**：随步骤 7 修订候选 `M1-7-r2` 双入口验证与 T-043 回归通过，提交用户 L3 复验。
- **关联 Bug**：无
- **状态**：已解决

### 时间线

- 2026-12-26 01:43（UTC+8）：MDN 导出 Markdown 每个代码块上方均见孤立 `html` 行且围栏无语言标记，核对 `<div class="code-example">` 结构确认，登记 `Bug-010`（`待处理`）。
- 2026-12-26 01:57～02:15（UTC+8）：补充 `brush:` 语言提取与前置语言标签清理，单测与真实 MDN 双入口实测通过，状态更新为 `已解决`。

---

## [Bug-009] Monaco 编辑器代码块未识别为代码导致代码整块丢失且无 pre 输出

- **ID**：Bug-009
- **日期**：2026-12-26
- **发生阶段/切片**：步骤 7 系统联调（典型真实链接补充实测钉钉开放平台 API 文档浏览器 MHTML 导入发现，归属 `step3CodeFold.ts` 代码容器识别边界）
- **严重程度**：High（API/开发文档的核心代码实现在导入转换后 100% 丢失，属于主要内容缺失）
- **关联任务/变更**：`T-043` 补充联调；无 CHG
- **影响对象/影响范围**：使用 Monaco Editor（VS Code 内核）展示代码示例的网页（钉钉开放平台文档、部分云厂商控制台/API 文档等），代码以 `.monaco-editor` 内的 `.view-lines > .view-line` DOM 呈现而非 `<pre>`。
- **现象与复现**：导入真实 Chrome 对 `https://open.dingtalk.com/document/development/group-assistant-sends-a-message` 生成的 `.mhtml`（主 HTML 1.71MB，含 3 个顶层 Monaco 编辑器，分别渲染 11、21、14 行 Java 代码，语言容器 `data-mode-id="java"`），转换结果 `metrics.original.codeBlocks=0 / source.codeBlocks=0 / markdown.codeBlocks=0`，正文 `textChars` 从原始 7655 降到 4525，8 个标注代码片段在 Markdown 中命中 **0/8**（`getAccessToken`、`Config config`、`DingTalkClient` 等字符串在 Markdown 中完全不存在）。报告 `typical-real-sites-baseline-spa-18080.json`。
- **根因**：`step3CodeFold.ts` 的 `isCodeFeatureContainer` 只识别 `<pre>`、`data-lang`/`data-language`/`data-code-lang` 及 `language-|lang-|highlight|codehilite` 类名，不认识 Monaco `.monaco-editor`（`role="code"`，内部 `.view-line` 行、独立 `.margin` `.line-numbers` 行号列与 `.minimap` canvas）。于是 Monaco 容器既不进入代码块规范化，又在后续 Readability 打分与 Step 5 非段落清理中被当作低分碎片容器移除，导致代码文本整段消失；且 Monaco 虚拟化特性使代码只存在于 DOM `.view-line` 节点，必须从清洗后的 DOM `.view-line` 抢救而非依赖 `<pre>`。
- **解决方式**：`step3CodeFold.ts` 新增内部函数 `normalizeMonacoEditors(ctx)` 并在 `runStep3CodeFold` 首步调用（受 `smartCodeBlock` 开关控制）：筛选含非嵌套顶层 `.monaco-editor`（排除祖先已是 `.monaco-editor` 的嵌套项与 `rename-box`），仅处理含 `.view-line` 且过滤 `v.closest('.monaco-editor') === editor` 的编辑器；逐行取 `.view-line` 文本将 `\u00a0` 还原空格并去行尾空白（保留行首缩进与内部空行），语言取最近 `data-mode-id`（`sanitizeCodeLang` 白名单排除 `plaintext`）或 `extractCodeLanguage` 回退；原地 `editor.replaceWith(pre)` 为 `<pre><code data-code-lang>` 并复制原编辑器 `UID_ATTR`，全部 `.margin` 行号、`.minimap` 画布、嵌套控件随旧编辑器根一并移除。MHTML DOM 快照中实际存在的 `.view-line` 100% 转换；Monaco 视口外虚拟化未渲染进 DOM 的模型行（如钉钉 model 2 共 29 行、快照 DOM 含 21 行）属于浏览器保存 HTML 本身不含的信息，单独说明不计作转换器丢失。
- **验证证据**：单测（合成 Monaco DOM 覆盖行号排除、嵌套 `rename-box` 不重复、缩进/空行保留、`data-mode-id` java 围栏）在 `logs/bug007-015-017-018-web-repro-fail.log` 失败（`codeBlocks` 0）→ `...-pass.log` 转绿；全量 Vitest **210/210**；最终钉钉真实 `.mhtml` 在 `18080`/`5180` 双入口导入转换全部 PASS：3 段 Java 代码生成 ` ```java ` 围栏，8/8 代码片段与行对分行 100% 命中，无行号串字，输出 `preCount=3`（`typical-real-sites-final.json`）。
- **受影响阶段重验**：随步骤 7 修订候选 `M1-7-r2` 双入口验证与 T-043 回归通过，提交用户 L3 复验。
- **关联 Bug**：无
- **状态**：已解决

### 时间线

- 2026-12-26 01:48（UTC+8）：真实钉钉 MHTML 导入转换后 Markdown `pre=0`、代码片段 0/8 命中；检查源 DOM 为 Monaco `.view-line` 结构且外层 `.doc-code-block` 在编辑器外无额外文本，确认根因登记 `Bug-009`（`待处理`）。
- 2026-12-26 01:57～02:15（UTC+8）：实现 Step 3 首位 Monaco `.view-line` → `<pre>` 抢救规范化，单测与真实钉钉 MHTML 双入口实测全部通过，状态更新为 `已解决`。

---

## [Bug-008] pre 内多个行级 code 子节点无换行文本被 textContent 拼成单行代码

- **ID**：Bug-008
- **日期**：2026-12-26
- **发生阶段/切片**：步骤 7 系统联调（典型真实链接补充实测微信文章发现，归属 `step3CodeFold.ts` `normalizePreInPlace` 代码行读取）
- **严重程度**：High（代码脚本虽字符尚在但全部行被拼接粘连为一行，多行 Shell/Python 脚本语义被破坏不可执行，且 HTML 标签结构可读性尽失）
- **关联任务/变更**：`T-043` 补充联调；无 CHG
- **影响对象/影响范围**：`<pre>` 内部由多个行级子元素（尤其多个直接子 `<code>` 元素）逐行排版、行间无 `\n` 文本节点也不含 `<br>`、靠外部 CSS `display:block` 换行的网页（微信公众号代码片段 `pre.code-snippet__js > code` 等）。
- **现象与复现**：转换 `https://mp.weixin.qq.com/s/Y2Yy3NM16FfT-Edqi_SI1w`，正文 11 表与 8 段文字召回均通过，但 2 个代码块输出后每个 `<pre>` 都只有 **1 行**文本（`maxRenderedPreLineCount=1`，源第 1 个代码块视觉行数 45+ 行），`#!/usr/bin/env bash` 与下一行注释、`set -euo pipefail` 全部粘连在同一行（基线报告失败项 `codeLinePairsOnSeparateLines`、`codeVisualLineCountNotCollapsed`）。
- **根因**：微信源 HTML 的 `<pre>` 有 48 个直接子元素 `<code>`，每个 `<code>` 包一行文字，相邻 `<code>` 之间没有换行文本节点（文本串联实测为 `#!/usr/bin/env bash# DeepSeek...host-offloadset -euo pipefail`）。`normalizePreInPlace` 仅检查 `.line` 类（`div.line, span.line`），未命中后调用 `readTextWithBr(pre)` 只做 `<br>`→`\n` 然后取 `textContent`，完全忽略了块级/行级子元素边界（换行仅由外部 CSS `display:block` 视觉呈现），导致行间 `\n` 永久丢失。
- **解决方式**：`step3CodeFold.ts` `normalizeCodeBlocks(ctx, deps)` 在改动 DOM 前一次性用 `deps.styleProbe.captureBatch` 采集全部 `<pre>` 直接子元素快照 `preChildSnaps`；`normalizePreInPlace` 在原 `.line` 分支未命中且 `readTextWithBr` 非空行数 `<2` 时，取 ≥2 个直接子 `<code>` 或快照 `display` 为 `block`/`flex`/`list-item` 的 ≥2 个直接子 `code/div/span` 元素，按行取文本去 NBSP/CR 拼接 `\n`，并仅在 `normalizeWsStrip(candidate) === normalizeWsStrip(rawCodeText)` **字符守恒校验通过**时采用。已有显式 `\n` 的 `<pre>` 保持原路径不变。
- **验证证据**：单测在 `logs/bug007-015-017-018-web-repro-fail.log` 失败（注释行紧接 shebang 不在下一行，`expected 1 to be 2`）→ `...-pass.log` 转绿；负向保护「原本带显式 `\n` 的 `<pre>` 不重复插空行」持续通过；全量 Vitest **210/210**；最终微信文章双入口代码块 ` ```bash ` 逐行分行（`#!/usr/bin/env bash`、注释、`set -euo pipefail` 各自独立成行），11 表与正文保留率保持（`typical-real-sites-final.json`，`maxRenderedPreLineCount` 由 1 恢复为多行）。
- **受影响阶段重验**：随步骤 7 修订候选 `M1-7-r2` 双入口验证与 T-043 回归通过，提交用户 L3 复验。
- **关联 Bug**：无
- **状态**：已解决

### 时间线

- 2026-12-26 01:40（UTC+8）：微信 URL 双端漏斗正文通过但导出代码块 `maxPreLines` 仅换行尾 2 行（实际内容 1 行），源 HTML 48 个 `<code>` 子节点与 `readTextWithBr` 逻辑核对确认根因，登记 `Bug-008`（`待处理`）。
- 2026-12-26 01:57～02:15（UTC+8）：完成带字符守恒校验的行级子元素换行恢复与 `StyleProbe` 先读后写批量快照，微信代码双入口恢复逐行输出，状态更新为 `已解决`。

---

## [Bug-007] 链接密度去噪误删表格 td 单元格与链接表格导致列错位及整表丢失

- **ID**：Bug-007
- **日期**：2026-12-26
- **发生阶段/切片**：步骤 7 系统联调（典型真实链接补充实测 Runoob CSS Float 与 vLLM 技术文档发现，归属 `step5Denoise.ts` 高链接密度去噪范围）
- **严重程度**：High（违反项目「表格防错列」与北极星「不缺失」硬约束：表头 4 列正文只剩 3 列导致数据全部左移错列、链接下载列整列消失、整张参数表被删且 Markdown 表格语法退化为普通竖线文本行）
- **关联任务/变更**：`T-043` 补充联调；无 CHG
- **影响对象/影响范围**：所有表格单元格含短链接（属性名链接、下载站链接、镜像地址链接等）或短文本高链接占比表格的技术文档/参考页，默认 `smart` 与 `denoised-full` 均受影响。
- **现象与复现**：
  1. Runoob `https://www.runoob.com/css/css-float.html` 正文 4 列表格（`属性 | 描述 | 值 | CSS`），首列源为 `<td><a href="/cssref/pr-class-clear.html">clear</a></td>`；转换后 `convertedSourceHtml` 与 Markdown 中表头仍是 4 列，数据行只剩 3 个 `<td>`（首列链接单元格被整格删除），输出 `| 指定不允许元素周围有浮动元素。 | left<br>... | 1 |`（`clear`/`float` 文字消失且数据列左移一位）。
  2. vLLM Ascend URL 源 `article` 共 8 张表，转换后 `original.tables=8 → source.tables=7`：`镜像类型` 表整表消失；`权重版本` 表 `<thead>` 保留 3 列但每行 `<td>` 中的 `<a>ModelScope</a>` 下载链接单元格被删（`convertedSourceHtml` 行内只剩 2 个 `<td>` 后留空行），导致该表 Markdown 变成散落的 `| 权重版本 | 部署角色 | 下载链接 |` 非表格文本，`ModelScope` 全文命中 0 次。`removedItems` 中出现多条 `link-density`（「高链接密度推荐或导航链接堆已移除」）记录。
- **根因**：`step5Denoise.ts` `runFeatureDensityPass` ④b（第 342-363 行）遍历 `scopeRoot.querySelectorAll('*')` 的所有元素（只跳过 `LI`、`isNonContentTag` 及 `p/h1-h6` 内部节点），对任意 `textLen < 200 && linkLen/textLen >= 0.6` 的元素调用 `removeOutermost(..., 'link-density')`。`<td><a>clear</a></td>`（5 字文本、链接占比 100%）和只含少量链接单元格的 `<table>`/`<tr>` 正好落入该条件被单独摘除：删 `<td>` 直接破坏表格矩形结构（而 `<thead>` 无链接所以表头保留原列数），删含链接的表格块则整表丢失。PRD ④b 的目标是清理「推荐/导航链接堆」，绝非拆解表格单元格；同时代码块内或表格邻近的链接块也不应按普通链接堆拆格。
- **解决方式**：`step5Denoise.ts` `runFeatureDensityPass` ④b `densityCands` 循环在原有跳过项之后增加结构性豁免：`el.tagName === 'TABLE'`、`el.closest('table') !== null`、`el.querySelector('table') !== null`（含表容器不拆）以及 `PRE`/`CODE` 标签与 `el.closest('pre')` 内部节点一律跳过链接密度删除；纯链接推荐块（如 `<div id="nav-stack">`）无表格/代码时照常移除，开关 `denoiseFeatureDensity` 语义不变。
- **验证证据**：`smart` 与 `denoised-full` 两模式表格单测在 `logs/bug007-015-017-018-web-repro-fail.log` 失败（`clear` 被删、断言失败）→ `logs/bug007-015-017-018-web-repro-pass.log` 转绿（行列矩形/单元格计数守恒）；全量 Vitest **210/210**；最终 Runoob 4 列表格 `clear`/`float` 链接单元格完整、无错列，vLLM 源 **8/8 表全部保留**（含 `权重版本` 的 ModelScope 下载列与 `镜像类型` 表）在 `18080`/`5180` 双入口通过（`typical-real-sites-final.json`）。
- **受影响阶段重验**：随步骤 7 修订候选 `M1-7-r2` 双入口验证、T-043 主链路 8/8 与契约 79/79 回归通过，提交用户 L3 复验。
- **关联 Bug**：无
- **状态**：已解决

### 时间线

- 2026-12-26 01:39～01:42（UTC+8）：Runoob 与 vLLM 导出 Markdown 独立回读发现表格缺列/错列；在浏览器读取 `convertedSourceHtml` 与 `removedRegions`（`link-density` 记录）并核对 `step5Denoise.ts` ④b 选择器确认根因，登记 `Bug-007`（`待处理`）。
- 2026-12-26 01:57～02:15（UTC+8）：实施表格/代码结构链接密度豁免最小修复，单测 fail→pass、全量 Vitest 210/210 与真实双入口表格完整性通过，状态更新为 `已解决`。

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
