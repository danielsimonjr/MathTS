/**
 * Extended histogram binning (`histcounts`, `histcounts2`), polynomial/piecewise
 * `detrend`, `zscore` with `ddof`/`skipNaN`, and root-mean-square (`rms`).
 *
 * Implements MATLAB R2026b / NumPy / SciPy conventions while preserving full
 * backward compatibility with existing MathTS `histogram`, `detrend`, and `zscore`.
 */
import { divideByScale, powerOfTwoScaleOf, SQUARES_SAFE_MIN } from '@danielsimonjr/mathts-core';
import {
  assertAllocSize,
  numberVector,
  readSkip,
  type VectorMatrix,
} from '@danielsimonjr/mathts-matrix/internal';

type Vec = readonly number[] | Float64Array;

/** Automatic bin-width selection algorithm for {@link histcounts} and {@link histogram}. */
export type HistBinMethod = 'auto' | 'scott' | 'fd' | 'integers' | 'sturges' | 'sqrt';

/** Bin-height normalization mode for {@link histcounts}, {@link histcounts2}, and {@link histogram}. */
export type HistNormalization =
  'count' | 'probability' | 'percentage' | 'countdensity' | 'pdf' | 'cumcount' | 'cdf';

/** Options for {@link histcounts} and extended {@link histogram}. */
export interface HistCountsOptions {
  /** Omit NaN values. `±Infinity` is kept. */
  skipNaN?: boolean;
  /** Pandas spelling of `skipNaN`. */
  skipna?: boolean;
  /** Number of equal-width bins (positive integer). */
  numBins?: number;
  /** Explicit monotonically non-decreasing bin edges (length >= 2). */
  binEdges?: readonly number[];
  /** Width of each bin (positive finite number). */
  binWidth?: number;
  /** Inclusive `[min, max]` range for binning; data outside are ignored. */
  binLimits?: readonly [number, number];
  /** Automatic binning algorithm (`'auto'`, `'scott'`, `'fd'`, `'integers'`, `'sturges'`, `'sqrt'`). */
  binMethod?: HistBinMethod;
  /** Normalization applied to bin counts (default `'count'`). */
  normalization?: HistNormalization;
}

/** Result of {@link histcounts}: normalized bin counts, bin edges, and 1-based bin assignments. */
export interface HistCountsResult {
  /** Bin counts (or normalized values). */
  counts: number[];
  /** Monotonically non-decreasing bin edges. */
  edges: number[];
  /** 1-based bin index for each input element (`0` when out of range or NaN). */
  bin: number[];
}

/** Options for 2-D {@link histcounts2}. */
export interface HistCounts2Options {
  /** Number of bins as a scalar (applied to both axes) or `[nx, ny]`. */
  numBins?: number | readonly [number, number];
  /** Explicit monotonically non-decreasing X bin edges. */
  xBinEdges?: readonly number[];
  /** Explicit monotonically non-decreasing Y bin edges. */
  yBinEdges?: readonly number[];
  /** Bin width as a scalar or `[wx, wy]`. */
  binWidth?: number | readonly [number, number];
  /** Inclusive `[min, max]` limits along X. */
  xBinLimits?: readonly [number, number];
  /** Inclusive `[min, max]` limits along Y. */
  yBinLimits?: readonly [number, number];
  /** Automatic binning algorithm applied to axes without explicit edges/count/width. */
  binMethod?: HistBinMethod;
  /** Normalization applied to 2-D bin counts (default `'count'`). */
  normalization?: HistNormalization;
}

/** Result of {@link histcounts2}: 2-D bin counts, X/Y edges, and 1-based per-point bin indices. */
export interface HistCounts2Result {
  /** 2-D count matrix of shape `[xEdges.length - 1, yEdges.length - 1]`. */
  counts: number[][];
  /** Monotonically non-decreasing X bin edges. */
  xEdges: number[];
  /** Monotonically non-decreasing Y bin edges. */
  yEdges: number[];
  /** 1-based X bin index for each input point (`0` when out of range or NaN). */
  binX: number[];
  /** 1-based Y bin index for each input point (`0` when out of range or NaN). */
  binY: number[];
}

/** Options for extended polynomial/piecewise {@link detrend}. */
export interface DetrendOptions {
  /** Omit NaN values while fitting the trend; NaN positions remain NaN. */
  skipNaN?: boolean;
  /** Pandas spelling of `skipNaN`. */
  skipna?: boolean;
  /** Breakpoint indices (or sample-point values when `samplePoints` is given). */
  breakpoints?: readonly number[];
  /** Strictly increasing sample points corresponding to elements of `x`. */
  samplePoints?: readonly number[];
  /** Enforce continuity at breakpoints (default `true` for order >= 1, `false` for constant). */
  continuous?: boolean;
}

/** Options for extended {@link zscore}. */
export interface ZScoreOptions {
  /** Omit NaN values when estimating mean and standard deviation. */
  skipNaN?: boolean;
  /** Pandas spelling of `skipNaN`. */
  skipna?: boolean;
  /** Delta degrees of freedom for standard deviation divisor `n - ddof` (default `0`). */
  ddof?: number;
}

// ============================================================================
// Shared linear algebra helpers (Householder QR & dense Gaussian elimination)
// ============================================================================

/**
 * Solve the least-squares problem `min ||A x - b||_2` using Householder QR
 * factorization (column-pivoted fallback via zeroing negligible diagonal entries).
 *
 * @param A - Design matrix of shape `m x p` (`m >= p >= 1`).
 * @param b - Right-hand side vector of length `m`.
 * @returns Solution vector `x` of length `p`.
 */
