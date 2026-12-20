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

/** Look up a callable export by name, including names absent from the module's declarations. */
export function runtimeExport(module: object, name: string): (...args: unknown[]) => unknown {
  const value: unknown = Reflect.get(module, name);
  if (typeof value !== 'function') throw new TypeError(`${name} is not an exported function`);
  return (...args: unknown[]) => Reflect.apply(value, undefined, args);
}
