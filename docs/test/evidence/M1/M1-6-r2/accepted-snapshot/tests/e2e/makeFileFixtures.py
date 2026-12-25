"""生成步骤 6 T-041 文件导入整合测试样本（确定性字节、固定尺寸、含安全与边界样本）。"""

from __future__ import annotations

import argparse
import io
import json
import os
import zipfile
from pathlib import Path

from localFixtureServer import make_png


def make_zip_bytes(entries: list[tuple[str, bytes]]) -> bytes:
    buf = io.BytesIO()
    with zipfile.ZipFile(buf, "w", compression=zipfile.ZIP_DEFLATED) as zf:
        for name, data in entries:
            zf.writestr(name, data)
    return buf.getvalue()


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--port", type=int, required=True)
    parser.add_argument("--out-dir", required=True)
    args = parser.parse_args()

    out = Path(args.out_dir)
    out.mkdir(parents=True, exist_ok=True)
    port = args.port

    # 用例 1：UTF-8 HTML（含 canonical 可还原外部基准地址）
    utf8_html = f"""<!DOCTYPE html>
<html lang="zh-CN"><head><meta charset="utf-8"><title>UTF8本地网页样本</title>
<link rel="canonical" href="https://blog.example.com/posts/utf8-sample">
</head><body><article><h1>UTF8本地网页样本</h1>
<p>本地 UTF-8 HTML 文件导入正文第一段，确认中文无乱码且直接完成 Markdown 转换。</p>
<p>本地 UTF-8 HTML 文件导入正文第二段，包含相对链接 <a href="./chapter/section.html">章节跳转链接</a> 供绝对化核对。</p>
<p><img src="https://img.example.com/pics/cover.png" alt="在线封面图"> 封面说明</p>
</article></body></html>"""
    (out / "utf8-sample.html").write_bytes(utf8_html.encode("utf-8"))

    # 用例 2：GBK .htm（无 meta charset 声明）
    gbk_html = """<!DOCTYPE html>
<html><head><title>GBK另存网页标题</title></head><body><article><h1>GBK另存网页主标题</h1>
<p>GBK编码文件导入第一段：中文编码完整保留不出现乱码字符。</p>
<p>GBK编码文件导入第二段：手动或自动识别编码均准确解码为UTF-8。</p>
</article></body></html>"""
    (out / "gbk-sample.htm").write_bytes(gbk_html.encode("gbk"))

    # 用例 3：真实 Chrome MHTML 由浏览器测试脚本通过 Page.captureSnapshot(format='mhtml') 生成写入 chrome-real.mhtml

    # 用例 4：Chrome「网页，全部」目录结构 ZIP（含 saved from url 注释与 _files 资源目录）
    base_url = f"http://127.0.0.1:{port}/rich-page"
    zip_html = f"""<!DOCTYPE html>
<!-- saved from url=({len(base_url)}){base_url} -->
<html lang="zh-CN"><head><meta charset="utf-8"><title>ZIP完整网页导入样本</title>
<link rel="stylesheet" href="./index_files/style.css">
</head><body><article><h1>ZIP完整网页导入样本</h1>
<p>浏览器网页全部保存打包导入第一段：映射 _files 目录中的图片资源并在左栏预览显示。</p>
<p>浏览器网页全部保存打包导入第二段：验证相对链接 <a href="./sub/page2.html">子页面相对链接</a> 绝对化。</p>
<p><img src="./index_files/pic1.png" alt="ZIP图一"> 图一后文字</p>
<p><img src="index_files/pic2.png" alt="ZIP图二"> 图二后文字</p>
</article></body></html>"""
    zip_bytes = make_zip_bytes(
        [
            ("index.html", zip_html.encode("utf-8")),
            ("index_files/pic1.png", make_png(37, 99, 235)),
            ("index_files/pic2.png", make_png(22, 163, 74)),
            ("index_files/style.css", b"body{color:#111} article{font-size:16px}"),
        ]
    )
    (out / "saved-all-sample.zip").write_bytes(zip_bytes)

    # 无外部基准地址 ZIP（baseUrl=""，resolvedUrl=null）：验证 online 保留原相对引用+提示与 local 零外网落盘
    nobase_html = """<!DOCTYPE html>
<html lang="zh-CN"><head><meta charset="utf-8"><title>无基准内嵌图样本</title></head>
<body><article><h1>无基准内嵌图样本</h1>
<p>该文件不含 canonical、og:url 或 saved from 注释，因此后端返回空 baseUrl 与 null resolvedUrl。</p>
<p>第二段正文确保正文提取稳定保留图片语法节点。</p>
<p><img src="./assets/a.png" alt="无在线图A"> 图A说明</p>
<p><img src="assets/b.png" alt="无在线图B"> 图B说明</p>
</article></body></html>"""
    nobase_zip = make_zip_bytes(
        [
            ("index.html", nobase_html.encode("utf-8")),
            ("assets/a.png", make_png(202, 138, 4)),
            ("assets/b.png", make_png(147, 51, 234)),
        ]
    )
    (out / "no-base-package.zip").write_bytes(nobase_zip)

    # 用例 5a：Zip Slip 恶意 ZIP（含 ../../evil.html）
    evil_zip = make_zip_bytes(
        [
            ("../../evil.html", b"<html><body>evil escaped</body></html>"),
            ("index.html", b"<html><body><p>safe entry</p></body></html>"),
        ]
    )
    (out / "evil-slip.zip").write_bytes(evil_zip)

    # 用例 5b：解压总量 >50MB ZIP（高压缩比重复文本，实际压缩包 <100KB）
    big_text = b"A" * (50 * 1024 * 1024 + 1024)
    oversize_total_zip = make_zip_bytes([("index.html", big_text)])
    (out / "oversize-total.zip").write_bytes(oversize_total_zip)

    # 单资源 >10MB 未登记但整包正常（契约 6.5.2）
    big_png = bytearray(make_png(220, 38, 38))
    big_png.extend(b"\x00" * (10485760 + 4096 - len(big_png)))
    oversize_one_html = """<!DOCTYPE html>
<html><head><meta charset="utf-8"><title>单资源超限测试页</title></head><body><article><h1>单资源超限测试页</h1>
<p>本页包含一张超过 10MB 的内嵌图与一张正常内嵌图，超限图应跳过登记且不影响其余图片转换与预览。</p>
<p><img src="./big.png" alt="超十兆大图"> 大图引用</p>
<p><img src="./ok.png" alt="正常小图"> 小图引用</p>
</article></body></html>"""
    oversize_one_zip = make_zip_bytes(
        [
            ("index.html", oversize_one_html.encode("utf-8")),
            ("big.png", bytes(big_png)),
            ("ok.png", make_png(22, 163, 74)),
        ]
    )
    (out / "oversize-one-resource.zip").write_bytes(oversize_one_zip)

    # 伪装成 .zip 的 PDF 二进制（后端交叉核验 415）
    (out / "disguised-pdf.zip").write_bytes(b"%PDF-1.4\n1 0 obj\n<<>>\nendobj\ntrailer\n%%EOF\n")
    (out / "sample.pdf").write_bytes(b"%PDF-1.4\n1 0 obj\n<< /Type /Catalog >>\nendobj\n%%EOF\n")

    # 用例 6b：0 字节空 HTML 文件
    (out / "empty.html").write_bytes(b"")

    manifest = {p.name: p.stat().st_size for p in sorted(out.iterdir()) if p.is_file()}
    print(json.dumps(manifest, ensure_ascii=False))


if __name__ == "__main__":
    main()
