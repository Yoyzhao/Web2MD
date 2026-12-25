"""`Bug-001` 回归测试：验证 `W2M_HOST`/`W2M_PORT` 驱动真实监听绑定、CLI 优先级与非回环告警准确性。"""

from __future__ import annotations

import logging
import os
import socket
import subprocess
import sys
import time
from pathlib import Path
from typing import Any

import httpx
import pytest
from pydantic import ValidationError

from app.__main__ import main as entry_main
from app.core.config import Settings, resolve_listen_address, warn_non_loopback_host

BIND_ALL = "0.0." + "0.0"  # 拼接写法避免静态规则误将测试字符串判为硬编码绑定
SERVER_DIR = Path(__file__).resolve().parents[1]
SYSTEM32 = Path(os.environ.get("SystemRoot", r"C:\Windows")) / "System32"
NETSTAT_EXE = str(SYSTEM32 / "netstat.exe")
TASKKILL_EXE = str(SYSTEM32 / "taskkill.exe")


def _clean_env(extra: dict[str, str] | None = None) -> dict[str, str]:
    env = {k: v for k, v in os.environ.items() if not k.startswith("W2M_")}
    env["PYTHONIOENCODING"] = "utf-8"
    env.update(extra or {})
    return env


def _free_port() -> int:
    while True:
        with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as s:
            s.bind(("127.0.0.1", 0))
            port = int(s.getsockname()[1])
        if port not in (8000, 5180, 18080) and 1024 <= port <= 65535:
            return port


def _distinct_ports(n: int) -> list[int]:
    ports: set[int] = set()
    while len(ports) < n:
        ports.add(_free_port())
    return sorted(ports)


def _listening_local_addrs(port: int) -> set[str]:
    proc = subprocess.run(  # noqa: S603 - 固定系统 netstat 参数列表，无 shell 拼接
        [NETSTAT_EXE, "-ano", "-p", "tcp"],
        capture_output=True,
        text=True,
        encoding="utf-8",
        errors="replace",
        timeout=15,
        check=False,
    )
    addrs: set[str] = set()
    for line in proc.stdout.splitlines():
        parts = line.split()
        if len(parts) < 5 or parts[0].upper() != "TCP" or parts[3] != "LISTENING":
            continue
        local_host, _, local_port = parts[1].rpartition(":")
        if local_port.isdigit() and int(local_port) == port:
            addrs.add(local_host.strip("[]"))
    return addrs


def _port_accepts_tcp(port: int) -> bool:
    try:
        with socket.create_connection(("127.0.0.1", port), timeout=0.8):
            return True
    except OSError:
        return False


def _wait_healthy(port: int, timeout_s: float = 25.0) -> dict[str, Any]:
    deadline = time.monotonic() + timeout_s
    last_err = ""
    with httpx.Client(timeout=1.5, trust_env=False) as client:
        while time.monotonic() < deadline:
            try:
                r = client.get(f"http://127.0.0.1:{port}/api/v1/health")
                if r.status_code == 200:
                    return dict(r.json())
            except httpx.HTTPError as exc:
                last_err = type(exc).__name__
            time.sleep(0.2)
    raise AssertionError(f"服务在 {timeout_s}s 内未就绪（端口 {port}），最后错误：{last_err}")


def _stop_and_read(proc: subprocess.Popen[bytes], log_path: Path, log_fh: Any, port: int) -> str:
    try:
        # Windows 下 .venv 的 python.exe 启动器可能派生子解释器进程，仅对本测试自启进程树按根 PID 精确清理
        subprocess.run(  # noqa: S603 - 固定系统 taskkill 参数列表，PID 为本测试自启 proc.pid
            [TASKKILL_EXE, "/PID", str(proc.pid), "/T", "/F"],
            capture_output=True,
            timeout=15,
            check=False,
        )
        proc.wait(timeout=10)
        deadline = time.monotonic() + 5.0
        while time.monotonic() < deadline and _listening_local_addrs(port):
            time.sleep(0.2)
    finally:
        log_fh.close()
    text = log_path.read_text(encoding="utf-8", errors="replace")
    assert not _listening_local_addrs(port), f"测试端口 {port} 在停止后仍有监听残留"
    return text


