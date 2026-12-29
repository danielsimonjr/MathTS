/**
 * Averaged modified periodograms: the one engine behind `welch`, `pwelch`, `cpsd`, `tfestimate`,
 * `periodogram`, `welchPSD` and `spectrogram` when they take a sample rate, a scaling, a detrend
 * mode or a two-sided output.
 *
 * @packageDocumentation
 */
import { numberVector } from '@danielsimonjr/mathts-matrix/internal';
import { fftExactFloat64 } from '../transforms/fft-core-f64.js';
import { getWindow, type WindowSpec } from '../windows-waveforms/windows.js';
import { integerInRange, oneOf, positiveNumber } from './spectral-options.js';

/** Window of a spectral estimate: a name, a SciPy tuple such as `['kaiser', 8]`, or its samples. */
export type SpectralWindow =
  string | Exclude<WindowSpec, string> | readonly number[] | Float64Array;

/** Trend that is removed from each segment. */
export type SegmentDetrend = 'constant' | 'linear' | false;

/** Power spectral density (units²/Hz) or power spectrum (units²). */
export type SpectralScaling = 'density' | 'spectrum';

/** Options of a spectral estimate that averages segments. */
export interface AveragedSpectrumOptions {
  /** Sample rate in Hz (default `1`). */
  fs?: number;
  /** Segment length in samples. */
  nperseg?: number;
  /** Samples that two adjacent segments share. */
  noverlap?: number;
  /** DFT length (at least the segment length). */
  nfft?: number;
  /** Window name, SciPy tuple, or window samples (their count is then the segment length). */
  window?: SpectralWindow;
  /** Use the DFT-periodic form of a named window. */
  periodic?: boolean;
  /** Remove the mean (`'constant'`), a line (`'linear'`) or nothing (`false`) from each segment. */
  detrend?: SegmentDetrend;
  /** One-sided spectrum (default `true`), or all `nfft` bins in DFT order. */
  onesided?: boolean;
  /** `'density'` (units²/Hz, default) or `'spectrum'` (units²). */
  scaling?: SpectralScaling;
  /** Average of the segments: `'mean'` (default) or the bias-corrected `'median'`. */
  average?: 'mean' | 'median';
}

/** Names of {@link AveragedSpectrumOptions}, for the check of unknown options. */
export const AVERAGED_SPECTRUM_KEYS = [
  'fs',
  'nperseg',
  'noverlap',
  'nfft',
  'window',
  'periodic',
  'detrend',
  'onesided',
  'scaling',
  'average',
] as const satisfies readonly (keyof AveragedSpectrumOptions)[];

/** Fully resolved segment layout. */
export interface SegmentPlan {
  fs: number;
  nperseg: number;
  noverlap: number;
  nfft: number;
  win: number[];
  detrend: SegmentDetrend;
  onesided: boolean;
  scaling: SpectralScaling;
  average: 'mean' | 'median';
}

/** Defaults that differ between the callers of {@link planSegments}. */
export interface SegmentDefaults {
  nperseg: number;
  /** Overlap for a segment length (default: half). */
  noverlap?: (nperseg: number) => number;
  /** DFT length for a segment length (default: the segment length). */
  nfft?: (nperseg: number) => number;
  window: WindowSpec;
  periodic: boolean;
  detrend: SegmentDetrend;
}

function isWindowSamples(w: SpectralWindow): w is readonly number[] | Float64Array {
  return typeof w !== 'string' && typeof w[0] !== 'string';
}

/** Window samples for a name, a tuple or an explicit vector. */
export function windowSamples(
  fn: string,
  window: SpectralWindow,
  n: number,
  periodic: boolean
): number[] {
  if (typeof window !== 'string' && (typeof window !== 'object' || window === null)) {
    throw new TypeError(`${fn}: window must be a name, a [name, ...parameters] tuple or samples`);
  }
  const win = isWindowSamples(window)
    ? numberVector(fn, window)
    : // getWindow rejects a string that is not a window name.
      getWindow(window as WindowSpec, n, { periodic });
  if (win.length !== n) {
    throw new RangeError(`${fn}: the window has ${win.length} samples, expected ${n}`);
  }
  if (!win.every(Number.isFinite)) throw new RangeError(`${fn}: the window must be finite`);
  return win;
}

