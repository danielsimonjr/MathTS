import { erfNumber } from '@danielsimonjr/mathts-core/special';
import { type Distribution, type f64 } from '../types.js';
import { _noIgnoredOptions, _numberArg } from '../arguments.js';
import { normalIsfStd, normalLogSfStd, normalSfStd } from '../family-core/tail-math.js';
import { erfinv } from '../../probability-laws/erfinv-erfcx-dawson.js';
import { normalSampleRng } from '../../probability-laws/gamma-sample.js';
import {
  defineContinuousFamily,
  openUniform,
  requireFinite,
  requirePositive,
} from './family-helper.js';

const SQRT_2_OVER_PI = Math.sqrt(2 / Math.PI);

/** Standard Cauchy quantile, accurate in both tails and at the centre. */
function standardCauchyQuantile(p: f64): f64 {
  if (p < 0.25) return -1 / Math.tan(Math.PI * p);
  if (p > 0.75) return 1 / Math.tan(Math.PI * (1 - p));
  return Math.tan(Math.PI * (p - 0.5));
}

/**
 * Create a Cauchy (Lorentz) distribution. Its mean, variance, skewness and kurtosis do not exist
 * and are `NaN`.
 *
 * SciPy: `cauchy(loc=x0, scale=gamma)`; Wolfram: `CauchyDistribution[x0, gamma]`.
 *
 * @param x0 - Location (default 0); it is the median and the mode
 * @param gamma - Scale > 0 (default 1), the half width at half maximum
 * @returns A {@link Distribution} object
 *
 * @example
 * ```ts
 * cauchyDist(0, 1).quantile(0.75); // 1
 * ```
 */
export function cauchyDist(x0: number = 0, gamma: number = 1): Distribution {
  _noIgnoredOptions('cauchyDist', arguments, 2);
  x0 = _numberArg('cauchyDist', 'x0', x0);
  gamma = _numberArg('cauchyDist', 'gamma', gamma);
  requireFinite('cauchyDist', 'x0', x0);
  requirePositive('cauchyDist', 'gamma', gamma);
  return defineContinuousFamily(
    {
      support: [-Infinity, Infinity],
      pdf: (z) => 1 / (Math.PI * (1 + z * z)),
      logpdf: (z) =>
        -Math.log(Math.PI) - (Math.abs(z) > 1e8 ? 2 * Math.log(Math.abs(z)) : Math.log1p(z * z)),
      cdf: (z) => Math.atan2(1, -z) / Math.PI,
      sf: (z) => Math.atan2(1, z) / Math.PI,
      quantile: standardCauchyQuantile,
      isf: (q) => -standardCauchyQuantile(q),
      mean: NaN,
      variance: NaN,
      skewness: NaN,
      kurtosis: NaN,
      mode: 0,
      median: () => 0,
      entropy: () => Math.log(4 * Math.PI),
      rawMoment: () => NaN,
      draw: (rng) => standardCauchyQuantile(openUniform(rng)),
    },
    x0,
    gamma
  );
}

/**
 * Create a half-normal distribution: the law of `mu + sigma |Z|` for a standard normal `Z`.
 *
 * SciPy: `halfnorm(loc=mu, scale=sigma)`. MATLAB `HalfNormalDistribution` has the parameters `mu`
 * and `sigma`. Wolfram `HalfNormalDistribution[theta]` has `theta = sqrt(pi/2)/sigma`.
 *
 * @param sigma - Scale > 0 (default 1)
 * @param mu - Location, the lower end of the support (default 0)
 * @returns A {@link Distribution} object
 *
 * @example
 * ```ts
 * halfNormalDist(1).mean; // 0.7978845608028654
 * ```
 */
export function halfNormalDist(sigma: number = 1, mu: number = 0): Distribution {
  _noIgnoredOptions('halfNormalDist', arguments, 2);
  sigma = _numberArg('halfNormalDist', 'sigma', sigma);
  mu = _numberArg('halfNormalDist', 'mu', mu);
  requirePositive('halfNormalDist', 'sigma', sigma);
  requireFinite('halfNormalDist', 'mu', mu);
  const variance = 1 - 2 / Math.PI;
  return defineContinuousFamily(
    {
      support: [0, Infinity],
      pdf: (z) => SQRT_2_OVER_PI * Math.exp(-0.5 * z * z),
      logpdf: (z) => Math.log(SQRT_2_OVER_PI) - 0.5 * z * z,
      cdf: (z) => erfNumber(z / Math.SQRT2),
      sf: (z) => 2 * normalSfStd(z),
      logsf: (z) => Math.LN2 + normalLogSfStd(z),
      quantile: (p) => (p < 0.5 ? Math.SQRT2 * erfinv(p) : normalIsfStd((1 - p) / 2)),
      isf: (q) => (q > 0.5 ? Math.SQRT2 * erfinv(1 - q) : normalIsfStd(q / 2)),
      mean: SQRT_2_OVER_PI,
      variance,
      skewness: (SQRT_2_OVER_PI * (4 / Math.PI - 1)) / variance ** 1.5,
      kurtosis: (8 * (Math.PI - 3)) / (Math.PI - 2) ** 2,
      mode: 0,
      entropy: () => 0.5 * Math.log(Math.PI / 2) + 0.5,
      draw: (rng) => Math.abs(normalSampleRng(rng)),
    },
    mu,
    sigma
  );
}