export function solveDetrendLeastSquaresQR(
  A: readonly (readonly number[])[],
  b: readonly number[]
): number[] {
  const m = A.length;
  const p = m > 0 ? A[0].length : 0;
  if (m === 0 || p === 0) return [];
  const R: number[][] = Array.from({ length: m }, (_, i) => A[i].slice());
  const y = b.slice();
  const kMax = Math.min(m, p);

  for (let k = 0; k < kMax; k++) {
    let normSq = 0;
    for (let i = k; i < m; i++) normSq += R[i][k] * R[i][k];
    const norm = Math.sqrt(normSq);
    if (norm === 0) continue;
    const alpha = R[k][k] >= 0 ? -norm : norm;
    const v0 = R[k][k] - alpha;
    const v = new Float64Array(m - k);
    v[0] = v0;
    let vNormSq = v0 * v0;
    for (let i = k + 1; i < m; i++) {
      v[i - k] = R[i][k];
      vNormSq += R[i][k] * R[i][k];
    }
    if (vNormSq === 0) continue;
    const beta = 2 / vNormSq;

    R[k][k] = alpha;
    for (let i = k + 1; i < m; i++) R[i][k] = 0;

    for (let j = k + 1; j < p; j++) {
      let dot = 0;
      for (let i = k; i < m; i++) dot += v[i - k] * R[i][j];
      const scale = beta * dot;
      for (let i = k; i < m; i++) R[i][j] -= scale * v[i - k];
    }

    let dotY = 0;
    for (let i = k; i < m; i++) dotY += v[i - k] * y[i];
    const scaleY = beta * dotY;
    for (let i = k; i < m; i++) y[i] -= scaleY * v[i - k];
  }

  let maxDiag = 0;
  for (let i = 0; i < kMax; i++) {
    const ad = Math.abs(R[i][i]);
    if (ad > maxDiag) maxDiag = ad;
  }
  const tol = Math.max(m, p) * 1e-14 * maxDiag;

  const x = new Array<number>(p).fill(0);
  for (let i = kMax - 1; i >= 0; i--) {
    if (Math.abs(R[i][i]) <= tol) {
      x[i] = 0;
      continue;
    }
    let s = y[i];
    for (let j = i + 1; j < p; j++) s -= R[i][j] * x[j];
    x[i] = s / R[i][i];
  }
  return x;
}

/**
 * Solve a dense square linear system `A x = b` via Gaussian elimination with
 * partial pivoting.
 *
 * @param Ain - Square matrix `n x n`.
 * @param bin - Right-hand side vector of length `n`.
 * @returns Solution vector `x` of length `n`.
 * @throws RangeError when the matrix is singular.
 */
export function solveDenseSquare(
  Ain: readonly (readonly number[])[],
  bin: readonly number[]
): number[] {
  const n = bin.length;
  const A = Ain.map((row) => row.slice());
  const b = bin.slice();

  for (let col = 0; col < n; col++) {
    let piv = col;
    let maxAbs = Math.abs(A[col][col]);
    for (let r = col + 1; r < n; r++) {
      const av = Math.abs(A[r][col]);
      if (av > maxAbs) {
        maxAbs = av;
        piv = r;
      }
    }
    if (maxAbs < 1e-15) {
      throw new RangeError('solveDenseSquare: singular or rank-deficient matrix');
    }
    if (piv !== col) {
      const tmpRow = A[col];
      A[col] = A[piv];
      A[piv] = tmpRow;
      const tmpB = b[col];
      b[col] = b[piv];
      b[piv] = tmpB;
    }
    const pv = A[col][col];
    for (let r = col + 1; r < n; r++) {
      const factor = A[r][col] / pv;
      if (factor === 0) continue;
      for (let c = col + 1; c < n; c++) A[r][c] -= factor * A[col][c];
      b[r] -= factor * b[col];
    }
  }

  const x = new Array<number>(n).fill(0);
  for (let r = n - 1; r >= 0; r--) {
    let s = b[r];
    for (let c = r + 1; c < n; c++) s -= A[r][c] * x[c];
    x[r] = s / A[r][r];
  }
  return x;
}

// ============================================================================
// Histogram / histcounts / histcounts2
// ============================================================================

function sortedQuantileLinear(sorted: readonly number[], p: number): number {
  const n = sorted.length;
  if (n === 0) return NaN;
  if (n === 1) return sorted[0];
  const idx = p * (n - 1);
  const lo = Math.floor(idx);
  const hi = Math.ceil(idx);
  if (lo === hi) return sorted[lo];
  const frac = idx - lo;
  return sorted[lo] * (1 - frac) + sorted[hi] * frac;
}

function sampleStdFinite(values: readonly number[]): number {
  const n = values.length;
  if (n < 2) return 0;
  let mean = 0;
  for (let i = 0; i < n; i++) mean += values[i];
  mean /= n;
  let m2 = 0;
  for (let i = 0; i < n; i++) {
    const d = values[i] - mean;
    m2 += d * d;
  }
  return Math.sqrt(m2 / (n - 1));
}

function validateEdges(fnName: string, edges: readonly number[]): number[] {
  if (!Array.isArray(edges) || edges.length < 2) {
    throw new RangeError(`${fnName}: binEdges must be an array with at least 2 elements`);
  }
  const out = new Array<number>(edges.length);
  for (let i = 0; i < edges.length; i++) {
    const e = edges[i];
    if (typeof e !== 'number' || Number.isNaN(e)) {
      throw new TypeError(`${fnName}: binEdges must contain only non-NaN numbers`);
    }
    if (i > 0 && e < edges[i - 1]) {
      throw new RangeError(`${fnName}: binEdges must be monotonically non-decreasing`);
    }
    out[i] = e;
  }
  return out;
}

function validateLimits(fnName: string, limits: readonly [number, number]): [number, number] {
  if (!Array.isArray(limits) || limits.length !== 2) {
    throw new TypeError(`${fnName}: binLimits must be a 2-element [min, max] tuple`);
  }
  const [lo, hi] = limits;
  if (
    typeof lo !== 'number' ||
    typeof hi !== 'number' ||
    !Number.isFinite(lo) ||
    !Number.isFinite(hi)
  ) {
    throw new TypeError(`${fnName}: binLimits entries must be finite numbers`);
  }
  if (lo > hi) {
    throw new RangeError(`${fnName}: binLimits[0] must be <= binLimits[1]`);
  }
  return [lo, hi];
}

