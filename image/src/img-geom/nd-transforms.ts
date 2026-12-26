/**
 * N-D geometric transforms by spline interpolation (`scipy.ndimage` parity):
 * `mapCoordinates`, `geometricTransform`, `ndAffineTransform`, `ndShift`, `ndZoom`, `ndRotate`
 * and the prefilters `splineFilter` and `splineFilter1d`.
 *
 * Every function returns floating-point values. SciPy casts the result to the dtype of an
 * integer input unless `output=float` is given; MathTS has no integer image dtype here.
 *
 * @packageDocumentation
 */

import {
  type FlatND,
  type NDImage,
  assertImageFiniteNumber,
  computeImgStrides,
  flattenND,
  normalizeAxisParam,
  unflattenND,
} from '../img-core/types.js';
import {
  type InterpolationMode,
  type SplineSampler,
  assertInterpolationMode,
  assertSplineOrder,
  createSplineSampler,
  splinePrefilterAxis,
} from './spline-core.js';

/** Interpolation options shared by the N-D geometric transforms. */
export interface NDInterpolationOptions {
  /** Spline order, 0 (nearest) to 5. Default 3. */
  order?: number;
  /** Boundary mode. Default `'constant'`. */
  mode?: InterpolationMode;
  /** Fill value of the constant modes. Default 0. */
  cval?: number;
  /** Apply the B-spline prefilter (orders 2 to 5). Default `true`; pass `false` for data that `splineFilter` returned. */
  prefilter?: boolean;
}

/** Options for {@link geometricTransform} and {@link ndAffineTransform}. */
export interface NDTransformOptions extends NDInterpolationOptions {
  /** Shape of the output. Default: the shape of the input. */
  outputShape?: readonly number[];
}

/** Options for {@link ndAffineTransform}. */
export interface NDAffineOptions extends NDTransformOptions {
  /** Offset into the input, a scalar or one value per axis. Default 0. Ignored for a homogeneous matrix, as in SciPy. */
  offset?: number | readonly number[];
}

/** Options for {@link ndZoom}. */
export interface NDZoomOptions extends NDInterpolationOptions {
  /** Measure the zoom from pixel edges (`true`) instead of pixel centres (`false`, default). */
  gridMode?: boolean;
}

/** Options for {@link ndRotate}. */
export interface NDRotateOptions extends NDInterpolationOptions {
  /** The two axes of the rotation plane. Default `[1, 0]`; the order has no effect, as in SciPy. */
  axes?: readonly [number, number];
  /** Grow the output so that the whole rotated input fits. Default `true`. */
  reshape?: boolean;
}

/** Options for {@link splineFilter} and {@link splineFilter1d}. */
export interface SplineFilterOptions {
  /** Boundary mode. Default `'mirror'`. */
  mode?: InterpolationMode;
}

interface Prepared {
  img: FlatND;
  sample: SplineSampler;
}

function prepare(fn: string, input: NDImage, options: NDInterpolationOptions): Prepared {
  const img = flattenND(fn, input);
  return { img, sample: samplerFor(fn, img, options) };
}

function samplerFor(fn: string, img: FlatND, options: NDInterpolationOptions): SplineSampler {
  const cval = options.cval ?? 0;
  if (typeof cval !== 'number') throw new TypeError(`${fn}: cval must be a number`);
  return createSplineSampler(img, {
    order: assertSplineOrder(fn, options.order ?? 3, 0),
    mode: assertInterpolationMode(fn, options.mode ?? 'constant'),
    cval,
    prefilter: options.prefilter ?? true,
  });
}

/** Validates an output shape: at least one axis, non-negative integers. */
export function assertImageShape(fn: string, shape: readonly number[]): number[] {
  if (!Array.isArray(shape) || shape.length === 0) {
    throw new TypeError(`${fn}: outputShape must be a non-empty array of integers`);
  }
  for (const s of shape) {
    if (!Number.isInteger(s) || s < 0) {
      throw new RangeError(`${fn}: outputShape must hold non-negative integers`);
    }
  }
  return shape.slice();
}

