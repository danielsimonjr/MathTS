/**
 * Moving-window statistics (`movfun`, `movsum`, `movmean`, `movmedian`, `movmin`,
 * `movmax`, `movstd`, `movvar`, `movmad`, `movprod`) — MATLAB R2026b / Octave parity.
 *
 * All reductions share one sliding-window bounds engine supporting scalar odd/even
 * windows, asymmetric `[kb, kf]` windows, non-uniform `samplePoints`, all endpoint
 * policies (`'shrink'`, `'discard'`, `'fill'`, numeric fill constant), and NaN flags
 * (`'includenan'` / `'omitnan'` / `skipNaN`). Linear-time sliding algorithms are
 * used for sum, mean, min/max (monotonic deque), prod, and var/std.
 */
import { numberVector, readSkip, type VectorMatrix } from '@danielsimonjr/mathts-matrix/internal';
import type { NaNPolicyOptions } from './descriptive-stats.js';

type Vec = readonly number[] | Float64Array;

/** Moving-window width specification: positive scalar `k` or `[kb, kf]` backward/forward pair. */
export type MovWindowSpec = number | readonly [number, number];

/** Endpoint handling policy for moving-window functions. */
export type MovEndpoints = 'shrink' | 'discard' | 'fill' | number;

/** Missing-value policy string accepted by moving-window functions. */
export type MovNanFlag = 'includenan' | 'omitnan' | 'includemissing' | 'omitmissing';

/** Options shared by moving-window functions. */
export interface MovWindowOptions extends NaNPolicyOptions {
  /** Boundary behavior: `'shrink'` (default), `'discard'`, `'fill'` (NaN), or numeric pad constant. */
  endpoints?: MovEndpoints;
  /** NaN handling (`'includenan'` | `'omitnan'` | `'includemissing'` | `'omitmissing'`). */
  nanFlag?: MovNanFlag;
  /** Strictly increasing sample points corresponding to elements of `x`. */
  samplePoints?: readonly number[];
}

/** Options for {@link movvar} and {@link movstd}. */
export interface MovStdOptions extends MovWindowOptions {
  /** Normalization weight: `0` for `n - 1` (sample, default) or `1` for `n` (population). */
  weight?: 0 | 1;
}

interface ParsedWindowOptions {
  endpoints: MovEndpoints;
  omitNaN: boolean;
  samplePoints?: readonly number[];
}

interface WindowBounds {
  lo: Int32Array;
  hi: Int32Array;
  inBounds: Uint8Array;
  leftPad: Int32Array;
  rightPad: Int32Array;
  isScalar: boolean;
  kb: number;
  kf: number;
}

function parseNanFlag(flag: MovNanFlag, fnName: string): boolean {
  if (flag === 'omitnan' || flag === 'omitmissing') return true;
  if (flag === 'includenan' || flag === 'includemissing') return false;
  throw new TypeError(
    `${fnName}: nanFlag must be "includenan", "omitnan", "includemissing", or "omitmissing"`
  );
}

function parseMovOptions(
  fnName: string,
  arg: MovNanFlag | MovWindowOptions | undefined,
  defaultOmitNaN: boolean
): ParsedWindowOptions {
  if (arg === undefined) {
    return { endpoints: 'shrink', omitNaN: defaultOmitNaN };
  }
  if (typeof arg === 'string') {
    return { endpoints: 'shrink', omitNaN: parseNanFlag(arg, fnName) };
  }
  if (arg === null || typeof arg !== 'object' || Array.isArray(arg)) {
    throw new TypeError(`${fnName}: options must be a nanFlag string or options object`);
  }
  const endpoints: MovEndpoints = arg.endpoints ?? 'shrink';
  if (
    typeof endpoints !== 'number' &&
    endpoints !== 'shrink' &&
    endpoints !== 'discard' &&
    endpoints !== 'fill'
  ) {
    throw new TypeError(`${fnName}: endpoints must be "shrink", "discard", "fill", or a number`);
  }
  const skip = readSkip({ skipNaN: arg.skipNaN, skipna: arg.skipna });
  let omitNaN = defaultOmitNaN;
  if (arg.nanFlag !== undefined) {
    omitNaN = parseNanFlag(arg.nanFlag, fnName);
  } else if (skip !== undefined) {
    omitNaN = skip;
  }
  return { endpoints, omitNaN, samplePoints: arg.samplePoints };
}

function parseWindowSpec(
  fnName: string,
  k: MovWindowSpec
): { isScalar: boolean; kb: number; kf: number } {
  if (typeof k === 'number') {
    if (!Number.isFinite(k) || k <= 0) {
      throw new RangeError(`${fnName}: window length k must be a positive finite number`);
    }
    return { isScalar: true, kb: k / 2, kf: k / 2 };
  }
  if (Array.isArray(k) && k.length === 2) {
    const [kb, kf] = k;
    if (
      typeof kb !== 'number' ||
      typeof kf !== 'number' ||
      !Number.isFinite(kb) ||
      !Number.isFinite(kf) ||
      kb < 0 ||
      kf < 0
    ) {
      throw new RangeError(`${fnName}: window [kb, kf] values must be finite numbers >= 0`);
    }
    return { isScalar: false, kb, kf };
  }
  throw new TypeError(`${fnName}: window k must be a positive number or a [kb, kf] pair`);
}

