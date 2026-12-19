/**
 * Cold array utilities (mathjs-derived): size/validate/reshape/resize/squeeze,
 * safe map/forEach/filter/join, broadcast, deep map/forEach, and friends.
 *
 * Bucket B slice 2 canonical — consolidated from the near-identical duplicate
 * copies `expression/src/utils/array.ts` (1038 lines, 31 exports) and
 * `functions/src/utils/array.ts` (1029 lines, 30 exports). Proven equivalent
 * per-function via the fast-check property harness before the redirect — see
 * `functions/tests/shared/dedup-bucketB-equivalence.test.ts`.
 *
 * KNOWN DIVERGENCE: `initial()` existed ONLY in expression's copy (dead code
 * there too — unused outside its own definition). Moved here and re-exported
 * from `expression/src/utils/array.ts`'s shim only (functions never had it —
 * the shim's back-compat surface matched each package's ORIGINAL export list,
 * not an invented new one). That shim was deleted in #2757 PR #33; expression
 * imports from `@danielsimonjr/mathts-core/internal` directly.
 *
 * `IndexError`/`DimensionError` are thrown from here via `../error/IndexError.js`
 * / `../error/DimensionError.js` — internal-only copies scoped to this file (see
 * their headers); the packages' own `error/IndexError.ts` / `error/DimensionError.ts`
 * remain untouched and are a FUTURE dedup slice, not this one.
 */
import { isInteger } from '../numeric/number.js';
import {
  isNumber,
  isBigNumber,
  isArray,
  isString,
  Index,
  Matrix,
  IndexDimension,
} from '../type-guards/is.js';
import { format } from '../text-format/string.js';
import { DimensionError } from '../error/DimensionError.js';
import { IndexError } from '../error/IndexError.js';
import { deepStrictEqual } from './object.js';
import { NATIVE_MATRIX_BRAND } from '../types/type-marker.js';

// Type definitions
/**
 * A value of type T, or an array of such values nested to any depth.
 */
export type NestedArray<T> = T | NestedArray<T>[];

// Type for objects with value and identifier properties
/**
 * A value paired with a numeric identifier.
 *
 * `identify` sets `identifier` to the count of equal values that come
 * directly before this value in the sorted input. The first value of each run has identifier 0.
 */
export interface IdentifiedValue<T> {
  value: T;
  identifier: number;
}

/**
 * Calculate the size of a multi dimensional array.
 * This function checks the size of the first entry, it does not validate
 * whether all dimensions match. (use function `validate` for that)
 * @param x
 * @return size
 */
export function arraySize<T>(x: NestedArray<T>): number[] {
  const s: number[] = [];

  let current: NestedArray<T> = x;
  while (Array.isArray(current)) {
    s.push(current.length);
    current = current[0];
  }

  return s;
}

function isDimension(x: unknown): x is number {
  return typeof x === 'number' && Number.isInteger(x) && x >= 0;
}

/**
 * Size that a matrix object reports for itself. The nested array of a matrix does not carry
 * the size of an empty matrix: `toArray()` of a 0 x 3 matrix is `[]`, and `arraySize([])` is
 * `[0]`. A caller that needs the true size reads it from the matrix with this function.
 *
 * The function reads, in this order: the `size()` method (the MathJS contract; it returns the size
 * array), the logical shape of a native matrix, the `size` property of a matrix of this repository (`{ rows, cols }`), and the numeric
 * `rows` and `cols` properties. A `rows` or `cols` that is not a number (a method) is not read.
 *
 * @param m - Any value.
 * @returns A new size array, or `undefined` when `m` reports no valid size.
 */
export function matrixSize(m: unknown): number[] | undefined {
  if (typeof m !== 'object' || m === null) return undefined;
  const { size, rows, cols } = m as { size?: unknown; rows?: unknown; cols?: unknown };
  if (typeof size === 'function') {
    const reported: unknown = size.call(m);
    return Array.isArray(reported) && reported.every(isDimension) ? reported.slice() : undefined;
  }
  if ((m as Record<symbol, unknown>)[NATIVE_MATRIX_BRAND] === true) {
    const shape = (m as { shape?: unknown }).shape;
    if (Array.isArray(shape) && shape.every(isDimension)) return shape.slice();
  }
  if (typeof size === 'object' && size !== null) {
    const dims = size as { rows?: unknown; cols?: unknown };
    return isDimension(dims.rows) && isDimension(dims.cols) ? [dims.rows, dims.cols] : undefined;
  }
  return isDimension(rows) && isDimension(cols) ? [rows, cols] : undefined;
}

