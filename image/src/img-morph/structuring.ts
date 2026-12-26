/**
 * Structuring elements and connectivity arrays: `generateBinaryStructure` (SciPy), `conndef`,
 * `strel` and `offsetstrel` (MATLAB).
 *
 * @packageDocumentation
 */

import {
  type FlatND,
  type NDImage,
  assertImageFiniteNumber,
  assertImagePositiveInt,
  flattenND,
  unflattenND,
} from '../img-core/types.js';
import { fillByIndex } from '../img-geom/nd-transforms.js';

/**
 * Morphological structuring element. `neighborhood` holds 0 and 1; `height` (same shape) makes
 * the element non-flat. The origin is the element `floor((size - 1) / 2)` of each axis
 * (0-based), as in MATLAB.
 */
export interface StructuringElement {
  /** Members of the neighbourhood (1) and the rest of the array (0). */
  neighborhood: NDImage;
  /** Height added to (dilation) or subtracted from (erosion) each member. */
  height?: NDImage;
}

/**
 * Connectivity of a connected-component or reconstruction operation: a neighbour count
 * (4 or 8 in 2-D; 6, 18 or 26 in 3-D), `'minimal'` (faces), `'maximal'` (faces, edges and
 * corners) or an explicit symmetric `3 x 3 x ...` array of 0 and 1.
 */
export type ImageConnectivity = 4 | 8 | 6 | 18 | 26 | 'minimal' | 'maximal' | NDImage;

/**
 * Generates a `3 x 3 x ...` binary structure (`scipy.ndimage.generate_binary_structure`): the
 * elements at a squared distance of at most `connectivity` from the centre.
 *
 * @param rank - Number of axes, at least 1
 * @param connectivity - 1 (faces only) to `rank` (all neighbours); clamped as in SciPy
 * @returns N-D array of 0 and 1
 *
 * @example
 * generateBinaryStructure(2, 1) // [[0, 1, 0], [1, 1, 1], [0, 1, 0]]
 */
export function generateBinaryStructure(rank: number, connectivity: number): NDImage {
  const fn = 'generateBinaryStructure';
  const n = assertImagePositiveInt(fn, 'rank', rank);
  const c = Math.max(1, assertImageFiniteNumber(fn, 'connectivity', connectivity));
  if (n > 8) throw new RangeError(`${fn}: rank must be at most 8`);
  const shape = new Array<number>(n).fill(3);
  const near = (idx: readonly number[]): number =>
    idx.reduce((s, i) => s + Math.abs(i - 1), 0) <= c ? 1 : 0;
  return unflattenND(fillByIndex(shape, near), shape);
}

/**
 * Creates a connectivity array (MATLAB `conndef`).
 *
 * @param numDims - Number of dimensions (at least 1), or a neighbour count: 4, 8, 6, 18 or 26
 * @param type - `'minimal'` or `'maximal'`; omit it to read the first argument as a neighbour
 *   count
 * @returns `3 x 3 x ...` array of 0 and 1
 *
 * @example
 * conndef(2, 'minimal') // [[0, 1, 0], [1, 1, 1], [0, 1, 0]]
 * conndef(8) // the 3 x 3 array of ones
 */
export function conndef(numDims: number, type?: 'minimal' | 'maximal'): NDImage {
  const fn = 'conndef';
  const n = assertImagePositiveInt(fn, type === undefined ? 'conn' : 'numDims', numDims);
  if (type === undefined) {
    switch (n) {
      case 4:
        return generateBinaryStructure(2, 1);
      case 8:
        return generateBinaryStructure(2, 2);
      case 6:
        return generateBinaryStructure(3, 1);
      case 18:
        return generateBinaryStructure(3, 2);
      case 26:
        return generateBinaryStructure(3, 3);
      default:
        throw new RangeError(`${fn}: connectivity must be 4, 8, 6, 18 or 26`);
    }
  }
  if (type !== 'minimal' && type !== 'maximal') {
    throw new TypeError(`${fn}: type must be 'minimal' or 'maximal'`);
  }
  return generateBinaryStructure(n, type === 'minimal' ? 1 : n);
}

