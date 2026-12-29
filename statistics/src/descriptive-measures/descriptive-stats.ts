import { mathTyped } from '@danielsimonjr/mathts-core';
/**
 * Descriptive-statistics composites (Wave A of the domain gap analysis).
 *
 * Conventions match NumPy/SciPy defaults (verified against an oracle):
 *   - `skewness`/`kurtosis` use population central moments (SciPy `bias=true`),
 *     with an opt-in sample bias correction.
 *   - `kurtosis` returns excess kurtosis (SciPy `fisher=true`) by default.
 *   - `zscore` uses population std (`ddof=0`); `sem` uses sample std (`ddof=1`).
 */
import {
  matrixVector,
  vectorResult,
  type OutputMatrix,
} from '@danielsimonjr/mathts-geometry/internal';
import {
  histogramExtended,
  type HistCountsOptions,
  type ZScoreOptions,
} from './hist-detrend-ext.js';
import { rankdata, type StatsNanPolicy } from './moments.js';
export type { ZScoreOptions };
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
import {
  assertAllocSize,
  hasAxisOptions,
  reduceWithAxisOptions,
  type AxisReduceOptions,
} from '@danielsimonjr/mathts-matrix/internal';
import { SQUARES_SAFE_MIN } from '@danielsimonjr/mathts-core';
import { assertNumpyQuantileMethod, type NumpyQuantileMethod } from '../quantile-numpy-methods.js';

type Quantile = (
  data: readonly number[],
  p: number,
  opts?: { skipNaN?: boolean; method?: string }
) => number;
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

/** 2 * Φ⁻¹(0.75), the standard normal interquartile range (`scipy.stats.iqr(..., scale='normal')`). */
const NORMAL_IQR_SCALE = 1.3489795003921634;

/** Options of the functions that follow the NaN policy of `mean` and `median`. */
export interface NaNPolicyOptions {
  /** Omit NaN values. `±Infinity` is kept. */
  skipNaN?: boolean;
  /** Pandas spelling of {@link NaNPolicyOptions.skipNaN}. */
  skipna?: boolean;
}

/** Options for {@link iqr} (`scipy.stats.iqr` parity). */
export interface IqrOptions extends NaNPolicyOptions {
  /** Lower and upper percentiles in `[0, 100]` (default `[25, 75]`). */
  rng?: readonly [number, number];
  /** Scale divisor: `'raw'` (1, default), `'normal'` (`2*Φ⁻¹(0.75)`), or a positive finite number. */
  scale?: number | 'raw' | 'normal';
  /** Quantile interpolation method (NumPy/SciPy method name). */
  method?: NumpyQuantileMethod;
  /** SciPy alias of {@link method}. */
  interpolation?: NumpyQuantileMethod;
  /** SciPy NaN policy: `'propagate'` (default), `'omit'`, or `'raise'`. */
  nanPolicy?: StatsNanPolicy;
  /** SciPy snake_case alias of {@link nanPolicy}. */
  nan_policy?: StatsNanPolicy;
}

/** Options for {@link trimmedMean}. */
export interface TrimmedMeanOptions extends NaNPolicyOptions {
  /** If `true`, interpret `proportion` as MATLAB total percentage `[0, 100)` trimmed equally from both tails. */
  percent?: boolean;
  /** Tail count rounding mode: `'floor'` (default, SciPy), `'round'` (MATLAB default), or `'weighted'`. */
  flag?: 'floor' | 'round' | 'weighted';
  /** NaN handling policy (`'propagate' | 'omit' | 'raise'`). */
  nanPolicy?: StatsNanPolicy;
}

