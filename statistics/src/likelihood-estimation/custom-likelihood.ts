import { assertOptions, finiteSample } from '../families/parametric-families/data-families.js';
import { normalIsfStd } from '../families/family-core/tail-math.js';
import { type Distribution } from '../families/types.js';
import { findFamily } from '../named-distributions/by-name.js';
import {
  parametersAreValid,
  type FamilyParameter,
  type NamedFamily,
} from '../named-distributions/family-definition.js';
import { fitdist, type FittedDistribution } from '../named-distributions/fitdist.js';
import {
  invertPositiveDefinite,
  minimizeLikelihood,
  numericHessian,
  type FitScale,
} from '../named-distributions/maximum-likelihood.js';

/** Function of one observation and the parameters. */
export type ParametricFunction = (x: number, ...params: number[]) => number;

/** The model of a likelihood: give one of `pdf`, `logpdf` and `nloglf`. */
export interface LikelihoodModel {
  /** Density (or mass) of one observation. */
  pdf?: ParametricFunction;
  /** Log density of one observation. */
  logpdf?: ParametricFunction;
  /** Distribution function; needed for censored or truncated data. */
  cdf?: ParametricFunction;
  /** Negative log-likelihood of the whole sample. */
  nloglf?: (params: number[], data: number[], censored: boolean[], frequency: number[]) => number;
  /** 1 (or `true`) for a right-censored observation. */
  censoring?: ArrayLike<number | boolean>;
  /** Non-negative count of each observation (default: 1 each). */
  frequency?: ArrayLike<number>;
}

/** Options of {@link mle}. */
export interface MleOptions extends LikelihoodModel {
  /** Family name, when no function is given (default `'Normal'`). */
  distribution?: string;
  /** Start values; needed with `pdf`, `logpdf` and `nloglf`. */
  start?: number | ArrayLike<number>;
  /** Lower bound of each parameter, or one for all (default `-Infinity`). */
  lowerBound?: number | ArrayLike<number>;
  /** Upper bound of each parameter, or one for all (default `Infinity`). */
  upperBound?: number | ArrayLike<number>;
  /** Interval outside of which the data were not observed: the density is divided by its mass. */
  truncationBounds?: readonly [number, number];
  /** Significance level of the confidence limits (default 0.05). */
  alpha?: number;
  /** Known number of trials of a `'Binomial'` fit. */
  ntrials?: number;
  /** Known threshold of a `'GeneralizedPareto'` fit. */
  theta?: number;
  /** Known location of a `'HalfNormal'` fit. */
  mu?: number;
}

/** Result of {@link mle}. */
export interface MleResult {
  /** Estimates. */
  phat: number[];
  /** Lower and upper confidence limits of the estimates. */
  pci: [number[], number[]];
  /** Covariance of the estimates, from the observed information. */
  parameterCovariance: number[][];
  /** Negative log-likelihood at the estimates. */
  negativeLogLikelihood: number;
  /** The fitted distribution, for a named family. */
  distribution?: Distribution;
}

/** The sample with its flags and counts. */
interface Observations {
  x: number[];
  censored: boolean[];
  frequency: number[];
}

function readObservations(fn: string, data: unknown, model: LikelihoodModel): Observations {
  const x = finiteSample(fn, data);
  const censored = model.censoring
    ? Array.from(model.censoring, (v) => {
        if (v !== 0 && v !== 1 && typeof v !== 'boolean') {
          throw new TypeError(`${fn}: censoring must hold 0, 1 or booleans`);
        }
        return Boolean(v);
      })
    : x.map(() => false);
  const frequency = model.frequency
    ? finiteSample(fn, model.frequency, 'frequency')
    : x.map(() => 1);
  if (censored.length !== x.length || frequency.length !== x.length) {
    throw new RangeError(`${fn}: censoring and frequency must have the length of the data`);
  }
  if (frequency.some((v) => v < 0)) {
    throw new RangeError(`${fn}: frequency must not be negative`);
  }
  return { x, censored, frequency };
}

