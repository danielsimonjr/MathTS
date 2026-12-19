/** Exercise runtime signatures outside the public overloads. Callers must narrow the result. */
export function invokeRuntime(fn: (...args: never[]) => unknown, ...args: unknown[]): unknown {
  return Reflect.apply(fn, undefined, args);
}

/** Call a method with its original receiver, including methods absent from public declarations. */
export function invokeMethod(receiver: unknown, key: PropertyKey, ...args: unknown[]): unknown {
  if (receiver == null) throw new TypeError('Missing method receiver');
  const method: unknown = Reflect.get(Object(receiver), key);
  if (typeof method !== 'function') throw new TypeError(String(key) + ' is not a method');
  return Reflect.apply(method, receiver, args);
}
