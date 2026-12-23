import { assertOptions } from '../families/parametric-families/data-families.js';
import { normalSfStd } from '../families/family-core/tail-math.js';
import { readAlpha, type TestDecision } from '../matlab-procedures/location-scale-tests.js';
import { streamOf, type StreamOptions } from '../matlab-procedures/random-stream.js';
import {
  columnScale,
  joinSamples,
  readCountUpTo,
  shuffle,
  type JoinedSamples,
} from './two-sample-data.js';

/** Distances of {@link knntest}. */
export type KnntestDistance = 'seuclidean' | 'euclidean' | 'cityblock' | 'hamming' | 'goodall3';

/** Options of {@link knntest}. */
export interface KnntestOptions extends StreamOptions {
  /** Significance level (default 0.05). */
  alpha?: number;
  /** Number of nearest neighbors of each row (default 5, or fewer for a small sample). */
  numNeighbors?: number;
  /**
   * Distance of two rows. The default is `'seuclidean'` for continuous variables, `'hamming'` for
   * categorical ones and `'goodall3'` for a mixture.
   */
  distance?: KnntestDistance;
  /** Column indices (from 0) of the variables whose values are labels. */
  categoricalVariables?: readonly number[];
  /**
   * Use this number of random permutations for the p-value. By default the p-value comes from the
   * normal limit of the statistic, with its exact permutation mean and variance.
   */
  numPermutations?: number;
}

/** Result of {@link knntest}. */
export interface KnntestResult extends TestDecision {
  /** Share of the nearest neighbors that belong to the same sample as their row. */
  statistic: number;
  /** Mean of the statistic over all permutations of the rows. */
  expected: number;
  /** Standard deviation of the statistic over all permutations of the rows. */
  standardDeviation: number;
}

/** The distance function of two rows. */
function rowDistance(
  { rows, categorical }: JoinedSamples,
  kind: KnntestDistance
): (a: readonly number[], b: readonly number[]) => number {
  const p = categorical.length;
  const mean = (f: (j: number) => number): number => {
    let s = 0;
    for (let j = 0; j < p; j++) s += f(j);
    return s / p;
  };
  if (kind === 'hamming') return (a, b) => mean((j) => Number(a[j] !== b[j]));
  if (kind === 'goodall3') {
    const total = rows.length;
    // Two equal labels are the closer, the rarer the label is.
    const parts = categorical.map((c, j) => {
      if (!c) {
        const values = rows.map((r) => r[j]);
        const range = values.reduce((s, v) => Math.max(s, v), -Infinity) - Math.min(...values);
        return (u: number, v: number): number => (range > 0 ? Math.abs(u - v) / range : 0);
      }
      const counts = new Map<number, number>();
      for (const r of rows) counts.set(r[j], (counts.get(r[j]) ?? 0) + 1);
      return (u: number, v: number): number => {
        const f = counts.get(u) ?? 0;
        return u === v ? (f * (f - 1)) / (total * (total - 1)) : 1;
      };
    });
    return (a, b) => mean((j) => parts[j](a[j], b[j]));
  }
  if (kind === 'cityblock') return (a, b) => p * mean((j) => Math.abs(a[j] - b[j]));
  const scales = categorical.map((_, j) =>
    kind === 'seuclidean' ? columnScale(rows, j).scale : 1
  );
  return (a, b) => Math.sqrt(p * mean((j) => ((a[j] - b[j]) / scales[j]) ** 2));
}

const KINDS: readonly KnntestDistance[] = [
  'seuclidean',
  'euclidean',
  'cityblock',
  'hamming',
  'goodall3',
];

/** `a (a - 1) ... (a - k + 1)`. */
function falling(a: number, k: number): number {
  let out = 1;
  for (let i = 0; i < k; i++) out *= a - i;
  return out;
}