/** Negative log-likelihood of a model with user functions, as a function of the parameters. */
function modelObjective(
  fn: string,
  model: LikelihoodModel,
  obs: Observations,
  truncation?: readonly [number, number]
): (params: readonly number[]) => number {
  const { pdf, logpdf, cdf, nloglf } = model;
  if ([pdf, logpdf, nloglf].filter((f) => f !== undefined).length !== 1) {
    throw new TypeError(`${fn}: give exactly one of pdf, logpdf and nloglf`);
  }
  for (const f of [pdf, logpdf, cdf, nloglf]) {
    if (f !== undefined && typeof f !== 'function') {
      throw new TypeError(`${fn}: pdf, logpdf, cdf and nloglf must be functions`);
    }
  }
  if (nloglf) {
    if (truncation) throw new TypeError(`${fn}: truncationBounds cannot be used with nloglf`);
    return (params) => nloglf([...params], obs.x, obs.censored, obs.frequency);
  }
  if (!cdf && (truncation || obs.censored.some(Boolean))) {
    throw new TypeError(`${fn}: censored or truncated data need cdf`);
  }
  return (params) => {
    const p = [...params];
    const [a, b] = truncation ?? [-Infinity, Infinity];
    const at = (v: number): number =>
      v === -Infinity ? 0 : v === Infinity ? 1 : (cdf?.(v, ...p) ?? NaN);
    const top = truncation ? at(b) : 1;
    const logMass = truncation ? Math.log(top - at(a)) : 0;
    let total = 0;
    for (let i = 0; i < obs.x.length; i++) {
      if (obs.frequency[i] === 0) continue;
      const x = obs.x[i];
      const log = obs.censored[i]
        ? Math.log(top - at(x))
        : logpdf
          ? logpdf(x, ...p)
          : Math.log(pdf?.(x, ...p) ?? NaN);
      if (typeof log !== 'number') throw new TypeError(`${fn}: the density must return a number`);
      total -= obs.frequency[i] * (log - logMass);
    }
    return total;
  };
}

/** Free coordinate of a parameter, found from the values that its space holds. */
export function parameterScale(parameter: FamilyParameter): FitScale {
  if (parameter.valid(-1)) return 'real';
  return parameter.valid(2) ? 'log' : 'logit';
}

/** Step of the numeric Hessian for one parameter that must stay between `lower` and `upper`. */
function hessianStep(value: number, lower: number, upper: number): number {
  const wanted = 0.02 * Math.max(Math.abs(value), 1e-2);
  const room = 0.45 * Math.min(value - lower, upper - value);
  return room > 0 ? Math.min(wanted, room) : wanted;
}

/** Inverse of the observed information at `params`; NaN when it is not positive definite. */
function informationInverse(
  objective: (params: readonly number[]) => number,
  params: readonly number[],
  lower: readonly number[],
  upper: readonly number[]
): number[][] {
  const steps = params.map((v, i) => hessianStep(v, lower[i], upper[i]));
  const inverse = invertPositiveDefinite(numericHessian(objective, params, steps));
  return inverse ?? params.map(() => params.map(() => NaN));
}

/** Map the box `[lower, upper]` to a coordinate that `minimizeLikelihood` knows. */
function boxMap(
  lower: number,
  upper: number
): { scale: FitScale; toUnit: (v: number) => number; fromUnit: (u: number) => number } {
  if (lower > -Infinity && upper < Infinity) {
    const width = upper - lower;
    return {
      scale: 'logit',
      toUnit: (v) => (v - lower) / width,
      fromUnit: (u) => lower + width * u,
    };
  }
  if (lower > -Infinity) {
    return { scale: 'log', toUnit: (v) => v - lower, fromUnit: (u) => lower + u };
  }
  if (upper < Infinity) {
    return { scale: 'log', toUnit: (v) => upper - v, fromUnit: (u) => upper - u };
  }
  return { scale: 'real', toUnit: (v) => v, fromUnit: (u) => u };
}

function boundVector(
  fn: string,
  name: string,
  value: number | ArrayLike<number> | undefined,
  count: number,
  absent: number
): number[] {
  if (value === undefined) return new Array<number>(count).fill(absent);
  const v = typeof value === 'number' ? new Array<number>(count).fill(value) : Array.from(value);
  if (v.length !== count) throw new RangeError(`${fn}: ${name} must have ${count} entries`);
  if (v.some((b) => typeof b !== 'number' || Number.isNaN(b))) {
    throw new TypeError(`${fn}: ${name} must hold numbers`);
  }
  return v;
}

