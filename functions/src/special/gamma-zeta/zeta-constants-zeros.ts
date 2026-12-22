/**
 * Zeta-family functions: `PrimeZetaP`, `StieltjesGamma`, and `ZetaZero`.
 *
 * - `PrimeZetaP(s)`: Prime zeta function `P(s) = sum_{p prime} p^{-s}` for `s > 1`,
 *   evaluated via Möbius inversion `sum_{k>=1} (mu(k) / k) * ln(zeta(k*s))` using
 *   `Math.log1p(hurwitzZeta(k*s, 2))` for zero precision loss at large `k*s`.
 * - `StieltjesGamma(n, a?)`: Generalized Stieltjes constants `gamma_n(a)` (default `a = 1`),
 *   using exact `mpmath` (dps=50) double values for `a = 1, 0 <= n <= 20` and Blagouchine /
 *   Johansson's exponentially convergent `cosh^{-2}(pi*t)` integral for general `a > 0` or `n > 20`.
 * - `ZetaZero(k)`: `k`-th nontrivial zero `1/2 + i*t_k` of the Riemann zeta function via
 *   Gram-block isolation (Rosser's rule) and Brent root-finding on `riemannSiegelZ`.
 *
 * @packageDocumentation
 */

import { Complex } from '@danielsimonjr/mathts-core';
import { digammaScalar } from '@danielsimonjr/mathts-core/special';
import { hurwitzZeta } from './hurwitz-eta-bernoulli-euler.js';
import { eulergamma } from './everyday-scalars.js';
import { riemannSiegelZ } from '../wave-and-other/wave-functions.js';

// =============================================================================
// PrimeZetaP
// =============================================================================

/** Precomputed Möbius function `mu(k)` for `0 <= k <= 256`. */
const MOEBIUS_LIMIT = 256;
const MOEBIUS_TABLE: Int8Array = (() => {
  const mu = new Int8Array(MOEBIUS_LIMIT + 1);
  const isComposite = new Uint8Array(MOEBIUS_LIMIT + 1);
  const primes: number[] = [];
  mu[1] = 1;
  for (let i = 2; i <= MOEBIUS_LIMIT; i++) {
    if (!isComposite[i]) {
      primes.push(i);
      mu[i] = -1;
    }
    for (const p of primes) {
      if (i * p > MOEBIUS_LIMIT) break;
      isComposite[i * p] = 1;
      if (i % p === 0) {
        mu[i * p] = 0;
        break;
      }
      mu[i * p] = -mu[i];
    }
  }
  return mu;
})();

/** Compute `ln(zeta(x))` accurately for `x > 1` via `log1p(zeta(x) - 1)`. */
function logZetaReal(x: number): number {
  if (x >= 55) {
    // zeta(x) - 1 = 2^(-x) + 3^(-x) + 4^(-x) + ... directly avoids underflow relative to 1
    let sum = 0;
    for (let n = 2; n <= 64; n++) {
      const term = Math.pow(n, -x);
      sum += term;
      if (term <= sum * 1e-17) break;
    }
    return Math.log1p(sum);
  }
  // hurwitzZeta(x, 2) = sum_{k>=0} (k + 2)^(-x) = zeta(x) - 1
  return Math.log1p(hurwitzZeta(x, 2));
}

/**
 * Prime zeta function `P(s) = sum_{p prime} p^{-s}` for real `s > 1` (Mathematica `PrimeZetaP`).
 *
 * Computed via Möbius inversion `P(s) = sum_{k=1}^inf (mu(k) / k) * ln(zeta(k * s))`.
 *
 * @param s - Real argument (`s > 1`)
 * @returns `P(s)` (`Infinity` at `s = 1`, `0` at `s = Infinity`, `NaN` for `s < 1` or `NaN`)
 * @throws TypeError if `s` is not a number
 *
 * @example
 * PrimeZetaP(2) // 0.4522474200410655
 * PrimeZetaP(3) // 0.17476263929944354
 */
