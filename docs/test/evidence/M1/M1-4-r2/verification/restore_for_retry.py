import hashlib
import json
import shutil
from pathlib import Path

ROOT = Path(r"E:\Desktop\Workspace2\Web2MD")
SUB = ROOT / "docs/test/evidence/M1/M1-4-r2/submission-snapshot"
m = json.loads((SUB / "manifest.json").read_text(encoding="utf-8"))
hm = {e["path"]: e["sha256"] for e in m["files"]}

for rel in ("docs/plan/project-progress.md", ".gitignore"):
    shutil.copy2(SUB / rel, ROOT / rel)
    actual = hashlib.sha256((ROOT / rel).read_bytes()).hexdigest()
    assert actual == hm[rel], f"restore mismatch for {rel}"
    print("Restored from submission snapshot:", rel, actual[:16])
