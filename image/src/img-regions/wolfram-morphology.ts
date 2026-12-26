/**
 * Wolfram Language morphology on plain image arrays: `Dilation`, `Erosion`, `Opening`,
 * `Closing`, `TopHatTransform`, `BottomHatTransform`, `HitMissTransform`,
 * `FillingTransform` and `MorphologicalTransform`.
 *
 * Structuring elements follow the Wolfram rules: an integer `r` is the full
 * `(2 r + 1) x (2 r + 1)` box, and a matrix uses its nonzero entries. Pixels outside the
 * image do not take part in a minimum or a maximum. Colour images are processed per channel.
 *
 * @packageDocumentation
 */

import { geodesicErosion } from '@danielsimonjr/mathts-geometry';
import {
  type Image2D,
  assert2DImage,
  assertImageFiniteNumber,
  flatTo2D,
  flattenND,
} from '../img-core/types.js';
import {
  type MorphElement,
  dilateFlat,
  erodeFlat,
  morphIterations,
} from '../img-ndimage/grey-tophat.js';
import { resolveNeighborhood } from '../img-ndimage/window-core.js';
import { type RasterImage, assertPixelRadius, mapPlanes } from '../img-objects/raster.js';
import { isForeground, labelRegions } from './region-core.js';

/** A box radius or an explicit structuring matrix (nonzero entries belong to the element). */
export type StructuringKernel = number | Image2D;

/** Neighbourhood option of the Wolfram morphological functions. */
export interface CornerNeighborsOptions {
  /**
   * Wolfram `CornerNeighbors`: `true` counts the 8 surrounding pixels as neighbours, `false`
   * only the 4 pixels that share an edge.
   */
  cornerNeighbors?: boolean;
}

/** Named 3x3 rules of {@link morphologicalTransform}. */
export type MorphologicalRuleName =
  'bridge' | 'clean' | 'diagonal' | 'endPoints' | 'fill' | 'majority' | 'remove';

/** A rule of {@link morphologicalTransform}. */
export type MorphologicalRule =
  | MorphologicalRuleName
  | ((neighborhood: Image2D) => number | boolean)
  | readonly number[]
  | bigint;

function kernelElement(fn: string, kernel: StructuringKernel, dilate: boolean): MorphElement {
  const cval = dilate ? -Infinity : Infinity;
  const base = { mode: 'constant', cval } as const;
  if (typeof kernel === 'number') {
    const size = 2 * assertPixelRadius(fn, kernel) + 1;
    return { window: resolveNeighborhood(fn, 2, { ...base, size }), heights: null };
  }
  assert2DImage(fn, kernel);
  return { window: resolveNeighborhood(fn, 2, { ...base, footprint: kernel }), heights: null };
}

function morphPlane(fn: string, plane: Image2D, kernel: StructuringKernel, ops: string): Image2D {
  let flat = flattenND(fn, plane);
  for (const op of ops) {
    flat =
      op === 'd'
        ? dilateFlat(flat, kernelElement(fn, kernel, true))
        : erodeFlat(flat, kernelElement(fn, kernel, false));
  }
  return flatTo2D(flat.data, flat.shape[0]!, flat.shape[1]!);
}

/**
 * Morphological dilation (Wolfram `Dilation`): the maximum over the structuring element,
 * reflected about its centre.
 *
 * @param image - Gray, binary or colour image
 * @param kernel - Box radius or structuring matrix (default radius 1)
 * @returns Dilated image
 * @example
 * dilation([[0, 0, 0, 0], [0, 1, 0, 0], [0, 0, 0, 0]], [[1, 1]]);
 * // [[0, 0, 0, 0], [1, 1, 0, 0], [0, 0, 0, 0]]
 */
export function dilation<T extends RasterImage>(image: T, kernel: StructuringKernel = 1): T {
  return mapPlanes('dilation', image, (p) => morphPlane('dilation', p, kernel, 'd'));
}

