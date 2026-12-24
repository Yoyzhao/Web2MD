# -*- coding: utf-8 -*-
"""M1-4-r2 任务数据 Part 2B：执行顺序 40～52（步骤 6 修正版、步骤 7/8/9 复用补正）。"""
from __future__ import annotations

from v2_lib import adapt_old, make_task, ref


def build_part2b() -> dict[str, dict]:
    out: dict[str, dict] = {}

    out["int_url"] = make_task(
        key="int_url", stage="6", slice_label="URL正式整合",
        name="URL 主链路正式汇合整合回归（双入口形态、全错误边界与接口契约核对）",
        scope="在 5C 与 5D 整阶段均验收通过的基础上，对 URL 链路做正式汇合版本全边界真实联调与 5B 契约一致性回归",
        impact_short="`web/src/api/httpAdapter.ts`、`client.ts` 与整合回归脚本、页面联调验证",
        goal="确认已在早期验证过的 URL 链路在最终汇合版本上完全符合 v1.2 契约与 PRD P0-1 全部 6 场景、P0-8 相关边界，并通过正式步骤 6 门控。",
        in_scope=[
            "前置门控核对：检查 `project-progress.md` 中步骤 5C 与 5D 整阶段均已达到准入口径（标准路径为 `已完成 + 已通过`），未达前不进入本任务",
            "运行入口契约核对：确认默认运行页面（无测试注入时）`deps.api` 注入的是真实 `httpAdapter`（生产构建与开发默认路径均不使用 `mockAdapter`；Mock 仅供单测与显式测试注入）；在 `http://127.0.0.1:5180`（Vite 代理）与 `http://127.0.0.1:18080`（同源构建托管，先执行 `pnpm --dir web build`）两种入口形态下各跑一轮 URL 主链路",
            "覆盖 PRD `P0-1` 全部 6 个 Given/When/Then 真实浏览器场景：① 公网可访问标准文章 URL 自动抓取转换左右展示；② 内网开关关闭抓 `127.0.0.1`/私网被拒返回安全原因且无目标连接；③ 内网开关开启可抓本机测试页但 `file:///C:/test.html` 仍被拒且单次开关不残留到下一请求；④ GBK 未声明 charset 自动识别与手动指定编码重抓中文无乱码（含 `gb2312` 别名传值返回 `gb18030` 展示）；⑤ 连续重定向 >5 次与重定向到未授权内网中止并提示；⑥ `application/pdf` 或 HTTP 403 显示对应业务说明且**保留上一次成功左右栏结果**",
            "超时与错误体细节回归：用慢响应本机测试端点验证服务端 15s 超时返回结构化 `UPSTREAM_TIMEOUT`（客户端 18s 超时未到之前先收到 504 JSON，错误提示为服务端友好文案而非笼统网络失败），`ErrorBody.requestId` 非空且与 `X-Request-Id` 对应；SPA 空壳警告与非 UTF-8 警告文案展示正确；取消慢请求后前端终止且后端关闭上游连接",
        ],
        out_scope=[
            "不把 URL 早期开发期验证结果直接冒充本阶段正式整合回归（本任务必须在汇合最终代码上重新执行并留证）",
            "不为通过测试修改冻结 API 字段（发现不一致按归属修正实现对齐契约）",
        ],
        impact_ui="前端默认适配器与输入/错误展示核对",
        impact_api="`POST /api/v1/fetch`、`GET /api/v1/health` 在 5180 代理与 18080 同源下真实调用",
        impact_data="测试记录与证据 JSON/截图归档",
        collab="与 `int_file`/`int_image_export` 共同组成步骤 6 全部工作，三者完成后提交步骤 6 整阶段验收。",
        impl=[
            "同源 `18080` 测试需先构建 `web/dist` 且由后端 `SpaStaticFiles` 托管（若 URL 拼接或代理配置只在 `5180` 可用会在同源下暴露，必须两种入口都跑）。",
            "公网 URL 选 1～2 个稳定公开文章低频访问，确定性断言以本机可控测试站为主保证可重复。",
        ],
        api_ref="[api-contract.md](../../../tech/api-contract.md) v1.2（第 2/3/5.2/5.3 节与第 6 节）",
        arch_ref="[tech-arch.md](../../../tech/tech-arch.md) 2.5 节链路 A 与 12.3 节降级运行",
        steps=[
            "核对步骤 5C/5D 已达准入口径并启动双服务（记录端口 PID 归属）。",
            "运行自动化契约/集成脚本核对真实后端成功与错误响应键名、`WarningItem.code` 枚举与 `requestId` 非空。",
            "在 Chrome DevTools MCP `isolatedContext` 分别于 `5180` 和 `18080` 执行 P0-1 六场景与慢响应 15s 超时/取消测试并截图归档至 `docs/test/evidence/M1/M1-6-r1/`。",
            "修复发现的整合差异并复跑相关单测与回归，更新证据。",
        ],
        input_p="步骤 5C 与步骤 5D 均已整阶段验收通过（`已完成 + 已通过`）",
        output_p=["`docs/test/evidence/M1/M1-6-r1/` URL 正式汇合整合测试报告与截图"],
        target_stage="与 T-041/T-042 一起支撑步骤 6 整阶段验收",
        verifs=[
            ("P0-1 全部 6 个 Given/When/Then 在真实前后端下 100% 通过", "必验（L2 功能）", "在 `5180` 与 `18080` 两种入口用真实页面执行 P0-1 六场景并记录断言", "6/6 场景在两种入口均通过；内网拦截零目标连接、错误保留上次结果、GBK/别名编码无乱码且 `charset` 如实", "Agent（Chrome 隔离实测）"),
            ("15s 服务端超时优先返回结构化 `UPSTREAM_TIMEOUT` 且 `ErrorBody` 四键非空", "必验（L1 技术）", "请求本机慢响应端点（延迟 >20s 或挂起流）测实际错误返回", "前端在 <18s 内收到服务端 15s 504 `UPSTREAM_TIMEOUT` JSON 错误体；`code`/`message`/`details`/`requestId` 四键齐全且 `requestId` 非空 string", "Agent（真实计时请求）"),
            ("默认入口确认走真实 `httpAdapter` 且 Mock 不进生产默认路径", "必验（L1 技术）", "扫描生产构建 chunk 与运行时 Network 请求来源", "默认页面运行发起的接口请求为真实 HTTP（非静态 Mock 拦截）；Mock 适配器仅测试代码引用", "Agent（脚本扫描 + Network 核对）"),
        ],
        gate="前后端 lint/type/test 保持全绿；URL 正式整合断言全部通过。",
        criteria=[
            "P0-1 六场景在 `5180` 与 `18080` 双入口全部真实通过，15s 超时错误体与契约一致。",
            "证据归档于 `docs/test/evidence/M1/M1-6-r1/`，作为步骤 6 阶段验收组成部分。",
        ],
        evid_dir="docs/test/evidence/M1/M1-6-r1/",
        deps_keys=["be_quality_close", "workbench_full"],
        order="步骤 6 第 1 个任务（URL 主链路优先），前置 5C 与 5D **均整阶段验收通过**后单 Agent 串行启动。",
        block_next="前置步骤 5C/5D 未均验收通过前不启动 / 启动第一步：核对准入并启动前后端服务执行真实 URL 回归。",
        modules=["会话状态与请求", "后端安全出站", "后端契约与接口装配"],
    )

    out["int_file"] = make_task(
        key="int_file", stage="6", slice_label="文件导入整合",
        name="本地文件导入与包内资源全链路真实对接（`sourceRef.key` 对齐）",
        scope="对接真实 API-3 文件导入、`refs`/`previewUrl`/`resolvedUrl` 预览与 `sourceType='resource'` 零外网落盘及过期恢复",
        impact_short="前端文件导入控制器分支、`refs` 匹配逻辑与 `LeftPanel` 预览替换核对",
        goal="打通第二重点“浏览器另存文件导入”真实链路，确保 `ImageSourceRef` 用 `key` 与包内图片预览/落盘/恢复正确。",
        in_scope=[
            "文件上传提交走真实 `parseFile`（multipart `file`/`forcedCharset`）并核对 `FileParseResponse` 全部字段（`sourceType`/`html`/`baseUrl`/`title`/`charset`/`warnings`/`resourceSetId`/`resources`）通过响应 `zod`",
            "`sourceRef` 严格按契约 `{ type, key }` 构造（修正 H-1 错误）：命中 `EmbeddedResource` 的图片设 `sourceRef = { type: 'resource', key: item.resourceId }`（**键名 `key` 不是 `ref`**），`originalUrl` 取 `item.resolvedUrl`（非空时）否则 `''`；`type='url'` 时 `key` 为规范化 URL；`type='data'` 时 `key` 为 `dataUriStore` 旁表索引键；图片 URL 收集去重与后续 `local` 提交（controller 从 `sourceRef.key` 映射出 `sourceResourceId`/`url`/`dataUri`）全链路核对一致",
            "`refs` 前端匹配（精确匹配 `rawSrc`、去 `./`、反斜杠转正斜杠与 URL decode 形式）与左预览包内图片显示：在预览副本构造时把命中的图片 `src`/`data-src` 替换为 `new URL(item.previewUrl, window.location.origin).href`（`5180` 走代理或 `18080` 同源直达）——**同时保证 `onlyInScope=true`（展示 `convertedSourceHtml`）时包内图片也能通过映射正常预览不裂图**（若流水线 Step 7 已将图片绝对化为 `resolvedUrl` 在线地址，预览副本层需结合 `refs`/原属性映射在预览 srcdoc 中优先用 `previewUrl` 展示内嵌图，而送入 Turndown 的 `convertedSourceHtml` 与 Markdown 文本逻辑不被污染）",
            "`online` 与 `local` 对包内资源规则：`online` 有 `resolvedUrl` 写在线 URL，无在线地址内嵌图保留原相对引用/`data:` 并提示“建议切‘本地下载’导出离线包”（绝不把 `http://127.0.0.1:18080/...` 写进 Markdown）；`local` 走 `sourceType='resource'` + `sourceResourceId` 调 API-4 **零外网落盘**（落盘后 `localPath` 取 `relativePath`，`fromCache=false`）",
            "错误与资源恢复：P0-2 用例 5/6（恶意/超 50MB ZIP、`.pdf`/0 字节文件）返回对应业务提示（0 字节显示“上传的文件为空（0 字节）”）且**保留上一次成功左右栏结果**；包内单资源 >10MB 时该图未登记但显示提示警告不影响其他图片；后端重启或 TTL 过期导致 `RESOURCE_EXPIRED`/`RESOURCE_NOT_FOUND` 时预览给出“重新上传原文件”提示，重新导入后恢复",
        ],
        out_scope=[
            "不把后端临时资源 URL 写入 Markdown 源码或导出 `.md`（防后端关闭后死链）",
            "`sourceRef` 绝不使用 `ref` 键名；不实现批量文件队列（P1）",
        ],
        impact_ui="文件输入面板反馈与左栏预览资源替换",
        impact_api="真实 `POST /api/v1/files/parse`（API-3）、`GET /api/v1/resources/{resourceId}`（API-5）与 API-4 `resource` 分支",
        impact_data="`SourceDocument.resources`/`resourceSetId` 与 `ImageAsset.sourceRef`（会话内存）",
        collab="在步骤 6 汇合后打通真实文件流；完成后与 `int_url`/`int_image_export` 一起支撑步骤 6 验收。",
        impl=[
            "核对前端按 `sourceRef.key` 读 `resourceId` 与按 `data` 旁表读 `dataUri` 的 controller 代码，消除任何遗留 `.ref` 属性访问（脚本扫描 `sourceRef.ref` 为 0 处）。",
            "用本机 Chrome 真实“网页，单个文件（.mhtml）”与“网页，全部（.zip）”另存样本验证，不用手工伪造 MHTML 代替真实浏览器格式。",
        ],
        api_ref="[api-contract.md](../../../tech/api-contract.md) 5.4 节（API-3 与 `EmbeddedResource` 消费契约 3 条）与数据字典 `ImageSourceRef`",
        arch_ref="[tech-arch.md](../../../tech/tech-arch.md) 5.4 节（`tech-arch` 6.1 与资源映射）及 10.1 节 P0-2 行",
        steps=[
            "核对并修正文件资源 `ImageAsset` 构建与 controller 取值全部使用 `sourceRef.key`，跑通相关 Vitest。",
            "准备真实浏览器另存 `.mhtml`/`.zip` 样本与 UTF-8/GBK HTML、恶意 ZIP/空文件样本，启动双服务在 `5180` 与 `18080` 用隔离 Chrome 执行 P0-2 全部 6 场景与 P0-9 内嵌零外网落盘场景。",
            "验证后端重启后旧资源失效提示与重新上传恢复流程，截图与 Network 记录归档至 `docs/test/evidence/M1/M1-6-r1/`。",
        ],
        input_p=ref("int_url") + " 正式汇合环境就绪；API-3/4/5 已在 5D 全部就绪",
        output_p=["`docs/test/evidence/M1/M1-6-r1/` 文件导入整合报告与真实另存样本验证记录"],
        target_stage="与 `int_url`/`int_image_export` 一起支撑步骤 6 整阶段验收",
        verifs=[
            ("P0-2 全部 6 场景与包内资源预览/链接绝对化在真实链路通过", "必验（L2 功能）", "在真实 Chrome 隔离环境上传 UTF-8/GBK `.html`、`.mhtml`、`.zip`、恶意 ZIP 与 `.pdf`/空文件", "P0-2 6/6 场景符合预期；左预览包内图片正常显示（含 `onlyInScope=true` 预览态）、链接按原页面绝对化不含 localhost；0 字节提示空文件且错误不清空上次结果", "Agent（Chrome 实测）"),
            ("`sourceRef` 统一为 `{ type, key }` 且 `local` 内嵌资源零外网落盘", "必验（L1+L2）", "静态扫描源码 `sourceRef.ref` 为 0；上传含内嵌图 MHTML 切 `本地下载` 并监听 Network", "代码中 `sourceRef.ref` 0 处；`local` 模式下 Markdown 变 `images/img-...` 且内嵌图全部经 `sourceType='resource'` 落盘、外网图片请求数为 0", "Agent（扫描 + Chrome Network）"),
            ("后端重启/资源过期后的提示与重新导入恢复有效", "必验（L2 功能）", "加载 ZIP 后重启后端使旧 `resourceId` 失效，观察提示并重新上传原文件", "出现明确过期/重新导入提示；重新导入生成新 `resourceId` 后左预览图片恢复正常显示", "Agent（Chrome 实测）"),
        ],
        gate="前端/后端静态与单元测试全绿；P0-2 六场景与 `sourceRef` 检查全部通过。",
        criteria=[
            "P0-2 六场景在真实前后端通过，文件内嵌图片预览与零外网落盘可用。",
            "`sourceRef` 键名全链路统一为 `key`，无任何 `.ref` 残留，临时地址不污染 Markdown。",
        ],
        evid_dir="docs/test/evidence/M1/M1-6-r1/",
        deps_keys=["int_url"],
        order="步骤 6 第 2 个任务，在 `int_url` 之后执行（第二重点文件导入紧随 URL 链路）。",
        block_next="前置 `int_url` 未完成前不启动 / 启动第一步：扫描核对 `sourceRef.key` 引用并准备真实另存样本。",
        modules=["后端文件与编码解析", "图片双模式", "会话状态与请求"],
    )

    out["int_image_export"] = make_task(
        key="int_image_export", stage="6", slice_label="图片与导出整合",
        name="图片双模式、受控字节拉取与四种导出真实整合及全接口契约回归",
        scope="绑定真实 `ExportIo`（`previewUrl` 实拉与 API-4 重下），跑通图片进度/重试/取消与四种导出落盘并做 5 接口契约回归",
        impact_short="导出 IO 绑定模块/controller 导出方法与契约回归脚本",
        goal="完成前端所有后端消费面的真实整合收口，验证四种导出在真实后端下零死链、字段契约 100% 一致。",
        in_scope=[
            "真实 `ExportIo` 实现（供 `export_core` 注入）：`fetchResourceBytes(asset)` 按契约 L441 用 **`fetch(previewUrl, { cache: 'no-store' })` 实拉字节**并检查响应 2xx、字节非空且非 HTML 头；`downloadImageItems` 调真实 `downloadImages`（API-4）后用返回的新 `previewUrl` 拉取字节与 `fileName`/`relativePath` 返回给存活终检",
            "存活终检整合闭环：重下成功后若新 `relativePath` 与原 `localPath` 不同，在导出副本 `exportMarkdown` 同步 token 替换（并触发一次 reducer 更新或在导出摘要中说明同步范围——严格按契约 L442 以 `exportMarkdown` 引用集合与 `exportFiles` 键集合严格相等为准）；完成 `imageSummary` 5 键计数弹提示（`embedded`/`keptOnline`/`removed`/`localReady`/`inlinedBytes`）",
            "图片双模式真实链路（P0-9 用例 1～8）：用本机可控图片服务（正常图、`wx_fmt` 无后缀 JPEG、同名不同 URL、防盗链无 Referer 403/带 Referer 200、HTML 假图、慢图、内网图）验证默认 `online` 不发批量下载；切 `local` 进度胶囊/10 项子批实时更新/取消提示与保留/失败明细重试（只提失败子集）/二次确认移除/双向模式切换保手改/代码块字符串不动/右预览 `previewUrl` 映射显示",
            "四种导出真实落盘验证（P0-7 用例 1～10）：通过 CDP `Browser.setDownloadBehavior`（或 MCP 下载目录配置）把浏览器真实下载的 `.md`、离线 ZIP、单 `.html` 落盘到受控目录，目录直写用测试授权目录验证同名确认；独立 Python 脚本从磁盘检查 `.md` 无 BOM 全 LF、ZIP 内 `<标题>.md`+`images/` 引用全存在且非空、单 HTML 内嵌/回退正确无 `images/` 与 `<script>`；模拟 TTL 过期执行用例 9 验证自动重下或回退",
            "全 5 接口真实 HTTP 契约回归脚本（可重复执行）：对运行中后端 `127.0.0.1:18080` 发起 API-1～API-5 成功与代表性错误请求，逐项断言 HTTP 状态码（含 0 字节上传 **400** `INVALID_PARAMS`、普通参数错 **422**）、camelCase 键名、数据字典精确字段集合（含 `ImageItemResult.relativePath`/`fromCache`/`byteSize` 等 11 键、`ImageBatchResponse.batchId`、`HealthResponse.apiVersion`）、`ErrorBody` 四键非空（`requestId` 非空 string、`details` 非 null）、multipart `forcedCharset` 与 API-5 `Cache-Control: no-store`/`nosniff`/无 304 行为",
        ],
        out_scope=[
            "导出文件绝不写未终检的 `images/...` 或残留 `images/` 在单 HTML 中",
            "本任务不替代步骤 8 的 50 次 P95 压测或全量基准统计（聚焦整合正确性）",
        ],
        impact_ui="导出确认/完成摘要与图片明细在真实后端下的表现",
        impact_api="真实 API-4、API-5 及全部 5 接口契约回归",
        impact_data="浏览器真实落盘的导出文件（受控测试目录，验证后清理大体积临时包并保留报告）",
        collab="整合 `export_core`（T-027 导出器）、`controller` 图片调度与后端全部接口 → 完成后提交 **步骤 6 整阶段用户验收（`M1-6-r1`）**。",
        impl=[
            "落盘回读脚本使用独立进程读取磁盘文件（不读前端内存 `ConversionResult`），保证看到的是用户真实拿到的文件内容。",
            "5 接口契约回归脚本在每次字段不匹配时立即 fail 退出并打印字段差集，归档 JSON 报告到 `docs/test/evidence/M1/M1-6-r1/`。",
        ],
        api_ref="[api-contract.md](../../../tech/api-contract.md) v1.2 第 5 章全部 5 接口与 5.6 节存活终检规则",
        arch_ref="[tech-arch.md](../../../tech/tech-arch.md) 6.1～6.3 节导出硬保证与存活终检",
        steps=[
            "实现真实 `ExportIo` 并接入 controller/UI 导出动作与图片摘要提示，补充重下新文件名同步的单测。",
            "用本机可控图片源与真实另存样本在 `5180` 和 `18080` 隔离 Chrome 执行 P0-9 与 P0-7 真实整合场景并落盘回读。",
            "编写并运行全 5 接口契约回归脚本（覆盖所有精确字段键集合与状态码边界），把报告与截图归档到 `docs/test/evidence/M1/M1-6-r1/`。",
            "完成后更新 `project-progress.md` 步骤 6 任务状态与 `M1-6-r1` 验收记录（含不可变快照）并提交步骤 6 用户验收。",
        ],
        input_p=ref("int_file") + " 完成且步骤 6 前两项整合已通；`export_core` 导出器已在 5C 交付",
        output_p=["导出 IO 绑定模块/controller 更新", "`tests/contract/` 全接口契约回归脚本", "`docs/test/evidence/M1/M1-6-r1/` 导出落盘回读与契约回归报告"],
        target_stage="步骤 6 整阶段用户验收（通过后进入步骤 7）",
        verifs=[
            ("P0-9 图片双模式与 P0-7 导出 10 场景真实整合符合零死链/手改保护", "必验（L2 功能）", "在真实浏览器跑图片下载/取消/重试/移除与四种导出落盘独立磁盘校验（含 TTL 过期导出用例 9）", "P0-9 与 P0-7 相关场景全部通过；ZIP 中每个 `images/` 引用有非空真实文件；单 HTML 无 `images/` 残留和 `<script>`；失败/过期有正确回退与计数提示；手改文字不被覆盖", "Agent（Chrome 实测 + 独立磁盘脚本）"),
            ("全 5 接口真实 HTTP 契约回归 100% 通过（含 `relativePath`/`fromCache`/`batchId` 与 400/422 区分）", "必验（L1 技术）", "运行契约回归脚本对 `http://127.0.0.1:18080` 打全部接口正常/异常样例", "exit 0：所有字段键集合与数据字典一致、`relativePath`/`fromCache`/`batchId` 存在；空文件 400、参数错 422；`ErrorBody` 四键非空 `requestId` 非空；API-5 `no-store` 且每次返回 200 实读字节非 304", "Agent（契约回归脚本）"),
        ],
        gate="前后端全量质量检查全绿；契约回归脚本与导出磁盘回读脚本全部 exit 0。",
        criteria=[
            "图片双模式与四种导出在真实后端接口下全部跑通且零本地死链。",
            "5 接口真实 HTTP 契约回归 100% 通过，步骤 6 证据齐备可提交用户验收。",
        ],
        evid_dir="docs/test/evidence/M1/M1-6-r1/",
        deps_keys=["int_file"],
        order="步骤 6 收口任务（第 3 个）。全部完成后提交步骤 6 用户验收（`M1-6-r1`），验收通过后进入步骤 7。",
        block_next="前置 `int_file` 未完成前不启动 / 启动第一步：实现真实 `ExportIo` 并绑定导出动作。",
        modules=["导出与元数据", "图片双模式", "后端契约与接口装配", "临时资源与图片下载"],
    )

    # 43-44: 步骤 7 复用旧 T-034/T-035
    out["e2e_main"] = adapt_old("T-034", "e2e_main", "7", ["int_url", "int_file", "int_image_export"], {
        "order": "步骤 7 串行第 1 个任务（步骤 6 整阶段验收通过后启动）。",
        "block_next": "前置步骤 6 验收通过未满足前不启动 / 启动第一步：搭建可控测试站与 CDP 驱动脚本。",
    })
    out["e2e_degrade"] = adapt_old("T-035", "e2e_degrade", "7", ["e2e_main"])

    # 45-50: 步骤 8 六个任务
    out["test_plan"] = adapt_old("T-036", "test_plan", "8", ["e2e_degrade"])
    out["bench_assets"] = adapt_old("T-037", "bench_assets", "8", ["test_plan"])
    out["test_func"] = adapt_old("T-038", "test_func", "8", ["test_plan", "bench_assets"])
    out["test_perf"] = adapt_old("T-039", "test_perf", "8", ["test_func", "bench_assets"])
    t = adapt_old("T-040", "test_sec", "8", ["test_perf"])
    t["in_scope"].append("补测全局响应头与请求上限安全契约（契约 2.5/2.6 节）：验证全部响应含 `X-Content-Type-Options: nosniff` 与 `Referrer-Policy: no-referrer`、HTML 页含 `X-Frame-Options: SAMEORIGIN`、API JSON 含 `Cache-Control: no-store`、`/assets/*` 为 `immutable` 而 `index.html` 为 `no-cache`；超 25MB JSON 请求体返回 413 `PAYLOAD_TOO_LARGE`。")
    t["verifs"][-1] = (
        "Zip Slip/炸弹/MHTML 限制/图片假图与 XXE/路径遍历全拒且响应安全头、日志与存储隐私合规",
        "必验（L1 技术）",
        "运行恶意归档/图片/SVG/路径遍历/超 25MB JSON 测试并审计响应头、日志文件、临时目录和浏览器 `localStorage`",
        "攻击样本全部拒绝且无越界文件/XXE 读取；`Referrer-Policy: no-referrer`/`nosniff`/页面 XFO/静态 immutable 与 `no-cache` 全部到位；日志无 query token 或正文；`localStorage` 无正文与选择器；`check_local_secrets.py` exit 0",
        "Agent（自动化脚本与文件审计）",
    )
    out["test_sec"] = t
    out["test_regress"] = adapt_old("T-041", "test_regress", "8", ["test_func", "test_perf", "test_sec"])

    # 51-52: 步骤 9 复用
    out["deploy_doc"] = adapt_old("T-042", "deploy_doc", "9", ["test_regress"])
    out["deploy_final"] = adapt_old("T-043", "deploy_final", "9", ["deploy_doc"])
    return out