/**
 * Tells if a size is the size of a 2-D matrix with a zero axis (0 x n or n x 0). The nested data
 * of such a matrix is `[]` or a list of empty rows, so it does not show the size; a caller builds
 * the result from the size alone.
 *
 * @param size - A size array, or `null` or `undefined` for a value with no size.
 * @returns `true` when the size has two entries and one of them is 0.
 */
export function isEmpty2DSize(size: readonly number[] | null | undefined): boolean {
  return size != null && size.length === 2 && (size[0] === 0 || size[1] === 0);
}

/**
 * Recursively validate whether each element in a multi dimensional array
 * has a size corresponding to the provided size array.
 * @param array - Array to be validated
 * @param size - Array with the size of each dimension
 * @param dim - Current dimension
 * @throws DimensionError
 * @private
 */
function _validate<T>(array: T[], size: number[], dim: number): void {
  let i: number;
  const len = array.length;

  if (len !== size[dim]) {
    throw new DimensionError(len, size[dim]);
  }

  if (dim < size.length - 1) {
    // recursively validate each child array
    const dimNext = dim + 1;
    for (i = 0; i < len; i++) {
      const child = array[i];
      if (!Array.isArray(child)) {
        throw new DimensionError(size.length - 1, size.length, '<');
      }
      _validate(child, size, dimNext);
    }
  } else {
    // last dimension. none of the children may be an array
    for (i = 0; i < len; i++) {
      if (Array.isArray(array[i])) {
        throw new DimensionError(size.length + 1, size.length, '>');
      }
    }
  }
}

/**
 * Validate whether each element in a multi dimensional array has
 * a size corresponding to the provided size array.
 * @param array - Array to be validated
 * @param size - Array with the size of each dimension
 * @throws DimensionError
 */
export function validate<T>(array: NestedArray<T>, size: number[]): void {
  const isScalar = size.length === 0;
  if (isScalar) {
    // scalar
    if (Array.isArray(array)) {
      throw new DimensionError(array.length, 0);
    }
  } else {
    // array
    _validate(array as T[], size, 0);
  }
}

/**
 * Validate whether the source of the index matches the size of the Array
 * @param value - Array to be validated
 * @param index - Index with the source information to validate
 * @throws DimensionError
 */
export function validateIndexSourceSize(value: unknown[] | Matrix, index: Index): void {
  const valueSize = (value as Matrix).isMatrix ? (value as Matrix)._size! : arraySize(value);
  const sourceSize = index._sourceSize!;
  // checks if the source size is not null and matches the valueSize
  sourceSize.forEach((sourceDim, i) => {
    if (sourceDim !== null && sourceDim !== valueSize[i]) {
      throw new DimensionError(sourceDim, valueSize[i]);
    }
  });
}

/**
 * Test whether index is an integer number with index >= 0 and index < length
 * when length is provided
 * @param index - Zero-based index
 * @param length - Optional. Length of the array
 */
export function validateIndex(index: number | undefined, length?: number): void {
  if (index !== undefined) {
    if (!isNumber(index) || !isInteger(index)) {
      throw new TypeError('Index must be an integer (value: ' + index + ')');
    }
    if (index < 0 || (typeof length === 'number' && index >= length)) {
      throw new IndexError(index, length);
    }
  }
}

/**
 * Test if an index has empty values
 * @param index - Zero-based index
 */
export function isEmptyIndex(index: Index): boolean {
  for (let i = 0; i < index._dimensions.length; ++i) {
    const dimension: IndexDimension | string = index._dimensions[i];
    if (isString(dimension)) {
      if (dimension.length === 0) {
        return true;
      }
    } else {
      const dim = dimension as IndexDimension;
      if (dim._data && isArray(dim._data)) {
        if (dim._size[0] === 0) {
          return true;
        }
      } else if (dim.isRange) {
        if (dim.start === dim.end) {
          return true;
        }
      }
    }
  }
  return false;
}

/**
 * Resize a multi dimensional array. The resized array is returned.
 * @param array - Array to be resized
 * @param size - Array with the size of each dimension
 * @param defaultValue - Optional. Default is 0. Value to be filled in new entries,
 *                              zero by default. Specify for example `null`,
 *                              to clearly see entries that are not explicitly
 *                              set.
 * @return array         The resized array
 */
