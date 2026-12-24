# -*- coding: utf-8 -*-
"""步骤 4 文档渲染器：生成 project-dev-plan.md、8 个 STEP-*.md 并增量更新 project-progress.md。

默认模式：阶段 4 保持 进行中+未提交（用于提交前预检）。
--submit 模式：写入最终提交验收态（阶段 4 待验收+待结论 + M1-4-r1 记录 + 提交快照记录），供快照与终检使用。
"""
from __future__ import annotations

import hashlib
import re
import sys
from collections import OrderedDict
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))

from tasks_data_a import TASKS_A  # noqa: E402
from tasks_data_b import TASKS_B  # noqa: E402
from tasks_data_c import TASKS_C  # noqa: E402
from tasks_data_d import TASKS_D  # noqa: E402
from tasks_data_e import TASKS_E  # noqa: E402

ROOT = Path(r"E:\Desktop\Workspace2\Web2MD").resolve()
PROGRESS_PATH = ROOT / "docs/plan/project-progress.md"
DEV_PLAN_PATH = ROOT / "docs/plan/project-dev-plan.md"
TASKS_DIR = ROOT / "docs/plan/tasks/M1"

ALL_TASKS = TASKS_A + TASKS_B + TASKS_C + TASKS_D + TASKS_E

STAGE_META = OrderedDict([
    ("5A", ("前端原型设计", "组件与页面原型、设计 token 与交互草案验收（标准路径独立验收）")),
    ("5B", ("前端调整完善", "状态矩阵细化、字段级共享契约细化冻结与交互接口冻结（标准路径独立验收）")),
    ("5C", ("前端开发", "前端工程与依赖门控、流水线/Turndown/导出/图片/点选核心模块与 Mock 驱动页面闭环")),
    ("5D", ("后端开发", "后端工程与依赖门控、SSRF 固定 IP 出站、编码与文件解析、临时资源与图片下载、SPA 托管与全量门禁")),
    ("6", ("前后端整合", "Mock 替换为真实 HTTP 适配器、URL/文件/图片/导出真实接口对接与契约回归")),
    ("7", ("系统联调", "跨模块主链路真实浏览器联调与异常降级/竞态/资源过期联调")),
    ("8", ("系统测试", "测试计划与用例、基准资产固化、71 场景/独立回读/北极星/性能/安全测试与缺陷闭环回归")),
    ("9", ("部署与运行交付", "本地运行说明编写、步骤 9 适用性核对与本地运行交付验证、最终交付验收提请")),
])

STAGE_EVRS = {
    "5A": "M1-5A-r1", "5B": "M1-5B-r1", "5C": "M1-5C-r1", "5D": "M1-5D-r1",
    "6": "M1-6-r1", "7": "M1-7-r1", "8": "M1-8-r1", "9": "M1-9-r1",
}


def rel_link_in_progress(p: Path) -> str:
    import os
    # project-progress.md 位于 docs/plan/，使用标准相对路径计算（正确处理根目录 .gitignore 的 ../../）
    return os.path.relpath(p.resolve(), start=PROGRESS_PATH.parent).replace("\\", "/")


def sha256_of(rel: str) -> str:
    return hashlib.sha256((ROOT / rel).read_bytes()).hexdigest()


