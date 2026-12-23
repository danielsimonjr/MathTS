import { type Distribution } from '../families/types.js';
import { betaDist } from '../families/beta.js';
import { chiSquaredDist } from '../families/chi-squared.js';
import { tDist } from '../families/student-t.js';
import { normalIsfStd } from '../families/family-core/tail-math.js';
import {
  assertOptions,
  finiteSample,
  kernelDist,
  type KernelDistOptions,
} from '../families/parametric-families/data-families.js';
import { truncate, type TruncatedDistribution } from '../distribution-functions/truncate-dist.js';
import { type NumericResult } from './broadcasting.js';
import { findFamily, randomFromDist } from './by-name.js';
import { parametersAreValid, type NamedFamily } from './family-definition.js';
import { type RandomFunctionArg } from './family-functions.js';
import { MATLAB_FAMILIES } from './matlab-families.js';
import {
  invertPositiveDefinite,
  minimizeLikelihood,
  numericHessian,
  type FitScale,
} from './maximum-likelihood.js';

/** Options of {@link fitdist}. */
export interface FitdistOptions {
  /** 1 (or `true`) for a right-censored observation, 0 for an exact one. */
  censoring?: ArrayLike<number | boolean>;
  /** Non-negative integer count of each observation (default: 1 each). */
  frequency?: ArrayLike<number>;
  /** Number of trials of a `'Binomial'` fit (default 1). */
  ntrials?: number;
  /** Known threshold of a `'GeneralizedPareto'` fit (default 0). */
  theta?: number;
  /** Known location of a `'HalfNormal'` fit (default 0). */
  mu?: number;
  /** Kernel of a `'Kernel'` fit. */
  kernel?: KernelDistOptions['kernel'];
  /** Bandwidth of a `'Kernel'` fit. */
  bandwidth?: number;
  /** Support of a `'Kernel'` fit. */
  support?: KernelDistOptions['support'];
}

/** Options of the `paramci` method of a {@link FittedDistribution}. */
export interface ParamciOptions {
  /** Significance level: the confidence is `1 - alpha` (default 0.05). */
  alpha?: number;
}

/** A distribution that {@link fitdist} estimated from data. */
export interface FittedDistribution extends Distribution {
  /** Canonical name of the family. */
  readonly distributionName: string;
  /** Names of the parameters. */
  readonly parameterNames: string[];
  /** Estimates, in the order of `parameterNames`. */
  readonly parameterValues: number[];
  /** `true` for a parameter that the options fixed. */
  readonly parameterIsFixed: boolean[];
  /** Covariance of the estimates: the inverse of the observed information (0 for a fixed one). */
  readonly parameterCovariance: number[][];
  /** The data, with censoring flags and frequencies. */
  readonly inputData: { data: number[]; censored: boolean[]; frequency: number[] };
  /** Negative log-likelihood of the data at the estimates. */
  negloglik: () => number;
  /**
   * Confidence limits `[lower[], upper[]]` of the parameters. They are exact for the normal,
   * lognormal (complete data), exponential, Rayleigh, half-normal, Poisson and binomial families,
   * and Wald limits otherwise, on the log scale for a positive parameter where MATLAB does that.
   */
  paramci: (options?: ParamciOptions) => [number[], number[]];
  /** The distribution restricted to `[lower, upper]`. */
  truncate: (lower: number, upper: number) => TruncatedDistribution;
  /** Interquartile range. */
  iqr: () => number;
  /** Random numbers with the size arguments of `rand`. */
  random: (...args: RandomFunctionArg[]) => NumericResult;
}

/** Weighted sample that a fit reads. */
interface FitData {
  x: number[];
  censored: boolean[];
  freq: number[];
  /** Number of observations, with multiplicity. */
  n: number;
  /** Number of exact (not censored) observations. */
  events: number;
  isComplete: boolean;
}