export function resize<T = unknown>(
  array: T | T[] | NestedArray<T>,
  size: number[],
  defaultValue?: T
): NestedArray<T> {
  // check the type of the arguments
  if (!Array.isArray(size)) {
    throw new TypeError('Array expected');
  }
  if (size.length === 0) {
    throw new Error('Resizing to scalar is not supported');
  }

  // check whether size contains positive integers
  size.forEach(function (value) {
    if (!isNumber(value) || !isInteger(value) || value < 0) {
      throw new TypeError(
        'Invalid size, must contain positive integers ' + '(size: ' + format(size, {}) + ')'
      );
    }
  });

  // convert number to an array
  let arr: NestedArray<T> = array;
  if (isNumber(array) || isBigNumber(array)) {
    arr = [array];
  }

  // recursively resize the array
  const _defaultValue = defaultValue !== undefined ? defaultValue : 0;
  _resize<T | 0>(arr as NestedArray<T>[], size, 0, _defaultValue);

  return arr;
}

/**
 * Recursively resize a multi dimensional array
 * @param array - Array to be resized
 * @param size - Array with the size of each dimension
 * @param dim - Current dimension
 * @param defaultValue - Optional. Value to be filled in new entries,
 *                              undefined by default.
 * @private
 */
function _resize<T>(array: NestedArray<T>[], size: number[], dim: number, defaultValue: T): void {
  let i: number;
  let elem: NestedArray<T>[];
  const oldLen = array.length;
  const newLen = size[dim];
  const minLen = Math.min(oldLen, newLen);

  // apply new length
  array.length = newLen;

  if (dim < size.length - 1) {
    // non-last dimension
    const dimNext = dim + 1;

    // resize existing child arrays
    for (i = 0; i < minLen; i++) {
      // resize child array
      let current = array[i];
      if (!Array.isArray(current)) {
        current = [current] as NestedArray<T>[]; // add a dimension
        array[i] = current as NestedArray<T>;
      }
      _resize(current as NestedArray<T>[], size, dimNext, defaultValue);
    }

    // create new child arrays
    for (i = minLen; i < newLen; i++) {
      // get child array
      elem = [];
      array[i] = elem as NestedArray<T>;

      // resize new child array
      _resize(elem, size, dimNext, defaultValue);
    }
  } else {
    // last dimension

    // remove dimensions of existing values
    for (i = 0; i < minLen; i++) {
      let value = array[i];
      while (Array.isArray(value)) {
        value = value[0];
      }
      array[i] = value;
    }

    // fill new elements with the default value
    for (i = minLen; i < newLen; i++) {
      array[i] = defaultValue;
    }
  }
}

/**
 * Re-shape a multi dimensional array to fit the specified dimensions
 * @param array - Array to be reshaped
 * @param sizes - List of sizes for each dimension
 * @returns Array whose data has been formatted to fit the
 *                                specified dimensions
 *
 * @throws DimensionError If the product of the new dimension sizes does
 *                                not equal that of the old ones
 */
export function reshape<T = unknown>(array: NestedArray<T>, sizes: number[]): NestedArray<T> {
  if (!Array.isArray(array) || !Array.isArray(sizes)) {
    throw new TypeError('Array expected');
  }

  const flatArray = flatten<T>(array, true);
  const currentLength = flatArray.length;

  if (sizes.length === 0) {
    throw new DimensionError(0, currentLength, '!=');
  }

  const processedSizes = processSizesWildcard(sizes, currentLength);
  const newLength = product(processedSizes);
  if (currentLength !== newLength) {
    throw new DimensionError(newLength, currentLength, '!=');
  }

  try {
    return _reshape(flatArray, processedSizes);
  } catch (e) {
    if (e instanceof DimensionError) {
      const dimErr = new DimensionError(newLength, currentLength, '!=');
      dimErr.cause = e;
      throw dimErr;
    }
    throw e;
  }
}

/**
 * Replaces the wildcard -1 in the sizes array.
 * @param sizes - List of sizes for each dimension. At most one wildcard.
 * @param currentLength - Number of elements in the array.
 * @throws Error If more than one wildcard or unable to replace it.
 * @returns The sizes array with wildcard replaced.
 */
