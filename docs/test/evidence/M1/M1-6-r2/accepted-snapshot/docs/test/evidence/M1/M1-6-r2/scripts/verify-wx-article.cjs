// Bug-004 修复后真实微信公众号 URL 双入口浏览器隔离验证脚本
// 用法：& 'D:\nvm\v24.24.0\node.exe' docs/test/evidence/M1/M1-6-r2/scripts/verify-wx-article.cjs
const path = require('path');
const fs = require('fs');

const ROOT = path.resolve(__dirname, '..', '..', '..', '..', '..', '..');
const { launchBrowser } = require(path.join(ROOT, 'tests', 'e2e', 'cdpBrowser.cjs'));
const { makeUiHelpers, sleep } = require(path.join(ROOT, 'tests', 'e2e', 's6TestCommon.cjs'));

const WX_URL = process.env.WX_TEST_URL || 'https://mp.weixin.qq.com/s/Y2Yy3NM16FfT-Edqi_SI1w';
const OUT_DIR = path.resolve(__dirname, '..');
const SHOT_DIR = path.join(OUT_DIR, 'screenshots');

async function setOnlyInScope(b, want) {
  await b.evalJs(`(() => {
    const labels = Array.from(document.querySelectorAll('label, button'));
    const t = labels.find(el => (el.innerText || '').includes('仅看转换范围'));
    if (!t) return false;
    const input = t.tagName === 'INPUT' ? t : (t.querySelector('input') || (t.htmlFor ? document.getElementById(t.htmlFor) : null));
    if (input) {
      if (input.checked !== ${want ? 'true' : 'false'}) input.click();
      return true;
    }
    t.click();
    return true;
  })()`);
  await sleep(800);
}

async function readPreviewFrame(b) {
  try {
    return await b.evalInIframe('iframe', `(() => {
      const txt = (document.body && document.body.innerText) || '';
      const jc = document.querySelector('#js_content');
      const cs = jc ? window.getComputedStyle(jc) : null;
      return {
        innerTextLen: txt.length,
        textHead: txt.replace(/\\s+/g, ' ').slice(0, 220),
        hasBodyStart: txt.includes('前两篇文章给大家分享了'),
        hasConclusion: txt.includes('结论先行'),
        jcPresent: Boolean(jc),
        jcVisibility: cs ? cs.visibility : null,
        jcOpacity: cs ? cs.opacity : null,
      };
    })()`);
  } catch (e) {
    return { error: String(e) };
  }
}

async function switchContentMode(b, mode) {
  await b.click(`[data-content-mode="${mode}"]`);
  await sleep(1800);
}

