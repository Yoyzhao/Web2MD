# -*- coding: utf-8 -*-
"""统一 api-contract.md 行尾为原文件 CRLF，并仅清理第 6 节表格内的 \\| 写法（不动第 1～5 节文本字符）。"""
from pathlib import Path

p = Path(r"E:\Desktop\Workspace2\Web2MD\docs\tech\api-contract.md")
raw = p.read_bytes()
nl = "\r\n" if b"\r\n" in raw[:20000] else "\n"
lines = raw.decode("utf-8").splitlines()
idx6 = next(i for i, l in enumerate(lines) if l.startswith("## 6. 5B "))
repls = [
    ("`str \\| None = None`", "`str` 可空，默认 `None`"),
    ("`str \\| None`", "`str`（可空 `None`）"),
    ("**`string \\| null`**", "**`string`（可空 `null`）**"),
    ("`requestId: string \\| null`", "`requestId`（`string` 或 `null`）"),
    ("`manualBackup: string \\| null`", "`manualBackup`（`string` 或 `null`）"),
]
changed = 0
for i in range(idx6, len(lines)):
    orig = lines[i]
    for a, b in repls:
        lines[i] = lines[i].replace(a, b)
    if lines[i] != orig:
        changed += 1

assert "\\|" not in "\n".join(lines[idx6:]), "仍有未清理的 \\|"
p.write_bytes((nl.join(lines) + nl).encode("utf-8"))
print("changedLinesInSec6=", changed, "nlIsCRLF=", nl == "\r\n", "totalLines=", len(lines))