/** How one family is fitted. */
interface FitRule {
  /** Whether an observation can come from the family. */
  accepts: (x: number) => boolean;
  /** Message for an observation that cannot. */
  requires: string;
  /** Free coordinate of each parameter. */
  scales: readonly FitScale[];
  /** Start values; for `closed` they are the estimates of complete data. */
  start: (d: FitData, fixed: readonly (number | undefined)[]) => number[];
  /** Whether `start` is the exact estimate when no observation is censored. */
  closed?: boolean;
  /** Fixed parameters from the options. */
  fixed?: (options: FitdistOptions) => (number | undefined)[];
  /** Exact confidence limits; `undefined` asks for Wald limits. */
  exactLimits?: (d: FitData, values: readonly number[], alpha: number) => Limits | undefined;
  /** Scale of the Wald limits, when it is not `scales`. */
  waldScales?: readonly FitScale[];
}

/** Lower and upper limit of each parameter. */
type Limits = [number, number][];

const weightedMean = (d: FitData, f: (x: number) => number = (x) => x): number =>
  d.x.reduce((acc, v, i) => acc + d.freq[i] * f(v), 0) / d.n;

/** Unbiased variance of `f(x)`. */
const weightedVariance = (d: FitData, f: (x: number) => number = (x) => x): number => {
  const m = weightedMean(d, f);
  return d.x.reduce((acc, v, i) => acc + d.freq[i] * (f(v) - m) ** 2, 0) / Math.max(1, d.n - 1);
};

/** Quantile `p` of the weighted sample (a rough one, for start values). */
const roughQuantile = (d: FitData, p: number): number => {
  const order = d.x.map((_, i) => i).sort((i, j) => d.x[i] - d.x[j]);
  let acc = 0;
  for (const i of order) {
    acc += d.freq[i];
    if (acc >= p * d.n) return d.x[i];
  }
  return d.x[order[order.length - 1]];
};

/** Limits of a scale parameter from the chi-square law of `sum / sigma^power`. */
const chiSquareScale = (
  value: number,
  df: number,
  alpha: number,
  root: number
): [number, number] => {
  const law = chiSquaredDist(df);
  return [
    value * (df / law.isf(alpha / 2)) ** root,
    value * (df / law.quantile(alpha / 2)) ** root,
  ];
};

/** Limits of the mean and the standard deviation of a complete normal sample. */
const normalLimits = (
  d: FitData,
  [mu, sigma]: readonly number[],
  alpha: number
): Limits | undefined => {
  if (!d.isComplete || d.n < 2) return undefined;
  const half = (tDist(d.n - 1).isf(alpha / 2) * sigma) / Math.sqrt(d.n);
  return [[mu - half, mu + half], chiSquareScale(sigma, d.n - 1, alpha, 0.5)];
};

const EULER_GAMMA = 0.5772156649015329;
const isCount = (x: number): boolean => Number.isInteger(x) && x >= 0;
const positiveData = { accepts: (x: number) => x > 0, requires: 'positive data' };
const anyData = { accepts: () => true, requires: 'finite data' };

/** Moment start values of the (minimum) extreme value law of `f(x)`. */
const extremeValueStart = (d: FitData, f: (x: number) => number): [number, number] => {
  const sigma = Math.sqrt(weightedVariance(d, f) * 6) / Math.PI || 1;
  return [weightedMean(d, f) + EULER_GAMMA * sigma, sigma];
};

/** First three L-moments of the sample, for the GEV and generalized Pareto start values. */
const sampleLMoments = (d: FitData): [number, number, number] => {
  const sorted = d.x.flatMap((v, i) => new Array<number>(d.freq[i]).fill(v)).sort((a, b) => a - b);
  const n = sorted.length;
  let [b0, b1, b2] = [0, 0, 0];
  sorted.forEach((v, i) => {
    b0 += v / n;
    if (n > 1) b1 += (v * i) / (n * (n - 1));
    if (n > 2) b2 += (v * i * (i - 1)) / (n * (n - 1) * (n - 2));
  });
  return [b0, 2 * b1 - b0, 6 * b2 - 6 * b1 + b0];
};

