const fs = require('fs');
const path = require('path');
const cp = require('child_process');
const crypto = require('crypto');

const root = 'e:\\Desktop\\Workspace2\\Web2MD';
const evDir = path.join(root, 'docs/test/evidence/M1/M1-5D-r1');
const progPath = path.join(root, 'docs/plan/project-progress.md');
const stepPath = path.join(root, 'docs/plan/tasks/M1/STEP-5D.md');
const diPath = path.join(root, 'docs/info/dev/dev-info.md');
const sha256 = (buf) => crypto.createHash('sha256').update(buf).digest('hex');

function fmtNow() {
  const s = new Date().toLocaleString('sv-SE', { timeZone: 'Asia/Shanghai', hour12: false });
  return { full: `${s}（UTC+8）`, stamp: s, minute: `${s.slice(0, 16)}（UTC+8）` };
}
const now = fmtNow();

function mustReplace(text, oldStr, newStr, label) {
  const count = text.split(oldStr).length - 1;
  if (count !== 1) throw new Error(`${label}: expected 1 match, got ${count}`);
  return text.replace(oldStr, newStr);
}

// 1) STEP-5D.md：先去重首次脚本部分写入产生的重复摘要块（核验两段完全相同才合并），再更新标题与验收链接
let step = fs.readFileSync(stepPath, 'utf8');
const hMark = '### M1-5D-r1 阶段验收提交摘要';
if (step.split(hMark).length - 1 === 2) {
  const firstPos = step.indexOf(hMark);
  const secondPos = step.lastIndexOf(hMark);
  const normTime = (s) => s.replace(/\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}（UTC\+8）/g, '<TIME>');
  const block1 = step.slice(firstPos, secondPos).trimEnd();
  const block2 = step.slice(secondPos).trimEnd();
  if (normTime(block1) !== normTime(block2)) throw new Error('STEP-5D 两段摘要除时间戳外不一致，拒绝去重');
  const snapStep = fs.readFileSync(path.join(evDir, 'submission-snapshot/docs/plan/tasks/M1/STEP-5D.md'), 'utf8');
  const snapBlock = snapStep.slice(snapStep.lastIndexOf(hMark)).trimEnd();
  if (snapBlock !== block2) throw new Error('保留段与提交快照内摘要段不一致，拒绝去重');
  step = step.slice(0, firstPos).trimEnd() + '\n\n' + block2 + '\n';
  console.log('已核验并合并 STEP-5D 两次重跑产生的同内容重复摘要块（保留与提交快照逐字一致的 18:32:21 段）');
}
if (step.includes(hMark)) {
  step = mustReplace(step, hMark, '### M1-5D-r1 提交结果（已验收通过，当前正式生效后端实现基线）', 'STEP title');
}
if (!step.includes('- **验收记录链接**：')) {
  if (!step.endsWith('\n')) step += '\n';
  step += `- **验收记录链接**：阶段验收结论已登记于 [M1-5D-r1](../../project-progress.md#m1-5d-r1)（用户于 ${now.minute} 明确给出「验收通过 5D，并提交」，正式结论与通过时间以 project-progress 唯一权威记录为准；提交时不可变快照 \`submission-snapshot/\` 与提交时验证报告原样保留，验收通过时的生效版本已另行归档至 \`docs/test/evidence/M1/M1-5D-r1/accepted-snapshot/\`）。\n`;
}
if (!step.includes('### M1-5D-r1 提交结果（已验收通过，当前正式生效后端实现基线）')) throw new Error('STEP 标题未生效');
fs.writeFileSync(stepPath, step, 'utf8');
const stepShaAfter = sha256(fs.readFileSync(stepPath));

// 2) dev-info.md 最小事实同步（全部整行替换，确定无子串歧义）
let di = fs.readFileSync(diPath, "utf8");
let diLines = di.split("\n");
function setDiLine(prefix, newLine, expectedCols) {
  const idxs = diLines.map((l, i) => (l.startsWith(prefix) ? i : -1)).filter((i) => i >= 0);
  if (idxs.length !== 1) throw new Error("dev-info prefix " + prefix + " matches " + idxs.length);
  if (expectedCols && newLine.split("|").length - 2 !== expectedCols) throw new Error("col count mismatch for " + prefix + ": " + (newLine.split("|").length - 2));
  diLines[idxs[0]] = newLine;
}
const isoTs = now.stamp.replace(" ", "T") + "+08:00";

