import re
import shutil
from pathlib import Path

ROOT = Path(r"E:\Desktop\Workspace2\Web2MD")
api = (ROOT / "docs/tech/api-contract.md").read_text(encoding="utf-8")
for line in api.splitlines():
    if line.startswith("| `WarningItem` | `code`"):
        print("WarningItem.code cell raw:")
        print(line)

src_m1 = ROOT / "docs/test/evidence/M1/M1-4-r1/submission-snapshot/manifest.json"
dst_m1 = ROOT / "docs/test/evidence/M1/M1-4-r2/submission-snapshot/docs/test/evidence/M1/M1-4-r1/submission-snapshot/manifest.json"
dst_m1.parent.mkdir(parents=True, exist_ok=True)
shutil.copy2(src_m1, dst_m1)
assert src_m1.read_bytes() == dst_m1.read_bytes()
print("Mirrored M1-4-r1 manifest into r2 snapshot for self-contained history link.")

# 同步把该镜像复制写入 finalize_snapshot_v2.py 的非 verify_only 分支，保证脚本可复现
fsp = ROOT / "docs/test/evidence/M1/M1-4-r2/verification/finalize_snapshot_v2.py"
txt = fsp.read_text(encoding="utf-8")
needle = "        shutil.copy2(manifest_path, mirror_manifest)"
addition = needle + (
    "\n        # 同步放入前次 M1-4-r1 manifest 只读镜像副本，保证快照内历史引用链接自包含解析"
    "\n        m1_src = ROOT / 'docs/test/evidence/M1/M1-4-r1/submission-snapshot/manifest.json'"
    "\n        m1_dst = SNAP / 'docs/test/evidence/M1/M1-4-r1/submission-snapshot/manifest.json'"
    "\n        m1_dst.parent.mkdir(parents=True, exist_ok=True)"
    "\n        shutil.copy2(m1_src, m1_dst)"
)
assert needle in txt
fsp.write_text(txt.replace(needle, addition, 1), encoding="utf-8")
print("Updated finalize_snapshot_v2.py with mirror step.")
