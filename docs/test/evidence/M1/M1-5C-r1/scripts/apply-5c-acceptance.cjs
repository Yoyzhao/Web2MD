const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const root = 'e:\\Desktop\\Workspace2\\Web2MD';
const evDir = path.join(root, 'docs/test/evidence/M1/M1-5C-r1');
const progPath = path.join(root, 'docs/plan/project-progress.md');
const stepPath = path.join(root, 'docs/plan/tasks/M1/STEP-5C.md');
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

// 1) Update STEP-5C.md summary to post-acceptance state (idempotent; live doc only, submission-snapshot untouched)
let step = fs.readFileSync(stepPath, 'utf8');
if (step.includes('### M1-5C-r1 阶段验收提交摘要')) {
  step = mustReplace(step, '### M1-5C-r1 阶段验收提交摘要', '### M1-5C-r1 提交结果（已验收通过，当前正式生效前端基线）', 'STEP title');
}
if (!step.includes('- **验收记录链接**：')) {
  if (!step.endsWith('\n')) step += '\n';
  step += `- **验收记录链接**：阶段验收结论已登记于 [M1-5C-r1](../../project-progress.md#m1-5c-r1)（用户于 ${now.minute} 明确给出「验收通过 5C」，正式结论与通过时间以 project-progress 唯一权威记录为准；提交时不可变快照 \`submission-snapshot/\` 与提交时验证报告原样保留，验收通过时的生效版本已另行归档至 \`docs/test/evidence/M1/M1-5C-r1/accepted-snapshot/\`）。\n`;
}
if (!step.includes('### M1-5C-r1 提交结果（已验收通过，当前正式生效前端基线）')) throw new Error('STEP 标题未生效');
fs.writeFileSync(stepPath, step, 'utf8');
const stepShaAfter = sha256(fs.readFileSync(stepPath));

// 2) Update project-progress.md
let prog = fs.readFileSync(progPath, 'utf8');
let lines = prog.split('\n');

// 用户确认记录 table column check (5 columns: 日期时间 | 事项 | 类型 | 结论 | 依据)
const ucHeaderIdx = lines.findIndex((l) => l.startsWith('| 日期时间 | 事项 | 类型'));
if (ucHeaderIdx < 0) throw new Error('未找到用户确认记录表头');
const ucHeaderCols = lines[ucHeaderIdx].split('|').length - 2;
if (ucHeaderCols !== 5) throw new Error(`用户确认记录表头列数异常: ${ucHeaderCols}`);
// 移除此前误写入该 5 列表的 4 列执行事实行（事实已由 M1-5C-r1 提交事件与进度快照完整留存）
lines = lines.filter((l) => !l.startsWith('| 2026-12-25 17:25:39（UTC+8） | 方案 A 执行完成并提交 5C 整阶段验收（执行事实记录，非用户 L3 结论） |'));
// 校验用户确认记录表内所有数据行均为 5 列
const ucEndIdx = lines.findIndex((l, i) => i > ucHeaderIdx && l.startsWith('## 任务池'));
for (let k = ucHeaderIdx; k < ucEndIdx; k++) {
  if (lines[k].startsWith('|') && lines[k].split('|').length - 2 !== 5) throw new Error(`用户确认记录表非 5 列行 ${k + 1}: ${lines[k]}`);
}
const sampleRow = lines.find((l) => l.startsWith('| 2026-12-25 10:18 | 步骤 5B（`M1-5B-r2`）验收通过 |'));

// Line-level deterministic replacements by unique prefix / exact match
function replaceLineByPrefix(prefix, newLine, startIdx = 0) {
  const idx = lines.findIndex((l, i) => i >= startIdx && l.startsWith(prefix));
  if (idx < 0) throw new Error(`未找到行前缀: ${prefix.slice(0, 50)}`);
  lines[idx] = newLine;
  return idx;
}

