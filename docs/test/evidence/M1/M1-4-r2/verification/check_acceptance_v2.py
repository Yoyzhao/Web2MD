# -*- coding: utf-8 -*-
"""M1-4-r2 验收通过态终检（只读）：通过结论、阶段行、22 材料哈希补充、提交/通过双快照一致与 Git 忽略边界。"""
from __future__ import annotations

import hashlib
import json
import re
import subprocess
from pathlib import Path

ROOT = Path(r"E:\Desktop\Workspace2\Web2MD").resolve()


def sha(p: Path) -> str:
    return hashlib.sha256(p.read_bytes()).hexdigest()


def main() -> int:
    errors: list[str] = []
    prog = (ROOT / "docs/plan/project-progress.md").read_text(encoding="utf-8")

    # 1. 阶段 4 行与结论
    s4 = [l for l in prog.splitlines() if l.startswith("| 4 | 任务拆解 |")]
    if len(s4) != 1 or "| 已完成 | 已通过 |" not in s4[0] or "#m1-4-r2" not in s4[0]:
        errors.append(f"stage 4 row not completed/passed: {s4}")

    if '<a id="m1-4-r2"></a>' not in prog:
        errors.append("missing m1-4-r2 anchor")
        print(errors)
        return 1
    rec = prog.split('<a id="m1-4-r2"></a>', 1)[1].split("\n---\n", 1)[0]
    if "- **结论 / 用户反馈 / 通过时间**：已通过 /" not in rec:
        errors.append("M1-4-r2 conclusion not 已通过")

    # 2. 任务池仍为 52 个待开发（步骤 4 不含开发任务）
    pool = prog[prog.index("### 任务总表"):prog.index("## 模块索引")]
    rows = [l for l in pool.splitlines() if re.match(r"^\| T-\d{3} \|", l)]
    if len(rows) != 52 or any("| 待开发 |" not in r for r in rows):
        errors.append(f"task pool rows/status wrong: {len(rows)}")

    # 3. 提交快照 manifest 与提交材料原始哈希核对（除 project-progress.md 外，其余 22 个仅 .gitignore 允许白名单增量）
    sub_root = ROOT / "docs/test/evidence/M1/M1-4-r2/submission-snapshot"
    sub_manifest = json.loads((sub_root / "manifest.json").read_text(encoding="utf-8"))
    orig_hash_map = {e["path"]: e["sha256"] for e in sub_manifest["files"]}
    for rel, oh in orig_hash_map.items():
        if sha(sub_root / rel) != oh:
            errors.append(f"submission snapshot tampered: {rel}")

    acc_root = ROOT / "docs/test/evidence/M1/M1-4-r2/accepted-snapshot"
    acc_manifest = json.loads((acc_root / "manifest.json").read_text(encoding="utf-8"))
    for e in acc_manifest["files"]:
        rel = e["path"]
        disk_p = ROOT / rel
        snap_p = acc_root / rel
        if not disk_p.is_file() or not snap_p.is_file():
            errors.append(f"accepted file missing: {rel}")
            continue
        if not (sha(disk_p) == e["sha256"] == sha(snap_p)):
            errors.append(f"accepted 3-way hash mismatch: {rel}")

        if rel != "project-progress.md" and rel != "docs/plan/project-progress.md":
            # 记录中列出的提交时原始哈希
            m = re.search(r"- \[" + re.escape(rel) + r"\]\([^\)]+\)：.*?SHA256：`([0-9a-f]{64})`", rec)
            if not m:
                # project-progress.md 显示名或带路径前缀
                m = re.search(r"- \[docs/plan/project-progress\.md\][\s\S]*?SHA256", rec)
            if rel in orig_hash_map:
                orig = orig_hash_map[rel]
                if rel == ".gitignore":
                    # 只允许在 *.log 后新增白名单注释与规则
                    before = (sub_root / ".gitignore").read_text(encoding="utf-8")
                    after = (ROOT / ".gitignore").read_text(encoding="utf-8")
                    expected_after = before.replace(
                        "*.log\n",
                        "*.log\n# 例外：持久验收证据目录中的正式回归与终检日志属于验收证据，允许入库（普通运行 *.log 仍忽略）\n!docs/test/evidence/**/*.log\n",
                        1,
                    )
                    if after != expected_after:
                        errors.append(".gitignore has unexpected diff beyond evidence *.log whitelist")
                elif sha(disk_p) != orig:
                    errors.append(f"non-progress material changed after submission: {rel}")

    # 4. 确认验收补充段列出的哈希与磁盘一致
    sup_m = re.search(r"- \*\*验收生效后文件状态补充\*\*：(.*)$", rec, flags=re.S)
    if not sup_m:
        errors.append("missing 验收生效后文件状态补充 block")
    else:
        pairs = re.findall(r"`([^\`]+\.(?:md|gitignore))`：`([0-9a-f]{64})`", sup_m.group(1))
        if len(pairs) < 20:
            errors.append(f"too few current hashes in supplement ({len(pairs)})")
        for rel, h in pairs:
            if sha(ROOT / rel) != h:
                errors.append(f"supplement hash mismatch for {rel}")

    # 5. Git 忽略边界实测：普通 .log 仍忽略，证据目录 .log 不再忽略；敏感目录仍忽略
    def is_ignored(rel: str) -> bool:
        p = subprocess.run(["git", "check-ignore", "-q", rel], cwd=str(ROOT))
        return p.returncode == 0

    if not is_ignored("web/test-temp.log") or not is_ignored(".env.dev") or not is_ignored("docs/secrets/a.txt") or not is_ignored(".artifacts/x.txt"):
        errors.append("gitignore failed to ignore normal logs/env/secrets/artifacts")
    if is_ignored("docs/test/evidence/M1/M1-3-r2/verification/regression-stdout.log"):
        errors.append("evidence .log still ignored despite whitelist")

    if (ROOT / "web").iterdir().__next__() if any((ROOT / "web").iterdir()) else False:
        errors.append("web/ not empty")
    if any((ROOT / "server").iterdir()):
        errors.append("server/ not empty")
    if hashlib.sha256((ROOT / "docs/prd/prd.md").read_bytes()).hexdigest() != "5d0668b3a0d640a84784837504ef084030889c73afe8d6b05cdfb20b0e0fc480":
        errors.append("PRD hash changed")

    for e in errors:
        print("ERROR:", e)
    print(f"ACCEPTANCE V2 CHECK errors={len(errors)} accepted_files={len(acc_manifest['files'])}")
    return 1 if errors else 0


if __name__ == "__main__":
    raise SystemExit(main())
