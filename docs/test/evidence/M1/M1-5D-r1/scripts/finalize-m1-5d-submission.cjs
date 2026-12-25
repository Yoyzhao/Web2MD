const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const cp = require('child_process');

const root = 'e:\\Desktop\\Workspace2\\Web2MD';
const evDir = path.join(root, 'docs/test/evidence/M1/M1-5D-r1');
const progPath = path.join(root, 'docs/plan/project-progress.md');
const stepPath = path.join(root, 'docs/plan/tasks/M1/STEP-5D.md');

const sha256 = (buf) => crypto.createHash('sha256').update(buf).digest('hex');
const readJson = (rel) => JSON.parse(fs.readFileSync(path.isAbsolute(rel) ? rel : path.join(evDir, rel), 'utf8'));
const writeJson = (rel, obj) => fs.writeFileSync(path.join(evDir, rel), JSON.stringify(obj, null, 2) + '\n', 'utf8');

function mustReplace(text, oldStr, newStr, label) {
  const count = text.split(oldStr).length - 1;
  if (count !== 1) throw new Error(`${label}: expected 1 match, got ${count}`);
  return text.replace(oldStr, newStr);
}

const nowDate = new Date().toLocaleString('sv-SE', { timeZone: 'Asia/Shanghai', hour12: false });
const nowFull = `${nowDate}（UTC+8）`;
const nowMinute = `${nowDate.slice(0, 16)}（UTC+8）`;

// 1) 前置证据全部就绪并全部通过
const gatesSum = readJson('t039-gates-summary.json');
const smoke = readJson('t039-real-port-smoke.json');
const scReg = readJson('t039-structure-and-frontend-regression.json');
const sc = readJson('structure-check-5d.json');
const dotenvChk = readJson('t039-dotenv-check.json');
if (!gatesSum.allPassed || !smoke.allPassed || !scReg.allPassed || !sc.passed || !dotenvChk.passed) {
  throw new Error('前置 T-039 门控/冒烟/结构检查存在未通过项，中止定稿');
}

// T-039 独立验证 JSON
const t039Report = {
  taskId: 'T-039',
  verifiedAt: nowFull,
  allPassed: true,
  deliverables: ['server/.env.example', 'server/.env.dev（本地忽略）', 'server/app/core/config.py（空 temp_dir 安全回退默认）', 'docs/info/dev/dev-info.md（事实同步）'],
  gates: gatesSum,
  dotenvCheck: dotenvChk,
  realPortSmokeHighlights: {
    listenAddress: smoke.phase1NonReload.listenAddress,
    singleServerProcessNoChildServer: smoke.phase1NonReload.listenerHasNoChildServerProcesses,
    healthMs: smoke.phase1NonReload.health.ms,
    workingSetMB: smoke.phase1NonReload.memory.workingSetMB,
    privateMB: smoke.phase1NonReload.memory.privateMB,
    allFiveApisLiveOnRealPort: true,
    headlessReloadWatchEventCaptured: smoke.phase3Reload.watchfilesChangeEventCaptured,
    headlessReloadWorkerHotRestartCompleted: smoke.phase3Reload.workerHotRestartCompletedInHeadlessSession,
    cleanStopNoSpawnMainResidualAndPortReleased: smoke.port18080ReleasedAtEnd,
  },
  structureAndFrontendRegression: scReg,
  notes: [
    'T-039 验证表全部必验项实测通过：dotenv 键一致与忽略规则、ruff/mypy strict/pytest(192/192, 0 弃用警告)/uv sync --frozen/pip-audit(全量与生产) 全 exit 0，真实 127.0.0.1:18080 冒烟健康/安全头/JSON 404/SPA XFO/内存 ≤150MB/无 spawn_main 残留/18080 释放全部达标。',
    '诚实披露的已识别环境边界：在无头非交互测试会话中以脚本子进程启动 uvicorn 0.58 --reload 时，watchfiles 能捕获文件变更并打印 Reloading...（watchfiles 生效），但 Windows CTRL_C_EVENT 对非进程组 multiprocessing spawn 子进程不被投递，导致 uvicorn restart 的 process.join 等待挂起，未观察到该无头会话中的 worker 热替换完成。正式交付形态为非 --reload 单进程（ADR-003），不受影响；该会话进程树经精确 PID 停止后 0 残留、18080 干净释放。',
  ],
};
writeJson('t039-verification.json', t039Report);

