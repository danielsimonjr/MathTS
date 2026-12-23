import { numberVector, type VectorMatrix } from '@danielsimonjr/mathts-matrix/internal';
import { _lgamma } from '@danielsimonjr/mathts-core/special';
import { logNoncentralT } from '../families/shape-families/noncentral-kernels.js';
import { assertOptions } from '../families/parametric-families/data-families.js';
import { tDist } from '../families/student-t.js';
import { readAlpha } from '../matlab-procedures/location-scale-tests.js';
import { type StreamOptions, streamOf } from '../matlab-procedures/random-stream.js';

type Sample = ArrayLike<number> | VectorMatrix;

/** Effect size of {@link meanEffectSize}. */
export type EffectSizeName =
  'meandiff' | 'cohen' | 'glass' | 'robustcohen' | 'mediandiff' | 'cliff' | 'kstest';

/** Options of {@link meanEffectSize}. */
export interface MeanEffectSizeOptions extends StreamOptions {
  /** One name or several (default `'meandiff'`). */
  effect?: EffectSizeName | EffectSizeName[];
  /** Significance level of the interval (default 0.05). */
  alpha?: number;
  /** Hypothesized mean of a single sample (default 0). */
  mean?: number;
  /** Whether `x` and `y` are paired (default `false`). */
  paired?: boolean;
  /**
   * `'exact'` (from the t or noncentral t distribution), `'bootstrap'` (percentile) or `'none'`.
   * Default: exact where it exists (`'meandiff'`, `'cohen'`, `'glass'`), otherwise bootstrap.
   */
  confidenceIntervalType?: 'exact' | 'bootstrap' | 'none';
  /** Number of bootstrap samples (default 1000). */
  numBootstraps?: number;
  /** Variances of the two samples for `'meandiff'` (default `'equal'`). */
  varianceType?: 'equal' | 'unequal';
}

/** One row of the result of {@link meanEffectSize}. */
export interface EffectSizeResult {
  /** Name of the effect size. */
  effect: EffectSizeName;
  /** Estimate. */
  value: number;
  /** Confidence interval at `1 - alpha`; NaN limits when none was asked for. */
  confidenceInterval: [number, number];
}

const mean = (v: readonly number[]): number => v.reduce((a, b) => a + b, 0) / v.length;
const sumSquares = (v: readonly number[]): number => {
  const m = mean(v);
  return v.reduce((a, b) => a + (b - m) ** 2, 0);
};
const ascending = (v: readonly number[]): number[] => v.slice().sort((a, b) => a - b);
const median = (v: readonly number[]): number => {
  const s = ascending(v);
  const h = s.length >> 1;
  return s.length % 2 ? s[h] : (s[h - 1] + s[h]) / 2;
};

/** Factor that removes the bias of a standardized mean difference with `df` degrees of freedom. */
const hedgesFactor = (df: number): number =>
  df > 1 ? Math.exp(_lgamma(df / 2) - _lgamma((df - 1) / 2)) / Math.sqrt(df / 2) : NaN;

/** 20 % trimmed mean and winsorized sum of squares. */
function trimmed(v: readonly number[]): { mean: number; squares: number } {
  const s = ascending(v);
  const g = Math.floor(0.2 * s.length);
  const w = s.map((_, i) => s[Math.min(s.length - 1 - g, Math.max(g, i))]);
  return { mean: mean(s.slice(g, s.length - g)), squares: sumSquares(w) };
}

/** Standard deviation of the 20 % winsorized standard normal law (Algina et al. 2005: 0.642). */
const WINSORIZED_SD = 0.6419398;

/** Effect sizes of `x` against `y`, or of one sample `x` against 0. */
const ESTIMATORS: Record<EffectSizeName, (x: number[], y?: number[]) => number> = {
  meandiff: (x, y) => mean(x) - (y ? mean(y) : 0),
  mediandiff: (x, y) => median(x) - (y ? median(y) : 0),
  cohen: (x, y) => {
    const df = x.length + (y ? y.length - 1 : 0) - 1;
    const sd = Math.sqrt((sumSquares(x) + (y ? sumSquares(y) : 0)) / df);
    return (hedgesFactor(df) * (mean(x) - (y ? mean(y) : 0))) / sd;
  },
  glass: (x, y = []) =>
    (hedgesFactor(y.length - 1) * (mean(x) - mean(y))) / Math.sqrt(sumSquares(y) / (y.length - 1)),
  robustcohen: (x, y) => {
    const [a, b] = [trimmed(x), y ? trimmed(y) : { mean: 0, squares: 0 }];
    const df = x.length + (y ? y.length - 1 : 0) - 1;
    return (WINSORIZED_SD * (a.mean - b.mean)) / Math.sqrt((a.squares + b.squares) / df);
  },
  cliff: (x, y = []) => {
    const s = ascending(y);
    let total = 0;
    for (const v of x) total += countBelow(s, v, false) - (s.length - countBelow(s, v, true));
    return total / (x.length * y.length);
  },
  kstest: (x, y = []) => {
    const [a, b] = [ascending(x), ascending(y)];
    let largest = 0;
    for (const v of [...a, ...b]) {
      const d = countBelow(a, v, true) / a.length - countBelow(b, v, true) / b.length;
      largest = Math.max(largest, Math.abs(d));
    }
    return largest;
  },
};

