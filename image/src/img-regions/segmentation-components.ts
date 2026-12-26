/**
 * Wolfram Language segmentation: `ImageSegmentationComponents`, `ImageForestingComponents`,
 * `ImageSegmentationFilter` and `ImageMesh`.
 *
 * @packageDocumentation
 */

import {
  type Image2D,
  assert2DImage,
  assertImageFiniteNumber,
  assertImagePositiveInt,
  flatTo2D,
} from '../img-core/types.js';
import { gaussianFilter } from '../img-spatial/gaussian.js';
import {
  type Raster,
  type RasterImage,
  mapPlanes,
  readRaster,
  writeRasterAs,
} from '../img-objects/raster.js';
import { isForeground, labelRegions } from './region-core.js';
import { binaryMask } from './wolfram-morphology.js';

/** Options for {@link imageSegmentationComponents}. */
export interface ImageSegmentationOptions {
  /** Preference for large segments; segments are at least this different (default 1). */
  scale?: number;
  /** Standard deviation of the Gaussian smoothing before the segmentation (default 0.8). */
  sigma?: number;
  /** Smallest segment size in pixels; smaller ones are merged (default 20). */
  minSize?: number;
}

/** Options for {@link imageMesh}. */
export interface ImageMeshOptions {
  /** Foreground is `value > threshold` (default: every nonzero value). */
  threshold?: number;
  /**
   * `'exact'` (default): the outline of the pixel squares; `'marchingSquares'`: the contour
   * halfway between foreground and background pixel centres.
   */
  method?: 'exact' | 'marchingSquares';
}

/** Polygonal boundary of the foreground, as returned by {@link imageMesh}. */
export interface ImageMeshResult {
  /**
   * Closed loops of `[row, column]` vertices without the repeated first vertex. Outer loops
   * have a positive signed area `sum(row_i col_{i+1} - row_{i+1} col_i) / 2`, holes a
   * negative one.
   */
  boundaries: [number, number][][];
  /** Area of the region: outer loops minus holes. */
  area: number;
  /** Total length of all loops. */
  perimeter: number;
}

/** Union-find with path halving. */
class DisjointSets {
  readonly parent: Int32Array;
  readonly size: Float64Array;

  constructor(n: number) {
    this.parent = Int32Array.from({ length: n }, (_, i) => i);
    this.size = new Float64Array(n).fill(1);
  }

  find(i: number): number {
    const p = this.parent;
    let k = i;
    while (p[k] !== k) {
      p[k] = p[p[k]!]!;
      k = p[k]!;
    }
    return k;
  }

  /** Joins two roots; the smaller index stays the root. */
  join(a: number, b: number): number {
    const root = Math.min(a, b);
    const child = Math.max(a, b);
    this.parent[child] = root;
    this.size[root] = this.size[root]! + this.size[child]!;
    return root;
  }
}

/** The four forward edges (right, down-left, down, down-right) with their colour distance. */
function gridEdges(r: Raster): { from: Int32Array; to: Int32Array; cost: Float64Array } {
  const from: number[] = [];
  const to: number[] = [];
  const cost: number[] = [];
  for (let y = 0; y < r.rows; y++) {
    for (let x = 0; x < r.cols; x++) {
      const i = y * r.cols + x;
      for (const [dy, dx] of [
        [0, 1],
        [1, -1],
        [1, 0],
        [1, 1],
      ] as const) {
        if (y + dy >= r.rows || x + dx < 0 || x + dx >= r.cols) continue;
        const j = i + dy * r.cols + dx;
        let s = 0;
        for (let k = 0; k < r.channels; k++) {
          s += (r.data[i * r.channels + k]! - r.data[j * r.channels + k]!) ** 2;
        }
        from.push(i);
        to.push(j);
        cost.push(Math.sqrt(s));
      }
    }
  }
  return { from: Int32Array.from(from), to: Int32Array.from(to), cost: Float64Array.from(cost) };
}

/** Numbers the values of `key` as 1..n in raster order. */
function relabel(r: { rows: number; cols: number }, key: (i: number) => number): Image2D {
  const names = new Map<number, number>();
  const out = Array.from({ length: r.rows * r.cols }, (_, i) => {
    const k = key(i);
    let v = names.get(k);
    if (v === undefined) names.set(k, (v = names.size + 1));
    return v;
  });
  return flatTo2D(out, r.rows, r.cols);
}

/**
 * Segments an image into uniform regions (Wolfram `ImageSegmentationComponents`).
 *
 * It uses the graph-based method of Felzenszwalb and Huttenlocher (2004), as
 * `skimage.segmentation.felzenszwalb` does: neighbouring regions stay separate when their
 * difference exceeds the variation inside both plus `scale / (255 * size)`. For a
 * segmentation from markers use {@link imageForestingComponents}.
 *
 * @param image - Gray or colour image with finite values
 * @param options - `{ scale = 1, sigma = 0.8, minSize = 20 }`
 * @returns Label matrix with labels `1..n` in raster order
 */
