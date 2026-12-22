/**
 * Peak detection/width analysis, cross-spectral density + coherence, short-time
 * Fourier transform (+ inverse) — vs `scipy.signal`. Anti-aliased `decimate`
 * lives in `../signal-filter-extra.ts`, because its `filtfilt`
 * reaches the factory `inv`.
 *
 * Reuses the package's own object-array FFT (`fft`/`ifft`/`ifftReal` from
 * `../transforms/fft.js` — the same internal FFT `../correlation/conv.ts` already builds on) and the shared
 * `windowFunction` (`../../typed/signal.js`).
 *
 * @packageDocumentation
 */
import {
  nativeMatrixRows,
  type NativeMatrixInput,
} from '../../matrix-functions/acceleration/native-matrix-rows.js';
import { mathTyped } from '@danielsimonjr/mathts-core';
import {
  matrixVector,
  vectorResult,
  optionalVectorTransform,
  type OutputMatrix,
} from '../../shared/vector-transform.js';
import { vectorMatrixEntries, type VectorMatrix } from '@danielsimonjr/mathts-matrix/internal';
import { fftExactFloat64 } from '../transforms/fft-core-f64.js';
import { windowFunction } from '../../typed/signal.js';
import {
  segmentOffset,
  windowFunctionCore,
  type SpectralSegmentOptions,
} from './spectral-segments.js';
import { toSamples } from '@danielsimonjr/mathts-core/factory-substrate';

type SampleInput = readonly number[] | VectorMatrix;

function samples(name: string, x: SampleInput): readonly number[] {
  return matrixVector(x) ? (vectorMatrixEntries(name, x) as number[]) : x;
}

// =============================================================================
// Peak detection
// =============================================================================

/** Options for {@link findPeaks}. */
export interface FindPeaksOptions {
  /** Minimum peak value to keep. */
  height?: number;
  /** Minimum index separation between kept peaks (greedily keeps the taller peak). */
  distance?: number;
  /** Minimum topographic prominence to keep (see {@link peakWidths} for the definition). */
  prominence?: number;
}

/** Prominence of one peak and the sample indices of the two bases it was measured from. */
interface PeakBases {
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
 * `scipy.signal.peak_prominences`'s single-peak case, including the base indices.
 */
function prominenceAndBases(x: ArrayLike<number>, i: number): PeakBases {
  const peakHeight = x[i];

  let leftMin = peakHeight;
  let leftBase = i;
  for (let j = i; j >= 0 && x[j] <= peakHeight; j--) {
    if (x[j] < leftMin) {
      leftMin = x[j];
      leftBase = j;
    }
  }

  let rightMin = peakHeight;
  let rightBase = i;
  for (let k = i; k < x.length && x[k] <= peakHeight; k++) {
    if (x[k] < rightMin) {
      rightMin = x[k];
      rightBase = k;
    }
  }

  return { prominence: peakHeight - Math.max(leftMin, rightMin), leftBase, rightBase };
}

/** Topographic prominence of the peak at index `i` (see {@link prominenceAndBases}). */
function peakProminence(x: ArrayLike<number>, i: number): number {
  return prominenceAndBases(x, i).prominence;
}

/**
 * Greedily thin `peaks` so no two survivors are closer than `distance` samples apart,
 * always keeping the taller of any two conflicting peaks — `scipy.signal.find_peaks`'s
 * `distance` filter. Processes peaks from tallest to shortest, removing any
 * not-yet-removed neighbor within `distance`.
 */
function filterByDistance(x: ArrayLike<number>, peaks: number[], distance: number): number[] {
  const order = peaks.map((_, idx) => idx).sort((a, b) => x[peaks[b]] - x[peaks[a]]);
  const keep = new Array<boolean>(peaks.length).fill(true);

  for (const idx of order) {
    if (!keep[idx]) continue;
    let j = idx - 1;
    while (j >= 0 && peaks[idx] - peaks[j] < distance) {
      keep[j] = false;
      j--;
    }
    let k = idx + 1;
    while (k < peaks.length && peaks[k] - peaks[idx] < distance) {
      keep[k] = false;
      k++;
    }
  }

  return peaks.filter((_, idx) => keep[idx]);
}

/**
 * Find local-maxima peak indices in `x` (strict peaks and flat plateaus, the latter
 * reported at their middle sample), then
 * optionally filter by minimum `height`, minimum index `distance` (greedily keeping
 * the taller peak of any too-close pair), and/or minimum topographic `prominence` —
 * `scipy.signal.find_peaks`.
 *
 * @param x - Input signal
 * @param opts - `{ height?, distance?, prominence? }`
 * @returns Ascending indices of the surviving peaks
 * @throws TypeError if `x` is not an array or a typed array (a Matrix is rejected by name)
 */
export const findPeaks = /* @__PURE__ */ optionalVectorTransform(
  'findPeaks',
  'Object',
  findPeaksArray
);

function findPeaksArray(x: ArrayLike<number>, opts?: FindPeaksOptions): number[] {
  // Typed sample arrays use the shared sample conversion.
  if (!Array.isArray(x)) x = toSamples('findPeaks', x, 'x');
  let peaks: number[] = [];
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
      }
      i = end + 1;
    } else {
      i++;
    }
  }

  if (opts?.height !== undefined) {
    const h = opts.height;
    peaks = peaks.filter((i) => x[i] >= h);
  }
  if (opts?.prominence !== undefined) {
    const p = opts.prominence;
    peaks = peaks.filter((i) => peakProminence(x, i) >= p);
  }
  if (opts?.distance !== undefined && peaks.length > 1) {
    peaks = filterByDistance(x, peaks, opts.distance);
  }

  return peaks;
}

