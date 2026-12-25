# 开发环境信息 — Web2MD

- 版本：`v1.10`（2026-12-26 步骤 7 修订候选 `M1-7-r3` 提交 `待验收 + 待结论` 待用户 L3 复验：步骤 1-2～6 历史已通过结论保留，首提 `M1-7-r1` 历史通过保留（已随 `b3f31fb` 推送）；未获 L3 的 `M1-7-r2` 因用户 `/goal` 补充目标口径失效（快照保留）；本轮按 `CHG-20261226-01` 新增 SPA 空壳本机 Chrome CDP 渲染回退并修复 `Bug-007`～`Bug-022`，前端 Vitest **214/214（31 文件）**、后端 pytest **217/217**、典型链接（7 URL 直抓全内容 + 2 MHTML）双入口 **18/18**、T-043 隔离回归 **8/8** 与契约 **79/79** 全部通过；`web/dist` 已重建，在线后端恢复为标准入口 `python -m app`（非 `--reload` 单进程）同源托管；技术栈精确版本、接口字段/9 码警告枚举与端口 5180/18080 不变；PRD v0.8 / 架构 v1.3 / ADR-006 候选修订统一随 `M1-7-r3` 提请 L3；未执行 Git `commit`/`push`）
- 日期：2026-12-26
- 需求与规则来源：[PRD v0.7（已定稿冻结）](../../prd/prd.md)、[项目规则](../../rules/project-rules.md)、工作区规则 `.trae/rules/prj.md`
- 关联架构与契约：[技术架构](../../tech/tech-arch.md)、[API 契约与数据字典](../../tech/api-contract.md)、[技术选型调研与依赖验证记录](../../tech/research/tech-stack-selection.md)、[Vite 8 工具链升级调研与依赖验证记录](../../tech/research/vite8-toolchain-upgrade-research.md)
- 适用范围：M1（v1.0）本机开发环境日常编码、调试、联调、任务验收与常规测试；不描述常驻 QA/生产环境（本项目为本地/内网个人工具，无常驻独立测试或生产集群）
- 文档生命周期状态：活跃
- 生效依据：技术栈、端口与开发环境基线已于 2026-12-24 随 [M1-3-r2](../../plan/project-progress.md#m1-3-r2) 经用户明确验收通过正式生效；本次前端 Vite 8 版本修订经用户 2026-12-25 明确选择采纳并先行在工作区与开发进程实施验证，阶段 3 基线修订随 [M1-3-r3](../../plan/project-progress.md#m1-3-r3) 提交验收并已于 2026-12-25 17:38（UTC+8） 经用户明确原话「验收通过 M1-3-r3」L3 验收通过（**当前 `已完成 + 已通过`**，正式作为生效架构基线；本文件同时如实记录当前工作区与运行进程实际版本事实）
- 阶段与验收状态：统一引用 [project-progress.md](../../plan/project-progress.md)，本文件不另建验收状态字段

> 约束：只写非敏感信息；真实密码、密钥、Token、含凭证连接串通过环境变量、未跟踪本地配置或受控渠道注入，绝不写入本文件、源码或 Git。

## 1. 技术栈说明

| 维度 | 内容 | 备注 |
|------|------|------|
| 项目形态 | 分离式（前端 TypeScript SPA + Python API） | 开发期 `5180` 前端与 `18080` 后端分离并代理 `/api`；本地运行交付由 FastAPI 同源托管 `web/dist`，对应 `22-stage-gates.md` 分离式 `5C/5D -> 6 -> 7` 链路 |
| 桌面端集成 | 无 | 纯浏览器 Web 应用，不做 Electron/Tauri |
| 前端/全栈框架 | React `19.3.1` + Vite `8.4.6`（Rolldown `1.6.0` / OXC minify，`M1-3-r3` 已生效）+ TypeScript `5.9.3` | 单页工作台（无多级路由，不引入前端路由库）；状态用 React 内置 `useReducer` + Context + 纯 TS 控制器；`engines.node >=22.22.2` |
| 后端实现 | FastAPI `0.168.4` + Uvicorn `0.58.0`（`watchfiles` 重载） | 仅做 URL 安全抓取、文件解包与编码归一化、图片安全下载与受控临时资源提供、静态产物托管；Turndown 转换在前端执行 |
| UI 方案 | Radix UI Primitives + Tailwind CSS `4.3.5`（`@tailwindcss/vite`）+ `lucide-react` `1.96.0`（`M1-3-r3` 已生效）+ CodeMirror 6（懒加载） | 无头组件自组样式，贴合 PRD 6.2 现代开发者工具浅色基调；图标、字体与样式全部本地打包，禁外部 CDN；设计 token 已在步骤 5A 原型 `styles.css` 中固化并随 `M1-5A-r3` 验收通过，5B 细化后供 5C 映射 |
| 数据库类型 | 无持久化数据库（浏览器会话内存 + `localStorage` 白名单偏好 + 服务端短时临时文件） | 用户确认本地/内网个人工具，无账号与历史持久化 |
| 数据访问 | 不适用（无 ORM/SQL 驱动）；服务端临时资源经内存登记表 `TempResourceRecord` 与受控目录文件 IO 读写 | 禁止按客户端传入路径读盘；`localStorage` 仅存白名单参数/界面偏好 |
| 测试方案 | 前端 Vitest `5.1.2` + jsdom `31.3.0`（仅测试环境）+ `tsc` + ESLint `10.17.0`；后端 Pytest `9.2.0` + pytest-asyncio `1.5.0` + `httpx` ASGI 传输 + Ruff `0.17.8` + mypy `2.5.0`；真实浏览器用 Chrome DevTools MCP | 不使用已弃用的 Starlette `TestClient` 做 httpx 兼容测试；`jsdom` 严禁打进浏览器生产包；P0 不引入 Playwright/Selenium 无头浏览器 |
| 部署形态 | 本地/内网源码脚本运行（目标：`pnpm build` 后由 FastAPI 单端口同源托管 `web/dist` 与 `/api/v1`；SPA 同源托管代码归 `T-038` 落地，当前开发态为 `5180` 前端 + `18080` API 分离运行） | P0 不使用 Docker；步骤 9 按“仅本地交付”规则核对适用性并登记实际交付方式与验证证据 |

## 2. 版本信息

| 组件 | 版本 | 说明 |
|------|------|------|
| Node.js | `v24.24.0`（路径 `D:\nvm\v24.24.0\node.exe`） | 满足全部前端依赖 `engines`（Vite 8 要求 `^20.19.0 \|\| >=22.12.0`，本项目收紧为 `>=22.22.2`）且具备 `zlib.createZstdDecompress`。**多版本注意**：本机默认非交互 Shell `PATH` 首位是 `D:\.nodejs\node.exe`（`v22.14.0`，缺 `createZstdDecompress`），运行前端构建/测试脚本务必显式用 Node 24（见第 4、11 节） |
| 包管理器 | 前端 `pnpm 12.23.0`（推荐用 Node 24 经 corepack 调用，离线可用）；后端 `uv 0.13.5`（`uvx` 同版本可用） | `D:\.nodejs\pnpm.exe` 是 546KB 独立二进制，内部固定用同目录 `v22.14.0` node 并把 `D:\.nodejs` 注入子进程 PATH（实测 `pnpm --dir web exec node -v` 即使外层 PATH 前置 Node 24 仍返回 `v22.14.0`）。`npm 11.19.1` 仅用于 `npm view` 元数据核实，不作为项目依赖安装器 |
| Python | `3.13.12`（CPython 64 位） | 路径 `C:\Program Files\Python313\python.exe`；后端 `requires-python = ">=3.13,<3.14"` |
| 其他运行时/构建工具 | Vite `8.4.6`（Rolldown `1.6.0`）、`@vitejs/plugin-react` `6.4.0`、TypeScript `5.9.3`、Vitest `5.1.2`、Ruff `0.17.8`、mypy `2.5.0`、pytest `9.2.0` | Ruff/mypy/pytest 为后端 dev 依赖组；`pip-audit==2.10.1` 通过 `uvx` 隔离运行 |
| 前端/全栈框架 | `react@19.3.1`、`react-dom@19.3.1` | MIT；配套 `tailwindcss@4.3.5`、Radix Primitives、Turndown `7.2.5` + `turndown-plugin-gfm@1.0.2`（精确清单见 2.1/2.2 与选型调研文档） |
| 后端框架 | `fastapi==0.168.4`（解析 `starlette==1.11.2`、`pydantic==2.14.4`），`uvicorn==0.58.0` | 不加 `[standard]` extra，避免预装重型可选栈；`httpx==0.29.0`、`httpcore==1.0.9` 固定版本并在升级时重跑固定 IP/SNI 回归 |
| 数据库 | `-` | 不引入数据库 |
| Redis/缓存 | `-` | 不引入 Redis；仅用进程内字典与受控临时目录 TTL（`time.monotonic` 单调时钟，默认 30 分钟） |

### 2.1 当前依赖基线与证据入口

> 本节只呈现当前关键基线，不维护依赖变更历史，也不重复全部传递依赖。完整传递依赖图的唯一权威是锁文件。截至 2026-12-25，工作区前端 `web/package.json`、`web/pnpm-workspace.yaml` 与 `web/pnpm-lock.yaml` 均已生成并安装于 `web/node_modules`；`web/pnpm-lock.yaml` 已于 2026-12-25 13:27 按用户采纳的 Vite 8 升级组合重生成（`minimumReleaseAge: 1440` 零豁免、`--frozen-lockfile` 复装与官方 registry `pnpm audit` 0 漏洞、全量构建/类型/lint/单测通过，`T-007` 重验通过；阶段 3 基线修订随 `M1-3-r3` 提交 `待验收 + 待结论`）。后端 `server/pyproject.toml` 与 `server/uv.lock`（`T-022` 创建）保持原精确版本零改动。步骤 3 曾在系统临时目录用相同精确版本完成锁文件预解析验证（当时临时 lock 文件现已不存在，当前唯一有效锁文件为仓库内两份锁文件）。

| 项目/包 | 当前关键版本 | 权威清单或锁文件 | 最近依赖变更证据 |
|---------|-------------|-----------------|------------------|
| 前端应用（`web/`） | Node `24.24.0`（`engines.node >=22.22.2`）、pnpm `12.23.0`、React `19.3.1`、Vite `8.4.6`、plugin-react `6.4.0`、TS `5.9.3`、Tailwind `4.3.5`、Turndown `7.2.5`、Readability `0.6.0` | `web/package.json`、`web/pnpm-workspace.yaml` 与 `web/pnpm-lock.yaml` 已生成（`minimumReleaseAge: 1440`、零 `minimumReleaseAgeExclude`、`allowBuilds` 仅 `esbuild: true`——Vite 8 optional peer `esbuild@0.28.2` 仍在锁图故该白名单仍需保留，`pnpm audit` 官方源 0 已知漏洞、`--frozen-lockfile` 复装通过；Vite 8 版本随 `M1-3-r3` 待 L3 验收生效） | [vite8-toolchain-upgrade-research.md](../../tech/research/vite8-toolchain-upgrade-research.md)；[t007-r3-verification.json](../../test/evidence/M1/M1-3-r3/t007-r3-verification.json)；[ADR-005](../../tech/arch/ADR-005-前端构建工具链升级至Vite8与Rolldown.md)；历史选型：[tech-stack-selection.md](../../tech/research/tech-stack-selection.md) |
| 后端应用（`server/`） | Python `3.13.12`、uv `0.13.5`、FastAPI `0.168.4`、Uvicorn `0.58.0`、httpx `0.29.0`、pydantic-settings `2.16.4` | 已生成并生效 `server/pyproject.toml` 与 `server/uv.lock`（`T-022` 创建，8 生产 + 4 开发精确 `==` 依赖，不含 spike 专用 `cryptography` 与 `[standard]` extra，`uv sync --frozen` 及生产/全量 `pip-audit` 0 已知漏洞通过；验证报告 `docs/test/evidence/M1/M1-5D-r1/t022-verification.json`）。步骤 3 隔离 `uv.lock` 原临时路径 `$env:TEMP\w2m-final-lockcheck\uv.lock` 已不存在，当前以仓库内 `server/uv.lock` 为准 | [tech-stack-selection.md](../../tech/research/tech-stack-selection.md)；[ADR-001](../../tech/arch/ADR-001-前后端技术栈与本地资源打包选型.md) |

### 2.2 关键直接依赖精确版本（5C/5D 初始化清单须逐项一致）

| 侧别 | 依赖分组 | 精确版本清单 |
|------|----------|--------------|
| 前端 `dependencies` | 框架 | `react@19.3.1`、`react-dom@19.3.1`（运行时共 **22 项** `dependencies`） |
| 前端 `dependencies` | UI 与图标 | `lucide-react@1.96.0`、`@radix-ui/react-checkbox@1.4.6`、`@radix-ui/react-dialog@1.3.6`、`@radix-ui/react-popover@1.4.1`、`@radix-ui/react-radio-group@1.5.6`、`@radix-ui/react-select@2.5.1`、`@radix-ui/react-tooltip@1.5.1` |
| 前端 `dependencies` | 转换、解析、渲染与导出 | `turndown@7.2.5`、`turndown-plugin-gfm@1.0.2`、`@mozilla/readability@0.6.0`、`markdown-it@15.2.1`、`dompurify@3.5.2`、`yaml@2.9.1`、`fflate@0.8.4`、`zod@4.6.7` |
| 前端 `dependencies` | 编辑器内核（按需动态 `import()` 分包） | `@codemirror/commands@6.11.2`、`@codemirror/lang-html@6.4.12`、`@codemirror/lang-markdown@6.5.3`、`@codemirror/state@6.7.6`、`@codemirror/view@6.44.4`（不装 `codemirror` meta `basicSetup` 与暗色主题包） |
| 前端 `devDependencies` | 构建、样式编译与类型 | `tailwindcss@4.3.5`（纯编译期 CSS 框架归入开发依赖）、`vite@8.4.6`、`@vitejs/plugin-react@6.4.0`、`@tailwindcss/vite@4.3.5`、`typescript@5.9.3`、`@types/node@24.19.5`、`@types/react@19.3.4`、`@types/react-dom@19.3.0`、`@types/turndown@5.0.6`（加上检查与测试组共 **14 项** `devDependencies`） |
| 前端 `devDependencies` | 检查与测试 | `eslint@10.17.0`、`@eslint/js@10.0.1`、`typescript-eslint@8.77.0`、`vitest@5.1.2`、`jsdom@31.3.0`（仅测试用） |
| 前端自写类型声明 | `turndown-plugin-gfm` 无 npm `@types` 包 | 在 `web/src/types/turndown-plugin-gfm.d.ts` 声明模块导出 `gfm`、`tables`、`strikethrough`、`taskListItems`（类型为 `(service: TurndownService) => void`）；`dompurify` 与 `markdown-it` 自带类型，**禁止安装 `@types/dompurify`** |
| 评审整改验证证据持久位置 | 回归脚本、测试原始输出与验收快照 | 统一保存于工作区内 `docs/test/evidence/M1/M1-3-r2/`（`evidence/` 存可复跑脚本与日志，`snapshot/` 存交付文件快照与 `manifest.json`），不依赖 `%TEMP%`（已实测 `%TEMP%` 旧快照跨会话被清空） |
| 后端生产依赖 | `dependencies`（精确 `==`） | `fastapi==0.168.4`、`uvicorn==0.58.0`、`watchfiles==1.3.0`、`httpx==0.29.0`、`python-multipart==0.0.37`、`charset-normalizer==3.5.3`、`pydantic-settings==2.16.4`、`defusedxml==0.7.1` |
| 后端开发依赖 | `dependency-groups.dev`（精确 `==`） | `pytest==9.2.0`、`pytest-asyncio==1.5.0`（pytest 配置 `asyncio_mode = "strict"`、`asyncio_default_fixture_loop_scope = "function"`；strict 模式下异步 fixture 必须用 `@pytest_asyncio.fixture`，已实测 `-W error::DeprecationWarning` 零告警通过）、`ruff==0.17.8`（配置见 `tech-arch.md`：启用 `E/F/I/UP/B/ASYNC/S`，为 FastAPI `File`/`Depends` 等配置 `lint.flake8-bugbear.extend-immutable-calls`，测试目录配置 `"tests/**" = ["S101"]` 并从包工作目录 `server/` 运行）、`mypy==2.5.0`（配置 `strict = true`、`python_version = "3.13"`） |

> 工具链配置基线：TS 配置 `"strict": true`、`"esModuleInterop": true`、`"skipLibCheck": true`（项目源码全量严格检查）；`packageManager` 字段设为 `pnpm@12.23.0`；`engines.node` 为 `>=22.22.2`（`M1-3-r3` 收紧（已生效），确保具备 `createZstdDecompress`）；前端 `pnpm-workspace.yaml` 配置 `minimumReleaseAge: 1440` 与 `allowBuilds: { esbuild: true }`（pnpm 12 构建授权键名；Vite 8 自身 optional peer `esbuild@0.28.2` 仍在锁文件中，故保留 `esbuild` 白名单且未做任何豁免）。上述 4 项升级版本在 `M1-3-r3` 用户 L3 验收前属已实施验证的提交候选，与 `M1-3-r3` 验收状态分开理解。

## 当前运行版本基线

按 `00-global-rules.md`「环境运行版本」维护（不固写瞬态 PID，复用前重新查询端口与归属）。截至 2026-12-26 03:10（UTC+8）：步骤 1-2、3（`M1-3-r3` `v1.2`）、4、5A（`M1-5A-r3`）、5B（`M1-5B-r2`）、5C（`M1-5C-r2`）、5D（`M1-5D-r2`）、6（[M1-6-r2](../../plan/project-progress.md#m1-6-r2)）历史已通过结论与快照保留；步骤 7 首提 `M1-7-r1` 历史已通过保留；`M1-7-r2` 未获 L3 失效（不可变快照保留），当前提交修订候选 [M1-7-r3](../../plan/project-progress.md#m1-7-r3) 处于 **`待验收 + 待结论`**（`T-043`/`T-044` 均 `已完成`，累计任务池 **44/52**，含 `Bug-007`～`Bug-022` 与 `CHG-20261226-01` SPA 渲染回退）。当前前端 `127.0.0.1:5180`（Vite `8.4.6` dev + HMR）与后端 `127.0.0.1:18080`（**标准入口 `python -m app` 单进程实例**，运行最终 `server/app` 代码并同源托管最新 `web/dist`）**均在线健康运行**（`/api/v1/health` 返回 `status=ok`）。说明：本环境 Windows 下 `uvicorn --reload` 实测复现了 T-039 已记录的「watchfiles 报 Reloading 但子进程热替换挂起/旧 worker 长期残留」边界，故在线实例统一恢复为无 `--reload` 的标准入口；后续修改 `server/app` 代码须重启本服务标准实例加载。步骤 8～9 恢复 `待启动 + 未提交`，未获启动授权。

| 环境 / 服务 / 批次 | 实际应用版本与状态 | 仓库 / 来源分支 / Tag / Commit | 构建编号 / 制品标识或摘要 | 数据库 / Schema / 已应用迁移 | 生效配置版本 | 核实状态 / 时间 / 依据 |
|---|---|---|---|---|---|---|
| 开发 / 本地应用 / 全量 | 后端全部 5 个契约接口（`GET /health`、`POST /fetch`、`POST /files/parse`、`POST /images/download`、`GET /resources/{resourceId}`，`app` version `0.1.0`）与 `SpaStaticFiles` 同源托管最新 `web/dist` 运行正常；`18080` 当前运行实例为标准入口 **`python -m app`**（`server/.venv/Scripts/python.exe -m app`，无 `--reload`，已实测两个纯 SPA URL 直抓 API-2 分别约 **6.5s/7.8s** 返回 200 完整渲染 HTML 与 3/15 个 `<pre>`）。前端 `127.0.0.1:5180` **Vite `8.4.6` dev** 在线运行 | `main` 分支 / 无 Tag / `HEAD` 与 `origin/main` 均为 `b3f31fb0e7dc0d2c4af40ed550cf0355ecc6805d`（`M1-7-r1` 成果已提交推送；本轮代码、测试与文档改动在工作区未提交，未执行 Git `add`/`commit`/`push`） | `web/dist/` 已按 `M1-7-r3` 最终前端代码重建（含 `Bug-020`/`Bug-021`/`Bug-022` 修复），由后端 `SpaStaticFiles` 挂载托管并通过 `18080`/`5180` 双入口 E2E 18/18 实测；包清单与锁文件零改动、零新增依赖 | 不适用（无数据库） | `Settings` 7 个 `W2M_*` 键与 `.env.example` 不变；SPA 渲染回退可选开关 `W2M_BROWSER_RENDER_FALLBACK` 为服务直接读取的进程环境变量（默认开）；契约 `api-contract` v1.2（字段/错误码/9 码枚举不变，5.3 行为口径按 CHG-20261226-01 细化）；PRD `v0.8`、架构 `v1.3` 与 ADR-006 为待随 `M1-7-r3` L3 确认的候选修订 | 已验证 / 2026-12-26T03:10:00+08:00 / [typical-real-sites-final.json](../../test/evidence/M1/M1-7-r3/typical-real-sites-final.json) 与 `docs/test/evidence/M1/M1-7-r3/logs/`（L1/L2 通过；L3 复验待用户结论） |

**开发检出状态**（按工作区记录，2026-12-26 03:10 UTC+8）：工作区 `E:\Desktop\Workspace2\Web2MD` 为 Git 工作树，分支 `main`，无 Tag，`HEAD` 与 `origin/main` 均为 `b3f31fb0e7dc0d2c4af40ed550cf0355ecc6805d`（`M1-7-r1` 成果已提交推送；本轮全部修改与新文件留在工作区未提交，未执行 `git add`/`commit`/`push`）。阶段状态：步骤 1-2、3（`M1-3-r3`）、4、5A、5B、5C（`M1-5C-r2`）、5D（`M1-5D-r2`）、6（`M1-6-r2`）历史结论为 `已完成 + 已通过`；步骤 7 首提 `M1-7-r1` 历史 `已通过` 保留，`M1-7-r2` 未获 L3 失效（快照保留），当前修订候选 **`M1-7-r3` 为 `待验收 + 待结论`**（`T-043`/`T-044` 均 `已完成`，累计任务池 **44/52**）；步骤 8～9 为 `待启动 + 未提交`、`T-045`～`T-052` 共 8 个任务 `待开发`（未获启动授权）。当前前端 `5180`（Vite dev HMR）与后端 `18080`（标准 `python -m app` 单进程，同源托管最新 `web/dist`）均在线运行。长期证据回取以 `docs/test/evidence/M1/` 下持久快照（`submission-snapshot` 与 `accepted-snapshot`）及 `manifest.json` 为准。

## 3. 目录与入口

> 下列源码目录为步骤 3 确认的目标落点，备注列已按 2026-12-25 进度巡检实际磁盘文件核对并标注「已存在 / 待建（归属任务）」。`web/` 与 `server/` 已初始化并含 URL 切片源码（`T-007`～`T-021`、`T-022`～`T-025` 产物）；已验收原型位于 `docs/prototype/`（非生产代码）。任务状态以 `project-progress.md` 为准。

| 项目部分 | 路径 | 备注 |
|----------|------|------|
| 前端目录 | `web/` | 已初始化：包根 `package.json`、`pnpm-lock.yaml`、`pnpm-workspace.yaml`、`vite.config.ts`、`tsconfig.json`、`eslint.config.mjs` 与 `node_modules/` 均已存在；源码位于 `web/src/` |
| 后端目录 | `server/` | 已初始化：`pyproject.toml`、`uv.lock`、`.venv/` 均已存在；应用包 `server/app/`，标准启动入口 `server/app/__main__.py`（`python -m app`，解析 `W2M_*` 与 CLI 优先级后调 `uvicorn.run`），FastAPI 应用实例在 `server/app/main.py` 暴露 `app`（全部 5 个 `/api/v1` 接口、`SpaStaticFiles` 与 `lifespan`） |
| 页面/路由目录 | `web/src/views/`、`web/src/components/` | 单页工作台 `views/WorkbenchPage.tsx`（`T-032` 完整组装版，已随 5C `M1-5C-r1` 验收通过）。已存在组件子目录：`input/`（`UrlInputPanel`）、`feedback/`（`HealthBadge`、`AlertStack`）、`compare/`（`CodeEditor`、`LeftPanel`、`RightPanel`）；已存在 `toolbar/`、`picker/`、`export/` 及 `MetricsStrip`/`SplitPane`（5C 已交付） |
| 前端核心纯 TS 模块 | `web/src/core/` | 与 React 解耦。已存在：`pipeline/`（Step 0–8）、`turndown/`、`metadata/`、`images/`、`render/`、`samples/` 及根级 `engine.ts`、`domHost.ts`、`styleProbe.ts`、`constants.ts`。已存在 `export/`（`.md`/单 HTML/ZIP/目录直写/存活终检，`T-027` 已交付）；原规划提及的 `quality/` 未单建目录，漏斗与质量指标当前在 `engine.ts` 与 `pipeline/` 内实现 |
| 前端状态与偏好 | `web/src/state/` | 均已存在：`sessionReducer.ts`、`sessionController.ts`、`prefs.ts`，另含 React 接线 `sessionContext.tsx`（`T-021`） |
| 前端请求封装 | `web/src/api/` | 均已存在：`client.ts`、`health.ts`、`fetchApi.ts`、`fileApi.ts`、`imageApi.ts`、`resourceUrl.ts`，以及 `types.ts`（`ApiAdapter`）、`httpAdapter.ts`、`mockAdapter.ts`。前端封装与后端 5 个接口均已实现并各自验收通过（跨端整合专项回归任务属步骤 6，待用户授权启动） |
| 服务端 API 路由 | `server/app/api/` | 均已存在：`router.py`（聚合全部 5 个 `/api/v1` 子路由）、`errors.py`、`deps.py`、`health.py`、`fetch.py`、`files.py`、`images.py`、`resources.py`；路由只编排，不写业务规则 |
| 服务端业务/领域与适配模块 | `server/app/domain/`、`server/app/services/`、`server/app/schemas/`、`server/app/core/` | 已存在：`domain/` 的 `errors.py`、`url_guard.py`、`ip_policy.py`、`charset_sniff.py`；`services/` 的 `fetch_service.py`、`pinned_http.py`；`schemas/` 全部 DTO 文件（`common`/`health`/`fetch`/`files`/`images`，`T-023` 已建齐）；`core/` 的 `config.py`、`constants.py`、`logging.py`。均已存在：`services/temp_store.py`、`file_parse_service.py`、`image_service.py` 与 `domain/archive_rules.py`、`mhtml_parser.py`、`image_guard.py`（5D `T-033`～`T-038` 交付） |
| 数据模型目录 | `server/app/schemas/`（接口 DTO）与 `web/src/types/models.ts`（前端领域模型与 `zod` schema） | 无数据库 ORM 模型目录；权威字段定义见 [api-contract.md](../../tech/api-contract.md#数据字典) |
| 测试源码 | 前端 `web/src/**/*.test.ts`、`web/src/**/*.test.tsx`；后端 `server/tests/`；跨端 E2E 脚本与资产 `tests/e2e/` | 后端 `pyproject.toml` 配置 `testpaths = ["tests"]`（相对 `server/`）；Vitest 配置 `environment` 按测试文件区分（纯函数用 `node` 或局部 `jsdom` 测试环境，**生产构建不含 jsdom**），测试夹具放各包 `tests/fixtures/` 或 `src/**/__fixtures__/` |
| 测试临时输出 | `web/.artifacts/`、`server/.artifacts/`、`tests/.artifacts/` | 覆盖率报告与测试结果、截图、临时 fixture 输出统一放各包 `.artifacts/`（`.gitignore` 已忽略 `**/.artifacts/`） |
| 本地静态托管入口 | `web/dist/`（由 FastAPI `SpaStaticFiles` 托管，已随 5D `M1-5D-r1` 验收生效） | `web/dist/` 已构建生成并由后端 `SpaStaticFiles` 同源托管（实测 `GET /` 返回 200 HTML 并带 `X-Frame-Options: SAMEORIGIN`、`no-cache`）：非 `/api` 路径回退 `index.html`（`/assets/*` 为 immutable），`/api` 未匹配路由返回统一 JSON `404 NOT_FOUND` |

## 4. 启动与构建命令

> **当前可用性说明**：截至 2026-12-25 20:27（UTC+8），前端 5C 当前生效修订 `M1-5C-r2`（含 `Bug-002` 健康轮询修复）与后端 5D 当前生效修订 `M1-5D-r2`（含 `Bug-001` 修复与 `python -m app` 标准入口）均已验收通过（`已完成 + 已通过`）。**前端 `5180` 与后端 `18080` 当前均在线运行且代理互通**（后端为用户启动的 `uvicorn --reload` 实例，复用勿重复启动），可直接打开 `http://127.0.0.1:5180` 或同源 `http://127.0.0.1:18080` 使用完整功能。若后端未运行，可在 `server/` 执行下表「本地运行交付」命令启动（正式交付推荐 `python -m app` 无 `--reload` 单进程）。前端 `tsc`/`eslint` exit 0、`Vitest` **214/214**（31 文件）通过（步骤 7 修订候选 `M1-7-r3` 门控实测，覆盖 `Bug-007`～`Bug-022` 回归），后端 `ruff`/`mypy`/`pytest` **217/217** 均 exit 0。所有命令默认在 Windows PowerShell 7 执行。
>
> **后端标准启动入口（`Bug-001` 修复后统一口径）**：后端启动统一使用 **`uv run --locked python -m app`**（工作目录 `server/`）——它在 uvicorn `Config` 构造前读取 `Settings` 并合并 CLI 参数（优先级：显式 `--host`/`--port` > `W2M_HOST`/`W2M_PORT` OS 环境变量 > `--env-file` dotenv > 默认 `127.0.0.1`/`18080`），并按最终生效 `host` 触发非回环多行安全告警。若直接绕过它运行原生 `uvicorn app.main:app`：显式传了 `--host`/`--port` 时绑定行为等价，但**省略时走 uvicorn 自身默认 `127.0.0.1:8000` 而不读 `W2M_HOST`/`W2M_PORT`，也不触发应用入口的非回环告警**；因此日常运行、交付与脚本均使用 `python -m app`，原生 `uvicorn` 仅保留在既有测试夹具显式固定动态端口的场景。
>
> **本机 Node/pnpm 调用重要规则**：裸命令 `pnpm ...` 会命中 `D:\.nodejs\pnpm.exe`（独立二进制，固定让脚本子进程用 `D:\.nodejs\node.exe` 的 `v22.14.0`，缺 `createZstdDecompress` 致 Vitest 崩溃）；在非交互 Agent Shell 中 `node` 默认也是 `v22.14.0`。因此凡运行前端 `test`/`build`/`typecheck`/`lint`/`exec` 脚本，统一使用 **Node 24 经 corepack 驱动 pnpm**（下表记为前缀 `$pn = { & 'D:\nvm\v24.24.0\node.exe' 'D:\nvm\v24.24.0\node_modules\corepack\dist\corepack.js' pnpm }`，完整调用形如 `& 'D:\nvm\v24.24.0\node.exe' 'D:\nvm\v24.24.0\node_modules\corepack\dist\corepack.js' pnpm --dir web test`），此时 `pnpm exec node -v` 实测为 `v24.24.0`。若开发者在自己的交互终端已将 `D:\nvm\v24.24.0` 的 corepack pnpm 置于 `D:\.nodejs` 之前且不经独立 `pnpm.exe`，等价 `pnpm --dir web ...` 亦可，用前先 `pnpm exec node -v` 确认子进程为 `v24.24.0`。

| 场景 | 命令 | 备注 |
|------|------|------|
| 依赖安装 | 前端（Node 24 corepack pnpm）：`& 'D:\nvm\v24.24.0\node.exe' 'D:\nvm\v24.24.0\node_modules\corepack\dist\corepack.js' pnpm --dir web install --frozen-lockfile`；有意变更锁文件时先执行 `... pnpm --dir web install --no-frozen-lockfile` 再跑 `--frozen-lockfile`<br>后端：`uv sync --project server --frozen` | 不要用 `npm install` 替代 `pnpm`；**Agent 工具 Shell 默认带 `CI=true`，pnpm 在 `CI=true` 下默认强制 `--frozen-lockfile`**，故更新锁文件必须显式加一次 `--no-frozen-lockfile`（实测不加报锁文件 specifier 不匹配），改后复核 `minimumReleaseAge: 1440` 零豁免并入库锁文件，重跑审计与测试 |
| 前端开发 | 约定脚本 `pnpm --dir web dev`（Node 24 下运行）；或直接以当前 Node 24 运行底层二进制：`node 'E:\Desktop\Workspace2\Web2MD\web\node_modules\vite\bin\vite.js' --host 127.0.0.1 --port 5180 --strictPort`（工作目录 `web/`，本机 Node 24 位于 `D:\nvm\v24.24.0` 或 nvm 用户目录） | 脚本固定为 `vite --host 127.0.0.1 --port 5180 --strictPort`；`vite.config.ts` 配置 `server.proxy`：`/api` -> `http://127.0.0.1:18080`（`changeOrigin: false`，`strictPort: true`）。当前 `5180` 已有 Vite `8.4.6` dev 实例在线（Node `v24.24.0`），优先复用勿重复启动；`18080` 启动后其 `/api` 代理即刻可用 |
| 后端开发 | 工作目录 `server/`（标准入口 `python -m app`）：无参启动 `uv run --locked python -m app`（默认读 `W2M_HOST`/`W2M_PORT`，回退 `127.0.0.1:18080`）；显式指定 `uv run --locked python -m app --host 127.0.0.1 --port 18080`；加载本地配置 `uv run --locked python -m app --env-file .env.dev`；调试 `--reload` 形式：`uv run --locked python -m app --host 127.0.0.1 --port 18080 --reload --reload-dir app`（原生 `uv run uvicorn app.main:app --host 127.0.0.1 --port 18080` 显式传参时等价可用，但不走 `W2M_*` 监听回退与入口告警） | `watchfiles` 提供文件变更监听；**T-039 实测边界**：在 Windows 非交互/无头进程组环境以脚本子进程启动 `--reload` 时，`watchfiles` 能捕获变更并触发 `Reloading...` 日志，但 uvicorn 0.58 发出的 `CTRL_C_EVENT` 对非进程组 `multiprocessing` spawn 子进程不投递，会导致 worker 热替换挂起；交付形态为非 `--reload` 单进程不受影响。停止 `--reload` 时按进程树 `ParentProcessId` 精确停止全部子孙 PID 并核查 `spawn_main` 无残留（严禁模糊 CommandLine 文本匹配杀进程） |
| 一体化全栈开发 | `-` | 分离式项目，不适用 |
| 前端构建 | `pnpm --dir web build`（本机推荐 Node 24 corepack pnpm 调用，见本节首条说明） | 脚本 `tsc --noEmit -p tsconfig.json && vite build`；开启 `build.manifest = true`；产出 `web/dist/`（全部 JS/CSS/图标/字体本地打包，无外部 CDN）；Vite `8.4.6` 实测内部构建 344～346ms，入口 >500 kB chunk 警告在 Vite 7 基线同样存在（未改 `vite.config.ts` 分包策略） |
| 后端构建与本地运行交付 | 构建：无 Python 编译步骤，先执行前端 `pnpm --dir web build` 产出 `web/dist/`；启动：`Set-Location server; uv run --locked python -m app`（零参默认 `127.0.0.1:18080`；或 `server/.venv/Scripts/python.exe -m app`） | 同源托管与安全/缓存/CORS 已随 `M1-5D-r1` 验收通过，`python -m app` 启动入口于本轮 `Bug-001` 重验通过（待随 `M1-5D-r2` L3 确认）：FastAPI 经 `SpaStaticFiles` 同源托管 `web/dist` 并挂载全部 5 个 `/api/v1` 路由；未构建 `web/dist` 时非 `/api` 返回 JSON 提示不抛 500。`M1-5D-r2` 实测 `python -m app` 动态端口冒烟 WorkingSet 63.61MB（≤150MB）、`LocalAddress=127.0.0.1`、health 0.82ms、停止后端口干净释放，且 `18080` 冲突时退出码 3 不自动递增不杀既有进程。启动前须先核实 `18080` 是否已有本实例监听，健康则直接复用 |
| 自动化测试 | 前端：`pnpm --dir web test`（`vitest run`），类型与静态检查 `pnpm --dir web typecheck` 与 `pnpm --dir web lint`（**在本机统一经 Node 24 corepack pnpm 运行**，完整前缀见本节首条说明；不要用裸 `D:\.nodejs\pnpm.exe test`）<br>后端：先 `Set-Location server` 再 `uv run --locked pytest`、`uv run --locked ruff check .`、`uv run --locked mypy app`（或 `uv run --project server pytest`） | 后端测试统一使用 `httpx.AsyncClient(transport=httpx.ASGITransport(app=app), base_url="http://test")`；pytest-asyncio 固定 `strict` 模式消警告；`uv` 的 `--directory` 与 `--project` 叠加易误指相对路径，推荐 `Set-Location server` 后用 `uv run --locked ...`（2026-12-25 `M1-5D-r2` 实测 pytest 198/198、ruff、mypy strict 36 文件全 exit 0） |
| 依赖安全审计 | 前端：`pnpm --dir web audit --registry=https://registry.npmjs.org`（pnpm 独立二进制跑 audit 不启动 Vitest 子进程，亦可由 Node 24 corepack pnpm 执行）<br>后端（生产隔离环境）：`uvx pip-audit==2.10.1 --path <生产环境 site-packages 路径>`（或 `uv export` 导出 requirements 后 `uvx pip-audit==2.10.1 -r <文件>`） | 本机 npm 全局 registry 是 `https://registry.npmmirror.com`（无 audit 接口），审计命令显式加 `--registry=https://registry.npmjs.org`，**不修改用户全局源**；`pip-audit` 用 `uvx` 隔离运行，不进项目依赖 |
| 浏览器验证 | Chrome DevTools MCP（使用 `isolatedContext` 无痕隔离上下文）或独立 `--headless=new --incognito` + 临时 `user-data-dir` + `--host-resolver-rules` Chrome CDP 脚本（如 `docs/test/evidence/M1/M1-3-r3/verification/browser-running-5180.cjs`），访问 `http://127.0.0.1:5180`（完整工作台，5C 已验收） | 按工作区规则开发环境浏览器验证一律用无痕/隔离模式（避免插件与缓存干扰），严禁 `allow-scripts` 与 `allow-same-origin` 并存于内容 iframe；步骤 3、5A、5B、`T-026` 及本轮 Vite 8 升级均已用无痕隔离环境完成验证。验证结束关闭测试页/测试 Chrome 树并清理临时 `user-data-dir`（不影响用户正常浏览器） |

## 5. 端口与访问地址

| 服务 | 本地地址 | 端口 | 备注 |
|------|---------|------|------|
| 前端 | `http://127.0.0.1:5180` | `5180` | 开发服务器固定端口，`strictPort: true`，占用即报错停止，禁止自动递增。**2026-12-25 T-039 后实测正在监听**（本项目 Vite `8.4.6` dev，Node `v24.24.0`）；复用该实例，勿重复启动（PID 以 `Get-NetTCPConnection -LocalPort 5180` 实时查询为准） |
| 后端 API | `http://127.0.0.1:18080`（接口前缀 `http://127.0.0.1:18080/api/v1`，健康检查 `http://127.0.0.1:18080/api/v1/health`） | `18080` | 固定端口，`--port 18080` 显式指定。**截至本次验收正在监听**（用户启动的 `uvicorn --reload` 实例；实测 `/api/v1/health` 直连与经 `5180` 代理均返回 200，全部 5 个接口在复核中通过）。后续复用前先实时查询端口归属 |
| 本地运行交付（同源入口） | `http://127.0.0.1:18080` | `18080` | 与后端 API 同端口同源：FastAPI 托管 `web/dist`，前端默认请求同源相对 `/api/v1/*`（无需跨域）；`http://localhost:18080` 亦可解析到本机但文档与代理统一使用 `127.0.0.1` |
| 一体化全栈 | `-` | `-` | 分离式项目，无独立一体化端口 |
| 数据库 | `-` | `-` | 无数据库 |
| Redis/缓存 | `-` | `-` | 无 Redis |

- **端口占用红线**：本机 `5173` 与 `8000` 曾被其他项目（LLMRouter 进程）监听（属对方服务动态状态，当前实测均无监听），Web2MD **固定使用 `5180` 与 `18080`**。当前 `5180` 与 `18080` 的监听者均为本项目正在运行的开发服务（应优先复用；如需停止须先核实 PID 及 `uvicorn --reload` 的 `spawn_main` 子进程归属）。未来启动前若发现 `5180`/`18080` 被占用，先识别监听 PID 与归属：属本项目且健康可用则直接复用，异常残留经核实后停止再启动；不属于本项目时停止启动并报告用户，严禁自动换端口或 kill 非本服务进程。

## 6. 数据库与中间件

| 组件 | 版本 | 连接方式/备注 |
|------|------|---------------|
| 主数据库 | 无 | 不引入关系型/文档数据库，不做服务端持久化存储 |
| 缓存 | 无外部缓存服务 | 目标设计（待 `T-033`/`T-037` 落地）：进程内字典维护 `TempResourceRecord` 与已验证图片哈希/URL 缓存索引，TTL 用 `time.monotonic()` 单调时钟；当前 URL 切片进程未建 `TempStore`（`app.state.temp_store = None`），抓取不建持久缓存 |
| 对象存储 | `-` | 无 |
| 消息队列 | `-` | 无 |

**受控临时资源目录策略（无数据库替代方案；以下为 `T-033`/`T-038` 落地后的目标策略，当前运行进程 `app.state.temp_store = None` 尚未启用磁盘暂存与 TTL 扫描）**：
- 根目录：环境变量 `W2M_TEMP_DIR` 指定（`Settings.temp_dir` 默认值已定义为 `Path(tempfile.gettempdir()) / "web2md"`）；目标在应用启动时确保目录存在并解析为规范化绝对路径 `root`。
- 隔离方式：每次文件解包或图片下载批次使用服务端生成的 `resourceSetId`/`batchId`（`uuid4().hex` 32 位小写十六进制）建独立子目录；目录权限尽力限制为当前用户可访问（Windows 默认用户临时目录 ACL 隔离）。
- 读取安全：前端只能传 `resourceId`（`^[0-9a-f]{32}$`），后端查内存登记表 `TempResourceRecord` 取 `absPath`，并校验 `Path(absPath).resolve().is_relative_to(root.resolve())` 且文件真实存在；绝不拼接用户传入的路径或文件名。
- 生命周期：固定 TTL 默认 **30 分钟**（`W2M_TEMP_TTL_MINUTES`，以创建时刻 `createdMono = time.monotonic()` 起算，不受系统时钟回拨影响）；每 60 秒后台惰性扫描过期记录 + 访问时命中过期即时清理；启动时扫描并清理 `root` 下非本次进程登记的残留子目录（应对上次异常退出）；应用关闭（FastAPI `lifespan` 正常退出）时尽力清理本次进程创建的临时目录。

## 7. 环境变量清单

| 变量名 | 作用 | 配置来源（不记录取值） | 是否敏感 |
|--------|------|----------|----------|
| `W2M_HOST` | 后端监听地址（`Settings.host`，默认 `127.0.0.1`）。**经标准入口 `python -m app` 生效**：优先级为 CLI `--host` > OS 环境变量 `W2M_HOST` > `--env-file` dotenv `W2M_HOST` > `127.0.0.1`；非回环安全告警由入口按最终生效 host 触发（零误报漏报） | 系统环境变量 / `--env-file .env.dev`（本地未跟踪文件）/ `.env.example`（入库示例） | 否 |
| `W2M_PORT` | 后端监听端口（`Settings.port`，默认 `18080`，整数 `1024`–`65535`）。**经标准入口 `python -m app` 生效**：优先级为 CLI `--port` > OS 环境变量 `W2M_PORT` > `--env-file` dotenv `W2M_PORT` > `18080`；冲突时报错非 0 退出，不自动递增 | 系统环境变量 / `--env-file .env.dev` / `.env.example` | 否 |
| `W2M_TRUSTED_PROXY_URL` | 企业受信 HTTP(S) 代理 URL，默认空字符串（空 = 直连 `trust_env=False`）；仅部署者显式配置时启用；启用后域名解析与出口由代理执行（PRD 7.1），内网开关默认仍关闭且提示代理侧 SSRF 边界变化 | 仅系统环境变量注入（推荐）或本地未跟踪配置 | 含凭证时敏感（可能含 `user:pass@`） |
| `W2M_TEMP_DIR` | 受控临时资源根目录，默认系统临时目录下 `web2md`；支持绝对路径字符串 | 系统环境变量 / `.env.dev` / `.env.example` | 否 |
| `W2M_TEMP_TTL_MINUTES` | 临时资源存活分钟数，默认 `30`（整数 `5`–`120`，单位分钟） | 系统环境变量 / `.env.dev` / `.env.example` | 否 |
| `W2M_IMAGE_CONCURRENCY` | 图片下载并发数，默认 `5`（整数 `1`–`6`，对应 `constants.py` 的 `IMAGE_DEFAULT_CONCURRENCY`/`IMAGE_MAX_CONCURRENCY`）；已在 `Settings.image_concurrency`（`T-023`）与单测落地，已由 `T-037` 图片批量下载服务消费；跨接口出站全局信号量 20 由 `OUTBOUND_GLOBAL_CONCURRENCY` 常量固定控制，非环境变量 | 系统环境变量 / `.env.dev` / `.env.example` | 否 |
| `W2M_LOG_LEVEL` | 后端日志级别，默认 `INFO`（`DEBUG` / `INFO` / `WARNING` / `ERROR`） | 系统环境变量 / `.env.dev` / `.env.example` | 否 |
| `VITE_API_BASE_URL` | 前端 API 基础地址，默认空字符串 `""`（使用同源相对 `/api/v1`，开发态由 Vite 代理 `/api` 到 `18080`）；**构建时/启动 dev 时生效**（Vite 编译期注入 `import.meta.env.VITE_API_BASE_URL`），改动后须重新 `pnpm build` 或重启 `pnpm dev` | `web/.env` / `web/.env.local`（本地未跟踪）/ 构建命令环境变量 | 否 |

- **配置加载与优先级**：后端 `server/app/core/config.py` 实际使用 `SettingsConfigDict(env_prefix="W2M_", extra="ignore")`（`pydantic-settings` 默认大小写不敏感；`VITE_*` 仅由 Vite 读取不进后端模型，`Settings` 本身未设置 `env_file`）。优先级：显式 OS 环境变量 > 由 `uvicorn --env-file .env.dev` 加载进进程环境的本地 `.env.dev`（`python-dotenv 1.2.4` 已由 `pydantic-settings` 传递安装并锁定，`uvicorn --env-file` 可用）> 代码默认值。`server/.env.dev` 已由 T-039 创建（本地忽略未跟踪）；不指定 `--env-file` 时进程实际生效的是代码默认值与已存在的 OS 环境变量（dotenv 编码统一 UTF-8：`SettingsConfigDict(env_file_encoding="utf-8")`）。标准入口 `python -m app` 传 `--env-file` 时，先用 `Settings(_env_file=...)` 在绑定前校验并解析监听地址/端口，同时把同一 `env_file` 传给 `uvicorn.run` 在父进程加载 dotenv（`override=False`，OS 环境变量优先）供 lifespan 内 `get_settings()` 读取其余配置键；若 `--env-file` 文件不存在或校验失败，入口以退出码 `2` 在绑定 socket 前拒绝启动。系统环境若存在 `HTTP_PROXY`/`HTTPS_PROXY` 不会被 `httpx` 默认使用（`pinned_http` 出站客户端禁环境代理，仅当 `W2M_TRUSTED_PROXY_URL` 非空时按策略显式使用受信代理）。
- **SPA 渲染回退可选进程开关（`CHG-20261226-01`，不属 `Settings` 键）**：后端 `browser_render_service.py` 直接读取 OS 进程环境变量（不进 `pydantic Settings` 模型，因此不写 `.env.example`/`.env.dev`，上表下方 7 个 `Settings` 键集合保持不变）：`W2M_BROWSER_RENDER_FALLBACK`（默认开启；设为 `0`/`false`/`off`/`no` 关闭 SPA 空壳浏览器渲染回退，此时退回原静态空壳告警 + 一键文件导入；后端单测在 `server/tests/conftest.py` 中默认置 `0` 以保证纯静态单测离线确定性，回退测试显式设为 `1`）；`CHROME_PATH`/`CHROME_BIN`（可选指定本机 Chrome 可执行文件路径，未设时自动探测 Windows 标准安装路径与 PATH）；`W2M_NODE_PATH`（可选指定 Node ≥22 可执行文件路径，默认 `shutil.which("node")`）。
- **dotenv 共享键一致性**：`.env.example`（入库，不含真实凭证）与本地 `.env.dev`（开发用，未跟踪/已忽略）均已由任务 `T-039` 创建并通过键集合一致性与 `git check-ignore` 核对。两者共享上述 **7 个** `Settings` `W2M_*` 键名（`W2M_HOST`、`W2M_PORT`、`W2M_TRUSTED_PROXY_URL`、`W2M_TEMP_DIR`、`W2M_TEMP_TTL_MINUTES`、`W2M_IMAGE_CONCURRENCY`、`W2M_LOG_LEVEL`）与含义，`.env.example` 仅给安全公开默认值或空占位并在键旁注释用途；`.env.prd` 不跟踪（本工具 P0 无生产发布，仅保留约定）。已核对根 `.gitignore` 忽略 `.env`、`.env.local`、`.env.*.local`、`.env.dev`、`.env.prd` 并显式 `!.env.example` 放行示例文件。

## 8. 测试账号与测试数据

- **测试账号（无鉴权）**：本系统为本地/内网个人工具，无登录、无账号密码、无 Token（依据 PRD v0.7 第 2.2 节、3.2 节与用户 2026-12-23 确认的“本地/内网个人工具”红线）。测试中统一以逻辑标识 `local-operator`（本地操作者）描述操作主体，访问入口为 `http://127.0.0.1:5180`（开发）或 `http://127.0.0.1:18080`（运行交付），无需凭证；来源为已冻结 PRD 与项目规则，2026-12-24 复核一致，非账号密码核实。
- **开发期验证入口与启动顺序**：本机回环网络可用，无外部登录或代理前提（代理配置默认空）。常规联调先启动后端（`18080`），再启动前端 dev（`5180`），打开 `http://127.0.0.1:5180` 后顶部健康徽标在 2s 内变绿；只验证粘贴 HTML、内置示例或前端规则时后端可不启动（顶部显示后端未连接提示，转换与导出仍可用，验证 P0-3/P0-8 降级）。自动化测试无需常驻服务：`server/tests` 用 `httpx.ASGITransport` 直接挂载 FastAPI `app`，涉及真实 TCP/重定向/SSRF 回环测试用 `pytest` fixture 在本机 `127.0.0.1` 动态空闲端口临时拉起 `uvicorn` 单进程并在 teardown 中停止（禁止占用 `5180`、`18080`、`5173`、`8000`）。
- **合成测试数据准备与清理**：
  - 前端内置示例：4 个内置示例以纯 TS 字符串常量存于 `web/src/core/samples/`（普通代码表格文章、任务列表与引用、多广告/浮窗/侧栏与懒加载去噪演示、公式+多系统 Tab 行号+折叠 FAQ+媒体 iframe 正确性演示），零网络请求；测试后无外部残留。
  - 编码与文件解析 fixture：程序动态生成的 UTF-8 HTML、无 BOM/meta 的 GBK 编码 HTML、含 base64 图片与 quoted-printable HTML 的合成 `.mhtml`（含嵌套 `multipart/related` 与 `cid:`/`Content-Location` 别名）、含正常目录与恶意 `../../evil.html` 条目/符号链接属性/加密标志位/超限解压流的合成 `.zip`（内存 `io.BytesIO` 生成，不写用户目录）；测试结束临时目录由 fixture `tmp_path` 自动回收，应用 `TempStore` 测试用独立 `W2M_TEMP_DIR` 指向测试 `tmp_path` 并在 teardown 清理。
  - 图片魔数与 SVG fixture：按字节签名程序构造最小合法 JPEG/PNG/GIF/WebP/BMP/AVIF/ICO 样本、以 `.jpg` 命名但内容为 HTML 拦截页的假图、带 `<script>`/`onload=`/`javascript:`/外部实体 `<!ENTITY>` 的恶意 SVG 与安全简单 SVG；不上传真实私人图片。
  - 网络与安全测试目标：仅使用本机回环测试服务与保留/文档测试域名（如 `example.com` 的解析受控 mock/本地 DNS 解析函数注入测试替身），不对外网真实站点做压力或攻击性探测；生产公网抽查只用公开可访问的普通技术博客文章页且控制频次。
- **基准标注资产（PRD 1.5 / H-18）**：≥12 个覆盖 PRD 列明典型场景的固定合成/归档 HTML 样本 + ≥10 个公开可访问真实网页快照（标注采集日期与来源 URL，若第三方页面条款限制再分发则仅保存来源 URL、提取时点哈希与特征标注，并在文档说明），连同人工标注的“应保留核心元素清单”（正文段落特征、标题、代码块、表格、正文配图地址）在步骤 4 拆解任务、步骤 8 前固化为仓库测试资产（规划位置 `server/tests/fixtures/` 与 `web/src/**/__fixtures__/`，跨端共享标注 JSON 放 `tests/fixtures/benchmark/`）。真实公开网页快照若含第三方版权内容，仅用于本仓库内部测试断言、不入库大体积原文快照（优先保存自包含的合成等价结构样本与 URL 清单 + 可复现断言）。
- **第三方服务与付费边界**：无第三方 SaaS API Key、无付费接口、无外部 AI 服务。出站请求仅两类：后端向用户指定 URL 的目标站发起 HTTP(S) GET，以及图片下载/单 HTML 内嵌代取时向页面引用图片服务器发起 HTTP(S) GET；若用户显式配置 `W2M_TRUSTED_PROXY_URL` 则经其受信代理出口转发。不向任何第三方发送用户网页正文或上传文件。

## 9. Agent 使用约定

- 若不了解系统架构或运行方式，先读取本文件，再按需读取 [tech-arch.md](../../tech/tech-arch.md) 与 [api-contract.md](../../tech/api-contract.md)；进入每个阶段前必须读取 [project-rules.md](../../rules/project-rules.md)、[project-progress.md](../../plan/project-progress.md) 与冻结 PRD [prd.md](../../prd/prd.md)。
- 按工作区规则 `.trae/rules/prj.md` 与项目规则：每次会话/接续开发先调用 `fullstack-general` Skill；本项目 `multi_agent: false`，业务实现与阶段验收按单 Agent 串行执行（只读探索或独立调研工具可按平台规则使用，但不并行改写业务代码与共享文档）。
- 技术栈、精确版本、固定端口、临时目录/环境变量键名变更时，须先按 `2-tech-arch-rules.md`「依赖版本选型与变更评估」门控在隔离环境解析锁文件、审计完整依赖图并跑受影响测试，再同步更新本文件第 1、2、5、7 节与 `tech-arch.md`、`api-contract.md` 及对应 ADR。禁止顺手升级 `latest` 或在未过审计时改动锁文件。
- 服务复用、固定端口与热重载：
  - 启动任何服务前先查 `5180`/`18080` 监听 PID 与当前 Agent 会话终端；已知本服务实例健康且热重载可用时直接复用并验证行为，不重复开终端。
  - 端口被非本服务进程占用时**禁止自动递增、禁止 kill 非目标进程**（特别是占用 `5173`/`8000` 的其他项目进程），停止启动并说明情况。
  - 后端 `--reload` 已在 Windows 下配置 `watchfiles`；每次修改后端代码后用实际请求/日志确认新行为已生效。停止 `uvicorn` 时核查监听端口 PID 及 `multiprocessing spawn_main` 子进程是否残留。
- 信息采集与核实约定：
  1. 只写可复用的当前事实，不写入单次临时端口、一次性会话凭证或瞬态 PID（瞬态信息只放当轮验收/测试证据并注明核实时间）。
  2. 区分来源与结论：实际探测/命令输出证明的标为已验证事实；用户说明或计划值如实标注“用户提供/计划基线/待实现后验证”，不凭猜测填版本或路径。
  3. 发现配置与文档冲突时保留原依据并标明差异与待核实点，暂停依赖争议值的高风险操作；确认过期后原地更新并写明原因，不保留双份当前事实。
  4. 密码、Token、API Key、带凭证代理串等绝不写入本文件、日志、截图或 Git；`docs/secrets/` 为本机私密区，本文件只写键名与注入渠道，不链接其中具体文件。
  5. 修改后运行官方只读检查 `python -B C:\Users\Yoy\.agents\skills\fullstack-general\scripts\check_project_info.py --root . docs/info/dev/dev-info.md` 与 `python -B C:\Users\Yoy\.agents\skills\fullstack-general\scripts\check_local_secrets.py --root .`，并核对全部 Markdown 相对链接可解析。

## 10. Skill 使用记录

| 事项 | 内容 | 备注 |
|------|------|------|
| 创建时 Skill | `fullstack-general` | 项目立项与步骤 1-2 PRD 即由 `fullstack-general` 驱动创建 `project-progress.md`、`project-rules.md` 与 `prd.md` |
| 创建时版本 | `general-1.71.8` | 与当前项目 `project-rules.md`、`project-progress.md` 记录版本一致 |
| 最近接续 Skill | `fullstack-general` | 步骤 3、4、5A、5B、URL 切片开发窗口及 2026-12-25 历次进度巡检均继续使用同一 Skill（每轮经 `Skill` 工具调用） |
| 最近接续版本 | `general-1.72.0` | 2026-12-25 进度巡检经 `Skill` 工具加载并核对本机 `SKILL.md` `metadata.version`；项目创建至 5A 验收的历史基线版本 `general-1.71.8` 保留于「创建时版本」与历史验收记录 |
| 切换记录 | 2026-12-25：`fullstack-general` `general-1.71.8` → `general-1.72.0`（同一 Skill 原位升级接续，中间经 `general-1.71.9`，非切换主流程 Skill） | 已核对 `CHANGELOG.md` 1.71.9 与 1.72.0 条目：沿用原目录、分卷、任务编号与证据格式，无需批量迁移；已按 1.71.9 临时证据警告规则清理现行 STEP「证据落点」否定句中的临时路径反引号字面（保留持久目录与禁用临时目录语义），按 1.72.0 `--verify-snapshots` 配对语法补入不可变快照核验项；未改动不可变快照、历史验收结论、PRD 与契约；`.trae/rules/prj.md` 继续固化每次调用要求 |

## 11. AI Coding 工具链环境

> 本表记录 2026-12-24（UTC+8）在本机实际探测到的环境能力，供后续阶段接手参考。Agent 可直接使用表外的已授权工具、插件、Skill 或 MCP 服务；表内记录不构成操作授权或白名单。

| 维度 | 内容 | 备注 |
|------|------|------|
| 操作系统 | Windows 11（版本 `10.0.26300`，64 位，时区 `Asia/Shanghai` UTC+8） | 用户环境说明另声明可用 WSL2 Arch Linux，本轮步骤 3 未在 WSL 内执行验证；Web2MD 默认开发、测试与交付目标为 Windows 11 原生环境 |
| 终端工具 | PowerShell 7（`7.6.11`，默认终端，路径 `C:\Program Files\PowerShell\7\pwsh.exe`） | 系统另带 Windows PowerShell 5.1；注意默认编码差异，写文件统一显式 UTF-8（无 BOM） |
| 命令行工具 | `rg`、`fd`、`git`、`python`、`node`、`npm`、`pnpm`、`uv`/`uvx`、`pip`、`pwsh` 可用；`jq` 不可用；`pip-audit` 经 `uvx` 可用 | 详见下方“常用命令行工具”表 |
| 可用插件 | `chrome-devtools`（Chrome DevTools MCP 一键封装与调试/性能技能）、`code-review-report-plugin`（代码差异审查报告）、`trae-capabilities`（插件检索与推荐）、`deep-research-assistant`（深度检索研究）、`computer-use`（桌面操作）、`office-plugin`（办公文档）、`frontend-design`（前端设计辅助） | 插件能力按需调用，不为本阶段文档工作额外安装插件；本项目用户侧可见插件以会话实际加载清单为准 |
| 可用 Skill | 主流程：`fullstack-general`（当前加载 `general-1.72.0`；项目创建与 1-5A 基线 `general-1.71.8`）；浏览器/调试相关：`TRAE-browseruse`、`trae-remote-official:chrome-devtools:chrome-devtools`、`trae-remote-official:chrome-devtools:chrome-performance`、`trae-remote-official:code-review-report-plugin:review-code-report`、`TRAE-debugger`、`TRAE-code-review`、`TRAE-security-review`、`deep-research`、`skill-creator` | 完整可用 Skill 以每轮系统注入的 `<available_skills>` 清单为准；其中 `fullstack-general` 为本轮已实际加载调用的主流程 Skill |
| MCP 服务 | `Chrome DevTools MCP`（工具前缀 `mcp_Chrome_DevTools_MCP_*` 与 `mcp_plugin_chrome-devtools_chrome-devtools_*`：新建/导航/关闭页面、快照、执行脚本、点击/填表/按键、控制台与网络请求检查、截图、性能 trace）；`trae-capabilities`（`search_plugins`、`suggest_plugins` 插件发现） | `Chrome DevTools MCP` 在步骤 3 沙箱实测中已实际调用成功（新建页、`evaluate_script`、关闭页）；另有系统进程运行的 MCP 服务（如 memory、pandoc）属于宿主进程环境，本项目非必需不主动依赖 |
| 其他 Agent 能力 | `Agent` 子代理（`Explore`/`general-purpose`/`Plan`/`browser_use`/`computer_use`），`Shell` 命令执行，文件读写与 `Grep`/`Glob`，`ToolSearch` 延迟加载工具（如 `WebSearch`、`WebFetch`、`Exec` V8 JS 沙箱、`StopCommand`、`TaskOutput`），桌面控制（`computer_use` 工具） | 项目 `multi_agent: false`，不使用子代理并行开发业务代码；本轮外部版本核验实际使用 `npm view` 与 Python `urllib` 请求 PyPI JSON（未依赖 `WebSearch`） |

### 常用命令行工具

| 工具 | 是否可用 | 版本 | 用途 |
|------|---------|------|------|
| `rg`（ripgrep） | 是 | `15.2.0` | 全文内容检索（Grep 工具底层同源） |
| `fd` | 是 | `10.5.0` | 文件名/路径检索（优先用专用 Glob 工具） |
| `git` | 是 | `2.56.1.windows.1` | 版本控制与忽略规则/HEAD 只读核对（不擅自 init/commit） |
| `jq` | 否 | `-` | JSON 处理（当前缺失，用 Python `json` 或 PowerShell `ConvertFrom-Json` 替代） |
| `python` | 是 | `3.13.12` | 后端运行时、验证脚本与官方检查脚本执行（`C:\Program Files\Python313\python.exe`） |
| `node` | 是 | `v24.24.0`（推荐显式绝对路径 `D:\nvm\v24.24.0\node.exe`）；另有 `D:\.nodejs\node.exe` 为 `v22.14.0` | 前端构建与工具链运行时为 Node 24（含 `zlib.createZstdDecompress`）。本机非交互 Shell 默认 `PATH` 首位命中 `D:\.nodejs\node.exe`（`v22.14.0`），直接敲 `node` 需先核对 `node -v` |
| `pnpm` | 是 | `12.23.0` | 前端包管理器：① `D:\.nodejs\pnpm.exe` 为 546KB 独立二进制，内部固定用 `D:\.nodejs\node.exe`（`v22.14.0`）并把 `D:\.nodejs` 注入子进程 PATH（实测 `pnpm --dir web exec node -v` 仍为 `v22.14.0`），仅建议用于 `install`/`audit`/`view` 等不跑测试脚本的场景；② 运行 `test`/`build`/`typecheck`/`lint`/`exec` 统一用 Node 24 驱动 corepack：`D:\nvm\v24.24.0\node.exe D:\nvm\v24.24.0\node_modules\corepack\dist\corepack.js pnpm ...`（corepack 本地缓存已有 pnpm `12.23.0`，与 `packageManager` 字段一致，子进程实测 Node `v24.24.0`） |
| `npm` | 是 | `11.19.1` | 仅用于 `npm view` 查询包版本/发布时间/许可证（`D:\.nodejs\npm.exe`） |
| `uv` / `uvx` | 是 | `0.13.5` | 后端依赖锁定/同步/运行与 `pip-audit` 隔离运行（`C:\Users\Yoy\.local\bin\uv.exe`） |
| `pip` | 是 | `26.2.1` | 系统 Python 附带 pip（项目后端依赖统一用 `uv`，不用全局 pip 装项目依赖） |
| `pwsh` | 是 | `7.6.11` | 默认 PowerShell 7 终端 |
| `ruff` / `mypy` / `pytest` | 是（项目 dev 环境内） | `0.17.8` / `2.5.0` / `9.2.0` | 后端 lint、严格类型检查与测试（在 `server/` 下经 `uv run` 调用；全局 Python 未要求安装） |
| `pip-audit` | 经 `uvx` 可用（全局未预装） | `2.10.1`（`uvx pip-audit==2.10.1`） | Python 锁定/安装依赖图漏洞审计 |

### 缺失与安装建议

| 缺失工具 | 影响 | 建议动作 | 用户确认 |
|----------|------|----------|----------|
| `jq` | 无实质影响，JSON 解析可用 Python 或 PowerShell 原生命令完成 | 使用替代能力，无需安装 | 无需安装 |
| 全局 `pip-audit` | 无影响，`uvx pip-audit==2.10.1` 已实测可用且环境隔离 | 统一通过 `uvx` 运行，不污染全局 Python | 无需安装 |
| Playwright / Selenium | 对 P0 无影响（PRD 明确排除无头浏览器）；真实浏览器核对由 Chrome DevTools MCP 承担 | P0 不安装；若后续 P1 提出 SPA 无头渲染需求，先走 CHG 确认再按依赖门控评估 | 无需安装（本版非目标） |

## 12. 时区策略

| 层面 | 口径 | 备注 |
|------|------|------|
| 应用运行时区 | 不修改进程或操作系统时区；业务时效判断一律使用 `time.monotonic()` 单调时钟（秒） | 临时资源 TTL（默认 30 分钟）只依赖单调时钟增量，不受系统时间回拨、夏令时或跨时区切换影响 |
| 数据库存储 | 不适用（无数据库） | 无持久化时间字段；`TempResourceRecord` 仅存内存单调时钟数值 `createdMono` 与秒数 `ttlSeconds` |
| 接口传输 | 业务接口请求/响应**不包含绝对时间戳字段**；导出元数据 `created` 为本地日历日期字符串 `YYYY-MM-DD`；若后续诊断字段需要时间则用 ISO 8601 带偏移字符串（如 `2026-12-24T00:45:00+08:00`） | `created` 为本地导出当天日期（`datetime.now().astimezone().date().isoformat()`），按 PRD P0-7 第 5 点“本地导出当天日期 `YYYY-MM-DD`”执行；发布日期 `published` 只取页面真实声明原值 |
| 日志记录 | 服务器本地时区（本机为 `Asia/Shanghai` UTC+8）并输出带偏移时间戳（ISO 8601，如 `2026-12-24T00:45:00.123+08:00`） | 每条日志含 `requestId`、操作类型、耗时 ms、HTTP 状态/错误码、输入字节数与脱敏 URL 摘要（scheme+host+path 或哈希），不记录 query 原文与网页正文 |
| 界面展示 | 浏览器本地时区（本机使用场景即 `Asia/Shanghai`）；日期仅展示 `YYYY-MM-DD` 或相对耗时（如“3 分钟前过期”基于持续时长计算） | 本工具无历史时间轴列表；临时资源过期倒计时用单调时长口径提示，不依赖用户手动改系统时间后的绝对时间比较 |
| 定时任务与统计 | 无按日历切日/切月的报表、配额或业务重置；后台仅每 60 秒执行一次临时资源 TTL 扫描（基于 `time.monotonic()`） | 文档与流程记录中的日期时间默认按 Skill 规则使用 `Asia/Shanghai`（UTC+8）格式 `YYYY-MM-DD HH:mm`，与产品运行时口径分离 |
