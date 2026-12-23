/**
 * Radon transform and filtered back-projection: `radon`, `iradon` (MATLAB).
 *
 * The origin of an `M x N` image is the pixel `(floor((M - 1) / 2), floor((N - 1) / 2))`
 * (0-based). The `x` axis points right and the `y` axis up; the projection at angle `theta`
 * integrates along the lines `x cos(theta) + y sin(theta) = xp`.
 *
 * @packageDocumentation
 */

import { type Interp1Method, interp1 } from '../../numeric/splines-and-interpolation/interp1d.js';
import { fftNDFlat } from '../img-core/fft-nd.js';
import {
  type Image2D,
  assert2DImage,
  assertImageFiniteNumber,
  assertImagePositiveInt,
  flatTo2D,
} from '../img-core/types.js';
import { cosSinDegrees } from '../img-geom/nd-transforms.js';

/** Result of {@link radon}. */
export interface RadonResult {
  /** Projections: one row per position, one column per angle. */
  R: number[][];
  /** Position of each row on the projection axis, in pixels. */
  xp: number[];
}

/** Checks an array of angles in degrees. */
export function assertAngles(fn: string, theta: unknown): number[] {
  if (!Array.isArray(theta) || theta.length === 0) {
    throw new TypeError(`${fn}: theta must be a non-empty array of angles`);
  }
  return theta.map((t) => assertImageFiniteNumber(fn, 'theta', t));
}

/**
 * Radon transform of an image (MATLAB `radon`). Each pixel is split into four sub-pixels whose
 * values are shared between the two closest positions in proportion to the distance.
 *
 * @param image - Image
 * @param theta - Angles in degrees (default `0, 1, ..., 179`)
 * @returns Projections and positions
 *
 * @example
 * radon([[1]], [0]) // { R: [[0.125], [0.75], [0.125]], xp: [-1, 0, 1] }
 */
export function radon(image: Image2D, theta?: readonly number[]): RadonResult {
  const fn = 'radon';
  const { rows, cols, data } = assert2DImage(fn, image);
  const angles =
    theta === undefined ? Array.from({ length: 180 }, (_, i) => i) : assertAngles(fn, theta);
  const oy = Math.floor((rows - 1) / 2);
  const ox = Math.floor((cols - 1) / 2);
  const last = Math.ceil(Math.hypot(rows - 1 - oy, cols - 1 - ox)) + 1;
  const n = 2 * last + 1;
  const out = new Float64Array(n * angles.length);
  angles.forEach((t, k) => {
    const [c, s] = cosSinDegrees(t);
    for (let i = 0; i < data.length; i++) {
      const v = data[i] / 4;
      if (v === 0) continue;
      const x = (i % cols) - ox;
      const y = oy - Math.floor(i / cols);
      for (let q = 0; q < 4; q++) {
        const p = (x + (q % 2 === 0 ? -0.25 : 0.25)) * c + (y + (q < 2 ? -0.25 : 0.25)) * s + last;
        const f = Math.floor(p);
        out[f * angles.length + k] += v * (f + 1 - p);
        if (p > f) out[(f + 1) * angles.length + k] += v * (p - f);
      }
    }
  });
  return {
    R: flatTo2D(out, n, angles.length),
    xp: Array.from({ length: n }, (_, i) => i - last),
  };
}

/** Filter of the back-projection. */
export type IradonFilter = 'ram-lak' | 'shepp-logan' | 'cosine' | 'hamming' | 'hann' | 'none';

/** Interpolation of the back-projection, with the names of `interp1` (`'cubic'` is cubic convolution). */
export type IradonInterpolation = 'nearest' | 'linear' | 'pchip' | 'cubic' | 'spline';

/** Options for {@link iradon}. */
export interface IradonOptions {
  /** Interpolation between projection positions. Default `'linear'`. */
  interpolation?: IradonInterpolation;
  /** Filter. Default `'ram-lak'`. */
  filter?: IradonFilter;
  /** Cut-off frequency as a fraction of the Nyquist frequency, in `(0, 1]`. Default 1. */
  frequencyScaling?: number;
  /** Side of the square result. Default `2 * floor(positions / (2 * sqrt(2)))`. */
  outputSize?: number;
}

const WINDOWS: Record<Exclude<IradonFilter, 'none'>, (w: number, d: number) => number> = {
  'ram-lak': () => 1,
  'shepp-logan': (w, d) => (w === 0 ? 1 : Math.sin(w / (2 * d)) / (w / (2 * d))),
  cosine: (w, d) => Math.cos(w / (2 * d)),
  hamming: (w, d) => 0.54 + 0.46 * Math.cos(w / d),
  hann: (w, d) => (1 + Math.cos(w / d)) / 2,
};

