/** Set the visible name or arity of a compatibility-owned function. */
export function setFunctionMetadata<T extends object>(
  target: T,
  key: 'name' | 'length',
  value: string | number
): T {
  return Object.defineProperty(target, key, { value, configurable: true });
}
