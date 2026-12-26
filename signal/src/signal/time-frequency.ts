/**
 * Time-frequency and adaptive signal analysis:
 * - Wigner-Ville & Cross Wigner-Ville Distribution (`wvd`, `xwvd`)
 * - Cross-spectrogram (`xspectrogram`)
 * - Unified Kaiser-windowed power spectrum / spectrogram (`pspectrum`)
 * - Griffin-Lim magnitude-to-signal reconstruction (`stftmag2sig`)
 * - Empirical Mode Decomposition (`emd`) & Hilbert-Huang Transform (`hht`)
 * - Variational Mode Decomposition (`vmd`)
 * - Fourier Synchrosqueezed Transform & inverse (`fsst`, `ifsst`)
 * - Local Cosine / Cosine Packet Transform & inverse (`cpt`, `icpt`)
 *
 * Built on {@link fftExactFloat64}, {@link stft}/{@link istft}, {@link kaiserWindow},
 * and {@link realOrthogonal1D}.
 *
 * @packageDocumentation
 */
import { realOrthogonal1D } from './dct-dst.js';
import { unwrapRealND } from './nd-fft-core.js';
import { istft, stft, type StftOptions } from './spectral/spectral-peaks.js';
import { fftExactFloat64 } from './transforms/fft-core-f64.js';
import { kaiserWindow } from './windows-waveforms/windows.js';

/** Compute the length-n discrete analytic signal `z = x + i * H(x)` via `fftExactFloat64`. */
function analyticSignal(x: Float64Array): { re: Float64Array; im: Float64Array } {
  const n = x.length;
  if (n === 0) return { re: new Float64Array(0), im: new Float64Array(0) };
  const spec = fftExactFloat64(x, new Float64Array(n), false);
  const { real, imag } = spec;
  for (let i = 1; i < (n + 1) >> 1; i++) {
    real[i] *= 2;
    imag[i] *= 2;
  }
  for (let i = (n >> 1) + 1; i < n; i++) {
    real[i] = 0;
    imag[i] = 0;
  }
  const z = fftExactFloat64(real, imag, true);
  return { re: z.real, im: z.imag };
}

/** Natural cubic spline interpolation evaluated at integer indices `0..n-1`. */
function cubicSplineEval(xs: number[], ys: number[], n: number): Float64Array {
  const m = xs.length;
  const out = new Float64Array(n);
  if (m === 0) return out;
  if (m === 1) {
    out.fill(ys[0]);
    return out;
  }
  if (m === 2) {
    const slope = (ys[1] - ys[0]) / (xs[1] - xs[0]);
    for (let i = 0; i < n; i++) out[i] = ys[0] + slope * (i - xs[0]);
    return out;
  }

  const h = new Float64Array(m - 1);
  for (let i = 0; i < m - 1; i++) h[i] = xs[i + 1] - xs[i];

  // Solve natural tridiagonal system for second derivatives c[i]
  const alpha = new Float64Array(m);
  for (let i = 1; i < m - 1; i++) {
    alpha[i] = (3 / h[i]) * (ys[i + 1] - ys[i]) - (3 / h[i - 1]) * (ys[i] - ys[i - 1]);
  }
  const l = new Float64Array(m);
  const mu = new Float64Array(m);
  const z = new Float64Array(m);
  l[0] = 1;
  for (let i = 1; i < m - 1; i++) {
    l[i] = 2 * (xs[i + 1] - xs[i - 1]) - h[i - 1] * mu[i - 1];
    mu[i] = h[i] / l[i];
    z[i] = (alpha[i] - h[i - 1] * z[i - 1]) / l[i];
  }
  l[m - 1] = 1;
  const c = new Float64Array(m);
  const b = new Float64Array(m - 1);
  const d = new Float64Array(m - 1);
  for (let j = m - 2; j >= 0; j--) {
    c[j] = z[j] - mu[j] * c[j + 1];
    b[j] = (ys[j + 1] - ys[j]) / h[j] - (h[j] * (c[j + 1] + 2 * c[j])) / 3;
    d[j] = (c[j + 1] - c[j]) / (3 * h[j]);
  }

  let seg = 0;
  for (let i = 0; i < n; i++) {
    while (seg < m - 2 && i > xs[seg + 1]) seg++;
    const dx = i - xs[seg];
    out[i] = ys[seg] + dx * (b[seg] + dx * (c[seg] + dx * d[seg]));
  }
  return out;
}

// =============================================================================
// Wigner-Ville & Cross Wigner-Ville Distribution (MATLAB wvd / xwvd)
// =============================================================================

/** Options for {@link wvd} and {@link xwvd}. */
export interface WvdOptions {
  /** Sampling frequency in Hz (default `1`). */
  fs?: number;
  /** Number of frequency bins (default `x.length`). */
  nfft?: number;
}

/** Result of {@link wvd} (real Wigner-Ville distribution). */
export interface WvdResult {
  /** Time-frequency matrix `[time][freq]`. */
  wvd: number[][];
  /** Frequency vector in Hz (0 to `fs / 2`). */
  frequencies: number[];
  /** Time vector in seconds. */
  times: number[];
}

/** Result of {@link xwvd} (complex cross Wigner-Ville distribution). */
export interface XwvdResult {
  /** Real part `[time][freq]`. */
  re: number[][];
  /** Imaginary part `[time][freq]`. */
  im: number[][];
  /** Frequency vector in Hz (0 to `fs / 2`). */
  frequencies: number[];
  /** Time vector in seconds. */
  times: number[];
}