function validateSamplePoints(fnName: string, n: number, sp: readonly number[]): void {
  if (!Array.isArray(sp) && !(sp instanceof Float64Array)) {
    throw new TypeError(`${fnName}: samplePoints must be an array of numbers`);
  }
  if (sp.length !== n) {
    throw new RangeError(
      `${fnName}: samplePoints length (${sp.length}) must match input length (${n})`
    );
  }
  for (let i = 0; i < n; i++) {
    const v = sp[i];
    if (typeof v !== 'number' || !Number.isFinite(v)) {
      throw new TypeError(`${fnName}: samplePoints must contain finite numbers`);
    }
    if (i > 0 && !(v > sp[i - 1])) {
      throw new RangeError(`${fnName}: samplePoints must be strictly increasing`);
    }
  }
}

/**
 * Compute inclusive window index ranges `[lo[i], hi[i]]` for every element `i` in `0..n-1` in O(n).
 *
 * Follows MATLAB R2026b semantics:
 * - Scalar `k` covers `[t[i] - k/2, t[i] + k/2)` (half-open on the right), which for
 *   unit-spaced integer indices yields `[i - (k-1)/2, i + (k-1)/2]` when `k` is odd and
 *   `[i - k/2, i + k/2 - 1]` when `k` is even.
 * - Pair `[kb, kf]` covers `[t[i] - kb, t[i] + kf]` (closed on both ends).
 */
function computeWindowBounds(
  fnName: string,
  n: number,
  k: MovWindowSpec,
  samplePoints?: readonly number[]
): WindowBounds {
  const { isScalar, kb, kf } = parseWindowSpec(fnName, k);
  const lo = new Int32Array(n);
  const hi = new Int32Array(n);
  const inBounds = new Uint8Array(n);
  const leftPad = new Int32Array(n);
  const rightPad = new Int32Array(n);

  if (samplePoints !== undefined) {
    validateSamplePoints(fnName, n, samplePoints);
  }
  if (n === 0) {
    return { lo, hi, inBounds, leftPad, rightPad, isScalar, kb, kf };
  }

  if (samplePoints === undefined) {
    // Unit-spaced indices 0..n-1
    let idxBack: number;
    let idxFwd: number;
    if (isScalar) {
      // [i - k/2, i + k/2) on integers
      idxBack = Math.floor(kb);
      idxFwd = Math.ceil(kf) - 1;
      if (idxFwd < 0) idxFwd = 0;
    } else {
      idxBack = Math.floor(kb);
      idxFwd = Math.floor(kf);
    }
    for (let i = 0; i < n; i++) {
      const rawLo = i - idxBack;
      const rawHi = i + idxFwd;
      const clampedLo = rawLo < 0 ? 0 : rawLo;
      const clampedHi = rawHi >= n ? n - 1 : rawHi;
      lo[i] = clampedLo;
      hi[i] = clampedHi;
      inBounds[i] = rawLo >= 0 && rawHi < n ? 1 : 0;
      leftPad[i] = rawLo < 0 ? -rawLo : 0;
      rightPad[i] = rawHi >= n ? rawHi - (n - 1) : 0;
    }
    return { lo, hi, inBounds, leftPad, rightPad, isScalar, kb, kf };
  }

  // Non-uniform strictly increasing samplePoints: O(n) two-pointer scan
  const tFirst = samplePoints[0];
  const tLast = samplePoints[n - 1];
  let pLo = 0;
  let pHi = 0;
  for (let i = 0; i < n; i++) {
    const ti = samplePoints[i];
    const startT = ti - kb;
    const endT = ti + kf;
    while (pLo < n && samplePoints[pLo] < startT) pLo++;
    if (isScalar) {
      while (pHi + 1 < n && samplePoints[pHi + 1] < endT) pHi++;
    } else {
      while (pHi + 1 < n && samplePoints[pHi + 1] <= endT) pHi++;
    }
    lo[i] = pLo;
    hi[i] = pHi;
    inBounds[i] = startT >= tFirst && (isScalar ? endT <= tLast : endT <= tLast) ? 1 : 0;
    leftPad[i] = 0;
    rightPad[i] = 0;
  }

  return { lo, hi, inBounds, leftPad, rightPad, isScalar, kb, kf };
}

/**
 * Apply a custom reduction function `fn` over a sliding window of `x` (`movfun`,
 * MATLAB / Octave parity).
 *
 * @param x - Input numeric vector or matrix vector.
 * @param k - Window width (positive scalar or `[kb, kf]` backward/forward pair).
 * @param fn - Reduction function receiving each window's element slice and returning a scalar.
 * @param opts - Optional `nanFlag` string or {@link MovWindowOptions}.
 * @returns Array of window reduction outputs.
 * @throws TypeError if `fn` is not a function or options are invalid.
 * @throws RangeError if window `k` or `samplePoints` are invalid.
 */