/** Resolve and check the segment layout of a signal of `n` samples. */
export function planSegments(
  fn: string,
  n: number,
  opts: AveragedSpectrumOptions,
  defaults: SegmentDefaults
): SegmentPlan {
  const fs = positiveNumber(fn, 'fs', opts.fs ?? 1);
  const window = opts.window ?? defaults.window;
  const windowLength = isWindowSamples(window) ? window.length : undefined;
  if (opts.nperseg !== undefined && windowLength !== undefined && windowLength !== opts.nperseg) {
    throw new RangeError(
      `${fn}: the window has ${windowLength} samples, but nperseg is ${opts.nperseg}`
    );
  }
  const nperseg = integerInRange(
    fn,
    'nperseg',
    opts.nperseg ?? windowLength ?? defaults.nperseg,
    1
  );
  if (nperseg > n) {
    throw new RangeError(`${fn}: nperseg (${nperseg}) exceeds the signal length (${n})`);
  }
  const noverlap = integerInRange(
    fn,
    'noverlap',
    opts.noverlap ?? (defaults.noverlap ?? ((m: number) => Math.floor(m / 2)))(nperseg),
    0,
    nperseg - 1
  );
  const nfft = integerInRange(
    fn,
    'nfft',
    opts.nfft ?? (defaults.nfft ?? ((m: number) => m))(nperseg),
    nperseg
  );
  const detrend = opts.detrend ?? defaults.detrend;
  if (detrend !== false) oneOf(fn, 'detrend', detrend, ['constant', 'linear']);
  return {
    fs,
    nperseg,
    noverlap,
    nfft,
    win: windowSamples(fn, window, nperseg, opts.periodic ?? defaults.periodic),
    detrend,
    onesided: opts.onesided ?? true,
    scaling: oneOf(fn, 'scaling', opts.scaling ?? 'density', ['density', 'spectrum']),
    average: oneOf(fn, 'average', opts.average ?? 'mean', ['mean', 'median']),
  };
}

/** Subtract the mean or the least-squares line of `seg` in place. */
export function detrendInPlace(seg: Float64Array, count: number, detrend: SegmentDetrend): void {
  if (detrend === false) return;
  let mean = 0;
  for (let i = 0; i < count; i++) mean += seg[i];
  mean /= count;
  let slope = 0;
  const mid = (count - 1) / 2;
  if (detrend === 'linear' && count > 1) {
    let sxy = 0;
    let sxx = 0;
    for (let i = 0; i < count; i++) {
      sxy += (i - mid) * (seg[i] - mean);
      sxx += (i - mid) * (i - mid);
    }
    slope = sxy / sxx;
  }
  for (let i = 0; i < count; i++) seg[i] -= mean + slope * (i - mid);
}

/** DFT of each windowed segment. The segments start at multiples of `nperseg - noverlap`. */
export function segmentTransforms(
  x: ArrayLike<number>,
  plan: SegmentPlan
): { real: Float64Array; imag: Float64Array }[] {
  const { nperseg, noverlap, nfft, win, detrend } = plan;
  const hop = nperseg - noverlap;
  const out: { real: Float64Array; imag: Float64Array }[] = [];
  // Reuse one scratch frame buffer; trailing zero-pad [nperseg..nfft) stays 0 across iterations.
  const frame = new Float64Array(nfft);
  for (let start = 0; start + nperseg <= x.length; start += hop) {
    for (let i = 0; i < nperseg; i++) frame[i] = x[start + i];
    detrendInPlace(frame, nperseg, detrend);
    for (let i = 0; i < nperseg; i++) frame[i] *= win[i];
    // Passing `undefined` imag activates the 2x faster real-FFT core for power-of-two nfft.
    out.push(fftExactFloat64(frame, undefined, false));
  }
  return out;
}

/** Number of output bins and the frequency of each: one-sided, or in DFT order. */
export function frequencyBins(nfft: number, fs: number, onesided: boolean): number[] {
  if (onesided) return Array.from({ length: Math.floor(nfft / 2) + 1 }, (_, k) => (k * fs) / nfft);
  const positive = Math.ceil(nfft / 2);
  return Array.from({ length: nfft }, (_, k) => ((k < positive ? k : k - nfft) * fs) / nfft);
}

/** Factor that a one-sided density gives to bin `k`: 1 at DC and at Nyquist, 2 between them. */
export function sideFactor(k: number, nfft: number, onesided: boolean): 1 | 2 {
  return onesided && k > 0 && 2 * k !== nfft ? 2 : 1;
}

/** Scale of `|DFT|²` for a density or a spectrum. */
export function powerScale(
  fn: string,
  win: readonly number[],
  fs: number,
  scaling: SpectralScaling
): number {
  let sum = 0;
  let energy = 0;
  for (const w of win) {
    sum += w;
    energy += w * w;
  }
  const denominator = scaling === 'density' ? fs * energy : sum * sum;
  if (!(denominator > 0)) {
    throw new RangeError(`${fn}: the window has no power; use another window or a longer segment`);
  }
  return 1 / denominator;
}

