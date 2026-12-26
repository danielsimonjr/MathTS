/**
 * Neighbourhood kernels and the padded-window erosion and dilation that every morphology
 * function of this directory uses.
 *
 * @packageDocumentation
 */

import { padIndex } from '../img-core/boundary.js';
import {
  type CanonicalBoundaryMode,
  type FlatND,
  type NDImage,
  computeImgStrides,
  flattenND,
} from '../img-core/types.js';
import type { StructuringElement } from './structuring.js';

/** Members of a neighbourhood as displacements from its origin, with optional heights. */
export interface NeighborKernel {
  /** Displacements, `ndim` numbers per member. */
  offsets: Int32Array;
  /** Number of axes. */
  ndim: number;
  /** One height per member; absent for a flat kernel. */
  heights?: Float64Array;
}

/** Collects the members (non-zero elements) of `footprint` relative to `center`. */
export function kernelFrom(
  footprint: FlatND,
  center: readonly number[],
  heights?: Float64Array
): NeighborKernel {
  const ndim = footprint.shape.length;
  const offsets: number[] = [];
  const h: number[] = [];
  for (let i = 0; i < footprint.data.length; i++) {
    if (footprint.data[i] === 0) continue;
    let rem = i;
    for (let d = 0; d < ndim; d++) {
      const c = Math.floor(rem / footprint.strides[d]);
      rem -= c * footprint.strides[d];
      offsets.push(c - center[d]);
    }
    if (heights) h.push(heights[i]);
  }
  return {
    offsets: Int32Array.from(offsets),
    ndim,
    heights: heights ? Float64Array.from(h) : undefined,
  };
}

/** The point reflection of a kernel about its origin. */
export function reflectKernel(k: NeighborKernel): NeighborKernel {
  return { ...k, offsets: k.offsets.map((o) => -o) };
}

/** Structuring-element argument of the MATLAB functions: a `strel` result or a plain array. */
export type StrelInput = StructuringElement | NDImage;

/**
 * Resolves a MATLAB structuring element for an image of rank `ndim`; the origin is
 * `floor((size - 1) / 2)`. A 2-D element applies to a 3-D image plane by plane.
 */
export function resolveStrel(fn: string, se: StrelInput, ndim: number): NeighborKernel {
  let nhood: FlatND;
  let heights: Float64Array | undefined;
  if (Array.isArray(se)) {
    nhood = flattenND(fn, se);
  } else if (se !== null && typeof se === 'object' && 'neighborhood' in se) {
    nhood = flattenND(fn, se.neighborhood);
    if (se.height !== undefined) {
      const h = flattenND(fn, se.height);
      if (h.shape.join() !== nhood.shape.join()) {
        throw new RangeError(`${fn}: neighborhood and height must have equal shapes`);
      }
      heights = h.data;
    }
  } else {
    throw new TypeError(`${fn}: expected a structuring element`);
  }
  if (nhood.data.length === 0) throw new RangeError(`${fn}: empty structuring element`);
  if (nhood.shape.length > ndim) {
    throw new RangeError(`${fn}: the structuring element has more dimensions than the image`);
  }
  const shape = nhood.shape.concat(new Array<number>(ndim - nhood.shape.length).fill(1));
  const full: FlatND = { data: nhood.data, shape, strides: computeImgStrides(shape) };
  return kernelFrom(
    full,
    shape.map((s) => Math.floor((s - 1) / 2)),
    heights
  );
}

/** An image with a margin wide enough for a kernel. */
export interface PaddedWindow {
  /** Padded samples. */
  data: Float64Array;
  /** Position in `data` of each image element. */
  positions: Int32Array;
  /** Displacement in `data` of each kernel member. */
  deltas: Int32Array;
}

/** Pads `img` so that every kernel member stays inside the padded buffer. */
export function padForKernel(
  img: FlatND,
  k: NeighborKernel,
  mode: CanonicalBoundaryMode,
  cval: number
): PaddedWindow {
  const { ndim } = k;
  const lo = new Array<number>(ndim).fill(0);
  const hi = new Array<number>(ndim).fill(0);
  for (let i = 0; i < k.offsets.length; i++) {
    const d = i % ndim;
    lo[d] = Math.max(lo[d], -k.offsets[i]);
    hi[d] = Math.max(hi[d], k.offsets[i]);
  }
  const shape = img.shape.map((s, d) => s + lo[d] + hi[d]);
  const strides = computeImgStrides(shape);
  const data = new Float64Array(shape.reduce((a, b) => a * b, 1));
  const positions = new Int32Array(img.data.length);
  // Source index of every padded index, per axis (-1 selects cval).
  const maps = shape.map((n, d) =>
    Int32Array.from({ length: n }, (_, i) => padIndex(i - lo[d], img.shape[d], mode))
  );
  const fill = (d: number, at: number, src: number, inside: boolean): void => {
    if (d === ndim) {
      data[at] = src < 0 ? cval : img.data[src];
      if (inside) positions[src] = at;
      return;
    }
    for (let i = 0; i < shape[d]; i++) {
      const m = maps[d][i];
      fill(
        d + 1,
        at + i * strides[d],
        src < 0 || m < 0 ? -1 : src + m * img.strides[d],
        inside && i >= lo[d] && i < lo[d] + img.shape[d]
      );
    }
  };
  if (img.data.length > 0) fill(0, 0, 0, true);
  const deltas = new Int32Array(k.offsets.length / ndim);
  for (let i = 0; i < k.offsets.length; i++) {
    deltas[Math.floor(i / ndim)] += k.offsets[i] * strides[i % ndim];
  }
  return { data, positions, deltas };
}

/**
 * Minimum of `f(x + b) - h(b)` over the kernel members `b`. `NaN` propagates; an empty kernel
 * gives `Infinity`.
 */
export function erodeFlatND(
  img: FlatND,
  k: NeighborKernel,
  mode: CanonicalBoundaryMode,
  cval: number
): Float64Array {
  const { data, positions, deltas } = padForKernel(img, k, mode, cval);
  const { heights } = k;
  const out = new Float64Array(positions.length);
  for (let i = 0; i < out.length; i++) {
    let best = Infinity;
    for (let j = 0; j < deltas.length; j++) {
      const v = heights
        ? data[positions[i] + deltas[j]] - heights[j]
        : data[positions[i] + deltas[j]];
      if (!(v >= best)) best = v;
      if (Number.isNaN(best)) break;
    }
    out[i] = best;
  }
  return out;
}

/** Maximum of `f(x - b) + h(b)` over the kernel members `b`; an empty kernel gives `-Infinity`. */
export function dilateFlatND(
  img: FlatND,
  k: NeighborKernel,
  mode: CanonicalBoundaryMode,
  cval: number
): Float64Array {
  const negated: FlatND = { ...img, data: img.data.map((v) => -v) };
  return erodeFlatND(negated, reflectKernel(k), mode, -cval).map((v) => 0 - v);
}

/** The value of a flat array `data` with the shape and strides of `img`. */
export function withDataOf(img: FlatND, data: Float64Array): FlatND {
  return { data, shape: img.shape, strides: img.strides };
}

/** Maps every element to 1 (non-zero, `NaN` included) or 0. */
export function toBinary(img: FlatND): FlatND {
  return withDataOf(
    img,
    img.data.map((v) => (v === 0 ? 0 : 1))
  );
}
