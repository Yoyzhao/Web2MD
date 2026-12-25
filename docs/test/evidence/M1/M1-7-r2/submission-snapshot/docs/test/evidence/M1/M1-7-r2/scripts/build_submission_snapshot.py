"""构建 M1-7-r2 不可变提交快照并执行源文件/快照/manifest 三方 SHA-256 一致性核验。

仅写入 docs/test/evidence/M1/M1-7-r2/ 下对应路径，绝不修改 M1-7-r1 或任何其他历史快照目录。
"""

from __future__ import annotations

import hashlib
import json
import shutil
from datetime import datetime, timedelta, timezone
from pathlib import Path

ROOT = Path(__file__).resolve().parents[6]
EVID_DIR = ROOT / "docs" / "test" / "evidence" / "M1" / "M1-7-r2"
SNAP_DIR = EVID_DIR / "submission-snapshot"
SELF_REL = "docs/test/evidence/M1/M1-7-r2/scripts/build_submission_snapshot.py"


def sha256_of(data: bytes) -> str:
    return hashlib.sha256(data).hexdigest()


def build_files_list() -> list[str]:
    base = [
        # 生产代码最小修复（10 前端 + 1 后端）
        "web/src/core/pipeline/step5Denoise.ts",
        "web/src/core/pipeline/step3CodeFold.ts",
        "web/src/core/pipeline/step2Sanitize.ts",
        "web/src/core/pipeline/step7Normalize.ts",
        "web/src/core/pipeline/step4Scope.ts",
        "web/src/core/pipeline/pipelineMeta.ts",
        "web/src/core/metadata/sourceMeta.ts",
        "web/src/core/turndown/rules/textRules.ts",
        "web/src/state/sessionReducer.ts",
        "web/src/components/input/FileInputPanel.tsx",
        "server/app/services/file_parse_service.py",
        # 新增防退化单元测试
        "web/src/core/pipeline/realSiteRegression.test.ts",
        "web/src/components/feedback/bug015And18WarningFileUi.test.tsx",
        "server/tests/test_mhtml_resource_scan.py",
        # 本轮真实网页验证脚本与标注夹具
        "tests/e2e/realSiteBaseline.cjs",
        "tests/e2e/buildTypicalAnnotations.cjs",
        "tests/e2e/typicalRealSitesVerify.cjs",
        "tests/fixtures/typical-real-sites/annotations.json",
        # 复用的既有共享测试驱动与回归脚本（未改字节，随快照提供可复跑上下文）
        "tests/e2e/cdpBrowser.cjs",
        "tests/e2e/s6TestCommon.cjs",
        "tests/e2e/s6ExportHelpers.cjs",
        "tests/e2e/t043SystemMainLink.cjs",
        "tests/contract/api_contract_check.py",
        # 文档
        "docs/plan/project-progress.md",
        "docs/plan/tasks/M1/STEP-7.md",
        "docs/info/dev/dev-info.md",
        "docs/debug/bug-record.md",
        "docs/debug/bug-index.md",
        "docs/debug/bug-taxonomy.md",
        "docs/test/README.md",
        # 验证证据 JSON 报告
        "docs/test/evidence/M1/M1-7-r2/typical-real-sites-final.json",
        "docs/test/evidence/M1/M1-7-r2/typical-real-sites-baseline-url5-18080.json",
        "docs/test/evidence/M1/M1-7-r2/typical-real-sites-baseline-spa-18080.json",
        "docs/test/evidence/M1/M1-7-r2/typical-real-sites-post-fix-r1.json",
        "docs/test/evidence/M1/M1-7-r2/typical-real-sites-post-fix-r2.json",
        "docs/test/evidence/M1/M1-7-r2/mhtml-branch-after-fix.json",
        "docs/test/evidence/M1/M1-7-r2/t043-regression/t043-main-link-report.json",
        "docs/test/evidence/M1/M1-7-r2/contract-regression/api-contract-regression-report.json",
        # 构建核验脚本自身
        SELF_REL,
    ]
    for p in sorted((EVID_DIR / "logs").glob("*.log")):
        if p.name == "official-checks.log":
            continue  # 快照构建完成后才运行的官方检查日志在快照外归档，避免自指哈希
        base.append(f"docs/test/evidence/M1/M1-7-r2/logs/{p.name}")
    missing = [rel for rel in base if not (ROOT / rel).is_file()]
    if missing:
        raise SystemExit(f"清单中以下源文件不存在：{missing}")
    seen: set[str] = set()
    ordered: list[str] = []
    for rel in sorted(base):
        if rel not in seen:
            seen.add(rel)
            ordered.append(rel)
    return ordered


