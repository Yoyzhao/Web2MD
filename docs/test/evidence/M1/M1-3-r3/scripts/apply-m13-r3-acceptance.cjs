const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const root = 'e:\\Desktop\\Workspace2\\Web2MD';
const evDir = path.join(root, 'docs/test/evidence/M1/M1-3-r3');
const progPath = path.join(root, 'docs/plan/project-progress.md');
const sha256 = (buf) => crypto.createHash('sha256').update(buf).digest('hex');
const read = (rel) => fs.readFileSync(path.join(root, rel), 'utf8');
const write = (rel, txt) => fs.writeFileSync(path.join(root, rel), txt, 'utf8');

const s = new Date().toLocaleString('sv-SE', { timeZone: 'Asia/Shanghai', hour12: false });
const now = { stamp: s, full: `${s}（UTC+8）`, minute: `${s.slice(0, 16)}（UTC+8）` };

function mustReplace(text, oldStr, newStr, label, expectedCount = 1) {
  const count = text.split(oldStr).length - 1;
  if (count !== expectedCount) throw new Error(`${label}: expected ${expectedCount} match(es), got ${count}`);
  return text.split(oldStr).join(newStr);
}

// ---------- A. ADR-005 ----------
const adr5Rel = 'docs/tech/arch/ADR-005-前端构建工具链升级至Vite8与Rolldown.md';
let a5 = read(adr5Rel);
a5 = mustReplace(a5, '- **状态**：提议', '- **状态**：已接受', 'ADR005 status');
a5 = mustReplace(a5,
  `- **生效依据 / 验收状态**：随 [M1-3-r3](../../plan/project-progress.md#m1-3-r3) 提交用户 L3 验收，当前为 \`待验收 + 待结论\`（**未代签、尚未正式生效**；用户明确验收通过后本 ADR 状态改为 \`已接受\`，届时 ADR-001 中被取代的 Vite 构建子项同步标注）。`,
  `- **生效依据 / 验收状态**：已于 ${now.minute} 经用户明确原话「验收通过 M1-3-r3」L3 验收通过（[M1-3-r3](../../plan/project-progress.md#m1-3-r3)），状态由 \`提议\` 正式转为 \`已接受\`；ADR-001 中被部分取代的 Vite 构建工具链及 \`lucide-react\`/\`markdown-it\` 版本子项同步生效标注。`,
  'ADR005 basis');
a5 = mustReplace(a5,
  `（\`M1-3-r3\` 保持 \`待验收 + 待结论\`，提交仅为工作区检查点）。`,
  `（提交当时 \`M1-3-r3\` 为 \`待验收 + 待结论\` 工作区检查点；其后已于 ${now.minute} 经用户「验收通过 M1-3-r3」L3 通过）。`,
  'ADR005 line17');
a5 = mustReplace(a5,
  '本 ADR 经用户随 `M1-3-r3` 验收通过后，**仅部分取代',
  '本 ADR 已经用户随 `M1-3-r3` 于 2026-12-25 验收通过（原话「验收通过 M1-3-r3」）生效，**仅部分取代',
  'ADR005 line34');
a5 = mustReplace(a5,
  `5. **生效门控**：\`M1-3-r3\` 处于 \`待验收 + 待结论\` 期间，步骤 3 的已验收历史基线仍为 \`M1-3-r2\`；本 ADR 在 L3 验收通过前维持 \`提议\`。工作区源码、锁文件与正在运行的 \`5180\` 开发进程已先行切换并验证到 Vite \`8.4.6\`（用户已授权的候选实施与工作区检查点提交），运行事实与阶段验收结论分开记录。`,
  `5. **生效门控（已达成）**：\`M1-3-r3\` 于 2026-12-25 13:44 提交时为 \`待验收 + 待结论\`（当时历史已验收基线为 \`M1-3-r2\`）；其后用户于 ${now.minute} 明确给出「验收通过 M1-3-r3」，L3 门控达成，本 ADR 正式转为 \`已接受\` 并成为当前生效构建工具链决策。工作区源码、锁文件与开发进程在验收前已先行验证到 Vite \`8.4.6\`。`,
  'ADR005 line35');
a5 = mustReplace(a5,
  '2. **L3 待用户确认**：用户对 `M1-3-r3` 给出明确「验收通过」（或修改意见）后，本 ADR 由 `提议` 改为 `已接受`，并同步在 ADR-001 与 `tech-arch.md`、`INDEX.md` 生效说明中完成状态收尾（不改写 `submission-snapshot/` 不可变快照）。',
  `2. **L3 验收已完成（已生效）**：用户已于 ${now.minute} 明确给出「验收通过 M1-3-r3」，本 ADR 已由 \`提议\` 改为 \`已接受\`，并同步完成 ADR-001 部分取代注记与 \`tech-arch.md\`、\`INDEX.md\` 生效说明收尾（提交时 \`submission-snapshot/\` 不可变快照保持原字节不变，验收生效版本另存 \`accepted-snapshot/\`）。`,
  'ADR005 line77');
write(adr5Rel, a5);

// ---------- B. ADR-001 ----------
const adr1Rel = 'docs/tech/arch/ADR-001-前后端技术栈与本地资源打包选型.md';
let a1 = read(adr1Rel);
a1 = mustReplace(a1,
  `（当前状态 \`提议\`，随 [M1-3-r3](../../plan/project-progress.md#m1-3-r3) 提交，\`待验收 + 待结论\`）。在 \`M1-3-r3\` 经用户 L3 验收通过前，ADR-001 的 \`已接受\` 状态与全部正文决策仍为当前已生效基线；\`M1-3-r3\` 通过后，仅 ADR-001 中`,
  `（当前状态 \`已接受\`，已随 [M1-3-r3](../../plan/project-progress.md#m1-3-r3) 于 ${now.minute} 经用户原话「验收通过 M1-3-r3」L3 验收通过正式生效）。自该时点起，仅 ADR-001 中`,
  'ADR001 note');
write(adr1Rel, a1);