function runWvdCore(
  fn: string,
  z1: { re: Float64Array; im: Float64Array },
  z2: { re: Float64Array; im: Float64Array },
  opts?: WvdOptions
): XwvdResult {
  const n = z1.re.length;
  const fs = opts?.fs ?? 1;
  if (!(fs > 0) || !Number.isFinite(fs)) {
    throw new RangeError(`${fn}: fs must be positive and finite (got ${fs})`);
  }
  const nfft = opts?.nfft ?? n;
  if (!Number.isInteger(nfft) || nfft < 1) {
    throw new RangeError(`${fn}: nfft must be a positive integer (got ${nfft})`);
  }
  if (n === 0) return { re: [], im: [], frequencies: [], times: [] };

  const reOut: number[][] = new Array<number[]>(n);
  const imOut: number[][] = new Array<number[]>(n);
  const rRe = new Float64Array(nfft);
  const rIm = new Float64Array(nfft);

  for (let t = 0; t < n; t++) {
    rRe.fill(0);
    rIm.fill(0);
    const maxLag = Math.min(t, n - 1 - t, Math.floor((nfft - 1) / 2));
    // lag = 0
    rRe[0] = z1.re[t] * z2.re[t] + z1.im[t] * z2.im[t];
    rIm[0] = z1.im[t] * z2.re[t] - z1.re[t] * z2.im[t];
    for (let tau = 1; tau <= maxLag; tau++) {
      // Positive lag: z1[t + tau] * conj(z2[t - tau])
      const aRe = z1.re[t + tau];
      const aIm = z1.im[t + tau];
      const bRe = z2.re[t - tau];
      const bIm = z2.im[t - tau];
      rRe[tau] = aRe * bRe + aIm * bIm;
      rIm[tau] = aIm * bRe - aRe * bIm;

      // Negative lag (-tau mod nfft): z1[t - tau] * conj(z2[t + tau])
      const cRe = z1.re[t - tau];
      const cIm = z1.im[t - tau];
      const dRe = z2.re[t + tau];
      const dIm = z2.im[t + tau];
      rRe[nfft - tau] = cRe * dRe + cIm * dIm;
      rIm[nfft - tau] = cIm * dRe - cRe * dIm;
    }
    const spec = fftExactFloat64(rRe, rIm, false);
    reOut[t] = Array.from(spec.real);
    imOut[t] = Array.from(spec.imag);
  }

  const frequencies = Array.from({ length: nfft }, (_, k) => (k * fs) / (2 * nfft));
  const times = Array.from({ length: n }, (_, t) => t / fs);
  return { re: reOut, im: imOut, frequencies, times };
}

/**
 * Discrete Wigner-Ville Distribution of a real signal via its analytic signal,
 * matching MATLAB `wvd(x, fs)`.
 *
 * @param x - Real 1-D input signal
 * @param opts - `{ fs?, nfft? }`
 * @returns `{ wvd, frequencies, times }` with real time-frequency energy distribution
 */
export function wvd(x: unknown, opts?: WvdOptions): WvdResult {
  const buf = unwrapRealND('wvd', x);
  if (buf.shape.length !== 1) {
    throw new RangeError(`wvd: expected a 1-D real signal (got ${buf.shape.length}-D)`);
  }
  const z = analyticSignal(buf.data);
  const res = runWvdCore('wvd', z, z, opts);
  return { wvd: res.re, frequencies: res.frequencies, times: res.times };
}

/**
 * Cross Wigner-Ville Distribution of two real signals via their analytic signals,
 * matching MATLAB `xwvd(x, y, fs)`.
 *
 * @param x - First real 1-D input signal
 * @param y - Second real 1-D input signal (same length as `x`)
 * @param opts - `{ fs?, nfft? }`
 * @returns `{ re, im, frequencies, times }` complex cross time-frequency distribution
 */
export function xwvd(x: unknown, y: unknown, opts?: WvdOptions): XwvdResult {
  const bufX = unwrapRealND('xwvd', x);
  const bufY = unwrapRealND('xwvd', y);
  if (bufX.shape.length !== 1 || bufY.shape.length !== 1) {
    throw new RangeError('xwvd: x and y must be 1-D real signals');
  }
  if (bufX.shape[0] !== bufY.shape[0]) {
    throw new RangeError(
      `xwvd: x and y must have the same length (got ${bufX.shape[0]} and ${bufY.shape[0]})`
    );
  }
  return runWvdCore('xwvd', analyticSignal(bufX.data), analyticSignal(bufY.data), opts);
}

// =============================================================================
// Cross-Spectrogram (MATLAB xspectrogram)
// =============================================================================

/** Result of {@link xspectrogram}. */
export interface XspectrogramResult {
  /** Real part of cross-STFT `Sx * conj(Sy)` `[frame][bin]`. */
  re: number[][];
  /** Imaginary part of cross-STFT `Sx * conj(Sy)` `[frame][bin]`. */
  im: number[][];
  /** Magnitude `|Sx * conj(Sy)|` `[frame][bin]`. */
  magnitude: number[][];
  /** Frequency vector in Hz. */
  frequencies: number[];
  /** Frame center times in seconds. */
  times: number[];
}

/**
 * Cross-spectrogram of two signals (`S_x * conj(S_y)` across windowed STFT frames),
 * matching MATLAB `xspectrogram`.
 *
 * @param x - First real 1-D input signal
 * @param y - Second real 1-D input signal (same length as `x`)
 * @param opts - STFT options (`nperseg`, `noverlap`, `window`, `nfft`, `fs`, `onesided`, `periodic`)
 * @returns `{ re, im, magnitude, frequencies, times }`
 */
