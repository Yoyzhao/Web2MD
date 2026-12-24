# -*- coding: utf-8 -*-
"""M1-5A-r2 提交后独立终检（严格只读，不修改任何快照内文件）。"""
from pathlib import Path
import hashlib
import json
import re
import subprocess

ROOT = Path(r"E:\Desktop\Workspace2\Web2MD")
PROG = ROOT / "docs/plan/project-progress.md"
STEP = ROOT / "docs/plan/tasks/M1/STEP-5A.md"
EVID2 = ROOT / "docs/test/evidence/M1/M1-5A-r2"
SNAP2 = EVID2 / "submission-snapshot"
SNAP1 = ROOT / "docs/test/evidence/M1/M1-5A-r1/submission-snapshot"

checks = []


def rec(name, ok, detail=""):
    checks.append({"name": name, "pass": bool(ok), "detail": detail})
    if not ok:
        print(f"FAIL: {name} -> {detail}")


def sha(p: Path) -> str:
    return hashlib.sha256(p.read_bytes()).hexdigest()


rec("冻结 PRD SHA256 未变", sha(ROOT / "docs/prd/prd.md") == "5d0668b3a0d640a84784837504ef084030889c73afe8d6b05cdfb20b0e0fc480")

# r2 快照三方一致
m2_outer_p = SNAP2 / "manifest.json"
m2_inner_p = SNAP2 / "docs/test/evidence/M1/M1-5A-r2/submission-snapshot/manifest.json"
m2 = json.loads(m2_outer_p.read_text(encoding="utf-8"))
rec("r2 两份 manifest.json 哈希一致", sha(m2_outer_p) == sha(m2_inner_p))
mis2 = [it["path"] for it in m2["files"] if not (sha(ROOT / it["path"]) == sha(SNAP2 / it["path"]) == it["sha256"])]
rec("r2 快照 18 个文件三方哈希 100% 一致", not mis2 and len(m2["files"]) == 18, str(mis2))

# r1 历史快照未受影响（快照目录内部文件与 r1 manifest 一致）
m1 = json.loads((SNAP1 / "manifest.json").read_text(encoding="utf-8"))
mis1 = [it["path"] for it in m1["files"] if sha(SNAP1 / it["path"]) != it["sha256"]]
rec("r1 历史不可变快照内部文件保持原样未篡改", not mis1 and len(m1["files"]) == 16, str(mis1))

# 进度与任务表
prog = PROG.read_text(encoding="utf-8")
st5a = [l for l in prog.splitlines() if l.startswith("| 5A |")]
rec("阶段 5A 为 待验收 | 待结论 且锚点指向 M1-5A-r2", len(st5a) == 1 and "| 待验收 | 待结论 |" in st5a[0] and "#m1-5a-r2" in st5a[0], st5a[0] if st5a else "")
for tid in ("T-001", "T-002", "T-003"):
    rows = [l for l in prog.splitlines() if re.match(rf"^\| {tid} \|", l)]
    rec(f"{tid} 在总表为已完成", len(rows) == 1 and "| 已完成 |" in rows[0])

rec("M1-5A-r1 保留未通过历史记录", "新建修订 M1-5A-r2" in prog and '<a id="m1-5a-r1"></a>' in prog)
rec("M1-5A-r2 结论为 待结论 / 无 / 无", '- **结论**：`待结论 / 无 / 无`' in prog)

step_txt = STEP.read_text(encoding="utf-8")
rec("STEP-5A 无未验证占位残留", "未验证（步骤 4 计划阶段" not in step_txt)
rec("STEP-5A 验证链接均指向 r2 证据而非被覆盖的 r1 目录", "M1-5A-r1/screenshots" not in step_txt and "M1-5A-r1/contrast-report" not in step_txt)
rec("T-001 L3 行以 待用户确认 开头（不代签）", "| 待用户确认（L3 视觉；Agent 已完成走查）" in step_txt)
rec("T-003 L3 行以 待用户确认 开头", "| 待用户确认（L3 视觉体验）" in step_txt)


def link_misses(p: Path):
    t = p.read_text(encoding="utf-8")
    ms = []
    for m in re.finditer(r"\]\(([^)\s]+)(?:\s+[^)]*)?\)", t):
        lk = m.group(1)
        if lk.startswith(("http://", "https://", "#", "mailto:", "file://")):
            continue
        c = lk.split("#", 1)[0]
        if c and not (p.parent / c).resolve().exists():
            ms.append(lk)
    return ms


for name, p in [
    ("project-progress.md", PROG),
    ("STEP-5A.md", STEP),
    ("index.md", ROOT / "docs/prototype/index.md"),
    ("design-spec.md", ROOT / "docs/prototype/design-spec.md"),
]:
    ms = link_misses(p)
    rec(f"{name} 相对链接零缺失", not ms, str(ms))

idx = (ROOT / "docs/prototype/index.md").read_text(encoding="utf-8")
spec = (ROOT / "docs/prototype/design-spec.md").read_text(encoding="utf-8")
rec("index.md 唯一权威入口含原型/规格/5B 清单链接", all(k in idx for k in ["index.html", "design-spec.md", "唯一权威设计入口", "M1-5A-r2"]))
rec("design-spec.md 严格按 PRD 6.3 原文流程 1～5 编写", all(k in spec for k in ["URL 主链路转换流程", "点选微调流程", "本地文件流程", "参数调优流程", "离线图片导出流程"]))

# 原型安全与边界静态检查
proto_js = (ROOT / "docs/prototype/app.js").read_text(encoding="utf-8")
proto_html = (ROOT / "docs/prototype/index.html").read_text(encoding="utf-8")
forbidden = "allow-" + "scripts"
rec("原型源码任何位置无禁脚本权限字面", forbidden not in proto_js and forbidden not in proto_html)
rec("原型无本地持久存储写入与原生弹窗", "localStorage.setItem" not in proto_js and "sessionStorage" not in proto_js and not any(x in proto_js for x in ["alert(", "confirm(", "prompt("]))
rec("原型无外部 CDN 与外部 fetch 调用", 'src="http' not in proto_html and 'href="http' not in proto_html and "fetch(" not in proto_js)

head = subprocess.run(["git", "rev-parse", "HEAD"], cwd=ROOT, capture_output=True, text=True, check=True).stdout.strip()
rec("Git HEAD 未变（未执行新 commit）", head == "0dbe0f56b6665746da62675c4ec79bdd8a60fcd6", head)
web_f = [p for p in (ROOT / "web").rglob("*")] if (ROOT / "web").exists() else []
srv_f = [p for p in (ROOT / "server").rglob("*") if p.is_file()] if (ROOT / "server").exists() else []
rec("web/ 无任何文件（未写生产代码）", len(web_f) == 0)
rec("server/ 无任何文件（未写后端代码）", len(srv_f) == 0)

summary = {"total": len(checks), "passed": sum(1 for c in checks if c["pass"]), "allPass": all(c["pass"] for c in checks), "checks": checks}
(EVID2 / "final-audit-results.json").write_text(json.dumps(summary, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
print(json.dumps({"total": summary["total"], "passed": summary["passed"], "allPass": summary["allPass"]}, ensure_ascii=False))
