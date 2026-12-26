/**
 * Regions and moments of the Mathcad image-processing library: `concomp`, `distform`,
 * `momentInvariant`, `shapeFeatures`, `regGrow`.
 *
 * @packageDocumentation
 */

import {
  type Image2D,
  assertImageFiniteNumber,
  assertImagePositiveInt,
  flatTo2D,
} from '../img-core/types.js';
import { euclideanFeatureMap, euclideanFromFeatures } from '../img-label/distance-maps.js';
import { labelFlat } from '../img-label/labeling.js';
import { connectivityKernel } from '../img-morph/reconstruction.js';
import { withDataOf } from '../img-morph/neighborhood.js';
import { readPlane } from './plane-morphology.js';

/**
 * Labels the connected components of the pixels that equal `foreground` (Mathcad `concomp`).
 *
 * @param M - Image
 * @param connectivity - 4 or 8 (default 8)
 * @param foreground - Value of the object pixels (default 1)
 * @returns Labels from 1 in row-major order of the first pixel; the background is 0
 *
 * @example
 * concomp([[1, 0, 1], [1, 0, 1]], 4) // [[1, 0, 2], [1, 0, 2]]
 */
export function concomp(M: Image2D, connectivity: 4 | 8 = 8, foreground: number = 1): number[][] {
  const fn = 'concomp';
  const img = readPlane(fn, M);
  if (connectivity !== 4 && connectivity !== 8) {
    throw new RangeError(`${fn}: connectivity must be 4 or 8`);
  }
  const fg = assertImageFiniteNumber(fn, 'foreground', foreground);
  const mask = withDataOf(
    img,
    img.data.map((v) => (v === fg ? 1 : 0))
  );
  const { labels } = labelFlat(mask, connectivityKernel(fn, connectivity, 2));
  return flatTo2D(Float64Array.from(labels), img.shape[0], img.shape[1]);
}

/**
 * Distance transform (Mathcad `distform`): the Euclidean distance of every pixel to the closest
 * pixel that equals `foreground`. Those pixels are 0; without one the result is `Infinity`.
 *
 * @param M - Image
 * @param foreground - Value of the object pixels (default 1)
 * @returns Distances in pixels
 *
 * @example
 * distform([[1, 0, 0]]) // [[0, 1, 2]]
 */
export function distform(M: Image2D, foreground: number = 1): number[][] {
  const fn = 'distform';
  const img = readPlane(fn, M);
  const fg = assertImageFiniteNumber(fn, 'foreground', foreground);
  const mask = withDataOf(
    img,
    img.data.map((v) => (v === fg ? 0 : 1))
  );
  const d = euclideanFromFeatures(mask, euclideanFeatureMap(mask, [1, 1]), [1, 1]);
  return flatTo2D(d, img.shape[0], img.shape[1]);
}

/** The exponents `(p, q)` of the moments up to order 3, in the order of {@link shapeFeatures}. */
const MOMENT_ORDERS: readonly (readonly [number, number])[] = [
  [0, 0],
  [1, 0],
  [0, 1],
  [2, 0],
  [1, 1],
  [0, 2],
  [3, 0],
  [2, 1],
  [1, 2],
  [0, 3],
];

interface Pixel {
  x: number;
  y: number;
  weight: number;
}

interface Moments {
  raw: number[];
  central: number[];
  normalized: number[];
  invariants: number[];
  centroid: [number, number];
}

/** The seven invariants of Hu from the normalized central moments. */
function huInvariants(eta: readonly number[]): number[] {
  const [, , , n20, n11, n02, n30, n21, n12, n03] = eta;
  const a = n30 + n12;
  const b = n21 + n03;
  const c = n30 - 3 * n12;
  const d = 3 * n21 - n03;
  return [
    n20 + n02,
    (n20 - n02) ** 2 + 4 * n11 ** 2,
    c ** 2 + d ** 2,
    a ** 2 + b ** 2,
    c * a * (a ** 2 - 3 * b ** 2) + d * b * (3 * a ** 2 - b ** 2),
    (n20 - n02) * (a ** 2 - b ** 2) + 4 * n11 * a * b,
    d * a * (a ** 2 - 3 * b ** 2) - c * b * (3 * a ** 2 - b ** 2),
  ];
}

function momentsOf(pixels: readonly Pixel[]): Moments {
  const total = (cx: number, cy: number): number[] =>
    MOMENT_ORDERS.map(([p, q]) =>
      pixels.reduce((s, { x, y, weight }) => s + weight * (x - cx) ** p * (y - cy) ** q, 0)
    );
  const raw = total(0, 0);
  const centroid: [number, number] = [raw[1] / raw[0], raw[2] / raw[0]];
  const central = total(...centroid);
  const normalized = MOMENT_ORDERS.map(([p, q], i) => central[i] / raw[0] ** (1 + (p + q) / 2));
  return { raw, central, normalized, invariants: huInvariants(normalized), centroid };
}

/**
 * The seven moment invariants of Hu (Mathcad `moment_invariant`). They do not change when the
 * image is moved, scaled or rotated; the seventh changes its sign under a reflection.
 *
 * @param M - Finite greyscale image with a non-zero sum; the pixel values are the weights
 * @returns Array of seven numbers
 */
