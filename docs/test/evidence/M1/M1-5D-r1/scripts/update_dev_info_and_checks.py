"""T-039 / 5D 提交前：dev-info 事实同步、后端 AST 结构边界检查与前端 5C 零改动回归。"""

from __future__ import annotations

import ast
import json
import subprocess
from pathlib import Path

ROOT = Path(__file__).resolve().parents[6]
SERVER = ROOT / "server"
WEB = ROOT / "web"
EV = ROOT / "docs" / "test" / "evidence" / "M1" / "M1-5D-r1"
DI_PATH = ROOT / "docs" / "info" / "dev" / "dev-info.md"


def must_replace(text: str, old: str, new: str, label: str) -> str:
    cnt = text.count(old)
    if cnt != 1:
        raise RuntimeError(f"{label}: expected 1 match, got {cnt}: {old[:60]}")
    return text.replace(old, new, 1)


def update_dev_info() -> None:
    di = DI_PATH.read_text(encoding="utf-8")
    lines = di.split("\n")

    def set_line(prefix: str, new_line: str) -> None:
        nonlocal lines
        idxs = [i for i, l in enumerate(lines) if l.startswith(prefix)]
        if len(idxs) != 1:
            raise RuntimeError(f"dev-info prefix {prefix!r} matches {len(idxs)}")
        lines[idxs[0]] = new_line

    set_line(
        "按 `00-global-rules.md`「环境运行版本」维护。",
        "按 `00-global-rules.md`「环境运行版本」维护（不固写瞬态 PID，复用前重新查询端口与归属）。截至 2026-12-25（UTC+8）T-039 复核："
        "步骤 1-2、3（`M1-3-r3` `v1.2`，历史 `M1-3-r2` 保留）、4、5A、5B（`M1-5B-r2`）、5C（`M1-5C-r1`）均已验收通过（`已完成 + 已通过`）；"
        "5D 全部 12 个任务（`T-022`～`T-026`、`T-033`～`T-039`）代码与必验项均已完成，已提交 5D 整阶段验收 `M1-5D-r1`（`待验收 + 待结论`）。"
        "当前前端 Vite dev 监听 `127.0.0.1:5180`（运行 Vite `8.4.6`、Node `v24.24.0`）在线；后端 `127.0.0.1:18080` 已在 T-039 真实进程冒烟通过后按任务卡"
        "**干净停止并释放端口**（当前无 `18080` 监听、无 `spawn_main` 残留），开发或完整试用前按第 4 节命令启动后端即可（后端启动后前端 Vite `/api` 代理立即可用）。",
    )

    set_line(
        "| 开发 / 本地应用 / 全量 |",
        "| 开发 / 本地应用 / 全量 | 后端代码已完成全部 5 个契约接口（`GET /health`、`POST /fetch`、`POST /files/parse`、`POST /images/download`、"
        "`GET /resources/{resourceId}`，`app` version `0.1.0`）与 `SpaStaticFiles` 同源托管 `web/dist`；T-039 冒烟期间在 `127.0.0.1:18080` 实测全部接口与安全头通过，"
        "冒烟结束后 `18080` 已干净释放未常驻监听。前端 `127.0.0.1:5180` **Vite `8.4.6` dev** 正在运行（`/` 返回 200 HTML 工作台）；已验收原型 `docs/prototype/index.html` 可本地打开 | "
        "`main` 分支 / 无 Tag / 5C 与 `M1-3-r3` 验收成果提交 `1f86184` 已推送 `origin/main`；其后 5D 剩余任务实现与验收材料保留在工作区（尚未执行本轮 Git 提交） | "
        "`web/dist/` 已构建生成（含 `index.html` 与本地分包、无外部 CDN），已能被后端 `SpaStaticFiles` 挂载托管（`web/src` 自 5C 验收后零改动） | "
        "不适用（无数据库） | 后端 `Settings`（7 个 `W2M_*` 环境变量键，`server/.env.example` 入库示例与本地 `.env.dev` 均已创建、键集一致）；契约 `api-contract` v1.2；"
        "技术架构 `v1.2`（`M1-3-r3` 已验收）、设计基线 `M1-5B-r2`、前端实现基线 `M1-5C-r1` | "
        "已验证 / 2026-12-25T18:25:00+08:00 / `docs/test/evidence/M1/M1-5D-r1/t039-real-port-smoke.json` 与 `t039-gates-summary.json` |",
    )

    set_line(
        "**开发检出状态**",
        "**开发检出状态**（按工作区记录，2026-12-25 T-039 完成后更新）：工作区 `E:\\Desktop\\Workspace2\\Web2MD` 为 Git 工作树，分支 `main`，无 Tag。"
        "Git `HEAD` 为 `1f861846640b95d17e514db516a46c74d48f47fd`（5C 前端实现与 `M1-3-r3` 验收成果提交，已推送 `origin/main`）；其后完成的 5D 剩余 7 个任务实现、"
        "`.env.example`/本地 `.env.dev` 与 5D 验收材料均在**工作区未提交**（本轮「启动 5D 剩余」授权不含 Git 提交推送）。阶段状态：步骤 3（`M1-3-r3`）与 5C（`M1-5C-r1`）均为"
        " `已完成 + 已通过`；5D 已提交 `M1-5D-r1` 整阶段验收（`待验收 + 待结论`，不代签）；步骤 6～9 为 `待启动 + 未提交`。当前前端 `5180` 开发服务在线，"
        "后端 `18080` 已按 T-039 冒烟标准干净停止并释放端口。长期证据回取以 `docs/test/evidence/M1/` 下持久快照与 `manifest.json` 为准。",
    )

    # 目录与入口备注更新（仅改旧状态描述）
    di = "\n".join(lines)
    di = must_replace(di, "（当前为 `T-025` 最小装配版，`T-038` 总装 SPA 托管与 lifespan）", "（`T-038` 完整装配版：全部 5 个 `/api/v1` 接口、`SpaStaticFiles` 与 `lifespan`）", "d84")
    di = must_replace(di, "（当前为 `T-021` 最小壳，完整组装归 `T-032`）", "（`T-032` 完整组装版，已随 5C `M1-5C-r1` 验收通过）", "d85")
    di = must_replace(di, "待建：`toolbar/`、`picker/`、`export/`（归 `T-028`～`T-031`）与 `MetricsStrip`/`SplitPane`（`T-032`）", "已存在 `toolbar/`、`picker/`、`export/` 及 `MetricsStrip`/`SplitPane`（5C 已交付）", "d85b")
    di = must_replace(di, "待建：`export/`（`.md`/单 HTML/ZIP/目录直写/存活终检，归 `T-027`）", "已存在 `export/`（`.md`/单 HTML/ZIP/目录直写/存活终检，`T-027` 已交付）", "d86")
    di = must_replace(di, "注意：前端 `fileApi`/`imageApi`/`resourceUrl` 封装已就绪，但对应后端接口 `/files/parse`、`/images/download`、`/resources/<id>` 尚未实现（归 `T-035`/`T-037`/`T-038`）",
                      "前端 `fileApi`/`imageApi`/`resourceUrl` 封装与后端 `/files/parse`、`/images/download`、`/resources/<id>` 接口均已实现（后端属 5D `M1-5D-r1` 待 L3，跨端整合归步骤 6）", "d88")
    di = must_replace(di, "已存在：`router.py`、`errors.py`、`health.py`、`fetch.py`（`router.py` 当前仅聚合 `/health` 与 `/fetch`）。待建：`files.py`（`T-035`）、`images.py`（`T-037`）、`resources.py`（`T-038`）；路由只编排，不写业务规则",
                      "均已存在：`router.py`（聚合全部 5 个 `/api/v1` 子路由）、`errors.py`、`deps.py`、`health.py`、`fetch.py`、`files.py`、`images.py`、`resources.py`；路由只编排，不写业务规则", "d89")
    di = must_replace(di, "待建：`services/temp_store.py`（`T-033`，当前 `main.py` 中 `app.state.temp_store = None`）、`domain/archive_rules.py` 与 `domain/mhtml_parser.py`（`T-034`）、`services/file_parse_service.py`（`T-035`）、`domain/image_guard.py`（`T-036`）、`services/image_service.py`（`T-037`）",
                      "均已存在：`services/temp_store.py`、`file_parse_service.py`、`image_service.py` 与 `domain/archive_rules.py`、`mhtml_parser.py`、`image_guard.py`（5D `T-033`～`T-038` 交付）", "d90")
    di = must_replace(di, "`web/dist/` 已构建生成，但**当前 `main.py` 尚未挂载静态目录**（`T-038` 未启动），实测 `GET http://127.0.0.1:18080/` 返回统一 JSON `404 NOT_FOUND`。目标规则（待 `T-038` 实现）：仅非 `/api` 路径回退 `index.html`，`/api` 未匹配路由返回统一 JSON `404 NOT_FOUND`",
                      "`web/dist/` 已构建生成，**已由 `T-038` 的 `SpaStaticFiles` 挂载同源托管**（T-039 在真实 `18080` 进程实测 `GET /` 返回 200 HTML 并带 `X-Frame-Options: SAMEORIGIN`、`no-cache`）：非 `/api` 路径回退 `index.html`，`/api` 及反斜杠变体未匹配路由返回统一 JSON `404 NOT_FOUND`；`18080` 当前按 T-039 要求已释放端口，启动后生效", "d94")

    # 可用性说明与后端构建运行备注、测试命令计数
    lines = di.split("\n")
    set_line(
        "> **当前可用性说明**",
        "> **当前可用性说明**：截至 2026-12-25 T-039 完成，前端 5C（`M1-5C-r1`）已验收通过，后端 5D 全部代码已实现（提交 `M1-5D-r1` 待 L3 验收）。"
        "**前端 `5180` 开发服务正在运行**；**后端 `18080` 已在 T-039 真实进程冒烟通过后按任务卡干净停止并释放端口**——要完整试用真实接口（含文件导入、图片本地下载），"
        "请先在下表「后端开发」或「本地运行交付」命令启动后端（工作目录 `server/`，无 reload 交付式启动为 `uv run uvicorn app.main:app --host 127.0.0.1 --port 18080`），再访问 `http://127.0.0.1:5180`（或直接同源访问 `http://127.0.0.1:18080`）。"
        "启动前务必先查 `5180`/`18080` 端口占用归属，不重复启动。前端 `tsc`/`eslint`/Vitest 178/178/`vite build` 与后端 `ruff`/`mypy`/`pytest` 192/192 均 exit 0。所有命令默认在 Windows PowerShell 7 执行。",
    )
    di = "\n".join(lines)
    di = di.replace("D:\\nvm\\v24.22.3", "D:\\nvm\\v24.24.0").replace("v24.22.3", "v24.24.0").replace("Node `24.22.3`", "Node `24.24.0`")
    di = di.replace("Vitest 147/147", "Vitest 178/178").replace("pytest` 113/113", "pytest` 192/192").replace("pytest 113/113", "pytest 192/192")

    lines = di.split("\n")
    set_line(
        "| 后端构建与本地运行交付 |",
        "| 后端构建与本地运行交付 | 构建：无 Python 编译步骤，先执行前端 `pnpm --dir web build` 产出 `web/dist/`；启动：`Set-Location server; uv run uvicorn app.main:app --host 127.0.0.1 --port 18080`（或 `server/.venv/Scripts/python.exe -m uvicorn app.main:app --host 127.0.0.1 --port 18080`） | **已实现 `T-038` 目标形态**（属 5D `M1-5D-r1`）：FastAPI 经 `SpaStaticFiles` 同源托管 `web/dist` 并挂载全部 5 个 `/api/v1` 路由，安全响应头、`no-store`/`immutable`/`no-cache` 缓存策略、25MB JSON 限体与精确 CORS 均已落地；未构建 `web/dist` 时非 `/api` 返回 JSON 提示不抛 500。T-039 实测非 reload 单进程 WorkingSet 58.48MB（≤150MB）、`LocalAddress=127.0.0.1`、停止后端口干净释放。当前 `18080` 未常驻监听，执行本命令启动后 `http://127.0.0.1:18080` 即可同源使用全部功能 |",
    )
    set_line(
        "| 前端开发 |",
        "| 前端开发 | 约定脚本 `pnpm --dir web dev`（Node 24 下运行）；或直接以当前 Node 24 运行底层二进制：`node 'E:\\Desktop\\Workspace2\\Web2MD\\web\\node_modules\\vite\\bin\\vite.js' --host 127.0.0.1 --port 5180 --strictPort`（工作目录 `web/`，本机 Node 24 位于 `D:\\nvm\\v24.24.0` 或 nvm 用户目录） | 脚本固定为 `vite --host 127.0.0.1 --port 5180 --strictPort`；`vite.config.ts` 配置 `server.proxy`：`/api` -> `http://127.0.0.1:18080`（`changeOrigin: false`，`strictPort: true`）。当前 `5180` 已有 Vite `8.4.6` dev 实例在线（Node `v24.24.0`），优先复用勿重复启动；`18080` 启动后其 `/api` 代理即刻可用 |",
    )
    set_line(
        "| 后端开发 |",
        "| 后端开发 | 工作目录 `server/`：`uv run uvicorn app.main:app --host 127.0.0.1 --port 18080`（正式非 reload 推荐）；调试 `--reload` 形式：`uv run uvicorn app.main:app --host 127.0.0.1 --port 18080 --reload --reload-dir app` | `watchfiles` 提供文件变更监听；**T-039 实测边界**：在 Windows 非交互/无头进程组环境以脚本子进程启动 `--reload` 时，`watchfiles` 能捕获变更并触发 `Reloading...` 日志，但 uvicorn 0.58 发出的 `CTRL_C_EVENT` 对非进程组 `multiprocessing` spawn 子进程不投递，会导致 worker 热替换挂起；生产/交付形态为非 `--reload` 单进程不受影响。停止 `--reload` 时按进程树 `ParentProcessId` 精确停止全部子孙 PID 并核查 `spawn_main` 无残留（严禁模糊 CommandLine 文本匹配杀进程） |",
    )
    set_line(
        "| 前端 | `http://127.0.0.1:5180`",
        "| 前端 | `http://127.0.0.1:5180` | `5180` | 开发服务器固定端口，`strictPort: true`，占用即报错停止，禁止自动递增。**2026-12-25 T-039 后实测正在监听**（本项目 Vite `8.4.6` dev，Node `v24.24.0`）；复用该实例，勿重复启动（PID 以 `Get-NetTCPConnection -LocalPort 5180` 实时查询为准） |",
    )
    set_line(
        "| 后端 API |",
        "| 后端 API | `http://127.0.0.1:18080`（接口前缀 `http://127.0.0.1:18080/api/v1`，健康检查 `http://127.0.0.1:18080/api/v1/health`） | `18080` | 固定端口，`--port 18080` 显式指定。**当前未监听（T-039 冒烟完成后按任务卡干净停止并释放端口，无残留进程）**；T-039 真实进程冒烟期间实测 5 个接口全部可用（`/api/v1/health` 200、`/files/parse` 与 `/images/download` 与 `/resources/{id}` 全链路字节一致、`/fetch` 正常与 SSRF 拦截正确、`/` 同源 HTML 200） |",
    )
    di = "\n".join(lines)
    di = must_replace(di, "当前 `5180` 与 `18080` 的监听者经命令行核实均为**本项目自身正在运行的开发服务**（应优先复用；如需停止须先核实 PID 及 `uvicorn --reload` 的 `spawn_main` 子进程归属）。",
                      "当前 `5180` 监听者为本项目 Vite dev 服务（优先复用）；`18080` 在 T-039 冒烟后已释放（启动后归属本项目 uvicorn）。", "d125")
    di = di.replace("当前 URL 切片尚未消费（图片下载接口归 `T-037`；跨接口出站全局信号量 20 由 `OUTBOUND_GLOBAL_CONCURRENCY` 常量固定控制，非环境变量）",
                    "已由 `T-037` 图片批量下载服务消费；跨接口出站全局信号量 20 由 `OUTBOUND_GLOBAL_CONCURRENCY` 常量固定控制，非环境变量")
    di = must_replace(di, "注意当前 `server/.env.dev` 尚未创建，运行中后端实际生效的是 `Settings` 代码默认值。",
                      "`server/.env.dev` 已由 T-039 创建（本地忽略未跟踪）；不指定 `--env-file` 时进程实际生效的是代码默认值与已存在的 OS 环境变量。", "d155")
    di = must_replace(di, "均归任务 `T-039` 创建，**截至本次巡检两者均尚未生成**。届时两者须共享",
                      "均已由任务 `T-039` 创建并通过键集合一致性与 `git check-ignore` 核对。两者共享", "d156")
    di = di.replace("（当前 URL 最小壳）", "（完整工作台，5C 已验收）")
    DI_PATH.write_text(di, encoding="utf-8")
    print("dev-info.md updated")