export function xspectrogram(x: unknown, y: unknown, opts?: StftOptions): XspectrogramResult {
  const bufX = unwrapRealND('xspectrogram', x);
  const bufY = unwrapRealND('xspectrogram', y);
  if (bufX.shape.length !== 1 || bufY.shape.length !== 1) {
    throw new RangeError('xspectrogram: x and y must be 1-D real signals');
  }
  if (bufX.shape[0] !== bufY.shape[0]) {
    throw new RangeError(
      `xspectrogram: x and y must have the same length (got ${bufX.shape[0]} and ${bufY.shape[0]})`
    );
  }
  const n = bufX.shape[0];
  if (n === 0) return { re: [], im: [], magnitude: [], frequencies: [], times: [] };

  const fs = opts?.fs ?? 1;
  const nperseg = opts?.nperseg ?? Math.min(256, n);
  const noverlap = opts?.noverlap ?? Math.floor(nperseg / 2);
  const nfft = opts?.nfft ?? nperseg;
  const onesided = opts?.onesided ?? true;
  const stftOpts: StftOptions = {
    ...opts,
    nperseg,
    noverlap,
    nfft,
    onesided,
    periodic: opts?.periodic ?? true,
  };

  const sx = stft(Array.from(bufX.data), stftOpts);
  const sy = stft(Array.from(bufY.data), stftOpts);
  const nFrames = sx.re.length;
  const nBins = nFrames > 0 ? sx.re[0].length : 0;

  const re: number[][] = new Array<number[]>(nFrames);
  const im: number[][] = new Array<number[]>(nFrames);
  const magnitude: number[][] = new Array<number[]>(nFrames);
  for (let f = 0; f < nFrames; f++) {
    const rRow = new Array<number>(nBins);
    const iRow = new Array<number>(nBins);
    const mRow = new Array<number>(nBins);
    for (let k = 0; k < nBins; k++) {
      const xr = sx.re[f][k];
      const xi = sx.im[f][k];
      const yr = sy.re[f][k];
      const yi = sy.im[f][k];
      const cr = xr * yr + xi * yi;
      const ci = xi * yr - xr * yi;
      rRow[k] = cr;
      iRow[k] = ci;
      mRow[k] = Math.hypot(cr, ci);
    }
    re[f] = rRow;
    im[f] = iRow;
    magnitude[f] = mRow;
  }

  const step = nperseg - noverlap;
  const frequencies = Array.from({ length: nBins }, (_, k) => (k * fs) / nfft);
  const times = Array.from({ length: nFrames }, (_, f) => (f * step + nperseg / 2) / fs);
  return { re, im, magnitude, frequencies, times };
}

// =============================================================================
// Unified Power Spectrum / Spectrogram (MATLAB pspectrum)
// =============================================================================

/** Options for {@link pspectrum}. */
export interface PspectrumOptions {
  /** Analysis mode: `'power'` (default) or `'spectrogram'`. */
  type?: 'power' | 'spectrogram';
  /** Sampling frequency in Hz (default `1`). */
  fs?: number;
  /** Spectral leakage parameter in `[0, 1]` (default `0.5`); sets Kaiser `beta = 40 * (1 - leakage)`. */
  leakage?: number;
  /** Overlap percentage in `[0, 100)` for `'spectrogram'` mode (default `50`). */
  overlapPercent?: number;
  /** FFT length (default next power of two >= segment length). */
  nfft?: number;
  /** Segment length for `'spectrogram'` mode (default `min(256, floor(x.length / 4))`). */
  segmentLength?: number;
}

/** Result of {@link pspectrum}. */
export interface PspectrumResult {
  /** Power spectrum (`number[]` for `'power'`, `number[][]` for `'spectrogram'`). */
  power: number[] | number[][];
  /** Frequency vector in Hz. */
  frequencies: number[];
  /** Frame center times in seconds (present when `type === 'spectrogram'`). */
  times?: number[];
}

/**
 * Unified power spectrum / spectrogram estimator with Kaiser-window leakage control,
 * matching MATLAB `pspectrum`.
 *
 * @param x - Real 1-D input signal
 * @param opts - `{ type?, fs?, leakage?, overlapPercent?, nfft?, segmentLength? }`
 * @returns `{ power, frequencies, times? }`
 */
export function pspectrum(x: unknown, opts?: PspectrumOptions): PspectrumResult {
  const buf = unwrapRealND('pspectrum', x);
  if (buf.shape.length !== 1) {
    throw new RangeError(`pspectrum: expected a 1-D real signal (got ${buf.shape.length}-D)`);
  }
  const n = buf.shape[0];
  const type = opts?.type ?? 'power';
  if (type !== 'power' && type !== 'spectrogram') {
    throw new RangeError(`pspectrum: type must be 'power' or 'spectrogram' (got ${String(type)})`);
  }
  const fs = opts?.fs ?? 1;
  if (!(fs > 0) || !Number.isFinite(fs)) {
    throw new RangeError(`pspectrum: fs must be positive and finite (got ${fs})`);
  }
  const leakage = opts?.leakage ?? 0.5;
  if (typeof leakage !== 'number' || leakage < 0 || leakage > 1) {
    throw new RangeError(`pspectrum: leakage must be in [0, 1] (got ${String(leakage)})`);
  }
  if (n === 0) {
    return type === 'spectrogram'
      ? { power: [], frequencies: [], times: [] }
      : { power: [], frequencies: [] };
  }

  const beta = 40 * (1 - leakage);
  if (type === 'power') {
    const win = kaiserWindow(n, beta, { sym: false });
    let winSum = 0;
    for (let i = 0; i < n; i++) winSum += win[i];
    let nfft = opts?.nfft ?? 1;
    if (opts?.nfft === undefined) {
      while (nfft < n) nfft *= 2;
    } else if (!Number.isInteger(nfft) || nfft < n) {
      throw new RangeError(`pspectrum: nfft must be an integer >= signal length (${n})`);
    }
    const frame = new Float64Array(nfft);
    for (let i = 0; i < n; i++) frame[i] = buf.data[i] * win[i];
    const spec = fftExactFloat64(frame, undefined, false);
    const nBins = Math.floor(nfft / 2) + 1;
    const denom = winSum * winSum;
    const power = new Array<number>(nBins);
    const frequencies = new Array<number>(nBins);
    for (let k = 0; k < nBins; k++) {
      const p = (spec.real[k] * spec.real[k] + spec.imag[k] * spec.imag[k]) / denom;
      power[k] = k > 0 && k < nfft / 2 ? 2 * p : p;
      frequencies[k] = (k * fs) / nfft;
    }
    return { power, frequencies };
  }

  // Spectrogram mode
  const segLen = opts?.segmentLength ?? Math.max(4, Math.min(256, Math.floor(n / 4) || n));
  const clampedSeg = Math.min(segLen, n);
  const overlapPct = opts?.overlapPercent ?? 50;
  if (overlapPct < 0 || overlapPct >= 100) {
    throw new RangeError(`pspectrum: overlapPercent must be in [0, 100) (got ${overlapPct})`);
  }
  const noverlap = Math.floor((clampedSeg * overlapPct) / 100);
  const step = Math.max(1, clampedSeg - noverlap);
  let nfft = opts?.nfft ?? 1;
  if (opts?.nfft === undefined) {
    while (nfft < clampedSeg) nfft *= 2;
  }
  const win = kaiserWindow(clampedSeg, beta, { sym: false });
  let winSum = 0;
  for (let i = 0; i < clampedSeg; i++) winSum += win[i];
  const denom = winSum * winSum;
  const nBins = Math.floor(nfft / 2) + 1;

  const power: number[][] = [];
  const times: number[] = [];
  const frame = new Float64Array(nfft);
  for (let start = 0; start + clampedSeg <= n; start += step) {
    frame.fill(0);
    for (let i = 0; i < clampedSeg; i++) frame[i] = buf.data[start + i] * win[i];
    const spec = fftExactFloat64(frame, undefined, false);
    const row = new Array<number>(nBins);
    for (let k = 0; k < nBins; k++) {
      const p = (spec.real[k] * spec.real[k] + spec.imag[k] * spec.imag[k]) / denom;
      row[k] = k > 0 && k < nfft / 2 ? 2 * p : p;
    }
    power.push(row);
    times.push((start + clampedSeg / 2) / fs);
  }
  const frequencies = Array.from({ length: nBins }, (_, k) => (k * fs) / nfft);
  return { power, frequencies, times };
}

