/**
 * N-D greyscale morphology with SciPy semantics (`scipy.ndimage.grey_*`, `morphological_*`).
 *
 * @packageDocumentation
 */

import { normalizeBoundaryMode } from '../img-core/boundary.js';
import {
  type BoundaryMode,
  type CanonicalBoundaryMode,
  type FlatND,
  type NDImage,
  assertImagePositiveInt,
  computeImgStrides,
  flattenND,
  unflattenND,
} from '../img-core/types.js';
import { expandToAxes, originCenter, resolveMorphAxes } from './nd-binary.js';
import {
  type NeighborKernel,
  dilateFlatND,
  erodeFlatND,
  kernelFrom,
  withDataOf,
} from './neighborhood.js';

/**
 * Options of the `scipy.ndimage` greyscale morphology functions. At least one of `size`,
 * `footprint` and `structure` is necessary.
 */
export interface GreyMorphOptions {
  /** Shape of a flat, full neighbourhood, a scalar or one value per axis. */
  size?: number | readonly number[];
  /** Members (non-zero) of the neighbourhood. */
  footprint?: NDImage;
  /** Heights of a non-flat element; without a `footprint` every element is a member. */
  structure?: NDImage;
  /** Boundary mode. Default `'reflect'`. */
  mode?: BoundaryMode;
  /** Fill value of the constant mode. Default 0. */
  cval?: number;
  /** Shift of the origin from `floor(size / 2)`, a scalar or one value per axis. Default 0. */
  origin?: number | readonly number[];
  /** Axes to filter. Default: all axes. */
  axes?: readonly number[];
}

interface GreyFilter {
  img: FlatND;
  kernel: NeighborKernel;
  mode: CanonicalBoundaryMode;
  cval: number;
}

function resolveGrey(fn: string, input: NDImage, options: GreyMorphOptions): GreyFilter {
  const img = flattenND(fn, input);
  const ndim = img.shape.length;
  const { size, footprint, structure } = options;
  if (size === undefined && footprint === undefined && structure === undefined) {
    throw new TypeError(`${fn}: size, footprint or structure must be specified`);
  }
  const axes = resolveMorphAxes(fn, options.axes, ndim);
  const heights = structure === undefined ? undefined : flattenND(fn, structure);
  let members: FlatND;
  if (footprint !== undefined) {
    members = flattenND(fn, footprint);
  } else {
    const shape =
      heights?.shape ??
      axes.map((_, i) => assertImagePositiveInt(fn, 'size', Array.isArray(size) ? size[i] : size));
    if (Array.isArray(size) && !heights && size.length !== axes.length) {
      throw new RangeError(`${fn}: size must hold ${axes.length} integers`);
    }
    members = {
      data: new Float64Array(shape.reduce((a, b) => a * b, 1)).fill(1),
      shape,
      strides: computeImgStrides(shape),
    };
  }
  if (members.data.length === 0) throw new RangeError(`${fn}: the structure must not be empty`);
  if (members.shape.length !== axes.length) {
    throw new RangeError(`${fn}: the structure must have ${axes.length} dimensions`);
  }
  if (heights && heights.shape.join() !== members.shape.join()) {
    throw new RangeError(`${fn}: footprint and structure must have equal shapes`);
  }
  const full = expandToAxes(members, axes, ndim);
  const center = originCenter(fn, full.shape, options.origin ?? 0, axes);
  const kernel = kernelFrom(
    full,
    center,
    heights ? expandToAxes(heights, axes, ndim).data : undefined
  );
  if (kernel.offsets.length === 0) {
    throw new RangeError(`${fn}: the footprint must have at least one non-zero element`);
  }
  const cval = options.cval ?? 0;
  if (typeof cval !== 'number') throw new TypeError(`${fn}: cval must be a number`);
  return { img, kernel, mode: normalizeBoundaryMode(fn, options.mode ?? 'reflect'), cval };
}

const erodeStep = (f: GreyFilter, data = f.img.data): Float64Array =>
  erodeFlatND(withDataOf(f.img, data), f.kernel, f.mode, f.cval);
const dilateStep = (f: GreyFilter, data = f.img.data): Float64Array =>
  dilateFlatND(withDataOf(f.img, data), f.kernel, f.mode, f.cval);

/**
 * Greyscale erosion (`scipy.ndimage.grey_erosion`): the minimum of `input - structure` over the
 * neighbourhood. `NaN` propagates.
 *
 * @param input - N-D numeric array
 * @param options - Neighbourhood, boundary mode, origin and axes
 * @returns Eroded array
 *
 * @example
 * greyErosion([3, 1, 4, 1, 5], { size: 3 }) // [1, 1, 1, 1, 1]
 */
export function greyErosion(input: NDImage, options: GreyMorphOptions): NDImage {
  const f = resolveGrey('greyErosion', input, options);
  return unflattenND(erodeStep(f), f.img.shape);
}

/**
 * Greyscale dilation (`scipy.ndimage.grey_dilation`): the maximum of `input + structure` over
 * the reflected neighbourhood. `NaN` propagates.
 *
 * @param input - N-D numeric array
 * @param options - Neighbourhood, boundary mode, origin and axes
 * @returns Dilated array
 *
 * @example
 * greyDilation([3, 1, 4, 1, 5], { size: 3 }) // [3, 4, 4, 5, 5]
 */
export function greyDilation(input: NDImage, options: GreyMorphOptions): NDImage {
  const f = resolveGrey('greyDilation', input, options);
  return unflattenND(dilateStep(f), f.img.shape);
}

/**
 * Greyscale opening, an erosion followed by a dilation (`scipy.ndimage.grey_opening`).
 *
 * @param input - N-D numeric array
 * @param options - Neighbourhood, boundary mode, origin and axes
 * @returns Opened array
 */
export function greyOpening(input: NDImage, options: GreyMorphOptions): NDImage {
  const f = resolveGrey('greyOpening', input, options);
  return unflattenND(dilateStep(f, erodeStep(f)), f.img.shape);
}

/**
 * Greyscale closing, a dilation followed by an erosion (`scipy.ndimage.grey_closing`).
 *
 * @param input - N-D numeric array
 * @param options - Neighbourhood, boundary mode, origin and axes
 * @returns Closed array
 */
export function greyClosing(input: NDImage, options: GreyMorphOptions): NDImage {
  const f = resolveGrey('greyClosing', input, options);
  return unflattenND(erodeStep(f, dilateStep(f)), f.img.shape);
}

/**
 * Morphological gradient (`scipy.ndimage.morphological_gradient`): dilation minus erosion.
 *
 * @param input - N-D numeric array
 * @param options - Neighbourhood, boundary mode, origin and axes
 * @returns Gradient array
 */
export function morphologicalGradient(input: NDImage, options: GreyMorphOptions): NDImage {
  const f = resolveGrey('morphologicalGradient', input, options);
  const low = erodeStep(f);
  return unflattenND(
    dilateStep(f).map((v, i) => v - low[i]),
    f.img.shape
  );
}

/**
 * Morphological Laplace operator (`scipy.ndimage.morphological_laplace`): dilation plus erosion
 * minus twice the input.
 *
 * @param input - N-D numeric array
 * @param options - Neighbourhood, boundary mode, origin and axes
 * @returns Filtered array
 */
export function morphologicalLaplace(input: NDImage, options: GreyMorphOptions): NDImage {
  const f = resolveGrey('morphologicalLaplace', input, options);
  const low = erodeStep(f);
  return unflattenND(
    dilateStep(f).map((v, i) => v + low[i] - 2 * f.img.data[i]),
    f.img.shape
  );
}
