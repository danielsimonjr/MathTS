/**
 * Two-dimensional analytic signal (`hilbert2`), matching `scipy.signal.hilbert2`.
 *
 * @packageDocumentation
 */
import { Complex } from '@danielsimonjr/mathts-core';
import {
  axisStrides,
  boxComplexND,
  normalizeSignalAxis,
  transformAxisComplex,
  unwrapRealND,
  type NdComplexBuffer,
} from '../nd-fft-core.js';
import { assertAllocSize } from '../../shared/limits.js';

/** Options for {@link hilbert2}. */
export interface Hilbert2Options {
  /** Number of Fourier components: one for both axes, or one per axis (default: the shape). */
  N?: number | readonly [number, number];
  /** The two axes of the transform (default `[-2, -1]`). */
  axes?: readonly [number, number];
}

/** Double the positive frequencies along `axis` and clear the negative ones. */
function keepPositive(buf: NdComplexBuffer, axis: number): void {
  const { outer, axisLen, inner } = axisStrides(buf.shape, axis);
  const half = (axisLen + 1) >> 1;
  for (let o = 0; o < outer; o++) {
    for (let k = 1; k < axisLen; k++) {
      const gain = k < half ? 2 : 0;
      const base = (o * axisLen + k) * inner;
      for (let i = base; i < base + inner; i++) {
        buf.re[i] *= gain;
        buf.im[i] *= gain;
      }
    }
  }
}

/**
 * Analytic signal of a real 2-D array, matching
 * `scipy.signal.hilbert2(x, N=None, axes=(-2, -1))`.
 *
 * The spectrum keeps the quadrant where both frequencies are non-negative: positive frequencies
 * are doubled per axis, and negative and Nyquist frequencies are cleared (SciPy 1.18.1).
 *
 * @param x - Real 2-D (or higher-rank) array; a 1-D array counts as one row
 * @param nOrOpts - Number of Fourier components, or `{ N?, axes? }`
 * @param axes - The two axes when the second argument is `N`
 * @returns Complex analytic signal as nested arrays
 */
export function hilbert2(
  x: readonly (readonly number[])[] | readonly number[],
  nOrOpts?: number | readonly [number, number] | Hilbert2Options,
  axes?: readonly [number, number]
): Complex[][];
export function hilbert2(
  x: unknown,
  nOrOpts?: number | readonly [number, number] | Hilbert2Options,
  axes?: readonly [number, number]
): unknown[];
export function hilbert2(
  x: unknown,
  nOrOpts?: number | readonly [number, number] | Hilbert2Options,
  axes?: readonly [number, number]
): unknown[] {
  const isPair = (v: unknown): v is readonly [number, number] => Array.isArray(v);
  const opts: Hilbert2Options =
    typeof nOrOpts === 'object' && nOrOpts !== null && !isPair(nOrOpts)
      ? nOrOpts
      : { N: nOrOpts, axes };
  const real = unwrapRealND('hilbert2', x);
  const shape = real.shape.length === 1 ? [1, real.shape[0]] : real.shape;
  if (real.data.length === 0) throw new RangeError('hilbert2: x must not be empty');

  const pair = opts.axes ?? [-2, -1];
  if (!Array.isArray(pair) || pair.length !== 2) {
    throw new RangeError('hilbert2: axes must hold two axes');
  }
  const ax = pair.map((a) => normalizeSignalAxis('hilbert2', a, shape.length));
  if (ax[0] === ax[1]) throw new RangeError('hilbert2: axes must hold two distinct axes');

  const N = opts.N ?? [shape[ax[0]], shape[ax[1]]];
  const lengths = typeof N === 'number' ? [N, N] : N;
  if (!Array.isArray(lengths) || lengths.length !== 2) {
    throw new TypeError('hilbert2: N must be a positive integer or a pair of them');
  }
  for (const n of lengths) {
    if (typeof n !== 'number') throw new TypeError(`hilbert2: N must be numeric (got ${typeof n})`);
    if (!Number.isInteger(n) || n < 1) {
      throw new RangeError(`hilbert2: N must be positive (got ${n})`);
    }
  }
  const outShape = shape.slice();
  outShape[ax[0]] = lengths[0];
  outShape[ax[1]] = lengths[1];
  assertAllocSize('hilbert2', outShape);

  let buf: NdComplexBuffer = { shape, re: real.data, im: new Float64Array(real.data.length) };
  for (let i = 0; i < 2; i++) buf = transformAxisComplex(buf, ax[i], lengths[i], false, 'backward');
  for (const a of ax) keepPositive(buf, a);
  for (let i = 0; i < 2; i++) buf = transformAxisComplex(buf, ax[i], lengths[i], true, 'backward');
  return boxComplexND(buf, (re, im) => new Complex(re, im));
}
