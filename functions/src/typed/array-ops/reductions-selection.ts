/**
 * Boolean reductions and elementwise selection/indexing functions matching
 * NumPy (`all`, `any`, `nonzero`, `where`, `select`, `choose`) and MATLAB (`find`) (`#1608`).
 */
import { assertAllocSize } from '../../shared/limits.js';
import {
  assertNonNegInt,
  assertOptionalBoolean,
  assertOptionalPlainOptions,
  broadcastMap,
  describeValueType,
  isPlainOptionsRecord,
  isTruthyElement,
  normalizeArrayAxes,
  reshapeFlat,
  rowMajorStrides,
  arrayShapeSize,
  toFlatNd,
  unwrapToPlain,
  type ArrayOpsInput,
  type FlatNdArray,
  type NestedValues,
} from './helpers.js';

/** Options controlling axis reduction behavior for {@link all} and {@link any}. */
export interface ArrayReductionOptions {
  /** Axis or axes along which to reduce (`null` or omitted reduces over all elements). */
  readonly axis?: number | readonly number[] | null;
  /** When `true`, reduced axes are retained with length `1` in the result shape. */
  readonly keepdims?: boolean;
}

/** Out-of-bounds index handling mode for {@link choose}. */
export type ArrayChooseMode = 'raise' | 'wrap' | 'clip';

/** Options controlling out-of-bounds index handling for {@link choose}. */
export interface ArrayChooseOptions {
  /** How out-of-bounds indices are handled: `'raise'` (default), `'wrap'`, or `'clip'`. */
  readonly mode?: ArrayChooseMode;
}

/** Search direction for MATLAB-style {@link find} and {@link findSubscripts}. */
export type ArrayFindDirection = 'first' | 'last';

/** Traversal order for linear indices in {@link find} and {@link findSubscripts}. */
export type ArrayFindOrder = 'C' | 'F';

/** Optional formatting settings for {@link find} and {@link findSubscripts}. */
export interface ArrayFindOptions {
  /** When `true`, return 1-based indices/coordinates (MATLAB convention). Defaults to `false` (0-based). */
  readonly oneBased?: boolean;
  /** Linear index traversal order: `'C'` row-major (default) or `'F'` column-major (MATLAB). */
  readonly order?: ArrayFindOrder;
}

/** Structured result returned by {@link findSubscripts}. */
export interface ArrayFindSubscriptsResult {
  /** Per-axis coordinate arrays (`coords[d][k]` is axis-`d` index of the `k`-th match). */
  readonly coords: number[][];
  /** Row indices (`coords[0]` for 2-D+ arrays, or all `0` / `1` for 1-D arrays). */
  readonly rows: number[];
  /** Column indices (`coords[1]` for 2-D+ arrays, or `coords[0]` for 1-D arrays). */
  readonly cols: number[];
  /** Linear indices in the selected traversal order (`'C'` or `'F'`). */
  readonly indices: number[];
  /** Nonzero leaf values corresponding to each match. */
  readonly values: unknown[];
}

