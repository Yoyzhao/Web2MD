const fs = require('fs');
const path = require('path');
const cp = require('child_process');

const root = 'e:\\Desktop\\Workspace2\\Web2MD';
const progPath = path.join(root, 'docs/plan/project-progress.md');
let prog = fs.readFileSync(progPath, 'utf8');

const now = new Date().toLocaleString('sv-SE', { timeZone: 'Asia/Shanghai', hour12: false });
const nowFull = `${now}（UTC+8）`;

function mustReplace(text, oldStr, newStr, label) {
  const c = text.split(oldStr).length - 1;
  if (c !== 1) throw new Error(`${label}: expected 1 match, got ${c}`);
  return text.replace(oldStr, newStr);
}

// 1) 在 M1-5D-r1 区块内追加独立复核记录（不触碰已配对验证证据行、不触碰快照目录）
const sIdx = prog.indexOf('<a id="m1-5d-r1"></a>');
if (sIdx < 0) throw new Error('missing m1-5d-r1 anchor');
const eIdx = prog.indexOf('\n<a id="', sIdx + 30);
const block = prog.slice(sIdx, eIdx);

const recheckBullet = `- **验收前独立复核记录**（${nowFull}，用户指令原话「检查验收5D」触发 \`25-quick-commands.md\` 指令二自动验收复核）：本轮为 Agent 按授权执行的 L1/L2 检查与闭环核验，**非用户本人 L3「已通过」声明**，因此未代签，\`M1-5D-r1\` 继续保持 \`待验收 + 待结论\`。复核报告 [acceptance-recheck-5d.json](../test/evidence/M1/M1-5D-r1/acceptance-recheck-5d.json)（普通证据链接，未作快照 SHA-256 配对；原始命令日志在 \`acceptance-recheck/\` 下），结果 **37/37 项通过、闭环结论：已闭环（缺口 0），L1 技术验收与 L2 功能验收均通过**：
  - **任务维度**：5D 12/12 任务均为 \`已完成\`；\`STEP-5D.md\` 35 行验证记录无「未验证」残留且全部本地证据链接指向真实存在文件；\`submission-snapshot/\` 内 98 项文件哈希与 manifest 完全一致，\`server/\` 源码相对提交时点**零漂移**。
  - **全局维度（重跑非引用旧报告）**：冻结 PRD SHA256 未变（\`5d0668b3...\`），PRD/\`api-contract.md\`/原型/\`pyproject.toml\`/\`uv.lock\`/前端包清单与锁文件相对 Git 零 diff；后端重跑 \`ruff check .\`、\`mypy app\`（strict 35 文件）、\`pytest -W error::DeprecationWarning\` **192/192** 全 exit 0；AST 结构边界 0 越界、0 全局状态映射字典、0 循环依赖；5C \`web/src\` 零改动且 \`tsc\`/\`eslint\`/\`vitest\` 重跑全 exit 0（178/178）。
  - **用户要求维度与 L2 真实运行链路**：全程复用用户自行在 \`127.0.0.1:18080\` 启动的 \`--reload\` 后端实例（验收前后监听 PID 均为 \`2864\`，未停止未重启）与 \`5180\` Vite 代理，在真实 HTTP 上完成 26 项 L2 检查：\`health\`（10～23ms、三字段、安全头与精确 CORS 拒绝 evil Origin、预检通过）、\`/fetch\`（本地回环显式授权 200 中文正文、强制 GBK 解码正确、默认 \`allowPrivate=false\` 403 \`SSRF_BLOCKED\`、\`file://\` 400 \`UNSUPPORTED_PROTOCOL\`）、\`/files/parse\`（HTML 空 \`baseUrl\`+\`NO_BASE_URL\` 与 canonical 优先级、ZIP 与 MHTML \`cid:\` 内嵌图映射且经 API-5 字节一致、0 字节 400 \`EMPTY_FILE\`、Zip Slip 400 \`ZIP_SLIP_DETECTED\`、多余表单/非法 \`forcedCharset\` 422、约 21MB 超限 413 \`PAYLOAD_TOO_LARGE\`）、\`/images/download\`（\`data:\` 11 字段与 summary 恒等、慢/快/中并发完成乱序下返回顺序严格一致、图片通道 SSRF 拦截与部分失败、危险 SVG \`SVG_UNSAFE\` 与假图 \`NON_IMAGE_CONTENT\` 拒绝、相同 URL 缓存 \`fromCache=true\` 且独立 \`resourceId\`、\`sourceType=resource\` 零外网复用忽略干扰 \`url\`、空批 400 \`BATCH_EMPTY\`、>200 400 \`BATCH_ITEMS_EXCEEDED\`、重复 \`clientKey\` 422）、\`/resources/{resourceId}\`（非法 ID 400 \`INVALID_RESOURCE_ID\` 与不存在 404 \`RESOURCE_NOT_FOUND\` 区分、\`If-None-Match: *\` 仍 200 不 304、MIME/nosniff/inline 头正确）、同源 SPA（\`/\` XFO SAMEORIGIN/no-cache、\`/assets/*.js\` immutable、深链回退 HTML、未知 \`/api\` JSON \`NOT_FOUND\`）、\`5180\` Vite 代理端到端透传全部通过。所有非 2xx JSON 错误体严格符合契约 2.4 \`{error:{code,message,details,requestId}}\` 且 \`error.requestId\` 与响应头 \`X-Request-Id\` 一致。另用 **无痕模式** Chrome（\`--headless=new --incognito\` + 独立临时 \`user-data-dir\`，测后已清理）实测 \`http://127.0.0.1:5180\`：工作台根节点正常渲染且健康徽标显示**「后端已连接」**。
  - **复核过程勘误留痕（仅脚本断言口径，非后端缺陷）**：首轮复核脚本曾按记忆中的「顶层平铺 4 键」断言错误体，导致 10 个错误分支报 \`code: null\`（其 HTTP 状态码实际全部正确）；对照冻结 \`api-contract.md\` 第 2.4 节与 \`domain/errors.py\` 核实契约规定结构为 \`{"error":{code,message,details,requestId}}\`（后端实现与前端 \`client.ts\` 解析均一致无误），修正复核脚本为严格校验外层 \`error\` 包装与内层 4 键后，**未改动任何后端业务代码或已提交快照文件**，重跑 37 项全过。
`;

