/**
 * Shared sweep driver for the Complex accuracy tests (#1847, #1852): evaluates a `Complex` method
 * on a grid of inputs and measures each part against the high-precision reference, in ulps.
 */
import { Complex } from '../../src/types/complex/complex.js';
import { toNumber, ulpError } from './bigfloat.js';
import { fromParts, precisionFor, type RefComplex } from './complex-reference.js';

/**
 * Magnitudes of each part: zero, the smallest subnormal, the ends of the exponent range, values
 * on both sides of 1 (one ulp away), and the crossover points of the algorithms.
 */
export const MAGNITUDES = [
  0,
  5e-324,
  1e-300,
  1e-160,
  1e-20,
  1.5e-8,
  1e-3,
  0.3,
  0.75,
  1 - 2 ** -53,
  1,
  1 + 2 ** -52,
  1.25,
  3,
  1e3,
  1e8,
  6e15,
  1e20,
  1e160,
  1e300,
  1.7e308,
];

export interface SweepResult {
  /** Number of points compared. */
  count: number;
  /** Largest error of either part, in ulps of the correctly rounded reference. */
  worst: number;
  /** The input and output at the largest error. */
  worstAt: string;
  /** Points where a finite reference got a non-finite result. */
  nonFinite: string[];
}

/**
 * Every combination of signed magnitudes for the two parts (all four quadrants and both signs of
 * zero, so both sides of every branch cut), skipping the points `skip` names (poles).
 */
export function sweep(
  method: (z: Complex) => Complex,
  reference: (z: RefComplex, precision: number) => RefComplex,
  skip: (x: number, y: number) => boolean = () => false,
  reMagnitudes: readonly number[] = MAGNITUDES,
  imMagnitudes: readonly number[] = MAGNITUDES
): SweepResult {
  const result: SweepResult = { count: 0, worst: 0, worstAt: '', nonFinite: [] };
  for (const mx of reMagnitudes) {
    for (const my of imMagnitudes) {
      for (const sx of [1, -1]) {
        for (const sy of [1, -1]) {
          const x = sx * mx;
          const y = sy * my;
          if (skip(x, y)) continue;
          const z = fromParts(x, y);
          const ref = reference(z, precisionFor(z));
          const got = method(new Complex(x, y));
          const refRe = toNumber(ref.re);
          const refIm = toNumber(ref.im);
          if (!Number.isFinite(refRe) || !Number.isFinite(refIm)) {
            // The exact value overflows: the result must be the same infinity.
            if (!Object.is(got.re, refRe) && !Number.isFinite(refRe)) {
              result.nonFinite.push(`(${x}, ${y}) re ${got.re} want ${refRe}`);
            }
            if (!Object.is(got.im, refIm) && !Number.isFinite(refIm)) {
              result.nonFinite.push(`(${x}, ${y}) im ${got.im} want ${refIm}`);
            }
            continue;
          }
          result.count++;
          if (!Number.isFinite(got.re) || !Number.isFinite(got.im)) {
            result.nonFinite.push(`(${x}, ${y}) -> (${got.re}, ${got.im})`);
            continue;
          }
          const e = Math.max(ulpError(got.re, ref.re), ulpError(got.im, ref.im));
          if (e > result.worst) {
            result.worst = e;
            result.worstAt = `(${x}, ${y}) -> (${got.re}, ${got.im}), reference (${refRe}, ${refIm})`;
          }
        }
      }
    }
  }
  return result;
}

/** The larger error of the two parts of `got` against the reference at x + iy, in ulps. */
export function ulpsAt(
  got: Complex,
  reference: (z: RefComplex, precision: number) => RefComplex,
  x: number,
  y: number
): number {
  const z = fromParts(x, y);
  const r = reference(z, precisionFor(z));
  return Math.max(ulpError(got.re, r.re), ulpError(got.im, r.im));
}