/** Shared axis-aware boolean reduction core backing {@link all} and {@link any}. */
function reduceBoolean(
  fn: 'all' | 'any',
  a: unknown,
  axisOrOpts?: number | readonly number[] | null | ArrayReductionOptions,
  options?: ArrayReductionOptions
): boolean | NestedValues<boolean> {
  const flat = toFlatNd(fn, a);
  let axisSpec: number | readonly number[] | null | undefined;
  let optsRecord: Record<string, unknown> | undefined;

  if (isPlainOptionsRecord(axisOrOpts)) {
    if (options !== undefined) {
      throw new TypeError(`${fn}: options object cannot be supplied twice`);
    }
    optsRecord = axisOrOpts;
    axisSpec = optsRecord.axis as number | readonly number[] | null | undefined;
  } else {
    if (
      axisOrOpts !== undefined &&
      axisOrOpts !== null &&
      typeof axisOrOpts !== 'number' &&
      !Array.isArray(axisOrOpts)
    ) {
      throw new TypeError(`${fn}: axis must be an integer, an array of integers, or null`);
    }
    axisSpec = axisOrOpts;
    optsRecord = assertOptionalPlainOptions(fn, options);
    if (optsRecord?.axis !== undefined && axisSpec !== undefined) {
      throw new TypeError(`${fn}: axis specified both positionally and in options`);
    }
    if (axisSpec === undefined && optsRecord?.axis !== undefined) {
      axisSpec = optsRecord.axis as number | readonly number[] | null;
    }
  }

  const keepdims = assertOptionalBoolean(fn, 'keepdims', optsRecord?.keepdims, false);
  const ndim = flat.shape.length;
  const axes = normalizeArrayAxes(fn, ndim, axisSpec);
  const isAll = fn === 'all';
  const identity = isAll;

  // 0-D scalar input: no axes can be reduced beyond empty set.
  if (ndim === 0) {
    return isTruthyElement(flat.data[0]);
  }

  // Fast full-reduction path (reducing every axis).
  if (axes.length === ndim) {
    let acc = identity;
    for (let i = 0; i < flat.data.length; i++) {
      const truthy = isTruthyElement(flat.data[i]);
      if (isAll) {
        if (!truthy) {
          acc = false;
          break;
        }
      } else if (truthy) {
        acc = true;
        break;
      }
    }
    if (!keepdims) return acc;
    const keptShape = new Array<number>(ndim).fill(1);
    return reshapeFlat(keptShape, [acc]);
  }

  // Empty axis tuple: preserve shape and convert every leaf to boolean.
  if (axes.length === 0) {
    const mapped = flat.data.map(isTruthyElement);
    return reshapeFlat(flat.shape, mapped);
  }

  const axisSet = new Set<number>(axes);
  const outShape: number[] = [];
  const reducedShape: number[] = [];
  const keptAxisMap: number[] = [];

  for (let d = 0; d < ndim; d++) {
    if (axisSet.has(d)) {
      reducedShape.push(flat.shape[d]);
      if (keepdims) outShape.push(1);
    } else {
      keptAxisMap.push(d);
      outShape.push(flat.shape[d]);
    }
  }

  assertAllocSize(fn, outShape);
  const outTotal = arrayShapeSize(outShape);
  if (outTotal === 0) {
    return reshapeFlat<boolean>(outShape, []);
  }

  const outFlat = new Array<boolean>(outTotal).fill(identity);
  const reducedTotal = arrayShapeSize(reducedShape);
  if (reducedTotal === 0) {
    return reshapeFlat(outShape, outFlat);
  }

  const keptDims = keptAxisMap.map((d) => flat.shape[d]);
  const outKeptStrides = rowMajorStrides(keptDims);
  const coords = new Array<number>(ndim).fill(0);
  const totalIn = flat.data.length;

  for (let i = 0; i < totalIn; i++) {
    let outIdx = 0;
    for (let k = 0; k < keptAxisMap.length; k++) {
      outIdx += coords[keptAxisMap[k]] * outKeptStrides[k];
    }
    const truthy = isTruthyElement(flat.data[i]);
    if (isAll) {
      if (!truthy) outFlat[outIdx] = false;
    } else if (truthy) {
      outFlat[outIdx] = true;
    }

    // Increment N-D coordinates in row-major order.
    for (let d = ndim - 1; d >= 0; d--) {
      coords[d]++;
      if (coords[d] < flat.shape[d]) break;
      coords[d] = 0;
    }
  }

  return reshapeFlat(outShape, outFlat);
}

/**
 * Test whether all elements along a given axis (or the entire array) evaluate to `true`,
 * matching `numpy.all`.
 *
 * Follows NumPy truthiness rules: `0`, `-0`, `false`, `0n`, `""`, `Complex(0, 0)`,
 * `BigNumber(0)`, and `Fraction(0)` are falsy; all other values (including `NaN`) are truthy.
 * Empty reductions return `true` (vacuous truth).
 *
 * @param a - Input scalar, nested array, TypedArray, Matrix, or Tensor.
 * @param axis - Axis index, array of axes, `null` (all axes), or an options object.
 * @param options - Optional `{ axis, keepdims }` settings.
 * @returns Boolean scalar or nested boolean array of reduced shape.
 * @throws TypeError if `a` is `null`/`undefined` or `axis`/`options` has an invalid type.
 * @throws RangeError if `a` is ragged or any axis is out of bounds or duplicated.
 */
export function arrayAll(
  a: ArrayOpsInput,
  axis?: number | readonly number[] | null | ArrayReductionOptions,
  options?: ArrayReductionOptions
): boolean | NestedValues<boolean>;
export function arrayAll(
  a: unknown,
  axis?: number | readonly number[] | null | ArrayReductionOptions,
  options?: ArrayReductionOptions
): boolean | NestedValues<boolean>;
export function arrayAll(
  a: unknown,
  axis?: number | readonly number[] | null | ArrayReductionOptions,
  options?: ArrayReductionOptions
): boolean | NestedValues<boolean> {
  return reduceBoolean('all', a, axis, options);
}

