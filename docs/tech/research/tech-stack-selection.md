# 技术选型调研、依赖版本门控与关键架构 Spike 验证记录

- 版本：`v1.1`（步骤 3 评审整改权威调研与依赖评估记录，对应验收修订 `M1-3-r2`；**2026-12-25 增补指针**：前端构建工具链 Vite 8 及 `lucide-react`/`markdown-it` 补丁升级的候选与全量验证记录见 [vite8-toolchain-upgrade-research.md](vite8-toolchain-upgrade-research.md)，属 `CHG-20261225-01` / `M1-3-r3` 提交候选，当前 `待验收 + 待结论`；本文下表保留 2026-12-24 基准时刻包龄的历史事实不改写）
- 日期：2026-12-24
- 需求基线：[PRD v0.7（冻结）](../../prd/prd.md)，SHA256 `5d0668b3a0d640a84784837504ef084030889c73afe8d6b05cdfb20b0e0fc480`
- 关联产出：[技术架构](../tech-arch.md)、[API 契约与数据字典](../api-contract.md)、[开发环境信息](../../info/dev/dev-info.md)、[ADR-001](../arch/ADR-001-前后端技术栈与本地资源打包选型.md)、[ADR-002](../arch/ADR-002-无持久化会话模型与受控临时资源生命周期.md)、[ADR-003](../arch/ADR-003-本地交付运行形态与端口约定.md)、[ADR-004](../arch/ADR-004-安全出站抓取固定IP连接与内容沙箱防线.md)；2026-12-25 工具链升级增补：[ADR-005](../arch/ADR-005-前端构建工具链升级至Vite8与Rolldown.md)（`提议`）、[vite8-toolchain-upgrade-research.md](vite8-toolchain-upgrade-research.md)
- 验收记录引用：[project-progress.md](../../plan/project-progress.md) 的 [M1-3-r2](../../plan/project-progress.md#m1-3-r2)（已于 2026-12-24 14:04 随 `M1-3-r2` 用户验收通过生效；当前阶段与验收状态统一以 `project-progress.md` 为准）
- 文档生命周期状态：活跃
- 生效依据：本记录作为步骤 3 选型与依赖版本基线的权威证据文档，已随 `M1-3-r2` 于 2026-12-24 14:04 用户验收通过生效；本记录中的验证证据均区分“已执行（含实测数据）”与“待实现后验证”
> **证据持久化注记（2026-12-24 复核更新，I4 整改）**：本文早期记录中引用的 `$env:TEMP`（`C:\Users\Yoy\AppData\Local\Temp`）下 spike 目录与 `w2m-acceptance-snapshots` 路径，在跨会话后被宿主环境部分清理（文件已不在原路径）。这些条目记录的是当时真实执行的结果（精确版本、包数、审计与测试输出均已完整抄录在本文中），**但路径本身现已不可回取**。自 `M1-3-r2` 起，回归测试脚本、原始测试日志、结果 JSON 与验收快照统一持久保存于**工作区内** `docs/test/evidence/` 目录（未被 `.gitignore` 忽略，已纳入版本管理（M1-3-r2 证据文件已随提交 `0dbe0f5` 入库）），不再依赖 `%TEMP%`。

---

## 1. 调研范围、来源、运行时与门控口径

### 1.1 范围与既有资产检索

- **项目内既有约束**：已读 [project-rules.md](../../rules/project-rules.md)、[prd.md](../../prd/prd.md)（第 1.2 北极星、第 2 章 P0、第 3 章 NFR、第 7 章约束与风险、第 11 节已有 spike 结论）、`project-progress.md` 的 `M1-1-2-r1`～`M1-1-2-r7` 记录。用户已确认不可更改项：Python 轻量后端、TypeScript 前端、Turndown 在浏览器执行、静态抓取为主不引入无头浏览器、无数据库与登录、运行时资源本地托管禁外部 CDN、默认拦截内网（单次显式开关放行环回/私网）。
- **经验库既有结论复用**：全局经验库 `EXP-20261210-1715-001`（SSRF 必须连接已验证 IP 防 DNS rebinding，保留 Host/SNI）、`EXP-20261022-1815-006`（Windows `uvicorn` StatReload 漏检与 `spawn_main` 子进程残留——据此选用 `watchfiles` 重载并在停止时核查子进程）。
- **外部信息来源（均为直接读取官方包索引/元数据与运行源码实测，非猜测）**：
  - npm 包版本、发布时间 `time`、许可证 `license`、弃用标记 `deprecated`、`engines`、`peerDependencies`：通过 `npm view <pkg>@<ver> time license deprecated engines --json`（默认 registry 为 npmmirror 镜像，返回官方同步元数据；部分直接访问 `registry.npmjs.org` 的请求出现 SSL/超时现象，已在下方如实记录）及本地安装包 `node_modules/<pkg>/package.json` 交叉核对。
  - PyPI 版本、上传时间 `upload_time_iso_8601`、`yanked`、`requires_python`、`license_expression`、Trove `Development Status` 分类器：通过 Python `urllib` 与 `curl.exe` 请求 `https://pypi.org/pypi/<pkg>/<ver>/json`（release 专用 JSON）并读取本地 wheel `.dist-info/METADATA` 交叉核对许可证与 Requires-Python。
- **隔离验证边界（严格遵守）**：所有依赖安装、锁文件生成、构建、测试与服务监听验证均在系统临时目录进行（`$env:TEMP\w2m-arch-spike\`、`$env:TEMP\w2m-final-lockcheck\`、`$env:TEMP\w2m-final-prodonly2\`、`$env:TEMP\w2m-prd-review-spike\`、`$env:TEMP\w2m-ruff-cfg-check\`），**未在工作区创建 `web/package.json`、`server/pyproject.toml` 或锁文件，未在工作区执行依赖安装或写业务源码**（按 `12-project-structure.md` 清单在 5C/5D 前初始化）。验证用临时服务均已停止，临时端口（`18231`、`18232`、`18240`、`18250` 等）已全部释放。

### 1.2 运行时、包管理器与源配置事实

| 项目 | 实测值 | 说明 |
|------|--------|------|
| 操作系统 | Windows 11（`10.0.26300`），时区 `Asia/Shanghai`（UTC+8） | 用户规则另声明 WSL2 Arch Linux 可用，本轮未在 WSL 内重复执行 |
| 包龄与核验基准时刻 | 核验窗口 `2026-12-23` 至 `2026-12-24`（UTC+8）；统一包龄计算基准点 **`2026-12-24T00:43:52+08:00`**（UTC `2026-12-23T16:43:52Z`） | 下表所有“包龄（小时）”均按该基准时刻计算，便于复核 24 小时供应链冷静期 |
| Node.js / npm | `v24.22.3` / `11.19.1`（`D:\.nodejs\npm.exe`） | npm 全局 registry 为 `https://registry.npmmirror.com`（镜像无 audit 接口）；**未改全局配置**，审计时显式传 `--registry=https://registry.npmjs.org` |
| pnpm | `12.23.0`（`D:\.nodejs\pnpm.exe`，shim `D:\.shim\pnpm.exe`） | 供应链冷静期配置 `minimumReleaseAge: 1440`（分钟 = 24 小时），构建脚本白名单 `allowBuilds: { esbuild: true }` |
| Python / pip | CPython `3.13.12`（`C:\Program Files\Python313\python.exe`）/ `pip 26.2.1` | `uv` 全局 index 为 `https://mirrors.aliyun.com/pypi/simple/`，pip 全局 index 为清华镜像；`uv.lock` 记录包来源与哈希，漏洞库查询由 `pip-audit` 走官方漏洞数据 |
| uv / uvx | `0.13.5`（`C:\Users\Yoy\.local\bin\uv.exe`） | 后端锁定与同步工具，`uv lock` + `uv sync --frozen` |
| 审计工具 | `uvx pip-audit==2.10.1`（隔离运行）、`pnpm audit`（pnpm 12.23.0 内置） | `pip-audit` 不安装进项目依赖；前端审计显式指定官方 npm registry |

### 1.3 依赖变更门控通用属性（本节全部候选共用）

- **变更前版本**：无（新项目首轮建立依赖基线，`web/` 与 `server/` 此前无清单与锁文件）。
- **预发行与撤回核对**：下方所有选定的 npm 与 Python 版本均为正式发行版本（Python 版本号不含 `a`/`b`/`rc`/`.dev` 等 PEP 440 预发行标识；npm 版本号无 `-alpha`/`-beta`/`-rc` 预发布后缀）；经 `npm view deprecated` 核对**均无 `deprecated` 标记**，经 PyPI JSON 核对**所有发行文件 `yanked=False`**（未撤回）。
- **PyPI Trove `Development Status` 分类器说明（重要事实）**：PyPI 元数据中 `fastapi 0.168.4`、`uvicorn 0.58.0`、`httpx 0.29.0` 的 Trove 分类器标为 `4 - Beta`，`starlette 1.11.2`、`httpcore 1.0.9`、`h11 0.16.0` 的 Trove 分类器历史遗留标为 `3 - Alpha`（上游多年未更新 Trove 分类器字符串）。按 PEP 440 版本语义它们全部是**正式 final 发行版**而非预发布包（非 `1.0a1`），且 FastAPI/Starlette/httpx/httpcore/h11 为 Python Web 生态事实标准栈、下载量与生态集成度极高；我们没有仅凭 Trove 标签做判断，而是用本项目 51 项安全/协议实测、ASGI 契约测试、`ruff`/`mypy --strict` 与 `pip-audit` 0 漏洞结果验证其实际可用性。Trove 分类器值在下表逐行如实列出，不隐瞒。
- **许可证政策**：只选允许本地/商业/闭源使用的宽松许可证（`MIT`、`Apache-2.0`、`BSD-3-Clause`、`ISC`、`PSFL`、`MPL-2.0`（文件级弱 copyleft，作为库引用或按 `MPL-2.0 OR Apache-2.0` 选 Apache-2.0 分支均无传染）以及 Python 软件基金会许可证 `PSF-2.0`）。无 GPL/AGPL 强 copyleft 依赖进入生产运行时；`jszip` 因 `MIT OR GPL-3.0-or-later` 双许可且有更轻纯 MIT 替代 `fflate` 而未选。
- **供应链冷静期（24 小时）**：前端 `minimumReleaseAge: 1440` 在**零 `minimumReleaseAgeExclude` 豁免**下解析安装成功；下方逐个核对全部 36 个选定直接 npm 依赖在核验基准时刻的包龄**均 >24 小时**（最年轻的是 `@codemirror/view@6.44.4` 32.9 小时）。后端虽然 `uv` 未配置 `exclude-newer`（如需额外硬防线可在 5D `pyproject.toml` 增加 `[tool.uv] exclude-newer` 固定时间戳并锁入 `uv.lock`），本批次全部直接 Python 依赖在基准时刻包龄也**均 >24 小时**（最年轻的是 `fastapi==0.168.4` 50.1 小时）。

## 2. 选定直接依赖精确版本清单（声明即锁定精确版本）

> 5C/5D 在工作区初始化 `package.json` 与 `pyproject.toml` 时，**依赖与 devDependencies 全部写精确版本（不带 `^` 或 `~`）**，完整传递依赖由 `pnpm-lock.yaml` 与 `uv.lock` 锁定。

### 2.1 前端 `dependencies`（22 项，`tailwindcss` 调整至 `devDependencies` 后）

| 包名 | 声明与解析精确版本 | 许可证 | 发布时间（UTC ISO） | 基准时刻包龄 | npm 支持/维护状态与运行时要求 | 选择理由（关联 P0 与 ADR） |
|------|--------------------|--------|---------------------|--------------|-------------------------------|----------------------------|
| `react` | `19.3.1` | MIT | `2026-10-14T16:47:15Z` | 1679.9h | 无弃用，正常维护；引擎要求覆盖 Node 24 | 视图组件框架，函数组件+Hooks 生态成熟；与纯 TS 核心解耦（ADR-001） |
| `react-dom` | `19.3.1` | MIT | `2026-10-14T16:49:10Z` | 1679.9h | 与 `react` 严格同版本配对 | React DOM 渲染器；`createRoot` 挂载单页工作台 |
| `turndown` | `7.2.5` | MIT | `2026-11-04T11:58:37Z` | 1180.8h | 无弃用，维护正常；`engines.node >=18` | PRD 指定核心 HTML→Markdown 引擎，提供浏览器原生 ESM 构建无需 DOM shim；`7.2.5` 与步骤 1-2/3 spike 一致 |
| `turndown-plugin-gfm` | `1.0.2` | MIT | `2018-05-11T11:05:40Z`（`time["1.0.2"]` 字段） | 75557.6h | 无弃用；发布多年、插件接口稳定 | PRD 指定 GFM 扩展；实测 `tables`/`taskListItems` 可用，删除线与表格转义缺陷用自研规则定点替代（见 5.2 与 5.3） |
| `@mozilla/readability` | `0.6.0` | Apache-2.0 | `2025-03-03T21:50:47Z` | 15834.9h | 无弃用；`engines.node >=14` | PRD P0-5 智能正文提取官方库（Firefox Reader View 独立版）；自带 `index.d.ts` 类型声明 |
| `markdown-it` | `15.2.0` | MIT | `2026-12-21T06:10:18Z` | 58.6h | 无弃用；自带 `markdown-it.d.cts` 类型声明 | 渲染预览与单 HTML 导出解析器；`15.2.0` 满足 24h 冷静期（`15.2.1` 当时 12.9h 被排除） |
| `dompurify` | `3.5.2` | `(MPL-2.0 OR Apache-2.0)`（本项目采用 Apache-2.0 分支） | `2026-12-20T12:00:50Z` | 76.7h | 无弃用；包内自带 TypeScript 类型 | 右栏预览与单 HTML 导出的 HTML 消毒核心（XSS 防线，选 `html` profile 与 hook 强制禁用 checkbox）；**不装 `@types/dompurify`** |
| `yaml` | `2.9.1` | ISC | `2026-09-11T20:30:10Z` | 2468.2h | 无弃用，维护活跃 | YAML Frontmatter 解析与安全序列化（生成 `metadataStyle=frontmatter` 出处头、预览剥离 Frontmatter 解析属性，转义可靠优于手写拼接） |
| `fflate` | `0.8.4` | MIT | `2026-12-07T05:46:00Z` | 395.0h | 无弃用，纯 TS 零依赖 | 前端离线 ZIP（`.md` + `images/`）打包；体积极小、纯 MIT（避开 `JSZip` 双许可）、浏览器与 Node 双兼容 |
| `zod` | `4.6.7` | MIT | `2026-10-12T16:29:37Z` | 1728.2h | 无弃用，v4 现行主线 | `localStorage` 白名单偏好与 API 响应边界校验，防止版本错配或本地存储篡改导致白屏/状态污染 |
| `lucide-react` | `1.94.0` | ISC | `2026-12-17T06:11:32Z` | 154.5h | 无弃用（`1.96.0` 发布仅 10.5h 被排除，选 1.94.0 且为 React 现行 1.x 包） | 工具栏/按钮线性图标，按需 tree-shake 导入，本地 SVG 打包无外部字体 CDN |
| `@radix-ui/react-checkbox` | `1.4.6` | MIT | `2026-12-17T23:29:19Z` | 137.2h | 无弃用，Radix 官方维护 | 内网开关、GFM/正确性开关、设置复选框无头可访问组件（键盘与 aria 内置） |
| `@radix-ui/react-dialog` | `1.3.6` | MIT | `2026-12-17T23:30:19Z` | 137.2h | 无弃用 | `dirty` 覆盖确认、导出选项、帮助弹窗模态框（焦点陷阱与 Esc 关闭可访问性内置） |
| `@radix-ui/react-popover` | `1.4.1` | MIT | `2026-12-17T23:29:54Z` | 137.2h | 无弃用 | 去噪标记原因说明弹层、参数说明卡（点击可展开，不依赖纯 hover） |
| `@radix-ui/react-radio-group` | `1.5.6` | MIT | `2026-12-17T23:30:00Z` | 137.2h | 无弃用 | 内容模式三档、点选双子模式、图片双模式分段选择控件底层（强制单行 + 键盘方向键切换） |
| `@radix-ui/react-select` | `2.5.1` | MIT | `2026-12-17T23:30:02Z` | 137.2h | 无弃用 | 字符编码下拉、出处样式下拉、预设下拉无头选择器 |
| `@radix-ui/react-tooltip` | `1.5.1` | MIT | `2026-12-17T23:30:37Z` | 137.2h | 无弃用 | 图标按钮辅助提示（关键说明仍以常驻文字/可见展开卡为主，满足 PRD 6.2） |
| `@codemirror/commands` | `6.11.2` | MIT | `2026-11-25T10:13:14Z` | 678.5h | 无弃用，CodeMirror 6 核心维护组 | 编辑器快捷键（查找、撤销重做、缩进）显式按需组合，懒加载分包 |
| `@codemirror/lang-html` | `6.4.12` | MIT | `2026-08-04T20:39:38Z` | 3380.1h | 无弃用 | 左栏 `HTML 源码` 只读编辑器 HTML 语法高亮 |
| `@codemirror/lang-markdown` | `6.5.3` | MIT | `2026-11-28T17:41:55Z` | 599.0h | 无弃用 | 右栏 Markdown 源码编辑器语法高亮（GFM 表格/任务列表支持） |
| `@codemirror/state` | `6.7.6` | MIT | `2026-09-22T07:21:29Z` | 2217.4h | 无弃用 | CodeMirror 编辑器状态内核（直接按子包安装避免 meta 包多余扩展） |
| `@codemirror/view` | `6.44.4` | MIT | `2026-12-22T07:51:57Z` | 32.9h | 无弃用 | CodeMirror 视图与行号/高亮视图扩展（包龄 32.9h >24h，零豁免） |

> `turndown-plugin-gfm@1.0.2` 备注：npm 返回的 `time` 字段实测为 `created: 2022-01-26T18:53:11Z`、`modified: 2023-07-27T22:51:03Z`、`1.0.2: 2018-05-11T11:05:40Z`、`1.0.1: 2017-12-19`（版本时间早于 `created` 字段属该包 registry 历史记录元数据现象，此处如实原文记录、不自行改写）；无论按哪个时间戳衡量，该版本发布多年、未弃用、API 稳定，且已用 `turndown@7.2.5` 完成 17 项 Vitest 兼容性实测。npm 无可用 `@types/turndown-plugin-gfm` 包，类型声明自写于 `web/src/types/turndown-plugin-gfm.d.ts`。

### 2.2 前端 `devDependencies`（14 项，含编译期样式框架 `tailwindcss`）

| 包名 | 精确版本 | 许可证 | 发布时间（UTC ISO） | 基准时刻包龄 | 支持状态 / peer 兼容 | 选择理由 |
|------|----------|--------|---------------------|--------------|----------------------|----------|
| `tailwindcss` | `4.3.5` | MIT | `2026-11-06T15:16:02Z` | 1129.5h | 无弃用，Tailwind v4 现行稳定线 | 原子化样式，精确还原 PRD 6.2 浅色开发者工具基调与紧凑单行控件，无运行时 CSS-in-JS 开销 |
| `vite` | `7.3.8` | MIT | `2026-11-09T11:01:58Z` | 1061.7h | 无弃用；Rollup/esbuild 成熟构建线（未选发布 2.3 天的新架构 `8.4.5`） | 开发 HMR、`strictPort` 代理与生产构建；`manifest: true` 供首屏体积核对 |
| `@vitejs/plugin-react` | `5.2.0` | MIT | `2026-03-12T14:27:45Z` | 6866.3h | peer `vite` 允许 `^4.2.0`、`^5.0.0`、`^6.0.0`、`^7.0.0`、`^8.0.0`；engines `node` 允许 `^20.19.0` 或 `>=22.12.0`（本机 Node 24.22.3 满足） | React JSX/Fast Refresh 插件，与 Vite 7 实测构建 exit 0 |
| `@tailwindcss/vite` | `4.3.5` | MIT | `2026-11-06T15:16:27Z` | 1129.5h | 与 `tailwindcss@4.3.5` 严格同版本 | Tailwind v4 官方 Vite 集成插件（替代旧 PostCSS 链，配置更少） |
| `typescript` | `5.9.3` | Apache-2.0 | `2025-09-30T21:19:38Z` | 10771.4h | TS 5 系列成熟稳定末版；被 `typescript-eslint@8.77.0` peer 明确支持（`>=4.8.4 <6.1.0`） | 满足 TS 严格类型与全部 lint/测试工具链兼容；排除 `typescript@7.1.2`（原生 TS 7 超出 `typescript-eslint` peer `<6.1.0` 范围） |
| `@types/node` | `24.19.5` | MIT | `2026-12-10T11:36:44Z` | 317.1h | 与 Node 24 对齐 | 配置文件（`vite.config.ts`）与测试脚本 Node 类型 |
| `@types/react` | `19.3.4` | MIT | `2026-12-14T16:42:26Z` | 216.0h | 对应 React 19.3 类型 | React 组件与 Hooks 类型 |
| `@types/react-dom` | `19.3.0` | MIT | `2026-09-09T18:07:51Z` | 2518.6h | 对应 React DOM 19.3 类型 | `createRoot` 等 DOM API 类型 |
| `@types/turndown` | `5.0.6` | MIT | `2025-10-26T17:33:30Z` | 10151.2h | 无弃用（DefinitelyTyped） | `turndown@7.x` 自带类型不完整处的补充类型声明（`TurndownService` 与 Options） |
| `eslint` | `10.17.0` | MIT | `2026-12-11T19:40:36Z` | 285.1h | 无弃用（旧 `9.39.5` 已被官方标 deprecated） | ESLint 10 flat config 代码静态检查 |
| `@eslint/js` | `10.0.1` | MIT | `2026-02-06T22:34:56Z` | 7674.1h | 与 `eslint` 10 配套 | `js.configs.recommended` 基础规则集 |
| `typescript-eslint` | `8.77.0` | MIT | `2026-12-21T17:06:20Z` | 47.6h | peer `eslint` 允许 `^8.57.0`、`^9.0.0` 或 `^10.0.0`，`typescript` 允许 `>=4.8.4` 且 `低于 6.1.0`；包龄 47.6h（超过 24h） | TS 源码 lint 解析与规则，兼容 `eslint 10` + `TS 5.9`（实测 `eslint .` exit 0） |
| `vitest` | `5.1.2` | MIT | `2026-11-25T11:52:10Z` | 676.9h | peer `vite` 允许 `^6.4.0`、`^7.0.0` 或 `^8.0.0`，`jsdom` 允许 `*`；engines `node` 允许 `^22.12.0`、`^24.0.0` 或 `>=26.0.0` | 前端纯 TS 流水线/规则/元数据/图片词法替换/ZIP 单元测试运行器（实测 17/17 通过） |
| `jsdom` | `31.3.0` | MIT | `2026-12-13T09:27:39Z` | 247.3h | MIT；peer of vitest 允许 `*` | **仅 devDependencies 用于 Vitest DOM 环境测试**；严禁 import 进 `web/src` 运行时模块，生产包不得包含 jsdom（已在步骤 3 `core-probe` 通过 manifest 验证产物中无 jsdom） |

### 2.3 后端 Python 生产依赖（8 项直接依赖）

| 包名 | 声明与锁定版本 | 许可证（wheel METADATA） | 上传时间（UTC ISO） | 基准时刻包龄 | `Requires-Python` / 支持状态（PyPI JSON 实测） | 选择理由 |
|------|----------------|--------------------------|---------------------|--------------|-----------------------------------------------|----------|
| `fastapi` | `0.168.4` | MIT | `2026-12-21T14:34:55Z` | 50.1h | `>=3.11`；正式 final 发行，`yanked=False`，无弃用；Trove `4 - Beta`（见 1.3 说明） | 轻量 ASGI 框架，Pydantic v2 请求/响应模型校验、`UploadFile` 流式与 `lifespan` 内置，自带 OpenAPI 文档；不加 `[standard]` extra 避免多余 CLI/遥测导出器 |
| `uvicorn` | `0.58.0` | BSD-3-Clause | `2026-12-16T10:15:26Z` | 174.5h | `>=3.11`；final，`yanked=False`；Trove `4 - Beta` | ASGI 服务器，支持 `--reload` 并自动优先使用 `watchfiles` |
| `watchfiles` | `1.3.0` | MIT | `2026-09-21T09:08:13Z` | 2239.6h | `>=3.10`；`5 - Production/Stable`，`yanked=False` | Windows 下可靠文件监听重载后端（规避 StatReload 漏检 EXP-20261022-1815-006） |
| `httpx` | `0.29.0` | BSD-3-Clause | `2026-11-26T15:58:35Z` | 648.8h | `>=3.10`；final，`yanked=False`；Trove `4 - Beta` | 异步流式 HTTP 客户端，支持自定义 `AsyncHTTPTransport`/`httpcore` 连接后端以固定已验证 IP 连接；同时用 `ASGITransport` 做测试 |
| `python-multipart` | `0.0.37` | Apache-2.0 | `2026-12-18T14:58:25Z` | 121.8h | `>=3.11`；`5 - Production/Stable`，`yanked=False` | FastAPI `multipart/form-data` 文件上传与表单字段解析必需库 |
| `charset-normalizer` | `3.5.3` | MIT | `2026-11-23T02:43:14Z` | 734.0h | `>=3.7`；`5 - Production/Stable`，`yanked=False` | 无 BOM/无 meta/无 HTTP charset 时的编码统计兜底（BOM→meta→HTTP charset→UTF-8/GB18030/Big5 严格解码优先于统计猜测） |
| `pydantic-settings` | `2.16.4` | MIT | `2026-12-03T10:48:59Z` | 485.9h | `>=3.11`；`5 - Production/Stable`，`yanked=False` | `W2M_*` 环境变量配置模型加载、类型与范围校验 |
| `defusedxml` | `0.7.1` | PSFL（Python Software Foundation License） | `2021-03-08T10:59:24Z` | 50789.7h | `>=2.7`（兼容 3.13，实测 `uv sync` 与 51 项 spike 含 SVG 解析通过）；`5 - Production/Stable`，`yanked=False` | SVG XML 解析禁用 DTD/实体（`forbid_dtd=True`），防 XXE / Billion Laughs 实体炸弹，避免标准库 `xml.etree` 直接解析不可信 SVG |

### 2.4 后端 Python 开发依赖（4 项直接依赖）

| 包名 | 精确版本 | 许可证 | 上传时间（UTC ISO） | `Requires-Python` / 支持状态 | 选择理由与实测结果 |
|------|----------|--------|---------------------|------------------------------|--------------------|
| `pytest` | `9.2.0` | MIT | `2026-10-27T21:30:19Z` | `>=3.10`；`6 - Mature`，`yanked=False` | 后端单元、安全与契约测试框架（`testpaths = ["tests"]`） |
| `pytest-asyncio` | `1.5.0` | Apache-2.0 | `2026-11-12T16:35:48Z` | `>=3.10`；`5 - Production/Stable`，`yanked=False` | 支持 `async def test_` 用例；配置 `asyncio_mode = "strict"`、`asyncio_default_fixture_loop_scope = "function"` 且异步 fixture 用 `@pytest_asyncio.fixture` 后实测 `-W error::DeprecationWarning` 零告警通过 |
| `ruff` | `0.17.8` | MIT | `2026-12-17T17:06:41Z` | `>=3.7`；`5 - Production/Stable`，`yanked=False` | 极速 lint + import 排序（`lint.select` 含 `E/F/I/UP/B/ASYNC/S`；FastAPI `extend-immutable-calls` 与测试 `S101` 忽略已实测生效） |
| `mypy` | `2.5.0` | MIT | `2026-12-16T15:47:48Z` | `>=3.10`；`5 - Production/Stable`，`yanked=False` | 严格静态类型检查（`strict = true`、`python_version = "3.13"`） |

### 2.5 关键传递依赖（锁文件解析所得，非直接声明，供审计与契约风险追踪）

| 包名（Python） | 解析锁定版本 | 许可证 | 被谁引入与兼容性要点 |
|----------------|--------------|--------|----------------------|
| `starlette` | `1.11.2` | BSD-3-Clause | FastAPI `>=1.6.0` 解析到 `1.11.2`（2026-12-19 发布，`yanked=False`，Trove 分类器 `3 - Alpha` 见 1.3 说明）。**注意**：Starlette 1.11 的 `TestClient` 提示使用 `httpx2`，本项目**完全不用 `TestClient`**，测试统一用 `httpx.AsyncClient(transport=httpx.ASGITransport(app=app))`，已在 spike 中实测无弃用告警 |
| `pydantic` / `pydantic-core` | `2.14.4` / `2.50.5` | MIT | FastAPI 与 pydantic-settings 核心模型层；支持 `alias_generator`、`populate_by_name`、`serialize_by_alias` |
| `httpcore` | `1.0.9` | BSD-3-Clause | `httpx` 底层 HTTP 传输池（`http1=True, http2=False`），其 `AsyncConnectionPool` 支持公开参数 `network_backend=`；`_async/connection.py` 的 `start_tls` 使用原 `origin.host` 作为 SNI 默认值（已在 `1.0.9` 源码核对 + 自签 CA 实测） |
| `h11` | `0.16.0` | MIT | `httpcore`/`uvicorn` HTTP/1.1 协议状态机（未启用 h2，因为不需要 HTTP/2 额外 `h2` 包，减少依赖面） |
| `anyio` | `4.16.0` | MIT | 异步任务/超时取消作用域与 `httpcore` 默认后端 `AnyIOBackend` 基础 |
| `opentelemetry-api` | `1.46.2` | Apache-2.0 | FastAPI `0.168.4` **基础包直接依赖**带入的 API 包（非 SDK、非 OTLP 导出器，不主动配置 exporter 则不向外发送任何遥测数据；锁文件含 `opentelemetry-api` 属正常解析结果，已在漏洞审计覆盖内） |
| `certifi` | `2026.11.20` | MPL-2.0 | `httpx` 默认 CA 根证书包（TLS 证书链验证默认开启，严禁为省事设 `verify=False`） |
| `typing-extensions` / `typing-inspection` / `annotated-doc` / `annotated-types` / `idna` / `click` / `python-dotenv` | 分别为 `4.16.0` / `0.4.5` / `0.0.7` / `0.8.0` / `3.22` / `8.5.1` / `1.2.4` | 分别为 MIT / MIT / MIT / MIT / BSD-3-Clause / BSD-3-Clause / BSD-3-Clause | 生产锁定依赖图的组成项（完整 23 项见 4.1）；全部包含在 `pip-audit` 生产环境审计内，0 已知漏洞 |

- **spike 专用但明确不进项目依赖的包**：`cryptography`（`51.0.1`，以及其传递的 `cffi`/`pycparser`）在步骤 3 spike 的 `server/pyproject.toml` dev 组中临时安装，**仅用于生成自签 CA 测试证书验证固定 IP 的 HTTPS SNI 与证书校验**，正式 `server/pyproject.toml` **不包含 `cryptography`**。为保证最终项目依赖清单本身也有精确锁与审计证据，我们在 `$env:TEMP\w2m-final-lockcheck` 按**不含 `cryptography` 的最终 8 生产 + 4 开发精确依赖**重新执行了完整的 `uv lock` → `uv sync --frozen` → `pip-audit`（见 4.1 节）。
- **jsdom 的传递依赖隔离**：`jsdom@31.3.0` 只在 `devDependencies` 中供测试使用；`fe-react-tw` 的 `vite build` 产物 manifest 中不包含 jsdom 代码（生产包只由 `src` 入口及其动态 import 组成，测试文件 `*.test.ts(x)` 不被 Vite 入口引用）。

## 3. 候选方案对比矩阵与排除版本记录

### 3.1 前端框架与 UI 方案候选对比（全部经实测构建与审计，非纸面估算）

测试方法：5 组候选在相同机器、相同 Node/pnpm 版本下，各自包含同样的核心转换栈（Turndown + GFM + Readability + markdown-it + DOMPurify + yaml + fflate + zod）及一套代表性 UI 组件挂载（分段控件、下拉、弹窗、复选框、提示），并挂一个动态 `import()` 懒加载的 CodeMirror 6 模块；用 `vite@7.3.8` 开启 `build.manifest = true` 构建，按 `manifest.json` 从 `isEntry` 静态闭包（含静态 `imports` 的 JS/CSS）与 `isDynamicEntry` 懒加载闭包分别计算 `zlib.compress(data, 9)` 字节数（该数值与浏览器 gzip 传输大小等价量级，略小于 brotli 或相近）；在 `strict: true`、`skipLibCheck: true` 下执行 `tsc`/`vue-tsc`，并执行 `pnpm audit --registry=https://registry.npmjs.org`。全部结果于 2026-12-24 00:48–00:49 重新复跑确认（日志 `$env:TEMP\w2m-step3-reverify.log`）：

| 候选组目录（隔离目录 `fe-candidates/`） | 技术组合 | 首屏 JS gzip | 首屏 CSS gzip | 首屏合计 gzip（预算 ≤800 KB） | 懒加载分包 gzip | `vite build` | `tsc`/`vue-tsc` | `pnpm audit` | `minimumReleaseAge` 零豁免 | 评估结论 |
|---|---|---|---|---|---|---|---|---|---|---|
| `fe-react-tw`（**选定推荐**） | React 19.3.1 + Radix UI Primitives + Tailwind 4.3.5 + lucide-react 1.94.0 | 245.3 KB | 3.2 KB | **248.5 KB** | 172.0 KB | 通过（exit 0） | 通过（exit 0） | 0 漏洞（exit 0） | 是（`1440`，无 `minimumReleaseAgeExclude`） | **推荐**：体积远低于预算；无头原语可精确还原 Linear/VS Code 风分段控件、浮层、抽屉、徽标；Tailwind 原子类无运行时样式开销；自定义点选/覆盖层与 TS 纯核心衔接直接 |
| `fe-react-antd` | React 19.3.1 + Ant Design `6.7.4` | 342.5 KB | 0.0 KB（运行时样式注入） | 342.5 KB | 172.0 KB | 通过 | 通过 | 0 漏洞 | 是 | 备选：比选定方案首屏多 94 KB，默认中后台视觉风格定制成本高于 Radix+Tailwind，但完全可用 |
| `fe-vue-tw` | Vue `3.5.48` + Reka UI `2.12.0` + Tailwind 4.3.5 | 203.6 KB | 3.2 KB | **206.8 KB** | 174.9 KB | 通过 | 通过（`vue-tsc`） | 0 漏洞 | 是 | 有力备选：体积最小（比选定方案小 41.7 KB），生态成熟；未优先选是因为 Agent 对纯 TS 控制器 + React JSX 组合的类型收敛更直接且图标包生态已核对（`lucide-vue`/`lucide-vue-next` 均已 deprecated，Vue 现行为 `@lucide/vue`）；若用户在验收时偏好 Vue 可切换 |
| `fe-vue-element` | Vue `3.5.48` + Element Plus `2.14.10` | 239.5 KB | 47.2 KB | 286.7 KB | 172.0 KB | 通过 | 通过（`skipLibCheck: true`） | 0 漏洞 | 是 | 不推荐：CSS 体积大（47.2 KB 全量样式），传统企业表单风格与本工具紧凑双栏对比台不符；其依赖链中第三方 `.d.ts` 内部交叉引用在 `skipLibCheck: false` 下报错 |
| `fe-vue-naive` | Vue `3.5.48` + Naive UI `2.45.3` | 257.0 KB | 0.0 KB | 257.0 KB | 172.0 KB | 通过 | 通过（`vue-tsc`） | 0 漏洞 | 是 | 备选：体积接近选定方案，但引入完整主题运行时，不如 Radix + Tailwind 对自定义开发者工具风格轻量可控 |

- **关于 `skipLibCheck` 的透明说明**：在 `fe-react-tw` 上 `skipLibCheck: true` 下 `tsc --noEmit` 通过；前端纯转换/流水线核心原型（`core-probe`，不含 UI 第三方库 `.d.ts` 交叉引用）在 **`skipLibCheck: false`** 下同样 `tsc --noEmit`（`strict: true`、`noUnusedLocals: true`）**exit 0**。项目 `web/tsconfig.json` 采用 `skipLibCheck: true`（业界标准，避免第三方 `.d.ts` 间如 DOM 新类型或内部依赖引用冲突阻断构建），项目自身所有 `.ts/.tsx` 源码仍在 `strict: true` 下全量检查；核心纯 TS 模块额外保持可独立在 `skipLibCheck: false` 下编译的高类型质量标准。
- **UI 库与框架选型属于默认策略/自主空间而非用户已锁定项**：PRD 只锁定了 TypeScript（用户已确认）与 H-5“前端框架与 UI 库留待步骤 3 确认”。用户在步骤 3 选型引导弹窗中跳过了逐项选择，因此上述推荐由 Agent 按约束选定，并作为 `M1-3-r2`「请用户判断」第 1 项提交用户最终确认。

### 3.2 排除/未采用版本与具体依据

| 包与版本 | npm/索引事实（已核实） | 排除或暂不采用理由 | 解除条件（何时可重评） |
|----------|------------------------|--------------------|------------------------|
| `typescript@7.1.2`（npm `latest` 比较对象） | `2026-12-17T21:07:07Z` 发布，Apache-2.0 | `typescript-eslint@8.77.0` 的 `peerDependencies.typescript` 明确为 `">=4.8.4 <6.1.0"`，不支持 TS 7；强行装会触发 peer 冲突或 lint 解析不可用 | 待 `typescript-eslint` 发布正式支持 TypeScript 7 的版本且 peer 范围覆盖，重跑 lint、`tsc`、Vitest 全量回归后再升级 |
| `vite@8.4.5` 与配套 `@vitejs/plugin-react@6.4.0` | `vite@8.4.5` 发布于 `2026-12-21T08:26:27Z`（包龄 56.3h），`plugin-react@6.4.0` 发布于 `2026-12-22T10:20:50Z`（包龄 30.4h） | Vite 8 为 Rolldown（Rust）新架构大版本迁移，刚发布 2.35 天；`plugin-react@6` 插件链依赖 oxc/babel 新组合，距离 24h 冷静期余量小且迁移风险对本地个人工具收益极低。`vite@7.3.8`（Rollup/esbuild 成熟架构）已满足全部构建、代理与产物预算 | 当 Vite 8 生态成熟（发布 >1–2 个月、`plugin-react` 稳定版有充分生产采用且无重大回滚 issue）且确需构建性能提升时，按 major 升级门控做完整候选评估与 CHG/回归 |
| `markdown-it@15.2.1` | 发布于 `2026-12-23T03:47:18Z`，基准时刻包龄 **12.9h**（低于 24 小时冷静期） | 触发 `pnpm` 的 `minimumReleaseAge: 1440` 供应链冷静期。若为其加 `minimumReleaseAgeExclude` 豁免会破坏“零豁免”防线 | 无需特别解除——选择同主线的 `15.2.0`（包龄 58.6h，自带类型声明），API 完全满足需求且零豁免通过审计；后续自然升级（发布超过 24h 后）可按 patch 流程正常升级 |
| `lucide-react@1.96.0` | 发布于 `2026-12-23T06:14:59Z`，基准时刻包龄 **10.5h**（低于 24 小时冷静期） | 同样不足 24 小时冷静期 | 选 `1.94.0`（包龄 154.5h，ISC 许可）满足全部图标需求；后续图标需更新时选发布超过 24h 的版本 |
| `eslint@9.39.5` | 发布于 `2026-07-10T20:41:47Z`，`npm view eslint@9.39.5 deprecated` 返回：`This version is no longer supported. Please see https://eslint.org/version-support for other options.` | 官方已标记弃用/不再支持（规则禁止选已弃用版本） | 永久排除；选受支持的 `eslint@10.17.0` + `@eslint/js@10.0.1`（`typescript-eslint@8.77.0` peer `eslint: ^10.0.0` 明确兼容，实测 lint 通过） |
| `lucide-vue`、`lucide-vue-next` | npm `deprecated` 字段已标记弃用（调研 Vue 图标包时核实） | 已弃用包禁止作为默认选型；Vue 3 当前对应包为 `@lucide/vue` | 若用户选 Vue 框架，图标包用 `@lucide/vue`（届时单独核实其版本/许可证/冷静期，不预写未核实版本号） |
| `codemirror@6.0.2`（meta 聚合包） | 发布于 `2025-06-19T11:48:48Z`，MIT | meta 包默认 `basicSetup` 会打包大量用不到的编辑器扩展（自动补全基础配置、搜索面板全套等）并引入额外依赖，且其自带暗色/默认主题样式与浅色工具风不符；按细分子包（`@codemirror/state`、`view`、`commands`、`lang-html`、`lang-markdown`）安装可精确控制扩展与样式并懒加载 | 保持细分子包方案（`@codemirror/*` 均为 `6.x` 现行维护线） |
| `JSZip`（比较 `3.10.1`） | `3.10.1` 发布于 `2022-08-02`，许可证实测 `(MIT OR GPL-3.0-or-later)` | 双许可含 GPL 选项不如纯 MIT 干净，且打包体积与速度不如 `fflate`（纯 TS 极小） | 固定采用 `fflate@0.8.4`（`zipSync`/`strToU8` 等浏览器纯内存 API 已满足离线 ZIP 生成） |
| `markdown-it-task-lists` 等第三方任务列表渲染插件 | 多年未维护的老旧包，依赖特定 token 改写，与 `markdown-it 15` / DOMPurify 规则叠加成本高 | 不必要的外部供应链面；自写约 20 行 `markdown-it` core rule 即可稳定渲染 `<input type="checkbox" disabled>` 并由 DOMPurify hook 二次强制类型 | 自研规则内聚在 `web/src/core/turndown/` 或渲染适配模块中，无外部包升级负担 |
| 后端无头浏览器（Playwright/Selenium）与 ORM（SQLAlchemy） | 体积庞大、引入浏览器二进制或持久化语义 | 违反 PRD 非目标与“Python 轻量后端、无数据库”硬约束 | 仅在用户后续明确提 P1 变更并经 CHG 批准后另行立项评估 |

## 4. 隔离解析、锁文件与完整依赖图安全审计结果

### 4.1 后端依赖解析与 `pip-audit`（全部真实执行，含退出码）

1. **最终精确依赖集（不含 spike 专用 `cryptography`）的干净锁与审计**：
   - 目录：`$env:TEMP\w2m-final-lockcheck\`（`pyproject.toml` 为 2.3 节 8 个生产精确依赖 + 2.4 节 4 个开发精确依赖，`requires-python = ">=3.13,<3.14"`）。
   - 执行结果：`uv lock` exit `0`；`uv sync --frozen` exit `0`（安装全部 prod+dev 包）；`uv.lock` 中 `[[package]]` **非根包共 36 个**（加根包 `web2md-server` 共 37 个包记录）。这 36 个包为：
     `annotated-doc==0.0.7, annotated-types==0.8.0, anyio==4.16.0, ast-serialize==0.13.1, certifi==2026.11.20, charset-normalizer==3.5.3, click==8.5.1, colorama==0.4.6, defusedxml==0.7.1, fastapi==0.168.4, h11==0.16.0, httpcore==1.0.9, httpx==0.29.0, idna==3.22, iniconfig==2.3.1, librt==0.17.0, mypy==2.5.0, mypy-extensions==1.2.0, opentelemetry-api==1.46.2, packaging==26.4, pathspec==1.1.1, pluggy==1.7.0, pydantic==2.14.4, pydantic-core==2.50.5, pydantic-settings==2.16.4, pygments==2.21.1, pytest==9.2.0, pytest-asyncio==1.5.0, python-dotenv==1.2.4, python-multipart==0.0.37, ruff==0.17.8, starlette==1.11.2, typing-extensions==4.16.0, typing-inspection==0.4.5, uvicorn==0.58.0, watchfiles==1.3.0`。
   - **生产-only 环境漏洞审计（针对 23 个生产包完整依赖图）**：在 `$env:TEMP\w2m-final-prodonly2\` 复用同一 `uv.lock` 执行 `uv sync --frozen --no-dev`（实测输出 `Installed 23 packages`，23 个生产包为 `annotated-doc 0.0.7`、`annotated-types 0.8.0`、`anyio 4.16.0`、`certifi 2026.11.20`、`charset-normalizer 3.5.3`、`click 8.5.1`、`defusedxml 0.7.1`、`fastapi 0.168.4`、`h11 0.16.0`、`httpcore 1.0.9`、`httpx 0.29.0`、`idna 3.22`、`opentelemetry-api 1.46.2`、`pydantic 2.14.4`、`pydantic-core 2.50.5`、`pydantic-settings 2.16.4`、`python-dotenv 1.2.4`、`python-multipart 0.0.37`、`starlette 1.11.2`、`typing-extensions 4.16.0`、`typing-inspection 0.4.5`、`uvicorn 0.58.0`、`watchfiles 1.3.0`）。对该环境的 `.venv/Lib/site-packages` 执行 `uvx pip-audit==2.10.1 --path <site-packages>` → 输出 **`No known vulnerabilities found`**，**退出码 0**（`PROD_ONLY_AUDIT_RC=0`）。
   - **全量环境（生产 + 开发全部安装包）漏洞审计**：对上述 `$env:TEMP\w2m-final-lockcheck\.venv` 全量 site-packages 执行 `uvx pip-audit==2.10.1 --path <site-packages>` → 输出 **`No known vulnerabilities found`**，**退出码 0**（`ALL_VENV_AUDIT_RC=0`）。
   - **一次网络波动失败如实记录**：直接运行 `uvx pip-audit==2.10.1 -r req-prod.txt`（该模式内部调用 pip `--dry-run` 在线下载 wheel 元数据）时，曾因镜像连接中断报 `OSError: Connection broken: IncompleteRead(67313 bytes read, 1083 more expected)` 返回 exit `1`（不是发现漏洞，而是临时虚拟环境内 pip 下载元数据网络中断）。随后改用对已 `uv sync --frozen` 完成的实际锁定安装环境执行 `pip-audit --path`（基于已安装 `.dist-info` METADATA 解析依赖关系并查询漏洞库，无需再跑 pip 下载），在生产 23 包环境及全量环境均干净通过（exit 0，0 漏洞）。5D 后每次更新 `uv.lock` 也优先采用“`uv sync --frozen` 后 `--path` 审计实际环境（或加 `--no-deps` 场景外的锁定图核对）”并保留 `-r` 重试选项。

2. **含 spike `cryptography` 的最初 spike 环境核对**：`$env:TEMP\w2m-arch-spike\server\` 中 `uv.lock` 共 37 个非根包（比最终多 `cryptography 51.0.1`、`cffi 2.1.1`、`pycparser 3.12`，不含/或重叠项略有差异，完整以 `uv.lock` 为准），此前对 `req-prod.txt` 运行 `pip-audit` 同样为 0 已知漏洞。本文档以**不含 `cryptography` 的 4.1 最终精确依赖审计结果**作为交付依据。

### 4.2 前端依赖解析、`minimumReleaseAge` 与 `pnpm audit`

- **配置**：所有前端候选目录 `pnpm-workspace.yaml` 内容均为：
  ```yaml
  minimumReleaseAge: 1440
  allowBuilds:
    esbuild: true
  ```
  全部候选**均无 `minimumReleaseAgeExclude` 字段**（复跑脚本已读取 `pnpm-workspace.yaml` 验证 `has_minimumReleaseAgeExclude=False`、`has_minimumReleaseAge_1440=True`）。
- **锁文件解析结果**：`fe-react-tw/pnpm-lock.yaml` 正文项目段（第二 YAML 文档，`lockfileVersion: '9.0'`）包含 **368** 个包条目（含所有平台的 optionalDependencies 原生二进制候选条目；pnpm 安装时只按当前平台拉取对应可选项）。说明：由于 `package.json` 设置了 `"packageManager": "pnpm@12.23.0"`，pnpm 12 的版本自管理会在 `pnpm-lock.yaml` 文件顶部额外写入一段由 `---` 分隔的 pnpm 自身包管理器锁文档（17 个 `@pnpm/exe.*` 平台包条目），随后第二段才是应用项目的 `packages:`/`snapshots:` 锁。`pnpm install --frozen-lockfile`、`vite build`、`vitest run` 与 `pnpm audit` 对该格式全部实测通过；若 5C 发现特定工具不兼容多文档 YAML 锁，可在 `pnpm-workspace.yaml` 关闭 pnpm 版本自管理（另行实测验证后更新），当前以实测通过的默认行为为准。
- **漏洞审计结果**（`pnpm audit --registry=https://registry.npmjs.org`，因本机全局 npmmirror 无 audit 接口，显式指定官方源）：
  - 2026-12-24 00:48–00:49 复跑：选定组 `fe-react-tw`、其余 4 组候选 `fe-react-antd`、`fe-vue-tw`、`fe-vue-element`、`fe-vue-naive` 以及纯核心原型 `core-probe` **6 组全部 exit 0，输出 `No known vulnerabilities found`**（0 已知漏洞）。审计覆盖锁文件解析出的完整依赖图（含 devDependencies，而非只审计生产子集）。

## 5. 功能兼容性、性能与真实浏览器验证矩阵

### 5.1 后端安全与解析 Spike（51 项自动化断言，2026-12-24 复跑通过）

- 运行方式：在 `$env:TEMP\w2m-arch-spike\server\` 执行 `uv run --frozen python spike_backend.py`（脚本顶层顺序执行 `asyncio.run(run_httpx_spikes())`、编码/MHTML/ZIP/魔数/SVG 同步断言与 `asyncio.run(run_api_spikes())`）。
- 实测结果：**退出码 `0`**，控制台输出 `ALL 51 BACKEND SPIKE CHECKS PASSED`；日志统计 `[PASS]` 行 **51** 条、`[FAIL]` 行 **0** 条。完整日志保存在 `$env:TEMP\w2m-spike-backend-run.log`（复跑时生成的临时本机测试服务使用 `18231`/`18232` 端口并在 `finally` 中停止，自签 CA 证书仅写入临时目录用于 TLS 验证）。
- 51 项覆盖范围（与 5D 正式 Pytest 用例迁移清单一一对应）：
  - **IP 与 SSRF 策略**：公网 IP 放行；`127.0.0.1`、`::1` 默认拦截与 `allowPrivate=true` 放行；`192.168.x.x`、`10.x`、`172.16.x`、IPv6 ULA `fc00::/7`、CGNAT `100.64.x.x` 按开关放行/拦截；`169.254.169.254` 与 `fe80::1` 在 `allowPrivate=true` 下仍恒拒；`0.0.0.0`/`::`、组播、IPv4-mapped IPv6（`::ffff:127.0.0.1` 在开关关/开下的解包判定）边界；`http://trusted@127.0.0.1` userinfo 混淆（按真实 host 拦截或直接拒绝）；十进制 `2130706433`、十六进制 `0x7f000001`、短写 `127.1` 解析后按回环拦截（且本机临时 HTTP 服务监听计数器证实**零 TCP 请求到达**）；前导零八进制 `0177.0.0.1` 被 URL 解析拒绝映射 `INVALID_URL`；`file://`、`ftp://`、`javascript:` 拒绝；域名解析失败（`socket.gaierror`）在连接前转为 `DNS_FAILED`/`DNS_RESOLVE_FAILED`（自定义 `network_backend` 异常包装验证）。
  - **固定 IP 连接与 TLS SNI/Host 保留**：自建 CA 与 `CN/SAN=fake-tls.example` 自签证书 HTTPS 服务监听 `127.0.0.1:18232`，客户端请求 `https://fake-tls.example:18232/secure` 通过自定义 resolver 解析到 `127.0.0.1` 并固定该 IP 连接：返回 `200`，服务端实测收到 SNI 为 `fake-tls.example`、`Host` 头为 `fake-tls.example:18232`，且客户端正常完成证书链与域名验证（证明“连接固定到已验证 IP 的同时保留原域名 SNI 与 Host”可行）。
  - **手动重定向**：相对 `Location` 解析正确；≤5 跳正常跟随；连续 >5 跳返回重定向超限错误；第一跳公网/本机映射重定向到内网地址时逐跳 SSRF 拦截（`REDIRECT_SSRF_BLOCKED`）；`allowPrivate` 开关整条链一致；`trust_env=False` 不读环境代理。
  - **编码嗅探**：UTF-8 无 BOM 直接解码；UTF-8 BOM 剥离；UTF-16 BOM；`<meta charset>` 提取；HTTP `Content-Type` charset；无声明 GBK 中文严格解码自动回退 `gb18030` 无乱码；手动 `forcedCharset` 优先与失败报错路径。
  - **MHTML 解析**：`email` policy 默认解析 quoted-printable HTML 与 base64 图片部件；`Content-Location` 绝对化基准与 `cid:`（带/不带尖括号）多别名索引；非 HTML 部件分离与内嵌图片字节提取。
  - **ZIP 安全解包**：正常多层目录 HTML 定位与 `_files` 资源收集；`../../evil.html` 路径穿越拒绝且磁盘无越界文件；符号链接属性位与加密标志位拒绝；伪造 `ZipInfo.file_size` 小值而真实内容超限时按流式字节计数中止（实测在约 50.26MB 处中止并清理临时目录，Python `zipfile` 对伪造头抛 `BadZipFile` 亦被捕获映射业务错误）；无 HTML 条目返回明确错误。
  - **图片魔数与 SVG 安全**：JPEG/PNG/GIF/WebP/BMP/AVIF/ICO 头识别与扩展名映射；HTTP 200 但内容为 HTML（带/不带 BOM）判非图片拒绝写盘；安全简单 SVG 白名单清洗重序列化通过；含 `<script>`、`onload=`、`javascript:`、`<foreignobject>`、`<!DOCTYPE`/`<!ENTITY` 的 SVG 全部拒绝。
  - **FastAPI 接口与静态托管契约**：`httpx.AsyncClient(transport=httpx.ASGITransport(app=app))`（不依赖 `TestClient`）调用 `/api/v1/health` 200 且返回 `{"status":"ok"}`；multipart `UploadFile` 上传解析正常；JSON 格式错误触发 `RequestValidationError` 统一返回 `422` 且错误体为 `{"error":{"code":"INVALID_PARAMS",...}}` 无堆栈；SPA 路由 fallback 返回 `index.html`；`/api/v1/typo` 返回 JSON 404（不回退 HTML，Windows 反斜杠坑已处理）；静态资源正常返回。

### 5.2 后端质量工具核查与诚实边界记录（重要）

按“复核结果并修正问题”原则，我们在 2026-12-24 00:50 对 spike 目录重新逐项执行了 `ruff` 与 `mypy --strict`（日志 `$env:TEMP\w2m-step3-reverify.log`），结果如实记录如下：

| 核查对象与命令 | 实测结果 | 结论与后续约束 |
|----------------|----------|----------------|
| `pytest -q`（在 `$env:TEMP\w2m-arch-spike\server`） | exit `0`，`11 passed in 0.39s`（其中 `test_ip_policy` 10 个参数化 IP 策略用例 + 1 个 `httpx.ASGITransport` health 用例）；stderr 有一条 `PytestDeprecationWarning: asyncio_default_fixture_loop_scope is unset`（因 spike 目录的 `pytest.ini` 未写该选项） | spike 测试全通过；**正式项目 `pyproject.toml` 必须配置 `asyncio_mode = "strict"` 与 `asyncio_default_fixture_loop_scope = "function"`**，且异步 fixture 用 `@pytest_asyncio.fixture`——此组合已在 `$env:TEMP\w2m-ruff-cfg-check` 用 `-W error::DeprecationWarning` 实测 **exit 0 零警告** |
| `ruff check ip_policy.py` | exit `0`（`All checks passed!`） | 核心 IP 策略纯模块 `ip_policy.py` lint 全过 |
| `mypy --strict ip_policy.py` | exit `0`（`Success: no issues found in 1 source file`） | 核心 IP 策略纯模块严格类型检查通过 |
| `ruff check .`（针对全部 spike 草稿文件，含 `spike_backend.py` 与 `idle_app.py`） | exit `1`：`spike_backend.py` 有 22 项问题（如 `B008` 参数默认 `File(...)` 调用、未排序/未用 import 等），`idle_app.py` 有 1 项 import 格式问题 | **如实披露，不虚报“全目录 ruff 通过”**：`spike_backend.py`/`idle_app.py` 是一次性探索草稿而非交付代码，未按生产规范整理，不计入质量通过范围；正式代码门禁见下方配置基线 |
| `mypy --strict ip_policy.py spike_backend.py` | exit `1`：`ip_policy.py` 0 错误；`spike_backend.py` 有 32 项（路由函数缺少参数/返回值注解、`no-untyped-def`、`no-any-return` 等草稿省略类型标注问题）；`idle_app.py` 亦缺 `-> dict` 返回注解 | 同样属一次性草稿未写类型注解所致；正式 `server/app` 代码必须在 `mypy --strict` 下 **exit 0** 才允许通过 5D 验收 |

- **正式后端质量配置基线（已在隔离目录实测通过，直接作为 `server/pyproject.toml` 配置契约）**：
  - 在 `$env:TEMP\w2m-ruff-cfg-check` 用生产依赖环境中的 `ruff 0.17.8` 与 `mypy 2.5.0` 实测了带完整类型注解的 FastAPI 路由示例 `api.py` 与测试示例 `tests/test_sample.py`：在包工作目录下运行 `ruff check .` 与 `mypy`（strict）全部 **exit 0**，`pytest` 带 `-W error::DeprecationWarning` **exit 0**。
  - 固定配置内容：
    - `[tool.ruff] target-version = "py313"`，`[tool.ruff.lint] select = ["E", "F", "I", "UP", "B", "ASYNC", "S"]`；
    - `[tool.ruff.lint.flake8-bugbear] extend-immutable-calls = ["fastapi.Depends", "fastapi.File", "fastapi.Form", "fastapi.Query", "fastapi.Path", "fastapi.Header", "fastapi.Cookie", "fastapi.Body", "fastapi.Security"]`（解决 FastAPI 依赖注入/文件参数标准写法触发 `B008` 的已知冲突，**不粗暴全局关闭 `B008`**）；
    - `[tool.ruff.lint.per-file-ignores]` 中 `"tests/**" = ["S101"]`（pytest 断言允许；注意从包工作目录 `server/` 执行 `ruff check .`，使相对 glob 正确匹配，跨目录绝对路径调用时可用 `"**/tests/**"`）；
    - `[tool.pytest.ini_options]` `testpaths = ["tests"]`、`asyncio_mode = "strict"`、`asyncio_default_fixture_loop_scope = "function"`；`asyncio` 异步 fixture 统一写 `@pytest_asyncio.fixture`（`strict` 模式下 `@pytest.fixture` 标注的 async fixture 不会被识别为异步 fixture——实测验证结论）；
    - `[tool.mypy]` `python_version = "3.13"`、`strict = true`；所有 `async def` 路由与服务函数显式标注参数与返回类型（如 `-> JSONResponse` / `-> FetchResponse`）。

### 5.3 前端核心原型功能与质量验证（`core-probe` 与 `fe-react-tw`）

2026-12-24 00:48 复跑（日志 `$env:TEMP\w2m-step3-reverify.log`）：

| 验证项 | 命令与环境 | 实测结果 |
|--------|------------|----------|
| 严格类型检查（核心纯 TS 原型） | `core-probe`：`pnpm exec tsc --noEmit -p tsconfig.json`（`strict: true`、`noUnusedLocals: true`、`noUnusedParameters: true`、**`skipLibCheck: false`**） | **exit 0** |
| 核心转换流水线与正确性规则单元测试 | `core-probe`：`pnpm exec vitest run`（Vitest `5.1.2`，jsdom 测试环境） | **17/17 通过**（`1 passed` test file，17 tests passed，测试耗时约 265ms，总耗时约 1.51s） |
| 前端 ESLint 静态检查 | `core-probe`：`pnpm exec eslint .`（ESLint `10.17.0` flat config + `typescript-eslint@8.77.0`） | **exit 0**（0 错误 0 警告） |
| 前端生产构建 | 5 组候选：`pnpm exec vite build` | **全部 exit 0** |
| 选定 React+Tailwind 候选类型检查 | `fe-react-tw`：`pnpm exec tsc --noEmit -p tsconfig.json`（`strict: true`、`skipLibCheck: true`） | **exit 0** |
| 前端安全审计 | 6 组前端目录：`pnpm audit --registry=https://registry.npmjs.org` | **全部 exit 0，`No known vulnerabilities found`** |

**`core-probe` 17 项 Vitest 用例覆盖的已验证行为**（纯 TS 流水线原型 + Turndown 规则 + 导出逻辑）：
1. `bulletListMarker: '-'` 配合保留的 `<input type="checkbox" checked/disabled>`，GFM `taskListItems` 输出匹配 `/^-\s+\[[ xX]\]/m` 的任务项（实测插件输出形如 `-   [x]`，断言按正则宽容匹配，不误判 3 空格）；
2. 自研 `w2mStrikethrough` 在开关开启时输出 `~~text~~`（替代 GFM 插件的单波浪 `~text~`），关闭时不输出删除线；
3. `tables` 单独开关：关闭时表格不以 GFM 管道输出，开启后输出 GFM 表格；`taskListItems` 开关独立生效；
4. `tableSafety` 自定义表格规则在 `tables && tableSafety` 同开时通过 `addRule` 优先接管单元格/行/表：`a | b` 转义为 `a \| b`，已是 `\|` 的不重复二次转义，含代码竖线 `<code>a | b</code>` 与段落换行按规则折叠/处理，列首判定按元素兄弟（`TH`/`TD`）而非含空白文本节点的 `childNodes`；用独立 `markdown-it` 渲染回读断言每行列数与表头严格一致，源 DOM 文本拼接结果与回读 `td.textContent` 完全相等（含 `\|` 与 `\\|` 往返边界）；
5. 无 `<th>` 表格在 GFM `tables` 下保留为语义 HTML `<table>`（不被强行拆成无表头管道表），配合 `markdown-it({ html: true })` 能正常渲染为表格而非纯文本转义符；
6. `data-code-lang` 语言标记过滤（`^[a-z0-9+#._-]{1,30}$` 小写，如 `c++`、`python`）与 `fenced` 围栏自动按内容最大连续反引号长度 `+1` 扩展（内容含 ``` 时输出 4 反引号围栏不被提前闭合）；`indented` 输出 4 空格缩进块且不带语言标记；代码内竖线不被表格转义规则误改；
7. 公式占位节点 `data-tex` 经 Step 0–3 清洗后完整保留，自定义规则输出行内 `$...$`（去首尾空白、内部换行折叠为空格）与块级 `$$...$$`；`keepMathLatex=false` 时按纯文本回退不崩溃；
8. Step 0 注入 `<base href>` 后 Readability `0.6.0` 输出的相对链接/图片基于目标域而非前端 localhost；`data-tex` 穿过 Readability 保留；Readability 将 `<h1>` 改为 `<h2>` 后按首个与 `article.title` 同文本标题恢复 `<h1>` 不重复插入；
9. Step 3③ 折叠恢复先去掉 `hidden` 并覆盖内联 `display:none`，且**恢复前做“可见容器规范化文本签名”预检**：若隐藏容器（如响应式 `.mobile` 移动副本）的文本签名与已可见正文容器重复则不恢复、留给 Step 5② 隐藏删除——实测在 `smart` / `denoised-full` / `raw-full` 三档模式下 A/B/C/D 正文各出现 1 次、非预期重复块为 0，而独特的折叠新正文完整保留（此结论是对 PRD Step 3③ 字面执行“仅去 hidden”会导致移动副本漏删被恢复成可见双份输出的关键防线）；
10. 样式生命周期：Step 2 不删 `<style>`/`<link>`，Step 7③ 才移除 `<style>`/`<link>`/`<base>`/`data-w2m-uid` 并保留 `data-tex`/`data-code-lang`；
11. 点选锁定按 `includeTargetUid` 在已完成 Step 1–3 的 `workDoc` 取节点（保留公式/代码规范化成果，不混入外部导航），Step 6 排除规则命中锁定根容器本身时跳过根并警告，非法 CSS 选择器（如 `[[[`）捕获异常标红不白屏；
12. Frontmatter 生成（`yaml` 安全转义、不写 `author`/`published` 若源页面未声明、`created` 为本地 `YYYY-MM-DD`）与 Frontmatter 剥离（`yaml` 解析文首 `---...---`）后交 `markdown-it` 渲染，断言预览 HTML 不含 `<h2>title:` 与元数据 `---` `<hr>` 泄漏，标题计数只算正文标题；`metadataStyle` 切换通过 `[0, metadataLength)` 区间精准替换出处块，正文手改文字逐字不变；
13. 图片 token 级词法替换（只匹配 `![alt](target)` 图片节点，跳过围栏代码块、行内代码与普通文本）：切换 `online ↔ local` 只改图片地址，代码块内的示例字符串 `![](...)` 原样保留、用户手改正文逐字不变；只有 `status="ready"` 的项写为 `images/<fileName>`；
14. `fflate` 生成离线 ZIP（`<安全标题>.md` + `images/<file>`）后用独立解包逻辑回读，核对文件名、UTF-8 无 BOM、LF 换行与图片字节一致；
15. DOMPurify 配置消毒右栏渲染结果：剥离 `<script>`、`onerror=`、`javascript:` 链接，强制 `<input>` 仅为 `disabled` 的 checkbox，预览 HTML 无脚本执行面；
16. 零宽字符（`U+200B/C/D/FEFF`）在非 `<pre>/<code>` 文本中移除、`\u00a0` 规范化，`<code>` 内字符不被误改，`<base>` 注入后懒加载 `data-src` 回填为绝对 URL；
17. 基准视口确定性/选择器作用域保护：同输入在已清洗树上重复执行对应清洗规则保持幂等收敛（核心文本指纹一致），`ignored` 合并规则不影响锁定根与代码块内文本。

> 说明：17 项 Vitest 是**可运行的纯核心原型单元验证**（在 jsdom 中运行，计算样式不由真实 CSS 引擎排版，所以 Step 3/5 计算样式行为另由真实 Chrome 测试补足），用于证明选定 `turndown@7.2.5`、`turndown-plugin-gfm@1.0.2`、`@mozilla/readability@0.6.0`、`markdown-it@15.2.0`、`dompurify@3.5.2`、`yaml@2.9.1`、`fflate@0.8.4` 的组合兼容可用；它**不等于**最终应用 71 个 Given/When/Then 场景已全部验收，正式业务用例将在 5C/5D/8 对实际应用实现执行。

### 5.4 真实 Chrome 浏览器沙箱与性能验证（Chrome DevTools MCP 实测）

验证方式：在临时静态/HTTP 测试页中通过 Chrome DevTools MCP（`mcp_Chrome_DevTools_MCP_*`：新建页、`evaluate_script` 执行测量脚本、读取返回值、关闭页）在**真实 Chrome 渲染引擎**中运行 DOM/iframe/计算样式实验；临时 HTTP 服务与页面均已关闭。

| 验证假设 | 实验条件 | 真实 Chrome 实测观察 | 对架构的直接约束 |
|----------|----------|----------------------|------------------|
| 离屏 `allow-same-origin`（无 `allow-scripts`）沙箱是否既禁脚本又能算 CSS 样式 | `sandbox="allow-same-origin"`，`srcdoc` `<head>` 注入 CSP `script-src 'none'`，样式 `position:fixed; left:-10000px; top:0; width:1280px; height:800px` | 内部 `<script>` 被拦截未执行；父页面可访问 `iframe.contentDocument`；iframe 内 `innerWidth=1280`、`innerHeight=800` | 离屏计算样式 iframe 固定 `1280×800` 且 `sandbox="allow-same-origin"`（永不加 `allow-scripts`）+ CSP meta 可行，不受用户主窗口宽度影响 |
| `<style>` 提前删除是否导致 CSS 类隐藏/悬浮漏检（PRD N-1） | 保留 `<style>` 时读 `.mobile-copy`、外链类与 `.side-float` 计算样式，然后提前删除 `<style>` 再读同一节点 | 保留时：`getComputedStyle` 读到 `.mobile-copy` 的 `display: "none"`、外链类隐藏 `display: "none"`、`.side-float` 的 `position: "fixed", height: "60px", bottom: "0px"`，`document.styleSheets.length = 2`；**提前删 `<style>` 后 `.mobile-copy` 立即变为 `display: "block"`** | 证明 `<style>` 与 `<link>` 在 Step 3–5 期间必须完整保留，Step 7 才能删除；且样式计算必须在已挂载 iframe 树上做，不能在游离 `cloneNode` 上算 |
| 2 万元素批量读取 `getComputedStyle` 性能预算 | 对含 20,000 个元素的大 DOM 执行批量 `getComputedStyle` 读取（集中读阶段不穿插 DOM 写） | 实测批量读取仅耗时 **约 30 ms** | 支撑 PRD P95 ≤2.5s 端到端转换预算：只要坚持“先批量读后批量写”避免 layout thrashing，样式读取不是瓶颈（大头将在 Readability 与 Turndown 字符串拼接，在步骤 8 用真实大页面实测验证） |
| 最严 `sandbox=""` 隔离下的父页面访问行为 | `sandbox=""`（opaque origin），含内部脚本与 CSP meta | 内部脚本被拦截不执行；父页面访问 `iframe.contentDocument` 返回 **`null`（不抛异常）**；访问 `iframe.contentWindow.document` 抛出 **`SecurityError`** | ① `sandbox=""` 下不能画需要定位内部节点的覆盖标记，必须判空 `contentDocument`；② 点选或完整原网页去噪标记场景必须用 `sandbox="allow-same-origin"`（无 `allow-scripts`）并销毁重建 iframe 切换（细化口径列入「请用户判断」第 3 项） |

### 5.5 后端资源占用验证

- 用真实监听 HTTP 端口的 `uvicorn` 服务进程（核查监听端口对应 PID 的 WorkingSet，而非 `uv` 启动器父进程）测量空闲常驻内存：**WorkingSet 约 47.4 MB，Private Memory 约 35.0 MB**，远低于 PRD NFR 的 ≤150 MB 目标（留有大文件解析与 5 并发图片下载的充足余量）。注：此前一次直接读启动器父进程内存得到约 4.3 MB 属测量对象错误，已弃用不引用。
- `watchfiles` 已在隔离依赖中安装并通过 `uvicorn` 导入检查；正式 5D 启动日志与热重载行为验证按 ADR-003 执行。

### 5.6 架构评审整改回归验证（`M1-3-r2` 新增，全部真实执行）

- **触发与授权**：用户要求对技术架构进行框架合理性、逻辑闭环与技术达标评审。评审用真实库与 Chrome 发现 B1–B4 四个阻断级缺陷与 I1–I5 影响级问题（以及 S1–S4 建议项）；用户明确回复“按建议修订修复”。按 `22-stage-gates.md`「待验收提交失效」先将 `M1-3-r1` 作废并转 `进行中 + 未提交`，修复后形成本记录与 `M1-3-r2` 重提验收。
- **持久化证据文件（位于工作区内，已核实存在）**：
  - 可复跑回归脚本：`docs/test/evidence/M1/M1-3-r2/verification/run_regression.py`（内置全部测试源码，自动在系统临时目录创建干净环境解析精确依赖并执行 Node 断言、`pnpm audit` 与 Tailwind 构建验证）；
  - 实跑原始输出日志：`docs/test/evidence/M1/M1-3-r2/verification/regression-stdout.log`；
  - 结果摘要 JSON：`docs/test/evidence/M1/M1-3-r2/verification/regression-summary.json`；
  - Chrome 隔离环境实测记录：`docs/test/evidence/M1/M1-3-r2/verification/chrome-i1-result.json`。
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
  | `I2-1` | I2 普通表与复杂表互斥处理 | 同一文档含普通 `\|` 表、含 `<pre>` 表、`colspan` 合并表共 3 表：管道表回读为 2 列且 `x \| y` 还原正确；含 `<pre>` 表回读后 `<pre>` 保留在单元格内且代码 `line1 = 1\nline2 = a \| b` 逐字相等；HTML 中无残留裸反引号围栏 | 通过 |
  | `I2-2` | I2 `tables=false` 边界 | 关闭表格开关后同一 HTML 转换结果经 `markdown-it` 渲染无 `<table>` 标签，Markdown 无管道表格行（验证 P0-4 用例 3 不被复杂表回退破坏） | 通过 |
  | `I3-1` | I3 `StyleProbe` 快照注入 | 在 jsdom 中通过注入快照 Map 提供真实矩形：宽 `1400` 高 `300` 大横幅判定**保留**（不被 jsdom 默认 `0×0` 误判），宽 `100` 高 `60` 右下角带链接挂件判定**删除** | 通过 |
  | `I1-1` | I1 预览 `srcdoc` 去 `href` 结构 | 含恶意 `meta refresh`、攻击者宽松 CSP meta、带 `href`/`target`/`onclick` 链接与 `<script>` 的 HTML 经预览构造后：`a[href]` 数为 **0**、`a[target]` 数为 **0**、`data-preview-href` 保存原地址、`<script>` 与 `meta[refresh]` 数为 0、CSP `<meta>` 位于 `<head>` 第一个元素子节点 | 通过 |

- **S1 依赖分组移动实跑复核**：调整后的清单（`tailwindcss@4.3.5` 放 `devDependencies`）用 `pnpm` 在 `minimumReleaseAge: 1440` 下重新安装（无 `minimumReleaseAgeExclude`），`pnpm audit --registry=https://registry.npmjs.org` 返回 `No known vulnerabilities found`（exit 0）；含 `@import "tailwindcss"` 与 `@apply rounded-md bg-indigo-600 text-white` 的入口经 Vite `7.3.8` + `@tailwindcss/vite` `vite build` 构建 exit 0，生成 CSS 文件 6070 字节，证明移入 `devDependencies` 对样式产物零影响。
- **真实 Chrome 隔离上下文（无痕隔离环境）验证 I1 防自导航**：
  - 测试在 `chrome-devtools-mcp` 独立隔离上下文 `isolatedContext=w2m-arch-review-incognito` 中执行（遵守工作区“浏览器开发调用使用无痕隔离避免插件与缓存干扰”规则），测试后已关闭该页并销毁该隔离上下文。
  - **对照基线（解释根因）**：在禁脚本沙箱下若 `<a>` 保留 `href` 且父页面无监听，激活链接后 iframe 内 `load` 由 1 变 **2**（`navigatedAwayFromSrcdoc: true`）；父页面捕获监听 `preventDefault` 在可读沙箱下可将其拦为 `load` 保持 **1**，但 `sandbox=""` 下 `contentDocument` 为 `null` 挂不上监听。
  - **修复后实测**：用真实 `DOMParser` 按修复后的 `buildPreviewSrcdoc` 生成预览 HTML 挂载到 `<iframe sandbox="">`，随后通过 MCP `press_key` 发送真实键盘 `Enter`、`Tab`、`Enter` 尝试激活：iframe `load` 次数保持 **`1`**（`navigatedAwayFromSrcdoc=false`，零自导航）、`iframe.contentDocument` 仍为 **`null`**（最高沙箱隔离未退化）、无障碍树中 `"正文中的参考链接"` 变为纯文本（不再是带 `url` 的 link 角色）、标题与正文完整显示、主页面 `window.__xss` 为 `undefined`。

## 6. 维护性、许可证与支持期评估

- **维护活跃度与生态标准**：
  - React、Vite、Tailwind、TypeScript、ESLint、Vitest、Radix UI、CodeMirror 均为各自领域主流一线项目，文档齐全、TypeScript 类型完善、社区接手成本低；Radix 原语与 CodeMirror 6 模块化架构扩展边界清晰。
  - Turndown `7.2.5` 维护活跃，GFM 插件 `1.0.2` 更新慢但接口窄（仅 `tables`/`strikethrough`/`taskListItems` 三个 Turndown 规则插件函数），我们已经把有缺陷的部分（删除线、表格单元格转义/换行）收进自研纯函数规则，未来即使插件停止维护也不影响核心输出（外部只依赖 `addRule`/`use` 稳定接口）。
  - Python 侧 FastAPI + Uvicorn + httpx + Pydantic v2 是当前 Python 异步 API 最主流组合；标准库 `email`、`zipfile`、`ipaddress`、`html.parser` 承担容器与文本解析，额外依赖极少。
- **许可证汇总（全部允许闭源/本地商业使用）**：
  - 前端生产运行时：`MIT`（React、Radix、Tailwind、Turndown、markdown-it、fflate、zod、CodeMirror 系列）、`Apache-2.0`（`@mozilla/readability`）、`ISC`（`yaml`、`lucide-react`）、`(MPL-2.0 OR Apache-2.0)`（`dompurify`，可按 Apache-2.0 使用）。无 GPL/AGPL 运行时传染。
  - 前端开发期：`MIT`（Vite、plugin-react、ESLint、Vitest、jsdom、`@types/*`、typescript-eslint）、`Apache-2.0`（TypeScript）。
  - 后端运行时：`MIT`（FastAPI、watchfiles、charset-normalizer、pydantic-settings、anyio、pydantic、typing-inspection）、`BSD-3-Clause`（Uvicorn、httpx、starlette、httpcore、h11、idna、click）、`Apache-2.0`（python-multipart、`opentelemetry-api`）、`PSFL`（`defusedxml`）、`MPL-2.0`（`certifi`——Mozilla CA 证书包数据文件标准许可证，作为系统/库证书包引用无开源义务）、`PSF-2.0`（`typing-extensions`）。
  - 后端开发期：`MIT`（pytest、ruff、mypy）与 `Apache-2.0`（pytest-asyncio）。
- **支持期策略**：本地工具按“选定受支持主线 + 锁文件固定 + 安全漏洞触发补丁评估”策略维护，不绑定无依据的商业 LTS 承诺。ESLint 10、TypeScript 5.9（TS 5 维护线，等 typescript-eslint 支持 TS 7 后再评估迁移）、Vite 7（当前稳定主线）、Node 24（当前偶数版本线，本机已装 `24.22.3`）、Python 3.13（受支持 Python 版本，`>=3.13,<3.14`）均处于上游活跃维护状态；具体依赖若出现 CVE，按依赖变更门控选“未弃用、兼容当前 peer、包龄过冷静期”的修补版本升级并重跑对应审计与回归，不因存在新版而无条件追 `latest`。

## 7. 未决风险、性能假设边界与重评触发条件

| 风险/不确定项 | 当前状态与已有缓解 | 影响 | 重评或收敛触发条件 |
|---------------|--------------------|------|--------------------|
| 用户对前端框架/UI 库的最终偏好 | 用户跳过了逐项弹窗；Agent 已选 React + Radix + Tailwind 并给出 Vue+Reka 体积数据 | 若验收时改选 Vue，改动集中在 `web/` 视图组件与依赖清单，核心纯 TS 流水线/导出/规则可保留 | **`M1-3-r2` 用户验收结论**（「请用户判断」第 1 项） |
| 复杂网页全链路性能（50,000 节点 / 2MB HTML P95 ≤2.5s） | 已验证 2 万元素 `getComputedStyle` 约 30ms、首屏 gzip 248.5KB；但完整 Step 0–8 + Readability + Turndown 在复杂 2MB DOM 上的总耗时尚未在最终应用代码上测 | 长网页可能超过 2.5s 目标导致界面短暂等待 | 5C/5D 后在真实 Chrome 对基准大页面做 Performance trace 测量；若超标，优先做 Web Worker 化 Readability/Turndown（DOM 序列化传输）或分片让出主线程优化（架构上纯 TS 核心与 UI 解耦已为 Worker 化预留边界；引入 Worker 不改契约） |
| `httpx._pool` / `httpcore` 私有内部耦合与升级风险 | 已用 `httpx 0.29.0` + `httpcore 1.0.9` 源码核对与 51 项 spike（含 SNI/Host/重定向/连接复用）验证 | 未来盲目升级 `httpx`/`httpcore` 可能改变 `_pool` 结构或 TLS `server_hostname` 来源，导致固定 IP 连接失效或 SNI 变为 IP | `uv.lock` 精确锁定；任何涉及 `httpx`/`httpcore` 的 lock 变更必须重跑自签 CA SNI/Host 回归、跨 `allowPrivate` 连接隔离与异常映射测试；若未来上游提供公开的自定义 `network_backend` 挂载点或公共 `transport` API，迁移掉 `_pool` 私有属性赋值 |
| PyPI Trove 分类器历史遗留 `Beta`/`Alpha` 标签 | 均为 PEP 440 final 正式版、无 yanked、无弃用、0 漏洞审计通过，且经 51 项功能测试 | 主要是供应链审计语义层面的注意点，不是运行故障证据 | 上游发布正式 `5 - Production/Stable` 或主版本维护线调整时关注官方 release notes；`starlette` 若继续快速演进引起 `TestClient`/`StaticFiles` 行为变化，项目只用 `httpx ASGITransport` 与已封装 `SpaStaticFiles` 并配回归测试隔离 |
| 图片防盗链、跨域 CSS 与真实网页去噪长尾 | Referer 单次重试 + 失败保留在线 URL + 存活终检；三档模式 + 点选正文/排除人工兜底 | 部分防盗链强站图片本地下载失败或少数定制页面误删/漏删，影响局部体验但不破坏“无本地死链”硬底线 | 步骤 4/8 建立 ≥12 合成基准样本 + ≥10 真实公开网页标注集实测召回率/重复块/死链指标；按结果迭代分词/几何阈值常量（在规则模块内收敛，不复制口径） |
| 非点选完整原网页去噪标记的沙箱口径 | 架构采用“需读 DOM 的场景用 `allow-same-origin`（无 `allow-scripts`）+ CSP meta + 销毁重建”以同时满足 P0-6 标记与禁脚本红线 | 与 PRD“非点选默认 `sandbox=""`”字面表述存在细化差异 | **`M1-3-r2` 用户验收确认**（「请用户判断」第 3 项）；不通过后按备选方案调整 |
| PRD 用例 7 `<a href="./doc">` 预期字符串笔误 | `finalUrl=https://target-site.com/post/` 下标准 `new URL("./doc", base)` 结果为 `https://target-site.com/post/doc`，PRD 原文写 `https://target-site.com/doc` | 若测试按 PRD 笔误字符串硬编码断言会误报失败 | **`M1-3-r2` 验收确认勘误口径**（「请用户判断」第 2 项：不改冻结 PRD 文件，测试基准按标准 `new URL` 语义断言 `https://target-site.com/post/doc`） |

## 8. 5C/5D 工作区首次初始化清单与锁文件生成计划

按 `12-project-structure.md`（清单在 5C/5D 前初始化）与本调研已验证的精确版本，后续阶段的初始化与复核命令如下（届时执行前先复核依赖门控要求；因锁文件已在隔离目录用精确版本解析验证过，工作区首次生成锁文件时必须逐项核对解析版本未偏离）：

### 8.1 前端初始化（步骤 5C 前执行，工作目录仓库根）

1. 在 `web/` 写入 `package.json`（`"private": true`、`"type": "module"`、`"packageManager": "pnpm@12.23.0"`，`dependencies`（22 项）与 `devDependencies`（14 项，含 `tailwindcss@4.3.5`）严格采用 2.1、2.2 节全部精确版本——含 `react@19.3.1` 等不带 `^`；脚本约定 `"dev": "vite --host 127.0.0.1 --port 5180 --strictPort"`、`"build": "tsc --noEmit -p tsconfig.json && vite build"`、`"test": "vitest run"`）与 `pnpm-workspace.yaml`（`minimumReleaseAge: 1440` 与 `allowBuilds` `esbuild: true`）。
2. 首次生成锁文件：`pnpm --dir web install`（非交互环境若提示 frozen 默认行为差异可显式 `pnpm --dir web install --no-frozen-lockfile`），随后核对锁文件已生成。
3. **核对解析版本一致性**：用脚本从 `web/pnpm-lock.yaml` 读取全部直接依赖的解析版本，断言与 `package.json` 精确版本**100% 一致**（若解析出了更高版本说明某处写了范围或 peer 自动安装引入差异，立即停止修正而非放行）；确认 `pnpm-workspace.yaml` 无 `minimumReleaseAgeExclude`。
4. 冻结安装与完整依赖图审计：
   - `pnpm --dir web install --frozen-lockfile`
   - `pnpm --dir web audit --registry=https://registry.npmjs.org`（必须 exit 0，0 已知漏洞）
5. 工程配置与基线验证：`tsconfig.json`（`target: "ES2022"`、`module: "ESNext"`、`moduleResolution: "bundler"`、`jsx: "react-jsx"`、`strict: true`、`esModuleInterop: true`、`skipLibCheck: true`、`noUnusedLocals: true`、`noUnusedParameters: true`）、`eslint.config.mjs`（ESLint 10 flat config）、`vite.config.ts`（`server.port: 5180`、`strictPort: true`、`host: "127.0.0.1"`、`proxy['/api']` 指向 `http://127.0.0.1:18080`、`build.manifest: true`）、`web/src/types/turndown-plugin-gfm.d.ts`；确认无任何业务文件 import `jsdom` 后运行 `pnpm --dir web exec tsc --noEmit`、`pnpm --dir web exec eslint .`、`pnpm --dir web test` 与 `pnpm --dir web build`。

### 8.2 后端初始化（步骤 5D 前执行，工作目录仓库根）

1. 在 `server/` 写入 `pyproject.toml`：`requires-python = ">=3.13,<3.14"`，生产与 dev 依赖精确采用 2.3、2.4 节的 8 + 4 项 `==` 精确版本（**不添加 `cryptography`、不添加 `[standard]` extra、不添加 ORM/数据库/浏览器自动化包**）；写入 5.2 节已实测通过的 `[tool.pytest.ini_options]`、`[tool.ruff]`（含 `extend-immutable-calls` 与测试 `S101` 忽略）、`[tool.mypy]` 配置；创建 `server/app/__init__.py`、`server/app/main.py`（暴露 `app`）与 `server/tests/`。
2. 锁定与冻结同步：`uv lock --project server`，随后 `uv sync --project server --frozen`（等价于在 `server/` 下 `uv lock` 与 `uv sync --frozen`）。
3. **核对解析版本一致性**：核对 `server/uv.lock` 中直接依赖版本与 2.3/2.4 节完全一致（预期非根锁定包数在无新依赖时与本文 4.1 的 **36 个非根包**一致或仅有已解释的 peer/marker 差异，出现新增包须审查来源）。
4. 完整依赖图漏洞审计（覆盖生产与开发）：
   - 生产隔离环境：`uv sync --project server --frozen --no-dev`（或用独立临时虚拟环境避免清掉本地 dev 环境，命令等价于 `uv sync --frozen --no-dev` 后审计再恢复 `uv sync --frozen`）后对生产环境 `site-packages` 执行 `uvx pip-audit==2.10.1 --path <生产 site-packages>`（或 `uv export --project server --frozen --no-dev --no-hashes -o <临时req.txt> && uvx pip-audit==2.10.1 -r <临时req.txt>`）；
   - 恢复全量开发环境 `uv sync --project server --frozen` 后，对全量 `.venv` 的 `site-packages` 执行 `uvx pip-audit==2.10.1 --path <全量 site-packages>`；
   - 两条审计命令均要求退出码 `0` 且无已知漏洞；若发现漏洞，禁止忽略，须按门控评估升级对应包或传递覆盖并重新完整审计。
5. 代码质量门控：`Set-Location server` 后执行 `uv run pytest`、`uv run ruff check .`、`uv run mypy app`（全部 exit 0 且零弃用警告）；启动真实服务验证 `watchfiles` 重载日志与 `/api/v1/health` 连通。

## 9. 回滚方式

- **已安装依赖的回滚（锁文件未变）**：恢复环境只需按既有锁文件冻结安装——前端 `pnpm --dir web install --frozen-lockfile`，后端 `uv sync --project server --frozen`；不删除锁文件重装，不使用 `pnpm update` 或 `uv lock --upgrade` 浮动升级。若怀疑本地 `node_modules` 或 `.venv` 损坏，删除对应包的生成目录后重跑上述冻结安装命令即可确定性复原（`.gitignore` 已忽略 `node_modules` 与 `.venv`）。
- **依赖变更后需要回滚到本基线**：将 `web/package.json` 与 `web/pnpm-lock.yaml` 或 `server/pyproject.toml` 与 `server/uv.lock` 恢复为本里程碑验收时确认的快照/commit 中的配对版本（**清单与锁文件必须成对回滚，不可只回滚 `package.json` 而保留新锁文件导致 frozen 安装失败**），然后执行上述冻结安装，并复跑 `tsc`/`eslint`/`vitest` 与 `ruff`/`mypy`/`pytest` 验证回滚后代码与旧依赖兼容。代码层面的回滚若涉及业务适配差异，按 `22-stage-gates.md` 评估受影响阶段并记录事件。
- **配置/行为降级开关回退（不依赖卸载包）**：正确性自定义规则均有独立开关（`keepMathLatex`、`smartCodeBlock`、`tableSafety`、`stripZeroWidth`）与预设“恢复默认安全预设”，若某条自研规则在特定网站出现异常，用户可单独关闭该开关回退到原生 Turndown/GFM 行为，无需改动后端或卸载依赖（但开关关闭可能带来的格式退化已在界面说明）。
