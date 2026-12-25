import { useEffect, useRef, useState } from 'react';
import type { ConversionSettings } from '../../types/models';

export interface AdvancedDrawerProps {
  open: boolean;
  onClose: () => void;
  settings: ConversionSettings;
  onChange: (patch: Partial<ConversionSettings>) => void;
  onResetDefaults: () => void;
  isRecomputing?: boolean;
}

function isValidCssSelector(selector: string): boolean {
  if (!selector.trim()) return false;
  if (typeof document === 'undefined') return true;
  try {
    document.querySelector(selector);
    return true;
  } catch {
    return false;
  }
}

export function parseCssSelectorsDraft(text: string): { valid: string[]; invalid: string[] } {
  const parts = text
    .split(/[\n,]+/)
    .map((s) => s.trim())
    .filter(Boolean);
  const valid: string[] = [];
  const invalid: string[] = [];
  const seenValid = new Set<string>();
  for (const item of parts) {
    if (isValidCssSelector(item)) {
      if (!seenValid.has(item)) {
        seenValid.add(item);
        valid.push(item);
      }
    } else {
      invalid.push(item);
    }
  }
  return { valid, invalid };
}

/**
 * 高级设置右侧抽屉：宽度限宽 ≤560px，覆盖全部持久化白名单设置字段（含 preset 与两个独立去噪开关），
 * 以及会话手输 CSS 列表（保留原始草稿态标红非法项，提交合法子集）。全部字段受控于 props.settings。
 */
