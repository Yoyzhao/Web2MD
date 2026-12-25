import type { RemovedRegion, RemovedRegionCategory } from '../../types/models';

export type OverlayClickBehavior = 'remove-exclude' | 'open-css-settings' | 'show-explanation';

export interface OverlayStyle {
  colorClass: 'mark-auto' | 'mark-manual';
  badgeText: string;
  clickableBehavior: OverlayClickBehavior;
}

export interface OverlayExplanation {
  uid: string;
  category: RemovedRegionCategory | 'outside-lock-supplement';
  badgeText: string;
  reasonLabel: string;
  advice: string;
  excludeSelector?: string | null;
}

export interface OverlayManagerCallbacks {
  /** 仅 manual 红色点选排除标记点击时调用（交外层走 dirty 确认移除规则）。 */
  onRemoveExclude?: (selector: string | null, uid: string) => void;
  /** manual-css 说明卡中用户点击「编辑手输 CSS」按钮时调用。 */
  onOpenCssSettings?: (selector: string | null) => void;
  /** 任意说明卡弹出时同步通知（浅灰/manual-css 点击只出说明，绝不直接改转换状态）。 */
  onExplain?: (info: OverlayExplanation) => void;
}

export interface OverlayManagerOptions {
  container: HTMLElement;
  iframe: HTMLIFrameElement;
  sandbox: string;
  removedRegions?: RemovedRegion[];
  pickedExcludeStack?: string[];
  includeTargetUid?: string | null;
  includeSelector?: string;
  enabled?: boolean;
  callbacks?: OverlayManagerCallbacks;
}

const VIRTUALIZATION_THRESHOLD = 500;

/**
 * 9 枚举 → 颜色/角标/点击行为纯映射：manual 红斜纹可恢复排除；manual-css 浅灰蓝“手动 CSS 忽略”只提示编辑入口；其余浅灰只弹说明。
 */
export function styleForCategory(region: RemovedRegion): OverlayStyle {
  switch (region.category) {
    case 'manual':
      return { colorClass: 'mark-manual', badgeText: '已排除', clickableBehavior: 'remove-exclude' };
    case 'manual-css':
      return { colorClass: 'mark-auto', badgeText: '手动 CSS 忽略', clickableBehavior: 'open-css-settings' };
    case 'outside-lock':
      return { colorClass: 'mark-auto', badgeText: '未在选取范围内', clickableBehavior: 'show-explanation' };
    case 'scope':
    case 'hidden':
    case 'float':
    case 'feature':
    case 'link-density':
    case 'structure':
      return { colorClass: 'mark-auto', badgeText: region.reasonLabel || '已去噪', clickableBehavior: 'show-explanation' };
    default:
      return { colorClass: 'mark-auto', badgeText: region.reasonLabel || '未进入转换', clickableBehavior: 'show-explanation' };
  }
}

function adviceForCategory(category: RemovedRegionCategory | 'outside-lock-supplement', reasonLabel: string): string {
  switch (category) {
    case 'manual-css':
      return `命中手输 CSS 忽略规则${reasonLabel ? `（${reasonLabel}）` : ''}。可在下方按钮跳转高级设置修改手输 CSS 列表，此处不会直接删除规则。`;
    case 'outside-lock':
    case 'outside-lock-supplement':
      return '该区域不在当前点选正文锁定范围内。点击工具条锁定徽标 × 解除锁定，或重新「点选正文」选择更大容器即可找回。';
    case 'scope':
      return `${reasonLabel}（Readability 正文范围外或未激活选项卡面板）。可切换到「全文去噪」保留多栏正文，或在高级设置开启「包含全部选项卡」。`;
    case 'hidden':
      return `${reasonLabel}（隐藏重复副本）。为防止内容重复默认清理；若确认正文缺失可切换「原始全文」对照检查。`;
    case 'float':
      return `${reasonLabel}（悬浮窗/挂件）。可在高级设置关闭「悬浮与挂件过滤」开关找回挂件内容。`;
    case 'feature':
    case 'link-density':
      return `${reasonLabel}。可在高级设置关闭「分词特征与链接密度去噪」开关，或切换「全文去噪」/「原始全文」找回。`;
    case 'structure':
      return `${reasonLabel}（导航/侧栏/页脚等外围结构）。可切换到「原始全文」查看完整外围结构。`;
    default:
      return `${reasonLabel}。可调整内容模式三档或在高级设置微调去噪参数找回。`;
  }
}