setDiLine(
  "按 `00-global-rules.md`「环境运行版本」维护",
  "按 `00-global-rules.md`「环境运行版本」维护（不固写瞬态 PID，复用前重新查询端口与归属）。截至 " + now.full + "：步骤 1-2、3（`M1-3-r3` `v1.2`，历史 `M1-3-r2` 保留）、4、5A（`M1-5A-r3`）、5B（`M1-5B-r2`）、5C（`M1-5C-r1`）与 **5D（`M1-5D-r1`）均已验收通过（`已完成 + 已通过`）**。当前前端 Vite dev 监听 `127.0.0.1:5180`（Vite `8.4.6`、Node `v24.24.0`）与后端 `127.0.0.1:18080`（用户在终端启动的 `uvicorn --reload` 实例）**均在线运行且代理互通**（实测 `/api/v1/health` 直连与代理均 200）；复用现有实例勿重复启动。",
);

setDiLine(
  "| 开发 / 本地应用 / 全量 |",
  "| 开发 / 本地应用 / 全量 | 后端全部 5 个契约接口（`GET /health`、`POST /fetch`、`POST /files/parse`、`POST /images/download`、`GET /resources/{resourceId}`，`app` version `0.1.0`）与 `SpaStaticFiles` 同源托管 `web/dist` 已验收通过（5D `M1-5D-r1`），当前由用户启动的后端 `uvicorn --reload` 实例在 `127.0.0.1:18080` 在线提供服务。前端 `127.0.0.1:5180` **Vite `8.4.6` dev** 在线运行（`/` 返回 200 HTML，健康徽标经代理显示「后端已连接」）。已验收原型 `docs/prototype/index.html` 可本地打开 | `main` 分支 / 无 Tag / 本次 5D 代码与验收材料已获用户「验收通过 5D，并提交」授权执行本地 Git `commit`（不含 `git push` 推送，精确提交哈希以 `git rev-parse HEAD` 实测为准） | `web/dist/` 已构建生成（无外部 CDN），由后端 `SpaStaticFiles` 挂载托管；`web/src` 自 5C 验收后零改动 | 不适用（无数据库） | 后端 `Settings`（7 个 `W2M_*` 环境变量键，`server/.env.example` 与本地忽略的 `.env.dev` 键集一致）；契约 `api-contract` v1.2；技术架构 `v1.2`（`M1-3-r3`）、设计基线 `M1-5B-r2`、前端实现基线 `M1-5C-r1`、后端实现基线 `M1-5D-r1` | 已验证 / " + isoTs + " / `docs/test/evidence/M1/M1-5D-r1/acceptance-l3-result.json` 与 `acceptance-recheck-5d.json` |",
  7
);

setDiLine(
  "**开发检出状态**",
  "**开发检出状态**（按工作区记录，" + now.full + " 5D 验收通过并执行本地提交后）：工作区 `E:\\Desktop\\Workspace2\\Web2MD` 为 Git 工作树，分支 `main`，无 Tag。5D 全部实现与验收材料已获用户明确授权「验收通过 5D，并提交」执行本地 Git `commit`（**未授权 `git push` 推送**；精确提交哈希以 `git rev-parse HEAD` 实测为准，未推送前本地 `HEAD` 领先 `origin/main` 1 个提交）。阶段状态：步骤 1-2、3（`M1-3-r3`）、4、5A、5B、5C（`M1-5C-r1`）、5D（`M1-5D-r1`）均为 `已完成 + 已通过`；步骤 6～9（`T-040`～`T-052`）保持 `待启动 + 未提交`、13 个任务 `待开发`。当前前端 `5180` 与后端 `18080` 均在线运行。长期证据回取以 `docs/test/evidence/M1/` 下持久快照（`submission-snapshot` 与 `accepted-snapshot`）及 `manifest.json` 为准。",
);

setDiLine(
  "| 前端请求封装 |",
  "| 前端请求封装 | `web/src/api/` | 均已存在：`client.ts`、`health.ts`、`fetchApi.ts`、`fileApi.ts`、`imageApi.ts`、`resourceUrl.ts`，以及 `types.ts`（`ApiAdapter`）、`httpAdapter.ts`、`mockAdapter.ts`。前端封装与后端 5 个接口均已实现并各自验收通过（跨端整合专项回归任务属步骤 6，待用户授权启动） |",
  3
);

setDiLine(
  "| 本地静态托管入口 |",
  "| 本地静态托管入口 | `web/dist/`（由 FastAPI `SpaStaticFiles` 托管，已随 5D `M1-5D-r1` 验收生效） | `web/dist/` 已构建生成并由后端 `SpaStaticFiles` 同源托管（实测 `GET /` 返回 200 HTML 并带 `X-Frame-Options: SAMEORIGIN`、`no-cache`）：非 `/api` 路径回退 `index.html`（`/assets/*` 为 immutable），`/api` 未匹配路由返回统一 JSON `404 NOT_FOUND` |",
  3
);