export function imageSegmentationComponents(
  image: RasterImage,
  options: ImageSegmentationOptions = {}
): Image2D {
  const fn = 'imageSegmentationComponents';
  const scale = assertImageFiniteNumber(fn, 'scale', options.scale ?? 1) / 255;
  const sigma = assertImageFiniteNumber(fn, 'sigma', options.sigma ?? 0.8);
  const minSize = assertImagePositiveInt(fn, 'minSize', options.minSize ?? 20);
  if (scale < 0 || sigma < 0) throw new RangeError(`${fn}: scale and sigma must not be negative`);
  if (readRaster(fn, image).data.some((v) => !Number.isFinite(v))) {
    throw new RangeError(`${fn}: image must be finite`);
  }
  const r = readRaster(
    fn,
    mapPlanes(fn, image, (p) => gaussianFilter(p, sigma) as Image2D)
  );
  const { from, to, cost } = gridEdges(r);
  const order = Array.from(cost, (_, e) => e).sort((a, b) => cost[a]! - cost[b]!);
  const sets = new DisjointSets(r.rows * r.cols);
  const inner = new Float64Array(r.rows * r.cols);
  for (const e of order) {
    const a = sets.find(from[e]!);
    const b = sets.find(to[e]!);
    if (a === b) continue;
    const limit = Math.min(inner[a]! + scale / sets.size[a]!, inner[b]! + scale / sets.size[b]!);
    if (cost[e]! < limit) inner[sets.join(a, b)] = cost[e]!;
  }
  for (const e of order) {
    const a = sets.find(from[e]!);
    const b = sets.find(to[e]!);
    if (a !== b && Math.min(sets.size[a]!, sets.size[b]!) < minSize) sets.join(a, b);
  }
  return relabel(r, (i) => sets.find(i));
}

/**
 * Segments an image by a minimax path forest (Wolfram `ImageForestingComponents`).
 *
 * Every pixel gets the label of the marker that it reaches with the smallest barrier: the
 * barrier of a path is its largest colour step between two 8-connected pixels. This is the
 * image foresting transform with the watershed cost, and it equals a cut of the minimum
 * spanning forest. Without markers the flat regional minima of the local contrast (largest
 * step to a neighbour) are the markers.
 *
 * @param image - Gray or colour image with finite values
 * @param markers - Label matrix: positive labels are seeds and 0 is unlabelled
 * @returns Label matrix; every pixel has the label of a marker (or `1..n` without markers)
 */
export function imageForestingComponents(image: RasterImage, markers?: Image2D): Image2D {
  const fn = 'imageForestingComponents';
  const r = readRaster(fn, image);
  if (r.data.some((v) => !Number.isFinite(v))) throw new RangeError(`${fn}: image must be finite`);
  const n = r.rows * r.cols;
  const { from, to, cost } = gridEdges(r);
  let seeds: Float64Array;
  if (markers !== undefined) {
    const m = assert2DImage(fn, markers);
    if (m.rows !== r.rows || m.cols !== r.cols) {
      throw new RangeError(`${fn}: markers must have the image height and width`);
    }
    if (m.data.some((v) => !Number.isInteger(v) || v < 0)) {
      throw new RangeError(`${fn}: markers must be non-negative integers`);
    }
    if (m.data.every((v) => v === 0)) throw new RangeError(`${fn}: at least one marker is needed`);
    seeds = m.data;
  } else {
    const contrast = new Float64Array(n);
    cost.forEach((c, e) => {
      for (const p of [from[e]!, to[e]!]) contrast[p] = Math.max(contrast[p]!, c);
    });
    const { labels, regions } = labelRegions(
      new Uint8Array(n).fill(1),
      [r.rows, r.cols],
      2,
      (i, j) => contrast[i] === contrast[j]
    );
    const minimal = new Uint8Array(regions.length + 1).fill(1);
    cost.forEach((_, e) => {
      const d = contrast[from[e]!]! - contrast[to[e]!]!;
      if (d !== 0) minimal[labels[d > 0 ? from[e]! : to[e]!]!] = 0;
    });
    let count = 0;
    const name = Array.from(minimal, (v, k) => (k > 0 && v === 1 ? ++count : 0));
    seeds = Float64Array.from(labels, (l) => name[l]!);
  }
  // Kruskal order: a cheap edge joins an unlabelled tree to a labelled one, and never two
  // labelled ones.
  const sets = new DisjointSets(n);
  const label = Float64Array.from(seeds);
  const order = Array.from(cost, (_, e) => e).sort((a, b) => cost[a]! - cost[b]!);
  for (const e of order) {
    const a = sets.find(from[e]!);
    const b = sets.find(to[e]!);
    if (a === b || (label[a] !== 0 && label[b] !== 0 && label[a] !== label[b])) continue;
    const name = label[a] !== 0 ? label[a]! : label[b]!;
    label[sets.join(a, b)] = name;
  }
  return flatTo2D(
    Array.from({ length: n }, (_, i) => label[sets.find(i)]!),
    r.rows,
    r.cols
  );
}