/** Fills an array of `shape` with `value(index)`, visiting the elements in row-major order. */
export function fillByIndex(
  shape: readonly number[],
  value: (index: readonly number[]) => number
): Float64Array {
  const ndim = shape.length;
  const out = new Float64Array(shape.reduce((a, b) => a * b, 1));
  const idx = new Array<number>(ndim).fill(0);
  for (let i = 0; i < out.length; i++) {
    out[i] = value(idx);
    for (let d = ndim - 1; d >= 0; d--) {
      if (++idx[d] < shape[d]) break;
      idx[d] = 0;
    }
  }
  return out;
}

/**
 * Computes the B-spline coefficients of an array along one axis (`scipy.ndimage.spline_filter1d`).
 *
 * @param input - N-D numeric array
 * @param order - Spline order, 0 to 5 (default 3); orders 0 and 1 return a copy
 * @param axis - Axis to filter (default `-1`, the last one)
 * @param options - `{ mode }`, default `'mirror'`
 * @returns Array of coefficients with the shape of `input`
 */
export function splineFilter1d(
  input: NDImage,
  order: number = 3,
  axis: number = -1,
  options: SplineFilterOptions = {}
): NDImage {
  const fn = 'splineFilter1d';
  const img = flattenND(fn, input);
  const deg = assertSplineOrder(fn, order, 0);
  const mode = assertInterpolationMode(fn, options.mode ?? 'mirror');
  const ax = normalizeAxis(fn, axis, img.shape.length);
  splinePrefilterAxis(img.data, img.shape, ax, deg, mode);
  return unflattenND(img.data, img.shape);
}

/** Resolves a possibly negative axis number. */
function normalizeAxis(fn: string, axis: number, ndim: number): number {
  if (typeof axis !== 'number') throw new TypeError(`${fn}: axis must be an integer`);
  if (!Number.isInteger(axis) || axis < -ndim || axis >= ndim) {
    throw new RangeError(`${fn}: axis ${axis} is out of range for a ${ndim}-D array`);
  }
  return axis < 0 ? axis + ndim : axis;
}

/**
 * Computes the B-spline coefficients of an array along every axis (`scipy.ndimage.spline_filter`).
 * The result is what the transforms of this module expect with `prefilter: false`.
 *
 * @param input - N-D numeric array
 * @param order - Spline order, 2 to 5 (default 3)
 * @param options - `{ mode }`, default `'mirror'`
 * @returns Array of coefficients with the shape of `input`
 */
export function splineFilter(
  input: NDImage,
  order: number = 3,
  options: SplineFilterOptions = {}
): NDImage {
  const fn = 'splineFilter';
  const img = flattenND(fn, input);
  const deg = assertSplineOrder(fn, order, 2);
  const mode = assertInterpolationMode(fn, options.mode ?? 'mirror');
  for (let d = 0; d < img.shape.length; d++) {
    splinePrefilterAxis(img.data, img.shape, d, deg, mode);
  }
  return unflattenND(img.data, img.shape);
}

/**
 * Samples an array at arbitrary coordinates (`scipy.ndimage.map_coordinates`).
 *
 * @param input - N-D numeric array
 * @param coordinates - One array per input axis; all of them have the shape of the output
 * @param options - Interpolation options
 * @returns Array of samples with the shape of one coordinate array
 *
 * @example
 * mapCoordinates([[0, 1], [2, 3]], [[0.5], [0.5]], { order: 1 }) // [1.5]
 */
export function mapCoordinates(
  input: NDImage,
  coordinates: readonly NDImage[],
  options: NDInterpolationOptions = {}
): NDImage {
  const fn = 'mapCoordinates';
  const { img, sample } = prepare(fn, input, options);
  const ndim = img.shape.length;
  if (!Array.isArray(coordinates)) throw new TypeError(`${fn}: coordinates must be an array`);
  if (coordinates.length !== ndim) {
    throw new RangeError(`${fn}: expected ${ndim} coordinate arrays, got ${coordinates.length}`);
  }
  const axes = coordinates.map((c) => flattenND(fn, c));
  const { shape } = axes[0];
  for (const c of axes) {
    if (c.shape.length !== shape.length || c.shape.some((s, d) => s !== shape[d])) {
      throw new RangeError(`${fn}: the coordinate arrays must have equal shapes`);
    }
  }
  const point = new Float64Array(ndim);
  const out = new Float64Array(axes[0].data.length);
  for (let i = 0; i < out.length; i++) {
    for (let d = 0; d < ndim; d++) point[d] = axes[d].data[i];
    out[i] = sample(point);
  }
  return unflattenND(out, shape);
}

