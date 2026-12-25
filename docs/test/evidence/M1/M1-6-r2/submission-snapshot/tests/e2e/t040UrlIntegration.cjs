// T-040 URL 主链路正式汇合整合回归：在 5180（Vite 代理）与 18080（同源托管 web/dist）双入口无痕隔离执行。
// 用法：& 'D:\nvm\v24.24.0\node.exe' tests/e2e/t040UrlIntegration.cjs

const fs = require('fs');
const path = require('path');
const { launchBrowser } = require('./cdpBrowser.cjs');
const { startFixtureServer, makeUiHelpers, sleep } = require('./s6TestCommon.cjs');

const ROOT = path.resolve(__dirname, '..', '..');
const EVID = process.env.S6_EVIDENCE_DIR
  ? path.resolve(process.env.S6_EVIDENCE_DIR)
  : path.join(ROOT, 'docs', 'test', 'evidence', 'M1', 'M1-6-r1');
const SHOTS = path.join(EVID, 'screenshots');
const BACKEND = 'http://127.0.0.1:18080';
const ORIGINS = ['http://127.0.0.1:5180', 'http://127.0.0.1:18080'];

function getHeader(headers, name) {
  if (!headers) return null;
  if (typeof headers.get === 'function') return headers.get(name);
  const k = Object.keys(headers).find((key) => key.toLowerCase() === name.toLowerCase());
  return k ? String(headers[k]) : null;
}

function walkFiles(dir, out = []) {
  if (!fs.existsSync(dir)) return out;
  for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, ent.name);
    if (ent.isDirectory()) walkFiles(p, out);
    else out.push(p);
  }
  return out;
}

function checkHttpAdapterAndMock() {
  const srcDir = path.join(ROOT, 'web', 'src');
  const files = walkFiles(srcDir).filter((f) => /\.(ts|tsx)$/.test(f) && !/\.test\.(ts|tsx)$/.test(f));
  const nonTestImports = [];
  for (const f of files) {
    const txt = fs.readFileSync(f, 'utf8');
    const lines = txt.split(/\r?\n/);
    lines.forEach((line, i) => {
      if (/^\s*import\s+.*mockAdapter/.test(line)) nonTestImports.push(`${path.relative(ROOT, f)}:${i + 1}:${line.trim()}`);
    });
  }

  const distJs = walkFiles(path.join(ROOT, 'web', 'dist', 'assets')).filter((f) => f.endsWith('.js'));
  const mockTokens = ['Mock 技术示例文章', '1.0.0-mock', 'cdn.example.com/mock-pic.png', 'createMockAdapter'];
  const distHits = [];
  for (const f of distJs) {
    const txt = fs.readFileSync(f, 'utf8');
    for (const tok of mockTokens) {
      if (txt.includes(tok)) distHits.push(`${path.relative(ROOT, f)}:${tok}`);
    }
  }
  const refDot = [];
  for (const f of walkFiles(srcDir)) {
    const txt = fs.readFileSync(f, 'utf8');
    if (/sourceRef\.ref\b/.test(txt)) refDot.push(path.relative(ROOT, f));
  }
  return {
    nonTestMockImports: nonTestImports,
    distMockTokenHits: distHits,
    distJsCount: distJs.length,
    sourceRefDotRefFiles: refDot,
    pass: nonTestImports.length === 0 && distHits.length === 0 && refDot.length === 0 && distJs.length > 0,
  };
}

