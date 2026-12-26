/**
 * Minimum-phase spectral factor of a linear-phase FIR filter (`firminphase`).
 *
 * @packageDocumentation
 */
import { NumericError } from '@danielsimonjr/mathts-core/internal';
import { solveLeastSquaresQR } from '../../numeric/splines-and-interpolation/helpers.js';
import { finiteSignal, integerInRange, type SignalInput } from '../spectral/spectral-options.js';
import { fftExactFloat64 } from '../transforms/fft-core-f64.js';
import { refinedMaxima } from './amplitude-minimax.js';

/** `A(f) = r[0] + 2 Σ r[k] cos(π k f)`. */
export function zeroPhaseAmplitude(r: readonly number[], f: number): number {
  let s = r[0];
  for (let k = 1; k < r.length; k++) s += 2 * r[k] * Math.cos(Math.PI * k * f);
  return s;
}

/** Zero of the derivative of the amplitude near `f`. */
function stationaryPoint(r: readonly number[], f: number): number {
  let x = f;
  for (let i = 0; i < 20; i++) {
    let d1 = 0;
    let d2 = 0;
    for (let k = 1; k < r.length; k++) {
      d1 -= k * r[k] * Math.sin(Math.PI * k * x);
      d2 -= Math.PI * k * k * r[k] * Math.cos(Math.PI * k * x);
    }
    const step = d2 === 0 ? 0 : d1 / d2;
    x -= step;
    if (Math.abs(step) < 1e-16) break;
  }
  return Math.abs(x - f) < 1 / r.length ? x : f;
}

/** A zero (or a conjugate pair) of the factor on the unit circle, at the angle `π f`. */
interface CircleZero {
  f: number;
  zeros: 1 | 2;
}

/**
 * First `n` samples of `conv(circle, p)`, where `p` is the minimum-phase sequence whose squared
 * magnitude is `power(f)`, from the cepstrum. The values are a start for {@link refine}.
 */
function cepstralFactor(
  power: (f: number) => number,
  circle: readonly CircleZero[],
  n: number
): number[] {
  let size = 1024;
  while (size < 64 * n) size *= 2;
  const log = new Float64Array(size);
  for (let k = 0; k <= size / 2; k++) {
    log[k] = 0.5 * Math.log(power((2 * k) / size));
    if (k > 0) log[size - k] = log[k];
  }
  const cepstrum = fftExactFloat64(log, undefined, true).real;
  const causal = new Float64Array(size);
  causal[0] = cepstrum[0];
  for (let k = 1; k < size / 2; k++) causal[k] = 2 * cepstrum[k];
  causal[size / 2] = cepstrum[size / 2];
  const spectrum = fftExactFloat64(causal);
  const re = new Float64Array(size);
  const im = new Float64Array(size);
  for (let k = 0; k < size; k++) {
    const m = Math.exp(spectrum.real[k]);
    re[k] = m * Math.cos(spectrum.imag[k]);
    im[k] = m * Math.sin(spectrum.imag[k]);
    const [c, d] = [Math.cos((2 * Math.PI * k) / size), Math.sin((2 * Math.PI * k) / size)];
    for (const { f, zeros } of circle) {
      // 1 ∓ z^-1, or 1 - 2 cos(π f) z^-1 + z^-2 = 2 z^-1 (cos w - cos(π f))
      const sign = f === 0 ? 1 : -1;
      const v = 2 * (c - Math.cos(Math.PI * f));
      const [p, q] = zeros === 1 ? [1 - sign * c, sign * d] : [v * c, -v * d];
      [re[k], im[k]] = [re[k] * p - im[k] * q, re[k] * q + im[k] * p];
    }
  }
  return Array.from(fftExactFloat64(re, im, true).real.subarray(0, n));
}

/**
 * Minimum-phase factor of a linear-phase FIR filter, matching MATLAB `firminphase(b, nz)`: the filter
 * `h` of half the order with `conv(h, flip(h)) = b`, whose zeros are all inside or on the unit circle.
 *
 * The amplitude of `b` must not be negative. Its zeros on the unit circle are double; they are found
 * as the minima of the amplitude and divided out, so that they do not spoil the accuracy of the rest.
 *
 * @param b - Symmetric coefficients of even order with a non-negative amplitude
 * @param nz - Number of zeros of the result on the unit circle (default: the minima of the amplitude
 *   that are 0 to rounding error)
 * @throws RangeError if `b` is not symmetric or its amplitude is negative
 */