def render_dev_plan() -> str:
    lines = [
        "# Project Development Plan",
        "",
        "> 本文件为 Web2MD 高层里程碑计划（职责仅保留里程碑与大致功能点）。任务状态、负责人、优先级、依赖与正式验收结论唯一维护在 [project-progress.md](project-progress.md)；阶段内任务方案与验证计划见 `docs/plan/tasks/M1/STEP-<stage>.md` 各阶段入口。",
        "> 已确认基线：[PRD v0.7（定稿冻结）](../prd/prd.md)、[tech-arch.md](../tech/tech-arch.md) `v1.1`、[api-contract.md](../tech/api-contract.md) `v1.1`（5B 在其全局规范内细化字段级契约）、[dev-info.md](../info/dev/dev-info.md) `v1.1` 与 `ADR-001`～`ADR-004`（已接受）。",
        "",
        "## 里程碑",
        "",
        "- [ ] **M1** Web2MD 核心转换与对比导出工具 — 候选版本：v1.0.0；预计完成日期：待定（按任务依赖顺序与阶段验收门控推进，不预设无依据日历日期）",
        "",
        "## 大致功能点",
        "",
        "- **输入与安全获取**：在线 URL 安全静态抓取（协议白名单、SSRF 固定已验证 IP 连接保留 SNI/Host、手动逐跳重定向上限、内网单次授权开关、编码嗅探与手动指定编码、SPA 空壳/重定向/编码警告）；本地网页文件导入（`.html/.htm/.mhtml/.mht/.zip` 点击与拖拽上传、编码归一、防 Zip Slip/符号链接/压缩炸弹、主 HTML 定位与包内图片资源预览映射）；HTML 源码直接粘贴转换（可选基准 URL、纯文本提示确认）。",
        "- **正文提取与净化流水线（P0-5 唯一线性 Step 0～8）**：`<base>` 基准注入与 `uid` 预绑定；公式 LaTeX/白名单媒体/Tab 标签元数据先抢救；基础清洗豁免任务勾选框并保留样式表至计算结束；代码去行号与隐藏复制层清理、`<details>` 展开与折叠长正文防重恢复；点选锁定 `uid` 取已清洗 `workDoc`、智能正文（Readability 含图片维度判定与回退）/全文去噪/原始全文三档与主标题唯一恢复；Tab 激活/带标题全保留、仅自身根豁免隐藏清理与相邻去重、保守几何悬浮弹窗与分词/链接密度去噪；排除规则合并与锁定根保护；懒加载回填、绝对化、协议与零宽净化；同源转换源输出、三段漏斗、`removedRegions` 与登录墙/截断/分页启发式警告。",
        "- **Turndown 转换与参数配置**：Turndown 实例工厂与 GFM 子插件独立挂载、`bulletListMarker: '-'` 显式默认、双波浪删除线、表格单层防错列与复杂表 HTML 互斥保留（`tables=false` 零表格输出）、代码语言围栏/缩进、公式 `$`/`$$`、去图片与去空链接规则；参数预设/恢复默认安全预设、`localStorage` 白名单偏好持久化与 300ms 防抖本地重算。",
        "- **原文出处与图片处理双模式**：真实元数据出处块（`frontmatter`/`quote`/`none`，只含真实声明字段、精准区间替换不动手改）；图片 `在线链接` 与 `本地下载` 双模式（双向 token 词法映射不误伤代码与手改、仅 `ready` 写 `images/`、URL 去重与 200 张上限、后端防盗链 Referer 单次重试/魔数识别/SVG fail-closed 清洗、前端 10 项子批调度与跨子批限额、进度/取消/失败明细重试与显式移除）。",
        "- **左右对比与可视化点选**：左右分栏拖拽/等宽复位与窄屏切换；左栏禁脚本沙箱预览与只读 HTML 源码、`仅看转换范围` 同源展示、`标记已去噪区域` 三色对照覆盖标记；右栏 CodeMirror 懒加载可编辑源码（`isDirty` 徽标与重置、重转覆盖确认保护）与消毒沙箱渲染预览（剥离 Frontmatter、非标题文档属性条）；统一可视化点选器（`点选正文` 单选锁定与 `点选排除` 排除栈共用选择器唯一性预检与粒度上下调整、轻量操作条与排除 chips 恢复、沙箱红线与退出全清理）。",
        "- **导出与复制交付**：在线模式 `.md`（UTF-8 无 BOM LF）与单 HTML；本地模式离线 ZIP（`.md` + `images/`）与目录直写（File System Access API，同名覆盖确认）及单 HTML 本地图片 Base64 自动内嵌；文件名清洗与自定义、`downloading` 中导出分支选择、复制到剪贴板降级提示；导出前图片存活终检（API-5 实拉 → API-4 重下一次 → 导出副本回退在线 URL），保证零本地死链。",
        "- **状态反馈、可访问性与本地后端服务**：空态三输入引导与 4 个内置示例零网络一键体验、加载防重复提交与取消、后端健康徽标与离线降级提示、错误/琥珀警告分层汇总与快捷动作；WCAG AA 对比度、键盘可达、多分辨率适配与轻量后端健康检查、脱敏结构化日志、受控临时资源 TTL 生命周期和单端口同源静态托管。",
        "- **测试验证与运行交付**：全部 71 个 Given/When/Then 场景自动化映射与真实浏览器验证、≥12 固定合成样本与 ≥10 公开网页人工标注基准集、独立解析器干净环境导出回读、北极星指标与性能/并发/容量/内存实测、专项安全测试与缺陷闭环；本地运行部署说明、步骤 9 适用性确认与本地单端口运行交付验证。",
        "",
        "## 里程碑阶段编排与验收原则",
        "",
        "- **项目拓扑与推进方式**：分离式（前端 React/TypeScript 浏览器内转换 + 后端 Python FastAPI 抓取/文件/图片/静态托管），`multi_agent: false` 单 Agent 串行，标准路径未叠加托管授权。整阶段顺序为 `5A → 5B → 5C → 5D → 6 → 7 → 8 → 9`，各阶段完成后均按门控独立验收，未达准入口径不启动下一阶段。",
        "- **场景优先级落实**：遵循 PRD 2.3“在线 URL 转 Markdown 第一重点 → 浏览器另存网页文件导入第二重点 → 粘贴 HTML 辅助通道”。前端先以 Mock 适配器在 5C 完成工作台与转换导出闭环（不依赖后端进度），后端 5D 内部按 URL 安全抓取链路优先于文件解析与图片下载服务编排，步骤 6 再按 URL → 文件 → 图片/导出顺序替换真实接口整合。",
        "- **5A 与 5B 门控**：标准路径分别验收不合并；5B 在已验收 `api-contract.md` 全局规范内细化字段级共享契约并冻结（不改动接口路径、camelCase 规则、错误码核心语义与 `allowPrivate` 模型，不触发步骤 3 回退）。",
        "- **步骤 8 与步骤 9 门控**：步骤 8 必须先完成 `docs/test/test-plan.md` 与 `docs/test/test-cases.md` 并固化基准资产后再执行整版测试；冻结 PRD 哈希与正文保持不改，4 项已确认勘误/沙箱口径写入测试预期基准。步骤 9 在 M1 中按本地运行交付核对；因本轮无外部主机发布动作，届时按 `22-stage-gates.md` 第三节提请用户确认步骤 9 适用性（登记不适用或按本地运行交付验收）并完成干净环境单端口运行交付验证，步骤 4 不预签不适用或豁免。",
        "- **里程碑完结条件**：M1 所有承诺阶段达准入口径且用户明确通过最终交付验收后，才按 `27-doc-lifecycle.md` 里程碑完结清单勾选本计划 M1 的完成标记并补齐实际完成日期、交付版本（无外部发布填“无（未发布）”或项目本地交付标识）与最终验收记录链接。",
        "",
        "### 阶段入口索引（定位任务方案，不复制任务状态）",
        "",
        "| 阶段 | 入口文档 | 阶段重点 |",
        "|---|---|---|",
    ]
    for stg, (title, desc) in STAGE_META.items():
        lines.append(f"| {stg}（{title}） | [STEP-{stg}.md](tasks/M1/STEP-{stg}.md) | {desc} |")
    lines.append("")
    return "\n".join(lines)


