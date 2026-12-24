# -*- coding: utf-8 -*-
"""5A 提交后独立终检（只读校验，绝不修改已纳入快照的文件）。"""
from pathlib import Path
import hashlib
import json
import re
import subprocess

ROOT = Path(r"E:\Desktop\Workspace2\Web2MD")
PROG = ROOT / "docs/plan/project-progress.md"
STEP = ROOT / "docs/plan/tasks/M1/STEP-5A.md"
EVID = ROOT / "docs/test/evidence/M1/M1-5A-r1"
SNAP = EVID / "submission-snapshot"

checks = []


def record(name: str, ok: bool, detail: str = ""):
    checks.append({"name": name, "pass": bool(ok), "detail": detail})
    if not ok:
        print(f"FAIL: {name} -> {detail}")


def sha(p: Path) -> str:
    return hashlib.sha256(p.read_bytes()).hexdigest()


# 1. PRD 冻结哈希
record("PRD SHA256 冻结未变", sha(ROOT / "docs/prd/prd.md") == "5d0668b3a0d640a84784837504ef084030889c73afe8d6b05cdfb20b0e0fc480")

# 2. 快照三方哈希与两份 manifest 一致性
m_outer = json.loads((SNAP / "manifest.json").read_text(encoding="utf-8"))
m_inner_p = SNAP / "docs/test/evidence/M1/M1-5A-r1/submission-snapshot/manifest.json"
record("两份 manifest.json 哈希一致", sha(SNAP / "manifest.json") == sha(m_inner_p))
mismatches = []
for it in m_outer["files"]:
    s_now = sha(ROOT / it["path"])
    s_snap = sha(SNAP / it["path"])
    if not (s_now == s_snap == it["sha256"]):
        mismatches.append(it["path"])
record("16 个快照文件三方哈希 100% 一致", not mismatches and len(m_outer["files"]) == 16, str(mismatches))

# 3. 进度与任务表状态
prog = PROG.read_text(encoding="utf-8")
st5a = [l for l in prog.splitlines() if l.startswith("| 5A |")]
record("阶段 5A 为 待验收 | 待结论 且链接 M1-5A-r1", len(st5a) == 1 and "| 待验收 | 待结论 |" in st5a[0] and "#m1-5a-r1" in st5a[0], st5a[0] if st5a else "")
for tid in ("T-001", "T-002", "T-003"):
    rows = [l for l in prog.splitlines() if re.match(rf"^\| {tid} \|", l)]
    ok = len(rows) == 1 and f"| {tid} |" in rows[0] and "| 已完成 |" in rows[0]
    record(f"{tid} 总表状态为已完成", ok, rows[0][:80] if rows else "")

step_txt = STEP.read_text(encoding="utf-8")
record("STEP-5A 验证表无未验证占位残留", "未验证（步骤 4 计划阶段" not in step_txt)
record("STEP-5A 阶段完成结果已填非占位", "## 阶段完成结果" in step_txt and "未执行\n" not in step_txt[step_txt.index("## 阶段完成结果"):])
rec_start = prog.index('<a id="m1-5a-r1"></a>')
rec_end = prog.index("## 用户确认记录", rec_start)
rec_blk = prog[rec_start:rec_end]
record("M1-5A-r1 结论为 待结论 / 无 / 无", "- **结论**：`待结论 / 无 / 无`" in rec_blk)

# 4. 链接复核（进度 + STEP + index.md + design-spec.md）
def link_misses(p: Path):
    t = p.read_text(encoding="utf-8")
    miss = []
    for m in re.finditer(r"\]\(([^)\s]+)(?:\s+[^)]*)?\)", t):
        lk = m.group(1)
        if lk.startswith(("http://", "https://", "#", "mailto:", "file://")):
            continue
        clean = lk.split("#", 1)[0]
        if clean and not (p.parent / clean).resolve().exists():
            miss.append(lk)
    return miss

for name, p in [
    ("project-progress.md", PROG),
    ("STEP-5A.md", STEP),
    ("index.md", ROOT / "docs/prototype/index.md"),
    ("design-spec.md", ROOT / "docs/prototype/design-spec.md"),
]:
    ms = link_misses(p)
    record(f"{name} 相对链接零缺失", not ms, str(ms))

# 5. index.md 作为唯一入口与规格完整性
idx = (ROOT / "docs/prototype/index.md").read_text(encoding="utf-8")
spec = (ROOT / "docs/prototype/design-spec.md").read_text(encoding="utf-8")
record("index.md 含 index.html 与 design-spec 链接且声明唯一入口", "index.html" in idx and "design-spec.md" in idx and "唯一权威设计入口" in idx)
record("design-spec.md 含骨架/组件映射/交互流程/状态说明/5B待细化", all(k in spec for k in ["2. 页面骨架", "组件映射", "3.3 PRD 6.3 五条关键交互流程草案", "3.6 路由与状态说明", "5B 必须细化"]))
record("design-spec.md 无未替换章节占位", "<!-- SECTION-" not in spec and "已创建本文件" not in spec)
idx_clean = idx.replace("当前阶段状态：5A 原型设计已完成并提交", "OK")
record("index.md 阶段状态已更新为已提交验收", "已完成并提交 `M1-5A-r1` 用户验收" in idx)

# 6. 原型代码安全与边界静态检查
proto_js = (ROOT / "docs/prototype/app.js").read_text(encoding="utf-8")
proto_html = (ROOT / "docs/prototype/index.html").read_text(encoding="utf-8")
record("原型无 localStorage.setItem/sessionStorage 写入", "localStorage.setItem" not in proto_js and "sessionStorage." not in proto_js)
record("原型无原生 alert/confirm/prompt", not any(x in proto_js for x in ["alert(", "confirm(", "prompt("]))
record("原型 iframe sandbox 属性不含 allow-scripts", not re.search(r'<iframe[^>]*sandbox="[^"]*allow-scripts', proto_html) and "allow-scripts" not in (proto_html.split("sandbox=")[1].split(">")[0] if "sandbox=" in proto_html else ""))
record("原型 HTML 无外部 CDN script/link", 'src="http' not in proto_html and 'href="http' not in proto_html)

# 7. Git 状态与目录边界检查（绝不执行任何写 git 命令）
head = subprocess.run(["git", "rev-parse", "HEAD"], cwd=ROOT, capture_output=True, text=True, check=True).stdout.strip()
record("Git HEAD 仍为本地提交基线 0dbe0f5（未执行新提交）", head == "0dbe0f56b6665746da62675c4ec79bdd8a60fcd6", head)
web_files = list((ROOT / "web").rglob("*")) if (ROOT / "web").exists() else []
server_files = [p for p in (ROOT / "server").rglob("*") if p.is_file()] if (ROOT / "server").exists() else []
record("web/ 无任何文件产出（未写生产代码）", len(web_files) == 0, f"count={len(web_files)}")
record("server/ 无任何文件产出（5A 未写后端）", len(server_files) == 0, f"count={len(server_files)}")

summary = {
    "total": len(checks),
    "passed": sum(1 for c in checks if c["pass"]),
    "allPass": all(c["pass"] for c in checks),
    "checks": checks,
}
(EVID / "final-audit-results.json").write_text(json.dumps(summary, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
print(json.dumps({"total": summary["total"], "passed": summary["passed"], "allPass": summary["allPass"]}, ensure_ascii=False))