def main() -> None:
    rels = build_files_list()
    if SNAP_DIR.exists():
        shutil.rmtree(SNAP_DIR)
    SNAP_DIR.mkdir(parents=True, exist_ok=True)

    manifest_files: list[dict[str, object]] = []
    for rel in rels:
        src_bytes = (ROOT / rel).read_bytes()
        dst = SNAP_DIR / Path(rel)
        dst.parent.mkdir(parents=True, exist_ok=True)
        dst.write_bytes(src_bytes)
        manifest_files.append({"path": rel, "sha256": sha256_of(src_bytes), "sizeBytes": len(src_bytes)})

    now_iso = datetime.now(timezone(timedelta(hours=8))).isoformat(timespec="seconds")
    manifest = {
        "revision": "M1-7-r2",
        "milestone": "M1",
        "stage": "7",
        "createdAt": now_iso,
        "note": "Immutable submission snapshot for M1-7-r2 (STEP-7 revision for typical real-site browser verification and Bug-007..Bug-019 fixes); do not overwrite.",
        "files": manifest_files,
    }
    manifest_bytes = (json.dumps(manifest, ensure_ascii=False, indent=2) + "\n").encode("utf-8")
    manifest_path = SNAP_DIR / "manifest.json"
    manifest_path.write_bytes(manifest_bytes)

    loaded = json.loads(manifest_path.read_text(encoding="utf-8"))
    items: list[dict[str, object]] = []
    all_ok = True
    for entry in loaded["files"]:
        rel = entry["path"]
        s_bytes = (ROOT / rel).read_bytes()
        snap_bytes = (SNAP_DIR / Path(rel)).read_bytes()
        s_hash = sha256_of(s_bytes)
        snap_hash = sha256_of(snap_bytes)
        m_hash = str(entry["sha256"])
        ok = (
            s_hash == snap_hash == m_hash
            and len(s_bytes) == int(entry["sizeBytes"])
            and len(snap_bytes) == int(entry["sizeBytes"])
        )
        all_ok = all_ok and ok
        items.append(
            {
                "path": rel,
                "sourceSha256": s_hash,
                "snapshotSha256": snap_hash,
                "manifestSha256": m_hash,
                "sizeBytes": len(s_bytes),
                "matched": ok,
            }
        )

    actual_snap_files = {
        str(p.relative_to(SNAP_DIR)).replace("\\", "/")
        for p in SNAP_DIR.rglob("*")
        if p.is_file() and p.name != "manifest.json"
    }
    manifest_paths = {str(e["path"]) for e in loaded["files"]}
    set_equal = actual_snap_files == manifest_paths
    all_ok = all_ok and set_equal

    report = {
        "revision": "M1-7-r2",
        "verifiedAt": now_iso,
        "manifestSha256": sha256_of(manifest_bytes),
        "fileCount": len(items),
        "manifestPathsEqualSnapshotFiles": set_equal,
        "allMatched": all_ok,
        "files": items,
    }
    out_path = EVID_DIR / "submission-snapshot-verification.json"
    out_path.write_text(json.dumps(report, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(f"M1-7-r2 镜像文件数: {len(items)}, 集合一致: {set_equal}, 三方全部一致: {all_ok}")
    if not all_ok:
        raise SystemExit(1)


if __name__ == "__main__":
    main()