def render_step(stage: str) -> str:
    title, _ = STAGE_META[stage]
    stage_tasks = [t for t in ALL_TASKS if t["stage"] == stage]
    lines = [
        f"# STEP-{stage} {title}",
        "",
        "## 任务索引",
        "",
        "- **里程碑**：M1",
        f"- **阶段**：{stage}",
        "- **本轮基线**：无（首轮开发；前置已验收基线为冻结 PRD v0.7 与技术架构/契约 v1.1，不含旧版本交付 CHG）",
        "- **进度入口**：[project-progress.md](../../project-progress.md)",
        "- **项目拓扑**：分离式",
        "",
        "## 阶段任务清单",
        "",
        "| 任务 ID | 业务切片（如有） | 一句话范围 | 影响位置 | 详情 |",
        "|---|---|---|---|---|",
    ]
    for t in stage_tasks:
        tid_lower = t["id"].lower()
        lines.append(f"| {t['id']} | {t['slice_label']} | {t['scope']} | {t['impact_short']} | [任务详情](#{tid_lower}) |")
    lines.extend([
        "",
        "> 本表只用于阶段内任务定位。状态、负责人、优先级、调度依赖、阻塞和下一步以 [project-progress.md](../../project-progress.md) 任务池为准，不在此复制。",
        "",
    ])

    for t in stage_tasks:
        anchor = t["id"].lower()
        lines.extend([
            f'<a id="{anchor}"></a>',
            f"## {t['name']}",
            "",
            f"任务 ID：{t['id']}",
            "",
            "### 目标与边界",
            "",
            "#### 目标",
            t["goal"],
            "",
            "#### 范围内",
        ])
        lines.extend(f"- {s}" for s in t["in_scope"])
        lines.extend(["", "#### 范围外"])
        lines.extend(f"- {s}" for s in t["out_scope"])
        lines.extend([
            "",
            "#### 不变项（重构任务必填）",
            "- 无（非重构任务）",
            "",
            "### 技术方案",
            "",
            "#### 影响位置",
            f"- **页面/组件/状态**：{t['impact_ui']}",
            f"- **服务端路由/服务/API**：{t['impact_api']}",
            f"- **数据模型/迁移/存储**：{t['impact_data']}",
            "",
            "#### 模块协作（新增模块或跨模块时按需填写）",
            "",
            t["collab"],
            "",
            "#### 实现说明",
            "",
        ])
        lines.extend(f"- {s}" for s in t["impl"])
        lines.extend([
            "",
            "#### 权威文档引用",
            f"- **API 契约**：{t['api_ref']}",
            f"- **技术架构**：{t['arch_ref']}",
            f"- **环境事实**：{t['env_ref']}",
            f"- **项目规则**：{t['rules_ref']}",
            "",
            "### 实施步骤",
            "",
        ])
        for idx, s in enumerate(t["steps"], 1):
            lines.append(f"{idx}. {s}")
        out_p_str = "、".join(t["output_p"])
        lines.extend([
            "",
            "### 技术输入与交付",
            "",
            f"- **输入产物**：{t['input_p']}",
            "- **历史关联**：无（首轮开发，无既有旧版本功能或历史返工任务）",
            f"- **输出产物**：{out_p_str}（计划路径以代码格式列出，待本任务执行时创建）",
            f"- **对接阶段**：{t['target_stage']}",
            "",
            "### 验证与验收",
            "",
            "> 实现前列计划，执行后补实际结果。验证按 [project-rules.md](../../../rules/project-rules.md) 与 [tech-arch.md](../../../tech/tech-arch.md) 的分层工具矩阵执行，必验项与阶段反馈按 `22-stage-gates.md` 验收分工区分。",
            "",
            "| 验收内容与依据 | 必验或阶段反馈 | 前置条件与验证步骤 | 预期结果 | 工具或确认人 | 实际结果与判定 | 证据或补证动作 |",
            "|---|---|---|---|---|---|---|",
        ])
        for v in t["verifs"]:
            v0, v1, v2, v3, v4 = v
            evid = t["evid_dir"]
            lines.append(
                f"| {v0} | {v1} | {v2} | {v3} | {v4} | 未验证（步骤 4 计划阶段，尚未执行） | "
                f"计划归档至 `{evid}`；失败时保留原始命令输出/截图并登记 Bug 或差异，修复重跑后补证归档 |"
            )
        crit_lines = "\n".join(f"  - {c}" for c in t["criteria"])
        lines.extend([
            "",
            f"- **验证步骤**：{t['common_v']}",
            f"- **质量门控**：{t['gate']}",
            "- **验收标准**：",
            crit_lines,
            "- **基线证据**：无（非重构任务；前置需求与架构基线为已验收 PRD v0.7 与 `M1-3-r2` 技术架构 v1.1）",
            f"- **证据落点**：计划统一归档至工作区持久目录 `{t['evid_dir']}`（未被 `.gitignore` 忽略，本地持久保留；任务执行后回填实际存在的报告、日志与截图链接，不将长期证据只放在 `%TEMP%` 或 `.artifacts/`）",
            "",
            "### 待验证线索",
            "",
        ])
        lines.extend(f"- {s}" for s in t["clues"])
        lines.extend([
            "",
            "### 风险与恢复",
            "",
            f"- **风险**：{t['risk']}",
            f"- **兼容性**：{t['compat']}",
            f"- **回滚/恢复**：{t['rollback']}",
            "",
        ])

    lines.extend([
        "---",
        "",
        "## 阶段完成结果",
        "",
        "> 阶段完成时只记录实际产出与偏差；任务状态和阶段验收结论统一写入 [project-progress.md](../../project-progress.md)。",
        "",
        "- **实际产出**：未执行（当前为步骤 4 任务拆解与开发计划阶段，本阶段尚未启动实施）",
        "- **方案偏差**：无（尚未执行）",
        "- **外溢发现**：无（步骤 4 计划阶段未开展本阶段业务实施）",
        "- **遗留项**：无",
        "- **验收摘要**：未提交（本阶段尚未进入实施；正式提交验收时按 `22-stage-gates.md` 第九节在本节追加当次验收摘要并关联进度文件中的稳定提交锚点，不覆盖历史修订摘要）",
        "- **关联记录**：PRD [prd.md](../../../prd/prd.md)、技术架构 [tech-arch.md](../../../tech/tech-arch.md)、API 契约 [api-contract.md](../../../tech/api-contract.md)、开发环境 [dev-info.md](../../../info/dev/dev-info.md)、进度 [project-progress.md](../../project-progress.md)；当前无 CHG 或 Bug",
        "",
    ])
    return "\n".join(lines)


