import { mathTyped } from '@danielsimonjr/mathts-core';
/**
 * Descriptive-statistics composites (Wave A of the domain gap analysis).
 *
 * These are thin, exact compositions over primitives that already exist in the
 * package — `mean`, `std`, `variance`, `sum` (typed) and `quantileSeq` (factory).
 * Nothing here re-implements a reduction the library already provides; each
 * function is the missing *connector* identified in
 * `docs/roadmap/DOMAIN_FUNCTION_GAP_ANALYSIS_2026-06-30.md`.
 *
 * Conventions match NumPy/SciPy defaults (verified against an oracle):
 *   - `skewness`/`kurtosis` use population central moments (SciPy `bias=true`),
 *     with an opt-in sample bias correction.
 *   - `kurtosis` returns excess kurtosis (SciPy `fisher=true`) by default.
 *   - `zscore` uses population std (`ddof=0`); `sem` uses sample std (`ddof=1`).
 */
import { signalVectorFunction } from '@danielsimonjr/mathts-geometry/internal';
import {
  histogramExtended,
  zscoreExtended,
  type HistCountsOptions,
  type ZScoreOptions,
} from './hist-detrend-ext.js';
import { rankdata } from './moments.js';
import {
  hasNaN,
  numberVector,
  readSkip,
  type VectorMatrix,
} from '@danielsimonjr/mathts-matrix/internal';
import { mean as _mean, std as _std, sum as _sum } from '@danielsimonjr/mathts-arithmetic/internal';
import { deviationSums, scaledDeviationSums } from '@danielsimonjr/mathts-core/factory-substrate';
import { createQuantileSeq } from '../quantileSeq.js';
import { createPartitionSelect } from '../partition-select.js';
import { createIsNumeric } from '@danielsimonjr/mathts-core/factory-substrate';
import { factoryScope } from '@danielsimonjr/mathts-arithmetic/internal';
import { assertAllocSize } from '@danielsimonjr/mathts-matrix/internal';
import { SQUARES_SAFE_MIN } from '@danielsimonjr/mathts-core';

type Quantile = (data: readonly number[], p: number, opts?: { skipNaN?: boolean }) => number;
// Direct domain imports can precede package activation. Build only the missing dependencies.
let localQuantile: Quantile | undefined;
const _quantileSeq: Quantile = (...args) => {
  const active = factoryScope.quantileSeq as Quantile | undefined;
  if (active) return active(...args);
  if (!localQuantile) {
    const isNumeric = createIsNumeric(factoryScope as Parameters<typeof createIsNumeric>[0]);
    const partitionSelect = createPartitionSelect({ ...factoryScope, isNumeric } as Parameters<
      typeof createPartitionSelect
    >[0]);
    localQuantile = createQuantileSeq({ ...factoryScope, partitionSelect } as Parameters<
      typeof createQuantileSeq
    >[0]) as Quantile;
  }
  return localQuantile(...args);
};

/** Options of the functions that follow the NaN policy of `mean` and `median`. */
export interface NaNPolicyOptions {
  /** Omit NaN values. `±Infinity` is kept. */
  skipNaN?: boolean;
  /** Pandas spelling of {@link NaNPolicyOptions.skipNaN}. */
  skipna?: boolean;
}

function skipOf(opts: NaNPolicyOptions | undefined): boolean {
  // A last argument that is not an object (an Array.map index, null) is no options.
  if (opts === null || typeof opts !== 'object') return false;
  return readSkip(opts) ?? false;
}

type Vec = readonly number[] | Float64Array;

const mean = (x: number[]): number => _mean(x) as number;
const stdPop = (x: number[]): number => _std(x, 'uncorrected') as number;
const stdSample = (x: number[]): number => _std(x) as number; // default is unbiased (n-1)
const sum = (x: number[]): number => _sum(x) as number;

/**
 * Spearman rank correlation coefficient ρ — the Pearson correlation of the
 * rank-transformed inputs (ties broken by average ranks via {@link rankdata}).
 * Unlike Pearson, it measures any MONOTONIC relationship, so a monotonic
 * non-linear pair (e.g. `y = x²` on positives) gives ρ = 1. Result is in [−1, 1].
 *
 * @throws if the inputs differ in length or a rank vector is constant.
 */
export const spearman = /* @__PURE__ */ mathTyped('spearman', {
  'any, any': spearmanValue,
}) as typeof spearmanValue;

