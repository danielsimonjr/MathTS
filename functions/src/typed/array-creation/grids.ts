/**
 * Coordinate grid builders matching NumPy (`meshgrid`, `indices`, `fromfunction`)
 * and MATLAB (`ndgrid`) conventions (`#1604`).
 */
import { assertAllocSize } from '../../shared/limits.js';
import {
  assertNonNegInt,
  assertOptionalBoolean,
  assertOptionalOptions,
  assertShape,
  buildFromCoords,
  flattenNumbers,
  isNumericTypedArray,
  isOptionsRecord,
  type ArrayCreationInput,
  type NestedValues,
} from './helpers.js';

/** Axis ordering convention for {@link meshgrid}: Cartesian `'xy'` or matrix `'ij'`. */
export type MeshgridIndexing = 'xy' | 'ij';

/** Options controlling axis ordering and sparsity for {@link meshgrid}. */
export interface MeshgridOptions {
  /** Axis ordering: `'xy'` (default, swaps first two axes) or `'ij'` (matrix indexing). */
  readonly indexing?: MeshgridIndexing;
  /** When `true`, return sparse 1-D broadcastable coordinate grids. Defaults to `false`. */
  readonly sparse?: boolean;
}

/** Options controlling sparsity for {@link indices}. */
export interface IndicesOptions {
  /** When `true`, return sparse coordinate arrays with singleton non-varying axes. Defaults to `false`. */
  readonly sparse?: boolean;
}

/** Build a single N-D coordinate array where values vary along `varyingAxis`. */
function buildAxisGrid(
  outShape: readonly number[],
  varyingAxis: number,
  values: readonly number[]
): NestedValues<number> {
  return buildFromCoords(outShape, (...coords) => values[coords[varyingAxis]]);
}

/**
 * Return coordinate arrays from coordinate vectors, matching `numpy.meshgrid`.
 *
 * For 1-D vectors `x_0, ..., x_{k-1}` of lengths `N_0, ..., N_{k-1}`:
 * - With `indexing: 'xy'` (default) and `k >= 2`, all dense output grids have shape
 *   `(N_1, N_0, N_2, ..., N_{k-1})` (the first two axes are swapped).
 * - With `indexing: 'ij'`, all dense output grids have shape `(N_0, N_1, ..., N_{k-1})`.
 * - With `sparse: true`, the `m`-th output grid has shape `(1, ..., N_m, ..., 1)`.
 *
 * @param args - Zero or more 1-D coordinate vectors, optionally followed by {@link MeshgridOptions}.
 * @returns Array of coordinate grids (one per input vector).
 * @throws TypeError if any coordinate input is non-numeric or options have invalid types.
 * @throws RangeError if `indexing` is neither `'xy'` nor `'ij'`, or output size exceeds allocation limits.
 */
export function meshgrid(
  ...args: readonly (ArrayCreationInput | MeshgridOptions)[]
): NestedValues<number>[] {
  let options: Record<string, unknown> | undefined;
  let vectorCount = args.length;

  if (args.length > 0 && isOptionsRecord(args[args.length - 1])) {
    options = assertOptionalOptions('meshgrid', args[args.length - 1]);
    vectorCount = args.length - 1;
  }

  let indexing: MeshgridIndexing = 'xy';
  if (options?.indexing !== undefined) {
    if (typeof options.indexing !== 'string') {
      throw new TypeError("meshgrid: option indexing must be 'xy' or 'ij'");
    }
    if (options.indexing !== 'xy' && options.indexing !== 'ij') {
      throw new RangeError(
        `meshgrid: invalid indexing '${options.indexing}'; expected 'xy' or 'ij'`
      );
    }
    indexing = options.indexing;
  }
  const sparse = assertOptionalBoolean('meshgrid', 'sparse', options?.sparse, false);

  if (vectorCount === 0) return [];

  const vectors: number[][] = new Array<number[]>(vectorCount);
  for (let i = 0; i < vectorCount; i++) {
    vectors[i] = flattenNumbers('meshgrid', args[i]);
  }

  if (vectorCount === 1) {
    assertAllocSize('meshgrid', [vectors[0].length]);
    return [vectors[0].slice()];
  }

  const outShape = vectors.map((v) => v.length);
  if (indexing === 'xy') {
    const tmp = outShape[0];
    outShape[0] = outShape[1];
    outShape[1] = tmp;
  }

  if (sparse) {
    for (let i = 0; i < vectorCount; i++) {
      assertAllocSize('meshgrid', [vectors[i].length]);
    }
  } else {
    assertAllocSize('meshgrid', [vectorCount, ...outShape]);
  }

  const grids: NestedValues<number>[] = new Array<NestedValues<number>>(vectorCount);
  for (let m = 0; m < vectorCount; m++) {
    const axis = indexing === 'xy' ? (m === 0 ? 1 : m === 1 ? 0 : m) : m;
    if (sparse) {
      const sparseShape = new Array<number>(vectorCount).fill(1);
      sparseShape[axis] = vectors[m].length;
      grids[m] = buildAxisGrid(sparseShape, axis, vectors[m]);
    } else {
      grids[m] = buildAxisGrid(outShape, axis, vectors[m]);
    }
  }
  return grids;
}

