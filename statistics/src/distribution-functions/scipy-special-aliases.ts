/**
 * SciPy-compatible scalar distribution CDF / inverse-CDF and information-theoretic
 * special-function aliases (`#1627` / `FN-SPEC-1`):
 * - `betaincinv(a, b, y)` — inverse of regularized incomplete beta `I_x(a, b) = y`
 * - `gammaincinv(a, y)` — inverse of regularized lower incomplete gamma `P(a, x) = y`
 * - `gammainccinv(a, y)` — inverse of regularized upper incomplete gamma `Q(a, x) = y`
 * - `bdtr(k, n, p)` — binomial cumulative distribution function
 * - `chdtri(v, y)` — inverse of chi-squared survival function `Q(v/2, x/2) = y`
 * - `entr(x)` — elementwise entropy `-x ln(x)` (`0` at `0`, `-Infinity` for `x < 0`)
 * - `gdtr(a, b, x)` — gamma CDF with rate `a` and shape `b`: `P(b, a*x)`
 * - `gdtrix(a, b, p)` — inverse of `gdtr(a, b, x) = p` with respect to `x`
 * - `klDiv(x, y)` — elementwise Kullback-Leibler divergence `x ln(x/y) - x + y`
 * - `nbdtr(k, n, p)` — negative binomial cumulative distribution function
 * - `pdtr(k, m)` — Poisson cumulative distribution function
 *
 * @packageDocumentation
 */

import { mathTyped } from '@danielsimonjr/mathts-core';
import {
  betaincClosedScalar,
  betaincScalar,
  gammaincScalar,
  gammaincpScalar,
  lgammaScalar,
} from '@danielsimonjr/mathts-core/special';
import { f64Unary } from '@danielsimonjr/mathts-matrix/internal';
import { betaQuantile, gammaQuantile } from './cdf-quantile.js';

function betalnLocal(a: number, b: number): number {
  return lgammaScalar(a) + lgammaScalar(b) - lgammaScalar(a + b);
}

function f64BinaryAlias(
  a: Float64Array,
  b: Float64Array,
  fn: (x: number, y: number) => number,
  name: string
): Float64Array {
  if (a.length !== b.length) {
    throw new RangeError(`${name}: length mismatch (${a.length} vs ${b.length})`);
  }
  const out = new Float64Array(a.length);
  for (let i = 0; i < a.length; i++) out[i] = fn(a[i], b[i]);
  return out;
}

function f64TernaryAlias(
  a: Float64Array,
  b: Float64Array,
  c: Float64Array,
  fn: (x: number, y: number, z: number) => number,
  name: string
): Float64Array {
  if (a.length !== b.length || a.length !== c.length) {
    throw new RangeError(`${name}: length mismatch (${a.length}, ${b.length}, ${c.length})`);
  }
  const out = new Float64Array(a.length);
  for (let i = 0; i < a.length; i++) out[i] = fn(a[i], b[i], c[i]);
  return out;
}

/** Scalar kernel of {@link betaincinv}. */
export function betaincinvScalar(a: number, b: number, y: number): number {
  if (Number.isNaN(a) || Number.isNaN(b) || Number.isNaN(y)) return NaN;
  if (!(a > 0) || !(b > 0) || y < 0 || y > 1) return NaN;
  if (!Number.isFinite(a) || !Number.isFinite(b)) return NaN;
  if (y === 0) return 0;
  if (y === 1) return 1;
  if (a === 1) return -Math.expm1(Math.log1p(-y) / b);
  if (b === 1) return Math.pow(y, 1 / a);
  if (y > 0.5) return 1 - betaincinvScalar(b, a, 1 - y);

  let lo = 0;
  let hi = 1;
  let x = betaQuantile(y, a, b);
  if (!Number.isFinite(x) || x <= 0 || x >= 1) {
    x = Math.min(0.5, Math.max(1e-12, Math.exp((Math.log(y * a) + betalnLocal(a, b)) / a)));
  }
  const lnBeta = betalnLocal(a, b);
  for (let iter = 0; iter < 50; iter++) {
    const fx = betaincScalar(a, b, x) - y;
    if (fx === 0) return x;
    if (fx < 0) lo = x;
    else hi = x;
    const logPdf = (a - 1) * Math.log(x) + (b - 1) * Math.log1p(-x) - lnBeta;
    let next = 0.5 * (lo + hi);
    if (logPdf > -700 && logPdf < 700) {
      const pdf = Math.exp(logPdf);
      const hRatio = (a - 1) / x - (b - 1) / (1 - x);
      const newton = fx / pdf;
      const denom = 1 - 0.5 * newton * hRatio;
      const step = Math.abs(denom) > 0.2 ? newton / denom : newton;
      const candidate = x - step;
      // The step is below the spacing of x: the iteration has converged.
      if (candidate === x) return x;
      if (candidate > lo && candidate < hi) next = candidate;
    }
    const delta = Math.abs(next - x);
    x = next;
    if (delta <= 1e-15 * Math.max(x, 1e-300) || hi - lo <= 1e-15 * Math.max(x, 1e-300)) break;
  }
  return x;
}

