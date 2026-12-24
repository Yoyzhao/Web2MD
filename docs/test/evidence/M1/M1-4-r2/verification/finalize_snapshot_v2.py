# -*- coding: utf-8 -*-
"""M1-4-r2 提交快照固化与全套只读终检（支持 --verify-only 只读复验）。"""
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
BASE = ROOT / "docs/test/evidence/M1/M1-4-r2"
VER = BASE / "verification"
SNAP = BASE / "submission-snapshot"
SKILL_SCRIPTS = Path(r"C:\Users\Yoy\.agents\skills\fullstack-general\scripts")

sys.path.insert(0, str(VER))
import doc_check  # noqa: E402
from build_step4_v2 import material_list  # noqa: E402

MATERIALS = [".gitignore"] + [rel for rel, _ in material_list()] + ["docs/plan/project-progress.md"]


def sha256_b(b: bytes) -> str:
    return hashlib.sha256(b).hexdigest()


def run(cmd: list[str]) -> tuple[int, str]:
    p = subprocess.run(cmd, cwd=str(ROOT), capture_output=True, text=True, encoding="utf-8", errors="replace")
    return p.returncode, (p.stdout or "") + (p.stderr or "")


def snap_links_ok() -> list[str]:
    errs = []
    for md in SNAP.rglob("*.md"):
        for line in doc_check.without_fenced(md.read_text(encoding="utf-8-sig")):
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
                    errs.append(f"SNAP missing link {md.relative_to(SNAP)} -> {target}")
                elif frag and cand.suffix.lower() == ".md" and cand.is_file() and frag not in doc_check.build_anchors(cand):
                    errs.append(f"SNAP missing anchor {md.relative_to(SNAP)} -> {target}")
    return errs


def main() -> int:
    verify_only = "--verify-only" in sys.argv
    manifest_path = SNAP / "manifest.json"
    mirror_manifest = SNAP / "docs/test/evidence/M1/M1-4-r2/submission-snapshot/manifest.json"

    if not verify_only:
        if '<a id="m1-4-r2"></a>' in (ROOT / "docs/plan/project-progress.md").read_text(encoding="utf-8"):
            print("ABORT: M1-4-r2 already submitted")
            return 2
        now_hm = datetime.datetime.now().astimezone().strftime("%H:%M")
        rc, out = run([sys.executable, "-B", str(VER / "build_step4_v2.py"), "--submit"])
        # build_step4_v2 内部取当前时间，与 now_hm 同分钟
        print(f"build_step4_v2 --submit exit={rc}")
        if rc != 0:
            print(out)
            return 1
        SNAP.mkdir(parents=True, exist_ok=True)
        # 若重跑，清理旧快照目录内已有文件以确保干净（仅处理本快照目录）
        entries = []
        for rel in MATERIALS:
            src = ROOT / rel
            assert src.is_file(), f"missing {rel}"
            dst = SNAP / rel
            dst.parent.mkdir(parents=True, exist_ok=True)
            shutil.copy2(src, dst)
            b = dst.read_bytes()
            entries.append({"path": rel, "bytes": len(b), "sha256": sha256_b(b)})
        manifest = {
            "revision": "M1-4-r2",
            "stage": "步骤 4（任务拆解与开发计划，复核修订重提）",
            "generatedAt": datetime.datetime.now().astimezone().isoformat(),
            "note": "不可变提交快照；仅本地持久归档未执行 Git 提交；manifest.json 自身不计入哈希清单（镜像副本与根副本内容一致）。",
            "fileCount": len(entries),
            "files": entries,
        }
        manifest_path.write_text(json.dumps(manifest, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
        mirror_manifest.parent.mkdir(parents=True, exist_ok=True)
        shutil.copy2(manifest_path, mirror_manifest)
        # 同步放入前次 M1-4-r1 manifest 只读镜像副本，保证快照内历史引用链接自包含解析
        m1_src = ROOT / 'docs/test/evidence/M1/M1-4-r1/submission-snapshot/manifest.json'
        m1_dst = SNAP / 'docs/test/evidence/M1/M1-4-r1/submission-snapshot/manifest.json'
        m1_dst.parent.mkdir(parents=True, exist_ok=True)
        shutil.copy2(m1_src, m1_dst)

    manifest = json.loads(manifest_path.read_text(encoding="utf-8"))
    entries = manifest["files"]
    logs: list[str] = []
    ok = True

    mismatches = []
    if mirror_manifest.read_bytes() != manifest_path.read_bytes():
        mismatches.append("mirror-manifest-differs")
    for e in entries:
        db = (ROOT / e["path"]).read_bytes()
        sb = (SNAP / e["path"]).read_bytes()
        if not (sha256_b(db) == e["sha256"] == sha256_b(sb)) or len(db) != e["bytes"]:
            mismatches.append(e["path"])
    logs.append(f"=== snapshot 3-way hash (files={len(entries)}, mismatches={len(mismatches)}) ===\n{mismatches}\n")
    if mismatches:
        ok = False

    sl_errs = snap_links_ok()
    logs.append(f"=== snapshot self-contained links (errors={len(sl_errs)}) ===\n" + "\n".join(sl_errs[:20]) + "\n")
    if sl_errs:
        ok = False

    doc_files = MATERIALS[1:]
    steps = [
        ("official check_local_secrets", [sys.executable, "-B", str(SKILL_SCRIPTS / "check_local_secrets.py"), "--root", "."]),
        ("official check_project_info", [sys.executable, "-B", str(SKILL_SCRIPTS / "check_project_info.py"), "--root", ".", "docs/info/dev/dev-info.md"]),
        ("doc_check all 21 files", [sys.executable, "-B", str(VER / "doc_check.py"), *doc_files]),
        ("tasks consistency v2 (--expect-submit)", [sys.executable, "-B", str(VER / "check_tasks_v2.py"), "--expect-submit"]),
        ("contract alignment fields/enums", [sys.executable, "-B", str(VER / "check_contract_alignment.py")]),
    ]
    for name, cmd in steps:
        rc, out = run(cmd)
        logs.append(f"=== {name} (exit={rc}) ===\n{out.strip()}\n")
        print(f"[{name}] exit={rc}")
        if rc != 0:
            ok = False

    archived = [p.relative_to(ROOT).as_posix() for p in BASE.rglob("*") if p.is_file() and "__pycache__" not in p.parts and p.suffix != ".pyc"]
    rc_ig, out_ig = run(["git", "check-ignore", *archived])
    ignored = [x for x in out_ig.splitlines() if x.strip()]
    logs.append(f"=== git check-ignore ({len(archived)} files, ignored={len(ignored)}) ===\n{ignored}\n")
    if ignored:
        ok = False

    (VER / "final-check-output.txt").write_text("\n".join(logs), encoding="utf-8")
    print(f"FINAL_R2_RESULT: {'ALL_VERIFIED' if ok else 'FAILED'} (files={len(entries)}, archived={len(archived)})")
    return 0 if ok else 1


if __name__ == "__main__":
    raise SystemExit(main())
