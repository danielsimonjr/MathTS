/**
 * Node values of an interpolant: one number per node, or one row of numbers
 * per node for a vector-valued interpolant.
 *
 * @internal
 */

import {
  assertFiniteArray,
  isNestedSequence,
  toNumericArray,
  toNumericMatrix,
  type SplineVectorInput,
} from '../splines-and-interpolation/helpers.js';

/** Values at the nodes: `n` numbers, or `n` rows of `m` numbers. */
export type NodeValues = SplineVectorInput | readonly (readonly number[])[];

/** Parsed node values. @internal */
export interface ValueRows {
  /** One row per node. */
  rows: number[][];
  /** The input was a plain array of numbers. */
  scalar: boolean;
}

/** Read node values and check their number. @internal */
export function readNodeValues(
  fnName: string,
  values: NodeValues,
  count: number,
  finite = true
): ValueRows {
  const scalar = !isNestedSequence(values);
  const rows = scalar
    ? toNumericArray(fnName, values as SplineVectorInput, 'values').map((v) => [v])
    : toNumericMatrix(fnName, values as readonly (readonly number[])[], 'values');
  if (rows.length !== count) {
    throw new RangeError(`${fnName}: expected ${count} values, got ${rows.length}`);
  }
  if (rows.some((r) => r.length !== rows[0].length)) {
    throw new RangeError(`${fnName}: all value rows must have the same length`);
  }
  if (finite) rows.forEach((r) => assertFiniteArray(fnName, r, 'values'));
  return { rows, scalar };
}
