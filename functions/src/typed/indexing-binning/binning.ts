/** Counts and lists of values in bins, and bin edges (`#1612`). */
import { histogram, quantile } from '@danielsimonjr/mathts-statistics';
import { std } from '@danielsimonjr/mathts-arithmetic/internal';
import { assertAllocSize } from '../../shared/limits.js';
import {
  arrayShapeSize,
  assertFlatRealNumbers,
  assertInt,
  assertNonNegInt,
  assertOptionalBoolean,
  assertOptionalPlainOptions,
  isPlainOptionsRecord,
  reshapeFlat,
  toFlatNd,
  type ArrayOpsInput,
  type NestedValues,
} from '../array-ops/helpers.js';

/** Options of {@link bincount}. */
export interface BincountOptions {
  /** One weight per value. The result holds sums of weights instead of counts. */
  weights?: ArrayOpsInput;
  /** Smallest number of bins in the result (default 0). */
  minlength?: number;
}

/** Rules that choose a number of bins from the data (`numpy.histogram_bin_edges`). */
export type BinEstimator =
  'auto' | 'fd' | 'doane' | 'scott' | 'stone' | 'rice' | 'sturges' | 'sqrt';

/** Options of {@link histogram2d} and {@link histogramdd}. */
export interface HistogramNdOptions {
  /** `[min, max]` per axis. `null` or a missing entry takes the range of the data. */
  range?: readonly (readonly [number, number] | null | undefined)[];
  /** Give the probability density in each bin instead of the count. */
  density?: boolean;
  /** One weight per point. */
  weights?: ArrayOpsInput;
}

/** Bins of one axis: a number of equal bins, or the edges. */
export type AxisBins = number | readonly number[] | Float64Array;

/** Result of {@link histogramdd}. */
export interface HistogramNdResult {
  /** Nested counts, sums of weights or densities, one level per axis. */
  counts: NestedValues<number>;
  /** The edges of each axis. */
  edges: number[][];
}

/** Result of {@link histogram2d}. */
export interface Histogram2dResult {
  /** `counts[i][j]` belongs to bin `i` of `x` and bin `j` of `y`. */
  counts: number[][];
  /** Edges along `x`. */
  xEdges: number[];
  /** Edges along `y`. */
  yEdges: number[];
}

/** Read real numbers of any rank in row-major order. */
function realValues(fn: string, value: unknown): number[] {
  return assertFlatRealNumbers(fn, toFlatNd(fn, value).data);
}

/** Read a vector of real numbers. */
function realVector(fn: string, name: string, value: unknown): number[] {
  const { shape, data } = toFlatNd(fn, value);
  if (shape.length !== 1) throw new RangeError(`${fn}: ${name} must be one-dimensional`);
  return assertFlatRealNumbers(fn, data);
}

function rejectUnknown(fn: string, opts: object, keys: readonly string[]): void {
  for (const key of Object.keys(opts)) {
    if (!keys.includes(key)) throw new TypeError(`${fn}: unknown option "${key}"`);
  }
}

/**
 * Count the occurrences of each non-negative integer (`numpy.bincount`).
 *
 * @param x - Vector of non-negative integers.
 * @param options - `{ weights, minlength }`.
 * @returns `out[n]` is the count of `n`, or the sum of its weights. The length is
 * `max(max(x) + 1, minlength)`.
 * @throws RangeError for a negative value or weights of another length.
 * @example bincount([0, 1, 1, 3]) // [1, 2, 0, 1]
 * @example bincount([0, 1, 1], { weights: [0.3, 0.5, 0.2] }) // [0.3, 0.7]
 */
export function bincount(x: ArrayOpsInput, options?: BincountOptions): number[] {
  const fn = 'bincount';
  const opts = assertOptionalPlainOptions(fn, options) ?? {};
  rejectUnknown(fn, opts, ['weights', 'minlength']);
  const minlength = assertNonNegInt(fn, 'minlength', opts.minlength ?? 0);
  const values = realVector(fn, 'x', x).map((v) => assertNonNegInt(fn, 'x', v));
  const weights = opts.weights === undefined ? null : realVector(fn, 'weights', opts.weights);
  if (weights !== null && weights.length !== values.length) {
    throw new RangeError(`${fn}: weights and x must have the same length`);
  }
  const length = values.reduce((n, v) => Math.max(n, v + 1), minlength);
  assertAllocSize(fn, [length]);
  const out = new Array<number>(length).fill(0);
  values.forEach((v, i) => {
    out[v] += weights === null ? 1 : weights[i];
  });
  return out;
}

