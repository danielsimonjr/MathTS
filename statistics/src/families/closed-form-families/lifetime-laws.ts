import { _lgamma } from '@danielsimonjr/mathts-core/special';
import { type Distribution, type f64 } from '../types.js';
import { _noIgnoredOptions, _numberArg } from '../arguments.js';
import { exponentialDist } from '../exponential.js';
import { gammaDist } from '../gamma.js';
import { invGaussDist } from '../inverse-gaussian.js';
import { weibullDist } from '../weibull.js';
import { withLocScale } from '../family-core/distribution-builder.js';
import { log1mexp, logGammaincScalar, logGammaincpScalar } from '../family-core/tail-math.js';
import { normalSampleRng } from '../../probability-laws/gamma-sample.js';
import {
  defineContinuousFamily,
  openUniform,
  requireFinite,
  requirePositive,
} from '../parametric-families/family-helper.js';
import { generalizedParetoDist, gevDist } from '../parametric-families/extreme-value-families.js';
import { inverseGammaDist } from '../parametric-families/lifetime-families.js';
import { reflectedLaw } from './reflected-law.js';

const LN_SQRT_2PI = 0.9189385332046728;
const EULER_GAMMA = 0.5772156649015329;

/**
 * Maxwell (Maxwell-Boltzmann) distribution: the length of a 3-D normal vector with independent
 * components of the standard deviation `sigma`. SciPy: `maxwell(scale=sigma)`; Wolfram:
 * `MaxwellDistribution[sigma]`.
 *
 * @param sigma - Scale > 0 (default 1)
 * @returns A {@link Distribution} object
 *
 * @example
 * ```ts
 * maxwellDist(2).mean; // 2 * 2 * sqrt(2 / pi)
 * ```
 */
export function maxwellDist(sigma: number = 1): Distribution {
  const fn = 'maxwellDist';
  _noIgnoredOptions(fn, arguments, 1);
  sigma = _numberArg(fn, 'sigma', sigma);
  requirePositive(fn, 'sigma', sigma);
  const logcdf = (x: f64): f64 => logGammaincScalar(1.5, 0.5 * x * x);
  const logsf = (x: f64): f64 => logGammaincpScalar(1.5, 0.5 * x * x);
  const square = gammaDist(1.5, { scale: 2 });
  const spread = 3 * Math.PI - 8;
  return defineContinuousFamily(
    {
      support: [0, Infinity],
      logpdf: (x) => Math.LN2 - LN_SQRT_2PI + 2 * Math.log(x) - 0.5 * x * x,
      cdf: (x) => Math.exp(logcdf(x)),
      sf: (x) => Math.exp(logsf(x)),
      logcdf,
      logsf,
      quantile: (p) => Math.sqrt(square.quantile(p)),
      isf: (q) => Math.sqrt(square.isf(q)),
      mean: 2 * Math.sqrt(2 / Math.PI),
      variance: spread / Math.PI,
      skewness: (2 * Math.SQRT2 * (16 - 5 * Math.PI)) / spread ** 1.5,
      kurtosis: (-4 * (96 - 40 * Math.PI + 3 * Math.PI ** 2)) / spread ** 2,
      mode: Math.SQRT2,
      entropy: () => EULER_GAMMA + LN_SQRT_2PI - 0.5,
      rawMoment: (n) => Math.exp((n / 2) * Math.LN2 + _lgamma((3 + n) / 2) - _lgamma(1.5)),
      draw: (rng) => Math.hypot(normalSampleRng(rng), normalSampleRng(rng), normalSampleRng(rng)),
    },
    0,
    sigma
  );
}

/**
 * Lindley distribution with the density `delta^2 / (1 + delta) (1 + x) e^(-delta x)` on
 * `[0, Infinity)`: a mixture of an exponential law and a gamma law of the shape 2, both of the rate
 * `delta`. Wolfram: `LindleyDistribution[delta]`.
 *
 * @param delta - Rate > 0
 * @returns A {@link Distribution} object
 *
 * @example
 * ```ts
 * lindleyDist(1).mean; // 1.5
 * ```
 */
