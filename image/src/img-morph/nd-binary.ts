/**
 * N-D binary morphology with SciPy semantics (`scipy.ndimage.binary_*`).
 *
 * Every function reads non-zero elements (`NaN` included, as in NumPy) as true and returns an
 * array of 0 and 1. The default structure is the `3 x 3 x ...` cross.
 *
 * @packageDocumentation
 */

import {
  type FlatND,
  type NDImage,
  computeImgStrides,
  flattenND,
  normalizeAxisParam,
  unflattenND,
} from '../img-core/types.js';
import {
  type NeighborKernel,
  kernelFrom,
  padForKernel,
  reflectKernel,
  withDataOf,
  toBinary,
} from './neighborhood.js';
import { generateBinaryStructure } from './structuring.js';

/** Options shared by the `scipy.ndimage` binary morphology functions. */
export interface NDBinaryOptions {
  /** Structuring element (non-zero members). Default: the cross of connectivity 1. */
  structure?: NDImage;
  /** Shift of the structure origin from `floor(size / 2)`, a scalar or one value per axis. Default 0. */
  origin?: number | readonly number[];
  /** Axes to filter; the structure has one axis for each of them. Default: all axes. */
  axes?: readonly number[];
}

/** Options for {@link binaryErosion} and the functions that iterate it. */
export interface NDBinaryMorphOptions extends NDBinaryOptions {
  /** Number of repetitions; a value below 1 repeats until nothing changes. Default 1. */
  iterations?: number;
  /** Only elements with a non-zero mask are modified at each iteration. */
  mask?: NDImage;
  /** Value outside the image, 0 or 1. Default 0. */
  borderValue?: 0 | 1;
}

/** Options for {@link binaryPropagation}. */
export interface NDPropagationOptions extends NDBinaryOptions {
  /** Region that the propagation cannot leave. */
  mask?: NDImage;
  /** Value outside the image, 0 or 1. Default 0. */
  borderValue?: 0 | 1;
}

/** Options for {@link binaryHitOrMiss}. */
export interface NDHitOrMissOptions {
  /** Shift of the origin of the first structure. Default 0. */
  origin1?: number | readonly number[];
  /** Shift of the origin of the second structure. Default: `origin1`. */
  origin2?: number | readonly number[];
  /** Axes to filter. Default: all axes. */
  axes?: readonly number[];
}

/** Normalizes an axes option to a list of distinct axis numbers. */
export function resolveMorphAxes(
  fn: string,
  axes: readonly number[] | undefined,
  ndim: number
): number[] {
  if (axes === undefined) return Array.from({ length: ndim }, (_, d) => d);
  if (!Array.isArray(axes)) throw new TypeError(`${fn}: axes must be an array of integers`);
  const out = axes.map((a: unknown) => {
    if (typeof a !== 'number') throw new TypeError(`${fn}: axes must be an array of integers`);
    if (!Number.isInteger(a) || a < -ndim || a >= ndim) {
      throw new RangeError(`${fn}: axis ${a} is out of range for a ${ndim}-D array`);
    }
    return a < 0 ? a + ndim : a;
  });
  if (new Set(out).size !== out.length) throw new RangeError(`${fn}: axes must be unique`);
  return out;
}

/** Spreads an array with one axis per entry of `axes` over `ndim` axes, with size 1 elsewhere. */
export function expandToAxes(img: FlatND, axes: readonly number[], ndim: number): FlatND {
  const shape = new Array<number>(ndim).fill(1);
  axes.forEach((a, i) => (shape[a] = img.shape[i]));
  const ordered = axes.every((a, i) => i === 0 || a > axes[i - 1]);
  const strides = computeImgStrides(shape);
  if (ordered) return { data: img.data, shape, strides };
  const data = new Float64Array(img.data.length);
  for (let i = 0; i < data.length; i++) {
    let rem = i;
    let at = 0;
    for (let d = 0; d < axes.length; d++) {
      const c = Math.floor(rem / img.strides[d]);
      rem -= c * img.strides[d];
      at += c * strides[axes[d]];
    }
    data[at] = img.data[i];
  }
  return { data, shape, strides };
}

/** Center `floor(size / 2) + origin` of a structure, checked to lie inside it. */
export function originCenter(
  fn: string,
  shape: readonly number[],
  origin: number | readonly number[],
  axes: readonly number[]
): number[] {
  const shift = new Array<number>(shape.length).fill(0);
  normalizeAxisParam(fn, 'origin', origin, axes.length).forEach((o, i) => (shift[axes[i]] = o));
  return shape.map((s, d) => {
    const c = Math.floor(s / 2) + shift[d];
    if (!Number.isInteger(c) || c < 0 || c >= s) {
      throw new RangeError(`${fn}: origin ${shift[d]} is outside a structure of size ${s}`);
    }
    return c;
  });
}

