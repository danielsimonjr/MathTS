/**
 * Bessel sequences and Wright's function of `scipy.special` (#1631): the Jahnke–Emden lambda function
 * `lmbda`, the Riccati–Bessel sequences `riccatiJn` and `riccatiYn`, and `logWrightBessel`.
 *
 * @packageDocumentation
 */

import { besselJScalar, lgammaScalar } from '@danielsimonjr/mathts-core/special';
import { assertLoopOrder } from '../../shared/limits.js';
import { requireInteger, requireNumber } from '../special-args.js';

/** Values and derivatives of a sequence of functions, index by index. */
export type ValueDerivativeSequence = [number[], number[]];

/** Largest number of entries of a returned sequence. */
const MAX_SEQUENCE = 1_000_000;

/** `Λ_v(x) = 0F1(; v+1; -x²/4)` by its series, for `x²/4 <= v + 1`: the terms fall from the start. */
function lambdaSeries(v: number, quarterX2: number): number {
  let term = 1;
  let sum = 1;
  for (let k = 1; k < 200; k++) {
    term *= -quarterX2 / (k * (v + k));
    sum += term;
    if (Math.abs(term) <= 1e-17 * Math.abs(sum)) break;
  }
  return sum;
}

/** Largest `|x|` for the downward recurrence of `lmbda` from the order `x²/4` (225 steps). */
const LAMBDA_RECURRENCE_X = 30;

/**
 * Jahnke–Emden lambda function `Λ_v(x) = Γ(v+1) (x/2)^{-v} J_v(x)` and its derivative
 * (`scipy.special.lmbda`), for all the orders `v0, v0+1, …, v` with `v0 = v - ⌊v⌋`.
 *
 * @param v - Highest order, `v >= 0`
 * @param x - Real argument (`Λ` is even in `x`)
 * @returns `[values, derivatives]`, each of length `⌊v⌋ + 1`
 *
 * @example
 * lmbda(1, 2) // [[0.22389077914123567, 0.5767248077568734], [-0.5767248077568734, -0.35283402861563773]]
 */
export function lmbda(v: number, x: number): ValueDerivativeSequence {
  requireNumber('lmbda', 'v', v);
  requireNumber('lmbda', 'x', x);
  if (!(v >= 0) || !Number.isFinite(v)) {
    throw new RangeError(`lmbda: v must be a finite number >= 0, got ${v}`);
  }
  const n = Math.floor(v);
  assertLoopOrder('lmbda', 'v', n, MAX_SEQUENCE);
  const v0 = v - n;
  const size = n + 1;
  if (Number.isNaN(x))
    return [new Array<number>(size).fill(NaN), new Array<number>(size).fill(NaN)];
  const ax = Math.abs(x);
  const q = (ax / 2) * (ax / 2);
  // One order more than asked for: Λ'_v = -x / (2 (v+1)) · Λ_{v+1}.
  const values = new Array<number>(size + 1);
  if (ax <= LAMBDA_RECURRENCE_X) {
    // Λ_{v-1} = Λ_v - q / (v (v+1)) Λ_{v+1}, stable downwards like J_v itself.
    let top = size;
    while (v0 + top < q) top++;
    let next = lambdaSeries(v0 + top + 1, q);
    let current = lambdaSeries(v0 + top, q);
    for (let k = top; k >= 0; k--) {
      if (k <= size) values[k] = current;
      const order = v0 + k;
      if (k > 0) {
        const previous = current - (q / (order * (order + 1))) * next;
        next = current;
        current = previous;
      }
    }
  } else {
    const lnHalf = Math.log(ax / 2);
    for (let k = 0; k <= size; k++) {
      const order = v0 + k;
      values[k] =
        q <= order + 1
          ? lambdaSeries(order, q)
          : Math.exp(lgammaScalar(order + 1) - order * lnHalf) * besselJScalar(order, ax);
    }
  }
  const derivatives = new Array<number>(size);
  for (let k = 0; k < size; k++) {
    const d = (-x / (2 * (v0 + k + 1))) * values[k + 1];
    derivatives[k] = d === 0 ? 0 : d;
  }
  values.length = size;
  return [values, derivatives];
}