setDiLine(
  "> **当前可用性说明**：截至 2026-12-25 T-039 完成",
  "> **当前可用性说明**：截至 " + now.full + "，前端 5C（`M1-5C-r1`）与后端 5D（`M1-5D-r1`）均已验收通过。**前端 `5180` 与后端 `18080` 当前均在线运行且代理互通**（后端为用户启动的 `uvicorn --reload` 实例，复用勿重复启动），可直接打开 `http://127.0.0.1:5180` 或同源 `http://127.0.0.1:18080` 使用完整功能。若后端未运行，可在 `server/` 执行下表「本地运行交付」命令启动（正式交付推荐无 `--reload` 单进程）。前端 `tsc`/`eslint`/Vitest 178/178 与后端 `ruff`/`mypy`/`pytest` 192/192 均 exit 0。所有命令默认在 Windows PowerShell 7 执行。",
);

setDiLine(
  "| 后端构建与本地运行交付 |",
  "| 后端构建与本地运行交付 | 构建：无 Python 编译步骤，先执行前端 `pnpm --dir web build` 产出 `web/dist/`；启动：`Set-Location server; uv run uvicorn app.main:app --host 127.0.0.1 --port 18080`（或 `server/.venv/Scripts/python.exe -m uvicorn app.main:app --host 127.0.0.1 --port 18080`） | **已验收生效（5D `M1-5D-r1`）**：FastAPI 经 `SpaStaticFiles` 同源托管 `web/dist` 并挂载全部 5 个 `/api/v1` 路由，安全响应头、缓存策略、25MB JSON 限体与精确 CORS 均已验收通过；未构建 `web/dist` 时非 `/api` 返回 JSON 提示不抛 500。T-039 实测非 reload 单进程 WorkingSet 58.48MB（≤150MB）、`LocalAddress=127.0.0.1`、停止后端口干净释放。启动前须先核实 `18080` 是否已有本实例监听，健康则直接复用 |",
  3
);

setDiLine(
  "| 后端 API |",
  "| 后端 API | `http://127.0.0.1:18080`（接口前缀 `http://127.0.0.1:18080/api/v1`，健康检查 `http://127.0.0.1:18080/api/v1/health`） | `18080` | 固定端口，`--port 18080` 显式指定。**截至本次验收正在监听**（用户启动的 `uvicorn --reload` 实例；实测 `/api/v1/health` 直连与经 `5180` 代理均返回 200，全部 5 个接口在复核中通过）。后续复用前先实时查询端口归属 |",
  4
);

setDiLine(
  "- **端口占用红线**：",
  "- **端口占用红线**：本机 `5173` 与 `8000` 曾被其他项目（LLMRouter 进程）监听（属对方服务动态状态，当前实测均无监听），Web2MD **固定使用 `5180` 与 `18080`**。当前 `5180` 与 `18080` 的监听者均为本项目正在运行的开发服务（应优先复用；如需停止须先核实 PID 及 `uvicorn --reload` 的 `spawn_main` 子进程归属）。未来启动前若发现 `5180`/`18080` 被占用，先识别监听 PID 与归属：属本项目且健康可用则直接复用，异常残留经核实后停止再启动；不属于本项目时停止启动并报告用户，严禁自动换端口或 kill 非本服务进程。",
);

di = diLines.join("\n");
fs.writeFileSync(diPath, di, "utf8");

const infoChk = cp.spawnSync("python", ["-B", "C:\\Users\\Yoy\\.agents\\skills\\fullstack-general\\scripts\\check_project_info.py", "--root", ".", "docs/info/dev/dev-info.md"], { cwd: root, encoding: "utf8" });
if (infoChk.status !== 0) throw new Error("dev-info check failed: " + infoChk.stdout + "\n" + infoChk.stderr);
console.log("dev-info.md updated & check_project_info OK");

// 3) project-progress.md
let prog = fs.readFileSync(progPath, 'utf8');
let lines = prog.split('\n');
function replaceLineByPrefix(prefix, newLine) {
  const idxs = lines.map((l, i) => (l.startsWith(prefix) ? i : -1)).filter((i) => i >= 0);
  if (idxs.length !== 1) throw new Error(`prefix ${prefix.slice(0, 40)} matches ${idxs.length}`);
  lines[idxs[0]] = newLine;
}

