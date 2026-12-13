import { arraySize as size } from '@danielsimonjr/mathts-core/internal';

/**
 * Form the Kronecker product of nested arrays using caller-supplied scalar multiplication.
 * Pad the leading dimensions of a lower-rank operand with singleton dimensions.
 */
export function createKronArrayKernel(multiplyScalar: (x: unknown, y: unknown) => unknown) {
  return function _kron(a: unknown[], b: unknown[], rank = -1): unknown[] {
    if (rank < 0) {
      rank = size(a).length;
      let bRank = size(b).length;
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
