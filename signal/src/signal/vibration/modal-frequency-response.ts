/**
 * Frequency-response functions of a structure from measured forces and responses (`modalfrf`).
 *
 * @packageDocumentation
 */
import { Complex } from '@danielsimonjr/mathts-core';
import { numberVector } from '@danielsimonjr/mathts-matrix/internal';
import { solveComplexMatrixSystem } from '../../control/linalg-helpers.js';
import { assertAllocSize } from '../../shared/limits.js';
import {
  checkOptions,
  finiteSignal,
  integerInRange,
  oneOf,
  positiveNumber,
  type SignalInput,
} from '../spectral/spectral-options.js';
import { fftExactFloat64 } from '../transforms/fft-core-f64.js';

/** One signal, or a matrix with one column per input or output. */
export type SignalChannels = SignalInput | readonly (readonly number[])[];

/** Options for {@link modalfrf}. */
export interface ModalfrfOptions {
  /** Number of samples that two segments share (default 0). */
  overlap?: number;
  /** Quantity that the outputs measure: acceleration (default), velocity or displacement. */
  sensor?: 'acc' | 'vel' | 'dis';
  /**
   * `'H1'` (default) for noise in the outputs, `'H2'` for noise in the inputs, `'Hv'` for noise in
   * both. `'H2'` needs as many inputs as outputs, and `'Hv'` one input.
   */
  estimator?: 'H1' | 'H2' | 'Hv';
}

/** Result of {@link modalfrf}. */
export interface ModalfrfResult {
  /** Receptance (displacement per force): `frf[k][o][i]` at the frequency `k` from input `i` to output `o`. */
  frf: Complex[][][];
  /** Frequencies in Hz. */
  frequencies: number[];
  /** Multiple coherence between all inputs and the output `o`: `coherence[k][o]`. */
  coherence: number[][];
}

/** Columns of a signal matrix. */
function readChannels(fn: string, label: string, value: SignalChannels): number[][] {
  if (Array.isArray(value) && Array.isArray(value[0])) {
    const rows = value.map((r: unknown) => numberVector(fn, r));
    if (rows.some((r) => r.length !== rows[0].length || r.length === 0)) {
      throw new RangeError(`${fn}: the rows of ${label} must have the same length`);
    }
    return rows[0].map((_, j) =>
      finiteSignal(
        fn,
        rows.map((r) => r[j]),
        label
      )
    );
  }
  return [finiteSignal(fn, value, label)];
}

/**
 * Frequency-response functions for modal analysis, matching MATLAB `[frf, f, coh] = modalfrf(x, y,
 * fs, window)`. The result is the receptance: outputs that are accelerations or velocities are divided
 * by `-ω²` or `jω`. At frequency 0 that is not possible, and the value is `NaN`.
 *
 * With several inputs, the inputs must act at the same time and be linearly independent.
 *
 * @param x - Force: one signal, or a matrix with one column per input
 * @param y - Response: one signal, or a matrix with one column per output
 * @param fs - Sampling frequency in Hz
 * @param window - Segment length for a rectangular window, which suits an impact test, or the window
 * @param opts - {@link ModalfrfOptions}
 */
