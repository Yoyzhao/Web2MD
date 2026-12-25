# Bug 原始记录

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
