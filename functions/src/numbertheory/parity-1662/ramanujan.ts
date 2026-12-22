/**
 * Ramanujan tau function and associated analytic L-function, phase theta, and Z-function
 * (`RamanujanTau`, `RamanujanTauL`, `RamanujanTauTheta`, `RamanujanTauZ`).
 *
 * - `ramanujanTau(n)` computes exact `tau(n)` via Jacobi's identity
 *   `Delta(q) = q * (sum_{k>=0} (-1)^k (2k+1) q^(k(k+1)/2))^8` using exact `BigInt` arithmetic.
 * - `ramanujanTauL(s)` evaluates the analytic continuation of `L_tau(s) = sum tau(n) n^(-s)`
 *   over the entire real line and complex plane via the rotated Lavrik incomplete-gamma
 *   functional equation (and direct Dirichlet series for `Re(s) >= 25`).
 * - `ramanujanTauTheta(t)` evaluates the continuous phase `Im(ln Gamma(6 + i*t)) - t * ln(2*pi)`.
 * - `ramanujanTauZ(t)` evaluates the real-valued Hardy Z-function `exp(i * theta_tau(t)) * L_tau(6 + i*t)`.
 *
 * @packageDocumentation
 */

import { Complex, isComplex } from '@danielsimonjr/mathts-core';
import { assertLoopOrder } from '../../shared/limits.js';

/** Maximum index `n` supported by {@link ramanujanTau} (10,000 terms compute in milliseconds). */
const RAMANUJAN_TAU_MAX_N = 10_000;

/** Lanczos coefficients for `g = 7`, `n = 9` (Paul Godfrey; accurate to ~1e-15 on `Re(z) >= 0.5`). */
const LANCZOS_G = 7;
const LANCZOS_P: readonly number[] = [
  0.99999999999980993, 676.5203681218851, -1259.1392167224028, 771.32342877765313,
  -176.61502916214059, 12.507343278686905, -0.13857109526572012, 9.9843695780195716e-6,
  1.5056327351493116e-7,
];

const TWO_PI = 2 * Math.PI;
const LN_TWO_PI = Math.log(TWO_PI);
const HALF_LN_TWO_PI = 0.5 * LN_TWO_PI;

/** Lazily grown cache of exact `tau(0..cachedMax)` (`tau[0] = 0n`, `tau[1] = 1n`, ...). */
let tauCache: bigint[] = [0n, 1n];

/** Multiply two truncated BigInt power series of length `len`. */
function mulTrunc(a: readonly bigint[], b: readonly bigint[], len: number): bigint[] {
  const out = new Array<bigint>(len).fill(0n);
  for (let i = 0; i < len; i++) {
    const ai = a[i];
    if (ai === 0n) continue;
    const lim = len - i;
    for (let j = 0; j < lim; j++) {
      const bj = b[j];
      if (bj !== 0n) out[i + j] += ai * bj;
    }
  }
  return out;
}

/** Ensure `tauCache` holds exact values up to at least index `n`. */
function ensureTauCache(n: number): void {
  if (n < tauCache.length) return;
  const target = Math.min(RAMANUJAN_TAU_MAX_N, Math.max(n, Math.min(n * 2, 256)));
  // Compute S(q) = sum_{k>=0} (-1)^k (2k+1) q^(k(k+1)/2) truncated to degree target - 1.
  const len = target;
  const s = new Array<bigint>(len).fill(0n);
  for (let k = 0; ; k++) {
    const e = (k * (k + 1)) >>> 1;
    if (e >= len) break;
    s[e] = BigInt((k & 1) === 0 ? 2 * k + 1 : -(2 * k + 1));
  }
  const s2 = mulTrunc(s, s, len);
  const s4 = mulTrunc(s2, s2, len);
  const s8 = mulTrunc(s4, s4, len);
  const next = new Array<bigint>(target + 1);
  next[0] = 0n;
  for (let i = 0; i < len; i++) {
    next[i + 1] = s8[i];
  }
  tauCache = next;
}

/**
 * Compute the `n`-th Ramanujan tau number `tau(n)` (OEIS A000594), the coefficient of
 * `q^n` in the modular discriminant `Delta(q) = q * prod_{m>=1} (1 - q^m)^24`.
 *
 * Matches Wolfram Language `RamanujanTau[n]`. Computed exactly via Jacobi's identity
 * using `BigInt` polynomial squaring.
 *
 * @param n - Positive integer index (`1 <= n <= 10,000`)
 * @returns Exact `tau(n)` (`number` for `number` input, `bigint` for `bigint` input)
 * @throws TypeError if `n` is not a `number` or `bigint`
 * @throws RangeError if `n < 1`, non-integer, or `n > 10,000`
 *
 * @example
 * ```ts
 * ramanujanTau(1); // 1
 * ramanujanTau(2); // -24
 * ramanujanTau(3); // 252
 * ramanujanTau(4); // -1472
 * ```
 */
