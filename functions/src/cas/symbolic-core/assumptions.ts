/**
 * Symbolic assumptions API (`assume`, `assumeAlso`, `assumeFunction`,
 * `getAssumptions`, `clearAssumptions`, `assumptionsOf`, `withAssumptions`,
 * `$Assumptions`, and all 13 mathematical domain constants) (#1618).
 *
 * @packageDocumentation
 */

import {
  $Assumptions,
  type AssumeOptions,
  type AssumptionDomain,
  type AssumptionInput,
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
  assumptions,
  assumptionsOf,
  normalizeAssumptionTarget,
  setGlobalAssumption,
  withAssumptions,
} from '../../typed/algebra/assumptions-store.js';

export {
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
  assumptionsOf,
  withAssumptions,
};
export type { AssumeOptions, AssumptionDomain, AssumptionInput };

/**
 * Declare an assumption about a variable's or function's properties, or parse
 * a relational/domain statement such as `'x > 0'`, `'f(x) > 0'`, or
 * `'Element(x, PositiveReals)'`.
 *
 * By default accumulates onto existing assumptions on the target (preserving
 * MathTS behavior). Pass `{ replace: true }` for MATLAB-style replacement.
 *
 * @param targetOrStatement - Variable name, function name/call (`'f'` or `'f(x)'`), or relational statement
 * @param property - Property name (`'real'`, `'positive'`, `'PositiveReals'`, ...) or {@link AssumptionDomain}
 * @param options - Optional `{ replace?: boolean }` flag
 *
 * @example
 * assume('x', 'positive')
 * assume('n', PositiveIntegers)
 * assume('f(x)', 'positive')
 * assume('x > 0')
 */
export function assume(
  targetOrStatement: string,
  property?: string | AssumptionDomain,
  options?: AssumeOptions
): void {
  setGlobalAssumption(targetOrStatement, property, options);
}

/**
 * Append an additional assumption onto a variable or function without clearing
 * existing assumptions (MATLAB `assumeAlso` equivalent).
 *
 * @param targetOrStatement - Variable name, function name/call, or relational statement
 * @param property - Property name or {@link AssumptionDomain} (omit when passing a relational statement)
 *
 * @example
 * assume('x', 'real')
 * assumeAlso('x', 'positive')
 */
export function assumeAlso(targetOrStatement: string, property?: string | AssumptionDomain): void {
  setGlobalAssumption(targetOrStatement, property, { replace: false });
}

/**
 * Declare a symbolic assumption on a function name or function application
 * (Mathcad `assume` on functions equivalent).
 *
 * Consulted automatically by `assumptionsOf`, `casSimplify`, `fullSimplify`,
 * `powerExpand`, and `refine` when simplifying expressions such as
 * `sqrt(f(x)^2)` or `abs(f(x))`.
 *
 * @param fnOrCall - Function name (`'f'`) or call (`'f(x)'`)
 * @param property - Property name or {@link AssumptionDomain}
 * @param options - Optional `{ replace?: boolean }` flag
 */
export function assumeFunction(
  fnOrCall: string,
  property: string | AssumptionDomain,
  options?: AssumeOptions
): void {
  if (typeof fnOrCall !== 'string' || fnOrCall.trim().length === 0) {
    throw new TypeError('assumeFunction expects a non-empty function name or call string');
  }
  setGlobalAssumption(fnOrCall, property, options);
}

/**
 * Query directly stored assumptions about a variable or function.
 *
 * @param varName - Variable or function target name
 * @returns Set of stored properties, or empty set if none
 */
export function getAssumptions(varName: string): Set<string> {
  return assumptions.get(normalizeAssumptionTarget(varName)) ?? new Set();
}

/**
 * Clear all assumptions about a variable or function (or all targets when omitted).
 *
 * @param varName - Variable/function name, or undefined to clear all
 */
export function clearAssumptions(varName?: string): void {
  if (varName) {
    assumptions.delete(normalizeAssumptionTarget(varName));
  } else {
    assumptions.clear();
  }
}
