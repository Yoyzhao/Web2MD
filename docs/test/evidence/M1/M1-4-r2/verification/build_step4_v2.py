# -*- coding: utf-8 -*-
"""M1-4-r2 文档渲染器：生成 project-dev-plan.md 与 8 个 STEP 并增量更新 project-progress.md（保留 M1-4-r1 失效记录）。"""
from __future__ import annotations

import datetime
import hashlib
import re
import sys
from collections import OrderedDict
from pathlib import Path

HERE = Path(__file__).resolve().parent
OLD_VER = Path(r"E:\Desktop\Workspace2\Web2MD\docs\test\evidence\M1\M1-4-r1\verification")
sys.path.insert(0, str(HERE))
sys.path.insert(0, str(OLD_VER))

import build_step4 as v1  # noqa: E402
from v2_all import TASKS_V2  # noqa: E402

ROOT = Path(r"E:\Desktop\Workspace2\Web2MD").resolve()
PROGRESS_PATH = ROOT / "docs/plan/project-progress.md"
DEV_PLAN_PATH = ROOT / "docs/plan/project-dev-plan.md"
TASKS_DIR = ROOT / "docs/plan/tasks/M1"

STAGE_META = OrderedDict(v1.STAGE_META)
v1.ALL_TASKS = TASKS_V2