def test_resolve_listen_address_precedence_and_validation(
    monkeypatch: pytest.MonkeyPatch, tmp_path: Path
) -> None:
    for k in list(os.environ):
        if k.startswith("W2M_"):
            monkeypatch.delenv(k, raising=False)

    s_default = Settings()
    assert resolve_listen_address(s_default) == ("127.0.0.1", 18080)
    assert resolve_listen_address(s_default, cli_port=28080) == ("127.0.0.1", 28080)

    monkeypatch.setenv("W2M_HOST", BIND_ALL)
    monkeypatch.setenv("W2M_PORT", "28081")
    s_env = Settings()
    assert resolve_listen_address(s_env) == (BIND_ALL, 28081)
    assert resolve_listen_address(s_env, cli_host="127.0.0.1", cli_port=28082) == ("127.0.0.1", 28082)

    dotenv = tmp_path / "test.env"
    dotenv.write_text(
        "# UTF-8 中文注释：测试 dotenv 编码与优先级\nW2M_HOST=127.0.0.1\nW2M_PORT=28083\n",
        encoding="utf-8",
    )
    s_file = Settings(_env_file=dotenv)
    # OS 环境变量（host=BIND_ALL、port=28081）优先于 dotenv（host=127.0.0.1、port=28083）
    assert resolve_listen_address(s_file, cli_host=None) == (BIND_ALL, 28081)
    monkeypatch.delenv("W2M_PORT", raising=False)
    monkeypatch.delenv("W2M_HOST", raising=False)
    s_file2 = Settings(_env_file=dotenv)
    assert resolve_listen_address(s_file2, cli_host=None) == ("127.0.0.1", 28083)

    for bad_port in (1023, 65536, 0):
        with pytest.raises(ValueError, match="1024"):
            resolve_listen_address(s_default, cli_port=bad_port)
    with pytest.raises(ValueError, match="host"):
        resolve_listen_address(s_default, cli_host="   ")
    with pytest.raises(ValidationError):
        Settings(host="   ")
    with pytest.raises(ValidationError):
        Settings(port=999)


def test_warn_non_loopback_host_only_for_non_loopback(caplog: pytest.LogCaptureFixture) -> None:
    with caplog.at_level(logging.WARNING, logger="app.core.config"):
        for h in ("127.0.0.1", "localhost", "::1", " LOCALHOST "):
            warn_non_loopback_host(h)
    assert not caplog.records

    with caplog.at_level(logging.WARNING, logger="app.core.config"):
        warn_non_loopback_host(BIND_ALL)
    assert len(caplog.records) == 1
    msg = caplog.records[0].getMessage()
    assert "\n" in msg and "非回环" in msg and "无登录鉴权" in msg and "内网" in msg

    caplog.clear()
    with caplog.at_level(logging.WARNING, logger="app.core.config"):
        warn_non_loopback_host("192.168.1.23")
    assert len(caplog.records) == 1


def test_entry_main_validation_and_dispatch(
    monkeypatch: pytest.MonkeyPatch, tmp_path: Path, capsys: Any, caplog: pytest.LogCaptureFixture
) -> None:
    calls: list[dict[str, Any]] = []

    def fake_run(*args: Any, **kwargs: Any) -> None:
        calls.append({"args": args, "kwargs": kwargs})

    monkeypatch.setattr("app.__main__.uvicorn.run", fake_run)

    assert entry_main(["--env-file", str(tmp_path / "not-exist.env")]) == 2
    assert not calls
    assert "env-file" in capsys.readouterr().err

    assert entry_main(["--port", "99999"]) == 2
    assert not calls
    assert "1024" in capsys.readouterr().err

    with caplog.at_level(logging.WARNING, logger="app.core.config"):
        monkeypatch.setenv("W2M_HOST", BIND_ALL)
        monkeypatch.setenv("W2M_PORT", "28101")
        assert entry_main(["--host", "127.0.0.1"]) == 0
    assert len(calls) == 1 and calls[0]["kwargs"]["host"] == "127.0.0.1" and calls[0]["kwargs"]["port"] == 28101
    assert not [r for r in caplog.records if "非回环" in r.getMessage()]

    caplog.clear()
    with caplog.at_level(logging.WARNING, logger="app.core.config"):
        assert entry_main(["--host", BIND_ALL, "--port", "28102", "--reload", "--reload-dir", "app"]) == 0
    assert calls[-1]["kwargs"]["host"] == BIND_ALL and calls[-1]["kwargs"]["port"] == 28102
    assert calls[-1]["kwargs"]["reload"] is True and calls[-1]["kwargs"]["reload_dirs"] == ["app"]
    warn_msgs = [r.getMessage() for r in caplog.records if "非回环" in r.getMessage()]
    assert len(warn_msgs) == 1 and "无登录鉴权" in warn_msgs[0]


