# STEP-5D 后端开发

## 任务索引

- **里程碑**：M1
- **阶段**：5D
- **本轮基线**：无（首轮开发；前置已验收基线为冻结 PRD v0.7 与技术架构/契约 v1.1，不含旧版本交付 CHG）
- **进度入口**：[project-progress.md](../../project-progress.md)
- **项目拓扑**：分离式

## 阶段任务清单

| 任务 ID | 业务切片（如有） | 一句话范围 | 影响位置 | 详情 |
|---|---|---|---|---|
| T-022 | 后端工程初始化 | 初始化 `server/` uv 工程、8 项生产 + 4 项开发精确依赖与锁文件，落实 Ruff/mypy strict/pytest-asyncio 配置与 0 漏洞审计 | `server/pyproject.toml`、`server/uv.lock`、`server/app/__init__.py`、`server/tests/` | [任务详情](#t-022) |
| T-023 | 配置日志与DTO | 实现 `core/config.py`、`core/constants.py`、`core/logging.py`、`domain/errors.py` 与 `schemas/` 全部 camelCase DTO 并单测 | `server/app/core/`、`server/app/domain/errors.py`、`server/app/schemas/` | [任务详情](#t-023) |
| T-024 | SSRF与固定IP | 实现 `url_guard`、`ip_policy` 与 `pinned_http.py`（固定已验证 IP TCP 连接保留 SNI/Host、手动逐跳重定向、独立 client），迁移并扩展 51 项 spike 安全断言 | `server/app/domain/url_guard.py`、`ip_policy.py`、`server/app/services/pinned_http.py` | [任务详情](#t-024) |
| T-025 | URL抓取接口 | 实现编码嗅探与 UTF-8 解码、`fetch_webpage` 编排、URL Content-Type/SPA 空壳警告与 API-2 `POST /api/v1/fetch` 及错误映射 | `server/app/domain/charset_sniff.py`、`services/fetch_service.py`、`api/fetch.py`、`api/errors.py`、`api/router.py`、`main.py`（最小可测版） | [任务详情](#t-025) |
| T-026 | 临时资源存储 | 实现 `services/temp_store.py`：`TempResourceRecord` 状态机、`.part` 原子写入、固定 TTL、三重清理与安全图片缓存索引 | `server/app/services/temp_store.py` | [任务详情](#t-026) |
| T-027 | 文件解析接口 | 实现 ZIP 安全规则 `archive_rules`、MHTML 部件索引 `mhtml_parser`、文件解析编排 `file_parse_service` 与 API-3 `POST /api/v1/files/parse` | `server/app/domain/archive_rules.py`、`mhtml_parser.py`、`services/file_parse_service.py`、`api/files.py` | [任务详情](#t-027) |
| T-028 | 图片下载接口 | 实现 `image_guard`（8 类魔数 + SVG fail-closed 白名单重序列化）、`image_service` 并发/防盗链/限额/三分支调度与 API-4 路由 | `server/app/domain/image_guard.py`、`services/image_service.py`、`api/images.py` | [任务详情](#t-028) |
| T-029 | 应用装配与托管 | 实现 API-1 `/health`、API-5 `/resources/{resourceId}`、`X-Request-Id`/安全头中间件、精确 CORS、统一异常完整映射、`SpaStaticFiles` 与 `lifespan` 清理 | `server/app/api/health.py`、`resources.py`、`router.py`、`main.py`、`server/app/core/`（中间件辅助） | [任务详情](#t-029) |
| T-030 | 环境配置与5D收口 | 创建 `server/.env.example` 与本地忽略 `.env.dev`（共享键一致），跑通后端全量 Ruff/mypy/Pytest 零警告门控与 `127.0.0.1:18080` 真实监听冒烟 | `server/.env.example`、`server/.env.dev`（本地忽略）、`docs/info/dev/dev-info.md`（如仅核实事实更新） | [任务详情](#t-030) |

> 本表只用于阶段内任务定位。状态、负责人、优先级、调度依赖、阻塞和下一步以 [project-progress.md](../../project-progress.md) 任务池为准，不在此复制。

<a id="t-022"></a>
## 后端 `pyproject.toml`/`uv.lock` 初始化与依赖审计及 Ruff/mypy/pytest 门禁

任务 ID：T-022

### 目标与边界

#### 目标
按已确认基线建立无 `cryptography`/无 `[standard]` 轻量后端工程，锁死依赖与静态质量/类型/异步测试门禁。

#### 范围内
- 创建 `server/pyproject.toml`（`requires-python = ">=3.13,<3.14"`，`dependencies` 8 项精确 `==`：`fastapi==0.168.4`（不加 `[standard]`）、`uvicorn==0.58.0`、`watchfiles==1.3.0`、`httpx==0.29.0`、`python-multipart==0.0.37`、`charset-normalizer==3.5.3`、`pydantic-settings==2.16.4`、`defusedxml==0.7.1`；`[dependency-groups] dev` 4 项精确 `==`：`pytest==9.2.0`、`pytest-asyncio==1.5.0`、`ruff==0.17.8`、`mypy==2.5.0`）
- 配置 Ruff（`target-version = "py313"`、`lint.select = ["E","F","I","UP","B","ASYNC","S"]`、`lint.flake8-bugbear.extend-immutable-calls` 列出 `fastapi.Depends`/`File`/`Form`/`Query`/`Path`/`Header`/`Cookie`/`Body`/`Security` 九个 FastAPI 依赖调用，`[tool.ruff.lint.per-file-ignores]` 设 `"tests/**" = ["S101"]`）
- 配置 mypy（`python_version = "3.13"`、`strict = true`）与 pytest（`testpaths = ["tests"]`、`asyncio_mode = "strict"`、`asyncio_default_fixture_loop_scope = "function"`）
- 创建最小包骨架 `server/app/__init__.py` 与 `server/tests/test_smoke.py`（含一个使用 `@pytest_asyncio.fixture` 的异步 fixture 冒烟测试验证零弃用警告配置）
- 执行 `uv lock`、`uv sync --frozen`、生产 `--no-dev` 隔离环境安装与 `uvx pip-audit==2.10.1` 生产/全量漏洞审计，跑通 `ruff`/`mypy`/`pytest -W error::DeprecationWarning` 基线

#### 范围外
- 禁止添加 `cryptography`（spike 专用自签证书测试依赖不得混入生产依赖）、Playwright、ORM/数据库驱动、Python Markdown 转换库或 `[standard]` extra
- 不改用户全局 Python 环境（全部通过 `uv` 在 `server/.venv` 安装）；不用全局 `pip install`
- 不实现业务接口/规则（归 T-023 起）

#### 不变项（重构任务必填）
- 无（非重构任务）

### 技术方案

#### 影响位置
- **页面/组件/状态**：无
- **服务端路由/服务/API**：后端包工作目录固定为 `server/`，`server/app/main.py`（T-029 完成，T-025 先建最小版）暴露 `app`
- **数据模型/迁移/存储**：`server/pyproject.toml`、`server/uv.lock`（本任务首次生成后端锁文件）

#### 模块协作（新增模块或跨模块时按需填写）

本任务产出 `server/` 环境与质量门禁 → T-023～T-030 全部后端代码在其约束下编写与验收 → 步骤 6/7/8 启动后端统一使用 `uv run --project server` 或 `server/` 目录下 `uv run`。

#### 实现说明

- 所有 pytest 配置与 Ruff `per-file-ignores` 严格按 `tech-arch.md` 15.2 与 `dev-info.md` 2.2 已实测配置写入 `server/pyproject.toml`；所有命令从 `server/` 工作目录执行（如 `Set-Location server; uv run ruff check .`），确保 `"tests/**"` 相对 glob 正确命中。
- 异步 fixture 红线：pytest-asyncio `strict` 模式下所有异步 fixture 必须用 `@pytest_asyncio.fixture` 装饰（不能用普通 `@pytest.fixture`），默认 loop scope 固定 `function` 消除弃用警告；测试 HTTP 客户端统一用 `httpx.AsyncClient(transport=httpx.ASGITransport(app=app), base_url="http://test")`，不使用 Starlette `TestClient`。
- `uv lock` 首次生成锁文件后执行 `uv sync --frozen`，核对锁文件非根包数量与 `tech-stack-selection.md` 基线（36 个非根包，生产 23 包——含 uvicorn 等自身与传递依赖）一致；若解析出不同传递版本须检查是否误加了额外依赖或源差异并报告。
- `pip-audit` 用 `uvx pip-audit==2.10.1` 隔离运行（不加入项目依赖）；优先对 `uv sync --no-dev --frozen` 的生产环境 `site-packages` 用 `--path` 参数审计（规避 `-r` 在线下载波动导致 `IncompleteRead` 网络误判），同时记录全量 dev 环境审计结果。
- 检查 `uv.lock` 或已安装包列表确认无 `cryptography` 包（`fastapi`/`starlette`/`pydantic`/`httpx` 依赖链均不需要它）。

#### 权威文档引用
- **API 契约**：[api-contract.md](../../../tech/api-contract.md) 2.1 节（`ContractModel` 配置预览）与 5.1 节接口前缀约定
- **技术架构**：[tech-arch.md](../../../tech/tech-arch.md) 15.2 节后端质量工具精确配置、15.3 节 pytest 配置、3.1 节后端技术栈
- **环境事实**：[dev-info.md](../../../info/dev/dev-info.md) 2 节（Python 3.13.12、uv 0.13.5）、2.2 节（8+4 精确依赖与配置基线）、4 节（命令工作目录）
- **项目规则**：[project-rules.md](../../../rules/project-rules.md) 3 节（FastAPI 0.168.4 不加 `[standard]`、watchfiles 重载、uv 管理、禁 Python Markdown 库）

### 实施步骤

1. 编写 `server/pyproject.toml`（精确 `==` 依赖与 Ruff/mypy/pytest 完整配置）和 `server/app/__init__.py`、`server/tests/test_smoke.py`（含 `@pytest_asyncio.fixture` 示例异步测试）。
2. 在 `server/` 执行 `uv lock` 生成 `uv.lock`，再执行 `uv sync --frozen` 同步开发环境；核对锁文件包数与依赖树（`uv tree`）无 `cryptography`、无重型 extra。
3. 在隔离临时目录执行 `uv sync --project server --no-dev --frozen`（或用独立 `UV_PROJECT_ENVIRONMENT` 指向临时生产虚拟环境）创建纯生产环境，对其 `site-packages` 与全量 `site-packages` 分别运行 `uvx pip-audit==2.10.1 --path <site-packages>`。
4. 在 `server/` 目录执行 `uv run ruff check .`、`uv run mypy app`、`uv run pytest -W error::DeprecationWarning` 确认全部 exit 0 零警告；把依赖清单、锁文件摘要与审计原始输出归档到 `docs/test/evidence/M1/M1-5D-r1/`（日志存 `.txt` 避免被 `*.log` 忽略）。

### 技术输入与交付

- **输入产物**：已生效 `dev-info.md` v1.1 2.2/4 节、[tech-stack-selection.md](../../../tech/research/tech-stack-selection.md) 锁文件与 pip-audit 记录、[ADR-001](../../../tech/arch/ADR-001-前后端技术栈与本地资源打包选型.md)
- **历史关联**：无（首轮开发，无既有旧版本功能或历史返工任务）
- **输出产物**：`server/pyproject.toml`、`server/uv.lock`、`server/app/__init__.py`、`server/tests/test_smoke.py`（计划路径以代码格式列出，待本任务执行时创建）
- **对接阶段**：5D 全部后端实现任务（T-023～T-030）

### 验证与验收

> 实现前列计划，执行后补实际结果。验证按 [project-rules.md](../../../rules/project-rules.md) 与 [tech-arch.md](../../../tech/tech-arch.md) 的分层工具矩阵执行，必验项与阶段反馈按 `22-stage-gates.md` 验收分工区分。

| 验收内容与依据 | 必验或阶段反馈 | 前置条件与验证步骤 | 预期结果 | 工具或确认人 | 实际结果与判定 | 证据或补证动作 |
|---|---|---|---|---|---|---|
| 后端依赖精确版本、无 `cryptography` 与 `[standard]` 膨胀（确认项 1） | 必验（L1 技术） | 脚本读取 `server/pyproject.toml`（`tomllib` 解析）断言生产 8 项/dev 4 项精确 `==` 且无 extra，检查安装环境 `pip list` 或 `uv pip list` 无 `cryptography` | `dependencies` 恰 8 项且全 `==`（`fastapi` 无 `[standard]`），`dev` 恰 4 项；已安装环境不含 `cryptography`、不含 ORM/Markdown/Playwright 包 | Agent（Python 脚本断言） | 未验证（步骤 4 计划阶段，尚未执行） | 计划归档至 `docs/test/evidence/M1/M1-5D-r1/`；失败时保留原始命令输出/截图并登记 Bug 或差异，修复重跑后补证归档 |
| 锁文件可冻结安装且生产/全量环境 `pip-audit` 均为 0 已知漏洞 | 必验（L1 技术） | 执行 `uv sync --frozen` 与生产 `--no-dev` 隔离同步后运行 `uvx pip-audit==2.10.1 --path ...`（生产与全量各一次） | `uv sync --frozen` exit 0；两次 `pip-audit` 均输出 `No known vulnerabilities found`（exit 0） | Agent（命令行实测） | 未验证（步骤 4 计划阶段，尚未执行） | 计划归档至 `docs/test/evidence/M1/M1-5D-r1/`；失败时保留原始命令输出/截图并登记 Bug 或差异，修复重跑后补证归档 |
| Ruff/mypy strict/pytest-asyncio strict 零弃用警告门禁生效 | 必验（L1 技术） | 在 `server/` 目录运行 `uv run ruff check .`、`uv run mypy app`、`uv run pytest -W error::DeprecationWarning`；另写一个临时缺类型注解函数测 mypy 拦截后移除 | 三条基线命令 exit 0（pytest 无 DeprecationWarning）；临时无注解函数被 `mypy --strict` 拒绝，删除临时负向文件后复跑通过 | Agent（命令行与负向测试） | 未验证（步骤 4 计划阶段，尚未执行） | 计划归档至 `docs/test/evidence/M1/M1-5D-r1/`；失败时保留原始命令输出/截图并登记 Bug 或差异，修复重跑后补证归档 |

- **验证步骤**：所有后端 uv/pytest/ruff/mypy 命令均从 `server/` 目录执行（或在脚本 `cwd=server` 执行）；隔离审计临时环境放受控临时目录并在记录后清理，长期审计日志归档至 `docs/test/evidence/M1/M1-5D-r1/`。
- **质量门控**：`uv sync --frozen`、生产与全量 `pip-audit`、`ruff check .`、`mypy app`、`pytest -W error::DeprecationWarning` 全部 exit 0。
- **验收标准**：
  - `pyproject.toml` 8 生产 + 4 开发精确依赖与基线一致，不含 `cryptography` 和 `[standard]`，`uv.lock` 生成并通过 `--frozen` 同步。
  - 生产隔离环境与全量环境 `pip-audit` 均 0 已知漏洞。
  - Ruff（含 `S` 与 `extend-immutable-calls`）、mypy `strict`、pytest-asyncio `strict`（`@pytest_asyncio.fixture` 测试零警告通过）配置真实生效。
- **基线证据**：无（非重构任务；前置需求与架构基线为已验收 PRD v0.7 与 `M1-3-r2` 技术架构 v1.1）
- **证据落点**：计划统一归档至工作区持久目录 `docs/test/evidence/M1/M1-5D-r1/`（未被 `.gitignore` 忽略，本地持久保留；任务执行后回填实际存在的报告、日志与截图链接，不将长期证据只放在 `%TEMP%` 或 `.artifacts/`）

### 待验证线索

- 2026-12-24 待验证线索：当前日期（距 2026-12-24 基线审计时点之后）PyPI/npm 漏洞库是否新增了针对既有锁定版本的 CVE 公告；验证方式：本任务在正式环境重新执行实时 `pip-audit` 与 5C `pnpm audit`，以执行当日实时漏洞库结果为准（若有新增高危公告则按依赖变更门控处理，不隐瞒）。

### 风险与恢复

- **风险**：若 2026-12-24 选型基线之后公开了新的传递依赖漏洞，执行日审计可能非零；按依赖变更门控在隔离环境升级对应补丁版本并重跑全量回归，不关闭审计。
- **兼容性**：首次创建后端依赖文件，不影响系统 Python。
- **回滚/恢复**：删除 `server/pyproject.toml`、`server/uv.lock`、`server/.venv` 与本任务创建的包骨架文件（仅处理路径确认在 `server/` 内的项）。

<a id="t-023"></a>
## 后端配置 `Settings`、限额常量、脱敏结构化日志与 Pydantic DTO 模型

任务 ID：T-023

### 目标与边界

#### 目标
建立统一配置加载、单一限额常量源、不泄露 query/正文的脱敏日志和与 `api-contract.md` 严格一致的 DTO 边界层。

#### 范围内
- `core/config.py`：`Settings(BaseSettings)` 配置 `SettingsConfigDict(env_prefix="W2M_", case_sensitive=False, extra="ignore")`——`host: str = "127.0.0.1"`、`port: int`（默认 18080，范围 1024–65535）、`trusted_proxy_url: str = ""`、`temp_dir: Path`（默认 `Path(tempfile.gettempdir()) / "web2md"`）、`temp_ttl_minutes: int = 30`（范围 5–120）、`log_level: Literal["DEBUG","INFO","WARNING","ERROR"] = "INFO"`、`image_concurrency: int = 5`（范围 1–6，若配置项开放）；`get_settings()` 用 `lru_cache` 缓存只读实例（测试通过 `get_settings.cache_clear()` 或 `app.dependency_overrides[get_settings]` 注入）；非回环 `host`（非 `127.0.0.1`/`localhost`/`::1`）启动/实例化时记录安全警告日志
- `core/constants.py`：按 `api-contract.md` 第 4 节定义全部限额与策略常量（协议白名单、connect 5s/total 15s、图片单张 15s、重定向上限 5 与状态码集 `{301,302,303,307,308}`、HTML 10MB、上传 20MB、ZIP 2000 项/50MB/256KB 读块、MHTML 5000 部件/深度 10、TTL 默认 1800s/扫描间隔 60s、图片 200 张/单张 10MB/单批 100MB/并发默认 5 上限 6/批次 deadline 120s、防盗链桌面 UA、图片魔数映射表与 `resourceId` 正则 `^[0-9a-f]{32}$`）
- `core/logging.py`：`redact_url(url: str) -> str`（解析 URL 后仅保留 `scheme://hostname[:port]/path`，`path` 中长度 ≥32 的疑似 token 十六进制/随机段替换为短哈希前缀，**query 与 fragment 一律丢弃**，userinfo 不输出）、`setup_logging(level, log_dir)`（`RotatingFileHandler` 单文件 ≤10MB 保留 3 个备份 + 控制台 handler，UTF-8 编码防 Windows GBK 控制台乱码）与 JSON 格式化器输出固定字段 `{timestamp（ISO 8601 带偏移）, level, requestId, operation, durationMs, status, bytesIn, bytesOut, errorCode, target（经 redact_url）}`；`requestId` 用 `contextvars.ContextVar` 传递（默认 `"-"`）
- `domain/errors.py`：`DomainError(Exception)`（`code: str`、`http_status: int`、`message: str`、`details: dict[str, Any] | None`），纯 Python 不 import FastAPI
- `schemas/`（`common.py` `to_camel`/`ContractModel`/`WarningItem`/`ErrorBody` 内部类型、`fetch.py`、`files.py`、`images.py`、`health.py`）：`ContractModel` 严格配置 `alias_generator=to_camel`、`populate_by_name=True`、`serialize_by_alias=True`、`extra="forbid"`；全部 Request/Response DTO 字段、类型、`min_length`/`max_length`/`ge`/`le` 约束与枚举 `Literal` 对齐 `api-contract.md` 数据字典与第 5 节（含 `forced_charset` Literal 允许值、`items` 1–200、`concurrency` 1–6 若入参等——以数据字典/第 5 节请求表字段为准）

#### 范围外
- 日志格式器绝不接收/打印请求体、HTML 正文、`data:` URI 内容、完整 URL query 或代理凭证（含 `trusted_proxy_url` 中的 `user:pass@`）
- `schemas/` 内不放业务处理函数；`domain/errors.py` 不 import FastAPI
- 不在 DTO 中把 `snake_case` 与 `camelCase` 混用暴露到线上（`serialize_by_alias=True` 强制线上 camelCase）

#### 不变项（重构任务必填）
- 无（非重构任务）

### 技术方案

#### 影响位置
- **页面/组件/状态**：无
- **服务端路由/服务/API**：为全部 5 接口提供 Request/Response DTO 与统一错误模型
- **数据模型/迁移/存储**：`Settings`（环境变量）、`TempResourceRecord` 相关枚举类型（`OriginKind` 等，放 `schemas/` 或 `temp_store` 强类型定义处统一）

#### 模块协作（新增模块或跨模块时按需填写）

`Settings` 经 FastAPI `Depends(get_settings)` 注入 service（测试用 `app.dependency_overrides` 覆盖不改生产全局单例）；service 抛 `DomainError` 由 API 层统一异常处理器转 `{error:{code,message,details,requestId}}`；`domain/` 与 `services/` 用 `core/constants` 常量和 `core/logging` 脱敏函数。

#### 实现说明

- `Settings` 环境变量读取注意：`pydantic-settings` 默认会读 `.env`（若 `env_file` 配置），本设计不设隐式 `.env`，只读 OS 环境变量；本地 `.env.dev` 通过启动命令 `uvicorn --env-file .env.dev` 显式加载（在 `config.py` docstring 或注释说明，启动命令与 `dev-info.md` 7 节一致）。
- `redact_url` 处理畸形 URL 不抛异常（`urlsplit` 异常时返回固定占位 `"<invalid-url>"`——注意此字符串不含中文 `<...>` 占位无妨，属程序日志字符串；若 host 含 userinfo 由 `hostname` 属性天然剥离不输出）；代理 URL 日志记录时只输出其 hostname，绝不输出带密码的完整代理串。
- `WarningItem` 结构严格按 `api-contract.md` 数据字典 `WarningItem` 行定义（字段名以数据字典为准，如 `code`/`message` 及允许字段）实现为 `ContractModel` 子类。
- DTO `extra="forbid"` 保证拼错 `allowPrivate`（如传 `allow_private` 或 `allowprivate`）直接触发 `RequestValidationError`（后续转 `422 INVALID_PARAMS`），防止安全开关被静默忽略。
- `DomainError` 的 `code` 必须属于 `api-contract.md` 第 3 节封闭错误码集合（写一个单测列出 `domain` 计划抛出的所有 code 常量并断言均为合法集合成员，防止代码里自创未登记错误码）。

#### 权威文档引用
- **API 契约**：[api-contract.md](../../../tech/api-contract.md) 第 2.1/2.4 节、第 3 节封闭错误码表、第 4 节常量表、第 5 节接口表与数据字典
- **技术架构**：[tech-arch.md](../../../tech/tech-arch.md) 2.3 节后端模块契约表（`config`/`constants`/`logging`/`schemas`）、15.1 节异常约定、15.3 节依赖注入约定
- **环境事实**：[dev-info.md](../../../info/dev/dev-info.md) 6 节（临时目录策略）、7 节（`W2M_*` 环境变量与优先级）、12 节（时区与日志字段）
- **项目规则**：[project-rules.md](../../../rules/project-rules.md) 3、4 节（Python `snake_case` 映射 camelCase、`allowPrivate` 单次语义、日志不记正文与敏感 query）

### 实施步骤

1. 实现 `core/constants.py` 常量表（脚本比对 `api-contract.md` 第 4 节数值）与 `domain/errors.py` `DomainError`。
2. 实现 `core/config.py` `Settings` 与 `get_settings()`（含范围校验与 `trusted_proxy_url` 安全说明，非回环 host 警告）。
3. 实现 `core/logging.py` `redact_url`、JSON formatter（`ContextVar` `request_id`）、`RotatingFileHandler`（10MB×3、UTF-8）与 `setup_logging`。
4. 实现 `schemas/` 下全部 DTO（先读取 `api-contract.md` 数据字典中各 Request/Response/子对象全部字段逐行核对名称、可空与默认值）。
5. 编写 Pytest 单测：① 环境变量映射与非法 TTL/端口/并发拒绝（`ValidationError`）；② `redact_url` 对 `https://user:pass@example.com/a?token=SECRET123#frag` 输出不含 `SECRET123`/`pass`/`frag`，长 token path 段被哈希替换，捕获日志 handler 输出断言不含测试 HTML 字符串；③ `ContractModel` 子类 `model_dump(by_alias=True)` 输出全 camelCase、传未知字段抛 `ValidationError`、`forced_charset` 非法值被拒；④ `Settings` 默认绑定为 `127.0.0.1`；⑤ `api-contract` 第 3 节封闭错误码集合覆盖检查辅助测试通过。

### 技术输入与交付

- **输入产物**：T-022 后端环境与依赖；`api-contract.md` v1.2（含 5B 字段级约束）与 `tech-arch.md` 2.3/15 章
- **历史关联**：无（首轮开发，无既有旧版本功能或历史返工任务）
- **输出产物**：`server/app/core/config.py`、`server/app/core/constants.py`、`server/app/core/logging.py`、`server/app/domain/errors.py`、`server/app/schemas/common.py` 及各接口 DTO 文件、`server/tests/test_config_logging_schemas.py`（计划路径以代码格式列出，待本任务执行时创建）
- **对接阶段**：T-024～T-029 全部后端领域、服务与路由模块

### 验证与验收

> 实现前列计划，执行后补实际结果。验证按 [project-rules.md](../../../rules/project-rules.md) 与 [tech-arch.md](../../../tech/tech-arch.md) 的分层工具矩阵执行，必验项与阶段反馈按 `22-stage-gates.md` 验收分工区分。

| 验收内容与依据 | 必验或阶段反馈 | 前置条件与验证步骤 | 预期结果 | 工具或确认人 | 实际结果与判定 | 证据或补证动作 |
|---|---|---|---|---|---|---|
| `Settings` 环境变量映射、默认值与边界校验符合 `dev-info.md` 7 节 | 必验（L1 技术） | monkeypatch 设置 `W2M_PORT`/`W2M_TEMP_TTL_MINUTES`/`W2M_HOST`/`W2M_TRUSTED_PROXY_URL` 调用 `Settings()`，并测越界值 | 默认 `host='127.0.0.1'`、`port=18080`、`temp_ttl_minutes=30`；合法环境变量覆盖生效；TTL<5 或 >120、端口越界抛校验错误；非回环 host 触发警告日志 | Agent（Pytest） | 未验证（步骤 4 计划阶段，尚未执行） | 计划归档至 `docs/test/evidence/M1/M1-5D-r1/`；失败时保留原始命令输出/截图并登记 Bug 或差异，修复重跑后补证归档 |
| 日志脱敏与滚动配置确保不泄露 query token、正文或代理密码（NFR 3.2 隐私） | 必验（L1 技术） | 用 `caplog`/自定义 handler 捕获含敏感 query 与 HTML 输入的日志调用，运行 `redact_url` 并检查 formatter 输出 JSON 键与文本 | 日志文本中不含测试 token query 值、`user:pass`、URL fragment 或测试 HTML 片段；`target` 只含脱敏 scheme/host/path；输出 JSON 包含 `timestamp`/`level`/`requestId`/`operation`/`durationMs` 等约定字段 | Agent（Pytest） | 未验证（步骤 4 计划阶段，尚未执行） | 计划归档至 `docs/test/evidence/M1/M1-5D-r1/`；失败时保留原始命令输出/截图并登记 Bug 或差异，修复重跑后补证归档 |
| 全部 DTO 线上序列化为 camelCase、拒绝未知字段且与数据字典字段一致 | 必验（L1 技术） | 用脚本解析 `api-contract.md` 数据字典中接口 DTO 字段集合与 Python DTO `model_fields` 的 alias 集合比对；实例化后 `model_dump()`（by_alias）检查键名 | 每个 DTO 的线上 alias 集合与契约对应表字段集合 100% 一致（除明确仅内部模型外）；`extra` 未知键抛错；线上键名无下划线 snake_case 泄漏 | Agent（Pytest + 契约比对脚本） | 未验证（步骤 4 计划阶段，尚未执行） | 计划归档至 `docs/test/evidence/M1/M1-5D-r1/`；失败时保留原始命令输出/截图并登记 Bug 或差异，修复重跑后补证归档 |

- **验证步骤**：测试从 `server/` 目录运行 `uv run pytest tests/test_config_logging_schemas.py -W error::DeprecationWarning`；临时日志目录用 `tmp_path` fixture。
- **质量门控**：`uv run ruff check .`、`uv run mypy app`、`uv run pytest -W error::DeprecationWarning` 全部 exit 0。
- **验收标准**：
  - `Settings` 全部 `W2M_*` 键、默认值与范围与 `dev-info.md` 一致，`get_settings()` 支持缓存清除与依赖注入覆盖。
  - `redact_url` 与 JSON 日志 formatter 经测试证明不输出 query/fragment/userinfo/正文，滚动日志配置为 ≤10MB×3。
  - `ContractModel` 及全部接口 DTO 通过脚本与数据字典字段集合核对，`extra='forbid'` 生效。
- **基线证据**：无（非重构任务；前置需求与架构基线为已验收 PRD v0.7 与 `M1-3-r2` 技术架构 v1.1）
- **证据落点**：计划统一归档至工作区持久目录 `docs/test/evidence/M1/M1-5D-r1/`（未被 `.gitignore` 忽略，本地持久保留；任务执行后回填实际存在的报告、日志与截图链接，不将长期证据只放在 `%TEMP%` 或 `.artifacts/`）

### 待验证线索

- 2026-12-24 待验证线索：Windows 下 `RotatingFileHandler` 在多请求并发写入日志滚动时若另一进程占用文件可能抛 `PermissionError`（单进程 uvicorn 默认无多 worker 风险低）；验证方式：确认启动交付命令不启用多 `--workers`，默认单进程运行。

### 风险与恢复

- **风险**：若路由或 service 绕过 DTO 用裸 dict 拼装响应，`extra='forbid'` 与 camelCase 映射无法保护契约一致性；后续任务要求路由返回强类型 DTO（`response_model` 显式指定）。
- **兼容性**：无数据库模型与迁移；DTO 严格遵循已冻结 v1.2 契约。
- **回滚/恢复**：删除本任务新增的 `core/`、`domain/errors.py`、`schemas/` 模块与测试文件（保留 `app/__init__.py`）。

<a id="t-024"></a>
## URL/IP SSRF 防线与固定已验证 IP 出站传输（`pinned_http`）

任务 ID：T-024

### 目标与边界

#### 目标
建立全后端唯一的出站 HTTP 安全通道，杜绝 SSRF 绕过、DNS rebinding、重定向跳转内网与环境代理绕过。

#### 范围内
- `domain/url_guard.py`：`validate_http_url(raw: str) -> ValidatedUrl`——非空字符串、`urlsplit` 解析、scheme 小写归一后仅允许 `http`/`https`（否则 `UNSUPPORTED_PROTOCOL`）、显式拒绝含 `userinfo`（`@` 前非空凭证段）返回 `INVALID_URL`、host 非空且拒绝畸形 IP 表示（含前导八进制如 `0177.0.0.1` 等 httpx 拒绝形态统一捕获 `httpx.InvalidURL`/`ValueError` 归 `INVALID_URL`）；返回强类型 `ValidatedUrl`（dataclass/TypedDict，含 `url`、`scheme`、`host`、`port`、`is_ip_literal`）
- `domain/ip_policy.py`：`is_ip_allowed(ip_str: str, allow_private: bool) -> bool` 与 `classify_blocked_ip(ip_str: str) -> str`——IPv4-mapped IPv6 先解包（`::ffff:a.b.c.d` → IPv4 再判）；链路本地 `169.254.0.0/16` 与 `fe80::/10`、未指定 `0.0.0.0`/`::`、组播地址**无论 `allow_private` 真假恒拒**；环回 `127.0.0.0/8`/`::1`、RFC1918 私网、CGNAT `100.64.0.0/10` 仅在 `allow_private=True` 时放行；其余非全局地址（保留/文档测试段等按显式 CIDR 集与 `ip.is_global` 兜底 fail-closed）默认拒绝并返回明确分类标签（供前端判断是否提示可开内网开关）
- `services/pinned_http.py`：`PinnedIpNetworkBackend`（实现 `httpcore.AsyncNetworkBackend` 包装 `connect_tcp`——入参 host 为原始域名，仅在本次请求已解析验证的 IP 列表中按顺序尝试 `connect_tcp(host=<已验证IP>, ...)` 建连，连接参数 `server_hostname`/SNI 与 HTTP `Host` 头保持原域名，异常包装为 `httpcore.ConnectError`/`ConnectTimeout`）+ `SafeAsyncHTTPTransport`（`httpx.AsyncHTTPTransport` 子类，初始化后替换内部连接池 `self._pool` 为 `httpcore.AsyncConnectionPool(..., network_backend=pinned_backend)`——该私有字段赋值处局部写 `# type: ignore[attr-defined]` 并注释原因与回归约束）
- `safe_get_stream(url, *, allow_private, headers, max_bytes, connect_timeout=5.0, total_timeout=15.0, referer_retry_base=None, settings=None)`：支持 `settings.trusted_proxy_url` 非空时显式传入 `proxy`（否则 `trust_env=False`），手动循环处理重定向（仅 `301`/`302`/`303`/`307`/`308` 且带 `Location` 才跟随，`urljoin` 解析相对 Location 后**重新走 `validate_http_url` → `getaddrinfo` 解析全部 A/AAAA（`asyncio` `run_in_executor` 不阻塞事件循环）→ 逐个 `is_ip_allowed` 校验**，DNS 多 IP 全部校验或按策略仅选合规地址连接（遵守 fail-closed：解析结果含未授权地址默认整体拒绝 `SSRF_BLOCKED` 以防择路绕过）——按 `tech-arch.md` 10.2 与 `api-contract.md` `SSRF_BLOCKED` 描述执行“待连接 IP 任一未通过策略即拦截”，上限 5 跳超限抛 `REDIRECT_LIMIT_EXCEEDED`，重定向导致 IP 违规抛 `REDIRECT_SSRF_BLOCKED`（图片调用方可映射 `SSRF_BLOCKED`+`details.redirected=true`）
- 每次 `safe_get_stream` 调用新建独立 `httpx.AsyncClient`（`trust_env=False`、`follow_redirects=False`）并在 `finally` 关闭（防 keep-alive 连接池跨 `allowPrivate` 策略串线复用）；整条重定向链共享单一总 deadline `time.monotonic() + total_timeout` 与 connect 超时 5s；流式读取响应体按 256KB 分块累计字节，达到 `max_bytes` 即中止并关闭连接（抛 `PAYLOAD_TOO_LARGE` 或交由调用方流式消费——对外提供已读取 `body: bytes` 与受限流式迭代两种封装时保证超限硬中止）；非 2xx 抛 `UPSTREAM_HTTP_ERROR`（`details.upstreamStatus` 为真实上游状态码）；`referer_retry_base` 非空且首次 HTTP 403 且该 base 为合法 http(s) 时以 `Referer: baseUrl` 重试一次（重定向跳/重试仍共享同一单张/单次总 deadline 与逐跳 SSRF）
- `W2M_TRUSTED_PROXY_URL` 非空代理模式边界：在代码注释与结果元数据/警告中明确此时出口代理由受信代理执行（按 PRD 7.1 企业代理约束），内网开关仍按入参传递且默认关闭；无代理配置时绝不读取系统 `HTTP_PROXY`/`HTTPS_PROXY`（`trust_env=False` 双保险）

#### 范围外
- 外部模块严禁绕过 `pinned_http` 另建裸 `httpx.AsyncClient` 直接访问用户传入 URL 或图片 URL（在 5D 静态门禁中扫描确认）
- 不自动携带用户 Cookie、不发送 Authorization 头、不自动跟随系统代理
- 不引入新的 DNS 库依赖（用标准库 `socket.getaddrinfo` 经 `run_in_executor`）

#### 不变项（重构任务必填）
- 无（非重构任务）

### 技术方案

#### 影响位置
- **页面/组件/状态**：无
- **服务端路由/服务/API**：内部服务层统一出站安全函数（API-2 与 API-4 唯一出站调用入口）
- **数据模型/迁移/存储**：内存 DNS 解析与连接目标状态（无持久化）

#### 模块协作（新增模块或跨模块时按需填写）

`fetch_service`（T-025）与 `image_service`（T-028）必须调用 `safe_get_stream` → 内部调用 `url_guard`/`ip_policy` + `PinnedIpNetworkBackend` 固定 IP 连接 → 返回过滤 hop-by-hop 头后的响应状态/头/字节与 `final_url`/`redirect_count` → 测试用动态端口本地 HTTP 服务与 mock DNS 函数验证真实 TCP 零到达。

#### 实现说明

- DNS 解析可注入性：把“解析 hostname → IP 列表”封装为模块级可替换辅助函数（或 `safe_get_stream` 可选私有参数 `_resolve_host` 默认走真实 `getaddrinfo`），方便 Pytest 在不改本机 hosts 的前提下测试“公网域名解析到 127.0.0.1”“多 A 记录含私网”“DNS rebinding 两次解析结果不同”等场景；同时保留真实回环 `127.0.0.1` 测试验证零 TCP 到达。
- 固定 IP 连接验证 SNI 与 Host：HTTPS 自签 CA 场景在测试中如何验证——51 项 spike 已用自签 CA HTTPS 200 验证过（测试环境向 `PinnedIpNetworkBackend` 或 transport 注入受信测试 CA context/证书文件路径参数仅用于测试夹具，生产默认 `verify=True` 标准 CA 验证），确保 `verify=True` 下证书 CN/SAN 按原域名匹配且 SNI 发送原域名。
- DNS 多 A 记录策略：对 hostname 解析出的 IP 列表，`allow_private` 策略检查每个 IP，若存在违规 IP 按 `api-contract.md` `SSRF_BLOCKED` 含义（“目标 host 解析出的任一待连接 IP 未通过 fail-closed IP 策略”）直接拒绝，防止攻击者构造一公一私 A 记录诱导客户端连公网但后续重连私网；若全部合规才允许连接（连接时依序尝试已验证列表中的 IP，任一失败再试下一个并受 connect 5s 总预算约束）。
- 重定向 `allowPrivate` 全链一致：`allow_private` 参数在整个 while 循环内不可变，跳转到的每一跳重新 `validate_http_url` + `is_ip_allowed`；重定向链超限返回 `REDIRECT_LIMIT_EXCEEDED`（HTTP 502 错误码表状态），重定向目标 IP 被拦返回 `REDIRECT_SSRF_BLOCKED`（HTTP 403）。
- `httpcore`/`httpx` 私有耦合点最小化：仅 `SafeAsyncHTTPTransport.__init__` 一处触碰 `self._pool` 并带注释与 `# type: ignore[attr-defined]`；单独写一个测试断言当前锁定 `httpx==0.29.0`/`httpcore==1.0.9` 下 `_pool` 类型为 `httpcore.AsyncConnectionPool` 且其 `_network_backend` 为本类实例（升级即报警回归）。

#### 权威文档引用
- **API 契约**：[api-contract.md](../../../tech/api-contract.md) 2.2/2.6 节、第 3 节 `INVALID_URL`/`UNSUPPORTED_PROTOCOL`/`SSRF_BLOCKED`/`REDIRECT_SSRF_BLOCKED`/`REDIRECT_LIMIT_EXCEEDED`/`UPSTREAM_HTTP_ERROR`/`DNS_RESOLVE_FAILED`/`UPSTREAM_CONNECT_FAILED`/`UPSTREAM_TIMEOUT` 与第 4 节常量
- **技术架构**：[tech-arch.md](../../../tech/tech-arch.md) 2.3 节 `pinned_http` 签名与约束、11.2 节信任边界、[ADR-004](../../../tech/arch/ADR-004-安全出站抓取固定IP连接与内容沙箱防线.md)
- **环境事实**：[dev-info.md](../../../info/dev/dev-info.md) 2 节（`httpx==0.29.0`/`httpcore==1.0.9` 锁定约束）、8 节（动态空闲端口测试服务规范）
- **项目规则**：[project-rules.md](../../../rules/project-rules.md) 4 节（SSRF 全量红线：固定已验证 IP/SNI/Host、链路本地恒拒、IPv4-mapped 解包、独立 client、缓存复用重查、禁环境代理）

### 实施步骤

1. 实现 `domain/url_guard.py` 与 `domain/ip_policy.py` 纯函数（显式 CIDR 表 + IPv4-mapped 解包 + 链路本地/未指定/组播恒拒集合）并写纯同步参数化单测。
2. 在 `server/` 从已有 spike 脚本/测试资产（参考 `tech-stack-selection.md` 记录与 `docs/test/evidence` 或本机留存 spike 脚本，只迁移测试逻辑不复制未整理草稿进 `app/`）提取 51 项安全断言清单，整理为 `server/tests/` 下规范化强类型测试。
3. 实现 `services/pinned_http.py`（`PinnedIpNetworkBackend`、`SafeAsyncHTTPTransport`、`safe_get_stream` 手动重定向/流式上限/deadline/Referer 重试/异常包装）并补充 `tests/` 内真实动态端口 `uvicorn.Server` fixture（绑定 `127.0.0.1:0` 由 OS 分配空闲端口，teardown `server.should_exit = True` 并 await 任务完成，绝不占用 5180/18080/5173/8000）。
4. 编写并跑通 Pytest 安全测试矩阵（覆盖 P0-1 用例 2/3/5 后端部分与 NFR 3.2 SSRF 全向量）：环回 v4/v6、RFC1918、CGNAT、链路本地 `169.254.169.254` 开内网开关仍恒拒、`0.0.0.0`/`::`、组播、IPv4-mapped `::ffff:127.0.0.1`、十进制 `2130706433`/十六进制 `0x7f000001`/短写 `127.1`/八进制畸形、`http://trusted@127.0.0.1` userinfo、DNS 多 A 含私网、重定向第 2 跳或第 5 跳到内网（未授权）被 `REDIRECT_SSRF_BLOCKED`、超 5 跳 `REDIRECT_LIMIT_EXCEEDED`、`file://`/`ftp://`/`javascript:` 协议拒绝、开启 `allow_private` 后回环可成功抓取测试页且 TCP 连接确实到达本地测试服务，而关闭时拦截且本地服务 `hit_count == 0`（零 TCP 到达）。
5. 验证固定 IP 保留 Host/SNI 与连接池隔离：① 本地 HTTPS 测试服务（自签测试 CA 装入测试专用 SSLContext）用域名（测试 DNS 注入指向 `127.0.0.1`）请求，断言证书域名校验通过、服务端收到原 `Host` 头与正确 SNI；② 同一 URL 先以 `allow_private=True` 成功抓取后立刻以 `allow_private=False` 抓同一 URL，第二次仍被 SSRF 拦截（证明无 keep-alive 池跨策略串线）；③ 设置 `HTTP_PROXY` 蜜罐环境变量（指向一个记录到达次数的本地 HTTP 监听）发起抓取，断言蜜罐 `hit_count == 0`；④ 重定向 `Location` 指向已验证公网 IP 之外的域名同样逐跳重解析。

### 技术输入与交付

- **输入产物**：T-023 `Settings`/`DomainError`/常量；`httpx==0.29.0`/`httpcore==1.0.9`（T-022）；步骤 3 spike 安全断言设计
- **历史关联**：无（首轮开发，无既有旧版本功能或历史返工任务）
- **输出产物**：`server/app/domain/url_guard.py`、`server/app/domain/ip_policy.py`、`server/app/services/pinned_http.py`、`server/tests/test_url_guard_ip_policy.py`、`server/tests/test_pinned_http_security.py`（计划路径以代码格式列出，待本任务执行时创建）
- **对接阶段**：T-025（URL 抓取服务）与 T-028（图片下载服务唯一复用此传输层）

### 验证与验收

> 实现前列计划，执行后补实际结果。验证按 [project-rules.md](../../../rules/project-rules.md) 与 [tech-arch.md](../../../tech/tech-arch.md) 的分层工具矩阵执行，必验项与阶段反馈按 `22-stage-gates.md` 验收分工区分。

| 验收内容与依据 | 必验或阶段反馈 | 前置条件与验证步骤 | 预期结果 | 工具或确认人 | 实际结果与判定 | 证据或补证动作 |
|---|---|---|---|---|---|---|
| SSRF IP 网段与 URL 混淆全向量 fail-closed（P0-1 用例 2/3/5、NFR 3.2 SSRF） | 必验（L1 技术） | 运行 `test_url_guard_ip_policy.py` 与 `test_pinned_http_security.py`（参数化全部 IP/协议/userinfo/进制混淆/多 A 记录向量） | 默认内网开关关闭时所有环回/私网/CGNAT/链路本地用例全拒；链路本地/未指定/组播在开关开启时仍全拒；`file:`/`ftp:`/`javascript:` 与 userinfo URL 全拒；拦截用例本地测试服务 `hit_count == 0`（零 TCP 到达） | Agent（Pytest） | 未验证（步骤 4 计划阶段，尚未执行） | 计划归档至 `docs/test/evidence/M1/M1-5D-r1/`；失败时保留原始命令输出/截图并登记 Bug 或差异，修复重跑后补证归档 |
| 固定已验证 IP 连接保留 Host/SNI、手动 ≤5 跳逐跳校验与内网开关放行边界 | 必验（L1 技术） | 本地动态端口 uvicorn 回环测试站 + 测试 DNS 注入/HTTPS 自签测试 CA fixture 执行真实 `safe_get_stream` 调用 | `allow_private=True` 时可通过真实域名（测试解析到 127.0.0.1）正常抓取且服务端收到原 `Host` 与正确 TLS SNI、证书域名校验通过；重定向到未授权内网被拦（`REDIRECT_SSRF_BLOCKED`），第 6 跳报 `REDIRECT_LIMIT_EXCEEDED` | Agent（Pytest 真实本地网络测试） | 未验证（步骤 4 计划阶段，尚未执行） | 计划归档至 `docs/test/evidence/M1/M1-5D-r1/`；失败时保留原始命令输出/截图并登记 Bug 或差异，修复重跑后补证归档 |
| 每次请求独立 client 无跨 `allowPrivate` 池串线、禁环境代理与总超时/流式上限生效 | 必验（L1 技术） | ① 同一 URL 先开后关 `allow_private` 连续两次请求；② `HTTP_PROXY` 蜜罐监听计数；③ 慢响应与超 `max_bytes` 流（服务端发 >上限字节）测试 | ① 第二次仍被拦截无缓存连接复用；② 蜜罐 `hit_count == 0`；③ 超时抛 `UPSTREAM_TIMEOUT`（`details.phase` 合理）并在 ≤15s 上限内返回，超字节立即中止抛 `PAYLOAD_TOO_LARGE`；`httpx`/`httpcore` `_pool` 锁定断言通过 | Agent（Pytest） | 未验证（步骤 4 计划阶段，尚未执行） | 计划归档至 `docs/test/evidence/M1/M1-5D-r1/`；失败时保留原始命令输出/截图并登记 Bug 或差异，修复重跑后补证归档 |
| 代码静态边界与严格质量门禁通过 | 必验（L1 技术） | `rg` 扫描 `server/app/` 中除 `pinned_http.py` 外是否有 `httpx.AsyncClient(`；运行 `ruff`、`mypy app`、`pytest -W error::DeprecationWarning` | 除 `pinned_http.py` 外无 `httpx.AsyncClient` 构造；三条质量命令 exit 0 | Agent（脚本 + 命令行） | 未验证（步骤 4 计划阶段，尚未执行） | 计划归档至 `docs/test/evidence/M1/M1-5D-r1/`；失败时保留原始命令输出/截图并登记 Bug 或差异，修复重跑后补证归档 |

- **验证步骤**：所有真实 TCP/重定向测试使用 `127.0.0.1` 动态空闲端口临时 `uvicorn.Server`（`asyncio` task 运行）或标准库 HTTP 测试服务器 fixture，teardown 必须 `should_exit=True` 并 `await` 收尾，严禁触碰 5180/18080/5173/8000；HTTPS 自签测试证书优先用本机 `openssl` CLI（若 `openssl version` 可用）在 pytest `tmp_path` 动态生成一次性证书，不引入 `cryptography` 项目依赖，也不把测试私钥写入仓库跟踪目录；若 `openssl` 不可用则使用公开测试用途的预生成 PEM 常量字符串仅在 `tmp_path` 落地供测试服务使用并在测试文档注明。
- **质量门控**：在 `server/` 下 `uv run ruff check .`、`uv run mypy app`、`uv run pytest -W error::DeprecationWarning` 全部 exit 0。
- **验收标准**：
  - `url_guard`/`ip_policy` 纯函数零框架/网络依赖，`pinned_http` 为全后端唯一 `httpx.AsyncClient` 构造点。
  - 51 项 spike 安全断言迁移至正式 Pytest 并新增多 A 全量校验、跨 `allowPrivate` 池隔离、`HTTP_PROXY` 蜜罐零命中断言全部通过。
  - 真实 TCP 测试证明拦截场景零连接到达、放行场景保留原 Host 与 SNI 且总超时/流式字节上限硬生效。
- **基线证据**：无（非重构任务；前置需求与架构基线为已验收 PRD v0.7 与 `M1-3-r2` 技术架构 v1.1）
- **证据落点**：计划统一归档至工作区持久目录 `docs/test/evidence/M1/M1-5D-r1/`（未被 `.gitignore` 忽略，本地持久保留；任务执行后回填实际存在的报告、日志与截图链接，不将长期证据只放在 `%TEMP%` 或 `.artifacts/`）

### 待验证线索

- 2026-12-24 待验证线索：本机是否预装 `openssl` CLI 可用于测试 fixture 即时生成一次性自签证书（避免引入 `cryptography` 包或把测试私钥提交仓库）；验证方式：T-024 实施时执行 `openssl version` 检测，不可用则在测试 `tmp_path` 用纯 Python 写 PEM（内嵌仅限测试用途公开测试向量）并说明来源。
- 2026-12-24 待验证线索：企业代理 `W2M_TRUSTED_PROXY_URL` 非空时固定 IP 后端与 `httpx` HTTP 代理传输的交互（代理模式下 `connect_tcp` 目标为代理服务器而非远端目标）；验证方式：检查 `SafeAsyncHTTPTransport` 在配置代理时的实现路径（代理模式传标准 `proxy` 参数给 `httpx.AsyncClient` 走 `httpx` 原生 HTTPProxy 连接逻辑，不走直连 pinned 池替换或明确区分两条路径），并在文档/注释与测试中如实覆盖代理路径连接代理服务器的正确性。

### 风险与恢复

- **风险**：`W2M_TRUSTED_PROXY_URL` 代理模式下若错误把 `_pool` 替换为只支持固定直连 IP 的自定义 backend，会导致代理隧道 CONNECT 失败——实现时必须区分直连路径（自定义固定 IP pool）与代理路径（标准代理 transport 并文档声明代理解析出口边界变化）。
- **兼容性**：`httpx`/`httpcore` 已锁精确版本；升级这两包必须重跑本任务全部固定 IP/SNI/池隔离回归（写入 `dev-info` 升级门禁，已存在）。
- **回滚/恢复**：删除 `url_guard.py`、`ip_policy.py`、`pinned_http.py` 与对应测试文件即可。

<a id="t-025"></a>
## 编码嗅探 `charset_sniff`、URL 抓取服务 `fetch_service` 与 API-2 路由

任务 ID：T-025

### 目标与边界

#### 目标
打通完整 URL 安全静态抓取后端链路：SSRF 安全出站 → Content-Type 校验 → 10MB 流式上限 → 编码识别/手动指定解码 → 统一 `FetchResponse` 与错误体。

#### 范围内
- `domain/charset_sniff.py`：`decode_html(raw: bytes, header_content_type: str | None = None, forced_charset: str | None = None) -> DecodedHtml`（`text`、`charset`、`warnings`）——顺序：`forced_charset` 非空时先严格按指定编码解码（允许值集合对齐契约：`utf-8`/`gbk`/`gb18030`/`big5` 等，`gbk` 实际用 `gb18030` 解码并如实记录口径，失败抛 `ENCODING_DECODE_FAILED`）；自动模式：① BOM（UTF-8 BOM/`FF FE`/`FE FF`）→ ② 前 4096 字节 ASCII 兼容扫描 `<meta charset=...>` 或 `<meta ... content="...charset=...">` 提取编码标签 → ③ HTTP `Content-Type` 中 `charset=` 参数 → ④ 依次严格尝试 `utf-8`、`gb18030`、`big5` → ⑤ `charset_normalizer.from_bytes(raw).best()` 兜底解码并生成非 UTF-8 警告；候选编码严格解码抛 `UnicodeDecodeError` 继续下一个，`gbk` 标签统一用 `gb18030` 解码并在 `charset`/`warnings` 如实体现
- `services/fetch_service.py`：`fetch_webpage(req: FetchRequestDTO, settings: Settings) -> FetchResponseDTO`——调 `safe_get_stream`（`headers` 带常见桌面 `User-Agent`，`max_bytes` 10MB，`allow_private=req.allow_private`）；响应 `Content-Type` 主类型为 `text/html` 或 `application/xhtml+xml`（大小写不敏感去 `;` 参数）直接接受；`Content-Type` 缺失/为空时读取响应前 512 字节做嗅探（含 `<!doctype html` 或 `<html` 视为 HTML）；明确为非 HTML（`application/pdf`、`image/*`、`application/zip`、`application/octet-stream` 等且字节嗅探非 HTML）抛 `NON_HTML_RESPONSE`（502，消息带实际类型）；调 `decode_html` 解码为 UTF-8 字符串；`baseUrl` 与 `finalUrl` 取最终重定向落地 URL（`finalUrl` 一致），`title` 从 HTML `<title>` 提取（仅信息参考，可为空字符串或按契约 `string` 字段返回），`sourceType` 为 `"url"`
- `fetch_service` 警告生成（`WarningItem[]`，code 按 `api-contract.md` 数据字典 `WarningItem` 允许枚举）：非 UTF-8 编码已转 UTF-8（或手动指定编码生效）、发生重定向（记录跳数，不含敏感 query）、疑似 SPA/JS 空壳 `LIKELY_SPA_SHELL`（HTML 中可见正文文本去标签去 script 后极少（如 <80 字）且 `<script>` 节点多或存在常见 SPA 根节点如 `#app`/`#root` 大段空容器）——只警告不阻断
- `api/errors.py`：统一 `DomainError` → `JSONResponse(status_code=err.http_status, content={"error": {"code": err.code, "message": err.message, "details": err.details or {}, "requestId": 当前 requestId contextvar 值}})`；`RequestValidationError` → `422 INVALID_PARAMS`（`details.issues` 列字段路径与消息，不泄露内部对象）；未知 `Exception` → `500 INTERNAL_ERROR`（记服务端错误日志带 requestId，响应不泄露堆栈细节）
- `api/fetch.py` 与 `api/router.py` 及最小 `main.py`：`POST /api/v1/fetch` 声明 `response_model=FetchResponseDTO`（`response_model_by_alias=True`）与 `Depends(get_settings)`，路由函数仅做参数 → service → 返回（10～30 行内）；创建 `api/router.py` 聚合 `/api/v1` 前缀并先挂 `fetch`；创建最小 `server/app/main.py` 创建 `app = FastAPI(...)`、注册异常处理器与 `include_router`（本任务先保证 API-2 在真实 `app` 上可通过 ASGI 测试，CORS/安全头/SPA/lifespan 完整装配在 T-029 补齐）

#### 范围外
- 后端不做任何 HTML 正文清洗或 Turndown 转换（保留原始 HTML 原文 UTF-8 返回前端处理）
- 不把抓取 HTML 落盘持久保存，不记录 HTML 正文或完整 URL query 到日志
- 不实现 Cookie/登录态抓取或无头浏览器渲染（P0 非目标）

#### 不变项（重构任务必填）
- 无（非重构任务）

### 技术方案

#### 影响位置
- **页面/组件/状态**：无
- **服务端路由/服务/API**：`POST /api/v1/fetch`（API-2，字段 `url`/`allowPrivate`/`forcedCharset` 对齐 `api-contract.md` 5.3）
- **数据模型/迁移/存储**：无持久存储（请求级内存处理）

#### 模块协作（新增模块或跨模块时按需填写）

前端 `fetchByUrl`（5C 已封装）→ `POST /api/v1/fetch` → `fetch_service.fetch_webpage` → `pinned_http.safe_get_stream` + `charset_sniff.decode_html` → 返回 `FetchResponseDTO`（`html`/`baseUrl`/`finalUrl`/`charset`/`warnings` 等按契约字段）→ 前端进入流水线。

#### 实现说明

- 流式大小与读取顺序：在 `safe_get_stream` 已读取受 `max_bytes` 限制的字节后，Content-Type 缺失嗅探前 512 字节直接切片 `body[:512]` 在内存完成（无需二次请求网络），保持单次抓取。
- GBK 编码返回口径：`dev-info`/`tech-arch` 已明确“`gbk` 用 `gb18030` 解码并如实返回”，因此 `charset` 字段如实写实际用于解码的规范名（若 `gb18030` 解码则返回 `'gb18030'`，若契约允许 `'gbk'` 标签展示由前端映射显示 GBK/GB18030；P0-2 用例 2 期望展示检测编码如 `gbk`——对 `.htm` 嗅探若 BOM/meta 声明 `gbk` 按 `gb18030` 超集解码成功且界面可展示检测标签，具体 `charset` 返回值严格按 `charset_sniff` 契约与数据字典枚举核对，确保测试与契约一致）。在写代码前先查 `api-contract.md` 数据字典 `charset` 行允许值，按其枚举值精确实现！
- 手动 `forcedCharset` 严格解码：用户手动选 `utf-8` 而页面实为 GBK 时，严格 UTF-8 解码失败抛 `ENCODING_DECODE_FAILED`（422，提示改选 GBK/GB18030 重试），不能用 `errors='ignore'` 静默吞掉制造乱码。
- `WarningItem` 的 code 值必须在数据字典 `WarningItem.code` 枚举列出的合法值内（若数据字典枚举有限定集合，单测断言每个生成的 warning code 都属于该集合；若契约用描述性枚举列出 `ENCODING_CONVERTED`/`REDIRECTED`/`LIKELY_SPA_SHELL` 等，严格使用其中精确字符串，不自己造 `REDIRECT` vs `REDIRECTED` 拼写差异）。
- 上游非 2xx 状态码（如 403/404/500）由 `pinned_http` 抛 `UPSTREAM_HTTP_ERROR`（`details.upstreamStatus` 透传真实状态码），`fetch_service` 不把它吞成 200；前端收到 403/404 展示对应提示并保留上次结果（P0-1 用例 6）。

#### 权威文档引用
- **API 契约**：[api-contract.md](../../../tech/api-contract.md) 5.3 节（API-2 完整定义）、第 3 节错误码、数据字典 `FetchRequest`/`FetchResponse`/`WarningItem`/`charset` 枚举
- **技术架构**：[tech-arch.md](../../../tech/tech-arch.md) 2.3 节 `charset_sniff`/`fetch_service`/`api` 模块契约、2.4 节编码口径归属
- **环境事实**：[dev-info.md](../../../info/dev/dev-info.md) 2.2 节（`charset-normalizer==3.5.3`）、3 节（API 路由文件规划）
- **项目规则**：[project-rules.md](../../../rules/project-rules.md) 3、4 节（编码嗅探顺序、禁后端 Turndown、日志禁记正文/query）

### 实施步骤

1. 先 Read 核对 `api-contract.md` 数据字典中 `FetchRequest`/`FetchResponse`/`WarningItem` 与 `charset` 的全部字段名和枚举值（记录到实现笔记避免猜枚举）。
2. 实现 `domain/charset_sniff.py` 五级编码嗅探与严格解码（含 BOM 优先、meta 前 4096 字节正则大小写兼容、`gbk`→`gb18030` 解码映射）并写纯函数单测。
3. 实现 `services/fetch_service.py`（调用 `safe_get_stream`、Content-Type/512 字节嗅探判定、`title` 提取、`baseUrl`/`finalUrl` 组装与警告生成）。
4. 实现 `api/errors.py` 三类异常处理器、`api/fetch.py` 薄路由、`api/router.py` 聚合与最小 `main.py`（含异常处理器注册与 `/api/v1` 路由挂载）。
5. 编写 Pytest 测试（全部用 `httpx.AsyncClient(transport=httpx.ASGITransport(app=app), base_url='http://test')` + `app.dependency_overrides[get_settings]` 注入测试配置；对外网络部分用 monkeypatch 替换 `fetch_service` 内 `safe_get_stream` 为受控返回或指向本机动态端口测试站）：① 公网 URL 正常 HTML 200 返回 camelCase 键（断言 JSON 顶层含 `baseUrl`/`finalUrl`/`sourceType` 无 `base_url`）、UTF-8 正文一致；② 无 charset GBK 字节自动嗅探成功中文无乱码（覆盖 P0-1 用例 4），手动 `forcedCharset` 传 GBK 成功、传错 UTF-8 严格失败返回 `422 ENCODING_DECODE_FAILED`；③ `application/pdf` 返回 `502 NON_HTML_RESPONSE`，HTTP 403 上游返回 `502 UPSTREAM_HTTP_ERROR` 且 `details.upstreamStatus == 403`（P0-1 用例 6 后端部分）；④ 空 `url`/`ftp://`/`http://127.0.0.1/`（默认关内网）分别返回对应 `INVALID_URL`/`UNSUPPORTED_PROTOCOL`/`SSRF_BLOCKED`，传多余未知字段返回 `422 INVALID_PARAMS`；⑤ 疑似 SPA 空壳（`<div id=app></div>` + 多 script 正文极少）返回 200 且 `warnings` 含 SPA 提示项；⑥ 超 10MB 流抛 `413 PAYLOAD_TOO_LARGE`；⑦ 触发 `DomainError` 与未知 `Exception` 验证响应结构严格 `{error:{code,message,details,requestId}}` 且 500 不含堆栈字符串。

### 技术输入与交付

- **输入产物**：T-024 `safe_get_stream` 与 `url_guard`；T-023 DTO/`Settings`/`DomainError`/`logging`
- **历史关联**：无（首轮开发，无既有旧版本功能或历史返工任务）
- **输出产物**：`server/app/domain/charset_sniff.py`、`server/app/services/fetch_service.py`、`server/app/api/errors.py`、`server/app/api/fetch.py`、`server/app/api/router.py`、`server/app/main.py`（最小装配）、`server/tests/test_charset_sniff.py`、`server/tests/test_fetch_api.py`（计划路径以代码格式列出，待本任务执行时创建）
- **对接阶段**：步骤 6 URL 主链路真实整合（T-031）与步骤 7/8 测试

### 验证与验收

> 实现前列计划，执行后补实际结果。验证按 [project-rules.md](../../../rules/project-rules.md) 与 [tech-arch.md](../../../tech/tech-arch.md) 的分层工具矩阵执行，必验项与阶段反馈按 `22-stage-gates.md` 验收分工区分。

| 验收内容与依据 | 必验或阶段反馈 | 前置条件与验证步骤 | 预期结果 | 工具或确认人 | 实际结果与判定 | 证据或补证动作 |
|---|---|---|---|---|---|---|
| 编码自动嗅探与手动指定严格解码无乱码、不静默容错（P0-1 用例 4、GBK fixture） | 必验（L1 技术） | 运行 `test_charset_sniff.py` 与 API 测试：无 BOM/meta 的 GBK 中文 HTML、GB18030 生僻字、UTF-8 BOM、meta charset=gb2312、Big5、手动指定错误编码 | 自动嗅探各样本中文正文无 U+FFFD 乱码替换字符；手动指定正确编码成功、指定错误编码返回 `422 ENCODING_DECODE_FAILED`；返回 `charset` 值在契约允许枚举内且反映实际解码 | Agent（Pytest） | 未验证（步骤 4 计划阶段，尚未执行） | 计划归档至 `docs/test/evidence/M1/M1-5D-r1/`；失败时保留原始命令输出/截图并登记 Bug 或差异，修复重跑后补证归档 |
| `POST /api/v1/fetch` 成功路径、上游非 2xx、非 HTML、重定向与 SSRF 错误码及 camelCase 键名符合契约（P0-1 用例 1/5/6 后端侧） | 必验（L1 技术） | 用 ASGI `httpx.AsyncClient` 打 `POST /api/v1/fetch` 覆盖上述 ①～⑦ 场景并检查响应 JSON 键名与 HTTP 状态 | 成功响应 HTTP 200 且键名全 camelCase（`baseUrl`/`finalUrl`/`sourceType`/`allowPrivate` 等精确匹配契约）；错误响应严格 `{error:{code,message,details,requestId}}` 封闭 code 集合；PDF→`NON_HTML_RESPONSE`、403 上游→`UPSTREAM_HTTP_ERROR` 且带 `upstreamStatus`；默认内网请求零外部副作用被拒 | Agent（Pytest ASGI） | 未验证（步骤 4 计划阶段，尚未执行） | 计划归档至 `docs/test/evidence/M1/M1-5D-r1/`；失败时保留原始命令输出/截图并登记 Bug 或差异，修复重跑后补证归档 |
| 疑似 SPA 空壳警告与日志脱敏实际生效（NFR 3.4） | 必验（L1 技术） | 请求含 `?token=TOPSECRETVALUE` 的 SPA 空壳测试 URL 并捕获日志输出 | 200 响应 `warnings` 含 SPA 空壳提示且 HTML 原样保留交前端；日志文本不包含 `TOPSECRETVALUE` 和 HTML 正文片段 | Agent（Pytest caplog） | 未验证（步骤 4 计划阶段，尚未执行） | 计划归档至 `docs/test/evidence/M1/M1-5D-r1/`；失败时保留原始命令输出/截图并登记 Bug 或差异，修复重跑后补证归档 |

- **验证步骤**：全部在 `server/` 下经 `uv run pytest` 运行；涉及真实回环 HTTP 抓取用动态端口临时服务或 monkeypatch 传输函数返回受控字节，不依赖外网稳定性（公网真实抽查留步骤 7/8 控制频次执行）。
- **质量门控**：在 `server/` 下 `uv run ruff check .`、`uv run mypy app`、`uv run pytest -W error::DeprecationWarning` 全部 exit 0。
- **验收标准**：
  - `decode_html` 按既定优先级嗅探编码、严格解码失败不静默忽略，`charset` 与 `WarningItem.code` 与数据字典枚举一致。
  - `POST /api/v1/fetch` 使用 `FetchRequestDTO`/`FetchResponseDTO` 强类型 DTO，响应 camelCase 与契约 100% 一致，整体错误码封闭且 `requestId` 非空。
  - URL 抓取链路不记录敏感 query 或正文日志，所有后端质量门禁 exit 0。
- **基线证据**：无（非重构任务；前置需求与架构基线为已验收 PRD v0.7 与 `M1-3-r2` 技术架构 v1.1）
- **证据落点**：计划统一归档至工作区持久目录 `docs/test/evidence/M1/M1-5D-r1/`（未被 `.gitignore` 忽略，本地持久保留；任务执行后回填实际存在的报告、日志与截图链接，不将长期证据只放在 `%TEMP%` 或 `.artifacts/`）

### 待验证线索

- 2026-12-24 待验证线索：`charset_normalizer` 3.5.3 对极短（如 <30 字节）中文片段的 `best()` 误判率；验证方式：增加短文本 GBK/Big5 测试样本，若兜底误判优先保证前四级 `utf-8`/`gb18030`/`big5` 严格尝试已覆盖常见编码，兜底仅作最后退路。

### 风险与恢复

- **风险**：编码嗅探中把 `gbk` 字符串直接传给 Python `bytes.decode('gbk')` 会因 GBK 生僻字（GB18030 扩展区）失败——必须映射为 `gb18030` 解码。
- **兼容性**：无数据库；API 路径与字段严格匹配冻结契约。
- **回滚/恢复**：回退 `api/` 与 `main.py` 至本任务前状态并删除 `charset_sniff.py`/`fetch_service.py`（不影响 T-024 底座）。

<a id="t-026"></a>
## 受控临时资源存储 `TempStore`（原子落盘、单调时钟 TTL、三重清理与缓存安全索引）

任务 ID：T-026

### 目标与边界

#### 目标
为文件解包资源与图片下载提供统一、安全、防路径穿越、防跨策略缓存串线且到期可靠清理的临时存储层。

#### 范围内
- `TempResourceRecord` 数据模型（强类型 dataclass，`slots=True`）：`resourceId`（`uuid4().hex` 32 位小写 hex）、`setId`（32 hex 分组目录标识）、`fileName`（内部生成的纯 ASCII 安全名）、`absPath: Path`、`mimeType`、`byteSize`、`originKind`（`OriginKind` 枚举：图片缓存/文件包内资源等）、`sourceUrl`（可空，用于缓存键哈希）、`createdMono: float`（`time.monotonic()`）、`ttlSeconds: int` 与状态（`active`/`deleting`/`deleted` 生命周期状态机）
- `TempStore` 类实现架构签名（`__init__(settings: Settings)` 解析规范化 `root` 并确保存在）：`save_bytes(data: bytes, *, file_name: str, mime_type: str, origin_kind, set_id: str | None = None, source_url: str | None = None) -> TempResourceRecord`——校验调用方传入的 `file_name` 必须是服务内部生成的纯 ASCII 安全文件名（拒绝含路径分隔符 `/`/`\`、`..`、盘符冒号、前导点的名字），落盘路径只能为 `tempRoot / setId / fileName`；先写 `<fileName>.part` 文件并 flush/fsync（合理处理）后用 `os.replace` 原子改名为目标文件，最后登记入内存表（写失败清理 `.part` 并抛错，绝不让半截文件以正式文件名可见）
- `get_readable_record(resource_id: str) -> TempResourceRecord`——先用正则 `^[0-9a-f]{32}$` 校验否则抛 `INVALID_RESOURCE_ID`；查内存登记表不存在（或状态非 active）抛 `RESOURCE_NOT_FOUND`；命中但 `time.monotonic() - createdMono > ttlSeconds` 时执行惰性删除后抛 `RESOURCE_EXPIRED`；存在时校验 `Path(absPath).resolve().is_relative_to(root.resolve())` 与磁盘文件真实存在（文件被外部删了按 `RESOURCE_NOT_FOUND` 处理并清理登记项），读取 API 层按返回的 `absPath` 流式发送（路由绝不自行拼路径）
- 固定 TTL 与三重清理：`time.monotonic()` 单调时钟起算固定 TTL（默认 1800s 由 `settings.temp_ttl_minutes` 决定，不随访问续期——固定 TTL 语义）；后台每 60 秒周期扫描 `cleanup_expired()`（提供 `start_background_loop`/`stop` 供 T-029 lifespan 调用，异步 sleep 可取消）；访问时过期惰性删除（上条）；`startup_sweep()` 在应用启动时扫描 `root` 下非本次进程登记的 `resourceSetId` 子目录与孤立 `.part` 文件并清理（应对上次异常退出遗留）；`delete_set(set_id: str)` 删除指定批次全部资源与目录（供文件解析失败 `finally` 整批清理与图片批次替换）；`close()` 尽力清理本次进程创建的临时目录与取消后台任务
- `find_cached_image(canonical_url: str, allow_private: bool) -> CachedImageHit | None`：维护图片缓存索引（键：`sha256(canonical_url)` 加内容/来源区分，值：已 `ready` 的 `TempResourceRecord` 列表或单记录）；命中缓存前**必须对 `canonical_url` 重新执行当次 URL/IP 策略校验**（复用 `url_guard`+DNS 解析+`ip_policy.is_ip_allowed` 校验当前解析 IP 在当次 `allow_private` 下合法——防上次 `allow_private=True` 下载的内网图片被当次 `allow_private=False` 请求通过缓存读出内网资源！）且资源未过期仍可读才返回 `CachedImageHit`，否则返回 `None` 走正常下载

#### 范围外
- 绝不接受客户端传入的文件路径作为读取或写入目标（`absPath` 只由 `root/setId/fileName` 服务端拼装）
- 不用 `time.time()` 墙钟做 TTL 判定（防系统时钟回拨导致永不过期或提前过期）
- 缓存命中绝不跳过 SSRF 策略重查（安全硬约束）

#### 不变项（重构任务必填）
- 无（非重构任务）

### 技术方案

#### 影响位置
- **页面/组件/状态**：无
- **服务端路由/服务/API**：为 API-5（T-029）和 API-3/API-4 提供内部读写对象，接口本身不接收文件路径
- **数据模型/迁移/存储**：文件系统受控临时目录 `<W2M_TEMP_DIR>/<setId>/`（随机 32 hex 子目录）与进程内存登记表/缓存索引

#### 模块协作（新增模块或跨模块时按需填写）

`file_parse_service`（T-027）与 `image_service`（T-028）只调 `store.save_bytes`/`delete_set`/`find_cached_image` 写与登记 → API-5（T-029）只调 `store.get_readable_record(resource_id)` 拿 `TempResourceRecord` 后流式返回 `FileResponse`/字节 → `main.py` lifespan（T-029）调 `startup_sweep` 与 `close`。

#### 实现说明

- 异步锁保护内存字典并发：用 `asyncio.Lock` 保护 `_records` 与 `_image_cache` 的检查-登记临界区（磁盘 `.part` 写入与 `os.replace` 在锁内或锁外设计保持一致：建议先写临时文件完成后在锁内登记并原子改名，避免半登记状态被并发读取；`get_readable_record` 惰性删除时先把状态改为 `deleting` 移出可读映射，再在锁外执行文件 unlink 并置 `deleted`）。
- 根目录边界双保险：所有写入/删除目标先 `.resolve()`，断言 `is_relative_to(self.root.resolve())` 且 `self.root` 本身不被 `close()`/`startup_sweep()` 整个删掉（只清理子目录与文件，保留 `root` 目录本身）。
- `startup_sweep` 只清理 `root` 下匹配 `^[0-9a-f]{32}$` 格式的目录与顶层 `.part` 文件，若用户自定义 `W2M_TEMP_DIR` 指向了一个非本工具专属目录，绝不清理不匹配本工具命名规则的其他文件——安全护栏！
- `find_cached_image` 的 SSRF 重查：远程图片缓存 URL 是域名 URL，重查时需重新 `validate_http_url` 并对 hostname 做 `getaddrinfo` 与 `is_ip_allowed(ip, allow_private)` 全部检查；若当前配置处于受信代理模式无法固定远端 IP，按 `pinned_http` 代理边界同样做 URL/协议白名单与可解析 IP 检查；重查失败直接返回 `None`（或抛 SSRF 错由调用方决定，架构规定“重查策略通过后才复用”——返回 `None` 后进入正常下载会被 `safe_get_stream` 再次拦截返回正确单项错误，链路自洽）。
- 删除过期文件时忽略 `FileNotFoundError`（幂等清理），其他 OS 权限错误记录 warning 日志不使请求崩溃。

#### 权威文档引用
- **API 契约**：[api-contract.md](../../../tech/api-contract.md) 5.6 节与第 3 节 `INVALID_RESOURCE_ID`/`RESOURCE_NOT_FOUND`/`RESOURCE_EXPIRED` 错误码及第 4 节 TTL 常量
- **技术架构**：[tech-arch.md](../../../tech/tech-arch.md) 2.3 节 `TempStore` 签名表、2.4 节临时路径归属、[ADR-002](../../../tech/arch/ADR-002-无持久化会话模型与受控临时资源生命周期.md)
- **环境事实**：[dev-info.md](../../../info/dev/dev-info.md) 6 节受控临时资源目录策略（`root`/`resourceSetId`/TTL/三重清理）与 12 节 `time.monotonic` 口径
- **项目规则**：[project-rules.md](../../../rules/project-rules.md) 4 节（不按客户端路径读盘、缓存复用前重查 SSRF、日志不记敏感值）

### 实施步骤

1. 实现 `OriginKind`、`TempResourceRecord` dataclass 与 `TempStore` 骨架（`__init__` 规范化 `root` 目录创建与权限说明、`_records`/`_locks`）。
2. 实现 `save_bytes`（文件名白名单正则校验 + `.part` 写入 + `os.replace` 原子改名 + 内存登记）与 `get_readable_record`（格式正则 → 查表 → 单调 TTL 惰性过期清理 → `is_relative_to` 与存在性检查）。
3. 实现 `delete_set`、`cleanup_expired`、60 秒周期后台任务（`asyncio.create_task` 可取消）与 `startup_sweep`（只清 32 hex 目录和 `.part` 残留）和 `close`。
4. 实现 `find_cached_image`（URL 规范化哈希键 + 过期过滤 + 当次 DNS/IP `allow_private` 策略重查通过才返回命中）。
5. 编写 Pytest 测试（`W2M_TEMP_DIR` 用 `tmp_path`，monkeypatch `time.monotonic` 模拟时间快进而非真实 sleep 30 分钟）：① 正常保存与读取（断言写完后目录中无 `.part` 残留，模拟写入异常时无正式文件残留且 `.part` 被清理）；② 路径攻击（调用 `save_bytes` 传 `../../evil.png`、`a/b.png` 全被拒；`get_readable_record` 传 `../etc/passwd`、URL 编码串、31 位 hex 抛 `INVALID_RESOURCE_ID`；格式合法的未登记 32 hex 抛 `RESOURCE_NOT_FOUND`）；③ 单调 TTL（`createdMono` 后快进 1801s 调用 `get_readable_record` 抛 `RESOURCE_EXPIRED` 且磁盘文件已删，模拟墙钟 `time.time` 回拨不影响单调判定）；④ `startup_sweep`（预建非本进程 32 hex 子目录和顶层 `.part` 文件、另建一个非本工具命名的 `user-other-dir` 目录，执行 sweep 断言前两者被清而 `user-other-dir` 保留）；⑤ `delete_set` 与 `close` 清理本次进程创建目录；⑥ 缓存 SSRF 隔离（先在 `allow_private=True` 下缓存 `http://127.0.0.1:xxxx/a.png` 的已落盘记录，再以 `allow_private=False` 调 `find_cached_image` 断言返回 `None` 不复用，且以 `allow_private=True` 未过期时返回命中）与并发 `asyncio.gather` 50 个保存/读取请求无脏读半截文件。

### 技术输入与交付

- **输入产物**：T-023 `Settings`/`DomainError`/常量；`url_guard`/`ip_policy`（T-024，供缓存策略重查）
- **历史关联**：无（首轮开发，无既有旧版本功能或历史返工任务）
- **输出产物**：`server/app/services/temp_store.py`、`server/tests/test_temp_store.py`（计划路径以代码格式列出，待本任务执行时创建）
- **对接阶段**：T-027（文件解包落盘）、T-028（图片落盘与缓存）、T-029（API-5 读取与 lifespan 清理）

### 验证与验收

> 实现前列计划，执行后补实际结果。验证按 [project-rules.md](../../../rules/project-rules.md) 与 [tech-arch.md](../../../tech/tech-arch.md) 的分层工具矩阵执行，必验项与阶段反馈按 `22-stage-gates.md` 验收分工区分。

| 验收内容与依据 | 必验或阶段反馈 | 前置条件与验证步骤 | 预期结果 | 工具或确认人 | 实际结果与判定 | 证据或补证动作 |
|---|---|---|---|---|---|---|
| `.part` 原子写入、文件名安全校验与路径逃逸防护（NFR 3.2 落盘与资源安全） | 必验（L1 技术） | 运行 `test_temp_store.py` 写入正常/异常模拟与各类恶意 `file_name`、`resource_id` 用例 | 正式文件均通过 `.part` 原子改名生成且无 `.part` 残留；含路径分隔符或 `..` 文件名全拒；非 32 hex ID 报 `INVALID_RESOURCE_ID`；未登记合法 ID 报 `RESOURCE_NOT_FOUND`；`absPath` 均在 `root` 内 | Agent（Pytest） | 未验证（步骤 4 计划阶段，尚未执行） | 计划归档至 `docs/test/evidence/M1/M1-5D-r1/`；失败时保留原始命令输出/截图并登记 Bug 或差异，修复重跑后补证归档 |
| 固定 TTL 单调时钟判定与启动/周期/惰性/关闭清理不误伤非本工具文件（ADR-002） | 必验（L1 技术） | monkeypatch `time.monotonic` 快进 TTL、调用 `startup_sweep` 与 `close`，并并发删除/读取同一资源 | 单调时钟快进后固定过期（与系统墙钟变化无关），过期读取抛 `RESOURCE_EXPIRED` 并触发清理；启动清理只删 32 hex 子目录与 `.part` 残留不动其他目录；并发读删无未捕获异常 | Agent（Pytest） | 未验证（步骤 4 计划阶段，尚未执行） | 计划归档至 `docs/test/evidence/M1/M1-5D-r1/`；失败时保留原始命令输出/截图并登记 Bug 或差异，修复重跑后补证归档 |
| 图片缓存复用前重查当次 `allowPrivate` SSRF 策略（防内网缓存跨授权泄露） | 必验（L1 技术） | 先用 `allow_private=True` 落盘并写入内网 URL 缓存索引，再用 `allow_private=False` 与 `True` 分别调用 `find_cached_image` | `allow_private=False` 命中返回 `None`（缓存不复用）；`allow_private=True` 且未过期返回有效 `CachedImageHit`；缓存过期后两种均返回 `None` | Agent（Pytest） | 未验证（步骤 4 计划阶段，尚未执行） | 计划归档至 `docs/test/evidence/M1/M1-5D-r1/`；失败时保留原始命令输出/截图并登记 Bug 或差异，修复重跑后补证归档 |

- **验证步骤**：全部文件操作限制在 `tmp_path` 内（测试 fixture 传入临时 `W2M_TEMP_DIR`），测试结束自动由 pytest 回收；不在仓库工作目录写测试临时文件。
- **质量门控**：在 `server/` 下 `uv run ruff check .`、`uv run mypy app`、`uv run pytest -W error::DeprecationWarning` 全部 exit 0。
- **验收标准**：
  - `TempStore` 所有公开方法签名与 `tech-arch.md` 2.3 节一致，磁盘写入先 `.part` 后原子改名，失败不留半截正式文件。
  - `get_readable_record` 仅接受 32 hex `resourceId` 查表取路径并校验根目录包含关系，绝不拼接客户端路径。
  - 单调时钟固定 TTL 与启动/周期/惰性/关闭清理经快进时间测试通过，且只清理本工具规则内文件；图片缓存命中重查当次 SSRF 策略有效。
- **基线证据**：无（非重构任务；前置需求与架构基线为已验收 PRD v0.7 与 `M1-3-r2` 技术架构 v1.1）
- **证据落点**：计划统一归档至工作区持久目录 `docs/test/evidence/M1/M1-5D-r1/`（未被 `.gitignore` 忽略，本地持久保留；任务执行后回填实际存在的报告、日志与截图链接，不将长期证据只放在 `%TEMP%` 或 `.artifacts/`）

### 待验证线索

- 2026-12-24 待验证线索：Windows 下 `os.replace` 替换一个正被 API-5 流式读取（文件句柄未关）的目标文件可能触发 `PermissionError`（内容寻址/唯一文件名正常情况下从不覆盖同名文件）；验证方式：`file_name` 含递增序号与哈希每次新生成不复用同名路径，从设计上消除覆盖占用冲突，并写并发测试确认。

### 风险与恢复

- **风险**：如果 `file_name` 可预测重复，Windows 文件占用或竞态覆盖会导致读到串文件；本任务用调用方传入带序号+短哈希的内部生成名且同一 `setId` 内唯一，或必要时追加唯一短后缀确保目标路径不存在才写。
- **兼容性**：后端重启后内存登记表清空，旧 `resourceId` 访问返回 `RESOURCE_NOT_FOUND`（前端据此提示重新导入，符合 ADR-002 与 PRD 4.2）。
- **回滚/恢复**：删除 `services/temp_store.py` 与测试文件（T-027/T-028/T-029 尚未接入前回退无级联）。

<a id="t-027"></a>
## ZIP/MHTML 安全解析规则、文件解析服务 `file_parse_service` 与 API-3 路由

任务 ID：T-027

### 目标与边界

#### 目标
安全解析浏览器另存的 `.html/.htm`、`.mhtml/.mht`、`.zip` 为统一 UTF-8 主 HTML 与可预览/可映射的包内资源清单，严守解压与大小红线。

#### 范围内
- `domain/archive_rules.py`：`inspect_zip_entry(info: ZipInfo) -> EntryDecision`（文件名 `\`→`/` 规范化，拒绝 `..` 路径段、前导 `/`、盘符 `^[A-Za-z]:`、UNC `//` 路径；符号链接检查 `stat.S_ISLNK(info.external_attr >> 16)`；加密标志 `info.flag_bits & 0x1` 抛 `ZIP_ENCRYPTED`；拒绝非普通文件非常规类型；目录条目识别）；`select_main_html(candidates, zip_stem)`（优先级：① 包根目录 `.html`/`.htm` ② 文件名去扩展名等于 ZIP 主文件名 ③ 不在 `_files`/`*_files`/`files` 等资源目录下且正文文本量较大者；忽略 `__MACOSX/`、`.DS_Store`；同优先级按相对路径字典序取最小保证确定性；多候选时标记附 `ZIP_MAIN_HTML_FALLBACK` 警告）；`map_resource_disk_name(index, digest_hex, kind, ext)` 生成 `res-001-a1b2c3d4.png` 类安全纯 ASCII 磁盘名（不用 ZIP 原始文件名拼磁盘路径）
- ZIP 流式解压策略（在 `archive_rules` 提供流式复制/解压辅助函数供 service 调用）：先用 `zipfile.ZipFile` 读中央目录，捕获 `BadZipFile`/CRC 错误抛 `ZIP_CORRUPT`；条目总数 >2000 抛 `ZIP_LIMIT_EXCEEDED`；**不信任 `ZipInfo.file_size`**，逐条目 `zf.open(info)` 按 256KB 分块读取累计真实解压字节，任一时刻累计 >50MB 立即中止并抛 `ZIP_LIMIT_EXCEEDED`（调用方 `finally` 整批清理临时目录）；所有条目路径通过 `inspect_zip_entry` 后才写盘（`.part` 或先校验再写临时目录，任一条目失败清理整批）
- `domain/mhtml_parser.py`：`parse_mhtml_parts(raw: bytes) -> MhtmlParseResult`——用标准库 `email.message_from_bytes(raw, policy=email.policy.default)` 解析，捕获解析异常抛 `MHTML_CORRUPT`；递归 `.walk()` 或显式栈遍历累计部件总数 ≤5000 且嵌套深度 ≤10（超限抛 `MHTML_CORRUPT`）；定位主 `text/html` 部件（优先非嵌套 `start` 资源根正文或与根 MIME `start` 参数匹配部件，多 HTML 时优先 `Content-Location` 非图片/样式资源路径者；无 `text/html` 抛 `MHTML_NO_HTML`）；用 `part.get_payload(decode=True)` 正确处理 `quoted-printable` 与 `base64` 传输编码（QP 解码注意软换行 `=\n` 由 email 标准解码处理）；建立多别名索引键：原始 `Content-Location`（去首尾空白与尖括号 `<...>`）、相对主页面 `Content-Location` `urljoin` 绝对化形式、URL decode 形式、`Content-ID`（去尖括号加 `cid:` 前缀与原样 `cid:<id>` 两种形式）；收集非主 HTML 的 `image/*`、`text/css`、`font/*` 内嵌部件字节与类型
- `services/file_parse_service.py`：`parse_uploaded_file(stream, filename, forced_charset, store, settings)`——0 字节返回 `400 INVALID_PARAMS` 且 `details.reason = "EMPTY_FILE"`、`message = "上传的文件为空（0 字节）"`；按 `filename` 小写扩展名分支（`.html`/`.htm`、`.mhtml`/`.mht`、`.zip`），不在允许扩展名集合返回 `415 UNSUPPORTED_FILE_TYPE`；流式写入本次独立上传临时文件（受 `store` 根下临时目录管理）累计字节 ≤20MB（超限即删临时文件抛 `413 PAYLOAD_TOO_LARGE`）；扩展名与真实内容交叉核验（`.zip` 必须可按 `ZipFile` 打开且非 `%PDF-` 头伪装，非 ZIP 结构抛 `ZIP_CORRUPT`；`.mhtml` 必须含 MIME 多部分结构否则抛 `MHTML_CORRUPT`；`.pdf` 魔数 `%PDF-` 改扩展名直接 `UNSUPPORTED_FILE_TYPE`；扩展名 `.html` 按 HTML 读取，不做隐式跨格式猜测）
- `baseUrl` 与资源映射：`.html/.htm` 从 HTML 依次提取合法 http(s) `<!-- saved from url=(n)URL -->` 注释、`<link rel="canonical" href>`、`<meta property="og:url" content>` 作为 `baseUrl`，找不到为 `""`（绝不填 `http://127.0.0.1` 或 `w2m.local`）；`.mhtml` 取主 HTML 部件合法绝对 http(s) `Content-Location` 否则回退页面 URL，仍无则 `""`；`.zip` 同样优先 `saved from url` 注释 → `canonical` → `og:url`，无则 `""`（无 `baseUrl` 时按 `api-contract` 允许 `NO_BASE_URL` 类警告提示相对链接需另设基准——先核对数据字典 `WarningItem.code` 允许值再使用精确 code，绝不发明枚举外 code）。ZIP 内嵌资源登记：忽略主 HTML 自身（或按契约提取图片/css/字体资源文件与资源目录文件），资源磁盘名由魔数/类型安全映射生成（`kind` 为 `image`/`stylesheet`/`font`/`other`），图片魔数非图片的伪扩展名文件跳过按图片登记并计 warning，登记进 `TempStore` 得 `resourceId`
- `EmbeddedResource[]` 构建（严格按 `api-contract.md` 5.4）：每项含 `resourceId`（32 hex）、`kind`（`"image"`/`"stylesheet"`/`"font"`/`"other"`）、`refs`（至少含包内规范化相对路径如 `index_files/a.png`、以 `./`/`../` 相对主 HTML 目录解析前的原始 `src` 值、以及扫描主 HTML 中 `src`、`data-src`、`href`、`poster`、`srcset` 候选值精确命中的原始属性字符串，同时含 URL decode 与 `\`→`/` 形式）、`resolvedUrl`（若 `baseUrl` 非空合法 http(s)，对命中该资源的原始属性值 `rawAttr` 用 `new URL` 等价 `urljoin(baseUrl, rawAttr)` 解析出的原始在线绝对 URL，多值取首个，无法确定则为 `None`）、`previewUrl`（相对路径字符串 `/api/v1/resources/<resourceId>`）、`mimeType`、`byteSize`
- 返回 `FileParseResponseDTO`：`sourceType`（`.htm` 归为 `"html"`）、`html`（UTF-8 主 HTML 原文，保留原始相对引用和 `<style>` 不做清洗）、`baseUrl`、`title`（`<title>` 文本或 `None`）、`charset`、`warnings`、`resourceSetId`（32 hex）、`resources`；任何解析失败在 `finally` 中调用 `store.delete_set(resourceSetId)` 清理本次已登记临时资源与目录不留半截残留
- `api/files.py` 与 `api/router.py` 更新：`POST /api/v1/files/parse` 用 `file: UploadFile = File(...)` 与 `forced_charset: str | None = Form(default=None, alias="forcedCharset")`（`extend-immutable-calls` 已配置 Ruff 放行），`response_model=FileParseResponseDTO`；路由薄层把上传流与文件名传给 service 后返回 DTO

#### 范围外
- 不将 ZIP 内原始路径拼接为磁盘写入路径（只写服务端生成的 `res-xxx` 安全文件名，原路径仅存内存映射 `refs`）
- 不把服务端磁盘绝对路径 `absPath` 返回给前端（响应中只有 `previewUrl`/`resourceId`）
- 不做隐式跨格式猜测（`.pdf` 改名 `.zip` 直接拒绝，纯 HTML 改名 `.mhtml` 按 `MHTML_CORRUPT` 返回）

#### 不变项（重构任务必填）
- 无（非重构任务）

### 技术方案

#### 影响位置
- **页面/组件/状态**：无
- **服务端路由/服务/API**：`POST /api/v1/files/parse`（API-3，multipart 字段 `file`/`forcedCharset`，挂载到 `/api/v1` 的 `api/router.py`）
- **数据模型/迁移/存储**：`TempStore` 中的临时资源文件（TTL 30 分钟、失败即清）

#### 模块协作（新增模块或跨模块时按需填写）

前端上传文件 → API-3 返回 `FileParseResponseDTO` → 前端构造 `SourceDocument`（`resources` 匹配 `refs`）并用 `previewUrl` 渲染左栏预览、用 `resourceId` 走 `sourceType='resource'` 在 `local` 图片模式零外网落盘（5C 消费契约已由 tech-arch 10.1 P0-2 冻结）。

#### 实现说明

- 文件类型与大小顺序：上传流写临时文件时边写边计字节，一旦 >20MB 立即停止读取并删除临时文件抛 `PAYLOAD_TOO_LARGE`（在解析 ZIP/MHTML 之前完成大小预检）；解压 ZIP 总字节另按 ≤50MB 单独流式计数（20MB 压缩包完全可能解压超 50MB 炸弹）。
- ZIP 主 HTML 与资源相对位置匹配：`EmbeddedResource.refs` 生成时必须考虑 HTML 中写法多样性（如 `./index_files/a.png`、`index_files/a.png`、完整路径），通过收集“主 HTML 各图片标签原始 `rawAttr` 字符串，若 `rawAttr` 经包内路径规范化解析（基于主 HTML 在 ZIP 内的目录前缀 posixpath.normpath）恰好等于某解压资源的包内路径，则把该 `rawAttr` 同时加入该资源的 `refs` 并用它计算 `resolvedUrl`”——这与 `api-contract.md` 5.4 `rawAttr` 规则完全吻合。
- `srcset` 扫描入 `refs`：按逗号拆候选取 URL 部分去空白后加入属性匹配候选集。
- `forcedCharset` Form 参数校验：不在契约允许编码值集合时由 DTO/Literal 或路由显式检查抛 `422 INVALID_PARAMS`（不是 500）；`alias="forcedCharset"` 保证前端 camelCase 表单字段被正确接收。
- 解析失败临时资源清理：用 `try ... except Exception: await store.delete_set(set_id); raise` 包裹整个资源登记流程，确保 ZIP 第 50 个资源失败时前 49 个已登记文件也被删除。

#### 权威文档引用
- **API 契约**：[api-contract.md](../../../tech/api-contract.md) 5.4 节（API-3 完整规则与 `EmbeddedResource` 字段定义）、第 3 节 ZIP/MHTML/上传错误码与第 4 节限额
- **技术架构**：[tech-arch.md](../../../tech/tech-arch.md) 2.3 节 `archive_rules`/`mhtml_parser`/`file_parse_service` 契约、10.1 节 P0-2 行
- **环境事实**：[dev-info.md](../../../info/dev/dev-info.md) 8 节（合成 MHTML/ZIP 测试数据内存生成方法）
- **项目规则**：[project-rules.md](../../../rules/project-rules.md) 4 节（Zip Slip/符号链接/解压炸弹防护、后端禁按用户传入路径读盘）

### 实施步骤

1. 实现 `domain/archive_rules.py`（路径/链接/加密预检、流式字节计数复制、主 HTML 排序选择与磁盘名映射）与纯函数单测。
2. 实现 `domain/mhtml_parser.py`（MIME 递归遍历限制、QP/base64 解码、主 HTML 选择与多别名索引）与合成 MHTML 单测（含嵌套 `multipart/related` 与 `cid:`/`Content-Location`）。
3. 实现 `services/file_parse_service.py` 三分支解析、`baseUrl` 优先级提取（找不到为 `""`）、`EmbeddedResource`（`refs`/`resolvedUrl`/`previewUrl`）构建、警告生成与失败整批清理。
4. 实现 `api/files.py`（`file`/`forcedCharset` multipart alias）并挂入 `api/router.py` 的 `/api/v1` 聚合器。
5. 编写 Pytest 测试（用 `io.BytesIO` 程序动态生成合成文件，不写用户目录）：① UTF-8 `.html` 200 转换数据结构正确（P0-2 用例 1 后端）；② 无 BOM/meta GBK `.htm` 中文无乱码且返回检测编码（P0-2 用例 2）；③ Chrome 风格 `.mhtml`（base64 图片 + quoted-printable HTML + `Content-Location`/`Content-ID`）提取正文与图片 `previewUrl`，图片在左栏预览引用替换所需字段齐全，链接基准 `baseUrl` 为原页面 URL（P0-2 用例 3 后端）；④ 含 `index.html` 与 `index_files/` 图片的 `.zip` 定位主 HTML 并映射资源 `refs`/`resolvedUrl`（`resolvedUrl` 基于页面 URL 而非解压目录，`previewUrl` 为 `/api/v1/resources/<id>`）（P0-2 用例 4 后端）；⑤ 含 `../../evil.html`、绝对路径 `/evil.html`、盘符 `C:/evil.html`、UNC `//share/x`、符号链接位 `ZipInfo`、加密 flag、伪造 `file_size` 小但真实解压超 50MB 的 ZIP 全部返回对应 `400 ZIP_SLIP_DETECTED`/`ZIP_ENCRYPTED`/`ZIP_LIMIT_EXCEEDED`，断言临时目录中无任何测试目录外文件生成且本次 `resourceSetId` 目录被清空（P0-2 用例 5）；⑥ `.pdf`（含改名 `.zip` 的 PDF）、空 0 字节文件、无 HTML 的 ZIP、损坏 MHTML 分别返回 `UNSUPPORTED_FILE_TYPE`/`INVALID_PARAMS`（`details.reason='EMPTY_FILE'`）/`ZIP_NO_HTML`/`MHTML_CORRUPT`（P0-2 用例 6 后端）；⑦ 20MB 上传超限返回 `413 PAYLOAD_TOO_LARGE`；⑧ multipart 传 camelCase `forcedCharset` 生效。

### 技术输入与交付

- **输入产物**：T-026 `TempStore`（`save_bytes`/`delete_set`）、T-025 `charset_sniff`/`decode_html`、T-023 DTO/常量
- **历史关联**：无（首轮开发，无既有旧版本功能或历史返工任务）
- **输出产物**：`server/app/domain/archive_rules.py`、`server/app/domain/mhtml_parser.py`、`server/app/services/file_parse_service.py`、`server/app/api/files.py`、`server/app/api/router.py`（挂接 files 子路由）、`server/tests/test_archive_rules.py`、`server/tests/test_mhtml_parser.py`、`server/tests/test_files_api.py`（计划路径以代码格式列出，待本任务执行时创建）
- **对接阶段**：步骤 6 文件导入整合（T-032）与步骤 8 真实另存样本测试

### 验证与验收

> 实现前列计划，执行后补实际结果。验证按 [project-rules.md](../../../rules/project-rules.md) 与 [tech-arch.md](../../../tech/tech-arch.md) 的分层工具矩阵执行，必验项与阶段反馈按 `22-stage-gates.md` 验收分工区分。

| 验收内容与依据 | 必验或阶段反馈 | 前置条件与验证步骤 | 预期结果 | 工具或确认人 | 实际结果与判定 | 证据或补证动作 |
|---|---|---|---|---|---|---|
| HTML/MHTML/ZIP 三种格式解析、编码归一与资源映射字段正确（P0-2 用例 1/2/3/4 后端部分） | 必验（L1 技术） | 用合成 `.html`/GBK `.htm`/QP+base64 MHTML/含 `_files` ZIP 调 API-3 并断言 200 响应字段与映射 | 主 HTML 为 UTF-8 无乱码、保留原始结构；`sourceType`/`charset`/`baseUrl`/`title` 符合契约；`resources` 每项含 `resourceId`/`kind`/`refs`/`resolvedUrl`/`previewUrl`/`mimeType`/`byteSize`，`resolvedUrl` 按原页面基准解析（无基准为 `null` 而非伪造本机地址），`previewUrl` 为 `/api/v1/resources/<32hex>` | Agent（Pytest ASGI） | 未验证（步骤 4 计划阶段，尚未执行） | 计划归档至 `docs/test/evidence/M1/M1-5D-r1/`；失败时保留原始命令输出/截图并登记 Bug 或差异，修复重跑后补证归档 |
| Zip Slip、符号链接、加密、伪造大小炸弹与上传超限全部拒绝且不写出目录外、失败清理彻底（P0-2 用例 5） | 必验（L1 技术） | 运行恶意 ZIP 参数化测试并在请求后检查临时根目录与测试父目录文件清单 | 所有恶意样本返回预期 400/413 错误码；测试根目录外零新增文件；临时根下本次失败 `resourceSetId` 目录与 `.part` 均被清理（目录为空或只剩先前合法批次） | Agent（Pytest） | 未验证（步骤 4 计划阶段，尚未执行） | 计划归档至 `docs/test/evidence/M1/M1-5D-r1/`；失败时保留原始命令输出/截图并登记 Bug 或差异，修复重跑后补证归档 |
| 不支持格式、空文件、无 HTML 包与损坏文件返回精确业务错误码（P0-2 用例 6 后端） | 必验（L1 技术） | 提交 `.pdf`、改名 `.pdf` 为 `.zip`、0 字节文件、无 html 的 zip、损坏 mhtml 与非法 `forcedCharset` | 分别返回 `415 UNSUPPORTED_FILE_TYPE`、`415`、`400 INVALID_PARAMS`（`details.reason='EMPTY_FILE'`）、`400 ZIP_NO_HTML`、`400 MHTML_CORRUPT`、`422 INVALID_PARAMS`；响应均为统一 `{error}` 结构 | Agent（Pytest） | 未验证（步骤 4 计划阶段，尚未执行） | 计划归档至 `docs/test/evidence/M1/M1-5D-r1/`；失败时保留原始命令输出/截图并登记 Bug 或差异，修复重跑后补证归档 |
| 真实 `TempStore` 解析后的资源能通过 `resourceId` 从登记表读取（为 API-5 预热契约） | 必验（L1 技术） | 解析 ZIP 成功后从响应取第一个 `resourceId` 调 `store.get_readable_record` 读取字节比对 | 读取字节与 ZIP 内原图片字节完全一致，`mimeType`/`byteSize` 一致，响应不含 `absPath` 字段 | Agent（Pytest） | 未验证（步骤 4 计划阶段，尚未执行） | 计划归档至 `docs/test/evidence/M1/M1-5D-r1/`；失败时保留原始命令输出/截图并登记 Bug 或差异，修复重跑后补证归档 |

- **验证步骤**：在 `server/` 下用 `uv run pytest` 执行；所有合成压缩包/归档在内存 `io.BytesIO` 生成，服务端临时目录指向 pytest `tmp_path`。
- **质量门控**：在 `server/` 下 `uv run ruff check .`、`uv run mypy app`、`uv run pytest -W error::DeprecationWarning` 全部 exit 0。
- **验收标准**：
  - `archive_rules` 与 `mhtml_parser` 不依赖 FastAPI 独立可测，所有路径/符号链接/加密/炸弹防护与大小上限流式强制生效。
  - 失败解析整批清理临时资源无残留，`baseUrl` 只取真实合法来源（缺失为 `""`），绝不伪造本机 URL。
  - `EmbeddedResource` 的 `refs`/`resolvedUrl`/`previewUrl` 完整支持前端左栏预览与本地落盘映射，API-3 契约字段 camelCase 全部匹配。
- **基线证据**：无（非重构任务；前置需求与架构基线为已验收 PRD v0.7 与 `M1-3-r2` 技术架构 v1.1）
- **证据落点**：计划统一归档至工作区持久目录 `docs/test/evidence/M1/M1-5D-r1/`（未被 `.gitignore` 忽略，本地持久保留；任务执行后回填实际存在的报告、日志与截图链接，不将长期证据只放在 `%TEMP%` 或 `.artifacts/`）

### 待验证线索

- 2026-12-24 待验证线索：Edge“网页，全部”保存的 `.zip` 中主 HTML 的 `saved from url` 注释编码或 `Content-Location` 与实际目录层级差异（例如 `_files` 目录名被浏览器改为 `文件名_files`）对 `refs`/`resolvedUrl` 的影响；验证方式：步骤 6 T-032 使用真实 Chrome/Edge 另存 `.zip` 样本实测并在此规则上补强 `rawAttr` 精确匹配映射（已在契约内）。

### 风险与恢复

- **风险**：把包内相对路径直接拼到 `baseUrl` 解析 `resolvedUrl` 若未考虑主 HTML 在 ZIP 内的子目录偏移会产生错误在线地址；必须按契约用 HTML 原始 `rawAttr` 相对页面 `baseUrl` 解析。
- **兼容性**：无
- **回滚/恢复**：移除 `router.py` 中 files 路由挂载并删除本任务新增 domain/service/api 文件与测试。

<a id="t-028"></a>
## 图片魔数/SVG 安全校验、批量下载服务 `image_service` 与 API-4 路由

任务 ID：T-028

### 目标与边界

#### 目标
在完全复用 SSRF 固定 IP 防线的前提下安全获取/落盘图片，严格保证魔数真实、SVG 安全、限额不超限、单项失败不拖垮整批且返回结构满足恒等式。

#### 范围内
- `domain/image_guard.py`：`detect_image_format(data: bytes) -> ImageFormat | None`（JPEG `FF D8 FF`→`jpg`/`image/jpeg`、PNG `89 50 4E 47 0D 0A 1A 0A`→`png`、GIF `GIF87a`/`89a`→`gif`、WebP `RIFF....WEBP`（偏移 0 RIFF 且偏移 8 WEBP）→`webp`、BMP `BM`→`bmp`、AVIF（偏移 4 `ftyp` 且 brand `avif`/`avis`）→`avif`、ICO `00 00 01 00`→`ico`，SVG 以文本/XML 特征识别后走专门 SVG 分支）；`is_html_like(data: bytes) -> bool`（去前导空白/BOM 后检测 `<!doctype html`、`<html`、`<head`、`<body` 等 HTML 文本头，识别 HTTP 200 返回 HTML 防盗页）；`sanitize_svg_strict(data: bytes) -> bytes`——预筛字节 ≤2MB，小写文本预检含 `<!doctype`/`<!entity`/`<script`/`javascript:`/`<foreignobject` 直接拒绝（抛 `DomainError('SVG_UNSAFE', 200 内部单项码...)` 或用领域专用异常携带 code `SVG_UNSAFE` 供 service 转单项 error）；用 `defusedxml`（`forbid_dtd=True` 解析）+ 白名单标签（如 `svg`/`g`/`path`/`rect`/`circle`/`ellipse`/`line`/`polyline`/`polygon`/`defs`/`linearGradient`/`radialGradient`/`stop`/`text`/`tspan`/`title`/`desc` 等安全绘图标签）与属性（排除一切 `on*` 事件、`href`/`xlink:href` 除非为纯 `#` 内部锚点或 `data:image/...` 安全位图？为 fail-closed 最稳妥仅允许 `#` 内部引用与无外部 URL 属性）+ 剔除 `style` 中 `url(`/`expression(` 外部引用 → 用 `xml.etree.ElementTree` 仅对**已验证过的白名单元素与属性**重新序列化输出干净 SVG bytes；任何解析失败或白名单外内容抛 `SVG_UNSAFE`
- `services/image_service.py`：`download_image_batch(req: ImageDownloadRequestDTO, store: TempStore, settings: Settings, cancel_event: asyncio.Event | None = None) -> ImageBatchResponseDTO`——整体参数校验：去重前 `items` 为空抛 `400 BATCH_EMPTY`，`len(items) > 200` 抛 `400 BATCH_ITEMS_EXCEEDED`（按原始 items 长度还是去重后？契约第 4 节写 `items.length > 200` 或 `==0` 后端整批拒绝——后端严格按请求 `items.length` 0 或 >200 整批拒；同批内重复 URL 归一去重下载但结果按契约映射各 `clientKey` 项，注意 PRD 说前端先去重提交 1–200，后端对重复 `clientKey` 拒绝 `INVALID_PARAMS` 防歧义，重复 URL 不同 `clientKey` 可合并下载或分别映射同文件。按 `api-contract.md` 5.5 表格对 `clientKey` 约束精确实现）
- `sourceType` 三分支处理：① `url`：先查 `store.find_cached_image(canonical_url, req.allow_private)`（内部已重查当次 SSRF）命中直接复用返回 `ready`；未命中走 `safe_get_stream(url, allow_private=req.allow_private, headers={User-Agent: 桌面UA}（首次不带 Referer）, max_bytes=10MB, connect_timeout=5, total_timeout=15, referer_retry_base=req.baseUrl（合法 http(s）才传）, settings=settings)`——其中 403 带 `Referer: baseUrl` 重试一次与 `safe_get_stream` 的 `referer_retry_base` 对齐**且共享单张 15s 总预算**；② `data`：解析 `data:image/...;base64,` 前缀并 `base64.b64decode(..., validate=True)`，非法前缀/解码异常/超 10MB 返回单项 `INVALID_DATA_URI`；解码字节走与远程下载**完全相同**的魔数/SVG/假图校验与落盘流程，**零外网请求**；③ `resource`：用 `sourceResourceId` 调 `store.get_readable_record` 读取已登记包内资源字节（捕获 `RESOURCE_NOT_FOUND`/`RESOURCE_EXPIRED`/`INVALID_RESOURCE_ID` 转为该单项失败 `error.code` 原码），读取后走同一魔数/SVG 校验落盘到本图片批次目录，**零外网请求**
- 下载图片格式校验统一出口：远程响应或解码字节先 `is_html_like` 或非魔数 → 单项失败 `NON_IMAGE_CONTENT`（若是无法识别非 HTML 二进制则 `UNSUPPORTED_IMAGE_FORMAT`）；落盘扩展名**只由 `detect_image_format` 魔数结果决定**（如 `wx_fmt=jpeg` 无扩展名 URL 落盘为 `.jpg`）；SVG 走 `sanitize_svg_strict` 成功才存 `.svg`（清洗失败记 `SVG_UNSAFE` 不落盘）；落盘文件名 `img-<三位批次序号>-<sha256(url或内容)前8位小写hex>.<真实扩展>`（如 `img-001-a1b2c3d4.jpg`），`file_name` 交 `store.save_bytes` 原子落盘，`localPath`（按契约字段名 `fileName`/`localPath` 以 `api-contract.md` 5.5 响应表为准）给出 `images/<fileName>`
- 并发与限额预算：单 HTTP 批次内部用 `asyncio.Semaphore(settings.image_concurrency)`（默认 5，配置范围 1–6）并发下载，同时用信号量/计数锁维护本批累计落盘字节 ≤100MB（超出后未开始项直接标 `status='failed'`、`error.code='BATCH_BYTES_LIMIT_REACHED'` 并计入 `summary.skipped`）；单张流式超 10MB 标 `IMAGE_TOO_LARGE` 并删临时残片；批次总墙钟 deadline 120s 到达未完成项标 `BATCH_DEADLINE_EXCEEDED` 计入 `skipped`；客户端断开/请求取消（`cancel_event` 或请求 task 取消）立即中止未完成下载并尽力清理未提交 `.part` 临时文件
- 单项错误码映射（仅出现在 `items[i].error.code`，整批 HTTP 仍 200）：`INVALID_URL`/`UNSUPPORTED_PROTOCOL`/`SSRF_BLOCKED`（重定向被拦也归 `SSRF_BLOCKED` 且 `details.redirected=true`）/`DNS_RESOLVE_FAILED`/`UPSTREAM_CONNECT_FAILED`/`UPSTREAM_TIMEOUT`/`UPSTREAM_HTTP_ERROR`（`details.upstreamStatus`）/`NON_IMAGE_CONTENT`/`UNSUPPORTED_IMAGE_FORMAT`/`IMAGE_TOO_LARGE`/`BATCH_BYTES_LIMIT_REACHED`/`BATCH_DEADLINE_EXCEEDED`/`SVG_UNSAFE`/`INVALID_DATA_URI`；成功项 `status='ready'` 且 `error=None`，失败项 `status='failed'` 且 `error={code,message,details}` 非空；汇总严格满足 `summary.total == len(items)`、`summary.ready + summary.failed == summary.total`，`summary.skipped` 为因限额/deadline 跳过的子集计数
- `api/images.py`：`POST /api/v1/images/download` 声明 `response_model=ImageBatchResponseDTO`，路由薄层注入 `TempStore`（用 FastAPI `Depends` 获取或从 `app.state` 取 T-029 生命周期实例——本任务先在 `main.py`/`api/deps.py` 提供 `get_temp_store` 依赖：请求级或应用级单例。为 TTL 登记表一致性，必须是**应用级共享单例 `TempStore`**（放 `app.state.temp_store` 并在 `main.py` 创建注入，或 `get_temp_store` 懒初始化单例），绝不能每请求 new 一个 `TempStore` 导致 API-5 查不到其他请求写入的登记表！）

#### 范围外
- 不把单项图片下载失败转成整批 4xx/5xx（仅空列表/>200/参数结构非法等整体错误返回 4xx）
- 不信任 URL 扩展名或响应 `Content-Type` 决定落盘后缀，绝不用远端 URL 文件名拼本地路径
- 不下载图片时携带 Cookie；不重试超过 1 次防盗链 Referer（且共享 15s 总预算）

#### 不变项（重构任务必填）
- 无（非重构任务）

### 技术方案

#### 影响位置
- **页面/组件/状态**：无
- **服务端路由/服务/API**：`POST /api/v1/images/download`（API-4，契约 `api-contract.md` 5.5）
- **数据模型/迁移/存储**：`TempStore` 落盘的 `images/` 对应源字节文件与图片缓存索引

#### 模块协作（新增模块或跨模块时按需填写）

前端 `sessionController` 10 项子批串行调 API-4 → `image_service`（复用 `pinned_http`+`TempStore`+`image_guard`）→ 返回逐项 `ready`/`failed` 与受控 `resourceId` → 前端仅把 `ready` 项改写为 `images/<fileName>` 并保存字节供导出。

#### 实现说明

- 响应字段名严格按 `api-contract.md` 5.5 节输入/输出表格逐项核对（如 `localPath`/`fileName`、`resourceId`/`previewUrl`、`clientKey` 回传键名均以契约表格为准，实施第一步必须逐字段生成核对清单，禁止凭记忆另造近义字段名）。
- `TempStore` 单例依赖：在 `main.py` 创建应用级 `app.state.temp_store = TempStore(settings)` 并在 `api/deps.py` 定义 `def get_temp_store(request: Request) -> TempStore: return request.app.state.temp_store`（`Depends` 注入各路由）；测试中用 `app.dependency_overrides[get_temp_store]` 注入 `tmp_path` 实例。本任务同步把 `get_temp_store` 接好（T-029 lifespan 再补启动清理与关闭钩子）。
- SVG `defusedxml` 用法：用 `defusedxml.ElementTree.fromstring(data, forbid_dtd=True, forbid_entities=True, forbid_external=True)`（核对 `defusedxml` 0.7.1 `ElementTree.fromstring` 实际支持参数名，按其公开签名传参）解析后**不信任原树直接 tostring**，而是新建白名单树逐个复制允许的 tag 与允许的 attribute（去除命名空间异常标签、`on*`、`style` 内 `url(`、外部 `href`）后序列化。
- 远程图片单项超时/字节限额错误在 `pinned_http` 抛 `PAYLOAD_TOO_LARGE` 时映射为图片单项 `IMAGE_TOO_LARGE`（`PAYLOAD_TOO_LARGE` 是整体码，不放进图片单项 `error.code`！图片单项超 10MB 契约规定用 `IMAGE_TOO_LARGE`）。
- 取消处理：捕获 `asyncio.CancelledError` 时先取消内部 task group/未完成任务并 `await` 清理再重新抛出 `CancelledError`（不吞掉 CancelledError 返回假 200）；若是应用自定义 `cancel_event` 置位则把剩余项按取消规则处理或中断返回已完成部分（与 5B 取消契约一致，HTTP 请求被前端 abort 时 FastAPI/ASGI 任务取消触发 `CancelledError`）。

#### 权威文档引用
- **API 契约**：[api-contract.md](../../../tech/api-contract.md) 5.5 节（API-4 输入/输出/错误全部表格）与第 3.1/3.2 节整体 vs 图片单项错误码表
- **技术架构**：[tech-arch.md](../../../tech/tech-arch.md) 2.3 节 `image_guard`/`image_service` 契约、10.1 节 P0-9 行、[ADR-004](../../../tech/arch/ADR-004-安全出站抓取固定IP连接与内容沙箱防线.md)
- **环境事实**：[dev-info.md](../../../info/dev/dev-info.md) 8 节（魔数与 SVG 测试 fixture 构造方法）
- **项目规则**：[project-rules.md](../../../rules/project-rules.md) 4 节（图片 SSRF 同防线、魔数决定文件名后缀、SVG 消毒或拒绝、防盗链 Referer）

### 实施步骤

1. 先逐字段读取核对 `api-contract.md` 5.5 节 `ImageDownloadRequest`/`ImageItemResult`/`summary` 字段表与单项错误码表，生成字段清单核对文件；实现 `api/deps.py` `get_temp_store` 并在 `main.py` 初始化 `app.state.temp_store`。
2. 实现 `domain/image_guard.py`（8 类魔数、HTML 假图识别、SVG 预检 + `defusedxml` + 白名单重序列化）与参数化单测（JPEG/PNG/GIF/WebP/BMP/AVIF/ICO 合法头、HTML 伪 `.jpg`、普通二进制非图、安全 SVG、含 script/onload/javascript:/ENTITY/foreignObject/外部 href 的恶意 SVG）。
3. 实现 `services/image_service.py`：整体校验与去重、`url`/`data`/`resource` 三分支、并发信号量与 100MB 累计字节/120s deadline 预算、缓存命中（已重查 SSRF）、统一图片格式校验与命名落盘、单项错误码映射与 `summary` 恒等式。
4. 实现 `api/images.py` 路由（`Depends(get_settings)`、`Depends(get_temp_store)`）并挂入 `api/router.py`。
5. 编写 Pytest 测试（用本机动态端口 `127.0.0.1` HTTP 测试服务提供图片/防盗链/重定向端点，`allow_private=True` 授权回环下载；外网域名解析场景用 mock DNS/safe_get_stream 部分测试结合真实回环）：① 无扩展名带 query 的 JPEG URL（如 `/0?wx_fmt=jpeg`）落盘文件名后缀为 `.jpg` 且 Markdown 建议路径为 `images/img-...jpg`（P0-9 用例 2 后端）；② 防盗链：首次无 `Referer` 返回 403、带 `Referer: baseUrl` 返回图片的测试端点验证恰好重试 1 次成功且总耗时受预算约束（覆盖 H-9）；③ 假图（200 返回 HTML 拦截页）返回单项 `NON_IMAGE_CONTENT` 且临时目录无对应 `.png`/`.jpg` 假文件（P0-9 用例 5）；④ 内网图片默认 `allow_private=False` 记 `SSRF_BLOCKED` 失败（零连接到达），开启 `allow_private=True` 正常下载落盘，而 `file:///C:/secret.png` 与 `http://169.254.169.254/a.png` 即使开启也失败（P0-9 用例 6 后端）；⑤ `data:` 内嵌图片与 `sourceType='resource'`（先用 API-3 或 `store.save_bytes` 准备资源）在**断外网语义（monkeypatch 禁外网 socket / 记录 `safe_get_stream` 调用次数为 0）**下落盘成功（P0-9 用例 4 后端）；⑥ `items` 空数组→`400 BATCH_EMPTY`、`201` 项→`400 BATCH_ITEMS_EXCEEDED`；10 张中 3 张持续 404/超时失败时 HTTP 仍 200、其余 7 张 `ready`、`summary.total==10` 且 `ready+failed==10`（P0-9 用例 7 后端）；⑦ 模拟单张超 10MB（`IMAGE_TOO_LARGE`）与批次超累计/超时逻辑（缩短常量注入测试预算验证 `BATCH_BYTES_LIMIT_REACHED`/`BATCH_DEADLINE_EXCEEDED` 与 `summary.skipped` 计数正确）；⑧ 任务取消中断剩余下载且不留 `.part` 残片；⑨ SSRF 全向量对 `items[].url` 与重定向跳同样生效。

### 技术输入与交付

- **输入产物**：T-024 `safe_get_stream`/`url_guard`、T-026 `TempStore`、T-023 DTO/常量；`defusedxml`（T-022 已装）
- **历史关联**：无（首轮开发，无既有旧版本功能或历史返工任务）
- **输出产物**：`server/app/domain/image_guard.py`、`server/app/services/image_service.py`、`server/app/api/images.py`、`server/app/api/deps.py`、`server/app/api/router.py`（挂接 images 路由）、`server/app/main.py`（挂 `app.state.temp_store`）、`server/tests/test_image_guard.py`、`server/tests/test_images_api.py`（计划路径以代码格式列出，待本任务执行时创建）
- **对接阶段**：步骤 6 图片双模式与导出整合（T-033）与步骤 8 专项测试

### 验证与验收

> 实现前列计划，执行后补实际结果。验证按 [project-rules.md](../../../rules/project-rules.md) 与 [tech-arch.md](../../../tech/tech-arch.md) 的分层工具矩阵执行，必验项与阶段反馈按 `22-stage-gates.md` 验收分工区分。

| 验收内容与依据 | 必验或阶段反馈 | 前置条件与验证步骤 | 预期结果 | 工具或确认人 | 实际结果与判定 | 证据或补证动作 |
|---|---|---|---|---|---|---|
| 魔数识别决定真实扩展名、HTML 假图与危险 SVG 拒绝落盘（P0-9 用例 2/5 后端、NFR 3.2） | 必验（L1 技术） | 运行 `test_image_guard.py` 与 API 测试：无后缀 `wx_fmt` JPEG、伪扩展名 PNG、200 HTML 页、8 类合法魔数与 6 种恶意 SVG | 无后缀 JPEG 落盘为 `.jpg` 且 `mimeType` 为 `image/jpeg`；HTML 假图返回 `NON_IMAGE_CONTENT` 且磁盘无对应文件；恶意 SVG 返回 `SVG_UNSAFE` 不落盘；安全 SVG 清洗后不含 script/on*/外部引用 | Agent（Pytest） | 未验证（步骤 4 计划阶段，尚未执行） | 计划归档至 `docs/test/evidence/M1/M1-5D-r1/`；失败时保留原始命令输出/截图并登记 Bug 或差异，修复重跑后补证归档 |
| 图片下载 SSRF 与页面抓取同一防线（内网单次开关、链路本地恒拒、重定向校验） | 必验（L1 技术） | 对 `127.0.0.1`/`192.168.1.x`（测试解析）/`169.254.169.254`/`file://` 图片分别在 `allowPrivate` false/true 下请求并检查本地测试服务计数 | `allowPrivate=false` 内网项全部 `failed`（`SSRF_BLOCKED`）且服务端收到 0 次连接；`allowPrivate=true` 内网回环图成功落盘；链路本地与 `file://` 在 true 下仍拒绝 | Agent（Pytest） | 未验证（步骤 4 计划阶段，尚未执行） | 计划归档至 `docs/test/evidence/M1/M1-5D-r1/`；失败时保留原始命令输出/截图并登记 Bug 或差异，修复重跑后补证归档 |
| 防盗链 Referer 单次重试、内嵌/本地资源零外网落盘与部分失败/整体错误区分（P0-9 用例 3/4/6/7 后端） | 必验（L1 技术） | 运行防盗链计数端点测试、禁外网下 `data`/`resource` 测试、3/10 失败混合批次与 `0`/`201` 项请求 | 无 Referer 403 后恰重试 1 次带 `Referer=baseUrl`；`data` 与 `resource` 分支外网请求次数为 0 仍生成 `ready` 本地图片；混合失败整批 HTTP 200 且 `summary.total == ready + failed`；空批/>200 返回整批 400 `BATCH_EMPTY`/`BATCH_ITEMS_EXCEEDED` | Agent（Pytest） | 未验证（步骤 4 计划阶段，尚未执行） | 计划归档至 `docs/test/evidence/M1/M1-5D-r1/`；失败时保留原始命令输出/截图并登记 Bug 或差异，修复重跑后补证归档 |
| 单项字节/累计字节/超时预算与取消不产生半截假图或 `.part` 残留 | 必验（L1 技术） | 模拟超 10MB 单项、缩短批次预算测试 `BATCH_BYTES_LIMIT_REACHED`/`BATCH_DEADLINE_EXCEEDED`、请求中途取消任务 | 超预算项正确映射对应单项 code 且计入 `summary.skipped`，`summary.total` 仍等于 `items` 数；取消后任务干净终止且临时目录无 `.part` 文件残留 | Agent（Pytest） | 未验证（步骤 4 计划阶段，尚未执行） | 计划归档至 `docs/test/evidence/M1/M1-5D-r1/`；失败时保留原始命令输出/截图并登记 Bug 或差异，修复重跑后补证归档 |

- **验证步骤**：在 `server/` 下执行 `uv run pytest`；本地图片源服务器绑定 `127.0.0.1` 动态空闲端口并在 fixture 结束后关闭；测试临时资源目录用 `tmp_path` 并覆盖 `get_temp_store` 依赖。
- **质量门控**：在 `server/` 下 `uv run ruff check .`、`uv run mypy app`、`uv run pytest -W error::DeprecationWarning` 全部 exit 0。
- **验收标准**：
  - `image_guard` 魔数识别与 SVG fail-closed 重序列化全部通过测试，落盘文件名后缀 100% 由魔数决定。
  - `image_service` 严格复用 `pinned_http` 唯一安全通道（缓存命中也重查策略），防盗链单次 Referer 重试共享 15s 预算，内嵌/本地资源零外网落盘。
  - 整体错误码与图片单项错误码严格按契约分离，`summary` 恒等式与 `skipped` 语义正确，取消/超时无 `.part` 残留。
- **基线证据**：无（非重构任务；前置需求与架构基线为已验收 PRD v0.7 与 `M1-3-r2` 技术架构 v1.1）
- **证据落点**：计划统一归档至工作区持久目录 `docs/test/evidence/M1/M1-5D-r1/`（未被 `.gitignore` 忽略，本地持久保留；任务执行后回填实际存在的报告、日志与截图链接，不将长期证据只放在 `%TEMP%` 或 `.artifacts/`）

### 待验证线索

- 2026-12-24 待验证线索：微信图床 `wx_fmt` 参数或响应 `Content-Type` 与实际魔数不一致时以魔数为准的用户体验（例如 PNG 字节但 URL 写 jpeg）；验证方式：魔数识别后文件名按真实魔数生成，前端按 `localPath` 引用扩展名即可正确显示，无风险。

### 风险与恢复

- **风险**：`PAYLOAD_TOO_LARGE`（页面 10MB 通用码）若从 `safe_get_stream` 抛出后未在 `image_service` 转换为 `IMAGE_TOO_LARGE` 单项码，会违反图片单项错误码表；必须在图片 service 边界做专门异常翻译测试。
- **兼容性**：无
- **回滚/恢复**：从 `router.py` 摘除 images 路由并删除 `image_guard.py`/`image_service.py`/`images.py` 与测试（`deps.py` 保留供后续）。

<a id="t-029"></a>
## 健康检查、受控资源读取、安全中间件、CORS、SPA 同源托管与 `main.py` 生命周期装配

任务 ID：T-029

### 目标与边界

#### 目标
完成 FastAPI 应用完整生产装配，使 5 个接口、静态托管、安全响应头、错误体与临时资源生命周期在同一 `app` 上闭环。

#### 范围内
- `api/health.py`：`GET /api/v1/health` 返回 `HealthResponse`（字段按 `api-contract.md` 5.2，如 `status: "ok"` 等精确字段），纯内存立即返回 ≤200ms、绝不发起任何外部网络请求、不写临时文件
- `api/resources.py`：`GET /api/v1/resources/{resourceId}`（API-5）——`resource_id` 路径参数传入 `store.get_readable_record(resourceId)`（`Depends(get_temp_store)`），捕获领域错误交统一异常处理器；返回文件字节响应（`StreamingResponse` 或 `FileResponse`），`media_type` 使用资源记录的 `mimeType` 经 MIME 白名单（`image/jpeg`/`image/png`/`image/gif`/`image/webp`/`image/bmp`/`image/avif`/`image/x-icon`/`image/vnd.microsoft.icon`/`image/svg+xml`/`text/css` 等安全类型，非白名单强制 `application/octet-stream`——**绝不返回 `text/html`** 作为包内资源 MIME 防止被当网页执行），响应头加 `Cache-Control: no-store`、`X-Content-Type-Options: nosniff`、`Content-Disposition: inline; filename="<安全ASCII文件名>"`（非预览执行风险头）；资源过期/不存在/ID 非法分别返回契约规定状态码（404 `RESOURCE_EXPIRED`/`RESOURCE_NOT_FOUND`、400 `INVALID_RESOURCE_ID`）统一 JSON 错误体
- `api/router.py` 聚合全部 5 个子路由（`health`、`fetch`、`files`、`images`、`resources`）统一前缀 `/api/v1`；显式断言 FastAPI `app` 的 OpenAPI paths 恰为契约 5 个路径
- `main.py` 完整装配：`app: FastAPI`（`lifespan` 异步上下文管理器）：启动时 `setup_logging`（写日志目录放 `temp_dir / 'logs'` 或系统临时目录下 `web2md-logs` 避免污染仓库工作目录——注意仓库工作目录不写运行日志缓存，符合 `tech-arch.md` 14.1“后端不在仓库工作目录写用户上传或转换缓存文件”），初始化 `app.state.temp_store = TempStore(settings)` 并 `await store.startup_sweep()`、启动每 60 秒周期 `cleanup_expired` 后台任务；关闭时取消并 `await` 周期任务、调用 `await store.close()` 尽力清理本次进程临时目录
- HTTP 中间件：① `X-Request-Id` 中间件——生成或校验接受传入安全格式的请求 ID（UUID4 hex 或长度 ≤64 安全字符，防日志注入换行），存入 `ContextVar` 并写回响应头 `X-Request-Id` 供前端 `ApiError.requestId` 读取；② 安全头中间件——所有响应加 `X-Content-Type-Options: nosniff`（API JSON 加 `Cache-Control: no-store`；预览/页面静态按需），静态 HTML 页面不设置危险宽松 CORS；③ CORS 使用 FastAPI `CORSMiddleware` 精确配置 `allow_origins=["http://127.0.0.1:5180"]`、`allow_credentials=False`、`allow_methods=["GET","POST","OPTIONS"]`、`allow_headers=["Content-Type","X-Request-Id"]`——**严禁 `allow_origins=["*"]`**，默认生产同源运行不需要跨域，开发态仅放行 `5180` 前端 Origin
- 全局异常处理完整挂载（在 T-025 最小版基础上补齐）：`DomainError` → 对应 `http_status` 与 `{error:{code,message,details,requestId}}`（`requestId` 取自当前 ContextVar 保证与响应头 `X-Request-Id` 一致）；`RequestValidationError` → `422 INVALID_PARAMS`（`details.issues` 序列化为可 JSON 字符串列表）；`HTTPException`（如 FastAPI 默认路由 404/405）→ 统一错误体格式（未匹配 `/api` 路径为 `404 NOT_FOUND`）；兜底 `Exception` → `500 INTERNAL_ERROR`（记录脱敏错误日志，响应不含异常类名堆栈路径）
- `SpaStaticFiles`（继承 `starlette.staticfiles.StaticFiles` 自定义 `get_response`）：仅当请求路径以 `/api` 开头（含 `/api`、`/api/...` 以及 Windows 下 `/api\v1` 反斜杠规范化后属于 `/api` 的路径——先统一把路径中 `\` 替换为 `/` 再判断 `path == '/api' or path.startswith('/api/')`）时不回退 HTML，直接返回 JSON `404 {"error":{"code":"NOT_FOUND","message":...,"details":{},"requestId":...}}`；非 `/api` 的 `GET`/`HEAD` 请求若静态文件存在正常返回（且 `/assets/...` 正确 MIME），不存在则回退 `web/dist/index.html`；若 `web/dist` 或 `index.html` 尚未构建不存在，根路径等非 `/api` 请求返回 HTTP 200 或 503（按 `dev-info.md` 4 节：“若 `web/dist` 尚未构建，`/api/v1/*` 正常可用，非 `/api` 根路径返回 JSON 提示先执行前端构建（不抛 500）”——返回带明确提示 JSON 且 HTTP 状态 503 或 200 按 `dev-info` 语义不抛 500，选 HTTP 200 附 `{message: 'web/dist 未构建，请先执行 pnpm --dir web build'}` 或 503 需与 `dev-info` 一致：`dev-info` 只要求“返回 JSON 提示不抛 500”，选 HTTP 200 JSON 提示最直观且前端 health 接口独立不受影响）；`web/dist` 路径由 `main.py` 相对仓库根定位（`Path(__file__).resolve().parents[2] / 'web' / 'dist'`：`server/app/main.py` 的 `parents[0]`=`app`、`parents[1]`=`server`、`parents[2]`=仓库根）

#### 范围外
- API-5 绝不接收 `path`/`filePath` 查询参数读文件（只读路径参数 `resourceId` 且走 `TempStore.get_readable_record`）
- `/api` 未知路径绝不回退 `index.html`（必须 JSON 404）
- CORS 绝不使用 `allow_origins=['*']` 或与凭证同开

#### 不变项（重构任务必填）
- 无（非重构任务）

### 技术方案

#### 影响位置
- **页面/组件/状态**：无（托管前端构建产物 `web/dist`）
- **服务端路由/服务/API**：API-1 `/api/v1/health`、API-5 `/api/v1/resources/{resourceId}`，以及 `/api/v1` 全部路由与静态回退边界
- **数据模型/迁移/存储**：`app.state.temp_store` 生命周期与 `lifespan` 临时目录清理

#### 模块协作（新增模块或跨模块时按需填写）

所有 5 个 API 模块在 `router.py` 汇合 → `main.py` 挂载中间件/异常处理/路由/SPA 静态托管 → 启动时 lifespan 初始化并清理临时资源 → 运行交付时 `http://127.0.0.1:18080` 同时提供 API 与前端页面。

#### 实现说明

- Windows 反斜杠路径绕过红线：`SpaStaticFiles` 判断前先 `raw_path = scope.get('path', '').replace('\\', '/')`，对 `/api%2f...` 解码后同理检查，确保任何 `/api` 变体都不会落入 `index.html` 回退；同时 `/api` 未匹配路由由 FastAPI 默认 404 处理或自定义 `HTTPException` handler 识别 `request.url.path.startswith('/api')` 返回 `NOT_FOUND` JSON（双层保险）。
- `health` 响应 schema 先 Read `api-contract.md` 5.2 节精确字段（如 `status` 与版本字段 `version` 若有，严格按表，不多加也不少加）。
- 中间件执行顺序（Starlette 后添加先执行）：确保 `X-Request-Id` 与 `ContextVar` 设置在最外层（最后 `add_middleware` 或包装最外），使 CORS 预检 OPTIONS 响应与异常处理器响应也都带上正确的 `X-Request-Id` 头和 `nosniff`；CORS 预检由 `CORSMiddleware` 在路由前处理并带精确 Origin（非白名单 Origin 预检返回 400 或不带 `Access-Control-Allow-Origin`，无 `*`）。
- `FileResponse`/`StreamingResponse` 读取临时文件时若文件在 `get_readable_record` 之后被并发清理删除，捕获 `RuntimeError`/`OSError` 返回 `RESOURCE_NOT_FOUND` 404 JSON 而非 500；`FileResponse` 的 `filename` 参数只传服务端安全 ASCII 名防响应头注入。
- `lifespan` 日志目录：放在 `settings.temp_dir / '_logs'`（属于受控系统临时目录树，不写仓库），`setup_logging` 创建 `RotatingFileHandler`，测试 `app` 不重复追加重复 handler（`setup_logging` 内先检查标记避免重复 addHandler 造成一条日志打多遍）。

#### 权威文档引用
- **API 契约**：[api-contract.md](../../../tech/api-contract.md) 2.3 节 CORS、2.4 节错误封装与请求 ID、2.5 节安全响应头、5.2 节 API-1、5.6 节 API-5
- **技术架构**：[tech-arch.md](../../../tech/tech-arch.md) 2.3 节 `api`/`main.py` 契约、11.3 节访问矩阵、14.1 节单端口同源托管
- **环境事实**：[dev-info.md](../../../info/dev/dev-info.md) 3 节本地静态托管入口、4 节后端构建与本地运行交付、5 节端口、6 节生命周期清理
- **项目规则**：[project-rules.md](../../../rules/project-rules.md) 3、4 节（`SpaStaticFiles` `/api` JSON 404 与 Windows 反斜杠防护、CORS 精确白名单无凭证、临时资源只按 ID 读）

### 实施步骤

1. 核对 `api-contract.md` 5.2/5.6 字段表后实现 `api/health.py` 与 `api/resources.py`（MIME 白名单、`no-store`、安全响应头与 `TempStore` 查表流式返回）。
2. 完成 `api/router.py` 聚合 5 个子路由，更新 `api/errors.py` 补齐 `HTTPException` 与完整 `requestId` ContextVar 读取。
3. 编写 `main.py` 完整版：`lifespan`（`TempStore` 启动清理、60s 周期任务与退出关闭清理）、`X-Request-Id` 中间件、安全头中间件、精确 `CORSMiddleware`、全局异常处理器注册与 `SpaStaticFiles` 挂载。
4. 编写 Pytest 测试（`httpx.AsyncClient(transport=ASGITransport(app=app))` + `tmp_path` 覆盖 `get_settings`/`get_temp_store`；需要测 lifespan 时用 `async with app.router.lifespan_context(app):` 包裹测试而非弃用的 `TestClient`）：① `GET /api/v1/health` 200 响应字段与契约 5.2 一致且 mock 外网函数未被调用，实测耗时 <200ms；② API-5 读取已登记图片返回 200、`Content-Type` 正确、`Cache-Control: no-store`、`X-Content-Type-Options: nosniff` 且字节一致；对格式错误的 ID、未登记 ID、已过期资源分别返回对应 400/404 错误码，对查询参数传 `?path=../../pyproject.toml` 忽略或拒绝绝不返回项目文件内容；③ 请求响应头有 `X-Request-Id` 且与错误体 `requestId` 完全一致；④ CORS 预检 `Origin: http://127.0.0.1:5180` 返回 `Access-Control-Allow-Origin: http://127.0.0.1:5180`（非 `*`）且无 `Access-Control-Allow-Credentials: true`，`Origin: https://evil.example.com` 预检不返回允许跨域 Origin 头；⑤ 未匹配路径 `/api/v1/not-exist`、`/api`、构造含反斜杠的 `/api%5cv1%5cfoo`（经 ASGI scope path 传 `/api\v1\foo`）全部返回 JSON `404` 且 `code == 'NOT_FOUND'`、绝不返回 `text/html`；⑥ 构造临时 `web/dist`（monkeypatch 静态目录指向 `tmp_path` 或测试 `SpaStaticFiles` 实例）验证非 `/api` 深层路径 `/workbench` 回退 `index.html`、存在的 `/assets/app.js` 正确返回静态资源；未构建 `dist` 时非 `/api` 根路径返回 JSON 构建提示而非 500；⑦ 用 `lifespan_context` 启动应用后向临时目录塞入一个旧 32 hex 残留目录，验证启动 sweep 清掉，正常退出 lifespan 后本次进程临时资源目录被清理、后台任务已取消。

### 技术输入与交付

- **输入产物**：T-025～T-028 各接口与 service、`TempStore`（T-026）、T-023 `Settings`/日志/常量
- **历史关联**：无（首轮开发，无既有旧版本功能或历史返工任务）
- **输出产物**：`server/app/api/health.py`、`server/app/api/resources.py`、`server/app/api/router.py`、`server/app/api/errors.py`、`server/app/main.py`、`server/tests/test_app_assembly.py`（计划路径以代码格式列出，待本任务执行时创建）
- **对接阶段**：步骤 6 全接口真实整合、步骤 7 联调、步骤 8 安全与同源测试、步骤 9 运行交付

### 验证与验收

> 实现前列计划，执行后补实际结果。验证按 [project-rules.md](../../../rules/project-rules.md) 与 [tech-arch.md](../../../tech/tech-arch.md) 的分层工具矩阵执行，必验项与阶段反馈按 `22-stage-gates.md` 验收分工区分。

| 验收内容与依据 | 必验或阶段反馈 | 前置条件与验证步骤 | 预期结果 | 工具或确认人 | 实际结果与判定 | 证据或补证动作 |
|---|---|---|---|---|---|---|
| OpenAPI 路由集合与 5 个接口契约路径完全一致且 API-1 无外部副作用快速返回 | 必验（L1 技术） | 检查 `app.openapi()['paths']` 键集合，并用 ASGI client 测 `GET /api/v1/health` | paths 精确等于 `/api/v1/health`、`/api/v1/fetch`、`/api/v1/files/parse`、`/api/v1/images/download`、`/api/v1/resources/{resourceId}` 五个；health 返回 200 契约字段且耗时远低于 200ms | Agent（Pytest） | 未验证（步骤 4 计划阶段，尚未执行） | 计划归档至 `docs/test/evidence/M1/M1-5D-r1/`；失败时保留原始命令输出/截图并登记 Bug 或差异，修复重跑后补证归档 |
| API-5 只按登记 ID 返回安全 MIME 资源且过期/不存在/非法 ID 错误准确 | 必验（L1 技术） | 测试有效 `resourceId`、非 32 hex、未登记、过期与附带 `?path=...` 路径穿越参数请求 | 有效 ID 返回原始字节 + 正确安全 `Content-Type` + `nosniff` + `no-store`；非法/未登记/过期分别返回 `INVALID_RESOURCE_ID`/`RESOURCE_NOT_FOUND`/`RESOURCE_EXPIRED` JSON；任何路径参数都不能读取磁盘任意文件 | Agent（Pytest） | 未验证（步骤 4 计划阶段，尚未执行） | 计划归档至 `docs/test/evidence/M1/M1-5D-r1/`；失败时保留原始命令输出/截图并登记 Bug 或差异，修复重跑后补证归档 |
| 安全响应头、CORS 精确白名单、统一错误体 `requestId` 与 `/api` 静态回退隔离全部达标（NFR 3.2、ADR-003） | 必验（L1 技术） | 发送跨域预检（白名单与非白名单 Origin）、访问 `/api/v1/unknown` 与反斜杠 `/api\v1` 路径、非 `/api` SPA 路径及未构建 `dist` 场景 | 所有响应带 `X-Content-Type-Options: nosniff` 与 `X-Request-Id`；白名单 Origin 返回精确 Origin 非 `*`，非白名单不返回 ACAO 头；所有 `/api` 变体未匹配均返回 JSON `404 NOT_FOUND` 绝不回退 HTML；SPA 路径回退 `index.html`；未构建时返回 JSON 提示非 500 | Agent（Pytest） | 未验证（步骤 4 计划阶段，尚未执行） | 计划归档至 `docs/test/evidence/M1/M1-5D-r1/`；失败时保留原始命令输出/截图并登记 Bug 或差异，修复重跑后补证归档 |
| `lifespan` 启动清理、周期任务与关闭清理完整执行且无资源泄漏 | 必验（L1 技术） | 在 `async with app.router.lifespan_context(app):` 前后检查临时根目录残留、后台 task 状态与 `TempStore` 记录表 | 启动清理上次残留目录；运行中过期资源周期清理任务在运行；退出后后台 task 被取消、本次进程临时目录清理完成，无 asyncio 未取消 task 警告 | Agent（Pytest） | 未验证（步骤 4 计划阶段，尚未执行） | 计划归档至 `docs/test/evidence/M1/M1-5D-r1/`；失败时保留原始命令输出/截图并登记 Bug 或差异，修复重跑后补证归档 |

- **验证步骤**：在 `server/` 下用 `uv run pytest` 执行；测试 `SpaStaticFiles` 时 monkeypatch 指向临时目录的 `index.html` 而不依赖 5C `web/dist` 是否已构建，保证后端 5D 测试独立可重复。
- **质量门控**：在 `server/` 下 `uv run ruff check .`、`uv run mypy app`、`uv run pytest -W error::DeprecationWarning` 全部 exit 0。
- **验收标准**：
  - FastAPI `app` 暴露全部 5 个 `/api/v1` 接口，路径、字段 camelCase 与错误体结构同 `api-contract.md` v1.2 一致。
  - 安全头、`X-Request-Id` 贯通、CORS 仅放行 `http://127.0.0.1:5180` 且无凭证无 `*`，`/api`（含反斜杠变体）永不回退 `index.html`。
  - API-5 严格按内存登记 `resourceId` 读取并强制安全 MIME，lifespan 启动/周期/关闭清理均验证通过。
- **基线证据**：无（非重构任务；前置需求与架构基线为已验收 PRD v0.7 与 `M1-3-r2` 技术架构 v1.1）
- **证据落点**：计划统一归档至工作区持久目录 `docs/test/evidence/M1/M1-5D-r1/`（未被 `.gitignore` 忽略，本地持久保留；任务执行后回填实际存在的报告、日志与截图链接，不将长期证据只放在 `%TEMP%` 或 `.artifacts/`）

### 待验证线索

- 2026-12-24 待验证线索：Windows 下浏览器直接访问 `http://localhost:18080`（解析为 `::1`）而 uvicorn 只绑 `127.0.0.1` 时的连接情况（现代浏览器会 Happy Eyeballs 回退到 `127.0.0.1`，但文档统一推荐 `http://127.0.0.1:18080`）；验证方式：步骤 9 运行交付验证记录文档统一使用 `127.0.0.1` 地址。

### 风险与恢复

- **风险**：`SpaStaticFiles` 挂载在 `app.mount('/', ...)` 会遮蔽之前 `include_router` 的路由吗？Starlette 按注册顺序匹配路由——只要 `include_router` 在 `app.mount('/', ...)` **之前**注册，`/api/v1/...` 先命中 API 路由，未匹配的 `/api/...` 落入 `SpaStaticFiles` 再被其 `/api` 分支返回 JSON 404。实现与测试必须双重覆盖此顺序。
- **兼容性**：无
- **回滚/恢复**：回退 `main.py`/`router.py`/`errors.py` 至 T-028 后版本并删除 `health.py`/`resources.py`（注意未接入前临时回退会破坏 app 启动，按整组回退）。

<a id="t-030"></a>
## `.env.example` 配置示例、后端全量质量门控、安全回归与真实端口运行冒烟

任务 ID：T-030

### 目标与边界

#### 目标
完成后端 5D 全部交付物的最终质量收口、配置模板交付与固定端口真实运行验证，具备进入步骤 6 的真实接口条件。

#### 范围内
- 创建 `server/.env.example`（入库示例，无凭证，包含全部共享 `W2M_*` 键：`W2M_HOST`、`W2M_PORT`、`W2M_TRUSTED_PROXY_URL`、`W2M_TEMP_DIR`、`W2M_TEMP_TTL_MINUTES`、`W2M_LOG_LEVEL`，如 `image_concurrency` 也作为 `W2M_` 键开放则一并列入；每行附中文用途与默认值/范围注释，安全默认值为空字符串代理、默认 `127.0.0.1`/`18080`/TTL 30/`INFO`）
- 创建本地 `server/.env.dev`（已被 `.gitignore` 忽略，只写非敏感默认本地配置），用脚本断言 `.env.example` 与 `.env.dev` 的键集合完全相等（dotenv 共享键一致性规则）
- 运行后端全量质量门控：在 `server/` 工作目录执行 `uv run ruff check .`、`uv run mypy app`、`uv run pytest -W error::DeprecationWarning` 与 `uv sync --frozen` 一致性核对；运行全后端依赖树二次确认无 `cryptography` 及未门控依赖
- 运行真实进程冒烟：先用 `Get-NetTCPConnection -LocalPort 18080` 检查端口占用归属（空闲或被本流程已知残留实例占用核实后才处理，绝不 kill 非目标进程）；按 `dev-info.md` 标准命令在 `server/` 启动 `uv run uvicorn app.main:app --host 127.0.0.1 --port 18080`（非 `--reload` 或 `--reload` 两种模式均检查 Windows 行为，正式冒烟以无 reload 单进程核 PID 与内存）
- 真实 HTTP 访问冒烟：用 `curl` 或 Python `urllib`/`httpx` 请求 `http://127.0.0.1:18080/api/v1/health`（测响应时间与状态码）、未匹配 `/api/v1/nope`（核对返回 JSON 404 且响应头 `nosniff` 与 `X-Request-Id`）；开启 `--reload` 启动一次验证 `watchfiles` 生效后干净停止并核查无残留 `spawn_main` 子进程
- 测量后端真实监听进程空闲常驻内存（PowerShell `Get-Process -Id <PID>` 的 WorkingSet64 与 PrivateMemorySize64），断言 WorkingSet ≤150MB；核对监听地址 `Get-NetTCPConnection -LocalPort 18080` 的 `LocalAddress` 为 `127.0.0.1`（非 `0.0.0.0`）
- 更新 `docs/info/dev/dev-info.md` 必要事实字段（若本阶段核实了实际 `charset` 返回或 `.env.example` 落点等新事实，最小增量更新事实描述并跑 `check_project_info.py`；版本/技术栈/端口不变不改选型）；整理 5D 验收摘要并更新 `project-progress.md` 各后端任务状态与 `M1-5D-r1` 验收记录（执行阶段 5D 时按实际完成情况填写，步骤 4 只规划）

#### 范围外
- 不修改 `api-contract.md` 冻结契约或引入新依赖；不在 `.env.example` 写任何真实密码/Token/代理凭证
- 不杀非 Web2MD 进程、不占 `5173`/`8000`、不在 5D 提前对接前端真实页面整合（步骤 6 才做）
- 本任务在步骤 4 只编写计划，不现在创建 `server/.env.example` 或 `.env`

#### 不变项（重构任务必填）
- 无（非重构任务）

### 技术方案

#### 影响位置
- **页面/组件/状态**：无
- **服务端路由/服务/API**：真实进程 `http://127.0.0.1:18080/api/v1/*` 全部 5 接口可独立调用
- **数据模型/迁移/存储**：`server/.env.example`（入库文本）、`server/.env.dev`（本地未跟踪文件）

#### 模块协作（新增模块或跨模块时按需填写）

5D 各模块代码汇合 → 全量静态/类型/测试门禁 → 真实 uvicorn 进程健康/端口/内存验证 → 提交步骤 5D 整阶段用户验收（步骤 6 前置）。

#### 实现说明

- `.env.dev` 加载机制：启动命令按 `dev-info.md` 7 节用 `uv run uvicorn app.main:app --env-file .env.dev ...` 显式指定；`python-dotenv` 作为 `pydantic-settings` 的标准传递依赖已存在于锁定环境，实施第一步用 `uv run python -c "import dotenv; print(dotenv.__file__)"` 实测确认其可用并验证 `uvicorn --env-file` 确实加载了测试 `W2M_` 变量（禁止为此额外改动 `pyproject.toml` 依赖清单）；出站 HTTP 客户端仍保持 `trust_env=False` 不受环境变量代理影响。
- 停止 uvicorn 进程时按 `dev-info.md` 9 节与 `project-rules.md` 5 节：先停本任务启动的父进程 PID，再检查 `Get-CimInstance Win32_Process` 中 `CommandLine` 含本项目 `uvicorn` 路径的 `spawn_main` 子进程并确认归属后清理，最后验证 `18080` 端口已释放。
- 内存测量在进程启动完成并空跑 2 秒稳定后采样，记录 WorkingSet 与 Private 两个值，与步骤 3 spike 基线（WorkingSet 47.4MB / Private 35.0MB）对照。
- 全量 pytest 若有个别网络测试偶发超时（公网依赖不得写入单测），必须修正为本地可控 fixture 保证离线可重复，不以“重跑一次碰巧过了”掩盖不稳定测试。

#### 权威文档引用
- **API 契约**：[api-contract.md](../../../tech/api-contract.md) 第 2 节全局规范、第 5 节全部 5 接口（回归测试引用）
- **技术架构**：[tech-arch.md](../../../tech/tech-arch.md) 12.2 节后端资源预算、14.1 节运行形态、15.2 节静态门禁基线、[ADR-003](../../../tech/arch/ADR-003-本地交付运行形态与端口约定.md)
- **环境事实**：[dev-info.md](../../../info/dev/dev-info.md) 4 节命令、5 节端口红线、7 节环境变量与 dotenv 共享键、9 节 Windows 停止注意事项
- **项目规则**：[project-rules.md](../../../rules/project-rules.md) 3、4、5 节（固定端口 18080 禁递增、默认 `127.0.0.1`、Windows uvicorn 子进程核查、配置键名同步）

### 实施步骤

1. 编写 `server/.env.example`（安全默认值与中文注释）和本地 `server/.env.dev`，用 Python 脚本解析两者键集合断言完全一致并运行 `git check-ignore` 确认 `.env.dev` 被忽略、`.env.example` 未被忽略。
2. 在 `server/` 下依次执行 `uv sync --frozen`、`uv run ruff check .`、`uv run mypy app`、`uv run pytest -W error::DeprecationWarning`（保存完整 `.txt` 输出与退出码），确认 100% 通过且 0 弃用警告；复跑 `pip-audit` 快照确认依赖未漂移。
3. 检查 `18080` 端口空闲状态后，启动单进程 uvicorn（`127.0.0.1:18080`）并实测：`/api/v1/health` 响应与耗时、未知 `/api/v1/...` JSON 404、响应安全头与 `X-Request-Id`、监听地址 `127.0.0.1`、空闲 WorkingSet ≤150MB；随后用 `--env-file .env.dev` 启动一次验证配置加载有效。
4. 停止测试进程并核查无残留 `uvicorn`/`spawn_main` 子进程、18080 端口已释放；汇总证据至 `docs/test/evidence/M1/M1-5D-r1/`（脚本 `.py`、报告 `.json`/`.md`、命令输出 `.txt`），在 `project-progress.md` 记录 `M1-5D-r1` 并提交 5D 用户验收。

### 技术输入与交付

- **输入产物**：T-022～T-029 全部后端代码与测试；`dev-info.md` 第 4/5/7/9 节运行契约
- **历史关联**：无（首轮开发，无既有旧版本功能或历史返工任务）
- **输出产物**：`server/.env.example`、`server/.env.dev`（本地忽略）、`docs/test/evidence/M1/M1-5D-r1/` 质量门控、审计与运行冒烟报告（计划路径以代码格式列出，待本任务执行时创建）
- **对接阶段**：步骤 6 前后端整合（5D 整阶段验收通过为前置）

### 验证与验收

> 实现前列计划，执行后补实际结果。验证按 [project-rules.md](../../../rules/project-rules.md) 与 [tech-arch.md](../../../tech/tech-arch.md) 的分层工具矩阵执行，必验项与阶段反馈按 `22-stage-gates.md` 验收分工区分。

| 验收内容与依据 | 必验或阶段反馈 | 前置条件与验证步骤 | 预期结果 | 工具或确认人 | 实际结果与判定 | 证据或补证动作 |
|---|---|---|---|---|---|---|
| dotenv 示例与本地配置共享键完全一致且忽略规则正确（项目安全红线） | 必验（L1 技术） | 脚本解析 `server/.env.example` 与 `server/.env.dev` 键集合并执行 `git check-ignore` 检查两文件 | 两文件键集合完全相等、覆盖 `dev-info.md` 7 节全部 `W2M_*` 键；`.env.example` 无真实凭证且不被忽略，`.env.dev` 被 `.gitignore` 忽略 | Agent（Python 脚本） | 未验证（步骤 4 计划阶段，尚未执行） | 计划归档至 `docs/test/evidence/M1/M1-5D-r1/`；失败时保留原始命令输出/截图并登记 Bug 或差异，修复重跑后补证归档 |
| 后端全量 lint、strict 类型检查与全量 pytest 零弃用警告全部 exit 0 | 必验（L1 技术） | 在 `server/` 目录运行 `uv run ruff check .`、`uv run mypy app`、`uv run pytest -W error::DeprecationWarning` 并保存 `.txt` 输出 | 三条命令全部 exit 0；测试通过率 100%、无 failed/error、无 DeprecationWarning 汇总 | Agent（命令行） | 未验证（步骤 4 计划阶段，尚未执行） | 计划归档至 `docs/test/evidence/M1/M1-5D-r1/`；失败时保留原始命令输出/截图并登记 Bug 或差异，修复重跑后补证归档 |
| 真实 `127.0.0.1:18080` 运行交付冒烟：健康检查、JSON 404、监听绑定、空闲内存 ≤150MB 与干净退出 | 必验（L1 技术） | 启动 uvicorn 后请求 `/api/v1/health` 与未知 `/api` 路径，执行 `Get-NetTCPConnection -LocalPort 18080` 与 `Get-Process` 测内存，随后正常停止并复查端口与子进程 | 监听 `LocalAddress == '127.0.0.1'`；health 返回 200 契约 JSON 且 ≤200ms；未知 API 返回 JSON 404（非 HTML）带 `nosniff` 与 `X-Request-Id`；WorkingSet ≤150MB（实测值记录）；停止后无本项目残留子进程且 18080 已释放 | Agent（PowerShell + HTTP 实测） | 未验证（步骤 4 计划阶段，尚未执行） | 计划归档至 `docs/test/evidence/M1/M1-5D-r1/`；失败时保留原始命令输出/截图并登记 Bug 或差异，修复重跑后补证归档 |

- **验证步骤**：冒烟启动前必须检查 `5180`/`18080`/`5173`/`8000` 监听情况；仅在确认目标端口空闲或为本流程自己启动的实例时操作；结束时核查 PID 与子进程释放。
- **质量门控**：`uv sync --frozen`、`ruff check .`、`mypy app`、`pytest -W error::DeprecationWarning`、`pip-audit`、dotenv 键一致性脚本、真实 18080 冒烟检查全部通过。
- **验收标准**：
  - `server/.env.example` 与 `.env.dev` 键集合一致且符合忽略规则，无敏感值入库。
  - 后端 Ruff/mypy strict/Pytest（零弃用警告）与依赖审计全绿，证据完整归档到持久目录 `docs/test/evidence/M1/M1-5D-r1/`。
  - 真实后端进程在固定 `127.0.0.1:18080` 启动验证健康、安全头、JSON 404 与内存达标，停止后无残留进程；可提交 5D 阶段用户验收。
- **基线证据**：无（非重构任务；前置需求与架构基线为已验收 PRD v0.7 与 `M1-3-r2` 技术架构 v1.1）
- **证据落点**：计划统一归档至工作区持久目录 `docs/test/evidence/M1/M1-5D-r1/`（未被 `.gitignore` 忽略，本地持久保留；任务执行后回填实际存在的报告、日志与截图链接，不将长期证据只放在 `%TEMP%` 或 `.artifacts/`）

### 待验证线索

- 2026-12-24 待验证线索：加载 `SpaStaticFiles` 与完整服务后 `uvicorn` 默认配置的进程空闲内存较 spike（47.4MB）的增量；验证方式：本任务真实进程 `Get-Process` 实测 WorkingSet 并记录具体数值（预算上限 150MB）。

### 风险与恢复

- **风险**：Windows 下 `uvicorn --reload` 停止后偶发 `spawn_main` 子进程残留占用 18080，影响后续步骤 6 联调；本任务专门用 `Get-CimInstance` 核查清理并确认端口释放后才关闭 5D。
- **兼容性**：`.env.example` 仅含公开安全默认值；升级或修改配置键时必须同步 `dev-info.md` 第 7 节。
- **回滚/恢复**：删除 `server/.env.example` 与 `server/.env.dev`（若需完全回退本任务）；代码本身未在本任务大改，问题修复走缺陷流程。

---

## 阶段完成结果

> 阶段完成时只记录实际产出与偏差；任务状态和阶段验收结论统一写入 [project-progress.md](../../project-progress.md)。

- **实际产出**：未执行（当前为步骤 4 任务拆解与开发计划阶段，本阶段尚未启动实施）
- **方案偏差**：无（尚未执行）
- **外溢发现**：无（步骤 4 计划阶段未开展本阶段业务实施）
- **遗留项**：无
- **验收摘要**：未提交（本阶段尚未进入实施；正式提交验收时按 `22-stage-gates.md` 第九节在本节追加当次验收摘要并关联进度文件中的稳定提交锚点，不覆盖历史修订摘要）
- **关联记录**：PRD [prd.md](../../../prd/prd.md)、技术架构 [tech-arch.md](../../../tech/tech-arch.md)、API 契约 [api-contract.md](../../../tech/api-contract.md)、开发环境 [dev-info.md](../../../info/dev/dev-info.md)、进度 [project-progress.md](../../project-progress.md)；当前无 CHG 或 Bug