function equalWidthEdges(fnName: string, lo: number, hi: number, numBins: number): number[] {
  if (!Number.isInteger(numBins) || numBins < 1) {
    throw new RangeError(`${fnName}: numBins must be a positive integer`);
  }
  assertAllocSize(fnName, [numBins + 1]);
  const a = lo === hi ? lo - 0.5 : lo;
  const b = lo === hi ? hi + 0.5 : hi;
  const width = (b - a) / numBins;
  const edges = new Array<number>(numBins + 1);
  for (let i = 0; i < numBins; i++) edges[i] = a + i * width;
  edges[numBins] = b;
  return edges;
}

function computeAutoEdges(
  fnName: string,
  finiteValues: readonly number[],
  opts: {
    numBins?: number;
    binEdges?: readonly number[];
    binWidth?: number;
    binLimits?: readonly [number, number];
    binMethod?: HistBinMethod;
  }
): number[] {
  if (opts.binEdges !== undefined) {
    return validateEdges(fnName, opts.binEdges);
  }
  const limits = opts.binLimits !== undefined ? validateLimits(fnName, opts.binLimits) : undefined;
  const filtered =
    limits !== undefined
      ? finiteValues.filter((v) => v >= limits[0] && v <= limits[1])
      : finiteValues;

  if (filtered.length === 0) {
    if (limits !== undefined) {
      if (opts.numBins !== undefined)
        return equalWidthEdges(fnName, limits[0], limits[1], opts.numBins);
      if (opts.binWidth !== undefined) {
        if (!(opts.binWidth > 0) || !Number.isFinite(opts.binWidth)) {
          throw new RangeError(`${fnName}: binWidth must be a positive finite number`);
        }
        const k = Math.max(1, Math.ceil((limits[1] - limits[0]) / opts.binWidth));
        assertAllocSize(fnName, [k + 1]);
        const edges = new Array<number>(k + 1);
        for (let i = 0; i <= k; i++) edges[i] = limits[0] + i * opts.binWidth;
        return edges;
      }
      return limits[0] === limits[1] ? [limits[0] - 0.5, limits[1] + 0.5] : [limits[0], limits[1]];
    }
    if (opts.numBins !== undefined) {
      return equalWidthEdges(fnName, 0, 1, opts.numBins);
    }
    return [0, 1];
  }

  let lo = filtered[0];
  let hi = filtered[0];
  let allInts = Number.isInteger(filtered[0]);
  for (let i = 1; i < filtered.length; i++) {
    const v = filtered[i];
    if (v < lo) lo = v;
    if (v > hi) hi = v;
    if (allInts && !Number.isInteger(v)) allInts = false;
  }
  const spanLo = limits !== undefined ? limits[0] : lo;
  const spanHi = limits !== undefined ? limits[1] : hi;

  if (opts.numBins !== undefined) {
    return equalWidthEdges(fnName, spanLo, spanHi, opts.numBins);
  }

  if (opts.binWidth !== undefined) {
    const w = opts.binWidth;
    if (typeof w !== 'number' || !(w > 0) || !Number.isFinite(w)) {
      throw new RangeError(`${fnName}: binWidth must be a positive finite number`);
    }
    if (spanLo === spanHi) return [spanLo, spanLo + w];
    const k = Math.max(1, Math.ceil((spanHi - spanLo) / w));
    assertAllocSize(fnName, [k + 1]);
    const edges = new Array<number>(k + 1);
    for (let i = 0; i <= k; i++) edges[i] = spanLo + i * w;
    return edges;
  }

  const method: HistBinMethod = opts.binMethod ?? 'auto';
  const n = filtered.length;

  const chooseMethod = (): Exclude<HistBinMethod, 'auto'> => {
    if (method !== 'auto') return method;
    if (allInts && spanHi - spanLo <= 50) return 'integers';
    return 'scott';
  };
  const resolved = chooseMethod();

  if (resolved === 'integers') {
    const start = limits !== undefined ? Math.floor(spanLo) : Math.floor(spanLo) - 0.5;
    const end = limits !== undefined ? Math.ceil(spanHi) : Math.ceil(spanHi) + 0.5;
    const range = end - start;
    const maxBins = 65536;
    const step = range <= maxBins ? 1 : Math.ceil(range / maxBins);
    const k = Math.max(1, Math.ceil(range / step));
    assertAllocSize(fnName, [k + 1]);
    const edges = new Array<number>(k + 1);
    for (let i = 0; i <= k; i++) edges[i] = start + i * step;
    return edges;
  }

  if (spanLo === spanHi) {
    return [spanLo - 0.5, spanHi + 0.5];
  }

  let k: number;
  if (resolved === 'sturges') {
    k = Math.max(1, Math.ceil(Math.log2(n) + 1));
  } else if (resolved === 'sqrt') {
    k = Math.max(1, Math.ceil(Math.sqrt(n)));
  } else if (resolved === 'scott') {
    const s = sampleStdFinite(filtered);
    const h = (3.5 * s) / Math.cbrt(n);
    k = h > 0 ? Math.max(1, Math.ceil((spanHi - spanLo) / h)) : 1;
  } else if (resolved === 'fd') {
    const sorted = filtered.slice().sort((a, b) => a - b);
    const iqrVal = sortedQuantileLinear(sorted, 0.75) - sortedQuantileLinear(sorted, 0.25);
    let h = (2 * iqrVal) / Math.cbrt(n);
    if (!(h > 0)) {
      const s = sampleStdFinite(filtered);
      h = (3.5 * s) / Math.cbrt(n);
    }
    k = h > 0 ? Math.max(1, Math.ceil((spanHi - spanLo) / h)) : 1;
  } else {
    throw new TypeError(`${fnName}: unknown binMethod "${String(resolved)}"`);
  }

  return equalWidthEdges(fnName, spanLo, spanHi, k);
}