export function movfun(
  x: Vec | VectorMatrix,
  k: MovWindowSpec,
  fn: (window: number[]) => number,
  opts?: MovNanFlag | MovWindowOptions
): number[] {
  if (typeof fn !== 'function') {
    throw new TypeError('movfun: fn must be a function');
  }
  const a = numberVector('movfun', x);
  const parsed = parseMovOptions('movfun', opts, false);
  const n = a.length;
  const bounds = computeWindowBounds('movfun', n, k, parsed.samplePoints);
  if (n === 0) return [];

  const out: number[] = [];
  const fillPad = typeof parsed.endpoints === 'number' ? parsed.endpoints : undefined;

  for (let i = 0; i < n; i++) {
    if (parsed.endpoints === 'discard' && bounds.inBounds[i] === 0) continue;
    if (parsed.endpoints === 'fill' && bounds.inBounds[i] === 0) {
      out.push(NaN);
      continue;
    }
    const slice: number[] = [];
    if (fillPad !== undefined && bounds.leftPad[i] > 0) {
      for (let p = 0; p < bounds.leftPad[i]; p++) slice.push(fillPad);
    }
    let sawNaN = false;
    for (let j = bounds.lo[i]; j <= bounds.hi[i]; j++) {
      const v = a[j];
      if (Number.isNaN(v)) {
        if (parsed.omitNaN) continue;
        sawNaN = true;
      }
      slice.push(v);
    }
    if (fillPad !== undefined && bounds.rightPad[i] > 0) {
      for (let p = 0; p < bounds.rightPad[i]; p++) slice.push(fillPad);
    }
    if (sawNaN) {
      out.push(NaN);
    } else {
      out.push(fn(slice));
    }
  }
  return out;
}

/**
 * Moving sum over a sliding window of `x` in O(n) time (`movsum`, MATLAB R2026b parity).
 *
 * Defaults to `'shrink'` endpoints and `'includenan'`. Under `'omitnan'`, an all-NaN
 * window evaluates to `0` (matching MATLAB).
 *
 * @param x - Input numeric vector or matrix vector.
 * @param k - Window width (positive scalar or `[kb, kf]` backward/forward pair).
 * @param opts - Optional `nanFlag` string or {@link MovWindowOptions}.
 * @returns Moving-sum array.
 */
export function movsum(
  x: Vec | VectorMatrix,
  k: MovWindowSpec,
  opts?: MovNanFlag | MovWindowOptions
): number[] {
  const a = numberVector('movsum', x);
  const parsed = parseMovOptions('movsum', opts, false);
  const n = a.length;
  const bounds = computeWindowBounds('movsum', n, k, parsed.samplePoints);
  if (n === 0) return [];

  const out: number[] = [];
  const fillPad = typeof parsed.endpoints === 'number' ? parsed.endpoints : undefined;

  let curLo = 0;
  let curHi = -1;
  let sum = 0;
  let nanCount = 0;
  let infCount = 0;

  const recomputeSum = (l: number, r: number): void => {
    sum = 0;
    nanCount = 0;
    infCount = 0;
    for (let j = l; j <= r; j++) {
      const v = a[j];
      if (Number.isNaN(v)) nanCount++;
      else if (!Number.isFinite(v)) {
        infCount++;
        sum += v;
      } else {
        sum += v;
      }
    }
  };

  for (let i = 0; i < n; i++) {
    const targetLo = bounds.lo[i];
    const targetHi = bounds.hi[i];
    let needRecompute = false;

    if (curHi < targetLo - 1) {
      recomputeSum(targetLo, targetHi);
      curLo = targetLo;
      curHi = targetHi;
    } else {
      while (curHi < targetHi) {
        curHi++;
        const v = a[curHi];
        if (Number.isNaN(v)) nanCount++;
        else if (!Number.isFinite(v)) {
          infCount++;
          sum += v;
        } else {
          sum += v;
        }
      }
      while (curLo < targetLo) {
        const v = a[curLo];
        curLo++;
        if (Number.isNaN(v)) nanCount--;
        else if (!Number.isFinite(v)) {
          infCount--;
          needRecompute = true;
        } else {
          sum -= v;
        }
      }
      if (needRecompute || infCount > 0) {
        recomputeSum(targetLo, targetHi);
      }
    }

    if (parsed.endpoints === 'discard' && bounds.inBounds[i] === 0) continue;
    if (parsed.endpoints === 'fill' && bounds.inBounds[i] === 0) {
      out.push(NaN);
      continue;
    }
    if (!parsed.omitNaN && nanCount > 0) {
      out.push(NaN);
      continue;
    }
    const padCount = bounds.leftPad[i] + bounds.rightPad[i];
    if (fillPad !== undefined && padCount > 0) {
      if (Number.isNaN(fillPad)) {
        out.push(parsed.omitNaN ? sum : NaN);
      } else {
        out.push(sum + padCount * fillPad);
      }
    } else {
      out.push(sum);
    }
  }
  return out;
}

/**
 * Moving arithmetic mean over a sliding window of `x` in O(n) time (`movmean`,
 * MATLAB R2026b parity).
 *
 * Defaults to `'shrink'` endpoints and `'includenan'`. Unlike `movingAverage`
 * (which returns only valid windows of length `n - w + 1`), `movmean` defaults to
 * shrinking boundary windows so the output has length `n`.
 *
 * @param x - Input numeric vector or matrix vector.
 * @param k - Window width (positive scalar or `[kb, kf]` backward/forward pair).
 * @param opts - Optional `nanFlag` string or {@link MovWindowOptions}.
 * @returns Moving-mean array.
 */
