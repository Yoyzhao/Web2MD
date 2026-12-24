from pathlib import Path

HERE = Path(__file__).resolve().parent

c_path = HERE / "tasks_data_c.py"
c_text = c_path.read_text(encoding="utf-8")

pairs_c = [
    (r"把残余 `\n` 替换为空格", r"把残余 `\\n` 替换为空格"),
    (r"返回块级 `\n\n` 组合时", r"返回块级 `\\n\\n` 组合时"),
]
for old, new in pairs_c:
    cnt = c_text.count(old)
    assert cnt == 1, f"expected 1 occurrence for {old!r}, got {cnt}"
    c_text = c_text.replace(old, new)

# 补 P0-3 显式追溯：T-019 submitPaste 与 T-020 PasteInputPanel
old_paste = "`submitUrl`/`submitFile`/`submitPaste`（新输入前置 dirty 处理按 PRD"
new_paste = "`submitUrl`/`submitFile`/`submitPaste`（`submitPaste` 对应 PRD `P0-3` 与用例 1/2 前端侧：纯前端本地转换不请求后端、空输入提示与 `PLAIN_TEXT_PASTE` 纯文本确认转换；新输入前置 dirty 处理按 PRD"
assert c_text.count(old_paste) == 1
c_text = c_text.replace(old_paste, new_paste)

old_ui_paste = "多行 textarea、“转换”与“清空”按钮、可选“基准 URL（用于补全相对链接）”输入、纯文本待确认提示与空输入提示）"
new_ui_paste = "多行 textarea、“转换”与“清空”按钮、可选“基准 URL（用于补全相对链接）”输入、纯文本待确认提示与空输入提示，对应 P0-3 用例 1/2）"
assert c_text.count(old_ui_paste) == 1
c_text = c_text.replace(old_ui_paste, new_ui_paste)
c_path.write_text(c_text, encoding="utf-8")

e_path = HERE / "tasks_data_e.py"
e_text = e_path.read_text(encoding="utf-8")
old_r = r"断言无 BOM 无 `\r`、用 Python"
new_r = r"断言无 BOM 无 `\\r`、用 Python"
assert e_text.count(old_r) == 1, f"e.py count={e_text.count(old_r)}"
e_text = e_text.replace(old_r, new_r)
e_path.write_text(e_text, encoding="utf-8")
print("FIXED control escapes and P0-3 explicit citations.")