/**
 * Morphological erosion (Wolfram `Erosion`): the minimum over the structuring element.
 *
 * @param image - Gray, binary or colour image
 * @param kernel - Box radius or structuring matrix (default radius 1)
 * @returns Eroded image
 */
export function erosion<T extends RasterImage>(image: T, kernel: StructuringKernel = 1): T {
  return mapPlanes('erosion', image, (p) => morphPlane('erosion', p, kernel, 'e'));
}

/**
 * Morphological opening (Wolfram `Opening`): erosion, then dilation. It removes bright
 * details smaller than the structuring element.
 *
 * @param image - Gray, binary or colour image
 * @param kernel - Box radius or structuring matrix (default radius 1)
 * @returns Opened image
 */
export function opening<T extends RasterImage>(image: T, kernel: StructuringKernel = 1): T {
  return mapPlanes('opening', image, (p) => morphPlane('opening', p, kernel, 'ed'));
}

/**
 * Morphological closing (Wolfram `Closing`): dilation, then erosion. It fills dark details
 * smaller than the structuring element.
 *
 * @param image - Gray, binary or colour image
 * @param kernel - Box radius or structuring matrix (default radius 1)
 * @returns Closed image
 */
export function closing<T extends RasterImage>(image: T, kernel: StructuringKernel = 1): T {
  return mapPlanes('closing', image, (p) => morphPlane('closing', p, kernel, 'de'));
}

function planeDifference(a: Image2D, b: Image2D): Image2D {
  return a.map((row, r) => row.map((v, c) => v - b[r]![c]!));
}

/**
 * Top-hat transform (Wolfram `TopHatTransform`): the image minus its {@link opening}.
 *
 * @param image - Gray, binary or colour image
 * @param kernel - Box radius or structuring matrix (default radius 1)
 * @returns Transformed image
 */
export function topHatTransform<T extends RasterImage>(image: T, kernel: StructuringKernel = 1): T {
  const fn = 'topHatTransform';
  return mapPlanes(fn, image, (p) => planeDifference(p, morphPlane(fn, p, kernel, 'ed')));
}

/**
 * Bottom-hat transform (Wolfram `BottomHatTransform`): the {@link closing} minus the image.
 *
 * @param image - Gray, binary or colour image
 * @param kernel - Box radius or structuring matrix (default radius 1)
 * @returns Transformed image
 */
export function bottomHatTransform<T extends RasterImage>(
  image: T,
  kernel: StructuringKernel = 1
): T {
  const fn = 'bottomHatTransform';
  return mapPlanes(fn, image, (p) => planeDifference(morphPlane(fn, p, kernel, 'de'), p));
}

/**
 * Hit-or-miss transform (Wolfram `HitMissTransform`) of a binary image.
 *
 * Kernel entries: `1` needs a foreground pixel, `-1` needs a background pixel, `0` accepts
 * both. Pixels outside the image are background. The kernel centre is at `floor(size / 2)`.
 *
 * @param image - Binary image (nonzero is foreground)
 * @param kernel - Matrix with entries `1`, `0` and `-1`
 * @returns Binary image that marks the kernel matches
 */
export function hitMissTransform(image: Image2D, kernel: Image2D): Image2D {
  const fn = 'hitMissTransform';
  const { rows, cols, data } = assert2DImage(fn, image, true);
  const k = assert2DImage(fn, kernel);
  if (k.data.some((v) => v !== 0 && Math.abs(v) !== 1)) {
    throw new RangeError(`${fn}: kernel entries must be 1, 0 or -1`);
  }
  const cr = Math.floor(k.rows / 2);
  const cc = Math.floor(k.cols / 2);
  const out = new Float64Array(data.length);
  for (let i = 0; i < data.length; i++) {
    const r = Math.floor(i / cols);
    const c = i - r * cols;
    out[i] = 1;
    for (let j = 0; j < k.data.length && out[i] === 1; j++) {
      if (k.data[j] === 0) continue;
      const rr = r + Math.floor(j / k.cols) - cr;
      const jj = c + (j % k.cols) - cc;
      const inside = rr >= 0 && rr < rows && jj >= 0 && jj < cols;
      const fg = inside && isForeground(data[rr * cols + jj]!);
      if (fg !== k.data[j]! > 0) out[i] = 0;
    }
  }
  return flatTo2D(out, rows, cols);
}

