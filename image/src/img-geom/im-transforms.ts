/**
 * Cropping, rotation and translation of images and volumes: `imcrop`, `imcrop3`, `imrotate`,
 * `imrotate3`, `imtranslate` (MATLAB).
 *
 * Coordinates are 0-based: the centre of the first pixel is at 0. A MATLAB rectangle
 * `[x, y, w, h]` is therefore `[x - 1, y - 1, w, h]` here.
 *
 * @packageDocumentation
 */

import {
  type FlatND,
  type Image2D,
  type Image3D,
  type NDImage,
  assertImageFiniteNumber,
  computeImgStrides,
  flattenND,
  unflattenND,
} from '../img-core/types.js';
import { type GridMethod, createGridSampler, gridKernel } from './grid-sample.js';
import { cosSinDegrees, fillByIndex } from './nd-transforms.js';

/** Reads an image with two spatial axes, or a volume with three. */
function readSpatial(fn: string, image: NDImage, ranks: readonly number[]): FlatND {
  const img = flattenND(fn, image);
  if (!ranks.includes(img.shape.length)) {
    throw new TypeError(`${fn}: expected an array with ${ranks.join(' or ')} axes`);
  }
  if (img.data.length === 0) throw new RangeError(`${fn}: image must not be empty`);
  return img;
}

function readVector(fn: string, name: string, v: readonly number[], n: number): number[] {
  if (!Array.isArray(v)) throw new TypeError(`${fn}: ${name} must be an array of ${n} numbers`);
  if (v.length !== n) throw new RangeError(`${fn}: ${name} must hold ${n} numbers`);
  return v.map((c, i) => assertImageFiniteNumber(fn, `${name}[${i}]`, c));
}

/** Copies the inclusive index box `[lo, hi]` of the leading axes. */
function cropBox(img: FlatND, lo: readonly number[], hi: readonly number[]): NDImage {
  const from = img.shape.map((_, d) => (d < lo.length ? Math.max(0, lo[d]) : 0));
  const shape = img.shape.map((s, d) =>
    d < hi.length ? Math.max(0, Math.min(s - 1, hi[d]) - from[d] + 1) : s
  );
  if (shape.some((s) => s === 0)) return [];
  const data = fillByIndex(
    shape,
    (idx) => img.data[idx.reduce((at, i, d) => at + (i + from[d]) * img.strides[d], 0)]
  );
  return unflattenND(data, shape);
}

/**
 * Crops an image (MATLAB `imcrop`).
 *
 * The result holds the pixels from `round(x)` to `round(x + width)` and from `round(y)` to
 * `round(y + height)`, both ends included, so an integer rectangle gives `height + 1` rows and
 * `width + 1` columns. The part of the rectangle outside the image is dropped.
 *
 * @param image - `rows x cols` image or `rows x cols x channels` colour image
 * @param rect - `[x, y, width, height]` in 0-based pixel-centre coordinates, `x` along the columns
 * @returns Cropped image, `[]` when the rectangle misses the image
 *
 * @example
 * imcrop([[1, 2, 3], [4, 5, 6], [7, 8, 9]], [1, 0, 1, 1]) // [[2, 3], [5, 6]]
 */
export function imcrop(image: Image2D, rect: readonly number[]): Image2D;
export function imcrop(image: Image3D, rect: readonly number[]): Image3D;
export function imcrop(image: Image2D | Image3D, rect: readonly number[]): NDImage {
  const fn = 'imcrop';
  const img = readSpatial(fn, image, [2, 3]);
  const [x, y, w, h] = readVector(fn, 'rect', rect, 4);
  if (w < 0 || h < 0) throw new RangeError(`${fn}: width and height must be non-negative`);
  return cropBox(img, [Math.round(y), Math.round(x)], [Math.round(y + h), Math.round(x + w)]);
}

/**
 * Crops a volume (MATLAB `imcrop3`), with the rules of {@link imcrop}.
 *
 * @param volume - Volume indexed `[row][column][plane]`
 * @param cuboid - `[x, y, z, width, height, depth]` in 0-based coordinates: `x` along the
 *   columns, `y` along the rows, `z` along the planes
 * @returns Cropped volume, `[]` when the cuboid misses the volume
 */
export function imcrop3(volume: Image3D, cuboid: readonly number[]): Image3D {
  const fn = 'imcrop3';
  const img = readSpatial(fn, volume, [3]);
  const [x, y, z, w, h, d] = readVector(fn, 'cuboid', cuboid, 6);
  if (w < 0 || h < 0 || d < 0) {
    throw new RangeError(`${fn}: width, height and depth must be non-negative`);
  }
  return cropBox(img, [y, x, z].map(Math.round), [y + h, x + w, z + d].map(Math.round)) as Image3D;
}

