/**
 * Numeric helpers of the extended distribution families (#1679).
 *
 * @packageDocumentation
 */
import { besselKeScalar, digammaScalar, _lgamma } from '@danielsimonjr/mathts-core/special';
import { type Distribution, type f64 } from '../types.js';
import { _numberArg } from '../arguments.js';
import { bernoulliEven } from '../family-core/moments-engine.js';
import { quadGK } from '../family-core/quadrature.js';
import { normalSfStd } from '../family-core/tail-math.js';
import {
  requireFinite,
  requirePositive,
  shapeFromRawMoments,
  type ContinuousFamilySpec,
} from '../parametric-families/family-helper.js';
import { erfcx } from '../../probability-laws/erfinv-erfcx-dawson.js';

/** Euler's constant. */
export const EULER_MASCHERONI = 0.5772156649015329;
/** `log(sqrt(2 pi))`. */
export const LOG_ROOT_TWO_PI = 0.9189385332046728;

/** Read a finite, strictly positive parameter. */
export function positiveArg(fn: string, name: string, value: unknown): f64 {
  const v = _numberArg(fn, name, value);
  requirePositive(fn, name, v);
  return v;
}

/** Read a finite parameter. */
export function finiteArg(fn: string, name: string, value: unknown): f64 {
  const v = _numberArg(fn, name, value);
  requireFinite(fn, name, v);
  return v;
}

/** Read a parameter in the open interval `(lo, hi)`. */
export function openIntervalArg(fn: string, name: string, value: unknown, lo: f64, hi: f64): f64 {
  const v = finiteArg(fn, name, value);
  if (!(v > lo && v < hi)) {
    const range = hi === Infinity ? `above ${lo}` : `in (${lo}, ${hi})`;
    throw new RangeError(`${fn}: ${name} must be ${range}`);
  }
  return v;
}

/** Read an integer parameter in `[lo, hi]`. */
export function integerArg(
  fn: string,
  name: string,
  value: unknown,
  lo: number,
  hi: number = Number.MAX_SAFE_INTEGER
): number {
  const v = _numberArg(fn, name, value);
  if (typeof v !== 'number') throw new TypeError(`${fn}: ${name} must be a number`);
  if (!Number.isInteger(v) || v < lo || v > hi) {
    const range = hi === Number.MAX_SAFE_INTEGER ? `at least ${lo}` : `from ${lo} to ${hi}`;
    throw new RangeError(`${fn}: ${name} must be an integer ${range}`);
  }
  return v;
}

/** `log(1 + exp(x))` without overflow. */
export function logOnePlusExp(x: f64): f64 {
  return x > 0 ? x + Math.log1p(Math.exp(-x)) : Math.log1p(Math.exp(x));
}

/** `power * logx`, with `0 * -Infinity = 0` (the factor `x^0`). */
export function powerTerm(power: f64, logx: f64): f64 {
  return power === 0 ? 0 : power * logx;
}

/** Logarithm of the beta function. */
export function logBetaFunction(a: f64, b: f64): f64 {
  return _lgamma(a) + _lgamma(b) - _lgamma(a + b);
}

/** `x - sin(x)` without cancellation at 0. */
export function xMinusSin(x: f64): f64 {
  if (Math.abs(x) > 1) return x - Math.sin(x);
  let term = (x * x * x) / 6;
  let sum = term;
  for (let k = 4; Math.abs(term) > 1e-17 * Math.abs(sum); k += 2) {
    term *= -(x * x) / (k * (k + 1));
    sum += term;
  }
  return sum;
}

/** `P(hi - width < Z < hi)` for a standard normal `Z`, accurate for short and for far intervals. */
export function normalBetween(hi: f64, width: f64): f64 {
  if (width < 1) {
    // The substitution t = hi - width u keeps the digits of a width far below hi.
    const density = (u: f64): f64 => Math.exp(-0.5 * (hi - width * u) ** 2 - LOG_ROOT_TWO_PI);
    return width * quadGK(density, 0, 1, { absTol: 0, relTol: 1e-14, maxSubdivisions: 20 });
  }
  const lo = hi - width;
  return lo > 0 ? normalSfStd(lo) - normalSfStd(hi) : normalSfStd(-hi) - normalSfStd(-lo);
}

/**
 * `phi(z) * Q(t) / phi(t)`, the normal density at `z` times the Mills ratio at `t`, where
 * `gap = (t^2 - z^2) / 2` is known without cancellation.
 */
export function densityTimesMills(z: f64, t: f64, gap: f64): f64 {
  return t > -30
    ? 0.5 * Math.exp(-0.5 * z * z) * erfcx(t / Math.SQRT2)
    : Math.exp(gap) * normalSfStd(t);
}