export function momentInvariant(M: Image2D): number[] {
  const fn = 'momentInvariant';
  const { data, shape } = readPlane(fn, M);
  if (!data.every(Number.isFinite)) throw new RangeError(`${fn}: the image must be finite`);
  const pixels = Array.from(data, (weight, i) => ({
    x: i % shape[1],
    y: Math.floor(i / shape[1]),
    weight,
  })).filter((p) => p.weight !== 0);
  if (pixels.reduce((s, p) => s + p.weight, 0) <= 0) {
    throw new RangeError(`${fn}: the sum of the image must be positive`);
  }
  return momentsOf(pixels).invariants;
}

const momentNames = (prefix: string): string[] =>
  MOMENT_ORDERS.map(([p, q]) => `${prefix}${p}${q}`);

/** Names of the 51 columns that {@link shapeFeatures} returns, in order. */
export const SHAPE_FEATURE_COLUMNS: readonly string[] = [
  'centroidX',
  'centroidY',
  'varianceX',
  'varianceY',
  'varianceMajor',
  'varianceMinor',
  'area',
  'areaFraction',
  'orientation',
  'eccentricity',
  'left',
  'right',
  'top',
  'bottom',
  ...momentNames('m'),
  ...momentNames('mu'),
  ...momentNames('eta'),
  ...Array.from({ length: 7 }, (_, i) => `hu${i + 1}`),
];

/**
 * Shape features of the labelled objects of an image (Mathcad `shape_features`): one row per
 * label `1, 2, ..., max`, with the 51 columns that {@link SHAPE_FEATURE_COLUMNS} names.
 *
 * `x` is the 0-based column and `y` the 0-based row.
 *
 * | Columns | Content |
 * | --- | --- |
 * | 0, 1 | centroid `x`, `y` |
 * | 2, 3 | variance of `x` and `y` over the object |
 * | 4, 5 | variance along the principal axis and perpendicular to it |
 * | 6, 7 | area in pixels, and as a fraction of the image |
 * | 8 | angle of the principal axis in radians, from the `x` axis towards increasing `y` |
 * | 9 | eccentricity `sqrt(1 - minor / major)` of the ellipse with the same variances |
 * | 10 to 13 | first and last column, first and last row |
 * | 14 to 23 | moments `m00 m10 m01 m20 m11 m02 m30 m21 m12 m03` |
 * | 24 to 33 | central moments in the same order |
 * | 34 to 43 | normalized central moments in the same order |
 * | 44 to 50 | the invariants of {@link momentInvariant} |
 *
 * A label without pixels gives a row with area 0 and `NaN` where a value does not exist.
 *
 * @param M - Labels: 0 for the background, else positive integers (for instance from `concomp`)
 * @returns One row of 51 numbers per label
 */
export function shapeFeatures(M: Image2D): number[][] {
  const fn = 'shapeFeatures';
  const { data, shape } = readPlane(fn, M);
  if (data.some((v) => !Number.isInteger(v) || v < 0)) {
    throw new RangeError(`${fn}: the labels must be non-negative integers`);
  }
  const count = data.reduce((a, b) => Math.max(a, b), 0);
  if (count > data.length) {
    throw new RangeError(`${fn}: the largest label must not exceed the number of pixels`);
  }
  const objects: Pixel[][] = Array.from({ length: count }, () => []);
  data.forEach((v, i) => {
    if (v > 0) objects[v - 1].push({ x: i % shape[1], y: Math.floor(i / shape[1]), weight: 1 });
  });
  return objects.map((pixels) => {
    const { raw, central, normalized, invariants, centroid } = momentsOf(pixels);
    const area = pixels.length;
    const extent = (values: number[]): [number, number] =>
      area === 0
        ? [NaN, NaN]
        : [values.reduce((a, b) => Math.min(a, b)), values.reduce((a, b) => Math.max(a, b))];
    const [vx, vxy, vy] = [central[3] / area, central[4] / area, central[5] / area];
    const mean = (vx + vy) / 2;
    const spread = Math.hypot((vx - vy) / 2, vxy);
    const [major, minor] = [mean + spread, mean - spread];
    return [
      ...centroid,
      vx,
      vy,
      major,
      minor,
      area,
      area / data.length,
      Math.atan2(2 * vxy, vx - vy) / 2,
      area > 0 && major === 0 ? 0 : Math.sqrt(1 - minor / major),
      ...extent(pixels.map((p) => p.x)),
      ...extent(pixels.map((p) => p.y)),
      ...raw,
      ...central,
      ...normalized,
      ...invariants,
    ];
  });
}

/** A possible merge of two regions. */
interface Merge {
  cost: number;
  a: number;
  b: number;
  /** Sum of the version numbers of both regions; a merge raises them. */
  version: number;
}

const before = (p: Merge, q: Merge): boolean =>
  p.cost !== q.cost ? p.cost < q.cost : p.a !== q.a ? p.a < q.a : p.b < q.b;

/** Binary min-heap of merges. */
class MergeHeap {
  private readonly items: Merge[] = [];