const RULES: Partial<Record<keyof typeof MATLAB_FAMILIES, FitRule>> = {
  beta: {
    accepts: (x) => x > 0 && x < 1,
    requires: 'data in (0, 1)',
    scales: ['log', 'log'],
    start: (d) => {
      const m = weightedMean(d);
      const common = Math.max((m * (1 - m)) / (weightedVariance(d) || 1e-3) - 1, 0.1);
      return [m * common, (1 - m) * common];
    },
  },
  binomial: {
    accepts: isCount,
    requires: 'non-negative integer data',
    scales: ['real', 'logit'],
    fixed: (o) => [o.ntrials ?? 1, undefined],
    closed: true,
    start: (d, [trials]) => [trials ?? 1, weightedMean(d) / (trials ?? 1)],
    exactLimits: (d, [trials, p], alpha) => {
      // Clopper-Pearson.
      const total = trials * d.n;
      const hits = Math.round(p * total);
      return [
        [trials, trials],
        [
          hits === 0 ? 0 : betaDist(hits, total - hits + 1).quantile(alpha / 2),
          hits === total ? 1 : betaDist(hits + 1, total - hits).isf(alpha / 2),
        ],
      ];
    },
  },
  birnbaumSaunders: {
    ...positiveData,
    scales: ['log', 'log'],
    start: (d) => {
      const m = weightedMean(d);
      const inverse = weightedMean(d, (x) => 1 / x);
      return [Math.sqrt(m / inverse), 2 * Math.sqrt(Math.max(Math.sqrt(m * inverse) - 1, 1e-6))];
    },
  },
  burr: {
    ...positiveData,
    scales: ['log', 'log', 'log'],
    start: (d) => {
      const spread = Math.log(roughQuantile(d, 0.75) / roughQuantile(d, 0.25)) || 1;
      return [roughQuantile(d, 0.5), (2 * Math.log(3)) / spread, 1];
    },
  },
  exponential: {
    accepts: (x) => x >= 0,
    requires: 'non-negative data',
    scales: ['log'],
    closed: true,
    start: (d) => [weightedMean(d)],
    // With censoring the limits use the number of exact observations.
    exactLimits: (d, [mu], alpha) => [chiSquareScale(mu, 2 * d.events, alpha, 1)],
  },
  extremeValue: {
    ...anyData,
    scales: ['real', 'log'],
    start: (d) => extremeValueStart(d, (x) => x),
  },
  f: {
    ...positiveData,
    scales: ['log', 'log'],
    start: (d) => {
      // The mean is nu2 / (nu2 - 2) for nu2 > 2.
      const m = weightedMean(d);
      return [2, m > 1.1 ? Math.max(2.5, (2 * m) / (m - 1)) : 20];
    },
  },
  gamma: {
    ...positiveData,
    scales: ['log', 'log'],
    start: (d) => {
      const m = weightedMean(d);
      const s = Math.log(m) - weightedMean(d, Math.log);
      const shape = s > 0 ? (3 - s + Math.sqrt((s - 3) ** 2 + 24 * s)) / (12 * s) : 1e3;
      return [shape, m / shape];
    },
  },
  generalizedExtremeValue: {
    ...anyData,
    scales: ['real', 'log', 'real'],
    start: (d) => {
      // Hosking's L-moment estimate.
      const [l1, l2, l3] = sampleLMoments(d);
      const c = 2 / (3 + l3 / l2) - Math.LN2 / Math.log(3);
      const k = 7.859 * c + 2.9554 * c * c;
      const sigma = Math.max(l2 / Math.LN2, 1e-12);
      return [Math.max(-0.4, Math.min(0.4, -k)), sigma, l1 - EULER_GAMMA * sigma];
    },
  },
  generalizedPareto: {
    ...anyData,
    scales: ['real', 'log', 'real'],
    fixed: (o) => [undefined, undefined, o.theta ?? 0],
    start: (d, fixed) => {
      const theta = fixed[2] ?? 0;
      const m = weightedMean(d) - theta;
      const ratio = (m * m) / (weightedVariance(d) || m * m);
      const k = Math.max(-0.4, Math.min(0.4, (1 - ratio) / 2));
      // The upper end point must be above the largest observation.
      const largest = Math.max(...d.x) - theta;
      return [k, Math.max(m * (1 - k), k < 0 ? -1.01 * k * largest : 0), theta];
    },
  },
  geometric: {
    accepts: isCount,
    requires: 'non-negative integer data',
    scales: ['logit'],
    closed: true,
    start: (d) => [1 / (1 + weightedMean(d))],
    waldScales: ['real'],
  },
  halfNormal: {
    ...anyData,
    scales: ['real', 'log'],
    fixed: (o) => [o.mu ?? 0, undefined],
    closed: true,
    start: (d, [mu]) => [mu ?? 0, Math.sqrt(weightedMean(d, (x) => (x - (mu ?? 0)) ** 2))],
    exactLimits: (d, [mu, sigma], alpha) =>
      d.isComplete ? [[mu, mu], chiSquareScale(sigma, d.n, alpha, 0.5)] : undefined,
  },
  inverseGaussian: {
    ...positiveData,
    scales: ['log', 'log'],
    closed: true,
    start: (d) => {
      const mu = weightedMean(d);
      return [mu, 1 / (weightedMean(d, (x) => 1 / x) - 1 / mu)];
    },
    waldScales: ['real', 'real'],
  },
  lognormal: {
    ...positiveData,
    scales: ['real', 'log'],
    closed: true,
    start: (d) => [weightedMean(d, Math.log), Math.sqrt(weightedVariance(d, Math.log))],
    exactLimits: normalLimits,
  },
  normal: {
    ...anyData,
    scales: ['real', 'log'],
    closed: true,
    start: (d) => [weightedMean(d), Math.sqrt(weightedVariance(d))],
    exactLimits: normalLimits,
  },
  poisson: {
    accepts: isCount,
    requires: 'non-negative integer data',
    scales: ['log'],
    closed: true,
    start: (d) => [weightedMean(d)],
    exactLimits: (d, [lambda], alpha) => {
      const total = lambda * d.n;
      return [
        [
          total > 0 ? chiSquaredDist(2 * total).quantile(alpha / 2) / (2 * d.n) : 0,
          chiSquaredDist(2 * total + 2).isf(alpha / 2) / (2 * d.n),
        ],
      ];
    },
  },
  rayleigh: {
    ...positiveData,
    scales: ['log'],
    closed: true,
    start: (d) => [Math.sqrt(weightedMean(d, (x) => x * x) / 2)],
    exactLimits: (d, [b], alpha) => [chiSquareScale(b, 2 * d.events, alpha, 0.5)],
  },
  weibull: {
    ...positiveData,
    scales: ['log', 'log'],
    start: (d) => {
      const [mu, sigma] = extremeValueStart(d, Math.log);
      return [Math.exp(mu), 1 / sigma];
    },
  },
};

