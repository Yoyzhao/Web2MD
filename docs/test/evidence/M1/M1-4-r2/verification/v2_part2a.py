# -*- coding: utf-8 -*-
"""M1-4-r2 任务数据 Part 2A：执行顺序 22～39（后端 URL 最小闭环与早期验证、5C 剩余 UI 拆细、5D 剩余后端拆细）。"""
from __future__ import annotations

from v2_lib import adapt_old, make_task, ref


def build_part2a() -> dict[str, dict]:
    out: dict[str, dict] = {}

    # 22: 后端初始化复用旧 T-022
    t = adapt_old("T-022", "be_init", "5D", ["contract_frontend"])
    t["order"] = (
        "URL 切片开发窗口后端段第 1 个任务。前置步骤 5B 已验收通过（契约 v1.2 冻结）；"
        "按单 Agent 串行排在前端 URL 最小工作台壳（" + ref("url_shell_ui") + "）完成之后执行。"
        "开发窗口期间 5C 与 5D 在 progress 中均保持 `进行中 + 未提交`，不提交阶段验收。"
    )
    t["block_next"] = "前置步骤 5B 验收通过与前端 URL 最小壳任务（" + ref("url_shell_ui") + "）未完成前不启动 / 启动第一步：写 `server/pyproject.toml` 精确依赖与质量配置。"
    out["be_init"] = t

    out["be_config_dto"] = make_task(
        key="be_config_dto", stage="5D", slice_label="配置与DTO",
        name="后端配置 `Settings`、限额常量、脱敏日志、领域异常与全部 Pydantic DTO",
        scope="实现 `core/config.py`、`constants.py`（含 25MB JSON 与并发 20 常量）、`logging.py`（脱敏与 requestId）、`domain/errors.py` 与 `schemas/` 全 DTO",
        impact_short="`server/app/core/`、`domain/errors.py`、`schemas/`（common/fetch/files/images/health.py）",
        goal="交付与 `api-contract.md` v1.2 数据字典字段 100% 一致的 DTO 边界层、配置和日志异常基础设施。",
        in_scope=[
            "`core/config.py`：`Settings(BaseSettings)`（`env_prefix='W2M_'`、`extra='ignore'`）含 `host='127.0.0.1'`、`port=18080`（1024–65535）、`trusted_proxy_url=''`、`temp_dir=Path(tempfile.gettempdir())/'web2md'`、`temp_ttl_minutes=30`（5–120）、`log_level='INFO'` 与 `image_concurrency=5`（1–6）；`get_settings()` 用 `lru_cache`；非回环 `host` 打安全警告日志",
            "`core/constants.py`：对齐契约第 4 节与 2.6 节全部常量——协议 `http`/`https`、connect 5s/total 15s、重定向 5 跳与状态码集、HTML 10MB、上传 20MB、JSON 请求体硬上限 **25MB**（`JSON_BODY_MAX_BYTES`）、`dataUri` 最大长度 **14,000,000**、ZIP ≤2000 项/≤50MB/256KB 块、MHTML ≤5000 部件/深度 ≤10、TTL 默认 1800s/60s 扫描、图片 200 张/单张 10MB/批 100MB/并发默认 **5**（上限 6）/批次 120s、**后端出站连接全局信号量上限 `OUTBOUND_GLOBAL_CONCURRENCY = 20`**、`clientKey` 最大长度 120、`resourceId` 正则 `^[0-9a-f]{32}$` 与图片魔数表",
            "`core/logging.py`：`redact_url`（只留 scheme://host[:port]/path，path 中长随机段哈希，query/fragment/userinfo 丢弃，畸形 URL 不抛错）与 JSON formatter（输出固定字段 `timestamp`（ISO 带偏移）/`level`/`requestId`/`operation`/`durationMs`/`status`/`bytesIn`/`bytesOut`/`errorCode`/`target`），`ContextVar` requestId 与 `RotatingFileHandler`（≤10MB×3，UTF-8，去重 handler）；日志绝不打印正文、`data:` 内容或代理密码",
            "`domain/errors.py`：`DomainError(code: str, http_status: int, message: str, details: dict[str, Any] | None = None)`（纯 Python 不依赖 FastAPI）——**显式携带 `http_status` 属性，全项目禁止用全局 `code→http_status` 单值字典覆盖它**（支持 `INVALID_PARAMS` 在空文件 400 与普通参数错 422 场景化使用）",
            "`schemas/`：`ContractModel`（`alias_generator=to_camel`、`populate_by_name=True`、`serialize_by_alias=True`、`extra='forbid'`）；全部 DTO 字段与数据字典/第 5 节精确一致——`HealthResponse` 仅 `status`（`Literal['ok']`）、`version`（`str`）、`apiVersion`（`Literal['v1']`）；`FetchRequest`（`url` 1–8192、`allowPrivate` 默认 False、`forcedCharset` 允许 `'utf-8'/'gbk'/'gb18030'/'big5'/'gb2312'`（大小写归一、`gb2312` 在 service/validator 归一为 `'gb18030'` 处理但请求允许标签含 `gb2312`））；`FetchResponse`（`html`/`baseUrl`/`finalUrl`/`title: str | None`（字段必填但允许 None）/`charset`/`sourceType`/`warnings`）；`WarningItem`（`code`/`message`/`details` 默认 `{}`）；`ImageDownloadItem`（`clientKey` 1–120、`sourceType` 三枚举、`url`/`dataUri`（`max_length=14_000_000`）/`sourceResourceId` 条件必填）与 `ImageDownloadRequest`（`items` 1–200、`baseUrl` 默认 `''`、`allowPrivate` 默认 False）；**`ImageItemResult` 精确 11 字段**（`clientKey`/`status`/`fileName`/`relativePath`/`mimeType`/`ext`/`byteSize`/`resourceId`/`previewUrl`/`fromCache: bool`/`error`）；**`ImageBatchResponse` 精确 3 字段（`batchId`/`items`/`summary`）** 与 `ImageBatchSummary`（`total`/`ready`/`failed`/`skipped`）；文件解析 `EmbeddedResource`（`resourceId`/`kind`/`refs`/`resolvedUrl`/`previewUrl`/`mimeType`/`byteSize`）与 `FileParseResponse`；错误体序列化结构严格为 `{error:{code,message,details,requestId}}` 四键非空（`details` 为 `{}` 非 null，`requestId` 为非空字符串）",
        ],
        out_scope=[
            "`ErrorBody` 中 `requestId` 不得声明为可空 `None`（`None` 不允许出现在线上 HTTP 错误体）",
            "日志器不得打印请求体/HTML/`data:` 内容或 `user:pass@` 凭证",
        ],
        impact_ui="无",
        impact_api="为全部 5 个后端接口提供强类型 Request/Response DTO 与统一错误体结构",
        impact_data="`Settings` 与 `schemas/` 内存 DTO",
        collab="被全部 5D 领域、服务与 API 路由依赖；字段集合与前端 `fe_types` 的 `zod` schema 一一对应。",
        impl=[
            "先用脚本从数据字典导出 `FetchRequest`/`FetchResponse`/`ImageDownloadItem`/`ImageDownloadItemResult`（11 字段）/`HealthResponse` 等接口模型的线上 alias 集合 JSON，写进 `schemas` 单测逐类比对 `model_json_schema()`/`model_fields` alias 集合，确保零差集。",
            "`forcedCharset` 允许标签含 `gb2312` 时，在 `Field`/validator 做大小写归一（小写化），把 `'gb2312'` 映射为 codec `'gb18030'` 用于解码（契约 L241：别名归一到 `gb18030`）。",
        ],
        api_ref="[api-contract.md](../../../tech/api-contract.md) 第 2.1/2.4/3/4/5 节与数据字典（`ErrorBody`/`HealthResponse`/`ImageItemResult` 等）",
        arch_ref="[tech-arch.md](../../../tech/tech-arch.md) 15.1 节 `DomainError(code, http_status, ...)` 与 15.3 节依赖注入",
        steps=[
            "实现 `core/constants.py`（含 25MB/20 并发/14M dataUri 等全部常量）与 `domain/errors.py` `DomainError`。",
            "实现 `core/config.py` `Settings` 与 `core/logging.py` `redact_url`/JSON formatter/`RotatingFileHandler`。",
            "实现 `schemas/` 全部 DTO（核对 `relativePath`/`fromCache`/`batchId`/`apiVersion`/`title` 可空与 `requestId` 非空），写 Vitest 对应物 Pytest 字段集合比对脚本与脱敏/校验单测并跑通 `ruff`/`mypy`/`pytest`。",
        ],
        input_p=ref("be_init") + " 后端环境与 `api-contract.md` v1.2",
        output_p=["`server/app/core/config.py`", "`server/app/core/constants.py`", "`server/app/core/logging.py`", "`server/app/domain/errors.py`", "`server/app/schemas/` 各 DTO 文件", "`server/tests/test_config_logging_schemas.py`"],
        target_stage="全部 5D 领域/服务/路由模块",
        verifs=[
            ("DTO 线上 alias 集合与数据字典机械比对 100% 一致（重点核对 11 字段图片项）", "必验（L1 技术）", "用脚本比对各 DTO `model_fields` 的 alias 集合与数据字典对应实体字段集合", "`ImageItemResult` 恰 11 键（含 `relativePath`、`fromCache`，无 `localPath`）、`ImageBatchResponse` 恰 3 键（含 `batchId`）、`HealthResponse` 恰 3 键（含 `apiVersion`）、`FetchResponse.title` 序列化允许 `null`；全部差集为 0", "Agent（Pytest）"),
            ("`DomainError` 保留场景化 HTTP 状态不被全局字典覆盖（`INVALID_PARAMS` 支持 400/422）", "必验（L1 技术）", "实例化 `DomainError('INVALID_PARAMS', 400, ...)` 与 `DomainError('INVALID_PARAMS', 422, ...)` 检查属性，扫描全局是否有按 code 查表覆盖逻辑", "两个实例 `http_status` 分别保留 400 与 422；代码中无按 code 强制覆盖 `http_status` 的全局映射", "Agent（Pytest + 代码扫描）"),
            ("`Settings` 边界、日志脱敏与 `ErrorBody` 非空序列化", "必验（L1 技术）", "环境变量覆盖与越界测试、`redact_url` 与日志捕获含 token query/HTML 测试、错误 dict 序列化检查", "默认值与范围符合 `dev-info`；日志不含 query token/fragment/密码/HTML；错误体恰好四键且 `requestId` 非空 `str`、`details` 为 `{}` 非 null", "Agent（Pytest）"),
        ],
        gate="在 `server/` 下 `uv run ruff check .`、`uv run mypy app`、`uv run pytest -W error::DeprecationWarning` 全部 exit 0。",
        criteria=[
            "所有 DTO 线上字段名与数据字典机械比对零差集（`relativePath`/`fromCache`/`batchId` 等齐全），`extra='forbid'` 生效。",
            "`Settings` 常量（25MB/20/14M）、脱敏日志与 `DomainError.http_status` 语义正确。",
        ],
        evid_dir="docs/test/evidence/M1/M1-5D-r1/",
        deps_keys=["be_init", "contract_fields"],
        order="URL 切片后端第 2 个任务，在 " + ref("be_init") + " 之后执行（5B 契约已在窗口前冻结）。",
        block_next="前置 T-022 未完成前不启动 / 启动第一步：实现 `constants.py` 与 `schemas/common.py`。",
        modules=["后端契约与接口装配"],
    )

    out["be_ssrf"] = make_task(
        key="be_ssrf", stage="5D", slice_label="SSRF与固定IP",
        name="SSRF URL/IP 防线与固定已验证 IP 出站传输（含全局出站并发 20）",
        scope="实现 `url_guard`、`ip_policy` 与 `pinned_http.py`（固定 IP 连接保留 SNI/Host、全局信号量 20、手动逐跳重定向、独立 client）",
        impact_short="`server/app/domain/url_guard.py`、`ip_policy.py`、`server/app/services/pinned_http.py`",
        goal="建立全后端唯一出站 HTTP 通道，防 SSRF/DNS rebinding/重定向跳内网/代理绕过与连接句柄耗尽。",
        in_scope=[
            "`domain/url_guard.py`：`validate_http_url(raw) -> ValidatedUrl`——仅 `http`/`https`（其他协议抛 `UNSUPPORTED_PROTOCOL`），显式拒绝 `userinfo`（`@` 前非空）抛 `INVALID_URL`，拒绝畸形 host/前导八进制 IP 等解析异常抛 `INVALID_URL`",
            "`domain/ip_policy.py`：`is_ip_allowed(ip_str, allow_private)` 与 `classify_blocked_ip`——IPv4-mapped IPv6 解包再判；链路本地（`169.254.0.0/16`/`fe80::/10`）、未指定（`0.0.0.0`/`::`）与组播**恒拒**；环回/私网/CGNAT 仅 `allow_private=True` 放行，其余非全局地址 `is_global` 兜底 fail-closed；返回分类标签区分可否提示开内网开关",
            "`services/pinned_http.py`：`PinnedIpNetworkBackend`（`connect_tcp` 只连本次已验证 IP，保留原 `Host` 与 TLS SNI `server_hostname`，包装 `httpcore` 连接异常）与 `SafeAsyncHTTPTransport`（直连模式下替换 `self._pool` 为 `httpcore.AsyncConnectionPool` 注入自定义 backend，局部 `# type: ignore[attr-defined]` 注释与回归测试）；`settings.trusted_proxy_url` 非空时走独立代理路径（传 `proxy` 给 `httpx.AsyncClient`，不套直连固定 IP pool，并在结果/注释标明代理出口边界变化）",
            "`safe_get_stream`：手动循环处理 `301/302/303/307/308` 重定向（`Location` `urljoin` 后每跳重新 `validate_http_url` + DNS 解析 + 全部待连接 IP `is_ip_allowed` 校验，超限 `REDIRECT_LIMIT_EXCEEDED`、跳目标被拦 `REDIRECT_SSRF_BLOCKED`、`allowPrivate` 全链一致）；`getaddrinfo` 用 `run_in_executor` 不阻塞循环；每次新建独立 `httpx.AsyncClient`（`trust_env=False`、`follow_redirects=False`）并在 `finally` 关闭（防池跨策略串线）",
            "**全局出站并发信号量 20**：模块内维护由 `Settings`/事件循环绑定或懒初始化的 `asyncio.Semaphore(OUTBOUND_GLOBAL_CONCURRENCY)`（上限 20），每次 `safe_get_stream` 发起出站请求时在信号量保护下执行（跨页面抓取与图片下载共享句柄上限保护，单批内图片并发 5 另在 image_service 控制），防止多并发批次耗尽本机 socket/句柄",
            "超时与流式上限：整条链共享 connect ≤5s 与 `time.monotonic()` 总 deadline ≤15s；按 256KB 分块流式读取累计字节达到 `max_bytes` 立即中止关闭连接抛 `PAYLOAD_TOO_LARGE`；非 2xx 抛 `UPSTREAM_HTTP_ERROR`（`details.upstreamStatus`）；`referer_retry_base` 合法 http(s) 且首次 403 时以 `Referer: baseUrl` 重试一次（同样逐跳 SSRF 且共享总 deadline）；异常包装保留机器可读错误码",
        ],
        out_scope=[
            "除 `pinned_http.py` 外任何后端模块不得新建 `httpx.AsyncClient`（静态门禁扫描强制）",
            "不携带用户 Cookie/凭证，不读取系统 `HTTP_PROXY`（`trust_env=False`）",
        ],
        impact_ui="无",
        impact_api="内部统一出站函数供 API-2 与 API-4 调用",
        impact_data="内存 DNS 解析与信号量状态（无持久化）",
        collab="上游 `domain/url_guard`/`ip_policy`（本任务内）供 `be_fetch_api` 与 `image_service_api` 唯一复用。",
        impl=[
            "信号量按运行事件循环惰性创建（模块级 `_global_semaphore: asyncio.Semaphore | None = None` 配锁，或在 app lifespan 初始化注入 `safe_get_stream` 配置，避免跨 loop 绑定异常——测试用独立 loop 时重置），确保 `asyncio.gather` 多并发请求下到同时发出的 TCP 出站连接不超过 20。",
            "全局代理环境变量 `HTTP_PROXY` 蜜罐测试验证 `trust_env=False` 下蜜罐命中次数恒为 0。",
        ],
        api_ref="[api-contract.md](../../../tech/api-contract.md) 第 3 节 SSRF/重定向/DNS/超时错误码与 2.6 节全局并发 20 约束",
        arch_ref="[tech-arch.md](../../../tech/tech-arch.md) 2.3 节 `pinned_http` 契约、[ADR-004](../../../tech/arch/ADR-004-安全出站抓取固定IP连接与内容沙箱防线.md)",
        steps=[
            "实现 `url_guard.py`/`ip_policy.py` 纯函数与参数化边界单测（进制混淆/IPv4-mapped/恒拒 CIDR 等）。",
            "实现 `pinned_http.py`（固定 IP backend、transport、全局信号量 20、直连/代理路径分离、`safe_get_stream` 重定向/deadline/流式计数/Referer 重试）。",
            "编写 Pytest（动态空闲端口本地 `uvicorn.Server` 测试站与测试 DNS 注入 fixture）迁移并扩展 51 项 spike 断言：SSRF 全向量零 TCP 到达、`allowPrivate` 单跳开关与重定向内网拦截、>5 跳拒绝、自签测试证书（本机 openssl 在 tmp_path 生成或测试向量）验证固定 IP 保留 SNI/Host、先开后关 `allowPrivate` 无 keep-alive 串线、`HTTP_PROXY` 蜜罐 0 命中、并发 30 个请求时瞬时出站 TCP 连接峰值 ≤20、超时 ≤15s 与超字节立即中止；跑通 `ruff`/`mypy`/`pytest`。",
        ],
        input_p=ref("be_config_dto") + " `Settings`/`DomainError`/常量",
        output_p=["`server/app/domain/url_guard.py`", "`server/app/domain/ip_policy.py`", "`server/app/services/pinned_http.py`", "`server/tests/test_url_guard_ip_policy.py`", "`server/tests/test_pinned_http_security.py`"],
        target_stage="URL 抓取服务与图片下载服务唯一出站通道",
        verifs=[
            ("SSRF 全向量在页面/通用通道上 fail-closed 且零 TCP 到达（P0-1 用例 2/3/5 底层）", "必验（L1 技术）", "运行参数化安全测试（环回 v4/v6、私网、CGNAT、链路本地开关恒拒、未指定、组播、IPv4-mapped、十进制/十六进制/短写/八进制混淆、userinfo、多 A 含私网、`file:`/`ftp:` 等）", "全部被对应错误码拒绝，本地蜜罐接收到的未授权连接数恒为 0", "Agent（Pytest）"),
            ("固定已验证 IP 连接保留 Host/SNI、逐跳重定向与独立 client 无池串线", "必验（L1 技术）", "本地 HTTPS/HTTP 测试服务配合测试 DNS 解析与自签测试证书实测域名请求与重定向", "`allowPrivate=true` 可连回环测试站且服务端收到原 `Host` 与 SNI；跳内网报 `REDIRECT_SSRF_BLOCKED`、超 5 跳报 `REDIRECT_LIMIT_EXCEEDED`；先开后关同 URL 第二次仍拦截；`HTTP_PROXY` 蜜罐 0 到达", "Agent（Pytest）"),
            ("全局出站信号量 20、流式上限与总超时生效且全后端仅此一处建 client", "必验（L1 技术）", "并发发起 30 个慢响应请求测服务端同时活跃连接峰值；超 10MB 与慢滴漏测试；`rg` 扫描 `AsyncClient`", "并发瞬时活跃连接峰值 ≤20；超字节立即中止 `PAYLOAD_TOO_LARGE`、超时 ≤15s `UPSTREAM_TIMEOUT`；除 `pinned_http.py` 外 0 处 `httpx.AsyncClient`", "Agent（Pytest + 扫描脚本）"),
        ],
        gate="在 `server/` 下 `ruff`、`mypy app`、`pytest -W error::DeprecationWarning` 全部 exit 0。",
        criteria=[
            "SSRF/固定 IP/SNI/Host/独立 client 安全断言全部通过，且有全局出站信号量 20 并发峰值实测证据。",
            "超时（15s）与流式字节上限硬中止生效，代理路径与直连固定 IP 路径不混用。",
        ],
        evid_dir="docs/test/evidence/M1/M1-5D-r1/",
        deps_keys=["be_config_dto"],
        order="URL 切片后端第 3 个任务，在 " + ref("be_config_dto") + " 之后执行。",
        block_next="前置 T-023 未完成前不启动 / 启动第一步：实现 `url_guard.py`/`ip_policy.py` 参数化纯单测。",
        modules=["后端安全出站"],
        common_v="全部真实 TCP 测试使用 `127.0.0.1` 动态空闲端口临时服务（`server.should_exit=True` 并 await 收尾），绝不触碰 5180/18080/5173/8000；测试证书在 `tmp_path` 生成不入库。",
    )

    out["be_fetch_api"] = make_task(
        key="be_fetch_api", stage="5D", slice_label="URL抓取接口",
        name="编码嗅探 `charset_sniff`、URL 抓取服务 `fetch_service` 与 API-2 `/fetch`",
        scope="实现契约 6 级编码嗅探、`fetch_webpage` 编排（Content-Type/SPA 空壳/精确 `WarningItem.code`）与 API-2 路由及统一异常处理",
        impact_short="`server/app/domain/charset_sniff.py`、`services/fetch_service.py`、`api/errors.py`、`api/fetch.py`、`api/router.py`、`main.py`（最小装配）",
        goal="打通后端 URL 安全抓取接口 API-2，返回字段与 `WarningItem` 9 枚举严格符合契约的 UTF-8 HTML 响应。",
        in_scope=[
            "`domain/charset_sniff.py` 按契约 L271–277 精确 6 级顺序实现 `decode_html(raw, header_content_type=None, forced_charset=None)`：① 手动 `forcedCharset`（大小写不敏感，允许 `'utf-8'/'gbk'/'gb18030'/'big5'`，**`'gb2312'` 作为别名归一到 `'gb18030'`**；`'gbk'` 用 `'gb18030'` 解码，严格解码失败抛 `ENCODING_DECODE_FAILED` 422）；② BOM：UTF-8 BOM 用 **`utf-8-sig`** 去 BOM，UTF-16 LE/BE（`FF FE`/`FE FF`）用 **`utf-16`** 解码；③ 前 4096 字节 ASCII 扫描 `<meta>` charset：合法则严格尝试，**若与 HTTP `charset` 冲突且按 meta 严格解码失败则回退 HTTP charset，并在结果标记 `metaCharsetMismatch`（`used`/`declared`）供 service 产出 `META_CHARSET_MISMATCH` 警告**；④ HTTP `Content-Type` 的 `charset=` 参数（codec 合法时严格尝试）；⑤ 依次严格尝试 `utf-8` → `gb18030` → `big5`（`errors='strict'`）；⑥ `charset_normalizer.from_bytes(raw).best()` 兜底解码并标记统计探测兜底（附警告），完全失败报 `422 ENCODING_DECODE_FAILED`。返回 `DecodedHtml(text, charset, charsetMode 元信息)`，`charset` 为实际解码规范名（如 `forcedCharset='gbk'` 时返回 `'gb18030'`）",
            "`services/fetch_service.py`：调 `safe_get_stream`（桌面 UA，`max_bytes` 10MB，`allow_private=req.allow_private`）；`Content-Type` 主类型为 `text/html` 或 `application/xhtml+xml` 接受；缺失时读前 512 字节嗅探 `<!doctype html`/`<html`；非 HTML 抛 `NON_HTML_RESPONSE`（502）；调用 `decode_html`；`baseUrl = finalUrl`（最终落地 URL），`sourceType='url'`，**`title` 从 `<title>` 提取去空白（无标题或空标题为 `None` 即 JSON `null`，绝不填空字符串）**",
            "`WarningItem` 警告严格使用契约 9 个合法 `code`：发生重定向产 `REDIRECTED`（`details.redirectCount`/`details.finalUrl`）；检测到非 UTF-8 已归一产 `NON_UTF8_CONVERTED`（`details.charset`）；手动指定编码生效产 `CHARSET_FORCED`（`details.charset`）；meta 与 header/BOM 冲突产 `META_CHARSET_MISMATCH`（`details.used`/`details.declared`）；疑似 JS 空壳按契约 L266 严格条件（原始 HTML 可见文本去空白 <80 字且无正文图片/表格特征且 `<script>` 节点数 ≥5）产 `LIKELY_SPA_SHELL`（提示用浏览器另存导入）；无其他自创 code",
            "`api/errors.py`：注册 `DomainError` 处理器——**严格使用 `err.http_status`** 返回 `{error:{code,message,details: err.details or {}, requestId}}`（`requestId` 取当前 ContextVar 非空字符串，无则生成 32 hex 并写入）；`RequestValidationError` → **422 `INVALID_PARAMS`**（`details.issues`）；`StarletteHTTPException` 转统一 JSON 错误体；未知 `Exception` → **500 `INTERNAL_ERROR`**（记服务端错误日志不泄露堆栈）",
            "`api/fetch.py`（`POST /api/v1/fetch` 薄路由 `response_model=FetchResponse`）、`api/router.py`（聚合 `/api/v1` 前缀先挂 fetch）与最小 `main.py`（`FastAPI` 实例注册上述异常处理器与路由；预留 `app.state.temp_store` 初始化和 `get_temp_store` 依赖接口或留待 `app_assembly` 完整补齐，保证本任务 ASGI 测试可独立运行）",
        ],
        out_scope=[
            "后端不做 HTML 正文清洗或 Turndown（原样 UTF-8 返回保留脚本供前端沙箱处理）",
            "不记录 URL query 原文或 HTML 正文到日志",
        ],
        impact_ui="无",
        impact_api="`POST /api/v1/fetch`（API-2）与统一错误 JSON 封装",
        impact_data="请求级内存处理（不建持久缓存）",
        collab="供 " + ref("url_early_check") + " 中前端 `httpAdapter` 直接调用验证，并在步骤 6 正式整合。",
        impl=[
            "`gb2312` 别名在手动指定编码分支处理：若传入 `'gb2312'` 按 `'gb18030'` 严格解码并返回规范名 `'gb18030'`。",
            "`title` 用 HTML 正则/DOM 提取 `<title>` 内容 `.strip()`，结果为空字符串时赋 `None`，确保线上 JSON 为 `null`。",
        ],
        api_ref="[api-contract.md](../../../tech/api-contract.md) 5.3 节（API-2 全部规则与 `WarningItem` 9 code）、第 3 节错误码与数据字典",
        arch_ref="[tech-arch.md](../../../tech/tech-arch.md) 2.3 节 `charset_sniff`/`fetch_service` 签名与 2.4 节编码归属",
        steps=[
            "实现 `charset_sniff.py` 6 级嗅探与 meta/header 冲突标记并写纯单测（GBK 无声明、`gbk`→`gb18030` 返回、`gb2312` 别名、UTF-8/UTF-16 BOM、`META_CHARSET_MISMATCH` 回退、错误强制编码失败）。",
            "实现 `fetch_service.py` 与 5 类精确 `WarningItem.code` 生成（核对每个 code 属于数据字典 9 枚举集合）。",
            "实现 `api/errors.py` 全部异常处理器、`api/fetch.py`、`api/router.py` 与最小 `main.py`，写 Pytest ASGI 测试（`httpx.ASGITransport` + 本地动态测试站/monkeypatch 受控出站）覆盖 P0-1 用例 2–6 后端断言、camelCase 键名、`title: null`、SPA 空壳 4 要素条件与错误体四键非空。",
        ],
        input_p=ref("be_ssrf") + " `safe_get_stream` 与 " + ref("be_config_dto") + " DTO",
        output_p=["`server/app/domain/charset_sniff.py`", "`server/app/services/fetch_service.py`", "`server/app/api/errors.py`", "`server/app/api/fetch.py`", "`server/app/api/router.py`", "`server/app/main.py`（最小装配）", "`server/tests/test_charset_sniff.py`", "`server/tests/test_fetch_api.py`"],
        target_stage="URL 切片早期真实链路验证与步骤 6 整合",
        verifs=[
            ("6 级编码顺序、`gb2312` 别名、UTF-16 BOM 与 `META_CHARSET_MISMATCH` 警告正确（P0-1 用例 4）", "必验（L1 技术）", "运行编码单测与 API 测试：无声明 GBK、meta `gb2312`、UTF-16 LE BOM、meta 与 header 冲突且 meta 解码失败回退 header、手动 `gbk`/`gb2312` 与错误手动 UTF-8", "中文无乱码；`gbk`/`gb2312` 实际用 `gb18030` 解码且 `charset` 如实为 `'gb18030'`；冲突回退时 `warnings` 含 `code='META_CHARSET_MISMATCH'`（`details.used`/`declared` 正确）；非 UTF-8 有 `NON_UTF8_CONVERTED`、手动指定有 `CHARSET_FORCED`；强制编码失败返回 422 `ENCODING_DECODE_FAILED`", "Agent（Pytest）"),
            ("API-2 camelCase 契约、无标题 `title=null`、SPA 空壳精确条件与 `WarningItem.code` 白名单", "必验（L1 技术）", "打 `/api/v1/fetch` 测试正常文章、无 title HTML、SPA 空壳（<80 字、无图表、≥5 script）、误报对照（<80 字但 script 仅 2 个）", "响应键名全 camelCase，`title` 无标题时严格 JSON `null` 非 `''`；SPA 空壳精确命中 `LIKELY_SPA_SHELL`（对照不误报）；所有 `warnings[].code` 都属于契约 9 个合法枚举", "Agent（Pytest ASGI）"),
            ("上游非 2xx、非 HTML、超限、SSRF/重定向错误映射及错误体 `requestId` 非空", "必验（L1 技术）", "请求 403 上游、PDF、>10MB 流、内网回环（默认关开关）与超 5 跳重定向端点", "分别返回 `UPSTREAM_HTTP_ERROR`（`details.upstreamStatus=403`）/502、`NON_HTML_RESPONSE`/502、`PAYLOAD_TOO_LARGE`/413、`SSRF_BLOCKED`/403、`REDIRECT_LIMIT_EXCEEDED`/502；所有错误响应 `error` 严格四键、`requestId` 非空 string 且 `details` 非 null", "Agent（Pytest）"),
        ],
        gate="在 `server/` 下 `ruff`、`mypy app`、`pytest -W error::DeprecationWarning` 全部 exit 0。",
        criteria=[
            "编码 6 级顺序与 `gb2312` 别名/UTF-16/`META_CHARSET_MISMATCH` 全部实现并测试通过。",
            "API-2 线上字段与 `WarningItem` 9 code 严格受契约约束，`title` 无值为 `null`，错误体四键非空且 HTTP 状态来自 `DomainError.http_status`。",
        ],
        evid_dir="docs/test/evidence/M1/M1-5D-r1/",
        deps_keys=["be_ssrf"],
        order="URL 切片后端第 4 个任务，在 " + ref("be_ssrf") + " 之后执行；完成后后端 API-1/2 已具备进入真实联调的条件（健康接口在 " + ref("url_early_check") + " 前补齐最小可用或随本任务挂载）。",
        block_next="前置 T-024 未完成前不启动 / 启动第一步：实现 `charset_sniff.py` 6 级顺序单测。",
        modules=["后端安全出站", "后端文件与编码解析", "后端契约与接口装配"],
    )
    # 为早期真实链路验证准备好 API-1 /health：在本任务范围内一并挂载最小 health 路由（后续 app_assembly 正式完善版复用同一路由文件）
    out["be_fetch_api"]["in_scope"].append("同时实现 `api/health.py` 提供 `GET /api/v1/health` 最小正式版（返回精确 `HealthResponse`：`status='ok'`、`version` 读取 `pyproject.toml` 项目版本（如 `'0.1.0'`）、`apiVersion='v1'`，纯内存 ≤200ms 无外网请求），挂入 `/api/v1` 聚合器供前端健康徽标联调使用（后续 `app_assembly` 统一装配中间件头与 lifespan 时复用该路由）。")
    out["be_fetch_api"]["output_p"].append("`server/app/api/health.py`")

    out["url_early_check"] = make_task(
        key="url_early_check", stage="5D", slice_label="URL真实链路早期验证",
        name="URL 主链路早期真实链路验证（业务切片开发期验证检查点）",
        scope="在真实后端 `18080` 与真实前端 `5180`（默认 `httpAdapter`）联跑 URL→流水线→左右对比→异常/降级链路，提前暴露真实网页去噪与接口问题并修复回归",
        impact_short="跨模块 URL 最小链路（前端 T-007～T-021 产物 + 后端 T-022～T-025 产物联合运行与证据）",
        goal="依据 `22-stage-gates.md`「业务切片的真实链路验证」在大量非 URL 功能开发前跑通 URL 切片真实链路，前置验证第一重点风险并留下开发期证据。",
        in_scope=[
            "环境启动与核验：启动后端 `uvicorn app.main:app --host 127.0.0.1 --port 18080`（先查端口占用归属）与前端 `pnpm --dir web dev`（`127.0.0.1:5180` `strictPort`）；用 PowerShell 核实两端口监听 PID 为本流程进程，前端页面默认使用 `httpAdapter`（Network 确认请求发向 `/api/v1/fetch` 与 `/api/v1/health` 而非 Mock 静态数据）",
            "URL 主链路真实联通验证（Chrome DevTools MCP `isolatedContext` 无痕隔离环境）：① 打开 `http://127.0.0.1:5180` 健康徽标在 2s 内变绿；② 内网开关开启抓取本机可控 HTTP 测试文章站（含侧栏广告、相对链接 `./doc` 与相对图片 `/img/a.png`、表格、代码块）验证后端 200、前端自动完成 Step 0–8 + Turndown，左预览展示内容、右 Markdown 正文完整无重复且链接解析为目标站绝对 URL（绝不含 `localhost`/`127.0.0.1:5180` 污染）；③ 选取 2～3 个公开无需登录的技术博客/文档 URL 做真实静态抓取（低频单次访问），人工对照浏览器原页面核查核心段落/标题/代码是否“不缺失、不重复”，记录三档模式基础切换差异与真实网页结构暴露的规则边界问题",
            "异常与降级路径早期验证：内网开关关闭抓 `http://127.0.0.1` 测试站验证返回 `SSRF_BLOCKED` 安全提示且不清空上次成功 Markdown（本地测试服务连接计数为 0）；目标返回 `application/pdf` 或 HTTP 403 验证对应错误提示且保留上次结果；抓取慢响应点击“取消”验证请求中止恢复输入；停止后端进程验证健康徽标变红（5s 周期或点按立即重检）与使用简洁粘贴框转换 HTML 不依赖后端仍正常出 Markdown（P0-3 用例 2 核心机制早期验证），随后重启后端恢复绿点",
            "问题闭环与开发期证据留存：早期验证暴露的前端流水线/渲染/控制器或后端抓取/编码缺陷，在授权范围内定位修复并跑受影响单测+重跑本链路；若暴露必须改变已冻结 `api-contract` 字段或核心架构/PRD 范围的问题，暂停并按门控上报用户而不擅改契约。全部原始结果、截图、Network 摘要与前后端日志摘要归档至持久目录 `docs/test/evidence/M1/url-slice-early-check/`（日志用 `.txt`/`.json` 后缀）",
        ],
        out_scope=[
            "**本任务只是开发期业务切片真实链路验证检查点，不代表 5C 或 5D 整阶段验收通过，不授予进入正式步骤 6 的资格**（正式步骤 6 仍须 5C 与 5D 整阶段均验收通过后进入）",
            "本窗口期 5C 与 5D 在 `project-progress.md` 均保持 `进行中 + 未提交`；不合并 5C/5D 验收，不跳过用户验收门控",
            "不为本验证在页面临时改回硬编码 Mock 数据冒充真实联通",
        ],
        impact_ui="已组装的最小工作台壳（不新增复杂 UI 组件，仅修复验证中发现的局部缺陷）",
        impact_api="真实 `/api/v1/health` 与 `/api/v1/fetch`（开发代理 `5180` 与直连/同源核对）",
        impact_data="开发期验证证据 JSON/截图/文本记录（持久归档，非用户业务数据）",
        collab="组合前端 URL 最小闭环（" + ref("url_shell_ui") + " 及其上游全部模块）与后端 URL 接口（" + ref("be_fetch_api") + "）→ 输出验证报告 → 通过后回到 5C 补齐剩余任务（`export_core` 等）。",
        impl=[
            "公开网页对照采用人工记录表（样本 URL、HTTP 状态、核心段落目测核对命中情况、非预期重复块目测/脚本计数），结论写入 JSON 报告不事后修改数据美化。",
            "开发期修复若改动了已完成的 T-007～T-025 模块代码，复跑该模块原 Vitest/Pytest 确保原任务验收结论不被破坏。",
        ],
        api_ref="[api-contract.md](../../../tech/api-contract.md) 5.2/5.3 节与第 3 节错误码（真实报文核对）",
        arch_ref="[tech-arch.md](../../../tech/tech-arch.md) 2.5 节链路 A；`22-stage-gates.md`「业务切片的真实链路验证」规则",
        steps=[
            "检查 5180/18080 端口占用归属后启动前后端开发服务，确认 Network 中请求为真实 `/api/v1/*` 接口。",
            "在 Chrome DevTools MCP `isolatedContext` 执行内网测试文章抓取、公开技术文章抓取（1～3 篇）与三档切换核对，记录去噪召回与重复情况截图和 DOM/Markdown 指标。",
            "执行 SSRF 拦截、PDF/403 保留旧结果、慢请求取消、停后端红点与离线粘贴降级、重启后端恢复绿点测试。",
            "对发现的缺陷修复并重跑关联单测与本链路，将全套证据保存到 `docs/test/evidence/M1/url-slice-early-check/`（含汇总 `summary.json`），并在进度记录中写明“URL 切片早期真实链路验证已完成（开发期检查点）”。",
        ],
        input_p=ref("url_shell_ui") + " 前端 URL 最小壳与 " + ref("be_fetch_api") + " 后端 API-2/health 均已通过各自任务级测试",
        output_p=["`docs/test/evidence/M1/url-slice-early-check/`（截图、`summary.json`、请求摘要与复验记录）"],
        target_stage="开发期继续补齐 5C 剩余任务（`export_core` 起）→ 5C 整阶段验收 → 5D 剩余任务 → 5D 整阶段验收 → 正式步骤 6",
        verifs=[
            ("真实后端 URL 抓取到前端去噪 Markdown 端到端打通且地址无污染", "必验（L2 功能，开发期检查点）", "在 `http://127.0.0.1:5180` 隔离 Chrome 输入本机测试文章 URL（开内网开关）与公开文章 URL 并触发解析，读取 Network 与右栏 Markdown", "Network 请求真实发往 `/api/v1/fetch` 返回 200；右栏 Markdown 与左预览自动更新，正文完整无重复块，相对链接/图片解析为目标站绝对地址且不含 localhost；1～3 篇公开页核心段落人工核对结果如实记录", "Agent（Chrome DevTools MCP 无痕隔离实测）"),
            ("早期异常/安全/离线降级链路表现符合预期（内网拦截/PDF/403/取消/后端离线粘贴）", "必验（L2 功能，开发期检查点）", "依次执行内网默认拦截、PDF/403、慢响应取消、停后端与粘贴 HTML 转换再重启后端", "内网默认拦截无目标 TCP 到达且保留上次结果；PDF/403 提示准确不清空结果；取消终止请求恢复输入；后端停时健康变红但粘贴 HTML 正常出 Markdown；重启后恢复绿点", "Agent（Chrome + 后端测试站计数）"),
            ("暴露问题完成回归且未将开发期验证冒充阶段验收", "必验（L1 门控）", "核对进度文件 5C/5D 行状态与归档证据目录", "本任务执行期间及完成后 5C、5D 均保持 `进行中 + 未提交`（未提前标 `待验收` 或 `已完成`）；验证证据完整保存于 `docs/test/evidence/M1/url-slice-early-check/`", "Agent（进度核对脚本）"),
        ],
        gate="前后端既有单测与静态检查全绿；本任务全部真实链路断言通过，公开页对照结果如实记录。",
        criteria=[
            "首次真实 URL 端到端验证在大量非 URL 任务之前完成（大幅早于原计划的步骤 6），证据持久归档。",
            "所有暴露的阻断性问题已修复回归（或按门控上报用户），5C/5D 未提前提交整阶段验收。",
        ],
        evid_dir="docs/test/evidence/M1/url-slice-early-check/",
        deps_keys=["url_shell_ui", "be_fetch_api"],
        order=(
            "URL 切片开发窗口收口任务：在前端 T-007～T-021（" + ref("url_shell_ui") + " 前）与后端 T-022～T-025（" + ref("be_fetch_api") + " 前）均完成后单 Agent 串行执行。"
            "执行期间及完成后 5C、5D 在 progress 中**均保持 `进行中 + 未提交`**；本任务完成后回到 5C 继续执行剩余任务，先完成并整阶段验收 5C，再完成并整阶段验收 5D。"
        ),
        block_next="前置前端 URL 最小壳或后端 API-2 未完成前不启动 / 启动第一步：检查 5180/18080 端口并启动前后端开发服务。",
        modules=["测试与基准资产", "核心转换流水线", "后端安全出站"],
        clues=["2026-12-24 待验证线索：真实公开博客在纯 httpx 静态抓取下的正文完整性（是否存在强制 JS 壳或反爬 403 比例）；验证方式：本任务实测 1～3 个公开页并在 `summary.json` 记录真实状态码、警告命中与内容完整度，用于校准后续 5C/5D 剩余工作的去噪细节优先级。"],
    )

    # 27-32: 5C 剩余 6 个任务（5C 全部完成后再提交 5C 整阶段验收）
    out["export_core"] = make_task(
        key="export_core", stage="5C", slice_label="导出核心",
        name="导出器核心 `core/export`（存活终检/ZIP/单 HTML/目录直写/完整 ExportArtifact）",
        scope="实现文件名清洗、存活终检（引用与文件严格集合相等）、`.md`/ZIP/单 HTML/目录直写与完整 `ExportArtifact.imageSummary` 5 键统计",
        impact_short="`web/src/core/export/`（fileName/liveness/exportMarkdown/exportZip/exportHtml/folderWrite/index）",
        goal="交付独立的导出核心纯用例模块，保证零本地死链、无脚本、UTF-8 无 BOM LF 与手改原文不被修改。",
        in_scope=[
            "`fileName.ts`：`sanitizeFileBaseName(raw)` 清洗 Windows 非法字符（反斜杠、斜杠、冒号、星号、问号、双引号、尖括号、竖线）与控制字符、去首尾空格和点、主体截断 ≤80 字符、空回退 `'web2md-export'`",
            "`liveness.ts` 存活终检（严格按契约 5.6 第 440–444 行）：对导出副本 Markdown 中所有 `images/...` 图片语法节点（跳过代码块）查找对应 `ImageAsset`（`localPath` 匹配）：① 用 `io.fetchResourceBytes(asset)`（内部 `fetch(previewUrl, { cache: 'no-store' })`）**实拉字节**并校验字节非空且非 HTML 头，**绝不因内存 `status=ready` 跳过网络校验**，直接使用本次实拉字节入包消除 TOCTOU 竞态；② 404/失败时用 `asset.originalUrl`（合法 http(s) 时）或可用 `sourceRef` 源调 `io.downloadImageItems` 重下一次，重下成功若返回新 `fileName`/`relativePath` 则同步在导出副本更新图片 token 并把新字节写入对应文件名；③ 重下仍失败在**导出副本**替换为合法 `originalUrl`，若无合法在线源则移除该失效图片语法并计入 **`removed`**（绝不改右栏原文）；维护 `exportImageMap`（最终文件名 → 字节）并在写入前硬断言：**导出副本 Markdown 的所有 `images/...` 引用集合与待打包图片文件键集合严格相等（无死引用也无未引用冗余）且每个字节 >0 魔数通过**",
            "`exportMarkdown.ts`：规范为全 LF、UTF-8 无 BOM 的 Blob/`Uint8Array`（`text/markdown;charset=utf-8`）与 `triggerBlobDownload(blob, fileName)`（`<a download>` 触发后延迟约 1s `URL.revokeObjectURL`）",
            "`exportZip.ts`：`fflate.zipSync` 打包 `<安全标题>.md` + `images/<file>`，返回 `Uint8Array`（条目无 `..`/绝对路径）",
            "`exportHtml.ts`：`buildStandaloneHtml` 剥离 Frontmatter 后渲染（复用 `renderMarkdownToSafeHtml` 与 `W2M_PREVIEW_CSS`/`W2M_HTML_CSS_VERSION`），`<title>` 优先 Frontmatter 非空 `title` 否则来源标题（转义），含完整 doctype/`html lang='zh-CN'`/meta charset/viewport/纯内联 `<style>`；图片策略：`local` 自动内嵌 ready 图（受单张 ≤5MB、总 ≤50MB 解码字节上限约束，超限或失败回退 `originalUrl`），`online` 按参数 `inlineImages` 保留链接或经 `io` 尽力 Base64 内嵌；返回对象含 `html` 与符合契约的 **`imageSummary`（严格 5 键：`localReady`、`embedded`、`keptOnline`、`removed`、`inlinedBytes`）**，同时组装完整 `ExportArtifact` 元信息字段（`format`/`fileName`/`encoding: 'UTF-8'`/`bom: false`/`lineEnding: 'LF'`/`cssVersion`/`imageMode`/`byteSize`/`imageSummary`）；输出前 DOMParser 硬断言无 `<script>`、无 `on*`、无 `<h2>title:` 泄漏、无任何 `src='images/`/`href='images/`",
            "`folderWrite.ts`：`supportsDirectoryPicker()` 检测 `window.showDirectoryPicker`；`writeToDirectory(handle, bundle, confirmOverwrite)` 写 `<标题>.md` 与 `images/`（仅 local 模式），同名文件 `await confirmOverwrite()` 为 false 时不覆写",
            "`index.ts` 导出 `prepareExportBundle(input, io)` 与各构建/触发函数（`ExportIo` 只定义接口：`fetchResourceBytes` 与 `downloadImageItems` 注入，本任务不直接依赖 React，网络 IO 在测试注入 Mock、在 UI/整合任务绑定真实 API）",
        ],
        out_scope=[
            "不改右栏编辑器 `markdown` 原文（所有回退/移除只发生在导出副本）",
            "不实现 `prefs.ts`（已在 " + ref("reducer_prefs") + " 独立交付）；单 HTML 绝不残留 `images/` 相对路径",
        ],
        impact_ui="无（UI 弹窗在后续组件任务调用）",
        impact_api="通过注入的 `ExportIo` 消费 API-5 与 API-4（契约字段 `relativePath`/`resourceId`/`previewUrl`）",
        impact_data="Blob/`Uint8Array` 产物与 `ExportArtifact` 元数据对象",
        collab="被导出确认弹窗与 controller 导出方法调用；`liveness` 与 `buildStandaloneHtml` 直接复用 `meta_images` 词法函数与 `render_mod` 渲染/CSS。",
        impl=[
            "Base64 编码在浏览器用 0x8000 字节分块 `btoa` 防栈溢出（Node 测试环境兼容 Buffer）。",
            "所有摘要计数键名只用契约 5 键（`localReady`/`embedded`/`keptOnline`/`removed`/`inlinedBytes`），不使用任何契约外自造键。",
        ],
        api_ref="[api-contract.md](../../../tech/api-contract.md) 5.6 节 L440–444（存活终检精确步骤与集合断言）与数据字典 `ExportArtifact`（L599–607）",
        arch_ref="[tech-arch.md](../../../tech/tech-arch.md) 6.2/6.3 节导出规则与单 HTML 模板（5.4 节）",
        steps=[
            "实现 `fileName.ts`、`exportMarkdown.ts` 与 `liveness.ts`（Mock `ExportIo` 注入编写过期/重下/新文件名同步/移除分支单测）。",
            "实现 `exportZip.ts` 与 `exportHtml.ts`（内嵌上限、5 键 `imageSummary` 与完整 `ExportArtifact` 组装、输出前 DOM 安全硬断言）。",
            "实现 `folderWrite.ts`（覆盖确认）与 `index.ts` 汇总。",
            "编写 Vitest 覆盖 P0-7 用例 1～10（ZIP 用 `fflate.unzipSync` 独立解压核对每个 `images/` 引用存在且非空、单 HTML 独立 DOMParser 检查 0 script/0 `images/` 引用、用例 9 模拟缓存过期 2 重下成功+1 失败回退在线与 `removed` 计数正确、摘要键严格等于 5 键）。",
        ],
        input_p=ref("meta_images") + " 词法映射与 " + ref("render_mod") + " 渲染/CSS；`fflate`",
        output_p=["`web/src/core/export/fileName.ts`", "`web/src/core/export/liveness.ts`", "`web/src/core/export/exportMarkdown.ts`", "`web/src/core/export/exportZip.ts`", "`web/src/core/export/exportHtml.ts`", "`web/src/core/export/folderWrite.ts`", "`web/src/core/export/index.ts`", "`web/src/core/export/export.test.ts`"],
        target_stage="导出确认 UI 组件与步骤 6 真实 IO 绑定",
        verifs=[
            ("`imageSummary` 严格 5 键且 `ExportArtifact` 9 字段齐全（L599–607）", "必验（L1 技术）", "运行导出函数检查返回对象键集合", "`imageSummary` 恰为 `localReady`/`embedded`/`keptOnline`/`removed`/`inlinedBytes`（无任何契约外自造键），各为非负整数且与实际产物一致；`ExportArtifact` 恰 9 键", "Agent（Vitest）"),
            ("存活终检与引用/文件集合严格相等保证零死链且不改右栏原文（P0-7 用例 2/9/10）", "必验（L1 技术）", "Mock `ExportIo` 模拟内存 ready 但 API-5 404、重下成功返回新文件名与重下失败三种情形后导出 ZIP 解压核对", "即使内存 `status=ready` 也真实调用了 `fetchResourceBytes`；重下新文件名时导出副本 `.md` 引用同步更新；无在线源项被移除并计入 `removed`；所有残留 `images/` 引用 100% 有非空对应文件；原输入 `markdown` 字符串不变", "Agent（Vitest + `fflate` 解压）"),
            ("`.md`/目录直写/单 HTML 编码、无脚本与内嵌上限规则（P0-7 用例 1/3/4/5/6）", "必验（L1 技术）", "测试 BOM/LF、文件名清洗、Mock 目录句柄覆盖取消/确认、单 HTML local 与 online 内嵌策略及超 5MB/50MB 边界", "无 BOM 全 LF；文件名合法；取消覆盖不写文件；单 HTML 无 script/on*/`images/` 残留，内嵌计数与 `embedded`/`keptOnline` 匹配", "Agent（Vitest + DOMParser）"),
        ],
        gate="`tsc --noEmit`、`eslint .`、`vitest run` 全部 exit 0。",
        criteria=[
            "导出模块独立可测，`ExportIo` 接口解耦网络，存活终检严格按 API-5 实拉→API-4 重下→副本回退/移除执行。",
            "`ExportArtifact` 9 字段与 `imageSummary` 5 键完全符合数据字典，三种文件通道零本地死链零脚本。",
        ],
        evid_dir="docs/test/evidence/M1/M1-5C-r1/",
        deps_keys=["meta_images", "render_mod", "url_early_check"],
        order="开发期 URL 早期真实链路验证完成后回到 5C 的第 1 个剩余任务（需 `url_early_check` 已通过，保证核心 URL 链路已验证再叠加导出）。",
        block_next="前置 URL 早期验证未完成前不启动 / 启动第一步：实现 `fileName.ts` 与 `liveness.ts` Mock IO 测试。",
        modules=["导出与元数据"],
    )

    out["ui_inputs_toolbar"] = make_task(
        key="ui_inputs_toolbar", stage="5C", slice_label="输入与参数工具栏",
        name="完整输入区、配置工具栏与高级设置抽屉视图组件",
        scope="实现三输入分段容器与文件/粘贴面板、完整配置工具栏（图片模式/三档/锁定/出处/导出组）与覆盖全量字段的高级设置抽屉",
        impact_short="`web/src/components/input/`（InputSection/FileInputPanel/PasteInputPanel）、`components/toolbar/`（ConfigToolbar/AdvancedDrawer）",
        goal="交付纯受控输入与参数控制视图组件集（只反映 props 与触发回调），明确绑定全部持久化设置键。",
        in_scope=[
            "`input/InputSection.tsx`：三输入分段 `URL 链接`（默认）/`网页文件`/`粘贴 HTML`（Radix RadioGroup，单行不换行、选中态字重+底色+边框）；整合已有 `UrlInputPanel`（回调保持兼容）与后端离线禁用态",
            "`input/FileInputPanel.tsx`：拖拽 `dragenter`/`leave`/`over`/`drop` 计数器防闪烁与全页拖拽遮罩“松开以解析网页文件”、点击文件选择、多文件拖入取首个合法文件并提示“当前版本一次处理一个文件”、扩展名/20MB 大小预检、编码下拉（含 `gb2312` 选项标签映射）、已加载文件卡片（文件名/大小/检测编码/来源类型标签/移除或更换）与浏览器另存指引折叠区（供 `switch-to-file` 自动展开）",
            "`input/PasteInputPanel.tsx`：完整多行输入、“转换”与“清空”按钮、可选“基准 URL（用于补全相对链接）”输入与 `PLAIN_TEXT_PASTE` 纯文本确认选项",
            "`toolbar/ConfigToolbar.tsx`：左来源摘要/标题与字数；中部 `在线链接`/`本地下载` 分段 + 问号说明 Popover + `local` 时进度胶囊（`正在下载 X/Y`/`图片 X/Y`/`N 项失败`）+ 取消按钮 + 明细入口；右侧三档 `智能正文`/`全文去噪`/`原始全文` 与简短可见说明 + `已锁定选取：<选择器摘要> ×` 徽标 + 出处样式下拉（`frontmatter`/`quote`/`none`）+ `高级设置` 按钮 + 导出主按钮（online `导出 .md` / local `导出离线包 .zip`）+ 次按钮（`导出 .html`、按 `supportsDirectoryPicker()` 显隐的 `保存到本地文件夹`）+ `复制 Markdown`",
            "`toolbar/AdvancedDrawer.tsx`：右侧抽屉表单居中限宽 **≤560px**，顶部“恢复默认安全预设”与实时应用/重算指示，分组折叠覆盖数据字典全部可持久化设置项：**预设选择 `preset`（`default-gfm`/`concise`/`custom`）**、Turndown 参数（`headingStyle`/`bulletListMarker`/`codeBlockStyle`（带缩进不支持语言提示）/`emDelimiter`/`strongDelimiter`/`linkStyle`/`linkReferenceStyle`（仅 `linkStyle='referenced'` 时可用）/`hr`）、GFM 三开关（`tables`/`strikethrough`/`taskListItems`）、内容与媒体开关（`keepImages`/`removeEmptyLinks`/`keepMediaPlaceholders`/`keepAllTabs`）、**自动去噪两开关（明确绑定 `denoiseHiddenFloat`（悬浮与挂件过滤及短无障碍标签清理，注明不影响隐藏副本清理底线）与 `denoiseFeatureDensity`（分词特征与链接密度去噪））**、四个正确性开关（`keepMathLatex`（关闭提示公式可能显示纯文本）/`smartCodeBlock`/`tableSafety`/`stripZeroWidth`）与手输 CSS 列表输入（`customCssSelectors` 编辑，非法 CSS 标红并显示 `INVALID_SELECTOR` 提示）",
        ],
        out_scope=[
            "组件不写去噪/Turndown 规则、不直接读写 `localStorage`、不用 `dangerouslySetInnerHTML`",
            "不实现导出确认弹窗与失败明细面板内部（归 " + ref("ui_export_feedback") + "，本组件只暴露打开/导出回调）",
        ],
        impact_ui="`web/src/components/input/` 与 `web/src/components/toolbar/` 下 TSX 组件",
        impact_api="通过回调调 controller（不直接拼接口报文）",
        impact_data="仅局部草稿/展开视图态，持久字段全受控于 `ConversionSettings` props",
        collab="在 `workbench_full` 组装时替换最小壳基础工具条并接入 `InputSection` 全部三页签。",
        impl=[
            "所有 28 个 `ConversionSettings` 字段键名直接从 `fe_types` 类型引用（TS 编译期检查拼写），两个去噪开关使用明确的 label/description 对应契约语义。",
            "`customCssSelectors` 在类型中为 `string[]`，输入框按行/逗号解析成数组但保留用户原始草稿态用于标红显示非法项。",
        ],
        api_ref="[api-contract.md](../../../tech/api-contract.md) 数据字典 `ConversionSettings` 28 字段与 `QualityWarning`",
        arch_ref="[tech-arch.md](../../../tech/tech-arch.md) 8.3 节白名单、2.3 节 `components` 约束与 PRD 6.1 主界面精简",
        steps=[
            "实现 `FileInputPanel.tsx` 与 `PasteInputPanel.tsx` 并用 `InputSection` 整合三输入分段。",
            "实现 `ConfigToolbar.tsx`（图片模式进度胶囊、三档、锁定徽标、出处、导出组按目录能力显隐与复制按钮）。",
            "实现 `AdvancedDrawer.tsx`（全部白名单参数分组与联动禁用、去噪两开关独立说明、恢复默认按钮与 CSS 错误标红）。",
            "用 `createRoot`+`act` 编写 Vitest 测试（默认选中态、链接风格联动禁用、两去噪开关 onChange 分别提交正确字段名、抽屉限宽类存在、离线时 URL/文件禁用但粘贴可用、目录入口按能力显隐）。",
        ],
        input_p=ref("url_shell_ui") + " 基础输入组件与 `fe_types` 模型；Radix/lucide-react",
        output_p=["`web/src/components/input/InputSection.tsx`", "`web/src/components/input/FileInputPanel.tsx`", "`web/src/components/input/PasteInputPanel.tsx`", "`web/src/components/toolbar/ConfigToolbar.tsx`", "`web/src/components/toolbar/AdvancedDrawer.tsx`", "`web/src/components/toolbar/toolbar.test.tsx`"],
        target_stage="完整工作台组装 " + ref("workbench_full"),
        verifs=[
            ("主界面精简与高级抽屉覆盖全部持久化参数含 `preset` 和两个去噪开关", "必验（L1+L2）", "DOM 检查工具条可见控件，再打开抽屉检查全部表单控件并触发 `denoiseHiddenFloat`/`denoiseFeatureDensity` 切换", "工具条无 Turndown 细节开关；抽屉内两个去噪开关切换回调分别携带 `{ denoiseHiddenFloat: false }` / `{ denoiseFeatureDensity: false }` 精确键名；`linkStyle != referenced` 时 `linkReferenceStyle` 禁用", "Agent（Vitest jsdom）"),
            ("文件拖拽/多文件提示/文件卡片与后端离线输入可用性符合状态矩阵", "必验（L2 功能）", "模拟 drop 多文件、文件卡片 props、`backendOnline=false` 渲染与点击", "多文件拖入提示只处理一个并取首合法文件；文件卡片展示名称/大小/编码/类型；后端离线时 URL/文件提交禁用而粘贴转换可用", "Agent（Vitest）"),
            ("组件无 `dangerouslySetInnerHTML` 且可访问名称与 `aria` 语义完整", "必验（L1 技术）", "扫描渲染 DOM 与源码 ESLint", "所有 icon 按钮有 `aria-label` 或文本；分段控件为 radiogroup 键盘可切；零 `dangerouslySetInnerHTML`", "Agent（Vitest + eslint）"),
        ],
        gate="`tsc --noEmit`、`eslint .`、`vitest run` 全部 exit 0。",
        criteria=[
            "输入区三模式与完整工具栏、高级抽屉全部实现且受控，主界面只保留核心控件。",
            "抽屉精确绑定全部白名单设置字段（含 `preset`、`denoiseHiddenFloat`、`denoiseFeatureDensity`）并有测试证明回调键名正确。",
        ],
        evid_dir="docs/test/evidence/M1/M1-5C-r1/",
        deps_keys=["url_shell_ui"],
        order="5C 剩余 UI 阶段第 2 个任务，在 `export_core` 之后执行。",
        block_next="前置 T-027 未完成前不启动 / 启动第一步：实现 `FileInputPanel.tsx` 拖拽与文件卡片组件。",
        modules=["工作台 UI 与设计基线"],
    )

    out["ui_export_feedback"] = make_task(
        key="ui_export_feedback", stage="5C", slice_label="导出弹窗与反馈",
        name="导出确认/图片明细弹窗与完整警告错误汇总反馈组件",
        scope="实现导出确认与下载中分支弹窗、图片失败明细（重试/移除）、空态 4 示例引导与完整警告动作分发组件",
        impact_short="`web/src/components/export/ExportDialogs.tsx`、`components/feedback/`（WarningSummary/EmptyGuide）",
        goal="交付导出与反馈的交互弹层组件集，完整覆盖数据字典 5 种 `QualityWarning.action` 与图片处理摘要展示。",
        in_scope=[
            "`export/ExportDialogs.tsx`：① 导出确认弹窗（文件名输入默认 `sanitizeFileBaseName` 结果并记忆本次会话自定义名；`online` 模式导出单 HTML 提供 `保留图片链接`（默认）/`内嵌图片（Base64）` 单选）；② `downloading` 中点击导出时的选择弹窗（`等待下载完成` / `按当前已完成部分导出（未完成项保留在线链接）`）；③ 目录直写同名文件覆盖确认弹窗（`confirmOverwrite` Promise resolve）；④ 导出完成摘要轻提示（使用契约 `imageSummary` 文案：“已内嵌 X 张图片，Y 张保留在线链接”或本地引用/移除计数，其中 `removed` 非 0 时明确提示移除失效引用数）",
            "图片失败明细面板（同文件或独立组件）：显示成功/失败汇总，逐条列出原 URL（截断显示、点击复制完整 URL）与 `errorMessage` 中文原因；`重试失败项`（仅失败项非空可用）与 `移除失败图片引用`（二次确认后执行并提示移除数量）",
            "`feedback/EmptyGuide.tsx`：初始三输入方式引导卡片与 4 个内置示例卡片（点击一键载入，零外部请求）",
            "`feedback/WarningSummary.tsx` 与完善 `AlertStack`：后端 `WarningItem` 与前端 `QualityWarning` 映射为统一视图项按 `code` 去重，琥珀警告条可展开明细 Popover；按 `action` 分发 5 种枚举值——`switch-to-file` 显示按钮 `改用网页文件导入`（切输入页到文件并展开另存指引）、`view-original` 按钮（切左栏查看完整原网页对照）、`unlock` 按钮（解除选取锁定）、`clear-invalid-selectors` 按钮（打开高级抽屉定位手输 CSS 输入框）、`null` 不渲染按钮；红色错误条常驻显示原因、建议动作、`requestId`（非空时）与“复制错误摘要”；显示 `loadPrefs` `wasReset=true` 时的一次性轻提示“本地参数偏好已重置为默认”（提示后消费清除该标志）",
        ],
        out_scope=[
            "组件不直接发请求或改全局状态（全部经回调 props）；不使用 `dangerouslySetInnerHTML`",
            "不实现 `core/export` 算法本身（已在 " + ref("export_core") + " 完成）",
        ],
        impact_ui="`web/src/components/export/` 与 `web/src/components/feedback/` 下 TSX",
        impact_api="消费 `QualityWarning`/`WarningItem`/`imageSummary` 只读类型",
        impact_data="弹窗输入草稿与 Popover 开关局部态",
        collab="与 `ConfigToolbar`/`InputSection`/`WorkbenchPage` 在 `workbench_full` 中通过 props 回调组装。",
        impl=[
            "对后端 `WarningItem.code`（如 `LIKELY_SPA_SHELL`/`REDIRECTED`）无对应 `QualityWarning.action` 的条目统一给 `action: null`（纯提示可关闭）或为 `NO_BASE_URL`/文件类提示提供说明，不为后端 code 自造不在契约 5 值内的 action。",
            "导出摘要提示文案严格对应 `imageSummary.embedded`/`keptOnline`/`removed`/`localReady` 键值。",
        ],
        api_ref="[api-contract.md](../../../tech/api-contract.md) 数据字典 `QualityWarning`（L584–586 action 5 枚举）、`WarningItem` 9 code 与 `imageSummary`",
        arch_ref="[tech-arch.md](../../../tech/tech-arch.md) 15.1 节错误展示约定（不裸 `alert`）与 PRD 6.4 状态矩阵",
        steps=[
            "实现 `ExportDialogs.tsx`（含文件名、单 HTML 选项、下载中分支、覆盖确认与完成摘要提示）与图片失败明细面板。",
            "实现 `EmptyGuide.tsx` 与 `WarningSummary.tsx`（去重展开、5 种 action 按钮渲染分发、后端警告合并、requestId 与错误摘要复制）及 `wasReset` 轻提示。",
            "编写 Vitest 组件测试覆盖 5 种 `action` 各自的按钮文字与点击回调（含 `switch-to-file` 跳转文件页动作）、`null` 无按钮、失败重试仅回调失败子集与移除二次确认、导出完成提示按 `imageSummary` 5 键数值渲染。",
        ],
        input_p=ref("export_core") + " 的 `imageSummary`/`sanitizeFileBaseName` 与 `fe_types` 警告模型",
        output_p=["`web/src/components/export/ExportDialogs.tsx`", "`web/src/components/export/ImageFailurePanel.tsx`", "`web/src/components/feedback/EmptyGuide.tsx`", "`web/src/components/feedback/WarningSummary.tsx`", "`web/src/components/feedback/feedback.test.tsx`"],
        target_stage="完整工作台组装 " + ref("workbench_full"),
        verifs=[
            ("5 种 `QualityWarning.action` 映射按钮与分发行为 100% 覆盖契约枚举", "必验（L1 技术）", "脚本与组件测试遍历 `null`/`switch-to-file`/`view-original`/`unlock`/`clear-invalid-selectors` 五种 action 渲染并点击", "`switch-to-file` 按钮文字为“改用网页文件导入”且触发切文件页回调；`null` 无按钮；其余三种分别触发查看原网页/解除锁定/定位非法 CSS 回调，无未定义 action 类型", "Agent（Vitest）"),
            ("导出确认选项、下载中分支与完成摘要严格使用 `imageSummary` 5 键数值", "必验（L2 功能）", "传入 `imageSummary={ localReady: 8, embedded: 7, keptOnline: 2, removed: 1, inlinedBytes: ... }` 及三种模式弹窗交互", "完成提示准确显示内嵌 7 张/保留在线/移除 1 等相关计数；下载中弹窗提供“等待下载完成”与“按当前已完成部分导出”两选项；单 HTML 默认保留图片链接", "Agent（Vitest）"),
            ("图片失败明细重试/二次确认移除与后端警告合并去重展示", "必验（L2 功能）", "构造含重复 code 的后端警告与前端警告及 3 条失败图片项渲染交互", "相同 `code` 警告合并为一条可展开明细；重试回调只带失败子集；移除需二次确认后才回调并显示移除数量", "Agent（Vitest）"),
        ],
        gate="`tsc --noEmit`、`eslint .`、`vitest run` 全部 exit 0。",
        criteria=[
            "导出确认/分支/完成提示弹窗与图片明细、空态 4 示例、完整警告汇总组件集全部独立可测。",
            "`QualityWarning.action` 5 枚举与 `imageSummary` 5 键严格按契约渲染和分发。",
        ],
        evid_dir="docs/test/evidence/M1/M1-5C-r1/",
        deps_keys=["export_core"],
        order="5C 剩余 UI 阶段第 3 个任务，在输入与工具栏任务之后执行。",
        block_next="前置 T-028 未完成前不启动 / 启动第一步：实现 `ExportDialogs.tsx` 文件名与单 HTML 选项弹窗。",
        modules=["工作台 UI 与设计基线", "导出与元数据"],
    )

    out["overlay_removed"] = make_task(
        key="overlay_removed", stage="5C", slice_label="三色覆盖标记",
        name="三色去噪覆盖层模块 `OverlayManager` 与左栏标记开关集成",
        scope="实现父容器绝对定位三色覆盖层（严格按 `category` 9 枚举着色与交互）、坐标同步与虚拟化窗口裁剪，并接入 `LeftPanel`",
        impact_short="`web/src/components/compare/OverlayManager.ts`、`LeftPanel.tsx`（标记开关集成增量）",
        goal="独立交付不影响原网页盒模型的三色去噪可视标记层，支持浅灰原因提示/手输 CSS 编辑提示与红标恢复。",
        in_scope=[
            "`OverlayManager.ts`：在父页面左栏预览容器（`position:relative; overflow:hidden`）内创建 `position:absolute; inset:0; pointer-events:none` 覆盖层根（可点击角标设 `pointer-events:auto`），按 `data-w2m-uid`（数字字符串）在 `sandbox='allow-same-origin'` 可读的预览 `iframe.contentDocument` 中定位节点绘制矩形",
            "颜色与文案严格按契约 `category` 9 枚举映射：① `manual`（点选排除）→ **红色斜纹**背景 + 红色虚线框 + `已排除` 角标，点击通过回调请求移除对应 `excludeSelector` 点选栈项（交外层走 dirty 确认）；② `manual-css`（手输 CSS）→ **浅灰蓝**填充 + `手动 CSS 忽略` 角标，点击弹说明提示（引导到高级设置编辑手输 CSS，不直接删规则）；③ `outside-lock` → 浅灰 `未在选取范围内` 角标；④ 其余 `scope`/`hidden`/`float`/`feature`/`link-density`/`structure` → 浅灰蓝半透明填充 + `reasonLabel` 原因角标，点击**只弹说明 Popover**（原因与找回建议：切模式/调设置），绝不修改转换状态；已进入转换的节点原色无标记",
            "锁定区外补充：锁定有效时对 `includeTargetUid` 锁定根之外面积足够（宽高 >4px 且含文本）的顶层块级兄弟补浅灰“未在选取范围内”覆盖（不依赖大量子项记录）",
            "坐标换算与刷新：矩形位置 = 元素 `getBoundingClientRect()` + (`iframe.getBoundingClientRect() - 覆盖容器.getBoundingClientRect()`) 偏移修正；监听 iframe 内捕获 `scroll` 与窗口 `resize`，用 `requestAnimationFrame` 合并重绘；`removedRegions` 顶层条目 >500 时只绘制与当前可视滚动区相交的项（虚拟化窗口裁剪）",
            "`LeftPanel.tsx` 集成：新增 `markRemoved`（默认 true）开关与状态展示——仅左栏展示完整原始网页（`onlyInScope=false` 或点选中）且 `leftView==='preview'` 时启用；切回 `onlyInScope=true`、切到 `HTML 源码` 视图、关闭 `markRemoved` 或卸载时**立即清空全部覆盖层 DOM 节点与事件监听**（`cleanups` 全执行）",
        ],
        out_scope=[
            "不向 iframe 文档内插入任何覆盖元素（只读坐标，不改被预览页面样式与排版）",
            "不在 `sandbox=''` 分支访问 `iframe.contentDocument` 挂监听或画覆盖（标记开启的可读场景由 `resolvePreviewSandbox` 已切到 `allow-same-origin`）",
            "浅灰标记点击绝不直接删除内容（仅点选红色 `manual` 标记关联排除恢复）",
        ],
        impact_ui="`OverlayManager.ts`（纯 DOM 控制类/函数）与 `LeftPanel.tsx` 增量 props（`markRemoved`/`removedRegions`/`includeTargetUid` 与回调）",
        impact_api="无",
        impact_data="覆盖层 DOM 与监听器引用（内存，随视图清理）",
        collab="消费 `ConversionResult.removedRegions`（已由流水线保证 `category` 属于 9 枚举）与 `includeTargetUid`，在 `workbench_full` 接入恢复排除回调。",
        impl=[
            "写一个纯映射函数 `styleForCategory(region: RemovedRegion): OverlayStyle` 返回 `{ colorClass, badgeText, clickableBehavior }` 供 Vitest 全 9 枚举遍历测试，确保 0 个未知类别落入未定义分支（未知枚举兜底为浅灰提示但按类型不允许出现）。",
            "`uid` 属性选择器查询用 `[data-w2m-uid=\"${CSS.escape(region.uid)}\"]` 精确定位。",
        ],
        api_ref="[api-contract.md](../../../tech/api-contract.md) 数据字典 L576–578（`RemovedRegion` 4 字段与 9 枚举语义）",
        arch_ref="[tech-arch.md](../../../tech/tech-arch.md) 7.2 节三色覆盖标记绘制与交互（含 >500 裁剪）",
        steps=[
            "实现 `OverlayManager.ts` 的 9 枚举样式映射、坐标修正与覆盖层创建/点击分发/Popover 回调，写 9 枚举全量单测。",
            "实现 rAF 滚动/resize 重绘、锁定区外补框与 >500 视口裁剪及 `cleanups` 清理，编写 spy 测试验证监听器 `add`/`remove` 配对与覆盖容器清空。",
            "在 `LeftPanel.tsx` 接入 `markRemoved` 开关与清空联动，写组件测试验证切换视图/开关时覆盖层全部消失且原预览显示正常。",
        ],
        input_p=ref("base_compare_ui") + " 的 `LeftPanel` 与 `render_mod` 沙箱函数",
        output_p=["`web/src/components/compare/OverlayManager.ts`", "`web/src/components/compare/LeftPanel.tsx`（标记增量）", "`web/src/components/compare/overlay.test.ts`"],
        target_stage="完整工作台组装 " + ref("workbench_full"),
        verifs=[
            ("9 种 `category` 颜色、角标与点击行为精确映射契约", "必验（L1 技术）", "遍历 9 个合法 `category` 生成 region 调用渲染与点击处理，spy 回调", "`manual` 红斜纹且点击触发移除 `excludeSelector` 回调；`manual-css` 浅灰显示“手动 CSS 忽略”且点击只出提示（含编辑入口指引）；其余浅灰点击只触发说明 Popover（0 次状态修改回调）；`outside-lock` 角标文字为“未在选取范围内”", "Agent（Vitest）"),
            ("切换视图/关闭标记/卸载完整清理覆盖层与监听器", "必验（L1 技术）", "挂载带覆盖层的 `LeftPanel` 后切换 `onlyInScope=true`、切 `HTML 源码`、关 `markRemoved` 与 unmount 并 spy 监听器配对", "四种情况下覆盖层容器子节点数均为 0；内部事件监听器 `addEventListener` 与 `removeEventListener` 次数相等，无残留 rAF", "Agent（Vitest + spy）"),
        ],
        gate="`tsc --noEmit`、`eslint .`、`vitest run` 全部 exit 0。",
        criteria=[
            "`OverlayManager` 严格按 `manual`（红）/`manual-css` 与浅灰提示区分行为，9 枚举全覆盖。",
            "`LeftPanel` 标记开关与视图切换联动清理彻底，不修改被预览原页面样式。",
        ],
        evid_dir="docs/test/evidence/M1/M1-5C-r1/",
        deps_keys=["base_compare_ui"],
        order="5C 剩余 UI 阶段第 4 个任务，在反馈弹窗组件之后执行。",
        block_next="前置 T-029 未完成前不启动 / 启动第一步：实现 `styleForCategory` 9 枚举映射与单测。",
        modules=["点选与三色标记交互"],
    )

    out["picker_ui"] = make_task(
        key="picker_ui", stage="5C", slice_label="可视化点选器",
        name="统一可视化点选器 `pickerLogic` 与 `PickerOverlay`",
        scope="实现选择器唯一性预检与粒度栈纯函数、悬停高亮、点选操作条与排除 chips、双层防跳转事件与完整清理",
        impact_short="`web/src/components/picker/pickerLogic.ts`、`PickerOverlay.tsx`",
        goal="独立交付共用点选器模块，满足 P0-10 全部交互、dirty 快照确认入口与沙箱安全红线。",
        in_scope=[
            "`pickerLogic.ts`：`buildUniqueSelector(doc, target, boundary)`（`#id` 唯一优先（`CSS.escape`）> 标签+有效类短路径（过滤 `active`/`open`/`selected` 等状态类与随机哈希类）或父 `#id` 锚点 > `:nth-of-type` 限定，禁止退化为裸 `div`/`p` 全局单标签；生成后 `boundary.querySelectorAll` 预检命中数，若 `!==1` 或不等于 `target` 自动追加祖先路径/序号收窄到严格唯一命中）；`adjustCandidate(current, direction, history, boundary)`（`up` 把当前入 `history` 并取父元素，上限 `body` 绝不选 `html`；`down` 从 `history` pop 回子级，栈空保持当前）；`computeOverlayRects(doc, uids, iframeRect)` 批量算高亮矩形",
            "`PickerOverlay.tsx`：进入点选时若 `leftView==='source'` 先自动切 `'preview'`，显示完整原始网页（保留浅灰/红标可叠加）；顶部单行操作条：`点选正文`/`点选排除`（默认 `'include'` 点选正文）分段 + 简短提示 + 可见 `↑ 扩大`/`↓ 缩小` 按钮 + `撤销上次`（`pickedExcludeStack` 空时禁用）/`全部重置`/`完成`；左栏下方横向滚动排除 chips 行 `#序号 选择器摘要 ×`",
            "悬停与点击：捕获阶段 `mouseover`/`mousemove`（rAF 节流）将 `<span>`/`<em>`/`<code>` 等行内碎片向上提升到最近有意义块级容器，在父容器画橙色 `2px solid #F59E0B` 高亮框与浮动标签 `标签#id或前2类 · N 字`（不修改目标元素自身 CSS）；捕获阶段 `click`（`preventDefault`+`stopPropagation`）与 `submit`（`preventDefault`）拦截跳转，点击候选调用外层提交回调（外层接 reducer `requestPointCommit` 走 dirty 快照确认）",
            "键盘与清理：仅在 `sandbox === 'allow-same-origin'` 且 `iframe.contentDocument` 非空时挂内部监听；键盘 `Escape`（退出）与 `ArrowUp`/`ArrowDown`（粒度调整）绑父 `window` 捕获阶段，事件目标在 `input`/`textarea`/CodeMirror 编辑区内时不劫持方向键（拦截方向键时 `preventDefault` 防页面滚动）；所有监听器解绑函数、rAF id 与覆盖节点统一存入 `cleanups`，在组件卸载、`key` 变化、`srcdoc` 重设前与退出点选时全部执行，退出通过外层恢复 `savedOnlyInScope`",
        ],
        out_scope=[
            "不在 `sandbox=''` 分支访问 `contentDocument`（`resolvePreviewSandbox` 点选态恒给 `allow-same-origin`）",
            "绝不在 iframe 预览文档上设置 `allow-scripts` 或往 iframe 内注入 `<script>`",
        ],
        impact_ui="`web/src/components/picker/` 模块（受控渲染并暴露进入前状态恢复回调）",
        impact_api="无",
        impact_data="点选会话内存态（选择器/栈/uid 仅存 `SessionState`/组件引用，不入 `localStorage`）",
        collab="由 `workbench_full` 挂载于 `LeftPanel` 预览区上方，提交事件接入 reducer 的 `requestPointCommit` 系列 action。",
        impl=[
            "`↑` 粒度扩大时若当前候选 `tagName==='BODY'` 则保持不动；`↓` 无 history 时禁用或保持当前。",
            "排除栈入栈前去重（精确字符串相等不重复追加，提示已排除该项），支持“先锁定大框、再排除框内小广告”。",
        ],
        api_ref="[api-contract.md](../../../tech/api-contract.md) 数据字典（`ConversionSettings.includeSelector`/`includeTargetUid`/`pickedExcludeStack`）",
        arch_ref="[tech-arch.md](../../../tech/tech-arch.md) 7.3 节全部（状态机、选择器生成、快照提交、双层防跳转与清理）",
        steps=[
            "实现 `pickerLogic.ts` 三函数并写 jsdom 单测（同名类兄弟收窄、过滤状态类、`↑` 上限 body、`↓` history 回退）。",
            "实现 `PickerOverlay.tsx` 浮条、chips 行、父容器高亮框、悬停块级提升与捕获事件/键盘监听及 `cleanups` 管理。",
            "编写组件测试（spy `addEventListener`/`removeEventListener` 配对、恶意 `<script>`/`onclick`/`<a>` 不执行不跳走回调、非输入框方向键拦截而输入框内不劫持、卸载/退出后覆盖清零且触发恢复 `onlyInScope` 回调）并在 Chrome 隔离环境做一次真实沙箱冒烟。",
        ],
        input_p=ref("base_compare_ui") + " 面板与 " + ref("reducer_prefs") + " 点选 action 签名；沙箱函数（`render_mod`）",
        output_p=["`web/src/components/picker/pickerLogic.ts`", "`web/src/components/picker/PickerOverlay.tsx`", "`web/src/components/picker/pickerLogic.test.ts`", "`web/src/components/picker/pickerOverlay.test.tsx`"],
        target_stage="完整工作台组装 " + ref("workbench_full"),
        verifs=[
            ("选择器唯一命中与 `↑`/`↓` 粒度栈边界正确（P0-10 用例 5 纯逻辑）", "必验（L1 技术）", "测试重复类、随机状态类、多层嵌套 span 下 `buildUniqueSelector` 与连续 10 次 `up`/`down`", "生成选择器命中数严格为 1 且等于目标节点、无裸 `div` 全局选择器；连续 `up` 不超过 `body`（永不选 `html`），`down` 依 history 回退", "Agent（Vitest）"),
            ("点选高亮/提交回调、防跳转与键盘拦截作用域正确", "必验（L2 功能）", "在可读沙箱 iframe 文档中模拟悬停 span、点击链接/按钮与父 window 键盘事件", "悬停高亮提升到块级容器且不改原节点 style；点击触发候选提交回调且事件默认跳转被拦截；焦点在 input 内时按方向键不劫持候选移动", "Agent（Vitest）"),
            ("退出/卸载后监听器与覆盖层 100% 清理（P0-10 用例 7 清理侧）", "必验（L1 技术）", "spy `addEventListener`/`removeEventListener` 并执行关闭点选、组件卸载、iframe `key` 变化三种路径", "每条注册的内部监听都被移除（配对相等），父 window 监听全部移除，高亮与标记覆盖层节点清零，触发恢复进入前 `onlyInScope` 回调，全程无 `allow-scripts`", "Agent（Vitest + spy）"),
        ],
        gate="`tsc --noEmit`、`eslint .`、`vitest run` 全部 exit 0。",
        criteria=[
            "`pickerLogic` 纯函数保证选择器唯一与粒度上限，`PickerOverlay` 交互与按钮文案完整对齐 PRD。",
            "沙箱无 `allow-scripts`、捕获防跳转、输入区不劫持方向键与退出全清理经测试验证。",
        ],
        evid_dir="docs/test/evidence/M1/M1-5C-r1/",
        deps_keys=["base_compare_ui"],
        order="5C 剩余 UI 阶段第 5 个任务，在覆盖层模块之后执行。",
        block_next="前置 T-030 未完成前不启动 / 启动第一步：实现 `pickerLogic.ts` 并写唯一性预检单测。",
        modules=["点选与三色标记交互"],
    )

    out["workbench_full"] = make_task(
        key="workbench_full", stage="5C", slice_label="工作台完整组装",
        name="三段漏斗条与工作台完整组装、5C 整阶段质量门控及阶段验收",
        scope="实现 `MetricsStrip` 漏斗组件与组装全部输入/工具栏/弹窗/覆盖层/点选/对比面板，跑通 5C 质量门控与 Chrome 走查提交 5C 整阶段验收",
        impact_short="`web/src/components/compare/MetricsStrip.tsx`、`SplitPane.tsx`、`views/WorkbenchPage.tsx`（完整组装）与 5C 验收记录",
        goal="完成 M1 前端完整工作台整合（单一交付物为 5C 阶段可验收候选），达成 5C 全部质量门控并提交用户整阶段验收。",
        in_scope=[
            "`MetricsStrip.tsx`：三段漏斗 `原始输入 → 转换源 → 最终 Markdown` 展示 `metrics.original/source/markdown` 的 5 项 `StructureCounts`（图片/表格/代码块/标题/有效字数）与 `pipelineMs`/`turndownMs`/`totalMs`；差额旁标“范围/去噪裁减”与“转换差异”，可见说明按钮打开 Popover 展示原因与快捷动作（`view-original` 查看完整原网页、`smart` 回退提示切全文去噪等）",
            "`SplitPane.tsx`：50:50 默认分栏、拖拽（百分比 20%～80%）与双击/按钮等宽复位，分栏值同步到白名单 `prefs` 的 `splitRatio`；`<1024px` 宽度显示 `左栏`/`右栏` 快速切换控件",
            "`views/WorkbenchPage.tsx` 完整组装：用完整 `InputSection`（三输入全可用）、`ConfigToolbar`+`AdvancedDrawer`、`MetricsStrip`、集成 `OverlayManager` 的 `LeftPanel` 与 `PickerOverlay`、`RightPanel`、`ExportDialogs`+`ImageFailurePanel`、`EmptyGuide`（空态显示 4 示例一键载入）与 `WarningSummary`（替换最小壳临时占位）；接 `sessionController` 全部方法（URL/文件/粘贴提交、参数防抖、图片模式与子批取消/重试/移除、点选进入/子模式/粒度/提交/撤销/重置/退出与 dirty 快照确认、导出动作（注入 `ExportIo` 调用真实 `fetchResourceBytes`/`downloadImages` 或测试替身）与复制到剪贴板（含本地图片相对引用提示和权限拒绝降级提示））；开启同步滚动开关（默认关）时按比例同步左右滚动",
            "5C 整阶段质量门控与验证：执行 `pnpm --dir web exec tsc --noEmit`、`pnpm --dir web exec eslint .`、`pnpm --dir web test`、`pnpm --dir web build` 全过；解析 `web/dist/.vite/manifest.json` 计算首屏入口静态闭包 gzip 字节验证 **≤800KB** 且 CodeMirror 为独立异步分包；扫描构建产物无外部 CDN 静态资源、源码零 `dangerouslySetInnerHTML` 零 `allow-scripts`",
            "真实 Chrome 隔离验证（无痕隔离 `isolatedContext`，`http://127.0.0.1:5180`）：覆盖后端在线（接已有真实接口）与组件级注入 Mock 两种方式走查 PRD 6.3 主流程与 P0-6/P0-8/P0-10 主要 UI 场景（空态 4 示例零外网点击载入、三档与漏斗、左右视图、`onlyInScope` 与三色标记、点选正文锁定+点选排除+撤销+全部重置保留手输 CSS+Esc 清理恢复、手改后 dirty 确认取消与重置、文件上传 UI 流程、图片模式进度与明细展示、导出弹窗交互），在 1920×1080、1440×900、1280×800 与 900×800 视口截图归档至 `docs/test/evidence/M1/M1-5C-r1/`，检查 console 零未捕获异常",
            "在 `project-progress.md` 将 5C 全部任务标记完成（任务级证据链接填回 STEP 对应行）、阶段 5C 转为 `待验收 + 待结论` 并写入 `M1-5C-r1` 记录与不可变快照，向用户提交 5C 整阶段验收摘要",
        ],
        out_scope=[
            "**未获用户对 5C 整阶段明确验收通过前，不得启动 5D 剩余任务（`temp_store` 等）或步骤 6**",
            "不引入未门控新依赖（不装 `@testing-library/react`，组件测试用 React 自带 `act` 与 `createRoot`）",
        ],
        impact_ui="`MetricsStrip.tsx`、`SplitPane.tsx`、`views/WorkbenchPage.tsx` 完整接线",
        impact_api="`ExportIo` 通过注入真实 `api`（URL 与基础 API 已可用）或单测替身；完整非 URL 后端联调在步骤 6 收口",
        impact_data="`localStorage` 白名单偏好（含 `splitRatio`/`leftView`/`rightView`/`onlyInScope`）",
        collab="汇合 5C 全部 21 个任务的产出，经整阶段验证与用户验收通过后，作为后续 5D 剩余任务与步骤 6 的前置基线。",
        impl=[
            "组装时用 reducer 已验证的派生逻辑保证左栏 `onlyInScope` 与右栏 `rawBodyMarkdown` 同源；不在 `WorkbenchPage` 组件里重写图片 token 替换算法（调用 controller/reducer action）。",
            "验收证据（截图 PNG、门控输出 `.txt`、首屏 gzip 计算 JSON）全部归档至 `docs/test/evidence/M1/M1-5C-r1/`。",
        ],
        api_ref="[api-contract.md](../../../tech/api-contract.md) 全部前端相关字段契约",
        arch_ref="[tech-arch.md](../../../tech/tech-arch.md) 第 7 章交互规范、10.1 节 P0-6/P0-8/P0-10 承接与 12.1 节性能预算",
        steps=[
            "实现 `SplitPane.tsx` 与 `MetricsStrip.tsx` 并写漏斗差额与 Popover 动作测试。",
            "重写 `WorkbenchPage.tsx` 为完整组装版，接齐全部 props/回调与导出 IO、剪贴板、同步滚动与窄屏切换，补充整页集成 Vitest 测试（沙箱组合、点选快照取消回滚与全部重置保留手输 CSS、同源左栏、漏斗展示）。",
            "跑通全部前端静态/测试/构建命令与首屏 gzip ≤800KB 检查，修复发现的问题。",
            "用 Chrome DevTools MCP `isolatedContext` 在 4 个规定视口与主流程场景完成截图走查归档证据，更新 `project-progress.md` 与不可变快照并提交 `M1-5C-r1` 阶段验收。",
        ],
        input_p="5C 前序全部 20 个任务（含 URL 早期真实链路验证）产出的全部模块与组件",
        output_p=["`web/src/components/compare/MetricsStrip.tsx`", "`web/src/components/compare/SplitPane.tsx`", "`web/src/views/WorkbenchPage.tsx`", "`web/src/views/workbench.test.tsx`", "`docs/test/evidence/M1/M1-5C-r1/` 5C 阶段验收证据包"],
        target_stage="用户 5C 整阶段验收 → 通过后执行 5D 剩余任务（`temp_store` 起）",
        verifs=[
            ("前端全量静态检查、测试、构建与首屏 gzip/分包/CDN/沙箱门禁全过", "必验（L1 技术）", "运行 `tsc`/`eslint`/`vitest`/`vite build` 与产物 manifest 闭包 gzip 计算及源码规则扫描", "四命令全部 exit 0；首屏入口静态闭包 gzip ≤800KB；CodeMirror 独立分包；产物无外部 CDN 资源引用；源码 0 处 `dangerouslySetInnerHTML` 与 `allow-scripts`", "Agent（命令行与脚本）"),
            ("工作台完整 UI 流程在真实 Chrome 隔离环境走通（P0-6/P0-8/P0-10 UI 集成）", "必验（L1+L2）", "在 `isolatedContext` 访问 `http://127.0.0.1:5180` 执行示例、三档、标记、点选、dirty、导出弹窗主流程并在 4 个视口截图", "各主流程交互可用、三色标记可区分且 iframe 永无 `allow-scripts`、点选退出后监听与覆盖清理恢复视图、dirty 未确认不覆盖手改、漏斗计数显示正确；console 零未捕获异常；截图归档完整", "Agent（Chrome DevTools MCP 实测）"),
            ("5C 全部 21 个任务状态与证据链接一致并生成不可变阶段快照", "必验（L1 门控）", "运行一致性脚本核对任务总表/调度块/`STEP-5C.md` 验证列已回填实际结果与快照哈希", "5C 全部任务状态与实际产出/证据一致且第 6 列不再为“未验证”而未填结果；阶段 5C 为 `待验收 + 待结论`；快照 `manifest.json` 回读一致", "Agent（终检脚本）"),
        ],
        gate="前端全量 lint/type/test/build、首屏体积预算、真实 Chrome 走查与阶段一致性终检全部通过。",
        criteria=[
            "工作台具备 PRD 全部前端模块能力（文件导入 UI、图片进度/明细、四导出交互、三色标记、点选、参数抽屉等），无最小壳占位残留。",
            "5C 整阶段质量门控全过、证据持久归档并按标准路径停在 `待验收 + 待结论` 等待用户确认。",
        ],
        evid_dir="docs/test/evidence/M1/M1-5C-r1/",
        deps_keys=["export_core", "ui_inputs_toolbar", "ui_export_feedback", "overlay_removed", "picker_ui", "base_compare_ui"],
        order=(
            "5C 收口任务（在 5C 全部前序 20 个任务完成后执行）。完成后提交 **5C 整阶段验收**（`M1-5C-r1`）并等待用户明确通过；"
            "5C 整阶段验收通过后，才继续执行排在后面的 5D 剩余任务（" + ref("temp_store") + " 起）。"
        ),
        block_next="前置 5C 全部功能任务未完成前不启动 / 启动第一步：实现 `MetricsStrip.tsx` 与 `SplitPane.tsx` 组件测试。",
        modules=["工作台 UI 与设计基线", "点选与三色标记交互", "测试与基准资产"],
    )

    # 33-39: 5D 剩余 7 个后端任务（5C 整阶段验收通过后执行）
    out["temp_store"] = make_task(
        key="temp_store", stage="5D", slice_label="临时资源存储",
        name="受控临时资源存储 `TempStore`（12 字段记录、原子写入、TTL 与缓存复制复用）",
        scope="实现 `services/temp_store.py`：契约 12 字段 `TempResourceRecord`、`.part` 原子写入、单调 TTL、多重清理与复制式缓存命中",
        impact_short="`server/app/services/temp_store.py`",
        goal="提供安全、字段与生命周期完全符合契约的临时资源登记表与存储层（杜绝缓存跨批次 TTL 连带失效）。",
        in_scope=[
            "`TempResourceRecord`（`dataclass`）**严格包含数据字典 12 字段**（Python `snake_case` 属性对应线上/字典 camelCase 语义）：`resource_id`（`uuid4().hex` 32 hex）→`resourceId`、`resource_set_id`（32 hex 分组）→`resourceSetId`（**记录属性不用 `setId` 命名**，但 `save_bytes` 函数关键字参数按 `tech-arch.md` 2.3 签名接受 `set_id`）、`abs_path`（`Path`）、`file_name`、`mime_type`、`byte_size`（实测非空 `>0` 且 `≤10MB`）、**`sha256`**（64 位小写 hex 必填）、**`origin_kind`**（`OriginKind` 严格 4 枚举：**`zip-entry` / `mhtml-part` / `downloaded-image` / `data-image`**）、**`source_url_hash`**（64 hex 或 `None`，只存哈希**不存 `source_url` 明文**防 query 泄漏）、`created_mono`（`time.monotonic()`）、`ttl_seconds`（默认 1800，范围 300–7200）与 **`state`**（`'active'`/`'deleting'`/`'deleted'`，属性名 `state` 不用 `status`）",
            "`save_bytes(data, *, file_name, mime_type, origin_kind, set_id=None, source_url=None) -> TempResourceRecord`：校验 `file_name` 为内部纯 ASCII 安全名（仅 `[A-Za-z0-9._-]`、不以 `.` 开头、长度 ≤100，拒绝 `/`/`\\`/`..`/盘符），目标路径只能为 `root / setId目录 / fileName`（先 `.resolve()` 验证 `is_relative_to(root.resolve())`）；写 `<fileName>.part` 完成后 `os.replace` 原子改名并计算实测 `byte_size` 与 `sha256`，最后在 `asyncio.Lock` 内登记记录（写失败删 `.part` 无半截正式文件）",
            "`get_readable_record(resource_id)` 按契约 L436 顺序：`^[0-9a-f]{32}$` 正则（不符 `INVALID_RESOURCE_ID`）→ 查内存表且 `state=='active'`（不在或 `deleting` 抛 `RESOURCE_NOT_FOUND`）→ 单调 TTL 检查（`time.monotonic() - created_mono > ttl_seconds` 先标 `deleting` 后删文件抛 `RESOURCE_EXPIRED`）→ `Path.resolve().is_relative_to(root.resolve())`（不符抛 `RESOURCE_NOT_FOUND`）→ 磁盘文件真实存在且非目录（不符抛 `RESOURCE_NOT_FOUND`）",
            "生命周期清理：`cleanup_expired()`（周期 60s）、`startup_sweep()`（启动时只清理 `root` 下匹配 `^[0-9a-f]{32}$` 的非本进程残留子目录与顶层 `.part` 文件，**绝不动用户其他命名目录**）、`delete_set(set_id)`（失败批次整组清理）、`close()`（取消后台任务并尽力清理本次进程创建的目录）；文件删除后从字典移除键（后续查询返回 404 `RESOURCE_NOT_FOUND`）",
            "缓存索引与复制式复用（严格按契约 L425）：维护规范化 URL（scheme/host 小写、**保留 query**）的 `source_url_hash` 索引；`find_cached_image(canonical_url, allow_private) -> CachedImageHit | None`——命中未过期记录前先对本次 `canonical_url` 重查协议与 DNS/IP 策略（重查不通过**抛出对应 `DomainError`（`SSRF_BLOCKED`/`INVALID_URL`）**，不返回 None 绕过，由 service 直接记该项失败）；校验通过后返回可读源记录信息；提供 `copy_cached_record(hit, target_set_id, target_file_name) -> TempResourceRecord`（或明确由 service 读取源字节调 `save_bytes`）——**把已验证字节分块复制到当前新批次 `batchId` 目录、生成全新 `resourceId` 登记项、拥有独立 TTL，并在 service 返回中标记 `from_cache=True`（`fromCache`）**，确保旧批次到期清理不影响新批次引用",
        ],
        out_scope=[
            "绝不接受客户端传入路径作为读写目标，绝不把 `absPath` 暴露给 API 响应",
            "不用 `time.time()` 墙钟判 TTL；不在记录中持久存 `sourceUrl` 明文或 `status` 字段名",
        ],
        impact_ui="无",
        impact_api="内部存储层供文件解析、图片下载与 API-5 调用",
        impact_data="受控临时目录 `<W2M_TEMP_DIR>/<32hex resourceSetId>/<fileName>` 与内存字典/缓存索引",
        collab="被文件解析（`file_parse_api`）、图片服务（`image_service_api`）和 API-5（`app_assembly`）共用同一个应用级单例实例。",
        impl=[
            "`OriginKind` 用 `StrEnum`（或 `str, Enum`）限定 4 个值 `'zip-entry'`/`'mhtml-part'`/`'downloaded-image'`/`'data-image'`，文件解析图片内嵌落盘也按来源格式用 `zip-entry` 或 `mhtml-part`（`data:` 图片用 `data-image`、远程图片用 `downloaded-image`）。",
            "`state` 状态流转先标 `deleting` 移出可读（拒绝并发重读与重复删），磁盘清理完成后置 `deleted` 并从字典 pop。",
        ],
        api_ref="[api-contract.md](../../../tech/api-contract.md) 数据字典 L608–619（`TempResourceRecord` 12 字段精确类型与枚举）、5.5 节 L425（缓存复制规则）与 5.6 节 L436（读取检查顺序）",
        arch_ref="[tech-arch.md](../../../tech/tech-arch.md) 2.3 节 `TempStore` 签名与 [ADR-002](../../../tech/arch/ADR-002-无持久化会话模型与受控临时资源生命周期.md)",
        steps=[
            "实现 `OriginKind`、`TempResourceRecord` dataclass（12 字段全齐）与 `save_bytes`（安全名、`.part` 原子改名、实测 `sha256`/`byteSize`、哈希索引）。",
            "实现 `get_readable_record` 5 步检查与 `state` 状态机、`delete_set`/`cleanup_expired`/`startup_sweep`/`close`。",
            "实现 `find_cached_image`（当次策略重查失败抛错）与 `copy_cached_record`（或 service 读取重写封装，保证复制到新批次独立 TTL）。",
            "编写 Pytest 覆盖：dataclass 字段名集合与 12 字段清单核对、`sha256` 64 hex 与内容一致、`sourceUrl` 不明文留存（断言记录 `__dict__`/`slots` 值中无原始 query 字符串）、`.part` 原子性、路径逃逸拒绝、单调时钟快进 TTL 与墙钟回拨免疫、启动 sweep 不误删非 32hex 目录、**缓存复制后删除原批次旧记录，新批次 `resourceId` 依然可读且 TTL 独立计时**、缓存重查策略失败抛错。",
        ],
        input_p=ref("be_config_dto") + " 常量/`DomainError` 与 `be_ssrf` 的 URL/IP 策略函数",
        output_p=["`server/app/services/temp_store.py`", "`server/tests/test_temp_store.py`"],
        target_stage="文件解析、图片服务与 API-5",
        verifs=[
            ("记录字段严格对应数据字典 12 项且无 `setId`/`status`/明文 `sourceUrl` 字段", "必验（L1 技术）", "检查 `TempResourceRecord` 字段名映射集合及实例属性内容", "12 个契约字段一一对应（含 `resourceSetId`/`sha256`/`sourceUrlHash`/`state`），`originKind` 只取 4 个合法值，`sourceUrlHash` 为 64 hex 摘要且实例中不保存含 query 的明文 URL", "Agent（Pytest）"),
            ("原子 `.part`、单调固定 TTL 与路径边界/启动清理准确", "必验（L1 技术）", "运行保存/异常模拟、路径攻击、monotonic 快进与 sweep 测试", "正式文件完整无 `.part` 残留；非法文件名与非法 ID 全拒；快进 TTL 后报 `RESOURCE_EXPIRED` 并清理；sweep 只清 32 hex 目录不动其他目录", "Agent（Pytest）"),
            ("缓存命中重查当次 SSRF 且复制到新批次后拥有独立 TTL（契约 L425）", "必验（L1 技术）", "先在 `allow_private=True` 建立内网 URL 缓存，再以 `False` 调 `find_cached_image`；在 `True` 下复制到新批次后删除原 `set_id` 并推进时间验证 TTL", "策略重查失败直接抛 `SSRF_BLOCKED`（不返回 None）；复制产生**新 `resourceId`** 且文件位于新批次目录、`from_cache` 标记源可用；删除原批次后新 `resourceId` 仍可读取，且新记录 `createdMono`/TTL 独立起算", "Agent（Pytest）"),
        ],
        gate="在 `server/` 下 `ruff`、`mypy app`、`pytest -W error::DeprecationWarning` 全部 exit 0。",
        criteria=[
            "`TempResourceRecord` 12 字段（`resourceSetId`/`sha256`/`sourceUrlHash`/`state`）与 4 个 `originKind` 枚举完全对齐数据字典。",
            "缓存复用按契约复制到新批次并生成独立 `resourceId`/TTL，重查策略失败直接报错，跨批次无连带过期。",
        ],
        evid_dir="docs/test/evidence/M1/M1-5D-r1/",
        deps_keys=["be_config_dto", "be_ssrf", "workbench_full"],
        order="5D 剩余任务第 1 个（排在 5C 收口任务之后）：**必须等步骤 5C 整阶段验收通过（用户明确通过 `M1-5C-r1`）后启动**。",
        block_next="前置 5C 整阶段未验收通过前不启动（5C/5D 剩余阶段边界门控） / 启动第一步：定义 12 字段 `TempResourceRecord` 与 `save_bytes`。",
        modules=["临时资源与图片下载"],
    )

    out["archive_domain"] = make_task(
        key="archive_domain", stage="5D", slice_label="ZIP/MHTML规则",
        name="ZIP 安全与 MHTML 解析纯规则模块（`archive_rules` + `mhtml_parser`）",
        scope="实现纯规则 `domain/archive_rules.py` 与 `domain/mhtml_parser.py`（不含服务编排与路由）及全量边界单测",
        impact_short="`server/app/domain/archive_rules.py`、`server/app/domain/mhtml_parser.py`",
        goal="独立交付无 FastAPI/无临时目录编排副作用的 ZIP 与 MHTML 安全解析规则层，供文件解析服务调用。",
        in_scope=[
            "`domain/archive_rules.py`：`inspect_zip_entry(info: ZipInfo) -> EntryDecision`——路径 `\\`→`/` 规范化后拒绝 `..` 段、前导 `/`、盘符 `^[A-Za-z]:`、UNC `//`，符号链接检查 `stat.S_ISLNK(info.external_attr >> 16)`（均归 Zip Slip 类拒绝决策），加密 `info.flag_bits & 0x1` 归加密拒绝，目录条目识别；提供流式复制计数辅助（按 256KB 分块从 `zf.open` 读写字节流并累计真实字节，超 `max_bytes` 立即中止抛 `DomainError('ZIP_LIMIT_EXCEEDED', 400, ...)`，**绝不信任 `ZipInfo.file_size`**）；`select_main_html(candidates, zip_stem)`（忽略 `__MACOSX/`/`.DS_Store`，优先级① 包根目录 `.html`/`.htm` ② 文件名去扩展名等于 ZIP 主文件名 ③ 不在 `_files`/`*_files`/`files`/资源目录下且正文文本量大者，同优先级相对路径字典序最小，返回选定项、是否多候选与候选相对路径列表供 `ZIP_MAIN_HTML_FALLBACK` 警告）；`map_resource_disk_name(index, digest_hex, kind, ext)` 生成 `res-001-a1b2c3d4.png` 类纯 ASCII 安全名（`kind` 决定映射的 `originKind`）",
            "`domain/mhtml_parser.py`：`parse_mhtml_parts(raw: bytes) -> MhtmlParseResult`——标准库 `email.message_from_bytes(raw, policy=email.policy.default)`（非 MIME multipart 或解析失败抛 `MHTML_CORRUPT` 400）；显式栈/递归统计总部件 ≤5000、嵌套深度 ≤10（超限 `MHTML_CORRUPT`）；定位主 `text/html` 部件（优先非资源根正文或根 MIME `start` 参数匹配者，多 HTML 时优先 `Content-Location` 非图片/样式路径者；无则 `MHTML_NO_HTML` 400）；用 `part.get_payload(decode=True)` 正确处理 QP/base64；多别名索引键含原始 `Content-Location`（去空白与尖括号）、相对页面 `urljoin` 绝对化、URL decode 形式、`Content-ID`（去尖括号与 `cid:` 两种形式）；返回主 HTML 原始字节、页面基准候选 URL、内嵌非主 HTML 的 `image/*`/`text/css`/`font/*` 部件列表与未映射统计",
        ],
        out_scope=[
            "本模块不写临时目录、不删除文件、不 import FastAPI（由上层 service 负责落盘位置与失败整批清理）",
            "不递归解压 ZIP 内嵌套 ZIP（防递归炸弹）",
        ],
        impact_ui="无",
        impact_api="内部纯规则模块",
        impact_data="纯内存解析结果 dataclass/TypedDict",
        collab="供文件解析服务 " + ref("file_parse_api") + " 编排调用。",
        impl=[
            "ZIP 流式写入目标临时文件由 service 打开目标文件流后传入本模块辅助函数（或本模块返回迭代块生成器）——保持本模块函数返回明确结果/字节计数，禁止把 ZIP 原始路径拼进任何输出文件路径。",
            "CRC 错误、`BadZipFile` 捕获后统一抛 `DomainError('ZIP_CORRUPT', 400, ...)`。",
        ],
        api_ref="[api-contract.md](../../../tech/api-contract.md) 第 3 节 ZIP/MHTML 错误码、5.4 节主 HTML 定位与资源范围规则",
        arch_ref="[tech-arch.md](../../../tech/tech-arch.md) 2.3 节 `archive_rules`/`mhtml_parser` 公开签名表",
        steps=[
            "实现 `archive_rules.py` 预检与流式计数辅助及主 HTML 排序函数。",
            "实现 `mhtml_parser.py` MIME 遍历限制、解码与多别名索引。",
            "编写纯函数 Pytest 单测（`io.BytesIO` 内存构造）：路径向量（`..`、反斜杠 `..\\`、`C:`、UNC、`//`）、符号链接位、加密 flag、伪造 `file_size` 小但真实流超 50MB、条目 >2000、无 HTML ZIP、损坏 CRC；MHTML 嵌套 QP/base64、`cid:` 与 `Content-Location` 别名命中、部件 >5000/深度 >10、无 `text/html` 部件——全部断言正确 `code`/`http_status` 且 `mypy --strict` 通过。",
        ],
        input_p=ref("be_config_dto") + " 常量/`DomainError`（可与 `temp_store` 串行衔接，但本任务不依赖其 IO）",
        output_p=["`server/app/domain/archive_rules.py`", "`server/app/domain/mhtml_parser.py`", "`server/tests/test_archive_domain.py`"],
        target_stage="文件解析服务 " + ref("file_parse_api"),
        verifs=[
            ("Zip Slip/符号链接/加密/伪造大小炸弹全部按封闭错误码拒绝", "必验（L1 技术）", "运行 `test_archive_domain.py` 全部恶意 ZIP 参数化用例", "`ZIP_SLIP_DETECTED`/`ZIP_ENCRYPTED`/`ZIP_LIMIT_EXCEEDED`/`ZIP_CORRUPT` 均 400 且 `code` 精确匹配场景；流式计数不信伪造 `file_size`", "Agent（Pytest）"),
            ("MHTML QP/base64 解码、别名索引与复杂度限额正确", "必验（L1 技术）", "构造含嵌套 `multipart/related`、QP 软换行、`cid:`/`Content-Location` 与超限部件数的合成 MHTML 测试", "正文与内嵌字节精确还原；原始/绝对化/URL 解码/cid 各别名均能命中同一资源；超 5000 部件或深度 >10 抛 `MHTML_CORRUPT`，缺 HTML 抛 `MHTML_NO_HTML`", "Agent（Pytest）"),
        ],
        gate="在 `server/` 下 `ruff`、`mypy app`、`pytest tests/test_archive_domain.py -W error::DeprecationWarning` 全部 exit 0。",
        criteria=[
            "`archive_rules` 与 `mhtml_parser` 纯规则独立可测，无副作用与 FastAPI 依赖。",
            "所有 ZIP/MHTML 安全边界与多别名索引测试通过。",
        ],
        evid_dir="docs/test/evidence/M1/M1-5D-r1/",
        deps_keys=["be_config_dto"],
        order="排在 `temp_store` 之后（5C 验收通过后的 5D 剩余第 2 个任务；纯规则实现不依赖 store IO，保持顺序串行）。",
        block_next="前置 `temp_store` 未完成前不启动（按顺序） / 启动第一步：实现 `inspect_zip_entry` 路径与属性预检单测。",
        modules=["后端文件与编码解析"],
    )

    out["file_parse_api"] = make_task(
        key="file_parse_api", stage="5D", slice_label="文件解析接口",
        name="文件解析服务 `file_parse_service` 与 API-3 `/files/parse`（含基准优先级与 >10MB 口径）",
        scope="实现 HTML/MHTML/ZIP 上传流式落盘、格式分支与交叉核验、`EmbeddedResource` 映射、场景化状态码与整批失败清理",
        impact_short="`server/app/services/file_parse_service.py`、`server/app/api/files.py`、`server/app/api/router.py`",
        goal="交付 API-3 完整后端文件解析能力，严格对齐 `api-contract.md` v1.2（含 5B 第 6 节澄清口径）。",
        in_scope=[
            "上传流式落临时文件 ≤20MB（边写边计真实字节超限立即删临时文件抛 `PAYLOAD_TOO_LARGE` 413，不信 `UploadFile.size` 自报）；0 字节抛 **`DomainError('INVALID_PARAMS', 400, '上传的文件为空（0 字节）', details={'reason': 'EMPTY_FILE'})`**（**http_status 显式 400**，`api/errors.py` 保证使用自带 `http_status` 不被 422 覆盖）；`forcedCharset` 不在允许枚举时返回 **422** `INVALID_PARAMS`",
            "按 `filename` 小写扩展名分支（`.html/.htm`、`.mhtml/.mht`、`.zip`），其余抛 `UNSUPPORTED_FILE_TYPE` 415；交叉核验真实结构（`.pdf` 魔数 `%PDF-` 或扩展名 `.zip` 无法按 ZIP 打开抛对应错误；不做隐式跨格式猜测），调用 " + ref("archive_domain") + " 解析 ZIP（解压到本次 `resourceSetId` 隔离临时目录，流式计数 ≤50MB/≤2000 项，任一失败整批清理）或 MHTML 或 HTML",
            "`baseUrl` 提取**严格按格式区分优先级**（修正原顺序错误）：**`.html/.htm`** 按 **`<link rel='canonical' href>` → `<meta property='og:url' content>` → Chrome 注释 `<!-- saved from url=(n)URL -->`** 顺序取第一个合法无凭证 http(s) URL（契约 L292）；**`.zip`** 按 **`saved from url` 注释 → `canonical` → `og:url`** 顺序（契约 L294）；**`.mhtml`** 取主 HTML 部件绝对 http(s) `Content-Location`（或页面回退 URL）；找不到均为 **`''`**（绝不伪造 `w2m.local` 或 `127.0.0.1`）并在 `warnings` 附 `NO_BASE_URL`；`title` 取 `<title>` 文本或 `None`；`sourceType` 为 `'html'`/`'mhtml'`/`'zip'`（`.htm` 归 `'html'`）",
            "包内资源提取登记：提取 `image/*`（ZIP 图片扩展名/`资源目录`）、`text/css`、`font/*` 文件；图片魔数非图片的伪图扩展文件跳过按图片登记并计警告；落盘文件名用 `map_resource_disk_name` 安全名经 `store.save_bytes` 保存（`originKind` 按来源用 `'zip-entry'`/`'mhtml-part'`）；**单内嵌资源字节 >10MB 时跳过登记进 `resources` 并计入警告（按 5B 冻结口径执行，绝不抛 500 中断整包解析）**",
            "`EmbeddedResource` 构建：`resourceId`（32 hex）、`kind`（`'image'`/`'stylesheet'`/`'font'`/`'other'`）、`refs`（含包内规范化相对路径、`./`/`../` 原始属性相对形式，扫描主 HTML 的 `src`/`data-src`/`href`/`poster`/`srcset` 候选值与原 `rawAttr` 命中串、URL decode 与 `\\`→`/` 形式，至少 1 个非空）、`resolvedUrl`（用命中该资源的 HTML 原始属性值 `rawAttr` 相对合法 `baseUrl` 按 `urljoin` 解析出的在线 http(s) URL，多值取首个，无合法基准则为 `None`）、`previewUrl`（`/api/v1/resources/<resourceId>`）、`mimeType`（安全 MIME 或 `application/octet-stream`）与 `byteSize`",
            "`warnings` 严格使用契约 `WarningItem` 9 个合法 `code`：`NO_BASE_URL`、`ZIP_MAIN_HTML_FALLBACK`（`details.selected`/`details.candidates` 相对路径无绝对路径）、`LOCAL_RELATIVE_RESOURCE_UNMAPPED`（`details.count` 未映射图片数及超限跳过计数原因）、`MHTML_RESOURCE_UNMAPPED`（`details.count`）、以及编码类 `NON_UTF8_CONVERTED`/`CHARSET_FORCED`/`META_CHARSET_MISMATCH`",
            "整批失败与取消清理：`try ... except BaseException: await store.delete_set(resource_set_id); raise`（覆盖普通异常与 `asyncio.CancelledError`，确保解析中途失败或被前端取消时不留孤儿临时文件/登记项）；`api/files.py` 声明 `file: UploadFile = File(...)` 与 `forced_charset: str | None = Form(default=None, alias='forcedCharset')`，`response_model=FileParseResponse`，薄层调 service",
        ],
        out_scope=[
            "不把 ZIP 内路径拼成磁盘路径、不在响应中返回 `absPath`",
            "不把文件解析错误统一改成 500 或用全局 code→status 字典覆盖 400 `INVALID_PARAMS`",
        ],
        impact_ui="无",
        impact_api="`POST /api/v1/files/parse`（API-3，挂载 `/api/v1`）",
        impact_data="`TempStore` 中的包内临时资源（TTL 30 分钟，失败即清）",
        collab="消费 `archive_domain`/`charset_sniff`/`temp_store`，返回 `FileParseResponse` 供前端 `refs` 匹配与预览/落盘映射。",
        impl=[
            "确认 `api/errors.py` 的 `DomainError` handler 写为 `status_code=err.http_status`（若为 T-025 未覆盖分支在此核对测试 400 断言），并加一条 ASGI 集成测试专门验证 0 字节上传线上返回 HTTP 状态码就是 400（不是 422）且 `error.code='INVALID_PARAMS'`。",
            "`rawAttr → 资源包内路径` 匹配考虑主 HTML 在 ZIP 内的目录前缀（`posixpath` 规范化）与 `./`/`../` 相对关系，使 `refs` 和 `resolvedUrl` 都能准确关联页面原地址。",
        ],
        api_ref="[api-contract.md](../../../tech/api-contract.md) 5.4 节（L292–324 优先级与空文件规则）及第 6 节 5B 细化口径、数据字典 `EmbeddedResource`",
        arch_ref="[tech-arch.md](../../../tech/tech-arch.md) 2.3 节 `file_parse_service` 签名与 10.1 节 P0-2 行",
        steps=[
            "实现 `file_parse_service.py` 上传流式接收、格式分支、精确格式差异化 `baseUrl` 提取与 `EmbeddedResource`（含 >10MB 跳过登记逻辑）组装及 `try/except BaseException` 清理。",
            "实现 `api/files.py` multipart alias 并挂入 `router.py`（确认路由 `response_model_by_alias=True`）。",
            "编写 Pytest ASGI 测试覆盖 P0-1/P0-2 相关用例：UTF-8 `.html`、GBK `.htm`、QP+base64 MHTML（`refs`/`resolvedUrl`/`previewUrl` 齐全）、含 `index_files` 的 ZIP、优先级专项测试（同时含 canonical 与 `saved from url` 且值不同的 `.html` 验证取 **canonical**，同条件 `.zip` 验证取 **注释**）、恶意 ZIP（Zip Slip/链接/加密/超 50MB）失败目录零残留、含一个 12MB 图片加正常图片的 ZIP 验证 12MB 图跳过并警告且其余图正常返回不 500、`.pdf`（含改名 `.zip`）、0 字节（断言 HTTP **400** `INVALID_PARAMS` `details.reason='EMPTY_FILE'`）、非法 `forcedCharset`（422）与解析中途取消无残留。",
        ],
        input_p=ref("archive_domain") + " 解析规则、" + ref("temp_store") + " 存储与 `be_fetch_api` 编码/异常处理",
        output_p=["`server/app/services/file_parse_service.py`", "`server/app/api/files.py`", "`server/app/api/router.py`（追加 files）", "`server/tests/test_files_api.py`"],
        target_stage="API-5 联读与步骤 6 文件导入整合",
        verifs=[
            ("`.html` 与 `.zip` `baseUrl` 优先级严格按契约各自顺序且缺失为 `''`", "必验（L1 技术）", "构造同时含不同值 canonical、`og:url`、`saved from url` 的 `.html` 与 `.zip` 及全不含的文件上传测试", "`.html` 选中 `canonical`（无 canonical 时 `og:url`），`.zip` 选中注释 URL；全无时 `baseUrl=''` 且 `warnings` 含 `NO_BASE_URL`，无伪造 localhost 地址", "Agent（Pytest）"),
            ("0 字节返回 HTTP 400 `INVALID_PARAMS` 而普通参数错误返回 422，且失败整批零残留", "必验（L1 技术）", "ASGI 请求 0 字节文件、非法 `forcedCharset`、重复多余字段、恶意 Zip Slip/超 50MB ZIP 并检查临时根目录", "0 字节响应 HTTP 状态严格 **400**（`code='INVALID_PARAMS'`、`details.reason='EMPTY_FILE'`）；参数枚举错返回 **422** `INVALID_PARAMS`；恶意 ZIP 失败后临时根下本次目录与 `.part` 全部清空", "Agent（Pytest）"),
            ("MHTML/ZIP 资源 `refs`/`resolvedUrl`/`previewUrl` 正确且单资源 >10MB 跳过不 500", "必验（L1 技术）", "上传含 `_files` 图片的 ZIP、QP/base64 MHTML 与含 12MB 图片的 ZIP", "`EmbeddedResource` 7 字段齐全且 `refs` 能匹配 HTML 原属性、`resolvedUrl` 按页面 `baseUrl` 解析、`previewUrl` 为 `/api/v1/resources/<32hex>`；12MB 图未登记但返回 200 含警告，其余图片正常可用；所有 `WarningItem.code` 属于契约 9 枚举", "Agent（Pytest）"),
        ],
        gate="在 `server/` 下 `ruff`、`mypy app`、`pytest -W error::DeprecationWarning` 全部 exit 0。",
        criteria=[
            "`file_parse_service` 与 API-3 完整实现 `.html`/`MHTML`/`.zip` 解析及资源映射，优先级和空文件 400 状态码经线上 ASGI 断言通过。",
            ">10MB 单资源按冻结口径跳过登记警告而不抛 500，任何失败或取消都整批清理无残留。",
        ],
        evid_dir="docs/test/evidence/M1/M1-5D-r1/",
        deps_keys=["temp_store", "archive_domain"],
        order="5D 剩余任务第 3 个，在 `archive_domain` 之后执行。",
        block_next="前置 T-034 未完成前不启动 / 启动第一步：实现 `file_parse_service.py` `baseUrl` 提取与 >10MB 过滤单测。",
        modules=["后端文件与编码解析"],
    )

    out["image_guard"] = make_task(
        key="image_guard", stage="5D", slice_label="图片魔数与SVG",
        name="图片魔数与 SVG fail-closed 安全校验纯规则模块 `image_guard`",
        scope="实现 `domain/image_guard.py`（8 类魔数、HTML 假图识别与 SVG 白名单重序列化）及纯函数安全测试",
        impact_short="`server/app/domain/image_guard.py`",
        goal="独立交付不依赖网络的图片内容真实性与 SVG 安全校验层，杜绝假图落盘和脚本/XXE 注入。",
        in_scope=[
            "`detect_image_format(data: bytes) -> ImageFormat | None`：按字节签名识别 8 类格式返回 `{ ext, mime }`——JPEG `FF D8 FF`→`jpg`/`image/jpeg`；PNG `89 50 4E 47 0D 0A 1A 0A`→`png`；GIF `GIF87a`/`GIF89a`→`gif`；WebP 偏移 0 `RIFF` 且偏移 8 `WEBP`→`webp`；BMP `BM`→`bmp`；AVIF 偏移 4 `ftyp` 且 brand `avif`/`avis`→`avif`；ICO `00 00 01 00`→`ico`/`image/x-icon`；SVG 文本/XML 特征识别后单独走 SVG 流程",
            "`is_html_like(data: bytes) -> bool`：去前导 BOM 与空白后小写检查 `<!doctype html`、`<html`、`<head`、`<body` 等 HTML 特征（识别 HTTP 200 返回的 HTML 防盗链拦截页）",
            "`sanitize_svg_strict(data: bytes) -> bytes`——fail-closed：① 字节 >2MB 直接拒（抛 `SVG_UNSAFE`）；② 解码文本小写预检含 `<!doctype`、`<!entity`、`<script`、`javascript:`、`<foreignobject` 直接拒；③ 用 `defusedxml` 解析（实施时核实 0.7.1 公开函数签名，设置禁止 DTD/实体/外部引用参数，解析失败或实体异常一律拒 `SVG_UNSAFE`）；④ **不信任原树直接序列化**——新建白名单 XML 树，只复制允许的图形标签（如 `svg`/`g`/`path`/`rect`/`circle`/`ellipse`/`line`/`polyline`/`polygon`/`defs`/`linearGradient`/`radialGradient`/`stop`/`text`/`tspan`/`title`/`desc`）与白名单属性（宽高/viewBox/fill/stroke/几何属性/`transform` 等，**剔除一切 `on*` 事件、`style` 中 `url(`/`expression(`、外部 `href`/`xlink:href`（仅允许 `#` 内部锚点引用）与命名空间外脚本元素**）；⑤ 用 `xml.etree.ElementTree` 序列化已验证新树输出干净 SVG bytes",
        ],
        out_scope=[
            "不引入 Pillow 等重图像依赖，不做网络下载，不写磁盘文件（纯字节函数）",
            "绝不保留未验证白名单外的标签/属性或原始 XML 直接 `tostring`",
        ],
        impact_ui="无",
        impact_api="内部纯规则供图片服务与文件内嵌资源校验复用",
        impact_data="纯内存字节处理",
        collab="被 `image_service_api` 在远程/内嵌/本地三分支字节落盘前统一调用。",
        impl=[
            "`defusedxml.ElementTree.fromstring` 的可用关键字参数以安装包 `inspect.signature` 实测为准（不同版本 `forbid_dtd` 支持位置不同），写成测试验证的封装而非盲猜参数。",
            "预检小写匹配放在去实体解析前做双保险，解析阶段彻底禁 DTD/实体防 XXE 读文件。",
        ],
        api_ref="[api-contract.md](../../../tech/api-contract.md) 第 3 节 `SVG_UNSAFE`/`NON_IMAGE_CONTENT` 与第 4 节图片魔数映射表",
        arch_ref="[tech-arch.md](../../../tech/tech-arch.md) 2.3 节 `image_guard` 签名与 10.2 节 NFR 图片落盘安全",
        steps=[
            "实现 `detect_image_format` 与 `is_html_like`。",
            "实现 `sanitize_svg_strict` 预检、`defusedxml` 安全解析与白名单新树重序列化。",
            "编写 Pytest 纯单测：8 类最小合法魔数字节（含 `wx_fmt` 无扩展名内容）识别正确扩展与 MIME、HTML 带/不带 BOM 伪装图识别、截断伪魔数；安全 SVG 清洗后无危险属性；6+ 恶意 SVG（含 script/onload/javascript:/foreignObject/DOCTYPE/ENTITY `file:///C:/Windows/win.ini` XXE/外部 href/`style url(`）全部拒绝或不含外部实体内容（断言不含 win.ini 内容、零网络/文件读取）。",
        ],
        input_p=ref("be_config_dto") + " `DomainError`/常量与 `defusedxml==0.7.1`",
        output_p=["`server/app/domain/image_guard.py`", "`server/tests/test_image_guard.py`"],
        target_stage="图片批量下载服务 " + ref("image_service_api"),
        verifs=[
            ("8 类魔数识别与 HTML/伪图拒绝精确（不信 Content-Type/URL 后缀）", "必验（L1 技术）", "参数化测试 8 类魔数样本、HTML 假图、随机二进制与截断头", "JPEG/PNG 等 `ext` 与 `mime` 全部匹配第 4 节表；HTML 头 `is_html_like` 为 true 且非真实位图格式", "Agent（Pytest）"),
            ("SVG fail-closed 拒绝 XXE/脚本/外链且不泄漏本地文件内容", "必验（L1 技术）", "运行全部恶意 SVG 参数化测试并检查拒绝码与输出字节", "恶意 SVG 统一抛 `SVG_UNSAFE` 不返回脏字节；安全 SVG 输出经重序列化后无 `on*`/`script`/`javascript:`/外部 `href`；XXE payload 不含 `win.ini` 文本", "Agent（Pytest）"),
        ],
        gate="在 `server/` 下 `ruff`、`mypy app`、`pytest tests/test_image_guard.py -W error::DeprecationWarning` 全部 exit 0。",
        criteria=[
            "`image_guard` 为纯规则模块，魔数与 SVG 安全测试全部通过。",
            "SVG 采用白名单新树重序列化而非直接输出解析树，XXE 与外链向量全被拒。",
        ],
        evid_dir="docs/test/evidence/M1/M1-5D-r1/",
        deps_keys=["be_config_dto"],
        order="排在 `file_parse_api` 之后（5D 剩余第 4 个任务，内聚纯规则模块；文件服务若已内联简单校验在此处统一收口复用，不重复实现）。",
        block_next="前置 `file_parse_api` 未完成前不启动（按顺序） / 启动第一步：实现魔数识别参数化测试。",
        modules=["临时资源与图片下载"],
    )

    out["image_service_api"] = make_task(
        key="image_service_api", stage="5D", slice_label="图片下载接口",
        name="图片批量下载服务 `image_service` 与 API-4 `/images/download`（顺序对齐与全字段）",
        scope="实现三分支图片获取编排、并发/限额/防盗链/缓存复制、严格按请求顺序返回 11 字段结果与 API-4 路由",
        impact_short="`server/app/services/image_service.py`、`server/app/api/images.py`、`api/deps.py`",
        goal="交付安全、保序、字段完全对齐契约的图片批量处理接口，杜绝图片张冠李戴和跨批次缓存失效。",
        in_scope=[
            "整体参数校验（非法整批抛 4xx 不执行）：`items` 空抛 `BATCH_EMPTY`（400）、`len(items) > 200` 抛 `BATCH_ITEMS_EXCEEDED`（400）；`clientKey` 重复或超长、缺必填子字段等结构错由 DTO/校验抛 **422** `INVALID_PARAMS`（DTO 约束 `dataUri` ≤14,000,000 字符）",
            "三分支获取原始字节：① `url`：先调 `store.find_cached_image`（内部已重查当次 `allowPrivate` 策略，抛出的 `SSRF_BLOCKED`/`INVALID_URL` 直接记该项 `failed`），命中缓存时**读取源字节并调 `store.save_bytes` 写入当前新 `batchId` 目录生成新 `resourceId`（独立 TTL），标记 `from_cache=True`** 不访问外网；未命中走 `safe_get_stream`（桌面 UA、首次不带 Referer，HTTP 403 且 `baseUrl` 为合法 http(s) 时用 `Referer: baseUrl` 重试一次共享 15s 预算，每跳 SSRF）；② `data`：严格校验 `data:image/...;base64,` 前缀与 `b64decode(validate=True)`，解码字节走同一魔数/SVG 校验与落盘，失败记 `INVALID_DATA_URI` 或对应格式错，**零外网**；③ `resource`：用 `store.get_readable_record(sourceResourceId)` 读字节（捕获不存在/过期错误原码转单项 `failed`）走同一校验落盘，**零外网**（`url` 字段若误传非空也忽略绝不请求）",
            "统一格式与落盘：先 `is_html_like` 或非魔数识别——HTML/假图判 `NON_IMAGE_CONTENT`，非白名单位图判 `UNSUPPORTED_IMAGE_FORMAT`；SVG 调 `sanitize_svg_strict`（失败 `SVG_UNSAFE` 不落盘）；落盘扩展名**只由魔数识别决定**（如 `wx_fmt` 无后缀落 `.jpg`），文件名 `img-<三位序号>-<sha256前8位>.<ext>`（纯 ASCII 无目录），交 `store.save_bytes` 原子写入（`originKind` 远程为 `'downloaded-image'`、`data:` 为 `'data-image'`）",
            "并发、限额与取消：单批 `asyncio.Semaphore(image_concurrency)`（默认 5，上限 ≤6）叠加 `pinned_http` 全局信号量 20；单张流式 ≤10MB（捕获 `pinned_http` 的 `PAYLOAD_TOO_LARGE` **翻译为单项 `IMAGE_TOO_LARGE`** 并删残片）；本批累计落盘字节 ≤100MB（共享计数锁，超额未开始项记 `BATCH_BYTES_LIMIT_REACHED`）与批次墙钟 **120s** deadline（记 `BATCH_DEADLINE_EXCEEDED`），两者均计入 `summary.skipped`（属于 `failed` 子集）；捕获 `asyncio.CancelledError` 先取消未完成任务并清理临时 `.part` 再原样 `raise`（不吞取消）",
            "**输出保序与完整 11 字段（关键硬约束）**：每个并发任务把结果放入以**请求索引 `index`** 为键的预分配结果槽位（`results[idx] = itemResult`），全部结束后按索引顺序展开——严格保证**响应 `items` 顺序与请求 `items` 顺序一一对应且 `items[i].clientKey == 请求.items[i].clientKey`**；每个 `ImageItemResult` 严格 11 键：`clientKey`（原样回传）、`status`（`'ready'`/`'failed'`）、`fileName`、`relativePath`（`images/<fileName>`）、`mimeType`、`ext`、`byteSize`（`ready` ≥1、`failed` 为 `0`）、`resourceId`、`previewUrl`（ready 时 `/api/v1/resources/<id>`，`failed` 全为 `null`）、**`fromCache`（必填 bool，缓存复制命中为 `True` 否则 `False`）**、`error`（`ready` 为 `None`，`failed` 为 `{'code','message','details'}` 且 `code` 在契约允许码内）；`ImageBatchResponse` 严格 3 键 `batchId`（本次新批次 32 hex）、`items`、`summary`（恒等式 `summary.total == len(items)` 且 `summary.ready + summary.failed == summary.total`）",
            "`api/deps.py` 定义 `get_temp_store`（从 `request.app.state.temp_store` 取**应用级共享单例**，缺失时懒初始化挂载到 `app.state`，测试用 `app.dependency_overrides` 注入 `tmp_path` 实例），`api/images.py` 薄路由挂入 `router.py`",
        ],
        out_scope=[
            "图片单项失败绝不作为整批 4xx/5xx（只有整体参数非法才是非 200）",
            "绝不直接返回未按请求顺序重排的并发完成队列结果",
        ],
        impact_ui="无",
        impact_api="`POST /api/v1/images/download`（API-4，11 字段 `ImageItemResult` 与 `batchId`）",
        impact_data="`TempStore` 中的图片批次目录文件与缓存索引",
        collab="复用 `image_guard`、`pinned_http.safe_get_stream` 与 `temp_store` 的复制缓存接口，供前端 controller 10 项子批调度。",
        impl=[
            "写专用并发乱序压力测试：让第 1 个请求 URL 响应故意延迟 500ms、第 2 个 10ms、第 3 个 50ms 且内容颜色/字节不同，断言返回 `items` 顺序与 `clientKey` 仍严格与请求位置一致且各对应自己的字节文件名。",
            "图片单项 `error.code` 只用契约整体适用码与 7 个补充单项码（禁止出现 `PAYLOAD_TOO_LARGE` 作为单项码）。",
        ],
        api_ref="[api-contract.md](../../../tech/api-contract.md) 5.5 节（L333–427 全部字段/顺序/缓存/错误规则）与第 3 节单项错误码表",
        arch_ref="[tech-arch.md](../../../tech/tech-arch.md) 2.3 节 `image_service` 契约与 10.1 节 P0-9 承接",
        steps=[
            "实现 `api/deps.py` `get_temp_store` 单例与 `image_service.py` 整体校验/三分支获取（含缓存复制 `from_cache=True`）与统一魔数/落盘封装。",
            "实现并发槽位保序收集、信号量/累计 100MB/deadline 120s/取消清理与 11 字段结果组装（显式 `ImageItemResult` DTO 构造编译期/校验期防漏字段）。",
            "实现 `api/images.py` 挂路由并写 Pytest ASGI 测试：无后缀 `wx_fmt` JPEG 落 `.jpg` 且 `relativePath` 为 `images/img-...jpg`、防盗链两次 403/403→200 计数与总预算、HTML 假图不落盘 `NON_IMAGE_CONTENT`、内网默认拒（`SSRF_BLOCKED` 单项 200 非整批 403）/开内网放行/链路本地恒拒、`data` 与 `resource` 断外网零请求落盘、`0`/`201` 项整批 400 与重复 `clientKey` 422、3/10 失败混合与全内网拒仍 HTTP 200 且 `summary.total==ready+failed`、`batchId`/`relativePath`/`fromCache` 字段存在、**并发乱序保序与 `clientKey` 双保险测试**、缓存命中后删除原批次仍可 API-5 读新 `resourceId`、取消后无 `.part` 残留。",
        ],
        input_p=ref("image_guard") + "、" + ref("temp_store") + " 与 `be_ssrf` `safe_get_stream` 全部就绪",
        output_p=["`server/app/services/image_service.py`", "`server/app/api/images.py`", "`server/app/api/deps.py`", "`server/app/api/router.py`（追加 images）", "`server/tests/test_images_api.py`"],
        target_stage="步骤 6 图片与导出整合（T-042）",
        verifs=[
            ("并发返回严格按请求顺序且 `clientKey` 一一对应（防张冠李戴）", "必验（L1 技术）", "构造 20 个不同延迟（随机/倒序延迟）与不同内容的图片请求并发执行 API-4", "返回 `items.length == 请求长度`，每个 `items[i].clientKey === 请求.items[i].clientKey`，且每个 `ready` 项落盘字节就是该请求 URL 对应的图片字节（逐一用 API-5 拉取比对）；`batchId` 为 32 hex 新 ID", "Agent（Pytest）"),
            ("`ImageItemResult` 11 字段与 `ImageBatchResponse` 3 字段完全符合契约（含 `relativePath`/`fromCache`）", "必验（L1 技术）", "解析 200 响应 JSON 断言每键存在性与可空性规则", "`ImageItemResult` 恰 11 键（`relativePath` 而非 `localPath`）、`ImageBatchResponse` 恰 `batchId`/`items`/`summary`；`ready` 时 `byteSize`≥1 且 `error=null`，`failed` 时路径相关字段全 null、`byteSize=0` 且 `error.code` 合法；`summary` 恒等式成立", "Agent（Pytest）"),
            ("SSRF 单次授权、防盗链重试、内嵌零外网、假图拒绝与限额取消全通过", "必验（L1 技术）", "运行内网开关 true/false、链路本地、`file:`、防盗链 403 重试、`data`/`resource` 零外网、假图、201/0 项、超 10MB/累计/deadline 与取消测试", "安全拦截零 TCP 到达；防盗链重试恰 1 次共享 15s；内嵌/本地资源外网请求数 0；假图 `NON_IMAGE_CONTENT` 不写假文件；超限额对应 `IMAGE_TOO_LARGE`/`BATCH_BYTES_LIMIT_REACHED`/`BATCH_DEADLINE_EXCEEDED` 且计入 `skipped`；取消无 `.part` 残留", "Agent（Pytest）"),
            ("缓存命中复制到新批次拥有独立 TTL 且 `fromCache=true`（契约 L425）", "必验（L1 技术）", "先下载同一 URL 成功，再第二次请求命中缓存；删除第一批目录/推进 TTL 后通过新 `resourceId` 拉字节", "第二次响应 `fromCache=true` 且返回**新的** `resourceId` 位于新 `batchId` 目录（未发外网请求）；删除旧批次资源后新 `resourceId` 依然返回完整正确字节", "Agent（Pytest）"),
        ],
        gate="在 `server/` 下 `ruff`、`mypy app`、`pytest -W error::DeprecationWarning` 全部 exit 0。",
        criteria=[
            "API-4 并发输出严格按请求顺序排列且 `clientKey` 双保险，11 字段与 `batchId`/`summary` 100% 符合数据字典。",
            "缓存命中复制到新批次独立 TTL 并返回 `fromCache=true`；三分支安全与限额/取消全部验证通过。",
        ],
        evid_dir="docs/test/evidence/M1/M1-5D-r1/",
        deps_keys=["image_guard", "temp_store"],
        order="5D 剩余任务第 5 个，在 `image_guard` 与 `temp_store` 均完成后执行。",
        block_next="前置 `image_guard`/`temp_store` 未完成前不启动 / 启动第一步：实现并发索引槽位收集器与三分支单测。",
        modules=["临时资源与图片下载", "后端安全出站"],
    )

    out["app_assembly"] = make_task(
        key="app_assembly", stage="5D", slice_label="应用装配与托管",
        name="API-5、安全/限体中间件、缓存策略、CORS、SPA 托管与 `main.py` 生命周期总装",
        scope="实现受控资源读取 API-5、安全响应头与 25MB JSON 限制、静态缓存头、CORS、SPA 回退边界与 `lifespan` 清理",
        impact_short="`server/app/api/resources.py`、`router.py`、`main.py`、`api/errors.py`",
        goal="完成 FastAPI 应用完整契约装配，使全部安全响应头、静态缓存、请求上限和生命周期行为 100% 符合契约 2.5/5.6 节。",
        in_scope=[
            "`api/health.py`（已在 URL 阶段建立）复核返回精确 `{status:'ok', version: <与 pyproject.toml version 一致>, apiVersion:'v1'}` 与 `Cache-Control: no-store`",
            "`api/resources.py`：`GET /api/v1/resources/{resourceId}`（API-5）——按契约 L436 5 步调用 `store.get_readable_record`；流式返回文件字节，安全 MIME 白名单**严格按契约 L101**：安全位图（`image/png`/`image/jpeg`/`image/gif`/`image/webp`/`image/avif`/`image/bmp`/`image/x-icon`）、经重序列化的安全 `image/svg+xml`、`text/css` 与字体 `font/woff2`/`font/woff`/`font/ttf` 允许，HTML/JS/XML/未过校验 SVG 等一律返回 **`application/octet-stream`**（配 `nosniff`）；响应头含 `Content-Type`、`Content-Length`（真实字节数）、`Cache-Control: no-store`、`Content-Disposition: inline; filename='<仅 [A-Za-z0-9._-] 且不以点开头的文件名>'`；不支持 `If-None-Match`（返回实读字节不发 304，防存活终检被缓存欺骗）；读取期客户端断开关闭文件句柄",
            "**JSON 请求体 ≤25MB 硬上限中间件**：对请求检查 `Content-Length` 预检与无长度时流式读取计数（注意 Starlette 接收 body 方式：用中间件包装 `receive` 累计 `body` 字节超 **25MB（25*1024*1024）** 立即返回 **413 `PAYLOAD_TOO_LARGE`** JSON 错误体而不进入路由解析），multipart 仍由 service 流式 ≤20MB 控制（25MB 整体 JSON 限制主要防超大 JSON 内存驻留）",
            "**安全响应头与缓存策略（契约 L99–103 全覆盖）**：① 全部响应设置 `X-Content-Type-Options: nosniff` 和 **`Referrer-Policy: no-referrer`** 及 `X-Request-Id`；② 主文档/静态页（非 `/api` HTML 响应）加 **`X-Frame-Options: SAMEORIGIN`**；③ 所有 `/api/v1/*` JSON 接口加 **`Cache-Control: no-store`**；④ `SpaStaticFiles` 对带内容哈希的 `/assets/*` 响应加 **`Cache-Control: public, max-age=31536000, immutable`**，对 `index.html`（含 SPA 回退）加 **`Cache-Control: no-cache`**；⑤ **不设 restrictive `img-src` HTTP CSP 头**（防 iframe `srcdoc` 继承误拦在线图，契约 L103 明确取舍）",
            "CORS 与路由：`CORSMiddleware` 精确 `allow_origins=['http://127.0.0.1:5180']`、`allow_credentials=False`、`allow_methods=['GET','POST','OPTIONS']`、`allow_headers=['Content-Type','X-Request-Id']`（禁 `*`；按 5B 第 6 节约定可非破坏性设置 `expose_headers=['X-Request-Id']` 并在契约同步文字说明）；`api/router.py` 聚合全部 5 接口于 `/api/v1`，`include_router` 注册在 `app.mount('/', SpaStaticFiles)` **之前**；`SpaStaticFiles` 判断前把 `\\` 替换为 `/`，`/api` 及 `/api/...` 未匹配（含反斜杠变体）一律返回 JSON `404 NOT_FOUND` 不回退 HTML；非 `/api` 回退 `index.html`；`web/dist` 未构建时非 `/api` 返回 JSON 构建提示（不抛 500），`/api/v1/*` 正常可用；`web/dist` 由 `Path(__file__).resolve().parents[2] / 'web' / 'dist'` 定位（测试可 monkeypatch）",
            "`lifespan` 与异常统一：`main.py` 使用 `lifespan` 启动时 `setup_logging`（日志目录放 `settings.temp_dir / '_logs'` 不写仓库）与 `app.state.temp_store = TempStore(settings)`、`await store.startup_sweep()`、启动 60s `cleanup_expired` 后台任务；关闭时取消并 await 周期任务、`await store.close()`；全局异常处理（`DomainError` 用自带 `http_status`、空文件 400 不被覆盖；`RequestValidationError`→422 `INVALID_PARAMS`；`HTTPException`→统一格式（`/api` 未匹配为 `404 NOT_FOUND`）；兜底 `Exception`→500 `INTERNAL_ERROR` 不泄露堆栈），所有错误响应四键齐全且 `requestId` 与响应头 `X-Request-Id` 完全一致非空",
        ],
        out_scope=[
            "CORS 绝不 `allow_origins=['*']` 或允许凭证；不给 `/api` 未知路径回退 HTML",
            "不在日志目录位置写到仓库工作目录，不启用多 `--workers` 跑本地交付",
        ],
        impact_ui="同源托管 `web/dist` 静态文件与回退",
        impact_api="完整挂载 `/api/v1` 全部 5 个接口与 `SpaStaticFiles`",
        impact_data="`app.state.temp_store` 生命周期与日志文件（`temp_dir/_logs`）",
        collab="总装全部 5D 路由和存储服务，供 5D 全量收口冒烟与步骤 6/7/8 测试运行。",
        impl=[
            "中间件顺序确保 `X-Request-Id` 最先生成并放入 ContextVar（最后 `add_middleware` 最外层），CORS 预检 OPTIONS 与异常响应也带正确请求 ID 与 `nosniff`/`Referrer-Policy`。",
            "25MB 中间件对 `Content-Length > 25MB` 直接返回 413 JSON，对流式 chunked 请求包装 `receive` 超限时抛受控异常或短路响应，测试覆盖两种方式。",
        ],
        api_ref="[api-contract.md](../../../tech/api-contract.md) 2.3/2.4/2.5/2.6 节、5.2/5.6 节与第 3 节 `NOT_FOUND`/`PAYLOAD_TOO_LARGE`",
        arch_ref="[tech-arch.md](../../../tech/tech-arch.md) 2.3 节 `main.py`/`api` 契约与 14.1 节单端口同源托管",
        steps=[
            "实现 `api/resources.py`（MIME 白名单、Content-Disposition 安全名、`no-store` 与无 304）并挂全 5 子路由到 `router.py`。",
            "实现安全头/25MB JSON 限体/请求 ID 中间件与精确 CORS，完成 `SpaStaticFiles` 缓存头与回退隔离及 `lifespan` 装配。",
            "编写 Pytest（`httpx.ASGITransport` + `lifespan_context`）验证：OpenAPI paths 精确等于 5 个接口路径；health ≤200ms 三字段精确；API-5 各错误与路径参数忽略（`?path=../../` 无效）和安全 MIME（HTML 强制 octet-stream）；全响应含 `nosniff`/`Referrer-Policy`/`X-Request-Id`，主页面含 `X-Frame-Options: SAMEORIGIN`，API JSON 含 `no-store`，`/assets/x.js` 为 `immutable` 而 `index.html` 为 `no-cache` 且无 restrictive `img-src`；>25MB JSON body 返回 413 `PAYLOAD_TOO_LARGE`；CORS 白名单/非白名单行为；`/api` 与反斜杠变体均 JSON 404 非 HTML；空文件上传 HTTP 仍为 400（不被中间件覆盖）；`lifespan` 启动清理与退出 task 取消/目录清理完整。",
        ],
        input_p="5D 全部接口子模块（health/fetch/files/images）与 `temp_store` 就绪",
        output_p=["`server/app/api/resources.py`", "`server/app/api/router.py`", "`server/app/main.py`", "`server/tests/test_app_assembly.py`"],
        target_stage="5D 全量收口冒烟与步骤 6～8 运行",
        verifs=[
            ("OpenAPI 精确 5 接口与 API-1/API-5 契约响应（含 MIME/缓存/无 304）", "必验（L1 技术）", "检查 `app.openapi()['paths']` 键集合，ASGI 请求 health、有效/过期/伪造资源与 `?path=` 参数", "paths 恰为 5 个契约路径；health 含 `status`/`version`/`apiVersion`；API-5 返回正确字节与 `Content-Length`/`no-store`/`nosniff` 且 HTML 类 MIME 强制 `application/octet-stream`，过期/非法/不存在错误码精确", "Agent（Pytest）"),
            ("2.5 节全部安全头与静态缓存策略、25MB JSON 硬上限经测试验证", "必验（L1 技术）", "请求 `/`、`/assets/app.js`、`/api/v1/health` 与 >25MB JSON POST（Content-Length 和流式两种），断言响应头与状态码", "所有响应含 `X-Content-Type-Options: nosniff` 与 `Referrer-Policy: no-referrer`；主页含 `X-Frame-Options: SAMEORIGIN` 且无 restrictive `img-src` CSP；API JSON 含 `Cache-Control: no-store`；`/assets/*` 为 `public, max-age=31536000, immutable`、`index.html` 为 `no-cache`；>25MB JSON 返回 413 `PAYLOAD_TOO_LARGE`", "Agent（Pytest）"),
            ("CORS、`/api`（含反斜杠）JSON 404、SPA 回退、错误四键与 lifespan 清理全部达标", "必验（L1 技术）", "发送跨域预检（白名单/恶意 Origin）、`/api/v1/unknown` 与 `/api\\v1\\x`、深层前端路由与 lifespan 测试", "无 `ACAO:*`、非白名单无 ACAO 头；所有 `/api` 变体未匹配返回 JSON `404 NOT_FOUND` 绝不回 HTML；SPA 回退 `index.html`；错误 `requestId` 非空且与响应头一致；lifespan 退出后无未取消后台 task 残留", "Agent（Pytest）"),
        ],
        gate="在 `server/` 下 `ruff`、`mypy app`、`pytest -W error::DeprecationWarning` 全部 exit 0。",
        criteria=[
            "全部 2.5 节安全响应头与静态缓存策略、25MB JSON 上限中间件落地并有精确测试断言。",
            "5 接口聚合、`/api` JSON 404 与 `SpaStaticFiles` 回退边界、CORS 精确白名单与生命周期清理完整闭环。",
        ],
        evid_dir="docs/test/evidence/M1/M1-5D-r1/",
        deps_keys=["file_parse_api", "image_service_api", "be_fetch_api"],
        order="5D 剩余任务第 6 个，在所有业务子路由（health/fetch/files/images）完成后执行总装。",
        block_next="前置 API-3/API-4 未挂载前不启动 / 启动第一步：实现 `resources.py` 并核对全部 5 个路由注册顺序。",
        modules=["后端契约与接口装配", "临时资源与图片下载"],
    )

    t = adapt_old("T-030", "be_quality_close", "5D", ["app_assembly"])
    t["verifs"] = [
        ("dotenv 示例与本地配置共享键完全一致且忽略规则正确", "必验（L1 技术）", "脚本解析 `server/.env.example` 与 `server/.env.dev` 键集合并执行 `git check-ignore` 检查两文件", "两文件键集合完全相等且覆盖全部 `W2M_*` 键；`.env.example` 无真实凭证不被忽略，`.env.dev` 被忽略", "Agent（Python 脚本）"),
        ("后端全量 lint、strict 类型检查与全量 pytest 零弃用警告全部 exit 0", "必验（L1 技术）", "在 `server/` 目录运行 `uv run ruff check .`、`uv run mypy app`、`uv run pytest -W error::DeprecationWarning` 并保存 `.txt` 输出", "三条命令全部 exit 0、测试通过率 100%、零 DeprecationWarning", "Agent（命令行）"),
        ("真实 `127.0.0.1:18080` 运行冒烟：health、安全头（含 Referrer-Policy/XFO）、JSON 404、内存 ≤150MB 与干净退出", "必验（L1 技术）", "启动 uvicorn 后请求 `/api/v1/health`、根路径（若已构建前端）与未知 `/api` 路径，测监听地址与 WorkingSet 后正常停止", "监听 `LocalAddress='127.0.0.1'`；health 200 三字段 ≤200ms；响应含 `nosniff`、`Referrer-Policy: no-referrer` 与非空 `X-Request-Id`（HTML 页含 `X-Frame-Options: SAMEORIGIN`）；未知 API JSON 404；WorkingSet ≤150MB（记录实测值）；停止后无 `spawn_main` 残留且 18080 释放", "Agent（PowerShell + HTTP 实测）"),
    ]
    t["criteria"].append("冒烟断言包含契约 2.5 节 `Referrer-Policy: no-referrer` 与页面 `X-Frame-Options: SAMEORIGIN` 响应头。")
    t["order"] = (
        "5D 收口任务（5D 剩余最后 1 个任务）。前置步骤 5C 整阶段已验收通过且全部 5D 任务完成；"
        "全量门控与真实端口冒烟通过后，提交 **5D 整阶段用户验收（`M1-5D-r1`）** 并停在 `待验收 + 待结论`（通过后进入步骤 6）。"
    )
    out["be_quality_close"] = t
    return out
