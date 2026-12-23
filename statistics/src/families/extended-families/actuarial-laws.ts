import { _gamma } from '../scalars.js';
import { type Distribution, type f64 } from '../types.js';
import { _noIgnoredOptions } from '../arguments.js';
import { logUnimodalIntegral } from '../shape-families/unimodal-integral.js';
import {
  defineContinuousFamily,
  numericMode,
  openUniform,
  type ContinuousFamilySpec,
} from '../parametric-families/family-helper.js';
import { erfcx } from '../../probability-laws/erfinv-erfcx-dawson.js';
import { betaPrimeDist } from './positive-laws.js';
import {
  finiteArg,
  momentsFromRaw,
  openIntervalArg,
  positiveArg,
  powerTerm,
} from './law-helpers.js';

/** Solve `H(t) = y` for a convex increasing cumulative hazard `H` with `H(0) = 0`. */
function invertCumulativeHazard(H: (t: f64) => f64, h: (t: f64) => f64, y: f64, guess: f64): f64 {
  let t = guess;
  for (let i = 0; i < 1100 && H(t) < y; i++) t *= 2;
  // From above, Newton's steps on a convex function decrease to the root.
  for (let i = 0; i < 200; i++) {
    const next = Math.max(0, t - (H(t) - y) / h(t));
    if (!(next < t)) break;
    const done = t - next < 1e-16 * t;
    t = next;
    if (done) break;
  }
  return t;
}

/**
 * The spec of a law on `[1, Infinity)` whose cumulative hazard is a function of `t = log x`.
 *
 * @param H - `-log P(X > exp(t))`, convex with `H(0) = 0`
 * @param h - Derivative of `H`
 * @param logpdf - Log density at `x` with `t = log x`
 */
function logHazardSpec(
  H: (t: f64) => f64,
  h: (t: f64) => f64,
  logpdf: (x: f64, t: f64) => f64
): Omit<ContinuousFamilySpec, 'mode'> {
  const fromHazard = (y: f64): f64 => Math.exp(invertCumulativeHazard(H, h, y, 1));
  return {
    support: [1, Infinity],
    logpdf: (x) => logpdf(x, Math.log(x)),
    cdf: (x) => -Math.expm1(-H(Math.log(x))),
    sf: (x) => Math.exp(-H(Math.log(x))),
    logsf: (x) => -H(Math.log(x)),
    quantile: (p) => fromHazard(-Math.log1p(-p)),
    isf: (q) => fromHazard(-Math.log(q)),
    draw: (rng) => fromHazard(-Math.log(openUniform(rng))),
  };
}

/** `sqrt(pi)/(2 sqrt(b)) erfcx(c/(2 sqrt(b)))`, the integral of `exp(-c t - b t^2)` over `t > 0`. */
function gaussianLaplace(b: f64, c: f64): f64 {
  const root = 2 * Math.sqrt(b);
  return (Math.sqrt(Math.PI) / root) * erfcx(c / root);
}

/**
 * Create a Benini distribution: `P(X > x) = exp(-alpha L - beta L^2)` with `L = ln(x/sigma)`.
 *
 * Wolfram: `BeniniDistribution[alpha, beta, sigma]`.
 *
 * @param alpha - Shape > 0
 * @param beta - Shape > 0
 * @param sigma - Scale > 0, the lower end of the support (default 1)
 * @returns A {@link Distribution} object
 *
 * @example
 * ```ts
 * beniniDist(1, 1).sf(Math.E); // 0.1353352832366127
 * ```
 */
export function beniniDist(alpha: number, beta: number, sigma: number = 1): Distribution {
  const fn = 'beniniDist';
  _noIgnoredOptions(fn, arguments, 3);
  alpha = positiveArg(fn, 'alpha', alpha);
  beta = positiveArg(fn, 'beta', beta);
  const H = (t: f64): f64 => t * (alpha + beta * t);
  const h = (t: f64): f64 => alpha + 2 * beta * t;
  const fromHazard = (y: f64): f64 =>
    Math.exp((2 * y) / (alpha + Math.sqrt(alpha * alpha + 4 * beta * y)));
  const raw = (n: number): f64 => 1 + n * gaussianLaplace(beta, alpha - n);
  // The slope of the log density vanishes at w = alpha + 2 beta t with w^2 + w = 2 beta.
  const w = (4 * beta) / (1 + Math.sqrt(1 + 8 * beta));
  return defineContinuousFamily(
    {
      ...logHazardSpec(H, h, (_x, t) => Math.log(h(t)) - H(t) - t),
      quantile: (p) => fromHazard(-Math.log1p(-p)),
      isf: (q) => fromHazard(-Math.log(q)),
      ...momentsFromRaw(raw),
      rawMoment: raw,
      mode: w > alpha ? Math.exp((w - alpha) / (2 * beta)) : 1,
      draw: (rng) => fromHazard(-Math.log(openUniform(rng))),
    },
    0,
    positiveArg(fn, 'sigma', sigma)
  );
}

