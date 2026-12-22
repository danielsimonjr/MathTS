/**
 * Matrix Type Exports
 * @packageDocumentation
 */

export { Matrix, isMatrix, isNativeMatrix } from './Matrix.js';
export type {
  MatrixDimensions,
  MatrixIndex,
  SliceSpec,
  MatrixEntry,
  MatrixType,
} from './Matrix.js';

export { DenseMatrix, isDenseMatrix } from './DenseMatrix.js';
export { DENSE_MATRIX_MAX_ELEMENTS, assertDenseMatrixSize } from './dense/limits.js';

export { SparseMatrix, isSparseMatrix } from './SparseMatrix.js';
export type { DenseMatrixJSON, SparseMatrixJSON } from './matrix-json.js';

export {
  CsrMatrix,
  CscMatrix,
  CooMatrix,
  DokMatrix,
  LilMatrix,
  DiaMatrix,
  BsrMatrix,
  tocsr,
  tocsc,
  tocoo,
  todok,
  tolil,
  todia,
  tobsr,
  issparse,
  isspmatrix,
} from './sparse-formats/formats.js';
export type { AnySparseMatrix, SparseMatrixInput } from './sparse-formats/formats.js';
export type {
  SparseFormat,
  CsrComponents,
  CscComponents,
  SparseFormatBase,
  CscMatrixLike,
  CooMatrixLike,
  DokMatrixLike,
  LilMatrixLike,
  DiaMatrixLike,
  BsrMatrixLike,
} from './sparse-formats/format-types.js';
