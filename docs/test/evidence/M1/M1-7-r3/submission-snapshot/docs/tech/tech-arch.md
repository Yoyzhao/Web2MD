# 技术架构文档 — Web2MD（HTML / 网页转 Markdown 对比工具）

- 版本：`v1.3`（候选修订：在已验收 `v1.2` 基线上叠加 `CHG-20261226-01` SPA 空壳本机浏览器渲染回退，待随步骤 7 候选 `M1-7-r3` 用户 L3 确认生效；历史已验收基线 `M1-3-r3`（`v1.2`）与 `M1-3-r2`（`v1.1`）结论及快照保留备查）
- 日期：2026-12-24（`M1-3-r2` 基线）；2026-12-25（`M1-3-r3` 构建工具链修订正式生效）；2026-12-26（`v1.3` SPA 渲染回退候选修订）
- 需求来源与基线：当前叠加修订输入为 [PRD v0.8 候选（`CHG-20261226-01`）](../prd/prd.md)；已验收冻结基线为 PRD v0.7（SHA256 `5d0668b3a0d640a84784837504ef084030889c73afe8d6b05cdfb20b0e0fc480`，与 `M1-1-2-r7` 用户验收快照一致，历史快照内文件字节未改动）
- 项目规则：[project-rules.md](../rules/project-rules.md)
- 关联权威文档：[API 契约与数据字典](api-contract.md)、[开发环境信息](../info/dev/dev-info.md)、[技术选型调研与依赖验证记录](research/tech-stack-selection.md)、[Vite 8 工具链升级调研与依赖验证记录](research/vite8-toolchain-upgrade-research.md)、[功能变更记录](功能变更.md)、[tech 文档索引](INDEX.md)
- 关联架构决策：[ADR-001](arch/ADR-001-前后端技术栈与本地资源打包选型.md)、[ADR-002](arch/ADR-002-无持久化会话模型与受控临时资源生命周期.md)、[ADR-003](arch/ADR-003-本地交付运行形态与端口约定.md)、[ADR-004](arch/ADR-004-安全出站抓取固定IP连接与内容沙箱防线.md)、[ADR-005](arch/ADR-005-前端构建工具链升级至Vite8与Rolldown.md)（`已接受`，已随 `M1-3-r3` 验收通过生效）、[ADR-006](arch/ADR-006-SPA空壳本机浏览器渲染回退抓取.md)（`提议`，随 `M1-7-r3` 提交 L3 确认）
- 适用范围：M1（v1.0）本地/内网个人使用的网页转 Markdown Web 工具——覆盖全部 `P0-1`～`P0-10` 功能、PRD 第 1.5 节成功指标、第 3 章适用 NFR 与第 7 章约束；不包含 P1 候选功能的实现承诺
- 文档生命周期状态：活跃
- 生效依据：`v1.1`（`M1-3-r2`）已于 2026-12-24 经用户明确验收通过（原话“验收通过，确认四项推荐”，见 [M1-3-r2](../plan/project-progress.md#m1-3-r2)）正式生效；`v1.2`（仅前端 Vite 8 构建工具链与配套 3 个精确版本、Node 引擎下限收紧）已随 [M1-3-r3](../plan/project-progress.md#m1-3-r3) 于 2026-12-25 17:38（UTC+8） 经用户原话「验收通过 M1-3-r3」L3 验收通过。当前文档 `v1.3` 仅为 `CHG-20261226-01`（SPA 空壳本机浏览器渲染回退）的叠加候选修订，在步骤 7 [M1-7-r3](../plan/project-progress.md#m1-7-r3) 经用户明确 L3 通过前，步骤 3 已验收基线仍为 `M1-3-r3`（`v1.2`），`M1-7-r3` 通过后本版 `v1.3` 与 ADR-006 同步转为正式生效。
- 修订说明（2026-12-26，`v1.3` 候选修订，关联 `CHG-20261226-01` / [ADR-006](arch/ADR-006-SPA空壳本机浏览器渲染回退抓取.md)）：按用户 `/goal` 持续目标补充原话「直至所有典型链接的转化没有问题，即网页看到的主要内容与转化后的markdown内容要一致，格式层级也尽量一致」，在 API-2 静态抓取（固定 IP SSRF 防线不变）之后增加「SPA 空壳回退本机已安装 Chrome 渲染」分支：零新增 Python/npm 依赖、不使用 Playwright 库、不捆绑 Chromium 内核，通过 Node 内置 WebSocket 驱动本机 Chrome CDP（独立一次性无痕临时 `user-data-dir`），执行逐请求 `Fetch.requestPaused` DNS/IP 拦截、正文稳定轮询、有界懒加载滚动与 Monaco 完整模型物化为 `<pre>`，返回渲染 HTML 给前端原流水线与 Turndown；共享 15s 总预算、并发 ≤2、超时/取消 shielded 杀 Chrome 进程树并清理临时 profile；失败/关闭退回原静态 HTML + `LIKELY_SPA_SHELL` 与一键文件导入兜底。契约 5.3 请求/响应字段、错误码与 9 码 `WarningItem` 枚举均不变，修订细节见 `ADR-006` 与 `STEP-7.md` T-043 小节（两处与本文互链，不重复展开实现清单）。
- 修订说明（2026-12-25，`M1-3-r3` / `v1.2` 已生效，关联 `CHG-20261225-01`）：按用户明确选择的「Vite 8 组合（TS 5.9.3 保持）」与「包含 engines 下限收紧」，仅更新第 3.1 节等处的 `vite@8.4.6`、`@vitejs/plugin-react@6.4.0`、`lucide-react@1.96.0`、`markdown-it@15.2.1` 精确版本（22+14 分组与 `pnpm-workspace.yaml` 24h 冷静期零豁免不变）及 `engines.node >=22.22.2`，记录 Rolldown `1.6.0` / OXC minify 构建事实与 Node 24 经 corepack 运行 pnpm 的命令口径；新增 ADR-005（验收通过后为 `已接受`）并对 ADR-001 仅做部分取代注记。已在工作区实测全量门控 11/11 exit 0、前端 Vitest 147/147、后端 pytest 113/113、无痕浏览器 dev/preview/5180 输出与 Vite 7 基线逐字节一致（证据见 [vite8-toolchain-upgrade-research.md](research/vite8-toolchain-upgrade-research.md) 与 [M1-3-r3](../plan/project-progress.md#m1-3-r3)）。
- 阶段与验收状态：统一引用 [project-progress.md](../plan/project-progress.md)（及本文引用的 [M1-3-r2](../plan/project-progress.md#m1-3-r2)），本文档不另建验收状态字段
- 修订说明（2026-12-24）：按用户“按建议修订修复”授权落实独立架构评审整改，修复阻断级 B1（空基准下 Readability 改写相对 URL 为 localhost）、B2（主标题带站点后缀导致双标题）、B3（Tab 激活快照缺失）、B4（子树豁免夹带隐藏广告），影响级 I1（预览链接自导航）～I5（`raw-full` 用例断言口径、持久快照改存工作区持久证据目录 `docs/test/evidence/`）以及建议级 S1～S4（`tailwindcss` 归入 `devDependencies` 等）。全部 B/I 修复点已在隔离环境以 11 项 Node 回归测试与真实 Chrome 隔离上下文实测验证通过（证据见 [project-progress.md](../plan/project-progress.md#m1-3-r2) 与 [tech-stack-selection.md](research/tech-stack-selection.md) 5.6 节）。冻结 PRD v0.7 正文与哈希未改动。

---

## 1. 设计目标、最高准则与架构边界

### 1.1 北极星准则与冲突裁决顺序

用户明确原话（PRD 1.2 与 `project-rules.md` 固化）：

> **“把网页上我想要的主要内容不缺失、不重复地转化保存下来。”**

当任何去噪、格式转换、交互便利性、缓存复用或性能优化规则与该准则冲突时，架构层统一按以下优先级裁决（从高到低）：

1. **不缺失**：可能是正文的内容宁可给出警告提示由用户决定（三档切换、点选正文锁定），也不被自动规则静默误删（折叠恢复先于隐藏过滤、分词词根命中受长段落/配图保护、Readability 失败回退全文去噪）。
2. **不重复**：响应式桌面/移动双 DOM、代码展示层+隐藏复制层、KaTeX 视觉/MathML 叠字层、互斥 Tab 面板、Readability 改写标题等场景，非预期重复块必须为 0（隐藏重复副本删除、折叠恢复可见区签名预检、相邻重复兄弟去重、Tab 默认只留激活项、单选覆盖 `includeSelector` 均属此防线）。
3. **导出无死链、保存可用**：只有 `status="ready"` 且落盘字节经魔数校验的图片才写入 `images/...`；导出离线 ZIP/目录/单 HTML 前强制做存活终检（实拉字节 → 自动重下一次 → 导出副本回退原在线 URL），保证离线 ZIP 内 `images/...` 引用 100% 有真实非空对应文件、单 HTML 零 `images/` 死链。
4. **已确认 P0 范围、安全红线与用户手改成果**：不回退任何已冻结 P0 范围；不突破禁脚本沙箱、SSRF、解压安全与隐私边界；不未经确认覆盖用户手动修改的 Markdown。
5. **性能与界面美观**：在上述目标满足前提下追求 P95 ≤2.5s 转换、首屏 ≤800 KB gzip 与现代开发者工具视觉体验。

### 1.2 场景优先序与开发执行链

- **业务投入优先序（贯穿步骤 4/5–8）**：① 在线 URL 转 Markdown 主链路（第一重点，`P0-1` + 共享流水线/对比/图片/导出）→ ② 浏览器另存网页文件导入链路（第二重点，`P0-2`，承接登录态与 SPA 另存页面）→ ③ 粘贴 HTML（`P0-3` 辅助通道）。界面默认选中 `URL 链接` 标签；步骤 4 任务编号/排序、5C/5D 开发切片顺序与步骤 6–8 联调验证顺序均按此先后编排。
- **项目拓扑**：**分离式**（前端 `web/` 为 React + TypeScript SPA，后端 `server/` 为 Python FastAPI API）。开发期前端 `http://127.0.0.1:5180`（Vite 代理 `/api` 到后端）与后端 `http://127.0.0.1:18080` 分离运行；本地运行交付由 FastAPI 在 `http://127.0.0.1:18080` 同源托管 `web/dist` 与 `/api/v1`（[ADR-003](arch/ADR-003-本地交付运行形态与端口约定.md)）。
- **阶段链路（标准路径、`multi_agent: false` 单 Agent 串行）**：`步骤3 -> 验收 -> 步骤4 -> 验收 -> 步骤5A -> 验收 -> 步骤5B -> 验收 -> 5C 与 5D 分别实现并分别验收（按功能依赖与 URL 链路优先顺序串行推进，可按切片交替，但不合并两侧验收）-> 步骤6 -> 验收 -> 步骤7 -> 验收 -> 步骤8 -> 验收 -> 步骤9 适用性核对`。本地源码交付不构成步骤 8 的不适用理由；若步骤 9 仅本地运行交付且无外部发布动作，按 `22-stage-gates.md` 第三节登记适用性或实际交付核对方式并写明证据（届时按门控与用户确认执行，不在本阶段预签）。

### 1.3 技术栈确认状态透明声明

- **用户已在步骤 1-2 明确确认的硬约束**（自始生效，无争议）：Python 轻量后端、TypeScript 前端、Turndown（配合 `turndown-plugin-gfm`）在前端浏览器执行、无登录与数据库持久化、静态抓取为主（P0 不引入 Playwright 库或捆绑 Chromium 内核依赖；按 `CHG-20261226-01` 仅对 SPA 空壳回退调用本机已安装 Chrome 做一次性独立无痕 CDP 渲染，见 [ADR-006](arch/ADR-006-SPA空壳本机浏览器渲染回退抓取.md)）、所有前端运行时资源本地打包禁外部 CDN。
- **步骤 3 选型确认经过**：步骤 3 按 `fullstack-general`「技术栈确认引导」向用户弹出了框架/UI 等逐项确认选择框，**用户在会话工具交互中选择了跳过弹窗（未逐项作答）**。依据 `2-tech-arch-rules.md`「前置调研与共识」及「用户已委托/未明确逐项指定时在约束内选定并说明依据」的执行原则，Agent 在已冻结约束内完成了候选比较、精确版本门控与隔离实测，选定推荐方案（React 19 + Vite 7 + TS 5.9 + Radix + Tailwind 4；FastAPI + uv）。本架构及 `dev-info.md`、ADR 中的该部分均如实标注为 **Agent 选定推荐基线**，**不表述为用户已逐项指定**，并作为 `M1-3-r2` 验收摘要「请用户判断」第 1 项请用户随本次验收一并确认（通过后 ADR 状态由 `提议` 转为 `已接受`）。（后续注记：其中「Vite 7」构建工具链子项已于 2026-12-25 由用户明确选择升级至 Vite `8.4.6`，作为 `M1-3-r3` / ADR-005 修订提交，并已于 2026-12-25 经用户「验收通过 M1-3-r3」验收通过正式生效，见 `v1.2` 修订说明。）
- **最小初始化边界**：步骤 3 已完成必要目录骨架（`web/`、`server/`）与 `.gitignore`（含 `/docs/secrets/`），但未在工作区创建 `web/package.json`、`pnpm-lock.yaml`、`server/pyproject.toml` 或 `uv.lock`（按 `12-project-structure.md` 在 5C/5D 前初始化，初始化清单与命令计划已完整写入 `dev-info.md` 与 `tech-stack-selection.md` 第 8 节），也未写业务源码、未建 `STEP-3.md`、未执行 `git init` 或 `git commit`。

## 2. 系统总体架构（对应 `2-tech-arch-rules.md` 3.1）

### 2.1 系统上下文、外部参与者与边界

- **参与者**：单一用户角色（本机/内网操作者，无账号体系）。唯一的权限差异体现为是否在当前单次请求中显式开启“允许抓取内网/本机地址”（`allowPrivate`，默认 `false`）。
- **系统边界内**：
  - **浏览器前端 SPA（核心计算与交互宿主）**：输入采集、会话状态管理、Step 0–8 流水线、Readability 正文提取、Turndown + 自定义规则转换、左右对比渲染、三色去噪标记、统一可视化点选器、图片 `ImageAsset` 映射与 token 级替换、出处元数据组装、导出文件（`.md`/单 HTML/ZIP）生成与目录直写、参数偏好本地白名单存储。
  - **Python FastAPI 后端（薄而稳的 IO 与网络边界服务）**：安全出站 HTTP(S) 抓取（固定已验证 IP、逐跳重定向、超时与大小上限）、HTML/MHTML/ZIP 解包与编码 UTF-8 归一化、图片批量安全下载（防盗链重试、魔数与 SVG 校验、限额与并发控制）、受控临时资源短时存取（`TempResourceRecord` + TTL）、健康检查、本地静态产物托管。后端**不做** HTML→Markdown 转换、不做正文去噪、不持久保存网页正文或转换结果。
- **系统边界外（外部依赖方）**：
  - 用户指定的目标网页服务器及其重定向跳转目标站（HTTP/HTTPS）；
  - 页面引用图片与样式资源所在的服务器（页面抓取后浏览器预览可能加载网页在线 CSS/图片；`本地下载` 模式与导出内嵌拉取由后端向图片服务器发起 HTTP GET）；
  - 可选的企业受信 HTTP 代理（仅当部署者显式配置环境变量 `W2M_TRUSTED_PROXY_URL` 时启用，默认空字符串=禁用代理直连，`trust_env=False`）。
- **不依赖的外部服务**：无数据库、无 Redis、无消息队列、无对象存储、无第三方 SaaS API、无 AI 大模型接口、无外部公共 CDN。

```mermaid
flowchart LR
    U["本机/内网操作者<br/>浏览器访问"] --> SPA["Web2MD 前端 SPA<br/>React + TypeScript<br/>Turndown 在浏览器执行"]
    SPA -->|"同源 /api/v1/*<br/>（开发 5180 经 Vite 代理，运行 18080 同源）"| API["Web2MD 后端 FastAPI<br/>Python 3.13 / 127.0.0.1:18080"]
    API -->|"HTTP/HTTPS GET<br/>固定已验证 IP + Host/SNI 保留<br/>手动重定向 ≤5 跳逐跳 SSRF 校验"| WEB["目标网页服务器<br/>（公网或单次授权的内网）"]
    API -->|"图片 GET<br/>防盗链 Referer 单次重试/魔数/SVG 校验"| IMG["图片资源服务器"]
    API -.->|"默认禁用（trust_env=False）<br/>仅显式配置 W2M_TRUSTED_PROXY_URL 时启用"| PROXY["可选企业受信代理<br/>（默认不存在此路径）"]
    SPA -.->|"预览原网页在线 CSS/图片<br/>（沙箱禁脚本 iframe 内浏览器直连）"| IMG
    SPA --> LS["浏览器 localStorage<br/>仅白名单参数与界面偏好<br/>键 web2md:prefs:v1"]
    API --> TMP["服务端受控临时目录<br/>W2M_TEMP_DIR/web2md<br/>TTL 默认 30 分钟（单调时钟）"]
```

### 2.2 分层架构与模块依赖方向

依赖总原则：**入口层 → 应用编排/服务层 → 领域规则层**；基础设施适配器实现内层声明的接口并被上层注入；**领域层不反向依赖入口/框架层，模块之间无循环 import，不跨模块直接改内部私有状态**。前端 UI 组件不直接写 `fetch` 协议细节或 DOM 清洗逻辑，后端路由函数只做参数接收/依赖注入/响应返回，不持有业务规则。

```mermaid
flowchart TB
    subgraph Browser["浏览器（前端进程内）"]
        UI["UI 层 web/src/views + web/src/components<br/>单页工作台、工具栏、左右对比栏、点选条、高级抽屉、导出弹窗"]
        STATE["应用编排层 web/src/state + web/src/api<br/>sessionReducer / sessionController / prefs<br/>api client（fetch + AbortSignal + zod 边界解析）"]
        CORE["领域核心层 web/src/core（纯 TS，与 React 解耦）<br/>engine（组合门面）→ pipeline（Step 0–8） / turndown（规则工厂）<br/>metadata（出处块） / images（token 映射） / export（导出器） / render（消毒渲染）"]
        HOST["DOM 宿主接口 PipelineDomHost<br/>默认实现：离屏沙箱 iframe（1280×800，禁脚本）<br/>测试实现：注入 Document / 测试宿主"]
        UI --> STATE
        UI --> CORE
        STATE --> CORE
        STATE --> APIHTTP["后端 HTTP /api/v1"]
        CORE --> HOST
    end

    subgraph Server["Python 后端（FastAPI 进程）"]
        R["入口路由层 server/app/api/*<br/>参数解析、Schema 校验、异常映射、调用服务"]
        S["应用服务层 server/app/services/*<br/>fetch_service / file_parse_service / image_service<br/>pinned_http（固定 IP 传输适配） / temp_store（资源登记与 TTL）"]
        D["领域规则层 server/app/domain/*（纯规则）<br/>url_guard / ip_policy / charset_sniff / zip_guard / mhtml_parser / image_guard"]
        C["配置与日志 server/app/core/*<br/>config（pydantic-settings） / constants / logging（脱敏）"]
        R --> S
        S --> D
        S --> C
        R --> C
    end

    APIHTTP -.->|"HTTP JSON / multipart"| R
```

### 2.3 核心模块划分与公开契约

> 表中路径为代码落点计划（步骤 5C/5D 创建）；公开契约只列消费方可依赖的导出符号，内部辅助函数不导出。模块划分遵循“一起变化的规则与数据所有权归一处”，不为单个按钮新建空壳模块。

#### 前端模块（`web/src/`）

| 模块（路径） | 职责 | 拥有的业务规则与数据 | 公开契约（入口与签名级） | 允许依赖 | 禁止依赖 |
|--------------|------|----------------------|--------------------------|----------|----------|
| `types`（`types/models.ts`、`types/api.ts`） | 跨模块类型与 `zod` 契约模型 | `SourceDocument`、`ConversionSettings`、`ConversionResult`、`ImageAsset`、`ExportArtifact` 等 TS 类型与 `zod` schema | `export type SourceDocument / ConversionSettings / ConversionResult / ImageAsset / ExportArtifact`；`export const PrefsSchema`、`FetchResponseSchema` 等 | `zod` | 不得依赖任何业务模块或 React 组件（纯叶子模块） |
| `core/constants.ts` | 集中管理阈值、词根、白名单、限额常量 | 内容模式枚举、噪音词根集合、视频平台域名白名单、去噪几何/字数/链接密度阈值、防抖 300ms、单 HTML 内嵌上限等 | `export const CONTENT_MODES`、`NOISE_CLASS_TOKENS`、`MEDIA_HOST_ALLOWLIST`、`PIPELINE_LIMITS`、`IMAGE_LIMITS`、`PREF_STORAGE_KEY` 等只读常量 | `types`（仅类型） | 不得含运行逻辑或副作用 |
| `core/domHost.ts` | 抽象离屏样式计算所需的沙箱挂载与销毁能力，隔离 DOM 环境 | `PipelineDomHost` 接口与浏览器离屏沙箱 iframe 实现（固定 `1280×800`、`sandbox="allow-same-origin"`、CSP meta `script-src 'none'`） | `export interface PipelineDomHost { mount(srcdocHtml: string): Promise<OffscreenDocHandle>; dispose(handle: OffscreenDocHandle): void }`；`export function createBrowserIframeDomHost(container: HTMLElement): PipelineDomHost` | 浏览器 DOM API、`core/pipeline/securityHtml`（CSP/base 预处理纯函数） | 不实现 Step 1–8 规则，不依赖 React |
| `core/styleProbe.ts` | 批量采集计算样式与几何矩形快照（先读后写），为去噪/折叠判定提供可注入的样式数据源 | `ElementStyleSnapshot`（`display`、`visibility`、`contentVisibility`、`opacity`、`position`、`top`、`bottom`、`left`、`right`、`width`、`height`）与 `StyleProbe` 接口；浏览器实现与 Vitest 快照注入实现 | `export interface ElementStyleSnapshot { display: string; visibility: string; contentVisibility: string; opacity: number; position: string; top: number; bottom: number; left: number; right: number; width: number; height: number }`；`export interface StyleProbe { captureBatch(els: readonly Element[], doc: Document): Map<Element, ElementStyleSnapshot> }`；`export function createBrowserStyleProbe(win: Window): StyleProbe`；`export function createSnapshotMapStyleProbe(map: Map<Element, ElementStyleSnapshot>): StyleProbe`（测试用） | 浏览器 `Window`/`getComputedStyle`/`getBoundingClientRect` | 不做删除决策、不含阈值规则（阈值归 `core/pipeline` 与 `constants`） |
| `core/pipeline/`（`index.ts` 导出公开函数，内部按 `step0Base.ts`…`step8Output.ts` 分文件） | 执行唯一线性流水线 Step 0–8、范围决策、去噪、排除、绝对化、漏斗与 `removedRegions`、质量启发式警告 | 三档 `contentMode` 与锁定优先级、样式表保留到 Step 7 生命周期、`uid` 绑定与 `tabMeta`（含激活状态快照）/`restored` 根豁免规则、各 Step 选择器与阈值规则 | `export async function runPipeline(input: PipelineInput, deps: PipelineDeps): Promise<PipelineOutput>`（`PipelineInput` 含 `html`、`baseUrl`、`settings`；`PipelineDeps` 含 `domHost: PipelineDomHost`、**`styleProbe: StyleProbe`**、`onProgress?: (stage: string) => void`、`signal?: AbortSignal`；`PipelineOutput` 含 `convertedSourceHtml`、漏斗 `source`/`original` 计数基础、`removedRegions`、`warnings`、`sourceMeta` 提取素材等） | `types`、`core/constants`、Readability（只在 `step4Scope.ts` 内 import）、`core/domHost` 与 `core/styleProbe` 接口类型 | **禁止 import** `turndown` 包或 `core/turndown`、`core/export`、React、主页面 DOM 写操作；**禁止绕过 `styleProbe` 直接调用 `window.getComputedStyle`/`getBoundingClientRect`**（统一走快照先读后写） |
| `core/turndown/`（`factory.ts`、规则文件、`d.ts` 辅助类型） | 按 `ConversionSettings` 创建隔离 Turndown 实例，注册自研正确性规则与 GFM 子插件，执行 HTML→Markdown | Turndown 原生参数映射、`bulletListMarker: '-'` 默认值、删除线 `~~...~~`、表格防错列单层转义与 `<br>` 折叠、代码围栏/语言标记、公式 `$`/`$$`、去图片与空链接规则优先级 | `export function createTurndownService(settings: ConversionSettings): TurndownService`；`export function convertHtmlToMarkdown(convertedSourceHtml: string, settings: ConversionSettings): { markdown: string; turndownMs: number }` | `turndown`、`turndown-plugin-gfm`（仅 `tables`、`taskListItems` 命名导出）、`core/constants`、`types` | 禁止 import `pipeline`（由 `core/engine.ts` 单向组合两者）、禁止 import React |
| `core/metadata/`（`sourceMeta.ts`、`frontmatter.ts`） | 真实元数据提取、出处块生成/解析/剥离与 `[0, metadataLength)` 精准替换 | `author`/`published` 只取真实声明、`created` 本地日期 `YYYY-MM-DD`、YAML 双引号转义（用 `yaml` 库）、`quote`/`frontmatter`/`none` 三档格式、Frontmatter 剥离规则 | `export function extractSourceMeta(input: ExtractMetaInput): SourceMeta`；`export function buildMetadataBlock(meta: SourceMeta, style: ConversionSettings["metadataStyle"]): string`；`export function stripFrontmatter(markdown: string): { body: string; data: Record<string, unknown> \\| null }`；`export function replaceMetadataBlock(currentMarkdown: string, oldLength: number, newBlock: string): { markdown: string; metadataLength: number }` | `yaml`、`types` | 禁止依赖流水线或导出模块；不修改非 `[0, oldLength)` 区间字符 |
| `core/images/`（`markdownTokens.ts`、`assetMap.ts`） | 图片语法 token 级词法扫描与地址替换、`ImageAsset` 映射表维护与去重截取、预览地址映射 | 只匹配 `![alt](target)` 图片节点、跳过围栏/缩进代码块与行内代码；仅 `ready` 写 `images/...`；URL 规范化去重（保留 query）、上限 200 张截取、ASCII 文件名映射 | `export function replaceImageTargets(markdown: string, resolve: (target: string, alt: string) => string \\| null): string`；`export function collectMarkdownImages(markdown: string): MarkdownImageRef[]`；`export function mergeImageResults(assets: ImageAsset[], batch: ImageBatchResponse): ImageAsset[]` | `types`、`core/constants` | 禁止对全文做裸 `String.replace` 改图片 URL；不直接发 `fetch`（网络请求由 `state/sessionController` 通过 `api/` 发起） |
| `core/render/`（`markdownRenderer.ts`、`taskListRule.ts`、`previewDoc.ts`） | Markdown→HTML 渲染与 DOMPurify 消毒、任务列表 core rule、左栏预览 srcdoc 包装（CSP meta 注入与**预览链接去 `href` 防自导航**） | `markdown-it` `html:true, linkify:true`、任务列表 `- [x]` 转 disabled checkbox、消毒前预删非 checkbox `input` + DOMPurify `FORBID_TAGS` 与 input 属性强制 hook、预览 CSP `<meta>` 位于 `<head>` 首位（DOM API 插入序列化）、预览 `<a>` 的 `href` 移除并转存 `data-preview-href`（附 `title`） | `export function renderMarkdownToSafeHtml(markdown: string, opts?: { resolveImagePreview?: (target: string) => string }): { html: string; headings: number; tables: number; codeBlocks: number; images: number; textChars: number }`；`export function buildPreviewSrcdoc(sourceHtml: string, opts: { baseUrl?: string; extraCss?: string; resources?: EmbeddedResource[] }): string`（只用于左栏预览 HTML 构造，不改动转换源 HTML） | `markdown-it`、`dompurify`、`core/metadata`（`stripFrontmatter`） | 禁止允许 `<script>`/`on*` 进入预览或输出；预览 srcdoc 中不得残留可导航的 `a[href]`（原始链接地址仅以非导航属性 `data-preview-href`/`title` 保留） |
| `core/export/`（`fileName.ts`、`exportMarkdown.ts`、`exportHtml.ts`、`exportZip.ts`、`liveness.ts`、`folderWrite.ts`） | 文件名清洗、出处/正文最终组装、存活终检、单 HTML 模板内嵌、离线 ZIP 打包、Blob 下载触发与 File System Access 目录直写 | UTF-8 无 BOM、LF 换行、文件名非法字符清洗与 80 字截断、单 HTML 单张 ≤5MB/总 ≤50MB 内嵌上限与在线回退、导出零死链硬断言 | `export function sanitizeFileBaseName(raw: string): string`；`export async function prepareExportBundle(input: ExportInput, io: ExportIo): Promise<ExportBundle>`（`ExportIo` 注入 `fetchResourceBytes` 与 `downloadImageItems` 函数，便于测试注入与解耦网络层）；`export function buildOfflineZip(bundle: ExportBundle): Uint8Array`；`export function buildStandaloneHtml(bundle: ExportBundle, title: string, inlineImages: boolean, io: ExportIo): Promise<{ html: string; summary: ExportArtifact["imageSummary"] }>`；`export function triggerBlobDownload(blob: Blob, fileName: string): void`；`export async function writeToDirectory(handle: FileSystemDirectoryHandle, bundle: ExportBundle, confirmOverwrite: () => Promise<boolean>): Promise<...>` | `fflate`、`core/metadata`、`core/images`、`core/render`、`types` | 禁止修改右栏编辑器 `markdown` 原文（只在 `ExportBundle` 副本上回退）；禁止写入未经终检的 `images/...` |
| `core/engine.ts`（组合门面） | 把一次转换所需的 `runPipeline` → `convertHtmlToMarkdown` → 出处块拼装 → 当前图片模式 token 映射 → `renderMarkdownToSafeHtml` 统计串成纯用例调用 | 端到端本地转换总耗时、流水线输出与 Turndown/出处/图片映射结果的一致性（保证 `ConversionResult` 一次生成自洽） | `export async function convertSourceDocument(source: SourceDocument, settings: ConversionSettings, imageAssets: ImageAsset[], deps: EngineDeps): Promise<ConversionResult>` | `pipeline`、`turndown`、`metadata`、`images`、`render`、`types`、`constants` | 不依赖 React，不直接访问 `localStorage` 或网络 |
| `state/`（`sessionReducer.ts`、`sessionController.ts`、`prefs.ts`） | 会话状态唯一 reducer、异步副作用编排（请求取消、防抖、子批图片调度、dirty 确认快照）、白名单偏好持久化 | 会话状态唯一数据源（`SourceDocument`、`ConversionResult`、`ImageAsset`、`ConversionSettings`、`imageMode`、`backendOnline`、弹窗与加载态、`manualBackup`）；`isDirty` 转移规则；点选快照延迟提交原子性；`localStorage` 白名单读写；**`markdown` 派生更新原子归并** | `export function sessionReducer(state: SessionState, action: SessionAction): SessionState`（`Action` 覆盖 `recomputeCompleted`、`imageBatchCompleted`、`imageModeChanged`、`metadataStyleChanged`、`markdownEdited` 等所有修改 `markdown` 的事件，reducer 内部校验 `documentId`/`computeSeq`/`batchSeq` 并以最新 `state` 纯函数归并图片映射）；`export function createSessionController(dispatch: Dispatch, deps: ControllerDeps): SessionController`；`export function loadPrefs(storage: Storage): Partial<PersistedPrefs>` / `savePrefs(storage: Storage, settings: ConversionSettings, ui: UiPrefs): void` | `types`、`core/engine`（类型或纯入口）、`core/images`、`core/metadata`、`api/` | 组件不绕过 reducer 直接改共享状态对象；**控制器禁止闭包缓存旧 `markdown` 字符串拼好后整体 `dispatch` 覆盖**；`prefs.ts` 绝不写入黑名单字段 |
| `api/`（`client.ts`、`health.ts`、`fetchApi.ts`、`fileApi.ts`、`imageApi.ts`） | 后端 HTTP 协议适配、超时合并 `AbortSignal`、错误体解析为 `ApiError` 类、`zod` 响应边界校验 | `/api/v1` 路径拼接、`VITE_API_BASE_URL` 读取、请求 `camelCase` 字段组装与 `FormData` 字段名 `forcedCharset` | `export class ApiError extends Error { readonly status: number; readonly code: string; readonly details: Record<string, unknown>; readonly requestId: string \\| null }`；`export function checkHealth(signal?: AbortSignal): Promise<HealthResponse>`；`export function fetchByUrl(req: FetchRequest, signal?: AbortSignal): Promise<FetchResponse>`；`export function parseFile(file: File, forcedCharset: string \\| null, signal?: AbortSignal): Promise<FileParseResponse>`；`export function downloadImages(req: ImageDownloadRequest, signal?: AbortSignal): Promise<ImageBatchResponse>`；`export function resourceAbsoluteUrl(previewUrl: string): string` | `types`、`zod` | 不包含 UI 弹窗、不包含去噪或 Turndown 逻辑 |
| `components/picker/`（`pickerLogic.ts` 纯函数 + `PickerOverlay.tsx` 视图） | 点选选择器生成与防过宽预检、候选节点粒度上/下移动、捕获阶段事件与覆盖层坐标计算 | 选择器优先级（`#id` > 标签+有效类短路径 > `:nth-of-type` 限定路径）、命中数预检收窄到唯一节点、上限 `body` 不选 `html`、子级历史栈支持 `↓` 回退 | `export function buildUniqueSelector(doc: Document, target: Element, boundary: Element): string`；`export function adjustCandidate(current: Element, direction: "up" \\| "down", history: Element[], boundary: Element): { next: Element; history: Element[] }`；`export function computeOverlayRects(doc: Document, uids: string[], iframeRect: DOMRect): OverlayBox[]` | `types`、浏览器 DOM API | 不修改被预览网页节点的样式属性；不注入任何脚本进 iframe |
| `views/` 与 `components/`（`WorkbenchPage.tsx`、`input/`、`toolbar/`、`compare/`、`export/`、`feedback/`） | 页面布局、Radix 无头组件 + Tailwind 样式呈现、用户事件转 action/控制器调用、CodeMirror 懒加载封装 | 纯视图局部状态（拖拽中分隔条位置、抽屉展开态、hover 态）；受控组件只反映 props | 导出 `WorkbenchPage` 与各功能 Panel 组件（props 为状态切片与回调）；`CodeEditor` 组件内部 `useEffect` 动态 `import()` CodeMirror 子包（卸载时 `editorView.destroy()`） | `state`（hook 订阅/dispatch）、`api`（经控制器封装，不直接裸写 `fetch`）、`core/images`（预览辅助纯函数，只读）、Radix、`lucide-react`、CodeMirror（懒加载） | **禁止在 JSX/组件里写去噪规则、直接拼未消毒 HTML（除经 `renderMarkdownToSafeHtml` 的字符串）、给 iframe 写 `allow-scripts`、直接读写 `localStorage`** |

#### 后端模块（`server/app/`）

| 模块（路径） | 职责 | 拥有的业务规则与数据 | 公开契约（入口与签名级） | 允许依赖 | 禁止依赖 |
|--------------|------|----------------------|--------------------------|----------|----------|
| `core/config.py`、`core/constants.py`、`core/logging.py` | 环境配置模型、后端限额常量、脱敏结构化日志与 `requestId` 上下文 | `Settings`（`W2M_*` 键映射与范围校验）；上传/抓取/ZIP/图片/TTL 限额常量；日志脱敏格式器（URL 去 query、只记 scheme+host+path 摘要或哈希） | `get_settings() -> Settings`（`lru_cache` 缓存只读配置，测试中 `get_settings.cache_clear()` 重置）；`redact_url(url: str) -> str`；`setup_logging(level: str, log_dir: Path) -> None` | `pydantic-settings`、标准库 | 日志器不得打印请求体/HTML/`data:` 内容或代理凭证 |
| `domain/url_guard.py`、`domain/ip_policy.py` | URL 协议/userinfo/畸形 host 预检与 IP 策略纯函数判定 | `http/https` 白名单、禁 userinfo、显式 CIDR 集（环回/私网/CGNAT 仅开关放行；链路本地/未指定/组播恒拒；IPv4-mapped 解包；`ip.is_global` 兜底） | `validate_http_url(raw: str) -> ValidatedUrl`（不合法抛领域异常 `DomainError(code, message, details)`）；`is_ip_allowed(ip_str: str, allow_private: bool) -> bool`；`classify_blocked_ip(ip_str: str) -> str` | 标准库 `ipaddress`、`urllib.parse` | **禁止 import** `fastapi`、`httpx`、`services`（纯函数无副作用） |
| `domain/charset_sniff.py` | 字节编码嗅探与 UTF-8 解码 | BOM → 前 4096 字节 `<meta>` → HTTP header charset → `utf-8`/`gb18030`/`big5` 严格尝试 → `charset_normalizer` 兜底；`gbk` 用 `gb18030` 解码并如实返回 | `decode_html(raw: bytes, header_content_type: str \\| None = None, forced_charset: str \\| None = None) -> DecodedHtml`（返回 `text`、`charset`、`warnings`） | `charset_normalizer`、标准库 `re`/`codecs` | 不访问网络/磁盘 |
| `domain/archive_rules.py`（ZIP 安全规则） | ZIP 条目路径/属性预检与流式解压字节计数策略、主 HTML 候选排序、包内安全磁盘文件名生成 | 反 Zip Slip、拒符号链接/加密、条目 ≤2000、真实解压字节 ≤50MB、主 HTML 优先级规则、资源扩展名/MIME 安全映射 | `inspect_zip_entry(info: ZipInfo) -> EntryDecision`；`select_main_html(candidates: list[HtmlCandidate], zip_stem: str) -> SelectionResult`；`map_resource_disk_name(index: int, digest_hex: str, kind: str, ext: str) -> str` | 标准库 `zipfile`、`stat`、`posixpath`、`re` | 不直接删除任意路径文件，不写业务响应 |
| `domain/mhtml_parser.py` | MHTML 解析规则与 `Content-Location`/`Content-ID` 多别名索引 | `email` policy 解析、部件 ≤5000/深度 ≤10、quoted-printable/base64 解码、别名规范化与页面 URL 基准 | `parse_mhtml_parts(raw: bytes) -> MhtmlParseResult`（纯内存返回主 HTML 原始字节、页面基准 URL、内嵌部件列表 `[(aliases, content_type, bytes)]` 与未映射统计） | 标准库 `email`、`urllib.parse` | 不读写磁盘 |
| `domain/image_guard.py` | 图片魔数识别与 SVG fail-closed 白名单重序列化 | 8 类位图魔数映射、SVG ≤2MB 预筛 + `defusedxml`（`forbid_dtd=True`）+ 标签/属性/href 白名单 + 重序列化 | `detect_image_format(data: bytes) -> ImageFormat \\| None`（返回 `ext` 与 `mime`）；`is_html_like(data: bytes) -> bool`；`sanitize_svg_strict(data: bytes) -> bytes`（不安全抛领域错误 `SVG_UNSAFE`） | `defusedxml`、标准库 `re`/`xml.etree.ElementTree`（仅序列化已验证元素） | 不做网络下载，不引入 Pillow 等重依赖 |
| `services/pinned_http.py` | 固定已验证 IP 的 `httpx` 传输适配与出站安全 GET 流式执行 | 自定义 `PinnedIpNetworkBackend`（`connect_tcp` 只连已验证 IP 并包装 `httpcore.ConnectError`/`ConnectTimeout`）、`SafeAsyncHTTPTransport`（替换 `self._pool` 为 `httpcore.AsyncConnectionPool(..., network_backend=...)`）、手动 ≤5 跳重定向逐跳预检、总 deadline、禁环境代理 | `async def safe_get_stream(url: str, *, allow_private: bool, headers: dict[str, str], max_bytes: int, connect_timeout: float = 5.0, total_timeout: float = 15.0, referer_retry_base: str \\| None = None, settings: Settings \\| None = None) -> SafeFetchResult`（结果含 `status_code`、`headers`（过滤后）、`body: bytes` 或流式迭代器、`final_url`、`redirect_count`；非 2xx/策略违规抛领域异常） | `httpx`、`httpcore`（含 `httpcore.AsyncConnectionPool`、`AsyncNetworkBackend` 公开类）、`domain/url_guard`、`domain/ip_policy`、`core/config` | 外部模块不得绕过本模块另建裸 `httpx.AsyncClient` 访问 URL；异常包装不吞机器可读前缀 |
| `services/temp_store.py` | 受控临时资源登记表、原子落盘、缓存复用索引、TTL 与三重清理 | `TempResourceRecord` 生命周期 `active → deleting → deleted`、固定 TTL（`time.monotonic()`）、根目录边界校验、URL 哈希缓存复用键 | `class TempStore`：`async def save_bytes(self, data: bytes, *, file_name: str, mime_type: str, origin_kind: OriginKind, set_id: str \\| None = None, source_url: str \\| None = None) -> TempResourceRecord`；`async def get_readable_record(self, resource_id: str) -> TempResourceRecord`（抛 `INVALID_RESOURCE_ID`/`RESOURCE_NOT_FOUND`/`RESOURCE_EXPIRED`）；`async def find_cached_image(self, canonical_url: str, allow_private: bool) -> CachedImageHit \\| None`；`async def delete_set(self, set_id: str) -> None`；`async def cleanup_expired(self) -> int`；`async def startup_sweep(self) -> None`；`async def close(self) -> None` | 标准库 `asyncio`/`hashlib`/`pathlib`/`time`/`uuid`/`os`、`core/config` | 不接受外部传入的绝对路径作为写入目标（`absPath` 只能由 `tempRoot / setId / safeFileName` 生成） |
| `services/fetch_service.py` | URL 抓取用例编排 | 调用预检与 `pinned_http.safe_get_stream`、HTML Content-Type 校验与缺失时字节嗅探、10MB 上限、编码解码；命中 `LIKELY_SPA_SHELL` 时按剩余预算（合计 ≤15s）调用 `browser_render_service` 回退，成功则用渲染 HTML 组装响应，失败/不可用退回静态结果与 `LIKELY_SPA_SHELL` 警告；`finalUrl`/`baseUrl` 一致 | `async def fetch_webpage(req: FetchRequestDTO, settings: Settings) -> FetchResponseDTO` | `domain/*`、`services/pinned_http.py`、`services/browser_render_service.py`、`schemas/*` | 不做 Turndown、不写持久数据库 |
| `services/browser_render_service.py`（`CHG-20261226-01` 新增） | SPA 空壳本机 Chrome 渲染回退（零新依赖 CDP 适配） | 探测本机 Chrome 与 Node（`node` 内置 WebSocket 驱动 CDP）；惰性事件循环 `Semaphore(2)` 限并发；启动临时无痕 `user-data-dir` 与 `--headless=new --no-proxy-server --disable-extensions` Chrome，经 `server/scripts/chrome_cdp_render.mjs` 在 `Fetch.requestPaused` 中做逐请求 DNS/IP 策略拦截（复用 `allowPrivate` 语义，链路本地/组播/未指定恒拒，非 http(s)/data/blob 网络请求拒绝），正文稳定轮询、有界懒加载滚动与 Monaco `getModels()` 按 `data-uri` 物化为 `<pre><code data-code-lang>`；stdin 传 JSON 避免 URL query 进 argv；预算/超时/取消 shielded 杀整个 Chrome 进程树并删除临时 profile；日志经 `redact_url` | `async def render_spa_with_browser(final_url: str, *, allow_private: bool, timeout_s: float) -> BrowserRenderResult`；`def is_browser_render_fallback_enabled() -> bool` | `core/constants.py`、`core/logging.py`、`schemas/fetch.py` 类型边界外的纯值 DTO、`domain/url_guard.py` | 不用 Playwright 库、不捆绑 Chromium、不携带用户 Cookie、不在后端做 HTML→Markdown 转换 |
| `services/file_parse_service.py` | 文件解析用例编排（HTML/MHTML/ZIP） | 扩展名/魔数交叉核验、流式落临时盘 ≤20MB、调用对应解析器、内嵌资源登记与安全 `previewUrl`/`resolvedUrl`/`refs` 映射构建、`NO_BASE_URL`/`ZIP_MAIN_HTML_FALLBACK`/`LOCAL_RELATIVE_RESOURCE_UNMAPPED` 警告 | `async def parse_uploaded_file(stream: BinaryIO \\| UploadFileLike, filename: str, forced_charset: str \\| None, store: TempStore, settings: Settings) -> FileParseResponseDTO`（失败时清理本次创建的 `resourceSetId` 目录与登记项） | `domain/archive_rules.py`、`domain/mhtml_parser.py`、`domain/charset_sniff.py`、`services/temp_store.py`、`schemas/*` | 不把 ZIP 内路径拼成磁盘路径；不向客户端返回 `absPath` |
| `services/image_service.py` | 图片批量下载用例编排（并发/超时/防盗链/去重/缓存/子批取消/累计字节预算） | 去重后 1–200 校验、`sourceType` 三分支、单批并发默认 5（上限 ≤6）、单张 10MB/累计 100MB、批次 120s deadline、防盗链 `Referer` 单次重试（共享单张总预算）、缓存复用前重查当次 SSRF、`.part` 原子改名、单项错误映射 | `async def download_image_batch(req: ImageDownloadRequestDTO, store: TempStore, settings: Settings, cancel_event: asyncio.Event \\| None = None) -> ImageBatchResponseDTO` | `domain/image_guard.py`、`domain/url_guard.py`、`services/pinned_http.py`、`services/temp_store.py`、`schemas/*` | 图片失败不作为整批 4xx/5xx（除整体参数非法）；不写非白名单 MIME |
| `api/`（`router.py`、`health.py`、`fetch.py`、`files.py`、`images.py`、`resources.py`、`errors.py`）与 `main.py` | FastAPI 装配、路由入口、异常到统一错误体转换、`X-Request-Id` 与安全头中间件、CORS、SPA 静态托管与生命周期清理 | 路由前缀 `/api/v1`、错误码 HTTP 映射表、`RequestValidationError` → `422 INVALID_PARAMS`、兜底 `Exception` → `500 INTERNAL_ERROR`（不泄露堆栈）、`SpaStaticFiles` 非 `/api` 回退、CORS 精确白名单 | `app: FastAPI`（`server/app/main.py` 导出）；`include_router` 挂载各子路由 | `fastapi`、`services/*`、`schemas/*`、`core/*` | 路由函数内不写 IP 判定/编码嗅探/ZIP 规则/Turndown 规则；未匹配 `/api` 路径不回退 `index.html` |
| `schemas/`（`common.py`、`fetch.py`、`files.py`、`images.py`、`health.py`） | Pydantic v2 DTO 与 camelCase 别名 | `ContractModel` 基类（`alias_generator=to_camel`、`populate_by_name=True`、`serialize_by_alias=True`、`extra="forbid"`）、字段长度/范围约束 | 各 Request/Response DTO 类（字段与 [api-contract.md](api-contract.md) 第 5 节和数据字典同名同义） | `pydantic` | 不放业务处理函数 |

### 2.4 业务规则唯一权威归属（不变量清单）

| 业务不变量 / 规则 | 唯一权威所有者 | 其他模块如何复用（禁止复制口径） | 可观察验证证据 |
|-------------------|----------------|----------------------------------|----------------|
| SSRF IP 网段放行/恒拒、`allowPrivate` 单次语义 | 后端 `domain/ip_policy.py` + `url_guard.py`（所有网络路径在 `services/pinned_http.py` 内强制调用） | 前端 `URL 输入框` 只做非空与 `http(s)` 前缀提示性预检，不以预检通过替代后端拦截；图片缓存复用也调同一函数 | Pytest 参数化安全测试（页面与图片双入口、重定向逐跳、零 TCP 到达断言） |
| 编码嗅探顺序与 `gbk`→`gb18030` 解码口径 | 后端 `domain/charset_sniff.py` | 前端只传 `forcedCharset` 下拉值并展示后端返回的 `charset`，不自行解码上传二进制 | Pytest GBK 无 meta/GB18030/Big5/BOM/手动指定用例 |
| 去噪流水线 Step 0–8 顺序、词根/密度/几何阈值、样式表生命周期 | 前端 `core/pipeline/`（由 `core/engine.ts` 统一调用） | 左栏“仅看转换范围”直接展示其输出的 `convertedSourceHtml`；统计函数从同一 DOM 计算，UI 组件不写第二份 `display:none` 判断 | Vitest 规则用例 + 真实 Chrome 样式与基准视口用例 |
| 图片“只有 `ready` 才写 `images/...`”与 token 级替换 | 前端 `core/images/`（`mergeImageResults` 与 `replaceImageTargets`） | `state/sessionController` 只在拿到 API-4 成功项后调用；导出器只消费当前 `markdown` 并经存活终检 | Vitest 代码块保护/手改保护/取消/重试断言；步骤 8 独立解包回读 |
| 出处块区间 `[0, metadataLength)` 与 Frontmatter 剥离 | 前端 `core/metadata/` | 右栏预览、单 HTML 导出、`ConversionResult.markdown` 拼接全部调用 `buildMetadataBlock` 与 `replaceMetadataBlock`/`stripFrontmatter` | Vitest 手改正文保留断言 + PRD P0-7 用例 7/8、P0-5 用例 16 |
| 临时文件路径、TTL 与访问权限 | 后端 `services/temp_store.py` | `file_parse_service`/`image_service` 只调 `TempStore.save_bytes` 写文件；API-5 路由只调 `store.get_readable_record` 取对象后流式返回，绝不自行拼路径读盘 | Pytest 路径逃逸/过期/重启清理/并发删除测试 |

### 2.5 核心调用链路与数据流（同步/异步、读写、失败与降级）

#### 链路 A：在线 URL 转 Markdown（第一重点主链路）

```mermaid
sequenceDiagram
    participant U as 用户（浏览器）
    participant UI as Workbench / InputBar
    participant SC as sessionController
    participant API as api/fetchApi.ts
    participant BE as FastAPI fetch 路由
    participant FS as fetch_service + pinned_http
    participant EN as core/engine.ts（流水线+Turndown）

    U->>UI: 输入 URL 按 Enter / 点“解析并转换”
    UI->>SC: submitUrl(url, allowPrivate, forcedCharset)
    SC->>SC: 前端非空/http(s) 预检；取消旧 AbortController；requestSeq+1；置 loading（按钮禁重）
    SC->>API: fetchByUrl({url, allowPrivate, forcedCharset}, signal)
    API->>BE: POST /api/v1/fetch（JSON camelCase）
    BE->>FS: fetch_webpage(dto, settings)
    FS->>FS: 协议/userinfo 预检 → DNS 全量解析 → fail-closed IP 判定 → 固定 IP 连接（SNI/Host 保留）<br/>手动重定向 ≤5 逐跳校验、总 deadline 15s、流式 ≤10MB
    FS->>FS: 编码嗅探与 UTF-8 归一、提取 title、生成 warnings
    opt 静态 HTML 命中 LIKELY_SPA_SHELL 且回退开启可用（剩余预算 ≥4s）
        FS->>FS: browser_render_service 调用本机 Chrome 一次性 CDP 渲染<br/>（逐请求 SSRF 拦截、文本稳定、懒加载滚动、Monaco 模型物化、总预算 ≤15s）
        alt 渲染得到有效非空壳正文且 ≤10MB
            FS->>FS: 改用渲染后 DOM HTML（charset=utf-8，finalUrl/baseUrl 同步）且不附 LIKELY_SPA_SHELL
        else 回退失败/超时/不可用/仍为空壳
            FS->>FS: 保留原静态 HTML 与 LIKELY_SPA_SHELL 警告（前端给出一键文件导入按钮）
        end
    end
    alt 后端拦截/超时/非 2xx 上游/非 HTML
        FS-->>BE: 抛 DomainError(code)
        BE-->>API: HTTP 4xx/5xx 统一 {error:{code,message,details,requestId}}
        API-->>SC: reject ApiError（若网络层断开触发 healthCheck）
        SC->>UI: 错误 Alert + requestId；保留上一次 SourceDocument 与右栏 Markdown
    else 抓取成功
        FS-->>API: 200 FetchResponse
        API->>API: zod 解析校验响应结构
        API-->>SC: FetchResponse
        SC->>SC: 校验 seq == 最新 requestSeq 且未取消；构造新 SourceDocument（新 documentId）<br/>清空点选会话栈/includeSelector/customCssSelectors，isDirty=false（新输入）
        SC->>EN: convertSourceDocument(source, settings, assets, deps)
        EN->>EN: Step 0–8（离屏 iframe srcdoc 挂载一次，计算样式先读后写）→ Turndown 自定义规则<br/>→ buildMetadataBlock → 图片 token 同步（默认 online）→ 三段漏斗与警告合并
        EN-->>SC: ConversionResult（isDirty=false）
        SC->>UI: 提交会话状态：左栏预览/源码、右栏 Markdown、漏斗统计、顶部非阻断警告汇总
    end
```

- **失败与降级细节**：上游 HTTP 403 时后端返回 `502 UPSTREAM_HTTP_ERROR` 且 `details.upstreamStatus=403`，前端提示“目标站点拒绝访问（HTTP 403，可能有反爬或防盗链），可尝试浏览器另存为网页文件后导入”并提供一键切到 `网页文件` 标签；静态结果疑似 JS 空壳本身不是错误：先按 `CHG-20261226-01`/`ADR-006` 尝试本机 Chrome 渲染回退，成功时返回 200 完整渲染 HTML 并正常进入流水线转换（左栏看到渲染后的页面结构，右栏输出对应正文）；回退关闭、不可用、超时或仍为空壳时返回 200 静态 HTML + `LIKELY_SPA_SHELL` 警告，正常进入转换并在顶部琥珀警告区提示一键「改用网页文件导入」兜底。参数调优阶段（后续链路 D）绝不重新请求 `/fetch`。参数调优阶段（后续链路 D）绝不重新请求 `/fetch`。

#### 链路 B：本地网页文件导入（第二重点）与粘贴 HTML（辅助）

- **文件导入（异步）**：拖拽/点击选文件 → 多文件取首个合法并提示“当前版本一次处理一个文件” → 前端扩展名与 20MB 大小预检 → `api/fileApi.parseFile`（`FormData` 键 `file` 与可选 `forcedCharset`，`AbortController` 支持取消）→ 后端 `file_parse_service` 流式写临时文件计数（>20MB 即删并返回 413）→ 分支解析：
  - `.html/.htm`：`charset_sniff.decode_html`；提取真实外部 `baseUrl`（canonical/og:url/Chrome `saved from url` 注释，无则 `""`）。
  - `.mhtml/.mht`：`mhtml_parser.parse_mhtml_parts`（纯内存解析主 HTML 与部件别名，限制部件 ≤5000/深度 ≤10）→ 内嵌非主 HTML 资源经魔数/类型安全命名后写 `TempStore` 登记 → 生成 `EmbeddedResource[]`（含 `refs`、`resolvedUrl`、`previewUrl`）。
  - `.zip`：`archive_rules` 逐条预检 + 256KB 分块流式解压落盘计数（任一违规**整批清理本次 `resourceSetId` 目录**并返回对应 ZIP 错误码）→ `select_main_html` 选主入口 → 提取 `baseUrl` → 扫描主 HTML 属性值建立 `rawAttr ↔ 包内文件` 对应并计算 `resolvedUrl` 与 `refs` → 登记非 HTML 资源。
  - 后端返回 `FileParseResponse` → 前端构建 `SourceDocument`（`sourceType` 映射 `html`/`mhtml`/`zip`）→ 进入与链路 A **完全相同**的 `convertSourceDocument`（复用全部防漏防重规则）。左栏预览渲染器额外把命中 `EmbeddedResource.refs` 的图片/样式引用替换为绝对 `previewUrl`（`new URL(item.previewUrl, window.location.origin).href`），保证 ZIP/MHTML 图片在左栏直接显示。
- **粘贴 HTML 与内置示例（同步输入 + 异步流水线）**：零后端请求；粘贴纯文本不含 HTML 标签时返回警告/确认提示，用户选“按纯文本段落转换”则用 DOM `textContent` 转义后按段落包 `<p>` 生成 HTML；内置示例从 `core/samples/` 常量直接载入（`sourceType: "sample"`），断网/后端停止也可完整转换与导出。

#### 链路 C：参数变更防抖重算与 dirty 保护（同步交互 + 异步重算）

1. 用户在高级抽屉改 Turndown/GFM/去噪/正确性开关，或切换内容模式、手输 CSS：派发 `settingsChanged(patch)`；若用户在高级抽屉手动改了预设内参数，reducer 把 `preset` 置为 `"custom"`。
2. 控制器启动 **300ms** 防抖计时器（新变更重置计时；UI 立即显示“待重算/应用中”轻提示，输入框本身立即可继续打字不卡顿）。
3. 防抖到期后控制器检查 `state.result?.isDirty` 与变更类型：
   - **重转类变更**（参数、`contentMode`、去噪开关、`customCssSelectors`、点选正文/点选排除/撤销/重置）且 `isDirty === true`：不直接重算，打开单例 `ConfirmReconvertDialog`（Radix Dialog），保存 `pendingAction`（最新的目标 settings/点选快照）。
   - **非重转类变更**（仅 `metadataStyle` 切换）：不弹覆盖确认、不重跑流水线，直接调用 `replaceMetadataBlock(currentMarkdown, oldMetadataLength, buildMetadataBlock(sourceMeta, nextStyle))` 精准替换文首出处块区间，正文手改逐字保留，`isDirty` 维持原值。
4. 弹窗按钮（PRD P0-6 允许“覆盖重转 / 取消”并支持先保留可恢复临时副本）：
   - `覆盖重转（已暂存手改副本）`：把当前手改 `markdown` 存入会话内存单槽 `manualBackup`（顶部“已手动修改”徽标旁在存在备份时提供“恢复手改备份”入口，用户可一键找回覆盖前版本），然后提交目标 settings 并重算。
   - `取消`：放弃 `pendingAction`；若是点选操作，**生效的 `includeSelector`/`pickedExcludeStack` 从未被修改**（点选采用“候选快照暂存、确认后才 commit”机制），左栏高亮与右栏 Markdown 保持完全一致，彻底避免“UI 已变但 Markdown 没重算”或“回滚不干净”的状态错位。
5. 未手改或确认后重算：控制器在后台异步执行 `convertSourceDocument`（开始前 `await new Promise(r => setTimeout(r, 0))` 先让出一帧保证“应用中”状态绘制），完成后核对 `sourceDocument.documentId` 与重算序号（防止重算期间用户加载了新 URL 导致旧转换结果覆盖新文档），通过后才提交 reducer。重算不发起任何后端网络请求。
6. **并发归并红线（S3 整改）**：重算完成不通过 `setMarkdown(控制器缓存的旧字符串)` 方式写状态，而是 `dispatch({ type: 'recomputeCompleted', documentId, computeSeq, result })`；reducer 核对 `documentId` 与 `computeSeq` 仍为当前最新才原子替换 `ConversionResult`（手改 `isDirty` 已在重算前经确认清零或保留用户确认后的新值）。

#### 链路 D：图片本地下载、双向切换与预览联动（异步子批 + 本地 token 映射）

```mermaid
sequenceDiagram
    participant U as 用户
    participant SC as sessionController
    participant IM as core/images
    participant API as api/imageApi.ts
    participant BE as FastAPI images 路由
    participant IS as image_service（并发5/防盗链/魔数/SVG/TempStore）
    participant UI as 右栏 Markdown / 预览

    U->>UI: 图片处理切到“本地下载”
    UI->>SC: toggleImageMode("local")
    SC->>IM: 扫描当前 markdown 图片 token（跳过代码块）+ 按 URL/sourceRef 去重
    alt 超过 200 张
        SC->>UI: 截取前 200 项并提示“共 N 张，本次前 200 张，其余保留在线链接”
    end
    SC->>SC: 标记待下载项 status=downloading；按顺序切为 10 项/子批
    loop 顺序派发子批（记录累计落盘字节，达 100MB 停止后续子批）
        SC->>API: POST /api/v1/images/download（当前子批 items + baseUrl + 当次 allowPrivate）
        API->>BE: HTTP 请求（携带 signal）
        BE->>IS: download_image_batch（内部并发 5，单张总超时 15s）
        alt 用户点击“取消”
            U->>UI: 点击进度胶囊旁“取消”
            UI->>SC: cancelImages() → abort() 当前子批 + 清空待派发队列
            SC->>UI: 已完成子批的 ready 项保持 images/... 与预览映射；未完成项保持在线 URL；提示已保留数量
        else 子批正常返回
            IS-->>API: 200 ImageBatchResponse（逐项 ready/failed + summary）
            API->>API: zod 校验
            SC->>IM: mergeImageResults（仅 ready 项写 localPath=relativePath）
            SC->>SC: 重新读取最新右栏 markdown，执行图片 token 级替换（只改仍匹配对应原始引用的图片节点）
            SC->>UI: 更新右栏（手改正文不动）、预览（images/... 映射 previewUrl 显示）、进度与失败明细胶囊
        end
    end
```

- **关键防覆盖设计（reducer 原子归并，S3 整改）**：图片下载过程中用户仍可浏览左栏、修改右栏文字或调整参数。子批 API-4 返回后，控制器**不缓存不拼接 `markdown`**，只派发 `dispatch({ type: 'imageBatchCompleted', documentId, batchSeq, response })`；由 `sessionReducer` 以当前最新 `state` 中的 `markdown` 调用 `replaceImageTargets` 做图片 token 级纯函数合并并同步更新 `ImageAsset[]`（reducer 核对 `documentId` 一致且该项仍处于对应下载任务批次），这样用户在下载/重算交叉期间的手改正文与最新重算结果绝不会被旧闭包覆盖。
- **双向无损切换**：切回 `online` 时纯前端在图片 token 上把 `localPath`（如 `images/img-001-abcd1234.png`）按 `ImageAsset.localPath → originalUrl` 反查表还原（`originalUrl` 非空时；为空则保留原状态并提示该内嵌图无在线源），不重新触发转换、不动正文手改。调参重转后若 `imageMode="local"`，在新生成的 `rawBodyMarkdown` 上按最新 `ImageAsset` 映射同步一次本地路径，新出现未下载的图片自动补入下载队列（仍受 200/100MB 限额）。
- **失败明细与重试/移除**：点击状态胶囊展开失败列表（显示截断 URL 可一键复制完整 URL、`errorMessage` 与类别），提供：① `重试失败项`（只把 `status="failed"` 的子集重新按子批发给 API-4，已成功 `ready` 项不重复下载）；② `移除失败图片引用`（用户显式点击并二次确认或轻确认后，通过 `replaceImageTargets` 把当前仍为 `failed` 的图片 token 替换为空串并统计移除数量，结果存入 `manualBackup`/支持撤销恢复——通过将移除前 `markdown` 存入 `manualBackup` 提供“撤销移除”按钮，满足 PRD“可撤销”）；③ 切回 `online` 一键全部还原在线链接。

#### 链路 E：导出前存活终检与各格式导出（读取网络 + 本地生成文件）

详细接口字节拉取与回退规则见 [api-contract.md 5.6](api-contract.md#56-api-5-get-apiv1resourcesresourceid) 与第 6 节导出规范；核心时序为：读取当前生效 `markdown` → 提取图片 token 中的 `images/...` 引用 → 并发受限（并发 5）对每项调用 API-5（`cache: "no-store"`）实拉字节建立 `exportImageMap: Map<string, Uint8Array>`（key 为导出副本中该图片最终引用的 `images/<file>`）→ 对失败项按 `ImageAsset.originalUrl`（合法 http(s)）或 `sourceRef`（`data` 源）调一次 API-4 重下（同样过 SSRF 与魔数）→ 重下成功用返回的新 `previewUrl` 再拉取字节写入 `exportImageMap`（若返回新文件名则同步更新导出副本 `markdown` 中的图片 token 目标）→ 仍失败的项在导出副本回退为 `originalUrl`（无合法在线源则移除该图片 token 并计数）→ 按格式生成交付物前执行硬断言。

## 3. 技术栈选型与版本基线（对应 `2-tech-arch-rules.md` 3.2）

### 3.1 选定技术栈汇总（精确版本基线：`v1.2` 已随 `M1-3-r3` 于 2026-12-25 用户验收通过生效；其余非工具链子项承 `M1-3-r2` `v1.1`）

| 层 | 选型与精确版本 | 包管理/构建 | 选型依据（长期可维护、生态、测试与退出成本） | 决策记录 |
|----|----------------|-------------|----------------------------------------------|----------|
| 项目拓扑 | 分离式：`web/`（React SPA）+ `server/`（FastAPI） | 前端 `pnpm 12.23.0`；后端 `uv 0.13.5` | 浏览器内 Turndown 实现调参零网络开销与离线降级；Python 后端保持轻量且复用系统 HTTP/邮件/ZIP 能力；本地运行单端口同源部署退出成本低（无容器/无外部 DB 绑定） | [ADR-001](arch/ADR-001-前后端技术栈与本地资源打包选型.md)、[ADR-003](arch/ADR-003-本地交付运行形态与端口约定.md) |
| 前端框架、构建工具与语言 | React `19.3.1`（`react-dom 19.3.1`）+ Vite `8.4.6` + `@vitejs/plugin-react 6.4.0` + TypeScript `5.9.3`（`engines.node >=22.22.2`，`M1-3-r3` 已生效） | pnpm `12.23.0`，`minimumReleaseAge: 1440` 零豁免，`packageManager: pnpm@12.23.0`；本机运行脚本用 Node 24 经 corepack 驱动 pnpm | TS 全链路同语言共享类型；`useReducer` + Context + 纯 TS 控制器即可承载单文档状态（不引 Redux/Zustand）；Vite `8.4.6` 采用 Rolldown `1.6.0` 打包与 OXC minify（`resolveConfig` 实测 `minify: 'oxc'`），工作区实测内部构建 344～346ms（Vite 7 基线约 3.07s），项目包锁条目 368→321；TS `5.9.3` 兼容 `typescript-eslint` peer `<6.1.0`（TS `7.1.2` 实测 eslint 崩溃已排除）；`engines.node >=22.22.2` 规避早期 Node 22 缺 `createZstdDecompress` | [ADR-005](arch/ADR-005-前端构建工具链升级至Vite8与Rolldown.md)（`已接受`，部分取代 ADR-001 Vite 子项）、[ADR-001](arch/ADR-001-前后端技术栈与本地资源打包选型.md)；[vite8-toolchain-upgrade-research.md](research/vite8-toolchain-upgrade-research.md)；[tech-stack-selection.md](research/tech-stack-selection.md) 3.2（历史候选） |
| UI 组件与样式 | Radix UI Primitives（`checkbox 1.4.6`、`dialog 1.3.6`、`popover 1.4.1`、`radio-group 1.5.6`、`select 2.5.1`、`tooltip 1.5.1`）+ Tailwind CSS `4.3.5`（**归入 `devDependencies`**，与 `@tailwindcss/vite 4.3.5` 同为构建期依赖）+ `lucide-react 1.96.0`（运行时 `dependencies`，`M1-3-r3` 已生效） | Vite 本地打包全部 CSS/图标，无外部 CDN | 无头可访问原语（键盘、焦点管理、aria 内置）与 Tailwind 设计 token 完全贴合 PRD 6.2 浅色开发者工具风；`tailwindcss` 只在构建时生成静态 CSS，运行时不依赖其 JS 包（归入 devDependencies 语义更规范，已实测移组后 `vite build` CSS 编译正常、`pnpm audit` 0 漏洞）；`lucide-react 1.96.0` 已满 24h 冷静期（原 1.94.0 仅因当时不足 24h 选） | ADR-001、[ADR-005](arch/ADR-005-前端构建工具链升级至Vite8与Rolldown.md)（图标版本子项已生效）；步骤 5A 据此固化为视觉与组件样式基线 |
| 编辑器 | CodeMirror 6 细分子包（`@codemirror/state 6.7.6`、`view 6.44.4`、`commands 6.11.2`、`lang-html 6.4.12`、`lang-markdown 6.5.3`），动态 `import()` 懒加载 | 独立 chunk，不进首屏静态闭包 | 模块化精确按需组装行号/语法高亮/查找键位，不装 `codemirror` meta `basicSetup` 与暗色主题；支持只读 HTML 源码与可编辑 Markdown 两种模式（`view@6.44.5` 在安装时点包龄 19.60h 未满 24h，保持 `6.44.4`） | ADR-001 |
| 转换与正文 | Turndown `7.2.5` + `turndown-plugin-gfm 1.0.2`（只用 `tables`、`taskListItems`）+ `@mozilla/readability 0.6.0` | 本地 npm 打包 | PRD 指定 Turndown；GFM 插件缺陷部分由自研 `addRule` 规则定点替换（见第 5 节）；Readability 为 Firefox Reader View 官方独立库（Apache-2.0） | ADR-001、项目规则 |
| 渲染、消毒、YAML、ZIP、校验 | `markdown-it 15.2.1` + `dompurify 3.5.2` + `yaml 2.9.1` + `fflate 0.8.4` + `zod 4.6.7`（`markdown-it` 版本为 `M1-3-r3` 已生效版本） | 本地 npm 打包 | 全部主流维护线；`markdown-it 15.2.1` 自带 `.d.mts` 类型（不装 `@types/markdown-it`，包龄 49.67h 已满冷静期）；`dompurify` 自带类型（不装 `@types/dompurify`）；`fflate` 纯 MIT 且轻量（不选双许可 `JSZip`）；`zod` 统一 localStorage 与网络边界校验 | ADR-001、[ADR-005](arch/ADR-005-前端构建工具链升级至Vite8与Rolldown.md)（markdown-it 版本子项已生效）、tech-stack-selection |
| 后端框架与服务 | FastAPI `0.168.4`（不加 `[standard]`）+ Uvicorn `0.58.0` + `watchfiles 1.3.0` | `uv` 精确 `==` + `uv.lock` | ASGI 异步流式与 Pydantic v2 参数模型校验；`watchfiles` 解决 Windows 重载漏检；基础包自带 `opentelemetry-api`（不配置 exporter 不外发遥测） | ADR-001、ADR-004 |
| 后端 HTTP/解析/配置 | `httpx 0.29.0`、`python-multipart 0.0.37`、`charset-normalizer 3.5.3`、`pydantic-settings 2.16.4`、`defusedxml 0.7.1`；MHTML 用标准库 `email`、ZIP 用标准库 `zipfile`、URL/IP 用 `urllib.parse`/`ipaddress` | `uv` | 零重型解析库（无 BeautifulSoup/lxml/Pillow 强依赖）；`httpx`+`httpcore` 支持自定义 `network_backend` 固定 IP 连接（保留 SNI/Host）；标准库 `email` 原生支持 quoted-printable/base64 与 MIME 多部分 | ADR-004 |
| 数据库与中间件 | **无**（无数据库、无 ORM、无 Redis、无 MQ、无对象存储、无 Docker 要求） | — | PRD 与用户已确认无持久化；会话驻留浏览器内存，临时资源用内存登记表 + 受控临时目录 TTL | ADR-002 |
| 质量与测试工具 | 前端：Vitest `5.1.2` + jsdom `31.3.0`（仅 dev）、ESLint `10.17.0` + `@eslint/js 10.0.1` + `typescript-eslint 8.77.0`、`@types/*`（`node 24.19.5`、`react 19.3.4`、`react-dom 19.3.0`、`turndown 5.0.6`）；后端：pytest `9.2.0` + pytest-asyncio `1.5.0` + ruff `0.17.8` + mypy `2.5.0`（dev 组）；漏洞审计：`uvx pip-audit==2.10.1` 与 `pnpm audit --registry=https://registry.npmjs.org`；真实浏览器：Chrome DevTools MCP 或 `--incognito` 独立临时 profile Chrome | 全部锁入各自 lock 文件；`pip-audit` 不进项目依赖 | ESLint 9.39.5 已弃用故选 ESLint 10（与 typescript-eslint peer `^10.0.0` 兼容）；Vitest `5.1.2` peer 支持 Vite `^8.0.0`，Vite 8 下全量 147/147 通过；原 `M1-3-r2` 时因不足 24h 冷静期暂缓 `markdown-it 15.2.1` 与 `lucide-react 1.96.0` 的排除条件已于 2026-12-25 自然解除（见 ADR-005 与升级调研记录） | tech-stack-selection 第 2、3、4 节；[vite8-toolchain-upgrade-research.md](research/vite8-toolchain-upgrade-research.md)（`M1-3-r3` 已生效） |

### 3.2 候选比较证据摘要（实测而非纸面估算）

完整 5 组构建产物与审计数据见 [tech-stack-selection.md 3.1](research/tech-stack-selection.md)（2026-12-24 复跑一致）：

| 候选组合 | 首屏静态入口闭包 gzip | 懒加载分包 gzip | 首屏 + 懒加载若全部加载合计 gzip（仍远低于 800 KB） | 选择评价 |
|----------|----------------------|------------------|----------------------------------------------------|----------|
| React + Radix + Tailwind（推荐） | **248.5 KB**（JS 245.3 + CSS 3.2） | 172.0 KB | **420.5 KB** | 视觉定制与 TypeScript 纯逻辑组合最直接；首屏静态闭包仅为预算的 31% |
| React + AntD `6.7.4` | 342.5 KB | 172.0 KB | 514.5 KB | 默认中后台风格定制成本高，体积更大 |
| Vue `3.5.48` + Reka UI + Tailwind | 206.8 KB（JS 203.6 + CSS 3.2） | 174.9 KB | 381.7 KB | 体积最小（比推荐方案少 41.7 KB），同样达标的强备选；用户若偏好 Vue 可在验收时提出 |
| Vue + Element Plus `2.14.10` | 286.7 KB（CSS 47.2 KB） | 172.0 KB | 458.7 KB | CSS 体积大、企业后台风格，不推荐 |
| Vue + Naive UI `2.45.3` | 257.0 KB | 172.0 KB | 429.0 KB | 引入整套主题运行时，定制灵活性不优于无头原语方案 |

排除版本关键事实（`typescript@7.1.2` 超 peer `<6.1.0`、`vite@8.4.5` 新 Rolldown 大版本刚发 2.35 天、`markdown-it@15.2.1` 12.9h 与 `lucide-react@1.96.0` 10.5h 不足 24h 冷静期、`eslint@9.39.5` 官方标 deprecated、`lucide-vue`/`lucide-vue-next` deprecated、`codemirror` meta 包体积冗余）全部记录在 `tech-stack-selection.md` 3.2 节并附解除条件。

## 4. 转换流水线实现规范（P0-5：Step 0 → Step 8）

### 4.1 集中常量与 DOM 宿主接口

- **常量集中管理**（`web/src/core/constants.ts` 单一来源，测试直接引用常量名；界面帮助文案引用同一阈值描述）：

  | 常量名（语义） | 值 | 用途与防误伤规则 |
  |----------------|----|------------------|
  | `PIPELINE_VIEWPORT_WIDTH` / `HEIGHT` | `1280` / `800` | 离屏 iframe 固定视口尺寸，保证去噪结果不随用户主窗口缩放漂移 |
  | `PARAGRAPH_LONG_CHARS` | `80` | 折叠恢复候选段落的“长段落”字数门槛（去全部空白后的字符数） |
  | `FOLD_RESTORE_MIN_PARAS` | `2` | 折叠隐藏容器恢复所需的最少 ≥80 字段落数 |
  | `EFFECTIVE_TEXT_MIN_CHARS` | `80` | 智能正文有效判定与弹窗/SPA 空壳启发式的文本长度参考线 |
  | `MIN_CONTENT_IMAGES` | `3` | 图片型教程“有效正文”与“去噪保护”的内容图数量门槛（排除 ≤2px 追踪/图标） |
  | `LONG_CONTENT_PROTECT_PARAS` | `2` | 分词特征去噪保护线：候选块内含 ≥2 个 ≥80 字段落则不按词根直接删 |
  | `LINK_DENSITY_MAX_CHARS` / `LINK_DENSITY_RATIO` | `200` / `0.6`（60%） | 非 `<p>` 容器文本 <200 字且链接文本占比 ≥60% 才判高链接密度；受正文列表保护规则约束 |
  | `BODY_LIST_ITEM_MIN_CHARS` | `25` | `<main>`/`<article>` 内 `<ol>/<ul>` 列表若每条目文本均 ≥25 字则受高链接密度保护不删 |
  | `ADJACENT_DUP_MIN_CHARS` | `20` | Step 5② 相邻兄弟 `<p>`/`<pre>` 规范化文本去重最小长度 |
  | `FLOAT_TOP_BOTTOM_MAX_OFFSET` / `FLOAT_BAR_MAX_HEIGHT` | `20` / `140` | 贴顶/底偏移 ≤20px 且高 ≤140px 的 fixed/sticky 横条才属几何候选 |
  | `FLOAT_SIDE_MAX_WIDTH` | `120` | 贴左/右挂件宽度 ≤120px 才属几何候选 |
  | `FLOAT_AREA_MAX_RATIO` | `0.15`（15%） | 小浮层面积占基准视口比例上限（仅对带明显弹窗/关闭特征的容器生效） |
  | `DECORATIVE_SVG_MAX_SIZE` | `24` | 装饰小图标 svg 清理上限（宽高均 ≤24px 或位于 `button`/`[aria-hidden="true"]` 内且无正文文本） |
  | `NOISE_CLASS_TOKENS` | `["ad", "ads", "advert", "popup", "modal", "sidebar", "recommend", "related", "share", "qrcode", "comment", "comments"]` | 按 `[-_\s]+` 切分 `class` 与 `id` 成小写 token 后**精确等于**词根才命中（`ad-slot`、`ad_banner` 命中 `ad`；`header` 不在词根表中、`download`/`read`/`loading` 也不会因包含 `ad` 字符串而误伤）；`comment`/`comments` 落实 H-13“评论区默认不进正文” |
  | `MEDIA_HOST_ALLOWLIST` | `["bilibili.com", "youtube.com", "youtube-nocookie.com", "youtu.be", "v.qq.com", "youku.com", "vimeo.com"]` | 匹配规则：`hostname` 小写去末尾 `.` 后**等于**某域名或以 `"." + 域名` 结尾（自然覆盖 `player.bilibili.com`、`www.youtube.com`、`player.vimeo.com` 等子域，同时拒绝 `bilibili.com.evil.com`、`fake-bilibili.com`） |

- **`PipelineDomHost` 抽象**：`runPipeline` 不直接依赖全局 `document` 创建 iframe，而是接收 `deps.domHost`。浏览器实现创建一个 `position:fixed; left:-10000px; top:0; width:1280px; height:800px; border:0; visibility:hidden; pointer-events:none;` 的 `<iframe sandbox="allow-same-origin">`（**永不带 `allow-scripts`**），通过 `srcdoc` 挂载 HTML，等待 `load`（超时 5s 保护 reject，调用方 `finally` 中销毁 iframe）后返回 `contentDocument` 句柄；Vitest 单元测试注入 jsdom 文档宿主测试纯 DOM 规则（计算样式部分标注由真实 Chrome 测试覆盖），真实浏览器验证由 Chrome DevTools MCP 执行。
- **`StyleProbe` 几何与计算样式快照接口（I3 整改，强制所有样式/几何读取走此接口）**：`pipeline` 内部在 Step 3③、Step 4 尺寸判定与 Step 5 开始时统一调用 `styleProbe.captureBatch(elements, workDoc)` 一次性批量读取 `getComputedStyle` 与 `getBoundingClientRect()` 生成 `Map<Element, ElementStyleSnapshot>`，读取阶段**零 DOM 写操作**，随后所有隐藏/悬浮/尺寸判断只查快照 Map 不碰实时 DOM。Vitest 单元测试通过 `createSnapshotMapStyleProbe(预置快照 Map)` 注入明确的浏览器级矩形与样式值（例如 `width:1400, height:300` 的大横幅不被当作 `0×0` 小浮层误删）；涉及真实 CSS 级联与布局的用例在真实 Chrome 离屏 iframe 中执行（实测 jsdom 默认 `getBoundingClientRect()` 恒返回 `0×0`，直接依赖它会导致测试失真，禁止在 jsdom 默认零矩形上做几何断言）。

### 4.2 文档树与 `uid` 生命周期模型（消除树错位）

1. **两棵关键 DOM 树 + 一棵只读序列化源**：
   - `sourceDoc`：由输入 HTML 经 `DOMParser.parseFromString(html, "text/html")` 解析得到的内存游离原始文档，Step 0 注入 `<base>` 并给所有元素写入 `data-w2m-uid="1..N"` 后**不再做任何内容删除**（保留完整原始结构作为漏斗“原始输入”统计与映射依据）。左栏“完整原网页”预览 HTML 也由它派生（预览副本中保留 `data-w2m-uid` 供覆盖层定位，同时注入 CSP meta 并把包内资源地址替换为 `previewUrl`）。
   - `workDoc`（离屏渲染树）：把 Step 0 处理后的 `sourceDoc` 用 DOM API 预处理为安全预览/计算样式 srcdoc（移除已有恶意 CSP meta、在 `<head>` 首位插入 `<meta http-equiv="Content-Security-Policy" content="script-src 'none'; object-src 'none'">`，确保 `<base href>` 位于其后）交给 `domHost.mount()`。**只通过 `srcdoc` 挂载这一次**，挂载完成后令 `workDoc = iframe.contentDocument`（判空非空断言），`workDoc` 中节点与 `sourceDoc` 中对应节点共享完全相同的 `data-w2m-uid`。Step 2～Step 7 的全部增删改**都在这棵已挂载的 `workDoc` 原树上原地执行**——严禁中途重设 `srcdoc`、严禁用另一个游离 `cloneNode` 替换 `workDoc` 做样式判定（重设 `srcdoc` 会重新加载文档、丢失此前所有 DOM 修改并引发样式重载竞态）。
   - 左栏可见预览 iframe 与离屏计算样式 iframe 是**两个独立 `<iframe>`**（可见预览负责给用户看；离屏 iframe 负责算样式与跑 Step 2–7，用完 Step 7 后立即销毁释放内存）。左栏可见预览 iframe 渲染 `srcdoc` 字符串本身，不需要父页面读它的 DOM（`sandbox=""` 时不可读）；点选与三色标记显示完整原网页时左栏可见预览 iframe 按第 7 节沙箱矩阵配置。
2. **`removedRegions` 与锁定根映射**：所有从 `workDoc` 移除顶层节点的步骤都调用统一内部辅助 `removeWithRecord(el, category, reasonLabel, excludeSelector = null)`：先检查 `el` 的祖先是否已被本次移除记录（若祖先已在移除集合中则不重复记录子项，避免一棵大子树产生几千条冗余记录），取 `uid = el.getAttribute("data-w2m-uid")` 记入 `removedRegions`，然后 `el.remove()`。在 `sourceDoc` 或完整原网页预览 iframe 中，通过 `[data-w2m-uid="<uid>"]` 即可 100% 找回被移除区域的原始位置与 HTML 片段。
3. **点选预览 DOM 与 `uid` 的对应**：点选发生在**左栏显示完整原网页的可见 iframe**中（其 `srcdoc` 由 Step 0 带 `uid` 的 `sourceDoc` 序列化得到，所以点选拿到的节点本身就有 `data-w2m-uid` 属性）——因此点选确认时直接读取 `targetEl.getAttribute("data-w2m-uid")` 写入 `includeTargetUid`，同时调用 `buildUniqueSelector` 生成 `includeSelector` 字符串供徽标展示与兜底查找；新加载文档重新分配 `uid` 时同步清空点选状态，保证 `uid` 永不跨文档串用。

### 4.3 Step 0 → Step 8 逐步实现规范（业务唯一口径，禁止跳步倒置）

| 步骤 | 名称与执行位置 | 精确实现规则（算法、属性、豁免与输出） | 写入映射/警告与边界 |
|------|----------------|----------------------------------------|---------------------|
| **Step 0** | 解析与 `<base>` 基准固化、`uid` 预绑定（内存 `sourceDoc`） | ① `sourceDoc = new DOMParser().parseFromString(rawHtml, "text/html")`；② 确定 `resolvedBaseUrl`（优先级：接口/输入提供的合法 http(s) `baseUrl`（URL 抓取等于 `finalUrl`；MHTML 原始页面 URL）> `sourceDoc` 原有 `<base href>` 解析后合法 http(s) 的地址 > 粘贴输入用户填写的合法基准 URL > 无则 `""`）；③ 移除 `sourceDoc.head` 中所有原有 `<base>`，若 `resolvedBaseUrl` 非空则在 `head.insertBefore(baseEl, head.firstChild)` 写入唯一 `<base href="resolvedBaseUrl">`（并确保 CSP meta 不在 `<base>` 之后阻止 base 生效——计算样式 srcdoc 的 CSP meta 用 DOM API 插到 `head` 第 1 位、`<base>` 放第 2 位：HTML 规范允许 `<base>` 在 `<meta http-equiv>` 后解析，关键是 `<base>` 必须在文档首个带 URL 的元素前即 `<head>` 顶部，两者相邻位于 `<head>` 最前端即可，`document.baseURI` 实测等于 `resolvedBaseUrl`）；④ 对 `sourceDoc.querySelectorAll("*")` 按文档顺序写入 `data-w2m-uid`（从 `"1"` 递增的纯数字字符串）；⑤ 保留 `sourceDoc` 引用（只读快照供原始统计），交由离屏 `domHost` 挂载得到可渲染的 `workDoc` | 若 `resolvedBaseUrl` 为 `""`：不注入 `<base>`（防相对链接被解析到 `127.0.0.1:5180/18080`），Step 7 绝对化只对已是合法绝对 URL 的属性生效，`FileParseResponse` 已带 `NO_BASE_URL` 警告透传。统计 `funnel.original`（`sourceDoc.body` 的 `img`/`table`/`pre`/`h1–h6` 数与去空白文本字数） |
| **Step 1** | 源信息抢救（先于删 `script`/`iframe`/`button`） | ① **公式 LaTeX 提取**（在删 `script` 前）：`.katex` 节点在 `keepMathLatex=true` 时优先取 `annotation[encoding="application/x-tex"]` 文本，无则取 `.katex-mathml` 文本（剔除 `.katex-html` 视觉叠字层），`keepMathLatex=false` 时仍删除 `.katex-html` 只留单份可读文本；`mjx-container` 取 `alttext` 或内部 `annotation` 文本（`display="true"` 视为块级）；`<script>` 按 `getAttribute('type')` 小写去空白后等于 `math/tex`（行内）或 `math/tex;mode=display`（块级）识别 TeX 脚本直接读 `textContent`（不受属性内空格格式差异影响）。开启 `keepMathLatex` 时将上述公式原位替换为行内 `<span data-w2m-math="inline" data-tex="...">回退可读文本</span>` 或块级 `<div data-w2m-math="block" data-tex="...">...</div>`（`setAttribute` 自动转义，内部放非空可读回退文本避免 Turndown `isBlank` 短路并供预览正常显示）。② **白名单媒体占位**（`keepMediaPlaceholders=true` 且在删 `iframe` 前）：`<video>`/`<audio>` 取 `src` 属性（无则取内部 `<source src>`）与 `<iframe src>` 解析后的地址，仅对合法 `http(s)` URL 生成 `<blockquote><p>[嵌入视频] </p></blockquote>`（后接 `<a href="absUrl">absUrl</a>`，音频写 `[嵌入音频]`）；`<iframe>` 仅当 `hostname` 去尾点后等于或 `.后缀` 匹配 `MEDIA_HOST_ALLOWLIST` 时才视为视频白名单（拒绝 `evil-bilibili.com` 类伪装域名）；剩余非白名单 `<iframe>` 统计数量与快照尺寸（在已挂载树上），≥2 个或单个渲染宽高 ≥300×200 时生成非阻断警告 `NON_WHITELIST_IFRAMES_REMOVED`（文案含移除数量）。③ **Tab 元数据快照（删按钮前必须完成，B3 整改）**：遍历每个 `[role="tablist"]` 分配组键 `groupKey`（无 `tablist` 归属的独立 `[role="tab"]` 归入就近父容器或单组 `groupKey`），对组内每个 `[role="tab"]` 的 `aria-controls` 找到目标面板元素，以**面板元素的 `data-w2m-uid`** 为键写入内存 `tabMeta: Map<panelUid, { groupKey: string, label: string, selected: boolean, order: number }>`（`label` 为 tab `textContent` 去多余空白，`selected` 为 `aria-selected="true"`）。**必须快照激活状态与分组，不能只存标签文本**，因为 Step 2 将物理删除所有 `button` 与 `tablist` | 公式/媒体占位属等价结构替换，不记 `removedRegions` 裁减；非白名单 iframe 在 Step 2 删除时可按 `category="scope"`、原因“非白名单外部嵌入框架已移除”记录或直接仅计入警告汇总（保持全站一致：仅记汇总警告与外部嵌入计数，不把嵌入框当侧栏标灰——采用仅警告汇总口径，不记入 `removedRegions`） |
| **Step 2** | 基础标签清洗（**豁免任务 checkbox**，**统一清除按钮/表单控件**，**保留 `<base>`/`<style>`/`<link rel="stylesheet">`**） | 在已挂载离屏树的 `workDoc` 上执行：① 移除剩余 `script`（TeX 脚本已在 Step 1 替换）、`noscript`、`template`、`meta`、未被 Step 1 替换的 `iframe`、`object`、`embed`；② 移除装饰小 `<svg>`（计算快照宽高均 ≤24px，或位于 `button`/`[aria-hidden="true"]` 内且自身无 ≥20 字 `textContent` 的 svg；正文大图示 svg 不删）；③ 用 `TreeWalker` 收集后批量删除 HTML 注释节点；④ 遍历全部元素移除 `on*` 事件属性与 `srcdoc` 属性；⑤ **统一移除全部表单控件与普通按钮**（消除与 Step 3 职责重叠，S2 整改）：移除所有 `<button>`（Tab 标签与激活状态已在 Step 1③ 快照，复制按钮也一并在此清除）、所有 `<select>`、所有 `<textarea>`，以及 `type`（小写）**不等于 `checkbox`** 的所有 `<input>`（含 `text`/`password`/`search`/`hidden`/`radio` 等）；⑥ **严格豁免保留 `<input type="checkbox">`**：保留节点本身并同步 `checked`（`el.checked` 为真则设 `checked` 属性）与 `disabled` 属性供 GFM `taskListItems` 输出勾选状态；⑦ 移除残留的 `[role="tablist"]` 空容器（避免无归属选项卡文字行）。**全程保留 `<base>`、`<style>`、`<link rel="stylesheet">`**（它们不产生正文 Markdown 文本，但是 Step 3/5 计算样式的来源红线） | 基础格式净化删除的标签不记入 `removedRegions`（避免表单按钮/脚本被误标为侧栏去噪浅灰区）；Step 5 起的外部用户可见内容裁减才记 `removedRegions` |
| **Step 3** | 代码规范化与折叠内容恢复（先于一切隐藏过滤） | ① **代码块规范化**（`smartCodeBlock=true`；按钮与 `<textarea>` 已在 Step 2 移除，本步不重复处理，S2 整改）：仅处理 `<pre>` 或类名含 `language-`/`lang-`/`highlight` 或带 `data-lang`/`data-language` 的代码容器——在代码容器作用域内移除行号列（`.gutter`、`.lineno`、`td.gutter`、类含 `line-numbers-rows` 的元素，绝不作用于普通数据表格）；容器内 `div.line`/`span.line` 行元素数 ≥2 时按文档顺序取 `textContent`（`\u00a0`→普通空格，保留行首缩进，去行尾 `\r`）用单个 `\n` 连接并去末尾多余空行，否则取容器 `textContent`；语言标识按 `data-code-lang` → `data-lang` → `data-language` → 类名正则 `/(?:language\|lang\|highlight)-([a-zA-Z0-9+#._-]{1,30})/` 提取并小写化，须匹配 `^[a-z0-9+#._-]{1,30}$` 才合法；将代码容器规范为 `<pre><code>`（用 `codeEl.textContent = codeText` 写回防止代码中 HTML 字符被解析为标签），有合法语言时设 `data-code-lang`；删除代码容器内或紧邻展示 `<pre>` 且规范化文本完全相同的隐藏 `<pre>` 副本（记 `removedRegions` `category="hidden"`）。② **`<details>` 固定展开（所有模式执行）**：把 `<summary>` 替换为 `<p><strong>summary 文本</strong></p>`（富文本 summary 取其文本内容），再将 `<details>` 原位替换为普通 `<div>` 并移入其余全部子节点，彻底解除折叠隐藏态（内容未丢失不记 `removedRegions`）。③ **折叠正文恢复（含可见签名去重预检）**：候选为计算快照 `display === 'none'` 或内联样式含 `display:none` 或带 `hidden` 属性的元素，排除 `[role="dialog"]`/`[aria-modal="true"]`/`nav`/`footer` 及已选候选的子孙（只取最外层候选）；候选内去空白长度 ≥80 字的 `<p>` 数量 ≥2 且链接文本占比 <60%。**去重预检**：计算 `body` 下当前非隐藏可见块级容器（`main, article, section, div`）去全部空白规范化文本签名集合 `visibleSigs`，仅当候选规范化签名 `candSig` **与某个可见容器签名完全相同**时不恢复（精准拦截响应式 `.mobile` 隐藏副本，避免把它恢复成可见后绕过 Step 5② 产生双份正文；含可见首段外新增后半篇的候选签名不相等，正常恢复）。需要恢复的候选：移除 `hidden`、`setAttribute('data-w2m-restored', '1')`、`style.setProperty('display', 'block', 'important')`（覆盖带 `!important` 的隐藏类规则） | `data-w2m-restored` **只豁免被打标记的根容器自身**不被 Step 5② 误删，**绝不豁免其内部独立的隐藏广告/隐藏副本**（Step 5② 明确按自身标记判定，B4 整改）；临时属性在 Step 7③ 清除 |
| **Step 4** | 范围决策（锁定优先，否则三档模式；统一变量名 `scopeRoot`） | **① 点选正文锁定分支（`includeSelector` 非空）**：优先用 `includeTargetUid` 在已完成 Step 1–3 的 `workDoc` 中按 `[data-w2m-uid="..."]` 定位节点（缺失时用 `includeSelector` 先在 `sourceDoc` 查节点取 `uid` 再回 `workDoc` 查，最后在 `workDoc` 直接用合法 `includeSelector` 兜底一次）。找到则 `scopeRoot = 该元素`（保留 Step 1–3 公式/代码/折叠恢复成果，绝不从原始树重克隆），跳过 Readability 与 Step 5④ 范围特征裁剪，进入 Step 5；找不到则清空锁定并在 `warnings` 记 `LOCK_TARGET_LOST`，落入②。**② 三档内容模式**：<br>• `smart`（默认）：<br>　a. **记录原主标题文本 `sourceH1Text`（B2 整改）**：在 `workDoc` 的 `main/article/body` 候选区域内取第一个 `textContent` 去空白后长度在 1–150 之间的 `<h1>` 文本（`trim()` 保留单空格），无则 `null`。<br>　b. 将 `workDoc.documentElement` 深克隆序列化后经 `DOMParser` 解析为 `readDoc`（若 `resolvedBaseUrl` 非空确保 `<base href>` 在 `head`），调用 **`prepareDocForReadability(readDoc, resolvedBaseUrl)`（B1 整改，防 Readability 把相对地址改写成 localhost）**：遍历 `readDoc` 中 `a[href]`——`resolvedBaseUrl` 非空合法 http(s) 时尝试 `u = new URL(raw, resolvedBaseUrl)`，仅当 `u.protocol` 为 `http:`/`https:`/`mailto:` 时写入绝对 `u.href`，否则 `removeAttribute('href')`；`resolvedBaseUrl` 为空时，仅当 `raw` 本身可 `new URL(raw)` 解析为绝对 `http:`/`https:`/`mailto:` 时保留（统一规范为 `u.href`），其余（`./doc`、裸文件名等一切相对地址）一律 `removeAttribute('href')`。遍历 `img` 的非 `data:image/` `src` 属性：能安全解析为绝对 http(s) URL 时写绝对 `src`，否则把原 `src` 字符串 `setAttribute('data-w2m-raw-src', rawSrc)` 后 **`removeAttribute('src')`**（`data-*` 属性已实测穿过 Readability 保留，而移除 `src` 使 Readability `_fixRelativeUris` 无 `src` 可读、不会拼出 `http://127.0.0.1:5180/...` 假地址）。<br>　c. 执行 `new Readability(readDoc, { charThreshold: 80 }).parse()`。有效正文判定：返回非空且解析后去空白字数 ≥80 **或** 含 `<pre>`/`<table>` **或** 含 ≥3 张非 ≤2px 内容图片；不满足或异常则回退 `denoised-full` 范围并在 `warnings` 加 `SMART_FALLBACK`（已实测 20 张图 20 字图注的纯图教程在 `charThreshold: 80` 下可正常返回 20 图并通过图片判定）。<br>　d. 提取成功时：把 `article.content` 解析为片段容器 `scopeRoot`（元素带原 `data-w2m-uid`），将其内容挂到 `workDoc.body` 下作为当前工作根（供 Step 5 在已挂载渲染树读取样式）；执行 **`restoreMainHeading(scopeRoot, sourceH1Text, article.title)`（B2 整改）**：在 `scopeRoot` 内查 `h1, h2, h3` 节点，优先找去全部空白后等于 `sourceH1Text`（`sourceH1Text` 非空时）者，找不到再找等于 `article.title`（去空白）者——找到则**原地将该节点标签改名为 `<h1>`**（替换标签保留内部子节点，不新增标题节点）；仅当完全匹配不到且 `scopeRoot.querySelector('h1')` 不存在时才补一个 `<h1>`（文本优先用 `sourceH1Text`，为空才用 `article.title`）；若结果已有 `<h1>` 绝不补第二个。<br>　e. **恢复图片原始 `src` 属性字符串（必须在 Step 5 快照前做，防无 `src` 图片尺寸变 0 被误删）**：遍历 `scopeRoot` 中 `[data-w2m-raw-src]`，执行 `img.setAttribute('src', img.getAttribute('data-w2m-raw-src'))` 后移除 `data-w2m-raw-src`（恢复的是 `getAttribute` 原字符串如 `./img/pic.png` 而非解析后的 URL）。<br>• `denoised-full`：`scopeRoot` 取 `workDoc` 中 `main`（存在且去空白文本 ≥80 字或含表格/代码块）否则 `workDoc.body`。<br>• `raw-full`：`scopeRoot` 固定取 `workDoc.body`（Step 5 跳过④但执行隐藏重复与弹窗清理） | 锁定模式下 `scopeRoot` 外的区域在 Step 8 差集中统一归 `outside-lock`（不逐个生成冗余子节点记录） |
| **Step 5** | 噪音与重复副本清理（作用于 `scopeRoot`，**经 `styleProbe` 先批量读快照再批量写删除**） | 开始先通过 `deps.styleProbe.captureBatch` 一次性采集 `scopeRoot` 子树所有元素的样式与矩形快照存入 Map（此阶段零 DOM 增删改），后续判定只读快照（已脱离文档的节点用祖先引用检查跳过）：<br>**① Tab 面板策略（读 Step 1③ `tabMeta` 快照，按 `groupKey` 分组处理）**：收集 `scopeRoot` 内在 `tabMeta` 中有记录的面板元素，按 `groupKey` 分组。`keepAllTabs=false`（默认）：组内**优先选快照中 `meta.selected === true` 的面板**（不再查已被 Step 2 删除的 `role=tab`），无快照选中项时取组内第一个快照 `display !== 'none'` 的面板，全隐藏取第一个；给选中保留面板的**根节点**设置 `data-w2m-keep-panel="1"`，其余面板用 `removeWithRecord` 删除并记 `category="scope"`、`reasonLabel="未激活的选项卡面板（默认仅保留当前显示项）"`；对被处理的组统计去重后的选项卡/面板总数 `N`，写入提示“检测到 N 个选项卡，已保留当前显示项”（3 个面板即严格输出“检测到 3 个选项卡，已保留当前显示项”，对齐用例 8）。`keepAllTabs=true`：组内全部面板保留并在每个面板**根节点**设 `data-w2m-keep-panel="1"`，每个面板开头插入 `<h3>`（`textContent` 取 `meta.label` 非空值或 `选项卡 ${序号}`），提示已保留全部选项卡并标注标签。<br>**② 不可见与隐藏重复层删除（所有模式含 `raw-full` 与锁定均执行；豁免仅看节点自身根标记，B4 整改）**：删除满足任一条件且 **`!el.hasAttribute('data-w2m-restored') && !el.hasAttribute('data-w2m-keep-panel')`** 的元素（**严禁用 `el.closest(...)` 祖先豁免**，确保恢复块/保留面板内部独立的隐藏广告与隐藏副本照常清理；豁免根节点本身已被 Step 3 恢复为 `display:block` 或属选中面板，自身也不会被删）：快照 `display === 'none'`、`visibility === 'hidden'`、`contentVisibility === 'hidden'`、带 `hidden` 属性、（快照 `opacity === 0` 且去空白文本为空且无图片）的非正文透明浮层、（快照 `width <= 2` 且 `height <= 2`）的追踪块、以及当 `denoiseHiddenFloat=true` 时 `.sr-only`/`.visually-hidden` 类下文本 <80 字的辅助标签副本；记 `category="hidden"`。**相邻兄弟去重（所有模式执行）**：忽略纯空白文本节点后相邻的两个兄弟元素若同为 `<p>` 或同为 `<pre>`，且 `textContent` 去全部空白后相等且长度 ≥20 字，删除后一个并记 `category="hidden"`。<br>**③ 悬浮窗与弹窗移除（读快照几何）**：`[role="dialog"]`、`[aria-modal="true"]` 容器在所有模式移除（记 `category="float"`）；当 `denoiseHiddenFloat=true` 时，对快照 `position` 为 `fixed` 或 `sticky` 且含链接/按钮/关闭图标（`aria-label` 含 close/关闭）特征的节点按保守几何条件删除（记 `category="float"`）：贴顶或贴底偏移 ≤20px 且高 ≤140px 的横条；贴左或贴右偏移 ≤20px 且宽 ≤120px 的侧挂件；面积 <15% 基准视口（`1280×800`）的小浮层（要求面积占比 <15% 且高度 ≤240px）；大面积正文容器（≥15% 视口或高 >240px）不按 `fixed` 删。<br>**④ 分词特征、链接密度与外围结构去噪（仅 `smart` 与 `denoised-full` 执行；锁定与 `raw-full` 跳过；受 `denoiseFeatureDensity` 开关控制）**：<br>• 分词特征：候选容器（`div, section, aside, nav, ul, ol, form, header, footer`，不含 `scopeRoot` 自身根节点）的 `class` 与 `id` 按 `[-_\s]+` 拆成小写 token，若命中 `NOISE_CLASS_TOKENS`（精确 token 匹配，严禁裸子串），先检查**长段落/配图保护**（内部 ≥80 字 `<p>` ≥2 个或内容图 ≥3 张则跳过不删），未受保护才删并记 `category="feature"`；<br>• 链接密度：非 `<p>` 候选容器去空白文本长度 <200 且 >0，且所有后代 `<a>` 文本去空白总长 ÷ 容器去空白文本总长 ≥0.6：若为 `<ol>/<ul>` 或含列表且位于 `<main>`/`<article>`/`scopeRoot` 内、每条 `<li>` 去空白文本均 ≥25 字则保护跳过；否则删除记 `category="link-density"`；<br>• `denoised-full` 额外结构清理：移除 `scopeRoot` 内页面级 `<nav>`、`<footer>` 及不在 `<main>`/`<article>` 内的 `<aside>`（同样受 ≥2 长段落或 ≥3 内容图保护，防误删正文提示块），记 `category="structure"` | 与 PRD 速查表严格一致：锁定/raw-full 跳过④但执行①②③与排除规则；所有模式的隐藏重复底线不关闭 |
| **Step 6** | 排除规则执行（手输 CSS 与点选排除栈合并） | 将 `customCssSelectors`（手输）与 `pickedExcludeStack`（点选栈）分别做 `trim()` 非空过滤并各自去重；逐条在 `scopeRoot` 上执行 `scopeRoot.querySelectorAll(selector)`（包 `try/catch`）：① 抛 `SyntaxError` 等异常 → 不执行该规则，记入 `warnings` `INVALID_SELECTOR` 并把非法字符串放入结果辅助字段通知 UI 输入框标红（不白屏、不丢已有结果）；② 合法时，对命中元素先剔除 `el === scopeRoot`（**锁定根容器本身绝不被排除规则删空**）及位于已删节点内部的冗余元素；若某选择器除了锁定根本身外未命中任何内部子节点且 `scopeRoot.matches(selector)` 为真 → 跳过并记入 `warnings` `EXCLUDE_ROOT_SKIPPED`（提示“排除规则不影响锁定根容器，解除锁定请点徽标 ×”）；③ 对剩余命中节点调用 `removeWithRecord`：来自 `pickedExcludeStack` 记 `category="manual"`、`excludeSelector=该选择器`、`reasonLabel="点选排除（点击标记或标签可恢复）"`；来自 `customCssSelectors` 记 `category="manual-css"`、`excludeSelector=该选择器`、`reasonLabel="手动 CSS 忽略（在高级设置中修改）"` | 未处于锁定时 `scopeRoot` 为 `body`/`main`，同样只删子节点不删 `body` 根，防止选择器 `body` 把整页删空（若用户手输 `body` 命中根，同样按保护根跳过并提示） |
| **Step 7** | 通用修复、净化与临时标记清理（产出唯一转换源） | 从 `workDoc` 取出 `scopeRoot` 构建干净输出子树（或原地清理后序列化，完成后统一销毁离屏 iframe——外层 `try/finally` 保证异常与取消也销毁）：① **懒加载图片回填**：兜底先将任何残留 `[data-w2m-raw-src]` 恢复为原 `src` 属性字符串并移除该属性；再对 `src` 缺失、为空或为已知 1×1 占位 data URI（如长度 <200 的 `data:image/gif;base64,R0lGODlhAQAB` 前缀）的 `<img>` 按 `data-src` → `data-original` → `data-lazy-src` → `data-url` → `srcset`（解析描述符取最大宽度/密度候选 URL，避免对含 `data:` 的 `srcset` 按逗号盲切）顺序回填到 `src` 属性。② **URL 兜底绝对化与链接白名单（全部用 `getAttribute` 读原始属性字符串，严禁读 IDL `.href`/`.src`）**：当 `resolvedBaseUrl` 为合法 http(s) 时，对 `a[href]`、`img[src]` 尝试 `new URL(raw, resolvedBaseUrl)`，成功则写回绝对 URL；当 `resolvedBaseUrl` 为空（`""`）时**不做 `new URL` 改写**：对仍带非绝对相对 `href` 的 `<a>` 剥掉标签保留内部文本（不生成不可跳转的伪链接），对相对 `img[src]` 保留原始相对字符串并在界面警告中提示“无原始页面基准，相对图片需在 `online` 模式外结合上下文查看或切 `本地下载` 获取可用文件”（**绝不写入 `http://127.0.0.1:...` 或任何前端源地址**）。对所有 `<a>`：若 `href` 解析后协议非 `http:`/`https:`/`mailto:`（如 `javascript:`、`vbscript:`、`data:text/html`）或为无 `href` 空链接，则将 `<a>` 替换为其子节点（剥标签保留文字）；`removeEmptyLinks=true` 时把 `href="#"` 或等于 `resolvedBaseUrl + "#"` 的空跳转链接同样还原为纯文本。移除输出子树中任何 `<base>`。③ **移除样式表与临时标记**：移除 `<style>`、`<link rel="stylesheet">`、`<meta>`、残留 `<script>` 与 `<link>`；移除全部元素的 `data-w2m-uid`、`data-w2m-restored`、`data-w2m-keep-panel`、`data-w2m-raw-src` 属性（**保留 `data-tex`、`data-w2m-math`、`data-code-lang`**）。④ **零宽字符与 NBSP 清理**（`stripZeroWidth=true`）：`TreeWalker` 遍历文本节点跳过 `<pre>`/`<code>` 内部，删除 `U+200B/C/D/FEFF` 并将 `\u00A0` 替换为普通空格 `' '` | 产出唯一 `convertedSourceHtml` 与对应的 `convertedSourceDoc`，同时供 Turndown、左栏“仅看转换范围”预览与漏斗 `source` 段统计使用 |
| **Step 8** | 同源输出、三段漏斗、去噪映射与质量警告 | ① **严格同源**：Turndown 直接消费 `convertedSourceHtml`；左栏开启“仅看转换范围”（非点选模式）时预览 srcdoc 由 `convertedSourceDoc.body.innerHTML`（或完整片段）包装（预览时仅允许把 `img` 的 `src` 展示值映射为受控 `previewUrl` 以便看图，**不增删任何内容节点或文字**），漏斗 `source` 段在同一 `convertedSourceDoc` 上统计，满足“左栏预览 DOM 与送入 Turndown 的转换源同源一致”。② **三段漏斗计数**：`original`（Step 0 已算的 `sourceDoc` 统计）、`source`（在 `convertedSourceDoc` 统计 `img`、`table`、`pre`、`h1`–`h6` 数量与去全部空白后的 `textContent` 字数）、`markdown` 段由引擎在 Turndown 与出处块生成后用 `renderMarkdownToSafeHtml`（先 `stripFrontmatter`/切掉出处区间 `[metadataLength..]` 再交 `markdown-it` 解析）统计正文 `h1–h6` 标题数（不含 Frontmatter `title`）、表格数（GFM 表格或保留 `<table>` 数）、代码块数（`pre` 节点数）、图片数（`img` 数，保留图片开关关闭后自然为 0）与正文去空白文本字数；差额归因在 UI 中显示“范围/去噪裁减 = 原始 − 转换源”与“转换差异 = 转换源 − Markdown”（负数差异如开启 Tab 标题注入导致结构变化时展示差值符号与说明不强行写负号混乱）。③ **`removedRegions` 收敛合并**：合并显式 `removeWithRecord` 列表与 Step 4 的 `uid` 差集补充项，按 DOM 树深度排序只保留“祖先未被同批移除”的顶层节点条目（相同 `uid` 去重，`manual` 优先级高于自动去噪类别以便用户看到红色标记）。④ **登录墙/截断/分页启发式检测**（基于 `sourceDoc` 原始信号与转换源去空白正文字数 `bodyChars` 综合判定，只警告不阻断）：**登录墙**——`sourceDoc` 存在可见密码框（`input[type="password"]` 且未在原始样式中 `display:none`）且转换源正文 `bodyChars < 300` → 加 `LOGIN_WALL_SUSPECTED`（`action: "switch-to-file"`，按钮文案 `改用网页文件导入`）；**截断提示**——`sourceDoc` 文本含“登录后查看全文/阅读全文请登录/开通会员继续阅读/关注公众号阅读全文”任一短语，且转换源 `bodyChars < 500`，且 `sourceDoc` 中存在 `display:none` 隐藏块 → 加 `TRUNCATED_SUSPECTED`（`action: "switch-to-file"`）；**多页分页/加载更多**——在 `sourceDoc` 主内容（`main/article` 或全文 `body`）末尾向后查找紧邻区域（最后一个非空块级元素之后紧邻的兄弟节点，或同容器末尾 3 个元素内无正文 `<p>` 间隔），若出现含“下一页”或 `Next Page`（大小写不敏感）的链接，或匹配“第 X / 共 Y 页”（正则 `第\s*\d+\s*[/／]\s*共?\s*\d+\s*页`，提取 `X`、`Y` 满足 `X < Y`）或“第 X 页”伴随 `href` 含 `page=`/`p=` 的分页链接，或紧邻“加载更多”按钮且其后无正文段落 → 加 `PAGINATION_PARTIAL`（文案“当前转换仅包含本页已加载内容（可能为多页分页的第 1 页或未点击加载部分），如需完整内容请在浏览器翻页/展开后另存为网页文件导入”，`action: "switch-to-file"`）。**防误报验证口径**：正常 180 字短博文无密码框、无“下一页/加载更多”紧邻尾部 → 三个警告均不触发（PRD 用例 13③）；若文章正文长 >500 字只是引用了一句“关注公众号阅读全文”也不会触发截断警告（多条件组合） | 所有警告按 `code` 去重（同类只显示一条汇总）；转换源为空（全被排除）时不抛错，`rawBodyMarkdown` 可为空串，由 UI 展示可恢复空态与恢复指引（见第 12 节异常保护） |

> **点选锁定模式在 Step 4① 后 `removedRegions` 的补充口径**：当 `includeSelector` 生效时，锁定容器外的原始节点全部未进入 `convertedSource`，由差集对齐算法为顶层外部块级容器统一补记 `category="outside-lock"`（`reasonLabel="未在选取范围内（当前为点选正文锁定模式）"`），与 PRD P0-6“锁定容器之外的区域标注‘未在选取范围内’”完全一致。

### 4.4 三种内容模式与锁定模式的执行边界复核（与 PRD 速查表逐项一致）

| 模式 | `scopeRoot` 来源 | 分词特征/链接密度/外围结构（Step 5④） | 隐藏元素与重复副本（Step 5②）+ 弹窗（Step 5③） | 折叠恢复与 Tab 默认策略 |
|------|------------------|--------------------------------------|--------------------------------------------------|--------------------------|
| 点选正文锁定（`includeSelector` 非空且命中） | 在已完成 Step 1–3 的 `workDoc` 按 `uid` 取锁定容器本身 | **跳过**（选什么范围得什么） | **执行**（豁免折叠恢复 `data-w2m-restored` 与保留 Tab `data-w2m-keep-panel`）+ 相邻 ≥20 字重复去重 + 清模态弹窗；`denoiseHiddenFloat` 只影响非模态挂件/无障碍标签子项 | Step 3 折叠恢复（含签名防重预检）与 Step 5① Tab 默认保留激活照常执行；Step 6 排除规则在容器**内部**有效 |
| 智能正文 `smart`（默认） | Readability 提取正文（含图片/代码/表格有效性判定；失败回退 `denoised-full` 并警告） | 执行（含分词 token 匹配、≥2 长段落/≥3 图保护、链接密度与列表保护） | 执行（同上豁免与去重）+ 清弹窗悬浮 | 执行 |
| 全文去噪 `denoised-full` | `<main>`（存在且有内容时）或 `body` | 执行（另在受保护前提下移除页面级 `nav`、`footer` 与主内容区外 `aside`） | 执行 | 执行 |
| 原始全文 `raw-full` | `body` 全部内容（不去可见侧栏文本） | **跳过**（保留可见侧栏与正文供完整对照） | **仍执行**隐藏重复副本删除与相邻去重（防响应式隐藏 DOM 输出两遍）+ 清弹窗；普通非隐藏静态侧栏文本允许保留（与 PRD 用例 1 一致） | `<details>` 展开与折叠恢复仍执行；Tab 默认策略仍执行 |

## 5. Turndown 引擎、自定义规则与渲染消毒规范（P0-4、P0-6 右栏、P0-7 出处）

### 5.1 已核实的 Turndown 与 GFM 插件源码事实（决定规则注册方式）

以下结论均直接核对过选定版本源码文件并经 Vitest 实测：

1. **规则优先级（`turndown` `lib/turndown.browser.es.js` L267、L271、L287–293）**：构造 `TurndownService` 时内置默认规则（`image`、`link`、`fencedCodeBlock`、`list`、`paragraph` 等）通过 `this.array.push(...)` 放入数组尾部；`turndownService.addRule(key, rule)` 执行 `this.array.unshift(rule)`（**后注册的规则排在数组最前面**）；`forNode` 查找顺序为：① `blankRule`（若 `node.isBlank`）→ ② `this.array`（先自定义后内置）→ ③ `this._keep`（GFM `tables` 插件对无表头表格注册的 `keep` 在 `this._keep` 中！）→ ④ `this._remove` → ⑤ `defaultRule`。
   - **直接推论 1**：覆盖内置 `image`/`link`/`pre` 行为或覆盖 GFM `cell`/`tr`/`table` 行为**必须用 `addRule`**，不能用 `turndownService.remove('img')`（`remove` 放在 `_remove` 队列中，排在 `this.array` 的内置 `image` 规则之后，永远轮不到它！）。
   - **直接推论 2**：`keepAllTabs` 或 `tableSafety` 自定义规则必须在 `.use(tables)` **之后**调用 `addRule`，这样它们 unshift 到数组最前面，优先于 GFM 的 `tableCell`/`tableRow`/`table`。
2. **GFM 插件已实测/源码确认的三个缺陷**（`turndown-plugin-gfm/dist/turndown-plugin-gfm.js` L30–35、L51–69、L75–83、L123–128）：
   - `strikethrough` 输出 `'~' + content + '~'`（**单波浪**，PRD 要求 `~~text~~`）；
   - `cell(content, node)` 不转义内容中的 `|`、不处理单元格内换行，并用 `indexOf.call(node.parentNode.childNodes, node)` 判断是否 `index === 0` 加 `| ` 前缀（当 `<tr>` 与 `<td>` 之间有换行空白文本节点时首格 `index` 非 0 导致**漏掉行首管道**）；
   - `tableRow` 分隔行循环遍历 `node.childNodes` 并调用 `node.childNodes[i].getAttribute('align')`（未过滤元素节点，遇到空白文本节点有抛 `TypeError` 风险），`table` 只做一次 `content.replace('\n\n', '\n')`（多处空行仍会打断表格）；
   - GFM `taskListItems` 规则 filter 为 `node.type === 'checkbox' && node.parentNode.nodeName === 'LI'`，replacement 为 `(node.checked ? '[x]' : '[ ]') + ' '`，配合 Turndown 列表输出 `-   [x]  文本`（`-` 后 3 空格 + 内容前空格，正则断言必须用 `/^-\s+\[[ xX]\]/m`）。
3. **`node.isBlank` 短路**：`forNode` 在查自定义规则前先判断 `node.isBlank`。因此公式占位节点内部**必须保留可读回退文本**（PRD 本就要求占位节点内放可读回退文本供“仅看转换范围”预览显示），使 `isBlank=false`，`data-tex` 自定义规则才会被命中。空链接规则若针对空文本 `<a>`，`node.isBlank` 也可能先命中 `blankRule`（`blankRule` 对 `<a>` 会保留或原样输出？Turndown `blankRule` replacement 对 `<a>` 有特殊处理）——因此空链接与危险链接清理在 **Step 7 DOM 阶段**直接剥标签/移除处理为主，Turndown 自定义 `w2mEmptyLink` 规则为辅（Step 7 已经把空 href/`#` 链接剥成纯文本，天然不依赖 `blankRule` 行为，最稳妥）。

### 5.2 `createTurndownService(settings)` 精确装配顺序

每次转换新建实例（杜绝跨次规则污染）：

```ts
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
      replacement: (_content, node) => '\n\n' + (node as HTMLElement).outerHTML + '\n\n',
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
      replacement: (content) => '\n\n' + content.replace(/\n{2,}/g, '\n').trim() + '\n\n',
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
        const tex = (el.getAttribute('data-tex') || '').trim().replace(/\s+/g, ' ');
        if (!tex) return '';
        return el.getAttribute('data-w2m-math') === 'block' ? `\n\n$$${tex}$$\n\n` : `$${tex}$`;
      },
    });
  }

  if (!s.keepImages) {
    td.addRule('w2mSkipImage', { filter: 'img', replacement: () => '' });
  }

  return td;
}
```

### 5.3 自研核心规则精确算法

1. **`w2mTableCell` / `w2mTableRow` / `w2mTable`（仅 `tables && tableSafety` 同开时注册）**：
   - `w2mCell(content, cellEl)`：
  - **复杂表格互斥回退说明（I2 整改）**：上述 `w2mCell` 换行折叠只作用于普通文本单元格。含 `<pre>` 代码块、嵌套 `<table>` 或 `colspan`/`rowspan` 合并单元格的表格由 `isComplexTable` 识别后走 `w2mComplexTableHtml`（保留清理后的语义 HTML `<table>` 原结构，Step 2/7 已去除 `script`/`on*` 与临时属性），不进入单元格折叠。评审前实测曾把单元格 `<pre>` 的多行围栏压成一行反引号文本导致回读后 `<pre>` 元素消失；采用互斥回退后实测普通表仍为正常 GFM 管道（回读列数与文本一致），含 `<pre>` 表回读后 `<pre>` 保留在 `<td>` 内且代码文本逐字不变（详见 `M1-3-r2` 回归记录 `I2-1`/`I2-2`）。
     1. 换行折叠：先 `content.replace(/\r\n/g, '\n').replace(/^\s+|\s+$/g, '')` 去掉首尾空白换行（`Bug-020` 修正：防止首尾 `\n\n` 被转成 `<br>` 造成每格首尾空行），再合并内部 Markdown 硬换行与段落空行：`content.replace(/ {2,}\n|\n{2,}/g, '<br>')`，把残余单 `\n` 替换为空格 `' '`；折叠连续 `<br>`（`/(?:<br>\s*){2,}/g` → `'<br>'`），再剥掉首尾残留 `<br>`（`/^(?:<br>\s*)+|\s*(?:<br>\s*)+$/g`）并 `trim()`（保证单元格输出单行且首尾无 `<br>`，不打断表格行）；
     2. 单层竖线转义（不重复转义已有的 `\|`）：`content = content.replace(/(\\*)\|/g, (_m, bs: string) => (bs.length % 2 === 0 ? `${bs}\\|` : `${bs}|`))`——反斜杠数为偶数（0、2…）时在管道前补一个 `\`，为奇数（1、3…）说明前面已有转义符则不重复补（`a | b` → `a \| b`；已有 `\|` → 保持 `\|`；字面反斜杠加管道 `\\|` → 变为 `\\\|` 使字面反斜杠与转义管道语义都准确）；
     3. 列首前缀：用**过滤后的元素兄弟**而非 `childNodes`：`const siblings = Array.from(cellEl.parentElement?.children ?? []).filter(el => el.tagName === 'TH' || el.tagName === 'TD')`；`prefix = siblings.indexOf(cellEl) === 0 ? '| ' : ' '`；返回 `` `${prefix}${content} |` ``。
   - `isHeadingRowW2M(tr)`（元素口径稳健判定）：若 `!tr` 返回 `false`；`const cells = Array.from(tr.children).filter(el => el.tagName === 'TH' || el.tagName === 'TD')`；若 `cells.length === 0` 返回 `false`；若 `tr.parentElement?.tagName === 'THEAD'` 返回 `true`；否则当父节点是 `TABLE` 的第一个元素子节点、或是紧跟空白 `THEAD` 后的首个 `TBODY` 时，检查 `cells.every(el => el.tagName === 'TH')`。
   - `w2mRow(content, rowEl)`：用 `Array.from(rowEl.children).filter(el => el.tagName === 'TH' || el.tagName === 'TD')` 取真实单元格；若 `isHeadingRowW2M(rowEl)`，生成对齐分隔单元格：读取每个单元格 `align` 属性或计算出的文本对齐类（仅取 `align` 属性值小写 `left` → `:--`、`right` → `--:`、`center` → `:-:`，其他/缺省 → `---`），把分隔文本作为单元格字符串直接按同样列首/拼接格式拼接（因为分隔字符串不含 `|`，不会误转义）：`sepLine = seps.map((s, i) => (i === 0 ? '| ' : ' ') + s + ' |').join('')`；返回 `'\n' + content.trim() + '\n' + sepLine`；非标题行直接返回 `'\n' + content.trim()`（不额外插入多余空行，`w2mTable` 再做 `\n{2,}` → `\n` 全局清理，消除 GFM 只替换一次 `\n\n` 的缺陷）。
   - **无 `<th>` 表头行保护**：由于 `w2mTable` 的 filter 要求 `isHeadingRowW2M(rows[0])` 为真，不满足表头条件的 `<table>` 不匹配 `w2mTable`，落入 GFM `.use(tables)` 注册的 `this._keep` 规则，保留语义 HTML `<table>` 源码输出（与 GFM 原生语义一致），配合第 5.4 节 `markdown-it({ html: true })` 渲染为正常表格。已用独立 `markdown-it` 回读断言含 `|`、`<br>`、多段单元格的行严格列数一致。
2. **`formatCodeBlock(preEl, codeBlockStyle)`**：
   - 代码文本优先取 `preEl.querySelector('code')?.textContent ?? preEl.textContent`（去除末尾多余 `\n` 保留缩进；不做 `trim()` 以免吃掉首行缩进）；
   - 语言读取 `preEl.querySelector('code')?.getAttribute('data-code-lang') || preEl.getAttribute('data-code-lang')`，经正则 `^[a-z0-9+#._-]{1,30}$` 校验小写合法后才作为语言标签（非法字符直接忽略语言，绝不拼进围栏行防反引号/换行注入）；
   - `codeBlockStyle === 'fenced'`：计算文本中所有连续反引号段的最大长度 `maxRun`（无反引号 `maxRun=0`），围栏长度 `fenceLen = Math.max(3, maxRun + 1)`，围栏串 `'```'.padEnd(fenceLen, '`')` 即 `'`'.repeat(fenceLen)`：返回 `` `\n\n${fence}${lang}\n${code}\n${fence}\n\n` ``；即使代码内含 ```` ``` ```` 也用 4+ 反引号完整包裹不提前闭合；
   - `codeBlockStyle === 'indented'`：将每行（含空行之外的行）前加 4 个空格：`` `\n\n${code.split('\n').map(line => (line.length ? '    ' + line : '')).join('\n')}\n\n` ``（按 Turndown 缩进代码规范输出，不支持语言标签，高级抽屉对应参数旁常驻提示说明）；代码中的 `|` 字符绝不经过表格规则处理。
3. **文本净化与零宽字符**：Step 7④ 已在 DOM 文本节点层清理零宽与 NBSP（跳过 `<pre>/<code>`）；Turndown 自身 `escape` 会把普通段落中的 `\` 转义为 `\\`，这是 Turndown 标准 Markdown 转义行为不干预（测试代码字符串放 `<pre>` 中验证不受 `escape` 影响）。
4. **`w2mInlineCode`（行内代码防 `**` 污染规则，`Bug-021` 修复，随 `M1-7-r3` 生效验证）**：`filter` 匹配非 `<pre>` 唯一子节点的 `<code>`；`replacement` 取 `node.textContent`（忽略 `<code>` 内嵌 `<b>` 的递归 Markdown `**` 与装饰子节点标记），`\r`/`\n` 折为空格后按 Turndown 原生反引号避让与 `extraSpace` 规则包裹反引号，杜绝 `` `**x**` `` 字面星号代码。
5. **`w2mStrong`（粗体 CommonMark 侧翼闭合保真规则，`Bug-022` 修复，随 `M1-7-r3` 生效验证）**：`filter` 匹配非 `pre` 内的 `STRONG`/`B`；`replacement` 取 `core = content.trim()` 及 DOM 前后兄弟的非空外邻字符，按 CommonMark 左/右侧翼条件判定：两侧翼均满足时照常输出 `strongDelimiter + core + strongDelimiter`（普通粗体字节不变）；当内邻为标点（如全角 `：`/`）`）且外邻为非空白非标点字符导致 `**` 无法闭合时，回退输出内联 `<strong>${core}</strong>`（内层 Markdown 仍正常解析），保证渲染预览与导出 HTML 不残留字面 `**`。

### 5.4 Markdown 渲染预览与导出单 HTML 的渲染管线（P0-6、P0-7）

- **统一渲染函数 `renderMarkdownToSafeHtml`**：
  1. **先剥离文首出处块**：若输入来自 `ConversionResult` 渲染预览，直接取 `markdown.slice(metadataLength)` 作为正文候选，再用 `stripFrontmatter` 处理用户手改文本中自带 YAML Frontmatter 的情况——`stripFrontmatter` 判定规则：字符串以 `---\n`（或 `---\r\n`，先统一 `\r\n`→`\n`）开头，在后续行中找到单独一行 `---` 或 `...` 作为结束分隔行，用 `yaml.parse(候选块)` 解析；解析结果为非 null 的普通对象（非数组非字符串）才认定为合法 Frontmatter（若解析抛错或不是键值对象，说明可能正文以 `---` 分隔线开头，不误剥！返回 `data: null` 保留全文交 markdown-it）；预览顶部“文档属性”折叠小条使用普通 `<details><summary>文档属性：title · 来源</summary><dl>...纯文本 dt/dd...</dl></details>` 渲染提取出的属性（**全部通过 DOM `textContent` 赋值，不渲染 `<h1>`～`<h6>` 标签**，避免干扰标题统计）。导出单 HTML 时 Frontmatter 原文绝不进入 `<body>`（`title` 取 Frontmatter 的 `title` 字符串值，非空优先于 `sourceMeta.title`）。
  2. **Markdown 解析**：`const md = new MarkdownIt({ html: true, linkify: true, breaks: false })`；注册自写 `taskListCheckboxRule`（core ruler 在 `inline` 之后执行：遍历 `inline` token 的 children，当处于列表项内容开头且文本 token 匹配 `/^\[[ xX]\]\s+/` 时，把该标记切片替换为一个 `html_inline` token `<input type="checkbox" disabled>`（`[x]` 时加 ` checked`），不引入任何第三方插件）。必须 `html: true`：否则表格单元格内的 `<br>` 与无 `<th>` 表格保留的 `<table>` HTML 会被转义成纯文本字符串显示（实测结论）。
  3. **DOMPurify 消毒**：在浏览器环境（及测试环境传入 jsdom window 实例化的 `createDOMPurify`）执行 `sanitize(dirtyHtml, { USE_PROFILES: { html: true }, FORBID_TAGS: ['style', 'form', 'button', 'textarea', 'select', 'object', 'embed', 'script', 'iframe'], FORBID_ATTR: ['srcdoc'], ADD_DATA_URI_TAGS: ['img'] })`，并注册一次性/隔离实例 hook：
     - **消毒前预清洗（S4 整改，不在 hook 内直接改 DOM 结构）**：在把渲染 HTML 交给 DOMPurify 前，先用 `DOMParser` 解析并移除其中所有 `type` 非 `checkbox` 的 `<input>`（序列化回字符串后再调 DOMPurify）；`uponSanitizeElement(node, data)` hook 只对保留的 `<input>` 强制 `setAttribute('type', 'checkbox')` 与 `setAttribute('disabled', '')` 并删除 `form` 属性（不调用 `parentNode.removeChild`，避免干扰 DOMPurify 内部遍历状态）：
     - `afterSanitizeAttributes(node)`：对所有 `<a>` 删除以 `javascript:`、`vbscript:`、`data:text/html` 开头的 `href`（去空白小写检查，DOMPurify 本身已拦 `javascript:`/`vbscript:`，此处对 `data:text/html` 显式双保险），并统一设置 `rel="noopener noreferrer nofollow"`（预览界面点击链接时 UI 用受控事件打开新标签页 `window.open(url, '_blank', 'noopener,noreferrer')` 或默认 `_blank`，绝不带 `opener`）；对 `<img>` 仅保留 `http:`/`https:` 绝对地址、安全位图 `data:image/(png|jpeg|jpg|gif|webp|bmp|avif|x-icon);base64,` 地址以及预览时映射的受控资源地址（在渲染预览函数中先通过 `resolveImagePreview` 回调把 `images/...` 映射为 `previewUrl` 后再消毒）。
  4. **标题与结构计数**：在消毒后且不含 Frontmatter 的渲染 HTML 上统计 `<h1>`–`<h6>` 数量（不含外层“文档属性”折叠条——属性条只含 `<summary>/<dt>/<dd>` 不含标题标签），与漏斗 `markdown` 段共用同一函数，保证 P0-5 用例 16 预览/导出标题一致且无 `<h2>title:`、无 `<hr>` 泄漏。
- **导出单 `.html` 模板**：完整 `<!DOCTYPE html>`、`<html lang="zh-CN">`、`<head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>转义后的标题</title><style>固定内置 CSS</style></head>`、`<body><main class="w2m-doc">消毒后正文 HTML</main></body></html>`。内置 CSS（常量字符串，含版本号 `W2M_HTML_CSS_VERSION`）规定：正文最大宽度 `860px` 居中、左右留白、行高 `1.7`、表格边框与表头/斑马纹底色、`overflow-x` 横向滚动包裹（对 `table` 设 `display: block; overflow-x: auto;` 或保持表格宽度自适应+边框）、代码块浅灰底 `#F8FAFC` 与边框横向滚动、`blockquote` 左侧 3px 靛蓝/灰边、`img { max-width: 100%; height: auto; }`、任务列表 `list-style: none` 配合 checkbox 对齐（视觉与右栏“渲染预览”应用内 CSS 类共用同一套基础排版规则）。**零 `<script>`、零 `on*` 属性、零外部 `<link>` 样式表**；输出前用 `DOMParser` 解析模板字符串断言 `querySelector('script') === null`、所有元素无 `on*` 属性、无 `srcdoc`、无 `src="images/..."` 或 `href="images/..."` 残留。

## 6. 图片双模式、导出交付与本地资源映射（P0-9、P0-7）

### 6.1 图片地址模型与 Markdown token 词法替换（防手改与代码误伤）

- **图片地址三种来源与 `ImageAsset` 字段关联**：
  - 远程 `http(s)` 图片（URL 抓取或文件内可还原在线地址 `resolvedUrl`）：`sourceRef = { type: "url", key: 规范化URL }`，`originalUrl` 为该在线 URL。
  - HTML 中 `data:image/...;base64,...`：前端把完整 `dataUri` 存入会话旁表 `dataUriStore: Map<string, string>`（键为随机短 ID 或内容哈希），`ImageAsset.sourceRef = { type: "data", key: 旁表键 }`，避免在 `ImageAsset[]` 深拷贝或 reducer 比较时反复复制上百 KB 字符串；`originalUrl = ""`（切回在线时保持原 `data:` URI 显示并可提示切本地模式）。
  - MHTML/ZIP 解包且无可还原在线地址的资源：`sourceRef = { type: "resource", key: EmbeddedResource.resourceId }`；当 `resolvedUrl` 非空时 `originalUrl = resolvedUrl` 且仍可优先用 `sourceType="resource"` 零外网落盘（API-4 `sourceType="resource"` 从服务端已登记字节复制落盘）。
- **图片 token 词法扫描器（`replaceImageTargets`）设计**：不引正则裸替 `![...](...)`（会误伤代码块和含括号 URL）。实现一个逐行状态机扫描器：
  - 跟踪围栏代码块状态（行首 ≤3 空格后连续 ```` ``` ```` 或 `~~~` 开启/关闭围栏，记录开启围栏字符与长度，遇到同字符且长度 ≥ 开启长度的闭合行结束）；缩进代码块（行首 4 空格或 tab 且不在段落延续中）跳过；
  - 非代码行内逐字符扫描：处理反斜杠转义（`\[` 不当定界符）、跳过行内代码（按连续反引号长度匹配闭合反引号串，区间内不解析图片）与 Markdown 链接文本；识别 `!` 紧跟 `[` 的完整配对闭合 `]`（支持 alt 文本内单层方括号嵌套与转义括号），紧随 `(` 后解析图片目标：支持 `<...>` 尖括号包裹目标（允许空格）或普通非空白目标（支持括号深度计数配对与反斜杠转义），可选跳过尾部标题 `"..."`/`'...'`；
  - 回调 `resolve(targetUnescaped, altText)` 返回新目标字符串、`null`（保持原样）或 `""`（移除整个 `![alt](...)` 语法——用于用户主动“移除失败图片引用”）；重建字符串时仅替换 `[start, end)` 图片 token 切片，其余字符**逐字保留**。已用含代码块中 `![](https://example.com/a.png)` 与手改正文的用例实测验证（PRD P0-7 用例 10）。
- **`images/<file>` 本地路径写死不变量**：`ImageAsset` 状态迁移由 `mergeImageResults` 统一执行——只有 API-4 返回 `status="ready"` 且 `relativePath` 非空、魔数经后端确认的项目才设 `status="ready"`、`localPath=relativePath`；`pending`/`downloading`/`failed` 项一律令 `localPath=null` 并在 Markdown 图片目标中保持 `originalUrl`（非空时）或原内嵌引用。**任何代码路径不得把 `previewUrl` 或 `http://127.0.0.1:18080/api/v1/resources/...` 写入右栏 `markdown` 文本**——`previewUrl` 只在 `renderMarkdownToSafeHtml` 的 `resolveImagePreview` 回调（右栏渲染预览展示用）与左栏预览副本中使用。因此源码里始终是干净的 `images/img-001-...png`，预览里正常显示本地图，导出 `.md`/ZIP 引用一致。

### 6.2 导出规则与文件名/编码不变量

- **文件名清洗 `sanitizeFileBaseName(raw)`**：把 `\ / : * ? " < > |` 与控制字符（`U+0000`–`U+001F`）替换为 `-`（或空格），合并连续空格，去掉首尾空白字符与首尾 `.`，截断至 **80 个字符**（按 Unicode code point 截断避免切坏代理对），结果为空字符串时回退 `"web2md-export"`。用户可在导出确认输入框修改文件名（同样经清洗）；系统自动补扩展名（已带正确扩展名不重复叠加 `.md.md`）。ZIP 内 `.md` 文件名与下载 ZIP 文件名使用同一清洗基名。
- **UTF-8 无 BOM 与 LF**：编辑器内与状态中的 `markdown` 换行统一规范为 `\n`；生成 `Blob` 时使用 `new Blob([new TextEncoder().encode(text)], { type: 'text/markdown;charset=utf-8' })`（`TextEncoder` 编码 UTF-8 不产生 BOM），文本写入目录前同样先归一 `\r\n` → `\n`。
- **出处块 `metadataStyle` 精确格式**：
  - `frontmatter`（默认）：`---\n` 开始，按字段顺序输出非空真实字段（`title` 必写；`source` 仅合法 http(s) 写；`author` 仅非空写；`published` 仅非空写；`created` 必写本地 `YYYY-MM-DD`），**字符串序列化统一只用 `yaml` 库**（S2 整改：通过 `yaml` 库将标量设为双引号风格节点（`Scalar` type 设为 `QUOTE_DOUBLE`）后用 `YAML.stringify(doc)` 输出，全项目只有这一条 YAML 序列化路径，不与 `JSON.stringify` 手工拼接混用），结束 `---\n\n` 后接正文（不额外制造正文重复大标题）。
  - `quote`：有合法 `source` 时 `> 原文：[${安全链接标题}](${source}) ｜ 抓取日期：${created}\n\n`（`安全链接标题` 把 `[`/`]` 替换为全角或转义 `\[` `\]` 防破坏链接括号；无有效 `http(s)` 来源 URL 时 `> 标题：${title} ｜ 抓取日期：${created}\n\n`，**绝不输出 `[]()` 空链接**）。若正文首行已含同文本一级标题，界面帮助提示（`QualityWarning` 或信息提示）“正文首行已含标题，文首引用块可能出现重复标题文本，可改用 Frontmatter 或切换为不附加”。
  - `none`：返回 `""`，文首直接是正文。
  - `quote` 的“抓取日期”与 `frontmatter` 的 `created` 使用同一个 `sourceMeta.created`（同一文档会话内固定为加载/生成时本地日期 `YYYY-MM-DD`，避免跨午夜切换样式时日期跳变）。

### 6.3 各导出通道硬保证

| 导出/复制通道 | 前置与内容规则 | 零死链与可验证保证 |
|---------------|----------------|--------------------|
| 导出 `.md`（在线模式主按钮） | 当前右栏 `markdown` 原文（含出处块与手改，图片为在线绝对 URL 或内嵌 `data:`）→ UTF-8 无 BOM LF | 文本与右栏编辑器当前内容逐字一致（用例 P0-7-1） |
| 导出离线 ZIP `.zip`（本地模式主按钮） | 先执行存活终检生成 `exportMarkdown` 与 `exportImageMap`；`fflate.zipSync` 以 `store`（`level: 0`，图片本身已压缩无需二次 deflate，速度快 CPU 低）写入 `<安全基名>.md` 与每个 `images/<fileName>` | 写入前硬断言：`collectMarkdownImages(exportMarkdown)` 中所有以 `images/` 开头的目标路径集合 `localRefs` 与 `Object.keys(zipEntries)` 中的 `images/...` 集合满足 **`localRefs` 是 ZIP `images/` 文件集合的子集且每个文件字节数 >0 且通过魔数抽检**；任一失败中止导出抛错，绝不生成带死链的 ZIP（用例 P0-7-2、9） |
| 保存到本地文件夹（`markdown-folder`） | 仅当 `"showDirectoryPicker" in window` 且安全上下文显示入口（Chrome/Edge `127.0.0.1` 满足）；先跑存活终检；`showDirectoryPicker({ mode: "readwrite" })` 授权目录；若目标 `.md` 已存在先调 `confirmOverwrite()` 确认（用户取消则不写任何文件）；创建/覆盖 `.md`，有本地图片时 `getDirectoryHandle("images", { create: true })` 写入各图片字节 | 不支持该 API 的浏览器隐藏入口并在帮助中提示“当前浏览器不支持目录直写，请使用离线包 ZIP”；写入中若某文件 IO 失败，捕获并明确报告“已完成 X 个文件，在文件 Y 处失败（原因）”，不假装全部成功（用例 P0-7-3） |
| 单 HTML（Markdown 渲染版 `.html`） | `local` 模式：已 `ready` 且经存活终检取得字节的图片自动内嵌（单张解码字节 ≤5MB 且累计 ≤50MB），未下载成功/重下失败/超限的一律在 HTML 正文中写 `originalUrl`（无 `originalUrl` 则移除该失效图片节点并计数）；`online` 模式：导出确认弹窗提供 `保留图片链接`（默认）与 `内嵌图片（Base64）` 两选项，选内嵌时经后端 API-4 或本地资源拉字节后按相同 5MB/50MB 上限内嵌，失败/超限保留原 URL | 导出副本中**绝不残留 `images/` 路径**（HTML 渲染前图片目标若仍是 `images/...` 说明存活终检漏映射，硬断言拦截或强制回退）；图片内嵌按图片 token 处理（用 DOMPurify 后 DOM 遍历 `<img>` 修改 `src`，不改正文代码块里作为文本显示的 `![](...)` 字样——天然满足 P0-7 用例 10！）。导出完成提示“已内嵌 X 张图片，Y 张保留在线链接”（有移除时补“Z 张无在线源已移除”）。无 `<script>`、纯内联 `<style>`、断网打开排版完整（用例 P0-7-4、5、10） |
| 复制 Markdown | 复制当前生效 `markdown` 原文（与右栏完全一致，含出处块）；`navigator.clipboard.writeText` 失败时弹出只读多行文本框已全选提示手动复制 | 本地图片模式下复制按钮旁/复制后轻提示“当前为本地图片相对引用，跨软件粘贴不含图片文件，可切回在线链接后复制”（PRD P0-7 第 4 点） |

## 7. 左栏对比、三色标记与统一可视化点选器（P0-6 左栏、P0-10）

### 7.1 左栏视图状态与沙箱矩阵（安全红线执行层）

- **左栏视图状态**（会话内，部分白名单偏好入 `localStorage`）：
  - `leftView`: `"preview"`（网页预览）| `"source"`（HTML 源码）——切换 `leftView` 不影响右栏内容；`"source"` 用懒加载 CodeMirror 只读展示 HTML（`onlyInScope` 开启且非点选时展示 `convertedSourceHtml` 格式化/原样字符串，关闭时展示原始输入 HTML；与预览同源一致）。
  - `onlyInScope`（“仅看转换范围”）：默认 `true`（H-4），入 `localStorage` 界面偏好白名单（或仅会话默认 true 均可——本基线按 H-4 默认 `true` 持久化偏好；若持久化改为非敏感界面偏好完全合规）。当 `contentMode === "raw-full"` 且 `pickedExcludeStack` 与 `customCssSelectors` 均为空且无 `includeSelector`（无内容裁剪）时开关**置灰禁用**并在旁注“当前为原始全文且无排除裁剪，预览即完整内容”（注意 `raw-full` 仍删隐藏副本，若转换源与原始可见有差异说明文案如实写“原始全文模式仍清理隐藏重复副本”——PRD 原文写“处于原始全文且无手动忽略规则与锁定区域时开关置灰并附说明”，严格按 PRD 置灰条件执行并附说明“原始全文不做正文范围裁剪（仍清理隐藏重复副本），无需切换转换范围”）。
  - `markRemoved`（“标记已去噪区域”）：默认 `true`（H-16），**仅在左栏显示完整原始网页**（`onlyInScope === false` 或处于点选模式）且 `leftView === "preview"` 时可用并叠加覆盖；切回“仅看转换范围”、切到 `HTML 源码` 视图或关闭该开关时，立即清空全部覆盖层节点与相关监听。
  - 点选进入与退出：点击 `点选` 开关 → 若当前 `leftView === "source"` 自动切为 `"preview"`；`pointSelectActive = true` 时左栏自动展示完整原始网页（无视 `onlyInScope` 原值），进入前把原 `onlyInScope` 值保存在会话内存 `savedOnlyInScopeBeforePick`；退出点选（按 Esc、点 `完成`、点击工具栏 `点选` 取消）时完整清理监听/高亮/覆盖层并恢复 `onlyInScope = savedOnlyInScopeBeforePick`（满足 P0-10 验收 7）。
- **沙箱决策矩阵**（统一由纯函数 `resolvePreviewSandbox(opts)` 计算，单元测试覆盖全部组合，且函数末尾断言永不包含 `allow-scripts`、永不同时包含 `allow-scripts` 与 `allow-same-origin`）：

  | 场景条件 | `sandbox` 值 | `srcdoc` CSP `<meta>` | 父页面是否读 `contentDocument` | `<iframe>` React `key`（触发销毁重建） |
  |----------|--------------|------------------------|--------------------------------|------------------------------------------|
  | 非点选，`onlyInScope=true`（展示转换范围），或 `markRemoved=false` 且不处于点选 | `""`（空字符串最高隔离） | `script-src 'none'; object-src 'none'`（DOM API 插 `<head>` 首位） | 否（代码层禁止假设可读；实测 `contentDocument === null`） | `"sandbox-isolated-" + docId + "-" + srcHash` |
  | 点选模式开启（点选正文或点选排除），**或**非点选但 `onlyInScope=false`（完整原网页）且 `markRemoved=true`（默认） | `"allow-same-origin"`（仅此令牌，**绝无 `allow-scripts`**） | 同上 `script-src 'none'; object-src 'none'` | 是（父页面注入捕获阶段事件监听 / 按 `uid` 画覆盖层） | `"sandbox-dom-" + docId + "-" + modeEpoch` |

  - **切换重建保证**：表中 `sandbox` 值从 `""` 变为 `"allow-same-origin"`（或反向）时 `key` 前缀不同（`sandbox-isolated-` vs `sandbox-dom-`），React 必然卸载旧 `<iframe>` 并挂载全新 `<iframe>` 节点，同时 `srcdoc` 内容变化也更新；`modeEpoch` 在进入/退出点选时递增，强制退出点选时即使原 `onlyInScope` 也走干净重建。彻底杜绝原地改 `sandbox` 属性权限残留。
   - **srcdoc 预览文档构造安全与防链接自导航（I1 整改）**：用浏览器原生 DOM 解析原输入 HTML → 先删除原文档中所有 `meta[http-equiv]`（含攻击者自带 CSP meta 与 `meta refresh` 跳转）、所有 `<script>` 节点与所有元素的 `on*` 属性及 `srcdoc` 属性（点选预览面向原始可见结构，`uid` 属性保留用于映射）→ 在 `<head>` 第一个子节点位置用 `insertBefore` 插入 CSP `<meta http-equiv="Content-Security-Policy" content="script-src 'none'; object-src 'none'">`，第 2 个位置插入合法 http(s) `<base href="baseUrl">`（若 `baseUrl` 非空；包内已映射资源已替换为绝对 `previewUrl` 不受 `<base>` 影响）→ 包内资源 `src`/`href`/`data-src` 匹配 `EmbeddedResource.refs` 的替换为绝对 `previewUrl` → **移除全部可导航链接属性（防 iframe 自导航核心）**：遍历所有 `<a>`，若有 `href` 属性则把原值 `setAttribute('data-preview-href', rawHref)` 并 `setAttribute('title', rawHref)`（用户悬停可在原生提示中看到原 URL），随后 `removeAttribute('href')`、`removeAttribute('target')`、`removeAttribute('ping')`、`removeAttribute('download')` → 附加内联预览样式 `a[data-preview-href]{color:inherit;text-decoration:underline dotted;cursor:help;}` → 序列化 `<!DOCTYPE html>` + `documentElement.outerHTML` 作为 `srcdoc`。**为什么必须在结构层去 `href`**：真实 Chrome 已实测 `sandbox=""` 下 `iframe.contentDocument === null`（父页面无法挂内部监听），而禁脚本沙箱**允许链接在 iframe 内部自导航**（无监听实测 `load` 次数 1→2）；去掉 `href` 后链接在无障碍树中为纯文本不可聚焦激活，实测隔离上下文中键盘 `Enter`/`Tab`/`Enter` 尝试后 `load` 恒为 1、`contentDocument` 仍为 `null`（证据见 `M1-3-r2`）。
  - **关于细化口径的提请确认**：上表第 2 行在“非点选、关闭仅看转换范围且标记已去噪区域开启”时使用 `sandbox="allow-same-origin"`（无 `allow-scripts`）而非 `sandbox=""`，是为了在 P0-6 默认叠加浅灰去噪标记与禁脚本之间同时满足功能与红线（真实 Chrome 实测 `sandbox=""` 下 `contentDocument === null` 无法按 `uid` 画覆盖框）。此项已列入验收摘要「请用户判断」第 3 项。

### 7.2 三色覆盖标记绘制与交互（P0-6 验收 5/6/7）

- **覆盖方式（不影响原网页布局与文字）**：覆盖层 DOM 放在**父页面左栏预览容器内**（不在 iframe 文档内插入任何带样式的元素，因此完全不改变被预览页面的盒模型与排版，也避免污染 `getComputedStyle`），容器 `position: relative; overflow: hidden`，内部覆盖层 `position: absolute; inset: 0; pointer-events: none`（容器穿透鼠标事件给 iframe，单个标记徽标/说明卡元素可设 `pointer-events: auto` 接收点击）。坐标换算：目标节点 `r = el.getBoundingClientRect()`（在 iframe `contentDocument` 中相对 iframe 视口），覆盖层内位置为 `left = r.left`、`top = r.top`、`width = r.width`、`height = r.height`（因为 iframe 内容区域左上角与父容器预览区左上角对齐，若外层有 padding 则用 `iframeEl.getBoundingClientRect()` 相对覆盖容器的偏移做加法修正），监听 iframe 内 `scroll`（捕获阶段监听滚动容器或定时 `requestAnimationFrame` 在标记开启时刷新可见区域坐标，页面静止时不轮询——在 `scroll`/`resize` 事件触发时用 `requestAnimationFrame` 合并重绘，性能开销极小）实时重算坐标。
- **标记颜色与语义映射**：
  - 已进入当前 Markdown 的节点：**原色无标记**（不画任何覆盖层）。
  - `removedRegions` 中 `category` 非 `manual` 且非 `outside-lock` 的项：画**浅灰/蓝灰半透明**填充（如 `rgba(100, 116, 139, 0.14)` + 左上或右上角小角标底色 `#E2E8F0` 文字 `#334155` 显示原因短标签如“已去噪：分词特征”）；`outside-lock` 用同样浅灰标记，角标固定显示“未在选取范围内”。
  - `category === 'manual'`（点选排除导致）的项：画**红色斜纹**背景（CSS `repeating-linear-gradient(45deg, rgba(239,68,68,0.16), rgba(239,68,68,0.16) 6px, rgba(239,68,68,0.05) 6px, rgba(239,68,68,0.05) 12px)` + 1px 红色虚线边框）与红色角标“已排除”。P0-6 用例 6 同时出现浅灰自动去噪标记与红色点选排除标记，视觉清晰可区分。
  - 点击交互（覆盖标记小角标/色块可点击部分）：点击**浅灰**标记只弹出说明 Popover（`reasonLabel` + 找回方式建议：切全文去噪/原始全文、解除选取锁定或调整设置），**绝不修改转换状态**；点击**红色**标记（或点下方排除 chip 的 `×`）弹出/执行恢复该条点选排除规则（若 `isDirty` 触发重转确认流程，与 P0-10 原子提交规则一致）。
  - **锁定模式区外标记补充**：当 `includeSelector` 有效（或锁定模式预览中）时，除 `removedRegions` 外，对位于 `includeTargetUid` 锁定根之外、面积足够可见（高宽 >4px 且含文本）的顶层块级兄弟容器自动补充浅灰“未在选取范围内”覆盖（不依赖几千条内存 `removedRegions` 记录，渲染流畅）；退出锁定或切回仅看转换范围立即清除。
  - **性能保护**：当 `removedRegions` 顶层条目超过 500 个时，只绘制视口可见区域内（与当前滚动可视范围相交）的覆盖矩形（虚拟化窗口裁剪），避免上万 DOM 覆盖节点拖慢页面。

### 7.3 统一可视化点选器（P0-10 精确交互与算法）

- **点选模式状态机（`pointSelect` 会话子状态）**：`active: boolean`、`subMode: "include" | "exclude"`（开启时默认 `"include"` 点选正文，符合 PRD 与 H-17）、`hoverCandidate: Element | null`、`historyStack: Element[]`（记录粒度调整下钻历史供 `↓` 缩小回退）、`savedOnlyInScope: boolean`、暂存确认快照 `pendingPointDraft: { includeSelector, includeTargetUid, pickedExcludeStack } | null`。所有字段仅存于内存；**加载新 URL/新文件/粘贴新 HTML 时随新 `SourceDocument` 全部自动清空**（P0-10 验收 6）。
- **操作条 UI（可见单行，不依赖隐藏菜单）**：浮在左栏预览上方：`[点选正文 | 点选排除]`（Radix RadioGroup 分段，默认选中 `点选正文`）+ 简短提示文案（正文模式“点击要转换的正文块 · ↑/↓ 调范围”；排除模式“点击要去掉的区块 · ↑/↓ 调范围”）+ 可见小按钮 `↑ 扩大` / `↓ 缩小` + 右侧 `撤销上次`（仅 `pickedExcludeStack.length > 0` 时可用）/`全部重置` / `完成`（Esc 等效）。排除 chips 行位于左栏下方横向可滚动，每项显示 `#序号 选择器摘要 ×`；锁定状态在顶部工具条三档控件旁常驻徽标 `已锁定选取：<选择器摘要> ×`（点击 `×`、点击三档任一模式按钮、或点 `全部重置` 均清空 `includeSelector` 与 `includeTargetUid`）。
- **悬停高亮与候选块判定**：捕获阶段 `mouseover`/`mousemove`（节流 `requestAnimationFrame`）取 `e.target`：若目标是文本碎片 `<span>`/`<em>`/`<strong>`/`<code>` 或行内元素，向上提升到最近的有意义块级容器（`DIV, SECTION, ARTICLE, MAIN, ASIDE, UL, OL, TABLE, PRE, BLOCKQUOTE, FIGURE, P, LI, TR` 等），不选 `<span>` 碎片本身；高亮绘制在父页面覆盖层（橙色 `2px solid #F59E0B` 描边 + 淡橙填充 + 顶部浮动标签 `标签名#id或前2个有效类 · N 字`，字数取 `el.textContent` 去空白长度），**不修改目标元素自身 CSS**。
- **粒度调整 `↑`/`↓`（按钮与键盘一致）**：`↑ 扩大`（键盘 `ArrowUp`，点选激活时在父窗口捕获阶段监听并 `preventDefault` 防页面滚动，同时焦点在输入框/编辑器内时普通方向键不劫持——点选模式下键盘事件只在事件目标不在 input/textarea/CodeMirror 内或明确处于点选预览焦点时拦截方向键）：当前候选 `current` 若非 `BODY`/`HTML` 则记录 `historyStack.push(current)`，新候选取“有意义的最近父容器”（跳过纯包裹 `<div>` 若无文本变化？保持简单可预期：`parentElement`，若父为 `BODY` 则取 `BODY`，**上限永远为 `body`，绝不选 `<html>`**）；`↓ 缩小`：若 `historyStack` 非空则 `pop()` 回上一次子级候选（回到之前记录的那个具体子容器），栈空时保持当前不变；每次移动后更新 `hoverCandidate` 并同步高亮框与标签字数。对应 PRD P0-10 用例 5。
- **选择器生成与防过宽预检 `buildUniqueSelector(doc, target, boundary)`**：
  1. 若 `target.id` 非空且在 `doc` 中 `doc.querySelectorAll('#' + CSS.escape(target.id)).length === 1` → 直接返回 `'#' + CSS.escape(target.id)`（唯一 ID 优先级最高）。
  2. 否则自 `target` 向上构造短路径，每层片段优先级：元素标签名小写（排除 `div`/`span` 裸标签单独成路径？裸标签可作为带父路径限定的组成部分，禁止最终选择器退化为裸 `div`/`p` 全局单标签）+ 有效类名（过滤掉含随机哈希/过短无意义类——取匹配 `^[a-zA-Z][\w-]{1,30}$` 且非 `active`/`open`/`show`/`selected` 等状态类的前 1–2 个类，用 `.` 连接）：
     - 若父元素存在且有 `id`，路径以父 `#id` 为锚点向上拼接（短路径如 `#main > div.content > article.post`）；
     - 否则向上拼到 `boundary`（完整原网页 `body`）下不超过 4 层的短路径（每层带标签+有效类，若无可用类或同标签兄弟多个则附加 `:nth-of-type(k)`，其中 `k = 在同 tagName 元素兄弟中的 1-based 序号`）。
  3. **防过宽预检与收窄**：生成候选 `sel` 后执行 `const matches = boundary.querySelectorAll(sel)`；若 `matches.length > 1` 或不包含唯一目标 `matches[0] !== target`（检查命中列表里包含 `target` 且数量唯一），自动逐级向上追加祖先路径或给当前层补 `:nth-of-type(k)` 直到在 `boundary` 范围内 `querySelectorAll(sel)` 结果长度严格 `=== 1` 且等于 `target`；极端多层嵌套兜底追加 `:nth-of-type` 直到命中根或直接以精确路径定位（绝不返回命中多元素的宽泛选择器）。生成后对 `doc` 中目标节点预绑定 `uid`（点选预览 DOM 已有 `data-w2m-uid`）。
  4. **点选提交**：
     - `include` 子模式点击确认：计算候选 `nextInclude = { includeSelector: sel, includeTargetUid: uid }`（单值覆盖旧锁定，`pickedExcludeStack` 保留——这样“先选正文大框、再排除框内杂质”流程完整支持），走快照提交函数 `requestPointCommit({ ...current, ...nextInclude })`。
     - `exclude` 子模式点击确认：若 `pickedExcludeStack` 中已存在相同 `sel`（精确字符串相等）则不重复追加（提示已排除该项）；否则候选栈 `[...pickedExcludeStack, sel]`，走 `requestPointCommit({ ...current, pickedExcludeStack: nextStack })`。即使排除目标位于锁定根外部：Step 6 只在 `scopeRoot` 内部 `querySelectorAll` 匹配，所以外部排除选择器不影响锁定内部转换（不报错），仍保留在用户点选栈里供切回自动模式时继续生效（5B 可用轻提示说明该条在当前锁定区外暂不显示效果）。
  5. **`requestPointCommit(nextSettings)` 原子快照逻辑**：若 `!state.result?.isDirty` → 立即 `dispatch({ type: 'commitPointSettings', nextSettings })` 并触发重算；若 `isDirty` → 仅保存 `pendingPointCommit = nextSettings` 并打开覆盖确认对话框（已生效的 `includeSelector`/`pickedExcludeStack` **不变**，右栏 `markdown` 不变；预览临时高亮可提示“待确认后应用”），用户点“取消”时 `pendingPointCommit = null` 一切回到原样，点“确认重转”时一次性提交 `nextSettings` 并把旧手改文本存 `manualBackup` 后重算——严格满足 P0-10“用户取消则不改变已生效转换结果，UI 状态与实际 Markdown 一致”与快照回滚要求。
  6. **轻量恢复三件套**：
     - `撤销上次`：对 `pickedExcludeStack` 执行 `slice(0, -1)`（pop 最后一条），不动 `customCssSelectors`、不动 `includeSelector`；
     - 排除 chip `×` 或点击对应红色标记：按选择器值或索引删除 `pickedExcludeStack` 中对应那一条（注意点红色标记删除的是 `RemovedRegion.excludeSelector` 对应的那条点选规则，若重复选择器已在入栈时去重则唯一匹配）；
     - `全部重置`：清空 `includeSelector = ""`、`includeTargetUid = null`、`pickedExcludeStack = []`，**保留 `customCssSelectors` 原样不动**（P0-10 用例 4 硬断言）；三项操作若 `isDirty` 均走 `requestPointCommit` 确认保护。
- **事件拦截双层机制与清理（P0-10 安全约束、验收 7 与 I1 整改）**：① **结构层（覆盖全部左栏预览，含 `sandbox=""`）**：预览 `srcdoc` 已在构造时移除所有 `<a>` 的 `href`/`target`/`ping`/`download` 属性（转存 `data-preview-href`/`title`），沙箱内不存在可导航超链接，同时移除了所有 `<script>` 与 `meta[http-equiv]`，因此 `sandbox=""` 不可读 DOM 也不会发生链接自导航或 meta refresh 跳转；② **监听层（仅在 `sandbox="allow-same-origin"` 且 `iframe.contentDocument` 可读的点选/标记场景启用）**：父页面在 iframe `load` 事件后于 `iframe.contentDocument` 捕获阶段监听 `click`（对交互元素执行 `e.preventDefault(); e.stopPropagation()` 防残余行为，点选激活时把点击候选交点选逻辑处理）与 `submit`（`preventDefault`），键盘 `keydown`（`Escape` 退出、`ArrowUp`/`ArrowDown` 调整粒度）绑定在**父窗口**捕获阶段（当焦点不在输入框/编辑器内且点选激活时拦截方向键并 `preventDefault` 防页面滚动）；③ **清理**：所有监听器函数引用存入 `cleanups: (() => void)[]`，在组件卸载、`srcdoc` 重新赋值前、React `key` 变化销毁旧 iframe 前、退出点选时逐个执行 `removeEventListener` 并清空覆盖层容器 `replaceChildren()`（P0-10 验收 7 断言退出后监听器与覆盖层全部清理、恢复进入前视图与“仅看转换范围”状态）。**明确禁止**在 `sandbox=""` 场景编写访问 `iframe.contentDocument` 挂监听的代码（该值恒为 `null`）。

## 8. 核心数据模型与存储设计（对应 `2-tech-arch-rules.md` 3.3）

### 8.1 无关系数据库说明与内存对象关系

本项目**不使用关系型数据库、文档数据库或 ORM**（用户已确认本地/内网个人工具无持久化），因此 **ER 图与物理表迁移不适用**。下面用内存/运行时对象关系图说明各实体间的持有与引用关系；所有字段的类型、必填/默认值、枚举与状态机**以 [api-contract.md 的 `## 数据字典`](api-contract.md#数据字典) 为唯一权威**，本节只补充所有者、索引键、生命周期与容量边界，避免双写字段表。

```mermaid
classDiagram
    class SessionState {
        +SourceDocument | null source
        +ConversionSettings settings
        +ConversionResult | null result
        +ImageAsset[] imageAssets
        +online | local imageMode
        +UiViewState ui
        +PointSelectState pointSelect
        +LoadState load
        +manualBackup: string | null
    }
    class SourceDocument {
        +documentId: string
        +sourceType: string
        +html: string
        +baseUrl: string
        +resources: EmbeddedResource[]
    }
    class ConversionResult {
        +rawBodyMarkdown: string
        +metadataBlock: string
        +metadataLength: number
        +markdown: string
        +isDirty: boolean
        +metrics: FunnelMetrics
        +removedRegions: RemovedRegion[]
        +sourceMeta: SourceMeta
    }
    class ImageAsset {
        +imageId: string
        +originalUrl: string
        +localPath: string | null
        +status: pending | downloading | ready | failed
        +resourceId: string | null
    }
    class TempResourceRecord {
        +resourceId: string
        +resourceSetId: string
        +absPath: string
        +byteSize: number
        +createdMono: number
        +ttlSeconds: number
        +state: active | deleting | deleted
    }
    SessionState "1" --> "0..1" SourceDocument : 当前会话唯一文档
    SessionState "1" --> "0..1" ConversionResult : 当前会话唯一结果
    SessionState "1" --> "*" ImageAsset : 按 imageId / localPath 索引
    ConversionResult ..> SourceMeta : 文首出处来源
    ImageAsset ..> TempResourceRecord : 仅凭 resourceId 引用后端临时资源（前端不持有 absPath）
```

### 8.2 实体所有者、键与生命周期汇总

| 实体（数据结构） | 所有者与存放位置 | 主键/唯一性/索引方式 | 生命周期与清理规则 | 容量/字段边界 |
|------------------|------------------|----------------------|--------------------|----------------|
| `SourceDocument` | 前端 `sessionReducer` 内存（唯一一份当前文档） | `documentId`（每次新加载生成，用于丢弃过期异步回调）；`sourceType` 枚举 `url/html/mhtml/zip/paste/sample` | 新 URL/新文件/粘贴新 HTML 加载成功时整体替换；刷新或关闭浏览器即消失，**不持久化到 `localStorage`/IndexedDB/后端磁盘** | `html` 为 UTF-8 字符串；超过 5MB 给性能提示仍允许尝试转换（NFR 3.1） |
| `ConversionSettings` | 前端 reducer 中拆分为“持久化全局偏好子集”与“会话内文档级覆盖字段” | 字段名固定（`camelCase`，与 `api-contract.md` 数据字典一致） | 全局偏好写 `localStorage` 白名单键（见 8.3）；`includeSelector`、`includeTargetUid`、`pickedExcludeStack`、`customCssSelectors` 仅当前文档会话有效，加载新文档全部清空 | 严格枚举值（如 `bulletListMarker` 仅 `-`/`*`/`+`，`metadataStyle` 仅 `frontmatter`/`quote`/`none`） |
| `ConversionResult` | 前端 reducer 内存（唯一一份） | 所属 `documentId` 通过外层会话状态绑定 | 参数重算覆盖前若 `isDirty` 弹确认并暂存旧 `markdown` 到 `manualBackup`；“重置为转换结果”恢复当前配置 `rawBodyMarkdown + 当前出处块` 并把 `isDirty=false`；切换 `metadataStyle` 只改 `[0, metadataLength)` 区间 | `metadataLength` 满足 `0 ≤ metadataLength ≤ markdown.length`；`isDirty` 是唯一手改标记字段名 |
| `ImageAsset`（列表） | 前端 reducer 内存；`data:` 大字符串旁表 `Map` | `imageId`（会话内唯一，作为 API-4 `clientKey`）；辅助索引 `Map<规范化引用键, ImageAsset>` 与 `Map<localPath, ImageAsset>`（在 reducer/引擎内按需由数组构建或 memo 维护） | 当前文档图片集合变化或加载新文档时重建/清理；下载子批完成仅合并对应 `clientKey`；后端临时文件过期只导致后续拉取 404，前端通过重下或回退在线 URL 修复，不自动把已 `ready` 的 Markdown 路径改成死链（导出前必终检） | 每次任务去重 ≤200 提交项（超出截取前 200 提示）；`localPath` 非空当且仅当 `status="ready"` |
| `ExportArtifact`（摘要与产物元信息） | 导出函数即时构造返回给控制器/弹窗 | `fileName` + 导出时间（内存对象不持久化） | Blob Object URL 触发下载后及时 `URL.revokeObjectURL`（延迟 ~1s 确保浏览器已开始下载再回收）；后端与 `localStorage` 均不保留副本 | `.md` 为 UTF-8 无 BOM LF；ZIP 内顶层 `<安全基名>.md` + `images/` |
| `TempResourceRecord`（服务端内部，**不通过 API 返回**） | 后端 `TempStore` 进程内字典（`asyncio.Lock` 保护） | 主键 `resourceId`（`uuid4().hex` 32 hex）；二级内存索引：按 `resourceSetId` 分组索引（成组清理）、`sourceUrlHash` 缓存索引 | 固定 TTL（默认 1800s，单调时钟）；三重清理（启动清目录、60s 周期扫描、访问惰性清理）；状态机 `active → deleting → deleted`（`deleting` 期间拒绝新读取并防并发重复删除，文件删完即从字典移除） | `absPath` 只在服务端内存，必须 `resolve()` 后位于 `tempRoot.resolve()` 内；单文件 ≤10MB、>0 字节；`ttlSeconds` 范围 300–7200 |
| `PipelineDomHost` / 离屏 iframe / `removedRegions` | `pipeline` 单次执行期间持有 | `uid`（`"1".."N"` 整数串）作为 `sourceDoc` 与 `workDoc`、预览 DOM 之间的临时桥接键 | 每次 `convertSourceDocument` 新建离屏 iframe，Step 7 完成即销毁；`removedRegions` 随新 `ConversionResult` 替换；`uid` 属性在最终转换源 HTML 中已清除（不进入 Markdown 也不进入导出文件） | 大文档 5 万节点下 `uid` 字符串短（≤6 字符），映射开销小 |

### 8.3 浏览器存储与缓存边界（`localStorage` 白名单精确清单）

- **唯一键名**：`web2md:prefs:v1`（带版本号后缀 `v1`，未来偏好结构不兼容升级时改 `v2` 并忽略旧 `v1` 键，天然向后兼容不污染）。
- **允许持久化字段（`zod` `.strict()` schema 校验）**：
  - 转换偏好：`contentMode`、`metadataStyle`、Turndown 原生参数（`headingStyle`、`bulletListMarker`、`codeBlockStyle`、`emDelimiter`、`strongDelimiter`、`linkStyle`、`linkReferenceStyle`、`hr`）、GFM 开关（`tables`、`strikethrough`、`taskListItems`）、正确性/内容/去噪开关（`keepImages`、`removeEmptyLinks`、`keepMathLatex`、`smartCodeBlock`、`tableSafety`、`stripZeroWidth`、`keepAllTabs`、`keepMediaPlaceholders`、`denoiseHiddenFloat`、`denoiseFeatureDensity`）及 `preset`（`"default-gfm"` / `"concise"` / `"custom"`）。
  - 界面偏好：`splitRatio`（`number`，`0.2`–`0.8`，默认 `0.5`）、`leftView`（`"preview"`/`"source"`，默认 `"preview"`）、`rightView`（`"markdown"`/`"preview"`，默认 `"markdown"`）、`onlyInScope`（布尔，默认 `true`）。
- **永不持久化字段（黑名单）**：`allowPrivate`（内网访问授权，刷新后必回 `false`）、`imageMode`（每次打开默认 `online`）、`includeSelector`、`includeTargetUid`、`pickedExcludeStack`、`customCssSelectors`（点选/排除规则换页即清，H-13）、任何网页 HTML、Markdown 正文、URL 输入记录、页面标题历史或 `sourceMeta`。用户改 Turndown 参数刷新后参数恢复但输入内容为空（P0-4 验收 4）因此同时满足。
- **读写防护**：`loadPrefs` 用 `try/catch` 包裹 `storage.getItem` 与 `JSON.parse`，再用 `PrefsSchema.safeParse`；解析失败（损坏 JSON、非法枚举、含多余黑名单字段）时删除该键并回退默认安全配置，界面不白屏并给一次性轻提示“本地参数偏好已重置为默认”；`savePrefs` 只从当前 `settings` 显式挑选上述白名单键构造新对象（不做 `{...settings}` 全量展开，从代码结构上杜绝未来新增会话字段被误存！），写 `localStorage` 捕获 `QuotaExceededError`/`SecurityError` 静默降级（仅本次会话内存有效，不影响转换）。

## 9. API 交互规范全局摘要（对应 `2-tech-arch-rules.md` 3.4）

- **权威契约文档**：接口字段级输入/输出表、完整错误码表、限额常量与数据字典统一维护在 [api-contract.md](api-contract.md)，本节只做架构摘要与交叉引用，不在两文档间复制维护两份字段定义（避免双写漂移）。**特别说明无转换接口**：后端不提供 HTML→Markdown 转换 API，转换全部在前端浏览器执行。
- **五个 HTTP 接口一览**：

  | 方法与路径 | 用途 | 认证/授权 | 关键输入 | 关键输出 | 超时与限额要点 | 幂等/取消 |
  |------------|------|-----------|----------|----------|----------------|-----------|
  | `GET /api/v1/health` | 健康检查 | 无鉴权（本机/内网工具） | 无 | `status:"ok"`、`version`、`apiVersion:"v1"` | 服务端目标 ≤200ms，前端超时 2s | 幂等只读，不访问外网 |
  | `POST /api/v1/fetch` | URL 安全静态抓取 | 无登录；`allowPrivate` 单次显式授权（默认 false） | `url`、`allowPrivate`、`forcedCharset` | `html`、`baseUrl`、`finalUrl`、`title`、`charset`、`sourceType`、`warnings` | connect ≤5s、总 ≤15s、重定向 ≤5、HTML ≤10MB；客户端超时 18s | 幂等读（每次实时抓取）；前端 AbortController 取消旧请求 + 序号守卫防旧响应覆盖新输入 |
  | `POST /api/v1/files/parse` | HTML/MHTML/ZIP 解包解析与资源映射 | 无登录；不读磁盘任意路径 | multipart `file` + 可选 `forcedCharset` | `sourceType`、`html`、`baseUrl`（无外部源为 `""`）、`title`、`charset`、`warnings`、`resourceSetId`、`resources[]` | 上传流式 ≤20MB；ZIP ≤2000 项/≤50MB；目标 P95 ≤2s（≤10MB HTML）/ ≤3s，硬预算 30s，客户端 35s | 内容幂等、每次独立 `resourceSetId` 隔离；失败清理临时目录；支持取消 |
  | `POST /api/v1/images/download` | 图片批量安全下载/落盘 | 无登录；`allowPrivate` 单次有效且整条重定向链一致 | `items`（`clientKey`、`sourceType` url/data/resource 及对应字段）、`baseUrl`、`allowPrivate` | `batchId`、`items[]`（逐项 `ready`/`failed`、`fileName`、`relativePath`、`resourceId`、`previewUrl`、`error` 等）、`summary` | `1`–`200` 项/批（前端 10 项/子批顺序派发）、单张 ≤10MB/累计 ≤100MB、并发默认 5（≤6）、单张总超时 ≤15s（含 Referer 重试）、批次 120s；客户端 150s | 部分失败仍 HTTP 200；失败子集可安全重试；缓存复用前先重查当次 SSRF；取消中止剩余子批并保留已 `ready` 成果 |
  | `GET /api/v1/resources/{resourceId}` | 受控临时资源字节读取 | 无登录；只认已登记 32 hex ID（禁路径参数） | 路径 `resourceId`（`^[0-9a-f]{32}$`） | 二进制流（安全 MIME、`Content-Length`、`nosniff`、`Cache-Control: no-store`、`Content-Disposition: inline`） | 固定 TTL 默认 30 分钟（单调时钟）；单文件 ≤10MB | 幂等读；`no-store` 保证存活终检实际读盘；过期返回 JSON 404 `RESOURCE_EXPIRED` |

- **全局契约要点索引**：路径 `/api/v1` 与 camelCase 映射（Pydantic `to_camel` + `serialize_by_alias=True` + `extra="forbid"`，5B/5D 契约测试断言实际 JSON 键名为 camelCase）、统一错误体 `{error:{code,message,details,requestId}}`、HTTP 状态与业务 `code` 对照表（前端只按 `code` 分支，图片单项失败放 HTTP 200 的 `items[i].error`）、CORS 精确 Origin `http://127.0.0.1:5180`（无凭证、禁 `*`）、安全响应头与主页不设 restrictive `img-src` HTTP CSP 的原因——全部见 [api-contract.md](api-contract.md) 第 1–4 节。
- **5B 移交边界（防阶段失效混淆）**：5B 在本全局规范内细化字段级共享契约（如 `zod` 表单提示映射、错误码对应 UI 文案细化、非破坏性可选字段）并冻结，**不回溯使步骤 3 失效**；只有改变全局 API 规范、认证/权限边界、统一错误码体系或核心数据模型/数据字典语义时才回到步骤 3 并按 `22-stage-gates.md` 回退受影响阶段重验。

## 10. 需求覆盖矩阵（强制）

> 覆盖全部本版“做”的 `P0-1`～`P0-10`（逐条引用稳定编号）、PRD 1.5 北极星成功指标、PRD 3.1/3.2/3.3/3.4 全部适用 NFR 项以及已确认关键约束/假设（H-1～H-18 中持续生效者，H-5 与 H-7 由本次选型与端口决策承接、H-12 已转正）。P1 候选项（自定义图片目录名/压缩 WebP、Playwright 无头渲染、批量队列转换、标题层级偏移/可视化自定义规则、复杂表格合并保留 HTML 开关、深色主题、效率小套件、手改 Diff）属于 PRD 2.1 明确的“**本版不冻结、需后续评估立项**”范围，按 `2-tech-arch-rules.md`「本版不做或未来版本事项不纳入本轮矩阵」不列入下方覆盖矩阵，统一在第 16 节演进路径说明预留点。

### 10.1 P0 功能与北极星指标承接矩阵

| 需求/约束编号或聚合模块 | 目标或验收口径 | 架构承接（模块/契约/数据/基础设施） | 验证方式 | 状态/缺口 |
|-------------------------|----------------|-------------------------------------|----------|-----------|
| **P0-1** URL 输入与安全静态抓取 | http/https 抓取、内网默认拦截与单次开关放行（链路本地等恒拒）、逐跳重定向 ≤5 且逐跳 SSRF、connect ≤5s/总 ≤15s、HTML ≤10MB、编码自动/手动（GBK 无乱码）、非 HTML 或上游非 2xx（含 403 引导另存）保留上次结果、SPA 空壳警告；6 个 Given/When/Then | 后端 `api/fetch.py`（仅编排）→ `services/fetch_service.py` + `services/pinned_http.py`（固定已验证 IP `connect_tcp`、SNI/Host 保留、`trust_env=False`、独立 `AsyncClient`、手动重定向）+ `domain/url_guard.py`、`domain/ip_policy.py`、`domain/charset_sniff.py`；接口 API-2 `FetchRequest`/`FetchResponse`（`api-contract.md` 5.3）；前端 `state/sessionController.submitUrl` + `api/fetchApi.ts`（序号守卫 + `AbortController` 保留旧结果）；Step 7 绝对化基于 `finalUrl` | 51 项后端 spike 已覆盖核心安全与编码逻辑（已执行）；5D Pytest 正式测试覆盖 P0-1 用例 2–5 与零 TCP 到达；5C/6/7 集成测试 + 真实 Chrome 验证用例 1、6（公网 URL 与 403/PDF 保留上次结果） | 架构已承接无缺口；spike 已验证底层可行性，正式业务接口与前端交互待 5C/5D/6/7/8 实现测试 |
| **P0-2** 本地网页文件导入与解析 | 支持 `.html/.htm/.mhtml/.mht/.zip`，点击与拖拽，编码嗅探（GBK 展示编码），MHTML QP/base64 与 `Content-Location`/`cid` 映射，ZIP 主 HTML 定位与 `_files` 图片映射预览，防 Zip Slip/符号链接/解压炸弹（≤20MB 上传、≤50MB/≤2000 项解压），临时资源 TTL 过期提示重导入；6 个用例 | 后端 API-3 `/files/parse`、`services/file_parse_service.py` + `domain/archive_rules.py`（流式 256KB 计数、`BadZipFile` 捕获、路径/链接/加密检查、原子写入后清理失败批次）、`domain/mhtml_parser.py`、`domain/charset_sniff.py`、`services/temp_store.py`（TTL 30 分钟）；`EmbeddedResource`（`refs`/`resolvedUrl`/`previewUrl`）映射契约（`api-contract.md` 5.4）；前端 `api/fileApi.ts` + `SourceDocument.resources` + 预览副本 `previewUrl` 替换；API-5 过期返回 404 `RESOURCE_EXPIRED` 驱动恢复提示 | 51 项 spike 已验证 MHTML 解码、恶意/超限 ZIP 拒绝与编码回退；5D Pytest 覆盖 P0-2 用例 2–6；5C/6/7/8 用 Chrome/Edge 真实另存的 `.mhtml` 与 `.zip` 样本在浏览器验证预览图片显示与转换（用例 1、3、4） | 架构已承接无缺口；需补充真实浏览器另存文件样本资产（列入第 13 节测试资产计划） |
| **P0-3** HTML 源码粘贴直接转换 | 粘贴完整 HTML 或片段确认后零后端请求直接转换；后端停止时转换与导出仍正常；空输入提示，纯文本提示确认按段落转换；2 个用例 | 前端纯本地 `sessionController.submitPaste`（不调用 `api/`）→ 构造 `SourceDocument(sourceType="paste", charset="utf-8", baseUrl=合法输入基准或 "")` → 同一 `core/engine.convertSourceDocument`；纯文本检测无 HTML 标签元素时用 DOM 转义包 `<p>` 并弹确认选项；导出模块纯前端 Blob 下载 | Vitest 纯函数测试；真实 Chrome 在后端进程停止状态下验证粘贴转换与 `.md`/单 HTML/ZIP 导出（P0-3 用例 2、P0-8 用例 3） | 架构已承接无缺口，待 5C 实现验证 |
| **P0-4** Turndown 转换引擎与参数配置 | `bulletListMarker: '-'` 显式默认、Turndown 参数/GFM 三开关（默认全开）/保留图片/去空链接/4 个正确性开关、预设与恢复默认、高级抽屉收纳主界面精简、参数存 `localStorage` 且不存正文、≤300ms 防抖纯本地重算、`isDirty` 保护；自定义代码/公式/表格/文本规则；6 个用例 | `core/turndown/factory.ts`（每次新建实例，`addRule` unshift 优先于 GFM 与内置规则，源码依据见 5.1）+ `core/metadata` + `core/pipeline` Step 7④ 零宽清理；`state/prefs.ts`（`web2md:prefs:v1` 白名单 `.strict()` zod）+ `state/sessionController`（300ms 防抖、序号守卫、`isDirty` 确认 + `manualBackup`）；高级抽屉由 5A/5B 按第 6 节与 PRD 6.1/6.2 设计（~560px 限宽、恢复默认安全预设按钮） | Vitest 已验证核心规则组合（17 项核心测试通过，含 `~~`、表格 `\\\|` 防重复转义与回读、代码语言/围栏/缩进、公式、checkbox、参数恢复）；5C 补充预设/恢复默认/`localStorage` 不含 HTML 断言；Chrome 实测防抖不发后端请求、刷新恢复参数输入为空（用例 2、4） | 架构已承接无缺口；步骤 5A/5B 细化参数抽屉布局与开关文案 |
| **P0-5** 正文提取、防漏防重预处理与净化（唯一线性流水线） | 固定 Step 0–8 顺序与样式表生命周期、固定 1280×800 基准视口；公式/媒体/Tab 标签先抢救、checkbox 豁免、代码去行号、`<details>` 展开、折叠恢复防误删且防响应式重复、锁定 `uid` 取 `workDoc` 保留清洗成果、三档 `contentMode`、隐藏重复与弹窗清理、Tab 默认激活/带标题全保留、分词防误伤 `header` 与配图保护、链接密度保护列表、排除不伤锁定根、懒加载回填/绝对化/协议剥离/零宽清理、同源转换源与三段漏斗、`removedRegions` 按 `uid` 关联、登录墙/截断/分页警告带 `改用网页文件导入`、iframe 外部嵌入计数提示；16 个用例 | `core/pipeline/` Step 0–8 各专文件 + `core/domHost.ts`（离屏 `sandbox="allow-same-origin"` 无 `allow-scripts` iframe、`srcdoc` 单次挂载原地修改、Step 7 后销毁）+ `core/constants.ts`（全部阈值/词根/视频域名常量）；`RemovedRegion.uid` 与差集对齐算法（Step 4/Step 8）；`QualityWarning` 枚举含 `LOGIN_WALL_SUSPECTED`/`TRUNCATED_SUSPECTED`/`PAGINATION_PARTIAL`（`action: "switch-to-file"`）与 `NON_WHITELIST_IFRAMES_REMOVED`、`SMART_FALLBACK` 等（`api-contract.md` 数据字典） | 前端 17 项 Vitest 核心原型已验证 Step 顺序核心规则（checkbox/公式/表格/折叠恢复去重/uid 锁定/Frontmatter 等）；步骤 3 真实 Chrome 已验证样式表保留与 2 万节点 30ms 计算样式；正式 5C 需把全部 16 个 Given/When/Then 逐一写成自动化测试（jsdom 单测 + Chrome 真实 CSS 用例 1、5、12、14、15 重点在浏览器实测计算样式与视口 1920/1200 一致性） | 架构已承接无缺口；PRD 用例 7 `<a href="./doc">` 预期字符串存在笔误（见 17.2 第 2 项，提请验收确认勘误为 `https://target-site.com/post/doc`，不改冻结 PRD） |
| **P0-6** 左右对比、手动微调与差异核对辅助 | 50:50 可拖拽分栏与等宽复位；左栏 `网页预览`/`HTML 源码`（只读高亮行号查找编辑器）、`仅看转换范围`（默认同源一致，`raw-full` 无裁剪置灰说明）、`标记已去噪区域` 三色标记（原色/浅灰蓝灰角标原因/红色斜纹点选排除，浅灰点击只提示、退出视图清理覆盖层）；右栏 `Markdown 源码`（可编辑 dirty 徽标与重置）/`渲染预览`（GFM 表格/代码/只读 checkbox、DOMPurify 消毒、剥离 Frontmatter 以非标题文档属性条展示）；三段漏斗统计（标题不含 Frontmatter、差额归因说明卡与快捷对照）、同步滚动默认关；dirty 保护（新输入替换 vs 重转确认/保留副本、重置恢复）；7 个用例 | `views/WorkbenchPage.tsx` + `components/compare/`（SplitPane、LeftPanel、RightPanel、MetricsStrip、CodeEditor 懒加载 CodeMirror 6 `lang-html`/`lang-markdown`）+ `components/picker/OverlayManager`（父页面绝对定位覆盖层，`removedRegions` 按 `uid` 在预览 DOM 定位、虚拟化仅画可见区）+ `core/render`（`stripFrontmatter` + `markdown-it` + DOMPurify）+ `state/sessionReducer`（`isDirty`、覆盖确认与 `manualBackup`、同步滚动比例监听）；沙箱矩阵见 7.1 | Vitest `core/render` 消毒与 Frontmatter 剥离断言、reducer dirty/重置/比例同步测试；真实 Chrome E2E（步骤 6/7/8）覆盖全部 7 个 Given/When/Then（用例 4 XSS 注入无弹窗、用例 5 浅灰标记显示与开关清除、用例 6 浅灰红两色区分且无 `allow-scripts`、用例 7 `20 → 8` 漏斗与说明入口） | 架构已承接；沙箱标记场景细化口径需用户在「请用户判断」第 3 项确认；覆盖层视觉细节在步骤 5A/5B 原型验收 |
| **P0-7** 导出下载与复制 | 在线模式 UTF-8 无 BOM LF `.md`、本地模式 `<安全标题>.md` + `images/` ZIP、Chrome/Edge 目录直写（同名确认、不支持隐藏提示）、`downloading` 中导出选择等待或部分导出；Markdown 渲染版单 HTML（内联 CSS 无脚本、剥离 Frontmatter、`title` 优先 Frontmatter、`local` 自动内嵌 ready 图与回退、`online` 保留链接或 Base64 内嵌选项并提示 X/Y）；文件名清洗非法字符 80 字截断可自定义；复制（剪贴板拒绝降级、本地路径提示）；`metadataStyle` 三档只含真实字段不编造 `author`/`published`、切换只改出处块不动手改；导出前存活终检（实拉 API-5→重下一次→导出副本回退 `originalUrl`、零 `images/` 死链）；10 个用例 | `core/export/`（`fileName`、`liveness`、`exportMarkdown`、`exportZip`（`fflate`）、`exportHtml`、`folderWrite`）+ `core/metadata`（`buildMetadataBlock`/`replaceMetadataBlock`/`stripFrontmatter`）+ `core/render`（同一渲染管线）+ `core/images`（token 级替换与代码块保护）+ API-5（`Cache-Control: no-store` 实拉字节）与 API-4（重下通道）；单 HTML 内嵌上限定为**单张 ≤5MB、总计 ≤50MB**（PRD 授权步骤 3 明确项，已落实） | 前端单测覆盖文件名清洗、Frontmatter 剥离、手改保留、图片 token 替换；步骤 5C/6/8 在干净环境独立解析落盘文件（解压 ZIP 检查每个 `images/...`、独立解析 HTML 检查零 `script`/零 `images/`/图片策略）验证全部 10 个用例，特别是用例 9 模拟过期重下成功/失败场景 | 架构已承接无缺口；内嵌上限数值已定（单张 5MB / 总 50MB） |
| **P0-8** 全局状态反馈、异常恢复与内置示例 | 空态三输入引导与 4 个内置示例一键零网络载入；抓取/解析加载指示 + 按钮防重复提交 + “取消”真正终止请求；阻断错误常驻与琥珀警告汇总展开、登录墙/截断带可见 `改用网页文件导入` 按钮；启动/失败探测后端状态，离线时顶部红点和说明、粘贴 HTML 仍可转换导出；分组折叠参数说明不依赖纯 hover；3 个用例 | `views/WorkbenchPage.tsx` + `components/feedback/`（`EmptyGuide`（4 个示例常量来自 `core/samples/`）、`StatusBanner`/`WarningSummary`（Radix Popover 展开明细）、`HealthBadge`）+ `state/sessionController`（单例 `AbortController`、加载中按钮禁用、网络层错误后调 `checkHealth` 更新 `backendOnline`、警告按 code 去重）+ `core/pipeline` 登录墙警告 `action: "switch-to-file"`（点击 dispatch `switchInputTab('file')` 并展开另存指引） | Vitest 控制器防并发与取消测试（mock `api` 记录调用次数与 signal.aborted）；真实 Chrome 用例 1（断外网点击 4 个示例立即出结果）、用例 2（慢速 URL 重复点击不发新请求、取消后 signal 终止恢复可输入）、用例 3（停后端红点提示、粘贴 HTML 正常导出） | 架构已承接无缺口 |
| **P0-9** 图片处理双模式 | `online`（默认，绝对 URL 引用不发批量下载）与 `local`（后端统一下载避免 CORS；`data:`/MHTML/ZIP 内嵌图零外网直接落盘；`images/<file>` 相对路径）；`ImageAsset` 映射与双向无损切换（token 级替换不冲手改、不误伤代码文本）；仅 `ready` 写本地路径不变量；按规范化 URL 去重（含 query）与 ASCII `img-序号-短哈希.真实扩展` 命名；后端 SSRF/固定 IP/防盗链无 Referer→带 `baseUrl` Referer 重试一次/魔数防假图/SVG fail-closed；限额 200 张/单张 10MB/累计 100MB/并发 5（≤6）/单张总超时 ≤15s；可见进度与取消（保留已完成）、结果摘要/失败明细重试或显式移除/预览 `previewUrl` 映射源码仍 `images/...`；与 `keepImages=false` 联动；8 个用例 | 前端 `core/images/`（`replaceImageTargets` 词法扫描跳过代码、`mergeImageResults` 仅 `ready` 写 `localPath`）+ `state/sessionController`（10 项子批串行、累计 100MB 跨子批计数、取消保留已完成子批、`ImageAsset` 与 `markdown` 原子 reducer 更新、预览映射表）+ 后端 API-4 `image_service`（`sourceType` url/data/resource 三分支、`pinned_http` 共用 SSRF、`image_guard` 魔数与 `defusedxml` SVG 白名单重序列化、`temp_store` `.part` 原子落盘与 TTL） | 后端 51 项 spike 已验证图片魔数假图拒绝、SVG 拒绝与 SSRF 策略；5D Pytest 覆盖无扩展名 JPEG（`wx_fmt`）魔数 `.jpg` 落盘、防盗链 Referer 重试、`data:`/内嵌资源断外网落盘、URL 去重与同文件名防覆盖、内网图片拦截与开关放行、取消；5C 单测覆盖代码块字符串不误改与手改保留；真实 Chrome 验证用例 2/7/8 断网打开解压 ZIP 全部图片正常显示 | 架构已承接无缺口；防盗链完全不可下载的图片保留在线链接属已确认 H-10 预期降级（验收 7 已覆盖） |
| **P0-10** 可视化点选模式（点选正文 + 点选排除） | 左栏 `点选` 按钮进入（源码视图自动切预览）、显示完整原网页与三色标记、单行轻量操作条（`点选正文`/`点选排除` 默认正文、`↑ 扩大`/`↓ 缩小`、撤销/全部重置/完成 Esc）；悬停橙色高亮标签与最近块级容器、粒度调整上限 `body`、选择器生成预检防过宽唯一命中；点选正文写 `includeSelector`+`includeTargetUid` 单选覆盖、跳过范围裁剪但仍清隐藏重复/弹窗/执行排除、徽标 `×`/点三档/重置解除；点选排除写 `pickedExcludeStack` 去重栈、锁定内外均生效、红斜纹标记与 chips `×` 恢复，三件套恢复且全部重置不清 `customCssSelectors`；`isDirty` 时原子快照确认取消回滚；状态仅当前文档会话内存换文档清空；沙箱只 `allow-same-origin` 无 `allow-scripts` + CSP meta `script-src 'none'`，捕获 `preventDefault/stopPropagation` 防跳转，退出全清理；7 个用例 | `components/picker/`（`pickerLogic.ts`：`buildUniqueSelector` 防过宽预检与 `adjustCandidate` 上下级历史；`PickerOverlay`：父页面覆盖高亮框与坐标换算）+ `state/sessionReducer`（`pointSelect` 子状态、`pendingPointCommit` 快照延迟提交保证取消零副作用、`commitPointSettings`/`undoPointExclude`/`resetPointAll`（保留 `customCssSelectors`）/新 `documentId` 清空点选字段）+ `core/pipeline` Step 4①（`uid` 取 `workDoc`）与 Step 6（锁定根保护）+ 第 7 节沙箱矩阵与 `key` 销毁重建机制 | Vitest 选择器唯一性与 `nth-of-type` 收窄、粒度栈、reducer 快照取消回滚/全部重置保留手输 CSS/换文档清空断言；真实 Chrome E2E 执行全部 7 个 Given/When/Then（特别核验 iframe `sandbox` 属性永不含 `allow-scripts`、恶意 `onclick`/`script` 不执行、点链接不跳走、Esc 退出监听与覆盖层清零且恢复进入前 `onlyInScope`） | 架构已承接无缺口 |
| **北极星指标组**（PRD 1.5） | 自动模式核心召回 ≥98%、锁定后 100%；截断/登录墙/SPA 空壳缺失警告覆盖率 100%；非预期重复块 = 0；导出文件回读一致 100%、ZIP 图片存在 100%、单 HTML `images/` 死链 = 0；P0 用例通过率 100%；合法输入主路径成功率 ≥99%；非点选 `仅看转换范围` 左栏与转换源 100% 同源 | `core/engine.ts` 同源 `convertedSourceHtml` 单一来源；`core/pipeline` Step 8 差集归因与多条件截断警告；导出器存活终检与硬断言；测试资产与指标计算器（在测试代码中按规范化文本块与人工标注核心元素集合计算召回率与重复块计数，不进入生产包或作为独立测试辅助模块 `tests/` 工具） | 步骤 8 按固定基准样本（≥12 合成 + ≥10 真实公开网页，人工预标注核心清单）运行自动化测试统计：召回率用标注元素文本/选择器命中比例计算、重复块按去空白段落/代码块/连续图片序列比对（排除原文本身重复）、导出文件落盘后用独立进程/解析器从磁盘字节回读核对；P0 全部 71 个编号场景逐条执行 | 样本标注集尚未建立（按 PRD H-18 与 `project-progress.md` 计划在步骤 4 拆解、步骤 8 前固化为测试资产）；算法承接已明确 |

> **评审整改验证补充（M1-3-r2）**：针对本轮评审修复的 B1（空基准防 localhost）、B2（主标题唯一恢复）、B3（Tab 激活快照）、B4（根节点自身豁免防内层广告）、I1（预览去 `href` 防自导航）、I2（复杂表格 HTML 回退）、I3（`StyleProbe` 注入防 jsdom 零矩形误判）已编写 11 项针对性回归用例并全部实跑通过，同时在真实 Chrome 隔离上下文中验证预览去 `href` 后键盘激活零自导航（证据与脚本见 `M1-3-r2` 记录与工作区 `docs/test/evidence/M1/M1-3-r2/verification/`）。

### 10.2 NFR 与关键约束承接矩阵

| 需求/约束编号或聚合模块 | 目标或验收口径 | 架构承接（模块/契约/数据/基础设施） | 验证方式 | 状态/缺口 |
|-------------------------|----------------|-------------------------------------|----------|-----------|
| **NFR 3.1 性能**（转换速度、防抖、后端解析/抓取/图片、≥5 并发、内存与首屏） | ≤2MB/≤5 万节点 HTML：Turndown 本身 P95 ≤1.5s，流水线+Turndown 端到端 P95 ≤2.5s，防抖 ≤300ms 输入不卡；≤10MB `.html` 后端解析 P95 ≤2s（本机回环）、URL 正常站点端到端 P95 ≤3s（硬超时 15s）、20 张常规图片正常网络下目标 ≤10s（进度反馈）；≥5 个并发抓取/解析正常完成且最新输入不被旧响应覆盖；后端空闲内存 ≤150MB；前端首屏 gzip ≤800KB（编辑器与大依赖懒加载） | 计算样式批量先读后写 + 分片处理让出主线程（`await` 宏任务/微任务调度让出输入响应）；`sessionController` 防抖 300ms 与 `requestSeq`/`documentId` 竞态丢弃；后端纯异步 ASGI（DNS `run_in_executor`、并发 `asyncio` 流式下载，信号量上限保护）天然支持 ≥5 并发；FastAPI 轻量基础包；前端 CodeMirror 动态 `import()` 懒加载与 Radix 按需引入、`fflate` 轻量打包 | 步骤 3 已实测：2 万元素 `getComputedStyle` 约 30ms、首屏静态闭包 248.5 KB gzip（含懒加载全加载也仅 420.5 KB）、后端真实监听 PID 空闲内存 WorkingSet 47.4 MB；步骤 8 用 Performance API（`performance.now()` 埋点在测试构建或 console 采集）测 50 次转换 P95（Turndown 与全链路分别计时）与 ≥5 并发 Pytest/压测脚本验证 | 核心指标已有隔离实测基础支撑；正式应用全链路 P95 与 5 万节点大 DOM 压力值须在 5C/5D/8 用真实应用实测 |
| **NFR 3.1 容量硬边界** | 上传 ≤20MB；ZIP ≤50MB 且 ≤2000 项；URL HTML ≤10MB；图片 ≤200 张/单张 ≤10MB/累计 ≤100MB/单张超时 ≤15s/并发默认 5（≤6）；单张 Base64 内嵌 ≤5MB（本地下载单 HTML 内嵌上限步骤 3 明确）；前端 HTML >5MB 给性能提示不阻断 | 前后端双重强制常量（`api-contract.md` 第 4 节单一常量口径）；流式读取计数（上传写临时盘、抓取/下载 256KB 分块累计、ZIP 流式解压计数不信 `file_size`）；前端 >5MB `LARGE_HTML_PERFORMANCE` 警告；单 HTML 内嵌单张 ≤5MB、**本地下载模式单 HTML 总内嵌字节上限定为 ≤50MB** | Pytest 边界值测试（恰好上限通过、超 1 字节/1 项拒绝、伪造 `ZipInfo.file_size` 与真实大流中止）；Vitest 前端 201 张截取提示与 >5MB 警告测试；单 HTML 51MB 累计内嵌回退测试 | 架构已承接无缺口（单 HTML 本地下载内嵌总上限 50MB 本次明确） |
| **NFR 3.2 SSRF 防护** | http/https 白名单、禁 userinfo 凭证混淆；每次 TCP 连接前解析全部 IP 并校验、固定已验证 IP 连接保留 Host/SNI；`trust_env=False`；手动 ≤5 跳重定向逐跳校验且内网开关全链一致；图片与 Base64 内嵌代取完全复用同一实现 | `services/pinned_http.py` 唯一出站 HTTP 客户端工厂（封装 `PinnedIpNetworkBackend` 固定 IP + 异常包装、`trust_env=False`、`follow_redirects=False` 手动循环逐跳 `validate_http_url`+DNS+`is_ip_allowed`、独立 `AsyncClient` 每次关闭防池串线）+ `domain/ip_policy.py` 显式 CIDR fail-closed（链路本地/未指定/组播恒拒、IPv4-mapped 解包）；缓存复用前也走同一策略检查 | 51 项 spike 已通过（含零 TCP 到达、自签 CA SNI/Host 保留测试）；5D Pytest 扩展为正式测试覆盖 PRD 3.2 列出的环回 IPv4/IPv6、私网、十进制/十六进制 IP、DNS 多结果含私网、重定向到内网、非 HTTP 协议（页面 URL 与图片 URL 两类入参全覆盖），并测 `HTTP_PROXY` 环境蜜罐不被使用 | 架构已承接无缺口；注意 httpx/httpcore 升级重评门禁（见第 17 节风险） |
| **NFR 3.2 XSS 与内容注入防护** | 左栏网页预览与右栏渲染预览在禁脚本沙箱或严格 DOMPurify 环境渲染，禁未消毒 HTML 进主 DOM；**任何状态严禁 `allow-scripts` 与 `allow-same-origin` 并存**；非点选默认可 `sandbox=""`，点选用 `allow-same-origin`（无 `allow-scripts`）+ CSP `script-src 'none'`；链接协议白名单；单 HTML 无 `<script>`/`on*`；响应 `nosniff`、CORS 无宽松 `*` | 左栏沙箱矩阵 + `key` 销毁重建 + `buildPreviewSrcdoc`（DOM API 在 `<head>` 首位插 CSP meta、剥离原 CSP meta/脚本/`on*` 属性）；右栏 `renderMarkdownToSafeHtml`（DOMPurify `html` profile + input hook + `markdown-it`）仅把消毒后 HTML 交 React 渲染；Step 7 链接协议白名单剥标签；单 HTML 模板白名单组装 + 输出前 DOM 断言；FastAPI 安全头中间件（`nosniff` 等）与精确 CORS（仅 `http://127.0.0.1:5180`，`allow_credentials=False`） | 沙箱属性组合 Vitest 全排列断言；步骤 5C/6/8 真实 Chrome XSS payload 测试（P0-6 用例 4、P0-10 用例 7）检查无弹窗、无全局污染变量、无恶意网络回调；单 HTML 独立解析检查 | 非点选完整原网页带标记时的 `allow-same-origin`（无脚本）细化待用户确认（「请用户判断」第 3 项）；其余已承接 |
| **NFR 3.2 解压与资源安全** | Zip Slip（`..`、盘符/绝对路径、UNC）、符号链接条目拒绝；压缩炸弹流式计数与硬上限；临时目录随机、权限受限、请求结束非必要清理或 TTL 到期清理 | `domain/archive_rules.py`（`\`→`/` 规范化、拒 `..` 段/前导 `/`/`^[A-Za-z]:`/`//` UNC、`stat.S_ISLNK(info.external_attr >> 16)`、`flag_bits & 0x1`、流式字节计数）；`TempStore` 随机 32 hex 子目录、磁盘文件名系统生成纯 ASCII、Windows 用户临时目录 ACL、失败批次 `finally` 清理 | 51 项 spike 已通过；5D Pytest 专项覆盖符号链接条目（构造 Unix mode 符号链接位 `ZipInfo`）与 UNC/盘符路径条目、清理后目录不存在断言 | 架构已承接无缺口 |
| **NFR 3.2 图片落盘与内容安全** | 文件名与扩展名完全由魔数生成、不用远端 URL 文件名；非真实图片字节拒写；SVG 清洗或拒绝；受控资源接口只认登记随机 ID 禁止路径参数 | `domain/image_guard.py`（魔数识别 + `is_html_like` 拒绝 + SVG `defusedxml` + 标签/属性白名单重序列化）；`TempStore.save_bytes` 只接受服务内部生成的 ASCII 文件名且写 `<name>.part` 后原子改名；API-5 `resourceId` 正则 + 内存登记表查询 + `Path.resolve().is_relative_to(root)` 双重检查 + 安全 MIME 白名单（非白名单 `application/octet-stream`）+ `nosniff` | 5D Pytest 覆盖伪图片 HTML 拒绝、路径参数注入（`../../etc/passwd`、URL 编码路径、注册表外随机 ID）全拒、SVG 各攻击向量；检查临时目录无 `.part` 残留 | 架构已承接无缺口 |
| **NFR 3.2 隐私与数据保留 / 鉴权说明** | 不向第三方（除用户指定目标站与引用图片站）发送用户网页内容或文件；无数据库；日志不记正文与 URL 完整 query（只记 scheme+host+path 摘要或哈希、状态码、字节数、耗时与错误码）；`localStorage` 不存 HTML/Markdown；无登录；默认绑定 `127.0.0.1`，`0.0.0.0` 时文档提示风险 | 后端无外部 SDK 遥测（`fastapi` 带入的 `opentelemetry-api` 不配置任何 exporter/processor，运行时零外发）；`core/logging.py` 自定义 formatter 只接收结构化白名单参数并调用 `redact_url`（解析后仅保留 `scheme://hostname:port/path`，**path 中若含疑似 token 长随机段做哈希或截断，query 与 fragment 一律丢弃**）；`RotatingFileHandler`（≤10MB × 3）；`prefs.ts` 白名单显式构造对象；`Settings.host` 默认 `127.0.0.1`，非回环绑定启动打印安全警告 | 单测捕获 logging handler 输出断言不含测试 token query 字符串与 HTML 片段；`localStorage` 内容扫描断言；启动默认监听地址用 `Get-NetTCPConnection` 核实为 `127.0.0.1`；绑定 `0.0.0.0` 告警日志测试（测试动态端口不触碰固定端口） | 架构已承接无缺口 |
| **NFR 3.3 浏览器兼容、屏幕适配与可访问性** | Chrome/Edge 最新两稳定版，Firefox 最新两稳定版兼容；≥1280px 双栏（1920×1080、1440×900、1280×800 核心验收），<1024px 提供左右快速切换或上下布局；按钮有文本或 `aria-label`，键盘可完成 URL 回车解析、Tab 焦点切换、复制与导出，分段选中态除颜色外有字重/底色/边框区分，对比度 WCAG AA ≥4.5:1 | 技术栈选型现代标准 ES2022 构建目标（Vite `build.target` 设为 `'es2022'` 或默认现代浏览器基线覆盖最新两版 Chrome/Edge/Firefox）；Tailwind 响应式断点 `lg`（≥1024px）/`xl`（≥1280px）实现宽屏双栏与窄屏左右切换/上下布局（窄屏顶部显示 `左栏`/`右栏` 切换控件）；Radix Primitives 原生支持键盘导航/焦点环/aria 属性，自定义分段控件配 `font-semibold` + 背景色 + 边框三重选中态；固定浅色设计 token 色值对比度在 5A 设计检查中用对比度公式核验（正文 `#111827`/`#374151` 对 `#FFFFFF`/`#F6F7F9` 对比度 >10:1，主按钮白字 `#4F46E5` 对比度约 6.3:1 满足 4.5:1）；目录直写功能检测 `showDirectoryPicker` 降级（Firefox 无此 API 隐藏入口提示 ZIP，符合 PRD P0-7） | 步骤 5A 视觉与可访问性设计检查；步骤 5C/5B 组件 axe 或手动对比度核算（不额外引入依赖，用 W3C 相对亮度公式写 10 行测试函数校验 token 对比度）；Chrome DevTools MCP 在 1920×1080、1440×900、1280×800 与 900×800 视口截图核验布局，键盘 E2E 流程验证；Firefox 本机若已安装可做兼容抽查（未安装则如实记 Firefox 未实机验证，不冒充通过） | 架构已承接；Firefox 实机可用性取决于本机是否安装，验收时如实记录实际验证浏览器与版本 |
| **NFR 3.4 可观测性与可维护性** | 健康检查能力供前端探测；结构化运行日志（时间、请求 ID、操作类型、耗时、状态、输入大小、错误类别），不含正文与敏感 query；契约统一在 `api-contract.md`；术语字段全链路一致；核心转换纯 TS 与 UI 解耦可 Vitest，后端服务层与路由层解耦可 pytest | API-1 `/api/v1/health`；`core/logging.py` JSON 格式化器输出固定字段 `{timestamp, level, requestId, operation, durationMs, status, bytesIn, bytesOut, errorCode, target}`（`target` 经 `redact_url` 去 query）；`schemas/` 与 `core/turndown`/`pipeline` 纯模块边界 + 第 15 节自动依赖方向检查；`dev-info.md` 与 `api-contract.md` 单源引用 | Pytest caplog 断言字段齐全且无 query/body；Vitest 核心模块不依赖 React DOM 渲染即可直接 import 测试（`core-probe` 已实证纯 TS 核心可独立测试） | 架构已承接无缺口 |
| **关键架构约束**（项目规则第 3、4 节） | Turndown 前端执行（禁 Python Markdown 转换库）；运行时资源本地托管禁外部 CDN；不引数据库/ORM/Playwright；勾选框豁免、`<base>` 先注入、公式/媒体先抢救、折叠先恢复、样式留到 Step 7；锁定在 `workDoc` 按 `uid`；渲染/单 HTML 先剥 Frontmatter；固定端口 5180/18080 禁递增禁 kill 非目标 | 架构模块与依赖矩阵 + ESLint `no-restricted-imports` 限制核心目录禁 import React/`jsdom`/后端模块、依赖扫描确认无 Python Markdown 库与外部 CDN URL；`vite.config.ts` `strictPort: true` 与 `host: '127.0.0.1'`、`SpaStaticFiles` `/api` JSON 404、Uvicorn 固定 `--port 18080`；Ruff/依赖审查确认无 ORM/Playwright | 构建产物扫描外部 `http` 脚本/样式链接（只允许页面内容里的图片/链接字符串，静态资源引用全部 `/assets/...` 本地路径）；真实 Chrome 网络面板断言首屏无 CDN 请求；质量门控脚本检查依赖清单白名单 | 架构已承接无缺口 |

## 11. 安全与权限设计评审（按 `18-security-rules.md`「数据用途与信任边界」）

### 11.1 设计评审结论与适用性说明

按 `18-security-rules.md` 第 62–65 行：**步骤 3 执行设计评审**，按「数据用途与信任边界」核对保护对象、风险、控制措施与可验证验收场景，将尚无法执行的验证项关联到后续实现/测试阶段并注明预期结果，无阻断设计的问题即可结束设计评审返回主阶段，不要求尚未实现的功能现在提供运行动态证据。

**本设计评审结论**：在当前“本地个人使用、默认绑定 `127.0.0.1`、无鉴权、显式单次 `allowPrivate` 开关”的既定边界内，出站抓取、内容预览与渲染、文件解压、图片落盘、临时资源读取、隐私与日志六类数据流的保护对象与控制措施已闭合，**无阻断性的设计缺陷**。存在两个需用户知情/确认的口径（非阻断，已列入验收「请用户判断」）：沙箱标记场景的 `allow-same-origin`（无脚本）细化；以及用户主动改绑 `0.0.0.0` 时无鉴权暴露面的固有外部风险。

### 11.2 数据用途与信任边界逐项分析

| 数据流/边界 | 保护对象与允许用途 | 允许的接收方 | 可能的误用/攻击路径 | 已设计的控制措施 | 后续实现期动态验证场景与预期结果（归属阶段） |
|-------------|--------------------|--------------|---------------------|------------------|----------------------------------------------|
| **用户输入 URL → 后端出站抓取** | 保护本机服务（如 `127.0.0.1` 上其他应用管理端口）、内网未公开系统、云元数据 `169.254.169.254`、主机网络带宽与句柄 | 仅用户输入的目标 URL 服务器及其合法重定向目标（公网全局单播 IP；用户单次显式 `allowPrivate=true` 时额外含环回/私网/CGNAT） | ① `file://`/`javascript:`/`gopher:` 协议攻击；② `http://trusted@127.0.0.1` userinfo 混淆或十进制 `2130706433`/十六进制 `0x7f000001`/短写 `127.1`/前导零八进制 `0177.0.0.1` 绕过；③ DNS 返回多条 A 记录其中混入内网 IP 或 DNS rebinding 第一次解析公网、连接时解析内网；④ 302 重定向跳转到内网；⑤ IPv6 `::1`、`::ffff:127.0.0.1`、`fe80::1` 绕过；⑥ 利用环境 `HTTP_PROXY` 绕过或代理泄漏；⑦ 无限重定向或慢速滴漏响应/超大响应耗尽资源 | `validate_http_url`（只允许 http/https、**拒含 userinfo**、URL 解析异常捕获映射 `INVALID_URL`）→ 解析全部 IP 逐一 `is_ip_allowed`（先解包 `ipv4_mapped`，显式 CIDR 集合处理环回/私网/CGNAT，链路本地/未指定/组播恒拒，其余须 `ip.is_global`；只从验证通过的 IP 集合中连接）→ `PinnedIpNetworkBackend.connect_tcp` 固定已验证 IP 连接（保留 SNI/Host）→ 独立 `AsyncClient`（`trust_env=False`）每次用完关闭 → 手动 `follow_redirects=False` ≤5 跳逐跳重跑完整预检与连接校验 → 总 deadline 15s + 流式字节 ≤10MB 硬中止 | **5D Pytest 安全测试（全部动态执行）**：对上述①–⑦每类构造本机临时 HTTP 监听器与 DNS/resolver 测试替身，断言：内网/保留地址请求返回 `SSRF_BLOCKED` 或 `REDIRECT_SSRF_BLOCKED` 且**临时目标服务器连接计数为 0**；IPv4/IPv6/十进制/十六进制/DNS 多结果混合私网（多 A 记录只连合法 IP，若策略要求遇违规 IP 拒绝策略固定写清并测一致行为——本设计采用“只从通过策略的 IP 集合尝试连接，全部违规才拒”并写明测试预期）/`file:` 在页面与图片两入口均拦截；`HTTP_PROXY` 指向蜜罐端口时蜜罐收到 0 连接 |
| **图片批量下载与 Base64 内嵌代取** | 同上 SSRF 防护目标 + 防止后端磁盘被写穿、被写入可执行文件或恶意脚本 SVG、防止带宽/磁盘放大攻击 | 用户当前页面引用或输入的图片服务器（内网图片需单次开关）；内嵌 `data:` 或已登记 `resource` 零外网 | 提交内网 URL 列表探测内网端口（响应时间/错误码差异侧信道）；单批上万 URL 或超大图耗尽内存与磁盘；远端返回 200 的 HTML 钓鱼页被写成 `.html` 或可执行文件；SVG 内嵌 `<script>`/`onload`/外部实体 `<!ENTITY>` 读取本机文件（XXE）；带 `../` 或引号的远端文件名拼路径；内网图片借 `Referer` 重试绕过校验 | 单批 1–200 硬上限（空/超 200 整体拒绝）、`data:` 字符串 ≤14MB 且解码 ≤10MB、单张流式 ≤10MB/单批累计 ≤100MB、并发默认 5（≤6）、单张总 deadline 15s、批次 120s；每张图片及每一跳重定向复用同一 `pinned_http.safe_get_stream`（SSRF 零豁免共用）；防盗链首次无 `Referer`、仅上游 403 且 `baseUrl` 合法 http(s) 才重试 1 次且共享单张总超时与 SSRF 校验；全程不带 Cookie；文件名服务端按魔数生成纯 ASCII `img-NNN-哈希.ext`；HTML 假图魔数不匹配直接失败删 `.part`；SVG fail-closed 拒 DTD/实体/脚本/事件/外链 `href` 并白名单重序列化；缓存复用前先按当次 `allowPrivate` 重查 SSRF | **5D Pytest 安全测试**：断言 200 HTML 响应后临时目录**没有任何对应文件生成**；上传 `<!DOCTYPE svg [<!ENTITY xxe SYSTEM "file:///...">]>` 等 XXE/SVG 全部 `SVG_UNSAFE` 失败且文件系统未被读取；连续请求 250 个 URL 整批 `BATCH_ITEMS_EXCEEDED`；并发请求内网图片验证 `allowPrivate` 不跨请求泄漏（并发两个请求一个 true 一个 false 时 false 请求仍被拦截，因独立 client 与按次参数传递）；抓包/日志确认未外发 Cookie 与 Referer（首请求 Referer 为空） |
| **不可信网页 HTML → 左栏预览与离屏计算样式 iframe** | 保护主页面 JS 上下文、会话内存中的其他文档/手改文本、`localStorage` 偏好与同源 API 调用能力（防止借 XSS 在 `18080` 调 `/fetch` 打内网，即“浏览器内 SSRF”） | 左栏预览文档仅渲染于浏览器沙箱 `<iframe>` 内，不允许读取父页面或调用父页面脚本；网络请求仅限页面自身引用的图片/CSS 资源（禁脚本、禁表单、禁弹窗、禁顶层跳转） | 网页内 `<script>`、`on*` 事件属性、嵌套 `srcdoc`、危险 `<meta http-equiv>`、`javascript:` 链接、`javascript` 伪协议 CSS、点击 `<a>` 导致 iframe 或主窗口导航、表单提交外传数据、若错误开启 `allow-scripts + allow-same-origin` 导致沙箱逃逸（iframe 去掉自己 sandbox 重载） | 任何状态 `sandbox` 永不包含 `allow-scripts`（源码+单测红线）；非点选纯查看 `sandbox=""`（opaque origin）；点选/标记场景 `sandbox="allow-same-origin"`（无脚本）由 React `key` 销毁重建；`buildPreviewSrcdoc` 用 DOM 解析移除全部原 `meta[http-equiv]`、`<script>` 和 `on*`/`srcdoc` 属性，在 `<head>` 首位用 DOM API 插入 CSP `<meta>` `script-src 'none'; object-src 'none'`；沙箱无 `allow-forms`/`allow-top-navigation`/`allow-popups`/`allow-modals`（不开启弹窗 `alert`）；父页面在捕获阶段拦截 `<a>` 默认跳转；主页面 HTTP 头 `Referrer-Policy: no-referrer` 降低子资源请求 Referer 信息外泄；API 不设置 `Access-Control-Allow-Origin: *` 且拒绝未知跨域 Origin，配合主页面禁脚本使外站无法跨源读本机 API 响应 | **5C/6/8 真实 Chrome 动态安全测试**：构造包含 `<script>parent.__pwned=1</script>`、`<img src=x onerror="parent.__pwned=2">`、`body onload=...`、`srcdoc` iframe、`<meta http-equiv="refresh" content="0;url=http://127.0.0.1:...">`（`<meta>` 在 Step 2 清洗会删，预览清洗已删全部 `meta[http-equiv]` 故 meta refresh 也不存在——额外防护点！）、`<a href="javascript:...">`、含 `allow-scripts` 检测的自移除 iframe 代码的恶意样本；断言 `window.__pwned` 在父窗口与 iframe 内均为 `undefined`、iframe 沙箱属性始终不含 `allow-scripts`、无 alert 弹窗、无跳转到攻击目标、主文档 URL 不变 |
| **Markdown 渲染预览与导出单 HTML** | 防止用户粘贴或网页转换产生的 Markdown 中夹带 HTML `<script>`/`<img onerror>`/危险 iframe 在右栏预览或同事双击打开单 HTML 时执行 | 右栏渲染预览容器与导出到用户电脑的 `.html` 文件 | 用户手输或原文保留 `<script>`、`<svg onload>`、`<math>` mXSS 变异、`<form>`/`<button formaction>` 钓鱼、`<input type="image">` 外发请求、Frontmatter `title` 字段含 HTML 标签未转义 | `markdown-it` 后强制 DOMPurify（`USE_PROFILES: {html: true}` 防 SVG/MathML mXSS 面，禁 `style/form/button/input(非checkbox)/object/embed/iframe` 等）+ 自写 hook 强制 input 仅 disabled checkbox + URL 协议白名单；导出 HTML `<title>` 经 DOM 元素 `.textContent` 或字符实体转义写入（模板组装时 `<title>` 内容先用 `escapeHtml` 替换 `&<>"'` 再拼，绝不直接插 raw `title`）；单 HTML 输出前再次 `DOMParser` 扫描断言零 `<script>`、零 `on*` 属性、零 `srcdoc` | **5C 单测 + 步骤 8 干净环境回读**：导出单 HTML 后用无脚本浏览器或解析器打开检查源码无 `<script>`/`on*=`；用真实 Chrome 打开导出的 `.html` 文件（`file://`）执行 `evaluate_script` 断言不存在恶意注入全局变量且页面样式完整 |
| **上传 ZIP / MHTML 文件 → 后端解包与临时磁盘** | 保护服务器/本机文件系统不被覆写或逃逸读取（如覆盖 `~/.bashrc`、Windows 启动项），防止解压炸弹耗尽磁盘内存，防止 MHTML 畸形解析崩溃 | 后端仅写入 `W2M_TEMP_DIR` 下本批次随机 `resourceSetId` 子目录 | Zip Slip（`../../`、`..\\`、绝对路径 `/etc/...`、盘符 `C:\...`、UNC `\\server\share`、混合 `./a/../../b`）、ZIP 符号链接条目指向外部目录后后续条目写入该链接下、Zip 加密 bomb、伪造 `file_size` 头部绕过大小检查、条目数百万个耗尽 inode、MHTML 超深递归 MIME 嵌套栈溢出或海量部件内存耗尽、上传超大文件（伪造 Content-Length）撑爆内存/磁盘 | 上传流式写临时文件字节计数 >20MB 即中止删除（不信 Content-Length）；ZIP 每条规范化后拒绝 `..` 段、前导 `/`、盘符、UNC 与反斜杠逃逸、拒 `S_ISLNK` 条目（且**解压实现不创建任何目录符号链接**，所有目标子目录都由 `Path.mkdir` 新建实体目录）、拒加密条目、限制 ≤2000 条目与真实流式解压字节 ≤50MB（256KB 分块写并计数，超限抛错）；任何一条失败删除整个本次 `resourceSetId` 目录并撤销已登记项；不信任 `UploadFile.content_type` 或客户端声明类型，用扩展名+ZIP 中央目录/文件头/MIME 结构交叉判断；MHTML 部件数 ≤5000、嵌套深度 ≤10、仅解析邮件 MIME 结构不解压任意压缩算法附件 | **5D Pytest 安全测试**：测试用例包含 `../../evil.html`、`a/../../evil.html`、`\..\evil.html`、`C:\evil`、UNC 路径、Unix 符号链接属性位条目（链接指向 `tmp_path` 外部目录，验证外部目录里没有任何文件被写入）、超 50MB 真实压缩流中止（断言磁盘已写文件 <60MB 且失败后被清理为空）、伪造 `file_size`、空 ZIP、纯 PDF 字节改名 `.zip`；全部断言目标目录外零新文件且返回对应统一错误码无堆栈 |
| **临时资源读取 API（API-5）** | 保护本机磁盘任意文件不被通过路径遍历读出，防止临时资源永久残留，防止浏览器把非图片资源当 HTML/脚本执行 | 本机前端预览、打包导出、存活终检读取 | 传 `../../config` 或编码 `%2e%2e%2f` 路径参数、猜测他人资源 ID（本工具单机但仍做高熵随机）、资源过期后继续读、请求 `.html`/`.js` 资源时浏览器按 `text/html` 内联渲染执行其中脚本 | `resourceId` 仅匹配 `^[0-9a-f]{32}$`（128 位熵不可枚举）；只查内存 `TempResourceRecord` 字典（键不存在即 404，不拼用户输入）；`absPath` 为服务端内部值且每次读前校验 `resolve()` 后仍在 `tempRoot.resolve()` 下且非符号链接逃逸；TTL 单调时钟 30 分钟三重清理；响应 `Content-Type` 用服务端安全 MIME 白名单（非图片/CSS/字体一律 `application/octet-stream`）+ `X-Content-Type-Options: nosniff` + `Content-Disposition: inline; filename="<纯ASCII>"` + `Cache-Control: no-store` | **5D Pytest 测试**：对 `/api/v1/resources/..%2f..%2fpyproject.toml`、非 hex/大小写混合 ID、随机未登记 32 hex 全部返回 400 `INVALID_RESOURCE_ID` 或 404 JSON（不回文件内容）；过期测试返回 404 `RESOURCE_EXPIRED`；登记一个内容为 `<script>` 的未知类型字节时验证返回 `application/octet-stream` 且带 `nosniff` |

### 11.3 角色/调用方访问矩阵（鉴权与权限口径）

由于系统无登录体系，权限边界由“网络监听位置”和“单次请求显式参数”共同决定。设计评审按 `18-security-rules.md` 建立如下角色矩阵供 5D/8 动态验证对照：

| 角色/调用场景 | 可访问接口 | `allowPrivate=false`（默认）预期 | `allowPrivate=true`（请求显式传）预期 | 备注与控制 |
|---------------|------------|-----------------------------------|---------------------------------------|------------|
| 本机浏览器操作者（后端绑定 `127.0.0.1`） | 全部 5 个 `/api/v1` 接口 | 只能抓取/下载公网全局单播目标；环回/私网/CGNAT 拒绝，链路本地/未指定/组播恒拒 | 放行环回（`127.0.0.0/8`、`::1/128`）、私网与 CGNAT；链路本地 `169.254.169.254`/`fe80::` 与未指定/组播仍拒；`file://` 等非 HTTP 协议仍拒 | 每次请求独立生效，后端不记忆开关、不写 `localStorage` |
| 网页恶意脚本（在用户浏览器打开的其他互联网网页中）尝试调用本机 `http://127.0.0.1:18080`（跨站请求伪造 CSRF 面） | 浏览器对简单跨源 `GET`（如 `<img src="http://127.0.0.1:18080/api/v1/health">`）可发出但**读不到响应**（CORS 不返回 `Access-Control-Allow-Origin: *`）；带 JSON `Content-Type: application/json` 的 `POST` 会先发 **CORS 预检 OPTIONS**，因 Origin 不在白名单（仅允许 `http://127.0.0.1:5180`）浏览器拦截预检，**实际 POST 请求不会到达路由执行业务** | 跨源 JSON POST 在预检阶段被浏览器拦截，恶意网站无法通过 `fetch` 调用抓取接口探测内网或借本机下载文件 | 即使恶意网站尝试伪造 `allowPrivate: true` JSON POST 同样被 CORS 预检拦截 | **关键设计保障**：`allowPrivate` 放在 `application/json` 请求体中（而非 URL query 的简单 GET 参数），使外站网页无法通过简单请求（如表单或 `<img>`）绕过预检触发内网抓取！`text/plain` 简单请求虽然能发出 POST 但 FastAPI 模型解析要求 JSON Content-Type/体（`text/plain` body 解析失败返回 422），不会执行抓取——5D 增加一条 CSRF 模拟测试：以 `Origin: http://evil.example` 与 `Content-Type: text/plain` 或跨源预检模拟调用 `/api/v1/fetch`，断言被 CORS/422 拒绝且不发起出站 TCP |
| 局域网其他机器用户（仅当用户主动把 `W2M_HOST` 改成 `0.0.0.0`） | 从网络层可直接访问全部接口（无登录） | 默认 SSRF 规则限制公网目标 | 若该局域网用户自己传 `allowPrivate: true`，后端会按参数放行其请求中的内网地址（因后端无法分辨是本机用户还是局域网用户传的布尔值） | 这是无鉴权 + 绑定 `0.0.0.0` 的**固有风险**：因此默认强制 `127.0.0.1`，改 `0.0.0.0` 时启动日志红色警告、运行文档显著提示仅可信内网/防火墙限制访问，且部署文档建议局域网共用时由前置网关鉴权（非 P0 范围） |

## 12. 非功能实现与性能预算分解（对应 `2-tech-arch-rules.md`「非功能设计」）

### 12.1 前端转换性能预算分解（目标：≤2MB / ≤50,000 节点 HTML 全链路 P95 ≤2.5s，Turndown 本身 P95 ≤1.5s）

步骤 3 实测基线：2 万个元素在真实 Chrome 中批量 `getComputedStyle` 仅约 **30ms**；2 组以上核心规则 Vitest 17 个用例测试执行本身约 **265ms**（含完整 fixture 断言）。据此分解 2.5s 预算（以下 2.5s 分配为**设计预算目标**，最终应用全链路 P95 待 5C/8 实测验证）：

| 阶段 | P95 设计预算（50,000 节点 / 2MB HTML 上限内） | 架构实现手段（确保不超支） |
|------|----------------------------------------------|----------------------------|
| Step 0 解析、`<base>`、`uid` 分配与 srcdoc 序列化 + iframe `load` | ≤ 350 ms | 原生浏览器 HTML 解析器（C++ 实现极快）；`uid` 用 `querySelectorAll('*')` 单次遍历；srcdoc 只挂载一次（样式表 `<link>` 外链若网络慢是预算风险——**离屏计算样式 iframe 中若 `<link rel="stylesheet">` 外链阻塞 `load` 事件会拖慢首转**，解决：`domHost.mount` 不等所有外链样式网络超时，监听 `DOMContentLoaded`/`load` 竞速且加 **600ms 软等待上限**——外链 CSS 正常 100–300ms 内加载完成，超 600ms 未返回的慢样式按“外部 CSS 网络不可达”降级原则退化为已加载内联 `<style>` + 内联样式判定，绝不因外链 CSS 慢把转换卡 15 秒！加总超时 2s 硬保护） |
| Step 1–2 源抢救与基础清洗（含注释/属性清理） | ≤ 200 ms | 批量收集待删节点数组后再循环 `.remove()`（不在 TreeWalker 遍历中直接改结构）；属性遍历用 `Array.from(el.attributes)` 快照删除 `on*` |
| Step 3 代码规范化、折叠展开与恢复（含可见签名预检） | ≤ 200 ms | 预计算可见容器规范化签名用 `Map` 查找（O(1)）而非候选两两 `includes` 扫描；代码块只处理命中代码特征容器 |
| Step 3–5 计算样式快照（先读后写） | ≤ 150 ms（2 万节点实测 30ms，5 万节点留足 5 倍余量） | 单阶段集中读取 `getComputedStyle`（只读需要的 6 个属性：`display`、`visibility`、`contentVisibility`、`opacity`、`position`、`top/bottom/left/height/width` 由 `getBoundingClientRect` 一次返回）存入普通对象快照；**不在读取循环里写任何 DOM 属性/样式**，读取完毕后再统一执行删除 |
| Step 4 Readability（`smart` 模式）+ 标题恢复 | ≤ 500 ms（预绝对化开销 ~10ms） | Readability 官方优化算法；若 `contentMode` 不是 `smart` 则本项 0ms 落入后续预算；预绝对化仅扫 `a[href]`/`img[src]` 一次 |
| Step 5 去噪/隐藏副本/Tab/排除（Step 6）+ Step 7 净化序列化 | ≤ 250 ms | 所有删除走顶层 `removeWithRecord` 一次性操作；选择器匹配用单次 `querySelectorAll` 而非逐元素 `matches` 循环；最终只序列化一次 `scopeRoot` 子树 |
| `convertedSourceDoc` 解析 + Turndown 转换 | ≤ 550 ms（P95 目标 <1.5s 的硬指标下预留充足余量） | Turndown 接收 HTML 字符串内部一次 `DOMParser` 解析即可（引擎不必重复 parse 两遍——`convertedSourceHtml` 传字符串给 `turndownService.turndown(html)`，统计用一次解析；避免重复解析多份大 DOM）；自研表格规则只做线性字符串替换，不用昂贵递归正则（管道转义正则 `/(\\*)\\\|/g` 无线性回溯风险） |
| 出处拼装、图片 token 同步与三段漏斗统计渲染 | ≤ 100 ms | 图片 token 扫描 O(N) 单次扫描；Markdown 段统计与预览渲染共用一次 `markdown-it` 解析结果 |
| **合计设计预算** | **≤ 2,400 ms**（留 100ms 裕度达成 2.5s 目标；非锁定 `smart` 默认路径；锁定模式跳过 Readability 更快） | 若 5C/8 实测某一步骤超支，先在 `pipeline` 各阶段间插入 `await yieldToMain()`（`setTimeout(0)` 或 `scheduler.yield?.()`，每处理 2000–5000 个节点分片让出一次）保证输入不卡死，再针对热点纯函数优化；**不把 DOM 计算放 Web Worker**（DOM 不能跨线程克隆，jsdom 进包违反体积与无重型依赖约束），Worker 化仅在确有独立纯字符串大任务且实测需要时单独评估 |

- **DOM 输入超限保护**：HTML >5MB 时前端生成 `LARGE_HTML_PERFORMANCE` 警告（“当前网页文件较大（X.X MB），转换可能需要数秒，建议优先使用智能正文或点选正文”），不阻断执行；DOM 节点数过大（>100,000）时 UI 转换期间保持加载提示与取消按钮可用（通过分片 `yield` 响应取消标志）。
- **参数防抖与响应中断**：防抖固定 300ms；若上一次本地重算仍在运行而用户又改了参数，设置“代次序号 `computeSeq`”，分片 `yield` 点检查 `computeSeq` 若过期立即提前终止旧流水线（不等跑完浪费 CPU）并开始最新一次计算。

### 12.2 后端性能与资源预算

- **URL 抓取**：本机处理开销（预检/解析/编码嗅探）预算 <150ms，网络正常响应端到端 P95 ≤3s 目标主要由目标站响应决定；编码严格解码使用 Python C 实现的 `bytes.decode()`（10MB UTF-8 解码约 20–50ms）；MHTML/ZIP 解析在 `async def` 服务中对 CPU 密集解析通过 `await asyncio.to_thread(...)` 放到线程执行（避免大 ZIP 解压或正则扫描阻塞事件循环导致并发 ≥5 个请求互相卡住——这直接保障 NFR“≥5 个并发请求正常完成”！`zipfile`/`email` 模块内部基于文件/内存对象单实例使用无跨线程共享，每次请求独立对象放工作线程安全；FastAPI 默认线程池大小默认 40 线程，满足 5 并发绰绰有余）。**注意**：`zipfile` 工作线程内部对 `TempStore` 内存字典操作不能直接跨线程 await——解包线程只返回解析后的结构化结果（或写入线程内独立的纯文件临时目录），回到事件循环主线程后再通过 `await store.save_bytes(...)` 登记资源，保证 `TempStore` 内部无跨线程并发问题！
- **图片下载**：单批内 `asyncio.Semaphore(5)`（硬编码上限不超过 6，配置校验）并发下载，20 张 × 平均 200ms（正常图床）在并发 5 下约 4 波 × 0.2–0.5s ≈ **0.8–2.5s**（目标 ≤10s 在正常网络下余量充足）；所有网络 IO 异步非阻塞。
- **内存占用**：后端无大全局缓存，图片只在单张处理时驻留内存（单张上限 10MB × 并发 5 = 最坏 50MB 瞬时内存 + ZIP 解析单条目内存上限 50MB 分批处理），加上基础进程 47.4 MB 常驻基线，空闲内存 ≤150 MB 有充分保证；大文件流式分块避免全量字节在多处复制（`bytes` 拼接在限额内可接受，10MB HTML 约 20MB 峰值内存）。
- **首屏资源预算**：CodeMirror 6 五个子包只在挂载源码编辑器时 `import()` 懒加载（若首屏默认左栏预览 + 右栏 Markdown 源码，右栏编辑器 chunk 会异步加载 172 KB gzip，首屏静态闭包 248.5 KB + 编辑器 172 KB 也仅 **420.5 KB**，不到 800 KB 预算的一半）；代码语法高亮不引入 Prism/Shiki 全语言大包（避免几百 KB 高亮库），右栏渲染预览中的代码块采用纯 CSS 深/浅底排版（PRD 3.1 要求“代码编辑器与大依赖按需懒加载”，PRD P0-6 渲染预览支持“代码高亮”——可提供轻量 CSS 类着色或在 CodeMirror chunk 懒加载时提供基础着色？PRD P0-6 说“支持 GFM 表格、代码高亮、任务列表复选框只读展示”：预览代码块“代码高亮”指渲染样式美化/高对比配色，PRD 6.2 说“代码块渲染预览用深色或浅灰底高对比配色”，因此无需重型 Prism/Shiki，用清晰浅色/深色代码块样式与等宽字体即可满足排版预览，保持包体积极小；若 5A 确认需要 token 级颜色高亮再单独评估轻量方案并过依赖门控，当前不预装 highlight.js/Prism 以防膨胀首屏）。字体使用系统字体栈（`Inter, "PingFang SC", "Microsoft YaHei", system-ui, sans-serif` 与等宽 `"JetBrains Mono", Consolas, monospace`——未下载字体文件时不触发外部请求，直接回退系统字体，符合 PRD 6.2“本地托管或系统回退”）。图标 `lucide-react` 按需命名导入 tree-shake。

### 12.3 可靠性、可观测性与降级运行

- **前端网络失败降级**：所有 API 请求捕获网络错误（浏览器 `fetch` reject `TypeError`）与超时 `AbortError` 区分：用户主动取消不报错只提示“已取消”；非主动超时/断网触发一次 `checkHealth()` 确认后端状态。后端不可达时 `backendOnline=false`：URL/文件上传按钮给出提示（允许点击但立即提示后端离线或暂时禁用并说明），顶部红徽标 + 非遮挡横幅（含“重新检测”按钮）；粘贴 HTML 与内置示例与已加载文档的调参/去噪/点选/复制/导出（在线 URL 图片模式）全部继续可用。
- **后端日志设计**：`logging` 标准库 `RotatingFileHandler(maxBytes=10*1024*1024, backupCount=3, encoding="utf-8")` 输出 JSON 行（每行一个 JSON 对象），日志文件位置在 `W2M_TEMP_DIR` 根目录下的 `logs/web2md.log`（属于受控临时目录树，不写工作区污染仓库；注意 `startup_sweep` 清理临时批次子目录时**跳过 `logs` 目录**，只清理 `res-*`/`img-*`/`batch-*` 前缀的资源批次子目录，避免误删正在写入的日志文件！）；同时输出到控制台方便 `uv run` 终端查看。字段：`timestamp`（ISO 8601 带本地偏移）、`level`、`requestId`、`operation`（`fetch`/`parse_file`/`download_images`/`read_resource`/`health`）、`method`/`pathTemplate`（路由模板如 `/api/v1/resources/{resource_id}`，**不用含具体参数的原生 path 打 URL**）、`durationMs`、`status`、`bytesIn`、`bytesOut`、`errorCode`（无错为 null）、`targetSummary`（`redact_url` 结果：只保留 `scheme://host[:port]/path` 且 path 超过 120 字符截断，绝不包含 `?query` 与 `#fragment`）。请求体 HTML、Base64、MHTML 内容绝不作为日志参数传递。

## 13. 测试策略与基准样本计划（对应 `2-tech-arch-rules.md`「测试与运行」）

### 13.1 分层测试策略与工具矩阵

| 测试层级 | 覆盖范围 | 工具与运行方式（全部使用已选依赖，不新增未门控测试框架） | 通过判据 | 归属阶段 |
|----------|----------|----------------------------------------------------------|----------|----------|
| 前端纯函数单元与属性测试 | `core/pipeline`（DOM 清洗顺序、`uid` 映射、折叠恢复去重、排除规则、绝对化、Token 规则）、`core/turndown`（自定义规则与 GFM 优先级）、`core/metadata`、`core/images`（token 词法状态机）、`core/export`（文件名/ZIP 组装/内嵌上限）、`core/render`（消毒/Frontmatter）、`state/sessionReducer` 与 `prefs` | Vitest `5.1.2` + `jsdom`（`environment: 'jsdom'` 仅测试环境；纯逻辑可用 `node`），`sessionController` 测试注入 fake `api` 与 fake timers（`vi.useFakeTimers()` 精确验证 300ms 防抖与超时） | 全部 exit 0；核心规则覆盖率目标行 ≥90%（用 Vitest 覆盖率可选开启或按用例清单核对，不为凑覆盖率写无断言测试） | 5C（前置核心用例在步骤 4 任务中规划） |
| 流水线几何与计算样式快照测试 | Step 3③ 折叠恢复可见判定、Step 5② ≤2px 追踪块与隐藏判定、Step 5③ fixed/sticky 几何阈值 | Vitest + `createSnapshotMapStyleProbe(预置 ElementStyleSnapshot Map)` 注入明确矩形/样式快照（不依赖 jsdom 默认布局） | 注入不同几何/样式快照断言预期保留或删除（如 `1400×300` 大横幅保留、`100×60` 贴边含链接挂件删除） | 5C |
| 前端沙箱/安全不变量测试 | `resolvePreviewSandbox` 全布尔组合、`buildPreviewSrcdoc` DOM 序列化（CSP meta 在 `<head>` 首位、无 `<script>`）、沙箱切换 `key` 变化、快照取消回滚 | Vitest + React 组件渲染测试（不额外引入 `@testing-library/react` 也可：用 `react-dom/client` `createRoot` 在 jsdom 容器中挂载 `<WorkbenchPage>` 后 `act`（`react` 自带 `act`）触发事件并检查 DOM——减少 2 个额外依赖；若 5C 确需 `@testing-library/react` 须按依赖门控单独评估后加入） | 断言 `sandbox` 属性永不含 `allow-scripts`、任何组合不同时含 `allow-same-origin` | 5C |
| 后端领域规则单元测试 | `ip_policy`、`url_guard`、`charset_sniff`、`archive_rules`、`mhtml_parser`、`image_guard` | Pytest `9.2.0`（纯同步/纯函数测试，无网络无磁盘副作用，fixture `tmp_path`） | 参数化边界全覆盖，exit 0 | 5D |
| 后端安全与契约集成测试（ASGI） | 5 个 API 的全部成功路径、参数错误、整体/单项业务错误、SSRF 全向量、重定向逐跳、缓存 SSRF 隔离、ZIP/MHTML 炸弹与路径攻击、SVG/假图、TTL/重启清理、CSRF/Origin 与 CORS 白名单、`SpaStaticFiles` 路由边界 | Pytest + `pytest-asyncio`（`strict` 模式，异步 fixture 用 `@pytest_asyncio.fixture`）+ `httpx.AsyncClient(transport=httpx.ASGITransport(app=app), base_url="http://test")`；需真实 TCP 的重定向/零连接到达测试用 fixture 在 `127.0.0.1` 动态空闲端口启动真实 `uvicorn.Server`（`asyncio` task 运行，teardown `server.should_exit = True` 并 `await` 任务完成） | exit 0，0 已知错误，`-W error::DeprecationWarning` 下零弃用警告；`ruff check .`、`mypy app` 均 exit 0 | 5D |
| 前后端契约与整合测试（真实 HTTP 联调） | 真实浏览器/客户端调真实 FastAPI 进程：API camelCase JSON 键名核对（`fetch` 响应里确实是 `baseUrl`、`finalUrl`、`sourceType`，不是 `base_url`）、错误体 `{error:...}`、multipart `forcedCharset`、API-5 资源读取头与字节 | 启动真实后端（测试专用受控实例，按规则记录 PID 与端口）+ 前端 `client.ts` 请求测试或 Node `fetch` 契约脚本；开发联调在 `5180` 代理与 `18080` 直连各验证一次 | 请求/响应字段名与 [api-contract.md](api-contract.md) 100% 一致；契约不匹配时测试立即失败 | 6（整合）、7（联调） |
| 真实浏览器端到端（E2E）与视觉/性能/安全验收 | 全部 UI 交互、真实 CSS 计算样式（`display:none` 类隐藏、fixed 悬浮、响应式隐藏副本）、离屏 `srcdoc` 沙箱隔离、三色覆盖标记位置与颜色、点选交互、CodeMirror 懒加载编辑、下载文件触发与落盘回读、URL 真抓（本地可控测试站）与文件上传 | Chrome DevTools MCP（`mcp_Chrome_DevTools_MCP_*`：导航 `http://127.0.0.1:5180` 或 `18080`、点击/输入/拖拽模拟或 DOM 事件注入、执行 `evaluate_script` 读取断言、抓取网络请求列表确认无 CDN 与并发控制、读取 console 错误、截图存档到 `docs/test/evidence/M1/`（测试阶段建立））；需要重复可跑的复杂 E2E 可编写通过 Chrome DevTools Protocol 驱动的脚本（使用本机 Chrome `--remote-debugging-port` 启动独立测试实例，不引入 Playwright 依赖——用 Node 内置 `WebSocket`（Node 24 原生支持全局 `WebSocket`）直连 CDP WebSocket 发 `Page.navigate`/`Runtime.evaluate`/`Input.dispatchMouseEvent` 命令即可实现**零新依赖的可重复真实 Chrome E2E 自动化脚本**！脚本放 `tests/e2e/`） | 冻结 PRD 全部 **71 个**编号 Given/When/Then 场景逐条有用例映射与执行记录，通过率 **100%**；浏览器 console 无未捕获异常；性能/内存实测达标 | 7（主链路）、8（整版测试，按 `15-testing-rules.md` 先建 `test-plan.md` 与 `test-cases.md` 再执行） |
| 非功能与专项安全测试 | 50,000 节点/2MB 性能 P95、≥5 并发、后端空闲/峰值内存、首屏 gzip；CSRF 简单请求绕过、SSRF 变异与 DNS rebinding、XSS 变异 payload、解压炸弹与符号链接 | 上述 CDP 脚本测量 `performance.now()` 分布计算 P50/P95；Python 并发 `asyncio.gather` 脚本测 5–10 并发请求；专项安全用例集 | 达到 PRD 3.1/3.2 全部阈值；发现不可接受漏洞必须修复后重测，禁止带高风险漏洞验收 | 8 |

> **使用 Node 24 原生 WebSocket + CDP 写 E2E 自动化脚本的好处**：既满足 PRD 和用户确认的“P0 不引入 Playwright/Chromium 无头浏览器依赖”（测试脚本不作为运行时依赖，且只用本机已有 Chrome 通过 CDP 驱动、零 npm 下载 Chromium 几百 MB），又能实现可重复、可自动断言、可在干净环境跑的端到端验收，不需要只靠人工点击。启动测试 Chrome 时使用独立 `--user-data-dir=<临时目录>` 与 `--remote-debugging-port=<受控空闲端口>`，测试完关闭该测试 Chrome 实例并清理临时目录（不干扰用户日常 Chrome 窗口，若 Chrome DevTools MCP 已连接可用 Chrome 也可直接用 MCP 验证）。这点在步骤 8 测试计划中详细落地。

> **jsdom 几何测试红线（I3 整改）**：jsdom 没有真实排版引擎，`getBoundingClientRect()` 默认对所有元素返回 `{width:0, height:0}`（已实测宽 `1400` 高 `300` 的 fixed 大横幅在 jsdom 中被误算为 `0×0` 触发小挂件删除规则，注入真实尺寸快照后判定正确）。因此：① 业务流水线代码中**禁止直接调用 `getBoundingClientRect()`/`getComputedStyle`**，统一通过 `deps.styleProbe` 快照读取；② Vitest 中测试几何阈值一律用快照表注入具体数值；③ 类样式隐藏、外链 `<link>` CSS、真实 fixed 尺寸判定用例（P0-5 用例 1、5、12、14、15）必须在**真实 Chrome**离屏 iframe 中执行，不得用 jsdom 默认行为充当通过证据。

### 13.2 “独立解析器在干净环境回读”验收方法（PRD 1.5 导出回读指标）

为严格满足 PRD 1.5“**将导出的 `.md`（含离线 ZIP 解压后的 `.md`）与单 `.html` 用独立 Markdown/HTML 解析器在干净环境回读（不借用应用内存状态）**”：
1. 测试脚本将应用通过真实浏览器下载动作产生的**磁盘文件**复制/定位到独立临时测试目录（不读取应用 `ConversionResult` 内存变量），用 Python 标准库 `zipfile` 独立解压 ZIP 到干净目录（断言无路径穿越，核对 `<标题>.md` 与 `images/` 真实文件树）。
2. 在**独立 Node 子进程**（与前端应用进程完全分离，工作目录为干净临时目录，仅加载项目锁定的 `markdown-it` 包（`M1-3-r2` 为 `15.2.0`；`M1-3-r3` 已生效更新为 `15.2.1`，测试时从 `web/node_modules` 解析当前锁定版本）而不 import 应用任何源码）运行回读脚本：读取磁盘 `.md` 字节 → 断言无 BOM（`EF BB BF`）、无 `\r`（全 LF）→ 解析 Frontmatter（若存在）剥离后对正文交独立的 `markdown-it({ html: true, linkify: true })` 解析为 token/HTML 流（测试脚本自己的简洁渲染配置，不调用应用 `renderMarkdownToSafeHtml`）→ 提取标题列表（`#`–`######` 层级与文本）、代码块内容列表、表格行列矩阵与全部图片引用目标，输出结构化 JSON 供 Python 测试比对。
3. 对导出的单 `.html`：用 **Python 标准库 `html.parser.HTMLParser`**（与前端 JS DOM 完全无关的独立解析器）在干净 Python 进程解析磁盘 `.html` 字节，统计 `<h1>`–`<h6>`（确认无 `<h2>title:` 与元数据泄漏）、`<table>` 行列、`<pre>` 代码块文本、`<img src>` 列表，并断言 `<script>` 数为 0、所有标签属性无 `on*`、所有 `img src` 中 `images/` 开头数量为 **0**。
4. 图片比对：ZIP 内 `.md` 引用的每个 `images/<file>` 必须在解压目录中存在对应文件、字节数 >0 且与打包时声明的字节/魔数一致；发生已提示在线回退的图片按导出后完成提示声明的回退数量与引用 URL 核对（`originalUrl` 精确匹配）。
5. 这套“磁盘文件 → 独立 Node `markdown-it`（不 import 应用代码）/ Python `html.parser` + `zipfile`”流程完全独立、可重复、零新增 Python 依赖，能暴露 Frontmatter 泄漏、转义残留、死链、手改丢失等真实缺陷。

### 13.3 基准样本集计划（≥12 合成样本 + ≥10 真实公开网页）

**建立时间**：按 PRD H-18 与 `project-progress.md`，在步骤 4 任务拆解中为“测试资产与标注”预留明确任务项，最迟在步骤 5C/5D 实现相关规则时同步构造合成 fixture，并在**步骤 8 完整测试执行前**完成全部人工标注与冻结。

**A. 不少于 12 个固定本地合成测试样本**（覆盖 PRD 1.5 全部 12 类场景，每个样本预标注“用户应保留的核心内容清单” JSON：预期保留的段落特征文本、标题列表、代码块特征、表格行列特征、正文配图 URL/文件名）：

| 样本编号（规划） | 场景类型（对应 PRD 1.5） | 关键构造特征 | 重点验证规则 |
|------------------|--------------------------|--------------|--------------|
| `syn-01-blog` | 普通博客文章 | `<article>` 多段正文 + 首图 + 代码 + 2 列表格，外围导航/推荐阅读 | `smart` 正文完整、侧栏不进 MD、无重复 |
| `syn-02-multitab-code` | 代码文档多 Tab | 3 个 `role="tab"` + 3 个 `tabpanel`（2 个 `display:none`），`keepAllTabs` 开关两路 | 默认只留激活面板无标签残留；全保留时各带 `<h3>` 标签标题且不重复 |
| `syn-03-fold-more` | 含折叠“展开全文”隐藏后半篇 | 首段可见 + `display:none` 内含 ≥2 个 ≥100 字真实长段落 + 隐藏短广告 `.ad-slot` | Step 3 先恢复、Step 5② 后删隐藏，后半篇完整而隐藏广告被删 |
| `syn-04-responsive-dup` | 响应式桌面/移动双份 DOM | `<div class="desktop">` 可见正文与 `<div class="mobile" style="display:none">` 内容完全相同（含多段 ≥100 字触发折叠候选的场景） | 三档模式均正文只出现 1 次（验证折叠恢复签名预检不放进移动副本） |
| `syn-05-code-copy-layer` | 代码展示层 + 隐藏复制层 | 高亮 `<pre>` 可见 + 隐藏 `<textarea>`/隐藏 `<pre>` 复制源 + 复制按钮 + `.gutter` 行号 | 代码只输出 1 次、无行号、语言标签正确、checkbox 不受影响 |
| `syn-06-image-tutorial` | 纯截图多图少字教程 | 20 张正文截图 + 每张 3 字图注（总字数 <80 字、无代码表格） | `smart` 不因字数 <80 判失败，20 图完整保留 |
| `syn-07-math-katex` | KaTeX/MathJax 公式页 | KaTeX `annotation` + `.katex-html` 视觉层 + 无 `annotation` 回退 `.katex-mathml` 样本 + MathJax `mode=display` script | `$...$`/`$$...$$` 无叠字、关闭开关时降级纯文本 |
| `syn-08-gfm-tasks` | GFM 任务列表页 | `<input type="checkbox" checked disabled>` 混合普通 `<input type="text">` | 任务勾选状态全保留匹配 `/^-\s+\[[ xX]\]/m`、搜索框删除 |
| `syn-09-multicol-docs` | 多栏 API 文档带附录 | 左 `nav` 目录、中多节正文 + 尾部附录表格、右 `aside` 大纲 | `smart` 与 `denoised-full` 对照（切全文去噪找回附录且仍去左右栏） |
| `syn-10-media-iframe-mix` | B 站/广告 iframe 混合页 | B 站白名单 iframe + `<video>` + 2 个非白名单大 iframe | B 站与视频白名单占位链接绝对化、非白名单移除并提示 2 个框架 |
| `syn-11-login-wall` | 登录墙密码页 | 可见 `input[type=password]` + 80 字提示正文 | 100% 触发登录墙警告且带 `改用网页文件导入` 按钮（点击切文件页） |
| `syn-12-pagination-trunc` | 分页“下一页”截断页 | 800 字正文末尾紧邻“第 1 / 共 5 页”与 `<a href="?page=2">下一页</a>`；另附正常 180 字短文对照 | 触发分页警告不误报正常短文；另加 ≥98% 召回/0 重复综合噪音基线样本（可扩展 `syn-13-denoise-golden`） |

**B. 不少于 10 个真实公开网页交叉复核集**：
- 选取范围：用户场景典型且公开无需登录可静态访问的网页类型——技术博客长文（如知名开发者博客公开文章）、开源项目官方文档页面（含代码块与表格的文档站）、含代码与多栏结构的 API 文档页、中文技术专栏公开文章（可测试 GBK/UTF-8 与懒加载图片）、含图片教程的公开文章等，共 ≥10 个不同站点域名（避免 10 个样本全来自同一模板网站导致规则过拟合）。
- 合规与可重复策略：测试优先使用固定合成/自包含等价归档样本保证 CI 离线可重复；真实网页部分记录：完整 URL、采集时间（UTC+8）、HTML SHA256、HTTP 状态、人工标注的核心段落/标题/代码/表格/图清单（标注文件入库，**第三方版权全文 HTML 快照不入库分发**，若需本地缓存归档用于离线复现，放本机未跟踪缓存目录并在文档注明来源 URL 与哈希；公网交叉复核脚本运行时抓取在线 URL 并按哈希或标注特征核对，网络不可达或页面已变动时如实记录为“外部页面已变化/不可达未计入通过率”，不篡改数据凑 98%）。
- 指标统计公式（PRD 1.5 精确落地）：召回率 = 输出 Markdown（或转换源 DOM 文本与图片）中命中的“应保留核心元素标注项数” ÷ 该样本“应保留核心元素标注总项数”（静态本身未抓全的样本单独进“缺失警告命中”统计，不混充自动转换召回率）；非预期重复块计数 = 对输出按规范化文本块（去空白后的段落块、代码块、连续图片序列）分组，凡原文只出现 1 次而输出出现 ≥2 次的块计数之和（人工排除标注中原网页本身就重复出现的文本）。

### 13.4 冻结 PRD 71 个 Given/When/Then 场景覆盖与勘误处理

- PRD v0.7 全部编号场景精确合计 **71 个**：`P0-1` 6 + `P0-2` 6 + `P0-3` 2 + `P0-4` 6 + `P0-5` 16 + `P0-6` 7 + `P0-7` 10 + `P0-8` 3 + `P0-9` 8 + `P0-10` 7 = **71**。步骤 8 测试计划与 `test-cases.md` 将逐条建立 `TC-P0-1-01` … `TC-P0-10-07`（编号按 Skill `00-global-rules.md` 测试用例格式 `TC-<模块>-XXX` 采用模块英文名如 `TC-fetch-001` 系列或 PRD 功能编号映射表，确保与 71 个场景一一对应可双向追溯）。
- 当前步骤 3 已验证其中大量底层机制（spike 51 项、Vitest 17 项、真实 Chrome 沙箱测试），但**明确不把这些底层 spike 冒充为 71 个业务验收场景已全部通过**；它们在步骤 5C/5D/6/7/8 对实际应用重新执行并留证。
- **用例 7（P0-5）预期笔误处理**：`P0-5` 用例 7 中 `finalUrl` 为 `https://target-site.com/post/`、`<a href="./doc">`，PRD 期望写 `https://target-site.com/doc`。按标准 WHATWG `new URL("./doc", "https://target-site.com/post/")` 结果严格为 `https://target-site.com/post/doc`。架构规定：**代码严格使用标准 `new URL(raw, baseUrl)`**（符合 Step 7“URL 兜底绝对化”与 PRD 第 11.2 建议）；测试基准对该 fixture 的链接预期按标准语义取 `https://target-site.com/post/doc`（不改冻结 PRD 文件与哈希、不触发步骤 1-2 回退）；同时测试可断言“绝不含 `localhost`/`127.0.0.1:5180`”这一核心安全意图不变。此项作为「请用户判断」第 2 项请用户在验收步骤 3 时确认（若用户选择改 PRD 原文，则另按 `26-incremental-iteration.md` 登记 CHG 走变更流程，不在本阶段擅改）。
- **用例 1（P0-5）`raw-full` 预期断言口径（消除主句与括号例外张力，I5 整改）**：冻结 PRD 用例 1 主句写“导航/侧栏/页脚/悬浮广告/弹窗均不进入 Markdown”，括号内补充“`原始全文` 允许保留未被特征去噪清除的普通静态链接文本”。若按主句对三档一刀切写断言，`raw-full` 保留可见侧栏链接的行为会误判失败。测试基准统一采用以下分模式断言口径（**不改冻结 PRD 文件与哈希**）：① `smart` 与 `denoised-full`：断言导航、左右侧栏、页脚、悬浮广告与弹窗均不进入 Markdown；② `raw-full`：断言隐藏重复副本、非豁免隐藏块、`position:fixed` 悬浮广告与 `role=dialog` 弹窗均不进入 Markdown，但**允许**未被特征去噪移除的可见普通静态链接文本（如侧栏链接文字）存在。此口径列入 `M1-3-r2` 验收摘要「请用户判断」请用户确认。

## 14. 部署、运行与回滚约束（对应 `2-tech-arch-rules.md`「测试与运行」）

### 14.1 运行与交付形态

- **不使用 Docker / Kubernetes / 外部反向代理服务作为必需项**；交付形态为本地/内网源码运行：
  - 开发调试：后端 `uvicorn`（`127.0.0.1:18080`）+ 前端 `vite`（`127.0.0.1:5180`，代理 `/api` 到 `18080`）。
  - 日常使用/运行交付：先 `pnpm --dir web build` 生成 `web/dist`，再启动后端（`127.0.0.1:18080`）单端口托管前端与 API，用户浏览器打开 `http://127.0.0.1:18080`（Chrome/Edge 最新两个稳定版为主目标）。
- **配置外部化**：运行参数（监听地址/端口、临时目录、TTL、日志级别、可选受信代理 URL）经 `W2M_*` 环境变量或本地未跟踪 `.env.dev`（`uvicorn --env-file .env.dev` 或系统环境注入）覆盖；代码内默认安全配置无需任何环境变量即可启动（零配置开箱即用）。
- **目录与权限要求**：`W2M_TEMP_DIR` 默认系统临时目录下 `web2md`（Windows 当前用户临时目录天然具备用户级 ACL 隔离）；部署者自定义目录时须确保运行用户对其有读写与删除权限；后端不在仓库工作目录写用户上传或转换缓存文件。
- **步骤 9 处理原则（按 Skill 规则预说明，不在本阶段预签豁免）**：本工具为带完整 UI 与后端的系统，“仅本地交付”**不构成步骤 8 的不适用理由**（步骤 8 必须对整版功能、安全与性能执行测试）。步骤 9（部署上线）在 M1 中主要是本地运行交付说明与运行验证，届时按 `22-stage-gates.md` 第三节核对是否存在部署/发布动作：若无外部发布则按规则登记步骤 9 不适用或本地运行交付核对依据、替代验证证据并记录用户确认（以当时用户确认/授权为准）；部署/运行说明文档（`docs/deploy/` 或映射文档）须写明 `W2M_HOST=0.0.0.0` 暴露风险、代理模式边界与启动/停止/端口冲突排查命令。

### 14.2 回滚约束

- **源码与文档基线回滚**：步骤 3 交付物以 `project-progress.md` 中 `M1-3-r2` 记录的文件 SHA256 与验收快照目录（`$env:TEMP\w2m-acceptance-snapshots\M1-3-r2\`，含 `manifest.json`）为可回取依据（后续阶段进入 Git 提交后同时可凭 commit 回取，当前遵守不擅自 `git commit` 约束）。
- **依赖版本回滚**：按 [tech-stack-selection.md 第 9 节](research/tech-stack-selection.md) 执行——清单与锁文件**成对恢复**，前端 `pnpm install --frozen-lockfile`、后端 `uv sync --frozen`，禁止只退清单不退锁文件；回滚后重跑 `tsc`/Vitest/ESLint 与 `ruff`/`mypy`/`pytest`。若 `httpx`/`httpcore` 版本回退或升级，额外重跑固定 IP/SNI/keep-alive 隔离回归测试。
- **代码行为降级开关**：转换端保留每条正确性规则独立开关（`keepMathLatex`、`smartCodeBlock`、`tableSafety`、`stripZeroWidth`）与“恢复默认安全预设”按钮，局部规则在特殊网页异常时用户可单点关闭降级，无需回滚版本；`metadataStyle` 可随时切 `none` 去掉出处头。

## 15. 项目级统一约定（对应「架构输出前自检」）

### 15.1 命名、字段与接口约定

- **语言与文件命名**：TypeScript 代码文件用 `camelCase.ts(x)` 或 `kebab-case.ts(x)` 统一选一种——本基线规定：**React 组件文件用 `PascalCase.tsx`**（如 `WorkbenchPage.tsx`），纯 TS 模块与工具文件用 `camelCase.ts`（如 `sessionController.ts`、`imageGuard.ts`），常量目录/测试文件与被测文件同名加 `.test.ts`（`pipeline.test.ts`）；Python 包与模块全部 `snake_case.py`（如 `file_parse_service.py`），类名 `PascalCase`，函数/变量 `snake_case`。
- **业务标识与字段名全链路一致**：`SourceDocument`、`ConversionSettings`、`ConversionResult`、`ImageAsset`、`ExportArtifact`、`removedRegions`、`includeSelector`、`includeTargetUid`、`pickedExcludeStack`、`customCssSelectors`、`metadataStyle`、`keepAllTabs` 严格沿用 `project-rules.md` 与 PRD 标识；手动修改标记全链路唯一名 **`isDirty`**；三档模式值固定 `smart`/`denoised-full`/`raw-full`；图片模式值固定 `online`/`local`；API JSON 键名一律 `camelCase`（后端 `ContractModel` 自动映射），Python 函数内部参数/属性用 `snake_case`（在路由入口通过 DTO 接收后传 DTO 或显式参数进 service，不在 service 里混用字符串字典驼峰/蛇形两套键——**service 内部统一传递 Pydantic DTO 或强类型 dataclass/TypedDict**，杜绝 `req["allowPrivate"]` 与 `req.allow_private` 混用）。
- **错误与异常约定**：后端领域层抛 `DomainError(code: str, http_status: int, message: str, details: dict | None = None)` 领域异常（`domain/errors.py` 定义，纯 Python 不依赖 FastAPI），路由层全局异常处理器统一捕获转为 `JSONResponse(status_code=..., content={"error": {"code": ..., "message": ..., "details": details or {}, "requestId": ...}})`；前端 `api/client.ts` 把所有非 2xx 统一转为 `ApiError` 实例（含 `code`/`details`/`requestId`），UI 根据 `ApiError.code` 查映射表展示友好提示与操作按钮，禁止在组件里裸 `alert(err)` 或展示堆栈。

### 15.2 质量工具与静态门禁基线（已实测配置）

- **后端**（配置写入 5D 的 `server/pyproject.toml`，已在隔离环境用对应版本实测通过）：
  - `ruff 0.17.8`：`target-version = "py313"`，`lint.select = ["E", "F", "I", "UP", "B", "ASYNC", "S"]`（含安全 Bandit 规则 `S`）；`lint.flake8-bugbear.extend-immutable-calls` 列出 `fastapi.Depends`、`fastapi.File`、`fastapi.Form`、`fastapi.Query`、`fastapi.Path`、`fastapi.Header`、`fastapi.Cookie`、`fastapi.Body`、`fastapi.Security`（精确放行 FastAPI 标准依赖声明默认值，不全局关 `B008`）；`lint.per-file-ignores` 设 `"tests/**" = ["S101"]` 并从包工作目录 `server/` 运行 `uv run ruff check .`。
  - `mypy 2.5.0`：`python_version = "3.13"`、`strict = true`；所有 `server/app` 函数（含 FastAPI 路由与异常处理器）必须写全参数与返回值类型注解，`mypy app` 必须 exit 0。对 `transport._pool` 私有属性赋值在 `pinned_http.py` 局部加 `# type: ignore[attr-defined]` 并附注释说明原因与回归测试约束（禁止在业务代码到处滥用 `type: ignore`）。
  - `pytest` + `pytest-asyncio`：`asyncio_mode = "strict"`、`asyncio_default_fixture_loop_scope = "function"`；异步 fixture 一律使用 `@pytest_asyncio.fixture`（`strict` 模式硬性要求），测试命令 `uv run pytest` 在 CI/验收核查可加 `-W error::DeprecationWarning` 确保零弃用告警。
- **前端**（配置写入 5C 的 `tsconfig.json`、`eslint.config.mjs`）：
  - `typescript@5.9.3`：`strict: true`、`esModuleInterop: true`、`skipLibCheck: true`（只豁免第三方 `.d.ts` 内部交叉冲突，自身代码严格检查）、`noUnusedLocals: true`、`noUnusedParameters: true`、`noFallthroughCasesInSwitch: true`、`moduleResolution: "bundler"`、`jsx: "react-jsx"`；`turndown-plugin-gfm` 自写声明文件 `web/src/types/turndown-plugin-gfm.d.ts` 必须被 `tsconfig.include` 覆盖；**不装 `@types/dompurify`**（避免自带类型与旧 `@types` 冲突）。
  - ESLint `10.17.0` flat config：`js.configs.recommended` + `tseslint.configs.recommended`（或 `recommendedTypeChecked` 若性能可接受——本地项目规模小，可用 `recommended` 保证快速，严格类型由 `tsc --noEmit` 保证）+ `eslint` 内置 `no-restricted-imports` 规则强制模块边界：
    - `web/src/core/**` 禁止 import `react`、`react-dom`、`@/components/*`（相对路径 `../../components` 与 `../components` 形式）、`jsdom`（生产核心代码零 jsdom）；
    - `web/src/components/**` 禁止 import `../../core/pipeline/*` 内部私有文件（只允许从 `core` 公开入口 `core/engine`、`core/render`、`core/images` 导入声明的公开函数），并禁止直接使用 `dangerouslySetInnerHTML`（可用 ESLint 自定义 `no-restricted-syntax` 禁止 JSX `dangerouslySetInnerHTML` 属性，唯一例外在 `core` 无 JSX 或经过 `renderMarkdownToSafeHtml` 消毒的组件内显式白名单注释——**更严格的设计**：主页面内尽量不用 `dangerouslySetInnerHTML` 渲染右栏预览，而是同样把右栏消毒后的 HTML 放进**右栏独立沙箱 `<iframe sandbox="">` 的 `srcdoc`** 渲染！**架构优化决定**：右栏“渲染预览”也使用一个不可写脚本的沙箱 iframe `sandbox=""`（无 `allow-scripts`、无 `allow-same-origin`）承载消毒后 HTML + 内联排版 CSS `srcdoc`！这样右栏预览与左栏预览一样处于完全隔离的浏览器沙箱中，连 `dangerouslySetInnerHTML` 都不用在主页面 DOM 用——**主页面 React 代码全局零 `dangerouslySetInnerHTML`**，ESLint `no-restricted-syntax` 可以一刀切全局禁用该属性，安全边界再升一级！漏斗统计仍由 `renderMarkdownToSafeHtml` 返回的 HTML 字符串交给 `DOMParser` 在内存解析统计，无需挂载主 DOM。导出单 HTML 复用同一 HTML 字符串 + 同一 CSS 字符串，预览与导出样式 100% 一致！）。这个改进同时解决了主 CSP/样式隔离与 XSS 深度防御问题，且完全满足 PRD“右栏渲染预览必须经消毒或沙箱隔离，不执行注入脚本”。
    - 测试文件（`*.test.ts(x)`）允许 import `jsdom` 类型测试辅助与 `vitest`。
  - 格式化工具 Prettier：**不预装**（减少依赖面，代码风格由 ESLint `indent`/`quotes` 基础规则或团队编辑器默认 + 人工 review 保持，用户/团队需要时另行门控添加）。

### 15.3 配置加载、日志、测试目录与模块文件职责

- **配置加载**：后端 `Settings`（`pydantic-settings`）启动时实例化一次并通过 FastAPI `Depends(get_settings)` 注入路由/服务（测试用 `app.dependency_overrides[get_settings] = ...` 注入测试临时目录与 fake 配置，**不改生产全局单例**）；前端环境变量仅读取 `import.meta.env.VITE_API_BASE_URL`（默认 `""`）。
- **文件职责与模块组合**：遵循 `4-implementation-rules.md` 按业务能力组织：每个文件聚焦一个明确职责（纯规则/适配/视图分离）；单文件接近难以维护的复杂度（经验参考约 300–500 行含大量独立规则时）拆分为同目录子模块（如 `pipeline/step4Scope.ts`、`step5Denoise.ts` 各自独立），由目录 `index.ts` 或 `core/engine.ts` 统一组合对外暴露少量公开入口；不建空泛 `utils.ts` 杂物抽屉，不在 UI 组件中堆积算法。后端 `router.py` 每个路由函数控制在 10–30 行（参数 → 调 service → 返回），测试断言 service 不 import FastAPI `Request`/`Response`（通过参数与 DTO 交互，确保服务可脱离 HTTP 单测）。
- **测试与临时产物目录**：前端测试随源码就近 `*.test.ts(x)` 与跨模块测试 `web/tests/`；后端测试 `server/tests/`；跨端 E2E 脚本与共享基准标注放 `tests/e2e/` 与 `tests/fixtures/benchmark/`；所有可再生产物（测试报告、覆盖率、截图临时文件、`.part` 残留测试文件）统一写各包 `.artifacts/`（`.gitignore` 已忽略 `**/.artifacts/`）；长期需追溯的测试证据在步骤 8 归档到 `docs/test/evidence/M1/`。
- **Git 与私密区纪律**：不擅自 `git init`/`git commit`（工作区已有 Trae `.git`，未经用户明确要求不执行提交）；`docs/secrets/` 整目录忽略（已通过官方脚本验证），不往其中写项目交付必需文件；`.env.example` 可入库（无真实凭证），`.env`、`.env.dev`、`.env.prd`、`.env.local` 均已被 `.gitignore` 忽略；任何日志、截图、测试断言不得打印真实 token/凭证。

## 16. 扩展点与演进路径（PRD 第 10 节）

> 以下均为 P1 或后续方向性预期，**不属于 M1 已确认范围，本轮不预建代码、不预建队列 UI/任务表/插件系统**。进入任何一项都须按 `26-incremental-iteration.md` 登记 CHG 并经用户确认后评估受影响阶段。

| 演进方向（PRD 第 10 节） | 当前架构已具备的承接点（零成本扩展基础） | 届时需要的改动面与门控触发条件 |
|--------------------------|------------------------------------------|--------------------------------|
| **P1：无头浏览器渲染抓取开关（SPA 重度用户）** | 后端 `fetch_service` 与接口契约只负责产出统一的 `SourceDocument`（HTML + `baseUrl`），前端流水线只认 `SourceDocument.html` 不感知 HTML 来自 httpx 还是无头浏览器；后端服务层已有 `fetch_webpage` 用例边界，可新增并列的 `render_fetch_service` | 触发：用户反馈 SPA 抓取空/另存成本高。改动：引入 Playwright 等重型依赖（须过依赖门控与 CHG，改变 PRD“静态抓取为主、无无头浏览器”范围边界，需回到步骤 1-2/3 按 CHG 重验受影响验收），与前端契约向后兼容（`sourceType` 或输入方式新增枚举值需同步数据字典） |
| **P1：批量文件/多 URL 队列转换与打包导出** | 前端 `sessionReducer` 与 `core/engine.ts` 是纯函数式转换用例（输入 `SourceDocument` + `ConversionSettings` → 输出 `ConversionResult`），天然可对数组 `map`/并发池调用；后端接口本身无会话全局状态，天然支持并发批请求 | 触发：用户批量归档需求。改动：前端新增队列列表状态与批量调度器（每文档独立 `documentId` 与 `imageAssets`），导出器扩展多文档 ZIP 目录结构；因新增 UI 页面区块与交互状态，按轻量/标准 5A/5B 设计与验收规则执行（不预建任务表） |
| **P1：自定义图片目录名/文件名模板、图片压缩转 WebP、复杂表格合并单元格保留 HTML 开关** | 图片本地相对路径拼接集中在 `core/images` 映射写入点与 `core/export` 打包目录名（`images/` 目前作为常量引用，P1 参数化路径集中度高）；`ImageAsset` 已记录原始 MIME/字节；Turndown 自定义 `w2mTable` 过滤器可在 P1 开关开启时对含 `colspan`/`rowspan` 表格交给 `keep` 输出语义 HTML（`markdown-it({ html: true })` 已支持渲染 HTML 表格） | 触发：进阶整理用户明确提出。改动：`images/` 硬编码字符串收敛到 `settings` 参数（P0 固定 `'images'`，P1 改时需同步 `api-contract.md` 数据字典与死链终检逻辑并回归全部导出用例）；图片压缩若需 Pillow/Sharp 属新增依赖门控；复杂表格开关属纯前端规则扩展（不破坏 P0 默认行为） |
| **P1：站点级去噪规则记忆（按域名保存点选/忽略规则）与点选高级扩展（同类批量删除、多区域累加选取）** | `customCssSelectors` 与 `pickedExcludeStack` 已与 `ConversionSettings` 其他字段隔离存储，`prefs.ts` 集中管控 `localStorage` 写入；选择器生成 `pickerLogic.ts` 可扩展“同构兄弟卡片模式匹配”纯函数而不动 UI | 触发：用户固定转换少数几个站点希望记忆规则。改动：站点规则表（按规范化 hostname 存 `localStorage` 或独立 JSON）需先评估隐私边界（域名列表属于用户浏览历史的一部分！须经用户明确确认才持久化域名规则，设计新的 storage key 与清除入口）；多区域 `includeSelector` 数组扩展会改变 Step 4 单容器语义与父子去重规则，需改 PRD/数据字典并重验 P0-5/P0-10 相关用例（因此 P0 严格单选覆盖） |
| **P1：效率小套件（Token 估算、组合快捷键、会话最近来源下拉）与手改 Diff 视图** | Token 估算可在 UI 层对 `markdown.length` 做纯估算（明确标注口径）；最近来源仅在会话内存数组中记录（PRD 规定关页即清、不写磁盘，符合当前无持久化设计）；手改 Diff 所需的两份文本已经同时在内存中（`ConversionResult` 自动生成的原始 `rawBodyMarkdown`/基线与当前 `markdown`） | 触发：用户重新勾选效率小套件或 Diff 诉求。改动：纯前端局部功能（Diff 如需第三方 diff 库须过依赖门控，也可基于 LCS 纯函数实现轻量行 Diff），不涉及后端 API 与数据库；快捷键冲突检查按 `5B` 交互规则确认 |
| **国际化与多语言界面** | 当前文案中文硬编码于组件/常量提示表；后续只需抽离 UI 文案字典 | 触发：英文用户/国际化诉求。改动：抽离前端文案资源文件为字典 key（后端 `message` 若需国际化由前端按 `error.code` 映射本地语言文案——**前端已按 `code` 分支设计，后端 `message` 只是兜底说明，非常利于前端国际化，不需改后端契约**） |

**其他常见演进维度的吸收能力自检**：
- **用户量/并发增长**：本地/内网个人工具定位不变则当前异步 FastAPI（支持 ≥5 并发）与纯前端计算足够；若未来多人公网部署（改变部署目标与威胁模型），当前“无鉴权 + `allowPrivate` 由调用方自报布尔值”设计**绝不能直接暴露公网**，必须先重新设计鉴权与租户隔离并回步骤 3/PRD 重评（这是明确的安全演进红线）。
- **多端（移动/桌面）**：桌面宽屏为核心目标；窄屏 `<1024px` 提供左右切换保证基本可操作；若未来要做移动 App 或浏览器扩展（PRD 非目标），纯 TS `core/` 不依赖 React 便于在扩展弹窗/面板中复用，后端抓取能力可保留本机模式。届时须 CHG 立项。

## 17. 风险、待确认项与外溢发现

### 17.1 已随 `M1-3-r2` 验收确认的 4 项关键口径（已正式生效）

> **确认依据**：用户于 2026-12-24 明确回复“验收通过，确认四项推荐”，以下 4 项推荐口径已全部获用户确认并正式生效（同步记录于 `project-progress.md`「用户确认记录」）。

1. **技术栈与精确依赖基线确认（H-5）**：你跳过了逐项选型弹窗，Agent 已按约束选定并实测推荐：React `19.3.1` + Vite `7.3.8` + TS `5.9.3` + Radix Primitives + Tailwind `4.3.5`（评审整改后归入 `devDependencies` 构建期依赖）+ `lucide-react` + CodeMirror 6 子包懒加载；后端 FastAPI `0.168.4`（不加 `[standard]`）+ Uvicorn `0.58.0` + uv；包管理 `pnpm 12.23.0`（24h 冷静期零豁免）+ `uv.lock`。移动分组后前端 `dependencies` 为 **22 项**、`devDependencies` 为 **14 项**。备选 `Vue 3.5.48 + Reka UI + Tailwind` 实测首屏更小（206.8 KB vs 248.5 KB），若你偏好 Vue 可在验收时提出。（后续注记：本条为 2026-12-24 `M1-3-r2` 原始确认记录；前端构建工具链升级 Vite `8.4.6` 等版本修订已作为 `M1-3-r3` 提交，并于 2026-12-25 经用户明确「验收通过 M1-3-r3」L3 验收通过正式生效为当前版本。）
2. **PRD `P0-5` 用例 7 URL 预期笔误勘误**：冻结 PRD 用例 7 `finalUrl=https://target-site.com/post/` + `href="./doc"` 期望写为 `https://target-site.com/doc`，标准 `new URL` 结果为 `https://target-site.com/post/doc`。**推荐不改冻结 PRD**，代码严格用标准 `new URL`，测试基准预期勘误为 `https://target-site.com/post/doc`（保留“绝不含 localhost”核心断言，且新增空 `baseUrl` 下绝不产生 localhost 链接的回归用例）。
3. **非点选完整原网页去噪标记的沙箱细化口径**：需要父页面读 DOM 的场景（点选模式，或完整原网页且“标记已去噪区域”开启时）采用 `sandbox="allow-same-origin"`（**永不带 `allow-scripts`**）+ `<head>` 首位 CSP meta `script-src 'none'; object-src 'none'` 并销毁重建 `<iframe>`；无需读 DOM 的隔离预览（含默认“仅看转换范围”）保持 `sandbox=""` 最高隔离，且预览 `srcdoc` 已通过结构层移除 `a[href]` 保证不会自导航。
4. **PRD `P0-5` 用例 1 `raw-full` 断言口径**：主句与括号例外存在字面张力，推荐测试断言按分模式执行——`smart`/`denoised-full` 严格断言导航/侧栏/页脚/悬浮/弹窗不出现；`raw-full` 断言隐藏副本、非豁免隐藏块与悬浮弹窗不出现，允许可见普通静态侧栏链接文本保留（不改冻结 PRD 文件与哈希）。

### 17.2 已识别的技术风险与应对（未验证项诚实登记）

| 风险 | 等级与影响 | 已有缓解与架构控制 | 后续验证/收敛计划（阶段归属） |
|------|------------|--------------------|--------------------------------|
| 真实大 DOM（5 万节点/2MB）全链路转换耗时超 P95 ≤2.5s | 中：大页面转换等待数秒 | 批量先读后写、外链 CSS 软等待上限 600ms 防阻塞 `load`、分片 `yieldToMain` 与代次取消、Turndown 单次输入解析；首屏体积余量充足 | 5C 核心完成后先测合成 5 万节点样本，步骤 8 测 P95；超标时先优化热点函数与减少 DOM 序列化次数 |
| 外部 CSS 不可达/内网离线环境下类样式隐藏漏检 | 中：目标网页把隐藏副本样式写在外网 CDN CSS 而内网打不开时，`getComputedStyle` 退回默认样式（`display:block`）→ 隐藏副本未被 CSS 识别删，可能重复或混入 | Step 3/5 同时保留内联 `style` 检测、分词特征与相邻重复去重（规范化文本相同兄弟去重即便内联样式漏判也能兜住相邻场景）、三档模式与点选排除人工兜底；外链 CSS 超 600ms 降级不卡死 | 步骤 8 用内网离线断网环境测试外部 CSS 不可达时的去噪表现并记录实际效果（不在文档声称断网时外链 CSS 隐藏规则仍生效） |
| 复杂行号 DOM、特殊 KaTeX 结构、非标准编辑器代码块边界长尾 | 中：个别站点代码缩进或行号残留/误删首空格 | 代码容器作用域限定、只处理明确 `.line` 多行结构、`textContent` 写回 `<code>`；`smartCodeBlock` 可独立开关回退原生 Turndown | 步骤 4/8 基准样本 `syn-05` 与真实 GitHub/MDN/掘金等代码页抽样测试，发现差异在 `step3Code` 单点收敛规则 |
| `turndown-plugin-gfm` 无表头表格保留 HTML 与渲染消毒交互 | 低-中：`<table>` 内若含特殊属性在 DOMPurify 后被改 | `w2mTable` filter 精确只接管标题表，非标题表走 GFM `keep`；`markdown-it({ html: true })` 已实测保留 HTML 表格；DOMPurify `html` profile 保留标准 `table/tr/td` 标签 | Vitest 专项测试无 `<th>` 表格导出与预览回读行列一致 |
| 临时资源 TTL 过期且后端重启后，无外部在线 URL 的 ZIP/MHTML 内嵌图片字节不可恢复 | 中（特定边界场景）：重启后端后内存登记表与临时目录清理导致本地资源丢失，若该图又没有原始在线 URL，存活终检无法重下到字节 | 明确恢复路径提示用户重新导入原 ZIP/MHTML 文件（导入后 `sourceType="resource"` 零外网重新落盘）；导出器在无在线源可回退时如实提示并移除失效图引用/允许用户取消导出先重导入，绝不静默产出含本地死链的 ZIP | 5D/8 执行 TTL 过期与模拟重启测试（覆盖 PRD P0-7 用例 9 与额外重启边界用例），验证界面提示文案准确、导出产物零本地死链 |
| `httpx._pool` 内部字段耦合（固定 IP 传输实现） | 低（锁版本下）/ 升级时中 | 封装在唯一 `pinned_http.py` 模块、`uv.lock` 锁定 `httpx==0.29.0`/`httpcore==1.0.9`、升级强制回归测试 | 5D 建立自签 CA SNI/Host 自动化测试作为 CI 门禁；未来若 `httpx` 提供公开扩展 API 则去私有字段耦合 |
| 用户改绑 `0.0.0.0` 后局域网他人滥用工具探测内网或下载大文件 | 中（仅当用户主动改变默认绑定）：无鉴权下局域网他人可调接口 | 默认硬编码 `127.0.0.1`、CORS 精确限制 `http://127.0.0.1:5180`（虽不能阻止直接非浏览器 HTTP 客户端，但阻止网页跨源滥用）、`allowPrivate` 默认关且链路本地恒拒、限额与 TTL 严格；改 `0.0.0.0` 启动打醒目警告并在部署文档强提示风险 | 5D 测试 `0.0.0.0` 配置启动告警存在；步骤 9 运行说明明确风险告知 |

### 17.3 外溢发现（仅建议域，超出本阶段修改范围，不擅自执行）

- **本机端口 `5173` 与 `8000` 被其他项目进程长期占用**：只读检查发现监听 `0.0.0.0:5173`（PID 22408，LLMRouter 前端 Vite）与 `0.0.0.0:8000`（PID 24764，LLMRouter 后端 Uvicorn）。这与 Web2MD 无关，本轮未触碰这两个进程，只通过选用 `5180`/`18080` 规避（已记入 `dev-info.md` 和 ADR-003 保护约定）。仅作为环境事实告知，不建议改动对方项目。
- **PRD 第 5 章导语写“详细路径、字段命名与错误码由步骤 5B 在 `api-contract.md` 中定稿并冻结”，而 `fullstack-general` 步骤 3 规则要求本阶段定义全局 API 规范、错误码与数据字典骨架**：两者可通过 `2-tech-arch-rules.md` 3.4「层级与移交边界」自然调和——步骤 3 已定稿全局规范、接口方法路径、核心模型与完整错误码/数据字典骨架并提交本次验收，5B 在验收生效的全局规范内细化字段级契约并冻结（不回溯使步骤 3 失效）。本文按此规则口径落地，不修改冻结 PRD 原文。
- **快照与验证证据持久化位置（I4 整改）**：评审复核发现，先前存放在系统临时目录 `%TEMP%` 的验收快照与 spike 工作目录文件在跨会话后被宿主环境清理（目录仍在但内部文件为 0，原 `M1-3-r1` 的临时快照路径已不可回取；当时工作区 `docs/` 文件与记录哈希 12/12 一致未丢）。因此 `M1-3-r2` 起**验收快照、`manifest.json`、可复跑回归脚本与原始测试日志统一持久保存在工作区 `docs/test/evidence/M1/M1-3-r2/` 目录内**（位于项目持久证据归档目录 `docs/test/evidence/` 下，未被 `.gitignore` 忽略，已纳入版本管理（随提交 `0dbe0f5` 入库）），不再把 `%TEMP%` 当作基线回取位置。
- **未预建 `docs/tech/功能变更.md` 与 `todo.md`**：本轮没有已批准或待登记的功能/技术变更 CHG（全部为 M1 首轮架构设计），也没有接受非最优技术债或已授权的遗留执行任务，按 `00-global-rules.md`“未发生的事件不建空记录”和 `12-project-structure.md` 规则不创建空 `功能变更.md`、空 `todo.md` 或 `STEP-3.md`。

## 18. ADR 索引与架构输出自检核对

| ADR 编号与链接 | 决策主题 | 状态 | 取代/被取代关系 |
|----------------|----------|------|-----------------|
| [ADR-001](arch/ADR-001-前后端技术栈与本地资源打包选型.md) | 前后端技术栈（React 19/Vite/TS 5.9/Radix/Tailwind 4/FastAPI/uv）与本地资源打包 | 已接受 | 首轮决策，已随 `M1-3-r2` 验收通过生效；Vite 构建工具链与 lucide/markdown-it 版本子项已由 ADR-005 部分取代（随 `M1-3-r3` 于 2026-12-25 验收通过生效），其余子项继续有效 |
| [ADR-002](arch/ADR-002-无持久化会话模型与受控临时资源生命周期.md) | 无数据库会话模型、`localStorage` 白名单与受控临时资源 TTL 生命周期 | 已接受 | 同上（本轮工具链升级不影响） |
| [ADR-003](arch/ADR-003-本地交付运行形态与端口约定.md) | 本地交付形态、固定端口 `5180`/`18080`、同源 SPA 托管与 `watchfiles` 重载 | 已接受 | 同上（本轮工具链升级不影响端口与交付形态） |
| [ADR-004](arch/ADR-004-安全出站抓取固定IP连接与内容沙箱防线.md) | 固定 IP 出站抓取/SNI/手动重定向防线与沙箱预览/消毒防线 | 已接受 | 同上（本轮工具链升级不影响安全防线与后端 httpx 锁定） |
| [ADR-005](arch/ADR-005-前端构建工具链升级至Vite8与Rolldown.md) | 前端构建工具链升级至 Vite `8.4.6`（Rolldown/OXC）+ plugin-react `6.4.0` + lucide `1.96.0` + markdown-it `15.2.1` + `engines.node >=22.22.2` | 已接受 | 部分取代 ADR-001 中 Vite 7 构建工具链及上述 3 个精确版本子项（已随 [M1-3-r3](../plan/project-progress.md#m1-3-r3) 于 2026-12-25 17:38（UTC+8） 经用户「验收通过 M1-3-r3」L3 验收通过转 `已接受` 并正式生效） |

**架构输出前自检（依据 `2-tech-arch-rules.md`「架构输出前自检」逐项核对）**：

- 文档已记录版本、日期、PRD 版本（v0.7 含冻结哈希）与适用范围，阶段与验收状态仅引用 `project-progress.md`（无自建验收状态字段）：**已满足**。
- 全部 P0 功能（`P0-1`～`P0-10` 逐条）、适用 NFR（3.1–3.4 全部细分项）与关键约束已进入需求覆盖矩阵并映射模块/契约/验证方式；P1 属本版不做事项已说明排除理由并在演进节说明；未承接项（测试标注资产、PRD 用例 7 勘误与沙箱细化确认）已列入风险与待确认：**已满足**。
- 核心模块边界、数据流向、公开契约、允许依赖与禁止依赖已明确；业务规则唯一权威所有者表已建立，路由与视图组件不承担业务规则；无循环依赖设计并配置自动检查规则：**已满足**。
- 数据模型覆盖内存实体、临时文件类型大小与边界、时区（单调时钟 TTL + `YYYY-MM-DD` 本地日期 + 日志带偏移时间）、保留与清理、迁移不适用依据；API 覆盖失败、重试、幂等、超时、取消与兼容语义：**已满足**。
- 安全权限、输入校验、敏感信息保护、审计/脱敏日志与信任边界矩阵一致；文档无真实凭证（`W2M_TRUSTED_PROXY_URL` 仅说明凭证含入时敏感与注入渠道，未写任何真实值）：**已满足**。
- 前置调研与限时验证已完成并落盘 `research/tech-stack-selection.md`（含依赖门控全部必填字段与候选对比、隔离审计、真实测试证据与诚实边界）：**已满足**。
- 技术栈选型为 Agent 在用户跳过弹窗后按约束选定并写明全部依据，已写入 `dev-info.md`，已经 `M1-3-r2` 用户验收最终确认（2026-12-24 14:04）：**已满足**。
- 4 个关键 ADR（技术栈、无持久化存储模型、运行部署形态、安全边界）均记录状态/日期/背景/决策/范围/正负后果/替代代价/验证/重评条件与无技术债声明：**已满足**。
- 已明确项目拓扑（分离式）、`dev-info.md` 已按权威模板全部 12 节与「当前运行版本基线」创建、敏感信息与运行事实分离、时区策略与 AI Coding 工具链扫描已写入、无凭猜测填未知版本：**已满足**。
- 所有验证均区分“已执行/有实测证据”（51 项后端 spike、17 项 Vitest、5 组构建与 6 组审计、clean `uv.lock` 与 `pip-audit --path` 0 漏洞、真实 Chrome 沙箱与内存、已验证的 Ruff/pytest-asyncio 配置，以及诚实披露 spike 草稿全目录 `ruff`/`mypy` 未过）与“待后续实现验证”（正式应用 71 场景 E2E、全链路 P95、基准标注集）：**已满足**。
- 扩展点与演进路径已按 PRD 第 10 节逐项评估并说明不预建代码；项目级统一约定（命名、错误、日志、配置、测试分层、质量工具与禁 `dangerouslySetInnerHTML`）已确定：**已满足**。