/** Number of entries of a sorted array below `v` (or not above, with `inclusive`). */
function countBelow(sorted: readonly number[], v: number, inclusive: boolean): number {
  let lo = 0;
  let hi = sorted.length;
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if (sorted[mid] < v || (inclusive && sorted[mid] === v)) lo = mid + 1;
    else hi = mid;
  }
  return lo;
}

/** Noncentrality for which `P(T > t)` (lower limit) or `P(T < t)` (upper limit) is `level`. */
function noncentralityLimit(t: number, df: number, level: number, side: 'lower' | 'upper'): number {
  const logLevel = Math.log(level);
  // Increases with the noncentrality; zero at the limit.
  const excess = (nc: number): number =>
    side === 'lower'
      ? logNoncentralT('sf', t, df, nc) - logLevel
      : logLevel - logNoncentralT('cdf', t, df, nc);
  let [lo, hi] = [t, t];
  for (let step = 1; excess(lo) > 0 && step < 1e300; step *= 2) lo -= step;
  for (let step = 1; excess(hi) < 0 && step < 1e300; step *= 2) hi += step;
  for (let i = 0; i < 1100 && hi - lo > 1e-13 * (1 + Math.abs(lo)); i++) {
    const mid = (lo + hi) / 2;
    if (mid === lo || mid === hi) break;
    if (excess(mid) > 0) hi = mid;
    else lo = mid;
  }
  return (lo + hi) / 2;
}

/** Interval from the sampling distribution. */
function exactInterval(
  effect: EffectSizeName,
  x: number[],
  y: number[] | undefined,
  alpha: number,
  unequal: boolean
): [number, number] {
  const [n1, n2] = [x.length, y?.length ?? Infinity];
  const difference = mean(x) - (y ? mean(y) : 0);
  const [s1, s2] = [sumSquares(x), y ? sumSquares(y) : 0];
  if (effect === 'meandiff') {
    let df = n1 + (y ? n2 - 1 : 0) - 1;
    let se = Math.sqrt(((s1 + s2) / df) * (1 / n1 + 1 / n2));
    if (unequal && y) {
      const [a, b] = [s1 / (n1 - 1) / n1, s2 / (n2 - 1) / n2];
      df = (a + b) ** 2 / (a ** 2 / (n1 - 1) + b ** 2 / (n2 - 1));
      se = Math.sqrt(a + b);
    }
    const half = se * tDist(df).isf(alpha / 2);
    return [difference - half, difference + half];
  }
  const glass = effect === 'glass';
  const df = glass ? n2 - 1 : n1 + (y ? n2 - 1 : 0) - 1;
  const sd = Math.sqrt((glass ? s2 : s1 + s2) / df);
  const root = Math.sqrt(1 / n1 + 1 / n2);
  const t = difference / (sd * root);
  if (!Number.isFinite(t)) return [NaN, NaN];
  return [
    root * noncentralityLimit(t, df, alpha / 2, 'lower'),
    root * noncentralityLimit(t, df, alpha / 2, 'upper'),
  ];
}

/**
 * Effect sizes of one sample against a mean, or of two samples, with confidence intervals (MATLAB
 * `meanEffectSize`).
 *
 * - `'meandiff'`, `'mediandiff'`: difference of the means or medians
 * - `'cohen'`: difference over the pooled standard deviation, times the factor of Hedges that
 *   removes the bias (`cohensD` has no factor)
 * - `'glass'`: difference over the standard deviation of `y`, times the same factor
 * - `'robustcohen'`: 0.6419 times the difference of the 20 % trimmed means over the pooled
 *   winsorized standard deviation
 * - `'cliff'`: `P(x > y) - P(x < y)`
 * - `'kstest'`: Kolmogorov-Smirnov distance of the two samples
 *
 * The exact intervals of `'cohen'` and `'glass'` are for the population value, from the noncentral
 * t distribution; those of `'glass'` assume equal variances. Paired samples are reduced to their
 * differences. NaN values are left out (with their pair).
 *
 * @param x - First sample
 * @param y - Second sample; omit it for a one-sample effect
 * @param options - Effects, `alpha`, interval type, pairing
 * @returns One row for each effect
 *
 * @example
 * ```ts
 * const [d] = meanEffectSize([5, 6, 7, 8], [1, 2, 3, 4], { effect: 'cliff', seed: 1 });
 * d.value; // 1
 * ```
 */