def render_dev_plan() -> str:
    rows = "\n".join(
        f"| {s}（{t}） | [STEP-{s}.md](tasks/M1/STEP-{s}.md) | {d} |" for s, (t, d) in STAGE_META.items()
    )
    return f"""# Project Development Plan

> 本文件为 Web2MD 高层里程碑计划（只保留里程碑与大致功能点）。任务状态、负责人、优先级、依赖与正式验收结论唯一维护在 [project-progress.md](project-progress.md)；阶段内任务方案与验证计划见 `docs/plan/tasks/M1/STEP-<stage>.md` 各阶段入口。
> 已确认基线：[PRD v0.7（定稿冻结）](../prd/prd.md)、[tech-arch.md](../tech/tech-arch.md) `v1.1`、[api-contract.md](../tech/api-contract.md)（`v1.1` 全局规范，5B 在其规范内细化字段级契约 v1.2）、[dev-info.md](../info/dev/dev-info.md) `v1.1` 与 `ADR-001`～`ADR-004`（已接受）。

## 里程碑

- [ ] **M1** Web2MD 核心转换与对比导出工具 — 候选版本：v1.0.0；预计完成日期：待定（按任务依赖顺序与阶段验收门控推进，不预设无依据日历日期）

## 大致功能点

- **输入与安全获取**：在线 URL 安全静态抓取（协议白名单、SSRF 固定已验证 IP 连接保留 SNI/Host、手动逐跳重定向上限、内网单次授权开关、6 级编码嗅探含 `gb2312` 别名与 `META_CHARSET_MISMATCH` 警告、SPA 空壳/重定向警告）；本地网页文件导入（`.html/.htm/.mhtml/.mht/.zip` 上传拖拽、防 Zip Slip/符号链接/压缩炸弹、格式差异化 `baseUrl` 优先级与包内资源 `previewUrl`/`resolvedUrl` 映射）；HTML 源码直接粘贴转换（纯前端离线可用、可选基准 URL 与纯文本确认）。
- **正文提取与净化流水线（P0-5 唯一线性 Step 0～8）**：`<base>` 基准注入与纯数字字符串 `uid`；公式 LaTeX/白名单媒体/Tab `tabMeta` 先抢救；checkbox 豁免与样式表活到计算后；代码去行号与折叠长文签名预检恢复；点选锁定 `uid` 取已清洗 `workDoc`、B1 空基准防污染、B2 主标题唯一、含图片维度有效判定与三档范围；`tabMeta` Tab 策略与受 `denoiseHiddenFloat`/`denoiseFeatureDensity` 开关控制的隐藏/悬浮/分词密度去噪、仅自身 `hasAttribute` 根豁免、排除保护；懒加载回填/绝对化/零宽净化、同源转换源、严格 9 枚举 `category` 的 `removedRegions` 与 12 类 `QualityWarning`。
- **Turndown 转换与参数配置**：实例工厂与 GFM 子插件独立挂载、双波浪删除线、表格单层防错列与复杂表 HTML 互斥保留（`tables=false` 零表格输出）、代码语言围栏与公式规则；预设 `preset`、恢复默认安全预设、`localStorage` 严格白名单偏好（`PrefsSchema` 持久化失败删键回默认并一次性提示，配额异常静默降级）与 300ms 防抖纯本地重算。
- **出处块与图片双模式**：真实元数据 `SourceMeta`（无声明 `author`/`published`/`source` 为 `null` 不编造）与 `frontmatter`/`quote`/`none` 精准区间替换（不动手改且 `isDirty` 保持）；`online`/`local` 图片双模式（`ImageSourceRef` 用 `key` 与 data 旁表 `Map`、双向 token 词法替换、仅 `ready` 写 `relativePath`→`localPath` 并回填全部 12 字段、按 `clientKey` 对齐防错配、10 项子批与跨子批 100MB/取消保留已完成、防盗链单次 Referer、魔数与 SVG fail-closed 白名单重序列化）。
- **左右对比与可视化点选**：CodeMirror 懒加载编辑器与沙箱预览/源码视图；左栏 `onlyInScope` 同源与 `markRemoved` 三色覆盖层（`manual` 红标恢复、`manual-css` 浅灰提示编辑、其余 9 枚举浅灰原因说明）；统一可视化点选器（正文单选锁定与排除栈、唯一性预检与粒度上下调整、捕获防跳转与退出全清理恢复 `onlyInScope`、点选 dirty 快照延迟提交）。
- **导出与复制交付**：UTF-8 无 BOM LF 的 `.md`、离线 ZIP（`.md` + `images/`）、单 HTML（剥 Frontmatter 内联样式、Base64 内嵌或保留在线、零 `images/` 残留与零脚本）与 File System Access 目录直写；导出前图片存活终检（`previewUrl` 实拉字节→API-4 重下一次→导出副本回退在线或移除，引用与文件集合严格相等）与 `ExportArtifact.imageSummary` 5 键摘要。
- **状态反馈、可访问性与本地后端服务**：空态 4 内置示例、防重复提交与取消、5s 健康探测与离线降级（粘贴可用）、错误与琥珀警告按 code 去重及 5 种 `action` 分发；契约 2.5 全部安全响应头与静态缓存策略（`Referrer-Policy`/`X-Frame-Options`/`immutable`/`no-cache`/`no-store`）、分接口客户端超时（2s/18s/35s/150s/15s）、25MB JSON 上限、出站全局信号量 20、受控临时资源 `TempResourceRecord` 生命周期（缓存命中复制到新批次独立 TTL）与单端口同源托管。
- **测试验证与运行交付**：URL 切片先行真实链路早期验证 + 全部 71 场景系统测试、≥12 合成与 ≥10 公开网页人工标注基准、独立解析器干净环境回读、北极星/性能/并发/容量/内存实测、专项安全测试与闭环回归；本地运行部署文档、步骤 9 适用性确认与干净副本运行验证。

## 里程碑阶段编排与验收原则

- **项目拓扑与验收节奏**：分离式（React/TS 浏览器端转换 + FastAPI 后端安全出站/解析/资源服务），`multi_agent: false` 单 Agent 串行，标准路径无托管。**整阶段验收顺序与门控保持**：`5A` 整阶段验收 → `5B` 整阶段验收 → 开发期实现窗口（见下）→ `5C` 整阶段验收（用户通过）→ `5D` 剩余任务完成并做 `5D` 整阶段验收（用户通过）→ `步骤 6`（须 5C 与 5D 均已验收通过）→ `步骤 7` → `步骤 8` → `步骤 9` 适用性核对与最终交付验收。
- **URL 切片开发期真实链路验证（落实用户选项 A 与 `22-stage-gates.md`「业务切片的真实链路验证」）**：`5B` 验收通过且共享契约冻结后，在单 Agent 串行下先实现 URL 主链路切片两侧最小闭环并做一次开发期真实链路验证——前端先完成 `T-007`～`T-021`（工程底座、全字段类型、流水线 Step 0–8 四段、Turndown、render、metadata/images、engine、API 协议层、reducer、controller、基础对比面板与 URL 最小工作台壳），后端先完成 `T-022`～`T-025`（工程底座、配置/DTO/日志、SSRF 固定 IP 传输与编码嗅探/API-2 `/fetch` 及 `/health`），随后执行 **`T-026` URL 主链路早期真实链路验证任务**（归属 `5D`，在真实 Chrome 隔离环境用默认 `httpAdapter` 连真实后端 `18080` 验证 URL 主链路、内网拦截、错误保留、取消与后端离线粘贴降级，证据存 `docs/test/evidence/M1/url-slice-early-check/`）。**该开发窗口内 `5C` 与 `5D` 在 progress 中均保持 `进行中 + 未提交`，不提前提交整阶段验收；该验证只证明 URL 切片已跑通范围，不替代正式步骤 6，也不合并 5C/5D 验收**。验证通过后回到 5C 完成剩余 `T-027`～`T-032`（导出核心、完整输入/抽屉/弹窗、三色覆盖层、点选器与完整组装门控）并提交 `5C` 整阶段验收；`5C` 获用户通过后再完成 5D 剩余 `T-033`～`T-039` 并提交 `5D` 整阶段验收；两者均通过后进入正式步骤 6。
- **任务编号与执行顺序关系**：新任务编号 `T-001`～`T-052` **按单 Agent 推荐执行先后顺序连续分配**，因此同一阶段任务的编号在 `STEP` 内可能呈现两段连续区间（如 `5C` 为 `T-007`～`T-021` 与 `T-027`～`T-032`，`5D` 为 `T-022`～`T-026` 与 `T-033`～`T-039`），这是 URL 切片先行的正常结果，不是乱序。单任务均为单一内聚可验证交付物。
- **5B 契约细化边界**：在 `api-contract.md` 全局规范内追加第 6 节字段级契约与映射（不改第 1～5 节表格与数据字典既有行，不触发步骤 3 回退），并在 5B 澄清空文件 400/参数错 422 场景化 `INVALID_PARAMS` 与单内嵌资源 >10MB 跳过登记口径。
- **步骤 8 与步骤 9 门控**：步骤 8 先建 `test-plan.md` 与 `test-cases.md` 并固化 H-18 基准资产再执行整版测试，4 项用户确认勘误/沙箱口径写入测试预期，冻结 PRD 文件与哈希不动。步骤 9 届时按 `22-stage-gates.md` 第三节提请用户确认本地运行交付适用性（登记不适用或本地运行交付验收）并完成干净环境单端口运行验证，步骤 4 不预签不适用/豁免。
- **里程碑完结条件**：M1 各阶段达准入口径且用户明确通过最终交付验收后，才按 `27-doc-lifecycle.md` 里程碑完结清单勾选本计划 M1 完成标记并填写实际完成日期、交付版本与最终验收记录链接。

### 阶段入口索引（定位任务方案，不复制任务状态）

| 阶段 | 入口文档 | 阶段重点 |
|---|---|---|
{rows}
"""


