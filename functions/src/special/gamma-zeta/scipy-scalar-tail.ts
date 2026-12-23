/**
 * Scalar helpers of `scipy.special` (#1632): `sindg`, `tandg`, `softplus`, `voigt_profile`, `zetac`.
 *
 * @packageDocumentation
 */

import { sind, tand } from '@danielsimonjr/mathts-trigonometry';
import { _lgamma, sinPiScalar, wofzCx } from '@danielsimonjr/mathts-core/special';
import { broadcastKernel, type BroadcastFunction } from '../broadcast-kernel.js';

/**
 * Sine of an angle in degrees (`scipy.special.sindg`): exactly 0 at the multiples of 180 and
 * exactly +-1 at the odd multiples of 90. The value of {@link sind}, for a number or a flat vector.
 *
 * The reduction modulo 360 is exact for every double. (SciPy returns 0 for `|x| > 1e14` and for an
 * infinite angle; here a large angle keeps its value and an infinite angle gives NaN.)
 *
 * @param x - Angle(s) in degrees
 * @returns `sin(x * pi / 180)`
 * @throws TypeError if `x` is not a number or a flat numeric vector
 *
 * @example
 * sindg(180) // 0
 */
export const sindg: BroadcastFunction<[x: number]> = /* @__PURE__ */ broadcastKernel(
  'sindg',
  (x: number): number => sind(x)
);

/**
 * Tangent of an angle in degrees (`scipy.special.tandg`): exactly 0 at the multiples of 180,
 * exactly +-1 at the odd multiples of 45, and `Infinity` at every odd multiple of 90 (as in SciPy;
 * `tand` returns `-Infinity` at 270 and -90).
 *
 * @param x - Angle(s) in degrees
 * @returns `tan(x * pi / 180)`
 * @throws TypeError if `x` is not a number or a flat numeric vector
 *
 * @example
 * tandg(-90) // Infinity
 */
export const tandg: BroadcastFunction<[x: number]> = /* @__PURE__ */ broadcastKernel(
  'tandg',
  (x: number): number => {
    const t = tand(x);
    return t === -Infinity ? Infinity : t;
  }
);

/**
 * Softplus `ln(1 + exp(x))` without overflow (`scipy.special.softplus`).
 *
 * @param x - Real value or flat vector
 * @returns `ln(1 + exp(x))`; `exp(x)` for a large negative `x` and `x` for a large positive one
 * @throws TypeError if `x` is not a number or a flat numeric vector
 *
 * @example
 * softplus(0) // 0.6931471805599453
 */
export const softplus: BroadcastFunction<[x: number]> = /* @__PURE__ */ broadcastKernel(
  'softplus',
  (x: number): number => (x > 0 ? x + Math.log1p(Math.exp(-x)) : Math.log1p(Math.exp(x)))
);

function voigtProfileScalar(x: number, sigma: number, gamma: number): number {
  if (Number.isNaN(x) || !(sigma >= 0) || !(gamma >= 0)) return NaN;
  if (sigma === Infinity || gamma === Infinity) return Number.isFinite(x) ? 0 : NaN;
  if (!Number.isFinite(x)) return 0;
  const scale = 1 / (sigma * Math.SQRT2);
  const re = x * scale;
  const im = gamma * scale;
  if (sigma === 0 || !Number.isFinite(scale) || !(Math.hypot(re, im) < 1e150)) {
    // The Lorentz limit; the Gauss factor is negligible at this distance.
    if (gamma === 0) return x === 0 ? Infinity : 0;
    const t = x / gamma;
    return 1 / (Math.PI * gamma * (1 + t * t));
  }
  if (gamma === 0) return (Math.exp(-re * re) * scale) / Math.sqrt(Math.PI);
  return (wofzCx({ re, im }).re * scale) / Math.sqrt(Math.PI);
}

