/**
 * Morphology of the Mathcad image-processing library: `imageErode`, `imageDilate`, `imageOpen`,
 * `imageClose` (binary) and `grayErode`, `grayDilate`, `grayOpen`, `grayClose` (greyscale), with
 * `imageSkeleton` and `imageThin`. Mathcad calls them `erode`, `dilate`, `open`, `close`,
 * `gray_erode`, ..., `skeleton` and `thin`.
 *
 * Pixels outside the image do not take part.
 *
 * @packageDocumentation
 */

import {
  type FlatND,
  type Image2D,
  assert2DImage,
  assertImageFiniteNumber,
  computeImgStrides,
  flatTo2D,
} from '../img-core/types.js';
import {
  type NeighborKernel,
  dilateFlatND,
  erodeFlatND,
  kernelFrom,
  withDataOf,
} from '../img-morph/neighborhood.js';
import { lookupIndices, neighborhoodOf } from '../img-morph/lut.js';
import { bwskel } from '../img-morph/thinning-3d.js';

/** Origin of a structuring element, 0-based. */
export interface ElementOriginOptions {
  /** Row of the origin. Default `floor((rows - 1) / 2)`. */
  originRow?: number;
  /** Column of the origin. Default `floor((cols - 1) / 2)`. */
  originCol?: number;
}

/** Options of the binary Mathcad morphology functions. */
export interface ImageMorphOptions extends ElementOriginOptions {
  /** Pixels above this value are foreground. Default 0. */
  threshold?: number;
  /** Value of the foreground in the result; the background is 0. Default 1. */
  foregroundValue?: number;
}

/** Reads a non-empty matrix. */
export function readPlane(fn: string, M: Image2D): FlatND {
  const { rows, cols, data } = assert2DImage(fn, M);
  return { data, shape: [rows, cols], strides: computeImgStrides([rows, cols]) };
}

/** The matrix form of a flat plane. */
export const writePlane = (p: FlatND): number[][] => flatTo2D(p.data, p.shape[0], p.shape[1]);

/** 1 above the threshold, 0 elsewhere; `NaN` is an error. */
export function aboveThreshold(fn: string, img: FlatND, threshold: number | undefined): FlatND {
  const t = assertImageFiniteNumber(fn, 'threshold', threshold ?? 0);
  if (img.data.some(Number.isNaN)) throw new RangeError(`${fn}: the image must not hold NaN`);
  return withDataOf(
    img,
    img.data.map((v) => (v > t ? 1 : 0))
  );
}

function readElement(
  fn: string,
  element: Image2D,
  options: ElementOriginOptions,
  heights: boolean
): NeighborKernel {
  const e = readPlane(fn, element);
  const at = [options.originRow, options.originCol].map((o, d) => {
    const v = o ?? Math.floor((e.shape[d] - 1) / 2);
    if (typeof v !== 'number') throw new TypeError(`${fn}: the origin must be an integer`);
    if (!Number.isInteger(v) || v < 0 || v >= e.shape[d]) {
      throw new RangeError(`${fn}: the origin must lie inside the structuring element`);
    }
    return v;
  });
  if (heights)
    return kernelFrom(
      withDataOf(
        e,
        e.data.map(() => 1)
      ),
      at,
      e.data
    );
  const k = kernelFrom(e, at);
  if (k.offsets.length === 0) {
    throw new RangeError(`${fn}: the structuring element must have a non-zero element`);
  }
  return k;
}

type Step = 'erode' | 'dilate';

function run(img: FlatND, k: NeighborKernel, steps: readonly Step[]): FlatND {
  return steps.reduce(
    (cur, step) =>
      withDataOf(
        cur,
        step === 'erode'
          ? erodeFlatND(cur, k, 'constant', Infinity)
          : dilateFlatND(cur, k, 'constant', -Infinity)
      ),
    img
  );
}

