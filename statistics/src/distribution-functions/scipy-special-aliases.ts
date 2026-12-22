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

import {
  betaincScalar,
  gammaincScalar,
  gammaincpScalar,
  lgammaScalar,
} from '@danielsimonjr/mathts-core/special';
import { betaQuantile, gammaQuantile } from './cdf-quantile.js';

/**
 * Inverse of the regularized incomplete beta function: finds `x in [0, 1]` such that
 * `betainc(a, b, x) = y` (matches `scipy.special.betaincinv`).
 */
export function betaincinv(a: number, b: number, y: number): number {
  if (Number.isNaN(a) || Number.isNaN(b) || Number.isNaN(y)) return NaN;
  if (!(a > 0) || !(b > 0) || !Number.isFinite(a) || !Number.isFinite(b)) return NaN;
  if (y < 0 || y > 1) return NaN;
  if (y === 0) return 0;
  if (y === 1) return 1;
  return betaQuantile(y, a, b);
}

/**
 * Inverse of the regularized lower incomplete gamma function: finds `x >= 0` such that
 * `gammainc(a, x) = y` (matches `scipy.special.gammaincinv`).
 */
export function gammaincinv(a: number, y: number): number {
  if (Number.isNaN(a) || Number.isNaN(y)) return NaN;
  if (!(a > 0) || !Number.isFinite(a)) return NaN;
  if (y < 0 || y > 1) return NaN;
  if (y === 0) return 0;
  if (y === 1) return Infinity;
  let x = gammaQuantile(y, a, 1);
  if (!Number.isFinite(x) || x <= 0) return x;
  // Polish with Newton on P(a, x) - y using exact PDF derivative x^(a-1) e^(-x) / Gamma(a)
  const lgA = lgammaScalar(a);
  for (let i = 0; i < 8; i++) {
    const f = gammaincScalar(a, x) - y;
    const fp = Math.exp((a - 1) * Math.log(x) - x - lgA);
    if (fp === 0 || !Number.isFinite(fp)) break;
    const dx = f / fp;
    const next = x - dx;
    if (next <= 0) {
      x *= 0.5;
    } else {
      x = next;
    }
    if (Math.abs(dx) <= 1e-14 * x) break;
  }
  return x;
}

/**
 * Inverse of the regularized upper incomplete gamma function: finds `x >= 0` such that
 * `gammaincp(a, x) = y` (matches `scipy.special.gammainccinv`).
 *
 * Uses direct upper-tail Halley/Newton polishing on `ln(Q(a, x)) - ln(y)` so deep upper
 * tails (e.g. `y = 1e-12`) stay accurate to ~1e-14 without `1 - y` cancellation.
 */
export function gammainccinv(a: number, y: number): number {
  if (Number.isNaN(a) || Number.isNaN(y)) return NaN;
  if (!(a > 0) || !Number.isFinite(a)) return NaN;
  if (y < 0 || y > 1) return NaN;
  if (y === 0) return Infinity;
  if (y === 1) return 0;
  let x: number;
  if (y > 1e-12) {
    x = gammaQuantile(1 - y, a, 1);
  } else {
    // Asymptotic upper-tail seed: Q(a, x) ~ x^(a-1) e^(-x) / Gamma(a) = y
    const c = -Math.log(y) - lgammaScalar(a);
    x = Math.max(a + 1, c);
    for (let i = 0; i < 6; i++) {
      x = Math.max(1e-12, c + (a - 1) * Math.log(x));
    }
  }
  if (!Number.isFinite(x) || x <= 0) return x;
  const lgA = lgammaScalar(a);
  const logY = Math.log(y);
  for (let i = 0; i < 16; i++) {
    const q = gammaincpScalar(a, x);
    if (q <= 0 || !Number.isFinite(q)) {
      x *= 0.9;
      continue;
    }
    // g(x) = ln(Q(a, x)) - ln(y), g'(x) = -pdf(x) / Q(a, x)
    const g = Math.log(q) - logY;
    const logPdf = (a - 1) * Math.log(x) - x - lgA;
    const gp = -Math.exp(logPdf - Math.log(q));
    if (gp === 0 || !Number.isFinite(gp)) break;
    const dx = g / gp;
    const next = x - dx;
    x = next > 0 ? next : 0.5 * x;
    if (Math.abs(dx) <= 1e-14 * x) break;
  }
  return x;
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
  return betaincScalar(n - fk, fk + 1, 1 - p);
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
  return gammaincinv(b, p) / a;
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
  return betaincScalar(n, Math.floor(k) + 1, p);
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