/**
 * Applies an arbitrary inverse mapping (`scipy.ndimage.geometric_transform`): the value of an
 * output element is the input sampled at `mapping(outputIndex)`.
 *
 * @param input - N-D numeric array
 * @param mapping - Maps an output index to input coordinates (one per input axis)
 * @param options - Output shape and interpolation options
 * @returns Transformed array
 *
 * @example
 * geometricTransform([1, 2, 3, 4], ([i]) => [i - 1], { order: 1 }) // [0, 1, 2, 3]
 */
export function geometricTransform(
  input: NDImage,
  mapping: (outputIndex: number[]) => readonly number[],
  options: NDTransformOptions = {}
): NDImage {
  const fn = 'geometricTransform';
  if (typeof mapping !== 'function') throw new TypeError(`${fn}: mapping must be a function`);
  const { img, sample } = prepare(fn, input, options);
  const ndim = img.shape.length;
  const shape = assertImageShape(fn, options.outputShape ?? img.shape);
  const out = fillByIndex(shape, (idx) => {
    const point = mapping(idx.slice());
    if (!Array.isArray(point) || point.length !== ndim) {
      throw new TypeError(`${fn}: mapping must return an array of ${ndim} coordinates`);
    }
    return sample(point as number[]);
  });
  return unflattenND(out, shape);
}

/** Affine sampling shared by {@link ndAffineTransform} and {@link ndRotate}. */
function affineSample(
  sample: SplineSampler,
  matrix: readonly (readonly number[])[],
  offset: readonly number[],
  shape: readonly number[]
): Float64Array {
  const rank = matrix.length;
  const point = new Float64Array(rank);
  return fillByIndex(shape, (idx) => {
    for (let r = 0; r < rank; r++) {
      let s = offset[r];
      const row = matrix[r];
      for (let c = 0; c < idx.length; c++) s += idx[c] * row[c];
      point[r] = s;
    }
    return sample(point);
  });
}

/**
 * Applies an affine transform (`scipy.ndimage.affine_transform`): the output at index `o` is the
 * input sampled at `matrix * o + offset`. The matrix therefore maps **output** to **input**.
 *
 * @param input - N-D numeric array
 * @param matrix - `n x m` matrix (`m` = output rank), a length-`n` diagonal, or a homogeneous
 *   `n x (n + 1)` or `(n + 1) x (n + 1)` matrix whose last column is the offset
 * @param options - Offset, output shape and interpolation options
 * @returns Transformed array
 */
export function ndAffineTransform(
  input: NDImage,
  matrix: readonly number[] | readonly (readonly number[])[],
  options: NDAffineOptions = {}
): NDImage {
  const fn = 'ndAffineTransform';
  const { img, sample } = prepare(fn, input, options);
  const ndim = img.shape.length;
  const shape = assertImageShape(fn, options.outputShape ?? img.shape);
  const m = flattenND(fn, matrix);
  if (m.shape.length > 2 || m.shape[0] < 1) {
    throw new RangeError(`${fn}: matrix must be a vector or a 2-D matrix`);
  }
  let offset = normalizeAxisParam(fn, 'offset', options.offset ?? 0, ndim);

  if (m.shape.length === 1) {
    if (m.shape[0] !== ndim || shape.length !== ndim) {
      throw new RangeError(
        `${fn}: a diagonal matrix needs ${ndim} entries and an equal output rank`
      );
    }
    const point = new Float64Array(ndim);
    // SciPy evaluates (index + offset / d) * d for a diagonal; the rounding decides whether a
    // point on the border counts as inside.
    const out = fillByIndex(shape, (idx) => {
      for (let d = 0; d < ndim; d++) {
        const z = m.data[d];
        point[d] = z === 0 ? offset[d] : (idx[d] + offset[d] / z) * z;
      }
      return sample(point);
    });
    return unflattenND(out, shape);
  }

  const cols = m.shape[1];
  let rows = Array.from({ length: m.shape[0] }, (_, r) =>
    Array.from(m.data.subarray(r * cols, (r + 1) * cols))
  );
  if (cols === ndim + 1 && (rows.length === ndim || rows.length === ndim + 1)) {
    if (rows.length === ndim + 1) {
      const last = rows[ndim];
      if (last.some((v, c) => v !== (c === ndim ? 1 : 0))) {
        throw new RangeError(`${fn}: the last row of a homogeneous matrix must be [0, ..., 0, 1]`);
      }
    }
    offset = rows.slice(0, ndim).map((row) => row[ndim]);
    rows = rows.slice(0, ndim).map((row) => row.slice(0, ndim));
  }
  if (rows.length !== ndim) throw new RangeError(`${fn}: matrix must have ${ndim} rows`);
  if (rows[0].length !== shape.length) {
    throw new RangeError(`${fn}: matrix must have ${shape.length} columns (the output rank)`);
  }
  return unflattenND(affineSample(sample, rows, offset, shape), shape);
}