  push(m: Merge): void {
    const h = this.items;
    let i = h.length;
    h.push(m);
    while (i > 0) {
      const up = (i - 1) >> 1;
      if (!before(m, h[up])) break;
      h[i] = h[up];
      i = up;
    }
    h[i] = m;
  }

  pop(): Merge | undefined {
    const h = this.items;
    const top = h[0];
    const last = h.pop();
    if (last === undefined || h.length === 0) return top;
    let i = 0;
    for (;;) {
      let child = 2 * i + 1;
      if (child >= h.length) break;
      if (child + 1 < h.length && before(h[child + 1], h[child])) child++;
      if (!before(h[child], last)) break;
      h[i] = h[child];
      i = child;
    }
    h[i] = last;
    return top;
  }
}

/**
 * Segments a greyscale image by region growing (Mathcad `reg_grow`).
 *
 * The image starts as a grid of blocks. The two adjacent regions with the smallest merging cost
 * become one region until `numRegions` are left. The cost is that of the Mumford-Shah energy
 * (Koepfler, Lopez and Morel): `ni nj / (ni + nj) * (mean_i - mean_j)^2 / length`, with the
 * pixel counts and the means of the regions and the length of their common border. PTC does not
 * publish the criterion of its function. Of equal costs the pair with the smallest block numbers
 * counts.
 *
 * @param M - Finite greyscale image
 * @param xGrid - Width of the start blocks, at least 2, a divisor of the number of columns
 * @param yGrid - Height of the start blocks, at least 2, a divisor of the number of rows
 * @param numRegions - Number of regions to keep
 * @returns Labels from 1 in row-major order of the first pixel of each region
 */
export function regGrow(M: Image2D, xGrid: number, yGrid: number, numRegions: number): number[][] {
  const fn = 'regGrow';
  const { data, shape } = readPlane(fn, M);
  const [rows, cols] = shape;
  if (!data.every(Number.isFinite)) throw new RangeError(`${fn}: the image must be finite`);
  for (const [name, v, side] of [
    ['xGrid', xGrid, cols],
    ['yGrid', yGrid, rows],
  ] as const) {
    if (assertImagePositiveInt(fn, name, v) < 2 || side % v !== 0) {
      throw new RangeError(`${fn}: ${name} must be at least 2 and divide the image side ${side}`);
    }
  }
  const [gx, gy] = [cols / xGrid, rows / yGrid];
  const wanted = assertImagePositiveInt(fn, 'numRegions', numRegions);
  if (wanted > gx * gy) {
    throw new RangeError(`${fn}: numRegions must not exceed the ${gx * gy} start blocks`);
  }

  const sum = new Float64Array(gx * gy);
  const size = new Float64Array(gx * gy).fill(xGrid * yGrid);
  const version = new Int32Array(gx * gy);
  const parent = Int32Array.from({ length: gx * gy }, (_, i) => i);
  const blockOf = (i: number): number =>
    Math.floor(Math.floor(i / cols) / yGrid) * gx + Math.floor((i % cols) / xGrid);
  data.forEach((v, i) => (sum[blockOf(i)] += v));
  // Common border length with each neighbour.
  const borders = Array.from({ length: gx * gy }, () => new Map<number, number>());
  const heap = new MergeHeap();
  const offer = (i: number, j: number, length: number): void => {
    const [a, b] = i < j ? [i, j] : [j, i];
    const diff = sum[a] / size[a] - sum[b] / size[b];
    const cost = (((size[a] * size[b]) / (size[a] + size[b])) * diff * diff) / length;
    heap.push({ cost, a, b, version: version[a] + version[b] });
  };
  for (let b = 0; b < gx * gy; b++) {
    const link = (other: number, length: number): void => {
      borders[b].set(other, length);
      borders[other].set(b, length);
      offer(b, other, length);
    };
    if ((b + 1) % gx !== 0) link(b + 1, yGrid);
    if (b + gx < gx * gy) link(b + gx, xGrid);
  }
  for (let left = gx * gy; left > wanted;) {
    const m = heap.pop();
    if (m === undefined) break; // one region is always reachable: the grid is connected
    const { a, b } = m;
    if (parent[a] !== a || parent[b] !== b || m.version !== version[a] + version[b]) continue;
    parent[b] = a;
    sum[a] += sum[b];
    size[a] += size[b];
    version[a]++;
    left--;
    borders[a].delete(b);
    for (const [other, length] of borders[b]) {
      if (other === a) continue;
      borders[other].delete(b);
      const total = (borders[a].get(other) ?? 0) + length;
      borders[a].set(other, total);
      borders[other].set(a, total);
    }
    for (const [other, length] of borders[a]) offer(a, other, length);
  }
  const root = (b: number): number => {
    let r = b;
    while (parent[r] !== r) r = parent[r];
    return r;
  };
  const numbers = new Map<number, number>();
  const labels = data.map((_, i) => {
    const r = root(blockOf(i));
    const n = numbers.get(r) ?? numbers.size + 1;
    numbers.set(r, n);
    return n;
  });
  return flatTo2D(labels, rows, cols);
}