/**
 * Width (in samples) of each peak at `relHeight` down from the peak toward its
 * topographic base (see {@link peakProminence}), with linearly-interpolated crossing
 * points — `scipy.signal.peak_widths`.
 *
 * The walk to each side starts at the peak and stops at the first sample that is not above
 * the reference height, or at the base of the peak (the sample that holds the minimum of that
 * side), whichever comes first. A `relHeight` above 1 therefore never reaches below the bases.
 * A sample that is lower than one of its neighbours is not a peak: its prominence is 0, and so
 * is its width.
 *
 * @param x - Input signal
 * @param peaks - Peak indices (e.g. from {@link findPeaks})
 * @param relHeight - Fraction of the prominence to descend (default 0.5, i.e. FWHM-style)
 * @returns Width per peak, same order as `peaks`
 * @throws RangeError if `relHeight` is negative or NaN (SciPy raises for a negative value and
 *   returns 0 for NaN; a NaN has no meaning as a fraction, so this function rejects it), or
 *   if a peak is not an integer index of `x`
 */
export const peakWidths = /* @__PURE__ */ mathTyped('peakWidths', {
  'any, any': peakWidthsValue,
  'any, any, number | undefined': peakWidthsValue,
}) as typeof peakWidthsArray &
  ((x: VectorMatrix, peaks: SampleInput, relHeight?: number) => OutputMatrix) &
  ((x: readonly number[], peaks: VectorMatrix, relHeight?: number) => OutputMatrix);

function peakWidthsValue(x: SampleInput, peaks: SampleInput, relHeight?: number) {
  const widths = peakWidthsArray(samples('peakWidths', x), samples('peakWidths', peaks), relHeight);
  if (matrixVector(x)) return vectorResult(x, widths);
  return matrixVector(peaks) ? vectorResult(peaks, widths) : widths;
}

function peakWidthsArray(
  x: readonly number[],
  peaks: readonly number[],
  relHeight = 0.5
): number[] {
  if (!(relHeight >= 0)) {
    throw new RangeError(`peakWidths: relHeight must be a number >= 0 (got ${relHeight})`);
  }
  // Array.from: a typed array's own map would store each fractional width back as an integer.
  return Array.from(peaks, (p, k) => {
    // A NaN, infinite, fractional or out-of-range index made the crossing walk run forever
    // or read outside x.
    if (!(Number.isInteger(p) && p >= 0 && p < x.length)) {
      throw new RangeError(`peakWidths: peak ${k} is not a valid index for x`);
    }
    const { prominence, leftBase, rightBase } = prominenceAndBases(x, p);
    const height = x[p] - relHeight * prominence;

    let i = p;
    while (leftBase < i && height < x[i]) i--;
    let left = i;
    if (x[i] < height) left += (height - x[i]) / (x[i + 1] - x[i]);

    i = p;
    while (i < rightBase && height < x[i]) i++;
    let right = i;
    if (x[i] < height) right -= (height - x[i]) / (x[i - 1] - x[i]);

    return right - left;
  });
}

