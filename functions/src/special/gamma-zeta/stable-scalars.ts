/**
 * Numerically careful elementary forms of `scipy.special` (#1631): `logExpit`, `multigammaln`,
 * `powm1`, `pseudoHuber`, `radian`, `relEntr`, `rgamma` and `ndtriExp`.
 *
 * @packageDocumentation
 */

import { isComplex, type Complex } from '@danielsimonjr/mathts-core';
import {
  cxRgamma,
  gammaNonIntegerScalar,
  lgammaScalar,
  sinPiScalar,
} from '@danielsimonjr/mathts-core/special';
import { erfinv } from '@danielsimonjr/mathts-statistics/internal/analysis';
import { logNdtrScalar } from './everyday-scalars.js';
import {
  liftBinary,
  liftUnary,
  requireInteger,
  requireNumber,
  toComplex,
  type RealBinaryFunction,
  type RealUnaryFunction,
} from '../special-args.js';

const HALF_LN_2PI = 0.5 * Math.log(2 * Math.PI);

/** ln 2 minus the double `Math.LN2`. */
const LN2_LOW = 2.3190468138462996e-17;

/**
 * Logarithm of the logistic sigmoid, `log(expit(x)) = -log(1 + exp(-x))`
 * (`scipy.special.log_expit`). It keeps full relative precision for large `|x|`, where
 * `Math.log(expit(x))` returns `0` or `-Infinity`.
 *
 * @example
 * logExpit(-1000) // -1000
 * logExpit([0, 50]) // [-0.6931471805599453, -1.9287498479639178e-22]
 */
export const logExpit: RealUnaryFunction = /* @__PURE__ */ liftUnary('logExpit', 'x', (x) =>
  x < 0 ? x - Math.log1p(Math.exp(x)) : 0 - Math.log1p(Math.exp(-x))
);

/**
 * Logarithm of the multivariate gamma function `Γ_d(a)` (`scipy.special.multigammaln`):
 * `d(d-1)/4 · ln π + Σ_{j=1..d} ln Γ(a + (1-j)/2)`.
 *
 * @param a - Argument(s), each greater than `(d - 1) / 2`
 * @param d - Dimension of the space of integration, an integer `>= 1`
 * @throws RangeError if `a <= (d - 1) / 2`
 *
 * @example
 * multigammaln(5, 1) // 3.178053830347946 (= ln 24)
 */
export function multigammaln(a: number, d: number): number;
export function multigammaln(a: readonly number[], d: number): number[];
export function multigammaln(a: Float64Array, d: number): Float64Array;
export function multigammaln(
  a: number | readonly number[] | Float64Array,
  d: number
): number | number[] | Float64Array {
  requireInteger('multigammaln', 'd', d, 1);
  const kernel = (v: number): number => {
    if (Number.isNaN(v)) return NaN;
    if (v <= (d - 1) / 2) {
      throw new RangeError(`multigammaln: a must be greater than (d - 1) / 2 = ${(d - 1) / 2}`);
    }
    let sum = ((d * (d - 1)) / 4) * Math.log(Math.PI);
    for (let j = 1; j <= d; j++) sum += lgammaScalar(v + (1 - j) / 2);
    return sum;
  };
  const lifted = liftUnary('multigammaln', 'a', kernel);
  if (typeof a === 'number') return lifted(a);
  return a instanceof Float64Array ? lifted(a) : lifted(a);
}

function powm1Scalar(x: number, y: number): number {
  if (Number.isNaN(x) || Number.isNaN(y)) return y === 0 ? 0 : NaN;
  if (y === 0 || x === 1) return 0;
  if (x > 0) {
    const p = y * Math.log(x);
    return Math.abs(p) < 0.5 ? Math.expm1(p) : Math.pow(x, y) - 1;
  }
  if (x < 0 && Number.isInteger(y) && y % 2 === 0) return powm1Scalar(-x, y);
  return Math.pow(x, y) - 1;
}