def render_task_pool_v2() -> str:
    lines = [
        "## 任务池",
        "",
        "> 本任务池是任务状态、负责人、优先级、调度依赖与验收引用的唯一权威来源。正常流转按 `待开发 → 开发中 → 已完成`；阶段验收结论只在上方「阶段/切片验收记录」维护。",
        "> 当前里程碑 M1 共拆解 **52** 个任务（`T-001`～`T-052`），编号严格按单 Agent 推荐执行先后顺序连续分配（`5A` 3、`5B` 3、`5C` 21、`5D` 12、步骤 6 3、步骤 7 2、步骤 8 6、步骤 9 2），负责人固定 `main`（`multi_agent: false` 单 Agent 串行）。其中 `T-007`～`T-026` 为 URL 切片两侧最小闭环与 `T-026` 开发期真实链路验证窗口（期间 5C/5D 均保持 `进行中 + 未提交`），其后依次完成 5C 剩余并整阶段验收、5D 剩余并整阶段验收。",
        "",
        "### 任务总表",
        "",
        "| 任务ID | 名称 | 阶段/切片 | 状态 | 优先级 | 负责人 | 调度详情 |",
        "|--------|------|-----------|------|--------|--------|----------|",
    ]
    for t in TASKS_V2:
        lines.append(f"| {t['id']} | {t['name']} | M1/{t['stage']} | 待开发 | P0 | main | [详情](#{t['id'].lower()}-调度) |")
    lines.append("")
    for t in TASKS_V2:
        tid, stg = t["id"], t["stage"]
        imp = []
        if t["impact_ui"] != "无":
            imp.append(f"前端/原型：{t['impact_ui']}")
        if t["impact_api"] != "无":
            imp.append(f"服务端/API：{t['impact_api']}")
        if t["impact_data"] != "无":
            imp.append(f"模型/存储/数据：{t['impact_data']}")
        imp_full = "；".join(imp) if imp else "无"
        out_str = "、".join(t["output_p"])
        lines.extend([
            f'<a id="{tid.lower()}-调度"></a>',
            f"### {tid} 调度",
            "",
            "- **拓扑 / 来源**：分离式 / PRD",
            f"- **影响位置**：{imp_full}",
            f"- **依赖任务/契约**：{t['deps']}",
            f"- **顺序/并行条件**：{t['order']} 项目 `multi_agent: false`，单 Agent 串行执行（任务编号顺序即推荐执行顺序），无并行派发。",
            f"- **阶段任务文档**：[STEP-{stg}.md 中 {tid} 章节](tasks/M1/STEP-{stg}.md#{tid.lower()})",
            f"- **预期产出 / 实际产出 / 验证证据**：预期产出：{out_str}；实际产出：未产生（待开发）；验证证据：未验证（步骤 4 计划阶段尚未执行；执行后归档至 `{t['evid_dir']}` 并在所属阶段 STEP「验证与验收」回填实际证据链接）",
            f"- **阻塞 / 下一步**：{t['block_next']}",
            f"- **正式验收记录**：未提交（归属步骤 {stg} 阶段整体验收；该阶段提交修订时在上方「阶段/切片验收记录」建立链接，此处不另填用户结论）",
            "",
        ])
    return "\n".join(lines)