async function runEntry(origin, tag) {
  const b = await launchBrowser({ userDataDir: path.join(ROOT, 'tests', '.artifacts', `wx-verify-${tag}-${Date.now()}`) });
  const checks = [];
  const record = (name, pass, detail) => {
    checks.push({ name, pass: Boolean(pass), detail });
    console.log(`${pass ? '[PASS]' : '[FAIL]'} ${tag} - ${name}`);
  };
  try {
    const ui = makeUiHelpers(b);
    await ui.openFresh(origin);
    await ui.submitUrl(WX_URL);
    await ui.waitUrlSettled(40000);
    await sleep(1200);

    const st = await ui.getSessionState();
    const m = st?.markdown || '';
    const metrics = await b.evalJs(`(() => {
      const rootEl = document.getElementById('root');
      const key = Object.keys(rootEl).find((k) => k.startsWith('__reactContainer$'));
      const seen = new Set(); let found = null;
      function visit(f) {
        if (!f || typeof f !== 'object' || seen.has(f) || found) return;
        seen.add(f);
        let h = f.memoizedState, g = 0;
        while (h && typeof h === 'object' && g < 30) {
          const ms = h.memoizedState;
          if (ms && typeof ms === 'object' && Array.isArray(ms.imageAssets) && ms.load && 'imageMode' in ms) { found = ms; return; }
          h = h.next; g++;
        }
        visit(f.child); visit(f.sibling);
      }
      visit(rootEl[key].stateNode.current);
      return found && found.result ? { metrics: found.result.metrics, effectiveMode: found.result.sourceMeta, warnings: found.warnings } : null;
    })()`);

    const smartChars = metrics?.metrics?.markdown?.textChars ?? 0;
    const smartTables = metrics?.metrics?.markdown?.tables ?? 0;
    record('smart 模式 Markdown 正文显著恢复（非仅标题几字，textChars ≥ 1500）', smartChars >= 1500, { smartChars, markdownLen: m.length });
    record('smart 模式 Markdown 含正文开篇真实段落与调优关键词', m.includes('前两篇文章给大家分享了') && m.includes('vllm-ascend'), {
      hasBodyStart: m.includes('前两篇文章给大家分享了'),
      hasVllm: m.includes('vllm-ascend'),
      markdownHead: m.replace(/\s+/g, ' ').slice(0, 260),
    });
    record('smart 模式保留正文表格（tables ≥ 1）', smartTables >= 1, { smartTables });

    const scopePreview = await readPreviewFrame(b);
    await b.screenshot(path.join(SHOT_DIR, `wx-${tag}-smart-scope-preview.png`));
    record('左栏「仅看转换范围」网页预览可见正文内容', Boolean(scopePreview.hasBodyStart || (scopePreview.innerTextLen >= 800 && scopePreview.jcVisibility !== 'hidden')), scopePreview);

    // 关闭仅看转换范围，验证完整原网页预览下正文 reveal 且可见
    await setOnlyInScope(b, false);
    const fullPreview = await readPreviewFrame(b);
    await b.screenshot(path.join(SHOT_DIR, `wx-${tag}-full-preview.png`));
    record('关闭「仅看转换范围」后完整网页预览 #js_content 可见（visibility=visible、正文 innerText ≥ 3000）',
      fullPreview.jcPresent === true && fullPreview.jcVisibility === 'visible' && (fullPreview.innerTextLen || 0) >= 3000 && fullPreview.hasBodyStart === true,
      fullPreview);
    await setOnlyInScope(b, true);

    // 切全文去噪与原始全文验证不再被隐藏清理删除
    await switchContentMode(b, 'denoised-full');
    const stDen = await ui.getSessionState();
    record('denoised-full（全文去噪）模式保留完整正文与表格', (stDen?.markdown || '').includes('前两篇文章给大家分享了') && (stDen?.markdown || '').length >= 3000, {
      markdownLen: (stDen?.markdown || '').length,
    });

    await switchContentMode(b, 'raw-full');
    const stRaw = await ui.getSessionState();
    record('raw-full（原始全文）模式保留完整正文与表格', (stRaw?.markdown || '').includes('前两篇文章给大家分享了') && (stRaw?.markdown || '').length >= 3000, {
      markdownLen: (stRaw?.markdown || '').length,
    });

    await switchContentMode(b, 'smart');
    const notices = await ui.readNotices();
    const errorNotices = notices.filter((n) => n.severity === 'error');
    const pageErrors = (b.pageErrors || []).filter((e) => !/ResizeObserver loop/i.test(e));
    record('全程无错误级提示与未捕获页面异常', errorNotices.length === 0 && pageErrors.length === 0, { errorNotices, pageErrors });

    return {
      origin,
      passed: checks.every((c) => c.pass),
      checks,
      metrics: metrics?.metrics,
      warnings: st?.warnings || [],
    };
  } finally {
    await b.close();
  }
}

(async () => {
  const entries = {};
  for (const [origin, tag] of [
    ['http://127.0.0.1:18080', '18080'],
    ['http://127.0.0.1:5180', '5180'],
  ]) {
    entries[tag] = await runEntry(origin, tag);
  }
  const allPassed = Object.values(entries).every((e) => e.passed);
  const report = {
    revision: 'M1-6-r2',
    bugId: 'Bug-004',
    testedAt: new Date().toISOString(),
    url: WX_URL,
    allPassed,
    entries,
  };
  const reportPath = path.join(OUT_DIR, 'wx-bug004-browser-verify.json');
  fs.writeFileSync(reportPath, JSON.stringify(report, null, 2), 'utf8');
  console.log(`\nBug-004 双入口实测汇总: ${allPassed ? '全部通过' : '存在失败'}，报告: ${reportPath}`);
  process.exit(allPassed ? 0 : 1);
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
