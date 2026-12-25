# -*- coding: utf-8 -*-
"""T-004 多视口零溢出、1440 高度预算红线、12 状态截图与沙箱矩阵实测。"""
import json
from datetime import datetime
from pathlib import Path

from cdp_runner_5b import ChromeSession

HERE = Path(__file__).resolve().parent
OUT_DIR = HERE.parent
SHOT_DIR = OUT_DIR / "screenshots"
PROTO = (Path(__file__).resolve().parents[5] / "prototype" / "index.html").resolve()

VIEWPORTS = [(1920, 1080), (1440, 900), (1280, 800), (900, 800)]
STATE_FILES = {
    "empty": "5b-state-01-empty",
    "loading": "5b-state-02-loading",
    "success-warning": "5b-state-03-success-warning",
    "error": "5b-state-04-error",
    "dirty-conflict": "5b-state-05-dirty-conflict",
    "resource-expired": "5b-state-06-resource-expired",
    "backend-offline": "5b-state-07-backend-offline",
    "image-downloading": "5b-state-08-image-downloading",
    "image-partial-fail": "5b-state-09-image-partial-fail",
    "smart-fallback": "5b-state-10-smart-fallback",
    "point-selecting": "5b-state-11-point-selecting",
    "login-wall-truncated": "5b-state-12-login-wall-truncated",
}

MEASURE_JS = r"""(() => {
  const $ = s => document.querySelector(s);
  const S = window.ProtoApp.state;
  const tb = $('#config-toolbar').getBoundingClientRect();
  const ifr = $('#left-preview-iframe').getBoundingClientRect();
  const drawerOpen = $('#advanced-drawer').classList.contains('is-open');
  return {
    innerWidth: window.innerWidth, innerHeight: window.innerHeight,
    docScrollWidth: document.documentElement.scrollWidth,
    bodyScrollWidth: document.body.scrollWidth,
    noHorizontalOverflow: document.documentElement.scrollWidth <= window.innerWidth && document.body.scrollWidth <= window.innerWidth,
    toolbarHeight: Math.round(tb.height),
    leftIframeHeight: Math.round(ifr.height),
    contentLoaded: S.contentLoaded,
    imageMode: S.imageMode,
    pillInlineBesideNoShadow: (() => { const p = $('#dl-status-pill'); if (p.hidden) return true; const cell = p.closest('.tb-cell'); const cs = getComputedStyle(p); return !!cell && !!cell.querySelector('[data-image-mode="local"]') && cs.position !== 'fixed' && cs.boxShadow === 'none'; })(),
    leftIframeOkWhenLoaded: !S.contentLoaded || ifr.height >= 60,
    drawerWidth: drawerOpen ? Math.round($('#drawer-form').getBoundingClientRect().width) : null,
    sandboxLeft: $('#left-preview-iframe').getAttribute('sandbox'),
    sandboxRight: $('#right-preview-iframe').getAttribute('sandbox'),
    sandboxValid: $('#left-preview-iframe').getAttribute('sandbox') === '' || $('#left-preview-iframe').getAttribute('sandbox') === 'allow-same-origin',
    rightSandboxStrict: $('#right-preview-iframe').getAttribute('sandbox') === '',
    noForbiddenLiteral: !document.documentElement.innerHTML.includes('allow-' + 'scripts'),
    fabRect: (() => { const r = $('#btn-state-lab').getBoundingClientRect(); return { left: Math.round(r.left), top: Math.round(r.top), width: Math.round(r.width), height: Math.round(r.height) }; })(),
  };
})()"""


