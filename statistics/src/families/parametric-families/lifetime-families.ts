import {
  _lgamma,
  digammaScalar,
  gammaincScalar,
  gammaincpScalar,
} from '@danielsimonjr/mathts-core/special';
import { type Distribution, type f64 } from '../types.js';
import { _noIgnoredOptions, _numberArg } from '../arguments.js';
import { gammaDist } from '../gamma.js';
import {
  logGammaincScalar,
  logGammaincpScalar,
  normalIsfStd,
  normalLogCdfStd,
  normalLogSfStd,
  normalSfStd,
} from '../family-core/tail-math.js';
import { gammaSampleRng, normalSampleRng } from '../../probability-laws/gamma-sample.js';
import {
  defineContinuousFamily,
  numericMode,
  openUniform,
  requireFinite,
  requirePositive,
  shapeFromRawMoments,
} from './family-helper.js';

const LOG_SQRT_2PI = 0.9189385332046728;

/** Mode of the unit-scale Birnbaum-Saunders density: the zero of its log derivative in (0, 1). */
function birnbaumSaundersMode(gamma: f64): f64 {
  const slope = (t: f64): f64 => (1 / (t * t) - 1) / (2 * gamma * gamma) + 1 / (t + 1) - 1.5 / t;
  let lo = 0;
  let hi = 1;
  for (let i = 0; i < 200; i++) {
    const mid = lo > 0 ? Math.sqrt(lo * hi) : hi / 16;
    if (mid === lo || mid === hi) break;
    if (slope(mid) > 0) lo = mid;
    else hi = mid;
  }
  return hi;
}

/**
 * Create a Birnbaum-Saunders (fatigue life) distribution.
 *
 * `X = beta (gamma Z/2 + sqrt((gamma Z/2)^2 + 1))^2` for a standard normal `Z`. The order is that
 * of MATLAB `BirnbaumSaundersDistribution` (`beta` scale, `gamma` shape); SciPy
 * `fatiguelife(c, scale)` has `c = gamma`, `scale = beta`, and Wolfram
 * `BirnbaumSaundersDistribution[alpha, lambda]` has `alpha = gamma`, `lambda = 1/beta`.
 *
 * @param beta - Scale > 0; it is the median
 * @param gamma - Shape > 0
 * @returns A {@link Distribution} object
 *
 * @example
 * ```ts
 * birnbaumSaundersDist(2, 0.5).cdf(2); // 0.5
 * ```
 */
export function birnbaumSaundersDist(beta: number, gamma: number): Distribution {
  _noIgnoredOptions('birnbaumSaundersDist', arguments, 2);
  beta = _numberArg('birnbaumSaundersDist', 'beta', beta);
  gamma = _numberArg('birnbaumSaundersDist', 'gamma', gamma);
  requirePositive('birnbaumSaundersDist', 'beta', beta);
  requirePositive('birnbaumSaundersDist', 'gamma', gamma);
  const g2 = gamma * gamma;
  const score = (t: f64): f64 => (t - 1) / (gamma * Math.sqrt(t));
  const fromNormal = (z: f64): f64 => {
    const w = (gamma * Math.abs(z)) / 2;
    const root = (w + Math.sqrt(1 + w * w)) ** 2;
    return z < 0 ? 1 / root : root;
  };
  return defineContinuousFamily(
    {
      support: [0, Infinity],
      logpdf: (t) => {
        if (t === 0) return -Infinity;
        const z = score(t);
        return (
          -0.5 * z * z - LOG_SQRT_2PI + Math.log1p(t) - 1.5 * Math.log(t) - Math.log(2 * gamma)
        );
      },
      cdf: (t) => normalSfStd(-score(t)),
      sf: (t) => normalSfStd(score(t)),
      logcdf: (t) => normalLogCdfStd(score(t)),
      logsf: (t) => normalLogSfStd(score(t)),
      quantile: (p) => fromNormal(-normalIsfStd(p)),
      isf: (q) => fromNormal(normalIsfStd(q)),
      mean: 1 + g2 / 2,
      variance: g2 * (1 + (5 * g2) / 4),
      skewness: (4 * gamma * (11 * g2 + 6)) / (5 * g2 + 4) ** 1.5,
      kurtosis: (6 * g2 * (93 * g2 + 40)) / (5 * g2 + 4) ** 2,
      mode: birnbaumSaundersMode(gamma),
      median: () => 1,
      draw: (rng) => fromNormal(normalSampleRng(rng)),
    },
    0,
    beta
  );
}

/** `log(1 + exp(x))` without overflow. */
function softplus(x: f64): f64 {
  return x > 0 ? x + Math.log1p(Math.exp(-x)) : Math.log1p(Math.exp(x));
}

