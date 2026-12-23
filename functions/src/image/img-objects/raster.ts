/**
 * Raster helper shared by the Wolfram image functions: one flat representation for gray
 * (`H x W`) and multi-channel (`H x W x C`) images.
 *
 * @packageDocumentation
 */

import {
  type FlatND,
  type Image2D,
  type Image3D,
  assert2DImage,
  assertImageFiniteNumber,
  flatTo2D,
  flatTo3D,
  flattenND,
} from '../img-core/types.js';

/** A gray image (`rows x cols`) or a multi-channel image (`rows x cols x channels`). */
export type RasterImage = Image2D | Image3D;

/** Flat raster: `data[(r * cols + c) * channels + k]`. */
export interface Raster {
  /** Image height. */
  readonly rows: number;
  /** Image width. */
  readonly cols: number;
  /** Values per pixel (1 for a gray image). */
  readonly channels: number;
  /** Whether the nested form has a channel axis. */
  readonly color: boolean;
  /** Pixel values, channels interleaved. */
  readonly data: Float64Array;
}

/** Validates and flattens an image. An image without pixels is an error unless allowed. */
export function readRaster(fn: string, image: unknown, allowEmpty = false): Raster {
  const flat: FlatND = flattenND(fn, image);
  const [rows = 0, cols = 0, channels = 1] = flat.shape;
  if (flat.data.length === 0) {
    if (!allowEmpty) throw new RangeError(`${fn}: image must not be empty`);
    return { rows, cols, channels, color: false, data: flat.data };
  }
  if (flat.shape.length !== 2 && flat.shape.length !== 3) {
    throw new TypeError(`${fn}: expected an H x W or an H x W x C numeric array`);
  }
  return { rows, cols, channels, color: flat.shape.length === 3, data: flat.data };
}

/** Rebuilds the nested form of a raster. */
export function writeRaster(r: Raster): RasterImage {
  return r.color ? flatTo3D(r.data, r.rows, r.cols, r.channels) : flatTo2D(r.data, r.rows, r.cols);
}

/** Like {@link writeRaster}, typed as the input image form that the raster came from. */
export function writeRasterAs<T extends RasterImage>(_like: T, r: Raster): T {
  return writeRaster(r) as T;
}

/** Extracts channel `k` as one flat plane. */
export function rasterPlane(r: Raster, k: number): Float64Array {
  const out = new Float64Array(r.rows * r.cols);
  for (let i = 0; i < out.length; i++) out[i] = r.data[i * r.channels + k]!;
  return out;
}

/** Interleaves equal-size planes to a raster. */
export function planesToRaster(
  planes: readonly Float64Array[],
  rows: number,
  cols: number,
  color: boolean
): Raster {
  const channels = planes.length;
  const data = new Float64Array(rows * cols * channels);
  planes.forEach((p, k) => {
    for (let i = 0; i < p.length; i++) data[i * channels + k] = p[i]!;
  });
  return { rows, cols, channels, color, data };
}

/** Applies a gray-image operation to every channel of an image. */
export function mapPlanes<T extends RasterImage>(
  fn: string,
  image: T,
  op: (plane: Image2D) => Image2D
): T {
  const r = readRaster(fn, image, true);
  if (r.data.length === 0) return writeRasterAs(image, r);
  let rows = r.rows;
  let cols = r.cols;
  const planes = Array.from({ length: r.channels }, (_, k) => {
    const res = assert2DImage(fn, op(flatTo2D(rasterPlane(r, k), r.rows, r.cols)));
    rows = res.rows;
    cols = res.cols;
    return res.data;
  });
  return writeRasterAs(image, planesToRaster(planes, rows, cols, r.color));
}

/** Channel mean of every pixel (the intensity used by the region functions). */
export function rasterIntensity(r: Raster): Float64Array {
  if (r.channels === 1) return Float64Array.from(r.data);
  const out = new Float64Array(r.rows * r.cols);
  for (let i = 0; i < out.length; i++) {
    let s = 0;
    for (let k = 0; k < r.channels; k++) s += r.data[i * r.channels + k]!;
    out[i] = s / r.channels;
  }
  return out;
}

/** Validates a non-negative integer pixel radius. */
export function assertPixelRadius(fn: string, radius: unknown, name = 'radius'): number {
  const r = assertImageFiniteNumber(fn, name, radius);
  if (!Number.isInteger(r) || r < 0) {
    throw new RangeError(`${fn}: ${name} must be a non-negative integer`);
  }
  return r;
}

/** Validates a finite number in `[lo, hi]`. */
export function assertInInterval(
  fn: string,
  name: string,
  value: unknown,
  lo: number,
  hi: number
): number {
  const v = assertImageFiniteNumber(fn, name, value);
  if (v < lo || v > hi) throw new RangeError(`${fn}: ${name} must be in [${lo}, ${hi}]`);
  return v;
}
