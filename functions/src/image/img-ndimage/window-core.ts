/**
 * Shared sliding-window core for the generic `scipy.ndimage` filters: resolves a
 * `size` or `footprint` window specification to a list of relative offsets and
 * extracts the window samples at every array element under a boundary mode.
 *
 * @packageDocumentation
 */

import {
  type BoundaryMode,
  type CanonicalBoundaryMode,
  type FlatND,
  type NDImage,
  flattenND,
  normalizeAxisParam,
} from '../img-core/types.js';
import { normalizeBoundaryMode, padIndex } from '../img-core/boundary.js';

/** Window specification shared by the N-D neighbourhood filters. */
export interface NeighborhoodOptions {
  /** Box window size (one integer or one per filtered axis). Exclusive with `footprint`. */
  size?: number | readonly number[];
  /** Neighbourhood mask: nonzero entries belong to the window. Exclusive with `size`. */
  footprint?: NDImage;
  /** Boundary extension mode (default `'reflect'`, matching `scipy.ndimage`). */
  mode?: BoundaryMode;
  /** Fill value for `'constant'` mode (default `0`). */
  cval?: number;
  /** Window centre offset (one integer or one per filtered axis, default `0`). */
  origin?: number | readonly number[];
  /** Subset of axes to filter; the window has extent 1 along every other axis. */
  axes?: readonly number[];
}

/** A window resolved against an array of a given rank. */
export interface ResolvedNeighborhood {
  /** `count * ndim` relative integer offsets in footprint row-major order. */
  readonly offsets: Int32Array;
  /** Number of samples in one window. */
  readonly count: number;
  /** Canonical boundary mode. */
  readonly mode: CanonicalBoundaryMode;
  /** Fill value of `'constant'` mode. */
  readonly cval: number;
}

/** Normalizes one possibly negative axis index of an `ndim`-dimensional array. */
export function normalizeImageAxis(fn: string, axis: unknown, ndim: number): number {
  if (typeof axis !== 'number' || !Number.isInteger(axis)) {
    throw new TypeError(`${fn}: axis must be an integer`);
  }
  const norm = axis < 0 ? axis + ndim : axis;
  if (norm < 0 || norm >= ndim) {
    throw new RangeError(`${fn}: axis ${axis} out of bounds for ${ndim}-D array`);
  }
  return norm;
}

/** Normalizes an optional axis list; the default is every axis. Repeated axes are rejected. */
export function normalizeImageAxes(
  fn: string,
  axes: readonly number[] | undefined,
  ndim: number
): number[] {
  if (axes === undefined) return Array.from({ length: ndim }, (_, d) => d);
  if (!Array.isArray(axes)) throw new TypeError(`${fn}: axes must be an array of integers`);
  const out = axes.map((ax) => normalizeImageAxis(fn, ax, ndim));
  if (new Set(out).size !== out.length) throw new RangeError(`${fn}: axes must be unique`);
  return out;
}

/** Validates the `cval` option. */
export function resolveImageCval(fn: string, cval: unknown): number {
  if (cval === undefined) return 0;
  if (typeof cval !== 'number') throw new TypeError(`${fn}: cval must be a number`);
  return cval;
}

/** Validates that `origin` keeps the window centre inside a window of length `size`. */
export function assertWindowOrigin(fn: string, origin: number, size: number): void {
  const lo = -Math.floor(size / 2);
  const hi = Math.floor((size - 1) / 2);
  if (!Number.isInteger(origin) || origin < lo || origin > hi) {
    throw new RangeError(`${fn}: origin (${origin}) must be an integer in [${lo}, ${hi}]`);
  }
}

/** Resolves a {@link NeighborhoodOptions} object for an `ndim`-dimensional array. */
export function resolveNeighborhood(
  fn: string,
  ndim: number,
  options: NeighborhoodOptions
): ResolvedNeighborhood {
  if (options === null || typeof options !== 'object') {
    throw new TypeError(`${fn}: options must be an object`);
  }
  if (options.size === undefined && options.footprint === undefined) {
    throw new RangeError(`${fn}: specify size or footprint`);
  }
  if (options.size !== undefined && options.footprint !== undefined) {
    throw new RangeError(`${fn}: specify either size or footprint, not both`);
  }
  const mode = normalizeBoundaryMode(fn, options.mode ?? 'reflect');
  const cval = resolveImageCval(fn, options.cval);
  const axes = normalizeImageAxes(fn, options.axes, ndim);
  const origins = normalizeAxisParam(fn, 'origin', options.origin ?? 0, axes.length);

  let shape: number[];
  let mask: Float64Array | null = null;
  if (options.footprint !== undefined) {
    const fp = flattenND(fn, options.footprint);
    if (fp.shape.length !== axes.length) {
      throw new RangeError(
        `${fn}: footprint rank (${fp.shape.length}) must match the number of filtered axes (${axes.length})`
      );
    }
    shape = fp.shape;
    mask = fp.data;
  } else {
    shape = normalizeAxisParam(fn, 'size', options.size ?? 1, axes.length);
    for (const s of shape) {
      if (!Number.isInteger(s) || s < 1) {
        throw new RangeError(`${fn}: size entries must be positive integers`);
      }
    }
  }
  shape.forEach((s, j) => assertWindowOrigin(fn, origins[j]!, s));

  const total = shape.reduce((a, b) => a * b, 1);
  const offsets: number[] = [];
  let count = 0;
  const coord = new Array<number>(axes.length).fill(0);
  for (let i = 0; i < total; i++) {
    if (mask === null || mask[i]! !== 0) {
      const off = new Array<number>(ndim).fill(0);
      for (let j = 0; j < axes.length; j++) {
        off[axes[j]!] = coord[j]! - (Math.floor(shape[j]! / 2) + origins[j]!);
      }
      offsets.push(...off);
      count++;
    }
    for (let j = axes.length - 1; j >= 0; j--) {
      coord[j] = coord[j]! + 1;
      if (coord[j]! < shape[j]!) break;
      coord[j] = 0;
    }
  }
  if (count === 0) {
    throw new RangeError(`${fn}: footprint must contain at least one non-zero element`);
  }
  return { offsets: Int32Array.from(offsets), count, mode, cval };
}

/**
 * Extracts the window at every element in row-major order. `visit` receives the flat
 * element index and a buffer that is reused between calls.
 */
export function forEachNeighborhood(
  flat: FlatND,
  win: ResolvedNeighborhood,
  visit: (index: number, samples: Float64Array) => void
): void {
  const { data, shape, strides } = flat;
  const ndim = shape.length;
  const total = data.length;
  const { offsets, count, mode, cval } = win;
  const samples = new Float64Array(count);
  const coord = new Int32Array(ndim);
  for (let i = 0; i < total; i++) {
    for (let k = 0; k < count; k++) {
      let idx = 0;
      for (let d = 0; d < ndim; d++) {
        const m = padIndex(coord[d]! + offsets[k * ndim + d]!, shape[d]!, mode);
        if (m < 0) {
          idx = -1;
          break;
        }
        idx += m * strides[d]!;
      }
      samples[k] = idx < 0 ? cval : data[idx]!;
    }
    visit(i, samples);
    for (let d = ndim - 1; d >= 0; d--) {
      coord[d] = coord[d]! + 1;
      if (coord[d]! < shape[d]!) break;
      coord[d] = 0;
    }
  }
}