/**
 * Voigt profile (`scipy.special.voigt_profile`): the density of the sum of a normal variable with
 * standard deviation `sigma` and a Cauchy variable with half width at half maximum `gamma`,
 * `Re(w((x + i gamma) / (sigma sqrt(2)))) / (sigma sqrt(2 pi))` with the Faddeeva function `w`.
 *
 * `sigma = 0` gives the Cauchy density and `gamma = 0` the normal density; with both 0 the result
 * is `Infinity` at `x = 0` and 0 elsewhere. A negative `sigma` or `gamma` gives NaN. Each argument
 * may be a flat vector.
 *
 * @param x - Position
 * @param sigma - Standard deviation of the normal part, `>= 0`
 * @param gamma - Half width at half maximum of the Cauchy part, `>= 0`
 * @returns The density at `x`
 * @throws TypeError if an argument is not a number or a flat numeric vector
 *
 * @example
 * voigtProfile(0, 1, 1) // 0.2087092800...
 */
export const voigtProfile: BroadcastFunction<[x: number, sigma: number, gamma: number]> =
  /* @__PURE__ */ broadcastKernel('voigtProfile', voigtProfileScalar);

/** `B_{2j} / (2j)!` for j = 1..12 (Euler–Maclaurin weights). */
const EULER_MACLAURIN: readonly number[] = [
  1 / 12,
  -1 / 720,
  1 / 30240,
  -1 / 1209600,
  1 / 47900160,
  -691 / 1307674368000,
  1 / 74724249600,
  -3617 / 10670622842880000,
  43867 / 5109094217170944000,
  -174611 / 802857662698291200000,
  5.5090028283602295e-18, // 77683 / 14101100039391805440000
  -1.3954464685812522e-19, // -236364091 / 1693824136731743669452800000
];

/** `sum_{k>=2} k^-x`, continued to `x > -2`, by Euler–Maclaurin summation from `k = 12`. */
function zetaTailFromTwo(x: number): number {
  const N = 12;
  const power = Math.pow(N, -x);
  let correction = 0;
  let factor = (x * power) / N;
  for (let j = 0; j < EULER_MACLAURIN.length; j++) {
    correction += EULER_MACLAURIN[j] * factor;
    factor *= ((x + 2 * j + 1) * (x + 2 * j + 2)) / (N * N);
  }
  let sum = correction + power / 2 + (power * N) / (x - 1);
  for (let k = N - 1; k >= 2; k--) sum += Math.pow(k, -x);
  return sum;
}

function zetacScalar(x: number): number {
  if (Number.isNaN(x) || x === -Infinity) return NaN;
  if (x === 1 || x === Infinity) return x === 1 ? Infinity : 0;
  if (x > 60) return Math.pow(2, -x) + Math.pow(3, -x);
  if (x >= -1) return zetaTailFromTwo(x);
  // zeta(x) = 2 (2 pi)^(x-1) sin(pi x / 2) Gamma(1-x) zeta(1-x). The magnitude may overflow while
  // the logarithm does not, so the factors are combined in the logarithm.
  const s = sinPiScalar(x / 2);
  if (s === 0) return -1;
  const magnitude = Math.exp(_lgamma(1 - x) + (x - 1) * Math.log(2 * Math.PI) + Math.LN2);
  return s * magnitude * (1 + zetacScalar(1 - x)) - 1;
}

/**
 * Riemann zeta function minus one, `zeta(x) - 1` (`scipy.special.zetac`), for real `x`.
 *
 * The sum starts at `k = 2`, so the result keeps its full relative accuracy for large `x`, where
 * `zeta(x) - 1` is about `2^-x`. `x = 1` gives `Infinity`; negative `x` uses the reflection
 * formula.
 *
 * @param x - Real value or flat vector
 * @returns `zeta(x) - 1`
 * @throws TypeError if `x` is not a number or a flat numeric vector
 *
 * @example
 * zetac(60) // 8.67361738...e-19
 */
export const zetac: BroadcastFunction<[x: number]> = /* @__PURE__ */ broadcastKernel(
  'zetac',
  zetacScalar
);
