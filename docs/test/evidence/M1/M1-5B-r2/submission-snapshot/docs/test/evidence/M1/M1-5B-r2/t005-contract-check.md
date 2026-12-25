# T-005 共享契约 v1.2 一致性核对报告（M1-5B-r2 复核修订版）

- 执行时间：2026-12-25 10:08:43（UTC+8）
- 总结论：**全部通过（ALL PASS）**
- v1.1 基线来源：`git show HEAD:docs/tech/api-contract.md`（LF 原始字节 SHA256 `e65fde01ccaf7398def6c9015624dd260172e67cc40d839de0edecf6772bc53a`；归一 CRLF 后与 v1.1 原 SHA `33157a2327ce478431c3fec1ae1d70382d73a61359a42f06322faeb1829cfee1` 一致：`True`）
- 第 1～5 节 + 数据字典 + 注记逐行零删改：`True`（607 行）；数据字典 166 行全 8 列、行键唯一、实体字段数吻合：`True`
- 官方 `check_project_docs.py --strict` 联动 exit code：`0`，汇总 `汇总：0 个错误，0 个警告；校验通过`

## 1. 必验三行核对结果

| 必验行 | 通过项数 / 总数 | 未通过项 |
|---|---|---|
| 行 1（基线 diff 与 8 列规范） | 12/12 | [] |
| 行 2（错误码/警告/action 集合覆盖） | 11/11 | [] |
| 行 3（校验方向与 requestId 规则） | 8/8 | [] |

## 2. M1-5B-r2 复核修订专项核对（R-3、R-4、R-6）

| 检查项 | 结果 |
|---|---|
| `recoveryAction11KeySetEquals645` | 通过 |
| `recoveryActionCol6Equals645SymmetricDiffEmpty` | 通过 |
| `detailsCol7KeysAllCoveredIn623` | 通过 |
| `uiSourceIsClosedFourValues` | 通过 |
| `uiKeyExamplePrefixesAllInSourceSet` | 通过 |
| `recoveryActionsFieldAndInterfaceDefined` | 通过 |
| `actionAndRecoveryMutexExplicit` | 通过 |
| `warningLifecycleTwoRulesExplicit` | 通过 |
| `hasUserInfoFunctionDefinedInTsBlock` | 通过 |
| `hasUserInfoNodeRealExecutionPass` | 通过 |
| `noR1DraftTyposInSec6` | 通过 |
| `noR1DraftTyposInDesignSpec` | 通过 |

- 6.3.1 恢复动作列 key 并集（11 个）与 6.4.5 封闭表（11 个）对称差：`[]`
- 6.3.1 details 键列未在 6.2.3 声明的键：`[]`
- `hasUserInfo` Node 真实执行结果：`[False, True, True, True, False]`（预期 `[false, true, true, true, false]`）
