import { NATIVE_MATRIX_BRAND } from '@danielsimonjr/mathts-core/internal';

type MatrixValue = { toArray(): unknown };

type StorageMatrix = MatrixValue & {
  isMatrix: true;
  storage(): string;
};

function isStorageMatrix(value: unknown): value is StorageMatrix {
  if (typeof value !== 'object' || value === null) return false;
  const matrix = value as Partial<StorageMatrix>;
  return (
    matrix.isMatrix === true &&
    typeof matrix.toArray === 'function' &&
    typeof matrix.storage === 'function'
  );
}

type NativeMatrix = MatrixValue & {
  [NATIVE_MATRIX_BRAND]: true;
  type: string;
};

function isNativeMatrix(value: unknown): value is NativeMatrix {
  return (
    typeof value === 'object' &&
    value !== null &&
    (value as Partial<NativeMatrix>)[NATIVE_MATRIX_BRAND] === true
  );
}

function asSparse(value: unknown): MatrixValue | undefined {
  if (isNativeMatrix(value) && value.type === 'SparseMatrix') return value;
  if (isStorageMatrix(value) && value.storage() === 'sparse') return value;
  return undefined;
}

function isMatrix(value: unknown): value is MatrixValue {
  return isStorageMatrix(value) || isNativeMatrix(value);
}

interface SparseElementwiseBinaryOptions {
  toDense(data: unknown): unknown;
  toSparse(data: unknown): unknown;
  isScalar(value: unknown): boolean;
  isZero(value: unknown): boolean;
  normalizeScalar?(value: unknown): unknown;
}

/**
 * Adapt a broadcast-capable binary operation to evaluate implicit sparse zeros.
 * The affected sparse operands are materialized as dense matrices for evaluation.
 *
 * A pair of sparse operands returns a sparse result. With a scalar, sparse
 * storage survives if applying the operation to the implicit zero and scalar
 * yields zero. A sparse operand paired with a dense matrix or array uses the
 * dense result. Operand order is preserved for testing the implicit zero.
 *
 * @param operation - Binary operation accepting dense matrices and scalars.
 * @param options - Result factories and scalar rules for the operation.
 * @returns Elementwise binary operation with the specified sparse behavior.
 */
export function adaptSparseElementwiseBinary(
  operation: (left: unknown, right: unknown) => unknown,
  options: SparseElementwiseBinaryOptions
): (left: unknown, right: unknown) => unknown {
  const { toDense, toSparse, isScalar, isZero, normalizeScalar } = options;
  const sparsifyResult = (result: unknown): unknown =>
    isMatrix(result) ? toSparse(result.toArray()) : result;

  return (left, right) => {
    const leftSparse = asSparse(left);
    const rightSparse = asSparse(right);
    if (leftSparse && rightSparse) {
      return sparsifyResult(
        operation(toDense(leftSparse.toArray()), toDense(rightSparse.toArray()))
      );
    }
    const sparse = leftSparse ?? rightSparse;
    if (!sparse) return operation(left, right);

    const other = leftSparse ? right : left;
    if (Array.isArray(other) || isMatrix(other)) {
      return operation(
        leftSparse ? toDense(leftSparse.toArray()) : left,
        rightSparse ? toDense(rightSparse.toArray()) : right
      );
    }
    if (!isScalar(other)) return operation(left, right);

    const scalar = normalizeScalar ? normalizeScalar(other) : other;
    const zeroResult = leftSparse ? operation(0, scalar) : operation(scalar, 0);
    const dense = toDense(sparse.toArray());
    const result = leftSparse ? operation(dense, scalar) : operation(scalar, dense);
    return isZero(zeroResult) ? sparsifyResult(result) : result;
  };
}
