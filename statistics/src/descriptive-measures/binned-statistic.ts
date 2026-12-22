/**
 * Binned statistics (`binned_statistic`, `binned_statistic_2d`, `binned_statistic_dd`)
 * matching `scipy.stats`, plus Mathcad-compatible `hist(intvls, data)` (#1683).
 *
 * @packageDocumentation
 */
import { numberVector, type VectorMatrix } from '@danielsimonjr/mathts-matrix/internal';

type NumericSequence = readonly number[] | Float64Array | VectorMatrix;

/** Supported built-in or callable statistic for {@link binned_statistic} family. */
export type BinnedStatisticKind =
  'mean' | 'std' | 'median' | 'count' | 'sum' | 'min' | 'max' | ((values: number[]) => number);

/** Result of 1-D {@link binned_statistic}. */
export interface BinnedStatisticResult {
  /** Binned statistic value(s): `number[]` for single `values`, or `number[][]` for multiple value arrays. */
  statistic: number[] | number[][];
  /** Monotonically non-decreasing bin edges of length `nbins + 1`. */
  binEdges: number[];
  /** 1-based bin index for each sample (`0` below first edge, `nbins + 1` above last edge). */
  binNumber: number[];
}

/** Options for {@link binned_statistic}. */
export interface BinnedStatisticOptions {
  /** Statistic name or custom reducer (default `'mean'`). */
  statistic?: BinnedStatisticKind;
  /** Number of equal-width bins (default `10`) or explicit bin-edge vector. */
  bins?: number | readonly number[];
  /** Optional `[min, max]` range overriding data extremes. */
  range?: readonly [number, number];
}

/** Result of 2-D {@link binned_statistic_2d}. */
export interface BinnedStatistic2DResult {
  /** 2D matrix `[ix][iy]` (or array of matrices for multi-values) of binned statistics. */
  statistic: number[][] | number[][][];
  /** X bin edges of length `nx + 1`. */
  xEdges: number[];
  /** Y bin edges of length `ny + 1`. */
  yEdges: number[];
  /** Flat bin index `(ny + 2) * bx + by`, or `[binX, binY]` when `expandBinnumbers` is true. */
  binNumber: number[] | [number[], number[]];
}

/** Options for {@link binned_statistic_2d}. */
export interface BinnedStatistic2DOptions {
  /** Statistic name or custom reducer (default `'mean'`). */
  statistic?: BinnedStatisticKind;
  /** Bin specification: integer, `[nx, ny]`, edge vector, or `[xEdges, yEdges]` (default `10`). */
  bins?:
    | number
    | readonly [number, number]
    | readonly number[]
    | readonly [readonly number[], readonly number[]];
  /** Optional `[[xmin, xmax], [ymin, ymax]]` range. */
  range?: readonly [readonly [number, number], readonly [number, number]];
  /** When true, returns `[binX, binY]` instead of flattened indices. */
  expandBinnumbers?: boolean;
}

/** Result of N-D {@link binned_statistic_dd}. */
export interface BinnedStatisticDDResult {
  /** Row-major flat statistic array (length `prod(nbins)`) or array per value series, plus `shape`. */
  statistic: number[] | number[][];
  /** Dimension lengths `[nbins_0, ..., nbins_{D-1}]`. */
  shape: number[];
  /** Bin edges per dimension. */
  binEdges: number[][];
  /** Flat index or per-dimension `[bin_0, ..., bin_{D-1}]` when `expandBinnumbers` is true. */
  binNumber: number[] | number[][];
}

/** Options for {@link binned_statistic_dd}. */
export interface BinnedStatisticDDOptions {
  /** Statistic name or custom reducer (default `'mean'`). */
  statistic?: BinnedStatisticKind;
  /** Integer, per-dimension integer counts, or per-dimension edge arrays (default `10`). */
  bins?: number | readonly number[] | readonly (number | readonly number[])[];
  /** Optional per-dimension `[min, max]` ranges. */
  range?: readonly (readonly [number, number] | null | undefined)[];
  /** When true, returns per-dimension bin number arrays `[dim][i]`. */
  expandBinnumbers?: boolean;
}

