/**
 * Symbolic arrays, symmetrized arrays, vector orders, padding and part specifications (#1704).
 *
 * @packageDocumentation
 */

export { PadLeft, PadRight } from './list-padding.js';
export type { PadSize } from './list-padding.js';
export { Span, NonThreadable, isNonThreadable, vec, vhlookup } from './part-specs.js';
export type {
  SpanEnd,
  SpanSpec,
  NonThreadableValue,
  VhlookupModifier,
  VhlookupTest,
  VhlookupOptions,
} from './part-specs.js';
export {
  Vectors,
  Matrices,
  VectorSymbol,
  MatrixSymbol,
  SymbolicZerosArray,
  SymbolicOnesArray,
  SymbolicIdentityArray,
  SymbolicDeltaProductArray,
  Indexed,
} from './symbolic-arrays.js';
export type { ArrayMatrixDimensions, ArrayIndexName, IndexedExpr } from './symbolic-arrays.js';
export { SymmetrizedArray, Symmetrize, TensorWedge } from './symmetrized-array.js';
export type {
  SlotSymmetryName,
  SlotSymmetry,
  PermutationSymmetry,
  ArraySymmetry,
  SymmetrizedRule,
  SymmetrizedArrayObject,
} from './symmetrized-array.js';
export { TargetStructure, UnitVector } from './target-structure.js';
export type {
  TargetStructureName,
  StructuredArray,
  UnitVectorOptions,
} from './target-structure.js';
export { VectorGreater, VectorGreaterEqual, VectorLess, VectorLessEqual } from './vector-order.js';
export type { OrderingCone } from './vector-order.js';
