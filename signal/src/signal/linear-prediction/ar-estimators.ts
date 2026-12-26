/**
 * Autoregressive estimators that do not window the signal: Burg (`arburg`, Mathcad `burg`),
 * covariance (`arcov`) and modified covariance (`armcov`), and the power spectral densities of
 * all four AR estimators (`pburg`, `pcov`, `pmcov`, `pyulear`).
 *
 * @packageDocumentation
 */
import { lstsq } from '@danielsimonjr/mathts-matrix';
import { fftExactFloat64 } from '../transforms/fft-core-f64.js';
import { frequencyBins, sideFactor } from '../spectral/averaged-spectrum.js';
import {
  checkOptions,
  sumOfProducts,
  finiteSignal,
  integerInRange,
  positiveNumber,
  type SignalInput,
} from '../spectral/spectral-options.js';
import type { PowerSpectrumResult } from '../spectral/welch-estimates.js';
import { raiseOrder, yuleWalker, type ArModel, type LpcResult } from './levinson-durbin.js';

/** Options for {@link pburg}, {@link pcov}, {@link pmcov} and {@link pyulear}. */
export interface ArSpectrumOptions {
  /** Sample rate in Hz (default 1). MATLAB without a sample rate is `2 * Math.PI`. */
  fs?: number;
  /** Number of DFT points (default 256). */
  nfft?: number;
  /** One-sided density (default `true`), or all `nfft` bins in DFT order. */
  onesided?: boolean;
}

function burgModel(fn: string, x: unknown, p: unknown, minOrder: number): ArModel {
  const samples = finiteSignal(fn, x);
  const n = samples.length;
  const order = integerInRange(fn, 'p', p, minOrder, n - 1);
  const forward = samples.slice();
  const backward = samples.slice();
  let a = [1];
  let e = sumOfProducts(samples, samples) / n;
  const k: number[] = [];
  for (let m = 1; m <= order; m++) {
    let cross = 0;
    let energy = 0;
    for (let i = m; i < n; i++) {
      cross += forward[i] * backward[i - 1];
      energy += forward[i] ** 2 + backward[i - 1] ** 2;
    }
    const km = energy === 0 ? 0 : (-2 * cross) / energy;
    for (let i = n - 1; i >= m; i--) {
      const f = forward[i];
      const b = backward[i - 1];
      forward[i] = f + km * b;
      backward[i] = b + km * f;
    }
    a = raiseOrder(a, km);
    e *= 1 - km * km;
    k.push(km);
  }
  return { a, e, k };
}

/**
 * Autoregressive model by Burg's method — MATLAB `arburg`. It minimizes the sum of the forward
 * and backward prediction errors under the Levinson recursion, so the model is stable.
 *
 * @param x - Real signal
 * @param p - Model order, less than the signal length
 * @returns `{ a, e, k }` with `a[0] = 1`
 */
export function arburg(x: SignalInput, p: number): ArModel {
  return burgModel('arburg', x, p, 0);
}

/**
 * Coefficients of the order-`n` linear predictor by Burg's method — PTC Mathcad `burg(v, n)`.
 * The result is the prediction-error filter, so element 0 is always 1.
 *
 * @param v - Real signal
 * @param n - Order, `1 <= n < v.length`
 * @returns `[1, a1, ..., an]`
 */
export function burg(v: SignalInput, n: number): number[] {
  return burgModel('burg', v, n, 1).a;
}

/** Least-squares predictor on the rows `[x[i], x[i-1], ..., x[i-p]]` (and their reversals). */
function covarianceModel(fn: string, x: unknown, p: unknown, modified: boolean): LpcResult {
  const samples = finiteSignal(fn, x);
  const n = samples.length;
  const order = integerInRange(
    fn,
    'p',
    p,
    0,
    Math.floor((modified ? 2 * n : n) / (modified ? 3 : 2))
  );
  const rows: number[][] = [];
  for (let i = order; i < n; i++) {
    rows.push(Array.from({ length: order + 1 }, (_, j) => samples[i - j]));
  }
  if (modified) rows.push(...rows.map((row) => row.slice().reverse()));
  const target = rows.map((row) => row[0]);
  const solution =
    order === 0
      ? []
      : lstsq(
          rows.map((row) => row.slice(1)),
          target.map((v) => -v)
        );
  const a = [1, ...solution];
  const e = rows.reduce((sum, row) => sum + sumOfProducts(row, a) ** 2, 0) / rows.length;
  return { a, e };
}