const curEntryNew = [
  '| M1 / v1.0.0（步骤 1-2/3/4/5A/5B/5C/5D 均已验收通过；步骤 6 待授权启动）',
  '完整工作台与后端全部 5 个接口当前均在线运行且互通：直接打开 `http://127.0.0.1:5180`（前端 Vite dev）即可试用正式生效的前端 5C（`M1-5C-r1`）与后端 5D（`M1-5D-r1`），也可访问同源入口 `http://127.0.0.1:18080`。原型对照见 [index.html](../prototype/index.html)（零改动）',
  `用户于 ${now.minute} 明确给出「验收通过 5D，并提交」，步骤 5D 整阶段 [M1-5D-r1](#m1-5d-r1) 正式 \`已完成 + 已通过\`，成为正式生效后端实现基线；5D 12/12 个任务全部 \`已完成\`，任务池累计 **39/52 已完成**（仅剩步骤 6～9 \`T-040\`～\`T-052\` 共 13 个 \`待开发\`）；后端 ruff/mypy strict/pytest 192/192 与 37 项独立复核均已通过`,
  '① 步骤 6（`T-040`～`T-042` 前后端整合）与步骤 7～9 尚未获启动授权，保持 `待启动 + 未提交`、13 个任务 `待开发`。② 前端 5C 与后端 5D 虽已分别验收通过并经 5180 代理实测互通，但跨端整合回归专项任务（含 71 个 PRD 场景中的跨端组合场景、性能与专项安全测试）分别归属步骤 6～8。③ 已解释无需处理的开发态现象：StrictMode 下控制台偶见 `ERR_ABORTED` 健康请求取消日志（主动取消非断连）及首屏徽标延迟 ≤5s 变绿小瑕疵（用户未授权修改，保留原样）。④ 本轮 Git 仅授权 `commit`（不含 `push` 推送）',
  '本地 Git 提交（`git commit`）已完成并核验工作区干净后，停在阶段门控等待用户是否授权启动步骤 6 整合或执行 `git push` 推送',
  '用户原话「验收通过 5D，并提交」；`22-stage-gates.md` 阶段/切片验收约束；`' + now.full + '` 生效',
].join(' | ') + ' |';
replaceLineByPrefix('| M1 / v1.0.0（5D 已提交 `M1-5D-r1` 待 L3 验收', curEntryNew);

replaceLineByPrefix('**Agent 接手**：',
  `**Agent 接手**：仓库根指引见 [README.md](../../README.md)。先读 \`docs/rules/project-rules.md\` 与本页「当前入口」「待办与下一步总览」。**步骤 1-2、3（\`M1-3-r3\`）、4、5A、5B、5C（\`M1-5C-r1\`）与 5D（\`M1-5D-r1\`）均已 \`已完成 + 已通过\`**；任务池 **39/52 已完成**（5D 12/12 任务全部 \`已完成\`，0 个开发中任务，仅剩步骤 6～9 \`T-040\`～\`T-052\` 13 个 \`待开发\`）。正式生效前端基线为 \`M1-5C-r1\`、后端基线为 \`M1-5D-r1\`，5D 验收生效快照位于 \`docs/test/evidence/M1/M1-5D-r1/accepted-snapshot/\`（提交时不可变快照 \`submission-snapshot/\` 与验证报告原字节保留）。当前服务运行状态：用户自行启动的后端 \`18080\`（\`uvicorn --reload\`）与前端 \`5180\` 均在线互通，复用勿重启。**授权边界**：本轮用户原话「验收通过 5D，并提交」= L3 验收通过 + 本地 Git \`add\`/\`commit\` 授权（**不含 \`git push\` 推送、不含启动步骤 6、不含修改前端健康轮询小瑕疵**）。后续仅在用户明确授权后执行 \`git push\`、启动步骤 6（从 \`T-040\` 起单 Agent 串行）或修复已登记观察项。`);

prog = lines.join('\n');
prog = mustReplace(prog, '、前端实现基线 5C（`M1-5C-r1`） |', '、前端实现基线 5C（`M1-5C-r1`）、后端实现基线 5D（`M1-5D-r1`） |', '交付基线');
lines = prog.split('\n');
replaceLineByPrefix('| 最后更新 |', `| 最后更新 | ${now.full} |`);
replaceLineByPrefix('| 5D | 后端实现 | 待验收 |',
  `| 5D | 后端实现 | 已完成 | 已通过 | [M1-5D-r1](#m1-5d-r1)（${now.minute} 用户明确原话「验收通过 5D，并提交」：12 个 5D 任务（\`T-022\`～\`T-026\`、\`T-033\`～\`T-039\`）全部完成，全部 5 个契约接口与 SPA 同源托管上线，后端 pytest 192/192、ruff/mypy strict 与真实端口冒烟及 37 项独立复核全过；提交时不可变快照 \`submission-snapshot/\` 原样保留，验收生效版本归档于 \`docs/test/evidence/M1/M1-5D-r1/accepted-snapshot/\`） |`);