def material_list() -> list[tuple[str, str]]:
    mats = [
        ("docs/prd/prd.md", "版本 `v0.7`（定稿冻结，未修改）"),
        ("docs/rules/project-rules.md", "项目规则（现行生效版，未修改）"),
        ("docs/info/dev/dev-info.md", "`v1.1`（步骤 3 生效环境基线，本次未修改）"),
        ("docs/tech/tech-arch.md", "`v1.1`（步骤 3 生效架构基线，本次未修改）"),
        ("docs/tech/api-contract.md", "`v1.1`（全局 API 契约与数据字典，本次未修改；5B 将在其内追加第 6 节细化）"),
        ("docs/tech/INDEX.md", "tech 域索引（未修改）"),
        ("docs/tech/research/tech-stack-selection.md", "`v1.1`（选型与依赖门控权威记录，未修改）"),
        ("docs/tech/arch/ADR-001-前后端技术栈与本地资源打包选型.md", "`ADR-001`（`已接受`，未修改）"),
        ("docs/tech/arch/ADR-002-无持久化会话模型与受控临时资源生命周期.md", "`ADR-002`（`已接受`，未修改）"),
        ("docs/tech/arch/ADR-003-本地交付运行形态与端口约定.md", "`ADR-003`（`已接受`，未修改）"),
        ("docs/tech/arch/ADR-004-安全出站抓取固定IP连接与内容沙箱防线.md", "`ADR-004`（`已接受`，未修改）"),
        (".gitignore", "根忽略规则（未修改；已核实 `docs/test/evidence/` 未被忽略）"),
        ("docs/plan/project-dev-plan.md", "修订：M1 高层里程碑计划（更新为 URL 切片开发期验证窗口与 52 任务说明，未复制任务状态）"),
        ("docs/plan/tasks/M1/STEP-5A.md", "修订：5A 3 个任务（`T-001`～`T-003`，补充 `manual-css` 标记语义与去噪开关原型）"),
        ("docs/plan/tasks/M1/STEP-5B.md", "修订：5B 3 个任务（`T-004`～`T-006`，补 5s 探测/取消提示、请求 strict 响应 strip、9+12 枚举映射与上游契约张力澄清）"),
        ("docs/plan/tasks/M1/STEP-5C.md", "修订：5C 21 个拆细任务（`T-007`～`T-021` 与 `T-027`～`T-032`，拆细原超大任务、全字段对齐、补两个去噪开关分支）"),
        ("docs/plan/tasks/M1/STEP-5D.md", "修订：5D 12 个任务（`T-022`～`T-026` 与 `T-033`～`T-039`，含 URL 早期验证 `T-026`、后端拆细与 2.5/2.6 安全头超时限额补全）"),
        ("docs/plan/tasks/M1/STEP-6.md", "修订：步骤 6 3 个任务（`T-040`～`T-042`，正式汇合回归 + `sourceRef.key`/`ExportIo` 对齐）"),
        ("docs/plan/tasks/M1/STEP-7.md", "保留：步骤 7 系统联调 2 个任务（更新任务引用编号与阶段顺序）"),
        ("docs/plan/tasks/M1/STEP-8.md", "修订：步骤 8 6 个任务（含 71 场景映射、H-18 基准、独立回读与安全头/25MB 安全断言补全）"),
        ("docs/plan/tasks/M1/STEP-9.md", "保留：步骤 9 运行交付 2 个任务（更新任务引用编号与门控说明）"),
    ]
    return mats


