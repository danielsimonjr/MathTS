/**
 * Wolfram Language functions on binary regions and skeletons: `MorphologicalComponents`,
 * `MorphologicalEulerNumber`, `MorphologicalPerimeter`, `MorphologicalBranchPoints`,
 * `Thinning`, `Pruning`, `SkeletonTransform`, `InverseDistanceTransform` and
 * `SelectComponents`.
 *
 * @packageDocumentation
 */

import { distanceTransform } from '@danielsimonjr/mathts-geometry';
import {
  type Image2D,
  assert2DImage,
  assertImageFiniteNumber,
  flatTo2D,
} from '../img-core/types.js';
import { morphIterations } from '../img-ndimage/grey-tophat.js';
import { hullPixels, isForeground, labelRegions } from './region-core.js';
import {
  type CornerNeighborsOptions,
  binaryMask,
  crossingNumber,
  readWindow3,
} from './wolfram-morphology.js';

/** Options for {@link morphologicalComponents}. */
export interface MorphologicalComponentsOptions extends CornerNeighborsOptions {
  /**
   * `'connected'` (default): connected foreground regions; `'convexHull'` and `'boundingBox'`:
   * regions are replaced by their filled hull or box, and overlapping ones are merged until
   * no two overlap.
   */
  method?: 'connected' | 'convexHull' | 'boundingBox';
}

/** Measurements of one component, passed to the criterion of {@link selectComponents}. */
export interface ComponentProperties {
  /** Label in the label matrix. */
  label: number;
  /** Number of pixels. */
  count: number;
  /** Mean `[row, column]` position. */
  centroid: [number, number];
  /** `[[rowMin, colMin], [rowMax, colMax]]`, inclusive. */
  boundingBox: [[number, number], [number, number]];
  /** `count` over the bounding-box area. */
  filledFraction: number;
  /** Number of pixel edges on the region boundary. */
  perimeterLength: number;
  /** Radius of the disk with the same area, `sqrt(count / pi)`. */
  equivalentDiskRadius: number;
  /** Largest distance between two pixels of the region. */
  maxPixelDistance: number;
}

/** Component properties that {@link selectComponents} can rank by. */
export type ComponentRankKey =
  | 'label'
  | 'count'
  | 'filledFraction'
  | 'perimeterLength'
  | 'equivalentDiskRadius'
  | 'maxPixelDistance';

function binaryInput(fn: string, image: Image2D, threshold?: number) {
  const { rows, cols, data } = assert2DImage(fn, image, true);
  return { rows, cols, bin: binaryMask(fn, data, threshold) };
}

/**
 * Labels the foreground regions of an image (Wolfram `MorphologicalComponents`).
 *
 * @param image - Gray or binary image
 * @param threshold - Foreground is `value > threshold` (default: every nonzero value)
 * @param options - `{ cornerNeighbors = true, method = 'connected' }`
 * @returns Label matrix: 0 for the background, `1..n` in raster order of the first pixel
 * @example
 * morphologicalComponents([[1, 0, 1], [1, 0, 0]]); // [[1, 0, 2], [1, 0, 0]]
 */
export function morphologicalComponents(
  image: Image2D,
  threshold?: number,
  options: MorphologicalComponentsOptions = {}
): Image2D {
  const fn = 'morphologicalComponents';
  const { rows, cols, bin } = binaryInput(fn, image, threshold);
  const method = options.method ?? 'connected';
  const reach = (options.cornerNeighbors ?? true) ? 2 : 1;
  let found = labelRegions(bin, [rows, cols], reach);
  if (method === 'convexHull' || method === 'boundingBox') {
    const fill = (region: readonly number[]): number[] => {
      if (method === 'convexHull') return hullPixels(region, cols);
      const [[r0, c0], [r1, c1]] = boxOf(region, cols);
      const out: number[] = [];
      for (let r = r0; r <= r1; r++) for (let c = c0; c <= c1; c++) out.push(r * cols + c);
      return out;
    };
    found = mergeOverlapping(found.regions.map(fill), fill, rows * cols);
  } else if (method !== 'connected') {
    throw new TypeError(`${fn}: unsupported method "${String(method)}"`);
  }
  return flatTo2D(Array.from(found.labels), rows, cols);
}