// =============================================================================
// Griffin-Lim Phase Reconstruction (MATLAB stftmag2sig)
// =============================================================================

/** Options for {@link stftmag2sig}. */
export interface StftMag2SigOptions extends StftOptions {
  /** Maximum Griffin-Lim iterations (default `60`). */
  maxIterations?: number;
  /** Relative magnitude convergence tolerance (default `1e-6`). */
  tolerance?: number;
}

/** Result of {@link stftmag2sig}. */
export interface StftMag2SigResult {
  /** Reconstructed real time-domain signal. */
  signal: number[];
  /** Number of iterations executed. */
  iterations: number;
  /** Final relative STFT magnitude error. */
  error: number;
}

/**
 * Reconstruct a time-domain signal from its STFT magnitude spectrogram via the
 * Griffin-Lim algorithm, matching MATLAB `stftmag2sig`.
 *
 * @param mag - STFT magnitude matrix `[frame][bin]`
 * @param opts - STFT parameters plus `{ maxIterations?, tolerance? }`
 * @returns `{ signal, iterations, error }`
 */
export function stftmag2sig(mag: unknown, opts?: StftMag2SigOptions): StftMag2SigResult {
  const buf = unwrapRealND('stftmag2sig', mag);
  if (buf.shape.length !== 2) {
    throw new RangeError(
      `stftmag2sig: expected a 2-D magnitude matrix (got ${buf.shape.length}-D)`
    );
  }
  const nFrames = buf.shape[0];
  const nBins = buf.shape[1];
  if (nFrames === 0 || nBins === 0) return { signal: [], iterations: 0, error: 0 };

  const maxIter = opts?.maxIterations ?? 60;
  const tol = opts?.tolerance ?? 1e-6;
  const onesided = opts?.onesided ?? false;
  const nperseg = opts?.nperseg ?? (onesided ? Math.max(1, 2 * (nBins - 1)) : nBins);
  const nfft = opts?.nfft ?? nperseg;
  const noverlap = opts?.noverlap ?? Math.floor(nperseg / 2);
  const stftOpts: StftOptions = {
    nperseg,
    noverlap,
    nfft,
    onesided,
    window: opts?.window ?? 'hann',
    periodic: opts?.periodic ?? true,
    scaling: opts?.scaling ?? 'none',
    fs: opts?.fs ?? 1,
  };

  // Initialize with zero phase (real spectrum equal to target magnitude)
  const target: number[][] = Array.from({ length: nFrames }, (_, f) =>
    Array.from({ length: nBins }, (_, k) => buf.data[f * nBins + k])
  );
  let targetNorm = 0;
  for (let i = 0; i < buf.data.length; i++) targetNorm += buf.data[i] * buf.data[i];
  targetNorm = Math.sqrt(targetNorm);

  let curRe: number[][] = target.map((row) => row.slice());
  let curIm: number[][] = target.map((row) => new Array<number>(row.length).fill(0));
  let sig: number[] = [];
  let err = 0;
  let iter = 0;

  for (iter = 1; iter <= maxIter; iter++) {
    sig = istft({ re: curRe, im: curIm }, stftOpts);
    const est = stft(sig, stftOpts);
    let diffSq = 0;
    const frames = Math.min(nFrames, est.re.length);
    for (let f = 0; f < frames; f++) {
      for (let k = 0; k < nBins; k++) {
        const er = est.re[f][k];
        const ei = est.im[f][k];
        const em = Math.hypot(er, ei);
        const tm = target[f][k];
        const d = em - tm;
        diffSq += d * d;
        if (em > 1e-15) {
          curRe[f][k] = (er / em) * tm;
          curIm[f][k] = (ei / em) * tm;
        } else {
          curRe[f][k] = tm;
          curIm[f][k] = 0;
        }
      }
    }
    err = targetNorm > 0 ? Math.sqrt(diffSq) / targetNorm : 0;
    if (err <= tol) break;
  }

  return { signal: sig, iterations: iter, error: err };
}

// =============================================================================
// Empirical Mode Decomposition (MATLAB emd) & Hilbert-Huang Transform (hht)
// =============================================================================

/** Options for {@link emd}. */
export interface EmdOptions {
  /** Maximum number of IMFs to extract (default `10`). */
  maxNumImf?: number;
  /** Maximum sifting iterations per IMF (default `100`). */
  siftMaxIterations?: number;
  /** Cauchy relative stopping tolerance for sifting (default `0.2`). */
  siftRelativeTolerance?: number;
}

