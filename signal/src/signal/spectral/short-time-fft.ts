/**
 * Parametrized short-time Fourier transform with dual windows — `scipy.signal.ShortTimeFFT` and
 * `scipy.signal.closest_STFT_dual_window`.
 *
 * @packageDocumentation
 */
import { Complex } from '@danielsimonjr/mathts-core';
import { unwrapComplexND } from '../fft-axis-core.js';
import { fftExactFloat64 } from '../transforms/fft-core-f64.js';
import { getWindow, type WindowSpec } from '../windows-waveforms/windows.js';
import { detrendInPlace } from './averaged-spectrum.js';
import { checkOptions, integerInRange, oneOf, positiveNumber } from './spectral-options.js';

/** Real and imaginary part of a sequence. */
interface Split {
  re: Float64Array;
  im: Float64Array;
}

/** Relative resolution of a decimal double, `np.finfo(float).resolution`. */
const RESOLUTION = 1e-15;

function readVector(fn: string, name: string, x: unknown): Split {
  const { shape, re, im } = unwrapComplexND(fn, x);
  if (shape.length !== 1 || shape[0] === 0) {
    throw new RangeError(`${fn}: ${name} must be a non-empty vector`);
  }
  if (!re.every(Number.isFinite) || !im.every(Number.isFinite)) {
    throw new RangeError(`${fn}: ${name} must have finite entries`);
  }
  return { re, im };
}

const isReal = (v: Split): boolean => v.im.every((e) => e === 0);

/** Numbers for a real sequence, `Complex` values for any other one. */
function output(v: Split): number[] | Complex[] {
  return isReal(v) ? Array.from(v.re) : Array.from(v.re, (r, i) => new Complex(r, v.im[i]));
}

/** `v[k] + sum v[k + j hop]` over all shifts by a multiple of `hop` that stay inside `v`. */
function sumOfShifts(v: Float64Array, hop: number): Float64Array {
  const sums = new Float64Array(hop);
  v.forEach((e, k) => (sums[k % hop] += e));
  return v.map((_, k) => sums[k % hop]);
}

/** Canonical dual window `w / sum |shifted w|²`, or `undefined` when the STFT has no inverse. */
function canonicalDual(win: Split, hop: number): Split | undefined {
  if (hop > win.re.length) return undefined;
  const total = sumOfShifts(
    win.re.map((r, i) => r * r + win.im[i] * win.im[i]),
    hop
  );
  const floor = RESOLUTION * total.reduce((m, v) => Math.max(m, v), 0);
  if (!total.every((v) => v >= floor && v > 0)) return undefined;
  return { re: win.re.map((v, i) => v / total[i]), im: win.im.map((v, i) => v / total[i]) };
}

/** Result of {@link closestStftDualWindow}. */
export interface ClosestDualWindowResult {
  /** Dual window of `win` that is closest to `alpha` times the desired one. */
  dual: number[] | Complex[];
  /** Scale of the desired dual window: 1 for `scaled: false`. */
  alpha: number | Complex;
}

/**
 * Dual window of an STFT window that is closest to a desired one — SciPy
 * `closest_STFT_dual_window`: it minimizes `|dual - alpha desired|²` over all windows that invert
 * the STFT of `win` and `hop`.
 *
 * @param win - Real or complex window
 * @param hop - Hop between two windows, `1 <= hop <= win.length`
 * @param desiredDual - Desired dual window of the same length (default: all ones)
 * @param opts - `scaled: false` fixes `alpha` at 1 (default `true`)
 * @returns `{ dual, alpha }`
 * @throws RangeError when the STFT has no inverse or the scale is not defined
 */
