/** Text key that is equal for two values exactly when they are structurally equal. */
export function stableKey(v: unknown): string {
  if (v === null) return 'null';
  if (v === undefined) return 'undefined';
  const t = typeof v;
  if (t === 'number') {
    if (Number.isNaN(v)) return 'num:NaN';
    return Object.is(v, -0) ? 'num:0' : `num:${String(v)}`;
  }
  if (t === 'string') return `str:${JSON.stringify(v)}`;
  if (t === 'boolean' || t === 'bigint') return `${t}:${String(v)}`;
  if (Array.isArray(v)) return `arr:[${v.map(stableKey).join(',')}]`;
  if (
    v instanceof Float64Array ||
    v instanceof Float32Array ||
    v instanceof Int32Array ||
    v instanceof Uint32Array ||
    v instanceof Int16Array ||
    v instanceof Uint16Array ||
    v instanceof Int8Array ||
    v instanceof Uint8Array ||
    v instanceof Uint8ClampedArray
  ) {
    const parts: string[] = [];
    for (let i = 0; i < v.length; i++) parts.push(stableKey(v[i]));
    return `typed:[${parts.join(',')}]`;
  }
  if (v instanceof BigInt64Array || v instanceof BigUint64Array) {
    const parts: string[] = [];
    for (let i = 0; i < v.length; i++) parts.push(stableKey(v[i]));
    return `typed:[${parts.join(',')}]`;
  }
  if (ArrayBuffer.isView(v)) {
    const bytes = new Uint8Array(v.buffer, v.byteOffset, v.byteLength);
    const parts: string[] = [];
    for (let i = 0; i < bytes.length; i++) parts.push(String(bytes[i]));
    return `view:[${parts.join(',')}]`;
  }
  if (t === 'object') {
    const obj = v as Record<string, unknown>;
    const keys = Object.keys(obj).sort();
    return `obj:{${keys.map((k) => `${JSON.stringify(k)}:${stableKey(obj[k])}`).join(',')}}`;
  }
  return `${t}:${String(v)}`;
}
