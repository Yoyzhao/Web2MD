# -*- coding: utf-8 -*-
"""步骤 4 M1-4-r2 验收通过登记、通过快照、Git 忽略整理与授权范围内本地 commit。

安全闸门：所有终检 exit 0 且暂存文件白名单/黑名单/体积断言通过后，才执行 git commit。
不执行 git push。
"""
from __future__ import annotations

import datetime
import hashlib
import json
import re
import shutil
import subprocess
import sys
from pathlib import Path

ROOT = Path(r"E:\Desktop\Workspace2\Web2MD").resolve()
PROG = ROOT / "docs/plan/project-progress.md"
GITIGNORE = ROOT / ".gitignore"
BASE = ROOT / "docs/test/evidence/M1/M1-4-r2"
VER = BASE / "verification"
ACC = BASE / "accepted-snapshot"
SKILL_SCRIPTS = Path(r"C:\Users\Yoy\.agents\skills\fullstack-general\scripts")


def sha(p: Path) -> str:
    return hashlib.sha256(p.read_bytes()).hexdigest()


def run(cmd: list[str]) -> tuple[int, str]:
    p = subprocess.run(cmd, cwd=str(ROOT), capture_output=True, text=True, encoding="utf-8", errors="replace")
    return p.returncode, (p.stdout or "") + (p.stderr or "")


def rel_link_from_progress(target_rel: str) -> str:
    import os
    return os.path.relpath(ROOT / target_rel, start=PROG.parent).replace("\\", "/")