/** Bernoulli numbers `B_0, B_2, B_4, ...` divided by `(2k)!`. */
const BERNOULLI_OVER_FACTORIAL: readonly f64[] = /* @__PURE__ */ Array.from(
  { length: 16 },
  (_, k) => {
    let v = k === 0 ? 1 : bernoulliEven(2 * k);
    for (let i = 2; i <= 2 * k; i++) v /= i;
    return v;
  }
);

/** `B_(2k) / (2k)!` for `0 <= k < 16`. */
export function bernoulliOverFactorial(k: number): f64 {
  return BERNOULLI_OVER_FACTORIAL[k];
}

/** `sum_{k >= 0} (k + x)^(-s)` for `s > 1`, `x > 0` (Euler-Maclaurin after a direct sum). */
export function hurwitzTail(s: f64, x: f64): f64 {
  let sum = 0;
  while (x < 12) sum += (x++) ** -s;
  sum += x ** (1 - s) / (s - 1) + 0.5 * x ** -s;
  let rising = s * x ** (-s - 1);
  for (let k = 1; k < 16; k++) {
    const term = BERNOULLI_OVER_FACTORIAL[k] * rising;
    if (Math.abs(term) < 1e-17 * sum) break;
    sum += term;
    rising *= ((s + 2 * k - 1) * (s + 2 * k)) / (x * x);
  }
  return sum;
}

/** Polygamma function `psi^(order)(x)` for `x > 0`. */
export function polygammaPositive(order: number, x: f64): f64 {
  if (order === 0) return digammaScalar(x);
  const factorial = Math.exp(_lgamma(order + 1));
  return (order % 2 === 1 ? 1 : -1) * Math.round(factorial) * hurwitzTail(order + 1, x);
}

/** Skewness and excess kurtosis from the variance and the cumulants of order 3 and 4. */
export function shapeFromCumulants(
  variance: f64,
  third: f64,
  fourth: f64
): { variance: f64; skewness: f64; kurtosis: f64 } {
  return {
    variance,
    skewness: third / variance ** 1.5,
    kurtosis: fourth / (variance * variance),
  };
}

/**
 * Moments from closed-form raw moments, where a raw moment that does not exist is `Infinity`. A
 * law that is narrow compared with its mean gives the mean only: the higher closed forms would
 * cancel, and the family helper then computes them by quadrature.
 */
export function momentsFromRaw(
  raw: (order: number) => f64
): Pick<ContinuousFamilySpec, 'mean' | 'variance' | 'skewness' | 'kurtosis'> {
  const shape = shapeFromRawMoments(raw);
  if (!Number.isFinite(shape.mean)) {
    return { mean: Infinity, variance: Infinity, skewness: NaN, kurtosis: NaN };
  }
  if (shape.variance === Infinity) return { ...shape, skewness: NaN, kurtosis: NaN };
  const narrow = shape.variance < 0.05 * raw(2);
  if (!narrow) return shape;
  // Moments that do not exist cannot come from quadrature.
  return {
    mean: shape.mean,
    skewness: Number.isNaN(shape.skewness) ? NaN : undefined,
    kurtosis: Number.isNaN(shape.kurtosis) ? NaN : undefined,
  };
}

/** The members of a family that come from its two tails. */
export type TailSpec = Required<
  Pick<ContinuousFamilySpec, 'cdf' | 'sf' | 'logcdf' | 'logsf' | 'quantile' | 'isf' | 'draw'>
>;

/** The probability functions and the sampler of `X = fromBase(Y)` for a monotone map. */
export function throughBase(
  base: Distribution,
  toBase: (x: f64) => f64,
  fromBase: (y: f64) => f64,
  decreasing = false
): TailSpec {
  const [cdf, sf] = decreasing ? [base.sf, base.cdf] : [base.cdf, base.sf];
  const [logcdf, logsf] = decreasing ? [base.logsf, base.logcdf] : [base.logcdf, base.logsf];
  const [quantile, isf] = decreasing ? [base.isf, base.quantile] : [base.quantile, base.isf];
  /** The complement keeps its digits below 0.9; the base may lose them, as `fDist` does near 0. */
  const tail = (y: f64, main: (y: f64) => f64, other: (y: f64) => f64): f64 => {
    const rest = other(y);
    return rest < 0.9 ? 1 - rest : main(y);
  };
  const logTail = (y: f64, main: (y: f64) => f64, other: (y: f64) => f64): f64 => {
    const rest = other(y);
    return rest < 0.9 ? Math.log1p(-rest) : main(y);
  };
  return {
    cdf: (x) => tail(toBase(x), cdf, sf),
    sf: (x) => tail(toBase(x), sf, cdf),
    logcdf: (x) => logTail(toBase(x), logcdf, sf),
    logsf: (x) => logTail(toBase(x), logsf, cdf),
    quantile: (p) => fromBase(quantile(p)),
    isf: (q) => fromBase(isf(q)),
    draw: (rng) => fromBase(drawFromLaw(base, rng)),
  };
}