export function PrimeZetaP(s: number): number {
  if (typeof s !== 'number') {
    throw new TypeError('PrimeZetaP: expected a numeric argument');
  }
  if (Number.isNaN(s) || s < 1) return NaN;
  if (s === 1) return Infinity;
  if (s === Infinity) return 0;

  let sum = 0;
  for (let k = 1; k <= MOEBIUS_LIMIT; k++) {
    const mu = MOEBIUS_TABLE[k];
    if (mu === 0) continue;
    const ks = k * s;
    if (ks > 1074) break;
    const term = (mu / k) * logZetaReal(ks);
    sum += term;
    if (k > 2 && Math.abs(term) <= Math.abs(sum) * 1e-16) break;
  }
  return sum;
}

// =============================================================================
// StieltjesGamma
// =============================================================================

/**
 * Exact IEEE-754 double values of Stieltjes constants `gamma_0 .. gamma_20` (at `a = 1`),
 * pinned from `mpmath.stieltjes(n)` at `dps = 50`.
 */
const STIELTJES_TABLE: readonly number[] = [
  0.5772156649015329, // gamma_0
  -0.07281584548367673, // gamma_1
  -0.00969036319287232, // gamma_2
  0.002053834420303346, // gamma_3
  0.0023253700654673, // gamma_4
  0.0007933238173010627, // gamma_5
  -0.0002387693454301996, // gamma_6
  -0.000527289567057751, // gamma_7
  -0.0003521233538030395, // gamma_8
  -3.439477441808805e-5, // gamma_9
  0.0002053328149090648, // gamma_10
  0.0002701844395439035, // gamma_11
  0.0001672729121051402, // gamma_12
  -2.7463806603760158e-5, // gamma_13
  -0.00020920926205929996, // gamma_14
  -0.0002834686553202414, // gamma_15
  -0.00019969685830896976, // gamma_16
  2.6277037109918338e-5, // gamma_17
  0.0003073684081492528, // gamma_18
  0.0005036054530473557, // gamma_19
  0.00046634356151155945, // gamma_20
  0.00010443776975600011, // gamma_21
  -0.0005415995822039977, // gamma_22
  -0.0012439620904082457, // gamma_23
  -0.0015885112789035616, // gamma_24
  -0.0010745919527384888, // gamma_25
  0.0006568035186371545, // gamma_26
  0.0034778369136185382, // gamma_27
  0.00640006853170063, // gamma_28
  0.007371151770472239, // gamma_29
  0.003557728855573161, // gamma_30
  -0.007513325997815229, // gamma_31
  -0.025703729108420403, // gamma_32
  -0.04510673410808022, // gamma_33
  -0.051126928021508464, // gamma_34
  -0.020373043603861312, // gamma_35
];

/**
 * Compute generalized Stieltjes constant `gamma_n(a)` for `n >= 1`, `a > 0` via the
 * Blagouchine / Johansson integral (2015):
 *
 *   gamma_n(a) = -(pi / (2*(n + 1))) * int_{-inf}^{inf} (ln(a - 1/2 + i*t))^{n+1} / cosh^2(pi*t) dt
 *
 * shifting `a` upward via `gamma_n(a) = gamma_n(a + 1) + (ln a)^n / a` so `a > max(2, n/6)`.
 */
function stieltjesIntegral(n: number, aInit: number): number {
  let a = aInit;
  let shift = 0;
  const minA = Math.max(2, Math.ceil(n / 6));
  while (a <= minA) {
    shift += Math.pow(Math.log(a), n) / a;
    a += 1;
  }

  const h = n > 25 ? 0.025 : 0.04;
  const x = a - 0.5;
  const m = n + 1;
  let total = 0;
  for (let k = 0; k <= 500; k++) {
    const t = k * h;
    const ch = Math.cosh(Math.PI * t);
    if (ch > 1e150) break;
    // ln(x + i*t) = lr + i*li
    const lr = Math.log(Math.hypot(x, t));
    const li = Math.atan2(t, x);
    // (lr + i*li)^m in polar form: r^m * cos(m * theta)
    const r = Math.hypot(lr, li);
    const theta = Math.atan2(li, lr);
    const rePow = Math.pow(r, m) * Math.cos(m * theta);
    const weight = k === 0 ? 0.5 : 1;
    const term = (weight * rePow) / (ch * ch);
    total += term;
    if (k > 20 && Math.abs(term) <= Math.abs(total) * 1e-17) break;
  }
  return shift - (Math.PI / m) * h * total;
}