/** Resolves an {@link ImageConnectivity} for an image of rank `ndim` to a checked 3^n array. */
export function resolveConnectivity(fn: string, conn: ImageConnectivity, ndim: number): FlatND {
  let array: NDImage;
  if (conn === 'minimal' || conn === 'maximal') array = conndef(ndim, conn);
  else if (typeof conn === 'number') array = conndef(conn);
  else array = conn;
  const flat = flattenND(fn, array);
  if (flat.shape.length !== ndim) {
    throw new RangeError(
      `${fn}: connectivity is ${flat.shape.length}-D but the image is ${ndim}-D`
    );
  }
  if (flat.shape.some((s) => s !== 3)) {
    throw new RangeError(`${fn}: every side of a connectivity array must be 3`);
  }
  const { data } = flat;
  for (let i = 0; i < data.length; i++) {
    if ((data[i] !== 0) !== (data[data.length - 1 - i] !== 0)) {
      throw new RangeError(`${fn}: a connectivity array must be symmetric about its centre`);
    }
  }
  if (data[(data.length - 1) / 2] === 0) {
    throw new RangeError(`${fn}: the centre of a connectivity array must be non-zero`);
  }
  return flat;
}

/** Shape names of {@link strel} other than `'arbitrary'`. */
export type StrelShape =
  'diamond' | 'disk' | 'octagon' | 'line' | 'rectangle' | 'square' | 'cube' | 'cuboid' | 'sphere';

/** Builds a (2r+1)^n element from a membership test on centred coordinates. */
function ballElement(
  r: number,
  ndim: number,
  inside: (offset: readonly number[]) => boolean
): StructuringElement {
  const shape = new Array<number>(ndim).fill(2 * r + 1);
  return {
    neighborhood: unflattenND(
      fillByIndex(shape, (idx) => (inside(idx.map((i) => i - r)) ? 1 : 0)),
      shape
    ),
  };
}

function boxElement(sides: readonly number[]): StructuringElement {
  return {
    neighborhood: unflattenND(
      fillByIndex(sides, () => 1),
      sides
    ),
  };
}

/** Radial decomposition directions of `strel('disk', r, n)`, one set per `n`. */
const DISK_DIRECTIONS: Record<4 | 6 | 8, readonly (readonly [number, number])[]> = {
  4: [
    [1, 0],
    [1, 1],
    [0, 1],
    [-1, 1],
  ],
  6: [
    [1, 0],
    [1, 2],
    [2, 1],
    [0, 1],
    [-1, 2],
    [-2, 1],
  ],
  8: [
    [1, 0],
    [2, 1],
    [1, 1],
    [1, 2],
    [0, 1],
    [-1, 2],
    [-1, 1],
    [-2, 1],
  ],
};

/** Disk approximated by `n` periodic lines (R. Adams, "Radial decomposition of discs and spheres"). */
function approximateDisk(r: number, n: 4 | 6 | 8): StructuringElement {
  const theta = Math.PI / (2 * n);
  const k = (2 * r) / (1 / Math.tan(theta) + 1 / Math.sin(theta));
  let points = new Map<string, readonly [number, number]>([['0,0', [0, 0]]]);
  const dilateLine = (v: readonly [number, number], reach: number): void => {
    const next = new Map<string, readonly [number, number]>();
    for (const [y, x] of points.values()) {
      for (let i = -reach; i <= reach; i++) {
        const p = [y + i * v[0], x + i * v[1]] as const;
        next.set(p.join(','), p);
      }
    }
    points = next;
  };
  for (const v of DISK_DIRECTIONS[n]) dilateLine(v, Math.floor(k / Math.hypot(v[0], v[1])));
  const extent = (): number => Math.max(...[...points.values()].map((p) => Math.abs(p[0])));
  // The periodic lines fall short of the radius; a horizontal and a vertical line close the gap.
  const gap = r - extent();
  if (gap > 1) {
    dilateLine([0, 1], gap - 1);
    dilateLine([1, 0], gap - 1);
  }
  const m = extent();
  return ballElement(m, 2, ([y, x]) => points.has(`${y},${x}`));
}