/** Result of {@link emd}. */
export interface EmdResult {
  /** Extracted Intrinsic Mode Functions (`imf[mode][sample]`). */
  imf: number[][];
  /** Monotonic / low-extrema residual such that `sum(imf) + residual === x`. */
  residual: number[];
}

function findLocalExtrema(h: Float64Array): { maxIdx: number[]; minIdx: number[] } {
  const n = h.length;
  const maxIdx: number[] = [];
  const minIdx: number[] = [];
  for (let i = 1; i < n - 1; i++) {
    if (h[i] > h[i - 1] && h[i] >= h[i + 1]) maxIdx.push(i);
    if (h[i] < h[i - 1] && h[i] <= h[i + 1]) minIdx.push(i);
  }
  return { maxIdx, minIdx };
}

function buildEnvelope(h: Float64Array, idx: number[], isMax: boolean): Float64Array {
  const n = h.length;
  const xs = [0, ...idx, n - 1];
  const leftVal = isMax ? Math.max(h[0], h[idx[0]]) : Math.min(h[0], h[idx[0]]);
  const rightVal = isMax
    ? Math.max(h[n - 1], h[idx[idx.length - 1]])
    : Math.min(h[n - 1], h[idx[idx.length - 1]]);
  const ys = [leftVal, ...idx.map((k) => h[k]), rightVal];
  return cubicSplineEval(xs, ys, n);
}

/**
 * Empirical Mode Decomposition, matching MATLAB `emd`.
 *
 * Iteratively sifts Intrinsic Mode Functions (IMFs) using natural cubic spline upper
 * and lower envelopes. The decomposition is exact: `sum(imf[k][i]) + residual[i] === x[i]`.
 *
 * @param x - Real 1-D input signal
 * @param opts - `{ maxNumImf?, siftMaxIterations?, siftRelativeTolerance? }`
 * @returns `{ imf, residual }`
 */
export function emd(x: unknown, opts?: EmdOptions): EmdResult {
  const buf = unwrapRealND('emd', x);
  if (buf.shape.length !== 1) {
    throw new RangeError(`emd: expected a 1-D real signal (got ${buf.shape.length}-D)`);
  }
  const n = buf.shape[0];
  if (n === 0) return { imf: [], residual: [] };

  const maxImf = opts?.maxNumImf ?? 10;
  const maxSift = opts?.siftMaxIterations ?? 100;
  const sdTol = opts?.siftRelativeTolerance ?? 0.2;

  const residual = new Float64Array(buf.data);
  const imf: number[][] = [];

  for (let mode = 0; mode < maxImf; mode++) {
    const h = new Float64Array(residual);
    const initial = findLocalExtrema(h);
    if (initial.maxIdx.length < 2 || initial.minIdx.length < 2) break;

    for (let s = 0; s < maxSift; s++) {
      const { maxIdx, minIdx } = findLocalExtrema(h);
      if (maxIdx.length < 2 || minIdx.length < 2) break;
      const upper = buildEnvelope(h, maxIdx, true);
      const lower = buildEnvelope(h, minIdx, false);
      let num = 0;
      let den = 0;
      for (let i = 0; i < n; i++) {
        const mean = 0.5 * (upper[i] + lower[i]);
        const prev = h[i];
        h[i] = prev - mean;
        num += mean * mean;
        den += prev * prev;
      }
      if (den <= 1e-30 || num / den < sdTol) break;
    }

    imf.push(Array.from(h));
    for (let i = 0; i < n; i++) residual[i] -= h[i];
  }

  return { imf, residual: Array.from(residual) };
}

/** Options for {@link hht}. */
export interface HhtOptions {
  /** Number of frequency bins in the Hilbert energy spectrum (default `128`). */
  frequencyBins?: number;
}

/** Result of {@link hht}. */
export interface HhtResult {
  /** Hilbert energy spectrum `[freqBin][time]`. */
  hs: number[][];
  /** Frequency bin centers in Hz. */
  frequencies: number[];
  /** Sample times in seconds. */
  times: number[];
  /** Instantaneous frequency per IMF `[imf][time]` in Hz. */
  instantaneousFrequency: number[][];
  /** Instantaneous squared amplitude per IMF `[imf][time]`. */
  instantaneousEnergy: number[][];
}

/**
 * Hilbert-Huang Transform of Intrinsic Mode Functions, matching MATLAB `hht(imf, fs)`.
 *
 * Computes the analytic signal of each IMF, extracts instantaneous frequency and energy,
 * and accumulates the time-frequency Hilbert spectrum `hs`.
 *
 * @param imfs - 2-D array of IMFs `[mode][sample]` (or 1-D single IMF)
 * @param fs - Sampling frequency in Hz (default `1`)
 * @param opts - `{ frequencyBins? }`
 * @returns `{ hs, frequencies, times, instantaneousFrequency, instantaneousEnergy }`
 */
