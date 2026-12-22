/**
 * N-ary broadcasting, implicit singleton expansion, and in-place masked copy
 * matching NumPy (`broadcast_shapes`, `broadcast_to`, `broadcast_arrays`, `copyto`)
 * and MATLAB (`bsxfun`) (`#1611`).
 */
import { assertAllocSize } from '../../shared/limits.js';
import {
  assertOptionalOptions,
  inferPlainShape,
  isNumericTypedArray,
  isOptionsRecord,
  type NestedValues,
} from '../array-creation/helpers.js';
import {
  computeStrides,
  fromFlatTensor,
  parseShapeArg,
  shapeSize,
  toFlatTensor,
  type ArrayManipulationInput,
  type ArrayManipulationOutput,
  type FlatTensor,
  type NumericTypedArray,
} from './helpers.js';

/** Options controlling masked element assignment for {@link copyto}. */
export interface CopytoOptions {
  /** Boolean or numeric mask broadcasted to `dst`'s shape; only truthy positions are overwritten. */
  readonly where?: ArrayManipulationInput;
}

/** Compute the NumPy broadcasted shape of zero or more validated dimension vectors. */
export function broadcastShapeList(fn: string, shapes: readonly (readonly number[])[]): number[] {
  if (shapes.length === 0) {
    return [];
  }
  let maxNdim = 0;
  for (let i = 0; i < shapes.length; i++) {
    if (shapes[i].length > maxNdim) maxNdim = shapes[i].length;
  }
  const result = new Array<number>(maxNdim).fill(1);
  for (let i = 0; i < shapes.length; i++) {
    const s = shapes[i];
    const offset = maxNdim - s.length;
    for (let j = 0; j < s.length; j++) {
      const dim = s[j];
      const targetIdx = offset + j;
      const cur = result[targetIdx];
      if (cur === 1) {
        result[targetIdx] = dim;
      } else if (dim !== 1 && dim !== cur) {
        throw new RangeError(
          `${fn}: shape mismatch: objects cannot be broadcast to a single shape (dimension ${targetIdx}: ${cur} vs ${dim})`
        );
      }
    }
  }
  return result;
}

/** Broadcast a {@link FlatTensor} to `targetShape` (validating NumPy `broadcast_to` rules). */
export function broadcastFlatTo(
  fn: string,
  tensor: FlatTensor,
  targetShape: readonly number[]
): FlatTensor {
  const srcShape = tensor.shape;
  const srcNdim = srcShape.length;
  const dstNdim = targetShape.length;

  if (srcNdim > dstNdim) {
    throw new RangeError(
      `${fn}: input operand has more dimensions (${srcNdim}) than target shape (${dstNdim})`
    );
  }

  const offset = dstNdim - srcNdim;
  for (let d = 0; d < srcNdim; d++) {
    const srcDim = srcShape[d];
    const dstDim = targetShape[offset + d];
    if (srcDim !== dstDim && srcDim !== 1) {
      throw new RangeError(
        `${fn}: cannot broadcast operand of shape [${srcShape.join(', ')}] to [${targetShape.join(', ')}]`
      );
    }
  }

  assertAllocSize(fn, targetShape);
  const total = shapeSize(targetShape);
  if (total === 0) {
    return { data: [], shape: targetShape.slice() };
  }
  if (dstNdim === 0) {
    return { data: [tensor.data[0]], shape: [] };
  }

  const srcStrides = computeStrides(srcShape);
  const effectiveStrides = new Array<number>(dstNdim).fill(0);
  for (let d = 0; d < srcNdim; d++) {
    effectiveStrides[offset + d] = srcShape[d] === 1 ? 0 : srcStrides[d];
  }

  const outData = new Array<unknown>(total);
  const coords = new Array<number>(dstNdim).fill(0);
  let srcIdx = 0;

  for (let i = 0; i < total; i++) {
    outData[i] = tensor.data[srcIdx];
    for (let d = dstNdim - 1; d >= 0; d--) {
      coords[d]++;
      srcIdx += effectiveStrides[d];
      if (coords[d] < targetShape[d]) {
        break;
      }
      srcIdx -= coords[d] * effectiveStrides[d];
      coords[d] = 0;
    }
  }

  return { data: outData, shape: targetShape.slice() };
}