function spearmanValue(x: Vec | VectorMatrix, y: Vec | VectorMatrix): number {
  x = numberVector('spearman', x);
  y = numberVector('spearman', y);
  const rx = rankdata(x);
  const ry = rankdata(y);
  const n = rx.length;
  if (n !== ry.length) throw new Error('spearman: inputs must have equal length');
  if (n === 0) return NaN;
  const mx = mean(rx);
  const my = mean(ry);
  let sxy = 0;
  let sxx = 0;
  let syy = 0;
  for (let i = 0; i < n; i++) {
    const dx = rx[i] - mx;
    const dy = ry[i] - my;
    sxy += dx * dy;
    sxx += dx * dx;
    syy += dy * dy;
  }
  if (sxx === 0 || syy === 0) {
    throw new Error('spearman: a rank vector is constant; correlation undefined');
  }
  return sxy / Math.sqrt(sxx * syy);
}

/** Geometric mean: `exp(mean(ln x))` (stable form). All entries must be > 0. */
export function gmean(x: Vec | VectorMatrix): number {
  const a = numberVector('gmean', x);
  if (a.length === 0) return NaN; // empty is undefined (graceful NaN, numpy parity)
  if (a.some((v) => v <= 0)) throw new Error('gmean: all entries must be > 0');
  return Math.exp(mean(a.map(Math.log)));
}

/** Harmonic mean: `n / Σ(1/xᵢ)`. All entries must be > 0. */
export function hmean(x: Vec | VectorMatrix): number {
  const a = numberVector('hmean', x);
  if (a.length === 0) return NaN; // empty is undefined (graceful NaN, numpy parity)
  if (a.some((v) => v <= 0)) throw new Error('hmean: all entries must be > 0');
  return a.length / sum(a.map((v) => 1 / v));
}

/** Interquartile range: `Q3 − Q1` via `quantileSeq`. */
export function iqr(x: Vec | VectorMatrix, opts?: NaNPolicyOptions): number {
  const skipNaN = skipOf(opts);
  // quantileSeq has an exact path and reads a nested array, so iqr keeps its input as is.
  const a = ('toArray' in x ? x.toArray() : Array.isArray(x) ? x : Array.from(x)) as number[];
  return (
    (_quantileSeq(a, 0.75, { skipNaN }) as number) - (_quantileSeq(a, 0.25, { skipNaN }) as number)
  );
}

/** Standard error of the mean: `sampleStd / √n`. */
export function sem(x: Vec | VectorMatrix): number {
  const a = numberVector('sem', x);
  if (a.length === 0) return NaN;
  return stdSample(a) / Math.sqrt(a.length);
}

/**
 * Z-scores: `(xᵢ − mean) / std`, using population std by default (SciPy `zscore`
 * default, `ddof = 0`). Pass `{ ddof: 1 }` for sample standard deviation (MATLAB
 * default) and/or `{ skipNaN: true }` to omit NaN entries. Returns an array the
 * same length as the input.
 */
export const zscore = /* @__PURE__ */ signalVectorFunction<Vec, [ZScoreOptions?], number[]>(
  'zscore',
  ['any', 'any, Object | undefined'],
  zscoreValue
);

function zscoreValue(x: Vec, opts?: ZScoreOptions): number[] {
  if (opts !== undefined) return zscoreExtended(x, opts);
  const a = numberVector('zscore', x);
  if (a.length === 0) return []; // empty in → empty out (graceful)
  const m = mean(a);
  const s = stdPop(a);
  if (s === 0) throw new Error('zscore: standard deviation is zero (constant input)');
  return a.map((v) => (v - m) / s);
}

/**
 * Kendall's τ_b rank correlation coefficient — a tie-corrected measure of
 * ordinal association based on the difference between concordant and discordant
 * pairs. Complements {@link spearman} (rank Pearson) and Pearson `corr`.
 * Returns τ_b = (P − Q) / √((n₀ − n₁)(n₀ − n₂)), matching `scipy.stats.kendalltau`
 * (`variant='b'`, its default), where n₀ = n(n−1)/2 and n₁/n₂ are the tie-pair
 * counts in x and y respectively.
 *
 * @example kendallTau([1,2,3,4,5], [2,1,4,3,5]) // 0.6
 */
export function _kendallTauCore(
  x: Vec,
  y: Vec
): { tau: number; P: number; Q: number; hasTies: boolean; n: number } {
  const n = x.length;
  if (n !== y.length) throw new Error('kendallTau: inputs must have equal length');
  if (n < 2) return { tau: NaN, P: 0, Q: 0, hasTies: false, n };
  // SciPy `nan_policy='propagate'`: `Math.sign(NaN)` is NaN, and the pair count skipped it.
  if (hasNaN(x) || hasNaN(y)) {
    return { tau: NaN, P: 0, Q: 0, hasTies: false, n };
  }
  let P = 0;
  let Q = 0;
  for (let i = 0; i < n; i++) {
    for (let j = i + 1; j < n; j++) {
      const s = Math.sign(x[j] - x[i]) * Math.sign(y[j] - y[i]);
      if (s > 0) P++;
      else if (s < 0) Q++;
    }
  }
  const n0 = (n * (n - 1)) / 2;
  const tiePairs = (arr: Vec): number => {
    const counts = new Map<number, number>();
    for (const v of arr) counts.set(v, (counts.get(v) ?? 0) + 1);
    let s = 0;
    for (const c of counts.values()) s += (c * (c - 1)) / 2;
    return s;
  };
  const n1 = tiePairs(x);
  const n2 = tiePairs(y);
  const denom = Math.sqrt((n0 - n1) * (n0 - n2));
  const hasTies = n1 > 0 || n2 > 0;
  if (denom === 0) return { tau: NaN, P, Q, hasTies, n };
  return { tau: (P - Q) / denom, P, Q, hasTies, n };
}

