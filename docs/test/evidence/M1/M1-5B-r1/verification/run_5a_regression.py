# -*- coding: utf-8 -*-
"""在 5B 原型最新代码上复跑 5A 已验收 76 项主流程回归（原文件复制，不改 M1-5A-r3 目录）。"""
import json
from datetime import datetime
from pathlib import Path

from cdp_runner_5b import ChromeSession

HERE = Path(__file__).resolve().parent
ROOT_EVIDENCE = HERE.parent
PROTO = (Path(__file__).resolve().parents[5] / "prototype" / "index.html").resolve()


def main():
    js = (HERE / "regression_5a_flows.js").read_text(encoding="utf-8")
    with ChromeSession(1440, 900) as s:
        s.navigate(PROTO.as_uri(), wait_s=1.0)
        res = s.eval(js, timeout=120)
        s.drain_events(0.2)
        summary = {
            "executedAt": datetime.now().strftime("%Y-%m-%d %H:%M:%S"),
            "chromeMode": "Chrome headless=new + --incognito + --disable-extensions + 独立临时 user-data-dir，CDP 127.0.0.1 随机端口",
            "prototypeFile": PROTO.as_uri(),
            "result": res,
            "consoleErrors": s.console_errors,
            "consoleWarnings": s.console_warnings,
            "pageExceptions": s.page_exceptions,
            "zeroConsoleErrorsAndExceptions": len(s.console_errors) == 0 and len(s.page_exceptions) == 0,
        }
        summary["allPass"] = bool(res and res.get("summary", {}).get("allPass")) and summary["zeroConsoleErrorsAndExceptions"]
    out = ROOT_EVIDENCE / "5a-regression-results.json"
    out.write_text(json.dumps(summary, ensure_ascii=False, indent=2), encoding="utf-8")
    inner = (res or {}).get("summary", {})
    print(json.dumps({
        "allPass": summary["allPass"],
        "total": inner.get("totalBooleanAssertions"),
        "passed": inner.get("passedBooleanAssertions"),
        "failedPaths": inner.get("failedPaths"),
        "consoleErrors": len(s.console_errors),
        "consoleWarnings": len(s.console_warnings),
        "pageExceptions": len(s.page_exceptions),
    }, ensure_ascii=False, indent=2))
    raise SystemExit(0 if summary["allPass"] else 1)


if __name__ == "__main__":
    main()