function binaryMorph(
  fn: string,
  M: Image2D,
  element: Image2D,
  options: ImageMorphOptions,
  steps: readonly Step[]
): number[][] {
  const img = aboveThreshold(fn, readPlane(fn, M), options.threshold);
  const k = readElement(fn, element, options, false);
  const value = assertImageFiniteNumber(fn, 'foregroundValue', options.foregroundValue ?? 1);
  // A pixel whose whole neighbourhood is outside the image has an infinite extremum.
  const steady = steps.reduce<FlatND>((cur, step) => {
    const next = run(cur, k, [step]);
    return withDataOf(
      next,
      next.data.map((v) => Math.min(1, Math.max(0, v)))
    );
  }, img);
  return writePlane(
    withDataOf(
      img,
      steady.data.map((v) => (v === 1 ? value : 0))
    )
  );
}

/**
 * Erodes a binary image (Mathcad `erode`): a pixel stays when the structuring element, placed
 * with its origin on the pixel, covers only foreground.
 *
 * @param M - Image; pixels above `threshold` are foreground
 * @param element - Structuring element; its non-zero elements are members
 * @param options - Origin, threshold and foreground value
 * @returns Binary image
 *
 * @example
 * imageErode([[1, 1, 1], [1, 1, 1]], [[1, 1]]) // [[1, 1, 1], [1, 1, 1]]
 */
export function imageErode(
  M: Image2D,
  element: Image2D,
  options: ImageMorphOptions = {}
): number[][] {
  return binaryMorph('imageErode', M, element, options, ['erode']);
}

/**
 * Dilates a binary image (Mathcad `dilate`): stamps the structuring element with its origin on
 * every foreground pixel.
 *
 * @param M - Image; pixels above `threshold` are foreground
 * @param element - Structuring element; its non-zero elements are members
 * @param options - Origin, threshold and foreground value
 * @returns Binary image
 *
 * @example
 * imageDilate([[0, 1, 0, 0]], [[1, 1]]) // [[0, 1, 1, 0]]
 */
export function imageDilate(
  M: Image2D,
  element: Image2D,
  options: ImageMorphOptions = {}
): number[][] {
  return binaryMorph('imageDilate', M, element, options, ['dilate']);
}

/**
 * Opens a binary image (Mathcad `open`): an erosion followed by a dilation.
 *
 * @param M - Image; pixels above `threshold` are foreground
 * @param element - Structuring element; its non-zero elements are members
 * @param options - Origin, threshold and foreground value
 * @returns Binary image
 */
export function imageOpen(
  M: Image2D,
  element: Image2D,
  options: ImageMorphOptions = {}
): number[][] {
  return binaryMorph('imageOpen', M, element, options, ['erode', 'dilate']);
}

/**
 * Closes a binary image (Mathcad `close`): a dilation followed by an erosion.
 *
 * @param M - Image; pixels above `threshold` are foreground
 * @param element - Structuring element; its non-zero elements are members
 * @param options - Origin, threshold and foreground value
 * @returns Binary image
 */
export function imageClose(
  M: Image2D,
  element: Image2D,
  options: ImageMorphOptions = {}
): number[][] {
  return binaryMorph('imageClose', M, element, options, ['dilate', 'erode']);
}

function greyMorph(
  fn: string,
  M: Image2D,
  element: Image2D,
  options: ElementOriginOptions,
  steps: readonly Step[]
): number[][] {
  return writePlane(run(readPlane(fn, M), readElement(fn, element, options, true), steps));
}

/**
 * Greyscale erosion (Mathcad `gray_erode`): the minimum of the image minus the element, over the
 * whole rectangle of the element.
 *
 * @param M - Greyscale image
 * @param element - Heights of the structuring element; all elements are members
 * @param options - Origin of the element
 * @returns Eroded image
 */
export function grayErode(
  M: Image2D,
  element: Image2D,
  options: ElementOriginOptions = {}
): number[][] {
  return greyMorph('grayErode', M, element, options, ['erode']);
}

