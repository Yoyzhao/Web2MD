# STEP-7 系统联调

## 任务索引

- **里程碑**：M1
- **阶段**：7
- **本轮基线**：无（首轮开发；前置已验收基线为冻结 PRD v0.7 与技术架构/契约 v1.1，不含旧版本交付 CHG）
- **进度入口**：[project-progress.md](../../project-progress.md)
- **项目拓扑**：分离式

## 阶段任务清单

| 任务 ID | 业务切片（如有） | 一句话范围 | 影响位置 | 详情 |
|---|---|---|---|---|
| T-043 | 主链路联调 | 在真实 Chrome 隔离环境中对联结后的全系统跑通 URL→去噪转换→人工点选/三色核对→图片双模式→导出主链路并定位跨模块断点 | 跨模块主链路（前端 `WorkbenchPage`/`core`/`state` 与后端全部 5 接口联合运行） | [任务详情](#t-043) |
| T-044 | 降级竞态与恢复 | 验证后端离线/重启、慢请求取消与竞态、TTL 过期导出终检、外部 CSS/防盗链不可达降级与超边界输入的系统级稳定性 | 跨模块异常路径（前端控制器/警告与恢复、后端超时/限额/生命周期、网络降级） | [任务详情](#t-044) |

> 本表只用于阶段内任务定位。状态、负责人、优先级、调度依赖、阻塞和下一步以 [project-progress.md](../../project-progress.md) 任务池为准，不在此复制。

<a id="t-043"></a>
## 跨模块主链路真实浏览器系统联调（URL、点选、三色、图片双模式与导出）

任务 ID：T-043

### 目标与边界

#### 目标
从真实用户操作视角验证跨模块主链路端到端可用与数据一致，发现并登记（授权内修复或回退对应阶段）系统级断点。

#### 范围内
- 准备联调测试环境：后端 `127.0.0.1:18080` + 前端 `127.0.0.1:5180`（开发代理联调），另在构建后启动单端口 `127.0.0.1:18080` 同源模式抽验同源链路；本机可控测试网页服务（动态端口，提供多 Tab、折叠正文、广告/悬浮/侧栏、懒加载图、防盗链图、下载页等多类型页面）+ 公开技术文章 URL（低频 3～5 篇）+ 真实浏览器另存 `.mhtml`/`.zip` 样本
- URL 主链路端到端：URL 输入按 Enter → 健康状态 → 安全抓取 → 智能正文去噪 → 左预览（`onlyInScope` 开关）→ 右 Markdown → 三段漏斗 → 导出 `.md` 落盘核对；`smart` 失败回退 `denoised-full` 琥珀提示与多栏附录找回
- 人工纠偏主链路：开启 `点选`（自动展示完整原网页 + 沙箱无 `allow-scripts`）→ 点选正文锁定容器（`↑` 调范围，右栏只出该容器，徽标出现）→ 切 `点选排除` 排除框内推广卡 → 红标/chips 出现 → `撤销上次`/chip `×`/`全部重置`（验证手输 CSS 保留）→ Esc 退出恢复进入前视图与 `onlyInScope` → 浅灰标记点击只弹说明不改正文
- 图片双模式与导出联动：切 `本地下载` → 进度胶囊/取消/重试失败 → 渲染预览图片正常显示而源码为 `images/...` → 导出离线 ZIP 解压离线打开验证全部图片正常显示、单 HTML 内嵌离线打开无外部图片请求
- 文件导入主链路联调：从 URL 403/登录墙/截断警告点击“改用网页文件导入”跳转文件页 → 上传浏览器另存 `.mhtml`/`.zip` → 复用同一流水线与点选/图片/导出能力
- 联调问题处置：发现跨模块 Bug 时按 `10-debugging-rules.md` 记录证据（复现步骤、console、Network、requestId、预期/实际）——属于 5B 契约/交互理解偏差的回退对应阶段最小范围修复并回归，属于纯实现缺陷在当前联调范围按 Bug 分级记录修复；修复后重跑受影响链路

#### 范围外
- 不在步骤 7 替代步骤 8 做全部 71 场景系统测试和性能压测（步骤 7 聚焦跨模块主链路与异常联动，步骤 8 才做全量系统测试）
- 不未经记录直接顺手改需求范围（发现产品规则缺口按建议登记，不改变冻结 PRD）

#### 不变项（重构任务必填）
- 无（非重构任务）

### 技术方案

#### 影响位置
- **页面/组件/状态**：工作台全部页面组件（跨模块组合验证）
- **服务端路由/服务/API**：真实前后端全部 5 个接口与 Vite 代理/同源双形态
- **数据模型/迁移/存储**：会话内存状态与导出落盘文件

#### 模块协作（新增模块或跨模块时按需填写）

前端 UI/控制器/流水线/Turndown/导出 ↔ HTTP `/api/v1` ↔ FastAPI 服务/安全出站/临时存储：在真实网络与真实浏览器渲染引擎下验证模块间时序、数据格式与异常传播。

#### 实现说明

- 联调自动化驱动：优先使用 Chrome DevTools MCP（隔离上下文）做交互、截图、console 与 Network 检查；对可重复复杂 E2E 脚本，用 `tech-arch.md` 13.1 推荐的 Node 24 原生 `WebSocket` 直连本机 Chrome（独立 `--user-data-dir` 与动态 `--remote-debugging-port`）CDP 命令（`Page.navigate`/`Runtime.evaluate`/`Input.dispatchMouseEvent`/`Browser.setDownloadBehavior`），零新增依赖。
- 联调测试脚本放 `tests/e2e/`（脚本自身不依赖 Playwright；`package.json` 根测试脚本或独立 Node 脚本执行，不污染前端生产依赖）。
- 离线断网验证图片包：导出 ZIP 后在断外网（测试阅读器环境或本地离线文件直接打开检查 `<img>` 无 `http` 外部依赖）验证图片显示，不用肉眼只看线上页面。

#### 权威文档引用
- **API 契约**：[api-contract.md](../../../tech/api-contract.md) 全文（跨端联调报文核对）
- **技术架构**：[tech-arch.md](../../../tech/tech-arch.md) 2.5 节核心调用链路、13.1 节 E2E 策略
- **环境事实**：[dev-info.md](../../../info/dev/dev-info.md) 4/5/8 节（启动命令、端口、测试账号无鉴权 `local-operator`）
- **项目规则**：[project-rules.md](../../../rules/project-rules.md) 1、3、4 节（北极星不缺失不重复零死链、沙箱红线）

### 实施步骤

1. 编写/整理 `tests/e2e/` 下的可控测试网页服务与 CDP 驱动辅助脚本（动态空闲端口起本地测试站，独立 Chrome `--user-data-dir` 与调试端口）。
2. 依次执行上述 4 条主链路真实浏览器场景并录制关键步骤结果（DOM/Markdown 关键内容断言、漏斗数值对账、沙箱属性检查、截图与 Network 摘要）。
3. 对失败项取证定位根因：分清前端流水线/Turndown/渲染、状态竞态/脏保护、后端抓取/编码/资源映射/图片下载或代理跨域问题；在授权内修复并跑受影响模块单测+回归后重跑失败场景。
4. 在单端口 `18080` 同源运行模式（`pnpm --dir web build` 后访问 `http://127.0.0.1:18080`）抽验 URL 转换、文件导入与 `.md` 导出各一次确认同源运行无误，整理联调记录提交步骤 7 阶段验收。

### 技术输入与交付

- **输入产物**：步骤 6 已验收通过（前后端全接口真实对接完成）；可控测试站与真实另存样本
- **历史关联**：无（首轮开发，无既有旧版本功能或历史返工任务）
- **输出产物**：`tests/e2e/` 跨模块主链路可重复测试脚本、`docs/test/evidence/M1/M1-7-r1/` 联调截图、日志摘要与链路校验报告（计划路径以代码格式列出，待本任务执行时创建）
- **对接阶段**：步骤 8 系统测试（主链路联调通过为前置）

### 验证与验收

> 实现前列计划，执行后补实际结果。验证按 [project-rules.md](../../../rules/project-rules.md) 与 [tech-arch.md](../../../tech/tech-arch.md) 的分层工具矩阵执行，必验项与阶段反馈按 `22-stage-gates.md` 验收分工区分。

| 验收内容与依据 | 必验或阶段反馈 | 前置条件与验证步骤 | 预期结果 | 工具或确认人 | 实际结果与判定 | 证据或补证动作 |
|---|---|---|---|---|---|---|
| URL→去噪→三档切换→导出 `.md` 主链路真实跑通且输出符合预期 | 必验（L2 功能） | 在 `http://127.0.0.1:5180` 与 `http://127.0.0.1:18080` 分别对可控文章 URL 和公开文章 URL 执行完整转换与导出，回读下载 `.md` | 正文核心内容无缺失无重复，导航/侧栏/浮窗按模式规则去除，链接图片绝对化正确无 localhost 污染，`.md` UTF-8 无 BOM LF 且含所选真实出处信息 | Agent（CDP/MCP 实测 + 文件回读） | **通过（L2，双入口）**：`5180` 与 `18080` 均用 CDP 真实键盘 Enter 提交可控文章 URL（单次内网授权后自动复位），核心段落哨兵全保留、nav/sidebar 去噪、相对链接与懒加载 `data-src` 图片均绝对化到测试站基准地址且无 `localhost`/`5180`/`18080` 污染、无 U+FFFD；`smart`/`denoised-full`/`raw-full` 三档切换与三段漏斗正常；导出 `.md` 经独立 Python 进程磁盘回读与右栏逐字一致、UTF-8 无 BOM 纯 LF、frontmatter 出处含真实来源 URL。公开文章 URL（MDN HTTP 文档）双入口转换（smart Markdown 10775 字、全文去噪 11758 字、原始全文 64413 字）、三档切换与 `.md` 导出全部通过。范围内补充验证：`/sys-smart-fallback` 触发琥珀色 `SMART_FALLBACK`（`action=view-original`）与「查看完整原网页对照」按钮，回退 `denoised-full` 找回左右两栏哨兵文本，点击动作后 `onlyInScope=false`、`leftView=preview` | 报告 [t043-main-link-report.json](../../../test/evidence/M1/M1-7-r1/t043-main-link-report.json)（`rows.row1` 两组 `pass=true`，`publicSamples` 公开样本记录）；脚本 `tests/e2e/t043SystemMainLink.cjs`、`tests/e2e/sysJointFixtureServer.py`（独立进程校验复用 `tests/e2e/verify_exported_files.py`）；截图本地留档 `docs/test/evidence/M1/M1-7-r1/screenshots/t043-row1-*.png` |
| 点选正文+点选排除+三色标记+恢复三件套跨模块联调通过（P0-10 主链路） | 必验（L2 功能） | 在真实 Chrome 对含侧栏与框内推广卡的测试页依次执行点选锁定、点选排除、撤销、全部重置（预置手输 CSS）与 Esc 退出 | 锁定只输出目标容器（内部公式/代码已清洗无行号）且带徽标；排除去除推广卡出红标与 chip；撤销/chip/重置行为正确且手输 CSS 不被重置清掉；iframe 始终无 `allow-scripts`；Esc 退出清理全部覆盖与监听并恢复进入前视图 | Agent（真实 Chrome 交互断言与截图） | **通过（L2，5180 全流程 + 18080 同源复核）**：真实 CDP `mouseMoved`/键盘 `ArrowUp`/坐标点击驱动——悬停 `<p>` 按 `↑` 提升到 `article#main-article` 锁定后 `includeSelector` 生效、出现 `lock-badge`、右栏只输出目标容器（公式 `E = mc^2`、表格、代码块保留，`.lineno` 行号已清洗）；切点选排除点击框内残留卡 `↑` 到 `div#in-article-extra` 后，Markdown 去除该卡保留正文，`manual` 红斜纹覆盖框与 chip 出现；「撤销上次」、chip `×`、点击红标 `.mark-badge-manual` 三种恢复均即时恢复推广块；浅灰标记点击只弹出「原因说明」卡且正文与排除栈零改动；预置 `.manual-hide-me` 后执行「全部重置」清空锁定与排除栈但 `.manual-hide-me` 完整保留并继续隐藏其目标文本；按 `Esc` 退出后 `picker-bar`/悬停框/覆盖层全部清理、iframe 沙箱恢复 `''`、`onlyInScope` 与 `leftView=preview` 恢复进入前状态且再按方向键不触发点选。全程所有 iframe 均无 `allow-scripts`。**联调发现并修复 `Bug-005`、`Bug-006` 后通过**。 | 报告 [t043-main-link-report.json](../../../test/evidence/M1/M1-7-r1/t043-main-link-report.json)（`rows.row2` 两组 `pass=true`）；缺陷与测试先行证据见 [bug-record.md](../../../debug/bug-record.md)（`Bug-005`、`Bug-006`）及 `docs/test/evidence/M1/M1-7-r1/logs/bug005-repro-fail.log`、`bug005-repro-pass.log`、`bug006-repro-fail.log`、`bug006-repro-pass.log`；截图本地留档 `docs/test/evidence/M1/M1-7-r1/screenshots/t043-row2-*.png` |
| 图片本地下载到离线 ZIP 与单 HTML 的断网可用性联调通过（P0-9/P0-7 联动） | 必验（L2 功能） | 切 `本地下载` 下载多图（含 1～2 个故意失败项），查看预览后导出离线 ZIP 与单 HTML，解压并检查本地图片文件与引用 | ready 图片写本地路径并在预览显示，失败图保持在线链接并可见明细；ZIP 中每个 `images/` 引用对应真实图片文件且断网打开可见；单 HTML 中成功图内嵌为 data URI、失败图回退原 URL，全文 0 个 `images/` 相对引用 | Agent（真实导出落盘检查） | **通过（L2，双入口）**：慢图页切「本地下载」出现进度胶囊与取消按钮，点击取消后显示取消提示条与「重试继续」按钮，点击重试后未完成图全部重下成功（4/4 ready）；混合图页含 3 张正常图（含 1 张懒加载）与 2 张恒 403 失败图：本地下载后 3 张 ready 写 `images/img-...` 本地路径并在右栏「渲染预览」iframe 中真实解码显示（`naturalWidth=120`），2 张失败图在 Markdown 中保持原在线 URL；打开失败明细面板可见成功/失败计数与 2 条具体 403 原因文案，点击「重试失败项」真实发出 `POST /api/v1/images/download` 请求且重试后仍保留 2 项失败回退。导出离线 ZIP 经独立 Python 校验 CRC/无 BOM/纯 LF/引用与文件集合严格相等（3 张 `images/` 文件魔数有效），解压后以 `file://` 直开阅读器并 CDP 拦截全部 `http(s)` 请求：全部本地图片 `naturalWidth=120` 且 `currentSrc` 为 `file://`，无非预期外网请求。导出单 HTML 经独立校验 0 `script`、0 `images/` 相对引用、0 `/api/v1/resources/` 残留，`file://` 断网直开 3 张成功图均为 `data:image` 且 `naturalWidth=120`，2 张失败图精确回退原 URL | 报告 [t043-main-link-report.json](../../../test/evidence/M1/M1-7-r1/t043-main-link-report.json)（`rows.row3` 两组 `pass=true`，含 `slowCancelRetry`、`offlineZipCheck`、`htmlBrowserCheck` 实测字段）；脚本 `tests/e2e/t043SystemMainLink.cjs` 与 `tests/e2e/verify_exported_files.py`；截图本地留档 `docs/test/evidence/M1/M1-7-r1/screenshots/t043-row3-*.png` |
| 文件导入第二重点链路与警告快捷跳转联调可用 | 必验（L2 功能） | 触发疑似登录墙/SPA 空壳警告并点击“改用网页文件导入”→ 上传另存 `.mhtml`/`.zip` → 完成转换与导出 | 警告按钮一键切到文件输入页并展示另存指引；文件解析转换成功且复用去噪与导出能力 | Agent（真实 Chrome 联调） | **通过（L2，双入口）**：① 先载入正常文档作基线后抓取 `/sys-403` 触发上游错误，出现恢复按钮 `button[data-recovery-action="switch-to-file"]`（文案「改用网页文件导入」）且上次结果 Markdown 完整保留未被错误清空；点击后一键切到 `file` 页、`file-input-panel` 出现、另存指引 `#save-guide-box` 展开（`saveGuideExpanded=true`、`open=true`）。② 上传由独立 Chrome `Page.captureSnapshot(format='mhtml')` 生成的真实 `.mhtml` 文件，转换保留全部正文与表格；在该文件导入结果上继续点选锁定 `<article>` 并点选排除框内卡，再复用导出 `.md` 能力落盘，独立磁盘回读与右栏逐字一致且不含被排除推广块。③ 抓取 `/sys-login-wall` 触发琥珀色警告 `LOGIN_WALL_SUSPECTED`（`severity=warning`，`action=switch-to-file`），点击 `button[data-action="switch-to-file"]`（文案「改用网页文件导入」）同样切到文件页并展开另存指引；上传规范「网页，全部」结构 `.zip`（含 `saved from url` 注释与 `_files` 图片目录），正文哨兵保留、导航噪声去除并复用导出 `.md` 通过磁盘校验。全程无未捕获页面 JS 异常 | 报告 [t043-main-link-report.json](../../../test/evidence/M1/M1-7-r1/t043-main-link-report.json)（`rows.row4` 两组 `pass=true`，`pageErrors` 均为空）；截图本地留档 `docs/test/evidence/M1/M1-7-r1/screenshots/t043-row4-*.png` |

#### 2026-12-26 典型真实网页链接补充实测（用户 `/goal` 追加授权，先标注后执行预登记）

- **范围与停止条件**：覆盖用户给定 4 条 URL（粘连首行已拆分为 vLLM 与微信两条）+ 补充 3 条典型真实 URL（菜鸟 CSS Float 图文同排、OWID Energy 图表页面、MDN HTML 图片教程），共 7 个不同真实 URL、9 个测试场景（其中钉钉 API 与 ModelScope 两条 CSR SPA 各拆为「URL 静态空壳告警与兜底」+「真实 Chrome MHTML 文件导入完整内容转换」两段）。所有场景在 `18080` 同源构建与 `5180` Vite dev 双入口通过真实 UI 操作与真实后端接口完成；发现的转化缺陷按 `10-debugging-rules.md` 测试先行最小修复，直至全部场景通过既定标准方停止。不启动步骤 8，不引入后端无头浏览器，不改 PRD/契约，不 Git 提交。（**历史口径注记**：本节为 `M1-7-r2` 时点的预登记与结果留痕，`M1-7-r2` 后续未获 L3 已失效；其中「CSR SPA URL 仅静态告警」口径已被用户后续 `/goal` 补充目标「网页看到的主要内容与转化后的 Markdown 一致」及下方「目标口径补充」小节取代，当前有效口径与验证结论以下方小节为准。）
- **标注冻结文件**：`tests/fixtures/typical-real-sites/annotations.json`（由 `tests/e2e/buildTypicalAnnotations.cjs` 在运行 Web2MD 被测转换前，从独立 `httpx` 静态响应与 Python 标准库 `email` 解析的 Chrome `Page.captureSnapshot` MHTML 主 HTML 部件生成；SHA-256 记录于首轮运行报告）。
- **客观判定标准**：
  1. URL 直抓样本：核心段落、标题、表格单元格、代码片段、指定正文配图对**输入 `source.html` 中实际存在的标注项召回率 = 100%**（上游网络抓取本身未包含的项单列 `missingInSource` 不混入转换器召回，并核查是否有对应警告）；非预期重复块数 = 0（原文仅出现 1 次而输出出现 ≥2 次的规范化文本块/代码块，≥20 字口径）；主标题与 H1 计数符合标注；无 `localhost`/`127.0.0.1:5180`/`127.0.0.1:18080` 错误相对地址污染（内网本地图仅在明确开启内网且来源本就为本机时不适用——本批全部为公网样本，故严格禁止本机 API 地址混入正文链接/图片）；代码行对保持分行不粘连；图片引用仅在 Markdown 图片 token 中核验且 URL 绝对化。
  2. CSR SPA URL 场景：返回 HTTP 200 后准确显示 `LIKELY_SPA_SHELL` 警告与「改用网页文件导入」恢复按钮；点击按钮真实切到文件输入页并展开另存指引。
  3. SPA MHTML 文件导入场景：经真实 UI 文件上传完成 API-3 解析与转换，核心文本/标题/Monaco `.view-line` 代码片段与行对 100% 保留且无行号串字、无 Monaco 嵌套控件重复、无换行粘连，主标题与代码/表格结构正常（Monaco 虚拟化导致在浏览器快照 DOM 中本就不存在的模型行单列说明，不计入转换器丢失）。
  4. 通用安全与导出检查：所有内容 iframe 均无 `allow-scripts`（绝不与 `allow-same-origin` 并存）；导出 `.md` 真实下载到磁盘后由独立进程回读，UTF-8 无 BOM、纯 LF、与界面右栏文本一致、Frontmatter 合法且不含 `<h2>title:` 渲染异常；全程 `pageErrors` 为空。

| 验收内容与依据 | 必验或阶段反馈 | 前置条件与验证步骤 | 预期结果 | 工具或确认人 | 实际结果与判定 | 证据或补证动作 |
|---|---|---|---|---|---|---|
| 5 条 URL 直抓典型页（vLLM/微信/Runoob 图文同排/OWID 图表/MDN 图文教程）在 `18080` 与 `5180` 转化正确 | 必验（L2 功能） | 独立标注固化后，在双入口通过 UI 输入 URL 提交，读取 Markdown/预览/漏斗/告警并导出 `.md` 独立回读 | 输入源实际包含的标注项召回 100%、非预期重复块 0、主标题/H1/代码分行/图片绝对化符合标注、表格保留、无本机地址污染、导出磁盘回读与界面一致 | Agent（真实 Chrome CDP + 独立 markdown-it/Python 回读） | **通过（L2，双入口 10/10 次运行）**：5 条 URL 直抓在 `18080` 与 `5180` 全部 PASS——① vLLM `original→source` 表格 **8/8**、代码 21/21、H1 唯一 `Hy4.1-Flash`、零 `¶` 链接、零空链接；② 微信正文/11 表全保留，45+ 行 bash 脚本恢复逐行 ` ```bash ` 代码块；③ Runoob 主标题 `CSS Float(浮动)`（非 Logo 标语）、4 张浮动图绝对化保留、4 列表格含链接 `clear/float` 单元格不丢不错列；④ OWID 主标题 `Energy` 唯一、叙事段落与 22 张图表图片保留、非预期重复 0，切「全文去噪」找回卡片分区标题且抓取请求数恒为 1（零后端重抓）；⑤ MDN 首段导语与 1 张前置表恢复、17 个 `html` 语言代码块无孤立语言行、5 张配图绝对化正确、`REDIRECTED` 警告准确。导出 `.md` 全部无 BOM 纯 LF 且与界面右栏逐字一致、Frontmatter 合法可解析、正文链接/图片无本机回环地址污染、所有 iframe 均无 `allow-scripts`；既有 T-043 主链路回归 **8/8 组**通过 | 报告 [typical-real-sites-final.json](../../../test/evidence/M1/M1-7-r2/typical-real-sites-final.json)（`rows` 对应 `scenarios` 中 5 个 `mode="url"` 样本在双入口共 10 条全部 `pass=true`）与日志 `docs/test/evidence/M1/M1-7-r2/logs/final-real-sites-e2e.log`；T-043 回归报告 [t043-main-link-report.json](../../../test/evidence/M1/M1-7-r2/t043-regression/t043-main-link-report.json)；截图本地留档 `screenshots/final-*.png`（已目视核对） |
| 钉钉 API 与 ModelScope CSR SPA 的 URL 告警兜底与真实浏览器 MHTML 导入转换 | 必验（L2 功能） | ① URL 提交触发 `LIKELY_SPA_SHELL` 并点击恢复按钮；② 用真实 Chrome 生成的 `.mhtml` 经 UI 上传导入并转换 | URL 场景准确告警且按钮切到文件页展开指引；MHTML 导入后正文/标题/Monaco 与 pre 代码分行完整、无行号串字与嵌套重复 | Agent（真实 Chrome 双入口） | **通过（L2，双入口 8/8 次运行）**：① 钉钉 API 与 ModelScope 快速开始 URL 均返回 HTTP 200 且后端/API/UI 一致含 `LIKELY_SPA_SHELL` 警告，主按钮「改用网页文件导入」（`data-recovery-action="switch-to-file"`）可见；无排除规则时不再误报 `SELECTION_EMPTY`；真实点击按钮后切到文件页、`file-input-panel` 可见且 `#save-guide-box` 展开（`open=true`）。② 随后经 UI 上传真实 Chrome `Page.captureSnapshot` 生成的 `.mhtml`：ModelScope `.mhtml`（5.72MB、856 资源）API-3 实测 **200、5.455s** 完成（修复前 35s `CLIENT_TIMEOUT`，离线分支由 123.30s 降至 6.22s 且 856 项资源引用语义与原参考 100% 一致），15 个代码块完整输出；钉钉 MHTML 的 3 个 Monaco 编辑器代码全部转为 ` ```java ` 围栏（行号/嵌套控件/画布零混入，8/8 代码片段与行对分行 100% 命中），标题粗体片段解包无字面 `**`；两者文件卡片显示真实 `utf-8 · 已载入`，H1 均唯一为标题文本。DOM 快照未包含的 Monaco 视口外虚拟化行（钉钉一段 29 行模型在快照 DOM 中仅 21 行）属于输入 HTML 本身缺失，已单列说明且 DOM 实含行 100% 保留 | 报告 [typical-real-sites-final.json](../../../test/evidence/M1/M1-7-r2/typical-real-sites-final.json)（4 条 `url-spa-shell` 与 4 条 `file-mhtml` 双入口结果 `pass=true`，`fileInfo.mhtmlSha256` 与来源 URL 已记录）；MHTML 性能与等价性报告 [mhtml-branch-after-fix.json](../../../test/evidence/M1/M1-7-r2/mhtml-branch-after-fix.json)；第三方浏览器另存快照文件按体积与版权规则不入库、不作临时路径引用，持久证据以本报告及其记录的哈希为准 |
| 缺陷测试先行闭环与双入口全量回归 | 必验（L1 技术 + L2 功能） | 每个确认缺陷先留未修复失败证据，最小修复后跑目标单测、全量门控并在双入口重跑全部 9 场景 | 同一断言先红后绿（不放宽断言），前端 tsc/eslint/Vitest/build 全 exit 0，后端若改动则 ruff/mypy/pytest 全 exit 0，双入口 9/9 场景通过 | Agent | **通过（L1 技术 + L2 功能）**：`Bug-007`～`Bug-019` 共 13 个典型实测缺陷全部登记并测试先行闭环（同一断言未放宽，全部状态 `已解决`；`Bug-013`/`Bug-014` 首轮部分方案不足已据实保留失败证据并做第二轮同根因强化先红后绿，`Bug-016` 测试夹具 `set_content` 清 `Content-*` 头勘误如实记档）。同一最终候选全量前端 `tsc`/`eslint`/`vitest`（**210/210，30 文件**）/`build` 均 exit 0；后端 `ruff`/`mypy`/`pytest`（**201/201**）均 exit 0；双入口契约 **79/79**（40+39）通过；典型链接 E2E **18/18** 与 T-043 **8/8** 通过；`M1-7-r1` 全部历史快照与报告原字节未动，未执行 Git `add/commit/push` | 提交快照 [manifest.json](../../../test/evidence/M1/M1-7-r2/submission-snapshot/manifest.json) 与三方核验 [submission-snapshot-verification.json](../../../test/evidence/M1/M1-7-r2/submission-snapshot-verification.json)；全量门控日志 `docs/test/evidence/M1/M1-7-r2/logs/final-web-*.log` 与 `final-backend-*.log`；契约报告 [api-contract-regression-report.json](../../../test/evidence/M1/M1-7-r2/contract-regression/api-contract-regression-report.json)；Bug 记录 [bug-record.md](../../../debug/bug-record.md) |

#### 2026-12-26 目标口径补充：纯 SPA URL 浏览器真实渲染直转与格式层级一致性（预登记，执行前登记）

- **范围与停止条件**：用户 `/goal` 持续目标明确补充「即网页看到的主要内容与转化后的markdown内容要一致，格式层级也尽量一致」并点名钉钉 API 与 ModelScope 快速开始两个纯 CSR SPA URL。按 `CHG-20261226-01`（PRD v0.8 / 架构 v1.3 / `api-contract.md` 5.3 行为口径细化 / [ADR-006](../../../tech/arch/ADR-006-SPA空壳本机浏览器渲染回退抓取.md)），实现零新依赖本机 Chrome CDP SPA 空壳渲染回退（后端直出渲染后 HTML，仍走前端 Step 0～8 + Turndown），并完成 7 个 URL 直抓全内容场景 + 2 个真实 MHTML 文件导入场景共 **9 场景 × 双入口 = 18 次运行**的转化与标题层级一致性验证。上一修订候选 `M1-7-r2` 未获 L3 即因目标口径细化与代码改动失效，原验收口令作废；`M1-7-r2` 提交快照保持不可变。
- **独立基准与预登记断言（先于实现运行被测转换）**：
  1. 独立基准由不经 Web2MD 的真实 Chrome（允许目标页脚本）采集：钉钉正文容器 `.doc-content` 可见去空白约 6907 字、Monaco 完整模型 3 段 `java`（11/29/14 行，`window.monaco.editor.getModels()` 原值，不受视口虚拟化裁切）；ModelScope `.markdown-body` 可见去空白约 5514 字。另用已提取的 MHTML 主 HTML 校验文件导入场景。
  2. 纯 SPA URL 场景由 `mode="url-spa-shell"` 改为完整 `mode="url"` 断言：只粘贴 URL（不手动另存）→ HTTP 200 → 导出 `.md` 独立回读：标注核心段落/标题/代码片段/代码行对召回 **100%**（钉钉 3 段完整 `java` 代码含 29 行模型全部非空行对与关键 API 行、无行号串字；ModelScope 15 个代码块关键行与代码行对完整）、非预期重复块 = 0、`expectedH1Count = 1` 且 `expectedMainH1` 匹配、无 `LIKELY_SPA_SHELL`/`SMART_FALLBACK`/`SELECTION_EMPTY` 误报、左栏预览可见且有主标题内容、iframe 无 `allow-scripts`。
  3. **格式层级一致性断言（新增标注字段 `expectedHeadingLevels` 与 `orderedSectionAnchors`）**：`expectedHeadingLevels` 中每个 `{ text, level }` 在导出的 Markdown 正文标题里按对应层级精确出现（如钉钉主标题 `h1`→`#`、`概述`/`实施指南`/`实施步骤`/`常见问题（FAQ）`→`##`、`方案背景`/`场景一...`→`###`、`痛点分析`→`####`；ModelScope 7 个平级 24px 章节 → `##`、2 个 20px 子节 → `###`，且标题文本不含尾随 `¶`/`#` 锚点符与 `**`）；`orderedSectionAnchors` 给出的章节标题在 Markdown 正文中按原文先后顺序单调递增出现，不倒序、不缺失。
  4. **后端安全与回退边界测试（单测 + 真实本地 CSR 集成）**：仅在静态 HTML 命中 `is_likely_spa_shell` 时触发；非 SPA 页面绝不触发；回退关闭（`W2M_BROWSER_RENDER_FALLBACK=0`）/Chrome 不可用/超时/结果超 10MB/渲染后仍为空壳时返回原静态 HTML 并附 `LIKELY_SPA_SHELL`（一键文件导入按钮仍有效，T-043 回归验证）；静态固定 IP SSRF 前置拦截不变（`allowPrivate=false` 本机/内网请求在静态阶段即拒绝、浏览器回退不被调用）；回退开启与关闭均满足总耗时 ≤15s、客户端断开取消时进程树与临时 profile 清理且 `CancelledError` 传播；Node CDP 拦截规则对链路本地/组播恒拒、私网随 `allowPrivate` 开关、非 http(s) 拒绝。真实受控本地 `127.0.0.1` CSR 页（`allowPrivate=true`）集成测试验证动态 JS 正文与代码被渲染采集、无残留测试 Chrome 进程与临时 profile。
  5. 全量门控与既有回归：前端 `tsc`/`eslint`/`vitest`/`build`、后端 `ruff`/`mypy`/`pytest` 全 exit 0；`pyproject.toml`/`uv.lock`/`package.json`/锁文件零改动；T-043 隔离回归 8/8 与契约回归 79/79 通过；双入口复测通过后人工核对关键截图（原网页可见正文 vs 左预览 vs 导出 Markdown）。

| 验收内容与依据 | 必验或阶段反馈 | 前置条件与验证步骤 | 预期结果 | 工具或确认人 | 实际结果与判定 | 证据或补证动作 |
|---|---|---|---|---|---|---|
| 纯 SPA（钉钉 API、ModelScope 快速开始）仅输入 URL 直接转出与页面可见主要内容一致的正文与代码 | 必验（L2 功能） | 预登记标注冻结后，在 `18080` 与 `5180` 仅通过 URL 输入框提交两个纯 SPA URL，导出 `.md` 独立回读并与独立 Chrome 原页基准核对 | 核心文本/标题/代码片段与行对召回 100%，无 `LIKELY_SPA_SHELL`/`SMART_FALLBACK`/`SELECTION_EMPTY`，H1 唯一、非预期重复 0、左预览正常、无空链接/标题 `**`，API-2 单次 ≤15s | Agent（真实 Chrome 双入口 + 独立 markdown-it 回读） | **通过（L2，双入口 4/4 次 URL 直抓运行全 PASS）**：未改代码前基线 `typical-real-sites-pre-r3-baseline.json` 两条纯 SPA URL 全内容断言失败（0/3 场景通过，exit 2）→ 实现后 `post-spa-render-r1` 已达 ModelScope URL 直抓双入口全过，最终 `tag=final` 下：① 钉钉 URL 直抓核心段落/标题/代码片段召回 **12/12、16/16、16/16 均 100%**，3 段完整 `java` 模型代码（11/29/14 行非空行）全部在同一 `<pre>` 中保留且末行锚点命中、行对分行（UI 漏斗 `图 7 代码 3 标题 23 文本 6982` 与 MHTML 导入结构一致），H1 唯一为完整长标题、非预期重复 0、零 `LIKELY_SPA_SHELL`/`SMART_FALLBACK`/`SELECTION_EMPTY`；API-2 单次实测 **6.57s**（总预算 ≤15s）。② ModelScope URL 直抓文本/标题/代码片段 100% 召回、≥14 代码块断言实际 **15/15**、H1 `快速开始` 唯一且零尾随 `#`，漏斗 `代码 15 标题 9 文本 5484` 与 MHTML 导入完全一致；API-2 单次实测 **7.82s**（<15s）。两页 E2E 场景均含真实 URL 提交 + `.md` 磁盘回读，非 mock | [终验报告](../../../test/evidence/M1/M1-7-r3/typical-real-sites-final.json)（`dingtalk-api-doc-url` 与 `modelscope-quickstart-url` 在双入口共 4 条 `pass=true`）、[未改代码前失败基线](../../../test/evidence/M1/M1-7-r3/typical-real-sites-pre-r3-baseline.json)、`logs/pre-r3-e2e-fail.log`、`logs/final-real-sites-e2e.log`；并排预览目视核对截图 `preview-check-dingtalk-code-pair.png` 与 `preview-check-modelscope-code-pair.png`（指标见 `code-pair-preview-check.json`，左预览与右渲染预览代码块行数与文本一致） |
| 7 个典型 URL 直抓 + 2 个 MHTML 导入的标题层级与章节顺序一致性 | 必验（L2 功能） | 在 `evaluateChecks` 对全内容场景执行 `expectedHeadingLevels` 与 `orderedSectionAnchors` 断言，双入口跑满 9 场景 | `expectedHeadingLevels` 全部精确命中指定 Markdown 层级，`orderedSectionAnchors` 在正文中按原文顺序出现；9 场景双入口 18/18 通过 | Agent（导出 Markdown 独立解析 + 人工截图对照） | **通过（L2，双入口 18/18 全过，全部检查项无失败）**：最终候选 `tag=final` 报告 `allPassed=true`，各场景 `pass` 检查项计数分别为：vLLM 30/30、微信 32/32、Runoob 29/29、OWID 27/27、MDN 31/31、钉钉 URL 31/31、钉钉 MHTML 28/28、ModelScope URL 31/31、ModelScope MHTML 27/27（单入口 9 场景，另一入口同 9/9 全过）。全部样本 `headingLevelsMatchAnnotation`（含钉钉 `h1/h2/h3/h4` 与原页视觉字号 32/24/18/16px 对应的 `#/##/###/####`，ModelScope 1 个 `#` + 6 个 `##` 平级章节 + 2 个 `###` 子节）与 `sectionAnchorOrderMatchesSource`（章节先后顺序严格单调）100% 通过；全部样本 H1=1、渲染非代码正文零字面 `**`（`Bug-021`/`Bug-022` 修复后）、表格首尾 `<br>` 数为 0（`Bug-020` 修复后）、导出 `.md` 与界面逐字一致且无 BOM 纯 LF。人工已在真实 UI 点击「渲染预览」并截图目视对照原页与渲染成品 | [终验报告](../../../test/evidence/M1/M1-7-r3/typical-real-sites-final.json)、[渲染预览指标](../../../test/evidence/M1/M1-7-r3/render-preview-visual-check.json)（微信 `tableCount=11, edgeBrCount=0`，MDN `hasNoteStrong=true, literalStarsInProse=0`）、`logs/final-real-sites-e2e.log`、`screenshots/preview-check-*.png`（本地保留） |
| SPA 渲染回退 SSRF/超时/取消清理与优雅降级安全边界及全量回归 | 必验（L1 技术 + L2 安全） | 后端新增单测与本地真实 CSR Chrome 集成测试先红后绿；跑 ruff/mypy/pytest 全量、Vitest 全量、T-043 与契约隔离回归 | 非 SPA 不触发回退；回退失败/关闭退回 `LIKELY_SPA_SHELL`；内网未授权拒绝；取消/超时无残留 Chrome 进程与临时目录；全部质量门控与 8/8、79/79 回归通过 | Agent（pytest/ruff/mypy/Vitest/真实进程与端口检查） | **通过（L1 技术 + L2 安全）**：① 测试先行：`bug-spa-render-repro-fail.log` 未建模块前 `ImportError` exit 2 → 实现后首轮 21/22（仅 `node -e` 入口判断误触发问题，改显式 `--run-render` 后）`bug-spa-render-new-tests-pass.log` 22/22 全过（断言未放宽，仅修测试子进程入口误判）；`Bug-020` `bug020-table-cell-br-fail.log`→`pass.log`，`Bug-021`/`Bug-022` `bug021-022-repro-fail.log`（2 红 1 绿）与 `bug021-022-e2e-fail.log`（MDN `noLiteralDoubleAsterisksInRenderedProse` 失败）→ `bug021-022-repro-pass.log`（全绿）。② 后端新增 `test_browser_render_fallback.py` 16 用例全过：非 SPA 与 `W2M_BROWSER_RENDER_FALLBACK=0` 均不触发；5 类渲染异常/可见字不足/仍空壳/超 10MB/非 http 地址均优雅退回静态 `LIKELY_SPA_SHELL`；静态 SSRF 拒绝不调渲染；取消 `CancelledError` 传播且杀进程树清目录；静态 12.2s 已耗时后剩余预算 <4s 跳过回退；URL query 只走 stdin 不进 argv；Node `BlockList` 20 组 IP 策略与后端 `ip_policy.is_ip_allowed` 100% 一致；**真实本地 CSR Chrome 集成**动态正文/代码被渲染且不报空壳，**挂起页真实超时**后 Chrome 进程数不增、临时 profile 目录 100% 清理。③ 全量门控：`ruff`/`mypy` exit 0、`pytest` **217/217**；前端 `tsc`/`eslint`/`build` exit 0、Vitest **214/214（31 文件）**。④ T-043 隔离回归 **8/8**、契约 **79/79**（40+39）均 exit 0；包清单/锁文件与 `.env.example` 零改动。⑤ 终测结束后 `w2m-chrome-render-*`/`w2m-s6-incog` Chrome 残留进程 **0**，`M1-7-r1` 与 `M1-7-r2` 不可变快照内部哈希核对零差异 | 日志与报告位于 `docs/test/evidence/M1/M1-7-r3/`：失败/通过日志 `logs/bug-spa-render-*.log`、`logs/bug020-*.log`、`logs/bug021-022-*.log`、全量门控日志 `logs/r3-*.log`（ruff/mypy/pytest/web tsc/eslint/vitest/build）、[隔离 T-043 报告](../../../test/evidence/M1/M1-7-r3/t043-regression/t043-main-link-report.json)、[隔离契约报告](../../../test/evidence/M1/M1-7-r3/contract-regression/api-contract-regression-report.json)、[提交快照 manifest](../../../test/evidence/M1/M1-7-r3/submission-snapshot/manifest.json) 与 [三方核验](../../../test/evidence/M1/M1-7-r3/submission-snapshot-verification.json) |

- **验证步骤**：真实浏览器验证在独立 `isolatedContext`（MCP）或独立临时 `--user-data-dir` 的受控 Chrome 实例中执行；结束后关闭测试 Chrome、停止临时测试站；共享开发服务按复用规则保持或干净交接。
- **质量门控**：全量 Vitest/Pytest/tsc/eslint/ruff/mypy 保持 exit 0；本任务主链路 E2E 脚本与 Chrome 断言全通过，无未关闭阻断级联调缺陷。
- **验收标准**：
  - URL 转换、点选纠偏、文件导入、图片双模式与导出五条跨模块主链路在真实 Chrome 下端到端跑通。
  - 开发代理（5180）与运行交付同源（18080）两种访问形态均验证可用。
  - 联调发现的跨模块缺陷已定位修复或按流程登记且不留阻断主链路的未决 Bug，证据持久归档。
- **基线证据**：无（非重构任务；前置需求与架构基线为已验收 PRD v0.7 与 `M1-3-r2` 技术架构 v1.1）
- **证据落点**：计划统一归档至工作区持久目录 `docs/test/evidence/M1/M1-7-r1/`（位于工作区持久证据目录、未被 .gitignore 忽略；任务执行后回填实际报告、日志与证据链接，临时目录禁用规则遵循 Skill 长期证据归档约定）

### 待验证线索

- 2026-12-24 待验证线索：真实公开网站 TLS/反爬（403/JS 挑战）导致静态抓取正文受限的比例（H 预期内风险，由警告+文件导入兜底）；验证方式：联调记录 3～5 个公开样本抓取结果与警告提示准确性，如实记录不承诺 100% 公网站点可抓。
- **2026-12-26 实测结论（已验证，5 个公开样本低频抽样 + 双入口浏览器实测）**：经后端 API-2 低频（间隔 1.2s）抽样 5 个公开 URL 并记录于 [t043-main-link-report.json](../../../test/evidence/M1/M1-7-r1/t043-main-link-report.json) `publicSamples.lowFreqApiSurvey`：① `https://www.rfc-editor.org/rfc/rfc9110.html` 200（1.18MB HTML、UTF-8、标题 `RFC 9110: HTTP Semantics`、0 警告）；② `https://www.rfc-editor.org/rfc/rfc8259.html` 200（38KB、0 警告）；③ `https://developer.mozilla.org/en-US/docs/Web/HTTP` 200（223KB、0 警告，且在 `5180`/`18080` 浏览器完整转换+三档切换+导出 `.md` 全通过，正文无 U+FFFD、出处真实）；④ `https://docs.python.org/3/tutorial/classes.html` 首轮直连探测 200（1.82s），本轮低频抽样返回受控 **504 `UPSTREAM_TIMEOUT`**（15s 上游超时，带 `requestId`，前端提示改用网页文件导入）；⑤ `https://example.com/` 返回受控 **502 `UPSTREAM_CONNECT_FAILED`**（连接失败，非服务 500 崩溃）。本轮低频抽样 3/5（60%）稳定直接 200、2/5（40%）出现上游超时或连接受限并获受控错误与文件导入兜底——印证真实公网静态抓取受限为预期内风险，警告与「改用网页文件导入」兜底链路准确可用，不承诺 100% 公网站点可抓。

### 风险与恢复

- **风险**：跨模块问题可能互相推诿或只在 5180 代理正常而 18080 同源下暴露（如绝对 API URL 写死）；本任务强制两种入口形态都抽验。
- **兼容性**：联调修复不得破坏冻结 API 契约或已验收 PRD 行为。
- **回滚/恢复**：跨模块联调中若某修复引入回归，按任务/阶段快照回退该局部改动并重新定位，保留测试证据。

<a id="t-044"></a>
## 异常降级、请求竞态、资源过期与服务重启恢复跨模块联调

任务 ID：T-044

### 目标与边界

#### 目标
确保在故障、竞态、过期和降级条件下系统不白屏、不串数据、不丢手改、不产本地死链，满足状态矩阵与降级承诺。

#### 范围内
- 后端离线/重启韧性：已加载文档后停止后端 → 验证粘贴 HTML（后端停止下新粘贴）与内置示例仍可零后端转换和导出 `.md`/单 HTML → 重启后端 → 点健康徽标重新检测恢复绿点；旧 `resourceId` 访问返回 404 资源不存在提示，重新导入文件后恢复
- 慢响应、重复提交与竞态：本机测试站提供延迟 5s～12s 的慢接口页 → 验证提交中按钮变取消且重复点击不发新请求 → 先发慢请求 A 立即改发新 URL B → B 先返回 A 后返回时 UI 保持 B 的结果不闪回 A（`requestSeq`/`documentId` 守卫）；参数快速连续修改 10 次时防抖只执行末次重算且右栏无中间闪烁回退
- TTL 过期与存活终检实战：通过配置短 TTL 测试实例（`W2M_TEMP_TTL_MINUTES=5` 最小配置值，测试中用后端时间注入/monkeypatch 或清理临时目录模拟到期——5 分钟真实等待可用缩短 `TempStore` 测试 TTL 的受控测试实例执行而不改生产代码）使本地图片过期 → 界面提示 → 执行导出离线 ZIP 触发 API-5 实拉失败 → API-4 按 `originalUrl` 自动重下（可控图片源仍在线）成功入包 / 另一图片源已下线导致重下失败 → 导出副本回退 `originalUrl` 在线链接并提示，右栏手改原文保持不变
- 外部资源降级：① HTML 引用外部不可达 `<link rel="stylesheet">`（指向 `127.0.0.1` 动态端口立即关闭/挂起至超时）时流水线不因外链样式失败崩溃，退化为内联样式与特征判定且长正文段落不被额外误删；② 防盗链图片 403 或 SVG 不安全时保留在线 URL 并给失败原因；③ 前端 HTML >5MB 出现 `LARGE_HTML_PERFORMANCE` 警告但仍可尝试转换不崩溃
- 非法输入边界恢复：非法 CSS 选择器（`[[[`）标红/警告不白屏；排除规则删掉全部内容时出现 `SELECTION_EMPTY` 可恢复空态提示（指引撤销点选/移除排除/切回自动三档），按提示操作后内容恢复

#### 范围外
- 不为通过测试临时放宽安全阈值（如允许链路本地 IP、延长硬超时超 15s）
- 不在本任务写步骤 8 正式 `test-plan.md`（步骤 8 T-045 创建）

#### 不变项（重构任务必填）
- 无（非重构任务）

### 技术方案

#### 影响位置
- **页面/组件/状态**：状态矩阵全部异常/恢复分支的实际跨模块表现
- **服务端路由/服务/API**：超时、取消、TTL 过期、4xx/5xx 错误在真实进程下的行为
- **数据模型/迁移/存储**：`localStorage` 无正文污染复核；`manualBackup` 恢复行为

#### 模块协作（新增模块或跨模块时按需填写）

网络/服务端故障信号 → `api/client`（`ApiError` 或超时/取消）→ `sessionController`（状态机动作与提示）→ `sessionReducer`（保留旧结果/`manualBackup`/清理临时态）→ UI 警告与恢复按钮；临时资源 TTL 到期 → API-5 404 → 预览提示与导出存活终检联动。

#### 实现说明

- 时间相关测试避免真等 30 分钟：后端 TTL 测试在独立测试进程用配置 `W2M_TEMP_TTL_MINUTES=5` 结合 `TempStore` 时间函数注入（或 pytest 内已测过的单调时钟快进逻辑）+ 集成层直接删除受控临时目录文件制造 API-5 失败来驱动前端存活终检，两种手段结合并在证据中说明模拟方式。
- 外部 CSS 不可达测试用“连接立即拒绝（端口未监听）”与“连接挂起 10s 后断开”两种本地可控端点：确认离屏 iframe `load` 不被挂死超过合理超时（tech-arch 允许外链样式最长短等待降级，超时按内联/特征降级），流水线 Promise 最终正常 resolve。
- 竞态测试必须断言“后发的 B 结果在界面上保持至少 2 个轮询周期后仍是 B”（防止 A 延迟 1 秒后到达把 B 覆盖）。

#### 权威文档引用
- **API 契约**：[api-contract.md](../../../tech/api-contract.md) 2.6 节超时/取消/重试语义、3 节 `RESOURCE_EXPIRED` 等错误码
- **技术架构**：[tech-arch.md](../../../tech/tech-arch.md) 12.3 节可靠性/可观测性与降级运行、4.3 节外部 CSS 不可达降级规则、7.3 节点选快照
- **环境事实**：[dev-info.md](../../../info/dev/dev-info.md) 6 节 TTL 配置、8 节离线验证入口说明
- **项目规则**：[project-rules.md](../../../rules/project-rules.md) 1 节北极星优先与 4 节安全/数据边界

### 实施步骤

1. 编写 `tests/e2e/degradation-race-recovery` 联调脚本与本地可控故障测试服务（支持慢响应、慢 CSS、防盗链 403、图床下线、GBK 错误声明等场景）。
2. 在 Chrome 隔离上下文逐项执行后端停止/重启、慢请求取消与 A/B 竞态、快速参数变更、TTL 过期导出重下/回退、外部 CSS 不可达、非法选择器与全删空结果恢复用例。
3. 对任何不符合预期的降级表现（如误清空旧结果、旧响应覆盖新输入、过期导出未回退导致死链）取证并修复，重跑关联单测与本链路。
4. 核对验证全程 console 无未捕获异常、浏览器不弹原生 alert 循环、服务器日志无敏感 query 泄露，汇总证据提交步骤 7 阶段验收。

### 技术输入与交付

- **输入产物**：T-043 主链路联调已完成；后端 TTL/超时/错误处理能力（5D 已单测）
- **历史关联**：无（首轮开发，无既有旧版本功能或历史返工任务）
- **输出产物**：`tests/e2e/` 降级与竞态恢复联调脚本、`docs/test/evidence/M1/M1-7-r1/` 异常降级、竞态与恢复联调报告（计划路径以代码格式列出，待本任务执行时创建）
- **对接阶段**：步骤 8 整版系统测试（步骤 7 验收通过为前提）

### 验证与验收

> 实现前列计划，执行后补实际结果。验证按 [project-rules.md](../../../rules/project-rules.md) 与 [tech-arch.md](../../../tech/tech-arch.md) 的分层工具矩阵执行，必验项与阶段反馈按 `22-stage-gates.md` 验收分工区分。

| 验收内容与依据 | 必验或阶段反馈 | 前置条件与验证步骤 | 预期结果 | 工具或确认人 | 实际结果与判定 | 证据或补证动作 |
|---|---|---|---|---|---|---|
| 后端离线粘贴/示例可用与重启后恢复（P0-3 用例 2、P0-8 用例 3） | 必验（L2 功能） | 停止后端后在页面粘贴 HTML 转换并导出 `.md`，再点击 1 个内置示例；随后重启后端并点重新检测 | 后端停止期间顶部红点与离线提示正确，粘贴 HTML 转换与导出正常完成、内置示例零外网载入；重启后重新检测恢复绿点且 URL 抓取恢复可用 | Agent（真实 Chrome 联调） | **通过（L2，真实进程停启与隔离 Chrome）**：停止 18080 后端进程并点重新检测后，健康徽标 `data-online=false` 转红点、离线横幅精确显示「后端未连接：URL 抓取与文件解析暂不可用，粘贴 HTML 转换仍可正常使用」、URL 提交按钮离线禁用。后端停止期间新粘贴 HTML 转换完整（首/尾正文与表格哨兵全保留），导出 `.md` 与单 HTML 均经独立 Python 磁盘回读校验通过（`.md` 与右栏逐字一致、无 BOM 纯 LF；单 HTML 0 script 合规），全程 0 个 `/api/v1` 请求；在 CDP `Fetch` 域拦截全部非本机请求（零外网可达环境）下点击内置示例完整转换出 643 字 Markdown 与对比视图，0 个非健康业务 API 请求（示例预览尝试加载其内置演示在线图 URL 被断网环境拦截，不影响示例转换与展示，已如实记录）。重启后端并点击重新检测后恢复绿点、离线横幅消失、URL 抓取恢复可用。范围内合并验证「旧 `resourceId` 404 提示重新导入文件」：独立导入含内嵌图片的 ZIP 后停启后端清空内存 TempStore，旧 `previewUrl` 返回 **404 `RESOURCE_NOT_FOUND`**，focus 探活弹出「临时资源引用已失效」提示与「重新导入原文件」按钮，点击后切到文件页并展开另存指引，重新上传原 ZIP 后新 `previewUrl` 返回 **200** 且正文恢复 | 报告 [t044-degradation-recovery-report.json](../../../test/evidence/M1/M1-7-r1/t044-degradation-recovery-report.json)（`phases.phase4.pass=true`）；脚本 `tests/e2e/t044DegradationRecovery.cjs`；截图本地留档 `docs/test/evidence/M1/M1-7-r1/screenshots/t044-p4-*.png` |
| 慢请求取消、防重复提交与新旧响应竞态零串扰（P0-8 用例 2、NFR 3.1 并发/竞态） | 必验（L2 功能） | 用延迟可控测试端点模拟慢 URL A（8s）与快 URL B（0.3s），A 发出后 1s 发 B，并测试重复点击和取消按钮 | loading 中重复点击无新增 `/fetch` 请求（Network 计数验证）；B 先展示后即使 A 原应返回的时间点过后 UI 仍保持 B；点击取消后请求终止、按钮恢复可输入且保留上一次结果 | Agent（CDP Network 监听 + DOM 断言） | **通过（L2）**：① loading 中按钮变「取消抓取」，在输入框重复按 Enter 3 次后浏览器 `POST /api/v1/fetch` 计数仍为 **1**、测试站收到慢页请求数仍为 **1**（零并发重复请求）；点击「取消抓取」后按钮在 5s 内恢复「解析并转换」（`data-loading=false`），无新增红色错误提示，右栏保留上一次成功 Markdown 逐字不变。② A/B 竞态：A 在 t=1s 确认仍在途（`isLoading=true`），点击真实取消按钮取消 A 并以真实 UI 提交 B（0.3s），B 于 **435ms** 后展示；A 的 HTML（真实经后端取回）由传输包装层延迟至 A 起始后 8000ms 才交付且不随 `signal` abort 消失（`deliveredLate=true`），持续采样 38 次（含 A 原 8s 时间点之后 7 个样本），标题与正文始终为 B（`慢速页面B标题`、`SlowPageTagB1Sentinel`），`allKeptB=true` 零闪回。范围内合并验证「参数快速连续修改 10 次防抖」：以 40ms 间隔连续修改 10 次手输 CSS 选择器，`computeSeq` 增量严格为 **1**（仅末次重算执行），最终选择器结果精确生效，高频采样右栏文本无中间值闪烁回退 | 报告 [t044-degradation-recovery-report.json](../../../test/evidence/M1/M1-7-r1/t044-degradation-recovery-report.json)（`phases.phase1.pass=true`）；截图本地留档 `docs/test/evidence/M1/M1-7-r1/screenshots/t044-p1-after-cancel.png` |
| TTL 过期图片在导出时自动重下或回退在线 URL，导出包本地死链数 = 0（P0-7 用例 9 真实集成） | 必验（L2 功能） | 构造 2 张可重下原图 URL 在线 + 1 张原图 URL 已下线的本地文档图片，使后端临时缓存失效后执行离线 ZIP 导出并解压核对 | 2 张重下成功打入 `images/`，1 张在导出副本中回退为其 `originalUrl` 在线地址；弹窗/提示显示回退说明；ZIP 内 `.md` 中每个 `images/` 引用都有非空对应文件（死链数 0），右栏编辑器原文未被改动 | Agent（真实导出落盘解压断言） | **通过（L2）**：模拟方式如实记录——重启后端进程清空内存 `TempStore` 使旧临时资源 API-5 真实返回 404（模拟 TTL 到期缓存失效，不改生产代码与 TTL 阈值），并通过测试站控制将第 3 张原图下线返回 404。3 张图本地全部 ready 后用户真实键盘手改右栏（`isDirty=true` 含手改哨兵）；缓存失效后旧 `previewUrl` 实测 404（`RESOURCE_NOT_FOUND`），界面探活出现临时资源失效提示。执行导出离线 ZIP 触发存活终检：2 张在线原图被 API-4 按 `originalUrl` **真实重下**（测试站观测到对 `ttl-live-a`/`ttl-live-b` 的真实请求各一次）打入 ZIP `images/`（ZIP 内本地引用恰为 2 个），1 张已下线原图重下失败在导出副本中回退 `originalUrl` 在线地址，toast 明确提示「1 张本地图片临时缓存已失效，已在导出文件中回退为原在线链接」。独立 Python 校验 ZIP CRC/无 BOM/纯 LF/引用与文件集合严格相等/魔数有效且显式本地死链数 **0**；解压后以 `file://` 并拦截外网打开 2 张本地图 `naturalWidth=120` 均正常显示。右栏编辑器原文（含手改内容）导出前后**逐字一致未改动** | 报告 [t044-degradation-recovery-report.json](../../../test/evidence/M1/M1-7-r1/t044-degradation-recovery-report.json)（`phases.phase3.pass=true` 及 `zipDeadLinksDetail`、`offlineZipImgs`）；截图本地留档 `docs/test/evidence/M1/M1-7-r1/screenshots/t044-p3-before-ttl-export.png` |
| 外部 CSS 不可达、非法选择器与全删空结果均优雅降级不崩溃（PRD P0-5 边界保护） | 必验（L2 功能） | 输入引用挂起/不可达 `<link>` CSS 的正文 HTML、`[[[` 非法选择器、以及会清空全部内容的排除规则，观察结果并执行恢复建议 | 外部 CSS 不可达不卡死且长正文保留；非法选择器标红/警告不白屏；全删空时展示可恢复提示且点击撤销/切自动模式后正文恢复 | Agent（真实 Chrome 断言） | **通过（L2）**：① 外部 CSS 立即拒连（未监听且本进程持有不监听 socket 的端口）模式长正文就绪耗时 **426ms**，挂起 10s 后断开的慢 CSS 模式就绪耗时 **828ms**（远小于 10s 挂起，外链样式短超时降级未卡死流水线），两模式 6 段长正文全部保留、无白屏。② 非法选择器 `[[[` 在高级抽屉触发 `aria-invalid=true` 标红与 `[data-testid="custom-css-errors"]`（含 `INVALID_SELECTOR` 与 `[[[`），Markdown 正文保留不白屏，清空后提示消失。③ 手输 CSS 排除唯一正文块触发 `SELECTION_EMPTY` 警告提示（文案「当前选取/排除规则下转换结果为空，请检查锁定范围或排除规则」）与空结果状态；按提示移除排除规则后正文哨兵恢复、`SELECTION_EMPTY` 消除。范围内合并验证：防盗链图返回 `UPSTREAM_HTTP_ERROR`（明细「目标站点返回异常 HTTP 状态（403）」）与危险 SVG 返回 `SVG_UNSAFE`（明细「SVG 含潜在不安全内容，已拒绝本地保存」）均保留原在线 URL 并在明细面板显示具体原因，正常对照图 ready；粘贴 **5.29 MB** HTML 触发 `LARGE_HTML_PERFORMANCE` 警告且首尾正文保留、0 API 请求不崩溃。`localStorage` 仅存 `web2md:prefs:v1`（617 字节偏好配置），无正文/Markdown 污染；4 个阶段全程 `nativeAlertCount=0`、`pageErrors` 为空，后端 stdio 日志不含注入的敏感 query 值或参数名 | 报告 [t044-degradation-recovery-report.json](../../../test/evidence/M1/M1-7-r1/t044-degradation-recovery-report.json)（`phases.phase2.pass=true`）与后端日志脱敏审计 [t044-backend-stdio.log](../../../test/evidence/M1/M1-7-r1/logs/t044-backend-stdio.log)（审计汇总字段 `backendLogAudit.pass=true`）；截图本地留档 `docs/test/evidence/M1/M1-7-r1/screenshots/t044-p2-*.png` |

- **验证步骤**：故障注入全部针对本机受控测试服务与本流程自己启动的服务进程，不对外部公网站点做故障注入或压测；测试完成后恢复后端正常在线状态供步骤 8 使用。
- **质量门控**：全量静态检查与单元测试保持 exit 0；全部异常降级与恢复 E2E 断言通过，无遗留阻断级 Bug。
- **验收标准**：
  - 后端离线本地转换导出可用、重启健康重连恢复链路实测通过。
  - 取消、防并发重复提交、慢旧响应不覆盖新结果与快速调参防抖经真实浏览器验证通过。
  - 资源过期导出自动重下/在线回退与外部样式降级、空结果恢复全部满足零死链和不崩溃承诺。
- **基线证据**：无（非重构任务；前置需求与架构基线为已验收 PRD v0.7 与 `M1-3-r2` 技术架构 v1.1）
- **证据落点**：计划统一归档至工作区持久目录 `docs/test/evidence/M1/M1-7-r1/`（位于工作区持久证据目录、未被 .gitignore 忽略；任务执行后回填实际报告、日志与证据链接，临时目录禁用规则遵循 Skill 长期证据归档约定）

### 待验证线索

- 2026-12-24 待验证线索：后端 httpx 流式响应在客户端 abort 取消后，上游目标站连接是否在毫秒～秒级内被关闭释放（uvicorn 对取消任务传播行为）；验证方式：本任务取消慢响应请求后检查后端测试服务收到连接断开日志或连接数回落。
- **2026-12-26 实测结论（已验证）**：对延迟 8s 的慢响应页面发起真实 URL 抓取，loading 约 0.6s 时点击「取消抓取」，测试站服务端通过 socket 轮询在请求开始后 **608ms**（首次运行另测为 605ms）即检测到上游 TCP 连接断开（EOF/RST），远早于 8s 慢响应完成，未出现空跑至 15s 超时的情况；证明 `Bug-003` 修复后的后端 `is_disconnected` → httpx/ASGI 取消桥接在真实 uvicorn 子进程与浏览器 `AbortController` 联合运行下实现亚秒级上游连接释放（报告 `t044-degradation-recovery-report.json` `cancelAndDuplicate.upstreamDisconnectAfterMs`）。

### 风险与恢复

- **风险**：慢外部 CSS 阻塞离屏 iframe `load` 导致整次转换卡住；若真实复现需按 T-012 预留的外链样式就绪超时降级机制处理，并补单测防回归。
- **兼容性**：无
- **回滚/恢复**：联调缺陷修复遵循最小变更与回退点记录原则，保留每次失败与复验证据。

---

## 阶段完成结果

> 阶段完成时只记录实际产出与偏差；任务状态和阶段验收结论统一写入 [project-progress.md](../../project-progress.md)。

- **实际产出**：
  - 联调脚本与独立可控测试站：`tests/e2e/sysJointFixtureServer.py`（动态端口纯标准库测试站，现场生成真实 120×80 PNG 字节、TCP 断开轮询观测慢页/慢图/慢 CSS、持有不监听 socket 的连接拒连端口、防盗链 403/不安全 SVG/图床下线控制端点）、`tests/e2e/t043SystemMainLink.cjs`、`tests/e2e/t044DegradationRecovery.cjs`（零 Playwright 依赖，Node 24 原生 WebSocket 直连 Chrome CDP 隔离上下文）。
  - 持久验证证据与日志：`docs/test/evidence/M1/M1-7-r1/` 下 [t043-main-link-report.json](../../../test/evidence/M1/M1-7-r1/t043-main-link-report.json)（8/8 组通过）、[t044-degradation-recovery-report.json](../../../test/evidence/M1/M1-7-r1/t044-degradation-recovery-report.json)（4/4 阶段通过、后端日志脱敏通过）、[api-contract-18080-report.json](../../../test/evidence/M1/M1-7-r1/api-contract-18080-report.json)（40/40）与 [api-contract-5180-report.json](../../../test/evidence/M1/M1-7-r1/api-contract-5180-report.json)（39/39）、`logs/` 门控与测试先行日志、`screenshots/` 本地截图（PNG 按 `.gitignore` 规则不入库但本地保留可查看）。
  - 联调缺陷修复及防退化单测：`web/src/core/pipeline/step6Exclude.ts` 与 `web/src/core/pipeline/step4Scope.ts`（修复 `Bug-005`）、`web/src/App.tsx`（修复 `Bug-006`）；新增 `web/src/core/pipeline/bug005SmartExclude.test.ts`（5 用例）与 `web/src/views/bug006AppPointSync.test.tsx`（1 用例）。
  - 文档更新：`project-progress.md`、`STEP-7.md`、`docs/debug/bug-record.md`、`bug-index.md`、新建 `bug-taxonomy.md`，以及 `docs/info/dev/dev-info.md` 与 `docs/test/README.md`（提交 `M1-7-r1` 前同步）。全局经验库新增 2 条脱敏 EXP（`EXP-20261226-0048-001`、`EXP-20261226-0048-002`）。
- **方案偏差**：无架构或契约偏差；测试机制层面有三处如实说明的等价实现（不改变验收标准与阈值）：① TTL 到期模拟采用任务卡允许的「重启独立后端进程清空内存 TempStore 使旧 `resourceId` API-5 真实返回 404」而非真等 30 分钟（`TempStore` 最小 TTL 5 分钟，单调时钟快进已由后端 pytest 覆盖）；② A/B 竞态因 PRD P0-8 与控制器规定 loading 期间禁止并发重复提交，按 NFR 3.1「取消旧请求或忽略先发过期响应」在 t=1s 真实点击取消按钮并发 B，并通过适配器传输包装层让 A 的真实后端响应延迟至原 8s 时刻交付以实测迟到响应守卫；③ 离线内置示例按「转换与加载零后端/零外网依赖」验证（示例内置一张演示用在线图片 URL 在预览加载时会尝试外网请求，已在零外网拦截环境证明不影响示例加载与转换）。
- **外溢发现**：联调发现 `Bug-005`（默认 `smart` 下 Readability 剥除 `class` 导致手输 CSS 与非 `#id` 点选排除静默失效）与 `Bug-006`（`App.tsx` `stateRef` 渲染期更新滞后导致点选/撤销/重置按上一次 settings 重算）两个 High 级纯实现缺陷，均属本阶段授权联调修复范围，已按测试先行最小修复闭环。另有两条范围外候选建议未实施（不改动本阶段代码）：公开站点 `docs.python.org` 偶发 15s 上游超时与 `example.com` 连接失败属预期内公网静态抓取受限；内置示例中的演示在线图片 URL 若希望纯离线预览连图也可见，可在未来轻量评估是否改为内嵌资源（本阶段不改已冻结示例基线）。
- **遗留项**：无阻断级遗留 Bug；步骤 8 全量 71 场景系统测试、性能/压测与正式 `test-plan.md`/`test-cases.md` 按阶段范围外约定留待步骤 8（`T-045` 等）；步骤 8～9 未启动。
- **验收摘要**：首提候选 [M1-7-r1](../../project-progress.md#m1-7-r1) 已提交用户 L3 验收（`待验收 + 待结论`，结论 `待结论`）：步骤 7 两个任务 `T-043`（8/8 组）与 `T-044`（4/4 阶段）L1/L2 客观检查全部通过，联调缺陷 `Bug-005`/`Bug-006` 均测试先行修复闭环；全量 Vitest 194/194（28 文件）、后端 pytest 200/200、双入口契约 40/40 + 39/39（合计 79 项）与 tsc/eslint/ruff/mypy/build 全部 exit 0；不可变提交快照 `submission-snapshot/` 三方 SHA-256 核验 100% 一致（详见进度页 [M1-7-r1](../../project-progress.md#m1-7-r1) 验收记录）。停在门控等用户 L3，不代签、不自动进入步骤 8、不擅自 Git 提交步骤 7 新改动。
- **最终验收结论（2026-12-26 01:11:43 UTC+8）**：首提候选 `M1-7-r1` 已获用户本人明确 L3 结论原话「验收通过 M1-7-r1」，步骤 7 正式转为 **`已完成 + 已通过`**，并归档验收生效快照 `docs/test/evidence/M1/M1-7-r1/accepted-snapshot/` 与核验记录 `acceptance-l3-result.json`（提交时 `submission-snapshot/` 原字节未动）。步骤 7 成为当前正式生效系统联调基线（整合实现基线 `M1-6-r2` 与 `Bug-005`/`Bug-006` 联调修复一并生效）。最终验收记录锚点：[M1-7-r1](../../project-progress.md#m1-7-r1)；上方「验收摘要」中提交时点写的 `待结论` 为当时状态摘要，最终以本行与 `project-progress.md` 为准。未启动步骤 8，未执行 Git 提交/推送。
- **关联记录**：PRD [prd.md](../../../prd/prd.md)、技术架构 [tech-arch.md](../../../tech/tech-arch.md)、API 契约 [api-contract.md](../../../tech/api-contract.md)、开发环境 [dev-info.md](../../../info/dev/dev-info.md)、进度 [project-progress.md](../../project-progress.md)、Bug 记录 [bug-record.md](../../../debug/bug-record.md)（`Bug-005`、`Bug-006`，状态均已解决）；当前无 CHG。
- **M1-7-r2 修订补充（2026-12-26 典型真实链接专项）**：
  - 起因与状态流转：首提 `M1-7-r1` 经用户 L3 通过并提交推送 `b3f31fb` 后，用户以 `/goal` 要求选取典型真实 HTML 链接通过浏览器真实请求解析做功能测试并修复至转化无问题；步骤 7 按「回退失效」由 `已完成 + 已通过` 回退 `进行中 + 未提交`、`T-043` 退回 `开发中`（`T-044` 保持 `已完成`），现完成修复与全部 L1/L2 重验后恢复 `T-043` `已完成`、步骤 7 提交修订候选 `M1-7-r2`（`待验收 + 待结论`），下游步骤 8～9 由临时 `阻塞` 恢复 `待启动 + 未提交`（未启动）。
  - 样本与标注：7 个真实 URL（用户 4 条拆开后 + Runoob 图文同排、OWID 图表专题、MDN 图文教程）共 9 个场景；`tests/fixtures/typical-real-sites/annotations.json` 在跑被测转换前由独立 `httpx` 静态响应与 Python `email` 标准库解析的 Chrome MHTML 主部件构建（仅对经 DOM 祖先链核实为 `<a>` 链接卡、邮件订阅推广卡与页脚反馈组件的非正文项从核心正文标注剔除并移入 `denoised-full` 找回核验，全部核心正文/代码/表格项标准未降低）。MHTML 第三方原文与导出全文仅留 gitignored 本地目录，持久证据只存特征核对结果、哈希与统计。
  - 缺陷闭环：`Bug-007`（链接密度删表格 `td`/含表容器致错列丢表）、`Bug-008`（多子 `<code>` 无 `\n` `<pre>` 压成单行）、`Bug-009`（Monaco `.view-line` 代码未抢救整块丢失）、`Bug-010`（`brush:` 语言未识别与语言标签孤立残留）、`Bug-011`（标题永久链接/自锚点污染）、`Bug-012`（标题相邻 `<b>` 产生 `****` 渲染出字面星号）、`Bug-013`（Logo/页眉 H1 误选与文章内 `<header>` 边界）、`Bug-014`（Readability `unlikelyCandidates` 子串 `sidebars`/`header` 与兄弟提升阈值丢弃文章导言，最终采用 `recoverArticlePreamble` 按 uid 无重复前序导言找回）、`Bug-015`（SPA 空壳无文件导入按钮与误报 `SELECTION_EMPTY`）、`Bug-016`（MHTML 逐资源重复解析全量 HTML 123.3s 超时 → 单次扫描 6.2s/HTTP 5.455s）、`Bug-017`（评论表单文本进 `author`）、`Bug-018`（暂存文件误显示已载入）、`Bug-019`（无宽高 viewBox 小图标放大渲染与 `[](url)` 空文本链接）。
  - 最终候选验证：双入口典型链接 E2E **18/18**（[typical-real-sites-final.json](../../../test/evidence/M1/M1-7-r2/typical-real-sites-final.json)）、T-043 回归 **8/8**、契约 **79/79**；Vitest **210/210**、后端 pytest **201/201** 与 tsc/eslint/build/ruff/mypy 全部 exit 0；人工抽查导出代码块/标题并目视核对截图（vLLM 左预览图标异常已消除，SPA 警告主按钮清晰）。未引入任何依赖或后端无头浏览器，未改 PRD/契约，未执行 Git `add`/`commit`/`push`。
  - 已知边界（非本轮 P0 缺陷）：纯 CSR SPA（钉钉 API、ModelScope 快速开始）URL 静态抓取按冻结 PRD 2.1/P0-1 只能拿到空壳（P0 无头浏览器为非目标、`text/markdown` 非 HTML Content-Type 拒绝亦为冻结契约），现已闭环「准确警告 → 一键文件导入 → 浏览器另存 MHTML 完整转换」链路；若用户希望粘贴纯 SPA URL 即不经手动另存直出全文，须另行授权变更范围/契约后再评估方案。vLLM Frontmatter `title` 按契约 `article.title` 优先取到 Readability 截断的 `Flash - vLLM Ascend (中文)`（正文 H1 正确），保持冻结契约优先级未改。（注：本条为 `M1-7-r2` 时点记录，纯 SPA URL 处理策略已被 `CHG-20261226-01` 与下方 `M1-7-r3` 修订更新。）
- **M1-7-r3 修订补充（2026-12-26 目标口径补充：SPA 渲染直转与格式层级一致）**：
  - 起因与状态流转：用户在 `/goal` 续接目标中明确「网页看到的主要内容与转化后的markdown内容要一致，格式层级也尽量一致」，点名纯 SPA 参考链接仅静态告警不满足目标。`M1-7-r2` 未获 L3 按「待验收提交失效」回退（快照与口令作废），`T-043` 退回 `开发中`；按用户明确目标授权登记 `CHG-20261226-01` 与 [ADR-006](../../../tech/arch/ADR-006-SPA空壳本机浏览器渲染回退抓取.md)（`提议`，L3 确认随 `M1-7-r3`），同步 PRD `v0.8`、架构 `v1.3` 候选、`api-contract.md` 5.3 行为口径（字段/错误码/9 码警告枚举不变）与 `project-rules.md`（历史 `M1-1-2-r7`、`M1-3-r2`/`r3` 已通过结论与快照保留）。现 L1/L2 全部验证通过并提交 `M1-7-r3`（`待验收 + 待结论`），`T-043` 恢复 `已完成`（累计 44/52），步骤 8～9 恢复 `待启动 + 未提交`。
  - 架构与实现（零新依赖）：`fetch_service.py` 仅在静态 HTML 命中 `is_likely_spa_shell` 三要素时用剩余共享 15s 预算（<4s 跳过）调用新增 `browser_render_service.py` 与 `server/scripts/chrome_cdp_render.mjs`：本机已装 Chrome `--headless=new` + 一次性临时 `user-data-dir` + 独立无痕 BrowserContext，Node 内置 `WebSocket` 直连 CDP；`Fetch.requestPaused` 对所有 http(s) 请求（含跳转与子资源）按 `net.BlockList` 做 IP 策略拦截，非 http(s)/data/blob 拒绝；正文稳定轮询 + 有界懒加载滚动 + Monaco `getModels()` 按 `data-uri` 物化 `<pre><code data-code-lang>`；stdin 传参保护 query 不进 argv；并发信号量 ≤2；超时/取消无 await 同步杀整棵进程树并清理临时目录；结果经非空壳/可见字数/10MB/合法 URL 复核后返回渲染 HTML（`utf-8`、`sourceType='url'`），失败自动退回静态 `LIKELY_SPA_SHELL` + 一键文件导入。前端 Turndown 位置不变；`Bug-020`/`Bug-021`/`Bug-022` 分别修复 `w2mCell` 首尾 `<br>`、`w2mInlineCode` 纯 `textContent` 与 `w2mStrong` 侧翼闭合回退。
  - 运行环境修正：复现 T-039 已记录的 Windows `--reload` 子进程热替换挂起问题后，在线 `18080` 改用标准入口 `python -m app`（无 `--reload` 单进程，承载于持久后台任务）运行最终代码与最新 `web/dist`。
  - 验证结果：上方 3 行预登记必验项全部实测通过——7 URL 直抓 + 2 MHTML 共 9 场景双入口 **18/18**、层级与章节顺序断言全过、左原页与右渲染预览目视并排一致（含钉钉 29 行完整模型代码）；后端 Vitest/pytest 分别为前端 **214/214**、后端 **217/217**，ruff/mypy/tsc/eslint/build 全 exit 0；T-043 **8/8**、契约 **79/79** 通过；零新增依赖，历史不可变快照未改动，未执行 Git `add`/`commit`/`push`。