/** Merges filled regions that share a pixel and refills them until all are disjoint. */
function mergeOverlapping(
  filled: number[][],
  fill: (region: readonly number[]) => number[],
  size: number
): { labels: Int32Array; regions: number[][] } {
  let regions = filled;
  for (;;) {
    const labels = new Int32Array(size);
    const parent = regions.map((_, k) => k);
    const root = (k: number): number => (parent[k] === k ? k : (parent[k] = root(parent[k]!)));
    let merged = false;
    regions.forEach((region, k) => {
      for (const i of region) {
        if (labels[i] === 0) labels[i] = k + 1;
        else {
          const a = root(labels[i]! - 1);
          const b = root(k);
          if (a !== b) {
            parent[Math.max(a, b)] = Math.min(a, b);
            merged = true;
          }
        }
      }
    });
    if (!merged) return { labels, regions };
    const groups = new Map<number, Set<number>>();
    regions.forEach((region, k) => {
      const g = groups.get(root(k)) ?? new Set<number>();
      for (const i of region) g.add(i);
      groups.set(root(k), g);
    });
    regions = [...groups.values()].map((g) => fill([...g]));
  }
}

function boxOf(region: readonly number[], cols: number): [[number, number], [number, number]] {
  let r0 = Infinity;
  let c0 = Infinity;
  let r1 = -Infinity;
  let c1 = -Infinity;
  for (const i of region) {
    const r = Math.floor(i / cols);
    const c = i - r * cols;
    r0 = Math.min(r0, r);
    r1 = Math.max(r1, r);
    c0 = Math.min(c0, c);
    c1 = Math.max(c1, c);
  }
  return [
    [r0, c0],
    [r1, c1],
  ];
}

/**
 * Euler number of a binary image: regions minus holes (Wolfram `MorphologicalEulerNumber`).
 *
 * It is computed as vertices - edges + faces of the union of closed pixel squares when
 * `cornerNeighbors` is true, and as pixels - adjacent pairs + full 2x2 blocks when it is
 * false (corner contacts then do not connect).
 *
 * @param image - Gray or binary image
 * @param threshold - Foreground is `value > threshold` (default: every nonzero value)
 * @param options - `{ cornerNeighbors = true }`
 * @returns Euler number
 */
export function morphologicalEulerNumber(
  image: Image2D,
  threshold?: number,
  options: CornerNeighborsOptions = {}
): number {
  const { rows, cols, bin } = binaryInput('morphologicalEulerNumber', image, threshold);
  const at = (r: number, c: number): number =>
    r >= 0 && r < rows && c >= 0 && c < cols ? bin[r * cols + c]! : 0;
  let pixels = 0;
  let any2 = 0;
  let any4 = 0;
  let all2 = 0;
  let all4 = 0;
  for (let r = 0; r <= rows; r++) {
    for (let c = 0; c <= cols; c++) {
      const a = at(r, c);
      const up = at(r - 1, c);
      const left = at(r, c - 1);
      const diag = at(r - 1, c - 1);
      pixels += a;
      any2 += (a | up) + (a | left);
      all2 += (a & up) + (a & left);
      any4 += a | up | left | diag;
      all4 += a & up & left & diag;
    }
  }
  return (options.cornerNeighbors ?? true) ? any4 - any2 + pixels : pixels - all2 + all4;
}

/**
 * Inner outline of the foreground (Wolfram `MorphologicalPerimeter`): the foreground pixels
 * that have a background pixel among their neighbours. Pixels outside the image are background.
 *
 * @param image - Gray or binary image
 * @param threshold - Foreground is `value > threshold` (default: every nonzero value)
 * @param options - `{ cornerNeighbors = true }`: examine 8 (`true`) or 4 neighbours
 * @returns Binary image (`0`/`1`)
 */
export function morphologicalPerimeter(
  image: Image2D,
  threshold?: number,
  options: CornerNeighborsOptions = {}
): Image2D {
  const { rows, cols, bin } = binaryInput('morphologicalPerimeter', image, threshold);
  const positions = (options.cornerNeighbors ?? true) ? [0, 1, 2, 3, 5, 6, 7, 8] : [1, 3, 5, 7];
  const w = new Array<number>(9).fill(0);
  return flatTo2D(
    Array.from(bin, (v, i) => {
      if (v === 0) return 0;
      readWindow3(bin, rows, cols, i, w);
      return positions.some((k) => w[k] === 0) ? 1 : 0;
    }),
    rows,
    cols
  );
}

