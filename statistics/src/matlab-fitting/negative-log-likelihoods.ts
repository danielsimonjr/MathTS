/**
 * The MATLAB likelihood functions (`normlike`, `gamlike`, `gevlike`, ...): the negative
 * log-likelihood of data at given parameters, with the inverse of the observed information. The
 * derivatives are exact, not finite differences. `negloglik` and `mlecov` do this for distribution
 * objects and for user models.
 *
 * Each returns `[nlogL, avar]`. At the maximum likelihood estimates `avar` is the asymptotic
 * covariance matrix of the estimates.
 *
 * @packageDocumentation
 */
import { assertOptions, finiteSample } from '../families/parametric-families/data-families.js';
import {
  betaTerms,
  FAMILY_LIKELIHOODS,
  type LikelihoodForm,
} from '../likelihood-estimation/family-likelihoods.js';
import { evaluateObjective, hessianRows } from '../likelihood-estimation/newton-likelihood.js';
import { constantJet, parameterJet } from '../likelihood-estimation/parameter-jets.js';
import { type FitData } from '../likelihood-estimation/start-values.js';
import { readSample, type FitdistOptions } from '../named-distributions/fitdist.js';

/** Options of the likelihood functions. */
export type LikelihoodOptions = Pick<FitdistOptions, 'censoring' | 'frequency'>;

/** Negative log-likelihood and the inverse of the observed information matrix. */
export type LikelihoodValue = [nlogL: number, avar: number[][]];

const nanMatrix = (d: number): number[][] =>
  Array.from({ length: d }, () => new Array<number>(d).fill(NaN));

/** Inverse of a symmetric matrix of order 1 to 3, definite or not; NaN when it is singular. */
function symmetricInverse(a: readonly (readonly number[])[]): number[][] {
  const d = a.length;
  const s = a.map((row, i) => 1 / Math.sqrt(Math.abs(row[i]) || 1));
  // Cofactors of the matrix with a unit diagonal.
  const m = a.map((row, i) => row.map((v, j) => v * s[i] * s[j]));
  const cofactor = (i: number, j: number): number => {
    if (d === 1) return 1;
    const minor = m.filter((_, p) => p !== i).map((row) => row.filter((_, q) => q !== j));
    const value = d === 2 ? minor[0][0] : minor[0][0] * minor[1][1] - minor[0][1] * minor[1][0];
    return (i + j) % 2 === 0 ? value : -value;
  };
  const det = m[0].reduce((acc, v, j) => acc + v * cofactor(0, j), 0);
  if (!Number.isFinite(det) || det === 0) return nanMatrix(d);
  return m.map((_, i) => m.map((__, j) => (cofactor(j, i) / det) * s[i] * s[j]));
}

/** Covariance of beta estimates from the sum of the outer products of the scores, as MATLAB has. */
export function betaScoreCovariance(sample: FitData, params: readonly number[]): number[][] {
  const p = params.map((v, i) => parameterJet(v, i, 2));
  const sum = [
    [0, 0],
    [0, 0],
  ];
  sample.x.forEach((x, i) => {
    const { g } = betaTerms(x, p);
    sum.forEach((row, a) => row.forEach((_, b) => (row[b] += sample.freq[i] * g[a] * g[b])));
  });
  return symmetricInverse(sum);
}

/** How one likelihood function reads its arguments. */
interface LikelihoodRule {
  form: LikelihoodForm;
  /** Whether each parameter must be positive. */
  positive: readonly boolean[];
  /** Whether an observation can be in the support for some parameters. */
  accepts?: (x: number) => boolean;
}

function readParameters(fn: string, params: unknown, count: number): number[] {
  const values = finiteSample(fn, params, 'params');
  if (values.length !== count) throw new RangeError(`${fn}: params must have ${count} entries`);
  return values;
}

function likelihood(
  fn: string,
  { form, positive, accepts }: LikelihoodRule,
  params: unknown,
  data: ArrayLike<number>,
  options: LikelihoodOptions,
  keys: readonly (keyof LikelihoodOptions)[] = ['censoring', 'frequency']
): LikelihoodValue {
  assertOptions(fn, options, keys);
  const values = readParameters(fn, params, positive.length);
  const sample = readSample(fn, data, options);
  if (values.some((v, i) => positive[i] && !(v > 0))) return [NaN, nanMatrix(values.length)];
  if (accepts && !sample.x.every(accepts)) return [NaN, nanMatrix(values.length)];
  const jet = evaluateObjective((p) => form(sample, p), values);
  return [jet.v, jet.v < Infinity ? symmetricInverse(hessianRows(jet)) : nanMatrix(values.length)];
}

