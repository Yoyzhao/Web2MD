# -*- coding: utf-8 -*-
"""步骤 4 M1-4-r2 任务组装公共库：旧任务深拷贝转换、key 引用占位、公共引用模板与 52 任务顺序表。"""
from __future__ import annotations

import copy
import re
import sys
from pathlib import Path

OLD_VER = Path(r"E:\Desktop\Workspace2\Web2MD\docs\test\evidence\M1\M1-4-r1\verification")
sys.path.insert(0, str(OLD_VER))

from tasks_data_a import TASKS_A  # noqa: E402
from tasks_data_b import TASKS_B  # noqa: E402
from tasks_data_c import TASKS_C  # noqa: E402
from tasks_data_d import TASKS_D  # noqa: E402
from tasks_data_e import TASKS_E  # noqa: E402

OLD_BY_ID = {t["id"]: t for t in (TASKS_A + TASKS_B + TASKS_C + TASKS_D + TASKS_E)}

# 旧任务 ID -> 新方案逻辑 key（未拆任务一一对应；被拆任务给主承接默认 key，deps 一律显式重写）
OLD_TO_KEY = {
    "T-001": "design_tokens",
    "T-002": "proto_layout",
    "T-003": "proto_compare",
    "T-004": "state_matrix",
    "T-005": "contract_fields",
    "T-006": "contract_frontend",
    "T-007": "fe_init",
    "T-008": "fe_types",
    "T-009": "pipe_p1_clean",
    "T-010": "pipe_p1_clean",
    "T-011": "pipe_p2_scope",
    "T-012": "pipe_p2_scope",
    "T-013": "pipe_p3_denoise",
    "T-014": "pipe_p4_output",
    "T-015": "turndown",
    "T-016": "meta_images",
    "T-017": "engine_facade",
    "T-018": "export_core",
    "T-019": "controller",
    "T-020": "ui_inputs_toolbar",
    "T-021": "workbench_full",
    "T-022": "be_init",
    "T-023": "be_config_dto",
    "T-024": "be_ssrf",
    "T-025": "be_fetch_api",
    "T-026": "temp_store",
    "T-027": "file_parse_api",
    "T-028": "image_service_api",
    "T-029": "app_assembly",
    "T-030": "be_quality_close",
    "T-031": "int_url",
    "T-032": "int_file",
    "T-033": "int_image_export",
    "T-034": "e2e_main",
    "T-035": "e2e_degrade",
    "T-036": "test_plan",
    "T-037": "bench_assets",
    "T-038": "test_func",
    "T-039": "test_perf",
    "T-040": "test_sec",
    "T-041": "test_regress",
    "T-042": "deploy_doc",
    "T-043": "deploy_final",
}

# 52 个任务的执行顺序 key 表（新编号严格按此顺序分配 T-001..T-052）
KEY_ORDER = [
    # 5A (1-3)
    "design_tokens", "proto_layout", "proto_compare",
    # 5B (4-6)
    "state_matrix", "contract_fields", "contract_frontend",
    # URL 切片最小闭环 - 5C 前端 15 项 (7-21)
    "fe_init", "fe_types", "pipe_p1_clean", "pipe_p2_scope", "pipe_p3_denoise", "pipe_p4_output",
    "turndown", "render_mod", "meta_images", "engine_facade", "api_layer", "reducer_prefs", "controller",
    "base_compare_ui", "url_shell_ui",
    # URL 切片最小闭环 - 5D 后端 5 项 (22-26)
    "be_init", "be_config_dto", "be_ssrf", "be_fetch_api", "url_early_check",
    # 5C 剩余 6 项 (27-32)
    "export_core", "ui_inputs_toolbar", "ui_export_feedback", "overlay_removed", "picker_ui", "workbench_full",
    # 5D 剩余 7 项 (33-39)
    "temp_store", "archive_domain", "file_parse_api", "image_guard", "image_service_api", "app_assembly", "be_quality_close",
    # 6 (40-42)
    "int_url", "int_file", "int_image_export",
    # 7 (43-44)
    "e2e_main", "e2e_degrade",
    # 8 (45-50)
    "test_plan", "bench_assets", "test_func", "test_perf", "test_sec", "test_regress",
    # 9 (51-52)
    "deploy_doc", "deploy_final",
]

