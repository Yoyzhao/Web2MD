import type { ImageAsset } from '../../types/models';
import { getDataUri } from './imageDataStore';

export interface MarkdownImageRef {
  target: string;
  alt: string;
}

export interface ImageModeMapOptions {
  oldAssets?: ImageAsset[];
  targetAliases?: Record<string, string>;
}

function isAsciiPunct(ch: string): boolean {
  const c = ch.charCodeAt(0);
  return (c >= 33 && c <= 47) || (c >= 58 && c <= 64) || (c >= 91 && c <= 96) || (c >= 123 && c <= 126);
}

function unescapeMd(raw: string): string {
  let out = '';
  for (let i = 0; i < raw.length; i++) {
    if (raw[i] === '\\' && i + 1 < raw.length && isAsciiPunct(raw[i + 1])) {
      out += raw[i + 1];
      i++;
    } else {
      out += raw[i];
    }
  }
  return out;
}

function isSpaceOrTab(ch: string): boolean {
  return ch === ' ' || ch === '\t';
}

interface ParsedTargetSpan {
  targetRaw: string;
  rawTargetStart: number;
  rawTargetEnd: number;
  afterTarget: number;
}

function parseInlineImageTarget(seg: string, openParenIdx: number): ParsedTargetSpan | null {
  let p = openParenIdx + 1;
  while (isSpaceOrTab(seg[p] || '')) p++;

  if (seg[p] === '<') {
    let q = p + 1;
    while (q < seg.length) {
      if (seg[q] === '\\') {
        q += 2;
        continue;
      }
      if (seg[q] === '>') {
        return { targetRaw: seg.slice(p + 1, q), rawTargetStart: p + 1, rawTargetEnd: q, afterTarget: q + 1 };
      }
      if (seg[q] === '\n') return null;
      q++;
    }
    return null;
  }

  let q = p;
  let parenDepth = 0;
  while (q < seg.length) {
    const cq = seg[q];
    if (cq === '\\') {
      q += 2;
      continue;
    }
    if (cq === '(') parenDepth++;
    else if (cq === ')') {
      if (parenDepth === 0) break;
      parenDepth--;
    } else if (cq === ' ' || cq === '\t' || cq === '\n') {
      break;
    }
    q++;
  }
  return { targetRaw: seg.slice(p, q), rawTargetStart: p, rawTargetEnd: q, afterTarget: q };
}

/**
 * 解析非围栏/非缩进代码区段内的行内图片 token ![alt](target "title")：
 * 跳过行内反引号代码与反斜杠转义，支持 alt 内嵌套方括号、<...> 包裹目标、括号深度配对与可选 title。
 */
function transformTextSegment(
  seg: string,
  resolve: (target: string, alt: string) => string | null,
): string {
  let out = '';
  let lastCopy = 0;
  let i = 0;

  while (i < seg.length) {
    const ch = seg[i];

    // 反斜杠转义：跳过被转义的下一个字符（\![ 不视为图片定界）
    if (ch === '\\') {
      i += 2;
      continue;
    }

    // 行内代码 span：按连续反引号长度精确配对跳过
    if (ch === '`') {
      let run = 0;
      while (seg[i + run] === '`') run++;
      let j = i + run;
      let closedEnd = -1;
      while (j < seg.length) {
        if (seg[j] !== '`') {
          j++;
          continue;
        }
        let r2 = 0;
        while (seg[j + r2] === '`') r2++;
        if (r2 === run) {
          closedEnd = j + run;
          break;
        }
        j += r2;
      }
      i = closedEnd >= 0 ? closedEnd : i + run;
      continue;
    }

    if (ch !== '!' || seg[i + 1] !== '[') {
      i++;
      continue;
    }

    // 解析 alt 方括号配对（支持单层/多层嵌套与转义括号）
    let depth = 1;
    let j = i + 2;
    while (j < seg.length && depth > 0) {
      const cj = seg[j];
      if (cj === '\\') {
        j += 2;
        continue;
      }
      if (cj === '[') depth++;
      else if (cj === ']') depth--;
      j++;
    }
    if (depth !== 0) {
      i++;
      continue;
    }
    const closeBracketIdx = j - 1;
    const altRaw = seg.slice(i + 2, closeBracketIdx);

    // CommonMark 行内图片要求 ]( 紧邻
    if (seg[j] !== '(') {
      i = j;
      continue;
    }

    // 解析目标 target
    const targetSpan = parseInlineImageTarget(seg, j);
    if (!targetSpan) {
      i++;
      continue;
    }
    const { targetRaw, rawTargetStart, rawTargetEnd, afterTarget } = targetSpan;
    const wasAngleWrapped = seg[rawTargetStart - 1] === '<';

    // 跳过空白并解析可选 title 与闭合右括号
    let wsEnd = afterTarget;
    while (wsEnd < seg.length && (isSpaceOrTab(seg[wsEnd]) || seg[wsEnd] === '\n')) wsEnd++;

    let end = -1;
    if (seg[wsEnd] === ')') {
      end = wsEnd + 1;
    } else if (wsEnd > afterTarget) {
      const opener = seg[wsEnd];
      const closer = opener === '"' ? '"' : opener === "'" ? "'" : opener === '(' ? ')' : '';
      if (closer) {
        let t = wsEnd + 1;
        let titleClose = -1;
        while (t < seg.length) {
          if (seg[t] === '\\') {
            t += 2;
            continue;
          }
          if (seg[t] === closer) {
            titleClose = t;
            break;
          }
          t++;
        }
        if (titleClose >= 0) {
          let afterTitle = titleClose + 1;
          while (afterTitle < seg.length && (isSpaceOrTab(seg[afterTitle]) || seg[afterTitle] === '\n')) afterTitle++;
          if (seg[afterTitle] === ')') end = afterTitle + 1;
        }
      }
    }

    if (end < 0) {
      i = j + 1;
      continue;
    }

    const targetUnescaped = unescapeMd(targetRaw);
    const altText = unescapeMd(altRaw);
    const decision = resolve(targetUnescaped, altText);

    if (decision !== null && decision !== undefined) {
      out += seg.slice(lastCopy, i);
      if (decision !== '') {
        const needsAngle = /\s/.test(decision) && !wasAngleWrapped;
        const formattedTarget = needsAngle ? `<${decision}>` : decision;
        // 仅替换目标区间，token 前缀（含 alt 原文与尖括号）与后缀（含 title 与闭合括号）逐字保留
        out += seg.slice(i, rawTargetStart) + formattedTarget + seg.slice(rawTargetEnd, end);
      }
      lastCopy = end;
    }
    i = end;
  }

  out += seg.slice(lastCopy);
  return out;
}