/** Mean and variance, over all label permutations, of the number of edges inside a sample. */
function permutationMoments(
  neighbors: readonly Int32Array[],
  m: number,
  n: number
): { mean: number; variance: number } {
  const size = m + n;
  const k = neighbors[0].length;
  const edges = size * k;
  const degree = new Float64Array(size).fill(k);
  let mutual = 0;
  neighbors.forEach((list, i) => {
    for (const j of list) {
      degree[j]++;
      if (neighbors[j].includes(i)) mutual++;
    }
  });
  const two = (falling(m, 2) + falling(n, 2)) / falling(size, 2);
  const three = (falling(m, 3) + falling(n, 3)) / falling(size, 3);
  const four =
    (falling(m, 4) + falling(n, 4) + 2 * falling(m, 2) * falling(n, 2)) / falling(size, 4);
  // Ordered pairs of edges with the same two ends, with one common end, and with none.
  const same = edges + mutual;
  const joined = degree.reduce((s, v) => s + v * v, 0) - 2 * same;
  const apart = edges * edges - same - joined;
  const mean = edges * two;
  // `four` has a zero denominator only for 3 rows, and `joinSamples` asks for at least 4.
  return { mean, variance: same * two + joined * three + apart * four - mean * mean };
}

/**
 * Two-sample test with nearest neighbors (MATLAB `knntest`; Schilling 1986, Henze 1988). The rows
 * of both samples are joined, and the statistic is the share of the `k` nearest neighbors of all
 * rows that come from the same sample as the row. It is large when the samples have different
 * distributions.
 *
 * @param X - First sample, one row per observation; rows with NaN are left out
 * @param Y - Second sample
 * @param options - Neighbors, distance, categorical variables, significance level and permutations
 *
 * @example
 * ```ts
 * knntest([[0], [1], [2]], [[10], [11], [12]], { numNeighbors: 1 }).statistic; // 1
 * ```
 */
export function knntest(
  X: readonly (readonly number[])[],
  Y: readonly (readonly number[])[],
  options: KnntestOptions = {}
): KnntestResult {
  const fn = 'knntest';
  assertOptions(fn, options, [
    'alpha',
    'numNeighbors',
    'distance',
    'categoricalVariables',
    'numPermutations',
    'stream',
    'seed',
  ]);
  const alpha = readAlpha(fn, options.alpha);
  const data = joinSamples(fn, X, Y, options.categoricalVariables);
  const { rows, m, n, categorical } = data;
  const size = m + n;
  const k = readCountUpTo(
    fn,
    'numNeighbors',
    options.numNeighbors ?? Math.min(5, size - 1),
    size - 1
  );
  const labels = categorical.filter(Boolean).length;
  const kind =
    options.distance ??
    (labels === 0 ? 'seuclidean' : labels === categorical.length ? 'hamming' : 'goodall3');
  if (!KINDS.includes(kind)) throw new TypeError(`${fn}: distance must be ${KINDS.join(', ')}`);
  if (labels > 0 && kind !== 'hamming' && kind !== 'goodall3') {
    throw new RangeError(`${fn}: categorical variables need the distance 'hamming' or 'goodall3'`);
  }
  const distance = rowDistance(data, kind);
  // Among equal distances the row that comes first is the nearer one.
  const neighbors = rows.map((a, i) => {
    const d = Float64Array.from(rows, (b) => distance(a, b));
    const order = Array.from(rows.keys()).filter((j) => j !== i);
    order.sort((u, v) => d[u] - d[v] || u - v);
    return Int32Array.from(order.slice(0, k));
  });
  const inside = (label: Float64Array): number =>
    neighbors.reduce((s, list, i) => {
      for (const j of list) if (label[i] === label[j]) s++;
      return s;
    }, 0);
  const label = Float64Array.from({ length: size }, (_, i) => Number(i < m));
  const observed = inside(label);
  const { mean, variance } = permutationMoments(neighbors, m, n);
  const edges = size * k;
  const deviation = Math.sqrt(Math.max(0, variance));
  let pValue: number;
  if (options.numPermutations === undefined) {
    // With all other rows as neighbors the statistic is constant.
    pValue = deviation > 1e-9 * edges ? normalSfStd((observed - mean) / deviation) : 1;
  } else {
    const count = readCountUpTo(fn, 'numPermutations', options.numPermutations, 1e7);
    const gen = streamOf(fn, options);
    let atLeast = 1;
    for (let i = 0; i < count; i++) {
      shuffle(label, () => gen.random());
      if (inside(label) >= observed) atLeast++;
    }
    pValue = atLeast / (count + 1);
  }
  return {
    h: pValue <= alpha,
    pValue,
    statistic: observed / edges,
    expected: mean / edges,
    standardDeviation: deviation / edges,
  };
}