export function movmean(
  x: Vec | VectorMatrix,
  k: MovWindowSpec,
  opts?: MovNanFlag | MovWindowOptions
): number[] {
  const a = numberVector('movmean', x);
  const parsed = parseMovOptions('movmean', opts, false);
  const n = a.length;
  const bounds = computeWindowBounds('movmean', n, k, parsed.samplePoints);
  if (n === 0) return [];

  const out: number[] = [];
  const fillPad = typeof parsed.endpoints === 'number' ? parsed.endpoints : undefined;

  let curLo = 0;
  let curHi = -1;
  let sum = 0;
  let validCount = 0;
  let nanCount = 0;
  let infCount = 0;

  const recompute = (l: number, r: number): void => {
    sum = 0;
    validCount = 0;
    nanCount = 0;
    infCount = 0;
    for (let j = l; j <= r; j++) {
      const v = a[j];
      if (Number.isNaN(v)) nanCount++;
      else {
        validCount++;
        if (!Number.isFinite(v)) infCount++;
        sum += v;
      }
    }
  };

  for (let i = 0; i < n; i++) {
    const targetLo = bounds.lo[i];
    const targetHi = bounds.hi[i];
    let needRecompute = false;

    if (curHi < targetLo - 1) {
      recompute(targetLo, targetHi);
      curLo = targetLo;
      curHi = targetHi;
    } else {
      while (curHi < targetHi) {
        curHi++;
        const v = a[curHi];
        if (Number.isNaN(v)) nanCount++;
        else {
          validCount++;
          if (!Number.isFinite(v)) infCount++;
          sum += v;
        }
      }
      while (curLo < targetLo) {
        const v = a[curLo];
        curLo++;
        if (Number.isNaN(v)) nanCount--;
        else {
          validCount--;
          if (!Number.isFinite(v)) {
            infCount--;
            needRecompute = true;
          } else {
            sum -= v;
          }
        }
      }
      if (needRecompute || infCount > 0) recompute(targetLo, targetHi);
    }

    if (parsed.endpoints === 'discard' && bounds.inBounds[i] === 0) continue;
    if (parsed.endpoints === 'fill' && bounds.inBounds[i] === 0) {
      out.push(NaN);
      continue;
    }
    if (!parsed.omitNaN && nanCount > 0) {
      out.push(NaN);
      continue;
    }
    const padCount = bounds.leftPad[i] + bounds.rightPad[i];
    if (fillPad !== undefined && padCount > 0) {
      if (Number.isNaN(fillPad)) {
        if (!parsed.omitNaN) {
          out.push(NaN);
        } else {
          out.push(validCount === 0 ? NaN : sum / validCount);
        }
      } else {
        const tot = validCount + padCount;
        out.push(tot === 0 ? NaN : (sum + padCount * fillPad) / tot);
      }
    } else {
      out.push(validCount === 0 ? NaN : sum / validCount);
    }
  }
  return out;
}

/** Shared O(n) monotonic-deque core for {@link movmin} and {@link movmax}. */
function movExtremum(
  fnName: string,
  x: Vec | VectorMatrix,
  k: MovWindowSpec,
  isMax: boolean,
  opts?: MovNanFlag | MovWindowOptions
): number[] {
  const a = numberVector(fnName, x);
  // MATLAB & Octave 10: movmin and movmax default to 'omitnan'
  const parsed = parseMovOptions(fnName, opts, true);
  const n = a.length;
  const bounds = computeWindowBounds(fnName, n, k, parsed.samplePoints);
  if (n === 0) return [];

  const out: number[] = [];
  const fillPad = typeof parsed.endpoints === 'number' ? parsed.endpoints : undefined;

  // Monotonic deque of indices into `a` (excluding NaN entries)
  const deque = new Int32Array(n);
  let head = 0;
  let tail = 0;
  let pushedUpTo = -1;
  let nanLo = 0;
  let nanHi = -1;
  let nanCount = 0;

  for (let i = 0; i < n; i++) {
    const targetLo = bounds.lo[i];
    const targetHi = bounds.hi[i];

    // Maintain nanCount in [targetLo, targetHi]
    if (nanHi < targetLo - 1) {
      nanCount = 0;
      for (let j = targetLo; j <= targetHi; j++) {
        if (Number.isNaN(a[j])) nanCount++;
      }
      nanLo = targetLo;
      nanHi = targetHi;
    } else {
      while (nanHi < targetHi) {
        nanHi++;
        if (Number.isNaN(a[nanHi])) nanCount++;
      }
      while (nanLo < targetLo) {
        if (Number.isNaN(a[nanLo])) nanCount--;
        nanLo++;
      }
    }

    // Push newly entered indices into deque
    const startPush = Math.max(pushedUpTo + 1, targetLo);
    for (let j = startPush; j <= targetHi; j++) {
      const v = a[j];
      if (Number.isNaN(v)) continue;
      if (isMax) {
        while (tail > head && a[deque[tail - 1]] <= v) tail--;
      } else {
        while (tail > head && a[deque[tail - 1]] >= v) tail--;
      }
      deque[tail++] = j;
    }
    if (targetHi > pushedUpTo) pushedUpTo = targetHi;

    // Pop indices that fell out of the left side of the window
    while (head < tail && deque[head] < targetLo) head++;

    if (parsed.endpoints === 'discard' && bounds.inBounds[i] === 0) continue;
    if (parsed.endpoints === 'fill' && bounds.inBounds[i] === 0) {
      out.push(NaN);
      continue;
    }
    if (!parsed.omitNaN && nanCount > 0) {
      out.push(NaN);
      continue;
    }

    const hasVal = head < tail;
    let best = hasVal ? a[deque[head]] : NaN;
    const padCount = bounds.leftPad[i] + bounds.rightPad[i];
    if (fillPad !== undefined && padCount > 0) {
      if (Number.isNaN(fillPad)) {
        if (!parsed.omitNaN) best = NaN;
      } else if (!hasVal) {
        best = fillPad;
      } else if (isMax ? fillPad > best : fillPad < best) {
        best = fillPad;
      }
    }
    out.push(best);
  }
  return out;
}