/** Fills the basins that hold no seed: reconstruction by erosion from the seed pixels. */
function floodFrom(plane: Image2D, corner: boolean, seed: (r: number, c: number) => boolean) {
  const marker = plane.map((row, r) => row.map((v, c) => (seed(r, c) ? v : Infinity)));
  return geodesicErosion(marker, plane, { cornerNeighbors: corner });
}

/**
 * Marks the deepest pixels of `original` in each regional minimum of `plane`: the bottoms of
 * the basins that survive an h-minima transform.
 */
function basinBottoms(
  plane: Image2D,
  original: Float64Array,
  corner: boolean
): (r: number, c: number) => boolean {
  const { rows, cols, data } = assert2DImage('fillingTransform', plane);
  const { labels, regions } = labelRegions(
    new Uint8Array(data.length).fill(1),
    [rows, cols],
    corner ? 2 : 1,
    (i, j) => data[i] === data[j]
  );
  const bottom = regions.map((region) => {
    const minimal = region.every((i) => {
      const r = Math.floor(i / cols);
      const c = i - r * cols;
      for (let dr = -1; dr <= 1; dr++) {
        for (let dc = -1; dc <= 1; dc++) {
          if (!corner && dr !== 0 && dc !== 0) continue;
          const rr = r + dr;
          const cc = c + dc;
          if (rr < 0 || rr >= rows || cc < 0 || cc >= cols) continue;
          if (data[rr * cols + cc]! < data[i]!) return false;
        }
      }
      return true;
    });
    return minimal ? region.reduce((m, i) => Math.min(m, original[i]!), Infinity) : NaN;
  });
  return (r, c) => original[r * cols + c] === bottom[labels[r * cols + c]! - 1];
}

/**
 * Fills holes and dark basins (Wolfram `FillingTransform`).
 *
 * - `fillingTransform(image)` raises every basin that does not touch the image frame to the
 *   level where it would overflow; in a binary image this fills the holes.
 * - `fillingTransform(image, h)` with a number fills only the basins of depth at most `h`
 *   (basins at the frame included); deeper basins stay unchanged.
 * - `fillingTransform(image, marker)` with an image fills only the filled basins of the first
 *   form that hold a nonzero marker pixel.
 *
 * @param image - Gray, binary or colour image
 * @param depthOrMarker - Largest filled depth, or a marker image of the same height and width
 * @param options - `{ cornerNeighbors = false }`: adjacency of the dark pixels (`false` is the
 *   rule of `scipy.ndimage.binary_fill_holes` and MATLAB `imfill`)
 * @returns Filled image
 */
export function fillingTransform<T extends RasterImage>(
  image: T,
  depthOrMarker?: number | Image2D,
  options: CornerNeighborsOptions = {}
): T {
  const fn = 'fillingTransform';
  const corner = options.cornerNeighbors ?? false;
  if (typeof depthOrMarker === 'number' && !(depthOrMarker >= 0)) {
    throw new RangeError(`${fn}: depth must be non-negative`);
  }
  return mapPlanes(fn, image, (p) => {
    const { rows, cols, data } = assert2DImage(fn, p);
    if (data.some((v) => Number.isNaN(v))) throw new RangeError(`${fn}: image must not hold NaN`);
    if (typeof depthOrMarker === 'number') {
      // The minima of the h-minima transform are the minima deeper than h.
      const raised = p.map((row) => row.map((v) => v + depthOrMarker));
      const shallow = geodesicErosion(raised, p, { cornerNeighbors: corner });
      return floodFrom(p, corner, basinBottoms(shallow, data, corner));
    }
    const filled = floodFrom(
      p,
      corner,
      (r, c) => r === 0 || c === 0 || r === rows - 1 || c === cols - 1
    );
    if (depthOrMarker === undefined) return filled;
    const m = assert2DImage(fn, depthOrMarker);
    if (m.rows !== rows || m.cols !== cols) {
      throw new RangeError(`${fn}: marker must have the image height and width`);
    }
    const full = assert2DImage(fn, filled).data;
    const raisedMask = full.map((v, i) => (v > data[i]! ? 1 : 0));
    const out = Float64Array.from(data);
    for (const region of labelRegions(raisedMask, [rows, cols], corner ? 2 : 1).regions) {
      if (region.some((i) => isForeground(m.data[i]!))) for (const i of region) out[i] = full[i]!;
    }
    return flatTo2D(out, rows, cols);
  });
}

