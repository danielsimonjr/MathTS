import {
  isUnaryCollectionCallback,
  DimensionError,
  arraySize,
  validate,
  validateIndex,
} from '@danielsimonjr/mathts-core/internal';
import { callbackArity } from '@danielsimonjr/mathts-core/factory-substrate';
import { mathTyped } from '@danielsimonjr/mathts-core';
import type { BridgeDenseMatrix } from './dense-bridge.js';
import type { BridgeSparseMatrix } from './sparse-bridge.js';

/** Check both row indices before a dense or sparse row swap. */
export function validateRowSwap(i: number, j: number, size: number[]): void {
  if (!Number.isInteger(i) || !Number.isInteger(j)) {
    throw new Error('Row index must be positive integers');
  }
  if (size.length !== 2) {
    throw new Error('Only two dimensional matrix is supported');
  }
  validateIndex(i, size[0]);
  validateIndex(j, size[0]);
}

/** The subset of the mathjs `Index` API the bridge matrices consume. */
export interface MatrixIndexLike {
  isScalar(): boolean;
  size(): number[];
  dimension(dim: number): unknown;
}

/** The indices that one dimension of a mathjs `Index` selects. */
export interface IndexSelector {
  /** The selected indices, in order. */
  sel: number[];
  /** True when the Index gave this dimension as a number: the result has no axis for it. */
  scalar: boolean;
}

/**
 * Resolve a mathjs `Index` object to the list of selected indices per dimension.
 * Each dimension selector is a scalar number → `[n]` (marked `scalar`), or a Range /
 * ImmutableDenseMatrix (has `.toArray()`) → its index list.
 */
export function matrixIndexSelectors(index: MatrixIndexLike): IndexSelector[] {
  const nDims = index.size().length;
  const out: IndexSelector[] = [];
  for (let d = 0; d < nDims; d++) {
    const sel = index.dimension(d);
    if (typeof sel === 'number') {
      out.push({ sel: [sel], scalar: true });
    } else if (sel && typeof (sel as { toArray?: () => number[] }).toArray === 'function') {
      out.push({ sel: (sel as { toArray(): number[] }).toArray(), scalar: false });
    } else {
      out.push({ sel: [Number(sel)], scalar: true });
    }
  }
  return out;
}

/** Check each selected index against the length of its axis. */
export function validateIndexSelection(dimensions: IndexSelector[], size: number[]): void {
  for (let axis = 0; axis < dimensions.length; axis++) {
    const { sel } = dimensions[axis];
    if (sel.length === 0) continue;
    let min = sel[0];
    let max = sel[0];
    for (const index of sel) {
      // A negative index is reported below with the axis length, as mathjs does
      // (`IndexError(index, length)`); only the integer test runs here.
      if (!(index < 0)) validateIndex(index);
      if (index < min) min = index;
      if (index > max) max = index;
    }
    validateIndex(min, size[axis]);
    validateIndex(max, size[axis]);
  }
}

/**
 * Adapt a callback so it is invoked with as many arguments as it can accept —
 * the mathjs callback contract. Typed functions (e.g. compiled expression
 * lambdas, signature 'any,any') reject surplus arguments, so probe the widest
 * arity they resolve. A plain function gets as many arguments as it has parameters,
 * and a default value counts (`function.length` stops at the first one, so
 * `(a, s = 1) => a` gets the index as `s`, as in mathjs). A function with a rest parameter,
 * a function with no parameter and a function with three or more parameters receive
 * every argument. So does a function whose source cannot be read.
 */
export function _adaptCallbackArity(
  callback: (...args: unknown[]) => unknown
): (...args: unknown[]) => unknown {
  if (isUnaryCollectionCallback(callback)) return (value: unknown) => callback(value);
  const t = mathTyped as unknown as {
    isTypedFunction(fn: unknown): boolean;
    resolve(fn: unknown, args: unknown[]): unknown;
  };
  if (t.isTypedFunction(callback)) {
    let arity: number | undefined;
    return (...args: unknown[]) => {
      if (arity === undefined) {
        for (let k = args.length; k >= 1; k--) {
          if (t.resolve(callback, args.slice(0, k))) {
            arity = k;
            break;
          }
        }
        if (arity === undefined) arity = args.length; // let typed report the real mismatch
      }
      return callback(...args.slice(0, arity));
    };
  }
  const { count, rest } = callbackArity(callback);
  if (rest === false && count >= 1 && count < 3) {
    return (...args: unknown[]) => callback(...args.slice(0, count));
  }
  return callback;
}

/**
 * The diagonal index `k` as an integer number, as in mathjs. A BigNumber becomes a number.
 * @throws TypeError when `k` is not an integer
 */
export function diagonalIndex(k: unknown): number {
  const n = typeof k === 'number' ? k : Number((k as { valueOf(): unknown }).valueOf());
  if (!Number.isInteger(n)) throw new TypeError('The parameter k must be an integer number');
  return n;
}

/** Compat matrices are not on this class's prototype chain. `instanceof` still has to see them. */
export function acceptOwned(flag: string, field: string) {
  return function (this: unknown, value: unknown): boolean {
    if (Function.prototype[Symbol.hasInstance].call(this, value)) return true;
    const owned = value as Record<string, unknown> | null;
    return owned != null && owned[flag] === true && Array.isArray(owned[field]);
  };
}

/** True when `value` is a matrix: the flag that both bridge classes define. */
function isMatrixValue(value: unknown): value is { toArray(): unknown } {
  return (
    typeof value === 'object' &&
    value !== null &&
    (value as { isMatrix?: unknown }).isMatrix === true
  );
}