export function AdvancedDrawer(props: AdvancedDrawerProps) {
  const { open, onClose, settings, onChange, onResetDefaults, isRecomputing = false } = props;

  const propsKey = settings.customCssSelectors.join('\n');
  const [cssDraft, setCssDraft] = useState(propsKey);
  const lastPropsKeyRef = useRef(propsKey);

  useEffect(() => {
    if (propsKey !== lastPropsKeyRef.current) {
      const selfEcho = parseCssSelectorsDraft(cssDraft).valid.join('\n') === propsKey;
      lastPropsKeyRef.current = propsKey;
      if (!selfEcho) setCssDraft(propsKey);
    }
  }, [propsKey, cssDraft]);

  useEffect(() => {
    if (!open) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  const cssParsed = parseCssSelectorsDraft(cssDraft);

  function emitCssDraft(nextText: string) {
    setCssDraft(nextText);
    onChange({ customCssSelectors: parseCssSelectorsDraft(nextText).valid });
  }

  function renderSelectRow<K extends keyof ConversionSettings>(
    key: K,
    label: string,
    keyText: string,
    options: Array<{ value: string; label: string }>,
    extraDisabled?: boolean,
  ) {
    return (
      <div className="param-row" key={key}>
        <div>
          <span className="param-name">{label}</span>
          <span className="param-key">{keyText}</span>
        </div>
        <select
          className="field-select"
          data-setting={key}
          aria-label={label}
          value={String(settings[key] ?? '')}
          disabled={extraDisabled}
          onChange={(e) => onChange({ [key]: e.target.value } as Partial<ConversionSettings>)}
          style={{ minWidth: 140, width: 'auto' }}
        >
          {options.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
      </div>
    );
  }

  function renderSwitchRow(
    key:
      | 'tables'
      | 'strikethrough'
      | 'taskListItems'
      | 'keepImages'
      | 'removeEmptyLinks'
      | 'keepMediaPlaceholders'
      | 'keepAllTabs'
      | 'denoiseHiddenFloat'
      | 'denoiseFeatureDensity'
      | 'keepMathLatex'
      | 'smartCodeBlock'
      | 'tableSafety'
      | 'stripZeroWidth',
    label: string,
    desc: string,
    ariaLabel?: string,
  ) {
    const checked = Boolean(settings[key]);
    return (
      <div className="param-switch" key={key}>
        <div>
          <span className="param-name">{label}</span>
          <span className="param-key">{desc}</span>
        </div>
        <label className="checkbox-row">
          <input
            type="checkbox"
            checked={checked}
            data-setting={key}
            aria-label={ariaLabel || `${label}（${key}）`}
            onChange={(e) => onChange({ [key]: e.target.checked })}
          />
          <span>{checked ? '开启' : '关闭'}</span>
        </label>
      </div>
    );
  }

  return (
    <>
      <div className={`drawer-backdrop${open ? ' is-open' : ''}`} onClick={onClose} aria-hidden="true" />
      <aside
        id="advanced-drawer"
        className={`drawer-panel${open ? ' is-open' : ''}`}
        data-testid="advanced-drawer"
        role="dialog"
        aria-modal="true"
        aria-labelledby="drawer-title"
        aria-hidden={!open}
        style={{ width: 'min(540px, 94vw)', maxWidth: '560px' }}
      >
        <div className="drawer-header">
          <div>
            <h3 className="drawer-title" id="drawer-title">
              高级设置（转换与去噪参数）
            </h3>
            <p className="drawer-sub">参数变更仅在本地实时重算，不重新抓取网页；会话内选择器与排除栈不持久化。</p>
          </div>
          <div className="drawer-header-actions" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <button type="button" className="btn btn-secondary btn-sm" data-role="reset-preset" onClick={onResetDefaults}>
              恢复默认安全预设
            </button>
            <button type="button" className="btn btn-ghost btn-sm" aria-label="关闭高级设置" onClick={onClose}>
              ×
            </button>
          </div>
        </div>

        <div className="drawer-apply-wrap">
          <div className={`drawer-apply-bar${isRecomputing ? '' : ' applied'}`} data-testid="drawer-apply-bar">
            <span>{isRecomputing ? '正在应用参数并本地重算…' : '参数已就绪 · 修改后实时本地重算'}</span>
          </div>
        </div>

        <div className="drawer-body">
          <div className="drawer-form">
            <details className="drawer-group" open>
              <summary>1. 预设与基础排版（Turndown）</summary>
              <div className="drawer-group-body">
                {renderSelectRow('preset', '参数预设方案', 'preset · 修改任一项自动标记 custom', [
                  { value: 'default-gfm', label: '默认（GFM 标准）' },
                  { value: 'concise', label: '简洁文档' },
                  { value: 'custom', label: '自定义' },
                ])}
                {renderSelectRow('bulletListMarker', '列表符号', "bulletListMarker（默认显式 '-'）", [
                  { value: '-', label: '-' },
                  { value: '*', label: '*' },
                  { value: '+', label: '+' },
                ])}
                {renderSelectRow('headingStyle', '标题样式', 'headingStyle', [
                  { value: 'atx', label: 'atx（# 标题）' },
                  { value: 'setext', label: 'setext（下划线标题）' },
                ])}
                <div className="param-row">
                  <div>
                    <span className="param-name">代码块样式</span>
                    <span className="param-key">codeBlockStyle · 缩进块不支持语言标记</span>
                  </div>
                  <div>
                    <select
                      className="field-select"
                      data-setting="codeBlockStyle"
                      aria-label="代码块样式"
                      value={settings.codeBlockStyle}
                      onChange={(e) => onChange({ codeBlockStyle: e.target.value as ConversionSettings['codeBlockStyle'] })}
                    >
                      <option value="fenced">fenced（围栏代码块）</option>
                      <option value="indented">indented（缩进块）</option>
                    </select>
                    {settings.codeBlockStyle === 'indented' ? (
                      <p className="mt-1 mb-0 text-xs text-amber-700" data-testid="code-block-indented-note">
                        缩进代码块不支持语言标记提示，将不输出围栏语言标签。
                      </p>
                    ) : null}
                  </div>
                </div>

                <div className="param-row">
                  <div>
                    <span className="param-name">斜体与加粗符号</span>
                    <span className="param-key">emDelimiter / strongDelimiter</span>
                  </div>
                  <div style={{ display: 'flex', gap: 6 }}>
                    <select
                      className="field-select"
                      data-setting="emDelimiter"
                      aria-label="斜体符号"
                      value={settings.emDelimiter}
                      onChange={(e) => onChange({ emDelimiter: e.target.value as ConversionSettings['emDelimiter'] })}
                    >
                      <option value="_">_</option>
                      <option value="*">*</option>
                    </select>
                    <select
                      className="field-select"
                      data-setting="strongDelimiter"
                      aria-label="加粗符号"
                      value={settings.strongDelimiter}
                      onChange={(e) => onChange({ strongDelimiter: e.target.value as ConversionSettings['strongDelimiter'] })}
                    >
                      <option value="**">**</option>
                      <option value="__">__</option>
                    </select>
                  </div>
                </div>

                <div className="param-row">
                  <div>
                    <span className="param-name">链接样式与引用格式</span>
                    <span className="param-key">linkStyle / linkReferenceStyle（引用式才启用右项）</span>
                  </div>
                  <div style={{ display: 'flex', gap: 6 }}>
                    <select
                      className="field-select"
                      data-setting="linkStyle"
                      aria-label="链接样式"
                      value={settings.linkStyle}
                      onChange={(e) => onChange({ linkStyle: e.target.value as ConversionSettings['linkStyle'] })}
                    >
                      <option value="inlined">inlined</option>
                      <option value="referenced">referenced</option>
                    </select>
                    <select
                      className="field-select"
                      id="sel-link-ref"
                      data-setting="linkReferenceStyle"
                      aria-label="引用链接格式"
                      value={settings.linkReferenceStyle}
                      disabled={settings.linkStyle !== 'referenced'}
                      onChange={(e) => onChange({ linkReferenceStyle: e.target.value as ConversionSettings['linkReferenceStyle'] })}
                    >
                      <option value="full">full</option>
                      <option value="collapsed">collapsed</option>
                      <option value="shortcut">shortcut</option>
                    </select>
                  </div>
                </div>

                {renderSelectRow('hr', '水平分割线', 'hr', [
                  { value: '---', label: '---' },
                  { value: '***', label: '***' },
                  { value: '___', label: '___' },
                ])}
              </div>
            </details>

            <details className="drawer-group" open>
              <summary>2. GFM 与内容保留开关</summary>
              <div className="drawer-group-body">
                {renderSwitchRow('tables', '表格 GFM', 'tables（默认开；关时表格降级为文本行）', '表格开关')}
                {renderSwitchRow('strikethrough', '删除线', 'strikethrough（默认开，输出 ~~删除线~~）', '删除线开关')}
                {renderSwitchRow('taskListItems', '任务列表', 'taskListItems（默认开，输出 - [x] 任务项）', '任务列表开关')}
                {renderSwitchRow('keepImages', '保留正文图片', 'keepImages（关闭则不输出图片语法也不下载未引用图片）', '保留图片开关')}
                {renderSwitchRow('removeEmptyLinks', '清理空锚点链接', 'removeEmptyLinks（移除空链接文本与空 href）', '清理空锚点链接开关')}
                {renderSwitchRow('keepMediaPlaceholders', '白名单媒体占位', 'keepMediaPlaceholders（保留白名单视频/音频占位链接）', '媒体占位开关')}
                {renderSwitchRow('keepAllTabs', '选项卡内容全保留', 'keepAllTabs（默认关仅留激活面板；开启补标签小标题）', 'keepAllTabs 开关')}
              </div>
            </details>

            <details className="drawer-group" open>
              <summary>3. 自动去噪子开关</summary>
              <div className="drawer-group-body">
                {renderSwitchRow(
                  'denoiseHiddenFloat',
                  '悬浮与挂件过滤',
                  'denoiseHiddenFloat · 悬浮与挂件过滤及短无障碍标签清理（关闭仅保留挂件对照，不影响隐藏重复副本清理底线）',
                  '悬浮与挂件过滤（denoiseHiddenFloat）',
                )}
                {renderSwitchRow(
                  'denoiseFeatureDensity',
                  '特征与链接密度去噪',
                  'denoiseFeatureDensity · 分词特征与链接密度去噪（关闭减少特征词根裁剪）',
                  '特征与链接密度去噪（denoiseFeatureDensity）',
                )}
              </div>
            </details>

            <details className="drawer-group" open>
              <summary>4. 转换正确性开关（默认全开）</summary>
              <div className="drawer-group-body">
                <div className="param-switch">
                  <div>
                    <span className="param-name">公式转 LaTeX</span>
                    <span className="param-key">keepMathLatex · 关闭时公式可能显示为纯文本</span>
                    {!settings.keepMathLatex ? (
                      <span className="block text-xs text-amber-700" data-testid="keep-math-latex-off-note">
                        当前已关闭公式 LaTeX：公式可能显示为纯文本。
                      </span>
                    ) : null}
                  </div>
                  <label className="checkbox-row">
                    <input
                      type="checkbox"
                      checked={settings.keepMathLatex}
                      data-setting="keepMathLatex"
                      aria-label="公式转 LaTeX（keepMathLatex）"
                      onChange={(e) => onChange({ keepMathLatex: e.target.checked })}
                    />
                    <span>{settings.keepMathLatex ? '开启' : '关闭'}</span>
                  </label>
                </div>
                {renderSwitchRow('smartCodeBlock', '智能代码块', 'smartCodeBlock（去行号/复制按钮并保留语言标记）', '智能代码块（smartCodeBlock）')}
                {renderSwitchRow('tableSafety', '表格防错列保护', 'tableSafety（单元格换行转 br、竖线转义）', '表格防错列保护（tableSafety）')}
                {renderSwitchRow('stripZeroWidth', '零宽字符清理', 'stripZeroWidth（清理零宽不可见字符）', '零宽字符清理（stripZeroWidth）')}
              </div>
            </details>

            <details className="drawer-group" open>
              <summary>5. 手输 CSS 忽略规则（customCssSelectors）</summary>
              <div className="drawer-group-body" style={{ paddingTop: 12 }}>
                <label className="label" htmlFor="custom-css-selectors">
                  忽略选择器（每行或逗号分隔一条，非法项标红跳过）
                </label>
                <textarea
                  id="custom-css-selectors"
                  data-setting="customCssSelectors"
                  className={`field-textarea${cssParsed.invalid.length > 0 ? ' is-invalid' : ''}`}
                  placeholder={'.promo-card\n.side-banner'}
                  value={cssDraft}
                  aria-invalid={cssParsed.invalid.length > 0}
                  aria-describedby="custom-css-hint"
                  onChange={(e) => emitCssDraft(e.target.value)}
                  style={{ minHeight: 78, fontFamily: 'var(--font-mono)' }}
                />
                {cssParsed.invalid.length > 0 ? (
                  <div className="mt-2 text-xs text-red-600" data-testid="custom-css-errors" role="alert">
                    <span className="badge badge-error mr-1">INVALID_SELECTOR</span>
                    以下选择器语法非法已跳过：
                    <ul className="mt-1 mb-0 list-disc pl-5 font-mono">
                      {cssParsed.invalid.map((bad, idx) => (
                        <li key={`${bad}-${idx}`} className="text-red-600">
                          {bad}
                        </li>
                      ))}
                    </ul>
                  </div>
                ) : null}
                <p className="muted mt-1.5 mb-0 text-xs" id="custom-css-hint">
                  提示：手输规则为浅灰「手动 CSS 忽略」标记；换文档自动清空；点选「全部重置」不会清除手输规则。
                </p>
              </div>
            </details>
          </div>
        </div>

        <div className="drawer-footer">
          <span className="muted">会话选择器：includeSelector / pickedExcludeStack / customCssSelectors</span>
          <button type="button" className="btn btn-primary" onClick={onClose}>
            完成
          </button>
        </div>
      </aside>
    </>
  );
}
