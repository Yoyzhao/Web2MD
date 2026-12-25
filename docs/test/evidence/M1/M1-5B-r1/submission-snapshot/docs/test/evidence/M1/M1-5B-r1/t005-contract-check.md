# T-005 共享契约 v1.2 一致性核对报告

- 执行时间：2026-12-25 01:04:25（UTC+8）
- 总结论：全部通过（ALL PASS）
- v1.1 原件 SHA256：`33157a2327ce478431c3fec1ae1d70382d73a61359a42f06322faeb1829cfee1`（与预期一致：`True`）
- 第 1～5 节 + 数据字典 + 末尾注记整段文本：行数 v1.1 为 607、v1.2 为 607，逐行逐字完全一致：`True`（SHA256 `8f648162b162f22307991134bfa488550677529060e16296fbc98846a5706c21`）
- 数据字典：166 行数据、8 列规范 `True`、行键唯一 `True`、实体字段数完全吻合 `True`
- 契约生效表述：`api-contract.md` 头部版本已升 `v1.2`，明确第 6 节随 `M1-5B-r1` 提交候选、经用户验收通过后正式生效（未提前宣称已验收）

## 1. 基线零改动与 8 列规范核对（必验行 1）

| 检查项 | 结果 |
|---|---|
| `v11BackupShaMatchesExpected` | 通过 |
| `sections1to5AllLinesZeroDiffInOrder` | 通过 |
| `dataDictionary166RowsExactEqual` | 通过 |
| `dataDictionaryAll8Columns` | 通过 |
| `dataDictionaryRowKeysUnique166` | 通过 |
| `entityFieldCountsMatchExpected` | 通过 |
| `headerOnlyVersionDateEffectiveChanged` | 通过 |
| `versionIsV12AndDateUpdated` | 通过 |
| `section6NotClaimedAlreadyAccepted` | 通过 |
| `officialStrictCheckExit0` | 通过 |
| `sec6TableColumnCountsConsistent` | 通过 |
| `prdFrozenShaUnchanged` | 通过 |

头部统一 diff（仅版本、日期、生效依据与新增 v1.2 修订说明行变化）：

```diff
--- v1.1-header
+++ v1.2-header
@@ -1,14 +1,15 @@
 # API 契约与数据字典 — Web2MD
 
-- 版本：`v1.1`（步骤 3 评审整改修订基线；接口路径、字段与错误码结构不变，随 `M1-3-r2` 同步生效基线）
-- 日期：2026-12-24
+- 版本：`v1.2`（5B 字段级细化提交候选：第 1～5 节与数据字典保持 `v1.1` 已验收基线零改动，新增第 6 节随 `M1-5B-r1` 提交用户验收，验收通过后正式生效）
+- 日期：2026-12-25
 - 关联需求基线：[PRD v0.7（已定稿冻结）](../prd/prd.md) 第 4 章、第 5 章与 P0-1/P0-2/P0-5/P0-7/P0-9/P0-10
 - 关联文档：[技术架构](tech-arch.md)、[开发环境信息](../info/dev/dev-info.md)、[项目规则](../rules/project-rules.md)
 - 适用范围：Web2MD M1 后端 `/api/v1` 全部 HTTP 接口、统一错误模型、安全响应头、跨域/超时/幂等/取消/兼容约定、前后端共享核心类型与数据字典
 - 文档生命周期状态：活跃
-- 生效依据：已于 2026-12-24 随 [M1-3-r2](../plan/project-progress.md#m1-3-r2) 经用户明确验收通过正式生效（全局契约与数据字典基线 v1.1）
+- 生效依据：第 1～5 节与数据字典已于 2026-12-24 随 [M1-3-r2](../plan/project-progress.md#m1-3-r2) 经用户明确验收通过正式生效（全局契约与数据字典基线 v1.1，本版原样保留）；新增第 6 节为步骤 5B（`T-005`）字段级细化候选，随 `M1-5B-r1` 提交用户验收，**经用户验收通过后正式生效**（验收前正式生效基线仍为 v1.1）
 - 阶段与验收状态：统一引用 [project-progress.md](../plan/project-progress.md)，本文档不另建验收状态字段
 - 修订说明（2026-12-24）：本轮随架构评审 `M1-3-r2` 更新生效验收锚点与版本号；`P0` 接口路径、HTTP 方法、字段定义与错误码体系未发生语义变更（评审修复集中在浏览器内部流水线规则与预览 `srcdoc` 构造，不涉及后端 API 结构）。
+- 修订说明（2026-12-25，v1.2 提交候选）：仅在文末新增第 6 节「5B 字段级契约细化与冻结记录」并更新头部版本/日期/生效说明；第 1～5 节全部规则与表格、数据字典既有 166 行零删改（修改前后文本 diff 脚本证明），不改变 `/api/v1`、camelCase、错误封装、`allowPrivate` 单次模型与封闭错误码体系，不触发步骤 3 回退条件。
 
 ---
 
```

## 2. 封闭集合映射覆盖率核对（必验行 2）