/** Number of increasing `edges` that come before `x`. NaN sorts last, as in NumPy. */
function edgesBefore(edges: readonly number[], x: number, inclusive: boolean): number {
  let lo = 0;
  let hi = edges.length;
  while (lo < hi) {
    const mid = (lo + hi) >>> 1;
    const edge = edges[mid];
    if (Number.isNaN(x) || (inclusive ? edge <= x : edge < x)) lo = mid + 1;
    else hi = mid;
  }
  return lo;
}

/**
 * Index of the bin that holds each value (`numpy.digitize`).
 *
 * For increasing bins the index `i` satisfies `bins[i-1] <= x < bins[i]`, and with `right: true`
 * `bins[i-1] < x <= bins[i]`. For decreasing bins it satisfies `bins[i-1] > x >= bins[i]`, and with
 * `right: true` `bins[i-1] >= x > bins[i]`. A value beyond the bins gives 0 or `bins.length`.
 *
 * @param x - Values of any rank.
 * @param bins - Vector of edges that increases or decreases monotonically.
 * @param options - `{ right }` (default `false`), or the boolean itself.
 * @returns Indices with the shape of `x`.
 * @throws RangeError when the bins are not monotonic.
 * @example digitize([0.2, 6.4, 3.0, 1.6], [0, 1, 2.5, 4, 10]) // [1, 4, 3, 2]
 */
export function digitize(
  x: ArrayOpsInput,
  bins: readonly number[] | Float64Array,
  options: boolean | { right?: boolean } = false
): NestedValues<number> {
  const fn = 'digitize';
  if (isPlainOptionsRecord(options)) rejectUnknown(fn, options, ['right']);
  const right = assertOptionalBoolean(
    fn,
    'right',
    isPlainOptionsRecord(options) ? options.right : options,
    false
  );
  const { shape, data } = toFlatNd(fn, x);
  const values = assertFlatRealNumbers(fn, data);
  const edges = realVector(fn, 'bins', bins);
  const steps = edges.slice(1).map((edge, i) => edge - edges[i]);
  const increasing = steps.every((s) => s >= 0);
  if (!increasing && !steps.every((s) => s <= 0)) {
    throw new RangeError(`${fn}: bins must be monotonically increasing or decreasing`);
  }
  if (edges.some(Number.isNaN)) throw new RangeError(`${fn}: bins must not contain NaN`);
  const ascending = increasing ? edges : [...edges].reverse();
  return reshapeFlat(
    shape,
    values.map((v) => {
      const before = edgesBefore(ascending, v, !right);
      return increasing ? before : edges.length - before;
    })
  );
}

/** The outer edges of equal bins. A range of zero width becomes one of width 1. */
function outerEdges(
  fn: string,
  values: readonly number[],
  range: readonly [number, number] | null | undefined
): [number, number] {
  let lo = 0;
  let hi = 1;
  if (range !== undefined && range !== null) {
    if (!Array.isArray(range) || range.length !== 2 || range.some((r) => typeof r !== 'number')) {
      throw new TypeError(`${fn}: range must be a pair [min, max]`);
    }
    [lo, hi] = range as [number, number];
    if (lo > hi) throw new RangeError(`${fn}: max must be larger than min in range`);
  } else if (values.length > 0) {
    // A NaN makes both ends NaN, so the test below reports it.
    lo = values.reduce((m, v) => Math.min(m, v), Infinity);
    hi = values.reduce((m, v) => Math.max(m, v), -Infinity);
  }
  if (!Number.isFinite(lo) || !Number.isFinite(hi)) {
    throw new RangeError(`${fn}: the range [${lo}, ${hi}] is not finite`);
  }
  return lo === hi ? [lo - 0.5, hi + 0.5] : [lo, hi];
}