// =============================================================================
// Cross-spectral density + coherence (Welch averaging)
// =============================================================================

/** Options shared by {@link csd} and {@link coherence}. */
export interface CsdOptions extends SpectralSegmentOptions {
  /** Segment length (default `min(256, x.length, y.length)`). */
  nperseg?: number;
  /** Samples of overlap between segments (default `floor(nperseg/2)`). */
  noverlap?: number;
  /** Window applied to each segment (default `'hann'`) — see {@link windowFunction}. */
  window?: string;
  /** Sample rate in Hz, used to scale frequencies and power (default 1). */
  fs?: number;
}

/** The spectrum of one segment: `nperseg` bins in two flat buffers. */
type SegmentSpectrum = { real: Float64Array; imag: Float64Array };

/**
 * Windowed segment spectra of `sig` for Welch averaging. Each segment takes an exact `nperseg`-point
 * DFT (`nfft = nperseg`, the default of `scipy.signal.csd`), not a zero-padded power of two.
 */
function segmentSpectra(
  sig: readonly number[],
  nperseg: number,
  noverlap: number,
  winType: string,
  periodic: boolean,
  detrend: 'constant' | false
): { segments: SegmentSpectrum[]; winSum2: number } {
  const step = nperseg - noverlap;
  if (step <= 0) throw new Error('csd/coherence: noverlap must be less than nperseg');
  const win = windowFunctionCore(nperseg, winType, periodic);
  const winSum2 = win.reduce((s, w) => s + w * w, 0);
  // A symmetric Hann window of length 2 has no power.
  if (!(winSum2 > 0)) {
    throw new RangeError(
      `csd/coherence: the '${winType}' window of length ${nperseg} is all zeros; use another window or a longer nperseg`
    );
  }

  const segments: SegmentSpectrum[] = [];
  // The transform reads the two buffers and does not change them, so each segment reuses them.
  const segRe = new Float64Array(nperseg);
  const segIm = new Float64Array(nperseg);
  for (let start = 0; start + nperseg <= sig.length; start += step) {
    const offset = segmentOffset(sig, start, nperseg, detrend);
    for (let i = 0; i < nperseg; i++) segRe[i] = (sig[start + i] - offset) * win[i];
    segments.push(fftExactFloat64(segRe, segIm, false));
  }
  if (segments.length === 0) {
    throw new Error(`csd/coherence: signal length ${sig.length} shorter than nperseg ${nperseg}`);
  }
  return { segments, winSum2 };
}

/**
 * Welch-averaged cross power spectrum `X·conj(Y)` (re/im), plus its frequency bins and `nfft`. The
 * spectrum is not yet one-sided: {@link csd} doubles the bins that a one-sided density doubles.
 */
