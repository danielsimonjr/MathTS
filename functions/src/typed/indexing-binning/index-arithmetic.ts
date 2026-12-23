/**
 * Index arithmetic on array shapes: flat positions and coordinates, open meshes, and the index
 * sets of diagonals and triangles (`#1612`). None of these functions reads array values, except
 * the `*From` forms, which read a shape.
 */
import { assertAllocSize } from '../../shared/limits.js';
import {
  arrayShapeSize,
  assertInt,
  assertNonNegInt,
  assertOptionalPlainOptions,
  broadcastMap,
  describeValueType,
  reshapeFlat,
  toFlatNd,
  type ArrayOpsInput,
  type FlatNdArray,
  type NestedValues,
} from '../array-ops/helpers.js';
import { nonzero } from '../array-ops/reductions-selection.js';

/** How an index outside the array is handled: an error, modulo the length, or the nearest end. */
export type IndexingMode = 'raise' | 'wrap' | 'clip';

/** Order of the flat positions: `'C'` row-major (last axis fastest) or `'F'` column-major. */
export type IndexOrder = 'C' | 'F';

/** Options of {@link unravelIndex}. */
export interface UnravelIndexOptions {
  /** Order of the flat positions (default `'C'`). */
  order?: IndexOrder;
}

/** Options of {@link ravelMultiIndex}. */
export interface RavelMultiIndexOptions {
  /** Handling of an index outside its axis (default `'raise'`), for all axes or one per axis. */
  mode?: IndexingMode | readonly IndexingMode[];
  /** Order of the flat positions (default `'C'`). */
  order?: IndexOrder;
}

/** Validate an index mode. `undefined` is `'raise'`. */
export function assertIndexMode(fn: string, mode: unknown): IndexingMode {
  if (mode === undefined) return 'raise';
  if (mode === 'raise' || mode === 'wrap' || mode === 'clip') return mode;
  throw new RangeError(`${fn}: mode must be 'raise', 'wrap', or 'clip', got '${String(mode)}'`);
}

/**
 * Bring an index into `[0, n)`. In the `'raise'` mode a negative index counts from the end when
 * `negative` is set, and any other index outside the range is an error.
 */
export function boundIndex(
  fn: string,
  index: number,
  n: number,
  mode: IndexingMode,
  negative = true
): number {
  if (index >= 0 && index < n) return index;
  if (mode === 'raise' || n === 0) {
    if (negative && index < 0 && index + n >= 0) return index + n;
    throw new RangeError(`${fn}: index ${index} is out of bounds for size ${n}`);
  }
  if (mode === 'clip') return index < 0 ? 0 : n - 1;
  return ((index % n) + n) % n;
}

/** Read an array of integers of any rank. */
export function integerArray(fn: string, name: string, value: unknown): FlatNdArray<number> {
  const { shape, data } = toFlatNd(fn, value);
  return { shape, data: data.map((x) => assertInt(fn, name, x)) };
}

/** Read a shape: one integer or a vector of non-negative integers. */
function readShape(fn: string, value: unknown): number[] {
  const { shape, data } = integerArray(fn, 'shape', value);
  if (shape.length > 1) throw new RangeError(`${fn}: the shape must be one-dimensional`);
  const dims = data.map((d) => assertNonNegInt(fn, 'shape', d));
  if (!Number.isSafeInteger(arrayShapeSize(dims))) {
    throw new RangeError(`${fn}: the array size (${dims.join(' x ')}) is too large`);
  }
  return dims;
}

function readOrder(fn: string, order: unknown): IndexOrder {
  if (order === undefined) return 'C';
  if (order === 'C' || order === 'F') return order;
  throw new RangeError(`${fn}: order must be 'C' or 'F', got '${String(order)}'`);
}

function onlyKeys(fn: string, options: unknown, keys: readonly string[]): Record<string, unknown> {
  const opts = assertOptionalPlainOptions(fn, options) ?? {};
  for (const key of Object.keys(opts)) {
    if (!keys.includes(key)) throw new TypeError(`${fn}: unknown option "${key}"`);
  }
  return opts;
}

/** Coordinates of each flat position, one flat list per axis. */
function coordinatesOf(
  positions: readonly number[],
  dims: readonly number[],
  order: IndexOrder
): number[][] {
  const coords = dims.map(() => new Array<number>(positions.length));
  const axes = dims.map((_, d) => (order === 'C' ? dims.length - 1 - d : d));
  positions.forEach((position, k) => {
    let rest = position;
    for (const d of axes) {
      coords[d][k] = rest % dims[d];
      rest = Math.floor(rest / dims[d]);
    }
  });
  return coords;
}

