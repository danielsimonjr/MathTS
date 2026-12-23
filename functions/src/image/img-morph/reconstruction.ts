/**
 * Greyscale reconstruction and the MATLAB functions built on it: `imreconstruct`, `imfill`,
 * `imhmax`, `imhmin`, `imregionalmax`, `imregionalmin`, `imextendedmax`, `imextendedmin`,
 * `imimposemin`, `imclearborder` and `imkeepborder`.
 *
 * @packageDocumentation
 */

import {
  type FlatND,
  type NDImage,
  assertImageFiniteNumber,
  flattenND,
  unflattenND,
} from '../img-core/types.js';
import { type NeighborKernel, kernelFrom, padForKernel, withDataOf } from './neighborhood.js';
import { type ImageConnectivity, resolveConnectivity } from './structuring.js';

/** The neighbours (without the centre) of a connectivity. */
export function connectivityKernel(
  fn: string,
  conn: ImageConnectivity,
  ndim: number
): NeighborKernel {
  const c = resolveConnectivity(fn, conn, ndim);
  const members = c.data.slice();
  members[(members.length - 1) / 2] = 0;
  return kernelFrom(withDataOf(c, members), new Array<number>(ndim).fill(1));
}

/** Reads an image without `NaN`: these functions order the pixels. */
export function readOrderedImage(fn: string, input: NDImage): FlatND {
  const img = flattenND(fn, input);
  if (img.data.some(Number.isNaN)) throw new RangeError(`${fn}: the image must not hold NaN`);
  return img;
}

/** Reconstruction by dilation of `marker` under `mask` (Vincent's hybrid algorithm). */
export function reconstructFlat(
  marker: Float64Array,
  mask: FlatND,
  kernel: NeighborKernel
): Float64Array {
  const cur = padForKernel(withDataOf(mask, marker), kernel, 'constant', -Infinity);
  const lim = padForKernel(mask, kernel, 'constant', -Infinity);
  const { data, positions } = cur;
  const limit = lim.data;
  const before = Array.from(cur.deltas).filter((d) => d < 0);
  const after = Array.from(cur.deltas).filter((d) => d > 0);
  for (const p of positions) {
    let v = data[p];
    for (const d of before) if (data[p + d] > v) v = data[p + d];
    data[p] = Math.min(v, limit[p]);
  }
  const queue: number[] = [];
  for (let i = positions.length - 1; i >= 0; i--) {
    const p = positions[i];
    let v = data[p];
    for (const d of after) if (data[p + d] > v) v = data[p + d];
    data[p] = v = Math.min(v, limit[p]);
    for (const d of after) {
      if (data[p + d] < v && data[p + d] < limit[p + d]) {
        queue.push(p);
        break;
      }
    }
  }
  for (let head = 0; head < queue.length; head++) {
    const p = queue[head];
    for (const d of cur.deltas) {
      const q = p + d;
      if (data[q] < data[p] && data[q] !== limit[q]) {
        data[q] = Math.min(data[p], limit[q]);
        queue.push(q);
      }
    }
  }
  return Float64Array.from(positions, (p) => data[p]);
}

/**
 * Morphological reconstruction of a marker image under a mask image (MATLAB `imreconstruct`):
 * the dilation of `marker`, limited to at most `mask`, repeated until it is stable.
 *
 * @param marker - Marker image, nowhere above `mask`
 * @param mask - Mask image of the same shape
 * @param conn - Connectivity (default `'maximal'`: 8 in 2-D, 26 in 3-D)
 * @returns Reconstructed image
 *
 * @example
 * imreconstruct([0, 2, 0, 0], [3, 4, 0, 5]) // [2, 2, 0, 0]
 */
export function imreconstruct(
  marker: NDImage,
  mask: NDImage,
  conn: ImageConnectivity = 'maximal'
): NDImage {
  const fn = 'imreconstruct';
  const m = readOrderedImage(fn, marker);
  const g = readOrderedImage(fn, mask);
  if (m.shape.join() !== g.shape.join()) {
    throw new RangeError(`${fn}: marker and mask must have equal shapes`);
  }
  if (m.data.some((v, i) => v > g.data[i])) {
    throw new RangeError(`${fn}: the marker must be less than or equal to the mask`);
  }
  const kernel = connectivityKernel(fn, conn, g.shape.length);
  return unflattenND(reconstructFlat(m.data, g, kernel), g.shape);
}