function crossPower(
  x: readonly number[],
  y: readonly number[],
  opts?: CsdOptions
): { frequencies: number[]; re: number[]; im: number[]; nfft: number } {
  const nperseg = opts?.nperseg ?? Math.min(256, x.length, y.length);
  const noverlap = opts?.noverlap ?? Math.floor(nperseg / 2);
  const winType = opts?.window ?? 'hann';
  const fs = opts?.fs ?? 1;

  const periodic = opts?.periodic ?? true;
  const detrend = opts?.detrend ?? 'constant';
  const { segments: Xs, winSum2 } = segmentSpectra(
    x,
    nperseg,
    noverlap,
    winType,
    periodic,
    detrend
  );
  const { segments: Ys } = segmentSpectra(y, nperseg, noverlap, winType, periodic, detrend);
  const nSeg = Math.min(Xs.length, Ys.length);
  const nfft = Xs[0].real.length;
  const half = Math.floor(nfft / 2) + 1;

  const re = new Array<number>(half).fill(0);
  const im = new Array<number>(half).fill(0);
  for (let s = 0; s < nSeg; s++) {
    for (let k = 0; k < half; k++) {
      const xRe = Xs[s].real[k];
      const xIm = Xs[s].imag[k];
      const yRe = Ys[s].real[k];
      const yIm = Ys[s].imag[k];
      re[k] += xRe * yRe + xIm * yIm;
      im[k] += xIm * yRe - xRe * yIm;
    }
  }

  const scale = 1 / (fs * winSum2 * nSeg);
  for (let k = 0; k < half; k++) {
    re[k] *= scale;
    im[k] *= scale;
  }

  const frequencies = Array.from({ length: half }, (_, k) => (k * fs) / nfft);
  return { frequencies, re, im, nfft };
}

/**
 * Cross-spectral density of `x` and `y` via Welch's overlapped-segment-averaging
 * method (segment, window, FFT, average `X·conj(Y)`) — `scipy.signal.csd`.
 *
 * @param x - First signal
 * @param y - Second signal
 * @param opts - `{ nperseg?, noverlap?, window?, fs?, periodic?, detrend? }`
 * @returns `{ frequencies, power }` — `power` is the magnitude of the averaged one-sided
 *   cross spectral density at each frequency bin. Each segment takes an exact `nperseg`-point DFT.
 *   The bins between DC and the Nyquist frequency are doubled (the Nyquist bin is not doubled
 *   for an even `nperseg`), as `scipy.signal.csd` does for a one-sided density.
 */
export const csd = /* @__PURE__ */ mathTyped('csd', {
  'any, any': csdValue,
  'any, any, Object | undefined': csdValue,
}) as typeof csdValue;

function csdValue(
  inputX: SampleInput,
  inputY: SampleInput,
  opts?: CsdOptions
): { frequencies: number[]; power: number[] } {
  const x = samples('csd', inputX);
  const y = samples('csd', inputY);
  const { frequencies, re, im, nfft } = crossPower(x, y, opts);
  // One-sided density: the bins 1 to the last bin before Nyquist take the energy of their
  // mirror bins. For an even nfft the last bin is Nyquist and stays; for an odd nfft it doubles.
  const doubledEnd = nfft % 2 === 0 ? re.length - 1 : re.length;
  const power = re.map((r, k) => {
    const side = k >= 1 && k < doubledEnd ? 2 : 1;
    return side * Math.hypot(r, im[k]);
  });
  return { frequencies, power };
}

/**
 * Magnitude-squared coherence between `x` and `y`: `|Pxy|² / (Pxx·Pyy)`, per Welch
 * frequency bin — `scipy.signal.coherence`. Values lie in `[0, 1]`.
 *
 * @param x - First signal
 * @param y - Second signal
 * @param opts - `{ nperseg?, noverlap?, window?, fs?, periodic?, detrend? }`
 * @returns `{ frequencies, coherence }`
 */
export const coherence = /* @__PURE__ */ mathTyped('coherence', {
  'any, any': coherenceValue,
  'any, any, Object | undefined': coherenceValue,
}) as typeof coherenceValue;

function coherenceValue(
  inputX: SampleInput,
  inputY: SampleInput,
  opts?: CsdOptions
): { frequencies: number[]; coherence: number[] } {
  const x = samples('coherence', inputX);
  const y = samples('coherence', inputY);
  const pxy = crossPower(x, y, opts);
  const pxx = crossPower(x, x, opts);
  const pyy = crossPower(y, y, opts);

  const coh = pxy.re.map((r, k) => {
    const num = r * r + pxy.im[k] * pxy.im[k];
    const den = pxx.re[k] * pyy.re[k]; // auto-spectra are real (im ~ 0 up to fp noise)
    if (den <= 0) return 0;
    return Math.min(1, num / den);
  });

  return { frequencies: pxy.frequencies, coherence: coh };
}

