import ast
import re
from pathlib import Path

d = Path(__file__).resolve().parent
for p in sorted(d.glob("tasks_data_*.py")):
    text = p.read_text(encoding="utf-8")
    try:
        ast.parse(text)
        print(p.name, "AST OK")
    except SyntaxError as e:
        print(p.name, "SyntaxError line", e.lineno, ":", e.msg)
        lines = text.splitlines()
        for k in range(max(0, e.lineno - 2), min(len(lines), e.lineno + 2)):
            print("  ", k + 1, lines[k])
    for i, line in enumerate(text.splitlines(), 1):
        for m in re.finditer(r'`"', line):
            print("   bq:", p.name, i, line[max(0, m.start() - 15):m.start() + 40])
