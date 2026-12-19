type RuntimeFunction = (...args: unknown[]) => unknown;

/** Exercise overloads that the public declarations do not expose. */
export function invoke(fn: (...args: never[]) => unknown, ...args: unknown[]): unknown {
  return Reflect.apply(fn, undefined, args);
}

/** Look up callable exports lazily so tests can compare two libraries by name. */
export function runtimeFunctions(source: object): Record<string, RuntimeFunction> {
  return new Proxy<Record<string, RuntimeFunction>>(
    {},
    {
      get(_target, key) {
        const fn: unknown = Reflect.get(source, key);
        if (typeof fn !== 'function') throw new TypeError(`Missing function: ${String(key)}`);
        return fn;
      },
    }
  );
}
