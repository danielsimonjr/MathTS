/**
 * Changes in a sequence: `cusum`, `findchangepts`, `seqperiod` and `zerocrossrate` (MATLAB Signal
 * Processing Toolbox). Every index is 0-based.
 *
 * @packageDocumentation
 */
import { unwrapRealND } from '../fft-axis-core.js';
import {
  checkOptions,
  finiteSignal,
  integerInRange,
  oneOf,
  positiveNumber,
  type SignalInput,
} from '../spectral/spectral-options.js';

/** Options for {@link cusum}. */
export interface CusumOptions {
  /** Control limit in standard deviations (default 5). */
  climit?: number;
  /** Smallest shift of the mean to detect, in standard deviations (default 1). */
  mshift?: number;
  /** Target mean (default: the mean of the first 25 samples). */
  mean?: number;
  /** Target standard deviation (default: that of the first 25 samples). */
  std?: number;
  /** Return every sample beyond the limit instead of the first one. */
  all?: boolean;
}

/** Result of {@link cusum}. */
export interface CusumResult {
  /** Samples at which the upper sum exceeds the limit: the first one, or all; empty for none. */
  upper: number[];
  /** Samples at which the lower sum is below the negative limit. */
  lower: number[];
  /** Upper cumulative sum. */
  upperSum: number[];
  /** Lower cumulative sum. */
  lowerSum: number[];
}

/**
 * Small changes of the mean by the cumulative sum control chart — MATLAB `cusum`:
 * `U[i] = max(0, U[i-1] + x[i] - m - mshift s / 2)` and
 * `L[i] = min(0, L[i-1] + x[i] - m + mshift s / 2)`, both 0 at the first sample.
 *
 * @param x - Real signal
 * @param opts - {@link CusumOptions}
 * @returns `{ upper, lower, upperSum, lowerSum }`
 */
export function cusum(x: SignalInput, opts?: CusumOptions): CusumResult {
  const fn = 'cusum';
  const o = checkOptions(fn, opts, ['climit', 'mshift', 'mean', 'std', 'all']);
  const samples = finiteSignal(fn, x);
  const climit = positiveNumber(fn, 'climit', o.climit ?? 5);
  const mshift = positiveNumber(fn, 'mshift', o.mshift ?? 1);
  const head = samples.slice(0, 25);
  const mean = o.mean ?? head.reduce((s, v) => s + v, 0) / head.length;
  if (typeof mean !== 'number' || !Number.isFinite(mean)) {
    throw new RangeError(`${fn}: mean must be a finite number`);
  }
  const headMean = head.reduce((s, v) => s + v, 0) / head.length;
  const std =
    o.std ??
    Math.sqrt(head.reduce((s, v) => s + (v - headMean) ** 2, 0) / Math.max(1, head.length - 1));
  if (typeof std !== 'number' || !(std >= 0) || !Number.isFinite(std)) {
    throw new RangeError(`${fn}: std must be a finite number >= 0`);
  }
  const upperSum = [0];
  const lowerSum = [0];
  for (let i = 1; i < samples.length; i++) {
    const d = samples[i] - mean;
    upperSum.push(Math.max(0, upperSum[i - 1] + d - (mshift * std) / 2));
    lowerSum.push(Math.min(0, lowerSum[i - 1] + d + (mshift * std) / 2));
  }
  const indices = (hit: (i: number) => boolean): number[] => {
    const found = samples.flatMap((_, i) => (hit(i) ? [i] : []));
    return o.all === true ? found : found.slice(0, 1);
  };
  return {
    upper: indices((i) => upperSum[i] > climit * std),
    lower: indices((i) => lowerSum[i] < -climit * std),
    upperSum,
    lowerSum,
  };
}