/** Result of Mathcad-compatible {@link hist}. */
export interface HistResult {
  /** Frequency count in each bin. */
  counts: number[];
  /** Bin edges of length `counts.length + 1`. */
  edges: number[];
  /** Midpoints of each bin. */
  midpoints: number[];
}

const BS1_KEYS = new Set(['statistic', 'bins', 'range']);
const BS2_KEYS = new Set(['statistic', 'bins', 'range', 'expandBinnumbers']);
const BSDD_KEYS = new Set(['statistic', 'bins', 'range', 'expandBinnumbers']);

const BUILTIN_STATS = new Set(['mean', 'std', 'median', 'count', 'sum', 'min', 'max']);

function assertKeys(fn: string, obj: object, allowed: ReadonlySet<string>): void {
  for (const key of Object.keys(obj)) {
    if (!allowed.has(key)) throw new TypeError(`${fn}: unknown option "${key}"`);
  }
}

function validateStatistic(fn: string, stat: BinnedStatisticKind): void {
  if (typeof stat === 'function') return;
  if (typeof stat !== 'string' || !BUILTIN_STATS.has(stat)) {
    throw new TypeError(
      `${fn}: statistic must be one of 'mean', 'std', 'median', 'count', 'sum', 'min', 'max', or a function`
    );
  }
}

function buildEdges1D(
  fn: string,
  xs: readonly number[],
  bins: number | readonly number[],
  range?: readonly [number, number] | null
): number[] {
  if (Array.isArray(bins)) {
    if (bins.length < 2) {
      throw new RangeError(`${fn}: bin-edge vector must have at least 2 edges`);
    }
    const edges = new Array<number>(bins.length);
    for (let i = 0; i < bins.length; i++) {
      const e = bins[i];
      if (typeof e !== 'number' || !Number.isFinite(e)) {
        throw new RangeError(`${fn}: bin edges must be finite numbers`);
      }
      if (i > 0 && e < edges[i - 1]) {
        throw new RangeError(`${fn}: bin edges must increase monotonically`);
      }
      edges[i] = e;
    }
    return edges;
  }

  if (typeof bins !== 'number' || !Number.isInteger(bins) || bins < 1) {
    throw new RangeError(`${fn}: bins must be a positive integer or bin-edge array`);
  }

  let lo: number;
  let hi: number;
  if (range !== undefined && range !== null) {
    if (
      !Array.isArray(range) ||
      range.length !== 2 ||
      typeof range[0] !== 'number' ||
      typeof range[1] !== 'number' ||
      !Number.isFinite(range[0]) ||
      !Number.isFinite(range[1]) ||
      range[0] > range[1]
    ) {
      throw new RangeError(`${fn}: range must be a finite [min, max] pair with min <= max`);
    }
    lo = range[0];
    hi = range[1];
  } else if (xs.length === 0) {
    lo = 0;
    hi = 1;
  } else {
    lo = Number.POSITIVE_INFINITY;
    hi = Number.NEGATIVE_INFINITY;
    for (let i = 0; i < xs.length; i++) {
      const v = xs[i];
      if (Number.isNaN(v)) continue;
      if (v < lo) lo = v;
      if (v > hi) hi = v;
    }
    if (!Number.isFinite(lo) || !Number.isFinite(hi)) {
      lo = 0;
      hi = 1;
    }
  }
  if (lo === hi) {
    lo -= 0.5;
    hi += 0.5;
  }
  const edges = new Array<number>(bins + 1);
  const step = (hi - lo) / bins;
  for (let i = 0; i <= bins; i++) {
    edges[i] = i === bins ? hi : lo + i * step;
  }
  return edges;
}

