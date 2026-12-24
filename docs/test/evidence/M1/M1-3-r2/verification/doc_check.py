"""Web2MD 文档终检脚本（M1-3-r2 持久版）：链接/锚点/表格/数据字典/占位/修复完整性只读校验。"""
from __future__ import annotations

import hashlib
import re
import sys
import urllib.parse
from pathlib import Path

ROOT = Path(r"E:\Desktop\Workspace2\Web2MD").resolve()
PRD_SHA_EXPECT = "5d0668b3a0d640a84784837504ef084030889c73afe8d6b05cdfb20b0e0fc480"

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

def strip_inline_code(line: str) -> str:
    return re.sub(r"`+[^`]*`+", lambda m: " " * len(m.group(0)), line)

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
    lines = without_fenced(path.read_text(encoding="utf-8-sig"))
    anchors: set[str] = set()
    used_slugs: dict[str, int] = {}
    for line in lines:
        for m in re.finditer(r'<a\s+(?:id|name)="([^"]+)"', line, re.I):
            anchors.add(m.group(1))
        hm = re.match(r"^#{1,6}\s+(.+?)\s*$", line)
        if hm:
            text = re.sub(r"\s+#+\s*$", "", hm.group(1))
            base = slugify(text)
            n = used_slugs.get(base, 0)
            used_slugs[base] = n + 1
            slug = base if n == 0 else f"{base}-{n}"
            anchors.add(slug)
            raw_slug = re.sub(r"[^\w一-鿿\- ]", "", re.sub(r"[`*_]", "", text).lower()).replace(" ", "-")
            anchors.add(raw_slug)
    return anchors

def split_cells(line: str) -> list[str]:
    return [c.strip() for c in re.split(r"(?<!\\)\|", line.strip().strip("|"))]

def check_files(rel_files: list[str]) -> int:
    errors: list[str] = []
    anchor_cache: dict[Path, set[str]] = {}

    def anchors_of(p: Path) -> set[str]:
        rp = p.resolve()
        if rp not in anchor_cache:
            anchor_cache[rp] = build_anchors(rp)
        return anchor_cache[rp]

    for rel in rel_files:
        p = (ROOT / rel).resolve()
        if not p.is_file():
            errors.append(f"FILE_MISSING: {rel}")
            continue
        lines = without_fenced(p.read_text(encoding="utf-8-sig"))
        for idx, line in enumerate(lines, 1):
            clean_line = re.sub(r"`[^`]*`", "", line)
            for m in re.finditer(r"(?<!!)\[[^\]]*\]\(([^)]+)\)", clean_line):
                target = m.group(1).strip()
                if target.startswith("<") and target.endswith(">"):
                    target = target[1:-1]
                if target.startswith(("http://", "https://", "mailto:")):
                    continue
                frag, path_part = "", target
                if "#" in target:
                    path_part, frag = target.split("#", 1)
                path_part, frag = urllib.parse.unquote(path_part), urllib.parse.unquote(frag)
                candidate = (p.parent / path_part).resolve() if path_part else p
                if not candidate.is_relative_to(ROOT):
                    errors.append(f"{rel}:{idx} LINK_OUTSIDE_ROOT: {target}")
                    continue
                if (ROOT / "docs/secrets") in candidate.parents or candidate == ROOT / "docs/secrets":
                    errors.append(f"{rel}:{idx} LINK_TO_SECRETS: {target}")
                    continue
                if path_part and not candidate.is_file():
                    errors.append(f"{rel}:{idx} BROKEN_LINK_FILE: {target}")
                    continue
                if frag and candidate.suffix.lower() == ".md" and frag not in anchors_of(candidate):
                    errors.append(f"{rel}:{idx} BROKEN_ANCHOR: {target} not in {candidate.name}")

        i = 0
        while i < len(lines):
            if lines[i].strip().startswith("|"):
                group = []
                while i < len(lines) and lines[i].strip().startswith("|"):
                    group.append((i + 1, lines[i]))
                    i += 1
                hdr_cols = len(split_cells(group[0][1]))
                for ln_no, ln in group:
                    if len(split_cells(ln)) != hdr_cols:
                        errors.append(f"{rel}:{ln_no} TABLE_COL_COUNT expected={hdr_cols} got={len(split_cells(ln))}")
            else:
                i += 1

        for idx, line in enumerate(lines, 1):
            for ph in re.findall(r"<[一-龥][^<>]{0,60}>", strip_inline_code(line)):
                errors.append(f"{rel}:{idx} CHINESE_PLACEHOLDER: {ph}")

    prd = ROOT / "docs/prd/prd.md"
    if hashlib.sha256(prd.read_bytes()).hexdigest() != PRD_SHA_EXPECT:
        errors.append("PRD_HASH_CHANGED")

    api = ROOT / "docs/tech/api-contract.md"
    if api.is_file():
        lines = without_fenced(api.read_text(encoding="utf-8-sig"))
        dd_idx = next((i for i, l in enumerate(lines) if l.strip() == "## 数据字典"), None)
        if dd_idx is None:
            errors.append("DATA_DICT_SECTION_MISSING")
        else:
            expected_head = ["实体/接口", "字段", "字段含义", "类型", "必填/默认值", "枚举与状态机", "适用版本与生效依据", "关联 CHG"]
            tbl = []
            for l in lines[dd_idx + 1:]:
                if l.strip().startswith("|"):
                    tbl.append(l)
                elif tbl:
                    break
            if not tbl or split_cells(tbl[0]) != expected_head:
                errors.append("DATA_DICT_HEADER_MISMATCH")
            else:
                seen = set()
                for row in tbl[2:]:
                    cells = split_cells(row)
                    if len(cells) != 8:
                        errors.append(f"DD_ROW_COLS={len(cells)}")
                        continue
                    for pos in (0, 1, 2, 3, 4, 6):
                        if not cells[pos] or cells[pos] in ("-", "—", "待确认", "待补"):
                            errors.append(f"DD_EMPTY col{pos} {cells[0]}.{cells[1]}")
                    k = (cells[0], cells[1])
                    if k in seen:
                        errors.append(f"DD_DUP {k}")
                    seen.add(k)
                print(f"DATA_DICT rows={len(tbl)-2}, unique={len(seen)}")

    for e in errors:
        print("ERROR:", e)
    print(f"CHECKED {len(rel_files)} files, errors={len(errors)}")
    return 1 if errors else 0

if __name__ == "__main__":
    files = sys.argv[1:]
    raise SystemExit(check_files(files))