// 待办与下一步总览：关闭 M1-5D-r1 验收行，插入步骤 6 准入待授权行
const idxTodoStart = lines.findIndex((l) => l === '## 待办与下一步总览');
const idxTodoEnd = lines.findIndex((l, i) => i > idxTodoStart && l === '## 项目概览');
if (idxTodoStart < 0 || idxTodoEnd < 0) throw new Error('待办总览边界未找到');
const todoBlock = lines.slice(idxTodoStart, idxTodoEnd).filter((l) => !l.startsWith('| 阶段验收 | M1-5D-r1 |') && !l.startsWith('| 阶段准入 | 启动 5D 剩余任务 |'));
const headerSepIdx = todoBlock.findIndex((l) => l.startsWith('|---'));
todoBlock.splice(headerSepIdx + 1, 0, '| 阶段准入 | 启动步骤 6 前后端整合 | 步骤 3（`M1-3-r3`）、5C（`M1-5C-r1`）、5D（`M1-5D-r1`）均已验收通过，步骤 6（`T-040`～`T-042`）前置验收门控已全部满足，但尚未获用户启动步骤 6 的明确授权 | 获用户明确授权后从 `T-040` 起单 Agent 串行推进；未授权前保持步骤 6 `待启动 + 未提交` | [STEP-6.md](tasks/M1/STEP-6.md) |');
lines.splice(idxTodoStart, idxTodoEnd - idxTodoStart, ...todoBlock);
prog = lines.join('\n');

// M1-5D-r1 区块更新
const rStart = prog.indexOf('<a id="m1-5d-r1"></a>');
const rEnd = prog.indexOf('<a id="m1-5c-r1"></a>', rStart);
if (rStart < 0 || rEnd < 0) throw new Error('M1-5D-r1 记录边界未找到');
let rec = prog.slice(rStart, rEnd);
rec = mustReplace(rec,
  '- **结论 / 用户反馈 / 通过时间**：待结论 / 无 / 无',
  `- **结论 / 用户反馈 / 通过时间**：已通过 / 用户明确原话「验收通过 5D，并提交」，确认 5D 后端实现整阶段（M1-5D-r1，含 T-022～T-026、T-033～T-039 共 12 个任务、全部 5 个契约接口与 SPA 同源托管）及已披露边界（步骤 6 跨端整合与步骤 8 专项测试留待后续阶段、Windows 无头 --reload 热替换边界）验收通过 / ${now.minute}`,
  '结论行');
rec = rec.replace(/^(- \*\*提交事件\*\*：.*)$/m, (m) => `${m}；${now.minute} 验收通过事件：用户明确给出结论「验收通过 5D，并提交」，本提交 \`M1-5D-r1\` 正式验收通过，阶段 5D 由 \`待验收 + 待结论\` 转为 \`已完成 + 已通过\`，成为当前正式生效后端实现基线。提交时不可变快照 \`submission-snapshot/\` 与验证报告保持原字节不变（原 \`SHA-256=\` 配对继续有效，官方核对仍为 21 项）；验收通过时的生效版本已另行归档至 \`docs/test/evidence/M1/M1-5D-r1/accepted-snapshot/\` 并附 \`manifest.json\`。同时按用户「并提交」授权执行**本地 Git \`git add\`/\`git commit\`**（提交精确哈希以 \`git rev-parse HEAD\` 实测为准；用户未说推送，故**不执行 \`git push\`**），\`accepted-snapshot/\` 与全部交付代码/测试/证据随本次本地提交入库。**不包含启动步骤 6、推送远端或修改前端健康轮询小瑕疵的授权**。`);
rec = mustReplace(rec,
  '[STEP-5D.md](tasks/M1/STEP-5D.md)（12 个 5D 任务验证表全部回填实测结果，当前生效 SHA256：`13c1600bcb3f4a0188278ffc4d28f491f0b9cbf6e1ab3e6480b78ddfc37c818b`）',
  `[STEP-5D.md](tasks/M1/STEP-5D.md)（当前生效文件：12 个 5D 任务验证表全部回填实测结果并含验收记录链接；验收生效版 SHA256：\`${stepShaAfter}\`，提交时快照内副本 SHA256 见提交 \`manifest.json\`）`,
  'STEP 材料行');
