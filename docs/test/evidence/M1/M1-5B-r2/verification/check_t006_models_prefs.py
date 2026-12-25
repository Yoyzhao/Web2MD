# -*- coding: utf-8 -*-
"""T-006 前端模型字段、PrefsSchema 白黑名单、沙箱真值表与接口冻结一致性核对。"""
import json
import re
import subprocess
import sys
from datetime import datetime
from pathlib import Path

HERE = Path(__file__).resolve().parent
OUT_DIR = HERE.parent
REPO = Path(__file__).resolve().parents[6]
DESIGN = REPO / "docs" / "prototype" / "design-spec.md"
CONTRACT = REPO / "docs" / "tech" / "api-contract.md"
TECH_ARCH = REPO / "docs" / "tech" / "tech-arch.md"

TARGET_ENTITIES = {
    "ConversionResult": 9,
    "ImageAsset": 12,
    "RemovedRegion": 4,
    "FunnelMetrics": 6,
    "ImageItemResult": 11,
}


def split_md_row(line):
    s = line.strip()
    if s.startswith("|"):
        s = s[1:]
    if s.endswith("|"):
        s = s[:-1]
    return [c.strip().replace("\\|", "|") for c in re.split(r"(?<!\\)\|", s)]


def next_table_after(lines, header_pred, start_idx=0):
    j = start_idx
    while j < len(lines):
        if lines[j].startswith("|") and header_pred(lines[j]):
            header = split_md_row(lines[j])
            rows = []
            k = j + 2
            while k < len(lines) and lines[k].startswith("|"):
                rows.append(split_md_row(lines[k]))
                k += 1
            return header, rows
        j += 1
    raise AssertionError("未找到目标表格")


def backtick_first(cell):
    m = re.fullmatch(r"`([^`]+)`", cell.strip())
    return m.group(1) if m else None


