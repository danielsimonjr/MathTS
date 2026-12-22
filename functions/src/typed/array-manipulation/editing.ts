/**
 * Element insertion, deletion, appending, row preview (`head`/`tail`), and
 * uniform spacing detection matching NumPy (`append`, `insert`, `delete`) and
 * MATLAB (`head`, `tail`, `isuniform`) (`#1611`).
 */
import { assertAllocSize } from '../../shared/limits.js';
import {
  assertInt,
  assertNonNegInt,
  assertNumber,
  assertOptionalBoolean,
  assertOptionalOptions,
  isNumericTypedArray,
} from '../array-creation/helpers.js';
import { broadcastFlatTo } from './broadcasting.js';
import {
  assertNumericFlat,
  concatFlat,
  fromFlatTensor,
  normalizeArrayAxis,
  permuteFlat,
  shapeSize,
  sliceAxisFlat,
  toFlatTensor,
  type ArrayManipulationInput,
  type ArrayManipulationOutput,
  type FlatTensor,
  type NumericTypedArray,
} from './helpers.js';

/** Options configuring tolerance and step reporting for {@link isuniform}. */
export interface IsUniformOptions {
  /** Custom absolute spacing tolerance (defaults to `4 * Number.EPSILON * max(|v[0]|, |v[n-1]|, |step|)`). */
  readonly tol?: number;
  /** When `true`, return `{ isUniform, step }` instead of a boolean (`step` is `NaN` when not uniform). */
  readonly returnStep?: boolean;
}

/** Detailed uniform-spacing result returned by {@link isuniform} when `returnStep: true`. */
export interface IsUniformResult {
  /** `true` when the vector is uniformly spaced within tolerance. */
  readonly isUniform: boolean;
  /** Uniform spacing step, or `NaN` when `isUniform` is `false`. */
  readonly step: number;
}

/**
 * Append values to the end of an array, matching `numpy.append`.
 *
 * When `axis` is omitted or `null`, both `arr` and `values` are flattened in
 * row-major order and concatenated into a 1-D array. When `axis` is specified,
 * `arr` and `values` must have the same rank and matching non-`axis` extents.
 *
 * @param arr - Base scalar, nested array, TypedArray, matrix, or tensor.
 * @param values - Values to append.
 * @param axis - Optional 0-based axis along which to append (`null`/`undefined` flattens both inputs).
 * @returns Appended nested array.
 * @throws TypeError if `arr`/`values` is `null`/`undefined` or `axis` has an invalid type.
 * @throws RangeError if inputs are ragged, shapes disagree along non-`axis` dims, `axis` is out of bounds, or output exceeds allocation limits.
 */
export function appendArray(
  arr: ArrayManipulationInput,
  values: ArrayManipulationInput,
  axis?: number | null
): ArrayManipulationOutput {
  const ta = toFlatTensor('append', arr);
  const tv = toFlatTensor('append', values);

  if (axis === undefined || axis === null) {
    const total = ta.data.length + tv.data.length;
    assertAllocSize('append', [total]);
    const out = new Array<unknown>(total);
    for (let i = 0; i < ta.data.length; i++) out[i] = ta.data[i];
    for (let i = 0; i < tv.data.length; i++) out[ta.data.length + i] = tv.data[i];
    return fromFlatTensor(out, [total]);
  }

  const ndim = ta.shape.length;
  if (ndim === 0) {
    throw new RangeError('append: zero-dimensional arrays cannot be appended along an axis');
  }
  const normAxis = normalizeArrayAxis('append', axis, ndim, 'axis');
  const out = concatFlat('append', [ta, tv], normAxis);
  return fromFlatTensor(out.data, out.shape);
}