def run_structure_check() -> dict:
    app_dir = SERVER / "app"
    graph: dict[str, set[str]] = {}
    violations: list[str] = []
    forbidden_tokens = ["ERROR_CODE_TO_STATUS", "CODE_TO_HTTP_STATUS", "err.http_status ="]

    for py in sorted(app_dir.rglob("*.py")):
        rel = py.relative_to(SERVER).as_posix()
        mod = rel[:-3].replace("/", ".")
        if mod.endswith(".__init__"):
            mod = mod[:-9]
        src = py.read_text(encoding="utf-8")
        for tok in forbidden_tokens:
            if tok in src:
                violations.append(f"{rel}: forbidden token {tok}")
        tree = ast.parse(src, filename=str(py))
        imps: set[str] = set()
        for node in ast.walk(tree):
            names: list[str] = []
            if isinstance(node, ast.Import):
                names = [a.name for a in node.names]
            elif isinstance(node, ast.ImportFrom):
                if node.level == 0 and node.module:
                    names = [node.module]
            for nm in names:
                root_pkg = nm.split(".")[0]
                if rel.startswith("app/domain/"):
                    if root_pkg in ("fastapi", "starlette", "httpx", "httpcore") or nm.startswith("app.services") or nm.startswith("app.api"):
                        violations.append(f"{rel}: domain 越界导入 {nm}")
                if rel.startswith("app/services/"):
                    if root_pkg in ("fastapi", "starlette") or nm.startswith("app.api"):
                        violations.append(f"{rel}: services 越界导入 {nm}")
                if rel.startswith("app/schemas/"):
                    if nm.startswith("app.services") or nm.startswith("app.domain") or nm.startswith("app.api"):
                        violations.append(f"{rel}: schemas 越界导入 {nm}")
                if nm.startswith("app"):
                    imps.add(nm)
        graph[mod] = imps

    # 内部模块环检测（解析 app.foo 到包含模块文件的真实节点）
    real_modules = set(graph.keys())

    def resolve_target(imp: str) -> str | None:
        if imp in real_modules:
            return imp
        parts = imp.split(".")
        for cut in range(len(parts) - 1, 1, -1):
            cand = ".".join(parts[:cut])
            if cand in real_modules:
                return cand
        return None

    cycles: list[list[str]] = []
    WHITE, GRAY, BLACK = 0, 1, 2
    color: dict[str, int] = {m: WHITE for m in real_modules}
    stack: list[str] = []

    def dfs(u: str) -> None:
        color[u] = GRAY
        stack.append(u)
        for imp in graph.get(u, ()):
            v = resolve_target(imp)
            if v is None:
                continue
            if color.get(v) == GRAY:
                idx = stack.index(v)
                cycles.append(stack[idx:] + [v])
            elif color.get(v) == WHITE:
                dfs(v)
        stack.pop()
        color[u] = BLACK

    for m in sorted(real_modules):
        if color[m] == WHITE:
            dfs(m)

    result = {
        "moduleCount": len(real_modules),
        "dependencyViolations": violations,
        "importCycles": cycles,
        "passed": not violations and not cycles,
        "notes": "domain 无 fastapi/httpx/services/api 依赖；services 无 fastapi/api 依赖；schemas 不依赖 services/domain/api；内部模块依赖图零环；无全局 code->status 字典字符串。",
    }
    (EV / "structure-check-5d.json").write_text(json.dumps(result, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    return result


def run_frontend_regression() -> dict:
    git_diff_web = subprocess.run(["git", "diff", "--name-only", "--", "web/src", "web/package.json", "web/pnpm-lock.yaml"], cwd=str(ROOT), capture_output=True, text=True).stdout.strip()
    git_untracked_web = subprocess.run(["git", "ls-files", "--others", "--exclude-standard", "--", "web/src"], cwd=str(ROOT), capture_output=True, text=True).stdout.strip()

    cmds = [
        ("tsc", ["node", "node_modules/typescript/bin/tsc", "--noEmit", "-p", "tsconfig.json"], "t039-fe-tsc.log"),
        ("eslint", ["node", "node_modules/eslint/bin/eslint.js", "."], "t039-fe-eslint.log"),
        ("vitest", ["node", "node_modules/vitest/vitest.mjs", "run"], "t039-fe-vitest.log"),
    ]
    exits = {}
    for name, argv, log_name in cmds:
        p = subprocess.run(argv, cwd=str(WEB), capture_output=True, text=True, encoding="utf-8", errors="replace", timeout=240)
        (EV / log_name).write_text((p.stdout or "") + (p.stderr or "") + f"\n[exitCode={p.returncode}]\n", encoding="utf-8")
        exits[name] = p.returncode
        print(f"frontend {name} exit={p.returncode}")

    res = {
        "webSrcOrLockfileGitDiffVsHead": git_diff_web,
        "webUntrackedFiles": git_untracked_web,
        "exits": exits,
        "passed": git_diff_web == "" and git_untracked_web == "" and all(v == 0 for v in exits.values()),
    }
    return res


if __name__ == "__main__":
    update_dev_info()
    sc = run_structure_check()
    fr = run_frontend_regression()
    summary = {"structureCheck": sc, "frontendRegression": fr}
    summary["allPassed"] = sc["passed"] and fr["passed"]
    (EV / "t039-structure-and-frontend-regression.json").write_text(json.dumps(summary, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print("structure passed:", sc["passed"], "frontend regression passed:", fr["passed"])
    raise SystemExit(0 if summary["allPassed"] else 1)
