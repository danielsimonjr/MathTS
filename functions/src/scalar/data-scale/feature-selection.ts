/**
 * Choice of the variables that matter for a target (`select_k_features` in PySR), by the
 * importance in a random forest.
 *
 * @packageDocumentation
 */

import { createSeededRng, type SeededRng } from '@danielsimonjr/mathts-core';
import { assertDataColumns } from './data-columns.js';

/** Options of {@link forestFeatureImportances} and {@link selectKFeatures}. */
export interface FeatureForestOptions {
  /** Trees in the forest. Default 100. */
  readonly trees?: number;
  /** Depth of a tree. Default 3. */
  readonly maxDepth?: number;
  /** Trains each tree on rows drawn with replacement. Default `true`. */
  readonly bootstrap?: boolean;
  /** Seed of the draws. Default 0. */
  readonly seed?: number;
}

/** Feature values closer than this are not separated, as in scikit-learn. */
const FEATURE_THRESHOLD = 1e-7;

interface Split {
  readonly feature: number;
  /** Rows of the left child in the order of the feature. */
  readonly left: readonly number[];
  readonly right: readonly number[];
  /** Decrease of the sum of squared deviations. */
  readonly gain: number;
}

/** The split of `rows` with the largest decrease in variance; the first of equal ones. */
function bestSplit(
  columns: readonly Float64Array[],
  observed: Float64Array,
  rows: readonly number[]
): Split | null {
  const n = rows.length;
  const mean = rows.reduce((sum, row) => sum + observed[row]!, 0) / n;
  let best: { feature: number; at: number; gain: number; order: readonly number[] } | null = null;
  columns.forEach((column, feature) => {
    const order = rows.slice().sort((a, b) => column[a]! - column[b]!);
    let left = 0;
    for (let at = 1; at < n; at += 1) {
      left += observed[order[at - 1]!]! - mean;
      if (column[order[at]!]! <= column[order[at - 1]!]! + FEATURE_THRESHOLD) continue;
      // The deviations sum to 0, so the right side sums to `-left`.
      const gain = (left * left * n) / (at * (n - at));
      if (gain > (best?.gain ?? 0)) best = { feature, at, gain, order };
    }
  });
  const found = best as { feature: number; at: number; gain: number; order: number[] } | null;
  if (found === null) return null;
  const { feature, at, gain, order } = found;
  return { feature, gain, left: order.slice(0, at), right: order.slice(at) };
}

/** Adds the variance decrease of every split of one tree to `importances`. */
function growTree(
  columns: readonly Float64Array[],
  observed: Float64Array,
  rows: readonly number[],
  depth: number,
  importances: Float64Array
): void {
  const first = observed[rows[0]!]!;
  if (depth === 0 || rows.every((row) => observed[row] === first)) return;
  const split = bestSplit(columns, observed, rows);
  if (split === null) return;
  importances[split.feature]! += split.gain;
  growTree(columns, observed, split.left, depth - 1, importances);
  growTree(columns, observed, split.right, depth - 1, importances);
}

function resample(rows: number, rng: SeededRng): number[] {
  return Array.from({ length: rows }, () => rng.nextInt(rows)).sort((a, b) => a - b);
}

/**
 * Importance of every variable for a target: the share of the variance decrease that the
 * splits on it give, averaged over a random forest of regression trees. The shares sum
 * to 1, or are all 0 for a constant target.
 *
 * @example
 * ```ts
 * import { forestFeatureImportances } from '@danielsimonjr/mathts-functions';
 * const a = Float64Array.from([1, 2, 3, 4, 5, 6]);
 * const b = Float64Array.from([2, 1, 2, 1, 2, 1]);
 * const y = Float64Array.from([1, 1, 1, 9, 9, 9]);
 * forestFeatureImportances([a, b], y, { bootstrap: false }); // Float64Array [1, 0]
 * ```
 */
export function forestFeatureImportances(
  columns: readonly Float64Array[],
  observed: Float64Array,
  options: FeatureForestOptions = {}
): Float64Array {
  assertDataColumns('forestFeatureImportances', columns, observed.length, observed);
  const { trees = 100, maxDepth = 3, bootstrap = true, seed = 0 } = options;
  for (const [name, value] of Object.entries({ trees, maxDepth })) {
    if (!Number.isInteger(value) || value < 1) {
      throw new RangeError(
        `forestFeatureImportances: ${name} must be an integer >= 1, got ${String(value)}`
      );
    }
  }
  const rng = createSeededRng(seed).fork('forest');
  const rows = Array.from(observed.keys());
  const total = new Float64Array(columns.length);
  // Without resampling every tree is the same.
  for (let tree = 0; tree < (bootstrap ? trees : 1); tree += 1) {
    const importances = new Float64Array(columns.length);
    growTree(
      columns,
      observed,
      bootstrap ? resample(rows.length, rng) : rows,
      maxDepth,
      importances
    );
    const sum = importances.reduce((a, b) => a + b, 0);
    if (sum > 0) importances.forEach((value, i) => (total[i]! += value / sum));
  }
  const sum = total.reduce((a, b) => a + b, 0);
  return sum > 0 ? total.map((value) => value / sum) : total;
}

/**
 * Indices, in ascending order, of the `k` variables with the largest
 * {@link forestFeatureImportances}. All variables when there are at most `k`.
 *
 * @example
 * ```ts
 * import { selectKFeatures } from '@danielsimonjr/mathts-functions';
 * const useful = Float64Array.from([1, 2, 3, 4, 5, 6]);
 * const other = Float64Array.from([3, 1, 2, 3, 1, 2]);
 * selectKFeatures([other, useful], useful.map((v) => v * v), 1); // [1]
 * ```
 */
export function selectKFeatures(
  columns: readonly Float64Array[],
  observed: Float64Array,
  k: number,
  options: FeatureForestOptions = {}
): number[] {
  if (!Number.isInteger(k) || k < 1) {
    throw new RangeError(`selectKFeatures: k must be an integer >= 1, got ${String(k)}`);
  }
  const importances = forestFeatureImportances(columns, observed, options);
  return Array.from(importances.keys())
    .sort((a, b) => importances[b]! - importances[a]! || a - b)
    .slice(0, k)
    .sort((a, b) => a - b);
}
