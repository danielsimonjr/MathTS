/**
 * Exact and structured matrix decompositions (#1704).
 *
 * @packageDocumentation
 */

export {
  HermiteReduce,
  HermiteDecomposition,
  SmithReduce,
  SmithDecomposition,
} from './integer-forms.js';
export type {
  IntegerMatrixInput,
  HermiteDecompositionResult,
  SmithDecompositionResult,
} from './integer-forms.js';
export { PfaffianDet, LDLDecomposition } from './pfaffian-ldl.js';
export type { LDLDecompositionResult } from './pfaffian-ldl.js';
export {
  PolynomialHermiteDecomposition,
  PolynomialHermiteReduce,
  PolynomialSmithDecomposition,
  PolynomialSmithReduce,
  PopovDecomposition,
} from './polynomial-forms.js';
export type {
  CoefficientOutputOptions,
  PolynomialResultEntry,
  PolynomialHermiteResult,
  PolynomialSmithResult,
  PopovDecompositionResult,
} from './polynomial-forms.js';
export { RankDecomposition, RangeSpace, DrazinInverse } from './rank-forms.js';
export type { RankToleranceOptions, RankDecompositionResult } from './rank-forms.js';
export type {
  PolynomialEntry,
  PolynomialMatrixInput,
  PolynomialMatrixOptions,
} from './rational-polynomial.js';
export type { ExactScalar, ExactMatrixInput, ExactMatrixEntry } from './scalar-field.js';
export { FrobeniusReduce, FrobeniusDecomposition, JordanReduce } from './similarity-forms.js';
export type { FrobeniusDecompositionResult } from './similarity-forms.js';
export { EigenvalueDecomposition, OrderedSchurDecomposition } from './spectral-forms.js';
export type {
  EigenvalueDecompositionResult,
  SchurOrderName,
  SchurOrder,
  OrderedSchurResult,
  OrderedGeneralizedSchurResult,
} from './spectral-forms.js';
