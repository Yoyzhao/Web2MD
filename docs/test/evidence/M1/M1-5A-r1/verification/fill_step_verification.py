# -*- coding: utf-8 -*-
"""回填 STEP-5A.md 指定任务的「验证与验收」表第 6/7 列（仅更新实际结果与证据列，不动其他列）。"""
from __future__ import annotations

import re
import sys
from pathlib import Path

STEP_PATH = Path(r"E:\Desktop\Workspace2\Web2MD\docs\plan\tasks\M1\STEP-5A.md")


def fill_rows(tid: str, results: list[tuple[str, str]]) -> None:
    text = STEP_PATH.read_text(encoding="utf-8")
    anchor = f'<a id="{tid.lower()}"></a>'
    s = text.index(anchor)
    nxt = text.find("<a id=\"t-", s + len(anchor))
    e = nxt if nxt != -1 else text.index("\n## 阶段完成结果", s)
    blk = text[s:e]

    lines = blk.splitlines()
    new_lines = []
    in_table = False
    table_idx = -1
    filled = 0
    for line in lines:
        if line.startswith("| 验收内容与依据 |"):
            in_table = True
            table_idx = 0
            new_lines.append(line)
            continue
        if in_table:
            if line.strip().startswith("|---"):
                new_lines.append(line)
                continue
            if line.strip().startswith("|"):
                cells = [c.strip() for c in re.split(r"(?<!\\)\|", line.strip().strip("|"))]
                assert len(cells) == 7, f"{tid} bad row cells {len(cells)}"
                if table_idx < len(results):
                    actual, evid = results[table_idx]
                    cells[5] = actual
                    cells[6] = evid
                    filled += 1
                new_lines.append("| " + " | ".join(cells) + " |")
                table_idx += 1
                continue
            else:
                in_table = False
        new_lines.append(line)
    assert filled == len(results), f"{tid} filled={filled} expected={len(results)}"
    new_blk = "\n".join(new_lines)
    STEP_PATH.write_text(text[:s] + new_blk + text[e:], encoding="utf-8")
    print(f"FILLED verification table for {tid} ({filled} rows)")


if __name__ == "__main__":
    pass