const mlMark = '../test/evidence/M1/M1-5D-r1/submission-snapshot/manifest.json)';
const mlIdx = rec.indexOf(mlMark);
if (mlIdx < 0) throw new Error('未找到提交 manifest 链接');
const mlEnd = rec.indexOf('\n', mlIdx);
rec = rec.slice(0, mlEnd + 1)
  + `  - 验收通过生效快照：目录 \`docs/test/evidence/M1/M1-5D-r1/accepted-snapshot/\`（按仓库相对路径镜像 98 个材料文件），清单 [manifest.json](../test/evidence/M1/M1-5D-r1/accepted-snapshot/manifest.json)（同时记录 \`sha256\` 与提交时 \`submissionSha256\`，区分提交快照与验收生效快照）。\n`
  + rec.slice(mlEnd + 1);
prog = prog.slice(0, rStart) + rec + prog.slice(rEnd);

// 用户确认记录 追加 5 列行（表尾最后一条数据行之后）
lines = prog.split('\n');
const ucHeaderIdx = lines.findIndex((l) => l.startsWith('| 日期时间 | 事项 | 类型'));
if (ucHeaderIdx < 0 || lines[ucHeaderIdx].split('|').length - 2 !== 5) throw new Error('用户确认记录表头异常');
let lastUc = ucHeaderIdx;
for (let i = ucHeaderIdx; i < lines.length; i++) {
  if (lines[i].startsWith('|')) {
    if (lines[i].split('|').length - 2 !== 5) throw new Error(`用户确认记录非 5 列行 ${i + 1}`);
    lastUc = i;
  } else if (i > ucHeaderIdx + 2) break;
}
lines.splice(lastUc + 1, 0, `| ${now.minute.replace('（UTC+8）', '')} | 步骤 5D（\`M1-5D-r1\`）验收通过与本地 Git 提交授权 | 基线 | 确认 \`M1-5D-r1\` 验收通过，5D 阶段转为 \`已完成 + 已通过\`（累计 39/52 任务完成），后端实现基线 \`M1-5D-r1\` 正式生效；同时授权本地 Git \`add\`/\`commit\` 入库；**不包含 \`git push\` 推送、启动步骤 6 或修改前端健康轮询小瑕疵** | 用户原话：「验收通过 5D，并提交」 |`);
prog = lines.join('\n');

// 风险门控行
lines = prog.split('\n');
const gateIdxs = lines.map((l, i) => (l.startsWith('- **当前阶段门控**：') ? i : -1)).filter((i) => i >= 0);
if (gateIdxs.length !== 1) throw new Error('风险门控行非唯一');
lines[gateIdxs[0]] = `- **当前阶段门控**：步骤 1-2、3（\`M1-3-r3\` \`v1.2\`）、4、5A（\`M1-5A-r3\`）、5B（\`M1-5B-r2\`）、5C（\`M1-5C-r1\`）、**5D（\`M1-5D-r1\`，${now.minute} 用户明确原话「验收通过 5D，并提交」）均已验收通过（\`已完成 + 已通过\`）**。步骤 6 的全部前置阶段（步骤 3、5C、5D）均已满足准入门控，但按标准路径须获用户明确启动授权后才进入步骤 6（从 \`T-040\` 起单 Agent 串行推进，未授权前步骤 6 保持 \`待启动 + 未提交\`）。Git 授权边界：本轮仅授权本地 \`git add\`/\`git commit\`（入库后本地工作区干净，\`HEAD\` 领先 \`origin/main\` 1 个提交），**未授权 \`git push\` 推送远端**。`;
prog = lines.join('\n');