/**
 * Moving minimum over a sliding window of `x` in O(n) time via a monotonic deque
 * (`movmin`, MATLAB R2026b / Octave 10 parity).
 *
 * Defaults to `'shrink'` endpoints and `'omitnan'` (matching MATLAB).
 *
 * @param x - Input numeric vector or matrix vector.
 * @param k - Window width (positive scalar or `[kb, kf]` backward/forward pair).
 * @param opts - Optional `nanFlag` string or {@link MovWindowOptions}.
 * @returns Moving-minimum array.
 */
export function movmin(
  x: Vec | VectorMatrix,
  k: MovWindowSpec,
  opts?: MovNanFlag | MovWindowOptions
): number[] {
  return movExtremum('movmin', x, k, false, opts);
}

/**
 * Moving maximum over a sliding window of `x` in O(n) time via a monotonic deque
 * (`movmax`, MATLAB R2026b / Octave 10 parity).
 *
 * Defaults to `'shrink'` endpoints and `'omitnan'` (matching MATLAB).
 *
 * @param x - Input numeric vector or matrix vector.
 * @param k - Window width (positive scalar or `[kb, kf]` backward/forward pair).
 * @param opts - Optional `nanFlag` string or {@link MovWindowOptions}.
 * @returns Moving-maximum array.
 */
export function movmax(
  x: Vec | VectorMatrix,
  k: MovWindowSpec,
  opts?: MovNanFlag | MovWindowOptions
): number[] {
  return movExtremum('movmax', x, k, true, opts);
}

/**
 * Moving product over a sliding window of `x` in O(n) time (`movprod`, MATLAB R2026b parity).
 *
 * Tracks zero and non-finite counts to avoid `0 / 0` or `Inf / Inf` contamination
 * when elements leave the window. Under `'omitnan'`, an all-NaN window yields `1`.
 *
 * @param x - Input numeric vector or matrix vector.
 * @param k - Window width (positive scalar or `[kb, kf]` backward/forward pair).
 * @param opts - Optional `nanFlag` string or {@link MovWindowOptions}.
 * @returns Moving-product array.
 */
export function movprod(
  x: Vec | VectorMatrix,
  k: MovWindowSpec,
  opts?: MovNanFlag | MovWindowOptions
): number[] {
  const a = numberVector('movprod', x);
  const parsed = parseMovOptions('movprod', opts, false);
  const n = a.length;
  const bounds = computeWindowBounds('movprod', n, k, parsed.samplePoints);
  if (n === 0) return [];

  const out: number[] = [];
  const fillPad = typeof parsed.endpoints === 'number' ? parsed.endpoints : undefined;

  let curLo = 0;
  let curHi = -1;
  let prodNonZero = 1;
  let zeroCount = 0;
  let nanCount = 0;
  let infCount = 0;

  const recomputeProd = (l: number, r: number): number => {
    prodNonZero = 1;
    zeroCount = 0;
    nanCount = 0;
    infCount = 0;
    let exact = 1;
    for (let j = l; j <= r; j++) {
      const v = a[j];
      if (Number.isNaN(v)) {
        nanCount++;
      } else {
        exact *= v;
        if (v === 0) zeroCount++;
        else if (!Number.isFinite(v)) infCount++;
        else prodNonZero *= v;
      }
    }
    return exact;
  };

  for (let i = 0; i < n; i++) {
    const targetLo = bounds.lo[i];
    const targetHi = bounds.hi[i];
    let exactVal: number | undefined;
    let needRecompute = false;

    if (curHi < targetLo - 1) {
      exactVal = recomputeProd(targetLo, targetHi);
      curLo = targetLo;
      curHi = targetHi;
    } else {
      while (curHi < targetHi) {
        curHi++;
        const v = a[curHi];
        if (Number.isNaN(v)) nanCount++;
        else if (v === 0) zeroCount++;
        else if (!Number.isFinite(v)) infCount++;
        else prodNonZero *= v;
      }
      while (curLo < targetLo) {
        const v = a[curLo];
        curLo++;
        if (Number.isNaN(v)) nanCount--;
        else if (v === 0) zeroCount--;
        else if (!Number.isFinite(v)) {
          infCount--;
          needRecompute = true;
        } else {
          prodNonZero /= v;
          if (!Number.isFinite(prodNonZero) || prodNonZero === 0) needRecompute = true;
        }
      }
      if (needRecompute || infCount > 0) {
        exactVal = recomputeProd(targetLo, targetHi);
      }
    }

    if (parsed.endpoints === 'discard' && bounds.inBounds[i] === 0) continue;
    if (parsed.endpoints === 'fill' && bounds.inBounds[i] === 0) {
      out.push(NaN);
      continue;
    }
    if (!parsed.omitNaN && nanCount > 0) {
      out.push(NaN);
      continue;
    }

    let val = exactVal !== undefined ? exactVal : zeroCount > 0 ? 0 : prodNonZero;
    const padCount = bounds.leftPad[i] + bounds.rightPad[i];
    if (fillPad !== undefined && padCount > 0) {
      if (Number.isNaN(fillPad)) {
        if (!parsed.omitNaN) val = NaN;
      } else {
        val *= Math.pow(fillPad, padCount);
      }
    }
    out.push(val);
  }
  return out;
}

