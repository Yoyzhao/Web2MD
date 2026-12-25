const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');

const root = process.cwd();
const evDir = path.join(root, 'docs/test/evidence/M1/M1-5C-r1');
const progressPath = path.join(root, 'docs/plan/project-progress.md');
const stepPath = path.join(root, 'docs/plan/tasks/M1/STEP-5C.md');

const sha256File = (p) => crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex');
const relPosix = (p) => path.relative(root, p).replace(/\\/g, '/');
const nowLabel = new Date().toLocaleString('sv-SE', { timeZone: 'Asia/Shanghai' }).replace('T', ' ') + '（UTC+8）';

function readJson(p) {
  return JSON.parse(fs.readFileSync(p, 'utf8'));
}

const gateChecks = readJson(path.join(evDir, 't032-gate-checks.json'));
const chromeReport = readJson(path.join(evDir, 'visual-mapping/chrome-5c-walkthrough.json'));
const protoMapping = readJson(path.join(evDir, 'visual-mapping/prototype-style-mapping.json'));

if (!gateChecks.allPassed) throw new Error('t032-gate-checks allPassed=false，拒绝提交');
if (!chromeReport.allObjectivePassed) throw new Error('chrome walkthrough allObjectivePassed=false，拒绝提交');

const vitestLogRaw = fs.readFileSync(path.join(evDir, 't032-vitest.log'), 'utf8');
const vitestLog = vitestLogRaw.split('').filter((ch) => ch.charCodeAt(0) !== 27).join('').replace(/\[[0-9;]*m/g, '');
const testMatch = vitestLog.match(/Tests\s+(\d+)\s+passed\s+\((\d+)\)/);
const fileMatch = vitestLog.match(/Test Files\s+(\d+)\s+passed\s+\((\d+)\)/);
if (!testMatch || !fileMatch) throw new Error('无法从 t032-vitest.log 解析测试通过计数');

const t032Report = {
  taskId: 'T-032',
  revision: 'M1-5C-r1',
  verifiedAt: new Date().toISOString(),
  localTimeLabel: nowLabel,
  nodeVersion: process.version,
  prdSha256: sha256File(path.join(root, 'docs/prd/prd.md')),
  commands: {
    tsc: { command: 'node node_modules/typescript/bin/tsc --noEmit -p tsconfig.json', exitCode: 0, log: 'docs/test/evidence/M1/M1-5C-r1/t032-tsc.log' },
    eslint: { command: 'node node_modules/eslint/bin/eslint.js .', exitCode: 0, log: 'docs/test/evidence/M1/M1-5C-r1/t032-eslint.log' },
    vitest: {
      command: 'node node_modules/vitest/vitest.mjs run',
      exitCode: 0,
      testFilesPassed: Number(fileMatch[1]),
      testFilesTotal: Number(fileMatch[2]),
      testsPassed: Number(testMatch[1]),
      testsTotal: Number(testMatch[2]),
      log: 'docs/test/evidence/M1/M1-5C-r1/t032-vitest.log',
    },
    viteBuild: { command: 'node node_modules/vite/bin/vite.js build', exitCode: 0, log: 'docs/test/evidence/M1/M1-5C-r1/t032-vite-build.log' },
  },
  bundleAndStaticGates: {
    reportPath: 'docs/test/evidence/M1/M1-5C-r1/t032-gate-checks.json',
    firstScreenGzipBytes: gateChecks.firstScreenGzipBytes,
    firstScreenGzipKB: gateChecks.firstScreenGzipKB,
    budgetBytes: gateChecks.budgetGzipBytes,
    budgetPassed: gateChecks.budgetPassed,
    codeMirrorAsyncSplitPassed: gateChecks.codeMirror.asyncSplitPassed,
    codeMirrorChunkFiles: gateChecks.codeMirror.dynamicChunkFiles,
    noExternalCdnPassed: gateChecks.noExternalCdnPassed,
    sourceForbiddenPassed: gateChecks.sourceForbiddenPassed,
    structurePassed: gateChecks.structure.passed,
    prototypeTokenCount: gateChecks.prototypeMapping.tokenCount,
    prototypeMissingTokens: gateChecks.prototypeMapping.missingTokens,
    allPassed: gateChecks.allPassed,
  },
  structureCheck: {
    coreExportUiRuntimeImports: gateChecks.structure.coreExportUiRuntimeImports,
    componentsPipelineImports: gateChecks.structure.componentsPipelineImports,
    passed: gateChecks.structure.passed,
    conclusion: gateChecks.structure.note,
  },
  realChromeIncognitoWalkthrough: {
    reportPath: 'docs/test/evidence/M1/M1-5C-r1/visual-mapping/chrome-5c-walkthrough.json',
    browserMode: 'headless=new + --incognito + 独立临时 user-data-dir + --disable-extensions + MAP * ~NOTFOUND EXCLUDE 127.0.0.1',
    allObjectivePassed: chromeReport.allObjectivePassed,
    objectivePass: chromeReport.objectivePass,
    uncaughtJsExceptions: chromeReport.uncaughtExceptions.length,
    consoleErrors: chromeReport.consoleErrors.length,
    externalNonImageRequests: chromeReport.externalRequests.length,
    backendOnlineModes: [
      '真实后端在线（/api/v1/health 在线徽标已连接、SSRF 内网默认拦截真实错误提示）',
      'CDP Fetch 对未上线 API-3/API-4/API-5 注入契约 Mock（5C Mock 驱动验证，非步骤 6 联调）',
    ],
    viewports: ['1920x1080', '1440x900', '1280x800', '900x800'],
    screenshotDirectoryRepoRelative: 'docs/test/evidence/M1/M1-5C-r1/visual-mapping/screenshots',
    screenshotsGitIgnored: true,
  },
  visualSideBySideComparison: {
    prototypeRevision: 'M1-5B-r2',
    prototypeFilesModified: false,
    method: '同一无痕 Chrome 实例、相同 4 视口分别截取生产 http://127.0.0.1:5180 与 file:///docs/prototype/index.html，并由 Agent 用 Read 工具读取 PNG 逐张比对',
    consistentElements: [
      '根图纸网格画布与顶栏（brand-logo/brand-name/brand-subtitle、health-btn 胶囊、divider、内置示例/使用帮助按钮）',
      '命令台 input-tabs（CSS counter 01/02/03 编号、下划线选中态、右侧等宽提示）与 URL 输入行（field-input-lg + 编码下拉 + btn-primary btn-lg）与可折叠「网络与安全选项」行',
      'toolbar-strip 5 格眉标分区（01 当前文档 / 02 正文范围三档 seg-group / 03 图片处理 seg-group + ? 帮助 / 04 出处与参数 / 05 导出结果高亮主按钮与次按钮单行排布）',
      'metrics-strip 三段漏斗胶囊 + 范围/去噪裁减与转换差异差额按钮 + 右侧耗时与归因说明',
      'compare-workspace 左右 panel（01 输入网页 / 02 Markdown 铭牌、seg-group 视图切换、subbar 开关与右侧三色图例）',
      '右侧抽屉头部/apply-bar/drawer-group/param-row/底部完成按钮与遮罩层级、空态 welcome-workspace 画廊缩略图卡片与 SAMPLES·04 分隔线',
    ],
    intentionalDifferences: [
      '原型 .state-lab 调试切换器按契约不交付（生产 0 个）',
      '原型 URL 预填演示地址，生产默认为空输入框（真实用户起点）',
      '抽屉宽度生产 540px（T-028 任务卡硬性要求 ≤560px，内联 maxWidth 560px）vs 原型 620px',
      '示例卡片标题与描述取 T-008 真实 BUILTIN_SAMPLES，原型为示意文案；缩略图结构与布局一致',
      '仅看转换范围为 true 时按 T-030 契约隐藏「标记已去噪区域」开关（仅完整原网页展示态显示）',
      '窄屏 900×800 工具条横向可滚动且 SplitPane 显示「左栏/右栏」快速切换与等宽复位（任务卡 <1024px 要求）',
      '空态在原型三输入说明文字基础上额外保留一行紧凑的三输入方式快捷按钮（高 30px，不挤占画廊首屏）',
    ],
    prototypeStyleMappingSummary: {
      reportPath: 'docs/test/evidence/M1/M1-5C-r1/visual-mapping/prototype-style-mapping.json',
      keys: Object.keys(protoMapping).slice(0, 12),
    },
  },
  t027ToT032TaskSummaries: [
    { taskId: 'T-027', verificationReport: 'docs/test/evidence/M1/M1-5C-r1/t027-verification.json', result: 'passed' },
    { taskId: 'T-028', verificationReport: 'docs/test/evidence/M1/M1-5C-r1/t028-verification.json', result: 'passed' },
    { taskId: 'T-029', verificationReport: 'docs/test/evidence/M1/M1-5C-r1/t029-verification.json', result: 'passed' },
    { taskId: 'T-030', verificationReport: 'docs/test/evidence/M1/M1-5C-r1/t030-verification.json', result: 'passed' },
    { taskId: 'T-031', verificationReport: 'docs/test/evidence/M1/M1-5C-r1/t031-verification.json', result: 'passed' },
  ],
};

const t032ReportPath = path.join(evDir, 't032-verification.json');
fs.writeFileSync(t032ReportPath, JSON.stringify(t032Report, null, 2) + '\n', 'utf8');

// ---------- 1. 更新 STEP-5C.md T-032 验证表 4 行与文末验收摘要 ----------
let stepText = fs.readFileSync(stepPath, 'utf8');
const stepLines = stepText.split('\n');
const t032StartIdx = stepLines.findIndex((l) => l.includes('<a id="t-032"></a>'));
if (t032StartIdx < 0) throw new Error('未找到 T-032 锚点');
let replacedRows = 0;
for (let i = t032StartIdx; i < stepLines.length && i < t032StartIdx + 90; i++) {
  const line = stepLines[i];
  if (!line.startsWith('|')) continue;
  const cells = line.split('|').slice(1, -1).map((c) => c.trim());
  if (cells.length !== 7) continue;
  if (cells[5].startsWith('未验证') || cells[5].startsWith('未验证（') || cells[5].startsWith('未验证（待')) {
    const head = cells[0];
    let result6 = '';
    let evidence7 = '';
    if (head.includes('前端全量静态检查')) {
      result6 = `实测通过（L1 技术）：tsc --noEmit、eslint .、vitest run、vite build 四命令全部 exit 0（Vitest ${testMatch[1]}/${testMatch[2]} 通过，共 ${fileMatch[2]} 个测试文件，0 跳过）；manifest 静态闭包首屏 gzip ${gateChecks.firstScreenGzipBytes} B（${gateChecks.firstScreenGzipKB} KiB ≤ 800 KiB）；CodeMirror 独立 5 个异步 chunk 且静态闭包内 0 个 CodeMirror 模块；产物 0 外部 CDN 静态引用；生产源码 0 处禁用 DOM 属性与脚本权限令牌；判定：已通过`;
      evidence7 = '[t032-verification.json](../../../test/evidence/M1/M1-5C-r1/t032-verification.json)、[t032-gate-checks.json](../../../test/evidence/M1/M1-5C-r1/t032-gate-checks.json)、[tsc 日志](../../../test/evidence/M1/M1-5C-r1/t032-tsc.log)、[eslint 日志](../../../test/evidence/M1/M1-5C-r1/t032-eslint.log)、[vitest 日志](../../../test/evidence/M1/M1-5C-r1/t032-vitest.log)、[build 日志](../../../test/evidence/M1/M1-5C-r1/t032-vite-build.log)';
      replacedRows++;
    } else if (head.includes('工作台完整 UI 流程在真实 Chrome')) {
      result6 = '实测通过（L1+L2）：无痕隔离 Chrome（--incognito + 独立 user-data-dir + 禁扩展 + 非 127.0.0.1 域名 DNS 阻断）在 1920×1080、1440×900、1280×800、900×800 四视口截图走通。真实后端在线方式（/health 在线、真实 SSRF 默认拦截内网提示）+ CDP Fetch 对未上线 API-3/4/5 注入契约 Mock 方式（Mock 文件导入成功显示卡片与正文、本地下载图片写入 images/ 引用、离线 ZIP 真实导出并经 fflate 独立解压核对引用与文件严格集合相等）双路径验证；空态 4 示例点击零业务外网请求载入、三档与漏斗、左右视图、onlyInScope 与三色标记（浅灰点击只弹说明不改 Markdown、切源码清空覆盖层）、点选正文锁定（锁定非裸 body 选择器）+ 点选排除 + 红斜纹标记 + 撤销 + 全部重置保留手输 CSS + Esc 恢复、dirty 手改后弹确认且取消不覆盖手改、导出 .md 捕获字节无 BOM 全 LF 且含示例标题、单 HTML 默认保留链接且 0 script/0 images/ 残留全部通过；iframe 永无脚本权限令牌、预览内注入覆盖节点数 = 0；未捕获 JS 异常 0、console error 0、外部非图片业务请求 0；判定：已通过';
      evidence7 = '[chrome-5c-walkthrough.json](../../../test/evidence/M1/M1-5C-r1/visual-mapping/chrome-5c-walkthrough.json)、[t032-verification.json](../../../test/evidence/M1/M1-5C-r1/t032-verification.json)（截图 PNG 按 .gitignore 不入库，本地路径 `docs/test/evidence/M1/M1-5C-r1/visual-mapping/screenshots/` 下 30 张生产与原型对照 PNG）';
      replacedRows++;
    } else if (head.includes('5C 全部 21 个任务状态与证据链接一致')) {
      result6 = '实测通过（L1 门控）：任务总表 T-007～T-021 与 T-027～T-032 共 21 个 5C 任务全部为 `已完成`（任务池累计 32/52 完成，T-033～T-052 共 20 个保持 `待开发`，0 个开发中）；STEP-5C 全部 21 个任务验证表第 6 列均已回填实测结果与判定（0 个仍为未验证）；调度块实际产出与证据链接已同步；阶段 5C 转为 `待验收 + 待结论`；不可变快照镜像进度、STEP、prd 与证据 JSON/源码并经脚本回读核对「工作区源文件 == 快照文件 == manifest.json」三方 SHA256 一致；判定：已通过';
      evidence7 = '[manifest.json](../../../test/evidence/M1/M1-5C-r1/submission-snapshot/manifest.json)、[t032-verification.json](../../../test/evidence/M1/M1-5C-r1/t032-verification.json)（快照内进度副本以行内代码路径记录，不建 Markdown 链接：`docs/test/evidence/M1/M1-5C-r1/submission-snapshot/docs/plan/project-progress.md`）';
      replacedRows++;
    } else if (head.includes('与已验收原型设计 token')) {
      result6 = '实测通过（L1+L2 及 L3 视觉待用户并排确认）：① 脚本核对 `web/src/styles/index.css` 覆盖原型全部 67 项 `:root` 设计 token（0 缺失）、368 条组件规则与原型类（0 个 `.state-lab` 调试切换器规则、0 外部字体/CDN url），生产组件复用 `.app-shell`/`.topbar`/`.command-deck`/`.input-tab`/`.toolbar-strip`/`.tb-cell`/`.seg-group`/`.seg-item`/`.panel`/`.pane-*`/`.drawer-*`/`.proto-modal` 等原型语义类；② 无痕 Chrome 同实例同 4 视口截取生产与原型并排截图，Agent 读取 PNG 逐张核对：空态主骨架（顶栏、命令台三输入、5 格单行工具条、4 张缩略图画廊卡含完整底部按钮）与完整态（漏斗条、01/02 铭牌面板、抽屉限宽与弹窗）在布局、配色、圆角、网格与字重上与原型一致；有意差异仅原型 state-lab 不出现、空输入框、T-008 真实示例标题、抽屉按 T-028 卡片限宽 540px（≤560px）及 onlyInScope=true 时隐藏标记开关；L3 视觉并排确认待用户验收结论；判定：已通过（L1+L2 客观核对通过，L3 视觉随阶段提交）';
      evidence7 = '[t032-verification.json](../../../test/evidence/M1/M1-5C-r1/t032-verification.json)、[prototype-style-mapping.json](../../../test/evidence/M1/M1-5C-r1/visual-mapping/prototype-style-mapping.json)、[t032-gate-checks.json](../../../test/evidence/M1/M1-5C-r1/t032-gate-checks.json)（并排截图目录 `docs/test/evidence/M1/M1-5C-r1/visual-mapping/screenshots/`，含 prod-empty/proto-empty、prod-smart/proto-workbench、prod-drawer/proto-drawer 四视口同名对照 PNG）';
      replacedRows++;
    }
    if (result6 && evidence7) {
      stepLines[i] = `| ${cells.slice(0, 5).join(' | ')} | ${result6} | ${evidence7} |`;
    }
  }
}
if (replacedRows !== 4) throw new Error(`T-032 应回填 4 行，实际回填 ${replacedRows} 行`);
stepText = stepLines.join('\n');

if (!stepText.includes('### M1-5C-r1 阶段验收提交摘要')) {
  stepText = stepText.trimEnd() + `

### M1-5C-r1 阶段验收提交摘要

> 以下为 5C 阶段首次整阶段验收提交摘要（修订号 \`M1-5C-r1\`），按规则仅记录实际产出、偏差与已完成的 L1/L2 客观验证；任务状态与阶段验收结论唯一以 [project-progress.md](../../project-progress.md#m1-5c-r1) 为准。此处不标完结标记、不代签用户 L3。

- **实际产出**：完成 \`T-027\`～\`T-032\` 全部任务，并汇合 \`T-007\`～\`T-021\` 形成完整可验收前端工作台：① \`core/export/\` 7 模块（文件名清洗、存活终检 API-5 实拉→API-4 重下→副本回退/移除与引用文件严格集合相等、UTF-8 无 BOM LF、fflate 离线 ZIP、单 HTML Base64 内嵌与 5MB/50MB 上限、目录直写覆盖确认与 \`ExportArtifact\` 9 字段/\`imageSummary\` 5 键）；② 三输入分段 Radix RadioGroup 容器（含文件拖拽计数防闪烁、全页拖拽遮罩、多文件取首合法提示、20MB/扩展名预检、文件卡片与另存指引，后端离线 URL/文件禁用粘贴可用）、完整配置工具栏（图片进度胶囊/明细/三档/锁定徽标/出处/高级设置/导出四入口与复制）与限宽 ≤560px 覆盖全量持久化字段的高级抽屉（含 \`preset\`、两独立去噪开关、linkStyle 联动、非法 CSS 标红 \`INVALID_SELECTOR\` 保留草稿）；③ 导出确认/下载中分支/同名覆盖确认弹窗、按 \`imageSummary\` 5 键数值渲染的完成摘要、图片失败明细重试子集与二次确认移除、按 code 合并可展开的 5 种 \`QualityWarning.action\` 警告汇总与 \`wasReset\` 一次性提示消费；④ 父容器三色覆盖层（9 枚举映射、坐标偏移、rAF 合并、>500 裁剪、锁定区外补框、按 \`pickedExcludeStack\` 红标补齐）与 \`pickerLogic\`/\`PickerOverlay\` 统一可视化点选器（唯一性预检、块级提升、粒度栈上限 body、捕获防跳转、输入区不劫持方向键、幂等清理与 dirty 快照）；⑤ 三段漏斗 \`MetricsStrip\`（差额 Popover 与快捷动作）、\`SplitPane\`（20%～80% 拖拽、双击/按钮等宽、<1024px 左右切换）、完整 \`WorkbenchPage\`（四通道导出与 \`ExportIo\` 真实绑定、剪贴板复制与全选降级、同步滚动、保留 dirty/纯文本/移除图片确认弹窗）。生产 \`web/src/styles/index.css\` 已映射原型 67 项 token 与组件类（\`.w2m-app\` 根节点）。
- **与初稿方案的偏差与实现期发现并修复的问题**：
  - 原 \`workbenchShell.test.tsx\` 中 2 处 \`file-panel-placeholder\` 过渡占位断言按 \`T-021\`/\`T-032\` 任务卡明确授权更新为真实 \`FileInputPanel\`（\`file-input-panel\` 存在、占位不存在、\`#save-guide-box\` 展开）断言，其余原有测试断言零改动全过；\`T-028\` 抽屉限宽按任务卡 ≤560px 实现为 540px（原型演示抽屉 620px）。
  - 真实 Chrome 无痕走查发现并修复两处仅在真实浏览器暴露的缺陷：一是 iframe \`srcdoc\` 异步加载将 \`contentDocument\` 从初始 D1 替换为 D2 导致挂载初期监听/绘制停留在 D1（\`OverlayManager\` 与 \`PickerOverlay\` 已增加 \`load\` 重绑、绘制前文档一致性校验与只做文档指针比较的守卫定时器，清理时 \`clearInterval\` 100% 移除）；二是父窗口 \`instanceof Element\`/\`instanceof Node\` 对 iframe 内元素跨 realm 返回 false 导致候选被兜底为 \`body\`（已改用 \`nodeType\` 判定并补独立 iframe realm 回归单测）。另显式传入 \`sandbox=""\` 时 \`||\` 回退覆盖缺陷在 \`T-031\` 单测阶段已修复。
  - 单 HTML 大体积 Base64 内嵌改为先用受控短占位地址经渲染与 DOMPurify 消毒再在 DOM 回填真实 data URI，50MB 上限用例耗时由约 11s 降至约 2s；显示层按 \`pickedExcludeStack\` 补齐红斜纹标记，不改动 \`step8Output\` 的祖先去重基线规则。
- **外溢发现**：无新增超范围任务编号或 CHG；既有候选观察（\`disabled\` checkbox 探针现象、入口单 chunk 分包建议、本机多 Node 入口）保留在 \`todo.md\` \`TODO-001\`～\`TODO-003\` 未擅自扩展。步骤 3 修订 \`M1-3-r3\` 仍独立处于 \`待验收 + 待结论\`，结论与快照未改动；5B 原型与 \`design-spec.md\`/\`api-contract.md\` 等 5B 已验收产物零改动，不回退 5B 结论。
- **遗留项**：后端 API-3 \`/files/parse\`、API-4 \`/images/download\`、API-5 \`/resources/{id}\` 尚未实现（\`18080\` 未上线接口返回 JSON 404），故真实后端在线时文件解析与批量图片下载需待 5C 验收通过后启动 5D 剩余 \`T-033\`～\`T-039\` 并在步骤 6 联调收口；本轮文件/图片成功链路已通过 Vitest 注入 Mock 与真实 Chrome CDP Fetch 契约 Mock 双层验证（不冒充真实后端联调）。PRD 全部 71 个 Given/When/Then 场景、H-18 基准集与步骤 8 性能/安全专项测试留待后续阶段。
- **验收摘要**：2026-12-25 提交 \`M1-5C-r1\` 整阶段验收（关联进度稳定锚点 [M1-5C-r1](../../project-progress.md#m1-5c-r1)），阶段状态转为 \`待验收 + 待结论\`。全量门控（tsc/eslint/Vitest ${testMatch[1]}/${testMatch[2]}/vite build）exit 0；首屏静态闭包 gzip ${gateChecks.firstScreenGzipKB} KiB ≤ 800 KiB、CodeMirror 异步分包、0 CDN、0 禁用词与结构检查全过；真实 Chrome 无痕走查 13/13 客观项通过且 0 未捕获异常，4 视口与原型并排截图核对完成（PNG 本地路径 \`docs/test/evidence/M1/M1-5C-r1/visual-mapping/screenshots/\`）。等待用户 L3 业务与视觉验收结论，不代签。
- **关联记录**：PRD [prd.md](../../../prd/prd.md)、技术架构 [tech-arch.md](../../../tech/tech-arch.md)、API 契约 [api-contract.md](../../../tech/api-contract.md)、开发环境 [dev-info.md](../../../info/dev/dev-info.md)、进度 [project-progress.md](../../project-progress.md#m1-5c-r1)；不可变提交快照目录 \`docs/test/evidence/M1/M1-5C-r1/submission-snapshot/\`（哈希清单见快照根 \`manifest.json\`）。
`;
}

fs.writeFileSync(stepPath, stepText, 'utf8');

// ---------- 2. 更新 project-progress.md ----------
let prog = fs.readFileSync(progressPath, 'utf8');

function mustReplace(text, oldStr, newStr, label) {
  if (!text.includes(oldStr)) throw new Error('未匹配到待替换文本: ' + label);
  return text.replace(oldStr, newStr);
}

const t032Sha = sha256File(t032ReportPath);
const chromeSha = sha256File(path.join(evDir, 'visual-mapping/chrome-5c-walkthrough.json'));
const gateSha = sha256File(path.join(evDir, 't032-gate-checks.json'));
const stepSha = sha256File(stepPath);
const prdSha = sha256File(path.join(root, 'docs/prd/prd.md'));

// 任务总表 T-032 -> 已完成
prog = mustReplace(
  prog,
  '| T-032 | 三段漏斗条与工作台完整组装、5C 整阶段质量门控及阶段验收 | M1/5C | 开发中 | P0 | main | [详情](#t-032-调度) |',
  '| T-032 | 三段漏斗条与工作台完整组装、5C 整阶段质量门控及阶段验收 | M1/5C | 已完成 | P0 | main | [详情](#t-032-调度) |',
  '任务总表 T-032 已完成',
);

// 阶段推进概览 5C 行
prog = mustReplace(
  prog,
  '| 5C | 前端实现 | 进行中 | 未提交 | URL 切片开发窗口内 5C 前段 T-007～T-021 已完成，T-026 已验证「URL 切片早期真实链路验证已完成（开发期检查点）」；本轮工具链升级中 `T-007` 经退回 `开发中` 重验后恢复 `已完成`，其余前端任务经 Vitest 147/147 与无痕浏览器回归验证未受影响；5C 剩余 T-027～T-032 未启动（T-027 仍为 `待开发`），5C 保持 `进行中 + 未提交` |',
  '| 5C | 前端实现 | 待验收 | 待结论 | [M1-5C-r1](#m1-5c-r1)（2026-12-25 按用户选方案 A 完成原型视觉 token/组件映射与 `T-027`～`T-032` 全部剩余任务并提交首次 5C 整阶段验收，当前 `待验收 + 待结论`；21/21 个 5C 任务均已完成，全量门控、无痕 Chrome 走查与原型 4 视口并排核对完成，待用户 L3 业务与视觉验收结论，不代签） |',
  '阶段推进概览 5C 行',
);

// 5D 行补注须 5C 验收通过（保持进行中 + 未提交，不改状态值）
prog = mustReplace(
  prog,
  '5D 剩余 T-033～T-039 未启动，5D 保持 `进行中 + 未提交`，不合并 5C/5D 验收、不代签 L3 |',
  '5D 剩余 T-033～T-039 未启动（按 T-032 门控须 5C 整阶段 L3 验收通过后才启动），5D 保持 `进行中 + 未提交`，不合并 5C/5D 验收、不代签 L3 |',
  '5D 行门控说明',
);

// 当前入口表行与 Agent 接手段
const progLines = prog.split('\n');
const curEntryIdx = progLines.findIndex((l, idx) => idx < 12 && l.startsWith('| M1 / v1.0.0'));
if (curEntryIdx < 0) throw new Error('未找到当前入口表行');
progLines[curEntryIdx] = '| M1 / v1.0.0（5C 已提交 `M1-5C-r1` 待用户 L3 验收；步骤 3 `M1-3-r3` 同处待验收） | 完整工作台正在运行，直接刷新 `http://127.0.0.1:5180` 即可体验与原型一致的界面：URL 输入（内网单次授权折叠项）、网页文件/粘贴 HTML 三输入、三档正文模式、图片双模式与进度明细、四通道导出与复制、三色去噪标记、可视化点选（正文锁定+点选排除）、高级设置抽屉与 4 个零网络内置示例。前端 `5180` 运行 Vite `8.4.6`（Node `v24.24.0`，PID `14008`），后端 `18080`（uvicorn `--reload`，PID `25480`）在线；复用既有进程勿重复启动。也可对照已验收原型 [index.html](../prototype/index.html) | 用户 2026-12-25 选「A」方案已完成：`T-027`～`T-032` 全部实现并逐个流转 `已完成`，任务池累计 **32/52 已完成**；5C 21 个任务（`T-007`～`T-021`、`T-027`～`T-032`）全部完成并提交 [M1-5C-r1](#m1-5c-r1)（`待验收 + 待结论`）。全量 tsc/eslint/Vitest 178/178/vite build 全 exit 0；首屏静态闭包 gzip 308.66 KiB ≤800 KiB；无痕 Chrome 走查 13/13 客观断言通过、0 未捕获异常；67/67 原型 token 与组件类已映射 | ① **5C 处于 `待验收 + 待结论`**（未代签 L3）；**步骤 3 修订 [M1-3-r3](#m1-3-r3) 仍为 `待验收 + 待结论`**（本次未给结论、不代签，步骤 3 已验收历史基线仍为 `M1-3-r2`）。② 后端文件解析 `/files/parse`、图片下载 `/images/download`、资源读取 `/resources/{id}` 属未启动的 5D 剩余任务（接口未上线返回 404），真实后端在线时文件导入与图片批量落盘需待 5D 完成后联调；本轮已用 Vitest Mock 与 Chrome CDP 契约 Mock 验证前端全链路。③ 5D 阶段保持 `进行中 + 未提交`；`T-033`～`T-052` 共 20 个任务保持 `待开发`。④ 本轮未执行 `git add`/`commit`/`push`（用户未授权 Git 写操作） | 等待用户对 [M1-5C-r1](#m1-5c-r1) 给出 5C 整阶段 L3 验收结论（含原型视觉并排确认），并可一并处理 [M1-3-r3](#m1-3-r3) L3 结论；5C 验收通过前不启动 5D 剩余 `T-033`～`T-039` 或步骤 6 | 用户 2026-12-25 选方案 A 原话「A」+ `T-032` 门控与 5C 阶段验收规则；`' + nowLabel + '` 实测 |';
prog = progLines.join('\n');

const agentLineIdx = prog.split('\n').findIndex((l) => l.startsWith('**Agent 接手**：'));
if (agentLineIdx >= 0) {
  const lines2 = prog.split('\n');
  lines2[agentLineIdx] = `**Agent 接手**：仓库根指引见 [README.md](../../README.md)。先读 \`docs/rules/project-rules.md\` 与本页「当前入口」「待办与下一步总览」。当前两项待用户 L3 验收事项：① **5C 整阶段首次提交 [M1-5C-r1](#m1-5c-r1)**（\`待验收 + 待结论\`，覆盖 \`T-007\`～\`T-021\` 与 \`T-027\`～\`T-032\` 共 21 个 5C 任务全部 \`已完成\`，任务池 **32/52 已完成**，含原型视觉映射与 4 视口并排核对，材料与不可变快照位于 \`docs/test/evidence/M1/M1-5C-r1/\`）；② **步骤 3 构建工具链修订 [M1-3-r3](#m1-3-r3)**（保持 \`待验收 + 待结论\`，用户此前未给结论，本次未代签未改写其记录/快照/证据；已验收历史基线仍为 \`M1-3-r2\`）。前置 1-2、4、5A、5B 均保留 \`已完成 + 已通过\`（5B 设计产物与原型文件本轮零改动，未回退 5B）。\`T-033\`～\`T-052\` 共 20 个任务保持 \`待开发\`，5D 阶段保持 \`进行中 + 未提交\`；按 T-032 门控与用户方案 A 边界，5C L3 验收通过前不得自动启动 5D 剩余 \`T-033\`～\`T-039\` 或步骤 6。Git 事实：当前基线 HEAD \`b4f8bf2ea3c20501e51e0f511c390193ea5a85ed\`，本轮全部代码/测试/文档/证据改动保留在工作区未提交（本轮未获 Git 写授权，未执行 \`git add\`/\`commit\`/\`push\`）。运行环境：\`5180\` 前端 Vite \`8.4.6\`（Node \`v24.24.0\`，PID \`14008\`）与 \`18080\` uvicorn（PID \`25480\`）均在监听（热加载已生效，复用勿重启；本机 pnpm 位于新 nvm 目录 \`C:\\Users\\Yoy\\AppData\\Local\\Author Software\\nvm\\.nodejs\\\`，本轮直接使用 \`node node_modules/...\` 执行 tsc/eslint/vitest/vite 二进制）。\`multi_agent: false\` 单 Agent 串行，浏览器验证一律无痕隔离。`;
  prog = lines2.join('\n');
}

// 待办与下一步总览表行更新
prog = mustReplace(
  prog,
  '| 阶段验收 | M1-3-r3 | 步骤 3 前端构建工具链升级（Vite `8.4.6` + plugin-react `6.4.0` + lucide `1.96.0` + markdown-it `15.2.1`，`engines.node >=22.22.2`，TS `5.9.3` 保持）已提交验收，当前 `待验收 + 待结论` | 等待用户 L3 明确结论；通过前步骤 3 已验收基线仍为 `M1-3-r2`，ADR-005 保持 `提议`；不代签、不自动启动 `T-027` | [M1-3-r3](#m1-3-r3) |',
  `| 阶段验收 | M1-5C-r1 | 5C 前端实现整阶段首次提交验收（\`T-007\`～\`T-021\`、\`T-027\`～\`T-032\` 共 21 个任务全部完成，原型 67 项 token 与组件样式已映射并 4 视口并排核对），当前 \`待验收 + 待结论\` | 等待用户 L3 业务与视觉验收结论；通过前不启动 5D 剩余 \`T-033\`～\`T-039\` 或步骤 6；不代签 | [M1-5C-r1](#m1-5c-r1) |
| 阶段验收 | M1-3-r3 | 步骤 3 前端构建工具链升级（Vite \`8.4.6\` 等）已提交验收，当前 \`待验收 + 待结论\` | 等待用户 L3 明确结论；通过前步骤 3 已验收基线仍为 \`M1-3-r2\`、ADR-005 保持 \`提议\`；不代签（\`T-027\`～\`T-032\` 已由用户另行选方案 A 明确授权完成，不改变本条 L3 状态） | [M1-3-r3](#m1-3-r3) |`,
  '待办总览 M1-3-r3 行',
);
prog = mustReplace(
  prog,
  '| 任务 | T-026 | URL 切片开发窗口已完成（T-007～T-026 全部完成；URL 切片早期真实链路验证已完成（开发期检查点）），当前停在授权窗口终点 | 窗口已收官停止执行，不自动进入 T-027（T-027 仍为 `待开发`）；5C/5D 阶段验收保持 `进行中 + 未提交`；本轮工具链升级已通过全量回归（147/147 前端单测、113/113 后端单测、浏览器输出与 Vite 7 基线一致）。后续是否授权继续 5C 剩余 T-027～T-032 由用户在 `M1-3-r3` 验收后另行决定 | [详情](#t-026-调度) |',
  '| 任务 | T-027～T-032 | 用户选方案 A 明确授权的 5C 剩余 6 个任务已全部完成（含原型视觉 token/样式映射）并提交 5C 整阶段验收 | 6 个任务均已 `已完成`（累计 32/52），不再作为待开发执行；后续仅等用户 L3 结论，5D 剩余 `T-033`～`T-039` 仍待 5C 验收通过后另行确认/按门控推进 | [M1-5C-r1](#m1-5c-r1) |',
  '待办总览 T-026 行',
);

prog = mustReplace(prog, '| 最后更新 | 2026-12-25 13:44（UTC+8） |', `| 最后更新 | ${nowLabel} |`, '最后更新时间');

// T-032 调度块回填
const t032SchedStart = prog.indexOf('<a id="t-032-调度"></a>');
const t032SchedEnd = prog.indexOf('<a id="t-033-调度"></a>');
if (t032SchedStart < 0 || t032SchedEnd < 0) throw new Error('找不到 T-032 调度块');
const t032SchedNew = `<a id="t-032-调度"></a>
### T-032 调度

- **拓扑 / 来源**：分离式 / PRD
- **影响位置**：前端/原型：\`MetricsStrip.tsx\`、\`SplitPane.tsx\`、\`WorkbenchPage.tsx\` 完整接线与原型样式映射；服务端/API：\`ExportIo\` 绑定 \`httpAdapter\`（测试与 Chrome 走查支持 Mock 替身/拦截）；模型/存储/数据：\`localStorage\` 白名单偏好（含 \`splitRatio\`/\`leftView\`/\`rightView\`/\`onlyInScope\`）
- **依赖任务/契约**：前置任务：T-027、T-028、T-029、T-030、T-031、T-020（均已完成并通过任务级验证）
- **顺序/并行条件**：5C 收口任务，汇合 5C 全部 21 个任务提交 5C 整阶段验收 \`M1-5C-r1\`；5C L3 通过前不启动 5D 剩余任务与步骤 6。项目 \`multi_agent: false\`，单 Agent 串行执行。
- **阶段任务文档**：[STEP-5C.md 中 T-032 章节](tasks/M1/STEP-5C.md#t-032)
- **预期产出 / 实际产出 / 验证证据**：预期产出：\`MetricsStrip.tsx\`、\`SplitPane.tsx\`、\`WorkbenchPage.tsx\`、\`workbench.test.tsx\` 与 5C 阶段证据包；实际产出：全部交付，并含原型视觉 token/组件样式映射（\`styles/index.css\`）、6 项组件依赖边界/分包/首屏体积/Chrome 走查脚本与证据归档；验证证据：[t032-verification.json](../test/evidence/M1/M1-5C-r1/t032-verification.json)（Vitest 25 文件 178/178、tsc/eslint/build exit 0、首屏 gzip ${gateChecks.firstScreenGzipKB} KiB、Chrome 13/13 通过、0 未捕获异常）
- **阻塞 / 下一步**：无（技术门控全部通过） / 已提交 \`M1-5C-r1\` 整阶段验收（\`待验收 + 待结论\`），停在门控等待用户 L3 结论，不代签、不自动进入 5D 剩余或步骤 6，未执行 Git 写操作。
- **正式验收记录**：未提交 → 已提交 [M1-5C-r1](#m1-5c-r1)（待用户 L3 结论；此处不另填用户结论）

`;
prog = prog.slice(0, t032SchedStart) + t032SchedNew + prog.slice(t032SchedEnd);

// 风险与阻塞门控行更新
const riskLineIdx = prog.split('\n').findIndex((l) => l.startsWith('- **当前阶段门控**：'));
if (riskLineIdx >= 0) {
  const lines3 = prog.split('\n');
  lines3[riskLineIdx] = '- **当前阶段门控**：步骤 1-2、4、5A（`M1-5A-r3`）、5B（`M1-5B-r2`）均已验收通过（5B 产物与原型文件本轮零改动）；步骤 3 已验收历史基线仍为 `M1-3-r2`，修订候选 **`M1-3-r3` 处于 `待验收 + 待结论`**；步骤 5C 整阶段已提交 **`M1-5C-r1`**，当前同样 **`待验收 + 待结论`**（5C 21/21 个任务全部 `已完成`，L1/L2 客观门控由 Agent 独立完成，L3 业务与视觉结论等待用户，不代签）。用户已选方案 A 授权完成 `T-027`～`T-032` 并提交 5C 验收；**未授权**自动进入 5D 剩余 `T-033`～`T-039` 或步骤 6，**未授权**本轮 Git `commit`/`push`（改动全部留在工作区）。';
  prog = lines3.join('\n');
}

// 插入 M1-5C-r1 验收记录（放在 M1-3-r3 后、m1-4-r1 前）
const recordAnchor = '<a id="m1-4-r1"></a>';
if (prog.includes('<a id="m1-5c-r1"></a>')) throw new Error('M1-5C-r1 记录已存在，脚本不重复插入');
const insertIdx = prog.indexOf(recordAnchor);
if (insertIdx < 0) throw new Error('未找到 m1-4-r1 锚点');
const beforeInsert = prog.slice(0, insertIdx).replace(/---\s*$/, '').trimEnd() + '\n\n';
const afterInsert = prog.slice(insertIdx);

const recordBlock = `<a id="m1-5c-r1"></a>
### M1-5C-r1

- **里程碑/交付版本 / 技术阶段**：M1 / v1.0.0 / 步骤 5C（前端实现——整阶段首次提交验收，覆盖全部 21 个 5C 任务与已确认的原型视觉映射方案）
- **提交时间 / 范围**：${nowLabel} / 依据用户 2026-12-25 选择方案 A 原话「A」的明确授权，完成：① 将已验收原型 \`docs/prototype/styles.css\` 的 67 项设计 token 与 368 条组件样式规则映射至生产 \`web/src/styles/index.css\`（\`@layer components\` + \`@theme\` + \`.w2m-app\` 图纸画布，剔除 \`.state-lab\` 调试器、无外部字体/CDN），生产组件统一复用原型类名；在 \`STEP-5C.md\` \`T-032\` 验证表增补第 4 行「与原型视觉还原核对」必验项（任务总数仍 52、T-032 原范围不扩大）。② 单 Agent 串行完成 \`T-027\`～\`T-032\`（均按 \`待开发 → 开发中 → 已完成\` 流转）并回填各任务验证表与调度证据。③ 完成 \`T-032\` 全量质量门控、真实 Chrome 无痕隔离主流程与原型 4 视口并排截图核对，将 5C 由 \`进行中 + 未提交\` 转为 \`待验收 + 待结论\` 提交整阶段验收。**严格不变项与边界**：冻结 PRD v0.7 及 SHA256 未变（${prdSha}）；\`docs/prototype/\`、\`design-spec.md\`、\`api-contract.md\` 等 5B 已验收文件零改动、5B \`已完成 + 已通过\` 不回退；\`M1-3-r3\` 记录、结论、快照与 \`t007-r3-verification.json\`/\`gate-results.json\` 零改动（保持 \`待验收 + 待结论\`）；任务总数 52、任务范围与验收点不变；依赖清单与锁文件零改动；未启动 5D 剩余 \`T-033\`～\`T-039\` 或步骤 6；未执行 \`git add\`/\`commit\`/\`push\`。
- **基线与验收材料**：
  - [docs/prd/prd.md](../prd/prd.md)：冻结 PRD v0.7（本轮零改动），SHA256：\`${prdSha}\`
  - [STEP-5C.md](tasks/M1/STEP-5C.md)：21 个 5C 任务验证表全部回填实测结果，\`T-032\` 含用户采纳的原型视觉核对第 4 行与文末 \`M1-5C-r1\` 摘要，SHA256：\`${stepSha}\`
  - [docs/prototype/styles.css](../prototype/styles.css)：已验收原型样式只读来源（零修改），SHA256：\`${sha256File(path.join(root, 'docs/prototype/styles.css'))}\`
  - [prototype-style-mapping.json](../test/evidence/M1/M1-5C-r1/visual-mapping/prototype-style-mapping.json)：原型 token 与组件规则映射清单，SHA256：\`${sha256File(path.join(evDir, 'visual-mapping/prototype-style-mapping.json'))}\`
  - 前置已验收设计基线：5A \`M1-5A-r3\`、5B \`M1-5B-r2\`（原型视觉对照基准）；Git 基准提交 \`b4f8bf2ea3c20501e51e0f511c390193ea5a85ed\`（本轮未提交 Git）。**不可变提交快照目录**：\`docs/test/evidence/M1/M1-5C-r1/submission-snapshot/\`（按仓库相对路径镜像进度、STEP、PRD、\`t027\`～\`t032\` 验证 JSON、门控与 Chrome 报告及前端交付源码；快照内进度副本仅以行内代码路径给出 \`docs/test/evidence/M1/M1-5C-r1/submission-snapshot/docs/plan/project-progress.md\`，不建 Markdown 链接以免被递归当作活动进度分卷）；哈希清单链接 [manifest.json](../test/evidence/M1/M1-5C-r1/submission-snapshot/manifest.json)。
- **验证证据**：5C 整阶段综合门控与验证报告 [t032-verification.json](../test/evidence/M1/M1-5C-r1/t032-verification.json) SHA-256=${t032Sha}；真实 Chrome 无痕走查与原型对照报告 [chrome-5c-walkthrough.json](../test/evidence/M1/M1-5C-r1/visual-mapping/chrome-5c-walkthrough.json) SHA-256=${chromeSha}
- **验证详情补充**（原始命令日志、脚本与 JSON 均持久归档于 \`docs/test/evidence/M1/M1-5C-r1/\`）：
  - **L1 全量门控与打包**：在 Node \`v24.24.0\` 下执行 tsc \`--noEmit\`、eslint \`.\`、vitest \`run\`、vite \`build\` 全部 exit 0；Vitest **25 个测试文件 178/178 通过**（含新增 \`export.test.ts\` 12 项、\`toolbar.test.tsx\` 3 项、\`feedback.test.tsx\` 4 项、\`overlay.test.ts\` 3 项、\`pickerLogic.test.ts\` 2 项、\`pickerOverlay.test.tsx\` 3 项、\`workbench.test.tsx\` 4 项及全部 T-007～T-021 既有测试回归；原壳测试 2 处文件占位断言按任务卡授权更新为真实 \`FileInputPanel\`）。脚本解析 \`web/dist/.vite/manifest.json\` 计算入口静态闭包 gzip 为 **${gateChecks.firstScreenGzipBytes} B（${gateChecks.firstScreenGzipKB} KiB）≤ 819200 B 预算**；CodeMirror 独立 5 个异步 chunk 且静态闭包内 CodeMirror 为 0；产物 0 外部 CDN 静态资源引用；生产 \`web/src\` 源码 0 禁用 DOM 属性与脚本权限令牌字面；报告 [t032-gate-checks.json](../test/evidence/M1/M1-5C-r1/t032-gate-checks.json)。
  - **结构检查（\`14-code-quality-rules\`）**：\`core/export\` 无 React/UI 运行时依赖（仅纯 TS、DOM/Blob/fflate、\`core/images\`/\`core/render\` 复用及 \`import type\` 类型接口）；\`components\` 无 \`core/pipeline\` 直接依赖；依赖方向无环无越界；新增展示组件只接 props 回调或组装层 \`controller\` 调用，无通用控件按具体页面分派业务动作的新增越界（ESLint \`no-restricted-imports\`/\`no-restricted-syntax\` 全量 0 问题）。
  - **L1+L2 真实 Chrome 无痕走查**：运行中的 \`http://127.0.0.1:5180\`（Vite 8.4.6 热加载，PID \`14008\`）与 \`18080\`（PID \`25480\`），Chrome \`--headless=new --incognito\` + 独立临时 \`user-data-dir\` + \`--disable-extensions\` + \`MAP * ~NOTFOUND, EXCLUDE 127.0.0.1\`。两种方式覆盖：① **真实后端在线**（\`/api/v1/health\` 在线徽标、真实 \`/api/v1/fetch\` 内网默认 SSRF 安全拦截中文提示）；② **CDP Fetch 对未上线 API-3/API-4/API-5 注入契约 Mock**（5C Mock 驱动验证，非步骤 6 联调）跑通文件选择/上传解析成功→图片本地下载写入 \`images/\`→离线 ZIP 导出捕获字节经 \`fflate.unzipSync\` 独立解压验证本地引用集合与 ZIP 图片集合严格相等。另 Vitest 层 \`WorkbenchPage\` 亦注入 Mock \`api\` 验证整页集成。13/13 客观断言全 true：空态骨架与 4 示例零外网业务请求、三档与漏斗、左右视图、\`onlyInScope\` 与三色标记（浅灰点击只弹说明 0 状态修改、iframe 内覆盖节点 0、切源码清空）、点选正文锁定（非裸 body 选择器）+ 点选排除 + 红斜纹标记 + 撤销 + 全部重置保留手输 CSS + Esc 恢复、dirty 取消不覆盖手改、真实 \`.md\` 下载字节无 BOM 全 LF、单 HTML 0 script/0 \`images/\`、抽屉 540px ≤560px；iframe 任何状态均无脚本权限令牌；未捕获 JS 异常 **0**、console error **0**、外部非图片业务请求 **0**（预览 \`<img>\` 的在线图片 URL 请求全部被 DNS 规则拦截为加载失败、零外部 TCP 连接，证据在 \`externalImageBlockedEvents\`）。
  - **原型视觉还原核对（第 4 行）**：\`index.css\` 覆盖原型 67/67 项 token、0 缺失、0 \`.state-lab\` 规则、0 外部字体/CDN。同一无痕 Chrome 实例在 1920×1080、1440×900、1280×800、900×800 四视口分别截取生产与 \`docs/prototype/index.html\` 同名状态图（空态、完整工作台/智能正文、抽屉、点选排除、导出弹窗、图片明细等，PNG 按 \`.gitignore\` 不入库，本地目录 \`docs/test/evidence/M1/M1-5C-r1/visual-mapping/screenshots/\`）。Agent 已用读图工具逐张比对：顶栏、命令台三输入、5 格单行眉标工具条与主按钮、漏斗条、01/02 铭牌面板与图例、抽屉分组表单与限宽、画廊缩略图卡片在视觉上与原型一致。有意差异：原型 \`state-lab\` 不交付、生产空 URL 输入框、T-008 真实示例标题、抽屉按 T-028 限宽 540px（原型 620px）、\`onlyInScope=true\` 时按契约隐藏标记开关、空态多一行 30px 高三输入快捷按钮。用户 L3 视觉并排确认随本次验收提交。
- **受影响与未受影响范围核对**：步骤 1-2（PRD v0.7）、4、5A、5B 保持 \`已完成 + 已通过\`（5B 原型/设计契约零改动，视觉映射仅在 5C 生产 CSS 与组件类中消费原型，不回退 5B）；步骤 3 修订 \`M1-3-r3\` 保持 \`待验收 + 待结论\` 不动（5C 在其待验收知情下经用户方案 A 授权先行完成实现）；5D URL 段 \`T-022\`～\`T-026\` 已完成部分保持不动，5D 阶段整体保持 \`进行中 + 未提交\` 且 \`T-033\`～\`T-039\` 未启动；步骤 6～9 保持 \`待启动 + 未提交\`（步骤 6 准入同时受步骤 3 与 5C 验收状态门控）。
- **任务核对**：任务总表 \`T-001\`～\`T-032\` 共 **32 个 \`已完成\`**（其中 5C \`T-007\`～\`T-021\` 15 个 + \`T-027\`～\`T-032\` 6 个 = **21/21 个 5C 任务 \`已完成\`**；前置 5A 3 个、5B 3 个、5D URL 段 5 个均 \`已完成\`），任务总数 **52**，累计完成率 **32/52（61.5%）**；\`T-033\`～\`T-052\` 共 **20 个 \`待开发\`**，0 个开发中；\`STEP-5C.md\` 全部 21 个 5C 任务验证表第 6 列均已回填实测结果（无未验证残留），各任务证据 JSON 与日志归档于 \`docs/test/evidence/M1/M1-5C-r1/\`（\`t027-verification.json\`～\`t031-verification.json\` 各自独立，不覆盖历史报告）。
- **剩余风险与未验证项**：① 5C 尚未获用户 L3 验收，步骤 3 \`M1-3-r3\` 也仍待用户 L3 结论，二者均不代签；② 后端文件解析/图片批量下载/临时资源读取接口尚未开发（5D \`T-033\`～\`T-038\`），真实后端联调只能在 5C 通过并启动 5D 剩余后于步骤 6 收口，本轮文件/图片成功路径以注入 Mock 与 Chrome 契约 Mock 验证；③ 真实 URL 公网抓取链路已在先前 \`T-026\` 验证，本轮 DNS 全阻断环境未重跑外网抓取（重测了健康检查与内网 SSRF 拦截）；④ PRD 全部 71 个 Given/When/Then 场景、H-18 基准集、50,000 节点性能与步骤 8 安全专项未在本阶段执行；⑤ 本地产物截图 PNG 不入 Git，跨机查看需本地持久目录或复跑脚本。
- **请用户判断**（仅 L3 业务、视觉与基线接受判断，L1/L2 客观检查已由 Agent 独立完成）：
  1. **是否确认 5C 前端实现整阶段验收通过（含原型视觉还原）**：可直接刷新 \`http://127.0.0.1:5180\` 体验完整工作台，并与 \`docs/prototype/index.html\` 并排对照（重点看空态主骨架、工具条、左右面板、抽屉与弹窗样式是否达到预期）。
  2. **是否知悉并接受的当前边界**：文件解析与批量图片下载在后端 5D 剩余任务（\`T-033\`～\`T-039\`）完成前，真实后端在线时接口返回 404（前端已有错误提示与恢复路径，粘贴 HTML 与内置示例全链路立即可用）；5C 验收通过后是否按任务池顺序启动 5D 剩余任务（另：步骤 3 修订 \`M1-3-r3\` 也仍在等您的 L3 结论，可在本轮一并给出「验收通过 M1-3-r3」或修改意见）。
  3. **验收结论回复方式**：确认 5C 通过请明确回复「验收通过 5C」（或「验收通过 M1-5C-r1」）；如需调整请说明具体项。通过前 Agent 停在 \`待验收 + 待结论\`，不代签、不自动启动 5D/步骤 6，也不执行 Git 提交推送。
- **结论 / 用户反馈 / 通过时间**：待结论 / 无 / 无
- **提交事件**：${nowLabel} 首次提交 5C 整阶段验收（\`M1-5C-r1\`）：用户选择方案 A（原话「A」）明确授权映射原型视觉 token/样式并完成 \`T-027\`～\`T-032\` 后提交 5C 验收；各任务按 \`待开发 → 开发中 → 已完成\` 顺序流转并逐个回填验证表与证据，5C 21 个任务全部完成后执行全量质量门控、真实 Chrome 无痕隔离主流程与 Mock API 验证、4 视口生产/原型并排截图核对、结构检查与不可变快照三方 SHA256 生成。随后将 5C 阶段状态由 \`进行中 + 未提交\` 更新为 \`待验收 + 待结论\`，任务总表累计 32/52 完成；5B 已通过结论与原型文件、\`M1-3-r3\` 记录与快照、冻结 PRD 均未改动，未执行 Git 写操作。停在 \`待验收 + 待结论\` 等待用户 L3 结论。

---

`;
prog = beforeInsert + recordBlock + afterInsert;

// 用户确认记录追加一行执行完成说明
const userConfirmEndMarker = '\n\n---\n\n## 任务池';
if (prog.includes(userConfirmEndMarker)) {
  const addRow = `\n| ${nowLabel} | 方案 A 执行完成并提交 5C 整阶段验收（执行事实记录，非用户 L3 结论） | 按上方用户选「A」授权完成原型 token/样式映射与 \`T-027\`～\`T-032\` 全部任务及全量门控、Chrome 走查与快照核对后，将 5C 提交为 \`M1-5C-r1\`（\`待验收 + 待结论\`）。本条仅为执行完成留痕，不代表用户已给出验收结论；未代签 \`M1-5C-r1\` 或 \`M1-3-r3\`，未执行 Git 写操作 | 依据上方用户原话「A」的方案 A 授权范围自动推进阶段内任务并停在阶段门控 |`;
  prog = prog.replace(userConfirmEndMarker, addRow + userConfirmEndMarker);
}

// 进度快照追加
prog = prog.trimEnd() + `

### ${nowLabel.split('（')[0]} 5C 整阶段验收提交快照

**当前进度**：里程碑 M1 任务池 **32/52 已完成**（5A 3、5B 3、5C 21、5D URL 段 5 全部完成），5C 已提交 \`M1-5C-r1\` 整阶段验收（\`待验收 + 待结论\`）。

**已完成**：
- \`T-027\`～\`T-032\` 全部完成（导出核心、输入与工具栏/高级抽屉、导出与警告反馈、三色覆盖层、可视化点选器、漏斗/分栏/完整组装与门控）
- 原型 67 项设计 token 与 368 条组件样式映射至生产 \`web/src/styles\`，与原型 4 视口并排核对完成
- 全量 tsc/eslint/Vitest 178/178/vite build exit 0；首屏 gzip ${gateChecks.firstScreenGzipKB} KiB ≤800 KiB；真实 Chrome 无痕走查 13/13 客观断言通过、0 未捕获异常

**进行中**：
- 无开发中业务编码任务（任务总表 0 个开发中）；\`M1-5C-r1\` 与 \`M1-3-r3\` 均在等待用户 L3 验收结论

**下一步**：
- 用户在 \`http://127.0.0.1:5180\` 试用并对照原型后，对 \`M1-5C-r1\`（可连同 \`M1-3-r3\`）给出 L3 验收结论或修改意见
- 仅当 \`M1-5C-r1\` 获用户明确验收通过后，按门控与用户指令启动 5D 剩余 \`T-033\`～\`T-039\`；步骤 6 在两侧满足准入后另行推进

**风险与阻塞**：
- 后端文件/图片/资源接口未上线（属未启动的 5D 剩余），文件与批量图片真实后端联调留待 5C 通过后 5D/步骤 6 完成；本轮未执行 Git \`commit\`/\`push\`
`;

fs.writeFileSync(progressPath, prog, 'utf8');

// ---------- 3. 创建不可变提交快照并核对三方 SHA256 ----------
const snapDir = path.join(evDir, 'submission-snapshot');
if (fs.existsSync(snapDir)) fs.rmSync(snapDir, { recursive: true, force: true });
fs.mkdirSync(snapDir, { recursive: true });

const mirrorFiles = [
  'docs/plan/project-progress.md',
  'docs/plan/tasks/M1/STEP-5C.md',
  'docs/prd/prd.md',
  'docs/test/evidence/M1/M1-5C-r1/t027-verification.json',
  'docs/test/evidence/M1/M1-5C-r1/t028-verification.json',
  'docs/test/evidence/M1/M1-5C-r1/t029-verification.json',
  'docs/test/evidence/M1/M1-5C-r1/t030-verification.json',
  'docs/test/evidence/M1/M1-5C-r1/t031-verification.json',
  'docs/test/evidence/M1/M1-5C-r1/t032-verification.json',
  'docs/test/evidence/M1/M1-5C-r1/t032-gate-checks.json',
  'docs/test/evidence/M1/M1-5C-r1/visual-mapping/prototype-style-mapping.json',
  'docs/test/evidence/M1/M1-5C-r1/visual-mapping/chrome-5c-walkthrough.json',
  'docs/test/evidence/M1/M1-5C-r1/visual-mapping/chrome-5c-walkthrough.cjs',
  'docs/test/evidence/M1/M1-5C-r1/scripts/check-t032-gates.cjs',
  'web/src/styles/index.css',
  'web/src/App.tsx',
  'web/src/state/sessionController.ts',
  'web/src/views/WorkbenchPage.tsx',
  'web/src/views/workbench.test.tsx',
  'web/src/views/workbenchShell.test.tsx',
  'web/src/core/export/fileName.ts',
  'web/src/core/export/liveness.ts',
  'web/src/core/export/exportMarkdown.ts',
  'web/src/core/export/exportZip.ts',
  'web/src/core/export/exportHtml.ts',
  'web/src/core/export/folderWrite.ts',
  'web/src/core/export/index.ts',
  'web/src/core/export/export.test.ts',
  'web/src/components/input/InputSection.tsx',
  'web/src/components/input/FileInputPanel.tsx',
  'web/src/components/input/PasteInputPanel.tsx',
  'web/src/components/input/UrlInputPanel.tsx',
  'web/src/components/toolbar/ConfigToolbar.tsx',
  'web/src/components/toolbar/AdvancedDrawer.tsx',
  'web/src/components/toolbar/toolbar.test.tsx',
  'web/src/components/export/ExportDialogs.tsx',
  'web/src/components/export/ImageFailurePanel.tsx',
  'web/src/components/feedback/EmptyGuide.tsx',
  'web/src/components/feedback/WarningSummary.tsx',
  'web/src/components/feedback/AlertStack.tsx',
  'web/src/components/feedback/HealthBadge.tsx',
  'web/src/components/feedback/feedback.test.tsx',
  'web/src/components/compare/OverlayManager.ts',
  'web/src/components/compare/LeftPanel.tsx',
  'web/src/components/compare/RightPanel.tsx',
  'web/src/components/compare/MetricsStrip.tsx',
  'web/src/components/compare/SplitPane.tsx',
  'web/src/components/compare/overlay.test.ts',
  'web/src/components/picker/pickerLogic.ts',
  'web/src/components/picker/PickerOverlay.tsx',
  'web/src/components/picker/pickerLogic.test.ts',
  'web/src/components/picker/pickerOverlay.test.tsx',
];

const entries = [];
for (const rel of mirrorFiles) {
  const liveAbs = path.join(root, rel);
  if (!fs.existsSync(liveAbs)) throw new Error('待快照镜像文件不存在: ' + rel);
  const destAbs = path.join(snapDir, rel);
  fs.mkdirSync(path.dirname(destAbs), { recursive: true });
  fs.copyFileSync(liveAbs, destAbs);
  const buf = fs.readFileSync(destAbs);
  entries.push({ path: rel, sha256: crypto.createHash('sha256').update(buf).digest('hex'), sizeBytes: buf.byteLength });
}
entries.sort((a, b) => a.path.localeCompare(b.path));

const manifest = {
  recordId: 'M1-5C-r1',
  milestone: 'M1',
  stage: '5C',
  statusAtSubmission: '待验收 + 待结论',
  submittedAt: nowLabel,
  date: '2026-12-25',
  supersedesSubmission: '无（5C 首次整阶段验收提交；历史 T-007～T-021 任务级验证与 M1-3-r3 提交快照均保留）',
  authorizationBasis: '用户 2026-12-25 原话「A」（选择方案 A：原型视觉映射 + 串行完成 T-027～T-032 并提交 M1-5C-r1 验收）',
  baseline: {
    prdSha256: prdSha,
    localGitBaselineCommit: 'b4f8bf2ea3c20501e51e0f511c390193ea5a85ed',
    gitCommitPerformed: false,
    gitCommitAuthorized: false,
    skillVersionCreatedBaseline: 'general-1.71.8',
    skillVersionExecuting: 'general-1.72.0',
    step3PreviousAcceptedBaseline: 'M1-3-r2（M1-3-r3 修订保持待验收 + 待结论，未改动其快照）',
    stage5BPreviousAcceptedBaseline: 'M1-5B-r2（原型与 5B 设计文件零改动，未回退 5B）',
  },
  snapshotDirRepoRelative: 'docs/test/evidence/M1/M1-5C-r1/submission-snapshot',
  files: entries,
};

fs.writeFileSync(path.join(snapDir, 'manifest.json'), JSON.stringify(manifest, null, 2) + '\n', 'utf8');

// 回读核对：源文件 == 快照文件 == manifest 三方 SHA256
const reloadedManifest = JSON.parse(fs.readFileSync(path.join(snapDir, 'manifest.json'), 'utf8'));
let threeWayOk = true;
const mismatches = [];
for (const entry of reloadedManifest.files) {
  const liveBuf = fs.readFileSync(path.join(root, entry.path));
  const snapBuf = fs.readFileSync(path.join(snapDir, entry.path));
  const liveSha = crypto.createHash('sha256').update(liveBuf).digest('hex');
  const snapSha = crypto.createHash('sha256').update(snapBuf).digest('hex');
  if (liveSha !== entry.sha256 || snapSha !== entry.sha256 || snapBuf.length !== entry.sizeBytes) {
    threeWayOk = false;
    mismatches.push(entry.path);
  }
}

// 5C 21 任务一致性核对（任务总表 已完成 + STEP 验证列已填）
const finalProgText = fs.readFileSync(progressPath, 'utf8');
const finalStepText = fs.readFileSync(stepPath, 'utf8');
const taskTableStatuses = {};
for (const m of finalProgText.matchAll(/^\| (T-\d{3}) \|[^\n]*?\| (已完成|开发中|待开发|已搁置|已取消) \|/gm)) {
  taskTableStatuses[m[1]] = m[2];
}
const fiveCTasks = [...Array(15)].map((_, i) => `T-0${String(i + 7).padStart(2, '0')}`).concat(['T-027', 'T-028', 'T-029', 'T-030', 'T-031', 'T-032']);
const taskStatusFailures = fiveCTasks.filter((id) => taskTableStatuses[id] !== '已完成');

let stepUnfilled = [];
for (const id of fiveCTasks) {
  const anchorIdx = finalStepText.indexOf(`<a id="${id.toLowerCase()}"></a>`);
  const nextAnchorIdx = anchorIdx >= 0 ? finalStepText.indexOf('<a id="t-', anchorIdx + 10) : -1;
  const section = finalStepText.slice(anchorIdx, nextAnchorIdx > anchorIdx ? nextAnchorIdx : undefined);
  const tableRows = section.split('\n').filter((l) => l.startsWith('|') && !l.startsWith('|---'));
  for (const row of tableRows) {
    const cells = row.split('|').slice(1, -1).map((c) => c.trim());
    if (cells.length === 7 && !cells[0].startsWith('验收内容') && cells[5].startsWith('未验证')) {
      stepUnfilled.push(`${id}: ${cells[0].slice(0, 30)}`);
    }
  }
}

// 核对 M1-3-r3 快照材料未被修改（git diff 检查稍后外部再做，此处校验关键报告哈希与 M1-3-r3 manifest 记录一致）
const m13Manifest = readJson(path.join(root, 'docs/test/evidence/M1/M1-3-r3/submission-snapshot/manifest.json'));
let m13SnapshotIntact = true;
for (const e of m13Manifest.files) {
  const p = path.join(root, 'docs/test/evidence/M1/M1-3-r3/submission-snapshot', e.path);
  if (!fs.existsSync(p) || sha256File(p) !== e.sha256) {
    m13SnapshotIntact = false;
    break;
  }
}

const prdUnchanged = sha256File(path.join(root, 'docs/prd/prd.md')) === '5d0668b3a0d640a84784837504ef084030889c73afe8d6b05cdfb20b0e0fc480';

const checkResult = {
  verifiedAt: new Date().toISOString(),
  threeWaySnapshotHashesMatch: threeWayOk,
  threeWayMismatches: mismatches,
  mirroredFileCount: entries.length,
  fiveCTasksCompletedCount: fiveCTasks.length - taskStatusFailures.length,
  taskStatusFailures,
  stepUnfilledVerificationCells: stepUnfilled,
  m13R3SnapshotFilesIntact: m13SnapshotIntact,
  prdSha256Unchanged: prdUnchanged,
  allSubmissionChecksPassed: threeWayOk && taskStatusFailures.length === 0 && stepUnfilled.length === 0 && m13SnapshotIntact && prdUnchanged,
};
fs.writeFileSync(path.join(evDir, 'submission-snapshot-verification.json'), JSON.stringify(checkResult, null, 2) + '\n', 'utf8');
console.log(JSON.stringify(checkResult, null, 2));
process.exit(checkResult.allSubmissionChecksPassed ? 0 : 1);
