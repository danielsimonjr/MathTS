import { type Distribution, type SampleWithRng, type f64 } from '../types.js';
import { _noIgnoredOptions } from '../arguments.js';
import { _resolveUniformRng } from '../sampling.js';
import { rvHistogram } from '../derived/rv-histogram.js';
import { smoothKernelDistribution, type SmoothKernelOptions } from '../derived/smooth-kernel.js';
import {
  assertOptions,
  empiricalDist,
  finiteSample,
  kernelMixtureDist,
  normalizedWeights,
  type EmpiricalDistOptions,
  type KernelMixtureOptions,
} from '../parametric-families/data-families.js';
import {
  findBinIndex,
  histcounts,
  type HistBinMethod,
} from '../../descriptive-measures/hist-detrend-ext.js';

/** Options of {@link histogramDist}. */
export interface HistogramDistOptions {
  /**
   * Bins: their number, the increasing edges, `{ width }`, `{ min, max, width }`, or a rule
   * (default `'scott'`). The rules are those of `histcounts`.
   */
  bins?:
    | number
    | ArrayLike<number>
    | { width: number; min?: number; max?: number }
    | Exclude<HistBinMethod, 'auto' | 'integers'>;
  /** Non-negative weight of each observation (default: equal weights). */
  weights?: ArrayLike<number>;
}

/** A histogram distribution with its bins. */
export interface HistogramDistribution extends Distribution {
  /** Edges of the bins. */
  readonly edges: readonly f64[];
  /** Probability of each bin. */
  readonly probabilities: readonly f64[];
}

/** Bin edges from the `bins` option. */
function histogramEdges(
  fn: string,
  data: readonly f64[],
  bins: NonNullable<HistogramDistOptions['bins']>
): f64[] {
  if (typeof bins === 'number') {
    if (!Number.isInteger(bins) || bins < 1) {
      throw new RangeError(`${fn}: the number of bins must be a positive integer`);
    }
    return [...histcounts(data, { numBins: bins }).edges];
  }
  if (typeof bins === 'string') {
    if (!['scott', 'fd', 'sturges', 'sqrt'].includes(bins)) {
      throw new TypeError(`${fn}: unknown rule '${bins}' (expected scott, fd, sturges, sqrt)`);
    }
    return [...histcounts(data, { binMethod: bins }).edges];
  }
  if (Array.isArray(bins) || ArrayBuffer.isView(bins)) {
    const edges = finiteSample(fn, bins, 'bins');
    if (edges.length < 2) throw new RangeError(`${fn}: bins must have at least 2 edges`);
    if (edges.some((e, i) => i > 0 && !(e > edges[i - 1]))) {
      throw new RangeError(`${fn}: the edges of the bins must increase`);
    }
    return edges;
  }
  if (typeof bins !== 'object' || bins === null || !('width' in bins)) {
    throw new TypeError(`${fn}: bins must be a number, edges, { width } or a rule name`);
  }
  for (const [key, value] of Object.entries(bins)) {
    if (!['width', 'min', 'max'].includes(key)) {
      throw new TypeError(`${fn}: unknown bins key '${key}'`);
    }
    if (value !== undefined && typeof value !== 'number') {
      throw new TypeError(`${fn}: bins.${key} must be a number`);
    }
  }
  const { width } = bins;
  if (!(width > 0) || !Number.isFinite(width)) {
    throw new RangeError(`${fn}: bins.width must be positive and finite`);
  }
  // Without limits the edges are multiples of the width that cover the data.
  const lo = bins.min ?? Math.floor(data.reduce((a, b) => Math.min(a, b)) / width) * width;
  const top = bins.max ?? data.reduce((a, b) => Math.max(a, b));
  const count = Math.max(
    1,
    bins.max === undefined
      ? Math.floor((top - lo) / width) + 1
      : Math.ceil((top - lo) / width - 1e-9)
  );
  if (!(top > lo) && bins.max !== undefined)
    throw new RangeError(`${fn}: bins.max must be above bins.min`);
  if (!(count <= 1e7)) throw new RangeError(`${fn}: more than 10,000,000 bins`);
  return Array.from({ length: count + 1 }, (_, i) => lo + i * width);
}