/**
 * Autoregressive model by the covariance method — MATLAB `arcov`: least-squares forward
 * prediction with no assumption about samples outside the signal. The model can be unstable.
 *
 * @param x - Real signal
 * @param p - Model order, at most half the signal length
 * @returns `{ a, e }` with `a[0] = 1`
 */
export function arcov(x: SignalInput, p: number): LpcResult {
  return covarianceModel('arcov', x, p, false);
}

/**
 * Autoregressive model by the modified covariance method — MATLAB `armcov`: least squares over
 * the forward and the backward prediction errors. The model can be unstable.
 *
 * @param x - Real signal
 * @param p - Model order, at most two thirds of the signal length
 * @returns `{ a, e }` with `a[0] = 1`
 */
export function armcov(x: SignalInput, p: number): LpcResult {
  return covarianceModel('armcov', x, p, true);
}

/** Density `e / (fs |A(f)|²)` of an all-pole model. */
function arDensity(
  fn: string,
  model: LpcResult,
  opts: ArSpectrumOptions | undefined
): PowerSpectrumResult {
  const o = checkOptions(fn, opts, ['fs', 'nfft', 'onesided']);
  const fs = positiveNumber(fn, 'fs', o.fs ?? 1);
  const nfft = integerInRange(fn, 'nfft', o.nfft ?? 256, 1);
  const onesided = o.onesided ?? true;
  // A filter longer than nfft wraps: its samples on the nfft-point grid are the same.
  const wrapped = new Float64Array(nfft);
  model.a.forEach((v, i) => (wrapped[i % nfft] += v));
  const A = fftExactFloat64(wrapped, new Float64Array(nfft), false);
  const frequencies = frequencyBins(nfft, fs, onesided);
  const psd = frequencies.map(
    (_, k) => (sideFactor(k, nfft, onesided) * model.e) / (fs * (A.real[k] ** 2 + A.imag[k] ** 2))
  );
  return { psd, frequencies };
}

/**
 * Power spectral density of the Burg model of `x` — MATLAB `pburg`.
 *
 * @param x - Real signal
 * @param p - Model order
 * @param opts - {@link ArSpectrumOptions}
 * @returns `{ psd, frequencies }`
 */
export function pburg(x: SignalInput, p: number, opts?: ArSpectrumOptions): PowerSpectrumResult {
  return arDensity('pburg', burgModel('pburg', x, p, 0), opts);
}

/**
 * Power spectral density of the covariance-method model of `x` — MATLAB `pcov`.
 *
 * @param x - Real signal
 * @param p - Model order
 * @param opts - {@link ArSpectrumOptions}
 * @returns `{ psd, frequencies }`
 */
export function pcov(x: SignalInput, p: number, opts?: ArSpectrumOptions): PowerSpectrumResult {
  return arDensity('pcov', covarianceModel('pcov', x, p, false), opts);
}

/**
 * Power spectral density of the modified-covariance model of `x` — MATLAB `pmcov`.
 *
 * @param x - Real signal
 * @param p - Model order
 * @param opts - {@link ArSpectrumOptions}
 * @returns `{ psd, frequencies }`
 */
export function pmcov(x: SignalInput, p: number, opts?: ArSpectrumOptions): PowerSpectrumResult {
  return arDensity('pmcov', covarianceModel('pmcov', x, p, true), opts);
}

/**
 * Power spectral density of the Yule-Walker model of `x` — MATLAB `pyulear`.
 *
 * @param x - Real signal
 * @param p - Model order
 * @param opts - {@link ArSpectrumOptions}
 * @returns `{ psd, frequencies }`
 */
export function pyulear(x: SignalInput, p: number, opts?: ArSpectrumOptions): PowerSpectrumResult {
  const order = integerInRange('pyulear', 'p', p, 0);
  return arDensity('pyulear', yuleWalker('pyulear', x, order), opts);
}
