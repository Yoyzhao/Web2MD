# -*- coding: utf-8 -*-
"""步骤 4 提交前预检：运行 build_step4 默认模式 + 官方脚本 + doc_check + 任务一致性检查。"""
from __future__ import annotations

import subprocess
import sys
from pathlib import Path

ROOT = Path(r"E:\Desktop\Workspace2\Web2MD").resolve()
VER = ROOT / "docs/test/evidence/M1/M1-4-r1/verification"
SKILL_SCRIPTS = Path(r"C:\Users\Yoy\.agents\skills\fullstack-general\scripts")


def run(cmd: list[str]) -> tuple[int, str]:
    p = subprocess.run(cmd, cwd=str(ROOT), capture_output=True, text=True, encoding="utf-8", errors="replace")
    out = (p.stdout or "") + (p.stderr or "")
    return p.returncode, out


def main() -> int:
    logs: list[str] = []
    all_ok = True

    steps: list[tuple[str, list[str]]] = [
        ("build_step4(default)", [sys.executable, "-B", str(VER / "build_step4.py")]),
        ("official check_local_secrets", [sys.executable, "-B", str(SKILL_SCRIPTS / "check_local_secrets.py"), "--root", "."]),
        ("official check_project_info", [sys.executable, "-B", str(SKILL_SCRIPTS / "check_project_info.py"), "--root", ".", "docs/info/dev/dev-info.md"]),
        ("tasks consistency (precheck)", [sys.executable, "-B", str(VER / "check_tasks_consistency.py")]),
    ]
    doc_files = [
        "docs/prd/prd.md",
        "docs/rules/project-rules.md",
        "docs/info/dev/dev-info.md",
        "docs/tech/tech-arch.md",
        "docs/tech/api-contract.md",
        "docs/tech/INDEX.md",
        "docs/tech/research/tech-stack-selection.md",
        "docs/plan/project-dev-plan.md",
        "docs/plan/project-progress.md",
    ]
    doc_files += sorted("docs/tech/arch/" + p.name for p in (ROOT / "docs/tech/arch").glob("ADR-*.md"))
    doc_files += [f"docs/plan/tasks/M1/STEP-{s}.md" for s in ("5A", "5B", "5C", "5D", "6", "7", "8", "9")]
    steps.append(("doc_check all", [sys.executable, "-B", str(VER / "doc_check.py"), *doc_files]))

    for name, cmd in steps:
        rc, out = run(cmd)
        logs.append(f"=== {name} (exit={rc}) ===\n{out.strip()}\n")
        print(f"[{name}] exit={rc}")
        if rc != 0:
            all_ok = False
            for line in out.splitlines():
                if "ERROR" in line or "error" in line.lower() or "Traceback" in line or "Error" in line or "PRD" in line:
                    print("   ", line[:240])

    (VER / "precheck-output.txt").write_text("\n".join(logs), encoding="utf-8")
    print("PRECHECK_RESULT:", "ALL_PASS" if all_ok else "FAILED")
    return 0 if all_ok else 1


if __name__ == "__main__":
    raise SystemExit(main())
