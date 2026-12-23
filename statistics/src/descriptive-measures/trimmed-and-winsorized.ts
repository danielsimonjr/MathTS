/**
 * Trimmed, truncated, and winsorized descriptive statistics, rank tie correction,
 * and comparative standardization (`#1685` / STAT-4-p3).
 *
 * Implements SciPy `scipy.stats` (`tiecorrect`, `tmean`, `tmin`, `tmax`, `tvar`,
 * `tstd`, `tsem`, `trim1`, `trimboth`, `zmap`) and Wolfram Language
 * (`TrimmedVariance`, `WinsorizedMean`, `WinsorizedVariance`) descriptive routines.
 *
 * @packageDocumentation
 */
import { hasNaN, numberVector, type VectorMatrix } from '@danielsimonjr/mathts-matrix/internal';

/** Accepted 1-D numeric sequence input for descriptive statistics. */
export type DescriptiveVector = readonly number[] | Float64Array | VectorMatrix;

/** Policy controlling how `NaN` values are handled. */
export type NanPolicy = 'propagate' | 'omit' | 'raise';

/** Inclusive/exclusive `[lower, upper]` limit pair for SciPy `t*` functions. */
export type TrimLimits = readonly [number | null | undefined, number | null | undefined];

/** Inclusive flags `[includeLower, includeUpper]` for {@link TrimLimits}. */
export type TrimInclusive = readonly [boolean, boolean];

/** Options for limit-trimmed statistics (`tmean`, `tvar`, `tstd`, `tsem`). */
export interface TrimmedLimitOptions {
  /** How to handle `NaN` entries (default `'propagate'`). */
  nanPolicy?: NanPolicy;
}

/** Options for one-sided limit extrema (`tmin`, `tmax`). */
export interface LimitExtremumOptions {
  /** Whether the limit boundary itself is included (default `true`). */
  inclusive?: boolean;
  /** How to handle `NaN` entries (default `'propagate'`). */
  nanPolicy?: NanPolicy;
}

/** Tail selection for {@link trim1}. */
export type TrimTail = 'left' | 'right';

/** Symmetric or asymmetric tail proportion `[lower, upper]` for Wolfram trimmed/winsorized stats. */
export type TailProportion = number | readonly [number, number];

/** Options for {@link TrimmedVariance} and {@link WinsorizedVariance}. */
export interface RobustVarianceOptions {
  /** Delta degrees of freedom (default `1`, matching Wolfram unbiased sample variance). */
  ddof?: number;
}

/** Options for {@link zmap}. */
export interface ZMapOptions {
  /** How to handle `NaN` entries in `compare` / `scores` (default `'propagate'`). */
  nanPolicy?: NanPolicy;
}

function assertVecInput(name: string, x: unknown): number[] {
  if (x === null || x === undefined) {
    throw new TypeError(`${name}: expected a numeric array, TypedArray, or Matrix`);
  }
  const isArrayLike =
    Array.isArray(x) ||
    ArrayBuffer.isView(x) ||
    (typeof x === 'object' && 'toArray' in x && typeof x.toArray === 'function');
  if (!isArrayLike) {
    throw new TypeError(`${name}: expected a numeric array, TypedArray, or Matrix`);
  }
  return numberVector(name, x as DescriptiveVector);
}

function assertNanPolicy(name: string, policy: NanPolicy | undefined): NanPolicy {
  const p = policy ?? 'propagate';
  if (p !== 'propagate' && p !== 'omit' && p !== 'raise') {
    throw new RangeError(`${name}: nanPolicy must be 'propagate', 'omit', or 'raise'`);
  }
  return p;
}

function assertDdof(name: string, ddof: number): number {
  if (typeof ddof !== 'number' || !Number.isInteger(ddof) || ddof < 0) {
    throw new RangeError(`${name}: ddof must be a non-negative integer`);
  }
  return ddof;
}

