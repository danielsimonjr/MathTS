import { gammaNumber, lgammaScalar } from '@danielsimonjr/mathts-core/special';
import { type Distribution, type f64 } from '../types.js';
import { _noIgnoredOptions, _numberArg } from '../arguments.js';
import { zetaInteger } from '../family-core/moments-engine.js';
import {
  defineContinuousFamily,
  openUniform,
  requireFinite,
  requirePositive,
} from './family-helper.js';

const EULER_GAMMA = 0.5772156649015329;
/** Apery's constant, zeta(3). */
const ZETA_3 = 1.2020569031595942;
/** Skewness of the (maximum) Gumbel distribution, `12 sqrt(6) zeta(3) / pi^3`. */
const GUMBEL_SKEWNESS = (12 * Math.sqrt(6) * ZETA_3) / Math.PI ** 3;

/**
 * Create a type I *smallest* extreme value distribution (the minimum form of the Gumbel law).
 *
 * This is the MATLAB `ExtremeValueDistribution` (`evpdf`, `evcdf`) and SciPy `gumbel_l`:
 * `F(x) = 1 - exp(-exp((x - mu)/sigma))`. The maximum form is `gumbelDist`. The logarithm of a
 * Weibull(k, lambda) variate has this law with `mu = log(lambda)` and `sigma = 1/k`.
 *
 * @param mu - Location (default 0); it is the mode
 * @param sigma - Scale > 0 (default 1)
 * @returns A {@link Distribution} object
 *
 * @example
 * ```ts
 * extremeValueDist(0, 1).cdf(0); // 0.6321205588285577 (= 1 - 1/e)
 * ```
 */
export function extremeValueDist(mu: number = 0, sigma: number = 1): Distribution {
  _noIgnoredOptions('extremeValueDist', arguments, 2);
  mu = _numberArg('extremeValueDist', 'mu', mu);
  sigma = _numberArg('extremeValueDist', 'sigma', sigma);
  requireFinite('extremeValueDist', 'mu', mu);
  requirePositive('extremeValueDist', 'sigma', sigma);
  return defineContinuousFamily(
    {
      support: [-Infinity, Infinity],
      logpdf: (z) => z - Math.exp(z),
      cdf: (z) => -Math.expm1(-Math.exp(z)),
      sf: (z) => Math.exp(-Math.exp(z)),
      logsf: (z) => -Math.exp(z),
      hazard: (z) => Math.exp(z),
      quantile: (p) => Math.log(-Math.log1p(-p)),
      isf: (q) => Math.log(-Math.log(q)),
      mean: -EULER_GAMMA,
      variance: Math.PI ** 2 / 6,
      skewness: -GUMBEL_SKEWNESS,
      kurtosis: 12 / 5,
      mode: 0,
      entropy: () => 1 + EULER_GAMMA,
      mgf: (t) => (t > -1 ? gammaNumber(1 + t) : Infinity),
      draw: (rng) => Math.log(-Math.log(openUniform(rng))),
    },
    mu,
    sigma
  );
}

/** `log(Gamma(1 - n x) / Gamma(1 - x)^n)`, without cancellation for a small `x`. */
function gevLogMomentRatio(n: number, x: f64): f64 {
  if (Math.abs(n * x) > 0.4) return lgammaScalar(1 - n * x) - n * lgammaScalar(1 - x);
  // log Gamma(1 - x) = gamma x + sum_{k >= 2} zeta(k) x^k / k, and the linear terms cancel.
  let sum = 0;
  for (let k = 2; k < 60; k++) {
    const term = (zetaInteger(k) * ((n * x) ** k - n * x ** k)) / k;
    sum += term;
    if (Math.abs(term) < 1e-18 * Math.abs(sum)) break;
  }
  return sum;
}

