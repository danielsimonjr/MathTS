/** Shared matrix factory and collection support for typed domains. */
export * from './allocation.js';
export * from './collection-rows.js';
export * from './collection-shape.js';
export * from './f64-kernels.js';
export * from './matrix-bridge.js';
export * from './sparse-adapter.js';
export type * from './elementwise-types.js';
export type { BridgeMatrix, BridgeMatrixValue as MatrixValue } from './bridge-matrix.js';
export { createCtranspose } from './matrix-factories/ctranspose.js';
export { createDet, unscaledDet } from './matrix-factories/det.js';
export { determinantFromPivots } from './matrix-factories/determinant-scale.js';
export { createDiag, createDiagForCompat } from './matrix-factories/diag.js';
export { orderedDenseDot, orderedSparseDot } from './matrix-factories/dot-traversal.js';
export { createDot } from './matrix-factories/dot.js';
export { buildEigs, createEigs, defineRemovedVectorsGetter } from './matrix-factories/eigs.js';
export { createFlatten } from './matrix-factories/flatten.js';
export { createIdentity } from './matrix-factories/identity.js';
export { createInv, createInvForCompat } from './matrix-factories/inv.js';
export { createMapSlices, createCompatMapSlices } from './matrix-factories/mapSlices.js';
export {
  acceleratedInv,
  NATIVE_MATRIX_THRESHOLD,
  isLargeNumericSquare,
} from './matrix-factories/native-inverse.js';
export {
  LUSOLVE_SINGULAR_MESSAGE,
  isBadLuFactorPivot,
  pivotTolerance,
} from './matrix-factories/pivot-tolerance.js';
export { createQr } from './matrix-factories/qr.js';
export { createReshape } from './matrix-factories/reshape.js';
export { createSize } from './matrix-factories/size.js';
export { createSolveNumberOps, type SolveNumberOps } from './matrix-factories/solveNumberOps.js';
export {
  createSolveValidation,
  denseRightHandSide,
  nonSquareSolveError,
} from './matrix-factories/solveValidation.js';
export { createTranspose } from './matrix-factories/transpose.js';
export { createUsolve } from './matrix-factories/usolve.js';
export { createZeros } from './matrix-factories/zeros.js';
export { createZerosAndOnes, type Dependencies } from './matrix-factories/zerosAndOnes.js';
export { dimensionNumber } from './dimension-number.js';
export {
  mixedOrderRows,
  scalarEquality,
  unitComparisonRow,
  tolEqualBigNumber,
  tolEqualComplex,
  tolEqualNumber,
} from './live-tolerance.js';
export {
  assertRectangular,
  assertNumberScalar,
  collectionSize,
  hasNaN,
  isNumberMatrix,
  matrixRows,
  numberVector,
  sparseToArray,
  squareOrder,
  type MatrixArgument,
  type ScientificVector,
  type SparseLike,
  type VectorMatrix,
  vectorCoordinates,
  vectorMatrixEntries,
} from './number-matrix.js';
export {
  collectionBinaryRows,
  unitSiValue,
  unitsEqual,
  comparisonRows,
  registerCollectionBinary,
  unitValuesCompare,
} from './collection-binary.js';
export { assertInnerDimensions, sparseProduct, cscProduct } from './sparse-product.js';
export * from './reduction-input.js';
export { complexRows } from './complex-rows.js';