export function processSizesWildcard(sizes: number[], currentLength: number): number[] {
  const newLength = product(sizes);
  const processedSizes = sizes.slice();
  const WILDCARD = -1;
  const wildCardIndex = sizes.indexOf(WILDCARD);

  const isMoreThanOneWildcard = sizes.indexOf(WILDCARD, wildCardIndex + 1) >= 0;
  if (isMoreThanOneWildcard) {
    throw new Error('More than one wildcard in sizes');
  }

  const hasWildcard = wildCardIndex >= 0;
  const canReplaceWildcard = currentLength % newLength === 0;

  if (hasWildcard) {
    if (canReplaceWildcard) {
      processedSizes[wildCardIndex] = -currentLength / newLength;
    } else {
      throw new Error(
        'Could not replace wildcard, since ' + currentLength + ' is no multiple of ' + -newLength
      );
    }
  }
  return processedSizes;
}

/**
 * Computes the product of all array elements.
 * @param array - Array of factors
 * @returns Product of all elements
 */
function product(array: number[]): number {
  return array.reduce((prev, curr) => prev * curr, 1);
}

/**
 * Iteratively re-shape a multi dimensional array to fit the specified dimensions
 * @param array - Array to be reshaped
 * @param sizes - List of sizes for each dimension
 * @returns Array whose data has been formatted to fit the
 *                                specified dimensions
 */

function _reshape<T>(array: T[], sizes: number[]): NestedArray<T> {
  // testing if there are enough elements for the requested shape
  let tmpArray: NestedArray<T>[] = array;
  let tmpArray2: NestedArray<T>[][];

  // for each dimension starting by the last one and ignoring the first one
  for (let sizeIndex = sizes.length - 1; sizeIndex > 0; sizeIndex--) {
    const size = sizes[sizeIndex];
    tmpArray2 = [];

    // aggregate the elements of the current tmpArray in elements of the requested size
    const length = tmpArray.length / size;
    for (let i = 0; i < length; i++) {
      tmpArray2.push(tmpArray.slice(i * size, (i + 1) * size));
    }
    // set it as the new tmpArray for the next loop turn or for return
    tmpArray = tmpArray2;
  }

  return tmpArray as NestedArray<T>;
}

/**
 * Squeeze a multi dimensional array
 * @param array
 * @param size - Optional.
 * @returns returns the array itself
 */
export function squeeze<T>(array: NestedArray<T>, size?: number[]): T | NestedArray<T> {
  const s = size || arraySize(array);

  let arr: NestedArray<T> = array;

  // squeeze outer dimensions
  while (Array.isArray(arr) && arr.length === 1) {
    arr = arr[0];
    s.shift();
  }

  // find the first dimension to be squeezed
  let dims = s.length;
  while (s[dims - 1] === 1) {
    dims--;
  }

  // squeeze inner dimensions
  if (dims < s.length) {
    arr = _squeeze(arr, dims, 0);
    s.length = dims;
  }

  return arr;
}

/**
 * Recursively squeeze a multi dimensional array
 * @param array
 * @param dims - Required number of dimensions
 * @param dim - Current dimension
 * @returns Returns the squeezed array
 * @private
 */
function _squeeze<T>(array: NestedArray<T>, dims: number, dim: number): NestedArray<T> {
  if (dim < dims) {
    const next = dim + 1;
    const arr = array as NestedArray<T>[];
    for (let i = 0, ii = arr.length; i < ii; i++) {
      arr[i] = _squeeze(arr[i], dims, next);
    }
    return arr;
  } else {
    let result: NestedArray<T> = array;
    while (Array.isArray(result)) {
      result = result[0];
    }
    return result;
  }
}

/**
 * Unsqueeze a multi dimensional array: add dimensions when missing
 *
 * Parameter `size` will be mutated to match the new, unsqueezed matrix size.
 *
 * @param array
 * @param dims - Desired number of dimensions of the array
 * @param outer - Optional. Number of outer dimensions to be added
 * @param size - Optional. Current size of array.
 * @returns returns the array itself
 * @private
 */
export function unsqueeze<T>(
  array: NestedArray<T>,
  dims: number,
  outer?: number,
  size?: number[]
): NestedArray<T> {
  const s = size || arraySize(array);

  let arr: NestedArray<T> = array;

  // unsqueeze outer dimensions
  if (outer) {
    for (let i = 0; i < outer; i++) {
      arr = [arr];
      s.unshift(1);
    }
  }

  // unsqueeze inner dimensions
  arr = _unsqueeze(arr, dims, 0);
  while (s.length < dims) {
    s.push(1);
  }

  return arr;
}

