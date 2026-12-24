# -*- coding: utf-8 -*-
"""步骤 4 跨文档任务一致性终检（只读）：
- 总表 / 调度块 / STEP 章节 / 锚点 四向一一对应
- 状态、优先级、负责人、阶段归属、来源枚举合规
- deps 无环且仅依赖更早任务
- stage-task-template 必备子节、7 列验证表、规划期未验证诚实声明、禁止维护字段
- project-dev-plan 里程碑未完结不勾选、无任务状态复制
- PRD 71 个 Given/When/Then 真实计数核对、P0 实现承接、PRD 哈希冻结
"""
from __future__ import annotations

import hashlib
import re
import sys
import urllib.parse
from pathlib import Path

ROOT = Path(r"E:\Desktop\Workspace2\Web2MD").resolve()
PRD_SHA_EXPECT = "5d0668b3a0d640a84784837504ef084030889c73afe8d6b05cdfb20b0e0fc480"
STAGES = ["5A", "5B", "5C", "5D", "6", "7", "8", "9"]
EXPECTED_STAGE_TASKS = {"5A": 3, "5B": 3, "5C": 15, "5D": 9, "6": 3, "7": 2, "8": 6, "9": 2}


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
        elif ord(ch) > 127 and ch.isalnum():
            chars.append(ch)
    return re.sub(r"\s+", "-", "".join(chars).strip())


def build_anchors(path: Path) -> set[str]:
    anchors, used, in_f = set(), {}, False
    for line in path.read_text(encoding="utf-8-sig").splitlines():
        s = line.strip()
        if s.startswith("```") or s.startswith("~~~"):
            in_f = not in_f
            continue
        if in_f:
            continue
        for m in re.finditer(r'<a\s+(?:id|name)="([^"]+)"', line, re.I):
            anchors.add(m.group(1))
        hm = re.match(r"^#{1,6}\s+(.+?)\s*$", line)
        if hm:
            base = slugify(re.sub(r"\s+#+\s*$", "", hm.group(1)))
            n = used.get(base, 0)
            used[base] = n + 1
            anchors.add(base if n == 0 else f"{base}-{n}")
    return anchors


def section_of(text: str, heading: str) -> str:
    lines = text.splitlines()
    out, in_sec, target_lvl = [], False, 0
    for line in lines:
        m = re.match(r"^(#{1,6})\s+(.+?)\s*$", line)
        if m:
            lvl, title = len(m.group(1)), m.group(2).strip()
            if not in_sec:
                if f"## {heading}" == line.strip() or (lvl == 2 and title == heading):
                    in_sec = True
                    target_lvl = lvl
                    continue
            else:
                if lvl <= target_lvl:
                    break
                out.append(line)
        elif in_sec:
            out.append(line)
    return "\n".join(out)


