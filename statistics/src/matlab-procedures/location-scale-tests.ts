import { hasNaN, numberVector, type VectorMatrix } from '@danielsimonjr/mathts-matrix/internal';
import { rankdata } from '@danielsimonjr/mathts-statistics/kernels';
import { chiSquaredDist } from '../families/chi-squared.js';
import { normalSfStd } from '../families/family-core/tail-math.js';
import { tDist } from '../families/student-t.js';
import { assertOptions } from '../families/parametric-families/data-families.js';
import { pca } from '../tests-of-significance/pca.js';

type Sample = ArrayLike<number> | VectorMatrix;

/** Direction of the alternative hypothesis, with the MATLAB names. */
export type TestTail = 'both' | 'right' | 'left';

/** Decision and p-value of a hypothesis test. */
export interface TestDecision {
  /** `true` when the null hypothesis is rejected at the level `alpha`. */
  h: boolean;
  /** p-value. */
  pValue: number;
}

/** Result of {@link ttest} and {@link ttest2}. */
export interface MatlabTTestResult extends TestDecision {
  /** Confidence interval for the mean (or the difference of the means) at `1 - alpha`. */
  confidenceInterval: [number, number];
  /** t statistic. */
  statistic: number;
  /** Degrees of freedom. */
  degreesOfFreedom: number;
  /** Standard deviation: of the sample or the differences, pooled, or `[sx, sy]` when unequal. */
  standardDeviation: number | [number, number];
}

/** Options of {@link ttest}. */
export interface MatlabTTestOptions {
  /** Significance level in `(0, 1)` (default 0.05). */
  alpha?: number;
  /** Alternative: `'both'` (default), `'right'` (greater) or `'left'` (less). */
  tail?: TestTail;
}

/** Options of {@link ttest2}. */
export interface MatlabTTest2Options extends MatlabTTestOptions {
  /** `'equal'` (default) pools the variances; `'unequal'` is the Welch-Satterthwaite test. */
  vartype?: 'equal' | 'unequal';
}

/** Read the significance level. */
export function readAlpha(fn: string, alpha: unknown): number {
  if (alpha === undefined) return 0.05;
  if (typeof alpha !== 'number') throw new TypeError(`${fn}: alpha must be a number`);
  if (!(alpha > 0 && alpha < 1)) throw new RangeError(`${fn}: alpha must be in (0, 1)`);
  return alpha;
}

/** Read the direction of the alternative. */
export function readTail(fn: string, tail: unknown): TestTail {
  if (tail === undefined || tail === 'both') return 'both';
  if (tail === 'right' || tail === 'left') return tail;
  throw new TypeError(`${fn}: tail must be 'both', 'right' or 'left'`);
}

/** Mean, variance (divisor `n - 1`) and size of a sample without its NaN values. */
function summary(
  fn: string,
  name: string,
  x: Sample
): { n: number; mean: number; variance: number } {
  const v = numberVector(`${fn}: ${name}`, x).filter((a) => !Number.isNaN(a));
  const n = v.length;
  if (n < 2) throw new RangeError(`${fn}: ${name} must have at least 2 values that are not NaN`);
  const mean = v.reduce((a, b) => a + b, 0) / n;
  return { n, mean, variance: v.reduce((a, b) => a + (b - mean) ** 2, 0) / (n - 1) };
}

/** Finish a t test from the estimate, its standard error and the hypothesized value. */
function tDecision(
  estimate: number,
  se: number,
  hypothesis: number,
  df: number,
  alpha: number,
  tail: TestTail
): Pick<
  MatlabTTestResult,
  'h' | 'pValue' | 'confidenceInterval' | 'statistic' | 'degreesOfFreedom'
> {
  const statistic = (estimate - hypothesis) / se;
  const law = tDist(df);
  const pValue =
    tail === 'both'
      ? 2 * law.sf(Math.abs(statistic))
      : tail === 'right'
        ? law.sf(statistic)
        : law.cdf(statistic);
  const half = law.isf(tail === 'both' ? alpha / 2 : alpha) * se;
  return {
    h: pValue <= alpha,
    pValue,
    confidenceInterval: [
      tail === 'left' ? -Infinity : estimate - half,
      tail === 'right' ? Infinity : estimate + half,
    ],
    statistic,
    degreesOfFreedom: df,
  };
}

/**
 * One-sample or paired t test (MATLAB `ttest`).
 *
 * `ttest(x, m)` tests the mean of `x` against the number `m` (default 0). `ttest(x, y)` with a
 * second sample of the same length tests the mean of the differences against 0. NaN values (for a
 * pair, a NaN in either sample) are left out, as in MATLAB. `studentTTest` is the SciPy form.
 *
 * @param x - Sample
 * @param reference - Hypothesized mean, or the second sample of a paired test
 * @param options - `alpha` and `tail`
 *
 * @example
 * ```ts
 * ttest([1, 2, 3, 4, 5], 0).confidenceInterval; // [1.0367568385224388, 4.963243161477561]
 * ```
 */