/**
 * Greyscale dilation (Mathcad `gray_dilate`): the maximum of the image plus the reflected
 * element, over the whole rectangle of the element.
 *
 * @param M - Greyscale image
 * @param element - Heights of the structuring element; all elements are members
 * @param options - Origin of the element
 * @returns Dilated image
 */
export function grayDilate(
  M: Image2D,
  element: Image2D,
  options: ElementOriginOptions = {}
): number[][] {
  return greyMorph('grayDilate', M, element, options, ['dilate']);
}

/**
 * Greyscale opening (Mathcad `gray_open`): {@link grayErode}, then {@link grayDilate}.
 *
 * @param M - Greyscale image
 * @param element - Heights of the structuring element; all elements are members
 * @param options - Origin of the element
 * @returns Opened image
 */
export function grayOpen(
  M: Image2D,
  element: Image2D,
  options: ElementOriginOptions = {}
): number[][] {
  return greyMorph('grayOpen', M, element, options, ['erode', 'dilate']);
}

/**
 * Greyscale closing (Mathcad `gray_close`): {@link grayDilate}, then {@link grayErode}.
 *
 * @param M - Greyscale image
 * @param element - Heights of the structuring element; all elements are members
 * @param options - Origin of the element
 * @returns Closed image
 */
export function grayClose(
  M: Image2D,
  element: Image2D,
  options: ElementOriginOptions = {}
): number[][] {
  return greyMorph('grayClose', M, element, options, ['dilate', 'erode']);
}

/**
 * Skeleton of a binary image (Mathcad `skeleton`): connected lines one pixel wide along the
 * middle of the objects, from the medial axis thinning of Lee, Kashyap and Chu. PTC does not
 * name the algorithm of its function.
 *
 * @param M - Image; pixels above `threshold` are foreground
 * @param threshold - Default 0
 * @returns Array of 0 and 1
 */
export function imageSkeleton(M: Image2D, threshold?: number): number[][] {
  const fn = 'imageSkeleton';
  return bwskel(writePlane(aboveThreshold(fn, readPlane(fn, M), threshold))) as number[][];
}

let zhangSuenTables: readonly [Uint8Array, Uint8Array] | undefined;

/** Deletion tables of the two sub-iterations of Zhang and Suen. */
function zhangSuen(): readonly [Uint8Array, Uint8Array] {
  zhangSuenTables ??= [0, 1].map((second) =>
    Uint8Array.from({ length: 512 }, (_, code) => {
      const x = neighborhoodOf(code, 3);
      // P2 ... P9: north, then clockwise.
      const p = [x[0][1], x[0][2], x[1][2], x[2][2], x[2][1], x[2][0], x[1][0], x[0][0]];
      const count = p.reduce((a, b) => a + b, 0);
      const steps = p.filter((v, i) => v === 0 && p[(i + 1) % 8] === 1).length;
      const [n, e, s, w] = [p[0], p[2], p[4], p[6]];
      const sides =
        second === 0 ? n * e * s === 0 && e * s * w === 0 : n * e * w === 0 && n * s * w === 0;
      return x[1][1] === 1 && count >= 2 && count <= 6 && steps === 1 && sides ? 1 : 0;
    })
  ) as [Uint8Array, Uint8Array];
  return zhangSuenTables;
}

/**
 * Thins a binary image (Mathcad `thin`) with the parallel algorithm of Zhang and Suen (1984).
 * PTC does not name the algorithm of its function.
 *
 * @param M - Image; pixels above `threshold` are foreground
 * @param threshold - Default 0
 * @returns Array of 0 and 1
 */
export function imageThin(M: Image2D, threshold?: number): number[][] {
  const fn = 'imageThin';
  const img = aboveThreshold(fn, readPlane(fn, M), threshold);
  const [rows, cols] = img.shape;
  const { data } = img;
  for (let changed = true; changed;) {
    changed = false;
    for (const table of zhangSuen()) {
      lookupIndices(data, rows, cols, 3).forEach((code, i) => {
        if (table[code] === 0) return;
        data[i] = 0;
        changed = true;
      });
    }
  }
  return writePlane(img);
}