/** The fit rule of a family. */
function ruleOf(fn: string, family: NamedFamily): FitRule {
  for (const [key, candidate] of Object.entries(MATLAB_FAMILIES)) {
    if (candidate === family) {
      const rule = RULES[key as keyof typeof MATLAB_FAMILIES];
      if (rule) return rule;
    }
  }
  const known = Object.keys(RULES).map((k) => MATLAB_FAMILIES[k as keyof typeof RULES].name);
  throw new RangeError(
    `${fn}: '${family.name}' cannot be fitted (known: ${[...known, 'Kernel'].join(', ')})`
  );
}

/** Read the sample, the censoring flags and the frequencies; drop observations of frequency 0. */
function readSample(fn: string, data: ArrayLike<number>, options: FitdistOptions): FitData {
  const values = finiteSample(fn, data);
  const flags =
    options.censoring === undefined
      ? values.map(() => false)
      : Array.from(options.censoring, (v, i) => {
          if (v !== 0 && v !== 1 && typeof v !== 'boolean') {
            throw new TypeError(`${fn}: censoring[${i}] must be 0, 1 or a boolean`);
          }
          return Boolean(v);
        });
  const counts =
    options.frequency === undefined
      ? values.map(() => 1)
      : finiteSample(fn, options.frequency, 'frequency');
  if (flags.length !== values.length || counts.length !== values.length) {
    throw new RangeError(`${fn}: censoring and frequency must have the length of the data`);
  }
  if (counts.some((c) => !isCount(c))) {
    throw new RangeError(`${fn}: frequency must hold non-negative integers`);
  }
  const kept = values.map((_, i) => i).filter((i) => counts[i] > 0);
  const censored = kept.map((i) => flags[i]);
  const freq = kept.map((i) => counts[i]);
  const n = freq.reduce((a, b) => a + b, 0);
  const events = freq.reduce((a, b, i) => a + (censored[i] ? 0 : b), 0);
  if (n === 0) throw new RangeError(`${fn}: every observation has the frequency 0`);
  if (events === 0) throw new RangeError(`${fn}: every observation is censored`);
  return { x: kept.map((i) => values[i]), censored, freq, n, events, isComplete: events === n };
}

