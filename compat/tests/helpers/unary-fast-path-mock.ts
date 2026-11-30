/**
 * Shared module mock for tests/unary-fast-path*. Builds a @danielsimonjr/mathts-functions
 * export object with call counters on unary exports and runWithConfig.
 */
export type UnaryFastPathCounts = { runWithConfig: number; typed: Record<string, number> };

export type UnaryFastPathGlobal = {
  __fpCounts?: UnaryFastPathCounts;
  __fpOrig?: Record<string, unknown>;
};

const WRAPPED = ['sin', 'cos', 'tan', 'asin', 'acos', 'atan', 'sqrt', 'abs', 'exp', 'log'] as const;

export function buildMockedFunctionsModule(
  orig: Record<string, unknown>,
  g: UnaryFastPathGlobal
): Record<string, unknown> {
  const counts: UnaryFastPathCounts = (g.__fpCounts ??= { runWithConfig: 0, typed: {} });
  const out: Record<string, unknown> = { ...orig };
  for (const k of WRAPPED) {
    const exported = k === 'abs' || k === 'sqrt' ? k : `factory_${k}`;
    const bindings = k === 'sqrt' ? (orig.factory_compatBridge as Record<string, unknown>) : orig;
    const targetExports = k === 'sqrt' ? (out.factory_compatBridge = { ...bindings }) : out;
    targetExports[exported] = new Proxy(bindings[exported] as (...a: unknown[]) => unknown, {
      apply(target, thisArg, args) {
        counts.typed[k] = (counts.typed[k] ?? 0) + 1;
        return Reflect.apply(target, thisArg, args);
      },
    });
  }
  // #1787: sqrt, abs, exp and log of an instance are the typed functions of its mathjs
  // dispatch bundle, which the factory loader builds. Count the calls of those functions.
  const bridge = (
    out.factory_compatBridge === orig.factory_compatBridge
      ? (out.factory_compatBridge = { ...(orig.factory_compatBridge as Record<string, unknown>) })
      : out.factory_compatBridge
  ) as Record<string, unknown>;
  const createBundle = bridge.tryCreateFactoryBundle as (...a: unknown[]) => unknown;
  const bundleNames = new Set<string>(WRAPPED);
  bridge.tryCreateFactoryBundle = (...args: unknown[]): unknown => {
    const bundle = createBundle(...args);
    if (typeof bundle !== 'object' || bundle === null) return bundle;
    const counted = new Map<string, unknown>();
    return new Proxy(bundle, {
      get(target, key, receiver) {
        const value: unknown = Reflect.get(target, key, receiver);
        if (typeof key !== 'string' || !bundleNames.has(key) || typeof value !== 'function') {
          return value;
        }
        let wrapped = counted.get(key);
        if (!wrapped) {
          wrapped = new Proxy(value as (...a: unknown[]) => unknown, {
            apply(fn, thisArg, callArgs) {
              counts.typed[key] = (counts.typed[key] ?? 0) + 1;
              return Reflect.apply(fn, thisArg, callArgs);
            },
          });
          counted.set(key, wrapped);
        }
        return wrapped;
      },
    });
  };
  out.runWithConfig = (...args: unknown[]) => {
    counts.runWithConfig += 1;
    return (orig.runWithConfig as (...a: unknown[]) => unknown)(...args);
  };
  return out;
}