/** Normalised `ψ_k(x) = x j_k(x)` for `k = 0..top` and `x > 0`. */
function riccatiFirst(top: number, x: number): Float64Array {
  const s = new Float64Array(top + 1);
  // Upward recurrence is stable while k < x.
  const turning = Math.min(top, Math.floor(x));
  s[0] = Math.sin(x);
  if (top === 0) return s;
  if (x >= 1) {
    s[1] = Math.sin(x) / x - Math.cos(x);
    for (let k = 1; k < turning; k++) s[k + 1] = ((2 * k + 1) / x) * s[k] - s[k - 1];
    if (turning === top) return s;
  }
  // Above the turning point the ratio r_k = ψ_{k+1}/ψ_k comes from its continued fraction (Miller).
  let start = top + 20 + Math.ceil(Math.sqrt(60 * (top + 1)));
  if (x > start) start = Math.ceil(x) + 60;
  let ratio = 0;
  const from = x >= 1 ? turning : 0;
  const ratios = new Float64Array(top + 1);
  for (let k = start; k >= from; k--) {
    ratio = x / (2 * k + 3 - x * ratio);
    if (k <= top) ratios[k] = ratio;
  }
  for (let k = from; k < top; k++) s[k + 1] = s[k] * ratios[k];
  return s;
}

/**
 * Riccati–Bessel functions of the first kind `x j_k(x)` and their derivatives for `k = 0..n`
 * (`scipy.special.riccati_jn`).
 *
 * @param n - Highest order, an integer `>= 0`
 * @param x - Real argument
 * @returns `[values, derivatives]`, each of length `n + 1`
 *
 * @example
 * riccatiJn(1, 1) // [[0.8414709848078965, 0.30116867893975674], [0.5403023058681398, 0.5403023058681397]]
 */
export function riccatiJn(n: number, x: number): ValueDerivativeSequence {
  requireInteger('riccatiJn', 'n', n, 0);
  requireNumber('riccatiJn', 'x', x);
  assertLoopOrder('riccatiJn', 'n', n, MAX_SEQUENCE);
  const values = new Array<number>(n + 1).fill(0);
  const derivatives = new Array<number>(n + 1).fill(0);
  if (x === 0) {
    derivatives[0] = 1;
    return [values, derivatives];
  }
  if (!Number.isFinite(x)) return [values.fill(NaN), derivatives.fill(NaN)];
  const ax = Math.abs(x);
  const s = riccatiFirst(n + 1, ax);
  for (let k = 0; k <= n; k++) {
    // ψ_k is odd in x for an even k. ψ'_k = ψ_{k-1} - (k/x) ψ_k = ((k+1)/x) ψ_k - ψ_{k+1}.
    const d =
      k >= ax
        ? ((k + 1) / ax) * s[k] - s[k + 1]
        : k === 0
          ? Math.cos(ax)
          : s[k - 1] - (k / ax) * s[k];
    const odd = x < 0 && k % 2 === 0;
    values[k] = odd ? -s[k] : s[k];
    derivatives[k] = x < 0 && !odd ? -d : d;
  }
  return [values, derivatives];
}

/**
 * Riccati–Bessel functions of the second kind `x y_k(x)` and their derivatives for `k = 0..n`
 * (`scipy.special.riccati_yn`).
 *
 * @param n - Highest order, an integer `>= 0`
 * @param x - Real argument. At `x = 0` every order `k >= 1` is `-Infinity` with the derivative `Infinity`.
 * @returns `[values, derivatives]`, each of length `n + 1`
 *
 * @example
 * riccatiYn(1, 1) // [[-0.5403023058681398, -1.3817732906760363], [0.8414709848078965, 0.8414709848078965]]
 */
