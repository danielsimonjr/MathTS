/** Selection and replacement of array elements by index or mask, and axis callbacks (`#1612`). */
import { assertAllocSize } from '../../shared/limits.js';
import {
  arrayShapeSize,
  assertInt,
  assertOptionalPlainOptions,
  broadcastArrayOpsShapes,
  broadcastStrides,
  describeValueType,
  isTruthyElement,
  normalizeArrayAxes,
  reshapeFlat,
  rowMajorStrides,
  toFlatNd,
  type ArrayOpsInput,
  type NestedValues,
} from '../array-ops/helpers.js';
import { nonzero } from '../array-ops/reductions-selection.js';
import {
  assertIndexMode,
  boundIndex,
  integerArray,
  type IndexingMode,
} from './index-arithmetic.js';

/** Options of {@link take}. */
export interface TakeOptions {
  /** Axis to take along. Default: the flat array. */
  axis?: number | null;
  /** Handling of an index outside the axis (default `'raise'`, which accepts negative indices). */
  mode?: IndexingMode;
}

/** Resolve one axis of an array with `ndim` axes. */
function oneAxis(fn: string, ndim: number, axis: unknown): number {
  return normalizeArrayAxes(fn, ndim, assertInt(fn, 'axis', axis))[0];
}

/**
 * Coordinates of the nonzero elements, one row per element (`numpy.argwhere`): the transpose of
 * `nonzero`.
 *
 * @returns An array of coordinate rows in row-major order. A nonzero scalar gives `[[]]`.
 * @example argwhere([[0, 1], [2, 0]]) // [[0, 1], [1, 0]]
 */
export function argwhere(a: ArrayOpsInput): number[][] {
  const { shape, data } = toFlatNd('argwhere', a);
  if (shape.length === 0) return isTruthyElement(data[0]) ? [[]] : [];
  const coords = nonzero(a);
  return coords[0].map((_, k) => coords.map((axis) => axis[k]));
}

/**
 * Positions of the nonzero elements in the flat, row-major array (`numpy.flatnonzero`).
 *
 * @example flatnonzero([[0, 5], [7, 0]]) // [1, 2]
 */
export function flatnonzero(a: ArrayOpsInput): number[] {
  return toFlatNd('flatnonzero', a).data.flatMap((x, i) => (isTruthyElement(x) ? [i] : []));
}

/**
 * Take elements by index (`numpy.take`).
 *
 * @param a - Input of any rank.
 * @param indices - One index or an array of any rank. Its shape replaces the axis in the result.
 * @param axis - Axis to take along, or the options object. Without it the array is flattened.
 * @param options - `{ axis, mode }`. `'raise'` accepts negative indices; `'clip'` maps them to 0.
 * @throws RangeError for an index out of bounds in the `'raise'` mode.
 * @example take([4, 3, 5, 7], [0, -1]) // [4, 7]
 * @example take([[1, 2], [3, 4]], [3, 0], 1, { mode: 'wrap' }) // [[2, 1], [4, 3]]
 */
export function take(
  a: ArrayOpsInput,
  indices: ArrayOpsInput,
  axis?: number | null | TakeOptions,
  options?: TakeOptions
): NestedValues<unknown> {
  const fn = 'take';
  const byOptions = axis !== null && typeof axis === 'object';
  if (byOptions && options !== undefined) {
    throw new TypeError(`${fn}: options object cannot be supplied twice`);
  }
  const opts = assertOptionalPlainOptions(fn, byOptions ? axis : options) ?? {};
  for (const key of Object.keys(opts)) {
    if (key !== 'axis' && key !== 'mode') throw new TypeError(`${fn}: unknown option "${key}"`);
  }
  if (!byOptions && axis !== undefined && opts.axis !== undefined) {
    throw new TypeError(`${fn}: axis specified both positionally and in options`);
  }
  const mode = assertIndexMode(fn, opts.mode);
  const chosen = byOptions || axis === undefined ? opts.axis : axis;
  const source = toFlatNd(fn, a);
  const index = integerArray(fn, 'index', indices);
  const flatten = chosen === undefined || chosen === null;
  const shape = flatten ? [source.data.length] : source.shape;
  const d = flatten ? 0 : oneAxis(fn, shape.length, chosen);
  const outShape = [...shape.slice(0, d), ...index.shape, ...shape.slice(d + 1)];
  assertAllocSize(fn, outShape);
  const length = shape[d];
  const picks = index.data.map((i) => boundIndex(fn, i, length, mode));
  const outer = arrayShapeSize(shape.slice(0, d));
  const inner = arrayShapeSize(shape.slice(d + 1));
  const out: unknown[] = [];
  for (let o = 0; o < outer; o++) {
    for (const i of picks) {
      const start = (o * length + i) * inner;
      for (let k = 0; k < inner; k++) out.push(source.data[start + k]);
    }
  }
  return reshapeFlat(outShape, out);
}