/**
 * Test whether any element along a given axis (or the entire array) evaluates to `true`,
 * matching `numpy.any`.
 *
 * Follows NumPy truthiness rules (`NaN` is truthy; zero values and `false` are falsy).
 * Empty reductions return `false`.
 *
 * @param a - Input scalar, nested array, TypedArray, Matrix, or Tensor.
 * @param axis - Axis index, array of axes, `null` (all axes), or an options object.
 * @param options - Optional `{ axis, keepdims }` settings.
 * @returns Boolean scalar or nested boolean array of reduced shape.
 * @throws TypeError if `a` is `null`/`undefined` or `axis`/`options` has an invalid type.
 * @throws RangeError if `a` is ragged or any axis is out of bounds or duplicated.
 */
export function arrayAny(
  a: ArrayOpsInput,
  axis?: number | readonly number[] | null | ArrayReductionOptions,
  options?: ArrayReductionOptions
): boolean | NestedValues<boolean>;
export function arrayAny(
  a: unknown,
  axis?: number | readonly number[] | null | ArrayReductionOptions,
  options?: ArrayReductionOptions
): boolean | NestedValues<boolean>;
export function arrayAny(
  a: unknown,
  axis?: number | readonly number[] | null | ArrayReductionOptions,
  options?: ArrayReductionOptions
): boolean | NestedValues<boolean> {
  return reduceBoolean('any', a, axis, options);
}

/**
 * Return the per-axis indices of elements that are non-zero (truthy), matching `numpy.nonzero`.
 *
 * Returns an array of `ndim` 1-D index arrays in row-major traversal order. Matching
 * NumPy 2.x, calling `nonzero` on a 0-D scalar throws a `RangeError`.
 *
 * @param a - Input array, TypedArray, Matrix, or Tensor (rank >= 1).
 * @returns Tuple (array) of `ndim` index arrays `number[][]`.
 * @throws TypeError if `a` is `null` or `undefined`.
 * @throws RangeError if `a` is a 0-D scalar or a ragged nested array.
 */
export function nonzero(a: ArrayOpsInput): number[][] {
  const flat = toFlatNd('nonzero', a);
  const ndim = flat.shape.length;
  if (ndim === 0) {
    throw new RangeError('nonzero: calling nonzero on 0-D scalars is not allowed');
  }
  const result: number[][] = Array.from({ length: ndim }, () => []);
  const total = flat.data.length;
  if (total === 0) {
    return result;
  }
  const coords = new Array<number>(ndim).fill(0);
  for (let i = 0; i < total; i++) {
    if (isTruthyElement(flat.data[i])) {
      for (let d = 0; d < ndim; d++) {
        result[d].push(coords[d]);
      }
    }
    for (let d = ndim - 1; d >= 0; d--) {
      coords[d]++;
      if (coords[d] < flat.shape[d]) break;
      coords[d] = 0;
    }
  }
  return result;
}

/**
 * Return elements chosen from `x` or `y` depending on `condition`, or when only `condition`
 * is given, return `nonzero(condition)` — matching `numpy.where`.
 *
 * In the 3-argument form, `condition`, `x`, and `y` are broadcast together using standard
 * NumPy right-aligned broadcasting rules.
 *
 * @param condition - Boolean/numeric condition array or scalar.
 * @param x - Values yielded where `condition` is truthy (must be paired with `y`).
 * @param y - Values yielded where `condition` is falsy (must be paired with `x`).
 * @returns Tuple of nonzero index arrays (1-arg form) or broadcasted selection array/scalar (3-arg form).
 * @throws TypeError if only one of `x` or `y` is given, or any input is `null`/`undefined`.
 * @throws RangeError if shapes are not broadcast-compatible, ragged, or 1-arg `condition` is 0-D.
 */