/**
 * Shifts an array by a possibly fractional amount (`scipy.ndimage.shift`).
 *
 * @param input - N-D numeric array
 * @param shift - Shift along the axes, a scalar or one value per axis; positive moves the content
 *   towards higher indices
 * @param options - Interpolation options
 * @returns Shifted array with the shape of `input`
 *
 * @example
 * ndShift([1, 2, 3], 1, { order: 0 }) // [0, 1, 2]
 */
export function ndShift(
  input: NDImage,
  shift: number | readonly number[],
  options: NDInterpolationOptions = {}
): NDImage {
  const fn = 'ndShift';
  const { img, sample } = prepare(fn, input, options);
  const by = normalizeAxisParam(fn, 'shift', shift, img.shape.length);
  by.forEach((s, d) => assertImageFiniteNumber(fn, `shift[${d}]`, s));
  const point = new Float64Array(by.length);
  const out = fillByIndex(img.shape, (idx) => {
    for (let d = 0; d < by.length; d++) point[d] = idx[d] - by[d];
    return sample(point);
  });
  return unflattenND(out, img.shape);
}

/** Rounds to the nearest integer, ties to even (Python `round`). */
function roundTiesEven(x: number): number {
  const f = Math.floor(x);
  const diff = x - f;
  if (diff !== 0.5) return Math.round(x);
  return f % 2 === 0 ? f : f + 1;
}

/**
 * Resamples an array by a zoom factor (`scipy.ndimage.zoom`; also the Mathcad image function
 * `zoom(M, hscale, vscale)`, whose arguments are `ndZoom(M, [vscale, hscale])` here).
 *
 * The output length of an axis is `round(length * zoom)`. By default the centres of the first
 * and last samples stay on the ends; with `gridMode: true` the edges of the pixels do.
 *
 * @param input - N-D numeric array
 * @param zoom - Positive zoom factor, a scalar or one value per axis
 * @param options - Interpolation options and `gridMode`
 * @returns Resampled array
 */
export function ndZoom(
  input: NDImage,
  zoom: number | readonly number[],
  options: NDZoomOptions = {}
): NDImage {
  const fn = 'ndZoom';
  const { img, sample } = prepare(fn, input, options);
  const factors = normalizeAxisParam(fn, 'zoom', zoom, img.shape.length);
  for (const z of factors) {
    if (!Number.isFinite(z) || z <= 0) {
      throw new RangeError(`${fn}: zoom factors must be positive and finite`);
    }
  }
  const shape = img.shape.map((s, d) => roundTiesEven(s * factors[d]));
  const grid = options.gridMode ?? false;
  if (factors.every((z) => z === 1) && (options.prefilter ?? true)) {
    return unflattenND(img.data, shape);
  }
  // Position of every output index on its axis.
  const tables = shape.map((n, d) => {
    const div = grid ? n : n - 1;
    const step = div === 0 ? 1 : (grid ? img.shape[d] : img.shape[d] - 1) / div;
    return Float64Array.from({ length: n }, (_, i) => (grid ? (i + 0.5) * step - 0.5 : i * step));
  });
  const point = new Float64Array(shape.length);
  const out = fillByIndex(shape, (idx) => {
    for (let d = 0; d < shape.length; d++) point[d] = tables[d][idx[d]];
    return sample(point);
  });
  return unflattenND(out, shape);
}

