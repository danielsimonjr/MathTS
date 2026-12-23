/**
 * Numerically careful elementary helpers of `scipy.special`: `cosm1`, `exp10`, `exprel`, `cotdg`,
 * the elementwise Box-Cox transforms, `gammasgn`, `ellipkm1` and the multifactorial `factorialk`.
 *
 * Every function except `factorialk` accepts numbers, `number[]` and `Float64Array` arguments,
 * and broadcasts a number over a vector.
 *
 * @packageDocumentation
 */
import { Complex, isComplex } from '@danielsimonjr/mathts-core';
import {
  cxExp,
  cxLgamma,
  cxLog,
  cxMul,
  cxDiv,
  cxSub,
  type Cx,
} from '@danielsimonjr/mathts-core/special';
import { realUfunc } from '@danielsimonjr/mathts-statistics/internal/analysis';
import { cosd } from '@danielsimonjr/mathts-trigonometry';
import { ArithmeticGeometricMean } from '../integrals-and-elliptic/elliptic-extended.js';

const DEGREE = Math.PI / 180;

/**
 * `cos(x) - 1` without the cancellation near `x = 0` (`scipy.special.cosm1`), as `-2 sin^2(x/2)`.
 *
 * @example
 * cosm1(1e-9) // -5e-19, where Math.cos(1e-9) - 1 is 0
 */
export const cosm1 = /* @__PURE__ */ realUfunc('cosm1', (x: number): number => {
  const s = Math.sin(x / 2);
  return s === 0 ? 0 : -2 * s * s;
});

/**
 * `10^x` (`scipy.special.exp10`).
 *
 * @example
 * exp10(3) // 1000
 */
export const exp10 = /* @__PURE__ */ realUfunc('exp10', (x: number): number => Math.pow(10, x));

/**
 * Relative error exponential `(exp(x) - 1) / x`, with the value 1 at `x = 0`
 * (`scipy.special.exprel`).
 *
 * @example
 * exprel(1e-20) // 1
 */
export const exprel = /* @__PURE__ */ realUfunc('exprel', (x: number): number => {
  if (Math.abs(x) < 1e-16) return 1;
  if (x === Infinity) return Infinity;
  // exp(x) overflows for x > 709.78, but exp(x) / x is still finite up to x = 716.3.
  if (x > 700) return (Math.exp(x / 2) / x) * Math.exp(x / 2);
  return Math.expm1(x) / x;
});

/** Cosine of an angle in degrees, exact at the multiples of 60 and 90 (`scipy.special.cosdg`). */
export const cosdg = cosd;

/**
 * Cotangent of an angle in degrees (`scipy.special.cotdg`): exactly 0 at odd multiples of 90 and
 * Infinity at every multiple of 180.
 *
 * `cotd` differs only at the poles: it follows MATLAB, where the sign of the infinity depends on
 * the multiple of 180.
 *
 * @example
 * cotdg(45) // 1
 */
export const cotdg = /* @__PURE__ */ realUfunc('cotdg', (x: number): number => {
  const r = Math.abs(x) % 180;
  if (Number.isNaN(r)) return NaN;
  const sign = x < 0 ? -1 : 1;
  if (r === 0) return Infinity;
  if (r === 45) return sign;
  if (r === 90) return 0;
  if (r === 135) return -sign;
  if (r < 45) return sign / Math.tan(r * DEGREE);
  if (r < 135) return sign * Math.tan((90 - r) * DEGREE);
  return -sign / Math.tan((180 - r) * DEGREE);
});

/** Box-Cox transform of a positive value given by its logarithm: `(exp(lmbda logX) - 1) / lmbda`. */
function boxcoxOfLog(logX: number, lmbda: number): number {
  if (Math.abs(lmbda) < 1e-19) return logX;
  const t = lmbda * logX;
  if (t < 709) return Math.expm1(t) / lmbda;
  return Math.sign(lmbda) * Math.exp(t - Math.log(Math.abs(lmbda))) - 1 / lmbda;
}

/**
 * Elementwise Box-Cox transform `(x^lmbda - 1) / lmbda`, or `ln(x)` for `lmbda = 0`
 * (`scipy.special.boxcox`). NaN for `x < 0`.
 *
 * `boxcox` is the sample transform of `scipy.stats`, which needs positive data and can estimate
 * `lmbda`; this function works on single values, on `x = 0` and on a vector of `lmbda`.
 *
 * @example
 * boxcoxTransform(2, 0.5) // 0.8284271247461901
 */
export const boxcoxTransform = /* @__PURE__ */ realUfunc(
  'boxcoxTransform',
  (x: number, lmbda: number): number => boxcoxOfLog(Math.log(x), lmbda)
);

/**
 * Elementwise Box-Cox transform of `1 + x`, accurate for `x` near 0 (`scipy.special.boxcox1p`).
 *
 * @example
 * boxcox1p(1e-12, 0.5) // 9.9999999999975e-13
 */
export const boxcox1p = /* @__PURE__ */ realUfunc('boxcox1p', (x: number, lmbda: number): number =>
  boxcoxOfLog(Math.log1p(x), lmbda)
);

/**
 * Sign of the gamma function (`scipy.special.gammasgn`): 1 or -1, and NaN at the negative
 * integers. `gammasgn(0)` is 1 and `gammasgn(-0)` is -1, the signs of the one-sided limits.
 *
 * @example
 * gammasgn(-0.5) // -1
 */