/**
 * Branch points of a thin binary object (Wolfram `MorphologicalBranchPoints`): foreground
 * pixels whose neighbour ring holds three or more separate runs of foreground pixels.
 *
 * @param image - Binary skeleton (nonzero is foreground)
 * @returns Binary image (`0`/`1`)
 */
export function morphologicalBranchPoints(image: Image2D): Image2D {
  const { rows, cols, bin } = binaryInput('morphologicalBranchPoints', image);
  const w = new Array<number>(9).fill(0);
  return flatTo2D(
    Array.from(bin, (v, i) => {
      if (v === 0) return 0;
      readWindow3(bin, rows, cols, i, w);
      return crossingNumber(w) >= 3 ? 1 : 0;
    }),
    rows,
    cols
  );
}

/**
 * Thins the foreground to lines (Wolfram `Thinning`) with the Guo-Hall two-pass algorithm,
 * the one of MATLAB `bwmorph(..., 'thin')` and `skimage.morphology.thin`.
 *
 * @param image - Binary image (nonzero is foreground)
 * @param n - Number of iterations (default: until the image is stable)
 * @returns Binary image (`0`/`1`)
 */
export function thinning(image: Image2D, n: number = Infinity): Image2D {
  const fn = 'thinning';
  const { rows, cols, bin } = binaryInput(fn, image);
  const steps = morphIterations(fn, n, Infinity);
  const w = new Array<number>(9).fill(0);
  const deletable = (i: number, second: boolean): boolean => {
    readWindow3(bin, rows, cols, i, w);
    // Neighbours counter-clockwise from the east pixel; `second` turns the window by 180 deg.
    const e = [w[5]!, w[2]!, w[1]!, w[0]!, w[3]!, w[6]!, w[7]!, w[8]!];
    const x = second ? [...e.slice(4), ...e.slice(0, 4)] : e;
    let crossings = 0;
    let n1 = 0;
    let n2 = 0;
    for (let k = 0; k < 4; k++) {
      const next = x[(2 * k + 2) % 8]!;
      if (x[2 * k] === 0 && (x[2 * k + 1] === 1 || next === 1)) crossings++;
      n1 += x[(2 * k + 7) % 8]! | x[2 * k]!;
      n2 += x[2 * k]! | x[2 * k + 1]!;
    }
    const m = Math.min(n1, n2);
    // Guo-Hall conditions G1, G2 and G3 (G3' on the turned window).
    return crossings === 1 && m >= 2 && m <= 3 && ((x[1]! | x[2]! | (1 - x[7]!)) & x[0]!) === 0;
  };
  for (let it = 0; it < steps; it++) {
    let changed = false;
    for (const second of [false, true]) {
      const doomed: number[] = [];
      for (let i = 0; i < bin.length; i++) if (bin[i] === 1 && deletable(i, second)) doomed.push(i);
      for (const i of doomed) bin[i] = 0;
      changed ||= doomed.length > 0;
    }
    if (!changed) break;
  }
  return flatTo2D(Array.from(bin), rows, cols);
}

/**
 * Removes the outermost branches of thin objects (Wolfram `Pruning`).
 *
 * A branch runs from an end point to the next branch point; the branch point stays. A line
 * without a branch point is not a branch and stays.
 *
 * @param image - Binary skeleton (nonzero is foreground)
 * @param n - Only branches of at most `n` pixels are removed (default: every branch)
 * @returns Binary image (`0`/`1`)
 */