/** MATLAB `round`: halves away from zero. */
function roundAway(x: number): number {
  return Math.sign(x) * Math.round(Math.abs(x));
}

function lineElement(length: number, degrees: number): StructuringElement {
  const theta = ((degrees % 180) * Math.PI) / 180;
  const x = roundAway(((length - 1) / 2) * Math.cos(theta));
  const y = -roundAway(((length - 1) / 2) * Math.sin(theta));
  const reach = Math.max(Math.abs(x), Math.abs(y));
  const rows = 2 * Math.abs(y) + 1;
  const cols = 2 * Math.abs(x) + 1;
  const out = Array.from({ length: rows }, () => new Array<number>(cols).fill(0));
  // One pixel per step along the major axis; the element is symmetric about the origin.
  for (let i = 0; i <= reach; i++) {
    const t = reach === 0 ? 0 : i / reach;
    const c = roundAway(x * t);
    const r = roundAway(y * t);
    out[Math.abs(y) + r][Math.abs(x) + c] = 1;
    out[Math.abs(y) - r][Math.abs(x) - c] = 1;
  }
  return { neighborhood: out };
}

/** Reads `count` positive integers from a parameter of {@link strel}. */
function sidesOf(name: string, value: unknown, count: number): number[] {
  if (!Array.isArray(value) || value.length !== count) {
    throw new TypeError(`strel: ${name} needs an array of ${count} positive integers`);
  }
  return value.map((v) => assertImagePositiveInt('strel', `${name} size`, v));
}

/**
 * Creates a flat structuring element (MATLAB `strel`).
 *
 * | Call | Element |
 * | --- | --- |
 * | `strel(nhood)` or `strel('arbitrary', nhood)` | the non-zero elements of `nhood` |
 * | `strel('diamond', r)` | `abs(x) + abs(y) <= r` |
 * | `strel('disk', r, n)` | disk of radius `r`; `n` = 4 (default), 6 or 8 periodic lines, or 0 for the exact disk |
 * | `strel('octagon', r)` | octagon, `r` a multiple of 3 |
 * | `strel('line', len, deg)` | line of length `len`, `deg` counterclockwise from horizontal |
 * | `strel('rectangle', [m, n])`, `strel('square', w)` | rows by columns; `w` by `w` |
 * | `strel('cube', w)`, `strel('cuboid', [m, n, p])`, `strel('sphere', r)` | 3-D elements |
 *
 * As in MATLAB, `strel('disk', r)` with the default `n = 4` is an octagonal approximation for
 * `r >= 3`.
 *
 * @example
 * strel('diamond', 1).neighborhood // [[0, 1, 0], [1, 1, 1], [0, 1, 0]]
 */
