export interface ElementStyleSnapshot {
  display: string;
  visibility: string;
  contentVisibility: string;
  opacity: number;
  position: string;
  top: number;
  bottom: number;
  left: number;
  right: number;
  width: number;
  height: number;
}

export interface StyleProbe {
  captureBatch(els: readonly Element[], doc: Document): Map<Element, ElementStyleSnapshot>;
}

export const DEFAULT_STYLE_SNAPSHOT: Readonly<ElementStyleSnapshot> = Object.freeze({
  display: 'block',
  visibility: 'visible',
  contentVisibility: 'visible',
  opacity: 1,
  position: 'static',
  top: 0,
  bottom: 0,
  left: 0,
  right: 0,
  width: 100,
  height: 100,
});

export function makeStyleSnapshot(partial: Partial<ElementStyleSnapshot> = {}): ElementStyleSnapshot {
  return { ...DEFAULT_STYLE_SNAPSHOT, ...partial };
}

/**
 * 读取 top/left 为相对视口左上偏移，bottom/right 为相对视口下/右边缘偏移（视口高取基准视口高度）。
 * 读取阶段零 DOM 写入，所有节点先采集完毕再返回 Map。
 */
export function createBrowserStyleProbe(win: Window): StyleProbe {
  return {
    captureBatch(els: readonly Element[], doc: Document): Map<Element, ElementStyleSnapshot> {
      const view = (doc && doc.defaultView) || win;
      const viewHeight = view && view.innerHeight > 0 ? view.innerHeight : 800;
      const viewWidth = view && view.innerWidth > 0 ? view.innerWidth : 1280;
      const raw: Array<[Element, ElementStyleSnapshot]> = [];
      for (const el of els) {
        if (el.nodeType !== 1) continue;
        const cs = view.getComputedStyle(el);
        const rect = (el as HTMLElement).getBoundingClientRect();
        const opacity = Number.parseFloat(cs.opacity);
        const contentVis = (cs as CSSStyleDeclaration & { contentVisibility?: string }).contentVisibility;
        raw.push([
          el,
          {
            display: cs.display || 'block',
            visibility: cs.visibility || 'visible',
            contentVisibility: contentVis || 'visible',
            opacity: Number.isNaN(opacity) ? 1 : opacity,
            position: cs.position || 'static',
            top: rect.top,
            bottom: viewHeight - rect.bottom,
            left: rect.left,
            right: viewWidth - rect.right,
            width: rect.width,
            height: rect.height,
          },
        ]);
      }
      return new Map<Element, ElementStyleSnapshot>(raw);
    },
  };
}

export function createSnapshotMapStyleProbe(map: Map<Element, ElementStyleSnapshot>): StyleProbe {
  return {
    captureBatch(els: readonly Element[]): Map<Element, ElementStyleSnapshot> {
      const out = new Map<Element, ElementStyleSnapshot>();
      for (const el of els) {
        const snap = map.get(el);
        if (snap) out.set(el, { ...snap });
      }
      return out;
    },
  };
}

/**
 * 便捷构造快照注入探针：map 未显式列出的元素回退到 fallback 或快照回调（避免 jsdom 0×0 矩形误伤）。
 */
export function createFallbackStyleProbe(
  map: Map<Element, ElementStyleSnapshot>,
  fallback: Partial<ElementStyleSnapshot> | ((el: Element) => Partial<ElementStyleSnapshot> | undefined) = {},
): StyleProbe {
  return {
    captureBatch(els: readonly Element[]): Map<Element, ElementStyleSnapshot> {
      const out = new Map<Element, ElementStyleSnapshot>();
      for (const el of els) {
        const hit = map.get(el);
        const fb = typeof fallback === 'function' ? fallback(el) : fallback;
        out.set(el, makeStyleSnapshot({ ...(fb || {}), ...(hit || {}) }));
      }
      return out;
    },
  };
}
