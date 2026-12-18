/**
 * Shared module mock for tests/dispatch/unary-and-numeric/unary-fast-path*. Builds a @danielsimonjr/mathts-functions
 * export object with call counters on unary exports and runWithConfig.
 */
export type UnaryFastPathCounts = { runWithConfig: number; typed: Record<string, number> };

export type UnaryFastPathGlobal = {
  __fpCounts?: UnaryFastPathCounts;
  __fpOrig?: Record<string, unknown>;
};

const WRAPPED_PUBLIC = ['abs'] as const;
const WRAPPED_FACTORIES = [
  'sin',
  'cos',
  'tan',
  'asin',
  'acos',
  'atan',
  'sqrt',
  'exp',
  'log',
] as const;
const ALL_WRAPPED = new Set<string>([...WRAPPED_PUBLIC, ...WRAPPED_FACTORIES]);

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function wrapCallable(value: unknown, key: string, counts: UnaryFastPathCounts): unknown {
  if (typeof value !== 'function') return value;
  return new Proxy(value, {
    apply(target, thisArg, args: unknown[]) {
      counts.typed[key] = (counts.typed[key] ?? 0) + 1;
      return Reflect.apply(target, thisArg, args);
    },
  });
}

export function buildMockedFunctionsModule(
  orig: Record<string, unknown>,
  g: UnaryFastPathGlobal
): Record<string, unknown> {
  const counts: UnaryFastPathCounts = (g.__fpCounts ??= { runWithConfig: 0, typed: {} });
  const out: Record<string, unknown> = { ...orig };
  for (const k of WRAPPED_PUBLIC) {
    out[k] = wrapCallable(orig[k], k, counts);
  }
  const origRunWithConfig = orig.runWithConfig;
  if (typeof origRunWithConfig === 'function') {
    out.runWithConfig = new Proxy(origRunWithConfig, {
      apply(target, thisArg, args: unknown[]) {
        counts.runWithConfig += 1;
        return Reflect.apply(target, thisArg, args);
      },
    });
  }
  return out;
}

export function buildMockedInternalFactoriesModule(
  orig: Record<string, unknown>,
  g: UnaryFastPathGlobal
): Record<string, unknown> {
  const counts: UnaryFastPathCounts = (g.__fpCounts ??= { runWithConfig: 0, typed: {} });
  const out: Record<string, unknown> = { ...orig };
  const origBridge = isRecord(orig.factory_compatBridge) ? orig.factory_compatBridge : {};
  const bridge: Record<string, unknown> = { ...origBridge };
  out.factory_compatBridge = bridge;

  for (const k of WRAPPED_FACTORIES) {
    if (k === 'sqrt') {
      bridge.sqrt = wrapCallable(origBridge.sqrt, k, counts);
    } else {
      const exported = `factory_${k}`;
      out[exported] = wrapCallable(orig[exported], k, counts);
    }
  }
  // #1787: sqrt, abs, exp and log of an instance are the typed functions of its mathjs
  // dispatch bundle, which the factory loader builds. Count the calls of those functions.
  const createBundle = bridge.tryCreateFactoryBundle;
  if (typeof createBundle === 'function') {
    bridge.tryCreateFactoryBundle = new Proxy(createBundle, {
      apply(target, thisArg, args: unknown[]) {
        const bundle: unknown = Reflect.apply(target, thisArg, args);
        if (!isRecord(bundle)) return bundle;
        const counted = new Map<string, unknown>();
        return new Proxy(bundle, {
          get(bundleTarget, key, receiver) {
            const value: unknown = Reflect.get(bundleTarget, key, receiver);
            if (typeof key !== 'string' || !ALL_WRAPPED.has(key) || typeof value !== 'function') {
              return value;
            }
            let wrapped = counted.get(key);
            if (!wrapped) {
              wrapped = wrapCallable(value, key, counts);
              counted.set(key, wrapped);
            }
            return wrapped;
          },
        });
      },
    });
  }
  return out;
}