function gammaincinvScalar(a: number, y: number, tail: 'lower' | 'upper' = 'lower'): number {
  if (Number.isNaN(a) || Number.isNaN(y)) return NaN;
  if (!(a > 0) || !Number.isFinite(a) || y < 0 || y > 1) return NaN;
  if (tail === 'lower') {
    if (y === 0) return 0;
    if (y === 1) return Infinity;
    if (a === 1) return -Math.log1p(-y);
  } else {
    if (y === 0) return Infinity;
    if (y === 1) return 0;
    if (a === 1) return -Math.log(y);
  }
  const isUpper = tail === 'upper';
  const lga = lgammaScalar(a);
  let x: number;
  if (!isUpper) {
    x = gammaQuantile(y, a, 1);
  } else if (y > 1e-12) {
    x = gammaQuantile(1 - y, a, 1);
  } else {
    const c = -Math.log(y) - lga;
    x = Math.max(a + 1, c);
    for (let i = 0; i < 6; i++) x = Math.max(1e-6, c + (a - 1) * Math.log(x));
  }
  if (!Number.isFinite(x) || x <= 0) x = Math.max(1e-12, a);

  const evalDiff = (v: number): number =>
    isUpper ? y - gammaincpScalar(a, v) : gammaincScalar(a, v) - y;
  let lo = 0;
  let hi = Infinity;
  let fx = evalDiff(x);
  if (fx < 0) {
    lo = x;
    let probe = Math.max(x * 2, a + 1);
    while (evalDiff(probe) < 0 && probe < 1e300) {
      lo = probe;
      probe *= 2;
    }
    hi = probe;
  } else if (fx > 0) {
    hi = x;
    let probe = x * 0.5;
    while (evalDiff(probe) > 0 && probe > 1e-300) {
      hi = probe;
      probe *= 0.5;
    }
    lo = probe;
  } else {
    return x;
  }
  for (let iter = 0; iter < 60; iter++) {
    fx = evalDiff(x);
    if (fx === 0) return x;
    if (fx < 0) lo = x;
    else hi = x;
    const logPdf = (a - 1) * Math.log(x) - x - lga;
    let next = Number.isFinite(hi) ? 0.5 * (lo + hi) : x * 2;
    if (logPdf > -700 && logPdf < 700) {
      const pdf = Math.exp(logPdf);
      const hRatio = (a - 1) / x - 1;
      const newton = fx / pdf;
      const denom = 1 - 0.5 * newton * hRatio;
      const step = Math.abs(denom) > 0.2 ? newton / denom : newton;
      const candidate = x - step;
      // The step is below the spacing of x: the iteration has converged.
      if (candidate === x) return x;
      if (candidate > lo && candidate < hi) next = candidate;
    }
    const delta = Math.abs(next - x);
    x = next;
    if (delta <= 1e-15 * Math.max(x, 1e-300) || hi - lo <= 1e-15 * Math.max(x, 1e-300)) break;
  }
  return x;
}

/**
 * Inverse of the regularized incomplete beta function: finds `x in [0, 1]` such that
 * `betainc(a, b, x) = y` (matches `scipy.special.betaincinv`).
 */
export const betaincinv = mathTyped('betaincinv', {
  'number, number, number': betaincinvScalar,
  'number, number, Float64Array': (a: number, b: number, ys: Float64Array): Float64Array =>
    f64Unary(ys, (y) => betaincinvScalar(a, b, y)),
  'Float64Array, Float64Array, Float64Array': (
    as: Float64Array,
    bs: Float64Array,
    ys: Float64Array
  ): Float64Array => f64TernaryAlias(as, bs, ys, betaincinvScalar, 'betaincinv'),
});