/** Options for {@link findchangepts}. */
export interface FindchangeptsOptions {
  /**
   * What changes: the `'mean'` (default), the `'rms'` level, the `'std'` (with the mean), or the
   * mean and slope of a line (`'linear'`).
   */
  statistic?: 'mean' | 'rms' | 'std' | 'linear';
  /** Largest number of change points (default 1). */
  maxNumChanges?: number;
  /**
   * Smallest reduction of the total cost that a change point must give; it replaces
   * `maxNumChanges`.
   */
  minThreshold?: number;
  /** Smallest number of samples between change points (default 1 for `'mean'`, else 2). */
  minDistance?: number;
}

/** Result of {@link findchangepts}. */
export interface FindchangeptsResult {
  /** Index of the first sample of each new segment, ascending. */
  points: number[];
  /** Total cost of the segmentation. */
  residual: number;
}

/** Cost of the segment `[i, j)` from prefix sums, for one channel. */
function segmentCost(
  x: ArrayLike<number>,
  statistic: 'mean' | 'rms' | 'std' | 'linear'
): (i: number, j: number) => number {
  const n = x.length;
  // Center first: the prefix sums of a large offset would lose the residual to rounding.
  let offset = 0;
  if (statistic !== 'rms') {
    for (let i = 0; i < n; i++) offset += x[i] / n;
  }
  const s1 = new Float64Array(n + 1);
  const s2 = new Float64Array(n + 1);
  const sk = new Float64Array(n + 1);
  for (let i = 0; i < n; i++) {
    const v = x[i] - offset;
    s1[i + 1] = s1[i] + v;
    s2[i + 1] = s2[i] + v * v;
    sk[i + 1] = sk[i] + i * v;
  }
  const residual = (i: number, j: number): number => {
    const sum = s1[j] - s1[i];
    return Math.max(0, s2[j] - s2[i] - (sum * sum) / (j - i));
  };
  // The logarithm of a zero variance is limited by the smallest normal number.
  const logCost = (energy: number, m: number): number =>
    m * Math.log(Math.max(energy / m, 2.2250738585072014e-308));
  switch (statistic) {
    case 'mean':
      return residual;
    case 'std':
      return (i, j) => logCost(residual(i, j), j - i);
    case 'rms':
      return (i, j) => logCost(s2[j] - s2[i], j - i);
    case 'linear':
      return (i, j) => {
        const m = j - i;
        const base = residual(i, j);
        if (m < 2) return base;
        const mid = (i + j - 1) / 2;
        const sxy = sk[j] - sk[i] - mid * (s1[j] - s1[i]);
        const sxx = (m * (m * m - 1)) / 12;
        return Math.max(0, base - (sxy * sxy) / sxx);
      };
  }
}

/**
 * Abrupt changes of a signal — MATLAB `findchangepts`. The change points minimize the sum of the
 * segment costs exactly (dynamic programming, O(n²) per change point).
 *
 * The cost of a segment of `m` samples is the squared deviation from its mean (`'mean'`) or from
 * its least-squares line (`'linear'`), `m log(mean square)` (`'rms'`) or `m log(variance)`
 * (`'std'`).
 *
 * @param x - Real signal, or a matrix with one channel per row that change together
 * @param opts - {@link FindchangeptsOptions}
 * @returns `{ points, residual }`
 * @example
 * findchangepts([1, 1, 1, 5, 5, 5]).points; // [3]
 */