/**
 * Stieltjes constant `gamma_n` or generalized Stieltjes constant `gamma_n(a)`
 * (Mathematica `StieltjesGamma`).
 *
 * Appears in the Laurent expansion of the Hurwitz zeta function at `s = 1`:
 * `zeta(s, a) = 1 / (s - 1) + sum_{n=0}^inf ((-1)^n / n!) * gamma_n(a) * (s - 1)^n`.
 *
 * @param n - Non-negative integer order
 * @param a - Optional positive shift parameter (default `1`)
 * @returns `gamma_n(a)`
 * @throws TypeError if `n` or `a` is not a number
 * @throws RangeError if `n` is not a non-negative integer
 *
 * @example
 * StieltjesGamma(0)      // 0.5772156649015329
 * StieltjesGamma(1)      // -0.07281584548367673
 * StieltjesGamma(2, 2.5) // -0.10164285521155576
 */
export function StieltjesGamma(n: number, a: number = 1): number {
  if (typeof n !== 'number' || typeof a !== 'number') {
    throw new TypeError('StieltjesGamma: expected numeric arguments');
  }
  if (Number.isNaN(n) || Number.isNaN(a)) return NaN;
  if (!Number.isInteger(n) || n < 0) {
    throw new RangeError('StieltjesGamma: n must be a non-negative integer');
  }
  if (a <= 0 || !Number.isFinite(a)) return NaN;
  if (n > 100) {
    throw new RangeError('StieltjesGamma: n exceeds the supported maximum of 100');
  }
  if (n === 0) {
    return a === 1 ? eulergamma : -digammaScalar(a);
  }
  if (a === 1 && n < STIELTJES_TABLE.length) {
    return STIELTJES_TABLE[n];
  }
  return stieltjesIntegral(n, a);
}

// =============================================================================
// ZetaZero
// =============================================================================

/** Lanczos coefficients for complex log-gamma used in exact `theta(t)` for `t <= 40`. */
const LANCZOS_THETA = [
  0.99999999999980993, 676.5203681218851, -1259.1392167224028, 771.32342877765313,
  -176.61502916214059, 12.507343278686905, -0.13857109526572012, 9.9843695780195716e-6,
  1.5056327351493116e-7,
];

/** Riemann-Siegel theta function `theta(t)` for `t > 0`. */
function riemannSiegelThetaVal(t: number): number {
  if (t > 40) {
    const t2 = t * t;
    return (
      (t / 2) * Math.log(t / (2 * Math.PI)) -
      t / 2 -
      Math.PI / 8 +
      1 / (48 * t) +
      7 / (5760 * t * t2) +
      31 / (80640 * t * t2 * t2)
    );
  }
  // Im(ln Gamma(1/4 + i*t/2)) - (t/2)*ln(pi) via Lanczos g = 7 on z = 5/4 + i*t/2
  const zr = 0.25;
  const zi = t / 2;
  // ln Gamma(z) = ln Gamma(z + 1) - ln(z); z + 1 has Re = 1.25 > 0.5
  const u = zr; // (z + 1) - 1 = z
  let sr = LANCZOS_THETA[0];
  let si = 0;
  for (let i = 1; i < LANCZOS_THETA.length; i++) {
    const dr = u + i;
    const di = zi;
    const d2 = dr * dr + di * di;
    sr += (LANCZOS_THETA[i] * dr) / d2;
    si -= (LANCZOS_THETA[i] * di) / d2;
  }
  const tr = u + 7.5;
  const ti = zi;
  const logTr = Math.log(Math.hypot(tr, ti));
  const logTi = Math.atan2(ti, tr);
  // Im((u + 0.5 + i*zi) * (logTr + i*logTi) - (tr + i*ti) + ln(sr + i*si)) - atan2(zi, zr)
  const imLgZPlus1 = (u + 0.5) * logTi + zi * logTr - ti + Math.atan2(si, sr);
  const imLgZ = imLgZPlus1 - Math.atan2(zi, zr);
  return imLgZ - (t / 2) * Math.log(Math.PI);
}

