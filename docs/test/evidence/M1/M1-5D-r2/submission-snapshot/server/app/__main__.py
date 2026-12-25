"""Web2MD 后端标准启动入口：在 `server/` 目录执行 `uv run --locked python -m app`。

优先级：显式 CLI `--host`/`--port` > `W2M_HOST`/`W2M_PORT`（OS 环境变量 > `--env-file` dotenv）
> 默认 `127.0.0.1`/`18080`。
原生 `uvicorn` CLI 会在导入应用前自行固定 `--host`/`--port`（默认 8000），因此由本入口在 uvicorn Config 构造前完成解析。
"""

from __future__ import annotations

import argparse
import sys
from pathlib import Path

import uvicorn
from pydantic import ValidationError

from app.core.config import Settings, resolve_listen_address, warn_non_loopback_host


def build_parser() -> argparse.ArgumentParser:
    parser = argparse.ArgumentParser(
        prog="python -m app",
        description="Web2MD 后端标准启动入口（默认按 Settings 监听 127.0.0.1:18080，不自动递增端口）",
    )
    parser.add_argument("--host", type=str, default=None, help="监听地址（未传时取 W2M_HOST，默认 127.0.0.1）")
    parser.add_argument(
        "--port",
        type=int,
        default=None,
        help="监听端口 1024–65535（未传时取 W2M_PORT，默认 18080）",
    )
    parser.add_argument(
        "--env-file",
        type=str,
        default=None,
        help="dotenv 文件路径（如 .env.dev；显式指定才加载，文件不存在则拒绝启动）",
    )
    parser.add_argument("--reload", action="store_true", help="开启 watchfiles 热重载（开发调试用）")
    parser.add_argument("--reload-dir", action="append", default=None, help="热重载监听目录（可重复传入）")
    return parser


def main(argv: list[str] | None = None) -> int:
    args = build_parser().parse_args(argv)
    env_file: str | None = args.env_file
    if env_file is not None and not Path(env_file).is_file():
        print(f"指定的 --env-file 不存在或不是文件：{env_file}", file=sys.stderr)
        return 2

    try:
        # pydantic-settings 的 _env_file 属于 dunder 运行参数，未包含在 BaseSettings 类型重载签名中
        settings = Settings(_env_file=env_file)  # type: ignore[call-arg]
        host, port = resolve_listen_address(settings, cli_host=args.host, cli_port=args.port)
    except ValidationError as exc:
        print(f"环境/配置校验失败，服务未启动：\n{exc}", file=sys.stderr)
        return 2
    except ValueError as exc:
        print(f"监听参数无效，服务未启动：{exc}", file=sys.stderr)
        return 2

    warn_non_loopback_host(host)
    uvicorn.run(
        "app.main:app",
        host=host,
        port=port,
        reload=bool(args.reload),
        reload_dirs=args.reload_dir,
        env_file=env_file,
        log_level=settings.log_level.lower(),
    )
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