/**
 * Turn flat positions into coordinates (`numpy.unravel_index`), 0-based.
 *
 * @param indices - One position, or an array of any rank.
 * @param shape - Shape of the array that the positions refer to.
 * @param options - `{ order }`, `'C'` (default) or `'F'`.
 * @returns One entry per axis. Each entry has the shape of `indices`.
 * @throws RangeError when a position is outside the array.
 * @example unravelIndex(1621, [6, 7, 8, 9]) // [3, 1, 4, 1]
 * @example unravelIndex([22, 41, 37], [7, 6]) // [[3, 6, 6], [4, 5, 1]]
 */
export function unravelIndex(
  indices: ArrayOpsInput,
  shape: number | readonly number[],
  options?: UnravelIndexOptions
): NestedValues<number>[] {
  const fn = 'unravelIndex';
  const order = readOrder(fn, onlyKeys(fn, options, ['order']).order);
  const flat = integerArray(fn, 'index', indices);
  const dims = readShape(fn, shape);
  const size = arrayShapeSize(dims);
  for (const i of flat.data) boundIndex(fn, i, size, 'raise', false);
  return coordinatesOf(flat.data, dims, order).map((axis) => reshapeFlat(flat.shape, axis));
}

/**
 * Turn coordinates into flat positions (`numpy.ravel_multi_index`), 0-based.
 *
 * @param multiIndex - One index array per axis. The arrays broadcast together.
 * @param dims - Shape of the array that the coordinates refer to.
 * @param options - `{ mode, order }`. The mode is one value or one per axis.
 * @returns The flat positions, with the broadcast shape of the index arrays.
 * @throws RangeError when a coordinate is outside its axis in the `'raise'` mode, also when negative.
 * @example ravelMultiIndex([[3, 6, 6], [4, 5, 1]], [7, 6]) // [22, 41, 37]
 */
export function ravelMultiIndex(
  multiIndex: readonly ArrayOpsInput[],
  dims: number | readonly number[],
  options?: RavelMultiIndexOptions
): NestedValues<number> {
  const fn = 'ravelMultiIndex';
  const opts = onlyKeys(fn, options, ['mode', 'order']);
  const order = readOrder(fn, opts.order);
  const lengths = readShape(fn, dims);
  if (!Array.isArray(multiIndex) || multiIndex.length !== lengths.length) {
    throw new RangeError(`${fn}: expected one index array for each of ${lengths.length} axes`);
  }
  const modes = Array.isArray(opts.mode) ? (opts.mode as unknown[]) : lengths.map(() => opts.mode);
  if (modes.length !== lengths.length) {
    throw new RangeError(`${fn}: expected one mode for each of ${lengths.length} axes`);
  }
  const bounds = modes.map((mode) => assertIndexMode(fn, mode));
  const operands = multiIndex.map((index) => integerArray(fn, 'index', index));
  const axes = lengths.map((_, d) => (order === 'C' ? d : lengths.length - 1 - d));
  return broadcastMap(fn, operands, (at) => {
    let position = 0;
    for (const d of axes) {
      const index = boundIndex(fn, operands[d].data[at[d]], lengths[d], bounds[d], false);
      position = position * lengths[d] + index;
    }
    return position;
  });
}

/** Fold the trailing axes into the last of `n` axes, or add axes of length 1, as MATLAB does. */
function redimension(dims: readonly number[], n: number): number[] {
  if (n >= dims.length) return [...dims, ...new Array<number>(n - dims.length).fill(1)];
  return [...dims.slice(0, n - 1), arrayShapeSize(dims.slice(n - 1))];
}

/** Read MATLAB dimensions: a vector of at least two non-negative integers. */
function matlabDims(fn: string, dims: unknown): number[] {
  const lengths = readShape(fn, dims);
  if (lengths.length < 2) throw new RangeError(`${fn}: dims must have at least two entries`);
  return lengths;
}

/**
 * Turn subscripts into linear indices (MATLAB `sub2ind`): 1-based and column-major.
 *
 * With fewer subscripts than axes, the last subscript runs over the product of the remaining
 * axes. A subscript beyond the last axis must be 1.
 *
 * @param dims - Size of the array.
 * @param subscripts - One array of 1-based subscripts per axis, all with the same shape.
 * @returns The linear indices, with the shape of the subscripts.
 * @throws RangeError for a subscript outside its axis or subscripts of different shapes.
 * @example sub2ind([3, 3], [1, 2, 3], [2, 2, 1]) // [4, 5, 3]
 */
