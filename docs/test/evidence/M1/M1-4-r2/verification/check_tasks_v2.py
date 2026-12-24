# -*- coding: utf-8 -*-
"""M1-4-r2 跨文档任务一致性终检（52 任务；保留并核对 M1-4-r1 失效历史）。"""
from __future__ import annotations

import hashlib
import json
import re
import sys
from pathlib import Path

ROOT = Path(r"E:\Desktop\Workspace2\Web2MD").resolve()
PRD_SHA = "5d0668b3a0d640a84784837504ef084030889c73afe8d6b05cdfb20b0e0fc480"
STAGES = ["5A", "5B", "5C", "5D", "6", "7", "8", "9"]
EXPECTED_STAGE_TASKS = {"5A": 3, "5B": 3, "5C": 21, "5D": 12, "6": 3, "7": 2, "8": 6, "9": 2}


def split_cells(line: str) -> list[str]:
    return [c.strip() for c in re.split(r"(?<!\\)\|", line.strip().strip("|"))]


def without_fenced(text: str) -> list[str]:
    out, in_f, marker = [], False, ""
    for line in text.splitlines():
        s = line.strip()
        if not in_f and (s.startswith("```") or s.startswith("~~~")):
            in_f, marker = True, s[:3]
            continue
        if in_f and s.startswith(marker):
            in_f = False
            continue
        if not in_f:
            out.append(line)
    return out


def slugify(heading: str) -> str:
    h = re.sub(r"<[^>]+>", "", heading)
    h = re.sub(r"!?\[([^\]]*)\]\([^)]*\)", r"\1", h)
    h = re.sub(r"[`*_~]", "", h).strip().lower()
    chars = []
    for ch in h:
        if ch.isalnum() or ch in ("-", "_", " "):
            chars.append(ch)
    return re.sub(r"\s+", "-", "".join(chars))


def build_anchors(path: Path) -> set[str]:
    anchors, used = set(), {}
    for line in without_fenced(path.read_text(encoding="utf-8-sig")):
        for m in re.finditer(r'<a\s+(?:id|name)="([^"]+)"', line, re.I):
            anchors.add(m.group(1))
        hm = re.match(r"^#{1,6}\s+(.+?)\s*$", line)
        if hm:
            base = slugify(re.sub(r"\s+#+\s*$", "", hm.group(1)))
            n = used.get(base, 0)
            used[base] = n + 1
            anchors.add(base if n == 0 else f"{base}-{n}")
            anchors.add(re.sub(r"[^\w一-鿿\- ]", "", re.sub(r"[`*_]", "", hm.group(1)).lower()).replace(" ", "-"))
    return anchors


def section_of(text: str, heading: str) -> str:
    lines = text.splitlines()
    out, in_sec, lvl0 = [], False, 0
    for line in lines:
        m = re.match(r"^(#{1,6})\s+(.+?)\s*$", line)
        if m:
            lvl, title = len(m.group(1)), m.group(2).strip()
            if not in_sec:
                if lvl == 2 and title == heading:
                    in_sec, lvl0 = True, lvl
                    continue
            else:
                if lvl <= lvl0:
                    break
                out.append(line)
        elif in_sec:
            out.append(line)
    return "\n".join(out)


