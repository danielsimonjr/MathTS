/**
 * Shared element-wise binary and ternary collection dispatch for trigonometry.
 *
 * Supports numbers, Float64Array, nested numeric Arrays, native DenseMatrix/SparseMatrix,
 * and boxed BridgeDenseMatrix/BridgeSparseMatrix with scalar broadcasting, shape validation,
 * and strict TypeError/RangeError diagnostics.
 *
 * @packageDocumentation
 */

import { isFraction } from '@danielsimonjr/mathts-core';
import {
  DenseMatrix,
  SparseMatrix,
  isDenseMatrix,
  isNativeMatrix,
  isSparseMatrix,
} from '@danielsimonjr/mathts-matrix';
import {
  BridgeDenseMatrix,
  BridgeSparseMatrix,
  collectionSize,
  denseOfSize,
  sparseOfSize,
  type BridgeMatrix,
} from '@danielsimonjr/mathts-matrix/internal';

/** Numeric matrix container accepted by multi-argument trigonometric functions. */
export type TrigMatrix = DenseMatrix | SparseMatrix | BridgeMatrix;

/** Scalar or numeric collection value accepted by coordinate and binary trig functions. */
export type NumericCollection = number | number[] | number[][] | Float64Array | TrigMatrix;

/** Type guard for a native or boxed MathTS matrix container. */
export function isTrigMatrix(value: unknown): value is TrigMatrix {
  return (
    isNativeMatrix(value) ||
    value instanceof BridgeDenseMatrix ||
    value instanceof BridgeSparseMatrix
  );
}

/** Read a scalar operand as a number, converting Fraction cleanly. */
function readScalarNumber(fnName: string, value: unknown): number {
  if (typeof value === 'number') return value;
  if (isFraction(value)) return value.valueOf();
  throw new TypeError(`${fnName}: expected number, array, Float64Array, or Matrix`);
}

/** True when a value is a numeric scalar (number or Fraction). */
function isNumericScalar(value: unknown): boolean {
  return typeof value === 'number' || isFraction(value);
}

/** True when two dimension tuples have identical rank and extents. */
function shapesEqual(a: readonly number[], b: readonly number[]): boolean {
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; i++) {
    if (a[i] !== b[i]) return false;
  }
  return true;
}

/** Compute the shape of a rectangular nested array, throwing RangeError if ragged. */
function nestedArrayShape(fnName: string, arr: readonly unknown[]): number[] {
  const n = arr.length;
  if (n === 0) return [0];
  const first = arr[0];
  if (!Array.isArray(first)) {
    for (let i = 1; i < n; i++) {
      if (Array.isArray(arr[i])) throw new RangeError(`${fnName}: ragged array dimensions`);
    }
    return [n];
  }
  const childShape = nestedArrayShape(fnName, first);
  for (let i = 1; i < n; i++) {
    const el = arr[i];
    if (!Array.isArray(el) || !shapesEqual(childShape, nestedArrayShape(fnName, el))) {
      throw new RangeError(`${fnName}: ragged array dimensions`);
    }
  }
  return [n, ...childShape];
}

/** Wrap a computed nested numeric array back into the storage class of `template`. */
function wrapMatrixLike(
  template: TrigMatrix,
  data: unknown[],
  shape: readonly number[]
): TrigMatrix {
  if (isDenseMatrix(template)) {
    const rows = shape[0] ?? 0;
    const cols = shape[1] ?? 0;
    return rows === 0 || cols === 0
      ? DenseMatrix.zeros(rows, cols)
      : DenseMatrix.fromArray(data as number[][]);
  }
  if (isSparseMatrix(template)) {
    const rows = shape[0] ?? 0;
    const cols = shape[1] ?? 0;
    return rows === 0 || cols === 0
      ? SparseMatrix.zeros(rows, cols)
      : SparseMatrix.fromDense(DenseMatrix.fromArray(data as number[][]));
  }
  if (template instanceof BridgeSparseMatrix) {
    return sparseOfSize(data as unknown[][], shape);
  }
  return denseOfSize(data, shape);
}

/** Convert an operand to either its scalar value or its nested array for matrix dispatch. */
function normalizeForMatrix(
  fnName: string,
  arg: unknown,
  expectedShape: readonly number[]
): unknown {
  if (isNumericScalar(arg)) return readScalarNumber(fnName, arg);
  if (isTrigMatrix(arg)) {
    const shape = collectionSize(arg);
    if (!shapesEqual(shape, expectedShape)) {
      throw new RangeError(
        `${fnName}: matrix dimensions must match ([${expectedShape.join(', ')}] vs [${shape.join(', ')}])`
      );
    }
    return arg.toArray();
  }
  if (Array.isArray(arg)) {
    const shape = nestedArrayShape(fnName, arg);
    if (!shapesEqual(shape, expectedShape)) {
      throw new RangeError(
        `${fnName}: input dimensions must match ([${expectedShape.join(', ')}] vs [${shape.join(', ')}])`
      );
    }
    return arg;
  }
  if (arg instanceof Float64Array) {
    if (expectedShape.length !== 1 || expectedShape[0] !== arg.length) {
      throw new RangeError(`${fnName}: Float64Array length does not match matrix shape`);
    }
    const copy = new Array<number>(arg.length);
    for (let i = 0; i < arg.length; i++) copy[i] = arg[i];
    return copy;
  }
  throw new TypeError(`${fnName}: expected number, array, Float64Array, or Matrix`);
}

