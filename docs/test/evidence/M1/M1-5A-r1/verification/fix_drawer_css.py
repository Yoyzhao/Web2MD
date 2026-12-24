from pathlib import Path

p = Path(r"E:\Desktop\Workspace2\Web2MD\docs\prototype\styles.css")
s = p.read_text(encoding="utf-8")
old = (
    "  transform: translateX(102%); transition: transform 0.16s ease-out;\n"
    "  display: flex; flex-direction: column;\n"
    "  visibility: hidden;\n"
    "}\n"
    ".drawer-panel.is-open { transform: translateX(0); visibility: visible; }\n"
    ".drawer-panel.instant { transition: none !important; }"
)
new = "  display: none; flex-direction: column;\n}\n.drawer-panel.is-open { display: flex; }"
assert s.count(old) == 1, f"count={s.count(old)}"
p.write_text(s.replace(old, new, 1), encoding="utf-8")
print("drawer CSS switched to display none/flex")