/** Options for {@link histogram} (`numpy.histogram` / Mathcad `hist` parity). */
export interface HistogramOptions extends NaNPolicyOptions {
  /** Lower and upper bin range `[min, max]` when `bins` is an integer count. */
  range?: readonly [number, number];
  /** If `true`, normalize counts to a probability density (integral = 1). */
  density?: boolean;
  /** Optional observation weights (same length as input). */
  weights?: readonly number[] | Float64Array;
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

const IQR_OPTION_KEYS: ReadonlySet<string> = new Set([
  'rng',
  'scale',
  'method',
  'interpolation',
  'nanPolicy',
  'nan_policy',
  'skipNaN',
  'skipna',
]);

/** Interquartile range (`scipy.stats.iqr`): `Q(rng[1]) − Q(rng[0])`, optionally scaled. */
export function iqr(x: Vec | VectorMatrix, opts?: IqrOptions): number {
  let loPct = 25;
  let hiPct = 75;
  let divisor = 1;
  let method: NumpyQuantileMethod = 'linear';
  let skipNaN = false;
  let raiseOnNaN = false;

  if (opts !== null && typeof opts === 'object') {
    for (const key of Object.keys(opts)) {
      if (!IQR_OPTION_KEYS.has(key)) {
        throw new TypeError(`iqr: unknown option "${key}"`);
      }
    }
    if (opts.rng !== undefined) {
      if (
        !Array.isArray(opts.rng) ||
        opts.rng.length !== 2 ||
        typeof opts.rng[0] !== 'number' ||
        typeof opts.rng[1] !== 'number' ||
        !(opts.rng[0] >= 0 && opts.rng[0] <= 100 && opts.rng[1] >= 0 && opts.rng[1] <= 100) ||
        opts.rng[0] > opts.rng[1]
      ) {
        throw new RangeError('iqr: rng must be a [low, high] pair in [0, 100] with low <= high');
      }
      loPct = opts.rng[0];
      hiPct = opts.rng[1];
    }
    if (opts.scale !== undefined && opts.scale !== 'raw') {
      if (opts.scale === 'normal') {
        divisor = NORMAL_IQR_SCALE;
      } else if (typeof opts.scale === 'number' && Number.isFinite(opts.scale) && opts.scale > 0) {
        divisor = opts.scale;
      } else {
        throw new TypeError(
          `iqr: scale must be 'raw', 'normal', or a positive finite number (got ${String(opts.scale)})`
        );
      }
    }
    if (
      opts.method !== undefined &&
      opts.interpolation !== undefined &&
      opts.method !== opts.interpolation
    ) {
      throw new TypeError('iqr: method and interpolation disagree');
    }
    const rawMethod = opts.method ?? opts.interpolation;
    if (rawMethod !== undefined) {
      method = assertNumpyQuantileMethod(rawMethod);
    }
    const np = opts.nanPolicy ?? opts.nan_policy;
    if (np !== undefined && np !== 'propagate' && np !== 'omit' && np !== 'raise') {
      throw new TypeError(`iqr: invalid nanPolicy "${String(np)}"`);
    }
    const skip = readSkip(opts);
    skipNaN = np === 'omit' || skip === true;
    raiseOnNaN = np === 'raise';
  }

  const a = ('toArray' in x ? x.toArray() : Array.isArray(x) ? x : Array.from(x)) as number[];
  if (raiseOnNaN && hasNaN(numberVector('iqr', x))) {
    throw new RangeError('iqr: input contains NaN');
  }
  const hi = _quantileSeq(a, hiPct / 100, { skipNaN, method }) as number;
  const lo = _quantileSeq(a, loPct / 100, { skipNaN, method }) as number;
  return (hi - lo) / divisor;
}

/** Standard error of the mean: `sampleStd / √n`. */
export function sem(x: Vec | VectorMatrix): number {
  const a = numberVector('sem', x);
  if (a.length === 0) return NaN;
  return stdSample(a) / Math.sqrt(a.length);
}

const ZSCORE_OPTION_KEYS: ReadonlySet<string> = new Set([
  'ddof',
  'nanPolicy',
  'nan_policy',
  'skipNaN',
  'skipna',
]);

/**
 * Z-scores: `(xᵢ − mean) / std`, using population std (`ddof=0`) by default
 * (SciPy `zscore`). Pass `{ ddof: 1 }` for sample std (MATLAB default).
 */
export const zscore = /* @__PURE__ */ mathTyped('zscore', {
  any: (x: Vec | VectorMatrix) => zscoreImpl(x),
  'any, any': (x: Vec | VectorMatrix, opts: ZScoreOptions | undefined) => zscoreImpl(x, opts),
}) as ((x: Vec, opts?: ZScoreOptions) => number[]) &
  ((x: VectorMatrix, opts?: ZScoreOptions) => OutputMatrix);

function zscoreImpl(x: Vec | VectorMatrix, opts?: ZScoreOptions): number[] | OutputMatrix {
  let ddof = 0;
  let policy: StatsNanPolicy = 'propagate';
  if (opts !== undefined) {
    if (
      opts === null ||
      typeof opts !== 'object' ||
      Array.isArray(opts) ||
      ArrayBuffer.isView(opts)
    ) {
      throw new TypeError('zscore: options must be a plain object');
    }
    for (const key of Object.keys(opts)) {
      if (!ZSCORE_OPTION_KEYS.has(key)) {
        throw new TypeError(`zscore: unknown option "${key}"`);
      }
    }
    if (opts.ddof !== undefined) {
      if (typeof opts.ddof !== 'number' || !Number.isInteger(opts.ddof) || opts.ddof < 0) {
        throw new TypeError('zscore: ddof must be a non-negative integer');
      }
      ddof = opts.ddof;
    }
    const np = opts.nanPolicy ?? opts.nan_policy;
    if (np !== undefined && np !== 'propagate' && np !== 'omit' && np !== 'raise') {
      throw new TypeError(`zscore: invalid nanPolicy "${String(np)}"`);
    }
    const skip = readSkip(opts);
    policy = np ?? (skip ? 'omit' : 'propagate');
  }
  const a = numberVector('zscore', x);
  if (a.length === 0) return matrixVector(x) ? vectorResult(x, []) : [];
  let scores: number[];
  if (hasNaN(a)) {
    if (policy === 'raise') throw new RangeError('zscore: input contains NaN');
    if (policy === 'propagate') {
      scores = new Array<number>(a.length).fill(NaN);
    } else {
      const valid = a.filter((v) => !Number.isNaN(v));
      if (valid.length <= ddof) {
        scores = new Array<number>(a.length).fill(NaN);
      } else {
        const m = mean(valid);
        const s = _std(valid, { ddof }) as number;
        if (s === 0) throw new Error('zscore: standard deviation is zero (constant input)');
        scores = a.map((v) => (Number.isNaN(v) ? NaN : (v - m) / s));
      }
    }
  } else {
    if (a.length <= ddof) {
      scores = new Array<number>(a.length).fill(NaN);
    } else {
      const m = mean(a);
      const s = ddof === 0 ? stdPop(a) : (_std(a, { ddof }) as number);
      if (s === 0) throw new Error('zscore: standard deviation is zero (constant input)');
      scores = a.map((v) => (v - m) / s);
    }
  }
  return matrixVector(x) ? vectorResult(x, scores) : scores;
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

/** Options of {@link ptp}: the NaN policy, plus `axis`, `keepdims`, `where`, `out`. */
export type PtpOptions = NaNPolicyOptions &
  Pick<AxisReduceOptions, 'axis' | 'keepdims' | 'where' | 'out'>;

/**
 * Peak-to-peak / statistical range: max − min. (`np.ptp`; `range` is taken.)
 *
 * A vector gives a number. Pass the options `{ axis, keepdims, where, out }` to reduce an array
 * of any rank (`axis: null` reduces all of it).
 *
 * @example ptp([[1, 5], [2, 9]], { axis: 1 }) // [4, 7]
 */
export function ptp(x: Vec | VectorMatrix, opts: NaNPolicyOptions): number;
export function ptp(x: object, opts: PtpOptions): unknown;
export function ptp(x: Vec | VectorMatrix, opts?: NaNPolicyOptions): number;
export function ptp(x: Vec | VectorMatrix | object, opts?: PtpOptions): unknown {
  // A callback such as `rows.map(ptp)` passes an index here, so only an object holds options.
  if (opts !== null && typeof opts === 'object' && hasAxisOptions(opts)) {
    return reduceWithAxisOptions('ptp', x, undefined, opts, {
      reduce: (leaves) => ptpVector(leaves as number[]),
    });
  }
  return ptpVector(x as Vec, opts);
}

function ptpVector(x: Vec | VectorMatrix, opts?: NaNPolicyOptions): number {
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

const TRIMMED_OPTION_KEYS: ReadonlySet<string> = new Set([
  'percent',
  'flag',
  'nanPolicy',
  'skipNaN',
  'skipna',
]);

/** Trimmed mean — drop `proportion` of the sorted data from each tail (`scipy.stats.trim_mean`), or pass `{ percent: true }` for MATLAB total percent. */
export function trimmedMean(
  x: Vec | VectorMatrix,
  proportion: number,
  opts?: TrimmedMeanOptions
): number {
  let percent = false;
  let flag: 'floor' | 'round' | 'weighted' = 'floor';
  let skipNaN = false;
  let raiseOnNaN = false;
  if (opts !== undefined) {
    if (opts === null || typeof opts !== 'object' || Array.isArray(opts)) {
      throw new TypeError('trimmedMean: options must be a plain object');
    }
    for (const key of Object.keys(opts)) {
      if (!TRIMMED_OPTION_KEYS.has(key))
        throw new TypeError(`trimmedMean: unknown option "${key}"`);
    }
    if (opts.percent !== undefined) percent = opts.percent;
    if (opts.flag !== undefined) {
      if (opts.flag !== 'floor' && opts.flag !== 'round' && opts.flag !== 'weighted') {
        throw new TypeError(`trimmedMean: unknown flag "${String(opts.flag)}"`);
      }
      flag = opts.flag;
    }
    if (opts.nanPolicy === 'raise') raiseOnNaN = true;
    skipNaN = opts.nanPolicy === 'omit' || readSkip(opts) === true;
  }
  const tailProp = percent ? proportion / 200 : proportion;
  if (!(tailProp >= 0 && tailProp < 0.5)) {
    throw new Error(
      percent
        ? 'trimmedMean: percent must be in [0, 100)'
        : 'trimmedMean: proportion must be in [0, 0.5)'
    );
  }
  let raw = numberVector('trimmedMean', x);
  if (hasNaN(raw)) {
    if (raiseOnNaN) throw new RangeError('trimmedMean: input contains NaN');
    if (!skipNaN) return NaN;
    raw = raw.filter((v) => !Number.isNaN(v));
  }
  if (raw.length === 0) return NaN;
  const a = raw.slice().sort((p, q) => p - q);
  const n = a.length;
  const exactK = n * tailProp;
  if (flag === 'weighted') {
    const k = Math.floor(exactK);
    const frac = exactK - k;
    const remW = 1 - frac;
    const totalW = n - 2 * exactK;
    let acc = remW * (a[k] + a[n - 1 - k]);
    for (let i = k + 1; i < n - 1 - k; i++) acc += a[i];
    return acc / totalW;
  }
  const k = flag === 'round' ? Math.round(exactK) : Math.floor(exactK);
  if (2 * k >= n) return NaN;
  return mean(a.slice(k, n - k));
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
  let hasNaNVal = false;
  for (const v of a) {
    if (v !== v) {
      hasNaNVal = true;
      break;
    }
  }
  if (hasNaNVal) {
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

/** Histogram counts and bin edges (`np.histogram`) — `bins` equal-width bins or explicit bin edges. */
export interface HistogramResult {
  counts: number[];
  edges: number[];
}

const HIST_OPTION_KEYS: ReadonlySet<string> = new Set([
  'skipNaN',
  'skipna',
  'range',
  'density',
  'weights',
]);

/**
 * Count the values of `x` in `bins` equal-width bins or using an explicit bin-edge vector.
 *
 * The last bin includes the upper edge. If all values are equal (integer bins without range),
 * the range is `[v - 0.5, v + 0.5]`. Supports `{ range, density, weights, skipNaN }`.
 *
 * @throws Error if `x` is empty (after the NaN skip), has NaN, or has an infinite value; if `bins` is invalid.
 */
export function histogram(
  x: Vec | VectorMatrix,
  bins: number | readonly number[] | Float64Array | HistCountsOptions = 10,
  opts?: HistogramOptions & HistCountsOptions
): HistogramResult {
  const hasExtOpt =
    (typeof bins === 'object' &&
      bins !== null &&
      !Array.isArray(bins) &&
      !(bins instanceof Float64Array)) ||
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
    return histogramExtended(x, bins as number | readonly number[] | HistCountsOptions, opts);
  }
  let skipNaN = false;
  let range: readonly [number, number] | undefined;
  let density = false;
  let weights: number[] | undefined;
  if (opts !== null && typeof opts === 'object') {
    for (const key of Object.keys(opts)) {
      if (!HIST_OPTION_KEYS.has(key)) throw new TypeError(`histogram: unknown option "${key}"`);
    }
    skipNaN = readSkip({ skipNaN: opts.skipNaN, skipna: opts.skipna }) ?? false;
    if (opts.range !== undefined) {
      if (
        !Array.isArray(opts.range) ||
        opts.range.length !== 2 ||
        !Number.isFinite(opts.range[0]) ||
        !Number.isFinite(opts.range[1]) ||
        opts.range[0] > opts.range[1]
      ) {
        throw new RangeError('histogram: range must be a finite [min, max] pair with min <= max');
      }
      range = opts.range;
    }
    if (opts.density !== undefined) density = opts.density;
    if (opts.weights !== undefined) weights = numberVector('histogram weights', opts.weights);
  }
  // Single-pass extraction + NaN check + min/max for plain arrays / Float64Arrays,
  // avoiding redundant full-array copies and multi-pass scans.
  let a: readonly number[] | Float64Array;
  let preLo = Infinity;
  let preHi = -Infinity;
  let havePreBounds = false;
  if (Array.isArray(x) || x instanceof Float64Array) {
    const nIn = x.length;
    if (weights !== undefined && weights.length !== nIn) {
      throw new RangeError('histogram: weights must have the same length as input');
    }
    let hasBadType = false;
    let hasNaNVal = false;
    let loScan = Infinity;
    let hiScan = -Infinity;
    for (let i = 0; i < nIn; i++) {
      const v: unknown = x[i];
      if (typeof v !== 'number') {
        hasBadType = true;
        break;
      }
      if (v !== v) {
        hasNaNVal = true;
      } else {
        if (v < loScan) loScan = v;
        if (v > hiScan) hiScan = v;
      }
    }
    if (hasBadType) {
      // Delegate to `numberVector` so invalid elements produce the exact canonical TypeError.
      a = numberVector('histogram', x);
    } else if (hasNaNVal) {
      if (!skipNaN) {
        throw new Error('histogram: input contains NaN; pass { skipNaN: true } to omit it');
      }
      const keptA: number[] = [];
      const keptW: number[] | undefined = weights ? [] : undefined;
      for (let i = 0; i < nIn; i++) {
        const v = x[i];
        if (v === v) {
          keptA.push(v);
          if (keptW && weights) keptW.push(weights[i]);
        }
      }
      a = keptA;
      weights = keptW;
      preLo = loScan;
      preHi = hiScan;
      havePreBounds = keptA.length > 0;
    } else {
      a = x;
      preLo = loScan;
      preHi = hiScan;
      havePreBounds = nIn > 0;
    }
  } else {
    let vec = numberVector('histogram', x);
    if (weights !== undefined && weights.length !== vec.length) {
      throw new RangeError('histogram: weights must have the same length as input');
    }
    if (vec.some((v) => v !== v)) {
      if (!skipNaN) {
        throw new Error('histogram: input contains NaN; pass { skipNaN: true } to omit it');
      }
      const keptA: number[] = [];
      const keptW: number[] | undefined = weights ? [] : undefined;
      for (let i = 0; i < vec.length; i++) {
        if (vec[i] === vec[i]) {
          keptA.push(vec[i]);
          if (keptW && weights) keptW.push(weights[i]);
        }
      }
      vec = keptA;
      weights = keptW;
    }
    a = vec;
  }
  if (a.length === 0) throw new Error('histogram: input must be non-empty');

  let edges: number[];
  let numBins: number;
  let isUniform = false;
  let invWidth = 0;
  if (Array.isArray(bins) || bins instanceof Float64Array) {
    edges = numberVector('histogram bins', bins);
    if (edges.length < 2) {
      throw new RangeError('histogram: bin edge array must contain at least 2 edges');
    }
    for (let i = 0; i < edges.length; i++) {
      if (!Number.isFinite(edges[i])) {
        throw new RangeError('histogram: bin edges must be finite');
      }
      if (i > 0 && edges[i] < edges[i - 1]) {
        throw new RangeError('histogram: bin edges must increase monotonically');
      }
    }
    numBins = edges.length - 1;
  } else {
    if (typeof bins !== 'number' || !Number.isInteger(bins) || bins < 1) {
      throw new Error('histogram: bins must be a positive integer');
    }
    const binCount: number = bins;
    assertAllocSize('histogram', [binCount + 1]);
    let lo: number;
    let hi: number;
    if (range !== undefined) {
      [lo, hi] = range;
    } else if (havePreBounds) {
      lo = preLo;
      hi = preHi;
      if (!Number.isFinite(lo) || !Number.isFinite(hi)) {
        throw new Error('histogram: the range of the input is not finite');
      }
    } else {
      lo = a[0];
      hi = a[0];
      for (let i = 1; i < a.length; i++) {
        const v = a[i];
        if (v < lo) lo = v;
        if (v > hi) hi = v;
      }
      if (!Number.isFinite(lo) || !Number.isFinite(hi)) {
        throw new Error('histogram: the range of the input is not finite');
      }
    }
    if (lo === hi) {
      lo -= 0.5;
      hi += 0.5;
    }
    const span = hi - lo;
    const width = span / binCount;
    edges = new Array<number>(binCount + 1);
    for (let i = 0; i < binCount; i++) edges[i] = lo + i * width;
    edges[binCount] = hi;
    numBins = binCount;
    if (span > 0 && Number.isFinite(span)) {
      invWidth = binCount / span;
      // Fall back to edge comparisons when the reciprocal overflows. At the
      // first edge the arithmetic index would otherwise be 0 * Infinity.
      isUniform = Number.isFinite(invWidth);
    }
  }

  const counts = new Array<number>(numBins).fill(0);
  const firstEdge = edges[0];
  const lastEdge = edges[numBins];
  const lastBin = numBins - 1;
  const nVals = a.length;

  if (isUniform) {
    if (weights === undefined) {
      for (let idxVal = 0; idxVal < nVals; idxVal++) {
        const v = a[idxVal];
        if (v < firstEdge || v > lastEdge) continue;
        let binIdx: number;
        if (v === lastEdge) {
          binIdx = lastBin;
        } else {
          binIdx = Math.floor((v - firstEdge) * invWidth);
          if (binIdx < 0) binIdx = 0;
          else if (binIdx > lastBin) binIdx = lastBin;
          // Exact edge check guarantees bit-identical bin counts to binary search on `edges`.
          while (binIdx > 0 && v < edges[binIdx]) binIdx--;
          while (binIdx < lastBin && v >= edges[binIdx + 1]) binIdx++;
        }
        counts[binIdx]++;
      }
    } else {
      for (let idxVal = 0; idxVal < nVals; idxVal++) {
        const v = a[idxVal];
        if (v < firstEdge || v > lastEdge) continue;
        let binIdx: number;
        if (v === lastEdge) {
          binIdx = lastBin;
        } else {
          binIdx = Math.floor((v - firstEdge) * invWidth);
          if (binIdx < 0) binIdx = 0;
          else if (binIdx > lastBin) binIdx = lastBin;
          while (binIdx > 0 && v < edges[binIdx]) binIdx--;
          while (binIdx < lastBin && v >= edges[binIdx + 1]) binIdx++;
        }
        counts[binIdx] += weights[idxVal];
      }
    }
  } else {
    for (let idxVal = 0; idxVal < nVals; idxVal++) {
      const v = a[idxVal];
      if (v < firstEdge || v > lastEdge) continue;
      let lo = 0;
      let hi = numBins;
      while (lo + 1 < hi) {
        const mid = (lo + hi) >>> 1;
        if (v >= edges[mid]) lo = mid;
        else hi = mid;
      }
      const binIdx = v === lastEdge ? lastBin : lo;
      counts[binIdx] += weights ? weights[idxVal] : 1;
    }
  }

  if (density) {
    let total = 0;
    for (const c of counts) total += c;
    for (let i = 0; i < numBins; i++) {
      const w = edges[i + 1] - edges[i];
      counts[i] = total > 0 && w > 0 ? counts[i] / (total * w) : 0;
    }
  }
  return { counts, edges };
}