function waldLimits(
  params: readonly number[],
  covariance: readonly (readonly number[])[],
  alpha: number,
  scales?: readonly FitScale[]
): [number[], number[]] {
  const z = normalIsfStd(alpha / 2);
  const se = params.map((_, i) => Math.sqrt(covariance[i][i]));
  const limit = (sign: 1 | -1): number[] =>
    params.map((v, i) =>
      scales?.[i] === 'log' ? v * Math.exp((sign * z * se[i]) / v) : v + sign * z * se[i]
    );
  return [limit(-1), limit(1)];
}

/** Moment-type start values for the families that `fitdist` does not fit. */
const START_VALUES: Record<string, (x: number[]) => number[]> = {
  Laplace: (x) => {
    const m = quantileOf(x, 0.5);
    return [m, meanOf(x.map((v) => Math.abs(v - m)))];
  },
  SkewNormal: (x) => {
    const [m, s] = [meanOf(x), deviation(x)];
    const g = meanOf(x.map((v) => ((v - m) / s) ** 3));
    return [3 * Math.sign(g || 1), m - 0.8 * Math.sign(g || 1) * s, 1.3 * s];
  },
  T: () => [5],
  VonMises: (x) => {
    const [c, s] = [meanOf(x.map(Math.cos)), meanOf(x.map(Math.sin))];
    const r = Math.hypot(c, s);
    return [Math.atan2(s, c), (r * (2 - r * r)) / (1 - r * r)];
  },
};

const meanOf = (x: readonly number[]): number => x.reduce((s, v) => s + v, 0) / x.length;
const deviation = (x: readonly number[]): number => {
  const m = meanOf(x);
  return Math.sqrt(x.reduce((s, v) => s + (v - m) ** 2, 0) / Math.max(1, x.length - 1)) || 1;
};
const quantileOf = (x: readonly number[], p: number): number =>
  x.slice().sort((a, b) => a - b)[Math.min(x.length - 1, Math.floor(p * x.length))];

const FITDIST_FAMILIES = /* @__PURE__ */ new Set([
  'Beta',
  'Binomial',
  'BirnbaumSaunders',
  'Burr',
  'Exponential',
  'ExtremeValue',
  'F',
  'Gamma',
  'GeneralizedExtremeValue',
  'GeneralizedPareto',
  'Geometric',
  'HalfNormal',
  'InverseGaussian',
  'Logistic',
  'Loglogistic',
  'Lognormal',
  'Nakagami',
  'NegativeBinomial',
  'Normal',
  'Poisson',
  'Rayleigh',
  'Rician',
  'Stable',
  'Weibull',
  'tLocationScale',
]);

/** Negative log-likelihood of a named family. */
export function familyObjective(
  family: NamedFamily,
  obs: Observations,
  truncation?: readonly [number, number]
): (params: readonly number[]) => number {
  return (params) => {
    if (!parametersAreValid(family, params)) return Infinity;
    const dist = family.make(...params);
    let logMass = 0;
    let above = 0;
    if (truncation) {
      above = dist.sf(truncation[1]);
      logMass = Math.log(dist.cdf(truncation[1]) - dist.cdf(truncation[0]));
    }
    let total = 0;
    for (let i = 0; i < obs.x.length; i++) {
      if (obs.frequency[i] === 0) continue;
      const x = obs.x[i];
      const log = !obs.censored[i]
        ? dist.logpdf(x)
        : truncation
          ? Math.log(dist.sf(x) - above)
          : dist.logsf(x);
      total -= obs.frequency[i] * (log - logMass);
    }
    return total;
  };
}