/**
 * Recursively unsqueeze a multi dimensional array
 * @param array
 * @param dims - Required number of dimensions
 * @param dim - Current dimension
 * @returns Returns the unsqueezed array
 * @private
 */
function _unsqueeze<T>(array: NestedArray<T>, dims: number, dim: number): NestedArray<T> {
  if (Array.isArray(array)) {
    const next = dim + 1;
    const arr = array as NestedArray<T>[];
    for (let i = 0, ii = arr.length; i < ii; i++) {
      arr[i] = _unsqueeze(arr[i], dims, next);
    }
    return arr;
  } else {
    let result: NestedArray<T> = array;
    for (let d = dim; d < dims; d++) {
      result = [result];
    }
    return result;
  }
}

/**
 * Flatten a multi dimensional array, put all elements in a one dimensional
 * array
 * @param array - A multi dimensional array
 * @param isRectangular - Optional. If the array is rectangular (not jagged)
 * @return The flattened array or the original scalar.
 */
export function flatten<T>(array: NestedArray<T>[], isRectangular?: boolean): T[];
export function flatten<T>(array: T, isRectangular?: boolean): T;
export function flatten<T>(array: NestedArray<T>, isRectangular: boolean = false): T | T[] {
  if (!Array.isArray(array)) {
    // if not an array, return as is
    return array;
  }
  if (typeof isRectangular !== 'boolean') {
    throw new TypeError('Boolean expected for second argument of flatten');
  }
  const flat: T[] = [];

  if (isRectangular) {
    _flattenRectangular(array);
  } else {
    _flatten(array);
  }

  return flat;

  function _flatten(arr: NestedArray<T>[]): void {
    for (let i = 0; i < arr.length; i++) {
      const item = arr[i];
      if (Array.isArray(item)) {
        _flatten(item);
      } else {
        flat.push(item as T);
      }
    }
  }

  function _flattenRectangular(arr: NestedArray<T>[]): void {
    if (Array.isArray(arr[0])) {
      for (let i = 0; i < arr.length; i++) {
        _flattenRectangular(arr[i] as NestedArray<T>[]);
      }
    } else {
      for (let i = 0; i < arr.length; i++) {
        flat.push(arr[i] as T);
      }
    }
  }
}

/**
 * A safe map
 * @param array
 * @param callback
 */
export function map<T, U>(array: T[], callback: (value: T, index: number, array: T[]) => U): U[] {
  // `Array.prototype.map.call` types its result as `unknown[]`; the callback
  // returns `U`, so the mapped array is `U[]`.
  return Array.prototype.map.call(array, callback) as U[];
}

/**
 * A safe forEach
 * @param array
 * @param callback
 */
export function forEach<T>(
  array: T[],
  callback: (value: T, index: number, array: T[]) => void
): void {
  Array.prototype.forEach.call(array, callback);
}

/**
 * A safe filter
 * @param array
 * @param callback
 */
export function filter<T>(
  array: T[],
  callback: (value: T, index: number, array: T[]) => boolean
): T[] {
  if (arraySize(array).length !== 1) {
    throw new Error('Only one dimensional matrices supported');
  }

  return Array.prototype.filter.call(array, callback);
}

/**
 * Filter values in an array given a regular expression
 * @param array
 * @param regexp
 * @return Returns the filtered array
 * @private
 */
export function filterRegExp(array: string[], regexp: RegExp): string[] {
  if (arraySize(array).length !== 1) {
    throw new Error('Only one dimensional matrices supported');
  }

  return Array.prototype.filter.call(array, (entry: string) => regexp.test(entry));
}

/**
 * A safe join
 * @param array
 * @param separator
 */
export function join<T>(array: T[], separator: string): string {
  return Array.prototype.join.call(array, separator);
}

/**
 * Assign a numeric identifier to every element of a sorted array
 * @param a - An array
 * @return An array of objects containing the original value and its identifier
 */
export function identify<T>(a: T[]): IdentifiedValue<T>[] {
  if (!Array.isArray(a)) {
    throw new TypeError('Array input expected');
  }

  if (a.length === 0) {
    return [];
  }

  const b: IdentifiedValue<T>[] = [];
  let count = 0;
  b[0] = { value: a[0], identifier: 0 };
  for (let i = 1; i < a.length; i++) {
    if (a[i] === a[i - 1]) {
      count++;
    } else {
      count = 0;
    }
    b.push({ value: a[i], identifier: count });
  }
  return b;
}

