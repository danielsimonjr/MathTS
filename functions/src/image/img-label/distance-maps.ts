/**
 * Distance transforms of binary arrays: `distanceTransformEdt`, `distanceTransformBf` and
 * `distanceTransformCdt` (`scipy.ndimage`).
 *
 * The Wolfram function `distanceTransform` lives in the geometry domain; these three add
 * sampling, feature indices and the SciPy tie rules.
 *
 * @packageDocumentation
 */

import {
  type FlatND,
  type NDImage,
  flattenND,
  normalizeAxisParam,
  unflattenND,
} from '../img-core/types.js';
import { kernelFrom, padForKernel, withDataOf, toBinary } from '../img-morph/neighborhood.js';
import { generateBinaryStructure } from '../img-morph/structuring.js';

/** Result of a distance transform with `returnIndices: true`. */
export interface DistanceTransformResult {
  /** Distance of every element to the closest zero element. */
  distances: NDImage;
  /** One array per axis: the index of that closest zero element (`-1` when there is none). */
  indices: NDImage[];
}

/** Options for {@link distanceTransformEdt}. */
export interface DistanceEdtOptions {
  /** Element spacing, a scalar or one value per axis. Default 1. */
  sampling?: number | readonly number[];
  /** Also return the indices of the closest zero elements. Default `false`. */
  returnIndices?: boolean;
}

/** Metric names of {@link distanceTransformBf}. */
export type DistanceBfMetric = 'euclidean' | 'taxicab' | 'cityblock' | 'manhattan' | 'chessboard';

/** Options for {@link distanceTransformBf}. */
export interface DistanceBfOptions extends DistanceEdtOptions {
  /** Metric. Default `'euclidean'`. `sampling` applies to this metric only, as in SciPy. */
  metric?: DistanceBfMetric;
}

/** Options for {@link distanceTransformCdt}. */
export interface DistanceCdtOptions {
  /**
   * `'chessboard'` (default), `'taxicab'` (also `'cityblock'`, `'manhattan'`), or a
   * `3 x 3 x ...` structure whose members are the neighbours at distance 1.
   */
  metric?: 'chessboard' | 'taxicab' | 'cityblock' | 'manhattan' | NDImage;
  /** Also return the indices of the closest zero elements. Default `false`. */
  returnIndices?: boolean;
}

/** The flat index of the closest zero element for every element, or `-1`. */
type FeatureMap = Int32Array;

function readSampling(
  fn: string,
  sampling: number | readonly number[] | undefined,
  ndim: number
): number[] {
  const s = normalizeAxisParam(fn, 'sampling', sampling ?? 1, ndim);
  if (s.some((v) => !Number.isFinite(v) || v <= 0)) {
    throw new RangeError(`${fn}: sampling must be positive and finite`);
  }
  return s;
}

/**
 * Exact Euclidean feature transform (Maurer, Qi and Raghavan, IEEE Trans. PAMI 25, 2003): one
 * pass of 1-D Voronoi diagrams per axis, axis 0 first. The order and the comparisons decide
 * which of several equally close elements is reported; they follow SciPy.
 */
export function euclideanFeatureMap(img: FlatND, sampling: readonly number[]): FeatureMap {
  const { shape, strides, data } = img;
  const ndim = shape.length;
  const map = Int32Array.from(data, (v, i) => (v === 0 ? i : -1));
  const coordOf = (flat: number, d: number): number => Math.floor(flat / strides[d]) % shape[d];

  for (let axis = 0; axis < ndim; axis++) {
    const n = shape[axis];
    const stride = strides[axis];
    const step = sampling[axis];
    const site = new Int32Array(n);
    const sites = new Int32Array(n); // feature of each kept site
    const at = new Float64Array(n); // its coordinate on this axis
    const off = new Float64Array(n); // its squared distance in the other axes
    for (let base = 0; base < data.length; base++) {
      if (Math.floor(base / stride) % n !== 0) continue;
      let count = 0;
      for (let i = 0; i < n; i++) {
        const f = map[base + i * stride];
        if (f < 0) continue;
        let w = 0;
        for (let d = 0; d < ndim; d++) {
          if (d === axis) continue;
          const t = (coordOf(f, d) - coordOf(base, d)) * sampling[d];
          w += t * t;
        }
        const x = coordOf(f, axis);
        while (count >= 2) {
          const a = (at[count - 1] - at[count - 2]) * step;
          const b = (x - at[count - 1]) * step;
          const c = a + b;
          if (c * off[count - 1] - b * off[count - 2] - a * w - a * b * c <= 0) break;
          count--;
        }
        sites[count] = f;
        at[count] = x;
        off[count] = w;
        count++;
      }
      if (count === 0) continue;
      const distance = (k: number, i: number): number => {
        const t = (at[k] - i) * step;
        return t * t + off[k];
      };
      let k = 0;
      for (let i = 0; i < n; i++) {
        while (k < count - 1 && distance(k, i) > distance(k + 1, i)) k++;
        site[i] = sites[k];
      }
      for (let i = 0; i < n; i++) map[base + i * stride] = site[i];
    }
  }
  return map;
}

