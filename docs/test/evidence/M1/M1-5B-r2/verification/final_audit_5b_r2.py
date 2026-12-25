# -*- coding: utf-8 -*-
"""M1-5B-r2 独立只读终检（不改动任何被快照文件或报告，仅写本目录非快照 final-audit-5b-r2.json）。"""
import hashlib
import json
import re
import subprocess
import sys
from pathlib import Path

REPO = Path(__file__).resolve().parents[6]
EV_R2 = REPO / "docs" / "test" / "evidence" / "M1" / "M1-5B-r2"
EV_R1 = REPO / "docs" / "test" / "evidence" / "M1" / "M1-5B-r1"


def sha_b(b):
    return hashlib.sha256(b).hexdigest()


def git(*args):
    return subprocess.run(["git", *args], cwd=str(REPO), capture_output=True).stdout


def main():
    checks = {}

    # 1. r2 快照三方一致
    m2 = json.loads((EV_R2 / "submission-snapshot" / "manifest.json").read_text(encoding="utf-8"))
    triple2 = sum(
        1 for it in m2["files"]
        if (REPO / it["path"]).read_bytes() == (EV_R2 / "submission-snapshot" / it["path"]).read_bytes()
        and sha_b((REPO / it["path"]).read_bytes()) == it["sha256"]
    )
    checks["r2SnapshotTripleMatch23of23"] = (triple2 == 23 and len(m2["files"]) == 23)

    # 2. r1 快照未被改动（manifest 内全部文件哈希仍等于 r1 原 manifest 记录）
    m1 = json.loads((EV_R1 / "submission-snapshot" / "manifest.json").read_text(encoding="utf-8"))
    r1_snap_ok = sum(
        1 for it in m1["files"]
        if (EV_R1 / "submission-snapshot" / it["path"]).is_file()
        and sha_b((EV_R1 / "submission-snapshot" / it["path"]).read_bytes()) == it["sha256"]
    )
    checks["r1SnapshotFilesUntouched"] = (r1_snap_ok == len(m1["files"]) and len(m1["files"]) >= 20)

    # 3. r1 原 5 个报告与快照内对应报告字节一致（未覆盖）
    r1_ev_match = all(
        (EV_R1 / name).read_bytes() == (EV_R1 / "submission-snapshot" / "docs" / "test" / "evidence" / "M1" / "M1-5B-r1" / name).read_bytes()
        for name in [
            "t004-state-matrix-results.json",
            "viewport-overflow-check.json",
            "5a-regression-results.json",
            "t005-contract-check.json",
            "t006-model-prefs-check.json",
        ]
    )
    checks["r1TopLevelReportsIdenticalToR1Snapshot"] = r1_ev_match

    # 4. Git HEAD 与未授权目录/清单检查
    head = git("rev-parse", "HEAD").decode().strip()
    porcelain = git("status", "--porcelain").decode("utf-8")
    bad_scope = [l for l in porcelain.splitlines() if re.search(r"\b(web/|server/|package\.json|pyproject\.toml|pnpm-lock\.yaml)\b", l)]
    checks["gitHeadStillCd1573bNoGitCommit"] = head == "cd1573b58377280c30f734f49f1b215177afc2be"
    checks["noWebServerPackageInitChanges"] = (len(bad_scope) == 0)

    # 5. 冻结 PRD、tech-arch、契约 1～5 节基线
    prd_sha = sha_b((REPO / "docs" / "prd" / "prd.md").read_bytes())
    arch_head = git("show", "HEAD:docs/tech/tech-arch.md").decode("utf-8").replace("\r\n", "\n").split("\n")
    arch_cur = (REPO / "docs" / "tech" / "tech-arch.md").read_text(encoding="utf-8").replace("\r\n", "\n").split("\n")
    api_head = git("show", "HEAD:docs/tech/api-contract.md").decode("utf-8").replace("\r\n", "\n").split("\n")
    api_cur = (REPO / "docs" / "tech" / "api-contract.md").read_text(encoding="utf-8").replace("\r\n", "\n").split("\n")
    a11h = next(i for i, l in enumerate(api_head) if l.startswith("## 1. "))
    a11c = next(i for i, l in enumerate(api_cur) if l.startswith("## 1. "))
    a16 = next(i for i, l in enumerate(api_cur) if l.startswith("## 6. "))
    b11 = api_head[a11h:]
    while b11 and b11[-1] == "":
        b11.pop()
    b12 = api_cur[a11c:a16]
    while b12 and b12[-1] in ("", "---"):
        b12.pop()
    checks["prdFrozenShaExact"] = prd_sha == "5d0668b3a0d640a84784837504ef084030889c73afe8d6b05cdfb20b0e0fc480"
    checks["techArchLinesEqualGitHead"] = arch_head == arch_cur
    checks["apiSections1to5AndDictEqualGitHead607Lines"] = (b11 == b12 and len(b12) == 607)

    # 6. 文稿与记录一致性
    prog = (REPO / "docs" / "plan" / "project-progress.md").read_text(encoding="utf-8")
    step = (REPO / "docs" / "plan" / "tasks" / "M1" / "STEP-5B.md").read_text(encoding="utf-8")
    spec = (REPO / "docs" / "prototype" / "design-spec.md").read_text(encoding="utf-8")
    sec6 = "\n".join(api_cur[a16:])
    checks["noDuplicateDateTypoInActiveDocs"] = ("2026-12-25 2026-12-25" not in prog and "2026-12-25 2026-12-25" not in step)
    checks["t004ToolRecordHonest"] = ("全部验证在 Chrome DevTools MCP `isolatedContext` 隔离上下文中执行" not in step)
    checks["noDraftMetaTextResidue"] = ("TS 代码块中写" not in spec and "？——" not in spec and "？——" not in sec6 and "itemsMax=200" not in sec6)

    p_lines = prog.splitlines()
    row_5b = next(l for l in p_lines if l.startswith("| 5B | 前端细化/契约 |"))
    t_lines = [l for l in p_lines if re.match(r"^\| T-\d{3} \|", l)]
    st_done = sum(1 for l in t_lines if l.split("|")[4].strip() == "已完成")
    st_todo = sum(1 for l in t_lines if l.split("|")[4].strip() == "待开发")
    st_dev = sum(1 for l in t_lines if l.split("|")[4].strip() == "开发中")
    r1_seg = prog[prog.index("### M1-5B-r1\n"):prog.index("### M1-5B-r2\n")]
    r2_seg = prog[prog.index("### M1-5B-r2\n"):prog.index("## 用户确认记录")]
    checks["stage5BAtGatePendingConclusion"] = ("| 5B | 前端细化/契约 | 待验收 | 待结论 |" in row_5b)
    checks["taskPool6Done46Todo0Dev"] = (st_done == 6 and st_todo == 46 and st_dev == 0 and len(t_lines) == 52)
    checks["r1OriginalConclusionKeptAndInvalidationLogged"] = (
        r1_seg.count("- **结论 / 用户反馈 / 通过时间**：待结论 / 无 / 无") == 1
        and "09:53（UTC+8）失效事件" in r1_seg and "M1-5B-r2](#m1-5b-r2)" in r1_seg
    )
    checks["r2ConclusionLineSinglePending"] = (r2_seg.count("- **结论 / 用户反馈 / 通过时间**：待结论 / 无 / 无") == 1)

    # 7. 原型安全红线（字面拼接避免本检查脚本本身含字面）
    forbidden = "allow-" + "scripts"
    proto_src_ok = all(
        forbidden not in (REPO / "docs" / "prototype" / f).read_text(encoding="utf-8")
        for f in ["index.html", "app.js", "styles.css", "tokens.html", "design-spec.md"]
    )
    app_js = (REPO / "docs" / "prototype" / "app.js").read_text(encoding="utf-8")
    external_cdn_domains = ("cdn.jsdelivr.net", "unpkg.com", "cdnjs.cloudflare.com", "esm.sh", "unpkg.", "jsdelivr.")
    index_html_txt = (REPO / "docs" / "prototype" / "index.html").read_text(encoding="utf-8")
    checks["prototypeSecurityRedLinesClean"] = (
        proto_src_ok and "localStorage.setItem" not in app_js and "sessionStorage.setItem" not in app_js
        and not any(d in app_js or d in index_html_txt for d in external_cdn_domains)
        and re.search(r'<script[^>]+src=["\']https?://', index_html_txt, re.I) is None
    )

    # 8. 官方 verify-snapshots 配对核验计数（只读调用，预期 5A r3 5 项 + 5B r1 5 项 + 5B r2 5 项 = 15 项一致）
    skill_doc_script = Path.home() / ".agents" / "skills" / "fullstack-general" / "scripts" / "check_project_docs.py"
    vp = subprocess.run(
        [sys.executable, "-X", "utf8", "-B", str(skill_doc_script), "--root", ".", "--strict", "--verify-snapshots"],
        cwd=str(REPO), capture_output=True, text=True, encoding="utf-8",
    )
    matched_sha_pairs = sum(1 for l in vp.stdout.splitlines() if "快照摘要一致" in l and l.startswith("[OK]"))
    checks["officialVerifySnapshotsExit0And15PairsMatched"] = (vp.returncode == 0 and matched_sha_pairs == 15)

    report = {
        "checkedAt": __import__("datetime").datetime.now().strftime("%Y-%m-%d %H:%M:%S"),
        "checks": checks,
        "metrics": {
            "r2TripleMatched": triple2,
            "r1SnapshotMatchedCount": r1_snap_ok,
            "r1SnapshotManifestCount": len(m1["files"]),
            "gitHead": head,
            "prdSha256": prd_sha,
            "taskStatusCounts": {"已完成": st_done, "待开发": st_todo, "开发中": st_dev},
        },
        "allPass": all(checks.values()),
    }
    (EV_R2 / "final-audit-5b-r2.json").write_text(json.dumps(report, ensure_ascii=False, indent=2), encoding="utf-8")
    print(json.dumps(report, ensure_ascii=False, indent=2))
    raise SystemExit(0 if report["allPass"] else 1)


if __name__ == "__main__":
    main()
