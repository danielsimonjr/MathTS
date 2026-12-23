/**
 * Dense LU factorization with a separate solve step, for the solvers of this folder that
 * reuse one factor for several right-hand sides (the simplex basis, the interior-point KKT
 * system).
 *
 * @packageDocumentation
 */

/** Row-pivoted LU factors of a square matrix: `P A = L U`, stored in one array of rows. */
export interface DenseLuFactors {
  /** Combined factors: `U` on and above the diagonal, the multipliers of `L` below it. */
  lu: Float64Array[];
  /** Row permutation: row `i` of `P A` is row `perm[i]` of `A`. */
  perm: number[];
}

/**
 * Factor a square matrix with partial pivoting.
 *
 * @param A - Square matrix; it is not changed.
 * @returns The factors, or `null` when a pivot is zero or not finite.
 */
export function factorDenseLu(A: readonly ArrayLike<number>[]): DenseLuFactors | null {
  const n = A.length;
  const lu = A.map((row) => Float64Array.from(row));
  const perm = Array.from({ length: n }, (_, i) => i);
  for (let k = 0; k < n; k++) {
    let p = k;
    let best = Math.abs(lu[k][k]);
    for (let i = k + 1; i < n; i++) {
      const a = Math.abs(lu[i][k]);
      if (a > best) {
        best = a;
        p = i;
      }
    }
    if (!(best > 0) || !Number.isFinite(best)) return null;
    if (p !== k) {
      [lu[p], lu[k]] = [lu[k], lu[p]];
      [perm[p], perm[k]] = [perm[k], perm[p]];
    }
    const pivotRow = lu[k];
    const pivot = pivotRow[k];
    for (let i = k + 1; i < n; i++) {
      const row = lu[i];
      if (row[k] === 0) continue;
      const f = row[k] / pivot;
      row[k] = f;
      for (let j = k + 1; j < n; j++) row[j] -= f * pivotRow[j];
    }
  }
  return { lu, perm };
}

/**
 * Solve `A x = b` with the factors of {@link factorDenseLu}.
 *
 * @param f - Factors of `A`.
 * @param b - Right-hand side; it is not changed.
 * @returns The solution vector.
 */
export function solveDenseLu(f: DenseLuFactors, b: ArrayLike<number>): number[] {
  const { lu, perm } = f;
  const n = lu.length;
  const x = new Array<number>(n);
  for (let i = 0; i < n; i++) {
    let s = b[perm[i]];
    const row = lu[i];
    for (let j = 0; j < i; j++) s -= row[j] * x[j];
    x[i] = s;
  }
  for (let i = n - 1; i >= 0; i--) {
    let s = x[i];
    const row = lu[i];
    for (let j = i + 1; j < n; j++) s -= row[j] * x[j];
    x[i] = s / row[i];
  }
  return x;
}

/**
 * Solve `Aᵀ x = b` with the factors of `A` from {@link factorDenseLu}.
 *
 * @param f - Factors of `A` (not of its transpose).
 * @param b - Right-hand side; it is not changed.
 * @returns The solution vector.
 */
export function solveDenseLuTransposed(f: DenseLuFactors, b: ArrayLike<number>): number[] {
  const { lu, perm } = f;
  const n = lu.length;
  const y = new Array<number>(n);
  for (let i = 0; i < n; i++) {
    let s = b[i];
    for (let j = 0; j < i; j++) s -= lu[j][i] * y[j];
    y[i] = s / lu[i][i];
  }
  for (let i = n - 1; i >= 0; i--) {
    let s = y[i];
    for (let j = i + 1; j < n; j++) s -= lu[j][i] * y[j];
    y[i] = s;
  }
  const x = new Array<number>(n);
  for (let i = 0; i < n; i++) x[perm[i]] = y[i];
  return x;
}