/** Kendall's rank correlation τ for paired samples (τ only; use `kendalltau` for p-value). */
export const kendallTau = /* @__PURE__ */ mathTyped('kendallTau', {
  'any, any': kendallTauValue,
}) as typeof kendallTauValue;

function kendallTauValue(x: Vec | VectorMatrix, y: Vec | VectorMatrix): number {
  x = numberVector('kendallTau', x);
  y = numberVector('kendallTau', y);
  return _kendallTauCore(x, y).tau;
}

// ===========================================================================
// Descriptive conveniences — Wave D
// ===========================================================================

/** Peak-to-peak / statistical range: max − min. (`np.ptp`; `range` is taken.) */
export function ptp(x: Vec | VectorMatrix, opts?: NaNPolicyOptions): number {
  const skipNaN = skipOf(opts);
  const a = numberVector('ptp', x);
  if (a.length === 0) return NaN;
  let lo = Infinity;
  let hi = -Infinity;
  let seen = false;
  for (const v of a) {
    if (v !== v) {
      if (skipNaN) continue;
      return NaN;
    }
    if (!seen) {
      lo = hi = v;
      seen = true;
      continue;
    }
    if (v < lo) lo = v;
    if (v > hi) hi = v;
  }
  return seen ? hi - lo : NaN;
}

/** Coefficient of variation: population-std / mean (`scipy.stats.variation`, ddof=0). */
export function variation(x: Vec | VectorMatrix): number {
  const a = numberVector('variation', x);
  return stdPop(a) / mean(a);
}

/** Trimmed mean — drop `proportion` of the sorted data from each tail. `scipy.stats.trim_mean`. */
export function trimmedMean(x: Vec | VectorMatrix, proportion: number): number {
  if (proportion < 0 || proportion >= 0.5) {
    throw new Error('trimmedMean: proportion must be in [0, 0.5)');
  }
  const a = numberVector('trimmedMean', x).sort((p, q) => p - q);
  const k = Math.floor(a.length * proportion);
  return mean(a.slice(k, a.length - k));
}

/** Summary statistics bundle (`scipy.stats.describe`): sample variance (ddof=1); biased Fisher skew/kurtosis. */
export interface DescribeResult {
  nobs: number;
  min: number;
  max: number;
  mean: number;
  variance: number;
  /** Sample standard deviation (ddof = 1), like pandas `Series.describe`. */
  std: number;
  /** 25th / 50th / 75th percentiles via `quantileSeq` (NumPy `linear`). */
  q25: number;
  q50: number;
  q75: number;
  skewness: number;
  kurtosis: number;
}

/**
 * Return summary statistics of `x`, as `scipy.stats.describe` does.
 *
 * The variance is the sample variance (ddof = 1). The skewness and the excess kurtosis are
 * the biased estimates.
 *
 * The default NaN policy follows `scipy.stats.describe` (`nan_policy='propagate'`): a NaN in `x`
 * gives `nobs = x.length` and NaN in every other field. With `{ skipNaN: true }`, the result is
 * `describe` of the values that are not NaN, and `nobs` counts them. If none remain, `nobs` is 0
 * and the other fields are NaN. `Infinity` is kept, which differs from SciPy `nan_policy='omit'`.
 *
 * @param x - The sample.
 * @param opts - `{ skipNaN?: boolean; skipna?: boolean }`. The two names are aliases.
 * @throws Error if `x` is empty.
 * @throws TypeError if `opts` is not a plain object, holds an unknown option, or holds a
 *   non-boolean or conflicting `skipNaN` / `skipna`.
 */
