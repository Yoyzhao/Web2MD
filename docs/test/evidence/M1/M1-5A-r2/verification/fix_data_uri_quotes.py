import re
from pathlib import Path

p = Path(r"E:\Desktop\Workspace2\Web2MD\docs\prototype\app.js")
s = p.read_text(encoding="utf-8")

def fix_line(m):
    inner = m.group(2).replace("%27", "'").replace("'", "%27")
    return m.group(1) + inner + m.group(3)

s2, n = re.subn(r'(<img class="sim-img" src=")(.*?)(" alt=)', fix_line, s)
assert n == 2, f"expected 2 img tags, got {n}"
p.write_text(s2, encoding="utf-8")
print("Fixed 2 sim-img src attributes cleanly")