/** `count + 1` equally spaced edges. */
function equalEdges(fn: string, lo: number, hi: number, count: number): number[] {
  assertAllocSize(fn, [count + 1]);
  const width = (hi - lo) / count;
  const edges = Array.from({ length: count + 1 }, (_, i) => (i === count ? hi : lo + i * width));
  if (edges.some((edge, i) => i > 0 && !(edge > edges[i - 1]))) {
    throw new RangeError(`${fn}: too many bins for the data range (${count})`);
  }
  return edges;
}

/** Validate a given vector of edges. */
function givenEdges(fn: string, bins: unknown): number[] {
  const edges = realVector(fn, 'bins', bins);
  if (edges.some((edge, i) => Number.isNaN(edge) || (i > 0 && edge < edges[i - 1]))) {
    throw new RangeError(`${fn}: bins must increase monotonically`);
  }
  return edges;
}

/** Bin width of each estimator for non-empty data. 0 stands for a single bin. */
const BIN_WIDTHS: Readonly<
  Record<BinEstimator, (x: number[], range: [number, number], spread: number) => number>
> = {
  sqrt: (x, _, spread) => spread / Math.sqrt(x.length),
  sturges: (x, _, spread) => spread / (Math.log2(x.length) + 1),
  rice: (x, _, spread) => spread / (2 * x.length ** (1 / 3)),
  scott: (x) => ((24 * Math.sqrt(Math.PI)) / x.length) ** (1 / 3) * populationStd(x),
  fd: (x) => {
    const [upper, lower] = quantile(x, [0.75, 0.25]);
    return 2 * (upper - lower) * x.length ** (-1 / 3);
  },
  auto: (x, range, spread) => {
    const fd = BIN_WIDTHS.fd(x, range, spread);
    const root = BIN_WIDTHS.sqrt(x, range, spread);
    return Math.min(Math.max(fd, root / 2), BIN_WIDTHS.sturges(x, range, spread));
  },
  doane: (x, _, spread) => {
    const n = x.length;
    const sigma = n > 2 ? populationStd(x) : 0;
    if (!(sigma > 0)) return 0;
    const mean = x.reduce((s, v) => s + v, 0) / n;
    const g1 = x.reduce((s, v) => s + ((v - mean) / sigma) ** 3, 0) / n;
    const sg1 = Math.sqrt((6 * (n - 2)) / ((n + 1) * (n + 3)));
    return spread / (1 + Math.log2(n) + Math.log2(1 + Math.abs(g1) / sg1));
  },
  stone: (x, range, spread) => {
    const n = x.length;
    if (n <= 1 || spread === 0) return 0;
    // Cross-validated estimate of the integrated squared error for each number of bins.
    let best = Infinity;
    let bins = 1;
    const limit = Math.max(100, Math.floor(Math.sqrt(n)));
    for (let count = 1; count <= limit; count++) {
      const shares = histogram(x, count, { range }).counts.map((c) => c / n);
      const norm = shares.reduce((s, p) => s + p * p, 0);
      const risk = (2 - (n + 1) * norm) / (spread / count);
      if (risk < best) {
        best = risk;
        bins = count;
      }
    }
    return spread / bins;
  },
};

function populationStd(x: number[]): number {
  return std(x, 'uncorrected') as number;
}

/**
 * The edges that a histogram of the data would use (`numpy.histogram_bin_edges`).
 *
 * @param a - Real data of any rank.
 * @param bins - Number of equal bins (default 10), the edges themselves, or the name of an
 * estimator: `'auto'`, `'fd'`, `'doane'`, `'scott'`, `'stone'`, `'rice'`, `'sturges'` or `'sqrt'`.
 * NumPy never makes a bin of integer data narrower than 1; JavaScript has no integer arrays, so
 * this function treats all data as real.
 * @param options - `{ range }`: `[min, max]` of the bins. An estimator ignores data outside it.
 * @returns The increasing edges, one more than the number of bins.
 * @throws RangeError when the range is not finite, or for an unknown estimator.
 * @example histogramBinEdges([0, 0, 0, 1, 2, 3, 3, 4, 5], 5) // [0, 1, 2, 3, 4, 5]
 */