/** Fit of a family that `fitdist` does not have, or of truncated data. */
function fitFamily(
  fn: string,
  family: NamedFamily,
  obs: Observations,
  options: MleOptions,
  alpha: number
): MleResult {
  const objective = familyObjective(family, obs, options.truncationBounds);
  const scales = family.parameters.map(parameterScale);
  const start =
    options.start !== undefined
      ? boundVector(fn, 'start', options.start, scales.length, 0)
      : FITDIST_FAMILIES.has(family.name)
        ? fitdist(obs.x, family.name, familyOptions(options)).parameterValues
        : START_VALUES[family.name]?.(obs.x);
  if (!start) throw new RangeError(`${fn}: '${family.name}' needs start values`);
  if (!(objective(start) < Infinity)) {
    throw new RangeError(`${fn}: the ${family.name} likelihood is zero at the start values`);
  }
  const phat = minimizeLikelihood(objective, start, scales);
  const lower = scales.map((s) => (s === 'real' ? -Infinity : 0));
  const upper = scales.map((s) => (s === 'logit' ? 1 : Infinity));
  const covariance = informationInverse(objective, phat, lower, upper);
  return {
    phat,
    pci: waldLimits(phat, covariance, alpha, scales),
    parameterCovariance: covariance,
    negativeLogLikelihood: objective(phat),
    distribution: family.make(...phat),
  };
}

const familyOptions = ({ ntrials, theta, mu }: MleOptions): Record<string, number> =>
  Object.fromEntries(
    Object.entries({ ntrials, theta, mu }).filter((e): e is [string, number] => e[1] !== undefined)
  );

/**
 * Maximum likelihood estimates (MATLAB `mle`): of a named family, or of a model given by its
 * density, log density or negative log-likelihood.
 *
 * Named families are those of `fitdist` except Kernel, and Laplace, SkewNormal, T and VonMises. The
 * normal and lognormal `sigma` is the maximum likelihood value (divisor `n`), while `fitdist` has the
 * unbiased one. The limits are exact where the law of the estimate is known, and otherwise normal
 * limits: on the log scale for a positive parameter of a named family, and on the plain scale for a
 * custom model.
 *
 * @param data - Finite observations
 * @param options - Model, start values, bounds, censoring, truncation, `alpha`
 * @returns Estimates, limits, covariance and negative log-likelihood
 *
 * @example
 * ```ts
 * mle([1, 2, 3, 4, 5]).phat; // [3, 1.4142135623730951]
 * mle([1, 2, 6], {
 *   logpdf: (x, rate) => Math.log(rate) - rate * x,
 *   start: 1,
 *   lowerBound: 0,
 * }).phat; // [0.3333333333...]
 * ```
 */