def main():
    SHOT_DIR.mkdir(parents=True, exist_ok=True)
    results = {"executedAt": datetime.now().strftime("%Y-%m-%d %H:%M:%S"), "viewports": [], "states1440": [], "extras": {}, "screenshots": [], "pngNote": "PNG 位于本地持久磁盘 docs/test/evidence/M1/M1-5B-r2/screenshots/（.gitignore 忽略不入库，正文仅以代码路径引用）"}

    with ChromeSession(1440, 900) as s:
        for w, h in VIEWPORTS:
            s.set_viewport(w, h)
            # 空态
            s.navigate(PROTO.as_uri(), wait_s=0.7)
            m_empty = s.eval(MEASURE_JS)
            shot_e = s.screenshot(SHOT_DIR / f"5b-01-empty-{w}x{h}.png")
            results["screenshots"].append(shot_e)
            results["viewports"].append({"mode": "empty", "viewport": f"{w}x{h}", **m_empty})

            # 干净对比态（带 2 条常驻警告测试叠加高度预算）
            s.eval("window.ProtoApp.applyStateDemo('');")
            if (w, h) in [(1440, 900), (1920, 1080)]:
                s.eval("window.ProtoApp.pushFetchWarning('NON_UTF8_CONVERTED', '编码已转换为 UTF-8。'); window.ProtoApp.pushFetchWarning('CHARSET_FORCED', '按指定编码解码。'); window.ProtoApp.pushFetchWarning('REDIRECTED', '发生一次重定向。');")
            m_demo = s.eval(MEASURE_JS)
            import time as _t
            _t.sleep(0.25)
            shot_d = s.screenshot(SHOT_DIR / f"5b-clean-compare-{w}x{h}.png")
            results["screenshots"].append(shot_d)
            results["viewports"].append({"mode": "compare", "viewport": f"{w}x{h}", **m_demo})

        # 抽屉宽度检查（1440）
        s.set_viewport(1440, 900)
        s.navigate(PROTO.as_uri(), wait_s=0.6)
        s.eval("window.ProtoApp.loadSample('denoise-demo', true); window.ProtoApp.openDrawer();")
        import time
        time.sleep(0.4)
        m_drawer = s.eval(MEASURE_JS)
        results["extras"]["drawer1440"] = {**m_drawer, "pass": m_drawer["drawerWidth"] is not None and m_drawer["drawerWidth"] <= 560 and m_drawer["noHorizontalOverflow"]}

        # 状态切换器展开截图（切换回干净对比后打开面板）
        s.eval("window.ProtoApp.closeDrawer(); window.ProtoApp.applyStateDemo('dirty-conflict');")
        time.sleep(0.3)
        # 取消 dirty 弹窗以免遮挡切换器面板，再展开面板看 12 项列表
        s.eval("window.ProtoApp.cancelDirtyModal(); document.querySelector('#btn-state-lab').click();")
        time.sleep(0.2)
        results["screenshots"].append(s.screenshot(SHOT_DIR / "5b-state-lab-open-1440x900.png"))

        # 12 状态逐一截图与预算核验（切换器面板保持收起以免遮挡内容截图，除专项面板图外）
        s.eval("document.querySelector('#state-lab-panel').hidden = true;")
        for key in STATE_FILES:
            s.navigate("about:blank", wait_s=0.12)
            s.navigate(PROTO.as_uri() + "#state=" + key, wait_s=0.85 if key in ("loading", "point-selecting", "dirty-conflict") else 0.6)
            m = s.eval(MEASURE_JS)
            act = s.eval("window.ProtoApp.session.activeStateDemo")
            p = SHOT_DIR / (STATE_FILES[key] + "-1440x900.png")
            s.screenshot(p)
            results["screenshots"].append(str(p))
            # PRD 标准：在线态保持 5A 基线 84px 单行；本地下载控件旁内联胶囊态允许自然两行（<=160px）但须零横向溢出且 iframe>=60px
            toolbar_ok = (m["toolbarHeight"] <= 160 and m["noHorizontalOverflow"]) if m["imageMode"] == "local" else (m["toolbarHeight"] == 84)
            pass_item = bool(
                act == key and m["noHorizontalOverflow"] and m["leftIframeOkWhenLoaded"] and m["sandboxValid"] and
                m["rightSandboxStrict"] and m["noForbiddenLiteral"] and toolbar_ok and m["pillInlineBesideNoShadow"]
            )
            results["states1440"].append({"key": key, "activeStateKey": act, "toolbarRuleOkOnline84LocalWrap": toolbar_ok, "pass": pass_item, **m})

        # 非法选择器定位抽屉截图
        s.navigate(PROTO.as_uri(), wait_s=0.5)
        s.eval("window.ProtoApp.loadSample('denoise-demo', true); window.ProtoApp.pushQualityWarning('INVALID_SELECTOR'); "
               "document.querySelector('#notice-stack button[data-action=\"clear-invalid-selectors\"]').click();")
        time.sleep(0.35)
        results["screenshots"].append(s.screenshot(SHOT_DIR / "5b-invalid-selector-drawer-1440x900.png"))
        s.drain_events(0.2)

    all_vp_ok = all(v["noHorizontalOverflow"] and v["leftIframeOkWhenLoaded"] and v["rightSandboxStrict"] and v["sandboxValid"] and v["noForbiddenLiteral"] for v in results["viewports"])
    # 1440 空态与干净对比工具条须保持 84px 单行基线（不劣化换行）
    vp_1440_tb = [v["toolbarHeight"] for v in results["viewports"] if v["viewport"] == "1440x900"]
    results["summary"] = {
        "viewportsChecked": len(results["viewports"]),
        "allViewportsNoOverflowAndIframeOk": all_vp_ok,
        "toolbarHeights1440BaselineCompare": vp_1440_tb,
        "toolbar1440StaysSingleLine84px": all(h == 84 for h in vp_1440_tb),
        "drawerPass": results["extras"]["drawer1440"]["pass"],
        "states1440PassCount": sum(1 for x in results["states1440"] if x["pass"]),
        "statesTotal": len(results["states1440"]),
        "consoleErrorsCount": len(s.console_errors),
        "pageExceptionsCount": len(s.page_exceptions),
    }
    results["summary"]["allPass"] = bool(
        all_vp_ok and results["summary"]["toolbar1440StaysSingleLine84px"] and results["extras"]["drawer1440"]["pass"] and
        results["summary"]["states1440PassCount"] == 12 and not s.console_errors and not s.page_exceptions
    )
    results["consoleErrors"] = s.console_errors
    results["pageExceptions"] = s.page_exceptions

    out = OUT_DIR / "viewport-overflow-check.json"
    out.write_text(json.dumps(results, ensure_ascii=False, indent=2), encoding="utf-8")
    print(json.dumps(results["summary"], ensure_ascii=False, indent=2))
    failed_states = [x["key"] for x in results["states1440"] if not x["pass"]]
    if failed_states:
        print("FAILED_STATES:", failed_states)
        for x in results["states1440"]:
            if not x["pass"]:
                print(x["key"], "tb=", x["toolbarHeight"], "ifr=", x["leftIframeHeight"], "ovf=", x["noHorizontalOverflow"])
    raise SystemExit(0 if results["summary"]["allPass"] else 1)


if __name__ == "__main__":
    main()
