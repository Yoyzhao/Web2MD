# API 契约与数据字典 — Web2MD

- 版本：`v1.2`（5B 字段级细化已生效版本：第 1～5 节与数据字典保持 `v1.1` 已验收基线零改动，新增第 6 节已随 `M1-5B-r2` 于 2026-12-25 经用户验收通过正式生效）
- 日期：2026-12-25
- 关联需求基线：[PRD v0.7（已定稿冻结）](../prd/prd.md) 第 4 章、第 5 章与 P0-1/P0-2/P0-5/P0-7/P0-9/P0-10
- 关联文档：[技术架构](tech-arch.md)、[开发环境信息](../info/dev/dev-info.md)、[项目规则](../rules/project-rules.md)
- 适用范围：Web2MD M1 后端 `/api/v1` 全部 HTTP 接口、统一错误模型、安全响应头、跨域/超时/幂等/取消/兼容约定、前后端共享核心类型与数据字典
- 文档生命周期状态：活跃
- 生效依据：第 1～5 节与数据字典已于 2026-12-24 随 [M1-3-r2](../plan/project-progress.md#m1-3-r2) 经用户明确验收通过正式生效（全局契约与数据字典基线 v1.1，本版原样保留）；第 6 节字段级细化（v1.2）已随 [M1-5B-r2](../plan/project-progress.md#m1-5b-r2) 于 2026-12-25 经用户原话「验收通过 5B」正式验收通过并正式生效（前一候选 `M1-5B-r1` 经复核失效保留备查）
- 阶段与验收状态：统一引用 [project-progress.md](../plan/project-progress.md)，本文档不另建验收状态字段
- 修订说明（2026-12-24）：本轮随架构评审 `M1-3-r2` 更新生效验收锚点与版本号；`P0` 接口路径、HTTP 方法、字段定义与错误码体系未发生语义变更（评审修复集中在浏览器内部流水线规则与预览 `srcdoc` 构造，不涉及后端 API 结构）。
- 修订说明（2026-12-25，v1.2 提交候选，`M1-5B-r2`）：仅在文末新增第 6 节「5B 字段级契约细化与冻结记录」并更新头部版本/日期/生效说明；第 1～5 节全部规则与表格、数据字典既有 166 行零删改（与 Git `HEAD` 中 v1.1 原件逐行 diff 证明），不改变 `/api/v1`、camelCase、错误封装、`allowPrivate` 单次模型与封闭错误码体系，不触发步骤 3 回退条件。`M1-5B-r1` 提交后按用户要求只读复核发现第 6 节内部模型/示例/措辞修订项（`UiRecoveryAction` 与 `recoveryActions` 承载、`source` 与 `key` 同源、6.2.3 补 3 键、`hasUserInfo` 自包含定义、警告生命周期细则精确化），经用户确认「全修并提 r2」后在第 6 节内完成修订并随 `M1-5B-r2` 提交并已于 2026-12-25 经用户验收通过正式生效；`M1-5B-r1` 已失效、原快照保留备查。

---

## 1. 定位与 5B 移交边界

- **职责切分（硬边界）**：Turndown 转换、正文提取、去噪清洗、Markdown 渲染与导出文件组装**全部在前端浏览器执行**，前后端之间**不存在**“提交 HTML 换取 Markdown”的转换接口（PRD 第 5 章）。后端只提供五类能力：健康检查、URL 安全静态抓取、网页文件解包与编码归一化、图片批量安全下载/落盘、受控临时资源读取。
- **步骤 3 与步骤 5B 的分工**：步骤 3 定义全局 API 规范（前缀、命名、错误封装与错误码体系、无鉴权本地边界、CORS、安全头、超时/重试/幂等/取消/兼容规则）、五个接口的方法/路径与核心输入输出模型、数据字典骨架与核心实体字段。步骤 5B 在本规范内细化字段级共享契约（如前端表单校验提示映射、`zod` 客户端 schema 细节、点选/导出确认交互所需的非破坏性可选字段）并冻结共享契约。
- **不回溯失效条件（按 `22-stage-gates.md` 第三节）**：5B 在本全局规范内的字段级细化与冻结**不回溯使步骤 3 失效**；只有改变全局 API 规范（如 `/api/v1` 前缀或 camelCase 映射规则）、鉴权/权限边界（引入登录或改变 `allowPrivate` 单次授权模型）、统一错误码封装/核心错误语义或核心数据模型/数据字典语义时，才按回退规则回到步骤 3 并评估下游阶段失效。
- **无旧消费者兼容包袱**：前后端同仓库内部联发，无外部第三方调用方、无历史客户端或持久化历史数据。仍需防止“浏览器打开旧页面 + 后端已重启为新版本”的版本错配：前端对每个接口响应执行 `zod` schema 边界解析，解析失败返回明确业务错误提示“后端响应格式异常或与当前页面版本不一致，请刷新页面重试”，绝不静默使用残缺字段。

## 2. 全局交互规范

### 2.1 路径、编码与字段命名

- **路径前缀**：所有业务与健康接口统一挂载在 `/api/v1` 下；接口 URL 不含文件扩展名，资源定位使用路径参数（`/resources/{resourceId}`），筛选/开关参数放 JSON 请求体或明确的表单字段，不使用冗长查询字符串传业务正文。
- **字符编码与换行**：JSON 请求与响应均为 UTF-8（响应 `Content-Type: application/json; charset=utf-8`）；字符串值中的换行在写入文件/导出时统一规范为 LF（`\n`）；下载的 `.md` 文件为 **UTF-8 无 BOM**。
- **字段命名跨层映射**：
  - Python 模型与内部代码字段统一 `snake_case`（如 `allow_private`、`forced_charset`、`client_key`、`source_resource_id`）。
  - HTTP JSON 线上键名与 multipart 表单字段名统一 **`camelCase`**（如 `allowPrivate`、`forcedCharset`、`clientKey`、`sourceResourceId`）。
  - 后端 Pydantic v2 基类统一配置：
    ```python
    def to_camel(s: str) -> str:
        head, *tail = s.split("_")
        return head + "".join(part.capitalize() for part in tail)

    class ContractModel(BaseModel):
        model_config = ConfigDict(
            alias_generator=to_camel,
            populate_by_name=True,
            serialize_by_alias=True,
            extra="forbid",
        )
    ```
  - FastAPI 路由声明 `response_model=...` 时保持 `response_model_by_alias=True`（FastAPI 默认 True，实现与契约测试中显式断言）；自定义 `JSONResponse` 异常处理器返回错误体时键名本身即全小写或 camelCase（`error`、`code`、`message`、`details`、`requestId`），手写映射后与数据字典一致。
  - 请求模型配置 `extra="forbid"`：调用方多传未知字段或拼错键名直接返回 `422 INVALID_PARAMS`（`details.issues` 列出字段路径），防止客户端以为传了 `allowPrivate` 实际因拼错被静默忽略导致安全边界误判。
- **表单接口字段名**：`POST /api/v1/files/parse` 的 multipart 字段名为 `file` 与可选 `forcedCharset`（camelCase），后端形参用 `forced_charset: str | None = Form(default=None, alias="forcedCharset")` 显式映射。

### 2.2 鉴权、网络暴露与 `allowPrivate` 授权边界

- **无登录鉴权**：本地/内网个人工具仅单一使用者角色，不实现账号、Session、JWT、API Key（PRD 2.2、3.2）。
- **默认绑定回环**：后端默认监听 `127.0.0.1`（配置项 `W2M_HOST` 默认 `127.0.0.1`），仅本机进程与浏览器可访问。若用户主动把 `W2M_HOST` 改为 `0.0.0.0`（局域网可达），启动时打印醒目安全警告（“局域网其他机器可调用本工具并借内网开关探测内网”），步骤 9/运行说明同步说明该风险与防火墙建议；API 无鉴权即代表该暴露面上任何访问者拥有同等操作权。
- **内网访问单次授权 `allowPrivate`**：
  - 默认值恒为 `false`，由每次 HTTP 请求体显式传入；**后端绝不持久化、绝不写入全局状态、绝不作为下次请求默认值**；前端也**不把 `allowPrivate` 存入 `localStorage`**（刷新/重开页面回到 `false`）。
  - `allowPrivate=true` 仅放行环回（`127.0.0.0/8`、`::1/128`）、私网（`10.0.0.0/8`、`172.16.0.0/12`、`192.168.0.0/16`、`fc00::/7`）与 CGNAT（`100.64.0.0/10`）地址段，且**对本次请求整条重定向链（≤5 跳）一致生效**（公网重定向到内网或内网重定向到公网都逐跳按同一开关判定）。
  - 即使 `allowPrivate=true` 也**恒拒**：协议非 `http`/`https`（`file:`、`ftp:`、`javascript:`、`data:` 页面抓取等）、链路本地地址（`169.254.0.0/16`、`fe80::/10`，含云元数据 `169.254.169.254`）、未指定地址（`0.0.0.0`、`::`）、组播地址，以及无法解析出全局单播/已授权网段的地址。IPv4-mapped IPv6（如 `::ffff:127.0.0.1`）必须先解包为 IPv4 再按上述规则判定。

### 2.3 CORS 与跨源规则

- **开发态**：前端 `http://127.0.0.1:5180` 通过 Vite 开发代理把 `/api` 转发到 `http://127.0.0.1:18080`，正常开发访问为同源代理请求（推荐路径）。为便于直接以 `http://127.0.0.1:5180` Origin 直连后端调试，FastAPI `CORSMiddleware` 配置：
  - `allow_origins=["http://127.0.0.1:5180"]`（精确来源白名单，可由代码常量显式列出；**严禁 `["*"]`**，与 PRD 3.2“接口与临时资源响应不设置宽松 `Access-Control-Allow-Origin: *`”一致）。
  - `allow_credentials=False`、`allow_methods=["GET", "POST", "OPTIONS"]`、`allow_headers=["Content-Type", "Accept"]`、`expose_headers=["X-Request-Id"]`、`max_age=600`。
  - 文档与界面统一引导访问 `http://127.0.0.1:5180`（若用户用 `localhost:5180` 打开开发页，默认不在 CORS 白名单内——由 Vite `/api` 代理保证 `localhost:5180` 下页面同样正常同源访问 API；只有绕过代理跨端口直连时才受白名单约束）。
- **运行交付态**：`http://127.0.0.1:18080` 同时托管 `web/dist` 与 `/api/v1`，同源访问无需 CORS；`VITE_API_BASE_URL` 默认为空字符串，前端请求路径为相对路径 `${base}/api/v1/...`（默认 `/api/v1/...`），自动适配开发代理端口与生产同源端口。

### 2.4 响应封装、错误体与请求 ID

- **成功响应**：直接返回对应模型 JSON 对象（不额外套 `{"data": ...}` 包装层，减少样板）；`GET /api/v1/resources/{resourceId}` 直接返回二进制字节流（非 JSON）。图片批量下载即使部分或全部图片失败也返回 **HTTP 200** 与逐项结果清单（部分失败属于业务正常结果，不算整批 HTTP 失败）。
- **统一错误响应体**（所有非 2xx JSON 响应，包括参数校验 422、404 路由未找到、500 未捕获异常）：

  ```json
  {
    "error": {
      "code": "SSRF_BLOCKED",
      "message": "目标地址指向受保护的内网或本机地址，已被安全策略拦截",
      "details": {
        "host": "127.0.0.1",
        "blockedCategory": "loopback"
      },
      "requestId": "b6f41a92e01c4d5e9a3b8c7d2e1f001a"
    }
  }
  ```

  | 字段 | 类型 | 必填与约定 |
  |------|------|------------|
  | `error.code` | `string` | 必填，取自第 3 节错误码表的机器可读大写下划线编码；前端按 `code` 分支处理，不依赖匹配中文文案 |
  | `error.message` | `string` | 必填，简体中文人类可读说明（含建议动作提示），不含堆栈、服务器内部绝对路径或敏感 query |
  | `error.details` | `object`（`Record<string, unknown>`） | 必填，无附加信息时为 `{}`（不为 `null`）；允许键：`upstreamStatus`（整数，上游 HTTP 状态码）、`redirectCount`（整数）、`phase`（`"connect"` / `"total"` / `"read"`）、`limit`（字符串，命中的上限名）、`blockedCategory`（字符串）、`issues`（数组，`422` 参数校验失败时的 `{ path: string, message: string }[]`）等；绝不放堆栈与本地文件绝对路径 |
  | `error.requestId` | `string` | 必填，本次请求唯一标识（与响应头 `X-Request-Id` 一致）；前端错误提示可附带该值便于对照后端脱敏日志 |

- **请求 ID**：后端为每个请求生成或接收受控格式 `X-Request-Id`（仅接受 `^[A-Za-z0-9-]{8,64}$` 合法格式，否则重新生成 `uuid4().hex`），写入响应头 `X-Request-Id` 并注入结构化日志上下文；前端 `client.ts` 读取该响应头并放入错误提示详情。
- **防信息泄露**：全局注册 `RequestValidationError` 处理器（返回 422 `INVALID_PARAMS`）、领域业务异常处理器（按第 3 节映射 HTTP 状态与 `code`）、`StarletteHTTPException` 处理器（未知路径映射 404 `NOT_FOUND`）、以及兜底 `Exception` 处理器（记录脱敏服务端日志含异常类名与堆栈摘要到服务端控制台/日志文件，返回 **500 `INTERNAL_ERROR`**，`message` 为通用文案，`details={}`，绝不向客户端返回 `traceback` 或异常对象字符串）。

### 2.5 安全响应头与 MIME 策略

| 响应范围 | 安全与缓存响应头 | 说明 |
|----------|------------------|------|
| 全部响应 | `X-Content-Type-Options: nosniff`、`Referrer-Policy: no-referrer`、`X-Frame-Options: SAMEORIGIN`（仅主文档/静态页；`X-Frame-Options` 不影响 iframe 加载外部网页——外部网页是否允许被嵌由目标站自身 `frame-ancestors` 决定，左栏用的是 `srcdoc` 沙箱不受目标站 XFO 限制） | `srcdoc` 文档本身由前端构造并写入 `<meta http-equiv="Content-Security-Policy" content="script-src 'none'; object-src 'none'">` |
| `/api/v1/*` JSON 接口 | `Cache-Control: no-store` | 防止浏览器缓存含网页正文或 URL 的接口响应 |
| `/api/v1/resources/{resourceId}` | `Content-Type: <服务端魔数/登记校验后的安全 MIME>`、`Content-Length: <真实字节数>`、`Cache-Control: no-store`、`Content-Disposition: inline; filename="<ASCII 安全文件名>"` | 资源 MIME 白名单仅允许安全图片（`image/png`、`image/jpeg`、`image/gif`、`image/webp`、`image/avif`、`image/bmp`、`image/x-icon`、经重序列化的安全 `image/svg+xml`）、`text/css`、`font/woff2`、`font/woff`、`font/ttf`；HTML/JS/XML/未通过校验 SVG 等一律返回 `application/octet-stream` 并配合 `nosniff`，杜绝直接访问资源 URL 执行脚本或渲染 HTML |
| `web/dist` 静态资源 | 带内容哈希的 `/assets/*`：`Cache-Control: public, max-age=31536000, immutable`；`index.html`：`Cache-Control: no-cache` | 由 `SpaStaticFiles` 统一输出；非 `/api` 未知前端路径回退 `index.html`，`/api`（含 `/api/v1/typo`）未匹配路径返回 JSON `404 NOT_FOUND`（已实现逻辑在 spike 中验证通过） |
| 主页 CSP 边界（明确取舍） | **不对主页面设置 restrictive `img-src` HTTP CSP 头** | 因为 `srcdoc` iframe 会继承父文档 CSP HTTP 头：若主页 HTTP 头设置严格 `img-src 'self'`，左栏原网页在线图片与右栏预览在线图片会被全部误拦。主页防护依赖：静态本地构建无外链脚本、React 默认转义（禁止对不可信 HTML 使用未消毒 `dangerouslySetInnerHTML`）、右栏渲染经 DOMPurify 消毒、左栏 iframe 沙箱 + srcdoc 内 CSP `<meta>`（`script-src 'none'; object-src 'none'`）四层防线 |

### 2.6 幂等、重试、超时与取消语义

| 接口 | 幂等语义 | 超时预算（服务端硬超时 / 客户端超时） | 自动重试策略 | 取消与竞态处理 |
|------|----------|--------------------------------------|--------------|----------------|
| `GET /health` | 幂等只读，不触发外部网络请求 | 服务端目标 ≤200ms；客户端超时 2s | 失败不自动密集重试；前端每 5s 或在用户点击状态徽标/输入 URL 失败后探测一次 | 前端探测请求独立 `AbortController`，页面卸载取消；过期响应忽略 |
| `POST /fetch` | 对上游是幂等 GET 读；对本地无持久化副作用（不建持久缓存，每次实时抓取保证新鲜）；同一参数重复调用结果等价（网页实时变动除外） | 单连接 connect ≤5s；整条重定向链累计读取 ≤10MB；**服务端整条请求总硬超时 ≤15s**（用总 deadline 包裹全部重定向与读流，防止慢速滴漏响应绕过）；客户端超时 **18s**（略大于服务端，保证优先收到服务端结构化 504 错误） | 服务端**不自动重试**非 2xx 或超时（除下述重定向跟随最多 5 跳与图片 403 Referer 特例）；网络层失败可由用户点击重试；前端超时/网络断开提示可重试或改用文件导入 | 前端重复提交防护：解析进行中主按钮禁用并变为“取消”；用户输入新 URL 再解析或点“取消”时 `abort()` 旧请求（或使用单调递增 `requestSeq`，只接受最新序号响应，**旧响应绝不覆盖新输入**）。客户端断开/取消时 ASGI 任务取消，`async with httpx.AsyncClient` 与流式 `response` 上下文退出立即关闭 TCP 连接 |
| `POST /files/parse` | 结果内容幂等（同字节输入与编码参数得到同一 HTML/编码/标题），但每次生成独立临时资源集 `resourceSetId` 与新 `resourceId`（隔离所有权，避免两次导入互相清理） | 服务端目标 P95 ≤2s（≤10MB `.html`）/ ≤3s（常规文件返回目标）；硬预算 **30s**；客户端超时 **35s** | 服务端不自动重试（本地 IO/CPU 解析）；失败保留右栏上一次结果，用户可改选文件或改编码重试 | 上传与解析全程支持客户端断开取消；`finally` 清理未完成批次的临时目录（已完整返回前若被取消则不留下孤儿登记项）；前端防重复提交与最新序号守卫同上 |
| `POST /images/download` | 上游幂等 GET；落盘到本批次受控目录（或 TTL 内安全复用已验证缓存字节副本），重复请求不产生覆盖他人文件或路径冲突 | 单张 connect ≤5s、单张总 ≤15s；批次累计字节达 100MB 或批次墙钟 deadline 达 **120s** 即停止新下载；服务端批次硬超时 **120s**；客户端超时 **150s** | 单张仅在 HTTP 403 且 `baseUrl` 为合法 http(s) 时自动以 `Referer: baseUrl` 重试 1 次（重试同样走完整 SSRF 与固定 IP 校验）；其他失败不自动重试，由前端“重试失败项”显式提交 `failed` 子集 | **前端子批调度以保留已完成部分**：前端把待下载去重项按顺序切为 **10 项/子批** 串行调用本接口（单批内服务端并发 5），每个子批返回后**立即**把 `ready` 项回填 `ImageAsset` 并在图片 token 上改写为 `images/...`。用户点击“取消”时 `abort()` 当前子批请求并停止后续子批：此前子批已 `ready` 的结果 100% 保留本地引用，当前子批未完成项恢复/保持原在线 URL，提示“已取消：成功 X 项已引用本地文件，其余保留在线链接，可点重试继续”（满足 P0-9 验收 7 与状态矩阵“点击取消保留已完成部分”）。后端感知客户端断开立即取消并发任务组中止剩余 socket 读取 |
| `GET /resources/{resourceId}` | 纯读幂等（仅更新内存访问观测，不做持久写；过期惰性清理不改变有效资源内容） | 服务端单文件流式读取（≤10MB）目标 ≤2s；客户端超时 15s | 浏览器 `<img>` 加载失败不盲目无限重试；前端导出前存活终检流程对 404 自动触发一次 `originalUrl` 重下或回退原在线 URL | 客户端断开停止发送文件流；过期资源返回 404 后前端按场景走重新导入/重下/导出在线回退 |

- **限流与并发边界**：PRD 3.1 要求支持 **≥5 个并发**解析/抓取请求正常完成，因此不设会误伤 5 并发正常使用的低阈值 429 限流；改用资源保护：
  - 后端出站连接全局信号量上限 **20**（防止多标签页并发批量下载打满文件描述符/句柄；图片单批内部并发默认 **5**、配置上限 **≤6**）。
  - 单请求体大小硬上限：JSON 请求体中间件/Content-Length 预检 + 实际读取字节计数 **≤ 25 MB**（为 200 项含 `data:` 图片项预留余量；`data:` 单项字符串本身仍限 **≤ 14 MB** 以对应单张解码后 ≤10MB 上限，超限整体 413 `PAYLOAD_TOO_LARGE`）；multipart 上传流式写临时文件，累计超过 **20 MB** 立即中止并删除临时文件返回 **413 `PAYLOAD_TOO_LARGE`**（不信任 `Content-Length` 与 `UploadFile.size` 自报值）。
- **兼容策略**：
  - URL 路径版本号 `/api/v1`；同一 `v1` 内允许新增**带默认值的可选请求字段**与**新增可选响应字段**（前端 `zod` schema 默认剥离未知键，实现向前兼容）。
  - 禁止在同一版本内修改既有字段类型、把可选改必填、改变枚举含义或删除已用字段；确需此类变更须先评估影响并经 CHG/阶段回退门控（改变核心契约或数据模型语义须回到对应阶段重验）。
  - 枚举字段新增值时前端兜底分支须显示通用文案而非崩溃（如未知 `sourceType` 在 `zod` 严格联合类型下若确属新增则由 5B 契约同步升级，不在线上静默吞掉拼写错误）。

## 3. 统一错误码表

> 前端统一按 `error.code`（整体错误）或 `items[i].error.code`（图片单项错误）分支；HTTP 状态用于网络/网关/日志分层语义。下表为本系统**全部合法业务错误码**，实现不得在代码中随意抛未登记的 `code`（未预见异常统一走 500 `INTERNAL_ERROR`）。

| HTTP 状态 | 业务 `code` | 适用位置 | 含义与触发条件 | 前端处理与提示口径 |
|-----------|-------------|----------|----------------|--------------------|
| 400 | `INVALID_URL` | 整体响应 / 图片单项 | URL 为空、URL 解析失败（含 `httpx.InvalidURL` 拒绝前导八进制 `0177.0.0.1` 等畸形 host）、`url` 字段非字符串 | 提示“链接格式不正确，请输入完整的 http/https 地址”，高亮 URL 输入框；保留上次成功结果 |
| 400 | `UNSUPPORTED_PROTOCOL` | 整体响应 / 图片单项 | scheme 非 `http`/`https`（`file://`、`javascript:`、`ftp:`、`data:` 等） | 提示“仅支持 http/https 链接（不支持本地文件协议或其他协议）”，改用本地文件导入可一键切到文件标签 |
| 400 | `BATCH_EMPTY` | 整体响应 | `items` 为空数组 | 提示“没有需要下载的图片”，不发送无意义请求（前端按钮层同步禁用） |
| 400 | `BATCH_ITEMS_EXCEEDED` | 整体响应 | 单次请求 `items.length > 200` 硬上限（防绕过后端边界） | 正常 UI 已由前端截取前 200 个去重项并提示其余保留在线链接；若出现该错误说明调用方未做截断，提示“图片数量超过单次上限，请重试或分批处理”并检查前端逻辑 |
| 400 | `ZIP_CORRUPT` | 整体响应 | ZIP 头损坏、`BadZipFile`、中央目录损坏或条目解压 CRC 失败 | 提示“压缩包已损坏或不是有效的 ZIP 文件，请重新打包后上传” |
| 400 | `ZIP_SLIP_DETECTED` | 整体响应 | 条目规范化（`\` 转 `/`）后含 `..` 路径段、前导 `/`、盘符 `^[A-Za-z]:`、UNC 路径，或为符号链接条目（`S_ISLNK(external_attr >> 16)`） | 提示“压缩包包含不安全的路径或链接条目，已拒绝解压”，安全错误条常驻；不写出任何目标目录外文件 |
| 400 | `ZIP_ENCRYPTED` | 整体响应 | 条目 `flag_bits & 0x1` 加密标志置位（P0 不支持密码解压） | 提示“压缩包已加密，暂不支持密码解压；请解压后重新打包网页文件夹” |
| 400 | `ZIP_LIMIT_EXCEEDED` | 整体响应 | ZIP 条目数 >2000，或流式解压累计真实字节 >50MB（不信任伪造的 `ZipInfo.file_size`，按 256KB 块计数超限即中止） | 提示具体命中上限（条目超 2000 或解压总量超 50MB），建议只打包必要网页目录或另存为 `.mhtml`；失败清理临时目录 |
| 400 | `ZIP_NO_HTML` | 整体响应 | ZIP 安全解压后未找到任何 `.html`/`.htm` 主入口候选 | 提示“压缩包内未找到网页 HTML 文件，请确认打包的是浏览器另存的完整网页目录” |
| 400 | `MHTML_CORRUPT` | 整体响应 | 文件非有效 MIME 多部分结构、`email` 解析失败、部件数 >5000 或嵌套深度 >10 | 提示“网页归档文件（MHTML）结构损坏或超出复杂度限制，请重新用浏览器‘网页，单个文件’保存” |
| 400 | `MHTML_NO_HTML` | 整体响应 | MHTML 中未找到 `text/html` 主文档部件 | 提示“该 MHTML 文件中未找到网页正文（text/html）部件” |
| 400 | `INVALID_RESOURCE_ID` | 整体响应 | `resourceId` 不匹配 `^[0-9a-f]{32}$` 格式 | 视为无效资源引用，预览提示重新导入；导出触发存活终检回退 |
| 403 | `SSRF_BLOCKED` | 整体响应 / 图片单项 | 目标 host 解析出的任一待连接 IP 未通过 fail-closed IP 策略（环回/私网/CGNAT 未授权，或链路本地/未指定/组播恒拒，含十进制/十六进制 IP、userinfo 混淆按真实连接 host 判定、IPv4-mapped IPv6、DNS 多 A 记录中含违规 IP 的策略判定） | 403 提示“目标地址指向内网或本机，已被安全策略拦截”：若拦截类别为环回/私网/CGNAT 且用户确有需要，提示“如确为本机/内网页面，可勾选‘允许抓取内网/本机地址’后重试（链路本地与保留地址仍不放行）”；链接本地等恒拒地址不显示诱导开启开关的文案。图片单项把该图记 `failed` 保留在线 URL |
| 403 | `REDIRECT_SSRF_BLOCKED` | 整体响应（页面抓取） | 跟随重定向某一跳的目标未通过 SSRF 策略（图片单项统一用 `SSRF_BLOCKED` 并在 `details` 标 `redirected=true`） | 提示“页面跳转目标指向受保护的内网/本机地址，已被拦截”，保留上次结果；图片单项归入 `failed` |
| 404 | `NOT_FOUND` | 整体响应 | 请求的 `/api/...` 路径不存在（由路由未匹配与 `SpaStaticFiles` 非回退分支返回） | 开发/联调提示“接口不存在，请确认后端版本与路径”；正常 UI 不触发 |
| 404 | `RESOURCE_NOT_FOUND` | 整体响应 / 图片单项（`sourceType=resource`） | `resourceId` 格式合法但内存登记表中不存在（已清理、后端已重启或服务端启动清理了遗留目录） | 常规预览提示“临时资源已不存在，请重新导入原文件或重新下载图片”；导出流程自动进入 P0-7 存活终检（按 `originalUrl` 重下一次，失败在导出副本回退在线 URL） |
| 404 | `RESOURCE_EXPIRED` | 整体响应 / 图片单项（`sourceType=resource`） | 资源仍在登记表中但已超过固定 TTL（默认 30 分钟，单调时钟判定），访问触发惰性删除后返回 | 与 `RESOURCE_NOT_FOUND` 相同恢复路径，提示文案明确写“临时资源已过期（超过存活时限）” |
| 413 | `PAYLOAD_TOO_LARGE` | 整体响应 | 上传文件实际字节 >20MB，或 URL 抓取 HTML 流式累计字节 >10MB，或 JSON 请求体超整体字节硬上限（25MB） | 提示“内容大小超过上限（文件 ≤20MB / 网页 HTML ≤10MB）”，保留上次成功结果；文件超限建议拆分保存或另存为 MHTML |
| 415 | `UNSUPPORTED_FILE_TYPE` | 整体响应 | 上传扩展名不在 `.html/.htm/.mhtml/.mht/.zip`，或扩展名与文件真实签名/容器结构明显不符（如把 `.pdf` 改名为 `.zip`，PDF 魔数 `%PDF-` 检测直接拒绝） | 提示“不支持的文件格式，仅支持 .html、.htm、.mhtml、.mht、.zip”；不清空右栏已有 Markdown |
| 422 | `INVALID_PARAMS` | 整体响应 | Pydantic `RequestValidationError`（缺必填字段、类型错误、未知多余字段、`forcedCharset` 不在允许值集合、`clientKey` 超长、`concurrency` 越界等） | 读取 `details.issues` 定位表单字段并提示“请求参数不符合要求”；正常 UI 经表单预校验不应触发，触发时记录 `requestId` 便于排查 |
| 422 | `ENCODING_DECODE_FAILED` | 整体响应 | `forcedCharset` 指定编码严格解码失败，或自动嗅探所有候选编码严格解码均失败 | 提示“无法按当前字符编码解码文件/网页，请在字符编码下拉中手动选择 GBK / Big5 / UTF-8 后重试” |
| 500 | `INTERNAL_ERROR` | 整体响应 | 服务端未捕获异常兜底 | 提示“后端处理出现异常（请求编号：`requestId`），请重试；若持续出现可改用文件导入”，保留上次成功结果；不向用户展示堆栈 |
| 502 | `UPSTREAM_HTTP_ERROR` | 整体响应 / 图片单项 | 上游目标站返回非 2xx 状态（页面抓取直接返回；图片单项先无 `Referer`、403 再带 `Referer` 重试一次仍非 2xx 才记失败），`details.upstreamStatus` 为真实上游状态码（图片单项放在 `error.details.upstreamStatus`） | `upstreamStatus=403`：提示“目标站点拒绝访问（HTTP 403，可能有反爬或防盗链），可尝试浏览器另存为网页文件后导入”；`404`：提示“目标页面不存在或已删除（HTTP 404）”；其他非 2xx：提示对应状态码说明；均保留上一次成功转换结果 |
| 502 | `NON_HTML_RESPONSE` | 整体响应 | URL 抓取返回的 `Content-Type` 明确为非 HTML（如 `application/pdf`、`image/*`、`application/zip`、`application/octet-stream`）且非空可识别 HTML 声明；`text/html` 与 `application/xhtml+xml`（大小写不敏感，忽略 `; charset=...` 参数）均接受；`Content-Type` 缺失时读取前 512 字节嗅探 `<!doctype html` 或 `<html` 判定，仍非 HTML 判此错 | 提示“该链接返回的不是 HTML 网页（返回类型：`<实际类型>`），请直接下载或改用网页文件导入” |
| 502 | `REDIRECT_LIMIT_EXCEEDED` | 整体响应 | 重定向链超过 5 跳（初始 URL 计第 0 跳，最多跟随 5 次 `301/302/303/307/308` 的 `Location`） | 提示“页面重定向次数超过 5 次上限，已中止抓取”，保留上次结果 |
| 502 | `DNS_RESOLVE_FAILED` | 整体响应 / 图片单项 | `getaddrinfo` 抛出 `socket.gaierror`（域名不存在、DNS 解析失败或 host 语法无法解析出任何 IP；注意与“解析出 IP 但被策略拦截”区分，后者报 `SSRF_BLOCKED`） | 提示“无法解析该域名的网络地址（DNS 失败），请检查网址拼写与网络连接” |
| 502 | `UPSTREAM_CONNECT_FAILED` | 整体响应 / 图片单项 | 已验证 IP 的 TCP 连接被拒绝、重置或建立失败（非超时类 `ConnectError`） | 提示“无法连接到目标服务器，目标可能未开放或拒绝连接”，保留上次结果；图片单项列入失败明细可重试 |
| 504 | `UPSTREAM_TIMEOUT` | 整体响应 / 图片单项 | 连接阶段超过 5s 或总请求超过 15s（图片单项总超时同样 15s），`details.phase` 标明 `"connect"` / `"total"` / `"read"` | 提示“目标站点响应超时，请稍后重试；若该站需登录态或访问缓慢，可改用浏览器另存网页文件导入”；图片单项保留原在线链接并可“重试失败项” |

### 图片单项 `error.code` 补充（仅在 `POST /images/download` HTTP 200 的 `items[i].error.code` 中出现）

以下编码**不会**作为 `POST /images/download` 的整体 HTTP 错误状态抛出（避免个别图片失败导致整批失败），只出现在 `items[i].status="failed"` 时非空的 `items[i].error` 对象中；若与上表同名（如 `SSRF_BLOCKED`），`message`/`details` 结构完全一致。

| 单项 `error.code` | 含义与触发条件 | 前端处理 |
|-------------------|----------------|----------|
| `NON_IMAGE_CONTENT` | HTTP 200 但响应体魔数不符合任何受支持图片格式（如 HTML 防盗链拦截页、带/不带 BOM 的 HTML 文本），或格式为 HTML/XML 文本伪装 | 判定失败（原因文案“返回非图片内容，可能被防盗链拦截”），**绝不写盘为 `.jpg`/`.png`**，Markdown 保持原在线 URL，失败明细可重试 |
| `UNSUPPORTED_IMAGE_FORMAT` | 字节为二进制但魔数不属于支持白名单（JPEG、PNG、GIF、WebP、BMP、AVIF、ICO、SVG） | 记失败并说明“不支持的图片格式”，保留原在线 URL |
| `IMAGE_TOO_LARGE` | 单张图片流式累计字节超过 **10 MB** 上限 | 记失败（原因“单张图片超过 10 MB 上限”），保留原在线 URL；临时半截文件立即删除 |
| `BATCH_BYTES_LIMIT_REACHED` | 本批累计落盘字节已达 **100 MB** 总上限，后续未开始/未完成项不再继续下载 | 计入 `summary.skipped`（同时 `status="failed"`），提示“本批图片总量达 100 MB 上限，其余已停止下载并保留在线链接，可切回在线模式或重试剩余项” |
| `BATCH_DEADLINE_EXCEEDED` | 批次达到 120s 墙钟 deadline 时尚未完成该项下载 | 计入 `summary.skipped`（`status="failed"`），保留原在线 URL；已完成项正常返回 `ready` |
| `SVG_UNSAFE` | 声明/识别为 SVG，但文件 >2MB、含 `<!doctype`/`<!entity`/`<script`/`javascript:`/`<foreignobject`（小写匹配）、`defusedxml` 解析失败或标签/属性白名单外内容 | fail-closed 拒绝保存（原因“SVG 含潜在不安全内容，已拒绝本地保存”），保留原在线 URL，不写 `.svg` 文件 |
| `INVALID_DATA_URI` | `sourceType="data"` 时 `dataUri` 非法（非 `data:image/...;base64,` 前缀、base64 解码异常、解码后字节超 10MB 或魔数校验不通过） | 记失败并提示“内嵌图片数据无效”，保留可显示的原内嵌/在线状态，不落盘 |

> **单项汇总计数口径**：`ImageItemResult.status` 仅取 `"ready"` 或 `"failed"` 两值（`pending`/`downloading` 只是前端请求过程中的状态，不出现在后端响应中）。因此恒等式为 `summary.total = items.length` 且 `summary.ready + summary.failed = summary.total`；`summary.skipped` 是 `summary.failed` 中因 `BATCH_BYTES_LIMIT_REACHED` 或 `BATCH_DEADLINE_EXCEEDED` 未实际发起/完成下载的子集计数，专门用于界面解释“有多少项是因限额/超预算被跳过”。前端提交前已保证去重且 `1 ≤ items.length ≤ 200`。

## 4. 通用限额与策略常量表（单一权威口径）

> 下表数值落实 PRD H-3 与第 3 章授权步骤 3 明确的参数；代码中前端与后端各自集中定义为常量模块（后端 `app/core/constants.py`，前端 `web/src/core/constants.ts`），不得散落魔法数字；测试直接引用常量名断言。修改硬上限属于安全/容量边界变更，须同步更新本表并按影响评估门控。

| 常量含义 | 取值 | 强制位置 |
|----------|------|----------|
| URL 抓取允许协议 | `http`、`https`（scheme 小写归一后判定；URL 中 `user:pass@` 凭证段显式拒绝或忽略用户信息仅按真实 `hostname` 判定——本设计**直接拒绝含 `userinfo`（`@` 前非空）的 URL 返回 `INVALID_URL`** 更彻底，避免凭证混淆与凭证外发，安全测试同时覆盖 `http://trusted@127.0.0.1` 被拒） | 后端 `domain` 预检 + 前端输入预检 |
| 页面抓取超时 | 单连接 connect ≤5s，整条请求（含全部重定向跳与流式读取）总 deadline ≤15s | 后端 `fetch_service` |
| 图片下载单张超时 | 单连接 connect ≤5s，单张总 deadline ≤15s（Referer 重试包含在该单张总预算内，不翻倍总超时） | 后端 `image_service` |
| 最大重定向跳数 | 5 跳（仅 `301`、`302`、`303`、`307`、`308` 带合法 `Location` 头视为重定向；`Location` 相对路径按当前跳 URL `urljoin` 解析后重新走完整 URL/IP 预检） | 后端抓取与图片共用固定 IP 客户端层 |
| 环境代理策略 | 默认 `trust_env=False` 直连；仅当 `W2M_TRUSTED_PROXY_URL` 非空时显式把该代理传给 `httpx` 并说明代理出口 SSRF 边界变化（代理模式下无法由本进程固定远端目标 IP，须在响应/文档标明） | 后端传输层构造 |
| 页面 HTML 响应体上限 | 10 MB（流式分块累计字节达到上限即中止并关闭连接） | 后端 `fetch_service` |
| 单文件上传上限 | 20 MB（流式写临时盘计数，超限即删临时文件；编码解码与解析在落盘字节上进行） | 后端 `file_parse_service` |
| ZIP 安全限额 | 条目 ≤2000；解压累计真实字节 ≤50MB（256KB 分块计数，不信任 `file_size`）；拒绝 `..` 段、前导 `/`、盘符/UNC、符号链接、加密条目；临时目录随机隔离并在失败时清理 | 后端 `domain` ZIP 规则 + `file_parse_service` |
| MHTML 复杂度限额 | MIME 部件总数 ≤5000、递归嵌套深度 ≤10；仅接受 `text/html` 主部件与内嵌资源部件 | 后端 MHTML 解析器 |
| 临时资源 TTL | 默认 **30 分钟**（1800 秒，`W2M_TEMP_TTL_MINUTES` 可配范围 5–120 分钟），固定 TTL 自 `time.monotonic()` 创建时刻起算；启动清理历史残留目录 + 每 60s 周期清理 + 访问惰性清理 | 后端 `TempStore` |
| 图片数量上限 | 单任务去重后 **≤200 张**：前端超过 200 自动取前 200 个提交并明确提示“共 N 张，本次处理前 200 张，其余 M 张保留在线链接”；后端对 `items.length > 200` 或 `==0` 整批拒绝 | 前后端双重强制 |
| 图片单张与累计字节上限 | 单张 **≤10 MB**；单 HTTP 批次累计落盘 **≤100 MB**（前端顺序子批每批 10 项时后端单批累计 ≤100MB，前端控制器对跨子批总累计同样记录并在达 100MB 时停止派发后续子批以兑现 PRD“单次任务累计 ≤100MB”） | 后端字节计数 + 前端任务级累计计数 |
| 图片并发数 | 默认 **5**，可配上限 **≤6**（后端单批内部信号量；前端子批串行派发） | 后端 `image_service` |
| 防盗链策略 | 桌面 UA；首次**不带 `Referer`**；HTTP 403 且 `baseUrl` 为合法 `http(s)` 时以 `Referer: baseUrl` 重试 1 次（同样 SSRF 校验、共享单张总超时预算）；全程**不带 Cookie** | 后端 `image_service` |
| 图片落盘命名 | `img-<三位全局序号>-<sha256前8位小写hex>.<魔数扩展>`（如 `img-001-a1b2c3d4.png`），序号在批次内从 `001` 递增、URL/内容短哈希防同名冲突与缓存可辨，纯 ASCII，无路径分隔符；Markdown 引用统一 `images/<文件名>`（正斜杠） | 后端生成文件名 + 前端只写 `images/<fileName>` |
| 支持图片魔数映射 | JPEG `FF D8 FF`→`jpg`（`image/jpeg`）；PNG `89 50 4E 47 0D 0A 1A 0A`→`png`；GIF `GIF87a`/`GIF89a`→`gif`；WebP 偏移 0 `RIFF` 且偏移 8 `WEBP`→`webp`；BMP `BM`→`bmp`；AVIF 偏移 4 `ftyp` 且 brand `avif`/`avis`→`avif`；ICO `00 00 01 00`→`ico`；SVG 以文本/XML 识别并走 fail-closed 白名单重序列化 | 后端 `domain` 魔数识别 |
| 单 HTML 图片 Base64 内嵌上限（PRD 授权步骤 3 明确） | 单张图片字节 **≤5 MB**、单份单 HTML 内嵌图片总解码字节 **≤50 MB**；超出的单图保留其原在线 URL（绝不写 `images/...` 或失效临时地址） | 前端 `export/` 组装单 HTML 时判定并提示“已内嵌 X 张，Y 张保留在线链接” |
| `online` 模式导出单 HTML 主动拉取图片内嵌 | 前端调用 `/images/download`（`sourceType=url` 或本地 `resource`）获取受控字节，再按上述单张 5MB / 总量 50MB 上限决定内嵌；超过 5MB 的已下载项直接放弃内嵌保留原 URL，不为内嵌重复下载超过 5MB 预期的大文件（可先按 `Content-Length` 预检跳过已知超限项，未声明长度则落盘后判大小） | 前端导出控制器 + 后端同一接口 |

## 5. 接口详细定义

### 5.1 接口总览

| 编号 | 方法与路径 | 用途 | 请求格式 | 成功响应 | 关联 PRD |
|------|------------|------|----------|----------|----------|
| API-1 | `GET /api/v1/health` | 后端进程存活与版本探测（不触发任何外部网络请求） | 无参数 | `200` `HealthResponse` | P0-8、5.5 |
| API-2 | `POST /api/v1/fetch` | 按 URL 安全静态抓取网页并归一化为 UTF-8 HTML | JSON `FetchRequest` | `200` `FetchResponse` | P0-1、5.1 |
| API-3 | `POST /api/v1/files/parse` | 上传 `.html/.htm/.mhtml/.mht/.zip` 解包/嗅探编码并返回主 HTML 与内嵌资源清单 | `multipart/form-data`：`file` + 可选 `forcedCharset` | `200` `FileParseResponse` | P0-2、5.2 |
| API-4 | `POST /api/v1/images/download` | 批量下载远程图片 / 落盘 `data:` 或已登记资源图片，执行 SSRF、防盗链重试、魔数/SVG 校验与限额 | JSON `ImageDownloadRequest` | `200` `ImageBatchResponse`（允许部分成功） | P0-9、P0-7 内嵌辅助、5.3 |
| API-5 | `GET /api/v1/resources/{resourceId}` | 按高熵随机 ID 读取已登记的受控临时资源字节（预览、打包、存活终检共用） | 路径参数 `resourceId` | `200` 二进制流（安全 MIME + `nosniff` + `no-store`） | P0-2、P0-7、P0-9、5.4 |

### 5.2 API-1 `GET /api/v1/health`

- **用途与前提**：前端启动、请求失败或点击顶部状态徽标时探测后端在线状态；无登录、无参数、无副作用、不访问外部网络。
- **输入**：无请求体、无查询参数。
- **输出（200 `HealthResponse`）**：

  | 字段 | 类型 | 说明 |
  |------|------|------|
  | `status` | `"ok"` | 进程可正常处理请求即返回常量 `"ok"` |
  | `version` | `string` | 后端应用版本（如 `"0.1.0"`，与 `pyproject.toml` 一致） |
  | `apiVersion` | `string` | 固定 `"v1"`，供前端核对主版本兼容性 |

  响应示例：

  ```json
  {"status": "ok", "version": "0.1.0", "apiVersion": "v1"}
  ```

- **限额与错误**：无特殊限额；仅当后端进程未启动或异常中断时连接失败（前端提示“后端未连接：URL 抓取与文件解析暂不可用，粘贴 HTML 转换仍可正常使用”），正常情况不产生业务错误码。
- **时效**：本机调用 ≤200ms 目标，客户端超时 2s。

### 5.3 API-2 `POST /api/v1/fetch`

- **用途**：对用户输入 URL 执行协议预检、DNS 解析与 fail-closed IP 校验、固定 IP 连接（保留原 `Host` 与 TLS SNI）、手动逐跳 SSRF 校验的重定向跟随、流式 ≤10MB 读取、编码嗅探解码与警告生成；当静态 HTML 命中 `LIKELY_SPA_SHELL` 三要素时按 `CHG-20261226-01` 在同次请求 ≤15s 总预算的剩余预算内回退本机已安装 Chrome 做一次性独立无痕 CDP 渲染，成功取得非空壳正文则返回渲染后 HTML。
- **输入（`FetchRequest` JSON）**：

  | 字段 | 类型 | 必填/默认值 | 约束与语义 |
  |------|------|-------------|------------|
  | `url` | `string` | 必填 | 长度 1–8192；去首尾空白后须为合法 `http://` 或 `https://` URL；不允许含 userinfo（`user:pass@`） |
  | `allowPrivate` | `boolean` | 默认 `false` | 本次请求是否允许环回/私网/CGNAT（链路本地/未指定/组播仍恒拒）；整条重定向链一致，单次有效不持久化 |
  | `forcedCharset` | `string / null` | 默认 `null`（自动识别） | 非 `null` 时仅允许 `"utf-8"`、`"gbk"`、`"gb18030"`、`"big5"`（大小写不敏感，后端归一为小写；`"gb2312"` 作为别名归一到 `"gb18030"`） |

  请求示例：

  ```json
  {"url": "https://example.com/post/1", "allowPrivate": false, "forcedCharset": null}
  ```

- **输出（200 `FetchResponse`）**：

  | 字段 | 类型 | 说明 |
  |------|------|------|
  | `html` | `string` | 默认是静态解码后的 UTF-8 HTML 字符串（未做去噪，保留脚本供流水线 Step 1 公式提取与左栏禁脚本预览）；静态命中 SPA 空壳且浏览器渲染回退成功时，为 Chrome 渲染后序列化 DOM HTML（保留页面 `<style>`/`<script>`/样式链接，仅做懒加载触发滚动与将 Monaco 完整模型文本物化为 `<pre><code>`，字节 ≤10MB，供前端同一流水线与禁脚本左栏预览消费） |
  | `baseUrl` | `string` | 用于相对 URL 绝对化的最终基准地址，等于 `finalUrl`（最终落地 URL），前端 Step 0 据此注入 `<base href>` |
  | `finalUrl` | `string` | 最终落地地址（静态为 HTTP 重定向链终点；浏览器回退成功时为浏览器 `location.href`，均通过无 userinfo 的 `http(s)` 校验），与 PRD P0-1 术语对齐 |
  | `title` | `string / null` | 从 HTML `<title>` 提取并清理首尾空白的页面标题（浏览器回退时取渲染后页面标题；有则用，无则 `null`，前端回退域名或 `web2md`） |
  | `charset` | `string` | 实际用于解码的规范编码名（如 `utf-8`、`gb18030`、`big5`）；浏览器渲染回退输出的 DOM HTML 固定为 `"utf-8"`；`forcedCharset="gbk"` 静态解码时用 Python `gb18030` 超集严格解码并如实返回 `"gb18030"`（UI 直接展示真实编码，不伪造标签） |
  | `sourceType` | `"url"` | 固定 `"url"`，便于前端统一构造 `SourceDocument` |
  | `warnings` | `WarningItem[]` | 非阻断警告列表（无警告为 `[]`），编码枚举见下方 |

- **`warnings[].code` 取值集合（后端 API-2 / API-3 通用 `WarningItem`）**：
  - `REDIRECTED`：发生了重定向，`details.redirectCount` 为跳数，`details.finalUrl` 为最终地址；
  - `NON_UTF8_CONVERTED`：检测到非 UTF-8 编码并已归一解码，`details.charset` 为实际编码；
  - `CHARSET_FORCED`：使用了手动指定编码 `details.charset`；
  - `META_CHARSET_MISMATCH`：`<meta charset>` 声明与 HTTP `Content-Type` charset 或 BOM 不一致，`details.used` 为实际采用编码、`details.declared` 为被覆盖声明；
  - `LIKELY_SPA_SHELL`：原始 HTML 可见文本去空白 < 80 字且无正文图片/表格特征，但 `<script>` 节点数 ≥ 5（启发式疑似 JS 空壳，提示“该页面可能依赖 JavaScript 动态渲染，若内容不完整请用浏览器另存为网页后导入”）。按 `CHG-20261226-01`（2026-12-26 行为口径细化，字段与 9 码枚举不变）：静态命中该条件时后端先尝试本机 Chrome 渲染回退（环境开关 `W2M_BROWSER_RENDER_FALLBACK` 默认开，`0/false/off/no` 关闭）；只有回退关闭、本机 Chrome/Node 不可用、剩余预算不足、渲染超时/异常、结果超 10MB 或渲染后仍为空壳/可见正文不足时才返回静态 HTML 并输出本警告；渲染回退成功时返回非空壳渲染 HTML 且不附本警告（重定向提示 `REDIRECTED` 仍按实际落地 URL 变化保留，不输出静态编码转换警告）。客户端断开/取消时浏览器进程树与临时目录必须清理并传播取消。
  - `NO_BASE_URL`（API-3）：导入的本地文件未找到可还原的外部原始 http(s) 页面地址，`baseUrl` 为 `""`，相对链接仅在已知内嵌资源映射内解析，其余相对链接保持原文并在界面提示；
  - `ZIP_MAIN_HTML_FALLBACK`（API-3）：ZIP 中存在多个 `.html` 候选，已按“根目录 > 与压缩包同名 > 排除 `_files`/资源目录后非资源页”优先级选定 `details.selected`（包内相对路径），`details.candidates` 为候选相对路径列表（不含文件系统绝对路径）；
  - `LOCAL_RELATIVE_RESOURCE_UNMAPPED`（API-3）：主 HTML 中部分相对 `img[src]` 未能在 ZIP/MHTML 资源表中找到对应内嵌文件（常见于用户只单独上传一个 `.html` 而没上传 `_files` 目录），`details.count` 为未映射图片数，提示“部分本地相对图片未随文件导入，建议打包 ZIP 或保存为 MHTML 后导入”；
  - `MHTML_RESOURCE_UNMAPPED`（API-3）：MHTML 内个别 `cid:` 或 `Content-Location` 引用未在部件索引中找到，`details.count` 为未命中数。
- **URL 编码嗅探精确顺序（单一实现口径）**：
  1. 手动 `forcedCharset`（若给定）：按映射 codec 严格解码，失败报 `422 ENCODING_DECODE_FAILED`；
  2. BOM：UTF-8 BOM（`EF BB BF`）按 `utf-8-sig` 解码去除 BOM；UTF-16 LE/BE BOM（`FF FE` / `FE FF`）按 `utf-16` 解码；
  3. 前 4096 字节内 ASCII 兼容扫描 `<meta charset="...">` 或 `<meta http-equiv="content-type" content="...charset=...">`（正则仅扫原始字节不先全文解码，避免乱码自举）：若找到合法 Python codec 名，严格尝试解码（与 HTTP `Content-Type` charset 冲突且严格解码失败时回退 HTTP charset，两者冲突在 `warnings` 记录 `META_CHARSET_MISMATCH`）；
  4. HTTP `Content-Type` 的 `charset=` 参数（仅 API-2 有 HTTP 头；非空且 codec 合法时严格尝试）；
  5. 依次严格尝试 `utf-8` → `gb18030` → `big5`（`errors="strict"` 第一个通过者胜出；避免把英文 ASCII 误判 Big5：纯 ASCII 已在 `utf-8` 通过）；
  6. 以上均失败：`charset_normalizer.from_bytes(raw).best()` 兜底解码（仍输出字符串），并附 `warning` 说明经统计探测解码；若仍无法得到有效字符串报 `422 ENCODING_DECODE_FAILED`。
- **重定向方法保持规则**：上游返回 `301/302/303` 时 GET 保持 GET（本接口上游请求只有 GET，无请求体转发，故无方法降级风险）；每一跳取 `Location` 按当前 URL 用标准 URL join 解析为新绝对 URL，重新执行 URL 预检（拒绝 `Location` 指向 `file:`/`javascript:`、含 userinfo、IP 校验失败，跳内网报 `REDIRECT_SSRF_BLOCKED`）与固定 IP 连接，累计跳数 >5 报 `REDIRECT_LIMIT_EXCEEDED`。
- **错误与限额**：适用错误码：`INVALID_URL`、`UNSUPPORTED_PROTOCOL`、`SSRF_BLOCKED`、`REDIRECT_SSRF_BLOCKED`、`REDIRECT_LIMIT_EXCEEDED`、`DNS_RESOLVE_FAILED`、`UPSTREAM_CONNECT_FAILED`、`UPSTREAM_TIMEOUT`、`UPSTREAM_HTTP_ERROR`（含 `details.upstreamStatus`）、`NON_HTML_RESPONSE`、`PAYLOAD_TOO_LARGE`、`ENCODING_DECODE_FAILED`、`INVALID_PARAMS`。HTML 累计读取 ≤10MB；单次请求总超时 ≤15s（静态抓取与浏览器渲染回退共享同一 15s 墙钟总预算：浏览器回退预算取 `min(12.5s, 15s - 静态已耗时 - 0.5s)`，剩余预算 <4s 时跳过回退直接返回静态结果，确保服务端总耗时 ≤15s，先于前端 `fetch` 18s 客户端超时）。浏览器回退中所有 HTTP(S) 请求（含重定向与子资源）均做 DNS/IP 拦截（链路本地/未指定/组播/广播恒拒，环回/私网/CGNAT 仅在 `allowPrivate=true` 放行，非 http(s)/data/blob 拒绝）且 `--no-proxy-server` 直连。幂等与取消见 2.6。

### 5.4 API-3 `POST /api/v1/files/parse`

- **用途**：接收浏览器另存的 `.html/.htm`、`.mhtml/.mht`、`.zip` 文件，安全解包/解析、编码归一化，返回统一 UTF-8 主 HTML 与包内关联资源引用清单。
- **输入（`multipart/form-data`）**：

  | 表单字段 | 类型 | 必填/默认值 | 约束与语义 |
  |----------|------|-------------|------------|
  | `file` | 二进制文件流 | 必填 | 文件名仅用于扩展名判定（小写后匹配 `.html`/`.htm`/`.mhtml`/`.mht`/`.zip`）与默认标题参考，**绝不使用其目录路径成分**；大小 ≤20MB（流式落临时盘计数）；扩展名与真实文件结构交叉核验（`.zip` 必须能按 ZIP 打开且非 `%PDF-` 等伪装的二进制；`.mhtml/.mht` 必须含 MIME `multipart/` 结构，纯 HTML 文本改名 `.mhtml` 时宽容按内容回退：若含 `<html` 或 `<!doctype` 则按单 HTML 处理并在 `warnings` 提示按 HTML 解析？——**为保持契约简单确定，不做隐式跨格式猜测**：扩展名决定解析器，解析失败返回对应 `MHTML_CORRUPT`/`ZIP_CORRUPT`，只有扩展名与内容都明确是 HTML 时走 HTML 分支） |
  | `forcedCharset` | 文本字段 | 可选，默认不传（自动识别） | 与 API-2 相同的允许值（作用于主 HTML 字节解码；MHTML/ZIP 内嵌资源图片字节不受影响，MHTML 头部本身按 ASCII/UTF-8 兼容解析） |

- **主 HTML 定位与 `baseUrl` 规则**：
  - `.html/.htm`：直接读取文件字节嗅探编码。`baseUrl` 取 HTML 中合法 http(s) `<link rel="canonical" href>`、`<meta property="og:url" content>` 或 Chrome 保存注释 `<!-- saved from url=(长度)URL -->`（按此优先级取第一个合法 http(s) 值，且不含凭证），找不到则为 `""`。
  - `.mhtml/.mht`：用标准库 `email.message_from_bytes(raw, policy=email.policy.default)` 解析（处理 quoted-printable/base64 用 `part.get_payload(decode=True)`）；递归 `.walk()` 定位首个非 multipart 且 `Content-Type` 为 `text/html` 的主部件（优先未被其他 `multipart/related` 的 `start` 参数指向普通资源的根正文；多 HTML 部件时优先 `Content-Location` 非图片/样式资源路径或与根 MIME 匹配者，并将部件总数与嵌套深度限制在 ≤5000、≤10）；建立多别名索引键：原始 `Content-Location`（去首尾空白与尖括号）、按页面 `Content-Location` `urljoin` 绝对化形式、URL 解码形式、`Content-ID`（去掉尖括号后补 `cid:` 前缀及原样 `cid:<id>` 两种形式）。`baseUrl` 优先取主 HTML 部件的绝对 http(s) `Content-Location`，找不到再取上述页面 URL 回退来源。
  - `.zip`：安全解压到本次 `resourceSetId` 隔离临时目录（所有条目写入前校验规范化相对路径与符号链接/加密/数量/字节上限，任意条目失败**整批清理临时目录**并返回对应 ZIP 错误码，不留半截文件）；在主 HTML 之外忽略 `__MACOSX/`、隐藏 `.DS_Store`；候选 `.html/.htm` 按优先级：① 包根目录 `.html/.htm` ② 文件名（不含扩展名）与 ZIP 文件名（去扩展名）相同者 ③ 不在 `_files`/`*_files`/`files`/资源目录下且正文文本量较大者；多个候选按该优先级稳定排序取首个（同优先级取相对路径字典序最小者保证确定性），存在多个候选时在 `warnings` 附 `ZIP_MAIN_HTML_FALLBACK`。`baseUrl` 从选定 HTML 的 `<!-- saved from url=(n)URL -->`（Chrome/Edge“网页，全部”标准写入）、`<link rel="canonical">`、`og:url` 按优先级提取合法 http(s) URL，找不到为 `""`。
- **包内资源提取与 `resources[]` 映射（供预览、在线/本地图片模式与零外网落盘共用）**：
  - 提取范围：MHTML 全部非主 HTML 的 `image/*`、`text/css`、`font/*` 部件；ZIP 中位于资源目录或扩展名为常见图片（`.png .jpg .jpeg .gif .webp .bmp .avif .ico .svg`）或 `.css`、字体文件（`.woff .woff2 .ttf`）的文件；资源总量受 ZIP 50MB / 上传 20MB 硬上限约束，逐项登记 `TempResourceRecord`（图片字节若来自 ZIP 且魔数非图片则跳过按图片登记并计 warning，CSS/字体按 `kind` 登记供左栏样式还原）。**落盘与登记的磁盘扩展名由魔数/类型安全映射生成**（如 `res-001-a1b2c3d4.png`），不使用 ZIP 内原始文件名拼磁盘路径，杜绝路径穿越或 `.html`/`.exe` 后缀落盘；原始包内路径只保存在 `EmbeddedResource.refs` 内存映射用于匹配 HTML 引用。
  - 每个 `EmbeddedResource`：
    - `resourceId`：32 hex 受控资源 ID（供 `GET /api/v1/resources/{resourceId}` 读取）；
    - `kind`：`"image" / "stylesheet" / "font" / "other"`（`other` 仅供内部资源映射，不在预览中当可执行内容加载）；
    - `refs`：`string[]`，该资源可用于匹配 HTML 属性值的所有等价引用键（至少包含：包内规范化相对路径如 `index_files/a.png`、以 `./` 或 `../` 相对主 HTML 目录解析前的原始 `src` 值、以及 HTML 中精确出现的原始属性字符串；后端构造时同时扫描主 HTML 中的 `src`、`data-src`、`href`、`poster`、`srcset` 候选值做精确匹配入列）；
    - `resolvedUrl`：`string / null`——若 `baseUrl` 非空且为合法 http(s)，用该 `baseUrl` 与资源在包内相对主 HTML 的位置计算出的原始在线 URL（例如原网页 `https://example.com/post/1`，包内 `1_files/a.png` 对应页面相对路径 `1_files/a.png`，`resolvedUrl` 为 `https://example.com/post/1_files/a.png`；注意相对基准以页面 URL 目录为准而非 ZIP 解压目录虚拟层级，若页面 URL 与包内目录存在 `xxx_files` 对应关系则按原 HTML 属性字符串相对 `baseUrl` 用 `new URL` 等价规则解析最准确——因此后端在提取时保留“HTML 原始属性值 `rawAttr` → 包内命中文件”的映射，每个命中项的 `resolvedUrl` 直接取 `rawAttr` 相对 `baseUrl` 解析出的绝对 URL，一个资源对应多个不同 `resolvedUrl` 时取首个并在 `refs` 记录全部匹配键），无法确定合法 http(s) 原地址时为 `null`；
    - `previewUrl`：受控相对 URL `/api/v1/resources/<resourceId>`；
    - `mimeType`、`byteSize`：服务端识别后的真实 MIME 与非负字节数。
- **输出（200 `FileParseResponse`）**：

  | 字段 | 类型 | 说明 |
  |------|------|------|
  | `sourceType` | `"html" / "mhtml" / "zip"` | 解析出的实际格式类型（前端 `SourceDocument.sourceType` 映射 `.htm` 也归为 `"html"`） |
  | `html` | `string` | UTF-8 主 HTML 原文（保留原始相对引用与 `<style>` 等结构，交由前端预绑定与流水线处理；后端不做 DOM 清洗或 Turndown） |
  | `baseUrl` | `string` | 可确定的外部原始页面 http(s) URL；无法确定时为 `""`（绝不填伪造的 `w2m.local` 或本机 `127.0.0.1` 端口地址污染 Markdown 链接） |
  | `title` | `string / null` | 主 HTML `<title>` 文本，缺失为 `null`（前端可回退上传文件名去扩展名） |
  | `charset` | `string` | 主 HTML 实际解码编码 |
  | `warnings` | `WarningItem[]` | 非阻断警告列表 |
  | `resourceSetId` | `string`（32 hex） | 本次解析产生的受控临时资源集合 ID，用于前端标记会话资源归属与后端清理分组；**不用于拼接磁盘路径** |
  | `resources` | `EmbeddedResource[]` | 包内已登记的关联资源清单（无内嵌资源为 `[]`） |

- **前端对 `FileParseResponse` 的消费契约（前后端共同遵守，5C/5D/6 一致性依据）**：
  1. **包内资源命中**：前端在构造 `SourceDocument` 时，把 HTML 中 `img[src]`、`img[data-src]`（以及回填属性）的值与 `resources[].refs` 精确匹配（同时尝试 URL decode 后的值与规范化 `\`→`/` 形式）。命中的 `<img>` 生成 `ImageAsset`：`sourceRef={ type: "resource", ref: item.resourceId }`；若 `item.resolvedUrl` 非空则 `ImageAsset.originalUrl = item.resolvedUrl`，否则 `originalUrl = ""` 且 `sourceRef` 仍指向该本地资源。
  2. **转换源中的图片地址（与 PRD P0-9 两种模式严格对齐）**：
     - `online`（在线链接）模式：有 `originalUrl`（`resolvedUrl`）的图片写 `originalUrl` 到 Markdown；没有原始在线 URL 的内嵌图片无法给出可用外链——在 Markdown 中保留原 HTML 相对引用字符串（或 `data:` 原样）并给出界面提示“部分内嵌图片无原始在线链接，建议切换到‘本地下载’导出离线包”（绝不写 `http://127.0.0.1:18080/...` 或 `web2md.local` 临时地址）。
     - `local`（本地下载）模式：前端按 `clientKey = ImageAsset.imageId`、`sourceType = "resource"`、`sourceResourceId = item.resourceId` 调 API-4——后端直接从已登记的本地临时文件读字节落盘到图片批次目录（**零外网请求，断网可用，且复用同一套魔数/SVG 安全校验与 `images/img-...` 命名**）；成功 `ready` 后把该图片 token 改写为 `images/<fileName>`。
     - `data:image/...;base64,...` 内嵌图片：同样在前端直接生成 `sourceRef={ type: "data", ref: 内部旁表键 }` 的 `ImageAsset`，`local` 模式下提交 `sourceType="data"` + `dataUri` 给 API-4 落盘（零外网）；`online` 模式下若原 `src` 已是 `data:` 则保持 `data:`（或提示切本地模式减小 Markdown 体积，按 P0-9 规则 1 界面提示）。
  3. **左栏预览资源替换**：左栏渲染预览 HTML 时（仅预览副本，不改动送入 Step 0 的原始 `sourceDoc` HTML 字符串语义——转换流水线用 Step 7 懒加载回填与绝对化逻辑处理，预览副本额外把命中的包内资源 `src`/`href`/`data-src` 替换为 `item.previewUrl` 的绝对同源形式即 `new URL(item.previewUrl, window.location.origin).href`），开发态 `http://127.0.0.1:5180/api/v1/resources/<id>` 由 Vite `/api` 代理直达后端，运行态 `http://127.0.0.1:18080/api/v1/resources/<id>` 同源直达，两者都不需要 CORS。
- **错误与限额**：`EMPTY_FILE` 不单独设码——0 字节上传属于空文件，统一返回 **400 `INVALID_PARAMS`**？为对齐 PRD 5.2“空文件”业务语义且避免歧义，**空文件单独使用明确错误码**：在全局表中已列的码之外若用 `EMPTY_FILE` 必须同步进第 3 节表——本节统一采用 **400 `INVALID_PARAMS`** 并设 `details.reason = "EMPTY_FILE"`、`message = "上传的文件为空（0 字节）"`，这样第 3 节错误码集合保持封闭无需新增码；同理 `forcedCharset` 标签不在枚举内返回 `422 INVALID_PARAMS`。其余错误：`PAYLOAD_TOO_LARGE`（>20MB）、`UNSUPPORTED_FILE_TYPE`、`ZIP_CORRUPT`、`ZIP_SLIP_DETECTED`、`ZIP_ENCRYPTED`、`ZIP_LIMIT_EXCEEDED`、`ZIP_NO_HTML`、`MHTML_CORRUPT`、`MHTML_NO_HTML`、`ENCODING_DECODE_FAILED`、`INTERNAL_ERROR`（兜底）。响应时间目标 ≤3s（≤10MB `.html` P95 ≤2s），服务端硬预算 30s。

### 5.5 API-4 `POST /api/v1/images/download`

- **用途**：为 P0-9“本地下载”模式（以及 `online` 模式导出单 HTML 主动 Base64 内嵌选项）在统一 SSRF、防盗链重试、魔数/SVG 校验与硬限额下获取图片字节并落盘到受控临时目录，返回逐项结果与受控读取标识。
- **输入（`ImageDownloadRequest` JSON）**：

  | 字段 | 类型 | 必填/默认值 | 约束与语义 |
  |------|------|-------------|------------|
  | `items` | `ImageDownloadItem[]` | 必填，长度 `1`–`200` | 空数组报 `BATCH_EMPTY`，超过 200 报 `BATCH_ITEMS_EXCEEDED`（前端须先按规范化 URL/引用去重并截取前 200 个） |
  | `baseUrl` | `string` | 默认 `""` | 来源页基准 URL：仅当其为合法 `http(s)` 地址时用于图片首次 403 后的 `Referer` 重试；为空或非 http(s) 时不带 `Referer` 重试 |
  | `allowPrivate` | `boolean` | 默认 `false` | 仅本次请求内放行环回/私网/CGNAT 图片（对每次 TCP 连接前的实际 IP 及重定向每一跳生效）；`sourceType="resource"` 为本地已登记文件读取，不访问网络、不受 `allowPrivate` 影响；缓存复用前仍须对本次 `url` 执行完整协议/IP 策略校验 |

  `ImageDownloadItem` 字段：

  | 字段 | 类型 | 必填/默认值 | 约束与语义 |
  |------|------|-------------|------------|
  | `clientKey` | `string` | 必填 | 长度 `1`–`120`，调用方图片项唯一键（前端填 `ImageAsset.imageId`），在响应中原样返回以便精确匹配（同一请求内 `clientKey` 必须唯一，重复 `clientKey` 报 `422 INVALID_PARAMS` 防止结果错配） |
  | `sourceType` | `"url" / "data" / "resource"` | 必填 | 图片字节来源方式：`url` 远程下载、`data` 内嵌 Base64 字符串直接落盘、`resource` 从服务端已登记资源读取字节 |
  | `url` | `string` | `sourceType="url"` 时必填，其他情况省略或 `null` | 目标图片 `http(s)` URL，长度 ≤8192，不允许 userinfo；`sourceType != "url"` 时若提供非空 `url` 后端忽略且绝不发起网络请求 |
  | `dataUri` | `string` | `sourceType="data"` 时必填，其他情况省略或 `null` | 形如 `data:image/png;base64,...` 的字符串，长度 ≤14,000,000 字符；解码后仍受单张 ≤10MB 与魔数校验约束 |
  | `sourceResourceId` | `string` | `sourceType="resource"` 时必填，其他情况省略或 `null` | 已登记的 32 hex `resourceId`；必须真实存在且未过期，服务端从 `TempResourceRecord.absPath` 读字节（不接收任何文件路径参数） |

  请求示例：

  ```json
  {
    "items": [
      {"clientKey": "img-asset-01", "sourceType": "url", "url": "https://example.com/a.png"},
      {"clientKey": "img-asset-02", "sourceType": "data", "dataUri": "data:image/png;base64,iVBORw0KGgo="}
    ],
    "baseUrl": "https://example.com/post/1",
    "allowPrivate": false
  }
  ```

- **输出（200 `ImageBatchResponse`）**：

  | 字段 | 类型 | 说明 |
  |------|------|------|
  | `batchId` | `string`（32 hex） | 本次下载批次标识（对应独立批次临时子目录标识，用于服务端归属与生命周期清理；不返回文件系统绝对路径） |
  | `items` | `ImageItemResult[]` | 逐项结果列表，**顺序与请求 `items` 顺序一一对应**，且 `items[i].clientKey == 请求.items[i].clientKey`（双保险，前端既按位置也按 `clientKey` 核对） |
  | `summary` | `ImageBatchSummary` | 汇总计数：`total`（等于 `len(items)`）、`ready`（成功落盘且魔数校验通过的数量）、`failed`（`status="failed"` 的总数，恒满足 `ready + failed = total`）、`skipped`（`failed` 中因累计字节/批次 deadline 限额被跳过未完成的数量） |

  `ImageItemResult` 字段：

  | 字段 | 类型 | 说明 |
  |------|------|------|
  | `clientKey` | `string` | 原样回传请求项 `clientKey` |
  | `status` | `"ready" / "failed"` | 处理结果状态（后端响应只返回这两种终态） |
  | `fileName` | `string / null` | `ready` 时返回纯文件名（如 `img-001-a1b2c3d4.jpg`，ASCII 安全，不含目录）；`failed` 为 `null` |
  | `relativePath` | `string / null` | `ready` 时返回建议 Markdown 引用相对路径（如 `images/img-001-a1b2c3d4.jpg`）；`failed` 为 `null` |
  | `mimeType` | `string / null` | `ready` 时为魔数/安全清洗确认的真实 MIME（如 `image/jpeg`）；`failed` 为 `null` |
  | `ext` | `string / null` | `ready` 时为真实扩展名（`jpg`/`png`/`gif`/`webp`/`bmp`/`avif`/`ico`/`svg`，不带点）；`failed` 为 `null` |
  | `byteSize` | `number` | `ready` 时为非空文件字节数（`≥1`）；`failed` 时为 `0` |
  | `resourceId` | `string / null` | `ready` 时为 32 hex 受控资源读取 ID；`failed` 为 `null` |
  | `previewUrl` | `string / null` | `ready` 时为 `/api/v1/resources/<resourceId>`（供右栏预览映射与导出存活终检拉取字节）；`failed` 为 `null` |
  | `fromCache` | `boolean` | `ready` 且本次未发起外网下载、而是安全复用 TTL 内已落盘同 URL/同内容字节副本时为 `true`，否则 `false`（仅信息展示用，不改变资源可读保证） |
  | `error` | `object / null` | `status="failed"` 时为 `{ "code": string, "message": string, "details": object }`（`code` 取自第 3 节整体/单项适用错误码与补充单项错误码；`details` 可含 `upstreamStatus` 整数、`upstreamUrlHost` 脱敏主机名等，不含大段响应正文）；`status="ready"` 时固定为 `null` |

  响应示例（1 成功 1 失败）：

  ```json
  {
    "batchId": "4a9e12cd0f3b4c8f8e2d6a1b9c0d5e6f",
    "items": [
      {
        "clientKey": "img-asset-01",
        "status": "ready",
        "fileName": "img-001-9f86d081.png",
        "relativePath": "images/img-001-9f86d081.png",
        "mimeType": "image/png",
        "ext": "png",
        "byteSize": 14820,
        "resourceId": "8f3d2c1b0a9e4f67890123456789abcd",
        "previewUrl": "/api/v1/resources/8f3d2c1b0a9e4f67890123456789abcd",
        "fromCache": false,
        "error": null
      },
      {
        "clientKey": "img-asset-02",
        "status": "failed",
        "fileName": null,
        "relativePath": null,
        "mimeType": null,
        "ext": null,
        "byteSize": 0,
        "resourceId": null,
        "previewUrl": null,
        "fromCache": false,
        "error": {
          "code": "NON_IMAGE_CONTENT",
          "message": "返回非图片内容，可能被防盗链拦截",
          "details": {"upstreamStatus": 200}
        }
      }
    ],
    "summary": {"total": 2, "ready": 1, "failed": 1, "skipped": 0}
  }
  ```

- **复用与幂等实现规则**：后端可在进程内维护“规范化图片 URL → 已落盘资源记录引用”的缓存索引，键为规范化 URL（scheme 小写、host 小写、保留路径与 query——因为不同 query 可能指向不同裁剪图，**不得去掉 query 做 URL 归一**，缓存内部只比较字符串与哈希、日志不输出 query 原文）；命中未过期（未超 TTL 且目标文件仍存在）记录时：**先对本次请求 `url` 按本次 `allowPrivate` 重新执行协议与 DNS/IP 策略校验**（校验不通过立即按 `SSRF_BLOCKED`/`INVALID_URL` 记该项失败，绝不因命中缓存绕过 SSRF），校验通过后把已落盘字节复制（或硬链接后校验链接数，跨平台稳妥起见直接分块复制，单张 ≤10MB 复制开销极小）到当前 `batchId` 目录并生成新的 `resourceId` 登记项，返回 `fromCache=true`；新资源条目拥有独立 TTL，不受原批次到期清理影响。
- **整体级错误（整批不执行，HTTP 非 200）**：`BATCH_EMPTY`、`BATCH_ITEMS_EXCEEDED`、`INVALID_PARAMS`（字段缺失/类型错/`clientKey` 重复或超长/`sourceType` 与对应必填字段不匹配）、`PAYLOAD_TOO_LARGE`（JSON 体超整体上限）。注意：`url` 指向 `127.0.0.1` 而 `allowPrivate=false` **不是整体错误**——那是单项 SSRF 拒绝，整批仍返回 HTTP 200 并在该项 `error.code="SSRF_BLOCKED"` 返回失败（保证其余公网图片继续下载；只有整批参数非法才不执行）。对于全部是内网被拒绝图片的请求，HTTP 200 的 `summary` 为 `{total: N, ready: 0, failed: N, skipped: 0}`，前端按单项失败原因展示安全拦截说明。
- **超时、取消与并发**：单张 connect ≤5s、单张总（含一次 Referer 重试）≤15s；单批内部并发默认 5（代码常量上限校验 ≤6）；批次墙钟 120s 硬预算；客户端断开或前端子批 `AbortController` 取消时通过 `asyncio` 取消作用域中止未完成下载并删除未写完的 `.part` 临时文件（写文件先写 `<name>.part` 临时文件，魔数与大小校验通过且 `flush` 完成后原子重命名为最终 ASCII 文件名再登记 `resourceId`，保证任何时刻被登记的 `ready` 文件都是完整校验过的文件）。批次完成响应返回时，所有 `ready` 项的 `resourceId` 均已在登记表生效且立即可通过 API-5 读取。

### 5.6 API-5 `GET /api/v1/resources/{resourceId}`

- **用途**：为前端左栏预览（MHTML/ZIP 内嵌图片与 CSS）、右栏本地图片 `images/...` 映射预览、导出离线 ZIP/目录直写/单 HTML Base64 内嵌拉取真实图片字节，以及 P0-7 第 6 点“导出前本地图片存活终检”提供统一读取通道。
- **输入**：路径参数 `resourceId: string`，必须匹配 `^[0-9a-f]{32}$`；无查询参数（忽略多余查询参数但不用于任何寻址）。可选 `If-None-Match` 不支持缓存（响应 `Cache-Control: no-store`，每次实读文件确保存活终检不被浏览器 304 缓存欺骗——这是 P0-7 第 6 点“实际请求拉取字节、不因缓存 `ready` 跳过网络校验”的关键契约保障！）。
- **输出（200 二进制流）**：
  - Body：文件原始字节（流式分块发送，单文件 ≤10MB，编码/图片原始字节不重新压缩）；
  - Headers：见 2.5（`Content-Type` 为服务端校验后的安全 MIME；`Content-Disposition: inline; filename="<fileName>"`，文件名仅含 `[A-Za-z0-9._-]` 且不以 `.` 开头；`Cache-Control: no-store`；`X-Content-Type-Options: nosniff`；`Content-Length` 为实际字节数）。
- **读取安全检查顺序**：正则格式校验（不匹配 -> 400 `INVALID_RESOURCE_ID`）→ 查内存 `TempResourceRecord`（不存在 -> 404 `RESOURCE_NOT_FOUND`）→ 单调时钟 TTL 检查（过期 -> 从登记表标记删除并删除磁盘文件后返回 404 `RESOURCE_EXPIRED`）→ `absPath` 解析并验证 `Path(absPath).resolve().is_relative_to(tempRoot.resolve())`（防御符号链接或异常路径 -> 不存在/拒绝，按 404 `RESOURCE_NOT_FOUND` 处理）→ 文件真实存在且非目录（不存在 -> 404 `RESOURCE_NOT_FOUND`）→ 流式读取（读取期间若客户端断开立即关闭文件句柄）。
- **错误与前端处理**：
  - 400 `INVALID_RESOURCE_ID`、404 `RESOURCE_NOT_FOUND`、404 `RESOURCE_EXPIRED`（错误响应均为 JSON 统一错误体，不是纯文本 404）。
  - 常规预览 `<img>` 加载失败/捕获非 2xx：前端不直接往 Markdown 写本地死链；在预览层用占位提示或回退显示，并在工具条提示“部分临时资源已过期，重新下载可恢复本地图片”。
  - **导出前存活终检（P0-7 第 6 点）**：前端解析当前生效 Markdown 的**图片语法节点**（跳过代码块）提取所有 `images/<fileName>` 引用，对每个引用查找当前 `ImageAsset`（以 `localPath` 精确匹配）：
    1. 用 API-5 `fetch(previewUrl, { cache: "no-store" })` **实际拉取字节**（不用内存缓存状态跳过）；返回 2xx 且字节非空且前端抽检魔数非 HTML 头则通过，直接使用刚拉取的字节打包（保证打包进 ZIP 的字节就是刚才确认可读的同一字节，消除“检查后文件又被删”的 TOCTOU 竞态！）。
    2. 拉取返回 404（`RESOURCE_NOT_FOUND` / `RESOURCE_EXPIRED`）或网络/字节读取失败时：若该项 `originalUrl` 是合法 http(s) 或存在 `sourceType="data"`/`resource` 有效源，立即调用 API-4 对该子集（`sourceType` 按可用源选择 `url` 或 `data`/`resource`）**自动重新下载一次**（后端执行完整 SSRF 与魔数校验）；重下成功后更新内存中该条 `ImageAsset` 的 `resourceId`/`previewUrl`（`localPath` 保持不变以免 Markdown 需要改写，或同步更新 `localPath` 与 Markdown 中该图片 token——统一约定：**重下成功后优先复用原 `fileName` 或同步在导出副本里更新 `localPath`**：为彻底简化不变量，导出器只在内存构建一份 `exportImageMap: localPath -> 拉取到的字节` 与 `exportMarkdown`（导出副本字符串），若重下返回新 `fileName` 则把 `exportMarkdown` 中该图片 token 的地址改为新 `images/<newFileName>` 并以新文件名写入 ZIP `images/` 目录；若原 `localPath` 不变也可直接同名放入——两种情况都以 `exportMarkdown` 最终引用集合与 `exportFiles` 键集合严格相等为准，导出前做一次集合相等断言）。
    3. 重下仍失败：仅在**导出副本 `exportMarkdown`** 中把该图片 token 目标地址替换为该条目 `originalUrl`（若 `originalUrl` 非合法 http(s) 或为空，则移除该失效图片语法并在摘要中计入 `removed`，绝不留 `images/...` 死链），**不修改用户右栏编辑器文本**；导出完成后弹非阻断提示“X 张本地图片临时缓存已失效已在导出文件中回退为原在线链接，Y 张无在线链接已移除失效引用”。
    4. 硬保证自检：写入 ZIP 前断言：① `exportMarkdown` 中所有 `![...](images/...)` 目标路径集合 `refsLocal` 与待写入 ZIP 的 `images/` 文件路径集合 `filesInZip` 满足 **`refsLocal ⊆ filesInZip` 且每个文件字节数 >0 且魔数通过**；单 HTML 中**不含任何 `images/` 本地相对引用**（只能出现已内嵌的 `data:image/...` 或回退的合法 `https?://` 原 URL）。任一断言不满足则中止导出并提示内部错误，绝不把含本地死链的文件交给用户。

---

## 数据字典

> 本节是全部跨层核心实体与接口模型字段的**单一权威定义**（与 `00-global-rules.md` 第 8 节一致）。字段命名在线上 JSON 与 TypeScript 中均为 `camelCase`；Python 内部以同名语义的 `snake_case` 书写并通过 `ContractModel` 映射，第 5 节与 `tech-arch.md` 引用同一标识。`适用版本与生效依据` 中“随 M1-3-r2 生效”指验收通过后作为实现基线；`关联 CHG` 为首轮基线，尚未发生 CHG 故统一填 `-`。

| 实体/接口 | 字段 | 字段含义 | 类型 | 必填/默认值 | 枚举与状态机 | 适用版本与生效依据 | 关联 CHG |
|-----------|------|----------|------|-------------|--------------|--------------------|----------|
| ErrorBody | error | 统一错误包装对象 | `object` | 必填（仅非 2xx JSON 错误响应） | 包含且仅含 `code`、`message`、`details`、`requestId` 四键 | M1（v1.0）/ M1-3-r2 已验收生效 | - |
| ErrorBody | error.code | 机器可读错误码 | `string` | 必填 | 第 3 节错误码表枚举集合 | M1（v1.0）/ M1-3-r2 已验收生效 | - |
| ErrorBody | error.message | 人类可读中文错误说明（不含堆栈/敏感 query） | `string` | 必填 | 非空自由文本 | M1（v1.0）/ M1-3-r2 已验收生效 | - |
| ErrorBody | error.details | 结构化错误上下文（`upstreamStatus`/`phase`/`issues` 等） | `object`（`Record<string, unknown>`） | 必填，默认 `{}`（不得为 `null`） | 键按 2.4 节允许集合，值为 JSON 安全类型 | M1（v1.0）/ M1-3-r2 已验收生效 | - |
| ErrorBody | error.requestId | 请求追踪 ID，与响应头 `X-Request-Id` 一致 | `string` | 必填 | 32 位 hex 或合法 `X-Request-Id` 字符集 | M1（v1.0）/ M1-3-r2 已验收生效 | - |
| HealthResponse | status | 存活状态常量 | `string` | 必填 | `"ok"` | M1（v1.0）/ M1-3-r2 已验收生效 | - |
| HealthResponse | version | 后端应用语义化版本 | `string` | 必填 | 形如 `0.1.0` | M1（v1.0）/ M1-3-r2 已验收生效 | - |
| HealthResponse | apiVersion | API 主版本标识 | `string` | 必填 | `"v1"` | M1（v1.0）/ M1-3-r2 已验收生效 | - |
| FetchRequest | url | 待抓取网页 URL | `string` | 必填，长度 1–8192 | `http://` 或 `https://` 开头，不含 userinfo | M1（v1.0）/ M1-3-r2 已验收生效 | - |
| FetchRequest | allowPrivate | 单次请求内网/本机访问授权标志 | `boolean` | 选填，默认 `false` | `true`（放行环回/私网/CGNAT）/ `false`（仅公网全局单播）；均恒拒链路本地、未指定与组播 | M1（v1.0）/ M1-3-r2 已验收生效 | - |
| FetchRequest | forcedCharset | 手动指定解码字符编码 | `string / null` | 选填，默认 `null`（自动识别） | `null` / `"utf-8"` / `"gbk"` / `"gb18030"` / `"big5"`（别名 `"gb2312"` 归一为 `"gb18030"`） | M1（v1.0）/ M1-3-r2 已验收生效 | - |
| WarningItem | code | 非阻断警告类型编码 | `string` | 必填 | `REDIRECTED` / `NON_UTF8_CONVERTED` / `CHARSET_FORCED` / `META_CHARSET_MISMATCH` / `LIKELY_SPA_SHELL` / `NO_BASE_URL` / `ZIP_MAIN_HTML_FALLBACK` / `LOCAL_RELATIVE_RESOURCE_UNMAPPED` / `MHTML_RESOURCE_UNMAPPED` | M1（v1.0）/ M1-3-r2 已验收生效 | - |
| WarningItem | message | 界面警告汇总条直接展示的中文说明 | `string` | 必填 | 非空文本 | M1（v1.0）/ M1-3-r2 已验收生效 | - |
| WarningItem | details | 警告附加结构化参数（跳数、编码、候选相对路径等） | `object`（`Record<string, unknown>`） | 选填，默认 `{}` | JSON 安全键值，不含服务器绝对路径 | M1（v1.0）/ M1-3-r2 已验收生效 | - |
| FetchResponse | html | 解码后的 UTF-8 原始 HTML（未经过去噪） | `string` | 必填 | UTF-8 字符串，累计字节 ≤10MB | M1（v1.0）/ M1-3-r2 已验收生效 | - |
| FetchResponse | baseUrl | 前端相对 URL 绝对化基准地址 | `string` | 必填 | 合法 `http(s)` URL，等于 `finalUrl` | M1（v1.0）/ M1-3-r2 已验收生效 | - |
| FetchResponse | finalUrl | 跟随全部重定向后的最终落地 URL | `string` | 必填 | 合法 `http(s)` URL | M1（v1.0）/ M1-3-r2 已验收生效 | - |
| FetchResponse | title | 网页 `<title>` 提取文本 | `string / null` | 必填（无标题为 `null`） | 非空字符串或 `null` | M1（v1.0）/ M1-3-r2 已验收生效 | - |
| FetchResponse | charset | 实际用于解码的规范编码名 | `string` | 必填 | 如 `utf-8` / `gb18030` / `big5` 等实际 codec 规范名 | M1（v1.0）/ M1-3-r2 已验收生效 | - |
| FetchResponse | sourceType | 来源类型标识 | `string` | 必填 | `"url"` | M1（v1.0）/ M1-3-r2 已验收生效 | - |
| FetchResponse | warnings | 非阻断警告列表 | `WarningItem[]` | 必填，默认 `[]` | 元素 `code` 见 `WarningItem.code` | M1（v1.0）/ M1-3-r2 已验收生效 | - |
| EmbeddedResource | resourceId | 单个已登记内嵌/解包资源的受控读取 ID | `string` | 必填 | `^[0-9a-f]{32}$` | M1（v1.0）/ M1-3-r2 已验收生效 | - |
| EmbeddedResource | kind | 资源类别（决定预览/导出用途与安全 MIME 策略） | `string` | 必填 | `image` / `stylesheet` / `font` / `other` | M1（v1.0）/ M1-3-r2 已验收生效 | - |
| EmbeddedResource | refs | 可用于匹配主 HTML 原始属性值的等价引用键集合 | `string[]` | 必填（至少 1 个元素） | 原始属性字符串、包内规范化相对路径或 URL 解码形式 | M1（v1.0）/ M1-3-r2 已验收生效 | - |
| EmbeddedResource | resolvedUrl | 可还原的原始在线 http(s) 绝对 URL；不可还原为 `null` | `string / null` | 必填（不可还原为 `null`） | 合法 `http(s)` URL 或 `null` | M1（v1.0）/ M1-3-r2 已验收生效 | - |
| EmbeddedResource | previewUrl | 受控资源相对读取地址 | `string` | 必填 | 形如 `/api/v1/resources/<32hex>` | M1（v1.0）/ M1-3-r2 已验收生效 | - |
| EmbeddedResource | mimeType | 服务端识别的安全 MIME | `string` | 必填 | 2.5 节安全 MIME 白名单或 `application/octet-stream` | M1（v1.0）/ M1-3-r2 已验收生效 | - |
| EmbeddedResource | byteSize | 资源真实字节数 | `number`（整数） | 必填 | `1` 至对应资源上限（字节） | M1（v1.0）/ M1-3-r2 已验收生效 | - |
| FileParseResponse | sourceType | 上传文件解析后的来源类型 | `string` | 必填 | `html`（含 `.htm`）/ `mhtml`（含 `.mht`）/ `zip` | M1（v1.0）/ M1-3-r2 已验收生效 | - |
| FileParseResponse | html | UTF-8 主 HTML 原文 | `string` | 必填 | UTF-8 字符串 | M1（v1.0）/ M1-3-r2 已验收生效 | - |
| FileParseResponse | baseUrl | 原始外部页面 http(s) 基准地址；无法确定时为 `""` | `string` | 必填（无基准为 `""`） | 合法 `http(s)` URL 或空字符串 `""` | M1（v1.0）/ M1-3-r2 已验收生效 | - |
| FileParseResponse | title | 主 HTML 标题 | `string / null` | 必填（无标题为 `null`） | 非空字符串或 `null` | M1（v1.0）/ M1-3-r2 已验收生效 | - |
| FileParseResponse | charset | 主 HTML 实际解码编码名 | `string` | 必填 | 实际 codec 规范名 | M1（v1.0）/ M1-3-r2 已验收生效 | - |
| FileParseResponse | warnings | 非阻断警告列表 | `WarningItem[]` | 必填，默认 `[]` | 见 `WarningItem.code` | M1（v1.0）/ M1-3-r2 已验收生效 | - |
| FileParseResponse | resourceSetId | 本次解析的临时资源集合归属 ID | `string` | 必填 | `^[0-9a-f]{32}$` | M1（v1.0）/ M1-3-r2 已验收生效 | - |
| FileParseResponse | resources | 关联包内资源映射清单 | `EmbeddedResource[]` | 必填，默认 `[]` | 元素结构见 `EmbeddedResource` | M1（v1.0）/ M1-3-r2 已验收生效 | - |
| ImageDownloadItem | clientKey | 调用方图片项唯一关联键（前端 `ImageAsset.imageId`） | `string` | 必填，长度 1–120 | 同一请求内唯一 | M1（v1.0）/ M1-3-r2 已验收生效 | - |
| ImageDownloadItem | sourceType | 图片字节来源方式 | `string` | 必填 | `url` / `data` / `resource` | M1（v1.0）/ M1-3-r2 已验收生效 | - |
| ImageDownloadItem | url | 远程图片地址（`sourceType="url"` 时必填） | `string / null` | 条件必填（`sourceType="url"` 必填；其余选填默认 `null`） | 合法 `http(s)` URL，不含 userinfo | M1（v1.0）/ M1-3-r2 已验收生效 | - |
| ImageDownloadItem | dataUri | 内嵌 Base64 图片 Data URI（`sourceType="data"` 时必填） | `string / null` | 条件必填（`sourceType="data"` 必填；其余选填默认 `null`） | `data:image/<subtype>;base64,` 前缀且长度 ≤14000000 字符 | M1（v1.0）/ M1-3-r2 已验收生效 | - |
| ImageDownloadItem | sourceResourceId | 已登记源资源 ID（`sourceType="resource"` 时必填） | `string / null` | 条件必填（`sourceType="resource"` 必填；其余选填默认 `null`） | `^[0-9a-f]{32}$` | M1（v1.0）/ M1-3-r2 已验收生效 | - |
| ImageDownloadRequest | items | 本批待处理图片项列表（去重后） | `ImageDownloadItem[]` | 必填，长度 1–200 | 1 至 200 项；空或超 200 整批拒绝 | M1（v1.0）/ M1-3-r2 已验收生效 | - |
| ImageDownloadRequest | baseUrl | 来源页基准 URL（用于 403 防盗链 `Referer` 重试） | `string` | 选填，默认 `""` | 合法 `http(s)` URL 或空字符串 | M1（v1.0）/ M1-3-r2 已验收生效 | - |
| ImageDownloadRequest | allowPrivate | 本次图片下载内网/环回单次授权标志 | `boolean` | 选填，默认 `false` | `true` / `false`；单次有效且约束整条重定向链 | M1（v1.0）/ M1-3-r2 已验收生效 | - |
| ImageItemResult | clientKey | 回传请求项关联键 | `string` | 必填 | 与对应请求项 `clientKey` 完全相等 | M1（v1.0）/ M1-3-r2 已验收生效 | - |
| ImageItemResult | status | 单项处理终态 | `string` | 必填 | `ready`（落盘校验成功可读取）/ `failed`（失败或未下载，附 `error`） | M1（v1.0）/ M1-3-r2 已验收生效 | - |
| ImageItemResult | fileName | 服务端生成的 ASCII 安全纯文件名（不含目录） | `string / null` | 条件必填（`ready` 非空；`failed` 为 `null`） | `img-NNN-XXXXXXXX.<ext>` 形式 | M1（v1.0）/ M1-3-r2 已验收生效 | - |
| ImageItemResult | relativePath | 建议写入 Markdown 的图片相对路径 | `string / null` | 条件必填（`ready` 非空；`failed` 为 `null`） | `images/<fileName>`（正斜杠） | M1（v1.0）/ M1-3-r2 已验收生效 | - |
| ImageItemResult | mimeType | 魔数确认的真实 MIME | `string / null` | 条件必填（`ready` 非空；`failed` 为 `null`） | `image/jpeg` / `image/png` / `image/gif` / `image/webp` / `image/bmp` / `image/avif` / `image/x-icon` / `image/svg+xml` | M1（v1.0）/ M1-3-r2 已验收生效 | - |
| ImageItemResult | ext | 真实格式扩展名（不带点） | `string / null` | 条件必填（`ready` 非空；`failed` 为 `null`） | `jpg` / `png` / `gif` / `webp` / `bmp` / `avif` / `ico` / `svg` | M1（v1.0）/ M1-3-r2 已验收生效 | - |
| ImageItemResult | byteSize | 落盘文件字节数 | `number`（整数） | 必填 | `ready` 时 ≥1 且 ≤10485760；`failed` 时为 `0` | M1（v1.0）/ M1-3-r2 已验收生效 | - |
| ImageItemResult | resourceId | 受控资源读取 ID | `string / null` | 条件必填（`ready` 非空；`failed` 为 `null`） | `^[0-9a-f]{32}$` | M1（v1.0）/ M1-3-r2 已验收生效 | - |
| ImageItemResult | previewUrl | 受控资源相对读取地址 | `string / null` | 条件必填（`ready` 非空；`failed` 为 `null`） | `/api/v1/resources/<resourceId>` | M1（v1.0）/ M1-3-r2 已验收生效 | - |
| ImageItemResult | fromCache | 是否复用本地缓存字节而未发外网下载 | `boolean` | 必填（默认语义 `false`） | `true` / `false` | M1（v1.0）/ M1-3-r2 已验收生效 | - |
| ImageItemResult | error | 单项失败详情；成功时固定为 `null` | `object / null` | 条件必填（`failed` 为非空对象；`ready` 为 `null`） | 对象键固定为 `code`、`message`、`details` | M1（v1.0）/ M1-3-r2 已验收生效 | - |
| ImageBatchSummary | total | 本批提交图片总项数 | `number`（整数） | 必填 | 等于 `len(items)`（1–200） | M1（v1.0）/ M1-3-r2 已验收生效 | - |
| ImageBatchSummary | ready | 成功落盘并可读取的图片数 | `number`（整数） | 必填 | `0` 至 `total` | M1（v1.0）/ M1-3-r2 已验收生效 | - |
| ImageBatchSummary | failed | 失败（含限额/超预算跳过）的图片总数 | `number`（整数） | 必填 | 恒满足 `ready + failed = total` | M1（v1.0）/ M1-3-r2 已验收生效 | - |
| ImageBatchSummary | skipped | 因 100MB 累计限额或批次 120s deadline 未完成的子集计数（属于 `failed` 子集） | `number`（整数） | 必填 | `0` 至 `failed` | M1（v1.0）/ M1-3-r2 已验收生效 | - |
| ImageBatchResponse | batchId | 本次下载批次 ID | `string` | 必填 | `^[0-9a-f]{32}$` | M1（v1.0）/ M1-3-r2 已验收生效 | - |
| ImageBatchResponse | items | 与请求等长同序的逐项结果列表 | `ImageItemResult[]` | 必填 | 长度等于请求 `items.length` | M1（v1.0）/ M1-3-r2 已验收生效 | - |
| ImageBatchResponse | summary | 汇总计数对象 | `ImageBatchSummary` | 必填 | 满足 `ready + failed = total` 等不变量 | M1（v1.0）/ M1-3-r2 已验收生效 | - |
| SourceDocument | sourceType | 前端统一来源文档类型 | `string` | 必填 | `url` / `html` / `mhtml` / `zip` / `paste` / `sample` | M1（v1.0）/ M1-3-r2 已验收生效（前端内存模型） | - |
| SourceDocument | documentId | 当前会话内来源文档实例 ID（每次加载新输入重新生成，用于丢弃过期转换/下载响应） | `string` | 必填 | 前端生成 UUID/随机 ID | M1（v1.0）/ M1-3-r2 已验收生效（前端内存模型） | - |
| SourceDocument | inputUrl | 用户输入的原始 URL（`sourceType="url"` 时记录；其他来源可为 `null`） | `string / null` | 必填（非 URL 来源为 `null`） | 原始输入字符串或 `null` | M1（v1.0）/ M1-3-r2 已验收生效（前端内存模型） | - |
| SourceDocument | fileName | 原始上传文件名或导出标题参考（纯展示名，不含磁盘路径） | `string / null` | 必填（非文件来源可为 `null`） | 非空展示字符串或 `null` | M1（v1.0）/ M1-3-r2 已验收生效（前端内存模型） | - |
| SourceDocument | baseUrl | 解析基准地址（接口 `baseUrl` 或粘贴输入的可选基准 URL；无有效 http(s) 基准时为 `""`） | `string` | 必填 | 合法 `http(s)` URL 或 `""` | M1（v1.0）/ M1-3-r2 已验收生效（前端内存模型） | - |
| SourceDocument | title | 来源文档标题 | `string / null` | 必填 | 非空字符串或 `null` | M1（v1.0）/ M1-3-r2 已验收生效（前端内存模型） | - |
| SourceDocument | html | UTF-8 HTML 字符串（粘贴输入也归一 LF 换行） | `string` | 必填 | 非空 HTML 字符串（大小受导入/性能提示约束） | M1（v1.0）/ M1-3-r2 已验收生效（前端内存模型） | - |
| SourceDocument | charset | 实际解码编码名（粘贴/示例未解码字节的标 `"utf-8"` 或 `"paste"`，统一标 `"utf-8"`） | `string` | 必填 | 如 `utf-8` / `gb18030` / `big5` | M1（v1.0）/ M1-3-r2 已验收生效（前端内存模型） | - |
| SourceDocument | warnings | 来源解析阶段警告列表（后端 `warnings` 原样承接） | `WarningItem[]` | 必填，默认 `[]` | 元素结构见 `WarningItem` | M1（v1.0）/ M1-3-r2 已验收生效（前端内存模型） | - |
| SourceDocument | resources | 包内关联资源映射列表（供左栏预览替换与图片资源映射） | `EmbeddedResource[]` | 必填，默认 `[]` | 元素结构见 `EmbeddedResource` | M1（v1.0）/ M1-3-r2 已验收生效（前端内存模型） | - |
| SourceDocument | resourceSetId | 后端解析分配的资源集合 ID（非文件/URL 来源为 `null`） | `string / null` | 必填 | 32 hex 或 `null` | M1（v1.0）/ M1-3-r2 已验收生效（前端内存模型） | - |
| ConversionSettings | contentMode | 内容模式三档（锁定由 `includeSelector` 非空优先覆盖） | `string` | 必填，默认 `"smart"` | `smart`（智能正文）/ `denoised-full`（全文去噪）/ `raw-full`（原始全文） | M1（v1.0）/ M1-3-r2 已验收生效（全局偏好入 `localStorage` 白名单） | - |
| ConversionSettings | preset | 当前参数预设标识 | `string` | 必填，默认 `"default-gfm"` | `default-gfm`（默认 GFM 标准）/ `concise`（简洁文档）/ `custom`（自定义，用户改任一项后标记） | M1（v1.0）/ M1-3-r2 已验收生效（持久化偏好） | - |
| ConversionSettings | headingStyle | Turndown 标题风格 | `string` | 必填，默认 `"atx"` | `atx` / `setext` | M1（v1.0）/ M1-3-r2 已验收生效（持久化偏好） | - |
| ConversionSettings | bulletListMarker | Turndown 无序列表标记（必须显式 `-` 默认） | `string` | 必填，默认 `"-"` | `-` / `*` / `+` | M1（v1.0）/ M1-3-r2 已验收生效（持久化偏好） | - |
| ConversionSettings | codeBlockStyle | Turndown 代码块风格 | `string` | 必填，默认 `"fenced"` | `fenced` / `indented` | M1（v1.0）/ M1-3-r2 已验收生效（持久化偏好） | - |
| ConversionSettings | emDelimiter | 斜体定界符 | `string` | 必填，默认 `"_"` | `_` / `*` | M1（v1.0）/ M1-3-r2 已验收生效（持久化偏好） | - |
| ConversionSettings | strongDelimiter | 粗体定界符 | `string` | 必填，默认 `"**"` | `**` / `__` | M1（v1.0）/ M1-3-r2 已验收生效（持久化偏好） | - |
| ConversionSettings | linkStyle | 链接风格 | `string` | 必填，默认 `"inlined"` | `inlined` / `referenced` | M1（v1.0）/ M1-3-r2 已验收生效（持久化偏好） | - |
| ConversionSettings | linkReferenceStyle | 引用式链接标签风格（仅 `linkStyle="referenced"` 时生效） | `string` | 必填，默认 `"full"` | `full` / `collapsed` / `shortcut` | M1（v1.0）/ M1-3-r2 已验收生效（持久化偏好） | - |
| ConversionSettings | hr | 水平分割线字符串 | `string` | 必填，默认 `"---"` | 非空字符串（默认 `"---"`） | M1（v1.0）/ M1-3-r2 已验收生效（持久化偏好） | - |
| ConversionSettings | tables | GFM 表格开关 | `boolean` | 必填，默认 `true` | `true` / `false` | M1（v1.0）/ M1-3-r2 已验收生效（持久化偏好） | - |
| ConversionSettings | strikethrough | 删除线开关（开启时由自研规则输出 `~~...~~`） | `boolean` | 必填，默认 `true` | `true` / `false` | M1（v1.0）/ M1-3-r2 已验收生效（持久化偏好） | - |
| ConversionSettings | taskListItems | GFM 任务列表开关 | `boolean` | 必填，默认 `true` | `true` / `false` | M1（v1.0）/ M1-3-r2 已验收生效（持久化偏好） | - |
| ConversionSettings | keepImages | 保留图片开关 | `boolean` | 必填，默认 `true` | `true` / `false`（关闭时 Turndown 输出不含图片语法且不下载未引用图片） | M1（v1.0）/ M1-3-r2 已验收生效（持久化偏好） | - |
| ConversionSettings | removeEmptyLinks | 移除空链接文本/空 href 链接开关 | `boolean` | 必填，默认 `true` | `true` / `false` | M1（v1.0）/ M1-3-r2 已验收生效（持久化偏好） | - |
| ConversionSettings | keepMathLatex | 公式转 LaTeX 正确性开关 | `boolean` | 必填，默认 `true` | `true` / `false`（关闭时仍删 `.katex-html` 叠字层只留单份文本） | M1（v1.0）/ M1-3-r2 已验收生效（持久化偏好） | - |
| ConversionSettings | smartCodeBlock | 智能代码块（去行号/复制按钮/语言标记）开关 | `boolean` | 必填，默认 `true` | `true` / `false` | M1（v1.0）/ M1-3-r2 已验收生效（持久化偏好） | - |
| ConversionSettings | tableSafety | 表格防错列保护开关（与 `tables` 同开时生效） | `boolean` | 必填，默认 `true` | `true` / `false` | M1（v1.0）/ M1-3-r2 已验收生效（持久化偏好） | - |
| ConversionSettings | stripZeroWidth | 零宽字符清理开关（Step 7 与自定义文本规则读取） | `boolean` | 必填，默认 `true` | `true` / `false` | M1（v1.0）/ M1-3-r2 已验收生效（持久化偏好） | - |
| ConversionSettings | keepAllTabs | 包含全部选项卡开关（默认 false 仅留激活面板；开启时补标签小标题） | `boolean` | 必填，默认 `false` | `true` / `false` | M1（v1.0）/ M1-3-r2 已验收生效（持久化偏好） | - |
| ConversionSettings | keepMediaPlaceholders | 白名单视频/音频媒体占位链接开关 | `boolean` | 必填，默认 `true` | `true` / `false` | M1（v1.0）/ M1-3-r2 已验收生效（持久化偏好） | - |
| ConversionSettings | denoiseHiddenFloat | 悬浮窗/挂件过滤与辅助无障碍短标签清理子开关（Step 5③ 与 Step 5② 中 `.sr-only` 短标签部分） | `boolean` | 必填，默认 `true` | `true` / `false`（`false` 时保留更多悬浮挂件供对照；Step 5② 中 `display:none` 隐藏重复副本删除属防重复底线仍按 P0-5 速查表所有模式执行，界面帮助文案如实说明该开关控制范围） | M1（v1.0）/ M1-3-r2 已验收生效（持久化偏好） | - |
| ConversionSettings | denoiseFeatureDensity | 分词特征与链接密度去噪子开关（Step 5④） | `boolean` | 必填，默认 `true` | `true` / `false` | M1（v1.0）/ M1-3-r2 已验收生效（持久化偏好） | - |
| ConversionSettings | metadataStyle | 文首出处样式 | `string` | 必填，默认 `"frontmatter"` | `frontmatter`（YAML 头）/ `quote`（文首引用块）/ `none`（不附加） | M1（v1.0）/ M1-3-r2 已验收生效（持久化偏好；切换只精准改文首出处块） | - |
| ConversionSettings | includeSelector | 点选正文锁定 CSS 选择器（空串表示未锁定） | `string` | 必填，默认 `""` | 合法 CSS 选择器字符串或 `""` | M1（v1.0）/ M1-3-r2 已验收生效（**会话内存**，不入 `localStorage`，换文档清空） | - |
| ConversionSettings | includeTargetUid | 点选锁定时预绑定的目标节点 `uid`（用于在 `workDoc` 精确定位，解除锁定为 `null`） | `string / null` | 必填，默认 `null` | 数字字符串 UID 或 `null` | M1（v1.0）/ M1-3-r2 已验收生效（**会话内存**，不入 `localStorage`） | - |
| ConversionSettings | pickedExcludeStack | 点选排除选择器栈（栈底到栈顶顺序，支持 pop 撤销） | `string[]` | 必填，默认 `[]` | CSS 选择器字符串数组，元素去重 | M1（v1.0）/ M1-3-r2 已验收生效（**会话内存**，不入 `localStorage`，`全部重置` 清空） | - |
| ConversionSettings | customCssSelectors | 用户手动输入的 CSS 忽略规则列表（与点选栈分开存储） | `string[]` | 必填，默认 `[]` | 用户输入 CSS 选择器数组（非法项标红跳过） | M1（v1.0）/ M1-3-r2 已验收生效（**会话内存**，换文档清空；`全部重置` 点选操作**不清除**） | - |
| ConversionResult | rawBodyMarkdown | 当前 `ConversionSettings` 经 Step 0–8 + Turndown 直接生成的正文 Markdown（不含出处块与图片本地路径改写） | `string` | 必填 | LF 换行字符串 | M1（v1.0）/ M1-3-r2 已验收生效（前端内存） | - |
| ConversionResult | metadataBlock | 按 `metadataStyle` 与 `sourceMeta` 生成的文首出处块字符串（`none` 时为 `""`） | `string` | 必填 | `metadataStyle="none"` 时为 `""`；否则含结尾分隔空行的文首块 | M1（v1.0）/ M1-3-r2 已验收生效（前端内存） | - |
| ConversionResult | metadataLength | 文首出处块在 `markdown` 中占据的起始字符长度（字符偏移 `[0, metadataLength)` 为出处块区间，其余为正文区） | `number`（整数） | 必填 | `0` 至 `markdown.length`；切换 `metadataStyle` 只替换该区间 | M1（v1.0）/ M1-3-r2 已验收生效（前端内存） | - |
| ConversionResult | markdown | 当前生效 Markdown（含出处块、图片 token 映射与可能的用户手动修改；右栏源码直接编辑此字段） | `string` | 必填 | UTF-8 / LF 换行字符串 | M1（v1.0）/ M1-3-r2 已验收生效（前端内存） | - |
| ConversionResult | isDirty | 手动修改保护标记（与 PRD `isDirty` 同名，全代码库唯一字段名，禁止另起别名） | `boolean` | 必填，默认 `false` | `true` / `false`；用户在右栏手动修改正文时置 `true`；点击“重置为转换结果”、确认覆盖重转或加载新输入后置 `false`（仅切换 `metadataStyle` 精准替换文首出处块时不改变正文手改内容，`isDirty` 保持不变） | M1（v1.0）/ M1-3-r2 已验收生效（前端内存） | - |
| ConversionResult | metrics | 三段式漏斗与耗时统计对象 | `FunnelMetrics` | 必填 | 结构见 `FunnelMetrics` | M1（v1.0）/ M1-3-r2 已验收生效（前端内存） | - |
| ConversionResult | removedRegions | 去噪/范围裁剪/手动排除移除区域映射列表（仅存内存，不写进 HTML 或导出文件） | `RemovedRegion[]` | 必填，默认 `[]` | 元素结构见 `RemovedRegion` | M1（v1.0）/ M1-3-r2 已验收生效（前端内存） | - |
| ConversionResult | sourceMeta | 文首出处元数据对象（仅真实字段，缺失为 `null` 不编造） | `SourceMeta` | 必填 | 结构见 `SourceMeta` | M1（v1.0）/ M1-3-r2 已验收生效（前端内存） | - |
| ConversionResult | warnings | 流水线与质量启发式警告列表（登录墙/截断/回退等） | `QualityWarning[]` | 必填，默认 `[]` | 元素结构见 `QualityWarning` | M1（v1.0）/ M1-3-r2 已验收生效（前端内存） | - |
| FunnelMetrics | original | 原始输入段计数（完整 `sourceDoc`） | `StructureCounts` | 必填 | `{ images, tables, codeBlocks, headings, textChars }` 均为非负整数 | M1（v1.0）/ M1-3-r2 已验收生效（前端内存） | - |
| FunnelMetrics | source | 转换源段计数（送入 Turndown 的同一 DOM） | `StructureCounts` | 必填 | 同上五键非负整数 | M1（v1.0）/ M1-3-r2 已验收生效（前端内存） | - |
| FunnelMetrics | markdown | 最终 Markdown 段计数（剥离文首 Frontmatter/引用出处后正文解析所得） | `StructureCounts` | 必填 | 结构同 `original` 五键；`headings` 只计正文标题不含 Frontmatter `title` | M1（v1.0）/ M1-3-r2 已验收生效（前端内存） | - |
| StructureCounts | images | 结构计数项：图片数（原始/转换源段统计 `img` 元素数；Markdown 段统计图片语法节点数） | `number`（整数） | 必填 | 非负整数 ≥0 | M1（v1.0）/ M1-3-r2 已验收生效（前端内存） | - |
| StructureCounts | tables | 结构计数项：表格数（DOM 段统计 `table` 元素数；Markdown 段统计 GFM 表格块或保留 `<table>` 数） | `number`（整数） | 必填 | 非负整数 ≥0 | M1（v1.0）/ M1-3-r2 已验收生效（前端内存） | - |
| StructureCounts | codeBlocks | 结构计数项：代码块数（DOM 段统计 `<pre>` 代码容器数；Markdown 段统计围栏/缩进代码块节点数） | `number`（整数） | 必填 | 非负整数 ≥0 | M1（v1.0）/ M1-3-r2 已验收生效（前端内存） | - |
| StructureCounts | headings | 结构计数项：标题数（DOM 段统计 `h1`–`h6` 节点数；Markdown 段只统计剥离 Frontmatter 后正文标题节点） | `number`（整数） | 必填 | 非负整数 ≥0 | M1（v1.0）/ M1-3-r2 已验收生效（前端内存） | - |
| StructureCounts | textChars | 有效文本字数（去全部空白字符后的字符数） | `number`（整数） | 必填 | 非负整数 ≥0 | M1（v1.0）/ M1-3-r2 已验收生效（前端内存） | - |
| FunnelMetrics | pipelineMs | Step 0–8 预处理耗时（毫秒） | `number` | 必填 | ≥0 | M1（v1.0）/ M1-3-r2 已验收生效（前端内存） | - |
| FunnelMetrics | turndownMs | Turndown 纯转换耗时（毫秒） | `number` | 必填 | ≥0 | M1（v1.0）/ M1-3-r2 已验收生效（前端内存） | - |
| FunnelMetrics | totalMs | 本次端到端本地转换总耗时（`pipelineMs` + Turndown + 统计等本地耗时） | `number` | 必填 | ≥0，不含网络抓取与图片下载 | M1（v1.0）/ M1-3-r2 已验收生效（前端内存） | - |
| RemovedRegion | uid | Step 0 预绑定的元素 `uid`（对应 `sourceDoc` 与预览 DOM 中的节点定位键） | `string` | 必填 | 非空数字字符串 | M1（v1.0）/ M1-3-r2 已验收生效（前端内存） | - |
| RemovedRegion | category | 移除归因类别（决定三色标记颜色与角标文案） | `string` | 必填 | `manual`（点选排除栈导致，红色斜纹，点击移除对应排除规则）/ `manual-css`（手输 `customCssSelectors` 导致，浅灰角标“手动 CSS 忽略”，点击提示到高级设置编辑）/ `outside-lock`（锁定区外未选范围，浅灰标“未在选取范围内”）/ `scope`（Readability 范围外或 Tab 未激活面板裁剪）/ `hidden`（隐藏副本）/ `float`（弹窗悬浮）/ `feature`（分词特征去噪）/ `link-density`（高链接密度）/ `structure`（nav/footer/aside 外围结构） | M1（v1.0）/ M1-3-r2 已验收生效（前端内存） | - |
| RemovedRegion | reasonLabel | 左栏浅灰/红色标记点击弹出的原因与找回建议短文案 | `string` | 必填 | 非空中文说明 | M1（v1.0）/ M1-3-r2 已验收生效（前端内存） | - |
| RemovedRegion | excludeSelector | 若由排除规则导致时记录对应选择器：`category="manual"` 时点选栈中的选择器（供点击红色标记移除对应 `pickedExcludeStack` 项），`category="manual-css"` 时手输 CSS 选择器（仅展示定位用）；非排除规则导致为 `null` | `string / null` | 必填 | 选择器字符串或 `null` | M1（v1.0）/ M1-3-r2 已验收生效（前端内存） | - |
| SourceMeta | title | 文档真实标题（优先级：`article.title` / `sourceDoc.title` / 首个 `h1` 文本 / `fileName` 去扩展名 / 默认 `"web2md"`） | `string` | 必填 | 非空字符串（经 YAML 双引号安全转义后写入） | M1（v1.0）/ M1-3-r2 已验收生效（前端内存） | - |
| SourceMeta | source | 原文来源 URL（仅当 `baseUrl` 或 `inputUrl` 为合法 http(s) URL 时填入，否则为 `null`） | `string / null` | 必填（无合法 URL 为 `null`） | 合法 `http(s)` URL 或 `null`（为 `null` 时 YAML 不写 `source` 键） | M1（v1.0）/ M1-3-r2 已验收生效（前端内存） | - |
| SourceMeta | author | 作者（仅从 `meta[name=author]` 或 Readability `byline` 真实提取） | `string / null` | 必填（未声明为 `null`） | 真实提取非空字符串或 `null`（不编造） | M1（v1.0）/ M1-3-r2 已验收生效（前端内存） | - |
| SourceMeta | published | 发布时间（仅从 `meta[property="article:published_time"]` 或明确 `time[datetime]` 真实提取） | `string / null` | 必填（未声明为 `null`） | 页面原始声明字符串或 `null`（绝不拿抓取日期冒充） | M1（v1.0）/ M1-3-r2 已验收生效（前端内存） | - |
| SourceMeta | created | 本地导出当天日期 | `string` | 必填 | `YYYY-MM-DD` 格式 | M1（v1.0）/ M1-3-r2 已验收生效（前端内存） | - |
| QualityWarning | code | 前端流水线质量/启发式警告编码 | `string` | 必填 | `LOGIN_WALL_SUSPECTED` / `TRUNCATED_SUSPECTED` / `PAGINATION_PARTIAL` / `SMART_FALLBACK` / `NON_WHITELIST_IFRAMES_REMOVED` / `LOCK_TARGET_LOST` / `INVALID_SELECTOR` / `EXCLUDE_ROOT_SKIPPED` / `IMAGE_CANDIDATES_TRUNCATED` / `LARGE_HTML_PERFORMANCE` / `PLAIN_TEXT_PASTE` / `SELECTION_EMPTY` | M1（v1.0）/ M1-3-r2 已验收生效（前端内存） | - |
| QualityWarning | message | 警告条展示说明文案 | `string` | 必填 | 非空中文说明 | M1（v1.0）/ M1-3-r2 已验收生效（前端内存） | - |
| QualityWarning | action | 警告条内嵌快捷按钮动作类型 | `string / null` | 必填，默认 `null`（无按钮） | `null` / `switch-to-file`（`改用网页文件导入` 按钮，登录墙/截断/分页必选）/ `view-original`（查看完整原网页对照）/ `unlock`（解除选取锁定）/ `clear-invalid-selectors`（定位非法选择器） | M1（v1.0）/ M1-3-r2 已验收生效（前端内存） | - |
| ImageAsset | imageId | 当前文档内图片资产唯一 ID（作为 API-4 `clientKey`） | `string` | 必填 | 会话内唯一字符串 | M1（v1.0）/ M1-3-r2 已验收生效（前端内存模型） | - |
| ImageAsset | originalUrl | 原始在线图片 URL（可还原时填合法 http(s) URL；不可还原的内嵌图为 `""`） | `string` | 必填（不可还原为 `""`） | `http(s)` URL 或 `""` | M1（v1.0）/ M1-3-r2 已验收生效（前端内存） | - |
| ImageAsset | sourceRef | 非纯 URL 来源的定位引用（`data:` 本体或 `resourceId` 的引用描述） | `ImageSourceRef` | 必填 | `{ type: "url" / "data" / "resource", key: string }`（`data` 的 `key` 为前端旁表索引键，避免对象内反复复制大 Base64 字符串） | M1（v1.0）/ M1-3-r2 已验收生效（前端内存） | - |
| ImageAsset | localPath | Markdown 中引用的本地相对路径（仅 `status="ready"` 时非空） | `string / null` | 必填（非 `ready` 为 `null`） | `images/<fileName>` 或 `null` | M1（v1.0）/ M1-3-r2 已验收生效（前端内存） | - |
| ImageAsset | status | 图片下载生命周期状态 | `string` | 必填，默认 `"pending"` | `pending`（待提交）→ `downloading`（已提交未完成）→ `ready`（成功落盘）/ `failed`（失败）；重试时 `failed → downloading`；模式切换/新输入不沿用旧 `ready` 写路径规则（仅 `ready` 写 `images/...`） | M1（v1.0）/ M1-3-r2 已验收生效（前端内存） | - |
| ImageAsset | mimeType | 服务端确认的真实 MIME | `string / null` | 必填（`ready` 非空，否则可 `null`） | 安全图片 MIME 或 `null` | M1（v1.0）/ M1-3-r2 已验收生效（前端内存） | - |
| ImageAsset | ext | 真实扩展名（不带点） | `string / null` | 必填（`ready` 非空，否则可 `null`） | `jpg` / `png` / `gif` / `webp` / `bmp` / `avif` / `ico` / `svg` 或 `null` | M1（v1.0）/ M1-3-r2 已验收生效（前端内存） | - |
| ImageAsset | byteSize | 已落盘字节数 | `number`（整数） | 必填，默认 `0` | `0` 至 10485760 | M1（v1.0）/ M1-3-r2 已验收生效（前端内存） | - |
| ImageAsset | resourceId | 受控临时资源 ID | `string / null` | 必填（`ready` 非空，否则 `null`） | 32 hex 或 `null` | M1（v1.0）/ M1-3-r2 已验收生效（前端内存） | - |
| ImageAsset | previewUrl | 预览映射用受控 URL | `string / null` | 必填（`ready` 非空，否则 `null`） | `/api/v1/resources/<resourceId>` 或 `null` | M1（v1.0）/ M1-3-r2 已验收生效（前端内存） | - |
| ImageAsset | errorCode | 失败原因编码（对应 API-4 单项 `error.code`） | `string / null` | 必填（`failed` 非空，否则 `null`） | 第 3 节图片单项适用错误码集合或 `null` | M1（v1.0）/ M1-3-r2 已验收生效（前端内存） | - |
| ImageAsset | errorMessage | 失败原因可读说明 | `string / null` | 必填（`failed` 非空，否则 `null`） | 中文说明或 `null` | M1（v1.0）/ M1-3-r2 已验收生效（前端内存） | - |
| ExportArtifact | format | 导出产物格式 | `string` | 必填 | `markdown`（单 `.md`）/ `markdown-zip`（离线 `.zip`）/ `markdown-folder`（本地目录直写）/ `html`（Markdown 渲染版单 HTML） | M1（v1.0）/ M1-3-r2 已验收生效（前端内存） | - |
| ExportArtifact | fileName | 导出文件最终安全名称（含正确扩展名） | `string` | 必填 | 已清洗 Windows 非法字符（反斜杠、正斜杠、冒号、星号、问号、双引号、小于/大于号、竖线）与控制字符、去首尾空格和点、主体 ≤80 字符（空回退 `web2md-export`）+ 对应扩展名 | M1（v1.0）/ M1-3-r2 已验收生效（前端内存） | - |
| ExportArtifact | encoding | 文本文件字符编码 | `string` | 必填，固定 `"UTF-8"` | `"UTF-8"`（无 BOM） | M1（v1.0）/ M1-3-r2 已验收生效（前端内存） | - |
| ExportArtifact | bom | 是否含 UTF-8 BOM | `boolean` | 必填，固定 `false` | 固定 `false` | M1（v1.0）/ M1-3-r2 已验收生效（前端内存） | - |
| ExportArtifact | lineEnding | 换行符规范 | `string` | 必填，固定 `"LF"` | 固定 `"LF"`（`\n`） | M1（v1.0）/ M1-3-r2 已验收生效（前端内存） | - |
| ExportArtifact | cssVersion | 内嵌单 HTML 排版 CSS 版本标识 | `string` | 必填 | 常量版本标识（如 `"w2m-html-css-1"`） | M1（v1.0）/ M1-3-r2 已验收生效（前端内存） | - |
| ExportArtifact | imageMode | 本次导出对应的图片处理模式 | `string` | 必填 | `online` / `local` | M1（v1.0）/ M1-3-r2 已验收生效（前端内存） | - |
| ExportArtifact | imageSummary | 导出图片处理统计对象（用于导出完成提示） | `object` | 必填 | 固定含五个非负整数键：`localReady`（本地就绪引用数）、`embedded`（Base64 内嵌成功数）、`keptOnline`（保留在线链接数）、`removed`（失效且无在线源被移除的图片数）、`inlinedBytes`（内嵌总解码字节数） | M1（v1.0）/ M1-3-r2 已验收生效（前端内存） | - |
| ExportArtifact | byteSize | 导出主产物字节数（`.md` 或 `.html` 字节数；ZIP 或目录直写时为包内/写入文件总字节） | `number`（整数） | 必填 | ≥0 | M1（v1.0）/ M1-3-r2 已验收生效（前端内存） | - |
| TempResourceRecord | resourceId | 登记表主键（高熵不可猜测资源 ID） | `string` | 必填，主键（进程内字典唯一键） | `uuid4().hex`（`^[0-9a-f]{32}$`），仅登记过的键可被 API-5 查询 | M1（v1.0）/ M1-3-r2 已验收生效（服务端内存登记表，非接口返回） | - |
| TempResourceRecord | resourceSetId | 所属资源集合/批次分组 ID（用于成组清理与归属追踪） | `string` | 必填 | 32 hex（同组记录共享） | M1（v1.0）/ M1-3-r2 已验收生效（服务端内部） | - |
| TempResourceRecord | absPath | 临时资源文件在受控根目录内的绝对路径（只在服务端内存使用，绝不返回客户端） | `string` | 必填 | 规范化绝对路径且 `Path.resolve().is_relative_to(tempRoot.resolve())` | M1（v1.0）/ M1-3-r2 已验收生效（服务端内部） | - |
| TempResourceRecord | fileName | 对外展示的 ASCII 安全文件名（用于 `Content-Disposition`） | `string` | 必填 | 仅含 `[A-Za-z0-9._-]`，不以 `.` 开头，长度 ≤100 | M1（v1.0）/ M1-3-r2 已验收生效（服务端内部） | - |
| TempResourceRecord | mimeType | 服务端按魔数/安全重序列化/白名单确认的安全 MIME | `string` | 必填 | 2.5 节允许的安全 MIME；非白名单内容登记为 `application/octet-stream` | M1（v1.0）/ M1-3-r2 已验收生效（服务端内部） | - |
| TempResourceRecord | byteSize | 文件字节数（落盘完成时实测 `stat().st_size` 并核对非空） | `number`（整数） | 必填 | >0 且 ≤10485760（10MB） | M1（v1.0）/ M1-3-r2 已验收生效（服务端内部） | - |
| TempResourceRecord | sha256 | 文件字节 SHA256 十六进制摘要（用于缓存完整性核对与内容指纹） | `string` | 必填 | 64 位小写 hex | M1（v1.0）/ M1-3-r2 已验收生效（服务端内部） | - |
| TempResourceRecord | originKind | 资源来源类别 | `string` | 必填 | `zip-entry` / `mhtml-part` / `downloaded-image` / `data-image` | M1（v1.0）/ M1-3-r2 已验收生效（服务端内部） | - |
| TempResourceRecord | sourceUrlHash | 远程来源规范化 URL 的 SHA256 摘要（用于去重索引键，不在内存登记表持久留存 query 原文） | `string / null` | 必填（无外部 URL 来源为 `null`） | 64 位小写 hex 或 `null` | M1（v1.0）/ M1-3-r2 已验收生效（服务端内部） | - |
| TempResourceRecord | createdMono | 创建时刻 `time.monotonic()` 数值（秒） | `number`（浮点） | 必填 | ≥0，单调时钟值 | M1（v1.0）/ M1-3-r2 已验收生效（服务端内部） | - |
| TempResourceRecord | ttlSeconds | 固定存活时长（秒） | `number`（整数） | 必填，默认 `1800` | `300` 至 `7200`（对应 5–120 分钟，默认 1800） | M1（v1.0）/ M1-3-r2 已验收生效（服务端内部） | - |
| TempResourceRecord | state | 登记项生命周期状态（仅存于内存，文件删除后移除键） | `string` | 必填，默认 `"active"` | 状态流转 `active` → `deleting`（先标记阻止新读取与并发重复删除）→ `deleted`（文件与磁盘清理完成后立即从字典移除，后续查询返回 404 `RESOURCE_NOT_FOUND`） | M1（v1.0）/ M1-3-r2 已验收生效（服务端内部） | - |

> **字段名对齐说明**：PRD 第 4.1 节对 `removedRegions` 的概括描述提到“定位路径与原因类别映射”，而 PRD v0.7 Step 0/Step 8/P0-10 已将定位机制修订为 **Step 0 预绑定 `uid` 关联 `sourceDoc`**（不再依赖易漂移的 `nth-of-type` 路径）。因此数据字典中 `RemovedRegion.uid` 为权威定位键，展示用的简短标签摘要仅用于人类可读角标，不参与匹配。手动修改保护字段全链路固定使用 PRD 原标识 `isDirty`。

---

## 6. 5B 字段级契约细化与冻结记录

> **本节定位与效力边界**：本节是 `T-005` 在 v1.1 全局规范内的非破坏性字段级细化（对应 `T-005` 任务卡），已随 **`M1-5B-r2`** 于 **2026-12-25** 经用户明确验收通过**正式生效**（前一候选 `M1-5B-r1` 已按复核失效保留备查，本条验收事实同时登记于 `project-progress.md` `#m1-5b-r2`）。第 1～5 节与数据字典 166 行是本节的上位依据；本节只做编码级映射、校验规则与上游散文歧义统一，**不新增/不删除任何业务错误码、警告码或接口字段，不修改 `/api/v1`、camelCase、`allowPrivate` 或统一错误封装**。第 6.3、6.4 各映射表第一列统一用反引号列出精确 `code`/`action` 键名，供自动脚本与数据字典/第 3 节求集合差集（差集必须为 0）。
>
> 下文表格中“保留上次结果”统一指：HTTP 非 2xx 整体错误或请求未成功完成时，**不替换当前已生效的 `SourceDocument`、左栏预览、`ConversionResult.markdown`、`isDirty`、选择器字段与 `manualBackup`**（仅展示常驻错误/警告条与恢复动作；用户手动关闭提示条也不清除旧结果）。

### 6.1 序列化校验方向与前端 `zod` 响应规则

#### 6.1.1 请求与响应校验方向对照

| 方向 | 执行位置与 schema 规则 | 未知字段处理策略 | 校验失败行为与精确提示 |
|---|---|---|---|
| HTTP 请求（前端发出 → 后端接收） | 后端 Pydantic v2 `ContractModel`：`extra="forbid"`、`populate_by_name=True`、`alias_generator=to_camel`、`serialize_by_alias=True`；路由 `response_model_by_alias=True` | **严格拒绝未知请求键**（`extra="forbid"`），返回 `422 INVALID_PARAMS`，`details.issues` 为 `{ path: string, message: string }[]`（`path` 为点分 camelCase 路径，如 `items.0.clientKey`、`forcedCharset`，剔除 FastAPI `loc` 首段 `body`） | 前端在 `api/client.ts` 构造请求前用同一字段集组装对象（禁止把 `SessionState` 或 `ConversionSettings` 整体 spread 进请求体）；若仍收到 `422 INVALID_PARAMS` 按 6.3 错误处理并记录 `requestId`，不静默丢字段 |
| HTTP 响应（后端返回 → 前端接收） | 前端 TypeScript `zod` 响应模型：**使用 `z.object({...})` 默认行为剥离（`strip`）未知响应键，显式禁止在响应 schema 上加 `.strict()`**；但对全部已知必填字段、类型、字面量/枚举、长度与跨字段不变量做严格校验 | **默认 strip 剥离新增可选响应字段**，以支持同 `/api/v1` 内向后端新增带默认值可选响应字段的向前兼容（见 2.6 兼容策略）；已知字段缺失、类型错误或跨字段不变量违反一律判解析失败 | 返回内部客户端错误 `ClientContractError`（非后端错误码，不伪造后端 `error.code`），界面显示**精确统一提示**：「后端响应格式异常或与当前页面版本不一致，请刷新页面重试」，并保留上一次成功结果；同时读取响应头 `X-Request-Id` 附在控制台诊断日志与详情 Popover 中 |
| 本地存储偏好（`localStorage`，非 HTTP） | `PrefsSchema`（见 `design-spec.md` 第 8 章） | 与 HTTP 响应相反：`PrefsSchema` **使用 `.strict()`**，含多余键即判损坏 | 删除 `web2md:prefs:v1` 键回退默认安全配置并一次性轻提示（不属于 HTTP 接口契约，在此明确区分防止与响应 strip 规则混淆） |

#### 6.1.2 「必填但可为 null」与「可选可省略」严格区分

| 分类 | `zod` 写法（示例） | Pydantic 写法 | 线上 JSON 表现 | 典型字段 |
|---|---|---|---|---|
| 键必须存在、值可为 null | `.nullable()`（**禁止**用 `.optional()` 代替） | `str`（可空 `None`）（Pydantic v2 中非 Optional 默认缺省，须显式 `Field(...)` 或 `Field(default=None)` 按模型声明；响应模型字段均声明默认值 `None` 使键序列化输出） | JSON 对象中键存在，值为 `null` 或合法值 | `FetchResponse.title`、`FileParseResponse.title`、`FetchRequest.forcedCharset`、`EmbeddedResource.resolvedUrl`、`ImageDownloadItem.url/dataUri/sourceResourceId`（后端请求侧见 6.1.3） |
| 响应中 `ready`/`failed` 条件字段 | `.nullable()` 加 `.superRefine` 条件校验（见 6.1.3） | 类型 `str`（可空 `None`） + `model_validator` 或 service 构造保证 | 键恒存在（如 `failed` 时 `fileName: null`），绝不省略键 | `ImageItemResult.fileName/relativePath/mimeType/ext/resourceId/previewUrl/error` |
| 请求侧选填可省略字段 | `z.string().nullish()` 或 `.nullable().optional()`（仅请求 schema 用） | 带 `default=False` / `default=None` / `default=""` 的可选字段（注意 `allowPrivate` 和 `baseUrl` 请求可省略由后端默认值补齐） | 请求 JSON 可省略该键，也可传 `null`（`allowPrivate` 布尔不允许 `null`，省略即默认 `false`） | `FetchRequest.allowPrivate`、`FetchRequest.forcedCharset`、`ImageDownloadRequest.baseUrl`、`ImageDownloadRequest.allowPrivate`；multipart `forcedCharset` 可不传 |
| 响应必填非空对象/数组 | `z.object(...)` / `z.array(...)`（`details` 默认 `{}`、`warnings` 默认 `[]` 但响应键须存在） | `dict = Field(default_factory=dict)`、`list = Field(default_factory=list)` | 键恒存在，`details` 不为 `null` | `ErrorBody.error.details`、`WarningItem.details`、`FetchResponse.warnings` |

> 说明：对 `ErrorBody.error.details` 与响应对象，`details` 在响应中键恒存在且不为 `null`（默认 `{}`）；`WarningItem.details` 数据字典为“选填，默认 `{}`”，因此后端响应序列化恒输出 `details` 对象（无附加参数输出 `{}`），前端 `zod` 对 `WarningItem.details` 写成 `z.record(z.string(), z.unknown()).default({})`（兼容解析同时保证输出类型非空）。

#### 6.1.3 `ImageDownloadItem` 条件必填 `.superRefine` 规则（请求构造预检与后端双重校验一致）

前端构造 `ImageDownloadItem` 时按 `sourceType` 执行条件必填（其余关联字段传 `null` 或省略，推荐显式置 `null` 便于阅读；后端忽略非本源非空字段且绝不据此发网络请求，但前端为避免歧义统一写 `null`）：

```ts
// 请求 schema（仅供前端提交前预检；线上请求键名为 camelCase）
// 自包含辅助函数：判断 http(s) URL 是否含 userinfo（user:pass@）；无法解析为合法 URL 时保守返回 true 交由后续正则/规则拒绝
function hasUserInfo(raw: string): boolean {
  try {
    const u = new URL(raw);
    return u.username !== '' || u.password !== '';
  } catch {
    return true;
  }
}

const ImageDownloadItemSchema = z.object({
  clientKey: z.string().min(1).max(120),
  sourceType: z.enum(['url', 'data', 'resource']),
  url: z.string().max(8192).nullable().optional(),
  dataUri: z.string().max(14_000_000).nullable().optional(),
  sourceResourceId: z.string().regex(/^[0-9a-f]{32}$/).nullable().optional(),
}).superRefine((item, ctx) => {
  if (item.sourceType === 'url') {
    if (!item.url) ctx.addIssue({ code: 'custom', path: ['url'], message: 'url 来源必须提供 url' });
    else if (!/^https?:\/\//i.test(item.url) || hasUserInfo(item.url)) {
      ctx.addIssue({ code: 'custom', path: ['url'], message: 'url 必须为不含 userinfo 的 http(s) 地址' });
    }
  } else if (item.sourceType === 'data') {
    if (!item.dataUri || !/^data:image\/[a-z0-9.+-]+;base64,/i.test(item.dataUri)) {
      ctx.addIssue({ code: 'custom', path: ['dataUri'], message: 'data 来源必须提供合法 data:image/...;base64, 数据' });
    } else if (item.dataUri.length > 14_000_000) {
      ctx.addIssue({ code: 'custom', path: ['dataUri'], message: 'dataUri 长度超过 14,000,000 字符上限' });
    }
  } else if (item.sourceType === 'resource') {
    if (!item.sourceResourceId || !/^[0-9a-f]{32}$/.test(item.sourceResourceId)) {
      ctx.addIssue({ code: 'custom', path: ['sourceResourceId'], message: 'resource 来源必须提供 32 位 hex sourceResourceId' });
    }
  }
});
```

- 前端预检失败属于调用方逻辑问题：正常 UI 已在构造 `ImageAsset` 时保证来源字段有效，若预检拦截则不发送请求并提示「图片项参数不完整，已保留在线链接」。后端对应边界：缺 `url`/`dataUri`/`sourceResourceId` 或字段类型错误返回 **`422 INVALID_PARAMS`**（`details.issues` 指明路径）；`url` 格式非法（非 http/https 合法 URL）返回 **`400 INVALID_URL`**、scheme 非 http/https 返回 **`400 UNSUPPORTED_PROTOCOL`**（与第 3 节语义一致，单项内也可出现在 HTTP 200 的 `items[i].error` 中）；`data:` 实际字节魔数不符或解码失败属于业务下载结果，在 HTTP 200 单项返回 `INVALID_DATA_URI`。

#### 6.1.4 前端 `zod` 跨字段不变量清单（`.superRefine` 强制，违反即报「后端响应格式异常或与当前页面版本不一致，请刷新页面重试」）

1. **`HealthResponse`**：`status === 'ok'`、`apiVersion === 'v1'`、`version` 非空字符串（不匹配 `v1` 主版本时不进入业务调用，提示版本不一致并给刷新按钮）。
2. **`FetchResponse`**：`baseUrl === finalUrl`；`sourceType === 'url'`；`html.length > 0`；`title === null || title.trim().length > 0`；`charset` 非空字符串；`warnings` 每项 `code` 属于 6.4.1 的 9 个枚举值（若未来后端新增 `WarningItem.code` 枚举值导致 `z.enum` 失败，前端对 `warnings` 数组采用宽容兜底：未知 `code` 在解析时用 `z.preprocess` 保留并映射为通用提示条目或按 2.6 兜底显示通用文案而**不使整次抓取失败**——为严格区分字段拼写错误与枚举新增，`warnings` 元素 schema 用 `code: z.string()` 加运行期白名单分支函数 `isKnownWarningCode(code)` 分发已知文案、未知 `code` 显示「提示：服务端返回未识别警告（code），不影响正文查看」的通用提示，响应核心字段仍全部严格校验！此兜底规则同样适用于 `QualityWarning.code` 的未知值处理与 2.6「枚举新增值显示通用文案而非崩溃」对齐）。
3. **`FileParseResponse`**：`sourceType` 属于 `html`/`mhtml`/`zip`；`baseUrl === ''` 或为合法 `http(s)` URL（不允许 `null`）；`resourceSetId` 匹配 `^[0-9a-f]{32}$`；`resources` 每项 `resourceId` 32 hex、`refs.length >= 1`、`byteSize` 为整数且 `1 <= byteSize <= 10485760`、`previewUrl === '/api/v1/resources/' + resourceId`（或由 `resourceId` 严格推导一致）、同一 `resourceId` 在数组内不重复。
4. **`ImageItemResult`（`ImageBatchResponse.items` 元素）**：
   - `status` 仅为 `'ready'` 或 `'failed'`（后端绝不返回 `'pending'`/`'downloading'`/`'skipped'`）；
   - `status === 'ready'` 时：`fileName`、`relativePath`、`mimeType`、`ext`、`resourceId`、`previewUrl` 全部为非空 `string`（`fileName` 不含 `/` 或 `\`，`relativePath === 'images/' + fileName`，`resourceId` 匹配 `^[0-9a-f]{32}$`，`previewUrl === '/api/v1/resources/' + resourceId`），`byteSize` 为整数且 `1 <= byteSize <= 10485760`，`error === null`；
   - `status === 'failed'` 时：`fileName`、`relativePath`、`mimeType`、`ext`、`resourceId`、`previewUrl` 全部为 `null`，`byteSize === 0`，`error` 为非空对象且严格含 `code: string`、`message: string`、`details: Record<string, unknown>`（`details` 非 `null`）。
5. **`ImageBatchResponse` 与 `ImageBatchSummary` 跨列表不变量**：`items.length` 等于本次请求 `reqItems.length`（1–200）；对任意 `i` 满足 `res.items[i].clientKey === reqItems[i].clientKey`（既核对位置顺序又核对键值，防止并发批次错配）；`summary.total === items.length`；`summary.ready === items.filter(i => i.status === 'ready').length`；`summary.failed === items.filter(i => i.status === 'failed').length`；`summary.ready + summary.failed === summary.total`；`summary.skipped` 为整数且 `0 <= summary.skipped <= summary.failed`（前端核对 `skipped` 不超过实际 `error.code` 为 `BATCH_BYTES_LIMIT_REACHED` 或 `BATCH_DEADLINE_EXCEEDED` 的失败项数，弱一致断言以防展示误读，硬等式以字典定义的 `ready+failed=total` 为准）。所有 `byteSize`、`total`、`ready`、`failed`、`skipped` 一律用 `z.number().int()`。

### 6.2 `ErrorBody` 与前端 `ApiError` 对照及 `requestId` 规范

#### 6.2.1 服务端线上模型与前端运行时异常类严格分离

| 模型 / 属性 | 类型定义 | 必填与空值规则 | 产生位置与说明 |
|---|---|---|---|
| `ErrorBody.error` | `object`，**严格四键** `code`、`message`、`details`、`requestId` | 仅非 2xx JSON 错误响应出现；`ErrorBody` 外层只有 `error` 一键 | 后端全局异常处理器统一序列化（含 `RequestValidationError`、`DomainError`、`StarletteHTTPException`、兜底 `Exception`） |
| `ErrorBody.error.code` | `string` | 必填非空，取自第 3 节 28 个整体错误码或约定客户端兜底码（客户端本地错误不伪造进后端 `ErrorBody`） | 机器可读大写下划线码，前端只按 `code` 分支 |
| `ErrorBody.error.message` | `string` | 必填非空简体中文说明 | 面向用户可读，不含堆栈、服务器绝对路径、敏感 query 原文 |
| `ErrorBody.error.details` | `Record<string, unknown>` | 必填，`object`（默认 `{}`，**不得为 `null`**） | 允许键见 6.2.3；绝不放 `traceback` 或本地绝对路径 |
| `ErrorBody.error.requestId` | `string` | **必填非空 `string`**，必须与同响应 HTTP 头 `X-Request-Id` 完全相等 | 后端中间件生成并注入上下文，异常处理器写入 `error.requestId` 与响应头 `X-Request-Id` |
| 前端 `ApiError extends Error`：`status` | `number` | 有 HTTP 响应时为真实 HTTP 状态码；无 HTTP 响应（网络层失败/超时/取消）时为 `0` | 前端 `api/client.ts` 构造 |
| 前端 `ApiError`：`code` | `string` | 必填非空；HTTP 错误取 `error.code`；网络层失败用前端内部标识 `'NETWORK_ERROR'`、超时用 `'CLIENT_TIMEOUT'`、主动取消用 `'CLIENT_ABORTED'`（**仅存在于前端 `ApiError.code`，绝不发往或冒充后端封闭错误码表**） | 前端 `api/client.ts` 区分「服务端业务错误码」与「客户端传输层内部码」 |
| 前端 `ApiError`：`message` | `string` | 面向用户的中文提示（优先使用 6.3 映射文案 + 关键 `details` 参数，服务端 `message` 作后备） | 前端格式化层 |
| 前端 `ApiError`：`details` | `Record<string, unknown>` | 默认 `{}`，不为 `null` | 拷贝 `error.details`（并附 `issues`/`upstreamStatus` 等供表单定位） |
| 前端 `ApiError`：`requestId` | **`string`（可空 `null`）**（见下方 TS 声明） | **可空**：有后端 HTTP 响应且含合法 `error.requestId` 时取该非空字符串（若响应头 `X-Request-Id` 存在也优先核对）；网络连接失败、DNS/TLS 浏览器层失败、客户端超时未收到完整响应、`AbortController.abort()` 主动取消时 **`requestId` 为 `null`** | 前端 `api/client.ts` 捕获区分 |

```ts
// 前端运行时错误对象精确 TS 类型（与后端 ErrorBody 不是同一个类型）
export interface ApiErrorShape {
  status: number;                        // 无 HTTP 响应时为 0
  code: string;                          // 服务端业务 code，或前端内部码 NETWORK_ERROR / CLIENT_TIMEOUT / CLIENT_ABORTED
  message: string;
  details: Record<string, unknown>;      // 默认 {}
  requestId: string | null;              // 后端已应答错误时为非空 requestId 字符串；网络失败/主动取消/客户端超时为 null
}
```

- **主动取消（`AbortError` / `code === 'CLIENT_ABORTED'`）不弹红色错误告警**：URL 抓取取消显示轻提示「已取消本次 URL 抓取（已保留上一次成功的左右栏结果）」；图片下载取消显示 6.7 契约固定文案；文件解析取消静默恢复原按钮态并显示轻提示。主动取消不触发离线健康探测误判（只有真实网络连接失败/超时非主动 abort 才触发 `checkHealth`）。

#### 6.2.2 `X-Request-Id` 跨域暴露与传递核对

- **入站校验与生成**：后端中间件仅接受客户端传入匹配 `^[A-Za-z0-9-]{8,64}$` 的 `X-Request-Id`（前端默认不传，由后端生成 `uuid4().hex` 32 位小写 hex），非法格式重新生成，响应头恒写 `X-Request-Id`。
- **跨域读取头已就绪（无需 5C 补改）**：本文档 **2.3 节已配置** `CORSMiddleware` 参数 `expose_headers=["X-Request-Id"]`（2026-12-24 `M1-3-r2` 基线原文）。因此 `T-005` 任务卡中「若未配置可在后端 CORS 补 `expose_headers`」的条件**经核实已满足，5D/联调任务直接沿用现有配置即可，不重复修改 CORS 参数**。开发态前端走 Vite `/api` 同源代理（`http://127.0.0.1:5180` 页面 → 同源 `/api/v1`）与交付态 `http://127.0.0.1:18080` 同源访问本身也不存在跨域读头障碍；仅在浏览器绕开代理直接跨端口请求 `http://127.0.0.1:18080` 且 Origin 为白名单 `http://127.0.0.1:5180` 时，依赖已有的 `expose_headers=["X-Request-Id"]` 读取该头。
- **一致性断言**：前端 `client.ts` 在非 2xx JSON 响应中同时读 `headerRid = res.headers.get('X-Request-Id')` 与 `body.error.requestId`；两者均非空时以 `body.error.requestId` 为准（若不一致记录 `console.warn` 诊断一次，不抛二次异常），若 body 非合法 `ErrorBody`（如反向代理返回 HTML 502）则用 `headerRid` 或 `null` 构造 `ApiError`（`code='INTERNAL_ERROR'` 仅当 HTTP 5xx 代理异常且无业务体时映射为通用「服务暂时不可用」提示并保留上次结果）。

#### 6.2.3 `details` 已知安全键清单与类型约束（覆盖本节全部整体错误 `error.details` 使用键，非封闭拒绝后端新增安全键）

> 口径说明：本表收齐第 6 节全部整体错误码映射与示例中明确写入 `ErrorBody.error.details` 的键（脚本核对使用键集合与下表集合差集为 0）。它与 2.4 节「允许键：…**等**」的开放口径一致：后端可在遵守 2.4 安全边界（不含堆栈、服务器绝对路径、敏感 query 与大段响应正文）的前提下非破坏性新增安全键，前端 `zod` 用 `z.record(z.string(), z.unknown())` 接收并按下方已知键做类型窄化读取；后端新增常用键时应同步补充到本表，避免前后端对键名理解漂移。括号内如 `'connect'`/`'fileBytes'` 等为对应键的**取值示例**而非独立 `details` 键。`WarningItem.details` 与 `QualityWarning.details`（见 6.4）属于警告自带上下文键，不受本表 `error.details` 键集合限制，只需满足 JSON 安全值约束。

| details 键 | 值类型与约束 | 适用错误码或警告 | 前端用途 |
|---|---|---|---|
| `upstreamStatus` | 整数（100–599） | `UPSTREAM_HTTP_ERROR`、单项 `NON_IMAGE_CONTENT` 等 | 区分 403 防盗链（提示另存）与 404 已删除 |
| `upstreamUrlHost` | 字符串（脱敏主机名，不含路径/query） | 图片单项 `error.details` | 失败明细辅助说明来源域 |
| `redirectCount` | 整数（≥0） | `REDIRECTED`、`REDIRECT_LIMIT_EXCEEDED` | 显示跳转次数 |
| `phase` | 字符串（取值 `'connect'`、`'total'` 或 `'read'`） | `UPSTREAM_TIMEOUT` | 提示连接阶段或整体超时 |
| `limit` | 字符串（命中的限额标识名，如 `'htmlBytes'`、`'fileBytes'`、`'jsonBodyBytes'`、`'zipEntries'`、`'zipTotalBytes'`、`'imageBytes'`、`'batchBytes'`、`'batchDeadline'`、`'ttlSeconds'`、`'batchItems'`、`'scheme'`、`'magicWhitelist'`） | `PAYLOAD_TOO_LARGE`、`ZIP_LIMIT_EXCEEDED`、`IMAGE_TOO_LARGE`、`BATCH_ITEMS_EXCEEDED` 等 | 精确提示命中的具体上限（取值字符串只作说明展示，不做反引号独立键解析） |
| `contentType` | 字符串（MIME 类型字符串，如 `'application/pdf'`，不含完整响应头与参数） | `NON_HTML_RESPONSE` | 展示链接实际返回的非 HTML 类型（未提供时前端回退读取 `details.limit`） |
| `redirected` | 布尔（可选，省略视为 `false`） | `SSRF_BLOCKED`（图片单项或重定向跳被拦时） | 区分直接请求被拦与重定向目标被拦 |
| `byteSize` | 整数（字节数，空文件错误固定为 `0`） | `INVALID_PARAMS`（HTTP 400 空文件） | 确认上传文件实测字节为 `0`（结构 `{ reason: 'EMPTY_FILE', byteSize: 0 }`） |
| `blockedCategory` | 字符串（如 `'loopback'`、`'private'`、`'cgnat'`、`'linkLocal'`、`'multicast'`、`'unspecified'`） | `SSRF_BLOCKED`、`REDIRECT_SSRF_BLOCKED` | 区分可勾选单次授权的环回/私网与恒拒的链路本地/组播 |
| `issues` | 数组 `[{ path: string, message: string }]`（每项严格含 `path` 与 `message` 两个非空字符串键） | `INVALID_PARAMS`（HTTP 422） | 定位 URL、编码下拉、文件输入或 `items[i]` 字段并高亮 |
| `reason` | 字符串（场景标识，如 `'EMPTY_FILE'` 或安全策略短码） | `INVALID_PARAMS`（HTTP 400 空文件）及安全类错误 | 精确识别 0 字节空文件分支与策略原因 |
| `field` / `fileName` | 字符串（`fileName` 仅展示名，不含目录路径） | `UNSUPPORTED_FILE_TYPE`、表单类 `INVALID_PARAMS` | 提示具体哪个字段/文件出错 |
| `field` / `fileName` | 字符串（`fileName` 仅展示名，不含目录路径） | `UNSUPPORTED_FILE_TYPE`、表单类 `INVALID_PARAMS` | 提示具体哪个字段/文件出错 |
| `host` / `finalUrl` | 字符串（URL 主机或最终落地 URL） | `SSRF_BLOCKED`、`INVALID_URL`、`REDIRECTED` | 展示目标地址摘要 |
| `charset` / `used` / `declared` / `from` | 字符串（规范编码名） | `NON_UTF8_CONVERTED`、`CHARSET_FORCED`、`META_CHARSET_MISMATCH` | 显示实际编码与声明编码差异 |
| `count` / `skippedOversizeCount` / `limitBytes` | 整数（非负） | `LOCAL_RELATIVE_RESOURCE_UNMAPPED`、`MHTML_RESOURCE_UNMAPPED`、`IMAGE_CANDIDATES_TRUNCATED` | 显示未映射/截断数量与上限字节数（见 6.5.2） |
| `selected` / `candidates` | 字符串或字符串数组（ZIP 包内相对路径） | `ZIP_MAIN_HTML_FALLBACK` | 展示所选主 HTML 与候选数 |

### 6.3 封闭错误码完整映射表（35 个唯一 code = 28 整体 + 7 图片单项补充）

> **铁律（HTTP 状态与业务 code 的关系）**：
> 1. 前端业务分支**首先按 `error.code`（整体）或 `items[i].error.code`（单项）判定**，但涉及 `INVALID_PARAMS` 等状态分支时**结合 HTTP `status` 与 `details.reason`/`details.issues`**；后端领域异常统一携带 `DomainError(code, http_status, message, details)`，由全局处理器以 `DomainError.http_status` 作为真实 HTTP 状态码输出，**严禁在全局异常处理器中使用「全局 `code → HTTP status` 单值静态字典」覆盖各异常自带的 `http_status`**（否则 `INVALID_PARAMS` 空文件 400 会被错误覆盖成 422）。
> 2. 下表「默认 HTTP」列是常规出现状态，不限制同一 `code` 在文档已注明场景（如 `SSRF_BLOCKED` 图片单项 HTTP 200、`INVALID_URL` 图片单项 HTTP 200）下的合法载体。
> 3. 全部错误展示**均保留上一次成功的左右栏结果**（下表「保留上次结果」列逐行写明是=保留，无例外清空）。
>
> 一句话口径：**禁止全局 code→status 单值映射**覆盖后端异常自带状态码；前端按 `code`（`INVALID_PARAMS` 等结合 HTTP `status` 与 `details.reason`/`details.issues`）分支。

#### 6.3.1 整体错误码映射表（第 3 节主表全部 28 个 code）

| 错误码 | 默认 HTTP 与场景分支 | 出现位置 | 前端中文提示文案（展示要点） | 保留上次结果 | 可用恢复动作（UiRecoveryAction.key 封闭集合） | 关键 details 键 |
|---|---|---|---|---|---|---|
| `INVALID_URL` | 400（URL 为空、畸形 host、非字符串、含 userinfo；图片单项出现在 HTTP 200） | API-2 整体 / API-4 单项 | 「链接格式不正确，请输入完整且不含账号密码的 http/https 地址」（若 `url` 字段非字符串则提示检查地址输入） | 是（单项保留该图在线链接） | `focus-url`（按钮「检查 URL」，聚焦 URL 输入框；单项进入失败明细） | `field` |
| `UNSUPPORTED_PROTOCOL` | 400（`file:`、`ftp:`、`javascript:`、`data:` 等 scheme；单项 HTTP 200） | API-2 整体 / API-4 单项 | 「仅支持 http/https 链接，不支持本地文件或其他协议」 | 是 | `switch-to-file`（按钮「改用网页文件导入」，切文件 Tab） | `limit`（取值 'scheme'） |
| `BATCH_EMPTY` | 400（`items` 为空数组；前端正常已禁用空提交） | API-4 整体 | 「没有需要下载的图片，请先开启本地下载或检查图片候选」 | 是 | 无内嵌业务恢复按钮（recoveryActions = []，仅关闭 ×；前端表单层已禁用空提交） | {} |
| `BATCH_ITEMS_EXCEEDED` | 400（`items.length > 200`；前端正常已截前 200） | API-4 整体 | 「图片数量超过单次 200 张上限，请重试或分批处理」 | 是 | `open-image-help`（按钮「查看图片候选说明」） | `limit`（取值 ''batchItems''） |
| `ZIP_CORRUPT` | 400 | API-3 整体 | 「压缩包已损坏或不是有效的 ZIP 文件，请重新打包后上传」 | 是 | `reselect-file`（「重新选择文件」）、`expand-save-guide`（「另存指引」） | {} |
| `ZIP_SLIP_DETECTED` | 400 | API-3 整体 | 「压缩包包含不安全的路径或符号链接条目，已拒绝解压（未写出任何目录外文件）」 | 是 | `reselect-file`（按钮「重新选择文件」；安全提示常驻至手动关闭） | `reason`（安全规则标识） |
| `ZIP_ENCRYPTED` | 400 | API-3 整体 | 「压缩包已加密，暂不支持密码解压；请解压后重新打包网页文件夹或使用 MHTML」 | 是 | `expand-save-guide`（按钮「展开另存指引」） | {} |
| `ZIP_LIMIT_EXCEEDED` | 400（条目 >2000 或流式解压累计 >50MB） | API-3 整体 | 「压缩包超过安全上限（条目 ≤2000 个、解压总量 ≤50MB），建议只打包必要网页目录或另存为 MHTML」 | 是 | `expand-save-guide`（「展开另存指引」）、`reselect-file`（「重新选择文件」） | `limit`（取值 'zipEntries' 或 'zipTotalBytes'） |
| `ZIP_NO_HTML` | 400 | API-3 整体 | 「压缩包内未找到网页 HTML 文件，请确认打包的是浏览器另存的完整网页目录」 | 是 | `reselect-file`（「重新选择文件」）、`expand-save-guide`（「展开另存指引」） | {} |
| `MHTML_CORRUPT` | 400（非有效 MIME、部件 >5000 或嵌套 >10） | API-3 整体 | 「网页归档文件（MHTML）结构损坏或超出复杂度限制，请重新用浏览器「网页，单个文件」保存」 | 是 | `reselect-file`（「重新选择文件」）、`expand-save-guide`（「展开另存指引」） | {} |
| `MHTML_NO_HTML` | 400 | API-3 整体 | 「该 MHTML 文件中未找到网页正文（text/html）部件」 | 是 | `reselect-file`（按钮「重新选择文件」） | {} |
| `INVALID_RESOURCE_ID` | 400（不匹配 `^[0-9a-f]{32}$`） | API-5 整体 / 预览与导出拉取 | 「临时资源引用无效，正在按在线原图/重新导入恢复」 | 是（不改 Markdown 文本） | `reimport-source-file`（按钮「重新导入原文件」）；预览自动用占位或在线源，导出自动走存活终检 | `field` |
| `SSRF_BLOCKED` | 403 整体；图片单项在 HTTP 200 `items[i].error`（`details.redirected` 可选布尔） | API-2 整体 / API-4 单项 | 整体：「目标地址指向内网或本机，已被安全策略拦截」；若 `blockedCategory` 为 `loopback`/`private`/`cgnat` 追加「如确为本机/内网页面，可勾选「允许抓取内网/本机地址」后重试（链路本地与保留地址不放行）」；若 `blockedCategory` 为 `linkLocal`/`unspecified`/`multicast` 则只写「该特殊地址属于安全恒拒范围，不支持开启内网开关放行」；单项写「内网图片被安全策略拦截，保留在线链接」 | 是（单项该图保留在线 URL） | `switch-to-file`；非恒拒类别加 `focus-private-option`（按钮文案分别为「改用网页文件导入」「检查内网授权设置」，复选框在面板内勾选；恒拒类别不显示内网开关引导）；单项进入失败明细 | `host`、`blockedCategory`、`redirected`（可选） |
| `REDIRECT_SSRF_BLOCKED` | 403（重定向某一跳被拦截） | API-2 整体 | 「页面跳转目标指向受保护的内网或本机地址，已被拦截」 | 是 | `switch-to-file`（按钮「改用网页文件导入」） | `redirectCount`、`blockedCategory` |
| `NOT_FOUND` | 404（未匹配 `/api/...` 路由或拼错路径） | 任意 API 路径 | 「接口路径不存在，请确认前后端版本一致（开发联调提示：HTTP 404）」 | 是 | `recheck-health`（按钮「重新检测后端连接」）与刷新页面提示 | {} |
| `RESOURCE_NOT_FOUND` | 404（合法 32 hex 但登记表不存在：清理、重启或 `state=deleted` 移除） | API-5 / API-4 `sourceType=resource` 单项 | 预览：「临时资源已不存在（可能后端已重启或已清理），请重新导入原文件或重新下载图片」 | 是（不往 Markdown 写新死链） | `reimport-source-file`（按钮「重新导入原文件」）；存在有效在线原图时导出或存活检查可重下 | {} |
| `RESOURCE_EXPIRED` | 404（已超固定 TTL，默认 1800s 单调时钟，惰性清理后） | API-5 / API-4 `sourceType=resource` 单项 | 预览：「临时资源已过期（超过存活时限），请重新导入原文件或重新下载图片」 | 是（不往 Markdown 写新死链） | `reimport-source-file`（按钮「重新导入原文件」）；导出自动按 originalUrl 重下一次并回退（见 6.7 与 5.6） | `limit`（取值 'ttlSeconds'） |
| `PAYLOAD_TOO_LARGE` | 413（上传文件 >20MB，或抓取 HTML >10MB，或 JSON 请求体 >25MB；图片单张超 10MB 不在整体抛出而转单项 `IMAGE_TOO_LARGE`） | API-2 / API-3 / API-4 整体 | 「内容大小超过上限（上传文件 ≤20MB / 网页 HTML ≤10MB / 请求体 ≤25MB）」；文件超限建议压缩或另存 MHTML | 是（单项下载上下文中的单张超限见 `IMAGE_TOO_LARGE`） | URL HTML 超限时 `switch-to-file`（「改用网页文件导入」）；文件超限时 `reselect-file`（「重新选择文件」） | `limit`（'fileBytes' / 'htmlBytes' / 'jsonBodyBytes'） |
| `UNSUPPORTED_FILE_TYPE` | 415（扩展名非允许集或扩展名与真实容器明显不符） | API-3 整体 | 「不支持的文件格式，仅支持 .html、.htm、.mhtml、.mht、.zip 文件」 | 是 | `reselect-file`（按钮「重新选择文件」） | `fileName` |
| `INVALID_PARAMS` | **400 或 422（双分支，严禁单值映射）**：`details.reason === 'EMPTY_FILE'` 为 **400**（0 字节上传）；其余参数结构/类型/未知键/枚举/`forcedCharset` 非允许值/`clientKey` 重复或超长/`sourceType` 对应必填字段缺失为 **422**（见 6.5.1） | API-2 / API-3 / API-4 整体 | 空文件（400）：「上传的文件为空（0 字节）」；422：「请求参数不符合要求（字段：`details.issues[0].path`）」并附具体 `issues` 第一条 `message`（无 `issues` 时显示通用参数提示与 `requestId`） | 是 | 空文件 400 用 `reselect-file`（「重新选择文件」）；422 用 `focus-invalid-field`（「检查参数」，按 details.issues 高亮对应控件） | `reason`、`byteSize`（400 分支）、`issues`（422 分支） |
| `ENCODING_DECODE_FAILED` | 422（`forcedCharset` 严格解码失败或全部候选编码严格解码失败） | API-2 / API-3 整体 | 「无法按当前字符编码解码文件/网页，请在字符编码下拉中手动选择 GBK / Big5 / UTF-8 后重试」 | 是 | `focus-charset`（按钮「调整字符编码重试」，聚焦编码下拉）与 `retry-request`（改选后重发请求） | `charset`（尝试的编码） |
| `INTERNAL_ERROR` | 500（服务端未捕获异常兜底，不回堆栈） | 所有 JSON API 整体 | 「后端处理出现异常（请求编号：`<requestId>`），请重试；若持续出现可改用文件导入」（不展示堆栈） | 是 | `retry-request`（「重试」）与 `switch-to-file`（「改用网页文件导入」）；通用「复制错误摘要」按钮由 severity='error' 固定附带 | {}（后端可附非敏感诊断类别 'reason'） |
| `UPSTREAM_HTTP_ERROR` | 502 整体；图片单项 HTTP 200 `items[i].error`（先无 Referer、403 再带 `baseUrl` Referer 重试仍失败才返回） | API-2 整体 / API-4 单项 | 按 `details.upstreamStatus` 分支：`403` → 「目标站点拒绝访问（HTTP 403，可能有反爬或防盗链），可尝试浏览器另存为网页文件后导入」；`404` → 「目标页面不存在或已删除（HTTP 404）」；其他非 2xx → 「目标站点返回异常状态（HTTP `<upstreamStatus>`），请稍后重试或改用文件导入」；单项在失败明细显示「HTTP `<upstreamStatus>` 下载失败，已保留在线链接」 | 是（单项保留该图在线 URL） | 整体 403 用 `switch-to-file`（主按钮「改用网页文件导入」）；其他状态用 `retry-request`（「重试」）；图片单项在明细弹窗内重试（弹窗内按钮不属于本表 key） | `upstreamStatus` |
| `NON_HTML_RESPONSE` | 502（`Content-Type` 为非 HTML 且非空可识别 HTML 声明，嗅探也不符合） | API-2 整体 | 「该链接返回的不是 HTML 网页（返回类型：`<实际 Content-Type 或嗅探类型>`），如需查看请直接下载或改用网页文件导入」 | 是 | `switch-to-file`（按钮「改用网页文件导入」，若目标实为 HTML 被误判可下载本地后导入） | `contentType`（或通用键 'limit'） |
| `REDIRECT_LIMIT_EXCEEDED` | 502（重定向 >5 跳） | API-2 整体 | 「页面重定向次数超过 5 次上限，已中止抓取」 | 是 | `switch-to-file`（按钮「改用网页文件导入」） | `redirectCount`（值为 6 或中止时跳数） |
| `DNS_RESOLVE_FAILED` | 502；图片单项 HTTP 200 | API-2 整体 / API-4 单项 | 整体：「无法解析该域名的网络地址（DNS 失败），请检查网址拼写与网络连接」；单项：「图片域名解析失败（DNS），保留在线链接」 | 是（单项保留在线链接） | 整体 `focus-url`（按钮「检查 URL」，聚焦输入框）；单项在失败明细中处理 | `host` |
| `UPSTREAM_CONNECT_FAILED` | 502；图片单项 HTTP 200 | API-2 整体 / API-4 单项 | 整体：「无法连接到目标服务器，目标可能未开放或拒绝连接」；单项：「图片服务器连接失败，保留在线链接」 | 是（单项保留在线链接） | `retry-request`（「重试」）与 `switch-to-file`（「改用网页文件导入」）；单项在失败明细中处理 | `phase`（值 'connect'） |
| `UPSTREAM_TIMEOUT` | 504；图片单项 HTTP 200（connect >5s 或单张/总 >15s） | API-2 整体 / API-4 单项 | 整体：「目标站点响应超时，请稍后重试；若该站需登录态或访问缓慢，可改用浏览器另存网页文件导入」；单项：「图片下载超时（超过 15s），已保留在线链接」 | 是（单项保留在线链接） | `retry-request`（「重试」）与 `switch-to-file`（「改用网页文件导入」）；单项在失败明细中处理 | `phase`（'connect'/'total'/'read'） |

> 表内 `details` 补充说明：`NON_HTML_RESPONSE` 的返回类型字符串可放在 `details.contentType`（字符串，仅含 MIME 类型字符如 `application/pdf`，不含完整响应头），若实现沿用 2.4 通用键 `limit` 亦可，前端读 `details.contentType ?? details.limit` 显示；前端解析 `details` 用 `z.record(z.string(), z.unknown())` 并对具体读取键做窄化类型守卫（`typeof d.upstreamStatus === 'number'` 等），不因附加未知安全键报错。

#### 6.3.2 图片单项补充码映射表（7 个补充 code，仅在 HTTP 200 `items[i].error.code` 出现）

> 以下 7 个码**不会作为整批 HTTP 错误抛出**；`items[i].status` 恒为 `'failed'`。此外图片单项 `error.code` 也可能取 6.3.1 中适用于单项的 code（`SSRF_BLOCKED`、`UPSTREAM_HTTP_ERROR`、`UPSTREAM_TIMEOUT`、`DNS_RESOLVE_FAILED`、`UPSTREAM_CONNECT_FAILED`、`INVALID_URL`、`INVALID_RESOURCE_ID`、`RESOURCE_NOT_FOUND`、`RESOURCE_EXPIRED`），其文案与处理见上表「单项」分支与 6.3.3 汇总。整体主表 28 码与补充 7 码互不重叠，合计封闭集合 **35** 个 code。

| 单项 code | HTTP 与单项状态 | 触发含义与边界 | 前端失败明细原因文案（`ImageAsset.errorMessage`） | Markdown 图片引用处理 | 可用恢复动作 | 关键 details 键 |
|---|---|---|---|---|---|---|
| `NON_IMAGE_CONTENT` | HTTP 200，`status='failed'` | HTTP 200 但魔数非支持图片（防盗链 HTML 页、文本伪装），绝不按 `.jpg` 落盘 | 「返回非图片内容，可能被防盗链拦截」 | 保留原在线 URL（`originalUrl`），不写本地路径 | 明细内「重试」（意义有限可再试一次）/「切回在线链接」/「移除失败引用」 | `upstreamStatus`（常为 200） |
| `UNSUPPORTED_IMAGE_FORMAT` | HTTP 200，`status='failed'` | 二进制魔数不在 JPEG/PNG/GIF/WebP/BMP/AVIF/ICO/SVG 白名单内 | 「不支持的图片格式，已保留原链接」 | 保留原在线 URL | 「重试」/「移除失败引用」/关闭明细 | `limit`（`magicWhitelist`） |
| `IMAGE_TOO_LARGE` | HTTP 200，`status='failed'` | 单张流式累计字节 >10MB（10,485,760 字节）；service 边界将内部大小超限统一翻译为该码 | 「单张图片超过 10 MB 上限，已保留原在线链接」 | 保留原在线 URL（不落半截文件，立即删除 `.part`） | 「重试」（超限仍失败）/「切回在线链接」/「移除失败引用」 | `limit`（`imageBytes`） |
| `BATCH_BYTES_LIMIT_REACHED` | HTTP 200，`status='failed'` | 单 HTTP 批次累计落盘已达 100MB，本项未开始/未完成下载 | 「本批图片总量达 100MB 上限，已停止下载并保留在线链接」 | 保留原在线 URL | 「重试失败项」（前端重下时可重新分批处理剩余项，受单次任务 100MB 规则与提示约束） | `limit`（`batchBytes`） |
| `BATCH_DEADLINE_EXCEEDED` | HTTP 200，`status='failed'` | 单批次达到 120s 墙钟 deadline 时本项未完成 | 「图片下载超过本批 120s 时间预算，已保留在线链接」 | 保留原在线 URL | 「重试失败项」（只提交失败子集可缩短完成时间） | `limit`（`batchDeadline`） |
| `SVG_UNSAFE` | HTTP 200，`status='failed'` | SVG >2MB、含 doctype/entity/script/javascript:/foreignObject 或解析与白名单重序列化失败（fail-closed） | 「SVG 含潜在不安全内容，已拒绝本地保存」 | 保留原在线 URL（不写 `.svg` 文件） | 「查看安全说明」（Popover）/「移除失败引用」 | `reason`（`svgPolicy`） |
| `INVALID_DATA_URI` | HTTP 200，`status='failed'` | `sourceType='data'` 时 `dataUri` 前缀/base64 非法、解码异常、超 10MB 或魔数不符 | 「内嵌图片数据无效，未能落盘为本地图片」 | 在线模式保持原 `data:` 引用；本地模式提示切在线或检查源页面 | 「切到在线链接模式」/关闭明细 | `reason`（`dataUriFormat`） |

#### 6.3.3 图片单项与汇总硬口径（防实现混淆）

1. **单张大小翻译**：`PAYLOAD_TOO_LARGE`（413）只在**整体 HTTP 层**表示 JSON 请求体超 25MB 或页面抓取 HTML 超 10MB、文件上传超 20MB；在 API-4 单张图片流式读取内部触发 10MB 上限时，service 必须捕获并转换为该图片的 `IMAGE_TOO_LARGE` 单项结果返回 HTTP 200，**绝不把单张大图升级为整批 413**。
2. **跳过项计数**：`BATCH_BYTES_LIMIT_REACHED` 与 `BATCH_DEADLINE_EXCEEDED` 的单项 `status` 均为 `'failed'`，计入 `summary.failed` 与 `summary.skipped`（`skipped ⊆ failed`），**任何情况下 `ImageItemResult.status` 都不返回 `'skipped'`**。前端子批控制器还须维护跨子批累计已接收 `ready` 字节数（任务级 ≤100MB）：达到 100MB 后不再派发后续子批，尚未提交的图片保持 `pending`/原在线状态并在界面说明「单次任务累计已达 100MB 上限，其余图片保留在线链接」（注意区分：后端 `summary.skipped` 只统计已提交进该 HTTP 批次而被服务端跳过的项，前端未提交项不计入已返回批次的 `summary`）。
3. **共享单项码文案速查**（当 6.3.1 整体码出现在 `items[i].error` 时，`ImageAsset.errorCode`/`errorMessage` 取值）：
   - `SSRF_BLOCKED`：「图片地址被内网安全策略拦截」；
   - `UPSTREAM_HTTP_ERROR`：`'图片下载返回 HTTP ' + details.upstreamStatus`（缺 `upstreamStatus` 时写「图片下载失败（上游非 2xx）」）；
   - `UPSTREAM_TIMEOUT`：「图片下载超时（超过 15s）」；
   - `DNS_RESOLVE_FAILED`：「图片域名解析失败」；
   - `UPSTREAM_CONNECT_FAILED`：「图片服务器连接失败」；
   - `INVALID_URL` / `UNSUPPORTED_PROTOCOL`：「图片地址格式或协议不受支持」；
   - `INVALID_RESOURCE_ID` / `RESOURCE_NOT_FOUND` / `RESOURCE_EXPIRED`：「本地临时资源引用无效或已过期，请重新导入原文件」（`resource` 来源本地临时文件过期不会触发远程重下，直接提示重新导入原 ZIP/MHTML；若该资源存在 `resolvedUrl` 即 `originalUrl` 有效 http(s)，存活终检可用 `sourceType='url'` 按 `originalUrl` 重下一次恢复）。

### 6.4 `WarningItem`（9）与 `QualityWarning`（12）完整映射及统一 UI 警告模型

#### 6.4.1 `WarningItem` 9 个 code 映射表（接口非阻断警告，数据字典无 `action` 字段）

> `WarningItem` 线上结构只有 `code`、`message`、`details` 三键（没有 `action` 键）。后端按 5.3 节给出的中文 `message` 输出，前端 UI 优先展示后端 `message`（非空字符串），下表「前端提示标题与兜底文案」用于标题前缀与缺省后备；`WarningItem` 在 UI 统一视图中的 `action` 一律归一化为 `null`（无内嵌契约动作按钮，仅显示「明细」与 `×` 关闭）。

| 警告 code | 来源接口 | 触发条件与 details 键 | 前端提示标题与展示要点 | 级别 / 去重 / 关闭规则 | action 归一值 |
|---|---|---|---|---|---|
| `REDIRECTED` | API-2 `/fetch` | 发生重定向；`details.redirectCount`（整数跳数）、`details.finalUrl` | 标题「页面发生重定向」；正文展示后端 `message`（含跳转次数），`finalUrl` 在明细中可见（已更新 `baseUrl === finalUrl`） | `warning`（琥珀）/ 键 `fetch:REDIRECTED` 去重 / 常驻可 `×` 关 | `null` |
| `NON_UTF8_CONVERTED` | API-2 / API-3 | 检测非 UTF-8 已归一解码；`details.charset` | 标题「非 UTF-8 编码已转换」；正文展示后端 `message`（说明实际解码编码，如 `gb18030`） | `warning` / `fetch:NON_UTF8_CONVERTED` / 常驻可关 | `null` |
| `CHARSET_FORCED` | API-2 / API-3 | 手动指定编码解码（含 `gbk`→`gb18030`、`gb2312`→`gb18030` 归一后）；`details.charset` | 标题「已按手动指定编码解码」；正文展示后端 `message` 并展示实际 codec 规范名 | `warning` / `fetch:CHARSET_FORCED` / 常驻可关 | `null` |
| `META_CHARSET_MISMATCH` | API-2 / API-3 | `<meta>` 声明与 HTTP charset 或 BOM 冲突；`details.used`、`details.declared` | 标题「声明编码与实际检测编码不一致」；正文展示后端 `message` 与实际采用编码 | `warning` / `fetch:META_CHARSET_MISMATCH` / 常驻可关 | `null` |
| `LIKELY_SPA_SHELL` | API-2 | 可见文本 <80 字且无正文图/表特征但 `<script>` ≥5；`details` 可含 `scriptCount`（整数）、`visibleChars`（整数） | 标题「页面疑似前端渲染空壳（SPA Shell）」；正文提示「该页面可能依赖 JavaScript 动态渲染，若内容不完整请用浏览器另存为网页后导入」（含后端 `message`） | `warning` / `fetch:LIKELY_SPA_SHELL` / 常驻可关 | `null`（纯提示；用户可自行点输入区「网页文件」Tab 导入） |
| `NO_BASE_URL` | API-3 | 未找到外部原始 http(s) 地址，`baseUrl` 为 `""`；`details` 可含 `{}` | 标题「缺少可用基准 URL」；正文提示「未找到网页原始在线地址，部分相对链接仅在内嵌资源范围内解析，导出后外部链接可能需手动核对」 | `warning` / `file:NO_BASE_URL` / 常驻可关 | `null` |
| `ZIP_MAIN_HTML_FALLBACK` | API-3 | ZIP 多 HTML 候选回退选定；`details.selected`、`details.candidates` | 标题「ZIP 主 HTML 按候选规则选定」；正文展示后端 `message` 并在明细列出选定入口与候选数量 | `warning` / `file:ZIP_MAIN_HTML_FALLBACK` / 常驻可关 | `null` |
| `LOCAL_RELATIVE_RESOURCE_UNMAPPED` | API-3 | 本地相对图片未映射到包内资源（缺 `_files`、资源被跳过或超限）；`details.count`、`skippedOversizeCount`、`limitBytes`、`reason`（见 6.5.2） | 标题「部分本地相对图片未随包导入或超过单文件上限」；正文展示「部分本地相对图片未随文件导入（或单张超过 10MB 未登记），建议打包完整 ZIP、另存为 MHTML 或切到在线链接/本地下载重下」，明细列出未映射数量与超限跳过数 | `warning` / `file:LOCAL_RELATIVE_RESOURCE_UNMAPPED` / 常驻可关 | `null` |
| `MHTML_RESOURCE_UNMAPPED` | API-3 | MHTML `cid:`/`Content-Location` 未命中部件索引；`details.count` | 标题「部分 MHTML 内嵌资源未匹配到引用」；正文展示后端 `message` 与未命中数 | `warning` / `file:MHTML_RESOURCE_UNMAPPED` / 常驻可关 | `null` |

#### 6.4.2 `QualityWarning` 12 个 code 与唯一 `action` 映射表（前端流水线产出）

> 数据字典 `QualityWarning` 三键为 `code`、`message`、`action`。下表「action 值」列与 6.4.3 分发总表严格一一对应，每个 code 唯一确定，前端禁止自行发明按钮文案。

| 警告 code | 触发条件与 details 键（前端流水线生成） | 前端中文提示文案（message 要点，含上表标题） | action 值 | 内嵌按钮文案 |
|---|---|---|---|---|
| `LOGIN_WALL_SUSPECTED` | 登录提示特征词命中且有效正文字数偏少；`details.effectiveChars`、`details.loginHintMatched` | 「疑似登录墙（正文有效字数偏少或含登录提示）。当前结果正常展示且不阻断导出，建议改用浏览器另存网页文件导入完整已登录页面」 | `switch-to-file` | `改用网页文件导入` |
| `TRUNCATED_SUSPECTED` | 末尾段落截断特征/正文异常短于阅读预期；`details.truncatedAtBlock`、`details.lastParagraphIncomplete` | 「疑似正文截断：当前结果仍可正常查看与导出，建议改用浏览器另存网页文件导入完整页面」 | `switch-to-file` | `改用网页文件导入` |
| `PAGINATION_PARTIAL` | 检测到分页导航链接但只抓到单页；`details.pageLinksCount`（整数）、`details.nextHref`（可选） | 「多页分页仅转换当前页：需要完整多页内容时请改用浏览器另存后导入」 | `switch-to-file` | `改用网页文件导入` |
| `SMART_FALLBACK` | `contentMode='smart'` 下 Readability/正文启发评分低于阈值，回退全文去噪；`details.fallbackMode`、`details.readabilityScore`（可选数值） | 「未识别到明确单一正文，已按全文去噪转换。可查看完整原网页对照，或开启「点选」直接锁定主体区域」 | `view-original` | `查看完整原网页对照` |
| `NON_WHITELIST_IFRAMES_REMOVED` | 移除白名单外第三方 `<iframe>`（白名单视频域名按 P0-5 媒体占位规则除外）；`details.removedCount`（整数）或 `count` | 「已移除非白名单外部 iframe（嵌入内容未进入正文）。如需查看原嵌入内容可查看完整原网页对照」 | `null` | 无（仅 `×` 关闭与「明细」） |
| `LOCK_TARGET_LOST` | 有 `includeSelector` 但在当前 `workDoc` 中未匹配到节点或 `includeTargetUid` 失效；`details.includeSelector`、`details.includeTargetUid`（可 null） | 「锁定的正文选择器在当前页面未命中，本次已回退自动正文提取；可点击按钮清理失效锁定」 | `unlock` | `解除选取锁定` |
| `INVALID_SELECTOR` | `customCssSelectors` 或点选选择器语法非法（`querySelector` 抛 `SyntaxError`）被安全跳过；`details.selector`（展示用截断摘要）、`details.reason` | 「存在非法 CSS 选择器已安全跳过，不影响其余正文转换。可在高级设置中定位修正规则」 | `clear-invalid-selectors` | `检查选择器规则` |
| `EXCLUDE_ROOT_SKIPPED` | 排除选择器（尤其手输 CSS 或根级点选）命中 `html`/`body` 根节点或超过防清空阈值被跳过；`details.selector`、`details.matchedCount` | 「排除规则命中根容器或超大范围已安全跳过，以防清空整篇正文。请检查并调整忽略规则」 | `clear-invalid-selectors` | `检查选择器规则` |
| `IMAGE_CANDIDATES_TRUNCATED` | 候选图片去重后超过 200 张截取前 200；`details.totalCandidates`（整数）、`details.keptCount`（整数，≤200） | 「图片候选数量超过 200 项上限，本次已保留前 200 项，其余保留在线链接」 | `null` | 无（仅 `×` 关闭与「明细」） |
| `LARGE_HTML_PERFORMANCE` | HTML 字节 >5MB（约 5×1024×1024）触发性能提示；`details.htmlBytes`（整数）、`details.pipelineMs`（数值） | 「文档体积较大（超过 5MB），本地转换耗时可能较长，仍可正常等待与导出」 | `null` | 无（仅 `×` 关闭与「明细」） |
| `PLAIN_TEXT_PASTE` | 粘贴内容无 HTML 标签元素，用户确认后按换行 `<p>` 段落转换；`details.lineCount`（整数） | 「已按纯文本段落转换（未请求后端服务）。如需保留网页排版请粘贴完整 HTML 或导入网页文件」 | `null` | 无（仅 `×` 关闭与「明细」） |
| `SELECTION_EMPTY` | 锁定/排除后转换源无有效可见文本节点；`details.includeSelector`（可空）、`details.reason` | 「当前选取/排除规则下转换结果为空，请检查锁定范围或排除规则」 | `null` | 无（仅 `×` 关闭与「明细」） |

#### 6.4.3 `QualityWarning.action` 5 值分发总表（含 `null`）

> 下表第一列 `` `null` `` 表示字段值 **`null`（JSON `null`）**，不是字符串 `"null"`；脚本从数据字典 `QualityWarning.action` 枚举行的反引号值提取集合与下表第一列集合严格相等（5 个）。

| action 枚举值 | 对应按钮文案 | 前端统一分发动作（5C `sessionController` / 原型 `dispatchWarningAction`） | 使用约束 |
|---|---|---|---|
| `switch-to-file` | `改用网页文件导入`（固定文案不可改） | 切换输入 Tab 到 `file`，聚焦文件拖拽区，展开「浏览器另存指引」，不立即清空旧结果（等新文件解析成功才替换） | 只用于 `LOGIN_WALL_SUSPECTED`、`TRUNCATED_SUSPECTED`、`PAGINATION_PARTIAL` |
| `view-original` | `查看完整原网页对照` | 左栏 `leftView='preview'`、`onlyInScope=false`、`markRemoved=true`，刷新预览展示完整原网页与三色标记（沙箱按 `resolvePreviewSandbox` 计算） | 只用于 `SMART_FALLBACK` |
| `unlock` | `解除选取锁定` | 调 `requestPointCommit({ includeSelector: '', includeTargetUid: null, pickedExcludeStack: 当前栈 })`；若 `isDirty` 先弹覆盖确认（取消保持锁定与手改） | 只用于 `LOCK_TARGET_LOST`；不清 `customCssSelectors` |
| `clear-invalid-selectors` | `检查选择器规则` | 打开高级设置抽屉，展开手输 CSS 规则分组，滚动并聚焦 `customCssSelectors` 输入框，标红非法项并给出定位提示；同时展示触发跳过的 `details.selector` | 用于 `INVALID_SELECTOR`、`EXCLUDE_ROOT_SKIPPED`；不在未确认下静默删除用户输入的规则 |
| `null` | 无内嵌动作按钮（只显示关闭 `×` 与可选「明细」） | 不执行动作分发，仅按去重键展示/更新警告条并允许手动关闭 | 用于 `action` 为 `null` 的全部 `QualityWarning` 及全部 `WarningItem`（后者契约本身无 `action` 字段，UI 归一为 `null`） |

#### 6.4.4 统一前端 `UiWarningView` 视图模型字段表（`WarningItem` 与 `QualityWarning` 汇合层）

| 字段 | 类型与约束 | 来源映射（`WarningItem` / `QualityWarning` / HTTP `ApiError`） |
|---|---|---|
| `key` | `string` 非空；对契约条目严格为 **`source + ':' + code`**（前缀与 `source` 字段逐字相等，手动纯本地操作反馈轻提示无契约 `code` 时才使用固定业务键且不入 `UiWarningView` 契约列表） | 例：`fetch:NON_UTF8_CONVERTED`、`file:ZIP_MAIN_HTML_FALLBACK`、`quality:SMART_FALLBACK`、`http:UPSTREAM_HTTP_ERROR`、`http:RESOURCE_EXPIRED`；同一 `key` 恒最多 1 条 |
| `source` | 封闭四值之一：`'fetch'`、`'file'`、`'quality'`、`'http'` | `FetchResponse.warnings` → `'fetch'`；`FileParseResponse.warnings` → `'file'`；`ConversionResult.warnings` → `'quality'`；全部接口整体 HTTP 错误（`ApiError`）及受控临时资源读取错误（`RESOURCE_EXPIRED`/`RESOURCE_NOT_FOUND`/`INVALID_RESOURCE_ID` 触发的资源失效提示）→ `'http'` |
| `code` | `string` 非空 | 直接取 `WarningItem.code` / `QualityWarning.code` / `error.code` |
| `severity` | `'warning'` 或 `'error'` 或 `'info'` | `WarningItem`/`QualityWarning` 恒 `'warning'`；接口业务错误 `'error'`；本地取消/恢复轻提示 `'info'` |
| `title` | `string` 非空（短标题，列表标题位显示） | 按 6.3/6.4 映射表标题生成 |
| `message` | `string` 非空 | `WarningItem`/`QualityWarning` 优先用契约 `message`（含参数细节），为空时回退映射文案；错误按 6.3 文案规则生成 |
| `action` | `string / null`（枚举 `'switch-to-file'` / `'view-original'` / `'unlock'` / `'clear-invalid-selectors'` / `null`） | `QualityWarning.action` 原样；`WarningItem` 与全部 `source === 'http'` 条目**恒映射为 `null`**（它们的按钮由下方 `recoveryActions` 承载，保证 `action` 与 `recoveryActions` 互斥） |
| `recoveryActions` | `UiRecoveryAction[]`（对象数组，默认 `[]`；元素结构冻结见下方 TS 接口，`key` 取自 6.4.5 封闭枚举） | 当 `source === 'http'`（接口错误与临时资源读取错误）时按 6.3.1 表第 6 列指定的 key 列表构造（无按钮分支为 `[]`）；`source === 'quality'` 或 `WarningItem` 条目恒为 `[]`（`QualityWarning` 按钮由 `action` 字段表达） |
| `requestId` | `string / null`（**可 `null`**） | `ErrorBody.error.requestId` 非空字符串原样填入；网络层失败无响应时为 `null`；普通 `WarningItem`/`QualityWarning` 无 `requestId` 字段时填 `null`（仅在非 `null` 时渲染「requestId」行） |
| `dismissible` | `boolean` 恒为 `true` | 全部警告与错误均允许用户点 `×` 手动关闭 |
| `count` | `number` 整数 ≥1（默认 1） | 同 `key` 重复推送时 `count` 加 1（替换更新 `message`/`detailsText`），`count > 1` 时显示「（已合并 N 次）」 |

- **去重与常驻交互细则**：按 `key` 去重更新（替换旧 DOM 节点或原地更新，同键在列表中恒最多 1 条，合并计数 `count` 递增）；`warning`/`error` **常驻不自动消失**，由用户 `×` 关闭或按以下确定的生命周期规则清理：
  1. **新输入成功替换文档时**（新 URL 抓取成功、新文件解析成功、确认转换新粘贴内容、点击新示例卡片，即 reducer 提交新 `SourceDocument` / 原型 `loadDocument` 执行时）：**移除上一文档遗留的全部带 `code` 的旧通知条目**（涵盖 `fetch`/`file` 旧接口警告、`quality` 旧质量警告与 `http` 旧接口错误/资源过期提示，防止新结果已成功时旧红错条与成功提示同屏并存）；保留与当前全局健康状态仍相符的状态提示（如后端仍离线时的离线提醒与顶部 `#offline-banner` 独立横幅，离线本身未恢复不应被一次粘贴成功抹掉离线状态）以及无 `code` 的纯操作轻提示；随后按新文档 `source.warnings` 与本次 `result.warnings` 生成当前警告列表，新加载结果自身的成功提示（如「已载入示例」「抓取与转换完成」）在其后正常展示。
  2. **同输入重算成功完成时**（修改 Turndown 参数、切三档、排除或点选提交等触发本地重算）：`source === 'quality'` 的质量警告列表**严格与本次最新 `ConversionResult.warnings` 集合同步**——最新 `result.warnings` 中已不存在的 `code` 立即移除对应 `quality:<code>` 通知（例如切到非智能模式或已手动锁定正文后不再发生智能回退，`SMART_FALLBACK` 即被移除；锁定恢复成功后旧 `LOCK_TARGET_LOST` 移除；非法规则修正后重算不再产生 `INVALID_SELECTOR` 则移除），仍存在的按 `code` 更新文案与计数。`source === 'http'` 的接口错误/资源过期提示**不因普通本地参数微调被悄悄抹掉**（用户可能尚未阅读），保留至用户手动 `×`、执行恢复动作成功或下一次新输入成功。
- **统一视图渲染规则**：`UiWarningView` 列表条目的内嵌业务按钮 =（当 `action !== null` 时渲染 1 个契约质量动作按钮，按钮 `data-action` 为 `action` 值）∪（`recoveryActions` 数组中的恢复按钮，按钮 `data-recovery-action` 为 `UiRecoveryAction.key`）；`action` 与 `recoveryActions` 约定互斥（`QualityWarning` 只用 `action`，接口错误/HTTP 来源只用 `recoveryActions`），二者均空时只显示「明细」（有 `detailsText` 时）与关闭 `×`。`severity === 'error'` 的条目额外固定渲染通用「复制错误摘要」按钮（复制文本含 `code`、`title`、`message` 与 `requestId`，`requestId` 为 `null` 时如实写 `null`）与关闭 `×`，不占用 `recoveryActions` 业务动作位。≥2 条 `warning`/`error` 时顶部显示紧凑汇总条（`data-role="warning-summary"`，支持「仅看汇总 / 展开警告列表」「展开全部明细」）。

#### 6.4.5 接口错误恢复动作 `UiRecoveryAction` 类型与封闭 key 集合

```ts
// 接口错误/临时资源错误的恢复按钮动作类型（与 QualityWarning.action 联合类型分离）
export type UiRecoveryActionKey =
  | 'switch-to-file'
  | 'retry-request'
  | 'focus-url'
  | 'reselect-file'
  | 'expand-save-guide'
  | 'reimport-source-file'
  | 'recheck-health'
  | 'focus-invalid-field'
  | 'focus-charset'
  | 'focus-private-option'
  | 'open-image-help';

export interface UiRecoveryAction {
  key: UiRecoveryActionKey;
  label: string;          // 非空按钮文案，默认取下表「默认按钮文案」，场景微调时也须保持语义一致
  primary?: boolean;      // 默认 false（主恢复按钮可设 true，单条通知最多 1 个 primary=true）
}
```

> 封闭核对规则：下表第一列反引号值为全部合法的 `UiRecoveryAction.key`（11 个）。6.3.1 表第 6 列（可用恢复动作列）内以反引号标注的 key 并集必须与下表第一列集合**完全相等**（无遗漏、无自创 key；不写反引号的括号内按钮文案仅供人类阅读，脚本只提取反引号 token）。

| 恢复动作 key | 默认按钮文案 | 前端统一分发行为（控制器 / 原型对应动作） |
|---|---|---|
| `switch-to-file` | `改用网页文件导入` | 切到 `file` 输入 Tab，聚焦拖拽区并展开「浏览器另存指引」，不立即清空旧结果（等新文件解析成功才替换） |
| `retry-request` | `重试` | 用上次请求参数重新发起当前失败的接口请求（URL 抓取重发 `POST /fetch`，文件解析需文件仍在内存引用中才可重发，否则提示重新选择文件） |
| `focus-url` | `检查 URL` | 切回 `url` 输入 Tab，聚焦并选中 `#url-input`（或正式前端对应输入框）供修改后按 Enter/主按钮重试 |
| `reselect-file` | `重新选择文件` | 切到 `file` 输入 Tab 并聚焦文件拖拽区，由用户点击拖拽区打开系统文件框（不在通知点击中无感自动弹系统对话框） |
| `expand-save-guide` | `展开另存指引` | 切到 `file` Tab 并展开「浏览器另存指引」折叠说明块 |
| `reimport-source-file` | `重新导入原文件` | 正式 5C 行为：切到 `file` Tab 聚焦拖拽区并展开另存/重导指引，提示用户重新上传原 ZIP/MHTML 文件以重建 `resourceSetId` 与预览资源；导出恢复仍由导出存活终检自动处理无需先点本按钮。**5B 原型演示特例**：在 `session.resourceExpired=true` 的模拟过期态下点击该按钮直接调用 `recoverExpiredResources()` 演示模拟重新上传完成后的恢复效果（清除占位与提示、恢复预览），非过期态下则走切文件 Tab 引导重传 |
| `recheck-health` | `重新检测后端连接` | 立即触发一次 `GET /api/v1/health`（2s 超时，不受 5s 周期计时限制），在线后隐藏离线横幅并给恢复轻提示 |
| `focus-invalid-field` | `检查参数` | 读取 `details.issues[0].path`（如 `forcedCharset`、`items.0.clientKey`），定位并聚焦对应输入控件（URL 框、编码下拉或提示对应图片项），显示首条 `message` |
| `focus-charset` | `调整字符编码重试` | 切到出错对应的输入面板（URL 面板或文件面板），展开并聚焦字符编码下拉，用户改选后重试 |
| `focus-private-option` | `检查内网授权设置` | 展开「网络与安全选项」折叠区，聚焦 `allowPrivate` 单次授权复选框（仅非链路本地等恒拒类别时展示该动作） |
| `open-image-help` | `查看图片候选说明` | 打开图片处理模式说明 Popover（说明 200 项上限与去重规则） |

### 6.5 两处上游契约张力与数值口径统一

#### 6.5.1 张力①：`INVALID_PARAMS` 的 HTTP 400（空文件）与 422（参数结构/校验错误）

- **背景**：第 3 节错误码表默认给 `INVALID_PARAMS` 标 HTTP `422`，5.4 节末尾明确「0 字节空文件采用 400 `INVALID_PARAMS` 并设 `details.reason = 'EMPTY_FILE'`、`message = '上传的文件为空（0 字节）'`」。两处并用时若后端写一个全局 `{ INVALID_PARAMS: 422 }` 字典就会把空文件 400 覆盖成 422。
- **冻结规则**：后端抛出 `DomainError(code="INVALID_PARAMS", http_status=..., message=..., details=...)` 时**显式传 `http_status`（空文件 `400`，其余 `422`）**，异常处理器**原样使用 `exc.http_status`**，只把 `RequestValidationError`（FastAPI 自动参数校验异常，非 `DomainError`）统一转为 `http_status=422`、`code="INVALID_PARAMS"`。前端分支顺序为：**先看 `code === 'INVALID_PARAMS'`，再看 `details.reason === 'EMPTY_FILE'`（或 `status === 400`）走空文件分支，其余走 422 `details.issues` 分支**。

| 触发场景 | HTTP 状态 | code | details 精确结构 | message 精确文案 | 前端动作 |
|---|---|---|---|---|---|
| `POST /api/v1/files/parse` 上传文件流实测字节数为 `0`（`0` 字节空文件，不管扩展名是否 `.html`/`.zip`；**先于解包与格式解析判定**） | **400** | `INVALID_PARAMS` | `{ "reason": "EMPTY_FILE", "byteSize": 0 }`（`details` 为非空对象，含 `reason`） | `上传的文件为空（0 字节）` | 常驻红色错误条「上传的文件为空（0 字节）」，按钮「重新选择文件」，**完整保留上次左右栏结果** |
| JSON 缺必填字段、字段类型错误、未知多余键（`extra="forbid"`）、`forcedCharset` 不在允许集合、`clientKey` 超长或重复、`sourceType` 对应条件必填字段缺失或长度越界 | **422** | `INVALID_PARAMS` | `{ "issues": [ { "path": "items.0.clientKey", "message": "..." } ] }` | 「请求参数不符合要求」（后端 `message` 含首个字段说明） | 解析 `details.issues` 按 `path` 定位并高亮表单控件，显示首条 `message`，保留上次结果 |
| `forcedCharset` 在允许集合内但实际字节严格解码失败 | **422** | `ENCODING_DECODE_FAILED`（注意：不是 `INVALID_PARAMS`） | `{ "charset": "<归一后编码名>" }` | 按 6.3.1 编码解码失败文案 | 高亮编码下拉建议改选 GBK/Big5/UTF-8 后重试 |

#### 6.5.2 张力②：`TempResourceRecord.byteSize` 上限 10MB（`10485760` 字节）与 ZIP 包 50MB 上限并存

- **问题背景**：ZIP 上传整体允许压缩后 ≤20MB、解压累计 ≤50MB（≤2000 项），但单个资源落盘登记进 `TempStore` 的单文件硬上限为 10MB（`10485760` 字节，`TempResourceRecord.byteSize` 满足 `>0` 且 `≤10485760`，数据字典 `EmbeddedResource.byteSize` 同样为 `1` 至资源上限）。包内可能出现单个未压缩资源 >10MB 但整包仍合规的情况。
- **冻结处理流程（确定性、无 500、无新增错误码）**：
  1. 后端 `file_parse_service` 逐个候选资源处理：先判路径/类型安全与魔数；若单文件字节数 **`> 10485760`**（>10MB），**跳过写入 `TempResourceRecord`、跳过加入 `FileParseResponse.resources`**（不返回它的 `EmbeddedResource`，其对应 `resourceId`/`previewUrl` 不存在），并累加内部计数器 `skippedOversizeCount`；**绝不因此中断整包解析、绝不抛 500 或 `ZIP_LIMIT_EXCEEDED`**（`ZIP_LIMIT_EXCEEDED` 仅在整包解压总字节 >50MB 或条目 >2000 时触发）。
  2. 图片魔数非图片的资源（如把 `.png` 扩展名的 HTML 文件放进包内）：按 5.4 既有规则跳过按图片登记；`stylesheet`/`font` 非白名单或内容异常按 2.5 安全 MIME 策略处理（不能安全内联加载的不登记为可预览资源）。未登记成功的资源同样不在 `resources[]` 中出现。
  3. 主 HTML 中未被映射到 `resources[]` 的本地相对图片引用统一合并生成**一条** `WarningItem`（`code = "LOCAL_RELATIVE_RESOURCE_UNMAPPED"`，不重复发多条同码警告；若无任何未映射图片但存在被超限跳过的非图片资源，则不额外发该图片未映射警告，仅通过服务端日志记录跳过数——若需提示也可发同码警告但 `details.count` 仍严格按下方公式）。
  4. **`details` 精确写死公式**（确保不同工程师实现结果完全一致）：
     - `details.count`：**主 HTML 中未能匹配到 `FileParseResponse.resources[]` 任意元素 `refs` 的本地相对图片 `<img>` 引用节点总数**（仅统计相对地址 `src`/`data-src` 的 `<img>` DOM 节点，每个未映射 `<img>` 节点计 1，不因多个属性重复累加；不含 `http(s)://` 绝对 URL、`data:` URI 以及已命中的 `cid:` 资源；其中指向因 >10MB 被跳过未登记资源的 `<img>` 节点**包含在内**，因为它们同样未在 `resources[]` 中）。整数，≥0。
     - `details.skippedOversizeCount`：本包内因单文件字节数 **`> 10485760`** 被跳过登记的资源文件个数（按包内文件计数，与该文件是否被 `<img>` 引用无关，因此 `skippedOversizeCount` 可能大于、等于或小于 `count` 中超限部分，两者不混用）。整数，≥0。
     - `details.limitBytes`：固定整数 **`10485760`**（10MB 字节上限单一来源常量）。
     - `details.reason`：若 `skippedOversizeCount > 0` 则固定为 `'SINGLE_RESOURCE_LIMIT_OR_UNMAPPED'`；若 `skippedOversizeCount === 0`（仅普通包内缺失未映射）则固定为 `'RESOURCE_NOT_IN_ARCHIVE'`。两值均已在 6.2.3 的 `reason` 字符串允许范围内。
     - `message`：非空中文说明，明确写出「有 `count` 处本地相对图片未随包导入或单张超过 10MB 未登记（其中超限跳过资源 `skippedOversizeCount` 个），建议打包完整 ZIP 或另存为 MHTML 后导入，或切换到在线链接」。
  5. **前后端数值断言**：后端 `EmbeddedResource` 模型 `byte_size: int = Field(ge=1, le=10485760)`（与数据字典 `byteSize` `1` 起一致；5.4 散文 L303 写的“非负字节数”统一明确为**非空正整数**，因为 `TempResourceRecord` 规定 `>0`，空资源文件不登记）；前端 `zod` 对 `EmbeddedResource.byteSize` 写 `z.number().int().min(1).max(10485760)`；`TempResourceRecord.byteSize`（服务端内部）同样 `1..10485760`。用户上传的 **0 字节主文件**已在 6.5.1 提前以 400 拒绝，不会进入资源登记。

### 6.6 五个接口 DTO 字段级 `zod` 与 Pydantic 核对表

> 下表覆盖全部线上接口 DTO（`ErrorBody` 含子键共 5 行）及关键内部共享规则；「可空性」严格区分 `.nullable()` 与 `.optional()`。所有响应 schema 外层不写 `.strict()`（默认 strip 未知键），请求后端 Pydantic `extra="forbid"`。

| 模型 | 字段 | 前端 `zod` 规则（请求构造或响应解析） | 后端 Pydantic / 处理约束 | 可空与默认值规则 |
|---|---|---|---|---|
| `HealthResponse` | `status` | `z.literal('ok')` | 常量 `'ok'` | 必填非空 |
| `HealthResponse` | `version` | `z.string().min(1)`（正则建议 `^\d+\.\d+\.\d+`） | 非空字符串，来自包版本 | 必填 |
| `HealthResponse` | `apiVersion` | `z.literal('v1')` | 固定 `'v1'` | 必填 |
| `FetchRequest` | `url` | `z.string().trim().min(1).max(8192)` + http(s) 格式与无 userinfo 校验 | `str`，`min_length=1, max_length=8192`，去空白预检协议/userinfo | 必填（纯空白不可） |
| `FetchRequest` | `allowPrivate` | `z.boolean().optional()`（前端提交时恒显式传布尔值） | `bool = Field(default=False)` | 选填，默认 `false`，不允许 `null` |
| `FetchRequest` | `forcedCharset` | `z.enum(['utf-8', 'gbk', 'gb18030', 'big5', 'gb2312']).nullable()`（提交前归一小写）或省略/传 `null` | `str` 可空，默认 `None`，后端小写归一并校验允许值（含别名 `gb2312`） | **键可省略或值为 `null`**（默认 `null` 自动识别） |
| `FetchResponse` | `html` | `z.string().min(1)` | `str`（UTF-8 解码文本） | 必填非空 |
| `FetchResponse` | `baseUrl` | `z.string().url()` 且等于 `finalUrl`（superRefine 核对） | `str`，等于最终落地 `final_url` | 必填非空，恒等于 `finalUrl` |
| `FetchResponse` | `finalUrl` | `z.string().url()`（http/https） | `str`，最终落地 http(s) URL | 必填非空 |
| `FetchResponse` | `title` | `z.string().min(1).nullable()` | `str`（可空 `None`），trim 后非空才写入否则 `None` | **键必填存在，值为 `string` 或 `null`（`.nullable()`）** |
| `FetchResponse` | `charset` | `z.string().min(1)`（实际规范 codec 名） | `str`（`codecs.lookup` 规范名或 `'utf-8'`/`'gb18030'`） | 必填非空 |
| `FetchResponse` | `sourceType` | `z.literal('url')` | 固定 `'url'` | 必填 |
| `FetchResponse` | `warnings` | `z.array(WarningItemSchema)`（`WarningItemSchema` 见下方说明） | `list[WarningItem]`，默认 `[]` | 必填（键存在，无警告为 `[]`） |
| `WarningItem`（3 字段规则） | `code`、`message`、`details` | `code: z.string()`（运行期按 9 码白名单分发，未知码显示通用提示不崩溃）；`message: z.string().min(1)`；`details: z.record(z.string(), z.unknown()).default({})` | `code` 限 9 枚举；`message` 非空；`details: dict = Field(default_factory=dict)` 序列化恒输出对象 | `code`/`message` 必填；`details` 输出恒为对象（输入可省默认 `{}`） |
| `FileParseResponse` | `sourceType` | `z.enum(['html', 'mhtml', 'zip'])` | 枚举 `'html'/'mhtml'/'zip'`（`.htm` 归 `'html'`，`.mht` 归 `'mhtml'`） | 必填 |
| `FileParseResponse` | `html` | `z.string().min(1)` | `str` UTF-8 主 HTML | 必填 |
| `FileParseResponse` | `baseUrl` | `z.string()` + refine：`val === ''` 或合法 http(s) URL（拒绝 `null`） | `str = ''`，无法确定外部基准时恒为 `""` | 必填字符串，无基准为 `""`（**不为 `null`**） |
| `FileParseResponse` | `title` | `z.string().min(1).nullable()` | `str`（可空 `None`） | **键必填存在，`string` 或 `null`（缺失为 `null`）** |
| `FileParseResponse` | `charset` | `z.string().min(1)` | 实际解码 codec 规范名 | 必填 |
| `FileParseResponse` | `warnings` | `z.array(WarningItemSchema)` | `list[WarningItem]` 默认 `[]` | 必填（`[]` 非 `null`） |
| `FileParseResponse` | `resourceSetId` | `z.string().regex(/^[0-9a-f]{32}$/)` | `str` 32 位小写 hex（`uuid4().hex`） | 必填 |
| `FileParseResponse` | `resources` | `z.array(EmbeddedResourceSchema)`（含 superRefine 唯一性与 previewUrl 推导核对） | `list[EmbeddedResource]` 默认 `[]`；仅含已登记且 `1..10485760` 字节项 | 必填（`[]` 非 `null`） |
| `EmbeddedResource`（7 字段） | `resourceId`、`kind`、`refs`、`resolvedUrl`、`previewUrl`、`mimeType`、`byteSize` | `resourceId` 32 hex；`kind: z.enum(['image','stylesheet','font','other'])`；`refs: z.array(z.string()).min(1)`；`resolvedUrl: z.string().nullable()`（非空须合法 http(s)）；`previewUrl: z.string().startsWith('/api/v1/resources/')`；`mimeType: z.string().min(1)`；`byteSize: z.number().int().min(1).max(10485760)` | 对应 Pydantic 类型与 `ge=1, le=10485760` 校验；`refs` `min_length=1`；`preview_url` 由 `resource_id` 拼接 | 除 `resolvedUrl` 为**键必填但可 `null`** 外其余均非空；`byteSize` 整数 `1..10485760` |
| `ImageDownloadItem`（5 字段，请求） | `clientKey`、`sourceType`、`url`、`dataUri`、`sourceResourceId` | 按 6.1.3 代码 schema + `.superRefine` | 对应 `ContractModel(extra="forbid")` 字段长度/正则与条件必填校验（`clientKey` `1..120` 且批内唯一） | `clientKey`/`sourceType` 必填；`url`/`dataUri`/`sourceResourceId` 请求可省略或 `null`，按 `sourceType` 条件必填 |
| `ImageDownloadRequest` | `items` | `z.array(ImageDownloadItemSchema).min(1).max(200)`（前端去重并先切 10 项子批） | `list[ImageDownloadItem]`（`1..200`；`len==0` 抛 `BATCH_EMPTY`，`>200` 抛 `BATCH_ITEMS_EXCEEDED`） | 必填数组（非空） |
| `ImageDownloadRequest` | `baseUrl` | `z.string().optional()`（提交默认填当前文档 `baseUrl` 或 `""`） | `str = Field(default="")` | 选填，默认 `""`（空串或合法 http(s)） |
| `ImageDownloadRequest` | `allowPrivate` | `z.boolean().optional()`（前端默认显式传 `false`） | `bool = Field(default=False)` | 选填，默认 `false`，单次有效 |
| `ImageBatchResponse`（3 字段） | `batchId`、`items`、`summary` | `batchId` 32 hex；`items: z.array(ImageItemResultSchema)`；`summary: ImageBatchSummarySchema`；外层 `.superRefine` 核对 6.1.4 第 5 条顺序、`clientKey` 对齐与计数恒等式 | 对应 Pydantic 模型与序列化 `response_model_by_alias=True` | 三键均必填非空对象/数组；HTTP 状态 200（允许部分失败） |
| `ImageBatchSummary`（4 字段） | `total`、`ready`、`failed`、`skipped` | 全部 `z.number().int().min(0)` 并做恒等式校验 | `int` 非负，满足 `total = len(items)`、`ready + failed = total`、`0 <= skipped <= failed` | 均必填整数（`skipped` 键恒存在，不省略） |
| `ImageItemResult`（11 字段） | `clientKey`、`status`、`fileName`、`relativePath`、`mimeType`、`ext`、`byteSize`、`resourceId`、`previewUrl`、`fromCache`、`error` | `clientKey: z.string().min(1)`；`status: z.enum(['ready','failed'])`；六个条件字符串字段全部 `.nullable()`；`byteSize: z.number().int().min(0).max(10485760)`；`fromCache: z.boolean()`；`error: z.object({ code: z.string(), message: z.string(), details: z.record(z.string(), z.unknown()) }).nullable()`；`.superRefine` 按 6.1.4 第 4 条校验 ready/failed 非空与 null | `clientKey` 原样回传；`status` 仅 `'ready'/'failed'`；条件字段按 `status` 填值或 `None`；`byteSize` `int`（ready ≥1，failed =0）；`fromCache` 默认 `False`；`error` 对象含 `code`/`message`/`details` 三键 | `clientKey`/`status`/`byteSize`/`fromCache` 必填非 null；其余 7 个可空字段**键恒存在但值可为 `null`**（`.nullable()` 不加 `.optional()`） |
| `ErrorBody`（外层 1 键 + 内部 4 键，共数据字典 5 行） | `error` 及 `error.code`、`error.message`、`error.details`、`error.requestId` | 非 2xx 解析：`z.object({ error: z.object({ code: z.string().min(1), message: z.string().min(1), details: z.record(z.string(), z.unknown()), requestId: z.string().min(1) }) })`（**不用 `.strict()`，多余键 strip**） | 后端异常处理器手工构造 dict 或通过 `ErrorBody` 模型序列化，确保四键齐全、`details` 默认 `{}` 非 `None`、`requestId` 非空 | `error` 必填对象；`code`/`message`/`details`/`requestId` **四键全部必填**，其中 `requestId` 必填非空 `string`（绝不 `null`），`details` 为对象 `{}` 非 `null` |

#### 编码归一、`title`、`baseUrl` 与来源字段统一细则

1. **字符编码标签归一**：前端请求与后端解析统一大小写不敏感（先 `.strip().lower()`）：允许输入 `'utf-8'`、`'gbk'`、`'gb18030'`、`'big5'` 及别名 **`'gb2312'`**。别名映射 `'gb2312'` → `'gb18030'`；`'gbk'` 在 Python 解码层同样用超集 codec **`gb18030`** 执行 `errors='strict'` 解码（`gbk` 与 `gb18030` 输入标签解码行为按 `gb18030` 执行，返回的 `charset` **如实返回 `'gb18030'`**；仅当输入为 `'gb2312'` 别名时也归一为 `'gb18030'` 解码并返回 `'gb18030'`，绝不返回浏览器不认识的标签或伪造未使用的编码名）。`'big5'` 用 Python `'big5'` 解码并返回 `'big5'`，`'utf-8'` 按 5.3 BOM 规则用 `utf-8-sig` 去 BOM 后 `charset` 标 `'utf-8'`。手动 `forcedCharset` 生效时除编码成功外还需注意 `CHARSET_FORCED` 警告的 `details.charset` 与响应 `charset` 一致（即归一后的实际解码编码名，如 `'gb18030'`）。
2. **`title` 缺失规则**：后端 `<title>` 提取后去首尾空白，若不存在或为空字符串返回 **`null`**（绝不返回空串 `""` 冒充标题）；前端构造 `SourceDocument.title` 与文首 `SourceMeta.title` 时按数据字典优先级回退（`article.title` / `sourceDoc.title` / 首个 `h1` / `fileName` 去扩展名 / `'web2md'`），`SourceMeta.title` 为非空 `string`。
3. **`baseUrl` 规则**：`FetchResponse.baseUrl === FetchResponse.finalUrl`（恒等，重定向后用最终 URL 做相对地址绝对化基准）；`FileParseResponse.baseUrl` 有合法外部 http(s) URL 时为该 URL，无值为 **`""`**（空字符串，绝不返回 `null` 或伪造本机端口地址）；前端 `SourceDocument.baseUrl` 对 URL 来源取 `FetchResponse.baseUrl`、文件来源取 `FileParseResponse.baseUrl`（或空 `""`）、粘贴 HTML 来源取用户填写的合法 http(s) 基准 URL（未填或不合法时为 `""`）。
4. **粘贴 `charset` 统一**：`SourceDocument.charset` 对 `sourceType === 'paste'` 及内置 `sample` **统一固定为 `'utf-8'`**（不标 `'paste'` 自定义字符串，对齐数据字典 `统一标 "utf-8"`）。文件/HTML 导入 `SourceDocument.sourceType` 按实际取 `'html'`/`'mhtml'`/`'zip'`，URL 抓取为 `'url'`。
5. **`ImageSourceRef` 与 `ImageDownloadItem` 的转换映射（前端唯一转换函数 `toImageDownloadItem`）**：`ImageAsset` 内部用 `sourceRef: ImageSourceRef`（`{ type: 'url' / 'data' / 'resource', key: string }`，键名 `key`）+ `originalUrl`；组装 API-4 请求项时显式映射：`clientKey = asset.imageId`；`sourceType = asset.sourceRef.type`；当 `type === 'url'` 时 `url = asset.originalUrl`（非空合法 http(s)，若 `asset.originalUrl` 为空则该项不应提交为 `url` 而应走 `data`/`resource`）、`dataUri = null`、`sourceResourceId = null`；当 `type === 'data'` 时 `dataUri = dataUriStore.get(asset.sourceRef.key)`（旁表取出完整 `data:image/...;base64,...` 字符串，取不到则前端跳过该项提交并保留原引用提示）、`url = null`、`sourceResourceId = null`；当 `type === 'resource'` 时 `sourceResourceId = asset.sourceRef.key`（32 hex `resourceId`）、`url = null`、`dataUri = null`。`baseUrl` 传 `sourceDoc.baseUrl`（`""` 允许），`allowPrivate` 传当次用户勾选值（默认 `false`）。
6. **multipart 提交**：`POST /api/v1/files/parse` 用浏览器原生 `FormData`：`.append('file', file, file.name)`，仅当用户选了非自动编码时 `.append('forcedCharset', normalizedCharset)`；`fetch` 调用**绝不手动设置 `Content-Type` 请求头**（让浏览器自动生成带正确 `boundary` 的 `multipart/form-data; boundary=...`）。后端形参 `file: UploadFile = File(...)`、`forced_charset: str | None = Form(default=None, alias="forcedCharset")`；`UploadFile` 的 `filename` 仅取 basename/扩展名，忽略客户端伪造的 `C:\...` 路径段（安全解析文件名，只用于扩展名与默认标题参考）。0 字节文件后端流式计数发现总字节为 0 立即按 6.5.1 返回 `400 INVALID_PARAMS` + `details.reason='EMPTY_FILE'`（并删除已创建的空临时文件）。

### 6.7 客户端超时、健康探测、取消竞态与图片子批参数表

| 参数名 / 机制 | 冻结数值与规则 | 适用接口 / 场景 | 到期或触发后行为 |
|---|---|---|---|
| 健康检查客户端超时 | **2s**（`AbortSignal.timeout` 或定时器 `abort`） | API-1 `GET /api/v1/health` | 判后端离线（更新 `backendOnline=false`、红点横幅），不弹阻断弹窗 |
| 页面抓取服务端超时与客户端超时 | 服务端 connect ≤5s、总硬 deadline **≤15s**；客户端超时 **18s** | API-2 `POST /fetch` | 服务端优先返回 504 `UPSTREAM_TIMEOUT`；客户端 18s 未响应触发本地 `CLIENT_TIMEOUT`（`requestId`（`string` 或 `null`） 为 `null`）并保留上次结果，提示「抓取超时，已保留上次结果」 |
| 文件解析服务端硬预算与客户端超时 | 服务端目标 P95 ≤2s（≤10MB `.html`）/≤3s 常规、硬预算 **30s**；客户端超时 **35s** | API-3 `POST /files/parse` | 超时中止上传并提示「文件解析超时，请尝试更小的文件或重新保存」，保留上次结果；后端 `finally` 清理未完整批次临时目录 |
| 图片单张超时与单批/客户端超时 | 单张 connect ≤5s、单张总（含一次 Referer 重试）**≤15s**；服务端单批并发默认 **5**（上限 ≤6），批次墙钟 **120s** 硬超时；客户端单批超时 **150s** | API-4 `POST /images/download`（单批 ≤10 项由前端切分） | 单张超时返回 HTTP 200 单项 `UPSTREAM_TIMEOUT`；批次超 120s 未完成项返回 `BATCH_DEADLINE_EXCEEDED`（`status='failed'` 计入 `skipped`）；客户端 150s 未收到子批响应按当前子批失败/取消处理，已完成子批 `ready` 全部保留 |
| 资源字节读取超时 | 服务端流式目标 ≤2s（≤10MB）；客户端拉取存活终检超时 **15s** | API-5 `GET /resources/{resourceId}` | 超时视为本次拉取失败，触发一次重下或在线回退（不无限重试） |
| 后端健康探测节奏 | **页面启动探测 1 次 + 每 5s 周期探测（`document.visibilityState === 'hidden'` 或 `document.hidden === true` 时暂停不发请求）+ 用户点击健康徽标「重新检测」+ URL 抓取/文件解析网络层失败后立即触发一次探测** | 全局 `healthController` | 页面重新可见（`visibilitychange` 回到 visible）时立即补探测一次再恢复 5s 计时；连续探测复用单个进行中请求（并发去重，前一个未结束不并发发第二个）；探测离线后首次转在线显示轻提示「后端已重新连接」并隐藏横幅 |
| 取消与竞态序号守卫（三把独立计数器） | 每类操作维护独立单调递增序号与 `AbortController`：`requestSeq`（URL 抓取/文件解析加载序号）、`computeSeq`（本地转换重算序号，300ms 防抖内只执行最新一次）、`batchSeq`（图片下载任务批次序号） | 全局异步调度 | 每次发起新任务 `seq += 1` 并 `abort()` 上一次未完成的同类 controller（图片下载取消除外，只中止当前批次并保留已提交 `ready` 结果）；响应返回先 `if (seq !== currentSeq) return;` **丢弃过期响应**再写 reducer；加载 `loadDocument` 新文档时也递增 `requestSeq` 与 `batchSeq` 使旧文档回调全部失效 |
| 加载中按钮与防重复提交 | 抓取/文件解析进行中 `isLoading=true`，主按钮变「取消抓取/取消解析」（点击执行 `abort()` 而不发新请求，键盘 Enter 在加载态不重复触发提交或等效忽略） | API-2 / API-3 | 点击取消后 `isLoading=false`、按钮恢复「解析并转换」、提示已取消并保留上次左右栏；满足「防重复提交 + 提供取消」双要求 |
| 图片子批切分与跨子批累计限额 | 前端把去重后候选截取前 200 项（超出提示「共 N 张，本次处理前 200 张，其余 M 张保留在线链接」），按顺序切为 **10 项/子批** 串行调用 API-4；任务级累计 `ready` 字节（含缓存返回 `byteSize`）在发起下一子批前检查 | 本地下载批次调度 | 若 `accumulatedReadyBytes >= 104857600`（100MB = 100×1024×1024 字节）或加上下一子批预估会超任务预算，停止派发后续子批并提示剩余项保留在线链接（PRD/4 节“累计 ≤100MB”任务级硬约束由前端跨子批守卫兑现）；每个子批返回立即合并对应 `clientKey` 的 `ImageAsset` 并 token 级更新 `markdown`（不覆盖手改区：`isDirty` 时按图片 token 精准映射规则处理或延后提示，遵循 P0-9 手改保护） |
| 图片下载取消与重试提示精确文案 | 点击取消：`abort()` 当前子批 controller 并置 `cancelRequested=true` 停止后续子批；已完成子批 `ready` 项保留本地引用，当前子批未完成项保持/恢复原在线 URL | 图片本地下载中取消 | 界面提示**逐字固定文案**：`已取消：成功 X 项已引用本地文件，其余保留在线链接，可点重试继续`（`X` 等于当前 `status === 'ready'` 且未被用户移除的图片数）+「重试继续」按钮（点击只收集未完成/失败子集从断点继续派发子批） |
| 请求层默认请求头 | JSON 请求 `Content-Type: application/json`（仅在有 JSON body 时设置）与 `Accept: application/json`；API-5 存活终检请求传 `{ cache: 'no-store' }` | `api/client.ts` | 不手动伪造 `Host`/`Origin`；不携带 Cookie 凭证（`credentials: 'omit'` 或默认同源不带跨域凭证，后端 `allow_credentials=False` 匹配） |

#### 安全响应头与缓存断言清单（步骤 6/7/8 契约测试逐项断言）

1. 所有 `/api/v1/*` JSON 响应（含 4xx/5xx 错误 JSON）均带 `Cache-Control: no-store`、`X-Content-Type-Options: nosniff`、`Referrer-Policy: no-referrer`、`X-Request-Id`（匹配 `^[A-Za-z0-9-]{8,64}$`）且 `Content-Type` 含 `application/json`；非 2xx JSON 的 `error.requestId === 响应头 X-Request-Id`。
2. API-5 成功响应带 `Content-Type`（2.5 白名单 MIME 或 `application/octet-stream`）、`Content-Length`、`Cache-Control: no-store`、`Content-Disposition: inline; filename="<ASCII>"`、`X-Content-Type-Options: nosniff`；请求带 `If-None-Match` 也**不返回 304**（返回 200 全量字节或 404 过期，保证存活终检读到真实字节）。API-5 失败返回 **JSON `ErrorBody`**（400/404），绝不返回 HTML 错误页或纯文本 404。
3. CORS 响应在非白名单 Origin 请求下**不包含** `Access-Control-Allow-Origin`；在白名单 `http://127.0.0.1:5180` 下精确回显该 Origin（绝不 `*`），`Access-Control-Allow-Credentials` 不为 `true`；预检允许 `GET, POST, OPTIONS`，暴露 `X-Request-Id`。
4. 静态 `index.html` 带 `Cache-Control: no-cache`（确保刷新拿新入口引用新哈希资源）；带哈希 `/assets/*` 带 `Cache-Control: public, max-age=31536000, immutable`；主文档不设 restrictive `img-src` HTTP CSP（防 `srcdoc` 继承拦截原网页图片），防护依赖沙箱 iframe、srcdoc CSP meta、DOMPurify 与 React 转义（2.5 既定取舍不变）。

### 6.8 旧消费者兼容性、上游散文勘误统一与未变更声明

#### 6.8.1 旧消费者兼容性评估结论（按 `2-tech-arch-rules.md`「旧消费者兼容性」）

- 本项目前后端同仓库内部联发、无外部第三方调用方、无历史独立客户端、后端无数据库持久化（会话与临时资源均在内存/TTL 临时盘，重启即清）、前端文档选择器从不写入 `localStorage`。**因此不存在需要保留的旧字段格式或旧错误码兼容包袱**，按实际影响回归即可。
- 唯一需防的场景是「浏览器仍开着旧版本页面、后端已重启为新版本」：前端每次响应经 `zod` 边界解析 + `HealthResponse.apiVersion === 'v1'` 核对；若解析失败或版本不符，统一提示精确文案「后端响应格式异常或与当前页面版本不一致，请刷新页面重试」（或健康接口主版本不符时提示「后端主版本与当前页面不一致，请刷新页面」），保留上次结果并引导用户刷新，不静默吞错、不做双格式妥协转换层。
- 前端本地偏好键固定为 `web2md:prefs:v1`（详见 `design-spec.md` 第 8 章 `PrefsSchema` 白黑名单）：含黑名单键或类型不符时 `.strict()` 校验失败自动删键回默认安全配置，因此本版 `ConversionSettings` 字段表也无需迁移旧存储数据。

#### 6.8.2 上游散文/图示与字面值不一致的统一执行口径（只在本节与 `design-spec.md` 说明，不改第 1～5 节与数据字典原文）

| 编号 | 上游位置与原文表述 | 5B 统一执行口径（实现唯一依据） | 是否改动原行 |
|---|---|---|---|
| 1 | 本文档 5.4 第 1、3 条散文写 `sourceRef={ type: "resource", ref: ... }`、`{ type: "data", ref: 内部旁表键 }`（属性名 `ref`） | `ImageAsset.sourceRef` 的 TS 类型 `ImageSourceRef` 键名统一为 **`key`**，精确结构 `{ type: 'url' 或 'data' 或 'resource', key: string }`（与数据字典 `ImageAsset.sourceRef` 第 6 列及 `T-006` 完全一致）。5.4 散文中的 `ref` 仅为早期简写示意，**实现一律用 `key`，禁止用 `ref`**。另注意 `sourceRef` 是前端内部模型字段；调用 API-4 时按 6.6 第 5 条映射为 `sourceType`/`url`/`dataUri`/`sourceResourceId` 发送，不把 `sourceRef` 对象塞进 HTTP JSON | 否（保留第 5.4 节原文不动） |
| 2 | `tech-arch.md` 8.1 mermaid 类图 `ConversionResult` 只画出 8 个字段（漏 `warnings`）；7.3 第 5 点散文写 `pendingPointCommit`（同节状态机列表写 `pendingPointDraft`） | `ConversionResult` 字段以数据字典为唯一权威共 **9 个字段**（含 `warnings: QualityWarning[]`）；`manualBackup`（`string` 或 `null`） 属于 `SessionState` 顶层而非 `result` 内（详见 `design-spec.md` 第 8 章）。点选暂存草稿字段名统一为 **`pendingPointDraft`**（不用 `pendingPointCommit`） | 否（`tech-arch.md` 本轮不改，交叉说明冻结） |
| 3 | 本文档 5.4 资源属性说明 L303 写 `byteSize`「非负字节数」；`T-005` 任务卡 L156 提示「若未配置可在 CORS 补 `expose_headers`」 | `EmbeddedResource.byteSize` 与 `TempResourceRecord.byteSize` 因空文件不登记而恒为 **`1..10485760` 正整数**（数据字典权威），前端 `zod` 按 `min(1)` 校验。CORS `expose_headers=["X-Request-Id"]` 在 2.3 节**已经配置**，无需新增 CORS 改动 | 否（保留 5.4 与任务卡原文，在此统一口径） |
| 4 | `PRD` P0-5 用例 7 文本与 `tech-arch.md` 17.2 记录的说明（上游历史提示） | 属于已验收 PRD v0.7 历史冻结文本笔误记录，`tech-arch.md` 17.2 已登记勘误，不影响本节 HTTP API 字段；本节不改 PRD 任何字符 | 否（仅说明，不重复变更） |

#### 6.8.3 未变更硬边界声明（供自动核对与验收复核）

- 未修改 `/api/v1` 路径前缀、HTTP 方法与五个接口 URL、无登录鉴权、`allowPrivate` 单次有效且默认 `false` 的授权模型（链路本地/未指定/组播恒拒）。
- 未修改 camelCase 线上键名与 `to_camel`/`alias_generator`/`serialize_by_alias=True` 映射规则、成功响应不套 `data` 包装层、图片批量部分失败返回 HTTP 200 的规则。
- 未修改统一错误体 `{error:{code,message,details,requestId}}` 结构；封闭业务错误码集合保持 **35 个 code**（28 个整体表主码 + 7 个图片单项补充码，`INVALID_PARAMS` 空文件用 `details.reason='EMPTY_FILE'` 区分而不新增 `EMPTY_FILE` 错误码）。
- 未修改数据字典 **166 行**字段与含义、第 1～5 节全部规则与表格字符；未修改冻结 `prd.md`（SHA256 保持不变）。本节第 6 节已随 `M1-5B-r2` 于 2026-12-25 经用户验收通过正式生效（与第 1～5 节及数据字典共同构成现行 v1.2 已生效契约）。
- 请求/响应方向速记（单行汇总便于检索）：后端请求 `extra="forbid"`（严格拒绝未知键，422 `INVALID_PARAMS`）；前端 HTTP 响应 `zod` 默认 `strip`（剥离未知响应键、禁加 `.strict()`，已知字段严格校验，失败提示「后端响应格式异常或与当前页面版本不一致，请刷新页面重试」）；`ErrorBody.error.requestId` 为必填非空 `string`（与 `X-Request-Id` 一致），前端 `ApiError.requestId` 类型为 `requestId: string | null`（网络失败、主动取消、客户端超时时为 `null`）。