// ---------- C. tech-arch.md ----------
const taRel = 'docs/tech/tech-arch.md';
let taLines = read(taRel).split('\n');
function editLine(arr, prefix, fn, label) {
  const idx = arr.findIndex((l) => l.startsWith(prefix));
  if (idx < 0) throw new Error(`行前缀未找到 ${label}: ${prefix.slice(0, 40)}`);
  arr[idx] = fn(arr[idx], idx);
}
editLine(taLines, '- 版本：`v1.1`（已验收生效基线，对应验收记录 `M1-3-r2`',
  () => `- 版本：\`v1.2\`（已验收生效基线，对应验收记录 \`M1-3-r3\`：前端构建工具链与配套精确版本修订；非工具链的系统架构/契约/流水线/数据模型/安全边界等继承 \`M1-3-r2\` v1.1 已验收基线；原 \`M1-3-r1\` 已失效作废，\`M1-3-r2\` 历史验收结论与快照保留备查）`, 'ta ver');
editLine(taLines, '- 日期：2026-12-24（`M1-3-r2` 基线）；2026-12-25（`M1-3-r3` 构建工具链修订候选）',
  (l) => mustReplace(l, '`M1-3-r3` 构建工具链修订候选', '`M1-3-r3` 构建工具链修订正式生效', 'ta date'), 'ta date');
editLine(taLines, '- 关联架构决策：',
  (l) => mustReplace(l, '（`提议`，随 `M1-3-r3` 待验收）', '（`已接受`，已随 `M1-3-r3` 验收通过生效）', 'ta rel'), 'ta rel');
editLine(taLines, '- 生效依据：`v1.1`（`M1-3-r2`）',
  (l) => mustReplace(l,
    `\`v1.2\` 提交候选（仅前端 Vite 8 构建工具链与配套 3 个精确版本、Node 引擎下限收紧，系统架构/契约/流水线/数据模型/安全边界均不变）已随 [M1-3-r3](../plan/project-progress.md#m1-3-r3) 提交，**当前 \`待验收 + 待结论\`，未经用户 L3 验收通过前不以本文候选版本号替代 \`M1-3-r2\` 已验收基线**`,
    `\`v1.2\`（仅前端 Vite 8 构建工具链与配套 3 个精确版本、Node 引擎下限收紧，系统架构/契约/流水线/数据模型/安全边界均不变）已随 [M1-3-r3](../plan/project-progress.md#m1-3-r3) 于 ${now.minute} 经用户原话「验收通过 M1-3-r3」L3 验收通过，**正式生效并作为当前步骤 3 已验收基线（\`M1-3-r2\` 保留为历史已验收记录）**`,
    'ta basis'), 'ta basis');
editLine(taLines, '- 修订说明（2026-12-25，`M1-3-r3`',
  (l) => {
    let x = mustReplace(l, '`M1-3-r3` / `v1.2` 提交候选，关联', '`M1-3-r3` / `v1.2` 已生效，关联', 'ta rev1');
    x = mustReplace(x, '新增 ADR-005（`提议`）', '新增 ADR-005（验收通过后为 `已接受`）', 'ta rev2');
    return x;
  }, 'ta rev');
editLine(taLines, '- **步骤 3 选型确认经过**',
  (l) => mustReplace(l, '作为 `M1-3-r3` / ADR-005 候选提交验收，见 `v1.2` 修订说明。）', '作为 `M1-3-r3` / ADR-005 修订提交，并已于 2026-12-25 经用户「验收通过 M1-3-r3」验收通过正式生效，见 `v1.2` 修订说明。）', 'ta l43'), 'ta l43');
editLine(taLines, '### 3.1 选定技术栈汇总（精确版本基线：',
  () => '### 3.1 选定技术栈汇总（精确版本基线：`v1.2` 已随 `M1-3-r3` 于 2026-12-25 用户验收通过生效；其余非工具链子项承 `M1-3-r2` `v1.1`）', 'ta 3.1');
editLine(taLines, '| 前端框架、构建工具与语言 |',
  (l) => {
    let x = mustReplace(l, '`M1-3-r3` 候选）', '`M1-3-r3` 已生效）', 'ta l272a');
    x = mustReplace(x, '（`提议`，部分取代 ADR-001 Vite 子项）', '（`已接受`，部分取代 ADR-001 Vite 子项）', 'ta l272b');
    return x;
  }, 'ta l272');
editLine(taLines, '| UI 组件与样式 |',
  (l) => {
    let x = mustReplace(l, '`M1-3-r3` 候选）', '`M1-3-r3` 已生效）', 'ta l273a');
    x = mustReplace(x, '（图标版本子项候选）', '（图标版本子项已生效）', 'ta l273b');
    return x;
  }, 'ta l273');
editLine(taLines, '| 渲染、消毒、YAML、ZIP、校验 |',
  (l) => {
    let x = mustReplace(l, '（`markdown-it` 版本为 `M1-3-r3` 候选）', '（`markdown-it` 版本为 `M1-3-r3` 已生效版本）', 'ta l276a');
    x = mustReplace(x, '（markdown-it 版本子项候选）', '（markdown-it 版本子项已生效）', 'ta l276b');
    return x;
  }, 'ta l276');
editLine(taLines, '| 质量与测试工具 |',
  (l) => mustReplace(l, '（`M1-3-r3` 候选）', '（`M1-3-r3` 已生效）', 'ta l280'), 'ta l280');
editLine(taLines, '2. 在**独立 Node 子进程**',
  (l) => mustReplace(l, '`M1-3-r3` 候选更新为 `15.2.1`', '`M1-3-r3` 已生效更新为 `15.2.1`', 'ta l802'), 'ta l802');
editLine(taLines, '1. **技术栈与精确依赖基线确认（H-5）**',
  (l) => mustReplace(l, '已作为 `M1-3-r3` 候选提交，待用户本次 L3 验收通过后更新生效版本。）', '已作为 `M1-3-r3` 提交，并于 2026-12-25 经用户明确「验收通过 M1-3-r3」L3 验收通过正式生效为当前版本。）', 'ta l909'), 'ta l909');
editLine(taLines, '| [ADR-001](arch/ADR-001-前后端技术栈与本地资源打包选型.md) |',
  (l) => mustReplace(l, 'Vite 构建工具链与 lucide/markdown-it 版本子项拟由 ADR-005 部分取代（随 `M1-3-r3` 验收通过后生效），其余子项继续有效', 'Vite 构建工具链与 lucide/markdown-it 版本子项已由 ADR-005 部分取代（随 `M1-3-r3` 于 2026-12-25 验收通过生效），其余子项继续有效', 'ta l937'), 'ta l937');
