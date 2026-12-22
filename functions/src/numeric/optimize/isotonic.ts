/**
 * Non-parametric weighted isotonic regression via the O(n) Pool Adjacent Violators
 * Algorithm (PAVA), matching `scipy.optimize.isotonic_regression`.
 *
 * @packageDocumentation
 */

import { assertOptFiniteVector, assertKnownOptions } from './validation.js';

/** Options for {@link isotonicRegression}. */
export interface IsotonicRegressionOptions {
  /** Non-negative observation weights (defaults to all 1s). */
  weights?: readonly number[];
  /** Fit a non-decreasing sequence when `true` (default), or non-increasing when `false`. */
  increasing?: boolean;
}

/** Result of {@link isotonicRegression}, matching `scipy.optimize.isotonic_regression`. */
export interface IsotonicRegressionResult {
  /** Monotonic solution vector `x` of the same length as `y`. */
  x: number[];
  /** Summed weights of each constant block. */
  weights: number[];
  /** Block boundary indices `[0, b_1, ..., n]` (length `weights.length + 1`). */
  blocks: number[];
}

const ISOTONIC_ALLOWED = new Set(['weights', 'increasing']);

/**
 * Solve weighted isotonic regression in O(n) time via the Pool Adjacent Violators
 * Algorithm (PAVA), matching `scipy.optimize.isotonic_regression`:
 *
 *   min_x  sum_i w_i (y_i - x_i)^2
 *   s.t.   x_0 <= x_1 <= ... <= x_{n-1}   (or >= when `increasing: false`).
 *
 * @param y - Response values (non-empty array of finite numbers).
 * @param opts - Optional `weights` and `increasing` flag (default `true`).
 * @returns `{ x, weights, blocks }` matching SciPy's result structure.
 */
export function isotonicRegression(
  y: readonly number[],
  opts: IsotonicRegressionOptions = {}
): IsotonicRegressionResult {
  const yArr = assertOptFiniteVector('isotonicRegression', y, 'y');
  assertKnownOptions('isotonicRegression', opts, ISOTONIC_ALLOWED);

  const n = yArr.length;
  const increasing = opts.increasing ?? true;
  if (typeof increasing !== 'boolean') {
    throw new TypeError('isotonicRegression: increasing must be a boolean');
  }

  let wArr: number[];
  if (opts.weights !== undefined) {
    wArr = assertOptFiniteVector('isotonicRegression', opts.weights, 'weights');
    if (wArr.length !== n) {
      throw new RangeError(
        `isotonicRegression: weights length (${wArr.length}) must match y length (${n})`
      );
    }
    for (let i = 0; i < n; i++) {
      if (wArr[i] <= 0) {
        throw new RangeError(`isotonicRegression: weights[${i}] must be strictly positive`);
      }
    }
  } else {
    wArr = new Array<number>(n).fill(1);
  }

  const sign = increasing ? 1 : -1;

  // Stack of blocks: each block holds [startIdx, endIdxExclusive, weightedSum, totalWeight].
  const starts: number[] = [];
  const ends: number[] = [];
  const sums: number[] = [];
  const wts: number[] = [];

  for (let i = 0; i < n; i++) {
    starts.push(i);
    ends.push(i + 1);
    sums.push(sign * yArr[i] * wArr[i]);
    wts.push(wArr[i]);

    // Merge adjacent blocks whenever previous block mean >= current block mean.
    while (starts.length >= 2) {
      const last = starts.length - 1;
      const prev = last - 1;
      const meanPrev = sums[prev] / wts[prev];
      const meanLast = sums[last] / wts[last];
      if (meanPrev >= meanLast) {
        ends[prev] = ends[last];
        sums[prev] += sums[last];
        wts[prev] += wts[last];
        starts.pop();
        ends.pop();
        sums.pop();
        wts.pop();
      } else {
        break;
      }
    }
  }

  const x = new Array<number>(n);
  const blocks: number[] = [0];
  const blockWeights: number[] = [];
  for (let b = 0; b < starts.length; b++) {
    const val = (sign * sums[b]) / wts[b];
    for (let i = starts[b]; i < ends[b]; i++) {
      x[i] = val;
    }
    blockWeights.push(wts[b]);
    blocks.push(ends[b]);
  }

  return { x, weights: blockWeights, blocks };
}