/**
 * Find 1-based bin index for scalar `v` in sorted `edges` (length `nbins + 1`),
 * matching SciPy `binned_statistic_dd` (`0` below, `nbins + 1` above, last bin right-closed).
 */
function locateBin(v: number, edges: readonly number[]): number {
  const nbins = edges.length - 1;
  if (Number.isNaN(v)) return nbins + 1;
  if (v < edges[0]) return 0;
  if (v > edges[nbins]) return nbins + 1;
  if (v === edges[nbins]) return nbins;
  // Binary search: largest idx with edges[idx] <= v (right-open [e_i, e_{i+1})).
  let lo = 0;
  let hi = nbins;
  while (lo < hi) {
    const mid = (lo + hi) >>> 1;
    if (edges[mid] <= v) {
      lo = mid + 1;
    } else {
      hi = mid;
    }
  }
  // `lo` is the first index with edges[lo] > v, so bin is `lo` (1-based).
  return Math.min(lo, nbins);
}

function reduceBinValues(vals: number[], stat: BinnedStatisticKind): number {
  const n = vals.length;
  if (typeof stat === 'function') {
    if (n === 0) return NaN;
    return stat(vals);
  }
  if (stat === 'count') return n;
  if (stat === 'sum') {
    let s = 0;
    for (let i = 0; i < n; i++) s += vals[i];
    return s;
  }
  if (n === 0) return NaN;
  if (stat === 'mean') {
    let s = 0;
    for (let i = 0; i < n; i++) s += vals[i];
    return s / n;
  }
  if (stat === 'std') {
    let mean = 0;
    for (let i = 0; i < n; i++) mean += vals[i];
    mean /= n;
    let ss = 0;
    for (let i = 0; i < n; i++) {
      const d = vals[i] - mean;
      ss += d * d;
    }
    return Math.sqrt(ss / n);
  }
  if (stat === 'median') {
    for (let i = 0; i < n; i++) {
      if (Number.isNaN(vals[i])) return NaN;
    }
    const sorted = [...vals].sort((a, b) => a - b);
    const mid = Math.floor(n / 2);
    return n % 2 === 1 ? sorted[mid] : 0.5 * (sorted[mid - 1] + sorted[mid]);
  }
  if (stat === 'min') {
    let m = vals[0];
    for (let i = 1; i < n; i++) {
      if (Number.isNaN(vals[i])) return NaN;
      if (vals[i] < m) m = vals[i];
    }
    return m;
  }
  // 'max'
  let m = vals[0];
  for (let i = 1; i < n; i++) {
    if (Number.isNaN(vals[i])) return NaN;
    if (vals[i] > m) m = vals[i];
  }
  return m;
}

function normalizeValueSeries(
  fn: string,
  values: NumericSequence | readonly (readonly number[])[],
  expectedLen: number
): { multi: boolean; series: number[][] } {
  if (Array.isArray(values) && values.length > 0 && Array.isArray(values[0])) {
    const out: number[][] = [];
    for (const row of values as readonly (readonly number[])[]) {
      const v = numberVector(fn, row);
      if (v.length !== expectedLen) {
        throw new RangeError(`${fn}: each value series must have length ${expectedLen}`);
      }
      out.push(v);
    }
    return { multi: true, series: out };
  }
  const v = numberVector(fn, values as NumericSequence);
  if (v.length !== expectedLen) {
    throw new RangeError(`${fn}: values must have the same length as coordinates`);
  }
  return { multi: false, series: [v] };
}

/**
 * Compute a 1-D binned statistic for one or more sets of values, matching
 * `scipy.stats.binned_statistic`.
 *
 * @param x - Data coordinates to bin
 * @param values - Values to aggregate (1D vector or array of 1D vectors; pass `x` or empty for `'count'`)
 * @param statOrOpts - Statistic name/callable or options object `{ statistic, bins, range }`
 * @param bins - Bin count (default `10`) or explicit bin-edge vector
 * @param range - Optional `[min, max]` range
 * @returns `{ statistic, binEdges, binNumber }`
 */