editLine(taLines, '| [ADR-005](arch/ADR-005-前端构建工具链升级至Vite8与Rolldown.md) |',
  (l) => mustReplace(l,
    '| 提议 | 部分取代 ADR-001 中 Vite 7 构建工具链及上述 3 个精确版本子项（随 [M1-3-r3](../plan/project-progress.md#m1-3-r3) 用户 L3 验收通过后转 `已接受` 并生效；当前 `待验收 + 待结论`，不代签） |',
    `| 已接受 | 部分取代 ADR-001 中 Vite 7 构建工具链及上述 3 个精确版本子项（已随 [M1-3-r3](../plan/project-progress.md#m1-3-r3) 于 ${now.minute} 经用户「验收通过 M1-3-r3」L3 验收通过转 \`已接受\` 并正式生效） |`,
    'ta l941'), 'ta l941');
let ta = taLines.join('\n');
write(taRel, ta);

// ---------- D. 功能变更.md ----------
const chgRel = 'docs/tech/功能变更.md';
let chg = read(chgRel);
chg = mustReplace(chg,
  '（`提议`，随 `M1-3-r3` 验收通过后转 `已接受`）与 [ADR-001](arch/ADR-001-前后端技术栈与本地资源打包选型.md)（部分子项待取代）',
  '（`已接受`，已随 `M1-3-r3` 于 2026-12-25 验收通过生效）与 [ADR-001](arch/ADR-001-前后端技术栈与本地资源打包选型.md)（相关版本子项已部分取代生效）',
  'chg 18');
chg = mustReplace(chg,
  '⑥ `M1-3-r3` 记录完整提交验收且不代签 L3（L3 通过前 ADR-005 保持 `提议`）。',
  `⑥ \`M1-3-r3\` 记录完整提交并经用户 L3 验收通过（已于 ${now.minute} 达成，用户原话「验收通过 M1-3-r3」，ADR-005 已转 \`已接受\`）。`,
  'chg 19');
chg = mustReplace(chg,
  '技术栈版本修订的 L3 阶段基线生效仍以步骤 3 `M1-3-r3` 验收通过为准）',
  `技术栈版本修订的 L3 阶段基线已随步骤 3 \`M1-3-r3\` 于 ${now.minute} 经用户「验收通过 M1-3-r3」验收通过正式生效）`,
  'chg 22');
chg = mustReplace(chg,
  '`M1-3-r3` 提交后步骤 3 为 `待验收 + 待结论`；本字段不复制任务实时状态）',
  `\`M1-3-r3\` 已于 ${now.minute} 验收通过、步骤 3 现为 \`已完成 + 已通过\`；本字段不复制任务实时状态）`,
  'chg 23');
chg = mustReplace(chg,
  '- **完成日期**：-（实施与 L1/L2 客观验证已于 2026-12-25 完成；阶段/ADR 正式生效待用户 L3 验收 `M1-3-r3` 通过后回填）',
  `- **完成日期**：2026-12-25（用户于 ${now.minute} 明确给出「验收通过 M1-3-r3」，L3 阶段基线与 ADR-005 正式生效）`,
  'chg 25');
write(chgRel, chg);

// ---------- E. tech/INDEX.md ----------
const idxRel = 'docs/tech/INDEX.md';
let idxLines = read(idxRel).split('\n');
editLine(idxLines, '| [tech-arch.md](tech-arch.md) |',
  (l) => mustReplace(l,
    'M1（已生效基线为 `M1-3-r2` v1.1；前端 Vite 8 工具链修订以 v1.2 候选随 `M1-3-r3` 提交，当前 `待验收 + 待结论`，通过后生效）',
    `M1（当前已生效基线为 \`M1-3-r3\` \`v1.2\`（含 Vite 8 工具链修订，${now.minute} 用户验收通过），非工具链子项承 \`M1-3-r2\` v1.1；\`M1-3-r2\` 历史结论保留）`,
    'idx ta'), 'idx ta');
editLine(idxLines, '| [arch/ADR-001-前后端技术栈与本地资源打包选型.md]',
  (l) => mustReplace(l,
    '（Vite 构建与 lucide/markdown-it 版本子项拟由 ADR-005 部分取代，随 `M1-3-r3` 验收通过后生效；其余决策继续有效）',
    '（Vite 构建与 lucide/markdown-it 版本子项已由 ADR-005 部分取代（随 `M1-3-r3` 于 2026-12-25 验收通过生效）；其余决策继续有效）',
    'idx adr1'), 'idx adr1');
editLine(idxLines, '| [arch/ADR-005-前端构建工具链升级至Vite8与Rolldown.md]',
  (l) => {
    const cols = l.split('|').map((c) => c.trim());
    if (cols.length !== 6) throw new Error('INDEX ADR-005 非 4 列');
    return `| ${cols[1]} | ${cols[2]} | 已接受 | M1 / CHG-20261225-01 / \`M1-3-r3\`（${now.minute} 用户明确「验收通过 M1-3-r3」，L3 通过正式生效） |`;
  }, 'idx adr5');
editLine(idxLines, '| [research/vite8-toolchain-upgrade-research.md]',
  (l) => {
    const cols = l.split('|').map((c) => c.trim());
    if (cols.length !== 6) throw new Error('INDEX research 非 4 列');
    const desc = mustReplace(cols[2], '（`M1-3-r3` 候选权威验证记录）', '（`M1-3-r3` 权威验证记录，已随验收生效）', 'idx res desc');
    return `| ${cols[1]} | ${desc} | ${cols[3]} | M1 / CHG-20261225-01 / \`M1-3-r3\` / \`T-007\` 重验（随 \`M1-3-r3\` 于 ${now.minute} 验收通过生效；报告内数值为提交时实测记录） |`;
  }, 'idx res');
write(idxRel, idxLines.join('\n'));

// ---------- F. project-rules.md ----------
const prRel = 'docs/rules/project-rules.md';
let pr = read(prRel);
pr = mustReplace(pr,
  `：**当前 \`M1-3-r3\` 验收状态为 \`待验收 + 待结论\`（以 \`project-progress.md\` 为准，未代签）**；在用户明确验收通过 \`M1-3-r3\` 前，步骤 3 已验收历史基线仍为 \`M1-3-r2\`，工作区依赖与 \`5180\` 运行进程已按用户授权先行实施并验证该候选。`,
  `：已于 ${now.minute} 经用户明确原话「验收通过 M1-3-r3」L3 验收通过正式生效（\`已完成 + 已通过\`，以 \`project-progress.md\` 为准），步骤 3 当前已验收基线更新为 \`M1-3-r3\`（\`v1.2\`），历史基线 \`M1-3-r2\` 保留备查。`,
  'pr 35');