function escapeUid(uid: string): string {
  if (typeof CSS !== 'undefined' && typeof CSS.escape === 'function') return CSS.escape(uid);
  return String(uid).replace(/[^a-zA-Z0-9_-]/g, '\\$&');
}

function readIframeDocument(iframe: HTMLIFrameElement, sandbox: string): Document | null {
  if (sandbox !== 'allow-same-origin') return null;
  try {
    return iframe.contentDocument;
  } catch {
    return null;
  }
}

function applyRect(el: HTMLElement, left: number, top: number, width: number, height: number): void {
  el.style.left = `${Math.round(left)}px`;
  el.style.top = `${Math.round(top)}px`;
  el.style.width = `${Math.max(0, Math.round(width))}px`;
  el.style.height = `${Math.max(0, Math.round(height))}px`;
}

function intersectsViewport(rect: DOMRect, viewW: number, viewH: number): boolean {
  return rect.bottom >= 0 && rect.top <= viewH && rect.right >= 0 && rect.left <= viewW;
}

/**
 * 父容器绝对定位三色覆盖层管理器：不修改 iframe 内部 DOM，所有监听器与 rAF 登记入 cleanups，销毁时 100% 解绑清空。
 */
export class OverlayManager {
  private readonly container: HTMLElement;
  private readonly iframe: HTMLIFrameElement;
  private sandbox: string;
  private removedRegions: RemovedRegion[];
  private pickedExcludeStack: string[];
  private includeTargetUid: string | null;
  private includeSelector: string;
  private enabled: boolean;
  private callbacks: OverlayManagerCallbacks;
  private readonly callbacksRef: { current: OverlayManagerCallbacks };

  private overlayRoot: HTMLDivElement | null = null;
  private popoverEl: HTMLElement | null = null;
  private cleanups: Array<() => void> = [];
  private docCleanups: Array<() => void> = [];
  private boundDoc: Document | null = null;
  private rafId: number | null = null;
  private docCheckTimer: ReturnType<typeof setInterval> | null = null;
  private started = false;

  constructor(options: OverlayManagerOptions) {
    this.container = options.container;
    this.iframe = options.iframe;
    this.sandbox = options.sandbox;
    this.removedRegions = options.removedRegions || [];
    this.pickedExcludeStack = options.pickedExcludeStack || [];
    this.includeTargetUid = options.includeTargetUid ?? null;
    this.includeSelector = options.includeSelector || '';
    this.enabled = options.enabled ?? true;
    this.callbacks = options.callbacks || {};
    this.callbacksRef = { current: this.callbacks };
  }

  update(next: Partial<Omit<OverlayManagerOptions, 'container' | 'iframe'>>): void {
    if (next.sandbox !== undefined) this.sandbox = next.sandbox;
    if (next.removedRegions !== undefined) this.removedRegions = next.removedRegions;
    if (next.pickedExcludeStack !== undefined) this.pickedExcludeStack = next.pickedExcludeStack;
    if (next.includeTargetUid !== undefined) this.includeTargetUid = next.includeTargetUid;
    if (next.includeSelector !== undefined) this.includeSelector = next.includeSelector;
    if (next.enabled !== undefined) this.enabled = next.enabled;
    if (next.callbacks !== undefined) {
      this.callbacks = next.callbacks;
      this.callbacksRef.current = next.callbacks;
    }
    if (!this.enabled || this.sandbox !== 'allow-same-origin') {
      this.destroy();
      return;
    }
    if (!this.started) {
      this.start();
      return;
    }
    this.ensureRoot();
    this.bindDocListenersIfNeeded();
    this.drawNow();
  }

  start(): void {
    if (this.started) return;
    if (!this.enabled || this.sandbox !== 'allow-same-origin') return;
    this.started = true;
    this.ensureRoot();
    this.listen(this.iframe, 'load', this.onIframeLoad);
    this.bindDocListenersIfNeeded();
    this.drawNow();
    this.startDocCheckTimer();
  }

  destroy(): void {
    this.teardownListenersAndNodes();
    this.started = false;
  }