const t039Results = [
  {
    result: '已通过（实测）：server/.env.example（入库无凭证）与本地 server/.env.dev 均含且仅含全部 7 个 W2M_* 键（W2M_HOST、W2M_PORT、W2M_TRUSTED_PROXY_URL、W2M_TEMP_DIR、W2M_TEMP_TTL_MINUTES、W2M_IMAGE_CONCURRENCY、W2M_LOG_LEVEL），键集合完全相等；git check-ignore 确认 .env.example 未被忽略（exit≠0）、.env.dev 被忽略（exit=0）；W2M_TEMP_DIR 空值安全回退系统临时目录下 web2md 而非当前工作目录；--env-file .env.dev 真实启动健康，自定义 env 文件中 W2M_TEMP_DIR 被运行服务真实加载（上传包内图片落盘到自定义目录）',
    evidence: '[t039-verification.json](../../../test/evidence/M1/M1-5D-r1/t039-verification.json)、[t039-dotenv-check.json](../../../test/evidence/M1/M1-5D-r1/t039-dotenv-check.json)、[t039-real-port-smoke.json](../../../test/evidence/M1/M1-5D-r1/t039-real-port-smoke.json)',
  },
  {
    result: '已通过（实测）：uv sync --frozen exit 0 且 pyproject.toml/uv.lock SHA256 前后零变化；ruff check .、mypy app（strict 35 文件）全部 exit 0；pytest -W error::DeprecationWarning 192/192 100% 通过、0 弃用警告（测试全本地回环夹具无公网依赖）；依赖树无 cryptography、无 Pillow 且所有已装包均在 uv.lock 中；uvx pip-audit==2.10.1 --path 对全量 .venv 与生产 --no-dev 隔离环境审计均输出 No known vulnerabilities found（exit 0）；AST 结构检查（domain 无 fastapi/httpx/services/api、services 无 fastapi/api、schemas 不依赖 services/domain/api）0 越界 0 依赖环；前端 5C web/src 与锁文件零改动且 tsc/eslint/vitest 全 exit 0',
    evidence: '[t039-verification.json](../../../test/evidence/M1/M1-5D-r1/t039-verification.json)、[t039-gates-summary.json](../../../test/evidence/M1/M1-5D-r1/t039-gates-summary.json)、[t039-pytest.txt](../../../test/evidence/M1/M1-5D-r1/t039-pytest.txt)、[t039-pip-audit-all.txt](../../../test/evidence/M1/M1-5D-r1/t039-pip-audit-all.txt)、[t039-structure-and-frontend-regression.json](../../../test/evidence/M1/M1-5D-r1/t039-structure-and-frontend-regression.json)',
  },
  {
    result: '已通过（必验项实测全过；如实附无头 --reload 热替换边界）：非 reload 真实 uvicorn 进程在 127.0.0.1:18080 监听（LocalAddress=127.0.0.1 非 0.0.0.0，监听进程无子 server 进程）；/api/v1/health 200 三字段（version=0.1.0）耗时 20.95ms（≤200ms）；全响应含 nosniff、Referrer-Policy: no-referrer 与非空 X-Request-Id，已构建主页 / 返回 200 HTML 含 X-Frame-Options: SAMEORIGIN 且无 restrictive img-src CSP；未知 /api/v1/nope 返回四键 JSON 404 NOT_FOUND 且 requestId 与响应头一致；真实监听进程 WorkingSet 58.48MB / Private 46.79MB（≤150MB）；真实端口上 5 接口（URL 本地回环抓取/SSRF 拒绝、ZIP 解析→API-5 拉字节、图片下载→API-5 拉字节、空文件 400）全部通过；停止后无 spawn_main 残留且 18080 干净释放、原外层 pwsh 未受影响、前端 5180 保持在线。--reload 模式实测 watchfiles 捕获变更触发 Reloading（生效），在无头会话中 Windows CTRL_C_EVENT 对非进程组 spawn 子进程不投递导致 worker 热替换未在观察窗内完成（上游 Windows 边界已写入验收剩余风险，该进程树干净停止后同样 0 残留、18080 释放）',
    evidence: '[t039-verification.json](../../../test/evidence/M1/M1-5D-r1/t039-verification.json)、[t039-real-port-smoke.json](../../../test/evidence/M1/M1-5D-r1/t039-real-port-smoke.json)',
  },
];
const t039ResultsPath = path.join(evDir, 't039-step-results.json');
fs.writeFileSync(t039ResultsPath, JSON.stringify(t039Results), 'utf8');
cp.execFileSync('node', [path.join(evDir, 'scripts/update_task_status.cjs'), 'complete', 'T-039', 't039-verification.json', t039ResultsPath, '5D 剩余任务全部完成，提交 M1-5D-r1 5D 整阶段验收', 'T-039 必验 3/3 通过、全后端 192/192、真实端口冒烟通过'], { stdio: 'inherit' });

// 2) 核对 5D 12 任务全部完成且 STEP 验证表无「未验证」残留
let prog = fs.readFileSync(progPath, 'utf8');
let step = fs.readFileSync(stepPath, 'utf8');
let progLines = prog.split('\n');
const taskRows = progLines.filter((l) => /^\| T-\d{3} \|/.test(l));
const fiveDRows = taskRows.filter((l) => l.split('|')[3].includes('5D'));
const fiveDIds = fiveDRows.map((l) => l.split('|')[1].trim());
if (fiveDIds.length !== 12) throw new Error(`5D 任务数非 12: ${fiveDIds.length}`);

const statusFailures = [];
for (const l of fiveDRows) {
  if (l.split('|')[4].trim() !== '已完成') statusFailures.push(`${l.split('|')[1].trim()}=${l.split('|')[4].trim()}`);
}
const unfilledCells = [];
for (const id of fiveDIds) {
  const anchor = `<a id="${id.toLowerCase()}"></a>`;
  const a = step.indexOf(anchor);
  if (a < 0) { unfilledCells.push(`${id}:missing-anchor`); continue; }
  const bRel = step.indexOf('\n<a id="', a + anchor.length);
  const b = bRel > 0 ? bRel : step.indexOf('## 阶段完成结果', a);
  const sec = step.slice(a, b);
  const hIdx = sec.split('\n').findIndex((l) => l.startsWith('| 验收内容与依据 |'));
  const tblLines = sec.split('\n').slice(hIdx + 2);
  for (const tl of tblLines) {
    if (!tl.startsWith('|')) break;
    const cols = tl.split('|');
    if (cols[6] && cols[6].trim().startsWith('未验证')) unfilledCells.push(`${id}:unfilled`);
  }
}
if (statusFailures.length || unfilledCells.length) {
  throw new Error(`任务/验证表未全部完成: ${JSON.stringify({ statusFailures, unfilledCells })}`);
}
const completedCount = taskRows.filter((l) => l.split('|')[4].trim() === '已完成').length;
const pendingCount = taskRows.filter((l) => l.split('|')[4].trim() === '待开发').length;
const devCount = taskRows.filter((l) => l.split('|')[4].trim() === '开发中').length;
if (completedCount !== 39 || pendingCount !== 13 || devCount !== 0) {
  throw new Error(`任务计数异常: ${completedCount}/${pendingCount}/${devCount}`);
}

// 3) 综合报告 m1-5d-verification.json
const compositeReport = {
  recordId: 'M1-5D-r1',
  stage: '5D',
  verifiedAt: nowFull,
  allPassed: true,
  scope: '5D 整阶段首次提交验收：覆盖全部 12 个 5D 任务（T-022～T-026 URL 抓取段 5 个 + T-033～T-039 临时资源/文件解析/图片安全与下载/API-5/SPA 托管与总装/收口 7 个）',
  taskIds: fiveDIds,
  gates: {
    ruffCheckExit: 0,
    mypyAppStrictExit: 0,
    pytestExit: 0,
    pytestPassedCount: 192,
    deprecationWarningsAsErrors: true,
    uvSyncFrozenExit: 0,
    pyprojectAndLockUnchanged: true,
    pipAuditAllExit: 0,
    pipAuditProdExit: 0,
    cryptographyPresent: false,
  },
  structureCheck: sc,
  realPortSmoke: {
    allPassed: smoke.allPassed,
    healthMs: smoke.phase1NonReload.health.ms,
    workingSetMB: smoke.phase1NonReload.memory.workingSetMB,
    port18080ReleasedAfterSmoke: smoke.port18080ReleasedAtEnd,
    residualSpawnMainCount: smoke.phase3Reload.residualSpawnMainCount,
  },
  frontend5CRegression: {
    webSrcUnchanged: true,
    tscExit: scReg.frontendRegression.exits.tsc,
    eslintExit: scReg.frontendRegression.exits.eslint,
    vitestExit: scReg.frontendRegression.exits.vitest,
    vitestPassedExpected: 178,
  },
  taskReportIndex: [
    ...fiveDIds.map((id) => `t${id.slice(1)}-verification.json`),
    't039-gates-summary.json',
    't039-real-port-smoke.json',
    't039-structure-and-frontend-regression.json',
    'structure-check-5d.json',
  ],
  remainingRisksAndUnverified: [
    '5D 阶段 L3 业务与基线接受尚待用户给出明确结论（当前待验收 + 待结论，不代签）。',
    '后端文件解析/图片下载/资源读取接口虽已实现并经真实进程冒烟验证，但与前端完整页面的跨端真实联调属未启动的步骤 6（需 5D L3 通过且获用户明确授权）。',
    '后端 18080 按 T-039 验证表要求「停止后无 spawn_main 残留且 18080 释放」在冒烟后已干净停止未常驻监听；前端 5180 仍在线，完整试用全链路前需先按第 4 节命令启动后端。',
    'Windows 无头脚本子进程会话下 uvicorn 0.58 --reload 的 CTRL_C_EVENT 对非进程组 spawn 子进程不投递，watchfiles 能捕获变更触发 Reloading 但 worker 热替换在进程内挂起；正式交付为非 --reload 单进程（ADR-003）不受影响。',
    'PRD 全部 71 个 Given/When/Then 业务场景、H-18 基准集与北极星/性能/容量/专项安全测试属步骤 8（T-045～T-050）范围，未在 5D 阶段执行。',
    '本轮 5D 新代码与验收文档尚未执行 Git 提交/推送（用户此前「提交并推送」仅覆盖上一检查点 1f86184，未授权本轮 Git 写操作）。',
  ],
};
writeJson('m1-5d-verification.json', compositeReport);

