/**
 * Peak selection and analysis: the engine of `findPeaks`, and `peakProminences`, `argrelextrema`,
 * `argrelmax`, `argrelmin`, `findPeaksCwt` (`scipy.signal`) and `refinepeaks` (MATLAB).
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
} from './spectral-options.js';

/** Limit of a peak property: a minimum, or `[min, max]` where `null` is no limit. */
export type PeakLimit = number | readonly [number | null, number | null];

/** Options for `findPeaks`. The conditions are applied in the order of this list. */
export interface FindPeaksOptions {
  /** Size of the flat top in samples. */
  plateauSize?: PeakLimit;
  /** Peak value. */
  height?: PeakLimit;
  /** Vertical distance to the direct neighbours. */
  threshold?: PeakLimit;
  /** Minimum index separation between kept peaks (the smaller peaks are removed first). */
  distance?: number;
  /** Topographic prominence. */
  prominence?: PeakLimit;
  /** Width in samples at `relHeight` of the prominence. */
  width?: PeakLimit;
  /** Window in samples for the prominence, centred on the peak (rounded up to an odd number). */
  wlen?: number;
  /** Relative height at which the width is measured (default 0.5). */
  relHeight?: number;
  /** Return `{ peaks, properties }` instead of the indices alone. */
  properties?: boolean;
}

/**
 * Properties of the peaks that `findPeaks` keeps, one value per peak. A property is present when
 * its condition is given; `[null, null]` computes it without a limit.
 */
export interface PeakProperties {
  /** Size of the flat top (with `plateauSize`). */
  plateauSizes?: number[];
  /** First sample of the flat top (with `plateauSize`). */
  leftEdges?: number[];
  /** Last sample of the flat top (with `plateauSize`). */
  rightEdges?: number[];
  /** Peak value (with `height`). */
  peakHeights?: number[];
  /** Distance to the left neighbour (with `threshold`). */
  leftThresholds?: number[];
  /** Distance to the right neighbour (with `threshold`). */
  rightThresholds?: number[];
  /** Prominence (with `prominence` or `width`). */
  prominences?: number[];
  /** Left base of the prominence (with `prominence` or `width`). */
  leftBases?: number[];
  /** Right base of the prominence (with `prominence` or `width`). */
  rightBases?: number[];
  /** Width in samples (with `width`). */
  widths?: number[];
  /** Height at which the width is measured (with `width`). */
  widthHeights?: number[];
  /** Interpolated left end of the width (with `width`). */
  leftIps?: number[];
  /** Interpolated right end of the width (with `width`). */
  rightIps?: number[];
}

/** Result of `findPeaks` with `properties: true`. */
export interface FindPeaksResult {
  /** Ascending indices of the peaks. */
  peaks: number[];
  /** {@link PeakProperties} of these peaks. */
  properties: PeakProperties;
}

/** Prominence of one peak and the sample indices of the two bases it was measured from. */
export interface PeakBases {
  prominence: number;
  leftBase: number;
  rightBase: number;
}

/**
 * Topographic prominence of the peak at index `i`: how much the peak stands out from
 * the surrounding baseline, found by extending outward from the peak in each direction
 * while the samples do not rise above the peak, tracking the minimum sample seen along the
 * way, then taking the *higher* of the two direction minima as the peak's base. The base
 * index of a direction is the closest sample that holds that direction's minimum. Matches
 * `scipy.signal.peak_prominences`'s single-peak case, including the base indices. The walk stays
 * within `half` samples of the peak.
 */
export function prominenceAndBases(x: ArrayLike<number>, i: number, half = Infinity): PeakBases {
  const peakHeight = x[i];
  const from = Math.max(0, i - half);
  const to = Math.min(x.length - 1, i + half);

  let leftMin = peakHeight;
  let leftBase = i;
  for (let j = i; j >= from && x[j] <= peakHeight; j--) {
    if (x[j] < leftMin) {
      leftMin = x[j];
      leftBase = j;
    }
  }

  let rightMin = peakHeight;
  let rightBase = i;
  for (let k = i; k <= to && x[k] <= peakHeight; k++) {
    if (x[k] < rightMin) {
      rightMin = x[k];
      rightBase = k;
    }
  }

  return { prominence: peakHeight - Math.max(leftMin, rightMin), leftBase, rightBase };
}