/** Bounding box of a rotation: `'loose'` holds the whole result, `'crop'` keeps the size. */
export type RotateBoundingBox = 'loose' | 'crop';

function assertBoundingBox(fn: string, bbox: unknown): RotateBoundingBox {
  if (bbox !== 'loose' && bbox !== 'crop') {
    throw new TypeError(`${fn}: bbox must be 'loose' or 'crop'`);
  }
  return bbox;
}

/**
 * Resamples an image about its centre: `inverse` maps an output offset from the centre to an
 * input offset, over the leading axes.
 */
function rotateCentred(
  img: FlatND,
  outShape: readonly number[],
  inverse: readonly (readonly number[])[],
  sample: ReturnType<typeof createGridSampler>
): NDImage {
  const rank = inverse.length;
  const shape = [...outShape, ...img.shape.slice(rank)];
  const out = new Float64Array(shape.reduce((a, b) => a * b, 1));
  const strides = computeImgStrides(shape);
  const point = new Array<number>(rank);
  fillByIndex(outShape, (idx) => {
    for (let r = 0; r < rank; r++) {
      let s = (img.shape[r] - 1) / 2;
      for (let c = 0; c < rank; c++) s += inverse[r][c] * (idx[c] - (outShape[c] - 1) / 2);
      point[r] = s;
    }
    sample(
      point,
      out,
      idx.reduce((at, i, d) => at + i * strides[d], 0)
    );
    return 0;
  });
  return unflattenND(out, shape);
}

/** Size of the box around the pixel centres after the rotation with the inverse `m`. */
function looseShape(shape: readonly number[], m: readonly (readonly number[])[]): number[] {
  // The rows of the forward rotation are the columns of its inverse.
  return m.map(
    (_, c) => Math.round(m.reduce((s, row, r) => s + Math.abs(row[c]) * (shape[r] - 1), 0)) + 1
  );
}

/**
 * Rotates an image counterclockwise about its centre (MATLAB `imrotate`; also the Mathcad image
 * function `rotate(M, angle)`). Pixels outside the input are 0. Multiples of 90 degrees are
 * exact.
 *
 * With `bbox = 'loose'` an axis gets `round(extent) + 1` pixels, where `extent` is the distance
 * between the outermost rotated pixel centres.
 *
 * @param image - `rows x cols` image or `rows x cols x channels` colour image
 * @param angle - Angle in degrees; positive is counterclockwise as displayed (row 0 on top)
 * @param method - `'nearest'` (default), `'bilinear'` or `'bicubic'`
 * @param bbox - `'loose'` (default) or `'crop'`
 * @returns Rotated image
 *
 * @example
 * imrotate([[1, 2], [3, 4]], 90) // [[2, 4], [1, 3]]
 */
export function imrotate(
  image: Image2D,
  angle: number,
  method?: GridMethod,
  bbox?: RotateBoundingBox
): Image2D;
export function imrotate(
  image: Image3D,
  angle: number,
  method?: GridMethod,
  bbox?: RotateBoundingBox
): Image3D;
export function imrotate(
  image: Image2D | Image3D,
  angle: number,
  method: GridMethod = 'nearest',
  bbox: RotateBoundingBox = 'loose'
): NDImage {
  const fn = 'imrotate';
  const img = readSpatial(fn, image, [2, 3]);
  const [c, s] = cosSinDegrees(assertImageFiniteNumber(fn, 'angle', angle));
  const kernel = gridKernel(fn, method);
  const inverse = [
    [c, s],
    [-s, c],
  ];
  const sides = img.shape.slice(0, 2);
  const out = assertBoundingBox(fn, bbox) === 'crop' ? sides : looseShape(sides, inverse);
  return rotateCentred(img, out, inverse, createGridSampler(img, 2, kernel, 0, 'strict'));
}

/** Options for {@link imrotate3}. */
export interface Imrotate3Options {
  /** `'nearest'`, `'linear'` (default) or `'cubic'`. */
  method?: GridMethod;
  /** `'loose'` (default) or `'crop'`. */
  bbox?: RotateBoundingBox;
  /** Value of the voxels outside the input. Default 0. */
  fillValues?: number;
}

/**
 * Rotates a volume about an axis through its centre (MATLAB `imrotate3`).
 *
 * The sense is that of {@link imrotate}: with `axis = [0, 0, 1]` every plane `[row][column]`
 * turns counterclockwise as displayed.
 *
 * @param volume - Volume indexed `[row][column][plane]`
 * @param angle - Angle in degrees
 * @param axis - Direction `[x, y, z]` of the axis: `x` along the columns, `y` along the rows,
 *   `z` along the planes
 * @param options - Method, bounding box and fill value
 * @returns Rotated volume
 */