// 当前入口 row (line index 8)
const curEntryNew = [
  '| M1 / v1.0.0（5C 已验收通过；步骤 3 `M1-3-r3` 待验收；5D 剩余待授权启动）',
  '完整工作台正在运行，直接刷新 `http://127.0.0.1:5180` 即可体验与已验收原型一致的正式生效前端界面（`M1-5C-r1`）：URL 输入（内网单次授权折叠项）、网页文件/粘贴 HTML 三输入、三档正文模式、图片双模式与进度明细、四通道导出与复制、三色去噪标记、可视化点选（正文锁定+点选排除）、高级设置抽屉与 4 个零网络内置示例。前端 `5180` Vite `8.4.6`（PID `14008`）、后端 `18080`（uvicorn `--reload`，PID `25480`）在线，复用勿重启。原型对照见 [index.html](../prototype/index.html)（零改动）',
  '用户于 ' + now.minute + ' 明确给出「验收通过 5C」，5C 整阶段 [M1-5C-r1](#m1-5c-r1) 正式 `已完成 + 已通过`；5C 21/21 个任务全部 `已完成`，任务池累计 **32/52 已完成**；全量 tsc/eslint/Vitest 178/178/vite build exit 0、首屏静态闭包 gzip 308.66 KiB ≤800 KiB、无痕 Chrome 走查 13/13 客观断言通过及 67/67 原型 token 映射已随 L1/L2 验证确认',
  '① **步骤 3 修订 [M1-3-r3](#m1-3-r3) 仍为 `待验收 + 待结论`**（用户本轮未给结论、不代签；步骤 3 已验收基线仍为 `M1-3-r2`）。② 后端文件解析 `/files/parse`、图片下载 `/images/download`、资源读取 `/resources/{id}` 属尚未启动的 5D 剩余任务（接口未上线返回 404），文件导入与批量图片真实后端链路须待 5D 及步骤 6 完成；前端逻辑已用 Vitest Mock 与 Chrome CDP 契约 Mock 验证。③ 5D 保持 `进行中 + 未提交`；`T-033`～`T-039` 的 5C 前置验收门控已解除，但仍须用户明确授权启动。④ 未执行 `git add`/`commit`/`push`',
  '待用户决定是否授权启动 5D 剩余任务（从 `T-033` API-3 本地网页文件解析起，单 Agent 串行）及给出 [M1-3-r3](#m1-3-r3) 的 L3 结论；未获授权前不启动 5D 剩余或步骤 6',
  '用户原话「验收通过 5C」；`22-stage-gates.md` 阶段/切片验收约束与回退规则；`' + now.full + '` 生效',
].join(' | ') + ' |';
replaceLineByPrefix('| M1 / v1.0.0（5C 已提交 `M1-5C-r1` 待用户 L3 验收', curEntryNew);

// Agent 接手 paragraph
const agentTakeoverNew = `**Agent 接手**：仓库根指引见 [README.md](../../README.md)。先读 \`docs/rules/project-rules.md\` 与本页「当前入口」「待办与下一步总览」。**步骤 5C 已整体验收通过**：用户于 ${now.minute} 明确给出原话「验收通过 5C」，[M1-5C-r1](#m1-5c-r1) 结论已更新为「已通过」，阶段 5C 为 \`已完成 + 已通过\`；5C 21 个任务全部 \`已完成\`（任务池 **32/52 已完成**，\`T-033\`～\`T-052\` 20 个保持 \`待开发\`）。正式生效前端基线为 \`M1-5C-r1\`，验收生效快照位于 \`docs/test/evidence/M1/M1-5C-r1/accepted-snapshot/\`（提交时不可变快照 \`submission-snapshot/\` 与验证报告原字节保留）。当前仍有 2 项待用户决定：① **步骤 3 修订 [M1-3-r3](#m1-3-r3) 仍为 \`待验收 + 待结论\`**（用户本轮只说「验收通过 5C」，未给 \`M1-3-r3\` 结论，**严禁代签**；步骤 3 已验收基线仍为 \`M1-3-r2\`，ADR-005 仍为「提议」）；② **是否授权启动 5D 剩余任务 \`T-033\`～\`T-039\`**：5C 前置门控虽已解除，但按标准路径与既有授权边界，用户「验收通过 5C」不包含自动启动 5D 剩余、步骤 6 或执行 Git \`add\`/\`commit\`/\`push\` 的授权。未获用户明确指令前，停在阶段门控（5C 保持 \`已完成 + 已通过\`，5D 保持 \`进行中 + 未提交\`），可继续使用 \`http://127.0.0.1:5180\` 体验已验收前端。`;
replaceLineByPrefix('**Agent 接手**：', agentTakeoverNew);