export function lindleyDist(delta: number): Distribution {
  const fn = 'lindleyDist';
  _noIgnoredOptions(fn, arguments, 1);
  delta = _numberArg(fn, 'delta', delta);
  requirePositive(fn, 'delta', delta);
  const one = 1 + delta;
  const logsf = (x: f64): f64 => Math.log1p((delta * x) / one) - delta * x;
  // Central moments of the mixture, times delta^n (1 + delta)^n.
  const variance = delta * delta + 4 * delta + 2;
  const third = 2 * (delta ** 3 + 6 * delta ** 2 + 6 * delta + 2);
  const fourth = 3 * (3 * delta ** 4 + 24 * delta ** 3 + 44 * delta ** 2 + 32 * delta + 8);
  return defineContinuousFamily({
    support: [0, Infinity],
    logpdf: (x) => 2 * Math.log(delta) - Math.log1p(delta) + Math.log1p(x) - delta * x,
    cdf: (x) => (delta * -Math.expm1(-delta * x) + Math.exp(logGammaincScalar(2, delta * x))) / one,
    sf: (x) => Math.exp(logsf(x)),
    logsf,
    bracket: [0, 2 / delta],
    mean: (delta + 2) / (delta * one),
    variance: variance / (delta * one) ** 2,
    skewness: third / variance ** 1.5,
    kurtosis: fourth / variance ** 2 - 3,
    mode: delta < 1 ? (1 - delta) / delta : 0,
    rawMoment: (n) => Math.exp(_lgamma(n + 1) - n * Math.log(delta)) * ((delta + n + 1) / one),
    draw: (rng) => {
      const e = -Math.log(openUniform(rng));
      return (rng() * one < delta ? e : e - Math.log(openUniform(rng))) / delta;
    },
  });
}

/** Check and place a shifted law: `dist` moved by `shift`. */
function shifted(fn: string, dist: Distribution, name: string, shift: number): Distribution {
  requireFinite(fn, name, shift);
  return withLocScale(dist, shift, 1);
}

/**
 * Exponential distribution with a threshold: `theta + X` for an exponential `X` with the mean `mu`.
 * MATLAB: `ShiftedExponentialDistribution`.
 *
 * @param mu - Mean > 0 of the unshifted law (default 1)
 * @param theta - Threshold, the lower end of the support (default 0)
 * @returns A {@link Distribution} object
 *
 * @example
 * ```ts
 * shiftedExponentialDist(2, 3).mean; // 5
 * ```
 */
export function shiftedExponentialDist(mu: number = 1, theta: number = 0): Distribution {
  const fn = 'shiftedExponentialDist';
  _noIgnoredOptions(fn, arguments, 2);
  mu = _numberArg(fn, 'mu', mu);
  theta = _numberArg(fn, 'theta', theta);
  requirePositive(fn, 'mu', mu);
  return shifted(fn, exponentialDist(1 / mu), 'theta', theta);
}

/**
 * Gamma distribution with a threshold: `theta + X` for a gamma `X` with the shape `a` and the
 * *scale* `b`, as in MATLAB `ShiftedGammaDistribution`.
 *
 * @param a - Shape > 0 (default 1)
 * @param b - Scale > 0 (default 1)
 * @param theta - Threshold, the lower end of the support (default 0)
 * @returns A {@link Distribution} object
 *
 * @example
 * ```ts
 * shiftedGammaDist(2, 3, 1).mean; // 7
 * ```
 */
export function shiftedGammaDist(a: number = 1, b: number = 1, theta: number = 0): Distribution {
  const fn = 'shiftedGammaDist';
  _noIgnoredOptions(fn, arguments, 3);
  a = _numberArg(fn, 'a', a);
  b = _numberArg(fn, 'b', b);
  theta = _numberArg(fn, 'theta', theta);
  requirePositive(fn, 'a', a);
  requirePositive(fn, 'b', b);
  return shifted(fn, gammaDist(a, { scale: b }), 'theta', theta);
}

/**
 * Weibull distribution with a threshold (three-parameter Weibull): `theta + X` for a Weibull `X`
 * with the scale `a` and the shape `b`, the parameter order of MATLAB `ShiftedWeibullDistribution`.
 *
 * @param a - Scale > 0 (default 1)
 * @param b - Shape > 0 (default 1)
 * @param theta - Threshold, the lower end of the support (default 0)
 * @returns A {@link Distribution} object
 *
 * @example
 * ```ts
 * shiftedWeibullDist(2, 1, 1).cdf(3); // 1 - e^-1
 * ```
 */
export function shiftedWeibullDist(a: number = 1, b: number = 1, theta: number = 0): Distribution {
  const fn = 'shiftedWeibullDist';
  _noIgnoredOptions(fn, arguments, 3);
  a = _numberArg(fn, 'a', a);
  b = _numberArg(fn, 'b', b);
  theta = _numberArg(fn, 'theta', theta);
  requirePositive(fn, 'a', a);
  requirePositive(fn, 'b', b);
  return shifted(fn, weibullDist(b, a), 'theta', theta);
}