function splitByFencedAndIndentedCode(markdown: string): Array<{ isCode: boolean; text: string }> {
  const lines = markdown.split('\n');
  const segments: Array<{ isCode: boolean; text: string }> = [];
  let bufMode: 'code' | 'text' | null = null;
  let buffer: string[] = [];
  let fenceChar = '';
  let fenceLen = 0;
  let inFence = false;
  let inIndentedCode = false;
  let prevBlank = true;

  const pushLine = (line: string, mode: 'code' | 'text') => {
    if (bufMode !== mode) {
      if (buffer.length > 0 && bufMode !== null) {
        segments.push({ isCode: bufMode === 'code', text: buffer.join('\n') });
      }
      buffer = [];
      bufMode = mode;
    }
    buffer.push(line);
  };

  for (let idx = 0; idx < lines.length; idx++) {
    const line = lines[idx];
    const leading = line.match(/^ {0,3}/)?.[0].length ?? 0;
    const rest = line.slice(leading);

    if (inFence) {
      pushLine(line, 'code');
      const m = rest.match(/^(`+|~+)(.*)$/);
      if (m) {
        const run = m[1];
        const tail = m[2] || '';
        if (run[0] === fenceChar && run.length >= fenceLen && /^[ \t]*$/.test(tail)) {
          inFence = false;
          fenceChar = '';
          fenceLen = 0;
        }
      }
      prevBlank = line.trim() === '';
      continue;
    }

    // 开启围栏判定（行首 ≤3 空格后连续 ≥3 个 ` 或 ~）
    const openMatch = rest.match(/^(`{3,}|~{3,})(.*)$/);
    if (openMatch && !(openMatch[1][0] === '`' && (openMatch[2] || '').includes('`'))) {
      inFence = true;
      fenceChar = openMatch[1][0];
      fenceLen = openMatch[1].length;
      inIndentedCode = false;
      pushLine(line, 'code');
      prevBlank = false;
      continue;
    }

    // 缩进代码块判定（不在段落延续中：前行为空行或已处于缩进代码块）
    const isIndentedLine = /^ {4}|\t/.test(line);
    if ((isIndentedLine && (prevBlank || inIndentedCode)) || (inIndentedCode && line.trim() === '')) {
      inIndentedCode = true;
      pushLine(line, 'code');
      prevBlank = line.trim() === '';
      continue;
    }

    inIndentedCode = false;
    pushLine(line, 'text');
    prevBlank = line.trim() === '';
  }

  if (buffer.length > 0 && bufMode !== null) {
    segments.push({ isCode: bufMode === 'code', text: buffer.join('\n') });
  }
  return segments;
}

/**
 * 词法级图片目标替换：跳过围栏代码块、缩进代码块与行内代码，仅处理真实 ![alt](...) 节点。
 * resolve 返回 null/undefined 保持原样，'' 移除整个图片 token，其他字符串仅替换目标并保留 title。
 */
export function replaceImageTargets(markdown: string, resolve: (target: string, alt: string) => string | null): string {
  if (!markdown) return markdown;
  const segments = splitByFencedAndIndentedCode(markdown.replace(/\r\n/g, '\n'));
  return segments.map((seg) => (seg.isCode ? seg.text : transformTextSegment(seg.text, resolve))).join('\n');
}

/**
 * 收集 Markdown 中全部非代码图片引用（与 replaceImageTargets 同一词法口径）。
 */
export function collectMarkdownImages(markdown: string): MarkdownImageRef[] {
  const refs: MarkdownImageRef[] = [];
  replaceImageTargets(markdown, (target, alt) => {
    refs.push({ target, alt });
    return null;
  });
  return refs;
}

function findAssetForTarget(target: string, assets: ImageAsset[], options: ImageModeMapOptions): ImageAsset | null {
  const toCurrent = (a: ImageAsset): ImageAsset => assets.find((cur) => cur.imageId === a.imageId) || a;

  // 1. 精确 localPath 匹配（先当前 assets 再 oldAssets，覆盖重下后 localPath 变更，命中旧记录时归并回最新资产状态）
  for (const a of assets) {
    if (a.localPath && a.localPath === target) return a;
  }
  for (const a of options.oldAssets || []) {
    if (a.localPath && a.localPath === target) return toCurrent(a);
  }

  // 2. targetAliases（原始 token 引用串 → imageId）
  const aliasMap = options.targetAliases;
  if (aliasMap && Object.prototype.hasOwnProperty.call(aliasMap, target)) {
    const id = aliasMap[target];
    const found = assets.find((a) => a.imageId === id) || (options.oldAssets || []).find((a) => a.imageId === id);
    if (found) return toCurrent(found);
  }

  // 3. originalUrl / url sourceRef.key 精确匹配
  for (const pool of [assets, options.oldAssets || []]) {
    for (const a of pool) {
      if (a.originalUrl && a.originalUrl === target) return toCurrent(a);
      if (a.sourceRef.type === 'url' && a.sourceRef.key === target) return toCurrent(a);
    }
  }

  // 4. data 图片：当前 token 为完整 data: URI 时匹配旁表内容
  if (target.startsWith('data:')) {
    for (const pool of [assets, options.oldAssets || []]) {
      for (const a of pool) {
        if (a.sourceRef.type === 'data' && getDataUri(a.sourceRef.key) === target) return toCurrent(a);
      }
    }
  }
  return null;
}

function onlineTargetForAsset(asset: ImageAsset, currentTarget: string): string | null {
  if (asset.originalUrl) return asset.originalUrl !== currentTarget ? asset.originalUrl : null;
  if (asset.sourceRef.type === 'data') {
    const dataUri = getDataUri(asset.sourceRef.key);
    if (dataUri) return dataUri !== currentTarget ? dataUri : null;
  }
  // resource 类型无可还原 online 地址时保持原引用不动
  return null;
}

/**
 * online/local 双向无损图片模式映射：只改真实图片 token 目标，不动手改正文与代码块。
 * local 仅把 ready 且有 localPath 的资产写为 localPath，其余保留原目标；online 将已映射 localPath 还原原引用。
 */
export function mapImageTargetsForMode(
  markdown: string,
  assets: ImageAsset[],
  imageMode: 'online' | 'local',
  options: ImageModeMapOptions = {},
): string {
  if (!markdown) return markdown;
  return replaceImageTargets(markdown, (target) => {
    const asset = findAssetForTarget(target, assets, options);
    if (!asset) return null;

    if (imageMode === 'local') {
      if (asset.status === 'ready' && asset.localPath) {
        return asset.localPath !== target ? asset.localPath : null;
      }
      // pending/downloading/failed 若当前目标仍是该资产此前的 localPath（例如重试转 failed 后回执归并），
      // 必须回退为原在线 URL / 内嵌 data URI，绝不残留 images/ 死链；原本就是在线目标则保持不变。
      if (target.startsWith('images/')) {
        return onlineTargetForAsset(asset, target);
      }
      return null;
    }

    return onlineTargetForAsset(asset, target);
  });
}

/**
 * 显式移除失败图片语法（供用户在确认弹窗点击“移除失败图片引用”后调用），返回新文本与移除数量。
 */
export function removeFailedImageTargets(
  markdown: string,
  assets: ImageAsset[],
): { markdown: string; removedCount: number } {
  let removedCount = 0;
  const next = replaceImageTargets(markdown, (target) => {
    const asset = findAssetForTarget(target, assets, {});
    if (asset && asset.status === 'failed') {
      removedCount++;
      return '';
    }
    return null;
  });
  return { markdown: next, removedCount };
}