async function l1DirectContractChecks(fixtureBase) {
  const checks = [];
  function push(name, pass, detail) {
    checks.push({ name, pass: Boolean(pass), detail });
  }

  // 1. 成功响应字段集合与 camelCase
  const rOk = await fetch(`${BACKEND}/api/v1/fetch`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ url: `${fixtureBase}/article`, allowPrivate: true, forcedCharset: null }),
  });
  const jOk = await rOk.json();
  const okKeys = Object.keys(jOk).sort();
  const expectOkKeys = ['baseUrl', 'charset', 'finalUrl', 'html', 'sourceType', 'title', 'warnings'].sort();
  push(
    'API-2 成功响应精确 7 键与 baseUrl===finalUrl、X-Request-Id',
    rOk.status === 200 &&
      JSON.stringify(okKeys) === JSON.stringify(expectOkKeys) &&
      jOk.baseUrl === jOk.finalUrl &&
      jOk.sourceType === 'url' &&
      jOk.charset === 'utf-8' &&
      typeof jOk.warnings === 'object' &&
      Array.isArray(jOk.warnings) &&
      getHeader(rOk.headers, 'x-request-id') &&
      rOk.headers.get('cache-control') === 'no-store' &&
      rOk.headers.get('x-content-type-options') === 'nosniff' &&
      rOk.headers.get('referrer-policy') === 'no-referrer',
    { status: rOk.status, keys: okKeys, charset: jOk.charset, rid: getHeader(rOk.headers, 'x-request-id') },
  );

  // 2. file:// 后端拒绝为 UNSUPPORTED_PROTOCOL 400，ErrorBody 四键严格非空
  const rProto = await fetch(`${BACKEND}/api/v1/fetch`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ url: 'file:///C:/test.html', allowPrivate: true }),
  });
  const jProto = await rProto.json();
  const err = jProto.error || {};
  push(
    'API-2 file:// 协议拒绝 UNSUPPORTED_PROTOCOL 400 + ErrorBody 四键',
    rProto.status === 400 &&
      Object.keys(jProto).length === 1 &&
      JSON.stringify(Object.keys(err).sort()) === JSON.stringify(['code', 'details', 'message', 'requestId']) &&
      err.code === 'UNSUPPORTED_PROTOCOL' &&
      typeof err.message === 'string' &&
      err.message.length > 0 &&
      err.details !== null &&
      typeof err.details === 'object' &&
      typeof err.requestId === 'string' &&
      err.requestId.length > 0 &&
      err.requestId === getHeader(rProto.headers, 'x-request-id') &&
      rProto.headers.get('cache-control') === 'no-store',
    { status: rProto.status, body: jProto },
  );

  // 3. 未知多余键 extra=forbid 422 INVALID_PARAMS
  const rExtra = await fetch(`${BACKEND}/api/v1/fetch`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ url: `${fixtureBase}/article`, allowPrivate: true, allow_private: true }),
  });
  const jExtra = await rExtra.json();
  push(
    'API-2 extra="forbid" 未知 snake_case 键返回 422 INVALID_PARAMS',
    rExtra.status === 422 && jExtra.error?.code === 'INVALID_PARAMS' && Array.isArray(jExtra.error?.details?.issues),
    { status: rExtra.status, body: jExtra },
  );

  // 4. gb2312 别名归一 gb18030（含 CHARSET_FORCED details.charset 核对）
  const rGb = await fetch(`${BACKEND}/api/v1/fetch`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ url: `${fixtureBase}/gbk-undeclared`, allowPrivate: true, forcedCharset: 'gb2312' }),
  });
  const jGb = await rGb.json();
  const forcedWarn = (jGb.warnings || []).find((w) => w.code === 'CHARSET_FORCED');
  push(
    'API-2 forcedCharset=gb2312 归一返回 gb18030 且 CHARSET_FORCED.details.charset 一致',
    rGb.status === 200 &&
      jGb.charset === 'gb18030' &&
      jGb.html.includes('GBK编码中文测试文章') &&
      !jGb.html.includes('\uFFFD') &&
      forcedWarn &&
      forcedWarn.details?.charset === jGb.charset,
    { status: rGb.status, charset: jGb.charset, forcedWarn },
  );

  // 5. 15s 服务端超时优先于客户端 18s 返回 504 UPSTREAM_TIMEOUT（直连计时）
  const t0 = Date.now();
  const rSlow = await fetch(`${BACKEND}/api/v1/fetch`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ url: `${fixtureBase}/slow-timeout`, allowPrivate: true, forcedCharset: null }),
  });
  const elapsed = Date.now() - t0;
  const jSlow = await rSlow.json();
  const se = jSlow.error || {};
  push(
    'API-2 慢流 15s 服务端超时返回 504 UPSTREAM_TIMEOUT 且四键非空 requestId 匹配',
    rSlow.status === 504 &&
      elapsed >= 13000 &&
      elapsed < 18000 &&
      se.code === 'UPSTREAM_TIMEOUT' &&
      typeof se.message === 'string' &&
      se.message.length > 0 &&
      se.details !== null &&
      typeof se.details === 'object' &&
      typeof se.requestId === 'string' &&
      se.requestId.length > 0 &&
      se.requestId === getHeader(rSlow.headers, 'x-request-id'),
    { status: rSlow.status, elapsedMs: elapsed, body: jSlow },
  );

  return checks;
}

