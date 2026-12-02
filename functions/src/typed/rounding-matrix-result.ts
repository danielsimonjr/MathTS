import { SparseMatrix, isDenseMatrix, isSparseMatrix } from '@danielsimonjr/mathts-matrix';
import type { DenseMatrix } from '@danielsimonjr/mathts-matrix';
import { BridgeDenseMatrix, BridgeSparseMatrix } from '../factories/matrix-bridge.js';
import { cscToPublic, denseToPublic } from '../factories/sparse-adapter.js';

/** Find the matrix-package operand of a call with exactly one JavaScript number. */
export function matrixWithNumber(
  left: unknown,
  right: unknown
): DenseMatrix | SparseMatrix | undefined {
  const matrix = typeof left === 'number' ? right : typeof right === 'number' ? left : undefined;
  return isDenseMatrix(matrix) || isSparseMatrix(matrix) ? matrix : undefined;
}

/** Restore native storage after the rounding factory has applied its value and precision rules. */
export function nativeRoundingResult(
  result: unknown,
  operand: DenseMatrix | SparseMatrix
): unknown {
  const native =
    result instanceof BridgeDenseMatrix
      ? denseToPublic(result)
      : result instanceof BridgeSparseMatrix
        ? cscToPublic(result)
        : result;
  if (isSparseMatrix(operand) && isDenseMatrix(native)) {
    // Sparse zero would erase a signed zero from the factory's dense result.
    return native.toFlatArray().some((entry) => Object.is(entry, -0))
      ? native
      : SparseMatrix.fromDense(native);
  }
  if (isDenseMatrix(operand) && isSparseMatrix(native)) return native.toDense();
  return Array.isArray(native) ? result : native;
}