/** Interpolated ends of the width of a peak at a relative height. */
export function widthEnds(
  x: ArrayLike<number>,
  p: number,
  bases: PeakBases,
  relHeight: number
): { height: number; left: number; right: number } {
  const { prominence, leftBase, rightBase } = bases;
  const height = x[p] - relHeight * prominence;

  let i = p;
  while (leftBase < i && height < x[i]) i--;
  let left = i;
  if (x[i] < height) left += (height - x[i]) / (x[i + 1] - x[i]);

  i = p;
  while (i < rightBase && height < x[i]) i++;
  let right = i;
  if (x[i] < height) right -= (height - x[i]) / (x[i - 1] - x[i]);

  return { height, left, right };
}

/**
 * Greedily thin `peaks` so no two survivors are closer than `distance` samples apart,
 * always keeping the taller of any two conflicting peaks — `scipy.signal.find_peaks`'s
 * `distance` filter. Processes peaks from tallest to shortest (of equal peaks the last one
 * first), removing any not-yet-removed neighbor within `distance`.
 */
function keepByDistance(x: ArrayLike<number>, peaks: number[], distance: number): boolean[] {
  const order = peaks.map((_, idx) => idx).sort((a, b) => x[peaks[b]] - x[peaks[a]] || b - a);
  const keep = new Array<boolean>(peaks.length).fill(true);
  for (const idx of order) {
    if (!keep[idx]) continue;
    for (let j = idx - 1; j >= 0 && peaks[idx] - peaks[j] < distance; j--) keep[j] = false;
    for (let k = idx + 1; k < peaks.length && peaks[k] - peaks[idx] < distance; k++) {
      keep[k] = false;
    }
  }
  return keep;
}

/** Predicate of a limit. A NaN property passes no given bound. */
function withinLimit(name: string, limit: PeakLimit): (v: number) => boolean {
  const [min, max] = typeof limit === 'number' ? [limit, null] : limit;
  for (const bound of [min, max]) {
    if (bound !== null && typeof bound !== 'number') {
      throw new TypeError(`findPeaks: ${name} must be a number or a pair [min, max]`);
    }
    if (typeof bound === 'number' && Number.isNaN(bound)) {
      throw new RangeError(`findPeaks: ${name} must not be NaN`);
    }
  }
  return (v) => (min === null || v >= min) && (max === null || v <= max);
}

/** Half of a prominence window of `wlen` samples, rounded up to an odd number. */
function halfWindow(fn: string, wlen: number | undefined): number {
  if (wlen === undefined) return Infinity;
  if (typeof wlen !== 'number') throw new TypeError(`${fn}: wlen must be a number`);
  if (!(wlen > 1)) throw new RangeError(`${fn}: wlen must be larger than 1 (got ${wlen})`);
  return Math.floor(Math.ceil(wlen) / 2);
}

const FIND_PEAKS_KEYS = [
  'plateauSize',
  'height',
  'threshold',
  'distance',
  'prominence',
  'width',
  'wlen',
  'relHeight',
  'properties',
] as const satisfies readonly (keyof FindPeaksOptions)[];