export function sub2ind(
  dims: readonly number[],
  ...subscripts: readonly ArrayOpsInput[]
): NestedValues<number> {
  const fn = 'sub2ind';
  const lengths = matlabDims(fn, dims);
  if (subscripts.length === 0) throw new TypeError(`${fn}: expected at least one subscript`);
  const subs = subscripts.map((s) => integerArray(fn, 'subscript', s));
  const [first] = subs;
  for (const s of subs) {
    if (s.shape.length !== first.shape.length || s.shape.some((n, d) => n !== first.shape[d])) {
      throw new RangeError(`${fn}: all subscripts must have the same shape`);
    }
  }
  const folded = redimension(lengths, subs.length);
  const flat = first.data.map((_, k) => {
    let index = 0;
    for (let d = folded.length - 1; d >= 0; d--) {
      const s = subs[d].data[k];
      if (s < 1 || s > folded[d]) {
        throw new RangeError(`${fn}: subscript ${s} is outside axis ${d + 1} of size ${folded[d]}`);
      }
      index = index * folded[d] + (s - 1);
    }
    return index + 1;
  });
  return reshapeFlat(first.shape, flat);
}

/**
 * Turn linear indices into subscripts (MATLAB `ind2sub`): 1-based and column-major.
 *
 * @param dims - Size of the array.
 * @param indices - 1-based linear indices of any rank.
 * @param outputs - Number of subscripts, the count of output arguments in MATLAB (default: one
 * per axis). Fewer outputs fold the remaining axes into the last one; further ones are 1.
 * @returns One entry per output, each with the shape of `indices`.
 * @throws RangeError for an index outside the array.
 * @example ind2sub([3, 3], [3, 8]) // [[3, 2], [1, 3]]
 */
export function ind2sub(
  dims: readonly number[],
  indices: ArrayOpsInput,
  outputs?: number
): NestedValues<number>[] {
  const fn = 'ind2sub';
  const lengths = matlabDims(fn, dims);
  const count = outputs === undefined ? lengths.length : assertNonNegInt(fn, 'outputs', outputs);
  if (count < 1) throw new RangeError(`${fn}: outputs must be at least 1`);
  const flat = integerArray(fn, 'index', indices);
  const size = arrayShapeSize(lengths);
  const positions = flat.data.map((i) => {
    if (i < 1 || i > size) throw new RangeError(`${fn}: index ${i} is outside [1, ${size}]`);
    return i - 1;
  });
  return coordinatesOf(positions, redimension(lengths, count), 'F').map((axis) =>
    reshapeFlat(
      flat.shape,
      axis.map((s) => s + 1)
    )
  );
}

/**
 * Open mesh from sequences of indices (`numpy.ix_`). Entry `d` has the length of sequence `d`
 * along axis `d` and length 1 along every other axis, so the entries broadcast to the full grid.
 *
 * @param sequences - One-dimensional integer or boolean sequences. A boolean sequence stands for
 * the positions of its true entries.
 * @returns One nested array per sequence.
 * @example ix([0, 1], [2, 4]) // [[[0], [1]], [[2, 4]]]
 */
export function ix(...sequences: readonly ArrayOpsInput[]): NestedValues<number>[] {
  return sequences.map((sequence, d) => {
    const { shape, data } = toFlatNd('ix', sequence);
    if (shape.length !== 1) throw new RangeError('ix: every sequence must be one-dimensional');
    const values =
      data.length > 0 && data.every((x) => typeof x === 'boolean')
        ? data.flatMap((x, i) => (x ? [i] : []))
        : data.map((x) => assertInt('ix', 'index', x));
    const mesh = sequences.map((_, axis) => (axis === d ? values.length : 1));
    return reshapeFlat(mesh, values);
  });
}

/**
 * Indices of the main diagonal of an array with `ndim` axes of length `n` (`numpy.diag_indices`).
 *
 * @returns `ndim` copies of `[0, 1, ..., n - 1]`.
 * @example diagIndices(3) // [[0, 1, 2], [0, 1, 2]]
 */
export function diagIndices(n: number, ndim = 2): number[][] {
  const length = assertNonNegInt('diagIndices', 'n', n);
  const count = assertNonNegInt('diagIndices', 'ndim', ndim);
  assertAllocSize('diagIndices', [count, length]);
  return Array.from({ length: count }, () => Array.from({ length }, (_, i) => i));
}

/**
 * Indices of the main diagonal of `a` (`numpy.diag_indices_from`).
 *
 * @throws RangeError when `a` has fewer than two axes, or axes of different lengths.
 * @example diagIndicesFrom([[1, 2], [3, 4]]) // [[0, 1], [0, 1]]
 */