/**
 * Shifted Gompertz distribution: the larger of an exponential variable of the rate `lambda` and a
 * Gumbel variable, with the distribution function `(1 - e^(-lambda x)) exp(-xi e^(-lambda x))` on
 * `[0, Infinity)`. Wolfram: `ShiftedGompertzDistribution[lambda, xi]`.
 *
 * @param lambda - Rate > 0
 * @param xi - Shape > 0
 * @returns A {@link Distribution} object
 *
 * @example
 * ```ts
 * shiftedGompertzDist(1, 1).cdf(Math.LN2); // e^-0.5 / 2
 * ```
 */
export function shiftedGompertzDist(lambda: number, xi: number): Distribution {
  const fn = 'shiftedGompertzDist';
  _noIgnoredOptions(fn, arguments, 2);
  lambda = _numberArg(fn, 'lambda', lambda);
  xi = _numberArg(fn, 'xi', xi);
  requirePositive(fn, 'lambda', lambda);
  requirePositive(fn, 'xi', xi);
  const logcdf = (x: f64): f64 => log1mexp(x) - xi * Math.exp(-x);
  return defineContinuousFamily(
    {
      support: [0, Infinity],
      logpdf: (x) => {
        const y = Math.exp(-x);
        return -x - xi * y + Math.log1p(xi * -Math.expm1(-x));
      },
      cdf: (x) => Math.exp(logcdf(x)),
      sf: (x) => -Math.expm1(logcdf(x)),
      logcdf,
      mode: xi > 0.5 ? -Math.log((3 + xi - Math.sqrt(xi * xi + 2 * xi + 5)) / (2 * xi)) : 0,
      draw: (rng) =>
        Math.max(-Math.log(openUniform(rng)), Math.log(xi) - Math.log(-Math.log(openUniform(rng)))),
    },
    0,
    1 / lambda
  );
}

/**
 * Inverse chi-squared distribution. With one argument, the law of `1 / Y` for a chi-squared `Y`
 * with `nu` degrees of freedom; with `xi`, the scaled law of `nu xi / Y`.
 *
 * Wolfram: `InverseChiSquareDistribution[nu]` and `[nu, xi]`.
 *
 * @param nu - Degrees of freedom > 0
 * @param xi - Scale > 0 (default `1 / nu`, the unscaled law)
 * @returns A {@link Distribution} object
 *
 * @example
 * ```ts
 * inverseChiSquaredDist(6).mean; // 1 / (6 - 2)
 * ```
 */
export function inverseChiSquaredDist(nu: number, xi: number = 1 / nu): Distribution {
  const fn = 'inverseChiSquaredDist';
  _noIgnoredOptions(fn, arguments, 2);
  nu = _numberArg(fn, 'nu', nu);
  xi = _numberArg(fn, 'xi', xi);
  requirePositive(fn, 'nu', nu);
  requirePositive(fn, 'xi', xi);
  return inverseGammaDist(nu / 2, (nu * xi) / 2);
}

/**
 * Weibull (maximum) distribution: the law of `-X` for a Weibull variable `X` with the shape `c`, on
 * `(-Infinity, loc]`. SciPy: `weibull_max(c, loc, scale)`. `weibullDist` is the minimum type.
 *
 * @param c - Shape > 0
 * @param loc - Upper end of the support (default 0)
 * @param scale - Scale > 0 (default 1)
 * @returns A {@link Distribution} object
 *
 * @example
 * ```ts
 * reflectedWeibullDist(2).cdf(-1); // e^-1
 * ```
 */
export function reflectedWeibullDist(c: number, loc: number = 0, scale: number = 1): Distribution {
  const fn = 'reflectedWeibullDist';
  _noIgnoredOptions(fn, arguments, 3);
  c = _numberArg(fn, 'c', c);
  loc = _numberArg(fn, 'loc', loc);
  scale = _numberArg(fn, 'scale', scale);
  requirePositive(fn, 'c', c);
  requireFinite(fn, 'loc', loc);
  requirePositive(fn, 'scale', scale);
  return reflectedLaw(weibullDist(c, 1)).withLocScale(loc, scale);
}

/**
 * Generalized extreme value law for minima, the law of `mu - sigma Y` for the standard maximum law
 * `Y` with the shape `xi`: the survival function is `exp(-(1 - xi (x - mu) / sigma)^(-1/xi))`.
 *
 * Wolfram: `MinStableDistribution[mu, sigma, xi]`; `MaxStableDistribution[mu, sigma, xi]` is
 * `gevDist(xi, mu, sigma)`, and the parameter order here is the same.
 *
 * @param xi - Shape, as in `gevDist`
 * @param mu - Location (default 0)
 * @param sigma - Scale > 0 (default 1)
 * @returns A {@link Distribution} object
 *
 * @example
 * ```ts
 * minStableDist(0).sf(0); // e^-1
 * ```
 */
