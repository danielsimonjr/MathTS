/**
 * Transforms that split the Fourier spectrum into bands: constant-Q transform (`cqt`), empirical
 * wavelet transform (`ewt`) and tunable Q-factor wavelet transform (`tqwt`).
 *
 * @packageDocumentation
 */
import { assertAllocSize, assertLoopOrder } from '../../shared/limits.js';
import {
  checkOptions,
  finiteSignal,
  integerInRange,
  numberInterval,
  oneOf,
  positiveNumber,
  type SignalInput,
} from '../spectral/spectral-options.js';
import { fftExactFloat64 } from '../transforms/fft-core-f64.js';

/** Options for {@link cqt}. */
export interface CqtOptions {
  /** Sampling frequency (default 1). */
  samplingFrequency?: number;
  /** Number of bands per octave (default 12). */
  binsPerOctave?: number;
  /** Lowest and highest center frequency (default `[fs / n, fs / 2]`). */
  frequencyLimits?: readonly [number, number];
  /** Shape of the bands (default `'hann'`). */
  window?: 'hann' | 'hamming' | 'bartlett' | 'blackmanharris' | 'itersine';
  /**
   * `'full'` (default): all bands have the same number of coefficients. `'sparse'`: each band has the
   * smallest number that loses no information.
   */
  transformType?: 'full' | 'sparse';
}

/** Result of {@link cqt}. */
export interface CqtResult {
  /** Real parts, one row per band. */
  re: number[][];
  /** Imaginary parts, one row per band. */
  im: number[][];
  /** Center frequency of each band; the first is 0 and the last is half the sampling frequency. */
  frequencies: number[];
  /** Width of each band. */
  bandwidths: number[];
}

/** Windows on `[-1/2, 1/2]` with the value 1 at 0. */
const BAND_SHAPES: Readonly<Record<string, (t: number) => number>> = {
  hann: (t) => 0.5 + 0.5 * Math.cos(2 * Math.PI * t),
  hamming: (t) => 0.54 + 0.46 * Math.cos(2 * Math.PI * t),
  bartlett: (t) => 1 - 2 * Math.abs(t),
  blackmanharris: (t) =>
    0.35875 +
    0.48829 * Math.cos(2 * Math.PI * t) +
    0.14128 * Math.cos(4 * Math.PI * t) +
    0.01168 * Math.cos(6 * Math.PI * t),
  itersine: (t) => Math.sin((Math.PI / 2) * Math.cos(Math.PI * t) ** 2),
};

/**
 * Constant-Q transform of a real signal, the nonstationary Gabor transform of MATLAB `cqt` (Velasco,
 * Holighaus, Dörfler and Grill 2011).
 *
 * The center frequencies grow by the ratio `2^(1 / binsPerOctave)`. Each band is symmetric about its
 * center, and its width is the distance between the center frequencies below and above it, so the
 * quality factor is constant. One band at 0 and one at half the sampling frequency cover the rest of
 * the axis. A sinusoid of amplitude `A` at a
 * center frequency gives coefficients of the magnitude `A / 2`. The coefficients are relative to the
 * center of their band: the phase of a sinusoid at the center does not change.
 *
 * @param x - Real signal with at least 4 samples
 * @param opts - {@link CqtOptions}
 */
