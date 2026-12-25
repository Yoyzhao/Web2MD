"""T-007 重验（Vite 8.4.6 升级）与 M1-3-r3 证据一致性核对脚本。

在仓库根目录执行：python docs/test/evidence/M1/M1-3-r3/verification/verify_t007_r3.py
"""
from __future__ import annotations

import hashlib
import json
import re
import subprocess
from pathlib import Path

import yaml

EV_DIR = Path("docs/test/evidence/M1/M1-3-r3")
REPO_ROOT = Path.cwd()

EXPECTED_DEPS = {
    "@codemirror/commands": "6.11.2",
    "@codemirror/lang-html": "6.4.12",
    "@codemirror/lang-markdown": "6.5.3",
    "@codemirror/state": "6.7.6",
    "@codemirror/view": "6.44.4",
    "@mozilla/readability": "0.6.0",
    "@radix-ui/react-checkbox": "1.4.6",
    "@radix-ui/react-dialog": "1.3.6",
    "@radix-ui/react-popover": "1.4.1",
    "@radix-ui/react-radio-group": "1.5.6",
    "@radix-ui/react-select": "2.5.1",
    "@radix-ui/react-tooltip": "1.5.1",
    "dompurify": "3.5.2",
    "fflate": "0.8.4",
    "lucide-react": "1.96.0",
    "markdown-it": "15.2.1",
    "react": "19.3.1",
    "react-dom": "19.3.1",
    "turndown": "7.2.5",
    "turndown-plugin-gfm": "1.0.2",
    "yaml": "2.9.1",
    "zod": "4.6.7",
}
EXPECTED_DEV_DEPS = {
    "@eslint/js": "10.0.1",
    "@tailwindcss/vite": "4.3.5",
    "@types/node": "24.19.5",
    "@types/react": "19.3.4",
    "@types/react-dom": "19.3.0",
    "@types/turndown": "5.0.6",
    "@vitejs/plugin-react": "6.4.0",
    "eslint": "10.17.0",
    "jsdom": "31.3.0",
    "tailwindcss": "4.3.5",
    "typescript": "5.9.3",
    "typescript-eslint": "8.77.0",
    "vite": "8.4.6",
    "vitest": "5.1.2",
}

BASELINE_C_B0_MARKDOWN_SHA256 = "71c9ae100c4948d2894207eadcb78f825335a550936d69b9819ac8d17bea0b87"


def sha256_file(p: Path) -> str:
    return hashlib.sha256(p.read_bytes()).hexdigest()


def git_show_head(rel: str) -> bytes:
    return subprocess.run(
        ["git", "show", f"HEAD:{rel}"], check=True, capture_output=True
    ).stdout


def split_lock_docs(text: str) -> list[str]:
    return re.split(r"(?m)^---\s*$", text)


