/**
 * N-dimensional real or complex arrays in split storage, the common operand form of the
 * polynomial-series kernel.
 *
 * A {@link SplitArray} holds the real parts and, only when some element is complex, the
 * imaginary parts in row-major order. Every series operation except division is linear in each
 * operand, so the kernel runs its real code once on `re` and once on `im`.
 *
 * @packageDocumentation
 */

import { Complex, isComplex } from '@danielsimonjr/mathts-core';
import { collectionSize, vectorMatrixEntries } from '@danielsimonjr/mathts-matrix/internal';
import type { VectorMatrix } from '@danielsimonjr/mathts-matrix/internal';
import {
  matrixResult,
  matrixVector,
  vectorResult,
  type OutputMatrix,
} from '../../../shared/vector-transform.js';
import { assertAllocSize } from '../../../shared/limits.js';
import { cleanZero, isNumericTypedArray, makeComplex, type PolynomialScalar } from '../helpers.js';

/** Nested array of real or complex numbers of any rank; a scalar has rank 0. */
export type SeriesValue = number | Complex | SeriesValue[];

/** Series coefficients or sample points: a scalar, a (nested) array, a typed array or a Matrix. */
export type SeriesOperand =
  PolynomialScalar | Float64Array | VectorMatrix | readonly SeriesOperand[];

/** Row-major N-dimensional array with separate real and imaginary parts (`im` is null when real). */
export interface SplitArray {
  /** Extent of each axis; empty for a scalar. */
  readonly shape: readonly number[];
  /** Real parts in row-major order. */
  readonly re: number[];
  /** Imaginary parts in row-major order, or null for a real array. */
  readonly im: number[] | null;
}

/** Number of elements of an array with the given shape. */
export function elementCount(shape: readonly number[]): number {
  let count = 1;
  for (const extent of shape) count *= extent;
  return count;
}

/** Whether two shapes are identical. */
export function sameShape(a: readonly number[], b: readonly number[]): boolean {
  return a.length === b.length && a.every((extent, i) => extent === b[i]);
}

/**
 * Read a scalar, typed array, nested array or Matrix.
 *
 * With `vectorize`, a Matrix with a single row or column reads as a 1-D vector, as in the other
 * polynomial functions; without it, a Matrix keeps its two dimensions. Complex elements whose
 * imaginary parts are all zero read as real numbers.
 *
 * @throws TypeError for a non-numeric element or a ragged array
 */
export function readSplit(fn: string, input: unknown, vectorize = true): SplitArray {
  const re: number[] = [];
  const im: number[] = [];
  let complex = false;

  const visit = (value: unknown): number[] => {
    if (typeof value === 'number') {
      re.push(value);
      im.push(0);
      return [];
    }
    if (isComplex(value)) {
      re.push(value.re);
      im.push(value.im);
      if (value.im !== 0) complex = true;
      return [];
    }
    if (matrixVector(value)) {
      if (vectorize) {
        const size = collectionSize(value);
        if (size.length === 1 || size[0] === 1 || size[1] === 1) {
          return visit(vectorMatrixEntries(fn, value));
        }
      }
      return visit(value.toArray());
    }
    if (isNumericTypedArray(value)) return visit(Array.from(value));
    if (!Array.isArray(value)) {
      throw new TypeError(
        `${fn}: expected a number, a Complex, or an array or Matrix of them (got ${value === null ? 'null' : typeof value})`
      );
    }
    let inner: number[] | null = null;
    for (let i = 0; i < value.length; i++) {
      const shape = visit(value[i]);
      if (inner === null) inner = shape;
      else if (!sameShape(inner, shape)) {
        throw new TypeError(`${fn}: ragged array input is not supported`);
      }
    }
    return [value.length, ...(inner ?? [])];
  };

  const shape = visit(input);
  return { shape, re, im: complex ? im : null };
}

/** Read an array whose elements must all be real. */
export function readReal(fn: string, input: unknown, vectorize = true): SplitArray {
  const array = readSplit(fn, input, vectorize);
  if (array.im !== null) throw new TypeError(`${fn}: expected real numbers, got a Complex`);
  return array;
}