  getOverlayRoot(): HTMLDivElement | null {
    return this.overlayRoot;
  }

  getCleanupsCount(): number {
    return this.cleanups.length;
  }

  private canDraw(): boolean {
    return this.enabled && this.sandbox === 'allow-same-origin' && Boolean(readIframeDocument(this.iframe, this.sandbox));
  }

  private onIframeLoad = (): void => {
    if (!this.canDraw()) {
      this.unbindDocOnly();
      if (this.overlayRoot) this.overlayRoot.replaceChildren();
      return;
    }
    this.ensureRoot();
    this.bindDocListenersIfNeeded();
    this.drawNow();
  };

  // srcdoc 异步加载可能把挂载初期的 contentDocument 实例替换为新实例；此处只做文档指针比较，变化才重绑与重绘（页面静止不读布局）
  private startDocCheckTimer(): void {
    if (this.docCheckTimer !== null) return;
    this.docCheckTimer = setInterval(() => {
      if (!this.started || !this.canDraw()) return;
      const currentDoc = readIframeDocument(this.iframe, this.sandbox);
      if (currentDoc !== this.boundDoc) {
        this.bindDocListenersIfNeeded();
        this.drawNow();
      }
    }, 200);
  }

  private scheduleRedraw = (): void => {
    if (this.rafId !== null) return;
    if (typeof requestAnimationFrame === 'function' && typeof cancelAnimationFrame === 'function') {
      this.rafId = requestAnimationFrame(() => {
        this.rafId = null;
        if (this.started && this.canDraw()) this.drawNow();
      });
    } else {
      this.rafId = setTimeout(() => {
        this.rafId = null;
        if (this.started && this.canDraw()) this.drawNow();
      }, 16) as unknown as number;
    }
  };

  private cancelPendingFrame(): void {
    if (this.rafId === null) return;
    if (typeof cancelAnimationFrame === 'function' && typeof requestAnimationFrame === 'function') {
      cancelAnimationFrame(this.rafId);
    } else {
      clearTimeout(this.rafId as unknown as ReturnType<typeof setTimeout>);
    }
    this.rafId = null;
  }

  private listen<K extends string>(target: EventTarget, type: K, handler: EventListener): void {
    target.addEventListener(type, handler, false);
    this.cleanups.push(() => {
      target.removeEventListener(type, handler, false);
    });
  }

  private unbindDocOnly(): void {
    const toRun = this.docCleanups.splice(0).reverse();
    for (const fn of toRun) fn();
    this.boundDoc = null;
  }

  private bindDocListenersIfNeeded(): void {
    if (!this.canDraw()) return;
    const doc = readIframeDocument(this.iframe, this.sandbox);
    if (!doc || doc === this.boundDoc) return;
    this.unbindDocOnly();

    doc.addEventListener('scroll', this.scheduleRedraw, true);
    window.addEventListener('resize', this.scheduleRedraw, false);
    this.boundDoc = doc;

    this.docCleanups.push(
      () => doc.removeEventListener('scroll', this.scheduleRedraw, true),
      () => window.removeEventListener('resize', this.scheduleRedraw, false),
    );
  }

  private ensureRoot(): void {
    if (this.overlayRoot && this.overlayRoot.parentElement === this.container) return;
    const root = document.createElement('div');
    root.className = 'overlay-layer';
    root.setAttribute('data-testid', 'overlay-layer');
    root.setAttribute('aria-label', '去噪标记覆盖层');
    root.style.position = 'absolute';
    root.style.inset = '0';
    root.style.pointerEvents = 'none';
    root.onclick = (e) => this.handleRootClick(e);
    this.overlayRoot = root;
    this.container.appendChild(root);
    this.cleanups.push(() => {
      if (this.overlayRoot === root) this.overlayRoot = null;
      root.onclick = null;
      root.replaceChildren();
      root.remove();
    });
  }

  private teardownListenersAndNodes(): void {
    if (this.docCheckTimer !== null) {
      clearInterval(this.docCheckTimer);
      this.docCheckTimer = null;
    }
    this.cancelPendingFrame();
    this.unbindDocOnly();
    this.boundDoc = null;
    const toRun = this.cleanups.splice(0).reverse();
    for (const fn of toRun) {
      try {
        fn();
      } catch {
        // 单个清理异常不阻断其余清理
      }
    }
    if (this.overlayRoot) {
      this.overlayRoot.replaceChildren();
      this.overlayRoot.remove();
      this.overlayRoot = null;
    }
    this.popoverEl = null;
  }

