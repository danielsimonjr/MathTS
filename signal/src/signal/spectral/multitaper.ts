/**
 * Thomson's multitaper spectral estimate — MATLAB `pmtm`.
 *
 * @packageDocumentation
 */
import { fftExactFloat64 } from '../transforms/fft-core-f64.js';
import { dpss } from '../windows-waveforms/windows-extra-families.js';
import { frequencyBins, sideFactor } from './averaged-spectrum.js';
import {
  checkOptions,
  sumOfProducts,
  finiteSignal,
  integerInRange,
  oneOf,
  positiveNumber,
  type SignalInput,
} from './spectral-options.js';
import { matlabDftLength, type PowerSpectrumResult } from './welch-estimates.js';

/** Options for {@link pmtm}. */
export interface PmtmOptions {
  /** Time-bandwidth product of the Slepian tapers (default 4). */
  nw?: number;
  /** Number of tapers (default `2 nw - 1`, at least 1). */
  k?: number;
  /**
   * Weights of the taper spectra: Thomson's adaptive ones (`'adapt'`, default), the
   * concentration ratios (`'eigen'`), or 1 (`'unity'`).
   */
  method?: 'adapt' | 'eigen' | 'unity';
  /** Sample rate in Hz (default 1). MATLAB without a sample rate is `2 * Math.PI`. */
  fs?: number;
  /** DFT length (default `max(256, nextpow2)`). */
  nfft?: number;
  /** One-sided density (default `true`), or all `nfft` bins in DFT order. */
  onesided?: boolean;
}

/**
 * Power spectral density by the multitaper method — MATLAB `pmtm`: a weighted mean of the
 * periodograms of the signal under orthogonal Slepian tapers.
 *
 * The adaptive weights solve a fixed-point equation at each frequency; the iteration runs to
 * convergence, where MATLAB stops at a relative change of 5e-4.
 *
 * @param x - Real signal
 * @param opts - {@link PmtmOptions}
 * @returns `{ psd, frequencies }`
 */
export function pmtm(x: SignalInput, opts?: PmtmOptions): PowerSpectrumResult {
  const fn = 'pmtm';
  const o = checkOptions(fn, opts, ['nw', 'k', 'method', 'fs', 'nfft', 'onesided']);
  const samples = finiteSignal(fn, x, 'x', 3);
  const n = samples.length;
  const nw = positiveNumber(fn, 'nw', o.nw ?? 4);
  if (!(nw < n / 2)) throw new RangeError(`${fn}: nw must be below half the signal length`);
  const count = integerInRange(fn, 'k', o.k ?? Math.max(1, Math.round(2 * nw) - 1), 1, n);
  const method = oneOf(fn, 'method', o.method ?? 'adapt', ['adapt', 'eigen', 'unity']);
  const fs = positiveNumber(fn, 'fs', o.fs ?? 1);
  const nfft = integerInRange(fn, 'nfft', o.nfft ?? matlabDftLength(n), n);
  const onesided = o.onesided ?? true;

  const tapers = dpss(n, nw, { kmax: count, returnRatios: true });
  if (Array.isArray(tapers)) throw new TypeError(`${fn}: dpss returned no concentration ratios`);
  const windows = tapers.windows.map((w) => (typeof w === 'number' ? [w] : w));
  const ratios = typeof tapers.ratios === 'number' ? [tapers.ratios] : tapers.ratios;
  const spectra = windows.map((w) => {
    const frame = new Float64Array(nfft);
    for (let i = 0; i < n; i++) frame[i] = w[i] * samples[i];
    const X = fftExactFloat64(frame, undefined, false);
    return X.real.map((v, k) => v * v + X.imag[k] * X.imag[k]);
  });
  const frequencies = frequencyBins(nfft, fs, onesided);
  const variance = sumOfProducts(samples, samples) / n;
  const psd = frequencies.map((_, k) => {
    const S = spectra.map((s) => s[k]);
    const value = method === 'adapt' ? adaptive(S, ratios, variance) : weighted(S, method, ratios);
    return (value * sideFactor(k, nfft, onesided)) / fs;
  });
  return { psd, frequencies };
}

function weighted(S: number[], method: 'eigen' | 'unity', ratios: number[]): number {
  return S.reduce((s, v, i) => s + v * (method === 'eigen' ? ratios[i] : 1), 0) / S.length;
}

/** Fixed point of Thomson's adaptive weights at one frequency. */
function adaptive(S: number[], ratios: number[], variance: number): number {
  if (S.length === 1) return S[0];
  if (variance === 0) return 0;
  let estimate = (S[0] + S[1]) / 2;
  for (let step = 0; step < 1000; step++) {
    let sum = 0;
    let weights = 0;
    S.forEach((s, i) => {
      const b = estimate / (estimate * ratios[i] + variance * (1 - ratios[i]));
      const w = b * b * ratios[i];
      sum += w * s;
      weights += w;
    });
    if (weights === 0) return estimate;
    const next = sum / weights;
    const change = Math.abs(next - estimate);
    estimate = next;
    if (change <= 1e-14 * estimate) break;
  }
  return estimate;
}
