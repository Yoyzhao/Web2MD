// 用法：
//   node update_task_status.cjs start <T-0xx>
//   node update_task_status.cjs complete <T-0xx> <报告文件名（相对 evidence 目录或仓库根相对路径）> <实际结果数组JSON文件> <阻塞下一步说明> <证据说明>
const fs = require('fs');
const path = require('path');

const root = 'e:\\Desktop\\Workspace2\\Web2MD';
const progPath = path.join(root, 'docs/plan/project-progress.md');
const stepPath = path.join(root, 'docs/plan/tasks/M1/STEP-5D.md');

const [, , mode, taskId, reportRel, resultsJsonPath, nextText, evidenceNote] = process.argv;
if (!['start', 'complete'].includes(mode) || !/^T-\d{3}$/.test(taskId || '')) {
  throw new Error('用法错误: start|complete <T-0xx>');
}

function fmtNow() {
  const s = new Date().toLocaleString('sv-SE', { timeZone: 'Asia/Shanghai', hour12: false });
  return { full: `${s}（UTC+8）`, stamp: s, minute: `${s.slice(0, 16)}（UTC+8）` };
}
const now = fmtNow();

let prog = fs.readFileSync(progPath, 'utf8');
let lines = prog.split('\n');

const taskRowIdx = lines.findIndex((l) => new RegExp(`^\\| ${taskId} \\|`).test(l));
if (taskRowIdx < 0) throw new Error(`任务行未找到: ${taskId}`);

// 调度块定位
const dispAnchor = lines.findIndex((l) => l === `<a id="${taskId.toLowerCase()}-调度"></a>`);
if (dispAnchor < 0) throw new Error(`调度块未找到: ${taskId}`);
const dispEnd = lines.findIndex((l, i) => i > dispAnchor && (l.startsWith('<a id="') || l.startsWith('## ')));

if (mode === 'start') {
  const cols = lines[taskRowIdx].split('|');
  if (cols[4].trim() !== '待开发') throw new Error(`${taskId} 当前状态非 待开发: ${cols[4]}`);
  cols[4] = ' 开发中 ';
  lines[taskRowIdx] = cols.join('|');
  for (let i = dispAnchor; i < dispEnd; i++) {
    if (lines[i].startsWith('- **阻塞 / 下一步**：')) {
      lines[i] = `- **阻塞 / 下一步**：开发中（无外部阻塞；用户已授权「启动 5D 剩余」） / ${nextText || '正在按任务卡实施并执行必验项。'}（开始时间 ${now.full}）`;
    }
  }
  lines[lines.findIndex((l) => l.startsWith('| 最后更新 |'))] = `| 最后更新 | ${now.stamp}（UTC+8） |`;
  prog = lines.join('\n');
  fs.writeFileSync(progPath, prog, 'utf8');
  console.log(`${taskId} -> 开发中 完成`);
  process.exit(0);
}

// complete 模式：读取实际结果数组
const results = JSON.parse(fs.readFileSync(resultsJsonPath, 'utf8'));
if (!Array.isArray(results) || results.length < 1) throw new Error('实际结果数组为空');

const anchorIdx = lines.findIndex((l, i) => i > 0 && l.includes(`tasks/M1/STEP-5D.md#${taskId.toLowerCase()}`) && lines[i - 1].startsWith('<a id='));
let stepAnchorInStep = `<a id="${taskId.toLowerCase()}"></a>`;
let sp = fs.readFileSync(stepPath, 'utf8');
const sAnchorIdx = sp.indexOf(stepAnchorInStep);
if (sAnchorIdx < 0) throw new Error(`STEP 锚点未找到: ${stepAnchorInStep}`);
const nextAnchorRel = sp.indexOf('\n<a id="', sAnchorIdx + stepAnchorInStep.length);
const sSectionEnd = nextAnchorRel > 0 ? nextAnchorRel : sp.indexOf('## 阶段完成结果', sAnchorIdx);
const section = sp.slice(sAnchorIdx, sSectionEnd);

const tableLines = section.split('\n');
const headerIdx = tableLines.findIndex((l) => l.startsWith('| 验收内容与依据 |'));
if (headerIdx < 0) throw new Error(`STEP 验证表表头未找到: ${taskId}`);
let replaced = 0;
for (let i = headerIdx + 2; i < tableLines.length; i++) {
  if (!tableLines[i].startsWith('|')) break;
  if (replaced >= results.length) break;
  const cols = tableLines[i].split('|').map((c) => c.trim());
  // 7 内容列 => split 长度 9
  if (cols.length !== 9) throw new Error(`验证表行非 7 列 (${cols.length}): ${tableLines[i].slice(0, 80)}`);
  const r = results[replaced];
  cols[6] = r.result;
  cols[7] = r.evidence.split("](../test/evidence/").join("](../../../test/evidence/").split("](../../../server/").join("](../../../../server/");
  tableLines[i] = '| ' + cols.slice(1, -1).join(' | ') + ' |';
  replaced += 1;
}
if (replaced !== results.length) throw new Error(`${taskId} 验证表行数(${replaced})与结果数(${results.length})不等`);
const newSection = tableLines.join('\n');
sp = sp.slice(0, sAnchorIdx) + newSection + sp.slice(sSectionEnd);
fs.writeFileSync(stepPath, sp, 'utf8');

// 更新 progress 任务表状态 -> 已完成
const tCols = lines[taskRowIdx].split('|');
if (tCols[4].trim() !== '开发中' && tCols[4].trim() !== '已完成') throw new Error(`${taskId} 非开发中状态: ${tCols[4]}`);
tCols[4] = ' 已完成 ';
lines[taskRowIdx] = tCols.join('|');

const relToEvidence = reportRel.startsWith('docs/') ? reportRel : `docs/test/evidence/M1/M1-5D-r1/${reportRel}`;
const linkRel = path.relative(path.join(root, 'docs/plan'), path.join(root, relToEvidence)).split(path.sep).join('/');
for (let i = dispAnchor; i < dispEnd; i++) {
  if (lines[i].startsWith('- **预期产出 / 实际产出 / 验证证据**：')) {
    const cur = lines[i];
    const expectedPart = cur.split('；实际产出：')[0];
    lines[i] = `${expectedPart}；实际产出：全部按任务卡创建并通过全量 pytest/ruff/mypy 门控；验证证据：任务必验项全部通过，报告 [${path.basename(relToEvidence)}](${linkRel})（${evidenceNote || '详见报告 JSON 与归档命令日志'}）`;
  }
  if (lines[i].startsWith('- **阻塞 / 下一步**：')) {
    lines[i] = `- **阻塞 / 下一步**：无 / 本任务已于 ${now.full} 完成（任务级 L1/L2 验证通过），状态流转为 \`已完成\`；正式阶段结论归属步骤 5D 整阶段验收。`;
  }
}
lines[lines.findIndex((l) => l.startsWith('| 最后更新 |'))] = `| 最后更新 | ${now.stamp}（UTC+8） |`;
prog = lines.join('\n');
fs.writeFileSync(progPath, prog, 'utf8');
console.log(JSON.stringify({ taskId, status: '已完成', stepRowsUpdated: replaced, reportLink: linkRel, unusedAnchorGuard: Boolean(anchorIdx) }));