const isPositive = (x: number): boolean => x > 0;

/**
 * Negative log-likelihood of the normal law (MATLAB `normlike`): `normlike([mu, sigma], data)`.
 *
 * @param params - `[mu, sigma]`; `sigma <= 0` gives NaN
 * @param data - Finite observations
 * @param options - `censoring` (1 for a right-censored value) and `frequency`
 *
 * @example
 * ```ts
 * normlike([0, 1], [0])[0]; // 0.9189385332046727
 * ```
 */
export function normlike(
  params: ArrayLike<number>,
  data: ArrayLike<number>,
  options: LikelihoodOptions = {}
): LikelihoodValue {
  const rule = { form: FAMILY_LIKELIHOODS.Normal, positive: [false, true] };
  return likelihood('normlike', rule, params, data, options);
}

/**
 * Negative log-likelihood of the lognormal law (MATLAB `lognlike`): `lognlike([mu, sigma], data)`,
 * where `mu` and `sigma` are those of the logarithms.
 *
 * @param params - `[mu, sigma]`; `sigma <= 0` gives NaN
 * @param data - Observations; one that is not positive gives NaN
 * @param options - `censoring` and `frequency`
 *
 * @example
 * ```ts
 * lognlike([0, 1], [1])[0]; // 0.9189385332046727
 * ```
 */
export function lognlike(
  params: ArrayLike<number>,
  data: ArrayLike<number>,
  options: LikelihoodOptions = {}
): LikelihoodValue {
  const rule = {
    form: FAMILY_LIKELIHOODS.Lognormal,
    positive: [false, true],
    accepts: isPositive,
  };
  return likelihood('lognlike', rule, params, data, options);
}

/**
 * Negative log-likelihood of the exponential law (MATLAB `explike`): `explike(mu, data)`, where
 * `mu` is the mean. The second result is a number.
 *
 * @param mu - Mean; `mu <= 0` gives NaN
 * @param data - Observations; a negative one gives NaN
 * @param options - `censoring` and `frequency`
 *
 * @example
 * ```ts
 * explike(2, [1, 2, 3])[0]; // 5.079441541679836
 * ```
 */
export function explike(
  mu: number,
  data: ArrayLike<number>,
  options: LikelihoodOptions = {}
): [nlogL: number, avar: number] {
  const fn = 'explike';
  if (typeof mu !== 'number') throw new TypeError(`${fn}: mu must be a number`);
  const rule = {
    form: FAMILY_LIKELIHOODS.Exponential,
    positive: [true],
    accepts: (x: number) => x >= 0,
  };
  const [value, avar] = likelihood(fn, rule, [mu], data, options);
  return [value, avar[0][0]];
}

/**
 * Negative log-likelihood of the gamma law (MATLAB `gamlike`): `gamlike([a, b], data)` with the
 * shape `a` and the *scale* `b`.
 *
 * @param params - `[a, b]`; a value that is not positive gives NaN
 * @param data - Observations; one that is not positive gives NaN
 * @param options - `censoring` and `frequency`
 *
 * @example
 * ```ts
 * gamlike([1, 2], [1, 2, 3])[0]; // 5.079441541679836
 * ```
 */
export function gamlike(
  params: ArrayLike<number>,
  data: ArrayLike<number>,
  options: LikelihoodOptions = {}
): LikelihoodValue {
  const rule = { form: FAMILY_LIKELIHOODS.Gamma, positive: [true, true], accepts: isPositive };
  return likelihood('gamlike', rule, params, data, options);
}

/**
 * Negative log-likelihood of the Weibull law (MATLAB `wbllike`): `wbllike([a, b], data)` with the
 * *scale* `a` and the shape `b`.
 *
 * @param params - `[a, b]`; a value that is not positive gives NaN
 * @param data - Observations; one that is not positive gives NaN
 * @param options - `censoring` and `frequency`
 *
 * @example
 * ```ts
 * wbllike([2, 1], [1, 2, 3])[0]; // 5.079441541679836
 * ```
 */
