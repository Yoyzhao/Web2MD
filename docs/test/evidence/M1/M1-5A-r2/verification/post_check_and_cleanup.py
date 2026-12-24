# -*- coding: utf-8 -*-
from pathlib import Path
import json
import shutil
import subprocess
import sys

VER2 = Path(r"E:\Desktop\Workspace2\Web2MD\docs\test\evidence\M1\M1-5A-r2\verification")
ROOT = Path(r"E:\Desktop\Workspace2\Web2MD")

# 1. 保存 MCP 有头隔离浏览器真实键盘 press_key 交叉验证结果
kb = {
    "tool": "Chrome DevTools MCP press_key (真实浏览器键盘事件) + isolatedContext=w2m-5a-r2-verify",
    "pickerEscape": {
        "pointExitedAfterRealEsc": True,
        "onlyInScopeRestored": True,
        "pickerBarHidden": True,
    },
    "drawerEscape": {
        "drawerOpenAfterClick": True,
        "drawerClosedAfterEsc": True,
        "focusReturnedToOpenButton": True,
    },
    "consoleErrorWarnAssertMessages": 0,
    "cdpHeadlessFullFlowSuite": {
        "file": "../interaction-test-results.json",
        "totalBooleanAssertions": 76,
        "passedBooleanAssertions": 76,
        "allPass": True,
    },
}
(ROOT / "docs/test/evidence/M1/M1-5A-r2/keyboard-cross-check.json").write_text(json.dumps(kb, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")

# 2. 清理临时审阅目录
for name in ("w2m-r2-review-a", "w2m-r2-review-b", "w2m-r2-review-c"):
    d = Path(r"C:\Users\Yoy\AppData\Local\Temp") / name
    if d.exists() and str(d).startswith(r"C:\Users\Yoy\AppData\Local\Temp\w2m-r2-review-"):
        shutil.rmtree(d, ignore_errors=True)

# 3. 多视口横向溢出检查（通过 CDP 执行 window 宽度断言）
s = str(VER2 / "screenshot_cdp.py")
overflow_expr = "({vw: window.innerWidth, sw: document.documentElement.scrollWidth, noOverflow: document.documentElement.scrollWidth <= window.innerWidth, toolbarRowsTop: Math.round(document.querySelector('.toolbar-strip').getBoundingClientRect().height)})"
overflow_results = []
for vp in ["1920x1080", "1440x900", "1280x800", "900x800"]:
    out_p = subprocess.run([sys.executable, "-B", s, "file:///e:/Desktop/Workspace2/Web2MD/docs/prototype/index.html", str(VER2 / "ov-tmp"), vp, "0.8", "-", overflow_expr], capture_output=True, text=True)
    for line in out_p.stdout.splitlines():
        if line.startswith("EVAL["):
            obj = json.loads(line.split(": ", 1)[1])
            obj["viewportParam"] = vp
            overflow_results.append(obj)

(ROOT / "docs/test/evidence/M1/M1-5A-r2/viewport-overflow-check.json").write_text(json.dumps(overflow_results, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
print("Overflow results:", json.dumps(overflow_results, ensure_ascii=False))

# 清理临时 ov-tmp 文件
for f in VER2.glob("ov-tmp-*.png"):
    f.unlink(missing_ok=True)

# 复制 cancelled 和 offline 截图到临时路径供查看
tmp_view = Path(r"C:\Users\Yoy\AppData\Local\Temp\w2m-r2-final-peek")
tmp_view.mkdir(parents=True, exist_ok=True)
shutil.copyfile(ROOT / "docs/test/evidence/M1/M1-5A-r2/screenshots/r2-cancelled-1440x900.png", tmp_view / "cancelled.png")
shutil.copyfile(ROOT / "docs/test/evidence/M1/M1-5A-r2/screenshots/r2-offline-1440x900.png", tmp_view / "offline.png")
print("Copied peek images to", tmp_view)
