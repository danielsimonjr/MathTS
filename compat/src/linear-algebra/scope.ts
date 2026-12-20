/**
 * The mathjs 15.3.0 linear-algebra scope of the compat package (#1791, #1843).
 *
 * mathjs builds every function from a factory that names its dependencies, and the digits of
 * a decomposition follow from the algorithm (pivot order, Householder sign, iteration) and
 * from the scalar functions it calls. The native packages keep their own algorithms, so the
 * compat package builds its own function graph here:
 *
 * - the scalar functions and the matrix classes come from the factory ports of the functions
 *   package (`all-factories.ts`), instantiated against one typed-function registry that has
 *   the mathjs conversions;
 * - `divideScalar` uses the complex division of complex.js, whose rounding differs from the
 *   native `Complex` by one unit in the last place;
 * - the matrix-level functions are the mathjs 15.3.0 factories, ported in this directory.
 *
 * The scope is lazy: a function is built on first use, with the functions that it names.
 * Its `config` is the live config of the functions package, so a call that runs inside
 * `runWithConfig` (every call of a compat instance does) reads the config of that instance.
 */
import { factory_compatBridge } from '@danielsimonjr/mathts-functions/internal/factories';
import * as allFactories from '../factories/all-factories.js';
import { linalgFactories } from './factories.js';
import type { Fn } from './types.js';

type ScopeFactory = ((scope: Record<string, unknown>) => unknown) & {
  fn: string;
  meta?: { isTransformFunction?: boolean };
};

function isScopeFactory(value: unknown): value is ScopeFactory {
  return (
    typeof value === 'function' &&
    Reflect.get(value, 'isFactory') === true &&
    typeof Reflect.get(value, 'fn') === 'string'
  );
}

let scope: Record<string, unknown> | undefined;

function defineLazy(target: Record<string, unknown>, create: ScopeFactory): void {
  let value: unknown;
  let resolved = false;
  Object.defineProperty(target, create.fn, {
    enumerable: true,
    configurable: true,
    get() {
      if (!resolved) {
        value = create(target);
        resolved = true;
      }
      return value;
    },
  });
}

/** The scope object; built on first use. */
export function compatLinalgScope(): Record<string, unknown> {
  if (scope !== undefined) return scope;
  const built: Record<string, unknown> = {
    config: factory_compatBridge.liveConfig,
    on: () => undefined,
  };
  for (const create of Object.values(allFactories)) {
    // A transform factory carries the name of its function (`subset`, `index`, `range`): it is
    // the one-based variant of the expression parser, and has no place in this scope.
    if (!isScopeFactory(create) || create.fn === 'config') continue;
    if (create.meta?.isTransformFunction === true) continue;
    defineLazy(built, create);
  }
  for (const create of linalgFactories) {
    defineLazy(built, create);
  }
  scope = built;
  return built;
}

/** The typed function of the scope with the given name. */
function resolveScopeFunction(name: string): Fn {
  const value = compatLinalgScope()[name];
  if (typeof value !== 'function') {
    throw new Error(`mathjs linear-algebra scope has no function "${name}"`);
  }
  return value as Fn;
}

/**
 * A function of the scope as a stable function value that builds nothing until it is used.
 *
 * mathjs exposes its functions as typed functions: `math.qr.signatures`, `math.qr._denseQRimpl`
 * and `typed.isTypedFunction(math.qr)` are part of its surface. The value returned here is a
 * proxy of the typed function of the scope: a call goes through `invoke`, and every property
 * read (and the own-key listing that copies the surface onto an instance) is answered by the
 * typed function, which is built on that first use.
 *
 * @param name - The name of the function in the scope.
 * @param invoke - Calls the typed function; the place for the argument and error adapters.
 */
export function lazyScopeFunction(
  name: string,
  invoke: (typedFunction: Fn, thisArg: unknown, args: unknown[]) => unknown
): Fn {
  let resolved: Fn | undefined;
  const target = (): Fn => (resolved ??= resolveScopeFunction(name));
  // An arrow function has no own `prototype`, so the proxy has no non-configurable key to keep.
  const shell: Fn = (..._args: unknown[]): unknown => undefined;
  return new Proxy(shell, {
    apply(_shell, thisArg, args: unknown[]) {
      return invoke(target(), thisArg, args);
    },
    get(_shell, key) {
      return Reflect.get(target(), key);
    },
    has(_shell, key) {
      return Reflect.has(target(), key);
    },
    ownKeys() {
      return Reflect.ownKeys(target()).filter((key) => key !== 'prototype');
    },
    getOwnPropertyDescriptor(_shell, key) {
      if (key === 'prototype') return undefined;
      const descriptor = Reflect.getOwnPropertyDescriptor(target(), key);
      // A proxy may only report a key of its target as non-configurable.
      return descriptor ? { ...descriptor, configurable: true } : undefined;
    },
  });
}
