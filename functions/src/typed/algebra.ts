/**
 * Typed Algebra Functions
 *
 * Native TypeScript implementations of polynomial operations, expression
 * manipulation, and algebraic utilities. Polynomial functions work with
 * coefficient arrays where index corresponds to power (e.g., [1, 2, 3]
 * represents 1 + 2x + 3x^2). Expression manipulation functions operate
 * on string expressions.
 *
 * @packageDocumentation
 */

import {
  variables,
  expand,
  collect,
  polyval,
  polyadd,
  polymul,
  polyder,
  polynomialGCD,
  polynomialLCM,
  polynomialQuotient,
  polynomialRemainder,
  degree,
  coefficientList,
  discriminant,
  resultant,
  factor,
  cancel,
  together,
  apart,
  differences,
} from './algebra/operations.js';
import './polynomial/canonical-form.js';

import { trigExpand, trigReduce, trigToExp, expToTrig } from './algebra/trig-identities.js';
import { rewrite, type RewriteTarget } from './algebra/rewrite.js';
import {
  tangentLine,
  reduce,
  combine,
  complexExpand,
  normalForm,
  powerExpand,
  fullSimplify,
  element,
  eliminate,
  symbolicPartialDerivative,
  functionExpand,
} from './algebra/utilities.js';

export type { RewriteTarget };
export {
  variables,
  expand,
  collect,
  polyval,
  polyadd,
  polymul,
  polyder,
  polynomialGCD,
  polynomialLCM,
  polynomialQuotient,
  polynomialRemainder,
  degree,
  coefficientList,
  discriminant,
  resultant,
  factor,
  cancel,
  together,
  apart,
  differences,
  trigExpand,
  trigReduce,
  trigToExp,
  expToTrig,
  rewrite,
  tangentLine,
  reduce,
  combine,
  complexExpand,
  normalForm,
  powerExpand,
  fullSimplify,
  element,
  eliminate,
  symbolicPartialDerivative,
  functionExpand,
};
export type {
  PolyValOptions,
  PolyDerOptions,
  PolyDerBinaryOptions,
  PolyDerQuotientResult,
} from './algebra/operations.js';

// =============================================================================
// Combined Export
// =============================================================================

/**
 * All algebra functions combined.
 */
export const typedAlgebra = {
  // Polynomial Operations
  polyval,
  polyadd,
  polymul,
  polyder,
  polynomialGCD,
  polynomialLCM,
  polynomialQuotient,
  polynomialRemainder,
  degree,
  coefficientList,
  discriminant,
  differences,

  // Expression Manipulation
  expand,
  factor,
  collect,
  variables,
  cancel,
  together,
  apart,
  trigExpand,
  trigReduce,
  trigToExp,
  expToTrig,
  rewrite,

  // Other
  tangentLine,
  reduce,
  combine,
  complexExpand,
  normalForm,
  powerExpand,
  fullSimplify,
  element,
  eliminate,
  symbolicPartialDerivative,
  functionExpand,
  resultant,
};
