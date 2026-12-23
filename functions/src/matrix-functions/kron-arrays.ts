import { arraySize as size } from '@danielsimonjr/mathts-core/internal';
import { assertAllocSize } from '../shared/limits.js';

/** Leading-one pad so both operands share `rank` dimensions. */
function padRank(shape: number[], rank: number): number[] {
  return [...Array<number>(rank - shape.length).fill(1), ...shape];
}

/**
 * Form the Kronecker product of nested arrays using caller-supplied scalar multiplication.
 * Pad the leading dimensions of a lower-rank operand with singleton dimensions.
 */
export function createKronArrayKernel(multiplyScalar: (x: unknown, y: unknown) => unknown) {
  return function _kron(a: unknown[], b: unknown[], rank = -1): unknown[] {
    if (rank < 0) {
      const shapeA = size(a);
      const shapeB = size(b);
      rank = shapeA.length;
      let bRank = shapeB.length;
      const outRank = Math.max(rank, bRank);
      const paddedA = padRank(shapeA, outRank);
      const paddedB = padRank(shapeB, outRank);
      assertAllocSize(
        'kron',
        paddedA.map((n, i) => n * (paddedB[i] as number))
      );
      for (; rank < bRank; rank++) a = [a];
      while (bRank++ < rank) b = [b];
    }

    const multiply =
      rank === 1
        ? multiplyScalar
        : (left: unknown, right: unknown) => _kron(left as unknown[], right as unknown[], rank - 1);
    return a.flatMap((left) => b.map((right) => multiply(left, right)));
  };
}