/** Peaks of `x` that meet the conditions, with their properties. */
export function selectPeaks(x: ArrayLike<number>, options?: FindPeaksOptions): FindPeaksResult {
  const opts = checkOptions('findPeaks', options, FIND_PEAKS_KEYS);
  let peaks: number[] = [];
  let edges: [number, number][] = [];
  // Local maxima, including flat plateaus: a plateau [start, end] is a peak when
  // the samples just before and after it are lower, and is reported at its
  // middle sample, rounded down for even-length plateaus, as in
  // scipy.signal.find_peaks (#1595).
  const n = x.length;
  let i = 1;
  while (i < n - 1) {
    if (x[i - 1] < x[i]) {
      let end = i;
      while (end < n - 1 && x[end + 1] === x[i]) end++;
      if (end < n - 1 && x[end + 1] < x[i]) {
        peaks.push(Math.floor((i + end) / 2));
        edges.push([i, end]);
      }
      i = end + 1;
    } else {
      i++;
    }
  }

  let properties: PeakProperties = {};
  const keepOnly = (keep: readonly boolean[]): void => {
    const pick = <T>(v: readonly T[]): T[] => v.filter((_, k) => keep[k]);
    peaks = pick(peaks);
    edges = pick(edges);
    properties = Object.fromEntries(
      Object.entries(properties).map(([key, values]: [string, number[]]) => [key, pick(values)])
    );
  };

  if (opts.plateauSize !== undefined) {
    const ok = withinLimit('plateauSize', opts.plateauSize);
    properties.plateauSizes = edges.map(([l, r]) => r - l + 1);
    properties.leftEdges = edges.map((e) => e[0]);
    properties.rightEdges = edges.map((e) => e[1]);
    keepOnly(properties.plateauSizes.map(ok));
  }
  if (opts.height !== undefined) {
    const ok = withinLimit('height', opts.height);
    properties.peakHeights = peaks.map((p) => x[p]);
    keepOnly(properties.peakHeights.map(ok));
  }
  if (opts.threshold !== undefined) {
    // The minimum applies to the smaller of the two distances, the maximum to the larger one.
    const ok = withinLimit('threshold', opts.threshold);
    const left = peaks.map((p) => x[p] - x[p - 1]);
    const right = peaks.map((p) => x[p] - x[p + 1]);
    properties.leftThresholds = left;
    properties.rightThresholds = right;
    keepOnly(left.map((v, k) => ok(v) && ok(right[k])));
  }
  if (opts.distance !== undefined) {
    if (typeof opts.distance !== 'number') {
      throw new TypeError('findPeaks: distance must be a number');
    }
    if (!(opts.distance >= 1)) {
      throw new RangeError(`findPeaks: distance must be at least 1 (got ${opts.distance})`);
    }
    keepOnly(keepByDistance(x, peaks, Math.ceil(opts.distance)));
  }
  const half = halfWindow('findPeaks', opts.wlen);
  const relHeight = opts.relHeight ?? 0.5;
  if (!(relHeight >= 0)) {
    throw new RangeError(`findPeaks: relHeight must be a number >= 0 (got ${String(relHeight)})`);
  }
  if (opts.prominence !== undefined || opts.width !== undefined) {
    const bases = peaks.map((p) => prominenceAndBases(x, p, half));
    properties.prominences = bases.map((b) => b.prominence);
    properties.leftBases = bases.map((b) => b.leftBase);
    properties.rightBases = bases.map((b) => b.rightBase);
    if (opts.prominence !== undefined) {
      keepOnly(properties.prominences.map(withinLimit('prominence', opts.prominence)));
    }
  }
  if (opts.width !== undefined) {
    const { prominences = [], leftBases = [], rightBases = [] } = properties;
    const ends = peaks.map((p, k) =>
      widthEnds(
        x,
        p,
        { prominence: prominences[k], leftBase: leftBases[k], rightBase: rightBases[k] },
        relHeight
      )
    );
    properties.widths = ends.map((e) => e.right - e.left);
    properties.widthHeights = ends.map((e) => e.height);
    properties.leftIps = ends.map((e) => e.left);
    properties.rightIps = ends.map((e) => e.right);
    keepOnly(properties.widths.map(withinLimit('width', opts.width)));
  }
  return { peaks, properties };
}

/** Result of {@link peakProminences}, one value per peak. */
export interface PeakProminencesResult {
  /** Prominence of each peak. */
  prominences: number[];
  /** Index of the left base. */
  leftBases: number[];
  /** Index of the right base. */
  rightBases: number[];
}

