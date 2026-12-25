# Project Development Plan

> 本文件为 Web2MD 高层里程碑计划（只保留里程碑与大致功能点）。任务状态、负责人、优先级、依赖与正式验收结论唯一维护在 [project-progress.md](project-progress.md)；阶段内任务方案与验证计划见 `docs/plan/tasks/M1/STEP-<stage>.md` 各阶段入口。
> 已确认基线：[PRD v0.7（定稿冻结）](../prd/prd.md)、[tech-arch.md](../tech/tech-arch.md) `v1.1`、[api-contract.md](../tech/api-contract.md)（`v1.2` 已生效：第 1～5 节与数据字典承 `v1.1` 零改动，第 6 节随 `M1-5B-r2` 生效）、[dev-info.md](../info/dev/dev-info.md)（现行开发环境记录，技术栈基线 `v1.1`/`M1-3-r2`）与 `ADR-001`～`ADR-004`（已接受）。

## 里程碑

- [ ] **M1** Web2MD 核心转换与对比导出工具 — 候选版本：v1.0.0；预计完成日期：待定（按任务依赖顺序与阶段验收门控推进，不预设无依据日历日期）

## 大致功能点

- **输入与安全获取**：在线 URL 安全静态抓取（协议白名单、SSRF 固定已验证 IP 连接保留 SNI/Host、手动逐跳重定向上限、内网单次授权开关、6 级编码嗅探含 `gb2312` 别名与 `META_CHARSET_MISMATCH` 警告、SPA 空壳/重定向警告）；本地网页文件导入（`.html/.htm/.mhtml/.mht/.zip` 上传拖拽、防 Zip Slip/符号链接/压缩炸弹、格式差异化 `baseUrl` 优先级与包内资源 `previewUrl`/`resolvedUrl` 映射）；HTML 源码直接粘贴转换（纯前端离线可用、可选基准 URL 与纯文本确认）。
- **正文提取与净化流水线（P0-5 唯一线性 Step 0～8）**：`<base>` 基准注入与纯数字字符串 `uid`；公式 LaTeX/白名单媒体/Tab `tabMeta` 先抢救；checkbox 豁免与样式表活到计算后；代码去行号与折叠长文签名预检恢复；点选锁定 `uid` 取已清洗 `workDoc`、B1 空基准防污染、B2 主标题唯一、含图片维度有效判定与三档范围；`tabMeta` Tab 策略与受 `denoiseHiddenFloat`/`denoiseFeatureDensity` 开关控制的隐藏/悬浮/分词密度去噪、仅自身 `hasAttribute` 根豁免、排除保护；懒加载回填/绝对化/零宽净化、同源转换源、严格 9 枚举 `category` 的 `removedRegions` 与 12 类 `QualityWarning`。
- **Turndown 转换与参数配置**：实例工厂与 GFM 子插件独立挂载、双波浪删除线、表格单层防错列与复杂表 HTML 互斥保留（`tables=false` 零表格输出）、代码语言围栏与公式规则；预设 `preset`、恢复默认安全预设、`localStorage` 严格白名单偏好（`PrefsSchema` 持久化失败删键回默认并一次性提示，配额异常静默降级）与 300ms 防抖纯本地重算。
- **出处块与图片双模式**：真实元数据 `SourceMeta`（无声明 `author`/`published`/`source` 为 `null` 不编造）与 `frontmatter`/`quote`/`none` 精准区间替换（不动手改且 `isDirty` 保持）；`online`/`local` 图片双模式（`ImageSourceRef` 用 `key` 与 data 旁表 `Map`、双向 token 词法替换、仅 `ready` 写 `relativePath`→`localPath` 并回填全部 12 字段、按 `clientKey` 对齐防错配、10 项子批与跨子批 100MB/取消保留已完成、防盗链单次 Referer、魔数与 SVG fail-closed 白名单重序列化）。
- **左右对比与可视化点选**：CodeMirror 懒加载编辑器与沙箱预览/源码视图；左栏 `onlyInScope` 同源与 `markRemoved` 三色覆盖层（`manual` 红标恢复、`manual-css` 浅灰提示编辑、其余 9 枚举浅灰原因说明）；统一可视化点选器（正文单选锁定与排除栈、唯一性预检与粒度上下调整、捕获防跳转与退出全清理恢复 `onlyInScope`、点选 dirty 快照延迟提交）。
- **导出与复制交付**：UTF-8 无 BOM LF 的 `.md`、离线 ZIP（`.md` + `images/`）、单 HTML（剥 Frontmatter 内联样式、Base64 内嵌或保留在线、零 `images/` 残留与零脚本）与 File System Access 目录直写；导出前图片存活终检（`previewUrl` 实拉字节→API-4 重下一次→导出副本回退在线或移除，引用与文件集合严格相等）与 `ExportArtifact.imageSummary` 5 键摘要。
- **状态反馈、可访问性与本地后端服务**：空态 4 内置示例、防重复提交与取消、5s 健康探测与离线降级（粘贴可用）、错误与琥珀警告按 code 去重及 5 种 `action` 分发；契约 2.5 全部安全响应头与静态缓存策略（`Referrer-Policy`/`X-Frame-Options`/`immutable`/`no-cache`/`no-store`）、分接口客户端超时（2s/18s/35s/150s/15s）、25MB JSON 上限、出站全局信号量 20、受控临时资源 `TempResourceRecord` 生命周期（缓存命中复制到新批次独立 TTL）与单端口同源托管。
- **测试验证与运行交付**：URL 切片先行真实链路早期验证 + 全部 71 场景系统测试、≥12 合成与 ≥10 公开网页人工标注基准、独立解析器干净环境回读、北极星/性能/并发/容量/内存实测、专项安全测试与闭环回归；本地运行部署文档、步骤 9 适用性确认与干净副本运行验证。

