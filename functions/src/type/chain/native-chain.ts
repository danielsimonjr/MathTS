/**
 * The public `chain` of the functions package: the native functions are chain methods.
 *
 * mathjs proxies every function of its instance on `Chain` (`chain(3).add(4)`), except the
 * names that are no function of a value or that collide with a chain's own members
 * (`expression`, `docs`, `type`, `classes`, `json`, `error`, `isChain`). The native `Chain`
 * class is built at factory tier 11 and proxies the factory scope, which leaves out the
 * typed-only functions (`bigint`, `hex`, `mode`, ...), the expression builders (`evaluate`,
 * `compile`, `parser`, `reviver`), `help` and the type guards.
 *
 * This module adds them, once, on the first `chain(...)` call: each function of the native
 * math namespace (`chainableNamespace`), `help` and each type guard that the chain does not
 * have yet becomes a lazy proxy. The factory scope is applied first (the call builds a chain
 * before it adds anything), so a name that both have keeps the factory implementation it had.
 * Nothing is read at module load, so a bundle that does not import `chain` drops this module.
 *
 * Names left out, with the reason of mathjs: classes (a capitalized name is a constructor, not
 * a function of a value), the factory constructors (`create*`, `factory_*`: they build
 * functions from a dependency scope) and `isChain` (it collides with the chain's own flag).
 *
 * @packageDocumentation
 */

import type { ChainInstance } from './Chain.js';
import { Chain, chain as factoryChain } from '../../factories/index.js';
import { chainableNamespace } from '../../factories/evaluate.js';
import { help } from '../../help.js';
import * as typeGuards from '../../utils/is.js';
import { isObjectWrappingMap } from '@danielsimonjr/mathts-core/internal';

/** Names that never become chain methods, and why (see the module comment). */
const NOT_CHAINED: ReadonlySet<string> = new Set(['isChain']);

/** True for a name that is a function of a value, so it becomes a chain method. */
function isChainableName(name: string, value: unknown): boolean {
  return (
    typeof value === 'function' &&
    !/^[A-Z]/.test(name) &&
    !name.startsWith('create') &&
    !name.startsWith('factory_') &&
    !NOT_CHAINED.has(name)
  );
}

let nativeMethodsAdded = false;

/** Proxy every native function the chain does not have yet (once). */
function addNativeMethods(): void {
  if (nativeMethodsAdded) return;
  nativeMethodsAdded = true;
  const source: Record<string, unknown> = { ...chainableNamespace(), help, isObjectWrappingMap };
  for (const [name, guard] of Object.entries(typeGuards)) {
    if (/^is[A-Z]/.test(name) && !Object.hasOwn(source, name)) source[name] = guard;
  }
  const prototype = Chain.prototype as Record<string, unknown>;
  const missing: Record<string, unknown> = {};
  for (const name of Object.keys(source)) {
    if (name in prototype || !isChainableName(name, source[name])) continue;
    Object.defineProperty(missing, name, { enumerable: true, get: () => source[name] });
  }
  Chain.createProxy(missing);
}

/**
 * Wrap a value in a chain: `chain(3).add(4).multiply(2).done()` is `14`. Every native
 * function is a method that takes the chain value as its first argument.
 *
 * @param args - The arguments of the typed `chain`: the value to start the chain with (or none).
 * @returns A `Chain` holding the value.
 */
function chainWithNativeMethods(
  ...args: Parameters<typeof factoryChain>
): ReturnType<typeof factoryChain> {
  // The first chain applies the factory-scope proxies; the other native functions come after.
  const result = factoryChain(...args);
  addNativeMethods();
  return result;
}

// Keep the typed-function data (`signatures`), so the wrapper reads as the typed `chain`.
type NativeChain = {
  <T>(value: ChainInstance<T>): ChainInstance<T>;
  <T>(value: T): ChainInstance<T>;
  (): ChainInstance<undefined>;
} & typeof factoryChain;
const publicChain: NativeChain = /* #__PURE__ */ Object.assign(
  chainWithNativeMethods,
  factoryChain
) as NativeChain;

export { publicChain as chain };