/** Mean, variance and shape of the standard GEV law; `undefined` asks for quadrature. */
function gevMoments(xi: f64): {
  mean: f64;
  variance: f64;
  skewness: f64;
  kurtosis: f64 | undefined;
} {
  if (xi === 0) {
    return {
      mean: EULER_GAMMA,
      variance: Math.PI ** 2 / 6,
      skewness: GUMBEL_SKEWNESS,
      kurtosis: 12 / 5,
    };
  }
  const mean = xi < 1 ? Math.expm1(lgammaScalar(1 - xi)) / xi : Infinity;
  if (xi >= 0.5) return { mean, variance: Infinity, skewness: NaN, kurtosis: NaN };
  const g1 = Math.exp(lgammaScalar(1 - xi));
  const r2 = Math.expm1(gevLogMomentRatio(2, xi));
  const variance = (g1 / xi) ** 2 * r2;
  if (xi >= 1 / 3) return { mean, variance, skewness: NaN, kurtosis: NaN };
  const r3 = Math.expm1(gevLogMomentRatio(3, xi));
  const skewness = (Math.sign(xi) * (r3 - 3 * r2)) / r2 ** 1.5;
  if (xi >= 0.25) return { mean, variance, skewness, kurtosis: NaN };
  // The fourth-order combination cancels like 1/xi^2: use quadrature close to the Gumbel limit.
  if (Math.abs(xi) < 0.01) return { mean, variance, skewness, kurtosis: undefined };
  const r4 = Math.expm1(gevLogMomentRatio(4, xi));
  return { mean, variance, skewness, kurtosis: (r4 - 4 * r3 + 6 * r2) / (r2 * r2) - 3 };
}

/**
 * Create a generalized extreme value (GEV) distribution.
 *
 * The parameters are those of `gevPDF`/`gevCDF`: with `z = (x - mu)/sigma`,
 * `F(x) = exp(-(1 + xi z)^(-1/xi))` where `1 + xi z > 0`. MATLAB `gevcdf(x, k, sigma, mu)` has
 * `k = xi`; SciPy `genextreme(c)` has `c = -xi`. `xi = 0` is the Gumbel limit.
 *
 * @param xi - Shape (any finite number)
 * @param mu - Location (default 0)
 * @param sigma - Scale > 0 (default 1)
 * @returns A {@link Distribution} object
 *
 * @example
 * ```ts
 * gevDist(0.5).cdf(1); // 0.641180388429955
 * ```
 */
export function gevDist(xi: number, mu: number = 0, sigma: number = 1): Distribution {
  _noIgnoredOptions('gevDist', arguments, 3);
  xi = _numberArg('gevDist', 'xi', xi);
  mu = _numberArg('gevDist', 'mu', mu);
  sigma = _numberArg('gevDist', 'sigma', sigma);
  requireFinite('gevDist', 'xi', xi);
  requireFinite('gevDist', 'mu', mu);
  requirePositive('gevDist', 'sigma', sigma);
  // `y = -log F`; its logarithm is -log1p(xi z)/xi.
  const logY = (z: f64): f64 => (xi === 0 ? -z : -Math.log1p(xi * z) / xi);
  const fromLogY = (ly: f64): f64 => (xi === 0 ? -ly : Math.expm1(-xi * ly) / xi);
  return defineContinuousFamily(
    {
      support: [xi > 0 ? -1 / xi : -Infinity, xi < 0 ? -1 / xi : Infinity],
      logpdf: (z) => {
        const ly = logY(z);
        if (ly === Infinity) return -Infinity;
        if (ly === -Infinity) return xi > -1 ? -Infinity : xi === -1 ? 0 : Infinity;
        return (1 + xi) * ly - Math.exp(ly);
      },
      cdf: (z) => Math.exp(-Math.exp(logY(z))),
      sf: (z) => -Math.expm1(-Math.exp(logY(z))),
      logcdf: (z) => -Math.exp(logY(z)),
      quantile: (p) => fromLogY(Math.log(-Math.log(p))),
      isf: (q) => fromLogY(Math.log(-Math.log1p(-q))),
      ...gevMoments(xi),
      mode: xi === 0 ? 0 : xi > -1 ? Math.expm1(-xi * Math.log1p(xi)) / xi : -1 / xi,
      entropy: () => 1 + EULER_GAMMA * (1 + xi),
      draw: (rng) => fromLogY(Math.log(-Math.log(openUniform(rng)))),
    },
    mu,
    sigma
  );
}

