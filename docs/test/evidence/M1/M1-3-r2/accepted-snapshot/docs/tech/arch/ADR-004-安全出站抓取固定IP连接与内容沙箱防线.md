# ADR-004 安全出站抓取固定 IP 连接与内容沙箱防线

- **编号**：ADR-004
- **标题**：安全出站抓取（固定 IP + SNI + 手动重定向）、沙箱预览/标记策略与内容消毒防线
- **状态**：已接受
- **日期**：2026-12-24
- **验收生效**：已于 2026-12-24 14:04（UTC+8）经用户明确验收通过（原话“验收通过，确认四项推荐”），状态由提议转为已接受；对应验收记录 [M1-3-r2](../../plan/project-progress.md#m1-3-r2)
- **关联**：PRD v0.7（[prd.md](../../prd/prd.md) NFR 3.2、P0-1、P0-6、P0-9、P0-10 沙箱红线、7.1 代理约束）；[技术架构](../tech-arch.md)；[API 契约](../api-contract.md)；[ADR-003](ADR-003-本地交付运行形态与端口约定.md)；验收记录 [M1-3-r2](../../plan/project-progress.md#m1-3-r2)（已验收通过）
- **经验依据**：全局经验库 EXP-20261210-1715-001（SSRF 固定已验证 IP 连接、防 DNS rebinding）；本轮步骤 3 真实 Chrome 与 httpx/httpcore 源码级实测

## 背景

1. 本工具核心能力是把外部 URL 抓取为 HTML、把网页里的图片批量下载到本地并预览网页 HTML。这使后端天然成为潜在的 SSRF 代理（探测本机/内网/云元数据、重定向绕过、DNS rebinding 把已校验域名二次解析到内网），使前端预览天然面临 XSS（`<script>`、`on*` 属性、危险 `javascript:` URL、恶意 SVG、表单/弹窗/顶层跳转）。
2. Python 3.13 调整了 `ipaddress` 部分保留地址属性语义（例如实测 `::1` 的 `is_reserved=True`），若代码按“先判 `is_private`/`is_reserved` 再判 loopback”或只依赖 `ip.is_private` 判断，会造成误判；十进制 `2130706433`、十六进制 `0x7f000001`、短写 `127.1` 等非标准 IP 字面量可被 socket/URL 解析为回环地址。
3. PRD 同时要求两条看似冲突的约束：
   - 任何状态严禁 `allow-scripts` 与 `allow-same-origin` 并存，非点选默认 `sandbox=""`（opaque origin 最高隔离）；
   - P0-6 要求关闭“仅看转换范围”查看完整原网页时默认叠加浅灰去噪标记（需父页面用 `removedRegions` 按 `uid` 在预览 DOM 上定位并画覆盖层）。
   步骤 3 在真实 Chrome 实测：`sandbox=""` 时 `iframe.contentDocument` 返回 `null`（不抛异常），访问 `iframe.contentWindow.document` 抛 `SecurityError`，父页面无法绘制 DOM 对齐的覆盖标记。
4. `httpx`/`httpcore` 的代理环境变量、keep-alive 连接池复用、自定义 `network_backend` 异常类型，都会影响 SSRF 防线的真实有效性；步骤 3 必须做源码级验证并固化进 ADR，不能只写“已做 SSRF 校验”的口号。

## 决策

### 1. 出站网络与 SSRF 防线（页面抓取、图片下载、单 HTML 内嵌代取完全共用同一实现）

1. **URL 预检（解析与连接前）**：
   - 仅允许 `http`/`https`；显式拒绝含 `userinfo`（用户名/密码 `@` 段）的 URL（返回 `INVALID_URL`），既防凭证混淆绕过也防把用户输入的凭证发往目标站；
   - 拒绝前导零等畸形 IP host（`0177.0.0.1` 由 `httpx.URL` 解析抛 `httpx.InvalidURL`，捕获映射 `400 INVALID_URL`）；
   - 十进制整数、十六进制、`127.1` 短写等能解析为 IP 的字面量，经系统 `getaddrinfo`（在线程池执行 `loop.run_in_executor`，避免阻塞事件循环）解析出实际 IP 列表后按 IP 策略判定；若 DNS 解析失败（`socket.gaierror`）在**建立任何 TCP 连接前**抛出并映射 `502 DNS_RESOLVE_FAILED`（spike 实测拦截类地址零 TCP SYN 到达目标监听端口）。
2. **fail-closed 显式 CIDR/属性 IP 判定（不信单一 `is_private`/`is_reserved` 标志）**：
   - IPv4-mapped IPv6（`ip.ipv4_mapped is not None`）先解包为 IPv4；
   - **第一优先级恒拒清单**：链路本地 `169.254.0.0/16`、`fe80::/10`（含云元数据 `169.254.169.254`，**即使 `allowPrivate=true` 也拒**）、未指定地址 `0.0.0.0`、`::`、组播（`ip.is_multicast`）、广播/非法地址，以及 `not ip.is_global` 且不属于下述显式授权网段的任何其他特殊地址；
   - **显式授权网段**（仅当 `allowPrivate=true` 放行）：环回 `127.0.0.0/8`、`::1/128`（因 `::1` 在 Python 3.13 `is_reserved=True`，必须先按显式网段匹配环回，不能先按 `is_reserved` 一刀切），私网 `10.0.0.0/8`、`172.16.0.0/12`、`192.168.0.0/16`、`fc00::/7`，以及 CGNAT `100.64.0.0/10`；
   - 其余地址必须满足 `ip.is_global` 为 `True` 且不属于上述恒拒类别才放行。域名 DNS 返回多个 A/AAAA 地址时：解析出**全部** IP 并逐一判定，只从通过策略的 IP 中按解析顺序尝试连接；若全部 IP 都违反策略则报 `SSRF_BLOCKED`（不挑违规 IP 连接，也不因第一条公网 IP 通过就忽略后续可能连到的内网 IP——连接阶段固定使用已验证通过的 IP 集合）。
3. **固定已验证 IP 的 TCP 连接（防 DNS rebinding）与 SNI/Host 保留**：
   - 子类化 `httpx.AsyncHTTPTransport`（构造时 `trust_env=False`），将其内部连接池 `self._pool` 替换为公开构造函数创建的 `httpcore.AsyncConnectionPool(ssl_context=..., max_connections=..., http1=True, http2=False, network_backend=PinnedIpNetworkBackend(AnyIOBackend(), allow_private, ...))`；
   - `PinnedIpNetworkBackend.connect_tcp(host, port, ...)` 不直接拿 `host` 交给底层 socket 做二次 DNS 解析，而是忽略传入 `host` 字符串中的未验证名称（仅当 `host` 本身是 IP 字面量且已通过策略时可作为候选），使用本次请求预检阶段已验证通过的 IP 列表逐个调用 `anyio` 后端 `connect_tcp(已验证IP字符串, port)` 建立真实 socket；
   - `httpcore` 1.0.9 连接流程保证：`connect_tcp` 只收地址连接参数，随后的 `start_tls` 的 `server_hostname` 取 `extensions.sni_hostname` 或原 `origin.host`，HTTP/1.1 请求 `Host` 头由原请求 URL 生成。已用自签 CA 实测：`https://fake-tls.example` 连接到 `127.0.0.1` 返回 200，服务端收到 TLS SNI 为 `fake-tls.example` 且证书域名校验通过、HTTP `Host` 头为 `fake-tls.example:18232`（原域名、原端口保持不变）；
   - **异常包装**：在 `PinnedIpNetworkBackend` 内必须把底层抛出的 `OSError`/`socket.gaierror`/`ValueError` 捕获并转换为 `httpcore.ConnectError`（附带机器可读前缀，如 `SSRF_BLOCKED:<category>`、`DNS_FAILED:<reason>`）或 `httpcore.ConnectTimeout`——`httpx` 不会自动包装自定义 `network_backend` 抛出的原生 `socket.gaierror`；服务层再将 `httpcore` 异常与 `httpx` 异常按前缀/类型映射到契约错误码（`SSRF_BLOCKED` / `REDIRECT_SSRF_BLOCKED` / `DNS_RESOLVE_FAILED` / `UPSTREAM_CONNECT_FAILED` / `UPSTREAM_TIMEOUT`）。
   - **私有属性使用边界声明**：替换 `transport._pool` 属对 `httpx` 内部字段的使用（已验证 `httpx 0.29.0` + `httpcore 1.0.9` 有效），属已知脆弱点，必须以**精确锁版本 + 5D 固定 IP/SNI 回归测试**控制，禁止未重测直接升级 `httpx`/`httpcore`（重评条件见下）。
4. **独立客户端生命周期与手动重定向**：
   - 每次 `/fetch` 请求、每个图片下载子批各创建独立 `async with httpx.AsyncClient(transport=..., trust_env=False, follow_redirects=False, timeout=...) as client:`，用完立即关闭连接池——杜绝跨请求 keep-alive 复用把 `allowPrivate=true` 建立的 socket 串给 `allowPrivate=false` 请求，或在 `allowPrivate=true` 批次内沿用已连接到内网的池连接绕过新目标校验（每次新 `url` 仍独立解析与连接，且池内连接按 `origin` 键隔离，总风险由独立 client + 固定 IP 双重消除）；
   - `follow_redirects=False` 手动循环 ≤5 跳（仅 `301/302/303/307/308`）：每跳重新执行 URL 预检 + DNS + IP 策略 + 固定 IP 连接，`allowPrivate` 对整条链一致；跳内网未授权返回 `REDIRECT_SSRF_BLOCKED`（图片单项返回 `SSRF_BLOCKED` 且 `details.redirected=true`）；
   - 总 deadline 用 `anyio.fail_after(15.0)`（图片单张含重试用 `anyio.fail_after(15.0)`）包住整次请求，内层连接 connect timeout 5s，流式读取按 256KB 块累计字节（HTML ≤10MB，单张图片 ≤10MB）超限即关流中止；不发送用户 Cookie。
5. **企业受信代理边界（`W2M_TRUSTED_PROXY_URL`）**：
   - 默认空字符串，此时强制直连并禁用环境代理（`trust_env=False`，即使系统设了 `HTTP_PROXY`/`HTTPS_PROXY` 也忽略）；
   - 仅当部署者通过环境变量显式配置 `W2M_TRUSTED_PROXY_URL` 时启用：请求发给代理，DNS 解析与出网连接由代理服务器完成。此模式下本进程无法固定最终目标 IP（代理代解析），因此：① 仍在本地做 URL 协议、userinfo 拒绝、若 host 为 IP 字面量的 IP 策略预检；② 启动日志与界面帮助明确提示“当前已启用受信代理模式，域名解析与出口由代理执行，内网目标拦截仍依赖 URL 预检与代理侧策略”；③ 内网开关默认仍关闭；④ 若代理 URL 含凭证，绝不写入日志或返回前端；⑤ 推荐需要严格内网隔离的用户优先用浏览器另存文件导入。
6. **图片下载特有安全防线**：
   - 防盗链：桌面 UA，首次不带 `Referer`；HTTP 403 且 `baseUrl` 为合法 http(s) 时以 `Referer: baseUrl` 重试 1 次（重定向同样逐跳校验）；
   - 落盘文件名完全由服务端按魔数生成（`img-NNN-哈希8位.<真实扩展>`），不用 URL 路径段/查询参数/远端 `Content-Disposition` 文件名；HTTP 200 但魔数为 HTML/文本立即判 `NON_IMAGE_CONTENT` 失败并删除临时文件；
   - **SVG fail-closed**：SVG 必须 ≤2MB，含 `<!doctype`/`<!entity`/`<script`/`javascript:`/`<foreignobject`（小写子串预筛）或用 `defusedxml`（`forbid_dtd=True`）解析失败即整体拒绝；解析通过后校验元素标签白名单（`svg,g,path,circle,ellipse,rect,line,polyline,polygon,text,tspan,defs,use,linearGradient,radialGradient,stop`）与属性白名单（无 `on*`、`style` 中危险 `url()` 外链/`expression`、`href`/`xlink:href` 仅允许 `#` 开头的内部片段引用），通过后重新序列化为干净 XML 字节再保存为 `.svg`；不做“清洗后保留外链”的宽放行。

### 2. 内容渲染、预览沙箱与 XSS 防线

1. **三层 HTML 渲染场景严格隔离**：
   - **场景 A：左栏“仅看转换范围”预览（非点选模式，默认状态）**：展示送入 Turndown 的转换源 DOM，不需要父页面读取内部 DOM 做覆盖标记 -> 使用 `sandbox=""`（opaque origin，无 `allow-same-origin`、无 `allow-scripts`）+ `srcdoc` `<head>` 注入 CSP `<meta http-equiv="Content-Security-Policy" content="script-src 'none'; object-src 'none'">` + `<base href>`（仅 `baseUrl` 非空时注入合法 http(s) `<base>`；包内资源预览地址先替换为绝对 `previewUrl`）+ **预览文档全部 `<a>` 移除 `href` 并转存 `data-preview-href`/`title`**（I1 整改，见第 4 点）。父页面代码**不得**假定 `contentDocument` 非空（`sandbox=""` 下恒为 `null`，不抛错，也禁止在该场景编写向 `contentDocument` 挂监听的逻辑）。
   - **场景 B：点选模式（点选正文或点选排除）或“完整原网页 + 标记已去噪区域开启”**：需要父页面读取内部 DOM（事件委托命中节点/计算坐标/按 `uid` 叠加覆盖层）-> 使用 **`sandbox="allow-same-origin"`（永不加 `allow-scripts`）** + `srcdoc` 同样注入 CSP `<meta>` `script-src 'none'; object-src 'none'`。这是相对 PRD“非点选默认 `sandbox=""`”字面文本的**最小必要细化**（非点选查看完整原网页且开启默认去噪标记时若用 `sandbox=""`，`contentDocument=null` 将无法实现 P0-6 验收 5 的标记叠加），作为「请用户判断」第 3 项提请验收确认。任何状态下组件代码层断言 `sandbox` 字符串**绝不同时包含 `allow-scripts` 与 `allow-same-origin`**（可用 `assertSafeSandbox(tokens)` 单元测试覆盖全部 UI 状态组合）。
   - **沙箱属性切换必须销毁重建 `<iframe>`**：通过 React `key={sandboxKey}` 或显式卸载旧节点创建新 `<iframe>` 实现，**禁止原地修改已有 iframe 的 `sandbox` 属性**（浏览器规范中修改已加载 iframe 的 `sandbox` 属性不会立即改变当前已加载文档的沙箱权限集，须导航/重载后才生效，原地改属性会造成旧文档权限残留）。切换沙箱或重新加载 `srcdoc` 前，先移除父页面在旧 `contentDocument` 上绑定的所有事件监听（若可读）与覆盖节点引用。
   - **交互事件与链接防自导航双层机制（I1 整改）**：① **结构层（场景 A 与 B 全部适用）**：所有左栏预览专用 `srcdoc` 中的 `<a>` 已在序列化前移除 `href`/`target`/`ping`/`download`（原地址仅放非导航属性 `data-preview-href` 与悬停 `title`），并移除所有 `<script>`、`on*`、`meta[http-equiv]`（含 meta refresh）——因此即使 `sandbox=""` 父页面完全无法读取内部 DOM，用户点击链接文字也不会触发 iframe 自导航（原稿声称“所有沙箱预览统一由父页面拦截 `<a>` 点击”在 `sandbox=""` 下不可实现，已实测无监听时禁脚本沙箱链接自导航 `load` 次数 1→2、而 `sandbox=""` 的 `contentDocument` 为 `null` 挂不上监听）。② **父页面监听层（仅场景 B 可读沙箱启用）**：父页面在 iframe `load` 事件后获取 `doc = iframe.contentDocument`（判空保护），用**捕获阶段**监听 `click`（点选激活时把点击候选交点选逻辑并 `e.preventDefault(); e.stopPropagation()`）与 `submit`（`preventDefault`）、`mouseover`/`mousemove`（悬停高亮）；`keydown`（`Escape` 退出、`ArrowUp`/`ArrowDown` 调粒度）绑定在父窗口捕获阶段并在点选激活时 `preventDefault` 防页面滚动；点选覆盖层绘制在父页面覆盖层中（不修改被测节点样式）。退出点选、切视图、关闭标记或切换 `key` 重建 iframe 前完整执行 `cleanups` 移除监听器与覆盖层。
2. **流水线离屏计算样式沙箱（不可见 iframe）**：
   - 独立于左栏可见预览 iframe 的另一个**不可见离屏 iframe**，固定 `style` 为 `position:fixed; left:-10000px; top:0; width:1280px; height:800px; border:0; visibility:hidden; pointer-events:none;`（`visibility:hidden` 仍保留布局与计算样式，spike 已实测 `getComputedStyle` 与 `getBoundingClientRect` 正常；不用 `display:none` 否则子元素尺寸为 0），`sandbox="allow-same-origin"`（无 `allow-scripts`）+ `srcdoc` CSP meta `script-src 'none'; object-src 'none'`；
`workDoc`（Step 0 已注入 `<base>` 与 `uid`）**只通过 `srcdoc` 赋值挂载一次**，等待 `load` 完成后 Step 2–7 全部 DOM 修改**在该 `iframe.contentDocument` 原树上原地执行**（严禁中途重设 `srcdoc`）；`getComputedStyle`/`getBoundingClientRect` 统一通过 `StyleProbe` 快照接口批量先读后写（禁止散落在各 Step 直接调用实时 DOM 测量）；Step 7 结束后销毁离屏 iframe（含异常 `finally` 兜底）。外部 CSS 不可达时退化为内联样式与长正文保护，不因样式缺失额外误删长正文段落。
3. **右栏 Markdown 渲染预览与导出单 HTML 消毒**：
   - 先剥离文首 YAML Frontmatter（用 `yaml.parse` 解析提取属性对象，正文剩余部分交 `markdown-it({ html: true, linkify: true })` 渲染）；
   - 先经 `DOMParser` 预删非 `checkbox` 的 `<input>`（S4 整改，不在 hook 内直接删节点干扰遍历），渲染结果 HTML 字符串再过 **DOMPurify 3.5.2**：配置 `USE_PROFILES: { html: true }`、`FORBID_TAGS: ['style', 'form', 'button', 'textarea', 'select', 'object', 'embed', 'script', 'iframe']`，hook 仅对 `<input>` 强制 `type="checkbox"` 且 `disabled`，剥离 `javascript:`/`vbscript:`/`data:text/html` 链接；**右栏预览与左栏一致使用独立 `<iframe sandbox="">`（无 `allow-scripts`、无 `allow-same-origin`）承载“消毒后 HTML + 内联排版 CSS”的 `srcdoc`**（主页面 React 全局零 `dangerouslySetInnerHTML`），导出单 HTML 复用同一份消毒 HTML 与同一内联 CSS。
   - 任务列表渲染用自写 20 行 `markdown-it` core rule 将列表项开头的 `[ ]`/`[x]` 转为 `<input type="checkbox" disabled>`，**不引入**陈旧第三方 `markdown-it-task-lists` 包。
   - **导出单 `.html`**：复用同一份消毒后 HTML + 应用内置固定内联 CSS 字符串 + 净化后的 `<title>`（转义 `& < > " '`），不含任何 `<script>`、无 `on*` 属性、无外链样式表；按第 4 节（`api-contract.md` 4）图片内嵌与在线回退规则处理图片后输出完整 `<!DOCTYPE html><html lang="zh-CN">...`。
4. **链接协议白名单与预览去导航区分（I1 整改）**：**送入 Turndown 的转换源**（Step 7）链接协议白名单为 `http:`、`https:`、`mailto:`；`href="#"` 或空跳转链接按 `removeEmptyLinks` 规则剥标签保留文字；`javascript:`/`vbscript:`/`data:text/html` 一律剥 `<a>` 标签保留内部文本；`baseUrl` 为空时相对链接不拼接任何本机源而是剥为纯文本（防死链与 localhost 污染），`img[src]` 统一用 `getAttribute` 读取原始属性而非 IDL `.src`。**左栏预览专用 `srcdoc`** 与转换源不同：为防 `sandbox=""` 下不可控自导航，预览中所有 `<a>` 的 `href` 一律移除并转存 `data-preview-href`/`title`（仅作展示与悬停查看，不可导航）。`<img>` 的 `src` 仅允许 `http(s):`、安全位图 `data:image/...` 及受控资源预览地址，非图协议移除 `src` 属性。
5. **后端安全头与日志脱敏**：所有响应 `X-Content-Type-Options: nosniff`、`Referrer-Policy: no-referrer`；CORS 精确白名单 `http://127.0.0.1:5180`、无凭证、非 `*`；主页不设 restrictive `img-src` HTTP CSP 头以免被 `srcdoc` 继承误拦网页在线图片（理由见 `api-contract.md` 2.5）。日志仅记录 `scheme://host/path`（path 过长截断）或 URL 哈希、状态码、字节数、耗时、`requestId` 与错误码，绝不记录 query 字符串、网页正文、图片 Base64 或代理 URL 凭证。

## 适用范围

- 后端全部出站 HTTP 客户端构造与抓取/下载/代取流程；后端文件解包与 SVG/XML 安全处理；前端左栏预览、离屏计算样式 iframe、点选交互层、右栏渲染预览与单 HTML 导出的全部不可信内容处理路径。
- 后续任何新增的外部内容入口（例如 P1 若引入新的网页来源）必须复用同一出站安全客户端与同一消毒/沙箱防线，不得另写简化版下载通道。

## 后果

### 正面影响

- **SSRF 多层闭环可实测**：协议/userinfo 预检 → DNS 解析全部 IP → fail-closed IP 清单（Python 3.13 `is_reserved` 语义变化不受影响，链路本地恒拒，IPv4-mapped 解包）→ `connect_tcp` 固定已验证 IP（保留 SNI 与 Host）→ 每请求独立 `AsyncClient` 关闭防池串线 → ≤5 跳手动重定向逐跳校验与总 deadline 15s → 缓存复用前重查当次策略。每一层均有 spike 或 pytest 可执行断言。
- **脚本执行面纵深防御**：即使网页带混淆 JS、恶意 SVG、iframe 嵌套或 XSS payload，左栏沙箱（永不 `allow-scripts`）+ srcdoc CSP `script-src 'none'` 与右栏 DOMPurify 双层拦截；导出单 HTML 无脚本可执行。
- **沙箱隔离与功能兼得**：无需读 DOM 的场景使用 `sandbox=""` 最严隔离；需要覆盖标记/点选的场景用 `allow-same-origin`（无 `allow-scripts`）并由 React `key` 强制重建 iframe，避免权限状态残留。

### 负面影响与代价

- **沙箱细化偏离 PRD 字面默认值（待确认项）**：完整原网页 + 标记开启时使用 `sandbox="allow-same-origin"`（仍禁脚本）而非 `sandbox=""`。风险点在于：同源策略下若沙箱内文档与主页面同源（`srcdoc` 在 `allow-same-origin` 下继承父页面 Origin！），虽然脚本被禁不能主动访问父页面，但父页面可以访问 `iframe.contentDocument`——这本来就是父页面自己注入的事件监听器所需；必须防止的反向风险是：**子文档里没有脚本**（`allow-scripts` 禁脚本 + CSP meta `script-src 'none'` 双保险），所以子文档即使 origin 同源也无法执行代码去操作 `parent` DOM 或读取父页面 `localStorage`。残余风险：① 若 CSP meta 因 HTML 注入顺序被绕过（攻击者把 `</head>` 提前闭合使 CSP meta 落到 `<head>` 外失效）——**必须先用 DOM 解析器构造 `srcdoc` 并把 CSP `<meta>` 插入解析后 `<head>` 的第一个子节点位置再序列化，且强制移除原 HTML 已有的任何 `<meta http-equiv="Content-Security-Policy">` 防攻击者自带宽松 CSP 覆盖/混淆**（注意：多个 CSP meta 策略是**交集收紧**而非覆盖，但攻击者提前闭合标签会让浏览器把 meta 当普通文本丢弃，故必须在序列化前用 DOM API 插入 `<head>` 首位并序列化输出，不用正则拼字符串！）；② 表单提交/链接导航在 `allow-same-origin` 下若未被沙箱令牌拦截（沙箱默认无 `allow-forms`/`allow-top-navigation`/`allow-popups`，所以表单与弹窗与顶层跳转仍被沙箱禁止；iframe 内部自身跳转到外站 URL 导航虽然未被禁止——点击链接若未拦截会导致 iframe 内部跳走，父页面捕获阶段 `click` `preventDefault()` 已拦截，同时 CSP meta 可加 `navigate-to` 兼容性不一，主要靠事件拦截 + 沙箱禁止顶层跳转）。在点选/标记场景加严格 CSP meta 与捕获阶段拦截后残余风险可控，但必须如实向用户说明并请求确认。
- **跨域 CSS 与图片网络请求**：左栏预览开启完整原网页时，浏览器会按原网页 `<link>`/`<img>` 请求在线 CSS 与图片（用户浏览目标网页的本来行为，但会暴露用户本机 IP 给原网页引用的第三方资源服务器，且 Referer 默认已由主页 `Referrer-Policy: no-referrer` 抑制）。在 `sandbox="allow-same-origin"` 下子资源加载失败不影响安全。若用户注重完全不外联，可切“仅看转换范围”或原始全文去图片预览（属可选体验优化，非 P0 阻断）。
- **对 `httpx`/`httpcore` 内部 `_pool` 属性与连接时序有耦合**：升级 `httpx`/`httpcore` 需重跑固定 IP/SNI/重定向回归测试；通过 `uv.lock` 精确锁定和契约测试门禁控制。

## 替代方案与代价

| 替代方案 | 代价 / 风险 | 结论 |
|----------|-------------|------|
| 用 `ip.is_private` / `ip.is_reserved` 简单判断内网 | Python 3.13 `::1` `is_reserved` 行为陷阱；CGNAT `100.64.0.0/10`、八进制/十进制绕过、多 IP 回退绕过 | 排除，用显式 CIDR 集合 + `ipv4_mapped` 解包 + 连接时固定 IP |
| 用 `httpx` 自动重定向 `follow_redirects=True` | 无法在每一跳 TCP 连接前插入自定义 IP 策略校验（事件钩子 `response` 在收到响应头后才触发，此时目标跳连接已建立，SSRF 已发生） | 排除，必须 `follow_redirects=False` 手动逐跳校验 |
| 只用 `resolve` 预检一次 DNS 后把域名交给 `httpx` 正常连接 | 典型 DNS rebinding TOCTOU：预检返回公网 IP，真正连接时攻击者 DNS 返回 `127.0.0.1` | 排除，必须固定已验证 IP 连接 |
| 全局共享一个长生命周期 `httpx.AsyncClient` | keep-alive 池连接跨不同 `allowPrivate` 请求复用，且连接池内固定 IP 与域名映射管理复杂 | 排除，按请求/子批独立 `AsyncClient` |
| 沙箱原地改 `sandbox` 属性切换模式 | 当前已加载文档权限集不立即变更，旧权限残留 | 排除，React `key` 销毁重建 `<iframe>` |
| 用 `iframe` 加载后端代理的网页 URL 替代 `srcdoc` | 子资源跨源相对路径复杂、多一跳后端带宽、同源 Cookie 风险 | 排除，预览用 `srcdoc` + 预绑定受控资源 URL |

## 验证方式

1. **步骤 3 已执行的真实证据**（脚本与日志位于系统临时目录 `$env:TEMP\w2m-arch-spike\server\` 与 `$env:TEMP\w2m-spike-backend-run.log`）：
   - `spike_backend.py` 直接运行退出码 0，输出 `ALL 51 BACKEND SPIKE CHECKS PASSED`（`PASS=51`、`FAIL=0`），覆盖：IP 策略各 CIDR/恒拒项、`allowPrivate` 双向开关、`169.254.169.254` 恒拒、IPv4-mapped `::1` 回环、DNS 解析真实 socket 行为、十进制/十六进制/短写 host、userinfo、`0177.0.0.1`、禁协议、重定向 >5 跳与跳内网拦截（含零 TCP 连接到达断言）、固定 IP 连接保留 SNI `fake-tls.example` 与 Host 自签 HTTPS 200、编码嗅探（BOM/meta/GBK 无声明回退 `gb18030`/手动指定）、MHTML（quoted-printable/base64、`cid:`/`Content-Location` 索引）、ZIP（Zip Slip/伪造 `file_size`/真实超 50MB 流式中止/符号链接/加密/无 HTML 条目）、图片魔数与假 HTML 拒绝、SVG fail-closed、上传与统一 422/404 JSON 错误体、SPA fallback 与 `/api` JSON 404。
   - 真实 Chrome（Chrome DevTools MCP `evaluate_script` 实测）：`sandbox="allow-same-origin"`（无 `allow-scripts`）+ CSP meta `script-src 'none'` 下内部脚本未执行、`contentDocument` 可读、`innerWidth=1280`、`innerHeight=800`；保留 `<style>` 时 `.mobile-copy` 计算样式 `display:none`、`.side-float` 为 `position:fixed, height:60px, bottom:0px`，提前删 `<style>` 后 `.mobile-copy` 立即变 `display:block`；2 万个元素批量 `getComputedStyle` 仅 30ms；`sandbox=""` 下脚本同样被拦截、`contentDocument === null`（不抛错）、`contentWindow.document` 抛 `SecurityError`。
2. **后续实现与测试阶段（5C/5D/6/8 必跑）**：
   - 后端 Pytest 安全套件把 51 项 spike 断言迁移为 `server/tests/` 正式测试（用 `httpx.ASGITransport` + 本机动态回环测试服务器 + fake DNS resolver 注入，覆盖 PRD 3.2 列出的环回 IPv4/IPv6、私网、十进制/十六进制 IP、DNS 多结果含私网、重定向到内网、`file://` 等，同时跑页面 URL 与图片 URL 两条入口；测试 `HTTP_PROXY` 环境变量设为蜜罐地址验证 `trust_env=False` 不连接代理）。
   - 固定 IP/SNI 升级回归：任何 `httpx` 或 `httpcore` 版本变化（含 lock 自动升级传递版本）必须重跑自签 CA 的 SNI/Host 保留测试、keep-alive 跨 `allowPrivate` 隔离测试与 `network_backend` 异常映射测试。
   - 前端 Vitest 沙箱属性属性测试（property test）：遍历 `pointSelectMode × onlyInScope × markRemoved` 全部布尔组合，断言生成的 `<iframe>` `sandbox` 属性字符串从不包含 `allow-scripts`，且从不同时包含 `allow-same-origin` 与 `allow-scripts`；断言需要 DOM 标记/点选时必有 `allow-same-origin` 与 srcdoc CSP meta（用 DOM API 解析序列化结果，`<meta http-equiv>` 位于 `<head>` 首位）；切换组合时 React `key` 变化导致旧 iframe DOM 节点被移除替换。
   - **预览去 `href` 防自导航专项验证（I1 整改已执行实测）**：本轮已先在真实 Chrome 验证对照组——无父监听时禁脚本沙箱内激活 `<a href>` 使 iframe 自导航（`load` 1→2，`navigatedAwayFromSrcdoc=true`），父页面捕获监听 `preventDefault` 可阻止（`load` 保持 1）；再于独立浏览器上下文（`isolatedContext`，隔离无痕环境）中挂载按修复规则去 `href` 后的 `sandbox=""` `srcdoc` 预览，通过 MCP `press_key` 发送真实键盘 `Enter`/`Tab`/`Enter` 激活尝试：实测 `load` 计数恒为 **1**（`navigatedAwayFromSrcdoc=false`）、`contentDocument` 仍为 **`null`**（最高隔离未退化）、无障碍树中原链接变为纯文本（不再带 `url` 的 link 角色）、`window.__xss` 为 `undefined`。测试页已关闭、隔离上下文已销毁。后续 5C 将 `buildPreviewSrcdoc` 无 `a[href]` 断言加入 Vitest 固定回归。
   - 真实 Chrome E2E（步骤 6/7/8）：注入 `<script>window.__xss=1</script>`、`<img src=x onerror="window.__xss=2">`、`<svg onload=...>`、`<a href="javascript:...">`、`http://trusted@127.0.0.1` 等攻击向量，验证主窗口与 iframe 内 `window.__xss` 均未定义、无弹窗、无外发恶意请求、点选模式点击不跳转且退出后监听器/覆盖层全部清除、导出的单 `.html` 源码不含 `<script>` 与 `on*=`。

## 重评触发条件

- `httpx`、`httpcore`、`starlette`、`DOMPurify` 发布安全更新或改变 `AsyncConnectionPool`/`network_backend`/`_pool` 接口行为；
- Chrome/Edge 改变 `srcdoc` 对父 CSP 或 `sandbox` 的继承规则，或改变 `sandbox=""` 下 `contentDocument` 行为；
- 企业用户反馈必须经 HTTP 代理访问内网/公网且代理模式下的 SSRF 策略需要对接代理 ACL 能力（届时评估在网关/代理侧做目标网段 ACL 并单独记录信任边界）；
- 用户在 `M1-3-r2` 验收时不同意第 2 节沙箱细化口径（备选保守方案：非点选完整原网页用 `sandbox=""` 时只在旁边提供只读“已去噪区域列表/定位摘要”而不做 iframe 内覆盖框，或点“查看标记”时显式临时进入可读标记视图并在 UI 说明；届时按用户选择修订 P0-6 呈现细节并同步契约与 PRD 澄清说明）。

> 技术债声明：`transport._pool` 私有字段替换为实现固定 IP 传输层的已知耦合点，已通过精确锁版本、封装在单一适配模块（`server/app/services/pinned_http.py` 外部不 import）与强制回归测试隔离控制；除此之外无故意接受的非最优技术债。
