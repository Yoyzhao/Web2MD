export function normalizeLf(text: string): string {
  return String(text ?? '').replace(/\r\n?/g, '\n');
}

export function toExactArrayBuffer(bytes: Uint8Array): ArrayBuffer {
  const copy = new Uint8Array(bytes.byteLength);
  copy.set(bytes);
  return copy.buffer;
}

export function encodeUtf8NoBom(text: string): Uint8Array {
  return new TextEncoder().encode(normalizeLf(text));
}

export function createTextBlob(text: string, mimeType: string): Blob {
  return new Blob([toExactArrayBuffer(encodeUtf8NoBom(text))], { type: mimeType });
}

export function createMarkdownBlob(markdown: string): Blob {
  return createTextBlob(markdown, 'text/markdown;charset=utf-8');
}

export function createBinaryBlob(bytes: Uint8Array, mimeType: string): Blob {
  return new Blob([toExactArrayBuffer(bytes)], { type: mimeType });
}

/**
 * 基于 Blob + <a download> 触发浏览器下载，延迟约 1s 回收 Object URL。
 */
export function triggerBlobDownload(blob: Blob, fileName: string): void {
  if (typeof document === 'undefined') return;
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = fileName;
  anchor.rel = 'noopener';
  anchor.style.display = 'none';
  document.body.appendChild(anchor);
  try {
    anchor.click();
  } finally {
    anchor.remove();
    setTimeout(() => {
      try {
        URL.revokeObjectURL(url);
      } catch {
        // 回收失败不影响已触发的下载
      }
    }, 1000);
  }
}
