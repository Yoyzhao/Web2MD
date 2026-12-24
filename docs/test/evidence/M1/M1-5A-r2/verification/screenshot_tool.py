# -*- coding: utf-8 -*-
"""独立无痕 Chrome（每次全新临时 user-data-dir）批量截图落盘工具。

用法：python -B screenshot_tool.py <html文件名或file URL> <输出前缀> <WxH 列表逗号分隔>
不依赖用户日常 Chrome 配置，不使用任何浏览器插件，结束后删除临时 profile 目录。
"""
from __future__ import annotations

import shutil
import subprocess
import sys
import tempfile
from pathlib import Path

CHROME = Path(r"C:\Program Files\Google\Chrome\Application\chrome.exe")
ROOT = Path(r"E:\Desktop\Workspace2\Web2MD").resolve()


def take_shots(url: str, out_prefix: Path, viewports: list[tuple[int, int]]) -> list[Path]:
    out_prefix.parent.mkdir(parents=True, exist_ok=True)
    results = []
    for w, h in viewports:
        tmp_profile = Path(tempfile.mkdtemp(prefix="w2m-proto-chrome-")).resolve()
        assert tmp_profile.name.startswith("w2m-proto-chrome-"), tmp_profile
        out_png = out_prefix.parent / f"{out_prefix.name}-{w}x{h}.png"
        try:
            cmd = [
                str(CHROME),
                "--headless=new",
                "--disable-gpu",
                "--no-first-run",
                "--no-default-browser-check",
                "--disable-extensions",
                "--disable-sync",
                "--hide-scrollbars",
                "--force-prefers-reduced-motion",
                "--run-all-compositor-stages-before-draw",
                "--virtual-time-budget=1800",
                "--force-device-scale-factor=1",
                f"--user-data-dir={tmp_profile}",
                f"--window-size={w},{h}",
                f"--screenshot={out_png}",
                url,
            ]
            p = subprocess.run(cmd, capture_output=True, timeout=45)
            if p.returncode != 0 or not out_png.is_file() or out_png.stat().st_size == 0:
                raise RuntimeError(f"Chrome screenshot failed ({p.returncode}) for {url}: {p.stderr.decode('utf-8', errors='replace')[:300]}")
            results.append(out_png)
            print(f"SAVED {out_png.relative_to(ROOT)} ({out_png.stat().st_size} bytes)")
        finally:
            # 等待 Chrome 退出句柄释放后清理临时 profile
            if tmp_profile.exists():
                shutil.rmtree(tmp_profile, ignore_errors=True)
    return results


if __name__ == "__main__":
    target = sys.argv[1]
    prefix = Path(sys.argv[2])
    if not prefix.is_absolute():
        prefix = ROOT / prefix
    vps = []
    for item in sys.argv[3].split(","):
        w, h = item.lower().split("x")
        vps.append((int(w), int(h)))
    take_shots(target, prefix, vps)