export function histogramBinEdges(
  a: ArrayOpsInput,
  bins: AxisBins | BinEstimator = 10,
  options?: { range?: readonly [number, number] }
): number[] {
  const fn = 'histogramBinEdges';
  const opts = assertOptionalPlainOptions(fn, options) ?? {};
  rejectUnknown(fn, opts, ['range']);
  const range = opts.range as [number, number] | undefined;
  const values = realValues(fn, a);
  if (typeof bins !== 'number' && typeof bins !== 'string') return givenEdges(fn, bins);
  const [lo, hi] = outerEdges(fn, values, range);
  if (typeof bins === 'number') {
    const count = assertInt(fn, 'bins', bins);
    if (count < 1) throw new RangeError(`${fn}: bins must be positive`);
    return equalEdges(fn, lo, hi, count);
  }
  if (!Object.hasOwn(BIN_WIDTHS, bins)) {
    throw new RangeError(`${fn}: "${bins}" is not a valid estimator for bins`);
  }
  const inside = values.filter((v) => v >= lo && v <= hi);
  if (inside.length === 0) return equalEdges(fn, lo, hi, 1);
  const [min, max] = [Math.min, Math.max].map((pick) =>
    inside.reduce((m, v) => pick(m, v), inside[0])
  );
  const width = BIN_WIDTHS[bins](inside, [lo, hi], max - min);
  return equalEdges(fn, lo, hi, width > 0 ? Math.ceil((hi - lo) / width) : 1);
}

/** Shared core of the histograms: `points` holds one coordinate vector per axis. */
function countPoints(
  fn: string,
  points: readonly (readonly number[])[],
  size: number,
  bins: readonly unknown[],
  options: HistogramNdOptions | undefined
): { shape: number[]; flat: number[]; edges: number[][] } {
  const opts = assertOptionalPlainOptions(fn, options) ?? {};
  rejectUnknown(fn, opts, ['range', 'density', 'weights']);
  const density = assertOptionalBoolean(fn, 'density', opts.density, false);
  const weights = opts.weights === undefined ? null : realVector(fn, 'weights', opts.weights);
  if (weights !== null && weights.length !== size) {
    throw new RangeError(`${fn}: expected ${size} weights, got ${weights.length}`);
  }
  const ranges = (opts.range ?? []) as readonly (readonly [number, number] | null)[];
  if (!Array.isArray(ranges) || (opts.range !== undefined && ranges.length !== points.length)) {
    throw new RangeError(`${fn}: range must have one entry per axis`);
  }
  const edges = points.map((values, d) => {
    const spec = bins[d];
    if (typeof spec !== 'number') return givenEdges(fn, spec);
    const count = assertInt(fn, 'bins', spec);
    if (count < 1) throw new RangeError(`${fn}: bins must be positive`);
    return equalEdges(fn, ...outerEdges(fn, values, ranges[d]), count);
  });
  const shape = edges.map((e) => Math.max(0, e.length - 1));
  assertAllocSize(fn, shape);
  const flat = new Array<number>(arrayShapeSize(shape)).fill(0);
  for (let i = 0; i < size; i++) {
    let position = 0;
    for (let d = 0; d < points.length && position >= 0; d++) {
      const x = points[d][i];
      const e = edges[d];
      // The last bin holds its upper edge.
      const bin = x === e[e.length - 1] ? e.length - 2 : edgesBefore(e, x, true) - 1;
      position = bin < 0 || bin >= shape[d] ? -1 : position * shape[d] + bin;
    }
    if (position >= 0) flat[position] += weights === null ? 1 : weights[i];
  }
  if (density) {
    const total = flat.reduce((s, c) => s + c, 0);
    for (let k = 0; k < flat.length; k++) {
      let volume = 1;
      let rest = k;
      for (let d = shape.length - 1; d >= 0; d--) {
        const bin = rest % shape[d];
        rest = Math.floor(rest / shape[d]);
        volume *= edges[d][bin + 1] - edges[d][bin];
      }
      flat[k] = flat[k] / volume / total;
    }
  }
  return { shape, flat, edges };
}