  private handleRootClick(e: MouseEvent): void {
    const target = e.target as Element | null;
    if (!target || typeof target.closest !== 'function') return;

    if (target.closest('[data-overlay-close="1"]')) {
      e.preventDefault();
      e.stopPropagation();
      this.closePopover();
      return;
    }

    const openCssBtn = target.closest('[data-overlay-open-css="1"]') as HTMLElement | null;
    if (openCssBtn) {
      e.preventDefault();
      e.stopPropagation();
      const selector = openCssBtn.getAttribute('data-selector') || null;
      this.callbacksRef.current.onOpenCssSettings?.(selector);
      return;
    }

    const badge = target.closest(
      'button[data-overlay-region-index], button[data-overlay-outside-uid], button[data-manual-selector]',
    ) as HTMLButtonElement | null;
    if (!badge) return;
    e.preventDefault();
    e.stopPropagation();

    if (badge.hasAttribute('data-manual-selector')) {
      this.closePopover();
      this.callbacksRef.current.onRemoveExclude?.(badge.getAttribute('data-manual-selector'), '');
      return;
    }

    if (badge.hasAttribute('data-overlay-outside-uid')) {
      this.showExplanation({
        uid: badge.getAttribute('data-overlay-outside-uid') || '',
        category: 'outside-lock-supplement',
        badgeText: '未在选取范围内',
        reasonLabel: '位于锁定选取范围之外的顶层容器',
        advice: adviceForCategory('outside-lock-supplement', ''),
      });
      return;
    }

    const idx = Number(badge.getAttribute('data-overlay-region-index'));
    const region = this.removedRegions[idx];
    if (!region) return;
    const style = styleForCategory(region);

    if (style.clickableBehavior === 'remove-exclude') {
      // 唯一会修改点选排除栈的入口：仍交由外层走 dirty 快照确认
      this.closePopover();
      this.callbacksRef.current.onRemoveExclude?.(region.excludeSelector, region.uid);
      return;
    }

    this.showExplanation({
      uid: region.uid,
      category: region.category,
      badgeText: style.badgeText,
      reasonLabel: region.reasonLabel,
      advice: adviceForCategory(region.category, region.reasonLabel),
      excludeSelector: region.excludeSelector,
    });
  }

  private closePopover(): void {
    if (this.popoverEl) {
      this.popoverEl.remove();
      this.popoverEl = null;
    }
  }

  private showExplanation(info: OverlayExplanation): void {
    this.callbacksRef.current.onExplain?.(info);
    if (!this.overlayRoot) return;
    this.closePopover();

    const card = document.createElement('div');
    card.className = 'proto-popover';
    card.setAttribute('data-overlay-popover', '1');
    card.setAttribute('data-uid', info.uid);
    card.style.position = 'absolute';
    card.style.left = '12px';
    card.style.top = '12px';
    card.style.pointerEvents = 'auto';
    card.style.maxWidth = 'min(360px, calc(100% - 24px))';

    const head = document.createElement('div');
    head.className = 'popover-head';
    const title = document.createElement('strong');
    title.textContent = `${info.badgeText} · 原因说明`;
    const closeBtn = document.createElement('button');
    closeBtn.type = 'button';
    closeBtn.className = 'btn btn-sm btn-ghost';
    closeBtn.setAttribute('data-overlay-close', '1');
    closeBtn.setAttribute('aria-label', '关闭标记说明');
    closeBtn.textContent = '×';
    head.append(title, closeBtn);

    const body = document.createElement('div');
    body.className = 'popover-content text-xs leading-relaxed';
    const reasonP = document.createElement('p');
    reasonP.textContent = info.reasonLabel;
    const adviceP = document.createElement('p');
    adviceP.textContent = info.advice;
    body.append(reasonP, adviceP);

    if (info.category === 'manual-css') {
      if (info.excludeSelector) {
        const selCode = document.createElement('code');
        selCode.className = 'block rounded bg-slate-100 p-1.5 font-mono text-[11px] break-all';
        selCode.textContent = info.excludeSelector;
        body.appendChild(selCode);
      }
      const editBtn = document.createElement('button');
      editBtn.type = 'button';
      editBtn.className = 'btn btn-sm btn-primary mt-2';
      editBtn.setAttribute('data-overlay-open-css', '1');
      if (info.excludeSelector) editBtn.setAttribute('data-selector', info.excludeSelector);
      editBtn.textContent = '前往高级设置编辑手输 CSS';
      body.appendChild(editBtn);
    }

    card.append(head, body);
    this.overlayRoot.appendChild(card);
    this.popoverEl = card;
  }