pr = mustReplace(pr, '`M1-3-r3` 提交候选待 L3 验收生效', '`M1-3-r3` 已验收生效', 'pr 38a');
pr = mustReplace(pr, '精确版本随候选同步', '精确版本已同步生效', 'pr 38b');
write(prRel, pr);

// ---------- G. dev-info.md ----------
const diRel = 'docs/info/dev/dev-info.md';
let diLines = read(diRel).split('\n');
editLine(diLines, '- 版本：`v1.4`',
  (l) => mustReplace(l, '前端构建工具链升级至 Vite `8.4.6` 等候选的工作区与运行环境事实同步', '前端构建工具链升级至 Vite `8.4.6` 等已生效的工作区与运行环境事实同步', 'di 3'), 'di 3');
editLine(diLines, '- 生效依据：技术栈、端口与开发环境基线已于',
  (l) => mustReplace(l,
    '提交验收（**当前 `待验收 + 待结论`，未代签 L3**，通过后作为正式生效架构基线；',
    `提交验收并已于 ${now.minute} 经用户明确原话「验收通过 M1-3-r3」L3 验收通过（**当前 \`已完成 + 已通过\`**，正式作为生效架构基线；`,
    'di 9'), 'di 9');
editLine(diLines, '| 前端/全栈框架 |',
  (l) => mustReplace(l, '`M1-3-r3` 候选', '`M1-3-r3` 已生效', 'di 20'), 'di 20');
editLine(diLines, '| UI 方案 |',
  (l) => mustReplace(l, '`M1-3-r3` 候选', '`M1-3-r3` 已生效', 'di 22'), 'di 22');
editLine(diLines, '> 工具链配置基线：',
  (l) => mustReplace(l, '`M1-3-r3` 候选收紧', '`M1-3-r3` 收紧（已生效）', 'di 65'), 'di 65');
editLine(diLines, '按 `00-global-rules.md`「环境运行版本」维护。',
  () => `按 \`00-global-rules.md\`「环境运行版本」维护。截至 ${now.stamp}（UTC+8）复核：步骤 1-2、3（\`M1-3-r3\` \`v1.2\`，历史 \`M1-3-r2\` 保留）、4、5A、5B（\`M1-5B-r2\`）、5C（\`M1-5C-r1\`）均已验收通过（\`已完成 + 已通过\`）；5D 阶段保持 \`进行中 + 未提交\`（URL 段 \`T-022\`～\`T-026\` 已完成，剩余 \`T-033\`～\`T-039\` 待授权启动）。当前**有正在运行的本项目开发服务**（本次 CIM 实测）：后端 uvicorn 监听 \`127.0.0.1:18080\`（监听 PID \`25480\`，父 PID \`27496\`，\`server/.venv\` 下 \`uvicorn app.main:app --host 127.0.0.1 --port 18080 --reload\`，reload 子进程 PID \`26808\`）与前端 Vite dev 监听 \`127.0.0.1:5180\`（监听 PID \`14008\`，可执行文件 \`D:\\nvm\\v24.24.0\\node.exe\`，当前 Shell \`node -v\` 亦为 \`v24.24.0\`，参数 \`--host 127.0.0.1 --port 5180 --strictPort\`，运行 Vite \`8.4.6\`）。上述 PID 为瞬态进程标识，复用前请重新核验端口与归属，禁止重复启动。`,
  'di 69');
write(diRel, diLines.join('\n'));

// ---------- H. STEP-5C.md (only T-007 active spec & T-007 re-verification status note) ----------
const stRel = 'docs/plan/tasks/M1/STEP-5C.md';
let st = read(stRel);
st = mustReplace(st, '`M1-3-r3` 提交候选同步项', '`M1-3-r3` 已生效同步项', 'step79');
st = mustReplace(st,
  '- **T-007 工具链重验记录（2026-12-25，`CHG-20261225-01` / `M1-3-r3` 候选，非 5C 整阶段验收）**',
  '- **T-007 工具链重验记录（2026-12-25，`CHG-20261225-01` / `M1-3-r3` 已生效修订，非 5C 整阶段验收）**',
  'step1922a');
st = mustReplace(st,
  '步骤 3 构建工具链修订以 `M1-3-r3`（`待验收 + 待结论`）独立提交验收。',
  `步骤 3 构建工具链修订 \`M1-3-r3\` 已独立提交并于 ${now.minute} 经用户「验收通过 M1-3-r3」验收通过（\`已完成 + 已通过\`；本段原记录中的 5C 当时状态为提交时点事实）。`,
  'step1922b');
write(stRel, st);
const stepFinalSha = sha256(fs.readFileSync(path.join(root, stRel)));

// ---------- I. project-progress.md ----------
let prog = read('docs/plan/project-progress.md');
let lines = prog.split('\n');

function replaceLineByPrefix(prefix, newLine) {
  const idx = lines.findIndex((l) => l.startsWith(prefix));
  if (idx < 0) throw new Error(`progress 行前缀未找到: ${prefix.slice(0, 50)}`);
  lines[idx] = newLine;
}
function replaceLinesMap(prefix, fn) {
  const idx = lines.findIndex((l) => l.startsWith(prefix));
  if (idx < 0) throw new Error(`progress 行前缀未找到: ${prefix.slice(0, 50)}`);
  lines[idx] = fn(lines[idx]);
}