export function meanEffectSize(
  x: Sample,
  y?: Sample,
  options: MeanEffectSizeOptions = {}
): EffectSizeResult[] {
  const fn = 'meanEffectSize';
  assertOptions(fn, options, [
    'effect',
    'alpha',
    'mean',
    'paired',
    'confidenceIntervalType',
    'numBootstraps',
    'varianceType',
    'seed',
    'stream',
  ]);
  const alpha = readAlpha(fn, options.alpha);
  const { mean: mu = 0, paired = false, numBootstraps = 1000, varianceType = 'equal' } = options;
  if (typeof mu !== 'number') throw new TypeError(`${fn}: mean must be a number`);
  if (typeof paired !== 'boolean') throw new TypeError(`${fn}: paired must be a boolean`);
  if (!Number.isInteger(numBootstraps) || numBootstraps < 1) {
    throw new RangeError(`${fn}: numBootstraps must be a positive integer`);
  }
  if (varianceType !== 'equal' && varianceType !== 'unequal') {
    throw new TypeError(`${fn}: varianceType must be 'equal' or 'unequal'`);
  }
  const type = options.confidenceIntervalType;
  if (type !== undefined && type !== 'exact' && type !== 'bootstrap' && type !== 'none') {
    throw new TypeError(`${fn}: confidenceIntervalType must be 'exact', 'bootstrap' or 'none'`);
  }
  const effects = [options.effect ?? 'meandiff'].flat();

  let a = Array.from(numberVector(fn, x));
  let b = y === undefined ? undefined : Array.from(numberVector(fn, y));
  const real = (v: number): boolean => !Number.isNaN(v);
  if (b === undefined) {
    if (paired) throw new TypeError(`${fn}: paired needs y`);
    a = a.filter(real).map((v) => v - mu);
  } else {
    if (options.mean !== undefined) throw new TypeError(`${fn}: mean is for a single sample`);
    if (paired) {
      if (a.length !== b.length) throw new RangeError(`${fn}: paired samples need equal lengths`);
      const second = b;
      a = a.map((v, i) => v - second[i]).filter(real);
      b = undefined;
    } else {
      a = a.filter(real);
      b = b.filter(real);
    }
  }
  if (a.length < 2 || (b && b.length < 2)) {
    throw new RangeError(`${fn}: each sample needs at least two values`);
  }

  const generator = streamOf(fn, options);
  const resample = (v: number[]): number[] =>
    v.map(() => v[Math.floor(generator.random() * v.length)]);
  return effects.map((effect): EffectSizeResult => {
    if (!Object.hasOwn(ESTIMATORS, effect)) {
      throw new TypeError(
        `${fn}: effect must be one of ${Object.keys(ESTIMATORS).join(', ')} (got ${String(effect)})`
      );
    }
    if (!b && (effect === 'glass' || effect === 'cliff' || effect === 'kstest')) {
      throw new TypeError(`${fn}: '${effect}' needs two samples that are not paired`);
    }
    const estimate = ESTIMATORS[effect];
    const value = estimate(a, b);
    const exact = effect === 'meandiff' || effect === 'cohen' || effect === 'glass';
    const chosen = type ?? (exact ? 'exact' : 'bootstrap');
    let confidenceInterval: [number, number] = [NaN, NaN];
    if (chosen === 'exact') {
      if (!exact) throw new TypeError(`${fn}: '${effect}' has no exact interval`);
      confidenceInterval = exactInterval(effect, a, b, alpha, varianceType === 'unequal');
    } else if (chosen === 'bootstrap') {
      const draws = Array.from({ length: numBootstraps }, () =>
        estimate(resample(a), b && resample(b))
      )
        .filter(real)
        .sort((p, q) => p - q);
      // MATLAB `quantile`: the points (i - 0.5) / n.
      const at = (p: number): number => {
        const h = Math.min(draws.length - 1, Math.max(0, p * draws.length - 0.5));
        const i = Math.floor(h);
        return i + 1 < draws.length ? draws[i] + (h - i) * (draws[i + 1] - draws[i]) : draws[i];
      };
      if (draws.length > 0) confidenceInterval = [at(alpha / 2), at(1 - alpha / 2)];
    }
    return { effect, value, confidenceInterval };
  });
}