/**
 * Fit a distribution to data by maximum likelihood (MATLAB `fitdist`).
 *
 * The result is the distribution object itself, with the estimates, their covariance, confidence
 * limits (`paramci`), the negative log-likelihood (`negloglik`), `truncate`, `iqr` and `random`.
 * As in MATLAB, `sigma` of a complete normal or lognormal sample is the square root of the unbiased
 * variance. `fitDistribution` returns plain estimates and has the biased one.
 *
 * Families: Beta, Binomial, BirnbaumSaunders, Burr, Exponential, ExtremeValue, F,
 * Gamma, GeneralizedExtremeValue, GeneralizedPareto, Geometric, HalfNormal, InverseGaussian,
 * Kernel, Lognormal, Normal, Poisson, Rayleigh and Weibull. The parameters are those of
 * `distributionByName`.
 *
 * @param data - Finite observations, not empty
 * @param name - Name of the family; the case does not matter
 * @param options - Censoring, frequencies, known parameters, kernel options
 * @returns A {@link FittedDistribution}
 *
 * @example
 * ```ts
 * const d = fitdist([1, 2, 3, 4, 5], 'Normal');
 * d.parameterValues; // [3, 1.5811388300841898]
 * d.paramci()[0][0]; // 1.0367568385224388
 * ```
 */
export function fitdist(
  data: ArrayLike<number>,
  name: string,
  options: FitdistOptions = {}
): FittedDistribution {
  const fn = 'fitdist';
  if (typeof name !== 'string') throw new TypeError(`${fn}: name must be a string`);
  if (name.toLowerCase() === 'kernel') return fitKernel(fn, data, options);
  const family: NamedFamily = findFamily(fn, name);
  const rule = ruleOf(fn, family);
  assertOptions(fn, options, ['censoring', 'frequency', ...(EXTRA_OPTIONS[family.name] ?? [])]);
  const sample = readSample(fn, data, options);
  const bad = sample.x.find((v) => !rule.accepts(v));
  if (bad !== undefined) {
    throw new RangeError(`${fn}: ${family.name} requires ${rule.requires}, got ${bad}`);
  }
  const fixed = rule.fixed?.(options) ?? family.parameters.map(() => undefined);
  const free = fixed.map((_, i) => i).filter((i) => fixed[i] === undefined);
  const complete = (part: readonly number[]): number[] => {
    const values = fixed.map((v) => v ?? 0);
    free.forEach((i, k) => {
      values[i] = part[k];
    });
    return values;
  };
  const likelihood = (values: readonly number[]): number => {
    if (!parametersAreValid(family, values)) return Infinity;
    const dist = family.make(...values);
    let total = 0;
    for (let i = 0; i < sample.x.length; i++) {
      const x = sample.x[i];
      total -= sample.freq[i] * (sample.censored[i] ? dist.logsf(x) : dist.logpdf(x));
    }
    return total;
  };
  const start = rule.start(sample, fixed);
  const usable = Number.isFinite(likelihood(start));
  let values = start;
  if (!(rule.closed && sample.isComplete)) {
    if (!usable) {
      throw new RangeError(`${fn}: the ${family.name} likelihood has no maximum for these data`);
    }
    values = complete(
      minimizeLikelihood(
        (part) => likelihood(complete(part)),
        free.map((i) => start[i]),
        free.map((i) => rule.scales[i])
      )
    );
  }
  if (!parametersAreValid(family, values)) {
    throw new RangeError(
      `${fn}: the data have no valid ${family.name} estimate (${values.join(', ')})`
    );
  }

  if (likelihood(values) === Infinity) {
    throw new RangeError(`${fn}: an observation is impossible for the fitted ${family.name}`);
  }

  let covariance: number[][] | undefined;
  const parameterCovariance = (): number[][] => {
    if (covariance) return covariance;
    const at = free.map((i) => values[i]);
    const step = free.map((i) => {
      const v = values[i];
      const width = Math.max(Math.abs(v), rule.scales[i] === 'real' ? 1e-2 : 0);
      // Stay inside (0, 1) for a probability.
      return 0.02 * (rule.scales[i] === 'logit' ? Math.min(v, 1 - v) : width);
    });
    const inverse = invertPositiveDefinite(
      numericHessian((part) => likelihood(complete(part)), at, step)
    );
    covariance = values.map((_, i) =>
      values.map((__, j) => {
        const [a, b] = [free.indexOf(i), free.indexOf(j)];
        return a < 0 || b < 0 ? 0 : (inverse?.[a][b] ?? NaN);
      })
    );
    return covariance;
  };
  const paramci = ({ alpha = 0.05 }: ParamciOptions = {}): [number[], number[]] => {
    checkAlpha(alpha);
    let limits = rule.exactLimits?.(sample, values, alpha);
    if (!limits) {
      const z = normalIsfStd(alpha / 2);
      const cov = parameterCovariance();
      const scales = rule.waldScales ?? rule.scales;
      limits = values.map((v, i) => {
        const se = Math.sqrt(cov[i][i]);
        if (scales[i] !== 'log') return [v - z * se, v + z * se];
        const factor = Math.exp((z * se) / v);
        return [v / factor, v * factor];
      });
    }
    return [limits.map((l) => l[0]), limits.map((l) => l[1])];
  };
  return withFitMembers(family.make(...values), {
    distributionName: family.name,
    parameterNames: family.parameters.map((p) => p.name),
    parameterValues: values,
    parameterIsFixed: fixed.map((v) => v !== undefined),
    covariance: parameterCovariance,
    inputData: { data: sample.x, censored: sample.censored, frequency: sample.freq },
    negloglik: () => likelihood(values),
    paramci,
  });
}