function binaryKernel(
  fn: string,
  structure: NDImage | undefined,
  origin: number | readonly number[],
  axesOption: readonly number[] | undefined,
  ndim: number,
  complement = false
): NeighborKernel {
  const axes = resolveMorphAxes(fn, axesOption, ndim);
  const given = structure ?? (axes.length > 0 ? generateBinaryStructure(axes.length, 1) : [1]);
  let s = flattenND(fn, given);
  if (s.data.length === 0) throw new RangeError(`${fn}: structure must not be empty`);
  if (s.shape.length !== axes.length) {
    throw new RangeError(`${fn}: structure must have ${axes.length} dimensions`);
  }
  if (complement)
    s = withDataOf(
      s,
      s.data.map((v) => (v === 0 ? 1 : 0))
    );
  const full = expandToAxes(s, axes, ndim);
  return kernelFrom(full, originCenter(fn, full.shape, origin, axes));
}

function readBorder(fn: string, border: unknown): 0 | 1 {
  if (border === undefined || border === 0) return 0;
  if (border === 1) return 1;
  throw new RangeError(`${fn}: borderValue must be 0 or 1`);
}

function readMask(fn: string, mask: NDImage | undefined, img: FlatND): Float64Array | null {
  if (mask === undefined) return null;
  const m = flattenND(fn, mask);
  if (m.shape.join() !== img.shape.join()) {
    throw new RangeError(`${fn}: mask and input must have equal shapes`);
  }
  return m.data;
}

/** One erosion of a 0/1 array; masked-out elements keep their value. */
function erodeOnce(
  img: FlatND,
  k: NeighborKernel,
  border: 0 | 1,
  mask: Float64Array | null
): Float64Array {
  const { data, positions, deltas } = padForKernel(img, k, 'constant', border);
  return img.data.map((v, i) => {
    if (mask && mask[i] === 0) return v;
    for (const delta of deltas) if (data[positions[i] + delta] === 0) return 0;
    return 1;
  });
}

/** Repeated erosion; `iterations < 1` runs to the stable state. */
function erodeRepeated(
  fn: string,
  img: FlatND,
  k: NeighborKernel,
  iterations: number,
  border: 0 | 1,
  mask: Float64Array | null
): Float64Array {
  let cur = img;
  // A structure that holds its origin gives a decreasing sequence, stable after at most one
  // step per element. Without the origin the sequence can alternate for ever.
  const limit = iterations >= 1 ? iterations : img.data.length + 2;
  for (let step = 0; step < limit; step++) {
    const next = erodeOnce(cur, k, border, mask);
    const stable = next.every((v, i) => v === cur.data[i]);
    cur = withDataOf(img, next);
    if (stable) return cur.data;
  }
  if (iterations < 1) {
    throw new RangeError(`${fn}: the iteration has no stable state for this structure`);
  }
  return cur.data;
}

interface Resolved {
  img: FlatND;
  kernel: NeighborKernel;
  iterations: number;
  border: 0 | 1;
  mask: Float64Array | null;
}

function resolveBinary(fn: string, input: NDImage, options: NDBinaryMorphOptions): Resolved {
  const img = toBinary(flattenND(fn, input));
  const iterations = options.iterations ?? 1;
  if (typeof iterations !== 'number') throw new TypeError(`${fn}: iterations must be an integer`);
  if (!Number.isInteger(iterations)) throw new RangeError(`${fn}: iterations must be an integer`);
  return {
    img,
    kernel: binaryKernel(
      fn,
      options.structure,
      options.origin ?? 0,
      options.axes,
      img.shape.length
    ),
    iterations,
    border: readBorder(fn, options.borderValue),
    mask: readMask(fn, options.mask, img),
  };
}

function erodeResolved(fn: string, r: Resolved, img: FlatND = r.img): FlatND {
  return withDataOf(img, erodeRepeated(fn, img, r.kernel, r.iterations, r.border, r.mask));
}

/** Dilation is the erosion of the complement by the reflected structure. */
function dilateResolved(fn: string, r: Resolved, img: FlatND = r.img): FlatND {
  const not = withDataOf(
    img,
    img.data.map((v) => 1 - v)
  );
  const out = erodeRepeated(
    fn,
    not,
    reflectKernel(r.kernel),
    r.iterations,
    r.border === 1 ? 0 : 1,
    r.mask
  );
  return withDataOf(
    img,
    out.map((v) => 1 - v)
  );
}

/**
 * Erodes a binary array (`scipy.ndimage.binary_erosion`): an element stays 1 when every member
 * of the structure placed on it covers a non-zero element.
 *
 * @param input - N-D array; non-zero elements are true
 * @param options - Structure, iterations, mask, border value, origin and axes
 * @returns Array of 0 and 1
 *
 * @example
 * binaryErosion([0, 1, 1, 1, 0]) // [0, 0, 1, 0, 0]
 */
export function binaryErosion(input: NDImage, options: NDBinaryMorphOptions = {}): NDImage {
  const fn = 'binaryErosion';
  const r = resolveBinary(fn, input, options);
  return unflattenND(erodeResolved(fn, r).data, r.img.shape);
}

