import { mathTyped } from '@danielsimonjr/mathts-core';
import { numberVector, type VectorMatrix } from '@danielsimonjr/mathts-matrix/internal';
import { matrixVector, vectorResult, type OutputMatrix } from '../../shared/vector-transform.js';
import {
  differencesND,
  type DifferencesOptions,
} from '../../numeric/differentiation/finite-diff-nd.js';
import type {
  NDNumericArray,
  NDNumericInput,
} from '../../numeric/differentiation/nd-array-utils.js';

function forwardDifferences(input: number[], orderOrOpts?: number | DifferencesOptions): number[];
function forwardDifferences(
  input: VectorMatrix,
  orderOrOpts?: number | DifferencesOptions
): OutputMatrix;
function forwardDifferences(
  input: NDNumericInput,
  orderOrOpts?: number | DifferencesOptions,
  axis?: number
): NDNumericArray | OutputMatrix;
function forwardDifferences(
  input: NDNumericInput | VectorMatrix,
  orderOrOpts?: number | DifferencesOptions,
  axis?: number
): NDNumericArray | OutputMatrix {
  // Preserve Matrix storage and orientation for 1-D VectorMatrix inputs when axis is omitted.
  if (matrixVector(input) && axis === undefined) {
    const hasExplicitAxis =
      typeof orderOrOpts === 'object' &&
      orderOrOpts !== null &&
      'axis' in orderOrOpts &&
      orderOrOpts.axis !== undefined;
    if (!hasExplicitAxis) {
      const vec = numberVector('differences', input);
      const diffed = differencesND(vec, orderOrOpts);
      if (Array.isArray(diffed) && diffed.every((v) => typeof v === 'number')) {
        return vectorResult(input, diffed);
      }
      return diffed;
    }
  }
  return differencesND(input, orderOrOpts, axis);
}

/**
 * Compute discrete finite differences of a 1-D or N-D array, mirroring `numpy.diff`.
 *
 * Accepts:
 * - `differences(arr)` — 1st differences along the last axis.
 * - `differences(arr, n)` — `n`-th order differences along the last axis.
 * - `differences(arr, n, axis)` — `n`-th order differences along `axis` (negative axes supported).
 * - `differences(arr, { n, axis, prepend, append })` — full NumPy `diff` options.
 *
 * Preserves `VectorMatrix` storage and orientation for 1-D matrix inputs.
 *
 * @param arr - Input 1-D or N-D array, TypedArray, or Matrix
 * @param nOrOpts - Difference order `n` (default `1`) or `{ n, axis, prepend, append }`
 * @param axis - Optional axis when `n` is passed positionally
 * @returns Finite differences array (or `VectorMatrix` for 1-D matrix inputs)
 *
 * @example
 * ```typescript
 * differences([1, 4, 9, 16]);                           // [3, 5, 7]
 * differences([1, 4, 9, 16], 2);                        // [2, 2]
 * differences([1, 2, 4, 7], { prepend: 0, append: 10 }); // [1, 1, 2, 3, 3]
 * ```
 */
export const differences = mathTyped('differences', {
  any: forwardDifferences,
  'any, any': forwardDifferences,
  'any, any, any': forwardDifferences,
}) as typeof forwardDifferences;