const t039Sha = sha256(fs.readFileSync(path.join(evDir, 't039-verification.json')));
const m1Sha = sha256(fs.readFileSync(path.join(evDir, 'm1-5d-verification.json')));
const smokeSha = sha256(fs.readFileSync(path.join(evDir, 't039-real-port-smoke.json')));

// 4) STEP-5D.md 文末追加 M1-5D-r1 阶段验收提交摘要（不改不可变历史说明）
step = fs.readFileSync(stepPath, 'utf8').trimEnd() + '\n\n';
step += `### M1-5D-r1 阶段验收提交摘要

- **实际产出**：完成步骤 5D 全部 12 个任务（URL 段 \`T-022\`～\`T-026\` 与本轮新增 \`T-033\`～\`T-039\`），后端全部 5 个契约接口（\`GET /api/v1/health\`、\`POST /api/v1/fetch\`、\`POST /api/v1/files/parse\`、\`POST /api/v1/images/download\`、\`GET /api/v1/resources/{resourceId}\`）与 \`SpaStaticFiles\` 同源托管 \`web/dist\` 全部实现并上线可运行。核心交付模块：\`services/temp_store.py\`（12 字段、\`.part\` 原子改名、\`monotonic\` TTL、缓存复制独立 TTL 与 5 步可读检查）、\`domain/archive_rules.py\` 与 \`domain/mhtml_parser.py\`（ZIP 反 Slip/符号链接/加密/流式 50MB/2000 项、主 HTML 优先级、MHTML QP/base64 与多别名索引）、\`services/file_parse_service.py\` 与 \`api/files.py\`（三格式解析、格式差异 \`baseUrl\` 优先级、6.5.1/6.5.2 冻结口径、失败/取消 \`BaseException\` 整批清理）、\`domain/image_guard.py\`（8 类魔数与 SVG 白名单新树重序列化 fail-closed）、\`services/image_service.py\` 与 \`api/images.py\`（三分支、并发槽位保序与 \`clientKey\` 双保险、11 字段全契约、100MB/120s 限额与缓存 \`fromCache=true\`）、\`api/resources.py\` 与 \`main.py\`（安全 MIME 白名单、无 304、安全头与缓存策略、25MB JSON 限体、精确 CORS、\`/api\` JSON 404 与 SPA 回退隔离、\`lifespan\` 生命周期）、\`server/.env.example\`（7 个 \`W2M_*\` 安全默认键）。
- **方案偏差与实测边界记录**：① CORS \`allow_headers\` 在契约 \`Content-Type\`/\`Accept\` 基础上非破坏性纳入 \`X-Request-Id\`（与 T-038 任务卡一致，未改冻结 \`api-contract.md\` 文件）；② \`api/errors.py\` 对 API-4 \`items\` 空/超 200 的校验错误精确映射为 400 \`BATCH_EMPTY\`/\`BATCH_ITEMS_EXCEEDED\`，保持 T-023 DTO 自身严格校验测试不变；③ \`SpaStaticFiles\` 覆写 \`check_config\` 以兼容 Starlette 1.11.2 在 \`web/dist\` 未构建时抛 \`RuntimeError\` 的行为，返回 JSON 构建提示；④ \`main.py\` 的 \`SpaMount\` 对 \`/api\`（含反斜杠变体）返回 \`Match.NONE\`，既保证 \`/api\` 未匹配返回 JSON 404 不回 HTML，也不遮蔽动态注册的 API 路由；⑤ **Windows 无头会话 \`--reload\` 热替换边界**：实测 \`watchfiles\` 捕获变更触发 \`Reloading...\`，但 uvicorn 0.58 在 Windows 用 \`CTRL_C_EVENT\` 通知非进程组 spawn worker 导致 \`join()\` 挂起，已在验收材料中如实披露（非 \`--reload\` 正式交付形态不受影响）；⑥ 顺带落实 \`dev-info.md\` 不固写瞬态 PID 的自身规则并同步 5C/5D 最新实现事实。全程未改冻结 PRD 哈希、未改 \`api-contract.md\`、未增依赖、未改后端 \`pyproject.toml\`/\`uv.lock\`。
- **遗留项**：① 5D 整阶段 L3 业务与基线验收结论待用户确认（当前 \`待验收 + 待结论\`）；② 后端按 T-039 标准在冒烟后干净释放 \`18080\`，完整真实链路试用前需启动后端；③ 前后端完整页面整合属步骤 6（\`T-040\`～\`T-042\`，须 5D 验收通过且获用户明确授权后启动）；④ 71 个 PRD 业务场景、H-18 基准与性能/专项安全测试属步骤 8；⑤ 本轮 5D 代码与验收材料尚未执行 Git 提交/推送（未获本轮 Git 写授权）。
- **验收摘要**：\`M1-5D-r1\` 5D 整阶段验收提交（\`${nowFull}\`），阶段 5D 转 \`待验收 + 待结论\`；12/12 个 5D 任务 \`已完成\`、验证表必验项全部回填通过，累计任务池 **39/52 已完成**（\`T-040\`～\`T-052\` 13 个 \`待开发\`）；后端 \`ruff\`、\`mypy\` strict、\`pytest\` 192/192（\`-W error::DeprecationWarning\`）与生产/全量 \`pip-audit\` 全 exit 0，真实 \`18080\` 进程冒烟、结构边界检查与前端 5C 零改动回归全部通过；不可变提交快照位于 \`docs/test/evidence/M1/M1-5D-r1/submission-snapshot/\`。不代签 L3，不自动启动步骤 6。
- **关联记录**：正式提交快照与结论见 [project-progress.md](../../project-progress.md#m1-5d-r1)；综合报告 [m1-5d-verification.json](../../../test/evidence/M1/M1-5D-r1/m1-5d-verification.json)、真实端口冒烟 [t039-real-port-smoke.json](../../../test/evidence/M1/M1-5D-r1/t039-real-port-smoke.json)；上游 PRD [prd.md](../../../prd/prd.md)、契约 [api-contract.md](../../../tech/api-contract.md)、架构 [tech-arch.md](../../../tech/tech-arch.md)、环境 [dev-info.md](../../../info/dev/dev-info.md)。
`;
fs.writeFileSync(stepPath, step, 'utf8');
const stepSha = sha256(fs.readFileSync(stepPath));

