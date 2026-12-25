"""构建 M1-5D-r2 不可变提交快照并核对源文件/快照/manifest 三方 SHA-256 一致。"""

from __future__ import annotations

import hashlib
import json
import shutil
from datetime import datetime, timezone, timedelta
from pathlib import Path

ROOT = Path(__file__).resolve().parents[6]
EV_DIR = ROOT / "docs/test/evidence/M1/M1-5D-r2"
SNAP = EV_DIR / "submission-snapshot"

FILES = [
    "server/app/core/config.py",
    "server/app/__main__.py",
    "server/.env.example",
    "server/tests/test_config_logging_schemas.py",
    "server/tests/test_startup_bind.py",
    "docs/plan/project-progress.md",
    "docs/plan/tasks/M1/STEP-5D.md",
    "docs/plan/project-dev-plan.md",
    "docs/info/dev/dev-info.md",
    "docs/debug/bug-record.md",
    "docs/debug/bug-index.md",
    "README.md",
    "docs/deploy/项目部署文档.md",
    "docs/test/README.md",
    "docs/test/evidence/M1/M1-5D-r2/m1-5d-r2-verification.json",
    "docs/test/evidence/M1/M1-5D-r2/structure-check-5d-r2.json",
    "docs/test/evidence/M1/M1-5D-r2/scripts/run_m1_5d_r2_gates.py",
    "docs/test/evidence/M1/M1-5D-r2/scripts/build_submission_snapshot.py",
]


def sha(p: Path) -> str:
    return hashlib.sha256(p.read_bytes()).hexdigest()


def main() -> int:
    SNAP.mkdir(parents=True, exist_ok=True)
    entries = []
    for rel in FILES:
        src = ROOT / rel
        dst = SNAP / rel
        assert src.is_file(), f"源文件不存在: {src}"
        dst.parent.mkdir(parents=True, exist_ok=True)
        shutil.copyfile(src, dst)
        entries.append({"path": rel, "sha256": sha(src), "sizeBytes": src.stat().st_size})

    manifest = {
        "revision": "M1-5D-r2",
        "milestone": "M1",
        "stage": "5D",
        "createdAt": datetime.now(timezone(timedelta(hours=8))).isoformat(timespec="seconds"),
        "note": "Immutable submission snapshot for M1-5D-r2 (Bug-001 listen bind fix); do not overwrite.",
        "files": entries,
    }
    (SNAP / "manifest.json").write_text(json.dumps(manifest, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")

    mismatches = []
    for e in entries:
        rel = e["path"]
        s = sha(ROOT / rel)
        c = sha(SNAP / rel)
        if s != c or s != e["sha256"] or (ROOT / rel).stat().st_size != e["sizeBytes"]:
            mismatches.append(rel)

    verify = {
        "checkedAt": datetime.now(timezone(timedelta(hours=8))).isoformat(timespec="seconds"),
        "filesChecked": len(entries),
        "threeWaySha256Match": not mismatches,
        "mismatches": mismatches,
        "manifestSha256": sha(SNAP / "manifest.json"),
    }
    (EV_DIR / "submission-snapshot-verification.json").write_text(json.dumps(verify, ensure_ascii=False, indent=2), encoding="utf-8")
    print(json.dumps(verify, ensure_ascii=False))
    return 0 if not mismatches else 1


if __name__ == "__main__":
    raise SystemExit(main())