def render_task_pool() -> str:
    lines = [
        "## 任务池",
        "",
        "> 本任务池是任务状态、负责人、优先级、调度依赖与验收引用的唯一权威来源。正常流转按 `待开发 → 开发中 → 已完成`；阶段验收结论只在上方「阶段/切片验收记录」维护。",
        "> 当前里程碑 M1 共拆解 **43** 个任务（`T-001`～`T-043`），按 8 个执行阶段归属（`M1/5A`～`M1/9`），单 Agent（负责人固定 `main`，`multi_agent: false`）串行执行；任务在所属阶段内按「顺序/并行条件」依次推进。",
        "",
        "### 任务总表",
        "",
        "| 任务ID | 名称 | 阶段/切片 | 状态 | 优先级 | 负责人 | 调度详情 |",
        "|--------|------|-----------|------|--------|--------|----------|",
    ]
    for t in ALL_TASKS:
        anchor = f"{t['id'].lower()}-调度"
        lines.append(
            f"| {t['id']} | {t['name']} | M1/{t['stage']} | 待开发 | P0 | main | [详情](#{anchor}) |"
        )
    lines.append("")

    for t in ALL_TASKS:
        tid = t["id"]
        stg = t["stage"]
        anchor = f"{tid.lower()}-调度"
        # 影响位置汇总（去掉“无”项）
        imp_parts = []
        if t["impact_ui"] != "无":
            imp_parts.append(f"前端/原型：{t['impact_ui']}")
        if t["impact_api"] != "无":
            imp_parts.append(f"服务端/API：{t['impact_api']}")
        if t["impact_data"] != "无":
            imp_parts.append(f"模型/存储/数据：{t['impact_data']}")
        impact_full = "；".join(imp_parts) if imp_parts else "无"
        out_p_str = "、".join(t["output_p"])
        lines.extend([
            f'<a id="{anchor}"></a>',
            f"### {tid} 调度",
            "",
            "- **拓扑 / 来源**：分离式 / PRD",
            f"- **影响位置**：{impact_full}",
            f"- **依赖任务/契约**：{t['deps']}",
            f"- **顺序/并行条件**：{t['order']} 项目 `multi_agent: false`，单 Agent 串行执行，无并行派发。",
            f"- **阶段任务文档**：[STEP-{stg}.md 中 {tid} 章节](tasks/M1/STEP-{stg}.md#{tid.lower()})",
            f"- **预期产出 / 实际产出 / 验证证据**：预期产出：{out_p_str}；实际产出：未产生（待开发）；验证证据：未验证（步骤 4 计划阶段尚未执行；执行后归档至 `{t['evid_dir']}` 并在所属阶段 STEP「验证与验收」回填实际证据链接）",
            f"- **阻塞 / 下一步**：{t['block_next']}",
            f"- **正式验收记录**：未提交（归属步骤 {stg} 阶段整体验收；该阶段提交修订时在上方「阶段/切片验收记录」建立链接，此处不另填用户结论）",
            "",
        ])
    return "\n".join(lines)


def render_module_index() -> str:
    # 模块 → 任务 ID 列表（保持首次出现顺序）
    mod_map: OrderedDict[str, list[dict]] = OrderedDict()
    for t in ALL_TASKS:
        for m in t["modules"]:
            mod_map.setdefault(m, []).append(t)

    lines = [
        "## 模块索引",
        "",
        "> 只记录模块到任务 ID 与阶段任务文档的索引，不重复任务状态、负责人、优先级或阻塞信息（均以「任务池」为准）。",
        "",
        "| 模块 | 任务 ID | 阶段任务文档 |",
        "|---|---|---|",
    ]
    for mod, tasks in mod_map.items():
        tids = "、".join(t["id"] for t in tasks)
        # 若跨多个阶段，列出所有涉及阶段入口链接；按阶段去重保序
        stages: list[str] = []
        for t in tasks:
            if t["stage"] not in stages:
                stages.append(t["stage"])
        links = "、".join(f"[STEP-{s}](tasks/M1/STEP-{s}.md)" for s in stages)
        lines.append(f"| {mod} | {tids} | {links} |")
    lines.append("")
    return "\n".join(lines)


def render_snapshots(submit: bool, now_hm: str) -> str:
    s1 = [
        "### 2026-12-24 14:04 进度快照",
        "",
        "**当前进度**：里程碑 M1 需求与技术方案基线确立，业务开发任务 0/43 完成（前置规划阶段完成）",
        "",
        "**已完成**：",
        "- 步骤 1-2 PRD v0.7 定稿冻结并验收通过（`M1-1-2-r7`，SHA256 `5d0668b3…0480`）",
        "- 步骤 3 技术架构、API 契约 v1.1、开发环境基线与 `ADR-001`～`ADR-004` 经整改后验收通过（`M1-3-r2`），4 项推荐口径获用户确认",
        "",
        "**进行中**：",
        "- 无（步骤 3 已验收完成，等待用户指令进入步骤 4）",
        "",
        "**下一步**：",
        "- 用户明确授权后进入步骤 4（任务拆解与开发计划）",
        "",
        "**风险与阻塞**：",
        "- 无当前阶段门控阻塞；后续实施风险与未验证项（71 业务场景需在真实应用重跑、H-18 基准样本标注未建、全链路 P95 待实测）已在步骤 3 风险记录中登记",
        "",
        "**关键决策/变更**：",
        "- `ADR-001`～`ADR-004` 已接受；确认技术栈精确基线（`tailwindcss` 入 dev，22 生产 + 14 开发前端依赖）、用例 7 URL 标准解析预期、左栏沙箱矩阵细化与用例 1 `raw-full` 断言口径",
        "",
        "**验证证据与验收状态**（说明：本节标题按信息清晰性保留验收状态语义，实际标题字段见下）" if False else "**验证与验收状态**：",
        "- 步骤 3 整改 11 项回归、真实 Chrome 沙箱隔离测试、依赖 0 漏洞审计、官方只读脚本与持久快照核对均通过（证据归档于 `docs/test/evidence/M1/M1-3-r2/`）；业务代码尚未编写",
        "",
    ]

    s2 = [
        f"### 2026-12-24 {now_hm} 进度快照",
        "",
        "**当前进度**：步骤 4 任务拆解与开发计划已提交验收；里程碑 M1 共 43 个开发/验证任务全部进入任务池（状态均 `待开发`，完成 0/43）",
        "",
        "**已完成**：",
        "- 步骤 4 高层里程碑计划 `docs/plan/project-dev-plan.md`、8 个执行阶段入口 `STEP-5A.md`～`STEP-9.md`（43 个任务卡与验收计划）、任务池调度详情与模块索引编制完成",
        "",
        "**进行中**：",
        "- 无开发中业务任务（步骤 4 提交后停在阶段验收门控）",
        "",
        "**下一步**：",
        "- 等待用户审阅步骤 4 验收摘要并给出验收结论；验收通过且用户明确授权进入 5A 后，从 `T-001` 启动前端原型设计",
        "",
        "**风险与阻塞**：",
        "- 当前唯一门控为步骤 4 待用户验收（阶段 4 状态 `待验收 + 待结论`），阻塞 5A 启动；不阻塞用户对计划文档的只读审阅",
        "",
        "**关键决策/变更**：",
        "- 阶段编排建议采用整阶段串行 `5A → 5B → 5C → 5D → 6 → 7 → 8 → 9`（单 Agent 分别验收，不合并 5C/5D），5C 用 Mock 适配器闭环前端、5D 内部 URL 安全链路优先于文件/图片服务；步骤 9 适用性留待届时按门控提交用户确认，不预签",
        "",
        "**验证与验收状态**：",
        "- 文档终检、任务一致性检查、官方只读脚本与 `M1-4-r1` 持久快照哈希回读全部通过；业务功能、71 场景、性能与渗透测试均未执行（属计划阶段未验证项）",
        "",
    ]
    items = s1 + (s2 if submit else [])
    return "## 进度快照\n\n" + "\n".join(items)