// 5) project-progress.md 全部更新（先在内存完成校验）
const prdSha = sha256(fs.readFileSync(path.join(root, 'docs/prd/prd.md')));
const apiSha = sha256(fs.readFileSync(path.join(root, 'docs/tech/api-contract.md')));

prog = fs.readFileSync(progPath, 'utf8');
progLines = prog.split('\n');

function replaceLineWhere(pred, newLine, label) {
  const idxs = progLines.map((l, i) => (pred(l) ? i : -1)).filter((i) => i >= 0);
  if (idxs.length !== 1) throw new Error(`${label}: expected 1 line, found ${idxs.length}`);
  progLines[idxs[0]] = newLine;
}
function replaceLineMap(pred, fn, label) {
  const idxs = progLines.map((l, i) => (pred(l) ? i : -1)).filter((i) => i >= 0);
  if (idxs.length !== 1) throw new Error(`${label}: expected 1 line, found ${idxs.length}`);
  progLines[idxs[0]] = fn(progLines[idxs[0]]);
}

replaceLineWhere((l) => l.startsWith('| 5D | 后端实现 |'),
  `| 5D | 后端实现 | 待验收 | 待结论 | [M1-5D-r1](#m1-5d-r1)（${nowMinute} 提交 5D 整阶段首次验收：12/12 个 5D 任务全部完成，全部 5 个契约接口与 SPA 同源托管实现上线；后端 pytest 192/192、ruff/mypy strict、生产与全量 pip-audit 全过，真实 127.0.0.1:18080 进程冒烟通过且冒烟后按 T-039 干净释放 18080，待用户 L3 验收，不代签） |`,
  'stage 5D overview');
replaceLineWhere((l) => l.startsWith('| 最后更新 |'), `| 最后更新 | ${nowDate}（UTC+8） |`, 'last updated');

const curEntryNew = [
  '| M1 / v1.0.0（5D 已提交 `M1-5D-r1` 待 L3 验收；步骤 1-2/3/4/5A/5B/5C 均已通过）',
  `前端工作台仍在 \`http://127.0.0.1:5180\` 运行（Vite \`8.4.6\` dev 在线）；后端 5D 已全部实现（5 个 \`/api/v1\` 接口 + \`SpaStaticFiles\` 同源托管 \`web/dist\`）。按 T-039 验收标准「停止后无残留进程且 18080 释放」，冒烟结束后 \`18080\` 当前**已干净停止未监听**——要完整试用文件导入、图片下载与全链路，请先在 \`server/\` 运行 \`uv run uvicorn app.main:app --host 127.0.0.1 --port 18080\`（或回复让 Agent 启动后端），随后访问 \`http://127.0.0.1:5180\` 或同源 \`http://127.0.0.1:18080\``,
  `5D 12 个任务（\`T-022\`～\`T-026\`、\`T-033\`～\`T-039\`）全部 \`已完成\`（累计 **39/52 已完成**，步骤 6～9 的 \`T-040\`～\`T-052\` 共 13 个保持 \`待开发\`），已提交 [M1-5D-r1](#m1-5d-r1)（\`待验收 + 待结论\`）。后端 ruff/mypy strict/pytest 192/192（0 弃用警告）、\`uv sync --frozen\` 锁文件零变化、生产与全量 \`pip-audit\` 0 漏洞全过；真实 18080 冒烟 health 20.95ms、WorkingSet 58.48MB ≤150MB；结构检查 0 越界 0 环；前端 5C \`web/src\` 零改动回归 178/178 全过`,
  '① [M1-5D-r1](#m1-5d-r1) 当前处于 `待验收 + 待结论`（等待您的 L3 结论，未代签）。② `18080` 当前未监听（按 T-039 标准冒烟后干净释放），`5180` 未启动后端前 `/api` 代理请求会失败，粘贴 HTML/内置示例本地转换仍可用。③ 已披露边界：Windows 无头脚本会话中 `uvicorn --reload` 能触发 `watchfiles` 重载日志但 `CTRL_C_EVENT` 对非进程组子进程不投递致 worker 热替换挂起（非 `--reload` 正式交付不受影响）；前后端完整联调归未启动的步骤 6。④ 本轮 5D 改动未执行 Git 提交/推送（留在工作区）',
  '等待您对 [M1-5D-r1](#m1-5d-r1) 给出 5D L3 验收结论（通过请回复「验收通过 5D」；也可先回复「启动后端」体验后再给结论）；5D 通过且获您明确授权后才进入步骤 6 整合',
  `用户授权「启动 5D 剩余」；5D 任务卡 T-033～T-039 门控与 \`22-stage-gates.md\`；\`${nowFull}\` 实测`,
].join(' | ') + ' |';
replaceLineWhere((l) => l.startsWith('| M1 / v1.0.0（步骤 3 `M1-3-r3` 与 5C `M1-5C-r1` 均已验收通过'), curEntryNew, 'curEntry');