/**
 * Histogram of points in any number of dimensions (`numpy.histogramdd`).
 *
 * @param sample - One row of coordinates per point.
 * @param bins - Number of equal bins for every axis (default 10), or one entry per axis: a number
 * or the edges. The last bin of an axis includes its upper edge; points outside are left out.
 * @param options - `{ range, density, weights }`.
 * @returns `{ counts, edges }`.
 * @throws RangeError when an automatic range is not finite, or an argument has the wrong length.
 * @example histogramdd([[0, 0], [1, 1], [1, 1]], 2).counts // [[1, 0], [0, 2]]
 */
export function histogramdd(
  sample: ArrayOpsInput,
  bins: number | readonly AxisBins[] = 10,
  options?: HistogramNdOptions
): HistogramNdResult {
  const fn = 'histogramdd';
  const { shape, data } = toFlatNd(fn, sample);
  if (shape.length !== 2) throw new RangeError(`${fn}: sample must have one row per point`);
  const [size, ndim] = shape;
  const values = assertFlatRealNumbers(fn, data);
  const points = Array.from({ length: ndim }, (_, d) =>
    Array.from({ length: size }, (__, i) => values[i * ndim + d])
  );
  const perAxis = typeof bins === 'number' ? points.map(() => bins) : bins;
  if (!Array.isArray(perAxis) || perAxis.length !== ndim) {
    throw new RangeError(`${fn}: bins must be a number or have one entry for each of ${ndim} axes`);
  }
  const result = countPoints(fn, points, size, perAxis, options);
  return { counts: reshapeFlat(result.shape, result.flat), edges: result.edges };
}

/**
 * Histogram of two samples (`numpy.histogram2d`).
 *
 * @param x - Coordinates along the first axis of the result.
 * @param y - Coordinates along the second axis, as many as in `x`.
 * @param bins - Number of equal bins for both axes (default 10), a pair with one entry per axis
 * (a number or the edges), or a vector of any other length than 2 with the edges for both.
 * @param options - `{ range, density, weights }`.
 * @returns `{ counts, xEdges, yEdges }`.
 * @example histogram2d([0, 1, 1], [0, 1, 1], 2).counts // [[1, 0], [0, 2]]
 */
export function histogram2d(
  x: ArrayOpsInput,
  y: ArrayOpsInput,
  bins: AxisBins | readonly [AxisBins, AxisBins] = 10,
  options?: HistogramNdOptions
): Histogram2dResult {
  const fn = 'histogram2d';
  const points = [realVector(fn, 'x', x), realVector(fn, 'y', y)];
  if (points[0].length !== points[1].length) {
    throw new RangeError(`${fn}: x and y must have the same length`);
  }
  const pair = Array.isArray(bins) && bins.length === 2 ? bins : [bins, bins];
  const { shape, flat, edges } = countPoints(fn, points, points[0].length, pair, options);
  return {
    counts: reshapeFlat(shape, flat) as number[][],
    xEdges: edges[0],
    yEdges: edges[1],
  };
}

/** A Wolfram bin specification: a width, `[min, max, width]`, or `[[b1, b2, ...]]`. */
export type BinSpecification =
  number | readonly [min: number, max: number, width: number] | readonly [readonly number[]];