/** Shared O(n) sliding shifted-moment variance/std kernel for {@link movvar} and {@link movstd}. */
function movVarCore(
  fnName: string,
  x: Vec | VectorMatrix,
  k: MovWindowSpec,
  takeSqrt: boolean,
  wOrOpts?: 0 | 1 | MovNanFlag | MovStdOptions,
  opts?: MovNanFlag | MovStdOptions
): number[] {
  const a = numberVector(fnName, x);
  let weight: 0 | 1 = 0;
  let optArg: MovNanFlag | MovWindowOptions | undefined;

  if (wOrOpts === 0 || wOrOpts === 1) {
    weight = wOrOpts;
    optArg = opts;
  } else if (typeof wOrOpts === 'object' && wOrOpts !== null && !Array.isArray(wOrOpts)) {
    weight = wOrOpts.weight ?? 0;
    optArg = wOrOpts;
  } else {
    optArg = wOrOpts;
  }
  if (weight !== 0 && weight !== 1) {
    throw new RangeError(`${fnName}: normalization weight must be 0 (sample) or 1 (population)`);
  }

  const parsed = parseMovOptions(fnName, optArg, false);
  const n = a.length;
  const bounds = computeWindowBounds(fnName, n, k, parsed.samplePoints);
  if (n === 0) return [];

  const out: number[] = [];
  const fillPad = typeof parsed.endpoints === 'number' ? parsed.endpoints : undefined;

  // Shifted running moments: sumD = sum(v - ref), sumD2 = sum((v - ref)^2)
  let curLo = 0;
  let curHi = -1;
  let ref = 0;
  let sumD = 0;
  let sumD2 = 0;
  let validCount = 0;
  let nanCount = 0;
  let infCount = 0;

  const recomputeExact = (l: number, r: number): void => {
    validCount = 0;
    nanCount = 0;
    infCount = 0;
    let firstFinite: number | undefined;
    for (let j = l; j <= r; j++) {
      const v = a[j];
      if (Number.isNaN(v)) nanCount++;
      else {
        validCount++;
        if (!Number.isFinite(v)) infCount++;
        else if (firstFinite === undefined) firstFinite = v;
      }
    }
    ref = firstFinite ?? 0;
    sumD = 0;
    sumD2 = 0;
    if (infCount === 0) {
      for (let j = l; j <= r; j++) {
        const v = a[j];
        if (!Number.isNaN(v)) {
          const d = v - ref;
          sumD += d;
          sumD2 += d * d;
        }
      }
    }
  };

  for (let i = 0; i < n; i++) {
    const targetLo = bounds.lo[i];
    const targetHi = bounds.hi[i];
    let needRecompute = false;

    if (curHi < targetLo - 1) {
      recomputeExact(targetLo, targetHi);
      curLo = targetLo;
      curHi = targetHi;
    } else {
      while (curHi < targetHi) {
        curHi++;
        const v = a[curHi];
        if (Number.isNaN(v)) nanCount++;
        else if (!Number.isFinite(v)) {
          validCount++;
          infCount++;
        } else {
          if (validCount === 0) ref = v;
          validCount++;
          const d = v - ref;
          sumD += d;
          sumD2 += d * d;
        }
      }
      while (curLo < targetLo) {
        const v = a[curLo];
        curLo++;
        if (Number.isNaN(v)) nanCount--;
        else if (!Number.isFinite(v)) {
          validCount--;
          infCount--;
          needRecompute = true;
        } else {
          validCount--;
          const d = v - ref;
          sumD -= d;
          sumD2 -= d * d;
        }
      }
      if (needRecompute || infCount > 0 || sumD2 < 0 || !Number.isFinite(sumD2)) {
        recomputeExact(targetLo, targetHi);
      }
    }

    if (parsed.endpoints === 'discard' && bounds.inBounds[i] === 0) continue;
    if (parsed.endpoints === 'fill' && bounds.inBounds[i] === 0) {
      out.push(NaN);
      continue;
    }
    if (!parsed.omitNaN && nanCount > 0) {
      out.push(NaN);
      continue;
    }
    if (infCount > 0) {
      out.push(NaN);
      continue;
    }

    const padCount = bounds.leftPad[i] + bounds.rightPad[i];
    let totCount = validCount;
    let totSumD = sumD;
    let totSumD2 = sumD2;

    if (fillPad !== undefined && padCount > 0) {
      if (Number.isNaN(fillPad)) {
        if (!parsed.omitNaN) {
          out.push(NaN);
          continue;
        }
      } else if (!Number.isFinite(fillPad)) {
        out.push(NaN);
        continue;
      } else {
        const dp = fillPad - ref;
        totCount += padCount;
        totSumD += padCount * dp;
        totSumD2 += padCount * dp * dp;
      }
    }

    if (totCount === 0) {
      out.push(NaN);
      continue;
    }
    if (totCount === 1) {
      // MATLAB convention: var([c], 0) === 0 and var([c], 1) === 0
      out.push(0);
      continue;
    }

    let ssd = totSumD2 - (totSumD * totSumD) / totCount;
    // Guard against catastrophic cancellation when shifted sumD2 >> ssd
    if (ssd < 0 || (totSumD2 > 0 && ssd < 1e-10 * totSumD2)) {
      const meanVal = ref + totSumD / totCount;
      let exactSsd = 0;
      for (let j = targetLo; j <= targetHi; j++) {
        const v = a[j];
        if (!Number.isNaN(v)) {
          const d = v - meanVal;
          exactSsd += d * d;
        }
      }
      if (fillPad !== undefined && padCount > 0 && !Number.isNaN(fillPad)) {
        const dp = fillPad - meanVal;
        exactSsd += padCount * dp * dp;
      }
      ssd = exactSsd;
    }
    const denom = weight === 0 ? totCount - 1 : totCount;
    const varianceVal = Math.max(0, ssd / denom);
    out.push(takeSqrt ? Math.sqrt(varianceVal) : varianceVal);
  }
  return out;
}