/** Parse an index selector (`number | number[] | boolean[] | NumericTypedArray`) for `insert`/`deleteElements`. */
function parseIndexSpec(
  fn: string,
  obj: unknown,
  axisLen: number,
  allowEndIndex: boolean
): { readonly isScalar: boolean; readonly indices: number[] } {
  const maxValid = allowEndIndex ? axisLen : axisLen - 1;
  const checkIndex = (raw: unknown, label: string): number => {
    const idx = assertInt(fn, label, raw);
    const norm = idx < 0 ? idx + axisLen : idx;
    if (norm < 0 || norm > maxValid) {
      throw new RangeError(`${fn}: index ${idx} is out of bounds for axis with size ${axisLen}`);
    }
    return norm;
  };

  if (typeof obj === 'number') {
    return { isScalar: true, indices: [checkIndex(obj, 'obj')] };
  }

  if (isNumericTypedArray(obj)) {
    const indices = new Array<number>(obj.length);
    for (let i = 0; i < obj.length; i++) {
      indices[i] = checkIndex(obj[i], `obj[${i}]`);
    }
    return { isScalar: false, indices };
  }

  if (Array.isArray(obj)) {
    if (obj.length > 0 && typeof obj[0] === 'boolean') {
      if (obj.length !== axisLen) {
        throw new RangeError(
          `${fn}: boolean index array length (${obj.length}) does not match axis size (${axisLen})`
        );
      }
      const indices: number[] = [];
      for (let i = 0; i < obj.length; i++) {
        if (typeof obj[i] !== 'boolean') {
          throw new TypeError(`${fn}: boolean index array must contain only booleans`);
        }
        if (obj[i]) indices.push(i);
      }
      return { isScalar: false, indices };
    }

    const indices = new Array<number>(obj.length);
    for (let i = 0; i < obj.length; i++) {
      indices[i] = checkIndex(obj[i], `obj[${i}]`);
    }
    return { isScalar: false, indices };
  }

  throw new TypeError(
    `${fn}: obj must be an integer index, an array of integer indices, or a boolean mask`
  );
}

/**
 * Insert `values` along `axis` before the given index or indices, matching
 * `numpy.insert`.
 *
 * When `axis` is omitted or `null`, `arr` is flattened to 1-D before insertion.
 * Supports negative indices, index `N` (append at end), unsorted/duplicate
 * index arrays (stable insertion order), and boolean masks.
 *
 * @param arr - Input scalar, nested array, TypedArray, matrix, or tensor.
 * @param obj - Integer index, array of integer indices, or boolean mask of length `shape[axis]`.
 * @param values - Values to insert (broadcasted to match the target slice shape).
 * @param axis - Optional 0-based axis along which to insert (`null`/`undefined` flattens `arr`).
 * @returns New nested array with `values` inserted.
 * @throws TypeError if arguments have invalid types.
 * @throws RangeError if inputs are ragged, indices/axis are out of bounds, values cannot broadcast, or output exceeds allocation limits.
 */