/**
 * Create the histogram distribution of a sample: the density is constant on each bin and
 * proportional to the total weight of the observations in it. A bin holds its left edge; the last
 * bin also holds its right edge. Observations outside the bins are left out.
 *
 * Wolfram: `HistogramDistribution[data, bspec]`. `rvHistogram` builds the same law from counts.
 * Wolfram rounds automatic bin widths to round numbers, which this function does not do.
 *
 * @param data - Finite observations, not empty
 * @param options - `bins` and `weights`
 * @returns A {@link HistogramDistribution}
 *
 * @example
 * ```ts
 * histogramDist([1, 2, 2, 4], { bins: [0, 2, 4] }).cdf(2); // 0.25
 * ```
 */
export function histogramDist(
  data: ArrayLike<number>,
  options: HistogramDistOptions = {}
): HistogramDistribution {
  const fn = 'histogramDist';
  _noIgnoredOptions(fn, arguments, 2);
  const values = finiteSample(fn, data);
  assertOptions(fn, options, ['bins', 'weights']);
  const weights = normalizedWeights(fn, options.weights, values.length);
  const edges = histogramEdges(fn, values, options.bins ?? 'scott');
  const counts = new Array<f64>(edges.length - 1).fill(0);
  values.forEach((v, i) => {
    const bin = findBinIndex(v, edges);
    if (bin >= 0) counts[bin] += weights[i];
  });
  const total = counts.reduce((a, b) => a + b, 0);
  if (!(total > 0)) throw new RangeError(`${fn}: no observation is inside the bins`);
  return Object.assign(rvHistogram([counts, edges]), {
    edges,
    probabilities: counts.map((c) => c / total),
  });
}

/** Options of {@link dataDist} for each representation. */
export interface DataDistOptions {
  /** Options of `empiricalDist`. */
  empirical: EmpiricalDistOptions;
  /** Options of {@link histogramDist}. */
  histogram: HistogramDistOptions;
  /** Options of `smoothKernelDistribution`. */
  smoothKernel: SmoothKernelOptions;
  /** Options of `kernelMixtureDist`. */
  kernelMixture: KernelMixtureOptions;
}

/** A distribution made from data, with the data that it represents. */
export interface DataDistribution extends Distribution {
  /** How the data are represented. */
  readonly representation: keyof DataDistOptions;
  /** Number of observations. */
  readonly sampleSize: number;
}

const REPRESENTATIONS: {
  [K in keyof DataDistOptions]: (data: number[], options?: DataDistOptions[K]) => Distribution;
} = {
  empirical: empiricalDist,
  histogram: histogramDist,
  smoothKernel: smoothKernelDistribution,
  kernelMixture: kernelMixtureDist,
};

/**
 * Create a distribution that represents a sample, in one of four ways: the empirical law, a
 * histogram, a smooth kernel estimate, or a mixture of kernels.
 *
 * Wolfram returns a `DataDistribution` object from `EmpiricalDistribution`,
 * `HistogramDistribution`, `SmoothKernelDistribution` and `KernelMixtureDistribution`; this function
 * is the common constructor.
 *
 * @param representation - `'empirical'`, `'histogram'`, `'smoothKernel'` or `'kernelMixture'`
 * @param data - Finite observations, not empty
 * @param options - Options of the constructor of that representation
 * @returns A {@link DataDistribution}
 *
 * @example
 * ```ts
 * dataDist('empirical', [1, 2, 2, 4]).cdf(2); // 0.75
 * ```
 */
export function dataDist<K extends keyof DataDistOptions>(
  representation: K,
  data: ArrayLike<number>,
  options?: DataDistOptions[K]
): DataDistribution {
  const fn = 'dataDist';
  _noIgnoredOptions(fn, arguments, 3);
  if (typeof representation !== 'string' || !Object.hasOwn(REPRESENTATIONS, representation)) {
    throw new TypeError(
      `${fn}: representation must be one of ${Object.keys(REPRESENTATIONS).join(', ')}`
    );
  }
  const values = finiteSample(fn, data);
  return Object.assign(REPRESENTATIONS[representation](values, options), {
    representation,
    sampleSize: values.length,
  });
}

/** A nested array of weights, one level per axis. */
export type NestedWeights = readonly number[] | readonly NestedWeights[];