/** True for the elements that have a neighbour outside the image. */
function borderElements(img: FlatND, kernel: NeighborKernel): boolean[] {
  const ones = withDataOf(img, new Float64Array(img.data.length).fill(1));
  const w = padForKernel(ones, kernel, 'constant', 0);
  return Array.from(w.positions, (p) => w.deltas.some((d) => w.data[p + d] === 0));
}

/** Reconstruction by erosion: the dual of {@link reconstructFlat}. */
function reconstructByErosion(
  marker: Float64Array,
  mask: FlatND,
  kernel: NeighborKernel
): Float64Array {
  const neg = (a: Float64Array): Float64Array => a.map((v) => 0 - v);
  return neg(reconstructFlat(neg(marker), withDataOf(mask, neg(mask.data)), kernel));
}

/**
 * Fills regions and holes (MATLAB `imfill`).
 *
 * - `imfill(image)` or `imfill(image, 'holes')` fills every regional minimum that is not
 *   connected to the border, in a binary or a greyscale image.
 * - `imfill(binary, locations)` floods the background from the given 0-based index vectors.
 *
 * @param image - Image
 * @param locations - `'holes'` (default) or an array of start points
 * @param conn - Connectivity of the background (default `'minimal'`: 4 in 2-D, 6 in 3-D)
 * @returns Filled image
 *
 * @example
 * imfill([[1, 1, 1], [1, 0, 1], [1, 1, 1]]) // the 3 x 3 array of ones
 */
export function imfill(
  image: NDImage,
  locations: 'holes' | readonly (readonly number[])[] = 'holes',
  conn: ImageConnectivity = 'minimal'
): NDImage {
  const fn = 'imfill';
  const img = readOrderedImage(fn, image);
  const kernel = connectivityKernel(fn, conn, img.shape.length);
  if (locations === 'holes') {
    const border = borderElements(img, kernel);
    const marker = img.data.map((v, i) => (border[i] ? v : Infinity));
    // An interior plateau without any path to the border keeps its own value.
    const out = reconstructByErosion(marker, img, kernel);
    return unflattenND(
      out.map((v, i) => (v === Infinity ? img.data[i] : v)),
      img.shape
    );
  }
  if (!Array.isArray(locations)) {
    throw new TypeError(`${fn}: locations must be 'holes' or an array of index vectors`);
  }
  if (img.data.some((v) => v !== 0 && v !== 1)) {
    throw new RangeError(`${fn}: start points need a binary image (0 and 1)`);
  }
  const marker = new Float64Array(img.data.length);
  const background = withDataOf(
    img,
    img.data.map((v) => 1 - v)
  );
  for (const loc of locations) {
    if (!Array.isArray(loc) || loc.length !== img.shape.length) {
      throw new TypeError(`${fn}: a start point needs ${img.shape.length} indices`);
    }
    let at = 0;
    loc.forEach((c: number, d) => {
      if (!Number.isInteger(c) || c < 0 || c >= img.shape[d]) {
        throw new RangeError(`${fn}: start point [${loc.join(', ')}] is outside the image`);
      }
      at += c * img.strides[d];
    });
    marker[at] = background.data[at];
  }
  const flood = reconstructFlat(marker, background, kernel);
  return unflattenND(
    flood.map((v, i) => Math.max(v, img.data[i])),
    img.shape
  );
}

function assertHeight(fn: string, h: number): number {
  const v = assertImageFiniteNumber(fn, 'h', h);
  if (v < 0) throw new RangeError(`${fn}: h must be non-negative`);
  return v;
}

function hmaxFlat(fn: string, img: FlatND, h: number, conn: ImageConnectivity): Float64Array {
  const height = assertHeight(fn, h);
  const kernel = connectivityKernel(fn, conn, img.shape.length);
  return reconstructFlat(
    img.data.map((v) => v - height),
    img,
    kernel
  );
}

const negate = (img: FlatND): FlatND =>
  withDataOf(
    img,
    img.data.map((v) => 0 - v)
  );

/**
 * H-maxima transform (MATLAB `imhmax`): removes the maxima whose height is below `h` and lowers
 * the others by `h`.
 *
 * @param image - Image
 * @param h - Non-negative height
 * @param conn - Connectivity (default `'maximal'`)
 * @returns Transformed image
 */
export function imhmax(image: NDImage, h: number, conn: ImageConnectivity = 'maximal'): NDImage {
  const img = readOrderedImage('imhmax', image);
  return unflattenND(hmaxFlat('imhmax', img, h, conn), img.shape);
}

/**
 * H-minima transform (MATLAB `imhmin`): fills the minima whose depth is below `h` and raises the
 * others by `h`.
 *
 * @param image - Image
 * @param h - Non-negative depth
 * @param conn - Connectivity (default `'maximal'`)
 * @returns Transformed image
 */