// 当前入口 row
const curEntryNew = [
  '| M1 / v1.0.0（步骤 3 `M1-3-r3` 与 5C `M1-5C-r1` 均已验收通过；无待 L3 验收项；5D 剩余待授权启动）',
  '完整工作台正在运行，直接刷新 `http://127.0.0.1:5180` 即可体验已验收前端界面：URL 输入（内网单次授权折叠项）、网页文件/粘贴 HTML 三输入、三档正文模式、图片双模式与进度明细、四通道导出与复制、三色去噪标记、可视化点选（正文锁定+点选排除）、高级设置抽屉与 4 个零网络内置示例。前端 `5180` Vite `8.4.6`（PID `14008`）、后端 `18080`（uvicorn `--reload`，PID `25480`）在线，复用勿重启。原型对照见 [index.html](../prototype/index.html)（零改动）',
  `步骤 3 修订 [M1-3-r3](#m1-3-r3) 已于 ${now.minute} 经用户原话「验收通过 M1-3-r3」L3 通过（\`已完成 + 已通过\`），\`tech-arch.md\` \`v1.2\` 与 ADR-005（\`已接受\`）正式生效；5C [M1-5C-r1](#m1-5c-r1) 亦已 \`已完成 + 已通过\`。任务池累计 **32/52 已完成**（5C 21/21 完成），\`T-033\`～\`T-052\` 共 20 个待开发。前端 tsc/eslint/Vitest 178/178/vite build 与后端 pytest 113/113/ruff/mypy 均已验证通过`,
  '① 当前**无待用户 L3 验收的阶段/修订记录**（`M1-3-r3` 与 `M1-5C-r1` 均已通过，`M1-3-r2` 历史结论保留）。② 后端文件解析 `/files/parse`、图片下载 `/images/download`、资源读取 `/resources/{id}` 属尚未启动的 5D 剩余任务（接口未上线返回 404）；其前置（5C 验收通过、步骤 3 `M1-3-r3` 验收通过）现已全部满足，但仍须用户明确授权启动。③ 5D 保持 `进行中 + 未提交`；步骤 6 还须 5D 达准入口径后另行授权推进。④ 5C 代码与本次验收落盘改动均未执行 Git `add`/`commit`/`push`（未获授权）',
  '待用户决定是否授权启动 5D 剩余任务（从 `T-033` API-3 本地网页文件解析起，单 Agent 串行）及是否授权 Git 提交推送当前工作区改动',
  `用户原话「验收通过 M1-3-r3」；\`22-stage-gates.md\` 阶段验收与准入规则；\`${now.full}\` 生效`,
].join(' | ') + ' |';
replaceLineByPrefix('| M1 / v1.0.0（5C 已验收通过；步骤 3 `M1-3-r3` 待验收', curEntryNew);

const agentTakeoverNew = `**Agent 接手**：仓库根指引见 [README.md](../../README.md)。先读 \`docs/rules/project-rules.md\` 与本页「当前入口」「待办与下一步总览」。**当前无处于 \`待验收\` 的阶段/修订记录**：用户先后给出「验收通过 5C」与「验收通过 M1-3-r3」，步骤 5C（\`M1-5C-r1\`）与步骤 3 构建工具链修订（\`M1-3-r3\`）均已正式 \`已完成 + 已通过\`（生效基线分别为 \`M1-5C-r1\` 与 \`tech-arch.md\` v1.2 / ADR-005 \`已接受\`；历史已验收记录 \`M1-3-r2\` 的结论与快照原样保留）。验收生效快照分别位于 \`docs/test/evidence/M1/M1-5C-r1/accepted-snapshot/\` 与 \`docs/test/evidence/M1/M1-3-r3/accepted-snapshot/\`，提交时 \`submission-snapshot/\` 均原字节未动。任务池 **32/52 已完成**（5C 21/21 完成，\`T-007\` 保持 \`已完成\`），\`T-033\`～\`T-052\` 20 个为 \`待开发\`，5D 阶段保持 \`进行中 + 未提交\`。下一步**唯一实现主线**是 5D 剩余 \`T-033\`～\`T-039\`（从 \`T-033\` API-3 本地网页文件解析起，单 Agent 串行）：其 5C 与步骤 3 前置门控均已通过，但用户仅给出上述两项 L3 验收结论，**未授权**自动启动 5D 剩余编码、步骤 6 或执行 Git \`add\`/\`commit\`/\`push\`。未获用户明确指令前停在阶段门控；\`http://127.0.0.1:5180\`（PID \`14008\`）与 \`18080\`（PID \`25480\`）开发服务保持在线可复用。`;
replaceLineByPrefix('**Agent 接手**：', agentTakeoverNew);

prog = lines.join('\n');
prog = mustReplace(prog,
  '技术架构 v1.1（`M1-3-r2`；前端构建工具链 `v1.2` 修订候选随 `M1-3-r3` 待验收，通过后更新）',
  '技术架构 v1.2（`M1-3-r3`，2026-12-25 用户「验收通过 M1-3-r3」正式生效；非构建工具链子项承 `M1-3-r2` v1.1，历史记录保留）',
  '交付基线');
lines = prog.split('\n');
replaceLineByPrefix('| 最后更新 |', `| 最后更新 | ${now.stamp}（UTC+8） |`);
replaceLineByPrefix('- [ ] **M1** Web2MD 核心转换与对比导出工具',
  '- [ ] **M1** Web2MD 核心转换与对比导出工具 — 候选版本：v1.0.0（步骤 3 当前基线 `M1-3-r3`（`v1.2`，含 Vite 8 构建工具链）已验收确认，历史基线 `M1-3-r2` 保留）；预计完成日期：待定');
replaceLineByPrefix('| 3 | 技术架构 | 待验收 |',
  `| 3 | 技术架构 | 已完成 | 已通过 | [M1-3-r3](#m1-3-r3)（${now.minute} 用户明确原话「验收通过 M1-3-r3」：前端构建工具链 Vite 8.4.6 等精确版本与 engines.node >=22.22.2 修订正式生效，技术架构 v1.2 与 ADR-005（已接受）成为当前步骤 3 基线；已验收历史修订 [M1-3-r2](#m1-3-r2) 的结论与快照原样保留） |`);
replaceLineByPrefix('| 6 | 整合 | 待启动 |',
  '| 6 | 整合 | 待启动 | 未提交 | 尚未启动（原无已通过结论可失效）；上游步骤 3（`M1-3-r3` `v1.2`）与 5C（`M1-5C-r1`）均已验收通过；进入步骤 6 还须步骤 5D 整体达到准入口径（当前 5D 剩余 `T-033`～`T-039` 未启动）并获用户明确授权 |');
prog = lines.join('\n');

// 待办与下一步总览：移除 M1-3-r3 待验收行，更新 阶段准入行
const idxTodoStart = lines.findIndex((l) => l === '## 待办与下一步总览');
const idxTodoEnd = lines.findIndex((l, i) => i > idxTodoStart && l === '## 项目概览');
if (idxTodoStart < 0 || idxTodoEnd < 0) throw new Error('待办总览边界未找到');
const todoBlock = lines.slice(idxTodoStart, idxTodoEnd).filter((l) => !l.startsWith('| 阶段验收 | M1-3-r3 |'));
const authIdx = todoBlock.findIndex((l) => l.startsWith('| 阶段准入 | 启动 5D 剩余任务 |'));
if (authIdx < 0) throw new Error('未找到 启动 5D 剩余任务 待办行');
todoBlock[authIdx] = '| 阶段准入 | 启动 5D 剩余任务 | 5C（`M1-5C-r1`）与步骤 3 构建工具链修订（`M1-3-r3`）均已验收通过，5D 剩余 `T-033`～`T-039` 的上游阶段门控已全部满足，但尚未获得用户启动 5D 剩余任务的明确授权 | 获用户明确授权后从 `T-033`（API-3 本地网页文件解析）起单 Agent 串行推进；未授权前不启动 5D 剩余或步骤 6，保持 5D `进行中 + 未提交` | [STEP-5D.md](tasks/M1/STEP-5D.md) |';
lines.splice(idxTodoStart, idxTodoEnd - idxTodoStart, ...todoBlock);
prog = lines.join('\n');