## 里程碑阶段编排与验收原则

- **项目拓扑与验收节奏**：分离式（React/TS 浏览器端转换 + FastAPI 后端安全出站/解析/资源服务），`multi_agent: false` 单 Agent 串行，标准路径无托管。**整阶段验收顺序与门控保持**：`5A` 整阶段验收 → `5B` 整阶段验收 → 开发期实现窗口（见下）→ `5C` 整阶段验收（用户通过）→ `5D` 剩余任务完成并做 `5D` 整阶段验收（用户通过）→ `步骤 6`（须 5C 与 5D 均已验收通过）→ `步骤 7` → `步骤 8` → `步骤 9` 适用性核对与最终交付验收。
- **URL 切片开发期真实链路验证（落实用户选项 A 与 `22-stage-gates.md`「业务切片的真实链路验证」）**：`5B` 验收通过且共享契约冻结后，在单 Agent 串行下先实现 URL 主链路切片两侧最小闭环并做一次开发期真实链路验证——前端先完成 `T-007`～`T-021`（工程底座、全字段类型、流水线 Step 0–8 四段、Turndown、render、metadata/images、engine、API 协议层、reducer、controller、基础对比面板与 URL 最小工作台壳），后端先完成 `T-022`～`T-025`（工程底座、配置/DTO/日志、SSRF 固定 IP 传输与编码嗅探/API-2 `/fetch` 及 `/health`），随后执行 **`T-026` URL 主链路早期真实链路验证任务**（归属 `5D`，在真实 Chrome 隔离环境用默认 `httpAdapter` 连真实后端 `18080` 验证 URL 主链路、内网拦截、错误保留、取消与后端离线粘贴降级，证据存 `docs/test/evidence/M1/url-slice-early-check/`）。**该开发窗口内 `5C` 与 `5D` 在 progress 中均保持 `进行中 + 未提交`，不提前提交整阶段验收；该验证只证明 URL 切片已跑通范围，不替代正式步骤 6，也不合并 5C/5D 验收**。验证通过后回到 5C 完成剩余 `T-027`～`T-032`（导出核心、完整输入/抽屉/弹窗、三色覆盖层、点选器与完整组装门控）并提交 `5C` 整阶段验收；`5C` 获用户通过后再完成 5D 剩余 `T-033`～`T-039` 并提交 `5D` 整阶段验收；两者均通过后进入正式步骤 6。
- **任务编号与执行顺序关系**：新任务编号 `T-001`～`T-052` **按单 Agent 推荐执行先后顺序连续分配**，因此同一阶段任务的编号在 `STEP` 内可能呈现两段连续区间（如 `5C` 为 `T-007`～`T-021` 与 `T-027`～`T-032`，`5D` 为 `T-022`～`T-026` 与 `T-033`～`T-039`），这是 URL 切片先行的正常结果，不是乱序。单任务均为单一内聚可验证交付物。
- **5B 契约细化边界**：在 `api-contract.md` 全局规范内追加第 6 节字段级契约与映射（不改第 1～5 节表格与数据字典既有行，不触发步骤 3 回退），并在 5B 澄清空文件 400/参数错 422 场景化 `INVALID_PARAMS` 与单内嵌资源 >10MB 跳过登记口径。
- **步骤 8 与步骤 9 门控**：步骤 8 先建 `test-plan.md` 与 `test-cases.md` 并固化 H-18 基准资产再执行整版测试，4 项用户确认勘误/沙箱口径写入测试预期，冻结 PRD 文件与哈希不动。步骤 9 届时按 `22-stage-gates.md` 第三节提请用户确认本地运行交付适用性（登记不适用或本地运行交付验收）并完成干净环境单端口运行验证，步骤 4 不预签不适用/豁免。
- **里程碑完结条件**：M1 各阶段达准入口径且用户明确通过最终交付验收后，才按 `27-doc-lifecycle.md` 里程碑完结清单勾选本计划 M1 完成标记并填写实际完成日期、交付版本与最终验收记录链接。

