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
  isAssumptionDomain,
  normalizeAssumptionTarget,
  setGlobalAssumption,
  withAssumptions,
} from '../../../../functions/src/typed/algebra/assumptions-store.js';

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

/** Numeric interval constraint for a variable (Mathcad `RealRange` / inequality assumptions). */
export interface AssumptionBounds {
  /** Lower bound (finite number or `-Infinity`). */
  min: number;
  /** Upper bound (finite number or `+Infinity`). */
  max: number;
  /** Whether the lower bound is inclusive (`>=`). */
  minInclusive: boolean;
  /** Whether the upper bound is inclusive (`<=`). */
  maxInclusive: boolean;
}

/** Per-variable interval bounds registered by {@link assume}. */
const assumptionBounds = new Map<string, AssumptionBounds>();

function intersectBounds(varName: string, next: Partial<AssumptionBounds>): void {
  const key = normalizeAssumptionTarget(varName);
  const cur: AssumptionBounds = assumptionBounds.get(key) ?? {
    min: -Infinity,
    max: Infinity,
    minInclusive: false,
    maxInclusive: false,
  };
  if (next.min !== undefined) {
    if (next.min > cur.min) {
      cur.min = next.min;
      cur.minInclusive = next.minInclusive ?? false;
    } else if (next.min === cur.min) {
      cur.minInclusive = cur.minInclusive && (next.minInclusive ?? false);
    }
  }
  if (next.max !== undefined) {
    if (next.max < cur.max) {
      cur.max = next.max;
      cur.maxInclusive = next.maxInclusive ?? false;
    } else if (next.max === cur.max) {
      cur.maxInclusive = cur.maxInclusive && (next.maxInclusive ?? false);
    }
  }
  assumptionBounds.set(key, cur);
}

function syncSignBounds(varName: string): void {
  const key = normalizeAssumptionTarget(varName);
  const props = assumptionsOf(key);
  if (props.has('positive')) intersectBounds(key, { min: 0, minInclusive: false });
  else if (props.has('nonnegative')) intersectBounds(key, { min: 0, minInclusive: true });
  if (props.has('negative')) intersectBounds(key, { max: 0, maxInclusive: false });
  else if (props.has('nonpositive')) intersectBounds(key, { max: 0, maxInclusive: true });
}

/**
 * Declare an assumption about a variable's or function's properties, numeric
 * interval range (`RealRange`), or relational/domain statement such as
 * `'x > 0'`, `'0 < x <= 5'`, `'f(x) > 0'`, or `'Element(x, PositiveReals)'`.
 *
 * By default accumulates onto existing assumptions on the target (preserving
 * MathTS behavior). Pass `{ replace: true }` for MATLAB-style replacement.
 *
 * @param targetOrStatement - Variable name, function name/call (`'f'` or `'f(x)'`), or relational statement
 * @param propertyOrRange - Property name (`'real'`, `'positive'`, `'PositiveReals'`, ...), {@link AssumptionDomain}, or `RealRange` bounds object
 * @param options - Optional `{ replace?: boolean }` flag
 *
 * @example
 * assume('x', 'positive')
 * assume('n', PositiveIntegers)
 * assume('f(x)', 'positive')
 * assume('0 < x <= 5')
 * assume('r', { min: 2, max: 10, minInclusive: true, maxInclusive: false })
 */