export const gammasgn = /* @__PURE__ */ realUfunc('gammasgn', (x: number): number => {
  if (x > 0) return 1;
  if (x === 0) return Object.is(x, -0) ? -1 : 1;
  const floor = Math.floor(x);
  if (!Number.isFinite(x) || floor === x) return NaN;
  return floor % 2 === 0 ? 1 : -1;
});

/**
 * Complete elliptic integral of the first kind around `m = 1`: `ellipkm1(p) = K(1 - p)`
 * (`scipy.special.ellipkm1`). Takes `p >= 0` directly, so it is accurate for a tiny `p`, where
 * `ellipticK(1 - p)` is not.
 *
 * @example
 * ellipkm1(1e-300) // 346.7740583102267
 */
export const ellipkm1 = /* @__PURE__ */ realUfunc('ellipkm1', (p: number): number => {
  if (!(p >= 0)) return NaN;
  if (p === 0) return Infinity;
  if (p === Infinity) return 0;
  return Math.PI / (2 * ArithmeticGeometricMean(1, Math.sqrt(p)));
});

/** Options of {@link factorialk}. */
export interface FactorialkOptions {
  /** Return the exact `bigint` instead of a floating-point number (integer arguments only). */
  exact?: boolean;
  /**
   * `'zero'` (default): integer `n` and `k`, and 0 for a negative `n`.
   * `'complex'`: the analytic extension `k^((n-1)/k) Gamma(n/k + 1) / Gamma(1/k + 1)` for real or
   * complex `n` and `k`. It agrees with the multifactorial only for `n = 1 (mod k)`.
   */
  extend?: 'zero' | 'complex';
}

function toCx(name: string, value: unknown): Cx {
  if (typeof value === 'number') return { re: value, im: 0 };
  if (isComplex(value)) return { re: value.re, im: value.im };
  throw new TypeError(`factorialk: ${name} must be a number or Complex`);
}

/** The analytic extension of the multifactorial. */
function multifactorialExtension(n: Cx, k: Cx): Cx {
  if (k.re === 0 && k.im === 0) throw new RangeError('factorialk: k must not be 0');
  const ratio = cxDiv(n, k);
  // The gamma factor has a pole when n is a negative multiple of k.
  if (ratio.im === 0 && Number.isInteger(ratio.re) && ratio.re < 0) return { re: NaN, im: NaN };
  const one: Cx = { re: 1, im: 0 };
  const power = cxDiv(cxMul(cxSub(n, one), cxLog(k)), k);
  const invK = cxDiv(one, k);
  const top = cxLgamma({ re: ratio.re + 1, im: ratio.im });
  const bottom = cxLgamma({ re: invK.re + 1, im: invK.im });
  return cxExp(cxSub({ re: power.re + top.re, im: power.im + top.im }, bottom));
}

/**
 * Multifactorial of order `k`: `n (n - k) (n - 2k) ...` down to the last positive factor
 * (`scipy.special.factorialk`). `k = 1` is the factorial, and `k = 2` the double factorial.
 *
 * @param n - An integer, or a real or complex number with `extend: 'complex'`
 * @param k - A positive integer, or a nonzero real or complex number with `extend: 'complex'`
 * @param options - See {@link FactorialkOptions}
 * @returns A `number`, NaN for a NaN argument; a `bigint` with `exact: true`; a `Complex` for a complex argument
 *
 * @example
 * factorialk(7, 3) // 7 * 4 * 1 = 28
 * factorialk(100, 3, { exact: true }) // 100 * 97 * ... * 1 as a bigint
 */
export function factorialk(
  n: number,
  k: number,
  options?: FactorialkOptions & { exact?: false }
): number;
export function factorialk(
  n: number,
  k: number,
  options: FactorialkOptions & { exact: true }
): bigint;
export function factorialk(
  n: number | Complex,
  k: number | Complex,
  options: FactorialkOptions & { extend: 'complex' }
): number | Complex;
export function factorialk(
  n: number | Complex,
  k: number | Complex,
  options: FactorialkOptions = {}
): number | bigint | Complex {
  const { exact = false, extend = 'zero' } = options;
  if (typeof exact !== 'boolean') throw new TypeError('factorialk: exact must be a boolean');
  if (extend === 'complex') {
    if (exact) throw new RangeError("factorialk: exact is not available with extend: 'complex'");
    const value = multifactorialExtension(toCx('n', n), toCx('k', k));
    const real = typeof n === 'number' && typeof k === 'number' && k > 0;
    return real ? value.re : new Complex(value.re, value.im);
  }
  if (extend !== 'zero') {
    throw new RangeError(`factorialk: extend must be 'zero' or 'complex', got ${String(extend)}`);
  }
  if (typeof n !== 'number' || typeof k !== 'number') {
    throw new TypeError("factorialk: n and k must be numbers unless extend is 'complex'");
  }
  if (!exact && (Number.isNaN(n) || Number.isNaN(k))) return NaN;
  if (!Number.isSafeInteger(n) || !Number.isSafeInteger(k)) {
    throw new RangeError("factorialk: n and k must be integers unless extend is 'complex'");
  }
  if (k < 1) throw new RangeError(`factorialk: k must be positive, got ${k}`);
  if (exact) {
    if (n < 0) return 0n;
    let product = 1n;
    for (let f = n; f > 1; f -= k) product *= BigInt(f);
    return product;
  }
  if (n < 0) return 0;
  let product = 1;
  for (let f = n; f > 1 && product < Infinity; f -= k) product *= f;
  return product;
}