export function pruning(image: Image2D, n: number = Infinity): Image2D {
  const fn = 'pruning';
  const { rows, cols, bin } = binaryInput(fn, image);
  const longest = morphIterations(fn, n, Infinity);
  const w = new Array<number>(9).fill(0);
  const doomed: number[] = [];
  for (let start = 0; start < bin.length; start++) {
    if (bin[start] === 0) continue;
    readWindow3(bin, rows, cols, start, w);
    // The end of a line sees one run of at most three pixels.
    if (crossingNumber(w) !== 1 || w.reduce((a, b) => a + b, 0) > 4) continue;
    const path = [start];
    const seen = new Set(path);
    let i = start;
    let reached = false;
    for (;;) {
      readWindow3(bin, rows, cols, i, w);
      const near: number[] = [];
      // Edge neighbours first, so that the walk follows a staircase pixel by pixel.
      for (const k of [1, 3, 5, 7, 0, 2, 6, 8]) {
        const j = i + (Math.floor(k / 3) - 1) * cols + (k % 3) - 1;
        if (w[k] === 1 && !seen.has(j)) near.push(j);
      }
      if (near.length === 0) break;
      i = near[0]!;
      seen.add(i);
      readWindow3(bin, rows, cols, i, w);
      if (crossingNumber(w) >= 3) {
        reached = true;
        break;
      }
      path.push(i);
    }
    if (reached && path.length <= longest) doomed.push(...path);
  }
  for (const i of doomed) bin[i] = 0;
  return flatTo2D(Array.from(bin), rows, cols);
}

/**
 * Distance-weighted skeleton (Wolfram `SkeletonTransform`): the Euclidean distance transform
 * on the medial axis and 0 elsewhere.
 *
 * The medial axis is the set of foreground pixels whose maximal disk is not inside the
 * maximal disk of another pixel, so {@link inverseDistanceTransform} rebuilds the foreground
 * exactly. Like every medial axis of this kind it is not always connected; {@link thinning}
 * keeps the connectivity instead. The image must hold a background pixel.
 *
 * @param image - Binary image (nonzero is foreground)
 * @returns Image of skeleton distances
 */
export function skeletonTransform(image: Image2D): Image2D {
  const fn = 'skeletonTransform';
  const { rows, cols, bin } = binaryInput(fn, image);
  if (bin.length === 0) return flatTo2D([], rows, cols);
  if (bin.every((v) => v === 1)) {
    throw new RangeError(`${fn}: image must hold at least one background pixel`);
  }
  const dt = assert2DImage(
    fn,
    distanceTransform(flatTo2D(Array.from(bin), rows, cols), 'euclidean')
  ).data;
  let top = 0;
  for (const v of dt) top = Math.max(top, v);
  const out = new Float64Array(dt.length);
  for (let i = 0; i < dt.length; i++) {
    const d = dt[i]!;
    if (d === 0) continue;
    const r = Math.floor(i / cols);
    const c = i - r * cols;
    const reach = Math.floor(top - d);
    let covered = false;
    for (let rr = Math.max(0, r - reach); rr <= Math.min(rows - 1, r + reach) && !covered; rr++) {
      for (let cc = Math.max(0, c - reach); cc <= Math.min(cols - 1, c + reach); cc++) {
        const q = rr * cols + cc;
        // Disk of i inside the disk of q. The margin absorbs the rounding of equal radii.
        if (q !== i && Math.hypot(rr - r, cc - c) + d <= dt[q]! * (1 + 1e-14)) {
          covered = true;
          break;
        }
      }
    }
    if (!covered) out[i] = d;
  }
  return flatTo2D(out, rows, cols);
}

/**
 * Rebuilds a binary image from distances (Wolfram `InverseDistanceTransform`): a pixel is
 * foreground when it lies strictly inside the disk of radius `d(q)` around some pixel `q`.
 *
 * It inverts the Euclidean `distanceTransform` and {@link skeletonTransform}.
 *
 * @param distances - Image of non-negative distances
 * @returns Binary image (`0`/`1`)
 */
export function inverseDistanceTransform(distances: Image2D): Image2D {
  const fn = 'inverseDistanceTransform';
  const { rows, cols, data } = assert2DImage(fn, distances, true);
  const out = new Float64Array(data.length);
  for (let i = 0; i < data.length; i++) {
    const d = data[i]!;
    if (!(d >= 0)) throw new RangeError(`${fn}: distances must be non-negative`);
    if (d === 0) continue;
    const r = Math.floor(i / cols);
    const c = i - r * cols;
    // Squared distances are integers, so a distance sqrt(k) must not admit k itself.
    const d2 = Math.abs(d * d - Math.round(d * d)) < 1e-9 * d * d ? Math.round(d * d) : d * d;
    const reach = Math.min(Math.ceil(d), Math.max(rows, cols));
    for (let rr = Math.max(0, r - reach); rr <= Math.min(rows - 1, r + reach); rr++) {
      for (let cc = Math.max(0, c - reach); cc <= Math.min(cols - 1, c + reach); cc++) {
        if ((rr - r) ** 2 + (cc - c) ** 2 < d2) out[rr * cols + cc] = 1;
      }
    }
  }
  return flatTo2D(out, rows, cols);
}