export function findchangepts(x: unknown, opts?: FindchangeptsOptions): FindchangeptsResult {
  const fn = 'findchangepts';
  const o = checkOptions(fn, opts, ['statistic', 'maxNumChanges', 'minThreshold', 'minDistance']);
  const statistic = oneOf(fn, 'statistic', o.statistic ?? 'mean', ['mean', 'rms', 'std', 'linear']);
  const { shape, data } = unwrapRealND(fn, x);
  if (shape.length > 2 || data.length === 0) {
    throw new RangeError(`${fn}: the input must be a vector or a matrix with samples`);
  }
  if (!data.every(Number.isFinite)) throw new RangeError(`${fn}: the input must be finite`);
  const n = shape[shape.length - 1];
  const costs = Array.from({ length: data.length / n }, (_, c) =>
    segmentCost(data.subarray(c * n, (c + 1) * n), statistic)
  );
  const cost = (i: number, j: number): number => costs.reduce((s, f) => s + f(i, j), 0);
  const gap = integerInRange(fn, 'minDistance', o.minDistance ?? (statistic === 'mean' ? 1 : 2), 1);
  if (o.minThreshold !== undefined && o.maxNumChanges !== undefined) {
    throw new RangeError(`${fn}: give maxNumChanges or minThreshold, not both`);
  }

  if (o.minThreshold !== undefined) {
    const penalty = o.minThreshold;
    if (typeof penalty !== 'number' || !(penalty >= 0) || !Number.isFinite(penalty)) {
      throw new RangeError(`${fn}: minThreshold must be a finite number >= 0`);
    }
    const best = new Float64Array(n + 1).fill(Infinity);
    const from = new Int32Array(n + 1);
    for (let j = Math.min(gap, n); j <= n; j++) {
      best[j] = cost(0, j);
      for (let i = gap; i + gap <= j; i++) {
        const c = best[i] + cost(i, j) + penalty;
        if (c < best[j]) {
          best[j] = c;
          from[j] = i;
        }
      }
    }
    const points: number[] = [];
    for (let j = from[n]; j > 0; j = from[j]) points.unshift(j);
    return { points, residual: best[n] - penalty * points.length };
  }

  const limit = Math.min(
    integerInRange(fn, 'maxNumChanges', o.maxNumChanges ?? 1, 0),
    Math.max(0, Math.floor(n / gap) - 1)
  );
  let previous = Float64Array.from({ length: n + 1 }, (_, j) => (j === 0 ? 0 : cost(0, j)));
  const totals = [previous[n]];
  const history: Int32Array[] = [];
  for (let k = 1; k <= limit; k++) {
    const next = new Float64Array(n + 1).fill(Infinity);
    const from = new Int32Array(n + 1);
    for (let j = (k + 1) * gap; j <= n; j++) {
      for (let i = k * gap; i + gap <= j; i++) {
        const c = previous[i] + cost(i, j);
        if (c < next[j]) {
          next[j] = c;
          from[j] = i;
        }
      }
    }
    history.push(from);
    previous = next;
    totals.push(next[n]);
  }
  // Fewest changes that reach the smallest cost; a smaller gain than this is rounding.
  const lowest = Math.min(...totals);
  const slack = 1e-12 * Math.abs(totals[0]);
  const count = totals.findIndex((v) => v <= lowest + slack);
  const points: number[] = [];
  for (let k = count, j = n; k > 0; k--) {
    j = history[k - 1][j];
    points.unshift(j);
  }
  return { points, residual: totals[count] };
}

/** Result of {@link seqperiod}. */
export interface SeqperiodResult {
  /** Smallest period in samples; the length when the sequence does not repeat. */
  period: number;
  /** Number of periods in the sequence, which can be a fraction. */
  count: number;
}

/**
 * Period of a sequence — MATLAB `seqperiod`: the smallest `p` with `|x[i] - x[i + p]| <= tol` for
 * every sample.
 *
 * @param x - Real sequence
 * @param tol - Tolerance (default `1e-10`)
 * @returns `{ period, count }`
 * @example
 * seqperiod([4, 0, 1, 6, 2, 0, 1, 6]); // { period: 8, count: 1 }
 * seqperiod([1, 2, 1, 2, 1]); // { period: 2, count: 2.5 }
 */