export function hht(imfs: unknown, fs: number = 1, opts?: HhtOptions): HhtResult {
  if (!(fs > 0) || !Number.isFinite(fs)) {
    throw new RangeError(`hht: fs must be positive and finite (got ${fs})`);
  }
  const buf = unwrapRealND('hht', imfs);
  if (buf.shape.length !== 1 && buf.shape.length !== 2) {
    throw new RangeError(`hht: expected 1-D or 2-D IMF array (got ${buf.shape.length}-D)`);
  }
  const nModes = buf.shape.length === 1 ? 1 : buf.shape[0];
  const n = buf.shape.length === 1 ? buf.shape[0] : buf.shape[1];
  if (n === 0 || nModes === 0) {
    return {
      hs: [],
      frequencies: [],
      times: [],
      instantaneousFrequency: [],
      instantaneousEnergy: [],
    };
  }

  const nFreq = opts?.frequencyBins ?? 128;
  const nyq = fs / 2;
  const hs: number[][] = Array.from({ length: nFreq }, () => new Array<number>(n).fill(0));
  const instFreq: number[][] = [];
  const instEnergy: number[][] = [];

  for (let m = 0; m < nModes; m++) {
    const modeData = buf.data.subarray(m * n, (m + 1) * n);
    const z = analyticSignal(modeData);
    const energy = new Array<number>(n);
    const phase = new Float64Array(n);
    for (let t = 0; t < n; t++) {
      energy[t] = z.re[t] * z.re[t] + z.im[t] * z.im[t];
      phase[t] = Math.atan2(z.im[t], z.re[t]);
    }
    // Unwrap phase and differentiate
    const freq = new Array<number>(n).fill(0);
    let offset = 0;
    let prevUnwrapped = phase[0];
    for (let t = 1; t < n; t++) {
      const diff = phase[t] - phase[t - 1];
      if (diff > Math.PI) offset -= 2 * Math.PI * Math.floor((diff + Math.PI) / (2 * Math.PI));
      else if (diff < -Math.PI)
        offset += 2 * Math.PI * Math.floor((-diff + Math.PI) / (2 * Math.PI));
      const cur = phase[t] + offset;
      const fHz = ((cur - prevUnwrapped) * fs) / (2 * Math.PI);
      freq[t] = fHz;
      prevUnwrapped = cur;
    }
    if (n > 1) freq[0] = freq[1];

    for (let t = 0; t < n; t++) {
      if (freq[t] >= 0 && freq[t] <= nyq) {
        const bin = Math.min(nFreq - 1, Math.floor((freq[t] / nyq) * nFreq));
        hs[bin][t] += energy[t];
      }
    }
    instFreq.push(freq);
    instEnergy.push(energy);
  }

  const frequencies = Array.from({ length: nFreq }, (_, b) => ((b + 0.5) * nyq) / nFreq);
  const times = Array.from({ length: n }, (_, t) => t / fs);
  return {
    hs,
    frequencies,
    times,
    instantaneousFrequency: instFreq,
    instantaneousEnergy: instEnergy,
  };
}

// =============================================================================
// Variational Mode Decomposition (Dragomiretskiy & Zosso 2014 / MATLAB vmd)
// =============================================================================

/** Options for {@link vmd}. */
export interface VmdOptions {
  /** Number of modes to extract (default `5`). */
  numImf?: number;
  /** Bandwidth constraint penalty factor `alpha` (default `1000`). */
  penaltyFactor?: number;
  /** Dual ascent time-step `tau` (default `0`). */
  lmUpdateRate?: number;
  /** Convergence tolerance (default `1e-6`). */
  relativeTolerance?: number;
  /** Maximum ADMM iterations (default `500`). */
  maxIterations?: number;
}

/** Result of {@link vmd}. */
export interface VmdResult {
  /** Extracted band-limited modes `[mode][sample]`. */
  imf: number[][];
  /** Residual `x - sum(imf)`. */
  residual: number[];
  /** Normalized center frequencies in cycles/sample `[0, 0.5]`. */
  centerFrequencies: number[];
}

/**
 * Variational Mode Decomposition (ADMM in the frequency domain), matching MATLAB `vmd`.
 *
 * Decomposes `x` into `numImf` band-limited modes centered around adapted frequencies
 * `centerFrequencies`.
 *
 * @param x - Real 1-D input signal
 * @param opts - `{ numImf?, penaltyFactor?, lmUpdateRate?, relativeTolerance?, maxIterations? }`
 * @returns `{ imf, residual, centerFrequencies }`
 */
export function vmd(x: unknown, opts?: VmdOptions): VmdResult {
  const buf = unwrapRealND('vmd', x);
  if (buf.shape.length !== 1) {
    throw new RangeError(`vmd: expected a 1-D real signal (got ${buf.shape.length}-D)`);
  }
  const N = buf.shape[0];
  if (N === 0) return { imf: [], residual: [], centerFrequencies: [] };

  const K = opts?.numImf ?? 5;
  const alpha = opts?.penaltyFactor ?? 1000;
  const tau = opts?.lmUpdateRate ?? 0;
  const tol = opts?.relativeTolerance ?? 1e-6;
  const maxIter = opts?.maxIterations ?? 500;

  // Mirror-extend signal to length 2N to reduce boundary artifacts
  const M = 2 * N;
  const mirror = new Float64Array(M);
  const half = Math.floor(N / 2);
  for (let i = 0; i < half; i++) mirror[i] = buf.data[half - 1 - i];
  for (let i = 0; i < N; i++) mirror[half + i] = buf.data[i];
  for (let i = 0; i < M - half - N; i++) mirror[half + N + i] = buf.data[N - 1 - i];

  const fHat = fftExactFloat64(mirror, undefined, false);
  const nPos = Math.floor(M / 2) + 1;
  const freqs = new Float64Array(nPos);
  for (let k = 0; k < nPos; k++) freqs[k] = k / M;

  const uRe: Float64Array[] = Array.from({ length: K }, () => new Float64Array(nPos));
  const uIm: Float64Array[] = Array.from({ length: K }, () => new Float64Array(nPos));
  const omega = new Float64Array(K);
  for (let k = 0; k < K; k++) omega[k] = (0.5 / K) * k;

  const lamRe = new Float64Array(nPos);
  const lamIm = new Float64Array(nPos);
  const sumRe = new Float64Array(nPos);
  const sumIm = new Float64Array(nPos);

  for (let iter = 0; iter < maxIter; iter++) {
    let diff = 0;
    for (let k = 0; k < K; k++) {
      // Remove current mode k from sum
      for (let i = 0; i < nPos; i++) {
        sumRe[i] -= uRe[k][i];
        sumIm[i] -= uIm[k][i];
      }
      let numOmega = 0;
      let denOmega = 0;
      for (let i = 0; i < nPos; i++) {
        const df = freqs[i] - omega[k];
        const denom = 1 + 2 * alpha * df * df;
        const newRe = (fHat.real[i] - sumRe[i] + 0.5 * lamRe[i]) / denom;
        const newIm = (fHat.imag[i] - sumIm[i] + 0.5 * lamIm[i]) / denom;
        const dr = newRe - uRe[k][i];
        const di = newIm - uIm[k][i];
        diff += dr * dr + di * di;
        uRe[k][i] = newRe;
        uIm[k][i] = newIm;
        sumRe[i] += newRe;
        sumIm[i] += newIm;
        const pwr = newRe * newRe + newIm * newIm;
        numOmega += freqs[i] * pwr;
        denOmega += pwr;
      }
      if (denOmega > 1e-30) omega[k] = numOmega / denOmega;
    }

    if (tau !== 0) {
      for (let i = 0; i < nPos; i++) {
        lamRe[i] += tau * (fHat.real[i] - sumRe[i]);
        lamIm[i] += tau * (fHat.imag[i] - sumIm[i]);
      }
    }

    if (diff / M < tol) break;
  }

  // Reconstruct time-domain modes by mirroring conjugate spectrum and cropping to original N
  const imf: number[][] = [];
  const reconSum = new Float64Array(N);
  const fullRe = new Float64Array(M);
  const fullIm = new Float64Array(M);
  for (let k = 0; k < K; k++) {
    fullRe.fill(0);
    fullIm.fill(0);
    for (let i = 0; i < nPos; i++) {
      fullRe[i] = uRe[k][i];
      fullIm[i] = uIm[k][i];
    }
    for (let i = nPos; i < M; i++) {
      fullRe[i] = uRe[k][M - i];
      fullIm[i] = -uIm[k][M - i];
    }
    const modeFull = fftExactFloat64(fullRe, fullIm, true).real;
    const mode = new Array<number>(N);
    for (let t = 0; t < N; t++) {
      const v = modeFull[half + t];
      mode[t] = v;
      reconSum[t] += v;
    }
    imf.push(mode);
  }

  const residual = new Array<number>(N);
  for (let t = 0; t < N; t++) residual[t] = buf.data[t] - reconSum[t];
  return { imf, residual, centerFrequencies: Array.from(omega) };
}

