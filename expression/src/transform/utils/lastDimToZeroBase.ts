import { isCollection } from '../../guards/is.js';
import { dimToZeroBase, isNumberOrBigNumber } from './dimToZeroBase.js';

const denseMatrixBrand = Symbol.for('mathts.matrix.DenseMatrix');
const sparseMatrixBrand = Symbol.for('mathts.matrix.SparseMatrix');

/** Native matrix-package instances use shared prototype brands across package copies. */
function isNativeMatrix(value: unknown): boolean {
  if (!value || typeof value !== 'object') return false;
  const matrix = value as Record<symbol, unknown>;
  return matrix[denseMatrixBrand] === true || matrix[sparseMatrixBrand] === true;
}
/**
 * Change last argument dim from one-based to zero-based.
 */
export function lastDimToZeroBase(args: unknown[]): unknown[] {
  // The last number among the arguments after the collection is the dimension, as in
  // mathjs 15.3.0: `std(A, dim, normalization)` has it before the normalization (#1788).
  if (args.length >= 2 && (isCollection(args[0]) || isNativeMatrix(args[0]))) {
    for (let i = args.length - 1; i >= 1; i--) {
      const dim = args[i];
      if (isNumberOrBigNumber(dim)) {
        args = args.slice();
        args[i] = dimToZeroBase(dim);
        break;
      }
    }
  }
  return args;
}