export function ttest(
  x: Sample,
  reference: number | Sample = 0,
  options: MatlabTTestOptions = {}
): MatlabTTestResult {
  const fn = 'ttest';
  assertOptions(fn, options, ['alpha', 'tail']);
  const alpha = readAlpha(fn, options.alpha);
  const tail = readTail(fn, options.tail);
  let data = numberVector(fn, x);
  let hypothesis = 0;
  if (typeof reference === 'number') hypothesis = reference;
  else {
    const y = numberVector(fn, reference);
    if (y.length !== data.length) {
      throw new RangeError(`${fn}: the samples of a paired test must have the same length`);
    }
    data = data.map((v, i) => v - y[i]);
  }
  const { n, mean, variance } = summary(fn, 'x', data);
  return {
    ...tDecision(mean, Math.sqrt(variance / n), hypothesis, n - 1, alpha, tail),
    standardDeviation: Math.sqrt(variance),
  };
}

/**
 * Two-sample t test (MATLAB `ttest2`). The default pools the variances of the samples; the Welch
 * test, the default of `studentTTest`, is `{ vartype: 'unequal' }`. NaN values are left out.
 *
 * @param x - First sample
 * @param y - Second sample
 * @param options - `alpha`, `tail` and `vartype`
 *
 * @example
 * ```ts
 * ttest2([1, 2, 3, 4, 5.5], [2.5, 3.5, 6, 7, 8, 9]).degreesOfFreedom; // 9
 * ```
 */
export function ttest2(x: Sample, y: Sample, options: MatlabTTest2Options = {}): MatlabTTestResult {
  const fn = 'ttest2';
  assertOptions(fn, options, ['alpha', 'tail', 'vartype']);
  const alpha = readAlpha(fn, options.alpha);
  const tail = readTail(fn, options.tail);
  const vartype = options.vartype ?? 'equal';
  if (vartype !== 'equal' && vartype !== 'unequal') {
    throw new TypeError(`${fn}: vartype must be 'equal' or 'unequal'`);
  }
  const a = summary(fn, 'x', x);
  const b = summary(fn, 'y', y);
  const difference = a.mean - b.mean;
  if (vartype === 'equal') {
    const df = a.n + b.n - 2;
    const pooled = Math.sqrt(((a.n - 1) * a.variance + (b.n - 1) * b.variance) / df);
    const se = pooled * Math.sqrt(1 / a.n + 1 / b.n);
    return { ...tDecision(difference, se, 0, df, alpha, tail), standardDeviation: pooled };
  }
  const [va, vb] = [a.variance / a.n, b.variance / b.n];
  const df = (va + vb) ** 2 / (va ** 2 / (a.n - 1) + vb ** 2 / (b.n - 1));
  return {
    ...tDecision(difference, Math.sqrt(va + vb), 0, df, alpha, tail),
    standardDeviation: [Math.sqrt(a.variance), Math.sqrt(b.variance)],
  };
}

/** Options of {@link ansaribradley}. */
export interface AnsariBradleyOptions extends MatlabTTestOptions {
  /** `'exact'` or `'approximate'`; by default exact when the samples have at most 25 values. */
  method?: 'exact' | 'approximate';
}

/** Result of {@link ansaribradley}. */
export interface AnsariBradleyResult extends TestDecision {
  /** Sum of the Ansari-Bradley scores of the first sample. */
  statistic: number;
  /** Normalized statistic; it is negative when the first sample is the more dispersed one. */
  normalized: number;
}

/**
 * Lower and upper tail of the sum of `n` scores drawn without replacement from `scores` (half
 * integers), by counting the subsets.
 */
function subsetSumTails(scores: readonly number[], n: number, target: number): [number, number] {
  const doubled = scores.map((s) => Math.round(2 * s));
  const size = doubled.reduce((a, b) => a + b, 0) + 1;
  // ways[k * size + s]: probability weight of the subsets of k scores with the sum s.
  const ways = new Float64Array((n + 1) * size);
  ways[0] = 1;
  doubled.forEach((score, seen) => {
    for (let k = Math.min(n, seen + 1); k >= 1; k--) {
      for (let s = size - 1; s >= score; s--)
        ways[k * size + s] += ways[(k - 1) * size + s - score];
    }
  });
  const at = Math.round(2 * target);
  let [total, lower, upper] = [0, 0, 0];
  for (let s = 0; s < size; s++) {
    const w = ways[n * size + s];
    total += w;
    if (s <= at) lower += w;
    if (s >= at) upper += w;
  }
  return [lower / total, upper / total];
}

/**
 * Ansari-Bradley test of equal dispersion of two samples (MATLAB `ansaribradley`).
 *
 * The scores count from both ends of the pooled order; tied values share the mean rank. `'right'`
 * is the alternative that `x` is more dispersed than `y`. The exact p-value is conditional on the
 * scores, so it is also exact with ties. `ansari` is the SciPy form.
 *
 * @param x - First sample
 * @param y - Second sample
 * @param options - `alpha`, `tail` and `method`
 *
 * @example
 * ```ts
 * ansaribradley([1, 2, 3, 4], [2.4, 2.5, 2.6]).statistic; // 6
 * ```
 */
