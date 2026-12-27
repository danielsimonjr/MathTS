/**
 * Symbolic CAS (Computer Algebra System) Functions
 *
 * Provides symbolic/semi-symbolic math functions for calculus, transforms,
 * series expansions, equation solving, and advanced algebra. Functions work
 * with expression strings and use numerical evaluation via the expression
 * evaluator when symbolic approaches are not feasible.
 *
 * Categories:
 * - Calculus (8): integrate, limit, partialDerivative, directionalDerivative,
 *   gradientSymbolic, jacobian, laplacian, divergence
 * - Transforms (4): laplace, inverseLaplace, fourierSeries, zTransform
 * - Series (4): taylor, multivariateTaylor, series, seriesCoefficient
 * - Solver (4): solve, implicitDiff, summation, symbolicProduct
 * - Advanced: asymptotic, groebnerBasis, minimalPolynomial,
 *   toRadicals, piecewise, odeGeneral, curl
 * - Batch CAS (4): simplify, derivative, expand, factor
 * - Assumptions: assume, getAssumptions, clearAssumptions
 *
 * @packageDocumentation
 */

/**
 * The errors that a CAS function throws for a polynomial of a degree above 1000
 * (`PolynomialDegreeError`) or with more than 10000 terms (`PolynomialSizeError`). Both are a
 * `RangeError`.
 */
export { PolynomialDegreeError } from './internal.js';
export { PolynomialSizeError } from '../../../../functions/src/typed/polynomial/size-limits.js';

/** The error that `laplace` and `inverseLaplace` throw for an input outside their rules. */
export { NoClosedFormError } from './internal.js';
export {
  integrate,
  limit,
  partialDerivative,
  directionalDerivative,
  gradientSymbolic,
  jacobian,
  laplacian,
  divergence,
} from './internal.js';
export { laplace, inverseLaplace, fourierSeries, zTransform } from './internal.js';
export { taylor, multivariateTaylor, series, seriesCoefficient } from './internal.js';
export {
  type SolveOptions,
  type SolveResult,
  type ExactSolution,
  type SymbolicBound,
  solve,
  solveExact,
  implicitDiff,
  summation,
  symbolicProduct,
  symbolicSum,
  symbolicProd,
} from './internal.js';
export {
  type AssumptionBounds,
  type AssumeOptions,
  type AssumptionDomain,
  type AssumptionInput,
  assume,
  assumeAlso,
  assumeFunction,
  getAssumptions,
  getAssumptionBounds,
  hasAssumption,
  clearAssumptions,
  assumptionsOf,
  withAssumptions,
  $Assumptions,
  Booleans,
  NegativeIntegers,
  NegativeRationals,
  NegativeReals,
  NonNegativeIntegers,
  NonNegativeRationals,
  NonNegativeReals,
  NonPositiveIntegers,
  NonPositiveRationals,
  NonPositiveReals,
  PositiveIntegers,
  PositiveRationals,
  PositiveReals,
} from './internal.js';
export type {
  BuchbergerOptions,
  MonomialOrder,
} from '../../../../functions/src/typed/polynomial/ideal.js';
export {
  asymptotic,
  groebnerBasis,
  minimalPolynomial,
  toRadicals,
  piecewise,
  odeGeneral,
  curl,
  inverseLaplaceTransform,
} from './internal.js';
export {
  CAS_BATCH_THRESHOLD,
  casSimplify,
  casDerivative,
  casExpand,
  casFactor,
} from './internal.js';