function assertLimits(
  name: string,
  limits: TrimLimits | null | undefined
): [number | null, number | null] {
  if (limits === null || limits === undefined) return [null, null];
  if (!Array.isArray(limits) || limits.length !== 2) {
    throw new TypeError(`${name}: limits must be a [lower, upper] pair or null`);
  }
  const [rawLo, rawHi] = limits;
  const lo = rawLo === null || rawLo === undefined ? null : rawLo;
  const hi = rawHi === null || rawHi === undefined ? null : rawHi;
  if (lo !== null && typeof lo !== 'number') {
    throw new TypeError(`${name}: lower limit must be a number or null`);
  }
  if (hi !== null && typeof hi !== 'number') {
    throw new TypeError(`${name}: upper limit must be a number or null`);
  }
  return [lo, hi];
}

function assertInclusivePair(
  name: string,
  inclusive: TrimInclusive | undefined
): [boolean, boolean] {
  if (inclusive === undefined) return [true, true];
  if (
    !Array.isArray(inclusive) ||
    inclusive.length !== 2 ||
    typeof inclusive[0] !== 'boolean' ||
    typeof inclusive[1] !== 'boolean'
  ) {
    throw new TypeError(`${name}: inclusive must be a [boolean, boolean] pair`);
  }
  return [inclusive[0], inclusive[1]];
}

function applyNanPolicy(name: string, arr: number[], policy: NanPolicy): number[] | null {
  if (!hasNaN(arr)) return arr;
  if (policy === 'raise') {
    throw new RangeError(`${name}: input contains NaN`);
  }
  if (policy === 'propagate') return null;
  return arr.filter((v) => !Number.isNaN(v));
}

function filterByLimits(
  name: string,
  arr: number[],
  limits: TrimLimits | null | undefined,
  inclusive: TrimInclusive | undefined,
  policy: NanPolicy
): number[] | null {
  const clean = applyNanPolicy(name, arr, policy);
  if (clean === null) return null;
  const [lo, hi] = assertLimits(name, limits);
  const [incLo, incHi] = assertInclusivePair(name, inclusive);
  if ((lo !== null && Number.isNaN(lo)) || (hi !== null && Number.isNaN(hi))) {
    return null;
  }
  const kept: number[] = [];
  for (let i = 0; i < clean.length; i++) {
    const v = clean[i];
    if (lo !== null && (incLo ? !(v >= lo) : !(v > lo))) continue;
    if (hi !== null && (incHi ? !(v <= hi) : !(v < hi))) continue;
    kept.push(v);
  }
  if (kept.length === 0) {
    throw new RangeError(`${name}: no array values within given limits`);
  }
  return kept;
}

function sortNanLast(arr: readonly number[]): number[] {
  return [...arr].sort((a, b) => {
    const aNaN = Number.isNaN(a);
    const bNaN = Number.isNaN(b);
    if (aNaN && bNaN) return 0;
    if (aNaN) return 1;
    if (bNaN) return -1;
    return a - b;
  });
}

function meanOf(arr: readonly number[]): number {
  const n = arr.length;
  if (n === 0) return NaN;
  let sum = 0;
  for (let i = 0; i < n; i++) sum += arr[i];
  const m = sum / n;
  if (!Number.isFinite(m)) return m;
  let corr = 0;
  for (let i = 0; i < n; i++) corr += arr[i] - m;
  return m + corr / n;
}

function varianceOf(arr: readonly number[], ddof: number): number {
  const n = arr.length;
  if (n <= ddof) return NaN;
  const m = meanOf(arr);
  if (!Number.isFinite(m)) return NaN;
  let maxAbs = 0;
  for (let i = 0; i < n; i++) {
    const d = Math.abs(arr[i] - m);
    if (d > maxAbs) maxAbs = d;
  }
  if (maxAbs === 0) return 0;
  if (!Number.isFinite(maxAbs)) return NaN;
  let s2 = 0;
  let s1 = 0;
  for (let i = 0; i < n; i++) {
    const d = (arr[i] - m) / maxAbs;
    s2 += d * d;
    s1 += d;
  }
  const ss = Math.max(0, s2 - (s1 * s1) / n);
  return (ss / (n - ddof)) * maxAbs * maxAbs;
}