export function ansaribradley(
  x: Sample,
  y: Sample,
  options: AnsariBradleyOptions = {}
): AnsariBradleyResult {
  const fn = 'ansaribradley';
  assertOptions(fn, options, ['alpha', 'tail', 'method']);
  const alpha = readAlpha(fn, options.alpha);
  const tail = readTail(fn, options.tail);
  const keep = (v: number): boolean => !Number.isNaN(v);
  const a = numberVector(fn, x).filter(keep);
  const b = numberVector(fn, y).filter(keep);
  if (a.length === 0 || b.length === 0) throw new RangeError(`${fn}: a sample is empty`);
  const [n, total] = [a.length, a.length + b.length];
  const method = options.method ?? (total <= 25 ? 'exact' : 'approximate');
  if (method !== 'exact' && method !== 'approximate') {
    throw new TypeError(`${fn}: method must be 'exact' or 'approximate'`);
  }
  const ranks = Array.from(rankdata([...a, ...b]));
  const scores = ranks.map((r) => Math.min(r, total + 1 - r));
  const statistic = scores.slice(0, n).reduce((s, v) => s + v, 0);
  // Mean and variance of the sum of n scores drawn without replacement.
  const mean = scores.reduce((s, v) => s + v, 0) / total;
  const spread = scores.reduce((s, v) => s + (v - mean) ** 2, 0);
  const variance = (n * (total - n) * spread) / (total * (total - 1));
  const normalized = variance > 0 ? (statistic - n * mean) / Math.sqrt(variance) : 0;
  const [lower, upper] =
    method === 'exact'
      ? subsetSumTails(scores, n, statistic)
      : [normalSfStd(-normalized), normalSfStd(normalized)];
  // A more dispersed x has low scores.
  const pValue =
    tail === 'right' ? lower : tail === 'left' ? upper : Math.min(1, 2 * Math.min(lower, upper));
  return { h: pValue <= alpha, pValue, statistic, normalized };
}

/** Result of {@link barttest}. */
export interface BarttestResult {
  /**
   * Number of dimensions with nonrandom variation: the smallest `k` for which the test does not
   * reject equal variances of the last `p - k` principal components.
   */
  dimension: number;
  /** p-value for each `k = 0 .. p - 2`. */
  pValues: number[];
  /** Chi-square statistic for each `k`. */
  statistics: number[];
  /** Degrees of freedom for each `k`. */
  degreesOfFreedom: number[];
}

/**
 * Bartlett's test of the dimensionality of a data matrix (MATLAB `barttest`): for each `k`, that
 * the last `p - k` eigenvalues of the covariance matrix are equal. `bartlettTest` is the test of
 * equal variances of groups.
 *
 * Where no `k` is needed (`k = 0` is not rejected) the dimension is 0; Octave gives `NaN` there.
 *
 * @param x - `n x p` data matrix, `n > p >= 2`, with a covariance matrix of full rank
 * @param alpha - Significance level (default 0.05)
 *
 * @example
 * ```ts
 * barttest([[1, 2], [2, 4.1], [3, 5.9], [4, 8.2], [5, 9.9]]).dimension; // 2
 * ```
 */
export function barttest(x: number[][] | VectorMatrix, alpha: number = 0.05): BarttestResult {
  const fn = 'barttest';
  const level = readAlpha(fn, alpha);
  const { latent, nobs } = componentVariances(fn, x);
  const p = latent.length;
  const statistics: number[] = [];
  const degreesOfFreedom: number[] = [];
  const pValues: number[] = [];
  for (let k = 0; k < p - 1; k++) {
    const rest = latent.slice(k);
    const m = rest.length;
    const logMean = Math.log(rest.reduce((a, b) => a + b, 0) / m);
    const statistic = (nobs - 1) * (m * logMean - rest.reduce((a, b) => a + Math.log(b), 0));
    const df = ((m - 1) * (m + 2)) / 2;
    statistics.push(statistic);
    degreesOfFreedom.push(df);
    pValues.push(chiSquaredDist(df).sf(statistic));
  }
  const first = pValues.findIndex((v) => v > level);
  return { dimension: first < 0 ? p : first, pValues, statistics, degreesOfFreedom };
}

/** Variances of the principal components, in descending order. */
function componentVariances(
  fn: string,
  x: number[][] | VectorMatrix
): { latent: number[]; nobs: number } {
  const rows = (Array.isArray(x) ? x : x.toArray()) as number[][];
  if (!Array.isArray(rows) || rows.length < 2 || !Array.isArray(rows[0]) || rows[0].length < 2) {
    throw new RangeError(`${fn}: x must have at least 2 rows and 2 columns`);
  }
  if (rows.some((r) => hasNaN(r))) throw new RangeError(`${fn}: x must not contain NaN`);
  const { latent } = pca(rows);
  const variances = Array.from(latent).slice(0, rows[0].length);
  if (variances.length < rows[0].length || variances.some((v) => !(v > 1e-14 * variances[0]))) {
    throw new RangeError(`${fn}: the covariance matrix of x must have full rank`);
  }
  return { latent: variances, nobs: rows.length };
}
