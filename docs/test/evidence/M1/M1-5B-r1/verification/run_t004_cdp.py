# -*- coding: utf-8 -*-
"""T-004 L2 12 状态矩阵 + L1 选择器生命周期与 dirty 原子回滚真实 Chrome 验证（含 CDP 原生按键交叉验证）。"""
import json
from datetime import datetime
from pathlib import Path

from cdp_runner_5b import ChromeSession

HERE = Path(__file__).resolve().parent
OUT_DIR = HERE.parent
PROTO = (Path(__file__).resolve().parents[5] / "prototype" / "index.html").resolve()


def main():
    js = (HERE / "t004_state_matrix_test.js").read_text(encoding="utf-8")
    with ChromeSession(1440, 900) as s:
        s.navigate(PROTO.as_uri(), wait_s=1.0)
        res = s.eval(js, timeout=180)
        s.drain_events(0.2)

        # 原生 CDP Input.dispatchKeyEvent 真实键盘交叉验证（非 JS 合成 KeyboardEvent）
        kb = {}
        # 1. dirty 点选弹窗打开时按原生 Esc → 取消回滚且保留手改
        s.eval("window.ProtoApp.applyStateDemo('dirty-conflict');")
        s.drain_events(0.05)
        kb["dirtyModalInitiallyOpen"] = s.eval("!document.querySelector('#modal-dirty').hidden && window.ProtoApp.session.pendingPointDraft !== null")
        before_md_len = s.eval("document.querySelector('#md-editor').value.length")
        s.press_key("Escape", "Escape", 27)
        kb["nativeEscClosesDirtyModalRollsBackDraftKeepsManualEdit"] = s.eval(
            "document.querySelector('#modal-dirty').hidden && window.ProtoApp.session.pendingPointDraft === null && "
            "window.ProtoApp.session.pendingAction === null && window.ProtoApp.state.isDirty === true && "
            "window.ProtoApp.state.pickedExcludeStack.length === 0 && document.querySelector('#md-editor').value.includes('手动批注') && "
            f"document.querySelector('#md-editor').value.length === {before_md_len}"
        )

        # 2. 再次触发 dirty 参数修改弹窗 → 原生 Esc 关闭回滚
        s.eval("(() => { const el = document.querySelector('#sel-bullet'); el.value='*'; el.dispatchEvent(new Event('change',{bubbles:true})); })()")
        kb["secondDirtyParamModalOpen"] = s.eval("!document.querySelector('#modal-dirty').hidden && window.ProtoApp.state.bulletListMarker === '-'")
        s.press_key("Escape", "Escape", 27)
        kb["nativeEscClosesParamDirtyModal"] = s.eval(
            "document.querySelector('#modal-dirty').hidden && window.ProtoApp.state.bulletListMarker === '-' && "
            "document.querySelector('#sel-bullet').value === '-'"
        )

        # 3. 点选模式开启后原生 Esc → 退出点选、恢复 onlyInScope、清理高亮与沙箱还原
        s.eval("window.ProtoApp.applyStateDemo(''); window.ProtoApp.loadSample('denoise-demo', true); "
               "window.ProtoApp.state.onlyInScope = true; window.ProtoApp.enterPointSelect();")
        import time
        time.sleep(0.4)
        kb["pointSelectActiveBeforeNativeEsc"] = s.eval(
            "window.ProtoApp.state.pointSelectActive === true && document.querySelector('#left-preview-iframe').getAttribute('sandbox') === 'allow-same-origin'"
        )
        s.press_key("Escape", "Escape", 27)
        time.sleep(0.2)
        kb["nativeEscExitsPointSelectRestoresOnlyScopeAndCleans"] = s.eval(
            "window.ProtoApp.state.pointSelectActive === false && document.querySelector('#picker-bar').hidden && "
            "window.ProtoApp.state.onlyInScope === true && document.querySelector('#pick-catcher').hidden && "
            "document.querySelector('#pick-hover-box').style.display === 'none' && "
            "window.ProtoApp.session.pickerCleanups.length === 0 && "
            "document.querySelector('#left-preview-iframe').getAttribute('sandbox') === ''"
        )

        # 4. 纯文本确认弹窗原生 Esc → 关闭不转换
        s.eval("window.ProtoApp.switchInputTab('paste'); document.querySelector('#paste-input').value='原生键盘纯文本 Esc 测试'; "
               "document.querySelector('#btn-parse-paste').click();")
        kb["plainTextModalOpenBeforeNativeEsc"] = s.eval("!document.querySelector('#modal-plain-text').hidden")
        s.press_key("Escape", "Escape", 27)
        kb["nativeEscClosesPlainTextModalWithoutConverting"] = s.eval(
            "document.querySelector('#modal-plain-text').hidden && window.ProtoApp.session.pendingPlainText === null && "
            "!document.querySelector('#md-editor').value.includes('原生键盘纯文本 Esc 测试')"
        )
        s.drain_events(0.2)

    kb_pass = all(v for v in kb.values() if isinstance(v, bool))
    summary_ok = bool(res and res.get("summary", {}).get("allPass")) and kb_pass and not s.console_errors and not s.page_exceptions
    report = {
        "taskId": "T-004",
        "executedAt": datetime.now().strftime("%Y-%m-%d %H:%M:%S"),
        "environment": "真实 Chrome headless=new + --incognito + --disable-extensions + 独立临时 user-data-dir（跑完已销毁），CDP 127.0.0.1 随机端口；1440×900",
        "prototype": PROTO.as_uri(),
        "matrixReport": res,
        "nativeCdpKeyboardCrossCheck": {
            "method": "CDP Input.dispatchKeyEvent rawKeyDown + keyUp（原生输入管线，非 JS KeyboardEvent）",
            "checks": kb,
            "allPass": kb_pass,
        },
        "consoleErrors": s.console_errors,
        "consoleWarnings": s.console_warnings,
        "pageExceptions": s.page_exceptions,
        "qualityGates": {
            "zeroConsoleError": len(s.console_errors) == 0,
            "zeroPageException": len(s.page_exceptions) == 0,
            "states12Of12": bool(res and res["summary"]["statesPassedCount"] == 12),
            "matrixAllPass": bool(res and res["summary"]["allPass"]),
            "nativeKeyboardAllPass": kb_pass,
        },
        "allPass": summary_ok,
    }
    out = OUT_DIR / "t004-state-matrix-results.json"
    out.write_text(json.dumps(report, ensure_ascii=False, indent=2), encoding="utf-8")
    st_summary = res.get("summary", {}) if res else {}
    failed_states = [s["key"] + ":" + ",".join(s["failed"]) for s in (res or {}).get("states", []) if not s.get("allPass")]
    print(json.dumps({
        "allPass": summary_ok,
        "states": f"{st_summary.get('statesPassedCount')}/{st_summary.get('statesTotalCount')}",
        "booleanAssertions": f"{st_summary.get('passedBooleanAssertions')}/{st_summary.get('totalBooleanAssertions')}",
        "failedPaths": st_summary.get("failedPaths"),
        "failedStatesDetail": failed_states,
        "nativeKeyboardAllPass": kb_pass,
        "nativeKeyboardFailed": [k for k, v in kb.items() if v is False],
        "consoleErrors": len(s.console_errors),
        "consoleWarnings": len(s.console_warnings),
        "pageExceptions": len(s.page_exceptions),
    }, ensure_ascii=False, indent=2))
    raise SystemExit(0 if summary_ok else 1)


if __name__ == "__main__":
    main()