/**
 * Dilates a binary array (`scipy.ndimage.binary_dilation`).
 *
 * @param input - N-D array; non-zero elements are true
 * @param options - Structure, iterations, mask, border value, origin and axes
 * @returns Array of 0 and 1
 *
 * @example
 * binaryDilation([0, 0, 1, 0, 0]) // [0, 1, 1, 1, 0]
 */
export function binaryDilation(input: NDImage, options: NDBinaryMorphOptions = {}): NDImage {
  const fn = 'binaryDilation';
  const r = resolveBinary(fn, input, options);
  return unflattenND(dilateResolved(fn, r).data, r.img.shape);
}

/**
 * Erodes `iterations` times, then dilates `iterations` times (`scipy.ndimage.binary_opening`).
 *
 * @param input - N-D array; non-zero elements are true
 * @param options - Structure, iterations, mask, border value, origin and axes
 * @returns Array of 0 and 1
 */
export function binaryOpening(input: NDImage, options: NDBinaryMorphOptions = {}): NDImage {
  const fn = 'binaryOpening';
  const r = resolveBinary(fn, input, options);
  return unflattenND(dilateResolved(fn, r, erodeResolved(fn, r)).data, r.img.shape);
}

/**
 * Dilates `iterations` times, then erodes `iterations` times (`scipy.ndimage.binary_closing`).
 * With the default `borderValue: 0` the erosion clears elements next to the border, as in SciPy.
 *
 * @param input - N-D array; non-zero elements are true
 * @param options - Structure, iterations, mask, border value, origin and axes
 * @returns Array of 0 and 1
 */
export function binaryClosing(input: NDImage, options: NDBinaryMorphOptions = {}): NDImage {
  const fn = 'binaryClosing';
  const r = resolveBinary(fn, input, options);
  return unflattenND(erodeResolved(fn, r, dilateResolved(fn, r)).data, r.img.shape);
}

/**
 * Dilates until nothing changes, inside `mask` (`scipy.ndimage.binary_propagation`): the parts of
 * the mask that are connected to `input`.
 *
 * @param input - Seed array
 * @param options - Structure, mask, border value, origin and axes
 * @returns Array of 0 and 1
 */
export function binaryPropagation(input: NDImage, options: NDPropagationOptions = {}): NDImage {
  const fn = 'binaryPropagation';
  const r = resolveBinary(fn, input, { ...options, iterations: -1 });
  return unflattenND(dilateResolved(fn, r).data, r.img.shape);
}

/**
 * Fills the holes of a binary array (`scipy.ndimage.binary_fill_holes`): sets every zero element
 * that is not connected to the border.
 *
 * @param input - N-D array; non-zero elements are true
 * @param options - Structure (the connectivity of the background), origin and axes
 * @returns Array of 0 and 1
 *
 * @example
 * binaryFillHoles([[1, 1, 1], [1, 0, 1], [1, 1, 1]]) // the 3 x 3 array of ones
 */
export function binaryFillHoles(input: NDImage, options: NDBinaryOptions = {}): NDImage {
  const fn = 'binaryFillHoles';
  const r = resolveBinary(fn, input, options);
  const seed = withDataOf(r.img, new Float64Array(r.img.data.length));
  const outside = dilateResolved(
    fn,
    { ...r, iterations: -1, border: 1, mask: r.img.data.map((v) => 1 - v) },
    seed
  );
  return unflattenND(
    outside.data.map((v) => 1 - v),
    r.img.shape
  );
}

/**
 * Hit-or-miss transform (`scipy.ndimage.binary_hit_or_miss`): the positions where `structure1`
 * fits the foreground and `structure2` fits the background. Everything outside the array is
 * background.
 *
 * @param input - N-D array; non-zero elements are true
 * @param structure1 - Foreground pattern. Default: the cross of connectivity 1
 * @param structure2 - Background pattern. Default: the complement of `structure1`
 * @param options - Origins and axes
 * @returns Array of 0 and 1
 */
export function binaryHitOrMiss(
  input: NDImage,
  structure1?: NDImage,
  structure2?: NDImage,
  options: NDHitOrMissOptions = {}
): NDImage {
  const fn = 'binaryHitOrMiss';
  const img = toBinary(flattenND(fn, input));
  const ndim = img.shape.length;
  const origin1 = options.origin1 ?? 0;
  const hit = binaryKernel(fn, structure1, origin1, options.axes, ndim);
  const miss = binaryKernel(
    fn,
    structure2 ?? structure1,
    options.origin2 ?? origin1,
    options.axes,
    ndim,
    structure2 === undefined
  );
  const fg = erodeOnce(img, hit, 0, null);
  const bg = erodeOnce(
    withDataOf(
      img,
      img.data.map((v) => 1 - v)
    ),
    miss,
    1,
    null
  );
  return unflattenND(
    fg.map((v, i) => v * bg[i]),
    img.shape
  );
}