/**
 * Remove the numeric identifier from the elements
 * @param a - An array
 * @return An array of values without identifiers
 */
export function generalize<T>(a: IdentifiedValue<T>[]): T[] {
  if (!Array.isArray(a)) {
    throw new TypeError('Array input expected');
  }

  if (a.length === 0) {
    return [];
  }

  const b: T[] = [];
  for (let i = 0; i < a.length; i++) {
    b.push(a[i].value);
  }
  return b;
}

/**
 * Check the datatype of a given object
 * This is a low level implementation that should only be used by
 * parent Matrix classes such as SparseMatrix or DenseMatrix
 * This method does not validate Array Matrix shape
 * @param array
 * @param typeOf - Callback function to use to determine the type of a value
 * @return
 */
export function getArrayDataType(
  array: unknown[],
  typeOf: (value: unknown) => string
): string | undefined {
  let type: string | undefined; // to hold type info
  let length = 0; // to hold length value to ensure it has consistent sizes

  for (let i = 0; i < array.length; i++) {
    const item = array[i];
    const isArray = Array.isArray(item);

    // Saving the target matrix row size
    if (i === 0 && isArray) {
      length = item.length;
    }

    // If the current item is an array but the length does not equal the targetVectorSize
    if (isArray && item.length !== length) {
      return undefined;
    }

    const itemType = isArray
      ? getArrayDataType(item, typeOf) // recurse into a nested array
      : typeOf(item);

    if (type === undefined) {
      type = itemType; // first item
    } else if (type !== itemType) {
      return 'mixed';
    } else {
      // we're good, everything has the same type so far
    }
  }

  return type;
}

/**
 * Return the last item from an array
 * @param array
 * @returns
 */
export function last<T>(array: T[]): T {
  return array[array.length - 1];
}

/**
 * Get all but the last element of array.
 *
 * KNOWN DIVERGENCE (Bucket B slice 2): only `expression/src/utils/array.ts` had
 * this; `functions/src/utils/array.ts` never defined it, and it was dead code
 * even in expression (unused outside its own definition). It was re-exported
 * from expression's shim only (deleted in #2757 PR #33) — see the module header.
 * @param array
 * @returns
 */
export function initial<T>(array: T[]): T[] {
  return array.slice(0, array.length - 1);
}

/**
 * Recursively concatenate two matrices.
 * The contents of the matrices are not cloned.
 * @param a - Multi dimensional array
 * @param b - Multi dimensional array
 * @param concatDim - The dimension on which to concatenate (zero-based)
 * @param dim - The current dim (zero-based)
 * @return c            The concatenated matrix
 * @private
 */
function concatRecursive<T>(
  a: NestedArray<T>[],
  b: NestedArray<T>[],
  concatDim: number,
  dim: number
): NestedArray<T>[] {
  if (dim < concatDim) {
    // recurse into next dimension
    if (a.length !== b.length) {
      throw new DimensionError(a.length, b.length);
    }

    const c: NestedArray<T>[] = [];
    for (let i = 0; i < a.length; i++) {
      c[i] = concatRecursive(
        a[i] as NestedArray<T>[],
        b[i] as NestedArray<T>[],
        concatDim,
        dim + 1
      );
    }
    return c;
  } else {
    // concatenate this dimension
    return a.concat(b);
  }
}

/**
 * Concatenates many arrays in the specified direction
 *
 * With one array, the function returns that array without a copy.
 *
 * @param args - All the arrays to concatenate, then the dimension on which to concatenate (zero-based) as the last element
 * @returns
 * @throws Error when `args` contains no array.
 */
export function concat<T>(...args: [...NestedArray<T>[], number]): NestedArray<T>[] {
  const arrays = Array.prototype.slice.call(args, 0, -1) as NestedArray<T>[][];
  const concatDim = Array.prototype.slice.call(args, -1)[0] as number;

  if (arrays.length === 1) {
    return arrays[0];
  }
  if (arrays.length > 1) {
    return arrays.slice(1).reduce(function (A: NestedArray<T>[], B: NestedArray<T>[]) {
      return concatRecursive(A, B, concatDim, 0);
    }, arrays[0]);
  } else {
    throw new Error('Wrong number of arguments in function concat');
  }
}