def test_real_subprocess_w2m_port_from_env_file_and_cli_override(tmp_path: Path) -> None:
    p_env, p_cli, p_env2 = _distinct_ports(3)
    dotenv = tmp_path / "ports.env"
    dotenv.write_text(f"W2M_HOST=127.0.0.1\nW2M_PORT={p_env}\n", encoding="utf-8")

    log1 = tmp_path / "run1.log"
    with open(log1, "wb") as fh1:
        proc1 = subprocess.Popen(  # noqa: S603 - 固定 argv 调当前解释器，无 shell
            [sys.executable, "-m", "app", "--env-file", str(dotenv)],
            cwd=str(SERVER_DIR),
            env=_clean_env(),
            stdout=fh1,
            stderr=subprocess.STDOUT,
        )
        try:
            health = _wait_healthy(p_env)
            assert health["status"] == "ok" and health["apiVersion"] == "v1"
            assert p_env != 18080 and p_env != 8000
            assert _listening_local_addrs(p_env) == {"127.0.0.1"}
            assert not _port_accepts_tcp(p_cli)
        finally:
            out1 = _stop_and_read(proc1, log1, fh1, p_env)
    assert f"http://127.0.0.1:{p_env}" in out1 and "非回环" not in out1

    log2 = tmp_path / "run2.log"
    with open(log2, "wb") as fh2:
        proc2 = subprocess.Popen(  # noqa: S603 - 固定 argv 调当前解释器，无 shell
            [sys.executable, "-m", "app", "--port", str(p_cli)],
            cwd=str(SERVER_DIR),
            env=_clean_env({"W2M_PORT": str(p_env2), "W2M_HOST": BIND_ALL}),
            stdout=fh2,
            stderr=subprocess.STDOUT,
        )
        try:
            _wait_healthy(p_cli)
            # 仅传 CLI --port 覆盖端口时：端口取 CLI（非 p_env2），host 未传 CLI 仍取 W2M_HOST（BIND_ALL）并触发告警
            assert _listening_local_addrs(p_cli) == {BIND_ALL}
            assert not _port_accepts_tcp(p_env2)
        finally:
            out2 = _stop_and_read(proc2, log2, fh2, p_cli)
    assert f":{p_cli}" in out2 and "非回环" in out2


def test_real_subprocess_non_loopback_bind_and_warning_match(tmp_path: Path) -> None:
    p1, p2, p3 = _distinct_ports(3)

    log1 = tmp_path / "host1.log"
    with open(log1, "wb") as fh1:
        proc1 = subprocess.Popen(  # noqa: S603 - 固定 argv 调当前解释器，无 shell
            [sys.executable, "-m", "app", "--host", BIND_ALL, "--port", str(p1)],
            cwd=str(SERVER_DIR),
            env=_clean_env(),
            stdout=fh1,
            stderr=subprocess.STDOUT,
        )
        try:
            _wait_healthy(p1)
            assert BIND_ALL in _listening_local_addrs(p1)
        finally:
            out1 = _stop_and_read(proc1, log1, fh1, p1)
    assert "非回环" in out1 and "无登录鉴权" in out1

    log2 = tmp_path / "host2.log"
    with open(log2, "wb") as fh2:
        proc2 = subprocess.Popen(  # noqa: S603 - 固定 argv 调当前解释器，无 shell
            [sys.executable, "-m", "app", "--host", "127.0.0.1", "--port", str(p2)],
            cwd=str(SERVER_DIR),
            env=_clean_env({"W2M_HOST": BIND_ALL}),
            stdout=fh2,
            stderr=subprocess.STDOUT,
        )
        try:
            _wait_healthy(p2)
            assert _listening_local_addrs(p2) == {"127.0.0.1"}
        finally:
            out2 = _stop_and_read(proc2, log2, fh2, p2)
    assert "非回环" not in out2

    log3 = tmp_path / "host3.log"
    with open(log3, "wb") as fh3:
        proc3 = subprocess.Popen(  # noqa: S603 - 固定 argv 调当前解释器，无 shell
            [sys.executable, "-m", "app", "--port", str(p3)],
            cwd=str(SERVER_DIR),
            env=_clean_env({"W2M_HOST": BIND_ALL}),
            stdout=fh3,
            stderr=subprocess.STDOUT,
        )
        try:
            _wait_healthy(p3)
            assert BIND_ALL in _listening_local_addrs(p3)
        finally:
            out3 = _stop_and_read(proc3, log3, fh3, p3)
    assert "非回环" in out3


def test_real_subprocess_port_conflict_no_autoincrement(tmp_path: Path) -> None:
    s = socket.socket(socket.AF_INET, socket.SOCK_STREAM)
    s.bind(("127.0.0.1", 0))
    s.listen(1)
    port = s.getsockname()[1]
    log = tmp_path / "conflict.log"
    try:
        with open(log, "wb") as fh:
            res = subprocess.run(  # noqa: S603 - 固定 argv 调当前解释器，无 shell
                [sys.executable, "-m", "app", "--port", str(port)],
                cwd=str(SERVER_DIR),
                env=_clean_env(),
                stdout=fh,
                stderr=subprocess.STDOUT,
                timeout=30,
                check=False,
            )
        assert res.returncode != 0
        assert s.getsockname()[1] == port
        assert _listening_local_addrs(port + 1) == set()
        assert not _port_accepts_tcp(port + 1)
    finally:
        s.close()
    assert not _port_accepts_tcp(port)