/**
 * `powm1(x, y) = x^y - 1`, accurate when `x^y` is close to 1 (`scipy.special.powm1`).
 * A negative `x` with a non-integer `y` gives `NaN`.
 *
 * @example
 * powm1(2, 1e-20) // 6.931471805599453e-21 (2 ** 1e-20 - 1 is 0)
 */
export const powm1: RealBinaryFunction = /* @__PURE__ */ liftBinary(
  'powm1',
  ['x', 'y'],
  powm1Scalar
);

/**
 * Pseudo-Huber loss `δ² (sqrt(1 + (r/δ)²) - 1)` (`scipy.special.pseudo_huber`). It is quadratic for
 * small residuals and linear for large ones. A negative `delta` gives `Infinity`.
 *
 * @param delta - Scale `δ` at which the loss changes from quadratic to linear
 * @param r - Residual
 *
 * @example
 * pseudoHuber(1, 2) // 1.2360679774997898
 */
export const pseudoHuber: RealBinaryFunction = /* @__PURE__ */ liftBinary(
  'pseudoHuber',
  ['delta', 'r'],
  (delta, r) => {
    if (Number.isNaN(delta) || Number.isNaN(r)) return NaN;
    if (delta < 0) return Infinity;
    if (delta === 0 || r === 0) return 0;
    if (!Number.isFinite(delta)) return Number.isFinite(r) ? (r * r) / 2 : NaN;
    if (!Number.isFinite(r)) return Infinity;
    const v = r / delta;
    // sqrt(1 + v²) - 1 = v² / (1 + sqrt(1 + v²)); hypot avoids the overflow of v².
    return delta * r * (v / (1 + Math.hypot(1, v)));
  }
);

/** π / (180 · 3600): radians per second of arc. */
const RADIANS_PER_ARCSECOND = 4.84813681109536e-6;

/**
 * Convert an angle in degrees, minutes and seconds to radians (`scipy.special.radian`):
 * `(d + m/60 + s/3600) · π/180`.
 *
 * @param d - Degrees (can be fractional)
 * @param m - Minutes of arc (default 0)
 * @param s - Seconds of arc (default 0)
 *
 * @example
 * radian(180, 0, 0) // 3.141592653589793
 * radian(1, 2, 3) // 0.018049613347708025
 */
export function radian(d: number, m = 0, s = 0): number {
  requireNumber('radian', 'd', d);
  requireNumber('radian', 'm', m);
  requireNumber('radian', 's', s);
  return ((d * 60 + m) * 60 + s) * RADIANS_PER_ARCSECOND;
}

/**
 * Relative entropy `x · ln(x / y)`, element by element (`scipy.special.rel_entr`). It is 0 at
 * `x = 0, y >= 0`, and `Infinity` when `x < 0`, `y < 0`, or `y = 0 < x`.
 *
 * The sum over two probability vectors is the Kullback-Leibler divergence; `klDiv` adds the term
 * `-x + y` to this function.
 *
 * @example
 * relEntr([0.5, 0.5], [0.9, 0.1]) // [-0.29389333245105953, 0.8047189562170501]
 */
export const relEntr: RealBinaryFunction = /* @__PURE__ */ liftBinary(
  'relEntr',
  ['x', 'y'],
  (x, y) => {
    if (Number.isNaN(x) || Number.isNaN(y)) return NaN;
    if (x > 0 && y > 0) {
      const ratio = x / y;
      if (ratio > 0.5 && ratio < 2) return x * Math.log1p((x - y) / y);
      if (ratio > 2.3e-308 && ratio < Infinity) return x * Math.log(ratio);
      return x * (Math.log(x) - Math.log(y));
    }
    if (x === 0 && y >= 0) return 0;
    return Infinity;
  }
);

