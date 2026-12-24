# -*- coding: utf-8 -*-
from pathlib import Path
import sys

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))
import progress_helper_5a as h
import fill_step_verification as fv

fv.fill_rows("T-001", [
    (
        "已通过：contrast_check.py 实跑 20/20 文本组合 >= 4.5:1（最低 5.91:1），直接解析 styles.css 的 hex 变量核算",
        "报告：[contrast-report.md](../test/evidence/M1/M1-5A-r1/contrast-report.md) 与 [contrast-report.json](../test/evidence/M1/M1-5A-r1/contrast-report.json)，脚本 `docs/test/evidence/M1/M1-5A-r1/verification/contrast_check.py`",
    ),
    (
        "已通过（Agent 走查）：隔离上下文 w2m-5a-incognito-check 打开样张，外部请求 0、22 个按钮可访问名称缺失 0、横向溢出 false、选中分段字重 600/边框底色区分、Tab 焦点环实测 outline 2px rgb(79,70,229) 可见",
        "截图：[T-001-tokens-full-1440x2400.png](../test/evidence/M1/M1-5A-r1/screenshots/T-001-tokens-full-1440x2400.png)；样张 [tokens.html](../../../prototype/tokens.html)，待用户 5A 视觉确认",
    ),
])

text = h.load()
hm = h.now_hm()
text = h.set_task_status(
    text, "T-001", "已完成",
    actual="已产出 `docs/prototype/styles.css`、`docs/prototype/tokens.html` 与 `design-spec.md` 视觉/token 章节；20/20 文本 token 对比度 ≥4.5:1（最低 5.91:1）",
    evidence="[contrast-report.md](../test/evidence/M1/M1-5A-r1/contrast-report.md)、[全样张截图](../test/evidence/M1/M1-5A-r1/screenshots/T-001-tokens-full-1440x2400.png) 及隔离浏览器实测（详见 [STEP-5A.md](tasks/M1/STEP-5A.md#t-001)）",
    next_step="已完成任务级验证；流转至 T-002 工作台布局与抽屉原型。",
)
text = h.set_task_status(
    text, "T-002", "开发中",
    actual="进行中（搭建工作台骨架、三输入、精简工具条与 560px 抽屉原型）",
    next_step="当前开发中：基于 T-001 `styles.css` 构建 `docs/prototype/index.html` 骨架与工具栏。",
)
text = h.update_top_5a(text, "running", hm, extra_note="T-001 已完成，当前 T-002 开发中")
h.save(text)
print("T-001 completed; T-002 in progress")
