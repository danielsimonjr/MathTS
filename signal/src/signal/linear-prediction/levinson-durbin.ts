/**
 * Levinson-Durbin recursion and its relatives: `levinson`, `rlevinson`, `schurrc`, `lpc`,
 * `aryule` (MATLAB Signal Processing Toolbox) and `yulew` (PTC Mathcad).
 *
 * Conventions for the whole folder, as MATLAB has them: the prediction-error filter is
 * `A(z) = 1 + a[1] z^-1 + ... + a[p] z^-p`, so the prediction of `x[n]` is
 * `-(a[1] x[n-1] + ... + a[p] x[n-p])`; the reflection coefficient of order `m` is the last
 * coefficient of the order-`m` filter, `k[m-1] = a_m[m]`; all signals and coefficients are real.
 *
 * @packageDocumentation
 */
import { fftExactFloat64 } from '../transforms/fft-core-f64.js';
import { finiteSignal, integerInRange, type SignalInput } from '../spectral/spectral-options.js';

/** Autoregressive model: prediction-error filter, error power and reflection coefficients. */
export interface ArModel {
  /** Prediction-error filter `[1, a1, ..., ap]`. */
  a: number[];
  /** Power of the prediction error. */
  e: number;
  /** Reflection coefficients `[k1, ..., kp]`. */
  k: number[];
}

/** Prediction-error filter and the power of its error. */
export interface LpcResult {
  /** Prediction-error filter `[1, a1, ..., ap]`. */
  a: number[];
  /** Power of the prediction error (`g` of MATLAB `lpc`). */
  e: number;
}

/** Result of {@link rlevinson}. */
export interface RlevinsonResult {
  /** Autocorrelation at lags `0 .. p`. */
  r: number[];
  /**
   * Upper triangular matrix whose column `j` holds the order-`j` filter in reverse,
   * `[a_j[j], ..., a_j[1], 1, 0, ...]`. With `D = diag([r[0], ...e])` and `R = toeplitz(r)`,
   * `R^-1 = u D^-1 u^T`.
   */
  u: number[][];
  /** Reflection coefficients. */
  k: number[];
  /** Prediction-error power of the orders `1 .. p`. */
  e: number[];
}

/** Residual error and reflection coefficients of {@link schurrc}. */
export interface SchurRecursionResult {
  /** Reflection coefficients. */
  k: number[];
  /** Power of the prediction error of the last order. */
  e: number;
}

/** Order-raising step: `a_m = [a_{m-1}, 0] + k [0, reverse(a_{m-1})]`. */
export function raiseOrder(a: readonly number[], k: number): number[] {
  const m = a.length;
  return Array.from({ length: m + 1 }, (_, i) => (i < m ? a[i] : 0) + k * (i > 0 ? a[m - i] : 0));
}

/**
 * Levinson-Durbin recursion on checked input. An error power of exactly 0 means that the order so
 * far predicts the sequence exactly; the remaining coefficients are then 0.
 */
export function levinsonCore(r: ArrayLike<number>, p: number): ArModel {
  let a = [1];
  let e = r[0];
  const k: number[] = [];
  for (let m = 1; m <= p; m++) {
    let acc = 0;
    for (let j = 0; j < m; j++) acc += a[j] * r[m - j];
    const km = e === 0 ? 0 : -acc / e;
    a = raiseOrder(a, km);
    e *= 1 - km * km;
    k.push(km);
  }
  return { a, e, k };
}

function autocorrelation(fn: string, r: unknown): number[] {
  return finiteSignal(fn, r, 'r');
}

/**
 * Levinson-Durbin recursion: the order-`p` prediction-error filter of an autocorrelation
 * sequence — MATLAB `levinson`.
 *
 * @param r - Autocorrelation at the lags `0, 1, ...`; `r[0]` is the power
 * @param p - Order (default `r.length - 1`)
 * @returns `{ a, e, k }`
 * @example
 * levinson([1, 0.5, 0.25]); // { a: [1, -0.5, 0], e: 0.75, k: [-0.5, 0] }
 */
export function levinson(r: SignalInput, p?: number): ArModel {
  const lags = autocorrelation('levinson', r);
  const order = integerInRange('levinson', 'p', p ?? lags.length - 1, 0, lags.length - 1);
  return levinsonCore(lags, order);
}

/**
 * Reflection coefficients of an autocorrelation sequence by the Schur algorithm — MATLAB
 * `schurrc`. It computes no filter coefficients, and gives the `k` and `e` of {@link levinson}.
 *
 * @param r - Autocorrelation at the lags `0, 1, ...`
 * @returns `{ k, e }`
 */
export function schurrc(r: SignalInput): SchurRecursionResult {
  const lags = autocorrelation('schurrc', r);
  const p = lags.length - 1;
  // The two rows of the generator matrix: forward and backward gapped functions.
  const u = lags.slice();
  const v = lags.slice();
  const k: number[] = [];
  for (let m = 1; m <= p; m++) {
    const km = v[m - 1] === 0 ? 0 : -u[m] / v[m - 1];
    for (let n = p; n >= m; n--) {
      const un = u[n];
      const vn = v[n - 1];
      u[n] = un + km * vn;
      v[n] = vn + km * un;
    }
    k.push(km);
  }
  return { k, e: v[p] };
}

