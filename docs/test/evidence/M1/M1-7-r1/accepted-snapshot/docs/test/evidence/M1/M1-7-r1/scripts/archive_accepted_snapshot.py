"""在用户 L3 验收通过后归档 M1-7-r1 生效快照（accepted-snapshot）并生成 L3 验收结果核验记录。

严格不修改 submission-snapshot/ 下任何文件。
"""

from __future__ import annotations

import hashlib
import json
import shutil
from datetime import datetime, timedelta, timezone
from pathlib import Path

ROOT = Path(__file__).resolve().parents[6]
EVID_DIR = ROOT / "docs" / "test" / "evidence" / "M1" / "M1-7-r1"
SUBMISSION_DIR = EVID_DIR / "submission-snapshot"
ACCEPTED_DIR = EVID_DIR / "accepted-snapshot"
SELF_REL = "docs/test/evidence/M1/M1-7-r1/scripts/archive_accepted_snapshot.py"


def sha256_of(data: bytes) -> str:
    return hashlib.sha256(data).hexdigest()


def main() -> None:
    tz8 = timezone(timedelta(hours=8))
    accepted_at = datetime.now(tz8).isoformat(timespec="seconds")
    archived_at = accepted_at
    feedback = "验收通过 M1-7-r1"

    sub_manifest_path = SUBMISSION_DIR / "manifest.json"
    sub_manifest_bytes = sub_manifest_path.read_bytes()
    sub_manifest = json.loads(sub_manifest_bytes.decode("utf-8"))
    sub_manifest_sha = sha256_of(sub_manifest_bytes)

    # 落盘归档前再次核对：提交时快照内部字节与 manifest 完全一致（未被篡改）
    for entry in sub_manifest["files"]:
        rel = entry["path"]
        actual = sha256_of((SUBMISSION_DIR / Path(rel)).read_bytes())
        if actual != entry["sha256"]:
            raise SystemExit(f"提交快照被改动，禁止继续归档：{rel}")

    rels = [entry["path"] for entry in sub_manifest["files"]]
    if SELF_REL not in rels:
        rels.append(SELF_REL)
    rels = sorted(set(rels))

    if ACCEPTED_DIR.exists():
        shutil.rmtree(ACCEPTED_DIR)
    ACCEPTED_DIR.mkdir(parents=True, exist_ok=True)

    files_meta: list[dict[str, object]] = []
    for rel in rels:
        src_bytes = (ROOT / rel).read_bytes()
        dst = ACCEPTED_DIR / Path(rel)
        dst.parent.mkdir(parents=True, exist_ok=True)
        dst.write_bytes(src_bytes)
        files_meta.append({"path": rel, "sha256": sha256_of(src_bytes), "sizeBytes": len(src_bytes)})

    manifest = {
        "revision": "M1-7-r1",
        "milestone": "M1",
        "stage": "7",
        "acceptedAt": accepted_at,
        "archivedAt": archived_at,
        "userFeedback": feedback,
        "sourceSubmissionManifestSha256": sub_manifest_sha,
        "files": files_meta,
    }
    acc_manifest_path = ACCEPTED_DIR / "manifest.json"
    acc_manifest_path.write_bytes((json.dumps(manifest, ensure_ascii=False, indent=2) + "\n").encode("utf-8"))

    # 三方核验：工作区生效文件 == accepted-snapshot 镜像文件 == accepted-snapshot/manifest 记录
    items: list[dict[str, object]] = []
    all_ok = True
    for e in files_meta:
        rel = e["path"]
        s_hash = sha256_of((ROOT / rel).read_bytes())
        a_hash = sha256_of((ACCEPTED_DIR / Path(rel)).read_bytes())
        m_hash = str(e["sha256"])
        ok = s_hash == a_hash == m_hash and len((ROOT / rel).read_bytes()) == int(e["sizeBytes"])
        all_ok = all_ok and ok
        items.append(
            {
                "path": rel,
                "sourceSha256": s_hash,
                "acceptedSnapshotSha256": a_hash,
                "manifestSha256": m_hash,
                "matched": ok,
            }
        )

    # 提交快照原字节复核（生成完生效快照后再核对一次）
    sub_still_intact = all(
        sha256_of((SUBMISSION_DIR / Path(e["path"])).read_bytes()) == e["sha256"]
        for e in sub_manifest["files"]
    )
    all_ok = all_ok and sub_still_intact

    result = {
        "revision": "M1-7-r1",
        "stage": "步骤 7 系统联调",
        "conclusion": "已通过",
        "userFeedback": feedback,
        "acceptedAt": accepted_at,
        "stageStatusAfter": "已完成 + 已通过",
        "submissionSnapshotFilesUnchanged": sub_still_intact,
        "acceptedSnapshotThreeWayAllMatched": all_ok,
        "acceptedSnapshotFileCount": len(files_meta),
        "acceptedManifestSha256": sha256_of(acc_manifest_path.read_bytes()),
        "gitCommittedOrPushed": False,
        "proceededToNextStage": False,
        "files": items,
    }
    (EVID_DIR / "acceptance-l3-result.json").write_text(
        json.dumps(result, ensure_ascii=False, indent=2) + "\n", encoding="utf-8"
    )
    print(f"accepted-snapshot 文件数: {len(files_meta)}, 提交快照未变: {sub_still_intact}, 三方全部一致: {all_ok}")
    if not all_ok:
        raise SystemExit(1)


if __name__ == "__main__":
    main()