export function where(condition: ArrayOpsInput): number[][];
export function where(
  condition: ArrayOpsInput,
  x: ArrayOpsInput,
  y: ArrayOpsInput
): NestedValues<unknown>;
export function where(
  condition: ArrayOpsInput,
  x?: ArrayOpsInput,
  y?: ArrayOpsInput
): number[][] | NestedValues<unknown> {
  if (x === undefined && y === undefined) {
    return nonzero(condition);
  }
  if (x === undefined || y === undefined) {
    throw new TypeError('where: either both or neither of x and y must be given');
  }
  const cFlat = toFlatNd('where', condition);
  const xFlat = toFlatNd('where', x);
  const yFlat = toFlatNd('where', y);
  return broadcastMap('where', [cFlat, xFlat, yFlat], ([ci, xi, yi]) =>
    isTruthyElement(cFlat.data[ci]) ? xFlat.data[xi] : yFlat.data[yi]
  );
}

/**
 * Return an array drawn from elements in `choicelist`, depending on the first truthy
 * condition in `condlist`, falling back to `defaultValue` — matching `numpy.select`.
 *
 * All conditions, choices, and `defaultValue` are broadcast together to a common shape.
 *
 * @param condlist - Non-empty list of condition arrays or scalars.
 * @param choicelist - List of choice arrays or scalars with the same length as `condlist`.
 * @param defaultValue - Fallback value/array used where no condition is truthy (default `0`).
 * @returns Broadcasted nested array or scalar selected from `choicelist` / `defaultValue`.
 * @throws TypeError if `condlist` or `choicelist` is not an array, or any entry is `null`/`undefined`.
 * @throws RangeError if `condlist` is empty, lengths differ, or operand shapes cannot broadcast.
 */
export function select(
  condlist: readonly ArrayOpsInput[],
  choicelist: readonly ArrayOpsInput[],
  defaultValue: ArrayOpsInput = 0
): NestedValues<unknown> {
  if (!Array.isArray(condlist) || !Array.isArray(choicelist)) {
    throw new TypeError('select: condlist and choicelist must be arrays');
  }
  if (condlist.length !== choicelist.length) {
    throw new RangeError('select: list of cases must be same length as list of conditions');
  }
  if (condlist.length === 0) {
    throw new RangeError('select: select with an empty condition list is not possible');
  }
  const n = condlist.length;
  const operands: FlatNdArray<unknown>[] = new Array<FlatNdArray<unknown>>(2 * n + 1);
  for (let i = 0; i < n; i++) {
    operands[i] = toFlatNd('select', condlist[i]);
  }
  for (let i = 0; i < n; i++) {
    operands[n + i] = toFlatNd('select', choicelist[i]);
  }
  operands[2 * n] = toFlatNd('select', defaultValue);

  return broadcastMap('select', operands, (indices) => {
    for (let i = 0; i < n; i++) {
      if (isTruthyElement(operands[i].data[indices[i]])) {
        return operands[n + i].data[indices[n + i]];
      }
    }
    return operands[2 * n].data[indices[2 * n]];
  });
}

/**
 * Construct an array from an index array `a` and a set of choice arrays `choices`,
 * matching `numpy.choose`.
 *
 * All operands (`a` and every entry of `choices`) are broadcast to a common shape.
 * Out-of-bounds indices are handled according to `options.mode`: `'raise'` (default),
 * `'wrap'`, or `'clip'`.
 *
 * @param a - Integer index scalar or array-like input.
 * @param choices - Non-empty sequence (or matrix/array whose axis-0 slices are the choices).
 * @param options - Optional `{ mode }` setting (`'raise' | 'wrap' | 'clip'`).
 * @returns Broadcasted nested array or scalar drawn from `choices`.
 * @throws TypeError if `a` or `choices` has an invalid type or non-numeric index.
 * @throws RangeError if `choices` is empty, an index is non-integer or out of bounds in `'raise'` mode, or shapes cannot broadcast.
 */