/** Find 0-based bin index for `v` in monotonically non-decreasing `edges`, or `-1` if outside. */
export function findBinIndex(v: number, edges: readonly number[], includeRight = false): number {
  if (Number.isNaN(v)) return -1;
  const k = edges.length - 1;
  if (k <= 0) return -1;
  if (v < edges[0] || v > edges[k]) return -1;
  if (!includeRight) {
    if (v === edges[k]) {
      // Rightmost non-empty bin (for repeated right edge, last bin index k-1)
      return k - 1;
    }
    // Binary search for largest idx with edges[idx] <= v < edges[idx + 1]
    let lo = 0;
    let hi = k - 1;
    while (lo <= hi) {
      const mid = (lo + hi) >>> 1;
      if (v < edges[mid]) {
        hi = mid - 1;
      } else if (v >= edges[mid + 1]) {
        lo = mid + 1;
      } else {
        return mid;
      }
    }
    return -1;
  } else {
    // IncludedEdge = 'right': first bin [e0, e1], subsequent (e_i, e_{i+1}]
    if (v === edges[0]) return 0;
    let lo = 0;
    let hi = k - 1;
    while (lo <= hi) {
      const mid = (lo + hi) >>> 1;
      if (v <= edges[mid]) {
        hi = mid - 1;
      } else if (v > edges[mid + 1]) {
        lo = mid + 1;
      } else {
        return mid;
      }
    }
    return -1;
  }
}

function normalizeCounts1D(
  fnName: string,
  raw: readonly number[],
  edges: readonly number[],
  totalCount: number,
  normalization: HistNormalization
): number[] {
  const k = raw.length;
  if (normalization === 'count') return raw.slice();
  if (normalization === 'probability') {
    return totalCount === 0 ? new Array<number>(k).fill(0) : raw.map((c) => c / totalCount);
  }
  if (normalization === 'percentage') {
    return totalCount === 0 ? new Array<number>(k).fill(0) : raw.map((c) => (100 * c) / totalCount);
  }
  if (normalization === 'countdensity') {
    return raw.map((c, i) => c / (edges[i + 1] - edges[i]));
  }
  if (normalization === 'pdf') {
    return totalCount === 0
      ? new Array<number>(k).fill(0)
      : raw.map((c, i) => c / (totalCount * (edges[i + 1] - edges[i])));
  }
  if (normalization === 'cumcount') {
    const out = new Array<number>(k);
    let acc = 0;
    for (let i = 0; i < k; i++) {
      acc += raw[i];
      out[i] = acc;
    }
    return out;
  }
  if (normalization === 'cdf') {
    const out = new Array<number>(k);
    let acc = 0;
    for (let i = 0; i < k; i++) {
      acc += raw[i];
      out[i] = totalCount === 0 ? 0 : acc / totalCount;
    }
    return out;
  }
  throw new TypeError(`${fnName}: unknown normalization "${String(normalization)}"`);
}

/**
 * Compute histogram bin counts, edges, and 1-based per-element bin assignments
 * (`histcounts`, MATLAB R2026b parity).
 *
 * Supports explicit bin count (`number`), explicit bin edges (`number[]`), or an
 * options object with `binMethod` (`'auto'`, `'scott'`, `'fd'`, `'integers'`,
 * `'sturges'`, `'sqrt'`), `binWidth`, `binLimits`, `binEdges`, `numBins`, and
 * `normalization` (`'count'`, `'probability'`, `'percentage'`, `'countdensity'`,
 * `'pdf'`, `'cumcount'`, `'cdf'`). NaN values are omitted by default (MATLAB
 * convention) and assigned bin index `0`.
 *
 * @param x - Input numeric vector or matrix vector.
 * @param binsOrEdgesOrOpts - Bin count, explicit bin edges, or options object.
 * @param opts - Optional additional options when the second argument is a bin count or edge array.
 * @returns `{ counts, edges, bin }` where `bin[i]` is 1-based (`0` if out of range or NaN).
 * @throws TypeError if `x` or options are invalid.
 * @throws RangeError if bin edges are non-monotonic or `numBins`/`binWidth` are non-positive.
 */
export function histcounts(
  x: Vec | VectorMatrix,
  binsOrEdgesOrOpts?: number | readonly number[] | HistCountsOptions,
  opts?: HistCountsOptions
): HistCountsResult {
  const a = numberVector('histcounts', x);
  const merged: HistCountsOptions = {};

  if (typeof binsOrEdgesOrOpts === 'number') {
    merged.numBins = binsOrEdgesOrOpts;
  } else if (Array.isArray(binsOrEdgesOrOpts)) {
    merged.binEdges = binsOrEdgesOrOpts;
  } else if (binsOrEdgesOrOpts !== undefined) {
    if (binsOrEdgesOrOpts === null || typeof binsOrEdgesOrOpts !== 'object') {
      throw new TypeError(
        'histcounts: second argument must be a bin count, edges array, or options object'
      );
    }
    Object.assign(merged, binsOrEdgesOrOpts);
  }
  if (opts !== undefined) {
    if (opts === null || typeof opts !== 'object' || Array.isArray(opts)) {
      throw new TypeError('histcounts: options must be a plain object');
    }
    Object.assign(merged, opts);
  }

  const finiteValues: number[] = [];
  let validNonNaN = 0;
  for (let i = 0; i < a.length; i++) {
    const v = a[i];
    if (!Number.isNaN(v)) {
      validNonNaN++;
      if (Number.isFinite(v)) finiteValues.push(v);
    }
  }

  const edges = computeAutoEdges('histcounts', finiteValues, merged);
  const k = edges.length - 1;
  const rawCounts = new Array<number>(k).fill(0);
  const bin = new Array<number>(a.length).fill(0);
  let inRangeCount = 0;

  for (let i = 0; i < a.length; i++) {
    const idx = findBinIndex(a[i], edges, false);
    if (idx >= 0) {
      rawCounts[idx]++;
      bin[i] = idx + 1;
      inRangeCount++;
    }
  }

  const normalization: HistNormalization = merged.normalization ?? 'count';
  const denom = merged.binLimits !== undefined ? inRangeCount : validNonNaN;
  const counts = normalizeCounts1D('histcounts', rawCounts, edges, denom, normalization);

  return { counts, edges, bin };
}