export function riccatiYn(n: number, x: number): ValueDerivativeSequence {
  requireInteger('riccatiYn', 'n', n, 0);
  requireNumber('riccatiYn', 'x', x);
  assertLoopOrder('riccatiYn', 'n', n, MAX_SEQUENCE);
  const values = new Array<number>(n + 1).fill(-Infinity);
  const derivatives = new Array<number>(n + 1).fill(Infinity);
  if (x === 0) {
    values[0] = -1;
    derivatives[0] = 0;
    return [values, derivatives];
  }
  if (!Number.isFinite(x)) return [values.fill(NaN), derivatives.fill(NaN)];
  const ax = Math.abs(x);
  values[0] = -Math.cos(ax);
  derivatives[0] = Math.sin(ax);
  let previous = Math.sin(ax); // the continuation ax·y_{-1}(ax) = sin(ax)
  for (let k = 1; k <= n; k++) {
    const next = ((2 * k - 1) / ax) * values[k - 1] - previous;
    previous = values[k - 1];
    if (!Number.isFinite(next)) break;
    values[k] = next;
    derivatives[k] = previous - (k / ax) * next;
  }
  if (x < 0) {
    for (let k = 0; k <= n; k++) {
      if (k % 2 === 0) derivatives[k] = -derivatives[k];
      else values[k] = -values[k];
    }
  }
  return [values, derivatives];
}

/**
 * Natural logarithm of Wright's generalized Bessel function
 * `Φ(a, b; x) = Σ_{k>=0} x^k / (k! Γ(a k + b))` (`scipy.special.log_wright_bessel`).
 *
 * The terms are positive, and the sum runs outwards from the largest one with a stride that resolves
 * the peak (the terms sample an analytic, nearly Gaussian function, for which a sum with stride `h`
 * times `h` is exact to rounding). So the cost does not grow with `x`.
 *
 * @param a - `a >= 0`
 * @param b - `b >= 0`
 * @param x - `x >= 0`
 * @returns `ln Φ(a, b; x)`; `NaN` outside the domain, `-Infinity` where `Φ` is 0
 *
 * @example
 * logWrightBessel(1, 1.1, 2) // 1.409505845344209
 */
export function logWrightBessel(a: number, b: number, x: number): number {
  requireNumber('logWrightBessel', 'a', a);
  requireNumber('logWrightBessel', 'b', b);
  requireNumber('logWrightBessel', 'x', x);
  if (Number.isNaN(a) || Number.isNaN(b) || Number.isNaN(x) || a < 0 || b < 0 || x < 0) return NaN;
  if (a === Infinity || b === Infinity) return NaN;
  if (x === Infinity) return Infinity;
  if (a === 0) return x - lgammaScalar(b);
  if (x === 0) return -lgammaScalar(b);
  const lnX = Math.log(x);
  // ln of the k-th term; 1/Γ(b) = 0 removes the term k = 0 at b = 0.
  const lnTerm = (k: number): number => k * lnX - lgammaScalar(k + 1) - lgammaScalar(a * k + b);
  // The terms are log-concave. The largest one is near k = (x / a^a)^{1/(1+a)}; walk to it.
  let peak = Math.round(Math.exp((lnX - a * Math.log(a)) / (1 + a)));
  if (!Number.isFinite(peak)) return NaN;
  const first = b === 0 ? 1 : 0;
  peak = Math.max(first, peak);
  let width = Math.sqrt(Math.max(1, peak) / (1 + a));
  for (let step = Math.max(1, Math.round(width)); step >= 1; step = Math.floor(step / 2)) {
    while (lnTerm(peak + step) > lnTerm(peak)) peak += step;
    while (peak - step >= first && lnTerm(peak - step) > lnTerm(peak)) peak -= step;
    if (step === 1) break;
  }
  width = Math.sqrt(Math.max(1, peak) / (1 + a));
  const lnMax = lnTerm(peak);
  // A stride is exact only when the left end of the sum is negligible and the peak is wide.
  const stride = peak > 14 * width && width > 64 ? Math.floor(width / 4) : 1;
  let sum = 1;
  for (let k = peak + stride; ; k += stride) {
    const t = Math.exp(lnTerm(k) - lnMax);
    sum += t;
    if (t < 1e-18) break;
  }
  for (let k = peak - stride; k >= first; k -= stride) {
    const t = Math.exp(lnTerm(k) - lnMax);
    sum += t;
    if (t < 1e-18) break;
  }
  return lnMax + Math.log(sum * stride);
}