/**
 * Compute the broadcasted shape resulting from broadcasting zero or more input
 * shapes together, matching `numpy.broadcast_shapes`.
 *
 * Each argument may be a non-negative integer `n` (shorthand for `[n]`) or an
 * array/TypedArray of non-negative integers. Shapes are right-aligned; axes of
 * length `1` broadcast to any length (including `0`).
 *
 * @param shapes - Zero or more shape specifications.
 * @returns The broadcasted shape array (`[]` when called with no arguments).
 * @throws TypeError if any shape argument is not a number or array of numbers.
 * @throws RangeError if any dimension is negative/non-integer or the shapes are incompatible.
 */
export function broadcastShapes(
  ...shapes: readonly (number | readonly number[] | NumericTypedArray)[]
): number[] {
  const parsed = new Array<number[]>(shapes.length);
  for (let i = 0; i < shapes.length; i++) {
    parsed[i] = parseShapeArg('broadcastShapes', shapes[i], `shapes[${i}]`);
  }
  return broadcastShapeList('broadcastShapes', parsed);
}

/**
 * Broadcast an array-like input to a new shape, matching `numpy.broadcast_to`.
 *
 * Trailing dimensions of `array` must either match `shape` or equal `1`. Leading
 * dimensions are prepended as needed. Always returns a fresh nested JS array
 * (or 0-D scalar when `shape` is `[]`).
 *
 * @param array - Input scalar, nested array, TypedArray, matrix, or tensor.
 * @param shape - Target shape as a non-negative integer or array of non-negative integers.
 * @returns Broadcasted nested array (or 0-D scalar).
 * @throws TypeError if `array` is `null`/`undefined` or `shape` has an invalid type.
 * @throws RangeError if `array` is ragged, `shape` is invalid or incompatible, or output exceeds allocation limits.
 */
export function broadcastTo(
  array: ArrayManipulationInput,
  shape: number | readonly number[] | NumericTypedArray
): ArrayManipulationOutput {
  const tensor = toFlatTensor('broadcastTo', array);
  const targetShape = parseShapeArg('broadcastTo', shape, 'shape');
  const out = broadcastFlatTo('broadcastTo', tensor, targetShape);
  return fromFlatTensor(out.data, out.shape);
}

/**
 * Broadcast any number of arrays against each other to a common shape,
 * matching `numpy.broadcast_arrays`.
 *
 * Always returns an array of broadcasted results with the same length as `arrays`
 * (`[]` when called with zero arguments).
 *
 * @param arrays - Zero or more array-like inputs.
 * @returns Array of broadcasted nested arrays (or 0-D scalars) sharing a common shape.
 * @throws TypeError if any input is `null` or `undefined`.
 * @throws RangeError if any input is ragged, shapes are incompatible, or output exceeds allocation limits.
 */
export function broadcastArrays(
  ...arrays: readonly ArrayManipulationInput[]
): ArrayManipulationOutput[] {
  if (arrays.length === 0) {
    return [];
  }
  const tensors = new Array<FlatTensor>(arrays.length);
  const shapes = new Array<number[]>(arrays.length);
  for (let i = 0; i < arrays.length; i++) {
    const t = toFlatTensor('broadcastArrays', arrays[i]);
    tensors[i] = t;
    shapes[i] = t.shape;
  }
  const targetShape = broadcastShapeList('broadcastArrays', shapes);
  assertAllocSize('broadcastArrays', [arrays.length, ...targetShape]);
  const out = new Array<ArrayManipulationOutput>(arrays.length);
  for (let i = 0; i < arrays.length; i++) {
    const b = broadcastFlatTo('broadcastArrays', tensors[i], targetShape);
    out[i] = fromFlatTensor(b.data, b.shape);
  }
  return out;
}

/**
 * Apply a binary elementwise function to two arrays with implicit singleton
 * expansion (broadcasting), matching MATLAB's `bsxfun(func, A, B)`.
 *
 * Uses right-aligned NumPy broadcasting rules across arbitrary dimensions.
 *
 * @param func - Binary callback `(x, y) => result` applied elementwise.
 * @param a - First array-like operand (scalar, nested array, TypedArray, matrix, or tensor).
 * @param b - Second array-like operand.
 * @returns Nested array (or 0-D scalar when both inputs are 0-D) of `func(a_i, b_i)`.
 * @throws TypeError if `func` is not a function or `a`/`b` is `null`/`undefined`.
 * @throws RangeError if `a` or `b` is ragged, shapes are incompatible, or output exceeds allocation limits.
 */