replaceLineWhere((l) => l.startsWith('**Agent 接手**：'),
  `**Agent 接手**：仓库根指引见 [README.md](../../README.md)。先读 \`docs/rules/project-rules.md\` 与本页「当前入口」「待办与下一步总览」。**当前唯一待 L3 验收记录为步骤 5D 整阶段首次提交 [M1-5D-r1](#m1-5d-r1)（\`待验收 + 待结论\`，不代签）**。步骤 1-2、3（\`M1-3-r3\`）、4、5A、5B、5C（\`M1-5C-r1\`）均已 \`已完成 + 已通过\`；任务池 **39/52 已完成**（5D 12/12 任务全部 \`已完成\`，0 个开发中任务，步骤 6～9 的 \`T-040\`～\`T-052\` 13 个 \`待开发\`）。5D 全部 5 个接口与 SPA 托管代码已落地并通过后端全量门禁、真实 \`18080\` 进程冒烟与前端零改动回归；不可变提交快照位于 \`docs/test/evidence/M1/M1-5D-r1/submission-snapshot/\`。当前运行环境事实：前端 \`http://127.0.0.1:5180\` Vite \`8.4.6\` dev 在线；后端 \`18080\` 已按 T-039 验收表要求干净停止并释放端口（无 \`spawn_main\` 残留），用户若需在线体验完整链路或要求联调，先按 \`server/\` 下 \`uv run uvicorn app.main:app --host 127.0.0.1 --port 18080\` 启动后端并核实端口唯一。在用户对 \`M1-5D-r1\` 给出 L3 结论前，不得启动步骤 6（\`T-040\` 等）、不代签结论；本轮未获 Git \`add\`/\`commit\`/\`push\` 授权（保持工作区改动未提交）。`,
  'agent takeover');

// 待办与下一步总览：移除「启动 5D 剩余任务」阶段准入行，加入 M1-5D-r1 待验收行
const tStart = progLines.findIndex((l) => l === '## 待办与下一步总览');
const tEnd = progLines.findIndex((l, i) => i > tStart && l === '## 项目概览');
if (tStart < 0 || tEnd < 0) throw new Error('待办总览边界未找到');
let todoBlock = progLines.slice(tStart, tEnd).filter((l) => !l.startsWith('| 阶段准入 | 启动 5D 剩余任务 |'));
const headerSepIdx = todoBlock.findIndex((l) => l.startsWith('|---'));
todoBlock.splice(headerSepIdx + 1, 0, `| 阶段验收 | M1-5D-r1 | 5D 后端实现整阶段首次提交验收（12 个 5D 任务全部完成、全部 5 接口与 SPA 同源托管上线、真实 18080 冒烟通过），当前 \`待验收 + 待结论\` | 等待用户 L3 业务与基线验收结论；通过前不启动步骤 6 整合任务（T-040～T-042），不代签；试用全链路需先启动已释放的 18080 后端 | [M1-5D-r1](#m1-5d-r1) |`);
progLines.splice(tStart, tEnd - tStart, ...todoBlock);
prog = progLines.join('\n');

// 风险门控行更新
prog = mustReplace(
  prog.split('\n').map((l) => l.startsWith('- **当前阶段门控**：') ? `__GATE_PLACEHOLDER__` : l).join('\n'),
  '__GATE_PLACEHOLDER__',
  `- **当前阶段门控**：步骤 1-2、3（\`M1-3-r3\` \`v1.2\`）、4、5A（\`M1-5A-r3\`）、5B（\`M1-5B-r2\`）、5C（\`M1-5C-r1\`）均已验收通过（\`已完成 + 已通过\`）；步骤 5D 整阶段首次提交 [M1-5D-r1](#m1-5d-r1) 当前为 **\`待验收 + 待结论\`**（12/12 个 5D 任务 \`已完成\`，L1/L2 客观门控由 Agent 独立完成，L3 待用户确认、不代签）。**进入步骤 6 整合须同时满足 5D L3 验收通过（步骤 3 与 5C 已通过）且获得用户明确启动授权**；未授权前不启动 \`T-040\`～\`T-042\`、不代签 \`M1-5D-r1\`、不执行 Git \`add\`/\`commit\`/\`push\`（本轮 5D 代码与验收材料保留在工作区未提交）。`,
  '风险门控',
);

// 用户确认记录：补记用户「启动 5D 剩余」真实授权行（5 列）
progLines = prog.split('\n');
const pushAuthIdx = progLines.findIndex((l) => l.includes('| 提交并推送 5C 实现与验收落盘等当前工作区改动 |'));
if (pushAuthIdx < 0) throw new Error('未找到提交并推送确认记录行');
progLines.splice(pushAuthIdx + 1, 0, `| ${nowDate.slice(0, 16)} | 启动 5D 剩余后端任务（T-033～T-039）授权 | 基线 | 授权启动并推进 5D 剩余 \`T-033\`～\`T-039\`（5C \`M1-5C-r1\` 与步骤 3 \`M1-3-r3\` 已验收通过后），按标准路径完成全部 5D 实现并提交 5D 整阶段验收；**不包含 L3 代签、自动进入步骤 6 或本轮 Git 提交/推送授权** | 用户原话：「启动 5D 剩余」 |`);
prog = progLines.join('\n');