export function firminphase(b: SignalInput, nz?: number): number[] {
  const fn = 'firminphase';
  const taps = finiteSignal(fn, b, 'b');
  const order = taps.length - 1;
  const size = Math.max(...taps.map(Math.abs));
  if (order % 2 !== 0) throw new RangeError(`${fn}: b must have an even order`);
  if (taps.some((v, i) => Math.abs(v - taps[order - i]) > 1e-10 * size)) {
    throw new RangeError(`${fn}: b must be symmetric`);
  }
  if (nz !== undefined) integerInRange(fn, 'nz', nz, 0, order / 2);
  const m = order / 2;
  const r = Array.from({ length: m + 1 }, (_, k) => (taps[m + k] + taps[m - k]) / 2);
  if (m === 0) {
    if (r[0] < 0) throw new RangeError(`${fn}: the amplitude of b must not be negative`);
    return [Math.sqrt(r[0])];
  }
  const total = Math.abs(r[0]) + 2 * r.slice(1).reduce((s, v) => s + Math.abs(v), 0);

  // Minima of the amplitude: at the ends (single zeros of the factor) and between (pairs).
  const minima: (CircleZero & { value: number })[] = [];
  const amplitude = (f: number): number => zeroPhaseAmplitude(r, f);
  const step = 1 / (16 * (m + 1));
  for (const f of refinedMaxima((v) => -amplitude(v), 0, 1, step)) {
    const at = stationaryPoint(r, f);
    minima.push({ f: at, value: amplitude(at), zeros: 2 });
  }
  for (const f of [0, 1]) {
    if (amplitude(f) < amplitude(Math.abs(f - step)))
      minima.push({ f, value: amplitude(f), zeros: 1 });
  }
  if (minima.some((v) => v.value < -1e-9 * total)) {
    throw new RangeError(`${fn}: the amplitude of b must not be negative`);
  }
  minima.sort((p, q) => p.value - q.value);
  const chosen: typeof minima = [];
  let left = nz ?? 0;
  for (const v of minima) {
    if (nz === undefined ? v.value <= 1e-10 * total : left >= v.zeros) {
      chosen.push(v);
      left -= v.zeros;
    }
  }
  if (nz !== undefined && left !== 0) {
    throw new RangeError(`${fn}: the amplitude of b has no ${nz} zeros on the unit circle`);
  }

  // The factor is the product of the zeros on the unit circle and of a filter with the power
  // A(f) / |circle(f)|². Next to a zero, both are 0 up to rounding: take the values on its sides.
  const near = 1 / (64 * (m + 1));
  const quotient = (f: number): number => {
    let p = Math.max(amplitude(f), 1e-17 * total);
    for (const v of chosen) {
      const d = 2 * (Math.cos(Math.PI * f) - Math.cos(Math.PI * v.f));
      p /= v.zeros === 1 ? Math.abs(d) : d * d;
    }
    return p;
  };
  const power = (f: number): number => {
    const zero = chosen.find((v) => Math.abs(v.f - f) < near);
    if (zero === undefined) return quotient(f);
    const [l, u] = [zero.f - near, zero.f + near].map((v) => Math.abs(v > 1 ? 2 - v : v));
    return Math.sqrt(quotient(l) * quotient(u));
  };
  return refine(fn, r, chosen, cepstralFactor(power, chosen, m + 1), total);
}

/**
 * Newton iteration for `conv(h, flip(h)) = b`. The equations for the values of the factor at its
 * zeros on the unit circle join the linear system, which without them is singular there.
 */
function refine(
  fn: string,
  r: readonly number[],
  circle: readonly CircleZero[],
  start: readonly number[],
  total: number
): number[] {
  const n = r.length;
  const values = circle.flatMap(({ f, zeros }) => {
    const row = (g: (x: number) => number): number[] =>
      Array.from({ length: n }, (_, k) => g(Math.PI * k * f));
    return zeros === 1 ? [row(Math.cos)] : [row(Math.cos), row(Math.sin)];
  });
  const residual = (h: readonly number[]): number[] => [
    ...r.map((x, k) => {
      let s = x;
      for (let j = 0; j + k < n; j++) s -= h[j] * h[j + k];
      return s;
    }),
    ...values.map((row) => -row.reduce((s, v, k) => s + v * h[k], 0)),
  ];
  const size = (v: readonly number[]): number => Math.max(...v.map(Math.abs));
  let h = start.slice();
  let rest = residual(h);
  for (let i = 0; i < 40; i++) {
    const at = (k: number): number => (k >= 0 && k < n ? h[k] : 0);
    const matrix = [...r.map((_, k) => h.map((__, j) => at(j + k) + at(j - k))), ...values];
    const step = solveLeastSquaresQR(matrix, rest, fn);
    const next = h.map((v, j) => v + step[j]);
    const left = residual(next);
    if (!(size(left) < size(rest))) break;
    [h, rest] = [next, left];
  }
  if (size(rest) > 1e-8 * Math.max(total, 1)) {
    throw new NumericError(`${fn}: the factorization did not converge; check the number nz`);
  }
  return h;
}