// =============================================================================
// Fourier Synchrosqueezed Transform (MATLAB fsst / ifsst)
// =============================================================================

/** Options for {@link fsst}. */
export interface FsstOptions {
  /** Window length (odd integer; default `min(255, x.length | 1)`). */
  windowLength?: number;
  /** Kaiser beta parameter (default `10`). */
  kaiserBeta?: number;
}

/** Result of {@link fsst}. */
export interface FsstResult {
  /** Synchrosqueezed real part `[freq][time]`. */
  re: number[][];
  /** Synchrosqueezed imaginary part `[freq][time]`. */
  im: number[][];
  /** Frequency vector in Hz (`0..fs/2`). */
  frequencies: number[];
  /** Sample time vector in seconds. */
  times: number[];
  /** Window center value `g(0)` needed by {@link ifsst}. */
  windowCenter: number;
}

/**
 * Fourier Synchrosqueezed Transform, matching MATLAB `fsst(x, fs)`.
 *
 * Sharpens the STFT by reassigning each time-frequency coefficient along the frequency
 * axis to its local instantaneous frequency estimated from the derivative-window STFT.
 *
 * @param x - Real 1-D input signal
 * @param fs - Sampling frequency in Hz (default `1`)
 * @param opts - `{ windowLength?, kaiserBeta? }`
 * @returns `{ re, im, frequencies, times, windowCenter }`
 */
export function fsst(x: unknown, fs: number = 1, opts?: FsstOptions): FsstResult {
  if (!(fs > 0) || !Number.isFinite(fs)) {
    throw new RangeError(`fsst: fs must be positive and finite (got ${fs})`);
  }
  const buf = unwrapRealND('fsst', x);
  if (buf.shape.length !== 1) {
    throw new RangeError(`fsst: expected a 1-D real signal (got ${buf.shape.length}-D)`);
  }
  const n = buf.shape[0];
  if (n === 0) return { re: [], im: [], frequencies: [], times: [], windowCenter: 1 };

  let winLen = opts?.windowLength ?? Math.min(255, n % 2 === 1 ? n : Math.max(1, n - 1));
  if (winLen % 2 === 0) winLen = Math.max(1, winLen - 1);
  const halfW = Math.floor(winLen / 2);
  const beta = opts?.kaiserBeta ?? 10;
  const g = kaiserWindow(winLen, beta, { sym: true });
  const dg = new Float64Array(winLen);
  for (let i = 1; i < winLen - 1; i++) dg[i] = 0.5 * (g[i + 1] - g[i - 1]);
  if (winLen > 1) {
    dg[0] = g[1] - g[0];
    dg[winLen - 1] = g[winLen - 1] - g[winLen - 2];
  }

  let nfft = 1;
  while (nfft < winLen) nfft *= 2;
  const nFreq = Math.floor(nfft / 2) + 1;

  const outRe: number[][] = Array.from({ length: nFreq }, () => new Array<number>(n).fill(0));
  const outIm: number[][] = Array.from({ length: nFreq }, () => new Array<number>(n).fill(0));
  const fRe = new Float64Array(nfft);
  const dfRe = new Float64Array(nfft);

  for (let t = 0; t < n; t++) {
    fRe.fill(0);
    dfRe.fill(0);
    for (let u = -halfW; u <= halfW; u++) {
      const idx = t + u;
      if (idx >= 0 && idx < n) {
        const val = buf.data[idx];
        const wIdx = u + halfW;
        // Center window at bin 0 (circular shift) so STFT phase aligns with sample t
        const fftPos = ((u % nfft) + nfft) % nfft;
        fRe[fftPos] = val * g[wIdx];
        dfRe[fftPos] = val * dg[wIdx];
      }
    }
    const Sg = fftExactFloat64(fRe, undefined, false);
    const Sdg = fftExactFloat64(dfRe, undefined, false);

    for (let k = 0; k < nFreq; k++) {
      const gr = Sg.real[k];
      const gi = Sg.imag[k];
      const mag2 = gr * gr + gi * gi;
      let targetBin = k;
      if (mag2 > 1e-24) {
        // omega_hat = k/nfft - Im(Sdg / Sg) / (2*pi)
        const dgr = Sdg.real[k];
        const dgi = Sdg.imag[k];
        const imRatio = (dgi * gr - dgr * gi) / mag2;
        const freqBin = k - (nfft * imRatio) / (2 * Math.PI);
        const rounded = Math.round(freqBin);
        if (rounded >= 0 && rounded < nFreq) targetBin = rounded;
      }
      outRe[targetBin][t] += gr;
      outIm[targetBin][t] += gi;
    }
  }

  const frequencies = Array.from({ length: nFreq }, (_, k) => (k * fs) / nfft);
  const times = Array.from({ length: n }, (_, t) => t / fs);
  return { re: outRe, im: outIm, frequencies, times, windowCenter: g[halfW] };
}