export function closestStftDualWindow(
  win: unknown,
  hop: number,
  desiredDual?: unknown,
  opts?: { scaled?: boolean }
): ClosestDualWindowResult {
  const fn = 'closestStftDualWindow';
  const { scaled = true } = checkOptions(fn, opts, ['scaled']);
  const w = readVector(fn, 'win', win);
  const n = w.re.length;
  const desired =
    desiredDual === undefined
      ? { re: new Float64Array(n).fill(1), im: new Float64Array(n) }
      : readVector(fn, 'desiredDual', desiredDual);
  if (desired.re.length !== n) {
    throw new RangeError(`${fn}: win and desiredDual must have the same length`);
  }
  integerInRange(fn, 'hop', hop, 1, n);
  const wd = canonicalDual(w, hop);
  if (wd === undefined) throw new RangeError(`${fn}: the STFT of win and hop has no inverse`);
  // q = dual * sum of shifts of conj(win) desired: the part of `desired` that the dual explains.
  const sRe = sumOfShifts(
    w.re.map((r, i) => r * desired.re[i] + w.im[i] * desired.im[i]),
    hop
  );
  const sIm = sumOfShifts(
    w.re.map((r, i) => r * desired.im[i] - w.im[i] * desired.re[i]),
    hop
  );
  const q: Split = {
    re: wd.re.map((r, i) => r * sRe[i] - wd.im[i] * sIm[i]),
    im: wd.re.map((r, i) => r * sIm[i] + wd.im[i] * sRe[i]),
  };
  let aRe = 1;
  let aIm = 0;
  if (scaled) {
    let numRe = 0;
    let numIm = 0;
    let denominator = 0;
    for (let i = 0; i < n; i++) {
      numRe += q.re[i] * wd.re[i] + q.im[i] * wd.im[i];
      numIm += q.re[i] * wd.im[i] - q.im[i] * wd.re[i];
      denominator += q.re[i] * q.re[i] + q.im[i] * q.im[i];
    }
    if (!(Math.hypot(numRe, numIm) > 0 && denominator > RESOLUTION)) {
      throw new RangeError(`${fn}: the scale factor is not defined; use { scaled: false }`);
    }
    aRe = numRe / denominator;
    aIm = numIm / denominator;
  }
  const dRe = desired.re.map((v, i) => v - q.re[i]);
  const dIm = desired.im.map((v, i) => v - q.im[i]);
  const dual: Split = {
    re: wd.re.map((v, i) => v + aRe * dRe[i] - aIm * dIm[i]),
    im: wd.im.map((v, i) => v + aRe * dIm[i] + aIm * dRe[i]),
  };
  return { dual: output(dual), alpha: aIm === 0 ? aRe : new Complex(aRe, aIm) };
}

/** Frequencies of a {@link ShortTimeFFT}. */
export type FftMode = 'twosided' | 'centered' | 'onesided' | 'onesided2X';

/** Scaling of the window of a {@link ShortTimeFFT}. */
export type ShortTimeScaling = 'magnitude' | 'psd' | 'unitary';

/** Options of the {@link ShortTimeFFT} constructor. */
export interface ShortTimeFFTOptions {
  /**
   * `'onesided'` (default): bins `0 .. floor(mfft / 2)`; `'onesided2X'`: the same with the
   * factor that accounts for the negative bins; `'twosided'`: all bins in DFT order;
   * `'centered'`: all bins with ascending frequency.
   */
  fftMode?: FftMode;
  /** DFT length (default: the window length). */
  mfft?: number;
  /** Dual window (default: the canonical one). */
  dualWin?: unknown;
  /** Scale the window so that the transform is a `'magnitude'` or a `'psd'` spectrum. */
  scaleTo?: 'magnitude' | 'psd';
  /** Phase reference in samples from the window center (default 0), or `null` for none. */
  phaseShift?: number | null;
}

/** Options of {@link ShortTimeFFT.stft} and {@link ShortTimeFFT.spectrogram}. */
export interface StftRangeOptions {
  /** First slice (default `pMin`). */
  p0?: number;
  /** End of the slices, not included (default `pMax(n)`). */
  p1?: number;
  /** Index of the first sample of `x` (default 0). */
  kOffset?: number;
  /** Values outside the signal (default `'zeros'`). */
  padding?: 'zeros' | 'edge' | 'even' | 'odd';
  /** Trend removed from each windowed part before the transform (default: none). */
  detrend?: 'constant' | 'linear' | false;
}

const MODES = ['twosided', 'centered', 'onesided', 'onesided2X'] as const;
const OPTION_KEYS = ['fftMode', 'mfft', 'dualWin', 'scaleTo', 'phaseShift'] as const;
const mod = (a: number, n: number): number => ((a % n) + n) % n;