/**
 * Inverse of the regularized incomplete gamma function `gammaincinv(a, y, tail?)`.
 *
 * Solves `gammainc(a, x) = y` (`tail = 'lower'`, default) or `gammaincp(a, x) = y` (`tail = 'upper'`).
 */
export const gammaincinv = mathTyped('gammaincinv', {
  'number, number': (a: number, y: number): number => gammaincinvScalar(a, y, 'lower'),
  'number, number, string': (a: number, y: number, tail: string): number => {
    if (tail !== 'lower' && tail !== 'upper') {
      throw new RangeError(`gammaincinv: tail must be 'lower' or 'upper', got "${tail}"`);
    }
    return gammaincinvScalar(a, y, tail);
  },
  'number, Float64Array': (a: number, ys: Float64Array): Float64Array =>
    f64Unary(ys, (y) => gammaincinvScalar(a, y, 'lower')),
  'Float64Array, Float64Array': (as: Float64Array, ys: Float64Array): Float64Array =>
    f64BinaryAlias(as, ys, (a, y) => gammaincinvScalar(a, y, 'lower'), 'gammaincinv'),
});

/**
 * Inverse of the regularized upper incomplete gamma function: finds `x >= 0` such that
 * `gammaincp(a, x) = y` (matches `scipy.special.gammainccinv`).
 */
export function gammainccinv(a: number, y: number): number {
  return gammaincinvScalar(a, y, 'upper');
}

/**
 * Binomial cumulative distribution function `P(X <= floor(k))` for `X ~ Binomial(n, p)`,
 * matching `scipy.special.bdtr(k, n, p)`.
 */
export function bdtr(k: number, n: number, p: number): number {
  if (Number.isNaN(k) || Number.isNaN(n) || Number.isNaN(p)) return NaN;
  if (p < 0 || p > 1 || n < 0 || k < 0) return NaN;
  if (!Number.isFinite(n)) return NaN;
  const fk = Math.floor(k);
  if (fk >= n) return 1;
  if (p === 0) return 1;
  if (p === 1) return 0;
  return betaincClosedScalar(1 - p, n - fk, fk + 1, p);
}

/**
 * Inverse of the chi-squared survival function: finds `x >= 0` such that
 * `P(X > x) = y` for `X ~ chi^2(v)` (matches `scipy.special.chdtri(v, y)`).
 */
export function chdtri(v: number, y: number): number {
  if (Number.isNaN(v) || Number.isNaN(y)) return NaN;
  if (!(v > 0) || !Number.isFinite(v) || y < 0 || y > 1) return NaN;
  return 2 * gammainccinv(v / 2, y);
}

/** Scalar elementwise entropy `-x ln(x)` (`0` at `x = 0`, `-Infinity` for `x < 0`). */
function entrScalar(x: number): number {
  if (Number.isNaN(x)) return NaN;
  if (x === 0) return 0;
  if (x < 0) return -Infinity;
  if (x === Infinity) return -Infinity;
  return -x * Math.log(x);
}

/**
 * Elementwise entropy function `entr(x)` matching `scipy.special.entr`:
 * `-x * ln(x)` for `x > 0`, `0` for `x = 0`, `-Infinity` for `x < 0`.
 */
export function entr(x: number): number;
export function entr(x: Float64Array): Float64Array;
export function entr(x: readonly number[]): number[];
export function entr(
  x: number | Float64Array | readonly number[]
): number | Float64Array | number[] {
  if (typeof x === 'number') return entrScalar(x);
  if (x instanceof Float64Array) {
    const out = new Float64Array(x.length);
    for (let i = 0; i < x.length; i++) out[i] = entrScalar(x[i]);
    return out;
  }
  if (Array.isArray(x)) {
    return x.map((v) => {
      if (typeof v !== 'number') throw new TypeError(`entr: expected number, got ${typeof v}`);
      return entrScalar(v);
    });
  }
  throw new TypeError(`entr: expected number, number[], or Float64Array, got ${typeof x}`);
}

/**
 * Gamma cumulative distribution function with rate `a` and shape `b`:
 * `gdtr(a, b, x) = (a^b / Gamma(b)) * int_0^x t^(b - 1) exp(-a*t) dt = P(b, a*x)`,
 * matching `scipy.special.gdtr(a, b, x)`.
 */