/**
 * `validate` of core (every row has the size of the first one) with one more result: it returns
 * true, and stops, when an element of the data is a matrix. The data is not checked then; the
 * caller unwraps the matrices and validates the result. A number leaf costs one `typeof` test.
 * @throws DimensionError as `validate` does
 */
export function validateFindMatrix(data: unknown[], size: number[]): boolean {
  if (size.length === 0) {
    validate(data, size);
    return false;
  }
  return validateLevel(data, size, 0);
}

function validateLevel(array: unknown[], size: number[], dim: number): boolean {
  const len = array.length;
  if (len !== size[dim]) {
    if (hasMatrixElement(array)) return true;
    throw new DimensionError(len, size[dim]);
  }
  if (dim === size.length - 1) return validateLeaves(array, size);
  for (let i = 0; i < len; i++) {
    const child = array[i];
    if (!Array.isArray(child)) {
      if (isMatrixValue(child)) return true;
      throw new DimensionError(size.length - 1, size.length, '<');
    }
    if (validateLevel(child, size, dim + 1)) return true;
  }
  return false;
}

/**
 * The last dimension: none of the elements may be an array. The loop is a function of its own, so
 * the engine reads the numbers of a numeric array without boxing them (about 2 times faster).
 */
function validateLeaves(array: unknown[], size: number[]): boolean {
  for (let i = 0; i < array.length; i++) {
    const child = array[i];
    // A number is the common leaf. The engine folds this test for a numeric array, so the loop
    // costs the same as the plain `validate` (measured, 500 x 500: the test `typeof child ===
    // 'object'` first was 1.4 times slower).
    if (typeof child === 'number') continue;
    if (Array.isArray(child)) throw new DimensionError(size.length + 1, size.length, '>');
    if (isMatrixValue(child)) return true;
  }
  return false;
}

/** True when an element of the nested array `data`, at any level, is a matrix. */
export function hasMatrixElement(data: unknown[]): boolean {
  for (let i = 0; i < data.length; i++) {
    const value = data[i];
    if (Array.isArray(value) ? hasMatrixElement(value) : isMatrixValue(value)) return true;
  }
  return false;
}

/** `data` with every matrix, at any level, replaced by its nested array. */
export function unwrapNestedMatrices(data: unknown): unknown {
  if (isMatrixValue(data)) return unwrapNestedMatrices(data.toArray());
  return Array.isArray(data) ? data.map(unwrapNestedMatrices) : data;
}

/** A short type name for an error message: null, number, BigNumber, Complex, ... */
export function typeName(x: unknown): string {
  if (x === null) return 'null';
  if (typeof x === 'object') return (x as object).constructor?.name ?? 'Object';
  return typeof x;
}

/**
 * A copy of nested data that has `axes` axes. The values are not copied. A level that is
 * not an array (ragged data) is kept as a value.
 */
export function copyAxes(data: unknown, axes: number): unknown {
  if (!Array.isArray(data)) return data;
  return axes <= 1 ? data.slice() : data.map((sub) => copyAxes(sub, axes - 1));
}

/**
 * Call `fn(value, index)` for every value of nested data that has `axes` axes, in row-major
 * order, and return the results in the same nested shape. `index` has one entry per axis.
 * A level that is not an array (ragged data) is passed to `fn` as a value.
 */
export function walkAxes(
  data: unknown[],
  axes: number,
  index: number[],
  fn: (value: unknown, index: number[]) => unknown
): unknown[] {
  if (axes > 1) {
    return data.map((sub, i) =>
      Array.isArray(sub) ? walkAxes(sub, axes - 1, [...index, i], fn) : fn(sub, [...index, i])
    );
  }
  // The last axis. A literal index for 1 and 2 axes keeps the cost per value low.
  if (index.length === 0) return data.map((value, i) => fn(value, [i]));
  if (index.length === 1) {
    const row = index[0];
    return data.map((value, j) => fn(value, [row, j]));
  }
  return data.map((value, i) => fn(value, [...index, i]));
}

/** As `walkAxes`, but it keeps no results. */
export function eachAxes(
  data: unknown[],
  axes: number,
  index: number[],
  fn: (value: unknown, index: number[]) => void
): void {
  for (let i = 0; i < data.length; i++) {
    const sub = data[i];
    if (axes > 1 && Array.isArray(sub)) eachAxes(sub, axes - 1, [...index, i], fn);
    else if (index.length === 0) fn(sub, [i]);
    else if (index.length === 1) fn(sub, [index[0], i]);
    else fn(sub, [...index, i]);
  }
}

/**
 * A size argument as a list of numbers, as the mathjs `resize` methods read it: an Array, or a
 * matrix of lengths (a one-column matrix gives one length per row).
 * @throws TypeError when the size is not an Array or a matrix
 */
export function sizeList(size: unknown): number[] {
  const list = isBridgeMatrix(size) ? (size.valueOf() as unknown[]) : size;
  if (!Array.isArray(list)) throw new TypeError('Array or Matrix expected');
  return list.map((v) => (Array.isArray(v) && v.length === 1 ? v[0] : v)) as number[];
}

/** A size as mathjs prints it in an error: `[2, 2, 1]`. */
export function formatSize(size: number[]): string {
  return '[' + size.join(', ') + ']';
}

/** The size of a nested array, one entry per axis. */
export function inferSize(data: unknown[]): number[] {
  // `[[[]], [[]]]` is 2x1x0, as in mathjs.
  return arraySize(data);
}

/** Both classes use this predicate. The sparse module binds it after both classes exist. */
export let isBridgeMatrix: (x: unknown) => x is BridgeDenseMatrix | BridgeSparseMatrix;

/** Bind the predicate without importing either constructor at runtime. */
export function registerBridgeCheck(check: typeof isBridgeMatrix): void {
  isBridgeMatrix = check;
}