export function binned_statistic(
  x: NumericSequence,
  values: NumericSequence | readonly (readonly number[])[],
  statOrOpts: BinnedStatisticKind | BinnedStatisticOptions = 'mean',
  bins: number | readonly number[] = 10,
  range?: readonly [number, number]
): BinnedStatisticResult {
  let stat: BinnedStatisticKind = 'mean';
  let binSpec: number | readonly number[] = bins;
  let rangeSpec: readonly [number, number] | undefined = range;

  if (typeof statOrOpts === 'string' || typeof statOrOpts === 'function') {
    stat = statOrOpts;
  } else if (statOrOpts !== null && typeof statOrOpts === 'object' && !Array.isArray(statOrOpts)) {
    assertKeys('binned_statistic', statOrOpts, BS1_KEYS);
    stat = statOrOpts.statistic ?? 'mean';
    binSpec = statOrOpts.bins ?? 10;
    rangeSpec = statOrOpts.range;
  } else {
    throw new TypeError('binned_statistic: invalid statistic/options argument');
  }
  validateStatistic('binned_statistic', stat);

  const xs = numberVector('binned_statistic', x);
  const { multi, series } = normalizeValueSeries('binned_statistic', values, xs.length);
  const binEdges = buildEdges1D('binned_statistic', xs, binSpec, rangeSpec);
  const nbins = binEdges.length - 1;
  const binNumber = new Array<number>(xs.length);
  for (let i = 0; i < xs.length; i++) {
    binNumber[i] = locateBin(xs[i], binEdges);
  }

  const results = series.map((vals) => {
    const buckets: number[][] = Array.from({ length: nbins }, () => []);
    for (let i = 0; i < xs.length; i++) {
      const b = binNumber[i];
      if (b >= 1 && b <= nbins) {
        buckets[b - 1].push(vals[i]);
      }
    }
    return buckets.map((bucket) => reduceBinValues(bucket, stat));
  });

  return {
    statistic: multi ? results : results[0],
    binEdges,
    binNumber,
  };
}

function isEdgePair(
  bins: BinnedStatistic2DOptions['bins']
): bins is readonly [readonly number[], readonly number[]] {
  return (
    Array.isArray(bins) && bins.length === 2 && Array.isArray(bins[0]) && Array.isArray(bins[1])
  );
}

function isCountPair(bins: BinnedStatistic2DOptions['bins']): bins is readonly [number, number] {
  return (
    Array.isArray(bins) &&
    bins.length === 2 &&
    typeof bins[0] === 'number' &&
    typeof bins[1] === 'number'
  );
}

/**
 * Compute a 2-D binned statistic over `(x, y)` coordinates, matching
 * `scipy.stats.binned_statistic_2d`.
 *
 * @param x - First coordinate vector
 * @param y - Second coordinate vector (same length as `x`)
 * @param values - Values to aggregate (1D vector or array of 1D vectors)
 * @param statOrOpts - Statistic name/callable or options object
 * @param bins - Bin count, `[nx, ny]`, shared edges, or `[xEdges, yEdges]` (default `10`)
 * @param range - Optional `[[xmin, xmax], [ymin, ymax]]` range
 * @returns `{ statistic, xEdges, yEdges, binNumber }`
 */