/** The eight neighbours in circular order from the top left, as 3x3 positions. */
const RING = [0, 1, 2, 5, 8, 7, 6, 3] as const;

/** The corner pairs that share a side of the 3x3 window. */
const CORNER_PAIRS = [
  [0, 2],
  [2, 8],
  [8, 6],
  [6, 0],
] as const;

function ringSum(w: readonly number[]): number {
  return RING.reduce((s: number, p) => s + w[p]!, 0);
}

/** Number of 0 to 1 steps around the eight neighbours: the number of branches at a pixel. */
export function crossingNumber(w: readonly number[]): number {
  return RING.filter((p, k) => w[p] === 0 && w[RING[(k + 1) % 8]!] === 1).length;
}

/** Number of separate 8-connected groups among the eight neighbours of a 3x3 window. */
function neighborGroups(w: ArrayLike<number>): number {
  return labelRegions(
    Array.from(w, (v, i) => (i === 4 ? 0 : v)),
    [3, 3],
    2
  ).regions.length;
}

const NAMED_RULES: Record<MorphologicalRuleName, (w: readonly number[]) => boolean> = {
  // Two corners on one side are left to the side pixel between them, as in MATLAB.
  bridge: (w) =>
    w[4] === 1 ||
    (neighborGroups(w) >= 2 &&
      !(ringSum(w) === 2 && CORNER_PAIRS.some((p) => p.every((k) => w[k] === 1)))),
  clean: (w) => w[4] === 1 && w.some((v, i) => i !== 4 && v === 1),
  // A background pixel between two edge neighbours that meet only at a background corner.
  diagonal: (w) =>
    w[4] === 1 ||
    [1, 3, 5, 7].some(
      (k) =>
        w[RING[k]!] === 1 && w[RING[k + 1 === 8 ? 0 : k + 1]!] === 0 && w[RING[(k + 2) % 8]!] === 1
    ),
  endPoints: (w) => isEndPoint(w),
  fill: (w) => w[4] === 1 || (w[1] === 1 && w[3] === 1 && w[5] === 1 && w[7] === 1),
  majority: (w) => w.reduce((a, b) => a + b, 0) >= 5,
  remove: (w) => w[4] === 1 && !(w[1] === 1 && w[3] === 1 && w[5] === 1 && w[7] === 1),
};

/**
 * End point: a foreground pixel with at most one branch and at least one background
 * neighbour.
 */
function isEndPoint(w: readonly number[]): boolean {
  return w[4] === 1 && crossingNumber(w) <= 1 && ringSum(w) < 8;
}

/** Copies the binary 3x3 window of pixel `i` (outside pixels are 0) into `w`. */
export function readWindow3(
  bin: ArrayLike<number>,
  rows: number,
  cols: number,
  i: number,
  w: number[]
): void {
  const r = Math.floor(i / cols);
  const c = i - r * cols;
  for (let k = 0; k < 9; k++) {
    const rr = r + Math.floor(k / 3) - 1;
    const cc = c + (k % 3) - 1;
    w[k] = rr >= 0 && rr < rows && cc >= 0 && cc < cols ? bin[rr * cols + cc]! : 0;
  }
}

