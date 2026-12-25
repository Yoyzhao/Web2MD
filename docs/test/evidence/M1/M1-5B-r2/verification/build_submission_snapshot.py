# -*- coding: utf-8 -*-
"""生成 M1-5B-r2 不可变持久提交快照（源文件 == 快照文件 == manifest 三方 SHA256 一致）。

注意：本脚本只在全部提交文档定稿后执行；执行后不得再修改被快照文件。绝不触碰 M1-5B-r1 快照。
"""
import hashlib
import json
import shutil
from datetime import datetime
from pathlib import Path

REPO = Path(__file__).resolve().parents[6]
EV_DIR = REPO / "docs" / "test" / "evidence" / "M1" / "M1-5B-r2"
SNAP_DIR = EV_DIR / "submission-snapshot"

SNAPSHOT_FILES = [
    "docs/plan/project-progress.md",
    "docs/plan/tasks/M1/STEP-5B.md",
    "docs/prototype/index.html",
    "docs/prototype/app.js",
    "docs/prototype/styles.css",
    "docs/prototype/tokens.html",
    "docs/prototype/design-spec.md",
    "docs/prototype/index.md",
    "docs/tech/api-contract.md",
    "docs/tech/INDEX.md",
    "docs/tech/tech-arch.md",
    "docs/prd/prd.md",
    "docs/rules/project-rules.md",
    "docs/info/dev/dev-info.md",
    ".gitignore",
    "docs/test/evidence/M1/M1-5B-r2/t004-state-matrix-results.json",
    "docs/test/evidence/M1/M1-5B-r2/keyboard-cross-check.json",
    "docs/test/evidence/M1/M1-5B-r2/viewport-overflow-check.json",
    "docs/test/evidence/M1/M1-5B-r2/5a-regression-results.json",
    "docs/test/evidence/M1/M1-5B-r2/t005-contract-check.json",
    "docs/test/evidence/M1/M1-5B-r2/t005-contract-check.md",
    "docs/test/evidence/M1/M1-5B-r2/t006-model-prefs-check.json",
    "docs/test/evidence/M1/M1-5B-r2/t006-model-prefs-check.md",
]


def sha256_bytes(b: bytes) -> str:
    return hashlib.sha256(b).hexdigest()


def main():
    if SNAP_DIR.exists():
        raise SystemExit("快照目录已存在，按不可变规则拒绝覆盖：" + str(SNAP_DIR))

    progress_text = (REPO / "docs" / "plan" / "project-progress.md").read_text(encoding="utf-8")
    r2_part = progress_text[progress_text.index('<a id="m1-5b-r2"></a>'):]
    sub_line = next(l for l in r2_part.splitlines() if l.startswith("- **提交时间 / 范围**：") and "步骤 5B 全部范围" in l)
    submitted_time = sub_line.split("：", 1)[1].split(" / ", 1)[0].strip()

    entries = []
    mismatches = []
    for rel in sorted(SNAPSHOT_FILES):
        src = REPO / rel
        assert src.is_file(), "源文件不存在：" + rel
        data = src.read_bytes()
        h = sha256_bytes(data)
        dst = SNAP_DIR / rel
        dst.parent.mkdir(parents=True, exist_ok=True)
        shutil.copyfile(src, dst)
        back = dst.read_bytes()
        ok = back == data and sha256_bytes(back) == h
        if not ok:
            mismatches.append(rel)
        entries.append({"path": rel, "sha256": h, "sizeBytes": len(data)})

    manifest = {
        "recordId": "M1-5B-r2",
        "milestone": "M1",
        "stage": "5B",
        "statusAtSubmission": "待验收 + 待结论",
        "submittedAt": submitted_time,
        "supersedesSubmission": "M1-5B-r1（待验收期间用户要求只读复核发现 R-1～R-6，确认全修后按「待验收提交失效」于 2026-12-25 09:53 失效并原样保留其记录与快照；本提交完成修复与新验证后重新提交，不覆盖 r1 快照）",
        "baseline": {
            "prdSha256": "5d0668b3a0d640a84784837504ef084030889c73afe8d6b05cdfb20b0e0fc480",
            "localGitCommitBaseline": "cd1573b58377280c30f734f49f1b215177afc2be",
            "gitCommitExecutedInStage5B": False,
            "skillVersionCreatedBaseline": "general-1.71.8",
            "skillVersionExecuting": "general-1.72.0",
            "apiContractBaseline": "第 1～5 节与数据字典 166 行保持 v1.1 零改动（v1.1 CRLF 归一 SHA256 33157a2327ce478431c3fec1ae1d70382d73a61359a42f06322faeb1829cfee1，与 git show HEAD 逐行相等）；第 6 节为 v1.2 提交候选（M1-5B-r2 复核修订版），用户验收通过后生效",
        },
        "snapshotDirRepoRelative": "docs/test/evidence/M1/M1-5B-r2/submission-snapshot",
        "files": entries,
    }
    manifest_bytes = (json.dumps(manifest, ensure_ascii=False, indent=2) + "\n").encode("utf-8")
    (SNAP_DIR / "manifest.json").write_bytes(manifest_bytes)

    loaded = json.loads((SNAP_DIR / "manifest.json").read_text(encoding="utf-8"))
    triple_ok = 0
    for item in loaded["files"]:
        src_b = (REPO / item["path"]).read_bytes()
        snap_b = (SNAP_DIR / item["path"]).read_bytes()
        if src_b == snap_b and sha256_bytes(src_b) == item["sha256"] and sha256_bytes(snap_b) == item["sha256"] and len(src_b) == item["sizeBytes"]:
            triple_ok += 1

    summary = {
        "builtAt": datetime.now().strftime("%Y-%m-%d %H:%M:%S"),
        "submittedAt": submitted_time,
        "fileCount": len(entries),
        "tripleHashMatchedCount": triple_ok,
        "mismatches": mismatches,
        "manifestPathRepoRelative": "docs/test/evidence/M1/M1-5B-r2/submission-snapshot/manifest.json",
        "manifestSha256": sha256_bytes(manifest_bytes),
        "allPass": triple_ok == len(entries) and not mismatches,
    }
    (EV_DIR / "snapshot-build-check.json").write_text(json.dumps(summary, ensure_ascii=False, indent=2), encoding="utf-8")
    print(json.dumps(summary, ensure_ascii=False, indent=2))
    raise SystemExit(0 if summary["allPass"] else 1)


if __name__ == "__main__":
    main()
