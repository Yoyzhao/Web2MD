import type { RemovedRegionCategory } from '../../types/models';
import type { PipelineContext } from './types';
import { makeQualityWarning, pushWarningUnique, removeWithRecord } from './types';

function uniqueNonEmpty(list: readonly string[]): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const raw of list) {
    const s = raw.trim();
    if (!s || seen.has(s)) continue;
    seen.add(s);
    out.push(s);
  }
  return out;
}

function applySelectorRules(
  ctx: PipelineContext,
  rules: string[],
  category: Extract<RemovedRegionCategory, 'manual' | 'manual-css'>,
  reasonLabel: string,
  rootOverride?: Element,
): void {
  const root = rootOverride || ctx.scopeRoot;
  if (!root || rules.length === 0) return;

  for (const rule of rules) {
    try {
      const matches = Array.from(root.querySelectorAll(rule));
      const rootMatches = root.matches(rule);
      const inner = matches.filter((el) => el !== root && root.contains(el));
      if (inner.length === 0 && rootMatches) {
        pushWarningUnique(
          ctx,
          makeQualityWarning(
            'EXCLUDE_ROOT_SKIPPED',
            '排除规则命中根容器或超大范围已安全跳过，以防清空整篇正文。请检查并调整忽略规则',
          ),
        );
        continue;
      }
      for (const el of inner) {
        removeWithRecord(ctx, el, category, reasonLabel, rule);
      }
    } catch (err) {
      // 选择器语法异常按 INVALID_SELECTOR 处理；内部移除逻辑异常不吞为选择器错误外的行为
      if (err instanceof SyntaxError || (err instanceof DOMException && err.name === 'SyntaxError') || (err instanceof Error && err.name === 'SyntaxError')) {
        pushWarningUnique(
          ctx,
          makeQualityWarning(
            'INVALID_SELECTOR',
            '存在非法 CSS 选择器已安全跳过，不影响其余正文转换。可在高级设置中定位修正规则',
          ),
        );
        continue;
      }
      throw err;
    }
  }
}

/**
 * Bug-005 非锁定 smart 模式 Readability 预排除：Readability 提取会剥除普通元素 class 并改写标签结构（div→p），
 * 故在进入 Readability 前先在保留完整选择器特征与 data-w2m-uid 的 workDoc.body 子树上执行同一套排除规则（仍保护 body 根）。
 * 后续 Step 6 在 scopeRoot 上的常规执行保留（幂等，已移除节点不会重复命中或重复记录）。
 */
export function runSmartPreReadabilityExclude(ctx: PipelineContext): void {
  const bodyRoot = ctx.workDoc.body || ctx.workDoc.documentElement;
  if (!bodyRoot) return;
  applySelectorRules(
    ctx,
    uniqueNonEmpty(ctx.settings.pickedExcludeStack),
    'manual',
    '点选排除（点击标记或标签可恢复）',
    bodyRoot,
  );
  applySelectorRules(
    ctx,
    uniqueNonEmpty(ctx.settings.customCssSelectors),
    'manual-css',
    '手动 CSS 忽略（在高级设置中修改）',
    bodyRoot,
  );
}

/**
 * Step 6 排除规则：合并去重手输 CSS 与点选栈，仅在 scopeRoot 内部后代子节点执行；
 * 点选排除记 manual（带 excludeSelector），手输 CSS 记 manual-css（带 excludeSelector），不受两个去噪开关影响。
 */
export function runStep6Exclude(ctx: PipelineContext): void {
  applySelectorRules(
    ctx,
    uniqueNonEmpty(ctx.settings.pickedExcludeStack),
    'manual',
    '点选排除（点击标记或标签可恢复）',
  );
  applySelectorRules(
    ctx,
    uniqueNonEmpty(ctx.settings.customCssSelectors),
    'manual-css',
    '手动 CSS 忽略（在高级设置中修改）',
  );
}
