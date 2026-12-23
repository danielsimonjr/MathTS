import { chiSquaredDist } from '../families/chi-squared.js';
import { fDist } from '../families/fisher-f.js';
import { normalDist } from '../families/normal.js';
import { assertOptions } from '../families/parametric-families/data-families.js';
import { tDist } from '../families/student-t.js';
import { type Distribution } from '../families/types.js';
import { readAlpha } from '../matlab-procedures/location-scale-tests.js';
import { criticalPoint, dunnettUpper, studentizedRangeUpper } from './studentized-maximum.js';

/** Simultaneous procedure of {@link multcompare}. */
export type MultcompareProcedure =
  'tukey-kramer' | 'hsd' | 'lsd' | 'bonferroni' | 'dunn-sidak' | 'scheffe' | 'dunnett';

/** Summary of a one-way analysis of variance. */
export interface AnovaSummary {
  /** Group means. */
  means: number[];
  /** Group sizes; one number when they are equal. */
  n: number | number[];
  /** Error degrees of freedom. */
  df: number;
  /** Root mean squared error. */
  s: number;
}

/** Summary of a Kruskal-Wallis or Friedman test. */
export interface RankSummary {
  /** Mean rank of each group. */
  meanRanks: number[];
  /** Group sizes; one number when they are equal. */
  n: number | number[];
  /** Kruskal-Wallis: sum of `t^3 - t` over the ties (default 0). */
  sumTies?: number;
  /** Friedman: standard deviation of the ranks in a row. When present, `n` is the number of rows. */
  sigma?: number;
}

/** Options of {@link multcompare}. */
export interface MultcompareOptions {
  /** Simultaneous significance level (default 0.05). */
  alpha?: number;
  /** Procedure (default `'tukey-kramer'`, the same as `'hsd'`). */
  criticalValueType?: MultcompareProcedure;
  /**
   * 0-based index of the control group (MATLAB counts from 1): compare the other groups with this
   * one only. `'dunnett'` needs it (default 0 there).
   */
  controlGroup?: number;
}

/** One comparison of {@link multcompare}. */
export interface GroupComparison {
  /** 0-based indices `[i, j]` of the groups. */
  groups: [number, number];
  /** Lower simultaneous confidence limit of the difference `i - j`. */
  lower: number;
  /** Estimated difference `i - j`. */
  difference: number;
  /** Upper simultaneous confidence limit. */
  upper: number;
  /** p-value, adjusted for the number of comparisons. */
  pValue: number;
}

/** Result of {@link multcompare}. */
export interface MultcompareResult {
  /** One entry for each compared pair. */
  comparisons: GroupComparison[];
  /** Estimate and standard error of each group. */
  means: [number, number][];
  /** Critical value: the half width of an interval in standard errors of the difference. */
  criticalValue: number;
}

const PROCEDURES: readonly MultcompareProcedure[] = [
  'tukey-kramer',
  'hsd',
  'lsd',
  'bonferroni',
  'dunn-sidak',
  'scheffe',
  'dunnett',
];

interface Estimates {
  value: number[];
  /** Sampling variance of each estimate. */
  variance: number[];
  df: number;
}

function positiveSizes(fn: string, n: number | number[], count: number): number[] {
  const sizes = typeof n === 'number' ? new Array<number>(count).fill(n) : n;
  if (sizes.length !== count || !sizes.every((v) => Number.isInteger(v) && v > 0)) {
    throw new RangeError(`${fn}: n must hold a positive integer for each group`);
  }
  return sizes;
}

function readEstimates(
  fn: string,
  input: readonly ArrayLike<number>[] | AnovaSummary | RankSummary
): Estimates {
  const check = (v: readonly number[], what: string): void => {
    if (!Array.isArray(v) || !v.every((a) => typeof a === 'number')) {
      throw new TypeError(`${fn}: ${what} must hold numbers`);
    }
    if (v.length < 2) throw new RangeError(`${fn}: at least two groups are needed`);
    if (!v.every(Number.isFinite)) throw new RangeError(`${fn}: ${what} must be finite`);
  };
  if ('means' in input) {
    const { means, n, df, s } = input;
    check(means, 'means');
    if (!(df > 0) || !(s > 0)) throw new RangeError(`${fn}: df and s must be positive`);
    return {
      value: means,
      variance: positiveSizes(fn, n, means.length).map((k) => s * (s / k)),
      df,
    };
  }
  if ('meanRanks' in input) {
    const { meanRanks, n, sumTies = 0, sigma } = input;
    check(meanRanks, 'meanRanks');
    const sizes = positiveSizes(fn, n, meanRanks.length);
    const total = sizes.reduce((a, b) => a + b, 0);
    const spread =
      sigma === undefined
        ? (total * (total + 1)) / 12 - sumTies / (12 * (total - 1))
        : sigma * sigma;
    if (!(spread > 0)) throw new RangeError(`${fn}: the ranks have no variance`);
    return { value: meanRanks, variance: sizes.map((k) => spread / k), df: Infinity };
  }
  if (typeof input.length !== 'number' || input.some((g) => typeof g !== 'object' || !g)) {
    throw new TypeError(`${fn}: the first argument must be groups of numbers or a summary`);
  }
  const groups = input.map((g) => Array.from(g).filter((v) => !Number.isNaN(v)));
  groups.forEach((g) => {
    if (g.length === 0) throw new RangeError(`${fn}: a group has no values`);
    if (!g.every((v) => typeof v === 'number')) throw new TypeError(`${fn}: a value is no number`);
  });
  const value = groups.map((g) => g.reduce((a, b) => a + b, 0) / g.length);
  check(value, 'the groups');
  const df = groups.reduce((a, g) => a + g.length - 1, 0);
  if (df === 0) throw new RangeError(`${fn}: the groups leave no error degrees of freedom`);
  const mse =
    groups.reduce((a, g, i) => a + g.reduce((s, v) => s + (v - value[i]) ** 2, 0), 0) / df;
  if (!(mse > 0)) throw new RangeError(`${fn}: the groups have no variance`);
  return { value, variance: groups.map((g) => mse / g.length), df };
}