/** Check peak indices. */
function peakIndices(fn: string, peaks: unknown, n: number): number[] {
  return finiteSignal(fn, peaks, 'peaks', 0).map((p, k) => {
    if (!(Number.isInteger(p) && p >= 0 && p < n)) {
      throw new RangeError(`${fn}: peak ${k} is not a valid index for the signal (got ${p})`);
    }
    return p;
  });
}

/**
 * Topographic prominence of each peak and its two bases — `scipy.signal.peak_prominences`: how
 * far the signal must fall on both sides before it rises above the peak.
 *
 * @param x - Signal
 * @param peaks - Peak indices, such as the result of `findPeaks`
 * @param wlen - Window in samples, centred on the peak, that limits the search (default: the
 *   whole signal); it is rounded up to an odd number
 * @returns `{ prominences, leftBases, rightBases }`; a sample that is not a local maximum has the
 *   prominence 0
 * @example
 * peakProminences([0, 3, 1, 4, 0], [1, 3]).prominences; // [2, 4]
 */
export function peakProminences(
  x: SignalInput,
  peaks: SignalInput,
  wlen?: number
): PeakProminencesResult {
  const samples = finiteSignal('peakProminences', x);
  const half = halfWindow('peakProminences', wlen);
  const all = peakIndices('peakProminences', peaks, samples.length).map((p) =>
    prominenceAndBases(samples, p, half)
  );
  return {
    prominences: all.map((b) => b.prominence),
    leftBases: all.map((b) => b.leftBase),
    rightBases: all.map((b) => b.rightBase),
  };
}

/** Options for {@link argrelextrema}, {@link argrelmax} and {@link argrelmin}. */
export interface ArgrelOptions {
  /** Axis of a matrix along which to search (default 0, as SciPy). */
  axis?: number;
  /** Number of samples on each side that are compared (default 1). */
  order?: number;
  /** Samples beyond the ends: `'clip'` (default) repeats the end, `'wrap'` wraps around. */
  mode?: 'clip' | 'wrap';
}

function relativeExtrema(
  fn: string,
  data: unknown,
  comparator: (a: number, b: number) => boolean,
  opts: ArgrelOptions | undefined
): number[] | [number[], number[]] {
  if (typeof comparator !== 'function') throw new TypeError(`${fn}: comparator must be a function`);
  const o = checkOptions(fn, opts, ['axis', 'order', 'mode']);
  const { shape, data: values } = unwrapRealND(fn, data);
  if (shape.length < 1 || shape.length > 2) {
    throw new RangeError(`${fn}: the data must be a vector or a matrix`);
  }
  const rank = shape.length;
  let axis = integerInRange(fn, 'axis', o.axis ?? 0, -rank, rank - 1);
  if (axis < 0) axis += rank;
  const order = integerInRange(fn, 'order', o.order ?? 1, 1);
  const mode = oneOf(fn, 'mode', o.mode ?? 'clip', ['clip', 'wrap']);
  const n = shape[axis];
  const stride = rank === 2 && axis === 0 ? shape[1] : 1;
  const hits: number[] = [];
  values.forEach((v, at) => {
    const position = Math.floor(at / stride) % n;
    const origin = at - position * stride;
    const sample = (k: number): number => {
      const inside = mode === 'clip' ? Math.min(n - 1, Math.max(0, k)) : ((k % n) + n) % n;
      return values[origin + inside * stride];
    };
    for (let shift = 1; shift <= order; shift++) {
      if (!comparator(v, sample(position + shift)) || !comparator(v, sample(position - shift))) {
        return;
      }
      // Every other sample was compared: a larger order cannot change the answer.
      if (shift >= n) break;
    }
    hits.push(at);
  });
  if (rank === 1) return hits;
  return [hits.map((h) => Math.floor(h / shape[1])), hits.map((h) => h % shape[1])];
}

