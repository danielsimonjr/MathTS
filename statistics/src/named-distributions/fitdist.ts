import { type Distribution } from '../families/types.js';
import { betaDist } from '../families/beta.js';
import { chiSquaredDist } from '../families/chi-squared.js';
import { tDist } from '../families/student-t.js';
import { normalIsfStd } from '../families/family-core/tail-math.js';
import {
  assertOptions,
  finiteSample,
  kernelDist,
} from '../families/parametric-families/data-families.js';
import { truncate, type TruncatedDistribution } from '../distribution-functions/truncate-dist.js';
import { type NumericResult } from './broadcasting.js';
import { findFamily, randomFromDist } from './by-name.js';
import { parametersAreValid, type NamedFamily } from './family-definition.js';
import { type RandomFunctionArg } from './family-functions.js';
import { type FitdistOptions, type FitRule, type Limits } from './fit-rule.js';
import { MATLAB_FAMILIES } from './matlab-families.js';
import {
  invertPositiveDefinite,
  minimizeLikelihood,
  numericHessian,
  type FitScale,
} from './maximum-likelihood.js';
import { SHAPE_FIT_RULES } from './shape-family-fits.js';
import { likelihoodForm } from '../likelihood-estimation/family-likelihoods.js';
import {
  likelihoodRatioLimits,
  profileMinimizer,
} from '../likelihood-estimation/likelihood-ratio-limits.js';
import {
  evaluateObjective,
  hessianRows,
  solveLikelihood,
  type JetObjective,
} from '../likelihood-estimation/newton-likelihood.js';
import { constantJet } from '../likelihood-estimation/parameter-jets.js';
import {
  extremeValueStart,
  generalizedExtremeValueStart,
  generalizedParetoStart,
  fitDataMean,
  fitDataVariance,
  type FitData,
} from '../likelihood-estimation/start-values.js';

export type { FitdistOptions } from './fit-rule.js';

/**
 * Kind of confidence limits: `'exact'` from the law of the estimate, `'wald'` from its asymptotic
 * covariance, `'lr'` from the likelihood ratio.
 */
export type ParamciType = 'exact' | 'wald' | 'lr';

/** Options of `paramci`. */
export interface ParamciOptions {
  /** Significance level: the confidence is `1 - alpha` (default 0.05). */
  alpha?: number;
  /** Kind of the limits (default: `'exact'` where the family has them, otherwise `'wald'`). */
  type?: ParamciType;
  /** Names or 0-based indices of the parameters (default: all; MATLAB counts from 1). */
  parameter?: string | number | readonly (string | number)[];
  /**
   * For Wald limits: whether each selected parameter (or all of them) is treated on the log scale.
   * The default is the MATLAB choice for the family, mostly `true` for a positive parameter.
   */
  logFlag?: boolean | readonly boolean[];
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
   * lognormal, half-normal, Poisson and binomial (complete data), exponential and Rayleigh families,
   * and Wald limits otherwise, on the log scale for a positive parameter where MATLAB does that.
   * `type` selects another kind.
   */
  paramci: (options?: ParamciOptions) => [number[], number[]];
  /** The distribution restricted to `[lower, upper]`. */
  truncate: (lower: number, upper: number) => TruncatedDistribution;
  /** Interquartile range. */
  iqr: () => number;
  /** Random numbers with the size arguments of `rand`. */
  random: (...args: RandomFunctionArg[]) => NumericResult;
}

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

/** Clopper-Pearson limits of a probability after `hits` successes in `total` trials. */
export function clopperPearson(hits: number, total: number, alpha: number): [number, number] {
  return [
    hits === 0 ? 0 : betaDist(hits, total - hits + 1).quantile(alpha / 2),
    hits === total ? 1 : betaDist(hits + 1, total - hits).isf(alpha / 2),
  ];
}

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

const isCount = (x: number): boolean => Number.isInteger(x) && x >= 0;
const positiveData = { accepts: (x: number) => x > 0, requires: 'positive data' };
const anyData = { accepts: () => true, requires: 'finite data' };

