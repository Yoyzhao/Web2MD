# STEP-5D 后端开发

## 任务索引

- **里程碑**：M1
- **阶段**：5D
- **本轮基线**：无（首轮开发；前置已验收基线为冻结 PRD v0.7、技术架构 `v1.1` 与 API 契约 `v1.2`（第 1～5 节与数据字典承 `v1.1` 零改动，第 6 节随 `M1-5B-r2` 生效），不含旧版本交付 CHG）
- **进度入口**：[project-progress.md](../../project-progress.md)
- **项目拓扑**：分离式

## 阶段任务清单

| 任务 ID | 业务切片（如有） | 一句话范围 | 影响位置 | 详情 |
|---|---|---|---|---|
| T-022 | 后端工程初始化 | 初始化 `server/` uv 工程、8 项生产 + 4 项开发精确依赖与锁文件，落实 Ruff/mypy strict/pytest-asyncio 配置与 0 漏洞审计 | `server/pyproject.toml`、`server/uv.lock`、`server/app/__init__.py`、`server/tests/` | [任务详情](#t-022) |
| T-023 | 配置与DTO | 实现 `core/config.py`、`constants.py`（含 25MB JSON 与并发 20 常量）、`logging.py`（脱敏与 requestId）、`domain/errors.py` 与 `schemas/` 全 DTO | `server/app/core/`、`domain/errors.py`、`schemas/`（common/fetch/files/images/health.py） | [任务详情](#t-023) |
| T-024 | SSRF与固定IP | 实现 `url_guard`、`ip_policy` 与 `pinned_http.py`（固定 IP 连接保留 SNI/Host、全局信号量 20、手动逐跳重定向、独立 client） | `server/app/domain/url_guard.py`、`ip_policy.py`、`server/app/services/pinned_http.py` | [任务详情](#t-024) |
| T-025 | URL抓取接口 | 实现契约 6 级编码嗅探、`fetch_webpage` 编排（Content-Type/SPA 空壳/精确 `WarningItem.code`）与 API-2 路由及统一异常处理 | `server/app/domain/charset_sniff.py`、`services/fetch_service.py`、`api/errors.py`、`api/fetch.py`、`api/router.py`、`main.py`（最小装配） | [任务详情](#t-025) |
| T-026 | URL真实链路早期验证 | 在真实后端 `18080` 与真实前端 `5180`（默认 `httpAdapter`）联跑 URL→流水线→左右对比→异常/降级链路，提前暴露真实网页去噪与接口问题并修复回归 | 跨模块 URL 最小链路（前端 T-007～T-021 产物 + 后端 T-022～T-025 产物联合运行与证据） | [任务详情](#t-026) |
| T-033 | 临时资源存储 | 实现 `services/temp_store.py`：契约 12 字段 `TempResourceRecord`、`.part` 原子写入、单调 TTL、多重清理与复制式缓存命中 | `server/app/services/temp_store.py` | [任务详情](#t-033) |
| T-034 | ZIP/MHTML规则 | 实现纯规则 `domain/archive_rules.py` 与 `domain/mhtml_parser.py`（不含服务编排与路由）及全量边界单测 | `server/app/domain/archive_rules.py`、`server/app/domain/mhtml_parser.py` | [任务详情](#t-034) |
| T-035 | 文件解析接口 | 实现 HTML/MHTML/ZIP 上传流式落盘、格式分支与交叉核验、`EmbeddedResource` 映射、场景化状态码与整批失败清理 | `server/app/services/file_parse_service.py`、`server/app/api/files.py`、`server/app/api/router.py` | [任务详情](#t-035) |
| T-036 | 图片魔数与SVG | 实现 `domain/image_guard.py`（8 类魔数、HTML 假图识别与 SVG 白名单重序列化）及纯函数安全测试 | `server/app/domain/image_guard.py` | [任务详情](#t-036) |
| T-037 | 图片下载接口 | 实现三分支图片获取编排、并发/限额/防盗链/缓存复制、严格按请求顺序返回 11 字段结果与 API-4 路由 | `server/app/services/image_service.py`、`server/app/api/images.py`、`api/deps.py` | [任务详情](#t-037) |
| T-038 | 应用装配与托管 | 实现受控资源读取 API-5、安全响应头与 25MB JSON 限制、静态缓存头、CORS、SPA 回退边界与 `lifespan` 清理 | `server/app/api/resources.py`、`router.py`、`main.py`、`api/errors.py` | [任务详情](#t-038) |
| T-039 | 环境配置与5D收口 | 创建 `server/.env.example` 与本地忽略 `.env.dev`（共享键一致），跑通后端全量 Ruff/mypy/Pytest 零警告门控与 `127.0.0.1:18080` 真实监听冒烟 | `server/.env.example`、`server/.env.dev`（本地忽略）、`docs/info/dev/dev-info.md`（如仅核实事实更新） | [任务详情](#t-039) |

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
- **服务端路由/服务/API**：后端包工作目录固定为 `server/`，`server/app/main.py`（T-038 完成，T-025 先建最小版）暴露 `app`
- **数据模型/迁移/存储**：`server/pyproject.toml`、`server/uv.lock`（本任务首次生成后端锁文件）

#### 模块协作（新增模块或跨模块时按需填写）

本任务产出 `server/` 环境与质量门禁 → T-023～T-039 全部后端代码在其约束下编写与验收 → 步骤 6/7/8 启动后端统一使用 `uv run --project server` 或 `server/` 目录下 `uv run`。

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
- **对接阶段**：5D 全部后端实现任务（T-023～T-039）

### 验证与验收

> 实现前列计划，执行后补实际结果。验证按 [project-rules.md](../../../rules/project-rules.md) 与 [tech-arch.md](../../../tech/tech-arch.md) 的分层工具矩阵执行，必验项与阶段反馈按 `22-stage-gates.md` 验收分工区分。

| 验收内容与依据 | 必验或阶段反馈 | 前置条件与验证步骤 | 预期结果 | 工具或确认人 | 实际结果与判定 | 证据或补证动作 |
|---|---|---|---|---|---|---|
|后端依赖精确版本、无 `cryptography` 与 `[standard]` 膨胀（确认项 1）|必验（L1 技术）|脚本读取 `server/pyproject.toml`（`tomllib` 解析）断言生产 8 项/dev 4 项精确 `==` 且无 extra，检查安装环境 `pip list` 或 `uv pip list` 无 `cryptography`|`dependencies` 恰 8 项且全 `==`（`fastapi` 无 `[standard]`），`dev` 恰 4 项；已安装环境不含 `cryptography`、不含 ORM/Markdown/Playwright 包|Agent（Python 脚本断言）| 已通过（L1 技术）：tomllib 解析确认 dependencies 恰 8 项全为 == 精确版本（fastapi==0.168.4 无 [standard] extra），dependency-groups.dev 恰 4 项精确 ==，requires-python == ">=3.13,<3.14"，无 optional-dependencies；uv.lock 非根包恰 36 个且集合与 tech-stack-selection 4.1 基线 36 包逐一相等（httpcore==1.0.9、starlette==1.11.2、pydantic==2.14.4 一致）；uv pip list 与隔离生产环境均不含 cryptography/cffi/ORM/Markdown/Playwright | [t022-verification.json](../../../test/evidence/M1/M1-5D-r1/t022-verification.json)、[t022-uv-sync-frozen.txt](../../../test/evidence/M1/M1-5D-r1/t022-uv-sync-frozen.txt)、[t022-uv-pip-list-dev.txt](../../../test/evidence/M1/M1-5D-r1/t022-uv-pip-list-dev.txt)、[t022-uv-pip-list-prod.txt](../../../test/evidence/M1/M1-5D-r1/t022-uv-pip-list-prod.txt) |
|锁文件可冻结安装且生产/全量环境 `pip-audit` 均为 0 已知漏洞|必验（L1 技术）|执行 `uv sync --frozen` 与生产 `--no-dev` 隔离同步后运行 `uvx pip-audit==2.10.1 --path ...`（生产与全量各一次）|`uv sync --frozen` exit 0；两次 `pip-audit` 均输出 `No known vulnerabilities found`（exit 0）|Agent（命令行实测）| 已通过（L1 技术）：uv lock exit 0（Resolved 37 packages = 36 非根 + 根包）、uv sync --frozen exit 0；通过 UV_PROJECT_ENVIRONMENT 指向受控临时目录执行生产 --no-dev 冻结同步（恰 23 个生产包、无 dev 包），对该生产 site-packages 与全量 .venv site-packages 分别运行 uvx pip-audit==2.10.1 --path ...（2026-12-25 当日实时漏洞库）均输出 No known vulnerabilities found 且 exit 0，关闭执行日漏洞新增待验证线索；临时生产环境已清理删除 | [t022-verification.json](../../../test/evidence/M1/M1-5D-r1/t022-verification.json)、[t022-pip-audit-prod.txt](../../../test/evidence/M1/M1-5D-r1/t022-pip-audit-prod.txt)、[t022-pip-audit-all.txt](../../../test/evidence/M1/M1-5D-r1/t022-pip-audit-all.txt)、[t022-uv-sync-prod-no-dev.txt](../../../test/evidence/M1/M1-5D-r1/t022-uv-sync-prod-no-dev.txt) |
|Ruff/mypy strict/pytest-asyncio strict 零弃用警告门禁生效|必验（L1 技术）|在 `server/` 目录运行 `uv run ruff check .`、`uv run mypy app`、`uv run pytest -W error::DeprecationWarning`；另写一个临时缺类型注解函数测 mypy 拦截后移除|三条基线命令 exit 0（pytest 无 DeprecationWarning）；临时无注解函数被 `mypy --strict` 拒绝，删除临时负向文件后复跑通过|Agent（命令行与负向测试）| 已通过（L1 技术）：在 server/ 下 uv run ruff check .、uv run mypy app、uv run pytest -W error::DeprecationWarning 全部 exit 0 零弃用告警（asyncio_mode=strict、asyncio_default_fixture_loop_scope=function 与 @pytest_asyncio.fixture 生效；补 pythonpath=["."] 使非打包布局 pytest 导入 app 包）；Ruff select E/F/I/UP/B/ASYNC/S、9 个 FastAPI extend-immutable-calls 与 tests/** S101 忽略逐项核对一致；写入临时无类型注解函数 uv run mypy app 返回 exit=1（no-untyped-def）证明 strict 拦截生效，删除临时文件后复跑 mypy exit 0 | [t022-verification.json](../../../test/evidence/M1/M1-5D-r1/t022-verification.json)、[t022-ruff-check.txt](../../../test/evidence/M1/M1-5D-r1/t022-ruff-check.txt)、[t022-mypy-app.txt](../../../test/evidence/M1/M1-5D-r1/t022-mypy-app.txt)、[t022-pytest-deprecation-error.txt](../../../test/evidence/M1/M1-5D-r1/t022-pytest-deprecation-error.txt)、[t022-mypy-negative-untyped.txt](../../../test/evidence/M1/M1-5D-r1/t022-mypy-negative-untyped.txt)、[t022-mypy-after-negative-cleanup.txt](../../../test/evidence/M1/M1-5D-r1/t022-mypy-after-negative-cleanup.txt) |

- **验证步骤**：所有后端 uv/pytest/ruff/mypy 命令均从 `server/` 目录执行（或在脚本 `cwd=server` 执行）；隔离审计临时环境放受控临时目录并在记录后清理，长期审计日志归档至 `docs/test/evidence/M1/M1-5D-r1/`。
- **质量门控**：`uv sync --frozen`、生产与全量 `pip-audit`、`ruff check .`、`mypy app`、`pytest -W error::DeprecationWarning` 全部 exit 0。
- **验收标准**：
  - `pyproject.toml` 8 生产 + 4 开发精确依赖与基线一致，不含 `cryptography` 和 `[standard]`，`uv.lock` 生成并通过 `--frozen` 同步。
  - 生产隔离环境与全量环境 `pip-audit` 均 0 已知漏洞。
  - Ruff（含 `S` 与 `extend-immutable-calls`）、mypy `strict`、pytest-asyncio `strict`（`@pytest_asyncio.fixture` 测试零警告通过）配置真实生效。
- **基线证据**：无（非重构任务；前置需求与架构基线为已验收 PRD v0.7 与 `M1-3-r2` 技术架构 v1.1）
- **证据落点**：计划统一归档至工作区持久目录 `docs/test/evidence/M1/M1-5D-r1/`（位于工作区持久证据目录、未被 .gitignore 忽略；任务执行后回填实际报告、日志与证据链接，临时目录禁用规则遵循 Skill 长期证据归档约定）

### 待验证线索

- 2026-12-24 待验证线索：当前日期（距 2026-12-24 基线审计时点之后）PyPI/npm 漏洞库是否新增了针对既有锁定版本的 CVE 公告；验证方式：本任务在正式环境重新执行实时 `pip-audit` 与 5C `pnpm audit`，以执行当日实时漏洞库结果为准（若有新增高危公告则按依赖变更门控处理，不隐瞒）。

### 风险与恢复

- **风险**：若 2026-12-24 选型基线之后公开了新的传递依赖漏洞，执行日审计可能非零；按依赖变更门控在隔离环境升级对应补丁版本并重跑全量回归，不关闭审计。
- **兼容性**：首次创建后端依赖文件，不影响系统 Python。
- **回滚/恢复**：删除 `server/pyproject.toml`、`server/uv.lock`、`server/.venv` 与本任务创建的包骨架文件（仅处理路径确认在 `server/` 内的项）。

<a id="t-023"></a>
## 后端配置 `Settings`、限额常量、脱敏日志、领域异常与全部 Pydantic DTO

任务 ID：T-023

### 目标与边界

#### 目标
交付与 `api-contract.md` v1.2 数据字典字段 100% 一致的 DTO 边界层、配置和日志异常基础设施。

#### 范围内
- `core/config.py`：`Settings(BaseSettings)`（`env_prefix='W2M_'`、`extra='ignore'`）含 `host='127.0.0.1'`、`port=18080`（1024–65535）、`trusted_proxy_url=''`、`temp_dir=Path(tempfile.gettempdir())/'web2md'`、`temp_ttl_minutes=30`（5–120）、`log_level='INFO'` 与 `image_concurrency=5`（1–6）；`get_settings()` 用 `lru_cache`；非回环 `host` 打安全警告日志
- `core/constants.py`：对齐契约第 4 节与 2.6 节全部常量——协议 `http`/`https`、connect 5s/total 15s、重定向 5 跳与状态码集、HTML 10MB、上传 20MB、JSON 请求体硬上限 **25MB**（`JSON_BODY_MAX_BYTES`）、`dataUri` 最大长度 **14,000,000**、ZIP ≤2000 项/≤50MB/256KB 块、MHTML ≤5000 部件/深度 ≤10、TTL 默认 1800s/60s 扫描、图片 200 张/单张 10MB/批 100MB/并发默认 **5**（上限 6）/批次 120s、**后端出站连接全局信号量上限 `OUTBOUND_GLOBAL_CONCURRENCY = 20`**、`clientKey` 最大长度 120、`resourceId` 正则 `^[0-9a-f]{32}$` 与图片魔数表
- `core/logging.py`：`redact_url`（只留 scheme://host[:port]/path，path 中长随机段哈希，query/fragment/userinfo 丢弃，畸形 URL 不抛错）与 JSON formatter（输出固定字段 `timestamp`（ISO 带偏移）/`level`/`requestId`/`operation`/`durationMs`/`status`/`bytesIn`/`bytesOut`/`errorCode`/`target`），`ContextVar` requestId 与 `RotatingFileHandler`（≤10MB×3，UTF-8，去重 handler）；日志绝不打印正文、`data:` 内容或代理密码
- `domain/errors.py`：`DomainError(code: str, http_status: int, message: str, details: dict[str, Any] | None = None)`（纯 Python 不依赖 FastAPI）——**显式携带 `http_status` 属性，全项目禁止用全局 `code→http_status` 单值字典覆盖它**（支持 `INVALID_PARAMS` 在空文件 400 与普通参数错 422 场景化使用）
- `schemas/`：`ContractModel`（`alias_generator=to_camel`、`populate_by_name=True`、`serialize_by_alias=True`、`extra='forbid'`）；全部 DTO 字段与数据字典/第 5 节精确一致——`HealthResponse` 仅 `status`（`Literal['ok']`）、`version`（`str`）、`apiVersion`（`Literal['v1']`）；`FetchRequest`（`url` 1–8192、`allowPrivate` 默认 False、`forcedCharset` 允许 `'utf-8'/'gbk'/'gb18030'/'big5'/'gb2312'`（大小写归一、`gb2312` 在 service/validator 归一为 `'gb18030'` 处理但请求允许标签含 `gb2312`））；`FetchResponse`（`html`/`baseUrl`/`finalUrl`/`title: str | None`（字段必填但允许 None）/`charset`/`sourceType`/`warnings`）；`WarningItem`（`code`/`message`/`details` 默认 `{}`）；`ImageDownloadItem`（`clientKey` 1–120、`sourceType` 三枚举、`url`/`dataUri`（`max_length=14_000_000`）/`sourceResourceId` 条件必填）与 `ImageDownloadRequest`（`items` 1–200、`baseUrl` 默认 `''`、`allowPrivate` 默认 False）；**`ImageItemResult` 精确 11 字段**（`clientKey`/`status`/`fileName`/`relativePath`/`mimeType`/`ext`/`byteSize`/`resourceId`/`previewUrl`/`fromCache: bool`/`error`）；**`ImageBatchResponse` 精确 3 字段（`batchId`/`items`/`summary`）** 与 `ImageBatchSummary`（`total`/`ready`/`failed`/`skipped`）；文件解析 `EmbeddedResource`（`resourceId`/`kind`/`refs`/`resolvedUrl`/`previewUrl`/`mimeType`/`byteSize`）与 `FileParseResponse`；错误体序列化结构严格为 `{error:{code,message,details,requestId}}` 四键非空（`details` 为 `{}` 非 null，`requestId` 为非空字符串）

#### 范围外
- `ErrorBody` 中 `requestId` 不得声明为可空 `None`（`None` 不允许出现在线上 HTTP 错误体）
- 日志器不得打印请求体/HTML/`data:` 内容或 `user:pass@` 凭证

#### 不变项（重构任务必填）
- 无（非重构任务）

### 技术方案

#### 影响位置
- **页面/组件/状态**：无
- **服务端路由/服务/API**：为全部 5 个后端接口提供强类型 Request/Response DTO 与统一错误体结构
- **数据模型/迁移/存储**：`Settings` 与 `schemas/` 内存 DTO

#### 模块协作（新增模块或跨模块时按需填写）

被全部 5D 领域、服务与 API 路由依赖；字段集合与前端 `fe_types` 的 `zod` schema 一一对应。

#### 实现说明

- 先用脚本从数据字典导出 `FetchRequest`/`FetchResponse`/`ImageDownloadItem`/`ImageDownloadItemResult`（11 字段）/`HealthResponse` 等接口模型的线上 alias 集合 JSON，写进 `schemas` 单测逐类比对 `model_json_schema()`/`model_fields` alias 集合，确保零差集。
- `forcedCharset` 允许标签含 `gb2312` 时，在 `Field`/validator 做大小写归一（小写化），把 `'gb2312'` 映射为 codec `'gb18030'` 用于解码（契约 L241：别名归一到 `gb18030`）。

#### 权威文档引用
- **API 契约**：[api-contract.md](../../../tech/api-contract.md) 第 2.1/2.4/3/4/5 节与数据字典（`ErrorBody`/`HealthResponse`/`ImageItemResult` 等）
- **技术架构**：[tech-arch.md](../../../tech/tech-arch.md) 15.1 节 `DomainError(code, http_status, ...)` 与 15.3 节依赖注入
- **环境事实**：[dev-info.md](../../../info/dev/dev-info.md) 第 1～5 节与第 7 节（精确版本、目录入口、命令、固定端口 5180/18080、环境变量键名）
- **项目规则**：[project-rules.md](../../../rules/project-rules.md) 第 1～4 节（北极星最高准则、术语、技术栈与转换正确性硬约束、安全与数据边界）

### 实施步骤

1. 实现 `core/constants.py`（含 25MB/20 并发/14M dataUri 等全部常量）与 `domain/errors.py` `DomainError`。
2. 实现 `core/config.py` `Settings` 与 `core/logging.py` `redact_url`/JSON formatter/`RotatingFileHandler`。
3. 实现 `schemas/` 全部 DTO（核对 `relativePath`/`fromCache`/`batchId`/`apiVersion`/`title` 可空与 `requestId` 非空），写 Vitest 对应物 Pytest 字段集合比对脚本与脱敏/校验单测并跑通 `ruff`/`mypy`/`pytest`。

### 技术输入与交付

- **输入产物**：T-022 后端环境与 `api-contract.md` v1.2
- **历史关联**：无（首轮开发，无既有旧版本功能或历史返工任务）
- **输出产物**：`server/app/core/config.py`、`server/app/core/constants.py`、`server/app/core/logging.py`、`server/app/domain/errors.py`、`server/app/schemas/` 各 DTO 文件、`server/tests/test_config_logging_schemas.py`（计划路径以代码格式列出，待本任务执行时创建）
- **对接阶段**：全部 5D 领域/服务/路由模块

### 验证与验收

> 实现前列计划，执行后补实际结果。验证按 [project-rules.md](../../../rules/project-rules.md) 与 [tech-arch.md](../../../tech/tech-arch.md) 的分层工具矩阵执行，必验项与阶段反馈按 `22-stage-gates.md` 验收分工区分。

| 验收内容与依据 | 必验或阶段反馈 | 前置条件与验证步骤 | 预期结果 | 工具或确认人 | 实际结果与判定 | 证据或补证动作 |
|---|---|---|---|---|---|---|
|DTO 线上 alias 集合与数据字典机械比对 100% 一致（重点核对 11 字段图片项）|必验（L1 技术）|用脚本比对各 DTO `model_fields` 的 alias 集合与数据字典对应实体字段集合|`ImageItemResult` 恰 11 键（含 `relativePath`、`fromCache`，无 `localPath`）、`ImageBatchResponse` 恰 3 键（含 `batchId`）、`HealthResponse` 恰 3 键（含 `apiVersion`）、`FetchResponse.title` 序列化允许 `null`；全部差集为 0|Agent（Pytest）| 已通过（L1 技术）：测试直接解析 docs/tech/api-contract.md 数据字典表格逐实体求 alias 集合对称差——HealthResponse(3)、FetchRequest(3)、FetchResponse(7)、WarningItem(3)、EmbeddedResource(7)、FileParseResponse(8)、ImageDownloadItem(5)、ImageDownloadRequest(3)、ImageItemResult(11)、ImageBatchSummary(4)、ImageBatchResponse(3) 全部差集为 0；ErrorBody 外层 {error} 与 ErrorDetail 四键 {code,message,details,requestId} 精确；ImageItemResult 无 localPath 且含 relativePath/fromCache，FetchResponse.title 在 required 中且 schema 允许 null，全部 ContractModel 配置 extra='forbid' + camelCase alias_generator | [t023-verification.json](../../../test/evidence/M1/M1-5D-r1/t023-verification.json)、[t023-pytest.txt](../../../test/evidence/M1/M1-5D-r1/t023-pytest.txt)、[t023-mypy.txt](../../../test/evidence/M1/M1-5D-r1/t023-mypy.txt)、[t023-ruff.txt](../../../test/evidence/M1/M1-5D-r1/t023-ruff.txt) |
|`DomainError` 保留场景化 HTTP 状态不被全局字典覆盖（`INVALID_PARAMS` 支持 400/422）|必验（L1 技术）|实例化 `DomainError('INVALID_PARAMS', 400, ...)` 与 `DomainError('INVALID_PARAMS', 422, ...)` 检查属性，扫描全局是否有按 code 查表覆盖逻辑|两个实例 `http_status` 分别保留 400 与 422；代码中无按 code 强制覆盖 `http_status` 的全局映射|Agent（Pytest + 代码扫描）| 已通过（L1 技术）：DomainError('INVALID_PARAMS',400,...) 与 DomainError('INVALID_PARAMS',422,...) 实例 http_status 分别保留 400 与 422 互不覆盖，details 分别保留上下文与默认 {}；全 app 源码扫描无 ERROR_CODE_TO_STATUS/CODE_TO_HTTP_STATUS 全局覆盖表、无改写 err.http_status 赋值；build_error_payload 输出四键非空结构 | [t023-verification.json](../../../test/evidence/M1/M1-5D-r1/t023-verification.json)、[t023-pytest.txt](../../../test/evidence/M1/M1-5D-r1/t023-pytest.txt)、[t023-ruff.txt](../../../test/evidence/M1/M1-5D-r1/t023-ruff.txt) |
|`Settings` 边界、日志脱敏与 `ErrorBody` 非空序列化|必验（L1 技术）|环境变量覆盖与越界测试、`redact_url` 与日志捕获含 token query/HTML 测试、错误 dict 序列化检查|默认值与范围符合 `dev-info`；日志不含 query token/fragment/密码/HTML；错误体恰好四键且 `requestId` 非空 `str`、`details` 为 `{}` 非 null|Agent（Pytest）| 已通过（L1 技术）：Settings 默认值（127.0.0.1/18080/30min/5并发/INFO/temp_dir 默认 web2md）与 W2M_* 环境变量覆盖、port 1024–65535/ttl 5–120/concurrency 1–6/log_level 白名单/trusted_proxy_url http(s) 越界拒绝及非回环 host 安全警告日志全部通过，get_settings lru_cache 与 cache_clear 生效；JSON 日志固定 10 字段，redact_url 丢弃 userinfo/query/fragment、长随机 path 段哈希、data: 整体脱敏且畸形输入不抛错，日志输出不含 token/HTML/密码；ErrorBody 序列化严格四键、requestId 空串被 schema 拒绝、details 为 {} 非 null；常量 25MB JSON/20 全局并发/14M dataUri 等全部核对一致 | [t023-verification.json](../../../test/evidence/M1/M1-5D-r1/t023-verification.json)、[t023-pytest.txt](../../../test/evidence/M1/M1-5D-r1/t023-pytest.txt)、[t023-ruff.txt](../../../test/evidence/M1/M1-5D-r1/t023-ruff.txt)、[t023-mypy.txt](../../../test/evidence/M1/M1-5D-r1/t023-mypy.txt)（注：非回环告警触发位置已于 `M1-5D-r2` 移出 `Settings` validator，见下条本轮重验记录） |
| `M1-5D-r2` 重验（`Bug-001`）：`Settings` 纯配置化与 `warn_non_loopback_host` 按实际生效地址告警、监听参数优先级解析 | 必验（L1 技术） | 前置：步骤 5D 因 `Bug-001` 退回进行中，`T-023` 处于开发中；在 `server/` 运行新增/更新单测与 ruff/mypy | ① 默认与优先级解析恒为「显式 CLI `--host`/`--port` > `W2M_HOST`/`W2M_PORT`（OS 环境变量 > `.env` dotenv 文件） > 默认 `127.0.0.1`/`18080`」；② `Settings()` 实例化本身不产生非回环告警副作用；③ `warn_non_loopback_host` 仅对非 `127.0.0.1`/`localhost`/`::1` 地址输出含无鉴权暴露面、内网开关可被局域网他人调用风险的多行警告；④ ruff/mypy strict exit 0 | Agent（Pytest + ruff/mypy） | 已通过（`M1-5D-r2` 实测）：`Settings` 移除实例化告警 validator 并新增 `host` 非空校验与 UTF-8 dotenv 读取（`env_file_encoding="utf-8"`）；`resolve_listen_address` 单测覆盖默认值、OS 环境变量覆盖 dotenv、dotenv 独立生效、CLI `--host`/`--port` 覆盖环境变量及 1023/65536/0/空 host 越界拒绝全部符合预期；`warn_non_loopback_host` 对 `0.0.0.0`/`192.168.1.23` 输出含「非回环」「无登录鉴权」「局域网」「内网」的多行警告，对 `127.0.0.1`/`localhost`/`::1` 不告警；`ruff` 与 `mypy --strict`（36 文件）exit 0 | [m1-5d-r2-verification.json](../../../test/evidence/M1/M1-5D-r2/m1-5d-r2-verification.json)、[ruff 日志](../../../test/evidence/M1/M1-5D-r2/logs/02-ruff-check.log)、[mypy 日志](../../../test/evidence/M1/M1-5D-r2/logs/03-mypy-strict.log)、[pytest 日志](../../../test/evidence/M1/M1-5D-r2/logs/04-pytest-all.log) |

- **验证步骤**：在对应包工作目录执行测试与静态检查，测试临时文件用受控临时目录并在结束后清理；浏览器验证使用独立隔离环境。
- **质量门控**：在 `server/` 下 `uv run ruff check .`、`uv run mypy app`、`uv run pytest -W error::DeprecationWarning` 全部 exit 0。
- **验收标准**：
  - 所有 DTO 线上字段名与数据字典机械比对零差集（`relativePath`/`fromCache`/`batchId` 等齐全），`extra='forbid'` 生效。
  - `Settings` 常量（25MB/20/14M）、脱敏日志与 `DomainError.http_status` 语义正确。
- **基线证据**：无（非重构任务；前置需求与架构基线为已验收 PRD v0.7 与 `M1-3-r2` 技术架构 v1.1）
- **证据落点**：计划统一归档至工作区持久目录 `docs/test/evidence/M1/M1-5D-r1/`（位于工作区持久证据目录、未被 .gitignore 忽略；任务执行后回填实际报告、日志与证据链接，临时目录禁用规则遵循 Skill 长期证据归档约定）

### 待验证线索

- 2026-12-24 待验证线索：无额外未证实假设；实现阈值与行为以已验收 PRD、tech-arch 与 api-contract 数据字典为准。

### 风险与恢复

- **风险**：局部实现偏差导致与契约不一致。
- **兼容性**：无（首轮开发，严格遵循已冻结共享契约）。
- **回滚/恢复**：回退本任务新增文件或按本任务前快照恢复对应改动文件，保留验证证据。

<a id="t-024"></a>
## SSRF URL/IP 防线与固定已验证 IP 出站传输（含全局出站并发 20）

任务 ID：T-024

### 目标与边界

#### 目标
建立全后端唯一出站 HTTP 通道，防 SSRF/DNS rebinding/重定向跳内网/代理绕过与连接句柄耗尽。

#### 范围内
- `domain/url_guard.py`：`validate_http_url(raw) -> ValidatedUrl`——仅 `http`/`https`（其他协议抛 `UNSUPPORTED_PROTOCOL`），显式拒绝 `userinfo`（`@` 前非空）抛 `INVALID_URL`，拒绝畸形 host/前导八进制 IP 等解析异常抛 `INVALID_URL`
- `domain/ip_policy.py`：`is_ip_allowed(ip_str, allow_private)` 与 `classify_blocked_ip`——IPv4-mapped IPv6 解包再判；链路本地（`169.254.0.0/16`/`fe80::/10`）、未指定（`0.0.0.0`/`::`）与组播**恒拒**；环回/私网/CGNAT 仅 `allow_private=True` 放行，其余非全局地址 `is_global` 兜底 fail-closed；返回分类标签区分可否提示开内网开关
- `services/pinned_http.py`：`PinnedIpNetworkBackend`（`connect_tcp` 只连本次已验证 IP，保留原 `Host` 与 TLS SNI `server_hostname`，包装 `httpcore` 连接异常）与 `SafeAsyncHTTPTransport`（直连模式下替换 `self._pool` 为 `httpcore.AsyncConnectionPool` 注入自定义 backend，局部 `# type: ignore[attr-defined]` 注释与回归测试）；`settings.trusted_proxy_url` 非空时走独立代理路径（传 `proxy` 给 `httpx.AsyncClient`，不套直连固定 IP pool，并在结果/注释标明代理出口边界变化）
- `safe_get_stream`：手动循环处理 `301/302/303/307/308` 重定向（`Location` `urljoin` 后每跳重新 `validate_http_url` + DNS 解析 + 全部待连接 IP `is_ip_allowed` 校验，超限 `REDIRECT_LIMIT_EXCEEDED`、跳目标被拦 `REDIRECT_SSRF_BLOCKED`、`allowPrivate` 全链一致）；`getaddrinfo` 用 `run_in_executor` 不阻塞循环；每次新建独立 `httpx.AsyncClient`（`trust_env=False`、`follow_redirects=False`）并在 `finally` 关闭（防池跨策略串线）
- **全局出站并发信号量 20**：模块内维护由 `Settings`/事件循环绑定或懒初始化的 `asyncio.Semaphore(OUTBOUND_GLOBAL_CONCURRENCY)`（上限 20），每次 `safe_get_stream` 发起出站请求时在信号量保护下执行（跨页面抓取与图片下载共享句柄上限保护，单批内图片并发 5 另在 image_service 控制），防止多并发批次耗尽本机 socket/句柄
- 超时与流式上限：整条链共享 connect ≤5s 与 `time.monotonic()` 总 deadline ≤15s；按 256KB 分块流式读取累计字节达到 `max_bytes` 立即中止关闭连接抛 `PAYLOAD_TOO_LARGE`；非 2xx 抛 `UPSTREAM_HTTP_ERROR`（`details.upstreamStatus`）；`referer_retry_base` 合法 http(s) 且首次 403 时以 `Referer: baseUrl` 重试一次（同样逐跳 SSRF 且共享总 deadline）；异常包装保留机器可读错误码

#### 范围外
- 除 `pinned_http.py` 外任何后端模块不得新建 `httpx.AsyncClient`（静态门禁扫描强制）
- 不携带用户 Cookie/凭证，不读取系统 `HTTP_PROXY`（`trust_env=False`）

#### 不变项（重构任务必填）
- 无（非重构任务）

### 技术方案

#### 影响位置
- **页面/组件/状态**：无
- **服务端路由/服务/API**：内部统一出站函数供 API-2 与 API-4 调用
- **数据模型/迁移/存储**：内存 DNS 解析与信号量状态（无持久化）

#### 模块协作（新增模块或跨模块时按需填写）

上游 `domain/url_guard`/`ip_policy`（本任务内）供 `be_fetch_api` 与 `image_service_api` 唯一复用。

#### 实现说明

- 信号量按运行事件循环惰性创建（模块级 `_global_semaphore: asyncio.Semaphore | None = None` 配锁，或在 app lifespan 初始化注入 `safe_get_stream` 配置，避免跨 loop 绑定异常——测试用独立 loop 时重置），确保 `asyncio.gather` 多并发请求下到同时发出的 TCP 出站连接不超过 20。
- 全局代理环境变量 `HTTP_PROXY` 蜜罐测试验证 `trust_env=False` 下蜜罐命中次数恒为 0。

#### 权威文档引用
- **API 契约**：[api-contract.md](../../../tech/api-contract.md) 第 3 节 SSRF/重定向/DNS/超时错误码与 2.6 节全局并发 20 约束
- **技术架构**：[tech-arch.md](../../../tech/tech-arch.md) 2.3 节 `pinned_http` 契约、[ADR-004](../../../tech/arch/ADR-004-安全出站抓取固定IP连接与内容沙箱防线.md)
- **环境事实**：[dev-info.md](../../../info/dev/dev-info.md) 第 1～5 节与第 7 节（精确版本、目录入口、命令、固定端口 5180/18080、环境变量键名）
- **项目规则**：[project-rules.md](../../../rules/project-rules.md) 第 1～4 节（北极星最高准则、术语、技术栈与转换正确性硬约束、安全与数据边界）

### 实施步骤

1. 实现 `url_guard.py`/`ip_policy.py` 纯函数与参数化边界单测（进制混淆/IPv4-mapped/恒拒 CIDR 等）。
2. 实现 `pinned_http.py`（固定 IP backend、transport、全局信号量 20、直连/代理路径分离、`safe_get_stream` 重定向/deadline/流式计数/Referer 重试）。
3. 编写 Pytest（动态空闲端口本地 `uvicorn.Server` 测试站与测试 DNS 注入 fixture）迁移并扩展 51 项 spike 断言：SSRF 全向量零 TCP 到达、`allowPrivate` 单跳开关与重定向内网拦截、>5 跳拒绝、自签测试证书（本机 openssl 在 tmp_path 生成或测试向量）验证固定 IP 保留 SNI/Host、先开后关 `allowPrivate` 无 keep-alive 串线、`HTTP_PROXY` 蜜罐 0 命中、并发 30 个请求时瞬时出站 TCP 连接峰值 ≤20、超时 ≤15s 与超字节立即中止；跑通 `ruff`/`mypy`/`pytest`。

### 技术输入与交付

- **输入产物**：T-023 `Settings`/`DomainError`/常量
- **历史关联**：无（首轮开发，无既有旧版本功能或历史返工任务）
- **输出产物**：`server/app/domain/url_guard.py`、`server/app/domain/ip_policy.py`、`server/app/services/pinned_http.py`、`server/tests/test_url_guard_ip_policy.py`、`server/tests/test_pinned_http_security.py`（计划路径以代码格式列出，待本任务执行时创建）
- **对接阶段**：URL 抓取服务与图片下载服务唯一出站通道

### 验证与验收

> 实现前列计划，执行后补实际结果。验证按 [project-rules.md](../../../rules/project-rules.md) 与 [tech-arch.md](../../../tech/tech-arch.md) 的分层工具矩阵执行，必验项与阶段反馈按 `22-stage-gates.md` 验收分工区分。

| 验收内容与依据 | 必验或阶段反馈 | 前置条件与验证步骤 | 预期结果 | 工具或确认人 | 实际结果与判定 | 证据或补证动作 |
|---|---|---|---|---|---|---|
|SSRF 全向量在页面/通用通道上 fail-closed 且零 TCP 到达（P0-1 用例 2/3/5 底层）|必验（L1 技术）|运行参数化安全测试（环回 v4/v6、私网、CGNAT、链路本地开关恒拒、未指定、组播、IPv4-mapped、十进制/十六进制/短写/八进制混淆、userinfo、多 A 含私网、`file:`/`ftp:` 等）|全部被对应错误码拒绝，本地蜜罐接收到的未授权连接数恒为 0|Agent（Pytest）| 已通过（L1 技术）：参数化覆盖环回 IPv4/IPv6/IPv4-mapped、私网与 172.15/172.32 边界、CGNAT 与 100.63/100.128 边界、链路本地（169.254.169.254/fe80::）开关 True 也恒拒、未指定、组播、广播、非全局保留地址、十进制 2130706433/十六进制 0x7f000001/八进制 0177.0.0.1/短写 127.1 混淆字面量、多 IP 含私网、userinfo、file:/ftp:/javascript:/data: 协议；未授权环回回环/多 IP 测试全部以对应错误码（SSRF_BLOCKED/UNSUPPORTED_PROTOCOL）拒绝且本地蜜罐 TCP 到达数恒为 0（含 HTTP_PROXY 蜜罐 0 命中） | [t024-verification.json](../../../test/evidence/M1/M1-5D-r1/t024-verification.json)、[t024-pytest.txt](../../../test/evidence/M1/M1-5D-r1/t024-pytest.txt)、[t024-mypy.txt](../../../test/evidence/M1/M1-5D-r1/t024-mypy.txt)、[t024-ruff.txt](../../../test/evidence/M1/M1-5D-r1/t024-ruff.txt) |
|固定已验证 IP 连接保留 Host/SNI、逐跳重定向与独立 client 无池串线|必验（L1 技术）|本地 HTTPS/HTTP 测试服务配合测试 DNS 解析与自签测试证书实测域名请求与重定向|`allowPrivate=true` 可连回环测试站且服务端收到原 `Host` 与 SNI；跳内网报 `REDIRECT_SSRF_BLOCKED`、超 5 跳报 `REDIRECT_LIMIT_EXCEEDED`；先开后关同 URL 第二次仍拦截；`HTTP_PROXY` 蜜罐 0 到达|Agent（Pytest）| 已通过（L1 技术）：真实本地 HTTPS 自签测试站（测试 CA 签发、check_hostname=True 完成 fake-tls.example 域名校验）+ 测试 DNS 映射 fake-tls.example→127.0.0.1 实测返回 200，服务端收到原 Host `fake-tls.example:<port>` 且 TLS SNI 回调收到 `fake-tls.example`；手动重定向恰好 5 跳成功、第 6 跳报 REDIRECT_LIMIT_EXCEEDED/502，跳链路本地报 REDIRECT_SSRF_BLOCKED/403（并捕获 httpx 对 Location: javascript:alert(1) 内部解析抛 InvalidURL 映射为 REDIRECT_SSRF_BLOCKED 的真实边界）；每次请求独立 AsyncClient 先开后关同 URL 第二次仍拦截（服务端命中计数不变，无 keep-alive 串线）；trust_env=False 环境代理蜜罐 0 到达；代理模式独立分支本地 IP 字面量预检且日志标注边界变化 | [t024-verification.json](../../../test/evidence/M1/M1-5D-r1/t024-verification.json)、[t024-pytest.txt](../../../test/evidence/M1/M1-5D-r1/t024-pytest.txt)、[t024-ruff.txt](../../../test/evidence/M1/M1-5D-r1/t024-ruff.txt) |
|全局出站信号量 20、流式上限与总超时生效且全后端仅此一处建 client|必验（L1 技术）|并发发起 30 个慢响应请求测服务端同时活跃连接峰值；超 10MB 与慢滴漏测试；`rg` 扫描 `AsyncClient`|并发瞬时活跃连接峰值 ≤20；超字节立即中止 `PAYLOAD_TOO_LARGE`、超时 ≤15s `UPSTREAM_TIMEOUT`；除 `pinned_http.py` 外 0 处 `httpx.AsyncClient`|Agent（Pytest + 扫描脚本）| 已通过（L1 技术）：并发 30 个慢响应请求实测服务端瞬时活跃连接峰值落在 (5,20] 区间（≤20 全局信号量生效）；流式 max_bytes=512KB 遇大响应立即中止返回 PAYLOAD_TOO_LARGE/413 且快速关闭；总 deadline（total_timeout 传入 0.6s 验证机制、默认 15s 常量核对）在慢响应 3s 前中止映射 UPSTREAM_TIMEOUT/504（details.phase 合法）；全后端 app/ 静态扫描确认仅 services/pinned_http.py 含 AsyncClient，url_guard/ip_policy 纯 Python 不 import fastapi/httpx/services，ruff 与 mypy strict 全 exit 0 | [t024-verification.json](../../../test/evidence/M1/M1-5D-r1/t024-verification.json)、[t024-pytest.txt](../../../test/evidence/M1/M1-5D-r1/t024-pytest.txt)、[t024-ruff.txt](../../../test/evidence/M1/M1-5D-r1/t024-ruff.txt) |

- **验证步骤**：全部真实 TCP 测试使用 `127.0.0.1` 动态空闲端口临时服务（`server.should_exit=True` 并 await 收尾），绝不触碰 5180/18080/5173/8000；测试证书在 `tmp_path` 生成不入库。
- **质量门控**：在 `server/` 下 `ruff`、`mypy app`、`pytest -W error::DeprecationWarning` 全部 exit 0。
- **验收标准**：
  - SSRF/固定 IP/SNI/Host/独立 client 安全断言全部通过，且有全局出站信号量 20 并发峰值实测证据。
  - 超时（15s）与流式字节上限硬中止生效，代理路径与直连固定 IP 路径不混用。
- **基线证据**：无（非重构任务；前置需求与架构基线为已验收 PRD v0.7 与 `M1-3-r2` 技术架构 v1.1）
- **证据落点**：计划统一归档至工作区持久目录 `docs/test/evidence/M1/M1-5D-r1/`（位于工作区持久证据目录、未被 .gitignore 忽略；任务执行后回填实际报告、日志与证据链接，临时目录禁用规则遵循 Skill 长期证据归档约定）

### 待验证线索

- 2026-12-24 待验证线索：无额外未证实假设；实现阈值与行为以已验收 PRD、tech-arch 与 api-contract 数据字典为准。

### 风险与恢复

- **风险**：局部实现偏差导致与契约不一致。
- **兼容性**：无（首轮开发，严格遵循已冻结共享契约）。
- **回滚/恢复**：回退本任务新增文件或按本任务前快照恢复对应改动文件，保留验证证据。

<a id="t-025"></a>
## 编码嗅探 `charset_sniff`、URL 抓取服务 `fetch_service` 与 API-2 `/fetch`

任务 ID：T-025

### 目标与边界

#### 目标
打通后端 URL 安全抓取接口 API-2，返回字段与 `WarningItem` 9 枚举严格符合契约的 UTF-8 HTML 响应。

> **2026-12-26 后续联调叠加修订（`CHG-20261226-01` / `ADR-006`，待随步骤 7 `M1-7-r3` L3 一并确认）**：原 `T-025` 任务级历史产出与验收记录保留不改写；后续用户 `/goal` 目标口径要求纯 SPA URL 也转出与页面可见主要内容一致的 Markdown，在 `fetch_service.py` 静态命中 `is_likely_spa_shell` 分支上叠加 `services/browser_render_service.py` 与 `scripts/chrome_cdp_render.mjs` 本机 Chrome 零依赖渲染回退（接口字段/错误码/9 码枚举不变，失败退回原 `LIKELY_SPA_SHELL` 规则）。实现、测试先行证据与验证记录统一归口 [STEP-7.md 目标口径补充小节](STEP-7.md#t-043) 与 [M1-7-r3 终验报告](../../../test/evidence/M1/M1-7-r3/typical-real-sites-final.json)（L1/L2 已通过，L3 确认随 `M1-7-r3`）。

#### 范围内
- `domain/charset_sniff.py` 按契约 L271–277 精确 6 级顺序实现 `decode_html(raw, header_content_type=None, forced_charset=None)`：① 手动 `forcedCharset`（大小写不敏感，允许 `'utf-8'/'gbk'/'gb18030'/'big5'`，**`'gb2312'` 作为别名归一到 `'gb18030'`**；`'gbk'` 用 `'gb18030'` 解码，严格解码失败抛 `ENCODING_DECODE_FAILED` 422）；② BOM：UTF-8 BOM 用 **`utf-8-sig`** 去 BOM，UTF-16 LE/BE（`FF FE`/`FE FF`）用 **`utf-16`** 解码；③ 前 4096 字节 ASCII 扫描 `<meta>` charset：合法则严格尝试，**若与 HTTP `charset` 冲突且按 meta 严格解码失败则回退 HTTP charset，并在结果标记 `metaCharsetMismatch`（`used`/`declared`）供 service 产出 `META_CHARSET_MISMATCH` 警告**；④ HTTP `Content-Type` 的 `charset=` 参数（codec 合法时严格尝试）；⑤ 依次严格尝试 `utf-8` → `gb18030` → `big5`（`errors='strict'`）；⑥ `charset_normalizer.from_bytes(raw).best()` 兜底解码并标记统计探测兜底（附警告），完全失败报 `422 ENCODING_DECODE_FAILED`。返回 `DecodedHtml(text, charset, charsetMode 元信息)`，`charset` 为实际解码规范名（如 `forcedCharset='gbk'` 时返回 `'gb18030'`）
- `services/fetch_service.py`：调 `safe_get_stream`（桌面 UA，`max_bytes` 10MB，`allow_private=req.allow_private`）；`Content-Type` 主类型为 `text/html` 或 `application/xhtml+xml` 接受；缺失时读前 512 字节嗅探 `<!doctype html`/`<html`；非 HTML 抛 `NON_HTML_RESPONSE`（502）；调用 `decode_html`；`baseUrl = finalUrl`（最终落地 URL），`sourceType='url'`，**`title` 从 `<title>` 提取去空白（无标题或空标题为 `None` 即 JSON `null`，绝不填空字符串）**
- `WarningItem` 警告严格使用契约 9 个合法 `code`：发生重定向产 `REDIRECTED`（`details.redirectCount`/`details.finalUrl`）；检测到非 UTF-8 已归一产 `NON_UTF8_CONVERTED`（`details.charset`）；手动指定编码生效产 `CHARSET_FORCED`（`details.charset`）；meta 与 header/BOM 冲突产 `META_CHARSET_MISMATCH`（`details.used`/`details.declared`）；疑似 JS 空壳按契约 L266 严格条件（原始 HTML 可见文本去空白 <80 字且无正文图片/表格特征且 `<script>` 节点数 ≥5）产 `LIKELY_SPA_SHELL`（提示用浏览器另存导入）；无其他自创 code
- `api/errors.py`：注册 `DomainError` 处理器——**严格使用 `err.http_status`** 返回 `{error:{code,message,details: err.details or {}, requestId}}`（`requestId` 取当前 ContextVar 非空字符串，无则生成 32 hex 并写入）；`RequestValidationError` → **422 `INVALID_PARAMS`**（`details.issues`）；`StarletteHTTPException` 转统一 JSON 错误体；未知 `Exception` → **500 `INTERNAL_ERROR`**（记服务端错误日志不泄露堆栈）
- `api/fetch.py`（`POST /api/v1/fetch` 薄路由 `response_model=FetchResponse`）、`api/router.py`（聚合 `/api/v1` 前缀先挂 fetch）与最小 `main.py`（`FastAPI` 实例注册上述异常处理器与路由；预留 `app.state.temp_store` 初始化和 `get_temp_store` 依赖接口或留待 `app_assembly` 完整补齐，保证本任务 ASGI 测试可独立运行）
- 同时实现 `api/health.py` 提供 `GET /api/v1/health` 最小正式版（返回精确 `HealthResponse`：`status='ok'`、`version` 读取 `pyproject.toml` 项目版本（如 `'0.1.0'`）、`apiVersion='v1'`，纯内存 ≤200ms 无外网请求），挂入 `/api/v1` 聚合器供前端健康徽标联调使用（后续 `app_assembly` 统一装配中间件头与 lifespan 时复用该路由）。

#### 范围外
- 后端不做 HTML 正文清洗或 Turndown（原样 UTF-8 返回保留脚本供前端沙箱处理）
- 不记录 URL query 原文或 HTML 正文到日志

#### 不变项（重构任务必填）
- 无（非重构任务）

### 技术方案

#### 影响位置
- **页面/组件/状态**：无
- **服务端路由/服务/API**：`POST /api/v1/fetch`（API-2）与统一错误 JSON 封装
- **数据模型/迁移/存储**：请求级内存处理（不建持久缓存）

#### 模块协作（新增模块或跨模块时按需填写）

供 T-026 中前端 `httpAdapter` 直接调用验证，并在步骤 6 正式整合。

#### 实现说明

- `gb2312` 别名在手动指定编码分支处理：若传入 `'gb2312'` 按 `'gb18030'` 严格解码并返回规范名 `'gb18030'`。
- `title` 用 HTML 正则/DOM 提取 `<title>` 内容 `.strip()`，结果为空字符串时赋 `None`，确保线上 JSON 为 `null`。

#### 权威文档引用
- **API 契约**：[api-contract.md](../../../tech/api-contract.md) 5.3 节（API-2 全部规则与 `WarningItem` 9 code）、第 3 节错误码与数据字典
- **技术架构**：[tech-arch.md](../../../tech/tech-arch.md) 2.3 节 `charset_sniff`/`fetch_service` 签名与 2.4 节编码归属
- **环境事实**：[dev-info.md](../../../info/dev/dev-info.md) 第 1～5 节与第 7 节（精确版本、目录入口、命令、固定端口 5180/18080、环境变量键名）
- **项目规则**：[project-rules.md](../../../rules/project-rules.md) 第 1～4 节（北极星最高准则、术语、技术栈与转换正确性硬约束、安全与数据边界）

### 实施步骤

1. 实现 `charset_sniff.py` 6 级嗅探与 meta/header 冲突标记并写纯单测（GBK 无声明、`gbk`→`gb18030` 返回、`gb2312` 别名、UTF-8/UTF-16 BOM、`META_CHARSET_MISMATCH` 回退、错误强制编码失败）。
2. 实现 `fetch_service.py` 与 5 类精确 `WarningItem.code` 生成（核对每个 code 属于数据字典 9 枚举集合）。
3. 实现 `api/errors.py` 全部异常处理器、`api/fetch.py`、`api/router.py` 与最小 `main.py`，写 Pytest ASGI 测试（`httpx.ASGITransport` + 本地动态测试站/monkeypatch 受控出站）覆盖 P0-1 用例 2–6 后端断言、camelCase 键名、`title: null`、SPA 空壳 4 要素条件与错误体四键非空。

### 技术输入与交付

- **输入产物**：T-024 `safe_get_stream` 与 T-023 DTO
- **历史关联**：无（首轮开发，无既有旧版本功能或历史返工任务）
- **输出产物**：`server/app/domain/charset_sniff.py`、`server/app/services/fetch_service.py`、`server/app/api/errors.py`、`server/app/api/fetch.py`、`server/app/api/router.py`、`server/app/main.py`（最小装配）、`server/tests/test_charset_sniff.py`、`server/tests/test_fetch_api.py`、`server/app/api/health.py`（计划路径以代码格式列出，待本任务执行时创建）
- **对接阶段**：URL 切片早期真实链路验证与步骤 6 整合

### 验证与验收

> 实现前列计划，执行后补实际结果。验证按 [project-rules.md](../../../rules/project-rules.md) 与 [tech-arch.md](../../../tech/tech-arch.md) 的分层工具矩阵执行，必验项与阶段反馈按 `22-stage-gates.md` 验收分工区分。

| 验收内容与依据 | 必验或阶段反馈 | 前置条件与验证步骤 | 预期结果 | 工具或确认人 | 实际结果与判定 | 证据或补证动作 |
|---|---|---|---|---|---|---|
|6 级编码顺序、`gb2312` 别名、UTF-16 BOM 与 `META_CHARSET_MISMATCH` 警告正确（P0-1 用例 4）|必验（L1 技术）|运行编码单测与 API 测试：无声明 GBK、meta `gb2312`、UTF-16 LE BOM、meta 与 header 冲突且 meta 解码失败回退 header、手动 `gbk`/`gb2312` 与错误手动 UTF-8|中文无乱码；`gbk`/`gb2312` 实际用 `gb18030` 解码且 `charset` 如实为 `'gb18030'`；冲突回退时 `warnings` 含 `code='META_CHARSET_MISMATCH'`（`details.used`/`declared` 正确）；非 UTF-8 有 `NON_UTF8_CONVERTED`、手动指定有 `CHARSET_FORCED`；强制编码失败返回 422 `ENCODING_DECODE_FAILED`|Agent（Pytest）| 已通过（L1 技术）：六级编码顺序 forced → BOM(UTF-8 BOM 用 utf-8-sig 去 BOM、UTF-16 LE/BE 用 utf-16) → 前 4096 字节 <meta>（含 http-equiv content charset）→ HTTP header charset → utf-8/gb18030/big5 严格 → charset_normalizer 统计兜底全部实现并测试通过；gbk 与 gb2312 别名均按 gb18030 解码且 charset 如实返回 'gb18030'（大小写不敏感）；无声明 GBK 第 5 级命中 gb18030 中文无乱码且带 NON_UTF8_CONVERTED，手动 gbk/gb2312 带 CHARSET_FORCED；meta 与 header 冲突且 meta 严格解码失败回退 header 时产 META_CHARSET_MISMATCH（details.used='utf-8'、details.declared='gb2312'）；错误强制编码返回 422 ENCODING_DECODE_FAILED；纯 ASCII 优先 utf-8 不误判 Big5；统计兜底走 9 码白名单内 NON_UTF8_CONVERTED 不自创 code | [t025-verification.json](../../../test/evidence/M1/M1-5D-r1/t025-verification.json)、[t025-pytest.txt](../../../test/evidence/M1/M1-5D-r1/t025-pytest.txt)、[t025-mypy.txt](../../../test/evidence/M1/M1-5D-r1/t025-mypy.txt)、[t025-ruff.txt](../../../test/evidence/M1/M1-5D-r1/t025-ruff.txt) |
|API-2 camelCase 契约、无标题 `title=null`、SPA 空壳精确条件与 `WarningItem.code` 白名单|必验（L1 技术）|打 `/api/v1/fetch` 测试正常文章、无 title HTML、SPA 空壳（<80 字、无图表、≥5 script）、误报对照（<80 字但 script 仅 2 个）|响应键名全 camelCase，`title` 无标题时严格 JSON `null` 非 `''`；SPA 空壳精确命中 `LIKELY_SPA_SHELL`（对照不误报）；所有 `warnings[].code` 都属于契约 9 个合法枚举|Agent（Pytest ASGI）| 已通过（L1 技术）：GET /api/v1/health 返回精确 3 键 {status:'ok', version:'0.1.0'（读取 pyproject.toml）, apiVersion:'v1'} 且无外网请求；POST /api/v1/fetch 真实本地抓取响应严格 7 个 camelCase 键、baseUrl===finalUrl、sourceType='url'、title 无 <title> 或纯空白时严格 JSON null 非空串、有标题去空白；后端原样返回 UTF-8 HTML（含未去噪 script 与相对 ./doc 链接供前端处理）；SPA 空壳精确三条件（可见非空白 <80 字、无 img/table、script≥5）命中 LIKELY_SPA_SHELL（details.scriptCount/visibleChars），2 个 script 对照、含 img 对照、≥80 字对照三组均不误报；全部 warnings[].code 属于契约 9 枚举白名单（测试由 schema Literal 强制约束） | [t025-verification.json](../../../test/evidence/M1/M1-5D-r1/t025-verification.json)、[t025-pytest.txt](../../../test/evidence/M1/M1-5D-r1/t025-pytest.txt)、[t025-ruff.txt](../../../test/evidence/M1/M1-5D-r1/t025-ruff.txt) |
|上游非 2xx、非 HTML、超限、SSRF/重定向错误映射及错误体 `requestId` 非空|必验（L1 技术）|请求 403 上游、PDF、>10MB 流、内网回环（默认关开关）与超 5 跳重定向端点|分别返回 `UPSTREAM_HTTP_ERROR`（`details.upstreamStatus=403`）/502、`NON_HTML_RESPONSE`/502、`PAYLOAD_TOO_LARGE`/413、`SSRF_BLOCKED`/403、`REDIRECT_LIMIT_EXCEEDED`/502；所有错误响应 `error` 严格四键、`requestId` 非空 string 且 `details` 非 null|Agent（Pytest）| 已通过（L1 技术）：真实本地动态端口测试站经 httpx.ASGITransport 打 /api/v1/fetch 验证错误映射——上游 403 → 502 UPSTREAM_HTTP_ERROR（upstreamStatus=403）、application/pdf 与缺失 CT 非 HTML 字节 → 502 NON_HTML_RESPONSE、超 10MB HTML 流式中止 → 413 PAYLOAD_TOO_LARGE、内网回环未开开关 → 403 SSRF_BLOCKED（blockedCategory='loopback' 且测试站目标命中计数零增加）、无限重定向超 5 跳 → 502 REDIRECT_LIMIT_EXCEEDED；同 code INVALID_PARAMS 场景化 http_status=400 与 422 在线上响应精确保留（证明未被全局字典覆盖）；RequestValidationError 返回 422 INVALID_PARAMS（details.issues 含 path/message），未知路径 404 NOT_FOUND；全部错误响应 error 严格四键、requestId 非空 string、details 非 null、响应头 X-Request-Id 与 body requestId 一致且带 Cache-Control: no-store / nosniff；未知 RuntimeError 兜底返回 500 INTERNAL_ERROR 且响应不含堆栈/异常类名/内部细节 | [t025-verification.json](../../../test/evidence/M1/M1-5D-r1/t025-verification.json)、[t025-pytest.txt](../../../test/evidence/M1/M1-5D-r1/t025-pytest.txt)、[t025-ruff.txt](../../../test/evidence/M1/M1-5D-r1/t025-ruff.txt) |

- **验证步骤**：在对应包工作目录执行测试与静态检查，测试临时文件用受控临时目录并在结束后清理；浏览器验证使用独立隔离环境。
- **质量门控**：在 `server/` 下 `ruff`、`mypy app`、`pytest -W error::DeprecationWarning` 全部 exit 0。
- **验收标准**：
  - 编码 6 级顺序与 `gb2312` 别名/UTF-16/`META_CHARSET_MISMATCH` 全部实现并测试通过。
  - API-2 线上字段与 `WarningItem` 9 code 严格受契约约束，`title` 无值为 `null`，错误体四键非空且 HTTP 状态来自 `DomainError.http_status`。
- **基线证据**：无（非重构任务；前置需求与架构基线为已验收 PRD v0.7 与 `M1-3-r2` 技术架构 v1.1）
- **证据落点**：计划统一归档至工作区持久目录 `docs/test/evidence/M1/M1-5D-r1/`（位于工作区持久证据目录、未被 .gitignore 忽略；任务执行后回填实际报告、日志与证据链接，临时目录禁用规则遵循 Skill 长期证据归档约定）

### 待验证线索

- 2026-12-24 待验证线索：无额外未证实假设；实现阈值与行为以已验收 PRD、tech-arch 与 api-contract 数据字典为准。

### 风险与恢复

- **风险**：局部实现偏差导致与契约不一致。
- **兼容性**：无（首轮开发，严格遵循已冻结共享契约）。
- **回滚/恢复**：回退本任务新增文件或按本任务前快照恢复对应改动文件，保留验证证据。

<a id="t-026"></a>
## URL 主链路早期真实链路验证（业务切片开发期验证检查点）

任务 ID：T-026

### 目标与边界

#### 目标
依据 `22-stage-gates.md`「业务切片的真实链路验证」在大量非 URL 功能开发前跑通 URL 切片真实链路，前置验证第一重点风险并留下开发期证据。

#### 范围内
- 环境启动与核验：启动后端 `uvicorn app.main:app --host 127.0.0.1 --port 18080`（先查端口占用归属）与前端 `pnpm --dir web dev`（`127.0.0.1:5180` `strictPort`）；用 PowerShell 核实两端口监听 PID 为本流程进程，前端页面默认使用 `httpAdapter`（Network 确认请求发向 `/api/v1/fetch` 与 `/api/v1/health` 而非 Mock 静态数据）
- URL 主链路真实联通验证（Chrome DevTools MCP `isolatedContext` 无痕隔离环境）：① 打开 `http://127.0.0.1:5180` 健康徽标在 2s 内变绿；② 内网开关开启抓取本机可控 HTTP 测试文章站（含侧栏广告、相对链接 `./doc` 与相对图片 `/img/a.png`、表格、代码块）验证后端 200、前端自动完成 Step 0–8 + Turndown，左预览展示内容、右 Markdown 正文完整无重复且链接解析为目标站绝对 URL（绝不含 `localhost`/`127.0.0.1:5180` 污染）；③ 选取 2～3 个公开无需登录的技术博客/文档 URL 做真实静态抓取（低频单次访问），人工对照浏览器原页面核查核心段落/标题/代码是否“不缺失、不重复”，记录三档模式基础切换差异与真实网页结构暴露的规则边界问题
- 异常与降级路径早期验证：内网开关关闭抓 `http://127.0.0.1` 测试站验证返回 `SSRF_BLOCKED` 安全提示且不清空上次成功 Markdown（本地测试服务连接计数为 0）；目标返回 `application/pdf` 或 HTTP 403 验证对应错误提示且保留上次结果；抓取慢响应点击“取消”验证请求中止恢复输入；停止后端进程验证健康徽标变红（5s 周期或点按立即重检）与使用简洁粘贴框转换 HTML 不依赖后端仍正常出 Markdown（P0-3 用例 2 核心机制早期验证），随后重启后端恢复绿点
- 问题闭环与开发期证据留存：早期验证暴露的前端流水线/渲染/控制器或后端抓取/编码缺陷，在授权范围内定位修复并跑受影响单测+重跑本链路；若暴露必须改变已冻结 `api-contract` 字段或核心架构/PRD 范围的问题，暂停并按门控上报用户而不擅改契约。全部原始结果、截图、Network 摘要与前后端日志摘要归档至持久目录 `docs/test/evidence/M1/url-slice-early-check/`（日志用 `.txt`/`.json` 后缀）

#### 范围外
- **本任务只是开发期业务切片真实链路验证检查点，不代表 5C 或 5D 整阶段验收通过，不授予进入正式步骤 6 的资格**（正式步骤 6 仍须 5C 与 5D 整阶段均验收通过后进入）
- 本窗口期 5C 与 5D 在 `project-progress.md` 均保持 `进行中 + 未提交`；不合并 5C/5D 验收，不跳过用户验收门控
- 不为本验证在页面临时改回硬编码 Mock 数据冒充真实联通

#### 不变项（重构任务必填）
- 无（非重构任务）

### 技术方案

#### 影响位置
- **页面/组件/状态**：已组装的最小工作台壳（不新增复杂 UI 组件，仅修复验证中发现的局部缺陷）
- **服务端路由/服务/API**：真实 `/api/v1/health` 与 `/api/v1/fetch`（开发代理 `5180` 与直连/同源核对）
- **数据模型/迁移/存储**：开发期验证证据 JSON/截图/文本记录（持久归档，非用户业务数据）

#### 模块协作（新增模块或跨模块时按需填写）

组合前端 URL 最小闭环（T-021 及其上游全部模块）与后端 URL 接口（T-025）→ 输出验证报告 → 通过后回到 5C 补齐剩余任务（`export_core` 等）。

#### 实现说明

- 公开网页对照采用人工记录表（样本 URL、HTTP 状态、核心段落目测核对命中情况、非预期重复块目测/脚本计数），结论写入 JSON 报告不事后修改数据美化。
- 开发期修复若改动了已完成的 T-007～T-025 模块代码，复跑该模块原 Vitest/Pytest 确保原任务验收结论不被破坏。

#### 权威文档引用
- **API 契约**：[api-contract.md](../../../tech/api-contract.md) 5.2/5.3 节与第 3 节错误码（真实报文核对）
- **技术架构**：[tech-arch.md](../../../tech/tech-arch.md) 2.5 节链路 A；`22-stage-gates.md`「业务切片的真实链路验证」规则
- **环境事实**：[dev-info.md](../../../info/dev/dev-info.md) 第 1～5 节与第 7 节（精确版本、目录入口、命令、固定端口 5180/18080、环境变量键名）
- **项目规则**：[project-rules.md](../../../rules/project-rules.md) 第 1～4 节（北极星最高准则、术语、技术栈与转换正确性硬约束、安全与数据边界）

### 实施步骤

1. 检查 5180/18080 端口占用归属后启动前后端开发服务，确认 Network 中请求为真实 `/api/v1/*` 接口。
2. 在 Chrome DevTools MCP `isolatedContext` 执行内网测试文章抓取、公开技术文章抓取（1～3 篇）与三档切换核对，记录去噪召回与重复情况截图和 DOM/Markdown 指标。
3. 执行 SSRF 拦截、PDF/403 保留旧结果、慢请求取消、停后端红点与离线粘贴降级、重启后端恢复绿点测试。
4. 对发现的缺陷修复并重跑关联单测与本链路，将全套证据保存到 `docs/test/evidence/M1/url-slice-early-check/`（含汇总 `summary.json`），并在进度记录中写明“URL 切片早期真实链路验证已完成（开发期检查点）”。

### 技术输入与交付

- **输入产物**：T-021 前端 URL 最小壳与 T-025 后端 API-2/health 均已通过各自任务级测试
- **历史关联**：无（首轮开发，无既有旧版本功能或历史返工任务）
- **输出产物**：`docs/test/evidence/M1/url-slice-early-check/`（截图、`summary.json`、请求摘要与复验记录）（计划路径以代码格式列出，待本任务执行时创建）
- **对接阶段**：开发期继续补齐 5C 剩余任务（`export_core` 起）→ 5C 整阶段验收 → 5D 剩余任务 → 5D 整阶段验收 → 正式步骤 6

### 验证与验收

> 实现前列计划，执行后补实际结果。验证按 [project-rules.md](../../../rules/project-rules.md) 与 [tech-arch.md](../../../tech/tech-arch.md) 的分层工具矩阵执行，必验项与阶段反馈按 `22-stage-gates.md` 验收分工区分。

| 验收内容与依据 | 必验或阶段反馈 | 前置条件与验证步骤 | 预期结果 | 工具或确认人 | 实际结果与判定 | 证据或补证动作 |
|---|---|---|---|---|---|---|
|真实后端 URL 抓取到前端去噪 Markdown 端到端打通且地址无污染|必验（L2 功能，开发期检查点）|在 `http://127.0.0.1:5180` 隔离 Chrome 输入本机测试文章 URL（开内网开关）与公开文章 URL 并触发解析，读取 Network 与右栏 Markdown|Network 请求真实发往 `/api/v1/fetch` 返回 200；右栏 Markdown 与左预览自动更新，正文完整无重复块，相对链接/图片解析为目标站绝对地址且不含 localhost；1～3 篇公开页核心段落人工核对结果如实记录|Agent（Chrome DevTools MCP 无痕隔离实测）| 已通过（L2 功能，开发期检查点）：真实 httpAdapter 经 5180 代理发往后端 18080 /api/v1/fetch（Network 证实非 Mock）。① 健康徽标 1ms（2s 内）变绿；内网默认关闭抓 127.0.0.1 测试站返回 403 SSRF_BLOCKED 且目标站 /posts/notes 命中增量 0；开启单次内网授权后抓取返回 200，完整 Markdown（CodeMirror EditorState 权威全文）786 字符，核心段落仅 1 次无重复、含文末唯一标记段落与 python 代码块，左栏预览侧栏广告已去除，./doc、/root-doc 与 /img/a.png 均解析为目标站绝对地址且零 localhost/5180 污染；右栏渲染预览 iframe sandbox='' 含表格/代码且无 script。② 3 个公开页低频单次真实抓取均 HTTP 200：Python docs 段落抽样命中 12/12、主区标题 14/14、代码抽样 6/6、非预期重复正文块 0；MDN for...of 修复去噪误删自锚点标题后核心小节标题完整恢复（15 个 Markdown 标题，未命中 4 个为底部规格/兼容链接区与反馈区块表头；未命中 2/12 抽样段落为 Baseline 横幅与页脚修改时间样板）、代码 20/20 块完整；HTTPBin /html 段落 1/1、标题 1/1。三公开页三档切换均纯本地重算（零新增 /fetch）且切回智能正文与原结果精确相等，对照详情与规则边界已如实记录于 summary.json 与 public-comparison-report.txt | [summary.json](../../../test/evidence/M1/url-slice-early-check/summary.json)、[public-comparison-report.txt](../../../test/evidence/M1/url-slice-early-check/public-comparison-report.txt)、[network-requests.json](../../../test/evidence/M1/url-slice-early-check/network-requests.json) |
|早期异常/安全/离线降级链路表现符合预期（内网拦截/PDF/403/取消/后端离线粘贴）|必验（L2 功能，开发期检查点）|依次执行内网默认拦截、PDF/403、慢响应取消、停后端与粘贴 HTML 转换再重启后端|内网默认拦截无目标 TCP 到达且保留上次结果；PDF/403 提示准确不清空结果；取消终止请求恢复输入；后端停时健康变红但粘贴 HTML 正常出 Markdown；重启后恢复绿点|Agent（Chrome + 后端测试站计数）| 已通过（L2 功能，开发期检查点）：6 类错误告警均经 UI 关闭旧提示后捕获本次新告警，requestId 非空且 6 个两两不同，完整 Markdown 与基线逐字相等（非空 >100 字符防虚空断言）：内网未授权 SSRF_BLOCKED 目标命中增量 0；PDF 502 NON_HTML_RESPONSE、上游 403 映射 502 UPSTREAM_HTTP_ERROR、重定向 link-local 与 file:// 均 403 REDIRECT_SSRF_BLOCKED（目标跳转入口命中 +1，内网跳转目标零到达），PDF/403/重定向目标路径命中均 +1 证明真实到达后端链路。GBK 自动识别无乱码带 NON_UTF8_CONVERTED；强制 utf-8 解 GBK 返回 422 ENCODING_DECODE_FAILED 并保留 GBK Markdown；手动 gbk 200 成功带 CHARSET_FORCED。慢请求在目标站已建立请求后按 Enter 与 form.requestSubmit() 均保持加载不误取消不重复提交（/slow 目标命中恒 1），点「取消抓取」6ms 恢复输入并触发 CDP loadingFailed canceled=true（net::ERR_ABORTED），等过 3.2s 迟到响应计时 Markdown 仍不变。停后端后 480ms 周期自动变红点并出精确 PRD 离线横幅，离线切图片本地下载被拒保持在线链接，离线粘贴 HTML 纯本地转换成功且 /api/v1/fetch 新增 0；重启后端后 160ms 恢复绿点与「后端已连接」并消除离线横幅 | [summary.json](../../../test/evidence/M1/url-slice-early-check/summary.json)、[cdp-run-output.json](../../../test/evidence/M1/url-slice-early-check/cdp-run-output.json)、[backend-runtime-session.txt](../../../test/evidence/M1/url-slice-early-check/backend-runtime-session.txt) |
|暴露问题完成回归且未将开发期验证冒充阶段验收|必验（L1 门控）|核对进度文件 5C/5D 行状态与归档证据目录|本任务执行期间及完成后 5C、5D 均保持 `进行中 + 未提交`（未提前标 `待验收` 或 `已完成`）；验证证据完整保存于 `docs/test/evidence/M1/url-slice-early-check/`|Agent（进度核对脚本）| 已通过（L1 门控）：T-026 实测共定位并修复 3 处真实前端缺陷——① UrlInputPanel 加载态 onFormSubmit 误调 onCancel()（违反契约「键盘 Enter 在加载态不重复触发提交或等效忽略」，已改为等效忽略并补加载态 Enter/表单 submit 不提交不取消单测）；② Step 5④b 高链接密度去噪误删链接占比 100% 的自锚点标题及其内部节点（如 MDN <h2><a class=heading-anchor> 整批被删，已跳过 p/h1-h6/[role=heading] 及其内部节点且不改动 0.6/200 冻结阈值，补单测验证自锚点标题保留且真实链接堆仍清除）；③ AlertStack 本地提示 title 与 message 同文案重复显示两行（已去重）。受影响全量回归通过：前端 Vitest 147/147，tsc/eslint/build 均 exit 0；后端 ruff/mypy strict/pytest -W error::DeprecationWarning 全 exit 0（113 passed）；pnpm audit 0 漏洞；官方 4 项只读校验全 exit 0。本任务执行期间及完成后 5C、5D 均保持 进行中 + 未提交，全部开发期验证证据已持久归档至 docs/test/evidence/M1/url-slice-early-check/，本检查点不代表 5C/5D 阶段验收通过 | [t026-fe-final-verification.json](../../../test/evidence/M1/url-slice-early-check/t026-fe-final-verification.json)、[t026-be-final-verification.json](../../../test/evidence/M1/url-slice-early-check/t026-be-final-verification.json)、[t026-pnpm-audit.txt](../../../test/evidence/M1/url-slice-early-check/t026-pnpm-audit.txt) |

- **验证步骤**：在对应包工作目录执行测试与静态检查，测试临时文件用受控临时目录并在结束后清理；浏览器验证使用独立隔离环境。
- **质量门控**：前后端既有单测与静态检查全绿；本任务全部真实链路断言通过，公开页对照结果如实记录。
- **验收标准**：
  - 首次真实 URL 端到端验证在大量非 URL 任务之前完成（大幅早于原计划的步骤 6），证据持久归档。
  - 所有暴露的阻断性问题已修复回归（或按门控上报用户），5C/5D 未提前提交整阶段验收。
- **基线证据**：无（非重构任务；前置需求与架构基线为已验收 PRD v0.7 与 `M1-3-r2` 技术架构 v1.1）
- **证据落点**：计划统一归档至工作区持久目录 `docs/test/evidence/M1/url-slice-early-check/`（位于工作区持久证据目录、未被 .gitignore 忽略；任务执行后回填实际报告、日志与证据链接，临时目录禁用规则遵循 Skill 长期证据归档约定）

### 待验证线索

- 2026-12-24 待验证线索：真实公开博客在纯 httpx 静态抓取下的正文完整性（是否存在强制 JS 壳或反爬 403 比例）；验证方式：本任务实测 1～3 个公开页并在 `summary.json` 记录真实状态码、警告命中与内容完整度，用于校准后续 5C/5D 剩余工作的去噪细节优先级。

### 风险与恢复

- **风险**：局部实现偏差导致与契约不一致。
- **兼容性**：无（首轮开发，严格遵循已冻结共享契约）。
- **回滚/恢复**：回退本任务新增文件或按本任务前快照恢复对应改动文件，保留验证证据。

<a id="t-033"></a>
## 受控临时资源存储 `TempStore`（12 字段记录、原子写入、TTL 与缓存复制复用）

任务 ID：T-033

### 目标与边界

#### 目标
提供安全、字段与生命周期完全符合契约的临时资源登记表与存储层（杜绝缓存跨批次 TTL 连带失效）。

#### 范围内
- `TempResourceRecord`（`dataclass`）**严格包含数据字典 12 字段**（Python `snake_case` 属性对应线上/字典 camelCase 语义）：`resource_id`（`uuid4().hex` 32 hex）→`resourceId`、`resource_set_id`（32 hex 分组）→`resourceSetId`（**记录属性不用 `setId` 命名**，但 `save_bytes` 函数关键字参数按 `tech-arch.md` 2.3 签名接受 `set_id`）、`abs_path`（`Path`）、`file_name`、`mime_type`、`byte_size`（实测非空 `>0` 且 `≤10MB`）、**`sha256`**（64 位小写 hex 必填）、**`origin_kind`**（`OriginKind` 严格 4 枚举：**`zip-entry` / `mhtml-part` / `downloaded-image` / `data-image`**）、**`source_url_hash`**（64 hex 或 `None`，只存哈希**不存 `source_url` 明文**防 query 泄漏）、`created_mono`（`time.monotonic()`）、`ttl_seconds`（默认 1800，范围 300–7200）与 **`state`**（`'active'`/`'deleting'`/`'deleted'`，属性名 `state` 不用 `status`）
- `save_bytes(data, *, file_name, mime_type, origin_kind, set_id=None, source_url=None) -> TempResourceRecord`：校验 `file_name` 为内部纯 ASCII 安全名（仅 `[A-Za-z0-9._-]`、不以 `.` 开头、长度 ≤100，拒绝 `/`/`\`/`..`/盘符），目标路径只能为 `root / setId目录 / fileName`（先 `.resolve()` 验证 `is_relative_to(root.resolve())`）；写 `<fileName>.part` 完成后 `os.replace` 原子改名并计算实测 `byte_size` 与 `sha256`，最后在 `asyncio.Lock` 内登记记录（写失败删 `.part` 无半截正式文件）
- `get_readable_record(resource_id)` 按契约 L436 顺序：`^[0-9a-f]{32}$` 正则（不符 `INVALID_RESOURCE_ID`）→ 查内存表且 `state=='active'`（不在或 `deleting` 抛 `RESOURCE_NOT_FOUND`）→ 单调 TTL 检查（`time.monotonic() - created_mono > ttl_seconds` 先标 `deleting` 后删文件抛 `RESOURCE_EXPIRED`）→ `Path.resolve().is_relative_to(root.resolve())`（不符抛 `RESOURCE_NOT_FOUND`）→ 磁盘文件真实存在且非目录（不符抛 `RESOURCE_NOT_FOUND`）
- 生命周期清理：`cleanup_expired()`（周期 60s）、`startup_sweep()`（启动时只清理 `root` 下匹配 `^[0-9a-f]{32}$` 的非本进程残留子目录与顶层 `.part` 文件，**绝不动用户其他命名目录**）、`delete_set(set_id)`（失败批次整组清理）、`close()`（取消后台任务并尽力清理本次进程创建的目录）；文件删除后从字典移除键（后续查询返回 404 `RESOURCE_NOT_FOUND`）
- 缓存索引与复制式复用（严格按契约 L425）：维护规范化 URL（scheme/host 小写、**保留 query**）的 `source_url_hash` 索引；`find_cached_image(canonical_url, allow_private) -> CachedImageHit | None`——命中未过期记录前先对本次 `canonical_url` 重查协议与 DNS/IP 策略（重查不通过**抛出对应 `DomainError`（`SSRF_BLOCKED`/`INVALID_URL`）**，不返回 None 绕过，由 service 直接记该项失败）；校验通过后返回可读源记录信息；提供 `copy_cached_record(hit, target_set_id, target_file_name) -> TempResourceRecord`（或明确由 service 读取源字节调 `save_bytes`）——**把已验证字节分块复制到当前新批次 `batchId` 目录、生成全新 `resourceId` 登记项、拥有独立 TTL，并在 service 返回中标记 `from_cache=True`（`fromCache`）**，确保旧批次到期清理不影响新批次引用

#### 范围外
- 绝不接受客户端传入路径作为读写目标，绝不把 `absPath` 暴露给 API 响应
- 不用 `time.time()` 墙钟判 TTL；不在记录中持久存 `sourceUrl` 明文或 `status` 字段名

#### 不变项（重构任务必填）
- 无（非重构任务）

### 技术方案

#### 影响位置
- **页面/组件/状态**：无
- **服务端路由/服务/API**：内部存储层供文件解析、图片下载与 API-5 调用
- **数据模型/迁移/存储**：受控临时目录 `<W2M_TEMP_DIR>/<32hex resourceSetId>/<fileName>` 与内存字典/缓存索引

#### 模块协作（新增模块或跨模块时按需填写）

被文件解析（`file_parse_api`）、图片服务（`image_service_api`）和 API-5（`app_assembly`）共用同一个应用级单例实例。

#### 实现说明

- `OriginKind` 用 `StrEnum`（或 `str, Enum`）限定 4 个值 `'zip-entry'`/`'mhtml-part'`/`'downloaded-image'`/`'data-image'`，文件解析图片内嵌落盘也按来源格式用 `zip-entry` 或 `mhtml-part`（`data:` 图片用 `data-image`、远程图片用 `downloaded-image`）。
- `state` 状态流转先标 `deleting` 移出可读（拒绝并发重读与重复删），磁盘清理完成后置 `deleted` 并从字典 pop。

#### 权威文档引用
- **API 契约**：[api-contract.md](../../../tech/api-contract.md) 数据字典 L608–619（`TempResourceRecord` 12 字段精确类型与枚举）、5.5 节 L425（缓存复制规则）与 5.6 节 L436（读取检查顺序）
- **技术架构**：[tech-arch.md](../../../tech/tech-arch.md) 2.3 节 `TempStore` 签名与 [ADR-002](../../../tech/arch/ADR-002-无持久化会话模型与受控临时资源生命周期.md)
- **环境事实**：[dev-info.md](../../../info/dev/dev-info.md) 第 1～5 节与第 7 节（精确版本、目录入口、命令、固定端口 5180/18080、环境变量键名）
- **项目规则**：[project-rules.md](../../../rules/project-rules.md) 第 1～4 节（北极星最高准则、术语、技术栈与转换正确性硬约束、安全与数据边界）

### 实施步骤

1. 实现 `OriginKind`、`TempResourceRecord` dataclass（12 字段全齐）与 `save_bytes`（安全名、`.part` 原子改名、实测 `sha256`/`byteSize`、哈希索引）。
2. 实现 `get_readable_record` 5 步检查与 `state` 状态机、`delete_set`/`cleanup_expired`/`startup_sweep`/`close`。
3. 实现 `find_cached_image`（当次策略重查失败抛错）与 `copy_cached_record`（或 service 读取重写封装，保证复制到新批次独立 TTL）。
4. 编写 Pytest 覆盖：dataclass 字段名集合与 12 字段清单核对、`sha256` 64 hex 与内容一致、`sourceUrl` 不明文留存（断言记录 `__dict__`/`slots` 值中无原始 query 字符串）、`.part` 原子性、路径逃逸拒绝、单调时钟快进 TTL 与墙钟回拨免疫、启动 sweep 不误删非 32hex 目录、**缓存复制后删除原批次旧记录，新批次 `resourceId` 依然可读且 TTL 独立计时**、缓存重查策略失败抛错。

### 技术输入与交付

- **输入产物**：T-023 常量/`DomainError` 与 `be_ssrf` 的 URL/IP 策略函数
- **历史关联**：无（首轮开发，无既有旧版本功能或历史返工任务）
- **输出产物**：`server/app/services/temp_store.py`、`server/tests/test_temp_store.py`（计划路径以代码格式列出，待本任务执行时创建）
- **对接阶段**：文件解析、图片服务与 API-5

### 验证与验收

> 实现前列计划，执行后补实际结果。验证按 [project-rules.md](../../../rules/project-rules.md) 与 [tech-arch.md](../../../tech/tech-arch.md) 的分层工具矩阵执行，必验项与阶段反馈按 `22-stage-gates.md` 验收分工区分。

| 验收内容与依据 | 必验或阶段反馈 | 前置条件与验证步骤 | 预期结果 | 工具或确认人 | 实际结果与判定 | 证据或补证动作 |
|---|---|---|---|---|---|---|
| 记录字段严格对应数据字典 12 项且无 `setId`/`status`/明文 `sourceUrl` 字段 | 必验（L1 技术） | 检查 `TempResourceRecord` 字段名映射集合及实例属性内容 | 12 个契约字段一一对应（含 `resourceSetId`/`sha256`/`sourceUrlHash`/`state`），`originKind` 只取 4 个合法值，`sourceUrlHash` 为 64 hex 摘要且实例中不保存含 query 的明文 URL | Agent（Pytest） | 已通过（实测）：TempResourceRecord 恰 12 个 dataclass 字段且 to_camel 集合与数据字典 12 项完全相等；origin_kind 为 4 值 OriginKind（zip-entry/mhtml-part/downloaded-image/data-image），sha256 为 64 位小写 hex 且与实测字节一致；记录 __dict__ 中无 source_url/sourceUrl/status/set_id 属性，带 query 测试 URL 的 query 原文在实例 repr 中零泄漏（sourceUrlHash 为 64 hex） | [t033-verification.json](../../../test/evidence/M1/M1-5D-r1/t033-verification.json)、[test_temp_store.py](../../../../server/tests/test_temp_store.py)（20/20 通过） |
| 原子 `.part`、单调固定 TTL 与路径边界/启动清理准确 | 必验（L1 技术） | 运行保存/异常模拟、路径攻击、monotonic 快进与 sweep 测试 | 正式文件完整无 `.part` 残留；非法文件名与非法 ID 全拒；快进 TTL 后报 `RESOURCE_EXPIRED` 并清理；sweep 只清 32 hex 目录不动其他目录 | Agent（Pytest） | 已通过（实测）：.part 写盘+fsync 后 os.replace 原子改名（模拟 os.replace 抛错后零 .part/半截文件残留）；13 组恶意文件名（..、反斜杠、盘符、UNC、超长、非 ASCII 等）全拒；5 步 get_readable_record 精确返回 INVALID_RESOURCE_ID(400)/RESOURCE_NOT_FOUND(404)/RESOURCE_EXPIRED(404)，越界路径不删且拒读；monotonic 快进超 TTL 返回 RESOURCE_EXPIRED 并删盘移除键、墙钟 time 大幅变化不影响 TTL；startup_sweep 只删 32hex 残留目录与 .part 不动 user-documents/_logs；close 取消后台任务并清理自有目录且幂等 | [t033-verification.json](../../../test/evidence/M1/M1-5D-r1/t033-verification.json)、[t033-pytest-all.log](../../../test/evidence/M1/M1-5D-r1/t033-pytest-all.log)（133 passed，0 弃用警告） |
| 缓存命中重查当次 SSRF 且复制到新批次后拥有独立 TTL（契约 L425） | 必验（L1 技术） | 先在 `allow_private=True` 建立内网 URL 缓存，再以 `False` 调 `find_cached_image`；在 `True` 下复制到新批次后删除原 `set_id` 并推进时间验证 TTL | 策略重查失败直接抛 `SSRF_BLOCKED`（不返回 None）；复制产生**新 `resourceId`** 且文件位于新批次目录、`from_cache` 标记源可用；删除原批次后新 `resourceId` 仍可读取，且新记录 `createdMono`/TTL 独立起算 | Agent（Pytest） | 已通过（实测）：内网 URL 缓存条目在 allow_private=False 下调用 find_cached_image 直接抛 SSRF_BLOCKED（不返回 None 绕过），非法 URL 抛 INVALID_URL，query 不同不命中；allow_private=True 命中后 copy_cached_record 复制到新批次目录并生成全新 resourceId（字节相同），createdMono 按复制时刻独立起算；删除原批次 delete_set 后新 resourceId 仍正常可读，原记录过期时新记录仍有效；ruff check . / mypy app / pytest -W error::DeprecationWarning 全 exit 0 | [t033-verification.json](../../../test/evidence/M1/M1-5D-r1/t033-verification.json)、[t033-ruff-all.log](../../../test/evidence/M1/M1-5D-r1/t033-ruff-all.log)、[t033-mypy-all.log](../../../test/evidence/M1/M1-5D-r1/t033-mypy-all.log) |

- **验证步骤**：在对应包工作目录执行测试与静态检查，测试临时文件用受控临时目录并在结束后清理；浏览器验证使用独立隔离环境。
- **质量门控**：在 `server/` 下 `ruff`、`mypy app`、`pytest -W error::DeprecationWarning` 全部 exit 0。
- **验收标准**：
  - `TempResourceRecord` 12 字段（`resourceSetId`/`sha256`/`sourceUrlHash`/`state`）与 4 个 `originKind` 枚举完全对齐数据字典。
  - 缓存复用按契约复制到新批次并生成独立 `resourceId`/TTL，重查策略失败直接报错，跨批次无连带过期。
- **基线证据**：无（非重构任务；前置需求与架构基线为已验收 PRD v0.7 与 `M1-3-r2` 技术架构 v1.1）
- **证据落点**：计划统一归档至工作区持久目录 `docs/test/evidence/M1/M1-5D-r1/`（位于工作区持久证据目录、未被 .gitignore 忽略；任务执行后回填实际报告、日志与证据链接，临时目录禁用规则遵循 Skill 长期证据归档约定）

### 待验证线索

- 2026-12-24 待验证线索：无额外未证实假设；实现阈值与行为以已验收 PRD、tech-arch 与 api-contract 数据字典为准。

### 风险与恢复

- **风险**：局部实现偏差导致与契约不一致。
- **兼容性**：无（首轮开发，严格遵循已冻结共享契约）。
- **回滚/恢复**：回退本任务新增文件或按本任务前快照恢复对应改动文件，保留验证证据。

<a id="t-034"></a>
## ZIP 安全与 MHTML 解析纯规则模块（`archive_rules` + `mhtml_parser`）

任务 ID：T-034

### 目标与边界

#### 目标
独立交付无 FastAPI/无临时目录编排副作用的 ZIP 与 MHTML 安全解析规则层，供文件解析服务调用。

#### 范围内
- `domain/archive_rules.py`：`inspect_zip_entry(info: ZipInfo) -> EntryDecision`——路径 `\`→`/` 规范化后拒绝 `..` 段、前导 `/`、盘符 `^[A-Za-z]:`、UNC `//`，符号链接检查 `stat.S_ISLNK(info.external_attr >> 16)`（均归 Zip Slip 类拒绝决策），加密 `info.flag_bits & 0x1` 归加密拒绝，目录条目识别；提供流式复制计数辅助（按 256KB 分块从 `zf.open` 读写字节流并累计真实字节，超 `max_bytes` 立即中止抛 `DomainError('ZIP_LIMIT_EXCEEDED', 400, ...)`，**绝不信任 `ZipInfo.file_size`**）；`select_main_html(candidates, zip_stem)`（忽略 `__MACOSX/`/`.DS_Store`，优先级① 包根目录 `.html`/`.htm` ② 文件名去扩展名等于 ZIP 主文件名 ③ 不在 `_files`/`*_files`/`files`/资源目录下且正文文本量大者，同优先级相对路径字典序最小，返回选定项、是否多候选与候选相对路径列表供 `ZIP_MAIN_HTML_FALLBACK` 警告）；`map_resource_disk_name(index, digest_hex, kind, ext)` 生成 `res-001-a1b2c3d4.png` 类纯 ASCII 安全名（`kind` 决定映射的 `originKind`）
- `domain/mhtml_parser.py`：`parse_mhtml_parts(raw: bytes) -> MhtmlParseResult`——标准库 `email.message_from_bytes(raw, policy=email.policy.default)`（非 MIME multipart 或解析失败抛 `MHTML_CORRUPT` 400）；显式栈/递归统计总部件 ≤5000、嵌套深度 ≤10（超限 `MHTML_CORRUPT`）；定位主 `text/html` 部件（优先非资源根正文或根 MIME `start` 参数匹配者，多 HTML 时优先 `Content-Location` 非图片/样式路径者；无则 `MHTML_NO_HTML` 400）；用 `part.get_payload(decode=True)` 正确处理 QP/base64；多别名索引键含原始 `Content-Location`（去空白与尖括号）、相对页面 `urljoin` 绝对化、URL decode 形式、`Content-ID`（去尖括号与 `cid:` 两种形式）；返回主 HTML 原始字节、页面基准候选 URL、内嵌非主 HTML 的 `image/*`/`text/css`/`font/*` 部件列表与未映射统计

#### 范围外
- 本模块不写临时目录、不删除文件、不 import FastAPI（由上层 service 负责落盘位置与失败整批清理）
- 不递归解压 ZIP 内嵌套 ZIP（防递归炸弹）

#### 不变项（重构任务必填）
- 无（非重构任务）

### 技术方案

#### 影响位置
- **页面/组件/状态**：无
- **服务端路由/服务/API**：内部纯规则模块
- **数据模型/迁移/存储**：纯内存解析结果 dataclass/TypedDict

#### 模块协作（新增模块或跨模块时按需填写）

供文件解析服务 T-035 编排调用。

#### 实现说明

- ZIP 流式写入目标临时文件由 service 打开目标文件流后传入本模块辅助函数（或本模块返回迭代块生成器）——保持本模块函数返回明确结果/字节计数，禁止把 ZIP 原始路径拼进任何输出文件路径。
- CRC 错误、`BadZipFile` 捕获后统一抛 `DomainError('ZIP_CORRUPT', 400, ...)`。

#### 权威文档引用
- **API 契约**：[api-contract.md](../../../tech/api-contract.md) 第 3 节 ZIP/MHTML 错误码、5.4 节主 HTML 定位与资源范围规则
- **技术架构**：[tech-arch.md](../../../tech/tech-arch.md) 2.3 节 `archive_rules`/`mhtml_parser` 公开签名表
- **环境事实**：[dev-info.md](../../../info/dev/dev-info.md) 第 1～5 节与第 7 节（精确版本、目录入口、命令、固定端口 5180/18080、环境变量键名）
- **项目规则**：[project-rules.md](../../../rules/project-rules.md) 第 1～4 节（北极星最高准则、术语、技术栈与转换正确性硬约束、安全与数据边界）

### 实施步骤

1. 实现 `archive_rules.py` 预检与流式计数辅助及主 HTML 排序函数。
2. 实现 `mhtml_parser.py` MIME 遍历限制、解码与多别名索引。
3. 编写纯函数 Pytest 单测（`io.BytesIO` 内存构造）：路径向量（`..`、反斜杠 `..\`、`C:`、UNC、`//`）、符号链接位、加密 flag、伪造 `file_size` 小但真实流超 50MB、条目 >2000、无 HTML ZIP、损坏 CRC；MHTML 嵌套 QP/base64、`cid:` 与 `Content-Location` 别名命中、部件 >5000/深度 >10、无 `text/html` 部件——全部断言正确 `code`/`http_status` 且 `mypy --strict` 通过。

### 技术输入与交付

- **输入产物**：T-023 常量/`DomainError`（可与 `temp_store` 串行衔接，但本任务不依赖其 IO）
- **历史关联**：无（首轮开发，无既有旧版本功能或历史返工任务）
- **输出产物**：`server/app/domain/archive_rules.py`、`server/app/domain/mhtml_parser.py`、`server/tests/test_archive_domain.py`（计划路径以代码格式列出，待本任务执行时创建）
- **对接阶段**：文件解析服务 T-035

### 验证与验收

> 实现前列计划，执行后补实际结果。验证按 [project-rules.md](../../../rules/project-rules.md) 与 [tech-arch.md](../../../tech/tech-arch.md) 的分层工具矩阵执行，必验项与阶段反馈按 `22-stage-gates.md` 验收分工区分。

| 验收内容与依据 | 必验或阶段反馈 | 前置条件与验证步骤 | 预期结果 | 工具或确认人 | 实际结果与判定 | 证据或补证动作 |
|---|---|---|---|---|---|---|
| Zip Slip/符号链接/加密/伪造大小炸弹全部按封闭错误码拒绝 | 必验（L1 技术） | 运行 `test_archive_domain.py` 全部恶意 ZIP 参数化用例 | `ZIP_SLIP_DETECTED`/`ZIP_ENCRYPTED`/`ZIP_LIMIT_EXCEEDED`/`ZIP_CORRUPT` 均 400 且 `code` 精确匹配场景；流式计数不信伪造 `file_size` | Agent（Pytest） | 已通过（实测）：参数化 Zip Slip 向量（../、反斜杠 ..\、前导 /、// UNC、反斜杠 UNC、盘符 C:、ADS 冒号）与 S_ISLNK 符号链接全部拒为 ZIP_SLIP_DETECTED(400)，flag_bits=0x1 加密拒为 ZIP_ENCRYPTED(400)；虚增 file_size=10^9 时按真实流字节判定不误杀 1KB，真实流超 max_bytes 与真实 52MB 解压流超 50MB 均抛 ZIP_LIMIT_EXCEEDED(400) 且超限块不写入目标流，条目 >2000 报 zipEntries 上限，STORED CRC 改字节抛 ZIP_CORRUPT(400)，无 HTML 抛 ZIP_NO_HTML(400)；模块纯函数无 FastAPI 依赖不写盘 | [t034-verification.json](../../../test/evidence/M1/M1-5D-r1/t034-verification.json)、[test_archive_domain.py](../../../../server/tests/test_archive_domain.py)（16/16 通过） |
| MHTML QP/base64 解码、别名索引与复杂度限额正确 | 必验（L1 技术） | 构造含嵌套 `multipart/related`、QP 软换行、`cid:`/`Content-Location` 与超限部件数的合成 MHTML 测试 | 正文与内嵌字节精确还原；原始/绝对化/URL 解码/cid 各别名均能命中同一资源；超 5000 部件或深度 >10 抛 `MHTML_CORRUPT`，缺 HTML 抛 `MHTML_NO_HTML` | Agent（Pytest） | 已通过（实测）：合成嵌套 multipart/related（QP 编码中文、base64 PNG/JPEG、CSS、font/woff2）正文汉字与图片字节精确还原；原始 Content-Location（含 %E4%B8%AD 编码）、URL 解码（中.png）、urljoin 绝对化、cid:img1 与裸 img1 别名均命中同一 MhtmlPart 字节；image/*、text/css、font/* 非主 HTML 被收录而子 HTML 不收录；baseUrl 取主部件 http(s) Content-Location；未命中 cid:missing-cid 与相对路径计数精确（2，不含 http 外链与 <a>）；非 multipart 抛 MHTML_CORRUPT(400)、无 HTML 抛 MHTML_NO_HTML(400)、5001 部件与 12 层嵌套抛 MHTML_CORRUPT(400)；ruff/mypy strict 全 exit 0 | [t034-verification.json](../../../test/evidence/M1/M1-5D-r1/t034-verification.json)、[t034-pytest-all.log](../../../test/evidence/M1/M1-5D-r1/t034-pytest-all.log)（149 passed，0 弃用警告） |

- **验证步骤**：在对应包工作目录执行测试与静态检查，测试临时文件用受控临时目录并在结束后清理；浏览器验证使用独立隔离环境。
- **质量门控**：在 `server/` 下 `ruff`、`mypy app`、`pytest tests/test_archive_domain.py -W error::DeprecationWarning` 全部 exit 0。
- **验收标准**：
  - `archive_rules` 与 `mhtml_parser` 纯规则独立可测，无副作用与 FastAPI 依赖。
  - 所有 ZIP/MHTML 安全边界与多别名索引测试通过。
- **基线证据**：无（非重构任务；前置需求与架构基线为已验收 PRD v0.7 与 `M1-3-r2` 技术架构 v1.1）
- **证据落点**：计划统一归档至工作区持久目录 `docs/test/evidence/M1/M1-5D-r1/`（位于工作区持久证据目录、未被 .gitignore 忽略；任务执行后回填实际报告、日志与证据链接，临时目录禁用规则遵循 Skill 长期证据归档约定）

### 待验证线索

- 2026-12-24 待验证线索：无额外未证实假设；实现阈值与行为以已验收 PRD、tech-arch 与 api-contract 数据字典为准。

### 风险与恢复

- **风险**：局部实现偏差导致与契约不一致。
- **兼容性**：无（首轮开发，严格遵循已冻结共享契约）。
- **回滚/恢复**：回退本任务新增文件或按本任务前快照恢复对应改动文件，保留验证证据。

<a id="t-035"></a>
## 文件解析服务 `file_parse_service` 与 API-3 `/files/parse`（含基准优先级与 >10MB 口径）

任务 ID：T-035

### 目标与边界

#### 目标
交付 API-3 完整后端文件解析能力，严格对齐 `api-contract.md` v1.2（含 5B 第 6 节澄清口径）。

#### 范围内
- 上传流式落临时文件 ≤20MB（边写边计真实字节超限立即删临时文件抛 `PAYLOAD_TOO_LARGE` 413，不信 `UploadFile.size` 自报）；0 字节抛 **`DomainError('INVALID_PARAMS', 400, '上传的文件为空（0 字节）', details={'reason': 'EMPTY_FILE'})`**（**http_status 显式 400**，`api/errors.py` 保证使用自带 `http_status` 不被 422 覆盖）；`forcedCharset` 不在允许枚举时返回 **422** `INVALID_PARAMS`
- 按 `filename` 小写扩展名分支（`.html/.htm`、`.mhtml/.mht`、`.zip`），其余抛 `UNSUPPORTED_FILE_TYPE` 415；交叉核验真实结构（`.pdf` 魔数 `%PDF-` 或扩展名 `.zip` 无法按 ZIP 打开抛对应错误；不做隐式跨格式猜测），调用 T-034 解析 ZIP（解压到本次 `resourceSetId` 隔离临时目录，流式计数 ≤50MB/≤2000 项，任一失败整批清理）或 MHTML 或 HTML
- `baseUrl` 提取**严格按格式区分优先级**（修正原顺序错误）：**`.html/.htm`** 按 **`<link rel='canonical' href>` → `<meta property='og:url' content>` → Chrome 注释 `<!-- saved from url=(n)URL -->`** 顺序取第一个合法无凭证 http(s) URL（契约 L292）；**`.zip`** 按 **`saved from url` 注释 → `canonical` → `og:url`** 顺序（契约 L294）；**`.mhtml`** 取主 HTML 部件绝对 http(s) `Content-Location`（或页面回退 URL）；找不到均为 **`''`**（绝不伪造 `w2m.local` 或 `127.0.0.1`）并在 `warnings` 附 `NO_BASE_URL`；`title` 取 `<title>` 文本或 `None`；`sourceType` 为 `'html'`/`'mhtml'`/`'zip'`（`.htm` 归 `'html'`）
- 包内资源提取登记：提取 `image/*`（ZIP 图片扩展名/`资源目录`）、`text/css`、`font/*` 文件；图片魔数非图片的伪图扩展文件跳过按图片登记并计警告；落盘文件名用 `map_resource_disk_name` 安全名经 `store.save_bytes` 保存（`originKind` 按来源用 `'zip-entry'`/`'mhtml-part'`）；**单内嵌资源字节 >10MB 时跳过登记进 `resources` 并计入警告（按 5B 冻结口径执行，绝不抛 500 中断整包解析）**
- `EmbeddedResource` 构建：`resourceId`（32 hex）、`kind`（`'image'`/`'stylesheet'`/`'font'`/`'other'`）、`refs`（含包内规范化相对路径、`./`/`../` 原始属性相对形式，扫描主 HTML 的 `src`/`data-src`/`href`/`poster`/`srcset` 候选值与原 `rawAttr` 命中串、URL decode 与 `\`→`/` 形式，至少 1 个非空）、`resolvedUrl`（用命中该资源的 HTML 原始属性值 `rawAttr` 相对合法 `baseUrl` 按 `urljoin` 解析出的在线 http(s) URL，多值取首个，无合法基准则为 `None`）、`previewUrl`（`/api/v1/resources/<resourceId>`）、`mimeType`（安全 MIME 或 `application/octet-stream`）与 `byteSize`
- `warnings` 严格使用契约 `WarningItem` 9 个合法 `code`：`NO_BASE_URL`、`ZIP_MAIN_HTML_FALLBACK`（`details.selected`/`details.candidates` 相对路径无绝对路径）、`LOCAL_RELATIVE_RESOURCE_UNMAPPED`（`details.count` 未映射图片数及超限跳过计数原因）、`MHTML_RESOURCE_UNMAPPED`（`details.count`）、以及编码类 `NON_UTF8_CONVERTED`/`CHARSET_FORCED`/`META_CHARSET_MISMATCH`
- 整批失败与取消清理：`try ... except BaseException: await store.delete_set(resource_set_id); raise`（覆盖普通异常与 `asyncio.CancelledError`，确保解析中途失败或被前端取消时不留孤儿临时文件/登记项）；`api/files.py` 声明 `file: UploadFile = File(...)` 与 `forced_charset: str | None = Form(default=None, alias='forcedCharset')`，`response_model=FileParseResponse`，薄层调 service

#### 范围外
- 不把 ZIP 内路径拼成磁盘路径、不在响应中返回 `absPath`
- 不把文件解析错误统一改成 500 或用全局 code→status 字典覆盖 400 `INVALID_PARAMS`

#### 不变项（重构任务必填）
- 无（非重构任务）

### 技术方案

#### 影响位置
- **页面/组件/状态**：无
- **服务端路由/服务/API**：`POST /api/v1/files/parse`（API-3，挂载 `/api/v1`）
- **数据模型/迁移/存储**：`TempStore` 中的包内临时资源（TTL 30 分钟，失败即清）

#### 模块协作（新增模块或跨模块时按需填写）

消费 `archive_domain`/`charset_sniff`/`temp_store`，返回 `FileParseResponse` 供前端 `refs` 匹配与预览/落盘映射。

#### 实现说明

- 确认 `api/errors.py` 的 `DomainError` handler 写为 `status_code=err.http_status`（若为 T-025 未覆盖分支在此核对测试 400 断言），并加一条 ASGI 集成测试专门验证 0 字节上传线上返回 HTTP 状态码就是 400（不是 422）且 `error.code='INVALID_PARAMS'`。
- `rawAttr → 资源包内路径` 匹配考虑主 HTML 在 ZIP 内的目录前缀（`posixpath` 规范化）与 `./`/`../` 相对关系，使 `refs` 和 `resolvedUrl` 都能准确关联页面原地址。

#### 权威文档引用
- **API 契约**：[api-contract.md](../../../tech/api-contract.md) 5.4 节（L292–324 优先级与空文件规则）及第 6 节 5B 细化口径、数据字典 `EmbeddedResource`
- **技术架构**：[tech-arch.md](../../../tech/tech-arch.md) 2.3 节 `file_parse_service` 签名与 10.1 节 P0-2 行
- **环境事实**：[dev-info.md](../../../info/dev/dev-info.md) 第 1～5 节与第 7 节（精确版本、目录入口、命令、固定端口 5180/18080、环境变量键名）
- **项目规则**：[project-rules.md](../../../rules/project-rules.md) 第 1～4 节（北极星最高准则、术语、技术栈与转换正确性硬约束、安全与数据边界）

### 实施步骤

1. 实现 `file_parse_service.py` 上传流式接收、格式分支、精确格式差异化 `baseUrl` 提取与 `EmbeddedResource`（含 >10MB 跳过登记逻辑）组装及 `try/except BaseException` 清理。
2. 实现 `api/files.py` multipart alias 并挂入 `router.py`（确认路由 `response_model_by_alias=True`）。
3. 编写 Pytest ASGI 测试覆盖 P0-1/P0-2 相关用例：UTF-8 `.html`、GBK `.htm`、QP+base64 MHTML（`refs`/`resolvedUrl`/`previewUrl` 齐全）、含 `index_files` 的 ZIP、优先级专项测试（同时含 canonical 与 `saved from url` 且值不同的 `.html` 验证取 **canonical**，同条件 `.zip` 验证取 **注释**）、恶意 ZIP（Zip Slip/链接/加密/超 50MB）失败目录零残留、含一个 12MB 图片加正常图片的 ZIP 验证 12MB 图跳过并警告且其余图正常返回不 500、`.pdf`（含改名 `.zip`）、0 字节（断言 HTTP **400** `INVALID_PARAMS` `details.reason='EMPTY_FILE'`）、非法 `forcedCharset`（422）与解析中途取消无残留。

### 技术输入与交付

- **输入产物**：T-034 解析规则、T-033 存储与 `be_fetch_api` 编码/异常处理
- **历史关联**：无（首轮开发，无既有旧版本功能或历史返工任务）
- **输出产物**：`server/app/services/file_parse_service.py`、`server/app/api/files.py`、`server/app/api/router.py`（追加 files）、`server/tests/test_files_api.py`（计划路径以代码格式列出，待本任务执行时创建）
- **对接阶段**：API-5 联读与步骤 6 文件导入整合

### 验证与验收

> 实现前列计划，执行后补实际结果。验证按 [project-rules.md](../../../rules/project-rules.md) 与 [tech-arch.md](../../../tech/tech-arch.md) 的分层工具矩阵执行，必验项与阶段反馈按 `22-stage-gates.md` 验收分工区分。

| 验收内容与依据 | 必验或阶段反馈 | 前置条件与验证步骤 | 预期结果 | 工具或确认人 | 实际结果与判定 | 证据或补证动作 |
|---|---|---|---|---|---|---|
| `.html` 与 `.zip` `baseUrl` 优先级严格按契约各自顺序且缺失为 `''` | 必验（L1 技术） | 构造同时含不同值 canonical、`og:url`、`saved from url` 的 `.html` 与 `.zip` 及全不含的文件上传测试 | `.html` 选中 `canonical`（无 canonical 时 `og:url`），`.zip` 选中注释 URL；全无时 `baseUrl=''` 且 `warnings` 含 `NO_BASE_URL`，无伪造 localhost 地址 | Agent（Pytest） | 已通过（实测）：.html 同时含不同值 canonical、og:url、saved from url 时选中 canonical，无 canonical 时选中 og:url；.zip 同条件选中 saved from url 注释；全不含时 baseUrl="" 且 warnings 含 NO_BASE_URL，不伪造 localhost/w2m.local；GBK .htm 解码 charset="gb18030" 且含 NON_UTF8_CONVERTED | [t035-verification.json](../../../test/evidence/M1/M1-5D-r1/t035-verification.json)、[test_files_api.py](../../../../server/tests/test_files_api.py) |
| 0 字节返回 HTTP 400 `INVALID_PARAMS` 而普通参数错误返回 422，且失败整批零残留 | 必验（L1 技术） | ASGI 请求 0 字节文件、非法 `forcedCharset`、重复多余字段、恶意 Zip Slip/超 50MB ZIP 并检查临时根目录 | 0 字节响应 HTTP 状态严格 **400**（`code='INVALID_PARAMS'`、`details.reason='EMPTY_FILE'`）；参数枚举错返回 **422** `INVALID_PARAMS`；恶意 ZIP 失败后临时根下本次目录与 `.part` 全部清空 | Agent（Pytest） | 已通过（实测）：ASGI 上传 0 字节 .html 与 .zip 均返回 HTTP 400（非 422）且 error.code=INVALID_PARAMS、message="上传的文件为空（0 字节）"、details.reason=EMPTY_FILE、byteSize=0、requestId 与响应头 X-Request-Id 一致；非法 forcedCharset、多余未知字段、重复 forcedCharset 均返回 422 INVALID_PARAMS（含 issues.path）；>20MB 流式上传返回 413 PAYLOAD_TOO_LARGE；.pdf 及 %PDF- 改名 .zip 返回 415；Zip Slip/符号链接/加密 flag/超 50MB 解压失败后临时根零文件零目录残留 | [t035-verification.json](../../../test/evidence/M1/M1-5D-r1/t035-verification.json)、[t035-pytest-all.log](../../../test/evidence/M1/M1-5D-r1/t035-pytest-all.log)（155 passed，0 弃用警告） |
| MHTML/ZIP 资源 `refs`/`resolvedUrl`/`previewUrl` 正确且单资源 >10MB 跳过不 500 | 必验（L1 技术） | 上传含 `_files` 图片的 ZIP、QP/base64 MHTML 与含 12MB 图片的 ZIP | `EmbeddedResource` 7 字段齐全且 `refs` 能匹配 HTML 原属性、`resolvedUrl` 按页面 `baseUrl` 解析、`previewUrl` 为 `/api/v1/resources/<32hex>`；12MB 图未登记但返回 200 含警告，其余图片正常可用；所有 `WarningItem.code` 属于契约 9 枚举 | Agent（Pytest） | 已通过（实测）：ZIP 中 _files 图片资源 EmbeddedResource 7 字段齐全（resourceId 32hex、kind、非空 refs 含原始属性值与包内路径、resolvedUrl 按 baseUrl+rawAttr 解析、previewUrl=/api/v1/resources/<id>、安全 mimeType、byteSize>=1），伪图 .png（内容为 HTML）跳过登记；MHTML 图片 refs 含 cid:logo1、resolvedUrl 还原、MHTML_RESOURCE_UNMAPPED count 精确；12MB 单图跳过登记不 500（200 且正常图保留，details.count=1、skippedOversizeCount=1、limitBytes=10485760、reason=SINGLE_RESOURCE_LIMIT_OR_UNMAPPED），所有 WarningItem.code 均在 9 枚举内；部分落盘后异常或任务取消均无 .part/孤儿登记残留；ruff/mypy strict/全后端 pytest 155/155 exit 0 | [t035-verification.json](../../../test/evidence/M1/M1-5D-r1/t035-verification.json)、[t035-ruff-all.log](../../../test/evidence/M1/M1-5D-r1/t035-ruff-all.log)、[t035-mypy-all.log](../../../test/evidence/M1/M1-5D-r1/t035-mypy-all.log) |

- **验证步骤**：在对应包工作目录执行测试与静态检查，测试临时文件用受控临时目录并在结束后清理；浏览器验证使用独立隔离环境。
- **质量门控**：在 `server/` 下 `ruff`、`mypy app`、`pytest -W error::DeprecationWarning` 全部 exit 0。
- **验收标准**：
  - `file_parse_service` 与 API-3 完整实现 `.html`/`MHTML`/`.zip` 解析及资源映射，优先级和空文件 400 状态码经线上 ASGI 断言通过。
  - >10MB 单资源按冻结口径跳过登记警告而不抛 500，任何失败或取消都整批清理无残留。
- **基线证据**：无（非重构任务；前置需求与架构基线为已验收 PRD v0.7 与 `M1-3-r2` 技术架构 v1.1）
- **证据落点**：计划统一归档至工作区持久目录 `docs/test/evidence/M1/M1-5D-r1/`（位于工作区持久证据目录、未被 .gitignore 忽略；任务执行后回填实际报告、日志与证据链接，临时目录禁用规则遵循 Skill 长期证据归档约定）

### 待验证线索

- 2026-12-24 待验证线索：无额外未证实假设；实现阈值与行为以已验收 PRD、tech-arch 与 api-contract 数据字典为准。

### 风险与恢复

- **风险**：局部实现偏差导致与契约不一致。
- **兼容性**：无（首轮开发，严格遵循已冻结共享契约）。
- **回滚/恢复**：回退本任务新增文件或按本任务前快照恢复对应改动文件，保留验证证据。

<a id="t-036"></a>
## 图片魔数与 SVG fail-closed 安全校验纯规则模块 `image_guard`

任务 ID：T-036

### 目标与边界

#### 目标
独立交付不依赖网络的图片内容真实性与 SVG 安全校验层，杜绝假图落盘和脚本/XXE 注入。

#### 范围内
- `detect_image_format(data: bytes) -> ImageFormat | None`：按字节签名识别 8 类格式返回 `{ ext, mime }`——JPEG `FF D8 FF`→`jpg`/`image/jpeg`；PNG `89 50 4E 47 0D 0A 1A 0A`→`png`；GIF `GIF87a`/`GIF89a`→`gif`；WebP 偏移 0 `RIFF` 且偏移 8 `WEBP`→`webp`；BMP `BM`→`bmp`；AVIF 偏移 4 `ftyp` 且 brand `avif`/`avis`→`avif`；ICO `00 00 01 00`→`ico`/`image/x-icon`；SVG 文本/XML 特征识别后单独走 SVG 流程
- `is_html_like(data: bytes) -> bool`：去前导 BOM 与空白后小写检查 `<!doctype html`、`<html`、`<head`、`<body` 等 HTML 特征（识别 HTTP 200 返回的 HTML 防盗链拦截页）
- `sanitize_svg_strict(data: bytes) -> bytes`——fail-closed：① 字节 >2MB 直接拒（抛 `SVG_UNSAFE`）；② 解码文本小写预检含 `<!doctype`、`<!entity`、`<script`、`javascript:`、`<foreignobject` 直接拒；③ 用 `defusedxml` 解析（实施时核实 0.7.1 公开函数签名，设置禁止 DTD/实体/外部引用参数，解析失败或实体异常一律拒 `SVG_UNSAFE`）；④ **不信任原树直接序列化**——新建白名单 XML 树，只复制允许的图形标签（如 `svg`/`g`/`path`/`rect`/`circle`/`ellipse`/`line`/`polyline`/`polygon`/`defs`/`linearGradient`/`radialGradient`/`stop`/`text`/`tspan`/`title`/`desc`）与白名单属性（宽高/viewBox/fill/stroke/几何属性/`transform` 等，**剔除一切 `on*` 事件、`style` 中 `url(`/`expression(`、外部 `href`/`xlink:href`（仅允许 `#` 内部锚点引用）与命名空间外脚本元素**）；⑤ 用 `xml.etree.ElementTree` 序列化已验证新树输出干净 SVG bytes

#### 范围外
- 不引入 Pillow 等重图像依赖，不做网络下载，不写磁盘文件（纯字节函数）
- 绝不保留未验证白名单外的标签/属性或原始 XML 直接 `tostring`

#### 不变项（重构任务必填）
- 无（非重构任务）

### 技术方案

#### 影响位置
- **页面/组件/状态**：无
- **服务端路由/服务/API**：内部纯规则供图片服务与文件内嵌资源校验复用
- **数据模型/迁移/存储**：纯内存字节处理

#### 模块协作（新增模块或跨模块时按需填写）

被 `image_service_api` 在远程/内嵌/本地三分支字节落盘前统一调用。

#### 实现说明

- `defusedxml.ElementTree.fromstring` 的可用关键字参数以安装包 `inspect.signature` 实测为准（不同版本 `forbid_dtd` 支持位置不同），写成测试验证的封装而非盲猜参数。
- 预检小写匹配放在去实体解析前做双保险，解析阶段彻底禁 DTD/实体防 XXE 读文件。

#### 权威文档引用
- **API 契约**：[api-contract.md](../../../tech/api-contract.md) 第 3 节 `SVG_UNSAFE`/`NON_IMAGE_CONTENT` 与第 4 节图片魔数映射表
- **技术架构**：[tech-arch.md](../../../tech/tech-arch.md) 2.3 节 `image_guard` 签名与 10.2 节 NFR 图片落盘安全
- **环境事实**：[dev-info.md](../../../info/dev/dev-info.md) 第 1～5 节与第 7 节（精确版本、目录入口、命令、固定端口 5180/18080、环境变量键名）
- **项目规则**：[project-rules.md](../../../rules/project-rules.md) 第 1～4 节（北极星最高准则、术语、技术栈与转换正确性硬约束、安全与数据边界）

### 实施步骤

1. 实现 `detect_image_format` 与 `is_html_like`。
2. 实现 `sanitize_svg_strict` 预检、`defusedxml` 安全解析与白名单新树重序列化。
3. 编写 Pytest 纯单测：8 类最小合法魔数字节（含 `wx_fmt` 无扩展名内容）识别正确扩展与 MIME、HTML 带/不带 BOM 伪装图识别、截断伪魔数；安全 SVG 清洗后无危险属性；6+ 恶意 SVG（含 script/onload/javascript:/foreignObject/DOCTYPE/ENTITY `file:///C:/Windows/win.ini` XXE/外部 href/`style url(`）全部拒绝或不含外部实体内容（断言不含 win.ini 内容、零网络/文件读取）。

### 技术输入与交付

- **输入产物**：T-023 `DomainError`/常量与 `defusedxml==0.7.1`
- **历史关联**：无（首轮开发，无既有旧版本功能或历史返工任务）
- **输出产物**：`server/app/domain/image_guard.py`、`server/tests/test_image_guard.py`（计划路径以代码格式列出，待本任务执行时创建）
- **对接阶段**：图片批量下载服务 T-037

### 验证与验收

> 实现前列计划，执行后补实际结果。验证按 [project-rules.md](../../../rules/project-rules.md) 与 [tech-arch.md](../../../tech/tech-arch.md) 的分层工具矩阵执行，必验项与阶段反馈按 `22-stage-gates.md` 验收分工区分。

| 验收内容与依据 | 必验或阶段反馈 | 前置条件与验证步骤 | 预期结果 | 工具或确认人 | 实际结果与判定 | 证据或补证动作 |
|---|---|---|---|---|---|---|
| 8 类魔数识别与 HTML/伪图拒绝精确（不信 Content-Type/URL 后缀） | 必验（L1 技术） | 参数化测试 8 类魔数样本、HTML 假图、随机二进制与截断头 | JPEG/PNG 等 `ext` 与 `mime` 全部匹配第 4 节表；HTML 头 `is_html_like` 为 true 且非真实位图格式 | Agent（Pytest） | 已通过（实测）：参数化 JPEG/PNG/GIF87a/GIF89a/WebP（RIFF+WEBP 双偏移）/BMP/AVIF（主 brand avif 与兼容 brand）/ICO 与 SVG 8 类样本 ext 与 mime 全部匹配契约第 4 节 IMAGE_FORMAT_MIME_MAP；带 BOM/空白/UTF-16 NUL 间隔的 HTML 假图 is_html_like 均为 true 且不判为位图或 SVG，截断与随机二进制 detect_image_format 返回 None；纯字节函数不依赖网络/磁盘/Pillow | [t036-verification.json](../../../test/evidence/M1/M1-5D-r1/t036-verification.json)、[test_image_guard.py](../../../../server/tests/test_image_guard.py)（23/23 通过） |
| SVG fail-closed 拒绝 XXE/脚本/外链且不泄漏本地文件内容 | 必验（L1 技术） | 运行全部恶意 SVG 参数化测试并检查拒绝码与输出字节 | 恶意 SVG 统一抛 `SVG_UNSAFE` 不返回脏字节；安全 SVG 输出经重序列化后无 `on*`/`script`/`javascript:`/外部 `href`；XXE payload 不含 `win.ini` 文本 | Agent（Pytest） | 已通过（实测）：11 组恶意 SVG（<script>、onload、javascript: 明文与数字实体混淆 &#x6a;avascript:、foreignObject、DOCTYPE+ENTITY SYSTEM file:///win.ini XXE、外部 fill url()、style url()、xhtml 命名空间 script、animate href）及 >2MB/畸形/非 svg 根全部抛 SVG_UNSAFE（错误体不含 win.ini/实体展开内容）；安全含渐变/变换 SVG 经白名单新树重序列化后输出干净 <svg>（无注释、无原声明、无 ns0 前缀、无 on*/script/外部 href）；内嵌文件解析亦已接入 image_guard，安全 SVG 以 image/svg+xml 登记且恶意 SVG 跳过（文件解析测试 7/7）；ruff/mypy strict/全后端 pytest 179/179 exit 0 | [t036-verification.json](../../../test/evidence/M1/M1-5D-r1/t036-verification.json)、[t036-pytest-all.log](../../../test/evidence/M1/M1-5D-r1/t036-pytest-all.log)（179 passed，0 弃用警告） |

- **验证步骤**：在对应包工作目录执行测试与静态检查，测试临时文件用受控临时目录并在结束后清理；浏览器验证使用独立隔离环境。
- **质量门控**：在 `server/` 下 `ruff`、`mypy app`、`pytest tests/test_image_guard.py -W error::DeprecationWarning` 全部 exit 0。
- **验收标准**：
  - `image_guard` 为纯规则模块，魔数与 SVG 安全测试全部通过。
  - SVG 采用白名单新树重序列化而非直接输出解析树，XXE 与外链向量全被拒。
- **基线证据**：无（非重构任务；前置需求与架构基线为已验收 PRD v0.7 与 `M1-3-r2` 技术架构 v1.1）
- **证据落点**：计划统一归档至工作区持久目录 `docs/test/evidence/M1/M1-5D-r1/`（位于工作区持久证据目录、未被 .gitignore 忽略；任务执行后回填实际报告、日志与证据链接，临时目录禁用规则遵循 Skill 长期证据归档约定）

### 待验证线索

- 2026-12-24 待验证线索：无额外未证实假设；实现阈值与行为以已验收 PRD、tech-arch 与 api-contract 数据字典为准。

### 风险与恢复

- **风险**：局部实现偏差导致与契约不一致。
- **兼容性**：无（首轮开发，严格遵循已冻结共享契约）。
- **回滚/恢复**：回退本任务新增文件或按本任务前快照恢复对应改动文件，保留验证证据。

<a id="t-037"></a>
## 图片批量下载服务 `image_service` 与 API-4 `/images/download`（顺序对齐与全字段）

任务 ID：T-037

### 目标与边界

#### 目标
交付安全、保序、字段完全对齐契约的图片批量处理接口，杜绝图片张冠李戴和跨批次缓存失效。

#### 范围内
- 整体参数校验（非法整批抛 4xx 不执行）：`items` 空抛 `BATCH_EMPTY`（400）、`len(items) > 200` 抛 `BATCH_ITEMS_EXCEEDED`（400）；`clientKey` 重复或超长、缺必填子字段等结构错由 DTO/校验抛 **422** `INVALID_PARAMS`（DTO 约束 `dataUri` ≤14,000,000 字符）
- 三分支获取原始字节：① `url`：先调 `store.find_cached_image`（内部已重查当次 `allowPrivate` 策略，抛出的 `SSRF_BLOCKED`/`INVALID_URL` 直接记该项 `failed`），命中缓存时**读取源字节并调 `store.save_bytes` 写入当前新 `batchId` 目录生成新 `resourceId`（独立 TTL），标记 `from_cache=True`** 不访问外网；未命中走 `safe_get_stream`（桌面 UA、首次不带 Referer，HTTP 403 且 `baseUrl` 为合法 http(s) 时用 `Referer: baseUrl` 重试一次共享 15s 预算，每跳 SSRF）；② `data`：严格校验 `data:image/...;base64,` 前缀与 `b64decode(validate=True)`，解码字节走同一魔数/SVG 校验与落盘，失败记 `INVALID_DATA_URI` 或对应格式错，**零外网**；③ `resource`：用 `store.get_readable_record(sourceResourceId)` 读字节（捕获不存在/过期错误原码转单项 `failed`）走同一校验落盘，**零外网**（`url` 字段若误传非空也忽略绝不请求）
- 统一格式与落盘：先 `is_html_like` 或非魔数识别——HTML/假图判 `NON_IMAGE_CONTENT`，非白名单位图判 `UNSUPPORTED_IMAGE_FORMAT`；SVG 调 `sanitize_svg_strict`（失败 `SVG_UNSAFE` 不落盘）；落盘扩展名**只由魔数识别决定**（如 `wx_fmt` 无后缀落 `.jpg`），文件名 `img-<三位序号>-<sha256前8位>.<ext>`（纯 ASCII 无目录），交 `store.save_bytes` 原子写入（`originKind` 远程为 `'downloaded-image'`、`data:` 为 `'data-image'`）
- 并发、限额与取消：单批 `asyncio.Semaphore(image_concurrency)`（默认 5，上限 ≤6）叠加 `pinned_http` 全局信号量 20；单张流式 ≤10MB（捕获 `pinned_http` 的 `PAYLOAD_TOO_LARGE` **翻译为单项 `IMAGE_TOO_LARGE`** 并删残片）；本批累计落盘字节 ≤100MB（共享计数锁，超额未开始项记 `BATCH_BYTES_LIMIT_REACHED`）与批次墙钟 **120s** deadline（记 `BATCH_DEADLINE_EXCEEDED`），两者均计入 `summary.skipped`（属于 `failed` 子集）；捕获 `asyncio.CancelledError` 先取消未完成任务并清理临时 `.part` 再原样 `raise`（不吞取消）
- **输出保序与完整 11 字段（关键硬约束）**：每个并发任务把结果放入以**请求索引 `index`** 为键的预分配结果槽位（`results[idx] = itemResult`），全部结束后按索引顺序展开——严格保证**响应 `items` 顺序与请求 `items` 顺序一一对应且 `items[i].clientKey == 请求.items[i].clientKey`**；每个 `ImageItemResult` 严格 11 键：`clientKey`（原样回传）、`status`（`'ready'`/`'failed'`）、`fileName`、`relativePath`（`images/<fileName>`）、`mimeType`、`ext`、`byteSize`（`ready` ≥1、`failed` 为 `0`）、`resourceId`、`previewUrl`（ready 时 `/api/v1/resources/<id>`，`failed` 全为 `null`）、**`fromCache`（必填 bool，缓存复制命中为 `True` 否则 `False`）**、`error`（`ready` 为 `None`，`failed` 为 `{'code','message','details'}` 且 `code` 在契约允许码内）；`ImageBatchResponse` 严格 3 键 `batchId`（本次新批次 32 hex）、`items`、`summary`（恒等式 `summary.total == len(items)` 且 `summary.ready + summary.failed == summary.total`）
- `api/deps.py` 定义 `get_temp_store`（从 `request.app.state.temp_store` 取**应用级共享单例**，缺失时懒初始化挂载到 `app.state`，测试用 `app.dependency_overrides` 注入 `tmp_path` 实例），`api/images.py` 薄路由挂入 `router.py`

#### 范围外
- 图片单项失败绝不作为整批 4xx/5xx（只有整体参数非法才是非 200）
- 绝不直接返回未按请求顺序重排的并发完成队列结果

#### 不变项（重构任务必填）
- 无（非重构任务）

### 技术方案

#### 影响位置
- **页面/组件/状态**：无
- **服务端路由/服务/API**：`POST /api/v1/images/download`（API-4，11 字段 `ImageItemResult` 与 `batchId`）
- **数据模型/迁移/存储**：`TempStore` 中的图片批次目录文件与缓存索引

#### 模块协作（新增模块或跨模块时按需填写）

复用 `image_guard`、`pinned_http.safe_get_stream` 与 `temp_store` 的复制缓存接口，供前端 controller 10 项子批调度。

#### 实现说明

- 写专用并发乱序压力测试：让第 1 个请求 URL 响应故意延迟 500ms、第 2 个 10ms、第 3 个 50ms 且内容颜色/字节不同，断言返回 `items` 顺序与 `clientKey` 仍严格与请求位置一致且各对应自己的字节文件名。
- 图片单项 `error.code` 只用契约整体适用码与 7 个补充单项码（禁止出现 `PAYLOAD_TOO_LARGE` 作为单项码）。

#### 权威文档引用
- **API 契约**：[api-contract.md](../../../tech/api-contract.md) 5.5 节（L333–427 全部字段/顺序/缓存/错误规则）与第 3 节单项错误码表
- **技术架构**：[tech-arch.md](../../../tech/tech-arch.md) 2.3 节 `image_service` 契约与 10.1 节 P0-9 承接
- **环境事实**：[dev-info.md](../../../info/dev/dev-info.md) 第 1～5 节与第 7 节（精确版本、目录入口、命令、固定端口 5180/18080、环境变量键名）
- **项目规则**：[project-rules.md](../../../rules/project-rules.md) 第 1～4 节（北极星最高准则、术语、技术栈与转换正确性硬约束、安全与数据边界）

### 实施步骤

1. 实现 `api/deps.py` `get_temp_store` 单例与 `image_service.py` 整体校验/三分支获取（含缓存复制 `from_cache=True`）与统一魔数/落盘封装。
2. 实现并发槽位保序收集、信号量/累计 100MB/deadline 120s/取消清理与 11 字段结果组装（显式 `ImageItemResult` DTO 构造编译期/校验期防漏字段）。
3. 实现 `api/images.py` 挂路由并写 Pytest ASGI 测试：无后缀 `wx_fmt` JPEG 落 `.jpg` 且 `relativePath` 为 `images/img-...jpg`、防盗链两次 403/403→200 计数与总预算、HTML 假图不落盘 `NON_IMAGE_CONTENT`、内网默认拒（`SSRF_BLOCKED` 单项 200 非整批 403）/开内网放行/链路本地恒拒、`data` 与 `resource` 断外网零请求落盘、`0`/`201` 项整批 400 与重复 `clientKey` 422、3/10 失败混合与全内网拒仍 HTTP 200 且 `summary.total==ready+failed`、`batchId`/`relativePath`/`fromCache` 字段存在、**并发乱序保序与 `clientKey` 双保险测试**、缓存命中后删除原批次仍可 API-5 读新 `resourceId`、取消后无 `.part` 残留。

### 技术输入与交付

- **输入产物**：T-036、T-033 与 `be_ssrf` `safe_get_stream` 全部就绪
- **历史关联**：无（首轮开发，无既有旧版本功能或历史返工任务）
- **输出产物**：`server/app/services/image_service.py`、`server/app/api/images.py`、`server/app/api/deps.py`、`server/app/api/router.py`（追加 images）、`server/tests/test_images_api.py`（计划路径以代码格式列出，待本任务执行时创建）
- **对接阶段**：步骤 6 图片与导出整合（T-042）

### 验证与验收

> 实现前列计划，执行后补实际结果。验证按 [project-rules.md](../../../rules/project-rules.md) 与 [tech-arch.md](../../../tech/tech-arch.md) 的分层工具矩阵执行，必验项与阶段反馈按 `22-stage-gates.md` 验收分工区分。

| 验收内容与依据 | 必验或阶段反馈 | 前置条件与验证步骤 | 预期结果 | 工具或确认人 | 实际结果与判定 | 证据或补证动作 |
|---|---|---|---|---|---|---|
| 并发返回严格按请求顺序且 `clientKey` 一一对应（防张冠李戴） | 必验（L1 技术） | 构造 20 个不同延迟（随机/倒序延迟）与不同内容的图片请求并发执行 API-4 | 返回 `items.length == 请求长度`，每个 `items[i].clientKey === 请求.items[i].clientKey`，且每个 `ready` 项落盘字节就是该请求 URL 对应的图片字节（逐一用 API-5 拉取比对）；`batchId` 为 32 hex 新 ID | Agent（Pytest） | 已通过（实测）：20 个乱序延迟（10～450ms 不等）不同字节内容的图片并发请求 API-4，返回长度=20 且每个 items[i].clientKey === 请求 items[i].clientKey，逐一读取对应 resourceId 落盘字节均含该索引独立标记（IMAGE-NNN-），无一张冠李戴；batchId 为全新 32hex（并发槽位 results[idx] 收集+双保险 clientKey 校验） | [t037-verification.json](../../../test/evidence/M1/M1-5D-r1/t037-verification.json)、[test_images_api.py](../../../../server/tests/test_images_api.py) |
| `ImageItemResult` 11 字段与 `ImageBatchResponse` 3 字段完全符合契约（含 `relativePath`/`fromCache`） | 必验（L1 技术） | 解析 200 响应 JSON 断言每键存在性与可空性规则 | `ImageItemResult` 恰 11 键（`relativePath` 而非 `localPath`）、`ImageBatchResponse` 恰 `batchId`/`items`/`summary`；`ready` 时 `byteSize`≥1 且 `error=null`，`failed` 时路径相关字段全 null、`byteSize=0` 且 `error.code` 合法；`summary` 恒等式成立 | Agent（Pytest） | 已通过（实测）：ImageBatchResponse 恰 batchId/items/summary 3 键，ImageItemResult 恰 11 键（relativePath 非 localPath、fromCache 为 bool）；ready 时 6 字段非空、byteSize≥1、error=null、relativePath=images/<fileName>，failed 时 6 字段全 null、byteSize=0、error 为 code/message/details 三键且 code 在封闭单项码集合内（绝不出现 PAYLOAD_TOO_LARGE）；10 项内 3/4 失败混合与全内网拒绝均 HTTP 200 且 summary.total==ready+failed、skipped≤failed | [t037-verification.json](../../../test/evidence/M1/M1-5D-r1/t037-verification.json)、[t037-pytest-all.log](../../../test/evidence/M1/M1-5D-r1/t037-pytest-all.log)（188 passed，0 弃用警告） |
| SSRF 单次授权、防盗链重试、内嵌零外网、假图拒绝与限额取消全通过 | 必验（L1 技术） | 运行内网开关 true/false、链路本地、`file:`、防盗链 403 重试、`data`/`resource` 零外网、假图、201/0 项、超 10MB/累计/deadline 与取消测试 | 安全拦截零 TCP 到达；防盗链重试恰 1 次共享 15s；内嵌/本地资源外网请求数 0；假图 `NON_IMAGE_CONTENT` 不写假文件；超限额对应 `IMAGE_TOO_LARGE`/`BATCH_BYTES_LIMIT_REACHED`/`BATCH_DEADLINE_EXCEEDED` 且计入 `skipped`；取消无 `.part` 残留 | Agent（Pytest） | 已通过（实测）：内网默认 allowPrivate=False 全拒且目标服务器零 TCP 到达、allowPrivate=True 放行回环、链路本地 169.254 恒拒、重定向内网归 SSRF_BLOCKED(redirected=true)；防盗链首次无 Referer 403 后恰 1 次带 baseUrl Referer 重试（403/403 共 2 次请求，baseUrl 空不重试）；data 与 resource 分支即便误传 url 也零外网请求；HTML/JSON 假图判 NON_IMAGE_CONTENT 不落盘；items 0 项 400 BATCH_EMPTY、201 项 400 BATCH_ITEMS_EXCEEDED、重复/超长 clientKey 422；单张 >10MB 转 IMAGE_TOO_LARGE 且零残片，累计超上限记 BATCH_BYTES_LIMIT_REACHED、超批次预算记 BATCH_DEADLINE_EXCEEDED 均计入 skipped；任务取消抛 CancelledError 且零 .part 残留；wx_fmt 无后缀 JPEG 魔数落 .jpg；ruff/mypy/全后端 pytest 188/188 exit 0 | [t037-verification.json](../../../test/evidence/M1/M1-5D-r1/t037-verification.json)、[t037-ruff-all.log](../../../test/evidence/M1/M1-5D-r1/t037-ruff-all.log)、[t037-mypy-all.log](../../../test/evidence/M1/M1-5D-r1/t037-mypy-all.log) |
| 缓存命中复制到新批次拥有独立 TTL 且 `fromCache=true`（契约 L425） | 必验（L1 技术） | 先下载同一 URL 成功，再第二次请求命中缓存；删除第一批目录/推进 TTL 后通过新 `resourceId` 拉字节 | 第二次响应 `fromCache=true` 且返回**新的** `resourceId` 位于新 `batchId` 目录（未发外网请求）；删除旧批次资源后新 `resourceId` 依然返回完整正确字节 | Agent（Pytest） | 已通过（实测）：同一 URL 首次下载 fromCache=false（外网请求 1 次），第二次请求 fromCache=true 且返回新 batchId 与新 resourceId（磁盘位于新 batchId 目录，外网请求数未增加）；调用 delete_set 删除第一批目录后原 resourceId 报 RESOURCE_NOT_FOUND，新 resourceId 仍读取完整正确字节（独立 TTL 起算）；缓存内网 URL 在当次 allowPrivate=False 下仍返回 HTTP 200 单项 SSRF_BLOCKED 且零新增 TCP 连接 | [t037-verification.json](../../../test/evidence/M1/M1-5D-r1/t037-verification.json)、[t037-pytest.log](../../../test/evidence/M1/M1-5D-r1/t037-pytest.log) |

- **验证步骤**：在对应包工作目录执行测试与静态检查，测试临时文件用受控临时目录并在结束后清理；浏览器验证使用独立隔离环境。
- **质量门控**：在 `server/` 下 `ruff`、`mypy app`、`pytest -W error::DeprecationWarning` 全部 exit 0。
- **验收标准**：
  - API-4 并发输出严格按请求顺序排列且 `clientKey` 双保险，11 字段与 `batchId`/`summary` 100% 符合数据字典。
  - 缓存命中复制到新批次独立 TTL 并返回 `fromCache=true`；三分支安全与限额/取消全部验证通过。
- **基线证据**：无（非重构任务；前置需求与架构基线为已验收 PRD v0.7 与 `M1-3-r2` 技术架构 v1.1）
- **证据落点**：计划统一归档至工作区持久目录 `docs/test/evidence/M1/M1-5D-r1/`（位于工作区持久证据目录、未被 .gitignore 忽略；任务执行后回填实际报告、日志与证据链接，临时目录禁用规则遵循 Skill 长期证据归档约定）

### 待验证线索

- 2026-12-24 待验证线索：无额外未证实假设；实现阈值与行为以已验收 PRD、tech-arch 与 api-contract 数据字典为准。

### 风险与恢复

- **风险**：局部实现偏差导致与契约不一致。
- **兼容性**：无（首轮开发，严格遵循已冻结共享契约）。
- **回滚/恢复**：回退本任务新增文件或按本任务前快照恢复对应改动文件，保留验证证据。

<a id="t-038"></a>
## API-5、安全/限体中间件、缓存策略、CORS、SPA 托管与 `main.py` 生命周期总装

任务 ID：T-038

### 目标与边界

#### 目标
完成 FastAPI 应用完整契约装配，使全部安全响应头、静态缓存、请求上限和生命周期行为 100% 符合契约 2.5/5.6 节。

#### 范围内
- `api/health.py`（已在 URL 阶段建立）复核返回精确 `{status:'ok', version: <与 pyproject.toml version 一致>, apiVersion:'v1'}` 与 `Cache-Control: no-store`
- `api/resources.py`：`GET /api/v1/resources/{resourceId}`（API-5）——按契约 L436 5 步调用 `store.get_readable_record`；流式返回文件字节，安全 MIME 白名单**严格按契约 L101**：安全位图（`image/png`/`image/jpeg`/`image/gif`/`image/webp`/`image/avif`/`image/bmp`/`image/x-icon`）、经重序列化的安全 `image/svg+xml`、`text/css` 与字体 `font/woff2`/`font/woff`/`font/ttf` 允许，HTML/JS/XML/未过校验 SVG 等一律返回 **`application/octet-stream`**（配 `nosniff`）；响应头含 `Content-Type`、`Content-Length`（真实字节数）、`Cache-Control: no-store`、`Content-Disposition: inline; filename='<仅 [A-Za-z0-9._-] 且不以点开头的文件名>'`；不支持 `If-None-Match`（返回实读字节不发 304，防存活终检被缓存欺骗）；读取期客户端断开关闭文件句柄
- **JSON 请求体 ≤25MB 硬上限中间件**：对请求检查 `Content-Length` 预检与无长度时流式读取计数（注意 Starlette 接收 body 方式：用中间件包装 `receive` 累计 `body` 字节超 **25MB（25*1024*1024）** 立即返回 **413 `PAYLOAD_TOO_LARGE`** JSON 错误体而不进入路由解析），multipart 仍由 service 流式 ≤20MB 控制（25MB 整体 JSON 限制主要防超大 JSON 内存驻留）
- **安全响应头与缓存策略（契约 L99–103 全覆盖）**：① 全部响应设置 `X-Content-Type-Options: nosniff` 和 **`Referrer-Policy: no-referrer`** 及 `X-Request-Id`；② 主文档/静态页（非 `/api` HTML 响应）加 **`X-Frame-Options: SAMEORIGIN`**；③ 所有 `/api/v1/*` JSON 接口加 **`Cache-Control: no-store`**；④ `SpaStaticFiles` 对带内容哈希的 `/assets/*` 响应加 **`Cache-Control: public, max-age=31536000, immutable`**，对 `index.html`（含 SPA 回退）加 **`Cache-Control: no-cache`**；⑤ **不设 restrictive `img-src` HTTP CSP 头**（防 iframe `srcdoc` 继承误拦在线图，契约 L103 明确取舍）
- CORS 与路由：`CORSMiddleware` 精确 `allow_origins=['http://127.0.0.1:5180']`、`allow_credentials=False`、`allow_methods=['GET','POST','OPTIONS']`、`allow_headers=['Content-Type','X-Request-Id']`（禁 `*`；按 5B 第 6 节约定可非破坏性设置 `expose_headers=['X-Request-Id']` 并在契约同步文字说明）；`api/router.py` 聚合全部 5 接口于 `/api/v1`，`include_router` 注册在 `app.mount('/', SpaStaticFiles)` **之前**；`SpaStaticFiles` 判断前把 `\` 替换为 `/`，`/api` 及 `/api/...` 未匹配（含反斜杠变体）一律返回 JSON `404 NOT_FOUND` 不回退 HTML；非 `/api` 回退 `index.html`；`web/dist` 未构建时非 `/api` 返回 JSON 构建提示（不抛 500），`/api/v1/*` 正常可用；`web/dist` 由 `Path(__file__).resolve().parents[2] / 'web' / 'dist'` 定位（测试可 monkeypatch）
- `lifespan` 与异常统一：`main.py` 使用 `lifespan` 启动时 `setup_logging`（日志目录放 `settings.temp_dir / '_logs'` 不写仓库）与 `app.state.temp_store = TempStore(settings)`、`await store.startup_sweep()`、启动 60s `cleanup_expired` 后台任务；关闭时取消并 await 周期任务、`await store.close()`；全局异常处理（`DomainError` 用自带 `http_status`、空文件 400 不被覆盖；`RequestValidationError`→422 `INVALID_PARAMS`；`HTTPException`→统一格式（`/api` 未匹配为 `404 NOT_FOUND`）；兜底 `Exception`→500 `INTERNAL_ERROR` 不泄露堆栈），所有错误响应四键齐全且 `requestId` 与响应头 `X-Request-Id` 完全一致非空

#### 范围外
- CORS 绝不 `allow_origins=['*']` 或允许凭证；不给 `/api` 未知路径回退 HTML
- 不在日志目录位置写到仓库工作目录，不启用多 `--workers` 跑本地交付

#### 不变项（重构任务必填）
- 无（非重构任务）

### 技术方案

#### 影响位置
- **页面/组件/状态**：同源托管 `web/dist` 静态文件与回退
- **服务端路由/服务/API**：完整挂载 `/api/v1` 全部 5 个接口与 `SpaStaticFiles`
- **数据模型/迁移/存储**：`app.state.temp_store` 生命周期与日志文件（`temp_dir/_logs`）

#### 模块协作（新增模块或跨模块时按需填写）

总装全部 5D 路由和存储服务，供 5D 全量收口冒烟与步骤 6/7/8 测试运行。

#### 实现说明

- 中间件顺序确保 `X-Request-Id` 最先生成并放入 ContextVar（最后 `add_middleware` 最外层），CORS 预检 OPTIONS 与异常响应也带正确请求 ID 与 `nosniff`/`Referrer-Policy`。
- 25MB 中间件对 `Content-Length > 25MB` 直接返回 413 JSON，对流式 chunked 请求包装 `receive` 超限时抛受控异常或短路响应，测试覆盖两种方式。

#### 权威文档引用
- **API 契约**：[api-contract.md](../../../tech/api-contract.md) 2.3/2.4/2.5/2.6 节、5.2/5.6 节与第 3 节 `NOT_FOUND`/`PAYLOAD_TOO_LARGE`
- **技术架构**：[tech-arch.md](../../../tech/tech-arch.md) 2.3 节 `main.py`/`api` 契约与 14.1 节单端口同源托管
- **环境事实**：[dev-info.md](../../../info/dev/dev-info.md) 第 1～5 节与第 7 节（精确版本、目录入口、命令、固定端口 5180/18080、环境变量键名）
- **项目规则**：[project-rules.md](../../../rules/project-rules.md) 第 1～4 节（北极星最高准则、术语、技术栈与转换正确性硬约束、安全与数据边界）

### 实施步骤

1. 实现 `api/resources.py`（MIME 白名单、Content-Disposition 安全名、`no-store` 与无 304）并挂全 5 子路由到 `router.py`。
2. 实现安全头/25MB JSON 限体/请求 ID 中间件与精确 CORS，完成 `SpaStaticFiles` 缓存头与回退隔离及 `lifespan` 装配。
3. 编写 Pytest（`httpx.ASGITransport` + `lifespan_context`）验证：OpenAPI paths 精确等于 5 个接口路径；health ≤200ms 三字段精确；API-5 各错误与路径参数忽略（`?path=../../` 无效）和安全 MIME（HTML 强制 octet-stream）；全响应含 `nosniff`/`Referrer-Policy`/`X-Request-Id`，主页面含 `X-Frame-Options: SAMEORIGIN`，API JSON 含 `no-store`，`/assets/x.js` 为 `immutable` 而 `index.html` 为 `no-cache` 且无 restrictive `img-src`；>25MB JSON body 返回 413 `PAYLOAD_TOO_LARGE`；CORS 白名单/非白名单行为；`/api` 与反斜杠变体均 JSON 404 非 HTML；空文件上传 HTTP 仍为 400（不被中间件覆盖）；`lifespan` 启动清理与退出 task 取消/目录清理完整。

### 技术输入与交付

- **输入产物**：5D 全部接口子模块（health/fetch/files/images）与 `temp_store` 就绪
- **历史关联**：无（首轮开发，无既有旧版本功能或历史返工任务）
- **输出产物**：`server/app/api/resources.py`、`server/app/api/router.py`、`server/app/main.py`、`server/tests/test_app_assembly.py`（计划路径以代码格式列出，待本任务执行时创建）
- **对接阶段**：5D 全量收口冒烟与步骤 6～8 运行

### 验证与验收

> 实现前列计划，执行后补实际结果。验证按 [project-rules.md](../../../rules/project-rules.md) 与 [tech-arch.md](../../../tech/tech-arch.md) 的分层工具矩阵执行，必验项与阶段反馈按 `22-stage-gates.md` 验收分工区分。

| 验收内容与依据 | 必验或阶段反馈 | 前置条件与验证步骤 | 预期结果 | 工具或确认人 | 实际结果与判定 | 证据或补证动作 |
|---|---|---|---|---|---|---|
| OpenAPI 精确 5 接口与 API-1/API-5 契约响应（含 MIME/缓存/无 304） | 必验（L1 技术） | 检查 `app.openapi()['paths']` 键集合，ASGI 请求 health、有效/过期/伪造资源与 `?path=` 参数 | paths 恰为 5 个契约路径；health 含 `status`/`version`/`apiVersion`；API-5 返回正确字节与 `Content-Length`/`no-store`/`nosniff` 且 HTML 类 MIME 强制 `application/octet-stream`，过期/非法/不存在错误码精确 | Agent（Pytest） | 已通过（实测）：app.openapi()[paths] 键集合精确等于 5 个契约接口路径；health 返回 {status:ok,version:0.1.0（读自 pyproject.toml）,apiVersion:v1} 耗时 <200ms 且 Cache-Control:no-store；API-5 有效资源返回正确字节与真实 Content-Length、安全 MIME、inline 安全文件名、no-store 与 nosniff（携带 If-None-Match:* 与 ?path=../../ 查询参数仍返回 200 实读字节）；text/html MIME 记录强制 application/octet-stream；非法/不存在/惰性过期/再次查询精确返回 INVALID_RESOURCE_ID(400)、RESOURCE_NOT_FOUND(404)、RESOURCE_EXPIRED(404)；API-3 与 API-4 产物的 previewUrl 经 API-5 HTTP 拉取字节逐一相等 | [t038-verification.json](../../../test/evidence/M1/M1-5D-r1/t038-verification.json)、[test_app_assembly.py](../../../../server/tests/test_app_assembly.py)（4/4 通过） |
| 2.5 节全部安全头与静态缓存策略、25MB JSON 硬上限经测试验证 | 必验（L1 技术） | 请求 `/`、`/assets/app.js`、`/api/v1/health` 与 >25MB JSON POST（Content-Length 和流式两种），断言响应头与状态码 | 所有响应含 `X-Content-Type-Options: nosniff` 与 `Referrer-Policy: no-referrer`；主页含 `X-Frame-Options: SAMEORIGIN` 且无 restrictive `img-src` CSP；API JSON 含 `Cache-Control: no-store`；`/assets/*` 为 `public, max-age=31536000, immutable`、`index.html` 为 `no-cache`；>25MB JSON 返回 413 `PAYLOAD_TOO_LARGE` | Agent（Pytest） | 已通过（实测）：所有响应含 X-Content-Type-Options:nosniff、Referrer-Policy:no-referrer 与非空 X-Request-Id；主页面与 SPA 回退含 X-Frame-Options:SAMEORIGIN 且无任何 restrictive img-src CSP 头；API JSON 为 no-store、/assets/* 为 public, max-age=31536000, immutable、index.html 为 no-cache；>25MB JSON 请求在 Content-Length 预检、直接 ASGI 流式分块 receive 计数和 httpx 无 Content-Length chunked 三种路径下全部返回 413 PAYLOAD_TOO_LARGE（requestId 与响应头一致） | [t038-verification.json](../../../test/evidence/M1/M1-5D-r1/t038-verification.json)、[t038-pytest-all.log](../../../test/evidence/M1/M1-5D-r1/t038-pytest-all.log)（192 passed，0 弃用警告） |
| CORS、`/api`（含反斜杠）JSON 404、SPA 回退、错误四键与 lifespan 清理全部达标 | 必验（L1 技术） | 发送跨域预检（白名单/恶意 Origin）、`/api/v1/unknown` 与 `/api\v1\x`、深层前端路由与 lifespan 测试 | 无 `ACAO:*`、非白名单无 ACAO 头；所有 `/api` 变体未匹配返回 JSON `404 NOT_FOUND` 绝不回 HTML；SPA 回退 `index.html`；错误 `requestId` 非空且与响应头一致；lifespan 退出后无未取消后台 task 残留 | Agent（Pytest） | 已通过（实测）：CORS 预检白名单 Origin 返回精确 ACAO 且允许 Content-Type/Accept/X-Request-Id、无 * 无凭证，恶意 Origin 无 ACAO 且预检同样带安全头与 X-Request-Id；/api、/api/v1/unknown 与反斜杠变体均返回 JSON 404 NOT_FOUND 绝不回 HTML，create_app 后动态追加的 API 路由正常工作不被 SPA Mount 遮蔽；SPA 深层路径回退 index.html，web/dist 未构建时返回 JSON 构建提示（200 非 500）且 API 正常；所有错误响应四键齐全且 requestId 与 X-Request-Id 一致；lifespan 启动清理残留 32hex 目录保留用户目录并写 temp_dir/_logs，退出后周期任务已取消完成、store.close 已执行、无后台 task 残留；ruff/mypy strict/全后端 pytest 192/192（含既有 URL 切片测试）全 exit 0 | [t038-verification.json](../../../test/evidence/M1/M1-5D-r1/t038-verification.json)、[t038-ruff-all.log](../../../test/evidence/M1/M1-5D-r1/t038-ruff-all.log)、[t038-mypy-all.log](../../../test/evidence/M1/M1-5D-r1/t038-mypy-all.log) |
| `M1-5D-r2` 重验（`Bug-001`）：标准启动入口 `python -m app`（`app/__main__.py`）驱动真实监听且告警零误报漏报 | 必验（L1 技术） | 前置：`T-023` 恢复已完成；在 `server/` 用 `python -m app` 另起独立临时子进程（只用动态空闲端口，严禁占用/停止在跑的 `18080` 与 `5180`）并查询 `Get-NetTCPConnection` 与 HTTP health | ① 仅设 `W2M_PORT=<临时端口>`（OS env 或 `--env-file` dotenv）不传 `--port` 时，`python -m app` 真实监听 `<临时端口>`（HTTP health 200）而非 uvicorn 默认 8000；② 同时给 `W2M_PORT` 与 `--port` 时实际只监听 CLI `--port`；③ `W2M_HOST=0.0.0.0` 但 CLI `--host 127.0.0.1` 时监听回环且无告警；④ CLI `--host 0.0.0.0` 或 `W2M_HOST=0.0.0.0`（不传 `--host`）时实际 `LocalAddress` 非回环且打印多行安全警告；⑤ 非法端口配置启动即非 0 退出且不占用端口 | Agent（Pytest 子进程 + 监听表核验） | 已通过（`M1-5D-r2` 实测，真实子进程 socket 绑定验证 5 场景全过）：① 仅 `--env-file` 指定 `W2M_PORT=<动态端口>` 不传 `--port` 时，服务真实监听 `127.0.0.1:<动态端口>`（health 200，端口非 8000/18080）且日志含对应 `Uvicorn running on http://127.0.0.1:<端口>` 无告警；② 同时给 `W2M_PORT`（另一端口）与 CLI `--port` 时仅监听 CLI `--port`，`W2M_PORT` 端口无监听，host 未传 `--host` 时仍按 `W2M_HOST` 生效并告警；③ CLI `--host 0.0.0.0` 时 `netstat` 实测 `LocalAddress` 含 `0.0.0.0` 且 stderr 输出多行安全告警（漏报已修复）；④ `W2M_HOST=0.0.0.0` + CLI `--host 127.0.0.1` 时仅监听 `127.0.0.1` 且无告警（误报已修复），仅设 `W2M_HOST=0.0.0.0` 不传 `--host` 时真实监听 `0.0.0.0` 且打印告警（契约 2.2/ADR-003 达成）；⑤ 占用冲突端口启动返回非 0 退出码、不绑定相邻端口；所有自启子进程树测后干净停止、端口零残留（过程首跑因测试脚本把 OS 环境变量优先方向写反与 `.venv` 启动器 PID 与子解释器 PID 不同导致的断言失败留痕于会话记录，修正测试断言后原断言不放宽并通过） | [m1-5d-r2-verification.json](../../../test/evidence/M1/M1-5D-r2/m1-5d-r2-verification.json)、[pytest 全量日志](../../../test/evidence/M1/M1-5D-r2/logs/04-pytest-all.log)、[test_startup_bind.py](../../../../server/tests/test_startup_bind.py) |

- **验证步骤**：在对应包工作目录执行测试与静态检查，测试临时文件用受控临时目录并在结束后清理；浏览器验证使用独立隔离环境。
- **质量门控**：在 `server/` 下 `ruff`、`mypy app`、`pytest -W error::DeprecationWarning` 全部 exit 0。
- **验收标准**：
  - 全部 2.5 节安全响应头与静态缓存策略、25MB JSON 上限中间件落地并有精确测试断言。
  - 5 接口聚合、`/api` JSON 404 与 `SpaStaticFiles` 回退边界、CORS 精确白名单与生命周期清理完整闭环。
- **基线证据**：无（非重构任务；前置需求与架构基线为已验收 PRD v0.7 与 `M1-3-r2` 技术架构 v1.1）
- **证据落点**：计划统一归档至工作区持久目录 `docs/test/evidence/M1/M1-5D-r1/`（位于工作区持久证据目录、未被 .gitignore 忽略；任务执行后回填实际报告、日志与证据链接，临时目录禁用规则遵循 Skill 长期证据归档约定）

### 待验证线索

- 2026-12-24 待验证线索：无额外未证实假设；实现阈值与行为以已验收 PRD、tech-arch 与 api-contract 数据字典为准。

### 风险与恢复

- **风险**：局部实现偏差导致与契约不一致。
- **兼容性**：无（首轮开发，严格遵循已冻结共享契约）。
- **回滚/恢复**：回退本任务新增文件或按本任务前快照恢复对应改动文件，保留验证证据。

<a id="t-039"></a>
## `.env.example` 配置示例、后端全量质量门控、安全回归与真实端口运行冒烟

任务 ID：T-039

### 目标与边界

#### 目标
完成后端 5D 全部交付物的最终质量收口、配置模板交付与固定端口真实运行验证，具备进入步骤 6 的真实接口条件。

#### 范围内
- 创建 `server/.env.example`（入库示例，无凭证，包含全部共享 `W2M_*` 键：`W2M_HOST`、`W2M_PORT`、`W2M_TRUSTED_PROXY_URL`、`W2M_TEMP_DIR`、`W2M_TEMP_TTL_MINUTES`、`W2M_LOG_LEVEL`，如 `image_concurrency` 也作为 `W2M_` 键开放则一并列入；每行附中文用途与默认值/范围注释，安全默认值为空字符串代理、默认 `127.0.0.1`/`18080`/TTL 30/`INFO`）
- 创建本地 `server/.env.dev`（已被 `.gitignore` 忽略，只写非敏感默认本地配置），用脚本断言 `.env.example` 与 `.env.dev` 的键集合完全相等（dotenv 共享键一致性规则）
- 运行后端全量质量门控：在 `server/` 工作目录执行 `uv run ruff check .`、`uv run mypy app`、`uv run pytest -W error::DeprecationWarning` 与 `uv sync --frozen` 一致性核对；运行全后端依赖树二次确认无 `cryptography` 及未门控依赖
- 运行真实进程冒烟：先用 `Get-NetTCPConnection -LocalPort 18080` 检查端口占用归属（空闲或被本流程已知残留实例占用核实后才处理，绝不 kill 非目标进程；若在线实例正在复用则另选动态空闲端口起独立冒烟进程，绝不抢占）；按 `dev-info.md` 标准入口命令在 `server/` 启动 `uv run --locked python -m app`（`M1-5D-r2` 起标准入口；`--host`/`--port` 可覆盖 `W2M_*`，非 `--reload` 或 `--reload` 两种模式均检查 Windows 行为，正式冒烟以无 reload 单进程核 PID 与内存）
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

- `.env.dev` 加载机制：启动命令按 `dev-info.md` 7 节用标准入口 `uv run --locked python -m app --env-file .env.dev` 显式指定（`M1-5D-r2` 起统一经标准入口使 dotenv 中的 `W2M_HOST`/`W2M_PORT` 也能在绑定前生效；原裸 `uvicorn --env-file` 仅在显式 CLI `--host`/`--port` 时等价）；`python-dotenv` 作为 `pydantic-settings` 的标准传递依赖已存在于锁定环境，实施第一步用 `uv run python -c "import dotenv; print(dotenv.__file__)"` 实测确认其可用并验证 `uvicorn --env-file` 确实加载了测试 `W2M_` 变量（禁止为此额外改动 `pyproject.toml` 依赖清单）；出站 HTTP 客户端仍保持 `trust_env=False` 不受环境变量代理影响。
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

- **输入产物**：T-022～T-038 全部后端代码与测试；`dev-info.md` 第 4/5/7/9 节运行契约
- **历史关联**：无（首轮开发，无既有旧版本功能或历史返工任务）
- **输出产物**：`server/.env.example`、`server/.env.dev`（本地忽略）、`docs/test/evidence/M1/M1-5D-r1/` 质量门控、审计与运行冒烟报告（计划路径以代码格式列出，待本任务执行时创建）
- **对接阶段**：步骤 6 前后端整合（5D 整阶段验收通过为前置）

### 验证与验收

> 实现前列计划，执行后补实际结果。验证按 [project-rules.md](../../../rules/project-rules.md) 与 [tech-arch.md](../../../tech/tech-arch.md) 的分层工具矩阵执行，必验项与阶段反馈按 `22-stage-gates.md` 验收分工区分。

| 验收内容与依据 | 必验或阶段反馈 | 前置条件与验证步骤 | 预期结果 | 工具或确认人 | 实际结果与判定 | 证据或补证动作 |
|---|---|---|---|---|---|---|
| dotenv 示例与本地配置共享键完全一致且忽略规则正确 | 必验（L1 技术） | 脚本解析 `server/.env.example` 与 `server/.env.dev` 键集合并执行 `git check-ignore` 检查两文件 | 两文件键集合完全相等且覆盖全部 `W2M_*` 键；`.env.example` 无真实凭证不被忽略，`.env.dev` 被忽略 | Agent（Python 脚本） | 已通过（实测）：server/.env.example（入库无凭证）与本地 server/.env.dev 均含且仅含全部 7 个 W2M_* 键（W2M_HOST、W2M_PORT、W2M_TRUSTED_PROXY_URL、W2M_TEMP_DIR、W2M_TEMP_TTL_MINUTES、W2M_IMAGE_CONCURRENCY、W2M_LOG_LEVEL），键集合完全相等；git check-ignore 确认 .env.example 未被忽略（exit≠0）、.env.dev 被忽略（exit=0）；W2M_TEMP_DIR 空值安全回退系统临时目录下 web2md 而非当前工作目录；--env-file .env.dev 真实启动健康，自定义 env 文件中 W2M_TEMP_DIR 被运行服务真实加载（上传包内图片落盘到自定义目录） | [t039-verification.json](../../../test/evidence/M1/M1-5D-r1/t039-verification.json)、[t039-dotenv-check.json](../../../test/evidence/M1/M1-5D-r1/t039-dotenv-check.json)、[t039-real-port-smoke.json](../../../test/evidence/M1/M1-5D-r1/t039-real-port-smoke.json) |
| 后端全量 lint、strict 类型检查与全量 pytest 零弃用警告全部 exit 0 | 必验（L1 技术） | 在 `server/` 目录运行 `uv run ruff check .`、`uv run mypy app`、`uv run pytest -W error::DeprecationWarning` 并保存 `.txt` 输出 | 三条命令全部 exit 0、测试通过率 100%、零 DeprecationWarning | Agent（命令行） | 已通过（实测）：uv sync --frozen exit 0 且 pyproject.toml/uv.lock SHA256 前后零变化；ruff check .、mypy app（strict 35 文件）全部 exit 0；pytest -W error::DeprecationWarning 192/192 100% 通过、0 弃用警告（测试全本地回环夹具无公网依赖）；依赖树无 cryptography、无 Pillow 且所有已装包均在 uv.lock 中；uvx pip-audit==2.10.1 --path 对全量 .venv 与生产 --no-dev 隔离环境审计均输出 No known vulnerabilities found（exit 0）；AST 结构检查（domain 无 fastapi/httpx/services/api、services 无 fastapi/api、schemas 不依赖 services/domain/api）0 越界 0 依赖环；前端 5C web/src 与锁文件零改动且 tsc/eslint/vitest 全 exit 0 | [t039-verification.json](../../../test/evidence/M1/M1-5D-r1/t039-verification.json)、[t039-gates-summary.json](../../../test/evidence/M1/M1-5D-r1/t039-gates-summary.json)、[t039-pytest.txt](../../../test/evidence/M1/M1-5D-r1/t039-pytest.txt)、[t039-pip-audit-all.txt](../../../test/evidence/M1/M1-5D-r1/t039-pip-audit-all.txt)、[t039-structure-and-frontend-regression.json](../../../test/evidence/M1/M1-5D-r1/t039-structure-and-frontend-regression.json) |
| 真实 `127.0.0.1:18080` 运行冒烟：health、安全头（含 Referrer-Policy/XFO）、JSON 404、内存 ≤150MB 与干净退出 | 必验（L1 技术） | 启动 uvicorn 后请求 `/api/v1/health`、根路径（若已构建前端）与未知 `/api` 路径，测监听地址与 WorkingSet 后正常停止 | 监听 `LocalAddress='127.0.0.1'`；health 200 三字段 ≤200ms；响应含 `nosniff`、`Referrer-Policy: no-referrer` 与非空 `X-Request-Id`（HTML 页含 `X-Frame-Options: SAMEORIGIN`）；未知 API JSON 404；WorkingSet ≤150MB（记录实测值）；停止后无 `spawn_main` 残留且 18080 释放 | Agent（PowerShell + HTTP 实测） | 已通过（必验项实测全过；如实附无头 --reload 热替换边界）：非 reload 真实 uvicorn 进程在 127.0.0.1:18080 监听（LocalAddress=127.0.0.1 非 0.0.0.0，监听进程无子 server 进程）；/api/v1/health 200 三字段（version=0.1.0）耗时 20.95ms（≤200ms）；全响应含 nosniff、Referrer-Policy: no-referrer 与非空 X-Request-Id，已构建主页 / 返回 200 HTML 含 X-Frame-Options: SAMEORIGIN 且无 restrictive img-src CSP；未知 /api/v1/nope 返回四键 JSON 404 NOT_FOUND 且 requestId 与响应头一致；真实监听进程 WorkingSet 58.48MB / Private 46.79MB（≤150MB）；真实端口上 5 接口（URL 本地回环抓取/SSRF 拒绝、ZIP 解析→API-5 拉字节、图片下载→API-5 拉字节、空文件 400）全部通过；停止后无 spawn_main 残留且 18080 干净释放、原外层 pwsh 未受影响、前端 5180 保持在线。--reload 模式实测 watchfiles 捕获变更触发 Reloading（生效），在无头会话中 Windows CTRL_C_EVENT 对非进程组 spawn 子进程不投递导致 worker 热替换未在观察窗内完成（上游 Windows 边界已写入验收剩余风险，该进程树干净停止后同样 0 残留、18080 释放）（历史 `M1-5D-r1` 结果保留，本轮见下条） | [t039-verification.json](../../../test/evidence/M1/M1-5D-r1/t039-verification.json)、[t039-real-port-smoke.json](../../../test/evidence/M1/M1-5D-r1/t039-real-port-smoke.json) |
| `M1-5D-r2` 重验（`Bug-001`）：`.env` 键集一致、全量门控/结构边界/依赖未漂移与 `python -m app` 真实冒烟及默认端口占用不递增 | 必验（L1 技术） | 前置：`T-023`、`T-038` 均已恢复已完成；在 `server/` 执行 `uv sync --frozen`、ruff、mypy、pytest 零警告、AST 检查、dotenv 键集合比对，并用 `python -m app` 在动态空闲端口跑 5 接口与安全头冒烟；另在已有服务监听的 `18080` 上验证默认入口冲突行为 | ① `pyproject.toml`/`uv.lock` SHA256 未变且无新增依赖，`server/.env.example` 与本地 `.env.dev` 7 键集合相等、`.env.dev` 被 Git 忽略；② ruff、mypy strict、全量 pytest（含新增 `test_startup_bind.py`）exit 0 且 0 弃用警告，AST 边界 0 越界 0 环；③ `python -m app` 在动态空闲端口监听 `127.0.0.1`、health/安全头/JSON 404/SPA 正常、WorkingSet ≤150MB、停止后无残留端口释放；④ `18080` 已被在线服务占用时运行无参 `python -m app`（或 `W2M_PORT=18080` 不传 `--port`）以非 0 退出且不自动递增到 `18081`、不终止既有进程，`18080` 原有服务仍健康 200 | Agent（命令行 + 真实 HTTP + 监听表） | 已通过（`M1-5D-r2` 实测一次全过，`allChecksPassed=true`）：① `uv sync --frozen` exit 0 且 `pyproject.toml`/`uv.lock` SHA-256 前后零变化，`.env.example` 与本地 `.env.dev` 7 键集合完全一致且键值原行未动、`.env.dev` 被忽略/`.env.example` 未忽略；② `ruff check .`、`mypy app`（strict 36 文件）exit 0，`pytest -W error::DeprecationWarning` **198/198** 通过（新增 6 个启动绑定/告警测试，0 弃用警告）；AST 边界 0 越界/0 全局 code→status 字典/0 循环依赖；③ `python -m app --env-file`（动态端口）真实监听 `127.0.0.1` 无告警、health 延迟 0.82ms、安全头与缓存头/SPA 深链/未知 API 四键 JSON 404 全过、5 接口真实链路（回环抓取/SSRF 403/ZIP→API-5/图片下载→API-5/空文件 400）全过，WorkingSet 63.61MB（≤150MB），停止后端口释放 0 残留；④ 在在线 `18080`（PID `2864`）被占用时运行无参 `python -m app`（默认取 `W2M_PORT`/`18080`）以退出码 3 失败退出，**未自动递增到 `18081`**、**未终止原进程**（`18080` 监听 PID 前后均为 `2864` 且 health 200，`5180` 同样健康 200）；⑤ 前端 `web/src` 与锁文件零改动且 `tsc`/`eslint`/`vitest`（178/178）exit 0；锁文件未变沿用 `M1-5D-r1` 已验证的 `pip-audit` 0 已知漏洞结论 | [m1-5d-r2-verification.json](../../../test/evidence/M1/M1-5D-r2/m1-5d-r2-verification.json)、[structure-check-5d-r2.json](../../../test/evidence/M1/M1-5D-r2/structure-check-5d-r2.json)、[冒烟进程日志](../../../test/evidence/M1/M1-5D-r2/logs/08-smoke-python-m-app.log)、[18080 冲突日志](../../../test/evidence/M1/M1-5D-r2/logs/09-port-18080-conflict.log)、[门控脚本](../../../test/evidence/M1/M1-5D-r2/scripts/run_m1_5d_r2_gates.py) |

- **验证步骤**：冒烟启动前必须检查 `5180`/`18080`/`5173`/`8000` 监听情况；仅在确认目标端口空闲或为本流程自己启动的实例时操作；结束时核查 PID 与子进程释放。
- **质量门控**：`uv sync --frozen`、`ruff check .`、`mypy app`、`pytest -W error::DeprecationWarning`、`pip-audit`、dotenv 键一致性脚本、真实 18080 冒烟检查全部通过。
- **验收标准**：
  - `server/.env.example` 与 `.env.dev` 键集合一致且符合忽略规则，无敏感值入库。
  - 后端 Ruff/mypy strict/Pytest（零弃用警告）与依赖审计全绿，证据完整归档到持久目录 `docs/test/evidence/M1/M1-5D-r1/`。
  - 真实后端进程在固定 `127.0.0.1:18080` 启动验证健康、安全头、JSON 404 与内存达标，停止后无残留进程；可提交 5D 阶段用户验收。
  - 冒烟断言包含契约 2.5 节 `Referrer-Policy: no-referrer` 与页面 `X-Frame-Options: SAMEORIGIN` 响应头。
- **基线证据**：无（非重构任务；前置需求与架构基线为已验收 PRD v0.7 与 `M1-3-r2` 技术架构 v1.1）
- **证据落点**：计划统一归档至工作区持久目录 `docs/test/evidence/M1/M1-5D-r1/`（位于工作区持久证据目录、未被 .gitignore 忽略；任务执行后回填实际报告、日志与证据链接，临时目录禁用规则遵循 Skill 长期证据归档约定）

### 待验证线索

- 2026-12-24 待验证线索：加载 `SpaStaticFiles` 与完整服务后 `uvicorn` 默认配置的进程空闲内存较 spike（47.4MB）的增量；验证方式：本任务真实进程 `Get-Process` 实测 WorkingSet 并记录具体数值（预算上限 150MB）。

### 风险与恢复

- **风险**：Windows 下 `uvicorn --reload` 停止后偶发 `spawn_main` 子进程残留占用 18080，影响后续步骤 6 联调；本任务专门用 `Get-CimInstance` 核查清理并确认端口释放后才关闭 5D。
- **兼容性**：`.env.example` 仅含公开安全默认值；升级或修改配置键时必须同步 `dev-info.md` 第 7 节。
- **回滚/恢复**：删除 `server/.env.example` 与 `server/.env.dev`（若需完全回退本任务）；代码本身未在本任务大改，问题修复走缺陷流程。

---

## 阶段完成结果

> 阶段完成时只记录实际产出与偏差；任务状态和阶段验收结论统一写入 [project-progress.md](../../project-progress.md)。

> 阶段进行中说明（2026-12-25 进度巡检据实回填，非整阶段完成提交；任务状态与阶段验收结论唯一以 [project-progress.md](../../project-progress.md) 为准）：

- **实际产出**：阶段进行中，URL 段范围产出已落地：`server/pyproject.toml` 与 `server/uv.lock` 工程底座及 Ruff/mypy/pytest 门禁（`T-022`）、`core/config.py`/`constants.py`/`logging.py`、`domain/errors.py` 与 `schemas/` 全部 DTO（`T-023`）、`domain/url_guard.py`/`ip_policy.py` 与固定 IP 出站传输 `services/pinned_http.py`（`T-024`）、`domain/charset_sniff.py`、`services/fetch_service.py`、`api/` 的 `errors.py`/`health.py`/`fetch.py`/`router.py` 与最小装配 `app/main.py`（`T-025`），以及 `T-026` URL 主链路早期真实链路验证证据包 `docs/test/evidence/M1/url-slice-early-check/`。各任务逐行验证结果已回填上方对应「验证与验收」表；此处仅索引已交付范围，不维护任务状态。
- **方案偏差**：窗口内各任务实现细节偏差已在对应任务验证记录如实登记（如 `T-024` 首跑实测修复 httpx `InvalidURL` 边界并留存日志；`main.py` 按任务卡先建仅含 `/health`、`/fetch`、CORS 与安全头的最小装配，`app.state.temp_store` 暂置 `None`，SPA 托管与 lifespan 留待 `T-038`）。未改变 `api-contract.md` 已冻结字段与错误码体系，整阶段方案尚未收口。
- **外溢发现**：`T-026` 真实链路验证中后端侧配合验证了内网拦截、PDF/403、重定向 SSRF、编码强制/回退与慢请求取消边界；前端侧暴露的 3 处缺陷已在窗口授权内修复并回归（详见 `T-026` 验证表第 3 行），未新建 CHG 或正式 Bug 编号。
- **遗留项**：5D 剩余 `T-033`～`T-039`（`TempStore`、ZIP/MHTML 规则与解析接口、图片魔数/SVG 与下载接口、API-5/SPA 托管/`main.py` 总装、`.env.example` 与 5D 收口门控）尚未实施。按既定计划须待 5C 剩余任务完成且 5C 整阶段验收获用户通过后再启动，当前未获授权。
- **验收摘要**：未提交（5D 整阶段验收尚未提交；`T-022`～`T-026` 完成与窗口成果 Git 提交 `b0f3d4a` 属开发窗口检查点，非阶段验收提交。正式提交验收时按 `22-stage-gates.md` 第九节在本节追加当次验收摘要并关联进度文件稳定锚点，不覆盖历史修订摘要）
- **关联记录**：PRD [prd.md](../../../prd/prd.md)、技术架构 [tech-arch.md](../../../tech/tech-arch.md)、API 契约 [api-contract.md](../../../tech/api-contract.md)、开发环境 [dev-info.md](../../../info/dev/dev-info.md)、进度 [project-progress.md](../../project-progress.md)；当前无 CHG 或正式 Bug 编号记录（窗口内缺陷修复留痕见各任务验证记录）

### M1-5D-r1 提交结果（已验收通过，当前正式生效后端实现基线）

- **实际产出**：完成步骤 5D 全部 12 个任务（URL 段 `T-022`～`T-026` 与本轮新增 `T-033`～`T-039`），后端全部 5 个契约接口（`GET /api/v1/health`、`POST /api/v1/fetch`、`POST /api/v1/files/parse`、`POST /api/v1/images/download`、`GET /api/v1/resources/{resourceId}`）与 `SpaStaticFiles` 同源托管 `web/dist` 全部实现并上线可运行。核心交付模块：`services/temp_store.py`（12 字段、`.part` 原子改名、`monotonic` TTL、缓存复制独立 TTL 与 5 步可读检查）、`domain/archive_rules.py` 与 `domain/mhtml_parser.py`（ZIP 反 Slip/符号链接/加密/流式 50MB/2000 项、主 HTML 优先级、MHTML QP/base64 与多别名索引）、`services/file_parse_service.py` 与 `api/files.py`（三格式解析、格式差异 `baseUrl` 优先级、6.5.1/6.5.2 冻结口径、失败/取消 `BaseException` 整批清理）、`domain/image_guard.py`（8 类魔数与 SVG 白名单新树重序列化 fail-closed）、`services/image_service.py` 与 `api/images.py`（三分支、并发槽位保序与 `clientKey` 双保险、11 字段全契约、100MB/120s 限额与缓存 `fromCache=true`）、`api/resources.py` 与 `main.py`（安全 MIME 白名单、无 304、安全头与缓存策略、25MB JSON 限体、精确 CORS、`/api` JSON 404 与 SPA 回退隔离、`lifespan` 生命周期）、`server/.env.example`（7 个 `W2M_*` 安全默认键）。
- **方案偏差与实测边界记录**：① CORS `allow_headers` 在契约 `Content-Type`/`Accept` 基础上非破坏性纳入 `X-Request-Id`（与 T-038 任务卡一致，未改冻结 `api-contract.md` 文件）；② `api/errors.py` 对 API-4 `items` 空/超 200 的校验错误精确映射为 400 `BATCH_EMPTY`/`BATCH_ITEMS_EXCEEDED`，保持 T-023 DTO 自身严格校验测试不变；③ `SpaStaticFiles` 覆写 `check_config` 以兼容 Starlette 1.11.2 在 `web/dist` 未构建时抛 `RuntimeError` 的行为，返回 JSON 构建提示；④ `main.py` 的 `SpaMount` 对 `/api`（含反斜杠变体）返回 `Match.NONE`，既保证 `/api` 未匹配返回 JSON 404 不回 HTML，也不遮蔽动态注册的 API 路由；⑤ **Windows 无头会话 `--reload` 热替换边界**：实测 `watchfiles` 捕获变更触发 `Reloading...`，但 uvicorn 0.58 在 Windows 用 `CTRL_C_EVENT` 通知非进程组 spawn worker 导致 `join()` 挂起，已在验收材料中如实披露（非 `--reload` 正式交付形态不受影响）；⑥ 顺带落实 `dev-info.md` 不固写瞬态 PID 的自身规则并同步 5C/5D 最新实现事实。全程未改冻结 PRD 哈希、未改 `api-contract.md`、未增依赖、未改后端 `pyproject.toml`/`uv.lock`。
- **遗留项**：① 5D 整阶段 L3 业务与基线验收结论待用户确认（当前 `待验收 + 待结论`）；② 后端按 T-039 标准在冒烟后干净释放 `18080`，完整真实链路试用前需启动后端；③ 前后端完整页面整合属步骤 6（`T-040`～`T-042`，须 5D 验收通过且获用户明确授权后启动）；④ 71 个 PRD 业务场景、H-18 基准与性能/专项安全测试属步骤 8；⑤ 本轮 5D 代码与验收材料尚未执行 Git 提交/推送（未获本轮 Git 写授权）。
- **验收摘要**：`M1-5D-r1` 5D 整阶段验收提交（`2026-12-25 18:32:21（UTC+8）`），阶段 5D 转 `待验收 + 待结论`；12/12 个 5D 任务 `已完成`、验证表必验项全部回填通过，累计任务池 **39/52 已完成**（`T-040`～`T-052` 13 个 `待开发`）；后端 `ruff`、`mypy` strict、`pytest` 192/192（`-W error::DeprecationWarning`）与生产/全量 `pip-audit` 全 exit 0，真实 `18080` 进程冒烟、结构边界检查与前端 5C 零改动回归全部通过；不可变提交快照位于 `docs/test/evidence/M1/M1-5D-r1/submission-snapshot/`。不代签 L3，不自动启动步骤 6。
- **关联记录**：正式提交快照与结论见 [project-progress.md](../../project-progress.md#m1-5d-r1)；综合报告 [m1-5d-verification.json](../../../test/evidence/M1/M1-5D-r1/m1-5d-verification.json)、真实端口冒烟 [t039-real-port-smoke.json](../../../test/evidence/M1/M1-5D-r1/t039-real-port-smoke.json)；上游 PRD [prd.md](../../../prd/prd.md)、契约 [api-contract.md](../../../tech/api-contract.md)、架构 [tech-arch.md](../../../tech/tech-arch.md)、环境 [dev-info.md](../../../info/dev/dev-info.md)。
- **验收记录链接**：阶段验收结论已登记于 [M1-5D-r1](../../project-progress.md#m1-5d-r1)（用户于 2026-12-25 19:40（UTC+8） 明确给出「验收通过 5D，并提交」，正式结论与通过时间以 project-progress 唯一权威记录为准；提交时不可变快照 `submission-snapshot/` 与提交时验证报告原样保留，验收通过时的生效版本已另行归档至 `docs/test/evidence/M1/M1-5D-r1/accepted-snapshot/`）。

### `M1-5D-r2` 局部回退重验记录（因 `Bug-001` 修复）

- **回退依据与时间**：2026-12-25 20:20:11（UTC+8），用户原话「按方案 A 修复 W2M_HOST/W2M_PORT 监听绑定偏差」。按 `22-stage-gates.md`「回退失效」将 5D 从 `M1-5D-r1` 的 `已完成 + 已通过` 回退为 `进行中 + 未提交`（`M1-5D-r1` 原结论、`submission-snapshot/` 与 `accepted-snapshot/` 全部保留不改写），`T-023`、`T-038`、`T-039` 退回 `开发中`，步骤 6～9 临时置 `阻塞 + 未提交`。
- **影响边界**：仅改后端配置解析与启动装配层（`core/config.py`、新增 `app/__main__.py`、`.env.example` 注释）与对应测试/文档命令说明；不改 `api-contract.md` v1.2、`tech-arch.md`、ADR、`pyproject.toml`/`uv.lock`、API 路径/字段/错误码或前端 `web/src`。
- **验证计划与执行结果**：已在上方 `T-023`/`T-038`/`T-039`「验证与验收」表追加 `M1-5D-r2` 必验行（实施前列出，预期未放宽），并逐项回填实测结果与证据链接——全部通过，证据持久归档于 `docs/test/evidence/M1/M1-5D-r2/`（汇总报告 [m1-5d-r2-verification.json](../../../test/evidence/M1/M1-5D-r2/m1-5d-r2-verification.json) `allChecksPassed=true`）。综合 L1/L2 结果：后端 `ruff`/`mypy` strict（36 文件）/`pytest`（**198/198**，0 弃用警告）exit 0，AST 边界 0 越界 0 环，前端 `web/src` 与锁文件零改动（Vitest 178/178 通过），`python -m app` 真实动态端口冒烟（5 接口/安全头/SPA/内存 63.61MB/干净停止）与在线 `18080` 冲突不递增验证全过。`T-023`、`T-038`、`T-039` 已按顺序全部恢复 `已完成`（5D 12/12 任务完成、累计任务池 **39/52 已完成**，0 `开发中`）；`Bug-001` 状态为 `已解决`（缺陷 L1/L2 闭环，阶段 L3 随本修订验收）。
- **交付与验收状态**：`M1-5D-r2` 已获用户 L3 验收通过（`已完成 + 已通过`，详见下方「M1-5D-r2 验收生效结果」）；未启动步骤 6、未执行 Git 提交推送。验收提交与材料索引见 [project-progress.md · M1-5D-r2](../../project-progress.md#m1-5d-r2)。

### M1-5D-r2 验收生效结果（已验收通过）

- **实际产出**：5D 全部 12 个任务与全部 5 个契约接口、`SpaStaticFiles` 同源托管完整在线运行；本轮在 `M1-5D-r1` 基础上新增并生效标准后端启动入口 `server/app/__main__.py`（`uv run --locked python -m app`）：按「显式 CLI `--host`/`--port` > OS `W2M_HOST`/`W2M_PORT` > `--env-file` dotenv > 默认 `127.0.0.1`/`18080`」真实驱动监听 socket，非回环多行安全告警按最终生效地址触发；`core/config.py` `Settings` 纯配置化（UTF-8 dotenv、无实例化告警副作用）并提供 `resolve_listen_address` / `warn_non_loopback_host`；补齐 `server/tests/test_startup_bind.py` 真实子进程绑定与告警测试，同步 `server/.env.example`（7 键不变）与运行/部署文档。
- **验收摘要**：用户于 **2026-12-25 21:47:52（UTC+8）** 明确给出「验收通过 M1-5D-r2」，5D 阶段恢复 `已完成 + 已通过`，`M1-5D-r2` 成为当前正式生效后端实现基线（`M1-5D-r1` 保留为历史已通过记录）。后端 `ruff`/`mypy` strict（36 文件）/`pytest`（198/198，0 弃用警告）、AST 结构检查、动态端口 `python -m app` 真实冒烟（5 接口/安全头/内存 63.61MB/干净退出）与 `18080` 冲突不递增测试全部通过，前端 `M1-5C-r1` 基线未变（Vitest 178/178）。累计任务池 **39/52 已完成**（步骤 6～9 `T-040`～`T-052` 13 个 `待开发`）。提交时不可变快照 `docs/test/evidence/M1/M1-5D-r2/submission-snapshot/` 原样保留，验收生效文件归档于 `docs/test/evidence/M1/M1-5D-r2/accepted-snapshot/`。验收落盘时未执行 Git；随后用户于 21:55 给出「本地提交并推送」指令，授权将本轮修复与验收材料本地提交并推送至 `origin/main`（精确提交哈希以 `git rev-parse HEAD` 实测为准）。
- **关联记录**：权威验收结论 [M1-5D-r2](../../project-progress.md#m1-5d-r2)；验证汇总 [m1-5d-r2-verification.json](../../../test/evidence/M1/M1-5D-r2/m1-5d-r2-verification.json)、L3 结果记录 [acceptance-l3-result.json](../../../test/evidence/M1/M1-5D-r2/acceptance-l3-result.json)；Bug 闭环 [bug-record.md](../../../debug/bug-record.md)；环境命令 [dev-info.md](../../../info/dev/dev-info.md)。