/** Real principal Lambert W_0(x) for `x >= 0` (used to seed Gram points). */
function lambertW0Pos(x: number): number {
  if (x === 0) return 0;
  let w = x < 1 ? x : Math.log(x) - Math.log(Math.max(1, Math.log(x)));
  for (let i = 0; i < 20; i++) {
    const ew = Math.exp(w);
    const f = w * ew - x;
    const fp = ew * (w + 1);
    const dw = f / (fp - (f * ew * (w + 2)) / (2 * fp));
    w -= dw;
    if (Math.abs(dw) <= 1e-14 * Math.max(1, Math.abs(w))) break;
  }
  return w;
}

/** Compute the `n`-th Gram point `g_n` (`n >= -1`) solving `theta(g_n) = n * pi` for `t > 7`. */
function gramPoint(n: number): number {
  const target = n * Math.PI;
  let t: number;
  if (n === -1) {
    t = 9.666908056130657;
  } else if (n === 0) {
    t = 17.84559954041086;
  } else {
    const w = lambertW0Pos((n + 0.125) / Math.E);
    t = 2 * Math.PI * Math.exp(1 + w);
  }
  for (let i = 0; i < 15; i++) {
    const f = riemannSiegelThetaVal(t) - target;
    const fp = 0.5 * Math.log(t / (2 * Math.PI));
    const dt = f / fp;
    t -= dt;
    if (t < 7) t = 7.5;
    if (Math.abs(dt) <= 1e-12 * Math.max(1, t)) break;
  }
  return t;
}

/** Brent's method finding a root of `f` on `[a, b]` with `f(a) * f(b) <= 0`. */
function brentRoot(
  fn: (x: number) => number,
  aInit: number,
  bInit: number,
  faInit: number,
  fbInit: number
): number {
  let a = aInit;
  let b = bInit;
  let fa = faInit;
  let fb = fbInit;
  if (fa === 0) return a;
  if (fb === 0) return b;
  let c = a;
  let fc = fa;
  let d = b - a;
  let e = d;

  for (let iter = 0; iter < 80; iter++) {
    if ((fb > 0 && fc > 0) || (fb < 0 && fc < 0)) {
      c = a;
      fc = fa;
      d = b - a;
      e = d;
    }
    if (Math.abs(fc) < Math.abs(fb)) {
      a = b;
      b = c;
      c = a;
      fa = fb;
      fb = fc;
      fc = fa;
    }
    const tol = 2e-15 * Math.abs(b) + 1e-14;
    const xm = 0.5 * (c - b);
    if (Math.abs(xm) <= tol || fb === 0) return b;

    if (Math.abs(e) >= tol && Math.abs(fa) > Math.abs(fb)) {
      const s = fb / fa;
      let p: number;
      let q: number;
      if (a === c) {
        p = 2 * xm * s;
        q = 1 - s;
      } else {
        const q1 = fa / fc;
        const r = fb / fc;
        p = s * (2 * xm * q1 * (q1 - r) - (b - a) * (r - 1));
        q = (q1 - 1) * (r - 1) * (s - 1);
      }
      if (p > 0) q = -q;
      p = Math.abs(p);
      if (2 * p < Math.min(3 * xm * q - Math.abs(tol * q), Math.abs(e * q))) {
        e = d;
        d = p / q;
      } else {
        d = xm;
        e = d;
      }
    } else {
      d = xm;
      e = d;
    }
    a = b;
    fa = fb;
    b += Math.abs(d) > tol ? d : xm > 0 ? tol : -tol;
    fb = fn(b);
  }
  return b;
}

/** True if Gram point `g_m` (`m >= -1`) satisfies `(-1)^m * Z(g_m) > 0`. */
function isGoodGram(m: number, zVal: number): boolean {
  const expectedSign = m % 2 === 0 ? 1 : -1;
  return expectedSign * zVal > 0;
}