export function imrotate3(
  volume: Image3D,
  angle: number,
  axis: readonly [number, number, number],
  options: Imrotate3Options = {}
): Image3D {
  const fn = 'imrotate3';
  const img = readSpatial(fn, volume, [3]);
  const [c, s] = cosSinDegrees(assertImageFiniteNumber(fn, 'angle', angle));
  const w = readVector(fn, 'axis', axis, 3);
  const norm = Math.hypot(...w);
  if (norm === 0) throw new RangeError(`${fn}: axis must not be the zero vector`);
  const [x, y, z] = w.map((v) => v / norm);
  const kernel = gridKernel(fn, options.method ?? 'linear');
  const fill = options.fillValues ?? 0;
  if (typeof fill !== 'number') throw new TypeError(`${fn}: fillValues must be a number`);
  // Rodrigues' formula in the axis order [row, column, plane] = [y, x, z].
  const u = [y, x, z];
  const cross = [
    [0, z, -x],
    [-z, 0, y],
    [x, -y, 0],
  ];
  const inverse = u.map((ui, i) =>
    u.map((uj, j) => (i === j ? c : 0) + (1 - c) * ui * uj + s * cross[i][j])
  );
  const out =
    assertBoundingBox(fn, options.bbox ?? 'loose') === 'crop'
      ? img.shape
      : looseShape(img.shape, inverse);
  return rotateCentred(
    img,
    out,
    inverse,
    createGridSampler(img, 3, kernel, fill, 'strict')
  ) as Image3D;
}

/** Options for {@link imtranslate}. */
export interface ImtranslateOptions {
  /** `'nearest'`, `'linear'` (default) or `'cubic'`. */
  method?: GridMethod;
  /** Value outside the input; it blends with the border at a fractional shift. Default 0. */
  fillValues?: number;
  /** `'same'` (default) keeps the size; `'full'` grows it to hold the whole input. */
  outputView?: 'same' | 'full';
}

/**
 * Translates an image or a volume (MATLAB `imtranslate`).
 *
 * @param image - `rows x cols` image, `rows x cols x channels` colour image, or volume
 * @param translation - `[tx, ty]` or, for a volume, `[tx, ty, tz]`: `tx` along the columns, `ty`
 *   along the rows, `tz` along the planes; fractions are allowed
 * @param options - Method, fill value and output view
 * @returns Translated image
 *
 * @example
 * imtranslate([[1, 2], [3, 4]], [1, 0]) // [[0, 1], [0, 3]]
 */
export function imtranslate(
  image: Image2D,
  translation: readonly number[],
  options?: ImtranslateOptions
): Image2D;
export function imtranslate(
  image: Image3D,
  translation: readonly number[],
  options?: ImtranslateOptions
): Image3D;
export function imtranslate(
  image: Image2D | Image3D,
  translation: readonly number[],
  options: ImtranslateOptions = {}
): NDImage {
  const fn = 'imtranslate';
  const img = readSpatial(fn, image, [2, 3]);
  const rank = Array.isArray(translation) && translation.length === 3 ? 3 : 2;
  if (rank > img.shape.length) throw new RangeError(`${fn}: translation has too many entries`);
  const t = readVector(fn, 'translation', translation, rank);
  const kernel = gridKernel(fn, options.method ?? 'linear');
  const fill = options.fillValues ?? 0;
  if (typeof fill !== 'number') throw new TypeError(`${fn}: fillValues must be a number`);
  const view = options.outputView ?? 'same';
  if (view !== 'same' && view !== 'full') {
    throw new TypeError(`${fn}: outputView must be 'same' or 'full'`);
  }
  const by = rank === 3 ? [t[1], t[0], t[2]] : [t[1], t[0]];
  const grow = by.map((v) => (view === 'full' ? Math.ceil(Math.abs(v)) : 0));
  const start = by.map((v, d) => (v < 0 ? -grow[d] : 0));
  const outShape = by.map((_, d) => img.shape[d] + grow[d]);
  const shape = [...outShape, ...img.shape.slice(rank)];
  const strides = computeImgStrides(shape);
  const out = new Float64Array(shape.reduce((a, b) => a * b, 1));
  const sample = createGridSampler(img, rank, kernel, fill, 'blend');
  const point = new Array<number>(rank);
  fillByIndex(outShape, (idx) => {
    for (let d = 0; d < rank; d++) point[d] = idx[d] + start[d] - by[d];
    sample(
      point,
      out,
      idx.reduce((at, i, d) => at + i * strides[d], 0)
    );
    return 0;
  });
  return unflattenND(out, shape);
}