def render_m1_4_r2_record(now_hm: str) -> str:
    import os
    mat_lines = []
    for rel, desc in material_list():
        link = os.path.relpath(ROOT / rel, start=PROGRESS_PATH.parent).replace("\\", "/")
        h = hashlib.sha256((ROOT / rel).read_bytes()).hexdigest()
        mat_lines.append(f"  - [{rel}]({link})：{desc}，SHA256：`{h}`")

    return f"""<a id="m1-4-r2"></a>
### M1-4-r2

- **里程碑/交付版本 / 技术阶段**：M1 / v1.0.0（候选版本） / 步骤 4（任务拆解与开发计划，复核后全量修订重提）
- **提交时间 / 范围**：2026-12-24 {now_hm}（UTC+8） / 关联前次提交：[M1-4-r1](#m1-4-r1)（2026-12-24 18:09 经只读复核发现问题，按 `22-stage-gates.md`「待验收提交失效」作废转 `进行中 + 未提交`；`M1-4-r1` 原记录、原结论字段与原不可变快照 `docs/test/evidence/M1/M1-4-r1/submission-snapshot/` 完整保留未覆盖）。本次按用户明确选择的**选项 A**（原话：“选项 A，全量修订并拆细超大任务，同时把 URL 真实链路验证前置”）全量重编里程碑计划与任务池：共 **52** 个任务（`T-001`～`T-052`），分布为 `5A` 3、`5B` 3、`5C` 21、`5D` 12、步骤 6 3、步骤 7 2、步骤 8 6、步骤 9 2；来源全 `PRD`、优先级全 `P0`、负责人全 `main`、状态全 `待开发`、单 Agent 串行。**未修改冻结 PRD 与契约/架构基线文档，未写业务源码，未初始化 `web/package.json` 或 `server/pyproject.toml`，未执行 Git 提交。**
- **11 项复核问题修复闭环对照（全部闭环）**：
  - **H-1（模型字段名/结构错配）**：按 `api-contract.md` 数据字典机械对齐——`ConversionResult` 严格 9 字段（`rawBodyMarkdown`/`metadataBlock`/`FunnelMetrics` 等，见 `T-016`）；`ImageSourceRef` 统一 `{{ type, key }}` 并补 data 旁表 `Map`（`T-015`/`T-041`）；补 `relativePath`/`fromCache`/`batchId` 映射与 `ImageAsset` 全部 12 字段回填（`T-008`/`T-015`/`T-023`/`T-037`）；`TempResourceRecord` 对齐 12 字段（`resourceSetId`/`sha256`/`sourceUrlHash`/`state` 与 4 个 `originKind` 枚举，`T-033`）；`ExportArtifact` 9 字段与 `imageSummary` 5 键（`localReady`/`embedded`/`keptOnline`/`removed`/`inlinedBytes`，`T-027`）；`manualBackup` 归位 `SessionState` 顶层（`T-018`/`T-006`）。
  - **H-2（`uid` 与 `category` 枚举）**：`uid` 统一纯数字字符串 `"1".."N"`（`T-009`）；`RemovedRegion.category` 严格限定契约 9 枚举（补 `manual-css` 区分浅灰提示，范围归因统一 `scope`；Step 1/2 删 script 不写入 `removedRegions`，见 `T-011`/`T-012`/`T-030`）。
  - **H-3（两个去噪开关漏逻辑）**：补全 `denoiseHiddenFloat`（控制悬浮挂件与 `.sr-only` 清理但保留隐藏副本防重复底线）与 `denoiseFeatureDensity`（控制 Step 5④）分支及 true/false 对照单测（`T-011`/`T-028`/`T-008`）。
  - **H-4（API-4 顺序与缓存生命周期）**：后端并发结果按请求索引槽位归位保证顺序一一对应与 `clientKey` 双保险、前端按 `clientKey` 合并（`T-037`/`T-015`）；缓存命中按契约 L425 复制到新 `batchId` 目录生成新 `resourceId` 独立 TTL 并标 `fromCache=true`，策略重查失败直接记失败（`T-033`/`T-037`）。
  - **H-5（2.5/2.6 安全头/超时/限额漏项）**：补齐 `Referrer-Policy: no-referrer`、`X-Frame-Options: SAMEORIGIN`、JSON `no-store`、`/assets/*` `immutable` 与 `index.html` `no-cache`（`T-038`/`T-049`）；补齐分接口客户端超时（2s/18s/35s/150s/15s）与 5s 健康探测（`T-008`/`T-017`/`T-019`）；补齐 JSON 请求体 25MB 上限与出站全局信号量 20（`T-023`/`T-024`/`T-038`）。
  - **中-1（`prefs` 行为冲突与白黑名单）**：改为 `safeParse` 失败删键回默认并一次性轻提示、`QuotaExceededError`/`SecurityError` 静默降级，补全 `splitRatio`/`leftView`/`rightView`/`preset`/两去噪开关白名单与 `allowPrivate`/`imageMode` 黑名单（`T-008`/`T-018`）。
  - **中-2（响应 zod 与 `ErrorBody` 边界）**：明确后端请求 `extra="forbid"` 而前端响应 `zod` 默认剥离未知键向前兼容（`T-005`/`T-008`/`T-017`）；区分服务端 `ErrorBody.requestId` 必填非空与前端 `ApiError.requestId: string | null`（`T-005`/`T-017`/`T-023`）。
  - **中-3（编码/title/baseUrl 细节）**：补 `forcedCharset` 的 `gb2312` 别名归一、`utf-8-sig`/`utf-16` BOM 解码与 `META_CHARSET_MISMATCH` 冲突警告及 `WarningItem` 9 枚举精确映射（`T-025`）；`title` 无值返回 `null`（`T-025`）；`.html` 按 `canonical`→`og:url`→注释、`.zip` 按注释→`canonical`→`og:url` 各自正确顺序（`T-035`）。
  - **中-4（上游契约两处张力设防）**：在 5B `T-005` 第 6 节非破坏性澄清 `INVALID_PARAMS` 空文件 400/参数错 422 且禁止全局 `code→status` 覆盖（`T-023`/`T-035` 落实）与单内嵌资源 >10MB 跳过登记警告不抛 500（`T-035` 落实）。
  - **中-5（超大任务粒度）**：拆细原 `T-017`、`T-019`、`T-020`、`T-021`、`T-027`、`T-028`（以及流水线准备/范围段内聚重组为四段），将任务由 43 个调整为 **52 个**，使每个任务聚焦单一可验证交付物（任务卡数据体量从原最大约 12.3KB 全部压至合理规模）。
  - **中-6（URL 真实验证时点）**：采用规则「业务切片的真实链路验证」前置机制，新增 `T-026` 早期真实链路验证任务（在 5B 通过后先完成前端 `T-007`～`T-021` 与后端 `T-022`～`T-025` 最小闭环即执行真实联调，不等待全部 UI 和后端模块写完）；如实说明：因拆细后各模块均不可再合并回大块，首次完整流水线真实端到端验证落点为第 **26** 个任务（`T-026`），较原第 31 个任务提前 5 个任务（且原 5C 需先全部完成并依赖 Mock 页才能联调，现最小壳与 API 层提前独立就位、默认直绑真实 `httpAdapter`，后续 26 个非 URL 模块任务均在该真实链路验证通过之后才继续开发）。`T-026` 仅为开发期检查点，5C/5D 随后仍各自独立整阶段验收一次，正式步骤 6 仍严格在 5C 与 5D 均通过后启动。
- **基线与验收材料**：
  - 仓库检出基线：`main` 分支 HEAD `4bbe4aae5af82bd9dd09571004945b943468a9e8`（本流程未执行任何 Git 操作）。**不可变提交快照目录**：`docs/test/evidence/M1/M1-4-r2/submission-snapshot/`（保存下列全部材料与写入本记录后的 `project-progress.md` 副本及 `manifest.json`）。本地持久保留、未执行 Git 提交，不宣称已推送或跨机备份。
{chr(10).join(mat_lines)}
  - [project-progress.md](project-progress.md)：当前提交版本已完整快照于 `submission-snapshot/docs/plan/project-progress.md`，其 SHA256 记录在 [manifest.json](../test/evidence/M1/M1-4-r2/submission-snapshot/manifest.json) 中（避免文件自哈希循环），快照与磁盘三方哈希一致已由终检脚本回读核对。
- **验证证据**：
  - **官方只读脚本（真实执行 exit 0）**：`check_local_secrets.py --root .`（`docs/secrets/` 忽略合规）与 `check_project_info.py --root . docs/info/dev/dev-info.md` 全部 exit 0。
  - **文档链接/锚点/表格/数据字典/PRD 哈希检查**：持久 `doc_check.py` 对全部 21 个交付/基线文件检查 `errors=0`，PRD SHA256 恒为 `5d0668b3a0d640a84784837504ef084030889c73afe8d6b05cdfb20b0e0fc480`。
  - **新增数据字典字段/枚举自动比对终检**（`verification/check_contract_alignment.py`）：从 `api-contract.md` 数据字典动态解析 `ConversionResult`（9）、`FunnelMetrics`（6）、`ImageAsset`（12）、`ImageItemResult`（11）、`ImageBatchResponse`（3）、`HealthResponse`、`TempResourceRecord`（12）、`ExportArtifact`（9）、`RemovedRegion`（4 字段 + `category` 9 枚举）、`WarningItem.code`（9）与 `QualityWarning.code`（12）字段/枚举集合，逐一向对应任务卡核对零遗漏；同时断言旧错误写法（`rawMarkdown`/`sourceRef.ref`/`u-1`/`mode-crop`/`inlinedCount`/`setId` 字段名/“逐键过滤”/顶层 `manualBackup` 错位等）在全部任务卡与任务池中 0 残留，且 2.5/2.6 安全头与超时/限额/开关关键词全部存在。
  - **跨文档一致性终检**（`verification/check_tasks_v2.py --expect-submit`）：52 个任务 `T-001`～`T-052` 总表/调度块/STEP 章节/锚点四向一一对应无孤儿；状态全 `待开发`、优先级 `P0`、负责人 `main`、来源 `PRD`；`deps` 引用 T 编号均严格小于当前编号（无环）；STEP 无禁止维护字段、7 列验证表第 6 列如实为 `未验证`；`P0-1`～`P0-10` 均有 5C/5D 实现任务承接；从冻结 PRD 实测 71 场景数不变；`M1-4-r1` 失效事件与原不可变快照哈希未篡改核对通过；`web/` 与 `server/` 目录为空；`git check-ignore` 确认本轮持久归档文件 0 个被忽略。
  - **快照一致性与未验证声明**：`M1-4-r2` 快照三方哈希一致且快照内自包含链接可解析；全部验证日志与可复跑脚本归档于 `docs/test/evidence/M1/M1-4-r2/verification/`。本阶段为规划修订，**未执行任何业务单元测试、71 场景测试、性能测试或安全渗透测试**。
- **请用户判断**：
  1. 确认本次复核修订（52 个任务粒度、11 项问题修复与 `T-026` URL 切片早期真实链路验证窗口安排）达到预期，是否验收通过。
  2. 知悉 URL 首次完整流水线真实端到端验证落点为 `T-026`（第 26 个任务，早于原第 31 个任务；原因如上：拆细后前端 15 个聚焦任务与后端 4 个 URL 安全任务构成最小可运行闭环，不可为凑编号重新合并成大任务）。5C 与 5D 整阶段验收仍各自独立进行，正式步骤 6 在两者均通过后开始。
  3. 知悉步骤 9 编排原则不变：届时（步骤 8 通过后）按 `22-stage-gates.md` 第三节提交本地运行交付适用性依据供用户确认，步骤 4 不预签不适用/豁免。
- **结论 / 用户反馈 / 通过时间**：待结论 / 无 / 无
- **提交事件**：2026-12-24 {now_hm}（UTC+8）在完成选项 A 全量修订、通过全部官方脚本与新增契约字段/枚举自动比对终检并生成 `docs/test/evidence/M1/M1-4-r2/submission-snapshot/` 不可变持久快照后，提交步骤 4 复核修订验收；阶段 4 转为 `待验收 + 待结论`。停在步骤 4 完成点，不自动进入 5A 或任何编码/依赖初始化工作。
"""