export function mle(data: ArrayLike<number>, options: MleOptions = {}): MleResult {
  const fn = 'mle';
  assertOptions(fn, options, [
    'distribution',
    'pdf',
    'logpdf',
    'cdf',
    'nloglf',
    'censoring',
    'frequency',
    'start',
    'lowerBound',
    'upperBound',
    'truncationBounds',
    'alpha',
    'ntrials',
    'theta',
    'mu',
  ]);
  const alpha = options.alpha ?? 0.05;
  if (typeof alpha !== 'number') throw new TypeError(`${fn}: alpha must be a number`);
  if (!(alpha > 0 && alpha < 1)) throw new RangeError(`${fn}: alpha must be in (0, 1)`);
  const obs = readObservations(fn, data, options);
  const bounds = options.truncationBounds;
  if (bounds) {
    const [a, b] = bounds;
    if (!(a < b)) throw new RangeError(`${fn}: truncationBounds must increase`);
    if (obs.x.some((v) => v < a || v > b)) {
      throw new RangeError(`${fn}: every observation must be inside truncationBounds`);
    }
  }
  const custom = options.pdf ?? options.logpdf ?? options.nloglf;
  if (custom === undefined) {
    if (options.lowerBound !== undefined || options.upperBound !== undefined) {
      throw new TypeError(`${fn}: lowerBound and upperBound belong to a custom model`);
    }
    if (options.cdf) throw new TypeError(`${fn}: cdf needs pdf or logpdf`);
    const name = options.distribution ?? 'Normal';
    if (typeof name !== 'string') throw new TypeError(`${fn}: distribution must be a string`);
    const family = findFamily(fn, name);
    if (bounds || options.start !== undefined || !FITDIST_FAMILIES.has(family.name)) {
      return fitFamily(fn, family, obs, options, alpha);
    }
    return fromFitdist(
      fitdist(obs.x, family.name, {
        ...familyOptions(options),
        censoring: obs.censored,
        frequency: obs.frequency,
      }),
      family,
      obs,
      alpha
    );
  }

  if (options.distribution !== undefined) {
    throw new TypeError(`${fn}: give a distribution or a custom model, not both`);
  }
  const objective = modelObjective(fn, options, obs, bounds);
  if (options.start === undefined) throw new TypeError(`${fn}: a custom model needs start`);
  const start = typeof options.start === 'number' ? [options.start] : Array.from(options.start);
  if (start.length === 0 || !start.every(Number.isFinite)) {
    throw new RangeError(`${fn}: start must hold finite numbers`);
  }
  const lower = boundVector(fn, 'lowerBound', options.lowerBound, start.length, -Infinity);
  const upper = boundVector(fn, 'upperBound', options.upperBound, start.length, Infinity);
  if (start.some((v, i) => !(v > lower[i] && v < upper[i]))) {
    throw new RangeError(`${fn}: start must be strictly between the bounds`);
  }
  if (!Number.isFinite(objective(start))) {
    throw new RangeError(`${fn}: the likelihood is not positive and finite at the start values`);
  }
  const maps = start.map((_, i) => boxMap(lower[i], upper[i]));
  const natural = (u: readonly number[]): number[] => u.map((v, i) => maps[i].fromUnit(v));
  const phat = natural(
    minimizeLikelihood(
      (u) => objective(natural(u)),
      start.map((v, i) => maps[i].toUnit(v)),
      maps.map((m) => m.scale)
    )
  );
  const covariance = informationInverse(objective, phat, lower, upper);
  return {
    phat,
    pci: waldLimits(phat, covariance, alpha),
    parameterCovariance: covariance,
    negativeLogLikelihood: objective(phat),
  };
}

/** The result of `fitdist`, with the maximum likelihood `sigma` of a normal sample. */
function fromFitdist(
  fit: FittedDistribution,
  family: NamedFamily,
  obs: Observations,
  alpha: number
): MleResult {
  const phat = fit.parameterValues.slice();
  const complete = !obs.censored.some(Boolean);
  if (complete && (family.name === 'Normal' || family.name === 'Lognormal')) {
    const n = obs.frequency.reduce((s, v) => s + v, 0);
    phat[1] *= Math.sqrt((n - 1) / n);
  }
  return {
    phat,
    pci: fit.paramci({ alpha }),
    parameterCovariance: fit.parameterCovariance,
    negativeLogLikelihood: familyObjective(family, obs)(phat),
    distribution: family.make(...phat),
  };
}

/**
 * Asymptotic covariance of maximum likelihood estimates (MATLAB `mlecov`): the inverse of the
 * Hessian of the negative log-likelihood at `params`.
 *
 * @param params - Estimates, such as `mle(...).phat`
 * @param data - Observations
 * @param model - `pdf`, `logpdf` or `nloglf`, with censoring and frequencies
 * @returns The covariance matrix; its entries are NaN when the Hessian is not positive definite
 *
 * @example
 * ```ts
 * // Exponential rate: the variance of the estimate is rate^2 / n.
 * mlecov([0.5], [1, 2, 3], { logpdf: (x, r) => Math.log(r) - r * x }); // [[0.08333333...]]
 * ```
 */
export function mlecov(
  params: number | ArrayLike<number>,
  data: ArrayLike<number>,
  model: LikelihoodModel
): number[][] {
  const fn = 'mlecov';
  assertOptions(fn, model, ['pdf', 'logpdf', 'cdf', 'nloglf', 'censoring', 'frequency']);
  const at = finiteSample(fn, typeof params === 'number' ? [params] : params, 'params');
  const objective = modelObjective(fn, model, readObservations(fn, data, model));
  if (!Number.isFinite(objective(at))) {
    throw new RangeError(`${fn}: the likelihood is not positive and finite at params`);
  }
  return informationInverse(
    objective,
    at,
    at.map(() => -Infinity),
    at.map(() => Infinity)
  );
}