/**
 * Extended histogram computation invoked by `histogram()` when non-legacy options
 * (`binMethod`, `normalization`, `binEdges`, `binLimits`, `binWidth`, or explicit
 * edge array) are provided.
 *
 * @param x - Input numeric vector.
 * @param binsOrOpts - Bin count, explicit edges, or options object.
 * @param opts - Optional options object.
 * @returns `{ counts, edges }`.
 */
export function histogramExtended(
  x: Vec | VectorMatrix,
  binsOrOpts?: number | readonly number[] | HistCountsOptions,
  opts?: HistCountsOptions
): { counts: number[]; edges: number[] } {
  const isOptsObj = (v: unknown): v is HistCountsOptions =>
    typeof v === 'object' && v !== null && !Array.isArray(v);
  const skipFromBins = isOptsObj(binsOrOpts)
    ? readSkip({ skipNaN: binsOrOpts.skipNaN, skipna: binsOrOpts.skipna })
    : undefined;
  const skipFromOpts =
    opts !== undefined ? readSkip({ skipNaN: opts.skipNaN, skipna: opts.skipna }) : undefined;
  const skipNaN = skipFromBins ?? skipFromOpts ?? false;

  const a = numberVector('histogram', x);
  if (!skipNaN && a.some((v) => Number.isNaN(v))) {
    throw new Error('histogram: input contains NaN; pass { skipNaN: true } to omit it');
  }
  const clean = a.filter((v) => !Number.isNaN(v));
  if (clean.length === 0) throw new Error('histogram: input must be non-empty');
  for (let i = 0; i < clean.length; i++) {
    if (!Number.isFinite(clean[i])) {
      throw new Error('histogram: the range of the input is not finite');
    }
  }
  const { counts, edges } = histcounts(clean, binsOrOpts, opts);
  return { counts, edges };
}

/**
 * Compute bivariate 2-D histogram bin counts and edges (`histcounts2`, MATLAB R2026b parity).
 *
 * Counts `(x[i], y[i])` pairs into rectangular bins `[xEdges[r], xEdges[r+1]) x [yEdges[c], yEdges[c+1])`
 * (with the final bin along each axis closed on the right). Pairs with `NaN` in either coordinate
 * are excluded and assigned `binX[i] = 0, binY[i] = 0`.
 *
 * @param x - X-coordinate values.
 * @param y - Y-coordinate values (same length as `x`).
 * @param nbinsOrXEdgesOrOpts - Bin count(s), X edges array, or options object.
 * @param yEdgesOrOpts - Y edges array (when 3rd arg is X edges) or options object.
 * @param opts - Options object when both X and Y edges are provided positionally.
 * @returns `{ counts, xEdges, yEdges, binX, binY }`.
 * @throws RangeError when `x` and `y` have different lengths or bin options are invalid.
 */
