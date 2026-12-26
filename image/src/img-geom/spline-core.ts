/**
 * B-spline prefilter, interpolation weights and the N-D sampling core shared by all
 * `scipy.ndimage`-style geometric transforms.
 *
 * The recursive prefilter is the Unser–Aldroubi–Eden scheme: a gain followed by one causal and
 * one anti-causal first-order recursion per pole. The boundary rules (coordinate wrapping, the
 * boundary condition of the prefilter and the 12-sample padding of the `'nearest'` and
 * `'grid-constant'` modes) are those of SciPy 1.18.1.
 *
 * @packageDocumentation
 */

import { type FlatND, computeImgStrides } from '../img-core/types.js';

/**
 * Boundary mode of an interpolating transform (`scipy.ndimage` names). In contrast to the
 * filters, `'constant'` and `'grid-constant'`, and `'wrap'` and `'grid-wrap'`, differ:
 * - `'constant'`: a point outside `[0, n - 1]` takes `cval`, with no blending;
 * - `'grid-constant'`: samples outside the grid are `cval` and take part in the interpolation;
 * - `'wrap'`: period `n - 1` (the last sample coincides with the first one);
 * - `'grid-wrap'`: period `n`;
 * - `'reflect'` (= `'grid-mirror'`): half-sample symmetric, `d c b a | a b c d | d c b a`;
 * - `'mirror'`: whole-sample symmetric, `d c b | a b c d | c b a`;
 * - `'nearest'`: replicate the edge.
 */
export type InterpolationMode =
  | 'reflect'
  | 'grid-mirror'
  | 'constant'
  | 'grid-constant'
  | 'nearest'
  | 'mirror'
  | 'wrap'
  | 'grid-wrap';

const INTERPOLATION_MODES: readonly string[] = [
  'reflect',
  'grid-mirror',
  'constant',
  'grid-constant',
  'nearest',
  'mirror',
  'wrap',
  'grid-wrap',
];

/** Validates an {@link InterpolationMode} and folds `'grid-mirror'` into `'reflect'`. */
export function assertInterpolationMode(fn: string, mode: unknown): InterpolationMode {
  if (typeof mode !== 'string' || !INTERPOLATION_MODES.includes(mode)) {
    throw new TypeError(`${fn}: unsupported boundary mode "${String(mode)}"`);
  }
  return mode === 'grid-mirror' ? 'reflect' : (mode as InterpolationMode);
}

/** Validates a spline order (an integer in `[min, 5]`). */
export function assertSplineOrder(fn: string, order: unknown, min: number): number {
  if (typeof order !== 'number') throw new TypeError(`${fn}: order must be a number`);
  if (!Number.isInteger(order) || order < min || order > 5) {
    throw new RangeError(`${fn}: spline order must be an integer in [${min}, 5]`);
  }
  return order;
}

/** Poles of the direct B-spline filter of each order (closed forms; empty for orders 0 and 1). */
const SPLINE_POLES: readonly (readonly number[])[] = [
  [],
  [],
  [Math.sqrt(8) - 3],
  [Math.sqrt(3) - 2],
  // sqrt(664 -+ sqrt(438976)) +- sqrt(304) - 19, as decimals: the closed form cancels digits.
  [-0.36134122590022016, -0.013725429297339121],
  // sqrt(67.5 -+ sqrt(4436.25)) +- sqrt(26.25) - 6.5
  [-0.4305753470999738, -0.04309628820326465],
];

/** Boundary condition used by the recursive prefilter for a given interpolation mode. */
type PrefilterBoundary = 'mirror' | 'reflect' | 'wrap';

function prefilterBoundary(mode: InterpolationMode): PrefilterBoundary {
  switch (mode) {
    case 'grid-wrap':
      return 'wrap';
    case 'reflect':
    case 'grid-mirror':
    case 'nearest':
      return 'reflect';
    default:
      return 'mirror';
  }
}

/** Runs the causal and anti-causal recursions of one pole on `c` in place. */
function applyPole(c: Float64Array, z: number, boundary: PrefilterBoundary): void {
  const n = c.length;
  let zi = z;
  // Causal initialisation: the closed-form sum over the periodic extension of the line.
  if (boundary === 'mirror') {
    const zn1 = Math.pow(z, n - 1);
    let sum = c[0] + zn1 * c[n - 1];
    for (let i = 1; i < n - 1; i++) {
      sum += zi * (c[i] + zn1 * c[n - 1 - i]);
      zi *= z;
    }
    c[0] = sum / (1 - zn1 * zn1);
  } else if (boundary === 'wrap') {
    let sum = c[0];
    for (let i = 1; i < n; i++) {
      sum += zi * c[n - i];
      zi *= z;
    }
    c[0] = sum / (1 - zi);
  } else {
    const zn = Math.pow(z, n);
    let sum = c[0] + zn * c[n - 1];
    for (let i = 1; i < n; i++) {
      sum += zi * (c[i] + zn * c[n - 1 - i]);
      zi *= z;
    }
    c[0] += (sum * z) / (1 - zn * zn);
  }
  for (let i = 1; i < n; i++) c[i] += z * c[i - 1];

  // Anti-causal initialisation.
  if (boundary === 'mirror') {
    c[n - 1] = ((z * c[n - 2] + c[n - 1]) * z) / (z * z - 1);
  } else if (boundary === 'wrap') {
    zi = z;
    let sum = c[n - 1];
    for (let i = 0; i < n - 1; i++) {
      sum += zi * c[i];
      zi *= z;
    }
    c[n - 1] = (sum * z) / (zi - 1);
  } else {
    c[n - 1] *= z / (z - 1);
  }
  for (let i = n - 2; i >= 0; i--) c[i] = z * (c[i + 1] - c[i]);
}