// 文件末尾追加验收通过快照（历史快照原文不改）
if (!prog.endsWith('\n')) prog += '\n';
prog += `\n### ${now.stamp} 5D 整阶段验收通过快照

**当前进度**：里程碑 M1 任务池 **39/52 已完成**；**步骤 5D 已验收通过（\`已完成 + 已通过\`，\`M1-5D-r1\`）**，用户原话「验收通过 5D，并提交」，正式生效后端实现基线已归档至 \`docs/test/evidence/M1/M1-5D-r1/accepted-snapshot/\`。

**已完成**：
- 步骤 1-2、3（\`M1-3-r3\`）、4、5A、5B、5C（\`M1-5C-r1\`）、5D（\`M1-5D-r1\`）共 7 个阶段的 L3 业务验收
- 5D 全部 12 个任务（\`T-022\`～\`T-026\`、\`T-033\`～\`T-039\`）与全部 5 个契约接口、\`SpaStaticFiles\` 同源托管、\`.env.example\` 收口

**进行中**：
- 无开发中编码任务（0 个任务 \`开发中\`）；步骤 6～9 保持 \`待启动 + 未提交\`、13 个任务 \`待开发\`

**下一步**：
- 完成用户授权的本地 Git \`commit\`（不执行 \`push\`），提交完成后工作区干净、\`HEAD\` 领先 \`origin/main\` 1 个提交
- 待用户决定是否授权启动步骤 6 前后端整合（从 \`T-040\` 起）以及是否执行 \`git push\` 推送远端

**风险与阻塞**：
- 无 5D 阶段门控阻塞；跨端整合专项回归（步骤 6～7）、71 个 PRD 场景与性能/专项安全测试（步骤 8）按序待后续授权启动；前端开发态 StrictMode 健康轮询取消日志与首屏 ≤5s 延迟仅为开发态观察项（功能已实测正常），未获授权不改动。
`;
fs.writeFileSync(progPath, prog, 'utf8');

// 4) 生成 accepted-snapshot（镜像提交 manifest 中的 98 个路径）
const subManifestPath = path.join(evDir, 'submission-snapshot/manifest.json');
const subManifest = JSON.parse(fs.readFileSync(subManifestPath, 'utf8'));
const accDir = path.join(evDir, 'accepted-snapshot');
if (fs.existsSync(accDir)) fs.rmSync(accDir, { recursive: true, force: true });
fs.mkdirSync(accDir, { recursive: true });

const accFiles = [];
let unchangedSinceSub = 0;
for (const item of subManifest.files) {
  const rel = item.path;
  const liveBytes = fs.readFileSync(path.join(root, rel));
  const liveSha = sha256(liveBytes);
  const dest = path.join(accDir, rel);
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  fs.writeFileSync(dest, liveBytes);
  if (liveSha === item.sha256) unchangedSinceSub += 1;
  accFiles.push({ path: rel, sizeBytes: liveBytes.length, sha256: liveSha, submissionSha256: item.sha256, changedSinceSubmission: liveSha !== item.sha256 });
}
accFiles.sort((a, b) => a.path.localeCompare(b.path));
const accManifest = {
  recordId: 'M1-5D-r1',
  milestone: 'M1',
  stage: '5D',
  type: 'accepted-snapshot（用户 L3 验收通过时持久生效快照）',
  statusAtAcceptance: '已完成 + 已通过',
  acceptedAt: now.full,
  acceptedBy: '用户 L3 业务验收（原话：验收通过 5D，并提交）',
  date: '2026-12-25',
  immutableSubmissionSnapshot: 'docs/test/evidence/M1/M1-5D-r1/submission-snapshot/（提交后原字节未动）',
  snapshotDirRepoRelative: 'docs/test/evidence/M1/M1-5D-r1/accepted-snapshot',
  notes: 'sha256/sizeBytes 对应验收通过时生效文件；submissionSha256 对应提交时 submission-snapshot 内文件。差异仅限验收状态视图文档（project-progress.md、STEP-5D.md 与 dev-info.md 运行/验收状态事实）；全部后端代码、测试与提交时验证报告保持提交原字节。',
  fileCount: accFiles.length,
  files: accFiles,
};
fs.writeFileSync(path.join(accDir, 'manifest.json'), JSON.stringify(accManifest, null, 2) + '\n', 'utf8');

// 5) 自检（含历史快照与提交快照完全未变）
const subCheckErrors = [];
for (const item of subManifest.files) {
  const b = fs.readFileSync(path.join(evDir, 'submission-snapshot', item.path));
  if (sha256(b) !== item.sha256) subCheckErrors.push(`submission-snapshot 变化: ${item.path}`);
  // 提交 manifest 对应的 live 源若已修改，只允许是 3 个状态视图文档
}
const subActualFiles = [];
function walk(d, base) {
  for (const ent of fs.readdirSync(d, { withFileTypes: true })) {
    const p = path.join(d, ent.name);
    if (ent.isDirectory()) walk(p, base);
    else {
      const rel = path.relative(base, p).split(path.sep).join('/');
      if (rel !== 'manifest.json') subActualFiles.push(rel);
    }
  }
}
walk(path.join(evDir, 'submission-snapshot'), path.join(evDir, 'submission-snapshot'));
if (subActualFiles.length !== subManifest.fileCount || subManifest.files.length !== 98) subCheckErrors.push('submission-snapshot 文件数不等于 98');