const RULES: Partial<Record<keyof typeof MATLAB_FAMILIES, FitRule>> = {
  beta: {
    accepts: (x) => x > 0 && x < 1,
    requires: 'data in (0, 1)',
    scales: ['log', 'log'],
    start: (d) => {
      const m = fitDataMean(d);
      const common = Math.max((m * (1 - m)) / (fitDataVariance(d) || 1e-3) - 1, 0.1);
      return [m * common, (1 - m) * common];
    },
  },
  binomial: {
    accepts: isCount,
    requires: 'non-negative integer data',
    scales: ['real', 'logit'],
    fixed: (o) => [o.ntrials ?? 1, undefined],
    closed: true,
    start: (d, [trials]) => [trials ?? 1, fitDataMean(d) / (trials ?? 1)],
    exactLimits: (d, [trials, p], alpha) => {
      if (!d.isComplete) return undefined;
      const total = trials * d.n;
      return [[trials, trials], clopperPearson(Math.round(p * total), total, alpha)];
    },
  },
  birnbaumSaunders: {
    ...positiveData,
    scales: ['log', 'log'],
    start: (d) => {
      const m = fitDataMean(d);
      const inverse = fitDataMean(d, (x) => 1 / x);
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
    start: (d) => [fitDataMean(d)],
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
      const m = fitDataMean(d);
      return [2, m > 1.1 ? Math.max(2.5, (2 * m) / (m - 1)) : 20];
    },
  },
  gamma: {
    ...positiveData,
    scales: ['log', 'log'],
    start: (d) => {
      const m = fitDataMean(d);
      const s = Math.log(m) - fitDataMean(d, Math.log);
      const shape = s > 0 ? (3 - s + Math.sqrt((s - 3) ** 2 + 24 * s)) / (12 * s) : 1e3;
      return [shape, m / shape];
    },
  },
  generalizedExtremeValue: {
    ...anyData,
    scales: ['real', 'log', 'real'],
    start: generalizedExtremeValueStart,
  },
  generalizedPareto: {
    ...anyData,
    scales: ['real', 'log', 'real'],
    fixed: (o) => [undefined, undefined, o.theta ?? 0],
    start: (d, [, , theta]) => generalizedParetoStart(d, theta ?? 0),
  },
  geometric: {
    accepts: isCount,
    requires: 'non-negative integer data',
    scales: ['logit'],
    closed: true,
    start: (d) => [1 / (1 + fitDataMean(d))],
    waldScales: ['real'],
  },
  halfNormal: {
    ...anyData,
    scales: ['real', 'log'],
    fixed: (o) => [o.mu ?? 0, undefined],
    closed: true,
    start: (d, [mu]) => [mu ?? 0, Math.sqrt(fitDataMean(d, (x) => (x - (mu ?? 0)) ** 2))],
    exactLimits: (d, [mu, sigma], alpha) =>
      d.isComplete ? [[mu, mu], chiSquareScale(sigma, d.n, alpha, 0.5)] : undefined,
  },
  inverseGaussian: {
    ...positiveData,
    scales: ['log', 'log'],
    closed: true,
    start: (d) => {
      const mu = fitDataMean(d);
      return [mu, 1 / (fitDataMean(d, (x) => 1 / x) - 1 / mu)];
    },
    waldScales: ['real', 'real'],
  },
  lognormal: {
    ...positiveData,
    scales: ['real', 'log'],
    closed: true,
    start: (d) => [fitDataMean(d, Math.log), Math.sqrt(fitDataVariance(d, Math.log))],
    exactLimits: normalLimits,
  },
  normal: {
    ...anyData,
    scales: ['real', 'log'],
    closed: true,
    start: (d) => [fitDataMean(d), Math.sqrt(fitDataVariance(d))],
    exactLimits: normalLimits,
  },
  poisson: {
    accepts: isCount,
    requires: 'non-negative integer data',
    scales: ['log'],
    closed: true,
    start: (d) => [fitDataMean(d)],
    exactLimits: (d, [lambda], alpha) => {
      if (!d.isComplete) return undefined;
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
    start: (d) => [Math.sqrt(fitDataMean(d, (x) => x * x) / 2)],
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
  const shapeRule = SHAPE_FIT_RULES[family.name];
  if (shapeRule) return shapeRule;
  const known = [
    ...Object.keys(RULES).map((k) => MATLAB_FAMILIES[k as keyof typeof RULES].name),
    ...Object.keys(SHAPE_FIT_RULES),
  ];
  throw new RangeError(
    `${fn}: '${family.name}' cannot be fitted (known: ${[...known, 'Kernel'].join(', ')})`
  );
}

/** Read the sample, the censoring flags and the frequencies; drop observations of frequency 0. */
export function readSample(
  fn: string,
  data: ArrayLike<number>,
  options: Pick<FitdistOptions, 'censoring' | 'frequency'>
): FitData {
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
 * Kernel, Logistic, Loglogistic, Lognormal, Nakagami, NegativeBinomial, Normal, Poisson, Rayleigh,
 * Rician, Stable, tLocationScale and Weibull. The parameters are those of `distributionByName`.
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
  if (sample.events === 0) throw new RangeError(`${fn}: every observation is censored`);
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
  // Families with exact derivatives use them; the others use finite differences.
  const form = likelihoodForm(family.name, sample.isComplete);
  const objective =
    form &&
    ((indices: readonly number[], at: readonly number[]): JetObjective =>
      (jets) =>
        form(
          sample,
          at.map((v, i) =>
            indices.includes(i) ? jets[indices.indexOf(i)] : constantJet(v, jets[0].g.length)
          )
        ));
  /** Maximize the likelihood over some parameters, with the others at their values in `from`. */
  const maximize = (from: readonly number[], indices: readonly number[]): number[] | null => {
    const at = indices.map((i) => from[i]);
    const scales = indices.map((i) => rule.scales[i]);
    const full = (part: readonly number[]): number[] => {
      const all = from.slice();
      indices.forEach((i, k) => (all[i] = part[k]));
      return all;
    };
    const found = objective
      ? solveLikelihood(objective(indices, from), at, scales)
      : minimizeLikelihood((part) => likelihood(full(part)), at, scales);
    return found && full(found);
  };
  let values = start;
  if (!(rule.closed && sample.isComplete)) {
    const found = usable ? maximize(start, free) : null;
    if (!found) {
      throw new RangeError(`${fn}: the ${family.name} likelihood has no maximum for these data`);
    }
    values = found;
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
      objective
        ? hessianRows(evaluateObjective(objective(free, values), at))
        : numericHessian((part) => likelihood(complete(part)), at, step)
    );
    covariance = values.map((_, i) =>
      values.map((__, j) => {
        const [a, b] = [free.indexOf(i), free.indexOf(j)];
        return a < 0 || b < 0 ? 0 : (inverse?.[a][b] ?? NaN);
      })
    );
    return covariance;
  };

  const waldLimits = (z: number, scales: readonly FitScale[]): Limits => {
    const cov = parameterCovariance();
    return values.map((v, i) => {
      const se = Math.sqrt(cov[i][i]);
      if (scales[i] !== 'log' || se === 0) return [v - z * se, v + z * se];
      const factor = Math.exp((z * se) / v);
      return [v / factor, v * factor];
    });
  };
  const ratioLimits = (z: number, selected: readonly number[]): Limits => {
    // `sigma` of a complete normal sample is the unbiased one, which is not at the maximum.
    const best =
      sample.isComplete && rule.exactLimits === normalLimits
        ? [values[0], values[1] * Math.sqrt((sample.n - 1) / sample.n)]
        : values;
    const lowest = likelihood(best);
    const cov = parameterCovariance();
    return values.map((v, i) => {
      if (!selected.includes(i)) return [NaN, NaN];
      if (fixed[i] !== undefined) return [v, v];
      const others = free.filter((j) => j !== i);
      const at = profileMinimizer({
        estimate: best,
        index: i,
        covariance: cov,
        nll: likelihood,
        minimize: (from) => maximize(from, others),
      });
      return likelihoodRatioLimits(
        {
          estimate: best[i],
          scale: rule.scales[i],
          standardError: Math.sqrt(cov[i][i]),
          excess: (value) => {
            if (others.length === 0) {
              return likelihood(best.map((v, j) => (j === i ? value : v))) - lowest;
            }
            const found = at(value);
            return found ? likelihood(found) - lowest : NaN;
          },
        },
        z
      );
    });
  };
  const paramci = (options: ParamciOptions = {}): [number[], number[]] => {
    const { alpha, type, selected, logFlags } = readParamciOptions(options, family);
    const z = normalIsfStd(alpha / 2);
    let limits: Limits | undefined;
    if (type === 'lr') limits = ratioLimits(z, selected);
    else {
      if (type !== 'wald') limits = rule.exactLimits?.(sample, values, alpha);
      if (!limits && type === 'exact') {
        throw new RangeError(`paramci: this ${family.name} fit has no exact limits`);
      }
      const scales = (rule.waldScales ?? rule.scales).map((scale, i): FitScale => {
        const flag = logFlags?.[selected.indexOf(i)];
        return flag === undefined ? scale : flag ? 'log' : 'real';
      });
      limits ??= waldLimits(z, scales);
    }
    const chosen = limits;
    return [selected.map((i) => chosen[i][0]), selected.map((i) => chosen[i][1])];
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

/** Check the options of `paramci` and complete them. */
function readParamciOptions(
  options: ParamciOptions,
  family: Pick<NamedFamily, 'name' | 'parameters'>
): { alpha: number; type?: ParamciType; selected: number[]; logFlags?: readonly boolean[] } {
  const fn = 'paramci';
  assertOptions(fn, options, ['alpha', 'type', 'parameter', 'logFlag']);
  const { alpha = 0.05, type, parameter, logFlag } = options;
  if (typeof alpha !== 'number') throw new TypeError(`${fn}: alpha must be a number`);
  if (!(alpha > 0 && alpha < 1)) throw new RangeError(`${fn}: alpha must be in (0, 1)`);
  if (type !== undefined && !['exact', 'wald', 'lr'].includes(type)) {
    throw new RangeError(`${fn}: type must be 'exact', 'wald' or 'lr'`);
  }
  const names = family.parameters.map((p) => p.name);
  const wanted: readonly (string | number)[] =
    parameter === undefined
      ? names
      : typeof parameter === 'string' || typeof parameter === 'number'
        ? [parameter]
        : parameter;
  if (!Array.isArray(wanted)) {
    throw new TypeError(`${fn}: parameter must be a name, an index or an array of them`);
  }
  const selected = wanted.map((p: string | number) => {
    const index = typeof p === 'string' ? names.indexOf(p) : p;
    if (typeof index !== 'number') throw new TypeError(`${fn}: parameter must be a name or index`);
    if (!Number.isInteger(index) || index < 0 || index >= names.length) {
      throw new RangeError(
        `${fn}: ${family.name} has no parameter ${JSON.stringify(p)} (${names.join(', ')})`
      );
    }
    return index;
  });
  if (logFlag === undefined) return { alpha, type, selected };
  if (type !== 'wald') throw new TypeError(`${fn}: logFlag needs the type 'wald'`);
  const logFlags = typeof logFlag === 'boolean' ? selected.map(() => logFlag) : logFlag;
  if (!Array.isArray(logFlags) || logFlags.some((v) => typeof v !== 'boolean')) {
    throw new TypeError(`${fn}: logFlag must be a boolean or an array of booleans`);
  }
  if (logFlags.length !== selected.length) {
    throw new RangeError(`${fn}: logFlag must have one entry for each selected parameter`);
  }
  if (selected.some((i, k) => logFlags[k] && family.parameters[i].valid(-1))) {
    throw new RangeError(`${fn}: only a positive parameter has limits on the log scale`);
  }
  return { alpha, type, selected, logFlags };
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
    paramci: (paramciOptions: ParamciOptions = {}) => {
      readParamciOptions(paramciOptions, { name: 'Kernel', parameters: [] });
      return [[], []];
    },
  });
}