/** Mode on `[1, Infinity)` of a log density in `t = log x`; exactly 1 when it falls from there. */
function modeFromLog(logpdf: (x: f64, t: f64) => f64, reach: f64): f64 {
  const at = (t: f64): f64 => logpdf(Math.exp(t), t);
  const t = numericMode(at, 0, reach, 512);
  return at(0) >= at(t) ? 1 : Math.exp(t);
}

/**
 * Create a Benktander Gibrat distribution (Benktander type I):
 * `P(X > x) = (1 + 2 b L / a) exp(-(a + 1) L - b L^2)` with `L = ln x`. Its mean excess function is
 * `x / (a + 2 b ln x)`.
 *
 * Wolfram: `BenktanderGibratDistribution[a, b]`.
 *
 * @param a - Shape > 0
 * @param b - Shape > 0 with `2 b <= a (a + 1)`
 * @returns A {@link Distribution} object
 *
 * @example
 * ```ts
 * benktanderGibratDist(2, 1).mean; // 1.5
 * ```
 */
export function benktanderGibratDist(a: number, b: number): Distribution {
  const fn = 'benktanderGibratDist';
  _noIgnoredOptions(fn, arguments, 2);
  a = positiveArg(fn, 'a', a);
  b = positiveArg(fn, 'b', b);
  if (2 * b > a * (a + 1)) throw new RangeError(`${fn}: require 2 b <= a (a + 1)`);
  const s = (2 * b) / a;
  const H = (t: f64): f64 => t * (a + 1 + b * t) - Math.log1p(s * t);
  // (a + 1 + 2 b t)(1 + s t) - s, divided by 1 + s t; the constant term a + 1 - s is not negative.
  const rise = (t: f64): f64 => a + 1 - s + t * (2 * b + s * (a + 1 + 2 * b * t));
  const h = (t: f64): f64 => rise(t) / (1 + s * t);
  const logpdf = (_x: f64, t: f64): f64 => Math.log(rise(t)) - t * (a + 2 + b * t);
  const raw = (n: number): f64 => 1 + (n / a) * (1 + (n - 1) * gaussianLaplace(b, a + 1 - n));
  return defineContinuousFamily({
    ...logHazardSpec(H, h, logpdf),
    ...momentsFromRaw(raw),
    rawMoment: raw,
    mode: modeFromLog(logpdf, 4 / Math.min(a, Math.sqrt(b))),
  });
}

/**
 * Create a Benktander Weibull distribution (Benktander type II):
 * `P(X > x) = x^(b - 1) exp((a/b)(1 - x^b))` for `x >= 1`. Its mean excess function is
 * `x^(1 - b) / a`. For `b = 1` it is a shifted exponential law.
 *
 * Wolfram: `BenktanderWeibullDistribution[a, b]`.
 *
 * @param a - Shape > 0
 * @param b - Shape in `(0, 1]`
 * @returns A {@link Distribution} object
 *
 * @example
 * ```ts
 * benktanderWeibullDist(2, 0.5).mean; // 1.5
 * ```
 */
export function benktanderWeibullDist(a: number, b: number): Distribution {
  const fn = 'benktanderWeibullDist';
  _noIgnoredOptions(fn, arguments, 2);
  a = positiveArg(fn, 'a', a);
  b = openIntervalArg(fn, 'b', b, 0, Infinity);
  if (b > 1) throw new RangeError(`${fn}: b must be in (0, 1]`);
  const H = (t: f64): f64 => (1 - b) * t + (a / b) * Math.expm1(b * t);
  const h = (t: f64): f64 => 1 - b + a * Math.exp(b * t);
  const logpdf = (_x: f64, t: f64): f64 => Math.log(h(t)) - H(t) - t;
  const raw = (n: number): f64 => {
    if (n === 0) return 1;
    if (n === 1) return 1 + 1 / a;
    const g = (t: f64): f64 => n * t - H(t);
    // The integrand peaks where the hazard is n.
    const peak = Math.max(0, Math.log((n - 1 + b) / a) / b);
    return 1 + n * Math.exp(logUnimodalIntegral(g, 0, Infinity, peak, 1 / Math.max(1, a)));
  };
  return defineContinuousFamily({
    ...logHazardSpec(H, h, logpdf),
    ...momentsFromRaw(raw),
    rawMoment: raw,
    mode: modeFromLog(logpdf, 4 / a + 4),
  });
}