export function assume(
  targetOrStatement: string,
  propertyOrRange?: string | AssumptionDomain | Partial<AssumptionBounds>,
  options?: AssumeOptions
): void {
  if (typeof targetOrStatement !== 'string' || targetOrStatement.trim() === '') {
    throw new TypeError('assume: variable name or condition must be a non-empty string');
  }

  // Single-argument form: chained numeric bounds, simple numeric inequalities, or general statement
  if (propertyOrRange === undefined) {
    const cond = targetOrStatement.trim();
    const chained = cond.match(
      /^(-?\d+(?:\.\d+)?)\s*(<=|<)\s*([A-Za-z_]\w*)\s*(<=|<)\s*(-?\d+(?:\.\d+)?)$/
    );
    if (chained) {
      const lo = Number(chained[1]);
      const loInc = chained[2] === '<=';
      const v = chained[3];
      const hiInc = chained[4] === '<=';
      const hi = Number(chained[5]);
      if (options?.replace === true) assumptionBounds.delete(v);
      setGlobalAssumption(v, 'real', options);
      intersectBounds(v, { min: lo, minInclusive: loInc, max: hi, maxInclusive: hiInc });
      if (lo > 0 || (lo === 0 && !loInc)) setGlobalAssumption(v, 'positive', { replace: false });
      else if (lo === 0 && loInc) setGlobalAssumption(v, 'nonnegative', { replace: false });
      if (hi < 0 || (hi === 0 && !hiInc)) setGlobalAssumption(v, 'negative', { replace: false });
      else if (hi === 0 && hiInc) setGlobalAssumption(v, 'nonpositive', { replace: false });
      return;
    }

    const simple = cond.match(/^([A-Za-z_]\w*)\s*(>=|<=|>|<|!=|~=)\s*(-?\d+(?:\.\d+)?)$/);
    if (simple) {
      const v = simple[1];
      const op = simple[2];
      const num = Number(simple[3]);
      if (options?.replace === true) assumptionBounds.delete(v);
      setGlobalAssumption(v, 'real', options);
      if (op === '>') {
        intersectBounds(v, { min: num, minInclusive: false });
        if (num >= 0) setGlobalAssumption(v, 'positive', { replace: false });
      } else if (op === '>=') {
        intersectBounds(v, { min: num, minInclusive: true });
        if (num > 0) setGlobalAssumption(v, 'positive', { replace: false });
        else if (num === 0) setGlobalAssumption(v, 'nonnegative', { replace: false });
      } else if (op === '<') {
        intersectBounds(v, { max: num, maxInclusive: false });
        if (num <= 0) setGlobalAssumption(v, 'negative', { replace: false });
      } else if (op === '<=') {
        intersectBounds(v, { max: num, maxInclusive: true });
        if (num < 0) setGlobalAssumption(v, 'negative', { replace: false });
        else if (num === 0) setGlobalAssumption(v, 'nonpositive', { replace: false });
      } else if ((op === '!=' || op === '~=') && num === 0) {
        setGlobalAssumption(v, 'nonzero', { replace: false });
      }
      return;
    }

    setGlobalAssumption(targetOrStatement, undefined, options);
    return;
  }

  // Range-object form (Mathcad RealRange)
  if (
    typeof propertyOrRange === 'object' &&
    propertyOrRange !== null &&
    !isAssumptionDomain(propertyOrRange)
  ) {
    const v = normalizeAssumptionTarget(targetOrStatement);
    if (options?.replace === true) assumptionBounds.delete(v);
    setGlobalAssumption(v, 'real', options);
    intersectBounds(v, propertyOrRange);
    const b = assumptionBounds.get(v);
    if (b) {
      if (b.min > 0 || (b.min === 0 && !b.minInclusive)) {
        setGlobalAssumption(v, 'positive', { replace: false });
      } else if (b.min === 0 && b.minInclusive) {
        setGlobalAssumption(v, 'nonnegative', { replace: false });
      }
      if (b.max < 0 || (b.max === 0 && !b.maxInclusive)) {
        setGlobalAssumption(v, 'negative', { replace: false });
      } else if (b.max === 0 && b.maxInclusive) {
        setGlobalAssumption(v, 'nonpositive', { replace: false });
      }
    }
    return;
  }

  const key = normalizeAssumptionTarget(targetOrStatement);
  if (options?.replace === true) assumptionBounds.delete(key);
  setGlobalAssumption(targetOrStatement, propertyOrRange, options);
  syncSignBounds(key);
}

/**
 * Append an additional assumption onto a variable or function without clearing
 * existing assumptions (MATLAB `assumeAlso` equivalent).
 *
 * @param targetOrStatement - Variable name, function name/call, or relational statement
 * @param property - Property name, {@link AssumptionDomain}, or `RealRange` bounds object (omit when passing a relational statement)
 *
 * @example
 * assume('x', 'real')
 * assumeAlso('x', 'positive')
 */
export function assumeAlso(
  targetOrStatement: string,
  property?: string | AssumptionDomain | Partial<AssumptionBounds>
): void {
  assume(targetOrStatement, property, { replace: false });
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
 * Query numeric interval bounds registered for a variable via {@link assume}.
 *
 * @param varName - Variable name
 * @returns Interval bounds, or `undefined` when no bounds have been declared
 */
export function getAssumptionBounds(varName: string): AssumptionBounds | undefined {
  const b = assumptionBounds.get(normalizeAssumptionTarget(varName));
  return b ? { ...b } : undefined;
}

/**
 * Test whether a variable or function satisfies an implied assumption property
 * (e.g., `'positive'` implies `'real'`, `'nonnegative'`, `'nonzero'`;
 * `'integer'` implies `'real'` and `'rational'`).
 *
 * @param varName - Variable or function target name
 * @param property - Property to test
 * @returns True if `varName` is known to satisfy `property`
 */
export function hasAssumption(varName: string, property: string): boolean {
  return assumptionsOf(varName).has(property);
}

/**
 * Clear all assumptions about a variable or function (or all targets when omitted).
 *
 * @param varName - Variable/function name, or undefined to clear all
 */
export function clearAssumptions(varName?: string): void {
  if (varName) {
    const key = normalizeAssumptionTarget(varName);
    assumptions.delete(key);
    assumptionBounds.delete(key);
  } else {
    assumptions.clear();
    assumptionBounds.clear();
  }
}