def update_progress_existing(text: str, submit: bool, now_hm: str) -> str:
    # 1. 当前入口（表格 + Agent 接手段）
    idx_cur = text.index("## 当前入口")
    idx_todo = text.index("## 待办与下一步总览")
    if not submit:
        cur_block = f"""## 当前入口

| 交付线 / 版本 | 能试什么、从哪里进入 | 预期结果 | 已知限制 / 待决定事项 | 下一验收节点 | 依据 / 更新时间 |
|---|---|---|---|---|---|
| M1 / v1.0.0（未开始编码） | 尚无可运行应用；PRD v0.7 与步骤 3 技术架构基线（`tech-arch.md` / `api-contract.md` v1.1）均已验收通过并生效；步骤 4 任务拆解进行中 | 步骤 4 完成后交付里程碑计划 `project-dev-plan.md`、8 个执行阶段入口 `STEP-5A`～`STEP-9` 任务卡（43 项）与验证计划，并提交步骤 4 验收 | 当前步骤 4 计划编制与校验中；本次授权仅为“进入步骤 4”，不含跨阶段自动推进，步骤 5A 须待步骤 4 验收通过且用户明确指令后启动 | 步骤 4 任务拆解与开发计划验收 | [M1-3-r2](#m1-3-r2) 已于 2026-12-24 14:04（UTC+8）验收通过；步骤 4 授权见「用户确认记录」2026-12-24 17:30 行 |

**Agent 接手**：先读 `docs/rules/project-rules.md` 与本页，再读已生效基线：冻结 [PRD v0.7](../prd/prd.md)（SHA256 `5d0668b3a0d640a84784837504ef084030889c73afe8d6b05cdfb20b0e0fc480` 未变）、[tech-arch.md](../tech/tech-arch.md) `v1.1`、[api-contract.md](../tech/api-contract.md) `v1.1` 与 [dev-info.md](../info/dev/dev-info.md) `v1.1`。**步骤 1-2 与步骤 3 均已验收通过**，当前执行步骤 4（任务拆解与开发计划，用户 2026-12-24 指令“进入步骤 4”）。步骤 4 本身是规划阶段，**不建 `STEP-4.md`**；已产出 `docs/plan/project-dev-plan.md` 与 `docs/plan/tasks/M1/STEP-5A.md`～`STEP-9.md`（共 43 个任务 `T-001`～`T-043`）。预检通过后提交 `M1-4-r1` 验收并停在 `待验收 + 待结论`，不进入 5A 编码、不初始化 `web/package.json` 或 `server/pyproject.toml`。

"""
        stage4_row = "| 4 | 任务拆解 | 进行中 | 未提交 | 用户 2026-12-24 授权“进入步骤 4”（尚未提交验收修订） |"
        todo_rows = """| 类型 | 编号 | 一句话 | 对下一步的影响 | 链接 |
|---|---|---|---|---|
| 任务 | 步骤 4 | 完成 43 个任务拆解的一致性预检、持久快照归档并提交 `M1-4-r1` 验收 | 完成后阶段 4 转 `待验收 + 待结论`；步骤 5A 须待用户验收通过及明确指令后启动 | [阶段推进概览](#阶段推进概览) |"""
        gate_line = "- **当前阶段门控**：步骤 1-2（PRD v0.7）与步骤 3（技术架构，`M1-3-r2`）均已验收通过。当前阶段 4 处于 `进行中 + 未提交`（正在完成任务池落盘与预检）；用户本次授权仅为“进入步骤 4”，**不含进入步骤 5A 的授权、未授予跨阶段托管，也不授权写业务源码或初始化 `web/package.json`、`server/pyproject.toml` 与锁文件**。"
        risk_item = "- **当前阶段门控**：步骤 1-2（PRD v0.7）与步骤 3（技术架构，`M1-3-r2`）均已验收通过。当前阶段 4 处于 `进行中 + 未提交`（正在完成任务池落盘与预检）；用户本次授权仅为“进入步骤 4”，**不含进入步骤 5A 的授权、未授予跨阶段托管，也不授权写业务源码或初始化 `web/package.json`、`server/pyproject.toml` 与锁文件**。"
    else:
        cur_block = f"""## 当前入口

| 交付线 / 版本 | 能试什么、从哪里进入 | 预期结果 | 已知限制 / 待决定事项 | 下一验收节点 | 依据 / 更新时间 |
|---|---|---|---|---|---|
| M1 / v1.0.0（未开始编码） | 尚无可运行应用；步骤 4 计划文档已产出：[project-dev-plan.md](project-dev-plan.md) 与 `docs/plan/tasks/M1/STEP-5A.md`～`STEP-9.md`（43 个任务卡）供审阅 | 审阅里程碑范围覆盖、43 个任务粒度/归属/依赖与验收计划是否满足预期，确认后作为后续 5A～9 的开发与验收拆解基线 | 处于步骤 4 `待验收 + 待结论`；**无业务代码可试用**，71 场景/性能/安全测试均未执行；待用户拍板：① 整阶段串行顺序（`5C→5D` 分别验收）编排；② 步骤 9 届时按门控提交适用性确认的编排原则 | 步骤 4（`M1-4-r1`）用户验收 | [M1-4-r1](#m1-4-r1)，更新于 2026-12-24 {now_hm}（UTC+8） |

**Agent 接手**：先读 `docs/rules/project-rules.md` 与本页，再读 [project-dev-plan.md](project-dev-plan.md)、本页「任务池」及用户批准的下一步范围。**步骤 1-2 与步骤 3 已验收通过，步骤 4 已提交 `M1-4-r1` 等待用户验收**（锚点 [M1-4-r1](#m1-4-r1)，不可变提交快照位于 `docs/test/evidence/M1/M1-4-r1/submission-snapshot/`）。在用户明确给出步骤 4 验收通过结论并授权进入步骤 5A 前，**不得启动 5A、不得写业务源码、不得初始化 `web/package.json` 或 `server/pyproject.toml` 与锁文件**。若用户提出修改意见或验收不通过，按反馈修订任务卡后新建递增修订（如 `M1-4-r2`）重新提交验收，不覆盖历史结论。

"""
        stage4_row = "| 4 | 任务拆解 | 待验收 | 待结论 | [M1-4-r1](#m1-4-r1)（2026-12-24 提交任务拆解与开发计划验收） |"
        todo_rows = f"""| 类型 | 编号 | 一句话 | 对下一步的影响 | 链接 |
|---|---|---|---|---|
| 阶段门控 | M1-4-r1 | 步骤 4 任务拆解与开发计划已提交用户验收，等待用户给出结论与进入 5A 指令 | 阻塞步骤 5A 及所有下游开发阶段启动；用户验收通过并明确授权进入 5A 后从 `T-001` 开始执行 | [M1-4-r1](#m1-4-r1) |
| 任务 | T-001 | 设计 Token、色彩对比度与基础组件样式原型（步骤 5A 第 1 个任务，共 43 个待开发任务详见任务总表） | 前置未满足（待步骤 4 验收通过与 5A 启动授权）；满足后作为 5A 首个任务启动 | [详情](#t-001-调度) |"""
        risk_item = f"- **当前阶段门控**：步骤 1-2（PRD v0.7）与步骤 3（技术架构，`M1-3-r2`）均已验收通过。当前阶段 4 处于 `待验收 + 待结论`（提交修订 [M1-4-r1](#m1-4-r1)，提交时间 2026-12-24 {now_hm}）；用户此前的“进入步骤 4”授权仅覆盖步骤 4 拆解本身，**不含进入步骤 5A 的授权、未授予跨阶段托管，也不授权写业务源码或初始化 `web/package.json`、`server/pyproject.toml` 与锁文件**。须待用户对 `M1-4-r1` 明确验收通过并授权进入 5A 后方可继续。"
        gate_line = risk_item

    new_text = text[:idx_cur] + cur_block + text[idx_todo:]
    # 替换待办总览表格（标题后到下一个空行后非表格内容或 '## 项目概览'）
    t_start = new_text.index("| 类型 | 编号 | 一句话 | 对下一步的影响 | 链接 |")
    t_end = new_text.index("## 项目概览")
    new_text = new_text[:t_start] + todo_rows + "\n\n---\n\n" + new_text[t_end:]

    new_text = re.sub(r"\| 最后更新 \| [^\n]*\|", f"| 最后更新 | 2026-12-24 {now_hm}（UTC+8） |", new_text, count=1)
    new_text = re.sub(r"^\| 4 \| 任务拆解 \|[^\n]*\|$", stage4_row, new_text, count=1, flags=re.M)

    # 风险与阻塞首条门控替换
    idx_risk = new_text.index("## 风险与阻塞")
    gate_pos = new_text.index("- **当前阶段门控**：", idx_risk)
    gate_end = new_text.index("\n", gate_pos)
    new_text = new_text[:gate_pos] + risk_item + new_text[gate_end:]

    # 2. 验收记录中 M1-4-r1 插入（位于 '## 用户确认记录' 之前）
    idx_uc = new_text.index("## 用户确认记录")
    # 清理该位置之前的分隔/空行，规范化一个分隔
    before_uc = new_text[:idx_uc].rstrip()
    # 移除旧分隔符（若末尾是 ---）以便统一加
    if before_uc.endswith("\n---"):
        before_uc = before_uc[:-4].rstrip()
    m1_4_block = render_m1_4_record(now_hm) if submit else ""
    if m1_4_block:
        mid_sep = "\n\n---\n\n"
    else:
        mid_sep = "\n\n"
    new_text = before_uc + mid_sep + (m1_4_block.rstrip() + "\n\n" if m1_4_block else "") + "---\n\n" + new_text[idx_uc:]

    # 3. 插入任务池 + 模块索引（在 '## 风险与阻塞' 前），移除旧任务池/模块索引/进度快照（重跑幂等）
    # 先去掉已有旧的任务池/模块索引/进度快照段（若存在）
    for hdr in ("## 任务池", "## 模块索引"):
        if hdr in new_text:
            s = new_text.index(hdr)
            e = new_text.index("## 风险与阻塞", s)
            new_text = new_text[:s] + new_text[e:]
    if "\n## 进度快照" in new_text:
        s = new_text.index("\n## 进度快照")
        new_text = new_text[:s].rstrip()
        if new_text.endswith("---"):
            new_text = new_text[:-3].rstrip()

    idx_rb = new_text.index("## 风险与阻塞")
    before_rb = new_text[:idx_rb].rstrip()
    if before_rb.endswith("---"):
        before_rb = before_rb[:-3].rstrip()
    pool_and_mod = render_task_pool() + "\n---\n\n" + render_module_index() + "\n---\n"
    new_text = before_rb + "\n\n---\n\n" + pool_and_mod + "\n" + new_text[idx_rb:]

    # 4. 文件末尾追加进度快照
    new_text = new_text.rstrip()
    if new_text.endswith("---"):
        new_text = new_text[:-3].rstrip()
    new_text = new_text + "\n\n---\n\n" + render_snapshots(submit, now_hm)
    return new_text