export function ramanujanTau(n: number): number;
export function ramanujanTau(n: bigint): bigint;
export function ramanujanTau(n: number | bigint): number | bigint {
  let idx: number;
  if (typeof n === 'bigint') {
    if (n < 1n || n > BigInt(RAMANUJAN_TAU_MAX_N)) {
      throw new RangeError(`ramanujanTau: n must be an integer in [1, ${RAMANUJAN_TAU_MAX_N}]`);
    }
    idx = Number(n);
  } else if (typeof n === 'number') {
    if (!Number.isSafeInteger(n) || n < 1) {
      throw new RangeError('ramanujanTau: n must be a positive integer');
    }
    assertLoopOrder('ramanujanTau', 'n', n, RAMANUJAN_TAU_MAX_N);
    idx = n;
  } else {
    throw new TypeError('ramanujanTau: n must be a number or bigint');
  }
  ensureTauCache(idx);
  const val = tauCache[idx];
  return typeof n === 'bigint' ? val : Number(val);
}

// =============================================================================
// Complex Analytic Helpers: logGamma, upper incomplete gamma CF
// =============================================================================

interface Cx {
  re: number;
  im: number;
}

/**
 * Continuous complex `ln Gamma(z)` via Lanczos approximation (`Re(z) >= 0.5`) and
 * Euler reflection (`Re(z) < 0.5`). Unwrapped along vertical lines in `Re(z) >= 0.5`.
 */
function complexLogGamma(zr: number, zi: number): Cx {
  if (zr < 0.5) {
    // Reflection: ln Gamma(z) = ln(pi) - ln(sin(pi*z)) - ln Gamma(1 - z)
    const ref = complexLogGamma(1 - zr, -zi);
    const pr = Math.PI * zr;
    const pi = Math.PI * zi;
    // sin(pr + i*pi) = sin(pr)*cosh(pi) + i*cos(pr)*sinh(pi)
    const sr = Math.sin(pr) * Math.cosh(pi);
    const si = Math.cos(pr) * Math.sinh(pi);
    const lnSinRe = 0.5 * Math.log(sr * sr + si * si);
    const lnSinIm = Math.atan2(si, sr);
    return {
      re: Math.log(Math.PI) - lnSinRe - ref.re,
      im: -lnSinIm - ref.im,
    };
  }
  const xm1r = zr - 1;
  const xm1i = zi;
  let ar = LANCZOS_P[0];
  let ai = 0;
  for (let i = 1; i < LANCZOS_P.length; i++) {
    const dr = xm1r + i;
    const di = xm1i;
    const denom = dr * dr + di * di;
    const c = LANCZOS_P[i] / denom;
    ar += c * dr;
    ai -= c * di;
  }
  const tr = xm1r + LANCZOS_G + 0.5;
  const ti = xm1i;
  const lnTr = 0.5 * Math.log(tr * tr + ti * ti);
  const lnTi = Math.atan2(ti, tr);
  // (xm1 + 0.5) * ln(t) - t + 0.5*ln(2*pi) + ln(A)
  const pRe = xm1r + 0.5;
  const pIm = xm1i;
  const prodRe = pRe * lnTr - pIm * lnTi;
  const prodIm = pRe * lnTi + pIm * lnTr;
  const lnAr = 0.5 * Math.log(ar * ar + ai * ai);
  const lnAi = Math.atan2(ai, ar);
  return {
    re: HALF_LN_TWO_PI + prodRe - tr + lnAr,
    im: prodIm - ti + lnAi,
  };
}

/**
 * Evaluate the scaled upper incomplete gamma factor `h(s, z) = e^z * z^(-s) * Gamma(s, z)`
 * via Legendre's continued fraction using modified Lentz's algorithm.
 */
