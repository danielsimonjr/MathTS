/**
 * The chirp z-transform on a general spiral (Wolfram `DiscreteChirpZTransform`, `scipy.signal.czt`).
 *
 * @packageDocumentation
 */

import { assertAllocSize, assertLoopOrder } from '../../shared/limits.js';
import { unwrapComplexND } from '../nd-fft-core.js';
import { fftExactFloat64 } from './fft-core-f64.js';

/** A complex number as a pair of parts, or a real number. */
export type SpiralNumber = number | { readonly re: number; readonly im: number };

/** Options of {@link DiscreteChirpZTransform}. */
export interface ChirpSpiralOptions {
  /** Number of output points (default: the length of the input). */
  points?: number;
  /** Ratio between the points (default `exp(-2*pi*i/points)`). */
  ratio?: SpiralNumber;
  /** The first point (default 1). */
  start?: SpiralNumber;
}

function polar(z: SpiralNumber, caller: string, what: string): { log: number; angle: number } {
  const [re, im] = typeof z === 'number' ? [z, 0] : [z?.re, z?.im];
  if (typeof re !== 'number' || typeof im !== 'number') {
    throw new TypeError(`${caller}: the ${what} must be a number or { re, im }`);
  }
  if (!Number.isFinite(re) || !Number.isFinite(im) || (re === 0 && im === 0)) {
    throw new RangeError(`${caller}: the ${what} must be finite and not zero`);
  }
  return { log: Math.log(Math.hypot(re, im)), angle: Math.atan2(im, re) };
}

/**
 * Values of the z-transform `X(z) = sum x[k]*z^(-k)` at the points `z_j = start*ratio^(-j)`, the
 * convention of `scipy.signal.czt` and MATLAB `czt`. The defaults give the discrete Fourier
 * transform.
 *
 * @param data - Real or complex vector (`Complex[]` or `{ re, im }`)
 * @param options - Number of points, ratio and first point
 * @returns Real and imaginary parts
 *
 * @example
 * DiscreteChirpZTransform([1, 2, 3, 4]);
 * // => { re: [10, -2, -2, -2], im: [0, 2, 0, -2] } (the Fourier transform)
 */
export function DiscreteChirpZTransform(
  data: unknown,
  options: ChirpSpiralOptions = {}
): { re: number[]; im: number[] } {
  const caller = 'DiscreteChirpZTransform';
  const { shape, re, im } = unwrapComplexND(caller, data);
  if (shape.length !== 1) throw new RangeError(`${caller}: give a vector`);
  const n = shape[0];
  const m = options.points ?? n;
  if (!Number.isInteger(m) || m < 0) {
    throw new RangeError(`${caller}: points must be a non-negative integer`);
  }
  assertAllocSize(caller, [m]);
  if (n === 0 || m === 0) return { re: new Array(m).fill(0), im: new Array(m).fill(0) };
  const start = polar(options.start ?? 1, caller, 'start');
  const plain = options.ratio === undefined;
  const ratio = plain
    ? { log: 0, angle: (-2 * Math.PI) / m }
    : polar(options.ratio ?? 1, caller, 'ratio');
  // On a circle the method of Bluestein is exact to rounding; on a spiral its factors grow like
  // ratio^(k^2/2), so the polynomial is evaluated point by point there.
  if (Math.abs(ratio.log) < 1e-15 && n * m > 4096)
    return bluestein(re, im, m, start, ratio.angle, plain);
  assertLoopOrder(caller, 'data length * points', n * m, 500_000_000);
  const out = { re: new Array<number>(m), im: new Array<number>(m) };
  for (let j = 0; j < m; j++) {
    // 1/z_j; the default angles are reduced with integers.
    const size = Math.exp(ratio.log * j - start.log);
    const angle = plain ? (-2 * Math.PI * j) / m - start.angle : ratio.angle * j - start.angle;
    const [c, s] = [size * Math.cos(angle), size * Math.sin(angle)];
    let [a, b] = [0, 0];
    for (let k = n - 1; k >= 0; k--) [a, b] = [a * c - b * s + re[k], a * s + b * c + im[k]];
    out.re[j] = a;
    out.im[j] = b;
  }
  return out;
}

function bluestein(
  re: Float64Array,
  im: Float64Array,
  m: number,
  start: { log: number; angle: number },
  angle: number,
  plain: boolean
): { re: number[]; im: number[] } {
  const n = re.length;
  // k^2/2 times the angle; the default angle is -2*pi/m, so k^2 is reduced modulo 2m.
  const half = (k: number): number =>
    plain ? (-Math.PI * Number((BigInt(k) * BigInt(k)) % BigInt(2 * m))) / m : (angle * k * k) / 2;
  let size = 1;
  while (size < n + m - 1) size *= 2;
  const [ar, ai, br, bi] = Array.from({ length: 4 }, () => new Float64Array(size));
  for (let k = 0; k < n; k++) {
    const r = Math.exp(-start.log * k);
    const t = half(k) - start.angle * k;
    const [c, s] = [r * Math.cos(t), r * Math.sin(t)];
    ar[k] = re[k] * c - im[k] * s;
    ai[k] = re[k] * s + im[k] * c;
  }
  for (let k = 0; k < Math.max(n, m); k++) {
    const [c, s] = [Math.cos(half(k)), -Math.sin(half(k))];
    if (k < m) [br[k], bi[k]] = [c, s];
    if (k > 0 && k < n) [br[size - k], bi[size - k]] = [c, s];
  }
  const A = fftExactFloat64(ar, ai);
  const B = fftExactFloat64(br, bi);
  for (let k = 0; k < size; k++) {
    [ar[k], ai[k]] = [
      A.real[k] * B.real[k] - A.imag[k] * B.imag[k],
      A.real[k] * B.imag[k] + A.imag[k] * B.real[k],
    ];
  }
  const y = fftExactFloat64(ar, ai, true);
  const out = { re: new Array<number>(m), im: new Array<number>(m) };
  for (let j = 0; j < m; j++) {
    const [c, s] = [Math.cos(half(j)), Math.sin(half(j))];
    out.re[j] = y.real[j] * c - y.imag[j] * s;
    out.im[j] = y.real[j] * s + y.imag[j] * c;
  }
  return out;
}