export function insertArray(
  arr: ArrayManipulationInput,
  obj: number | readonly number[] | readonly boolean[] | NumericTypedArray,
  values: ArrayManipulationInput,
  axis?: number | null
): ArrayManipulationOutput {
  const rawArr = toFlatTensor('insert', arr);
  const valTensor = toFlatTensor('insert', values);

  let target: FlatTensor;
  let normAxis: number;
  if (axis === undefined || axis === null) {
    target = { data: rawArr.data, shape: [rawArr.data.length] };
    normAxis = 0;
  } else {
    const ndim = rawArr.shape.length;
    if (ndim === 0) {
      throw new RangeError('insert: cannot insert along an axis on a 0-D scalar');
    }
    normAxis = normalizeArrayAxis('insert', axis, ndim, 'axis');
    target = rawArr;
  }

  const ndim = target.shape.length;
  const axisLen = target.shape[normAxis];
  const spec = parseIndexSpec('insert', obj, axisLen, true);

  // Single insertion point (scalar index or 1-element index list).
  if (spec.isScalar || spec.indices.length === 1) {
    const idx = spec.indices[0];
    let alignedValues: FlatTensor = valTensor;
    let numNew: number;

    if (spec.isScalar) {
      if (alignedValues.shape.length === 0) {
        numNew = 1;
      } else if (alignedValues.shape.length < ndim) {
        // Prepend leading 1s up to `ndim`, then move axis 0 to `normAxis`.
        const padded = alignedValues.shape.slice();
        while (padded.length < ndim) padded.unshift(1);
        const perm = new Array<number>(ndim);
        let p = 1;
        for (let d = 0; d < ndim; d++) {
          perm[d] = d === normAxis ? 0 : p++;
        }
        alignedValues = permuteFlat({ data: alignedValues.data, shape: padded }, perm);
        numNew = 1;
      } else if (alignedValues.shape.length === ndim) {
        // NumPy scalar-obj rule: move axis 0 of `values` to `normAxis`.
        const perm = new Array<number>(ndim);
        let p = 1;
        for (let d = 0; d < ndim; d++) {
          perm[d] = d === normAxis ? 0 : p++;
        }
        alignedValues = permuteFlat(alignedValues, perm);
        numNew = alignedValues.shape[normAxis];
      } else {
        throw new RangeError(
          `insert: values rank (${alignedValues.shape.length}) exceeds array rank (${ndim})`
        );
      }
    } else {
      // 1-element sequence `[idx]`: values already aligned with `target`.
      if (alignedValues.shape.length === ndim) {
        numNew = alignedValues.shape[normAxis];
      } else if (alignedValues.shape.length < ndim) {
        numNew = 1;
      } else {
        throw new RangeError(
          `insert: values rank (${alignedValues.shape.length}) exceeds array rank (${ndim})`
        );
      }
    }

    const sliceShape = target.shape.slice();
    sliceShape[normAxis] = numNew;
    const broadcasted = broadcastFlatTo('insert', alignedValues, sliceShape);

    const beforePart = sliceAxisFlat(target, normAxis, 0, idx);
    const afterPart = sliceAxisFlat(target, normAxis, idx, axisLen);
    const out = concatFlat('insert', [beforePart, broadcasted, afterPart], normAxis);
    return fromFlatTensor(out.data, out.shape);
  }

  // Multi-index or empty-index sequence: broadcast values to shape with axis length = indices.length.
  const k = spec.indices.length;
  const insertShape = target.shape.slice();
  insertShape[normAxis] = k;
  const broadcasted = broadcastFlatTo('insert', valTensor, insertShape);

  const outShape = target.shape.slice();
  outShape[normAxis] = axisLen + k;
  assertAllocSize('insert', outShape);

  const total = shapeSize(outShape);
  if (total === 0) {
    return fromFlatTensor([], outShape);
  }

  // Group value slots to insert before each original position `0..axisLen`.
  const slotsBefore: number[][] = Array.from({ length: axisLen + 1 }, () => []);
  for (let slot = 0; slot < k; slot++) {
    slotsBefore[spec.indices[slot]].push(slot);
  }

  let outerSize = 1;
  for (let d = 0; d < normAxis; d++) outerSize *= target.shape[d];
  let innerSize = 1;
  for (let d = normAxis + 1; d < ndim; d++) innerSize *= target.shape[d];

  const srcAxisSpan = axisLen * innerSize;
  const valAxisSpan = k * innerSize;
  const outData = new Array<unknown>(total);
  let writeIdx = 0;

  for (let o = 0; o < outerSize; o++) {
    const srcBase = o * srcAxisSpan;
    const valBase = o * valAxisSpan;
    for (let pos = 0; pos <= axisLen; pos++) {
      const slots = slotsBefore[pos];
      for (let s = 0; s < slots.length; s++) {
        const slotBase = valBase + slots[s] * innerSize;
        for (let j = 0; j < innerSize; j++) {
          outData[writeIdx++] = broadcasted.data[slotBase + j];
        }
      }
      if (pos < axisLen) {
        const origBase = srcBase + pos * innerSize;
        for (let j = 0; j < innerSize; j++) {
          outData[writeIdx++] = target.data[origBase + j];
        }
      }
    }
  }

  return fromFlatTensor(outData, outShape);
}

/**
 * Return a new array with sub-arrays along `axis` deleted, matching
 * `numpy.delete` (named `deleteElements` because `delete` is a JavaScript
 * reserved keyword).
 *
 * When `axis` is omitted or `null`, `arr` is flattened to 1-D before deletion.
 * Supports negative indices, duplicate indices (deleted once), and boolean masks.
 *
 * @param arr - Input scalar, nested array, TypedArray, matrix, or tensor.
 * @param obj - Integer index, array of integer indices, or boolean mask of length `shape[axis]`.
 * @param axis - Optional 0-based axis along which to delete (`null`/`undefined` flattens `arr`).
 * @returns New nested array with specified elements/slices removed.
 * @throws TypeError if arguments have invalid types.
 * @throws RangeError if `arr` is ragged or any index/axis is out of bounds.
 */