export function describe(
  x: Vec | VectorMatrix,
  opts?: { skipNaN?: boolean; skipna?: boolean }
): DescribeResult {
  let skip = false;
  if (opts !== undefined) {
    if (opts === null || typeof opts !== 'object' || (opts as object).constructor !== Object) {
      throw new TypeError('describe: options must be an object with skipNaN or skipna (boolean)');
    }
    // for...in also sees inherited keys, which readSkip reads too.
    for (const key in opts) {
      if (key !== 'skipNaN' && key !== 'skipna') {
        throw new TypeError(
          `describe: unknown option "${key}"; the options are skipNaN and skipna (boolean)`
        );
      }
    }
    skip = readSkip(opts) ?? false;
  }
  let a = numberVector('describe', x);
  if (a.length < 1) throw new Error('describe: input must be non-empty');
  let hasNaN = false;
  for (const v of a) {
    if (v !== v) {
      hasNaN = true;
      break;
    }
  }
  if (hasNaN) {
    const kept = skip ? a.filter((v) => v === v) : [];
    if (kept.length === 0) {
      return {
        nobs: skip ? 0 : a.length,
        min: NaN,
        max: NaN,
        mean: NaN,
        variance: NaN,
        std: NaN,
        q25: NaN,
        q50: NaN,
        q75: NaN,
        skewness: NaN,
        kurtosis: NaN,
      };
    }
    a = kept;
  }
  const n = a.length;
  const m = mean(a);
  let lo = a[0];
  let hi = a[0];
  for (const v of a) {
    if (v < lo) lo = v;
    if (v > hi) hi = v;
  }
  const plain = deviationSums(a, m);
  const variance = plain.m2 / (n - 1);
  // The std of the sample, and the skewness and the kurtosis, keep every digit when the squares
  // are subnormal or the powers leave the range (#1280): see `momentInput` in
  // `statistics/reductions/moments.ts`. A sample of one value keeps the NaN variance, so its std stays NaN.
  const std =
    n > 1 && !(plain.m2 >= SQUARES_SAFE_MIN && plain.m2 < Infinity)
      ? stdSample(a)
      : Math.sqrt(variance);
  const moments = scaledDeviationSums(a, mean, plain);
  const mu2 = moments.m2 / n;
  return {
    nobs: n,
    min: lo,
    max: hi,
    mean: m,
    variance,
    std,
    q25: _quantileSeq(a, 0.25) as number,
    q50: _quantileSeq(a, 0.5) as number,
    q75: _quantileSeq(a, 0.75) as number,
    skewness: moments.m3 / n / Math.pow(mu2, 1.5),
    kurtosis: moments.m4 / n / (mu2 * mu2) - 3,
  };
}

/** Histogram counts and bin edges (`np.histogram`) — `bins` equal-width bins over [min, max]. */
export interface HistogramResult {
  counts: number[];
  edges: number[];
}

/**
 * Count the values of `x` in `bins` equal-width bins from the minimum to the maximum.
 *
 * The last bin includes the maximum. If all values are equal, the range is that value
 * plus and minus 0.5.
 *
 * NaN throws, as `numpy.histogram`. With `{ skipNaN: true }` or `{ skipna: true }`, NaN is omitted.
 * An infinite value throws, because the range is not finite.
 *
 * @throws Error if `x` is empty (after the NaN skip), has NaN, or has an infinite value; if `bins` is not a positive integer.
 */
export function histogram(
  x: Vec | VectorMatrix,
  bins: number | readonly number[] | HistCountsOptions = 10,
  opts?: HistCountsOptions
): HistogramResult {
  const hasExtOpt =
    typeof bins !== 'number' ||
    (opts !== undefined &&
      opts !== null &&
      typeof opts === 'object' &&
      (opts.binMethod !== undefined ||
        opts.normalization !== undefined ||
        opts.binEdges !== undefined ||
        opts.binLimits !== undefined ||
        opts.binWidth !== undefined ||
        opts.numBins !== undefined));
  if (hasExtOpt) {
    return histogramExtended(x, bins, opts);
  }
  const skipNaN = skipOf(opts);
  let a = numberVector('histogram', x);
  if (a.some((v) => v !== v)) {
    if (!skipNaN) {
      throw new Error('histogram: input contains NaN; pass { skipNaN: true } to omit it');
    }
    a = a.filter((v) => v === v);
  }
  if (a.length === 0) throw new Error('histogram: input must be non-empty');
  if (!Number.isInteger(bins) || bins < 1)
    throw new Error('histogram: bins must be a positive integer');
  assertAllocSize('histogram', [bins + 1]);
  let lo = a[0];
  let hi = a[0];
  for (const v of a) {
    if (v < lo) lo = v;
    if (v > hi) hi = v;
  }
  if (!Number.isFinite(lo) || !Number.isFinite(hi)) {
    throw new Error('histogram: the range of the input is not finite');
  }
  if (lo === hi) {
    lo -= 0.5;
    hi += 0.5;
  }
  const width = (hi - lo) / bins;
  const edges = Array.from({ length: bins + 1 }, (_, i) => lo + i * width);
  const counts = new Array<number>(bins).fill(0);
  for (const v of a) {
    let idx = Math.floor((v - lo) / width);
    if (idx === bins) idx = bins - 1;
    if (idx >= 0 && idx < bins) counts[idx]++;
  }
  return { counts, edges };
}
