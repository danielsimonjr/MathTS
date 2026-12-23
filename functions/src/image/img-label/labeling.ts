/**
 * Connected-component labelling and measurements per label (`scipy.ndimage`): `ndLabel`,
 * `findObjects`, `valueIndices`, `labeledComprehension`, `sumLabels`.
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
  kernelFrom,
  padForKernel,
  withDataOf,
  toBinary,
} from '../img-morph/neighborhood.js';
import { generateBinaryStructure } from '../img-morph/structuring.js';

/** Result of {@link ndLabel}. */
export interface LabelResult {
  /** Label of every element: 1 to `count`, 0 for the background. */
  labels: NDImage;
  /** Number of objects. */
  count: number;
}

/**
 * Labels the connected groups of non-zero elements of a flat binary array; the labels follow the
 * row-major order of the first element of each group.
 */
export function labelFlat(
  img: FlatND,
  kernel: NeighborKernel
): { labels: Int32Array; count: number } {
  const { data, positions, deltas } = padForKernel(img, kernel, 'constant', 0);
  const mark = new Int32Array(data.length);
  const stack: number[] = [];
  let count = 0;
  for (const start of positions) {
    if (data[start] === 0 || mark[start] !== 0) continue;
    mark[start] = ++count;
    stack.push(start);
    for (let p = stack.pop(); p !== undefined; p = stack.pop()) {
      for (const d of deltas) {
        if (data[p + d] !== 0 && mark[p + d] === 0) {
          mark[p + d] = count;
          stack.push(p + d);
        }
      }
    }
  }
  return { labels: Int32Array.from(positions, (p) => mark[p]), count };
}

/** Reads a `3 x 3 x ...` structure and returns its members as neighbours of the centre. */
export function neighborStructure(
  fn: string,
  structure: NDImage | undefined,
  ndim: number,
  symmetric: boolean
): NeighborKernel {
  const s = flattenND(fn, structure ?? generateBinaryStructure(ndim, 1));
  if (s.shape.length !== ndim) {
    throw new RangeError(`${fn}: structure and input must have equal rank`);
  }
  if (s.shape.some((n) => n !== 3)) {
    throw new RangeError(`${fn}: every side of the structure must be 3`);
  }
  const { data } = s;
  if (symmetric && data.some((v, i) => (v !== 0) !== (data[data.length - 1 - i] !== 0))) {
    throw new RangeError(`${fn}: the structure must be symmetric about its centre`);
  }
  const members = data.slice();
  members[(data.length - 1) / 2] = 0;
  return kernelFrom(withDataOf(s, members), new Array<number>(ndim).fill(1));
}

/**
 * Labels the connected objects of an array (`scipy.ndimage.label`).
 *
 * @param input - N-D array; non-zero elements are objects
 * @param structure - Symmetric `3 x 3 x ...` array of the neighbours that connect (default: the
 *   cross of connectivity 1)
 * @returns The labels, numbered in row-major order of the first element, and their number
 *
 * @example
 * ndLabel([1, 1, 0, 1]) // { labels: [1, 1, 0, 2], count: 2 }
 */
export function ndLabel(input: NDImage, structure?: NDImage): LabelResult {
  const fn = 'ndLabel';
  const img = toBinary(flattenND(fn, input));
  const kernel = neighborStructure(fn, structure, img.shape.length, true);
  const { labels, count } = labelFlat(img, kernel);
  return { labels: unflattenND(Float64Array.from(labels), img.shape), count };
}

/** Reads an array of integers. */
function readLabels(fn: string, labels: NDImage, name = 'labels'): FlatND {
  const l = flattenND(fn, labels);
  if (l.data.some((v) => !Number.isInteger(v))) {
    throw new RangeError(`${fn}: ${name} must be integers`);
  }
  return l;
}