/** Bias of the median of `n` periodograms relative to their mean (Allen et al., gr-qc/0509116). */
function medianBias(n: number): number {
  let bias = 1;
  for (let i = 2; i < n; i += 2) bias += 1 / (i + 1) - 1 / i;
  return bias;
}

function median(values: number[]): number {
  values.sort((a, b) => a - b);
  const mid = values.length >> 1;
  return values.length % 2 === 1 ? values[mid] : (values[mid - 1] + values[mid]) / 2;
}

/** Averaged cross spectrum `X · conj(Y)` of the segments of two signals. */
export function averagedCrossSpectrum(
  fn: string,
  x: ArrayLike<number>,
  y: ArrayLike<number>,
  plan: SegmentPlan
): { re: number[]; im: number[]; frequencies: number[] } {
  const frequencies = frequencyBins(plan.nfft, plan.fs, plan.onesided);
  const nBins = frequencies.length;
  const auto = x === y;

  // Streaming in-place accumulation for mean averaging: avoids retaining all segment FFTs and
  // eliminates the cache-unfriendly segment transpose + Array.reduce pass.
  if (plan.average === 'mean') {
    const { nperseg, noverlap, nfft, win, detrend } = plan;
    const hop = nperseg - noverlap;
    const minLen = auto ? x.length : Math.min(x.length, y.length);
    const sumRe = new Float64Array(nBins);
    const sumIm = auto ? undefined : new Float64Array(nBins);
    const frameX = new Float64Array(nfft);
    const frameY = auto ? undefined : new Float64Array(nfft);
    let count = 0;

    for (let start = 0; start + nperseg <= minLen; start += hop) {
      for (let i = 0; i < nperseg; i++) frameX[i] = x[start + i];
      detrendInPlace(frameX, nperseg, detrend);
      for (let i = 0; i < nperseg; i++) frameX[i] *= win[i];
      const fx = fftExactFloat64(frameX, undefined, false);
      const aRe = fx.real;
      const aIm = fx.imag;

      if (auto) {
        for (let k = 0; k < nBins; k++) {
          const r = aRe[k];
          const m = aIm[k];
          sumRe[k] += r * r + m * m;
        }
      } else {
        for (let i = 0; i < nperseg; i++) frameY![i] = y[start + i];
        detrendInPlace(frameY!, nperseg, detrend);
        for (let i = 0; i < nperseg; i++) frameY![i] *= win[i];
        const fy = fftExactFloat64(frameY!, undefined, false);
        const bRe = fy.real;
        const bIm = fy.imag;
        for (let k = 0; k < nBins; k++) {
          const ar = aRe[k];
          const ai = aIm[k];
          const br = bRe[k];
          const bi = bIm[k];
          sumRe[k] += ar * br + ai * bi;
          sumIm![k] += ai * br - ar * bi;
        }
      }
      count++;
    }

    const scale = powerScale(fn, plan.win, plan.fs, plan.scaling);
    const invCount = count > 0 ? scale / count : NaN;
    const re = new Array<number>(nBins);
    const im = new Array<number>(nBins);
    for (let k = 0; k < nBins; k++) {
      const factor = invCount * sideFactor(k, plan.nfft, plan.onesided);
      re[k] = sumRe[k] * factor;
      im[k] = auto ? 0 : sumIm![k] * factor;
    }
    return { re, im, frequencies };
  }

  const X = segmentTransforms(x, plan);
  const Y = auto ? X : segmentTransforms(y, plan);
  const count = Math.min(X.length, Y.length);
  const bias = medianBias(count);
  const scale = powerScale(fn, plan.win, plan.fs, plan.scaling) / bias;
  const re = new Array<number>(nBins);
  const im = new Array<number>(nBins);
  const partsRe = new Array<number>(count);
  const partsIm = new Array<number>(count);
  for (let k = 0; k < nBins; k++) {
    for (let s = 0; s < count; s++) {
      const a = X[s];
      const b = Y[s];
      partsRe[s] = a.real[k] * b.real[k] + a.imag[k] * b.imag[k];
      partsIm[s] = a.imag[k] * b.real[k] - a.real[k] * b.imag[k];
    }
    const factor = scale * sideFactor(k, plan.nfft, plan.onesided);
    re[k] = median(partsRe.slice()) * factor;
    im[k] = median(partsIm.slice()) * factor;
  }
  return { re, im, frequencies };
}