export function wbllike(
  params: ArrayLike<number>,
  data: ArrayLike<number>,
  options: LikelihoodOptions = {}
): LikelihoodValue {
  const rule = { form: FAMILY_LIKELIHOODS.Weibull, positive: [true, true], accepts: isPositive };
  return likelihood('wbllike', rule, params, data, options);
}

/**
 * Negative log-likelihood of the extreme value law of minima (MATLAB `evlike`):
 * `evlike([mu, sigma], data)`.
 *
 * @param params - `[mu, sigma]`; `sigma <= 0` gives NaN
 * @param data - Finite observations
 * @param options - `censoring` and `frequency`
 *
 * @example
 * ```ts
 * evlike([0, 1], [0])[0]; // 1
 * ```
 */
export function evlike(
  params: ArrayLike<number>,
  data: ArrayLike<number>,
  options: LikelihoodOptions = {}
): LikelihoodValue {
  const rule = { form: FAMILY_LIKELIHOODS.ExtremeValue, positive: [false, true] };
  return likelihood('evlike', rule, params, data, options);
}

/**
 * Negative log-likelihood of the generalized extreme value law (MATLAB `gevlike`):
 * `gevlike([k, sigma, mu], data)`. SciPy has the shape `c = -k`.
 *
 * @param params - `[k, sigma, mu]`; `sigma <= 0` gives NaN
 * @param data - Finite observations; one outside of the support for `params` gives `Infinity`
 * @param options - `censoring` and `frequency`
 *
 * @example
 * ```ts
 * gevlike([0, 1, 0], [0])[0]; // 1
 * ```
 */
export function gevlike(
  params: ArrayLike<number>,
  data: ArrayLike<number>,
  options: LikelihoodOptions = {}
): LikelihoodValue {
  const rule = {
    form: FAMILY_LIKELIHOODS.GeneralizedExtremeValue,
    positive: [false, true, false],
  };
  return likelihood('gevlike', rule, params, data, options);
}

/**
 * Negative log-likelihood of the generalized Pareto law with the threshold 0 (MATLAB `gplike`):
 * `gplike([k, sigma], data)`.
 *
 * @param params - `[k, sigma]`; `sigma <= 0` gives NaN
 * @param data - Finite observations; one outside of the support for `params` gives `Infinity`
 * @param options - `censoring` and `frequency`
 *
 * @example
 * ```ts
 * gplike([0, 2], [1, 2, 3])[0]; // 5.079441541679836
 * ```
 */
export function gplike(
  params: ArrayLike<number>,
  data: ArrayLike<number>,
  options: LikelihoodOptions = {}
): LikelihoodValue {
  const rule: LikelihoodRule = {
    form: (sample, [k, sigma]) =>
      FAMILY_LIKELIHOODS.GeneralizedPareto(sample, [k, sigma, constantJet(0, 2)]),
    positive: [false, true],
  };
  return likelihood('gplike', rule, params, data, options);
}

/**
 * Negative log-likelihood of the beta law (MATLAB `betalike`): `betalike([a, b], data)`.
 *
 * As in MATLAB, `avar` is the inverse of the sum of the outer products of the scores, not of the
 * observed information, and the observations 0 and 1 count as observations below `sqrt(realmin)`
 * and above `1 - eps / 2`. `mlecov` gives the inverse of the observed information.
 *
 * @param params - `[a, b]`; a value that is not positive gives NaN
 * @param data - Observations; one outside of [0, 1] gives NaN
 * @param options - `frequency`
 *
 * @example
 * ```ts
 * betalike([2, 1], [0.25, 0.5])[0]; // 0.6931...
 * ```
 */
export function betalike(
  params: ArrayLike<number>,
  data: ArrayLike<number>,
  options: Pick<LikelihoodOptions, 'frequency'> = {}
): LikelihoodValue {
  const fn = 'betalike';
  const rule = {
    form: FAMILY_LIKELIHOODS.Beta,
    positive: [true, true],
    accepts: (x: number) => x >= 0 && x <= 1,
  };
  const [value] = likelihood(fn, rule, params, data, options, ['frequency']);
  if (Number.isNaN(value)) return [NaN, nanMatrix(2)];
  return [value, betaScoreCovariance(readSample(fn, data, options), Array.from(params))];
}