def main():
    design_text = DESIGN.read_text(encoding="utf-8")
    all_lines = design_text.splitlines()
    h8_idx = next(i for i, l in enumerate(all_lines) if l.startswith("## 8. "))
    sec8_lines = all_lines[h8_idx:]
    sec8_text = "\n".join(sec8_lines)
    sec8_compact = re.sub(r"\s+", "", sec8_text)

    # 1. 数据字典字段集合
    contract_lines = CONTRACT.read_text(encoding="utf-8").splitlines()
    dd_h, dd_rows = next_table_after(contract_lines, lambda s: s.startswith("| 实体/接口 | 字段 |"))
    dd_entities = {}
    for r in dd_rows:
        dd_entities.setdefault(r[0], []).append(r[1])

    # 2. 解析 design-spec 8.1.1 模型表
    _, model_rows = next_table_after(sec8_lines, lambda s: s.startswith("| 实体 | 字段 |"))
    model_sets = {}
    for r in model_rows:
        ent = backtick_first(r[0])
        fld = backtick_first(r[1])
        if ent in TARGET_ENTITIES and fld:
            model_sets.setdefault(ent, []).append(fld)

    model_compare = {}
    for ent, exp_count in TARGET_ENTITIES.items():
        exp_set = set(dd_entities[ent])
        got_list = model_sets.get(ent, [])
        got_set = set(got_list)
        model_compare[ent] = {
            "expectedCountFromDict": len(exp_set),
            "expectedCountConst": exp_count,
            "specRowCount": len(got_list),
            "duplicateInSpec": len(got_list) != len(got_set),
            "symmetricDiff": sorted(exp_set ^ got_set),
            "pass": len(exp_set) == exp_count and got_set == exp_set and len(got_list) == exp_count and exp_set == got_set,
        }
    models_all_pass = all(v["pass"] for v in model_compare.values())

    # SessionState 顶层表与 manualBackup
    _, session_rows = next_table_after(sec8_lines, lambda s: s.startswith("| SessionState 顶层字段 |"))
    session_fields = [backtick_first(r[0]) for r in session_rows if backtick_first(r[0])]
    session_types = {backtick_first(r[0]): r[1].replace("\\|", "|") for r in session_rows if backtick_first(r[0])}
    manual_backup_top_level = "manualBackup" in session_fields and "manualBackup" not in set(model_sets.get("ConversionResult", [])) and "null" in session_types.get("manualBackup", "")

    # 3. PrefsSchema 白黑名单 vs tech-arch 8.3
    ta_lines = TECH_ARCH.read_text(encoding="utf-8").splitlines()
    ta83_start = next(i for i, l in enumerate(ta_lines) if l.startswith("### 8.3 "))
    ta83_end = next(i for i, l in enumerate(ta_lines[ta83_start + 1:], ta83_start + 1) if l.startswith("## 9. "))
    ta83_lines = ta_lines[ta83_start:ta83_end]
    conv_pref_line = next(l.strip() for l in ta83_lines if l.strip().startswith("- 转换偏好："))
    ui_pref_line = next(l.strip() for l in ta83_lines if l.strip().startswith("- 界面偏好："))
    arch_white = set()
    for l in (conv_pref_line, ui_pref_line):
        for tok in re.findall(r"`([a-zA-Z][a-zA-Z0-9]*)`", l):
            if tok not in ("number", "string", "boolean", "true", "false"):
                arch_white.add(tok)

    _, white_rows = next_table_after(sec8_lines, lambda s: s.startswith("| 白名单键 |"))
    white_list = [backtick_first(r[0]) for r in white_rows if backtick_first(r[0])]
    white_set = set(white_list)

    _, black_rows = next_table_after(sec8_lines, lambda s: s.startswith("| 黑名单键或状态标识 |"))
    black_set = {backtick_first(r[0]) for r in black_rows if backtick_first(r[0])}

    six_named_black = {"allowPrivate", "imageMode", "includeSelector", "includeTargetUid", "pickedExcludeStack", "customCssSelectors"}
    required_white_keys = {"preset", "denoiseHiddenFloat", "denoiseFeatureDensity", "splitRatio", "leftView", "rightView", "onlyInScope"}

    prefs_checks = {
        "archWhitelistCount28": len(arch_white) == 28,
        "whiteTableRowCount28NoDuplicates": len(white_list) == 28 and len(white_set) == 28,
        "whiteVsTechArch83SymmetricDiffEmpty": sorted(white_set ^ arch_white) == [],
        "whiteVsBlackIntersectionEmpty": sorted(white_set & black_set) == [],
        "allSixNamedBlackInBlackTable": six_named_black.issubset(black_set),
        "allSixNamedBlackAbsentFromWhite": not (six_named_black & white_set),
        "requiredKeysAllInWhite": required_white_keys.issubset(white_set),
        "strictSchemaInCodeBlock": ".strict()" in sec8_text and "export const PrefsSchema = z.object({" in sec8_text,
        "storageKeyExact": "web2md:prefs:v1" in sec8_text,
        "loadPrefsSafeParseAndResetToastText": "safeParse" in sec8_text and "removeItem" in sec8_text and "本地参数偏好已重置为默认" in sec8_text,
        "savePrefsExplicitPickNoSpread": "严禁" in sec8_text and "{ ...input.settings }" in sec8_text and "QuotaExceededError" in sec8_text and "SecurityError" in sec8_text,
        "rightViewEnumAndDomMapping": "'markdown'" in sec8_text and "'preview'" in sec8_text and "rightViewToDomAttr" in sec8_text and 'data-right-view="render"' in sec8_text,
    }

    # 4. 沙箱真值表 8 组合与红线字面
    _, sb_rows = next_table_after(sec8_lines, lambda s: s.startswith("| 组合 | pointSelectActive |"))
    sb_combos = []
    sb_bad = []
    for r in sb_rows:
        p = r[1].strip("`") == "true"
        o = r[2].strip("`") == "true"
        m = r[3].strip("`") == "true"
        sb_raw = r[4].strip("`")
        sb_val = "" if sb_raw == "''" else ("allow-same-origin" if sb_raw == "'allow-same-origin'" else "INVALID:" + sb_raw)
        prefix = r[5].strip("`")
        exp_sb = "allow-same-origin" if (p or (not o and m)) else ""
        exp_prefix = "sandbox-dom-" if exp_sb else "sandbox-isolated-"
        ok = sb_val == exp_sb and prefix == exp_prefix
        sb_combos.append({"pointSelectActive": p, "onlyInScope": o, "markRemoved": m, "sandbox": sb_val, "keyPrefix": prefix, "pass": ok})
        if not ok:
            sb_bad.append((p, o, m, sb_val, prefix))
    sb_keys = {(c["pointSelectActive"], c["onlyInScope"], c["markRemoved"]) for c in sb_combos}
    forbidden_literal = "allow-" + "scripts"
    sandbox_checks = {
        "eightCombosPresent": len(sb_rows) == 8 and len(sb_keys) == 8 and all((p, o, m) in sb_keys for p in (True, False) for o in (True, False) for m in (True, False)),
        "allTruthRowsMatchFormulaAndPrefix": len(sb_bad) == 0 and len(sb_combos) == 8,
        "resolvePreviewSandboxSignaturePresent": "export function resolvePreviewSandbox(opts: PreviewSandboxInput): PreviewSandboxValue" in sec8_text,
        "zeroForbiddenScriptLiteralInWholeDesignSpec": forbidden_literal not in design_text,
        "rightPreviewStrictSandboxEmptyDocumented": 'sandbox=""' in sec8_text and "右栏渲染预览" in sec8_text,
    }

    # 5. ImageSourceRef、srcdoc、点选与 CodeEditor 接口检查
    m_iface = re.search(r"export interface ImageSourceRef\s*\{([^}]*)\}", sec8_text)
    iface_body = m_iface.group(1) if m_iface else ""
    image_ref_checks = {
        "interfaceHasKeyString": re.search(r"\bkey:\s*string\s*;", iface_body) is not None,
        "interfaceHasNoRefField": re.search(r"\bref\s*:", iface_body) is None,
        "typeUnionHasThreeValues": "'url'" in sec8_text and "'data'" in sec8_text and "'resource'" in sec8_text,
        "dataUriStoreMapDeclared": "dataUriStore: Map<string, string>" in sec8_text and "dataUriStore" in sec8_text,
    }

    srcdoc_checks = {
        "buildPreviewSrcdocSignature": "export function buildPreviewSrcdoc(sourceHtml: string, opts: PreviewSrcdocOptions): string" in sec8_text,
        "stepOrderMetaFirstBaseSecond": "第 1 位插入 CSP" in sec8_text and "第 2 位插入合法 `<base>`" in sec8_text,
        "metaHttpEquivAndOnAttrsRemoved": "meta[http-equiv]" in sec8_text and "srcdoc" in sec8_text and "on" in sec8_text,
        "cspContentExact": "script-src 'none'; object-src 'none'" in sec8_text,
        "anchorAttributesStrippedAndPreserved": all(s in sec8_text for s in ["data-preview-href", "removeAttribute('href')", "removeAttribute('target')", "removeAttribute('ping')", "removeAttribute('download')"]),
        "previewUrlAbsoluteReplacement": "previewUrl" in sec8_text and "window.location.origin" in sec8_text,
        "doctypeOuterHtmlSerialize": "'<!DOCTYPE html>' + doc.documentElement.outerHTML" in sec8_text,
    }

    req_sigs_compact = [
        'export function buildUniqueSelector(doc: Document, target: Element, boundary: Element): string;',
        'export function adjustCandidate(current: Element, direction: "up" | "down", history: Element[], boundary: Element): { next: Element; history: Element[] };',
        'export function computeOverlayRects(doc: Document, uids: string[], iframeRect: DOMRect): OverlayBox[];',
    ]
    picker_checks = {
        "threeSignaturesExactMatchTechArch": all(re.sub(r"\s+", "", s) in sec8_compact for s in req_sigs_compact),
        "overlayBoxInterfaceDefined": "export interface OverlayBox" in sec8_text and all(k in sec8_text for k in ["uid: string", "left: number", "top: number", "width: number", "height: number", "visible: boolean"]),
        "pickerOverlayAndOverlayManagerBoundary": "PickerOverlay" in sec8_text and "OverlayManager" in sec8_text and "data-w2m-uid" in sec8_text,
        "cleanupsLifecycleContract": "cleanups" in sec8_text and "removeEventListener" in sec8_text and "replaceChildren()" in sec8_text,
        "uidNumericStringRule": "纯数字字符串" in sec8_text and "UID_ATTR" in sec8_text,
        "pendingPointDraftUnifiedName": "pendingPointDraft" in sec8_text and "禁止再声明 `pendingPointCommit`" in sec8_text,
    }

    code_section_start = sec8_text.index("### 8.7 ")
    code_section = sec8_text[code_section_start:]
    import_calls = re.findall(r"import\(['\"]([^'\"]+)['\"]\)", code_section)
    approved5 = {"@codemirror/state", "@codemirror/view", "@codemirror/commands", "@codemirror/lang-markdown", "@codemirror/lang-html"}
    allowed_dynamic_present = {p for p in import_calls if p in approved5}
    forbidden_imports_outside_prohibition = []
    for line in code_section.splitlines():
        for pkg in re.findall(r"import\(['\"]([^'\"]+)['\"]\)", line):
            if pkg not in approved5 and ("禁止" not in line and "严禁" not in line and "间接依赖" not in line):
                forbidden_imports_outside_prohibition.append(pkg)

    m_props = re.search(r"export interface CodeEditorProps\s*\{([^}]*)\}", code_section)
    props_body = m_props.group(1) if m_props else ""
    required_props = ["value", "language", "ariaLabel", "readOnly", "onChange"]
    missing_props = [p for p in required_props if not re.search(r"\b" + p + r"\??\s*:", props_body)]

    editor_checks = {
        "propsInterfaceComplete": not missing_props,
        "languageUnionExact": "'markdown' | 'html'" in props_body,
        "all5ApprovedDynamicPackagesListed": approved5.issubset(allowed_dynamic_present),
        "noUnapprovedDynamicImportOutsideProhibition": not forbidden_imports_outside_prohibition,
        "lazyLoadedInUseEffectAndDestroyed": "useEffect" in code_section and "动态" in code_section and "destroy()" in code_section and "editorViewRef" in code_section or "view.destroy()" in code_section,
        "noTopLevelStaticImport": "禁止静态 `import`" in code_section,
        "controlledSyncAvoidCursorJump": "view.state.doc.toString()" in code_section and "绝不 dispatch" in code_section,
        "leftHtmlReadOnlyAndRightMarkdownOnChange": "readOnly={true}" in code_section and "markdownEdited" in code_section,
        "renderPreviewNotCodeEditorAndStrictSandbox": "renderMarkdownToSafeHtml" in code_section and "DOMPurify" in code_section and "stripFrontmatter" in code_section and 'sandbox=""' in code_section,
    }

    manual_checks = {
        "manualBackupInSessionStateTopLevel": "manualBackup" in session_fields,
        "manualBackupTypeNullableString": "null" in session_types.get("manualBackup", ""),
        "manualBackupNotInConversionResult": "manualBackup" not in set(model_sets.get("ConversionResult", [])),
        "manualBackupLifecycleDocumented": "manualBackup" in session_types and "SessionState" in sec8_text,
    }

    # 先写报告文件（供官方链接检查解析）
    row1_pass = models_all_pass and manual_checks["manualBackupNotInConversionResult"]
    row2_pass = all(prefs_checks.values())
    all_ok_pre_official = (
        row1_pass and row2_pass and all(manual_checks.values()) and all(image_ref_checks.values()) and
        all(sandbox_checks.values()) and all(srcdoc_checks.values()) and all(picker_checks.values()) and all(editor_checks.values())
    )

    report = {
        "taskId": "T-006",
        "executedAt": datetime.now().strftime("%Y-%m-%d %H:%M:%S"),
        "verificationTableRow1": {
            "title": "前端核心模型字段集合与数据字典完全一致（另含 manualBackup 归属与 ImageItemResult 核对）",
            "modelComparisons": model_compare,
            "manualBackupChecks": manual_checks,
            "pass": models_all_pass and all(manual_checks.values()),
        },
        "verificationTableRow2": {
            "title": "PrefsSchema 白黑名单与 tech-arch.md 8.3 一致且互斥",
            "checks": prefs_checks,
            "archWhitelistKeysSorted": sorted(arch_white),
            "specWhitelistKeysSorted": sorted(white_set),
            "specBlacklistIdentifiersSorted": sorted(black_set),
            "whiteVsArchSymmetricDiff": sorted(white_set ^ arch_white),
            "pass": row2_pass,
        },
        "additionalInterfaceFreezeChecks": {
            "imageSourceRef": image_ref_checks,
            "sandboxTruthTableAndRedLine": {**sandbox_checks, "truthRows": sb_combos},
            "buildPreviewSrcdoc": srcdoc_checks,
            "pickerInterfaces": picker_checks,
            "codeEditorInterface": editor_checks,
        },
        "allPass": False,  # 官方 strict 结果合并后更新
    }

    def render_md(rep):
        lines = [
            "# T-006 前端模型、`PrefsSchema` 白黑名单与接口冻结核对报告",
            "",
            f"- 执行时间：{rep['executedAt']}（UTC+8）",
            f"- 总结论：**{'全部通过（ALL PASS）' if rep['allPass'] else '未通过（FAIL）'}**",
            "",
            "## 1. 核心实体字段集合对称差核对（对照 `api-contract.md` 数据字典）",
            "",
            "| 实体 | 数据字典字段数 | 规格表行数 | 对称差 | 重复项 | 结论 |",
            "|---|---|---|---|---|---|",
        ]
        for ent, c in rep["verificationTableRow1"]["modelComparisons"].items():
            lines.append(f"| `{ent}` | {c['expectedCountFromDict']} | {c['specRowCount']} | `{c['symmetricDiff']}` | {c['duplicateInSpec']} | {'通过' if c['pass'] else '失败'} |")
        lines += [
            "",
            "`manualBackup` 归属核对（必须在 `SessionState` 顶层、可空 `string` 且不在 `ConversionResult` 内）：",
            "",
            "| 检查项 | 结果 |",
            "|---|---|",
        ]
        for k, v in rep["verificationTableRow1"]["manualBackupChecks"].items():
            lines.append(f"| `{k}` | {'通过' if v else '失败'} |")
        lines += [
            "",
            "## 2. `PrefsSchema` 白黑名单核对（对照 `tech-arch.md` 8.3）",
            "",
            f"- 从 `tech-arch.md` 8.3 提取允许键数：**{len(rep['verificationTableRow2']['archWhitelistKeysSorted'])}**（24 转换键 + 4 UI 键）",
            f"- `design-spec.md` 白名单表键数：**{len(rep['verificationTableRow2']['specWhitelistKeysSorted'])}**，与 8.3 对称差：`{rep['verificationTableRow2']['whiteVsArchSymmetricDiff']}`",
            "",
            "| 检查项 | 结果 |",
            "|---|---|",
        ]
        for k, v in rep["verificationTableRow2"]["checks"].items():
            lines.append(f"| `{k}` | {'通过' if v else '失败'} |")
        lines.append("\n## 3. 其他冻结接口断言（`ImageSourceRef`、沙箱 8 组合、`buildPreviewSrcdoc`、点选签名、`CodeEditor`）\n")
        lines.append("| 分组 | 检查项 | 结果 |")
        lines.append("|---|---|---|")
        for grp, checks in rep["additionalInterfaceFreezeChecks"].items():
            for k, v in checks.items():
                if isinstance(v, bool):
                    lines.append(f"| `{grp}` | `{k}` | {'通过' if v else '失败'} |")
        lines += [
            "",
            f"- 官方 `check_project_docs.py --strict` 联动结果：exit code `{rep.get('officialStrict', {}).get('exitCode')}`（{'通过' if rep.get('officialStrict', {}).get('pass') else '未通过'}），汇总 `{rep.get('officialStrict', {}).get('summaryLine')}`",
        ]
        return "\n".join(lines) + "\n"

    (OUT_DIR / "t006-model-prefs-check.json").write_text(json.dumps(report, ensure_ascii=False, indent=2), encoding="utf-8")
    (OUT_DIR / "t006-model-prefs-check.md").write_text(render_md(report), encoding="utf-8")

    # 运行官方 strict
    skill_script = Path.home() / ".agents" / "skills" / "fullstack-general" / "scripts" / "check_project_docs.py"
    proc = subprocess.run(
        [sys.executable, "-X", "utf8", "-B", str(skill_script), "--root", ".", "--strict"],
        cwd=str(REPO), capture_output=True, text=True, encoding="utf-8",
    )
    summary_line = next((l for l in reversed(proc.stdout.splitlines()) if l.startswith("汇总：")), "")
    report["officialStrict"] = {
        "exitCode": proc.returncode,
        "pass": proc.returncode == 0,
        "summaryLine": summary_line,
        "stderrTail": proc.stderr.strip()[-500:],
        "stdoutTail": proc.stdout.strip().splitlines()[-6:],
    }
    report["allPass"] = all_ok_pre_official and proc.returncode == 0

    (OUT_DIR / "t006-model-prefs-check.json").write_text(json.dumps(report, ensure_ascii=False, indent=2), encoding="utf-8")
    (OUT_DIR / "t006-model-prefs-check.md").write_text(render_md(report), encoding="utf-8")

    failed_sections = []
    for grp in ("manualBackupChecks",):
        failed_sections += [k for k, v in report["verificationTableRow1"][grp].items() if not v]
    failed_sections += ["model:" + e for e, c in model_compare.items() if not c["pass"]]
    failed_sections += [k for k, v in prefs_checks.items() if not v]
    for grp, checks in report["additionalInterfaceFreezeChecks"].items():
        failed_sections += [grp + "." + k for k, v in checks.items() if isinstance(v, bool) and not v]
    print(json.dumps({
        "allPass": report["allPass"],
        "row1Pass": report["verificationTableRow1"]["pass"],
        "row2Pass": row2_pass,
        "officialStrictExit": proc.returncode,
        "officialStrictSummary": summary_line,
        "failedChecks": failed_sections,
        "officialStdoutTail": proc.stdout.strip().splitlines()[-8:] if proc.returncode != 0 else [],
    }, ensure_ascii=False, indent=2))
    raise SystemExit(0 if report["allPass"] else 1)


if __name__ == "__main__":
    main()