/** Recursively map an N-input, K-output numeric kernel over nested arrays with scalar broadcasting. */
function mapNestedMulti(
  fnName: string,
  inputs: readonly unknown[],
  outCount: number,
  op: (nums: readonly number[]) => readonly number[]
): unknown[] {
  let len = -1;
  for (const input of inputs) {
    if (Array.isArray(input)) {
      if (len >= 0 && input.length !== len) {
        throw new RangeError(`${fnName}: input dimensions must match (${len} vs ${input.length})`);
      }
      len = input.length;
    }
  }
  if (len < 0) {
    const nums = inputs.map((v) => readScalarNumber(fnName, v));
    return [...op(nums)];
  }
  // Validate scalar inputs eagerly even when len === 0.
  const scalars = inputs.map((v) => (Array.isArray(v) ? 0 : readScalarNumber(fnName, v)));
  const outs: unknown[][] = Array.from({ length: outCount }, () => new Array<unknown>(len));
  const slice = new Array<unknown>(inputs.length);
  for (let i = 0; i < len; i++) {
    for (let k = 0; k < inputs.length; k++) {
      const inp = inputs[k];
      slice[k] = Array.isArray(inp) ? inp[i] : scalars[k];
    }
    const res = mapNestedMulti(fnName, slice, outCount, op);
    for (let c = 0; c < outCount; c++) outs[c][i] = res[c];
  }
  return outs;
}

/**
 * Unified N-input, K-output element-wise dispatcher across numbers, Float64Array,
 * nested Arrays, and MathTS Matrices.
 */
function mapMultiChannel(
  fnName: string,
  inputs: readonly unknown[],
  outCount: number,
  op: (nums: readonly number[]) => readonly number[]
): unknown[] {
  if (inputs.every(isNumericScalar)) {
    return [...op(inputs.map((v) => readScalarNumber(fnName, v)))];
  }

  let template: TrigMatrix | null = null;
  for (const inp of inputs) {
    if (isTrigMatrix(inp)) {
      template = inp;
      break;
    }
  }
  if (template !== null) {
    const shape = collectionSize(template);
    const normalized = inputs.map((inp) => normalizeForMatrix(fnName, inp, shape));
    if (shape.some((d) => d === 0)) {
      return Array.from({ length: outCount }, () => wrapMatrixLike(template, [], shape));
    }
    const raw = mapNestedMulti(fnName, normalized, outCount, op);
    return raw.map((channel) => wrapMatrixLike(template, channel as unknown[], shape));
  }

  if (inputs.some((v) => v instanceof Float64Array)) {
    let len = -1;
    const isF64 = inputs.map((v) => v instanceof Float64Array);
    const scalars = new Array<number>(inputs.length);
    for (let k = 0; k < inputs.length; k++) {
      const inp = inputs[k];
      if (inp instanceof Float64Array) {
        if (len >= 0 && inp.length !== len) {
          throw new RangeError(
            `${fnName}: Float64Array lengths must match (${len} vs ${inp.length})`
          );
        }
        len = inp.length;
        scalars[k] = 0;
      } else if (isNumericScalar(inp)) {
        scalars[k] = readScalarNumber(fnName, inp);
      } else {
        throw new TypeError(`${fnName}: cannot mix Float64Array with non-scalar non-Float64Array`);
      }
    }
    const outs = Array.from({ length: outCount }, () => new Float64Array(len));
    const vals = new Array<number>(inputs.length);
    for (let i = 0; i < len; i++) {
      for (let k = 0; k < inputs.length; k++) {
        vals[k] = isF64[k] ? (inputs[k] as Float64Array)[i] : scalars[k];
      }
      const res = op(vals);
      for (let c = 0; c < outCount; c++) outs[c][i] = res[c];
    }
    return outs;
  }

  if (inputs.some(Array.isArray)) {
    return mapNestedMulti(fnName, inputs, outCount, op);
  }

  throw new TypeError(`${fnName}: expected number, array, Float64Array, or Matrix`);
}

/**
 * Element-wise binary scalar operation across numbers, Float64Array, nested Arrays, and Matrices.
 */
export function mapBinaryScalarOp(
  fnName: string,
  a: unknown,
  b: unknown,
  op: (x: number, y: number) => number
): unknown {
  return mapMultiChannel(fnName, [a, b], 1, (v) => [op(v[0], v[1])])[0];
}

/**
 * Element-wise binary 2-output operation across numbers, Float64Array, nested Arrays, and Matrices.
 */
export function mapBinaryPairOp(
  fnName: string,
  a: unknown,
  b: unknown,
  op: (x: number, y: number) => readonly [number, number]
): [unknown, unknown] {
  const [r0, r1] = mapMultiChannel(fnName, [a, b], 2, (v) => op(v[0], v[1]));
  return [r0, r1];
}

/**
 * Element-wise ternary 3-output operation across numbers, Float64Array, nested Arrays, and Matrices.
 */
export function mapTernaryTripleOp(
  fnName: string,
  a: unknown,
  b: unknown,
  c: unknown,
  op: (x: number, y: number, z: number) => readonly [number, number, number]
): [unknown, unknown, unknown] {
  const [r0, r1, r2] = mapMultiChannel(fnName, [a, b, c], 3, (v) => op(v[0], v[1], v[2]));
  return [r0, r1, r2];
}
