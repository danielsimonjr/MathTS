/**
 * Tolerant scalar equality at the tolerance of the ACTIVE config (#1844).
 *
 * `relTol` and `absTol` are read on every call from the live config: the process-wide
 * `config()` values, or those of a `runWithConfig` overlay while one is active. The typed
 * fast paths of the relational functions (`equal`, `larger`, `compare`, ...) call these
 * helpers, so no row holds a tolerance captured when the module loaded.
 */
import type { BigNumber, Complex } from '@danielsimonjr/mathts-core';
import {
  nearlyEqualBigNumber as bigNearlyEqual,
  nearlyEqual,
} from '@danielsimonjr/mathts-core/internal';
import { liveAbsTol, liveRelTol } from '@danielsimonjr/mathts-core/factory-substrate';

/** True when two numbers are equal within the active `relTol` / `absTol`. */
export function tolEqualNumber(x: number, y: number): boolean {
  return nearlyEqual(x, y, liveRelTol(), liveAbsTol());
}

/** True when two BigNumbers are equal, exactly or within the active `relTol` / `absTol`. */
export function tolEqualBigNumber(x: BigNumber, y: BigNumber): boolean {
  return x.equals(y) || bigNearlyEqual(x, y, liveRelTol(), liveAbsTol());
}

/** True when the real and the imaginary parts are equal within the active tolerance. */
export function tolEqualComplex(x: Complex, y: Complex): boolean {
  const relTol = liveRelTol();
  const absTol = liveAbsTol();
  return nearlyEqual(x.re, y.re, relTol, absTol) && nearlyEqual(x.im, y.im, relTol, absTol);
}
