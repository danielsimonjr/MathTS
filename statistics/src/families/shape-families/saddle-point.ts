import { type f64 } from '../types.js';

/**
 * Saddle-point forms of the Poisson, binomial and beta log densities (Loader 2000). Each term is
 * of the order of the result, while the differences of log gamma functions lose the digits of
 * `n ln(n)`: 1e-9 absolute at `n = 1e6`.
 *
 * The functions call only one another, so a worker kernel can serialize them
 * ({@link SADDLE_POINT_KERNEL_DEPS}).
 *
 * @packageDocumentation
 */

/**
 * Size of the parameters from which the central densities use these forms. Below it the direct
 * formula loses at most two digits, and it is faster.
 */
export const SADDLE_POINT_FROM = 100;

/** `ln Gamma(n + 1) - (n + 1/2) ln(n) + n - ln(2 pi) / 2` for `n > 0`. */
export function stirlingError(n: f64): f64 {
  // Upward recurrence to the range of the asymptotic series, at most 15 steps.
  let shift = 0;
  while (n < 15) {
    shift += (n + 0.5) * Math.log((n + 1) / n) - 1;
    n += 1;
  }
  const m = 1 / (n * n);
  return shift + (1 / 12 - m * (1 / 360 - m * (1 / 1260 - m * (1 / 1680 - m / 1188)))) / n;
}

/** `x ln(x / m) + m - x` without cancellation for `x` near `m`. */
export function devianceHalf(x: f64, m: f64): f64 {
  if (m === Infinity) return Infinity;
  const v = (x - m) / (x + m);
  if (!(Math.abs(v) < 0.1)) return x * Math.log(x / m) + m - x;
  // (x - m)^2 / (x + m) + 2 x (v^3 / 3 + v^5 / 5 + ...)
  let sum = (x - m) * v;
  let power = 2 * x * v;
  for (let k = 3; k < 60; k += 2) {
    power *= v * v;
    const next = sum + power / k;
    if (next === sum) break;
    sum = next;
  }
  return sum;
}

/** Log Poisson weight `ln(exp(-h) h^j / j!)`; for `h = 0` all the mass is at `j = 0`. */
export function logPoissonMass(h: f64, j: number): f64 {
  if (h === 0) return j === 0 ? 0 : -Infinity;
  if (j === 0) return -h;
  return -stirlingError(j) - devianceHalf(j, h) - 0.5 * Math.log(2 * Math.PI * j);
}

/** `ln(y^a (1 - y)^b / B(a, b))` with `oneMinusY` given apart, for `a, b > 0`. */
export function logBetaKernel(y: f64, oneMinusY: f64, a: f64, b: f64): f64 {
  const n = a + b;
  return (
    stirlingError(n) -
    stirlingError(a) -
    stirlingError(b) -
    devianceHalf(a, n * y) -
    devianceHalf(b, n * oneMinusY) +
    0.5 * Math.log(a * (b / n)) -
    0.5 * Math.log(2 * Math.PI)
  );
}

/** Log binomial weight `ln(C(n, k) p^k (1 - p)^(n - k))` for `0 <= k <= n` and `0 < p < 1`. */
export function logBinomialMass(k: number, n: number, p: f64): f64 {
  if (k === 0) return n * Math.log1p(-p);
  if (k === n) return n * Math.log(p);
  // C(n, k) = n / (k (n - k)) / B(k, n - k).
  return logBetaKernel(p, 1 - p, k, n - k) - Math.log(k * ((n - k) / n));
}

/** `ln(Gamma((nu + 1) / 2) / (sqrt(nu pi) Gamma(nu / 2)))`, the Student t constant, `nu > 2`. */
export function logStudentTNorm(nu: f64): f64 {
  const h = nu / 2;
  const rest = h * Math.log1p(-0.5 / h) + 0.5;
  return stirlingError(h - 0.5) - stirlingError(h) + rest - 0.5 * Math.log(2 * Math.PI);
}

/** The functions that a worker kernel of a Poisson or binomial weight needs. */
export const SADDLE_POINT_KERNEL_DEPS = [
  stirlingError,
  devianceHalf,
  logPoissonMass,
  logBetaKernel,
  logBinomialMass,
];
