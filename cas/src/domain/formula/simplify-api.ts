/**
 * CAS refinement and simplification-option API for `@danielsimonjr/mathts-functions` (#1618):
 * - `refine` (Mathematica `Refine`)
 * - `complexityFunction` (Mathematica `ComplexityFunction`)
 * - `excludedForms` (Mathematica `ExcludedForms`)
 * - `generateConditions` (Mathematica `GenerateConditions`)
 * - `timeConstraint` (Mathematica `TimeConstraint`)
 * - `transformationFunctions` (Mathematica `TransformationFunctions`)
 *
 * @packageDocumentation
 */

import { type AssumptionInput } from '../../../../functions/src/typed/algebra/assumptions-store.js';
import {
  type CasSimplifyOptions,
  type ComplexityFunction,
  type ExcludedFormPattern,
  type ExcludedFormsSpec,
  type GeneratedConditionsResult,
  type TimeConstraintSpec,
  type TransformationFunctionsSpec,
  type TransformationStep,
  complexityFunction,
  excludedForms,
  generateConditions,
  refineExpr,
  timeConstraint,
  transformationFunctions,
} from '../../../../functions/src/typed/algebra/symbolic-simplify.js';

export type {
  CasSimplifyOptions,
  ComplexityFunction,
  ExcludedFormPattern,
  ExcludedFormsSpec,
  GeneratedConditionsResult,
  TimeConstraintSpec,
  TransformationFunctionsSpec,
  TransformationStep,
};

export {
  complexityFunction,
  excludedForms,
  generateConditions,
  timeConstraint,
  transformationFunctions,
};

/**
 * Refine a symbolic expression using active global assumptions and optional
 * local assumptions (Mathematica `Refine[expr, assum]`).
 *
 * Consults `assumptionsOf` (both variable and function assumptions) plus any
 * local assumptions passed in `assumptions` (object map, relational string
 * like `'x > 0'`, or array of relational strings).
 *
 * @param expr - Mathematical expression string
 * @param assumptions - Optional local assumptions layered over the global store
 * @param options - Optional additional simplification options
 * @returns Refined expression string
 *
 * @example
 * refine('sqrt(x^2)', 'x > 0')     // => 'x'
 * refine('sqrt(x^2)', 'x < 0')     // => '-x'
 * refine('sqrt(x^2)', 'x in Reals') // => 'abs(x)'
 */
export function refine(
  expr: string,
  assumptions?: AssumptionInput,
  options?: Omit<CasSimplifyOptions, 'assumptions'>
): string {
  return refineExpr(expr, assumptions, options);
}