async function runEntryScenario(origin, fixtureBase) {
  const b = await launchBrowser();
  const ui = makeUiHelpers(b);
  const results = [];
  const originLabel = origin.includes('5180') ? '5180' : '18080';
  const record = (id, pass, detail) => results.push({ entry: origin, id, pass: Boolean(pass), detail });
  const shot = async (name) => {
    const p = path.join(SHOTS, `t040-${originLabel}-${name}.png`);
    await b.screenshot(p);
    return path.relative(ROOT, p).replace(/\\/g, '/');
  };

  try {
    await ui.openFresh(origin);
    const healthNet = b.getNetwork((r) => r.url.includes('/api/v1/health'));
    const healthReal = healthNet.some((r) => r.status === 200 && Boolean(getHeader(r.responseHeaders, 'x-request-id')));
    record('ENTRY-HEALTH 默认入口经真实 HTTP 健康检查且返回 X-Request-Id', healthReal, {
      healthRequests: healthNet.map((r) => ({ url: r.url, status: r.status })),
    });

    // 场景 1：公网可访问标准文章 URL 自动抓取转换左右展示
    const publicUrl = 'https://www.rfc-editor.org/rfc/rfc9110.html';
    await ui.submitUrl(publicUrl, { allowPrivate: false, charset: 'auto' });
    await ui.waitUrlSettled(25000);
    const md1 = await b.getMarkdown();
    const fetchNet1 = b.getNetwork((r) => r.url.includes('/api/v1/fetch') && r.method === 'POST').pop();
    const iframeText1 = await b.evalInIframe('[data-testid="left-panel"] iframe', 'document.body ? document.body.innerText : ""');
    const s1Pass =
      Boolean(md1) &&
      md1.length > 300 && md1.includes('RFC 9110') &&
      iframeText1.trim().length > 100 &&
      fetchNet1 &&
      fetchNet1.status === 200 &&
      Boolean(getHeader(fetchNet1.responseHeaders, 'x-request-id')) &&
      md1.includes('北极星') === false; // 公网页面非本机 fixture
    const shot1 = await shot('p0-1-1-public-article');
    record('P0-1-1 公网标准文章自动抓取转换左右展示', s1Pass, {
      publicUrl,
      mdLength: md1.length,
      mdHead: md1.slice(0, 160),
      iframeTextLen: iframeText1.trim().length,
      fetchStatus: fetchNet1?.status,
      rid: getHeader(fetchNet1?.responseHeaders, 'x-request-id'),
      screenshot: shot1,
    });
    const prevPublicMd = md1;

    // 场景 2：内网开关关闭抓 127.0.0.1 被拒，零目标连接，保留上次结果
    await fixtureReset();
    await ui.setUrlPrivateBox(false);
    await ui.submitUrl(`${fixtureBase}/article`, { allowPrivate: false });
    await ui.waitUrlSettled();
    const notices2 = await ui.readNotices();
    const ssrfNotice = notices2.find((n) => n.code === 'SSRF_BLOCKED' && n.source === 'http');
    await sleep(400);
    const stats2 = await fixtureStats();
    const hitArticle2 = stats2.requests.filter((r) => r.path === '/article').length;
    const md2 = await b.getMarkdown();
    const shot2 = await shot('p0-1-2-ssrf-blocked');
    record('P0-1-2 内网开关关闭抓 127.0.0.1 被拒、零目标 TCP 连接且保留上次结果', Boolean(ssrfNotice) && hitArticle2 === 0 && md2 === prevPublicMd, {
      ssrfNotice: ssrfNotice || null,
      targetTcpHits: hitArticle2,
      mdUnchanged: md2 === prevPublicMd,
      screenshot: shot2,
    });

    // 场景 3a：内网开关开启抓本机测试页成功，且开关单次有效不残留到下一请求
    await ui.setUrlPrivateBox(true);
    await ui.submitUrl(`${fixtureBase}/article`, { allowPrivate: true });
    await ui.waitUrlSettled();
    const md3a = await b.getMarkdown();
    const allowAfterSuccess = await b.evalJs('document.querySelector("#allow-private-checkbox")?.checked');
    // 不重新勾选开关，直接再次提交 127.0.0.1 -> 应再次被 SSRF 拦截，证明不残留
    await fixtureReset();
    await ui.submitUrl(`${fixtureBase}/article`, { clearNetwork: true }); // 不传 allowPrivate，完全按当前界面开关状态提交
    await ui.waitUrlSettled();
    const noticesAfterReuse = await ui.readNotices();
    const ssrfAgain = noticesAfterReuse.find((n) => n.code === 'SSRF_BLOCKED');
    const statsReuse = await fixtureStats();
    const allowAfterFail = await b.evalJs('document.querySelector("#allow-private-checkbox")?.checked');
    const md3aAfter = await b.getMarkdown();
    record('P0-1-3a 内网开关开启可抓本机页且单次授权不残留到下一请求', md3a.includes('Web2MD 本机可控标准文章') && allowAfterSuccess === false && Boolean(ssrfAgain) && statsReuse.requests.filter((r) => r.path === '/article').length === 0 && md3aAfter === md3a, {
      mdHasLocalArticle: md3a.includes('Web2MD 本机可控标准文章'),
      allowCheckedAfterSuccess: allowAfterSuccess,
      ssrfOnImmediateReuse: Boolean(ssrfAgain),
      targetHitsOnReuse: statsReuse.requests.filter((r) => r.path === '/article').length,
      allowCheckedAfterFailure: allowAfterFail,
      preservedLocalMd: md3aAfter === md3a,
    });

    // 场景 3b：内网开关开启时 file:///C:/test.html 仍被拒绝
    await ui.submitUrl('file:///C:/test.html', { allowPrivate: true });
    await ui.waitUrlSettled();
    const notices3b = await ui.readNotices();
    const md3b = await b.getMarkdown();
    const fileFetchNet = b.getNetwork((r) => r.url.includes('/api/v1/fetch') && r.method === 'POST');
    const shot3b = await shot('p0-1-3-file-protocol-rejected');
    // 记录前端预检文案与实际请求情况
    const protoNotice =
      notices3b.find((n) => n.code === 'UNSUPPORTED_PROTOCOL' || n.code === 'CLIENT_INVALID_PARAMS') || null;
    const fileRejectedOk =
      md3b === md3a &&
      protoNotice !== null &&
      /http\/https/.test(protoNotice.text);
    record('P0-1-3b 内网开关开启时 file:///C:/test.html 仍被拒绝并保留上次结果', fileRejectedOk, {
      notice: protoNotice,
      networkFetchCountLast: fileFetchNet.length,
      mdUnchanged: md3b === md3a,
      screenshot: shot3b,
    });

    // 场景 4a：GBK 未声明 charset 自动识别中文无乱码，NON_UTF8_CONVERTED 警告
    await ui.submitUrl(`${fixtureBase}/gbk-undeclared`, { allowPrivate: true, charset: 'auto' });
    await ui.waitUrlSettled();
    const md4a = await b.getMarkdown();
    const notices4a = await ui.readNotices();
    const nonUtfNotice = notices4a.find((n) => n.code === 'NON_UTF8_CONVERTED');
    const net4a = b.getNetwork((r) => r.url.includes('/api/v1/fetch')).pop();
    let resp4a = null;
    try {
      const netDirect = await fetch(`${origin}/api/v1/fetch`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url: `${fixtureBase}/gbk-undeclared`, allowPrivate: true, forcedCharset: null }),
      });
      resp4a = await netDirect.json();
    } catch {}
    const gb4aOk =
      md4a.includes('GBK编码中文测试文章') &&
      md4a.includes('中文编码测试第 7 段') &&
      !md4a.includes('\uFFFD') &&
      Boolean(nonUtfNotice) &&
      net4a?.status === 200;
    const shot4a = await shot('p0-1-4-gbk-auto');
    record('P0-1-4a GBK 未声明 charset 自动识别无乱码且展示 NON_UTF8_CONVERTED 警告', gb4aOk, {
      hasTitle: md4a.includes('GBK编码中文测试文章'),
      hasLastPara: md4a.includes('中文编码测试第 7 段'),
      hasReplacementChar: md4a.includes('\uFFFD'),
      nonUtfNotice: nonUtfNotice || null,
      respCharset: resp4a?.charset,
      screenshot: shot4a,
    });

    // 场景 4b：手动指定 gb2312 别名重新抓取，charset 返回 gb18030 且界面展示真实编码
    await ui.submitUrl(`${fixtureBase}/gbk-undeclared`, { allowPrivate: true, charset: 'gb2312' });
    await ui.waitUrlSettled();
    const md4b = await b.getMarkdown();
    const notices4b = await ui.readNotices();
    const forcedNotice = notices4b.find((n) => n.code === 'CHARSET_FORCED');
    const charsetDomText = await b.evalJs(`(() => {
      const badge = document.querySelector('[data-testid="source-charset-badge"]');
      if (badge) return { source: 'badge', text: badge.textContent };
      return { source: 'bodyTextMatch', hasGb18030: document.body.innerText.includes('gb18030') };
    })()`);
    const gb4bOk =
      md4b.includes('GBK编码中文测试文章') &&
      !md4b.includes('\uFFFD') &&
      Boolean(forcedNotice) &&
      (forcedNotice.text.includes('gb18030') || charsetDomText.text?.includes('gb18030')) &&
      charsetDomText.source === 'badge'; // 契约 5.3 要求 UI 直接展示真实编码，检查专用编码徽标
    record('P0-1-4b gb2312 别名手动指定重抓无乱码且界面展示真实编码 gb18030', gb4bOk, {
      mdClean: !md4b.includes('\uFFFD'),
      forcedNotice: forcedNotice || null,
      charsetDisplay: charsetDomText,
      screenshot: await shot('p0-1-4-gb2312-forced'),
    });

    // 场景 5a：连续重定向 >5 次中止并提示
    await fixtureReset();
    await ui.submitUrl(`${fixtureBase}/redir/1`, { allowPrivate: true, charset: 'auto' });
    await ui.waitUrlSettled();
    const notices5a = await ui.readNotices();
    const redirLimitNotice = notices5a.find((n) => n.code === 'REDIRECT_LIMIT_EXCEEDED');
    await sleep(200);
    const stats5a = await fixtureStats();
    const redirHits = stats5a.requests.filter((r) => r.path.startsWith('/redir/')).length;
    const md5a = await b.getMarkdown();
    record('P0-1-5a 连续重定向 >5 次中止返回 REDIRECT_LIMIT_EXCEEDED 且仅跟随 5 跳', Boolean(redirLimitNotice) && redirHits === 6 && md5a.includes('GBK编码中文测试文章'), {
      notice: redirLimitNotice || null,
      fixtureRequestsOnRedirChain: redirHits,
      preservedPrev: md5a.includes('GBK编码中文测试文章'),
    });

    // 场景 5b：重定向到未授权内网/恒拒目标中止并提示 REDIRECT_SSRF_BLOCKED
    await ui.submitUrl(`${fixtureBase}/redir-linklocal`, { allowPrivate: true });
    await ui.waitUrlSettled();
    const notices5b = await ui.readNotices();
    const redirSsrfNotice = notices5b.find((n) => n.code === 'REDIRECT_SSRF_BLOCKED');
    const md5b = await b.getMarkdown();
    record('P0-1-5b 重定向目标未通过安全策略返回 REDIRECT_SSRF_BLOCKED 并保留上次结果', Boolean(redirSsrfNotice) && redirSsrfNotice.text.includes('拦截') && md5b.includes('GBK编码中文测试文章'), {
      notice: redirSsrfNotice || null,
      screenshot: await shot('p0-1-5-redirect-ssrf-blocked'),
    });

    // 补充：1 跳正常重定向 REDIRECTED 警告
    await ui.submitUrl(`${fixtureBase}/redir-to-article`, { allowPrivate: true });
    await ui.waitUrlSettled();
    const noticesRedirOk = await ui.readNotices();
    const redirWarn = noticesRedirOk.find((n) => n.code === 'REDIRECTED');
    const mdRedirOk = await b.getMarkdown();
    record('REDIRECTED 警告正常展示且重定向落地页转换成功', Boolean(redirWarn) && mdRedirOk.includes('Web2MD 本机可控标准文章'), {
      redirWarn: redirWarn || null,
    });
    const prevForErr = mdRedirOk;

    // 场景 6：application/pdf 与 HTTP 403 显示对应业务说明并保留上次成功左右栏结果
    await ui.submitUrl(`${fixtureBase}/pdf`, { allowPrivate: true });
    await ui.waitUrlSettled();
    const notices6pdf = await ui.readNotices();
    const pdfNotice = notices6pdf.find((n) => n.code === 'NON_HTML_RESPONSE');
    const md6pdf = await b.getMarkdown();

    await ui.submitUrl(`${fixtureBase}/forbidden`, { allowPrivate: true });
    await ui.waitUrlSettled();
    const notices6f = await ui.readNotices();
    const forbiddenNotice = notices6f.find((n) => n.code === 'UPSTREAM_HTTP_ERROR');
    const md6f = await b.getMarkdown();
    record('P0-1-6 application/pdf 与 HTTP 403 显示对应业务说明且保留上次左右栏结果', Boolean(pdfNotice) && pdfNotice.text.includes('不是 HTML') && pdfNotice.text.includes('application/pdf') && Boolean(forbiddenNotice) && forbiddenNotice.text.includes('403') && md6pdf === prevForErr && md6f === prevForErr, {
      pdfNotice: pdfNotice || null,
      forbiddenNotice: forbiddenNotice || null,
      preservedPdf: md6pdf === prevForErr,
      preserved403: md6f === prevForErr,
      screenshot: await shot('p0-1-6-error-preserves-last-result'),
    });

    // SPA 空壳警告文案展示（SUCCESS 但带 LIKELY_SPA_SHELL）
    await ui.submitUrl(`${fixtureBase}/spa-shell`, { allowPrivate: true });
    await ui.waitUrlSettled();
    const noticesSpa = await ui.readNotices();
    const spaNotice = noticesSpa.find((n) => n.code === 'LIKELY_SPA_SHELL');
    record('SPA 空壳警告 LIKELY_SPA_SHELL 文案展示正确', Boolean(spaNotice) && /JavaScript|动态渲染|空壳/.test(spaNotice.text), {
      spaNotice: spaNotice || null,
      screenshot: await shot('spa-shell-warning'),
    });

    // 重新加载一个成功结果供取消与超时保留断言
    await ui.submitUrl(`${fixtureBase}/article`, { allowPrivate: true });
    await ui.waitUrlSettled();
    const prevBeforeSlow = await b.getMarkdown();

    // 慢请求主动取消：前端终止、保留上次结果、无红色 CLIENT_ABORTED、后端关闭上游 TCP 连接
    await fixtureReset();
    await ui.submitUrl(`${fixtureBase}/slow-hang`, { allowPrivate: true });
    await b.waitFor('document.querySelector("#url-submit-btn")?.getAttribute("data-loading") === "true"', 4000);
    await sleep(1500);
    const loadingTextBeforeCancel = await b.evalJs('document.querySelector("#url-submit-btn")?.textContent');
    await b.click('#url-submit-btn');
    const tCancel = Date.now();
    await b.waitFor('document.querySelector("#url-submit-btn")?.getAttribute("data-loading") === "false"', 3000, 50);
    await sleep(200);
    const mdAfterCancel = await b.getMarkdown();
    const noticesAfterCancel = await ui.readNotices();
    const redAbort = noticesAfterCancel.find((n) => n.code === 'CLIENT_ABORTED' && n.severity === 'error');
    // 等待测试站检测到后端关闭上游连接（最多 6s）
    let disconnectFound = null;
    let disconnectDetectMs = -1;
    const tWaitDisc = Date.now();
    while (Date.now() - tWaitDisc < 6000) {
      const st = await fixtureStats();
      disconnectFound = st.slowDisconnects.find((d) => d.path === '/slow-hang');
      if (disconnectFound) {
        disconnectDetectMs = Date.now() - tCancel;
        break;
      }
      await sleep(200);
    }
    const cancelShot = await shot('cancel-slow-request');
    record('慢请求主动取消：前端终止恢复、无红色取消错误、保留上次结果且后端关闭上游连接', mdAfterCancel === prevBeforeSlow && !redAbort && Boolean(disconnectFound) && disconnectDetectMs < 5000, {
      buttonTextWhileLoading: loadingTextBeforeCancel,
      disconnectDetectMsAfterCancel: disconnectDetectMs,
      slowDisconnectRecord: disconnectFound,
      redClientAbortedError: redAbort || null,
      mdPreserved: mdAfterCancel === prevBeforeSlow,
      screenshot: cancelShot,
    });

    // 15s 服务端超时在浏览器端优先于 18s 客户端超时到达（ErrorBody requestId 非空、服务端友好文案）
    await ui.submitUrl(`${fixtureBase}/slow-timeout`, { allowPrivate: true });
    const tTimeoutStart = Date.now();
    await b.waitFor('Boolean(document.querySelector(\'[data-code="UPSTREAM_TIMEOUT"][data-source="http"]\'))', 21000, 150);
    const browserTimeoutMs = Date.now() - tTimeoutStart;
    await ui.waitUrlSettled(3000);
    const noticesTimeout = await ui.readNotices();
    const timeoutNotice = noticesTimeout.find((n) => n.code === 'UPSTREAM_TIMEOUT' && n.source === 'http');
    const mdAfterTimeout = await b.getMarkdown();
    const netSlow = b.getNetwork((r) => r.url.includes('/api/v1/fetch') && r.method === 'POST').pop();
    const ridTimeoutHeader = getHeader(netSlow?.responseHeaders, 'x-request-id');
    record('浏览器端 15s 服务端 504 UPSTREAM_TIMEOUT 先于 18s 到达，requestId 非空且保留上次结果', Boolean(timeoutNotice) && browserTimeoutMs < 18000 && browserTimeoutMs >= 13000 && timeoutNotice.requestId.length > 0 && timeoutNotice.requestId === ridTimeoutHeader && timeoutNotice.text.includes('目标站点响应超时') && !timeoutNotice.text.includes('抓取超时，已保留上次结果') && mdAfterTimeout === prevBeforeSlow, {
      browserTimeoutMs,
      httpStatus: netSlow?.status,
      noticeRequestId: timeoutNotice?.requestId,
      headerXRequestId: ridTimeoutHeader,
      messageMatches: timeoutNotice?.text.includes('目标站点响应超时'),
      notClientTimeoutText: timeoutNotice ? !timeoutNotice.text.includes('抓取超时，已保留上次结果') : false,
      preservedPrev: mdAfterTimeout === prevBeforeSlow,
      screenshot: await shot('upstream-timeout-15s'),
    });

    // 运行时无客户端未捕获异常
    const fatalPageErrors = b.pageErrors.filter((e) => !/ResizeObserver loop/i.test(e));
    record('运行期间无未捕获页面 JS 异常', fatalPageErrors.length === 0, { fatalPageErrors, consoleErrorsTail: b.consoleErrors.slice(-10) });
  } catch (err) {
    record('ENTRY-ABORTED 场景执行异常中断', false, { error: String(err && err.stack ? err.stack : err), screenshot: await shot('exception').catch(() => '') });
  } finally {
    await b.close();
  }
  return results;
}