export function choose(
  a: ArrayOpsInput,
  choices: readonly ArrayOpsInput[] | ArrayOpsInput,
  options?: ArrayChooseOptions
): NestedValues<unknown> {
  const opts = assertOptionalPlainOptions('choose', options);
  const rawMode = opts?.mode ?? 'raise';
  if (typeof rawMode !== 'string') {
    throw new TypeError('choose: option mode must be a string');
  }
  if (rawMode !== 'raise' && rawMode !== 'wrap' && rawMode !== 'clip') {
    throw new RangeError(`choose: mode must be 'raise', 'wrap', or 'clip', got '${rawMode}'`);
  }
  const mode: ArrayChooseMode = rawMode;

  const plainChoices = unwrapToPlain(choices, false);
  if (!Array.isArray(plainChoices)) {
    throw new TypeError('choose: choices must be an array or array-like sequence');
  }
  const numChoices = plainChoices.length;
  if (numChoices === 0) {
    throw new RangeError('choose: choices must be non-empty');
  }

  const aFlat = toFlatNd('choose', a);
  const idxData = new Array<number>(aFlat.data.length);
  for (let i = 0; i < aFlat.data.length; i++) {
    const raw = aFlat.data[i];
    if (typeof raw !== 'number') {
      throw new TypeError(
        `choose: index array must contain integers, got ${describeValueType(raw)}`
      );
    }
    if (!Number.isInteger(raw)) {
      throw new RangeError(`choose: index array must contain integers, got ${raw}`);
    }
    idxData[i] = raw;
  }

  const operands: FlatNdArray<unknown>[] = [aFlat];
  for (let k = 0; k < numChoices; k++) {
    operands.push(toFlatNd('choose', plainChoices[k]));
  }

  return broadcastMap('choose', operands, (indices) => {
    let idx = idxData[indices[0]];
    if (idx < 0 || idx >= numChoices) {
      if (mode === 'raise') {
        throw new RangeError(`choose: invalid entry ${idx} in choice array (n=${numChoices})`);
      } else if (mode === 'wrap') {
        idx = ((idx % numChoices) + numChoices) % numChoices;
      } else {
        idx = idx < 0 ? 0 : numChoices - 1;
      }
    }
    return operands[1 + idx].data[indices[1 + idx]];
  });
}

/** Parse optional `(k, direction, options)` arguments for {@link find} and {@link findSubscripts}. */
function parseFindArgs(
  fn: string,
  kOrOpts?: unknown,
  directionOrOpts?: unknown,
  options?: unknown
): {
  k: number | undefined;
  direction: ArrayFindDirection;
  oneBased: boolean;
  order: ArrayFindOrder;
} {
  let k: number | undefined;
  let direction: ArrayFindDirection = 'first';
  let optsRecord: Record<string, unknown> | undefined;

  if (isPlainOptionsRecord(kOrOpts)) {
    optsRecord = kOrOpts;
  } else {
    if (kOrOpts !== undefined) {
      k = assertNonNegInt(fn, 'k', kOrOpts);
    }
    if (isPlainOptionsRecord(directionOrOpts)) {
      optsRecord = directionOrOpts;
    } else {
      if (directionOrOpts !== undefined) {
        if (typeof directionOrOpts !== 'string') {
          throw new TypeError(`${fn}: direction must be 'first' or 'last'`);
        }
        if (directionOrOpts !== 'first' && directionOrOpts !== 'last') {
          throw new RangeError(
            `${fn}: direction must be 'first' or 'last', got '${directionOrOpts}'`
          );
        }
        direction = directionOrOpts;
      }
      optsRecord = assertOptionalPlainOptions(fn, options);
    }
  }

  const oneBased = assertOptionalBoolean(fn, 'oneBased', optsRecord?.oneBased, false);
  const rawOrder = optsRecord?.order ?? 'C';
  if (typeof rawOrder !== 'string') {
    throw new TypeError(`${fn}: option order must be 'C' or 'F'`);
  }
  if (rawOrder !== 'C' && rawOrder !== 'F') {
    throw new RangeError(`${fn}: option order must be 'C' or 'F', got '${rawOrder}'`);
  }
  return { k, direction, oneBased, order: rawOrder };
}