let accLiveMismatch = 0;
for (const f of accManifest.files) {
  const liveB = fs.readFileSync(path.join(root, f.path));
  const snapB = fs.readFileSync(path.join(accDir, f.path));
  if (sha256(liveB) !== f.sha256 || sha256(snapB) !== f.sha256) accLiveMismatch += 1;
}
const changedFiles = accFiles.filter((f) => f.changedSinceSubmission).map((f) => f.path).sort();
const expectedChanged = ['docs/info/dev/dev-info.md', 'docs/plan/project-progress.md', 'docs/plan/tasks/M1/STEP-5D.md'].sort();
const changedSetOk = JSON.stringify(changedFiles) === JSON.stringify(expectedChanged);

function checkHistDir(snapRelDir, expectedCount) {
  const dir = path.join(root, snapRelDir);
  const m = JSON.parse(fs.readFileSync(path.join(dir, 'manifest.json'), 'utf8'));
  if (m.files.length !== expectedCount) return false;
  for (const f of m.files) {
    if (sha256(fs.readFileSync(path.join(dir, f.path))) !== f.sha256) return false;
  }
  return true;
}
const historicalIntact = [
  checkHistDir('docs/test/evidence/M1/M1-5C-r1/submission-snapshot', 52),
  checkHistDir('docs/test/evidence/M1/M1-5C-r1/accepted-snapshot', 52),
  checkHistDir('docs/test/evidence/M1/M1-3-r3/submission-snapshot', 23),
];

const progNow = fs.readFileSync(progPath, 'utf8');
const taskRows = progNow.split('\n').filter((l) => /^\| T-\d{3} \|/.test(l));
const completedTasks = taskRows.filter((l) => l.split('|')[4].trim() === '已完成').length;
const pendingTasks = taskRows.filter((l) => l.split('|')[4].trim() === '待开发').length;
const devTasks = taskRows.filter((l) => l.split('|')[4].trim() === '开发中').length;
const fiveDTaskDone = taskRows.filter((l) => l.split('|')[3].trim() === 'M1/5D' && l.split('|')[4].trim() === '已完成').length;
const stageRowsOk = ['| 1-2 |', '| 3 |', '| 4 |', '| 5A |', '| 5B |', '| 5C |', '| 5D |'].every((pre) => {
  const row = progNow.split('\n').find((l) => l.startsWith(pre));
  return row && row.includes('| 已完成 | 已通过 |');
});
const prdSha = sha256(fs.readFileSync(path.join(root, 'docs/prd/prd.md')));

const result = {
  verifiedAt: now.full,
  submissionSnapshotUnchanged: subCheckErrors.length === 0,
  subCheckErrors,
  acceptedSnapshotLiveAndManifestMatch: accLiveMismatch === 0 && accManifest.fileCount === 98,
  accLiveMismatch,
  changedSinceSubmissionCount: changedFiles.length,
  changedFiles,
  changedFilesOnlyExpectedStatusDocs: changedSetOk,
  unchangedSinceSubmissionCount: unchangedSinceSub,
  serverCodeAndTestsUnchangedSinceSubmission: changedFiles.every((f) => !f.startsWith('server/')),
  fiveDTaskStatusCompleted: fiveDTaskDone,
  totalTaskRows: taskRows.length,
  completedTasks, pendingTasks, devTasks,
  stageOverviewAllPassedUpTo5D: stageRowsOk,
  historicalAcceptedSnapshotsIntact: historicalIntact.every(Boolean),
  conclusionLine: progNow.slice(rStart).split('\n').find((l) => l.startsWith('- **结论 / 用户反馈 / 通过时间**：已通过')),
  prdSha256Unchanged: prdSha === '5d0668b3a0d640a84784837504ef084030889c73afe8d6b05cdfb20b0e0fc480',
};
result.allPassed = result.submissionSnapshotUnchanged && result.acceptedSnapshotLiveAndManifestMatch
  && result.changedFilesOnlyExpectedStatusDocs && result.serverCodeAndTestsUnchangedSinceSubmission
  && result.fiveDTaskStatusCompleted === 12 && result.completedTasks === 39 && result.pendingTasks === 13
  && result.devTasks === 0 && result.stageOverviewAllPassedUpTo5D && result.historicalAcceptedSnapshotsIntact
  && result.prdSha256Unchanged;

fs.writeFileSync(path.join(evDir, 'acceptance-l3-result.json'), JSON.stringify(result, null, 2) + '\n', 'utf8');
console.log(JSON.stringify(result, null, 2));
process.exit(result.allPassed ? 0 : 1);
