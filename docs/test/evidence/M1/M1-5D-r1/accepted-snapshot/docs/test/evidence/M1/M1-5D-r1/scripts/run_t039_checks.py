"""T-039 后端 dotenv 一致性、冻结同步、全量质量门控、依赖树与 pip-audit 审计执行脚本。"""

from __future__ import annotations

import hashlib
import json
import os
import re
import shutil
import subprocess
import tempfile
from pathlib import Path

ROOT = Path(__file__).resolve().parents[6]
SERVER = ROOT / "server"
EV = ROOT / "docs" / "test" / "evidence" / "M1" / "M1-5D-r1"
PY = SERVER / ".venv" / "Scripts" / "python.exe"


def run_cmd(argv: list[str], cwd: Path, log_name: str, env: dict[str, str] | None = None, timeout: int = 300) -> int:
    proc = subprocess.run(argv, cwd=str(cwd), capture_output=True, text=True, encoding="utf-8", errors="replace", env=env, timeout=timeout)
    out = (proc.stdout or "") + (proc.stderr or "")
    (EV / log_name).write_text(out + f"\n[exitCode={proc.returncode}]\n", encoding="utf-8")
    print(f"{log_name}: exit={proc.returncode}")
    return int(proc.returncode)


def sha256_file(p: Path) -> str:
    return hashlib.sha256(p.read_bytes()).hexdigest()