/** Replaces every line of `data` along `axis` by its B-spline coefficients, in place. */
export function splinePrefilterAxis(
  data: Float64Array,
  shape: readonly number[],
  axis: number,
  order: number,
  mode: InterpolationMode
): void {
  const n = shape[axis];
  const poles = SPLINE_POLES[order];
  if (n <= 1 || poles.length === 0 || data.length === 0) return;
  const stride = computeImgStrides(shape)[axis];
  const boundary = prefilterBoundary(mode);
  let gain = 1;
  for (const z of poles) gain *= (1 - z) * (1 - 1 / z);
  const line = new Float64Array(n);
  const block = stride * n;
  for (let outer = 0; outer < data.length; outer += block) {
    for (let inner = 0; inner < stride; inner++) {
      const base = outer + inner;
      for (let i = 0; i < n; i++) line[i] = data[base + i * stride] * gain;
      for (const z of poles) applyPole(line, z, boundary);
      for (let i = 0; i < n; i++) data[base + i * stride] = line[i];
    }
  }
}

/** Pads a flat image by `npad` samples on every side: edge values, or `cval` when it is given. */
function padForPrefilter(img: FlatND, npad: number, cval: number | null): FlatND {
  const shape = img.shape.map((s) => s + 2 * npad);
  const strides = computeImgStrides(shape);
  const data = new Float64Array(shape.reduce((a, b) => a * b, 1));
  const ndim = shape.length;
  const idx = new Array<number>(ndim).fill(0);
  for (let i = 0; i < data.length; i++) {
    let src = 0;
    let outside = false;
    for (let d = 0; d < ndim; d++) {
      const k = idx[d] - npad;
      if (k < 0 || k >= img.shape[d]) outside = true;
      src += Math.min(img.shape[d] - 1, Math.max(0, k)) * img.strides[d];
    }
    data[i] = outside && cval !== null ? cval : img.data[src];
    for (let d = ndim - 1; d >= 0; d--) {
      if (++idx[d] < shape[d]) break;
      idx[d] = 0;
    }
  }
  return { data, shape, strides };
}

/** Folds coordinate `x` of an axis of length `len` into the grid, or returns `-1` for "outside". */
function foldCoordinate(x: number, len: number, mode: InterpolationMode): number {
  if (x >= 0 && x <= len - 1) return x;
  switch (mode) {
    case 'nearest':
      return x < 0 ? 0 : len - 1;
    case 'constant':
      return -1;
    case 'grid-constant':
      return x;
    default:
  }
  if (len <= 1) return 0;
  switch (mode) {
    case 'mirror': {
      const period = 2 * len - 2;
      if (x < 0) {
        const y = period * Math.trunc(-x / period) + x;
        return y <= 1 - len ? y + period : -y;
      }
      const y = x - period * Math.trunc(x / period);
      return y >= len ? period - y : y;
    }
    case 'wrap': {
      const period = len - 1;
      return x < 0
        ? x + period * (Math.trunc(-x / period) + 1)
        : x - period * Math.trunc(x / period);
    }
    case 'grid-wrap':
      return x < 0 ? x + len * (Math.trunc((-1 - x) / len) + 1) : x - len * Math.trunc(x / len);
    default: {
      const period = 2 * len;
      if (x < 0) {
        const y = x < -period ? period * Math.trunc(-x / period) + x : x;
        if (y < -len) return y + period;
        return (y > -1e-15 ? 1e-15 : -y) - 1;
      }
      const y = x - period * Math.trunc(x / period);
      return y >= len ? period - y - 1 : y;
    }
  }
}