/**
 * Keeps only the segments that a marker touches (Wolfram `ImageSegmentationFilter`, with a
 * marker as the prompt).
 *
 * The segments come from `labels`, or from {@link imageSegmentationComponents}. The trained
 * segmentation network of the Wolfram function, with text prompts, is not available here.
 *
 * @param image - Gray or colour image
 * @param marker - Image of the same height and width, nonzero on the wanted segments
 * @param options - Segmentation options, `labels` (a label matrix), and `background`, the
 *   value of the removed pixels (default 0)
 * @returns Image with the other segments set to `background`
 */
export function imageSegmentationFilter<T extends RasterImage>(
  image: T,
  marker: Image2D,
  options: ImageSegmentationOptions & { labels?: Image2D; background?: number } = {}
): T {
  const fn = 'imageSegmentationFilter';
  const r = readRaster(fn, image);
  const m = assert2DImage(fn, marker);
  const background = assertImageFiniteNumber(fn, 'background', options.background ?? 0);
  const labels = assert2DImage(fn, options.labels ?? imageSegmentationComponents(image, options));
  for (const x of [m, labels]) {
    if (x.rows !== r.rows || x.cols !== r.cols) {
      throw new RangeError(`${fn}: marker and labels must have the image height and width`);
    }
  }
  const keep = new Set(Array.from(labels.data).filter((_, i) => isForeground(m.data[i]!)));
  const data = r.data.map((v, i) =>
    keep.has(labels.data[Math.floor(i / r.channels)]!) ? v : background
  );
  return writeRasterAs(image, { ...r, data });
}

/**
 * Polygonal mesh boundary of the foreground (Wolfram `ImageMesh`).
 *
 * Pixel `[r, c]` is the unit square centred at `[r, c]`. The `'exact'` region is the union of
 * these squares, so its area is the number of foreground pixels. Foreground pixels that touch
 * only at a corner belong to different loops.
 *
 * @param image - Gray or binary image
 * @param options - `{ threshold, method = 'exact' }`
 * @returns Boundary loops, area and perimeter
 */
export function imageMesh(image: Image2D, options: ImageMeshOptions = {}): ImageMeshResult {
  const fn = 'imageMesh';
  const { rows, cols, data } = assert2DImage(fn, image, true);
  const bin = binaryMask(fn, data, options.threshold);
  const method = options.method ?? 'exact';
  if (method !== 'exact' && method !== 'marchingSquares') {
    throw new TypeError(`${fn}: unsupported method "${String(method)}"`);
  }
  const on = (r: number, c: number): boolean =>
    r >= 0 && r < rows && c >= 0 && c < cols && bin[r * cols + c] === 1;
  // Pixel edges with the foreground on one fixed side, from corner to corner. Corner [a, b]
  // is the point [a - 1/2, b - 1/2].
  const wide = cols + 1;
  const next = new Map<number, number[]>();
  const add = (p: number, q: number): void => {
    const list = next.get(p);
    if (list) list.push(q);
    else next.set(p, [q]);
  };
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      if (!on(r, c)) continue;
      const p = r * wide + c;
      if (!on(r, c - 1)) add(p, p + wide);
      if (!on(r + 1, c)) add(p + wide, p + wide + 1);
      if (!on(r, c + 1)) add(p + wide + 1, p + 1);
      if (!on(r - 1, c)) add(p + 1, p);
    }
  }
  const boundaries: [number, number][][] = [];
  let area = 0;
  let perimeter = 0;
  const step = (p: number, q: number): [number, number] => [
    Math.floor(q / wide) - Math.floor(p / wide),
    (q % wide) - (p % wide),
  ];
  for (const first of next.keys()) {
    while (next.get(first)!.length > 0) {
      const corners: number[] = [];
      let at = first;
      let last: [number, number] | undefined;
      do {
        corners.push(at);
        const out = next.get(at)!;
        // At a corner contact turn toward the current pixel, which separates the two pixels.
        let pick = 0;
        if (out.length > 1 && last) {
          pick = out.findIndex((q) => {
            const d = step(at, q);
            return last![0] * d[1] - last![1] * d[0] > 0;
          });
        }
        const q = out.splice(Math.max(0, pick), 1)[0]!;
        last = step(at, q);
        at = q;
      } while (at !== first);
      const point = (p: number): [number, number] => [Math.floor(p / wide) - 0.5, (p % wide) - 0.5];
      let loop: [number, number][];
      if (method === 'exact') {
        loop = corners
          .filter((p, i) => {
            const a = step(corners[(i + corners.length - 1) % corners.length]!, p);
            const b = step(p, corners[(i + 1) % corners.length]!);
            return a[0] !== b[0] || a[1] !== b[1];
          })
          .map(point);
      } else {
        // The contour passes through the midpoints of the crossed pixel edges.
        loop = corners.map((p, i) => {
          const a = point(p);
          const b = point(corners[(i + 1) % corners.length]!);
          return [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
        });
      }
      loop.forEach((p, i) => {
        const q = loop[(i + 1) % loop.length]!;
        area += (p[0] * q[1] - q[0] * p[1]) / 2;
        perimeter += Math.hypot(q[0] - p[0], q[1] - p[1]);
      });
      boundaries.push(loop);
    }
  }
  return { boundaries, area: area + 0, perimeter };
}