/**
 * Moving variance over a sliding window of `x` in O(n) time (`movvar`, MATLAB R2026b parity).
 *
 * Defaults to sample normalization (`weight = 0`, dividing by `n - 1`; single-element
 * windows return `0`), `'shrink'` endpoints, and `'includenan'`. Pass `weight = 1`
 * for population variance (dividing by `n`).
 *
 * @param x - Input numeric vector or matrix vector.
 * @param k - Window width (positive scalar or `[kb, kf]` backward/forward pair).
 * @param wOrOpts - Normalization weight (`0` or `1`), `nanFlag` string, or {@link MovStdOptions}.
 * @param opts - Optional `nanFlag` string or {@link MovStdOptions} when weight is passed positionally.
 * @returns Moving-variance array.
 */
export function movvar(
  x: Vec | VectorMatrix,
  k: MovWindowSpec,
  wOrOpts?: 0 | 1 | MovNanFlag | MovStdOptions,
  opts?: MovNanFlag | MovStdOptions
): number[] {
  return movVarCore('movvar', x, k, false, wOrOpts, opts);
}

/**
 * Moving standard deviation over a sliding window of `x` in O(n) time (`movstd`,
 * MATLAB R2026b parity).
 *
 * Defaults to sample normalization (`weight = 0`, dividing by `n - 1`; single-element
 * windows return `0`), `'shrink'` endpoints, and `'includenan'`. Pass `weight = 1`
 * for population standard deviation (dividing by `n`).
 *
 * @param x - Input numeric vector or matrix vector.
 * @param k - Window width (positive scalar or `[kb, kf]` backward/forward pair).
 * @param wOrOpts - Normalization weight (`0` or `1`), `nanFlag` string, or {@link MovStdOptions}.
 * @param opts - Optional `nanFlag` string or {@link MovStdOptions} when weight is passed positionally.
 * @returns Moving standard-deviation array.
 */
export function movstd(
  x: Vec | VectorMatrix,
  k: MovWindowSpec,
  wOrOpts?: 0 | 1 | MovNanFlag | MovStdOptions,
  opts?: MovNanFlag | MovStdOptions
): number[] {
  return movVarCore('movstd', x, k, true, wOrOpts, opts);
}

/** Binary-search insertion index into an ascending sorted array. */
function lowerBound(arr: readonly number[], v: number): number {
  let lo = 0;
  let hi = arr.length;
  while (lo < hi) {
    const mid = (lo + hi) >>> 1;
    if (arr[mid] < v) lo = mid + 1;
    else hi = mid;
  }
  return lo;
}

/** Compute exact median of an already-sorted non-empty array. */
export function medianOfSorted(sorted: readonly number[]): number {
  const m = sorted.length;
  if (m === 0) return NaN;
  const mid = m >>> 1;
  return m % 2 === 1 ? sorted[mid] : 0.5 * (sorted[mid - 1] + sorted[mid]);
}

/**
 * Moving median over a sliding window of `x` (`movmedian`, MATLAB R2026b parity).
 *
 * Shrinks boundary windows by default (unlike `medfilt`, which zero-pads ends).
 * Maintains a sorted sliding buffer updated via binary search.
 *
 * @param x - Input numeric vector or matrix vector.
 * @param k - Window width (positive scalar or `[kb, kf]` backward/forward pair).
 * @param opts - Optional `nanFlag` string or {@link MovWindowOptions}.
 * @returns Moving-median array.
 */
