import { type FittedDistribution, type ParamciOptions } from '../named-distributions/fitdist.js';
import { isDistribution } from '../named-distributions/is-distribution.js';

/**
 * Confidence limits `[lower[], upper[]]` of the parameters of a fitted distribution (MATLAB
 * `paramci`).
 *
 * The kind of the limits (`type`) is:
 * - `'exact'`: from the law of the estimate. The normal, lognormal, half-normal, Poisson and
 *   binomial families have them for complete data, the exponential and Rayleigh families always.
 * - `'wald'`: the estimate and a multiple of its standard error, from the observed information.
 *   `logFlag` selects the log scale for each parameter.
 * - `'lr'`: the values at which the profile log-likelihood is `chi2inv(1 - alpha, 1) / 2` below its
 *   maximum. A limit is at the end of the parameter space when the likelihood never falls so far.
 *
 * The default is `'exact'` where the family has it, and `'wald'` otherwise.
 *
 * @param pd - Result of `fitdist`
 * @param options - `alpha` (default 0.05), `type`, `parameter`, `logFlag`
 * @returns The lower and the upper limits, in the order of the selected parameters
 *
 * @example
 * ```ts
 * const pd = fitdist([1, 2, 3, 4, 5], 'Normal');
 * paramci(pd); // [[1.0367..., 0.9473...], [4.9632..., 4.5434...]]
 * paramci(pd, { parameter: 'mu', type: 'lr' }); // [[1.4794...], [4.5205...]]
 * ```
 */
export function paramci(
  pd: FittedDistribution,
  options: ParamciOptions = {}
): [number[], number[]] {
  if (!isDistribution(pd) || !('paramci' in pd) || typeof pd.paramci !== 'function') {
    throw new TypeError('paramci: the first argument must be a result of fitdist');
  }
  return pd.paramci(options);
}
