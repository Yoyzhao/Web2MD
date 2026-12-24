# -*- coding: utf-8 -*-
"""T-001（r3）W3C 相对亮度对比度核算：解析新版 styles.css token，覆盖全部文本组合与非文本关键边界。"""
from __future__ import annotations
import json
import re
from pathlib import Path

ROOT = Path(r"E:\Desktop\Workspace2\Web2MD").resolve()
CSS_PATH = ROOT / "docs/prototype/styles.css"
OUT_DIR = ROOT / "docs/test/evidence/M1/M1-5A-r3"
OUT_DIR.mkdir(parents=True, exist_ok=True)


def parse_hex_vars(css: str) -> dict[str, str]:
    return {m.group(1): m.group(2).upper() for m in re.finditer(r"--([a-z0-9-]+)\s*:\s*(#[0-9A-Fa-f]{6})\s*;", css)}


def rel_lum(h: str) -> float:
    h = h.lstrip("#")
    vals = [int(h[i:i + 2], 16) / 255.0 for i in (0, 2, 4)]
    lin = [v / 12.92 if v <= 0.03928 else ((v + 0.055) / 1.055) ** 2.4 for v in vals]
    return 0.2126 * lin[0] + 0.7152 * lin[1] + 0.0722 * lin[2]


def ratio(fg: str, bg: str) -> float:
    l1, l2 = rel_lum(fg), rel_lum(bg)
    return (max(l1, l2) + 0.05) / (min(l1, l2) + 0.05)


TEXT_COMBOS = [
    ("主标题/标题（白面板）", "text-primary", "bg-panel"),
    ("正文文字（白面板）", "text-body", "bg-panel"),
    ("正文文字（画布背景）", "text-body", "bg-canvas"),
    ("正文文字（浅灰填充）", "text-body", "bg-muted"),
    ("眉标/次要文字（白面板）", "text-secondary", "bg-panel"),
    ("眉标/次要文字（浅灰填充）", "text-secondary", "bg-subtle"),
    ("眉标/次要文字（工具条浅灰底）", "text-secondary", "bg-subtle-alt"),
    ("次要文字（画布背景）", "text-secondary", "bg-canvas"),
    ("主按钮白字（品牌靛蓝 #4F46E5）", "text-on-brand", "brand-600"),
    ("品牌链接/选中分段文字（白面板）", "text-link", "bg-panel"),
    ("选中分段文字（浅靛蓝底）", "brand-700", "brand-50"),
    ("品牌浅底徽标文字（brand-100 底）", "brand-800", "brand-100"),
    ("成功提示文字（浅绿底）", "text-success", "success-bg"),
    ("警告提示与取消按钮文字（浅琥珀底）", "text-warning", "warning-bg"),
    ("错误提示文字（浅红底）", "text-error", "error-bg"),
    ("危险描边按钮文字（白底）", "text-error-action", "bg-panel"),
    ("点选排除 chips 文字（浅红底）", "text-error-action", "error-bg"),
    ("红色排除角标文字（实白底）", "mark-manual-badge-text", "mark-manual-badge-bg"),
    ("去噪浅灰角标文字（实色灰底）", "mark-auto-text", "mark-auto-bg"),
    ("点选高亮标签白字（深墨蓝底）", "pick-tag-text", "bg-dark-tag"),
    ("信息提示文字（浅蓝底）", "text-info", "info-bg"),
    ("差异胶囊文字（浅蓝底）", "text-info", "info-bg"),
]

NON_TEXT_PAIRS = [
    ("强边框/输入框描边（白面板）", "border-strong", "bg-panel"),
    ("主按钮边界（品牌靛蓝对白面板）", "brand-600", "bg-panel"),
    ("点选高亮描边（琥珀对白面板）", "pick-highlight-border", "bg-panel"),
]


def main() -> int:
    tokens = parse_hex_vars(CSS_PATH.read_text(encoding="utf-8"))
    results, failures = [], []
    for label, fk, bk in TEXT_COMBOS:
        r = ratio(tokens[fk], tokens[bk])
        row = {"label": label, "fg": tokens[fk], "bg": tokens[bk], "ratio": round(r, 2), "threshold": 4.5, "pass": r >= 4.5}
        results.append(row)
        if not row["pass"]:
            failures.append(row)
    non_text = []
    for label, fk, bk in NON_TEXT_PAIRS:
        r = ratio(tokens[fk], tokens[bk])
        non_text.append({"label": label, "fg": tokens[fk], "bg": tokens[bk], "ratio": round(r, 2), "note": ">=3:1 为优" if r < 3 else ">=3:1 达标"})

    report = {
        "textPass": len(results) - len(failures),
        "textTotal": len(results),
        "minRatio": min(r["ratio"] for r in results),
        "allPass": len(failures) == 0,
        "nonTextPairs": non_text,
    }
    (OUT_DIR / "contrast-report.json").write_text(json.dumps({"summary": report, "textCombos": results}, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")

    lines = [
        "# M1-5A-r3 Token 文字对比度核算报告（T-001 重测）",
        "",
        f"- 结果：**{report['textPass']}/{report['textTotal']} 通过** WCAG AA ≥4.5:1，最低对比度 **{report['minRatio']}:1**；`allPass = {str(report['allPass']).lower()}`",
        "- 方法：按 W3C WCAG 2.x 相对亮度公式从 `docs/prototype/styles.css` 直接解析 hex token 计算（脚本：`verification/contrast_check_r3.py`）。",
        "",
        "| 用途 | 前景 | 背景 | 对比度 | 阈值 | 判定 |",
        "|---|---|---|---|---|---|",
    ]
    for r in results:
        lines.append(f"| {r['label']} | `{r['fg']}` | `{r['bg']}` | {r['ratio']}:1 | ≥4.5:1 | {'通过' if r['pass'] else '未过'} |")
    lines += ["", "## 非文本关键边界参考", "", "| 用途 | 前景 | 背景 | 比值 | 说明 |", "|---|---|---|---|---|"]
    for r in non_text:
        lines.append(f"| {r['label']} | `{r['fg']}` | `{r['bg']}` | {r['ratio']}:1 | {r['note']} |")
    (OUT_DIR / "contrast-report.md").write_text("\n".join(lines) + "\n", encoding="utf-8")
    print(json.dumps(report, ensure_ascii=False))
    return 0 if report["allPass"] else 1


if __name__ == "__main__":
    raise SystemExit(main())

