# -*- coding: utf-8 -*-
"""M1-4-r2 提交前预检：默认模式生成 + 官方脚本 + doc_check + 52 任务一致性 + 契约字段对齐终检。"""
from __future__ import annotations

import shutil
import subprocess
import sys
from pathlib import Path

ROOT = Path(r"E:\Desktop\Workspace2\Web2MD").resolve()
V1_VER = ROOT / "docs/test/evidence/M1/M1-4-r1/verification"
VER = ROOT / "docs/test/evidence/M1/M1-4-r2/verification"
SKILL_SCRIPTS = Path(r"C:\Users\Yoy\.agents\skills\fullstack-general\scripts")

# 复用 v1 持久 doc_check.py
shutil.copy2(V1_VER / "doc_check.py", VER / "doc_check.py")


def run(cmd: list[str]) -> tuple[int, str]:
    p = subprocess.run(cmd, cwd=str(ROOT), capture_output=True, text=True, encoding="utf-8", errors="replace")
    return p.returncode, (p.stdout or "") + (p.stderr or "")


def main() -> int:
    doc_files = [
        "docs/prd/prd.md", "docs/rules/project-rules.md", "docs/info/dev/dev-info.md",
        "docs/tech/tech-arch.md", "docs/tech/api-contract.md", "docs/tech/INDEX.md",
        "docs/tech/research/tech-stack-selection.md",
        "docs/plan/project-dev-plan.md", "docs/plan/project-progress.md",
    ]
    doc_files += sorted("docs/tech/arch/" + p.name for p in (ROOT / "docs/tech/arch").glob("ADR-*.md"))
    doc_files += [f"docs/plan/tasks/M1/STEP-{s}.md" for s in ("5A", "5B", "5C", "5D", "6", "7", "8", "9")]

    steps = [
        ("build_step4_v2 (default)", [sys.executable, "-B", str(VER / "build_step4_v2.py")]),
        ("official check_local_secrets", [sys.executable, "-B", str(SKILL_SCRIPTS / "check_local_secrets.py"), "--root", "."]),
        ("official check_project_info", [sys.executable, "-B", str(SKILL_SCRIPTS / "check_project_info.py"), "--root", ".", "docs/info/dev/dev-info.md"]),
        ("doc_check all 21 files", [sys.executable, "-B", str(VER / "doc_check.py"), *doc_files]),
        ("tasks consistency v2 (precheck)", [sys.executable, "-B", str(VER / "check_tasks_v2.py")]),
        ("contract alignment (fields/enums)", [sys.executable, "-B", str(VER / "check_contract_alignment.py")]),
    ]
    logs, ok = [], True
    for name, cmd in steps:
        rc, out = run(cmd)
        logs.append(f"=== {name} (exit={rc}) ===\n{out.strip()}\n")
        print(f"[{name}] exit={rc}")
        if rc != 0:
            ok = False
            for line in out.splitlines():
                if "ERROR" in line or "Error" in line or "Assertion" in line or "Traceback" in line:
                    print("   ", line[:260])
    (VER / "precheck-output.txt").write_text("\n".join(logs), encoding="utf-8")
    print("PRECHECK_V2_RESULT:", "ALL_PASS" if ok else "FAILED")
    return 0 if ok else 1


if __name__ == "__main__":
    raise SystemExit(main())
