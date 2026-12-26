/**
 * MATLAB morphology with structuring elements: `imdilate`, `imerode`, `imopen`, `imclose`,
 * `imtophat`, `imbothat`, `bwhitmiss`.
 *
 * Elements outside the image do not take part (they count as `-Infinity` for a dilation and
 * `Infinity` for an erosion). A 2-D structuring element filters a 3-D image plane by plane along
 * its first two axes.
 *
 * @packageDocumentation
 */

import {
  type FlatND,
  type NDImage,
  computeImgStrides,
  flattenND,
  unflattenND,
} from '../img-core/types.js';
import {
  type NeighborKernel,
  type StrelInput,
  dilateFlatND,
  erodeFlatND,
  kernelFrom,
  resolveStrel,
  withDataOf,
} from './neighborhood.js';

type MorphStep = (img: FlatND, k: NeighborKernel) => FlatND;

const dilate: MorphStep = (img, k) => withDataOf(img, dilateFlatND(img, k, 'constant', -Infinity));
const erode: MorphStep = (img, k) => withDataOf(img, erodeFlatND(img, k, 'constant', Infinity));

function apply(fn: string, image: NDImage, se: StrelInput, steps: readonly MorphStep[]): FlatND {
  const img = flattenND(fn, image);
  const kernel = resolveStrel(fn, se, img.shape.length);
  if (kernel.offsets.length === 0) {
    throw new RangeError(`${fn}: the structuring element must have a non-zero element`);
  }
  return steps.reduce((cur, step) => step(cur, kernel), img);
}

/**
 * Dilates an image (MATLAB `imdilate`): the maximum over the reflected neighbourhood, plus the
 * height of a non-flat element.
 *
 * @param image - Binary or greyscale image; `NaN` propagates
 * @param se - Structuring element from `strel` or `offsetstrel`, or an array of 0 and 1
 * @returns Dilated image with the shape of `image`
 *
 * @example
 * imdilate([[0, 0, 0], [0, 1, 0], [0, 0, 0]], [[1, 1, 1]]) // [[0, 0, 0], [1, 1, 1], [0, 0, 0]]
 */
export function imdilate(image: NDImage, se: StrelInput): NDImage {
  const r = apply('imdilate', image, se, [dilate]);
  return unflattenND(r.data, r.shape);
}

/**
 * Erodes an image (MATLAB `imerode`): the minimum over the neighbourhood, minus the height of a
 * non-flat element.
 *
 * @param image - Binary or greyscale image; `NaN` propagates
 * @param se - Structuring element from `strel` or `offsetstrel`, or an array of 0 and 1
 * @returns Eroded image with the shape of `image`
 */
export function imerode(image: NDImage, se: StrelInput): NDImage {
  const r = apply('imerode', image, se, [erode]);
  return unflattenND(r.data, r.shape);
}

/**
 * Opens an image (MATLAB `imopen`): an erosion followed by a dilation with the same element.
 *
 * @param image - Binary or greyscale image
 * @param se - Structuring element
 * @returns Opened image
 */
export function imopen(image: NDImage, se: StrelInput): NDImage {
  const r = apply('imopen', image, se, [erode, dilate]);
  return unflattenND(r.data, r.shape);
}

/**
 * Closes an image (MATLAB `imclose`): a dilation followed by an erosion with the same element.
 *
 * @param image - Binary or greyscale image
 * @param se - Structuring element
 * @returns Closed image
 */
export function imclose(image: NDImage, se: StrelInput): NDImage {
  const r = apply('imclose', image, se, [dilate, erode]);
  return unflattenND(r.data, r.shape);
}

/**
 * Top-hat filter (MATLAB `imtophat`): the image minus its opening.
 *
 * @param image - Binary or greyscale image
 * @param se - Structuring element
 * @returns Filtered image
 */
export function imtophat(image: NDImage, se: StrelInput): NDImage {
  const img = flattenND('imtophat', image);
  const r = apply('imtophat', image, se, [erode, dilate]);
  return unflattenND(
    img.data.map((v, i) => v - r.data[i]),
    img.shape
  );
}

/**
 * Bottom-hat filter (MATLAB `imbothat`): the closing of the image minus the image.
 *
 * @param image - Binary or greyscale image
 * @param se - Structuring element
 * @returns Filtered image
 */
export function imbothat(image: NDImage, se: StrelInput): NDImage {
  const img = flattenND('imbothat', image);
  const r = apply('imbothat', image, se, [dilate, erode]);
  return unflattenND(
    img.data.map((v, i) => r.data[i] - v),
    img.shape
  );
}

/**
 * Binary hit-miss operation (MATLAB `bwhitmiss`): the elements whose neighbourhood matches the
 * hit element in the foreground and the miss element in the background,
 * `imerode(bw, hit) & imerode(~bw, miss)`. Pattern elements outside the image are ignored.
 *
 * `bwhitmiss(bw, interval)` takes one array with 1 (hit), -1 (miss) and 0 (ignore).
 *
 * @param bw - Binary image; non-zero elements are true
 * @param hit - Hit element, or an interval array of -1, 0 and 1
 * @param miss - Miss element, disjoint from `hit`
 * @returns Array of 0 and 1
 *
 * @example
 * bwhitmiss([0, 1, 0, 1, 1], [-1, 1, -1]) // [0, 1, 0, 0, 0]
 */
export function bwhitmiss(bw: NDImage, hit: StrelInput, miss?: StrelInput): NDImage {
  const fn = 'bwhitmiss';
  const src = flattenND(fn, bw);
  const ndim = src.shape.length;
  let hitKernel: NeighborKernel;
  let missKernel: NeighborKernel;
  if (miss === undefined) {
    const interval = flattenND(fn, hit);
    if (interval.data.some((v) => v !== 0 && v !== 1 && v !== -1)) {
      throw new RangeError(`${fn}: an interval array holds only -1, 0 and 1`);
    }
    if (interval.data.length === 0 || interval.shape.length > ndim) {
      throw new RangeError(`${fn}: the interval must be non-empty and fit the image rank`);
    }
    const shape = interval.shape.concat(new Array<number>(ndim - interval.shape.length).fill(1));
    const center = shape.map((s) => Math.floor((s - 1) / 2));
    const pick = (sign: number): NeighborKernel =>
      kernelFrom(
        {
          data: interval.data.map((v) => (v === sign ? 1 : 0)),
          shape,
          strides: computeImgStrides(shape),
        },
        center
      );
    hitKernel = pick(1);
    missKernel = pick(-1);
  } else {
    hitKernel = resolveStrel(fn, hit, ndim);
    missKernel = resolveStrel(fn, miss, ndim);
    const key = (k: NeighborKernel): string[] =>
      Array.from({ length: k.offsets.length / ndim }, (_, i) =>
        k.offsets.slice(i * ndim, (i + 1) * ndim).join()
      );
    const hits = new Set(key(hitKernel));
    if (key(missKernel).some((o) => hits.has(o))) {
      throw new RangeError(`${fn}: the hit and miss elements must be disjoint`);
    }
  }
  if (src.data.some(Number.isNaN)) throw new RangeError(`${fn}: the image must not hold NaN`);
  const fits = (foreground: boolean, k: NeighborKernel): FlatND =>
    erode(
      withDataOf(
        src,
        src.data.map((v) => ((v !== 0) === foreground ? 1 : 0))
      ),
      k
    );
  const fg = fits(true, hitKernel).data;
  const bg = fits(false, missKernel).data;
  return unflattenND(
    fg.map((v, i) => (v !== 0 && bg[i] !== 0 ? 1 : 0)),
    src.shape
  );
}