/** Writes the `order + 1` B-spline weights of coordinate `coord` to `w[at ...]`. */
function splineWeights(coord: number, order: number, w: Float64Array, at: number): void {
  if (order === 0) {
    w[at] = 1;
    return;
  }
  const x = coord - Math.floor(order % 2 === 1 ? coord : coord + 0.5);
  const z = 1 - x;
  // Centred B-spline pieces; `x` is the distance to the middle knot.
  switch (order) {
    case 1:
      w[at] = z;
      break;
    case 2:
      w[at + 1] = 0.75 - x * x;
      w[at] = 0.5 * (0.5 - x) * (0.5 - x);
      break;
    case 3:
      w[at + 1] = (x * x * (x - 2) * 3 + 4) / 6;
      w[at + 2] = (z * z * (z - 2) * 3 + 4) / 6;
      w[at] = (z * z * z) / 6;
      break;
    case 4: {
      const side = (y: number): number => y * (y * ((y * (5 - y)) / 6 - 1.25) + 5 / 24) + 55 / 96;
      const t = x * x;
      w[at + 2] = t * (t * 0.25 - 0.625) + 115 / 192;
      w[at + 1] = side(1 + x);
      w[at + 3] = side(z);
      const y = (0.5 - x) * (0.5 - x);
      w[at] = (y * y) / 24;
      break;
    }
    default: {
      const near = (y: number): number => {
        const t = y * y;
        return t * (t * (0.25 - y / 12) - 0.5) + 0.55;
      };
      const far = (y: number): number =>
        y * (y * (y * (y * (y / 24 - 0.375) + 1.25) - 1.75) + 0.625) + 0.425;
      w[at + 2] = near(x);
      w[at + 3] = near(z);
      w[at + 1] = far(1 + x);
      w[at + 4] = far(1 + z);
      w[at] = (z * z * z * z * z) / 120;
    }
  }
  let last = 1;
  for (let i = 0; i < order; i++) last -= w[at + i];
  w[at + order] = last;
}

/** Interpolates an image at one point; `coords` holds one coordinate per input axis. */
export type SplineSampler = (coords: ArrayLike<number>) => number;

/** Parameters of {@link createSplineSampler}. */
export interface SplineSamplerOptions {
  /** Spline order, 0 to 5. */
  order: number;
  /** Boundary mode. */
  mode: InterpolationMode;
  /** Value outside the image for the two constant modes. */
  cval: number;
  /** `false` when the input already holds B-spline coefficients. */
  prefilter: boolean;
}

/**
 * Builds the sampler of one image: prefilters the image (orders 2 to 5) and returns a function
 * that evaluates the spline at a point. A `NaN` coordinate, or an infinite one in a periodic
 * mode, gives `NaN`: the point has no position.
 */
export function createSplineSampler(img: FlatND, options: SplineSamplerOptions): SplineSampler {
  const { order, mode, cval } = options;
  const ndim = img.shape.length;
  if (img.data.length === 0) return () => cval;

  let npad = 0;
  let coef = img;
  if (options.prefilter && order > 1) {
    if (mode === 'nearest' || mode === 'grid-constant') {
      npad = 12;
      coef = padForPrefilter(img, npad, mode === 'grid-constant' ? cval : null);
    } else {
      coef = { data: Float64Array.from(img.data), shape: img.shape, strides: img.strides };
    }
    for (let d = 0; d < ndim; d++) splinePrefilterAxis(coef.data, coef.shape, d, order, mode);
  }

  const { data, shape, strides } = coef;
  const width = order + 1;
  const half = Math.floor(order / 2);
  const weights = new Float64Array(ndim * width);
  const offsets = new Int32Array(ndim * width); // -1 marks a sample outside the grid
  // SciPy has no analytical spline boundary for these two modes and uses the mirror condition.
  const footMode: InterpolationMode = mode === 'constant' || mode === 'wrap' ? 'mirror' : mode;

  const accumulate = (axis: number, offset: number, weight: number, outside: boolean): number => {
    if (axis === ndim) return weight * (outside ? cval : data[offset]);
    let sum = 0;
    const at = axis * width;
    for (let k = 0; k < width; k++) {
      const o = offsets[at + k];
      sum += accumulate(
        axis + 1,
        o < 0 ? offset : offset + o,
        weight * weights[at + k],
        outside || o < 0
      );
    }
    return sum;
  };

  return (coords) => {
    let outside = false;
    for (let d = 0; d < ndim; d++) {
      const len = shape[d];
      const raw = coords[d] + npad;
      if (Number.isNaN(raw)) return NaN;
      let x: number;
      if (mode === 'nearest' || mode === 'grid-constant') {
        // Beyond the spline support every sample is the same, so clamp to keep indices finite.
        x = Math.min(len + 6, Math.max(-7, raw));
      } else {
        x = foldCoordinate(raw, len, mode);
        if (Number.isNaN(x)) return NaN;
      }
      if (mode === 'constant' && x <= -1) {
        outside = true;
        continue;
      }
      const start = (order % 2 === 1 ? Math.floor(x) : Math.floor(x + 0.5)) - half;
      splineWeights(x, order, weights, d * width);
      for (let k = 0; k < width; k++) {
        const idx = start + k;
        const inside = idx >= 0 && idx < len;
        offsets[d * width + k] = inside
          ? idx * strides[d]
          : mode === 'grid-constant'
            ? -1
            : Math.trunc(foldCoordinate(idx, len, footMode)) * strides[d];
      }
    }
    return outside ? cval : accumulate(0, 0, 1, false);
  };
}
