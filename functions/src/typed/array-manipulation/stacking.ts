/**
 * Array joining, concatenation, and stacking utilities matching NumPy
 * (`concatenate` / `concat`, `hstack`, `vstack`, `dstack`, `column_stack`, `stack`)
 * and MATLAB (`cat`, `horzcat`, `vertcat`) (`#1611`).
 *
 * MathJS-compatible `concat` remains untouched; {@link concatenate} provides the
 * NumPy `concat`/`concatenate` surface including `axis = null` flattening.
 * {@link cat} uses MathTS 0-based axes (subtract `1` from MATLAB 1-based `dim`).
 */
import { assertAllocSize } from '../../shared/limits.js';
import { assertInt } from '../array-creation/helpers.js';
import {
  assertArraySequence,
  concatFlat,
  fromFlatTensor,
  normalizeArrayAxis,
  toFlatTensor,
  type ArrayManipulationInput,
  type ArrayManipulationOutput,
  type FlatTensor,
} from './helpers.js';

/**
 * Join a sequence of arrays along an existing axis (or flatten when `axis === null`),
 * matching `numpy.concatenate` / `numpy.concat`.
 *
 * @param arrays - Non-empty sequence of array-like inputs.
 * @param axis - 0-based concatenation axis (default `0`, negative allowed), or `null` to flatten all inputs into 1-D.
 * @returns Concatenated nested array.
 * @throws TypeError if `arrays` is not an array, any element is `null`/`undefined`, or `axis` has an invalid type.
 * @throws RangeError if `arrays` is empty, inputs are ragged/0-D (when `axis !== null`), shapes mismatch, or output exceeds allocation limits.
 */
export function concatenate(
  arrays: readonly ArrayManipulationInput[],
  axis: number | null = 0
): ArrayManipulationOutput {
  const list = assertArraySequence('concatenate', arrays);
  const tensors = list.map((item) => toFlatTensor('concatenate', item));

  if (axis === null) {
    let total = 0;
    for (let i = 0; i < tensors.length; i++) total += tensors[i].data.length;
    assertAllocSize('concatenate', [total]);
    const out = new Array<unknown>(total);
    let pos = 0;
    for (let i = 0; i < tensors.length; i++) {
      const d = tensors[i].data;
      for (let j = 0; j < d.length; j++) out[pos++] = d[j];
    }
    return fromFlatTensor(out, [total]);
  }

  const ndim = tensors[0].shape.length;
  if (ndim === 0) {
    throw new RangeError('concatenate: zero-dimensional arrays cannot be concatenated');
  }
  const normAxis = normalizeArrayAxis('concatenate', axis, ndim, 'axis');
  const out = concatFlat('concatenate', tensors, normAxis);
  return fromFlatTensor(out.data, out.shape);
}

/**
 * Concatenate arrays along a 0-based `axis` with MATLAB-style dimension-first
 * argument order and trailing-singleton promotion, matching MATLAB's `cat(dim, A, B, ...)`.
 *
 * Subtract `1` from MATLAB's 1-based `dim` when porting MATLAB code (e.g.
 * MATLAB `cat(3, A, B)` corresponds to `cat(2, A, B)`). When `axis >= maxNdim`,
 * inputs are promoted by appending trailing dimensions of length `1`.
 *
 * @param axis - 0-based concatenation dimension (negative indices normalize against `max(1, maxNdim)`).
 * @param arrays - One or more array-like inputs to concatenate.
 * @returns Concatenated nested array.
 * @throws TypeError if `axis` is not a number or any input is `null`/`undefined`.
 * @throws RangeError if no arrays are supplied, inputs are ragged, non-concatenation dimensions disagree, or output exceeds allocation limits.
 */
export function cat(
  axis: number,
  ...arrays: readonly ArrayManipulationInput[]
): ArrayManipulationOutput {
  const rawAxis = assertInt('cat', 'axis', axis);
  if (arrays.length === 0) {
    throw new RangeError('cat: need at least one array to concatenate');
  }
  const tensors = arrays.map((item) => toFlatTensor('cat', item));
  let maxNdim = 1;
  for (let i = 0; i < tensors.length; i++) {
    if (tensors[i].shape.length > maxNdim) maxNdim = tensors[i].shape.length;
  }

  let targetAxis: number;
  let targetNdim: number;
  if (rawAxis < 0) {
    targetAxis = normalizeArrayAxis('cat', rawAxis, maxNdim, 'axis');
    targetNdim = maxNdim;
  } else {
    targetAxis = rawAxis;
    targetNdim = Math.max(maxNdim, rawAxis + 1);
    if (targetNdim > 64) {
      throw new RangeError(`cat: target dimensionality (${targetNdim}) exceeds maximum 64`);
    }
  }

  const promoted: FlatTensor[] = tensors.map((t) => {
    if (t.shape.length === targetNdim) return t;
    const padded = t.shape.slice();
    while (padded.length < targetNdim) padded.push(1);
    return { data: t.data, shape: padded };
  });

  const out = concatFlat('cat', promoted, targetAxis);
  return fromFlatTensor(out.data, out.shape);
}