function incompleteGammaCF(sr: number, si: number, zr: number, zi: number): Cx {
  const tiny = 1e-300;
  let br = zr + 1 - sr;
  let bi = zi - si;
  let cr = 1 / tiny;
  let ci = 0;
  let bMag2 = br * br + bi * bi;
  let dr: number;
  let di: number;
  if (bMag2 < tiny * tiny) {
    dr = 1 / tiny;
    di = 0;
  } else {
    dr = br / bMag2;
    di = -bi / bMag2;
  }
  let hr = dr;
  let hi = di;

  for (let i = 1; i <= 600; i++) {
    // a_i = -i * (i - s) = -i*(i - sr) + i*(i*si)
    const anr = -i * (i - sr);
    const ani = i * si;
    br += 2;

    // d = an * d + b
    let ndr = anr * dr - ani * di + br;
    let ndi = anr * di + ani * dr + bi;
    let dMag2 = ndr * ndr + ndi * ndi;
    if (dMag2 < tiny * tiny) {
      ndr = tiny;
      ndi = 0;
      dMag2 = tiny * tiny;
    }
    // d = 1 / d
    dr = ndr / dMag2;
    di = -ndi / dMag2;

    // c = b + an / c
    const cMag2 = cr * cr + ci * ci;
    const qcr = (anr * cr + ani * ci) / cMag2;
    const qci = (ani * cr - anr * ci) / cMag2;
    cr = br + qcr;
    ci = bi + qci;
    if (cr * cr + ci * ci < tiny * tiny) {
      cr = tiny;
      ci = 0;
    }

    // delta = d * c
    const delR = dr * cr - di * ci;
    const delI = dr * ci + di * cr;
    const nhr = hr * delR - hi * delI;
    const nhi = hr * delI + hi * delR;
    hr = nhr;
    hi = nhi;

    if ((delR - 1) * (delR - 1) + delI * delI < 1e-30) {
      break;
    }
  }
  return { re: hr, im: hi };
}

/** Evaluate `L_tau(sr + i * si)` via direct Dirichlet series (large `Re(s)`) or rotated Lavrik formula. */
function ramanujanTauLCore(sr: number, si: number): Cx {
  if (!Number.isFinite(sr) || !Number.isFinite(si)) {
    return { re: NaN, im: NaN };
  }
  // Trivial zeros at non-positive integers s = 0, -1, -2, ...
  if (si === 0 && sr <= 0 && Number.isInteger(sr)) {
    return { re: 0, im: 0 };
  }
  // Direct Dirichlet series for Re(s) >= 25 converges in < 30 terms with no gamma scaling risk.
  if (sr >= 25) {
    ensureTauCache(80);
    let sumR = 1;
    let sumI = 0;
    for (let n = 2; n <= 80; n++) {
      const tn = Number(tauCache[n]);
      const lnN = Math.log(n);
      const mag = tn * Math.exp(-sr * lnN);
      const ang = -si * lnN;
      const tr = mag * Math.cos(ang);
      const ti = mag * Math.sin(ang);
      sumR += tr;
      sumI += ti;
      if (tr * tr + ti * ti < 1e-32 * (sumR * sumR + sumI * sumI)) {
        break;
      }
    }
    return { re: sumR, im: sumI };
  }

  // Rotated Lavrik incomplete-gamma formula:
  // Choose rotation angle alpha in (-pi/2, pi/2) to cancel e^(-pi*|t|/2) decay of Gamma(s).
  const absT = Math.abs(si);
  let alpha = 0;
  if (absT >= 2) {
    const raw = ((absT - 2) / (absT + 4)) * 1.42;
    alpha = Math.min(1.4, raw) * (si >= 0 ? 1 : -1);
  }
  const cosA = Math.cos(alpha);
  const sinA = Math.sin(alpha);
  // Required terms so exp(-2*pi*n*cosA) < 1e-18 -> 2*pi*n*cosA > 42.
  const nMax = Math.min(600, Math.max(25, Math.ceil(45 / (TWO_PI * cosA))));
  ensureTauCache(nMax);

  const p1r = Math.cos(sr * alpha);
  const p1i = Math.sin(sr * alpha);
  const p2r = Math.cos(-(12 - sr) * alpha);
  const p2i = Math.sin(-(12 - sr) * alpha);

  let totR = 0;
  let totI = 0;
  for (let n = 1; n <= nMax; n++) {
    const x = TWO_PI * n;
    const xCos = x * cosA;
    if (xCos > 50) break;
    const xSin = x * sinA;
    const expMag = Math.exp(-xCos);
    const e1r = expMag * Math.cos(-xSin);
    const e1i = expMag * Math.sin(-xSin);
    const e2r = e1r;
    const e2i = -e1i;

    const h1 = incompleteGammaCF(sr, si, xCos, xSin);
    const h2 = incompleteGammaCF(12 - sr, -si, xCos, -xSin);

    // t1 = phase1 * exp(-z1) * h1
    const a1r = p1r * e1r - p1i * e1i;
    const a1i = p1r * e1i + p1i * e1r;
    const t1r = a1r * h1.re - a1i * h1.im;
    const t1i = a1r * h1.im + a1i * h1.re;

    // t2 = phase2 * exp(-z2) * h2
    const a2r = p2r * e2r - p2i * e2i;
    const a2i = p2r * e2i + p2i * e2r;
    const t2r = a2r * h2.re - a2i * h2.im;
    const t2i = a2r * h2.im + a2i * h2.re;

    const tn = Number(tauCache[n]);
    totR += tn * (t1r + t2r);
    totI += tn * (t1i + t2i);
  }

  // Scale by (2*pi)^s / Gamma(s) * exp(-t * alpha) in log space.
  const lg = complexLogGamma(sr, si);
  const logScaleR = sr * LN_TWO_PI - lg.re - si * alpha;
  const logScaleI = si * LN_TWO_PI - lg.im;
  const scaleMag = Math.exp(logScaleR);
  const scaleR = scaleMag * Math.cos(logScaleI);
  const scaleI = scaleMag * Math.sin(logScaleI);

  return {
    re: scaleR * totR - scaleI * totI,
    im: scaleR * totI + scaleI * totR,
  };
}

