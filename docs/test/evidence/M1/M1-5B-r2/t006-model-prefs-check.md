# T-006 前端模型、`PrefsSchema` 白黑名单与接口冻结核对报告

- 执行时间：2026-12-25 10:08:45（UTC+8）
- 总结论：**全部通过（ALL PASS）**

## 1. 核心实体字段集合对称差核对（对照 `api-contract.md` 数据字典）

| 实体 | 数据字典字段数 | 规格表行数 | 对称差 | 重复项 | 结论 |
|---|---|---|---|---|---|
| `ConversionResult` | 9 | 9 | `[]` | False | 通过 |
| `ImageAsset` | 12 | 12 | `[]` | False | 通过 |
| `RemovedRegion` | 4 | 4 | `[]` | False | 通过 |
| `FunnelMetrics` | 6 | 6 | `[]` | False | 通过 |
| `ImageItemResult` | 11 | 11 | `[]` | False | 通过 |

`manualBackup` 归属核对（必须在 `SessionState` 顶层、可空 `string` 且不在 `ConversionResult` 内）：

| 检查项 | 结果 |
|---|---|
| `manualBackupInSessionStateTopLevel` | 通过 |
| `manualBackupTypeNullableString` | 通过 |
| `manualBackupNotInConversionResult` | 通过 |
| `manualBackupLifecycleDocumented` | 通过 |

## 2. `PrefsSchema` 白黑名单核对（对照 `tech-arch.md` 8.3）

- 从 `tech-arch.md` 8.3 提取允许键数：**28**（24 转换键 + 4 UI 键）
- `design-spec.md` 白名单表键数：**28**，与 8.3 对称差：`[]`

| 检查项 | 结果 |
|---|---|
| `archWhitelistCount28` | 通过 |
| `whiteTableRowCount28NoDuplicates` | 通过 |
| `whiteVsTechArch83SymmetricDiffEmpty` | 通过 |
| `whiteVsBlackIntersectionEmpty` | 通过 |
| `allSixNamedBlackInBlackTable` | 通过 |
| `allSixNamedBlackAbsentFromWhite` | 通过 |
| `requiredKeysAllInWhite` | 通过 |
| `strictSchemaInCodeBlock` | 通过 |
| `storageKeyExact` | 通过 |
| `loadPrefsSafeParseAndResetToastText` | 通过 |
| `savePrefsExplicitPickNoSpread` | 通过 |
| `rightViewEnumAndDomMapping` | 通过 |

## 3. 其他冻结接口断言（`ImageSourceRef`、沙箱 8 组合、`buildPreviewSrcdoc`、点选签名、`CodeEditor`）

| 分组 | 检查项 | 结果 |
|---|---|---|
| `imageSourceRef` | `interfaceHasKeyString` | 通过 |
| `imageSourceRef` | `interfaceHasNoRefField` | 通过 |
| `imageSourceRef` | `typeUnionHasThreeValues` | 通过 |
| `imageSourceRef` | `dataUriStoreMapDeclared` | 通过 |
| `sandboxTruthTableAndRedLine` | `eightCombosPresent` | 通过 |
| `sandboxTruthTableAndRedLine` | `allTruthRowsMatchFormulaAndPrefix` | 通过 |
| `sandboxTruthTableAndRedLine` | `resolvePreviewSandboxSignaturePresent` | 通过 |
| `sandboxTruthTableAndRedLine` | `zeroForbiddenScriptLiteralInWholeDesignSpec` | 通过 |
| `sandboxTruthTableAndRedLine` | `rightPreviewStrictSandboxEmptyDocumented` | 通过 |
| `buildPreviewSrcdoc` | `buildPreviewSrcdocSignature` | 通过 |
| `buildPreviewSrcdoc` | `stepOrderMetaFirstBaseSecond` | 通过 |
| `buildPreviewSrcdoc` | `metaHttpEquivAndOnAttrsRemoved` | 通过 |
| `buildPreviewSrcdoc` | `cspContentExact` | 通过 |
| `buildPreviewSrcdoc` | `anchorAttributesStrippedAndPreserved` | 通过 |
| `buildPreviewSrcdoc` | `previewUrlAbsoluteReplacement` | 通过 |
| `buildPreviewSrcdoc` | `doctypeOuterHtmlSerialize` | 通过 |
| `pickerInterfaces` | `threeSignaturesExactMatchTechArch` | 通过 |
| `pickerInterfaces` | `overlayBoxInterfaceDefined` | 通过 |
| `pickerInterfaces` | `pickerOverlayAndOverlayManagerBoundary` | 通过 |
| `pickerInterfaces` | `cleanupsLifecycleContract` | 通过 |
| `pickerInterfaces` | `uidNumericStringRule` | 通过 |
| `pickerInterfaces` | `pendingPointDraftUnifiedName` | 通过 |
| `codeEditorInterface` | `propsInterfaceComplete` | 通过 |
| `codeEditorInterface` | `languageUnionExact` | 通过 |
| `codeEditorInterface` | `all5ApprovedDynamicPackagesListed` | 通过 |
| `codeEditorInterface` | `noUnapprovedDynamicImportOutsideProhibition` | 通过 |
| `codeEditorInterface` | `lazyLoadedInUseEffectAndDestroyed` | 通过 |
| `codeEditorInterface` | `noTopLevelStaticImport` | 通过 |
| `codeEditorInterface` | `controlledSyncAvoidCursorJump` | 通过 |
| `codeEditorInterface` | `leftHtmlReadOnlyAndRightMarkdownOnChange` | 通过 |
| `codeEditorInterface` | `renderPreviewNotCodeEditorAndStrictSandbox` | 通过 |

- 官方 `check_project_docs.py --strict` 联动结果：exit code `0`（通过），汇总 `汇总：0 个错误，0 个警告；校验通过`