/** `x - (1 - exp(-x))` without cancellation at 0. */
function excessOverSaturation(x: f64): f64 {
  if (x > 0.5) return x + Math.expm1(-x);
  let term = (x * x) / 2;
  let sum = term;
  for (let k = 3; k < 30 && Math.abs(term) > 1e-17 * sum; k++) {
    term *= -x / k;
    sum += term;
  }
  return sum;
}

/**
 * Create a generalized exponential distribution: the hazard rate rises from `a` to `a + b` as
 * `a + b (1 - exp(-c x))`.
 *
 * SciPy: `genexpon(a, b, c, loc, scale)`.
 *
 * @param a - Initial hazard rate > 0
 * @param b - Rise of the hazard rate > 0
 * @param c - Speed of the rise > 0
 * @param loc - Location shift (default 0)
 * @param scale - Scale > 0 (default 1)
 * @returns A {@link Distribution} object
 *
 * @example
 * ```ts
 * generalizedExponentialDist(1, 2, 3).sf(1); // 0.0938061638...
 * ```
 */
export function generalizedExponentialDist(
  a: number,
  b: number,
  c: number,
  loc: number = 0,
  scale: number = 1
): Distribution {
  const fn = 'generalizedExponentialDist';
  _noIgnoredOptions(fn, arguments, 5);
  a = positiveArg(fn, 'a', a);
  b = positiveArg(fn, 'b', b);
  c = positiveArg(fn, 'c', c);
  const H = (x: f64): f64 => a * x + (b / c) * excessOverSaturation(c * x);
  const h = (x: f64): f64 => a - b * Math.expm1(-c * x);
  const fromHazard = (y: f64): f64 => invertCumulativeHazard(H, h, y, y / a);
  // The slope vanishes where h' = h^2: a quadratic in v = exp(-c x).
  const sum = a + b;
  const v = (2 * sum * sum) / (b * (2 * sum + c + Math.sqrt(c * (4 * sum + c))));
  return defineContinuousFamily(
    {
      support: [0, Infinity],
      logpdf: (x) => Math.log(h(x)) - H(x),
      cdf: (x) => -Math.expm1(-H(x)),
      sf: (x) => Math.exp(-H(x)),
      logsf: (x) => -H(x),
      quantile: (p) => fromHazard(-Math.log1p(-p)),
      isf: (q) => fromHazard(-Math.log(q)),
      mode: v < 1 ? -Math.log(v) / c : 0,
      draw: (rng) => fromHazard(-Math.log(openUniform(rng))),
    },
    finiteArg(fn, 'loc', loc),
    positiveArg(fn, 'scale', scale)
  );
}

/**
 * Create a Hjorth distribution (increasing, decreasing, constant or bathtub hazard): the hazard
 * rate is `x / m^2 + f / (x + s)`, so `P(X > x) = exp(-x^2 / (2 m^2)) (1 + x/s)^(-f)`. `f = 0` is
 * the Rayleigh law with the scale `m`.
 *
 * Wolfram: `HjorthDistribution[m, s, f]`. In Hjorth's own notation `m = 1/sqrt(delta)`,
 * `s = 1/beta`, `f = theta/beta`.
 *
 * @param m - Rayleigh scale > 0 of the rising part of the hazard
 * @param s - Scale > 0 of the falling part of the hazard
 * @param f - Shape >= 0 of the falling part of the hazard
 * @returns A {@link Distribution} object
 *
 * @example
 * ```ts
 * hjorthDist(1, 1, 0).sf(1); // 0.6065306597126334
 * ```
 */
export function hjorthDist(m: number, s: number, f: number): Distribution {
  const fn = 'hjorthDist';
  _noIgnoredOptions(fn, arguments, 3);
  m = positiveArg(fn, 'm', m);
  s = positiveArg(fn, 's', s);
  f = finiteArg(fn, 'f', f);
  if (f < 0) throw new RangeError(`${fn}: f must be non-negative`);
  const m2 = m * m;
  const H = (x: f64): f64 => (x * x) / (2 * m2) + f * Math.log1p(x / s);
  const h = (x: f64): f64 => x / m2 + f / (x + s);
  const logpdf = (x: f64): f64 => Math.log(h(x)) - H(x);
  const mode = numericMode(logpdf, 0, 4 * m, 512);
  const rayleigh = (rng: () => number): f64 => m * Math.sqrt(-2 * Math.log(openUniform(rng)));
  return defineContinuousFamily({
    support: [0, Infinity],
    logpdf,
    cdf: (x) => -Math.expm1(-H(x)),
    sf: (x) => Math.exp(-H(x)),
    logsf: (x) => -H(x),
    bracket: [0, m],
    mode: logpdf(0) >= logpdf(mode) ? 0 : mode,
    // The smaller of two independent lifetimes has the sum of their hazard rates.
    draw: (rng) => {
      const wear = rayleigh(rng);
      if (f === 0) return wear;
      return Math.min(wear, s * Math.expm1(-Math.log(openUniform(rng)) / f));
    },
  });
}

