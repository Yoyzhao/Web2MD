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
| T-040 | URL正式整合 | 在 5C 与 5D 整阶段均验收通过的基础上，对 URL 链路做正式汇合版本全边界真实联调与 5B 契约一致性回归 | `web/src/api/httpAdapter.ts`、`client.ts` 与整合回归脚本、页面联调验证 | [任务详情](#t-040) |
| T-041 | 文件导入整合 | 对接真实 API-3 文件导入、`refs`/`previewUrl`/`resolvedUrl` 预览与 `sourceType='resource'` 零外网落盘及过期恢复 | 前端文件导入控制器分支、`refs` 匹配逻辑与 `LeftPanel` 预览替换核对 | [任务详情](#t-041) |
| T-042 | 图片与导出整合 | 绑定真实 `ExportIo`（`previewUrl` 实拉与 API-4 重下），跑通图片进度/重试/取消与四种导出落盘并做 5 接口契约回归 | 导出 IO 绑定模块/controller 导出方法与契约回归脚本 | [任务详情](#t-042) |

> 本表只用于阶段内任务定位。状态、负责人、优先级、调度依赖、阻塞和下一步以 [project-progress.md](../../project-progress.md) 任务池为准，不在此复制。

<a id="t-040"></a>
## URL 主链路正式汇合整合回归（双入口形态、全错误边界与接口契约核对）

任务 ID：T-040

### 目标与边界

#### 目标
确认已在早期验证过的 URL 链路在最终汇合版本上完全符合 v1.2 契约与 PRD P0-1 全部 6 场景、P0-8 相关边界，并通过正式步骤 6 门控。

#### 范围内
- 前置门控核对：检查 `project-progress.md` 中步骤 5C 与 5D 整阶段均已达到准入口径（标准路径为 `已完成 + 已通过`），未达前不进入本任务
- 运行入口契约核对：确认默认运行页面（无测试注入时）`deps.api` 注入的是真实 `httpAdapter`（生产构建与开发默认路径均不使用 `mockAdapter`；Mock 仅供单测与显式测试注入）；在 `http://127.0.0.1:5180`（Vite 代理）与 `http://127.0.0.1:18080`（同源构建托管，先执行 `pnpm --dir web build`）两种入口形态下各跑一轮 URL 主链路
- 覆盖 PRD `P0-1` 全部 6 个 Given/When/Then 真实浏览器场景：① 公网可访问标准文章 URL 自动抓取转换左右展示；② 内网开关关闭抓 `127.0.0.1`/私网被拒返回安全原因且无目标连接；③ 内网开关开启可抓本机测试页但 `file:///C:/test.html` 仍被拒且单次开关不残留到下一请求；④ GBK 未声明 charset 自动识别与手动指定编码重抓中文无乱码（含 `gb2312` 别名传值返回 `gb18030` 展示）；⑤ 连续重定向 >5 次与重定向到未授权内网中止并提示；⑥ `application/pdf` 或 HTTP 403 显示对应业务说明且**保留上一次成功左右栏结果**
- 超时与错误体细节回归：用慢响应本机测试端点验证服务端 15s 超时返回结构化 `UPSTREAM_TIMEOUT`（客户端 18s 超时未到之前先收到 504 JSON，错误提示为服务端友好文案而非笼统网络失败），`ErrorBody.requestId` 非空且与 `X-Request-Id` 对应；SPA 空壳警告与非 UTF-8 警告文案展示正确；取消慢请求后前端终止且后端关闭上游连接

#### 范围外
- 不把 URL 早期开发期验证结果直接冒充本阶段正式整合回归（本任务必须在汇合最终代码上重新执行并留证）
- 不为通过测试修改冻结 API 字段（发现不一致按归属修正实现对齐契约）

#### 不变项（重构任务必填）
- 无（非重构任务）

### 技术方案

#### 影响位置
- **页面/组件/状态**：前端默认适配器与输入/错误展示核对
- **服务端路由/服务/API**：`POST /api/v1/fetch`、`GET /api/v1/health` 在 5180 代理与 18080 同源下真实调用
- **数据模型/迁移/存储**：测试记录与证据 JSON/截图归档

#### 模块协作（新增模块或跨模块时按需填写）

与 `int_file`/`int_image_export` 共同组成步骤 6 全部工作，三者完成后提交步骤 6 整阶段验收。

#### 实现说明

- 同源 `18080` 测试需先构建 `web/dist` 且由后端 `SpaStaticFiles` 托管（若 URL 拼接或代理配置只在 `5180` 可用会在同源下暴露，必须两种入口都跑）。
- 公网 URL 选 1～2 个稳定公开文章低频访问，确定性断言以本机可控测试站为主保证可重复。

#### 权威文档引用
- **API 契约**：[api-contract.md](../../../tech/api-contract.md) v1.2（第 2/3/5.2/5.3 节与第 6 节）
- **技术架构**：[tech-arch.md](../../../tech/tech-arch.md) 2.5 节链路 A 与 12.3 节降级运行
- **环境事实**：[dev-info.md](../../../info/dev/dev-info.md) 第 1～5 节与第 7 节（精确版本、目录入口、命令、固定端口 5180/18080、环境变量键名）
- **项目规则**：[project-rules.md](../../../rules/project-rules.md) 第 1～4 节（北极星最高准则、术语、技术栈与转换正确性硬约束、安全与数据边界）

### 实施步骤

1. 核对步骤 5C/5D 已达准入口径并启动双服务（记录端口 PID 归属）。
2. 运行自动化契约/集成脚本核对真实后端成功与错误响应键名、`WarningItem.code` 枚举与 `requestId` 非空。
3. 在 Chrome DevTools MCP `isolatedContext` 分别于 `5180` 和 `18080` 执行 P0-1 六场景与慢响应 15s 超时/取消测试并截图归档至 `docs/test/evidence/M1/M1-6-r1/`。
4. 修复发现的整合差异并复跑相关单测与回归，更新证据。

### 技术输入与交付

- **输入产物**：步骤 5C 与步骤 5D 均已整阶段验收通过（`已完成 + 已通过`）
- **历史关联**：无（首轮开发，无既有旧版本功能或历史返工任务）
- **输出产物**：`docs/test/evidence/M1/M1-6-r1/` URL 正式汇合整合测试报告与截图（计划路径以代码格式列出，待本任务执行时创建）
- **对接阶段**：与 T-041/T-042 一起支撑步骤 6 整阶段验收

### 验证与验收

> 实现前列计划，执行后补实际结果。验证按 [project-rules.md](../../../rules/project-rules.md) 与 [tech-arch.md](../../../tech/tech-arch.md) 的分层工具矩阵执行，必验项与阶段反馈按 `22-stage-gates.md` 验收分工区分。

| 验收内容与依据 | 必验或阶段反馈 | 前置条件与验证步骤 | 预期结果 | 工具或确认人 | 实际结果与判定 | 证据或补证动作 |
|---|---|---|---|---|---|---|
| P0-1 全部 6 个 Given/When/Then 在真实前后端下 100% 通过 | 必验（L2 功能） | 在 `5180` 与 `18080` 两种入口用真实页面执行 P0-1 六场景并记录断言 | 6/6 场景在两种入口均通过；内网拦截零目标连接、错误保留上次结果、GBK/别名编码无乱码且 `charset` 如实 | Agent（Chrome 隔离实测） | **通过**：`5180` 与 `18080` 各 15/15 场景断言通过，P0-1 六场景 6/6 双入口全过。公网 `https://www.rfc-editor.org/rfc/rfc9110.html` 两入口均 200 转 Markdown（638057 字符）；内网关闭拦截 `SSRF_BLOCKED` 且测试站目标 TCP 命中 0、保留上次结果；开启后抓本机成功且 `allowPrivate` 单次后自动复位 false（立即复用再次被拦），`file:///C:/test.html` 仍被拒；GBK 未声明 charset 自动识别 `gb18030` 无乱码（`NON_UTF8_CONVERTED`），`gb2312` 别名手动指定归一返回 `gb18030` 并由新增编码徽标直接展示；连续重定向仅跟随 5 跳（测试站计 6 次请求）报 `REDIRECT_LIMIT_EXCEEDED`，重定向至恒拒地址报 `REDIRECT_SSRF_BLOCKED`；PDF 报 `NON_HTML_RESPONSE`（含 `application/pdf`）与 HTTP 403 报 `UPSTREAM_HTTP_ERROR` 均完整保留上次 Markdown | 报告 `docs/test/evidence/M1/M1-6-r1/t040-url-integration-report.json`；截图 `docs/test/evidence/M1/M1-6-r1/screenshots/t040-*.png`（PNG 按仓库 `.gitignore` 规则仅本地留证不入库）；脚本 `tests/e2e/t040UrlIntegration.cjs`（用 Node 24 `& 'D:\nvm\v24.24.0\node.exe' tests/e2e/t040UrlIntegration.cjs` 可复跑） |
| 15s 服务端超时优先返回结构化 `UPSTREAM_TIMEOUT` 且 `ErrorBody` 四键非空 | 必验（L1 技术） | 请求本机慢响应端点（延迟 >20s 或挂起流）测实际错误返回 | 前端在 <18s 内收到服务端 15s 504 `UPSTREAM_TIMEOUT` JSON 错误体；`code`/`message`/`details`/`requestId` 四键齐全且 `requestId` 非空 string | Agent（真实计时请求） | **通过**：直连与浏览器双通道验证。直连 `POST /api/v1/fetch` 对 `/slow-timeout` 返回 HTTP 504 `UPSTREAM_TIMEOUT`（耗时约 15.0s，<18s），`error` 严格四键 `code`/`message`/`details`（非 null，含 `phase`）/`requestId`（非空 string 且等于 `X-Request-Id` 响应头）。浏览器端 `5180` 实测 **15047ms**、`18080` 实测 **15060ms** 收到 HTTP 504 并展示服务端文案「目标站点响应超时…」（非客户端 `CLIENT_TIMEOUT` 文案），`data-request-id` 与响应头 `X-Request-Id` 完全一致，上次成功结果保留 | 报告 `t040-url-integration-report.json` 的 `l1DirectContractChecks` 与 `entries.*` 超时项；截图 `screenshots/t040-5180-upstream-timeout-15s.png`、`t040-18080-upstream-timeout-15s.png` |
| 默认入口确认走真实 `httpAdapter` 且 Mock 不进生产默认路径 | 必验（L1 技术） | 扫描生产构建 chunk 与运行时 Network 请求来源 | 默认页面运行发起的接口请求为真实 HTTP（非静态 Mock 拦截）；Mock 适配器仅测试代码引用 | Agent（脚本扫描 + Network 核对） | **通过**：`App.tsx` 默认注入 `httpAdapter`；非测试 `.ts/.tsx` 源码中 `mockAdapter` import 为 **0** 处，`sourceRef.ref` 为 **0** 处；生产构建 `web/dist/assets/*.js`（7 个 chunk）中 Mock 特征串（`Mock 技术示例文章`、`1.0.0-mock`、`cdn.example.com/mock-pic.png`、`createMockAdapter`）命中 **0**；双入口运行时 Network 中 `GET /api/v1/health` 与 `POST /api/v1/fetch` 均为真实 HTTP 且带后端 `X-Request-Id` 响应头 | 报告 `staticAndMockCheck`（`pass=true`）与各入口 `ENTRY-HEALTH` 项 |
| SPA 空壳/非 UTF-8 警告文案展示与慢请求主动取消（前端终止且后端关闭上游连接） | 必验（L1+L2） | 在 `5180` 与 `18080` 分别抓取 SPA 空壳测试页、GBK 页与慢滴漏端点并在加载中点击「取消抓取」，核对警告列表、提示级别与测试站上游 TCP 断开记录 | SPA 空壳展示 `LIKELY_SPA_SHELL` 警告、非 UTF-8 展示 `NON_UTF8_CONVERTED` 警告；取消后前端恢复可输入且保留上次结果、无红色 `CLIENT_ABORTED` 错误条，测试站在 5s 内检测到后端关闭上游连接 | Agent（Chrome 隔离实测 + 测试站连接日志） | **通过（含 `Bug-003` 修复后重验）**：SPA 页 `LIKELY_SPA_SHELL`（含「依赖 JavaScript 动态渲染」说明）与 `NON_UTF8_CONVERTED` 警告均正确展示。首次实测发现「前端取消后后端未取消抓取、上游 TCP 空跑至 15.5s 超时才关闭」，按调试规则登记 `Bug-003` 并测试先行修复 `server/app/api/fetch.py`（新增 `test_fetch_disconnect.py` 2 项，失败日志 `logs/bug003-repro-fail.log`、转绿 `logs/bug003-repro-pass.log`）。修复重验双入口点击「取消抓取」后前端 <3s 恢复按钮、无红色 `CLIENT_ABORTED`、保留上次结果，上游 TCP 分别在取消后 **1054ms**（5180）与 **643ms**（18080）被后端关闭（`ConnectionAbortedError`） | 报告 `t040-url-integration-report.json`；Bug 记录 `docs/debug/bug-record.md` [Bug-003] 与 `docs/debug/bug-index.md`；质量门控日志 `logs/t040-tsc.log`（0）、`t040-eslint.log`（0）、`t040-vitest.log`（180/180）、`t040-vite-build.log`（0）、`t040-pytest-all.log`（200/200），后端 ruff/mypy exit 0 |
| 静态页面内联 JS 入场占位隐藏（如微信公众号 `#js_content` `visibility:hidden; opacity:0`）正文完整保留且左栏预览可见（`Bug-004`） | 必验（L1+L2） | 以用户实测微信公众号 URL 与内联占位隐藏合成样本，在 `smart`/`denoised-full`/`raw-full` 下运行管线并检查左栏预览计算可见性与可见文本；同时确认含 `display:none`、`hidden` 属性、`aria-hidden="true"` 的真实隐藏去噪块仍被正确清理 | 正文段落与表格完整进入 Markdown（正文 textChars 不再被裁到只剩标题），无「在小说阅读器读本章」类浮层替代正文，左栏预览可见正文段落，真实隐藏去噪回归不破坏；测试先行失败复现后再修复转绿 | Agent（Vitest + Chrome 隔离实测） | **通过（`M1-6-r2` 候选）**：测试先行在未修复代码跑出 4/4 目标断言失败（`smart`/`denoised-full`/`raw-full` 缺正文哨兵、预览 `#js_content` 为 `hidden`），最小修复后 **5/5 通过**（含 `display:none`、含 `display:none` 组合、`hidden` 属性、纯 `opacity:0`、`aria-hidden` 内联样式均不被误改写的负向保护）。真实微信公众号 URL `https://mp.weixin.qq.com/s/Y2Yy3NM16FfT-Edqi_SI1w` 在 `18080` 与 `5180` 双入口浏览器隔离实测 **16/16 通过**：`smart` 正文 `textChars` 从 73 恢复至 **10914**（原始 11196，97.5%），表格 **11/11**、标题 **21/21** 全部恢复；左栏默认预览可见正文 13035 字符，完整网页预览 `visibility: visible` 可见正文 13294 字符；`denoised-full`/`raw-full` 亦完整保留，无错误提示与页面异常 | 复现失败 [bug004-repro-fail.log](../../../test/evidence/M1/M1-6-r2/logs/bug004-repro-fail.log)、转绿 [bug004-repro-pass.log](../../../test/evidence/M1/M1-6-r2/logs/bug004-repro-pass.log)、双入口实测报告 [wx-bug004-browser-verify.json](../../../test/evidence/M1/M1-6-r2/wx-bug004-browser-verify.json)；测试文件 `web/src/core/pipeline/bug004EntranceHidden.test.ts`；预览截图 `docs/test/evidence/M1/M1-6-r2/screenshots/wx-*.png`（PNG 按 `.gitignore` 本地留证）；全量回归报告在 `docs/test/evidence/M1/M1-6-r2/` |

- **验证步骤**：在对应包工作目录执行测试与静态检查，测试临时文件用受控临时目录并在结束后清理；浏览器验证使用独立隔离环境。
- **质量门控**：前后端 lint/type/test 保持全绿；URL 正式整合断言全部通过。
- **验收标准**：
  - P0-1 六场景在 `5180` 与 `18080` 双入口全部真实通过，15s 超时错误体与契约一致。
  - 证据归档于 `docs/test/evidence/M1/M1-6-r1/`，作为步骤 6 阶段验收组成部分。
- **基线证据**：无（非重构任务；前置需求与架构基线为已验收 PRD v0.7 与 `M1-3-r2` 技术架构 v1.1）
- **证据落点**：计划统一归档至工作区持久目录 `docs/test/evidence/M1/M1-6-r1/`（位于工作区持久证据目录、未被 .gitignore 忽略；任务执行后回填实际报告、日志与证据链接，临时目录禁用规则遵循 Skill 长期证据归档约定）

### 待验证线索

- 2026-12-24 待验证线索：无额外未证实假设；实现阈值与行为以已验收 PRD、tech-arch 与 api-contract 数据字典为准。

### 风险与恢复

- **风险**：局部实现偏差导致与契约不一致。
- **兼容性**：无（首轮开发，严格遵循已冻结共享契约）。
- **回滚/恢复**：回退本任务新增文件或按本任务前快照恢复对应改动文件，保留验证证据。

<a id="t-041"></a>
## 本地文件导入与包内资源全链路真实对接（`sourceRef.key` 对齐）

任务 ID：T-041

### 目标与边界

#### 目标
打通第二重点“浏览器另存文件导入”真实链路，确保 `ImageSourceRef` 用 `key` 与包内图片预览/落盘/恢复正确。

#### 范围内
- 文件上传提交走真实 `parseFile`（multipart `file`/`forcedCharset`）并核对 `FileParseResponse` 全部字段（`sourceType`/`html`/`baseUrl`/`title`/`charset`/`warnings`/`resourceSetId`/`resources`）通过响应 `zod`
- `sourceRef` 严格按契约 `{ type, key }` 构造（修正 H-1 错误）：命中 `EmbeddedResource` 的图片设 `sourceRef = { type: 'resource', key: item.resourceId }`（**键名 `key` 不是 `ref`**），`originalUrl` 取 `item.resolvedUrl`（非空时）否则 `''`；`type='url'` 时 `key` 为规范化 URL；`type='data'` 时 `key` 为 `dataUriStore` 旁表索引键；图片 URL 收集去重与后续 `local` 提交（controller 从 `sourceRef.key` 映射出 `sourceResourceId`/`url`/`dataUri`）全链路核对一致
- `refs` 前端匹配（精确匹配 `rawSrc`、去 `./`、反斜杠转正斜杠与 URL decode 形式）与左预览包内图片显示：在预览副本构造时把命中的图片 `src`/`data-src` 替换为 `new URL(item.previewUrl, window.location.origin).href`（`5180` 走代理或 `18080` 同源直达）——**同时保证 `onlyInScope=true`（展示 `convertedSourceHtml`）时包内图片也能通过映射正常预览不裂图**（若流水线 Step 7 已将图片绝对化为 `resolvedUrl` 在线地址，预览副本层需结合 `refs`/原属性映射在预览 srcdoc 中优先用 `previewUrl` 展示内嵌图，而送入 Turndown 的 `convertedSourceHtml` 与 Markdown 文本逻辑不被污染）
- `online` 与 `local` 对包内资源规则：`online` 有 `resolvedUrl` 写在线 URL，无在线地址内嵌图保留原相对引用/`data:` 并提示“建议切‘本地下载’导出离线包”（绝不把 `http://127.0.0.1:18080/...` 写进 Markdown）；`local` 走 `sourceType='resource'` + `sourceResourceId` 调 API-4 **零外网落盘**（落盘后 `localPath` 取 `relativePath`，`fromCache=false`）
- 错误与资源恢复：P0-2 用例 5/6（恶意/超 50MB ZIP、`.pdf`/0 字节文件）返回对应业务提示（0 字节显示“上传的文件为空（0 字节）”）且**保留上一次成功左右栏结果**；包内单资源 >10MB 时该图未登记但显示提示警告不影响其他图片；后端重启或 TTL 过期导致 `RESOURCE_EXPIRED`/`RESOURCE_NOT_FOUND` 时预览给出“重新上传原文件”提示，重新导入后恢复

#### 范围外
- 不把后端临时资源 URL 写入 Markdown 源码或导出 `.md`（防后端关闭后死链）
- `sourceRef` 绝不使用 `ref` 键名；不实现批量文件队列（P1）

#### 不变项（重构任务必填）
- 无（非重构任务）

### 技术方案

#### 影响位置
- **页面/组件/状态**：文件输入面板反馈与左栏预览资源替换
- **服务端路由/服务/API**：真实 `POST /api/v1/files/parse`（API-3）、`GET /api/v1/resources/{resourceId}`（API-5）与 API-4 `resource` 分支
- **数据模型/迁移/存储**：`SourceDocument.resources`/`resourceSetId` 与 `ImageAsset.sourceRef`（会话内存）

#### 模块协作（新增模块或跨模块时按需填写）

在步骤 6 汇合后打通真实文件流；完成后与 `int_url`/`int_image_export` 一起支撑步骤 6 验收。

#### 实现说明

- 核对前端按 `sourceRef.key` 读 `resourceId` 与按 `data` 旁表读 `dataUri` 的 controller 代码，消除任何遗留 `.ref` 属性访问（脚本扫描 `sourceRef.ref` 为 0 处）。
- 用本机 Chrome 真实“网页，单个文件（.mhtml）”与“网页，全部（.zip）”另存样本验证，不用手工伪造 MHTML 代替真实浏览器格式。

#### 权威文档引用
- **API 契约**：[api-contract.md](../../../tech/api-contract.md) 5.4 节（API-3 与 `EmbeddedResource` 消费契约 3 条）与数据字典 `ImageSourceRef`
- **技术架构**：[tech-arch.md](../../../tech/tech-arch.md) 5.4 节（`tech-arch` 6.1 与资源映射）及 10.1 节 P0-2 行
- **环境事实**：[dev-info.md](../../../info/dev/dev-info.md) 第 1～5 节与第 7 节（精确版本、目录入口、命令、固定端口 5180/18080、环境变量键名）
- **项目规则**：[project-rules.md](../../../rules/project-rules.md) 第 1～4 节（北极星最高准则、术语、技术栈与转换正确性硬约束、安全与数据边界）

### 实施步骤

1. 核对并修正文件资源 `ImageAsset` 构建与 controller 取值全部使用 `sourceRef.key`，跑通相关 Vitest。
2. 准备真实浏览器另存 `.mhtml`/`.zip` 样本与 UTF-8/GBK HTML、恶意 ZIP/空文件样本，启动双服务在 `5180` 与 `18080` 用隔离 Chrome 执行 P0-2 全部 6 场景与 P0-9 内嵌零外网落盘场景。
3. 验证后端重启后旧资源失效提示与重新上传恢复流程，截图与 Network 记录归档至 `docs/test/evidence/M1/M1-6-r1/`。

### 技术输入与交付

- **输入产物**：T-040 正式汇合环境就绪；API-3/4/5 已在 5D 全部就绪
- **历史关联**：无（首轮开发，无既有旧版本功能或历史返工任务）
- **输出产物**：`docs/test/evidence/M1/M1-6-r1/` 文件导入整合报告与真实另存样本验证记录（计划路径以代码格式列出，待本任务执行时创建）
- **对接阶段**：与 `int_url`/`int_image_export` 一起支撑步骤 6 整阶段验收

### 验证与验收

> 实现前列计划，执行后补实际结果。验证按 [project-rules.md](../../../rules/project-rules.md) 与 [tech-arch.md](../../../tech/tech-arch.md) 的分层工具矩阵执行，必验项与阶段反馈按 `22-stage-gates.md` 验收分工区分。

| 验收内容与依据 | 必验或阶段反馈 | 前置条件与验证步骤 | 预期结果 | 工具或确认人 | 实际结果与判定 | 证据或补证动作 |
|---|---|---|---|---|---|---|
| P0-2 全部 6 场景与包内资源预览/链接绝对化在真实链路通过 | 必验（L2 功能） | 在真实 Chrome 隔离环境上传 UTF-8/GBK `.html`、`.mhtml`、`.zip`、恶意 ZIP 与 `.pdf`/空文件 | P0-2 6/6 场景符合预期；左预览包内图片正常显示（含 `onlyInScope=true` 预览态）、链接按原页面绝对化不含 localhost；0 字节提示空文件且错误不清空上次结果 | Agent（Chrome 实测） | **通过**：`5180` 与 `18080` 双入口各 11/11 场景断言通过，P0-2 六场景 6/6 全过。UTF-8 `.html` 转 Markdown 且相对链接按 canonical 绝对化为 `https://blog.example.com/posts/chapter/section.html`；GBK `.htm` 无乱码、`charset` 如实 `gb18030` 并由编码徽标展示；`.mhtml` 用本机 Chrome 原生 `Page.captureSnapshot({format:"mhtml"})` 另存生成（文件头 `From: <Saved by Blink>` / `Snapshot-Content-Location`，非手工伪造），正文提取正确且 `onlyInScope=true` 与 `onlyInScope=false` 两种态下包内图片均替换为同源 `previewUrl` 且 `naturalWidth>0` 不裂图；ZIP（含 `_files`）定位主 HTML 并映射图片预览、链接绝对化不含 localhost；恶意 Zip Slip ZIP 报 `ZIP_SLIP_DETECTED` 且测试站临时目录外未生成 `evil.html`、超 50MB 解压 ZIP 报 `ZIP_LIMIT_EXCEEDED`；`.pdf` 前端预检提示格式列表（后端直测 415 `UNSUPPORTED_FILE_TYPE` 及伪装 `.zip` 415 同步验证）与 0 字节 `.html`（后端 400 `INVALID_PARAMS` `reason=EMPTY_FILE`）界面显示「上传的文件为空（0 字节）」且全部保留上次 Markdown。范围内附加场景亦实测通过：无基准 ZIP `online` 保留原相对引用并提示「建议切换到『本地下载』导出离线包」（Markdown 零 `127.0.0.1`/`/api/v1/resources/` 污染），单资源 >10MB 跳过登记并展示 `LOCAL_RELATIVE_RESOURCE_UNMAPPED` 警告不影响其余图片预览转换 | 报告 `docs/test/evidence/M1/M1-6-r1/t041-file-integration-report.json`；截图 `docs/test/evidence/M1/M1-6-r1/screenshots/t041-*.png`（PNG 按 `.gitignore` 规则本地留证）；复跑脚本 `tests/e2e/makeFileFixtures.py` 与 `tests/e2e/t041FileIntegration.cjs`（Node 24 执行 `& 'D:\nvm\v24.24.0\node.exe' tests/e2e/t041FileIntegration.cjs`） |
| `sourceRef` 统一为 `{ type, key }` 且 `local` 内嵌资源零外网落盘 | 必验（L1+L2） | 静态扫描源码 `sourceRef.ref` 为 0；上传含内嵌图 MHTML 切 `本地下载` 并监听 Network | 代码中 `sourceRef.ref` 0 处；`local` 模式下 Markdown 变 `images/img-...` 且内嵌图全部经 `sourceType='resource'` 落盘、外网图片请求数为 0 | Agent（扫描 + Chrome Network） | **通过**：源码 `web/src` 中 `sourceRef.ref` 静态扫描 **0** 处（`ImageSourceRef` 统一 `{ type, key }`）。包内 `EmbeddedResource` 图片即便已被流水线 Step 7 绝对化为 `resolvedUrl`，`sourceRef` 仍归 `{ type: "resource", key: item.resourceId }`（修复了 `assetMap.ts` 原优先归为 `url` 导致本地模式走外网的缺陷，`engine.ts` 同步补齐 `targetAliases` 映射），`originalUrl` 为 `resolvedUrl` 否则 `""`。Chrome 实测 MHTML 切 `本地下载`：API-4 请求项 `sourceType` 全部为 `resource`（`sourceResourceId` 对齐 `resourceId`），全部 `ready` 落盘、Markdown 改写为 `images/img-...` 且测试站外网图片请求命中为 **0**；右栏渲染预览 `images/...` 经 `previewUrl` 映射显示不裂图；切回 `online` 全部还原原在线 URL。无基准内嵌 ZIP 切 `local` 同样 2/2 `ready` 且测试站外网图片请求为 **0**。`online` 默认态未触发 API-4 批量下载请求 | 报告 `t041-file-integration-report.json` 各入口 `P0-2-3`、`P0-9 / T-041`、`local → online` 与 `无基准内嵌 ZIP` 项；截图 `screenshots/t041-*-p0-9-resource-local-zero-external.png`、`screenshots/t041-*-no-base-local-zero-external.png`；新增前端单测 `assetMap`/`sessionController`（Vitest 183/183 通过，`logs/t041-vitest.log`；tsc/eslint/build 均 exit 0） |
| 后端重启/资源过期后的提示与重新导入恢复有效 | 必验（L2 功能） | 加载 ZIP 后重启后端使旧 `resourceId` 失效，观察提示并重新上传原文件 | 出现明确过期/重新导入提示；重新导入生成新 `resourceId` 后左预览图片恢复正常显示 | Agent（Chrome 实测） | **通过**：双入口加载同一 ZIP 后（重启前包内预览 `naturalWidth` 均 >0），核实进程归属（仅停 `uvicorn`/`python` 18080 服务进程树）并重启后端。旧 `previewUrl` 实测返回 **404 `RESOURCE_NOT_FOUND`**；在不刷新浏览器页面的情况下双入口均弹出 `http:RESOURCE_NOT_FOUND` 提示，文案明确「临时资源已不存在…请重新导入原文件或重新下载图片」，含可见「重新导入原文件」按钮（`data-recovery-action="reimport-source-file"`），Markdown 未被写入临时地址。点击该按钮后自动切到 `file` Tab 且展开「浏览器另存指引」（`#save-guide-box.open === true`）；重新上传原 ZIP 后生成全新 `resourceSetId` 与全新 `resourceId`（与旧值零重叠），旧的 `http:RESOURCE_NOT_FOUND` 提示被清除，左预览图片新 `previewUrl` 全部恢复 `naturalWidth>0` 正常显示。实现中补充了 `sessionController` 的资源探活（`focus`/`visibilitychange` 回前台与新加载触发，不依赖沙箱可读）及探活序号守卫（消除旧在途探活晚于新文档到达的竞态） | 报告 `t041-file-integration-report.json` 的 `restartRecovery` 与 `backendRestartInfo`（含重启前后 PID 与标准入口 `python -m app` 命令）；截图 `screenshots/t041-5180-resource-expired-after-restart.png`、`screenshots/t041-18080-resource-expired-after-restart.png`、`screenshots/t041-5180-recovered-after-reimport.png`、`screenshots/t041-18080-recovered-after-reimport.png` |

- **验证步骤**：在对应包工作目录执行测试与静态检查，测试临时文件用受控临时目录并在结束后清理；浏览器验证使用独立隔离环境。
- **质量门控**：前端/后端静态与单元测试全绿；P0-2 六场景与 `sourceRef` 检查全部通过。
- **验收标准**：
  - P0-2 六场景在真实前后端通过，文件内嵌图片预览与零外网落盘可用。
  - `sourceRef` 键名全链路统一为 `key`，无任何 `.ref` 残留，临时地址不污染 Markdown。
- **基线证据**：无（非重构任务；前置需求与架构基线为已验收 PRD v0.7 与 `M1-3-r2` 技术架构 v1.1）
- **证据落点**：计划统一归档至工作区持久目录 `docs/test/evidence/M1/M1-6-r1/`（位于工作区持久证据目录、未被 .gitignore 忽略；任务执行后回填实际报告、日志与证据链接，临时目录禁用规则遵循 Skill 长期证据归档约定）

### 待验证线索

- 2026-12-24 待验证线索：无额外未证实假设；实现阈值与行为以已验收 PRD、tech-arch 与 api-contract 数据字典为准。

### 风险与恢复

- **风险**：局部实现偏差导致与契约不一致。
- **兼容性**：无（首轮开发，严格遵循已冻结共享契约）。
- **回滚/恢复**：回退本任务新增文件或按本任务前快照恢复对应改动文件，保留验证证据。

<a id="t-042"></a>
## 图片双模式、受控字节拉取与四种导出真实整合及全接口契约回归

任务 ID：T-042

### 目标与边界

#### 目标
完成前端所有后端消费面的真实整合收口，验证四种导出在真实后端下零死链、字段契约 100% 一致。

#### 范围内
- 真实 `ExportIo` 实现（供 `export_core` 注入）：`fetchResourceBytes(asset)` 按契约 L441 用 **`fetch(previewUrl, { cache: 'no-store' })` 实拉字节**并检查响应 2xx、字节非空且非 HTML 头；`downloadImageItems` 调真实 `downloadImages`（API-4）后用返回的新 `previewUrl` 拉取字节与 `fileName`/`relativePath` 返回给存活终检
- 存活终检整合闭环：重下成功后若新 `relativePath` 与原 `localPath` 不同，在导出副本 `exportMarkdown` 同步 token 替换（并触发一次 reducer 更新或在导出摘要中说明同步范围——严格按契约 L442 以 `exportMarkdown` 引用集合与 `exportFiles` 键集合严格相等为准）；完成 `imageSummary` 5 键计数弹提示（`embedded`/`keptOnline`/`removed`/`localReady`/`inlinedBytes`）
- 图片双模式真实链路（P0-9 用例 1～8）：用本机可控图片服务（正常图、`wx_fmt` 无后缀 JPEG、同名不同 URL、防盗链无 Referer 403/带 Referer 200、HTML 假图、慢图、内网图）验证默认 `online` 不发批量下载；切 `local` 进度胶囊/10 项子批实时更新/取消提示与保留/失败明细重试（只提失败子集）/二次确认移除/双向模式切换保手改/代码块字符串不动/右预览 `previewUrl` 映射显示
- 四种导出真实落盘验证（P0-7 用例 1～10）：通过 CDP `Browser.setDownloadBehavior`（或 MCP 下载目录配置）把浏览器真实下载的 `.md`、离线 ZIP、单 `.html` 落盘到受控目录，目录直写用测试授权目录验证同名确认；独立 Python 脚本从磁盘检查 `.md` 无 BOM 全 LF、ZIP 内 `<标题>.md`+`images/` 引用全存在且非空、单 HTML 内嵌/回退正确无 `images/` 与 `<script>`；模拟 TTL 过期执行用例 9 验证自动重下或回退
- 全 5 接口真实 HTTP 契约回归脚本（可重复执行）：对运行中后端 `127.0.0.1:18080` 发起 API-1～API-5 成功与代表性错误请求，逐项断言 HTTP 状态码（含 0 字节上传 **400** `INVALID_PARAMS`、普通参数错 **422**）、camelCase 键名、数据字典精确字段集合（含 `ImageItemResult.relativePath`/`fromCache`/`byteSize` 等 11 键、`ImageBatchResponse.batchId`、`HealthResponse.apiVersion`）、`ErrorBody` 四键非空（`requestId` 非空 string、`details` 非 null）、multipart `forcedCharset` 与 API-5 `Cache-Control: no-store`/`nosniff`/无 304 行为

#### 范围外
- 导出文件绝不写未终检的 `images/...` 或残留 `images/` 在单 HTML 中
- 本任务不替代步骤 8 的 50 次 P95 压测或全量基准统计（聚焦整合正确性）

#### 不变项（重构任务必填）
- 无（非重构任务）

### 技术方案

#### 影响位置
- **页面/组件/状态**：导出确认/完成摘要与图片明细在真实后端下的表现
- **服务端路由/服务/API**：真实 API-4、API-5 及全部 5 接口契约回归
- **数据模型/迁移/存储**：浏览器真实落盘的导出文件（受控测试目录，验证后清理大体积临时包并保留报告）

#### 模块协作（新增模块或跨模块时按需填写）

整合 `export_core`（T-027 导出器）、`controller` 图片调度与后端全部接口 → 完成后提交 **步骤 6 整阶段用户验收（`M1-6-r1`）**。

#### 实现说明

- 落盘回读脚本使用独立进程读取磁盘文件（不读前端内存 `ConversionResult`），保证看到的是用户真实拿到的文件内容。
- 5 接口契约回归脚本在每次字段不匹配时立即 fail 退出并打印字段差集，归档 JSON 报告到 `docs/test/evidence/M1/M1-6-r1/`。

#### 权威文档引用
- **API 契约**：[api-contract.md](../../../tech/api-contract.md) v1.2 第 5 章全部 5 接口与 5.6 节存活终检规则
- **技术架构**：[tech-arch.md](../../../tech/tech-arch.md) 6.1～6.3 节导出硬保证与存活终检
- **环境事实**：[dev-info.md](../../../info/dev/dev-info.md) 第 1～5 节与第 7 节（精确版本、目录入口、命令、固定端口 5180/18080、环境变量键名）
- **项目规则**：[project-rules.md](../../../rules/project-rules.md) 第 1～4 节（北极星最高准则、术语、技术栈与转换正确性硬约束、安全与数据边界）

### 实施步骤

1. 实现真实 `ExportIo` 并接入 controller/UI 导出动作与图片摘要提示，补充重下新文件名同步的单测。
2. 用本机可控图片源与真实另存样本在 `5180` 和 `18080` 隔离 Chrome 执行 P0-9 与 P0-7 真实整合场景并落盘回读。
3. 编写并运行全 5 接口契约回归脚本（覆盖所有精确字段键集合与状态码边界），把报告与截图归档到 `docs/test/evidence/M1/M1-6-r1/`。
4. 完成后更新 `project-progress.md` 步骤 6 任务状态与 `M1-6-r1` 验收记录（含不可变快照）并提交步骤 6 用户验收。

### 技术输入与交付

- **输入产物**：T-041 完成且步骤 6 前两项整合已通；`export_core` 导出器已在 5C 交付
- **历史关联**：无（首轮开发，无既有旧版本功能或历史返工任务）
- **输出产物**：导出 IO 绑定模块/controller 更新、`tests/contract/` 全接口契约回归脚本、`docs/test/evidence/M1/M1-6-r1/` 导出落盘回读与契约回归报告（计划路径以代码格式列出，待本任务执行时创建）
- **对接阶段**：步骤 6 整阶段用户验收（通过后进入步骤 7）

### 验证与验收

> 实现前列计划，执行后补实际结果。验证按 [project-rules.md](../../../rules/project-rules.md) 与 [tech-arch.md](../../../tech/tech-arch.md) 的分层工具矩阵执行，必验项与阶段反馈按 `22-stage-gates.md` 验收分工区分。

| 验收内容与依据 | 必验或阶段反馈 | 前置条件与验证步骤 | 预期结果 | 工具或确认人 | 实际结果与判定 | 证据或补证动作 |
|---|---|---|---|---|---|---|
| P0-9 图片双模式与 P0-7 导出 10 场景真实整合符合零死链/手改保护 | 必验（L2 功能） | 在真实浏览器跑图片下载/取消/重试/移除与四种导出落盘独立磁盘校验（含 TTL 过期导出用例 9） | P0-9 与 P0-7 相关场景全部通过；ZIP 中每个 `images/` 引用有非空真实文件；单 HTML 无 `images/` 残留和 `<script>`；失败/过期有正确回退与计数提示；手改文字不被覆盖 | Agent（Chrome 实测 + 独立磁盘脚本） | **通过**：P0-9 报告 **19/19** 通过（`18080` 13/13、`5180` 6/6）；P0-7 报告 **17/17** 通过（`18080` 12/12、`5180` 5/5，单次完整运行）。P0-9 用例 1～8 全过：默认 `online` 图片为绝对在线 URL 且 API-4 请求 0；切 `local` 后含 `wx_fmt=jpeg` 无后缀图按真实魔数落盘 `.jpg`；5 处同 URL 只提交下载 1 次共享 `localPath`，同名不同 URL 落盘文件名互不覆盖；`data:` 内嵌图 `sourceType=data` 零外网落盘，MHTML 包内资源 `sourceType=resource` 零外网落盘（T-041 实测外网图片请求 0）；HTML 假图判 `NON_IMAGE_CONTENT` 不落假文件保留原链接且失败明细可见；内网图关闭开关 `SSRF_BLOCKED` 拦截、开启内网开关重试成功（仅提失败子集）且 `file://` 恒拒服务稳定；下载到 10/20 取消提示逐字精确（`X=10` ready 数），其余保留在线且立即导出 ZIP 零死链；重试只提交 3 个失败项；移除失败图片二次确认后执行并提示数量；双向切换保留手改文字与代码块字符串且右预览正常；防盗链首次 403 自动带 `Referer` 重试成功，持续 403 记 `UPSTREAM_HTTP_ERROR`。P0-7 用例 1～10 全过并经独立 Python 进程磁盘回读：`.md` 无 BOM 全 LF 且 online 与右栏逐字一致；离线 ZIP 含 `<标题>.md` 与 `images/` 且引用集合与文件集合严格相等、字节非空魔数通过；目录直写经测试授权目录桥生成 `.md`+`images/` 且同名文件弹确认（取消不改写、确认才覆盖）；单 HTML 保留链接/自动内嵌/online Base64 策略均无 `<script>`、无外部样式表、无 `images/` 或临时地址残留、Frontmatter 不泄漏；非法字符标题 `a/b:c*d?` 清洗为 `a-b-c-d.md` 且自定义文件名生效；三档出处含真实 `title`/`source`/`created` 不编造 `author`/`published`；手改两句后切出处样式仅文首块变化且正文逐字不变（不弹重转确认）；用例 9 经真实重启后端清空内存 TempStore 与 URL 缓存（旧 `resourceId` 实测 404）+ 第 3 张上游真实 403 验证：2 张自动重下成功打入 ZIP 本地引用、1 张回退原在线 URL、零死链并显示回退提示且不修改右栏原文。下载中导出「按当前部分导出/等待下载完成」两分支亦通过 | 报告 [t042-image-modes-report.json](../../../test/evidence/M1/M1-6-r1/t042-image-modes-report.json) 与 [t042-export-flows-report.json](../../../test/evidence/M1/M1-6-r1/t042-export-flows-report.json)；独立磁盘回读脚本 `tests/e2e/verify_exported_files.py`；复跑脚本 `tests/e2e/t042ImageModes.cjs`、`tests/e2e/t042ExportFlows.cjs` 与共享辅助 `tests/e2e/s6ExportHelpers.cjs`；截图 `docs/test/evidence/M1/M1-6-r1/screenshots/t042-*.png`（PNG 按 `.gitignore` 规则本地留证不入库）；重下新文件名同步与存活终检单测 `web/src/core/export/export.test.ts` 在全量 Vitest 中通过（183/183，`logs/final-web-vitest.log`） |
| 全 5 接口真实 HTTP 契约回归 100% 通过（含 `relativePath`/`fromCache`/`batchId` 与 400/422 区分） | 必验（L1 技术） | 运行契约回归脚本对 `http://127.0.0.1:18080` 打全部接口正常/异常样例 | exit 0：所有字段键集合与数据字典一致、`relativePath`/`fromCache`/`batchId` 存在；空文件 400、参数错 422；`ErrorBody` 四键非空 `requestId` 非空；API-5 `no-store` 且每次返回 200 实读字节非 304 | Agent（契约回归脚本） | **通过**：可重复执行的独立脚本 `tests/contract/api_contract_check.py` 对运行中后端 `http://127.0.0.1:18080` 与 Vite 代理 `http://127.0.0.1:5180` 全部通过，**79/79 断言通过（exit 0）**（`18080` 直连 40 项含同源静态托管缓存头与 CSP 核对，`5180` 代理 39 项）。逐项精确核对：`HealthResponse` 3 键（`apiVersion="v1"`）；`FetchResponse` 7 键（`baseUrl===finalUrl`）与 `WarningItem` 9 码枚举/`details`；`FileParseResponse` 8 键、`EmbeddedResource` 7 键与唯一性/previewUrl 推导；`ImageBatchResponse` 3 键、`ImageItemResult` **11 键**（`relativePath`/`fromCache`/`byteSize`/`error` 条件字段精确）、`summary` 4 键恒等式与顺序 `clientKey` 对齐。状态码边界：0 字节上传 **400** `INVALID_PARAMS`（`reason="EMPTY_FILE"`, `byteSize=0`）与普通参数错 **422** `INVALID_PARAMS`（`details.issues` 路径剔除 `body` 前缀）严格区分；`BATCH_EMPTY` 400、`BATCH_ITEMS_EXCEEDED` 400、`UNSUPPORTED_FILE_TYPE` 415、`ZIP_SLIP_DETECTED`/`ZIP_CORRUPT`/`ZIP_NO_HTML` 400、`SSRF_BLOCKED` 403、`REDIRECT_SSRF_BLOCKED` 403、`UPSTREAM_HTTP_ERROR` 502、`NON_HTML_RESPONSE` 502、`REDIRECT_LIMIT_EXCEEDED` 502、`ENCODING_DECODE_FAILED` 422、`UPSTREAM_TIMEOUT` 504 均精确匹配。`ErrorBody` 外层仅 `error` 一键、`error` 严格四键、`details` 非 null、`requestId` 非空且等于 `X-Request-Id` 响应头、无堆栈泄露。multipart `forcedCharset`（含 `gbk`/`gb2312` 归一 `gb18030`）生效；API-5 每次 200 实读非空字节、`Cache-Control: no-store`、`nosniff`、inline ASCII 文件名、带 `If-None-Match` 不返回 304；非法 `resourceId` 400 与不存在 404 均返回 JSON `ErrorBody`。CORS 非白名单无 `Access-Control-Allow-Origin`、白名单 `http://127.0.0.1:5180` 精确回显非 `*` 且预检允许 POST；`index.html` `no-cache`、`/assets/*` immutable、无 `img-src` HTTP CSP、未知 API 路径 404 JSON 不回退 HTML | 报告 [api-contract-regression-report.json](../../../test/evidence/M1/M1-6-r1/api-contract-regression-report.json)（`passed=true`，`totalAssertions=79`）；脚本 `tests/contract/api_contract_check.py`（可重复执行：`python tests/contract/api_contract_check.py`，默认同时测 `18080` 与 `5180`，字段不匹配立即打印 `missing`/`extra` 差集并写报告 exit 1） |

- **验证步骤**：在对应包工作目录执行测试与静态检查，测试临时文件用受控临时目录并在结束后清理；浏览器验证使用独立隔离环境。
- **质量门控**：前后端全量质量检查全绿；契约回归脚本与导出磁盘回读脚本全部 exit 0。
- **验收标准**：
  - 图片双模式与四种导出在真实后端接口下全部跑通且零本地死链。
  - 5 接口真实 HTTP 契约回归 100% 通过，步骤 6 证据齐备可提交用户验收。
- **基线证据**：无（非重构任务；前置需求与架构基线为已验收 PRD v0.7 与 `M1-3-r2` 技术架构 v1.1）
- **证据落点**：计划统一归档至工作区持久目录 `docs/test/evidence/M1/M1-6-r1/`（位于工作区持久证据目录、未被 .gitignore 忽略；任务执行后回填实际报告、日志与证据链接，临时目录禁用规则遵循 Skill 长期证据归档约定）

### 待验证线索

- 2026-12-24 待验证线索：无额外未证实假设；实现阈值与行为以已验收 PRD、tech-arch 与 api-contract 数据字典为准。

### 风险与恢复

- **风险**：局部实现偏差导致与契约不一致。
- **兼容性**：无（首轮开发，严格遵循已冻结共享契约）。
- **回滚/恢复**：回退本任务新增文件或按本任务前快照恢复对应改动文件，保留验证证据。

---

## 阶段完成结果

> 阶段完成时只记录实际产出与偏差；任务状态和阶段验收结论统一写入 [project-progress.md](../../project-progress.md)。

- **实际产出**：步骤 6 全部 3 个整合任务（`T-040`、`T-041`、`T-042`）已完成并通过任务级必验，步骤 6 整阶段提交候选 `M1-6-r1`（`待验收 + 待结论`）。产出包括：① 正式汇合整合验证资产 `tests/contract/api_contract_check.py` 与 `tests/e2e/`（本机可控测试站、显式隔离 BrowserContext 无痕 CDP 驱动、真实 Chrome Blink MHTML/规范 ZIP 样本生成、独立 Python 磁盘回读脚本与四组可复跑浏览器整合脚本）；② 整合缺陷与契约对齐修复——后端 `server/app/api/fetch.py` 取消断开桥接（`Bug-003`，恢复契约 2.6「客户端取消立即关闭上游连接」）与 `server/tests/test_fetch_disconnect.py`；前端 `assetMap.ts`/`engine.ts` 包内资源 `sourceRef.key` 优先归 `resource` 与 `targetAliases` 映射（修复切 `local` 对包内图误走外网的隐患），`previewDoc.ts` `refs` 变体匹配补去 `./`，`sessionController.ts` 补充无在线地址内嵌图切本地下载提示、临时资源失效探活（`focus`/`visibilitychange`）与探活序号守卫，`ConfigToolbar.tsx` 与 `WorkbenchPage.tsx` 增加真实解码编码徽标（契约 5.3「UI 直接展示真实编码」），`fetchApi.ts` 协议预检提示对齐「仅支持 http/https 链接」；同步补充前端单测至 Vitest **183/183**、后端 pytest 至 **200/200**。③ 持久证据与不可变提交快照归档于 `docs/test/evidence/M1/M1-6-r1/`（含 5 份 JSON 报告、全量门控与复现/转绿日志、`submission-snapshot/` 与三方 SHA-256 核验报告）。
- **方案偏差**：无共享契约、接口路径/字段、错误码集合或核心架构变更（冻结 PRD v0.7、`api-contract.md` v1.2 零改动）。整合期按归属对前端实现做了最小对齐：契约 5.4 消费契约与 6.8.2 要求包内命中资源优先 `sourceRef={type:'resource',key}`、`originalUrl` 取 `resolvedUrl` 否则 `""`（修正原实现优先判 `absHttp` 导致包内图退化为 `url` 源的偏差）；按契约 5.3 补充界面真实编码展示位；按契约 2.6 修复后端客户端断开未取消抓取任务。另外为测量「取消后后端关闭上游 TCP」和「过期重下失败回退」，测试脚本在 T-041 重启恢复与 T-042 用例 9 中对 `127.0.0.1:18080` 本项目后端进程按归属精确停旧并在约定端口 18080 以标准入口 `python -m app` 重启一次（过程中已核实端口与实例唯一性；测试结束后外部已重新拉起持久 `18080` 后端与保留用户 `5180` 实例供在线试用）。
- **外溢发现**：步骤 6 范围内发现的取消断链缺陷已登记 `Bug-003` 并闭环（L1 测试先行失败复现→修复转绿→双入口实测上游 TCP 在取消后 643～1054ms 内断开）。候选诉求 `TODO-001`～`TODO-003` 保持原状未擅自处理；未提前执行步骤 8 全量 71 场景与性能/专项安全测试。
- **遗留项**：L3 业务验收待用户确认（`M1-6-r1` 当前结论 `待结论`）。目录直写因系统原生目录选择框需人工 GUI 操作，按任务卡「测试授权目录」方式通过 File System Access `DirectoryHandle` 接口桥接绑定真实受控磁盘目录验证，生产 `pickDirectoryHandle`/`writeToDirectory`/同名覆盖确认弹窗代码全部真实执行并经独立 Python 磁盘回读；若用户希望亲自在桌面 Chrome 体验系统原生选目录弹窗，可在 `http://127.0.0.1:18080` 点击「存目录」试用。
- **验收摘要**：已于 2026-12-25 提交步骤 6 整阶段首次验收 `M1-6-r1`（状态 `待验收 + 待结论`，结论 `待结论`）。必验项全部满足：P0-1 六场景双入口 100% 通过、15s 服务端超时 `UPSTREAM_TIMEOUT` 先于 18s 且 `ErrorBody` 四键非空 `requestId` 匹配、默认走真实 `httpAdapter` 且 Mock 不进生产默认路径；P0-2 六场景、`sourceRef.key`（`.ref` 残留 0 处）与零外网落盘、后端重启失效提示与重传恢复全过；P0-9/P0-7 图片双模式与四种导出真实落盘独立磁盘校验全过（零本地死链、手改保护）；全 5 接口契约回归 79/79 exit 0；前端 tsc/eslint/Vitest 183/build 与后端 ruff/mypy/pytest 200 全绿。不可变 `submission-snapshot/` 与 `manifest.json` 已完成源文件/快照/manifest 三方 SHA-256 一致核验，官方文档/快照/环境信息/敏感信息检查全部 exit 0。稳定提交锚点：[M1-6-r1](../../project-progress.md#m1-6-r1)。尚未获用户 L3 结论，未代签；未执行 Git `add`/`commit`/`push`；未启动步骤 7。
- **M1-6-r2 修订摘要（2026-12-25，`Bug-004` 修复后重新提交，待 L3 复验）**：首提 `M1-6-r1` 经用户 L3 试用 `https://mp.weixin.qq.com/s/Y2Yy3NM16FfT-Edqi_SI1w` 反馈「出现报错且网页预览只有几个字」，判为 `未通过`（原结论与反馈原话保留于 `project-progress.md` `M1-6-r1` 记录，其提交快照与报告已核验原字节未动）。Agent 定位并登记 `Bug-004`：微信正文容器 `#js_content` 内联防闪烁样式 `style="visibility: hidden; opacity: 0; "` 依赖页面 JS 揭示，在无头静态抓取与禁脚本预览下永久残留，导致 Readability 跳过正文（且被残留 `<pre>` 浮层误导判有效）、Step 3/5 计算样式继承 `visibility:hidden` 触发隐藏清理、预览 iframe 正文透明不可见，正文从 11196 字跌至 73 字且无告警。最小修复：在 `step2Sanitize.ts` 新增 `revealInlineJsPlaceholderHidden` 并于 Step 2 末尾及 `previewDoc.ts` 预览 srcdoc 构建调用（仅对无 `display:none`、无 `hidden` 属性、非 `aria-hidden` 的内联 `visibility:hidden` 元素移除内联 `visibility` 及同元素 `opacity:0`）。验证：测试先行 4 项失败（`logs/bug004-repro-fail.log`）→ 修复后 5/5 转绿（`logs/bug004-repro-pass.log`，含真实隐藏负向保护）；前端 `tsc`/`eslint`/`Vitest 188/188`/`build` 与后端 `ruff`/`mypy`/`pytest 200/200` 全 exit 0；真实微信公众号 URL 在 `18080` 与 `5180` 双入口实测 **16/16** 通过（正文恢复至 **10914 字**、**11/11 表**全保留、预览正文可见）；契约 79/79、T-040 36/36、T-041 32/32、图片双模式 19/19、导出 17/17 全部在同一候选重跑通过并归档 `docs/test/evidence/M1/M1-6-r2/`。`T-040` 已恢复 `已完成`（任务池 42/52），步骤 6 重新转为 `待验收 + 待结论` 提交修订记录 `M1-6-r2`（锚点 `#m1-6-r2`），未代签、未执行 Git 提交/推送、未启动步骤 7。
- **最终验收结论（2026-12-26 00:03:32 UTC+8）**：修订候选 `M1-6-r2` 已获用户本人明确 L3 结论原话「验收通过 M1-6-r2」，步骤 6 正式转为 **`已完成 + 已通过`**，并归档验收生效快照 `docs/test/evidence/M1/M1-6-r2/accepted-snapshot/` 与核验记录 `acceptance-l3-result.json`（提交时 `submission-snapshot/` 原字节未动）。步骤 6 最终验收记录锚点：[M1-6-r2](../../project-progress.md#m1-6-r2)；上方提交时写的「待 L3 复验」为该时点历史摘要，最终状态以本行与 `project-progress.md` 为准。步骤 7 仍未启动，未执行 Git 提交/推送。
- **关联记录**：PRD [prd.md](../../../prd/prd.md)、技术架构 [tech-arch.md](../../../tech/tech-arch.md)、API 契约 [api-contract.md](../../../tech/api-contract.md)、开发环境 [dev-info.md](../../../info/dev/dev-info.md)、进度 [project-progress.md](../../project-progress.md)、Bug 记录 [bug-record.md](../../../debug/bug-record.md) 与索引 [bug-index.md](../../../debug/bug-index.md)（`Bug-003`，`已解决`）；无新增 CHG。