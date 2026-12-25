# 项目规则（Web2MD）

> 本文件仅记录当前项目成立的约束与约定。流程、安全与门控底线遵循 `fullstack-general`（项目创建基线：`general-1.71.8`；当前本机原位接续执行版本：`general-1.72.0`，以 [dev-info.md](../info/dev/dev-info.md)「Skill 使用记录」为准）。

## 0. 流程声明

multi_agent: false

- 采用 `fullstack-general` 标准路径，当前里程碑为 **M1**。
- 进度与验收唯一入口：`docs/plan/project-progress.md`；PRD 入口：`docs/prd/prd.md`。
- 工作区规则 `.trae/rules/prj.md` 要求：每次开发/接续会话均先调用 `fullstack-general` 技能。
- 用户明确要求“先做需求分析”：步骤 1-2 未通过用户验收前，不进入步骤 3 及后续实施阶段。

## 1. 项目特有约束

- **北极星最高业务准则（用户 2026-12-23 明确原话）**：**“把网页上我想要的主要内容不缺失、不重复地转化保存下来”**。任何去噪、格式或交互规则与该准则冲突时，一律以**不缺失、不重复、导出无死链**优先。
- 只做用户确认范围内的功能；范围外发现按“仅建议域”提出，不擅自扩展编码范围。
- 不擅自初始化 Git、不创建与项目交付无关的文档；正式文档统一归档于 `docs/` 对应职责目录。

## 2. 术语与命名约定

- 跨层业务标识保持一致：`SourceDocument`（来源文档）、`ConversionSettings`（转换配置）、`ConversionResult`（转换结果）、`ImageAsset`（图片资源项）、`ExportArtifact`（导出产物）；去噪移除映射统一命名 `removedRegions`（仅存会话内存）。
- 界面与文档统一中文术语：
  - 内容模式三档固定称为“智能正文”（`smart`，Readability 正文提取）、“全文去噪”（`denoised-full`，去除广告/侧栏/浮窗但保留多栏正文结构）与“原始全文”（`raw-full`，仅清理脚本与不可见代码标签，不裁剪内容）；
  - 左栏统一人工点选交互统称“点选模式”（`P0-10`），两个子模式固定称为“点选正文”（单选锁定 `includeSelector`，只转所选容器）与“点选排除”（排除栈 `pickedExcludeStack`，剔除选中区块）；手输 CSS 存 `customCssSelectors`（点选“全部重置”不清手输规则）；
  - 左栏“仅看转换范围”开关：开启时左栏展示与送入 Turndown 相同的转换源 DOM；
  - “单 HTML 文件”固定指“Markdown 渲染版单 HTML”，不使用它指代原网页归档 HTML；
  - 图片处理双模式固定称为 `在线链接`（Markdown 引用在线绝对 URL）与 `本地下载`（图片落盘，Markdown 引用 `images/` 相对路径）；`本地下载` 对应的 ZIP 交付物称为“离线 Markdown 包”；
  - 左栏对比三色语义固定：原色无标记＝已进入当前 Markdown；浅灰/蓝灰标记＝未进入转换源的内容（自动去噪移除或不在 `includeSelector` 选取范围内）；红色斜纹标记＝点选排除手动屏蔽；
  - 文首出处样式 `metadataStyle` 取值固定：`frontmatter`（YAML 头，默认）/ `quote`（文首引用块）/ `none`（不附加）；选项卡全保留开关固定为 `keepAllTabs`（默认 `false` 仅保留当前激活面板）。
- 代码标识符（变量、字段、枚举值）保留英文原文；Python 用 `snake_case`，TypeScript 用 `camelCase`（API 契约层映射关系在 `api-contract.md` 统一登记，避免混用）。

## 3. 技术栈与架构约束