export function gdtr(a: number, b: number, x: number): number {
  if (Number.isNaN(a) || Number.isNaN(b) || Number.isNaN(x)) return NaN;
  if (!(a > 0) || !(b > 0) || !Number.isFinite(a) || !Number.isFinite(b)) return NaN;
  if (x <= 0) return 0;
  if (x === Infinity) return 1;
  return gammaincScalar(b, a * x);
}

/**
 * Inverse of {@link gdtr} with respect to `x`: finds `x >= 0` such that `gdtr(a, b, x) = p`
 * (matches `scipy.special.gdtrix(a, b, p)`).
 */
export function gdtrix(a: number, b: number, p: number): number {
  if (Number.isNaN(a) || Number.isNaN(b) || Number.isNaN(p)) return NaN;
  if (!(a > 0) || !(b > 0) || !Number.isFinite(a) || !Number.isFinite(b)) return NaN;
  if (p < 0 || p > 1) return NaN;
  if (p === 0) return 0;
  if (p === 1) return Infinity;
  return gammaincinvScalar(b, p, 'lower') / a;
}

/** Scalar elementwise Kullback-Leibler divergence matching `scipy.special.kl_div`. */
function klDivScalar(x: number, y: number): number {
  if (Number.isNaN(x) || Number.isNaN(y)) return NaN;
  if (x < 0 || y < 0) return Infinity;
  if (x === 0) return y;
  if (y === 0) return Infinity;
  if (!Number.isFinite(x) || !Number.isFinite(y)) return NaN;
  return x * Math.log(x / y) - x + y;
}

/**
 * Elementwise Kullback-Leibler divergence `klDiv(x, y) = x * ln(x / y) - x + y`
 * matching `scipy.special.kl_div`.
 */
export function klDiv(x: number, y: number): number;
export function klDiv(x: readonly number[], y: readonly number[]): number[];
export function klDiv(x: Float64Array, y: Float64Array): Float64Array;
export function klDiv(
  x: number | readonly number[] | Float64Array,
  y: number | readonly number[] | Float64Array
): number | number[] | Float64Array {
  if (typeof x === 'number' && typeof y === 'number') {
    return klDivScalar(x, y);
  }
  if (x instanceof Float64Array && y instanceof Float64Array) {
    if (x.length !== y.length) {
      throw new RangeError(`klDiv: length mismatch (${x.length} vs ${y.length})`);
    }
    const out = new Float64Array(x.length);
    for (let i = 0; i < x.length; i++) out[i] = klDivScalar(x[i], y[i]);
    return out;
  }
  if (Array.isArray(x) && Array.isArray(y)) {
    if (x.length !== y.length) {
      throw new RangeError(`klDiv: length mismatch (${x.length} vs ${y.length})`);
    }
    return x.map((xi, i) => {
      const yi = y[i];
      if (typeof xi !== 'number' || typeof yi !== 'number') {
        throw new TypeError('klDiv: expected numeric arrays');
      }
      return klDivScalar(xi, yi);
    });
  }
  throw new TypeError(
    'klDiv: expected (number, number), (number[], number[]), or (Float64Array, Float64Array)'
  );
}

/**
 * Negative binomial cumulative distribution function matching `scipy.special.nbdtr(k, n, p)`:
 * sum_{j=0}^{floor(k)} C(n + j - 1, j) p^n (1 - p)^j = I_p(n, floor(k) + 1).
 */
export function nbdtr(k: number, n: number, p: number): number {
  if (Number.isNaN(k) || Number.isNaN(n) || Number.isNaN(p)) return NaN;
  if (k < 0 || n <= 0 || p < 0 || p > 1 || !Number.isFinite(n)) return NaN;
  if (k === Infinity) return 1;
  if (p === 0) return 0;
  if (p === 1) return 1;
  return betaincClosedScalar(p, n, Math.floor(k) + 1, 1 - p);
}

/**
 * Poisson cumulative distribution function matching `scipy.special.pdtr(k, m)`:
 * sum_{j=0}^{floor(k)} exp(-m) m^j / j! = Q(floor(k) + 1, m).
 */
export function pdtr(k: number, m: number): number {
  if (Number.isNaN(k) || Number.isNaN(m)) return NaN;
  if (k < 0 || m < 0) return NaN;
  if (m === 0) return 1;
  if (m === Infinity) return k === Infinity ? NaN : 0;
  if (k === Infinity) return 1;
  return gammaincpScalar(Math.floor(k) + 1, m);
}