/** The flat position in the source for each element of the broadcast index grid. */
function alongAxisPositions(
  fn: string,
  shape: readonly number[],
  indices: unknown,
  axis: number | null
): { shape: number[]; positions: number[] } {
  const index = integerArray(fn, 'index', indices);
  const source = axis === null ? [arrayShapeSize(shape)] : shape;
  if (index.shape.length !== source.length) {
    throw new RangeError(
      `${fn}: indices must have ${source.length} dimensions, got ${index.shape.length}`
    );
  }
  const d = oneAxis(fn, source.length, axis ?? 0);
  // Every axis but the chosen one broadcasts.
  const free = (s: readonly number[]): number[] => s.map((n, i) => (i === d ? 1 : n));
  const grid = broadcastArrayOpsShapes(fn, [free(source), free(index.shape)]);
  grid[d] = index.shape[d];
  assertAllocSize(fn, grid);
  const indexStrides = broadcastStrides(index.shape, grid);
  indexStrides[d] = rowMajorStrides(index.shape)[d];
  const ownStrides = rowMajorStrides(source);
  const sourceStrides = broadcastStrides(source, grid);
  const at = new Array<number>(grid.length).fill(0);
  const positions = Array.from({ length: arrayShapeSize(grid) }, () => {
    let from = 0;
    let to = 0;
    for (let i = 0; i < grid.length; i++) {
      from += at[i] * indexStrides[i];
      if (i !== d) to += at[i] * sourceStrides[i];
    }
    for (let i = grid.length - 1; i >= 0 && ++at[i] === grid[i]; i--) at[i] = 0;
    return to + boundIndex(fn, index.data[from], source[d], 'raise') * ownStrides[d];
  });
  return { shape: grid, positions };
}

/**
 * Take one element per index along an axis (`numpy.take_along_axis`). It applies the result of an
 * `argsort` or an `argmax` with `keepdims`.
 *
 * @param a - Input of any rank.
 * @param indices - Integers with the rank of `a`. Axes other than `axis` broadcast against `a`.
 * @param axis - Axis to take along (default -1). `null` flattens `a`; `indices` is then 1-D.
 * @example takeAlongAxis([[10, 30, 20]], [[0, 2, 1]], 1) // [[10, 20, 30]]
 */
export function takeAlongAxis(
  a: ArrayOpsInput,
  indices: ArrayOpsInput,
  axis: number | null = -1
): NestedValues<unknown> {
  const source = toFlatNd('takeAlongAxis', a);
  const { shape, positions } = alongAxisPositions('takeAlongAxis', source.shape, indices, axis);
  return reshapeFlat(
    shape,
    positions.map((i) => source.data[i])
  );
}

/**
 * Replace one element per index along an axis (`numpy.put_along_axis`). NumPy writes into `a`;
 * this function returns a new nested array and leaves `a` unchanged.
 *
 * @param values - Values that broadcast to the shape of the index grid. For a repeated index the
 * last value wins.
 * @param axis - Axis to write along. `null` writes into the flat array.
 * @example putAlongAxis([[10, 30, 20], [60, 40, 50]], [[1], [0]], 99, 1) // [[10, 99, 20], [99, 40, 50]]
 */
export function putAlongAxis(
  a: ArrayOpsInput,
  indices: ArrayOpsInput,
  values: ArrayOpsInput,
  axis: number | null
): NestedValues<unknown> {
  const fn = 'putAlongAxis';
  const source = toFlatNd(fn, a);
  const { shape, positions } = alongAxisPositions(fn, source.shape, indices, axis);
  const value = toFlatNd(fn, values);
  const target = broadcastArrayOpsShapes(fn, [value.shape, shape]);
  if (target.length !== shape.length || target.some((n, d) => n !== shape[d])) {
    throw new RangeError(
      `${fn}: values with shape (${value.shape.join(',')}) do not broadcast to (${shape.join(',')})`
    );
  }
  const strides = broadcastStrides(value.shape, shape);
  const steps = rowMajorStrides(shape);
  const out = [...source.data];
  positions.forEach((position, k) => {
    let from = 0;
    for (let d = 0; d < shape.length; d++) {
      from += (Math.floor(k / steps[d]) % shape[d]) * strides[d];
    }
    out[position] = value.data[from];
  });
  return reshapeFlat(source.shape, out);
}