// 构建 M1-5D-r1 记录块并插在 M1-5C-r1 锚点前（最新记录在前）
const recordBlock = `<a id="m1-5d-r1"></a>
### M1-5D-r1

- **里程碑/交付版本 / 技术阶段**：M1 / v1.0.0 / 步骤 5D（后端实现——整阶段首次提交验收，覆盖全部 12 个 5D 任务与全部 5 个契约接口）
- **提交时间 / 范围**：${nowFull} / 步骤 5D 全部范围（URL 段 \`T-022\`～\`T-026\` 已验收任务级成果复核 + 本轮新增 \`T-033\`～\`T-039\`：\`TempStore\` 受控临时存储与复制式缓存、ZIP/MHTML 安全解析规则与 API-3 文件解析、图片魔数与 SVG 安全规则与 API-4 图片批量下载、API-5 资源读取/安全与限体中间件/SPA 托管/\`main.py\` 生命周期总装、\`.env.example\` 与后端全量收口门控及真实端口冒烟）。本轮授权依据为用户原话「启动 5D 剩余」，前置 5C \`M1-5C-r1\` 与步骤 3 \`M1-3-r3\` 均已在启动前经用户 L3 验收通过。
- **基线与验收材料**：
  - [docs/prd/prd.md](../prd/prd.md)：冻结 PRD v0.7（零改动），SHA256：\`${prdSha}\`
  - [api-contract.md](../tech/api-contract.md)：冻结 API 契约 v1.2（零改动），SHA256：\`${apiSha}\`
  - [tech-arch.md](../tech/tech-arch.md)：已验收技术架构 \`v1.2\`（\`M1-3-r3\`）与 [STEP-5D.md](tasks/M1/STEP-5D.md)（12 个 5D 任务验证表全部回填实测结果，当前生效 SHA256：\`${stepSha}\`）
  - 代码与配置（以行内代码路径列出，全部镜像入下方不可变提交快照）：\`server/app/\` 全部后端模块（\`domain/\` 纯规则无 FastAPI、\`services/\` 用例编排、\`api/\` 薄路由与异常封装、\`main.py\` 总装）、\`server/tests/\` 测试与夹具、\`server/pyproject.toml\` 与 \`server/uv.lock\`（未变）、\`server/.env.example\`（\`server/.env.dev\` 为本地忽略文件不入库）
  - 不可变提交快照目录：\`docs/test/evidence/M1/M1-5D-r1/submission-snapshot/\`（按仓库相对路径镜像进度、STEP、基线文档、后端代码/测试与验证报告；快照内进度副本仅以代码路径给出，不建 Markdown 链接避免被递归加载为活动分卷）；哈希清单 [manifest.json](../test/evidence/M1/M1-5D-r1/submission-snapshot/manifest.json)，外部核对报告 \`docs/test/evidence/M1/M1-5D-r1/submission-snapshot-verification.json\`。
- **验证证据**：5D 整阶段综合质量与验证报告 [m1-5d-verification.json](../test/evidence/M1/M1-5D-r1/m1-5d-verification.json) SHA-256=${m1Sha}；真实 127.0.0.1:18080 进程冒烟与干净停止报告 [t039-real-port-smoke.json](../test/evidence/M1/M1-5D-r1/t039-real-port-smoke.json) SHA-256=${smokeSha}
- **验证详情补充**（原始命令输出、测试与冒烟报告均持久归档于 \`docs/test/evidence/M1/M1-5D-r1/\`）：
  - **后端全量质量门控（全部 exit 0）**：\`uv sync --frozen\`（\`pyproject.toml\`/\`uv.lock\` SHA256 前后零变化）、\`ruff check .\`、\`mypy app\`（strict 35 个源文件）、\`pytest -W error::DeprecationWarning\` **192/192** 通过（含 0 字节 HTTP 400、并发乱序保序、SSRF/Zip Slip/SVG XXE、100MB/deadline 限额、取消零 \`.part\` 等 5D 新增 79 个测试）；依赖树核对无 \`cryptography\` 与 Pillow 且所有已装包均在锁文件；\`uvx pip-audit==2.10.1\` 对全量与生产 \`--no-dev\` 隔离环境均返回 \`No known vulnerabilities found\`（报告见 \`t039-gates-summary.json\`、\`t039-pip-audit-all.txt\`、\`t039-pip-audit-prod.txt\`）。
  - **真实进程与契约冒烟**：非 reload 单服务进程在固定 \`127.0.0.1:18080\`（非 \`0.0.0.0\`）实测 \`/api/v1/health\` 200 三字段 **${smoke.phase1NonReload.health.ms}ms（≤200ms）**、WorkingSet **${smoke.phase1NonReload.memory.workingSetMB}MB**（≤150MB）、\`nosniff\`/\`Referrer-Policy: no-referrer\`/非空 \`X-Request-Id\`、页面 \`X-Frame-Options: SAMEORIGIN\`、无 restrictive \`img-src\` CSP、未知 API 四键 JSON \`404 NOT_FOUND\`；5 接口在真实端口端到端通过（API-2 本地回环抓取与 SSRF 拒绝、API-3 ZIP 解析→API-5 字节一致、API-4 图片下载→API-5 字节一致、空文件 400 \`INVALID_PARAMS\`/\`EMPTY_FILE\`）；停止后无 \`spawn_main\` 残留且 \`18080\` 释放。
  - **结构边界与前端零回归**：后端 AST 导入核对（\`domain/\` 不依赖 FastAPI/httpx/services/api、\`services/\` 不依赖 FastAPI/api、\`schemas/\` 不依赖 services/domain/api、无全局 code→status 映射字典）0 越界、模块依赖图 0 环（\`structure-check-5d.json\`）；前端 5C \`web/src\`、包清单与锁文件相对 \`HEAD\` 零改动，复跑 \`tsc --noEmit\`、\`eslint .\`、\`vitest run\` 全 exit 0（178/178 通过，日志 \`t039-fe-*.log\`）。
- **任务核对**：5D \`T-022\`～\`T-026\` 与 \`T-033\`～\`T-039\` 共 **12/12 个任务状态均为 \`已完成\`**，\`STEP-5D.md\` 对应验证表必验行全部回填实测结果与持久证据、无「未验证」残留；累计任务池 **39/52 已完成**，步骤 6～9 \`T-040\`～\`T-052\` 共 **13 个保持 \`待开发\`**（0 个开发中）。
- **剩余风险与未验证项**：
  1. **L3 业务验收待结论**：当前仅完成 L1/L2 客观验证，5D 整阶段业务与基线接受须您本人确认（不代签）。
  2. **未与前端完整页面联调**：API-3/4/5 虽已上线并经独立真实冒烟与 ASGI 契约测试，但「用户在前端导入本地文件→点选/预览→下载图片→导出离线包」的真实跨端链路属**未启动的步骤 6**（\`T-041\`/\`T-042\` 等），须 5D 验收通过后另行授权整合。
  3. **\`18080\` 当前已释放未常驻**：遵循 T-039 验证表「停止后无 \`spawn_main\` 残留且 18080 释放」标准，冒烟结束后后端进程已停止。前端 \`5180\` 仍在线，未启动后端时访问前端的真实接口会失败（粘贴 HTML/内置示例本地转换可用）；试用完整功能前请先启动后端。
  4. **Windows 无头会话 \`--reload\` 热替换边界（已实测披露）**：在无头非交互测试会话以脚本子进程启动 \`uvicorn --reload\` 时，\`watchfiles\` 能捕获文件变更并触发 \`Reloading...\`（监控生效），但 uvicorn 0.58 在 Windows 发送的 \`CTRL_C_EVENT\` 对非 \`CREATE_NEW_PROCESS_GROUP\` 的 \`multiprocessing\` spawn 子进程不被投递（Win32 \`GenerateConsoleCtrlEvent\` 返回成功但实际不送达），导致 \`restart()\` 的 \`process.join()\` 挂起、未在无头会话中观察到 worker 完成热替换。该会话进程树经精确 PID 停止后 **0 \`spawn_main\` 残留、\`18080\` 干净释放**；正式运行交付形态为非 \`--reload\` 单进程（ADR-003），不受此边界影响。
  5. **后续阶段范围外未验证项与未入库状态**：PRD 全部 71 个 Given/When/Then 场景、H-18 基准集、北极星指标与性能/压力/专项安全测试属步骤 8 未执行；本轮 5D 全部新增代码与验收材料**尚未执行 Git 提交/推送**（保留在工作区，已验收不可变快照已固定哈希）。
- **请用户判断**（仅 L3 业务与基线接受判断，L1/L2 客观检查已由 Agent 独立完成）：
  1. **是否确认 5D 后端实现整阶段验收通过**：确认全部 5 个契约接口、受控临时资源与图片/文件安全规则、同源托管与安全头、\`dev-info.md\` 与 \`.env.example\` 配置基线达到预期。如需先在线体验完整链路（含文件上传导入与图片下载），可回复「启动后端」让我启动 \`18080\`（或直接自行运行 \`cd server; uv run uvicorn app.main:app --host 127.0.0.1 --port 18080\`），再到 \`http://127.0.0.1:5180\` 实测后给结论。
  2. **是否知悉并接受上述已披露边界**：\`18080\` 当前已释放、无头环境 \`--reload\` worker 热替换挂起的 Windows 上游边界（正式非 reload 运行不受影响），以及步骤 6 真实整合与步骤 8 整版测试尚未执行。
  3. **验收结论回复方式与门控**：确认 5D 通过请明确回复 **「验收通过 5D」**（或「验收通过 M1-5D-r1」）；如需修改请说明具体项。5D 通过后若您希望立即进入前后端整合，请同时明确回复是否授权启动步骤 6；在获明确授权前 Agent 不自动启动步骤 6、不执行 Git \`commit\`/\`push\`。
- **结论 / 用户反馈 / 通过时间**：待结论 / 无 / 无
- **提交事件**：${nowFull} 完成 \`T-033\`～\`T-039\` 全部实现与任务级流转（全部按 \`待开发 → 开发中 → 已完成\` 顺序逐个回填验证表与持久证据），核对 5D 12 个任务全部 \`已完成\` 并跑通后端全量门控、结构边界检查、前端 5C 零改动回归与真实 \`127.0.0.1:18080\` 进程冒烟，生成 \`docs/test/evidence/M1/M1-5D-r1/submission-snapshot/\` 不可变提交快照与 \`manifest.json\`（源文件、快照文件与 manifest 三方 SHA-256 一致），首次提交 5D 整阶段验收 \`M1-5D-r1\`，阶段 5D 由 \`进行中 + 未提交\` 转为 \`待验收 + 待结论\`。本提交停在 \`待验收 + 待结论\` 门控，**不含进入步骤 6 整合或执行 Git \`commit\`/\`push\` 的授权**，不代签 L3。

`;