/**
 * Relative extrema of data — `scipy.signal.argrelextrema`: the samples for which
 * `comparator(sample, neighbour)` holds for the `order` neighbours on each side.
 *
 * @param data - Vector or matrix
 * @param comparator - Comparison, for example `(a, b) => a > b`
 * @param opts - {@link ArgrelOptions}
 * @returns Indices for a vector; `[rows, columns]` for a matrix
 */
export function argrelextrema(
  data: SignalInput,
  comparator: (a: number, b: number) => boolean,
  opts?: ArgrelOptions
): number[];
export function argrelextrema(
  data: unknown,
  comparator: (a: number, b: number) => boolean,
  opts?: ArgrelOptions
): number[] | [number[], number[]];
export function argrelextrema(
  data: unknown,
  comparator: (a: number, b: number) => boolean,
  opts?: ArgrelOptions
): number[] | [number[], number[]] {
  return relativeExtrema('argrelextrema', data, comparator, opts);
}

/**
 * Relative maxima of data — `scipy.signal.argrelmax`: samples that are strictly larger than
 * their neighbours. A flat top is no maximum; `findPeaks` finds those.
 *
 * @param data - Vector or matrix
 * @param opts - {@link ArgrelOptions}
 * @returns Indices for a vector; `[rows, columns]` for a matrix
 * @example
 * argrelmax([2, 1, 2, 3, 2, 0, 1, 0]); // [3, 6]
 */
export function argrelmax(data: SignalInput, opts?: ArgrelOptions): number[];
export function argrelmax(data: unknown, opts?: ArgrelOptions): number[] | [number[], number[]];
export function argrelmax(data: unknown, opts?: ArgrelOptions): number[] | [number[], number[]] {
  return relativeExtrema('argrelmax', data, (a, b) => a > b, opts);
}

/**
 * Relative minima of data — `scipy.signal.argrelmin`: samples that are strictly smaller than
 * their neighbours.
 *
 * @param data - Vector or matrix
 * @param opts - {@link ArgrelOptions}
 * @returns Indices for a vector; `[rows, columns]` for a matrix
 */
export function argrelmin(data: SignalInput, opts?: ArgrelOptions): number[];
export function argrelmin(data: unknown, opts?: ArgrelOptions): number[] | [number[], number[]];
export function argrelmin(data: unknown, opts?: ArgrelOptions): number[] | [number[], number[]] {
  return relativeExtrema('argrelmin', data, (a, b) => a < b, opts);
}

/** Options for {@link findPeaksCwt}. */
export interface FindPeaksCwtOptions {
  /** Wavelet: samples for a length and a width (default: the Ricker wavelet). */
  wavelet?: (points: number, width: number) => ArrayLike<number>;
  /** Largest column distance that connects a ridge line, per width (default `width / 4`). */
  maxDistances?: SignalInput;
  /** Number of rows that a ridge line can miss (default `ceil(widths[0])`). */
  gapThresh?: number;
  /** Shortest ridge line to accept (default `ceil(widths.length / 4)`). */
  minLength?: number;
  /** Smallest signal-to-noise ratio (default 1). */
  minSnr?: number;
  /** Percentile of the data that is the noise floor (default 10). */
  noisePerc?: number;
  /** Window of the noise floor (default `ceil(x.length / 20)`). */
  windowSize?: number;
}

/** Ricker wavelet with the sampling of `scipy.signal`. */
function ricker(points: number, width: number): number[] {
  const scale = 2 / (Math.sqrt(3 * width) * Math.PI ** 0.25);
  return Array.from({ length: Math.ceil(points) }, (_, i) => {
    const t2 = ((i - (points - 1) / 2) / width) ** 2;
    return scale * (1 - t2) * Math.exp(-t2 / 2);
  });
}

/** Central part of `x * reverse(w)`, the wavelet transform at one width. */
function transformRow(x: readonly number[], w: ArrayLike<number>): number[] {
  const m = w.length;
  const offset = Math.floor((m - 1) / 2);
  return x.map((_, k) => {
    let s = 0;
    // conv(x, reverse(w))[k + offset] = sum_i x[i] w[m - 1 - (k + offset - i)]
    const top = k + offset;
    for (let i = Math.max(0, top - m + 1); i <= Math.min(x.length - 1, top); i++) {
      s += x[i] * w[m - 1 - top + i];
    }
    return s;
  });
}

