import { broadcastSizes, broadcastTo } from '../../collections/array.js';
import { deepStrictEqual } from '../../collections/object.js';

// Type definitions for Matrix interface
interface Matrix<T> {
  size(): number[];
  create(data: unknown, datatype?: string): T;
  valueOf(): unknown;
  datatype(): string | undefined;
}

/**
 * Broadcasts two matrices, and return both in an array
 * It checks if it's possible with broadcasting rules
 *
 * @param {Matrix}   A      First Matrix
 * @param {Matrix}   B      Second Matrix
 *
 * @return {Matrix[]}      [ broadcastedA, broadcastedB ]
 */
export function broadcast<L extends Matrix<L>, R extends Matrix<R>>(A: L, B: R): [L, R] {
  if (deepStrictEqual(A.size(), B.size())) {
    // If matrices have the same size return them
    return [A, B];
  }

  // calculate the broadcasted sizes
  const newSize = broadcastSizes(A.size(), B.size());

  // return the array with the two broadcasted matrices
  return [_broadcastTo(A, newSize), _broadcastTo(B, newSize)];
}

/**
 * Broadcasts a matrix to the given size.
 *
 * @param {Matrix} M - The matrix to be broadcasted.
 * @param {number[]} size - The desired size of the broadcasted matrix.
 * @returns {Matrix} The broadcasted matrix.
 * @throws {Error} If the size parameter is not an array of numbers.
 */
function _broadcastTo<T extends Matrix<T>>(M: T, size: number[]): T {
  if (deepStrictEqual(M.size(), size)) {
    return M;
  }
  return M.create(broadcastTo(M.valueOf(), size), M.datatype());
}