/** The edges of a Wolfram bin specification for the values of one coordinate. */
function wolframEdges(values: readonly number[], spec: BinSpecification): number[] {
  const fn = 'BinLists';
  const steps = (count: number, edge: (i: number) => number): number[] => {
    assertAllocSize(fn, [count + 1]);
    return Array.from({ length: count + 1 }, (_, i) => edge(i));
  };
  const positive = (width: unknown): number => {
    if (typeof width !== 'number') throw new TypeError(`${fn}: the bin width must be a number`);
    if (!(width > 0 && width < Infinity)) {
      throw new RangeError(`${fn}: the bin width must be positive and finite`);
    }
    return width;
  };
  if (typeof spec === 'number') {
    const width = positive(spec);
    if (values.length === 0) return [];
    const [min, max] = [Math.min, Math.max].map((pick) =>
      values.reduce((m, v) => pick(m, v), values[0])
    );
    if (!Number.isFinite(max - min))
      throw new RangeError(`${fn}: the range of the data is not finite`);
    // Bins start at multiples of the width.
    const first = Math.floor(min / width);
    return steps(Math.floor(max / width) + 1 - first, (i) => (first + i) * width);
  }
  if (Array.isArray(spec) && spec.length === 1) return givenEdges(fn, spec[0]);
  if (Array.isArray(spec) && spec.length === 3) {
    const [lo, hi] = [spec[0] as unknown, spec[1] as unknown];
    if (typeof lo !== 'number' || typeof hi !== 'number') {
      throw new TypeError(`${fn}: [min, max, width] must hold numbers`);
    }
    const width = positive(spec[2]);
    if (!Number.isFinite(hi - lo) || hi < lo) {
      throw new RangeError(`${fn}: [min, max, width] needs a finite range with min <= max`);
    }
    // 1e-9 absorbs the rounding of a range such as [0, 0.3, 0.1].
    return steps(Math.floor((hi - lo) / width + 1e-9), (i) => lo + i * width);
  }
  throw new TypeError(
    `${fn}: a bin specification is a width, [min, max, width] or [[b1, b2, ...]]`
  );
}

/** One level of nesting per coordinate, with a list of data elements in each bin. */
export type BinnedLists<T> = T[] | BinnedLists<T>[];

/**
 * Group the elements of a list into bins (Wolfram `BinLists`).
 *
 * A bin holds `b[i] <= x < b[i+1]`, and values outside all bins are left out.
 *
 * @param data - Numbers, or points with one coordinate per axis.
 * @param specs - One specification per coordinate: a width (the bins start at its multiples),
 * `[min, max, width]`, or `[[b1, b2, ...]]` with the edges, which may be infinite. The default is
 * bins of width 1.
 * @returns One list per bin, with the elements in input order. Points give one level per coordinate.
 * @example BinLists([1, 3, 2, 1, 4, 5, 6, 2], [0, 8, 2]) // [[1, 1], [3, 2, 2], [4, 5], [6]]
 */
export function BinLists(
  data: readonly number[],
  ...specs: readonly BinSpecification[]
): number[][];
export function BinLists(
  data: readonly (readonly number[])[],
  ...specs: readonly BinSpecification[]
): BinnedLists<number[]>;
export function BinLists(
  data: readonly number[] | readonly (readonly number[])[],
  ...specs: readonly BinSpecification[]
): BinnedLists<number | number[]> {
  const fn = 'BinLists';
  const { shape, data: flat } = toFlatNd(fn, data);
  if (shape.length < 1 || shape.length > 2) {
    throw new RangeError(`${fn}: data must be a list of numbers or a list of points`);
  }
  const values = assertFlatRealNumbers(fn, flat);
  const ndim = shape.length === 1 ? 1 : shape[1];
  if (specs.length !== 0 && specs.length !== ndim) {
    throw new RangeError(`${fn}: expected one bin specification for each of ${ndim} coordinates`);
  }
  const edges = Array.from({ length: ndim }, (_, d) =>
    wolframEdges(
      values.filter((__, i) => i % ndim === d),
      specs[d] ?? 1
    )
  );
  const counts = edges.map((e) => Math.max(0, e.length - 1));
  assertAllocSize(fn, counts);
  const bins: (number | number[])[][] = Array.from({ length: arrayShapeSize(counts) }, () => []);
  for (let i = 0; i < shape[0]; i++) {
    const point = values.slice(i * ndim, (i + 1) * ndim);
    let position = 0;
    for (let d = 0; d < ndim && position >= 0; d++) {
      const bin = Number.isNaN(point[d]) ? -1 : edgesBefore(edges[d], point[d], true) - 1;
      position = bin < 0 || bin >= counts[d] ? -1 : position * counts[d] + bin;
    }
    if (position >= 0) bins[position].push(shape.length === 1 ? point[0] : point);
  }
  return reshapeFlat(counts, bins) as BinnedLists<number | number[]>;
}
