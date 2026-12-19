/** Check runtime members that the public declarations omit. Keep the original receiver and identity. */
export function requireMembers<T extends object>(
  value: unknown,
  first: keyof T,
  ...rest: (keyof T)[]
): T {
  if ((typeof value !== 'object' || value === null) && typeof value !== 'function') {
    throw new TypeError('Expected an object or function');
  }
  for (const key of [first, ...rest]) {
    if (!(key in value)) throw new TypeError(`Missing runtime member ${String(key)}`);
  }
  return value as T;
}

/** Permit deliberate calls outside the declared overloads, including constructors without new. */
export function runtimeFunction<
  T extends ((...args: never[]) => unknown) | (abstract new (...args: never[]) => unknown) = (
    ...args: unknown[]
  ) => unknown,
>(value: unknown): T {
  if (typeof value !== 'function') throw new TypeError('Expected a function');
  return value as T;
}

/** Read dynamic names without assuming their value types. */
export function runtimeRecord(value: unknown): Record<string, unknown> {
  if ((typeof value !== 'object' || value === null) && typeof value !== 'function') {
    throw new TypeError('Expected an object or function');
  }
  return value as Record<string, unknown>;
}