export function histcounts2(
  x: Vec | VectorMatrix,
  y: Vec | VectorMatrix,
  nbinsOrXEdgesOrOpts?: number | readonly number[] | HistCounts2Options,
  yEdgesOrOpts?: readonly number[] | HistCounts2Options,
  opts?: HistCounts2Options
): HistCounts2Result {
  const ax = numberVector('histcounts2', x);
  const ay = numberVector('histcounts2', y);
  if (ax.length !== ay.length) {
    throw new RangeError('histcounts2: x and y must have the same length');
  }

  const merged: HistCounts2Options = {};
  if (typeof nbinsOrXEdgesOrOpts === 'number') {
    merged.numBins = [nbinsOrXEdgesOrOpts, nbinsOrXEdgesOrOpts];
  } else if (Array.isArray(nbinsOrXEdgesOrOpts)) {
    if (Array.isArray(yEdgesOrOpts)) {
      merged.xBinEdges = nbinsOrXEdgesOrOpts;
      merged.yBinEdges = yEdgesOrOpts;
    } else if (nbinsOrXEdgesOrOpts.length === 2 && yEdgesOrOpts === undefined) {
      merged.numBins = [nbinsOrXEdgesOrOpts[0], nbinsOrXEdgesOrOpts[1]];
    } else {
      merged.xBinEdges = nbinsOrXEdgesOrOpts;
    }
  } else if (nbinsOrXEdgesOrOpts !== undefined) {
    if (nbinsOrXEdgesOrOpts === null || typeof nbinsOrXEdgesOrOpts !== 'object') {
      throw new TypeError('histcounts2: invalid options argument');
    }
    Object.assign(merged, nbinsOrXEdgesOrOpts);
  }
  if (yEdgesOrOpts !== undefined && !Array.isArray(yEdgesOrOpts)) {
    Object.assign(merged, yEdgesOrOpts);
  }
  if (opts !== undefined) {
    Object.assign(merged, opts);
  }

  const finiteX: number[] = [];
  const finiteY: number[] = [];
  let validPairs = 0;
  for (let i = 0; i < ax.length; i++) {
    if (!Number.isNaN(ax[i]) && !Number.isNaN(ay[i])) {
      validPairs++;
      if (Number.isFinite(ax[i]) && Number.isFinite(ay[i])) {
        finiteX.push(ax[i]);
        finiteY.push(ay[i]);
      }
    }
  }

  const nxOpt =
    typeof merged.numBins === 'number'
      ? merged.numBins
      : merged.numBins !== undefined
        ? merged.numBins[0]
        : undefined;
  const nyOpt =
    typeof merged.numBins === 'number'
      ? merged.numBins
      : merged.numBins !== undefined
        ? merged.numBins[1]
        : undefined;
  const wxOpt =
    typeof merged.binWidth === 'number'
      ? merged.binWidth
      : merged.binWidth !== undefined
        ? merged.binWidth[0]
        : undefined;
  const wyOpt =
    typeof merged.binWidth === 'number'
      ? merged.binWidth
      : merged.binWidth !== undefined
        ? merged.binWidth[1]
        : undefined;

  const xEdges = computeAutoEdges('histcounts2', finiteX, {
    numBins: nxOpt,
    binEdges: merged.xBinEdges,
    binWidth: wxOpt,
    binLimits: merged.xBinLimits,
    binMethod: merged.binMethod,
  });
  const yEdges = computeAutoEdges('histcounts2', finiteY, {
    numBins: nyOpt,
    binEdges: merged.yBinEdges,
    binWidth: wyOpt,
    binLimits: merged.yBinLimits,
    binMethod: merged.binMethod,
  });

  const nx = xEdges.length - 1;
  const ny = yEdges.length - 1;
  assertAllocSize('histcounts2', [nx, ny]);
  const raw: number[][] = Array.from({ length: nx }, () => new Array<number>(ny).fill(0));
  const binX = new Array<number>(ax.length).fill(0);
  const binY = new Array<number>(ax.length).fill(0);
  let inRangePairs = 0;

  for (let i = 0; i < ax.length; i++) {
    if (Number.isNaN(ax[i]) || Number.isNaN(ay[i])) continue;
    const ix = findBinIndex(ax[i], xEdges, false);
    const iy = findBinIndex(ay[i], yEdges, false);
    if (ix >= 0 && iy >= 0) {
      raw[ix][iy]++;
      binX[i] = ix + 1;
      binY[i] = iy + 1;
      inRangePairs++;
    }
  }

  const norm: HistNormalization = merged.normalization ?? 'count';
  const denom =
    merged.xBinLimits !== undefined || merged.yBinLimits !== undefined ? inRangePairs : validPairs;
  let counts: number[][];

  if (norm === 'count') {
    counts = raw;
  } else if (norm === 'probability') {
    counts = raw.map((row) => row.map((c) => (denom === 0 ? 0 : c / denom)));
  } else if (norm === 'percentage') {
    counts = raw.map((row) => row.map((c) => (denom === 0 ? 0 : (100 * c) / denom)));
  } else if (norm === 'countdensity') {
    counts = raw.map((row, ix) =>
      row.map((c, iy) => c / ((xEdges[ix + 1] - xEdges[ix]) * (yEdges[iy + 1] - yEdges[iy])))
    );
  } else if (norm === 'pdf') {
    counts = raw.map((row, ix) =>
      row.map((c, iy) =>
        denom === 0
          ? 0
          : c / (denom * (xEdges[ix + 1] - xEdges[ix]) * (yEdges[iy + 1] - yEdges[iy]))
      )
    );
  } else if (norm === 'cumcount' || norm === 'cdf') {
    counts = Array.from({ length: nx }, () => new Array<number>(ny).fill(0));
    for (let ix = 0; ix < nx; ix++) {
      let rowAcc = 0;
      for (let iy = 0; iy < ny; iy++) {
        rowAcc += raw[ix][iy];
        const prev = ix > 0 ? counts[ix - 1][iy] : 0;
        counts[ix][iy] = prev + rowAcc;
      }
    }
    if (norm === 'cdf') {
      counts = counts.map((row) => row.map((c) => (denom === 0 ? 0 : c / denom)));
    }
  } else {
    throw new TypeError(`histcounts2: unknown normalization "${String(norm)}"`);
  }

  return { counts, xEdges, yEdges, binX, binY };
}

// ============================================================================
// Extended polynomial & piecewise detrend
// ============================================================================

function fitPolyDetrendSegment(
  t: readonly number[],
  y: readonly number[],
  indices: readonly number[],
  degree: number
): number[] {
  const m = indices.length;
  if (m === 0) return [];
  if (degree === 0) {
    let sum = 0;
    for (let i = 0; i < m; i++) sum += y[indices[i]];
    const avg = sum / m;
    return indices.map((idx) => y[idx] - avg);
  }
  const effDeg = Math.min(degree, m - 1);
  if (effDeg === 0) return new Array<number>(m).fill(0);

  let tMin = t[indices[0]];
  let tMax = t[indices[0]];
  for (let i = 1; i < m; i++) {
    const ti = t[indices[i]];
    if (ti < tMin) tMin = ti;
    if (ti > tMax) tMax = ti;
  }
  const halfSpan = (tMax - tMin) / 2;
  const mid = (tMin + tMax) / 2;
  const invHalf = halfSpan > 0 ? 1 / halfSpan : 0;

  const p = effDeg + 1;
  const A: number[][] = new Array(m);
  const rhs = new Array<number>(m);
  for (let i = 0; i < m; i++) {
    const u = (t[indices[i]] - mid) * invHalf;
    const row = new Array<number>(p);
    row[0] = 1;
    for (let d = 1; d < p; d++) row[d] = row[d - 1] * u;
    A[i] = row;
    rhs[i] = y[indices[i]];
  }
  const coeffs = solveDetrendLeastSquaresQR(A, rhs);
  const res = new Array<number>(m);
  for (let i = 0; i < m; i++) {
    let fit = 0;
    const row = A[i];
    for (let d = 0; d < p; d++) fit += coeffs[d] * row[d];
    res[i] = rhs[i] - fit;
  }
  return res;
}