// =============================================================================
// Short-time Fourier transform + inverse (overlap-add, COLA-normalized)
// =============================================================================

/** Boundary extension mode for {@link stft}, matching `scipy.signal.stft`. */
export type StftBoundary = 'zeros' | 'even' | 'odd' | 'constant' | null;

/** Scaling mode for {@link stft} / {@link istft}. */
export type StftScaling = 'none' | 'spectrum' | 'psd';

/** Options for {@link stft} / {@link istft}: `window` and `noverlap` must match between the two calls. */
export interface StftOptions {
  /**
   * Frame length. For `stft` the default is 256 clamped to the signal length, as
   * `scipy.signal.stft` clamps `nperseg`; an explicit value longer than the signal throws
   * `RangeError` unless `boundary` extension is requested. For `istft` the default is the
   * number of bins in a frame of the input, so `istft(stft(x))` needs no options.
   */
  nperseg?: number;
  /** Samples of overlap between frames (default `floor(nperseg/2)`). */
  noverlap?: number;
  /** Window name (default `'hann'`) or custom window vector of length `nperseg`. */
  window?: string | readonly number[];
  /** Use DFT-periodic window (SciPy/MATLAB convention) when `true`; default `false` (symmetric). */
  periodic?: boolean;
  /** FFT length per frame (`>= nperseg`, default `nperseg`). */
  nfft?: number;
  /** Boundary extension (`'zeros' | 'even' | 'odd' | 'constant' | null`, default `null`). */
  boundary?: StftBoundary;
  /** Zero-pad end of signal so the final sample is covered by a frame (default `false`). */
  padded?: boolean;
  /** Keep only the non-redundant one-sided bins `0..floor(nfft/2)` (default `false`). */
  onesided?: boolean;
  /** Frame scaling: `'none'` (default), `'spectrum'` (`1/sum(win)`), or `'psd'` (`1/sqrt(fs*sum(win^2))`). */
  scaling?: StftScaling;
  /** Sampling frequency in Hz used when `scaling === 'psd'` (default `1`). */
  fs?: number;
}

/**
 * `stft`'s output: one row per frame, and `nfft` (or `floor(nfft/2)+1` when `onesided`) columns
 * per row. Bin `k` of a row is at frequency `k / nfft` (cycles per sample).
 */
export interface StftResult {
  re: number[][];
  im: number[][];
}

function resolveStftWindow(
  fn: string,
  winOpt: string | readonly number[] | undefined,
  nperseg: number,
  periodic: boolean
): number[] {
  if (winOpt === undefined)
    return periodic ? windowFunctionCore(nperseg, 'hann', true) : windowFunction(nperseg, 'hann');
  if (typeof winOpt === 'string') {
    return periodic ? windowFunctionCore(nperseg, winOpt, true) : windowFunction(nperseg, winOpt);
  }
  if (Array.isArray(winOpt) || (ArrayBuffer.isView(winOpt) && !(winOpt instanceof DataView))) {
    const arr = Array.from(winOpt as ArrayLike<number>);
    if (arr.length !== nperseg) {
      throw new RangeError(
        `${fn}: custom window length (${arr.length}) must equal nperseg (${nperseg})`
      );
    }
    return arr;
  }
  throw new TypeError(`${fn}: window must be a string or numeric array`);
}

function computeStftScale(win: readonly number[], scaling: StftScaling, fs: number): number {
  if (scaling === 'none') return 1;
  if (scaling === 'spectrum') {
    let s = 0;
    for (let i = 0; i < win.length; i++) s += win[i];
    if (s === 0) throw new RangeError('stft: window sum is zero; cannot apply spectrum scaling');
    return 1 / s;
  }
  let sq = 0;
  for (let i = 0; i < win.length; i++) sq += win[i] * win[i];
  if (!(sq > 0) || !(fs > 0)) {
    throw new RangeError('stft: positive fs and nonzero window energy required for psd scaling');
  }
  return 1 / Math.sqrt(fs * sq);
}