export function bsxfun<TResult = unknown>(
  func: (a: unknown, b: unknown) => TResult,
  a: ArrayManipulationInput,
  b: ArrayManipulationInput
): NestedValues<TResult> {
  if (typeof func !== 'function') {
    throw new TypeError('bsxfun: func must be a function');
  }
  const ta = toFlatTensor('bsxfun', a);
  const tb = toFlatTensor('bsxfun', b);
  const targetShape = broadcastShapeList('bsxfun', [ta.shape, tb.shape]);
  assertAllocSize('bsxfun', targetShape);

  const ba = broadcastFlatTo('bsxfun', ta, targetShape);
  const bb = broadcastFlatTo('bsxfun', tb, targetShape);
  const total = ba.data.length;
  const outData = new Array<TResult>(total);
  for (let i = 0; i < total; i++) {
    outData[i] = func(ba.data[i], bb.data[i]);
  }
  return fromFlatTensor(outData, targetShape) as NestedValues<TResult>;
}

/** Write flat row-major values into an existing mutable nested JS array in place. */
function writeIntoNested(
  target: unknown[],
  shape: readonly number[],
  values: readonly unknown[],
  mask: readonly unknown[] | null
): void {
  let cursor = 0;
  const walk = (arr: unknown[], depth: number): void => {
    const len = shape[depth];
    if (depth === shape.length - 1) {
      for (let i = 0; i < len; i++) {
        if (mask === null || Boolean(mask[cursor])) {
          arr[i] = values[cursor];
        }
        cursor++;
      }
      return;
    }
    for (let i = 0; i < len; i++) {
      const child = arr[i];
      if (Array.isArray(child)) {
        walk(child, depth + 1);
      }
    }
  };
  walk(target, 0);
}

/**
 * Copy values from `src` into `dst` in place with broadcasting and an optional
 * boolean/numeric `where` mask, matching `numpy.copyto`.
 *
 * `dst` must be a mutable nested plain JS array or a numeric TypedArray.
 * When `where` is supplied (either directly as the third argument or via `{ where }`),
 * only positions where `Boolean(where)` is `true` are overwritten.
 *
 * @param dst - Mutable destination array or numeric TypedArray modified in place.
 * @param src - Source scalar or array-like input broadcasted to `dst`'s shape.
 * @param whereOrOptions - Optional `where` mask or `{ where }` options object.
 * @returns The mutated `dst` container.
 * @throws TypeError if `dst` is not a mutable array/TypedArray, `src` is `null`/`undefined`, or options are invalid.
 * @throws RangeError if `dst`/`src`/`where` is ragged or cannot be broadcast to `dst`'s shape.
 */
export function copyto<TDst extends unknown[] | NumericTypedArray>(
  dst: TDst,
  src: ArrayManipulationInput,
  whereOrOptions?: CopytoOptions | ArrayManipulationInput
): TDst {
  const dstIsTyped = isNumericTypedArray(dst);
  const dstIsArray = Array.isArray(dst);
  if (!dstIsTyped && !dstIsArray) {
    throw new TypeError('copyto: dst must be a mutable array or numeric TypedArray');
  }
  const dstShape = dstIsTyped ? [dst.length] : inferPlainShape('copyto', dst);

  let whereInput: unknown;
  if (whereOrOptions !== undefined) {
    if (isOptionsRecord(whereOrOptions)) {
      const opts = assertOptionalOptions('copyto', whereOrOptions);
      if (opts && 'where' in opts && opts.where !== undefined) {
        if (opts.where === null) {
          throw new TypeError('copyto: where must not be null');
        }
        whereInput = opts.where;
      }
    } else {
      whereInput = whereOrOptions;
    }
  }

  const srcTensor = toFlatTensor('copyto', src);
  const broadcastedSrc = broadcastFlatTo('copyto', srcTensor, dstShape);

  let maskData: unknown[] | null = null;
  if (whereInput !== undefined) {
    const maskTensor = toFlatTensor('copyto', whereInput);
    maskData = broadcastFlatTo('copyto', maskTensor, dstShape).data;
  }

  if (dstIsTyped) {
    for (let i = 0; i < dst.length; i++) {
      if (maskData === null || Boolean(maskData[i])) {
        const val = broadcastedSrc.data[i];
        if (typeof val !== 'number') {
          throw new TypeError('copyto: numeric elements required when copying into a TypedArray');
        }
        dst[i] = val;
      }
    }
    return dst;
  }

  writeIntoNested(dst, dstShape, broadcastedSrc.data, maskData);
  return dst;
}