export function cqt(x: SignalInput, opts?: CqtOptions): CqtResult {
  const fn = 'cqt';
  const o = checkOptions(fn, opts, [
    'samplingFrequency',
    'binsPerOctave',
    'frequencyLimits',
    'window',
    'transformType',
  ]);
  const signal = finiteSignal(fn, x, 'x', 4);
  const n = signal.length;
  const fs = positiveNumber(fn, 'samplingFrequency', o.samplingFrequency ?? 1);
  const bins = integerInRange(fn, 'binsPerOctave', o.binsPerOctave ?? 12, 1, 96);
  const type = oneOf(fn, 'transformType', o.transformType ?? 'full', ['full', 'sparse']);
  const shape =
    BAND_SHAPES[
      oneOf(fn, 'window', o.window ?? 'hann', [
        'hann',
        'hamming',
        'bartlett',
        'blackmanharris',
        'itersine',
      ])
    ];
  const [low, high] = numberInterval(fn, 'frequencyLimits', o.frequencyLimits ?? [fs / n, fs / 2]);
  if (!(low >= fs / n) || !(high <= fs / 2)) {
    throw new RangeError(`${fn}: frequencyLimits must be within [${fs / n}, ${fs / 2}]`);
  }
  // Center frequencies in DFT bins. Those below the Nyquist frequency are band centers.
  const centres = [0];
  for (let k = 0; ; k++) {
    const f = low * 2 ** (k / bins);
    if (f > high * (1 + 1e-12) || f >= (fs / 2) * (1 - 1e-12)) break;
    centres.push((f * n) / fs);
  }
  centres.push(n / 2);
  const last = centres.length - 1;
  const widths = centres.map((_, k) => {
    if (k === 0) return 2 * centres[1];
    if (k === last) return 2 * (n / 2 - centres[last - 1]);
    return centres[k + 1] - centres[k - 1];
  });
  // Bins strictly within half the width of the center, and the number of coefficients that hold them
  const supports = widths.map((w, k) => [
    Math.floor(centres[k] - w / 2) + 1,
    Math.ceil(centres[k] + w / 2) - 1,
  ]);
  const lengths = supports.map(([a, b]) => Math.max(1, b - a + 1));
  const longest = Math.max(...lengths);
  assertAllocSize(fn, [centres.length, longest]);
  const { real, imag } = fftExactFloat64(Float64Array.from(signal));
  const result: CqtResult = {
    re: [],
    im: [],
    frequencies: centres.map((c) => (c * fs) / n),
    bandwidths: widths.map((w) => (w * fs) / n),
  };
  supports.forEach(([a, b], k) => {
    const m = type === 'full' ? longest : lengths[k];
    const re = new Float64Array(m);
    const im = new Float64Array(m);
    const middle = Math.round(centres[k]);
    for (let j = a; j <= b; j++) {
      const g = shape((j - centres[k]) / widths[k]);
      const from = ((j % n) + n) % n;
      const to = (((j - middle) % m) + m) % m;
      re[to] += (g * real[from] * m) / n;
      im[to] += (g * imag[from] * m) / n;
    }
    const y = fftExactFloat64(re, im, true);
    result.re.push(Array.from(y.real));
    result.im.push(Array.from(y.imag));
  });
  return result;
}

/** Options for {@link ewt}. */
export interface EwtOptions {
  /**
   * Boundaries between the bands in cycles per sample, in `(0, 0.5)`. Without them the peaks of the
   * spectrum give the bands.
   */
  boundaries?: SignalInput;
  /** Largest number of peaks (default: all peaks above the threshold). */
  maxNumPeaks?: number;
  /** Height of the lowest peak that counts, in percent of the range of the spectrum (default 70). */
  peakThresholdPercent?: number;
  /** Boundary at the geometric mean of two peaks (default) or at the lowest value between them. */
  segmentMethod?: 'geomean' | 'localmin';
  /** Look for the peaks in the logarithm of the spectrum (default `false`). */
  logSpectrum?: boolean;
  /** Number of sine tapers of the spectrum estimate, 1 to 17 (default 5). */
  tapers?: number;
}

/** Result of {@link ewt}. The bands have increasing frequencies. */
export interface EwtResult {
  /** Component of the signal in each band; their sum is the signal. */
  mra: number[][];
  /** Coefficients of each band; their energies add up to that of the signal. */
  cfs: number[][];
  /** Frequency response of the filter of each band at the DFT frequencies `k / n`. */
  filters: number[][];
  /** Peaks of the spectrum in cycles per sample; empty for given boundaries. */
  peakFrequencies: number[];
  /** Boundaries between the bands in cycles per sample. */
  boundaries: number[];
}

/** Meyer transition function: `b(0) = 0`, `b(1) = 1`, `b(t) + b(1 - t) = 1`. */
const meyer = (t: number): number =>
  t <= 0 ? 0 : t >= 1 ? 1 : t ** 4 * (35 - 84 * t + 70 * t * t - 20 * t ** 3);