/**
 * Extended polynomial and piecewise-polynomial detrend kernel backing `detrend`.
 *
 * Supports degree `0` (`'constant'`), degree `1` (`'linear'`), arbitrary polynomial
 * degree `n >= 0`, breakpoints (`breakpoints`), continuity control (`continuous`),
 * custom `samplePoints`, and `skipNaN`.
 *
 * @param x - Input numeric vector.
 * @param typeOrOrder - `'linear'`, `'constant'`, or integer polynomial degree `>= 0`.
 * @param breakpointsOrOpts - Breakpoint list or options object.
 * @param opts - Additional options when breakpoints are provided positionally.
 * @returns Detrended array of the same length as `x`.
 * @throws TypeError if arguments have unsupported types.
 * @throws RangeError if polynomial order is negative/non-integer or `samplePoints` length mismatches `x`.
 */
export function detrendExtended(
  x: Vec,
  typeOrOrder: 'linear' | 'constant' | number = 'linear',
  breakpointsOrOpts?: readonly number[] | DetrendOptions,
  opts?: DetrendOptions
): number[] {
  const a = numberVector('detrend', x);
  const n = a.length;

  let degree: number;
  if (typeOrOrder === 'constant') {
    degree = 0;
  } else if (typeOrOrder === 'linear') {
    degree = 1;
  } else if (typeof typeOrOrder === 'number') {
    if (!Number.isInteger(typeOrOrder) || typeOrOrder < 0) {
      throw new RangeError('detrend: polynomial order must be a non-negative integer');
    }
    degree = typeOrOrder;
  } else {
    throw new TypeError(
      'detrend: type/order must be "linear", "constant", or a non-negative integer'
    );
  }

  const options: DetrendOptions = {};
  if (Array.isArray(breakpointsOrOpts)) {
    options.breakpoints = breakpointsOrOpts;
  } else if (breakpointsOrOpts !== undefined) {
    if (breakpointsOrOpts === null || typeof breakpointsOrOpts !== 'object') {
      throw new TypeError('detrend: options must be an array of breakpoints or an options object');
    }
    Object.assign(options, breakpointsOrOpts);
  }
  if (opts !== undefined) {
    Object.assign(options, opts);
  }

  const skipNaN = readSkip(options) ?? false;
  if (n === 0) return [];

  let t: number[];
  if (options.samplePoints !== undefined) {
    if (options.samplePoints.length !== n) {
      throw new RangeError('detrend: samplePoints must have the same length as x');
    }
    t = Array.from(options.samplePoints);
    for (let i = 1; i < n; i++) {
      if (!(t[i] > t[i - 1])) {
        throw new RangeError('detrend: samplePoints must be strictly increasing');
      }
    }
  } else {
    t = Array.from({ length: n }, (_, i) => i);
  }

  const hasNaN = a.some((v) => Number.isNaN(v));
  if (hasNaN && !skipNaN) {
    return new Array<number>(n).fill(NaN);
  }

  // Filter valid breakpoints strictly inside (t[0], t[n-1])
  const rawBp = options.breakpoints ?? [];
  const knots: number[] = [];
  for (let i = 0; i < rawBp.length; i++) {
    const bp = rawBp[i];
    if (typeof bp !== 'number' || Number.isNaN(bp)) {
      throw new TypeError('detrend: breakpoints must be numeric');
    }
    if (bp > t[0] && bp < t[n - 1]) knots.push(bp);
  }
  knots.sort((p, q) => p - q);
  // Deduplicate knots
  const uniqueKnots: number[] = [];
  for (const k of knots) {
    if (uniqueKnots.length === 0 || k > uniqueKnots[uniqueKnots.length - 1]) {
      uniqueKnots.push(k);
    }
  }

  const continuous = options.continuous ?? degree >= 1;

  // Single-segment polynomial fit (no breakpoints)
  if (uniqueKnots.length === 0) {
    const validIdx: number[] = [];
    for (let i = 0; i < n; i++) {
      if (!Number.isNaN(a[i])) validIdx.push(i);
    }
    const out = new Array<number>(n).fill(NaN);
    if (validIdx.length === 0) return out;
    const res = fitPolyDetrendSegment(t, a, validIdx, degree);
    for (let i = 0; i < validIdx.length; i++) out[validIdx[i]] = res[i];
    return out;
  }

  // Discontinuous piecewise fit (or constant piecewise)
  if (!continuous || degree === 0) {
    const out = new Array<number>(n).fill(NaN);
    const bounds = [-Infinity, ...uniqueKnots, Infinity];
    for (let s = 0; s < bounds.length - 1; s++) {
      const lo = bounds[s];
      const hi = bounds[s + 1];
      const segIdx: number[] = [];
      for (let i = 0; i < n; i++) {
        if (!Number.isNaN(a[i]) && t[i] >= lo && t[i] < hi) {
          segIdx.push(i);
        }
      }
      if (segIdx.length === 0) continue;
      const res = fitPolyDetrendSegment(t, a, segIdx, degree);
      for (let i = 0; i < segIdx.length; i++) out[segIdx[i]] = res[i];
    }
    return out;
  }

  // Continuous piecewise degree-d polynomial via C^0 truncated-power basis:
  // {1, u, ..., u^d} union { (u - u_k)_+^r : 1 <= r <= d, k in uniqueKnots }
  const validIdx: number[] = [];
  for (let i = 0; i < n; i++) {
    if (!Number.isNaN(a[i])) validIdx.push(i);
  }
  const out = new Array<number>(n).fill(NaN);
  if (validIdx.length === 0) return out;

  const tMin = t[0];
  const tMax = t[n - 1];
  const mid = (tMin + tMax) / 2;
  const invHalf = tMax > tMin ? 2 / (tMax - tMin) : 0;
  const uKnots = uniqueKnots.map((bp) => (bp - mid) * invHalf);

  const nCols = degree + 1 + uniqueKnots.length * degree;
  const A: number[][] = new Array(validIdx.length);
  const rhs = new Array<number>(validIdx.length);

  for (let rowIdx = 0; rowIdx < validIdx.length; rowIdx++) {
    const i = validIdx[rowIdx];
    const u = (t[i] - mid) * invHalf;
    const row = new Array<number>(nCols);
    row[0] = 1;
    for (let d = 1; d <= degree; d++) row[d] = row[d - 1] * u;
    let col = degree + 1;
    for (let k = 0; k < uKnots.length; k++) {
      const diff = u - uKnots[k];
      if (diff > 0) {
        let pwr = diff;
        for (let d = 1; d <= degree; d++) {
          row[col++] = pwr;
          pwr *= diff;
        }
      } else {
        for (let d = 1; d <= degree; d++) row[col++] = 0;
      }
    }
    A[rowIdx] = row;
    rhs[rowIdx] = a[i];
  }

  const coeffs = solveDetrendLeastSquaresQR(A, rhs);
  for (let rowIdx = 0; rowIdx < validIdx.length; rowIdx++) {
    let fit = 0;
    const row = A[rowIdx];
    for (let c = 0; c < nCols; c++) fit += coeffs[c] * row[c];
    out[validIdx[rowIdx]] = rhs[rowIdx] - fit;
  }
  return out;
}