interface RidgeLine {
  rows: number[];
  cols: number[];
  gap: number;
}

/** Connect the maxima of the rows, from the widest to the narrowest. */
function ridgeLines(cwt: number[][], maxDistances: number[], gapThresh: number): RidgeLine[] {
  const maxima = cwt.map((row) => argrelmax(row));
  let start = maxima.length - 1;
  while (start >= 0 && maxima[start].length === 0) start--;
  if (start < 0) return [];
  let open: RidgeLine[] = maxima[start].map((col) => ({ rows: [start], cols: [col], gap: 0 }));
  const closed: RidgeLine[] = [];
  for (let row = start - 1; row >= 0; row--) {
    for (const line of open) line.gap++;
    const previous = open.map((line) => line.cols[line.cols.length - 1]);
    for (const col of maxima[row]) {
      let closest = -1;
      previous.forEach((p, k) => {
        if (closest < 0 || Math.abs(col - p) < Math.abs(col - previous[closest])) closest = k;
      });
      if (closest >= 0 && Math.abs(col - previous[closest]) <= maxDistances[row]) {
        const line = open[closest];
        line.cols.push(col);
        line.rows.push(row);
        line.gap = 0;
      } else {
        open.push({ rows: [row], cols: [col], gap: 0 });
      }
    }
    closed.push(...open.filter((line) => line.gap > gapThresh));
    open = open.filter((line) => line.gap <= gapThresh);
  }
  return [...closed, ...open];
}

/** Percentile with linear interpolation. */
function percentile(values: readonly number[], per: number): number {
  const sorted = values.slice().sort((a, b) => a - b);
  const at = (per / 100) * (sorted.length - 1);
  const lo = Math.floor(at);
  const hi = Math.min(lo + 1, sorted.length - 1);
  return sorted[lo] + (at - lo) * (sorted[hi] - sorted[lo]);
}

/**
 * Peaks of a noisy signal by a wavelet transform — `scipy.signal.find_peaks_cwt`: relative maxima
 * that show at enough of the given widths, with a sufficient signal-to-noise ratio.
 *
 * @param x - Signal
 * @param widths - Width, or widths in ascending order, that cover the expected width of the peaks
 * @param opts - {@link FindPeaksCwtOptions}
 * @returns Ascending indices of the peaks
 */
export function findPeaksCwt(
  x: SignalInput,
  widths: number | SignalInput,
  opts?: FindPeaksCwtOptions
): number[] {
  const fn = 'findPeaksCwt';
  const o = checkOptions(fn, opts, [
    'wavelet',
    'maxDistances',
    'gapThresh',
    'minLength',
    'minSnr',
    'noisePerc',
    'windowSize',
  ]);
  const samples = finiteSignal(fn, x);
  const scales = typeof widths === 'number' ? [widths] : finiteSignal(fn, widths, 'widths');
  scales.forEach((w) => positiveNumber(fn, 'widths', w));
  const wavelet = o.wavelet ?? ricker;
  if (typeof wavelet !== 'function') throw new TypeError(`${fn}: wavelet must be a function`);
  const cwt = scales.map((w) => {
    const values = wavelet(Math.min(10 * w, samples.length), w);
    if (!Array.from(values).every(Number.isFinite)) {
      throw new RangeError(`${fn}: the wavelet must return finite numbers`);
    }
    return transformRow(samples, values);
  });
  const maxDistances =
    o.maxDistances === undefined
      ? scales.map((w) => w / 4)
      : finiteSignal(fn, o.maxDistances, 'maxDistances');
  if (maxDistances.length < scales.length) {
    throw new RangeError(`${fn}: maxDistances must have one value per width`);
  }
  const minLength = o.minLength ?? Math.ceil(scales.length / 4);
  const minSnr = o.minSnr ?? 1;
  const noisePerc = o.noisePerc ?? 10;
  if (!(noisePerc >= 0 && noisePerc <= 100)) {
    throw new RangeError(`${fn}: noisePerc must be in [0, 100] (got ${String(noisePerc)})`);
  }
  const windowSize = Math.trunc(o.windowSize ?? Math.ceil(samples.length / 20));
  if (!(windowSize >= 1)) throw new RangeError(`${fn}: windowSize must be at least 1`);
  const half = Math.floor(windowSize / 2);
  const odd = windowSize % 2;
  const noise = (at: number): number =>
    percentile(cwt[0].slice(Math.max(0, at - half), at + half + odd), noisePerc);
  return ridgeLines(cwt, maxDistances, o.gapThresh ?? Math.ceil(scales[0]))
    .filter((line) => {
      if (line.rows.length < minLength) return false;
      // The rows descend: the last entry is the smallest width.
      const row = line.rows[line.rows.length - 1];
      const col = line.cols[line.cols.length - 1];
      return !(Math.abs(cwt[row][col] / noise(col)) < minSnr);
    })
    .map((line) => line.cols[line.cols.length - 1])
    .sort((a, b) => a - b);
}