// M1-3-r3 记录更新
const rStart = prog.indexOf('<a id="m1-3-r3"></a>');
const rEnd = prog.indexOf('\n<a id="', rStart + 10);
if (rStart < 0 || rEnd < 0) throw new Error('M1-3-r3 记录边界未找到');
let rec = prog.slice(rStart, rEnd);
rec = mustReplace(rec,
  '- **结论 / 用户反馈 / 通过时间**：待结论 / 无 / 无',
  `- **结论 / 用户反馈 / 通过时间**：已通过 / 用户明确原话「验收通过 M1-3-r3」，确认前端构建工具链精确版本修订（Vite 8.4.6、plugin-react 6.4.0、lucide-react 1.96.0、markdown-it 15.2.1、engines.node >=22.22.2）、ADR-005 转 已接受 及 ADR-001 相关子项部分取代生效 / ${now.minute}`,
  'm13r3 conclusion');
rec = rec.replace(/^(- \*\*提交事件\*\*：.*)$/m, (m) => `${m}；${now.minute} 验收通过事件：用户明确给出结论「验收通过 M1-3-r3」，本提交 \`M1-3-r3\` 正式验收通过，步骤 3 由 \`待验收 + 待结论\` 转为 \`已完成 + 已通过\`（当前生效修订为 \`M1-3-r3\` \`v1.2\`），ADR-005 由 \`提议\` 转 \`已接受\`，ADR-001 的 Vite 7 构建线及 \`lucide-react 1.94.0\`/\`markdown-it 15.2.0\` 版本子项被部分取代生效；历史已验收记录 \`M1-3-r2\` 的结论与快照继续原样保留。提交时不可变快照 \`submission-snapshot/\` 与验证报告保持原字节不变（上方材料子项中的 \`SHA256：\` 为提交时原始哈希，可在 \`submission-snapshot/\` 中精确回取；上方两项哈希配对验证证据的目标文件未改动），验收通过时的生效版本已另行归档至 \`docs/test/evidence/M1/M1-3-r3/accepted-snapshot/\` 并附 \`manifest.json\`。本次验收通过**不包含自动启动 5D 剩余 \`T-033\`～\`T-039\`、步骤 6 或执行 Git \`add\`/\`commit\`/\`push\` 的授权**。`);
const subEvIdx = rec.indexOf('\n- **提交事件**：');
const subEvEnd = rec.indexOf('\n', subEvIdx + 1);
rec = rec.slice(0, subEvEnd)
  + `\n- **验收生效快照**：验收通过时生效版本已归档至目录 \`docs/test/evidence/M1/M1-3-r3/accepted-snapshot/\`（按仓库相对路径镜像提交清单中的 23 个材料文件），哈希清单 [manifest.json](../test/evidence/M1/M1-3-r3/accepted-snapshot/manifest.json)（同时记录生效 \`sha256\` 与提交时 \`submissionSha256\`；生效状态同步仅改动验收相关状态文字与 \`dev-info.md\` 当前运行进程事实，不改任何精确版本、契约或验证结论）。`
  + rec.slice(subEvEnd);
prog = prog.slice(0, rStart) + rec + prog.slice(rEnd);

// 同步 M1-5C-r1 记录中 STEP-5C.md 生效 SHA256（因 T-007 卡同步 M1-3-r3 生效文字更新）
const cStart = prog.indexOf('<a id="m1-5c-r1"></a>');
const cEnd = prog.indexOf('\n<a id="', cStart + 10);
let cRec = prog.slice(cStart, cEnd);
cRec = cRec.replace(/^(\s+- \[STEP-5C\.md\]\(tasks\/M1\/STEP-5C\.md\)：.*)$/m, (line) => {
  return line.replace(/验收生效版 SHA256：`[0-9a-f]{64}`/, `5C 验收通过后最新生效版 SHA256：\`${stepFinalSha}\``)
    + (line.includes('后续 T-007 同步 M1-3-r3 生效文字') ? '' : '（后续仅 T-007 卡同步 M1-3-r3 生效文字，5C 验收时点版本仍完整保存在 `M1-5C-r1/accepted-snapshot/`）');
});
prog = prog.slice(0, cStart) + cRec + prog.slice(cEnd);

// 用户确认记录 5 列 L3 行
lines = prog.split('\n');
const uc5cIdx = lines.findIndex((l) => l.startsWith('| 2026-12-25 17:33 | 步骤 5C（`M1-5C-r1`）验收通过 |'));
if (uc5cIdx < 0) throw new Error('未找到 5C 通过确认记录行');
lines.splice(uc5cIdx + 1, 0, `| ${now.minute.replace('（UTC+8）', '')} | 步骤 3 修订（\`M1-3-r3\`）验收通过 | 基线 | 确认 \`M1-3-r3\` 验收通过，步骤 3 转为 \`已完成 + 已通过\`（当前修订 \`M1-3-r3\` \`v1.2\`），\`ADR-005\` 由 \`提议\` 转 \`已接受\`、\`ADR-001\` 相关 Vite/lucide/markdown-it 版本子项部分取代正式生效；**未授权自动启动 5D 剩余 \`T-033\`～\`T-039\`、步骤 6 或 Git 提交/推送** | 用户原话：「验收通过 M1-3-r3」 |`);
prog = lines.join('\n');

// T-007 调度与 5C 已完成任务正式验收记录字段同步
lines = prog.split('\n');
replaceLinesMap('- **依赖任务/契约**：步骤 5B 整阶段已验收通过且共享契约已冻结',
  (l) => mustReplace(l, '（`提议`，随 `M1-3-r3` 待验收）。', '（`已接受`，已随 `M1-3-r3` 于 2026-12-25 验收通过正式生效）。', 't007 dep'));
