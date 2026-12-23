/**
 * Singular value decomposition to full double precision.
 *
 * `svd` deflates at a relative size of 1e-10 by default, so its factors reproduce the matrix only
 * to that size. The decompositions of #1704 build orthogonal factors from it and need more, so
 * they use the one-sided Jacobi method, which also gives small singular values accurately.
 *
 * @packageDocumentation
 */

import { transpose } from '../common.js';
import { qr } from '../qr/qr.js';
import { jacobiSVD } from './svd.js';

/** `A = U · diag(S) · Vᵀ`, with the singular values in descending order. */
export interface AccurateSvd {
  U: number[][];
  S: number[];
  V: number[][];
}

/**
 * The SVD of a nonempty real matrix with finite entries, by one-sided Jacobi rotations.
 *
 * @param A - The matrix, as rows.
 * @param fullMatrices - Whether to complete `U` and `V` to square orthogonal matrices.
 */
export function accurateSvd(A: number[][], fullMatrices = false): AccurateSvd {
  if (A.length < A[0].length) {
    const { U, S, V } = accurateSvd(transpose(A), fullMatrices);
    return { U: V, S, V: U };
  }
  const { d, U, V } = jacobiSVD(A);
  const order = d.map((_, i) => i).sort((a, b) => d[b] - d[a]);
  let left = U.map((row) => order.map((i) => row[i]));
  if (fullMatrices && A.length > order.length) {
    const Q = qr(left, { mode: 'complete' }).Q.toArray();
    left = left.map((row, i) => [...row, ...Q[i].slice(order.length)]);
  }
  return { U: left, S: order.map((i) => d[i]), V: V.map((row) => order.map((i) => row[i])) };
}