/**
 * Finds the bounding box of every label (`scipy.ndimage.find_objects`).
 *
 * @param labels - N-D array of integer labels; values below 1 are ignored
 * @param maxLabel - Largest label to look for (default 0: the maximum of `labels`)
 * @returns For label `i + 1` the entry `i` holds one half-open range `[start, stop]` per axis, or
 *   `null` when the label is absent
 *
 * @example
 * findObjects([0, 1, 1, 0, 3]) // [[[1, 3]], null, [[4, 5]]]
 */
export function findObjects(labels: NDImage, maxLabel: number = 0): ([number, number][] | null)[] {
  const fn = 'findObjects';
  const l = readLabels(fn, labels);
  if (typeof maxLabel !== 'number') throw new TypeError(`${fn}: maxLabel must be an integer`);
  if (!Number.isInteger(maxLabel)) throw new RangeError(`${fn}: maxLabel must be an integer`);
  const n = maxLabel >= 1 ? maxLabel : l.data.reduce((a, b) => Math.max(a, b), 0);
  const boxes = new Array<[number, number][] | null>(n).fill(null);
  l.data.forEach((v, i) => {
    if (v < 1 || v > n) return;
    const at = l.shape.map((s, d) => Math.floor(i / l.strides[d]) % s);
    const box = boxes[v - 1];
    if (box === null) {
      boxes[v - 1] = at.map((c) => [c, c + 1]);
    } else {
      at.forEach((c, d) => {
        box[d] = [Math.min(box[d][0], c), Math.max(box[d][1], c + 1)];
      });
    }
  });
  return boxes;
}

/** Options for {@link valueIndices}. */
export interface ValueIndicesOptions {
  /** Value to leave out of the result. */
  ignoreValue?: number;
}

/**
 * Finds the indices of every distinct value (`scipy.ndimage.value_indices`).
 *
 * @param input - N-D array of integers
 * @param options - `{ ignoreValue }`
 * @returns Map from each value to one index array per axis, in row-major order of the elements
 *
 * @example
 * valueIndices([[1, 0], [0, 1]]).get(1) // [[0, 1], [0, 1]]
 */
export function valueIndices(
  input: NDImage,
  options: ValueIndicesOptions = {}
): Map<number, number[][]> {
  const l = readLabels('valueIndices', input, 'input');
  const out = new Map<number, number[][]>();
  l.data.forEach((v, i) => {
    if (v === options.ignoreValue) return;
    const key = v + 0; // -0 and 0 are one value
    let lists = out.get(key);
    if (!lists) {
      lists = l.shape.map(() => []);
      out.set(key, lists);
    }
    for (let d = 0; d < l.shape.length; d++) {
      lists[d].push(Math.floor(i / l.strides[d]) % l.shape[d]);
    }
  });
  return out;
}

/** Labels broadcast to the shape of the input: missing and unit axes repeat. */
function broadcastLabels(fn: string, labels: NDImage, img: FlatND): Float64Array {
  const l = flattenND(fn, labels);
  const lead = img.shape.length - l.shape.length;
  if (lead < 0 || l.shape.some((s, d) => s !== 1 && s !== img.shape[d + lead])) {
    throw new RangeError(`${fn}: labels must be broadcastable to the shape of the input`);
  }
  const strides = computeImgStrides(l.shape);
  return img.data.map((_, i) => {
    let at = 0;
    for (let d = 0; d < l.shape.length; d++) {
      const n = img.shape[d + lead];
      if (l.shape[d] !== 1) at += (Math.floor(i / img.strides[d + lead]) % n) * strides[d];
    }
    return l.data[at];
  });
}

/** Reads the `index` argument of the label measurements. */
function readIndex(fn: string, index: number | readonly number[]): readonly number[] {
  const list: readonly unknown[] = Array.isArray(index) ? index : [index];
  if (list.some((v) => typeof v !== 'number')) {
    throw new TypeError(`${fn}: index must be a number or an array of numbers`);
  }
  return list as readonly number[];
}