  private drawNow(): void {
    if (!this.started || !this.canDraw()) return;
    this.ensureRoot();
    const root = this.overlayRoot;
    if (!root) return;

    const doc = readIframeDocument(this.iframe, this.sandbox);
    if (!doc) {
      root.replaceChildren();
      return;
    }
    if (doc !== this.boundDoc) {
      this.bindDocListenersIfNeeded();
    }

    this.popoverEl = null;
    const frag = document.createDocumentFragment();

    const iframeRect = this.iframe.getBoundingClientRect();
    const hostRect = this.container.getBoundingClientRect();
    const offsetX = iframeRect.left - hostRect.left;
    const offsetY = iframeRect.top - hostRect.top;
    const viewW = iframeRect.width || doc.documentElement.clientWidth || 1024;
    const viewH = iframeRect.height || doc.documentElement.clientHeight || 800;
    const virtualized = this.removedRegions.length > VIRTUALIZATION_THRESHOLD;

    // 已绘制 uid 集合（避免锁定区外补充与已有 outside-lock 记录重复）
    const coveredUids = new Set<string>();
    const manualSelectorsDrawn = new Set<string>();

    this.removedRegions.forEach((region, index) => {
      const safeUid = escapeUid(region.uid);
      const el = doc.querySelector<HTMLElement>(`[data-w2m-uid="${safeUid}"]`);
      if (!el) return;
      coveredUids.add(region.uid);
      if (region.category === 'manual' && region.excludeSelector) manualSelectorsDrawn.add(region.excludeSelector);
      const rect = el.getBoundingClientRect();
      if (virtualized && !intersectsViewport(rect, viewW, viewH)) return;

      const style = styleForCategory(region);
      const box = document.createElement('div');
      box.className = `mark-box-abs ${style.colorClass}`;
      box.setAttribute('data-overlay-box', region.uid);
      box.setAttribute('data-category', region.category);
      applyRect(box, offsetX + rect.left, offsetY + rect.top, rect.width, rect.height);

      const badge = document.createElement('button');
      badge.type = 'button';
      badge.className = style.colorClass === 'mark-manual' ? 'mark-badge mark-badge-manual' : 'mark-badge';
      badge.textContent = style.badgeText;
      badge.setAttribute('data-overlay-region-index', String(index));
      badge.setAttribute('data-uid', region.uid);
      badge.setAttribute('data-category', region.category);
      badge.style.left = `${Math.round(Math.max(0, offsetX + rect.left))}px`;
      badge.style.top = `${Math.round(Math.max(0, offsetY + rect.top))}px`;
      badge.title = region.reasonLabel;

      frag.append(box, badge);
    });

    // 点选排除栈显示层补齐：确保每条当前排除规则都有对应红斜纹「已排除」标记（即使祖先浅灰记录在上游汇总时被合并），
    // 点击仅走 onRemoveExclude(selector) 请求移除该条排除规则，绝不触碰其他规则。
    for (const selector of this.pickedExcludeStack) {
      if (!selector || manualSelectorsDrawn.has(selector)) continue;
      let matched: NodeListOf<Element>;
      try {
        matched = doc.querySelectorAll(selector);
      } catch {
        continue;
      }
      if (matched.length === 0) continue;
      manualSelectorsDrawn.add(selector);
      Array.from(matched)
        .slice(0, 50)
        .forEach((node) => {
          if (node.nodeType !== 1) return;
          const el = node as HTMLElement;
          const r = el.getBoundingClientRect();
          if (virtualized && !intersectsViewport(r, viewW, viewH)) return;

          const box = document.createElement('div');
          box.className = 'mark-box-abs mark-manual';
          box.setAttribute('data-manual-supplement', '1');
          applyRect(box, offsetX + r.left, offsetY + r.top, r.width, r.height);

          const badge = document.createElement('button');
          badge.type = 'button';
          badge.className = 'mark-badge mark-badge-manual';
          badge.textContent = '已排除';
          badge.setAttribute('data-manual-selector', selector);
          badge.setAttribute('data-category', 'manual');
          badge.title = '点选排除（点击恢复该条规则）';
          badge.style.left = `${Math.round(Math.max(0, offsetX + r.left))}px`;
          badge.style.top = `${Math.round(Math.max(0, offsetY + r.top))}px`;

          frag.append(box, badge);
        });
    }

    // 锁定有效时：绘制锁定根外框 ribbon，并补充锁定根之外面积足够的顶层块级兄弟浅灰覆盖
    const lockUid = this.includeTargetUid && this.includeTargetUid.trim() ? this.includeTargetUid : null;
    if ((this.includeSelector.trim() || lockUid) && doc.body) {
      let lockRoot: HTMLElement | null = null;
      if (lockUid) {
        lockRoot = doc.querySelector<HTMLElement>(`[data-w2m-uid="${escapeUid(lockUid)}"]`);
      }
      if (lockRoot) {
        const lr = lockRoot.getBoundingClientRect();
        if (!virtualized || intersectsViewport(lr, viewW, viewH)) {
          const ribbon = document.createElement('div');
          ribbon.className = 'lock-ribbon';
          ribbon.setAttribute('data-testid', 'lock-ribbon');
          applyRect(ribbon, offsetX + lr.left, offsetY + lr.top, lr.width, lr.height);
          frag.appendChild(ribbon);
        }

        // 收集锁定根祖先链上的同级旁支节点（顶层块级兄弟，不深入内部避免海量节点）
        const outsideCandidates = new Set<Element>();
        const branchChain = new Set<Element>();
        let cursor: HTMLElement | null = lockRoot;
        while (cursor && cursor !== doc.body.parentElement) {
          branchChain.add(cursor);
          const parent: HTMLElement | null = cursor.parentElement;
          if (parent) {
            for (const sibling of Array.from(parent.children)) {
              if (sibling !== cursor && !branchChain.has(sibling) && !sibling.contains(lockRoot)) {
                outsideCandidates.add(sibling);
              }
            }
          }
          cursor = parent;
        }

        outsideCandidates.forEach((el) => {
          const tag = el.tagName.toUpperCase();
          if (['SCRIPT', 'STYLE', 'NOSCRIPT', 'META', 'LINK', 'TEMPLATE'].includes(tag)) return;
          if (el.getAttribute('aria-hidden') === 'true') return;
          const r = el.getBoundingClientRect();
          if (!(r.width > 4 && r.height > 4)) return;
          if (!((el.textContent || '').replace(/\s+/g, '').length > 0)) return;
          if (virtualized && !intersectsViewport(r, viewW, viewH)) return;

          const uidAttr = el.getAttribute('data-w2m-uid') || '';
          if (uidAttr && coveredUids.has(uidAttr)) return;
          if (this.removedRegions.some((rr) => uidAttr && rr.uid === uidAttr)) return;

          const box = document.createElement('div');
          box.className = 'mark-box-abs mark-auto';
          box.setAttribute('data-outside-supplement', '1');
          applyRect(box, offsetX + r.left, offsetY + r.top, r.width, r.height);

          const badge = document.createElement('button');
          badge.type = 'button';
          badge.className = 'mark-badge';
          badge.textContent = '未在选取范围内';
          badge.setAttribute('data-overlay-outside-uid', uidAttr || `el-${indexOfChild(el)}`);
          badge.style.left = `${Math.round(Math.max(0, offsetX + r.left))}px`;
          badge.style.top = `${Math.round(Math.max(0, offsetY + r.top))}px`;

          frag.append(box, badge);
        });
      }
    }

    root.replaceChildren(frag);
  }
}

function indexOfChild(el: Element): number {
  return el.parentElement ? Array.prototype.indexOf.call(el.parentElement.children, el) : 0;
}

export function createOverlayManager(options: OverlayManagerOptions): OverlayManager {
  return new OverlayManager(options);
}