export function strel(neighborhood: NDImage): StructuringElement;
export function strel(shape: 'arbitrary', neighborhood: NDImage): StructuringElement;
export function strel(shape: 'line', length: number, degrees: number): StructuringElement;
export function strel(shape: 'disk', radius: number, n?: 0 | 4 | 6 | 8): StructuringElement;
export function strel(shape: 'rectangle' | 'cuboid', size: readonly number[]): StructuringElement;
export function strel(
  shape: 'diamond' | 'octagon' | 'square' | 'cube' | 'sphere',
  size: number
): StructuringElement;
export function strel(
  shape: 'arbitrary' | StrelShape | NDImage,
  param?: number | readonly number[] | NDImage,
  extra?: number
): StructuringElement {
  const fn = 'strel';
  if (Array.isArray(shape) || shape === 'arbitrary') {
    const nhood = flattenND(fn, Array.isArray(shape) ? shape : param);
    return {
      neighborhood: unflattenND(
        nhood.data.map((v) => (v === 0 ? 0 : 1)),
        nhood.shape
      ),
    };
  }
  const radius = (): number => {
    const r = assertImageFiniteNumber(fn, 'radius', param);
    if (!Number.isInteger(r) || r < 0) {
      throw new RangeError(`${fn}: radius must be a non-negative integer`);
    }
    return r;
  };
  switch (shape) {
    case 'diamond': {
      const r = radius();
      return ballElement(r, 2, ([y, x]) => Math.abs(x) + Math.abs(y) <= r);
    }
    case 'disk': {
      const r = radius();
      const n = extra ?? 4;
      if (n !== 0 && n !== 4 && n !== 6 && n !== 8) {
        throw new RangeError(`${fn}: n of a disk must be 0, 4, 6 or 8`);
      }
      if (n !== 0 && r >= 3) return approximateDisk(r, n);
      return ballElement(r, 2, ([y, x]) => x * x + y * y <= r * r);
    }
    case 'octagon': {
      const r = radius();
      if (r % 3 !== 0) throw new RangeError(`${fn}: the octagon radius must be a multiple of 3`);
      return ballElement(r, 2, ([y, x]) => Math.abs(x) + Math.abs(y) <= (4 * r) / 3);
    }
    case 'line': {
      const len = assertImageFiniteNumber(fn, 'length', param);
      if (len < 1) throw new RangeError(`${fn}: the line length must be at least 1`);
      return lineElement(len, assertImageFiniteNumber(fn, 'degrees', extra));
    }
    case 'rectangle':
      return boxElement(sidesOf('rectangle', param, 2));
    case 'cuboid':
      return boxElement(sidesOf('cuboid', param, 3));
    case 'square':
    case 'cube': {
      const w = assertImagePositiveInt(fn, 'width', param);
      return boxElement(new Array<number>(shape === 'square' ? 2 : 3).fill(w));
    }
    case 'sphere': {
      const r = radius();
      return ballElement(r, 3, ([z, y, x]) => x * x + y * y + z * z <= r * r);
    }
    default:
      throw new TypeError(`${fn}: unknown shape "${String(shape)}"`);
  }
}

/**
 * Creates a non-flat structuring element (MATLAB `offsetstrel`).
 *
 * `offsetstrel(nhood, height)` takes the members and their heights. `offsetstrel('ball', r, h)`
 * is the exact half ellipsoid of radius `r` and maximum height `h` (MATLAB `n = 0`); MATLAB's
 * default approximates it with eight line-shaped elements.
 *
 * @param neighborhood - Members (non-zero) of the element, or `'ball'`
 * @param height - Heights with the shape of `neighborhood`, or the radius of the ball
 * @param ballHeight - Maximum height of the ball
 * @returns Non-flat structuring element for `imdilate`, `imerode` and the related functions
 */
export function offsetstrel(neighborhood: NDImage, height: NDImage): StructuringElement;
export function offsetstrel(shape: 'ball', radius: number, ballHeight: number): StructuringElement;
export function offsetstrel(
  neighborhood: NDImage | 'ball',
  height: NDImage | number,
  ballHeight?: number
): StructuringElement {
  const fn = 'offsetstrel';
  if (neighborhood === 'ball') {
    const r = assertImagePositiveInt(fn, 'radius', height);
    const h = assertImageFiniteNumber(fn, 'height', ballHeight);
    const { neighborhood: members } = ballElement(r, 2, ([y, x]) => x * x + y * y <= r * r);
    const shape = [2 * r + 1, 2 * r + 1];
    const dome = fillByIndex(
      shape,
      ([y, x]) => h * Math.sqrt(Math.max(0, 1 - ((x - r) ** 2 + (y - r) ** 2) / (r * r)))
    );
    return { neighborhood: members, height: unflattenND(dome, shape) };
  }
  const n = flattenND(fn, neighborhood);
  const h = flattenND(fn, height);
  if (n.shape.length !== h.shape.length || n.shape.some((s, d) => s !== h.shape[d])) {
    throw new RangeError(`${fn}: neighborhood and height must have equal shapes`);
  }
  return {
    neighborhood: unflattenND(
      n.data.map((v) => (v === 0 ? 0 : 1)),
      n.shape
    ),
    height: unflattenND(h.data, h.shape),
  };
}