/** Lower the order of a monic filter by one. The caller rejects `|k| = 1`. */
export function lowerOrder(a: readonly number[]): number[] {
  const m = a.length - 1;
  const k = a[m];
  const scale = 1 / (1 - k * k);
  return Array.from({ length: m }, (_, i) => (a[i] - k * a[m - i]) * scale);
}

/** Read a prediction-error filter and scale it so that the first coefficient is 1. */
export function monicFilter(fn: string, a: unknown): number[] {
  const coefficients = finiteSignal(fn, a, 'a');
  if (coefficients[0] === 0) throw new RangeError(`${fn}: a[0] must not be 0`);
  return coefficients.map((v) => v / coefficients[0]);
}

/** Step-down recursion: every lower-order filter, index = order. */
export function stepDown(fn: string, a: readonly number[]): number[][] {
  const filters = [a.slice()];
  while (filters[0].length > 1) {
    const top = filters[0];
    const k = top[top.length - 1];
    if (Math.abs(k) === 1) {
      throw new RangeError(
        `${fn}: the reflection coefficient of order ${top.length - 1} is ${k}; the filter has no lower-order model`
      );
    }
    filters.unshift(lowerOrder(top));
  }
  return filters;
}

/**
 * Reverse Levinson-Durbin recursion: the autocorrelation sequence whose order-`p` filter is `a`
 * — MATLAB `rlevinson`.
 *
 * @param a - Prediction-error filter; it is scaled so that `a[0]` is 1
 * @param e - Power of its prediction error
 * @returns `{ r, u, k, e }` with the errors of all orders
 */
export function rlevinson(a: SignalInput, e: number): RlevinsonResult {
  const filter = monicFilter('rlevinson', a);
  if (typeof e !== 'number') throw new TypeError('rlevinson: e must be a number');
  if (!Number.isFinite(e)) throw new RangeError(`rlevinson: e must be finite (got ${e})`);
  const filters = stepDown('rlevinson', filter);
  const p = filter.length - 1;
  const k = filters.slice(1).map((f) => f[f.length - 1]);
  const errors = new Array<number>(p);
  let power = e;
  for (let m = p; m >= 1; m--) {
    errors[m - 1] = power;
    power /= 1 - k[m - 1] ** 2;
  }
  const r = [power];
  for (let m = 1; m <= p; m++) {
    // The normal equation of order m: r[m] = -k_m e_{m-1} - sum a_{m-1}[j] r[m-j].
    const previous = filters[m - 1];
    let acc = k[m - 1] * (m === 1 ? power : errors[m - 2]);
    for (let j = 1; j < m; j++) acc += previous[j] * r[m - j];
    r.push(-acc);
  }
  const u = Array.from({ length: p + 1 }, (_, i) =>
    Array.from({ length: p + 1 }, (_, j) => (i <= j ? filters[j][j - i] : 0))
  );
  return { r, u, k, e: errors };
}

/** Biased autocorrelation estimate `sum x[n] x[n+m] / N` at the lags `0 .. p`. */
export function biasedAutocorrelation(x: readonly number[], p: number): number[] {
  const n = x.length;
  // The direct sum is cheaper for few lags; the transform is exact for a zero-padded length.
  if ((p + 1) * n < 1 << 18) {
    return Array.from({ length: p + 1 }, (_, m) => {
      let s = 0;
      for (let i = 0; i + m < n; i++) s += x[i] * x[i + m];
      return s / n;
    });
  }
  const size = 2 ** Math.ceil(Math.log2(2 * n));
  const real = new Float64Array(size);
  real.set(x);
  const X = fftExactFloat64(real, new Float64Array(size), false);
  const power = X.real.map((v, i) => v * v + X.imag[i] * X.imag[i]);
  const r = fftExactFloat64(power, new Float64Array(size), true).real;
  return Array.from({ length: p + 1 }, (_, m) => r[m] / n);
}

/** Yule-Walker fit of a checked signal. */
export function yuleWalker(fn: string, x: unknown, p: number | undefined): ArModel {
  const samples = finiteSignal(fn, x);
  const order = integerInRange(fn, 'p', p ?? samples.length - 1, 0, samples.length - 1);
  return levinsonCore(biasedAutocorrelation(samples, order), order);
}

/**
 * Autoregressive model by the Yule-Walker (autocorrelation) method — MATLAB `aryule`.
 * The filter is always minimum phase.
 *
 * @param x - Real signal
 * @param p - Model order, less than the signal length
 * @returns `{ a, e, k }`
 */
export function aryule(x: SignalInput, p: number): ArModel {
  return yuleWalker('aryule', x, integerInRange('aryule', 'p', p, 0));
}

/**
 * Linear prediction filter by the autocorrelation method — MATLAB `lpc`. It is the filter of
 * {@link aryule}.
 *
 * @param x - Real signal
 * @param p - Order (default `x.length - 1`)
 * @returns `{ a, e }`; the error power `e` is the `g` of MATLAB
 */
export function lpc(x: SignalInput, p?: number): LpcResult {
  const { a, e } = yuleWalker('lpc', x, p);
  return { a, e };
}

/**
 * Coefficients of the order-`n` linear predictor by the Yule-Walker algorithm — PTC Mathcad
 * `yulew(v, n)`. The result is the prediction-error filter, so element 0 is always 1.
 *
 * @param v - Real signal
 * @param n - Order, `1 <= n < v.length`
 * @returns `[1, a1, ..., an]`
 */
export function yulew(v: SignalInput, n: number): number[] {
  return yuleWalker('yulew', v, integerInRange('yulew', 'n', n, 1)).a;
}
