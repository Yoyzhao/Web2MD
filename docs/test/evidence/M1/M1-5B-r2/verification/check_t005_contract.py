# -*- coding: utf-8 -*-
"""T-005 共享契约一致性核对：1～5 节与数据字典 166 行零改动、封闭集合对称差、序列化/requestId 规则断言。"""
import difflib
import hashlib
import json
import os
import re
import subprocess
import sys
from datetime import datetime
from pathlib import Path

HERE = Path(__file__).resolve().parent
OUT_DIR = HERE.parent
REPO = Path(__file__).resolve().parents[6]
CONTRACT = REPO / "docs" / "tech" / "api-contract.md"
BACKUP = Path(os.environ["TEMP"]) / "api-contract-v1.1-before.md"
EXPECTED_V11_SHA = "33157a2327ce478431c3fec1ae1d70382d73a61359a42f06322faeb1829cfee1"
EXPECTED_PRD_SHA = "5d0668b3a0d640a84784837504ef084030889c73afe8d6b05cdfb20b0e0fc480"


def split_md_row(line):
    # 按未转义 | 分割
    s = line.strip()
    if s.startswith("|"):
        s = s[1:]
    if s.endswith("|"):
        s = s[:-1]
    return [c.strip() for c in re.split(r"(?<!\\)\|", s)]


def next_table_after(lines, heading_prefix):
    idx = next(i for i, l in enumerate(lines) if l.startswith(heading_prefix))
    j = idx + 1
    while j < len(lines) and not lines[j].startswith("|"):
        if lines[j].startswith("#"):
            raise AssertionError("未在标题后找到表格：" + heading_prefix)
        j += 1
    header = split_md_row(lines[j])
    rows = []
    k = j + 2
    while k < len(lines) and lines[k].startswith("|"):
        rows.append(split_md_row(lines[k]))
        k += 1
    return header, rows


def first_col_codes(rows):
    out = []
    for r in rows:
        m = re.fullmatch(r"`([^`]+)`", r[0])
        if m:
            out.append(m.group(1))
    return out


def enum_backticks(dd_rows, entity, field):
    row = next(c for c in dd_rows if c[0] == entity and c[1] == field)
    # 数据字典第 6 列按 " / " 分隔枚举候选，括号说明内可能含反引号按钮文案（如 `改用网页文件导入`），只取每候选段首个反引号值
    out = []
    for part in re.split(r"\s*/\s*", row[5]):
        m = re.search(r"`([^`]+)`", part)
        if m:
            out.append(m.group(1))
    return out


