/**
 * The 24 unary trig functions of a compat instance (#1789).
 *
 * Each is the native function with the mathjs 15.3.0 conventions layered on
 * top, by argument type:
 *
 *  - a BigNumber runs the mathjs decimal.js formula ({@link COMPAT_BIGNUMBER_TRIG});
 *  - a Complex runs the complex.js formula ({@link COMPAT_COMPLEX_TRIG});
 *  - `asin` / `acos` of a number outside `[-1, 1]` run complex.js on `Complex(x, 0)`;
 *  - a Fraction throws the mathjs conversion error (#1587);
 *  - everything else (numbers, units, wrong arity) reaches the base function.
 */

import { complexJsDirectTrig } from './complex-trig-signatures.js';
import type { Complex } from '@danielsimonjr/mathts-core';
import {
  COMPAT_BIGNUMBER_TRIG,
  createCompatBigNumberTrigWrap,
  type CompatTrigName,
} from './compat-bignumber-trig.js';
import {
  complexJsAcos,
  complexJsAcot,
  complexJsAsin,
  complexJsAtan,
  complexJsCot,
  complexJsCoth,
  complexJsCsc,
  complexJsCsch,
  complexJsSec,
  complexJsSech,
  complexJsTan,
  complexJsTanh,
  wrapCompatArcNumberBranch,
  wrapCompatTrigComplexBranch,
} from './compat-trig-complex.js';
import { withFractionRejection } from './mathjs-parity-g02.js';

type UnaryFn = (...args: unknown[]) => unknown;

/**
 * complex.js formulas compat applies on top of a base function. The inverse
 * hyperbolics and `asec` / `acsc` get theirs from the G08 wrappers.
 */
export const COMPAT_COMPLEX_TRIG: Readonly<
  Partial<Record<CompatTrigName, (z: Complex) => Complex>>
> = {
  ...complexJsDirectTrig,
  tan: complexJsTan,
  cot: complexJsCot,
  sec: complexJsSec,
  csc: complexJsCsc,
  asin: complexJsAsin,
  acos: complexJsAcos,
  atan: complexJsAtan,
  acot: complexJsAcot,
  tanh: complexJsTanh,
  coth: complexJsCoth,
  sech: complexJsSech,
  csch: complexJsCsch,
};

/** What {@link createCompatTrigOverrides} needs from the owning instance. */
export type CompatTrigOverrideDeps = {
  /** The function each override falls back to, by name. */
  bases: Readonly<Record<CompatTrigName, UnaryFn>>;
  getConfig: Parameters<typeof createCompatBigNumberTrigWrap>[0];
  getBigNumberCtor: Parameters<typeof createCompatBigNumberTrigWrap>[1];
};

/**
 * Build the trig functions of one compat instance.
 *
 * @param deps - Base functions and the instance's config and BigNumber class.
 * @returns One function per trig name, ready for the instance namespace.
 */
export function createCompatTrigOverrides(
  deps: CompatTrigOverrideDeps
): Record<CompatTrigName, UnaryFn> {
  const wrapBigNumber = createCompatBigNumberTrigWrap(deps.getConfig, deps.getBigNumberCtor);
  const predictable = (): boolean => Boolean(deps.getConfig().predictable);
  const out = {} as Record<CompatTrigName, UnaryFn>;
  for (const name of Object.keys(COMPAT_BIGNUMBER_TRIG) as CompatTrigName[]) {
    let fn = deps.bases[name];
    if (name === 'asin') fn = wrapCompatArcNumberBranch(fn, complexJsAsin, predictable);
    if (name === 'acos') fn = wrapCompatArcNumberBranch(fn, complexJsAcos, predictable);
    const complexFormula = COMPAT_COMPLEX_TRIG[name];
    if (complexFormula) fn = wrapCompatTrigComplexBranch(fn, complexFormula);
    out[name] = withFractionRejection(wrapBigNumber(fn, COMPAT_BIGNUMBER_TRIG[name]), 1);
  }
  return out;
}