function resolveRule(fn: string, rule: MorphologicalRule): (w: readonly number[]) => boolean {
  const code = (w: readonly number[]): number => w.reduce((a, b) => 2 * a + b, 0);
  if (typeof rule === 'function') {
    return (w) => {
      const v = rule([w.slice(0, 3), w.slice(3, 6), w.slice(6, 9)]);
      if (typeof v !== 'boolean' && typeof v !== 'number') {
        throw new TypeError(`${fn}: the rule must return a number or a boolean`);
      }
      return v !== false && v !== 0;
    };
  }
  if (typeof rule === 'bigint') {
    if (rule < 0n || rule >= 1n << 512n) {
      throw new RangeError(`${fn}: the rule number must be in [0, 2^512)`);
    }
    return (w) => ((rule >> BigInt(code(w))) & 1n) === 1n;
  }
  if (Array.isArray(rule)) {
    if (rule.length !== 512) throw new RangeError(`${fn}: a rule table needs 512 entries`);
    return (w) => rule[code(w)] !== 0;
  }
  if (typeof rule === 'string' && Object.hasOwn(NAMED_RULES, rule)) return NAMED_RULES[rule];
  throw new TypeError(`${fn}: unsupported rule "${String(rule)}"`);
}

/**
 * Applies a 3x3 binary rule to every pixel at the same time (Wolfram
 * `MorphologicalTransform`).
 *
 * The rule is a function of the 3x3 binary neighbourhood, a table of 512 outputs, a rule
 * number (`bigint`, bit `k` is table entry `k`), or a name. The table index of a
 * neighbourhood is its rows read as a 9-bit binary number, first pixel most significant.
 * Pixels outside the image are 0.
 *
 * Names: `'bridge'` sets pixels that connect separate neighbours, `'clean'` removes isolated
 * pixels, `'diagonal'` fills corners between diagonal edge neighbours, `'endPoints'` keeps the
 * pixels with at most one branch (the ends of the lines of a skeleton), `'fill'` fills one-pixel holes, `'majority'` keeps pixels with 5 or more set
 * pixels in the window, `'remove'` clears interior pixels.
 *
 * @param image - Binary image (nonzero is foreground)
 * @param rule - Rule function, table, number or name
 * @param n - Number of applications (default 1); `Infinity` repeats until the image is stable
 *   (an oscillating rule throws after `2 * (rows * cols) + 16` steps)
 * @returns Binary image (`0`/`1`)
 */
export function morphologicalTransform(
  image: Image2D,
  rule: MorphologicalRule,
  n: number = 1
): Image2D {
  const fn = 'morphologicalTransform';
  const { rows, cols, data } = assert2DImage(fn, image, true);
  const apply = resolveRule(fn, rule);
  const steps = morphIterations(fn, n, 1);
  const cap = steps === Infinity ? 2 * data.length + 16 : steps;
  let cur = Uint8Array.from(data, (v) => (isForeground(v) ? 1 : 0));
  const w = new Array<number>(9).fill(0);
  for (let it = 0; ; it++) {
    if (it >= cap) {
      if (steps === Infinity && data.length > 0) {
        throw new RangeError(`${fn}: the rule does not reach a stable image`);
      }
      break;
    }
    const next = new Uint8Array(cur.length);
    let changed = false;
    for (let i = 0; i < cur.length; i++) {
      readWindow3(cur, rows, cols, i, w);
      next[i] = apply(w) ? 1 : 0;
      if (next[i] !== cur[i]) changed = true;
    }
    cur = next;
    if (!changed) break;
  }
  return flatTo2D(Array.from(cur), rows, cols);
}

/** Validates a gray threshold used by the binary region functions. */
export function binaryMask(
  fn: string,
  data: Float64Array,
  threshold: number | undefined
): Uint8Array {
  if (threshold === undefined) return Uint8Array.from(data, (v) => (isForeground(v) ? 1 : 0));
  const t = assertImageFiniteNumber(fn, 'threshold', threshold);
  return Uint8Array.from(data, (v) => (v > t ? 1 : 0));
}