/**
 * Stack arrays in sequence horizontally (column-wise), matching `numpy.hstack`.
 *
 * 0-D scalars are promoted to 1-D. If the first promoted array is 1-D, joins
 * along axis `0`; otherwise joins along axis `1`.
 *
 * @param arrays - Non-empty sequence of array-like inputs.
 * @returns Horizontally stacked nested array.
 * @throws TypeError if `arrays` is not an array or any element is `null`/`undefined`.
 * @throws RangeError if `arrays` is empty, inputs are ragged/incompatible, or output exceeds allocation limits.
 */
export function hstack(arrays: readonly ArrayManipulationInput[]): ArrayManipulationOutput {
  const list = assertArraySequence('hstack', arrays);
  const promoted: FlatTensor[] = list.map((item) => {
    const t = toFlatTensor('hstack', item);
    return t.shape.length === 0 ? { data: t.data, shape: [1] } : t;
  });
  const axis = promoted[0].shape.length === 1 ? 0 : 1;
  const out = concatFlat('hstack', promoted, axis);
  return fromFlatTensor(out.data, out.shape);
}

/**
 * Stack arrays in sequence vertically (row-wise), matching `numpy.vstack`.
 *
 * Promotes 0-D inputs to `[1, 1]` and 1-D inputs of length `n` to `[1, n]`,
 * then concatenates along axis `0`.
 *
 * @param arrays - Non-empty sequence of array-like inputs.
 * @returns Vertically stacked nested array (at least 2-D).
 * @throws TypeError if `arrays` is not an array or any element is `null`/`undefined`.
 * @throws RangeError if `arrays` is empty, inputs are ragged/incompatible, or output exceeds allocation limits.
 */
export function vstack(arrays: readonly ArrayManipulationInput[]): ArrayManipulationOutput {
  const list = assertArraySequence('vstack', arrays);
  const promoted: FlatTensor[] = list.map((item) => {
    const t = toFlatTensor('vstack', item);
    if (t.shape.length === 0) return { data: t.data, shape: [1, 1] };
    if (t.shape.length === 1) return { data: t.data, shape: [1, t.shape[0]] };
    return t;
  });
  const out = concatFlat('vstack', promoted, 0);
  return fromFlatTensor(out.data, out.shape);
}

/**
 * Stack arrays in sequence depth-wise (along axis `2`), matching `numpy.dstack`.
 *
 * Promotes 0-D to `[1, 1, 1]`, 1-D `[n]` to `[1, n, 1]`, and 2-D `[m, n]` to
 * `[m, n, 1]`, then concatenates along axis `2`.
 *
 * @param arrays - Non-empty sequence of array-like inputs.
 * @returns Depth-stacked nested array (at least 3-D).
 * @throws TypeError if `arrays` is not an array or any element is `null`/`undefined`.
 * @throws RangeError if `arrays` is empty, inputs are ragged/incompatible, or output exceeds allocation limits.
 */
export function dstack(arrays: readonly ArrayManipulationInput[]): ArrayManipulationOutput {
  const list = assertArraySequence('dstack', arrays);
  const promoted: FlatTensor[] = list.map((item) => {
    const t = toFlatTensor('dstack', item);
    if (t.shape.length === 0) return { data: t.data, shape: [1, 1, 1] };
    if (t.shape.length === 1) return { data: t.data, shape: [1, t.shape[0], 1] };
    if (t.shape.length === 2) return { data: t.data, shape: [t.shape[0], t.shape[1], 1] };
    return t;
  });
  const out = concatFlat('dstack', promoted, 2);
  return fromFlatTensor(out.data, out.shape);
}