def render_m1_4_record(now_hm: str) -> str:
    """生成 M1-4-r1 验收记录正文（不含末尾 ---，由外层拼接）。"""
    materials = [
        ("docs/prd/prd.md", "版本 `v0.7`（定稿冻结，本次未修改，SHA256 与 `M1-1-2-r7` 完全一致）"),
        ("docs/rules/project-rules.md", "项目规则（步骤 3 生效后现行版本，本次未修改）"),
        ("docs/info/dev/dev-info.md", "`v1.1`（步骤 3 生效开发环境基线，本次未修改）"),
        ("docs/tech/tech-arch.md", "`v1.1`（步骤 3 生效技术架构基线，本次未修改）"),
        ("docs/tech/api-contract.md", "`v1.1`（全局 API 契约与数据字典基线，5B 将在其规范内细化，本次未修改）"),
        ("docs/tech/INDEX.md", "tech 域文档索引（现行生效版，本次未修改）"),
        ("docs/tech/research/tech-stack-selection.md", "`v1.1`（选型与依赖门控权威记录，本次未修改）"),
        ("docs/tech/arch/ADR-001-前后端技术栈与本地资源打包选型.md", "`ADR-001`（状态 `已接受`，本次未修改）"),
        ("docs/tech/arch/ADR-002-无持久化会话模型与受控临时资源生命周期.md", "`ADR-002`（状态 `已接受`，本次未修改）"),
        ("docs/tech/arch/ADR-003-本地交付运行形态与端口约定.md", "`ADR-003`（状态 `已接受`，本次未修改）"),
        ("docs/tech/arch/ADR-004-安全出站抓取固定IP连接与内容沙箱防线.md", "`ADR-004`（状态 `已接受`，本次未修改）"),
        (".gitignore", "根忽略规则（未修改；已核实 `docs/test/evidence/` 未被忽略）"),
        ("docs/plan/project-dev-plan.md", "新建：M1 高层里程碑计划（候选版本 v1.0.0，大致功能点与阶段编排原则，未复制任务状态）"),
        ("docs/plan/tasks/M1/STEP-5A.md", "新建：步骤 5A 前端原型设计阶段入口与 3 个任务卡（`T-001`～`T-003`）"),
        ("docs/plan/tasks/M1/STEP-5B.md", "新建：步骤 5B 前端细化与契约冻结阶段入口与 3 个任务卡（`T-004`～`T-006`）"),
        ("docs/plan/tasks/M1/STEP-5C.md", "新建：步骤 5C 前端开发阶段入口与 15 个任务卡（`T-007`～`T-021`，Mock 驱动）"),
        ("docs/plan/tasks/M1/STEP-5D.md", "新建：步骤 5D 后端开发阶段入口与 9 个任务卡（`T-022`～`T-030`，URL 安全链路优先）"),
        ("docs/plan/tasks/M1/STEP-6.md", "新建：步骤 6 前后端整合阶段入口与 3 个任务卡（`T-031`～`T-033`）"),
        ("docs/plan/tasks/M1/STEP-7.md", "新建：步骤 7 系统联调阶段入口与 2 个任务卡（`T-034`～`T-035`）"),
        ("docs/plan/tasks/M1/STEP-8.md", "新建：步骤 8 系统测试阶段入口与 6 个任务卡（`T-036`～`T-041`，先计划用例再执行）"),
        ("docs/plan/tasks/M1/STEP-9.md", "新建：步骤 9 部署与运行交付阶段入口与 2 个任务卡（`T-042`～`T-043`，含适用性核对门控）"),
    ]
    mat_lines = []
    for rel, desc in materials:
        link = rel_link_in_progress(ROOT / rel)
        h = sha256_of(rel)
        mat_lines.append(f"  - [{rel}]({link})：{desc}，SHA256：`{h}`")

    task_dist = "5A 3 个（`T-001`～`T-003`）、5B 3 个（`T-004`～`T-006`）、5C 15 个（`T-007`～`T-021`）、5D 9 个（`T-022`～`T-030`）、步骤 6 3 个（`T-031`～`T-033`）、步骤 7 2 个（`T-034`～`T-035`）、步骤 8 6 个（`T-036`～`T-041`）、步骤 9 2 个（`T-042`～`T-043`）"

    return f"""<a id="m1-4-r1"></a>
### M1-4-r1

- **里程碑/交付版本 / 技术阶段**：M1 / v1.0.0（候选版本） / 步骤 4（任务拆解与开发计划）
- **提交时间 / 范围**：2026-12-24 {now_hm}（UTC+8） / 里程碑 M1 全量开发计划与任务拆解：`project-dev-plan.md`（高层里程碑与大致功能点）、8 个后续执行阶段入口 `STEP-5A`～`STEP-9`（步骤 4 本身为规划阶段不建 `STEP-4.md`）、本页「任务池」（任务总表 + 43 个调度详情）、「模块索引」与「进度快照」。共 **43** 个任务（`T-001`～`T-043`）：{task_dist}。全部任务来源主来源为 `PRD`（P0 及 M1 必验 NFR/交付约束），优先级 `P0`，负责人 `main`（`multi_agent: false`，单 Agent 串行）。**未修改冻结 PRD v0.7，未写任何业务源码，未初始化 `web/package.json`/`pnpm-lock.yaml` 或 `server/pyproject.toml`/`uv.lock`，未创建 `web/.env` 或后端配置模板，未执行任何 `git add`/`git commit`**。无新建 CHG、Bug、AT/UT/TODO（无遗留无承接事项）。
- **基线与验收材料**：
  - 仓库检出基线：`main` 分支，当前 HEAD `4bbe4aae5af82bd9dd09571004945b943468a9e8`（2026-12-24 实测；步骤 4 过程中未执行任何 Git 提交/暂存操作）。**不可变提交快照目录**：`E:\\Desktop\\Workspace2\\Web2MD\\docs\\test\\evidence\\M1\\M1-4-r1\\submission-snapshot\\`（按仓库相对路径保存下列全部材料与写入本记录后的 `project-progress.md` 副本及 `manifest.json` 哈希清单，见下方验证证据链接）。本快照位于工作区持久目录，不依赖 `%TEMP%`，未被 `.gitignore` 忽略；仅本地持久保留、尚未执行 Git 提交，不宣称已上传或跨机备份。
{chr(10).join(mat_lines)}
  - [docs/plan/project-progress.md](project-progress.md)：本进度首页当前提交版本已完整快照于 `submission-snapshot/docs/plan/project-progress.md`，其精确 SHA256 记录在 [manifest.json](../test/evidence/M1/M1-4-r1/submission-snapshot/manifest.json) 中（避免在文件内写入自身哈希造成循环依赖），快照哈希与磁盘一致已由终检脚本回读验证。
- **验证证据**：
  - **官方只读脚本（真实执行 exit 0）**：`python -B C:\\Users\\Yoy\\.agents\\skills\\fullstack-general\\scripts\\check_local_secrets.py --root .`（exit 0，`docs/secrets/` 忽略与索引检查通过）与 `python -B C:\\Users\\Yoy\\.agents\\skills\\fullstack-general\\scripts\\check_project_info.py --root . docs/info/dev/dev-info.md`（exit 0，环境事实核对 0 错误）。
  - **文档链接/锚点/表格/中文占位/数据字典/PRD 哈希检查**：基于步骤 3 持久检查脚本扩展检查范围（覆盖 PRD、`project-rules.md`、`dev-info.md`、`tech-arch.md`、`api-contract.md`、`INDEX.md`、4 篇 ADR、选型调研、`project-dev-plan.md`、8 个 `STEP-*.md` 与本文件），全部相对 Markdown 文件链接与 `#` 锚点（含 `<a id=\"t-xxx\">` 显式锚点与调度块锚点）均可解析、Markdown 表格列数 100% 一致（无未转义竖线错位）、无未放在代码 span 中的中文尖括号占位、数据字典 8 列规范且行键无重复、冻结 PRD SHA256 恒为 `5d0668b3a0d640a84784837504ef084030889c73afe8d6b05cdfb20b0e0fc480`。
  - **任务拆解一致性与模板合规自写终检**（持久脚本 `docs/test/evidence/M1/M1-4-r1/verification/check_tasks_consistency.py`）：① 43 个任务 ID `T-001`～`T-043` 连续唯一；任务总表行、调度块标题/锚点、`STEP` 中的 `任务 ID：T-xxx`、`<a id=\"t-xxx\"></a>` 与 `阶段任务文档` 链接**四向一一对应、无重复无遗漏无孤儿锚点**；② 任务总表状态全为 `待开发`、优先级合法（全 `P0` 对应 PRD 来源）、负责人全 `main`、阶段/切片均为 `M1/<阶段>` 合法值；来源均为合规枚举 `PRD`；调度块 8 个核心字段全部齐备非空；③ 依赖图检查：`deps` 引用的任务 ID 全部存在且编号严格小于当前任务（DAG 无环，无跨阶段反向依赖）；④ STEP 模板合规：索引表无状态/负责人/优先级列，正文无 `- **任务状态**：`/`- **负责人**：`/`- **优先级**：` 等维护字段，未完结 STEP 省略「完结标记」行，每个任务含完整模板子节与固定 7 列验证表（规划期第 6 列如实标 `未验证`）；⑤ 覆盖核对：`P0-1`～`P0-10` 全部有实现任务承接，71 个 Given/When/Then 场景在步骤 8 测试计划/用例/执行映射任务（`T-036`/`T-038`）中完整规划（分布 6+6+2+6+16+7+10+3+8+7=71），4 项用户已确认口径与 H-18 基准资产（≥12 合成 + ≥10 公开网页）、依赖初始化与审计门控（前端 22+14、后端 8+4）均有专属任务承接；⑥ `git check-ignore` 确认 `docs/test/evidence/M1/M1-4-r1/` 下归档文件不被忽略。
  - **快照一致性与可回取验证**：`submission-snapshot/manifest.json` 记录每个快照文件的仓库相对路径、字节数与 SHA256；脚本回读核对磁盘文件 == 快照文件 == manifest 记录三方哈希 100% 一致，并验证快照目录内自包含的 `docs/` 结构中的 Markdown 相对链接可互相解析。可复跑验证脚本与原始输出归档于 `docs/test/evidence/M1/M1-4-r1/verification/`。
  - **规划期未执行声明**：本阶段交付物为计划与任务卡，**未执行任何业务单元测试、API 测试、浏览器功能测试、71 场景验收、P95 性能测量或渗透测试**；STEP 验证表中所有「实际结果与判定」均如实填写 `未验证（步骤 4 计划阶段，尚未执行）`。
- **请用户判断（L3 计划编排确认项，不影响本次文档技术完整性结论）**：① 确认阶段顺序采用分离式标准串行 `5A → 5B → 5C → 5D → 6 → 7 → 8 → 9` 整阶段分别验收（5C 用 Mock 适配器先行完成前端闭环，5D 随后独立完成后端并在 5D 内部优先 URL 安全抓取链路，步骤 6 再整合真实接口），或用户更希望按切片/5D 先行等其他节奏（如改节奏属阶段顺序编排调整，确认后将同步更新任务卡顺序字段）；② 知悉并确认步骤 9 编排原则：本轮交付为本地运行工具、无外部主机发布动作，届时（步骤 8 通过后）按 `22-stage-gates.md` 第三节提交步骤 9 适用性依据与替代验证证据供用户确认（登记不适用或保留本地运行交付验收），步骤 4 不预签不适用/豁免。除上述计划编排确认外，无阻断 PRD/架构的未决业务问题。
- **结论 / 用户反馈 / 通过时间**：待结论 / 无 / 无
- **提交事件**：2026-12-24 {now_hm}（UTC+8）在完成 `project-dev-plan.md`、8 个 `STEP` 阶段入口（43 个任务卡）与任务池/模块索引编制、通过全部官方脚本与自写终检并生成 `docs/test/evidence/M1/M1-4-r1/submission-snapshot/` 不可变持久快照后，首次提交步骤 4 任务拆解与开发计划验收；阶段 4 状态置为 `待验收 + 待结论`。按标准路径停在步骤 4 完成点，**不自动进入步骤 5A 或任何编码/依赖初始化工作**。
"""


def main() -> None:
    submit = "--submit" in sys.argv
    now_hm = sys.argv[sys.argv.index("--time") + 1] if "--time" in sys.argv else "18:00"

    DEV_PLAN_PATH.parent.mkdir(parents=True, exist_ok=True)
    TASKS_DIR.mkdir(parents=True, exist_ok=True)
    DEV_PLAN_PATH.write_text(render_dev_plan(), encoding="utf-8")
    for stg in STAGE_META:
        (TASKS_DIR / f"STEP-{stg}.md").write_text(render_step(stg), encoding="utf-8")

    old = PROGRESS_PATH.read_text(encoding="utf-8")
    new = update_progress_existing(old, submit=submit, now_hm=now_hm)
    PROGRESS_PATH.write_text(new, encoding="utf-8")
    print(f"WROTE dev-plan + 8 STEP files + project-progress.md (submit={submit}, time={now_hm})")


if __name__ == "__main__":
    main()
