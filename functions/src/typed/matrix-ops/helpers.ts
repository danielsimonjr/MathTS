import { matMul as denseMatMul } from '@danielsimonjr/mathts-matrix';

type i32 = number;

/** Clone a matrix (deep copy). */
export function cloneRows(A: number[][]): number[][] {
  return A.map((r) => [...r]);
}

/** Create an n x n identity matrix. */
export function identityRows(n: i32): number[][] {
  return Array.from({ length: n }, (_, i) =>
    Array.from({ length: n }, (_, j) => (i === j ? 1 : 0))
  );
}

/**
 * Multiply two matrices A (m x p) and B (p x n) -> (m x n), synchronously at every size.
 * The kernel is the dense loop of the matrix package, which skips zero multipliers.
 */
export function multiplyRows(A: number[][], B: number[][]): number[][] {
  return denseMatMul(A, B);
}

export { assertSquare } from '@danielsimonjr/mathts-statistics/internal/analysis';
