import { PIPELINE_LIMITS } from './constants';

export interface OffscreenDocHandle {
  readonly doc: Document;
  readonly iframe: HTMLIFrameElement | null;
}

export interface PipelineDomHost {
  mount(srcdocHtml: string, signal?: AbortSignal): Promise<OffscreenDocHandle>;
  dispose(handle: OffscreenDocHandle): void;
}

/**
 * 浏览器离屏禁脚本宿主：固定 1280×800、仅 allow-same-origin（无脚本执行权限），
 * 外层仅用负坐标移出屏幕，绝不使用 display:none / visibility:hidden / opacity:0（保证计算样式与盒模型有效）。
 */
export function createBrowserIframeDomHost(container: HTMLElement): PipelineDomHost {
  return {
    mount(srcdocHtml: string, signal?: AbortSignal): Promise<OffscreenDocHandle> {
      if (signal?.aborted) {
        return Promise.reject(makeAbortError());
      }
      const doc = container.ownerDocument;
      const iframe = doc.createElement('iframe');
      iframe.setAttribute('sandbox', 'allow-same-origin');
      iframe.setAttribute('aria-hidden', 'true');
      iframe.setAttribute('title', 'w2m-offscreen-pipeline');
      iframe.tabIndex = -1;
      iframe.style.position = 'fixed';
      iframe.style.left = '-10000px';
      iframe.style.top = '0px';
      iframe.style.width = `${PIPELINE_LIMITS.viewportWidth}px`;
      iframe.style.height = `${PIPELINE_LIMITS.viewportHeight}px`;
      iframe.style.border = '0';
      iframe.style.pointerEvents = 'none';
      iframe.style.margin = '0';
      iframe.style.padding = '0';

      return new Promise<OffscreenDocHandle>((resolve, reject) => {
        let settled = false;
        const succeed = (contentDoc: Document) => {
          if (settled) return;
          settled = true;
          cleanup();
          resolve({ doc: contentDoc, iframe });
        };
        const cleanup = () => {
          iframe.removeEventListener('load', onLoad);
          signal?.removeEventListener('abort', onAbort);
          clearTimeout(timer);
          clearInterval(pollTimer);
        };
        // 就绪口径：srcdoc 文档解析完成（readyState interactive/complete，DOM 完整且内联样式可用），
        // 不等 window load（load 会等待所有 <img> 下载，慢图/挂起图会把挂载拖到超时）。
        const tryReadyFromDoc = (): boolean => {
          const contentDoc = iframe.contentDocument;
          if (!contentDoc || contentDoc.URL === 'about:blank' || !contentDoc.documentElement) return false;
          if (contentDoc.readyState !== 'interactive' && contentDoc.readyState !== 'complete') return false;
          if (!contentDoc.body && !contentDoc.head) return false;
          succeed(contentDoc);
          return true;
        };
        const onLoad = () => {
          if (settled) return;
          const contentDoc = iframe.contentDocument;
          if (contentDoc && contentDoc.URL === 'about:blank') return;
          if (tryReadyFromDoc()) return;
          if (!contentDoc || !iframe.contentWindow) {
            settled = true;
            cleanup();
            iframe.remove();
            reject(new Error('离屏 iframe 挂载后 contentDocument 不可用'));
          }
        };
        const pollTimer = setInterval(() => {
          if (settled) return;
          try {
            tryReadyFromDoc();
          } catch {
            // 跨文档切换瞬间读取异常忽略，下一轮重试。
          }
        }, 20);
        const onAbort = () => {
          if (settled) return;
          settled = true;
          cleanup();
          iframe.remove();
          reject(makeAbortError());
        };
        const timer = setTimeout(() => {
          if (settled) return;
          settled = true;
          cleanup();
          iframe.remove();
          reject(new Error('离屏 iframe srcdoc 加载超时（5000ms）'));
        }, PIPELINE_LIMITS.domHostLoadTimeoutMs);

        iframe.addEventListener('load', onLoad);
        signal?.addEventListener('abort', onAbort, { once: true });
        // 先单次设置 srcdoc 再插入文档，避免初始 about:blank 与 srcdoc 双 load 竞态。
        iframe.setAttribute('srcdoc', srcdocHtml);
        container.appendChild(iframe);
      });
    },
    dispose(handle: OffscreenDocHandle): void {
      handle.iframe?.remove();
    },
  };
}

/**
 * 纯 DOMParser 内存宿主（用于 Vitest 中注入确定性 DOM 规则测试，不创建可见 iframe）。
 */
export function createMemoryDomHost(doc: Document): PipelineDomHost {
  return {
    async mount(srcdocHtml: string, signal?: AbortSignal): Promise<OffscreenDocHandle> {
      if (signal?.aborted) throw makeAbortError();
      const parser = new (doc.defaultView?.DOMParser ?? DOMParser)();
      const parsed = parser.parseFromString(srcdocHtml, 'text/html');
      return { doc: parsed, iframe: null };
    },
    dispose(): void {
      // 内存树随引用释放，无需 DOM 清理。
    },
  };
}

function makeAbortError(): Error {
  const err = new Error('流水线已被取消');
  err.name = 'AbortError';
  return err;
}