def main() -> int:
    EV.mkdir(parents=True, exist_ok=True)
    pyproject_sha_before = sha256_file(SERVER / "pyproject.toml")
    uvlock_sha_before = sha256_file(SERVER / "uv.lock")

    key_re = re.compile(r"^\s*(?:export\s+)?([A-Za-z_][A-Za-z0-9_]*)\s*=")

    def keys(p: Path) -> list[str]:
        out: list[str] = []
        for line in p.read_text(encoding="utf-8").splitlines():
            if line.lstrip().startswith("#"):
                continue
            m = key_re.match(line)
            if m:
                out.append(m.group(1))
        return out

    ex_keys = keys(SERVER / ".env.example")
    dev_keys = keys(SERVER / ".env.dev")
    expected_keys = {
        "W2M_HOST", "W2M_PORT", "W2M_TRUSTED_PROXY_URL", "W2M_TEMP_DIR",
        "W2M_TEMP_TTL_MINUTES", "W2M_IMAGE_CONCURRENCY", "W2M_LOG_LEVEL",
    }
    r_ex_ig = subprocess.run(["git", "check-ignore", "-q", ".env.example"], cwd=str(SERVER))
    r_dev_ig = subprocess.run(["git", "check-ignore", "-q", ".env.dev"], cwd=str(SERVER))

    dotenv_py = (
        "import json; from app.core.config import Settings; "
        "s=Settings(_env_file='.env.dev'); s2=Settings(temp_dir=''); "
        "print(json.dumps({'envDevTempDir':str(s.temp_dir),'blankFallbackTempDir':str(s2.temp_dir),"
        "'equal':str(s.temp_dir)==str(s2.temp_dir),'name':s.temp_dir.name}))"
    )
    dot_env_proc = subprocess.run([str(PY), "-c", dotenv_py], cwd=str(SERVER), capture_output=True, text=True)
    dot_settings = json.loads(dot_env_proc.stdout.strip().splitlines()[-1]) if dot_env_proc.returncode == 0 else {}
    dotenv_report = {
        "exampleKeys": ex_keys,
        "devKeys": dev_keys,
        "keysExactAndEqual": len(ex_keys) == 7 and set(ex_keys) == set(dev_keys) == expected_keys and len(ex_keys) == len(dev_keys),
        "exampleIgnored": r_ex_ig.returncode == 0,
        "devIgnored": r_dev_ig.returncode == 0,
        "settingsFromEnvDev": dot_settings,
        "noCredentialStrings": "user:pass@" not in (SERVER / ".env.example").read_text(encoding="utf-8"),
    }
    dotenv_report["passed"] = (
        dotenv_report["keysExactAndEqual"]
        and dotenv_report["exampleIgnored"] is False
        and dotenv_report["devIgnored"] is True
        and dot_settings.get("equal") is True
        and dot_settings.get("name") == "web2md"
    )
    (EV / "t039-dotenv-check.json").write_text(json.dumps(dotenv_report, ensure_ascii=False, indent=2), encoding="utf-8")
    print("dotenv check passed:", dotenv_report["passed"])

    uv_bin = shutil.which("uv") or "uv"
    uvx_bin = shutil.which("uvx") or "uvx"
    rc_sync = run_cmd([uv_bin, "sync", "--frozen"], SERVER, "t039-uv-sync-frozen.txt")
    pyproject_unchanged = sha256_file(SERVER / "pyproject.toml") == pyproject_sha_before
    uvlock_unchanged = sha256_file(SERVER / "uv.lock") == uvlock_sha_before

    rc_ruff = run_cmd([str(PY), "-m", "ruff", "check", "."], SERVER, "t039-ruff-check.txt")
    rc_mypy = run_cmd([str(PY), "-m", "mypy", "app"], SERVER, "t039-mypy-app.txt")
    rc_pytest = run_cmd([str(PY), "-m", "pytest", "-W", "error::DeprecationWarning"], SERVER, "t039-pytest.txt", timeout=360)

    deps_py = (
        "import importlib.metadata as md, json; "
        "names=sorted((d.metadata['Name'] or '').lower() for d in md.distributions()); "
        "print(json.dumps({'count':len(names),'names':names}))"
    )
    deps_proc = subprocess.run([str(PY), "-c", deps_py], cwd=str(SERVER), capture_output=True, text=True)
    deps_data = json.loads(deps_proc.stdout.strip().splitlines()[-1])
    lock_text = (SERVER / "uv.lock").read_text(encoding="utf-8")
    lock_names = sorted(set(n.lower() for n in re.findall(r'^name = "([^"]+)"', lock_text, flags=re.M)))
    installed_names: list[str] = deps_data["names"]
    canon = lambda s: re.sub(r"[-_.]+", "-", s).lower()  # noqa: E731
    lock_canon = {canon(n) for n in lock_names}
    unexpected_installed = [
        n for n in installed_names if canon(n) not in lock_canon and canon(n) not in ("web2md-server", "pip", "setuptools", "wheel")
    ]
    deps_report = {
        "installedCount": deps_data["count"],
        "lockPackageNamesCount": len(lock_names),
        "cryptographyPresent": "cryptography" in installed_names,
        "pillowPresent": any(n.startswith("pillow") for n in installed_names),
        "unexpectedNotInLock": unexpected_installed,
        "passed": "cryptography" not in installed_names and not any(n.startswith("pillow") for n in installed_names) and not unexpected_installed,
    }
    (EV / "t039-deps-tree.json").write_text(json.dumps(deps_report, ensure_ascii=False, indent=2), encoding="utf-8")
    print("deps check passed:", deps_report["passed"])

    site_packages = str(SERVER / ".venv" / "Lib" / "site-packages")
    rc_audit_all = run_cmd(
        [uvx_bin, "pip-audit==2.10.1", "--path", site_packages], SERVER, "t039-pip-audit-all.txt", timeout=300
    )

    # 生产 --no-dev 隔离环境审计（临时 UV_PROJECT_ENVIRONMENT，结束后清理）
    tmp_prod_parent = Path(tempfile.mkdtemp(prefix="w2m-prod-audit-"))
    tmp_prod_env = tmp_prod_parent / "prod-venv"
    env_prod = dict(os.environ)
    env_prod["UV_PROJECT_ENVIRONMENT"] = str(tmp_prod_env)
    rc_prod_sync = run_cmd(
        [uv_bin, "sync", "--project", str(SERVER), "--no-dev", "--frozen"],
        tmp_prod_parent,
        "t039-uv-sync-prod-no-dev.txt",
        env=env_prod,
        timeout=300,
    )
    prod_site = str(tmp_prod_env / "Lib" / "site-packages")
    rc_audit_prod = run_cmd(
        [uvx_bin, "pip-audit==2.10.1", "--path", prod_site], SERVER, "t039-pip-audit-prod.txt", timeout=300
    )
    shutil.rmtree(tmp_prod_parent, ignore_errors=True)
    prod_temp_removed = not tmp_prod_parent.exists()

    # 再次核对 pyproject/uv.lock 哈希未变
    summary = {
        "dotenvCheckPassed": dotenv_report["passed"],
        "uvSyncFrozenExit": rc_sync,
        "pyprojectUnchanged": pyproject_unchanged,
        "uvLockUnchanged": uvlock_unchanged,
        "ruffExit": rc_ruff,
        "mypyExit": rc_mypy,
        "pytestExit": rc_pytest,
        "depsCheckPassed": deps_report["passed"],
        "pipAuditAllExit": rc_audit_all,
        "prodNoDevSyncExit": rc_prod_sync,
        "pipAuditProdExit": rc_audit_prod,
        "prodTempEnvCleaned": prod_temp_removed,
    }
    summary["allPassed"] = all([
        summary["dotenvCheckPassed"], rc_sync == 0, pyproject_unchanged, uvlock_unchanged,
        rc_ruff == 0, rc_mypy == 0, rc_pytest == 0, summary["depsCheckPassed"],
        rc_audit_all == 0, rc_prod_sync == 0, rc_audit_prod == 0, prod_temp_removed,
    ])
    (EV / "t039-gates-summary.json").write_text(json.dumps(summary, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(json.dumps(summary, ensure_ascii=False, indent=2))
    return 0 if summary["allPassed"] else 1


if __name__ == "__main__":
    raise SystemExit(main())