def main():
    # v1.1 权威基线直接从 Git HEAD（5B 启动前提交 cd1573b）提取（绝不修改历史），Git 内为 LF 存储，归一为 CRLF 还原原始工作区字节
    v11_git_lf_bytes = subprocess.run(["git", "show", "HEAD:docs/tech/api-contract.md"], cwd=str(REPO), capture_output=True, check=True).stdout
    v11_git_lf_sha = hashlib.sha256(v11_git_lf_bytes).hexdigest()
    v11_bytes = v11_git_lf_bytes.replace(b"\r\n", b"\n").replace(b"\n", b"\r\n")
    v11_sha = hashlib.sha256(v11_bytes).hexdigest()
    v11_text = v11_bytes.decode("utf-8")
    v12_text = CONTRACT.read_text(encoding="utf-8")

    nl = "\r\n" if "\r\n" in v12_text else "\n"
    v11_lines = v11_text.replace("\r\n", "\n").split("\n")
    v12_lines = v12_text.replace("\r\n", "\n").split("\n")

    h1_idx11 = next(i for i, l in enumerate(v11_lines) if l.startswith("## 1. "))
    h1_idx12 = next(i for i, l in enumerate(v12_lines) if l.startswith("## 1. "))
    h6_idx12 = next(i for i, l in enumerate(v12_lines) if l.startswith("## 6. "))

    v11_header = v11_lines[:h1_idx11]
    v12_header = v12_lines[:h1_idx12]
    v11_body = v11_lines[h1_idx11:]

    v12_body_segment = v12_lines[h1_idx12:h6_idx12]
    # 去掉第 6 节前新增的分隔线 --- 与其相邻空行后比对
    while v12_body_segment and v12_body_segment[-1] in ("", "---"):
        v12_body_segment.pop()
    while v11_body and v11_body[-1] == "":
        # v1.1 文件末尾换行符导致的空元素对齐
        v11_body.pop()

    body_identical = v12_body_segment == v11_body

    # 头部 diff：只允许版本、日期、生效依据行修改及追加 2026-12-25 修订说明行
    v11_header_core = [l for l in v11_header if not (
        l.startswith("- 版本：") or l.startswith("- 日期：") or l.startswith("- 生效依据：")
    )]
    v12_header_core = [l for l in v12_header if not (
        l.startswith("- 版本：") or l.startswith("- 日期：") or l.startswith("- 生效依据：")
    ) and not l.startswith("- 修订说明（2026-12-25")]
    header_core_preserved = v11_header_core == v12_header_core
    v12_version_ok = any(l.startswith("- 版本：`v1.2`") for l in v12_header)
    v12_date_ok = "- 日期：2026-12-25" in v12_header
    v12_pending_effective_honest = "验收通过后正式生效" in "\n".join(v12_header) and "提交候选" in v12_header[2]
    header_unified_diff = list(difflib.unified_diff(v11_header, v12_header, fromfile="v1.1-header", tofile="v1.2-header", lineterm=""))

    # 数据字典解析
    dd_header11 = next(i for i, l in enumerate(v11_lines) if l.startswith("| 实体/接口 | 字段 | 字段含义 | 类型 |"))
    dd_header12 = next(i for i, l in enumerate(v12_lines) if l.startswith("| 实体/接口 | 字段 | 字段含义 | 类型 |"))
    dd11 = []
    for l in v11_lines[dd_header11 + 2:]:
        if not l.startswith("|"):
            break
        dd11.append(split_md_row(l))
    dd12 = []
    for l in v12_lines[dd_header12 + 2:]:
        if not l.startswith("|"):
            break
        dd12.append(split_md_row(l))
    dd_zero_diff = dd11 == dd12
    dd_8col_all = all(len(r) == 8 for r in dd12)
    dd_keys_unique = len({(r[0], r[1]) for r in dd12}) == len(dd12) == 166
    entity_counts = {}
    for r in dd12:
        entity_counts[r[0]] = entity_counts.get(r[0], 0) + 1
    expected_entity_counts = {
        "ErrorBody": 5, "HealthResponse": 3, "FetchRequest": 3, "WarningItem": 3, "FetchResponse": 7,
        "EmbeddedResource": 7, "FileParseResponse": 8, "ImageDownloadItem": 5, "ImageDownloadRequest": 3,
        "ImageItemResult": 11, "ImageBatchSummary": 4, "ImageBatchResponse": 3, "SourceDocument": 11,
        "ConversionSettings": 28, "ConversionResult": 9, "FunnelMetrics": 6, "StructureCounts": 5,
        "RemovedRegion": 4, "SourceMeta": 5, "QualityWarning": 3, "ImageAsset": 12, "ExportArtifact": 9,
        "TempResourceRecord": 12,
    }

    # 提取基线集合（从 1～5 节与数据字典，不读第 6 节）
    sec3_lines = v12_lines[next(i for i, l in enumerate(v12_lines) if l.startswith("## 3. ")):dd_header12]
    main_codes = {}
    supp_codes = []
    in_supp = False
    for l in sec3_lines:
        if l.startswith("### 图片单项"):
            in_supp = True
            continue
        if l.startswith("## ") or l.startswith("> **单项汇总"):
            if l.startswith("## "):
                in_supp = False
        if not l.startswith("|"):
            continue
        cols = split_md_row(l)
        if in_supp:
            m = re.fullmatch(r"`([A-Z0-9_]+)`", cols[0])
            if m:
                supp_codes.append(m.group(1))
        else:
            if len(cols) > 1 and re.fullmatch(r"`[A-Z0-9_]+`", cols[1]):
                main_codes[cols[1].strip("`")] = int(cols[0])

    wc_codes = enum_backticks(dd12, "WarningItem", "code")
    qw_codes = enum_backticks(dd12, "QualityWarning", "code")
    qw_actions = enum_backticks(dd12, "QualityWarning", "action")
    all35 = set(main_codes) | set(supp_codes)

    sec6_lines = v12_lines[h6_idx12:]
    h1_s, r1_s = next_table_after(sec6_lines, "#### 6.3.1 ")
    h2_s, r2_s = next_table_after(sec6_lines, "#### 6.3.2 ")
    h3_s, r3_s = next_table_after(sec6_lines, "#### 6.4.1 ")
    h4_s, r4_s = next_table_after(sec6_lines, "#### 6.4.2 ")
    h5_s, r5_s = next_table_after(sec6_lines, "#### 6.4.3 ")

    map_main = first_col_codes(r1_s)
    map_supp = first_col_codes(r2_s)
    map_wc = first_col_codes(r3_s)
    map_qw = first_col_codes(r4_s)
    map_actions = first_col_codes(r5_s)

    action_col_idx = h4_s.index("action 值")
    qw_action_per_code = {}
    for r in r4_s:
        m = re.fullmatch(r"`([^`]+)`", r[0])
        a = re.fullmatch(r"`([^`]+)`", r[action_col_idx])
        if m and a:
            qw_action_per_code[m.group(1)] = None if a.group(1) == "null" else a.group(1)

    expected_qw_action = {
        "LOGIN_WALL_SUSPECTED": "switch-to-file",
        "TRUNCATED_SUSPECTED": "switch-to-file",
        "PAGINATION_PARTIAL": "switch-to-file",
        "SMART_FALLBACK": "view-original",
        "NON_WHITELIST_IFRAMES_REMOVED": None,
        "LOCK_TARGET_LOST": "unlock",
        "INVALID_SELECTOR": "clear-invalid-selectors",
        "EXCLUDE_ROOT_SKIPPED": "clear-invalid-selectors",
        "IMAGE_CANDIDATES_TRUNCATED": None,
        "LARGE_HTML_PERFORMANCE": None,
        "PLAIN_TEXT_PASTE": None,
        "SELECTION_EMPTY": None,
    }

    sets_report = {
        "mainSection3Count": len(main_codes),
        "mainMapCount": len(map_main),
        "mainSymmetricDiff": sorted(set(main_codes) ^ set(map_main)),
        "suppSection3Count": len(supp_codes),
        "suppMapCount": len(map_supp),
        "suppSymmetricDiff": sorted(set(supp_codes) ^ set(map_supp)),
        "mainSuppOverlapInSection3": sorted(set(main_codes) & set(supp_codes)),
        "mainSuppOverlapInSec6": sorted(set(map_main) & set(map_supp)),
        "all35UnionSymmetricDiff": sorted(all35 ^ (set(map_main) | set(map_supp))),
        "warningItemExpectedCount": len(wc_codes),
        "warningItemMapCount": len(map_wc),
        "warningItemSymmetricDiff": sorted(set(wc_codes) ^ set(map_wc)),
        "qualityWarningExpectedCount": len(qw_codes),
        "qualityWarningMapCount": len(map_qw),
        "qualityWarningSymmetricDiff": sorted(set(qw_codes) ^ set(map_qw)),
        "actionExpected": qw_actions,
        "actionMapCount": len(map_actions),
        "actionSymmetricDiff": sorted(set(qw_actions) ^ set(map_actions)),
        "perCodeActionMismatches": [
            c for c, exp in expected_qw_action.items() if qw_action_per_code.get(c, "MISSING") != exp
        ],
        "allMainHttpDefaultMatchesSection3Note": main_codes.get("INVALID_PARAMS"),
    }

    # 第 6 节表格列数一致性（按未转义 | 分割）
    sec6_table_issues = []
    t = 0
    while t < len(sec6_lines):
        if sec6_lines[t].startswith("|"):
            hcols = split_md_row(sec6_lines[t])
            u = t + 2
            while u < len(sec6_lines) and sec6_lines[u].startswith("|"):
                rc = split_md_row(sec6_lines[u])
                if len(rc) != len(hcols):
                    sec6_table_issues.append({"lineOffset": u, "expected": len(hcols), "actual": len(rc), "text": sec6_lines[u][:90]})
                u += 1
            t = u
        else:
            t += 1

    sec6_raw = "\n".join(sec6_lines)
    sec6_norm = sec6_raw.replace("**", "").replace("`", "")
    sec6_no_ws = re.sub(r"\s+", "", sec6_norm)

    phrase_checks = {
        "gb2312AliasPresent": "gb2312" in sec6_raw and "gb18030" in sec6_raw,
        "gbkCodecHonestGb18030": "gbk" in sec6_raw and "超集" in sec6_raw and "如实返回" in sec6_norm,
        "emptyFile400AndReason": "EMPTY_FILE" in sec6_raw and "上传的文件为空（0 字节）" in sec6_raw and "400" in sec6_raw,
        "invalidParams422Issues": "422" in sec6_raw and "details.issues" in sec6_norm,
        "noGlobalCodeToStatusOverride": "禁止全局 code→status 单值映射" in sec6_norm and "DomainError.http_status" in sec6_norm.replace("DomainError.http_status", "DomainError.http_status") or "DomainError.http_status" in sec6_norm,
        "limit10485760": "10485760" in sec6_raw,
        "responseStripRule": "strip" in sec6_raw and "默认行为剥离" in sec6_norm and ".strict()" in sec6_raw,
        "requestForbidRule": 'extra="forbid"' in sec6_raw,
        "exactParseFailurePrompt": "后端响应格式异常或与当前页面版本不一致，请刷新页面重试" in sec6_raw,
        "errorBodyRequestIdRequiredString": "ErrorBody.error.requestId" in sec6_norm and "必填非空" in sec6_norm,
        "apiErrorRequestIdTsLiteral": re.search(r"requestId:\s*string\s*\|\s*null", sec6_raw) is not None,
        "apiErrorNullableScenariosExplicit": "主动取消" in sec6_norm and "客户端超时" in sec6_norm and "网络连接失败" in sec6_norm and "requestId" in sec6_norm and "null" in sec6_norm,
        "cancelExactContractText": "已取消：成功 X 项已引用本地文件，其余保留在线链接，可点重试继续" in sec6_raw,
        "switchToFileFixedText": "改用网页文件导入" in sec6_raw,
        "exposeHeadersAlreadyConfigured": 'expose_headers=["X-Request-Id"]' in sec6_raw and "已配置" in sec6_norm,
        "nullableVsOptionalTable": ".nullable()" in sec6_raw and ".optional()" in sec6_raw and "superRefine" in sec6_raw,
        "baseUrlAndTitleRules": "baseUrl === finalUrl" in sec6_norm.replace(" ", "") or "FetchResponse.baseUrl === FetchResponse.finalUrl" in sec6_norm,
        "pasteCharsetUtf8": "统一固定为 'utf-8'" in sec6_norm or "统一固定为 'utf-8'" in sec6_raw or "统一固定为'utf-8'" in sec6_no_ws,
        "imageSourceRefKeyErrata": "sourceRef" in sec6_raw and "键名统一为 key" in sec6_no_ws and "key" in sec6_raw,
    }
    # 修正上面两处可能受空格影响的判断（直接规范化无空白文本断言）
    phrase_checks["noGlobalCodeToStatusOverride"] = ("禁止全局code→status单值映射" in sec6_no_ws) and ("DomainError.http_status" in sec6_no_ws)
    phrase_checks["baseUrlAndTitleRules"] = ("FetchResponse.baseUrl===FetchResponse.finalUrl" in sec6_no_ws) and ("FileParseResponse.baseUrl" in sec6_no_ws)
    phrase_checks["pasteCharsetUtf8"] = ("统一固定为'utf-8'" in sec6_no_ws)
    phrase_checks["imageSourceRefKeyErrata"] = ("键名统一为key" in sec6_no_ws) and ("sourceRef" in sec6_raw)

    # PRD 冻结哈希不变
    prd_sha = hashlib.sha256((REPO / "docs" / "prd" / "prd.md").read_bytes()).hexdigest()

    # 官方 strict 在下方报告首次落盘后再运行（确保 index.md 链接的 t005 报告已存在于磁盘），先占位
    proc = None
    official_strict_ok = True

    row1_checks = {
        "v11BackupShaMatchesExpected": v11_sha == EXPECTED_V11_SHA,
        "sections1to5AllLinesZeroDiffInOrder": body_identical,
        "dataDictionary166RowsExactEqual": dd_zero_diff,
        "dataDictionaryAll8Columns": dd_8col_all,
        "dataDictionaryRowKeysUnique166": dd_keys_unique,
        "entityFieldCountsMatchExpected": entity_counts == expected_entity_counts,
        "headerOnlyVersionDateEffectiveChanged": header_core_preserved,
        "versionIsV12AndDateUpdated": v12_version_ok and v12_date_ok,
        "section6NotClaimedAlreadyAccepted": v12_pending_effective_honest,
        "officialStrictCheckExit0": official_strict_ok,
        "sec6TableColumnCountsConsistent": len(sec6_table_issues) == 0,
        "prdFrozenShaUnchanged": prd_sha == EXPECTED_PRD_SHA,
    }
    row2_checks = {
        "main28CountExact": len(main_codes) == 28 and len(map_main) == 28,
        "supp7CountExact": len(supp_codes) == 7 and len(map_supp) == 7,
        "all35UnionCoveredZeroDiff": len(all35) == 35 and not sets_report["all35UnionSymmetricDiff"],
        "noOverlapBetweenMainAndSuppMaps": not sets_report["mainSuppOverlapInSec6"],
        "warningItem9CoveredZeroDiff": len(wc_codes) == 9 and not sets_report["warningItemSymmetricDiff"],
        "qualityWarning12CoveredZeroDiff": len(qw_codes) == 12 and not sets_report["qualityWarningSymmetricDiff"],
        "action5CoveredZeroDiff": len(qw_actions) == 5 and not sets_report["actionSymmetricDiff"] and len(map_actions) == 5,
        "eachQualityWarningMapsExactUniqueAction": not sets_report["perCodeActionMismatches"],
        "gb2312AndEmptyFile400Documented": phrase_checks["gb2312AliasPresent"] and phrase_checks["emptyFile400AndReason"] and phrase_checks["invalidParams422Issues"],
        "noGlobalCodeStatusOverrideDocumented": phrase_checks["noGlobalCodeToStatusOverride"],
        "singleResourceLimit10485760Documented": phrase_checks["limit10485760"],
    }
    row3_checks = {
        "requestExtraForbid": phrase_checks["requestForbidRule"],
        "responseStripWithoutStrict": phrase_checks["responseStripRule"],
        "exactClientParseFailureMessage": phrase_checks["exactParseFailurePrompt"],
        "errorBodyRequestIdRequiredNonEmptyString": phrase_checks["errorBodyRequestIdRequiredString"],
        "apiErrorRequestIdStringOrNullTs": phrase_checks["apiErrorRequestIdTsLiteral"] and phrase_checks["apiErrorNullableScenariosExplicit"],
        "nullableVsOptionalDistinction": phrase_checks["nullableVsOptionalTable"],
        "baseUrlTitleCharsetRulesUnique": phrase_checks["baseUrlAndTitleRules"] and phrase_checks["pasteCharsetUtf8"] and phrase_checks["gbkCodecHonestGb18030"],
        "imageSourceRefKeyUnified": phrase_checks["imageSourceRefKeyErrata"],
    }

    # 持久保留 v1.1 比对元数据（即使之后删除临时备份文件，报告本身已含完整 hash 与 diff 证据）
    v11_body_sha256 = hashlib.sha256("\n".join(v11_body).encode("utf-8")).hexdigest()
    v12_body_sha256 = hashlib.sha256("\n".join(v12_body_segment).encode("utf-8")).hexdigest()
    dd_text_sha = hashlib.sha256("\n".join("\t".join(r) for r in dd12).encode("utf-8")).hexdigest()

    all_ok = all(row1_checks.values()) and all(row2_checks.values()) and all(row3_checks.values())

    report = {
        "taskId": "T-005",
        "contractVersion": "v1.2（提交候选，随 M1-5B-r2 验收后生效；M1-5B-r1 已失效备查）",
        "executedAt": datetime.now().strftime("%Y-%m-%d %H:%M:%S"),
        "v11SourceEvidence": {
            "originalSha256": v11_sha,
            "expectedSha256": EXPECTED_V11_SHA,
            "sha256Matches": v11_sha == EXPECTED_V11_SHA,
            "bodyLinesCount": len(v11_body),
            "bodyTextSha256": v11_body_sha256,
            "note": "v1.1 原件直接取自 git show HEAD:docs/tech/api-contract.md（LF 原始 SHA256 另记于 gitShowHeadLfSha256），行级文本不受 CRLF/LF 影响",
            "gitShowHeadLfSha256": v11_git_lf_sha,
        },
        "v12Comparison": {
            "sections1to5PlusDictLineCount": len(v12_body_segment),
            "sections1to5PlusDictSha256": v12_body_sha256,
            "dataDictionaryRowsSha256": dd_text_sha,
            "dataDictionaryRowCount": len(dd12),
            "entityFieldCounts": entity_counts,
            "headerUnifiedDiff": header_unified_diff,
            "sections1to5AddedLines": len(v12_body_segment) - len(v11_body),
            "sec6LineCount": len(sec6_lines),
        },
        "verificationTableResults": {
            "row1_baselineDiffAnd8Col": {"actualResult": row1_checks, "pass": all(row1_checks.values()), "officialStrictTail": (proc.stdout.strip().splitlines()[-5:] if proc else ["pending"]), "officialStrictStderrTail": (proc.stderr.strip()[-500:] if proc else "")},
            "row2_setsCoverage": {"actualResult": row2_checks, "pass": all(row2_checks.values()), "setComparisons": sets_report},
            "row3_serializationAndRequestId": {"actualResult": row3_checks, "pass": all(row3_checks.values())},
        },
        "phraseAndRuleAssertions": phrase_checks,
        "sec6TableColumnIssues": sec6_table_issues,
        "prdSha256Verified": prd_sha,
        "allPass": all_ok,
    }
    (OUT_DIR / "t005-contract-check.json").write_text(json.dumps(report, ensure_ascii=False, indent=2), encoding="utf-8")

    md = [
        "# T-005 共享契约 v1.2 一致性核对报告",
        "",
        f"- 执行时间：{report['executedAt']}（UTC+8）",
        f"- 总结论：{'全部通过（ALL PASS）' if all_ok else '存在未通过项（FAIL）'}",
        f"- v1.1 原件 SHA256：`{v11_sha}`（与预期一致：`{v11_sha == EXPECTED_V11_SHA}`）",
        f"- 第 1～5 节 + 数据字典 + 末尾注记整段文本：行数 v1.1 为 {len(v11_body)}、v1.2 为 {len(v12_body_segment)}，逐行逐字完全一致：`{body_identical}`（SHA256 `{v12_body_sha256}`）",
        f"- 数据字典：{len(dd12)} 行数据、8 列规范 `{dd_8col_all}`、行键唯一 `{dd_keys_unique}`、实体字段数完全吻合 `{entity_counts == expected_entity_counts}`",
        "- 契约生效表述：`api-contract.md` 头部版本已升 `v1.2`，明确第 6 节随 `M1-5B-r2` 提交候选、经用户验收通过后正式生效（未提前宣称已验收）",
        "",
        "## 1. 基线零改动与 8 列规范核对（必验行 1）",
        "",
        "| 检查项 | 结果 |",
        "|---|---|",
    ]
    for k, v in row1_checks.items():
        md.append(f"| `{k}` | {'通过' if v else '失败'} |")
    md += [
        "",
        "头部统一 diff（仅版本、日期、生效依据与新增 v1.2 修订说明行变化）：",
        "",
        "```diff",
        *header_unified_diff,
        "```",
        "",
        "## 2. 封闭集合映射覆盖率核对（必验行 2）",
        "",
        "| 集合 | 契约提取数 | 第 6 节映射数 | 对称差 | 结论 |",
        "|---|---|---|---|---|",
        f"| 第 3 节整体错误码 | {len(main_codes)} | {len(map_main)} | {sets_report['mainSymmetricDiff']} | {'通过' if not sets_report['mainSymmetricDiff'] and len(map_main) == 28 else '失败'} |",
        f"| 图片单项补充码 | {len(supp_codes)} | {len(map_supp)} | {sets_report['suppSymmetricDiff']} | {'通过' if not sets_report['suppSymmetricDiff'] and len(map_supp) == 7 else '失败'} |",
        f"| 35 码并集（整体与单项无重叠） | {len(all35)} | {len(set(map_main) | set(map_supp))} | {sets_report['all35UnionSymmetricDiff']} | {'通过' if not sets_report['all35UnionSymmetricDiff'] else '失败'} |",
        f"| `WarningItem.code` | {len(wc_codes)} | {len(map_wc)} | {sets_report['warningItemSymmetricDiff']} | {'通过' if not sets_report['warningItemSymmetricDiff'] else '失败'} |",
        f"| `QualityWarning.code` | {len(qw_codes)} | {len(map_qw)} | {sets_report['qualityWarningSymmetricDiff']} | {'通过' if not sets_report['qualityWarningSymmetricDiff'] else '失败'} |",
        f"| `QualityWarning.action` | {len(qw_actions)} | {len(map_actions)} | {sets_report['actionSymmetricDiff']} | {'通过' if not sets_report['actionSymmetricDiff'] and not sets_report['perCodeActionMismatches'] else '失败'} |",
        "",
        "`QualityWarning` 每个 code 对应唯一 `action` 且与任务卡冻结映射逐条相等：",
        "",
        "```json",
        json.dumps(qw_action_per_code, ensure_ascii=False, indent=2),
        "```",
        "",
        "## 3. 序列化方向与 requestId 类型断言（必验行 3）",
        "",
        "| 检查项 | 结果 |",
        "|---|---|",
    ]
    for k, v in {**row3_checks, **phrase_checks}.items():
        md.append(f"| `{k}` | {'通过' if v else '失败'} |")
    md += [
        "",
        "## 4. 上游口径闭环索引（全部写入第 6 节，未改第 1～5 节原文）",
        "",
        "- `INVALID_PARAMS`：0 字节空文件 HTTP 400（`details.reason='EMPTY_FILE'`、`byteSize: 0`、精确文案「上传的文件为空（0 字节）」） vs 其余参数错误 HTTP 422（`details.issues: [{path, message}]`）；后端以 `DomainError.http_status` 为准，禁止全局 `code→status` 单值覆盖。",
        "- `gb2312` 别名归一 `gb18030`，`gbk` 亦用 `gb18030` 超集解码并如实返回 `charset='gb18030'`；`title` 缺失为 `null`（`.nullable()` 非 `.optional()`）；`FetchResponse.baseUrl === finalUrl`、`FileParseResponse.baseUrl` 无值为 `\"\"`；粘贴 `SourceDocument.charset` 恒 `'utf-8'`。",
        "- 包内单资源 >`10485760` 字节跳过登记且不中断整包，并入 `LOCAL_RELATIVE_RESOURCE_UNMAPPED`（`details.count` 按未映射 `<img>` 节点数精确公式、`skippedOversizeCount`、`limitBytes=10485760`、二值 `reason`）。",
        "- `PAYLOAD_TOO_LARGE` 单张图片翻译为 `IMAGE_TOO_LARGE`；`BATCH_BYTES_LIMIT_REACHED`/`BATCH_DEADLINE_EXCEEDED` 为 `status='failed'` 且计入 `summary.skipped`（绝不返回 `status='skipped'`）。",
        "- `ImageSourceRef` 属性键名统一 `key`（5.4 散文 `ref` 为早期示意，不改原行）；`tech-arch` mermaid `ConversionResult` 漏画 `warnings` 以字典 9 字段为准；`pendingPointCommit` 统一 `pendingPointDraft`；CORS 2.3 已配 `expose_headers=[\"X-Request-Id\"]` 无需补改。",
    ]
    (OUT_DIR / "t005-contract-check.md").write_text("\n".join(md) + "\n", encoding="utf-8")


    # ==================== M1-5B-r2 复核修订追加核对 ====================
    # 1) 6.3.1 第 6 列所有反引号 token == 6.4.5 第一列 key 集合（封闭 11 键）
    i631 = next(i for i, l in enumerate(sec6_lines) if l.startswith("| 错误码 | 默认 HTTP"))
    col6_keys = set()
    u = i631 + 2
    while u < len(sec6_lines) and sec6_lines[u].startswith("|"):
        c6 = [c.strip() for c in sec6_lines[u].strip().strip("|").split("|")][5]
        col6_keys.update(re.findall(r"`([^`]+)`", c6))
        u += 1
    h645, r645 = next_table_after(sec6_lines, "#### 6.4.5 ")
    # 6.4.5 下的表紧跟在 TS 代码块和引言后，next_table_after 会找到「恢复动作 key」表
    keys_645 = set()
    for row in r645:
        m = re.fullmatch(r"`([^`]+)`", row[0])
        if m:
            keys_645.add(m.group(1))
    # 过滤若抓到别的表（确保从 恢复动作 key 表头精确提取）
    i645 = next(i for i, l in enumerate(sec6_lines) if l.startswith("| 恢复动作 key |"))
    keys_645 = set()
    u = i645 + 2
    while u < len(sec6_lines) and sec6_lines[u].startswith("|"):
        keys_645.add(sec6_lines[u].strip().strip("|").split("|")[0].strip().strip("`"))
        u += 1

    # 2) 6.3.1 第 7 列反引号键 ⊆ 6.2.3 第一列反引号键
    i623 = next(i for i, l in enumerate(sec6_lines) if l.startswith("| details 键 |"))
    keys_623 = set()
    u = i623 + 2
    while u < len(sec6_lines) and sec6_lines[u].startswith("|"):
        keys_623.update(re.findall(r"`([A-Za-z_][A-Za-z0-9_]*)`", sec6_lines[u].split("|")[1]))
        u += 1
    col7_keys = set()
    u = i631 + 2
    while u < len(sec6_lines) and sec6_lines[u].startswith("|"):
        c7 = [c.strip() for c in sec6_lines[u].strip().strip("|").split("|")][6]
        col7_keys.update(re.findall(r"`([^`]+)`", c7))
        u += 1

    # 3) UiWarningView source 与 key 示例前缀同源
    hu = next(i for i, l in enumerate(sec6_lines) if l.startswith("| `key` | `string` 非空；对契约条目严格为"))
    uu = hu
    while uu < len(sec6_lines) and sec6_lines[uu].startswith("|"):
        uu += 1
    ui_rows6 = []
    u = hu
    while u < uu:
        ui_rows6.append([c.strip() for c in sec6_lines[u].strip().strip("|").split("|")])
        u += 1
    key_row_u = next(r for r in ui_rows6 if r[0] == "`key`")
    src_row_u = next(r for r in ui_rows6 if r[0] == "`source`")
    ui_sources = set(re.findall(r"`'([a-z]+)'`", src_row_u[1]))
    ui_key_prefixes = {m.split(":")[0] for m in re.findall(r"`([a-z]+:[A-Z_]+)`", key_row_u[2])}

    # 4) hasUserInfo 用 Node 真实执行测试（纯内存 node -e，不写任何文件）
    ts_blocks = re.findall(r"```ts\n(.*?)```", sec6_raw, re.S)
    block_613 = next(b for b in ts_blocks if "function hasUserInfo(" in b)
    fn_match = re.search(r"function hasUserInfo\(raw: string\): boolean \{.*?\n\}", block_613, re.S)
    fn_js = fn_match.group(0).replace(": string", "").replace(": boolean", "") if fn_match else ""
    node_script = fn_js + '''
const tests = ['https://example.com/a', 'http://user:pass@example.com/a', 'https://user@example.com/', 'not-a-url', 'http://example.com:8080/x'].map(u => hasUserInfo(u));
console.log(JSON.stringify(tests));
'''
    node_p = subprocess.run(["node", "-e", node_script], capture_output=True, text=True, encoding="utf-8")
    node_vals = json.loads(node_p.stdout.strip()) if node_p.returncode == 0 and node_p.stdout.strip() else None

    # 5) 文稿笔误残留检查（不扫 v1.1 第 1～5 节 L289 原文）
    design_full = (REPO / "docs" / "prototype" / "design-spec.md").read_text(encoding="utf-8")

    r2_review_checks = {
        "recoveryAction11KeySetEquals645": len(keys_645) == 11 and col6_keys == keys_645 and col6_keys <= set(keys_645),
        "recoveryActionCol6Equals645SymmetricDiffEmpty": sorted(col6_keys ^ keys_645) == [],
        "detailsCol7KeysAllCoveredIn623": sorted(col7_keys - keys_623) == [] and {"byteSize", "contentType", "redirected"}.issubset(keys_623),
        "uiSourceIsClosedFourValues": ui_sources == {"fetch", "file", "quality", "http"},
        "uiKeyExamplePrefixesAllInSourceSet": bool(ui_key_prefixes) and ui_key_prefixes.issubset(ui_sources) and "error" not in ui_key_prefixes,
        "recoveryActionsFieldAndInterfaceDefined": "recoveryActions" in "\n".join(sec6_lines) and "export interface UiRecoveryAction {" in sec6_raw and "key: UiRecoveryActionKey;" in sec6_raw,
        "actionAndRecoveryMutexExplicit": "action` 与 `recoveryActions` 约定互斥" in sec6_raw or "约定互斥" in sec6_raw,
        "warningLifecycleTwoRulesExplicit": "移除上一文档遗留的全部带 `code` 的旧通知条目" in sec6_raw and "严格与本次最新 `ConversionResult.warnings` 集合同步" in sec6_raw,
        "hasUserInfoFunctionDefinedInTsBlock": "function hasUserInfo(" in block_613,
        "hasUserInfoNodeRealExecutionPass": node_vals == [False, True, True, True, False],
        "noR1DraftTyposInSec6": ("？——" not in sec6_raw) and ("itemsMax=200" not in sec6_raw),
        "noR1DraftTyposInDesignSpec": ("TS 代码块中写" not in design_full) and ("？——" not in design_full),
    }
    report["r2ReviewRevisionChecks"] = r2_review_checks
    report["r2SetsEvidence"] = {
        "col6RecoveryKeysSorted": sorted(col6_keys),
        "keys645Sorted": sorted(keys_645),
        "col7DetailKeysSorted": sorted(col7_keys),
        "keys623Sorted": sorted(keys_623),
        "detailsUsedNotIn623": sorted(col7_keys - keys_623),
        "uiSources": sorted(ui_sources),
        "uiKeyPrefixes": sorted(ui_key_prefixes),
        "hasUserInfoNodeOutput": node_vals,
    }

    # 先写含 r2 核对但官方 strict 尚未更新的 JSON（供 index.md 链接存在），然后跑官方 strict
    report["allPass"] = False
    (OUT_DIR / "t005-contract-check.json").write_text(json.dumps(report, ensure_ascii=False, indent=2), encoding="utf-8")

    skill_script = Path.home() / ".agents" / "skills" / "fullstack-general" / "scripts" / "check_project_docs.py"
    proc = subprocess.run(
        [sys.executable, "-X", "utf8", "-B", str(skill_script), "--root", ".", "--strict"],
        cwd=str(REPO), capture_output=True, text=True, encoding="utf-8",
    )
    official_strict_ok = proc.returncode == 0
    report["officialStrictFinal"] = {
        "exitCode": proc.returncode,
        "pass": official_strict_ok,
        "summaryLine": next((l for l in reversed(proc.stdout.splitlines()) if l.startswith("汇总：")), ""),
        "tail": proc.stdout.strip().splitlines()[-8:],
        "stderrTail": proc.stderr.strip()[-500:],
    }
    row1_checks["officialStrictCheckExit0"] = official_strict_ok
    report["verificationTableResults"]["row1_baselineDiffAnd8Col"]["actualResult"] = row1_checks
    report["verificationTableResults"]["row1_baselineDiffAnd8Col"]["pass"] = all(row1_checks.values())
    report["verificationTableResults"]["row1_baselineDiffAnd8Col"]["officialStrictTail"] = proc.stdout.strip().splitlines()[-5:]

    all_ok_final = (
        all(row1_checks.values()) and all(row2_checks.values()) and all(row3_checks.values()) and all(r2_review_checks.values())
    )
    report["allPass"] = all_ok_final
    report["verificationTableResults"]["row1_baselineDiffAnd8Col"]["pass"] = all(row1_checks.values())
    (OUT_DIR / "t005-contract-check.json").write_text(json.dumps(report, ensure_ascii=False, indent=2), encoding="utf-8")

    md_final = [
        "# T-005 共享契约 v1.2 一致性核对报告（M1-5B-r2 复核修订版）",
        "",
        f"- 执行时间：{report['executedAt']}（UTC+8）",
        f"- 总结论：**{'全部通过（ALL PASS）' if all_ok_final else '存在未通过项（FAIL）'}**",
        f"- v1.1 基线来源：`git show HEAD:docs/tech/api-contract.md`（LF 原始字节 SHA256 `{v11_git_lf_sha}`；归一 CRLF 后与 v1.1 原 SHA `{EXPECTED_V11_SHA}` 一致：`{v11_sha == EXPECTED_V11_SHA}`）",
        f"- 第 1～5 节 + 数据字典 + 注记逐行零删改：`{body_identical}`（{len(v12_body_segment)} 行）；数据字典 {len(dd12)} 行全 8 列、行键唯一、实体字段数吻合：`{dd_8col_all and dd_keys_unique and entity_counts == expected_entity_counts}`",
        f"- 官方 `check_project_docs.py --strict` 联动 exit code：`{proc.returncode}`，汇总 `{report['officialStrictFinal']['summaryLine']}`",
        "",
        "## 1. 必验三行核对结果",
        "",
        "| 必验行 | 通过项数 / 总数 | 未通过项 |",
        "|---|---|---|",
        f"| 行 1（基线 diff 与 8 列规范） | {sum(row1_checks.values())}/{len(row1_checks)} | {[k for k, v in row1_checks.items() if not v]} |",
        f"| 行 2（错误码/警告/action 集合覆盖） | {sum(row2_checks.values())}/{len(row2_checks)} | {[k for k, v in row2_checks.items() if not v]} |",
        f"| 行 3（校验方向与 requestId 规则） | {sum(row3_checks.values())}/{len(row3_checks)} | {[k for k, v in row3_checks.items() if not v]} |",
        "",
        "## 2. M1-5B-r2 复核修订专项核对（R-3、R-4、R-6）",
        "",
        "| 检查项 | 结果 |",
        "|---|---|",
        *[f"| `{k}` | {'通过' if v else '失败'} |" for k, v in r2_review_checks.items()],
        "",
        f"- 6.3.1 恢复动作列 key 并集（{len(col6_keys)} 个）与 6.4.5 封闭表（{len(keys_645)} 个）对称差：`{sorted(col6_keys ^ keys_645)}`",
        f"- 6.3.1 details 键列未在 6.2.3 声明的键：`{sorted(col7_keys - keys_623)}`",
        f"- `hasUserInfo` Node 真实执行结果：`{node_vals}`（预期 `[false, true, true, true, false]`）",
    ]
    (OUT_DIR / "t005-contract-check.md").write_text("\n".join(md_final) + "\n", encoding="utf-8")

    print("R2_T005_FINAL_SUMMARY", json.dumps({
        "allPass": all_ok_final,
        "r2Failed": [k for k, v in r2_review_checks.items() if not v],
        "officialStrictExit": proc.returncode,
        "detailsNotIn623": sorted(col7_keys - keys_623),
        "actionDiff": sorted(col6_keys ^ keys_645),
    }, ensure_ascii=False))

    raise SystemExit(0 if all_ok_final else 1)

if __name__ == '__main__':
    main()