/** Convert split storage to plain nested arrays; a rank-0 array becomes a scalar. */
export function writeSplit(array: SplitArray): SeriesValue {
  const { shape, re, im } = array;
  let next = 0;
  const build = (axis: number): SeriesValue => {
    if (axis === shape.length) {
      const i = next++;
      return im === null ? cleanZero(re[i]) : makeComplex(re[i], im[i]);
    }
    const out = new Array<SeriesValue>(shape[axis]);
    for (let i = 0; i < out.length; i++) out[i] = build(axis + 1);
    return out;
  };
  return build(0);
}

/**
 * Write a result with the storage of its operands: the first Matrix among `operands` gives the
 * storage of a real 1-D or 2-D result. A complex result or one of another rank is a plain array,
 * because these Matrix classes hold real 1-D and 2-D data.
 */
export function writeLike(
  array: SplitArray,
  ...operands: readonly unknown[]
): SeriesValue | OutputMatrix {
  const owner = operands.find(matrixVector);
  if (owner === undefined || array.im !== null) return writeSplit(array);
  const { shape, re } = array;
  if (shape.length === 1) return vectorResult(owner, re.map(cleanZero));
  if (shape.length === 2) {
    const [rows, cols] = shape;
    const data = Array.from({ length: rows }, (_, i) =>
      re.slice(i * cols, (i + 1) * cols).map(cleanZero)
    );
    return matrixResult(owner, data, [rows, cols]);
  }
  return writeSplit(array);
}

/**
 * Apply a map from 1-D fibres to 1-D fibres along one axis. Every fibre must give the same length.
 *
 * @param fn - Function name for the size error
 * @param source - Real parts or imaginary parts, row-major
 * @param shape - Shape of `source`
 * @param axis - Normalized axis index
 * @param map - Function from one fibre to its image
 */
export function mapFibres(
  fn: string,
  source: readonly number[],
  shape: readonly number[],
  axis: number,
  map: (fibre: number[]) => number[]
): { shape: number[]; data: number[] } {
  const extent = shape[axis];
  const inner = elementCount(shape.slice(axis + 1));
  const outer = elementCount(shape.slice(0, axis));
  let length = 0;
  let data: number[] = [];
  for (let o = 0; o < outer; o++) {
    for (let i = 0; i < inner; i++) {
      const fibre = new Array<number>(extent);
      for (let k = 0; k < extent; k++) fibre[k] = source[(o * extent + k) * inner + i];
      const image = map(fibre);
      if (o === 0 && i === 0) {
        length = image.length;
        assertAllocSize(fn, [outer, length, inner]);
        data = new Array<number>(outer * length * inner);
      }
      for (let k = 0; k < length; k++) data[(o * length + k) * inner + i] = image[k];
    }
  }
  return { shape: [...shape.slice(0, axis), length, ...shape.slice(axis + 1)], data };
}

/**
 * Shape and index maps of the NumPy broadcast of two shapes: element `i` of the result pairs
 * element `left[i]` of the first operand with element `right[i]` of the second.
 *
 * @throws RangeError when the shapes do not broadcast
 */
export function broadcastPairs(
  fn: string,
  a: readonly number[],
  b: readonly number[]
): { shape: number[]; left: number[]; right: number[] } {
  const rank = Math.max(a.length, b.length);
  const pad = (s: readonly number[]) => [...new Array<number>(rank - s.length).fill(1), ...s];
  const pa = pad(a);
  const pb = pad(b);
  const shape = pa.map((extent, i) => {
    if (extent !== pb[i] && extent !== 1 && pb[i] !== 1) {
      throw new RangeError(`${fn}: shapes [${a}] and [${b}] do not broadcast together`);
    }
    return extent === 1 ? pb[i] : extent;
  });
  assertAllocSize(fn, shape);
  let left = [0];
  let right = [0];
  for (let axis = 0; axis < rank; axis++) {
    const nextLeft: number[] = [];
    const nextRight: number[] = [];
    for (let i = 0; i < left.length; i++) {
      for (let k = 0; k < shape[axis]; k++) {
        nextLeft.push(left[i] * pa[axis] + (pa[axis] === 1 ? 0 : k));
        nextRight.push(right[i] * pb[axis] + (pb[axis] === 1 ? 0 : k));
      }
    }
    left = nextLeft;
    right = nextRight;
  }
  return { shape, left, right };
}