function resolveTailProportions(name: string, f: TailProportion | undefined): [number, number] {
  if (f === undefined) return [0.05, 0.05];
  if (typeof f === 'number') {
    if (!Number.isFinite(f) || f < 0 || f >= 0.5) {
      throw new RangeError(`${name}: proportion must be finite and in [0, 0.5)`);
    }
    return [f, f];
  }
  if (Array.isArray(f) && f.length === 2) {
    const [f1, f2] = f;
    if (
      typeof f1 !== 'number' ||
      typeof f2 !== 'number' ||
      !Number.isFinite(f1) ||
      !Number.isFinite(f2) ||
      f1 < 0 ||
      f2 < 0 ||
      f1 + f2 >= 1
    ) {
      throw new RangeError(`${name}: tail proportions [f1, f2] must be >= 0 with f1 + f2 < 1`);
    }
    return [f1, f2];
  }
  throw new TypeError(`${name}: proportion must be a number or [lower, upper] pair`);
}

// ===========================================================================
// Rank tie correction (shared with hypothesis-tests.ts)
// ===========================================================================

/**
 * Sum `Σ(t³ − t)` over tie groups of `values` — shared core for rank-based tests
 * (`kruskalWallis`, `wilcoxon`) and {@link tiecorrect}.
 *
 * @internal
 */
export function tieTerm(values: readonly number[]): number {
  const sorted = [...values].sort((a, b) => a - b);
  let term = 0;
  for (let i = 0; i < sorted.length;) {
    let j = i + 1; // `NaN === NaN` is false: start past `i` so the scan always advances
    while (j < sorted.length && sorted[j] === sorted[i]) j++;
    const t = j - i;
    term += t * t * t - t;
    i = j;
  }
  return term;
}

/**
 * Tie correction factor for Mann–Whitney U and Kruskal–Wallis H tests
 * (`scipy.stats.tiecorrect`).
 *
 * Computes `1 − Σ(t³ − t) / (n³ − n)` where `t` ranges over the sizes of groups
 * of tied ranks and `n = rankvals.length`. Returns `1.0` when `n < 2` and `0.0`
 * when all values are identical.
 *
 * @param rankvals - Array of ranks (or raw values).
 * @returns Tie correction factor in `[0, 1]`.
 */
export function tiecorrect(rankvals: DescriptiveVector): number {
  const arr = assertVecInput('tiecorrect', rankvals);
  const n = arr.length;
  if (n < 2) return 1.0;
  return 1.0 - tieTerm(arr) / (n * n * n - n);
}

// ===========================================================================
// SciPy limit-trimmed descriptive statistics: tmean, tmin, tmax, tvar, tstd, tsem
// ===========================================================================

/**
 * Trimmed arithmetic mean over values inside `limits` (`scipy.stats.tmean`).
 *
 * Unlike {@link trimmedMean} (which drops a tail proportion), `tmean` filters values
 * against explicit numeric `[lower, upper]` bounds (null/undefined leaves a side
 * unbounded) and averages the remaining observations.
 *
 * @param a - Input sample.
 * @param limits - Optional `[lower, upper]` bounds (default unbounded).
 * @param inclusive - Optional `[includeLower, includeUpper]` flags (default `[true, true]`).
 * @param opts - Optional `{ nanPolicy }`.
 */
export function tmean(
  a: DescriptiveVector,
  limits?: TrimLimits | null,
  inclusive?: TrimInclusive,
  opts?: TrimmedLimitOptions
): number {
  const arr = assertVecInput('tmean', a);
  const policy = assertNanPolicy('tmean', opts?.nanPolicy);
  const kept = filterByLimits('tmean', arr, limits, inclusive, policy);
  if (kept === null) return NaN;
  return meanOf(kept);
}

/**
 * Trimmed minimum over values at or above `lowerlimit` (`scipy.stats.tmin`).
 *
 * @param a - Input sample.
 * @param lowerlimit - Optional lower threshold (`null`/`undefined` means no lower bound).
 * @param inclusiveOrOpts - Boolean `inclusive` flag (default `true`) or options object.
 * @param opts - Optional `{ nanPolicy }` when `inclusiveOrOpts` is a boolean.
 */