/** Euclidean distance of every element to the element that the feature map names. */
export function euclideanFromFeatures(
  img: FlatND,
  map: FeatureMap,
  sampling: readonly number[]
): Float64Array {
  const { shape, strides } = img;
  return Float64Array.from(map, (f, i) => {
    if (f < 0) return Infinity;
    let sum = 0;
    for (let d = 0; d < shape.length; d++) {
      const t =
        ((Math.floor(f / strides[d]) % shape[d]) - (Math.floor(i / strides[d]) % shape[d])) *
        sampling[d];
      sum += t * t;
    }
    return Math.sqrt(sum);
  });
}

function indicesOf(img: FlatND, map: FeatureMap): NDImage[] {
  return img.shape.map((n, d) =>
    unflattenND(
      Float64Array.from(map, (f) => (f < 0 ? -1 : Math.floor(f / img.strides[d]) % n)),
      img.shape
    )
  );
}

function packResult(
  img: FlatND,
  distances: Float64Array,
  map: FeatureMap,
  returnIndices: boolean | undefined
): NDImage | DistanceTransformResult {
  const d = unflattenND(distances, img.shape);
  return returnIndices === true ? { distances: d, indices: indicesOf(img, map) } : d;
}

/**
 * Exact Euclidean distance transform (`scipy.ndimage.distance_transform_edt`): the distance of
 * every non-zero element to the closest zero element, in linear time.
 *
 * An array without a zero element gives `Infinity` and the indices `-1`. SciPy returns
 * arbitrary finite distances there.
 *
 * @param input - N-D array; non-zero elements are foreground
 * @param options - Sampling and index output
 * @returns Distances, or distances and indices with `returnIndices: true`
 *
 * @example
 * distanceTransformEdt([0, 1, 1, 1, 0]) // [0, 1, 2, 1, 0]
 */
export function distanceTransformEdt(
  input: NDImage,
  options?: DistanceEdtOptions & { returnIndices?: false }
): NDImage;
export function distanceTransformEdt(
  input: NDImage,
  options: DistanceEdtOptions & { returnIndices: true }
): DistanceTransformResult;
export function distanceTransformEdt(
  input: NDImage,
  options: DistanceEdtOptions = {}
): NDImage | DistanceTransformResult {
  const fn = 'distanceTransformEdt';
  const img = flattenND(fn, input);
  const sampling = readSampling(fn, options.sampling, img.shape.length);
  const map = euclideanFeatureMap(img, sampling);
  return packResult(img, euclideanFromFeatures(img, map, sampling), map, options.returnIndices);
}

/**
 * Distance transform by exhaustive search (`scipy.ndimage.distance_transform_bf`). The cost is
 * the number of foreground elements times the length of the boundary; use
 * {@link distanceTransformEdt} or {@link distanceTransformCdt} for large arrays.
 *
 * Of several equally close elements the last one in row-major order is reported. An array
 * without a zero element gives `Infinity` (SciPy: the largest number of the output type).
 *
 * @param input - N-D array; non-zero elements are foreground
 * @param options - Metric, sampling and index output
 * @returns Distances, or distances and indices with `returnIndices: true`
 *
 * @example
 * distanceTransformBf([[0, 0], [0, 1]], { metric: 'taxicab' }) // [[0, 0], [0, 1]]
 */
export function distanceTransformBf(
  input: NDImage,
  options?: DistanceBfOptions & { returnIndices?: false }
): NDImage;
export function distanceTransformBf(
  input: NDImage,
  options: DistanceBfOptions & { returnIndices: true }
): DistanceTransformResult;
export function distanceTransformBf(
  input: NDImage,
  options: DistanceBfOptions = {}
): NDImage | DistanceTransformResult {
  const fn = 'distanceTransformBf';
  const img = toBinary(flattenND(fn, input));
  const ndim = img.shape.length;
  const metric = options.metric ?? 'euclidean';
  if (!['euclidean', 'taxicab', 'cityblock', 'manhattan', 'chessboard'].includes(metric)) {
    throw new TypeError(`${fn}: unsupported metric "${String(metric)}"`);
  }
  const sampling = readSampling(fn, options.sampling, ndim);
  if (metric !== 'euclidean') sampling.fill(1);

  // Only zero elements that touch the foreground can be the closest ones.
  const box = flattenND(fn, generateBinaryStructure(ndim, ndim));
  const w = padForKernel(img, kernelFrom(box, new Array<number>(ndim).fill(1)), 'constant', 0);
  const border: number[] = [];
  for (let i = img.data.length - 1; i >= 0; i--) {
    if (img.data[i] === 0 && w.deltas.some((d) => w.data[w.positions[i] + d] !== 0)) {
      border.push(i);
    }
  }
  const coord = img.shape.map((n, d) =>
    Int32Array.from(img.data, (_, i) => Math.floor(i / img.strides[d]) % n)
  );
  const map = new Int32Array(img.data.length);
  const dist = img.data.map((v, i) => {
    map[i] = v === 0 ? i : -1;
    if (v === 0) return 0;
    let best = Infinity;
    for (const b of border) {
      let sum = 0;
      for (let d = 0; d < ndim; d++) {
        const t = Math.abs(coord[d][i] - coord[d][b]) * sampling[d];
        if (metric === 'euclidean') sum += t * t;
        else if (metric === 'chessboard') sum = Math.max(sum, t);
        else sum += t;
      }
      if (sum < best) {
        best = sum;
        map[i] = b;
      }
    }
    return metric === 'euclidean' ? Math.sqrt(best) : best;
  });
  return packResult(img, dist, map, options.returnIndices);
}