/**
 * Receives two or more sizes and gets the broadcasted size for both.
 * @param  sizes - Sizes to broadcast together
 * @returns The broadcasted size
 */
export function broadcastSizes(...sizes: number[][]): number[] {
  const dimensions = sizes.map((s) => s.length);
  const N = Math.max(...dimensions);
  const sizeMax = new Array(N).fill(null);
  // check for every size
  for (let i = 0; i < sizes.length; i++) {
    const size = sizes[i];
    const dim = dimensions[i];
    for (let j = 0; j < dim; j++) {
      const n = N - dim + j;
      if (size[j] > sizeMax[n]) {
        sizeMax[n] = size[j];
      }
    }
  }
  for (let i = 0; i < sizes.length; i++) {
    checkBroadcastingRules(sizes[i], sizeMax);
  }
  return sizeMax;
}

/**
 * Checks if it's possible to broadcast a size to another size
 * @param size - The size of the array to check
 * @param toSize - The size of the array to validate if it can be broadcasted to
 */
export function checkBroadcastingRules(size: number[], toSize: number[]): void {
  const N = toSize.length;
  const dim = size.length;
  for (let j = 0; j < dim; j++) {
    const n = N - dim + j;
    if ((size[j] < toSize[n] && size[j] > 1) || size[j] > toSize[n]) {
      throw new Error(
        `shape mismatch: mismatch is found in arg with shape (${size}) not possible to broadcast dimension ${dim} with size ${size[j]} to size ${toSize[n]}`
      );
    }
  }
}

/**
 * Broadcasts a single array to a certain size
 * @param array - Array to be broadcasted
 * @param toSize - Size to broadcast the array
 * @returns The broadcasted array
 */
export function broadcastTo<T>(array: NestedArray<T>, toSize: number[]): NestedArray<T> {
  let Asize = arraySize(array);
  if (deepStrictEqual(Asize, toSize)) {
    return array;
  }
  checkBroadcastingRules(Asize, toSize);
  const broadcastedSize = broadcastSizes(Asize, toSize);
  const N = broadcastedSize.length;
  const paddedSize = [...Array(N - Asize.length).fill(1), ...Asize];

  let A: NestedArray<T> = clone(array as T[]) as NestedArray<T>;
  // reshape A if needed to make it ready for concat
  if (Asize.length < N) {
    A = reshape(A, paddedSize);
    Asize = arraySize(A);
  }

  // stretches the array on each dimension to make it the same size as index
  for (let dim = 0; dim < N; dim++) {
    if (Asize[dim] < broadcastedSize[dim]) {
      A = stretch(A, broadcastedSize[dim], dim);
      Asize = arraySize(A);
    }
  }
  return A;
}

/**
 * Broadcasts arrays and returns the broadcasted arrays in an array
 * @param  arrays
 * @returns The broadcasted arrays or the single input unchanged.
 */
export function broadcastArrays<T>(array: T): T;
export function broadcastArrays<T>(...arrays: NestedArray<T>[]): NestedArray<T>[];
export function broadcastArrays<T>(...arrays: NestedArray<T>[]): NestedArray<T> {
  if (arrays.length === 0) {
    throw new Error('Insufficient number of arguments in function broadcastArrays');
  }
  if (arrays.length === 1) {
    return arrays[0];
  }
  const sizes = arrays.map(function (array) {
    return arraySize(array);
  });
  const broadcastedSize = broadcastSizes(...sizes);
  const broadcastedArrays: NestedArray<T>[] = [];
  arrays.forEach(function (array) {
    broadcastedArrays.push(broadcastTo(array, broadcastedSize));
  });
  return broadcastedArrays;
}

/**
 * Stretches a matrix up to a certain size in a certain dimension
 * @param arrayToStretch
 * @param sizeToStretch
 * @param dimToStretch
 * @returns The stretched array
 */
export function stretch<T>(
  arrayToStretch: NestedArray<T>,
  sizeToStretch: number,
  dimToStretch: number
): NestedArray<T> {
  return concat(...Array(sizeToStretch).fill(arrayToStretch), dimToStretch);
}

/**
 * Retrieves a single element from an array given an index.
 *
 * @param array - The array from which to retrieve the value.
 * @param index - An array of indices specifying the position of the desired element in each dimension.
 * @returns - The value at the specified position in the array.
 *
 * @example
 * const arr = [[[1, 2], [3, 4]], [[5, 6], [7, 8]]];
 * const index = [1, 0, 1];
 * console.log(get(arr, index)); // 6
 */