function componentProperties(
  label: number,
  region: readonly number[],
  data: Float64Array,
  rows: number,
  cols: number
): ComponentProperties {
  const count = region.length;
  const box = boxOf(region, cols);
  let sr = 0;
  let sc = 0;
  let perimeterLength = 0;
  const outline: [number, number][] = [];
  for (const i of region) {
    const r = Math.floor(i / cols);
    const c = i - r * cols;
    sr += r;
    sc += c;
    let edges = 0;
    if (r === 0 || data[i - cols] !== label) edges++;
    if (r === rows - 1 || data[i + cols] !== label) edges++;
    if (c === 0 || data[i - 1] !== label) edges++;
    if (c === cols - 1 || data[i + 1] !== label) edges++;
    perimeterLength += edges;
    if (edges > 0) outline.push([r, c]);
  }
  let far = 0;
  outline.forEach((p, a) => {
    for (let b = a + 1; b < outline.length; b++) {
      far = Math.max(far, (p[0] - outline[b]![0]) ** 2 + (p[1] - outline[b]![1]) ** 2);
    }
  });
  return {
    label,
    count,
    centroid: [sr / count, sc / count],
    boundingBox: box,
    filledFraction: count / ((box[1][0] - box[0][0] + 1) * (box[1][1] - box[0][1] + 1)),
    perimeterLength,
    equivalentDiskRadius: Math.sqrt(count / Math.PI),
    maxPixelDistance: Math.sqrt(far),
  };
}

/**
 * Keeps the components of a label matrix that satisfy a criterion (Wolfram
 * `SelectComponents`).
 *
 * - `selectComponents(labels, (p) => p.count > 50)` keeps the components with a true criterion.
 * - `selectComponents(labels, 'count', 2)` keeps the 2 components with the largest value;
 *   a negative number keeps the smallest ones.
 *
 * @param labels - Label matrix, for example of {@link morphologicalComponents} (0 is background)
 * @param criterion - Predicate on {@link ComponentProperties}, or a property name to rank by
 * @param n - Number of components to keep for a property name (default 1)
 * @returns Label matrix with the other components set to 0
 */
export function selectComponents(
  labels: Image2D,
  criterion: ((properties: ComponentProperties) => boolean) | ComponentRankKey,
  n: number = 1
): Image2D {
  const fn = 'selectComponents';
  const { rows, cols, data } = assert2DImage(fn, labels, true);
  const groups = new Map<number, number[]>();
  data.forEach((v, i) => {
    if (!isForeground(v)) return;
    const g = groups.get(v);
    if (g) g.push(i);
    else groups.set(v, [i]);
  });
  const all = [...groups.keys()]
    .sort((a, b) => a - b)
    .map((label) => componentProperties(label, groups.get(label)!, data, rows, cols));
  let kept: ComponentProperties[];
  if (typeof criterion === 'function') {
    kept = all.filter((p) => criterion(p) === true);
  } else {
    const count = assertImageFiniteNumber(fn, 'n', n);
    if (!Number.isInteger(count)) throw new RangeError(`${fn}: n must be an integer`);
    const key = criterion;
    if (all.length > 0 && typeof all[0]![key] !== 'number') {
      throw new TypeError(`${fn}: cannot rank by "${String(key)}"`);
    }
    const sign = count < 0 ? 1 : -1;
    kept = [...all].sort((a, b) => sign * (a[key] - b[key])).slice(0, Math.abs(count));
  }
  const names = new Set(kept.map((p) => p.label));
  return flatTo2D(
    data.map((v) => (names.has(v) ? v : 0)),
    rows,
    cols
  );
}