/**
 * Evaluate the Ramanujan tau L-function `L_tau(s) = sum_{n=1}^infty tau(n) / n^s`
 * and its analytic continuation to all real or complex `s`.
 *
 * Matches Wolfram Language `RamanujanTauL[s]`:
 * - Returns `number` for real `number` arguments (`L_tau(6) ≈ 0.7921228386460306`,
 *   trivial zeros `L_tau(0) = L_tau(-1) = ... = 0`, `L_tau(+Infinity) = 1`).
 * - Returns {@link Complex} for `Complex` arguments.
 *
 * @param s - Real `number` or {@link Complex} point
 * @returns Value of `L_tau(s)`
 * @throws TypeError if `s` is not a `number` or `Complex`
 *
 * @example
 * ```ts
 * ramanujanTauL(6);  // ~0.7921228386460306
 * ramanujanTauL(14); // ~0.9985830631627461
 * ramanujanTauL(0);  // 0
 * ```
 */
export function ramanujanTauL(s: number): number;
export function ramanujanTauL(s: Complex): Complex;
export function ramanujanTauL(s: number | Complex): number | Complex {
  if (typeof s === 'number') {
    if (Number.isNaN(s) || s === -Infinity) return NaN;
    if (s === Infinity) return 1;
    return ramanujanTauLCore(s, 0).re;
  }
  if (isComplex(s)) {
    const res = ramanujanTauLCore(s.re, s.im);
    return new Complex(res.re, res.im);
  }
  throw new TypeError('ramanujanTauL: s must be a number or Complex');
}

/**
 * Evaluate the Ramanujan tau phase function
 * `theta_tau(t) = Im(ln Gamma(6 + i*t)) - t * ln(2*pi)`.
 *
 * Matches Wolfram Language `RamanujanTauTheta[t]`: an odd, smoothly increasing real
 * function for real `t` such that `exp(i * theta_tau(t)) * L_tau(6 + i*t)` is real.
 *
 * @param t - Real argument
 * @returns Real phase angle `theta_tau(t)` (`NaN` for `NaN`)
 * @throws TypeError if `t` is not a `number`
 *
 * @example
 * ```ts
 * ramanujanTauTheta(0); // 0
 * ramanujanTauTheta(5); // ~0.0979...
 * ```
 */
export function ramanujanTauTheta(t: number): number {
  if (typeof t !== 'number') {
    throw new TypeError('ramanujanTauTheta: t must be a number');
  }
  if (Number.isNaN(t)) return NaN;
  if (t === Infinity) return Infinity;
  if (t === -Infinity) return -Infinity;
  if (t === 0) return 0;
  return complexLogGamma(6, t).im - t * LN_TWO_PI;
}

/**
 * Evaluate the real-valued Ramanujan tau Hardy Z-function
 * `Z_tau(t) = exp(i * theta_tau(t)) * L_tau(6 + i*t)`.
 *
 * Matches Wolfram Language `RamanujanTauZ[t]`: an even real function whose real zeros
 * correspond to the critical-line zeros of `L_tau(6 + i*t)` (first zero at
 * `t ≈ 9.222379399921102`).
 *
 * @param t - Real argument
 * @returns Real value `Z_tau(t)` (`NaN` for `NaN` or `±Infinity`)
 * @throws TypeError if `t` is not a `number`
 *
 * @example
 * ```ts
 * ramanujanTauZ(0);                  // ~0.7921228386460306
 * ramanujanTauZ(9.222379399921102);  // ~0
 * ```
 */
export function ramanujanTauZ(t: number): number {
  if (typeof t !== 'number') {
    throw new TypeError('ramanujanTauZ: t must be a number');
  }
  if (!Number.isFinite(t)) return NaN;
  const at = Math.abs(t);
  const theta = ramanujanTauTheta(at);
  const lVal = ramanujanTauLCore(6, at);
  return Math.cos(theta) * lVal.re - Math.sin(theta) * lVal.im;
}
