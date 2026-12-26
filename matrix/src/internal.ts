/** Shared matrix factory and collection support for typed domains. */
export * from './bridge/allocation.js';
export * from './bridge/collection-rows.js';
export * from './bridge/collection-shape.js';
export * from './bridge/f64-kernels.js';
export * from './bridge/matrix-bridge.js';
export * from './bridge/sparse-adapter.js';
export type * from './bridge/elementwise-types.js';
export type {
  BridgeMatrix,
  BridgeMatrixValue as MatrixValue,
  Matrix as PublicMatrix,
  Complex as PublicComplex,
  PolarCoordinates as PublicPolarCoordinates,
  FormatOptions as PublicFormatOptions,
  Index as PublicIndex,
} from './bridge/bridge-matrix.js';
export { createCtranspose } from './bridge/matrix-factories/ctranspose.js';
export { createDet, unscaledDet } from './bridge/matrix-factories/det.js';
export { determinantFromPivots } from './bridge/matrix-factories/determinant-scale.js';
export { createDiag, createDiagForCompat } from './bridge/matrix-factories/diag.js';
export { orderedDenseDot, orderedSparseDot } from './bridge/matrix-factories/dot-traversal.js';
export { createDot } from './bridge/matrix-factories/dot.js';
export {
  buildEigs,
  createEigs,
  defineRemovedVectorsGetter,
} from './bridge/matrix-factories/eigs.js';
export { createFlatten } from './bridge/matrix-factories/collection-ops/flatten.js';
export { createIdentity } from './bridge/matrix-factories/identity.js';
export { createInv, createInvForCompat } from './bridge/matrix-factories/inv.js';
export {
  createMapSlices,
  createCompatMapSlices,
} from './bridge/matrix-factories/collection-ops/mapSlices.js';
export {
  acceleratedInv,
  NATIVE_MATRIX_THRESHOLD,
  isLargeNumericSquare,
} from './bridge/matrix-factories/native-inverse.js';
export {
  LUSOLVE_SINGULAR_MESSAGE,
  isBadLuFactorPivot,
  pivotTolerance,
} from './bridge/matrix-factories/pivot-tolerance.js';
export { createQr, createQrForCompat } from './bridge/matrix-factories/qr.js';
export { createReshape } from './bridge/matrix-factories/collection-ops/reshape.js';
export { createSize } from './bridge/matrix-factories/collection-ops/size.js';
export {
  createSolveNumberOps,
  type SolveNumberOps,
} from './bridge/matrix-factories/solve-number-ops.js';
export {
  createSolveValidation,
  denseRightHandSide,
  nonSquareSolveError,
} from './bridge/matrix-factories/solve-validation.js';
export { createTranspose } from './bridge/matrix-factories/transpose.js';
export { createUsolve } from './bridge/matrix-factories/usolve.js';
export { createZeros } from './bridge/matrix-factories/zeros.js';
export { createZerosAndOnes, type Dependencies } from './bridge/matrix-factories/zeros-and-ones.js';
export { dimensionNumber } from './bridge/dimension-number.js';
export {
  mixedOrderRows,
  scalarEquality,
  unitComparisonRow,
  tolEqualBigNumber,
  tolEqualComplex,
  tolEqualNumber,
} from './bridge/live-tolerance.js';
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
} from './bridge/number-matrix.js';
export {
  collectionBinaryRows,
  unitSiValue,
  unitsEqual,
  comparisonRows,
  registerCollectionBinary,
  unitValuesCompare,
} from './bridge/collection-binary.js';
export { assertInnerDimensions, sparseProduct, cscProduct } from './bridge/sparse-product.js';
export * from './bridge/reduction-input.js';
export * from './bridge/axis-reduction.js';
export { complexRows } from './bridge/complex-rows.js';
export {
  attachDerivativeUnit,
  attachIntegralUnit,
  convertQueryPoint,
  convertToUnitScale,
  createUnitCallbackAdapter,
  createUnitResidualAdapter,
  createUnitVectorCallbackAdapter,
  derivedUnitScale,
  extractHeterogeneousUnitVector,
  extractNumericOrUnitVector,
  isUnitValue,
  normalizeLimits,
  normalizeScalarUnit,
  normalizeUnitBounds,
  packUnitVectorResult,
  unitToFiniteNumber,
  unitToNumber,
  valuelessUnit,
  wrapUnit,
  wrapUnitVector,
  type NumericOrUnit,
  type NumericOrUnitVector,
} from './bridge/numeric-unit-adapters.js';
export {
  attachUnitScale,
  coherentUnitSystem,
  combineUnitScales,
  holdsUnits,
  offsetFreeUnit,
  polynomialCoefficientScales,
  reduceUnitSystem,
  unitMatrixRows,
  unitRhsColumns,
  type NumericOrUnitMatrix,
  type UnitLinearSystem,
} from './operations/unit-linear-system.js';
export * from './bridge/matrix-factories/ordering/compare.js';
export * from './bridge/matrix-factories/ordering/compareUnits.js';
export * from './bridge/matrix-factories/ordering/complex-order.js';
export * from './bridge/matrix-factories/ordering/larger.js';
export * from './bridge/matrix-factories/collection-ops/map.js';
export * from './bridge/matrix-factories/ordering/smaller.js';
export * from './bridge/matrix-factories/ordering/smallerEq.js';
export * from './bridge/matrix-factories/cholesky.js';
export * from './bridge/matrix-factories/check-square.js';
export * from './bridge/matrix-factories/native-det-eigs.js';
export {
  csrMatvecWasm,
  csrPageRankWasm,
  csrEigenvectorCentralityWasm,
} from './backends/wasm/spmv-wasm.js';
export { createMatrixFromColumns } from './bridge/matrix-factories/builders/matrixFromColumns.js';
export { createMatrixFromFunction } from './bridge/matrix-factories/builders/matrixFromFunction.js';
export { createMatrixFromRows } from './bridge/matrix-factories/builders/matrixFromRows.js';
export { createOnes } from './bridge/matrix-factories/builders/ones.js';
export { createRange } from './bridge/matrix-factories/builders/range.js';
export { createRotationMatrix } from './bridge/matrix-factories/builders/rotationMatrix.js';
export { createCount } from './bridge/matrix-factories/iteration/count.js';
export { createDiff } from './bridge/matrix-factories/iteration/diff.js';
export { createFilter } from './bridge/matrix-factories/iteration/filter.js';
export { createForEach } from './bridge/matrix-factories/iteration/forEach.js';
export { createKronArrayKernel } from './bridge/matrix-factories/linear-algebra/kron-arrays.js';
export { createCross } from './bridge/matrix-factories/linear-algebra/cross.js';
export { createKron } from './bridge/matrix-factories/linear-algebra/kron.js';
export {
  createPinv,
  rankFactorizationPinv,
} from './bridge/matrix-factories/linear-algebra/pinv.js';
export {
  createSqrtm,
  createSqrtmForCompat,
} from './bridge/matrix-factories/linear-algebra/sqrtm.js';
export { createTrace } from './bridge/matrix-factories/linear-algebra/trace.js';
export { createColumn } from './bridge/matrix-factories/shape/column.js';
export { createConcat, createConcatForCompat } from './bridge/matrix-factories/shape/concat.js';
export { createGetMatrixDataType } from './bridge/matrix-factories/shape/getMatrixDataType.js';
export { createResize, createCompatResize } from './bridge/matrix-factories/shape/resize.js';
export { createRotate } from './bridge/matrix-factories/shape/rotate.js';
export { createRow } from './bridge/matrix-factories/shape/row.js';
export { createSqueeze } from './bridge/matrix-factories/shape/squeeze.js';