/** Peaks of the sine-taper spectrum, and the boundaries between them. */
function spectralBands(
  fn: string,
  x: readonly number[],
  o: Partial<EwtOptions>
): { peaks: number[]; boundaries: number[] } {
  const n = x.length;
  const tapers = integerInRange(fn, 'tapers', o.tapers ?? 5, 1, 17);
  const threshold = o.peakThresholdPercent ?? 70;
  if (typeof threshold !== 'number') {
    throw new TypeError(`${fn}: peakThresholdPercent must be a number`);
  }
  if (!(threshold >= 0 && threshold < 100)) {
    throw new RangeError(`${fn}: peakThresholdPercent must be in [0, 100) (got ${threshold})`);
  }
  const most = integerInRange(fn, 'maxNumPeaks', o.maxNumPeaks ?? n, 1);
  const method = oneOf(fn, 'segmentMethod', o.segmentMethod ?? 'geomean', ['geomean', 'localmin']);
  const mean = x.reduce((s, v) => s + v, 0) / n;
  const half = n >> 1;
  const power = new Array<number>(half + 1).fill(0);
  for (let k = 1; k <= tapers; k++) {
    const { real, imag } = fftExactFloat64(
      Float64Array.from(x, (v, i) => (v - mean) * Math.sin((Math.PI * k * (i + 1)) / (n + 1)))
    );
    for (let i = 0; i <= half; i++) power[i] += real[i] ** 2 + imag[i] ** 2;
  }
  const top = Math.max(...power);
  if (!(top > 0)) return { peaks: [], boundaries: [] };
  const p = o.logSpectrum === true ? power.map((v) => Math.log(Math.max(v, 1e-30 * top))) : power;
  const [lo, hi] = [Math.min(...p), Math.max(...p)];
  const level = lo + ((hi - lo) * threshold) / 100;
  const peaks: number[] = [];
  for (let i = 1; i < half; i++) {
    if (p[i] > p[i - 1] && p[i] >= p[i + 1] && p[i] >= level) peaks.push(i);
  }
  const kept = peaks
    .slice()
    .sort((a, b) => p[b] - p[a])
    .slice(0, most)
    .sort((a, b) => a - b);
  const boundaries: number[] = [];
  for (let i = 1; i < kept.length; i++) {
    const [a, b] = [kept[i - 1], kept[i]];
    let at = Math.sqrt(a * b);
    if (method === 'localmin') {
      at = a;
      for (let j = a; j <= b; j++) if (p[j] < p[at]) at = j;
    }
    boundaries.push(at / n);
  }
  return { peaks: kept.map((i) => i / n), boundaries };
}

/**
 * Empirical wavelet transform, matching MATLAB `[mra, cfs, wfb, info] = ewt(x)`: a filter bank that
 * adapts to the peaks of the spectrum (Gilles 2013).
 *
 * The filters are Meyer wavelets whose transition bands lie about the boundaries. They are a tight
 * frame: the components `mra` add up to the signal, and the energies of the coefficients `cfs` to its
 * energy.
 *
 * @param x - Real signal with at least 4 samples
 * @param opts - {@link EwtOptions}
 */
export function ewt(x: SignalInput, opts?: EwtOptions): EwtResult {
  const fn = 'ewt';
  const o = checkOptions(fn, opts, [
    'boundaries',
    'maxNumPeaks',
    'peakThresholdPercent',
    'segmentMethod',
    'logSpectrum',
    'tapers',
  ]);
  const signal = finiteSignal(fn, x, 'x', 4);
  const n = signal.length;
  if (o.logSpectrum !== undefined && typeof o.logSpectrum !== 'boolean') {
    throw new TypeError(`${fn}: logSpectrum must be a boolean`);
  }
  let peaks: number[] = [];
  let boundaries: number[];
  if (o.boundaries === undefined) {
    ({ peaks, boundaries } = spectralBands(fn, signal, o));
  } else {
    if (Object.keys(o).length > 1) {
      throw new TypeError(`${fn}: the other options have no effect with boundaries`);
    }
    boundaries = finiteSignal(fn, o.boundaries, 'boundaries', 0);
    if (!boundaries.every((v, i) => v > (boundaries[i - 1] ?? 0) && v < 0.5)) {
      throw new RangeError(`${fn}: boundaries must increase within (0, 0.5)`);
    }
  }
  assertAllocSize(fn, [boundaries.length + 1, n]);
  // Half-width of the transition about b: g b, with g below every (b' - b) / (b' + b)
  const edges = [...boundaries, 0.5];
  const g =
    (1 - 1 / n) *
    edges.slice(1).reduce((s, b, i) => Math.min(s, (b - edges[i]) / (b + edges[i])), 1);
  const rise = edges.map(
    (b) =>
      (f: number): number =>
        meyer((f / b - 1 + g) / (2 * g))
  );
  const { real, imag } = fftExactFloat64(Float64Array.from(signal));
  const result: EwtResult = { mra: [], cfs: [], filters: [], peakFrequencies: peaks, boundaries };
  for (let k = 0; k <= boundaries.length; k++) {
    const response = Float64Array.from({ length: n }, (_, i) => {
      const f = Math.min(i, n - i) / n;
      const up = k === 0 ? 1 : Math.sin((Math.PI / 2) * rise[k - 1](f));
      const down = k === boundaries.length ? 1 : Math.cos((Math.PI / 2) * rise[k](f));
      return up * down;
    });
    const filtered = (power: 1 | 2): number[] =>
      Array.from(
        fftExactFloat64(
          real.map((v, i) => v * response[i] ** power),
          imag.map((v, i) => v * response[i] ** power),
          true
        ).real
      );
    result.cfs.push(filtered(1));
    result.mra.push(filtered(2));
    result.filters.push(Array.from(response));
  }
  return result;
}

/** Options for {@link tqwt}. */
export interface TqwtOptions {
  /** Quality factor, at least 1 (default 1). */
  qualityFactor?: number;
  /** Redundancy, above 1 (default 3). */
  redundancy?: number;
  /** Number of levels (default: the largest one). */
  level?: number;
}