let fixture = null;
async function fixtureReset() {
  if (fixture) await fixture.reset();
}
async function fixtureStats() {
  return fixture.stats();
}

async function main() {
  fixture = await startFixtureServer(ROOT);
  const report = {
    task: 'T-040',
    startedAt: new Date().toISOString(),
    fixtureBase: fixture.baseUrl,
    staticAndMockCheck: checkHttpAdapterAndMock(),
    l1DirectContractChecks: [],
    entries: {},
    summary: { total: 0, passed: 0, failed: 0 },
  };
  try {
    report.l1DirectContractChecks = await l1DirectContractChecks(fixture.baseUrl);
    for (const origin of ORIGINS) {
      console.log(`\n=== 开始入口 ${origin} 整合回归 ===`);
      report.entries[origin] = await runEntryScenario(origin, fixture.baseUrl);
      const entryRes = report.entries[origin];
      console.log(`${origin}: ${entryRes.filter((r) => r.pass).length}/${entryRes.length} 通过`);
      for (const r of entryRes.filter((r) => !r.pass)) console.log(`  FAIL: ${r.id}`, JSON.stringify(r.detail).slice(0, 500));
    }
  } finally {
    fixture.close();
  }

  const allChecks = [
    { id: 'STATIC-MOCK-HTTP-ADAPTER', pass: report.staticAndMockCheck.pass },
    ...report.l1DirectContractChecks.map((c) => ({ id: c.name, pass: c.pass })),
    ...ORIGINS.flatMap((o) => report.entries[o].map((c) => ({ id: `${o} ${c.id}`, pass: c.pass }))),
  ];
  report.summary.total = allChecks.length;
  report.summary.passed = allChecks.filter((c) => c.pass).length;
  report.summary.failed = allChecks.length - report.summary.passed;
  report.finishedAt = new Date().toISOString();

  fs.mkdirSync(EVID, { recursive: true });
  const outPath = path.join(EVID, 't040-url-integration-report.json');
  fs.writeFileSync(outPath, JSON.stringify(report, null, 2), 'utf8');
  console.log(`\nT-040 汇总: ${report.summary.passed}/${report.summary.total} 通过，报告: ${outPath}`);
  process.exit(report.summary.failed === 0 ? 0 : 1);
}

main().catch((err) => {
  console.error(err);
  process.exit(2);
});
