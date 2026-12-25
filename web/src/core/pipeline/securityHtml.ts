export const CSP_META_CONTENT = "script-src 'none'; object-src 'none'";

export function createCspMeta(doc: Document): HTMLMetaElement {
  const meta = doc.createElement('meta');
  meta.setAttribute('http-equiv', 'Content-Security-Policy');
  meta.setAttribute('content', CSP_META_CONTENT);
  return meta;
}

export function isTexScript(el: Element): 'inline' | 'block' | null {
  if (el.tagName !== 'SCRIPT') return null;
  const rawType = (el.getAttribute('type') || '').replace(/\s+/g, '').toLowerCase();
  if (rawType === 'math/tex') return 'inline';
  if (rawType === 'math/tex;mode=display') return 'block';
  return null;
}

export function stripDangerousAttrs(root: ParentNode): void {
  const els = root.querySelectorAll('*');
  els.forEach((el) => {
    for (const attr of Array.from(el.attributes)) {
      const name = attr.name.toLowerCase();
      if (name.startsWith('on') || name === 'srcdoc') {
        el.removeAttribute(attr.name);
      }
    }
  });
}

/**
 * 由 Step 0 已注入 <base> 与数字 uid 的 sourceDoc 深克隆出用于离屏挂载的 srcdoc 文档：
 * 1) 保留节点以维持两树 data-w2m-uid 集合一致；禁脚本由离屏 iframe sandbox（无脚本权限）与 <head> 首位 CSP meta 双重保证；
 * 2) meta[http-equiv] 去掉 http-equiv 属性防止 meta refresh 自导航/宽松 CSP 干扰（Step 2 在挂载树上删除全部 meta）；
 * 3) 移除 on* 事件属性与 srcdoc 属性，在 <head> 首位插入 CSP meta（CSP 第 1 位、<base> 第 2 位）。
 */
export function buildOffscreenMountDoc(sourceDoc: Document): Document {
  const clone = sourceDoc.cloneNode(true) as Document;
  for (const m of Array.from(clone.querySelectorAll('meta[http-equiv]'))) {
    m.removeAttribute('http-equiv');
    m.setAttribute('data-w2m-equiv-off', '1');
  }
  stripDangerousAttrs(clone);

  let head = clone.head;
  if (!head) {
    head = clone.createElement('head');
    if (clone.documentElement) clone.documentElement.insertBefore(head, clone.documentElement.firstChild);
  }
  head.insertBefore(createCspMeta(clone), head.firstChild);
  return clone;
}

export function serializeSrcdoc(doc: Document): string {
  return '<!DOCTYPE html>' + doc.documentElement.outerHTML;
}

export function hasValidHttpBase(raw: string | null | undefined): boolean {
  if (!raw) return false;
  try {
    const u = new URL(raw);
    return (u.protocol === 'http:' || u.protocol === 'https:') && u.username === '' && u.password === '';
  } catch {
    return false;
  }
}
