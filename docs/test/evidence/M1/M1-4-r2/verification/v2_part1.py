# -*- coding: utf-8 -*-
"""M1-4-r2 任务数据 Part 1：对应执行顺序 1～21（5A、5B、5C URL 最小前端闭环，拆细与契约全对齐）。"""
from __future__ import annotations

from v2_lib import adapt_old, make_task, ref


def build_part1() -> dict[str, dict]:
    out: dict[str, dict] = {}

    # 1-3: 5A（复用为主，小修术语）
    t = adapt_old("T-001", "design_tokens", "5A", [])
    out["design_tokens"] = t

    t = adapt_old("T-002", "proto_layout", "5A", ["design_tokens"])
    t["impl"].append("高级设置抽屉原型包含自动去噪两个子开关项（悬浮与挂件过滤 `denoiseHiddenFloat`、特征与链接密度去噪 `denoiseFeatureDensity`，默认均开启）并标注其边界说明。")
    out["proto_layout"] = t

    t = adapt_old("T-003", "proto_compare", "5A", ["design_tokens", "proto_layout"])
    t["in_scope"] = [
        s.replace("浅灰蓝自动去噪带原因角标", "浅灰蓝自动去噪带原因角标（含手输 CSS 导致的“手动 CSS 忽略”浅灰标记）")
        for s in t["in_scope"]
    ]
    t["impl"].append("三色标记图例与 5B 契约 `RemovedRegion.category` 对齐：仅点选排除（`manual`）为红色斜纹可恢复；手输 CSS（`manual-css`）为浅灰“手动 CSS 忽略”提示到高级设置编辑；其余自动去噪/范围外（含 `outside-lock`/`scope`/`hidden`/`float`/`feature`/`link-density`/`structure`）为浅灰原因角标。")
    out["proto_compare"] = t

    # 4-6: 5B
    t = adapt_old("T-004", "state_matrix", "5B", ["proto_compare"])
    t["in_scope"].append("明确图片下载取消提示文案（契约 2.6 节）：点击取消中止当前子批与后续子批，已完成子批保留，提示“已取消：成功 X 项已引用本地文件，其余保留在线链接，可点重试继续”。")
    t["in_scope"].append("明确后端健康探测交互节奏：页面启动探测一次，后端在线/离线探测以每 5s 周期（页面隐藏时暂停）与用户点击状态徽标重新检测、URL 输入失败后触发探测相结合（对齐 `api-contract.md` 2.6 节）。")
    out["state_matrix"] = t

    out["contract_fields"] = make_task(
        key="contract_fields", stage="5B", slice_label="共享契约细化",
        name="字段级共享契约、错误/警告枚举与上游契约张力澄清冻结",
        scope="在 `api-contract.md` 全局规范内补齐字段级 zod 规则、错误/警告枚举映射与契约张力统一口径并冻结 v1.2",
        impact_short="`docs/tech/api-contract.md`、`docs/tech/INDEX.md`、`docs/prototype/design-spec.md`",
        goal="在不改变全局 API 规范与触发步骤 3 回退的前提下，冻结可直接编码的字段级契约细节与错误/警告映射。",
        in_scope=[
            "核对全部 5 接口 DTO 与数据字典字段名/类型/可空性（重点核对 `ConversionResult` 9 字段含 `rawBodyMarkdown`/`metadataBlock`/`metrics: FunnelMetrics`、`ImageItemResult` 11 字段含 `relativePath`/`fromCache`、`ImageBatchResponse` 的 `batchId`、`HealthResponse` 的 `status`/`version`/`apiVersion`、`ErrorBody` 四键）",
            "明确序列化校验方向差异：后端 Pydantic 请求模型 `extra='forbid'` 拒绝未知请求键；前端响应 `zod` 模型按契约 2.6 节默认剥离（strip）未知响应键实现向前兼容，但对全部已知必填字段、类型与枚举做严格校验（响应解析失败提示“后端响应格式异常或与当前页面版本不一致，请刷新页面重试”）",
            "区分服务端 `ErrorBody` 与前端 `ApiError` 类型：服务端 `ErrorBody.error` 严格四键 `code`/`message`/`details`（默认 `{}` 不为 `null`）/`requestId`（必填 `string` 非空，与响应头 `X-Request-Id` 一致）；前端 `ApiError` 类属性 `requestId: string | null`（网络层无 HTTP 响应或超时取消时为 `null`）",
            "建立封闭错误码与 `QualityWarning` 完整映射表：第 3 节全部整体错误码 + 7 个补充图片单项码（`NON_IMAGE_CONTENT`/`UNSUPPORTED_IMAGE_FORMAT`/`IMAGE_TOO_LARGE`/`BATCH_BYTES_LIMIT_REACHED`/`BATCH_DEADLINE_EXCEEDED`/`SVG_UNSAFE`/`INVALID_DATA_URI`）各自的中文文案、保留上次结果规则与可用动作（图片 `PAYLOAD_TOO_LARGE` 在 service 边界翻译为单项 `IMAGE_TOO_LARGE`）；`QualityWarning` 12 个精确 code 全部逐一枚举列出并指定触发与动作：`LOGIN_WALL_SUSPECTED`（`switch-to-file`）、`TRUNCATED_SUSPECTED`（`switch-to-file`）、`PAGINATION_PARTIAL`（`switch-to-file`）、`SMART_FALLBACK`（`view-original`）、`NON_WHITELIST_IFRAMES_REMOVED`（`null`，纯提示可关闭）、`LOCK_TARGET_LOST`（`unlock`）、`INVALID_SELECTOR`（`clear-invalid-selectors`）、`EXCLUDE_ROOT_SKIPPED`（`clear-invalid-selectors`，打开高级设置定位触发跳过的规则）、`IMAGE_CANDIDATES_TRUNCATED`（`null`）、`LARGE_HTML_PERFORMANCE`（`null`）、`PLAIN_TEXT_PASTE`（`null`）、`SELECTION_EMPTY`（`null`）——每个 `QualityWarning.code` 对应唯一确定的 action 值，5B 直接写入映射表无二义",
            "明确 `WarningItem` 9 个精确 code（`REDIRECTED`/`NON_UTF8_CONVERTED`/`CHARSET_FORCED`/`META_CHARSET_MISMATCH`/`LIKELY_SPA_SHELL`/`NO_BASE_URL`/`ZIP_MAIN_HTML_FALLBACK`/`LOCAL_RELATIVE_RESOURCE_UNMAPPED`/`MHTML_RESOURCE_UNMAPPED`）与 `QualityWarning` 12 个精确 code 到统一 UI 警告视图模型（按 `code` 去重、`action` 分发）的映射",
            "在全局规范内非破坏性澄清两处上游契约张力（写入新增的 5B 细化小节，不改动第 1～5 节表格与数据字典既有行）：① `INVALID_PARAMS` 的 HTTP 状态按场景判定——0 字节空文件按 5.4 节返回 **400**（`details.reason='EMPTY_FILE'`），其余参数结构/枚举/`clientKey` 重复错误返回 **422**；实现以 `DomainError.http_status` 为准，禁止全局 `code→status` 单值字典覆盖；② `TempResourceRecord.byteSize` 上限 10MB 与 ZIP 包 50MB 并存时，包内单资源 >10MB 跳过登记进 `resources` 并计入 `LOCAL_RELATIVE_RESOURCE_UNMAPPED` 等允许警告（`details.reason` 说明超限未登记），不抛 500 不中断整包解析",
        ],
        out_scope=[
            "不得修改 `/api/v1` 前缀、camelCase 规则、`allowPrivate` 单次模型、封闭错误码集合或数据字典既有行语义（否则须暂停回步骤 3）",
            "不修改冻结 PRD 或新增转换接口",
        ],
        impact_ui="`docs/prototype/design-spec.md`（错误与警告视图映射更新）",
        impact_api="`docs/tech/api-contract.md`（原地追加第 6 节“5B 字段级契约细化与冻结记录”，版本升 `v1.2`）、`docs/tech/INDEX.md`",
        impact_data="字段级 `zod` 规则与映射规格（文档冻结，5C T-008 与 5D DTO 落代码）",
        collab="T-004 交互恢复动作 → 本任务字段级契约冻结 → " + ref("fe_types") + " 与 " + ref("be_config_dto") + " 共同按此契约生成 `zod` 与 Pydantic 模型。",
        impl=[
            "追加前用 Python diff 脚本提取修改前后第 1～5 节表格与数据字典既有 166 行的完整文本，断言 0 行语义改动（只在文末新增第 6 节与更新头部版本/生效说明文字）。",
            "映射表必须用脚本从第 3 节错误码表和数据字典自动提取 key 集合求差集验证 100% 覆盖：`WarningItem` 9/9、`QualityWarning` 12/12、`action` 5/5（含 `null`）全部有前端展示/动作分支。",
            "记录 `X-Request-Id` 暴露口径：开发态前端走 Vite `/api` 代理与同源运行无需跨域读头；若浏览器跨域直连需读 `X-Request-Id`，在 5B 第 6 节注明可在后端 CORS 非破坏性配置 `expose_headers=['X-Request-Id']` 并在 T-029 同步契约文字，不影响请求字段。",
        ],
        api_ref="[api-contract.md](../../../tech/api-contract.md) 全文（第 1～5 节与数据字典）",
        arch_ref="[tech-arch.md](../../../tech/tech-arch.md) 15.1 节错误约定（`DomainError(code, http_status, message, details)` 自带状态码）、8.1/8.3 节模型与白名单",
        steps=[
            "用脚本提取数据字典 166 行字段清单、第 3 节错误码与图片单项码清单、`WarningItem`/`QualityWarning` 枚举值。",
            "编写第 6 节内容：请求 strict/响应 strip 规则、`ErrorBody` 与 `ApiError` 分离定义、完整错误码/警告码映射表、上述两处张力的统一执行口径（明确写出 400 空文件与 422 参数错误分支、禁止全局 code→status 覆盖、>10MB 单资源跳过登记规则）。",
            "原地追加至 `docs/tech/api-contract.md` 并同步 `INDEX.md`（标记随 5B 验收冻结），运行前后文本 diff 脚本证明第 1～5 节与数据字典既有行零改动。",
            "运行集合覆盖检查脚本确认错误码/警告码/动作枚举映射覆盖率 100%，输出报告归档。",
        ],
        input_p=ref("state_matrix") + " 交互与错误恢复定稿；现行 `api-contract.md` v1.1",
        output_p=["`docs/tech/api-contract.md`（v1.2，新增第 6 节）", "`docs/tech/INDEX.md`", "`docs/prototype/design-spec.md`"],
        target_stage="5C 类型/API/状态任务与 5D DTO/服务任务、步骤 6 契约回归",
        verifs=[
            ("5B 细化不触碰步骤 3 回退红线且数据字典 8 列规范保持", "必验（L1 技术）", "运行修改前后第 1～5 节与数据字典文本 diff 脚本及数据字典 8 列检查", "既有表格与 166 行数据字典 0 改动；新增内容仅在第 6 节与头部版本说明", "Agent（Python diff 脚本）"),
            ("错误码、`WarningItem` 9 code、`QualityWarning` 12 code 与 `action` 5 值映射 100% 覆盖", "必验（L1 技术）", "运行集合差集脚本比对契约提取集合与第 6 节映射表 key 集合", "各类集合差集均为空（0 遗漏、0 契约外自创 code），含 `gb2312` 别名与空文件 400 状态说明", "Agent（Python 集合脚本）"),
            ("请求/响应校验方向与 `requestId` 类型在契约中表述唯一无歧义", "必验（L1 技术）", "人工与脚本检索第 6 节确认响应 strip、后端请求 forbid、`ErrorBody.requestId` 必填 string 与 `ApiError.requestId` 可空场景区分清晰", "4 项规则均明确成文且互相不矛盾", "Agent（脚本断言）"),
        ],
        gate="文档 diff 脚本与集合覆盖脚本 exit 0；数据字典 8 列规范与相对链接检查通过。",
        criteria=[
            "`api-contract.md` v1.2 包含完整第 6 节细化规则且通过全部字段/枚举映射覆盖脚本核对。",
            "第 1～5 节与数据字典既有行零改动，未触发步骤 3 回退条件。",
        ],
        evid_dir="docs/test/evidence/M1/M1-5B-r1/",
        deps_keys=["state_matrix"],
        order="5B 串行第 2 个任务，在 " + ref("state_matrix") + " 之后、" + ref("contract_frontend") + " 之前执行。",
        block_next="前置 5A 验收及 T-004 未完成前不启动 / 启动第一步：提取数据字典与错误码基线集合并生成核对快照。",
        modules=["会话状态与请求", "后端契约与接口装配"],
    )

    out["contract_frontend"] = make_task(
        key="contract_frontend", stage="5B", slice_label="前端边界冻结",
        name="前端模型归属、`PrefsSchema` 白黑名单、沙箱与点选接口冻结及 5B 汇总",
        scope="冻结前端模型字段归属、`localStorage` 白黑名单精确键、`resolvePreviewSandbox`/`buildPreviewSrcdoc` 与点选/编辑器接口并汇总 5B 验收材料",
        impact_short="`docs/prototype/design-spec.md`、`docs/tech/api-contract.md`（只读交叉核对）",
        goal="消除前端模块边界与持久化字段歧义，使 5C 纯 TS 与 UI 拆细任务按统一契约独立实现。",
        in_scope=[
            "核对并列出 `SessionState` 顶层字段与 `ConversionResult` 9 字段边界：`manualBackup: string | null` 归属 **`SessionState` 顶层**（不在 `result` 内），`ConversionResult` 严格为 `rawBodyMarkdown`/`metadataBlock`/`metadataLength`/`markdown`/`isDirty`/`metrics`/`removedRegions`/`sourceMeta`/`warnings`；漏斗结构为 `metrics.original/source/markdown`（`StructureCounts` 五键 `images`/`tables`/`codeBlocks`/`headings`/`textChars`）加 `pipelineMs`/`turndownMs`/`totalMs`",
            "冻结 `ImageSourceRef` 为 `{ type: 'url' | 'data' | 'resource', key: string }`（键名 `key`），`type='data'` 时 `key` 为前端旁表 `Map<string, string>`（`dataUriStore`）索引键避免大 Base64 反复复制；冻结 `ImageAsset` 12 字段与 `RemovedRegion` 4 字段（`uid` 为数字字符串，`category` 严格 9 枚举 `manual`/`manual-css`/`outside-lock`/`scope`/`hidden`/`float`/`feature`/`link-density`/`structure`，`reasonLabel`、`excludeSelector` 非排除为 `null`）",
            "冻结 `PrefsSchema` 精确白名单（对齐 `tech-arch.md` 8.3）：转换偏好含 `contentMode`/`metadataStyle`/`preset`/8 个 Turndown 参数/GFM 三开关/正确性与去噪开关（含 **`denoiseHiddenFloat`/`denoiseFeatureDensity`**）共 24 项 + 界面偏好 **`splitRatio`（0.2～0.8 默认 0.5）/`leftView`/`rightView`/`onlyInScope`**；冻结黑名单：`allowPrivate`、`imageMode`、`includeSelector`、`includeTargetUid`、`pickedExcludeStack`、`customCssSelectors` 及任何 HTML/Markdown/URL 正文；冻结 `loadPrefs` 失败删键回默认并一次性轻提示、`savePrefs` 异常静默降级行为",
            "复核 `resolvePreviewSandbox` 沙箱真值表（点选或完整原网页且标记开启用 `sandbox='allow-same-origin'`，其余 `sandbox=''`；`key` 前缀区分销毁重建）、`buildPreviewSrcdoc` 顺序（含全部 `<a>` 去 `href` 存 `data-preview-href`）与 CodeMirror `CodeEditor` 懒加载 props 接口",
            "整理 5B 全部交付物索引与一致性核对报告，提交 5B 阶段验收",
        ],
        out_scope=[
            "不写 `web/src/` 代码、不改变 T-005 已追加的契约规则",
            "不将 `splitRatio`/`leftView`/`rightView` 以外的临时交互态（如抽屉打开中、hover 元素引用）放入持久白名单",
        ],
        impact_ui="`docs/prototype/design-spec.md`（前端模型与接口冻结章节）",
        impact_api="无改动（只读核对 `api-contract.md` v1.2 字段名一致）",
        impact_data="前端模型/白名单规格（文档级冻结）",
        collab="本任务冻结的模型与白名单规格直接约束 " + ref("fe_types") + "（`models.ts`/`PrefsSchema`）与 " + ref("reducer_prefs") + "（`SessionState`/`prefs.ts`）。",
        impl=[
            "脚本对照 `api-contract.md` 数据字典验证 `design-spec.md` 中列出的 `ConversionResult`（9）、`ImageAsset`（12）、`RemovedRegion`（4）、`FunnelMetrics`（6）字段集合完全相等（差集为 0）。",
            "脚本对照 `tech-arch.md` 8.3 节白名单文字列表验证 `PrefsSchema` 白名单键集合完整，且与黑名单无交集。",
            "沙箱与预览 `uid` 统一写为 Step 0 分配的纯数字字符串（例如数字 1 到 N 的字符串形式，不带字母前缀）。",
        ],
        api_ref="[api-contract.md](../../../tech/api-contract.md) 数据字典（`ConversionResult`/`ImageAsset`/`RemovedRegion`/`FunnelMetrics`）",
        arch_ref="[tech-arch.md](../../../tech/tech-arch.md) 7.1～7.3 节、8.1 节 mermaid `SessionState`、8.3 节 `localStorage` 白名单与读写防护",
        steps=[
            "用脚本从数据字典抽取上述 4 个实体的精确字段列表并写入 `design-spec.md` 模型对照表。",
            "编写 `PrefsSchema` 白名单/黑名单精确键表（标注每个键类型与默认值）与 `loadPrefs`/`savePrefs` 异常处理流程图（文字步骤）。",
            "整理沙箱真值表与点选/编辑器接口签名，用脚本核对字段集合与数据字典零差集。",
            "汇总 5B 验收材料与证据索引至 `docs/test/evidence/M1/M1-5B-r1/` 并提交 5B 阶段验收。",
        ],
        input_p=ref("contract_fields") + " 冻结的 `api-contract.md` v1.2；`tech-arch.md` 8.1/8.3 节",
        output_p=["`docs/prototype/design-spec.md`（前端模型/白名单/接口冻结版）"],
        target_stage="步骤 5C 全部前端实现任务（5B 阶段验收通过后启动）",
        verifs=[
            ("前端核心模型字段集合与数据字典完全一致", "必验（L1 技术）", "脚本解析 `design-spec.md` 模型表字段名与数据字典对应实体字段集合求对称差", "`ConversionResult` 9、`ImageAsset` 12、`RemovedRegion` 4、`FunnelMetrics` 6、`ImageItemResult` 11 的对称差全部为空", "Agent（Python 脚本）"),
            ("`PrefsSchema` 白黑名单与 `tech-arch.md` 8.3 一致且互斥", "必验（L1 技术）", "脚本比对白名单键集合与 8.3 节允许键集合，检查黑名单 6 类键均不在白名单", "白名单包含 `preset`/`denoiseHiddenFloat`/`denoiseFeatureDensity`/`splitRatio`/`leftView`/`rightView`/`onlyInScope`；黑名单键 0 个混入", "Agent（Python 脚本）"),
        ],
        gate="字段集合比对脚本与链接/表格检查 exit 0。",
        criteria=[
            "`design-spec.md` 完整冻结模型归属（`manualBackup` 顶层）、`ImageSourceRef.key`、白黑名单与沙箱真值表，脚本核对零差集。",
            "5B 阶段交付物齐备可提交用户验收（未通过前不启动任何 5C 编码）。",
        ],
        evid_dir="docs/test/evidence/M1/M1-5B-r1/",
        deps_keys=["contract_fields"],
        order="5B 串行收口任务（第 3 个），完成后提交 5B 整阶段用户验收；5B 通过后进入 URL 切片最小闭环开发窗口。",
        block_next="前置 T-005 未完成前不启动 / 启动第一步：运行数据字典字段抽取脚本生成模型对照表。",
        modules=["会话状态与请求", "点选与三色标记交互", "核心渲染与消毒"],
    )

    # 7-8: 前端工程与类型常量
    out["fe_init"] = adapt_old("T-007", "fe_init", "5C", [], {
        "deps_keys": [],
        "deps_extra": "步骤 5B 整阶段已验收通过且共享契约已冻结（用户明确授权进入 URL 切片开发窗口）；权威依据 `dev-info.md` 2.2 与 `ADR-001`。",
        "order": "URL 切片开发窗口第 1 个任务（5B 验收通过后单 Agent 串行启动）。本阶段处于 URL 切片先行开发期，5C 与 5D 在 progress 中均保持 `进行中 + 未提交`，不做整阶段验收。",
        "block_next": "前置步骤 5B 验收通过与 5C 启动授权未满足前不启动 / 启动第一步：解析核对精确依赖集合清单并写 `package.json` 与 `pnpm-workspace.yaml`。",
    })
    # adapt_old 默认 deps_keys 已覆盖，额外依赖说明写入 order 里避免依赖渲染器特殊键
    out["fe_init"]["order"] = "前置：步骤 5B 已整体验收通过（契约 v1.2 冻结）。本任务为 URL 切片开发窗口第 1 个任务；开发窗口期间 5C 与 5D 在 progress 中均保持 `进行中 + 未提交`，分别待各自全部任务完成后才整阶段验收。"

    out["fe_types"] = make_task(
        key="fe_types", stage="5C", slice_label="类型与常量",
        name="领域类型、请求/响应 zod 模型、集中常量与内置示例（对齐数据字典）",
        scope="实现 `types/models.ts`、`types/api.ts`、`core/constants.ts`（含完整 28 项设置默认值与超时/白名单常量）与 4 个内置示例",
        impact_short="`web/src/types/models.ts`、`web/src/types/api.ts`、`web/src/core/constants.ts`、`web/src/core/samples/`",
        goal="提供与 `api-contract.md` v1.2 数据字典字段 100% 一致的类型叶子层与常量源，杜绝后续模块字段名漂移。",
        in_scope=[
            "`types/models.ts`：`SourceDocument`（含 `documentId`/`inputUrl`/`fileName`/`resourceSetId` 等数据字典 11 字段）、`ConversionSettings`（数据字典全部 **28 字段**含 `preset`/`denoiseHiddenFloat`/`denoiseFeatureDensity`）、`ConversionResult`（严格 **9 字段**：`rawBodyMarkdown`/`metadataBlock`/`metadataLength`/`markdown`/`isDirty`/`metrics`/`removedRegions`/`sourceMeta`/`warnings`）、`FunnelMetrics`（`original`/`source`/`markdown` 三个 `StructureCounts` + `pipelineMs`/`turndownMs`/`totalMs`）、`StructureCounts`（`images`/`tables`/`codeBlocks`/`headings`/`textChars`）、`RemovedRegion`（4 字段）、`SourceMeta`（5 字段）、`ImageSourceRef`（`{ type: 'url'|'data'|'resource', key: string }`）、`ImageAsset`（**严格 12 字段**：`imageId`/`sourceRef`/`originalUrl`/`localPath`/`mimeType`/`ext`/`byteSize`/`resourceId`/`previewUrl`/`status`/`errorCode`/`errorMessage`）、`QualityWarning`（12 code × 5 action）、`ExportArtifact`（**9 字段**含 `imageSummary` 5 键 `localReady`/`embedded`/`keptOnline`/`removed`/`inlinedBytes`）、`PrefsSchema` 与 `UiPrefs` 类型",
            "`types/api.ts`：按接口与数据字典编写 5 接口 Request/Response `zod` schema（`HealthResponse` 含 `apiVersion`；`FetchResponse.title` 为 `string | null`；`ImageItemResult` **11 字段**含 **`relativePath`/`fromCache`** 与 `error` 子对象；`ImageBatchResponse` 含 **`batchId`**；`WarningItem` `code` 为 9 枚举联合类型）——**请求 schema 用 `.strict()` 拒绝未知请求键；响应 schema 默认剥离（strip）未知键但严格校验全部已知必填字段/类型/枚举**（对齐契约 2.6 向前兼容规则）；定义 `ErrorBodySchema`（`error` 严格四键，`details` 默认 `{}` 不为 null，`requestId` 必填非空 `string`）",
            "`PrefsSchema` 精确白名单（`z.object(...).strict()`）：24 个转换偏好键（`contentMode`/`metadataStyle`/`preset`/`headingStyle`/`bulletListMarker`/`codeBlockStyle`/`emDelimiter`/`strongDelimiter`/`linkStyle`/`linkReferenceStyle`/`hr`/`tables`/`strikethrough`/`taskListItems`/`keepImages`/`removeEmptyLinks`/`keepMathLatex`/`smartCodeBlock`/`tableSafety`/`stripZeroWidth`/`keepAllTabs`/`keepMediaPlaceholders`/`denoiseHiddenFloat`/`denoiseFeatureDensity`）+ 4 个界面偏好键（`splitRatio`（0.2～0.8 默认 0.5）/`leftView`/`rightView`/`onlyInScope`），绝不包含黑名单键",
            "`core/constants.ts`：`CONTENT_MODES`、`NOISE_CLASS_TOKENS`、`MEDIA_HOST_ALLOWLIST`、`PIPELINE_LIMITS`、`IMAGE_LIMITS`（前端子批大小 **10**、上限 200、跨子批累计 100MB）、`API_CLIENT_TIMEOUTS`（按接口毫秒数：health **2000**、fetch **18000**、files **35000**、images **150000**、resource **15000**）、`HEALTH_POLL_INTERVAL_MS = 5000`、`PREF_STORAGE_KEY = 'web2md:prefs:v1'` 与 `createDefaultSettings()`（28 字段默认值精确：含 `preset: 'default-gfm'`、`emDelimiter: '_'`、`linkReferenceStyle: 'full'`、`denoiseHiddenFloat: true`、`denoiseFeatureDensity: true`、`bulletListMarker: '-'`、`keepAllTabs: false`）及 `createDefaultUiPrefs()`（`splitRatio: 0.5`、`leftView: 'preview'`、`rightView: 'markdown'`、`onlyInScope: true`）",
            "`core/samples/` 4 个内置示例（普通代码表格文章、任务列表引用、多广告/浮窗/侧栏+懒加载图、公式+多系统 Tab 行号+折叠 FAQ+白名单媒体）并额外提供 1 个贴近真实复杂网页的测试 fixture（多栏嵌套、内联 `<style>` 类隐藏、相对链接与懒加载图）供流水线/URL 链路测试复用",
        ],
        out_scope=[
            "不实现任何流水线/Turndown/网络逻辑；`types` 与 `constants` 不得 import React 或业务模块",
            "不在 `PrefsSchema` 中包含 `allowPrivate`/`imageMode`/`includeSelector`/`includeTargetUid`/`pickedExcludeStack`/`customCssSelectors`/`html`/`markdown`",
        ],
        impact_ui="无",
        impact_api="`types/api.ts` 与后端 `/api/v1` JSON 键名（camelCase）及 v1.2 第 6 节规则一致",
        impact_data="`types/models.ts`（TS 类型与 zod）、`core/constants.ts`",
        collab="本任务为纯叶子模块 → 被流水线、Turndown、render、metadata/images、engine、api、state 与 UI 全量依赖。",
        impl=[
            "先用 Python 脚本从 `api-contract.md` 数据字典导出 `ConversionSettings`/`ConversionResult`/`ImageAsset`/`ImageItemResult`/`RemovedRegion`/`ExportArtifact`/`FunnelMetrics` 的精确字段名 JSON 基线，开发测试脚本直接读取该基线比对 TS 类型/schema 键集合，保证机械一致。",
            "`RemovedRegion.category` 类型定义为 9 个字面量联合：`manual`/`manual-css`/`outside-lock`/`scope`/`hidden`/`float`/`feature`/`link-density`/`structure`；`uid` 类型为 `string`（约定纯数字字符串）。",
            "`ImageAsset` 初始默认值按数据字典 `必填/默认值` 列：非 ready 时 `localPath`/`mimeType`/`ext`/`resourceId`/`previewUrl`/`errorCode`/`errorMessage` 为 `null`、`byteSize` 为 `0`、`status` 默认 `'pending'`。",
        ],
        api_ref="[api-contract.md](../../../tech/api-contract.md) v1.2 数据字典、第 2.6/4/5 节与第 6 节（5B 细化规则）",
        arch_ref="[tech-arch.md](../../../tech/tech-arch.md) 2.3 节 `types`/`constants` 签名、5.2 节默认参数、8.3 节白名单",
        steps=[
            "运行数据字典字段抽取脚本保存字段基线 JSON 到测试 fixture（用于自动比对）。",
            "实现 `types/api.ts`（请求 `.strict()`、响应默认 strip、错误体 schema）与 `types/models.ts`（全部实体类型与 `PrefsSchema` 精确白名单）。",
            "实现 `core/constants.ts` 常量与 `createDefaultSettings()`/`createDefaultUiPrefs()`，编写 `core/samples/` 示例与复杂测试 fixture。",
            "编写 Vitest 单测核对字段键集合与基线 JSON 完全相等、默认值精确、请求 strict 拒未知键而响应 strip 剥离未知键、`PrefsSchema` 拒绝黑名单键与超范围 `splitRatio`，跑通 `tsc`/`eslint`/`vitest`。",
        ],
        input_p=ref("fe_init") + " 工程环境；`api-contract.md` v1.2 与 5B 冻结 `design-spec.md`",
        output_p=["`web/src/types/models.ts`", "`web/src/types/api.ts`", "`web/src/core/constants.ts`", "`web/src/core/samples/index.ts`", "`web/src/types/models.test.ts`", "`web/src/core/constants.test.ts`"],
        target_stage="全部前端核心与状态/API 模块",
        verifs=[
            ("模型字段集合与数据字典机械比对零差集（重点 5 实体）", "必验（L1 技术）", "Vitest/脚本提取各 zod schema 的 shape 键集合（或模型序列化键）与数据字典基线 JSON 比对", "`ConversionResult`(9)、`ImageAsset`(12)、`ImageItemResult`(11)、`RemovedRegion`(4)、`ExportArtifact`(9)、`ConversionSettings`(28) 对称差均为 0；`ImageItemResult` 含 `relativePath`/`fromCache`、结果含 `rawBodyMarkdown`", "Agent（Vitest + Python 基线脚本）"),
            ("请求 strict 与响应 strip 行为符合契约 2.6，错误体 schema 非空约束生效", "必验（L1 技术）", "传入多余键请求对象与多余键合法响应对象、含 `requestId: null` 或 `details: null` 的错误体分别测试 `safeParse`", "请求 schema 拒绝多余键；响应 schema 通过并剥离多余未知键；`ErrorBodySchema` 拒绝 `null` requestId/details", "Agent（Vitest）"),
            ("默认值、`PrefsSchema` 白黑名单与客户端超时常量正确", "必验（L1 技术）", "断言 `createDefaultSettings()` 28 键默认值与 `PrefsSchema` 对黑名单键/非法 `splitRatio` 拒绝行为及超时数值", "两个去噪开关默认 `true`、`preset` 默认 `'default-gfm'`；黑名单键（含 `allowPrivate`/`imageMode`）全被拒；超时分别为 2000/18000/35000/150000/15000ms", "Agent（Vitest）"),
        ],
        gate="`tsc --noEmit`、`eslint .`、`vitest run` 全部 exit 0。",
        criteria=[
            "全部共享实体与 API schema 的字段集合经数据字典机械比对零差集，且实现请求 strict/响应 strip 分离。",
            "`PrefsSchema` 白黑名单、`createDefaultSettings` 28 字段与超时/常量全部集中且通过测试。",
        ],
        evid_dir="docs/test/evidence/M1/M1-5C-r1/",
        deps_keys=["fe_init"],
        order="URL 切片开发窗口第 2 个任务，在 " + ref("fe_init") + " 后立即执行，是所有前端模块的叶子类型源。",
        block_next="前置 T-007 未完成前不启动 / 启动第一步：生成数据字典字段基线 JSON 并编写 `types/api.ts`。",
        modules=["类型、常量与共享契约"],
    )

    # 9-12: 流水线四段（内聚拆分，覆盖全部 Step 0-8，不制造 10KB+ 巨卡）
    out["pipe_p1_clean"] = make_task(
        key="pipe_p1_clean", stage="5C", slice_label="流水线Step0-2",
        name="流水线准备段：离屏宿主、`StyleProbe` 与 Step 0–2（基准/uid/抢救/清洗）",
        scope="实现 `domHost`、`styleProbe` 与流水线 Step 0（数字字符串 uid）、Step 1（公式/媒体/tabMeta 抢救）与 Step 2（checkbox/样式保留清洗）",
        impact_short="`web/src/core/domHost.ts`、`styleProbe.ts`、`core/pipeline/step0Base.ts`、`step1Extract.ts`、`step2Sanitize.ts`、`securityHtml.ts`、`types.ts`",
        goal="交付可挂载离屏禁脚本渲染树并完成 Step 0～2 的单一内聚准备模块，产出干净的 `workDoc` 与抢救元数据上下文。",
        in_scope=[
            "`core/domHost.ts`：`PipelineDomHost` 接口与 `createBrowserIframeDomHost(container)`——固定 `1280×800` 离屏 iframe（`sandbox='allow-same-origin'` 仅此令牌，严禁 `allow-scripts`），外层容器只用负坐标移出屏幕（`position:fixed; left:-10000px; top:0; pointer-events:none`，**严禁 `display:none`/`visibility:hidden`/`opacity:0`**），`srcdoc` 单次挂载原地修改、`dispose` 完整移除清理",
            "`core/styleProbe.ts`：`ElementStyleSnapshot`（`display`/`visibility`/`contentVisibility`/`opacity`/`position`/`top`/`bottom`/`left`/`right`/`width`/`height`）、`StyleProbe` 接口、`createBrowserStyleProbe(win)`（批量先读后写采集快照）与 `createSnapshotMapStyleProbe(map)`（测试注入用）",
            "Step 0（`step0Base.ts` + `securityHtml.ts`）：解析 `sourceDoc`；`baseUrl` 优先级 `input.baseUrl`（接口 `finalUrl`/来源基准）> 原 HTML 合法 http(s) `<base href>` > 来源 URL，全空保持 `''` 不伪造；合法 `baseUrl` 时在 `head` 最前插 `<base href>`；挂载前在 srcdoc 副本剥离 `<script>`/`on*`/`srcdoc` 属性与原 `meta[http-equiv]` 并在 `<head>` 首位 DOM 插入 CSP meta（`script-src 'none'; object-src 'none'`），**为全部元素分配纯数字字符串 `data-w2m-uid`（`'1'..'N'`，非 `'u-1'`）**，深克隆 `workDoc` 挂载到 `domHost`（两树共享 `uid`，`sourceDoc` 保留供对照）",
            "Step 1（`step1Extract.ts`）：① 公式提取（`keepMathLatex` 开时 KaTeX annotation/MathML、MathJax `alttext`/annotation/`script[type='math/tex']` 原位替换为带 `data-w2m-math`（行内 `'inline'`/块级 `'block'`）与 `data-tex` 的可读回退占位节点；关闭时仍删 `.katex-html` 防叠字）；② 媒体占位（`keepMediaPlaceholders` 开时 `<video>`/`<audio>`/白名单域 `<iframe>` 原位替换为 `<blockquote>` 链接块，hostname 后缀安全匹配 `MEDIA_HOST_ALLOWLIST`；非白名单 iframe 移除计数供警告）；③ `tabMeta` 快照（删按钮前遍历 `[role='tablist']`/`[role='tab']`，按面板元素 `uid` 存 `{ groupKey, label, selected, order }`，`groupKey` 用 `tablist` 的 `uid`）",
            "Step 2（`step2Sanitize.ts`）：在已挂载 `workDoc` 原地删除 `script`/`noscript`/`template`/`meta`、未占位 `iframe`/`object`/`embed`、装饰小 `svg`、HTML 注释、`on*` 与 `srcdoc` 属性、非 checkbox `<input>` 与非 Tab 按钮/表单控件；**严格豁免 `<input type='checkbox'>`（保留 `type`/`checked`/`disabled`）**；已建 `tabMeta` 的 `tablist` 容器整体移除；**保留 `<base>`、`<style>`、`<link rel='stylesheet'>` 到 Step 7**",
            "`core/pipeline/types.ts`：`PipelineInput`/`PipelineDeps`（含 `domHost`/`styleProbe`/`onProgress`/`signal`）/`PipelineContext`/`PipelineOutput` 共享类型（本任务定义类型骨架，T-012 补齐 `runPipeline`）",
        ],
        out_scope=[
            "不实现 Step 3～8 规则（归后续流水线段任务）",
            "**Step 1/2 删除 script/meta/iframe 等基础清理只记录 `nonWhitelistIframeCount`/统计数到上下文供警告，绝不写入 `removedRegions` 可视标记列表**（`removedRegions` 只收契约 9 类有视觉归因的区域）",
            "不在流水线业务代码中直接调用 `getComputedStyle`/`getBoundingClientRect`（统一经 `deps.styleProbe`）",
        ],
        impact_ui="无（`domHost` 仅挂载负坐标离屏容器）",
        impact_api="无",
        impact_data="内存 `sourceDoc`/已挂载 `workDoc`、`tabMeta: Map<string, TabMetaEntry>`、非白名单 iframe 统计与 `data-w2m-math` 占位",
        collab="本任务输出准备完成的 `workDoc`（含 `<base>`/`<style>`、纯数字 `uid`、`tabMeta` 与非白名单 iframe 统计）→ 直接交给流水线范围段 " + ref("pipe_p2_scope") + "。",
        impl=[
            "`uid` 用单调递增整数计数 `String(i)`（从 `'1'` 开始），满足数据字典 `非空数字字符串` 与 `tech-arch.md` L652；`RemovedRegion.uid` 引用同一值。",
            "`tabMeta` 的 `label` 取 `tab` 按钮 `textContent` 去空白；`selected` 为 `aria-selected==='true'` 快照；无显式 `selected` 的组记录 `order` 供 Step 5① 选第一个非隐藏面板。",
            "媒体链接占位 href 用 `getAttribute('src')` 相对 `baseUrl` 经 `new URL` 解析（`baseUrl` 为空时只保留原绝对 http(s) 地址，不把相对地址解析成 localhost）。",
        ],
        api_ref="[api-contract.md](../../../tech/api-contract.md) 数据字典（`RemovedRegion.uid` 数字字符串规则、`QualityWarning` 媒体提示枚举）",
        arch_ref="[tech-arch.md](../../../tech/tech-arch.md) 2.3 节 `domHost`/`styleProbe` 签名、4.1～4.3 节 Step 0–2 规范、7.1 节 CSP meta 规范",
        steps=[
            "实现 `core/styleProbe.ts` 与快照注入实现及单测，实现 `securityHtml.ts`（CSP meta 构造与挂载前安全剥离纯函数）。",
            "实现 `core/domHost.ts`（负坐标定位、`srcdoc` 单次挂载 `load` 等待与超时/signal 取消、`dispose` 清理）并写 Chrome 实测脚本。",
            "实现 `step0Base.ts`（`baseUrl` 优先级、`<base>` 首位、数字字符串 `uid` 分配与深克隆挂载）及单测。",
            "实现 `step1Extract.ts`（公式三源提取/去叠字、白名单媒体占位与非白名单 iframe 计数、`tabMeta` 按面板 `uid` 快照）与 `step2Sanitize.ts`（标签/属性清理、checkbox 豁免、样式表保留）。",
            "编写 Vitest（jsdom + `createSnapshotMapStyleProbe`）覆盖全部规则并在真实 Chrome 隔离上下文验证离屏视口与样式计算，跑通 `tsc`/`eslint`/`vitest`。",
        ],
        input_p=ref("fe_types") + " 类型与常量",
        output_p=["`web/src/core/domHost.ts`", "`web/src/core/styleProbe.ts`", "`web/src/core/pipeline/securityHtml.ts`", "`web/src/core/pipeline/types.ts`", "`web/src/core/pipeline/step0Base.ts`", "`web/src/core/pipeline/step1Extract.ts`", "`web/src/core/pipeline/step2Sanitize.ts`"],
        target_stage="流水线范围段 " + ref("pipe_p2_scope"),
        verifs=[
            ("离屏宿主 1280×800 禁脚本且计算样式可读，`StyleProbe` 支持快照注入", "必验（L1 技术）", "真实 Chrome 隔离上下文挂载含 `<style>.a{display:none}</style>` 与 `<script>window.__pwn=1</script>` 的文档读取样式后 `dispose`；`rg` 扫描 `core/pipeline/` 直接样式 API", "`sandbox` 严格 `'allow-same-origin'` 无 `allow-scripts`；`.a` 计算 `display='none'`；`__pwn` 未定义（脚本被拦）；`dispose` 后 iframe 清零；`core/pipeline/` 内直接 `getComputedStyle`/`getBoundingClientRect` 调用为 0 处", "Agent（Chrome DevTools MCP + 脚本扫描）"),
            ("Step 0 `baseUrl` 优先级与纯数字字符串 `uid` 跨树一致", "必验（L1 技术）", "用显式 baseUrl、仅 HTML `<base>`、非法 `javascript:` base、全空四种输入运行 Step 0，比较两树 `data-w2m-uid` 值集合与格式", "优先级正确、`<base>` 居 `head` 首位；两树 `uid` 集合相同且每个值匹配 `/^\\d+$/`（纯数字字符串无 `u-` 前缀）无重复；全空不伪造 URL", "Agent（Vitest）"),
            ("公式/媒体/`tabMeta` 抢救与 Step 2 checkbox/样式豁免且不乱记 `removedRegions`", "必验（L1 技术）", "输入 KaTeX/MathJax、B 站 iframe + 2 个广告 iframe、`aria-selected` 在第 2 个 Tab 的 tablist + checkbox 与 text input + `<style>` 执行 Step 1–2", "公式占位无 `.katex-html` 叠字且 `data-tex` 正确；白名单媒体生成合法绝对 URL 块、广告 iframe 计数为 2 被删；`tabMeta` 中第 2 面板 `uid` 对应项 `selected===true` 且按钮已删；checkbox 保留 text 框删；`<style>` 保留；无 script 类别混入标记映射", "Agent（Vitest）"),
        ],
        gate="`tsc --noEmit`、`eslint .`（含 `core` 禁 React/jsdom 规则）、`vitest run` 全过；真实 Chrome 离屏冒烟脚本通过。",
        criteria=[
            "离屏宿主与 `StyleProbe` 符合签名与红线（无隐藏 CSS、只单次挂载 srcdoc、脚本零执行）。",
            "`uid` 为纯数字字符串，`tabMeta` 在删按钮前快照，checkbox 与 `<style>` 完整保留，Step 1/2 清理不污染 `removedRegions`。",
        ],
        evid_dir="docs/test/evidence/M1/M1-5C-r1/",
        deps_keys=["fe_types"],
        order="URL 切片开发窗口第 3 个任务（流水线第 1 段），" + ref("fe_types") + " 完成后执行。",
        block_next="前置 T-008 未完成前不启动 / 启动第一步：实现 `styleProbe.ts` 与 `securityHtml.ts` 单测。",
        modules=["核心转换流水线"],
        clues=["2026-12-24 待验证线索：离屏 iframe 外链 `<link rel='stylesheet'>` 是否均早于 iframe `load` 完成加载；验证方式：Chrome 本地延迟 CSS 服务实测 `load` 时样式是否就绪，未就绪时补充带短超时上限（≤300ms）的样式表加载等待（在输出段总装时统一处理）。"],
    )

    out["pipe_p2_scope"] = make_task(
        key="pipe_p2_scope", stage="5C", slice_label="流水线Step3-4",
        name="流水线范围段：Step 3 代码/折叠恢复与 Step 4 范围决策（B1/B2/锁定 `workDoc`）",
        scope="实现 Step 3（代码规范化/`<details>`/折叠长文签名预检恢复）与 Step 4（锁定按 `uid` 取 `workDoc`、B1 空基准防污染、B2 主标题唯一与三档范围）",
        impact_short="`web/src/core/pipeline/step3CodeFold.ts`、`step4Scope.ts`",
        goal="交付确定唯一转换范围根 `scopeRoot` 的内聚模块，保证恢复不漏不重、锁定保留清洗成果、正文提取防 localhost 污染且主标题唯一。",
        in_scope=[
            "Step 3① 代码规范化（`smartCodeBlock` 开）：仅在代码特征容器（`pre` 或含 `language-*`/`lang-*`/`highlight`/`codehilite`/`data-lang` 容器）内清理行号（`.gutter`/`.lineno`/`td.gutter`）与复制按钮（普通两列数据表格绝不动），清除隐藏 `<textarea>` 与紧邻同文本隐藏 `<pre>` 复制源；行容器按单换行合并保留前导缩进（去末尾多余空行），语言标识经 `^[a-z0-9+#._-]{1,30}$` 小写校验写入 `<code data-code-lang='...'>`",
            "Step 3② `<details>` 展开（所有模式）：去折叠隐藏态并展开为普通容器，`<summary>` 转为加粗引导段（`<p><strong>`）",
            "Step 3③ 折叠长正文恢复：基于 `deps.styleProbe.captureBatch` 快照找 `display:none` 且含 ≥2 个每个 `<p>` ≥80 字长段落、非弹窗（非 `[role=dialog]`/`[aria-modal=true]`）的隐藏子树；恢复前做**可见规范化段落文本签名预检**（内容已存在于可见块则跳过恢复留给后续隐藏删除），恢复时去 `hidden`、内联覆盖 `display:block`、仅在**恢复根自身**打 `data-w2m-restored` 并记 `restoredRootUids`",
            "Step 4① 点选锁定优先：`includeSelector` 非空时按 `includeTargetUid`（或先在 `sourceDoc` 用选择器解析出数字 `uid`）在**已完成 Step 1～3 的已挂载 `workDoc`** 中定位锁定子树为 `scopeRoot`，保留 Step 1～3 公式/媒体/代码/折叠成果，跳过 Readability 与外围范围裁剪；失效（`uid` 与选择器均匹配不到或节点已脱离文档）自动落入三档模式并产 `QualityWarning`（`code:'LOCK_TARGET_LOST'`, `action:'unlock'`）",
            "Step 4② 三档模式与 B1/B2：`smart` 深克隆交 `@mozilla/readability`（`charThreshold` 按架构配置）前执行 `prepareDocForReadability`（**B1：当 `baseUrl` 为空时移除不可解析为绝对 http(s)/mailto 的 `<a href>` 属性保留文字，非绝对相对 `<img src>` 存 `data-w2m-raw-src` 后移除 `src`**）；有效正文判定含图片维度（去空白 ≥80 字 **或** 含代码块/表格 **或** 含 ≥3 张非 ≤2px 内容图），不满足或异常回退 `denoised-full` 并产 `SMART_FALLBACK`（`action:'view-original'`）；提取结果插回已挂载 `workDoc` 文档树内执行 `restoreMainHeading`（**B2：进 Readability 前记录原首个 `<h1>` 文本 `sourceH1Text`，提取后优先找文本等于 `sourceH1Text`（次选 `article.title`）的已有标题原地改名为 `<h1>`，完全匹配不到且结果无 `<h1>` 才补一个**，保证不重复插标题）；导出 `restoreRawImgSrc(doc)` 供进入 Step 5 快照采集前调用（用 `getAttribute` 恢复原 `src` 并删 `data-w2m-raw-src`）；`denoised-full` 取 `<main>`（有内容）否则 `body`；`raw-full` 取 `body`",
            "记录 Step 4 范围裁减的最外层移除区域归因（统一用契约类别 **`scope`**，`uid` 取源元素数字 `uid`，供 Step 8 汇总）与 `effectiveContentMode`（实际生效模式）",
        ],
        out_scope=[
            "禁止从原始 `sourceDoc` 重新克隆锁定子树覆盖 `workDoc`（必须从清洗后 `workDoc` 取）",
            "不执行 Step 5 隐藏/悬浮/特征删除（归下一段）；只用 `scope` 记录范围归因，不自造契约外类别",
            "Readability 只允许在本文件 import",
        ],
        impact_ui="无",
        impact_api="无",
        impact_data="`ctx.scopeRoot`、`ctx.effectiveContentMode`、`restoredRootUids`、范围裁减归因（`scope` 类）与 `QualityWarning[]` 累积",
        collab="输入为 " + ref("pipe_p1_clean") + " 的 `workDoc` → 输出 `scopeRoot`（含恢复后的图片 `src`）给 " + ref("pipe_p3_denoise") + " 执行 Step 5–6。",
        impl=[
            "`restoreRawImgSrc` 在 Step 4 末尾、Step 5 快照采集前调用一次（由后续 `runPipeline` 在 Step 4 与 Step 5 之间显式调用并写注释保证唯一时机），读取一律用 `getAttribute('src')` 不用 IDL `.src`。",
            "Readability 提取 `article.content` 解析成节点后插回当前已挂载离屏 `workDoc` 内，确保后续 `styleProbe` 读取真实渲染样式；`data-w2m-uid` 保留供归因。",
            "标题原地改名用 `replaceWith` 移入原子节点，保证 DOM 中主标题 `<h1>` 恰好一个。",
        ],
        api_ref="[api-contract.md](../../../tech/api-contract.md) 数据字典（`QualityWarning` 的 `SMART_FALLBACK`/`LOCK_TARGET_LOST` 枚举与 `RemovedRegion.category` 的 `scope`）",
        arch_ref="[tech-arch.md](../../../tech/tech-arch.md) 4.3/4.4 节 Step 3–4 规范、B1/B2 修复规则",
        steps=[
            "实现 `step3CodeFold.ts`（代码容器识别与清理、`data-code-lang`、`<details>` 展开、快照判定折叠与可见签名预检恢复）。",
            "实现 `step4Scope.ts` 的 `resolveLockedScope`、`prepareDocForReadability`/`restoreRawImgSrc`（B1）与 `restoreMainHeading`（B2）。",
            "实现 Step 4 三档分支（Readability 调用、含图片维度有效判定与 `SMART_FALLBACK`、`denoised-full`/`raw-full` 根选择）与 `scope` 归因记录。",
            "编写 Vitest 覆盖 P0-5 用例 4/5/7/9/15 及 B1/B2（用例 7 链接按确认项 2 预期 `https://target-site.com/post/doc`，20 图 <80 字判有效），跑通 `tsc`/`eslint`/`vitest`。",
        ],
        input_p=ref("pipe_p1_clean") + " 清洗后 `workDoc`；`StyleProbe` 接口",
        output_p=["`web/src/core/pipeline/step3CodeFold.ts`", "`web/src/core/pipeline/step4Scope.ts`", "`web/src/core/pipeline/step3Step4.test.ts`"],
        target_stage="流水线去噪排除段 " + ref("pipe_p3_denoise"),
        verifs=[
            ("锁定按 `uid` 取 `workDoc` 保留清洗成果（P0-5 用例 15）与失效解锁回退", "必验（L1 技术）", "含公式与带行号代码的 `#custom` 容器设 `includeTargetUid` 跑 Step 1～4；再用失效 uid/选择器测试", "锁定根内公式已为 `data-tex` 占位、代码已去行号、无容器外导航；失效时触发 `LOCK_TARGET_LOST`（`action='unlock'`）并回退三档", "Agent（Vitest）"),
            ("B1 空基准不产 localhost 且恢复 `src`、B2 主标题唯一（P0-5 用例 7/9）", "必验（L1 技术）", "有 `baseUrl` 样本（`https://target-site.com/post/` + `./doc`）与空 `baseUrl` 样本分别跑 Step 4 + `restoreRawImgSrc`；带站点后缀 `<title>` 样本测试主标题", "前者解析为 `https://target-site.com/img/a.png` 与 `https://target-site.com/post/doc`；后者无 localhost 污染且原相对 `src` 恢复、无 `data-w2m-raw-src` 残留；正文只含 1 个 `<h1>正文大标题</h1>`", "Agent（Vitest）"),
            ("代码/折叠恢复准确、响应式双份不重复且不恢复隐藏广告（P0-5 用例 5/9）", "必验（L1 技术）", "注入 `StyleProbe` 快照测含两段 ≥100 字隐藏正文+短隐藏广告、可见/隐藏双份相同文本、代码行号与普通表格", "长文恢复且根带 `data-w2m-restored`（内部小广告不打标记）、短广告不恢复；相同可见文本的移动副本不恢复；代码语言与缩进正确、普通表格行列不变", "Agent（Vitest + 快照注入）"),
        ],
        gate="`tsc --noEmit`、`eslint .`（仅 `step4Scope.ts` import Readability）、`vitest run` 全部 exit 0。",
        criteria=[
            "Step 3 恢复顺序先于隐藏过滤且防响应式重复、恢复标记只打根自身。",
            "锁定从 `workDoc` 按数字 `uid` 取节点保留成果；B1/B2 与含图片维度判定全部通过测试，范围归因只用 `scope` 枚举。",
        ],
        evid_dir="docs/test/evidence/M1/M1-5C-r1/",
        deps_keys=["pipe_p1_clean"],
        order="URL 切片开发窗口第 4 个任务（流水线第 2 段），在 " + ref("pipe_p1_clean") + " 之后执行。",
        block_next="前置 T-009 未完成前不启动 / 启动第一步：实现 `step3CodeFold.ts` 代码规范化与 `<details>` 单测。",
        modules=["核心转换流水线"],
    )

    out["pipe_p3_denoise"] = make_task(
        key="pipe_p3_denoise", stage="5C", slice_label="流水线Step5-6",
        name="流水线去噪排除段：Step 5–6（两个去噪开关、仅自身根豁免与 9 枚举归因）",
        scope="实现基于 `tabMeta` 与 `StyleProbe` 的 Tab 策略、含 `denoiseHiddenFloat`/`denoiseFeatureDensity` 开关的隐藏/悬浮/特征去噪与排除规则",
        impact_short="`web/src/core/pipeline/step5Denoise.ts`、`step6Exclude.ts`",
        goal="在 `scopeRoot` 内按模式和两个去噪子开关完成不缺失不重复去噪，输出严格 9 类契约枚举的移除归因数据。",
        in_scope=[
            "Step 5① Tab 面板策略（先于隐藏删除）：按 `ctx.tabMeta` 分组（不查已删按钮）——`keepAllTabs=false` 选组内 `selected=true` 面板（多个取 `order` 最小），无标记取第一个非隐藏面板，全隐藏取第一个；其余面板移除归因记 `category:'scope'` 并统计提示“检测到 N 个选项卡，已保留当前显示项”，保留面板根打 `data-w2m-keep-panel`；`keepAllTabs=true` 保留全部面板并在每个面板开头插 `<h3>` 标签名小标题（无标签用“选项卡 N”）并全部打 `data-w2m-keep-panel`",
            "Step 5② 不可见与重复副本清理（所有模式执行）：**先批量经 `deps.styleProbe.captureBatch` 采集快照再统一写**；删除非豁免的 `display:none`/`visibility:hidden`/`content-visibility:hidden`/`hidden` 节点、非正文 `opacity:0` 空文本浮层、≤2px 追踪块，以及相邻兄弟规范化文本相同（≥20 字）的 `<p>`/`<pre>` 副本（只留第一个可见实例），归因 `category:'hidden'`；豁免**仅限节点自身 `hasAttribute('data-w2m-restored')` 或 `hasAttribute('data-w2m-keep-panel')`**（B4 严禁 `closest` 祖先子树豁免，锁定根自身不删）",
            "**`denoiseHiddenFloat` 开关分支（契约 L548）**：该开关开启时执行 Step 5③ 悬浮/弹窗移除以及 Step 5② 中的 `.sr-only`/`visually-hidden` 短文本副本（<80 字纯标签）清理；**该开关关闭时保留悬浮挂件与弹窗供对照**（标记供预览查看），但 Step 5② 的 `display:none` 隐藏重复副本删除底线仍照常执行！",
            "Step 5③ 悬浮与弹窗（受 `denoiseHiddenFloat` 控制）：删除 `[role='dialog']`/`[aria-modal='true']`（归因 `float`），删除满足保守几何阈值且含链接/按钮/关闭图标特征的 `position:fixed` 或贴边 `sticky`（贴顶/底 ≤20px 且高 ≤140px、贴左/右宽 ≤120px、面积 <15% 视口；大面积正文容器不删，归因 `float`）",
            "**`denoiseFeatureDensity` 开关分支（契约 L549）**：仅当 `settings.denoiseFeatureDensity === true` 且非锁定且非 `raw-full`（`smart`/`denoised-full`）时执行 Step 5④：`-`/`_`/空格分 token 精确匹配 `NOISE_CLASS_TOKENS`（防误伤 `header-section`，归因 `feature`；含 ≥2 个 ≥80 字段落或 ≥3 张内容图保护不删）、非 `<p>` 且文本 <200 字链接占比 ≥60% 高密度块删除（保护 `<main>`/`<article>` 内每条目 ≥25 字列表与正文 `<p>`，归因 `link-density`）、`denoised-full` 额外移除页面级 `nav`/`footer` 及主内容外 `aside`（归因 `structure`）；开关关闭或锁定或 `raw-full` 时跳过 ④",
            "Step 6 排除规则（不受上述两个开关影响）：合并去重 `customCssSelectors` 与 `pickedExcludeStack`；合法选择器仅匹配 `scopeRoot` **内部后代子节点**移除——来自 `pickedExcludeStack` 的归因 **`category:'manual'`** 且记录 `excludeSelector`（对应栈中选择器字符串），来自 `customCssSelectors` 的归因 **`category:'manual-css'`** 且记录 `excludeSelector`（供界面定位提示），两者 `reasonLabel` 分别为非空中文说明；非法选择器跳过不崩并产 `QualityWarning`（`INVALID_SELECTOR`, `action:'clear-invalid-selectors'`）；只命中锁定根自身则跳过并产 `EXCLUDE_ROOT_SKIPPED`",
        ],
        out_scope=[
            "严禁在豁免判断中使用 `closest('[data-w2m-restored]')` 等祖先子树豁免",
            "`category` 只允许使用契约 9 个枚举值（`manual`/`manual-css`/`outside-lock`/`scope`/`hidden`/`float`/`feature`/`link-density`/`structure`），不得输出任何契约 9 枚举之外的自造值",
            "几何判定全部走 `styleProbe` 快照（单测用 `createSnapshotMapStyleProbe` 注入非零尺寸）",
        ],
        impact_ui="无（输出警告与 Tab 提示数据供 UI 展示）",
        impact_api="无",
        impact_data="`scopeRoot` 清理结果、临时根标记属性、内部归因收集列表（严格 9 枚举元素结构 `{ uid, category, reasonLabel, excludeSelector }`）",
        collab="输入为 " + ref("pipe_p2_scope") + " 的 `scopeRoot` 与 `tabMeta` → 本任务清理后交 " + ref("pipe_p4_output") + " 做 Step 7–8 与 `removedRegions` 终汇总。",
        impl=[
            "Step 5 内部执行顺序固定：① Tab 策略 → ② 快照采集与隐藏/去重清理（含 `.sr-only` 开关判断）→ ③ 悬浮弹窗（若 `denoiseHiddenFloat` 开启，对剩余元素重读快照）→ ④ 特征/密度去噪（若 `denoiseFeatureDensity` 且模式允许）。",
            "批量移除前先过滤掉“祖先也在本次待删集合”的节点，只对最外层被删根记录归因（`excludeSelector` 仅 `manual`/`manual-css` 非空，其余类别固定 `null`）。",
            "链接密度比值为链接文字去空白长度/块文本去空白长度（除零保护），图片计数用 `styleProbe` 快照排除 ≤2px 图。",
        ],
        api_ref="[api-contract.md](../../../tech/api-contract.md) 数据字典 L548–549（两个去噪子开关精确语义）、L576–578（`RemovedRegion.category` 9 枚举与 `excludeSelector`）",
        arch_ref="[tech-arch.md](../../../tech/tech-arch.md) 4.3/4.4 节 Step 5–6 与模式速查表、7.2 节标记颜色语义",
        steps=[
            "实现 Step 5① `tabMeta` 分组选择/`<h3>` 标题与 `data-w2m-keep-panel` 标记。",
            "实现 Step 5② 批量快照隐藏判定（仅自身 `hasAttribute` 豁免）与相邻去重、追踪块删除，以及受 `denoiseHiddenFloat` 控制的 `.sr-only` 清理。",
            "实现受 `denoiseHiddenFloat` 控制的 Step 5③ 保守几何悬浮/弹窗移除，和受 `denoiseFeatureDensity` 控制的 Step 5④ 分词/密度/外围去噪（含双重保护）。",
            "实现 `step6Exclude.ts`（`manual` 与 `manual-css` 归因区分及 `excludeSelector` 记录、非法选择器与锁定根保护警告）。",
            "编写 Vitest（快照注入非零尺寸）覆盖 P0-5 用例 1（按确认项 4 分模式断言）、2、3、8、12、B4 内层隐藏广告被删、I3 几何（1400×300 横幅保留 vs 100×60 挂件删除），并**专门写两个去噪开关各 true/false 对照测试**（含 `denoiseHiddenFloat=false` 时挂件保留但隐藏重复副本仍删除的断言）。",
        ],
        input_p=ref("pipe_p2_scope") + " 的 `scopeRoot` 与 `fe_types` 的常量/开关默认值",
        output_p=["`web/src/core/pipeline/step5Denoise.ts`", "`web/src/core/pipeline/step6Exclude.ts`", "`web/src/core/pipeline/step5Step6.test.ts`"],
        target_stage="流水线输出段 " + ref("pipe_p4_output"),
        verifs=[
            ("`denoiseHiddenFloat` 与 `denoiseFeatureDensity` 开关分支严格生效且底线不丢", "必验（L1 技术）", "固定含隐藏重复副本、`.sr-only` 短标签、fixed 挂件、词根广告块的 fixture，分别用两个开关的 (true,true)/(false,false) 组合测试（同 `smart` 模式）", "`true` 时挂件/`.sr-only`/词根块均移除；`denoiseHiddenFloat=false` 时挂件与弹窗保留但隐藏重复副本仍被删；`denoiseFeatureDensity=false` 时词根/密度块保留；锁定与 `raw-full` 模式仍跳过 ④", "Agent（Vitest）"),
            ("归因 `category` 严格属于 9 枚举且 `manual`/`manual-css` 正确区分并带 `excludeSelector`", "必验（L1 技术）", "混合触发点选排除、手输 `customCssSelectors`、隐藏块、悬浮窗、词根、密度、结构、Tab 面板裁剪与锁定，收集全部归因类别", "所有 `category` 都属于契约 9 枚举集合（无任何契约外自造值）；点选排除为 `manual`、手输 CSS 为 `manual-css` 且 `excludeSelector` 精确等于规则串，非排除项 `excludeSelector` 为 `null`", "Agent（Vitest）"),
            ("B4 仅自身根豁免与 Tab/模式去噪规则通过（P0-5 用例 1/2/3/8/12、I3）", "必验（L1 技术）", "运行上述全部 fixture 测试与 `closest` 豁免静态扫描", "恢复根与默认激活面板内部隐藏广告被删而正文保留；Tab 默认留激活面板、`keepAllTabs` 各带 `<h3>` 不重复；`header-section` 与 4 图保护；非法 `[[[` 告警不崩、锁定根不删空（`EXCLUDE_ROOT_SKIPPED`）；代码 0 处 `closest` 豁免", "Agent（Vitest + 静态扫描）"),
        ],
        gate="`tsc --noEmit`、`eslint .`、`vitest run` 全部 exit 0；9 枚举与 `closest` 静态扫描脚本通过。",
        criteria=[
            "两个去噪子开关各自控制对应规则且不影响隐藏重复副本防重复底线，均有 true/false 对照单测。",
            "Tab 策略基于 `tabMeta`、隐藏豁免仅自身 `hasAttribute`，所有移除归因 `category` 为契约 9 枚举且字段符合 `RemovedRegion` 4 字段定义。",
        ],
        evid_dir="docs/test/evidence/M1/M1-5C-r1/",
        deps_keys=["pipe_p2_scope"],
        order="URL 切片开发窗口第 5 个任务（流水线第 3 段），在 " + ref("pipe_p2_scope") + " 之后执行。",
        block_next="前置 T-010 未完成前不启动 / 启动第一步：实现 Step 5① `tabMeta` 分组与保留面板标记。",
        modules=["核心转换流水线"],
    )

    out["pipe_p4_output"] = make_task(
        key="pipe_p4_output", stage="5C", slice_label="流水线Step7-8",
        name="流水线输出段：Step 7–8 净化、同源输出、漏斗计数与 `runPipeline` 串联",
        scope="实现 Step 7 回填/绝对化/样式与临时标记清理/零宽、Step 8 同源输出/归因去重/`StructureCounts` 计数与质量警告并完整串联 `runPipeline`",
        impact_short="`web/src/core/pipeline/step7Normalize.ts`、`step8Output.ts`、`index.ts`、`pipelineMeta.ts`",
        goal="提供签名完备的 `runPipeline` 公开入口，产出严格同源 `convertedSourceHtml`、原始/转换源 `StructureCounts` 与合法 `removedRegions` 和质量警告。",
        in_scope=[
            "Step 7① 懒加载回填（`step7Normalize.ts`）：`img` `src` 缺失或占位（≤2px/data 透明占位且存在懒加载属性）时按 `data-src` → `data-original` → `data-lazy-src` → `data-url` → `srcset` 最大候选（解析宽度 `w` 或密度 `x`）回填 `src`",
            "Step 7② URL 兜底绝对化（`getAttribute` 读取）：用 `new URL(raw, baseUrl)` 规范剩余相对 `a[href]`/`img[src]`（`baseUrl` 非空时），剥离 `javascript:`/`vbscript:`/`data:text/html` 链接标签保留纯文本，完成后移除 `<base>`",
            "Step 7③ 移除 `<style>`、`<link rel='stylesheet'>` 与全部临时辅助属性（`data-w2m-uid`/`data-w2m-restored`/`data-w2m-keep-panel` 等），**保留 `data-tex` 与 `data-code-lang`**",
            "Step 7④ 零宽清理（`stripZeroWidth` 开时跳过 `<pre>`/`<code>` 子树去除 U+200B/C/D/FEFF 并将 NBSP 转普通空格）",
            "`pipelineMeta.ts`：在 Step 2 删除 `<meta>` 之前从 `sourceDoc` 只读快照元数据素材（`meta[name=author]`、`article:published_time`、`time[datetime]`、原标题/canonical 等，供 `extractSourceMeta` 使用不丢失）；实现质量启发式（基于原始 `sourceDoc` 与转换源）：`LOGIN_WALL_SUSPECTED`（可见密码框且转换源 <300 字）、`TRUNCATED_SUSPECTED`（截断短语且转换源 <500 字且有隐藏块）、`PAGINATION_PARTIAL`（末尾紧邻下一页或“第 X / 共 Y 页”且 `X<Y` 或 `Y>1` 或末尾“加载更多”无后续正文），三者 `action` 均为 `'switch-to-file'`；`NON_WHITELIST_IFRAMES_REMOVED`（非白名单 iframe ≥2 个或单个快照 ≥300×200，消息含移除数 N，依据上下文计数）；`LARGE_HTML_PERFORMANCE`（输入 HTML >5MB）；`SELECTION_EMPTY`（转换源有效内容为空提示可恢复）",
            "Step 8（`step8Output.ts`）：序列化唯一同源 `convertedSourceHtml`（与后续 Turndown 输入完全同一字符串）；计算**原始 `sourceDoc` 与转换源 `StructureCounts`（严格 5 键：`images`（`img` 数）/`tables`（`table` 数）/`codeBlocks`（`pre` 数）/`headings`（`h1`–`h6` 数）/`textChars`（去全部空白字数））**供 `FunnelMetrics.original`/`source`；汇总各 Step 归因列表，**只保留契约 9 枚举合法 `category`**、将 `uid` 规范为数字字符串、按祖先包含关系去除嵌套重复项只留最外层记录（产出符合 `RemovedRegion` 4 字段 `{ uid, category, reasonLabel, excludeSelector }` 的列表），汇总 `QualityWarning[]`（去重按 `code`）",
            "`core/pipeline/index.ts` 完整实现 `runPipeline(input: PipelineInput, deps: PipelineDeps): Promise<PipelineOutput>`：按 Step 0（挂载）→1→2（提前提取元数据）→3→4→`restoreRawImgSrc`→5→6→7→8 固定顺序串联（严格顺序不可倒置），支持 `deps.signal` 取消检查、`deps.onProgress` 阶段回调、`try/finally` 确保任何路径都调用 `domHost.dispose(handle)` 销毁离屏 iframe；`PipelineOutput` 返回 `convertedSourceHtml`、`originalCounts` 与 `sourceCounts`（类型均为 `StructureCounts`，供 engine 组装 `FunnelMetrics`）、`removedRegions: RemovedRegion[]`、`warnings: QualityWarning[]`、`sourceMeta` 素材、`effectiveContentMode`、Tab 保留提示文案与 `pipelineMs`（`performance.now()` 实测）",
        ],
        out_scope=[
            "不在流水线内调用 Turndown 或计算 Markdown 段计数（由 `core/engine` 用 `renderMarkdownToSafeHtml` 统计 `StructureCounts` 组装完整 `FunnelMetrics`）",
            "不在输出中残留 `<style>`/`<base>` 或临时 `data-w2m-*` 辅助属性",
        ],
        impact_ui="无（向 state 与 UI 提供 `warnings` 与 `removedRegions`）",
        impact_api="无",
        impact_data="`PipelineOutput`（字段如上明确声明）与内存 DOM",
        collab="组合 " + ref("pipe_p1_clean") + "、" + ref("pipe_p2_scope") + "、" + ref("pipe_p3_denoise") + " 各段模块 → 输出 `PipelineOutput` 给转换门面 " + ref("engine_facade") + "。",
        impl=[
            "链接读取一律用 `getAttribute` 配合 `new URL(raw, baseUrl)`，严禁 `el.href`/`el.src` IDL 属性导致空基准解析到 localhost。",
            "`PipelineOutput` 字段名统一为 `originalCounts`/`sourceCounts` 作为 `PipelineOutput` 内部载体（注意：它们只属于流水线内部返回值，**最终 `ConversionResult` 顶层绝不放这两个字段，而是放进 `metrics.original`/`metrics.source`**——在 `types.ts` 与 `engine` 测试中都做明确断言）。",
            "外链 CSS 挂载等待：若 Step 0 挂载后检测到未加载完成的 `<link rel='stylesheet'>`，用短上限（≤300ms `Promise.race`）等待其 `load` 事件后降级继续，防不可达外链卡死流水线（NFR 降级规则）。",
        ],
        api_ref="[api-contract.md](../../../tech/api-contract.md) 数据字典 `QualityWarning`（12 code 与 5 action 枚举）、`RemovedRegion`、`StructureCounts`",
        arch_ref="[tech-arch.md](../../../tech/tech-arch.md) 4.3 节 Step 7–8 规范、2.3 节 `runPipeline` 签名、10.1 节 P0-5 承接",
        steps=[
            "实现 `step7Normalize.ts` 懒加载回填（含 `srcset` 解析）、`new URL` 绝对化与危险协议剥离、样式/临时属性清理与零宽清理。",
            "实现 `pipelineMeta.ts`（Step 2 前元数据快照提取与全部质量启发式生成，核对每个 `code`/`action` 属于数据字典枚举）与 `step8Output.ts`（同源序列化、`StructureCounts` 计算、`removedRegions` 9 枚举过滤/去祖先嵌套/字段补全）。",
            "在 `core/pipeline/types.ts` 定稿 `PipelineOutput`（含 `originalCounts: StructureCounts`/`sourceCounts: StructureCounts`/`pipelineMs` 等）并在 `index.ts` 串联 Step 0–8（`restoreRawImgSrc` 插在 Step 5 前）与 `try/finally` 销毁。",
            "编写 Vitest 覆盖 P0-5 用例 11/13/14 前半与元数据提前提取、归因过滤，并在真实 Chrome 隔离上下文跑真实 `<style>` 类隐藏+fixed 悬浮（用例 14）与窗口宽 1920/1200 稳定性（用例 12），确认离屏 iframe 异常路径也销毁。",
        ],
        input_p=ref("pipe_p1_clean") + "、" + ref("pipe_p2_scope") + "、" + ref("pipe_p3_denoise") + " 三个流水线分段模块",
        output_p=["`web/src/core/pipeline/step7Normalize.ts`", "`web/src/core/pipeline/step8Output.ts`", "`web/src/core/pipeline/pipelineMeta.ts`", "`web/src/core/pipeline/index.ts`", "`web/src/core/pipeline/pipeline.test.ts`"],
        target_stage="转换门面 " + ref("engine_facade"),
        verifs=[
            ("Step 7 回填/绝对化/零宽/清理完整且不残留临时标记（P0-5 用例 11/14 后半）", "必验（L1 技术）", "输入 `data-src` 占位图、含零宽字符段落与 `<code>` 内特殊字符、`<style>`/`<base>` 跑 `runPipeline` 并检查输出与离屏 DOM", "图片绝对化为 `https://example.com/img/real.png`，正文无零宽而 `<code>` 内字符未误改；输出无 `<style>`/`<link>`/`<base>`/`data-w2m-uid` 等临时属性，保留 `data-tex`/`data-code-lang`；离屏 iframe 已销毁", "Agent（Vitest + DOM 断言）"),
            ("真实 Chrome 类隐藏/fixed 去除与 1920/1200 视口稳定性（P0-5 用例 14/12）", "必验（L1 技术）", "在 Chrome 隔离上下文用 `runPipeline` 处理 `<style>.mobile-copy{display:none}.side-float{position:fixed;...}</style>` 样本并在主窗口宽 1920px/1200px 各跑一次", "真实 CSS 计算后类隐藏文字与客服浮层均不在 `convertedSourceHtml`；两种主窗口宽度输出字符串 100% 一致", "Agent（Chrome DevTools MCP 隔离实测）"),
            ("质量警告枚举准确且元数据在 `<meta>` 删除前提取（P0-5 用例 13）", "必验（L1 技术）", "测试登录墙 80 字、800 字末尾分页（第 1/共 5 页+下一页链接）、180 字正常短文、2 个非白名单大 iframe 与含 author/published meta 的样本", "前两类分别产生 `LOGIN_WALL_SUSPECTED`/`PAGINATION_PARTIAL` 且 `action==='switch-to-file'`，正常短文零误报；外部 iframe 警告含数量 2；`sourceMeta` 素材拿到真实 `author`/`published`（未因 Step 2 删 meta 丢失）", "Agent（Vitest）"),
        ],
        gate="`tsc --noEmit`、`eslint .`、`vitest run` 全部 exit 0；真实 Chrome 样式与视口测试脚本通过。",
        criteria=[
            "`runPipeline` 完整串联 Step 0→8 固定顺序、`finally` 销毁离屏 iframe，输出同源 `convertedSourceHtml` 与 5 键 `StructureCounts`（`originalCounts`/`sourceCounts`）。",
            "`removedRegions` 严格只含契约 4 字段与 9 枚举 `category`、数字字符串 `uid`；所有 `QualityWarning.code`/`action` 与数据字典枚举一致。",
        ],
        evid_dir="docs/test/evidence/M1/M1-5C-r1/",
        deps_keys=["pipe_p3_denoise"],
        order="URL 切片开发窗口第 6 个任务（流水线收口段），在 " + ref("pipe_p3_denoise") + " 之后执行。",
        block_next="前置 T-011 未完成前不启动 / 启动第一步：实现 `step7Normalize.ts` 与单测。",
        modules=["核心转换流水线"],
    )

    # 13: Turndown 复用旧 T-015
    t = adapt_old("T-015", "turndown", "5C", ["fe_types"])
    out["turndown"] = t

    # 14-21: 渲染、meta/images、engine、api、reducer、controller、基础对比 UI、URL 壳
    out["render_mod"] = make_task(
        key="render_mod", stage="5C", slice_label="渲染与沙箱构造",
        name="Markdown 消毒渲染与预览文档构造模块 `core/render`（不含 engine 门面）",
        scope="实现任务列表 core rule、DOMPurify 消毒渲染与 5 键结构统计、左栏 `buildPreviewSrcdoc`/`resolvePreviewSandbox` 与右栏预览 srcdoc 包装",
        impact_short="`web/src/core/render/taskListRule.ts`、`markdownRenderer.ts`、`previewStyles.ts`、`previewDoc.ts`、`index.ts`",
        goal="提供独立可验证的安全渲染与预览 srcdoc 构造模块（只输出字符串与统计，不依赖 React、不做端到端转换编排）。",
        in_scope=[
            "`taskListRule.ts`：`markdown-it` core ruler（`inline` 后执行）将列表项开头匹配 `/^\\[[ xX]\\]\\s+/` 的文本片段替换为 `html_inline` token `<input type='checkbox' disabled>`（`[x]`/`[X]` 加 ` checked`），不引第三方插件",
            "`markdownRenderer.ts`：`renderMarkdownToSafeHtml(markdown, opts?)` 先 `stripFrontmatter`（接收 `frontmatterData`），用 `MarkdownIt({ html: true, linkify: true, breaks: false })` + 任务列表 rule 渲染；**消毒前用 DOMParser 移除所有 `type` 非 `checkbox` 的 `<input>` 并序列化回字符串**；交 DOMPurify `{ USE_PROFILES: { html: true }, FORBID_TAGS: ['style','form','button','textarea','select','object','embed','script','iframe'], FORBID_ATTR: ['srcdoc'], ADD_DATA_URI_TAGS: ['img'] }`；`uponSanitizeElement` hook 仅对保留的 `<input>` 强制 `type=checkbox` 与 `disabled` 并删 `form`（**绝不调用 `removeChild`**）；`afterSanitizeAttributes` 对 `<a>` 去 `javascript:`/`vbscript:`/`data:text/html` 并加 `rel='noopener noreferrer nofollow'`；图片地址只通过 `opts.resolveImagePreview` 在渲染副本上把 `images/...` 映射为 `previewUrl`（支持安全位图 `data:image/...` 与 http(s)）",
            "渲染返回结构：`{ html, headings, tables, codeBlocks, images, textChars, structureCounts, frontmatterData }`（其中 `structureCounts` 为 `StructureCounts` 5 键对象供漏斗 `markdown` 段直接复用，`headings` 等 5 个数字与 `structureCounts` 同值兼容公开签名），全部在消毒后且不含 Frontmatter 的 HTML 上用 `DOMParser` 统计",
            "`previewStyles.ts`：导出内置排版 CSS 常量 `W2M_PREVIEW_CSS`（与单 HTML 导出同源排版）与 `W2M_HTML_CSS_VERSION`（如 `'w2m-html-css-1'`）",
            "`previewDoc.ts`：`buildPreviewSrcdoc(sourceHtml, opts)` 严格按 tech-arch 7.1 顺序用 DOM API 构造（清 `meta[http-equiv]`/`script`/`on*`/`srcdoc` → `<head>` 首位 CSP meta → 第 2 位合法 http(s) `<base>` → 包内资源 `refs` 替换为 `previewUrl` 绝对同源形式（仅预览副本）→ **全部 `<a>` 移除 `href`/`target`/`ping`/`download` 并把原 `href` 存 `data-preview-href`/`title`** → 附加链接点线下划线提示 CSS）；`buildRightPreviewSrcdoc(renderedHtml, frontmatterData)` 用 DOM API 生成完整 HTML（CSP meta 首位 + 内联 `W2M_PREVIEW_CSS`；若 `frontmatterData` 非空在顶部用 `<details><summary>`/`<dl><dt><dd>` 全 `textContent` 生成默认收起“文档属性”折叠条，**绝不用 `<h1>`～`<h6>`**；正文放消毒 HTML）",
            "`resolvePreviewSandbox(opts)`：输入 `{ pointSelectActive, onlyInScope, markRemoved, leftView, docId, srcHash, modeEpoch }`，按已确认沙箱矩阵返回 `{ sandbox, iframeKey, readableByParent }`——`pointSelectActive` 或非点选 `!onlyInScope && markRemoved`（预览视图）返回 `{ sandbox: 'allow-same-origin', iframeKey: 'sandbox-dom-...', readableByParent: true }`，其余返回 `{ sandbox: '', iframeKey: 'sandbox-isolated-...', readableByParent: false }`；末尾硬断言永不包含 `allow-scripts`",
        ],
        out_scope=[
            "本模块只产出字符串与统计，不使用 `dangerouslySetInnerHTML`、不实现 `core/engine.ts`（归 " + ref("engine_facade") + "）",
            "预览 srcdoc 的去 `href` 或 `previewUrl` 替换只作用于预览副本，绝不回传 Turndown",
        ],
        impact_ui="无 React 组件（产物供 `<iframe srcdoc>` 消费）",
        impact_api="`EmbeddedResource.refs`/`previewUrl` 类型（只读消费）",
        impact_data="消毒 HTML 字符串、Frontmatter 数据对象与 `StructureCounts`",
        collab="本任务为 " + ref("engine_facade") + " 提供漏斗 Markdown 段统计，为左右面板提供预览 srcdoc 与沙箱参数。",
        impl=[
            "图片 `resolveImagePreview` 映射必须在 `markdown-it` 解析前的副本字符串或 token 阶段安全进行，且 `markdown` 原字符串不被修改；导出的 `.md` 不使用此替换结果。",
            "DOMPurify 在浏览器直接用其 sanitize，在 jsdom Vitest 中通过 `createDOMPurify(window)` 绑定测试 window（封装内部 helper 确保两环境行为一致）。",
        ],
        api_ref="[api-contract.md](../../../tech/api-contract.md) 数据字典 `StructureCounts` 与 `EmbeddedResource`",
        arch_ref="[tech-arch.md](../../../tech/tech-arch.md) 5.4 节渲染管线 4 步、7.1 节沙箱矩阵与 srcdoc 构造顺序",
        steps=[
            "实现 `taskListRule.ts`、`previewStyles.ts` 与 `markdownRenderer.ts`（预删非 checkbox input → DOMPurify 与两个 hook → 统计 `StructureCounts`）。",
            "实现 `previewDoc.ts` 的 `buildPreviewSrcdoc`、`buildRightPreviewSrcdoc` 与 `resolvePreviewSandbox`，写 Vitest 覆盖全部布尔组合与 P0-5 用例 16/P0-6 用例 4 渲染侧。",
            "在真实 Chrome 隔离上下文挂载 `sandbox=''` 左栏预览并发送真实键盘 `Tab`/`Enter` 激活链接，验证 `load` 次数恒为 1、零脚本执行。",
        ],
        input_p=ref("fe_types") + "；`markdown-it@15.2.0` 与 `dompurify@3.5.2`",
        output_p=["`web/src/core/render/taskListRule.ts`", "`web/src/core/render/markdownRenderer.ts`", "`web/src/core/render/previewStyles.ts`", "`web/src/core/render/previewDoc.ts`", "`web/src/core/render/index.ts`", "`web/src/core/render/render.test.ts`"],
        target_stage="转换门面 " + ref("engine_facade") + "、导出器与左右面板",
        verifs=[
            ("Frontmatter 剥离、checkbox 任务列表与 `StructureCounts` 5 键统计准确（P0-5 用例 16）", "必验（L1 技术）", "渲染含 frontmatter（title）、h1/table/pre/图片和 `- [x]`/`- [ ]` 任务列表的 Markdown，检查返回对象与属性条 HTML", "正文无 `<h2>title:` 与 `<hr>` 泄漏；`frontmatterData` 含 title；`structureCounts` 5 键数值与实际正文节点数完全一致；任务列表渲染为 disabled checkbox 且状态正确；`buildRightPreviewSrcdoc` 生成的属性条不含任何 h1–h6 标签", "Agent（Vitest）"),
            ("XSS 消毒与非 checkbox 预删无绕过、hook 无 `removeChild`", "必验（L1 技术）", "输入 script/img onerror/javascript:/data:text/html 链接/多个 text input 混合 payload，扫描源码并挂载 jsdom 检查", "无 script/on*/危险 href，非 checkbox input 为 0；源码 hook 中 0 处 `removeChild`；挂载后全局污染变量未设置", "Agent（Vitest + 静态扫描）"),
            ("`buildPreviewSrcdoc` 去 `href` 防自导航与沙箱矩阵全组合红线", "必验（L1 技术）", "Vitest 断言无 `a[href]`、CSP meta 居 `<head>` 首位、`refs` 资源替换为 `previewUrl`；Chrome 隔离环境真实键盘 `Tab`/`Enter` 激活链接", "无任何 `a[href]` 且 `data-preview-href` 保留；所有组合 `sandbox` 仅为 `''` 或 `'allow-same-origin'` 无 `allow-scripts`；真实键盘激活后 iframe `load` 保持 1、`contentDocument` 为 null 无报错", "Agent（Vitest + Chrome `press_key`）"),
        ],
        gate="`tsc --noEmit`、`eslint .`、`vitest run` 全部 exit 0；Chrome 真实键盘激活零自导航测试通过。",
        criteria=[
            "`core/render` 公开函数签名与统计结构（含 `StructureCounts`）完整正确，无 Frontmatter 渲染泄漏。",
            "左栏预览结构层去 `href` 与 CSP 首位在真实 Chrome 下键盘激活零自导航，沙箱全组合无 `allow-scripts`。",
        ],
        evid_dir="docs/test/evidence/M1/M1-5C-r1/",
        deps_keys=["fe_types"],
        order="URL 切片开发窗口第 8 个任务（紧接 Turndown 任务），在 " + ref("turndown") + " 之后执行。",
        block_next="前置 T-013 未完成前不启动 / 启动第一步：实现 `taskListRule.ts` 与 `markdownRenderer.ts` 消毒主流程。",
        modules=["核心渲染与消毒"],
    )

    out["meta_images"] = make_task(
        key="meta_images", stage="5C", slice_label="出处与图片映射",
        name="出处块 `metadata` 与图片词法映射 `images`（含 `ImageSourceRef.key` 与旁表）",
        scope="实现真实 `SourceMeta`/出处块生成剥离与精准替换，以及 `ImageSourceRef`（`key`）+ data 旁表、完整 `ImageAsset` 合并与跳过代码块词法替换",
        impact_short="`web/src/core/metadata/`、`web/src/core/images/`",
        goal="保证出处切换只改文首不动手改，图片源引用结构符合数据字典、合并回填全部 12 个 `ImageAsset` 字段且只改真实图片 token。",
        in_scope=[
            "`metadata/sourceMeta.ts`：`extractSourceMeta(input)` 生成 `SourceMeta` 5 字段（`title` 必填非空回退链 `article.title`/`sourceDoc.title`/首个 h1/`fileName` 去扩展名/`'web2md'`；`source`/`author`/`published` 无真实声明为 **`null`** 绝不编造，`created` 本地日期 `YYYY-MM-DD` 字符串）",
            "`metadata/frontmatter.ts`：`buildMetadataBlock(meta, style)`——`frontmatter` 用 `yaml` 库双引号安全序列化非空字段（`source`/`author`/`published` 为 `null` 时不写该键），首尾 `---` 加空行；`quote` 输出真实 URL 引用块或无 URL 时 `> 标题：... ｜ 抓取日期：...`（绝不输出空链接 `[]()`）；`none` 返回 `''`；`stripFrontmatter(markdown)` 严格按 tech-arch 5.4 规则（YAML 非数组普通对象才剥离，返回 `{ body, data }`）；`replaceMetadataBlock(currentMarkdown, oldLength, newBlock)` 只替换 `[0, oldLength)` 区间（`oldLength` 夹紧在 `0..length`），返回 `{ markdown, metadataLength: newBlock.length }`",
            "`images/imageDataStore.ts`（或 `assetMap.ts` 内导出）：维护前端 `data:` 大字符串旁表 `dataUriStore: Map<string, string>`，提供 `putDataUri(dataUri): string`（返回生成旁表 key）、`getDataUri(key): string | undefined` 与按文档清理函数（对应 `tech-arch.md` 8.2）",
            "`images/assetMap.ts`：`ImageSourceRef` 严格按契约 `{ type: 'url' | 'data' | 'resource', key: string }` 构造（`type='url'` 时 `key` 为规范化 URL，`type='resource'` 时 `key` 为 `resourceId`，`type='data'` 时 `key` 为 `dataUriStore` 索引 key）；按规范化 key 去重维护 `ImageAsset`（**12 字段全部初始化**）；超过 200 去重项截取前 200 并产 `IMAGE_CANDIDATES_TRUNCATED` 警告数据",
            "`mergeImageResults(assets: ImageAsset[], batch: ImageBatchResponse): ImageAsset[]`——校验 `batch.items` 与已有目标按 `clientKey` 匹配（**优先按 `clientKey` 映射而非数组下标盲合并**；若位置对应则双保险核对），对返回项完整更新 `ImageAsset`：`status`（`'ready'`/`'failed'`）、`localPath`（**取后端 `item.relativePath`，仅当 `item.status==='ready'` 时非空，否则为 `null`**）、`mimeType`/`ext`/`byteSize`/`resourceId`/`previewUrl`（按 `item` 值回填）、`errorCode`/`errorMessage`（失败取 `item.error.code`/`message`，`ready` 时清为 `null`），`originalUrl` 与 `imageId` 保持不变",
            "`images/markdownTokens.ts`：`replaceImageTargets(markdown, resolve)` 词法状态机（跳过围栏代码块与行内代码，仅匹配 `![alt](target)` 并处理转义括号与可选 title；`resolve` 返回 `null` 保持原目标）；`collectMarkdownImages(markdown)` 只收集非代码图片引用；辅助映射函数 `mapImageTargetsForMode(markdown, assets, imageMode)` 实现 `online`/`local` 双向无损替换（`local` 只把 `ready` 项写 `localPath`，`online` 把已映射 `images/...` 还原为 `originalUrl`（或 `data:` 原引用））与显式 `removeFailedImageTargets`（供用户确认移除）",
        ],
        out_scope=[
            "不用全文裸 `String.replace` 替换图片 URL；不直接发 `fetch`（网络归 controller）",
            "`sourceRef` 绝不使用 `ref` 属性名（契约键名固定为 `key`）",
            "不把 `relativePath` 以外的后端字段当作 `localPath` 来源（后端无 `localPath` 字段）",
        ],
        impact_ui="无",
        impact_api="消费 `ImageBatchResponse`/`ImageItemResult` 11 字段类型（只读）",
        impact_data="`SourceMeta`、出处块与 `metadataLength`、`ImageAsset[]` 与 `dataUriStore` 旁表（内存）",
        collab="供 " + ref("engine_facade") + "（初次图片映射）、reducer（原子归并）与 controller（图片批次提交前经 `getDataUri(key)` 取真实 `dataUri`）使用。",
        impl=[
            "构造 `ImageAsset` 时一次写全 12 个键，配合 `fe_types` 的 schema/TS 类型编译期强制检查少字段立即报错（开启 TS 严格对象字面量检查，禁止 `as ImageAsset` 强转绕过缺字段）。",
            "重下或重试更新 `localPath` 时若后端返回新文件名（新 `relativePath`），reducer 基于最新 `state.markdown` 用 `replaceImageTargets` 同步把旧 `images/...` 替换为新 `localPath`（在 reducer 内原子完成）。",
        ],
        api_ref="[api-contract.md](../../../tech/api-contract.md) 5.5 节 `ImageItemResult` 11 字段、5.6 节、数据字典 `SourceMeta`/`ImageAsset`/`ImageSourceRef`",
        arch_ref="[tech-arch.md](../../../tech/tech-arch.md) 5.4 节 `stripFrontmatter`、6.1 节图片 token 与映射、8.2 节 `data:` 旁表 Map 说明",
        steps=[
            "实现 `sourceMeta.ts` 与 `frontmatter.ts`（用 `yaml` 库安全双引号序列化与区间精准替换）并写单测。",
            "实现 `dataUriStore` 旁表与 `assetMap.ts`（12 字段 `ImageAsset` 构建/去重/200 截取、`mergeImageResults` 按 `clientKey` 匹配 `relativePath` 与全字段回填）及 `markdownTokens.ts` 词法状态机。",
            "编写 Vitest 覆盖 P0-7 用例 7/8/10、P0-9 用例 3/8、乱序返回的批次结果按 `clientKey` 正确归位测试（模拟 `batch.items` 顺序与 assets 不同，验证按 `clientKey` 不错配）及 `data` 旁表存取与全 12 字段断言。",
        ],
        input_p=ref("fe_types") + " 的完整类型定义；`yaml` 包",
        output_p=["`web/src/core/metadata/sourceMeta.ts`", "`web/src/core/metadata/frontmatter.ts`", "`web/src/core/images/markdownTokens.ts`", "`web/src/core/images/assetMap.ts`", "`web/src/core/metadata/frontmatter.test.ts`", "`web/src/core/images/images.test.ts`"],
        target_stage="转换门面、reducer 与导出器",
        verifs=[
            ("`SourceMeta`/`metadataBlock` 真实字段与 `[0, metadataLength)` 替换（P0-7 用例 7/8）", "必验（L1 技术）", "生成/解析三档出处块并在正文手改两句后切换 `metadataStyle` 比对区间外文本", "`source`/`author`/`published` 无声明为 null 且不写入 YAML；`none` 块为 `''`；替换后后缀 `slice(oldLength)` 逐字节相等，无编造键", "Agent（Vitest）"),
            ("`ImageSourceRef` 用 `key` 且旁表可用，`mergeImageResults` 按 `clientKey` 回填全部 12 字段", "必验（L1 技术）", "构造含 `data` 旁表 ref、`resource` ref 的 3 个 `ImageAsset` 与**乱序**返回的 `ImageBatchResponse`（含 ready `relativePath` 与 failed `error`）合并", "每项 `sourceRef` 键为 `key`（`ref` 键不存在）；通过 `clientKey` 精确匹配到对应 `imageId` 而非按数组位置错配；`localPath` 精确等于 ready 项 `relativePath`；`mimeType`/`ext`/`byteSize`/`resourceId`/`previewUrl`/`errorCode`/`errorMessage` 等 12 字段全部符合数据字典规则", "Agent（Vitest）"),
            ("图片 token 替换跳过代码块、仅 ready 写本地路径（P0-7 用例 10、P0-9 用例 3/8）", "必验（L1 技术）", "混合围栏/行内代码示例图片字符串、5 处重复 URL、pending/failed 项做双向模式切换", "代码块与行内代码字符串逐字不变；仅 `ready` 写 `images/...`；同 URL 共用 `localPath`；手改文字不变", "Agent（Vitest）"),
        ],
        gate="`tsc --noEmit`、`eslint .`、`vitest run` 全部 exit 0。",
        criteria=[
            "`metadata` 与 `images` 全部导出结构字段与数据字典一致（`sourceRef.key`、12 个 `ImageAsset` 字段齐全），无 `as` 强转漏字段。",
            "`mergeImageResults` 按 `clientKey` 精确归位并正确使用 `relativePath` 与全字段回填；词法替换对代码块零误伤。",
        ],
        evid_dir="docs/test/evidence/M1/M1-5C-r1/",
        deps_keys=["fe_types"],
        order="URL 切片开发窗口第 9 个任务，与核心渲染任务顺序串行（排在 " + ref("render_mod") + " 之后）。",
        block_next="前置 T-014 未完成前不启动 / 启动第一步：实现 `frontmatter.ts` 与 `dataUriStore` 旁表。",
        modules=["导出与元数据", "图片双模式"],
    )

    out["engine_facade"] = make_task(
        key="engine_facade", stage="5C", slice_label="转换门面",
        name="转换组合门面 `core/engine.ts`（生成严格 9 字段 `ConversionResult`）",
        scope="实现 `convertSourceDocument` 门面，将流水线、Turndown、出处块、图片 token 映射与渲染统计串成一次自洽调用",
        impact_short="`web/src/core/engine.ts`",
        goal="单一职责产出完全符合数据字典 9 字段的 `ConversionResult` 与三段 `FunnelMetrics`，保证左栏预览与送入 Turndown 转换源 100% 同源。",
        in_scope=[
            "定义 `EngineDeps`（含 `domHost` 或 `domHostFactory`、`styleProbe`、`onProgress?`、`signal?`）与 `convertSourceDocument(source: SourceDocument, settings: ConversionSettings, imageAssets: ImageAsset[], imageMode: 'online' | 'local', deps: EngineDeps): Promise<ConversionResult>`（在 tech-arch 2.3 四参签名基础上把当前 `imageMode` 放入显式参数或 `deps.imageMode`，选择一种并在公开类型中固定，保持调用方一致）",
            "内部顺序：① 记开始时间调 `runPipeline({ html: source.html, baseUrl: source.baseUrl, settings, fallbackBaseUrl: source.baseUrl }, deps)`（得到 `PipelineOutput`）→ ② 调 `convertHtmlToMarkdown(pipelineOut.convertedSourceHtml, settings)` 得到 Turndown 直接输出 **`rawBodyMarkdown`**（不含出处块、不做本地图片路径改写）与 `turndownMs` → ③ 调 `extractSourceMeta` 与 `buildMetadataBlock(sourceMeta, settings.metadataStyle)` 得到 **`metadataBlock`** 与 `metadataLength`（`metadataStyle='none'` 时 `metadataBlock=''`、`metadataLength=0`）→ ④ 用 `mapImageTargetsForMode(rawBodyMarkdown, imageAssets, imageMode)` 在当前图片模式上只做图片 token 映射（不改正文）得到正文段，与 `metadataBlock` 拼接成当前 **`markdown`** → ⑤ 调 `renderMarkdownToSafeHtml(markdown)`（内部剥离 Frontmatter）得到 `structureCounts` 作为 `metrics.markdown`",
            "组装 `ConversionResult` 严格 9 字段：`{ rawBodyMarkdown, metadataBlock, metadataLength, markdown, isDirty: false, metrics: { original: pipelineOut.originalCounts, source: pipelineOut.sourceCounts, markdown: markdownCounts, pipelineMs: pipelineOut.pipelineMs, turndownMs, totalMs }, removedRegions: pipelineOut.removedRegions, sourceMeta, warnings }`（`warnings` 合并 `source.warnings` 后端警告映射或流水线 `warnings` 按 `code` 去重，字段类型统一为 `QualityWarning[]` 并在 controller 层区分来源展示）",
        ],
        out_scope=[
            "禁止在 `ConversionResult` 上输出数据字典 9 字段之外的任何契约外顶层键",
            "不访问 `localStorage`、不发网络请求、不依赖 React",
        ],
        impact_ui="无",
        impact_api="无",
        impact_data="`ConversionResult`（严格数据字典 9 字段）",
        collab="接收流水线（`pipe_p4_output`）、Turndown（`turndown`）、metadata/images（`meta_images`）与渲染（`render_mod`）输出，供 reducer 与 controller 调用。",
        impl=[
            "为 `ConversionResult` 返回值写 TS 显式类型标注（`const result: ConversionResult = {...}`），并用 Vitest 断言 `Object.keys(result).sort()` 严格等于数据字典 9 个键——从编译与运行双层杜绝多键漏键。",
            "`metrics` 同样断言 `Object.keys(metrics).sort()` 恰为 6 键（`original`/`source`/`markdown`/`pipelineMs`/`turndownMs`/`totalMs`）。",
        ],
        api_ref="[api-contract.md](../../../tech/api-contract.md) 数据字典 L555–574（`ConversionResult` 9 字段与 `FunnelMetrics` 6 字段）",
        arch_ref="[tech-arch.md](../../../tech/tech-arch.md) 2.3 节 `core/engine.ts` 职责与 8.1 节 `ConversionResult`",
        steps=[
            "实现 `core/engine.ts` 串接 5 个纯核心模块并显式标注返回类型。",
            "编写 Vitest（注入内存 `domHost` 或 jsdom 可用 `domHost` + `createSnapshotMapStyleProbe`）覆盖：返回对象键集合严格为数据字典 9 键、`rawBodyMarkdown` 不含出处块而 `markdown` 含 `metadataBlock` 且切片长度一致、图片 local 模式 `markdown` 中 ready 项为 `images/...` 而 `rawBodyMarkdown` 保持原在线 URL、三段漏斗图片数 20→8→8（P0-6 用例 7 数据基础）。",
        ],
        input_p=ref("pipe_p4_output") + "、turndown、" + ref("render_mod") + "、" + ref("meta_images") + " 四个模块全部就绪",
        output_p=["`web/src/core/engine.ts`", "`web/src/core/engine.test.ts`"],
        target_stage="reducer 与 controller 本地转换调度",
        verifs=[
            ("`ConversionResult` 与 `FunnelMetrics` 字段集合精确等于数据字典", "必验（L1 技术）", "Vitest 断言 `Object.keys` 排序数组与数据字典字段列表逐字相等", "顶层恰好 9 键（`rawBodyMarkdown`/`metadataBlock`/`metadataLength`/`markdown`/`isDirty`/`metrics`/`removedRegions`/`sourceMeta`/`warnings`），无任何契约外键；`metrics` 恰 6 键", "Agent（Vitest）"),
            ("出处/图片/漏斗同源一致性正确（P0-6 用例 7、P0-9 映射联动）", "必验（L2 功能）", "用 20 图噪音样本在 `online` 与 `local`（部分 ready）两种模式下调用门面并核对各字段", "`rawBodyMarkdown` 不含出处与 `images/` 路径，`markdown` 符合当前 `imageMode` 且出处块长度正确；`metrics.original.images=20`、`source.images=8`、`markdown.images=8`，`markdown` 段 `headings` 不含 Frontmatter", "Agent（Vitest）"),
        ],
        gate="`tsc --noEmit`、`eslint .`、`vitest run` 全部 exit 0。",
        criteria=[
            "`core/engine.ts` 一次返回严格符合数据字典的 9 字段 `ConversionResult` 与 6 字段 `FunnelMetrics`，无契约外键。",
            "`rawBodyMarkdown` 与 `markdown` 语义区分清晰，同源与图片模式映射测试通过。",
        ],
        evid_dir="docs/test/evidence/M1/M1-5C-r1/",
        deps_keys=["pipe_p4_output", "turndown", "render_mod", "meta_images"],
        order="URL 切片开发窗口第 10 个任务，在流水线、Turndown、render、metadata/images 全部完成后执行。",
        block_next="前置 T-012～T-015 相关核心模块未齐前不启动 / 启动第一步：实现 `core/engine.ts` 字段组装并写键集合断言。",
        modules=["核心转换流水线", "Turndown 与正确性规则", "核心渲染与消毒"],
    )

    out["api_layer"] = make_task(
        key="api_layer", stage="5C", slice_label="API 协议适配层",
        name="API 请求封装、`httpAdapter` 与 `mockAdapter`（协议层独立任务）",
        scope="实现 `api/client.ts`（分接口超时、请求 strict/响应 strip 的 zod 校验、`ApiError`）、5 接口封装、`ApiAdapter` 接口与真实/Mock 两个适配器",
        impact_short="`web/src/api/client.ts` 等接口文件、`httpAdapter.ts`、`mockAdapter.ts`、`types.ts`",
        goal="独立交付与状态逻辑解耦的 HTTP 协议适配层，提供与真实接口完全同构的 `httpAdapter`（联调默认可用）和 `mockAdapter`（测试/离线 Mock）。",
        in_scope=[
            "`api/client.ts`：`ApiError` 类（`status: number`、`code: string`、`message: string`、`details: Record<string, unknown>`、`requestId: string | null`——无 HTTP 响应的网络错误为 `null`）；统一请求函数按接口传入 `API_CLIENT_TIMEOUTS` 对应超时（health 2000ms/fetch 18000ms/files 35000ms/images 150000ms/resource 15000ms，与外部 `AbortSignal` 合并并清理 timer）；非 2xx 解析 `ErrorBodySchema` 提取 `code`/`message`/`details`/`requestId`（无 JSON 体时用 HTTP 状态生成通用错误并用响应头 `X-Request-Id` 兜底）；**2xx 响应用对应响应 zod schema 解析（默认剥离未知键但严格校验必填字段）**，解析失败抛 `ApiError`（message 为固定文案“后端响应格式异常或与当前页面版本不一致，请刷新页面重试”）",
            "接口函数：`health.ts` `checkHealth`、`fetchApi.ts` `fetchByUrl`（`url`/`allowPrivate`/`forcedCharset` camelCase）、`fileApi.ts` `parseFile`（`FormData` 字段 `file` 与 `forcedCharset`，不手动设 Content-Type）、`imageApi.ts` `downloadImages`、`resourceUrl.ts` `resourceAbsoluteUrl` 与 `fetchResourceBytes`（供预览与导出拉取二进制字节）",
            "`api/types.ts` 定义 `ApiAdapter` 接口（方法签名与上述真实函数一一对应：`checkHealth`/`fetchByUrl`/`parseFile`/`downloadImages`/`fetchResourceBytes`）",
            "`api/httpAdapter.ts`：实现 `ApiAdapter` 的真实 HTTP 版本（直接调用上述函数，**作为应用运行默认适配器**供 URL 早期真实链路验证与日常使用）",
            "`api/mockAdapter.ts`：实现同签名 `ApiAdapter` 的 Mock 版本（返回符合 `api-contract.md` v1.2 全部 schema 的 fixture——`FetchResponse`/`FileParseResponse`/`ImageBatchResponse`（含 `batchId`/`relativePath`/`fromCache` 等全部字段）/`HealthResponse`（含 `apiVersion`）/`ErrorBody`，支持注入延迟与模拟 403/PDF/部分失败/过期，供 Vitest 与后端未启动时的离线演示注入）",
        ],
        out_scope=[
            "本层只处理 HTTP 协议与 `zod` 校验，不写 reducer 状态转移、防抖或弹窗逻辑（归 controller）",
            "响应 schema 禁止加 `.strict()` 拒绝未知响应键（遵循契约 2.6 strip 规则）",
        ],
        impact_ui="无",
        impact_api="对接 `/api/v1` 全部 5 接口与 `/api/v1/resources/<id>` 字节读取",
        impact_data="无本地存储（纯请求适配）",
        collab="本任务实现 `ControllerDeps.api` 接口类型供后续 reducer 与 controller 注入；`url_shell_ui` 默认注入 `httpAdapter` 实现真实链路。",
        impl=[
            "超时错误与主动取消区分：`signal.aborted` 时抛出的 AbortError 原样传递或标记 `code='CANCELLED'` 由 controller 静默处理（不弹错误条）；超时触发单独超时信号时转可读超时提示，且 `fetch` 接口 18s 超时确保服务端 15s 的 504 `UPSTREAM_TIMEOUT` JSON 优先被解析为 `ApiError(code='UPSTREAM_TIMEOUT')`。",
            "`mockAdapter` 的 fixture 必须先在 Vitest 中通过 `fe_types` 的真实响应 `zod` schema 校验，保证 Mock 与契约 100% 同构。",
        ],
        api_ref="[api-contract.md](../../../tech/api-contract.md) 2.4/2.6 节（超时与取消/兼容）、第 3 节错误码与第 5 章接口表",
        arch_ref="[tech-arch.md](../../../tech/tech-arch.md) 2.3 节 `api/` 模块契约（`ApiError` 签名）、10.1 节 P0-8 承接",
        steps=[
            "实现 `api/client.ts`（合并 signal/分接口超时、`ErrorBodySchema` 解析、响应 strip 解析与 `ApiError`）及 mock `fetch` 单测。",
            "实现 `health`/`fetch`/`file`/`image`/`resourceUrl` 接口函数与 `ApiAdapter` 接口类型。",
            "实现 `httpAdapter.ts` 与 `mockAdapter.ts`（fixture 过真实 `zod` schema 验证），编写 Vitest 验证各接口超时值正确传入信号、18s 内服务端 504 错误体能优先解析、`zod` 失败固定文案与未知响应键剥离。",
        ],
        input_p=ref("fe_types") + " 的请求/响应 `zod` schema 与 `API_CLIENT_TIMEOUTS` 常量",
        output_p=["`web/src/api/client.ts`", "`web/src/api/health.ts`", "`web/src/api/fetchApi.ts`", "`web/src/api/fileApi.ts`", "`web/src/api/imageApi.ts`", "`web/src/api/resourceUrl.ts`", "`web/src/api/types.ts`", "`web/src/api/httpAdapter.ts`", "`web/src/api/mockAdapter.ts`"],
        target_stage="controller 注入与步骤 6 整合",
        verifs=[
            ("各接口客户端超时常量独立正确（18s/35s/150s/2s/15s）且优先收到服务端 504 结构化错误", "必验（L1 技术）", "Vitest fake timers 测试 `/fetch` 在服务端 15s 返回 504 JSON `UPSTREAM_TIMEOUT` 时解析为对应 `ApiError.code`，而非 18s 客户端超时 Abort", "`/fetch` 在 15s 收到 504 后 `ApiError.code === 'UPSTREAM_TIMEOUT'` 且 `details.upstreamStatus`/`phase` 可读取；其余接口超时阈值分别等于 2000/18000/35000/150000/15000ms", "Agent（Vitest fake timers）"),
            ("`ErrorBody` 与 `ApiError` 类型区分及响应 strip 边界校验正确", "必验（L1 技术）", "测试合法错误体、网络 TypeError（无响应）、200 响应含未知新增可选字段、200 缺必填字段四类场景", "合法错误体 `requestId` 保留非空字符串；网络 TypeError 转 `ApiError` 且 `requestId` 为 `null`；200 多未知键被 strip 后正常返回；缺必填键抛带固定提示语的 `ApiError`", "Agent（Vitest）"),
            ("`httpAdapter` 与 `mockAdapter` 同实现 `ApiAdapter` 且 Mock 数据全部通过契约 zod 校验", "必验（L1 技术）", "用同一组接口函数调用两个适配器并用 `fe_types` 响应 schema 验证返回值", "两适配器 TS 类型均满足 `ApiAdapter`（编译期保证），Mock 全部响应样例 100% 通过契约 `zod` 解析", "Agent（Vitest）"),
        ],
        gate="`tsc --noEmit`、`eslint .`、`vitest run` 全部 exit 0。",
        criteria=[
            "协议层独立交付，`ApiAdapter` 接口统一真实与 Mock 实现，默认 `httpAdapter` 可直接用于真实后端联调。",
            "分接口超时与 `requestId` 可空边界、响应 strip/请求 strict 规则全部通过测试。",
        ],
        evid_dir="docs/test/evidence/M1/M1-5C-r1/",
        deps_keys=["fe_types"],
        order="URL 切片开发窗口第 11 个任务（可与 render/meta/engine 串行链按编号顺序执行，排在 " + ref("engine_facade") + " 之后）。",
        block_next="前置 T-016 未完成前不启动（按顺序串行） / 启动第一步：实现 `api/client.ts` 超时与错误体解析单测。",
        modules=["会话状态与请求"],
    )

    out["reducer_prefs"] = make_task(
        key="reducer_prefs", stage="5C", slice_label="纯状态机与偏好",
        name="会话纯状态机 `sessionReducer` 与白名单 `prefs` 模块（无网络副作用）",
        scope="实现纯函数 `sessionReducer`（含 `SessionState` 顶层 `manualBackup`、原子图片 token 归并、点选快照回滚）与严格白黑名单 `prefs.ts`",
        impact_short="`web/src/state/sessionReducer.ts`、`web/src/state/prefs.ts`",
        goal="交付唯一纯函数状态转移源与白名单持久化模块，所有修改 `markdown` 的派生计算都在 reducer 内基于最新 state 原子完成。",
        in_scope=[
            "`SessionState` 与 `SessionAction` 类型：顶层含 `source: SourceDocument | null`、`settings: ConversionSettings`、`result: ConversionResult | null`、`imageAssets: ImageAsset[]`、`imageMode: 'online' | 'local'`（会话态默认 `'online'`）、`pointSelect`（`active`/`subMode`/`savedOnlyInScope`/`hoverUid` 等纯可序列化字段）、`ui`（含 `splitRatio`/`leftView`/`rightView`/`onlyInScope`/`markRemoved`/`syncScroll`/`activeInputTab` 等）、`backendOnline`、`load`/`error`/`warnings`/`confirmDialog`、`computeSeq`/`batchSeq`、**`manualBackup: string | null`（顶层，绝不在 `result` 内）** 与 `pendingPointCommit`",
            "`sessionReducer(state, action): SessionState` 纯函数覆盖全部修改 `markdown` 的 action（`recomputeCompleted`、`imageBatchCompleted`、`imageModeChanged`、`metadataStyleChanged`、`markdownEdited`、`resetMarkdown`、`commitPointSettings` 等）：统一走内部纯函数 `deriveMarkdown(state)`——基于 `state.result.rawBodyMarkdown`（或当前最新基准）、当前 `imageMode` 与 `state.imageAssets` 做图片 token 映射、按 `metadataBlock` 拼接并同步 `metadataLength`；`imageBatchCompleted` 先调 `mergeImageResults` 更新 `imageAssets`（按 `clientKey` 归位，新 `relativePath` 自动同步）再派生 `markdown`，用 `documentId`/`computeSeq`/`batchSeq` 丢弃过期回执",
            "`isDirty` 与重置规则：`markdownEdited` 置 `isDirty=true`；`resetMarkdown` 恢复当前配置转换结果（`rawBodyMarkdown` + 当前 `metadataBlock` 并同步当前图片模式 token，保证 local 模式不丢失已 ready 图片映射）并置 `isDirty=false`、清 `manualBackup`；`metadataStyleChanged` 用 `replaceMetadataBlock` 只改 `[0, metadataLength)` 区间且 **`isDirty` 保持不变**（数据字典 L559）",
            "点选原子快照 action：非 dirty 时 `requestPointCommit` 立即更新生效选择器；dirty 时只写 `pendingPointCommit` 打开确认（**已生效 `includeSelector`/`pickedExcludeStack` 与 `markdown` 不变**），确认时把当前 `markdown` 存顶层 `manualBackup`、置 `isDirty=false` 并一次应用 `pendingPointCommit`，取消仅清 `pendingPointCommit` 零副作用；`undoPointExclude`/`removePointExcludeAt` 也走该保护；`resetPointAll` 清 `includeSelector`/`includeTargetUid`/`pickedExcludeStack` 但**保留 `customCssSelectors`**；`sourceLoaded`（新 URL/新文件/新粘贴）清空 `includeSelector`/`includeTargetUid`/`pickedExcludeStack`/`customCssSelectors` 全部 4 项、重建空 `ImageAsset`、重置 `isDirty`",
            "`state/prefs.ts`：`loadPrefs(storage): { prefs: Partial<PersistedPrefs>, wasReset: boolean }`（`try/catch` 包 `getItem`/`JSON.parse`，用 `PrefsSchema.safeParse`；解析失败/含黑名单多余键时 `removeItem` 删键返回默认并置 `wasReset=true` 供 UI 一次性轻提示“本地参数偏好已重置为默认”）；`savePrefs(storage, settings, ui)`（只显式挑选白名单 28 个键构造新对象写入，绝不 `{...settings}` 展开，`try/catch` 捕获 `QuotaExceededError`/`SecurityError` 静默降级）",
        ],
        out_scope=[
            "reducer 必须为纯函数（无 `fetch`/定时器/`localStorage` 直接读写/副作用）",
            "绝不把 `manualBackup` 存进 `ConversionResult`，也不持久化黑名单字段（`allowPrivate`/`imageMode`/选择器/正文）",
        ],
        impact_ui="无（导出类型供组件订阅）",
        impact_api="无",
        impact_data="`SessionState`（内存）与 `localStorage` 白名单 JSON 字符串",
        collab="供 controller（派发 action 与调用 `savePrefs`）与 React 组件（`useReducer` 订阅）使用。",
        impl=[
            "为 `SessionState` 显式写 TS interface（`manualBackup` 在顶层），编译期与单测双层确保 `state.result` 内不存在 `manualBackup`。",
            "`loadPrefs` 失败判定严格按 `tech-arch.md` L661：遇到非 strict 对象或多黑名单键时按整体解析失败处理（删键回默认），不做逐键拼合。",
        ],
        api_ref="[api-contract.md](../../../tech/api-contract.md) 数据字典（`ConversionResult` L559 `isDirty` 与 `metadataStyle` 规则）",
        arch_ref="[tech-arch.md](../../../tech/tech-arch.md) 7.3 节点选快照提交、8.1 节 mermaid `SessionState`、8.3 节 `PrefsSchema` 读写防护",
        steps=[
            "实现 `sessionReducer.ts` 的 `SessionState`/`SessionAction` 类型与全部纯函数 action（统一 `deriveMarkdown` 归并）。",
            "实现 `state/prefs.ts` 严格白名单读写与失败删键/`QuotaExceededError` 降级。",
            "编写 Vitest 覆盖 P0-10 用例 4/6（撤销/chip/全部重置保留 `customCssSelectors`、新文档清空全部 4 项、dirty 点选取消与确认两路径）、P0-6 用例 3（dirty 保护）、P0-7 用例 8（`metadataStyle` 只改文首且 `isDirty` 不变）、图片批次按 `clientKey` 归并原子更新 `markdown` 与 `localPath`，以及 prefs 黑名单拒绝/损坏删键回默认（`wasReset=true`）/QuotaExceeded 静默测试。",
        ],
        input_p=ref("fe_types") + " 类型与 `PrefsSchema`；`meta_images` 的纯映射函数",
        output_p=["`web/src/state/sessionReducer.ts`", "`web/src/state/prefs.ts`", "`web/src/state/sessionReducer.test.ts`", "`web/src/state/prefs.test.ts`"],
        target_stage="controller 派发动作与组件订阅",
        verifs=[
            ("`manualBackup` 位于顶层且所有派生更新原子归并图片映射与 `isDirty` 规则", "必验（L1 技术）", "测试 `markdownEdited`→`metadataStyleChanged`、`imageBatchCompleted`（含新 `localPath`）、`resetMarkdown` 序列", "`manualBackup` 只在 `state` 顶层出现；`metadataStyleChanged` 后正文手改逐字保留且 `isDirty` 仍为 `true`；图片更新后 `markdown` 中 `images/` 仅对应最新 `ready` 项且不错配；重置恢复当前转换结果且 `isDirty=false`", "Agent（Vitest）"),
            ("点选快照回滚/确认与文档级字段清空规则（P0-10 用例 4/6）", "必验（L1 技术）", "dirty 与非 dirty 两路测试点选锁定、排除、撤销、全部重置与新 `sourceLoaded`", "dirty 取消时已生效选择器与 `markdown` 零变化；确认存顶层 `manualBackup`；`全部重置` 清锁定与点选栈但保留 `customCssSelectors`；新文档 `sourceLoaded` 清空全部 4 个选择器字段", "Agent（Vitest）"),
            ("`prefs` 白名单完整、黑名单零持久化且失败删键回默认提示", "必验（L1 技术）", "Memory Storage 测试含 `allowPrivate`/`imageMode` 输入、损坏 JSON、混入 `customCssSelectors` 的存储值及抛 `QuotaExceededError` 的 storage", "写入 JSON 键集合严格等于 28 个白名单键；`allowPrivate`/`imageMode`/选择器不出现在 JSON；失败读取调用 `removeItem` 返回默认且 `wasReset=true`；写超限静默不抛错", "Agent（Vitest）"),
        ],
        gate="`tsc --noEmit`、`eslint .`、`vitest run` 全部 exit 0。",
        criteria=[
            "`sessionReducer` 为无副作用纯函数，状态字段归属与模型字段严格符合架构和数据字典，所有 `markdown` 变更在 reducer 内基于最新 state 原子计算。",
            "`prefs.ts` 严格实现 8.3 白黑名单、失败删键回默认一次性提示标志与配额异常降级。",
        ],
        evid_dir="docs/test/evidence/M1/M1-5C-r1/",
        deps_keys=["fe_types", "meta_images"],
        order="URL 切片开发窗口第 12 个任务，在 API 适配层任务之后执行（或按编号顺序接在 api_layer 后）。",
        block_next="前置 T-015/T-017 未完成前不启动 / 启动第一步：定义 `SessionState` 接口（`manualBackup` 顶层）与核心 action。",
        modules=["会话状态与请求", "点选与三色标记交互"],
    )

    out["controller"] = make_task(
        key="controller", stage="5C", slice_label="异步会话控制器",
        name="异步会话控制器 `sessionController`（防抖/取消/竞态/子批图片/健康探测）",
        scope="实现 `createSessionController` 编排输入提交、防抖重算、取消与序号守卫、图片 10 项子批调度和健康状态轮询",
        impact_short="`web/src/state/sessionController.ts`",
        goal="独立交付纯副作用编排控制器（只通过注入的 `ApiAdapter`/`engine` 与 `dispatch` 工作），把 30+ action 的状态转移留给已验证的 reducer。",
        in_scope=[
            "`createSessionController(dispatch, deps: ControllerDeps)`：`ControllerDeps` 注入 `api: ApiAdapter`（真实 `httpAdapter` 或 `mockAdapter`/测试 fake）、`convert: (source, settings, imageAssets, imageMode, deps) => Promise<ConversionResult>`（默认 `core/engine`）、`prefsStorage?: Storage` 与定时器接口（支持测试 fake timers）",
            "三类新输入入口：`submitUrl(url, forcedCharset)`/`submitFile(file, forcedCharset)`/`submitPaste(html, baseUrl?)`（`submitPaste` 对应 P0-3 用例 1/2：**纯本地不调 `api`**，空输入提示、纯文本无 HTML 标签时产 `PLAIN_TEXT_PASTE` 确认“仍按纯文本段落转换”后转义包 `<p>` 处理；新输入成功生成新 `documentId` 的 `SourceDocument`，dispatch `sourceLoaded` 清空文档级选择器并执行一次转换，若当前 `imageMode==='local'` 随后自动触发新文档图片下载；新输入正常替换已加载内容不弹“重转覆盖”窗）",
            "同输入配置更新 `updateSettings(partial)`：300ms 防抖本地重算（**绝不重新请求后端 `/fetch` 或 `/files/parse`**），若 `isDirty` 先触发统一覆盖确认流程（取消保留手改，确认备份后重算），防抖合并连续修改为最后一次；`metadataStyle` 变更单独走 `metadataStyleChanged` action（不防抖不重新跑 engine，只精准替换文首）；全局白名单参数变化同步调 `savePrefs`",
            "并发与取消：单例请求 `AbortController`（`submitUrl`/`submitFile` 进行中重复触发被拦截不发出第 2 次请求，按钮层另有禁用），`cancelCurrentLoad()` abort 当前请求恢复可输入并保留上一次成功结果；维护单调递增 `requestSeq`/`computeSeq`/`batchSeq` 与当前 `documentId` 守卫，旧响应晚到一律 dispatch 后由序号守卫丢弃或控制器直接不派发",
            "图片双模式调度 `startImageLocalMode`/`cancelImageBatch`/`retryFailedImages`/`removeFailedImages`：从当前生效 Markdown 收集图片去重（≤200 截取），把 `ImageAsset` 按 `sourceRef.type` 构造 API-4 项（`url` → `sourceType:'url'` + `url`；`data` → 经 `getDataUri(sourceRef.key)` 从旁表取真实 `dataUri` 传 `sourceType:'data'` + `dataUri`；`resource` → `sourceType:'resource'` + `sourceResourceId: sourceRef.key`），`clientKey = imageId`，传 `baseUrl` 与当前显式 `allowPrivate`；按 **10 项/子批** 顺序串行调 `api.downloadImages`，每子批返回立即 dispatch 更新（已 ready 项即时写 `images/...`），跨子批累计字节达 **100MB** 停止派发后续子批并提示剩余保留在线；取消时 abort 当前子批、不再发后续子批、保留已完成子批，提示“**已取消：成功 X 项已引用本地文件，其余保留在线链接，可点重试继续**”；`retryFailedImages` 只提交 `failed` 子集；`removeFailedImages` 经用户显式确认后移除失败图片 token（提示移除数量）",
            "健康探测与健康联动：网络层 `ApiError`（`status===0` 或连接类错误）后自动触发 `checkHealth` 更新 `backendOnline`；提供 `startHealthPolling()`/`stopHealthPolling()`（**每 5s** `HEALTH_POLL_INTERVAL_MS` 调用一次轻量 `checkHealth`（`signal` 独立、超时 2s），页面 `document.hidden` 时跳过本次探测），供 `App` 挂载启动与卸载清理；手动重检 `recheckHealth()` 立即探测",
        ],
        out_scope=[
            "禁止在控制器闭包缓存旧 `markdown` 字符串拼好后整体 dispatch 覆盖（S3 红线：派生 `markdown` 更新一律 dispatch action 由 reducer 基于最新 state 计算）",
            "控制器不直接渲染弹窗 DOM（通过 action 设置 `confirmDialog` 状态由 UI 组件渲染）",
        ],
        impact_ui="无 React 组件（导出控制器工厂供 Context 注入）",
        impact_api="只通过 `ControllerDeps.api: ApiAdapter` 调用后端，绝不绕过封装裸写 `fetch`",
        impact_data="内存定时器与 AbortController 句柄（提供 `dispose()` 全部清理）",
        collab="绑定 reducer（`reducer_prefs`）与 API 层（`api_layer`），供 URL 最小工作台壳与完整工作台通过 React Context 调用。",
        impl=[
            "控制器只保存请求控制元数据（seq 计数器、AbortController 引用、定时器 id），不保存业务 `markdown` 副本；重算触发时从最近一次已提交 `SourceDocument`/`ConversionSettings` 入参构造输入，结果回执携带 `computeSeq` 由 reducer 基于当前 state 原子合并。",
            "提供 `controller.dispose()` 清除全部 timer 与 abort 监听，供测试 teardown 与组件卸载调用防泄漏。",
        ],
        api_ref="[api-contract.md](../../../tech/api-contract.md) 2.6 节（取消/竞态/5s 健康探测/图片取消提示原文）与 5.5 节 API-4 参数",
        arch_ref="[tech-arch.md](../../../tech/tech-arch.md) 2.3 节 `state/` 契约与 S3 原子归并、6.1 节图片子批与映射、7.3 节确认快照",
        steps=[
            "实现 `sessionController.ts` 骨架、`ControllerDeps`/`SessionController` 类型与 `submitUrl`/`submitFile`/`submitPaste` 入口。",
            "实现 `updateSettings`（300ms 防抖、`isDirty` 确认流与 `metadataStyle` 不重转直改）与 `savePrefs` 联动。",
            "实现图片 10 项子批串行/100MB 跨子批累计/取消保留与文案/重试失败/移除确认逻辑，和健康探测（5s 周期跳过 hidden + 失败触发 + 手动重检）与 `dispose()`。",
            "编写 Vitest（`vi.useFakeTimers()` + 可控 Promise fake `ApiAdapter`）覆盖 P0-4 用例 2（改参数防抖 300ms 本地重算且 `fetchByUrl` 调用 0 次新增）、P0-8 用例 2（防重复提交/取消后 signal 终止保留旧结果）、慢 A 快 B 竞态不覆盖、快速连续调参只算末次、`metadataStyle` 不重跑 engine、25 图分 10/10/5 子批顺序与第 2 子批取消后不再发第 3 子批且第 1 子批保留（含取消提示文案断言）、`data` 图片从 `dataUriStore` 旁表正确取出 `dataUri` 提交。",
        ],
        input_p=ref("api_layer") + " 的 `ApiAdapter` 与 `reducer_prefs` 的 action 接口；`engine_facade` 转换入口",
        output_p=["`web/src/state/sessionController.ts`", "`web/src/state/sessionController.test.ts`"],
        target_stage="URL 最小工作台壳与完整工作台 Context 绑定",
        verifs=[
            ("防抖 300ms 纯本地重算与 `metadataStyle` 不重转（P0-4 用例 2）", "必验（L1 技术）", "fake timers 下连续改参数与单独改 `metadataStyle`，spy `convert` 与 `api.fetchByUrl`", "299ms 不重算，300ms 恰重算 1 次且不新增 `/fetch` 请求；`metadataStyle` 变更调用 `convert` 次数为 0 而 `markdown` 文首已更新", "Agent（Vitest fake timers）"),
            ("防重复提交、取消与新旧响应竞态零串扰（P0-8 用例 2 控制器侧）", "必验（L1 技术）", "可控 Promise fake `api` 测 loading 连点、慢 A 后发快 B（A 后 resolve）、立即取消", "`fetchByUrl` 只调 1 次；B 结果保持不被 A 覆盖；取消后 signal `aborted=true`、恢复可输入并保留上次结果", "Agent（Vitest）"),
            ("图片 10 项子批串行、取消保留已完成与提示文案、data 旁表取值正确", "必验（L1 技术）", "25 图（含 `url`/`data`/`resource` 三种 `sourceRef`）在第 2 子批取消，以及累计超 100MB 模拟", "子批请求长度依次 10/10/5；第 2 子批取消后第 3 子批不发且提示含“已取消：成功 X 项已引用本地文件”；已 ready 子批写 `images/...`；`data` 项请求中的 `dataUri` 等于旁表真实字符串而非 `sourceRef.key` 索引名", "Agent（Vitest）"),
        ],
        gate="`tsc --noEmit`、`eslint .`、`vitest run` 全部 exit 0。",
        criteria=[
            "`sessionController` 无闭包 `markdown` 缓存覆盖行为，全部状态派生由 reducer 完成。",
            "防抖/取消/竞态/图片子批与健康轮询全部经 fake timers 测试验证，单任务代码聚焦异步编排单一职责。",
        ],
        evid_dir="docs/test/evidence/M1/M1-5C-r1/",
        deps_keys=["api_layer", "reducer_prefs", "engine_facade"],
        order="URL 切片开发窗口第 13 个任务，在 reducer 与 API 层完成后执行。",
        block_next="前置 T-017/T-018 未完成前不启动 / 启动第一步：实现 `submitUrl`/`submitPaste` 与 fake `ApiAdapter` 测试夹具。",
        modules=["会话状态与请求", "图片双模式"],
    )

    out["base_compare_ui"] = make_task(
        key="base_compare_ui", stage="5C", slice_label="基础对比面板",
        name="CodeMirror 懒加载编辑器与左右基础对比面板（不含覆盖层与点选器）",
        scope="实现 `CodeEditor` 懒加载封装、基础 `LeftPanel`（预览/源码/`onlyInScope` 与沙箱重建）与 `RightPanel`（编辑/重置/沙箱渲染预览）",
        impact_short="`web/src/components/compare/CodeEditor.tsx`、`LeftPanel.tsx`、`RightPanel.tsx`",
        goal="交付纯展示受控的左右基础视图组件（不含三色覆盖层与点选交互，保证组件聚焦可独立测试）。",
        in_scope=[
            "`CodeEditor.tsx`：props `{ value: string, onChange?: (v: string) => void, readOnly: boolean, language: 'html' | 'markdown', ariaLabel: string }`；`useEffect` 动态 `import()` 已声明的 5 个 `@codemirror/*` 子包（实施第一步核实 `@codemirror/view`/`state`/`commands`/`lang-html`/`lang-markdown` 导出符号，只用 package.json 已声明子包，不 import 传递依赖），创建含行号的编辑器实例；外部 `value` 与内部 doc 比对后同步防循环；`readOnly` 用 Compartment 或受控更新；卸载 `editorView.destroy()`；未加载完成显示轻量骨架",
            "`LeftPanel.tsx`：栏头 `输入网页` + `网页预览`/`HTML 源码` 分段（Radix RadioGroup）+ `点选` 开关按钮（props 回调，本卡只渲染按钮与激活态，点选浮层后续接入）；`onlyInScope`（默认 true）开关与说明（`raw-full` 且无排除/手输 CSS/锁定裁剪时按 PRD 置灰并显示“原始全文不做正文范围裁剪（仍清理隐藏重复副本），无需切换转换范围”）；`onlyInScope && !pointSelectActive` 时预览 srcdoc 与 HTML 源码严格展示 `convertedSourceHtml`（100% 同源），否则展示原始输入预览；预览 iframe 绑定 `resolvePreviewSandbox` 的 `sandbox` 与 `iframeKey`（React `key` 强制切换重建）和 `buildPreviewSrcdoc` 结果，代码只在 `sandbox==='allow-same-origin'` 且 `contentDocument` 非空时读取 DOM（本卡不挂内部监听）",
            "`RightPanel.tsx`：栏头 `Markdown` + `已手动修改` 徽标（`isDirty` 时显示）+ 仅 `isDirty` 可用的 `重置` 按钮（回调触发重置 action）+ `Markdown 源码`/`渲染预览` 分段；源码用可编辑 `CodeEditor`（`onChange` 上抛文本由外层 dispatch）；渲染预览用 `<iframe sandbox=''>`（无 `allow-same-origin` 无 `allow-scripts`）`srcdoc` 加载 `buildRightPreviewSrcdoc` 包装 HTML（含非标题 `<details>` 文档属性条）",
        ],
        out_scope=[
            "不实现三色覆盖层（归 " + ref("overlay_removed") + "）与点选浮层（归 " + ref("picker_ui") + "）",
            "组件内禁止 `dangerouslySetInnerHTML`、禁止直接读写 `localStorage` 或裸 `fetch`",
        ],
        impact_ui="`web/src/components/compare/CodeEditor.tsx`、`LeftPanel.tsx`、`RightPanel.tsx`（及局部样式类）",
        impact_api="无直接调用",
        impact_data="组件局部视图状态（iframe 引用、加载态）",
        collab="由 " + ref("url_shell_ui") + " 组装进最小工作台壳验证真实渲染，后续完整组装时接入覆盖层与点选层。",
        impl=[
            "沙箱 iframe `key` 完全使用 `resolvePreviewSandbox` 返回的 `iframeKey`（`sandbox` 字符串变化时 `key` 前缀从 `sandbox-isolated-` 变为 `sandbox-dom-` 或反向，React 必然销毁旧节点）。",
            "所有样式类名使用完整字面量 Tailwind 类（不动态拼接颜色类名），默认浅色排版来自 token。",
        ],
        api_ref="[api-contract.md](../../../tech/api-contract.md) 数据字典（`ConversionSettings`/`ConversionResult` 字段）",
        arch_ref="[tech-arch.md](../../../tech/tech-arch.md) 7.1 节沙箱矩阵与 `key` 重建、15.2 节主页面零 `dangerouslySetInnerHTML`",
        steps=[
            "核实已安装 5 个 CodeMirror 子包导出并实现 `CodeEditor.tsx`（动态 import、行号、只读/可编辑、卸载 destroy）写 jsdom 挂载单测。",
            "实现 `LeftPanel.tsx`（视图切换、`onlyInScope` 置灰与同源选择、iframe `sandbox`/`key` 绑定）与 `RightPanel.tsx`（dirty 徽标重置、`<iframe sandbox=''>` srcdoc）。",
            "编写组件测试（`createRoot` + React `act`）断言沙箱组合切换时 iframe DOM 节点引用变化（证明销毁重建）、`onlyInScope` 数据源与 `convertedSourceHtml` 一致、`raw-full` 无裁剪置灰、编辑回调与 dirty 徽标/重置可用态，跑通 `tsc`/`eslint`/`vitest`。",
        ],
        input_p=ref("render_mod") + " 的 srcdoc/沙箱函数与 `fe_types` 模型",
        output_p=["`web/src/components/compare/CodeEditor.tsx`", "`web/src/components/compare/LeftPanel.tsx`", "`web/src/components/compare/RightPanel.tsx`", "`web/src/components/compare/panels.test.tsx`"],
        target_stage="URL 最小工作台壳组装与后续覆盖层集成",
        verifs=[
            ("`CodeEditor` 懒加载与卸载 `destroy` 不引未声明依赖", "必验（L1 技术）", "`rg` 扫描 `CodeEditor.tsx` import 来源并挂载/更新/卸载组件检查实例销毁", "只 import package.json 已声明的 5 个 CodeMirror 子包或公开入口；卸载调用 `editorView.destroy()`，再次挂载无残留 DOM", "Agent（Vitest + 脚本扫描）"),
            ("左栏 `onlyInScope` 同源一致、置灰条件与沙箱切换销毁重建正确", "必验（L1 技术）", "在 jsdom 挂载 `<LeftPanel>` 切换 `onlyInScope`/`contentMode`/`markRemoved`/`pointSelectActive` props 读取 DOM 与 iframe 引用", "`onlyInScope` 开启且非点选时预览/源码输入等于 `convertedSourceHtml`；`raw-full` 无排除时置灰含说明；`sandbox` 从 `''` 变 `'allow-same-origin'` 时 iframe 元素节点更换且任何状态无 `allow-scripts`", "Agent（Vitest jsdom）"),
            ("右栏手改回调、dirty 徽标/重置与 `<iframe sandbox=''>` 预览安全", "必验（L2 功能）", "触发编辑回调、传 `isDirty=true` 点重置、查看预览 iframe 属性", "`isDirty=false` 时重置禁用，`true` 时可用且触发回调；渲染预览 iframe `sandbox` 严格 `''` 且 `srcdoc` 含消毒内容无 `<h2>title:`", "Agent（Vitest）"),
        ],
        gate="`tsc --noEmit`、`eslint .`、`vitest run` 全部 exit 0。",
        criteria=[
            "三个组件 props 纯受控、无业务规则硬编码与 `dangerouslySetInnerHTML`，边界清晰可独立测试。",
            "沙箱切换 React `key` 销毁重建与左栏同源展示经测试验证。",
        ],
        evid_dir="docs/test/evidence/M1/M1-5C-r1/",
        deps_keys=["render_mod", "fe_types"],
        order="URL 切片开发窗口第 14 个任务（排在 controller 任务之后）。",
        block_next="前置 T-019 未完成前不启动（按编号顺序） / 启动第一步：核实 CodeMirror 子包导出并实现 `CodeEditor.tsx`。",
        modules=["工作台 UI 与设计基线", "核心渲染与消毒"],
    )

    out["url_shell_ui"] = make_task(
        key="url_shell_ui", stage="5C", slice_label="URL 最小工作台壳",
        name="URL 输入面板、基础反馈与最小工作台壳组装（支撑 URL 切片早期真实验证）",
        scope="实现 URL 输入面板（编码/内网开关/取消）、基础健康徽标与警告/错误条、三档与锁定基础展示、简洁粘贴框与最小 `WorkbenchPage` 接线",
        impact_short="`web/src/components/input/UrlInputPanel.tsx`、`components/feedback/` 基础组件、`views/WorkbenchPage.tsx`、`App.tsx`、`main.tsx`",
        goal="交付可在浏览器中运行的最小但真实的 URL 转换工作台壳（默认接真实 `httpAdapter`），用于紧接着做 URL 切片真实链路早期验证。",
        in_scope=[
            "`UrlInputPanel.tsx`：URL 输入框（Enter 提交）、编码下拉（自动识别/`utf-8`/`gbk`/`gb18030`/`big5`/`gb2312` 映射契约值）、`allowPrivate` 复选框与常驻安全说明（默认不勾选，刷新不持久化）、主按钮“解析并转换”与加载中变为“取消”（重复点击由按钮禁用与控制器双保险拦截）",
            "`components/feedback/` 基础组件：`HealthBadge`（绿点/红点与“重新检测”点击回调）与基础 `AlertStack`（错误条常驻显示原因、`requestId`（非空时）与建议动作且**保留上次成功结果**；琥珀警告条显示 `message` 列表，支持 `switch-to-file` 动作回调切换到文件页占位提示）",
            "基础工具区（轻量内联于壳内，后续由完整工具栏替换升级）：内容模式三档分段 `智能正文`/`全文去噪`/`原始全文`（默认 `smart`）、`includeSelector` 非空时显示锁定提示文本与解除按钮、简洁粘贴 textarea + “转换粘贴 HTML”按钮与可选基准 URL 输入（用于验证后端离线降级）",
            "`views/WorkbenchPage.tsx` + `App.tsx` + `main.tsx`：通过 React Context 提供 `state: SessionState` 与 `controller: SessionController`（`useReducer(sessionReducer)` + `createSessionController`），`controller` 的 `deps.api` **默认注入 `httpAdapter`**（真实后端接口），启动时 `loadPrefs` 恢复白名单偏好（若 `wasReset` 为 true 显示一次性轻提示）并启动 `controller.startHealthPolling()`（卸载时 `dispose`/`stopHealthPolling`）；挂载已有的 `UrlInputPanel`、基础反馈条、三档工具条、`LeftPanel` 与 `RightPanel`；文件上传页签显示“文件导入完整功能将在后续任务接入”的临时占位（**仅作为最小壳过渡，5C 完整组装任务 T-032 会替换为完整文件面板**）",
        ],
        out_scope=[
            "不在壳内硬编码业务规则或直接修改 `SessionState`（事件只调 `controller` 方法）",
            "默认运行注入真实 `httpAdapter`（不强制 Mock），单测仍可通过 Context 注入 `mockAdapter`/fake controller 测试",
        ],
        impact_ui="上述 6～7 个 TSX 入口文件与 Tailwind 入口 `web/src/styles/index.css`（`@import 'tailwindcss';` 与 `@theme` token 映射）",
        impact_api="默认经 `httpAdapter` 调 `/api/v1/fetch` 与 `/api/v1/health`（开发态走 Vite `/api` 代理到 `18080`）",
        impact_data="`localStorage` 仅经 `prefs` 白名单读写",
        collab="组装 " + ref("controller") + "、" + ref("reducer_prefs") + " 与 " + ref("base_compare_ui") + "，供紧随其后的 URL 切片早期真实链路验证任务直接在浏览器使用。",
        impl=[
            "根容器挂载 Context Provider，确保 `sessionController` 实例在组件生命周期内单例（`useMemo`/`useRef` 创建一次，`useEffect` cleanup 调 `dispose`）。",
            "保持 `WorkbenchPage` 内部结构模块化，后续任务只替换局部面板与补装弹窗，不需要推翻重写 Context/Provider 骨架。",
        ],
        api_ref="[api-contract.md](../../../tech/api-contract.md) 5.2/5.3 节接口与错误体契约",
        arch_ref="[tech-arch.md](../../../tech/tech-arch.md) 2.5 节链路 A 与 15.2 节全局零 `dangerouslySetInnerHTML`",
        steps=[
            "编写 `src/styles/index.css`（Tailwind v4 入口与 token 映射）与 `UrlInputPanel`、`HealthBadge`、基础 `AlertStack`。",
            "实现 `WorkbenchPage.tsx` 最小组装与 `App.tsx`/`main.tsx`（Context 注入 `httpAdapter` 与 controller，加载 `prefs` 与 5s 健康轮询生命周期）。",
            "编写 Vitest 组件测试（注入 fake controller/Mock adapter）验证默认激活 URL/智能正文/在线链接、loading 时按钮变取消、错误显示不清空结果、三档切换回调；运行 `tsc`/`eslint`/`vitest`/`vite build` 确认可构建且首屏产物无 CDN。",
        ],
        input_p=ref("base_compare_ui") + " 面板组件与 " + ref("controller") + " 控制器",
        output_p=["`web/src/styles/index.css`", "`web/src/components/input/UrlInputPanel.tsx`", "`web/src/components/feedback/HealthBadge.tsx`", "`web/src/components/feedback/AlertStack.tsx`", "`web/src/views/WorkbenchPage.tsx`", "`web/src/App.tsx`", "`web/src/main.tsx`", "`web/src/views/workbenchShell.test.tsx`"],
        target_stage="URL 切片早期真实链路验证任务 " + ref("url_early_check"),
        verifs=[
            ("最小工作台壳可编译构建、默认注入真实适配器且静态检查全绿", "必验（L1 技术）", "运行 `pnpm --dir web build`、`tsc`、`eslint`、`vitest`，脚本扫描 `App.tsx` 默认依赖注入与 `dangerouslySetInnerHTML`", "构建成功生成 `web/dist` 与 manifest；默认 `api` 注入为 `httpAdapter`（真实接口）；全局零 `dangerouslySetInnerHTML`、产物无外部 CDN", "Agent（命令行 + 静态扫描）"),
            ("URL 输入、三档切换、加载取消与错误保留旧结果组件交互正确", "必验（L2 功能）", "在 jsdom 用 fake controller/Mock 渲染 `WorkbenchPage` 触发 Enter、点三档、loading 点取消与错误回执", "URL 非空提交触发 `submitUrl`；三档切换触发 `updateSettings`；loading 主按钮显示取消并触发 `cancelCurrentLoad`；错误条显示原因且原 Markdown 未被清空", "Agent（Vitest + `act`）"),
        ],
        gate="前端 `tsc --noEmit`、`eslint .`、`vitest run`、`vite build` 全部 exit 0。",
        criteria=[
            "最小工作台壳默认通过真实 `httpAdapter` 请求后端 `/fetch` 与 `/health`，UI 受控于 `SessionState`。",
            "编码/内网开关/取消/三档/离线粘贴入口齐备，编译与组件测试全绿，可立即支撑真实链路验证。",
        ],
        evid_dir="docs/test/evidence/M1/M1-5C-r1/",
        deps_keys=["base_compare_ui", "controller", "fe_init"],
        order="URL 切片开发窗口前端段收口任务（第 15 个前端任务）；完成后紧接着执行后端 URL 安全链路 4 个任务，再做真实链路验证。",
        block_next="前置 T-020 与 T-019 未完成前不启动 / 启动第一步：编写 `styles/index.css` 与 `UrlInputPanel.tsx`。",
        modules=["工作台 UI 与设计基线", "会话状态与请求"],
    )
    return out