export function binned_statistic_2d(
  x: NumericSequence,
  y: NumericSequence,
  values: NumericSequence | readonly (readonly number[])[],
  statOrOpts: BinnedStatisticKind | BinnedStatistic2DOptions = 'mean',
  bins: BinnedStatistic2DOptions['bins'] = 10,
  range?: readonly [readonly [number, number], readonly [number, number]]
): BinnedStatistic2DResult {
  let stat: BinnedStatisticKind = 'mean';
  let binSpec: BinnedStatistic2DOptions['bins'] = bins;
  let rangeSpec = range;
  let expand = false;

  if (typeof statOrOpts === 'string' || typeof statOrOpts === 'function') {
    stat = statOrOpts;
  } else if (statOrOpts !== null && typeof statOrOpts === 'object' && !Array.isArray(statOrOpts)) {
    assertKeys('binned_statistic_2d', statOrOpts, BS2_KEYS);
    stat = statOrOpts.statistic ?? 'mean';
    binSpec = statOrOpts.bins ?? 10;
    rangeSpec = statOrOpts.range;
    expand = statOrOpts.expandBinnumbers ?? false;
  } else {
    throw new TypeError('binned_statistic_2d: invalid statistic/options argument');
  }
  validateStatistic('binned_statistic_2d', stat);

  const xs = numberVector('binned_statistic_2d', x);
  const ys = numberVector('binned_statistic_2d', y);
  if (xs.length !== ys.length) {
    throw new RangeError('binned_statistic_2d: x and y must have the same length');
  }
  const { multi, series } = normalizeValueSeries('binned_statistic_2d', values, xs.length);

  let xBinSpec: number | readonly number[];
  let yBinSpec: number | readonly number[];
  if (typeof binSpec === 'number') {
    xBinSpec = binSpec;
    yBinSpec = binSpec;
  } else if (isEdgePair(binSpec)) {
    xBinSpec = binSpec[0];
    yBinSpec = binSpec[1];
  } else if (isCountPair(binSpec)) {
    xBinSpec = binSpec[0];
    yBinSpec = binSpec[1];
  } else if (Array.isArray(binSpec)) {
    xBinSpec = binSpec;
    yBinSpec = binSpec;
  } else {
    throw new TypeError('binned_statistic_2d: invalid bins specification');
  }

  const xEdges = buildEdges1D('binned_statistic_2d', xs, xBinSpec, rangeSpec?.[0]);
  const yEdges = buildEdges1D('binned_statistic_2d', ys, yBinSpec, rangeSpec?.[1]);
  const nx = xEdges.length - 1;
  const ny = yEdges.length - 1;
  const strideY = ny + 2;

  const binX = new Array<number>(xs.length);
  const binY = new Array<number>(xs.length);
  const flatBin = new Array<number>(xs.length);
  for (let i = 0; i < xs.length; i++) {
    const bx = locateBin(xs[i], xEdges);
    const by = locateBin(ys[i], yEdges);
    binX[i] = bx;
    binY[i] = by;
    flatBin[i] = bx * strideY + by;
  }

  const grids = series.map((vals) => {
    const buckets: number[][][] = Array.from({ length: nx }, () =>
      Array.from({ length: ny }, () => [])
    );
    for (let i = 0; i < xs.length; i++) {
      const bx = binX[i];
      const by = binY[i];
      if (bx >= 1 && bx <= nx && by >= 1 && by <= ny) {
        buckets[bx - 1][by - 1].push(vals[i]);
      }
    }
    return buckets.map((row) => row.map((bucket) => reduceBinValues(bucket, stat)));
  });

  return {
    statistic: multi ? grids : grids[0],
    xEdges,
    yEdges,
    binNumber: expand ? [binX, binY] : flatBin,
  };
}

/**
 * Compute an N-dimensional binned statistic, matching `scipy.stats.binned_statistic_dd`.
 *
 * Accepts `sample` either as an `N x D` matrix (rows are observations) or as a list of
 * `D` coordinate vectors of length `N`.
 *
 * @param sample - Coordinates (`N x D` observations or `D` arrays of length `N`)
 * @param values - Values to aggregate (length `N`, or array of length-`N` vectors)
 * @param statOrOpts - Statistic name/callable or options object
 * @param bins - Integer count, per-dim counts, or per-dim edge arrays (default `10`)
 * @param range - Optional per-dimension `[min, max]` ranges
 * @returns `{ statistic, shape, binEdges, binNumber }`
 */