// 项目概览 交付基线 & 最后更新
prog = lines.join('\n');
prog = mustReplace(
  prog,
  '与原型设计基线 `M1-5B-r2` |',
  '与原型设计基线 `M1-5B-r2`、前端实现基线 5C（`M1-5C-r1`） |',
  '交付基线'
);
lines = prog.split('\n');
replaceLineByPrefix('| 最后更新 |', `| 最后更新 | ${now.stamp}（UTC+8） |`);
replaceLineByPrefix('| 5C | 前端实现 | 待验收 |',
  `| 5C | 前端实现 | 已完成 | 已通过 | [M1-5C-r1](#m1-5c-r1)（${now.minute} 用户明确原话「验收通过 5C」：21 个 5C 任务（\`T-007\`～\`T-021\`、\`T-027\`～\`T-032\`）全部完成，原型 67 项 token 与组件样式映射及 4 视口视觉核对通过；提交时不可变快照 \`submission-snapshot/\` 原样保留，验收生效版本归档于 \`docs/test/evidence/M1/M1-5C-r1/accepted-snapshot/\`） |`);
prog = lines.join('\n');

// 待办与下一步总览: remove closed 5C rows, insert next-stage authorization row
const idxTodoStart = lines.findIndex((l) => l === '## 待办与下一步总览');
const idxTodoEnd = lines.findIndex((l, i) => i > idxTodoStart && l === '## 项目概览');
if (idxTodoStart < 0 || idxTodoEnd < 0) throw new Error('待办总览边界未找到');
const todoBlock = lines.slice(idxTodoStart, idxTodoEnd)
  .filter((l) => !l.startsWith('| 阶段验收 | M1-5C-r1 |') && !l.startsWith('| 任务 | T-027～T-032 |'));
const m13RowIdx = todoBlock.findIndex((l) => l.startsWith('| 阶段验收 | M1-3-r3 |'));
todoBlock.splice(m13RowIdx + 1, 0, '| 阶段准入 | 启动 5D 剩余任务 | 5C 已验收通过（`M1-5C-r1`），5D 剩余 `T-033`～`T-039` 的前置 `T-032` 已完成，但尚未获得用户启动 5D 剩余任务的明确授权 | 获用户明确授权后从 `T-033`（API-3 本地网页文件解析）起单 Agent 串行推进；未授权前不启动 5D 剩余或步骤 6，保持 5D `进行中 + 未提交` | [STEP-5D.md](tasks/M1/STEP-5D.md) |');
lines.splice(idxTodoStart, idxTodoEnd - idxTodoStart, ...todoBlock);
prog = lines.join('\n');

