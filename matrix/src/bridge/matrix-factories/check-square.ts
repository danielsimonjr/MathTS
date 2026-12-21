import { notSquareError } from '@danielsimonjr/mathts-core/internal';
/** Assert that A is square, return dimension n. */
export function assertSquare(A: number[][], name: string): number {
  const m = A.length;
  if (m === 0) throw new Error(`${name}: empty matrix`);
  const n = A[0].length;
  if (m !== n) throw notSquareError(`${name}: matrix must be square (got ${m}x${n})`);
  return n;
}
