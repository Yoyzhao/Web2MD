/**
 * 前端 data: 图片大字符串内存旁表（tech-arch 8.2）：避免在 ImageAsset[] 深拷贝与 reducer 比较中反复复制大 base64 字符串。
 */
export const dataUriStore: Map<string, string> = new Map();

function fnv1aHex(input: string): string {
  let h = 0x811c9dc5;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h.toString(16).padStart(8, '0');
}

/**
 * 把完整 data:image/... URI 存入旁表并返回短 key（同内容幂等去重；碰撞时追加序号保证内容唯一）。
 */
export function putDataUri(dataUri: string): string {
  if (!dataUri) throw new Error('dataUri 不能为空');
  const baseKey = `d-${fnv1aHex(dataUri)}`;
  let key = baseKey;
  let n = 1;
  while (dataUriStore.has(key) && dataUriStore.get(key) !== dataUri) {
    key = `${baseKey}-${n}`;
    n++;
  }
  dataUriStore.set(key, dataUri);
  return key;
}

export function getDataUri(key: string): string | undefined {
  return dataUriStore.get(key);
}

/**
 * 清理指定旁表 key（例如文档切换或旧文档不再引用时释放）。
 */
export function clearDataUriStoreForDoc(keys: Iterable<string>): void {
  for (const k of keys) dataUriStore.delete(k);
}

/**
 * 清空整个旁表（用于测试隔离或会话完全重置）。
 */
export function clearAllDataUriStore(): void {
  dataUriStore.clear();
}