/**
 * Replace elements at flat, row-major positions (`numpy.put`). NumPy writes into `a`; this
 * function returns a new nested array and leaves `a` unchanged.
 *
 * @param indices - Positions of any rank, read in row-major order.
 * @param values - Values, repeated when there are fewer of them than indices.
 * @param options - `{ mode }`: `'raise'` (default, accepts negative positions), `'wrap'`, `'clip'`.
 * @example put([0, 1, 2, 3, 4], [0, 2], [-44, -55]) // [-44, 1, -55, 3, 4]
 */
export function put(
  a: ArrayOpsInput,
  indices: ArrayOpsInput,
  values: ArrayOpsInput,
  options?: { mode?: IndexingMode }
): NestedValues<unknown> {
  const opts = assertOptionalPlainOptions('put', options) ?? {};
  for (const key of Object.keys(opts)) {
    if (key !== 'mode') throw new TypeError(`put: unknown option "${key}"`);
  }
  const mode = assertIndexMode('put', opts.mode);
  const { shape, data } = toFlatNd('put', a);
  const value = toFlatNd('put', values).data;
  const index = integerArray('put', 'index', indices).data;
  const out = [...data];
  if (value.length > 0) {
    index.forEach((i, k) => {
      out[boundIndex('put', i, out.length, mode)] = value[k % value.length];
    });
  }
  return reshapeFlat(shape, out);
}

/** The truth values of a mask that has as many elements as the array. */
function maskOf(fn: string, mask: unknown, size: number): boolean[] {
  const { data } = toFlatNd(fn, mask);
  if (data.length !== size) {
    throw new RangeError(`${fn}: mask and array must have the same size (${data.length}, ${size})`);
  }
  return data.map(isTruthyElement);
}

/**
 * Replace the elements where a mask is true with successive values (`numpy.place`). The first
 * value goes to the first true entry, and so on, in cycles. NumPy writes into `a`; this function
 * returns a new nested array. (`place` is the pole placement of control theory.)
 *
 * @throws RangeError when the mask has another size, or when it has a true entry and `values` is empty.
 * @example arrayPlace([0, 1, 2, 3], [false, true, true, true], [44, 55]) // [0, 44, 55, 44]
 */
export function arrayPlace(
  a: ArrayOpsInput,
  mask: ArrayOpsInput,
  values: ArrayOpsInput
): NestedValues<unknown> {
  const { shape, data } = toFlatNd('arrayPlace', a);
  const hits = maskOf('arrayPlace', mask, data.length);
  const value = toFlatNd('arrayPlace', values).data;
  if (value.length === 0 && hits.includes(true)) {
    throw new RangeError('arrayPlace: cannot insert from an empty array');
  }
  let next = 0;
  return reshapeFlat(
    shape,
    data.map((x, i) => (hits[i] ? value[next++ % value.length] : x))
  );
}

/**
 * Replace the elements where a mask is true with the value at the same position
 * (`numpy.putmask`). `values` repeats when it is shorter than `a`. NumPy writes into `a`; this
 * function returns a new nested array.
 *
 * @example putmask([0, 1, 2, 3, 4], [0, 1, 1, 1, 1], [-33, -44]) // [0, -44, -33, -44, -33]
 */
export function putmask(
  a: ArrayOpsInput,
  mask: ArrayOpsInput,
  values: ArrayOpsInput
): NestedValues<unknown> {
  const { shape, data } = toFlatNd('putmask', a);
  const hits = maskOf('putmask', mask, data.length);
  const value = toFlatNd('putmask', values).data;
  return reshapeFlat(
    shape,
    data.map((x, i) => (hits[i] && value.length > 0 ? value[i % value.length] : x))
  );
}

/**
 * Slices of `a` along an axis where a condition is true (`numpy.compress`).
 *
 * @param condition - One-dimensional condition. It may be shorter than the axis; the missing
 * entries are false.
 * @param axis - Axis to select along. Default: the flat array.
 * @throws RangeError when a true entry lies beyond the axis.
 * @example compress([false, true], [[1, 2], [3, 4], [5, 6]], 1) // [[2], [4], [6]]
 */
export function compress(
  condition: ArrayOpsInput,
  a: ArrayOpsInput,
  axis?: number | null
): NestedValues<unknown> {
  const mask = toFlatNd('compress', condition);
  if (mask.shape.length !== 1) {
    throw new RangeError('compress: condition must be a 1-D array');
  }
  const kept = mask.data.flatMap((x, i) => (isTruthyElement(x) ? [i] : []));
  return take(a, kept, axis ?? null);
}

