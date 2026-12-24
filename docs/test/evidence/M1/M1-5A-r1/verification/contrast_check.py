# -*- coding: utf-8 -*-
"""T-001 W3C 相对亮度对比度核算脚本：解析 styles.css token 色值并验证所有文本组合 >= 4.5:1。"""
from __future__ import annotations

import json
import re
from pathlib import Path

ROOT = Path(r"E:\Desktop\Workspace2\Web2MD").resolve()
CSS_PATH = ROOT / "docs/prototype/styles.css"
OUT_DIR = ROOT / "docs/test/evidence/M1/M1-5A-r1"
OUT_DIR.mkdir(parents=True, exist_ok=True)


def parse_hex_vars(css: str) -> dict[str, str]:
    out = {}
    for m in re.finditer(r"--([a-z0-9-]+)\s*:\s*(#[0-9A-Fa-f]{6})\s*;", css):
        out[m.group(1)] = m.group(2).upper()
    return out


def rel_lum(hex_color: str) -> float:
    h = hex_color.lstrip("#")
    vals = [int(h[i:i + 2], 16) / 255.0 for i in (0, 2, 4)]
    lin = [v / 12.92 if v <= 0.03928 else ((v + 0.055) / 1.055) ** 2.4 for v in vals]
    return 0.2126 * lin[0] + 0.7152 * lin[1] + 0.0722 * lin[2]


def ratio(fg: str, bg: str) -> float:
    l1, l2 = rel_lum(fg), rel_lum(bg)
    hi, lo = max(l1, l2), min(l1, l2)
    return (hi + 0.05) / (lo + 0.05)


# (用途说明, 前景变量, 背景变量)
TEXT_COMBOS = [
    ("主标题/标题（白面板）", "text-primary", "bg-panel"),
    ("正文文字（白面板）", "text-body", "bg-panel"),
    ("正文文字（画布背景）", "text-body", "bg-canvas"),
    ("正文文字（浅灰填充）", "text-body", "bg-muted"),
    ("次要说明文字（白面板）", "text-secondary", "bg-panel"),
    ("次要说明文字（画布背景）", "text-secondary", "bg-canvas"),
    ("次要说明文字（浅灰填充）", "text-secondary", "bg-muted"),
    ("主按钮白字（品牌靛蓝）", "text-on-brand", "brand-600"),
    ("品牌链接/选中文字（白面板）", "text-link", "bg-panel"),
    ("选中分段文字（浅靛蓝底）", "brand-800", "brand-50"),
    ("品牌浅底徽标文字", "brand-800", "brand-100"),
    ("成功提示文字（浅绿底）", "text-success", "success-bg"),
    ("警告提示文字（浅琥珀底）", "text-warning", "warning-bg"),
    ("错误提示/红标药丸文字（浅红底）", "text-error", "error-bg"),
    ("红色排除角标文字（实白底）", "mark-manual-badge-text", "mark-manual-badge-bg"),
    ("危险按钮白字", "text-on-brand", "btn-danger-bg"),
    ("去噪浅灰角标文字（实色灰底）", "mark-badge-text", "mark-badge-bg"),
    ("去噪角标文字（白底）", "mark-badge-text", "bg-panel"),
    ("点选高亮标签白字（深墨蓝底）", "pick-tag-text", "pick-tag-bg"),
    ("信息提示文字（浅蓝底）", "text-info", "info-bg"),
]

NON_TEXT_PAIRS = [
    ("默认边框在白面板", "border-default", "bg-panel"),
    ("强边框/输入框描边在白面板", "border-strong", "bg-panel"),
    ("主按钮边界（品牌靛蓝对白面板）", "brand-600", "bg-panel"),
    ("点选高亮描边（琥珀色对白面板）", "pick-highlight-border", "bg-panel"),
]


def main() -> int:
    css = CSS_PATH.read_text(encoding="utf-8")
    tokens = parse_hex_vars(css)
    results = []
    failures = []
    for label, fg_k, bg_k in TEXT_COMBOS:
        r = ratio(tokens[fg_k], tokens[bg_k])
        ok = r >= 4.5
        results.append({"label": label, "fg": tokens[fg_k], "bg": tokens[bg_k], "ratio": round(r, 2), "threshold": 4.5, "pass": ok})
        if not ok:
            failures.append(results[-1])
    non_text = []
    for label, fg_k, bg_k in NON_TEXT_PAIRS:
        r = ratio(tokens[fg_k], tokens[bg_k])
        non_text.append({"label": label, "fg": tokens[fg_k], "bg": tokens[bg_k], "ratio": round(r, 2), "reference": ">= 3.0（非文本参考）"})

    report = {
        "checkedAt": "2026-12-24",
        "cssSource": "docs/prototype/styles.css",
        "method": "WCAG 2.x relative luminance contrast ratio (L1+0.05)/(L2+0.05)",
        "textCombosCount": len(results),
        "textPassCount": sum(1 for x in results if x["pass"]),
        "textMinRatio": min(x["ratio"] for x in results),
        "textAllPass": not failures,
        "textResults": results,
        "nonTextReference": non_text,
    }
    (OUT_DIR / "contrast-report.json").write_text(json.dumps(report, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")

    md = [
        "# T-001 设计 Token 色彩对比度核算报告",
        "",
        f"- 核算脚本：`verification/contrast_check.py`（直接解析 `docs/prototype/styles.css` 的 `:root` hex 变量，确保与 CSS 实际色值一致）",
        f"- 方法：{report['method']}",
        f"- 文本组合总数：{len(results)}；通过（>= 4.5:1）：{report['textPassCount']}；最低实测比值：**{report['textMinRatio']}:1**",
        "",
        "## 文本前景/背景组合实测（全部要求 >= 4.5:1）",
        "",
        "| 用途 | 前景 | 背景 | 实测对比度 | 判定 |",
        "|---|---|---|---|---|",
    ]
    for x in results:
        md.append(f"| {x['label']} | `{x['fg']}` | `{x['bg']}` | {x['ratio']}:1 | {'通过' if x['pass'] else '失败'} |")
    md += [
        "",
        "## 非文本边框/焦点参考记录（非强制文本阈值，参考 >= 3.0）",
        "",
        "| 项目 | 色值 | 底色 | 实测比值 |",
        "|---|---|---|---|",
    ]
    for x in non_text:
        md.append(f"| {x['label']} | `{x['fg']}` | `{x['bg']}` | {x['ratio']}:1 |")
    (OUT_DIR / "contrast-report.md").write_text("\n".join(md) + "\n", encoding="utf-8")

    print(json.dumps({"textPass": report["textPassCount"], "textTotal": len(results), "minRatio": report["textMinRatio"], "allPass": report["textAllPass"]}, ensure_ascii=False))
    return 0 if report["textAllPass"] else 1


if __name__ == "__main__":
    raise SystemExit(main())
