# ADR-006 SPA 空壳本机浏览器渲染回退抓取

- **编号**：ADR-006
- **标题**：SPA 空壳 URL 回退调用本机已安装 Chrome（CDP 零新依赖）而非引入 Playwright 或纯静态空壳兜底
- **状态**：提议
- **日期**：2026-12-26
- **生效依据 / 验收状态**：用户在 `/goal` 持续目标中明确补充「如发现问题，请修复，直至所有典型链接的转化没有问题，即网页看到的主要内容与转化后的markdown内容要一致，格式层级也尽量一致」，并点名含钉钉开放平台 API 与 ModelScope 快速开始两个纯 CSR SPA URL，构成对「纯 SPA URL 也须转出与页面可见正文一致结果」的需求授权（登记 `CHG-20261226-01`）。本 ADR 的 L3 架构/ADR 状态确认随步骤 7 修订候选 `M1-7-r3` 一并提请用户验收，L3 通过前状态保持 `提议`；历史 `M1-1-2-r7`（PRD v0.7）、`M1-3-r2`/`M1-3-r3`（架构 v1.1/v1.2）与 `M1-5D-r2` 已验收结论及快照均保留原字节。
- **关联**：CHG [CHG-20261226-01](../功能变更.md)；任务 `T-043`（[STEP-7.md](../../plan/tasks/M1/STEP-7.md#t-043)）与关联 `T-025`；[ADR-001](ADR-001-前后端技术栈与本地资源打包选型.md)、[ADR-003](ADR-003-本地交付运行形态与端口约定.md)、[ADR-004](ADR-004-安全出站抓取固定IP连接与内容沙箱防线.md)；[tech-arch.md](../tech-arch.md)、[api-contract.md](../api-contract.md) 5.3、[prd.md](../../prd/prd.md) `P0-1`

## 背景

1. 此前已确认「静态抓取为主」与「P0 不内置 Playwright/Chromium 重型依赖」，其动机是避免捆绑百余 MB 浏览器内核、破坏 Python 轻量后端与部署简单性。该约束在 ADR-001/ADR-003 中落实为后端仅做静态抓取与文件解析。
2. 纯 CSR 站点（如钉钉开发文档、ModelScope 文档）静态 HTTP 只返回 `<div id="root">` + 多个 `<script>` 空壳，正文与代码由浏览器端 JS 渲染。上一轮实测在 URL 输入时只能给出 `LIKELY_SPA_SHELL` 警告并要求用户手动 Ctrl+S 另存 MHTML，虽然 MHTML 文件导入可转出正文，但**未满足**用户补充明确的「网页看到的主要内容与转化后的 markdown 内容要一致，格式层级也尽量一致」。
3. Monaco 代码编辑器采用视口虚拟化：只滚动未触发或仅另存 DOM 快照时，长代码模型中未进入视口的行不在 DOM 里（实测钉钉一段 29 行模型在 MHTML 快照 `.view-line` 中只有 21 行）。若只解析 MHTML 快照 DOM，就无法把用户向下滚动阅读时会看到的完整代码行转全。
4. 本机为 Windows + Chrome 环境，PATH 中 Node 为 `v24.24.0`（内置全局 `WebSocket` 与 `fetch`，Node ≥22 均原生支持 WebSocket）。无需安装 Playwright、也无需新增 Python 包即可通过 Chrome DevTools Protocol（CDP）驱动本机 Chrome 渲染页面。

## 决策

1. **静态优先、空壳回退**：`POST /api/v1/fetch` 仍先走 `pinned_http.safe_get_stream`（协议/userinfo 预检、DNS 全量解析 fail-closed、固定已验证 IP 连接保留 SNI/Host、手动逐跳 SSRF 重定向、10MB 流式上限、禁用环境代理）。仅当返回 HTML 命中 `is_likely_spa_shell` 三要素（去 script/style 可见文本 <80 字、无 `img/table`、`script` ≥5）时，才尝试浏览器渲染回退。非空壳页面行为完全不变。
2. **零新依赖驱动本机 Chrome**：Python 服务 `server/app/services/browser_render_service.py` 通过 `asyncio.create_subprocess_exec` 启动本机 `node` 运行 `server/scripts/chrome_cdp_render.mjs`（仅使用 Node 内置 `child_process/fs/dns/net/path` 与全局 `WebSocket`）。脚本以 `--headless=new`、独立临时 `--user-data-dir`、`--disable-extensions`、`--no-proxy-server`、`--no-first-run` 启动本机已安装 Chrome（Windows 标准安装路径 / `PATH` / 环境变量 `CHROME_PATH` 探测），用 `--remote-debugging-port=0` 从 stderr 读取 DevTools 地址，经 `Target.createBrowserContext({ disposeOnDetach: true })` 建立一次性无痕上下文并附加页面会话。
3. **渲染采集口径（对应「页面可见内容一致」）**：
   - 通用正文文本稳定判定：每 250ms 轮询 `document.readyState !== 'loading'` 与正文去空白字符数，连续稳定约 750ms 且达到最低可见字数门槛即继续，最长有界等待（不无限等广告/统计脚本）；
   - 有界懒加载滚动：按视口步长滚动到底部再回顶部（限定步数上限与每步短间隔），触发懒加载图片/区块进入 DOM；
   - Monaco 完整模型物化：从页面 `window.monaco.editor.getModels()` 按 `.monaco-editor` 的 `data-uri` 精确匹配模型，在克隆的序列化 DOM 中将顶层编辑器原地替换为 `<pre><code data-code-lang="...">`（文本节点赋值自动 HTML 转义），使被虚拟化隐藏的模型行完整进入输入 HTML；无模型匹配时保留渲染后 `.view-line` DOM 交由前端 Step 3 既有规范化处理；
   - 返回前校验输出 UTF-8 字节数 ≤10MB、最终 URL 为合法无 userinfo 的 `http(s)` URL、可见非空白正文字数达到有效门槛且不再命中 SPA 空壳三要素。通过后构造 `FetchResponse`：`html` 为渲染后 DOM，`charset="utf-8"`，`sourceType="url"`，`finalUrl`/`baseUrl` 为浏览器最终落地地址，`title` 取渲染后 `<title>`，`warnings` 按最终跳转情况保留 `REDIRECTED`（不附 `LIKELY_SPA_SHELL` 与静态编码转换警告）。
4. **安全防线不降级**：
   - 初始 URL 与静态 HTTP 重定向链已先经 `pinned_http` 固定 IP SSRF 校验；浏览器导航目标优先取已通过校验的 `finalUrl`。
   - 浏览器内开启 CDP `Fetch.enable`（Request 阶段拦截）：所有 `http(s)` 请求（含 Document 重定向、脚本内跳转与子资源）在放行前按主机名缓存做 DNS 解析并用 Node 原生 `net.BlockList` 执行与后端 `ip_policy.is_ip_allowed` 等价的策略（链路本地 `169.254.0.0/16`/`fe80::/10`、未指定 `0.0.0.0`/`::`、组播/广播**恒拒**；环回/私网/CGNAT/ULA 仅在 `allowPrivate=true` 时放行；其余须全局单播），解析超时或违规一律 `Fetch.failRequest`；非 `http(s)`/`data:`/`blob:` 网络请求一律拒绝（防 `file:` 本地文件读取）。所有拦截请求并发处理、单主机解析结果会话内缓存，避免阻塞正常 CDN 子资源。
   - 开启 `--no-proxy-server` 禁止系统代理绕过目标 IP 约束；不在浏览器上下文中注入用户 Cookie/凭证；URL（含 query）只经 stdin JSON 传给 Node 子进程而不放命令行 argv；日志仅记录 `redact_url`（去 query/userinfo）。
   - 后端进程内对浏览器渲染使用惰性按事件循环绑定的 `asyncio.Semaphore(2)` 限制并发实例数。
   - 超时预算与取消清理：静态 + 浏览器渲染合计不超过契约 `15s` 总预算（浏览器回退预算 = `min(12.5s, 15s - 静态已耗时 - 0.5s)`，剩余预算 <4s 直接跳过回退）。Python 与 Node 双层兜底：Node 超时或退出信号时杀 Chrome 进程树；Python 在超时、异常或 `asyncio.CancelledError`（含客户端断开取消）时用 shielded 系统进程树终止命令（Windows `taskkill /PID ... /T /F`、POSIX 进程组 SIGKILL）确保 Chrome 不留孤儿进程，并重试删除临时 profile 目录。取消异常清理后原样抛出。
5. **优雅降级与可控开关**：环境变量 `W2M_BROWSER_RENDER_FALLBACK=0`（或 `false/off/no`）可关闭回退；本机未安装 Chrome/Node、渲染超时、结果超限或回退后仍是空壳时，返回原静态 HTML + `LIKELY_SPA_SHELL` 警告，前端保留「改用网页文件导入」按钮（`Bug-015` 成果继续保留）与 MHTML 文件导入链路。前端 Turndown 与 Step 0～8 流水线位置、API 请求/响应字段、错误码和 9 码 `WarningItem` 枚举完全不变。
6. **不采用的替代方案**：
   - 引入 Playwright（Python 或 Node 包）并下载捆绑 Chromium：引入新依赖与下载内核，违背轻量部署约束，且仍有 Monaco 虚拟化问题需自行处理；
   - 仅用 `text/markdown` `<link rel="alternate">` 替代渲染：ModelScope 虽声明了该地址，但钉钉未声明、覆盖不全，且 `text/markdown` 绕过前端 HTML→Markdown 流水线（违反 Turndown 前端执行硬约束与统一流水线契约），还会产生非 HTML 输入绕过点；
   - 仅跟随页面 `<script>` 内嵌的初始 state JSON 解析：站点私有格式、脆弱且不通用，无法还原所见 DOM 层级。

## 适用范围

- M1 后端 API-2 URL 抓取回退路径与 `T-043` 典型真实链接（含纯 CSR SPA）浏览器实测联调。
- 不改动前端 Step 0～8 流水线顺序、Turndown 前端执行、左栏沙箱禁脚本矩阵、MHTML/ZIP/HTML 文件导入（`P0-2`）与 `POST /api/v1/fetch` 输入输出 Schema。

## 正面后果与代价

- **正面**：钉钉、ModelScope 等纯 SPA 链接直接粘贴 URL 即可转出与用户在浏览器中看到的正文、代码（含完整 Monaco 模型行）与标题层级一致的 Markdown；零 Python/npm 新增依赖、不捆绑浏览器内核；回退失败自动退回既有 `LIKELY_SPA_SHELL` + 文件导入兜底。
- **代价与风险**：本机需已安装 Chrome 与 Node（本机开发环境已具备；不可用时自动退回原静态行为）；首次冷启动 Chrome 单次渲染比纯静态多约 5～10s 开销（受 15s 总预算约束，普通静态页面零额外开销）；无头新环境无用户登录态，需要登录鉴权的页面仍应使用文件导入（Cookie 自动携带仍为非目标）。

## 验证与重评触发

- **验证**：后端新增单测（回退触发条件、预算裁剪、渲染异常/超限/仍为空壳回退、取消时进程树与临时目录清理、IP 拦截 BlockList 规则）与受控本地 CSR 真实 Chrome 集成测试（本地服务器动态 JS 注入正文与代码，验证 API-2 返回非空壳渲染结果、无 `LIKELY_SPA_SHELL`、无残留 Chrome 进程与临时目录）；7 个 URL 直抓 + 2 个 MHTML 共 9 场景在 `18080`/`5180` 双入口真实 UI E2E 全通过，核对标注召回 100%、Monaco 完整模型代码行对、标题层级与先后顺序一致性；T-043 8/8 与契约 79/79 回归全绿；测试后系统无残留测试 Chrome 进程。
- **重评触发条件**：若本机浏览器渲染回退频繁超时（>30% 公网 SPA 请求超时）、安全审查发现新的代理/DNS 绕过路径，或后续需要用户登录态与批量队列抓取，应重评是否迁移至隔离渲染服务或独立浏览器池（届时按 CHG 重新评估资源限额与 ADR-003 端口/部署边界）。

## 2026-12-26 实施验证摘要与已知安全边界（随 `M1-7-r3` 提交 L3，状态仍为 `提议`）

- **实测验证（全部通过）**：后端 `ruff`/`mypy` strict/`pytest` **217/217**（新增 `test_browser_render_fallback.py` 16 用例，含真实本地 CSR Chrome 渲染集成与挂起页超时杀进程树/清理临时目录测试，`server/tests/conftest.py` 默认关闭回退保证纯静态测试确定性）；前端 `tsc`/`eslint`/`build` exit 0、Vitest **214/214**；典型链接（7 URL 直抓全内容 + 2 MHTML）在 `18080`（标准 `python -m app`）与 `5180` 双入口 **18/18** 通过；T-043 隔离回归 **8/8**、契约回归 **79/79**。仅粘贴 URL 直抓钉钉 API-2 约 **6.5s**（3 个 `<pre>` 含完整 11/29/14 行模型代码）与 ModelScope 约 **7.8s**（15 个 `<pre>`），零 `LIKELY_SPA_SHELL` 误报。报告见 `docs/test/evidence/M1/M1-7-r3/typical-real-sites-final.json`。
- **环境运行事实**：本机 Windows 非交互环境实测复现 T-039 已记录的 uvicorn `--reload` 子进程热替换挂起问题（worker 进程创建时间不变、代码陈旧），故在线 `18080` 恢复使用项目标准入口 `python -m app`（无 `--reload` 单进程），运行最终代码与最新 `web/dist`。
- **已知残余边界（诚实记录）**：Node CDP 对请求主机先 DNS 解析并用 `net.BlockList` 放行后，Chrome 浏览器内核建连时会做自身 DNS 查询，理论上存在 TOCTOU/DNS 快速切换残余窗口（缓解措施：初始静态链路由 `pinned_http` 固定 IP 已验证；浏览器内默认拒绝内网/环回与恒拒链路本地/云元数据地址；禁用代理直连；如需彻底消除二次解析窗口须改由受控出站 HTTP 代理做连接层 IP 钉扎——列为后续评估项，不夸大当前拦截强度）。无头一次性浏览器不携带用户 Cookie/登录态，需要登录或复杂人机验证的 SPA 仍应使用另存 MHTML 文件导入兜底（回退失败自动给出一键文件导入按钮）。
