/**
 * Chirp z-transforms that are set up once and applied many times: `ChirpZTransform`
 * (`scipy.signal.CZT`) and `ZoomFFT`, with the functions `czt`, `zoomFft` and `cztPoints`.
 *
 * @packageDocumentation
 */
import { Complex } from '@danielsimonjr/mathts-core';
import { assertAllocSize, assertLoopOrder } from '../../shared/limits.js';
import {
  axisStrides,
  boxComplexND,
  normalizeSignalAxis,
  unwrapComplexND,
} from '../fft-axis-core.js';
import { toComplexRoot, type ComplexRootInput } from '../filters/filter-transforms.js';
import {
  checkOptions,
  finiteSignal,
  integerInRange,
  positiveNumber,
} from '../spectral/spectral-options.js';
import { fftExactFloat64 } from './fft-core-f64.js';

/** Options for {@link ChirpZTransform} and {@link czt}. */
export interface ChirpZOptions {
  /** Number of output points (default: the length of the input). */
  m?: number;
  /** Ratio between the points (default `exp(-2πi / m)`). */
  w?: ComplexRootInput;
  /** First point (default 1). */
  a?: ComplexRootInput;
}

/** Options for {@link ZoomFFT} and {@link zoomFft}. */
export interface ZoomFFTOptions {
  /** Number of output points (default: the length of the input). */
  m?: number;
  /** Sampling frequency (default 2, so that frequencies are fractions of the Nyquist frequency). */
  fs?: number;
  /** Whether the last frequency is an output point (default `false`). */
  endpoint?: boolean;
}

/** Logarithm of the modulus, and the angle, of a nonzero complex number. */
interface Polar {
  log: number;
  angle: number;
}

function polar(fn: string, name: string, value: ComplexRootInput): Polar {
  const c = toComplexRoot(value, fn);
  const size = Math.hypot(c.re, c.im);
  if (!(size > 0) || !Number.isFinite(size)) {
    throw new RangeError(`${fn}: ${name} must be finite and not zero`);
  }
  return { log: Math.log(size), angle: Math.atan2(c.im, c.re) };
}

/** Angle of `w^(k²/2)` or `w^k`; the default ratio `exp(-2πi/m)` is reduced with integers. */
type Phase = (k: number) => number;

/**
 * Chirp z-transform with a fixed input length and fixed points, matching `scipy.signal.CZT(n, m, w,
 * a)`. The points are `z_k = a w^-k`; the values are `X_k = Σ x_n z_k^-n`.
 *
 * The chirps and their Fourier transform are computed once by the constructor. On a circle
 * (`|w| = 1`) the transform takes `O((n + m) log(n + m))` operations (Bluestein); on a spiral, where
 * the factors of that method overflow, the values are computed point by point.
 *
 * @example
 * const transform = new ChirpZTransform(1000, { m: 200, w, a });
 * const X = transform.transform(x);
 */
export class ChirpZTransform {
  /** Input length. */
  readonly n: number;
  /** Number of output points. */
  readonly m: number;
  /** Ratio between the points. */
  readonly w: Complex;
  /** First point. */
  readonly a: Complex;

  readonly #ratio: Polar;
  readonly #start: Polar;
  readonly #linear: Phase;
  readonly #size: number = 0;
  readonly #chirp: { re: Float64Array; im: Float64Array };
  readonly #input: { re: Float64Array; im: Float64Array };
  readonly #kernel: { real: Float64Array; imag: Float64Array };