export function movmedian(
  x: Vec | VectorMatrix,
  k: MovWindowSpec,
  opts?: MovNanFlag | MovWindowOptions
): number[] {
  const a = numberVector('movmedian', x);
  const parsed = parseMovOptions('movmedian', opts, false);
  const n = a.length;
  const bounds = computeWindowBounds('movmedian', n, k, parsed.samplePoints);
  if (n === 0) return [];

  const out: number[] = [];
  const fillPad = typeof parsed.endpoints === 'number' ? parsed.endpoints : undefined;

  const sorted: number[] = [];
  let curLo = 0;
  let curHi = -1;
  let nanCount = 0;

  const insertVal = (v: number): void => {
    sorted.splice(lowerBound(sorted, v), 0, v);
  };
  const removeVal = (v: number): void => {
    const idx = lowerBound(sorted, v);
    if (idx < sorted.length && sorted[idx] === v) sorted.splice(idx, 1);
  };

  for (let i = 0; i < n; i++) {
    const targetLo = bounds.lo[i];
    const targetHi = bounds.hi[i];

    if (curHi < targetLo - 1) {
      sorted.length = 0;
      nanCount = 0;
      for (let j = targetLo; j <= targetHi; j++) {
        const v = a[j];
        if (Number.isNaN(v)) nanCount++;
        else sorted.push(v);
      }
      sorted.sort((p, q) => p - q);
      curLo = targetLo;
      curHi = targetHi;
    } else {
      while (curHi < targetHi) {
        curHi++;
        const v = a[curHi];
        if (Number.isNaN(v)) nanCount++;
        else insertVal(v);
      }
      while (curLo < targetLo) {
        const v = a[curLo];
        curLo++;
        if (Number.isNaN(v)) nanCount--;
        else removeVal(v);
      }
    }

    if (parsed.endpoints === 'discard' && bounds.inBounds[i] === 0) continue;
    if (parsed.endpoints === 'fill' && bounds.inBounds[i] === 0) {
      out.push(NaN);
      continue;
    }
    if (!parsed.omitNaN && nanCount > 0) {
      out.push(NaN);
      continue;
    }

    const padCount = bounds.leftPad[i] + bounds.rightPad[i];
    if (fillPad !== undefined && padCount > 0) {
      if (Number.isNaN(fillPad)) {
        out.push(parsed.omitNaN ? medianOfSorted(sorted) : NaN);
      } else {
        const tmp = sorted.slice();
        for (let p = 0; p < padCount; p++) tmp.splice(lowerBound(tmp, fillPad), 0, fillPad);
        out.push(medianOfSorted(tmp));
      }
    } else {
      out.push(medianOfSorted(sorted));
    }
  }
  return out;
}

/**
 * Moving median absolute deviation (`median(|x_j - median(x)|)`) over a sliding
 * window of `x` (`movmad`, MATLAB R2026b parity).
 *
 * Defaults to `'shrink'` endpoints and `'includenan'` (matching MATLAB).
 *
 * @param x - Input numeric vector or matrix vector.
 * @param k - Window width (positive scalar or `[kb, kf]` backward/forward pair).
 * @param opts - Optional `nanFlag` string or {@link MovWindowOptions}.
 * @returns Moving MAD array.
 */
export function movmad(
  x: Vec | VectorMatrix,
  k: MovWindowSpec,
  opts?: MovNanFlag | MovWindowOptions
): number[] {
  const a = numberVector('movmad', x);
  const parsed = parseMovOptions('movmad', opts, false);
  const n = a.length;
  const bounds = computeWindowBounds('movmad', n, k, parsed.samplePoints);
  if (n === 0) return [];

  const out: number[] = [];
  const fillPad = typeof parsed.endpoints === 'number' ? parsed.endpoints : undefined;

  const sorted: number[] = [];
  let curLo = 0;
  let curHi = -1;
  let nanCount = 0;

  const insertVal = (v: number): void => {
    sorted.splice(lowerBound(sorted, v), 0, v);
  };
  const removeVal = (v: number): void => {
    const idx = lowerBound(sorted, v);
    if (idx < sorted.length && sorted[idx] === v) sorted.splice(idx, 1);
  };

  for (let i = 0; i < n; i++) {
    const targetLo = bounds.lo[i];
    const targetHi = bounds.hi[i];

    if (curHi < targetLo - 1) {
      sorted.length = 0;
      nanCount = 0;
      for (let j = targetLo; j <= targetHi; j++) {
        const v = a[j];
        if (Number.isNaN(v)) nanCount++;
        else sorted.push(v);
      }
      sorted.sort((p, q) => p - q);
      curLo = targetLo;
      curHi = targetHi;
    } else {
      while (curHi < targetHi) {
        curHi++;
        const v = a[curHi];
        if (Number.isNaN(v)) nanCount++;
        else insertVal(v);
      }
      while (curLo < targetLo) {
        const v = a[curLo];
        curLo++;
        if (Number.isNaN(v)) nanCount--;
        else removeVal(v);
      }
    }

    if (parsed.endpoints === 'discard' && bounds.inBounds[i] === 0) continue;
    if (parsed.endpoints === 'fill' && bounds.inBounds[i] === 0) {
      out.push(NaN);
      continue;
    }
    if (!parsed.omitNaN && nanCount > 0) {
      out.push(NaN);
      continue;
    }

    const padCount = bounds.leftPad[i] + bounds.rightPad[i];
    let vals = sorted;
    if (fillPad !== undefined && padCount > 0) {
      if (Number.isNaN(fillPad)) {
        if (!parsed.omitNaN) {
          out.push(NaN);
          continue;
        }
      } else {
        vals = sorted.slice();
        for (let p = 0; p < padCount; p++) vals.splice(lowerBound(vals, fillPad), 0, fillPad);
      }
    }
    if (vals.length === 0) {
      out.push(NaN);
      continue;
    }
    const med = medianOfSorted(vals);
    const devs = new Array<number>(vals.length);
    for (let j = 0; j < vals.length; j++) devs[j] = Math.abs(vals[j] - med);
    devs.sort((p, q) => p - q);
    out.push(medianOfSorted(devs));
  }
  return out;
}