/**
 * Create a Burr type XII distribution: `F(x) = 1 - (1 + (x/alpha)^c)^(-k)`.
 *
 * The order is that of MATLAB `BurrDistribution` (`alpha` scale, `c` and `k` shapes). SciPy
 * `burr12(c, d)` has `d = k`. `c = 1` is the Lomax law.
 *
 * @param alpha - Scale > 0
 * @param c - First shape > 0
 * @param k - Second shape > 0
 * @returns A {@link Distribution} object
 *
 * @example
 * ```ts
 * burrDist(1, 2, 1).cdf(1); // 0.5
 * ```
 */
export function burrDist(alpha: number, c: number, k: number): Distribution {
  _noIgnoredOptions('burrDist', arguments, 3);
  alpha = _numberArg('burrDist', 'alpha', alpha);
  c = _numberArg('burrDist', 'c', c);
  k = _numberArg('burrDist', 'k', k);
  requirePositive('burrDist', 'alpha', alpha);
  requirePositive('burrDist', 'c', c);
  requirePositive('burrDist', 'k', k);
  const cumulativeHazard = (t: f64): f64 => k * softplus(c * Math.log(t));
  const fromHazard = (h: f64): f64 => Math.expm1(h / k) ** (1 / c);
  const rawMoment = (n: number): f64 =>
    c * k > n ? k * Math.exp(_lgamma(k - n / c) + _lgamma(1 + n / c) - _lgamma(k + 1)) : Infinity;
  return defineContinuousFamily(
    {
      support: [0, Infinity],
      logpdf: (t) => {
        if (t === 0) return c < 1 ? Infinity : c === 1 ? Math.log(k) : -Infinity;
        const lt = Math.log(t);
        return Math.log(c * k) + (c - 1) * lt - (k + 1) * softplus(c * lt);
      },
      cdf: (t) => -Math.expm1(-cumulativeHazard(t)),
      sf: (t) => Math.exp(-cumulativeHazard(t)),
      logsf: (t) => -cumulativeHazard(t),
      quantile: (p) => fromHazard(-Math.log1p(-p)),
      isf: (q) => fromHazard(-Math.log(q)),
      ...shapeFromRawMoments(rawMoment),
      variance: c * k > 2 ? rawMoment(2) - rawMoment(1) ** 2 : Infinity,
      mode: c > 1 ? ((c - 1) / (c * k + 1)) ** (1 / c) : 0,
      rawMoment,
      draw: (rng) => fromHazard(-Math.log(openUniform(rng))),
    },
    0,
    alpha
  );
}

/**
 * Create an inverse gamma distribution, the law of `1/X` for a gamma variate `X`.
 *
 * The parameters are those of `inverseGammaPDF`/`inverseGammaCDF`: shape `alpha` and scale `beta`,
 * as SciPy `invgamma(alpha, scale=beta)`.
 *
 * @param alpha - Shape > 0
 * @param beta - Scale > 0 (default 1)
 * @returns A {@link Distribution} object
 *
 * @example
 * ```ts
 * inverseGammaDist(3, 2).mean; // 1
 * ```
 */
export function inverseGammaDist(alpha: number, beta: number = 1): Distribution {
  _noIgnoredOptions('inverseGammaDist', arguments, 2);
  alpha = _numberArg('inverseGammaDist', 'alpha', alpha);
  beta = _numberArg('inverseGammaDist', 'beta', beta);
  requirePositive('inverseGammaDist', 'alpha', alpha);
  requirePositive('inverseGammaDist', 'beta', beta);
  const lg = _lgamma(alpha);
  const reciprocal = gammaDist(alpha, 1);
  return defineContinuousFamily(
    {
      support: [0, Infinity],
      logpdf: (z) => (z === 0 ? -Infinity : -(alpha + 1) * Math.log(z) - 1 / z - lg),
      cdf: (z) => gammaincpScalar(alpha, 1 / z),
      sf: (z) => gammaincScalar(alpha, 1 / z),
      logcdf: (z) => logGammaincpScalar(alpha, 1 / z),
      logsf: (z) => logGammaincScalar(alpha, 1 / z),
      quantile: (p) => 1 / reciprocal.isf(p),
      isf: (q) => 1 / reciprocal.quantile(q),
      mean: alpha > 1 ? 1 / (alpha - 1) : Infinity,
      variance: alpha > 2 ? 1 / ((alpha - 1) ** 2 * (alpha - 2)) : Infinity,
      skewness: alpha > 3 ? (4 * Math.sqrt(alpha - 2)) / (alpha - 3) : NaN,
      kurtosis: alpha > 4 ? (6 * (5 * alpha - 11)) / ((alpha - 3) * (alpha - 4)) : NaN,
      mode: 1 / (alpha + 1),
      entropy: () => alpha + lg - (1 + alpha) * digammaScalar(alpha),
      rawMoment: (n) => (alpha > n ? Math.exp(_lgamma(alpha - n) - lg) : Infinity),
      draw: (rng) => 1 / gammaSampleRng(alpha, rng),
    },
    0,
    beta
  );
}