replaceLinesMap('- **阻塞 / 下一步**：无（T-007 三行必验于 2026-12-25 10:27 首次通过',
  () => `- **阻塞 / 下一步**：无（T-007 三行必验于 2026-12-25 10:27 首次通过，并于 2026-12-25 Vite 8 工具链升级中按 \`已完成 → 开发中 → 已完成\` 流转重验通过） / 本任务当前为 \`已完成\`；步骤 3 工具链修订基线 \`M1-3-r3\` 已于 ${now.minute} 经用户「验收通过 M1-3-r3」L3 验收通过（ADR-005 \`已接受\`）；后续 5D 剩余任务待用户授权启动`);
replaceLinesMap('- **正式验收记录**：未提交（归属步骤 5C 阶段整体验收',
  () => `- **正式验收记录**：所属步骤 5C 整阶段已于 2026-12-25 验收通过（见 [M1-5C-r1](#m1-5c-r1)），本任务的构建工具链修订亦已验收通过（见 [M1-3-r3](#m1-3-r3)）；正式结论以对应里程碑记录为准`);
prog = lines.join('\n');

// 其余 5C 任务调度块中仍为「未提交（归属步骤 5C 阶段整体验收」的正式验收记录一并指向已通过的 M1-5C-r1
lines = prog.split('\n');
let updatedTaskRec = 0;
let curTaskId = '';
lines = lines.map((l) => {
  const m = l.match(/^### (T-\d{3}) 调度$/);
  if (m) curTaskId = m[1];
  if (l.startsWith('- **正式验收记录**') && l.includes('归属步骤 5C 阶段整体验收') && curTaskId) {
    const n = parseInt(curTaskId.slice(2), 10);
    const is5C = (n >= 7 && n <= 21) || (n >= 27 && n <= 32);
    if (is5C) {
      updatedTaskRec += 1;
      return `- **正式验收记录**：所属步骤 5C 整阶段已于 2026-12-25 验收通过，见 [M1-5C-r1](#m1-5c-r1)（任务级不重复填写用户结论，统一引用该里程碑验收记录）`;
    }
  }
  return l;
});

// 风险与阻塞 门控与口径文字更新
const gateRiskIdx = lines.findIndex((l) => l.startsWith('- **当前阶段门控**：'));
if (gateRiskIdx < 0) throw new Error('未找到当前阶段门控行');
lines[gateRiskIdx] = `- **当前阶段门控**：步骤 1-2、**3（\`M1-3-r3\` \`v1.2\`，${now.minute} 用户明确原话「验收通过 M1-3-r3」；历史基线 \`M1-3-r2\` 保留）**、4、5A（\`M1-5A-r3\`）、5B（\`M1-5B-r2\`）、5C（\`M1-5C-r1\`）均已验收通过（\`已完成 + 已通过\`），**当前无任何 \`待验收 + 待结论\` 阶段记录**。步骤 5D 保持 \`进行中 + 未提交\`（URL 段 \`T-022\`～\`T-026\` 已完成，剩余 \`T-033\`～\`T-039\` 的前置步骤 3 与 5C 门控均已满足，但启动仍须用户明确授权；未授权前不得启动 \`T-033\`～\`T-039\` 或步骤 6，不合并 5C/5D 验收）。用户本轮仅给出 \`M1-3-r3\` L3 验收结论，**未授权** Git \`add\`/\`commit\`/\`push\`（5C 代码与本次状态收尾改动均留在工作区）。`;
prog = lines.join('\n');
prog = mustReplace(prog,
  '第 1 项中 Vite `7.3.8` 版本号子项现由 `M1-3-r3` 候选修订为 `8.4.6`（待 L3 验收通过生效，生效前 `M1-3-r2` 仍为已验收历史基线）。',
  `第 1 项中 Vite \`7.3.8\` 版本号子项已由 \`M1-3-r3\` 正式修订为 \`8.4.6\`（已于 ${now.minute} 经用户「验收通过 M1-3-r3」验收通过生效，\`M1-3-r2\` 保留为历史已验收基线）。`,
  '风险 4 项口径');
prog = mustReplace(prog,
  '该提交为升级工作区检查点，不改变 `M1-3-r3` 的 `待验收 + 待结论` 状态。',
  `该提交为当时（\`M1-3-r3\` 待验收期间）的工作区检查点；其后用户已于 ${now.minute} 明确给出「验收通过 M1-3-r3」使 \`M1-3-r3\` 正式生效，后续 5C 实现与本次验收落盘改动尚未执行 Git 提交推送。`,
  '风险 git 边界');

if (!prog.endsWith('\n')) prog += '\n';
prog += `\n### ${now.stamp} 步骤 3 修订 M1-3-r3 验收通过快照

**当前进度**：里程碑 M1 共 11 个阶段中 **6 个已验收通过**（步骤 1-2、3、4、5A、5B、5C），**当前 0 个待验收记录**；任务池 **32/52 已完成**（\`T-033\`～\`T-052\` 共 20 个 \`待开发\`，0 个开发中任务）。

**已完成**：
- 用户于 ${now.minute} 明确给出「验收通过 M1-3-r3」：步骤 3 恢复为 \`已完成 + 已通过\`（当前修订 \`M1-3-r3\` \`v1.2\`），\`tech-arch.md\` v1.2、ADR-005（\`已接受\`）、ADR-001 部分取代注记、\`CHG-20261225-01\` 完成日期与 \`INDEX.md\`、\`project-rules.md\`、\`dev-info.md\` 生效标注全部同步完成
- 历史已验收修订 \`M1-3-r2\` 的结论、\`submission-snapshot/\` 与 \`accepted-snapshot/\` 原样保留；\`M1-3-r3\` 提交时 \`submission-snapshot/\` 零字节改动，本次生效版本已归档至 \`docs/test/evidence/M1/M1-3-r3/accepted-snapshot/\`

**进行中**：
- 仅步骤 5D 整体为 \`进行中 + 未提交\`（URL 段 \`T-022\`～\`T-026\` 已完成，剩余 \`T-033\`～\`T-039\` 待授权启动）；步骤 6～9 为 \`待启动 + 未提交\`

**下一步**：
- 待用户明确授权后，从 \`T-033\`（API-3 本地网页文件解析）起单 Agent 串行启动 5D 剩余 \`T-033\`～\`T-039\`；步骤 6 须在 5D 整体达准入口径后另行获用户指令推进
- 如需将 5C 前端实现与本轮验收状态收尾入库，须由用户另行明确授权 Git \`add\`/\`commit\`/\`push\`

**风险与阻塞**：
- 无 L3 待验收阻塞；后端文件/图片/资源接口未上线（属未启动的 5D 剩余），文件导入与批量图片真实后端链路需待 5D 完成及步骤 6 整合后闭环。
`;
write('docs/plan/project-progress.md', prog);

// ---------- Build accepted-snapshot for M1-3-r3 ----------
const subManifestPath = path.join(evDir, 'submission-snapshot/manifest.json');
const subManifest = JSON.parse(fs.readFileSync(subManifestPath, 'utf8'));
const accDir = path.join(evDir, 'accepted-snapshot');
if (fs.existsSync(accDir)) fs.rmSync(accDir, { recursive: true, force: true });
fs.mkdirSync(accDir, { recursive: true });

const accFiles = [];
for (const item of subManifest.files) {
  const rel = item.path;
  const liveBytes = fs.readFileSync(path.join(root, rel));
  const liveSha = sha256(liveBytes);
  const dest = path.join(accDir, rel);
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  fs.writeFileSync(dest, liveBytes);
  accFiles.push({ path: rel, sizeBytes: liveBytes.length, sha256: liveSha, submissionSha256: item.sha256, changedSinceSubmission: liveSha !== item.sha256 });
}
accFiles.sort((a, b) => a.path.localeCompare(b.path));
const accManifest = {
  recordId: 'M1-3-r3',
  milestone: 'M1',
  stage: '3',
  type: 'accepted-snapshot（用户 L3 验收通过时持久生效快照）',
  statusAtAcceptance: '已完成 + 已通过',
  acceptedAt: now.full,
  acceptedBy: '用户 L3 业务与基线接受验收（原话：验收通过 M1-3-r3）',
  date: '2026-12-25',
  supersedesAcceptedStageBaseline: 'M1-3-r2（步骤 3 基线升级至 v1.2；非构建工具链子项承接，M1-3-r2 历史验收记录与快照保留）',
  immutableSubmissionSnapshot: 'docs/test/evidence/M1/M1-3-r3/submission-snapshot/（提交后原字节未动）',
  snapshotDirRepoRelative: 'docs/test/evidence/M1/M1-3-r3/accepted-snapshot',
  notes: 'sha256/sizeBytes 对应验收通过时生效文件；submissionSha256 对应提交时 submission-snapshot 内文件。变化文件仅为生效状态文字与进度/STEP 状态登记。',
  fileCount: accFiles.length,
  files: accFiles,
};
fs.writeFileSync(path.join(accDir, 'manifest.json'), JSON.stringify(accManifest, null, 2) + '\n', 'utf8');

// ---------- Self-check ----------
const subErrors = [];
for (const item of subManifest.files) {
  const b = fs.readFileSync(path.join(evDir, 'submission-snapshot', item.path));
  if (sha256(b) !== item.sha256) subErrors.push(`M1-3-r3 submission-snapshot 哈希变化: ${item.path}`);
}
let accMismatch = 0;
for (const f of accManifest.files) {
  const liveB = fs.readFileSync(path.join(root, f.path));
  const snapB = fs.readFileSync(path.join(accDir, f.path));
  if (sha256(liveB) !== f.sha256 || sha256(snapB) !== f.sha256) accMismatch += 1;
}
// 检查全部 submission-snapshot 的配对哈希（--verify-snapshots 前自核）
const progFinal = read('docs/plan/project-progress.md');
const re = /\[([^\]]+)\]\(([^)]+)\)\s+SHA-256=([0-9a-f]{64})/g;
let pairOk = 0, pairBad = [];
let mm;
// 仅在含「证据」或「验证证据」等标签行检查（与官方脚本 EVIDENCE_FIELD_RE 相近），此处直接校验全文件匹配对
while ((mm = re.exec(progFinal)) !== null) {
  const target = path.resolve(path.join(root, 'docs/plan'), decodeURIComponent(mm[2].split('#')[0]));
  if (fs.existsSync(target) && sha256(fs.readFileSync(target)) === mm[3]) pairOk += 1;
  else pairBad.push(mm[2]);
}
const overview3 = progFinal.split('\n').find((l) => l.startsWith('| 3 | 技术架构 |'));
const overview5c = progFinal.split('\n').find((l) => l.startsWith('| 5C | 前端实现 |'));
const m13rec = progFinal.slice(progFinal.indexOf('<a id="m1-3-r3"></a>'), progFinal.indexOf('\n<a id="', progFinal.indexOf('<a id="m1-3-r3"></a>') + 10));
const adr5Now = read(adr5Rel);
const prdSha = sha256(fs.readFileSync(path.join(root, 'docs/prd/prd.md')));

