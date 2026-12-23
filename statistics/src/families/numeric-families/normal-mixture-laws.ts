import { _lgamma, besselKeScalar } from '@danielsimonjr/mathts-core/special';
import { type Distribution, type f64 } from '../types.js';
import { _noIgnoredOptions, _numberArg } from '../arguments.js';
import { invGaussDist } from '../inverse-gaussian.js';
import { normalLogCdfStd } from '../family-core/tail-math.js';
import { gammaSampleRng, normalSampleRng } from '../../probability-laws/gamma-sample.js';
import {
  numericMode,
  openUniform,
  requireFinite,
  requirePositive,
  shapeFromRawMoments,
} from '../parametric-families/family-helper.js';
import { logBesselK } from '../extended-families/law-helpers.js';
import { entropyInLog, tailedFamily, tailsFromLogDensity } from '../shape-families/family-shell.js';
import { logUnimodalIntegral } from '../shape-families/unimodal-integral.js';

const LN_SQRT_2PI = 0.9189385332046728;

/**
 * Normal inverse Gaussian distribution: a normal law with the random mean `b V` and variance `V`
 * for an inverse Gaussian `V`. SciPy: `norminvgauss(a, b, loc, scale)`.
 *
 * @param a - Tail heaviness > 0
 * @param b - Asymmetry with `|b| < a`
 * @param loc - Location (default 0)
 * @param scale - Scale > 0 (default 1)
 * @returns A {@link Distribution} object
 *
 * @example
 * ```ts
 * normalInverseGaussianDist(2, 0).cdf(0); // 0.5
 * ```
 */
export function normalInverseGaussianDist(
  a: number,
  b: number,
  loc: number = 0,
  scale: number = 1
): Distribution {
  const fn = 'normalInverseGaussianDist';
  _noIgnoredOptions(fn, arguments, 4);
  a = _numberArg(fn, 'a', a);
  b = _numberArg(fn, 'b', b);
  loc = _numberArg(fn, 'loc', loc);
  scale = _numberArg(fn, 'scale', scale);
  requirePositive(fn, 'a', a);
  requireFinite(fn, 'b', b);
  if (!(Math.abs(b) < a)) throw new RangeError(`${fn}: |b| must be below a`);
  requireFinite(fn, 'loc', loc);
  requirePositive(fn, 'scale', scale);
  const g = Math.sqrt((a - b) * (a + b));
  const logpdf = (x: f64): f64 => {
    const s = Math.hypot(1, x);
    return Math.log((a / Math.PI) * besselKeScalar(1, a * s)) - Math.log(s) + g + b * x - a * s;
  };
  const mean = b / g;
  const std = a / g ** 1.5;
  const mode = numericMode(logpdf, mean - 3 * std, mean + 3 * std);
  const support = [-Infinity, Infinity] as const;
  const mixing = invGaussDist(1 / g, 1);
  return tailedFamily({
    support,
    logpdf,
    ...tailsFromLogDensity(logpdf, support, mode, std / 2),
    mean,
    variance: std * std,
    skewness: (3 * b) / (a * Math.sqrt(g)),
    kurtosis: (3 * (1 + (4 * b * b) / (a * a))) / g,
    mode,
    mgf: (t) =>
      Math.abs(b + t) <= a ? Math.exp(g - Math.sqrt((a - b - t) * (a + b + t))) : Infinity,
    draw: (rng) => {
      const v = mixing.sampleWith?.(rng) ?? mixing.quantile(openUniform(rng));
      return b * v + Math.sqrt(v) * normalSampleRng(rng);
    },
  }).withLocScale(loc, scale);
}

/**
 * Variance-gamma distribution: a normal law with the random mean `beta V` and variance `V` for a
 * gamma `V` with the shape `lambda` and the rate `(alpha^2 - beta^2) / 2`.
 * Wolfram: `VarianceGammaDistribution[lambda, alpha, beta, mu]`.
 *
 * The density has a pole at `mu` for `lambda <= 1/2`.
 *
 * @param lambda - Shape > 0
 * @param alpha - Tail heaviness > 0
 * @param beta - Asymmetry with `|beta| < alpha` (default 0)
 * @param mu - Location (default 0)
 * @returns A {@link Distribution} object
 *
 * @example
 * ```ts
 * varianceGammaDist(1, 1).pdf(0); // 0.5, the Laplace law
 * ```
 */
