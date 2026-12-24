from pathlib import Path

HERE = Path(__file__).resolve().parent

p1 = HERE / "v2_part1.py"
s1 = p1.read_text(encoding="utf-8")

repl1 = [
    ("不用自造 `mode-crop` 类别", "不自造契约外类别"),
    ("不得输出 `custom`/`script`/`mode-crop` 等值", "不得输出任何契约 9 枚举之外的自造值"),
    ("禁止在 `ConversionResult` 上输出 `rawMarkdown` 或 `originalCounts`/`sourceCounts` 等契约外顶层键", "禁止在 `ConversionResult` 上输出数据字典 9 字段之外的任何契约外顶层键"),
    ("`warnings`），无 `rawMarkdown`；`metrics` 恰 6 键", "`warnings`），无任何契约外键；`metrics` 恰 6 键"),
    ("`web/src/core/pipeline/step5Denoise.ts`、`step6Exclude.ts`、`web/src/core/pipeline/step5Step6.test.ts`\"],\n        target_stage=", "`web/src/core/pipeline/step5Denoise.ts`、`step6Exclude.ts`、`web/src/core/pipeline/step5Step6.test.ts`\"],\n        target_stage="),
]
for old, new in repl1[:-1]:
    assert old in s1, f"not found in p1: {old}"
    s1 = s1.replace(old, new)

# 清除 pipe_p3_denoise verifs 长行中的 `custom`/`mode-crop` 字样（若有）
s1 = s1.replace("（无 `custom`/`mode-crop`）", "（无任何契约外自造值）")

# fe_types 补全 ImageAsset 12 字段名显式列出
old_ia = "`ImageAsset`（**12 字段**）、`QualityWarning`"
new_ia = "`ImageAsset`（**严格 12 字段**：`imageId`/`sourceRef`/`originalUrl`/`localPath`/`mimeType`/`ext`/`byteSize`/`resourceId`/`previewUrl`/`status`/`errorCode`/`errorMessage`）、`QualityWarning`"
assert s1.count(old_ia) == 1, f"fe_types IA count={s1.count(old_ia)}"
s1 = s1.replace(old_ia, new_ia)
p1.write_text(s1, encoding="utf-8")

p2 = HERE / "v2_part2a.py"
s2 = p2.read_text(encoding="utf-8")
r2 = [
    ("，不用 `inlinedCount` 等自造键。", "，不使用任何契约外自造键。"),
    ("（无 `inlinedCount`），各为非负整数", "（无任何契约外自造键），各为非负整数"),
]
for old, new in r2:
    assert old in s2, f"not found in p2: {old}"
    s2 = s2.replace(old, new)
p2.write_text(s2, encoding="utf-8")

chk = HERE / "check_contract_alignment.py"
sc = chk.read_text(encoding="utf-8")
old_m = '(tid_fetch, ["gb2312", "utf-8-sig", "utf-16", "META_CHARSET_MISMATCH", "action"]),'
new_m = '(tid_fetch, ["gb2312", "utf-8-sig", "utf-16", "META_CHARSET_MISMATCH", "details"]),'
assert sc.count(old_m) == 1
sc = sc.replace(old_m, new_m)
# 也把负向示例扫描移除 `hidden-copy|iframe-unlisted` 只针对赋值语义的检查保持现状（数据里已无该词）
chk.write_text(sc, encoding="utf-8")
print("PATCHED wording and check script.")