| 集合 | 契约提取数 | 第 6 节映射数 | 对称差 | 结论 |
|---|---|---|---|---|
| 第 3 节整体错误码 | 28 | 28 | [] | 通过 |
| 图片单项补充码 | 7 | 7 | [] | 通过 |
| 35 码并集（整体与单项无重叠） | 35 | 35 | [] | 通过 |
| `WarningItem.code` | 9 | 9 | [] | 通过 |
| `QualityWarning.code` | 12 | 12 | [] | 通过 |
| `QualityWarning.action` | 5 | 5 | [] | 通过 |

`QualityWarning` 每个 code 对应唯一 `action` 且与任务卡冻结映射逐条相等：

```json
{
  "LOGIN_WALL_SUSPECTED": "switch-to-file",
  "TRUNCATED_SUSPECTED": "switch-to-file",
  "PAGINATION_PARTIAL": "switch-to-file",
  "SMART_FALLBACK": "view-original",
  "NON_WHITELIST_IFRAMES_REMOVED": null,
  "LOCK_TARGET_LOST": "unlock",
  "INVALID_SELECTOR": "clear-invalid-selectors",
  "EXCLUDE_ROOT_SKIPPED": "clear-invalid-selectors",
  "IMAGE_CANDIDATES_TRUNCATED": null,
  "LARGE_HTML_PERFORMANCE": null,
  "PLAIN_TEXT_PASTE": null,
  "SELECTION_EMPTY": null
}
```

## 3. 序列化方向与 requestId 类型断言（必验行 3）

| 检查项 | 结果 |
|---|---|
| `requestExtraForbid` | 通过 |
| `responseStripWithoutStrict` | 通过 |
| `exactClientParseFailureMessage` | 通过 |
| `errorBodyRequestIdRequiredNonEmptyString` | 通过 |
| `apiErrorRequestIdStringOrNullTs` | 通过 |
| `nullableVsOptionalDistinction` | 通过 |
| `baseUrlTitleCharsetRulesUnique` | 通过 |
| `imageSourceRefKeyUnified` | 通过 |
| `gb2312AliasPresent` | 通过 |
| `gbkCodecHonestGb18030` | 通过 |
| `emptyFile400AndReason` | 通过 |
| `invalidParams422Issues` | 通过 |
| `noGlobalCodeToStatusOverride` | 通过 |
| `limit10485760` | 通过 |
| `responseStripRule` | 通过 |
| `requestForbidRule` | 通过 |
| `exactParseFailurePrompt` | 通过 |
| `errorBodyRequestIdRequiredString` | 通过 |
| `apiErrorRequestIdTsLiteral` | 通过 |
| `apiErrorNullableScenariosExplicit` | 通过 |
| `cancelExactContractText` | 通过 |
| `switchToFileFixedText` | 通过 |
| `exposeHeadersAlreadyConfigured` | 通过 |
| `nullableVsOptionalTable` | 通过 |
| `baseUrlAndTitleRules` | 通过 |
| `pasteCharsetUtf8` | 通过 |
| `imageSourceRefKeyErrata` | 通过 |

## 4. 上游口径闭环索引（全部写入第 6 节，未改第 1～5 节原文）

- `INVALID_PARAMS`：0 字节空文件 HTTP 400（`details.reason='EMPTY_FILE'`、`byteSize: 0`、精确文案「上传的文件为空（0 字节）」） vs 其余参数错误 HTTP 422（`details.issues: [{path, message}]`）；后端以 `DomainError.http_status` 为准，禁止全局 `code→status` 单值覆盖。
- `gb2312` 别名归一 `gb18030`，`gbk` 亦用 `gb18030` 超集解码并如实返回 `charset='gb18030'`；`title` 缺失为 `null`（`.nullable()` 非 `.optional()`）；`FetchResponse.baseUrl === finalUrl`、`FileParseResponse.baseUrl` 无值为 `""`；粘贴 `SourceDocument.charset` 恒 `'utf-8'`。
- 包内单资源 >`10485760` 字节跳过登记且不中断整包，并入 `LOCAL_RELATIVE_RESOURCE_UNMAPPED`（`details.count` 按未映射 `<img>` 节点数精确公式、`skippedOversizeCount`、`limitBytes=10485760`、二值 `reason`）。
- `PAYLOAD_TOO_LARGE` 单张图片翻译为 `IMAGE_TOO_LARGE`；`BATCH_BYTES_LIMIT_REACHED`/`BATCH_DEADLINE_EXCEEDED` 为 `status='failed'` 且计入 `summary.skipped`（绝不返回 `status='skipped'`）。
- `ImageSourceRef` 属性键名统一 `key`（5.4 散文 `ref` 为早期示意，不改原行）；`tech-arch` mermaid `ConversionResult` 漏画 `warnings` 以字典 9 字段为准；`pendingPointCommit` 统一 `pendingPointDraft`；CORS 2.3 已配 `expose_headers=["X-Request-Id"]` 无需补改。