export function minStableDist(xi: number, mu: number = 0, sigma: number = 1): Distribution {
  const fn = 'minStableDist';
  _noIgnoredOptions(fn, arguments, 3);
  xi = _numberArg(fn, 'xi', xi);
  mu = _numberArg(fn, 'mu', mu);
  sigma = _numberArg(fn, 'sigma', sigma);
  requireFinite(fn, 'xi', xi);
  requireFinite(fn, 'mu', mu);
  requirePositive(fn, 'sigma', sigma);
  return reflectedLaw(gevDist(xi, 0, 1)).withLocScale(mu, sigma);
}

/**
 * Reciprocal inverse Gaussian distribution: the law of `1 / Y` for an inverse Gaussian `Y` with the
 * mean `mu` and the shape 1. SciPy: `recipinvgauss(mu, loc, scale)`.
 *
 * @param mu - Mean > 0 of the inverse Gaussian variable
 * @param loc - Location (default 0)
 * @param scale - Scale > 0 (default 1)
 * @returns A {@link Distribution} object
 *
 * @example
 * ```ts
 * reciprocalInverseGaussianDist(2).mean; // 1/2 + 1
 * ```
 */
export function reciprocalInverseGaussianDist(
  mu: number,
  loc: number = 0,
  scale: number = 1
): Distribution {
  const fn = 'reciprocalInverseGaussianDist';
  _noIgnoredOptions(fn, arguments, 3);
  mu = _numberArg(fn, 'mu', mu);
  loc = _numberArg(fn, 'loc', loc);
  scale = _numberArg(fn, 'scale', scale);
  requirePositive(fn, 'mu', mu);
  requireFinite(fn, 'loc', loc);
  requirePositive(fn, 'scale', scale);
  const base = invGaussDist(mu, 1);
  const rate = 1 / mu;
  const variance = rate + 2;
  return defineContinuousFamily(
    {
      support: [0, Infinity],
      logpdf: (x) => {
        if (x === 0) return -Infinity;
        const u = rate - x;
        return -LN_SQRT_2PI - 0.5 * Math.log(x) - (u * u) / (2 * x);
      },
      cdf: (x) => base.sf(1 / x),
      sf: (x) => base.cdf(1 / x),
      logcdf: (x) => base.logsf(1 / x),
      logsf: (x) => base.logcdf(1 / x),
      quantile: (p) => 1 / base.isf(p),
      isf: (q) => 1 / base.quantile(q),
      // Cumulants of 1/Y: that of an inverse Gaussian part plus that of a chi-squared variable.
      mean: rate + 1,
      variance,
      skewness: (3 * rate + 8) / variance ** 1.5,
      kurtosis: (15 * rate + 48) / variance ** 2,
      mode: (2 * rate * rate) / (1 + Math.sqrt(1 + 4 * rate * rate)),
      draw: (rng) => 1 / (base.sampleWith?.(rng) ?? base.quantile(openUniform(rng))),
    },
    loc,
    scale
  );
}

/**
 * Tsallis q-exponential distribution with the density `(2 - q) lambda (1 - (1 - q) lambda x)^(1/(1-q))`
 * on `[0, Infinity)`, or on `[0, 1 / (lambda (1 - q))]` for `q < 1`. `q = 1` is the exponential law.
 * Wolfram: `TsallisQExponentialDistribution[lambda, q]`. It is a generalized Pareto law.
 *
 * @param lambda - Rate > 0
 * @param q - Deformation, below 2 (default 1)
 * @returns A {@link Distribution} object
 *
 * @example
 * ```ts
 * tsallisQExponentialDist(1, 1.5).sf(2); // (1 + 1)^-1
 * ```
 */
export function tsallisQExponentialDist(lambda: number, q: number = 1): Distribution {
  const fn = 'tsallisQExponentialDist';
  _noIgnoredOptions(fn, arguments, 2);
  lambda = _numberArg(fn, 'lambda', lambda);
  q = _numberArg(fn, 'q', q);
  requirePositive(fn, 'lambda', lambda);
  requireFinite(fn, 'q', q);
  if (!(q < 2)) throw new RangeError(`${fn}: q must be below 2`);
  return generalizedParetoDist((q - 1) / (2 - q), 0, 1 / (lambda * (2 - q)));
}