/**
 * Elements of `a` where a condition is true, as a flat array (`numpy.extract`): the compression
 * of the flat array by the flat condition. (`extract` is the Wolfram `Extract`.)
 *
 * @example arrayExtract([[true, false], [false, true]], [[1, 2], [3, 4]]) // [1, 4]
 */
export function arrayExtract(condition: ArrayOpsInput, a: ArrayOpsInput): unknown[] {
  const mask = toFlatNd('arrayExtract', condition).data;
  const { data } = toFlatNd('arrayExtract', a);
  return mask.flatMap((x, i) =>
    isTruthyElement(x) ? [data[boundIndex('arrayExtract', i, data.length, 'raise')]] : []
  );
}

/**
 * Fill the main diagonal (`numpy.fill_diagonal`): every `a[i, i, ..., i]`. NumPy writes into `a`;
 * this function returns a new nested array.
 *
 * @param a - Array with at least two axes. With more than two, all must have the same length.
 * @param value - A scalar, or values that repeat along the diagonal.
 * @param wrap - For a matrix with more rows than columns, start the diagonal again after each
 * block of `columns + 1` rows.
 * @example fillDiagonal([[0, 0], [0, 0]], 5) // [[5, 0], [0, 5]]
 */
export function fillDiagonal(
  a: ArrayOpsInput,
  value: ArrayOpsInput,
  wrap = false
): NestedValues<unknown> {
  const fn = 'fillDiagonal';
  if (typeof wrap !== 'boolean') throw new TypeError(`${fn}: wrap must be a boolean`);
  const { shape, data } = toFlatNd(fn, a);
  if (shape.length < 2) throw new RangeError(`${fn}: array must be at least 2-D`);
  if (shape.length > 2 && shape.some((n) => n !== shape[0])) {
    throw new RangeError(`${fn}: all axes of an array with more than 2 must have equal length`);
  }
  const values = toFlatNd(fn, value).data;
  const out = [...data];
  const step = rowMajorStrides(shape).reduce((total, stride) => total + stride, 0);
  const end = shape.length === 2 && !wrap ? Math.min(out.length, shape[1] ** 2) : out.length;
  for (let i = 0, k = 0; i < end; i += step, k++) {
    if (values.length === 0) throw new RangeError(`${fn}: value must not be empty`);
    out[i] = values[k % values.length];
  }
  return reshapeFlat(shape, out);
}

/**
 * Apply a function to each one-dimensional slice along an axis (`numpy.apply_along_axis`).
 *
 * @param fn - Called with each slice as an array. Its results replace the axis: scalars remove
 * it, arrays of one common shape take its place.
 * @param axis - Axis of the slices. Negative values count from the last axis.
 * @param a - Input with at least one axis of nonzero length.
 * @throws RangeError when the results have different shapes or the input has an empty axis.
 * @example applyAlongAxis((v) => [...v].sort((x, y) => x - y), 1, [[8, 1], [4, 3]]) // [[1, 8], [3, 4]]
 */
export function applyAlongAxis<T = number>(
  fn: (slice: T[]) => unknown,
  axis: number,
  a: ArrayOpsInput
): NestedValues<unknown> {
  const name = 'applyAlongAxis';
  if (typeof fn !== 'function') {
    throw new TypeError(`${name}: the callback must be a function, got ${describeValueType(fn)}`);
  }
  const { shape, data } = toFlatNd(name, a);
  const d = oneAxis(name, shape.length, axis);
  const outer = shape.slice(0, d);
  const inner = shape.slice(d + 1);
  const strides = arrayShapeSize(inner);
  const count = arrayShapeSize(outer);
  if (count * strides === 0) {
    throw new RangeError(`${name}: cannot apply to an array with an empty axis`);
  }
  const results = Array.from({ length: count * strides }, (_, k) => {
    const start = Math.floor(k / strides) * shape[d] * strides + (k % strides);
    const slice = Array.from({ length: shape[d] }, (__, i) => data[start + i * strides] as T);
    return toFlatNd(name, fn(slice));
  });
  const cell = results[0].shape;
  for (const r of results) {
    if (r.shape.length !== cell.length || r.shape.some((n, i) => n !== cell[i])) {
      throw new RangeError(`${name}: the callback returned arrays of different shapes`);
    }
  }
  const outShape = [...outer, ...cell, ...inner];
  assertAllocSize(name, outShape);
  const out: unknown[] = [];
  for (let o = 0; o < count; o++) {
    for (let c = 0; c < arrayShapeSize(cell); c++) {
      for (let i = 0; i < strides; i++) out.push(results[o * strides + i].data[c]);
    }
  }
  return reshapeFlat(outShape, out);
}