  constructor(n: number, options?: ChirpZOptions) {
    const fn = 'ChirpZTransform';
    const o = checkOptions(fn, options, ['m', 'w', 'a']);
    this.n = integerInRange(fn, 'n', n, 1);
    this.m = integerInRange(fn, 'm', o.m ?? n, 1);
    const { m } = this;
    assertAllocSize(fn, [n + m]);
    const plain = o.w === undefined;
    this.#ratio = plain
      ? { log: 0, angle: (-2 * Math.PI) / m }
      : polar(fn, 'w', o.w as ComplexRootInput);
    this.#start = polar(fn, 'a', o.a ?? 1);
    this.w = Complex.fromPolar(Math.exp(this.#ratio.log), this.#ratio.angle);
    this.a = toComplexRoot(o.a ?? 1, fn);
    const { angle } = this.#ratio;
    const quadratic: Phase = plain
      ? (k) => (-Math.PI * Number((BigInt(k) * BigInt(k)) % BigInt(2 * m))) / m
      : (k) => (angle * k * k) / 2;
    this.#linear = plain ? (k) => (-2 * Math.PI * (k % m)) / m : (k) => angle * k;

    const empty = new Float64Array(0);
    this.#chirp = { re: empty, im: empty };
    this.#input = { re: empty, im: empty };
    this.#kernel = { real: empty, imag: empty };
    if (Math.abs(this.#ratio.log) >= 1e-15) return;

    let size = 1;
    while (size < n + m - 1) size *= 2;
    this.#size = size;
    this.#chirp = { re: new Float64Array(m), im: new Float64Array(m) };
    this.#input = { re: new Float64Array(n), im: new Float64Array(n) };
    const re = new Float64Array(size);
    const im = new Float64Array(size);
    for (let k = 0; k < Math.max(n, m); k++) {
      const [c, s] = [Math.cos(quadratic(k)), Math.sin(quadratic(k))];
      if (k < m) {
        this.#chirp.re[k] = c;
        this.#chirp.im[k] = s;
        re[k] = c;
        im[k] = -s;
      }
      if (k > 0 && k < n) {
        re[size - k] = c;
        im[size - k] = -s;
      }
      if (k < n) {
        const scale = Math.exp(-this.#start.log * k);
        const turn = quadratic(k) - this.#start.angle * k;
        this.#input.re[k] = scale * Math.cos(turn);
        this.#input.im[k] = scale * Math.sin(turn);
      }
    }
    this.#kernel = fftExactFloat64(re, im);
  }

  /** The points `a w^-k` at which the transform is computed. */
  points(): Complex[] {
    return Array.from({ length: this.m }, (_, k) =>
      Complex.fromPolar(
        Math.exp(this.#start.log - k * this.#ratio.log),
        this.#start.angle - this.#linear(k)
      )
    );
  }

  /**
   * Transform a vector, or an N-D array along one axis.
   *
   * @param x - Real or complex data with the length `n` along the axis
   * @param axis - Axis (default the last one)
   * @returns `Complex` values with the length `m` along the axis
   */
  transform(x: readonly ComplexRootInput[] | Float64Array, axis?: number): Complex[];
  transform(x: unknown, axis?: number): unknown[];
  transform(x: unknown, axis = -1): unknown[] {
    const fn = 'ChirpZTransform.transform';
    const data = unwrapComplexND(fn, x);
    const ax = normalizeSignalAxis(fn, axis, data.shape.length);
    const { outer, axisLen, inner } = axisStrides(data.shape, ax);
    if (axisLen !== this.n) {
      throw new RangeError(`${fn}: the transform has the length ${this.n}, not ${axisLen}`);
    }
    const shape = data.shape.slice();
    shape[ax] = this.m;
    assertAllocSize(fn, shape);
    const total = outer * this.m * inner;
    const out = { shape, re: new Float64Array(total), im: new Float64Array(total) };
    const re = new Float64Array(this.n);
    const im = new Float64Array(this.n);
    for (let i = 0; i < outer; i++) {
      for (let j = 0; j < inner; j++) {
        for (let k = 0; k < this.n; k++) {
          re[k] = data.re[(i * this.n + k) * inner + j];
          im[k] = data.im[(i * this.n + k) * inner + j];
        }
        const y = this.#size > 0 ? this.#bluestein(re, im) : this.#direct(re, im);
        for (let k = 0; k < this.m; k++) {
          out.re[(i * this.m + k) * inner + j] = y.re[k];
          out.im[(i * this.m + k) * inner + j] = y.im[k];
        }
      }
    }
    return boxComplexND(out, (r, s) => new Complex(r, s));
  }

  #bluestein(re: Float64Array, im: Float64Array): { re: Float64Array; im: Float64Array } {
    const { n, m } = this;
    const size = this.#size;
    const xr = new Float64Array(size);
    const xi = new Float64Array(size);
    const input = this.#input;
    for (let k = 0; k < n; k++) {
      xr[k] = re[k] * input.re[k] - im[k] * input.im[k];
      xi[k] = re[k] * input.im[k] + im[k] * input.re[k];
    }
    const X = fftExactFloat64(xr, xi);
    const K = this.#kernel;
    for (let k = 0; k < size; k++) {
      xr[k] = X.real[k] * K.real[k] - X.imag[k] * K.imag[k];
      xi[k] = X.real[k] * K.imag[k] + X.imag[k] * K.real[k];
    }
    const y = fftExactFloat64(xr, xi, true);
    const out = { re: new Float64Array(m), im: new Float64Array(m) };
    const chirp = this.#chirp;
    for (let k = 0; k < m; k++) {
      out.re[k] = y.real[k] * chirp.re[k] - y.imag[k] * chirp.im[k];
      out.im[k] = y.real[k] * chirp.im[k] + y.imag[k] * chirp.re[k];
    }
    return out;
  }

  /** Horner's scheme in `1 / z_k`. */
  #direct(re: Float64Array, im: Float64Array): { re: Float64Array; im: Float64Array } {
    const { n, m } = this;
    assertLoopOrder('ChirpZTransform', 'n * m', n * m, 500_000_000);
    const out = { re: new Float64Array(m), im: new Float64Array(m) };
    for (let k = 0; k < m; k++) {
      const size = Math.exp(this.#ratio.log * k - this.#start.log);
      const angle = this.#linear(k) - this.#start.angle;
      const [c, s] = [size * Math.cos(angle), size * Math.sin(angle)];
      let [p, q] = [0, 0];
      for (let i = n - 1; i >= 0; i--) [p, q] = [p * c - q * s + re[i], p * s + q * c + im[i]];
      out.re[k] = p;
      out.im[k] = q;
    }
    return out;
  }
}

/**
 * Discrete Fourier transform on a part of the frequency axis, matching `scipy.signal.ZoomFFT(n, fn,
 * m, fs, endpoint)`.
 *
 * @example
 * const zoom = new ZoomFFT(1000, [10, 20], { m: 100, fs: 1000 });
 * const X = zoom.transform(x); // at 10, 10.1, ..., 19.9 Hz
 */
export class ZoomFFT extends ChirpZTransform {
  /** First frequency. */
  readonly f1: number;
  /** Last frequency. */
  readonly f2: number;
  /** Sampling frequency. */
  readonly fs: number;

  /**
   * Make a transform that zooms into one band.
   *
   * @param n - Input length
   * @param band - Frequencies `[f1, f2]`, or `f2` alone for `[0, f2]`
   * @param options - {@link ZoomFFTOptions}
   */
  constructor(n: number, band: number | readonly number[], options?: ZoomFFTOptions) {
    const fn = 'ZoomFFT';
    const o = checkOptions(fn, options, ['m', 'fs', 'endpoint']);
    const range = typeof band === 'number' ? finiteSignal(fn, [0, band]) : finiteSignal(fn, band);
    if (range.length !== 2) throw new RangeError(`${fn}: the band must be f2 or [f1, f2]`);
    const [f1, f2] = range;
    const fs = positiveNumber(fn, 'fs', o.fs ?? 2);
    const m = integerInRange(fn, 'm', o.m ?? integerInRange(fn, 'n', n, 1), 1);
    const endpoint = o.endpoint ?? false;
    if (typeof endpoint !== 'boolean') throw new TypeError(`${fn}: endpoint must be a boolean`);
    if (endpoint && m < 2) throw new RangeError(`${fn}: an end point needs at least 2 points`);
    const step = (f2 - f1) / (endpoint ? m - 1 : m) / fs;
    super(n, {
      m,
      w: Complex.fromPolar(1, -2 * Math.PI * step),
      a: Complex.fromPolar(1, (2 * Math.PI * f1) / fs),
    });
    this.f1 = f1;
    this.f2 = f2;
    this.fs = fs;
  }
}

/**
 * Chirp z-transform, matching `scipy.signal.czt(x, m, w, a, axis)`. For many signals of one length,
 * set up a {@link ChirpZTransform} once.
 *
 * @param x - Real or complex data
 * @param options - {@link ChirpZOptions}
 * @param axis - Axis of an N-D array (default the last one)
 */
export function czt(
  x: readonly ComplexRootInput[] | Float64Array,
  options?: ChirpZOptions,
  axis?: number
): Complex[];
export function czt(x: unknown, options?: ChirpZOptions, axis?: number): unknown[];
export function czt(x: unknown, options?: ChirpZOptions, axis = -1): unknown[] {
  const { shape } = unwrapComplexND('czt', x);
  const n = shape[normalizeSignalAxis('czt', axis, shape.length)];
  return new ChirpZTransform(n, options).transform(x, axis);
}

/**
 * Discrete Fourier transform on the frequencies of a band, matching `scipy.signal.zoom_fft(x, fn, m,
 * fs, endpoint, axis)`.
 *
 * @param x - Real or complex data
 * @param band - Frequencies `[f1, f2]`, or `f2` alone for `[0, f2]`
 * @param options - {@link ZoomFFTOptions}
 * @param axis - Axis of an N-D array (default the last one)
 */
export function zoomFft(
  x: readonly ComplexRootInput[] | Float64Array,
  band: number | readonly number[],
  options?: ZoomFFTOptions,
  axis?: number
): Complex[];
export function zoomFft(
  x: unknown,
  band: number | readonly number[],
  options?: ZoomFFTOptions,
  axis?: number
): unknown[];
export function zoomFft(
  x: unknown,
  band: number | readonly number[],
  options?: ZoomFFTOptions,
  axis = -1
): unknown[] {
  const { shape } = unwrapComplexND('zoomFft', x);
  const n = shape[normalizeSignalAxis('zoomFft', axis, shape.length)];
  return new ZoomFFT(n, band, options).transform(x, axis);
}

/**
 * Points `a w^-k` at which a chirp z-transform is computed, matching
 * `scipy.signal.czt_points(m, w, a)`.
 *
 * @param m - Number of points
 * @param w - Ratio between the points (default `exp(-2πi / m)`)
 * @param a - First point (default 1)
 */
export function cztPoints(m: number, w?: ComplexRootInput, a?: ComplexRootInput): Complex[] {
  return new ChirpZTransform(1, { m, w, a }).points();
}
