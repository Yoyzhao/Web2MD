from pathlib import Path
import subprocess

p = Path(r"E:\Desktop\Workspace2\Web2MD\docs\prototype\app.js")
lines = p.read_text(encoding="utf-8").splitlines(True)

svg1_uri = "data:image/svg+xml;charset=utf-8,%3Csvg%20xmlns=%27http://www.w3.org/2000/svg%27%20width=%27560%27%20height=%2780%27%20viewBox=%270%200%20560%2080%27%3E%3Crect%20width=%27560%27%20height=%2780%27%20rx=%276%27%20fill=%27%23EEF2FF%27/%3E%3Cpath%20d=%27M30%2062L65%2030l24%2022l28-26l38%2036z%27%20fill=%27%23818CF8%27/%3E%3Ccircle%20cx=%2752%27%20cy=%2722%27%20r=%277%27%20fill=%27%234F46E5%27/%3E%3Ctext%20x=%27185%27%20y=%2746%27%20font-family=%27sans-serif%27%20font-size=%2714%27%20fill=%27%234338CA%27%3E%3C/text%3E%3C/svg%3E"
svg2_uri = "data:image/svg+xml;charset=utf-8,%3Csvg%20xmlns=%27http://www.w3.org/2000/svg%27%20width=%27560%27%20height=%2770%27%20viewBox=%270%200%20560%2070%27%3E%3Crect%20width=%27560%27%20height=%2770%27%20rx=%276%27%20fill=%27%23F0FDF4%27/%3E%3Crect%20x=%2730%27%20y=%2722%27%20width=%2760%27%20height=%2726%27%20rx=%274%27%20fill=%27%2334D399%27/%3E%3Crect%20x=%27142%27%20y=%2722%27%20width=%2760%27%20height=%2726%27%20rx=%274%27%20fill=%27%2334D399%27/%3E%3Crect%20x=%27254%27%20y=%2722%27%20width=%2760%27%20height=%2726%27%20rx=%274%27%20fill=%27%2334D399%27/%3E%3C/svg%3E"

new1 = "    '<img class=\"sim-img\" src=\"" + svg1_uri + "\" alt=\"架构示意图\">',\n"
new2 = "    '<img class=\"sim-img\" src=\"" + svg2_uri + "\" alt=\"流程示意\">',\n"

hit1 = hit2 = 0
out = []
for l in lines:
    if '<img class="sim-img"' in l and '架构示意图' in l:
        out.append(new1); hit1 += 1
    elif '<img class="sim-img"' in l and '流程示意' in l:
        out.append(new2); hit2 += 1
    else:
        out.append(l)
assert hit1 == 1 and hit2 == 1, (hit1, hit2)
p.write_text("".join(out), encoding="utf-8")
print("Rewrote 2 sim-img lines cleanly")

# node --check
r = subprocess.run(["node", "--check", str(p)], capture_output=True, text=True)
assert r.returncode == 0, r.stderr
print("node --check PASS")

# 在 r2 screenshot_tool.py 副本上加 virtual-time-budget（幂等）
tp = Path(r"E:\Desktop\Workspace2\Web2MD\docs\test\evidence\M1\M1-5A-r2\verification\screenshot_tool.py")
ts = tp.read_text(encoding="utf-8")
if "--virtual-time-budget" not in ts:
    k = '"--run-all-compositor-stages-before-draw",'
    assert k in ts
    ts = ts.replace(k, k + "\n                \"--virtual-time-budget=1800\",", 1)
    tp.write_text(ts, encoding="utf-8")
print("screenshot_tool r2 virtual-time-budget ready")
