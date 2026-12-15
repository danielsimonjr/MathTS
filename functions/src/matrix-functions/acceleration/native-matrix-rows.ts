import {
  decompositionInputToNestedArray,
  isDenseMatrix,
  isSparseMatrix,
  type DecompositionMatrixInput,
} from '@danielsimonjr/mathts-matrix';
import { isMatrix } from '../../shared/is.js';

type MatrixContainer = Extract<DecompositionMatrixInput, { toArray(): unknown }>;

/** Row data or a dense, sparse or boxed matrix accepted by the numeric matrix reader. */
export type NativeMatrixInput<Rows> = Rows | MatrixContainer;

function isMatrixContainer(input: unknown): input is MatrixContainer {
  return isDenseMatrix(input) || isSparseMatrix(input) || isMatrix(input);
}

/** Read numeric matrix rows. Row arrays keep their identity, including ragged input. */
export function nativeMatrixRows<Rows>(input: NativeMatrixInput<Rows>): Rows | number[][] {
  return isMatrixContainer(input) ? decompositionInputToNestedArray(input) : input;
}
