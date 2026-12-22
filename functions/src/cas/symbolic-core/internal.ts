/**
 * Keep the original dependency and declaration order in the CAS bundle.
 * Forward references use this private barrel only inside function bodies.
 * The public barrel selects the original API and omits the shared helpers.
 * @packageDocumentation
 */
export { antiderivativeReciprocal } from '../integration/antiderivative.js';
export { solveElementary } from '../equation-solving/elementary-solve.js';
export {
  type AstNode,
  MAX_POLYNOMIAL_DEGREE,
  PolynomialDegreeError,
  callName,
  constantValue,
  containsSymbol,
  operatorName,
  parseTree,
  polynomialCoefficients,
} from './syntax-tree.js';
export { closedFormRoots, snapRoot } from '../equation-solving/closed-form-roots.js';
export { jetCoefficients, jetValueIsZero } from '../series/taylor-jet.js';
export {
  exactLinearRoot,
  exactLinearText,
  exactQuadraticRoots,
  powerRuleText,
} from '../equation-solving/exact-roots.js';
export { NoClosedFormError } from './no-closed-form.js';
export * from './helpers.js';
export * from './calculus.js';
export * from './transforms.js';
export * from './series.js';
export * from './solver.js';
export * from './symbolic-sum-prod.js';
export * from './assumptions.js';
export * from './advanced.js';
export * from './batch.js';