// ============================================================================
// Extended zscore (ddof + skipNaN) & rms
// ============================================================================

/**
 * Compute z-scores `(x_i - mean) / std` with configurable `ddof` (default `0`,
 * population std) and optional `skipNaN`.
 *
 * @param x - Input numeric vector.
 * @param opts - `{ ddof?: number; skipNaN?: boolean; skipna?: boolean }`.
 * @returns Z-score array of the same length as `x`.
 * @throws RangeError if `ddof` is not a non-negative integer.
 * @throws Error if standard deviation is zero on non-empty constant input when `ddof === 0` and `!skipNaN`.
 */
export function zscoreExtended(x: Vec, opts?: ZScoreOptions): number[] {
  const a = numberVector('zscore', x);
  if (a.length === 0) return [];
  const ddof = opts?.ddof ?? 0;
  if (!Number.isInteger(ddof) || ddof < 0) {
    throw new RangeError('zscore: ddof must be a non-negative integer');
  }
  const skipNaN = opts !== undefined ? (readSkip(opts) ?? false) : false;

  const valid = skipNaN ? a.filter((v) => !Number.isNaN(v)) : a;
  if (!skipNaN && a.some((v) => Number.isNaN(v))) {
    return new Array<number>(a.length).fill(NaN);
  }
  const n = valid.length;
  if (n === 0 || n <= ddof) {
    return new Array<number>(a.length).fill(NaN);
  }

  let m = 0;
  for (let i = 0; i < n; i++) m += valid[i];
  m /= n;

  let m2 = 0;
  let hasDiff = false;
  for (let i = 0; i < n; i++) {
    const d = valid[i] - m;
    if (d !== 0) hasDiff = true;
    m2 += d * d;
  }
  let s: number;
  if (hasDiff && !(m2 >= SQUARES_SAFE_MIN && m2 < Infinity)) {
    const scale = powerOfTwoScaleOf(valid);
    const scaled = divideByScale(valid, scale);
    let sm = 0;
    for (let i = 0; i < n; i++) sm += scaled[i];
    sm /= n;
    let sm2 = 0;
    for (let i = 0; i < n; i++) {
      const d = scaled[i] - sm;
      sm2 += d * d;
    }
    s = Math.sqrt(sm2 / (n - ddof)) * scale;
  } else {
    s = Math.sqrt(m2 / (n - ddof));
  }

  if (s === 0) {
    throw new Error('zscore: standard deviation is zero (constant input)');
  }
  return a.map((v) => (Number.isNaN(v) ? NaN : (v - m) / s));
}

/**
 * Root-mean-square (RMS) level of `x`: `sqrt(mean(x_i^2))`.
 *
 * Uses power-of-two rescaling to prevent intermediate overflow/underflow on
 * extreme magnitudes. Returns `NaN` for empty input; propagates `NaN` unless
 * `{ skipNaN: true }` (or `{ skipna: true }`) is passed.
 *
 * @param x - Input numeric vector or matrix vector.
 * @param opts - Optional NaN policy (`{ skipNaN?: boolean; skipna?: boolean }`).
 * @returns The root-mean-square value of `x`.
 */
export function rms(x: Vec | VectorMatrix, opts?: { skipNaN?: boolean; skipna?: boolean }): number {
  const skipNaN =
    opts !== undefined && opts !== null && typeof opts === 'object'
      ? (readSkip(opts) ?? false)
      : false;
  const raw = numberVector('rms', x);
  if (raw.length === 0) return NaN;

  const vals: number[] = [];
  for (let i = 0; i < raw.length; i++) {
    const v = raw[i];
    if (Number.isNaN(v)) {
      if (skipNaN) continue;
      return NaN;
    }
    if (!Number.isFinite(v)) return Infinity;
    vals.push(v);
  }
  const n = vals.length;
  if (n === 0) return NaN;

  let sumSq = 0;
  let anyNonZero = false;
  for (let i = 0; i < n; i++) {
    if (vals[i] !== 0) anyNonZero = true;
    sumSq += vals[i] * vals[i];
  }
  if (anyNonZero && !(sumSq >= SQUARES_SAFE_MIN && sumSq < Infinity)) {
    const scale = powerOfTwoScaleOf(vals);
    const scaled = divideByScale(vals, scale);
    let ss = 0;
    for (let i = 0; i < n; i++) ss += scaled[i] * scaled[i];
    return Math.sqrt(ss / n) * scale;
  }
  return Math.sqrt(sumSq / n);
}
