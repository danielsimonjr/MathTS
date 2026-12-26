import { NumericError } from '@danielsimonjr/mathts-core/internal';
import { solvePivoted } from './solve-pivoted.js';
const LEAST_SQUARES_PIVOT_TOL = 1e-13;
/** Solve a least-squares system after scaling the columns of the design matrix. */
export function solveLeastSquaresRows(A: number[][], b: readonly number[]): number[] {
  const m = A.length;
  const n = A[0].length;

  // Equilibrate columns so the pivot test is scale-free; the solution is unscaled at the end.
  const norms: number[] = new Array(n);
  for (let i = 0; i < n; i++) {
    // Scaled sum of squares: no overflow, no underflow, no argument spread over m rows.
    let big = 0;
    for (let k = 0; k < m; k++) big = Math.max(big, Math.abs(A[k][i]));
    let s = 0;
    if (big > 0) for (let k = 0; k < m; k++) s += (A[k][i] / big) ** 2;
    norms[i] = big * Math.sqrt(s);
    if (norms[i] === 0)
      throw new NumericError({
        reason: 'singular',
        fn: 'linsolve',
        message: 'linsolve: singular matrix',
      });
  }

  // (A D^-1)^T (A D^-1) and (A D^-1)^T b, with D = diag(norms)
  const AtA: number[][] = Array.from({ length: n }, () => new Array(n).fill(0));
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < n; j++) {
      let s = 0;
      for (let k = 0; k < m; k++) s += (A[k][i] / norms[i]) * (A[k][j] / norms[j]);
      AtA[i][j] = s;
    }
  }

  const Atb: number[] = new Array(n).fill(0);
  for (let i = 0; i < n; i++) {
    let s = 0;
    for (let k = 0; k < m; k++) s += (A[k][i] / norms[i]) * b[k];
    Atb[i] = s;
  }

  const y = solvePivoted(AtA, Atb, LEAST_SQUARES_PIVOT_TOL);
  const solution = y.map((v, i) => v / norms[i]);
  return solution;
}
