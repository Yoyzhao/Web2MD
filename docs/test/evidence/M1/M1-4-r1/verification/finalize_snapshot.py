# -*- coding: utf-8 -*-
"""步骤 4 提交快照固化与终检：
1. 校验默认模式预检通过后的产物存在，执行 build_step4 --submit（仅一次）。
2. 复制全部交付材料（按仓库相对路径）到 docs/test/evidence/M1/M1-4-r1/submission-snapshot/ 并生成 manifest.json。
3. 三方哈希核对（磁盘 == 快照 == manifest）+ 快照自包含链接互检 + 终检全量重跑（官方脚本 + doc_check + 任务一致性）。
4. 检查归档文件不被 .gitignore 忽略，输出保存到 verification/final-check-output.txt（不改动已快照文件）。
"""
from __future__ import annotations

import datetime
import hashlib
import json
import re
import shutil
import subprocess
import sys
import urllib.parse
from pathlib import Path

ROOT = Path(r"E:\Desktop\Workspace2\Web2MD").resolve()
BASE = ROOT / "docs/test/evidence/M1/M1-4-r1"
VER = BASE / "verification"
SNAP = BASE / "submission-snapshot"
SKILL_SCRIPTS = Path(r"C:\Users\Yoy\.agents\skills\fullstack-general\scripts")

sys.path.insert(0, str(VER))
import doc_check  # noqa: E402

MATERIALS = [
    ".gitignore",
    "docs/prd/prd.md",
    "docs/rules/project-rules.md",
    "docs/info/dev/dev-info.md",
    "docs/tech/tech-arch.md",
    "docs/tech/api-contract.md",
    "docs/tech/INDEX.md",
    "docs/tech/research/tech-stack-selection.md",
    "docs/tech/arch/ADR-001-前后端技术栈与本地资源打包选型.md",
    "docs/tech/arch/ADR-002-无持久化会话模型与受控临时资源生命周期.md",
    "docs/tech/arch/ADR-003-本地交付运行形态与端口约定.md",
    "docs/tech/arch/ADR-004-安全出站抓取固定IP连接与内容沙箱防线.md",
    "docs/plan/project-dev-plan.md",
    "docs/plan/project-progress.md",
    "docs/plan/tasks/M1/STEP-5A.md",
    "docs/plan/tasks/M1/STEP-5B.md",
    "docs/plan/tasks/M1/STEP-5C.md",
    "docs/plan/tasks/M1/STEP-5D.md",
    "docs/plan/tasks/M1/STEP-6.md",
    "docs/plan/tasks/M1/STEP-7.md",
    "docs/plan/tasks/M1/STEP-8.md",
    "docs/plan/tasks/M1/STEP-9.md",
]


def sha256_bytes(b: bytes) -> str:
    return hashlib.sha256(b).hexdigest()


def run(cmd: list[str]) -> tuple[int, str]:
    p = subprocess.run(cmd, cwd=str(ROOT), capture_output=True, text=True, encoding="utf-8", errors="replace")
    return p.returncode, (p.stdout or "") + (p.stderr or "")


def snapshot_links_self_contained() -> list[str]:
    errs: list[str] = []
    for md in SNAP.rglob("*.md"):
        lines = doc_check.without_fenced(md.read_text(encoding="utf-8-sig"))
        for idx, line in enumerate(lines, 1):
            clean = re.sub(r"`[^`]*`", "", line)
            for m in re.finditer(r"(?<!!)\[[^\]]*\]\(([^)]+)\)", clean):
                target = m.group(1).strip()
                if target.startswith(("http://", "https://", "mailto:")):
                    continue
                frag, path_part = "", target
                if "#" in target:
                    path_part, frag = target.split("#", 1)
                path_part, frag = urllib.parse.unquote(path_part), urllib.parse.unquote(frag)
                cand = (md.parent / path_part).resolve() if path_part else md
                if path_part and not cand.is_file():
                    # 链接指回工作区的 manifest.json（自身在根目录外）允许，但验证真实存在
                    errs.append(f"SNAP LINK missing: {md.relative_to(SNAP)} -> {target}")
                elif frag and cand.suffix.lower() == ".md" and cand.is_file():
                    if frag not in doc_check.build_anchors(cand):
                        errs.append(f"SNAP ANCHOR missing: {md.relative_to(SNAP)} -> {target}")
    return errs