export function get<T>(array: NestedArray<T>, index: number[]): T {
  if (!Array.isArray(array)) {
    throw new Error('Array expected');
  }
  const size = arraySize(array);
  if (index.length !== size.length) {
    throw new DimensionError(index.length, size.length);
  }
  for (let x = 0; x < index.length; x++) {
    validateIndex(index[x], size[x]);
  }
  return index.reduce((acc: NestedArray<T>, curr) => (acc as NestedArray<T>[])[curr], array) as T;
}

/**
 * Recursively maps over each element of nested array using a provided callback function.
 *
 * @param array - The array to be mapped.
 * @param callback - The function to execute on each element, taking three arguments:
 *   - `value` (any): The current element being processed in the array.
 *   - `index` (Array<number>): The index of the current element being processed in the array.
 *   - `array` (Array): The array `deepMap` was called upon.
 * @param skipIndex - Optional. Default is false. If true, the callback function is called with only the value.
 * @returns A new array with each element being the result of the callback function.
 */
export function deepMap<T, U>(
  array: NestedArray<T>,
  callback: ((value: T, index: number[], array: NestedArray<T>) => U) | ((value: T) => U),
  skipIndex: boolean = false
): NestedArray<U> {
  if (Array.isArray(array) && array.length === 0) {
    return [];
  }

  if (skipIndex) {
    return recursiveMap(array) as NestedArray<U>;
  }
  const index: number[] = [];

  return recursiveMapWithIndex(array, 0) as NestedArray<U>;

  function recursiveMapWithIndex(value: NestedArray<T>, depth: number): NestedArray<U> {
    if (Array.isArray(value)) {
      const N = value.length;
      const result: NestedArray<U>[] = Array(N);
      for (let i = 0; i < N; i++) {
        index[depth] = i;
        result[i] = recursiveMapWithIndex(value[i], depth + 1);
      }
      return result;
    } else {
      return (callback as (value: T, index: number[], array: NestedArray<T>) => U)(
        value as T,
        index.slice(0, depth),
        array
      );
    }
  }

  function recursiveMap(value: NestedArray<T>): NestedArray<U> {
    if (Array.isArray(value)) {
      const N = value.length;
      const result: NestedArray<U>[] = Array(N);
      for (let i = 0; i < N; i++) {
        result[i] = recursiveMap(value[i]);
      }
      return result;
    } else {
      return (callback as (value: T) => U)(value as T);
    }
  }
}

/**
 * Recursively iterates over each element in a multi-dimensional array and applies a callback function.
 *
 * @param array - The multi-dimensional array to iterate over.
 * @param callback - The function to execute for each element. It receives three arguments:
 *   - {any} value: The current element being processed in the array.
 *   - {Array<number>} index: The index of the current element in each dimension.
 *   - {Array} array: The original array being processed.
 * @param skipIndex - Optional. Default is false. If true, the callback function is called with only the value.
 */
export function deepForEach<T>(
  array: NestedArray<T>,
  callback: ((value: T, index: number[], array: NestedArray<T>) => void) | ((value: T) => void),
  skipIndex: boolean = false
): void {
  if (Array.isArray(array) && array.length === 0) {
    return;
  }

  if (skipIndex) {
    recursiveForEach(array);
    return;
  }
  const index: number[] = [];
  recursiveForEachWithIndex(array, 0);

  function recursiveForEachWithIndex(value: NestedArray<T>, depth: number): void {
    if (Array.isArray(value)) {
      const N = value.length;
      for (let i = 0; i < N; i++) {
        index[depth] = i;
        recursiveForEachWithIndex(value[i], depth + 1);
      }
    } else {
      (callback as (value: T, index: number[], array: NestedArray<T>) => void)(
        value as T,
        index.slice(0, depth),
        array
      );
    }
  }

  function recursiveForEach(value: NestedArray<T>): void {
    if (Array.isArray(value)) {
      const N = value.length;
      for (let i = 0; i < N; i++) {
        recursiveForEach(value[i]);
      }
    } else {
      (callback as (value: T) => void)(value as T);
    }
  }
}

/**
 * Deep clones a multidimensional array
 * @param array
 * @returns cloned array
 */
export function clone<T>(array: T[]): T[] {
  return Object.assign([], array);
}
