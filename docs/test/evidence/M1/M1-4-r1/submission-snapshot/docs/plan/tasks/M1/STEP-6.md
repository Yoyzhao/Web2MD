# STEP-6 前后端整合

## 任务索引

- **里程碑**：M1
- **阶段**：6
- **本轮基线**：无（首轮开发；前置已验收基线为冻结 PRD v0.7 与技术架构/契约 v1.1，不含旧版本交付 CHG）
- **进度入口**：[project-progress.md](../../project-progress.md)
- **项目拓扑**：分离式

## 阶段任务清单

| 任务 ID | 业务切片（如有） | 一句话范围 | 影响位置 | 详情 |
|---|---|---|---|---|
| T-031 | URL主链路整合 | 将 5C 页面默认 `mockAdapter` 切换为真实 `httpAdapter`（绑定 `api/` 封装），打通 URL 抓取、健康徽标、错误保留上次结果与警告展示 | `web/src/api/httpAdapter.ts`、`web/src/App.tsx`、`web/src/state/sessionController.ts`（整合微调） | [任务详情](#t-031) |
| T-032 | 文件导入整合 | 绑定真实 `parseFile` API-3 对接文件上传、拖拽、编码指定、`resources` 映射预览与 `local` 零外网落盘及过期恢复提示 | `web/src/api/httpAdapter.ts`、`web/src/state/sessionController.ts`（文件分支核对）、`components/input/`（交互核对） | [任务详情](#t-032) |
| T-033 | 图片与导出拉取整合 | 绑定真实 `downloadImages` API-4 与 API-5 字节拉取，打通图片进度/重试/取消、ZIP/目录直写/单 HTML 内嵌与存活终检，并跑全接口契约回归 | `web/src/api/httpAdapter.ts`、`web/src/state/sessionController.ts`（导出 IO 注入）、`components/export/`（回调核对） | [任务详情](#t-033) |

> 本表只用于阶段内任务定位。状态、负责人、优先级、调度依赖、阻塞和下一步以 [project-progress.md](../../project-progress.md) 任务池为准，不在此复制。

<a id="t-031"></a>
## 真实 HTTP 适配器绑定、URL 抓取整合与后端健康状态联动

任务 ID：T-031

### 目标与边界

#### 目标
让开发环境 `5180`（经代理）与后端 `18080`（直连/同源）都能通过真实 FastAPI 接口完成 URL 输入到左右栏展示的链路。

#### 范围内
- 实现 `web/src/api/httpAdapter.ts`：实现与 5C `ApiAdapter` 完全相同的接口，内部调用 `fetchApi`/`fileApi`/`imageApi`/`health` 真实函数（5C 的组件与 reducer 不改逻辑，只换注入实现）
- 在应用装配入口（`App.tsx` 或独立 `bootstrap.ts` 按运行模式配置，默认生产/开发页面接 `httpAdapter`；保留显式测试/演示查询参数或单测注入走 Mock，但默认用户访问 `http://127.0.0.1:5180` 必须走真实后端）绑定 `httpAdapter` 与真实 `api` 调用
- 启动与失败健康探测联动：页面加载时 `checkHealth` 更新 `backendOnline`；URL 抓取网络失败（`TypeError` 连接拒绝/超时）后自动触发一次 `checkHealth`，确认后端不可达则置 `backendOnline=false` 显示红点与离线横幅；点击健康徽标“重新检测”重新调 `checkHealth`
- URL 链路真实联调：开发代理（`http://127.0.0.1:5180` 经 Vite `/api` 到 `18080`）与直连（`http://127.0.0.1:18080/api/v1`）核对 `camelCase` 键名（`baseUrl`/`finalUrl`/`sourceType`/`charset`/`warnings`）100% 匹配 `zod` schema、错误体 `{error:{code,message,details,requestId}}` 解析为 `ApiError` 正确映射到友好中文提示
- 错误保留上次成功结果：URL 抓取失败（403 反爬、404、非 HTML、内网拦截、重定向超限等）时右栏与左栏保持上一次成功内容不清空，顶部常驻红色错误条显示原因与建议动作（如 403 提供“改用网页文件导入”按钮）；警告列表（编码转换、重定向、SPA 空壳）合并进顶部琥珀警告汇总条

#### 范围外
- 不在整合阶段改变后端接口路径、字段或错误码（若发现实现与契约不一致，按归属在对应 5C/5D 模块修正并回归）
- 不跳过沙箱直接注入抓取 HTML 到主页面
- 不在 URL 抓取页内调真实外网做压测（真实公网抽查仅少量文章低频请求）

#### 不变项（重构任务必填）
- 无（非重构任务）

### 技术方案

#### 影响位置
- **页面/组件/状态**：`web/src/App.tsx`（注入绑定）、`web/src/api/httpAdapter.ts`
- **服务端路由/服务/API**：前端请求 `http://127.0.0.1:5180/api/v1/*`（开发代理）与 `http://127.0.0.1:18080/api/v1/*`（同源/直连）
- **数据模型/迁移/存储**：`localStorage` 仅白名单偏好（整合回归验证不存 URL 正文）

#### 模块协作（新增模块或跨模块时按需填写）

浏览器 URL 输入 → `sessionController.submitUrl` → `httpAdapter.fetchByUrl` → `api/fetchApi.ts` → 真实 FastAPI API-2 → `runPipeline` → `convertHtmlToMarkdown` → `renderMarkdownToSafeHtml` → 左右栏与漏斗更新。

#### 实现说明

- 处理 Vite 开发代理与后端 `X-Request-Id`：Vite `changeOrigin: false` 保持 Host 转发，FastAPI 响应头 `X-Request-Id` 与 CORS 白名单 `http://127.0.0.1:5180` 在浏览器直连跨域模式下需确认 `Access-Control-Expose-Headers` 是否包含 `X-Request-Id`——**真实浏览器跨域读取自定义响应头必须后端在 CORS 配置暴露该响应头**！当前 5B/架构若未在 `allow_headers`（请求头）之外配置 `expose_headers=['X-Request-Id']`，跨域直连时 `response.headers.get('X-Request-Id')` 会读到 `null`（错误体 JSON 里已有 `requestId` 不受影响）。整合时实测直连跨域响应头：若需读头则按非破坏性配置在 5D CORS 补 `expose_headers=['X-Request-Id']` 并同步 `api-contract.md` 2.3 节（非破坏性安全头暴露属 5B/契约允许细节），同时前端优先用 JSON `error.requestId` 其次读头。
- `allowPrivate` 开关仅在当前请求显式传递：前端发请求取当前 URL 输入区开关勾选值，切换标签或抓完一次不在后端留下任何全局放开状态（后端无状态已保证，前端集成测试验证开关关闭后下一次请求恢复 `false`）。
- 旧响应与取消真实链路验证：慢接口抓取中点击“取消”，确认浏览器 Network 中该请求状态为 `(canceled)`，按钮恢复可输入且上次结果保留。

#### 权威文档引用
- **API 契约**：[api-contract.md](../../../tech/api-contract.md) 第 2 节全局规范、5.2 节 API-1、5.3 节 API-2 与错误码表
- **技术架构**：[tech-arch.md](../../../tech/tech-arch.md) 2.5 节链路 A（URL 主链路调用序列）、12.3 节降级运行
- **环境事实**：[dev-info.md](../../../info/dev/dev-info.md) 4 节启动命令、5 节端口与代理、8 节开发联调顺序
- **项目规则**：[project-rules.md](../../../rules/project-rules.md) 3、4 节（固定端口禁递增、内网开关单次授权、禁自动 kill 其他进程）

### 实施步骤

1. 实现 `web/src/api/httpAdapter.ts` 并在 `App.tsx` 默认绑定真实适配器（保留测试依赖注入方式）。
2. 启动后端 `uv run uvicorn app.main:app --host 127.0.0.1 --port 18080`（先查端口占用归属，用 `watchfiles` `--reload` 开发模式时核实重载生效）与前端 `pnpm --dir web dev`（`127.0.0.1:5180` `strictPort`）。
3. 在 Chrome DevTools MCP 隔离上下文打开 `http://127.0.0.1:5180`，先验证健康徽标在 2s 内变绿、Network 面板请求为 `http://127.0.0.1:5180/api/v1/health` 且响应 JSON 通过 `zod`。
4. 准备本机可控 HTTP 测试网页服务（`127.0.0.1` 动态端口提供普通文章 HTML、GBK 页面、PDF Content-Type、403 页面、超 5 跳重定向）和 1～2 个公开可静态访问的技术博客 URL（低频单次访问）：① 内网开关关闭抓回环测试站验证返回 `SSRF_BLOCKED` 安全提示且不发起连接；② 开启 `allowPrivate` 抓回环文章测试站验证左预览右 Markdown 正常更新（链接图片按测试站 URL 绝对化），随后关闭开关确认下次请求恢复拦截；③ 抓公网文章 URL 验证 URL 主链路端到端成功；④ 测试 PDF/403/GBK/SPA 空壳与取消/重复提交场景；⑤ 停掉后端进程刷新或点健康徽标验证红点与离线横幅，再改用粘贴 HTML 验证仍可转换（联调通过后重启后端）。
5. 用脚本或 Node `fetch` 对 `http://127.0.0.1:18080` 直连接口做 camelCase 字段核对并保存证据至 `docs/test/evidence/M1/M1-6-r1/`。

### 技术输入与交付

- **输入产物**：步骤 5C 与 5D 均已验收通过（前端 Mock 工作台 + 后端完整 API）；`api-contract.md` v1.2
- **历史关联**：无（首轮开发，无既有旧版本功能或历史返工任务）
- **输出产物**：`web/src/api/httpAdapter.ts`、`web/src/App.tsx`（真实适配器绑定）、`docs/test/evidence/M1/M1-6-r1/` 整合请求/响应与页面截图记录（计划路径以代码格式列出，待本任务执行时创建）
- **对接阶段**：T-032/T-033 其余整合与步骤 6 整阶段验收

### 验证与验收

> 实现前列计划，执行后补实际结果。验证按 [project-rules.md](../../../rules/project-rules.md) 与 [tech-arch.md](../../../tech/tech-arch.md) 的分层工具矩阵执行，必验项与阶段反馈按 `22-stage-gates.md` 验收分工区分。

| 验收内容与依据 | 必验或阶段反馈 | 前置条件与验证步骤 | 预期结果 | 工具或确认人 | 实际结果与判定 | 证据或补证动作 |
|---|---|---|---|---|---|---|
| URL 输入经真实后端抓取并自动完成流水线转换展示（P0-1 用例 1 真实链路） | 必验（L2 功能） | 双服务启动后在 `http://127.0.0.1:5180` 隔离浏览器输入可控文章测试 URL（开 `allowPrivate`）与公开文章 URL 触发解析 | 健康徽标绿；后端返回 200 UTF-8 HTML 与 `finalUrl`/`charset`；前端自动完成转换，左预览与右 Markdown 展示正文，漏斗统计更新且地址不含 `localhost`/`127.0.0.1:5180` 污染；Network 中请求发往 `/api/v1/fetch` | Agent（Chrome DevTools MCP 隔离实测） | 未验证（步骤 4 计划阶段，尚未执行） | 计划归档至 `docs/test/evidence/M1/M1-6-r1/`；失败时保留原始命令输出/截图并登记 Bug 或差异，修复重跑后补证归档 |
| SSRF 拦截、非 HTML/403/重定向错误提示友好且不清空上次成功结果（P0-1 用例 2/5/6） | 必验（L2 功能） | 先成功转换一篇文章保留结果，再依次提交内网回环地址（关开关）、PDF Content-Type URL、HTTP 403 URL 与超 5 跳重定向 URL | 4 次失败分别显示对应中文原因与安全/格式/状态码提示（含建议动作），右栏 Markdown 与左栏预览每次都保持上一次成功内容不变；Network 内网拦截响应为 403 `SSRF_BLOCKED` | Agent（Chrome 交互与网络断言） | 未验证（步骤 4 计划阶段，尚未执行） | 计划归档至 `docs/test/evidence/M1/M1-6-r1/`；失败时保留原始命令输出/截图并登记 Bug 或差异，修复重跑后补证归档 |
| 后端离线红点提示、重试检测与恢复后重连正常（P0-8 用例 3 URL 侧） | 必验（L2 功能） | 先确认后端在线，停止后端进程后点击健康徽标重新检测/尝试 URL 抓取，随后重新启动后端并点重新检测 | 后端停止后健康徽标变红、显示后端未连接提示且 URL 解析禁用或提示不可用；重启后端后点重新检测恢复健康绿点 | Agent（Chrome DevTools MCP） | 未验证（步骤 4 计划阶段，尚未执行） | 计划归档至 `docs/test/evidence/M1/M1-6-r1/`；失败时保留原始命令输出/截图并登记 Bug 或差异，修复重跑后补证归档 |
| `camelCase` 字段与错误体契约回归 100% 通过 | 必验（L1 技术） | Node 脚本对真实后端 `http://127.0.0.1:18080/api/v1/health` 与 `/fetch` 成功/失败响应做 `zod`/键名检查 | 响应键名全 camelCase 无 `snake_case`；`response_model_by_alias` 生效；错误体含 `code`/`message`/`details`/`requestId` | Agent（Node 契约脚本） | 未验证（步骤 4 计划阶段，尚未执行） | 计划归档至 `docs/test/evidence/M1/M1-6-r1/`；失败时保留原始命令输出/截图并登记 Bug 或差异，修复重跑后补证归档 |

- **验证步骤**：启动任何服务前检查 5180/18080 端口 PID；使用 Chrome DevTools MCP 的独立 `isolatedContext`（无痕隔离）访问页面；整合验证完成后如实记录当前服务实例归属，为后续 T-032/T-033 复用健康服务，不重复多开实例。
- **质量门控**：前端 `tsc --noEmit`/`eslint`/`vitest`、后端 `ruff`/`mypy`/`pytest` 保持全绿；真实 HTTP 契约脚本 exit 0；Chrome 实测无未捕获异常。
- **验收标准**：
  - 默认用户入口 `http://127.0.0.1:5180` 不再走 Mock 而是真实调用后端 API。
  - URL 抓取成功、编码/SPA 警告、SSRF/非 HTML/403/重定向错误保留上次结果及取消/防重均通过真实链路验证。
  - 后端健康状态在掉线/恢复时自动或手动检测正确更新，离线横幅不影响提示准确性。
- **基线证据**：无（非重构任务；前置需求与架构基线为已验收 PRD v0.7 与 `M1-3-r2` 技术架构 v1.1）
- **证据落点**：计划统一归档至工作区持久目录 `docs/test/evidence/M1/M1-6-r1/`（未被 `.gitignore` 忽略，本地持久保留；任务执行后回填实际存在的报告、日志与截图链接，不将长期证据只放在 `%TEMP%` 或 `.artifacts/`）

### 待验证线索

- 2026-12-24 待验证线索：开发代理下 Vite `http-proxy` 对客户端主动取消（AbortController）是否及时关闭到后端的 TCP 连接从而中断后端抓取；验证方式：T-031 取消慢速测试端点请求，在后端测试端点记录客户端断开事件确认连接被关闭。

### 风险与恢复

- **风险**：若 5C Mock 响应 fixture 与真实后端字段有细微差异（如 `WarningItem` 字段名），切真实适配器后 `zod` 边界校验会拦截报错——这正是边界校验价值所在，发现后按 `api-contract.md` 对齐 5C Mock 或 5D DTO（以契约文档为准）。
- **兼容性**：向后兼容：共享契约不变，只替换前端运行时 API 注入实现。
- **回滚/恢复**：将 `App.tsx` 注入切回 `mockAdapter` 并移除 `httpAdapter.ts` 即可回到 5C Mock 状态（属开发态回退，正式整合要求修复问题而非长期保留 Mock）。

<a id="t-032"></a>
## 文件上传解析与包内资源 `previewUrl`/`resolvedUrl` 全链路对接

任务 ID：T-032

### 目标与边界

#### 目标
兑现第二重点场景“浏览器另存网页文件转 Markdown”：真实 HTML/MHTML/ZIP 导入、编码无乱码、图片预览与离线下载链路贯通。

#### 范围内
- `httpAdapter.parseFile` 绑定 `api/fileApi.ts`（`FormData` 字段 `file` 与 `forcedCharset`），核对后端 `FileParseResponse` camelCase 字段（`sourceType`/`html`/`baseUrl`/`title`/`charset`/`warnings`/`resourceSetId`/`resources`）通过 `zod`
- 前端 `SourceDocument.resources` 映射与 `ImageAsset` 初始化核对：HTML 中 `img[src]`、`img[data-src]` 与 `resources[].refs`（含 URL decode 与斜杠规范化形式）精确匹配生成 `ImageAsset`（`sourceRef={ type: 'resource', ref: item.resourceId }`；`originalUrl` 取 `item.resolvedUrl` 非空值，无则空串并保留提示）；`baseUrl` 为空时产生相对链接提示
- 左栏预览包内资源替换核对：`buildPreviewSrcdoc` 将命中 `EmbeddedResource.refs` 的 `src`/`href`/`data-src` 替换为 `new URL(item.previewUrl, window.location.origin).href`（`http://127.0.0.1:5180/api/v1/resources/<id>` 由 Vite 代理或 `18080` 同源直达）——仅改预览副本 `srcdoc`，不改送入 Step 0 的原始 `SourceDocument.html`
- 图片双模式对包内资源的处理核对：`online` 模式有 `resolvedUrl` 写在线绝对 URL，无在线地址的内嵌图保留原引用并提示“建议切到‘本地下载’导出离线包”（绝不写后端临时 `http://127.0.0.1:18080/...` URL 进 Markdown）；`local` 模式提交 `sourceType='resource'`、`sourceResourceId` 给 API-4 零外网落盘为 `images/<真实魔数扩展名>`
- 临时资源过期/后端重启恢复：API-5 返回 `RESOURCE_EXPIRED`/`RESOURCE_NOT_FOUND` 时，预览区给出“临时资源已过期/不存在，请重新上传原文件”可见提示；上传新文件成功后恢复；后端重启后旧 `resourceSetId` 资源访问失效提示明确
- 拖拽与文件选择交互核对：多文件拖入提示“当前版本一次处理一个文件”并处理首个合法文件；`.pdf`/空文件/恶意 ZIP 失败不清空上次结果

#### 范围外
- 不把服务端包内磁盘路径暴露或拼接到前端 URL（只用 `previewUrl`/`resourceId`）
- 不将后端 `/api/v1/resources/...` 临时地址写进 Markdown 源码或导出 `.md`（防后端关闭后导出死链）
- 不支持批量文件队列转换（P1）

#### 不变项（重构任务必填）
- 无（非重构任务）

### 技术方案

#### 影响位置
- **页面/组件/状态**：`components/input/FileInputPanel.tsx`（文件卡片/指引）、`components/feedback/`（过期提示核对）
- **服务端路由/服务/API**：`POST /api/v1/files/parse`（API-3）、`GET /api/v1/resources/{resourceId}`（API-5 预览读取）、`POST /api/v1/images/download`（API-4 `resource` 分支）
- **数据模型/迁移/存储**：`SourceDocument.resources`、`ImageAsset.sourceRef`（仅会话内存）

#### 模块协作（新增模块或跨模块时按需填写）

用户拖入文件 → `sessionController.submitFile` → `httpAdapter.parseFile` → FastAPI `file_parse_service` → 返回 `resources` → `sessionReducer.sourceLoaded` → `LeftPanel` 预览替换 `previewUrl` + `engine` 转换 → `local` 模式下 `sessionController` 走 API-4 `resource` 落盘。

#### 实现说明

- `refs` 匹配在浏览器端用归一化候选列表：`rawSrc`、去 `./` 形式、`\`→`/`、decodeURIComponent（包 try/catch）形式；若命中多个 `EmbeddedResource` 取第一个完全相等匹配（保证确定性）。
- `previewUrl` 绝对化用 `new URL(item.previewUrl, window.location.origin).href`：开发态 origin 是 `http://127.0.0.1:5180` 自动走 Vite 代理，无需 CORS；运行态 origin 是 `http://127.0.0.1:18080` 同源。
- 图片去重映射键对 `sourceRef.type === 'resource'` 用 `resourceId` 而非临时 `previewUrl`（避免重复导入或不同 ref 指向同一资源时重复下载）。
- 文件解析中 `AbortController` 取消时浏览器 fetch 断开，后端若仍在解压，服务端临时文件在请求结束后由 `delete_set`/`finally` 清理（联调观察后端临时目录无持续积累）。

#### 权威文档引用
- **API 契约**：[api-contract.md](../../../tech/api-contract.md) 5.4 节（API-3 与 `EmbeddedResource` 消费契约全部 3 条规则）、5.5/5.6 节与错误码表
- **技术架构**：[tech-arch.md](../../../tech/tech-arch.md) 10.1 节 P0-2 行、5.4 节包内资源预览与图片映射规则
- **环境事实**：[dev-info.md](../../../info/dev/dev-info.md) 4/5 节（Vite `/api` 代理与同源地址）、8 节测试样本
- **项目规则**：[project-rules.md](../../../rules/project-rules.md) 4 节（禁把临时后端 URL 污染 Markdown、过期资源恢复路径）

### 实施步骤

1. 在 `httpAdapter.ts` 补全 `parseFile` 真实实现并核对 `sessionController.submitFile` 的 `SourceDocument.resources` 传递与 `refs` 匹配逻辑（单测补充 `refs` 多写法匹配用例）。
2. 准备真实样本资产（存测试 fixtures，版权自造或本机浏览器生成）：用真实 Chrome 打开本地测试文章页执行“另存为 → 网页，单个文件（`.mhtml`）”与“网页，全部（`.zip`）”（或 Edge 等效另存）并放入测试样本目录，另备 UTF-8 `.html`、GBK `.htm`、含 `../../evil.html` 的 ZIP 与 `.pdf`。
3. 双服务在线状态下用 Chrome DevTools MCP 隔离上下文逐项测试 P0-2 用例 1～6 的 UI 全链路（拖入/选择文件 → 文件卡片 → 左预览显示原页面样式与内嵌图片 → 右 Markdown 生成 → `baseUrl` 下链接正确或空基准无 localhost 污染 → `local` 模式切本地下载内嵌图片零外网落盘成功 → 临时资源过期提示恢复）。
4. 用 Network 面板核对：`local` 模式对纯内嵌 MHTML/ZIP 图片发起 API-4 `sourceType='resource'` 请求时无任何外部图片域名请求；预览 `<img>` 请求均为 `127.0.0.1:5180/api/v1/resources/<id>`。
5. 将真实 `.mhtml`/`.zip` 样本元信息与截图、Network 摘要归档至 `docs/test/evidence/M1/M1-6-r1/`。

### 技术输入与交付

- **输入产物**：T-031（真实适配器框架与健康联动已完成）；后端 API-3/API-4/API-5 就绪；真实 Chrome/Edge 另存文件样本
- **历史关联**：无（首轮开发，无既有旧版本功能或历史返工任务）
- **输出产物**：`web/src/api/httpAdapter.ts`（`parseFile` 真实对接）、`web/src/state/`（`refs` 匹配与资源初始化核对）、`docs/test/evidence/M1/M1-6-r1/` 文件导入真实链路证据（计划路径以代码格式列出，待本任务执行时创建）
- **对接阶段**：T-033（导出拉取整合）与步骤 7 跨模块联调

### 验证与验收

> 实现前列计划，执行后补实际结果。验证按 [project-rules.md](../../../rules/project-rules.md) 与 [tech-arch.md](../../../tech/tech-arch.md) 的分层工具矩阵执行，必验项与阶段反馈按 `22-stage-gates.md` 验收分工区分。

| 验收内容与依据 | 必验或阶段反馈 | 前置条件与验证步骤 | 预期结果 | 工具或确认人 | 实际结果与判定 | 证据或补证动作 |
|---|---|---|---|---|---|---|
| UTF-8/GBK `.html` 与 MHTML/ZIP 导入后预览、编码、绝对化与转换正确（P0-2 用例 1～4） | 必验（L2 功能） | 在 `http://127.0.0.1:5180` 隔离 Chrome 分别上传 UTF-8 `.html`、GBK `.htm`、Chrome 另存 `.mhtml`、Chrome/Edge 另存 `.zip` | 4 类文件均自动解析并展示文件卡片（编码显示正确、GBK 中文无乱码）；左预览显示网页且内嵌/包内图片成功加载（无裂图）；MHTML/ZIP 链接按原页面 URL 绝对化且不含 `localhost`；右 Markdown 与漏斗正常更新 | Agent（Chrome DevTools MCP 实测与截图） | 未验证（步骤 4 计划阶段，尚未执行） | 计划归档至 `docs/test/evidence/M1/M1-6-r1/`；失败时保留原始命令输出/截图并登记 Bug 或差异，修复重跑后补证归档 |
| `local` 模式对 MHTML/ZIP 内嵌资源零外网落盘（P0-9 用例 4 整合链路） | 必验（L2 功能） | 上传含内嵌图片的 `.mhtml` 后切图片模式为 `本地下载`（测试环境限制外网或监听请求列表确认无外部图片请求） | Markdown 中对应图片变为 `images/img-...` 本地路径，右栏渲染预览通过受控预览映射正常显示图片；Network 中图片下载请求均为 `/api/v1/images/download`（`sourceType='resource'`），无外部图床请求 | Agent（Chrome Network 与 DOM 断言） | 未验证（步骤 4 计划阶段，尚未执行） | 计划归档至 `docs/test/evidence/M1/M1-6-r1/`；失败时保留原始命令输出/截图并登记 Bug 或差异，修复重跑后补证归档 |
| 恶意/超限/不支持/空文件拒绝且不清空上次结果（P0-2 用例 5、6） | 必验（L2 功能） | 在已有成功文件转换结果后，依次拖入含 `../../evil.html` ZIP、超 50MB 解压 ZIP（或流式模拟）、`.pdf` 与 0 字节 `.html` | 顶部显示对应安全/超限/格式/空文件红色错误条，右栏原 Markdown 与左栏内容保持不变；全页拖拽遮罩在文件处理完成后消失 | Agent（Chrome 交互断言） | 未验证（步骤 4 计划阶段，尚未执行） | 计划归档至 `docs/test/evidence/M1/M1-6-r1/`；失败时保留原始命令输出/截图并登记 Bug 或差异，修复重跑后补证归档 |
| 临时资源过期或后端重启后的提示与重新导入恢复（PRD 6.4 临时资源过期场景） | 必验（L2 功能） | 加载含包内图片文件后，重启后端（旧内存登记表清空）或模拟 API-5 返回 `RESOURCE_EXPIRED`，观察界面并重新上传原文件 | 过期/重启后界面出现明确“临时资源已过期/不存在，请重新导入原文件”提示；重新上传原文件后新 `resourceId` 生效，预览图片恢复显示 | Agent（Chrome DevTools MCP） | 未验证（步骤 4 计划阶段，尚未执行） | 计划归档至 `docs/test/evidence/M1/M1-6-r1/`；失败时保留原始命令输出/截图并登记 Bug 或差异，修复重跑后补证归档 |

- **验证步骤**：使用本机可控测试网页生成另存文件；测试在 Chrome 隔离上下文执行；重启后端时先停已确认属于本流程的 PID 再启动同一端口 `18080`（不自动递增、不动其他项目进程）。
- **质量门控**：前端 `tsc`/`eslint`/`vitest` 与后端 `ruff`/`mypy`/`pytest` 保持全绿；本任务 Chrome 整合用例断言全过。
- **验收标准**：
  - 真实 `.html`、`.htm`、`.mhtml`、`.zip` 文件经后端 API-3 解析后在前端完整展示预览与 Markdown，GBK 无乱码。
  - 包内资源预览只走 `previewUrl`，Markdown 不写入后端临时 URL；`local` 模式内嵌图经 API-4 `resource` 零外网落盘。
  - 恶意/不支持/空文件错误不清空上次结果，资源过期/重启后提示清晰且重导可恢复。
- **基线证据**：无（非重构任务；前置需求与架构基线为已验收 PRD v0.7 与 `M1-3-r2` 技术架构 v1.1）
- **证据落点**：计划统一归档至工作区持久目录 `docs/test/evidence/M1/M1-6-r1/`（未被 `.gitignore` 忽略，本地持久保留；任务执行后回填实际存在的报告、日志与截图链接，不将长期证据只放在 `%TEMP%` 或 `.artifacts/`）

### 待验证线索

- 2026-12-24 待验证线索：Edge 与 Chrome 最新版保存的 MHTML 对 `Content-Location` 的相对/绝对写法差异是否全部命中后端 `refs`；验证方式：如本机装有 Edge 则用 Edge 另存一份 MHTML 交叉导入测试（未装 Edge 则记录实际用 Chrome 另存结果）。

### 风险与恢复

- **风险**：左栏预览在 `onlyInScope=true` 时展示的是去噪后 `convertedSourceHtml`，其中图片 `src` 若已被流水线绝对化为 `resolvedUrl`（公网在线地址），内嵌图在左栏预览应优先保持/替换为 `previewUrl` 以离线可见——核对 `buildPreviewSrcdoc` 在预览副本中对 `refs` 与绝对化后 `src` 的替换规则，保证左栏包内图片预览显示本地资源而非因外网防盗链裂图。
- **兼容性**：无契约变更，纯前后端真实接口对接。
- **回滚/恢复**：文件整合逻辑异常时可在 `httpAdapter` 临时回退对应方法定位差异，最终必须修复后交付（不将临时回退当作整合完成）。

<a id="t-033"></a>
## 图片本地下载双模式、受控字节拉取与四种导出通道真实接口整合及契约回归

任务 ID：T-033

### 目标与边界

#### 目标
完成前端所有后端消费面（健康、URL、文件、图片下载、受控资源读取）的真实接口替换与字段契约回归，达到步骤 6 准入验收条件。

#### 范围内
- `httpAdapter.downloadImages` 绑定 `api/imageApi.ts`（JSON `camelCase` 请求体：`items`（每项 `clientKey`、`sourceType` 与对应 `url`/`dataUri`/`sourceResourceId`）、`baseUrl`、`allowPrivate`，具体字段名严格以 `api-contract.md` 5.5 表为准）
- 图片 `local` 模式真实链路整合：前端 10 项子批串行请求后端 → 后端并发 5 下载（防盗链 Referer 重试、魔数/SVG、SSRF）→ 前端逐子批 `ready` 项写入 `images/...`、进度胶囊 `正在下载 X/Y` 更新、失败项保留在线 URL → 失败明细重试只提失败项、取消保留已完成子批、切回 `online` 双向 token 还原不冲手改
- 右栏渲染预览图片映射：Markdown 中为 `images/...` 时 `renderMarkdownToSafeHtml` 的 `resolveImagePreview` 通过 `ImageAsset` 映射把其替换为 `previewUrl`（`/api/v1/resources/<resourceId>` 绝对同源地址）供右栏 `<iframe sandbox=''>` 正常显示，源码与导出 `.md` 文本保持 `images/...`
- 导出 IO 真实绑定：`ExportIo.fetchResourceBytes(resourceId)` 调用真实 `GET /api/v1/resources/{resourceId}`（`cache: 'no-store'` 实拉字节，非 2xx 抛错触发存活终检分支）；`ExportIo.downloadImageItems` 调用真实 API-4 获取图片字节后通过 `previewUrl`/`resourceId` 拉取；存活终检（API-5 实拉 → API-4 按 `originalUrl` 重下一次 → 导出副本回退 `originalUrl`）在真实后端下贯通
- 四种导出交付真实验证：① `online` `.md` 直接下载（UTF-8 无 BOM LF）；② `local` 离线 ZIP（`<安全标题>.md` + `images/`）；③ 单 `.html`（`online` 保留链接或 Base64 内嵌、`local` 自动内嵌 ready 图与失败回退在线，单张 ≤5MB/总 ≤50MB）；④ 保存到本地文件夹（Chrome/Edge File System Access API 目录直写，同名覆盖弹确认）；复制 Markdown 到剪贴板（含本地模式相对路径轻提示与权限拒绝降级提示）
- 全接口契约回归脚本：编写可重复运行的 `tests/contract/`（或 `scripts/`）Node/Python 契约测试脚本，针对运行中的真实 FastAPI（`127.0.0.1:18080`）与前端 `api/client.ts` 逐一核对 API-1～API-5 成功与典型错误响应的 HTTP 状态码、`content-type`、camelCase 键、`zod` schema 解析、错误体五元组与 `X-Request-Id`

#### 范围外
- 导出图片模式切换绝不重新生成整篇 Markdown 覆盖用户手改（只走 token 词法替换）
- 单 HTML 导出绝不残留 `images/` 相对路径；ZIP 内每个 `images/...` 引用必须对应真实非空文件
- 不在这步执行步骤 8 的 50 次 P95 压测或全部 71 场景统计（步骤 8 执行，步骤 6 聚焦接口整合正确性）

#### 不变项（重构任务必填）
- 无（非重构任务）

### 技术方案

#### 影响位置
- **页面/组件/状态**：`components/export/`（确认弹窗与导出进度/摘要回调核对）
- **服务端路由/服务/API**：API-4 `POST /api/v1/images/download`、API-5 `GET /api/v1/resources/{resourceId}` 与全部 5 接口契约回归
- **数据模型/迁移/存储**：Blob 下载、离线 ZIP、本地目录写入文件（用户本地持有）

#### 模块协作（新增模块或跨模块时按需填写）

`sessionController` 导出方法 → `prepareExportBundle`/`buildOfflineZip`/`buildStandaloneHtml`/`writeToDirectory`（注入真实 `ExportIo`）→ 真实 API-5/API-4 → 产出无死链本地文件并展示图片处理摘要提示。

#### 实现说明

- `ExportIo.fetchResourceBytes` 实现细节：拿到 `resourceId` 后 `fetch(resourceAbsoluteUrl('/api/v1/resources/' + resourceId), { cache: 'no-store', signal })`（或直接用 `ImageAsset` 上保存的 `previewUrl` 拼同源绝对 URL，二者等价），`res.ok` 为 false 时抛带状态码的错误让 `liveness.ts` 进入重下分支；返回 `Uint8Array` 且校验 `length > 0`。
- 存活终检重下返回字节获取：调用 API-4 重下成功后返回新的 `resourceId`/`previewUrl`，前端必须再用 API-5 把该新 `resourceId` 的字节实际拉下来放进导出 ZIP 的 `images/<fileName>`（保证打进包里的文件名与 Markdown 中写的 `images/<fileName>` 一致——注意重下后后端新批次生成的 `fileName` 若因批次序号/哈希与原 `localPath` 文件名不同，**关键一致性规则**：在导出 bundle 内部，把重下回来的真实字节写入以原 `localPath` 文件名（或统一重新分配安全的 `images/` 文件名并同步更新导出副本 `.md` 中的对应 token）！最稳妥做法：导出 bundle 内部维护“图片 token 目标 → 最终 bundle 内 `images/<file>` 路径 + 字节”映射，重下成功的字节若 `fileName` 变化，同步在导出副本 Markdown 中通过 `replaceImageTargets` 把该图片目标写为新的 `images/<新文件名>`（仍然是真实存在于 ZIP 内的文件名），绝不出现 `.md` 写旧名而 ZIP 里是新名的错配！）
- 浏览器自动化下载验证方式：Chrome DevTools MCP 默认下载目录或 CDP `Browser.setDownloadBehavior`/`Page.setDownloadBehavior`（`behavior: 'allow', downloadPath: <测试证据临时子目录>`）将下载文件落到受控目录，测试脚本从磁盘读文件回读校验后归档摘要，测试结束清理临时下载目录（长期证据只保留校验报告与必要截图/小型清单到 `docs/test/evidence/M1/M1-6-r1/`，大体积导出测试包按需归档）。
- 剪贴板权限：在 `127.0.0.1`（安全上下文）下 `navigator.clipboard.writeText` 可用；若浏览器权限策略拒绝，验证降级提示“请手动全选复制”且程序不抛未捕获异常。

#### 权威文档引用
- **API 契约**：[api-contract.md](../../../tech/api-contract.md) 5.5 节 API-4、5.6 节 API-5 与第 4 节图片限额常量
- **技术架构**：[tech-arch.md](../../../tech/tech-arch.md) 6.1～6.3 节导出硬保证与存活终检、10.1 节 P0-7/P0-9 承接行
- **环境事实**：[dev-info.md](../../../info/dev/dev-info.md) 4/5 节（运行与端口）、8 节（测试数据准备）
- **项目规则**：[project-rules.md](../../../rules/project-rules.md) 3 节（图片 token 词法替换、导出前存活终检与在线回退）

### 实施步骤

1. 在 `httpAdapter.ts` 完成 `downloadImages` 真实绑定，并实现导出模块的真实 `ExportIo`（API-5 实拉字节 + API-4 重下与内嵌获取）接入导出确认弹窗动作。
2. 编写并修正导出副本内 `images/` 路径与重下后文件名的映射一致性（重下成功新文件名时同步用 token 词法替换导出副本 Markdown 的图片地址），补充 Vitest 单测覆盖“重下返回新 `fileName` 时 ZIP 内文件名与导出 `.md` 引用同步一致”。
3. 在双服务真实环境（`http://127.0.0.1:5180` 代理与 `http://127.0.0.1:18080` 同源各验一轮核心路径）用 Chrome 隔离上下文执行 P0-9 用例 1～8 的前后端整合场景（用本机可控图片服务器提供正常 JPEG/PNG、同名不同内容图、防盗链 403 无 Referer 拒带 Referer 通、HTML 假图、慢图）与 P0-7 用例 1～10 的真实下载场景（通过 CDP 下载行为落盘到临时目录后检查磁盘文件）。
4. 编写并运行全 5 接口真实 HTTP 契约回归脚本（含健康、URL 成功/SSRF/错误、文件上传 HTML/错误、图片下载 url/data/resource/空批/超限、资源读取 200/404/过期），核对 camelCase 与错误体、`X-Request-Id` 一致，保存 JSON 报告到 `docs/test/evidence/M1/M1-6-r1/`。
5. 完成后端离线/重启下本地导出（纯粘贴无远程图 `.md` 与单 HTML 导出仍可离线完成，因为 Blob 生成纯前端）验证与步骤 6 汇总，提交步骤 6 用户验收。

### 技术输入与交付

- **输入产物**：T-031、T-032（真实适配器 URL 与文件链路已通）；导出器（5C T-018）与后端 API-4/API-5（5D）就绪
- **历史关联**：无（首轮开发，无既有旧版本功能或历史返工任务）
- **输出产物**：`web/src/api/httpAdapter.ts`（全量真实接口完成）、导出 `ExportIo` 绑定模块/控制器更新、`tests/contract/`（或 `scripts/`）接口契约回归脚本、`docs/test/evidence/M1/M1-6-r1/` 导出落盘校验与契约回归报告（计划路径以代码格式列出，待本任务执行时创建）
- **对接阶段**：步骤 6 整阶段用户验收 → 步骤 7 系统联调

### 验证与验收

> 实现前列计划，执行后补实际结果。验证按 [project-rules.md](../../../rules/project-rules.md) 与 [tech-arch.md](../../../tech/tech-arch.md) 的分层工具矩阵执行，必验项与阶段反馈按 `22-stage-gates.md` 验收分工区分。

| 验收内容与依据 | 必验或阶段反馈 | 前置条件与验证步骤 | 预期结果 | 工具或确认人 | 实际结果与判定 | 证据或补证动作 |
|---|---|---|---|---|---|---|
| 图片 `online`/`local` 双模式与失败重试/取消在真实后端下符合 P0-9 用例 1～8 | 必验（L2 功能） | 在真实浏览器用可控图片源测试：默认 online 不发批量下载；切 local 下载含无扩展名 `wx_fmt` 图与同 URL 多次引用/同名不同 URL 图；3 张失败与第 5 张取消；手改正文后切 online 再切 local | online 不发 API-4 批量请求；local 成功项变 `images/img-...` 且无后缀图真实扩展名为 `.jpg`；同 URL 只下载一次共用 `localPath`、同名不同 URL 文件不覆盖；失败项保留在线链接并在明细展示原因，重试只提失败子集；取消后已完成子批保留且导出立即可用零死链；切换模式不冲手改文字 | Agent（Chrome DevTools MCP + Network 计数） | 未验证（步骤 4 计划阶段，尚未执行） | 计划归档至 `docs/test/evidence/M1/M1-6-r1/`；失败时保留原始命令输出/截图并登记 Bug 或差异，修复重跑后补证归档 |
| 导出 `.md`/ZIP/目录直写/单 HTML 在真实接口下全部满足零死链与无脚本硬保证（P0-7 用例 1～10） | 必验（L1+L2） | 通过浏览器真实导出动作把文件下载到受控临时目录后，用独立脚本（Python `zipfile` + `html.parser` 初步核对，完整独立回读在步骤 8）检查磁盘文件；模拟 TTL 过期（重启后端或清理临时目录）执行用例 9 导出 | `.md` UTF-8 无 BOM 全 LF 与右栏一致；ZIP 根含 `<标题>.md` 与 `images/` 且每个 `images/` 引用有真实非空文件；目录直写生成文件且同名弹确认；单 HTML 无 `<script>`/无 `images/` 相对残留且内嵌/回退计数提示正确；TTL 过期时自动重下或回退 `originalUrl` 且弹提示；文件名非法字符被清洗 | Agent（下载落盘 + 独立脚本断言） | 未验证（步骤 4 计划阶段，尚未执行） | 计划归档至 `docs/test/evidence/M1/M1-6-r1/`；失败时保留原始命令输出/截图并登记 Bug 或差异，修复重跑后补证归档 |
| 5 个接口真实 HTTP 契约回归 100% 通过 | 必验（L1 技术） | 运行契约回归脚本对运行中 `http://127.0.0.1:18080` 发起全部 5 接口成功与代表性错误请求 | 所有断言 exit 0；线上 JSON 键名全 camelCase 无 snake_case，错误体统一 `{error:{code,message,details,requestId}}`，multipart `forcedCharset` 正常映射，API-5 字节与 `Content-Type` 准确 | Agent（契约回归脚本） | 未验证（步骤 4 计划阶段，尚未执行） | 计划归档至 `docs/test/evidence/M1/M1-6-r1/`；失败时保留原始命令输出/截图并登记 Bug 或差异，修复重跑后补证归档 |
| 后端离线时已加载文档的纯前端导出仍可用（P0-3/P0-8 降级能力） | 必验（L2 功能） | 加载在线图片模式文档或粘贴 HTML 生成 Markdown 后停止后端进程，点击导出 `.md` 与单 HTML（保留链接） | 后端停止不影响前端 Blob 生成与下载，`.md` 与单 HTML 正常落盘且内容完整 | Agent（Chrome 实测） | 未验证（步骤 4 计划阶段，尚未执行） | 计划归档至 `docs/test/evidence/M1/M1-6-r1/`；失败时保留原始命令输出/截图并登记 Bug 或差异，修复重跑后补证归档 |

- **验证步骤**：下载文件落盘测试使用受控测试目录并在测试后清理大体积临时下载包，将独立校验脚本报告、JSON 结果与截图归档到 `docs/test/evidence/M1/M1-6-r1/`；重启后端严格确认 PID 归属本流程。
- **质量门控**：前后端 lint/类型/测试全绿；契约回归脚本 exit 0；真实浏览器导出落盘校验脚本 exit 0。
- **验收标准**：
  - `httpAdapter` 已覆盖全部 5 个接口真实 HTTP 调用，5C Mock 在生产/开发默认运行路径中被完全替代（Mock 仅测试用）。
  - 图片双模式进度/重试/取消/双向切换和四种导出通道在真实后端下全部验证通过，满足零本地死链、零脚本与手改保护。
  - 步骤 6 整阶段交付物、契约回归报告与证据齐备，提交用户验收（通过后进入步骤 7）。
- **基线证据**：无（非重构任务；前置需求与架构基线为已验收 PRD v0.7 与 `M1-3-r2` 技术架构 v1.1）
- **证据落点**：计划统一归档至工作区持久目录 `docs/test/evidence/M1/M1-6-r1/`（未被 `.gitignore` 忽略，本地持久保留；任务执行后回填实际存在的报告、日志与截图链接，不将长期证据只放在 `%TEMP%` 或 `.artifacts/`）

### 待验证线索

- 2026-12-24 待验证线索：Chrome 自动下载多个文件时的“下载多个文件权限提示”对连续触发 `.md` 下载的影响；验证方式：单次导出动作只触发一次 Blob 下载（离线包一次打成一个 ZIP），不连续逐个触发 `<a download>`，规避浏览器多文件拦截。

### 风险与恢复

- **风险**：存活终检重下成功后后端返回的新文件名与导出副本 `.md` 中旧 `images/` 文件名不一致，会造成新引入的 ZIP 内死链；本任务专门增加“导出副本同步重写为新文件名 token”逻辑与单测。
- **兼容性**：不改变 API 契约，所有导出格式与浏览器文件交互符合冻结 PRD。
- **回滚/恢复**：代码级问题按具体模块修复并回归，不长期回退到 Mock。

---

## 阶段完成结果

> 阶段完成时只记录实际产出与偏差；任务状态和阶段验收结论统一写入 [project-progress.md](../../project-progress.md)。

- **实际产出**：未执行（当前为步骤 4 任务拆解与开发计划阶段，本阶段尚未启动实施）
- **方案偏差**：无（尚未执行）
- **外溢发现**：无（步骤 4 计划阶段未开展本阶段业务实施）
- **遗留项**：无
- **验收摘要**：未提交（本阶段尚未进入实施；正式提交验收时按 `22-stage-gates.md` 第九节在本节追加当次验收摘要并关联进度文件中的稳定提交锚点，不覆盖历史修订摘要）
- **关联记录**：PRD [prd.md](../../../prd/prd.md)、技术架构 [tech-arch.md](../../../tech/tech-arch.md)、API 契约 [api-contract.md](../../../tech/api-contract.md)、开发环境 [dev-info.md](../../../info/dev/dev-info.md)、进度 [project-progress.md](../../project-progress.md)；当前无 CHG 或 Bug