/**
 * Quantile of the generalized extreme value distribution, the inverse of `gevCDF`:
 * `mu + sigma ((-ln p)^(-xi) - 1)/xi`, with the Gumbel limit at `xi = 0`.
 *
 * @param p - Probability in `[0, 1]` (`NaN` outside)
 * @param xi - Shape
 * @param mu - Location (default 0)
 * @param sigma - Scale > 0 (default 1)
 * @returns The quantile
 *
 * @example
 * ```ts
 * gevQuantile(Math.exp(-1), 0.5, 3); // 3
 * ```
 */
export function gevQuantile(p: number, xi: number, mu: number = 0, sigma: number = 1): number {
  const level = _numberArg('gevQuantile', 'p', p);
  if (Number.isNaN(xi) || Number.isNaN(mu) || Number.isNaN(sigma)) return NaN;
  return level >= 0 && level <= 1 ? gevDist(xi, mu, sigma).quantile(level) : NaN;
}

/**
 * Create a generalized Pareto distribution of exceedances over a threshold.
 *
 * With `z = (x - mu)/sigma >= 0`, `F(x) = 1 - (1 + xi z)^(-1/xi)`. The parameter order is that of
 * `gevDist`: MATLAB writes `gpcdf(x, k, sigma, theta)` with `k = xi` and `theta = mu`, and SciPy
 * `genpareto(c)` has `c = xi`. `xi = 0` is the exponential law; `xi < 0` has the upper end point
 * `mu - sigma/xi`.
 *
 * @param xi - Shape (any finite number)
 * @param mu - Threshold (default 0)
 * @param sigma - Scale > 0 (default 1)
 * @returns A {@link Distribution} object
 *
 * @example
 * ```ts
 * generalizedParetoDist(0.5).cdf(2); // 0.75
 * ```
 */
export function generalizedParetoDist(xi: number, mu: number = 0, sigma: number = 1): Distribution {
  _noIgnoredOptions('generalizedParetoDist', arguments, 3);
  xi = _numberArg('generalizedParetoDist', 'xi', xi);
  mu = _numberArg('generalizedParetoDist', 'mu', mu);
  sigma = _numberArg('generalizedParetoDist', 'sigma', sigma);
  requireFinite('generalizedParetoDist', 'xi', xi);
  requireFinite('generalizedParetoDist', 'mu', mu);
  requirePositive('generalizedParetoDist', 'sigma', sigma);
  const cumulativeHazard = (z: f64): f64 => (xi === 0 ? z : Math.log1p(xi * z) / xi);
  const fromHazard = (h: f64): f64 => (xi === 0 ? h : Math.expm1(xi * h) / xi);
  const upper = xi < 0 ? -1 / xi : Infinity;
  return defineContinuousFamily(
    {
      support: [0, upper],
      logpdf: (z) => {
        if (z === upper) return xi > -1 ? -Infinity : xi === -1 ? 0 : Infinity;
        return -(1 + xi) * cumulativeHazard(z);
      },
      cdf: (z) => -Math.expm1(-cumulativeHazard(z)),
      sf: (z) => Math.exp(-cumulativeHazard(z)),
      logsf: (z) => -cumulativeHazard(z),
      quantile: (p) => fromHazard(-Math.log1p(-p)),
      isf: (q) => fromHazard(-Math.log(q)),
      mean: xi < 1 ? 1 / (1 - xi) : Infinity,
      variance: xi < 0.5 ? 1 / ((1 - xi) ** 2 * (1 - 2 * xi)) : Infinity,
      skewness: xi < 1 / 3 ? (2 * (1 + xi) * Math.sqrt(1 - 2 * xi)) / (1 - 3 * xi) : NaN,
      kurtosis:
        xi < 0.25
          ? (3 * (1 - 2 * xi) * (2 * xi * xi + xi + 3)) / ((1 - 3 * xi) * (1 - 4 * xi)) - 3
          : NaN,
      mode: xi < -1 ? upper : 0,
      entropy: () => 1 + xi,
      draw: (rng) => fromHazard(-Math.log(openUniform(rng))),
    },
    mu,
    sigma
  );
}
