/** Set the visible name or arity of a compatibility-owned function. */
export function setFunctionMetadata<T extends object>(
  target: T,
  key: 'name' | 'length',
  value: string | number
): T {
  return Object.defineProperty(target, key, { value, configurable: true });
}

/** Set both metadata descriptors on a compatibility-owned wrapper. */
export function setFunctionShape<T extends object>(target: T, name: string, length: number): T {
  setFunctionMetadata(target, 'name', name);
  return setFunctionMetadata(target, 'length', length);
}

/** Copy own typed-function descriptors onto a compatibility wrapper. */
export function withTypedSurface<T extends object>(shim: T, typedFn: object): T {
  for (const key of Reflect.ownKeys(typedFn)) {
    if (key === 'prototype') continue;
    const desc = Object.getOwnPropertyDescriptor(typedFn, key);
    if (desc) Object.defineProperty(shim, key, desc);
  }
  return shim;
}