DEFAULT_RULES_REF = "[project-rules.md](../../../rules/project-rules.md) 第 1～4 节（北极星最高准则、术语、技术栈与转换正确性硬约束、安全与数据边界）"
DEFAULT_ENV_REF = "[dev-info.md](../../../info/dev/dev-info.md) 第 1～5 节与第 7 节（精确版本、目录入口、命令、固定端口 5180/18080、环境变量键名）"


def ref(key: str) -> str:
    return "{{ref:" + key + "}}"


def _convert_old_refs(text: str) -> str:
    def sub(m: re.Match) -> str:
        old_id = m.group(0)
        k = OLD_TO_KEY.get(old_id)
        return ref(k) if k else old_id

    return re.sub(r"\bT-\d{3}\b", sub, text)


def _walk_convert(obj):
    if isinstance(obj, str):
        return _convert_old_refs(obj)
    if isinstance(obj, list):
        return [_walk_convert(x) for x in obj]
    if isinstance(obj, tuple):
        return tuple(_walk_convert(x) for x in obj)
    if isinstance(obj, dict):
        return {k: _walk_convert(v) for k, v in obj.items()}
    return obj


def adapt_old(old_id: str, key: str, stage: str, deps_keys: list[str], overrides: dict | None = None) -> dict:
    t = copy.deepcopy(OLD_BY_ID[old_id])
    t = _walk_convert(t)
    t["key"] = key
    t["id"] = "PENDING"
    t["stage"] = stage
    t["deps_keys"] = deps_keys
    if overrides:
        t.update(overrides)
    return t


def make_task(
    key: str,
    stage: str,
    name: str,
    scope: str,
    slice_label: str,
    impact_short: str,
    goal: str,
    in_scope: list[str],
    out_scope: list[str],
    impact_ui: str,
    impact_api: str,
    impact_data: str,
    collab: str,
    impl: list[str],
    api_ref: str,
    arch_ref: str,
    steps: list[str],
    input_p: str,
    output_p: list[str],
    target_stage: str,
    verifs: list[tuple[str, str, str, str, str]],
    gate: str,
    criteria: list[str],
    evid_dir: str,
    deps_keys: list[str],
    order: str,
    block_next: str,
    modules: list[str],
    risk: str = "局部实现偏差导致与契约不一致。",
    compat: str = "无（首轮开发，严格遵循已冻结共享契约）。",
    rollback: str = "回退本任务新增文件或按本任务前快照恢复对应改动文件，保留验证证据。",
    common_v: str = "在对应包工作目录执行测试与静态检查，测试临时文件用受控临时目录并在结束后清理；浏览器验证使用独立隔离环境。",
    clues: list[str] | None = None,
    env_ref: str = DEFAULT_ENV_REF,
    rules_ref: str = DEFAULT_RULES_REF,
) -> dict:
    return dict(
        key=key, id="PENDING", stage=stage, slice_label=slice_label, name=name, scope=scope,
        impact_short=impact_short, goal=goal, in_scope=in_scope, out_scope=out_scope,
        impact_ui=impact_ui, impact_api=impact_api, impact_data=impact_data, collab=collab,
        impl=impl, api_ref=api_ref, arch_ref=arch_ref, env_ref=env_ref, rules_ref=rules_ref,
        steps=steps, input_p=input_p, output_p=output_p, target_stage=target_stage,
        verifs=verifs, common_v=common_v, gate=gate, criteria=criteria, evid_dir=evid_dir,
        clues=clues or ["2026-12-24 待验证线索：无额外未证实假设；实现阈值与行为以已验收 PRD、tech-arch 与 api-contract 数据字典为准。"],
        risk=risk, compat=compat, rollback=rollback,
        deps_keys=deps_keys, order=order, block_next=block_next, modules=modules,
    )


def finalize_deps(dep_keys: list[str], key_to_id: dict[str, str], extra: str = "") -> str:
    if not dep_keys and not extra:
        return "无（首个任务；前置基线为已验收 PRD v0.7 与 tech-arch/api-contract v1.1）。"
    parts = []
    if dep_keys:
        tids = "、".join(key_to_id[k] for k in dep_keys)
        parts.append(f"前置任务：{tids}（均须先完成并通过任务级验证）")
    if extra:
        parts.append(extra)
    return "；".join(parts)