export function imhmin(image: NDImage, h: number, conn: ImageConnectivity = 'maximal'): NDImage {
  const img = readOrderedImage('imhmin', image);
  const out = hmaxFlat('imhmin', negate(img), h, conn);
  return unflattenND(
    out.map((v) => 0 - v),
    img.shape
  );
}

/** 1 on every connected plateau without a higher neighbour. */
export function regionalMaxFlat(img: FlatND, kernel: NeighborKernel): Float64Array {
  const { data, positions, deltas } = padForKernel(img, kernel, 'constant', -Infinity);
  const inside = new Uint8Array(data.length);
  const isMax = new Uint8Array(data.length);
  for (const p of positions) {
    inside[p] = 1;
    isMax[p] = 1;
  }
  const stack: number[] = [];
  for (const start of positions) {
    if (isMax[start] === 0 || !deltas.some((d) => data[start + d] > data[start])) continue;
    // The whole plateau of a pixel with a higher neighbour is not a maximum.
    isMax[start] = 0;
    stack.push(start);
    while (stack.length > 0) {
      const p = stack.pop() ?? start;
      for (const d of deltas) {
        const q = p + d;
        if (inside[q] === 1 && isMax[q] === 1 && data[q] === data[p]) {
          isMax[q] = 0;
          stack.push(q);
        }
      }
    }
  }
  return Float64Array.from(positions, (p) => isMax[p]);
}

/**
 * Regional maxima (MATLAB `imregionalmax`): connected plateaus whose neighbours are all lower.
 *
 * @param image - Image
 * @param conn - Connectivity (default `'maximal'`)
 * @returns Array of 0 and 1
 *
 * @example
 * imregionalmax([1, 3, 3, 2, 4]) // [0, 1, 1, 0, 1]
 */
export function imregionalmax(image: NDImage, conn: ImageConnectivity = 'maximal'): NDImage {
  const fn = 'imregionalmax';
  const img = readOrderedImage(fn, image);
  return unflattenND(
    regionalMaxFlat(img, connectivityKernel(fn, conn, img.shape.length)),
    img.shape
  );
}

/**
 * Regional minima (MATLAB `imregionalmin`): connected plateaus whose neighbours are all higher.
 *
 * @param image - Image
 * @param conn - Connectivity (default `'maximal'`)
 * @returns Array of 0 and 1
 */
export function imregionalmin(image: NDImage, conn: ImageConnectivity = 'maximal'): NDImage {
  const fn = 'imregionalmin';
  const img = negate(readOrderedImage(fn, image));
  return unflattenND(
    regionalMaxFlat(img, connectivityKernel(fn, conn, img.shape.length)),
    img.shape
  );
}

function extendedMaxFlat(
  fn: string,
  img: FlatND,
  h: number,
  conn: ImageConnectivity
): Float64Array {
  const suppressed = withDataOf(img, hmaxFlat(fn, img, h, conn));
  return regionalMaxFlat(suppressed, connectivityKernel(fn, conn, img.shape.length));
}

/**
 * Extended maxima (MATLAB `imextendedmax`): the regional maxima of the h-maxima transform.
 *
 * @param image - Image
 * @param h - Non-negative height
 * @param conn - Connectivity (default `'maximal'`)
 * @returns Array of 0 and 1
 */
export function imextendedmax(
  image: NDImage,
  h: number,
  conn: ImageConnectivity = 'maximal'
): NDImage {
  const img = readOrderedImage('imextendedmax', image);
  return unflattenND(extendedMaxFlat('imextendedmax', img, h, conn), img.shape);
}

/**
 * Extended minima (MATLAB `imextendedmin`): the regional minima of the h-minima transform.
 *
 * @param image - Image
 * @param h - Non-negative depth
 * @param conn - Connectivity (default `'maximal'`)
 * @returns Array of 0 and 1
 */
export function imextendedmin(
  image: NDImage,
  h: number,
  conn: ImageConnectivity = 'maximal'
): NDImage {
  const img = readOrderedImage('imextendedmin', image);
  return unflattenND(extendedMaxFlat('imextendedmin', negate(img), h, conn), img.shape);
}

/**
 * Imposes minima (MATLAB `imimposemin`): modifies an image so that its only regional minima are
 * the non-zero elements of `markers`. The marked elements become `-Infinity`. The step between a
 * removed minimum and its surroundings is 0.001 of the image range (0.1 for a constant image),
 * the rule of MATLAB for floating-point images.
 *
 * @param image - Image
 * @param markers - Array of the same shape; non-zero elements mark the minima
 * @param conn - Connectivity (default `'maximal'`)
 * @returns Modified image
 */
