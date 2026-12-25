"""步骤 6 T-042 独立磁盘回读校验脚本（独立进程读取真实落盘文件，绝不读取前端内存 ConversionResult）。

输入 --spec JSON 文件：{ "cases": [ <case>, ... ] }，支持 kind：
- markdown: path, expectExactText(可选), expectIncludes(可选 list[str])
- zip: path（校验 ZIP 内唯一顶层 .md、无 BOM 全 LF、images/ 引用集合与 ZIP 内 images/ 文件集合严格相等、每个文件非空且魔数通过）
- folder: dir, mdName（对直写目录执行与 zip 等价校验）
- html: path, minDataImages(默认0), maxDataImages(可选), expectIncludes(可选), expectNoStrings(可选 list[str])

输出 stdout JSON 汇总，所有用例通过 exit 0，否则 exit 1。
"""

from __future__ import annotations

import json
import re
import sys
import zipfile
from html.parser import HTMLParser
from pathlib import Path


def sniff_ok(b: bytes) -> bool:
    if not b:
        return False
    if b.startswith(b"\x89PNG\r\n\x1a\n") or b.startswith(b"\xff\xd8\xff"):
        return True
    if b.startswith(b"GIF87a") or b.startswith(b"GIF89a"):
        return True
    if b.startswith(b"RIFF") and len(b) > 12 and b[8:12] == b"WEBP":
        return True
    if b.startswith(b"BM") or b.startswith(b"\x00\x00\x01\x00"):
        return True
    head = b[:1024].decode("utf-8", errors="ignore").lower()
    return "<svg" in head


def check_text_bytes(raw: bytes, label: str) -> str:
    if raw.startswith(b"\xef\xbb\xbf"):
        raise AssertionError(f"{label}: 含 UTF-8 BOM")
    if b"\r" in raw:
        raise AssertionError(f"{label}: 含 CR 字符，非纯 LF 换行")
    try:
        return raw.decode("utf-8")
    except UnicodeDecodeError as exc:
        raise AssertionError(f"{label}: 非合法 UTF-8") from exc


def extract_md_images(md: str) -> list[str]:
    """跳过围栏/缩进代码块与行内反引号后的图片语法目标提取（与前端词法口径一致的简化实现）。"""
    out: list[str] = []
    in_fence = False
    fence_ch = ""
    for line in md.split("\n"):
        stripped = line.lstrip(" ")
        indent = len(line) - len(stripped)
        if indent <= 3 and (stripped.startswith("```") or stripped.startswith("~~~")):
            ch = stripped[0]
            if not in_fence:
                in_fence = True
                fence_ch = ch
            elif ch == fence_ch:
                in_fence = False
            continue
        if in_fence or indent >= 4 or line.startswith("\t"):
            continue
        # 去掉行内代码 span
        clean = re.sub(r"`+[^`]*`+", "", line)
        for m in re.finditer(r"!\[[^\]]*\]\(\s*<?([^)\s>]+)>?(?:\s+[\"'(][^)]*)?\s*\)", clean):
            t = m.group(1).replace("\\(", "(").replace("\\)", ")")
            out.append(t)
    return out


def verify_md_and_images(md_raw: bytes, image_reader, image_names: list[str], label: str) -> dict:
    md = check_text_bytes(md_raw, label + " .md")
    refs = extract_md_images(md)
    local_refs = sorted({r for r in refs if r.startswith("images/")})
    norm_files = sorted({n for n in image_names if n.startswith("images/") and not n.endswith("/")})
    if set(local_refs) != set(norm_files):
        raise AssertionError(f"{label}: images/ 引用集合与文件集合不相等 refs={local_refs} files={norm_files}")
    for r in local_refs:
        b = image_reader(r)
        if not b or not sniff_ok(b):
            raise AssertionError(f"{label}: {r} 字节为空或魔数非图片")
    return {"mdBytes": len(md_raw), "localRefCount": len(local_refs), "uniqueLocalRefs": local_refs, "allLocalImagesValid": True, "mdText": md}