/** Options for {@link refinepeaks}. */
export interface RefinepeaksOptions {
  /** Position of each sample (ascending); the locations are then in its unit. */
  x?: SignalInput;
  /**
   * `'QLS'` (default): least-squares parabola through the samples of the main lobe. `'NLS'`:
   * nonlinear least-squares fit of the kernel `A sinc(2 (t - t0) / lobeWidth)`.
   */
  method?: 'QLS' | 'NLS';
  /**
   * Null-to-null width of the main lobe in samples (default 2). The fit uses the samples within
   * half of it, and at least one on each side.
   */
  lobeWidth?: number;
  /**
   * Transform before the parabola fit: `'none'` (default), `'log'` (exact for a Gaussian peak) or
   * a positive power of the samples.
   */
  transform?: 'none' | 'log' | number;
}

/** Result of {@link refinepeaks}, one value per peak. */
export interface RefinepeaksResult {
  /** Interpolated height of each peak. */
  heights: number[];
  /** Interpolated location of each peak: a fractional index, or a position in `x`. */
  locations: number[];
}

/** Vertex of the least-squares parabola through `(-h .. h, v)`. */
function parabolaVertex(v: readonly number[]): { height: number; shift: number } {
  const h = (v.length - 1) / 2;
  let s2 = 0;
  let s4 = 0;
  let y0 = 0;
  let y1 = 0;
  let y2 = 0;
  v.forEach((y, i) => {
    const t = i - h;
    s2 += t * t;
    s4 += t ** 4;
    y0 += y;
    y1 += t * y;
    y2 += t * t * y;
  });
  const m = v.length;
  const c2 = (m * y2 - s2 * y0) / (m * s4 - s2 * s2);
  const c1 = y1 / s2;
  const c0 = (y0 - c2 * s2) / m;
  if (!(c2 < 0)) return { height: v[h], shift: 0 };
  const shift = -c1 / (2 * c2);
  // A vertex outside the fitted samples is no peak between them.
  if (Math.abs(shift) > h) return { height: v[h], shift: 0 };
  return { height: c0 + (c1 * shift) / 2, shift };
}

