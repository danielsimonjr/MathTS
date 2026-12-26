/**
 * Signal from a magnitude spectrogram — Wolfram Language `InverseSpectrogram`.
 *
 * @packageDocumentation
 */
import { unwrapRealND } from '../fft-axis-core.js';
import { fftExactFloat64 } from '../transforms/fft-core-f64.js';
import { checkOptions, integerInRange, oneOf } from './spectral-options.js';
import { partitionWindow, type PartitionWindow } from './welch-estimates.js';

/** Options for {@link InverseSpectrogram}. */
export interface InverseSpectrogramOptions {
  /**
   * `'GriffinLim'` (default) starts from the phases of `'SPSI'` and iterates; `'SPSI'` is the
   * single-pass spectrogram inversion of Beauregard, Harish and Wyse (2015).
   */
  method?: 'GriffinLim' | 'SPSI';
  /** Largest number of Griffin-Lim iterations (default 50). */
  maxIterations?: number;
}

interface Layout {
  n: number;
  hop: number;
  win: number[];
  frames: number;
  length: number;
}

/** Least-squares signal of an STFT with the given magnitudes and phases. */
function synthesize(magnitude: Float64Array[], phase: Float64Array[], l: Layout): Float64Array {
  const x = new Float64Array(l.length);
  const weight = new Float64Array(l.length);
  const bins = magnitude[0].length;
  magnitude.forEach((m, f) => {
    const re = new Float64Array(l.n);
    const im = new Float64Array(l.n);
    for (let k = 0; k < bins; k++) {
      re[k] = m[k] * Math.cos(phase[f][k]);
      im[k] = m[k] * Math.sin(phase[f][k]);
      if (k > 0 && 2 * k !== l.n) {
        re[l.n - k] = re[k];
        im[l.n - k] = -im[k];
      }
    }
    im[0] = 0;
    if (l.n % 2 === 0) im[l.n / 2] = 0;
    const y = fftExactFloat64(re, im, true).real;
    for (let i = 0; i < l.n; i++) {
      x[f * l.hop + i] += l.win[i] * y[i];
      weight[f * l.hop + i] += l.win[i] ** 2;
    }
  });
  const floor = 1e-10 * weight.reduce((a, b) => Math.max(a, b), 0);
  return x.map((v, i) => (weight[i] > floor ? v / weight[i] : 0));
}

/** Phases of the STFT of `x`, and the distance of its magnitudes from the wanted ones. */
function analyse(
  x: Float64Array,
  magnitude: Float64Array[],
  l: Layout
): { phase: Float64Array[]; error: number } {
  let error = 0;
  const phase = magnitude.map((m, f) => {
    const frame = new Float64Array(l.n);
    for (let i = 0; i < l.n; i++) frame[i] = l.win[i] * x[f * l.hop + i];
    const X = fftExactFloat64(frame, undefined, false);
    return m.map((v, k) => {
      error += (v - Math.hypot(X.real[k], X.imag[k])) ** 2;
      return Math.atan2(X.imag[k], X.real[k]);
    });
  });
  return { phase, error };
}

/**
 * Phases that follow each spectral peak from frame to frame. The frequency of a peak is the
 * vertex of the parabola through its three log magnitudes; the bins between two minima belong to
 * the peak between them.
 */
function peakPhases(magnitude: Float64Array[], l: Layout): Float64Array[] {
  const bins = magnitude[0].length;
  const center = (l.n - 1) / 2;
  let theta = new Float64Array(bins);
  return magnitude.map((m) => {
    const next = theta.slice();
    for (let k = 1; k < bins - 1; k++) {
      if (!(m[k] > m[k - 1] && m[k] >= m[k + 1])) continue;
      const [a, b, c] = [m[k - 1], m[k], m[k + 1]].map((v) => Math.log(Math.max(v, 1e-300)));
      const shift = (a - c) / 2 / (a - 2 * b + c);
      const value = theta[k] + (2 * Math.PI * l.hop * (k + shift)) / l.n;
      let lo = k;
      while (lo > 0 && m[lo - 1] < m[lo]) lo--;
      let hi = k;
      while (hi < bins - 1 && m[hi + 1] <= m[hi]) hi++;
      next.fill(value, lo, hi + 1);
    }
    theta = next;
    // The window center is the phase reference of a frame; the DFT refers to its first sample.
    return next.map((v, k) => v - (2 * Math.PI * k * center) / l.n);
  });
}

/**
 * Real signal whose magnitude spectrogram is close to the given one — Wolfram Language
 * `InverseSpectrogram`. The phase is estimated, so the result can differ from the original signal
 * in its sign and by slow phase drifts.
 *
 * @param spectrogram - Magnitudes `[frame][bin]` of the one-sided, unnormalized DFT, as
 *   `spectrogram(x, ...).magnitude` gives them
 * @param n - Frame length (default `2 (bins - 1)`; also `2 (bins - 1) + 1` is possible)
 * @param d - Distance between two frames (default `ceil(n / 3)`)
 * @param window - Window of the frames: a name, samples or a function on `[-1/2, 1/2]` (default:
 *   a symmetric Hann window)
 * @param opts - {@link InverseSpectrogramOptions}
 * @returns `(frames - 1) d + n` samples
 */
export function InverseSpectrogram(
  spectrogram: unknown,
  n?: number,
  d?: number,
  window?: PartitionWindow,
  opts?: InverseSpectrogramOptions
): number[] {
  const fn = 'InverseSpectrogram';
  const o = checkOptions(fn, opts, ['method', 'maxIterations']);
  const method = oneOf(fn, 'method', o.method ?? 'GriffinLim', ['GriffinLim', 'SPSI']);
  if (method === 'SPSI' && o.maxIterations !== undefined) {
    throw new RangeError(`${fn}: maxIterations applies to method 'GriffinLim' only`);
  }
  const iterations = integerInRange(fn, 'maxIterations', o.maxIterations ?? 50, 0, 100_000);
  const { shape, data } = unwrapRealND(fn, spectrogram);
  if (shape.length !== 2 || shape[0] === 0 || shape[1] < 2) {
    throw new RangeError(`${fn}: the spectrogram must be a matrix with at least 2 bins per frame`);
  }
  if (!data.every((v) => v >= 0 && Number.isFinite(v))) {
    throw new RangeError(`${fn}: magnitudes must be finite and not negative`);
  }
  const [frames, bins] = shape;
  const size = integerInRange(fn, 'n', n ?? 2 * (bins - 1), 2 * (bins - 1), 2 * (bins - 1) + 1);
  const hop = integerInRange(fn, 'd', d ?? Math.ceil(size / 3), 1, size);
  const layout: Layout = {
    n: size,
    hop,
    win: partitionWindow(fn, window ?? 'hann', size),
    frames,
    length: (frames - 1) * hop + size,
  };
  const magnitude = Array.from({ length: frames }, (_, f) => data.slice(f * bins, (f + 1) * bins));
  let x = synthesize(magnitude, peakPhases(magnitude, layout), layout);
  if (method === 'SPSI') return Array.from(x);
  let previous = Infinity;
  for (let step = 0; step < iterations; step++) {
    const { phase, error } = analyse(x, magnitude, layout);
    if (error === 0 || error > previous * (1 - 1e-12)) break;
    previous = error;
    x = synthesize(magnitude, phase, layout);
  }
  return Array.from(x);
}