/**
 * Return N-D rectangular coordinate grids in matrix (`'ij'`) indexing order,
 * matching MATLAB's `ndgrid`.
 *
 * Equivalent to `meshgrid(...arrays, { indexing: 'ij' })`.
 *
 * @param arrays - Zero or more 1-D coordinate vectors.
 * @returns Array of coordinate grids in `'ij'` axis order.
 * @throws TypeError if any coordinate input is non-numeric.
 * @throws RangeError if the resulting grid exceeds allocation limits.
 */
export function ndgrid(...arrays: readonly ArrayCreationInput[]): NestedValues<number>[] {
  return meshgrid(...arrays, { indexing: 'ij' });
}

/**
 * Return an array representing the indices of a grid, matching `numpy.indices`.
 *
 * For `dimensions = [d_0, d_1, ..., d_{k-1}]`:
 * - When `sparse` is `false` (default), returns a length-`k` array where entry `m`
 *   has shape `dimensions` and value `i_m` at index `(i_0, ..., i_{k-1})`.
 * - When `sparse` is `true`, returns a length-`k` array where entry `m` has shape
 *   `(1, ..., d_m, ..., 1)` with values `0 .. d_m - 1`.
 *
 * @param dimensions - Sequence of non-negative integer axis sizes.
 * @param options - Optional `{ sparse }` setting (defaults to `{ sparse: false }`).
 * @returns Grid index arrays, one per dimension.
 * @throws TypeError if `dimensions` is not an array/TypedArray of numbers or `options` is invalid.
 * @throws RangeError if any dimension is negative/non-integer or output exceeds allocation limits.
 */
export function indices(
  dimensions: readonly number[] | Float64Array | Int32Array,
  options?: IndicesOptions
): NestedValues<number>[] {
  if (!Array.isArray(dimensions) && !isNumericTypedArray(dimensions)) {
    throw new TypeError('indices: dimensions must be an array of non-negative integers');
  }
  const opts = assertOptionalOptions('indices', options);
  const sparse = assertOptionalBoolean('indices', 'sparse', opts?.sparse, false);

  const ndim = dimensions.length;
  const dims = new Array<number>(ndim);
  for (let i = 0; i < ndim; i++) {
    dims[i] = assertNonNegInt('indices', `dimensions[${i}]`, dimensions[i]);
  }

  if (ndim === 0) return [];

  if (sparse) {
    for (let i = 0; i < ndim; i++) {
      assertAllocSize('indices', [dims[i]]);
    }
  } else {
    assertAllocSize('indices', [ndim, ...dims]);
  }

  const out: NestedValues<number>[] = new Array<NestedValues<number>>(ndim);
  for (let axis = 0; axis < ndim; axis++) {
    const axisValues = new Array<number>(dims[axis]);
    for (let j = 0; j < dims[axis]; j++) {
      axisValues[j] = j;
    }
    if (sparse) {
      const sparseShape = new Array<number>(ndim).fill(1);
      sparseShape[axis] = dims[axis];
      out[axis] = buildAxisGrid(sparseShape, axis, axisValues);
    } else {
      out[axis] = buildAxisGrid(dims, axis, axisValues);
    }
  }
  return out;
}

/**
 * Construct an array by executing a function over every coordinate index,
 * matching `numpy.fromfunction`.
 *
 * Unlike `matrixFromFunction(size, idx => ...)` (which passes an index array),
 * `fromfunction(fn, shape)` takes `(fn, shape)` in NumPy argument order and
 * passes each coordinate index as a separate numeric argument `fn(i_0, i_1, ...)`.
 *
 * @param fn - Callback invoked with `(i_0, i_1, ...)` for each entry.
 * @param shape - Output shape as a single non-negative integer or array of non-negative integers.
 * @returns Nested array of shape `shape` populated with `fn` return values (or scalar for `shape = []`).
 * @throws TypeError if `fn` is not a function or `shape` has invalid types.
 * @throws RangeError if any dimension is negative/non-integer or `shape` exceeds allocation limits.
 */
export function fromfunction<T>(
  fn: (...coords: number[]) => T,
  shape: number | readonly number[]
): NestedValues<T> {
  if (typeof fn !== 'function') {
    throw new TypeError('fromfunction: first argument must be a function');
  }
  const dims = assertShape('fromfunction', shape);
  return buildFromCoords(dims, fn);
}