/** Gauss-Newton fit of `A sinc(2 (t - t0) / width)` to the samples at `-h .. h`. */
function sincFit(
  v: readonly number[],
  width: number,
  start: { height: number; shift: number }
): { height: number; shift: number } {
  const h = (v.length - 1) / 2;
  const scale = (2 * Math.PI) / width;
  let { height, shift } = start;
  for (let step = 0; step < 50; step++) {
    let aa = 0;
    let ab = 0;
    let bb = 0;
    let ra = 0;
    let rb = 0;
    v.forEach((y, i) => {
      const u = scale * (i - h - shift);
      const sinc = Math.abs(u) < 1e-4 ? 1 - (u * u) / 6 : Math.sin(u) / u;
      const slope = Math.abs(u) < 1e-4 ? -u / 3 : (Math.cos(u) - sinc) / u;
      const db = -height * scale * slope;
      const r = y - height * sinc;
      aa += sinc * sinc;
      ab += sinc * db;
      bb += db * db;
      ra += r * sinc;
      rb += r * db;
    });
    const det = aa * bb - ab * ab;
    if (!(Math.abs(det) > 0)) break;
    const dShift = (aa * rb - ab * ra) / det;
    height += (bb * ra - ab * rb) / det;
    shift += dShift;
    if (!Number.isFinite(height) || Math.abs(shift) > h) return start;
    if (Math.abs(dShift) < 1e-14) break;
  }
  return { height, shift };
}

/**
 * Refine the height and the location of peaks between the samples — MATLAB `refinepeaks`.
 *
 * @param y - Signal
 * @param peaks - Peak indices (0-based), such as the result of `findPeaks`
 * @param opts - {@link RefinepeaksOptions}
 * @returns `{ heights, locations }`; a peak at an end of the signal stays as it is
 * @example
 * refinepeaks([0, 3, 3.5, 1], [2]); // parabola through the samples 1, 2 and 3
 */
export function refinepeaks(
  y: SignalInput,
  peaks: SignalInput,
  opts?: RefinepeaksOptions
): RefinepeaksResult {
  const fn = 'refinepeaks';
  const o = checkOptions(fn, opts, ['x', 'method', 'lobeWidth', 'transform']);
  const samples = finiteSignal(fn, y, 'y');
  const n = samples.length;
  const method = oneOf(fn, 'method', o.method ?? 'QLS', ['QLS', 'NLS']);
  const lobeWidth = positiveNumber(fn, 'lobeWidth', o.lobeWidth ?? 2);
  const transform = o.transform ?? 'none';
  if (typeof transform === 'number') positiveNumber(fn, 'transform', transform);
  else oneOf(fn, 'transform', transform, ['none', 'log']);
  if (method === 'NLS' && transform !== 'none') {
    throw new RangeError(`${fn}: transform applies to method 'QLS' only`);
  }
  const position = o.x === undefined ? undefined : finiteSignal(fn, o.x, 'x');
  if (position !== undefined) {
    if (position.length !== n || position.some((v, i) => i > 0 && !(v > position[i - 1]))) {
      throw new RangeError(`${fn}: x must increase and have one value per sample`);
    }
  }
  const forward = (v: number): number =>
    transform === 'none' ? v : transform === 'log' ? Math.log(v) : v ** transform;
  const back = (v: number): number =>
    transform === 'none' ? v : transform === 'log' ? Math.exp(v) : v ** (1 / transform);
  const heights: number[] = [];
  const locations: number[] = [];
  for (const p of peakIndices(fn, peaks, n)) {
    const reach = Math.min(Math.max(1, Math.floor(lobeWidth / 2)), p, n - 1 - p);
    let fit = { height: samples[p], shift: 0 };
    if (reach > 0) {
      const lobe = samples.slice(p - reach, p + reach + 1);
      if (transform !== 'none' && lobe.some((v) => !(v > 0))) {
        throw new RangeError(`${fn}: transform needs positive samples around each peak`);
      }
      const vertex = parabolaVertex(lobe.map(forward));
      fit =
        method === 'QLS'
          ? { height: back(vertex.height), shift: vertex.shift }
          : sincFit(lobe, lobeWidth, vertex);
    }
    heights.push(fit.height);
    const at = p + fit.shift;
    if (position === undefined) {
      locations.push(at);
    } else {
      const k = Math.min(Math.floor(at), n - 2);
      locations.push(
        n === 1 ? position[0] : position[k] + (at - k) * (position[k + 1] - position[k])
      );
    }
  }
  return { heights, locations };
}