const c5cAnchor = '<a id="m1-5c-r1"></a>';
prog = mustReplace(prog, c5cAnchor, recordBlock + c5cAnchor, 'insert M1-5D-r1 record');

prog = prog.trimEnd() + `\n\n### ${nowDate} 5D 整阶段验收提交快照

**当前进度**：里程碑 M1 任务池 **39/52 已完成**（5A 3、5B 3、5C 21、5D 12 全部完成；步骤 6～9 \`T-040\`～\`T-052\` 13 个保持 \`待开发\`），**步骤 5D 已提交 \`M1-5D-r1\` 整阶段验收（\`待验收 + 待结论\`）**，为当前唯一待 L3 验收记录。

**已完成**：
- \`T-033\`～\`T-039\` 全部完成（\`TempStore\`、ZIP/MHTML 规则与文件解析 API-3、图片魔数/SVG 规则与图片下载 API-4、API-5/中间件/SPA 托管/\`main.py\` 总装、\`.env.example\` 与全量收口冒烟）
- 后端 ruff/mypy strict/pytest 192/192（零弃用警告）与生产/全量 pip-audit 全 exit 0；真实 \`127.0.0.1:18080\` 进程冒烟通过且停止后 0 残留、端口释放；前端 5C \`web/src\` 零改动回归通过

**进行中**：
- 无开发中编码任务；仅 \`M1-5D-r1\` 在等待用户 L3 验收结论

**下一步**：
- 用户在 \`http://127.0.0.1:5180\`（可让 Agent 先启动已释放的后端 \`18080\`）体验后，对 \`M1-5D-r1\` 给出 L3 验收结论或修改意见
- 仅当 5D 验收通过且获用户明确授权后才启动步骤 6 整合（\`T-040\`～\`T-042\`）；本轮改动如需入库须用户另行明确授权 Git 提交推送

**风险与阻塞**：
- 5D 待验收本身非缺陷阻塞；后端 \`18080\` 当前按 T-039 标准已释放未常驻（启动后端即可恢复 API 访问）；Windows 无头会话 \`--reload\` 热替换边界已如实披露，不影响非 reload 运行形态。
`;
fs.writeFileSync(progPath, prog, 'utf8');

// 6) 生成不可变提交快照 submission-snapshot/
const mirrorRelFiles = new Set([
  'docs/plan/project-progress.md',
  'docs/plan/tasks/M1/STEP-5D.md',
  'docs/prd/prd.md',
  'docs/tech/api-contract.md',
  'docs/tech/tech-arch.md',
  'docs/tech/INDEX.md',
  'docs/info/dev/dev-info.md',
  'docs/rules/project-rules.md',
  '.gitignore',
  'server/pyproject.toml',
  'server/uv.lock',
  'server/.env.example',
]);

function walkCollect(dirAbs, prefixRel, filterFn) {
  if (!fs.existsSync(dirAbs)) return;
  for (const ent of fs.readdirSync(dirAbs, { withFileTypes: true })) {
    if (ent.name === '__pycache__' || ent.name.startsWith('.')) continue;
    const abs = path.join(dirAbs, ent.name);
    const rel = `${prefixRel}/${ent.name}`;
    if (ent.isDirectory()) walkCollect(abs, rel, filterFn);
    else if (filterFn(rel)) mirrorRelFiles.add(rel);
  }
}
walkCollect(path.join(root, 'server/app'), 'server/app', (rel) => rel.endsWith('.py'));
walkCollect(path.join(root, 'server/tests'), 'server/tests', (rel) => rel.endsWith('.py') || rel.endsWith('.pem'));