/**
 * Compute the `k`-th nontrivial zero `rho_k = 1/2 + i * t_k` of the Riemann zeta function
 * (Mathematica `ZetaZero`, `mpmath.zetazero`).
 *
 * For positive integer `k`, returns `Complex(0.5, t_k)` with `t_1 ≈ 14.134725141734693`.
 * For negative integer `k`, returns the conjugate `Complex(0.5, -t_{|k|})`.
 * Uses Gram-block isolation (Rosser's rule) and Brent's method on `riemannSiegelZ`.
 *
 * @param k - Non-zero integer zero index (`|k| <= 50000`)
 * @returns Complex zero `0.5 + i * t_k`
 * @throws TypeError if `k` is not a number
 * @throws RangeError if `k` is zero, not an integer, or exceeds the supported index limit
 *
 * @example
 * ZetaZero(1)  // Complex(0.5, 14.134725141734693)
 * ZetaZero(-1) // Complex(0.5, -14.134725141734693)
 */
export function ZetaZero(k: number): Complex {
  if (typeof k !== 'number') {
    throw new TypeError('ZetaZero: expected an integer index');
  }
  if (Number.isNaN(k)) return new Complex(NaN, NaN);
  if (!Number.isInteger(k) || k === 0) {
    throw new RangeError('ZetaZero: k must be a non-zero integer');
  }
  const neg = k < 0;
  const idx = Math.abs(k);
  if (idx > 50_000) {
    throw new RangeError('ZetaZero: |k| exceeds the supported maximum of 50000');
  }

  // Zero idx lies in Gram interval [g_{idx - 2}, g_{idx - 1}] when both endpoints are good.
  let aIdx = idx - 2;
  let bIdx = idx - 1;
  let gA = gramPoint(aIdx);
  let zA = riemannSiegelZ(gA);
  while (aIdx > -1 && !isGoodGram(aIdx, zA)) {
    aIdx -= 1;
    gA = gramPoint(aIdx);
    zA = riemannSiegelZ(gA);
  }

  let gB = gramPoint(bIdx);
  let zB = riemannSiegelZ(gB);
  while (!isGoodGram(bIdx, zB)) {
    bIdx += 1;
    gB = gramPoint(bIdx);
    zB = riemannSiegelZ(gB);
  }

  const blockZeros = bIdx - aIdx;
  const targetOffset = idx - 2 - aIdx; // 0-based index of the desired zero inside [gA, gB]

  let rootT: number;
  if (blockZeros === 1) {
    rootT = brentRoot(riemannSiegelZ, gA, gB, zA, zB);
  } else {
    // Rosser's rule: Gram block [gA, gB] contains exactly `blockZeros` zeros.
    // Refine grid density until all `blockZeros` sign changes are isolated.
    let brackets: Array<[number, number, number, number]> = [];
    for (let mult = 12; mult <= 384; mult *= 2) {
      const steps = blockZeros * mult;
      const dt = (gB - gA) / steps;
      brackets = [];
      let prevT = gA;
      let prevZ = zA;
      for (let s = 1; s <= steps; s++) {
        const curT = s === steps ? gB : gA + s * dt;
        const curZ = s === steps ? zB : riemannSiegelZ(curT);
        if (prevZ === 0 || curZ === 0 || (prevZ < 0 && curZ > 0) || (prevZ > 0 && curZ < 0)) {
          brackets.push([prevT, curT, prevZ, curZ]);
        }
        prevT = curT;
        prevZ = curZ;
      }
      if (brackets.length >= blockZeros) break;
    }
    const chosen = brackets[Math.min(targetOffset, brackets.length - 1)];
    if (!chosen) {
      throw new RangeError(`ZetaZero: failed to isolate zero #${idx}`);
    }
    rootT = brentRoot(riemannSiegelZ, chosen[0], chosen[1], chosen[2], chosen[3]);
  }

  return new Complex(0.5, neg ? -rootT : rootT);
}
