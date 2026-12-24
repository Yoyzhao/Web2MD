# -*- coding: utf-8 -*-
"""合并 v2 各分片为最终 52 个任务列表：分配连续编号、替换 key 引用占位符、生成 deps 并做数据级硬校验。"""
from __future__ import annotations

import re
from collections import Counter

from v2_lib import KEY_ORDER, finalize_deps
from v2_part1 import build_part1
from v2_part2a import build_part2a
from v2_part2b import build_part2b


def _map_strings(obj, fn):
    if isinstance(obj, str):
        return fn(obj)
    if isinstance(obj, list):
        return [_map_strings(x, fn) for x in obj]
    if isinstance(obj, tuple):
        return tuple(_map_strings(x, fn) for x in obj)
    if isinstance(obj, dict):
        return {k: _map_strings(v, fn) for k, v in obj.items()}
    return obj


def load_v2_tasks() -> list[dict]:
    merged: dict[str, dict] = {}
    for part in (build_part1(), build_part2a(), build_part2b()):
        for k, v in part.items():
            assert k not in merged, f"duplicate key {k}"
            assert v["key"] == k, f"key mismatch {k} vs {v['key']}"
            merged[k] = v

    assert len(KEY_ORDER) == 52, f"KEY_ORDER len={len(KEY_ORDER)}"
    assert set(merged.keys()) == set(KEY_ORDER), (
        f"missing keys: {set(KEY_ORDER) - set(merged.keys())}; extra keys: {set(merged.keys()) - set(KEY_ORDER)}"
    )

    key_to_id = {k: f"T-{i:03d}" for i, k in enumerate(KEY_ORDER, 1)}
    tasks: list[dict] = []
    for k in KEY_ORDER:
        t = merged[k]
        deps_keys = list(t.get("deps_keys", []))
        # 保证 deps_keys 严格引用更早执行的任务
        for dk in deps_keys:
            assert dk in key_to_id, f"{k} unknown dep key {dk}"
            assert KEY_ORDER.index(dk) < KEY_ORDER.index(k), f"{k} has non-earlier dep {dk}"
        deps_extra = t.pop("deps_extra", "")
        t["deps"] = finalize_deps(deps_keys, key_to_id, extra=deps_extra)
        t["id"] = key_to_id[k]
        t.pop("deps_keys", None)
        t = _map_strings(t, lambda s: re.sub(r"\{\{ref:([a-zA-Z0-9_]+)\}\}", lambda m: key_to_id.get(m.group(1), "__UNRESOLVED__"), s))
        assert "__UNRESOLVED__" not in repr(t), f"{k} unresolved ref key"
        assert "{{ref:" not in repr(t) and "__UNRESOLVED__" not in repr(t), f"{k} leftover ref braces"
        tasks.append(t)

    # 数据预检（严格防坑断言）
    stage_counts = Counter(t["stage"] for t in tasks)
    expected_stages = {"5A": 3, "5B": 3, "5C": 21, "5D": 12, "6": 3, "7": 2, "8": 6, "9": 2}
    assert dict(stage_counts) == expected_stages, f"stage counts {stage_counts}"

    errors: list[str] = []

    def walk(obj, path=""):
        if isinstance(obj, str):
            if "\r" in obj or "\n" in obj or "\t" in obj:
                errors.append(f"CTRL CHAR at {path}")
            if obj.count("`") % 2 != 0:
                errors.append(f"ODD BACKTICKS at {path}: {obj[:80]}")
        elif isinstance(obj, (list, tuple)):
            for i, x in enumerate(obj):
                walk(x, f"{path}[{i}]")
        elif isinstance(obj, dict):
            for k2, v in obj.items():
                walk(v, f"{path}.{k2}")

    for t in tasks:
        tid = t["id"]
        walk(t, tid)
        for s in [t["name"], t["scope"], t["slice_label"], t["impact_short"]] + [x for v in t["verifs"] for x in v]:
            if re.search(r"(?<!\\)\|", s) or "\\\\|" in s:
                errors.append(f"PIPE in cell {tid}: {s[:60]}")
        # deps 中引用的 T 编号必须严格小于当前任务编号
        cur_n = int(tid.split("-")[1])
        for m in re.findall(r"\bT-\d{3}\b", t["deps"]):
            if int(m.split("-")[1]) >= cur_n:
                errors.append(f"DEP NOT EARLIER {tid} -> {m}")

    if errors:
        raise AssertionError("V2 data errors:\n" + "\n".join(errors[:40]))
    return tasks


TASKS_V2 = load_v2_tasks()

if __name__ == "__main__":
    print(f"V2 DATA OK: count={len(TASKS_V2)}, stages={dict(Counter(t['stage'] for t in TASKS_V2))}")
    sizes = sorted(((len(repr(t)), t["id"], t["name"][:28]) for t in TASKS_V2), reverse=True)[:8]
    print("Largest 8 task repr sizes:")
    for s in sizes:
        print(" ", s)