export function binned_statistic_dd(
  sample: readonly (readonly number[])[],
  values: NumericSequence | readonly (readonly number[])[],
  statOrOpts: BinnedStatisticKind | BinnedStatisticDDOptions = 'mean',
  bins: BinnedStatisticDDOptions['bins'] = 10,
  range?: readonly (readonly [number, number] | null | undefined)[]
): BinnedStatisticDDResult {
  let stat: BinnedStatisticKind = 'mean';
  let binSpec: BinnedStatisticDDOptions['bins'] = bins;
  let rangeSpec = range;
  let expand = false;

  if (typeof statOrOpts === 'string' || typeof statOrOpts === 'function') {
    stat = statOrOpts;
  } else if (statOrOpts !== null && typeof statOrOpts === 'object' && !Array.isArray(statOrOpts)) {
    assertKeys('binned_statistic_dd', statOrOpts, BSDD_KEYS);
    stat = statOrOpts.statistic ?? 'mean';
    binSpec = statOrOpts.bins ?? 10;
    rangeSpec = statOrOpts.range;
    expand = statOrOpts.expandBinnumbers ?? false;
  } else {
    throw new TypeError('binned_statistic_dd: invalid statistic/options argument');
  }
  validateStatistic('binned_statistic_dd', stat);

  if (!Array.isArray(sample) || sample.length === 0 || !Array.isArray(sample[0])) {
    throw new TypeError('binned_statistic_dd: sample must be a non-empty 2D numeric array');
  }

  // Determine N (number of observations) from values.
  const isMultiVals = Array.isArray(values) && values.length > 0 && Array.isArray(values[0]);
  const nObs = isMultiVals
    ? (values as readonly (readonly number[])[])[0].length
    : numberVector('binned_statistic_dd', values as NumericSequence).length;

  let coordsByDim: number[][];
  if (sample.length === nObs && (sample[0].length !== nObs || sample.length !== sample[0].length)) {
    // N x D: rows are points
    const D = sample[0].length;
    if (D === 0) throw new RangeError('binned_statistic_dd: sample must have at least 1 dimension');
    coordsByDim = Array.from({ length: D }, () => new Array<number>(nObs));
    for (let i = 0; i < nObs; i++) {
      if (sample[i].length !== D) {
        throw new TypeError('binned_statistic_dd: sample rows must all have the same length');
      }
      for (let d = 0; d < D; d++) coordsByDim[d][i] = sample[i][d];
    }
  } else if (sample[0].length === nObs) {
    // D arrays of length N (also handles square N === D by treating rows as observations when N x D?
    // Wait: in SciPy, (N, D) is the primary documented shape, so handle N === D as N x D above?
    // When sample.length === nObs && sample[0].length === nObs, treat as N x D rows-as-points.)
    if (sample.length === nObs) {
      const D = sample[0].length;
      coordsByDim = Array.from({ length: D }, () => new Array<number>(nObs));
      for (let i = 0; i < nObs; i++) {
        for (let d = 0; d < D; d++) coordsByDim[d][i] = sample[i][d];
      }
    } else {
      coordsByDim = sample.map((col) => {
        if (col.length !== nObs) {
          throw new RangeError('binned_statistic_dd: all coordinate arrays must have length N');
        }
        return Array.from(col);
      });
    }
  } else {
    throw new RangeError('binned_statistic_dd: sample shape does not match values length');
  }

  const D = coordsByDim.length;
  const { multi, series } = normalizeValueSeries('binned_statistic_dd', values, nObs);

  const binEdges: number[][] = new Array(D);
  const shape = new Array<number>(D);
  for (let d = 0; d < D; d++) {
    let dimBinSpec: number | readonly number[];
    if (typeof binSpec === 'number') {
      dimBinSpec = binSpec;
    } else if (Array.isArray(binSpec)) {
      if (binSpec.length !== D) {
        throw new RangeError(
          `binned_statistic_dd: bins length (${binSpec.length}) must match D (${D})`
        );
      }
      dimBinSpec = binSpec[d] as number | readonly number[];
    } else {
      throw new TypeError('binned_statistic_dd: invalid bins specification');
    }
    const dimRange = rangeSpec ? rangeSpec[d] : undefined;
    binEdges[d] = buildEdges1D('binned_statistic_dd', coordsByDim[d], dimBinSpec, dimRange);
    shape[d] = binEdges[d].length - 1;
  }

  // Compute per-dimension bin indices and strides.
  const dimBins: number[][] = Array.from({ length: D }, () => new Array<number>(nObs));
  const paddedStrides = new Array<number>(D);
  const innerStrides = new Array<number>(D);
  let totalBins = 1;
  for (let d = D - 1; d >= 0; d--) {
    innerStrides[d] = totalBins;
    totalBins *= shape[d];
  }
  let paddedAcc = 1;
  for (let d = D - 1; d >= 0; d--) {
    paddedStrides[d] = paddedAcc;
    paddedAcc *= shape[d] + 2;
  }

  const flatBin = new Array<number>(nObs);
  const innerIndex = new Array<number>(nObs);
  for (let i = 0; i < nObs; i++) {
    let fIdx = 0;
    let inIdx = 0;
    let inRange = true;
    for (let d = 0; d < D; d++) {
      const b = locateBin(coordsByDim[d][i], binEdges[d]);
      dimBins[d][i] = b;
      fIdx += b * paddedStrides[d];
      if (b < 1 || b > shape[d]) {
        inRange = false;
      } else {
        inIdx += (b - 1) * innerStrides[d];
      }
    }
    flatBin[i] = fIdx;
    innerIndex[i] = inRange ? inIdx : -1;
  }

  const results = series.map((vals) => {
    const buckets: number[][] = Array.from({ length: totalBins }, () => []);
    for (let i = 0; i < nObs; i++) {
      const idx = innerIndex[i];
      if (idx >= 0) buckets[idx].push(vals[i]);
    }
    return buckets.map((bucket) => reduceBinValues(bucket, stat));
  });

  return {
    statistic: multi ? results : results[0],
    shape,
    binEdges,
    binNumber: expand ? dimBins : flatBin,
  };
}