export function imimposemin(
  image: NDImage,
  markers: NDImage,
  conn: ImageConnectivity = 'maximal'
): NDImage {
  const fn = 'imimposemin';
  const img = readOrderedImage(fn, image);
  const bw = flattenND(fn, markers);
  if (bw.shape.join() !== img.shape.join()) {
    throw new RangeError(`${fn}: image and markers must have equal shapes`);
  }
  let lo = Infinity;
  let hi = -Infinity;
  for (const v of img.data) {
    lo = Math.min(lo, v);
    hi = Math.max(hi, v);
  }
  if (img.data.length > 0 && !Number.isFinite(hi - lo)) {
    throw new RangeError(`${fn}: the image must be finite`);
  }
  const h = hi > lo ? (hi - lo) * 0.001 : 0.1;
  const marker = bw.data.map((v) => (v !== 0 ? -Infinity : Infinity));
  const limit = img.data.map((v, i) => Math.min(v + h, marker[i]));
  const kernel = connectivityKernel(fn, conn, img.shape.length);
  return unflattenND(reconstructByErosion(marker, withDataOf(img, limit), kernel), img.shape);
}

/** Border of a 2-D image for {@link imclearborder} and {@link imkeepborder}. */
export type ImageBorder = 'left' | 'right' | 'top' | 'bottom';

/** Options for {@link imclearborder} and {@link imkeepborder}. */
export interface BorderOptions {
  /** Connectivity. Default `'maximal'`. */
  connectivity?: ImageConnectivity;
  /** Borders to consider in a 2-D image. Default: all borders. */
  borders?: ImageBorder | readonly ImageBorder[];
}

/** Reconstruction of the image from its elements on the selected borders. */
function borderReconstruction(fn: string, img: FlatND, options: BorderOptions): Float64Array {
  const ndim = img.shape.length;
  const kernel = connectivityKernel(fn, options.connectivity ?? 'maximal', ndim);
  let onBorder: readonly boolean[];
  if (options.borders === undefined) {
    onBorder = borderElements(img, kernel);
  } else {
    if (ndim !== 2) throw new RangeError(`${fn}: borders applies to 2-D images`);
    const names: readonly string[] =
      typeof options.borders === 'string' ? [options.borders] : options.borders;
    for (const b of names) {
      if (!['left', 'right', 'top', 'bottom'].includes(b)) {
        throw new TypeError(`${fn}: unknown border "${String(b)}"`);
      }
    }
    const [rows, cols] = img.shape;
    onBorder = Array.from(img.data, (_, i) => {
      const r = Math.floor(i / cols);
      const c = i % cols;
      return (
        (r === 0 && names.includes('top')) ||
        (r === rows - 1 && names.includes('bottom')) ||
        (c === 0 && names.includes('left')) ||
        (c === cols - 1 && names.includes('right'))
      );
    });
  }
  const low = img.data.reduce((a, b) => Math.min(a, b), 0);
  return reconstructFlat(
    img.data.map((v, i) => (onBorder[i] ? v : low)),
    img,
    kernel
  );
}

/**
 * Suppresses the light structures that touch the image border (MATLAB `imclearborder`).
 *
 * @param image - Binary or greyscale image
 * @param options - Connectivity (default 8 in 2-D, 26 in 3-D) and borders
 * @returns Image without the structures that are connected to the border
 *
 * @example
 * imclearborder([[1, 0, 0], [0, 0, 0], [0, 0, 1]]) // the 3 x 3 array of zeros
 */
export function imclearborder(image: NDImage, options: BorderOptions = {}): NDImage {
  const fn = 'imclearborder';
  const img = readOrderedImage(fn, image);
  const touching = borderReconstruction(fn, img, options);
  // Equal values subtract to 0, infinite ones included.
  return unflattenND(
    img.data.map((v, i) => (v === touching[i] ? 0 : v - touching[i])),
    img.shape
  );
}

/**
 * Keeps only the light structures that touch the image border (MATLAB `imkeepborder`): the
 * reconstruction of the image from its border elements.
 *
 * @param image - Binary or greyscale image
 * @param options - Connectivity (default 8 in 2-D, 26 in 3-D) and borders
 * @returns Image with the structures that are connected to the selected borders
 */
export function imkeepborder(image: NDImage, options: BorderOptions = {}): NDImage {
  const fn = 'imkeepborder';
  const img = readOrderedImage(fn, image);
  return unflattenND(borderReconstruction(fn, img, options), img.shape);
}
