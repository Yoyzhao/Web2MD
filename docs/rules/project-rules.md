# 项目规则（Web2MD）

> 本文件仅记录当前项目成立的约束与约定。流程、安全与门控底线遵循 `fullstack-general`（Skill 版本基线：`general-1.71.8`）。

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

## 3. 技术栈与架构约束（已确认）

- **后端**：Python（本机 `3.13.12`），轻量级应用；P0 不引入数据库/ORM、不引入 Playwright/Chromium 等重型无头浏览器依赖。
- **前端**：必须使用 **TypeScript**；具体框架（React/Vue）与 UI 组件库在步骤 3 确认。
- **转换引擎**：必须使用 **Turndown**（`turndown` 配合 `turndown-plugin-gfm`），在**前端浏览器**中执行；禁止用 Python Markdown 转换库替代 Turndown。
- **转换正确性硬约束（经 spike 实证，禁止违反）**：
  - 执行顺序固定遵循 PRD `P0-5` 线性流水线 **Step 0 → Step 8**：`<base href>` 必须在 Readability 之前注入（防链接被改写成前端 localhost）；公式/媒体/Tab 标签必须在删除 `script`/`iframe`/`button` 之前提取；折叠正文恢复必须在 `display:none` 隐藏过滤之前执行；
  - 任何清洗步骤**禁止删除 `<input type="checkbox">`**（保留任务列表勾选状态）；默认列表符显式设 `bulletListMarker: '-'`；
  - 图片地址映射只替换 Markdown 图片语法节点（`![...](...)`，跳过代码块），禁止全文裸字符串替换；导出本地图片模式必须先做存活校验（失败重下或回退原在线 URL），保证 `images/...` 零死链；
  - `<style>` 与 `<link rel="stylesheet">` 在 Step 3～Step 5 计算样式完成前禁止删除，统一在 Step 7 移除（防类样式隐藏/悬浮漏检）；点选锁定必须在已清洗的 `workDoc` 中按预绑定 `uid` 取节点，不得从原始树重新克隆；右栏渲染预览与导出单 `.html` 必须先剥离文首 YAML Frontmatter 再渲染正文，标题计数不含 Frontmatter。
- **运行时资源本地托管**：前端 JS/CSS/字体/图标/代码高亮资源全部本地打包，**禁止使用外部公共 CDN**。

## 4. 安全与数据边界约束

- URL 抓取默认拦截环回、私网、链路本地地址；仅当用户单次请求显式开启“允许抓取内网/本机地址”时才放行私网/环回。任何情况下均强制协议白名单（`http/https`）、超时、大小与重定向上限，且逐跳重定向校验、禁用环境代理。
- 左栏原网页预览必须在禁脚本的沙箱 iframe 中渲染，**任何状态下严禁同时设置 `allow-scripts` 与 `allow-same-origin`**；开启“点选模式”（点选正文或点选排除）时 iframe 仅可使用 `sandbox="allow-same-origin"`（无 `allow-scripts`）并附加 CSP `script-src 'none'`，交互事件与高亮层只由父页面可信代码注入；右栏渲染预览与导出单 HTML 必须经过消毒，导出单 HTML 不含 `<script>` 与 `on*` 事件属性。
- ZIP/MHTML 解析必须防路径穿越（Zip Slip）、符号链接逃逸与解压炸弹；后端不按用户传入的任意文件路径读取磁盘文件。
- 图片本地下载必须复用与页面抓取一致的 SSRF 校验（协议白名单、固定已验证 IP、重定向逐跳校验、禁环境代理、内网开关单次请求授权）；落盘文件名由系统按魔数识别的真实格式生成，不使用远端 URL 文件名拼路径；含脚本的 SVG 须消毒或拒绝；只有成功落盘的图片才允许在 Markdown 中写为 `images/...` 本地引用。
- 网页正文、上传文件与转换结果不做服务端持久化；`localStorage` 仅存界面与转换参数偏好，不存网页正文；日志不记录网页正文或 URL 中敏感 query 值。
- 后端本地开发默认绑定 `127.0.0.1`；固定约定端口不可用时禁止自动递增换端口或擅自 kill 非本服务进程。

## 5. Windows 开发环境注意事项（来自全局经验库）

- Windows 下停止 `uvicorn --reload` 时须核查实际监听端口 PID 及 `spawn_main` 子进程，避免父进程退出后残留子进程占用端口。
- 后端代码修改后须以实际行为/启动日志确认重载已生效，不盲目依赖 StatReload 热重载。