export function deleteArrayElements(
  arr: ArrayManipulationInput,
  obj: number | readonly number[] | readonly boolean[] | NumericTypedArray,
  axis?: number | null
): ArrayManipulationOutput {
  const rawArr = toFlatTensor('deleteElements', arr);

  let target: FlatTensor;
  let normAxis: number;
  if (axis === undefined || axis === null) {
    target = { data: rawArr.data, shape: [rawArr.data.length] };
    normAxis = 0;
  } else {
    const ndim = rawArr.shape.length;
    if (ndim === 0) {
      throw new RangeError('deleteElements: cannot delete along an axis on a 0-D scalar');
    }
    normAxis = normalizeArrayAxis('deleteElements', axis, ndim, 'axis');
    target = rawArr;
  }

  const ndim = target.shape.length;
  const axisLen = target.shape[normAxis];
  const spec = parseIndexSpec('deleteElements', obj, axisLen, false);
  const removeSet = new Set<number>(spec.indices);

  const keepIndices: number[] = [];
  for (let i = 0; i < axisLen; i++) {
    if (!removeSet.has(i)) keepIndices.push(i);
  }

  const outShape = target.shape.slice();
  outShape[normAxis] = keepIndices.length;
  const total = shapeSize(outShape);
  if (total === 0) {
    return fromFlatTensor([], outShape);
  }

  let outerSize = 1;
  for (let d = 0; d < normAxis; d++) outerSize *= target.shape[d];
  let innerSize = 1;
  for (let d = normAxis + 1; d < ndim; d++) innerSize *= target.shape[d];

  const srcAxisSpan = axisLen * innerSize;
  const outData = new Array<unknown>(total);
  let writeIdx = 0;

  for (let o = 0; o < outerSize; o++) {
    const srcBase = o * srcAxisSpan;
    for (let k = 0; k < keepIndices.length; k++) {
      const sliceBase = srcBase + keepIndices[k] * innerSize;
      for (let j = 0; j < innerSize; j++) {
        outData[writeIdx++] = target.data[sliceBase + j];
      }
    }
  }

  return fromFlatTensor(outData, outShape);
}

/**
 * Return the first `k` rows (or leading slices along axis `0`) of an array,
 * matching MATLAB's `head(A, k)` (default `k = 8`).
 *
 * @param a - Input 1-D, 2-D, or N-D array, TypedArray, matrix, or tensor.
 * @param k - Maximum number of leading rows/elements to return (non-negative integer, default `8`).
 * @returns Nested array with up to `k` slices along axis `0`.
 * @throws TypeError if `a` is `null`/`undefined` or `k` is not a number.
 * @throws RangeError if `a` is 0-D/ragged or `k` is negative/non-integer.
 */
export function head(a: ArrayManipulationInput, k = 8): ArrayManipulationOutput {
  const tensor = toFlatTensor('head', a);
  if (tensor.shape.length === 0) {
    throw new RangeError('head: input must be at least 1-D');
  }
  const count = assertNonNegInt('head', 'k', k);
  const end = Math.min(count, tensor.shape[0]);
  const sliced = sliceAxisFlat(tensor, 0, 0, end);
  return fromFlatTensor(sliced.data, sliced.shape);
}

/**
 * Return the last `k` rows (or trailing slices along axis `0`) of an array,
 * matching MATLAB's `tail(A, k)` (default `k = 8`).
 *
 * @param a - Input 1-D, 2-D, or N-D array, TypedArray, matrix, or tensor.
 * @param k - Maximum number of trailing rows/elements to return (non-negative integer, default `8`).
 * @returns Nested array with up to `k` trailing slices along axis `0`.
 * @throws TypeError if `a` is `null`/`undefined` or `k` is not a number.
 * @throws RangeError if `a` is 0-D/ragged or `k` is negative/non-integer.
 */