/** Signal value outside its range, for `np.pad` modes `reflect` (even or odd) and `edge`. */
function padded(x: Float64Array, k: number, padding: 'zeros' | 'edge' | 'even' | 'odd'): number {
  const n = x.length;
  if (k >= 0 && k < n) return x[k];
  if (padding === 'zeros') return 0;
  if (padding === 'edge' || n === 1) return k < 0 ? x[0] : x[n - 1];
  const block = Math.floor(k / (n - 1));
  const m = k - block * (n - 1);
  const even = block % 2 === 0;
  if (padding === 'even') return even ? x[m] : x[n - 1 - m];
  const [first, last] = [x[0], x[n - 1]];
  return even
    ? x[m] + block * (last - first)
    : (block + 1) * last - (block - 1) * first - x[n - 1 - m];
}

/**
 * Short-time Fourier transform with a fixed window, hop and DFT length, its inverse, and the
 * matching time and frequency axes — `scipy.signal.ShortTimeFFT`.
 *
 * Slice `p` is centred on sample `p * hop`. The transform is indexed `[frequency][slice]`, as in
 * SciPy; the functions `stft` and `istft` of this package use `[frame][bin]`.
 *
 * @example
 * const sft = ShortTimeFFT.fromWindow('hann', 1000, 256, 192);
 * const S = sft.stft(x);
 * const back = sft.istft(S, 0, x.length);
 */
export class ShortTimeFFT {
  /** Hop between two slices in samples. */
  readonly hop: number;
  /** Sample rate. */
  readonly fs: number;
  /** Frequencies of the transform. */
  readonly fftMode: FftMode;
  /** DFT length. */
  readonly mfft: number;
  /** Phase reference in samples from the window center, or `null`. */
  readonly phaseShift: number | null;
  #win: Split;
  #dual: Split | undefined;
  #scaling: ShortTimeScaling | null = null;