class HtmlAudit(HTMLParser):
    def __init__(self) -> None:
        super().__init__(convert_charrefs=True)
        self.scripts = 0
        self.stylesheets = 0
        self.inline_styles = 0
        self.title_texts: list[str] = []
        self.h2_texts: list[str] = []
        self.img_srcs: list[str] = []
        self.meta_charset: str | None = None
        self.html_lang: str | None = None
        self._in_title = False
        self._in_h2 = False

    def handle_starttag(self, tag: str, attrs: list[tuple[str, str | None]]) -> None:
        a = {k.lower(): (v or "") for k, v in attrs}
        t = tag.lower()
        if t == "script":
            self.scripts += 1
        if t == "link" and a.get("rel", "").lower() == "stylesheet":
            self.stylesheets += 1
        if t == "style":
            self.inline_styles += 1
        if t == "title":
            self._in_title = True
        if t == "h2":
            self._in_h2 = True
        if t == "img" and "src" in a:
            self.img_srcs.append(a["src"])
        if t == "meta" and a.get("charset"):
            self.meta_charset = a["charset"].lower()
        if t == "html":
            self.html_lang = a.get("lang")

    def handle_endtag(self, tag: str) -> None:
        if tag.lower() == "title":
            self._in_title = False
        if tag.lower() == "h2":
            self._in_h2 = False

    def handle_data(self, data: str) -> None:
        if self._in_title:
            self.title_texts.append(data)
        if self._in_h2:
            self.h2_texts.append(data)