export function diagIndicesFrom(a: ArrayOpsInput): number[][] {
  const { shape } = toFlatNd('diagIndicesFrom', a);
  if (shape.length < 2) throw new RangeError('diagIndicesFrom: input must be at least 2-D');
  if (shape.some((n) => n !== shape[0])) {
    throw new RangeError('diagIndicesFrom: all axes must have equal length');
  }
  return diagIndices(shape[0], shape.length);
}

/** Row and column indices of the entries that `inside` selects, in row-major order. */
function triangle(
  fn: string,
  n: number,
  k: number,
  m: number | undefined,
  lower: boolean
): [rows: number[], columns: number[]] {
  const height = assertNonNegInt(fn, 'n', n);
  const width = m === undefined ? height : assertNonNegInt(fn, 'm', m);
  const offset = assertInt(fn, 'k', k);
  assertAllocSize(fn, [height, width]);
  const rows: number[] = [];
  const columns: number[] = [];
  for (let i = 0; i < height; i++) {
    const from = lower ? 0 : Math.max(0, i + offset);
    const to = lower ? Math.min(width - 1, i + offset) : width - 1;
    for (let j = from; j <= to; j++) {
      rows.push(i);
      columns.push(j);
    }
  }
  return [rows, columns];
}

/**
 * Indices of the lower triangle of an `n` by `m` array (`numpy.tril_indices`).
 *
 * @param n - Number of rows.
 * @param k - Highest diagonal to include: 0 is the main diagonal, a negative value is below it.
 * @param m - Number of columns (default `n`).
 * @returns `[rows, columns]` in row-major order.
 * @example trilIndices(2) // [[0, 1, 1], [0, 0, 1]]
 */
export function trilIndices(n: number, k = 0, m?: number): [rows: number[], columns: number[]] {
  return triangle('trilIndices', n, k, m, true);
}

/**
 * Indices of the upper triangle of an `n` by `m` array (`numpy.triu_indices`). `k` is the lowest
 * diagonal to include.
 *
 * @returns `[rows, columns]` in row-major order.
 * @example triuIndices(2) // [[0, 0, 1], [0, 1, 1]]
 */
export function triuIndices(n: number, k = 0, m?: number): [rows: number[], columns: number[]] {
  return triangle('triuIndices', n, k, m, false);
}

function shapeOfMatrix(fn: string, a: unknown): [number, number] {
  const { shape } = toFlatNd(fn, a);
  if (shape.length !== 2) throw new RangeError(`${fn}: input must be 2-D, got ${shape.length}-D`);
  return [shape[0], shape[1]];
}

/**
 * {@link trilIndices} for the shape of a 2-D array (`numpy.tril_indices_from`).
 *
 * @example trilIndicesFrom([[1, 2], [3, 4]], -1) // [[1], [0]]
 */
export function trilIndicesFrom(a: ArrayOpsInput, k = 0): [rows: number[], columns: number[]] {
  const [n, m] = shapeOfMatrix('trilIndicesFrom', a);
  return triangle('trilIndicesFrom', n, k, m, true);
}

/**
 * {@link triuIndices} for the shape of a 2-D array (`numpy.triu_indices_from`).
 *
 * @example triuIndicesFrom([[1, 2], [3, 4]], 1) // [[0], [1]]
 */
export function triuIndicesFrom(a: ArrayOpsInput, k = 0): [rows: number[], columns: number[]] {
  const [n, m] = shapeOfMatrix('triuIndicesFrom', a);
  return triangle('triuIndicesFrom', n, k, m, false);
}

/**
 * Indices of the nonzero entries that a mask function leaves in an `n` by `n` array of ones
 * (`numpy.mask_indices`).
 *
 * @param n - Number of rows and columns.
 * @param maskFunction - Called as `maskFunction(ones, k)`; `tril` and `triu` fit.
 * @param k - Second argument of the mask function (default 0).
 * @returns `[rows, columns]` in row-major order.
 * @example maskIndices(2, (ones) => ones.map((row, i) => row.map((x, j) => (i === j ? x : 0)))) // [[0, 1], [0, 1]]
 */
export function maskIndices(
  n: number,
  maskFunction: (ones: number[][], k: number) => unknown,
  k = 0
): number[][] {
  const size = assertNonNegInt('maskIndices', 'n', n);
  if (typeof maskFunction !== 'function') {
    throw new TypeError(
      `maskIndices: maskFunction must be a function, got ${describeValueType(maskFunction)}`
    );
  }
  assertAllocSize('maskIndices', [size, size]);
  const ones = Array.from({ length: size }, () => new Array<number>(size).fill(1));
  return nonzero(maskFunction(ones, k) as ArrayOpsInput);
}
