/**
 * Unnormalized sinc function `sincUnnormalized(x) = sin(x) / x` (Mathematica `Sinc[x]`).
 *
 * Distinct from `@danielsimonjr/mathts-functions`'s signal-processing `sinc(x) = sin(pi*x)/(pi*x)`.
 * Supports real `number`, `Complex`, `Float64Array`, and `number[]`.
 *
 * @packageDocumentation
 */

import { Complex, isComplex } from '@danielsimonjr/mathts-core';
import { cxDiv, cxIsFinite, cxIsNaN, cxSin } from '@danielsimonjr/mathts-core/special';

/** Scalar unnormalized sinc `sin(x) / x` (`1` at `0`, `0` at `+/-Infinity`). */
function sincUnnormalizedReal(x: number): number {
  if (Number.isNaN(x)) return NaN;
  if (x === 0) return 1;
  if (!Number.isFinite(x)) return 0;
  if (Math.abs(x) < 1e-4) {
    const x2 = x * x;
    return 1 - x2 / 6 + (x2 * x2) / 120;
  }
  return Math.sin(x) / x;
}

/** Complex unnormalized sinc `sin(z) / z`. */
function sincUnnormalizedComplex(z: Complex): Complex {
  const c = { re: z.re, im: z.im };
  if (cxIsNaN(c)) return new Complex(NaN, NaN);
  if (c.re === 0 && c.im === 0) return new Complex(1, 0);
  if (!cxIsFinite(c)) {
    if (c.im === 0) return new Complex(0, 0);
    return new Complex(NaN, NaN);
  }
  const r = cxDiv(cxSin(c), c);
  return new Complex(r.re, r.im);
}

/**
 * Unnormalized sinc function `sin(x) / x` (matching Mathematica `Sinc[x]`).
 *
 * @param x - Real number, `Complex`, `Float64Array`, or `number[]`
 * @returns `sin(x) / x` (with `sincUnnormalized(0) = 1`)
 */
export function sincUnnormalized(x: number): number;
export function sincUnnormalized(x: Complex): Complex;
export function sincUnnormalized(x: Float64Array): Float64Array;
export function sincUnnormalized(x: readonly number[]): number[];
export function sincUnnormalized(
  x: number | Complex | Float64Array | readonly number[]
): number | Complex | Float64Array | number[] {
  if (typeof x === 'number') return sincUnnormalizedReal(x);
  if (isComplex(x)) return sincUnnormalizedComplex(x);
  if (x instanceof Float64Array) {
    const out = new Float64Array(x.length);
    for (let i = 0; i < x.length; i++) out[i] = sincUnnormalizedReal(x[i]);
    return out;
  }
  if (Array.isArray(x)) {
    return x.map((v) => {
      if (typeof v !== 'number') {
        throw new TypeError(`sincUnnormalized: expected numeric array element, got ${typeof v}`);
      }
      return sincUnnormalizedReal(v);
    });
  }
  throw new TypeError(
    `sincUnnormalized: expected number, Complex, number[], or Float64Array, got ${typeof x}`
  );
}
