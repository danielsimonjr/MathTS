import { notSquareError } from '@danielsimonjr/mathts-core/internal';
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

/** Assert that A is square, return dimension n. */
export function assertSquare(A: number[][], name: string): i32 {
  const m = A.length;
  if (m === 0) throw new Error(`${name}: empty matrix`);
  const n = A[0].length;
  if (m !== n) throw notSquareError(`${name}: matrix must be square (got ${m}x${n})`);
  return n;
}