/** Result of {@link tqwt}. */
export interface TqwtResult {
  /** Coefficients of the levels 1, 2, ..., and the lowpass coefficients of the last level. */
  coefficients: number[][];
  /** Scaling factor of the lowpass filter. */
  alpha: number;
  /** Scaling factor of the highpass filter. */
  beta: number;
  /** Center frequency of each wavelet level in cycles per sample. */
  centerFrequencies: number[];
}

/** One stage of the filter bank on a DFT with unitary scale: lowpass and highpass spectra. */
function twoChannels(
  re: Float64Array,
  im: Float64Array,
  n0: number,
  n1: number
): { low: [Float64Array, Float64Array]; high: [Float64Array, Float64Array] } {
  const n = re.length;
  const pass = (n - n1) / 2;
  const transition = (n0 + n1 - n) / 2 - 1;
  const low: [Float64Array, Float64Array] = [new Float64Array(n0), new Float64Array(n0)];
  const high: [Float64Array, Float64Array] = [new Float64Array(n1), new Float64Array(n1)];
  const put = (to: Float64Array[], k: number, from: number, g: number): void => {
    const m = to[0].length;
    [to[0][k], to[1][k]] = [g * re[from], g * im[from]];
    if (k > 0 && 2 * k !== m) [to[0][m - k], to[1][m - k]] = [g * re[from], -g * im[from]];
  };
  for (let k = 0; k <= n / 2; k++) {
    // Power-complementary transition from the lowpass to the highpass channel
    const v = (Math.PI * (k - pass)) / (transition + 1);
    const theta = (u: number): number => 0.5 * (1 + Math.cos(u)) * Math.sqrt(2 - Math.cos(u));
    if (k < n0 / 2) put(low, k, k, k <= pass ? 1 : theta(v));
    if (k > pass) put(high, k - pass, k, k >= n0 / 2 ? 1 : theta(Math.PI - v));
  }
  return { low, high };
}

/**
 * Tunable Q-factor wavelet transform, matching MATLAB `[wt, info] = tqwt(x)` (Selesnick 2011).
 *
 * A high quality factor suits oscillating signals, and `Q = 1` transients. The transform is a tight
 * frame: the energies of all coefficients add up to that of the signal.
 *
 * @param x - Real signal of even length, at least 8
 * @param opts - {@link TqwtOptions}
 */
export function tqwt(x: SignalInput, opts?: TqwtOptions): TqwtResult {
  const fn = 'tqwt';
  const o = checkOptions(fn, opts, ['qualityFactor', 'redundancy', 'level']);
  const signal = finiteSignal(fn, x, 'x', 8);
  const n = signal.length;
  if (n % 2 !== 0) throw new RangeError(`${fn}: the length of x must be even (got ${n})`);
  const q = positiveNumber(fn, 'qualityFactor', o.qualityFactor ?? 1);
  const r = positiveNumber(fn, 'redundancy', o.redundancy ?? 3);
  if (q < 1) throw new RangeError(`${fn}: qualityFactor must be at least 1 (got ${q})`);
  if (!(r > 1)) throw new RangeError(`${fn}: redundancy must be above 1 (got ${r})`);
  const beta = 2 / (q + 1);
  const alpha = 1 - beta / r;
  const highest = Math.floor(Math.log((beta * n) / 8) / Math.log(1 / alpha));
  if (!(highest >= 1)) throw new RangeError(`${fn}: x is too short for this quality factor`);
  const level = integerInRange(fn, 'level', o.level ?? highest, 1, highest);
  assertLoopOrder(fn, 'level', level, 10_000);
  assertAllocSize(fn, [Math.ceil(r + 1), n]);
  let { real: re, imag: im } = fftExactFloat64(Float64Array.from(signal));
  // Unitary transforms: fft / sqrt(n), and ifft * sqrt(m)
  const inverse = (a: Float64Array, b: Float64Array): number[] =>
    Array.from(fftExactFloat64(a, b, true).real, (v) => v * Math.sqrt(a.length / n));
  const coefficients: number[][] = [];
  const centerFrequencies: number[] = [];
  for (let j = 1; j <= level; j++) {
    const n0 = 2 * Math.round((alpha ** j * n) / 2);
    const n1 = 2 * Math.round((beta * alpha ** (j - 1) * n) / 2);
    const { low, high } = twoChannels(re, im, n0, n1);
    coefficients.push(inverse(high[0], high[1]));
    centerFrequencies.push((alpha ** (j - 1) * (2 - beta)) / 4);
    [re, im] = low;
  }
  coefficients.push(inverse(re, im));
  return { coefficients, alpha, beta, centerFrequencies };
}
