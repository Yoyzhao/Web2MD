# -*- coding: utf-8 -*-
"""步骤 4 任务数据预检：编号、阶段分布、DAG 前向依赖、表格竖线、反引号配对、中文占位、链接锚点。"""
from __future__ import annotations

import re
import sys
import urllib.parse
from collections import Counter
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))
ROOT = Path(r"E:\Desktop\Workspace2\Web2MD").resolve()

from tasks_data_a import TASKS_A  # noqa: E402
from tasks_data_b import TASKS_B  # noqa: E402
from tasks_data_c import TASKS_C  # noqa: E402
from tasks_data_d import TASKS_D  # noqa: E402
from tasks_data_e import TASKS_E  # noqa: E402

ALL = TASKS_A + TASKS_B + TASKS_C + TASKS_D + TASKS_E
BY_ID = {t["id"]: t for t in ALL}
NUM = {t["id"]: int(t["id"].split("-")[1]) for t in ALL}

REQUIRED_KEYS = [
    "id", "stage", "slice_label", "name", "scope", "impact_short", "goal", "in_scope", "out_scope",
    "impact_ui", "impact_api", "impact_data", "collab", "impl", "api_ref", "arch_ref", "env_ref", "rules_ref",
    "steps", "input_p", "output_p", "target_stage", "verifs", "common_v", "gate", "criteria", "evid_dir",
    "clues", "risk", "compat", "rollback", "deps", "order", "block_next", "modules",
]

STAGE_BASE = Path("docs/plan/tasks/M1")


def iter_strings(obj):
    if isinstance(obj, str):
        yield obj
    elif isinstance(obj, (list, tuple)):
        for x in obj:
            yield from iter_strings(x)
    elif isinstance(obj, dict):
        for v in obj.values():
            yield from iter_strings(v)


def strip_inline_code(line: str) -> str:
    return re.sub(r"`[^`]*`", lambda m: " " * len(m.group(0)), line)


def slugify(heading: str) -> str:
    h = re.sub(r"<[^>]+>", "", heading)
    h = re.sub(r"!?\[([^\]]*)\]\([^)]*\)", r"\1", h)
    h = re.sub(r"[`*_~]", "", h).strip().lower()
    chars = []
    for ch in h:
        if ch.isalnum() or ch in ("-", "_", " "):
            chars.append(ch)
        elif ord(ch) > 127 and ch.isalnum():
            chars.append(ch)
    return re.sub(r"\s+", "-", "".join(chars).strip())


def build_anchors(path: Path) -> set[str]:
    anchors, used = set(), {}
    for line in path.read_text(encoding="utf-8-sig").splitlines():
        s = line.strip()
        if s.startswith("```") or s.startswith("~~~"):
            continue
        for m in re.finditer(r'<a\s+(?:id|name)="([^"]+)"', line, re.I):
            anchors.add(m.group(1))
        hm = re.match(r"^#{1,6}\s+(.+?)\s*$", line)
        if hm:
            base = slugify(re.sub(r"\s+#+\s*$", "", hm.group(1)))
            n = used.get(base, 0)
            used[base] = n + 1
            anchors.add(base if n == 0 else f"{base}-{n}")
    return anchors


def main() -> int:
    errors: list[str] = []
    ids = [t["id"] for t in ALL]
    expected = [f"T-{i:03d}" for i in range(1, 44)]
    if ids != expected:
        errors.append(f"ID sequence mismatch: {ids[:5]} ... total={len(ids)}")

    stage_counts = Counter(t["stage"] for t in ALL)
    expected_stages = {"5A": 3, "5B": 3, "5C": 15, "5D": 9, "6": 3, "7": 2, "8": 6, "9": 2}
    if dict(stage_counts) != expected_stages:
        errors.append(f"Stage counts mismatch: {dict(stage_counts)} vs {expected_stages}")

    anchor_cache: dict[Path, set[str]] = {}

    for t in ALL:
        tid = t["id"]
        missing = [k for k in REQUIRED_KEYS if k not in t]
        if missing:
            errors.append(f"{tid} MISSING KEYS: {missing}")
        if len(t.get("verifs", [])) < 2:
            errors.append(f"{tid} too few verifs")
        for v in t.get("verifs", []):
            if len(v) != 5:
                errors.append(f"{tid} verif tuple len != 5")

        # 表格单元格字段：不得含未转义竖线
        cell_texts = [t["name"], t["scope"], t["slice_label"], t["impact_short"]]
        for v in t.get("verifs", []):
            cell_texts.extend(v)
        for s in cell_texts:
            if re.search(r"(?<!\\)\|", s) or "\\\\|" in s:
                errors.append(f"{tid} UNESCAPED PIPE in cell: {s[:90]}")

        # 全字段：反引号配对偶数 & 非代码段中文尖括号占位
        for key, val in t.items():
            if key == "id":
                continue
            for s in iter_strings(val):
                if s.count("`") % 2 != 0:
                    errors.append(f"{tid}.{key} ODD BACKTICKS ({s.count('`')}): {s[:120]}")
                clean = strip_inline_code(s)
                for ph in re.findall(r"<[一-龥][^<>]{0,60}>", clean):
                    errors.append(f"{tid}.{key} CHINESE_PLACEHOLDER: {ph} in {s[:100]}")

        # 链接检查（相对于 STEP 文件所在目录解析）
        base_dir = (ROOT / STAGE_BASE).resolve()
        for s in iter_strings(t):
            clean = re.sub(r"`[^`]*`", "", s)
            for m in re.finditer(r"(?<!!)\[[^\]]*\]\(([^)]+)\)", clean):
                target = m.group(1).strip()
                if target.startswith(("http://", "https://", "mailto:")):
                    continue
                frag, path_part = "", target
                if "#" in target:
                    path_part, frag = target.split("#", 1)
                path_part, frag = urllib.parse.unquote(path_part), urllib.parse.unquote(frag)
                cand = (base_dir / path_part).resolve() if path_part else base_dir
                if not cand.is_file():
                    errors.append(f"{tid} BROKEN LINK FILE: {target}")
                    continue
                if frag and cand.suffix.lower() == ".md":
                    if cand not in anchor_cache:
                        anchor_cache[cand] = build_anchors(cand)
                    if frag not in anchor_cache[cand]:
                        errors.append(f"{tid} BROKEN ANCHOR: {target}")

        # deps 中引用的 T-XXX 必须是更早编号任务（DAG 无环且顺序一致）
        for ref in re.findall(r"T-\d{3}", t.get("deps", "")):
            if ref not in BY_ID:
                errors.append(f"{tid} UNKNOWN TASK REF: {ref}")
            elif NUM[ref] >= NUM[tid]:
                errors.append(f"{tid} FORWARD/SELF DEP REF: {ref}")

    # 汇总统计 PRD P0 引用覆盖
    p0_mentions = set()
    for t in ALL:
        txt = " ".join(iter_strings(t))
        for m in re.findall(r"P0-(?:10|[1-9])", txt):
            p0_mentions.add(m)
    print("P0 mentions:", sorted(p0_mentions))
    if len(p0_mentions) != 10:
        errors.append(f"P0 mention coverage incomplete: {p0_mentions}")

    for e in errors:
        print("ERROR:", e)
    print(f"DATA CHECK tasks={len(ALL)} stage_counts={dict(stage_counts)} errors={len(errors)}")
    return 1 if errors else 0


if __name__ == "__main__":
    raise SystemExit(main())