/**
 * `E[g(U)]` for a uniform `U`, where `g` has logarithmic singularities at the ends of the interval:
 * `lower(p)` is `g(p)` and `upper(q)` is `g(1 - q)` for `p, q <= 1/2`.
 */
export function averageOverUniform(lower: (p: f64) => f64, upper: (q: f64) => f64): f64 {
  return quadGK(
    (t) => {
      const p = Math.exp(-t) / 2;
      return p * (lower(p) + upper(p));
    },
    0,
    45,
    { absTol: 1e-15, relTol: 1e-13, maxSubdivisions: 200 }
  );
}

/** One draw from a distribution object with a uniform source. */
export function drawFromLaw(law: Distribution, rng: () => number): f64 {
  return law.sampleWith ? law.sampleWith(rng) : law.quantile(rng());
}

/** The functions of the symmetric law `+-|X|`, where `half` is the law of `|X|`. */
export function symmetricFromHalf(half: Distribution): TailSpec {
  const tail = (x: f64): f64 => 0.5 * half.sf(x);
  const cdf = (x: f64): f64 => (x < 0 ? tail(-x) : 0.5 + 0.5 * half.cdf(x));
  const logcdf = (x: f64): f64 =>
    x < 0 ? half.logsf(-x) - Math.LN2 : Math.log1p(-0.5 * half.sf(x));
  const quantile = (p: f64): f64 => (p < 0.5 ? -half.isf(2 * p) : half.quantile(2 * p - 1));
  return {
    cdf,
    sf: (x) => cdf(-x),
    logcdf,
    logsf: (x) => logcdf(-x),
    quantile,
    isf: (q) => -quantile(q),
    draw: (rng) => {
      const sign = rng() < 0.5 ? -1 : 1;
      return sign * drawFromLaw(half, rng);
    },
  };
}

/** Debye expansion of `log K_nu(x)` for a large order. */
function logBesselKDebye(nu: f64, x: f64): f64 {
  const z = x / nu;
  const root = Math.sqrt(1 + z * z);
  const t = 1 / root;
  const eta = root + Math.log(z / (1 + root));
  const t2 = t * t;
  const u1 = (t * (3 - 5 * t2)) / 24;
  const u2 = (t2 * (81 + t2 * (-462 + 385 * t2))) / 1152;
  const u3 = (t * t2 * (30375 + t2 * (-369603 + t2 * (765765 - 425425 * t2)))) / 414720;
  const u4 =
    (t2 *
      t2 *
      (4465125 + t2 * (-94121676 + t2 * (349922430 + t2 * (-446185740 + 185910725 * t2))))) /
    39813120;
  const series = 1 - u1 / nu + u2 / nu ** 2 - u3 / nu ** 3 + u4 / nu ** 4;
  return 0.5 * Math.log(Math.PI / (2 * nu)) - nu * eta - 0.5 * Math.log(root) + Math.log(series);
}

/** `log K_nu(x)` of the modified Bessel function for a real order and `x > 0`. */
export function logBesselK(order: f64, x: f64): f64 {
  const nu = Math.abs(order);
  if (nu > 1000) return logBesselKDebye(nu, x);
  const scaled = besselKeScalar(nu, x);
  if (Number.isFinite(scaled) && scaled > 0) return Math.log(scaled) - x;
  if (nu > 100) return logBesselKDebye(nu, x);
  // The value overflows, so x is far below the order: leading terms of the series at 0.
  const q = (x * x) / 4;
  let term = 1;
  let sum = 1;
  for (let k = 1; k < nu && k < 8; k++) {
    term *= q / (k * (k - nu));
    sum += term;
  }
  return -Math.LN2 + _lgamma(nu) - nu * Math.log(x / 2) + Math.log(sum);
}

/** Walk from the peak of a unimodal log density `g` to the point where it is 50 below the peak (`step < 0` walks left). */
export function cutoffFrom(g: (u: f64) => f64, peak: f64, step: f64): f64 {
  const floor = g(peak) - 50;
  let h = step;
  for (let i = 0; i < 1000 && g(peak + h) > floor; i++) h *= 1.5;
  return peak + h;
}