export function varianceGammaDist(
  lambda: number,
  alpha: number,
  beta: number = 0,
  mu: number = 0
): Distribution {
  const fn = 'varianceGammaDist';
  _noIgnoredOptions(fn, arguments, 4);
  lambda = _numberArg(fn, 'lambda', lambda);
  alpha = _numberArg(fn, 'alpha', alpha);
  beta = _numberArg(fn, 'beta', beta);
  mu = _numberArg(fn, 'mu', mu);
  requirePositive(fn, 'lambda', lambda);
  requirePositive(fn, 'alpha', alpha);
  requireFinite(fn, 'beta', beta);
  if (!(Math.abs(beta) < alpha)) throw new RangeError(`${fn}: |beta| must be below alpha`);
  requireFinite(fn, 'mu', mu);
  const g2 = (alpha - beta) * (alpha + beta);
  const order = lambda - 0.5;
  const logGammaShape = _lgamma(lambda);
  const logNorm =
    lambda * Math.log(g2) - 0.5 * Math.log(Math.PI) - logGammaShape - order * Math.log(2 * alpha);
  // K_nu(z) (z/2)^nu tends to Gamma(nu) / 2 at 0 for nu > 0, and |x|^nu K_nu has a pole otherwise.
  const atZero =
    order > 0
      ? logNorm + _lgamma(order) + (order - 1) * Math.LN2 - order * Math.log(alpha)
      : Infinity;
  const logpdf = (x: f64): f64 => {
    const u = Math.abs(x);
    if (u < 1e-290) return atZero;
    return logNorm + order * Math.log(u) + logBesselK(order, alpha * u) + beta * x;
  };
  // The tails average the normal tail over ln V, where the integrand is smooth for every shape.
  const logRate = Math.log(g2 / 2);
  const start = Math.log((2 * lambda) / g2);
  const step = Math.min(1, 1 / Math.sqrt(lambda));
  const lowerTail = (x: f64, drift: f64): f64 =>
    logUnimodalIntegral(
      (t) => {
        const v = Math.exp(t);
        const normal =
          v === 0 ? (x < 0 ? -Infinity : 0) : normalLogCdfStd((x - drift * v) / Math.sqrt(v));
        return lambda * (t + logRate) - logGammaShape - (g2 / 2) * v + normal;
      },
      -Infinity,
      Infinity,
      start,
      step
    );
  const theta = 2 / g2;
  const b2 = beta * beta;
  const variance = lambda * theta * (1 + theta * b2);
  const std = Math.sqrt(variance);
  const mean = lambda * theta * beta;
  const support = [-Infinity, Infinity] as const;
  return tailedFamily({
    support,
    logpdf,
    logcdf: (x) => lowerTail(x, beta),
    logsf: (x) => lowerTail(-x, -beta),
    mean,
    variance,
    skewness: (lambda * theta ** 2 * beta * (3 + 2 * theta * b2)) / variance ** 1.5,
    kurtosis:
      (3 * lambda * theta ** 2 * (1 + 4 * theta * b2 + 2 * theta ** 2 * b2 ** 2)) / variance ** 2,
    mode:
      order <= 0 || beta === 0
        ? 0
        : numericMode(logpdf, Math.min(0, mean) - std / 8, Math.max(0, mean) + std / 8),
    mgf: (t) => {
      const s = beta + t;
      return Math.abs(s) < alpha
        ? Math.exp(lambda * (Math.log(g2) - Math.log((alpha - s) * (alpha + s))))
        : Infinity;
    },
    draw: (rng) => {
      const v = theta * gammaSampleRng(lambda, rng);
      return beta * v + Math.sqrt(v) * normalSampleRng(rng);
    },
  }).withLocScale(mu, 1);
}

/**
 * K distribution: a Rayleigh law whose mean square is a gamma variable with the shape `nu` and the
 * mean `w`, so `w` is the mean square of the law. Wolfram: `KDistribution[nu, w]`.
 *
 * @param nu - Shape > 0
 * @param w - Mean square > 0
 * @returns A {@link Distribution} object
 *
 * @example
 * ```ts
 * kDist(2, 3).moment(2); // 3
 * ```
 */