export function seqperiod(x: SignalInput, tol = 1e-10): SeqperiodResult {
  const samples = finiteSignal('seqperiod', x);
  if (typeof tol !== 'number' || !(tol >= 0)) {
    throw new RangeError(`seqperiod: tol must be a number >= 0 (got ${String(tol)})`);
  }
  const n = samples.length;
  for (let p = 1; p < n; p++) {
    let repeats = true;
    for (let i = 0; repeats && i + p < n; i++) {
      repeats = Math.abs(samples[i] - samples[i + p]) <= tol;
    }
    if (repeats) return { period: p, count: n / p };
  }
  return { period: n, count: 1 };
}

/** Options for {@link zerocrossrate}. */
export interface ZerocrossrateOptions {
  /**
   * `'difference'` (default): a crossing is a change of `sign(x)`, so zero is a sign of its own.
   * `'comparison'`: a crossing is a change of `x > 0`.
   */
  method?: 'difference' | 'comparison';
  /** Window length in samples (default: the whole signal). */
  windowLength?: number;
  /** Samples that two windows share (default 0). */
  overlapLength?: number;
  /** Level whose crossings are counted (default 0). */
  level?: number;
  /** Samples within this distance of the level count as 0 (default 0). */
  threshold?: number;
  /** Crossings to count (default `'both'`). */
  transitionEdge?: 'rising' | 'falling' | 'both';
  /** Treat 0 as positive (default `false`). */
  zeroPositive?: boolean;
  /** Value before the first sample (default: none, so the first sample is no crossing). */
  initialState?: number;
}

/** Result of {@link zerocrossrate}, one value per window. */
export interface ZerocrossrateResult {
  /** Crossings divided by the window length. */
  rate: number[];
  /** Number of crossings. */
  count: number[];
}

/**
 * Zero-crossing rate — MATLAB `zerocrossrate`. A crossing belongs to the window that holds its
 * later sample.
 *
 * @param x - Real signal
 * @param opts - {@link ZerocrossrateOptions}
 * @returns `{ rate, count }`
 * @example
 * zerocrossrate([1, -1, 1, -1]); // { rate: [0.75], count: [3] }
 */
export function zerocrossrate(x: SignalInput, opts?: ZerocrossrateOptions): ZerocrossrateResult {
  const fn = 'zerocrossrate';
  const o = checkOptions(fn, opts, [
    'method',
    'windowLength',
    'overlapLength',
    'level',
    'threshold',
    'transitionEdge',
    'zeroPositive',
    'initialState',
  ]);
  const samples = finiteSignal(fn, x);
  const method = oneOf(fn, 'method', o.method ?? 'difference', ['difference', 'comparison']);
  const edge = oneOf(fn, 'transitionEdge', o.transitionEdge ?? 'both', [
    'both',
    'rising',
    'falling',
  ]);
  const length = integerInRange(
    fn,
    'windowLength',
    o.windowLength ?? samples.length,
    1,
    samples.length
  );
  const overlap = integerInRange(fn, 'overlapLength', o.overlapLength ?? 0, 0, length - 1);
  const { level = 0, threshold = 0, zeroPositive = false, initialState } = o;
  if (!Number.isFinite(level) || !(threshold >= 0)) {
    throw new RangeError(`${fn}: level must be finite and threshold at least 0`);
  }
  const state = (v: number): number => {
    const d = Math.abs(v - level) <= threshold ? 0 : v - level;
    const positive = d > 0 || (zeroPositive && d === 0);
    if (method === 'comparison') return positive ? 1 : 0;
    return positive ? 1 : Math.sign(d);
  };
  const states = samples.map(state);
  const before = initialState === undefined ? states[0] : state(initialState);
  const crossing = states.map((s, i) => {
    const step = s - (i === 0 ? before : states[i - 1]);
    if (step === 0) return 0;
    if (edge === 'both') return 1;
    return step > 0 === (edge === 'rising') ? 1 : 0;
  });
  const count: number[] = [];
  for (let start = 0; start + length <= samples.length; start += length - overlap) {
    let c = 0;
    for (let i = start; i < start + length; i++) c += crossing[i];
    count.push(c);
  }
  return { rate: count.map((c) => c / length), count };
}
