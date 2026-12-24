import ast
from pathlib import Path

HERE = Path(__file__).resolve().parent
for p in sorted(HERE.glob("*.py")):
    try:
        ast.parse(p.read_text(encoding="utf-8"))
    except SyntaxError as e:
        print(f"SYNTAX ERROR {p.name}:{e.lineno} {e.msg}")
        raise SystemExit(1)
print("ALL PY AST OK")
