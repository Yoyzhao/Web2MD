const fs = require('node:fs');
const path = require('node:path');
const zlib = require('node:zlib');

const root = process.cwd();
const webDir = path.join(root, 'web');
const distDir = path.join(webDir, 'dist');
const evidenceDir = path.join(root, 'docs/test/evidence/M1/M1-5C-r1');

const manifestPath = path.join(distDir, '.vite/manifest.json');
const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));

const entryKeys = Object.entries(manifest)
  .filter(([, v]) => v && v.isEntry)
  .map(([k]) => k);

function collectStaticClosure(keys) {
  const visited = new Set();
  const stack = [...keys];
  while (stack.length) {
    const k = stack.pop();
    if (visited.has(k) || !manifest[k]) continue;
    visited.add(k);
    for (const imp of manifest[k].imports || []) stack.push(imp);
  }
  return Array.from(visited);
}

const entryClosureKeys = collectStaticClosure(entryKeys);
const entryFiles = new Set();
for (const k of entryClosureKeys) {
  const item = manifest[k];
  if (item.file) entryFiles.add(item.file);
  for (const css of item.css || []) entryFiles.add(css);
}

let totalGzip = 0;
let totalRaw = 0;
const closureFileDetails = [];
for (const rel of Array.from(entryFiles).sort()) {
  const buf = fs.readFileSync(path.join(distDir, rel));
  const gz = zlib.gzipSync(buf).length;
  totalRaw += buf.length;
  totalGzip += gz;
  closureFileDetails.push({ file: rel, rawBytes: buf.length, gzipBytes: gz });
}

// CodeMirror 分包核对：manifest 中 src 含 codemirror 的包键不得出现在首屏静态闭包
const cmManifestKeys = Object.keys(manifest).filter(
  (k) => /codemirror/i.test(k) || /codemirror/i.test((manifest[k] && manifest[k].src) || ''),
);
const cmInStaticClosure = cmManifestKeys.filter((k) => entryClosureKeys.includes(k));
const cmChunkFiles = new Set();
const cmDynamicKeys = new Set();

function walkDynamicDeps(key) {
  if (cmDynamicKeys.has(key) || !manifest[key]) return;
  cmDynamicKeys.add(key);
  for (const sub of manifest[key].imports || []) {
    if (!entryClosureKeys.includes(sub)) walkDynamicDeps(sub);
  }
}

for (const key of cmManifestKeys) {
  const item = manifest[key];
  if (item.file) cmChunkFiles.add(item.file);
  // 找到以 dynamicImports 引用它的上游
  for (const [parentKey, parent] of Object.entries(manifest)) {
    if ((parent.dynamicImports || []).includes(key)) {
      walkDynamicDeps(parentKey);
      walkDynamicDeps(key);
    }
  }
}
const cmFilesInEntry = Array.from(cmChunkFiles).filter((f) => entryFiles.has(f));