/**
 * Create an Erlang distribution: the sum of `k` independent exponential waiting times.
 *
 * It is `gammaDist(k, rate)` with an integer shape, and has the parameters of Wolfram
 * `ErlangDistribution[k, lambda]`. SciPy `erlang(k, scale)` has `scale = 1/rate`.
 *
 * @param k - Number of stages, a positive integer
 * @param rate - Rate > 0 of each stage (default 1)
 * @returns A {@link Distribution} object
 *
 * @example
 * ```ts
 * erlangDist(3, 2).mean; // 1.5
 * ```
 */
export function erlangDist(k: number, rate: number = 1): Distribution {
  _noIgnoredOptions('erlangDist', arguments, 2);
  k = _numberArg('erlangDist', 'k', k);
  rate = _numberArg('erlangDist', 'rate', rate);
  if (!Number.isInteger(k) || k < 1) {
    throw new RangeError('erlangDist: k must be a positive integer');
  }
  requirePositive('erlangDist', 'rate', rate);
  return gammaDist(k, rate);
}

/**
 * Create a Gompertz-Makeham distribution of lifetimes, given by its hazard rate
 *
 * `h(x) = lambda xi exp(lambda x) + makeham + slope x`, for `x >= 0`.
 *
 * With `makeham = slope = 0` it is the Gompertz law with the survival function
 * `exp(-xi (exp(lambda x) - 1))`: Wolfram `GompertzMakehamDistribution[lambda, xi]` and SciPy
 * `gompertz(xi, scale=1/lambda)`. `makeham` is the age-independent term of Makeham's law, and
 * `slope` the linear term of Makeham's second law.
 *
 * @param lambda - Rate of ageing > 0
 * @param xi - Frailty > 0
 * @param makeham - Constant hazard >= 0 (default 0)
 * @param slope - Slope >= 0 of a linear hazard term (default 0)
 * @returns A {@link Distribution} object
 *
 * @example
 * ```ts
 * gompertzMakehamDist(1, 1).sf(1); // 0.17937407873401788
 * ```
 */
export function gompertzMakehamDist(
  lambda: number,
  xi: number,
  makeham: number = 0,
  slope: number = 0
): Distribution {
  const fn = 'gompertzMakehamDist';
  _noIgnoredOptions(fn, arguments, 4);
  lambda = _numberArg(fn, 'lambda', lambda);
  xi = _numberArg(fn, 'xi', xi);
  makeham = _numberArg(fn, 'makeham', makeham);
  slope = _numberArg(fn, 'slope', slope);
  requirePositive(fn, 'lambda', lambda);
  requirePositive(fn, 'xi', xi);
  requireFinite(fn, 'makeham', makeham);
  requireFinite(fn, 'slope', slope);
  if (makeham < 0 || slope < 0) {
    throw new RangeError(`${fn}: makeham and slope must be non-negative`);
  }
  const a = makeham / lambda;
  const b = slope / (lambda * lambda);
  const gompertz = a === 0 && b === 0;
  const hazard = (z: f64): f64 => xi * Math.exp(z) + a + b * z;
  const cumulativeHazard = (z: f64): f64 => xi * Math.expm1(z) + a * z + 0.5 * b * z * z;
  const fromHazard = (h: f64): f64 => {
    let z = Math.log1p(h / xi);
    if (gompertz) return z;
    if (a > 0) z = Math.min(z, h / a);
    if (b > 0) z = Math.min(z, Math.sqrt((2 * h) / b));
    // The cumulative hazard is convex and increasing: Newton from the right is monotone.
    for (let i = 0; i < 100; i++) {
      const step = (cumulativeHazard(z) - h) / hazard(z);
      z = Math.max(0, z - step);
      if (Math.abs(step) <= 2e-16 * z) break;
    }
    return z;
  };
  const logpdf = (z: f64): f64 => {
    const h = cumulativeHazard(z);
    return h === Infinity ? -Infinity : Math.log(hazard(z)) - h;
  };
  return defineContinuousFamily(
    {
      support: [0, Infinity],
      logpdf,
      cdf: (z) => -Math.expm1(-cumulativeHazard(z)),
      sf: (z) => Math.exp(-cumulativeHazard(z)),
      logsf: (z) => -cumulativeHazard(z),
      hazard: (z) => (Number.isNaN(z) ? NaN : z < 0 ? 0 : hazard(z)),
      quantile: (p) => fromHazard(-Math.log1p(-p)),
      isf: (q) => fromHazard(-Math.log(q)),
      mode: gompertz ? Math.max(0, -Math.log(xi)) : numericMode(logpdf, 0, fromHazard(40), 1024),
      draw: (rng) => fromHazard(-Math.log(openUniform(rng))),
    },
    0,
    1 / lambda
  );
}
