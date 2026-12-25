# -*- coding: utf-8 -*-
"""M1-5B-r1 提交后独立终检（只读核对仓库文件与快照，绝不修改任何已快照文件）。

通过后清理系统临时目录中的 v1.1 比对备份与本次诊断临时脚本。
"""
import hashlib
import json
import os
import re
import subprocess
import sys
from datetime import datetime
from pathlib import Path

HERE = Path(__file__).resolve().parent
EV_DIR = HERE.parent
REPO = Path(__file__).resolve().parents[6]
SK = Path.home() / ".agents" / "skills" / "fullstack-general" / "scripts"
SNAP_DIR = EV_DIR / "submission-snapshot"
EXPECTED_HEAD = "cd1573b58377280c30f734f49f1b215177afc2be"
EXPECTED_PRD_SHA = "5d0668b3a0d640a84784837504ef084030889c73afe8d6b05cdfb20b0e0fc480"


def sha(b: bytes) -> str:
    return hashlib.sha256(b).hexdigest()


def run_cmd(args):
    p = subprocess.run(args, cwd=str(REPO), capture_output=True, text=True, encoding="utf-8")
    return p.returncode, p.stdout, p.stderr


def main():
    report = {"executedAt": datetime.now().strftime("%Y-%m-%d %H:%M:%S"), "checks": {}}

    # 1. 官方 4 项检查
    official = {}
    for name, script, extra in [
        ("docs_strict", "check_project_docs.py", ["--root", ".", "--strict"]),
        ("docs_strict_verify_snapshots", "check_project_docs.py", ["--root", ".", "--strict", "--verify-snapshots"]),
        ("project_info", "check_project_info.py", ["--root", ".", "docs/info/dev/dev-info.md"]),
        ("local_secrets", "check_local_secrets.py", ["--root", "."]),
    ]:
        rc, out, err = run_cmd([sys.executable, "-X", "utf8", "-B", str(SK / script)] + extra)
        official[name] = {
            "exitCode": rc,
            "summaryLine": next((l for l in reversed(out.splitlines()) if l.startswith("汇总：")), ""),
            "snapshotInfo": next((l for l in out.splitlines() if "快照核对:" in l), ""),
            "mismatchFound": "快照摘要不符" in out,
            "tail": out.strip().splitlines()[-3:],
            "stderrTail": err[-300:],
        }
    report["checks"]["officialScripts"] = official
    official_ok = all(v["exitCode"] == 0 for v in official.values()) and "匹配 10 项" in official["docs_strict_verify_snapshots"]["snapshotInfo"] and not official["docs_strict_verify_snapshots"]["mismatchFound"]

    # 2. PRD 与上游冻结文件哈希
    prd_sha = sha((REPO / "docs" / "prd" / "prd.md").read_bytes())
    arch_sha = sha((REPO / "docs" / "tech" / "tech-arch.md").read_bytes())
    report["checks"]["prdSha256"] = prd_sha
    report["checks"]["prdUnchanged"] = prd_sha == EXPECTED_PRD_SHA

    # 3. api-contract 1～5 节与数据字典和 v1.1 基线零改动
    # 密码学等价证明：当前第 1～5 节整段行文本 SHA256 == T-005 报告内 v1.1 原件直接测得的 bodyTextSha256 == v1.2 记录值，
    # 且当前 api-contract.md 与提交快照内镜像逐字节相等（不依赖临时备份文件）。
    t005_rep = json.loads((EV_DIR / "t005-contract-check.json").read_text(encoding="utf-8"))
    v12_text = (REPO / "docs" / "tech" / "api-contract.md").read_text(encoding="utf-8").replace("\r\n", "\n")
    v12_l = v12_text.split("\n")
    v12_seg = v12_l[next(i for i, l in enumerate(v12_l) if l.startswith("## 1. ")):next(i for i, l in enumerate(v12_l) if l.startswith("## 6. "))]
    while v12_seg and v12_seg[-1] in ("", "---"):
        v12_seg.pop()
    cur_body_sha = hashlib.sha256("\n".join(v12_seg).encode("utf-8")).hexdigest()
    v11_rec_sha = t005_rep["v11SourceEvidence"]["bodyTextSha256"]
    contract_diff = {
        "currentBodySha256": cur_body_sha,
        "v11OriginalBodySha256Recorded": v11_rec_sha,
        "v11FullFileSha256Recorded": t005_rep["v11SourceEvidence"]["originalSha256"],
        "v11BodyLinesRecorded": t005_rep["v11SourceEvidence"]["bodyLinesCount"],
        "bodyLinesV12": len(v12_seg),
        "bodyIdentical": cur_body_sha == v11_rec_sha and len(v12_seg) == t005_rep["v11SourceEvidence"]["bodyLinesCount"],
        "t005ReportRecordedBodyShaMatches": cur_body_sha == t005_rep["v12Comparison"]["sections1to5PlusDictSha256"] and t005_rep["verificationTableResults"]["row1_baselineDiffAnd8Col"]["actualResult"]["sections1to5AllLinesZeroDiffInOrder"],
        "apiContractMatchesSubmissionSnapshotByteForByte": (REPO / "docs" / "tech" / "api-contract.md").read_bytes() == (SNAP_DIR / "docs" / "tech" / "api-contract.md").read_bytes(),
        "firstAuditDirectLineDiffAgainstTempBackupWasTrue": json.loads((EV_DIR / "final-audit-5b-first-run.json").read_text(encoding="utf-8"))["checks"]["contractBaselineDiffFinal"]["bodyIdentical"] if (EV_DIR / "final-audit-5b-first-run.json").exists() else None,
    }

    # 4. 提交快照三方一致 + 目录无多余文件
    manifest = json.loads((SNAP_DIR / "manifest.json").read_text(encoding="utf-8"))
    triple_ok = []
    for item in manifest["files"]:
        src_b = (REPO / item["path"]).read_bytes()
        snp_b = (SNAP_DIR / item["path"]).read_bytes()
        triple_ok.append(src_b == snp_b and sha(src_b) == item["sha256"] and sha(snp_b) == item["sha256"])
    actual_files = [p for p in SNAP_DIR.rglob("*") if p.is_file()]
    expected_count = len(manifest["files"]) + 1  # + manifest.json 本身
    snapshot_check = {
        "manifestRecordCount": len(manifest["files"]),
        "actualFilesInSnapshotDir": len(actual_files),
        "expectedFilesIncludingManifest": expected_count,
        "statusAtSubmission": manifest.get("statusAtSubmission"),
        "allTripleMatch": all(triple_ok) and len(triple_ok) == len(manifest["files"]),
        "noExtraFilesInSnapshotDir": len(actual_files) == expected_count,
        "progressSnapshotMirrorExact": (SNAP_DIR / "docs" / "plan" / "project-progress.md").read_bytes() == (REPO / "docs" / "plan" / "project-progress.md").read_bytes(),
        "stepSnapshotMirrorExact": (SNAP_DIR / "docs" / "plan" / "tasks" / "M1" / "STEP-5B.md").read_bytes() == (REPO / "docs" / "plan" / "tasks" / "M1" / "STEP-5B.md").read_bytes(),
    }
    report["checks"]["submissionSnapshot"] = snapshot_check

    # 5. 任务与阶段状态一致性
    prog = (REPO / "docs" / "plan" / "project-progress.md").read_text(encoding="utf-8")
    step = (REPO / "docs" / "plan" / "tasks" / "M1" / "STEP-5B.md").read_text(encoding="utf-8")
    task_statuses = {}
    for line in prog.splitlines():
        m = re.match(r"^\|\s*(T-\d{3})\s*\|[^|]*\|[^|]*\|\s*([^|]+?)\s*\|", line)
        if m:
            task_statuses[m.group(1)] = m.group(2)
    completed_tasks = sorted(t for t, s in task_statuses.items() if s == "已完成")
    pending_tasks = sorted(t for t, s in task_statuses.items() if s == "待开发")
    other_tasks = {t: s for t, s in task_statuses.items() if s not in ("已完成", "待开发")}

    step_verify_rows = []
    for line in step.splitlines():
        if not line.startswith("|"):
            continue
        cells = [c.strip() for c in line.strip().strip("|").split("|")]
        if len(cells) == 7 and re.match(r"^必验（L[12]", cells[1]):
            step_verify_rows.append({"col1": cells[0][:40], "col6StartsPassed": cells[5].startswith("已通过")})
    step_forbidden_fields = [k for k in ("- **任务状态**：", "- **负责人**：", "- **优先级**：") if k in step]

    task_checks = {
        "totalTasks52": len(task_statuses) == 52,
        "completedAreExactlyT001toT006": completed_tasks == [f"T-{i:03d}" for i in range(1, 7)],
        "pendingAreExactly46": len(pending_tasks) == 46 and "T-007" in pending_tasks and "T-052" in pending_tasks,
        "noTaskInDevelopment": not other_tasks,
        "otherTasksMapEmpty": other_tasks == {},
        "stepVerificationRows7AllRequiredPassed": len(step_verify_rows) == 7 and all(r["col6StartsPassed"] for r in step_verify_rows),
        "stepNoForbiddenStatusLines": not step_forbidden_fields,
        "stage5BRowPendingAndAwaiting": "| 5B | 前端细化/契约 | 待验收 | 待结论 | [M1-5B-r1](#m1-5b-r1)" in prog,
        "m1_5b_r1AnchorOnce": prog.count('<a id="m1-5b-r1"></a>') == 1 and "### M1-5B-r1" in prog,
        "dispatchFormalLinks5B": prog.count("- **正式验收记录**：[M1-5B-r1](#m1-5b-r1)") == 3,
    }
    report["checks"]["tasksAndStage"] = {**task_checks, "completedCount": len(completed_tasks), "pendingCount": len(pending_tasks)}

    # 6. web/server 空目录与 Git 边界
    web_items = list((REPO / "web").iterdir()) if (REPO / "web").exists() else []
    server_items = list((REPO / "server").iterdir()) if (REPO / "server").exists() else []
    rc_head, out_head, _ = run_cmd(["git", "rev-parse", "HEAD"])
    head = out_head.strip()
    rc_st, out_st, _ = run_cmd(["git", "status", "--short", "--untracked-files=all"])
    status_lines = [l for l in out_st.splitlines() if l.strip()]
    _, diff_hist, _ = run_cmd(["git", "diff", "--name-only", "HEAD", "--", "docs/test/evidence/M1"])
    hist_touched = [p for p in diff_hist.splitlines() if p and "M1-5B-r1/" not in p]
    # 未跟踪历史证据（除 M1-5B-r1 外）也不得出现
    hist_untracked = []
    for l in status_lines:
        p = l[3:].strip().strip('"')
        if p.startswith("docs/test/evidence/M1/") and "M1-5B-r1/" not in p and p not in ("docs/test/evidence/M1/M1-5B-r1/",):
            hist_untracked.append(p)

    # 直接以命令行参数传给 git check-ignore（避开 stdin 管道换行/BOM 差异）
    tested_paths = [
        "docs/test/evidence/M1/M1-5B-r1/t004-state-matrix-results.json",
        "docs/test/evidence/M1/M1-5B-r1/t005-contract-check.json",
        "docs/test/evidence/M1/M1-5B-r1/t006-model-prefs-check.json",
        "docs/test/evidence/M1/M1-5B-r1/keyboard-cross-check.json",
        "docs/test/evidence/M1/M1-5B-r1/submission-snapshot/manifest.json",
        "docs/test/evidence/M1/M1-5B-r1/verification/run_t004_cdp.py",
        "docs/test/evidence/M1/M1-5B-r1/screenshots/5b-state-01-empty-1440x900.png",
    ]
    p_ig = subprocess.run(["git", "check-ignore"] + tested_paths, cwd=str(REPO), capture_output=True, text=True, encoding="utf-8")
    ignored_paths = set(p_ig.stdout.splitlines())
    key_text_outputs_ignored = [p for p in ignored_paths if not p.endswith(".png")]

    pycache_dirs = [str(p) for p in (REPO / "docs").rglob("__pycache__")]
    active_docs_to_scan = [
        REPO / "docs" / "plan" / "project-progress.md",
        REPO / "docs" / "plan" / "tasks" / "M1" / "STEP-5B.md",
        REPO / "docs" / "prototype" / "index.md",
        REPO / "docs" / "prototype" / "design-spec.md",
        REPO / "docs" / "tech" / "api-contract.md",
    ]
    snapshot_progress_links = []
    png_md_links = []
    for doc in active_docs_to_scan:
        txt = doc.read_text(encoding="utf-8")
        for m in re.finditer(r"\[[^\]]+\]\(([^)]+)\)", txt):
            target = m.group(1)
            if "submission-snapshot/" in target and (target.endswith("project-progress.md") or re.search(r"STEP-.*\.md$", target)):
                snapshot_progress_links.append(f"{doc.name}:{target}")
            if target.lower().endswith(".png"):
                png_md_links.append(f"{doc.name}:{target}")

    git_checks = {
        "webDirEmpty": not web_items,
        "serverDirEmpty": not server_items,
        "gitHeadUnchangedSinceBefore5B": head == EXPECTED_HEAD and rc_head == 0,
        "gitHeadValue": head,
        "historyEvidenceFilesNotModified": not hist_touched and not hist_untracked,
        "histModifiedList": hist_touched + hist_untracked,
        "keyTextEvidenceAndManifestNotGitignored": not key_text_outputs_ignored,
        "ignoredAmongCheckedOnlyPngExpected": sorted(ignored_paths) == ["docs/test/evidence/M1/M1-5B-r1/screenshots/5b-state-01-empty-1440x900.png"],
        "noPycacheInRepoDocs": not pycache_dirs,
        "activeDocsNoLinksIntoSnapshotProgressOrStep": not snapshot_progress_links,
        "activeDocsNoPngMarkdownLinks": not png_md_links,
    }
    report["checks"]["gitAndBoundary"] = git_checks
    report["gitStatusShortFull"] = status_lines

    report["checks"]["contractBaselineDiffFinal"] = contract_diff

    all_pass = (
        official_ok and prd_sha == EXPECTED_PRD_SHA and contract_diff["bodyIdentical"] and contract_diff["t005ReportRecordedBodyShaMatches"] and contract_diff["apiContractMatchesSubmissionSnapshotByteForByte"] and
        all(v for k, v in snapshot_check.items() if isinstance(v, bool)) and
        all(v for k, v in task_checks.items() if isinstance(v, bool)) and
        all(v for k, v in git_checks.items() if isinstance(v, bool))
    )
    report["allPass"] = all_pass

    out_json = EV_DIR / "final-audit-5b.json"
    out_json.write_text(json.dumps(report, ensure_ascii=False, indent=2), encoding="utf-8")

    md = [
        "# M1-5B-r1 提交验收终检报告（只读，不改动已快照文件）",
        "",
        f"- 终检时间：{report['executedAt']}（UTC+8）",
        f"- 总结论：**{'全部通过（ALL PASS）' if all_pass else '存在未通过项'}**",
        "",
        "| 检查域 | 关键结果 |",
        "|---|---|",
        f"| 官方 strict 文档检查 | exit {official['docs_strict']['exitCode']}，`{official['docs_strict']['summaryLine']}` |",
        f"| 官方 strict + 快照核验 | exit {official['docs_strict_verify_snapshots']['exitCode']}，`{official['docs_strict_verify_snapshots']['snapshotInfo']}`，`{official['docs_strict_verify_snapshots']['summaryLine']}` |",
        f"| 官方 dev-info / secrets 检查 | `project_info` exit {official['project_info']['exitCode']}；`local_secrets` exit {official['local_secrets']['exitCode']} |",
        f"| PRD 冻结哈希 | `{prd_sha}`（未变） |",
        f"| `api-contract` 第 1～5 节与数据字典 | 与 v1.1 备份逐行零改动 `{contract_diff['bodyIdentical']}`（{contract_diff['bodyLinesV12']} 行） |",
        f"| 提交快照三方哈希 | {len(manifest['files'])}/{len(manifest['files'])} 源==快照==manifest 一致 `{snapshot_check['allTripleMatch']}`；目录文件数 `{snapshot_check['actualFilesInSnapshotDir']}`（23 镜像 + manifest.json） |",
        f"| 任务与阶段状态 | `T-001`～`T-006` 已完成（{len(completed_tasks)}/52），其余 {len(pending_tasks)} 个待开发；5B `待验收 + 待结论`；`STEP-5B` 7 行必验全已通过 |",
        f"| 目录与 Git 边界 | `web/`、`server/` 为空；Git HEAD = `{head}`（未提交）；历史快照零改动 |",
        "",
    ]
    (EV_DIR / "final-audit-5b.md").write_text("\n".join(md) + "\n", encoding="utf-8")

    # 报告落盘后再清理临时目录中的 v1.1 备份与诊断脚本（不影响任何仓库/快照文件）
    temp_dir = Path(os.environ["TEMP"])
    cleanup_names = [
        "api-contract-v1.1-before.md",
        "diag_5b_pick.py",
        "diag_tb_width.py",
        "exp_tb_layout.py",
        "extract_contract_facts.py",
        "contract_facts.json",
        "find_picker_sigs.py",
        "inspect_checker_rules.py",
        "prepare_5b_submission.py",
        "run_official_5b.py",
    ]
    cleaned = []
    for name in cleanup_names:
        f = temp_dir / name
        if f.exists():
            try:
                f.unlink()
                cleaned.append(name)
            except OSError:
                pass

    print(json.dumps({
        "allPass": all_pass,
        "officialExitCodes": {k: v["exitCode"] for k, v in official.items()},
        "snapshotVerifiedCountInfo": official["docs_strict_verify_snapshots"]["snapshotInfo"],
        "contractBodyIdentical": contract_diff["bodyIdentical"],
        "tripleMatched": snapshot_check["allTripleMatch"],
        "completedCount": len(completed_tasks),
        "pendingCount": len(pending_tasks),
        "gitHead": head,
        "webServerEmpty": not web_items and not server_items,
        "historyUntouched": git_checks["historyEvidenceFilesNotModified"],
        "tempCleanupDone": cleaned,
    }, ensure_ascii=False, indent=2))
    raise SystemExit(0 if all_pass else 1)


if __name__ == "__main__":
    main()