/**
 * Chamfer distance transform (`scipy.ndimage.distance_transform_cdt`): the number of steps to
 * the closest zero element, computed in two passes. An array without a zero element gives `-1`,
 * as in SciPy.
 *
 * @param input - N-D array; non-zero elements are foreground
 * @param options - Metric and index output
 * @returns Integer distances, or distances and indices with `returnIndices: true`
 *
 * @example
 * distanceTransformCdt([0, 1, 1, 1, 0]) // [0, 1, 2, 1, 0]
 */
export function distanceTransformCdt(
  input: NDImage,
  options?: DistanceCdtOptions & { returnIndices?: false }
): NDImage;
export function distanceTransformCdt(
  input: NDImage,
  options: DistanceCdtOptions & { returnIndices: true }
): DistanceTransformResult;
export function distanceTransformCdt(
  input: NDImage,
  options: DistanceCdtOptions = {}
): NDImage | DistanceTransformResult {
  const fn = 'distanceTransformCdt';
  const img = toBinary(flattenND(fn, input));
  const ndim = img.shape.length;
  const metric = options.metric ?? 'chessboard';
  let structure: FlatND;
  if (metric === 'chessboard') {
    structure = flattenND(fn, generateBinaryStructure(ndim, ndim));
  } else if (metric === 'taxicab' || metric === 'cityblock' || metric === 'manhattan') {
    structure = flattenND(fn, generateBinaryStructure(ndim, 1));
  } else if (Array.isArray(metric)) {
    structure = flattenND(fn, metric);
    if (structure.shape.length !== ndim || structure.shape.some((s) => s !== 3)) {
      throw new RangeError(`${fn}: the metric structure must be 3 x 3 x ... with ${ndim} axes`);
    }
  } else {
    throw new TypeError(`${fn}: unsupported metric "${String(metric)}"`);
  }
  // The structure elements before the centre reach the elements that a pass has visited.
  const half = structure.data.map((v, i) => (i < (structure.data.length - 1) / 2 ? v : 0));
  const kernel = kernelFrom(withDataOf(structure, half), new Array<number>(ndim).fill(1));
  const w = padForKernel(
    withDataOf(
      img,
      img.data.map((v) => (v === 0 ? 0 : -1))
    ),
    kernel,
    'constant',
    -1
  );
  // The second pass is the first one on the reversed array: it needs the mirrored margin.
  const mirrored = padForKernel(
    withDataOf(img, img.data),
    { ...kernel, offsets: kernel.offsets.map((o) => -o) },
    'constant',
    -1
  );
  const n = img.data.length;
  let dist = Float64Array.from(img.data, (v) => (v === 0 ? 0 : -1));
  let map = Int32Array.from({ length: n }, (_, i) => i);
  for (const [win, order] of [
    [w, 1],
    [mirrored, -1],
  ] as const) {
    const { data, positions, deltas } = win;
    const from = new Int32Array(data.length).fill(-1);
    positions.forEach((p, i) => {
      data[p] = dist[i];
      from[p] = map[i];
    });
    for (let s = 0; s < n; s++) {
      const p = positions[order === 1 ? s : n - 1 - s];
      if (data[p] === 0) continue;
      let best = data[p];
      let source = p;
      for (const d of deltas) {
        const t = data[p + d];
        if (t >= 0 && (best < 0 || t + 1 < best)) {
          best = t + 1;
          source = p + d;
        }
      }
      data[p] = best;
      from[p] = from[source];
    }
    dist = Float64Array.from(positions, (p) => data[p]);
    map = Int32Array.from(positions, (p) => from[p]);
  }
  return packResult(
    img,
    dist,
    map.map((f, i) => (dist[i] < 0 ? -1 : f)),
    options.returnIndices
  );
}