export function tmin(
  a: DescriptiveVector,
  lowerlimit?: number | null,
  inclusiveOrOpts?: boolean | LimitExtremumOptions,
  opts?: TrimmedLimitOptions
): number {
  const arr = assertVecInput('tmin', a);
  if (lowerlimit !== undefined && lowerlimit !== null && typeof lowerlimit !== 'number') {
    throw new TypeError('tmin: lowerlimit must be a number or null');
  }
  let inclusive = true;
  let policy: NanPolicy = 'propagate';
  if (typeof inclusiveOrOpts === 'boolean') {
    inclusive = inclusiveOrOpts;
    policy = assertNanPolicy('tmin', opts?.nanPolicy);
  } else if (inclusiveOrOpts !== undefined) {
    if (inclusiveOrOpts === null || typeof inclusiveOrOpts !== 'object') {
      throw new TypeError('tmin: third argument must be a boolean or options object');
    }
    if (inclusiveOrOpts.inclusive !== undefined) {
      if (typeof inclusiveOrOpts.inclusive !== 'boolean') {
        throw new TypeError('tmin: inclusive must be a boolean');
      }
      inclusive = inclusiveOrOpts.inclusive;
    }
    policy = assertNanPolicy('tmin', inclusiveOrOpts.nanPolicy);
  }
  const kept = filterByLimits('tmin', arr, [lowerlimit ?? null, null], [inclusive, true], policy);
  if (kept === null) return NaN;
  let m = kept[0];
  for (let i = 1; i < kept.length; i++) {
    if (kept[i] < m) m = kept[i];
  }
  return m;
}

/**
 * Trimmed maximum over values at or below `upperlimit` (`scipy.stats.tmax`).
 *
 * @param a - Input sample.
 * @param upperlimit - Optional upper threshold (`null`/`undefined` means no upper bound).
 * @param inclusiveOrOpts - Boolean `inclusive` flag (default `true`) or options object.
 * @param opts - Optional `{ nanPolicy }` when `inclusiveOrOpts` is a boolean.
 */
export function tmax(
  a: DescriptiveVector,
  upperlimit?: number | null,
  inclusiveOrOpts?: boolean | LimitExtremumOptions,
  opts?: TrimmedLimitOptions
): number {
  const arr = assertVecInput('tmax', a);
  if (upperlimit !== undefined && upperlimit !== null && typeof upperlimit !== 'number') {
    throw new TypeError('tmax: upperlimit must be a number or null');
  }
  let inclusive = true;
  let policy: NanPolicy = 'propagate';
  if (typeof inclusiveOrOpts === 'boolean') {
    inclusive = inclusiveOrOpts;
    policy = assertNanPolicy('tmax', opts?.nanPolicy);
  } else if (inclusiveOrOpts !== undefined) {
    if (inclusiveOrOpts === null || typeof inclusiveOrOpts !== 'object') {
      throw new TypeError('tmax: third argument must be a boolean or options object');
    }
    if (inclusiveOrOpts.inclusive !== undefined) {
      if (typeof inclusiveOrOpts.inclusive !== 'boolean') {
        throw new TypeError('tmax: inclusive must be a boolean');
      }
      inclusive = inclusiveOrOpts.inclusive;
    }
    policy = assertNanPolicy('tmax', inclusiveOrOpts.nanPolicy);
  }
  const kept = filterByLimits('tmax', arr, [null, upperlimit ?? null], [true, inclusive], policy);
  if (kept === null) return NaN;
  let m = kept[0];
  for (let i = 1; i < kept.length; i++) {
    if (kept[i] > m) m = kept[i];
  }
  return m;
}

/**
 * Trimmed variance over values inside `limits` (`scipy.stats.tvar`, default `ddof = 1`).
 *
 * @param a - Input sample.
 * @param limits - Optional `[lower, upper]` bounds.
 * @param inclusive - Optional `[includeLower, includeUpper]` flags (default `[true, true]`).
 * @param ddof - Delta degrees of freedom (default `1`).
 * @param opts - Optional `{ nanPolicy }`.
 */