/**
 * Apply a function over several axes in turn (`numpy.apply_over_axes`).
 *
 * @param fn - Called as `fn(array, axis)`. The result has the rank of the array, or one less; the
 * lost axis then comes back with length 1.
 * @param axes - One axis or several. Negative values count from the last axis.
 * @returns An array with the rank of `a`.
 * @example applyOverAxes((v, axis) => sum(v, axis), [[1, 2], [3, 4]], [0, 1]) // [[10]]
 */
export function applyOverAxes(
  fn: (array: NestedValues<unknown>, axis: number) => unknown,
  a: ArrayOpsInput,
  axes: number | readonly number[]
): NestedValues<unknown> {
  const name = 'applyOverAxes';
  if (typeof fn !== 'function') {
    throw new TypeError(`${name}: the callback must be a function, got ${describeValueType(fn)}`);
  }
  let current = toFlatNd(name, a);
  const rank = current.shape.length;
  for (const axis of typeof axes === 'number' ? [axes] : axes) {
    const d = oneAxis(name, rank, axis);
    const next = toFlatNd(name, fn(reshapeFlat(current.shape, current.data), d));
    if (next.shape.length === rank) {
      current = next;
    } else if (next.shape.length === rank - 1) {
      const shape = [...next.shape];
      shape.splice(d, 0, 1);
      current = { shape, data: next.data };
    } else {
      throw new RangeError(`${name}: the callback did not return an array of the right rank`);
    }
  }
  return reshapeFlat(current.shape, current.data);
}

/** One branch of {@link arrayPiecewise}: a constant, or a function of the selected elements. */
export type ArrayPiecewiseBranch<T = number> =
  number | boolean | string | bigint | object | ((values: T[]) => unknown);

/**
 * Evaluate a function defined by cases (`numpy.piecewise`). (`piecewise` is the symbolic form.)
 *
 * @param x - The domain, of any rank.
 * @param conditions - Boolean arrays with the shape of `x`, or a single one. Where two hold, the
 * later one wins.
 * @param branches - One branch per condition, and optionally one more for the elements where no
 * condition holds (otherwise 0). A function gets the selected elements as a flat array and
 * returns one value per element, or a single value for all of them.
 * @returns Nested values with the shape of `x`.
 * @throws RangeError when the numbers of conditions and branches, or the shapes, do not fit.
 * @example arrayPiecewise([-2, 3], [[true, false]], [(v) => v.map((t) => -t), 1]) // [2, 1]
 */
export function arrayPiecewise<T = number>(
  x: ArrayOpsInput,
  conditions: readonly ArrayOpsInput[],
  branches: readonly ArrayPiecewiseBranch<T>[]
): NestedValues<unknown> {
  const fn = 'arrayPiecewise';
  if (!Array.isArray(conditions) || !Array.isArray(branches)) {
    throw new TypeError(`${fn}: conditions and branches must be arrays`);
  }
  const { shape, data } = toFlatNd(fn, x);
  const same = (s: readonly number[]): boolean =>
    s.length === shape.length && s.every((n, d) => n === shape[d]);
  // A bare condition stands for a list of one, as in NumPy.
  const single =
    conditions.length > 0 && shape.length > 0 && !Array.isArray(conditions[0])
      ? typeof conditions[0] !== 'object'
      : false;
  const masks = (single ? [conditions] : conditions).map((condition) => {
    const mask = toFlatNd(fn, condition);
    if (!same(mask.shape)) {
      throw new RangeError(`${fn}: a condition must have the shape of x (${shape.join(',')})`);
    }
    return mask.data.map(isTruthyElement);
  });
  if (branches.length === masks.length + 1) {
    masks.push(data.map((_, i) => !masks.some((mask) => mask[i])));
  } else if (branches.length !== masks.length) {
    throw new RangeError(
      `${fn}: with ${masks.length} condition(s), either ${masks.length} or ${masks.length + 1} branches are expected`
    );
  }
  const out = new Array<unknown>(data.length).fill(0);
  masks.forEach((mask, b) => {
    const at = mask.flatMap((hit, i) => (hit ? [i] : []));
    if (at.length === 0) return;
    const branch = branches[b];
    const result = toFlatNd(
      fn,
      typeof branch === 'function'
        ? (branch as (values: T[]) => unknown)(at.map((i) => data[i] as T))
        : branch
    );
    if (result.data.length !== 1 && result.data.length !== at.length) {
      throw new RangeError(`${fn}: branch ${b} gave ${result.data.length} values for ${at.length}`);
    }
    at.forEach((i, k) => {
      out[i] = result.data[result.data.length === 1 ? 0 : k];
    });
  });
  return reshapeFlat(shape, out);
}