/**
 * Mathcad-compatible histogram (`hist(intvls, data)`): accepts either a positive integer
 * bin count OR an explicit monotonically increasing bin-edge vector as its first argument.
 *
 * @param intvls - Positive integer number of intervals or explicit bin-edge vector (length >= 2)
 * @param data - Numeric sample data
 * @returns `{ counts, edges, midpoints }`
 * @throws RangeError when `intvls` is invalid or `data` is empty
 */
export function hist(
  intvls: number | readonly number[] | Float64Array,
  data: NumericSequence
): HistResult {
  const xs = numberVector('hist', data);
  const binSpec: number | readonly number[] =
    typeof intvls === 'number' ? intvls : Array.from(intvls);
  if (typeof binSpec === 'number' && xs.length === 0) {
    throw new RangeError('hist: data must be non-empty when intvls is a bin count');
  }
  const edges = buildEdges1D('hist', xs, binSpec);
  const nbins = edges.length - 1;
  const counts = new Array<number>(nbins).fill(0);
  for (let i = 0; i < xs.length; i++) {
    const b = locateBin(xs[i], edges);
    if (b >= 1 && b <= nbins) counts[b - 1]++;
  }
  const midpoints = new Array<number>(nbins);
  for (let i = 0; i < nbins; i++) {
    midpoints[i] = 0.5 * (edges[i] + edges[i + 1]);
  }
  return { counts, edges, midpoints };
}