def main() -> int:
    expect_submit = "--expect-submit" in sys.argv
    errors: list[str] = []
    prog_text = (ROOT / "docs/plan/project-progress.md").read_text(encoding="utf-8")
    plan_text = (ROOT / "docs/plan/project-dev-plan.md").read_text(encoding="utf-8")

    if hashlib.sha256((ROOT / "docs/prd/prd.md").read_bytes()).hexdigest() != PRD_SHA:
        errors.append("PRD HASH CHANGED")
    for forb in ("STEP-4.md", "STEP-1-2.md", "STEP-3.md"):
        if (ROOT / "docs/plan/tasks/M1" / forb).exists():
            errors.append(f"forbidden file exists: {forb}")
    if list((ROOT / "web").iterdir()) or list((ROOT / "server").iterdir()):
        errors.append("web/ or server/ not empty during step 4")

    # PRD 71 场景真实计数
    prd = (ROOT / "docs/prd/prd.md").read_text(encoding="utf-8")
    total_gwt = 0
    for m in re.finditer(r"^#### (P0-\d+)\s+(.+?)$", prd, flags=re.M):
        start = m.end()
        ends = [x for x in (prd.find("\n#### P0-", start), prd.find("\n### ", start)) if x != -1]
        sec = prd[start: min(ends) if ends else len(prd)]
        total_gwt += len(re.findall(r"^\s*\d+\.\s+.*Given", sec, flags=re.M))
    if total_gwt != 71:
        errors.append(f"PRD Given count {total_gwt} != 71")

    expected_ids = [f"T-{i:03d}" for i in range(1, 53)]

    # 任务总表
    tsec = section_of(prog_text, "任务池")
    first_tbl = []
    for l in tsec.splitlines():
        if l.strip().startswith("|"):
            first_tbl.append(l)
        elif first_tbl:
            break
    if not first_tbl or split_cells(first_tbl[0]) != ["任务ID", "名称", "阶段/切片", "状态", "优先级", "负责人", "调度详情"]:
        errors.append("任务总表 header invalid")
    master: dict[str, list[str]] = {}
    for l in first_tbl[2:]:
        c = split_cells(l)
        if len(c) != 7:
            errors.append(f"master row cols {len(c)}")
            continue
        tid = c[0]
        if tid in master:
            errors.append(f"dup master id {tid}")
        master[tid] = c
        if c[3] != "待开发" or c[4] != "P0" or c[5] != "main":
            errors.append(f"{tid} bad status/prio/owner: {c[3:6]}")
        if not re.match(r"^M1/(5A|5B|5C|5D|6|7|8|9)$", c[2]):
            errors.append(f"{tid} bad stage {c[2]}")
        if c[6] != f"[详情](#{tid.lower()}-调度)":
            errors.append(f"{tid} bad detail link {c[6]}")
    if sorted(master) != expected_ids:
        errors.append(f"master IDs != T-001..T-052 ({len(master)})")

    # 调度块
    sb = prog_text.index("## 任务池")
    se = prog_text.index("## 模块索引")
    sched = list(re.finditer(r'<a id="(t-\d{3})-调度"></a>\n### (T-\d{3}) 调度\n', prog_text))
    blocks = {}
    for i, m in enumerate(sched):
        if m.start() < sb or m.end() > se:
            continue
        end = sched[i + 1].start() if i + 1 < len(sched) and sched[i + 1].start() < se else se
        tid = m.group(2)
        if m.group(1) != tid.lower() or tid in blocks:
            errors.append(f"bad sched anchor/dup {m.group(0)}")
        blocks[tid] = prog_text[m.end():end]
    if sorted(blocks) != expected_ids:
        errors.append(f"sched count != 52 ({len(blocks)})")

    req_f = ["拓扑 / 来源", "影响位置", "依赖任务/契约", "顺序/并行条件", "阶段任务文档", "预期产出 / 实际产出 / 验证证据", "阻塞 / 下一步", "正式验收记录"]
    for tid in expected_ids:
        blk = blocks.get(tid, "")
        fields = {}
        for line in blk.splitlines():
            fm = re.match(r"^- \*\*(.+?)\*\*：(.*)$", line)
            if fm:
                fields[fm.group(1)] = fm.group(2).strip()
        for f in req_f:
            if not fields.get(f):
                errors.append(f"{tid} missing sched field {f}")
        if not re.match(r"^分离式 / PRD$", fields.get("拓扑 / 来源", "")):
            errors.append(f"{tid} bad source {fields.get('拓扑 / 来源')}")
        dm = re.search(r"\]\(tasks/M1/STEP-([^)#]+)\.md#(t-\d{3})\)", fields.get("阶段任务文档", ""))
        if not dm:
            errors.append(f"{tid} bad STEP link")
        else:
            stg_name, frag = dm.group(1), dm.group(2)
            if frag != tid.lower() or stg_name != master[tid][2].split("/")[-1]:
                errors.append(f"{tid} STEP link mismatch")
            tp = ROOT / f"docs/plan/tasks/M1/STEP-{stg_name}.md"
            if not tp.is_file() or frag not in build_anchors(tp):
                errors.append(f"{tid} STEP anchor missing")
        for ref_t in re.findall(r"\bT-\d{3}\b", fields.get("依赖任务/契约", "")):
            if ref_t not in master or int(ref_t.split("-")[1]) >= int(tid.split("-")[1]):
                errors.append(f"{tid} bad dep ref {ref_t}")

    # STEP 检查
    step_owner: dict[str, str] = {}
    forbidden_re = re.compile(r"^- \*\*(任务状态|状态|负责人|优先级|调度依赖|阻塞|下一步|验收结论|验收状态)\*\*：", flags=re.M)
    p0_impl = set()
    for stg in STAGES:
        sp = ROOT / f"docs/plan/tasks/M1/STEP-{stg}.md"
        if not sp.is_file():
            errors.append(f"missing {sp}")
            continue
        st = sp.read_text(encoding="utf-8")
        if f"- **阶段**：{stg}" not in st or "**完结标记**" in st:
            errors.append(f"STEP-{stg} index tags issue")
        idx = []
        for l in section_of(st, "阶段任务清单").splitlines():
            if l.strip().startswith("|"):
                idx.append(l)
            elif idx:
                break
        if split_cells(idx[0]) != ["任务 ID", "业务切片（如有）", "一句话范围", "影响位置", "详情"]:
            errors.append(f"STEP-{stg} index header wrong")
        idx_ids = [split_cells(l)[0] for l in idx[2:]]

        pat = list(re.finditer(r'<a id="(t-\d{3})"></a>\n## (.+)\n\n任务 ID：(T-\d{3})\n', st))
        body_ids = []
        for i, m in enumerate(pat):
            anchor, title, tid = m.group(1), m.group(2), m.group(3)
            body_ids.append(tid)
            if anchor != tid.lower():
                errors.append(f"STEP-{stg} anchor mismatch {anchor}")
            end = pat[i + 1].start() if i + 1 < len(pat) else st.index("## 阶段完成结果")
            blk = st[m.end():end]
            if master.get(tid, ["", None])[1] != title:
                errors.append(f"{tid} title mismatch")
            for sub in ["### 目标与边界", "#### 目标", "#### 范围内", "#### 范围外", "### 技术方案", "#### 影响位置", "#### 实现说明", "#### 权威文档引用", "### 实施步骤", "### 技术输入与交付", "### 验证与验收", "### 待验证线索", "### 风险与恢复"]:
                if sub not in blk:
                    errors.append(f"{tid} missing sub {sub}")
            if forbidden_re.search(blk):
                errors.append(f"{tid} forbidden maintenance field in STEP")
            vsec = blk.split("### 验证与验收", 1)[1].split("### 待验证线索", 1)[0]
            vtbl = [l for l in vsec.splitlines() if l.strip().startswith("|")]
            if len(vtbl) < 4 or len(split_cells(vtbl[0])) != 7:
                errors.append(f"{tid} validation table rows/cols bad")
            else:
                for dl in vtbl[2:]:
                    cs = split_cells(dl)
                    if len(cs) != 7 or cs[5] != "未验证（步骤 4 计划阶段，尚未执行）":
                        errors.append(f"{tid} planned verification cell invalid")
            if tid in step_owner:
                errors.append(f"{tid} in multiple STEPs")
            step_owner[tid] = stg
            if master.get(tid, ["", "", ""])[2] != f"M1/{stg}":
                errors.append(f"{tid} master stage != {stg}")
            if stg in ("5C", "5D"):
                p0_impl.update(re.findall(r"P0-(?:10|[1-9])\b", blk))
        if idx_ids != body_ids or len(body_ids) != EXPECTED_STAGE_TASKS[stg]:
            errors.append(f"STEP-{stg} ids count mismatch: {idx_ids} vs {body_ids}")

    if sorted(step_owner) != expected_ids:
        errors.append(f"STEP union != 52 ({len(step_owner)})")
    miss_p0 = [f"P0-{i}" for i in range(1, 11) if f"P0-{i}" not in p0_impl]
    if miss_p0:
        errors.append(f"P0 missing impl stage citation: {miss_p0}")

    # project-dev-plan 检查
    m1l = [l for l in plan_text.splitlines() if l.startswith("- [") and "**M1**" in l]
    if len(m1l) != 1 or not m1l[0].startswith("- [ ] **M1**"):
        errors.append("M1 milestone must stay unchecked")
    if "- [x]" in plan_text.lower():
        errors.append("checked milestone found")

    # 阶段 4 行 & M1-4-r1 / M1-4-r2 记录
    s4 = [split_cells(l) for l in prog_text.splitlines() if l.startswith("| 4 | 任务拆解 |")]
    if len(s4) != 1:
        errors.append("stage 4 row missing")
    else:
        if expect_submit and not (s4[0][2] == "待验收" and s4[0][3] == "待结论" and "#m1-4-r2" in s4[0][4]):
            errors.append(f"stage 4 not in r2 submit state: {s4[0]}")
        if not expect_submit and not (s4[0][2] == "进行中" and s4[0][3] == "未提交"):
            errors.append(f"stage 4 expected 进行中 in precheck: {s4[0]}")

    # M1-4-r1 失效历史与不可变旧快照完整性
    if '<a id="m1-4-r1"></a>' not in prog_text:
        errors.append("M1-4-r1 history missing")
    else:
        r1rec = prog_text.split('<a id="m1-4-r1"></a>', 1)[1].split("\n---\n", 1)[0]
        if "失效" not in r1rec or "选项 A" not in r1rec:
            errors.append("M1-4-r1 invalidation note missing")
    r1_manifest_p = ROOT / "docs/test/evidence/M1/M1-4-r1/submission-snapshot/manifest.json"
    if not r1_manifest_p.is_file():
        errors.append("M1-4-r1 original manifest missing")
    else:
        r1m = json.loads(r1_manifest_p.read_text(encoding="utf-8"))
        for e in r1m["files"]:
            sp = ROOT / "docs/test/evidence/M1/M1-4-r1/submission-snapshot" / e["path"]
            if not sp.is_file() or hashlib.sha256(sp.read_bytes()).hexdigest() != e["sha256"]:
                errors.append(f"M1-4-r1 immutable snapshot tampered: {e['path']}")

    if expect_submit:
        if '<a id="m1-4-r2"></a>' not in prog_text:
            errors.append("missing m1-4-r2 anchor")
        else:
            rec = prog_text.split('<a id="m1-4-r2"></a>', 1)[1].split("\n---\n", 1)[0]
            if "- **结论 / 用户反馈 / 通过时间**：待结论 / 无 / 无" not in rec:
                errors.append("M1-4-r2 conclusion not 待结论")
            pairs = re.findall(r"- \[([^\]]+)\]\([^\)]+\)：.*?SHA256：`([0-9a-f]{64})`", rec)
            if len(pairs) < 20:
                errors.append(f"too few material hashes in M1-4-r2 ({len(pairs)})")
            for rel, eh in pairs:
                fp = (ROOT / rel).resolve()
                if not fp.is_file() or hashlib.sha256(fp.read_bytes()).hexdigest() != eh:
                    errors.append(f"M1-4-r2 material hash mismatch {rel}")
    elif '<a id="m1-4-r2"></a>' in prog_text:
        errors.append("M1-4-r2 record must not exist in precheck mode")

    for e in errors[:60]:
        print("ERROR:", e)
    print(f"TASK V2 CONSISTENCY expect_submit={expect_submit} tasks={len(master)} prd_scenarios={total_gwt} errors={len(errors)}")
    return 1 if errors else 0


if __name__ == "__main__":
    raise SystemExit(main())