/**
 * Multiple comparisons of group means with simultaneous intervals (MATLAB `multcompare`).
 *
 * The input is the groups themselves (one-way analysis of variance; NaN values are left out), the
 * summary `{ means, n, df, s }` of an analysis of variance, or the mean ranks of a Kruskal-Wallis
 * or Friedman test. The critical values of `'tukey-kramer'` and `'dunnett'` come from numeric
 * integration, also for groups of unequal size. `tukeyHSD` and `dunnettTest` are the SciPy forms.
 *
 * @param groups - Groups, or a summary
 * @param options - `alpha`, `criticalValueType`, `controlGroup`
 *
 * @example
 * ```ts
 * const r = multcompare([[1, 2, 3], [2, 3, 4], [7, 8, 9]], { criticalValueType: 'bonferroni' });
 * r.comparisons[1].groups; // [0, 2]
 * r.comparisons[1].pValue; // 0.0009...
 * ```
 */
export function multcompare(
  groups: readonly ArrayLike<number>[] | AnovaSummary | RankSummary,
  options: MultcompareOptions = {}
): MultcompareResult {
  const fn = 'multcompare';
  assertOptions(fn, options, ['alpha', 'criticalValueType', 'controlGroup']);
  const alpha = readAlpha(fn, options.alpha);
  const type = options.criticalValueType ?? 'tukey-kramer';
  if (!PROCEDURES.includes(type)) {
    throw new TypeError(`${fn}: criticalValueType must be one of ${PROCEDURES.join(', ')}`);
  }
  if (typeof groups !== 'object' || groups === null) {
    throw new TypeError(`${fn}: the first argument must be groups of numbers or a summary`);
  }
  const { value, variance, df } = readEstimates(fn, groups);
  const k = value.length;
  const control = options.controlGroup ?? (type === 'dunnett' ? 0 : undefined);
  if (control !== undefined && !(Number.isInteger(control) && control >= 0 && control < k)) {
    throw new RangeError(`${fn}: controlGroup must be an index from 0 to ${k - 1}`);
  }
  const pairs: [number, number][] = [];
  for (let i = 0; i < k; i++) {
    if (control !== undefined) {
      if (i !== control) pairs.push([i, control]);
      continue;
    }
    for (let j = i + 1; j < k; j++) pairs.push([i, j]);
  }

  const m = pairs.length;
  const single: Distribution = df === Infinity ? normalDist(0, 1) : tDist(df);
  const twoSided = (t: number): number => 2 * single.sf(t);
  let adjusted: (t: number) => number;
  let criticalValue: number;
  switch (type) {
    case 'lsd':
      adjusted = twoSided;
      criticalValue = single.isf(alpha / 2);
      break;
    case 'bonferroni':
      adjusted = (t) => Math.min(1, m * twoSided(t));
      criticalValue = single.isf(alpha / (2 * m));
      break;
    case 'dunn-sidak':
      adjusted = (t) => -Math.expm1(m * Math.log1p(-Math.min(1, twoSided(t))));
      criticalValue = single.isf(-Math.expm1(Math.log1p(-alpha) / m) / 2);
      break;
    case 'scheffe': {
      const law = df === Infinity ? chiSquaredDist(k - 1) : fDist(k - 1, df);
      const scale = df === Infinity ? 1 : k - 1;
      adjusted = (t) => law.sf((t * t) / scale);
      criticalValue = Math.sqrt(scale * law.isf(alpha));
      break;
    }
    case 'dunnett': {
      const c = control ?? 0;
      // Correlation of two differences with one control: lambda_i lambda_j.
      const lambda = pairs.map(([i]) => Math.sqrt(variance[c] / (variance[i] + variance[c])));
      adjusted = (t) => dunnettUpper(t, lambda, df);
      criticalValue = criticalPoint(adjusted, alpha);
      break;
    }
    default:
      adjusted = (t) => studentizedRangeUpper(t * Math.SQRT2, k, df);
      criticalValue = criticalPoint(adjusted, alpha);
  }
  const comparisons = pairs.map(([i, j]): GroupComparison => {
    const difference = value[i] - value[j];
    const se = Math.sqrt(variance[i] + variance[j]);
    return {
      groups: [i, j],
      lower: difference - criticalValue * se,
      difference,
      upper: difference + criticalValue * se,
      pValue: adjusted(Math.abs(difference) / se),
    };
  });
  return {
    comparisons,
    means: value.map((v, i) => [v, Math.sqrt(variance[i])]),
    criticalValue,
  };
}