/** Frequency response of the windowed ramp filter, from the band-limited impulse response. */
function rampFilter(
  order: number,
  window: (w: number, d: number) => number,
  d: number
): Float64Array {
  const h = new Float64Array(order);
  h[0] = 0.25;
  for (let i = 1; i <= order / 2; i += 2) {
    h[i] = -1 / (Math.PI * i) ** 2;
    h[order - i] = h[i];
  }
  const response = fftNDFlat(h, undefined, [order]).real;
  return response.map((v, i) => {
    const w = (2 * Math.PI * Math.min(i, order - i)) / order;
    return w > Math.PI * d ? 0 : 2 * v * window(w, d);
  });
}

/** Filters every projection (row of `lines`) with a zero-padded FFT. */
function filterProjections(lines: Float64Array[], filter: IradonFilter, d: number): Float64Array[] {
  if (filter === 'none') return lines;
  const len = lines[0].length;
  const order = Math.max(64, 2 ** Math.ceil(Math.log2(2 * len)));
  const response = rampFilter(order, WINDOWS[filter], d);
  return lines.map((line) => {
    const padded = new Float64Array(order);
    padded.set(line);
    const f = fftNDFlat(padded, undefined, [order]);
    const back = fftNDFlat(
      f.real.map((v, i) => v * response[i]),
      f.imag.map((v, i) => v * response[i]),
      [order],
      true
    );
    return back.real.slice(0, len);
  });
}

/**
 * Inverse Radon transform by filtered back-projection (MATLAB `iradon`).
 *
 * @param R - Projections, one column per angle, as {@link radon} returns; the middle row is the
 *   position 0
 * @param theta - Angles in degrees, or one number: the increment between the columns. Default:
 *   angles spread evenly over 180 degrees
 * @param options - Interpolation, filter, frequency scaling and output size
 * @returns Square image
 *
 * @example
 * const { R } = radon(image);
 * iradon(R, 1); // approximates `image`
 */
export function iradon(
  R: Image2D,
  theta?: number | readonly number[],
  options: IradonOptions = {}
): number[][] {
  const fn = 'iradon';
  const { rows, cols, data } = assert2DImage(fn, R);
  let angles: number[];
  if (theta === undefined || typeof theta === 'number') {
    const step = theta === undefined ? 180 / cols : assertImageFiniteNumber(fn, 'theta', theta);
    angles = Array.from({ length: cols }, (_, i) => i * step);
  } else {
    angles = assertAngles(fn, theta);
  }
  if (angles.length !== cols) {
    throw new RangeError(`${fn}: theta must hold one angle per column (${cols})`);
  }
  const interpolation = options.interpolation ?? 'linear';
  if (!['nearest', 'linear', 'pchip', 'cubic', 'spline'].includes(interpolation)) {
    throw new TypeError(`${fn}: unknown interpolation "${String(interpolation)}"`);
  }
  const filter = options.filter ?? 'ram-lak';
  if (filter !== 'none' && !Object.hasOwn(WINDOWS, filter)) {
    throw new TypeError(`${fn}: unknown filter "${String(filter)}"`);
  }
  const d = assertImageFiniteNumber(fn, 'frequencyScaling', options.frequencyScaling ?? 1);
  if (d <= 0 || d > 1) throw new RangeError(`${fn}: frequencyScaling must be in (0, 1]`);
  const size = assertImagePositiveInt(
    fn,
    'outputSize',
    options.outputSize ?? Math.max(1, 2 * Math.floor(rows / (2 * Math.SQRT2)))
  );

  const lines = filterProjections(
    angles.map((_, k) => Float64Array.from({ length: rows }, (__, i) => data[i * cols + k])),
    filter,
    d
  );
  const middle = Math.floor((rows - 1) / 2);
  const center = Math.floor((size - 1) / 2);
  // Zero margins, so that the interpolation is defined over the whole image.
  const margin = Math.max(0, Math.ceil((size - center) * Math.SQRT2) + 1 - middle);
  const at = Array.from({ length: rows + 2 * margin }, (_, i) => i - margin - middle);
  const out = new Float64Array(size * size);
  const points = new Array<number>(size * size);
  lines.forEach((line, k) => {
    const [c, s] = cosSinDegrees(angles[k]);
    for (let i = 0; i < points.length; i++) {
      points[i] = ((i % size) - center) * c + (center - Math.floor(i / size)) * s;
    }
    const zeros = new Array<number>(margin).fill(0);
    const values = interp1(
      at,
      [...zeros, ...line, ...zeros],
      points,
      interpolation satisfies Interp1Method,
      0
    );
    for (let i = 0; i < out.length; i++) out[i] += values[i];
  });
  return flatTo2D(
    out.map((v) => (v * Math.PI) / (2 * angles.length)),
    size,
    size
  );
}
