# -*- coding: utf-8 -*-
"""步骤 4 M1-4-r2 专属终检：数据字典字段/枚举与落盘任务卡自动比对（只读）。"""
from __future__ import annotations

import re
import sys
from collections import defaultdict
from pathlib import Path

ROOT = Path(r"E:\Desktop\Workspace2\Web2MD").resolve()
API_TEXT = (ROOT / "docs/tech/api-contract.md").read_text(encoding="utf-8")
STAGES = ["5A", "5B", "5C", "5D", "6", "7", "8", "9"]


def load_task_blocks() -> dict[str, tuple[str, str]]:
    blocks = {}
    for s in STAGES:
        st = (ROOT / f"docs/plan/tasks/M1/STEP-{s}.md").read_text(encoding="utf-8")
        pat = list(re.finditer(r'<a id="(t-\d{3})"></a>\n## (.+)\n\n任务 ID：(T-\d{3})\n', st))
        for i, m in enumerate(pat):
            end = pat[i + 1].start() if i + 1 < len(pat) else st.index("## 阶段完成结果")
            blocks[m.group(3)] = (s, st[m.start():end])
    return blocks


def snake(name: str) -> str:
    return re.sub(r"([A-Z])", lambda m: "_" + m.group(1).lower(), name)


def main() -> int:
    dd_part = API_TEXT[API_TEXT.index("## 数据字典"):]
    entity_fields: dict[str, list[str]] = defaultdict(list)
    field_enum: dict[tuple[str, str], str] = {}
    for line in dd_part.splitlines():
        if line.startswith("| ") and not line.startswith("| 实体/接口") and not line.startswith("|-"):
            cells = [c.strip() for c in line.strip().strip("|").split("|")]
            if len(cells) == 8:
                entity_fields[cells[0]].append(cells[1])
                field_enum[(cells[0], cells[1])] = cells[5]

    blocks = load_task_blocks()
    errors: list[str] = []
    all_step_text = "\n".join(b for _, b in blocks.values())
    prog_text = (ROOT / "docs/plan/project-progress.md").read_text(encoding="utf-8")
    prog_pool = prog_text[prog_text.index("## 任务池"):prog_text.index("## 模块索引")]
    combined = all_step_text + "\n" + prog_pool

    # 1. 已知错误字段/旧错误写法硬禁用（在任务卡和任务池中 0 残留）
    forbidden_patterns = [
        (r"\brawMarkdown\b", "使用了契约不存在的 rawMarkdown（应为 rawBodyMarkdown）"),
        (r"sourceRef\s*=\s*\{[^}]*\bref\s*:", "sourceRef 使用了错误的 ref 键（应为 key）"),
        (r"`u-1`|`u-2`", "uid 示例带 u- 前缀（契约要求纯数字字符串）"),
        (r"`mode-crop`|mode-crop（", "自造 category 枚举 mode-crop"),
        (r"hidden-copy|iframe-unlisted", "自造 category 枚举 hidden-copy / iframe-unlisted"),
        (r"inlinedCount|keptOnlineCount（导出", "导出摘要键名 inlinedCount 错误（应为 imageSummary 5 键）"),
        (r"(?<!resource)\bsetId\b（32 hex", "TempResourceRecord 字段名写成 setId"),
        (r"逐键过滤仅保留", "prefs 失败逐键过滤（契约要求删键回默认）"),
        (r"`result`（含 `isDirty`、`manualBackup`", "manualBackup 误放 result 内"),
        (r"1\|", "不会触发"),
    ]
    for pat, msg in forbidden_patterns:
        if pat == r"1\|":
            continue
        m = re.search(pat, combined)
        if m:
            errors.append(f"FORBIDDEN LEGACY PATTERN ({msg}): {m.group(0)} at ...{combined[max(0, m.start()-40):m.end()+40]}...")

    # 确认 manual-css / 两个去噪开关 / 关键字段正向存在
    required_global = [
        "denoiseHiddenFloat", "denoiseFeatureDensity", "manual-css",
        "relativePath", "fromCache", "batchId", "sha256", "sourceUrlHash",
        "FunnelMetrics", "metadataBlock", "rawBodyMarkdown",
        "Referrer-Policy", "X-Frame-Options", "no-cache", "immutable",
        "META_CHARSET_MISMATCH", "gb2312", "splitRatio",
    ]
    for kw in required_global:
        if kw not in combined:
            errors.append(f"MISSING REQUIRED KEYWORD GLOBALLY: {kw}")

    # 2. 按任务 ID 精确校验实体字段覆盖（字段名从数据字典动态解析）
    # 定位指定 title 关键词对应的任务 ID，避免编号微调后绑死
    def find_tid(keyword: str) -> str:
        found = [tid for tid, (_, body) in blocks.items() if keyword in body.split("\n\n任务 ID：")[0].splitlines()[1]]
        assert len(found) == 1, f"keyword {keyword} matched {found}"
        return found[0]

    tid_engine = find_tid("转换组合门面 `core/engine.ts`")
    tid_types = find_tid("领域类型、请求/响应 zod 模型")
    tid_meta = find_tid("出处块 `metadata` 与图片词法映射")
    tid_dto = find_tid("后端配置 `Settings`、限额常量")
    tid_img_svc = find_tid("图片批量下载服务 `image_service`")
    tid_tmp = find_tid("受控临时资源存储 `TempStore`")
    tid_exp = find_tid("导出器核心 `core/export`")
    tid_denoise = find_tid("流水线去噪排除段：Step 5–6")
    tid_ov = find_tid("三色去噪覆盖层模块")
    tid_contract = find_tid("字段级共享契约、错误/警告枚举")
    tid_fetch = find_tid("编码嗅探 `charset_sniff`")
    tid_assembly = find_tid("API-5、安全/限体中间件")

    # (实体名, 任务 ID 列表——至少其中一个块包含全部字段, 或要求某单块全含)
    checks = [
        ("ConversionResult", [tid_engine]),
        ("FunnelMetrics", [tid_engine]),
        ("ImageAsset", [tid_types]),
        ("ImageAsset", [tid_meta]),
        ("ImageItemResult", [tid_dto]),
        ("ImageItemResult", [tid_img_svc]),
        ("HealthResponse", [tid_dto]),
        ("RemovedRegion", [tid_contract] if False else [tid_denoise]),
        ("ExportArtifact", [tid_exp]),
    ]
    for ent, tids in checks:
        text = "\n".join(blocks[t][1] for t in tids)
        missing = [f for f in entity_fields.get(ent, []) if f not in text]
        if missing:
            errors.append(f"{ent} fields missing in {tids}: {missing}")

    # TempResourceRecord 12 字段：camelCase 或 snake_case 至少其一出现
    tmp_text = blocks[tid_tmp][1]
    tmp_missing = [f for f in entity_fields["TempResourceRecord"] if f not in tmp_text and snake(f) not in tmp_text]
    if tmp_missing:
        errors.append(f"TempResourceRecord fields missing in {tid_tmp}: {tmp_missing}")

    # ImageBatchResponse 3 字段在 DTO 与图片服务
    for tid in (tid_dto, tid_img_svc):
        btxt = blocks[tid][1]
        miss = [f for f in entity_fields["ImageBatchResponse"] if f not in btxt]
        if miss:
            errors.append(f"ImageBatchResponse fields missing in {tid}: {miss}")

    # RemovedRegion.category 9 枚举值从数据字典解析，全部必须在去噪与覆盖层任务中出现
    cat_cell = field_enum[("RemovedRegion", "category")]
    cat_enums = re.findall(r"`([a-z-]+)`", cat_cell)
    print(f"Parsed RemovedRegion.category enums ({len(cat_enums)}): {cat_enums}")
    for tid in (tid_denoise, tid_ov):
        btxt = blocks[tid][1]
        miss_cat = [c for c in cat_enums if f"`{c}`" not in btxt and c not in btxt]
        if miss_cat:
            errors.append(f"category enums missing in {tid}: {miss_cat}")

    # WarningItem.code 与 QualityWarning.code 枚举解析
    wi_codes = re.findall(r"`([A-Z0-9_]+)`", field_enum[("WarningItem", "code")])
    qw_codes = re.findall(r"`([A-Z0-9_]+)`", field_enum[("QualityWarning", "code")])
    assert len(wi_codes) == 9 and len(qw_codes) == 12, f"enum parse size wrong: {len(wi_codes)}, {len(qw_codes)}"
    print(f"Parsed WarningItem codes ({len(wi_codes)}), QualityWarning codes ({len(qw_codes)})")
    contract_txt = blocks[tid_contract][1]
    miss_wi = [c for c in wi_codes if c not in contract_txt]
    miss_qw = [c for c in qw_codes if c not in contract_txt]
    if miss_wi:
        errors.append(f"WarningItem codes missing in contract task {tid_contract}: {miss_wi}")
    if miss_qw:
        errors.append(f"QualityWarning codes missing in contract task {tid_contract}: {miss_qw}")

    # 指定任务关键行为词断言
    specific_must = [
        (tid_denoise, ["denoiseHiddenFloat", "denoiseFeatureDensity", "manual-css"]),
        (tid_img_svc, ["relativePath", "fromCache", "batchId", "一一对应", "顺序"]),
        (tid_tmp, ["resourceSetId", "sourceUrlHash", "sha256", "独立 TTL", "新 `resourceId`"]),
        (tid_fetch, ["gb2312", "utf-8-sig", "utf-16", "META_CHARSET_MISMATCH", "details"]),
        (tid_assembly, ["Referrer-Policy", "X-Frame-Options", "immutable", "no-cache", "25MB"]),
        (tid_exp, ["localReady", "embedded", "keptOnline", "removed", "inlinedBytes"]),
        (tid_meta, ["`key`", "relativePath", "dataUriStore", "clientKey"]),
        (tid_fetch, ["gb2312", "META_CHARSET_MISMATCH"]),
    ]
    for tid, kws in specific_must:
        btxt = blocks[tid][1]
        for kw in kws:
            if kw not in btxt:
                errors.append(f"{tid} missing specific keyword {kw}")

    # URL 早期真实链路验证任务存在于 5D 且在 5C 整阶段收口任务（workbench_full）之前
    early_tid = find_tid("URL 主链路早期真实链路验证")
    full_tid = find_tid("三段漏斗条与工作台完整组装")
    if int(early_tid.split("-")[1]) >= int(full_tid.split("-")[1]):
        errors.append(f"early URL check {early_tid} must come before 5C closure {full_tid}")
    print(f"Early URL real-chain check task = {early_tid}; 5C closure = {full_tid}")

    for e in errors:
        print("ERROR:", e)
    print(f"CONTRACT ALIGNMENT CHECK errors={len(errors)}")
    return 1 if errors else 0


if __name__ == "__main__":
    raise SystemExit(main())