export function tvar(
  a: DescriptiveVector,
  limits?: TrimLimits | null,
  inclusive?: TrimInclusive,
  ddof = 1,
  opts?: TrimmedLimitOptions
): number {
  const arr = assertVecInput('tvar', a);
  const d = assertDdof('tvar', ddof);
  const policy = assertNanPolicy('tvar', opts?.nanPolicy);
  const kept = filterByLimits('tvar', arr, limits, inclusive, policy);
  if (kept === null) return NaN;
  return varianceOf(kept, d);
}

/**
 * Trimmed standard deviation over values inside `limits` (`scipy.stats.tstd`, default `ddof = 1`).
 *
 * @param a - Input sample.
 * @param limits - Optional `[lower, upper]` bounds.
 * @param inclusive - Optional `[includeLower, includeUpper]` flags (default `[true, true]`).
 * @param ddof - Delta degrees of freedom (default `1`).
 * @param opts - Optional `{ nanPolicy }`.
 */
export function tstd(
  a: DescriptiveVector,
  limits?: TrimLimits | null,
  inclusive?: TrimInclusive,
  ddof = 1,
  opts?: TrimmedLimitOptions
): number {
  const arr = assertVecInput('tstd', a);
  const d = assertDdof('tstd', ddof);
  const policy = assertNanPolicy('tstd', opts?.nanPolicy);
  const kept = filterByLimits('tstd', arr, limits, inclusive, policy);
  if (kept === null) return NaN;
  return Math.sqrt(varianceOf(kept, d));
}

/**
 * Trimmed standard error of the mean over values inside `limits`
 * (`scipy.stats.tsem`, default `ddof = 1`).
 *
 * @param a - Input sample.
 * @param limits - Optional `[lower, upper]` bounds.
 * @param inclusive - Optional `[includeLower, includeUpper]` flags (default `[true, true]`).
 * @param ddof - Delta degrees of freedom (default `1`).
 * @param opts - Optional `{ nanPolicy }`.
 */
export function tsem(
  a: DescriptiveVector,
  limits?: TrimLimits | null,
  inclusive?: TrimInclusive,
  ddof = 1,
  opts?: TrimmedLimitOptions
): number {
  const arr = assertVecInput('tsem', a);
  const d = assertDdof('tsem', ddof);
  const policy = assertNanPolicy('tsem', opts?.nanPolicy);
  const kept = filterByLimits('tsem', arr, limits, inclusive, policy);
  if (kept === null) return NaN;
  return Math.sqrt(varianceOf(kept, d) / kept.length);
}

// ===========================================================================
// SciPy proportion slicing: trim1, trimboth
// ===========================================================================

/**
 * Slice off a proportion of items from one end of a distribution (`scipy.stats.trim1`).
 *
 * Returns the remaining observations in ascending sorted order after dropping
 * `Math.floor(proportiontocut * a.length)` items from `tail` (`'right'` by default,
 * or `'left'`). Returns `[]` when `proportiontocut >= 1` or `a` is empty.
 *
 * @param a - Input sample.
 * @param proportiontocut - Fraction in `[0, ∞)` to trim from the chosen tail.
 * @param tail - `'right'` (default) or `'left'`.
 */
export function trim1(
  a: DescriptiveVector,
  proportiontocut: number,
  tail: TrimTail = 'right'
): number[] {
  const arr = assertVecInput('trim1', a);
  if (typeof proportiontocut !== 'number' || Number.isNaN(proportiontocut) || proportiontocut < 0) {
    throw new RangeError('trim1: proportiontocut must be a non-negative number');
  }
  if (typeof tail !== 'string') {
    throw new TypeError("trim1: tail must be 'left' or 'right'");
  }
  const t = tail.toLowerCase();
  if (t !== 'left' && t !== 'right') {
    throw new RangeError("trim1: tail must be 'left' or 'right'");
  }
  const n = arr.length;
  if (n === 0 || proportiontocut >= 1) return [];
  const sorted = sortNanLast(arr);
  const cut = Math.floor(proportiontocut * n);
  return t === 'right' ? sorted.slice(0, n - cut) : sorted.slice(cut, n);
}

