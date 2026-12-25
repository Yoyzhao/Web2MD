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
    v11_bytes = BACKUP.read_bytes()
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

    # 官方 strict 脚本联动运行
    skill_script = Path.home() / ".agents" / "skills" / "fullstack-general" / "scripts" / "check_project_docs.py"
    proc = subprocess.run(
        [sys.executable, "-X", "utf8", "-B", str(skill_script), "--root", ".", "--strict"],
        cwd=str(REPO), capture_output=True, text=True, encoding="utf-8",
    )
    official_strict_ok = proc.returncode == 0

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
        "contractVersion": "v1.2（提交候选，随 M1-5B-r1 验收后生效）",
        "executedAt": datetime.now().strftime("%Y-%m-%d %H:%M:%S"),
        "v11SourceEvidence": {
            "originalSha256": v11_sha,
            "expectedSha256": EXPECTED_V11_SHA,
            "sha256Matches": v11_sha == EXPECTED_V11_SHA,
            "bodyLinesCount": len(v11_body),
            "bodyTextSha256": v11_body_sha256,
            "note": "v1.1 全文 SHA256 及第 1～5 节+数据字典完整文本 SHA256 永久记录于本报告；临时备份文件仅用于本轮 diff 比对",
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
            "row1_baselineDiffAnd8Col": {"actualResult": row1_checks, "pass": all(row1_checks.values()), "officialStrictTail": proc.stdout.strip().splitlines()[-5:], "officialStrictStderrTail": proc.stderr.strip()[-500:]},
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
        "- 契约生效表述：`api-contract.md` 头部版本已升 `v1.2`，明确第 6 节随 `M1-5B-r1` 提交候选、经用户验收通过后正式生效（未提前宣称已验收）",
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

    print(json.dumps({
        "allPass": all_ok,
        "row1Pass": all(row1_checks.values()),
        "row2Pass": all(row2_checks.values()),
        "row3Pass": all(row3_checks.values()),
        "row1Failed": [k for k, v in row1_checks.items() if not v],
        "row2Failed": [k for k, v in row2_checks.items() if not v],
        "row3Failed": [k for k, v in row3_checks.items() if not v],
        "phraseFailed": [k for k, v in phrase_checks.items() if not v],
        "officialStrictTail": proc.stdout.strip().splitlines()[-3:],
        "sec6TableIssues": sec6_table_issues[:5],
    }, ensure_ascii=False, indent=2))
    raise SystemExit(0 if all_ok else 1)


if __name__ == "__main__":
    main()