function extendBoundary(x: readonly number[], pad: number, boundary: StftBoundary): number[] {
  if (boundary === null || pad <= 0) return Array.from(x);
  const n = x.length;
  const out = new Array<number>(n + 2 * pad);
  const clampIdx = (idx: number): number => Math.max(0, Math.min(n - 1, idx));
  for (let i = 0; i < pad; i++) {
    const k = pad - i;
    if (boundary === 'zeros') out[i] = 0;
    else if (boundary === 'constant') out[i] = x[0];
    else if (boundary === 'even') out[i] = x[clampIdx(k)];
    else if (boundary === 'odd') out[i] = 2 * x[0] - x[clampIdx(k)];
    else throw new RangeError(`stft: unknown boundary mode '${String(boundary)}'`);
  }
  for (let i = 0; i < n; i++) out[pad + i] = x[i];
  for (let i = 0; i < pad; i++) {
    const k = i + 1;
    if (boundary === 'zeros') out[pad + n + i] = 0;
    else if (boundary === 'constant') out[pad + n + i] = x[n - 1];
    else if (boundary === 'even') out[pad + n + i] = x[clampIdx(n - 1 - k)];
    else out[pad + n + i] = 2 * x[n - 1] - x[clampIdx(n - 1 - k)];
  }
  return out;
}

/**
 * Short-time Fourier transform: windowed, overlapping frames, each transformed independently
 * with an exact `nfft`-point DFT (radix-2 for powers of two, Bluestein chirp-z otherwise) —
 * `scipy.signal.stft`. An empty signal returns no frames.
 *
 * @param x - Input signal
 * @param opts - `{ nperseg?, noverlap?, window?, periodic?, nfft?, boundary?, padded?, onesided?, scaling?, fs? }`
 * @returns `{ re, im }`, each `number[frame][bin]`
 */
export const stft = /* @__PURE__ */ mathTyped('stft', {
  any: stftValue,
  'any, Object | undefined': stftValue,
}) as typeof stftValue;

function stftValue(inputX: SampleInput, opts?: StftOptions): StftResult {
  const x = samples('stft', inputX);
  if (x.length === 0) return { re: [], im: [] };
  const boundary = opts?.boundary ?? null;
  const nperseg = opts?.nperseg ?? Math.min(256, x.length);
  if (opts?.nperseg !== undefined && boundary === null && nperseg > x.length) {
    throw new RangeError(`stft: nperseg (${nperseg}) exceeds the signal length (${x.length})`);
  }
  if (!Number.isInteger(nperseg) || nperseg < 1) {
    throw new RangeError(`stft: nperseg must be at least 1 (got ${nperseg})`);
  }
  const noverlap = opts?.noverlap ?? Math.floor(nperseg / 2);
  const step = nperseg - noverlap;
  if (step <= 0) throw new Error('stft: noverlap must be less than nperseg');

  const nfft = opts?.nfft ?? nperseg;
  if (!Number.isInteger(nfft) || nfft < nperseg) {
    throw new RangeError(`stft: nfft (${nfft}) must be an integer >= nperseg (${nperseg})`);
  }
  const periodic = opts?.periodic ?? false;
  const onesided = opts?.onesided ?? false;
  const scaling: StftScaling = opts?.scaling ?? 'none';
  const fs = opts?.fs ?? 1;

  const win = resolveStftWindow('stft', opts?.window, nperseg, periodic);
  const scale = computeStftScale(win, scaling, fs);

  let ext = extendBoundary(x, Math.floor(nperseg / 2), boundary);
  if (opts?.padded) {
    const rem = ext.length >= nperseg ? (ext.length - nperseg) % step : nperseg - ext.length;
    const extra = ext.length < nperseg ? rem : rem === 0 ? 0 : step - rem;
    for (let i = 0; i < extra; i++) ext.push(0);
  }

  const outBins = onesided ? Math.floor(nfft / 2) + 1 : nfft;
  const re: number[][] = [];
  const im: number[][] = [];
  const frameRe = new Float64Array(nfft);
  const frameIm = new Float64Array(nfft);

  for (let start = 0; start + nperseg <= ext.length; start += step) {
    frameRe.fill(0);
    for (let i = 0; i < nperseg; i++) frameRe[i] = ext[start + i] * win[i];
    const spectrum = fftExactFloat64(frameRe, frameIm, false);
    const rRow = new Array<number>(outBins);
    const iRow = new Array<number>(outBins);
    for (let k = 0; k < outBins; k++) {
      rRow[k] = spectrum.real[k] * scale;
      iRow[k] = spectrum.imag[k] * scale;
    }
    re.push(rRow);
    im.push(iRow);
  }

  return { re, im };
}