def main() -> int:
    verify_only = "--verify-only" in sys.argv
    now_hm = datetime.datetime.now().astimezone().strftime("%H:%M")
    manifest_path = SNAP / "manifest.json"

    if not verify_only:
        if '<a id="m1-4-r1"></a>' in (ROOT / "docs/plan/project-progress.md").read_text(encoding="utf-8"):
            print("ABORT: M1-4-r1 already exists in progress (refusing to double-submit).")
            return 2

        # 1. 写入正式提交态
        rc, out = run([sys.executable, "-B", str(VER / "build_step4.py"), "--submit", "--time", now_hm])
        print(f"build_step4 --submit exit={rc} ({now_hm})")
        if rc != 0:
            print(out)
            return 1

        # 2. 复制快照
        SNAP.mkdir(parents=True, exist_ok=True)
        entries_new = []
        for rel in MATERIALS:
            src = ROOT / rel
            if not src.is_file():
                print(f"MISSING MATERIAL: {rel}")
                return 1
            dst = SNAP / rel
            dst.parent.mkdir(parents=True, exist_ok=True)
            shutil.copy2(src, dst)
            b = dst.read_bytes()
            entries_new.append({"path": rel, "bytes": len(b), "sha256": sha256_bytes(b)})

        manifest = {
            "revision": "M1-4-r1",
            "stage": "步骤 4（任务拆解与开发计划）",
            "generatedAt": datetime.datetime.now().astimezone().isoformat(),
            "note": "不可变提交快照；按仓库相对路径保存，仅本地持久归档，未执行 Git 提交。manifest.json 自身不计入哈希清单。",
            "fileCount": len(entries_new),
            "files": entries_new,
        }
        manifest_path.write_text(json.dumps(manifest, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")

        mirror_manifest = SNAP / "docs/test/evidence/M1/M1-4-r1/submission-snapshot/manifest.json"
        mirror_manifest.parent.mkdir(parents=True, exist_ok=True)
        shutil.copy2(manifest_path, mirror_manifest)

    manifest_data = json.loads(manifest_path.read_text(encoding="utf-8"))
    entries = manifest_data["files"]
    mirror_manifest = SNAP / "docs/test/evidence/M1/M1-4-r1/submission-snapshot/manifest.json"

    logs: list[str] = []
    ok = True

    # 3. 三方哈希核对
    mismatches = []
    if mirror_manifest.read_bytes() != manifest_path.read_bytes():
        mismatches.append("manifest-mirror-diverged")
    for e in entries:
        disk_b = (ROOT / e["path"]).read_bytes()
        snap_b = (SNAP / e["path"]).read_bytes()
        if not (sha256_bytes(disk_b) == e["sha256"] == sha256_bytes(snap_b)) or len(disk_b) != e["bytes"]:
            mismatches.append(e["path"])
    logs.append(f"=== snapshot 3-way hash check (files={len(entries)}, mismatches={len(mismatches)}) ===\n{mismatches}\n")
    if mismatches:
        ok = False

    # 4. 快照内自包含链接验证
    snap_link_errs = snapshot_links_self_contained()
    logs.append(f"=== snapshot self-contained link check (errors={len(snap_link_errs)}) ===\n" + "\n".join(snap_link_errs[:30]) + "\n")
    if snap_link_errs:
        ok = False

    # 5. 全套终检
    steps: list[tuple[str, list[str]]] = [
        ("official check_local_secrets", [sys.executable, "-B", str(SKILL_SCRIPTS / "check_local_secrets.py"), "--root", "."]),
        ("official check_project_info", [sys.executable, "-B", str(SKILL_SCRIPTS / "check_project_info.py"), "--root", ".", "docs/info/dev/dev-info.md"]),
        ("tasks consistency (--expect-submit)", [sys.executable, "-B", str(VER / "check_tasks_consistency.py"), "--expect-submit"]),
        ("doc_check all 21 delivery files", [sys.executable, "-B", str(VER / "doc_check.py"), *MATERIALS[1:]]),
    ]
    for name, cmd in steps:
        rc, out = run(cmd)
        logs.append(f"=== {name} (exit={rc}) ===\n{out.strip()}\n")
        print(f"[{name}] exit={rc}")
        if rc != 0:
            ok = False

    # 6. git check-ignore 检查归档文件不被忽略
    archived_rel = []
    for p in BASE.rglob("*"):
        if p.is_file() and "__pycache__" not in p.parts and p.suffix != ".pyc":
            archived_rel.append(p.relative_to(ROOT).as_posix())
    rc_ig, out_ig = run(["git", "check-ignore", "--stdin"] if False else ["git", "check-ignore", *archived_rel])
    # git check-ignore 只列出“被忽略”的文件；无输出 + rc=1 表示全部未忽略
    ignored_list = [x.strip() for x in out_ig.splitlines() if x.strip()]
    logs.append(f"=== git check-ignore on {len(archived_rel)} archived files: rc={rc_ig}, ignored_count={len(ignored_list)} ===\n{ignored_list}\n")
    print(f"[git check-ignore] checked={len(archived_rel)} ignored={len(ignored_list)}")
    if ignored_list:
        ok = False

    # 顺带打印一个调度块样本确认排版（只读）
    ptxt = (ROOT / "docs/plan/project-progress.md").read_text(encoding="utf-8")
    i = ptxt.index('<a id="t-001-调度"></a>')
    sample = ptxt[i:i + 1100]
    logs.append("=== sample scheduling block T-001 ===\n" + sample + "\n")

    (VER / "final-check-output.txt").write_text("\n".join(logs), encoding="utf-8")
    print("FINAL_SUBMIT_RESULT:", "ALL_VERIFIED" if ok else "FAILED")
    return 0 if ok else 1


if __name__ == "__main__":
    raise SystemExit(main())