export function modalfrf(
  x: SignalChannels,
  y: SignalChannels,
  fs: number,
  window: number | SignalInput,
  opts?: ModalfrfOptions
): ModalfrfResult {
  const fn = 'modalfrf';
  const o = checkOptions(fn, opts, ['overlap', 'sensor', 'estimator']);
  const [inputs, outputs] = [readChannels(fn, 'x', x), readChannels(fn, 'y', y)];
  const n = inputs[0].length;
  if (outputs[0].length !== n) throw new RangeError(`${fn}: x and y must have the same length`);
  positiveNumber(fn, 'fs', fs);
  const w =
    typeof window === 'number'
      ? new Array<number>(integerInRange(fn, 'window', window, 2, n)).fill(1)
      : finiteSignal(fn, window, 'window', 2);
  const size = w.length;
  if (size > n) throw new RangeError(`${fn}: the window is longer than the signals`);
  const overlap = integerInRange(fn, 'overlap', o.overlap ?? 0, 0, size - 1);
  const sensor = oneOf(fn, 'sensor', o.sensor ?? 'acc', ['acc', 'vel', 'dis']);
  const estimator = oneOf(fn, 'estimator', o.estimator ?? 'H1', ['H1', 'H2', 'Hv']);
  const [ni, no] = [inputs.length, outputs.length];
  if (estimator === 'H2' && ni !== no) {
    throw new RangeError(`${fn}: the estimator H2 needs as many inputs as outputs`);
  }
  if (estimator === 'Hv' && ni !== 1)
    throw new RangeError(`${fn}: the estimator Hv needs one input`);
  const half = size >> 1;
  const channels = [...inputs, ...outputs];
  const m = channels.length;
  const segments = Math.floor((n - overlap) / (size - overlap));
  if (segments < ni) throw new RangeError(`${fn}: ${ni} inputs need at least ${ni} segments`);
  assertAllocSize(fn, [half + 1, m, m]);

  // Cross spectra G[a][b] = Σ A conj(B) of all channels
  const re = Array.from({ length: m * m }, () => new Float64Array(half + 1));
  const im = Array.from({ length: m * m }, () => new Float64Array(half + 1));
  for (let s = 0; s < segments; s++) {
    const start = s * (size - overlap);
    const spectra = channels.map((c) =>
      fftExactFloat64(Float64Array.from(w, (v, i) => v * c[start + i]))
    );
    for (let a = 0; a < m; a++) {
      for (let b = 0; b < m; b++) {
        const [A, B, r, i] = [spectra[a], spectra[b], re[a * m + b], im[a * m + b]];
        for (let k = 0; k <= half; k++) {
          r[k] += A.real[k] * B.real[k] + A.imag[k] * B.imag[k];
          i[k] += A.imag[k] * B.real[k] - A.real[k] * B.imag[k];
        }
      }
    }
  }
  const frequencies = Array.from({ length: half + 1 }, (_, k) => (k * fs) / size);
  const coherence: number[][] = [];
  const frf = frequencies.map((f, k) => {
    const g = (a: number, b: number): Complex => new Complex(re[a * m + b][k], im[a * m + b][k]);
    const block = (rows: number, r0: number, cols: number, c0: number): Complex[][] =>
      Array.from({ length: rows }, (_, a) =>
        Array.from({ length: cols }, (__, b) => g(a + r0, b + c0))
      );
    /** `P Q^-1` from the transposed system `Q' X' = P'`. */
    const rightDivide = (P: Complex[][], Q: Complex[][]): Complex[][] => {
      const flip = (M: Complex[][]): Complex[][] => M[0].map((_, j) => M.map((r) => r[j]));
      const X = solveComplexMatrixSystem(flip(Q), flip(P), fn);
      return X[0].map((_, j) => X.map((r) => new Complex(r[j].re, r[j].im)));
    };
    const yx = block(no, ni, ni, 0);
    const h1 = rightDivide(yx, block(ni, 0, ni, 0));
    let h = h1;
    if (estimator === 'H2') h = rightDivide(block(no, ni, no, ni), block(ni, 0, no, ni));
    if (estimator === 'Hv') {
      // Total least squares: geometric mean of H1 and H2 for equal relative noise
      h = h1.map(([v], a) => {
        const size1 = v.abs();
        const h2 = g(ni + a, ni + a).re / yx[a][0].abs();
        const ratio = size1 > 0 ? Math.sqrt(h2 / size1) : 1;
        return [new Complex(v.re * ratio, v.im * ratio)];
      });
    }
    coherence.push(
      h1.map((row, a) => {
        const explained = row.reduce((s, v, b) => s + v.re * yx[a][b].re + v.im * yx[a][b].im, 0);
        const total = g(ni + a, ni + a).re;
        return total > 0 ? Math.min(1, explained / total) : 0;
      })
    );
    const omega = 2 * Math.PI * f;
    if (sensor === 'dis') return h;
    return h.map((row) =>
      row.map((v) =>
        sensor === 'acc'
          ? new Complex(-v.re / omega ** 2, -v.im / omega ** 2)
          : new Complex(v.im / omega, -v.re / omega)
      )
    );
  });
  if (sensor !== 'dis') frf[0] = frf[0].map((r) => r.map(() => new Complex(NaN, NaN)));
  return { frf, frequencies, coherence };
}