export function kDist(nu: number, w: number): Distribution {
  const fn = 'kDist';
  _noIgnoredOptions(fn, arguments, 2);
  nu = _numberArg(fn, 'nu', nu);
  w = _numberArg(fn, 'w', w);
  requirePositive(fn, 'nu', nu);
  requirePositive(fn, 'w', w);
  // For t = 2 x sqrt(nu / w) the survival function is 2^(1-nu) / Gamma(nu) t^nu K_nu(t).
  const logNorm = (1 - nu) * Math.LN2 - _lgamma(nu);
  const logpdf = (t: f64): f64 => logNorm + nu * Math.log(t) + logBesselK(Math.abs(nu - 1), t);
  const logsf = (t: f64): f64 => Math.min(0, logNorm + nu * Math.log(t) + logBesselK(nu, t));
  const mode =
    nu <= 0.5 ? 0 : Math.exp(numericMode((u) => logpdf(Math.exp(u)), -12, Math.log(nu + 3)));
  const raw = (n: number): f64 =>
    Math.exp(n * Math.LN2 + _lgamma(1 + n / 2) + _lgamma(nu + n / 2) - _lgamma(nu));
  const shape = shapeFromRawMoments(raw);
  // The lower tail in ln t, where the density near 0 is a pure exponential.
  const logcdf = (t: f64): f64 => {
    const upper = logsf(t);
    if (upper < -0.7) return Math.log1p(-Math.exp(upper));
    return logUnimodalIntegral(
      (u) => logpdf(Math.exp(u)) + u,
      -Infinity,
      Math.log(t),
      Math.log(t),
      1 / (nu + 1)
    );
  };
  return tailedFamily({
    support: [0, Infinity],
    logpdf,
    logpdfAtEnd: () =>
      nu < 0.5 ? Infinity : nu === 0.5 ? logNorm + 0.5 * Math.log(Math.PI / 2) : -Infinity,
    logcdf,
    logsf,
    ...shape,
    mode,
    entropy: () => entropyInLog(logpdf, Math.max(shape.mean, 1e-3)),
    rawMoment: raw,
    draw: (rng) => 2 * Math.sqrt(gammaSampleRng(nu, rng) * -Math.log(openUniform(rng))),
  }).withLocScale(0, Math.sqrt(w / nu) / 2);
}

/**
 * Suzuki distribution: a Rayleigh law whose scale is lognormal with the parameters `mu` and `nu`.
 * Wolfram: `SuzukiDistribution[mu, nu]`.
 *
 * @param mu - Mean of the logarithm of the Rayleigh scale
 * @param nu - Standard deviation > 0 of the logarithm of the Rayleigh scale
 * @returns A {@link Distribution} object
 *
 * @example
 * ```ts
 * suzukiDist(0, 0.5).mean; // sqrt(pi / 2) * exp(0.125)
 * ```
 */
export function suzukiDist(mu: number, nu: number): Distribution {
  const fn = 'suzukiDist';
  _noIgnoredOptions(fn, arguments, 2);
  mu = _numberArg(fn, 'mu', mu);
  nu = _numberArg(fn, 'nu', nu);
  requireFinite(fn, 'mu', mu);
  requirePositive(fn, 'nu', nu);
  /** `ln E[exp(value(z))]` over the standard normal `z` behind the scale `exp(nu z)`. */
  const average = (value: (z: f64, h: f64) => f64, x: f64): f64 => {
    const lx = Math.log(x);
    return logUnimodalIntegral(
      (z) => {
        const lh = 2 * (lx - nu * z) - Math.LN2;
        return value(lh, Math.exp(lh)) - 0.5 * z * z - LN_SQRT_2PI;
      },
      -Infinity,
      Infinity,
      0,
      1
    );
  };
  // Given z, the exponent h = x^2 e^(-2 nu z) / 2 of the Rayleigh law gives all three functions.
  const logpdf = (x: f64): f64 => average((lh, h) => Math.LN2 + lh - h, x) - Math.log(x);
  const logcdf = (x: f64): f64 =>
    average((lh, h) => (h < 1e-5 ? lh - h / 2 : Math.log(-Math.expm1(-h))), x);
  const logsf = (x: f64): f64 => average((_lh, h) => -h, x);
  const raw = (n: number): f64 =>
    Math.exp((n * n * nu * nu) / 2 + (n / 2) * Math.LN2 + _lgamma(1 + n / 2));
  const shape = shapeFromRawMoments(raw);
  const mode = Math.exp(numericMode((u) => logpdf(Math.exp(u)), -2 * nu * nu - 3, 1, 64));
  return tailedFamily({
    support: [0, Infinity],
    logpdf,
    logcdf,
    logsf,
    solverStart: [1, 0.5],
    ...shape,
    mode,
    entropy: () => entropyInLog(logpdf, 1),
    rawMoment: raw,
    draw: (rng) => Math.exp(nu * normalSampleRng(rng)) * Math.sqrt(-2 * Math.log(openUniform(rng))),
  }).withLocScale(0, Math.exp(mu));
}