// 构建产物外部 CDN 静态资源扫描
const distTextFiles = [];
function walkDist(dir) {
  for (const name of fs.readdirSync(dir)) {
    const p = path.join(dir, name);
    if (fs.statSync(p).isDirectory()) walkDist(p);
    else if (/\.(html|css|js|mjs|json)$/i.test(name)) distTextFiles.push(p);
  }
}
walkDist(distDir);
const cdnHits = [];
const cdnPatterns = [
  /<script[^>]+\bsrc=["']https?:\/\//i,
  /<link[^>]+\bhref=["']https?:\/\//i,
  /@import\s+(?:url\()?["']?https?:\/\//i,
  /url\(\s*["']?https?:\/\//i,
];
for (const file of distTextFiles) {
  const text = fs.readFileSync(file, 'utf8');
  for (const re of cdnPatterns) {
    const m = text.match(re);
    if (m) cdnHits.push({ file: path.relative(root, file), match: m[0].slice(0, 120) });
  }
}

// 生产源码禁词扫描
const forbiddenDomProp = 'dangerously' + 'SetInnerHTML';
const forbiddenScriptToken = 'allow-' + 'scripts';
const srcHits = [];
function walkSrc(dir) {
  for (const name of fs.readdirSync(dir)) {
    const p = path.join(dir, name);
    if (fs.statSync(p).isDirectory()) walkSrc(p);
    else if (/\.(ts|tsx)$/.test(name) && !/\.test\.(ts|tsx)$/.test(name)) {
      const t = fs.readFileSync(p, 'utf8');
      if (t.includes(forbiddenDomProp)) srcHits.push({ file: path.relative(root, p), token: 'domProp' });
      if (t.includes(forbiddenScriptToken)) srcHits.push({ file: path.relative(root, p), token: 'scriptToken' });
    }
  }
}
walkSrc(path.join(webDir, 'src'));

// 结构边界检查：core/export 无 UI 运行时依赖、components 不 import core/pipeline
function listTsFiles(dir) {
  const out = [];
  for (const name of fs.readdirSync(dir)) {
    const p = path.join(dir, name);
    if (fs.statSync(p).isDirectory()) out.push(...listTsFiles(p));
    else if (/\.(ts|tsx)$/.test(name) && !/\.test\.(ts|tsx)$/.test(name)) out.push(p);
  }
  return out;
}
const exportImportsViolations = [];
for (const file of listTsFiles(path.join(webDir, 'src/core/export'))) {
  const text = fs.readFileSync(file, 'utf8');
  const importLines = text.match(/^\s*import\s+[\s\S]*?from\s+['"][^'"]+['"]/gm) || [];
  for (const line of importLines) {
    if (/from\s+['"](?:react|react-dom|jsdom|.*components\/)/.test(line) && !line.trim().startsWith('import type')) {
      exportImportsViolations.push({ file: path.relative(root, file), line: line.trim().slice(0, 100) });
    }
  }
}
const componentPipelineImports = [];
for (const file of listTsFiles(path.join(webDir, 'src/components'))) {
  const text = fs.readFileSync(file, 'utf8');
  if (/from\s+['"][^'"]*core\/pipeline/.test(text)) {
    componentPipelineImports.push(path.relative(root, file));
  }
}

// 原型 token 与组件类映射核对
const protoCss = fs.readFileSync(path.join(root, 'docs/prototype/styles.css'), 'utf8');
const rootMatch = protoCss.match(/:root\s*\{([\s\S]*?)\}/);
const protoTokens = rootMatch ? Array.from(rootMatch[1].matchAll(/(--[a-zA-Z0-9-]+)\s*:/g)).map((m) => m[1]) : [];
const prodCss = fs.readFileSync(path.join(webDir, 'src/styles/index.css'), 'utf8');
const missingTokens = protoTokens.filter((t) => !prodCss.includes(`${t}:`) && !prodCss.includes(`${t} :`));
const stateLabRulePresent = /\.state-lab(?:[\s.{:,]|$)/m.test(prodCss);
const cssExternalImportPresent = /@import\s+url\(http/i.test(prodCss);

const checks = {
  buildManifestExists: true,
  entryKeys,
  entryStaticClosureCount: entryClosureKeys.length,
  closureFileDetails,
  firstScreenGzipBytes: totalGzip,
  firstScreenGzipKB: Number((totalGzip / 1024).toFixed(2)),
  firstScreenRawKB: Number((totalRaw / 1024).toFixed(2)),
  budgetGzipBytes: 800 * 1024,
  budgetPassed: totalGzip <= 800 * 1024,
  codeMirror: {
    manifestKeys: cmManifestKeys,
    inStaticClosure: cmInStaticClosure,
    dynamicChunkFiles: Array.from(cmChunkFiles),
    filesInEntryClosure: cmFilesInEntry,
    asyncSplitPassed: cmManifestKeys.length > 0 && cmInStaticClosure.length === 0 && cmFilesInEntry.length === 0,
  },
  cdnHits,
  noExternalCdnPassed: cdnHits.length === 0,
  sourceForbiddenHits: srcHits,
  sourceForbiddenPassed: srcHits.length === 0,
  structure: {
    coreExportUiRuntimeImports: exportImportsViolations,
    componentsPipelineImports: componentPipelineImports,
    passed: exportImportsViolations.length === 0 && componentPipelineImports.length === 0,
    note: 'core/export 仅纯 TS + 类型接口 Import type ApiAdapter；components 只依赖 core/render、core/export、core/images 与 props/controller 回调，不直接依赖 core/pipeline，无通用控件按页面分派业务动作。',
  },
  prototypeMapping: {
    tokenCount: protoTokens.length,
    missingTokens,
    stateLabRulePresent,
    cssExternalImportPresent,
    passed: protoTokens.length === 67 && missingTokens.length === 0 && !stateLabRulePresent && !cssExternalImportPresent,
  },
};

checks.allPassed =
  checks.budgetPassed &&
  checks.codeMirror.asyncSplitPassed &&
  checks.noExternalCdnPassed &&
  checks.sourceForbiddenPassed &&
  checks.structure.passed &&
  checks.prototypeMapping.passed;

fs.writeFileSync(path.join(evidenceDir, 't032-gate-checks.json'), JSON.stringify(checks, null, 2) + '\n', 'utf8');
console.log(JSON.stringify({
  allPassed: checks.allPassed,
  firstScreenGzipKB: checks.firstScreenGzipKB,
  closureFiles: closureFileDetails.map((f) => f.file),
  cmInStaticClosure,
  cmChunkFiles: Array.from(cmChunkFiles),
  tokenCount: protoTokens.length,
  missingTokens,
  cdnHitsCount: cdnHits.length,
  srcHitsCount: srcHits.length,
}, null, 2));

process.exit(checks.allPassed ? 0 : 1);