def update_progress(submit: bool, now_hm: str) -> None:
    text = PROGRESS_PATH.read_text(encoding="utf-8")

    # 1. 当前入口
    a, b = text.index("## 当前入口"), text.index("## 待办与下一步总览")
    if submit:
        cur = f"""## 当前入口

| 交付线 / 版本 | 能试什么、从哪里进入 | 预期结果 | 已知限制 / 待决定事项 | 下一验收节点 | 依据 / 更新时间 |
|---|---|---|---|---|---|
| M1 / v1.0.0（未开始编码） | 尚无可运行应用；复核修订版计划已产出：[project-dev-plan.md](project-dev-plan.md) 与 8 个阶段入口（52 个任务卡）供审阅 | 审阅修订后的任务拆解、契约字段对齐与 URL 切片早期真实验证编排；通过后作为 5A～9 执行基线 | 处于步骤 4 `待验收 + 待结论`；无业务代码可试用，71 场景/性能/安全测试均未执行 | 步骤 4 修订版（`M1-4-r2`）用户验收 | [M1-4-r2](#m1-4-r2)（前次 [M1-4-r1](#m1-4-r1) 已失效保留历史），更新于 2026-12-24 {now_hm}（UTC+8） |

**Agent 接手**：先读 `docs/rules/project-rules.md` 与本页，再读 [project-dev-plan.md](project-dev-plan.md) 与「任务池」。步骤 1-2、步骤 3 已验收通过；步骤 4 原提交 `M1-4-r1` 因复核问题失效（已保留原记录与快照），本次按用户选项 A 完成全量修订并提交 [M1-4-r2](#m1-4-r2) 等待用户验收。**在用户明确给出 `M1-4-r2` 验收通过结论并授权进入 5A 前，不得启动 5A、写业务源码、初始化 `web/package.json` 或 `server/pyproject.toml` 与锁文件。** 后续实施时须注意：本任务池编号 `T-001`～`T-052` 即单 Agent 推荐执行顺序（含 5B 通过后 `T-007`～`T-026` 的 URL 切片最小闭环与 `T-026` 开发期真实链路验证窗口，期间 5C/5D 均保持 `进行中 + 未提交`；随后先完成并整阶段验收 5C，再完成并整阶段验收 5D，最后进入步骤 6）。

"""
        stage4 = f"| 4 | 任务拆解 | 待验收 | 待结论 | [M1-4-r2](#m1-4-r2)（2026-12-24 {now_hm} 提交复核修订；前次 `M1-4-r1` 已失效保留） |"
        todo_rows = f"""| 类型 | 编号 | 一句话 | 对下一步的影响 | 链接 |
|---|---|---|---|---|
| 阶段门控 | M1-4-r2 | 步骤 4 复核修订版（52 个拆细任务、契约字段对齐与 URL 早期真实验证前置）已提交验收 | 阻塞步骤 5A 启动；待用户对 `M1-4-r2` 明确验收通过并授权进入 5A 后从 `T-001` 执行 | [M1-4-r2](#m1-4-r2) |
| 任务 | T-001 | 设计 Token、色彩对比度与基础组件样式原型（52 个待开发任务详见任务总表） | 前置未满足（待 `M1-4-r2` 验收通过与 5A 启动授权） | [详情](#t-001-调度) |"""
        gate = f"- **当前阶段门控**：步骤 1-2 与步骤 3 均已验收通过。阶段 4 原提交 `M1-4-r1` 已于 18:09 失效，当前修订版提交 `M1-4-r2` 处于 `待验收 + 待结论`（2026-12-24 {now_hm}）；用户此前的选项 A 授权仅覆盖步骤 4 修订与重提，**不含进入步骤 5A、写业务源码、初始化包清单或 Git 提交的授权**。须待用户对 `M1-4-r2` 明确验收通过并授权进入 5A 后方可继续。"
    else:
        cur = text[a:b]  # 默认预检模式保持 step1 写入的当前入口
        stage4 = f"| 4 | 任务拆解 | 进行中 | 未提交 | `M1-4-r1` 已失效；选项 A 修订产物预检中（尚未提交 `M1-4-r2`） |"
        todo_rows = """| 类型 | 编号 | 一句话 | 对下一步的影响 | 链接 |
|---|---|---|---|---|
| 当前阶段任务 | 步骤 4 修订预检 | 生成 52 个拆细任务与契约对齐修订稿并执行预检 | 预检全过后生成 `M1-4-r2` 快照并提交验收 | [阶段推进概览](#阶段推进概览) |"""
        gate = "- **当前阶段门控**：阶段 4 处于 `进行中 + 未提交`（选项 A 修订稿预检阶段）；未获修订验收通过前不得启动 5A 或写业务源码。"

    text = text[:a] + cur + text[b:]
    ts = text.index("| 类型 | 编号 | 一句话 | 对下一步的影响 | 链接 |")
    te = text.index("## 项目概览")
    text = text[:ts] + todo_rows + "\n\n---\n\n" + text[te:]
    text = re.sub(r"\| 最后更新 \| [^\n]*\|", f"| 最后更新 | 2026-12-24 {now_hm}（UTC+8） |", text, count=1)
    text = re.sub(r"^\| 4 \| 任务拆解 \|[^\n]*\|$", stage4, text, count=1, flags=re.M)
    gp = text.index("- **当前阶段门控**：")
    ge = text.index("\n", gp)
    text = text[:gp] + gate + text[ge:]

    # 2. 验收记录：清理已有旧 r2（幂等），submit 时在 ## 用户确认记录 前插入新 r2（保留 r1 原块不动）
    if '<a id="m1-4-r2"></a>' in text:
        rs = text.index('<a id="m1-4-r2"></a>')
        # 往前吃掉紧邻的分隔线
        pre = text[:rs].rstrip()
        if pre.endswith("\n---"):
            pre = pre[:-4].rstrip()
        # r2 块结束于紧随的 --- 分隔线
        rend = text.index("\n---\n", rs)
        text = pre + text[rend:]
    if submit:
        uc = text.index("## 用户确认记录")
        before_uc = text[:uc].rstrip()
        if before_uc.endswith("---"):
            before_uc = before_uc[:-3].rstrip()
        r2_block = render_m1_4_r2_record(now_hm).rstrip()
        text = before_uc + "\n\n---\n\n" + r2_block + "\n\n---\n\n" + text[uc:]

    # 3. 任务池与模块索引（替换旧任务池段到风险与阻塞）
    ps = text.index("## 任务池")
    rb = text.index("## 风险与阻塞")
    pre_pool = text[:ps].rstrip()
    if pre_pool.endswith("---"):
        pre_pool = pre_pool[:-3].rstrip()
    pool_mod = render_task_pool_v2() + "\n---\n\n" + v1.render_module_index()
    text = pre_pool + "\n\n---\n\n" + pool_mod + "\n\n---\n\n" + text[rb:]

    # 4. 进度快照：保留第 1 条（14:04 步骤 3 验收快照），重建后续历史快照条目
    ss = text.index("\n## 进度快照")
    old_snap = text[ss:]
    first_h3 = old_snap.index("\n### ") + 1
    next_h3 = old_snap.find("\n### ", first_h3 + 1)
    s1_block = old_snap[first_h3:next_h3 if next_h3 != -1 else len(old_snap)].rstrip()

    s_invalidate = f"""### 2026-12-24 18:09 进度快照

**当前进度**：步骤 4 原提交 `M1-4-r1` 经用户要求的独立检查复核发现 11 项实质问题，按「待验收提交失效」作废，进入选项 A 全量修订。

**已完成**：
- 完成只读复核（对照数据字典与架构，查明字段/枚举错配、开关/超时/安全头漏项、任务粒度与 URL 验证时点问题）；登记用户选项 A 授权（“全量修订并拆细超大任务，同时把 URL 真实链路验证前置”）。

**进行中**：
- 步骤 4 计划与任务池全量修订（52 个任务，单 Agent 串行）。

**下一步**：
- 修订完成后通过全部终检并提交 `M1-4-r2` 验收。

**风险与阻塞**：
- 步骤 4 待验收门控重新生效（`M1-4-r2` 未提交前不启动 5A）；`M1-4-r1` 历史记录与原快照保留可追溯。

**关键决策/变更**：
- 用户确认选项 A：拆细超大任务保持单卡单一可验证交付物，并利用「业务切片的真实链路验证」规则将 URL 切片早期真实链路验证前置（不合并 5C/5D 整阶段验收）。

**验证与验收状态**：
- `M1-4-r1` 快照哈希回读确认未被篡改；PRD 冻结哈希不变；尚未编写业务代码。"""

    s2 = f"""### 2026-12-24 {now_hm} 进度快照

**当前进度**：步骤 4 复核修订版已提交验收（`M1-4-r2`）；里程碑 M1 任务池共 52 个拆细任务（全部 `待开发`，完成 0/52）。

**已完成**：
- 按选项 A 完成 11 项复核问题全部修复与任务拆细（43 → 52 个）；新增数据字典字段/枚举自动比对终检并全部通过；生成不可变持久快照 `docs/test/evidence/M1/M1-4-r2/submission-snapshot/`。

**进行中**：
- 无开发中业务任务（停在步骤 4 阶段验收门控）。

**下一步**：
- 等待用户审阅 `M1-4-r2` 验收摘要并明确给出验收结论与进入 5A 授权；通过后从 `T-001` 按编号顺序执行。

**风险与阻塞**：
- 当前唯一门控为 `M1-4-r2` 待用户验收（阶段 4 `待验收 + 待结论`），阻塞 5A 启动。

**关键决策/变更**：
- 采用 URL 切片最小闭环与 `T-026` 早期真实链路验证窗口（期间 5C/5D 均 `进行中 + 未提交`，不合并验收）；5C 先整阶段验收后再完成 5D 剩余并整阶段验收，均通过后才进正式步骤 6。

**验证与验收状态**：
- 文档终检、52 任务一致性检查、数据字典字段/枚举自动比对、官方只读脚本与快照三方哈希回读全部通过；业务功能、71 场景、性能与安全测试均未执行（规划阶段）。"""
    snaps = [s for s in [s1_block, s_invalidate] + ([s2] if submit else [])]
    text = text[:ss].rstrip() + "\n\n---\n\n## 进度快照\n\n" + "\n\n".join(snaps) + "\n"
    PROGRESS_PATH.write_text(text, encoding="utf-8")


def main() -> None:
    submit = "--submit" in sys.argv
    now = datetime.datetime.now().astimezone().strftime("%H:%M")
    TASKS_DIR.mkdir(parents=True, exist_ok=True)
    DEV_PLAN_PATH.write_text(render_dev_plan(), encoding="utf-8")
    for stg in STAGE_META:
        (TASKS_DIR / f"STEP-{stg}.md").write_text(v1.render_step(stg), encoding="utf-8")
    update_progress(submit, now)
    print(f"WROTE v2 docs: 52 tasks, submit={submit}, time={now}")


if __name__ == "__main__":
    main()
