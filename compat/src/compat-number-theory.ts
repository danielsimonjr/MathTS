/**
 * `gcd`, `lcm` and `invmod` as mathjs 15.3.0 dispatches them (#1785, #1836).
 *
 * The native functions keep an exact type: `gcd(12n, 8n)` is the bigint `4n`, and a Fraction
 * mixes with a BigNumber. mathjs has no bigint signature for `gcd` and `lcm`: it converts a
 * bigint to a number first (`gcd(12n, 8n)` is the number `4`, and a bigint outside the
 * safe-integer range is a `TypeError`), and it refuses to mix Fraction with BigNumber. Neither
 * convention is wrong, so the native functions are unchanged and the difference is translated
 * here: the three functions are the mathjs factories built on a typed registry that has the
 * mathjs type order and conversions (`factory_compatBridge`).
 */
import type { TypedFunction } from '@danielsimonjr/mathts-core';
import { factory_compatBridge } from '@danielsimonjr/mathts-functions';
import { compatDecimalResult } from './bignumber.js';
import { instanceSymbols } from './instance-symbols.js';

type AnyFunction = (...args: unknown[]) => unknown;

/** The message of the plain `Error` that the `gcd` factory throws for a nested collection. */
const GCD_NOT_1D = 'gcd() supports only 1d matrices!';

/** Copy the typed-function surface (`name`, `signatures`, ...) of `typedFn` onto `shim`. */
function withTypedSurface(shim: AnyFunction, typedFn: object): TypedFunction {
  for (const key of Reflect.ownKeys(typedFn)) {
    if (key === 'prototype') continue;
    const desc = Object.getOwnPropertyDescriptor(typedFn, key);
    if (desc) Object.defineProperty(shim, key, desc);
  }
  return shim as TypedFunction;
}

/**
 * mathjs calls `new ArgumentsError(message)` here, with one argument, so the count fields
 * stay `undefined` and the message reads "(undefined provided, undefined expected)".
 */
const MathjsGcdArgumentsError = instanceSymbols.ArgumentsError as unknown as new (
  fn: string
) => Error;

const bridgeGcd = factory_compatBridge.gcd as AnyFunction;
const bridgeLcm = factory_compatBridge.lcm as AnyFunction;
const bridgeInvmod = factory_compatBridge.invmod as AnyFunction;

/**
 * `gcd` of mathjs 15.3.0. A nested (not 1-d) collection throws the `ArgumentsError` that
 * mathjs throws, and a BigNumber result is a compat BigNumber.
 */
export const compatGcd: TypedFunction = /* #__PURE__ */ withTypedSurface(
  (...args: unknown[]): unknown => {
    try {
      return compatDecimalResult(bridgeGcd(...args));
    } catch (err) {
      if (err instanceof Error && err.message === GCD_NOT_1D) {
        throw new MathjsGcdArgumentsError(GCD_NOT_1D);
      }
      throw err;
    }
  },
  bridgeGcd
);

/** `lcm` of mathjs 15.3.0; a BigNumber result is a compat BigNumber. */
export const compatLcm: TypedFunction = /* #__PURE__ */ withTypedSurface(
  (...args: unknown[]): unknown => compatDecimalResult(bridgeLcm(...args)),
  bridgeLcm
);

/** `invmod` of mathjs 15.3.0; a BigNumber result is a compat BigNumber. */
export const compatInvmod: TypedFunction = /* #__PURE__ */ withTypedSurface(
  (...args: unknown[]): unknown => compatDecimalResult(bridgeInvmod(...args)),
  bridgeInvmod
);
