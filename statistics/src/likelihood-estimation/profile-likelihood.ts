import { isDistribution } from '../named-distributions/is-distribution.js';
import { finiteSample } from '../families/parametric-families/data-families.js';
import { type Distribution } from '../families/types.js';
import { profileMinimizer } from './likelihood-ratio-limits.js';
import { findFamily } from '../named-distributions/by-name.js';
import { type FittedDistribution } from '../named-distributions/fitdist.js';
import { minimizeLikelihood } from '../named-distributions/maximum-likelihood.js';
import { familyObjective, parameterScale } from './custom-likelihood.js';

/**
 * Negative log-likelihood (MATLAB `negloglik`): of a fitted distribution at its own data, or of
 * any distribution at the given data.
 *
 * @param pd - Result of `fitdist`, or a distribution object together with `data`
 * @param data - Observations; by default those of the fit
 *
 * @example
 * ```ts
 * negloglik(normalDist(0, 1), [0]); // 0.9189385332046728
 * negloglik(fitdist([1, 2, 3, 4, 5], 'Normal')); // 8.8854...
 * ```
 */
export function negloglik(pd: Distribution | FittedDistribution, data?: ArrayLike<number>): number {
  const fn = 'negloglik';
  if (!isDistribution(pd)) {
    throw new TypeError(`${fn}: the first argument must be a distribution object`);
  }
  if (data === undefined) {
    if ('negloglik' in pd) return pd.negloglik();
    throw new TypeError(`${fn}: a distribution that was not fitted needs data`);
  }
  return -finiteSample(fn, data).reduce((s, x) => s + pd.logpdf(x), 0);
}

/** Result of {@link proflik}. */
export interface ProfileLikelihood {
  /** Maximum of the log-likelihood for each value of the parameter. */
  ll: number[];
  /** Values of the parameter. */
  param: number[];
  /** All parameters at each maximum, as rows. */
  parameters: number[][];
}

/**
 * Profile likelihood of one parameter of a fitted distribution (MATLAB `proflik`): the
 * log-likelihood at fixed values of the parameter, maximized over the others.
 *
 * @param pd - Result of `fitdist`
 * @param parameter - Name or 0-based index of the parameter (MATLAB counts from 1)
 * @param setparam - Values of the parameter; by default 21 that cover its 99 % confidence interval
 * @returns The profile
 *
 * @example
 * ```ts
 * proflik(fitdist([1, 2, 3, 4, 5], 'Normal'), 'mu', [2, 3, 4]).ll; // largest at mu = 3
 * ```
 */
export function proflik(
  pd: FittedDistribution,
  parameter: number | string,
  setparam?: number | ArrayLike<number>
): ProfileLikelihood {
  const fn = 'proflik';
  if (!isDistribution(pd) || !('parameterValues' in pd) || pd.parameterValues.length === 0) {
    throw new TypeError(`${fn}: the first argument must be a parametric result of fitdist`);
  }
  const index = typeof parameter === 'string' ? pd.parameterNames.indexOf(parameter) : parameter;
  if (typeof index !== 'number') {
    throw new TypeError(`${fn}: the parameter must be a name or an index`);
  }
  if (!Number.isInteger(index) || index < 0 || index >= pd.parameterValues.length) {
    throw new RangeError(
      `${fn}: unknown parameter ${JSON.stringify(parameter)} (${pd.parameterNames.join(', ')})`
    );
  }
  if (pd.parameterIsFixed[index]) {
    throw new RangeError(`${fn}: ${pd.parameterNames[index]} was fixed in the fit`);
  }
  let values: number[];
  if (setparam === undefined) {
    const [low, high] = pd.paramci({ alpha: 0.01 });
    if (!Number.isFinite(high[index] - low[index])) {
      throw new RangeError(`${fn}: the parameter has no finite interval; give setparam`);
    }
    values = Array.from(
      { length: 21 },
      (_, i) => low[index] + ((high[index] - low[index]) * i) / 20
    );
  } else {
    values = finiteSample(fn, typeof setparam === 'number' ? [setparam] : setparam, 'setparam');
  }

  const family = findFamily(fn, pd.distributionName);
  const { data, censored, frequency } = pd.inputData;
  const objective = familyObjective(family, { x: data, censored, frequency });
  const free = family.parameters
    .map((_, i) => i)
    .filter((i) => i !== index && !pd.parameterIsFixed[i]);
  const scales = free.map((i) => parameterScale(family.parameters[i]));
  const estimate = pd.parameterValues;
  const result = values.map(() => ({ ll: NaN, parameters: estimate.slice() }));
  const visit = (order: number[]): void => {
    // Go away from the estimate, so that each maximum starts the next search.
    const at = profileMinimizer({
      estimate,
      index,
      covariance: pd.parameterCovariance,
      nll: objective,
      minimize: (from) => {
        if (free.length === 0) return from.slice();
        const full = (part: readonly number[]): number[] => {
          const p = from.slice();
          free.forEach((j, k) => (p[j] = part[k]));
          return p;
        };
        const start = free.map((j) => from[j]);
        return full(minimizeLikelihood((part) => objective(full(part)), start, scales));
      },
    });
    for (const i of order) {
      const found = at(values[i]);
      const parameters = found ?? estimate.map((v, j) => (j === index ? values[i] : v));
      result[i] = { ll: found ? -objective(found) : -Infinity, parameters };
    }
  };
  const order = values.map((_, i) => i).sort((i, j) => values[i] - values[j]);
  visit(order.filter((i) => values[i] >= estimate[index]));
  visit(order.filter((i) => values[i] < estimate[index]).reverse());
  return {
    ll: result.map((r) => r.ll),
    param: values,
    parameters: result.map((r) => r.parameters),
  };
}