/**
 * Create Hotelling's T-square distribution: `T^2 = p m / (m - p + 1) F(p, m - p + 1)`, the law of
 * `m x' W^(-1) x` for `x` normal in `p` dimensions and `W` a Wishart matrix with `m` degrees of
 * freedom.
 *
 * Wolfram: `HotellingTSquareDistribution[p, m]`.
 *
 * @param p - Dimension > 0
 * @param m - Degrees of freedom > p - 1
 * @returns A {@link Distribution} object
 *
 * @example
 * ```ts
 * hotellingTSquareDist(2, 5).mean; // 5
 * ```
 */
export function hotellingTSquareDist(p: number, m: number): Distribution {
  const fn = 'hotellingTSquareDist';
  _noIgnoredOptions(fn, arguments, 2);
  p = positiveArg(fn, 'p', p);
  m = positiveArg(fn, 'm', m);
  if (!(m - p + 1 > 0)) throw new RangeError(`${fn}: m must be above p - 1`);
  // T^2 / m has the beta prime law with the shapes p / 2 and (m - p + 1) / 2.
  return betaPrimeDist(p / 2, (m - p + 1) / 2, m);
}

/**
 * Create a hyperexponential distribution: a mixture of exponential laws.
 *
 * Wolfram: `HyperexponentialDistribution[{p1, ...}, {rate1, ...}]`.
 *
 * @param probs - Probabilities of the components; they must sum to 1
 * @param rates - Rates > 0 of the components
 * @returns A {@link Distribution} object
 *
 * @example
 * ```ts
 * hyperexponentialDist([0.5, 0.5], [1, 2]).mean; // 0.75
 * ```
 */
export function hyperexponentialDist(
  probs: ArrayLike<number>,
  rates: ArrayLike<number>
): Distribution {
  const fn = 'hyperexponentialDist';
  _noIgnoredOptions(fn, arguments, 2);
  const weights = readRates(fn, 'probs', probs, true);
  const lambda = readRates(fn, 'rates', rates, false);
  if (weights.length !== lambda.length) {
    throw new RangeError(`${fn}: probs and rates must have the same length`);
  }
  const total = weights.reduce((acc, w) => acc + w, 0);
  if (Math.abs(total - 1) > 1e-9) throw new RangeError(`${fn}: probs must sum to 1`);
  const sum = (g: (rate: f64) => f64): f64 =>
    weights.reduce((acc, w, i) => acc + powerTerm(w / total, g(lambda[i])), 0);
  const slowest = Math.min(...lambda.filter((_, i) => weights[i] > 0));
  const logMix = (x: f64, g: (rate: f64) => f64): f64 =>
    Math.log(sum((r) => g(r) * Math.exp((slowest - r) * x))) - slowest * x;
  const raw = (n: number): f64 => _gamma(n + 1) * sum((r) => r ** -n);
  return defineContinuousFamily({
    support: [0, Infinity],
    logpdf: (x) => logMix(x, (r) => r),
    cdf: (x) => sum((r) => -Math.expm1(-r * x)),
    sf: (x) => sum((r) => Math.exp(-r * x)),
    logsf: (x) =>
      Math.min(
        0,
        logMix(x, () => 1)
      ),
    bracket: [0, raw(1)],
    ...momentsFromRaw(raw),
    rawMoment: raw,
    mode: 0,
    draw: (rng) => {
      let u = rng() * total;
      let i = 0;
      while (i < weights.length - 1 && u >= weights[i]) u -= weights[i++];
      return -Math.log(openUniform(rng)) / lambda[i];
    },
  });
}

/** Read an array of rates (positive) or probabilities (non-negative). */
export function readRates(fn: string, name: string, values: unknown, zeroAllowed: boolean): f64[] {
  if (!Array.isArray(values) && !ArrayBuffer.isView(values)) {
    throw new TypeError(`${fn}: ${name} must be an array of numbers`);
  }
  const list = Array.from(values as ArrayLike<unknown>);
  if (list.length === 0) throw new RangeError(`${fn}: ${name} must not be empty`);
  return list.map((v, i) => {
    if (typeof v !== 'number') throw new TypeError(`${fn}: ${name}[${i}] must be a number`);
    if (!Number.isFinite(v) || v < 0 || (v === 0 && !zeroAllowed)) {
      const kind = zeroAllowed ? 'non-negative' : 'positive';
      throw new RangeError(`${fn}: ${name}[${i}] must be ${kind} and finite`);
    }
    return v;
  });
}
