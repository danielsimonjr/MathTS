import { assertOptions } from '../families/parametric-families/data-families.js';
import { readAlpha, type TestDecision } from '../matlab-procedures/location-scale-tests.js';
import { streamOf, type StreamOptions } from '../matlab-procedures/random-stream.js';
import { columnScale, joinSamples, readCountUpTo, shuffle } from './two-sample-data.js';

/** Options of {@link mmdtest}. */
export interface MmdtestOptions extends StreamOptions {
  /** Significance level (default 0.05). */
  alpha?: number;
  /** Number of random permutations behind the p-value (default 1,000). */
  numPermutations?: number;
  /** Column indices (from 0) of the variables whose values are labels. */
  categoricalVariables?: readonly number[];
  /** Scale of the Gaussian kernel (default: the median distance between the rows of `X`). */
  kernelScale?: number;
}

/** Result of {@link mmdtest}. */
export interface MmdtestResult extends TestDecision {
  /** Squared maximum mean discrepancy, the biased estimate: never negative. */
  statistic: number;
  /** Scale `s` of the kernel `exp(-d^2 / (2 s^2))`. */
  kernelScale: number;
}

/** Median of positive numbers. */
function median(values: Float64Array): number {
  values.sort();
  const h = values.length >> 1;
  return values.length % 2 === 1 ? values[h] : (values[h - 1] + values[h]) / 2;
}

/**
 * Two-sample test with the squared maximum mean discrepancy (MATLAB `mmdtest`): the null hypothesis
 * is that the rows of `X` and `Y` have the same distribution.
 *
 * `X` is the reference sample: each continuous variable is standardized with its mean and standard
 * deviation in `X`. A categorical variable adds 1 to the squared distance of two rows with
 * different labels. The p-value is the share of random permutations of the rows, the given order
 * included, whose statistic is at least as large.
 *
 * @param X - First sample, one row per observation; rows with NaN are left out
 * @param Y - Second sample
 * @param options - Significance level, permutations, categorical variables, kernel scale and seed
 *
 * @example
 * ```ts
 * mmdtest([[0], [1], [2]], [[5], [6], [7]], { kernelScale: 1, seed: 1 }).statistic;
 * ```
 */
export function mmdtest(
  X: readonly (readonly number[])[],
  Y: readonly (readonly number[])[],
  options: MmdtestOptions = {}
): MmdtestResult {
  const fn = 'mmdtest';
  assertOptions(fn, options, [
    'alpha',
    'numPermutations',
    'categoricalVariables',
    'kernelScale',
    'stream',
    'seed',
  ]);
  const alpha = readAlpha(fn, options.alpha);
  const count = readCountUpTo(fn, 'numPermutations', options.numPermutations ?? 1000, 1e7);
  const { rows, m, n, categorical } = joinSamples(fn, X, Y, options.categoricalVariables);
  const reference = rows.slice(0, m);
  const scales = categorical.map((c, j) => (c ? 1 : columnScale(reference, j).scale));
  const size = m + n;
  const square = (a: number[], b: number[]): number =>
    a.reduce(
      (s, v, j) => s + (categorical[j] ? Number(v !== b[j]) : ((v - b[j]) / scales[j]) ** 2),
      0
    );
  // The lower triangle, row by row.
  const kernel = new Float64Array((size * (size - 1)) / 2);
  for (let i = 1, at = 0; i < size; i++) {
    for (let j = 0; j < i; j++) kernel[at++] = square(rows[i], rows[j]);
  }
  let { kernelScale } = options;
  if (kernelScale === undefined) {
    // Constant reference data has no median distance; then the unit of the variables is the scale.
    kernelScale = Math.sqrt(median(kernel.slice(0, (m * (m - 1)) / 2))) || 1;
  } else if (typeof kernelScale !== 'number') {
    throw new TypeError(`${fn}: kernelScale must be a number`);
  } else if (!(kernelScale > 0) || kernelScale === Infinity) {
    throw new RangeError(`${fn}: kernelScale must be positive`);
  }
  const rate = -1 / (2 * kernelScale * kernelScale);
  for (let i = 0; i < kernel.length; i++) kernel[i] = Math.exp(rate * kernel[i]);

  // With the weights 1/m and -1/n the statistic is the quadratic form of the kernel matrix.
  const weights = Float64Array.from({ length: size }, (_, i) => (i < m ? 1 / m : -1 / n));
  const statisticOf = (w: Float64Array): number => {
    let total = 0;
    for (let i = 1, at = 0; i < size; i++) {
      let s = 0;
      for (let j = 0; j < i; j++) s += kernel[at++] * w[j];
      total += s * w[i];
    }
    return Math.max(0, 2 * total + 1 / m + 1 / n);
  };
  const statistic = statisticOf(weights);
  const gen = streamOf(fn, options);
  const permuted = weights.slice();
  let atLeast = 1;
  for (let i = 0; i < count; i++) {
    shuffle(permuted, () => gen.random());
    // Equal partitions can differ in rounding.
    if (statisticOf(permuted) >= statistic * (1 - 1e-12)) atLeast++;
  }
  const pValue = atLeast / (count + 1);
  return { h: pValue <= alpha, pValue, statistic, kernelScale };
}