export function tail(a: ArrayManipulationInput, k = 8): ArrayManipulationOutput {
  const tensor = toFlatTensor('tail', a);
  if (tensor.shape.length === 0) {
    throw new RangeError('tail: input must be at least 1-D');
  }
  const count = assertNonNegInt('tail', 'k', k);
  const len = tensor.shape[0];
  const start = Math.max(0, len - count);
  const sliced = sliceAxisFlat(tensor, 0, start, len);
  return fromFlatTensor(sliced.data, sliced.shape);
}

/**
 * Determine whether a numeric vector has uniformly spaced elements, matching
 * MATLAB's `isuniform(v)`.
 *
 * Returns `false` for scalars, vectors with fewer than 2 elements, or vectors
 * containing `NaN` or `±Infinity`. Accepts 1-D vectors as well as row (`1 × n`)
 * and column (`n × 1`) matrices. Pass `{ returnStep: true }` to receive
 * `{ isUniform, step }` (where `step` is `NaN` when non-uniform).
 *
 * @param v - Numeric vector (1-D array, TypedArray, or `1 × n` / `n × 1` matrix/tensor).
 * @param options - Optional `{ tol, returnStep }` settings.
 * @returns `boolean` by default, or {@link IsUniformResult} when `options.returnStep` is `true`.
 * @throws TypeError if `v` is `null`/`undefined`, contains non-numeric elements, or `options` is invalid.
 * @throws RangeError if `v` is ragged, is a non-vector matrix (`ndim > 1` with >1 non-singleton dims), or `tol` is negative/NaN.
 */
export function isuniform(v: ArrayManipulationInput): boolean;
export function isuniform(
  v: ArrayManipulationInput,
  options: IsUniformOptions & { readonly returnStep: true }
): IsUniformResult;
export function isuniform(
  v: ArrayManipulationInput,
  options?: IsUniformOptions & { readonly returnStep?: false }
): boolean;
export function isuniform(
  v: ArrayManipulationInput,
  options?: IsUniformOptions
): boolean | IsUniformResult;
export function isuniform(
  v: ArrayManipulationInput,
  options?: IsUniformOptions
): boolean | IsUniformResult {
  const tensor = toFlatTensor('isuniform', v);
  const opts = assertOptionalOptions('isuniform', options);
  const returnStep = assertOptionalBoolean('isuniform', 'returnStep', opts?.returnStep, false);

  let customTol: number | undefined;
  if (opts?.tol !== undefined) {
    const t = assertNumber('isuniform', 'tol', opts.tol);
    if (Number.isNaN(t) || t < 0) {
      throw new RangeError(`isuniform: option tol must be a non-negative number (got ${t})`);
    }
    customTol = t;
  }

  // Validate vector shape: 0-D scalar, 1-D, or 2-D row/column vector (`1×n` or `n×1`).
  const nonSingletonDims = tensor.shape.filter((d) => d > 1).length;
  if (tensor.shape.length > 2 || nonSingletonDims > 1) {
    throw new RangeError(
      `isuniform: input must be a vector (got shape [${tensor.shape.join(', ')}])`
    );
  }

  const nums = assertNumericFlat('isuniform', tensor.data);
  const n = nums.length;
  if (n < 2) {
    return returnStep ? { isUniform: false, step: Number.NaN } : false;
  }

  for (let i = 0; i < n; i++) {
    if (!Number.isFinite(nums[i])) {
      return returnStep ? { isUniform: false, step: Number.NaN } : false;
    }
  }

  const first = nums[0];
  const last = nums[n - 1];
  const step = (last - first) / (n - 1);
  if (!Number.isFinite(step)) {
    return returnStep ? { isUniform: false, step: Number.NaN } : false;
  }

  const maxScale = Math.max(Math.abs(first), Math.abs(last), Math.abs(step));
  const tol = customTol ?? 4 * Number.EPSILON * maxScale;

  for (let i = 1; i < n - 1; i++) {
    const expected = first + i * step;
    if (Math.abs(nums[i] - expected) > tol) {
      return returnStep ? { isUniform: false, step: Number.NaN } : false;
    }
  }

  return returnStep ? { isUniform: true, step } : true;
}