/** Shared core behind {@link arrayFind} and {@link findSubscripts}. */
function collectFindMatches(
  fn: string,
  x: unknown,
  kOrOpts?: unknown,
  directionOrOpts?: unknown,
  options?: unknown
): ArrayFindSubscriptsResult {
  const { k, direction, oneBased, order } = parseFindArgs(fn, kOrOpts, directionOrOpts, options);
  const flat = toFlatNd(fn, x);
  const base = oneBased ? 1 : 0;
  const ndim = flat.shape.length;

  // 0-D scalar input: matches MATLAB `find(5) => [1]` (0-based `[0]`) and `find(0) => []`.
  if (ndim === 0) {
    const match = isTruthyElement(flat.data[0]) && (k === undefined || k > 0);
    if (!match) {
      return { coords: [[]], rows: [], cols: [], indices: [], values: [] };
    }
    return {
      coords: [[base]],
      rows: [base],
      cols: [base],
      indices: [base],
      values: [flat.data[0]],
    };
  }

  const total = flat.data.length;
  const emptyCoords: number[][] = Array.from({ length: ndim }, () => []);
  if (total === 0 || k === 0) {
    return { coords: emptyCoords, rows: [], cols: [], indices: [], values: [] };
  }

  const cStrides = rowMajorStrides(flat.shape);
  const indices: number[] = [];
  const values: unknown[] = [];
  const coords: number[][] = Array.from({ length: ndim }, () => []);
  const pos = new Array<number>(ndim).fill(0);

  if (order === 'C') {
    for (let lin = 0; lin < total; lin++) {
      const val = flat.data[lin];
      if (isTruthyElement(val)) {
        indices.push(lin + base);
        values.push(val);
        for (let d = 0; d < ndim; d++) coords[d].push(pos[d] + base);
      }
      for (let d = ndim - 1; d >= 0; d--) {
        pos[d]++;
        if (pos[d] < flat.shape[d]) break;
        pos[d] = 0;
      }
    }
  } else {
    // Column-major (Fortran / MATLAB) traversal: axis 0 varies fastest.
    for (let lin = 0; lin < total; lin++) {
      let cOff = 0;
      for (let d = 0; d < ndim; d++) cOff += pos[d] * cStrides[d];
      const val = flat.data[cOff];
      if (isTruthyElement(val)) {
        indices.push(lin + base);
        values.push(val);
        for (let d = 0; d < ndim; d++) coords[d].push(pos[d] + base);
      }
      for (let d = 0; d < ndim; d++) {
        pos[d]++;
        if (pos[d] < flat.shape[d]) break;
        pos[d] = 0;
      }
    }
  }

  let start = 0;
  let end = indices.length;
  if (k !== undefined && k < indices.length) {
    if (direction === 'first') {
      end = k;
    } else {
      start = indices.length - k;
    }
  }

  const slicedIndices = start === 0 && end === indices.length ? indices : indices.slice(start, end);
  const slicedValues = start === 0 && end === values.length ? values : values.slice(start, end);
  const slicedCoords =
    start === 0 && end === indices.length
      ? coords
      : coords.map((axisArr) => axisArr.slice(start, end));

  const rows = ndim === 1 ? new Array<number>(slicedIndices.length).fill(base) : slicedCoords[0];
  const cols = ndim === 1 ? slicedCoords[0] : slicedCoords[1];

  return {
    coords: slicedCoords,
    rows,
    cols,
    indices: slicedIndices,
    values: slicedValues,
  };
}

/**
 * Find linear indices of nonzero (truthy) elements, matching MATLAB `find`.
 *
 * Defaults to 0-based row-major (`'C'`) linear indices matching JavaScript/MathTS arrays;
 * pass `{ oneBased: true, order: 'F' }` for exact MATLAB 1-based column-major indices.
 * When `direction === 'last'`, the last `k` matching indices are returned in ascending order.
 *
 * @param x - Input scalar, array, TypedArray, Matrix, or Tensor.
 * @param k - Optional non-negative integer limit on returned indices (or an options object).
 * @param direction - `'first'` (default) or `'last'` (or an options object).
 * @param options - Optional `{ oneBased, order }` settings.
 * @returns Array of linear indices of nonzero elements.
 * @throws TypeError if `x` is `null`/`undefined` or `k`/`direction`/`options` has an invalid type.
 * @throws RangeError if `x` is ragged, `k` is negative/non-integer, or `direction`/`order` is invalid.
 */
export function arrayFind(
  x: unknown,
  k?: unknown,
  direction?: unknown,
  options?: unknown
): number[] {
  return collectFindMatches('find', x, k, direction, options).indices;
}

/**
 * Find coordinates, linear indices, and values of nonzero elements, matching MATLAB's
 * multi-output `[row, col, v] = find(X, k, direction)`.
 *
 * @param x - Input scalar, array, TypedArray, Matrix, or Tensor.
 * @param k - Optional non-negative integer limit on returned matches (or an options object).
 * @param direction - `'first'` (default) or `'last'` (or an options object).
 * @param options - Optional `{ oneBased, order }` settings.
 * @returns `{ coords, rows, cols, indices, values }`.
 * @throws TypeError if `x` is `null`/`undefined` or arguments have invalid types.
 * @throws RangeError if `x` is ragged or option values are out of range.
 */
export function findSubscripts(
  x: ArrayOpsInput,
  k?: number | ArrayFindOptions,
  direction?: ArrayFindDirection | ArrayFindOptions,
  options?: ArrayFindOptions
): ArrayFindSubscriptsResult {
  return collectFindMatches('findSubscripts', x, k, direction, options);
}