const result = {
  verifiedAt: now.full,
  submissionSnapshotUnchanged: subErrors.length === 0,
  subErrors,
  acceptedSnapshotCount: accManifest.fileCount,
  acceptedSnapshotLiveAndManifestMatch: accMismatch === 0 && accManifest.fileCount === 23,
  changedFilesCount: accFiles.filter((f) => f.changedSinceSubmission).length,
  changedFiles: accFiles.filter((f) => f.changedSinceSubmission).map((f) => f.path),
  pairCountScannedInProgress: pairOk + pairBad.length,
  pairMismatchTargets: pairBad,
  overview3, overview5c,
  conclusionLine: m13rec.split('\n').find((l) => l.startsWith('- **结论 / 用户反馈 / 通过时间**')),
  adr5StatusAccepted: adr5Now.includes('- **状态**：已接受'),
  prdSha256Unchanged: prdSha === '5d0668b3a0d640a84784837504ef084030889c73afe8d6b05cdfb20b0e0fc480',
  updated5CTaskAcceptanceLinks: updatedTaskRec,
};
result.allPassed = result.submissionSnapshotUnchanged
  && result.acceptedSnapshotLiveAndManifestMatch
  && result.pairMismatchTargets.length === 0
  && result.overview3.includes('| 已完成 | 已通过 |')
  && result.overview5c.includes('| 已完成 | 已通过 |')
  && result.conclusionLine && result.conclusionLine.startsWith('- **结论 / 用户反馈 / 通过时间**：已通过')
  && result.adr5StatusAccepted
  && result.prdSha256Unchanged;

fs.writeFileSync(path.join(evDir, 'acceptance-l3-result.json'), JSON.stringify(result, null, 2) + '\n', 'utf8');
console.log(JSON.stringify(result, null, 2));
process.exit(result.allPassed ? 0 : 1);