/**
 * Slice off a proportion of items from both ends of a distribution (`scipy.stats.trimboth`).
 *
 * Drops `k = Math.floor(proportiontocut * a.length)` smallest and `k` largest values
 * and returns the remaining slice in ascending sorted order.
 *
 * @param a - Input sample.
 * @param proportiontocut - Fraction to trim from each tail (`k < n - k`).
 */
export function trimboth(a: DescriptiveVector, proportiontocut: number): number[] {
  const arr = assertVecInput('trimboth', a);
  if (typeof proportiontocut !== 'number' || Number.isNaN(proportiontocut) || proportiontocut < 0) {
    throw new RangeError('trimboth: proportiontocut must be a non-negative number');
  }
  const n = arr.length;
  if (n === 0) return [];
  const lowercut = Math.floor(proportiontocut * n);
  const uppercut = n - lowercut;
  if (lowercut >= uppercut) {
    throw new RangeError('trimboth: proportiontocut is too big');
  }
  const sorted = sortNanLast(arr);
  return sorted.slice(lowercut, uppercut);
}

// ===========================================================================
// Wolfram trimmed & winsorized estimators
// ===========================================================================

/**
 * Trimmed sample variance (`Wolfram: TrimmedVariance`).
 *
 * Drops `Math.floor(f1 * n)` smallest and `Math.floor(f2 * n)` largest observations
 * from `data` and computes the unbiased sample variance (`ddof = 1` by default).
 * When `f` is omitted, uses Wolfram's default 5% per tail (`f = 0.05`).
 *
 * @param data - Input sample.
 * @param f - Symmetric fraction `f ∈ [0, 0.5)` or asymmetric `[f1, f2]` with `f1 + f2 < 1`.
 * @param opts - Optional `{ ddof }`.
 */
export function TrimmedVariance(
  data: DescriptiveVector,
  f?: TailProportion,
  opts?: RobustVarianceOptions
): number {
  const arr = assertVecInput('TrimmedVariance', data);
  const [f1, f2] = resolveTailProportions('TrimmedVariance', f);
  const ddof = assertDdof('TrimmedVariance', opts?.ddof ?? 1);
  const n = arr.length;
  if (n === 0) return NaN;
  if (hasNaN(arr)) return NaN;
  const k1 = Math.floor(f1 * n);
  const k2 = Math.floor(f2 * n);
  if (k1 + k2 >= n) {
    throw new RangeError('TrimmedVariance: trimmed fraction removes all observations');
  }
  const sorted = [...arr].sort((a, b) => a - b);
  return varianceOf(sorted.slice(k1, n - k2), ddof);
}

function winsorizeSorted(name: string, arr: readonly number[], f1: number, f2: number): number[] {
  const n = arr.length;
  const k1 = Math.floor(f1 * n);
  const k2 = Math.floor(f2 * n);
  if (k1 + k2 >= n) {
    throw new RangeError(`${name}: winsorizing fraction covers all observations`);
  }
  const sorted = [...arr].sort((a, b) => a - b);
  const lo = sorted[k1];
  const hi = sorted[n - 1 - k2];
  for (let i = 0; i < k1; i++) sorted[i] = lo;
  for (let i = n - k2; i < n; i++) sorted[i] = hi;
  return sorted;
}

/**
 * Winsorized mean (`Wolfram: WinsorizedMean`).
 *
 * Replaces the `Math.floor(f1 * n)` smallest elements with the `(Math.floor(f1 * n) + 1)`-th
 * order statistic and the `Math.floor(f2 * n)` largest elements with the
 * `(n − Math.floor(f2 * n))`-th order statistic, then returns the arithmetic mean.
 * Defaults to 5% per tail (`f = 0.05`).
 *
 * @param data - Input sample.
 * @param f - Symmetric fraction `f ∈ [0, 0.5)` or asymmetric `[f1, f2]` with `f1 + f2 < 1`.
 */
