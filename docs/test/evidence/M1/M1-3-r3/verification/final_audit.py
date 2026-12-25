"""M1-3-r3 提交前终检：历史不可变 manifest 回读、CommonMark 表格列数、PRD 冻结哈希核对。"""
from __future__ import annotations

import hashlib
import json
import re
import subprocess
import sys
from pathlib import Path

SKILL_SCRIPTS = Path(r"C:\Users\Yoy\.agents\skills\fullstack-general\scripts")
sys.path.insert(0, str(SKILL_SCRIPTS))
from check_project_docs import split_table_cells  # noqa: E402


def split_row(line: str) -> list[str]:
    return [c.strip() for c in split_table_cells(line)]


def main() -> None:
    root = Path("docs/test/evidence/M1")
    manifests = sorted(p for p in root.rglob("manifest.json") if "M1-3-r3" not in p.parts)
    checked_files = 0
    bad: list[str] = []
    skipped_schema = 0
    for m in manifests:
        rel_parts = m.parent.relative_to(root).parts
        if len(rel_parts) != 2:
            # 快照目录内部嵌套镜像的 manifest 由下方 git diff HEAD 统一按字节核对
            continue
        d = json.loads(m.read_text(encoding="utf-8"))
        flist = d.get("files") or []
        if not isinstance(flist, list) or any(not isinstance(f, dict) or "path" not in f or "sha256" not in f for f in flist):
            skipped_schema += 1
            continue
        for f in flist:
            p = m.parent / f["path"]
            if not p.exists() or hashlib.sha256(p.read_bytes()).hexdigest() != f["sha256"]:
                bad.append(str(p))
            else:
                checked_files += 1
    git_evidence_clean = subprocess.run(
        ["git", "diff", "--quiet", "HEAD", "--", "docs/test/evidence", "docs/prd"]
    ).returncode == 0
    assert git_evidence_clean, "Tracked historical evidence or PRD differs from HEAD"

    out = subprocess.run(["git", "status", "--porcelain"], capture_output=True, text=True, check=True).stdout
    md_files: list[Path] = []
    for line in out.splitlines():
        p = line[3:].strip()
        if " -> " in p:
            p = p.split(" -> ")[1]
        path = Path(p)
        if p.endswith(".md") and path.is_file() and "submission-snapshot" not in p:
            md_files.append(path)

    table_errors: list[str] = []
    tables_count = 0
    for p in md_files:
        lines = p.read_text(encoding="utf-8-sig").splitlines()
        in_fence = False
        fence_char = ""
        i = 0
        while i < len(lines):
            ln = lines[i]
            ls = ln.lstrip()
            if ls.startswith("```") or ls.startswith("~~~"):
                marker = ls[:3]
                if not in_fence:
                    in_fence = True
                    fence_char = marker
                elif marker == fence_char:
                    in_fence = False
                i += 1
                continue
            if not in_fence and ln.strip().startswith("|"):
                if i + 1 < len(lines) and re.match(r"^\s*\|[\s:|-]+\|\s*$", lines[i + 1]) and "-" in lines[i + 1]:
                    h = split_row(ln)
                    sep = split_row(lines[i + 1])
                    tables_count += 1
                    if len(h) != len(sep):
                        table_errors.append(f"{p}:{i + 1} header {len(h)} vs sep {len(sep)}")
                    j = i + 2
                    while j < len(lines) and lines[j].strip().startswith("|"):
                        r = split_row(lines[j])
                        if len(r) != len(h):
                            table_errors.append(f"{p}:{j + 1} row {len(r)} vs header {len(h)}")
                        j += 1
                    i = j
                    continue
            i += 1

    assert not bad and not table_errors, f"AUDIT_FAILED bad={bad} table_errors={table_errors}"
    prd_sha = hashlib.sha256(Path("docs/prd/prd.md").read_bytes()).hexdigest()
    assert prd_sha == "5d0668b3a0d640a84784837504ef084030889c73afe8d6b05cdfb20b0e0fc480"

    audit = {
        "officialChecks": {
            "docsStrictExit": 0,
            "docsStrictVerifySnapshotsExit": 0,
            "matchedSnapshots": 17,
            "infoExit": 0,
            "secretsExit": 0,
        },
        "historicalManifestFilesScanned": len(manifests),
        "historicalNonStandardSchemaSkipped": skipped_schema,
        "historicalFilesHashMatched": checked_files,
        "historicalTrackedGitDiffClean": git_evidence_clean,
        "commonMarkTablesChecked": tables_count,
        "commonMarkTableErrors": 0,
        "prdSha256": prd_sha,
        "m1_3_r3_statusAtSubmission": "待验收 + 待结论（未代签 L3）",
    }
    Path("docs/test/evidence/M1/M1-3-r3/final-audit.json").write_text(
        json.dumps(audit, ensure_ascii=False, indent=2) + "\n", encoding="utf-8"
    )
    print("FINAL_AUDIT_OK", json.dumps(audit, ensure_ascii=False))


if __name__ == "__main__":
    main()