/** The family-specific options, by canonical name. */
const EXTRA_OPTIONS: Readonly<Record<string, readonly string[]>> = {
  Binomial: ['ntrials'],
  GeneralizedPareto: ['theta'],
  HalfNormal: ['mu'],
};

function checkAlpha(alpha: unknown): void {
  if (typeof alpha !== 'number') throw new TypeError('paramci: alpha must be a number');
  if (!(alpha > 0 && alpha < 1)) throw new RangeError('paramci: alpha must be in (0, 1)');
}

/** The members of a fit that depend on the family. */
type FitMembers = Pick<
  FittedDistribution,
  | 'distributionName'
  | 'parameterNames'
  | 'parameterValues'
  | 'parameterIsFixed'
  | 'inputData'
  | 'negloglik'
  | 'paramci'
> & { covariance: () => number[][] };

function withFitMembers(
  dist: Distribution,
  { covariance, ...members }: FitMembers
): FittedDistribution {
  const extended = Object.assign({}, dist, members, {
    truncate: (lower: number, upper: number) => truncate(dist, lower, upper),
    iqr: () => dist.quantile(0.75) - dist.quantile(0.25),
    random: (...args: RandomFunctionArg[]) => randomFromDist(dist, ...args),
    parameterCovariance: [] as number[][],
  });
  // The covariance costs a numeric Hessian, so it is computed on the first read.
  Object.defineProperty(extended, 'parameterCovariance', { get: covariance, enumerable: true });
  return extended;
}

/** `fitdist(data, 'Kernel')`: no parameters, so no covariance and no limits. */
function fitKernel(
  fn: string,
  data: ArrayLike<number>,
  options: FitdistOptions
): FittedDistribution {
  assertOptions(fn, options, ['frequency', 'kernel', 'bandwidth', 'support']);
  const sample = readSample(fn, data, options);
  const { kernel, bandwidth, support } = options;
  const dist = kernelDist(sample.x, { kernel, bandwidth, support, frequency: sample.freq });
  return withFitMembers(dist, {
    distributionName: 'Kernel',
    parameterNames: [],
    parameterValues: [],
    parameterIsFixed: [],
    covariance: () => [],
    inputData: { data: sample.x, censored: sample.censored, frequency: sample.freq },
    negloglik: () => -sample.x.reduce((acc, x, i) => acc + sample.freq[i] * dist.logpdf(x), 0),
    paramci: ({ alpha = 0.05 }: ParamciOptions = {}) => {
      checkAlpha(alpha);
      return [[], []];
    },
  });
}