/** A distribution on unordered categories. */
export interface CategoricalDistribution<T> {
  /** The categories. */
  readonly categories: readonly T[];
  /** Probability of each category, in the order of `categories`. */
  readonly probabilities: readonly f64[];
  /** Most probable category (the first one of several). */
  readonly mode: T;
  /** Probability of a category; 0 for a value that is not a category. */
  pmf: (category: T) => f64;
  /** Log probability of a category. */
  logpmf: (category: T) => f64;
  /** Entropy in nats. */
  entropy: () => f64;
  /** One draw, or `count` draws, with a uniform source or a `Generator`. */
  sampleWith: { (rng: SampleWithRng): T; (rng: SampleWithRng, count: number): T[] };
}

/** A joint distribution on tuples of categories, one from each axis. */
export interface JointCategoricalDistribution<T> extends CategoricalDistribution<readonly T[]> {
  /** Categories of each axis. */
  readonly axes: readonly (readonly T[])[];
  /** Law of the category on one axis. */
  marginal: (axis: number) => CategoricalDistribution<T>;
  /** Law of the category on `axis` when the categories of the other axes are `given`. */
  conditional: (axis: number, given: readonly T[]) => CategoricalDistribution<T>;
}

/** Build the common members from the categories and their weights. */
function categoricalLaw<T>(
  fn: string,
  categories: readonly T[],
  weights: readonly f64[],
  indexOf: (category: T) => number
): CategoricalDistribution<T> {
  const probabilities = normalizedWeights(fn, weights, categories.length);
  let top = 0;
  probabilities.forEach((p, i) => {
    if (p > probabilities[top]) top = i;
  });
  const pmf = (category: T): f64 => probabilities[indexOf(category)] ?? 0;
  const cumulative = new Float64Array(probabilities.length);
  let sum = 0;
  let last = 0;
  probabilities.forEach((p, i) => {
    cumulative[i] = sum += p;
    if (p > 0) last = i;
  });
  const draw = (uniform: () => number): T => {
    const u = uniform();
    let lo = 0;
    let hi = last;
    while (lo < hi) {
      const mid = (lo + hi) >> 1;
      if (u < cumulative[mid]) hi = mid;
      else lo = mid + 1;
    }
    return categories[lo];
  };
  function sampleWith(rng: SampleWithRng): T;
  function sampleWith(rng: SampleWithRng, count: number): T[];
  function sampleWith(rng: SampleWithRng, count?: number): T | T[] {
    const uniform = _resolveUniformRng(rng);
    if (count === undefined) return draw(uniform);
    if (!Number.isSafeInteger(count) || count < 0) {
      throw new RangeError(`${fn}: count must be a non-negative integer`);
    }
    return Array.from({ length: count }, () => draw(uniform));
  }
  return {
    categories,
    probabilities,
    mode: categories[top],
    pmf,
    logpmf: (category) => Math.log(pmf(category)),
    entropy: () => probabilities.reduce((h, p) => (p > 0 ? h - p * Math.log(p) : h), 0),
    sampleWith,
  };
}

/** Index of each category; the categories must be distinct. */
function categoryIndex<T>(fn: string, categories: readonly T[]): Map<T, number> {
  if (categories.length === 0) throw new RangeError(`${fn}: there must be at least 1 category`);
  const index = new Map(categories.map((c, i) => [c, i] as const));
  if (index.size !== categories.length) {
    throw new RangeError(`${fn}: the categories must be distinct`);
  }
  return index;
}

/**
 * Create a categorical distribution: a law on a finite set of labels without an order.
 *
 * Wolfram: `CategoricalDistribution[{c1, c2, ...}, {w1, w2, ...}]`; for several axes
 * `CategoricalDistribution[{axis1, axis2, ...}, weights]`, here
 * {@link jointCategoricalDist}.
 *
 * @param categories - Distinct labels of any type
 * @param weights - Non-negative weight of each category, scaled to the sum 1 (default: equal)
 * @returns A {@link CategoricalDistribution}
 *
 * @example
 * ```ts
 * categoricalDist(['red', 'green'], [1, 3]).pmf('green'); // 0.75
 * ```
 */