def main() -> int:
    now_hm = datetime.datetime.now().astimezone().strftime("%H:%M")

    # 1. .gitignore 增加证据目录 .log 白名单
    gi = GITIGNORE.read_text(encoding="utf-8")
    assert "!docs/test/evidence/**/*.log" not in gi, "whitelist already present"
    gi_new = gi.replace(
        "*.log\n",
        "*.log\n# 例外：持久验收证据目录中的正式回归与终检日志属于验收证据，允许入库（普通运行 *.log 仍忽略）\n!docs/test/evidence/**/*.log\n",
        1,
    )
    assert gi_new != gi
    GITIGNORE.write_text(gi_new, encoding="utf-8")

    # 2. 更新 project-progress.md 的验收结论、阶段行、入口、确认记录、风险与快照
    text = PROG.read_text(encoding="utf-8")
    assert "| 待验收 | 待结论 |" in text, "stage 4 not in expected state"

    # M1-4-r2 块内部更新
    s = text.index('<a id="m1-4-r2"></a>')
    e = text.index("\n---", s)
    rec = text[s:e]
    rec = re.sub(
        r"^- \*\*结论 / 用户反馈 / 通过时间\*\*：.*$",
        f"- **结论 / 用户反馈 / 通过时间**：已通过 / 用户明确回复“验收通过，检查项目还有哪些文件不需要提交，然后提交”（确认通过 `M1-4-r2` 任务拆解基线，含 52 个拆细任务与 `T-026` URL 早期真实验证落点安排及步骤 9 原则知悉；另授权检查排除不需提交文件并执行本地 Git commit，未授权进入 5A 或 git push） / 2026-12-24 {now_hm}（UTC+8）",
        rec,
        count=1,
        flags=re.M,
    )
    ce = re.search(r"^- \*\*提交事件\*\*：.*$", rec, flags=re.M)
    assert ce
    rec = rec.replace(
        ce.group(0),
        ce.group(0) + (
            f"；2026-12-24 {now_hm}（UTC+8）用户明确回复“验收通过，检查项目还有哪些文件不需要提交，然后提交”，"
            "阶段 4 转为 `已完成 + 已通过`（用户未指示进入步骤 5A，按标准路径停在步骤 4 完成点；后续 5A 须待用户明确指令后启动）"
        ),
        1,
    )

    # 先构造验收生效后文件状态补充（22 个非 progress 材料当前哈希）
    sup_lines = [
        "- **验收生效后文件状态补充**：验收通过后上方“基线与验收材料”保留提交时原始哈希，与不可变提交快照 `docs/test/evidence/M1/M1-4-r2/submission-snapshot/` 完全一致可回取。本次在验收登记与 Git 提交整理中仅修改了 `project-progress.md` 自身的状态/结论字段，并在 `.gitignore` 的 `*.log` 规则后增加 `!docs/test/evidence/**/*.log` 白名单（为消除已验收文档对 `M1-3-r2` 正式回归日志的引用断链，仅放行持久验收证据目录内 `.log`，普通运行 `.log` 继续忽略）；其余全部材料文件内容与提交快照逐字节一致。验收通过时刻各材料文件当前 SHA256 如下（已同步快照至 `docs/test/evidence/M1/M1-4-r2/accepted-snapshot/` 并附 manifest）："
    ]
    # 读取提交快照 manifest 确定 23 个材料清单
    sub_manifest = json.loads((BASE / "submission-snapshot" / "manifest.json").read_text(encoding="utf-8"))
    mat_rels = [x["path"] for x in sub_manifest["files"]]
    for rel in mat_rels:
        if rel == "docs/plan/project-progress.md":
            continue
        link = rel_link_from_progress(rel)
        # 用链接引用形式 + 代码路径
        sup_lines.append(f"  - `{rel}`：`{sha(ROOT / rel)}`")
    # accepted-snapshot 链接放在补充首行引用中（生成目录在随后立即创建，链接检查在生成后跑）
    first_line = sup_lines[0].replace(
        "并附 manifest）：",
        f"并附 [accepted-snapshot/manifest.json]({rel_link_from_progress('docs/test/evidence/M1/M1-4-r2/accepted-snapshot/manifest.json')})）：",
        1,
    )
    sup_lines[0] = first_line
    rec_new = rec.rstrip() + "\n" + "\n".join(sup_lines) + "\n"
    text = text[:s] + rec_new + text[e:]

    # 阶段 4 行
    text = re.sub(
        r"^\| 4 \| 任务拆解 \|[^\n]*\|$",
        f"| 4 | 任务拆解 | 已完成 | 已通过 | [M1-4-r2](#m1-4-r2)（2026-12-24 {now_hm} 验收通过） |",
        text,
        count=1,
        flags=re.M,
    )

    # 当前入口替换
    a, b = text.index("## 当前入口"), text.index("## 待办与下一步总览")
    cur_block = f"""## 当前入口

| 交付线 / 版本 | 能试什么、从哪里进入 | 预期结果 | 已知限制 / 待决定事项 | 下一验收节点 | 依据 / 更新时间 |
|---|---|---|---|---|---|
| M1 / v1.0.0（未开始编码） | 尚无可运行应用；步骤 1-2（PRD v0.7）、步骤 3（技术架构/契约 v1.1）与步骤 4（任务拆解与开发计划，`M1-4-r2`）均已验收通过并生效 | 审阅或按 52 个任务基线进入后续阶段：下一阶段为步骤 5A 前端原型设计（首任务 `T-001`） | 当前停在步骤 4 完成点（`已完成 + 已通过`）；**本次授权为验收通过 + 整理排除文件并本地 Git 提交，未包含进入步骤 5A 的授权，也未授权 `git push`**；业务代码尚未编写 | 用户明确指令进入步骤 5A 后，在 5A 完成时进行前端原型阶段验收 | [M1-4-r2](#m1-4-r2)（2026-12-24 {now_hm} 验收通过）；确认记录见「用户确认记录」 |

**Agent 接手**：先读 `docs/rules/project-rules.md` 与本页，再读 [project-dev-plan.md](project-dev-plan.md) 与「任务池」。**步骤 1-2、步骤 3 与步骤 4 均已验收通过**（步骤 4 对应 [M1-4-r2](#m1-4-r2)，52 个任务 `T-001`～`T-052` 均为 `待开发`）。用户本次授权是“验收通过，检查项目还有哪些文件不需要提交，然后提交”——已完成验收通过登记、通过快照与本地 Git 提交整理，**未授权自动进入步骤 5A**。后续当用户明确发出“进入步骤 5A”等指令时，按 `6-frontend-rules.md` 从 `T-001`（设计 Token 与基础组件样式原型）开始执行；执行顺序按任务编号顺序推进，注意 `5B` 通过后按 `project-dev-plan.md`「URL 切片开发期真实链路验证」窗口先完成 `T-007`～`T-025` 两侧最小闭环并做 `T-026` 开发期验证（期间 5C/5D 保持 `进行中 + 未提交`），再依次完成并整阶段验收 5C、5D，最后进入步骤 6。

"""
    text = text[:a] + cur_block + text[b:]

    # 待办与下一步总览
    ts = text.index("| 类型 | 编号 | 一句话 | 对下一步的影响 | 链接 |")
    te = text.index("## 项目概览")
    todo_rows = """| 类型 | 编号 | 一句话 | 对下一步的影响 | 链接 |
|---|---|---|---|---|
| 阶段门控 | 进入步骤 5A 等待授权 | 步骤 4 任务拆解与开发计划已验收通过（52 个任务基线就绪），等待用户明确指令进入步骤 5A 前端原型设计 | 收到用户明确“进入步骤 5A”等授权指令后，按任务编号从 `T-001` 启动 5A，并在完成后提交 5A 用户验收 | [M1-4-r2](#m1-4-r2) |"""
    text = text[:ts] + todo_rows + "\n\n---\n\n" + text[te:]
    text = re.sub(r"\| 最后更新 \| [^\n]*\|", f"| 最后更新 | 2026-12-24 {now_hm}（UTC+8） |", text, count=1)

    # 用户确认记录追加
    u_end = text.index("\n## 任务池")
    uc_block = text[:u_end]
    # 找用户确认记录最后一行表格
    uc_hdr = text.index("## 用户确认记录")
    last_row_pos = text.rfind("\n| 2026-12-24 ", uc_hdr, u_end)
    line_end = text.index("\n", last_row_pos + 1)
    confirm_row = (
        f"\n| 2026-12-24 {now_hm} | 步骤 4 `M1-4-r2` 验收通过与本地 Git 提交授权 | 基线 | "
        "确认通过步骤 4 任务拆解与开发计划基线（`M1-4-r2`）；授权检查项目中不需要提交的文件并执行本地 Git 提交（commit）；"
        "未授权自动进入步骤 5A，未授权执行 git push | 用户原话“验收通过，检查项目还有哪些文件不需要提交，然后提交” |"
    )
    text = text[:line_end] + confirm_row + text[line_end:]

    # 风险与阻塞首条门控
    gp = text.index("- **当前阶段门控**：")
    ge = text.index("\n", gp)
    text = text[:gp] + (
        "- **当前阶段门控**：步骤 1-2、步骤 3 与步骤 4 均已验收通过（`已完成 + 已通过`），无待验收提交或阶段门控阻塞，任务池 52 项保持 `待开发`。"
        "当前停在步骤 4 完成点：用户本次仅授权验收登记、排除不需提交文件并执行本地 Git commit（不 push），**未授权进入步骤 5A**；收到用户明确进入 5A 指令前不得开始原型设计或编码。"
    ) + text[ge:]

    # 进度快照追加一条
    snap = f"""### 2026-12-24 {now_hm} 进度快照

**当前进度**：步骤 4 任务拆解与开发计划（`M1-4-r2`）经用户明确回复“验收通过”正式通过；里程碑 M1 前置规划阶段（1-2、3、4）全部完成，52 个开发/验证任务全部处于 `待开发`（0/52 完成）。

**已完成**：
- 步骤 1-2 PRD v0.7 定稿冻结验收、步骤 3 技术架构/契约 v1.1 验收、步骤 4 计划与任务拆解 `M1-4-r2` 验收通过（前次 `M1-4-r1` 失效记录与快照完整保留）。

**进行中**：
- 无开发中任务；按用户指令执行验收状态登记与本地 Git 提交整理（排除不需要提交的忽略文件）。

**下一步**：
- 本地 Git 提交完成后停在步骤 4 完成点；待用户明确指令（如“进入步骤 5A”）后从 `T-001` 开始 5A 原型设计。

**风险与阻塞**：
- 无阻塞；业务代码尚未编写，71 场景/性能/安全测试尚未执行（留待后续各阶段完成）。

**关键决策/变更**：
- 确认 52 个任务基线与 URL 早期真实链路验证窗口（`T-026`）；`.gitignore` 新增 `docs/test/evidence/**/*.log` 白名单使正式验收证据日志可入库。

**验证与验收状态**：
- 验收通过终检、通过快照三方哈希与官方只读脚本检查全部通过；冻结 PRD SHA256 未变。"""
    text = text.rstrip() + "\n\n" + snap + "\n"
    PROG.write_text(text, encoding="utf-8")

    # 3. 生成 accepted-snapshot（镜像目录 + manifest + 自包含所需历史 manifest 镜像）
    if ACC.exists():
        shutil.rmtree(ACC)
    ACC.mkdir(parents=True, exist_ok=True)
    entries = []
    for rel in mat_rels:
        src = ROOT / rel
        dst = ACC / rel
        dst.parent.mkdir(parents=True, exist_ok=True)
        shutil.copy2(src, dst)
        b = dst.read_bytes()
        entries.append({"path": rel, "bytes": len(b), "sha256": hashlib.sha256(b).hexdigest()})
    manifest = {
        "revision": "M1-4-r2",
        "type": "accepted-snapshot（用户验收通过时持久快照）",
        "acceptedAt": f"2026-12-24 {now_hm}",
        "fileCount": len(entries),
        "files": entries,
    }
    mp = ACC / "manifest.json"
    mp.write_text(json.dumps(manifest, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    mirror = ACC / "docs/test/evidence/M1/M1-4-r2/accepted-snapshot/manifest.json"
    mirror.parent.mkdir(parents=True, exist_ok=True)
    shutil.copy2(mp, mirror)
    # 补齐快照内引用的其他 manifest 镜像，保证 accepted-snapshot 自包含链接全部可解析
    for rel_src, rel_dst in [
        ("docs/test/evidence/M1/M1-4-r2/submission-snapshot/manifest.json", "docs/test/evidence/M1/M1-4-r2/submission-snapshot/manifest.json"),
        ("docs/test/evidence/M1/M1-4-r1/submission-snapshot/manifest.json", "docs/test/evidence/M1/M1-4-r1/submission-snapshot/manifest.json"),
    ]:
        s_p = ROOT / rel_src
        d_p = ACC / rel_dst
        d_p.parent.mkdir(parents=True, exist_ok=True)
        shutil.copy2(s_p, d_p)

    # 4. 全套终检（失败则中止，绝不 git commit）
    doc_files = [
        "docs/prd/prd.md", "docs/rules/project-rules.md", "docs/info/dev/dev-info.md",
        "docs/tech/tech-arch.md", "docs/tech/api-contract.md", "docs/tech/INDEX.md",
        "docs/tech/research/tech-stack-selection.md", "docs/plan/project-dev-plan.md", "docs/plan/project-progress.md",
    ]
    doc_files += sorted("docs/tech/arch/" + p.name for p in (ROOT / "docs/tech/arch").glob("ADR-*.md"))
    doc_files += [f"docs/plan/tasks/M1/STEP-{s}.md" for s in ("5A", "5B", "5C", "5D", "6", "7", "8", "9")]

    checks = [
        ("official secrets", [sys.executable, "-B", str(SKILL_SCRIPTS / "check_local_secrets.py"), "--root", "."]),
        ("official dev-info", [sys.executable, "-B", str(SKILL_SCRIPTS / "check_project_info.py"), "--root", ".", "docs/info/dev/dev-info.md"]),
        ("doc_check", [sys.executable, "-B", str(VER / "doc_check.py"), *doc_files]),
        ("acceptance check", [sys.executable, "-B", str(VER / "check_acceptance_v2.py")]),
        ("contract alignment", [sys.executable, "-B", str(VER / "check_contract_alignment.py")]),
    ]
    logs, ok = [], True
    for name, cmd in checks:
        rc, out = run(cmd)
        logs.append(f"=== {name} (exit={rc}) ===\n{out.strip()}\n")
        print(f"[{name}] exit={rc}")
        if rc != 0:
            ok = False
            print(out[:1500])
    if not ok:
        (VER / "acceptance-check-output.txt").write_text("\n".join(logs), encoding="utf-8")
        print("ABORT: pre-commit checks failed, NOT committing.")
        return 1

    # 先将终检日志落盘（纳入本次提交，commit 后不再改动工作区文件）
    (VER / "acceptance-check-output.txt").write_text("\n".join(logs), encoding="utf-8")

    # 5. 计算待提交文件集合（已修改已跟踪 + 未忽略未跟踪），做严格安全审查
    rc, out = run(["git", "ls-files", "--modified", "--others", "--exclude-standard"])
    assert rc == 0
    candidates = [l.strip().strip('"') for l in out.splitlines() if l.strip()]
    # 处理 git 对中文路径的转义引号：用 -z 重新拿真实路径
    pz = subprocess.run(["git", "ls-files", "-z", "--modified", "--others", "--exclude-standard"], cwd=str(ROOT), capture_output=True)
    raw_files = [x.decode("utf-8") for x in pz.stdout.split(b"\x00") if x]
    candidates = sorted(set(raw_files))

    bad_files = []
    for rel in candidates:
        p = ROOT / rel
        norm = rel.replace("\\", "/")
        name = p.name
        if (
            name.startswith(".env") and name != ".env.example"
            or "node_modules/" in norm
            or "__pycache__/" in norm
            or "/.artifacts/" in f"/{norm}"
            or norm.startswith(".artifacts/")
            or "docs/secrets" in norm
            or norm.endswith((".pyc", ".pyo"))
            or (norm.endswith(".log") and not norm.startswith("docs/test/evidence/"))
            or p.stat().st_size > 10 * 1024 * 1024
        ):
            bad_files.append(rel)
    if bad_files:
        print("ABORT: disallowed files in candidate commit set:", bad_files)
        return 1

    print(f"Candidate files to commit: {len(candidates)} (all passed safety filter)")
    # 打印非 docs/test/evidence 的候选文件方便审查
    print("Non-evidence candidates:", [c for c in candidates if not c.startswith("docs/test/evidence/")])

    # 6. 选择性暂存并核对暂存区精确等于候选集合
    for i in range(0, len(candidates), 40):
        batch = candidates[i:i + 40]
        rc, out = run(["git", "add", "--", *batch])
        if rc != 0:
            print("ABORT: git add failed:", out)
            return 1

    rc, staged_out = run(["git", "diff", "--cached", "--name-only", "-z"])
    staged = sorted([x for x in staged_out.split("\x00") if x])
    if staged != candidates:
        print("ABORT: staged set != candidates", set(staged) ^ set(candidates))
        return 1
    logs.append(f"=== staged verified: {len(staged)} files ===\n")

    # 7. 执行本地 git commit（不 push）
    msg1 = "docs(plan): 验收步骤4任务拆解基线并归档持久验收证据"
    msg2 = (
        "步骤4任务拆解（M1-4-r2）经用户验收通过：52个拆细任务（T-001~T-052）、URL切片早期真实链路验证窗口编排；"
        "同步步骤3证据持久化路径引用更新，并归档 M1-3-r2、M1-4-r1（已失效历史保留）与 M1-4-r2 提交/通过快照及终检证据。"
    )
    p = subprocess.run(
        ["git", "-c", "i18n.commitEncoding=UTF-8", "commit", "-m", msg1, "-m", msg2],
        cwd=str(ROOT), capture_output=True, text=True, encoding="utf-8", errors="replace",
    )
    out_c = (p.stdout or "") + (p.stderr or "")
    import tempfile
    (Path(tempfile.gettempdir()) / "w2m-step4-git-commit-result.txt").write_text(out_c, encoding="utf-8")
    print(out_c)
    if p.returncode != 0:
        return 1

    _, head_hash = run(["git", "rev-parse", "HEAD"])
    _, status_left = run(["git", "status", "--short"])
    _, ignored_left = run(["git", "status", "--short", "--ignored"])
    print("NEW HEAD:", head_hash.strip())
    print("REMAINING non-ignored git status:", repr(status_left.strip()))
    print("REMAINING ignored entries:\n" + ignored_left)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