/** Cosine and sine of an angle in degrees, exact at the multiples of 90 degrees. */
export function cosSinDegrees(angle: number): [number, number] {
  const a = ((angle % 360) + 360) % 360;
  if (a === 0) return [1, 0];
  if (a === 90) return [0, 1];
  if (a === 180) return [-1, 0];
  if (a === 270) return [0, -1];
  const r = (angle * Math.PI) / 180;
  return [Math.cos(r), Math.sin(r)];
}

/**
 * Rotates an array in the plane of two axes (`scipy.ndimage.rotate`; the Mathcad image function
 * `rotate` is the 2-D case). The `rotate` export of this package is the mathjs vector rotation
 * and is a different function.
 *
 * With the default axes a positive angle turns the image counterclockwise as displayed (row 0 on
 * top).
 *
 * @param input - Array with at least two axes
 * @param angle - Rotation angle in degrees
 * @param options - Axes, `reshape` and interpolation options
 * @returns Rotated array; larger than the input when `reshape` is `true`
 *
 * @example
 * ndRotate([[1, 2], [3, 4]], 90, { order: 1 }) // [[2, 4], [1, 3]]
 */
export function ndRotate(input: NDImage, angle: number, options: NDRotateOptions = {}): NDImage {
  const fn = 'ndRotate';
  const img = flattenND(fn, input);
  const ndim = img.shape.length;
  if (ndim < 2) throw new RangeError(`${fn}: input must have at least 2 axes`);
  assertImageFiniteNumber(fn, 'angle', angle);
  const pair = options.axes ?? [1, 0];
  if (!Array.isArray(pair) || pair.length !== 2) {
    throw new TypeError(`${fn}: axes must hold exactly two axis numbers`);
  }
  const [a0, a1] = pair.map((a) => normalizeAxis(fn, a, ndim)).sort((a, b) => a - b);
  if (a0 === a1) throw new RangeError(`${fn}: the two axes must differ`);

  const [c, s] = cosSinDegrees(angle);
  const matrix = [
    [c, s],
    [-s, c],
  ];
  const ny = img.shape[a0];
  const nx = img.shape[a1];
  let oy = ny;
  let ox = nx;
  if (options.reshape ?? true) {
    const extent = (row: readonly number[]): number => {
      const p = [0, row[1] * nx, row[0] * ny, row[0] * ny + row[1] * nx];
      return Math.trunc(Math.max(...p) - Math.min(...p) + 0.5);
    };
    oy = extent(matrix[0]);
    ox = extent(matrix[1]);
  }
  const cy = (oy - 1) / 2;
  const cx = (ox - 1) / 2;
  const offset = [(ny - 1) / 2 - (c * cy + s * cx), (nx - 1) / 2 - (-s * cy + c * cx)];

  const shape = img.shape.slice();
  shape[a0] = oy;
  shape[a1] = ox;
  const outStrides = computeImgStrides(shape);
  const out = new Float64Array(shape.reduce((a, b) => a * b, 1));
  const plane = { shape: [ny, nx], strides: computeImgStrides([ny, nx]) };
  // One 2-D transform per plane that the two axes span.
  const others = img.shape.map((n, d) => (d === a0 || d === a1 ? 1 : n));
  fillByIndex(others, (idx) => {
    let src = 0;
    let dst = 0;
    for (let d = 0; d < ndim; d++) {
      src += idx[d] * img.strides[d];
      dst += idx[d] * outStrides[d];
    }
    const data = new Float64Array(ny * nx);
    for (let r = 0; r < ny; r++) {
      for (let k = 0; k < nx; k++) {
        data[r * nx + k] = img.data[src + r * img.strides[a0] + k * img.strides[a1]];
      }
    }
    const res = affineSample(samplerFor(fn, { data, ...plane }, options), matrix, offset, [oy, ox]);
    for (let r = 0; r < oy; r++) {
      for (let k = 0; k < ox; k++) {
        out[dst + r * outStrides[a0] + k * outStrides[a1]] = res[r * ox + k];
      }
    }
    return 0;
  });
  return unflattenND(out, shape);
}