export function categoricalDist<T>(
  categories: readonly T[],
  weights?: ArrayLike<number>
): CategoricalDistribution<T> {
  const fn = 'categoricalDist';
  _noIgnoredOptions(fn, arguments, 2);
  if (!Array.isArray(categories)) throw new TypeError(`${fn}: categories must be an array`);
  const index = categoryIndex(fn, categories);
  return categoricalLaw(
    fn,
    [...categories],
    normalizedWeights(fn, weights, categories.length),
    (c) => index.get(c) ?? -1
  );
}

/**
 * Create the joint distribution of several categorical variables from a table of weights.
 *
 * Wolfram: `CategoricalDistribution[{axis1, axis2, ...}, weights]`.
 *
 * @param axes - The distinct labels of each axis (1 or more axes)
 * @param weights - Nested array of non-negative weights: `weights[i][j]...` belongs to
 *   `[axes[0][i], axes[1][j], ...]` (default: equal weights)
 * @returns A {@link JointCategoricalDistribution}
 *
 * @example
 * ```ts
 * const d = jointCategoricalDist([['a', 'b'], ['x', 'y']], [[1, 2], [3, 4]]);
 * d.pmf(['b', 'x']); // 0.3
 * d.marginal(0).pmf('b'); // 0.7
 * ```
 */
export function jointCategoricalDist<T>(
  axes: readonly (readonly T[])[],
  weights?: NestedWeights
): JointCategoricalDistribution<T> {
  const fn = 'jointCategoricalDist';
  _noIgnoredOptions(fn, arguments, 2);
  if (!Array.isArray(axes) || axes.length === 0 || !axes.every((a) => Array.isArray(a))) {
    throw new TypeError(`${fn}: axes must be a non-empty array of arrays`);
  }
  const indexes = axes.map((axis) => categoryIndex(fn, axis));
  const size = axes.reduce((n, axis) => n * axis.length, 1);
  if (size > 1e7) throw new RangeError(`${fn}: the table has more than 10,000,000 cells`);
  const flat: number[] = [];
  const flatten = (node: unknown, depth: number): void => {
    if (depth === axes.length) {
      if (typeof node !== 'number') throw new TypeError(`${fn}: the weights must be numbers`);
      flat.push(node);
      return;
    }
    if (!Array.isArray(node) || node.length !== axes[depth].length) {
      throw new RangeError(`${fn}: the shape of weights must match the lengths of the axes`);
    }
    for (const child of node) flatten(child, depth + 1);
  };
  if (weights !== undefined) flatten(weights, 0);
  const tuple = (cell: number): T[] => {
    const out = new Array<T>(axes.length);
    for (let a = axes.length - 1; a >= 0; a--) {
      out[a] = axes[a][cell % axes[a].length];
      cell = Math.floor(cell / axes[a].length);
    }
    return out;
  };
  const cellOf = (labels: readonly T[]): number => {
    if (!Array.isArray(labels) || labels.length !== axes.length) {
      throw new RangeError(`${fn}: a category must have ${axes.length} labels`);
    }
    let cell = 0;
    for (let a = 0; a < axes.length; a++) {
      const i = indexes[a].get(labels[a]);
      if (i === undefined) return -1;
      cell = cell * axes[a].length + i;
    }
    return cell;
  };
  const law = categoricalLaw<readonly T[]>(
    fn,
    Array.from({ length: size }, (_, cell) => tuple(cell)),
    weights === undefined ? new Array<number>(size).fill(1) : flat,
    cellOf
  );
  const axisArg = (axis: number): number => {
    if (!Number.isInteger(axis) || axis < 0 || axis >= axes.length) {
      throw new RangeError(`${fn}: axis must be an integer from 0 to ${axes.length - 1}`);
    }
    return axis;
  };
  return {
    ...law,
    axes,
    marginal: (axis) => {
      const a = axisArg(axis);
      const sums = new Array<number>(axes[a].length).fill(0);
      law.categories.forEach((labels, cell) => {
        sums[indexes[a].get(labels[a]) ?? 0] += law.probabilities[cell];
      });
      return categoricalDist(axes[a], sums);
    },
    conditional: (axis, given) => {
      const a = axisArg(axis);
      if (!Array.isArray(given) || given.length !== axes.length - 1) {
        throw new RangeError(`${fn}: given must have ${axes.length - 1} labels`);
      }
      const row = axes[a].map((label) => law.pmf([...given.slice(0, a), label, ...given.slice(a)]));
      return categoricalDist(axes[a], row);
    },
  };
}