export function WinsorizedMean(data: DescriptiveVector, f?: TailProportion): number {
  const arr = assertVecInput('WinsorizedMean', data);
  const [f1, f2] = resolveTailProportions('WinsorizedMean', f);
  if (arr.length === 0 || hasNaN(arr)) return NaN;
  return meanOf(winsorizeSorted('WinsorizedMean', arr, f1, f2));
}

/**
 * Winsorized sample variance (`Wolfram: WinsorizedVariance`).
 *
 * Clamps the extreme `Math.floor(f1 * n)` lower and `Math.floor(f2 * n)` upper order
 * statistics to the remaining extreme values (default `f = 0.05` per tail) and returns
 * the unbiased sample variance (`ddof = 1` by default).
 *
 * @param data - Input sample.
 * @param f - Symmetric fraction `f ∈ [0, 0.5)` or asymmetric `[f1, f2]` with `f1 + f2 < 1`.
 * @param opts - Optional `{ ddof }`.
 */
export function WinsorizedVariance(
  data: DescriptiveVector,
  f?: TailProportion,
  opts?: RobustVarianceOptions
): number {
  const arr = assertVecInput('WinsorizedVariance', data);
  const [f1, f2] = resolveTailProportions('WinsorizedVariance', f);
  const ddof = assertDdof('WinsorizedVariance', opts?.ddof ?? 1);
  if (arr.length === 0 || hasNaN(arr)) return NaN;
  return varianceOf(winsorizeSorted('WinsorizedVariance', arr, f1, f2), ddof);
}

// ===========================================================================
// SciPy comparative z-score: zmap
// ===========================================================================

/**
 * Relative z-scores standardized against a comparison sample (`scipy.stats.zmap`).
 *
 * Computes `(scores[i] − mean(compare)) / std(compare, ddof)` where `ddof` defaults
 * to `0` (population standard deviation). Accepts either a scalar or a 1-D vector
 * for `scores`.
 *
 * @param scores - Observation(s) to standardize.
 * @param compare - Reference sample supplying mean and standard deviation.
 * @param ddof - Delta degrees of freedom for `std(compare)` (default `0`).
 * @param opts - Optional `{ nanPolicy }`.
 */
export function zmap(
  scores: number,
  compare: DescriptiveVector,
  ddof?: number,
  opts?: ZMapOptions
): number;
/**
 * Relative z-scores for a vector of scores standardized against `compare` (`scipy.stats.zmap`).
 */
export function zmap(
  scores: DescriptiveVector,
  compare: DescriptiveVector,
  ddof?: number,
  opts?: ZMapOptions
): number[];
/**
 * Relative z-scores standardized against a comparison sample (`scipy.stats.zmap`).
 */
export function zmap(
  scores: number | DescriptiveVector,
  compare: DescriptiveVector,
  ddof = 0,
  opts?: ZMapOptions
): number | number[] {
  const d = assertDdof('zmap', ddof);
  const policy = assertNanPolicy('zmap', opts?.nanPolicy);
  const cmpRaw = assertVecInput('zmap', compare);
  const isScalar = typeof scores === 'number';
  const scoreVec = isScalar ? [scores] : assertVecInput('zmap', scores);

  if (policy === 'raise' && (hasNaN(cmpRaw) || hasNaN(scoreVec))) {
    throw new RangeError('zmap: input contains NaN');
  }
  const cmp = applyNanPolicy('zmap', cmpRaw, policy);
  if (cmp === null || cmp.length <= d) {
    return isScalar ? NaN : scoreVec.map(() => NaN);
  }
  const mu = meanOf(cmp);
  const sigma = Math.sqrt(varianceOf(cmp, d));
  if (isScalar) {
    return (scores - mu) / sigma;
  }
  const out = new Array<number>(scoreVec.length);
  for (let i = 0; i < scoreVec.length; i++) {
    out[i] = (scoreVec[i] - mu) / sigma;
  }
  return out;
}