/**
 * Concatenate arrays horizontally with variadic arguments, matching MATLAB's
 * `horzcat(A, B, ...)`.
 *
 * Joins 0-D/1-D inputs along axis `0` and 2-D/N-D inputs along axis `1`.
 *
 * @param arrays - One or more array-like inputs.
 * @returns Horizontally concatenated nested array.
 * @throws TypeError if any input is `null` or `undefined`.
 * @throws RangeError if no inputs are provided, inputs are ragged/incompatible, or output exceeds allocation limits.
 */
export function horzcat(...arrays: readonly ArrayManipulationInput[]): ArrayManipulationOutput {
  if (arrays.length === 0) {
    throw new RangeError('horzcat: need at least one array');
  }
  return hstack(arrays);
}

/**
 * Concatenate arrays vertically with variadic arguments, matching MATLAB's
 * `vertcat(A, B, ...)`.
 *
 * Promotes 0-D/1-D inputs to 2-D rows and joins along axis `0`.
 *
 * @param arrays - One or more array-like inputs.
 * @returns Vertically concatenated nested array (at least 2-D).
 * @throws TypeError if any input is `null` or `undefined`.
 * @throws RangeError if no inputs are provided, inputs are ragged/incompatible, or output exceeds allocation limits.
 */
export function vertcat(...arrays: readonly ArrayManipulationInput[]): ArrayManipulationOutput {
  if (arrays.length === 0) {
    throw new RangeError('vertcat: need at least one array');
  }
  return vstack(arrays);
}

/**
 * Stack 1-D arrays as columns into a 2-D array (and join 2-D/N-D arrays along
 * axis `1`), matching `numpy.column_stack`.
 *
 * Unlike `matrixFromColumns` (1-D vectors only), accepts any mix of 0-D, 1-D,
 * 2-D, and higher-dimensional inputs with matching non-column shapes.
 *
 * @param arrays - Non-empty sequence of array-like inputs.
 * @returns Stacked nested array with columns joined along axis `1`.
 * @throws TypeError if `arrays` is not an array or any element is `null`/`undefined`.
 * @throws RangeError if `arrays` is empty, inputs are ragged/incompatible, or output exceeds allocation limits.
 */
export function columnStack(arrays: readonly ArrayManipulationInput[]): ArrayManipulationOutput {
  const list = assertArraySequence('columnStack', arrays);
  const promoted: FlatTensor[] = list.map((item) => {
    const t = toFlatTensor('columnStack', item);
    if (t.shape.length === 0) return { data: t.data, shape: [1, 1] };
    if (t.shape.length === 1) return { data: t.data, shape: [t.shape[0], 1] };
    return t;
  });
  const out = concatFlat('columnStack', promoted, 1);
  return fromFlatTensor(out.data, out.shape);
}

/**
 * Join a sequence of equally shaped arrays along a **new** axis, matching
 * `numpy.stack`.
 *
 * All input arrays must have the exact same shape. The output has rank
 * `ndim + 1`, with `axis` validated in `[-(ndim + 1), ndim]`.
 *
 * @param arrays - Non-empty sequence of equally shaped array-like inputs.
 * @param axis - 0-based position of the new axis in the output shape (default `0`).
 * @returns Stacked nested array with `outShape[axis] === arrays.length`.
 * @throws TypeError if `arrays` is not an array, any input is `null`/`undefined`, or `axis` is not a number.
 * @throws RangeError if `arrays` is empty, shapes differ, `axis` is out of bounds, or output exceeds allocation limits.
 */
export function stack(
  arrays: readonly ArrayManipulationInput[],
  axis = 0
): ArrayManipulationOutput {
  const list = assertArraySequence('stack', arrays);
  const tensors = list.map((item) => toFlatTensor('stack', item));
  const baseShape = tensors[0].shape;
  const ndim = baseShape.length;

  for (let i = 1; i < tensors.length; i++) {
    const s = tensors[i].shape;
    if (s.length !== ndim || s.some((d, idx) => d !== baseShape[idx])) {
      throw new RangeError(
        `stack: all input arrays must have the same shape (got [${baseShape.join(', ')}] and [${s.join(', ')}])`
      );
    }
  }

  const outNdim = ndim + 1;
  const normAxis = normalizeArrayAxis('stack', axis, outNdim, 'axis');

  const expanded: FlatTensor[] = tensors.map((t) => {
    const s = t.shape.slice();
    s.splice(normAxis, 0, 1);
    return { data: t.data, shape: s };
  });

  const out = concatFlat('stack', expanded, normAxis);
  return fromFlatTensor(out.data, out.shape);
}
