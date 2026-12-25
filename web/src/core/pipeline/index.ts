import { PIPELINE_LIMITS } from '../constants';
import { runStep0Base } from './step0Base';
import { runStep1Extract } from './step1Extract';
import { runStep2Sanitize } from './step2Sanitize';
import { runStep3CodeFold } from './step3CodeFold';
import { restoreRawImgSrc, runStep4Scope } from './step4Scope';
import { runStep5Denoise } from './step5Denoise';
import { runStep6Exclude } from './step6Exclude';
import { runStep7Normalize } from './step7Normalize';
import { buildPipelineOutput } from './step8Output';
import { snapshotRawMeta } from './pipelineMeta';
import { checkPipelineAbort } from './types';
import type { PipelineContext, PipelineDeps, PipelineInput, PipelineOutput } from './types';

export type { PipelineInput, PipelineDeps, PipelineOutput, PipelineContext } from './types';

function hasStylesheetLoaded(link: Element): boolean {
  const el = link as HTMLLinkElement;
  if (el.disabled) return true;
  if (el.media && el.media !== 'all' && typeof el.ownerDocument.defaultView?.matchMedia === 'function') {
    try {
      if (!el.ownerDocument.defaultView.matchMedia(el.media).matches) return true;
    } catch {
      // 非法 media 查询按需要加载处理。
    }
  }
  try {
    return el.sheet !== null;
  } catch {
    return false;
  }
}

async function waitForExternalStylesheets(doc: Document, signal?: AbortSignal): Promise<void> {
  const links = Array.from(doc.querySelectorAll('link[rel="stylesheet"]'));
  if (links.length === 0 || doc.readyState === 'complete') return;

  await new Promise<void>((resolve) => {
    let done = false;
    const allLoaded = () => links.every((l) => hasStylesheetLoaded(l));
    const finish = () => {
      if (done) return;
      done = true;
      clearTimeout(timer);
      clearInterval(poll);
      signal?.removeEventListener('abort', finish);
      resolve();
    };
    const timer = setTimeout(finish, PIPELINE_LIMITS.styleLinkWaitMs);
    const poll = setInterval(() => {
      if (allLoaded()) finish();
    }, 20);
    signal?.addEventListener('abort', finish, { once: true });
    if (signal?.aborted || allLoaded()) finish();
  });
}

/**
 * 唯一线性流水线入口：Step 0 → 1 → 2（提前提取元数据）→ 3 → 4 → restoreRawImgSrc → 5 → 6 → 7 → 8。
 * try/finally 保证正常、异常或取消路径都销毁离屏 iframe。
 */
export async function runPipeline(input: PipelineInput, deps: PipelineDeps): Promise<PipelineOutput> {
  const startMs = performance.now();
  checkPipelineAbort(deps.signal);
  let ctx: PipelineContext | null = null;
  try {
    deps.onProgress?.('step0');
    ctx = await runStep0Base(input, deps);

    deps.onProgress?.('step1');
    await waitForExternalStylesheets(ctx.workDoc, deps.signal);
    checkPipelineAbort(deps.signal);
    // Step 2 删除 meta 之前从只读 sourceDoc 快照元数据素材
    ctx.metaSnapshot = snapshotRawMeta(ctx.sourceDoc, input.html);
    runStep1Extract(ctx);

    deps.onProgress?.('step2');
    runStep2Sanitize(ctx, deps);

    checkPipelineAbort(deps.signal);
    deps.onProgress?.('step3');
    runStep3CodeFold(ctx, deps);

    deps.onProgress?.('step4');
    runStep4Scope(ctx, deps);
    // B1 唯一恢复时机：Step 4 结束后、Step 5 快照采集之前，恢复原始相对 src 字符串。
    if (ctx.scopeRoot) restoreRawImgSrc(ctx.scopeRoot);

    checkPipelineAbort(deps.signal);
    deps.onProgress?.('step5');
    runStep5Denoise(ctx, deps);

    deps.onProgress?.('step6');
    runStep6Exclude(ctx);

    checkPipelineAbort(deps.signal);
    deps.onProgress?.('step7');
    const outDoc = runStep7Normalize(ctx);

    deps.onProgress?.('step8');
    return buildPipelineOutput(ctx, outDoc, startMs);
  } finally {
    if (ctx) deps.domHost.dispose(ctx.handle);
  }
}