// M1-5C-r1 record updates (bounded to its section)
const rStart = prog.indexOf('<a id="m1-5c-r1"></a>');
const rEnd = prog.indexOf('<a id="m1-4-r1"></a>', rStart);
if (rStart < 0 || rEnd < 0) throw new Error('M1-5C-r1 记录边界未找到');
let rec = prog.slice(rStart, rEnd);
rec = mustReplace(rec,
  '- **结论 / 用户反馈 / 通过时间**：待结论 / 无 / 无',
  `- **结论 / 用户反馈 / 通过时间**：已通过 / 用户明确原话「验收通过 5C」，确认 5C 前端实现整阶段（M1-5C-r1，含 T-007～T-021、T-027～T-032 共 21 个任务与原型视觉还原核对）以及当前文件/图片接口待 5D 实现的边界验收通过 / ${now.minute}`,
  '结论行'
);
rec = rec.replace(/^(- \*\*提交事件\*\*：.*)$/m, (m) => `${m}；${now.minute} 验收通过事件：用户明确给出结论「验收通过 5C」，本提交 \`M1-5C-r1\` 正式验收通过，阶段 5C 由 \`待验收 + 待结论\` 转为 \`已完成 + 已通过\`，成为当前正式生效前端实现基线。提交时不可变快照 \`submission-snapshot/\` 与验证报告保持原字节不变（原 \`SHA-256=\` 配对继续有效）；验收通过时的生效版本已另行归档至 \`docs/test/evidence/M1/M1-5C-r1/accepted-snapshot/\` 并附 \`manifest.json\`。本次验收通过**不包含自动启动 5D 剩余 \`T-033\`～\`T-039\`、步骤 6 或执行 Git \`add\`/\`commit\`/\`push\` 的授权**；\`M1-3-r3\` 用户本轮未给结论，继续保持 \`待验收 + 待结论\`。`);
rec = mustReplace(rec,
  '[STEP-5C.md](tasks/M1/STEP-5C.md)：21 个 5C 任务验证表全部回填实测结果，`T-032` 含用户采纳的原型视觉核对第 4 行与文末 `M1-5C-r1` 摘要，SHA256：`eba4a5c00477df5c014064ce4aa823ecb222e372a62c08c5bf1404e9aeb10e64`',
  `[STEP-5C.md](tasks/M1/STEP-5C.md)：当前生效文件（21 个 5C 任务验证表全部回填实测结果并含验收记录链接；验收生效版 SHA256：\`${stepShaAfter}\`，提交时快照内副本 SHA256 见提交 \`manifest.json\`）`,
  'STEP 材料行'
);
const manifestSubLine = '../test/evidence/M1/M1-5C-r1/submission-snapshot/manifest.json';
const mlIdx = rec.indexOf(manifestSubLine);
if (mlIdx < 0) throw new Error('未找到提交 manifest 子项');
const mlEnd = rec.indexOf('\n', mlIdx);
rec = rec.slice(0, mlEnd + 1)
  + `  - 验收通过生效快照：目录 \`docs/test/evidence/M1/M1-5C-r1/accepted-snapshot/\`（按仓库相对路径镜像 52 个材料文件），清单 [manifest.json](../test/evidence/M1/M1-5C-r1/accepted-snapshot/manifest.json)（同时记录 \`sha256\` 与提交时 \`submissionSha256\`，区分提交快照与验收生效快照）。\n`
  + rec.slice(mlEnd + 1);
prog = prog.slice(0, rStart) + rec + prog.slice(rEnd);

// 用户确认记录 追加 5 列 L3 通过结论行（格式对齐 M1-5B-r2 第 617 行）
lines = prog.split('\n');
const sampleIdx = lines.findIndex((l) => l.startsWith('| 2026-12-25 10:18 | 步骤 5B（`M1-5B-r2`）验收通过 |'));
if (sampleIdx < 0) throw new Error('未找到 5B 通过样例行');
const ucCols = lines[sampleIdx].split('|').length - 2;
if (ucCols !== 5) throw new Error(`样例行非 5 列: ${ucCols}`);
lines.splice(sampleIdx + 1, 0, `| ${now.minute.replace('（UTC+8）', '')} | 步骤 5C（\`M1-5C-r1\`）验收通过 | 基线 | 确认 \`M1-5C-r1\` 验收通过，5C 阶段转为 \`已完成 + 已通过\`，前端实现基线 \`M1-5C-r1\` 正式生效；**未授权自动进入 5D 剩余 \`T-033\`～\`T-039\`、步骤 6 或 Git 提交/推送**；\`M1-3-r3\` 未给结论保持 \`待验收 + 待结论\` | 用户原话：「验收通过 5C」 |`);
prog = lines.join('\n');

