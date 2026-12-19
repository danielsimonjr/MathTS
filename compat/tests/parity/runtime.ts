/** Read dynamic test fixtures without evaluating getters during discovery. */
export function properties(value: unknown): Record<string, unknown> {
  if (!value || (typeof value !== 'object' && typeof value !== 'function'))
    throw new TypeError('Expected an object');
  return value as Record<string, unknown>;
}

/** Check the runtime members shared by an oracle and a compat probe. */
export function members<K extends string>(value: unknown, ...keys: K[]): Record<K, unknown> {
  const record = properties(value);
  for (const key of keys) {
    if (!(key in record)) throw new TypeError('Missing runtime member ' + key);
  }
  return record;
}

export function iterable(value: unknown): Iterable<unknown> {
  const record = properties(value);
  if (!(Symbol.iterator in record) || typeof record[Symbol.iterator] !== 'function')
    throw new TypeError('Expected an iterable');
  return record as Iterable<unknown>;
}

export function rowsOf(value: unknown): unknown[][] {
  if (!Array.isArray(value) || !value.every(Array.isArray))
    throw new TypeError('Expected an array of rows');
  return value;
}

export function callable(value: unknown) {
  if (typeof value !== 'function') throw new TypeError('Expected a function');
  return value;
}