/**
 * Inverse Fourier Synchrosqueezed Transform, matching MATLAB `ifsst`.
 *
 * Integrates the synchrosqueezed coefficients across frequency bins (optionally restricted
 * to `[fMin, fMax]`) and normalizes by `windowCenter` and `nfft`.
 *
 * @param s - {@link FsstResult} (or `{ re, im, frequencies?, windowCenter? }`)
 * @param freqRange - Optional `[fMin, fMax]` frequency band in Hz to reconstruct
 * @returns Reconstructed real time-domain signal
 */
export function ifsst(
  s: { re: number[][]; im: number[][]; frequencies?: number[]; windowCenter?: number },
  freqRange?: readonly [number, number]
): number[] {
  if (s === null || typeof s !== 'object' || !Array.isArray(s.re)) {
    throw new TypeError('ifsst: expected an FsstResult object with { re, im }');
  }
  const nFreq = s.re.length;
  if (nFreq === 0) return [];
  const n = s.re[0].length;
  const nfft = 2 * (nFreq - 1);
  const g0 = s.windowCenter ?? 1;
  const freqs = s.frequencies;

  const out = new Array<number>(n).fill(0);
  for (let k = 0; k < nFreq; k++) {
    if (freqRange !== undefined && freqs !== undefined) {
      if (freqs[k] < freqRange[0] || freqs[k] > freqRange[1]) continue;
    }
    const weight = k === 0 || (nfft % 2 === 0 && k === nFreq - 1) ? 1 : 2;
    const row = s.re[k];
    for (let t = 0; t < n; t++) {
      out[t] += weight * row[t];
    }
  }
  const scale = nfft > 0 ? 1 / (nfft * g0) : 1;
  for (let t = 0; t < n; t++) out[t] *= scale;
  return out;
}

// =============================================================================
// Local Cosine / Cosine Packet Transform (Mathcad cpt)
// =============================================================================

/** Options for {@link cpt} and {@link icpt}. */
export interface CptOptions {
  /** Block size (positive integer; default `min(16, x.length)`). */
  blockSize?: number;
}

/**
 * Local Cosine / Cosine Packet Transform (Malvar-Coifman-Meyer lapped orthogonal DCT-IV),
 * matching Mathcad `cpt`.
 *
 * Partitions the signal into blocks of length `blockSize` (zero-padding the tail if
 * needed) and applies an orthonormal DCT-IV on each block, preserving total signal energy.
 * Use {@link icpt} for exact inversion.
 *
 * @param x - Real 1-D input signal
 * @param opts - `{ blockSize? }`
 * @returns Local cosine packet coefficients `[block][freq]`
 */
export function cpt(x: unknown, opts?: CptOptions): number[][] {
  const buf = unwrapRealND('cpt', x);
  if (buf.shape.length !== 1) {
    throw new RangeError(`cpt: expected a 1-D real signal (got ${buf.shape.length}-D)`);
  }
  const n = buf.shape[0];
  if (n === 0) return [];
  const blockSize = opts?.blockSize ?? Math.min(16, n);
  if (!Number.isInteger(blockSize) || blockSize < 1) {
    throw new RangeError(`cpt: blockSize must be a positive integer (got ${blockSize})`);
  }
  const nBlocks = Math.ceil(n / blockSize);
  const blocks: number[][] = new Array<number[]>(nBlocks);
  const chunk = new Float64Array(blockSize);
  for (let b = 0; b < nBlocks; b++) {
    chunk.fill(0);
    const start = b * blockSize;
    const len = Math.min(blockSize, n - start);
    for (let i = 0; i < len; i++) chunk[i] = buf.data[start + i];
    blocks[b] = Array.from(realOrthogonal1D(chunk, 'dct', 4, 'ortho', false));
  }
  return blocks;
}

/**
 * Inverse Local Cosine / Cosine Packet Transform (inverts {@link cpt}).
 *
 * @param coeffs - Block coefficients `[block][freq]` returned by {@link cpt}
 * @param originalLength - Optional length to crop trailing zero-padding
 * @returns Reconstructed real 1-D signal
 */
export function icpt(coeffs: unknown, originalLength?: number): number[] {
  const buf = unwrapRealND('icpt', coeffs);
  if (buf.shape.length !== 2) {
    throw new RangeError(`icpt: expected a 2-D coefficient array (got ${buf.shape.length}-D)`);
  }
  const nBlocks = buf.shape[0];
  const blockSize = buf.shape[1];
  if (nBlocks === 0 || blockSize === 0) return [];
  const out = new Array<number>(nBlocks * blockSize);
  for (let b = 0; b < nBlocks; b++) {
    const chunk = buf.data.subarray(b * blockSize, (b + 1) * blockSize);
    const rec = realOrthogonal1D(chunk, 'dct', 4, 'ortho', true);
    for (let i = 0; i < blockSize; i++) out[b * blockSize + i] = rec[i];
  }
  return originalLength !== undefined ? out.slice(0, originalLength) : out;
}
