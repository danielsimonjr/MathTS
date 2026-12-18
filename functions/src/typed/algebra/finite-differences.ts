import { mathTyped } from '@danielsimonjr/mathts-core';
import { numberVector, type VectorMatrix } from '@danielsimonjr/mathts-matrix/internal';
import { matrixVector, vectorResult, type OutputMatrix } from '../../shared/vector-transform.js';

function arrayDifferences(arr: number[], n: number = 1): number[] {
  if (n < 0 || !Number.isInteger(n)) {
    throw new Error('Difference order must be a non-negative integer');
  }
  let result = [...arr];
  for (let k = 0; k < n; k++) {
    if (result.length <= 1) return [];
    const next: number[] = new Array(result.length - 1);
    for (let i = 0; i < next.length; i++) {
      next[i] = result[i + 1] - result[i];
    }
    result = next;
  }
  return result;
}

function forwardDifferences(input: number[], order?: number): number[];
function forwardDifferences(input: VectorMatrix, order?: number): OutputMatrix;
function forwardDifferences(
  input: number[] | VectorMatrix,
  order?: number
): number[] | OutputMatrix;
function forwardDifferences(input: number[] | VectorMatrix, order?: number) {
  return matrixVector(input)
    ? vectorResult(input, arrayDifferences(numberVector('differences', input), order))
    : arrayDifferences(input, order);
}

/**
 * Compute finite differences of a sequence.
 *
 * The k-th finite difference of arr is computed by applying the forward
 * difference operator k times. Without a second argument, computes
 * first differences.
 *
 * @param arr - Input array
 * @param n - Number of difference iterations (default 1)
 * @returns Finite differences in the input vector representation
 *
 * @example
 * ```typescript
 * differences([1, 4, 9, 16]); // [3, 5, 7]
 * differences([1, 4, 9, 16], 2); // [2, 2]
 * ```
 */
export const differences = mathTyped('differences', {
  any: forwardDifferences,
  'any, any': forwardDifferences,
}) as unknown as typeof forwardDifferences;