/**
 * Inverse short-time Fourier transform via overlap-add: each frame is inverse-transformed
 * back to `nperseg` samples (exact `nfft`-point inverse DFT), re-windowed, and
 * accumulated with COLA normalization — `scipy.signal.istft`.
 *
 * @param S - `{ re, im }` as returned by {@link stft}
 * @param opts - `{ nperseg?, noverlap?, window?, periodic?, nfft?, boundary?, onesided?, scaling?, fs? }`
 * @returns Reconstructed signal
 */
export function istft(
  S: { re: NativeMatrixInput<number[][]>; im: NativeMatrixInput<number[][]> },
  opts?: StftOptions
): number[] {
  const re = nativeMatrixRows(S.re);
  const im = nativeMatrixRows(S.im);
  if (re.length !== im.length)
    throw new RangeError('istft: real and imaginary frame counts must match');
  const width = re.length > 0 ? re[0].length : 0;
  const onesided = opts?.onesided ?? false;
  const nperseg =
    opts?.nperseg ?? (width > 0 ? (onesided ? Math.max(1, 2 * (width - 1)) : width) : 256);
  const nfft = opts?.nfft ?? nperseg;
  const expectedWidth = onesided ? Math.floor(nfft / 2) + 1 : nfft;
  if (re.length > 0 && width !== expectedWidth) {
    throw new RangeError(
      `istft: a frame of the input has ${width} bins but expected ${expectedWidth}; the frame length must equal the bin count`
    );
  }
  const noverlap = opts?.noverlap ?? Math.floor(nperseg / 2);
  const step = nperseg - noverlap;
  if (step <= 0) throw new Error('istft: noverlap must be less than nperseg');

  const periodic = opts?.periodic ?? false;
  const scaling: StftScaling = opts?.scaling ?? 'none';
  const fs = opts?.fs ?? 1;
  const win = resolveStftWindow('istft', opts?.window, nperseg, periodic);
  const invScale = 1 / computeStftScale(win, scaling, fs);
  const nFrames = re.length;
  const outLength = nFrames > 0 ? (nFrames - 1) * step + nperseg : 0;

  const output = new Array<number>(outLength).fill(0);
  const normalizer = new Array<number>(outLength).fill(0);
  const fullRe = new Float64Array(nfft);
  const fullIm = new Float64Array(nfft);

  for (let f = 0; f < nFrames; f++) {
    if (re[f].length !== width || im[f].length !== width)
      throw new RangeError('istft: all real and imaginary frames must have the same width');
    if (onesided) {
      for (let k = 0; k < width; k++) {
        fullRe[k] = re[f][k] * invScale;
        fullIm[k] = im[f][k] * invScale;
      }
      for (let k = width; k < nfft; k++) {
        fullRe[k] = fullRe[nfft - k];
        fullIm[k] = -fullIm[nfft - k];
      }
    } else {
      for (let k = 0; k < nfft; k++) {
        fullRe[k] = re[f][k] * invScale;
        fullIm[k] = im[f][k] * invScale;
      }
    }
    const frame = fftExactFloat64(fullRe, fullIm, true).real;
    const start = f * step;
    for (let i = 0; i < nperseg; i++) {
      output[start + i] += frame[i] * win[i];
      normalizer[start + i] += win[i] * win[i];
    }
  }

  for (let i = 0; i < outLength; i++) {
    if (normalizer[i] > 1e-12) output[i] /= normalizer[i];
  }

  if (opts?.boundary !== undefined && opts.boundary !== null) {
    const pad = Math.floor(nperseg / 2);
    if (outLength > 2 * pad) {
      return output.slice(pad, outLength - pad);
    }
  }

  return output;
}