function rgammaReal(x: number): number {
  if (Number.isNaN(x)) return NaN;
  if (x === Infinity) return 0;
  if (x === -Infinity) return NaN;
  if (Number.isInteger(x) && x <= 0) return 0;
  if (x > 179) return 0;
  // 1/Γ(x) = x / Γ(x+1) moves the argument to where Γ neither overflows nor underflows.
  let factor = 1;
  while (x > 170) {
    x -= 1;
    factor /= x;
  }
  while (x < -170) {
    factor *= x;
    if (!Number.isFinite(factor)) return sinPiScalar(x) < 0 ? -factor : factor;
    x += 1;
  }
  if (Number.isInteger(x)) {
    let p = 1;
    for (let k = 2; k < x; k++) p *= k;
    return factor / p;
  }
  return factor / gammaNonIntegerScalar(x);
}

/**
 * Reciprocal gamma function `1 / Γ(z)` (`scipy.special.rgamma`). It is entire: the value is 0 at the
 * poles `0, -1, -2, …` of `Γ`.
 *
 * @param z - Real number, `Complex`, or a real vector (element by element)
 *
 * @example
 * rgamma(5) // 0.041666666666666664
 * rgamma(-3) // 0
 */
export function rgamma(z: number): number;
export function rgamma(z: Complex): Complex;
export function rgamma(z: readonly number[]): number[];
export function rgamma(z: Float64Array): Float64Array;
export function rgamma(
  z: number | Complex | readonly number[] | Float64Array
): number | Complex | number[] | Float64Array {
  if (typeof z === 'number') return rgammaReal(z);
  if (isComplex(z)) {
    return toComplex(
      z.im === 0 ? { re: rgammaReal(z.re), im: 0 } : cxRgamma({ re: z.re, im: z.im })
    );
  }
  const lifted = liftUnary('rgamma', 'z', rgammaReal);
  return z instanceof Float64Array ? lifted(z) : lifted(z);
}

/** Solve `ln Φ(x) = y` for `y <= ln(1/2)`, where the root `x <= 0` is well conditioned. */
function ndtriExpLeft(y: number): number {
  // ln Φ(x) ≈ -x²/2 - ln(-x) - ln √(2π) for a deep tail; near the centre the start is a chord.
  let x = y < -4 ? -Math.sqrt(-2 * (y + HALF_LN_2PI)) : y * 0.8 + 0.55;
  if (y < -4) x = -Math.sqrt(Math.max(1, -2 * (y + HALF_LN_2PI + Math.log(-x))));
  for (let iter = 0; iter < 60; iter++) {
    const f = logNdtrScalar(x);
    // d/dx ln Φ = φ/Φ =: h and d²/dx² ln Φ = -h (x + h): Halley's step.
    const h = Math.exp(-0.5 * x * x - HALF_LN_2PI - f);
    const hazard = Number.isFinite(h) && h > 0 ? h : -x;
    const newton = (f - y) / hazard;
    const step = newton / Math.max(0.5, 1 + 0.5 * newton * (x + hazard));
    x -= step;
    if (Math.abs(step) <= 4e-16 * Math.abs(x)) break;
  }
  return x;
}

/**
 * Inverse of `logNdtr`: the `x` with `ln Φ(x) = y` (`scipy.special.ndtri_exp`). It works for a `y` whose
 * `exp(y)` underflows to 0 or rounds to 1.
 *
 * @param y - Logarithm of a probability, `y <= 0` (a positive `y` gives `NaN`)
 *
 * @example
 * ndtriExp(-1000) // -44.6157477319694
 */
export const ndtriExp: RealUnaryFunction = /* @__PURE__ */ liftUnary('ndtriExp', 'y', (y) => {
  if (Number.isNaN(y) || y > 0) return NaN;
  if (y === 0) return Infinity;
  if (y === -Infinity) return -Infinity;
  // Near the median, erf(x/√2) = 2e^y - 1 = expm1(y + ln 2) keeps the relative accuracy of x.
  const fromMedian = y + Math.LN2 + LN2_LOW;
  if (Math.abs(fromMedian) < 0.1) return Math.SQRT2 * erfinv(Math.expm1(fromMedian));
  // The upper half by symmetry: Φ(-x) = 1 - e^y.
  if (y > -Math.LN2) return -ndtriExpLeft(Math.log(-Math.expm1(y)));
  if (y < -1e30) return -Math.sqrt(-2 * y);
  return ndtriExpLeft(y);
});
