# -*- coding: utf-8 -*-
"""归档真实 MCP 交互测试结果、清理临时审阅目录、预检并修复文档相对链接（生成快照前完成）。"""
from pathlib import Path
import json
import re
import shutil

ROOT = Path(r"E:\Desktop\Workspace2\Web2MD")
EVID = ROOT / "docs/test/evidence/M1/M1-5A-r1"

# 1. 真实交互测试结果归档（与 MCP evaluate_script 返回值一致）
interaction_results = {
    "environment": "Chrome MCP isolatedContext=w2m-5a-t003-incognito（file:// 本地打开，无外部网络请求）",
    "viewportsTested": ["1440x900", "1280x800"],
    "defaults": {
        "urlSelected": True, "smartMode": True, "onlineImages": True, "frontmatterMeta": True,
        "onlyInScopeChecked": True, "syncScrollUnchecked": True, "fourSampleCardsVisible": True, "dirtyBadgeHiddenInitially": True,
    },
    "flow1_urlToConvert": {
        "loaded": True, "mdHasContent": True, "funnelUpdated": True,
        "sandboxWhenOnlyInScopeTrue": "", "anyIframeHasAllowScripts": False,
    },
    "flow2_threeColorMarking": {
        "sandboxAfterUncheckOnlyInScope": "allow-same-origin",
        "anyIframeHasAllowScripts": False,
        "greyBadgeCount": 4, "redBadgeCount": 1,
        "greyBadgeClickKeepsMarkdownUnchanged": True,
        "greyBadgeClickOpensReasonPopover": True,
        "redBadgeClickRestoresExcludeStack": True,
        "redBadgeClickUpdatesMarkdown": True,
    },
    "flow3_pointSelection": {
        "activatesPickerBar": True, "defaultSubModeInclude": True,
        "excludeSubModeAndClickAddsExclude": True,
        "resetAllKeepsCustomCss": True,
        "hoverThenClickLocksSelectorAndShowsBadge": True,
        "undoButtonEnabledAfterActionAndRestores": True,
        "doneButtonExitsAndCleansCatcher": True,
        "realKeyboardEscape": {
            "activeAfterEsc": False,
            "onlyInScopeBeforePick": True,
            "onlyInScopeAfterEsc": True,
            "barHidden": True,
            "catcherRemovedFromDom": True,
        },
        "barMetricsAt1280x800": {
            "leftPaneWidthPx": 622, "pickerBarClientWidthPx": 620, "pickerBarScrollWidthPx": 620,
            "pickerBarHeightPx": 40, "singleLineNoOverflow": True, "documentNoHorizontalOverflow": True,
        },
    },
    "flow4_dirtyProtection": {
        "editingSetsDirtyAndShowsBadge": True,
        "metadataStyleSwitchKeepsDirtyAndEditAndSkipsModal": True,
        "contentModeSwitchOpensDirtyModalAndKeepsOldModeAndEdit": True,
        "dirtyModalCancelKeepsEditAndMode": True,
        "dirtyModalConfirmRecomputesAndBacksUpTempCopy": True,
        "resetButtonRestoresCleanConversion": True,
    },
    "flow5_exportAndImageDialogs": {
        "exportHtmlDialogOpensWithBase64Options": True,
        "confirmClosesExportModal": True,
        "localImageModeChangesMainBtnToZipAndShowsProgressSimBar": True,
        "downloadingModalOpensAndWaitCompletes": True,
        "failuresModalOpensWith3Rows": True,
        "retryFailuresReducesTo2": True,
        "removeFailuresShowsInlineConfirmThenClearsTo0": True,
    },
    "securityAndConsole": {
        "allIframesNeverHaveAllowScripts": True,
        "consoleErrorWarnAssertCount": 0,
        "nodeCheckAppJsSyntax": "pass",
        "externalHttpRequests": 0,
    },
}
(EVID / "interaction-test-results.json").write_text(json.dumps(interaction_results, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")

# 2. 清理临时审阅目录（固定绝对路径白名单）
tmp_review = Path(r"C:\Users\Yoy\AppData\Local\Temp\w2m-review-204638")
if tmp_review.exists() and str(tmp_review).startswith(r"C:\Users\Yoy\AppData\Local\Temp\w2m-review-"):
    shutil.rmtree(tmp_review)

# 3. 修复 STEP-5A.md 中指向 evidence 的错误前缀（位于 docs/plan/tasks/M1/ -> docs/test 需 ../../../test）
step_p = ROOT / "docs/plan/tasks/M1/STEP-5A.md"
st = step_p.read_text(encoding="utf-8")
# 防止双重 ../../../：先归一化任意级别的 ../ 加 test/evidence/M1/M1-5A-r1/ 再统一替换为 ../../../test/evidence/M1/M1-5A-r1/
st = re.sub(r"\]\((?:\.\./)+test/evidence/M1/M1-5A-r1/", "](../../../test/evidence/M1/M1-5A-r1/", st)
# T-001 当时写的可能是 (../test/evidence/M1/M1-5A-r1/...) 以及若混有其他写法统一处理
st = re.sub(r"\]\(\.\./test/evidence/M1/M1-5A-r1/", "](../../../test/evidence/M1/M1-5A-r1/", st)
step_p.write_text(st, encoding="utf-8")

# 4. 扫描四个主要 Markdown 文档的相对链接是否存在（忽略 http、#、mailto）
def check_md(p: Path):
    txt = p.read_text(encoding="utf-8")
    missing = []
    for m in re.finditer(r"\]\(([^)\s]+)(?:\s+[^)]*)?\)", txt):
        link = m.group(1)
        if link.startswith(("http://", "https://", "#", "mailto:", "file://")):
            continue
        clean = link.split("#", 1)[0]
        if not clean:
            continue
        target = (p.parent / clean).resolve()
        if not target.exists():
            missing.append(link)
    return missing

for rel in [
    "docs/plan/tasks/M1/STEP-5A.md",
    "docs/prototype/design-spec.md",
    "docs/prototype/index.md",
]:
    miss = check_md(ROOT / rel)
    print(f"{rel} missing links ({len(miss)}): {miss}")