def main() -> int:
    expect_submit = "--expect-submit" in sys.argv
    errors: list[str] = []

    prog_p = ROOT / "docs/plan/project-progress.md"
    plan_p = ROOT / "docs/plan/project-dev-plan.md"
    prog_text = prog_p.read_text(encoding="utf-8")
    plan_text = plan_p.read_text(encoding="utf-8")

    # 0. 不应创建的文件与 PRD 冻结哈希
    for forbidden in ["docs/plan/tasks/M1/STEP-4.md", "docs/plan/tasks/M1/STEP-1-2.md", "docs/plan/tasks/M1/STEP-3.md"]:
        if (ROOT / forbidden).exists():
            errors.append(f"FORBIDDEN FILE EXISTS: {forbidden}")
    if hashlib.sha256((ROOT / "docs/prd/prd.md").read_bytes()).hexdigest() != PRD_SHA_EXPECT:
        errors.append("PRD HASH CHANGED (must stay frozen)")

    # 1. 从冻结 PRD 真实统计 71 个 Given/When/Then 场景
    prd_text = (ROOT / "docs/prd/prd.md").read_text(encoding="utf-8")
    p0_counts: dict[str, int] = {}
    for m in re.finditer(r"^#### (P0-\d+)\s+(.+?)$", prd_text, flags=re.M):
        code = m.group(1)
        start = m.end()
        nxt = prd_text.find("\n#### P0-", start)
        nxt2 = prd_text.find("\n### ", start)
        ends = [x for x in (nxt, nxt2) if x != -1]
        end = min(ends) if ends else len(prd_text)
        sec = prd_text[start:end]
        # 验收标准行（Given 出现）编号项：`N. ...Given...`（含多行缩进续行）
        items = re.findall(r"^\s*\d+\.\s+.*Given", sec, flags=re.M)
        p0_counts[code] = len(items)
    total_gwt = sum(p0_counts.values())
    print(f"PRD P0 Given/When counts: {p0_counts}, total={total_gwt}")
    if total_gwt != 71 or len(p0_counts) != 10:
        errors.append(f"PRD Given count mismatch expected 71 got {total_gwt} ({p0_counts})")

    # 2. 任务总表
    tsec = section_of(prog_text, "任务池")
    if not tsec:
        errors.append("任务池 section missing")
    ttable_lines = [l for l in tsec.splitlines() if l.strip().startswith("|")]
    # 第一张连续表是任务总表
    first_tbl: list[str] = []
    for l in tsec.splitlines():
        if l.strip().startswith("|"):
            first_tbl.append(l)
        elif first_tbl:
            break
    if len(first_tbl) < 3 or split_cells(first_tbl[0]) != ["任务ID", "名称", "阶段/切片", "状态", "优先级", "负责人", "调度详情"]:
        errors.append("任务总表 header invalid")
    master_rows: dict[str, list[str]] = {}
    for l in first_tbl[2:]:
        cells = split_cells(l)
        if len(cells) != 7:
            errors.append(f"任务总表 row col count {len(cells)}: {l[:60]}")
            continue
        tid = cells[0]
        if tid in master_rows:
            errors.append(f"任务总表 duplicate ID: {tid}")
        master_rows[tid] = cells
        if cells[3] != "待开发":
            errors.append(f"{tid} status != 待开发: {cells[3]}")
        if cells[4] not in ("P0", "P1", "P2", "待定"):
            errors.append(f"{tid} invalid priority: {cells[4]}")
        if cells[5] != "main":
            errors.append(f"{tid} owner != main: {cells[5]}")
        if not re.match(r"^M1/(5A|5B|5C|5D|6|7|8|9)$", cells[2]):
            errors.append(f"{tid} invalid stage/slice: {cells[2]}")
        if cells[6] != f"[详情](#{tid.lower()}-调度)":
            errors.append(f"{tid} 调度详情 link format wrong: {cells[6]}")

    expected_ids = [f"T-{i:03d}" for i in range(1, 44)]
    if sorted(master_rows.keys()) != expected_ids:
        errors.append(f"任务总表 IDs != T-001..T-043 ({len(master_rows)})")

    # 3. 调度块
    sched_pattern = list(re.finditer(r'<a id="(t-\d{3})-调度"></a>\n### (T-\d{3}) 调度\n', prog_text))
    sched_blocks: dict[str, str] = {}
    sched_body_start = prog_text.index("## 任务池")
    sched_body_end = prog_text.index("## 模块索引")
    for i, m in enumerate(sched_pattern):
        if m.start() < sched_body_start or m.end() > sched_body_end:
            continue
        end = sched_pattern[i + 1].start() if i + 1 < len(sched_pattern) and sched_pattern[i + 1].start() < sched_body_end else sched_body_end
        tid = m.group(2)
        if m.group(1) != tid.lower():
            errors.append(f"sched anchor mismatch {m.group(1)} vs {tid}")
        if tid in sched_blocks:
            errors.append(f"duplicate sched block: {tid}")
        sched_blocks[tid] = prog_text[m.end():end]

    if sorted(sched_blocks.keys()) != expected_ids:
        errors.append(f"调度块 IDs != 43 unique ({len(sched_blocks)})")

    req_fields = [
        "拓扑 / 来源", "影响位置", "依赖任务/契约", "顺序/并行条件",
        "阶段任务文档", "预期产出 / 实际产出 / 验证证据", "阻塞 / 下一步", "正式验收记录",
    ]
    for tid in expected_ids:
        blk = sched_blocks.get(tid, "")
        fields: dict[str, str] = {}
        for line in blk.splitlines():
            fm = re.match(r"^- \*\*(.+?)\*\*：(.*)$", line)
            if fm:
                fields[fm.group(1)] = fm.group(2).strip()
        for f in req_fields:
            if f not in fields or not fields[f]:
                errors.append(f"{tid} missing/empty sched field: {f}")
        src = fields.get("拓扑 / 来源", "")
        if not re.match(r"^分离式 / (PRD|ADR-\d{3}|用户确认|重构/技术债|Bug-\d{3}|CHG-\d{8}-\d{2})(（重构）)?$", src):
            errors.append(f"{tid} invalid 拓扑/来源: {src}")
        doc_field = fields.get("阶段任务文档", "")
        dm = re.search(r"\]\(tasks/M1/STEP-([^)#]+)\.md#(t-\d{3})\)", doc_field)
        if not dm:
            errors.append(f"{tid} 阶段任务文档 link malformed: {doc_field}")
        else:
            stg_name, frag = dm.group(1), dm.group(2)
            expected_stg = master_rows.get(tid, ["", "", "M1/?"])[2].split("/")[-1]
            if stg_name != expected_stg or frag != tid.lower():
                errors.append(f"{tid} 阶段任务文档 link target {stg_name}#{frag} mismatches {expected_stg}")
            target_md = ROOT / f"docs/plan/tasks/M1/STEP-{stg_name}.md"
            if not target_md.is_file():
                errors.append(f"{tid} linked STEP missing: {target_md}")
            elif frag not in build_anchors(target_md):
                errors.append(f"{tid} anchor #{frag} not in STEP-{stg_name}.md")
        for ref in re.findall(r"\bT-\d{3}\b", fields.get("依赖任务/契约", "")):
            if ref not in master_rows:
                errors.append(f"{tid} deps unknown task {ref}")
            elif int(ref.split("-")[1]) >= int(tid.split("-")[1]):
                errors.append(f"{tid} forward/self dep on {ref}")

    # 4. STEP 文件检查
    step_task_owner: dict[str, str] = {}
    p0_impl_covered: set[str] = set()
    forbidden_field_re = re.compile(r"^- \*\*(任务状态|状态|负责人|优先级|调度依赖|阻塞|下一步|验收结论|验收状态)\*\*：", flags=re.M)

    for stg in STAGES:
        sp = ROOT / f"docs/plan/tasks/M1/STEP-{stg}.md"
        if not sp.is_file():
            errors.append(f"Missing STEP file: {sp}")
            continue
        stext = sp.read_text(encoding="utf-8")
        for tag in (f"- **里程碑**：M1", f"- **阶段**：{stg}", "- **项目拓扑**：分离式"):
            if tag not in stext:
                errors.append(f"STEP-{stg} missing index tag {tag}")
        if "**完结标记**" in stext:
            errors.append(f"STEP-{stg} must omit 完结标记 while unfinished")

        # 索引表
        idx_lines = []
        for l in section_of(stext, "阶段任务清单").splitlines():
            if l.strip().startswith("|"):
                idx_lines.append(l)
            elif idx_lines:
                break
        if not idx_lines:
            errors.append(f"STEP-{stg} index table missing")
            continue
        hdr = split_cells(idx_lines[0])
        if hdr != ["任务 ID", "业务切片（如有）", "一句话范围", "影响位置", "详情"]:
            errors.append(f"STEP-{stg} index header wrong: {hdr}")
        idx_ids: list[str] = []
        for l in idx_lines[2:]:
            cells = split_cells(l)
            if len(cells) != 5:
                errors.append(f"STEP-{stg} index row cols {len(cells)}")
                continue
            tid = cells[0]
            idx_ids.append(tid)
            if cells[4] != f"[任务详情](#{tid.lower()})":
                errors.append(f"STEP-{stg} {tid} 详情 link wrong: {cells[4]}")

        # 正文任务块
        pat = list(re.finditer(r'<a id="(t-\d{3})"></a>\n## (.+)\n\n任务 ID：(T-\d{3})\n', stext))
        body_ids: list[str] = []
        for i, m in enumerate(pat):
            anchor, title, tid = m.group(1), m.group(2), m.group(3)
            body_ids.append(tid)
            if anchor != tid.lower():
                errors.append(f"STEP-{stg} body anchor {anchor} != {tid.lower()}")
            end = pat[i + 1].start() if i + 1 < len(pat) else stext.index("## 阶段完成结果")
            blk = stext[m.end():end]
            if title != (master_rows.get(tid) or ["", ""])[1]:
                errors.append(f"{tid} title mismatch between progress master and STEP heading")
            for sub in [
                "### 目标与边界", "#### 目标", "#### 范围内", "#### 范围外",
                "### 技术方案", "#### 影响位置", "#### 实现说明", "#### 权威文档引用",
                "### 实施步骤", "### 技术输入与交付", "### 验证与验收",
                "### 待验证线索", "### 风险与恢复",
            ]:
                if sub not in blk:
                    errors.append(f"{tid} missing sub-section {sub}")
            if forbidden_field_re.search(blk):
                errors.append(f"{tid} contains forbidden maintenance field in STEP")

            # 验证表固定 7 列
            vsec = blk.split("### 验证与验收", 1)[1].split("### 待验证线索", 1)[0]
            vtbl = [l for l in vsec.splitlines() if l.strip().startswith("|")]
            if not vtbl:
                errors.append(f"{tid} validation table missing")
            else:
                if len(split_cells(vtbl[0])) != 7:
                    errors.append(f"{tid} validation header cols != 7")
                data_rows = vtbl[2:]
                if len(data_rows) < 2:
                    errors.append(f"{tid} validation rows < 2")
                for dl in data_rows:
                    cs = split_cells(dl)
                    if len(cs) != 7:
                        errors.append(f"{tid} validation row col count {len(cs)}")
                    elif cs[5] != "未验证（步骤 4 计划阶段，尚未执行）":
                        errors.append(f"{tid} planned row must say 未验证, got {cs[5]}")

            if tid in step_task_owner:
                errors.append(f"task {tid} appears in multiple STEPs")
            step_task_owner[tid] = stg
            master_stg = master_rows.get(tid, ["", "", "M1/"])[2].split("/")[-1]
            if master_stg != stg:
                errors.append(f"{tid} stage mismatch: master M1/{master_stg} vs STEP-{stg}")
            if stg in ("5C", "5D"):
                for pm in re.findall(r"P0-(?:10|[1-9])\b", blk):
                    p0_impl_covered.add(pm)

        if idx_ids != body_ids:
            errors.append(f"STEP-{stg} index IDs != body IDs: {idx_ids} vs {body_ids}")
        if len(body_ids) != EXPECTED_STAGE_TASKS[stg]:
            errors.append(f"STEP-{stg} expected {EXPECTED_STAGE_TASKS[stg]} tasks got {len(body_ids)}")
        if "## 阶段完成结果" not in stext or "未执行" not in stext.split("## 阶段完成结果", 1)[1]:
            errors.append(f"STEP-{stg} 阶段完成结果 not marked unexecuted")

    if sorted(step_task_owner.keys()) != expected_ids:
        errors.append(f"STEP union IDs != 43 master IDs ({len(step_task_owner)})")
    missing_impl_p0 = [f"P0-{i}" for i in range(1, 11) if f"P0-{i}" not in p0_impl_covered]
    if missing_impl_p0:
        errors.append(f"P0 items missing explicit implementation-stage (5C/5D) citation: {missing_impl_p0}")

    # 5. project-dev-plan 检查
    if "## 里程碑" not in plan_text or "## 大致功能点" not in plan_text:
        errors.append("project-dev-plan missing required sections")
    m1_lines = [l for l in plan_text.splitlines() if "**M1**" in l and l.startswith("- [")]
    if len(m1_lines) != 1 or not m1_lines[0].startswith("- [ ] **M1**"):
        errors.append("M1 milestone must be unchecked `[ ]` (unfinished)")
    if "- [x]" in plan_text.lower():
        errors.append("project-dev-plan contains checked item before milestone completion")
    # 里程碑行不得复制任务状态/验收结论
    if m1_lines and ("待开发" in m1_lines[0] or "负责人" in m1_lines[0] or "优先级" in m1_lines[0]):
        errors.append("project-dev-plan milestone line duplicates task status/owner fields")

    # 6. 阶段 4 行与 M1-4-r1 一致性
    stage4_lines = [l for l in prog_text.splitlines() if l.startswith("| 4 | 任务拆解 |")]
    if len(stage4_lines) != 1:
        errors.append(f"stage 4 row count != 1 ({stage4_lines})")
    else:
        s4cells = split_cells(stage4_lines[0])
        if expect_submit:
            if s4cells[2] != "待验收" or s4cells[3] != "待结论" or "#m1-4-r1" not in s4cells[4]:
                errors.append(f"stage 4 row not in expected submit state: {s4cells}")
        else:
            if s4cells[2] != "进行中" or s4cells[3] != "未提交":
                errors.append(f"stage 4 row expected 进行中+未提交 in precheck, got {s4cells}")

    has_m14_anchor = '<a id="m1-4-r1"></a>' in prog_text
    if expect_submit:
        if not has_m14_anchor:
            errors.append("missing #m1-4-r1 anchor in submit mode")
        else:
            rec = prog_text.split('<a id="m1-4-r1"></a>', 1)[1]
            rec = rec.split("\n---\n", 1)[0]
            if "- **结论 / 用户反馈 / 通过时间**：待结论 / 无 / 无" not in rec:
                errors.append("M1-4-r1 conclusion line not 待结论 / 无 / 无")
            # 校验记录里列出的全部材料哈希与当前磁盘一致
            pairs = re.findall(r"- \[([^\]]+)\]\([^\)]+\)：.*?SHA256：`([0-9a-f]{64})`", rec)
            if len(pairs) < 20:
                errors.append(f"too few material hash entries parsed in M1-4-r1 ({len(pairs)})")
            for rel, expected_h in pairs:
                fp = (ROOT / rel).resolve()
                if not fp.is_file() or hashlib.sha256(fp.read_bytes()).hexdigest() != expected_h:
                    errors.append(f"material hash mismatch in M1-4-r1 for {rel}")
    elif has_m14_anchor:
        errors.append("M1-4-r1 record must not exist before --submit")

    # 7. 步骤 4 边界硬约束：不得在工作区写业务源码或初始化包清单/锁文件
    web_dir = ROOT / "web"
    server_dir = ROOT / "server"
    web_items = [p.name for p in web_dir.iterdir()] if web_dir.is_dir() else []
    srv_items = [p.name for p in server_dir.iterdir()] if server_dir.is_dir() else []
    if web_items:
        errors.append(f"web/ must stay empty during step 4, found: {web_items}")
    if srv_items:
        errors.append(f"server/ must stay empty during step 4, found: {srv_items}")

    for e in errors:
        print("ERROR:", e)
    print(f"TASK CONSISTENCY CHECK expect_submit={expect_submit} tasks={len(master_rows)} prd_scenarios={total_gwt} errors={len(errors)}")
    return 1 if errors else 0


if __name__ == "__main__":
    raise SystemExit(main())