def main() -> int:
    checks: dict[str, bool] = {}
    details: dict[str, object] = {}

    pkg = json.loads(Path("web/package.json").read_text(encoding="utf-8"))
    deps = pkg["dependencies"]
    dev_deps = pkg["devDependencies"]
    checks["deps_exact_22_match"] = deps == EXPECTED_DEPS
    checks["dev_deps_exact_14_match"] = dev_deps == EXPECTED_DEV_DEPS
    checks["no_caret_or_tilde_ranges"] = all(
        not v.startswith(("^", "~")) for v in {**deps, **dev_deps}.values()
    )
    checks["engines_node_gte_22_22_2"] = pkg.get("engines", {}).get("node") == ">=22.22.2"
    checks["package_manager_pnpm_12_23_0"] = pkg.get("packageManager") == "pnpm@12.23.0"
    checks["forbidden_packages_absent"] = (
        "@types/dompurify" not in dev_deps
        and "@types/markdown-it" not in dev_deps
        and "codemirror" not in deps
        and "jsdom" not in deps
    )
    checks["typescript_kept_5_9_3"] = dev_deps.get("typescript") == "5.9.3"

    ws_text = Path("web/pnpm-workspace.yaml").read_text(encoding="utf-8")
    ws = yaml.safe_load(ws_text)
    def git_unchanged(rel: str) -> bool:
        return subprocess.run(["git", "diff", "--quiet", "HEAD", "--", rel]).returncode == 0

    checks["pnpm_workspace_unchanged_vs_head"] = git_unchanged("web/pnpm-workspace.yaml")
    checks["minimum_release_age_1440_no_exclude"] = (
        ws.get("minimumReleaseAge") == 1440 and "minimumReleaseAgeExclude" not in ws
    )
    checks["allow_builds_only_esbuild_true"] = ws.get("allowBuilds") == {"esbuild": True}

    for f in ["web/vite.config.ts", "web/tsconfig.json", "web/eslint.config.mjs"]:
        checks[f"{f}_unchanged_vs_head"] = git_unchanged(f)

    lock_new_text = Path("web/pnpm-lock.yaml").read_text(encoding="utf-8")
    lock_old_text = git_show_head("web/pnpm-lock.yaml").decode("utf-8")
    new_docs = [d for d in yaml.safe_load_all(lock_new_text) if isinstance(d, dict)]
    old_docs = [d for d in yaml.safe_load_all(lock_old_text) if isinstance(d, dict)]
    new_proj = next(d for d in new_docs if "settings" in d and "importers" in d)
    old_proj = next(d for d in old_docs if "settings" in d and "importers" in d)
    new_pkgs = new_proj.get("packages") or {}
    old_pkgs = old_proj.get("packages") or {}
    new_importers = (new_proj.get("importers") or {}).get(".") or {}

    rolldown_versions = sorted(
        {k.split("@")[1].split("(")[0] for k in new_pkgs if k.startswith("rolldown@")}
    )
    esbuild_pkgs_new = sum(1 for k in new_pkgs if re.match(r"^esbuild@[0-9]", k))
    esbuild_pkgs_old = sum(1 for k in old_pkgs if re.match(r"^esbuild@[0-9]", k))
    babel_pkgs_new = sum(1 for k in new_pkgs if "babel" in k.lower())
    babel_pkgs_old = sum(1 for k in old_pkgs if "babel" in k.lower())

    details["lockGraph"] = {
        "yamlDocumentCountNew": len(new_docs),
        "yamlDocumentCountOld": len(old_docs),
        "projectPackagesCountNew": len(new_pkgs),
        "projectPackagesCountOld": len(old_pkgs),
        "projectPackageDelta": len(new_pkgs) - len(old_pkgs),
        "rolldownVersionsResolved": rolldown_versions,
        "esbuildProjectEntriesNew": esbuild_pkgs_new,
        "esbuildProjectEntriesOld": esbuild_pkgs_old,
        "babelRelatedProjectEntriesNew": babel_pkgs_new,
        "babelRelatedProjectEntriesOld": babel_pkgs_old,
    }
    checks["rolldown_resolved_1_6_0"] = rolldown_versions == ["1.6.0"]
    checks["project_package_count_reduced"] = len(new_pkgs) < len(old_pkgs)

    importer_lock_ok = True
    for grp_name, expected in (("dependencies", EXPECTED_DEPS), ("devDependencies", EXPECTED_DEV_DEPS)):
        grp = new_importers.get(grp_name) or {}
        if set(grp.keys()) != set(expected.keys()):
            importer_lock_ok = False
        for name, ver in expected.items():
            entry = grp.get(name) or {}
            if entry.get("specifier") != ver or not str(entry.get("version", "")).startswith(ver):
                importer_lock_ok = False
    checks["lockfile_importers_specifiers_and_versions_match"] = importer_lock_ok

    gate_results = json.loads((EV_DIR / "gate-results.json").read_text(encoding="utf-8-sig"))
    checks["all_11_gate_commands_exit_zero"] = gate_results.get("allExitZero") is True and len(gate_results.get("gates", {})) == 11
    vitest_log = (EV_DIR / "gates" / "vitest.log").read_text(encoding="utf-8-sig")
    checks["vitest_147_passed"] = "Tests  147 passed (147)" in vitest_log or "Tests  147 passed" in re.sub(r"\x1b\[[0-9;]*m", "", vitest_log)

    neg_log = (EV_DIR / "t007-negative-eslint.log").read_text(encoding="utf-8")
    checks["negative_eslint_probes_blocked_and_cleaned"] = (
        "actual exit 1" in neg_log
        and "no-restricted-imports" in neg_log
        and "no-restricted-syntax" in neg_log
        and not list(Path("web/src").rglob("*__t007*probe*"))
    )

    audit_log = (EV_DIR / "gates" / "pnpm-audit.log").read_text(encoding="utf-8-sig")
    checks["official_registry_audit_zero_vulnerabilities"] = "No known vulnerabilities found" in audit_log

    frozen_log = (EV_DIR / "gates" / "install-frozen.log").read_text(encoding="utf-8-sig")
    details["frozenInstallLogTail"] = frozen_log.strip().splitlines()[-4:]

    dist = json.loads((EV_DIR / "dist-stats.json").read_text(encoding="utf-8-sig"))
    entry_css_gzip = sum(f["gzip"] for f in dist["files"] if f["rel"].endswith(".css"))
    jsdom_class_bundled = any(
        f["rel"].endswith(".js") and "class JSDOM" in (Path("web/dist") / f["rel"]).read_text(encoding="utf-8", errors="ignore")
        for f in dist["files"]
    )
    checks["dist_manifest_and_lazy_chunks_present"] = dist["manifestEntries"] == 7 and dist["dynamicChunkCount"] == 5
    checks["dist_zero_external_cdn_in_html"] = dist["htmlExternalRefs"] == []
    checks["jsdom_constructor_not_bundled"] = not jsdom_class_bundled
    checks["entry_gzip_within_800kb_budget_and_smaller_than_baseline"] = (
        dist["entryGzipBytes"] < 800 * 1024 and dist["entryGzipBytes"] < 267825
    )
    details["dist"] = {
        "entryRawBytes": dist["entryRawBytes"],
        "entryGzipBytes": dist["entryGzipBytes"],
        "baselineVite738EntryGzipBytes": 267825,
        "entryCssGzipBytesSeparate": entry_css_gzip,
        "totalGzipBytes": dist["totalGzip"],
        "baselineVite738TotalGzipBytes": 464724,
        "dynamicChunkCount": dist["dynamicChunkCount"],
        "dynamicGzipBytes": dist["dynamicGzipBytes"],
        "htmlExternalRefsCount": len(dist["htmlExternalRefs"]),
        "readabilityInternalPropJSDOMParserOnly": not jsdom_class_bundled,
    }

    browser_summary: dict[str, object] = {}
    for mode in ("dev", "preview"):
        b = json.loads((EV_DIR / f"browser-{mode}.json").read_text(encoding="utf-8"))
        md_sha = hashlib.sha256(b["checks"]["pasteMarkdown"]["text"].encode("utf-8")).hexdigest()
        c = dict(b["checks"])
        c.pop("pasteMarkdown", None)
        c.pop("hasCheckbox", None)
        checks[f"browser_{mode}_all_non_checkbox_checks_true"] = all(bool(v) for v in c.values()) and b["checks"]["pasteMarkdown"]["ok"] is True
        checks[f"browser_{mode}_markdown_identical_to_vite738_baseline"] = md_sha == BASELINE_C_B0_MARKDOWN_SHA256
        browser_summary[mode] = {
            "hasCheckboxProbeField": b["checks"]["hasCheckbox"],
            "markdownSha256": md_sha,
            "allOtherChecksTrue": all(bool(v) for v in c.values()),
        }

    b5180 = json.loads((EV_DIR / "browser-running-5180.json").read_text(encoding="utf-8"))
    st5180 = json.loads((EV_DIR / "dev-server-5180-status.json").read_text(encoding="utf-8"))
    checks["running_5180_core_functional_passed"] = b5180.get("coreFunctionalPassed") is True
    checks["running_5180_markdown_identical_to_vite738_baseline"] = (
        b5180.get("markdownTextSha256") == BASELINE_C_B0_MARKDOWN_SHA256
    )
    checks["running_5180_serves_vite_8_4_6"] = (
        "vite@8.4.6_" in st5180.get("servedClientImportPath", "")
        and st5180.get("servedClientDiffOnlyViteDefineAndImportRewrite") is True
    )

    details["browser"] = {
        **browser_summary,
        "running5180": {
            "coreFunctionalPassed": b5180.get("coreFunctionalPassed"),
            "markdownSha256": b5180.get("markdownTextSha256"),
            "markdownIdenticalToVite738Baseline": b5180.get("markdownTextSha256") == BASELINE_C_B0_MARKDOWN_SHA256,
            "hasCheckboxSyntaxFalseNote": "探针 HTML 的 checkbox 带 disabled 属性，转换输出为普通列表文本（-   已完成事项甲），与 Vite 7.3.8 基线逐字节一致，非本次升级回归；保留为既有行为观察（仅建议域，不在本轮改代码）。",
        },
        "hasCheckboxBaselineExplanation": "Vite 7.3.8 隔离基线 C-B0 同样输出 -   已完成事项甲 / -   待办事项乙 且无 [x]（pasteMarkdown 全文 369 字符、SHA256 相同），证实为既有流水线输出行为而非升级引入回归。",
    }

    # 附带记录 Node/pnpm 路径事实（非阻断说明）
    details["nodePnpmFacts"] = {
        "directPnpmExePath": r"D:\.nodejs\pnpm.exe",
        "directPnpmExeBundledNodeVersion": "v22.14.0",
        "directPnpmExecNodeUnderNode24Path": "v22.14.0（实测 pnpm --dir web exec node -v 仍为 v22.14.0，缺少 createZstdDecompress）",
        "corepackPnpmUnderNode24": "D:\\nvm\\v24.22.3\\node.exe D:\\nvm\\v24.22.3\\node_modules\\corepack\\dist\\corepack.js pnpm ... → 子进程 node 为 v24.22.3（zstd=function）",
    }

    all_passed = all(bool(v) for v in checks.values())
    out = {
        "recordId": "M1-3-r3",
        "taskId": "T-007",
        "chgId": "CHG-20261225-01",
        "allChecksPassed": all_passed,
        "checks": checks,
        "details": details,
        "filesSha256": {
            "web/package.json": sha256_file(Path("web/package.json")),
            "web/pnpm-lock.yaml": sha256_file(Path("web/pnpm-lock.yaml")),
            "web/pnpm-workspace.yaml": sha256_file(Path("web/pnpm-workspace.yaml")),
        },
    }
    (EV_DIR / "t007-r3-verification.json").write_text(
        json.dumps(out, ensure_ascii=False, indent=2), encoding="utf-8"
    )
    print(json.dumps({"allChecksPassed": all_passed, "failed": [k for k, v in checks.items() if not v], "lockGraph": details["lockGraph"], "dist": details["dist"]}, ensure_ascii=False, indent=2))
    return 0 if all_passed else 1


if __name__ == "__main__":
    raise SystemExit(main())