def run_case(c: dict) -> dict:
    kind = c["kind"]
    if kind == "markdown":
        p = Path(c["path"])
        raw = p.read_bytes()
        text = check_text_bytes(raw, str(p))
        if "expectExactText" in c and text != c["expectExactText"]:
            raise AssertionError(f"{p.name}: .md 文本与右栏当前 Markdown 不逐字一致（长度 {len(text)} vs {len(c['expectExactText'])}）")
        for sub in c.get("expectIncludes", []):
            if sub not in text:
                raise AssertionError(f"{p.name}: 缺少预期文本片段: {sub}")
        for sub in c.get("expectExcludes", []):
            if sub in text:
                raise AssertionError(f"{p.name}: 不应包含文本片段: {sub}")
        if c.get("expectBodyEqualsFile"):
            other = Path(c["expectBodyEqualsFile"]).read_text("utf-8")
            strip_body = lambda s: re.sub(r"^(?:---\n[\s\S]*?\n---\n+|(?:>[^\n]*\n)+\n?)", "", s.replace("\r\n", "\n"), count=1)
            if strip_body(text) != strip_body(other):
                raise AssertionError(f"{p.name}: 切换出处样式后正文（文首块外内容）未逐字保持一致")
        return {"kind": kind, "file": str(p), "size": len(raw), "noBomAllLf": True}

    if kind == "zip":
        p = Path(c["path"])
        with zipfile.ZipFile(p) as zf:
            bad = zf.testzip()
            if bad is not None:
                raise AssertionError(f"{p.name}: ZIP CRC 校验失败于 {bad}")
            names = zf.namelist()
            md_tops = [n for n in names if "/" not in n.rstrip("/") and n.lower().endswith(".md")]
            if len(md_tops) != 1:
                raise AssertionError(f"{p.name}: ZIP 顶层应有且仅有 1 个 .md，实际 {md_tops}")
            info = verify_md_and_images(zf.read(md_tops[0]), zf.read, names, p.name)
        return {"kind": kind, "file": str(p), **info}

    if kind == "folder":
        d = Path(c["dir"])
        md_p = d / c["mdName"]
        img_dir = d / "images"
        files = [f"images/{x.name}" for x in img_dir.iterdir() if x.is_file()] if img_dir.exists() else []

        def read_rel(rel: str) -> bytes:
            return (d / rel).read_bytes()

        info = verify_md_and_images(md_p.read_bytes(), read_rel, files, str(d))
        return {"kind": kind, "dir": str(d), **info}

    if kind == "html":
        p = Path(c["path"])
        raw = p.read_bytes()
        if raw.startswith(b"\xef\xbb\xbf"):
            raise AssertionError(f"{p.name}: 单 HTML 含 UTF-8 BOM")
        text = raw.decode("utf-8")
        if not text.lstrip().lower().startswith("<!doctype html>"):
            raise AssertionError(f"{p.name}: 缺少 <!DOCTYPE html>")
        parser = HtmlAudit()
        parser.feed(text)
        if parser.scripts != 0:
            raise AssertionError(f"{p.name}: 存在 {parser.scripts} 个 script 标签")
        if parser.stylesheets != 0 or parser.inline_styles == 0:
            raise AssertionError(f"{p.name}: 外链样式表或内联 style 异常 link={parser.stylesheets} style={parser.inline_styles}")
        if parser.meta_charset != "utf-8" or parser.html_lang != "zh-CN":
            raise AssertionError(f"{p.name}: meta charset 或 html lang 不符 {parser.meta_charset} {parser.html_lang}")
        title = "".join(parser.title_texts).strip()
        if not title:
            raise AssertionError(f"{p.name}: <title> 为空")
        for h2 in parser.h2_texts:
            if h2.strip().lower().startswith("title:"):
                raise AssertionError(f"{p.name}: Frontmatter title 泄漏为 h2")
        for src in parser.img_srcs:
            s = src.strip()
            if s.startswith("images/"):
                raise AssertionError(f"{p.name}: 残留本地 images/ 图片引用 {s}")
            if "/api/v1/resources/" in s:
                raise AssertionError(f"{p.name}: 残留临时资源地址 {s}")
            if not (s.startswith("data:image/") or s.startswith("http://") or s.startswith("https://")):
                raise AssertionError(f"{p.name}: 图片 src 非内嵌 data 或合法 http(s): {s[:80]}")
        data_cnt = sum(1 for s in parser.img_srcs if s.startswith("data:image/"))
        http_cnt = sum(1 for s in parser.img_srcs if s.startswith("http://") or s.startswith("https://"))
        min_d = c.get("minDataImages", 0)
        if data_cnt < min_d:
            raise AssertionError(f"{p.name}: 内嵌 data 图片数 {data_cnt} 小于预期 {min_d}")
        if "maxDataImages" in c and data_cnt > c["maxDataImages"]:
            raise AssertionError(f"{p.name}: 内嵌 data 图片数 {data_cnt} 大于预期 {c['maxDataImages']}")
        for sub in c.get("expectIncludes", []):
            if sub not in text:
                raise AssertionError(f"{p.name}: HTML 缺少预期内容: {sub}")
        for sub in c.get("expectNoStrings", []):
            if sub in text:
                raise AssertionError(f"{p.name}: HTML 不应出现字符串: {sub}")
        return {
            "kind": kind,
            "file": str(p),
            "size": len(raw),
            "scriptCount": parser.scripts,
            "dataImageCount": data_cnt,
            "onlineImageCount": http_cnt,
            "title": title,
        }

    raise AssertionError(f"未知 case kind: {kind}")


def main() -> None:
    spec_path = Path(sys.argv[sys.argv.index("--spec") + 1])
    spec = json.loads(spec_path.read_text("utf-8"))
    out_cases = []
    failures = []
    for idx, c in enumerate(spec["cases"]):
        cid = c.get("id", f"case-{idx}")
        try:
            res = run_case(c)
            res.update({"id": cid, "pass": True})
            out_cases.append(res)
        except Exception as exc:
            failures.append({"id": cid, "pass": False, "error": str(exc)})
            out_cases.append({"id": cid, "pass": False, "error": str(exc)})
    summary = {"allPassed": not failures, "total": len(out_cases), "passed": len(out_cases) - len(failures), "failed": len(failures), "cases": out_cases}
    print(json.dumps(summary, ensure_ascii=False))
    sys.exit(0 if not failures else 1)


if __name__ == "__main__":
    main()