> 本节前端框架/UI/构建工具与后端框架精确基线为**步骤 3 产出基线**：原基线已经 [M1-3-r2](../plan/project-progress.md#m1-3-r2) 于 2026-12-24 验收通过正式生效（用户 2026-12-23 已确认的 Python 后端、TypeScript 前端、Turndown 前端执行等硬约束自步骤 1-2 起持续生效）。其中前端构建工具链版本修订（Vite `8.4.6`、`@vitejs/plugin-react` `6.4.0`、`lucide-react` `1.96.0`、`markdown-it` `15.2.1` 与 `engines.node >=22.22.2`）已经用户 2026-12-25 在升级方案选项中明确选择采纳（`CHG-20261225-01` / [ADR-005](../tech/arch/ADR-005-前端构建工具链升级至Vite8与Rolldown.md)），并随 [M1-3-r3](../plan/project-progress.md#m1-3-r3) 提交步骤 3 验收：已于 2026-12-25 17:38（UTC+8） 经用户明确原话「验收通过 M1-3-r3」L3 验收通过正式生效（`已完成 + 已通过`，以 `project-progress.md` 为准），步骤 3 当前已验收基线更新为 `M1-3-r3`（`v1.2`），历史基线 `M1-3-r2` 保留备查。

- **后端**：Python `3.13.12` + **FastAPI `0.168.4`**（不加 `[standard]` extra）+ **Uvicorn `0.58.0`**（`--reload` 使用 `watchfiles` 后端，防 Windows StatReload 漏检），包管理器 **uv `0.13.5`**；轻量级应用；P0 不引入数据库/ORM，不引入 Playwright 库依赖或随包捆绑下载 Chromium 内核。按 `CHG-20261226-01`（[ADR-006](../tech/arch/ADR-006-SPA空壳本机浏览器渲染回退抓取.md)，待随 `M1-7-r3` L3 确认），仅当 URL 静态抓取命中 `LIKELY_SPA_SHELL` 空壳时可回退调用本机已安装 Chrome（零新依赖 CDP、独立一次性无痕临时 profile、`--no-proxy-server`、逐请求 SSRF/DNS 拦截、≤15s 共享总预算、并发 ≤2、超时/取消强制清理进程树与临时目录），失败退回原静态空壳告警与文件导入；Turndown 仍严格在前端执行。
- **前端**：**React `19.3.1` + Vite `8.4.6`（Rolldown/OXC 线，`M1-3-r3` 已验收生效）+ TypeScript `5.9.3`**（严格模式；`engines.node >=22.22.2`；CodeMirror 6 按需懒加载；`@vitejs/plugin-react@6.4.0`、`lucide-react@1.96.0`、`markdown-it@15.2.1` 精确版本已同步生效），UI 采用 **Radix UI Primitives + Tailwind CSS `4.3.5`（`tailwindcss` 归入 `devDependencies` 构建期依赖）+ lucide-react** 自组无头可访问组件（本地打包，不引外部 CDN），图标/样式方案详见 [tech-arch.md](../tech/tech-arch.md)；包管理器 **pnpm `12.23.0`**（`minimumReleaseAge: 1440`，零 `minimumReleaseAgeExclude` 豁免，`allowBuilds: { esbuild: true }`）。本机多 Node 环境下执行前端 pnpm 脚本须使用 Node 24 经 corepack 驱动 pnpm（避免 `D:\.nodejs\pnpm.exe` 固定子进程到 Node `22.14.0` 导致 zstd 报错），命令口径见 [dev-info.md](../info/dev/dev-info.md) 第 4 节。
- **状态与校验**：前端状态用 React 内置 `useReducer` + Context + 纯 TS 会话控制器（不引额外状态库）；`localStorage` 偏好与接口响应边界用 `zod` 校验。
- **固定端口与绑定（禁止自动递增、禁止擅自 kill 非本服务进程）**：前端开发 `127.0.0.1:5180`（Vite `strictPort: true`，`/api` 代理到后端）；后端 API `127.0.0.1:18080`（固定端口）；本地运行交付 `127.0.0.1:18080`（FastAPI 同源托管 `web/dist`，`/api` 未知路径返回 JSON 404 不回退 `index.html`）；默认绑定 `127.0.0.1`。
- **转换引擎**：必须使用 **Turndown**（`turndown` 配合 `turndown-plugin-gfm`），在**前端浏览器**中执行；禁止用 Python Markdown 转换库替代 Turndown。
- **转换正确性硬约束（经 spike 实证，禁止违反）**：
  - 执行顺序固定遵循 PRD `P0-5` 线性流水线 **Step 0 → Step 8**：`<base href>` 必须在 Readability 之前注入（防链接被改写成前端 localhost）；公式/媒体/Tab 标签必须在删除 `script`/`iframe`/`button` 之前提取；折叠正文恢复必须在 `display:none` 隐藏过滤之前执行；
  - 任何清洗步骤**禁止删除 `<input type="checkbox">`**（保留任务列表勾选状态）；默认列表符显式设 `bulletListMarker: '-'`；
  - 图片地址映射只替换 Markdown 图片语法节点（`![...](...)`，跳过代码块），禁止全文裸字符串替换；导出本地图片模式必须先做存活校验（失败重下或回退原在线 URL），保证 `images/...` 零死链；
  - `<style>` 与 `<link rel="stylesheet">` 在 Step 3～Step 5 计算样式完成前禁止删除，统一在 Step 7 移除（防类样式隐藏/悬浮漏检）；点选锁定必须在已清洗的 `workDoc` 中按预绑定 `uid` 取节点，不得从原始树重新克隆；右栏渲染预览与导出单 `.html` 必须先剥离文首 YAML Frontmatter 再渲染正文，标题计数不含 Frontmatter。
  - **删除线双波浪输出**：`turndown-plugin-gfm@1.0.2` 原生 `strikethrough` 实测输出单波浪 `~text~`，禁止使用其原生删除线规则；仅在 `strikethrough=true` 时注册自研规则输出 `~~text~~`；`tables` 与 `taskListItems` 按各自开关单独 `.use()`，不整体 `.use(gfm)`。
  - **表格防错列单层处理**：仅当 `tables=true` 且 `tableSafety=true` 时，在 GFM `tables` 之后以 `addRule` 注册高优先级 `w2mTableCell`/`w2mTableRow`/`w2mTable` 替代原生单元格规则（不在原生转义之上叠加）：单元格内部块级换行折叠为 `<br>`（避免打断表格行），仅对奇数未转义反斜杠前缀的 `|` 补 `\`（已 `\|` 不重复转义），代码块/`<pre>` 内的 `|` 不受影响。
  - **折叠恢复防重复**：Step 3③ 恢复隐藏长正文须同时去掉 `hidden` 并覆盖内联 `style="display:none"`（否则 Readability 仍判不可见）；恢复前若候选隐藏容器的规范化文本签名已存在于 `workDoc` 可见容器集合中，则**不恢复**并留给 Step 5② 隐藏删除，同时 Step 5② 对相邻兄弟 `<p>`/`<pre>`（规范化文本 ≥20 字）去重（防响应式 `.mobile` 副本被恢复成双份正文）。
  - **Markdown 渲染与沙箱禁脚本细节**：右栏渲染预览与导出单 HTML 使用 `markdown-it({ html: true, linkify: true })` + 消毒前预删非 checkbox `<input>` + DOMPurify（配置 `USE_PROFILES: { html: true }`、禁用 `style/form/button/iframe` 等标签，hook 只强制 `<input>` 为 `type="checkbox"` 且 `disabled` 不在 hook 内 `removeChild`，自研 core rule 渲染 `- [x]` 任务列表，保证单元格 `<br>` 与回退 HTML 表格可用且不执行脚本）；右栏渲染预览与左栏一样使用独立 `<iframe sandbox="">`（无 `allow-scripts`、无 `allow-same-origin`）承载消毒后 HTML + 内联样式 `srcdoc`，主页面全局禁用 `dangerouslySetInnerHTML`；离屏计算样式 iframe 仅通过 `srcdoc` 挂载一次且 `sandbox="allow-same-origin"`（严禁 `allow-scripts`），Step 2–7 DOM 修改全部在该已挂载文档原地执行，严禁中途重设 `srcdoc`；左栏沙箱矩阵按 `tech-arch.md` 第 7.1 节执行（需读 DOM 的标记/点选用 `sandbox="allow-same-origin"` 且永不带 `allow-scripts`，无需读 DOM 用 `sandbox=""`），任何状态严禁 `allow-scripts` 与 `allow-same-origin` 并存，沙箱策略切换销毁重建 `<iframe>`。
  - **空基准防 Readability 污染**：`baseUrl` 为空时同样禁止裸相对 `href`/`src` 进入 Readability（它内部用 `doc.baseURI` 解析，会把相对地址改成 `127.0.0.1` 前端地址）——交 Readability 前必须移除不可解析为绝对 `http(s)`/`mailto:` 的 `<a href>`（后续剥为纯文本），相对 `img[src]` 暂存 `data-w2m-raw-src` 并移除 `src`（在进入 Step 5 几何快照读取前立即恢复原 `src` 属性字符串）；读取链接/图片地址统一用 `getAttribute('href'/'src')`，严禁用 IDL `.href`/`.src`。
  - **主标题唯一恢复**：交 Readability 前先记录原首个 `<h1>` 文本 `sourceH1Text`；恢复时优先匹配文本等于 `sourceH1Text`（次选 `article.title`）的已有标题节点原地改名为 `<h1>`，只有完全匹配不到且结果中不存在 `<h1>` 时才补一个（补文本优先 `sourceH1Text`），严禁因 `<title>` 含站点后缀而在文首补插第二个标题。
  - **Tab 激活快照与仅自身根豁免**：Tab 的 `label`、`aria-selected` 激活状态与分组必须在 Step 2 删按钮前快照（以面板 `uid` 索引存 `tabMeta`），Step 5① 只读快照选当前激活面板（不能查已删除的 `role=tab`）；Step 5② 隐藏删除豁免仅限带 `data-w2m-restored`/`data-w2m-keep-panel` 标记的**根容器自身**（用 `hasAttribute` 判定，**禁止 `closest` 祖先子树豁免**），恢复块或保留面板内部的隐藏广告与隐藏副本照常删除；默认保留的激活面板根节点也要打 `data-w2m-keep-panel`。
  - **复杂表格 HTML 保留**：含 `<pre>`、嵌套表格或 `colspan`/`rowspan` 合并单元格的表格在 `tables=true` 时由 `w2mComplexTableHtml` 保留语义 HTML `<table>`（不进 `w2mCell` 换行折叠，防代码围栏被压坏）；`tables=false` 时不注册任何表格输出规则（不输出 GFM 管道也不输出 HTML `<table>`）。
  - **左栏预览链接结构层防自导航**：左栏预览专用 `srcdoc` 构造时必须移除所有 `<a>` 的 `href`/`target`/`ping`/`download`（原地址仅存 `data-preview-href` 与 `title` 供查看），并剥离 `<script>`、`on*` 与 `meta[http-equiv]`；**严禁声称在 `sandbox=""` 下靠父页面拦截内部 `<a>` 点击**（`contentDocument` 为 `null` 挂不上监听）。
  - **样式与几何读取统一走 `StyleProbe`**：流水线内禁止直接散布调用 `getComputedStyle`/`getBoundingClientRect`，统一经 `deps.styleProbe.captureBatch` 先批量读快照再写；测试几何规则时在 jsdom 中注入预置快照表，禁止拿 jsdom 默认 `0×0` 矩形做几何断言。
  - **测试基准勘误口径（已经 `M1-3-r2` 用户确认生效）**：冻结 PRD 用例 7 `<a href="./doc">` 预期按标准 `new URL` 取 `https://target-site.com/post/doc`；用例 1 `raw-full` 允许保留未被特征去噪清除的可见普通静态链接文本（但仍不得含隐藏副本/悬浮弹窗），`smart` 与 `denoised-full` 严格断言导航/侧栏/页脚/悬浮/弹窗不出现。
- **运行时资源本地托管**：前端 JS/CSS/字体/图标/代码高亮资源全部本地打包，**禁止使用外部公共 CDN**。

## 4. 安全与数据边界约束

- URL 抓取与图片下载默认拦截环回、私网、CGNAT 与链路本地地址；仅当用户单次请求显式开启“允许抓取内网/本机地址”时才放行私网/环回/CGNAT（**链路本地 `169.254.0.0/16`、`fe80::/10`（含云元数据地址）、未指定地址 `0.0.0.0`/`::` 与组播地址即使开启内网开关也恒拒**，IPv4-mapped IPv6 先解包再判）。任何情况下均强制协议白名单（`http/https`）、超时、大小与重定向上限（≤5 跳且逐跳校验、`allowPrivate` 全链一致）、禁用环境代理（`trust_env=False`），并在 `httpcore` `network_backend.connect_tcp` 层把实际 TCP 连接固定到本次已验证 IP（保留原 `Host` 与 TLS SNI，`httpx`/`httpcore` 升级须重跑固定 IP/SNI 回归）；每次 URL 抓取或图片下载批次使用独立 `httpx.AsyncClient` 用后即关，防止 keep-alive 连接池跨 `allowPrivate` 策略复用串线；图片命中临时缓存复用前仍须先做当次 SSRF 策略校验。
- 左栏原网页预览必须在禁脚本的沙箱 iframe 中渲染，**任何状态下严禁同时设置 `allow-scripts` 与 `allow-same-origin`**；开启“点选模式”（点选正文或点选排除）时 iframe 仅可使用 `sandbox="allow-same-origin"`（无 `allow-scripts`）并附加 CSP `script-src 'none'`，交互事件与高亮层只由父页面可信代码注入；非点选且无需父页面读 DOM 的隔离预览可用 `sandbox=""`（此时 `iframe.contentDocument` 实测为 `null` 而非抛错，代码必须判空，不得据此读取/标记内部节点；完整原网页叠加去噪标记场景按步骤 3 沙箱策略细化口径执行，已随 `M1-3-r2` 验收确认（见 `docs/plan/project-progress.md` 用户确认记录确认项 3））；右栏渲染预览与导出单 HTML 必须经过消毒，导出单 HTML 不含 `<script>` 与 `on*` 事件属性。
- ZIP/MHTML 解析必须防路径穿越（Zip Slip）、符号链接逃逸与解压炸弹；后端不按用户传入的任意文件路径读取磁盘文件。
- 图片本地下载必须复用与页面抓取一致的 SSRF 校验（协议白名单、固定已验证 IP、重定向逐跳校验、禁环境代理、内网开关单次请求授权）；落盘文件名由系统按魔数识别的真实格式生成，不使用远端 URL 文件名拼路径；含脚本的 SVG 须消毒或拒绝；只有成功落盘的图片才允许在 Markdown 中写为 `images/...` 本地引用。
- 网页正文、上传文件与转换结果不做服务端持久化；`localStorage` 仅存界面与转换参数偏好，不存网页正文；日志不记录网页正文或 URL 中敏感 query 值。
- 后端本地开发默认绑定 `127.0.0.1`；固定约定端口不可用时禁止自动递增换端口或擅自 kill 非本服务进程。

## 5. Windows 开发环境注意事项（来自全局经验库）

- Windows 下停止 `uvicorn --reload` 时须核查实际监听端口 PID 及 `spawn_main` 子进程，避免父进程退出后残留子进程占用端口。
- 后端代码修改后须以实际行为/启动日志确认重载已生效，不盲目依赖 StatReload 热重载。
