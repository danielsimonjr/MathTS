/**
 * Lightweight structural brand interfaces for symbolic expressions and symbolic
 * matrices. Lives in `src/shared/` so `typed/` modules can detect symbolic
 * operands without importing the CAS workspace (preserving the `layerImportsCas` rule).
 *
 * @packageDocumentation
 */

/** Minimal structural shape of a symbolic expression value (`SymExpr`). */
export interface SymValue {
  readonly __mathtsSym: true;
  readonly expr: string;
  toString(): string;
}

/** Minimal structural shape of a symbolic matrix value (`SymbolicMatrix`). */
export interface SymMatrixValue {
  readonly __mathtsSymMatrix: true;
  readonly rows: number;
  readonly cols: number;
  readonly entries: readonly (readonly string[])[];
  toArray(): string[][];
  toString(): string;
}

/**
 * Type guard testing whether a value is a MathTS symbolic expression (`SymExpr`).
 *
 * @param value - Value to inspect
 * @returns True when `value` carries the `__mathtsSym` brand
 */
export function isSymValue(value: unknown): value is SymValue {
  return (
    typeof value === 'object' &&
    value !== null &&
    '__mathtsSym' in value &&
    value.__mathtsSym === true &&
    'expr' in value &&
    typeof value.expr === 'string'
  );
}

/**
 * Type guard testing whether a value is a MathTS symbolic matrix (`SymbolicMatrix`).
 *
 * @param value - Value to inspect
 * @returns True when `value` carries the `__mathtsSymMatrix` brand
 */
export function isSymMatrixValue(value: unknown): value is SymMatrixValue {
  return (
    typeof value === 'object' &&
    value !== null &&
    '__mathtsSymMatrix' in value &&
    value.__mathtsSymMatrix === true &&
    'entries' in value &&
    Array.isArray(value.entries)
  );
}

/**
 * Create a lightweight `SymValue` wrapping an expression string.
 *
 * Used by `typed/` functions (such as `and`) when combining symbolic operands
 * without importing the CAS workspace.
 *
 * @param expr - Symbolic expression string
 * @returns Lightweight symbolic value object
 */
export function makeSymValue(expr: string): SymValue {
  return {
    __mathtsSym: true,
    expr,
    toString(): string {
      return expr;
    },
  };
}