// 风险与阻塞 更新门控行
lines = prog.split('\n');
const gateRiskIdx = lines.findIndex((l) => l.startsWith('- **当前阶段门控**：步骤 1-2、4、5A'));
if (gateRiskIdx < 0) throw new Error('未找到风险当前阶段门控行');
lines[gateRiskIdx] = `- **当前阶段门控**：步骤 1-2、4、5A（\`M1-5A-r3\`）、5B（\`M1-5B-r2\`）、**5C（\`M1-5C-r1\`，${now.minute} 用户明确原话「验收通过 5C」）均已验收通过（\`已完成 + 已通过\`）**；步骤 3 已验收历史基线仍为 \`M1-3-r2\`，修订候选 **\`M1-3-r3\` 仍处于 \`待验收 + 待结论\`**（用户本轮未给结论，不代签）。步骤 5D 保持 \`进行中 + 未提交\`（URL 段 \`T-022\`～\`T-026\` 已完成，剩余 \`T-033\`～\`T-039\` 的 \`T-032\` 前置验收门控已解除，但启动仍须用户明确授权；未授权前不得启动 \`T-033\`～\`T-039\` 或步骤 6，不合并 5C/5D 验收）。用户本轮仅给出 5C L3 验收结论，**未授权** Git \`add\`/\`commit\`/\`push\`（工作区改动保持未提交状态）。`;
prog = lines.join('\n');
prog = mustReplace(prog,
  '`M1-4-r2`、`M1-5A-r1`～`r3`、`M1-5B-r1`～`r2` 等历史快照均位于 `docs/test/evidence/M1/` 持久目录，本轮零字节改动',
  '`M1-4-r2`、`M1-5A-r1`～`r3`、`M1-5B-r1`～`r2` 等历史快照均位于 `docs/test/evidence/M1/` 持久目录；5C `M1-5C-r1` 的提交快照与验收生效快照分别位于 `docs/test/evidence/M1/M1-5C-r1/submission-snapshot/` 与 `accepted-snapshot/`（前者提交后零字节改动）',
  '基线可回取性补充');

// 文件末尾追加验收通过快照（历史快照原文不改）
if (!prog.endsWith('\n')) prog += '\n';
prog += `\n### ${now.stamp} 5C 整阶段验收通过快照

**当前进度**：里程碑 M1 任务池 **32/52 已完成**；**步骤 5C 已验收通过（\`已完成 + 已通过\`，\`M1-5C-r1\`）**，用户原话「验收通过 5C」，正式生效前端实现基线已归档至 \`docs/test/evidence/M1/M1-5C-r1/accepted-snapshot/\`。

**已完成**：
- 5C 全部 21 个任务（\`T-007\`～\`T-021\`、\`T-027\`～\`T-032\`）与用户 L3 整阶段业务/视觉验收（含原型视觉还原核对）
- \`T-027\`～\`T-032\` 代码、单测、全量质量门控与真实 Chrome 无痕隔离验证已随提交快照固定并通过 L1/L2

**进行中**：
- 5D 阶段整体保持 \`进行中 + 未提交\`（URL 段 \`T-022\`～\`T-026\` 已完成，剩余 \`T-033\`～\`T-039\` 共 7 个任务保持 \`待开发\` 待授权启动）；任务总表 0 个开发中业务任务
- 步骤 3 修订 \`M1-3-r3\` 保持 \`待验收 + 待结论\`（用户本轮未给结论，未代签）

**下一步**：
- 待用户明确授权后，从 \`T-033\`（API-3 本地网页文件解析）起单 Agent 串行启动 5D 剩余 \`T-033\`～\`T-039\`；步骤 6 须在 5C 与 5D 均达准入口径并获用户指令后推进
- 用户可对 \`M1-3-r3\` 单独给出 L3 结论；如需将本轮 5C 代码与文档入库，须另行明确授权 Git \`add\`/\`commit\`/\`push\`

**风险与阻塞**：
- 无 5C 阶段门控阻塞；后端文件/图片/资源接口未上线（属未启动的 5D 剩余），文件导入与批量图片真实后端链路需待 5D 完成及步骤 6 整合后闭环；本轮未执行任何 Git 写操作。
`;
fs.writeFileSync(progPath, prog, 'utf8');

// 3) Build accepted-snapshot mirroring the 52 paths from immutable submission-snapshot manifest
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
  recordId: 'M1-5C-r1',
  milestone: 'M1',
  stage: '5C',
  type: 'accepted-snapshot（用户 L3 验收通过时持久生效快照）',
  statusAtAcceptance: '已完成 + 已通过',
  acceptedAt: now.full,
  acceptedBy: '用户 L3 业务与视觉验收（原话：验收通过 5C）',
  date: '2026-12-25',
  immutableSubmissionSnapshot: 'docs/test/evidence/M1/M1-5C-r1/submission-snapshot/（提交后原字节未动）',
  snapshotDirRepoRelative: 'docs/test/evidence/M1/M1-5C-r1/accepted-snapshot',
  notes: 'sha256/sizeBytes 对应验收通过时生效文件；submissionSha256 对应提交时 submission-snapshot 内文件。唯一差异应为进度与 STEP 的验收结论及状态登记。',
  fileCount: accFiles.length,
  files: accFiles,
};
fs.writeFileSync(path.join(accDir, 'manifest.json'), JSON.stringify(accManifest, null, 2) + '\n', 'utf8');

