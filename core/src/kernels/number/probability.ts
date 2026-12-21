import { isInteger } from '../../numeric/number.js';
import { product } from './product.js';
import { sinPiScalar } from './trigonometry.js';

/**
 * Return the gamma function of `n`.
 *
 * For a positive integer, the result is the exact product `(n - 1)!`. A non-positive integer
 * gives Infinity, and a non-finite integer gives NaN. The result overflows to Infinity for
 * an integer above 171 and for a value above 171.6243769563027, where the result exceeds the
 * largest finite double. Other values use the reflection formula below 0.5, a Stirling series
 * above 85, and the Lanczos approximation otherwise.
 */
export function gammaNumber(n: number): number {
  let x: number;

  if (isInteger(n)) {
    if (n <= 0) {
      return Number.isFinite(n) ? Infinity : NaN;
    }

    if (n > 171) {
      return Infinity; // Will overflow
    }

    return product(1, n - 1);
  }

  if (n < 0.5) {
    // sinPiScalar reduces n exactly: Math.sin(Math.PI * n) kept only a few digits next to a
    // negative integer (gamma(-1.0000001) was wrong from the tenth digit).
    return Math.PI / (sinPiScalar(n) * gammaNumber(1 - n));
  }

  // Gamma overflows doubles above this argument (Gamma(171.6243769563027) is just below
  // Number.MAX_VALUE). The former cutoff 171.35 also returned Infinity for values whose
  // Gamma is finite, such as Gamma(171.5) = 9.4834e307 (#1596 BUG-23).
  if (n > 171.6243769563027) {
    return Infinity;
  }

  if (n > 85.0) {
    // Extended Stirling Approx
    const twoN = n * n;
    const threeN = twoN * n;
    const fourN = threeN * n;
    const fiveN = fourN * n;
    const series =
      1 +
      1 / (12 * n) +
      1 / (288 * twoN) -
      139 / (51840 * threeN) -
      571 / (2488320 * fourN) +
      163879 / (209018880 * fiveN) +
      5246819 / (75246796800 * fiveN * n);
    // (n/e)^n overflows above n = 171.303 even though Gamma(n) is still finite, so the
    // power is split into two square-root-sized factors that each stay finite.
    const halfPow = Math.pow(n / Math.E, n / 2);
    return Math.sqrt((2 * Math.PI) / n) * series * halfPow * halfPow;
  }

  --n;
  x = gammaP[0];
  for (let i = 1; i < gammaP.length; ++i) {
    x += gammaP[i] / (n + i);
  }

  const t = n + gammaG + 0.5;
  return Math.sqrt(2 * Math.PI) * Math.pow(t, n + 0.5) * Math.exp(-t) * x;
}

// TODO: comment on the variables g and p

export const gammaG: number = 4.7421875;

export const gammaP: number[] = [
  0.9999999999999971, 57.15623566586292, -59.59796035547549, 14.136097974741746,
  -0.4919138160976202, 0.00003399464998481189, 0.00004652362892704858, -0.00009837447530487956,
  0.0001580887032249125, -0.00021026444172410488, 0.00021743961811521265, -0.0001643181065367639,
  0.00008441822398385275, -0.000026190838401581408, 0.0000036899182659531625,
];

// lgamma implementation ref: https://mrob.com/pub/ries/lanczos-gamma.html#code

// log(2 * pi) / 2
export const lnSqrt2PI: number = 0.9189385332046728;

export const lgammaG: number = 5; // Lanczos parameter "g"
export const lgammaN: number = 7; // Range of coefficients "n"

export const lgammaSeries: number[] = [
  1.000000000190015, 76.18009172947146, -86.50532032941678, 24.01409824083091, -1.231739572450155,
  0.001208650973866179, -0.000005395239384953,
];

/**
 * Return the natural logarithm of the gamma function of `n` (mathjs real-only contract).
 *
 * Every negative `n` returns `NaN` (including non-positive integers — not `+Infinity`).
 * `0` returns `Infinity`. Non-finite `n` is returned unchanged. Values in `(0, 0.5)` use
 * Euler's reflection with bare `sin(πn)` (positive on that interval). Lanczos `g = 5`
 * applies for `n ≥ 0.5`. This is **not** `log|Γ(n)|`.
 *
 * For `log|Γ(x)|` with `+Infinity` at non-positive integer poles and finite values at
 * negative non-integers (e.g. `lgamma(-0.5) = ln(2√π)`), use the typed `lgamma` export
 * (`_lgamma` in `wasm/special/log-gamma-dd.ts`).
 */
export function lgammaNumber(n: number): number {
  if (n < 0) return NaN;
  if (n === 0) return Infinity;
  if (!Number.isFinite(n)) return n;

  if (n < 0.5) {
    // Use Euler's reflection formula:
    // gamma(z) = PI / (sin(PI * z) * gamma(1 - z))
    return Math.log(Math.PI / Math.sin(Math.PI * n)) - lgammaNumber(1 - n);
  }

  // Compute the logarithm of the Gamma function using the Lanczos method

  n = n - 1;
  const base = n + lgammaG + 0.5; // Base of the Lanczos exponential
  let sum = lgammaSeries[0];

  // We start with the terms that have the smallest coefficients and largest denominator
  for (let i = lgammaN - 1; i >= 1; i--) {
    sum += lgammaSeries[i] / (n + i);
  }

  return lnSqrt2PI + (n + 0.5) * Math.log(base) - base + Math.log(sum);
}
