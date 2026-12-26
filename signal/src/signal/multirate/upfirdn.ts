/**
 * Upsample, filter and downsample in one step (`upfirdn`), and downsampling (`downsample`).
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
import { reshapeToNested } from '../nd-fft-core.js';
import { checkOptions, integerInRange, oneOf } from '../spectral/spectral-options.js';
import {
  extendSample,
  resamplePadTypes,
  type ResamplePadType,
} from '../filters/smoothing-extra.js';
import type { ComplexRootInput, RealVec } from '../filters/filter-transforms.js';

/** Extension of the input of {@link upfirdn} beyond its ends. */
export type UpfirdnMode = Exclude<ResamplePadType, 'mean' | 'median' | 'maximum' | 'minimum'>;

/** Options for {@link upfirdn}. */
export interface UpfirdnOptions {
  /** Extension of the signal: `'constant'` (default) uses `cval`. */
  mode?: UpfirdnMode;
  /** Value of the `'constant'` extension (default 0). */
  cval?: number;
  /** Axis of an N-D input along which the filter runs (default the last one). */
  axis?: number;
}

const modes = /* @__PURE__ */ resamplePadTypes.filter(
  (m): m is UpfirdnMode => !['mean', 'median', 'maximum', 'minimum'].includes(m)
);

/**
 * Upsample by `up` with zeros, apply an FIR filter, and downsample by `down`, matching
 * `scipy.signal.upfirdn(h, x, up, down, axis, mode, cval)`. MATLAB `upfirdn(x, h, p, q)` has the
 * first two arguments in the other order.
 *
 * Only the products that the output needs are computed (polyphase form).
 *
 * @param h - FIR coefficients, real or complex
 * @param x - Signal, real or complex; the filter runs along `axis` of an N-D array
 * @param up - Upsampling factor (default 1)
 * @param down - Downsampling factor (default 1)
 * @param opts - {@link UpfirdnOptions}
 * @returns `floor((h.length + (n - 1) up - 1) / down) + 1` samples for a signal of length `n`;
 *   numbers if `h` and `x` are real, else `Complex` values
 * @example
 * upfirdn([1, 1, 1], [1, 2, 3], 3); // [1, 1, 1, 2, 2, 2, 3, 3, 3]
 */
export function upfirdn(
  h: RealVec,
  x: RealVec,
  up?: number,
  down?: number,
  opts?: UpfirdnOptions
): number[];
export function upfirdn(
  h: RealVec | readonly ComplexRootInput[],
  x: unknown,
  up?: number,
  down?: number,
  opts?: UpfirdnOptions
): unknown[];
export function upfirdn(
  h: unknown,
  x: unknown,
  up = 1,
  down = 1,
  opts?: UpfirdnOptions
): unknown[] {
  const fn = 'upfirdn';
  const o = checkOptions(fn, opts, ['mode', 'cval', 'axis']);
  const mode = oneOf(fn, 'mode', o.mode ?? 'constant', modes);
  const cval = o.cval ?? 0;
  if (typeof cval !== 'number') throw new TypeError(`${fn}: cval must be a number`);
  integerInRange(fn, 'up', up, 1);
  integerInRange(fn, 'down', down, 1);
  const taps = unwrapComplexND(fn, h);
  if (taps.shape.length !== 1 || taps.shape[0] === 0) {
    throw new RangeError(`${fn}: h must be a vector with at least one coefficient`);
  }
  const input = unwrapComplexND(fn, x);
  const axis = normalizeSignalAxis(fn, o.axis ?? -1, input.shape.length);
  const { outer, axisLen: n, inner } = axisStrides(input.shape, axis);
  const m = taps.shape[0];
  const length = n === 0 ? 0 : Math.floor((m + (n - 1) * up - 1) / down) + 1;
  const shape = input.shape.slice();
  shape[axis] = length;
  assertAllocSize(fn, shape);
  assertLoopOrder(fn, 'products', outer * inner * length * Math.ceil(m / up), 2_000_000_000);

  const out = {
    shape,
    re: new Float64Array(outer * length * inner),
    im: new Float64Array(outer * length * inner),
  };
  const real = taps.im.every((v) => v === 0) && input.im.every((v) => v === 0);
  const lane = (data: Float64Array, start: number): number[] =>
    Array.from({ length: n }, (_, k) => data[start + k * inner]);
  const filter = (
    coefficients: Float64Array,
    samples: number[],
    pad: number,
    k: number
  ): number => {
    const position = k * down;
    let sum = 0;
    for (let j = position % up; j < m; j += up) {
      const i = (position - j) / up;
      sum += coefficients[j] * (i >= 0 && i < n ? samples[i] : extendSample(samples, i, mode, pad));
    }
    return sum;
  };
  for (let a = 0; a < outer; a++) {
    for (let b = 0; b < inner; b++) {
      const xr = lane(input.re, a * n * inner + b);
      const xi = real ? [] : lane(input.im, a * n * inner + b);
      for (let k = 0; k < length; k++) {
        const at = (a * length + k) * inner + b;
        out.re[at] = filter(taps.re, xr, cval, k);
        if (real) continue;
        out.re[at] -= filter(taps.im, xi, 0, k);
        out.im[at] = filter(taps.re, xi, 0, k) + filter(taps.im, xr, cval, k);
      }
    }
  }
  return real
    ? (reshapeToNested(out.re, shape) as unknown[])
    : boxComplexND(out, (re, im) => new Complex(re, im));
}

/**
 * Keep every `n`-th sample, matching MATLAB `downsample(x, n, phase)`. There is no anti-alias
 * filter; {@link decimate} has one. The rows of a matrix are taken as the samples, so every column
 * is downsampled.
 *
 * @param x - Samples of any type
 * @param n - Downsampling factor, a positive integer
 * @param phase - Index of the first sample, `0 <= phase < n` (default 0)
 * @example
 * downsample([1, 2, 3, 4, 5, 6, 7], 3, 1); // [2, 5]
 */
export function downsample<T>(x: ArrayLike<T>, n: number, phase = 0): T[] {
  const fn = 'downsample';
  if (!Array.isArray(x) && !(ArrayBuffer.isView(x) && !(x instanceof DataView))) {
    throw new TypeError(`${fn}: x must be an array`);
  }
  integerInRange(fn, 'n', n, 1);
  integerInRange(fn, 'phase', phase, 0, n - 1);
  const length = Math.max(0, Math.ceil((x.length - phase) / n));
  return Array.from({ length }, (_, k) => (x as ArrayLike<T>)[phase + k * n]);
}