// 4) Self-check: submission-snapshot immutable, accepted-snapshot matches live & manifest, M1-3-r3 intact, PRD unchanged, task counts
const subCheckErrors = [];
const subSnapFilesListed = new Set(subManifest.files.map((f) => f.path));
for (const item of subManifest.files) {
  const b = fs.readFileSync(path.join(evDir, 'submission-snapshot', item.path));
  if (sha256(b) !== item.sha256) subCheckErrors.push(`submission-snapshot 文件哈希变化: ${item.path}`);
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
if (subActualFiles.length !== subSnapFilesListed.size) subCheckErrors.push(`submission-snapshot 文件数变化: ${subActualFiles.length}`);

let accLiveMismatch = 0;
for (const f of accManifest.files) {
  const liveB = fs.readFileSync(path.join(root, f.path));
  const snapB = fs.readFileSync(path.join(accDir, f.path));
  if (sha256(liveB) !== f.sha256 || sha256(snapB) !== f.sha256) accLiveMismatch += 1;
}

const progNow = fs.readFileSync(progPath, 'utf8');
const taskSec = progNow.slice(progNow.indexOf('## 任务总表'), progNow.indexOf('## 任务池') > progNow.indexOf('## 任务总表') ? undefined : undefined);
const taskRows = progNow.split('\n').filter((l) => /^\| T-\d{3} \|/.test(l));
const completedTasks = taskRows.filter((l) => l.split('|')[4].trim() === '已完成').length;
const pendingTasks = taskRows.filter((l) => l.split('|')[4].trim() === '待开发').length;
const devTasks = taskRows.filter((l) => l.split('|')[4].trim() === '开发中').length;
const m13R3Rows = progNow.split('\n').filter((l) => l.startsWith('| 3 | 技术架构 |'))[0];

const prdSha = sha256(fs.readFileSync(path.join(root, 'docs/prd/prd.md')));
const result = {
  verifiedAt: now.full,
  submissionSnapshotUnchanged: subCheckErrors.length === 0,
  subCheckErrors,
  acceptedSnapshotLiveAndManifestMatch: accLiveMismatch === 0 && accManifest.fileCount === 52,
  accLiveMismatch,
  changedSinceSubmissionCount: accFiles.filter((f) => f.changedSinceSubmission).length,
  changedFiles: accFiles.filter((f) => f.changedSinceSubmission).map((f) => f.path),
  unchangedSinceSubmissionCount: unchangedSinceSub,
  fiveCTaskStatusCompleted: taskRows.filter((l) => l.split('|')[3].includes('5C') && l.split('|')[4].trim() === '已完成').length,
  totalTaskRows: taskRows.length,
  completedTasks, pendingTasks, devTasks,
  stage5COverviewRow: progNow.split('\n').find((l) => l.startsWith('| 5C |')),
  m13R3OverviewKeptPending: m13R3Rows && m13R3Rows.includes('| 待验收 | 待结论 |') && m13R3Rows.includes('#m1-3-r3'),
  conclusionLine: progNow.slice(rStart, rEnd + 6000).split('\n').find((l) => l.startsWith('- **结论 / 用户反馈 / 通过时间**：已通过')),
  prdSha256Unchanged: prdSha === '5d0668b3a0d640a84784837504ef084030889c73afe8d6b05cdfb20b0e0fc480',
};
result.allPassed = result.submissionSnapshotUnchanged && result.acceptedSnapshotLiveAndManifestMatch
  && result.changedSinceSubmissionCount === 2 && result.fiveCTaskStatusCompleted === 21
  && result.completedTasks === 32 && result.pendingTasks === 20 && result.devTasks === 0
  && result.m13R3OverviewKeptPending && result.prdSha256Unchanged;

fs.writeFileSync(path.join(evDir, 'acceptance-l3-result.json'), JSON.stringify(result, null, 2) + '\n', 'utf8');
console.log(JSON.stringify(result, null, 2));
process.exit(result.allPassed ? 0 : 1);