  /**
   * Transform with a given window and hop.
   *
   * @param win - Real or complex window
   * @param hop - Hop between two slices in samples
   * @param fs - Sample rate
   * @param opts - {@link ShortTimeFFTOptions}
   */
  constructor(win: unknown, hop: number, fs: number, opts?: ShortTimeFFTOptions) {
    const fn = 'ShortTimeFFT';
    const o = checkOptions(fn, opts, OPTION_KEYS);
    this.#win = readVector(fn, 'win', win);
    this.hop = integerInRange(fn, 'hop', hop, 1);
    this.fs = positiveNumber(fn, 'fs', fs);
    this.mfft = integerInRange(fn, 'mfft', o.mfft ?? this.mNum, this.mNum);
    if (o.dualWin !== undefined) {
      this.#dual = readVector(fn, 'dualWin', o.dualWin);
      if (this.#dual.re.length !== this.mNum) {
        throw new RangeError(`${fn}: dualWin must have the length of win`);
      }
    }
    if (o.scaleTo !== undefined) this.scaleTo(o.scaleTo);
    this.fftMode = oneOf(fn, 'fftMode', o.fftMode ?? 'onesided', MODES);
    if (this.onesidedFft && !isReal(this.#win)) {
      throw new RangeError(`${fn}: fftMode '${this.fftMode}' needs a real window`);
    }
    if (this.fftMode === 'onesided2X' && this.#scaling === null) {
      throw new RangeError(`${fn}: fftMode 'onesided2X' needs scaleTo 'psd' or 'magnitude'`);
    }
    this.phaseShift =
      o.phaseShift === null
        ? null
        : integerInRange(fn, 'phaseShift', o.phaseShift ?? 0, 1 - this.mfft, this.mfft - 1);
  }

  /**
   * Transform whose window is the canonical dual of `dualWin` — SciPy `from_dual`.
   *
   * @param dualWin - Dual window
   * @param hop - Hop between two slices in samples
   * @param fs - Sample rate
   * @param opts - {@link ShortTimeFFTOptions} without `dualWin`
   */
  static fromDual(
    dualWin: unknown,
    hop: number,
    fs: number,
    opts?: Omit<ShortTimeFFTOptions, 'dualWin'>
  ): ShortTimeFFT {
    const dual = readVector('ShortTimeFFT.fromDual', 'dualWin', dualWin);
    const win = canonicalDual(dual, integerInRange('ShortTimeFFT.fromDual', 'hop', hop, 1));
    if (win === undefined) {
      throw new RangeError('ShortTimeFFT.fromDual: the STFT of dualWin and hop has no inverse');
    }
    return new ShortTimeFFT(output(win), hop, fs, { ...opts, dualWin: output(dual) });
  }

  /**
   * Transform with a named window — SciPy `from_window`.
   *
   * @param window - Window name or tuple, such as `['gaussian', 8]`
   * @param fs - Sample rate
   * @param nperseg - Window length
   * @param noverlap - Samples that two slices share; the hop is `nperseg - noverlap`
   * @param opts - {@link ShortTimeFFTOptions}, and `symmetricWin` for the symmetric window form
   *   (default: the periodic form)
   */
  static fromWindow(
    window: WindowSpec,
    fs: number,
    nperseg: number,
    noverlap: number,
    opts?: Omit<ShortTimeFFTOptions, 'dualWin'> & { symmetricWin?: boolean }
  ): ShortTimeFFT {
    const fn = 'ShortTimeFFT.fromWindow';
    integerInRange(fn, 'nperseg', nperseg, 1);
    integerInRange(fn, 'noverlap', noverlap, 0, nperseg - 1);
    const { symmetricWin = false, ...rest } = opts ?? {};
    const win = getWindow(window, nperseg, { sym: symmetricWin });
    return new ShortTimeFFT(win, nperseg - noverlap, fs, rest);
  }

  /**
   * Transform whose window equals its dual up to a constant — SciPy `from_win_equals_dual`: the
   * window closest to `desiredWin` with that property.
   *
   * @param desiredWin - Desired window
   * @param hop - Hop between two slices in samples
   * @param fs - Sample rate
   * @param opts - {@link ShortTimeFFTOptions} without `dualWin`; `scaleTo: 'unitary'` makes the
   *   two-sided transform an isometry
   */
  static fromWinEqualsDual(
    desiredWin: unknown,
    hop: number,
    fs: number,
    opts?: Omit<ShortTimeFFTOptions, 'dualWin' | 'scaleTo'> & { scaleTo?: ShortTimeScaling }
  ): ShortTimeFFT {
    const fn = 'ShortTimeFFT.fromWinEqualsDual';
    const { scaleTo, ...rest } = checkOptions(fn, opts, [
      'fftMode',
      'mfft',
      'scaleTo',
      'phaseShift',
    ]);
    const desired = readVector(fn, 'desiredWin', desiredWin);
    const n = desired.re.length;
    integerInRange(fn, 'hop', hop, 1, n);
    if (scaleTo !== undefined) oneOf(fn, 'scaleTo', scaleTo, ['magnitude', 'psd', 'unitary']);
    const energy = sumOfShifts(
      desired.re.map((r, i) => r * r + desired.im[i] * desired.im[i]),
      hop
    ).map(Math.sqrt);
    const top = desired.re.reduce((m, v, i) => Math.max(m, Math.hypot(v, desired.im[i])), 0);
    if (!energy.every((v) => v > RESOLUTION * top)) {
      throw new RangeError(`${fn}: desiredWin has no dual window for hop ${hop}`);
    }
    const factor = scaleTo === 'unitary' ? Math.sqrt(rest.mfft ?? n) : 1;
    const scaled = (gain: number): number[] | Complex[] =>
      output({
        re: desired.re.map((v, i) => (v / energy[i]) * gain),
        im: desired.im.map((v, i) => (v / energy[i]) * gain),
      });
    const sft = new ShortTimeFFT(scaled(1 / factor), hop, fs, {
      ...rest,
      dualWin: scaled(factor),
      ...(scaleTo === undefined || scaleTo === 'unitary' ? {} : { scaleTo }),
    });
    if (scaleTo === 'unitary') sft.#scaling = 'unitary';
    return sft;
  }

  /** Window, with the scaling applied. */
  get win(): number[] | Complex[] {
    return output(this.#win);
  }

  /** Dual window for the inverse transform. It throws when the transform has no inverse. */
  get dualWin(): number[] | Complex[] {
    return output(this.#dualSplit());
  }

  #dualSplit(): Split {
    this.#dual ??= canonicalDual(this.#win, this.hop);
    if (this.#dual === undefined) {
      throw new RangeError('ShortTimeFFT: the transform has no inverse for this window and hop');
    }
    return this.#dual;
  }

  /** Whether the transform has an inverse. */
  get invertible(): boolean {
    this.#dual ??= canonicalDual(this.#win, this.hop);
    return this.#dual !== undefined;
  }

  /** Scaling of the window, or `null`. */
  get scaling(): ShortTimeScaling | null {
    return this.#scaling;
  }

  /** Scale the window (and its dual) to a `'magnitude'` or a `'psd'` spectrum. */
  scaleTo(scaling: 'magnitude' | 'psd'): void {
    oneOf('ShortTimeFFT.scaleTo', 'scaling', scaling, ['magnitude', 'psd']);
    if (this.#scaling === scaling) return;
    const factor = scaling === 'psd' ? this.facPsd : this.facMagnitude;
    if (!Number.isFinite(factor)) {
      throw new RangeError(`ShortTimeFFT.scaleTo: the window has no ${scaling} scaling`);
    }
    const times = (v: Split, gain: number): Split => ({
      re: v.re.map((e) => e * gain),
      im: v.im.map((e) => e * gain),
    });
    this.#win = times(this.#win, factor);
    if (this.#dual !== undefined) this.#dual = times(this.#dual, 1 / factor);
    this.#scaling = scaling;
  }

  /** Factor that turns the transform into a magnitude spectrum: `1 / |sum win|`. */
  get facMagnitude(): number {
    if (this.#scaling === 'magnitude') return 1;
    const sum = (v: Float64Array): number => v.reduce((s, e) => s + e, 0);
    return 1 / Math.hypot(sum(this.#win.re), sum(this.#win.im));
  }

  /** Factor that turns the transform into a power spectral density: `1 / sqrt(fs sum |win|²)`. */
  get facPsd(): number {
    if (this.#scaling === 'psd') return 1;
    const { re, im } = this.#win;
    return 1 / Math.sqrt(re.reduce((s, r, i) => s + r * r + im[i] * im[i], 0) * this.fs);
  }

  /** Window length. */
  get mNum(): number {
    return this.#win.re.length;
  }

  /** Index of the window center. */
  get mNumMid(): number {
    return Math.floor(this.mNum / 2);
  }

  /** Sampling interval `1 / fs`. */
  get T(): number {
    return 1 / this.fs;
  }

  /** Time between two slices. */
  get deltaT(): number {
    return this.T * this.hop;
  }

  /** Distance between two frequency bins. */
  get deltaF(): number {
    return 1 / (this.mfft * this.T);
  }

  /** Whether the transform has only non-negative frequencies. */
  get onesidedFft(): boolean {
    return this.fftMode === 'onesided' || this.fftMode === 'onesided2X';
  }

  /** Number of frequency bins. */
  get fPts(): number {
    return this.onesidedFft ? Math.floor(this.mfft / 2) + 1 : this.mfft;
  }

  /** Frequency of each row of the transform. */
  get f(): number[] {
    const { mfft } = this;
    if (this.onesidedFft) return Array.from({ length: this.fPts }, (_, k) => k * this.deltaF);
    const first = -Math.floor(mfft / 2);
    if (this.fftMode === 'centered') {
      return Array.from({ length: mfft }, (_, k) => (first + k) * this.deltaF);
    }
    const positive = Math.ceil(mfft / 2);
    return Array.from({ length: mfft }, (_, k) => (k < positive ? k : k - mfft) * this.deltaF);
  }

  /** Whether the window is 0 from sample `from` on (`from < 0` counts from the end). */
  #zeroFrom(from: number): boolean {
    const { re, im } = this.#win;
    const start = Math.max(0, from);
    return re.subarray(start).every((v) => v === 0) && im.subarray(start).every((v) => v === 0);
  }

  #zeroBefore(to: number): boolean {
    const { re, im } = this.#win;
    return (
      re.subarray(0, Math.max(0, to)).every((v) => v === 0) &&
      im.subarray(0, Math.max(0, to)).every((v) => v === 0)
    );
  }

  /** First slice whose window touches a sample `k >= 0`. */
  get pMin(): number {
    let p = 0;
    let k = -this.mNumMid;
    // Slice p - 1 starts at k - hop. SciPy drops it when its window has no sample >= 0, or when
    // the last `hop - k` window samples are 0; the same rule keeps the slices of both equal.
    while (k - this.hop + this.mNum > 0 && !this.#zeroFrom(this.mNum + k - this.hop)) {
      k -= this.hop;
      p--;
    }
    return p;
  }

  /** First sample of slice {@link pMin}. */
  get kMin(): number {
    return this.pMin * this.hop - this.mNumMid;
  }

  #checkLength(n: number): void {
    integerInRange('ShortTimeFFT', 'n', n, this.mNum - this.mNumMid);
  }

  /** End of the slices, not included, for a signal of `n` samples. */
  pMax(n: number): number {
    this.#checkLength(n);
    let p = Math.floor(n / this.hop);
    let k = p * this.hop - this.mNumMid;
    while (k + this.hop < n && !this.#zeroBefore(n - k - this.hop)) {
      k += this.hop;
      p++;
    }
    return p + 1;
  }

  /** End of the samples that the last slice touches, for a signal of `n` samples. */
  kMax(n: number): number {
    return (this.pMax(n) - 1) * this.hop - this.mNumMid + this.mNum;
  }

  /** Number of slices for a signal of `n` samples. */
  pNum(n: number): number {
    return this.pMax(n) - this.pMin;
  }

  /** Check a range of slices and fill in its defaults. */
  pRange(n: number, p0?: number, p1?: number): [number, number] {
    const max = this.pMax(n);
    const from = p0 ?? this.pMin;
    const to = p1 ?? max;
    if (
      !(Number.isInteger(from) && Number.isInteger(to)) ||
      !(this.pMin <= from && from < to && to <= max)
    ) {
      throw new RangeError(
        `ShortTimeFFT: slices [${from}, ${to}) must be a range inside [${this.pMin}, ${max})`
      );
    }
    return [from, to];
  }

  /**
   * End of the border effects at the start of a signal: `[k, p]` is the first sample and the
   * first slice that no window which sticks out to the left touches.
   */
  get lowerBorderEnd(): [number, number] {
    const { re, im } = this.#win;
    const first = re.findIndex((v, i) => v !== 0 || im[i] !== 0);
    let k = -this.mNumMid + Math.max(0, first);
    for (let q = 0; k <= this.hop; q++, k += this.hop) {
      if (k + this.hop >= 0) return [k + this.mNum, q + 1];
    }
    return [0, Math.max(this.pMin, 0)];
  }

  /**
   * Start of the border effects at the end of a signal of `n` samples: `[k, p]` is the first
   * sample and the first slice that a window which sticks out to the right touches.
   */
  upperBorderBegin(n: number): [number, number] {
    this.#checkLength(n);
    const tail = this.mNum - this.mNumMid;
    let q = Math.floor(n / this.hop) + 1;
    const last = Math.max(Math.floor((n - this.mNum) / this.hop) - 1, -1);
    for (; q > last; q--) {
      const k = q * this.hop + tail;
      if (k <= n || this.#zeroFrom(this.mNum + n - k)) break;
    }
    return [(q + 1) * this.hop - this.mNumMid, q + 1];
  }

  /** Time of each slice of the transform of `n` samples. */
  t(n: number, p0?: number, p1?: number, kOffset = 0): number[] {
    const [from, to] = this.pRange(n, p0, p1);
    return Array.from({ length: to - from }, (_, i) => (from + i) * this.deltaT + kOffset * this.T);
  }

  /** Multiple of the hop next to sample `k`: at or below it, or at or above it. */
  nearestKP(k: number, left = true): number {
    return (left ? Math.floor(k / this.hop) : Math.ceil(k / this.hop)) * this.hop;
  }

  /**
   * Limits of the transform of `n` samples for an image plot.
   *
   * @param n - Signal length
   * @param axesSeq - `'tf'` (default) gives `[t0, t1, f0, f1]`, `'ft'` `[f0, f1, t0, t1]`
   * @param centerBins - Move the limits by half a bin, so that a bin is centred on its value
   */
  extent(
    n: number,
    axesSeq: 'tf' | 'ft' = 'tf',
    centerBins = false
  ): [number, number, number, number] {
    oneOf('ShortTimeFFT.extent', 'axesSeq', axesSeq, ['tf', 'ft']);
    if (this.fftMode === 'twosided') {
      throw new RangeError("ShortTimeFFT.extent: fftMode 'twosided' has no ascending frequencies");
    }
    const q0 = this.onesidedFft ? 0 : -Math.floor(this.mfft / 2);
    const shift = centerBins ? 0.5 : 0;
    const time: [number, number] = [
      this.deltaT * (this.pMin - shift),
      this.deltaT * (this.pMax(n) - shift),
    ];
    const frequency: [number, number] = [
      this.deltaF * (q0 - shift),
      this.deltaF * (q0 + this.fPts - shift),
    ];
    return axesSeq === 'tf' ? [...time, ...frequency] : [...frequency, ...time];
  }

  /** Samples that the phase reference moves the window to the left. */
  get #roll(): number {
    return this.phaseShift === null ? 0 : mod(this.phaseShift + this.mNumMid, this.mNum);
  }

  /** Factor of the bins that `'onesided2X'` counts twice. */
  get #twice(): number {
    return this.#scaling === 'psd' ? Math.SQRT2 : 2;
  }

  /**
   * Short-time Fourier transform.
   *
   * @param x - Signal with at least `ceil(mNum / 2)` samples; complex for a two-sided mode only
   * @param opts - {@link StftRangeOptions}
   * @returns `S[q][p]` for frequency `q` and slice `p0 + p`
   */
  stft(x: unknown, opts?: StftRangeOptions): Complex[][] {
    const slices = this.#slices(x, opts);
    return Array.from({ length: this.fPts }, (_, q) =>
      slices.map((s) => new Complex(s.re[q], s.im[q]))
    );
  }

  /**
   * Spectrogram: the squared magnitude of the STFT, or the cross-spectrogram `Sx · conj(Sy)`.
   *
   * @param x - Signal
   * @param opts - {@link StftRangeOptions}
   * @param y - Second signal of a cross-spectrogram
   */
  spectrogram(x: unknown, opts?: StftRangeOptions): number[][];
  spectrogram(x: unknown, opts: StftRangeOptions | undefined, y: unknown): Complex[][];
  spectrogram(x: unknown, opts?: StftRangeOptions, y?: unknown): number[][] | Complex[][] {
    const X = this.#slices(x, opts);
    const bins = Array.from({ length: this.fPts }, (_, q) => q);
    if (y === undefined) return bins.map((q) => X.map((s) => s.re[q] ** 2 + s.im[q] ** 2));
    const Y = this.#slices(y, opts);
    if (X.length !== Y.length) {
      throw new RangeError('ShortTimeFFT.spectrogram: x and y must have the same length');
    }
    return bins.map((q) =>
      X.map((s, p) => {
        const r = Y[p];
        return new Complex(
          s.re[q] * r.re[q] + s.im[q] * r.im[q],
          s.im[q] * r.re[q] - s.re[q] * r.im[q]
        );
      })
    );
  }

  /** Transform of each slice in the bin order of the mode. */
  #slices(x: unknown, opts: StftRangeOptions | undefined): Split[] {
    const fn = 'ShortTimeFFT.stft';
    const o = checkOptions(fn, opts, ['p0', 'p1', 'kOffset', 'padding', 'detrend']);
    const signal = readVector(fn, 'x', x);
    const real = isReal(signal);
    if (this.onesidedFft && !real) {
      throw new RangeError(`${fn}: fftMode '${this.fftMode}' needs a real signal`);
    }
    const [p0, p1] = this.pRange(signal.re.length, o.p0, o.p1);
    const padding = oneOf(fn, 'padding', o.padding ?? 'zeros', ['zeros', 'edge', 'even', 'odd']);
    const detrend = o.detrend ?? false;
    if (detrend !== false) oneOf(fn, 'detrend', detrend, ['constant', 'linear']);
    const offset = integerInRange(fn, 'kOffset', o.kOffset ?? 0, -Number.MAX_SAFE_INTEGER);
    const { mfft, mNum } = this;
    const { re: wr, im: wi } = this.#win;
    const roll = this.#roll;
    return Array.from({ length: p1 - p0 }, (_, i) => {
      const start = (p0 + i) * this.hop - this.mNumMid + offset;
      const partRe = new Float64Array(mNum);
      const partIm = new Float64Array(mNum);
      for (let m = 0; m < mNum; m++) {
        partRe[m] = padded(signal.re, start + m, padding);
        if (!real) partIm[m] = padded(signal.im, start + m, padding);
      }
      detrendInPlace(partRe, mNum, detrend);
      if (!real) detrendInPlace(partIm, mNum, detrend);
      const re = new Float64Array(mfft);
      const im = new Float64Array(mfft);
      for (let m = 0; m < mNum; m++) {
        const at = mod(m - roll, mfft);
        re[at] = partRe[m] * wr[m] + partIm[m] * wi[m];
        im[at] = partIm[m] * wr[m] - partRe[m] * wi[m];
      }
      const X = fftExactFloat64(re, im, false);
      return this.#order(X.real, X.imag);
    });
  }

  /** Put DFT bins in the order of the mode. */
  #order(re: Float64Array, im: Float64Array): Split {
    const { mfft, fPts } = this;
    const half = this.fftMode === 'centered' ? Math.floor(mfft / 2) : 0;
    const out: Split = { re: new Float64Array(fPts), im: new Float64Array(fPts) };
    for (let q = 0; q < fPts; q++) {
      const at = mod(q - half, mfft);
      const gain = this.fftMode === 'onesided2X' && q > 0 && 2 * q !== mfft ? this.#twice : 1;
      out.re[q] = re[at] * gain;
      out.im[q] = im[at] * gain;
    }
    return out;
  }

  /**
   * Inverse transform.
   *
   * @param S - Transform `S[q][p]` whose first slice is `pMin`, as {@link stft} returns it without
   *   a range
   * @param k0 - First sample of the result (default 0)
   * @param k1 - End of the result, not included (default: the last sample that `S` covers)
   * @returns Samples `k0 .. k1 - 1`: numbers for a one-sided mode, else `Complex` values
   */
  istft(S: readonly (readonly unknown[])[], k0 = 0, k1?: number): number[] | Complex[] {
    const fn = 'ShortTimeFFT.istft';
    const { shape, re: Sr, im: Si } = unwrapComplexND(fn, S);
    if (shape.length !== 2 || shape[0] !== this.fPts) {
      throw new RangeError(`${fn}: S must have ${this.fPts} rows, one per frequency`);
    }
    const slices = shape[1];
    const { mfft, mNum, mNumMid, hop, pMin } = this;
    const shortest = mNum - mNumMid;
    if (slices < this.pNum(shortest)) {
      throw new RangeError(`${fn}: S must have at least ${this.pNum(shortest)} slices`);
    }
    const qMax = slices + pMin;
    const kLast = (qMax - 1) * hop + shortest;
    integerInRange(fn, 'k0', k0, this.kMin, kLast);
    const end = integerInRange(fn, 'k1', k1 ?? kLast, k0 + shortest, kLast);
    const dual = this.#dualSplit();
    const length = end - k0;
    const outRe = new Float64Array(length);
    const outIm = new Float64Array(length);
    const half = this.fftMode === 'centered' ? Math.floor(mfft / 2) : 0;
    const roll = this.#roll;
    for (let p = pMin; p < qMax; p++) {
      const start = p * hop - mNumMid;
      if (start >= end || start + mNum <= k0) continue;
      const re = new Float64Array(mfft);
      const im = new Float64Array(mfft);
      for (let q = 0; q < this.fPts; q++) {
        const at = mod(q - half, mfft);
        const from = q * slices + (p - pMin);
        const alone = q === 0 || 2 * q === mfft;
        const gain = this.fftMode === 'onesided2X' && !alone ? 1 / this.#twice : 1;
        re[at] = Sr[from] * gain;
        im[at] = Si[from] * gain;
        if (!this.onesidedFft) continue;
        // The spectrum of a real signal: DC and Nyquist are real, the rest is Hermitian.
        if (alone) {
          im[at] = 0;
        } else {
          re[mfft - at] = re[at];
          im[mfft - at] = -im[at];
        }
      }
      const y = fftExactFloat64(re, im, true);
      for (let m = 0; m < mNum; m++) {
        const k = start + m - k0;
        if (k < 0 || k >= length) continue;
        const at = mod(m - roll, mfft);
        outRe[k] += y.real[at] * dual.re[m] - y.imag[at] * dual.im[m];
        outIm[k] += y.real[at] * dual.im[m] + y.imag[at] * dual.re[m];
      }
    }
    if (this.onesidedFft) return Array.from(outRe);
    return Array.from(outRe, (v, i) => new Complex(v, outIm[i]));
  }
}