/**
 * Applies a function to the values of each label (`scipy.ndimage.labeled_comprehension`).
 *
 * - `labels` is `null`: the function takes the whole input, and `index` must be `null`.
 * - `index` is `null`: the function takes the elements with a label above 0.
 * - otherwise it runs once per entry of `index`; a label without elements gives `defaultValue`.
 *
 * @param input - N-D numeric array
 * @param labels - Labels, broadcastable to the shape of `input`, or `null`
 * @param index - Label, array of labels, or `null`
 * @param func - Function of the values (in row-major order) and, with `passPositions`, of their
 *   row-major positions
 * @param defaultValue - Result for a label without elements (default 0)
 * @param passPositions - Pass the positions as the second argument (default `false`)
 * @returns A number for a scalar or `null` index, otherwise one number per entry
 *
 * @example
 * labeledComprehension([1, 5, 2, 9], [1, 1, 2, 2], [1, 2, 3], (v) => Math.max(...v), -1)
 * // [5, 9, -1]
 */
export function labeledComprehension(
  input: NDImage,
  labels: NDImage | null,
  index: number | null,
  func: (values: number[], positions?: number[]) => number,
  defaultValue?: number,
  passPositions?: boolean
): number;
export function labeledComprehension(
  input: NDImage,
  labels: NDImage | null,
  index: readonly number[],
  func: (values: number[], positions?: number[]) => number,
  defaultValue?: number,
  passPositions?: boolean
): number[];
export function labeledComprehension(
  input: NDImage,
  labels: NDImage | null,
  index: number | readonly number[] | null,
  func: (values: number[], positions?: number[]) => number,
  defaultValue: number = 0,
  passPositions: boolean = false
): number | number[] {
  const fn = 'labeledComprehension';
  if (typeof func !== 'function') throw new TypeError(`${fn}: func must be a function`);
  const img = flattenND(fn, input);
  const call = (at: number[]): number => {
    const values = at.map((i) => img.data[i]);
    return passPositions ? func(values, at) : func(values);
  };
  if (labels === null) {
    if (index !== null) throw new RangeError(`${fn}: index without labels`);
    return call(Array.from(img.data, (_, i) => i));
  }
  const l = broadcastLabels(fn, labels, img);
  if (index === null) {
    return call(Array.from(l.keys()).filter((i) => l[i] > 0));
  }
  const wanted = readIndex(fn, index);
  const groups = new Map<number, number[]>(wanted.map((v) => [v, []]));
  l.forEach((v, i) => groups.get(v)?.push(i));
  const results = new Map<number, number>();
  for (const [v, at] of groups) results.set(v, at.length === 0 ? defaultValue : call(at));
  const out = wanted.map((v) => results.get(v) ?? defaultValue);
  return Array.isArray(index) ? out : out[0];
}

/**
 * Sums the values of each label (`scipy.ndimage.sum_labels`).
 *
 * @param input - N-D numeric array
 * @param labels - Labels, broadcastable to the shape of `input`; without it the whole input is
 *   summed
 * @param index - Label or array of labels; without it every element with a label above 0 counts
 * @returns A number, or one number per entry of an array `index`; an absent label gives 0
 *
 * @example
 * sumLabels([1, 2, 3, 4], [1, 1, 2, 0], [1, 2]) // [3, 3]
 */
export function sumLabels(input: NDImage, labels?: NDImage | null, index?: number | null): number;
export function sumLabels(input: NDImage, labels: NDImage, index: readonly number[]): number[];
export function sumLabels(
  input: NDImage,
  labels: NDImage | null = null,
  index: number | readonly number[] | null = null
): number | number[] {
  const fn = 'sumLabels';
  const img = flattenND(fn, input);
  if (labels === null) return img.data.reduce((a, b) => a + b, 0);
  const l = broadcastLabels(fn, labels, img);
  if (index === null) return img.data.reduce((a, b, i) => (l[i] > 0 ? a + b : a), 0);
  const wanted = readIndex(fn, index);
  const sums = new Map<number, number>(wanted.map((v) => [v, 0]));
  l.forEach((v, i) => {
    const s = sums.get(v);
    if (s !== undefined) sums.set(v, s + img.data[i]);
  });
  const out = wanted.map((v) => sums.get(v) ?? 0);
  return Array.isArray(index) ? out : out[0];
}
