/** Dense Gaussian elimination shared by `linsolve` and `levenbergMarquardt` (#2682). */
import { NumericError } from '@danielsimonjr/mathts-core/internal';

/**
 * Gaussian elimination with partial pivoting. It throws when the pivot is zero, or is
 * below `pivotTol` times the largest term that the elimination subtracted from the pivot
 * entry. The rounding error of the pivot is about eps times that term, so a smaller pivot
 * holds no digits (a rank-deficient matrix leaves such a pivot). A pivot that no term
 * cancelled is valid at any size, so the test does not change when a row or a column of
 * `A` is multiplied by a constant. `lusolve` applies the same rule to its factors
 * (`isBadLuFactorPivot`). `fn` names the caller in the thrown error.
 */
export function solvePivoted(
  A: number[][],
  b: number[],
  pivotTol: number,
  fn = 'linsolve'
): number[] {
  const n = A.length;

  // Augmented matrix. After step `col`, the entries of a row below the diagonal hold its
  // multipliers (the factor L), which the pivot test reads.
  const M = A.map((row, i) => [...row, b[i]]);

  // Forward elimination with partial pivoting
  for (let col = 0; col < n; col++) {
    let maxRow = col;
    let maxVal = Math.abs(M[col][col]);
    for (let row = col + 1; row < n; row++) {
      if (Math.abs(M[row][col]) > maxVal) {
        maxVal = Math.abs(M[row][col]);
        maxRow = row;
      }
    }
    // Largest term subtracted from the pivot entry: the multiplier of step k times the
    // entry of pivot row k in this column.
    let cancelScale = 0;
    const pivotRow = M[maxRow];
    for (let k = 0; k < col; k++) {
      const term = Math.abs(pivotRow[k] * M[k][col]);
      if (term > cancelScale) cancelScale = term;
    }
    if (maxVal === 0 || maxVal < pivotTol * cancelScale) {
      throw new NumericError({
        reason: 'singular',
        fn,
        message: `${fn}: singular matrix`,
      });
    }
    if (maxRow !== col) [M[col], M[maxRow]] = [M[maxRow], M[col]];

    for (let row = col + 1; row < n; row++) {
      const factor = M[row][col] / M[col][col];
      M[row][col] = factor;
      for (let j = col + 1; j <= n; j++) {
        M[row][j] -= factor * M[col][j];
      }
    }
  }

  // Back substitution
  const x = new Array<number>(n);
  for (let i = n - 1; i >= 0; i--) {
    x[i] = M[i][n];
    for (let j = i + 1; j < n; j++) {
      x[i] -= M[i][j] * x[j];
    }
    x[i] /= M[i][i];
  }

  return x;
}