if (!block.includes('- **剩余风险与未验证项**：')) throw new Error('block missing remaining risks anchor');
const newBlock = block.replace('- **剩余风险与未验证项**：', recheckBullet + '- **剩余风险与未验证项**：');
prog = prog.slice(0, sIdx) + newBlock + prog.slice(eIdx);

// 2) 同步当前入口行运行状态（18080 现已在线，用户可直接试用）
let lines = prog.split('\n');
const cIdxs = lines.map((l, i) => (l.startsWith('| M1 / v1.0.0（5D 已提交 `M1-5D-r1` 待 L3 验收') ? i : -1)).filter((i) => i >= 0);
if (cIdxs.length !== 1) throw new Error('current entry line not unique');
const cols = lines[cIdxs[0]].split('|');
if (cols.length !== 8) throw new Error('current entry col count != 6');
cols[2] = ' 前端 `http://127.0.0.1:5180`（Vite `8.4.6` dev）与后端 `http://127.0.0.1:18080`（您已启动的 `uvicorn --reload` 实例）**当前均在运行且互通**：无痕浏览器实测 `5180` 页面健康徽标显示「后端已连接」。可直接打开 `http://127.0.0.1:5180` 在线验收文件导入、图片下载与 URL 抓取 ';
cols[3] = ' 5D 12 个任务（`T-022`～`T-026`、`T-033`～`T-039`）全部 `已完成`（累计 **39/52 已完成**，步骤 6～9 的 `T-040`～`T-052` 共 13 个 `待开发`），已提交 [M1-5D-r1](#m1-5d-r1)（`待验收 + 待结论`）。除提交时门控外，刚完成用户触发的「检查验收5D」独立复核（重跑后端 pytest 192/192、前端 178/178、真实 18080/5180 共 37 项检查），结果 **37/37 全过、L1/L2 通过、结论「已闭环」（缺口 0）** ';
cols[4] = ' ① [M1-5D-r1](#m1-5d-r1) 仍处 `待验收 + 待结论`（L3 业务结论须您本人给出，未代签）。② 当前后端为 `--reload` 模式在运行，供您边改边看时已知 Windows 无头会话热替换边界不受影响（非 reload 交付不受影响）；前后端完整整合回归任务属步骤 6（未启动），但现有 5 接口已符合冻结契约可直接使用。③ 本轮 5D 代码与验收改动尚未执行 Git 提交/推送（留在工作区） ';
lines[cIdxs[0]] = cols.join('|');
prog = lines.join('\n');

// 最后更新行
lines = prog.split('\n');
const lu = lines.map((l, i) => (l.startsWith('| 最后更新 |') ? i : -1)).filter((i) => i >= 0);
if (lu.length !== 1) throw new Error('last updated line not unique');
lines[lu[0]] = `| 最后更新 | ${nowFull} |`;
prog = lines.join('\n');

fs.writeFileSync(progPath, prog, 'utf8');
console.log('progress updated with M1-5D-r1 recheck record');