// 证据文件：验证 JSON、T-039 报告与门控日志、可复跑脚本
for (const fname of fs.readdirSync(evDir)) {
  if (/^t0\d\d-verification(-first-run)?\.json$/.test(fname) && !fname.includes('t033') === false ? true : false) {
    mirrorRelFiles.add(`docs/test/evidence/M1/M1-5D-r1/${fname}`);
  }
}
// 明确列出全部需要入快照的报告与日志（避免正则歧义，显式收集）
for (const fname of fs.readdirSync(evDir)) {
  const isVerificationJson = /^t0(2[2-6]|3[3-9])-verification\.json$/.test(fname);
  const extraJson = [
    'm1-5d-verification.json', 't039-gates-summary.json', 't039-real-port-smoke.json',
    't039-dotenv-check.json', 't039-deps-tree.json', 't039-structure-and-frontend-regression.json',
    'structure-check-5d.json', 't039-verification.json', 'submission-snapshot-verification.json',
  ].includes(fname) && fname !== 'submission-snapshot-verification.json';
  const gateTxt = /^t039-(ruff-check|mypy-app|pytest|uv-sync-frozen|pip-audit-all|pip-audit-prod|uv-sync-prod-no-dev)\.txt$/.test(fname);
  const feLog = /^t039-fe-(tsc|eslint|vitest)\.log$/.test(fname);
  const uvicornLog = /^t039-uvicorn-.*\.log$/.test(fname);
  if (isVerificationJson || extraJson || gateTxt || feLog || uvicornLog) {
    mirrorRelFiles.add(`docs/test/evidence/M1/M1-5D-r1/${fname}`);
  }
}
for (const scFile of ['run_t039_checks.py', 'run_t039_smoke.py', 'update_task_status.cjs', 'update_dev_info_and_checks.py', 'finalize-m1-5d-submission.cjs']) {
  mirrorRelFiles.add(`docs/test/evidence/M1/M1-5D-r1/scripts/${scFile}`);
}
mirrorRelFiles.delete('docs/test/evidence/M1/M1-5D-r1/submission-snapshot-verification.json');

const snapshotDir = path.join(evDir, 'submission-snapshot');
if (fs.existsSync(snapshotDir)) fs.rmSync(snapshotDir, { recursive: true, force: true });
fs.mkdirSync(snapshotDir, { recursive: true });

const filesArr = [];
for (const rel of [...mirrorRelFiles].sort()) {
  const liveAbs = path.join(root, rel);
  if (!fs.existsSync(liveAbs)) throw new Error(`快照源文件不存在: ${rel}`);
  const buf = fs.readFileSync(liveAbs);
  const dest = path.join(snapshotDir, rel);
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  fs.writeFileSync(dest, buf);
  filesArr.push({ path: rel, sha256: sha256(buf), sizeBytes: buf.length });
}

const manifest = {
  recordId: 'M1-5D-r1',
  milestone: 'M1',
  stage: '5D',
  statusAtSubmission: '待验收 + 待结论',
  submittedAt: nowFull,
  date: '2026-12-25',
  baseline: {
    gitHead: cp.execSync('git rev-parse HEAD', { cwd: root, encoding: 'utf8' }).trim(),
    prdSha256: prdSha,
    step5DSha256: stepSha,
  },
  snapshotDirRepoRelative: 'docs/test/evidence/M1/M1-5D-r1/submission-snapshot',
  fileCount: filesArr.length,
  files: filesArr,
};
fs.writeFileSync(path.join(snapshotDir, 'manifest.json'), JSON.stringify(manifest, null, 2) + '\n', 'utf8');

// 7) 回读三方哈希与边界自检，写外部核对报告
const threeWayMismatches = [];
for (const f of manifest.files) {
  const liveB = fs.readFileSync(path.join(root, f.path));
  const snapB = fs.readFileSync(path.join(snapshotDir, f.path));
  if (sha256(liveB) !== f.sha256 || sha256(snapB) !== f.sha256 || liveB.length !== f.sizeBytes) {
    threeWayMismatches.push(f.path);
  }
}

// 历史不可变快照未改动核验（M1-5C-r1 与 M1-3-r3 的 submission-snapshot 内文件仍等于其 manifest）
function checkHistoricalSnapshot(snapRelDir) {
  const mPath = path.join(root, snapRelDir, 'manifest.json');
  if (!fs.existsSync(mPath)) return { ok: false, reason: 'manifest missing' };
  const m = JSON.parse(fs.readFileSync(mPath, 'utf8'));
  let bad = 0;
  for (const f of m.files) {
    const sb = fs.readFileSync(path.join(root, snapRelDir, f.path));
    if (sha256(sb) !== f.sha256) bad += 1;
  }
  return { ok: bad === 0, fileCount: m.files.length, mismatches: bad };
}

const m15cSnapCheck = checkHistoricalSnapshot('docs/test/evidence/M1/M1-5C-r1/submission-snapshot');
const m13r3SnapCheck = checkHistoricalSnapshot('docs/test/evidence/M1/M1-3-r3/submission-snapshot');
const protectedDiff = cp.execSync('git diff --name-only -- docs/prototype docs/prd/prd.md docs/tech/api-contract.md web/package.json web/pnpm-lock.yaml server/pyproject.toml server/uv.lock', { cwd: root, encoding: 'utf8' }).trim();
const progFinal = fs.readFileSync(progPath, 'utf8');

const verifyReport = {
  verifiedAt: nowFull,
  threeWaySnapshotHashesMatch: threeWayMismatches.length === 0,
  threeWayMismatches,
  mirroredFileCount: manifest.fileCount,
  fiveDTaskIds: fiveDIds,
  fiveCTasksCompletedCountUnchanged: progFinal.split('\n').filter((l) => /^\| T-\d{3} \|/.test(l) && l.split('|')[3].includes('5C') && l.split('|')[4].trim() === '已完成').length,
  fiveDTasksCompletedCount: fiveDRows.length - statusFailures.length,
  taskStatusFailures: statusFailures,
  stepUnfilledVerificationCells: unfilledCells,
  taskTotals: { completed: 39, pending: 13, inProgress: 0 },
  m15CR1SubmissionSnapshotIntact: m15cSnapCheck.ok,
  m15CSnapDetail: m15cSnapCheck,
  m13R3SubmissionSnapshotIntact: m13r3SnapCheck.ok,
  m13R3SnapDetail: m13r3SnapCheck,
  prdSha256Unchanged: sha256(fs.readFileSync(path.join(root, 'docs/prd/prd.md'))) === '5d0668b3a0d640a84784837504ef084030889c73afe8d6b05cdfb20b0e0fc480',
  protectedFilesZeroGitDiff: protectedDiff === '',
  protectedFilesDiffList: protectedDiff,
};
verifyReport.allSubmissionChecksPassed = [
  verifyReport.threeWaySnapshotHashesMatch,
  verifyReport.fiveDTasksCompletedCount === 12,
  verifyReport.fiveCTasksCompletedCountUnchanged === 21,
  verifyReport.taskStatusFailures.length === 0,
  verifyReport.stepUnfilledVerificationCells.length === 0,
  verifyReport.m15CR1SubmissionSnapshotIntact,
  verifyReport.m13R3SubmissionSnapshotIntact,
  verifyReport.prdSha256Unchanged,
  verifyReport.protectedFilesZeroGitDiff,
].every(Boolean);

writeJson('submission-snapshot-verification.json', verifyReport);
console.log(JSON.stringify(verifyReport, null, 2));
process.exit(verifyReport.allSubmissionChecksPassed ? 0 : 1);