### 阶段入口索引（定位任务方案，不复制任务状态）

| 阶段 | 入口文档 | 阶段重点 |
|---|---|---|
| 5A（前端原型设计） | [STEP-5A.md](tasks/M1/STEP-5A.md) | 组件与页面原型、设计 token 与交互草案验收（标准路径独立验收） |
| 5B（前端调整完善） | [STEP-5B.md](tasks/M1/STEP-5B.md) | 状态矩阵细化、字段级共享契约细化冻结与交互接口冻结（标准路径独立验收） |
| 5C（前端开发） | [STEP-5C.md](tasks/M1/STEP-5C.md) | 前端工程与依赖门控、流水线/Turndown/导出/图片/点选核心模块与 Mock 驱动页面闭环 |
| 5D（后端开发） | [STEP-5D.md](tasks/M1/STEP-5D.md) | 后端工程与依赖门控、SSRF 固定 IP 出站、编码与文件解析、临时资源与图片下载、SPA 托管与全量门禁 |
| 6（前后端整合） | [STEP-6.md](tasks/M1/STEP-6.md) | Mock 替换为真实 HTTP 适配器、URL/文件/图片/导出真实接口对接与契约回归 |
| 7（系统联调） | [STEP-7.md](tasks/M1/STEP-7.md) | 跨模块主链路真实浏览器联调与异常降级/竞态/资源过期联调 |
| 8（系统测试） | [STEP-8.md](tasks/M1/STEP-8.md) | 测试计划与用例、基准资产固化、71 场景/独立回读/北极星/性能/安全测试与缺陷闭环回归 |
| 9（部署与运行交付） | [STEP-9.md](tasks/M1/STEP-9.md) | 本地运行说明编写、步骤 9 适用性核对与本地运行交付验证、最终交付验收提请 |
