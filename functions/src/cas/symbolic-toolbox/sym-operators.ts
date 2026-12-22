/**
 * MATLAB-compatible relational, predicate, array-construction, and matrix
 * operator functions supporting both numeric and symbolic operands:
 * `all`, `any`, `eq`, `ne`, `lt`, `le`, `gt`, `ge`, `isequaln`, `isfinite`,
 * `isinf`, `isnan`, `logical`, `cat`, `horzcat`, `colon`, `ldivide`,
 * `mldivide`, `mrdivide`, `mpower`, `mtimes`, `symMax`, `symMin`.
 *
 * Implements Issue #1624 rows 24, 26, 30, 35, 45, 56, 58, 62, 67, 68, 69, 70,
 * 75, 76, 78, 81, 84, 85, 86, 87, 88, 89, 90.
 *
 * @packageDocumentation
 */

import {
  type BigNumber,
  Complex,
  type Fraction,
  isBigNumber,
  isComplex,
  isFraction,
} from '@danielsimonjr/mathts-core';
import { isDenseMatrix, mpower as matrixMpower } from '@danielsimonjr/mathts-matrix';
import { isSymMatrixValue, isSymValue, type SymValue } from '../../shared/sym-brand.js';
import { evaluate } from '../../support/evaluate.js';
import { symbolicEqual, lusolve } from '../../factories/index.js';
import { max as numericMax, min as numericMin } from '../../typed/index.js';
import {
  cat as arrayCat,
  horzcat as arrayHorzcat,
} from '../../typed/array-manipulation/stacking.js';
import type {
  ArrayManipulationInput,
  ArrayManipulationOutput,
} from '../../typed/array-manipulation/helpers.js';
import {
  arrayAll,
  arrayAny,
  type ArrayReductionOptions,
} from '../../typed/array-ops/reductions-selection.js';
import { arrayIsequaln } from '../../typed/array-ops/comparisons.js';
import { arrayIsinf } from '../../typed/array-ops/predicates-shape.js';
import type { ArrayOpsInput, NestedValues } from '../../typed/array-ops/helpers.js';
import { mldivideNumeric, type DenseOrSparseMatrix } from '../../numeric/optimize/least-squares.js';
import { getAssumptionBounds } from '../symbolic-core/assumptions.js';
import {
  isSymbolicMatrixInput,
  SymbolicMatrix,
  symInv,
  symScalarSimplify,
} from '../symbolic-matrix/symbolic-matrix.js';
import { SymExpr, toExprString, type SymInput } from './sym-core.js';

function isSymbolicOperand(x: unknown): boolean {
  return isSymValue(x) || isSymMatrixValue(x) || typeof x === 'string';
}

function containsSymbolicValue(x: unknown): boolean {
  if (isSymValue(x) || isSymMatrixValue(x)) return true;
  if (Array.isArray(x)) {
    for (let i = 0; i < x.length; i++) {
      if (containsSymbolicValue(x[i])) return true;
    }
  }
  return false;
}

function toNumericScalar(x: unknown): number | null {
  if (typeof x === 'number') return x;
  if (typeof x === 'boolean') return x ? 1 : 0;
  if (typeof x === 'bigint') return Number(x);
  if (isBigNumber(x)) return x.toNumber();
  if (isFraction(x)) return x.valueOf();
  return null;
}

function truthyValue(x: unknown): boolean {
  if (typeof x === 'boolean') return x;
  if (typeof x === 'number') return x !== 0 && !Number.isNaN(x);
  if (typeof x === 'bigint') return x !== 0n;
  if (isBigNumber(x)) return !x.isZero() && !x.isNaN();
  if (isFraction(x)) return x.numerator !== 0n;
  if (isComplex(x)) return x.re !== 0 || x.im !== 0;
  if (isSymValue(x)) return x.expr !== '0' && x.expr !== 'false';
  return Boolean(x);
}

// =============================================================================
// MATLAB Relational Operators: eq, ne, lt, le, gt, ge
// =============================================================================

type RelOp = '==' | '!=' | '<' | '<=' | '>' | '>=';

function compareScalars(a: unknown, b: unknown, op: RelOp): boolean | SymExpr {
  if (isSymbolicOperand(a) || isSymbolicOperand(b)) {
    const sa = toExprString(a as SymInput);
    const sb = toExprString(b as SymInput);
    return new SymExpr(`${sa} ${op} ${sb}`);
  }
  if (isComplex(a) || isComplex(b)) {
    const ca = isComplex(a) ? a : new Complex(toNumericScalar(a) ?? NaN, 0);
    const cb = isComplex(b) ? b : new Complex(toNumericScalar(b) ?? NaN, 0);
    if (op === '==') return ca.re === cb.re && ca.im === cb.im;
    if (op === '!=') return ca.re !== cb.re || ca.im !== cb.im;
    throw new TypeError(`Relational operator '${op}' is not ordered on Complex numbers`);
  }
  const na = toNumericScalar(a);
  const nb = toNumericScalar(b);
  if (na === null || nb === null) {
    throw new TypeError(`Cannot compare operands of types ${typeof a} and ${typeof b}`);
  }
  if (op === '==') return na === nb;
  if (op === '!=') return na !== nb;
  if (op === '<') return na < nb;
  if (op === '<=') return na <= nb;
  if (op === '>') return na > nb;
  return na >= nb;
}

function unpackArrayLike(x: unknown): unknown[] | null {
  if (isSymMatrixValue(x)) return x.toArray().map((r) => r.map((c) => new SymExpr(c)));
  if (isDenseMatrix(x)) return x.toArray();
  if (x instanceof Float64Array) return Array.from(x);
  if (Array.isArray(x)) return x;
  return null;
}

function applyRelational(a: unknown, b: unknown, op: RelOp): unknown {
  const arrA = unpackArrayLike(a);
  const arrB = unpackArrayLike(b);
  if (arrA !== null && arrB !== null) {
    if (arrA.length !== arrB.length) {
      throw new RangeError(
        `Relational '${op}': array lengths must match (${arrA.length} vs ${arrB.length})`
      );
    }
    return arrA.map((v, i) => applyRelational(v, arrB[i], op));
  }
  if (arrA !== null) return arrA.map((v) => applyRelational(v, b, op));
  if (arrB !== null) return arrB.map((v) => applyRelational(a, v, op));
  return compareScalars(a, b, op);
}

/**
 * MATLAB `eq(A, B)`: elementwise equality test for numeric inputs or symbolic
 * equation object `SymExpr('a == b')` when either operand is symbolic.
 *
 * @param a - Left operand (scalar, array, matrix, or symbolic expression)
 * @param b - Right operand
 * @returns Boolean, boolean array, `SymExpr`, or array of `SymExpr`
 */
export function eq(a: unknown, b: unknown): unknown {
  return applyRelational(a, b, '==');
}

/**
 * MATLAB `ne(A, B)`: elementwise inequality test (`~=`) for numeric inputs or
 * symbolic inequality `SymExpr('a != b')` when either operand is symbolic.
 *
 * @param a - Left operand
 * @param b - Right operand
 * @returns Boolean, boolean array, `SymExpr`, or array of `SymExpr`
 */
export function ne(a: unknown, b: unknown): unknown {
  return applyRelational(a, b, '!=');
}

/**
 * MATLAB `lt(A, B)`: elementwise `<` test or symbolic inequality `SymExpr('a < b')`.
 *
 * @param a - Left operand
 * @param b - Right operand
 * @returns Boolean, boolean array, `SymExpr`, or array of `SymExpr`
 */
export function lt(a: unknown, b: unknown): unknown {
  return applyRelational(a, b, '<');
}

/**
 * MATLAB `le(A, B)`: elementwise `<=` test or symbolic inequality `SymExpr('a <= b')`.
 *
 * @param a - Left operand
 * @param b - Right operand
 * @returns Boolean, boolean array, `SymExpr`, or array of `SymExpr`
 */
export function le(a: unknown, b: unknown): unknown {
  return applyRelational(a, b, '<=');
}

/**
 * MATLAB `gt(A, B)`: elementwise `>` test or symbolic inequality `SymExpr('a > b')`.
 *
 * @param a - Left operand
 * @param b - Right operand
 * @returns Boolean, boolean array, `SymExpr`, or array of `SymExpr`
 */
export function gt(a: unknown, b: unknown): unknown {
  return applyRelational(a, b, '>');
}

/**
 * MATLAB `ge(A, B)`: elementwise `>=` test or symbolic inequality `SymExpr('a >= b')`.
 *
 * @param a - Left operand
 * @param b - Right operand
 * @returns Boolean, boolean array, `SymExpr`, or array of `SymExpr`
 */
export function ge(a: unknown, b: unknown): unknown {
  return applyRelational(a, b, '>=');
}

// =============================================================================
// MATLAB Predicates: isequaln, isfinite, isinf, isnan, logical, all, any
// =============================================================================

/**
 * MATLAB `isequaln(A, B, ...)`: test equality of two or more values, treating
 * `NaN` values as equal to each other (recursively across arrays, matrices,
 * `Complex`, `BigNumber`, `Fraction`, and `SymExpr`).
 *
 * @param a - First value
 * @param b - Second value
 * @param rest - Optional additional values to compare against `a`
 * @returns `true` if all inputs are deeply equal with `NaN == NaN`
 */
export function isequaln(a: ArrayOpsInput, b: ArrayOpsInput, ...rest: ArrayOpsInput[]): boolean;
export function isequaln(a: unknown, b: unknown, ...rest: unknown[]): boolean;
export function isequaln(a: unknown, b: unknown, ...rest: unknown[]): boolean {
  if (a === undefined || b === undefined) {
    throw new TypeError('isequaln: requires at least 2 arguments');
  }
  if (!containsSymbolicValue(a) && !containsSymbolicValue(b) && !rest.some(containsSymbolicValue)) {
    return arrayIsequaln(a, b, ...rest);
  }
  if (rest.length > 0) {
    return isequaln(a, b) && rest.every((item) => isequaln(a, item));
  }
  if (isSymValue(a) || isSymValue(b)) {
    const sa = isSymValue(a) ? a.expr : toExprString(a as SymInput);
    const sb = isSymValue(b) ? b.expr : toExprString(b as SymInput);
    if (sa === 'NaN' && sb === 'NaN') return true;
    try {
      return Boolean(symbolicEqual(sa, sb));
    } catch {
      return sa === sb;
    }
  }
  if (isSymMatrixValue(a) && isSymMatrixValue(b)) {
    if (a.rows !== b.rows || a.cols !== b.cols) return false;
    return a.entries.every((r, i) =>
      r.every((c, j) => isequaln(new SymExpr(c), new SymExpr(b.entries[i][j])))
    );
  }
  const arrA = unpackArrayLike(a);
  const arrB = unpackArrayLike(b);
  if (arrA !== null && arrB !== null) {
    if (arrA.length !== arrB.length) return false;
    return arrA.every((v, i) => isequaln(v, arrB[i]));
  }
  return Object.is(a, b) || a === b;
}

function classifyNumericOrSym(x: unknown): 'finite' | 'inf' | 'nan' {
  if (typeof x === 'number') {
    if (Number.isNaN(x)) return 'nan';
    return Number.isFinite(x) ? 'finite' : 'inf';
  }
  if (typeof x === 'boolean' || typeof x === 'bigint') return 'finite';
  if (isBigNumber(x)) {
    if (x.isNaN()) return 'nan';
    return x.isFinite() ? 'finite' : 'inf';
  }
  if (isFraction(x)) return 'finite';
  if (isComplex(x)) {
    if (Number.isNaN(x.re) || Number.isNaN(x.im)) return 'nan';
    return Number.isFinite(x.re) && Number.isFinite(x.im) ? 'finite' : 'inf';
  }
  if (isSymValue(x) || typeof x === 'string') {
    const s = isSymValue(x) ? x.expr.trim() : x.trim();
    if (/^-?nan$/i.test(s)) return 'nan';
    if (/^[+-]?(?:inf|infinity)$/i.test(s)) return 'inf';
    try {
      const val: unknown = evaluate(s);
      if (typeof val === 'number') {
        if (Number.isNaN(val)) return 'nan';
        return Number.isFinite(val) ? 'finite' : 'inf';
      }
    } catch {
      // Symbolic expression containing free variables (finite by convention)
    }
    return 'finite';
  }
  throw new TypeError(`Expected numeric, array, matrix, or symbolic value, got ${typeof x}`);
}

function mapPredicate(x: unknown, target: 'finite' | 'inf' | 'nan'): unknown {
  const arr = unpackArrayLike(x);
  if (arr !== null) return arr.map((v) => mapPredicate(v, target));
  return classifyNumericOrSym(x) === target;
}

/**
 * MATLAB `isfinite(x)`: test whether a scalar, array, matrix, or symbolic
 * expression is finite (neither `NaN` nor `±Infinity`).
 *
 * @param x - Scalar, array, matrix, or symbolic expression
 * @returns Boolean or boolean array matching the shape of `x`
 */
export function isfinite(
  x: number | boolean | bigint | Complex | BigNumber | Fraction | SymValue | string
): boolean;
export function isfinite(x: unknown): unknown;
export function isfinite(x: unknown): unknown {
  return mapPredicate(x, 'finite');
}

/**
 * MATLAB `isinf(x)`: test whether a scalar, array, matrix, or symbolic
 * expression is infinite (`+Infinity` or `-Infinity`).
 *
 * @param x - Scalar, array, matrix, or symbolic expression
 * @returns Boolean or boolean array matching the shape of `x`
 */
export function isinf(
  x: number | boolean | bigint | Complex | BigNumber | Fraction | SymValue
): boolean;
export function isinf(x: ArrayOpsInput): NestedValues<boolean>;
export function isinf(x: unknown): unknown;
export function isinf(x: unknown): unknown {
  if (containsSymbolicValue(x)) return mapPredicate(x, 'inf');
  return arrayIsinf(x);
}

/**
 * MATLAB `isnan(x)`: test whether a scalar, array, matrix, or symbolic
 * expression is `NaN`.
 *
 * @param x - Scalar, array, matrix, or symbolic expression
 * @returns Boolean or boolean array matching the shape of `x`
 */
export function isnan(
  x: number | boolean | bigint | Complex | BigNumber | Fraction | SymValue | string
): boolean;
export function isnan(x: unknown): unknown;
export function isnan(x: unknown): unknown {
  return mapPredicate(x, 'nan');
}

/**
 * MATLAB `logical(x)`: convert numeric values, arrays, matrices, or symbolic
 * expressions to booleans (`0 → false`, nonzero → `true`; `NaN` throws
 * `RangeError`, matching MATLAB).
 *
 * @param x - Scalar, array, matrix, or symbolic expression
 * @returns Boolean or nested boolean array
 * @throws RangeError when a numeric element is `NaN`
 */
export function logical(x: number | boolean | bigint | Complex | BigNumber | Fraction): boolean;
export function logical(x: unknown): unknown;
export function logical(x: unknown): unknown {
  const arr = unpackArrayLike(x);
  if (arr !== null) return arr.map((v) => logical(v));
  if (typeof x === 'number' && Number.isNaN(x)) {
    throw new RangeError('logical: NaN values cannot be converted to logicals');
  }
  if (isBigNumber(x) && x.isNaN()) {
    throw new RangeError('logical: NaN BigNumber cannot be converted to logicals');
  }
  if (isComplex(x) && (Number.isNaN(x.re) || Number.isNaN(x.im))) {
    throw new RangeError('logical: NaN Complex cannot be converted to logicals');
  }
  if (isSymValue(x)) {
    const s = x.expr.trim();
    if (s === '0' || s === 'false') return false;
    if (/^-?\d+(?:\.\d+)?$/.test(s)) return Number(s) !== 0;
    if (s === 'true') return true;
    return new SymExpr(`logical(${s})`);
  }
  return truthyValue(x);
}

function reduceLogical1D(items: readonly unknown[], mode: 'all' | 'any'): boolean | SymExpr {
  const symParts: string[] = [];
  for (const v of items) {
    if (isSymValue(v)) {
      const t = v.expr.trim();
      if (mode === 'all' && (t === '0' || t === 'false')) return false;
      if (mode === 'any' && (t === '1' || t === 'true')) return true;
      if (mode === 'all' && (t === '1' || t === 'true')) continue;
      if (mode === 'any' && (t === '0' || t === 'false')) continue;
      symParts.push(t);
    } else {
      const b = truthyValue(v);
      if (mode === 'all' && !b) return false;
      if (mode === 'any' && b) return true;
    }
  }
  if (symParts.length === 0) return mode === 'all';
  if (symParts.length === 1) return new SymExpr(symParts[0]);
  return new SymExpr(symParts.join(mode === 'all' ? ' && ' : ' || '));
}

function reduceLogical(x: unknown, mode: 'all' | 'any', axis?: number | 'all' | null): unknown {
  const arr = unpackArrayLike(x);
  if (arr === null) return reduceLogical1D([x], mode);
  if (arr.length === 0) return mode === 'all';
  const is2D = Array.isArray(arr[0]) || arr[0] instanceof Float64Array;
  if (!is2D) {
    return reduceLogical1D(arr, mode);
  }
  const rows = arr.map((r) => (r instanceof Float64Array ? Array.from(r) : (r as unknown[])));
  if (axis === undefined || axis === null || axis === 'all') {
    return reduceLogical1D(rows.flat(), mode);
  }
  if (axis === 0 || axis === -2) {
    const cols = rows[0]?.length ?? 0;
    const out: Array<boolean | SymExpr> = [];
    for (let j = 0; j < cols; j++) {
      out.push(
        reduceLogical1D(
          rows.map((r) => r[j]),
          mode
        )
      );
    }
    return out;
  }
  if (axis === 1 || axis === -1) {
    return rows.map((r) => reduceLogical1D(r, mode));
  }
  throw new RangeError(`${mode}: axis ${String(axis)} is out of bounds for 2-D symbolic array`);
}

/**
 * Test whether all elements along a given axis (or the entire array) evaluate to `true`,
 * matching `numpy.all` for numeric/array inputs and building symbolic conjunctions
 * (`SymExpr`) for symbolic inputs.
 *
 * @param x - Scalar, nested array, TypedArray, Matrix, Tensor, or symbolic array
 * @param axisOrOpts - 0-based axis index, axis tuple, `null` / `'all'` (all axes), or options
 * @param options - Optional `{ axis, keepdims }` settings
 * @returns Reduced boolean, nested boolean array, or symbolic conjunction
 */
export function all(
  a: ArrayOpsInput,
  axis?: number | readonly number[] | null | 'all' | ArrayReductionOptions,
  options?: ArrayReductionOptions
): boolean | NestedValues<boolean>;
export function all(
  x: unknown,
  axisOrOpts?: number | readonly number[] | null | 'all' | ArrayReductionOptions,
  options?: ArrayReductionOptions
): unknown;
export function all(
  x: unknown,
  axisOrOpts?: number | readonly number[] | null | 'all' | ArrayReductionOptions,
  options?: ArrayReductionOptions
): unknown {
  if (containsSymbolicValue(x)) {
    const symAxis =
      axisOrOpts === 'all' || axisOrOpts === null || typeof axisOrOpts === 'number'
        ? axisOrOpts
        : undefined;
    return reduceLogical(x, 'all', symAxis);
  }
  if (axisOrOpts === 'all') {
    return arrayAll(x, null, options);
  }
  return arrayAll(x, axisOrOpts, options);
}

/**
 * Test whether any element along a given axis (or the entire array) evaluates to `true`,
 * matching `numpy.any` for numeric/array inputs and building symbolic disjunctions
 * (`SymExpr`) for symbolic inputs.
 *
 * @param x - Scalar, nested array, TypedArray, Matrix, Tensor, or symbolic array
 * @param axisOrOpts - 0-based axis index, axis tuple, `null` / `'all'` (all axes), or options
 * @param options - Optional `{ axis, keepdims }` settings
 * @returns Reduced boolean, nested boolean array, or symbolic disjunction
 */
export function any(
  a: ArrayOpsInput,
  axis?: number | readonly number[] | null | 'all' | ArrayReductionOptions,
  options?: ArrayReductionOptions
): boolean | NestedValues<boolean>;
export function any(
  x: unknown,
  axisOrOpts?: number | readonly number[] | null | 'all' | ArrayReductionOptions,
  options?: ArrayReductionOptions
): unknown;
export function any(
  x: unknown,
  axisOrOpts?: number | readonly number[] | null | 'all' | ArrayReductionOptions,
  options?: ArrayReductionOptions
): unknown {
  if (containsSymbolicValue(x)) {
    const symAxis =
      axisOrOpts === 'all' || axisOrOpts === null || typeof axisOrOpts === 'number'
        ? axisOrOpts
        : undefined;
    return reduceLogical(x, 'any', symAxis);
  }
  if (axisOrOpts === 'all') {
    return arrayAny(x, null, options);
  }
  return arrayAny(x, axisOrOpts, options);
}

// =============================================================================
// MATLAB Array / Matrix Construction: cat, horzcat, colon
// =============================================================================

function to2DArray(x: unknown): unknown[][] {
  if (isSymMatrixValue(x)) return x.toArray();
  if (isDenseMatrix(x)) return x.toArray();
  if (x instanceof Float64Array) return [Array.from(x)];
  if (Array.isArray(x)) {
    if (x.length === 0) return [];
    if (Array.isArray(x[0]) || x[0] instanceof Float64Array) {
      return x.map((r) => (r instanceof Float64Array ? Array.from(r) : [...(r as unknown[])]));
    }
    return [[...x]];
  }
  return [[x]];
}

/**
 * MATLAB `cat(dim, A, B, ...)`: concatenate scalars, vectors, numeric matrices,
 * or symbolic matrices along 1-based dimension `dim`.
 *
 * - `dim = 1`: vertical concatenation (stacking rows)
 * - `dim = 2`: horizontal concatenation (appending columns)
 * - `dim = 3`: 3D stacking (returns array of 2D slices)
 *
 * @param dim - 1-based concatenation dimension (`1`, `2`, or `3`)
 * @param arrays - Operands to concatenate
 * @returns Concatenated array or `SymbolicMatrix`
 */
export function symCat(dim: number, ...arrays: unknown[]): unknown[] | SymbolicMatrix {
  if (!Number.isInteger(dim) || dim < 1) {
    throw new RangeError(`cat: dim must be a positive integer, got ${dim}`);
  }
  if (arrays.length === 0) return [];
  const allSymMatrix = arrays.every(isSymMatrixValue);
  const mats = arrays.map(to2DArray).filter((m) => m.length > 0);
  if (mats.length === 0) return [];

  if (dim === 1) {
    const cols = mats[0][0].length;
    const out: unknown[][] = [];
    for (const m of mats) {
      for (const r of m) {
        if (r.length !== cols) {
          throw new RangeError(`cat(1, ...): column count mismatch (${r.length} vs ${cols})`);
        }
        out.push([...r]);
      }
    }
    return allSymMatrix ? new SymbolicMatrix(out as string[][]) : out;
  }

  if (dim === 2) {
    const rows = mats[0].length;
    for (const m of mats) {
      if (m.length !== rows) {
        throw new RangeError(`cat(2, ...): row count mismatch (${m.length} vs ${rows})`);
      }
    }
    const out: unknown[][] = Array.from({ length: rows }, (_, i) => mats.flatMap((m) => m[i]));
    // Preserve 1D vector output when all inputs were 1D vectors or scalars
    const all1D = arrays.every(
      (a) =>
        !isSymMatrixValue(a) &&
        !isDenseMatrix(a) &&
        (!Array.isArray(a) || a.length === 0 || !Array.isArray(a[0]))
    );
    if (all1D && out.length === 1) return out[0];
    return allSymMatrix ? new SymbolicMatrix(out as string[][]) : out;
  }

  if (dim === 3) {
    const rows = mats[0].length;
    const cols = mats[0][0].length;
    for (const m of mats) {
      if (m.length !== rows || m[0].length !== cols) {
        throw new RangeError('cat(3, ...): 2D slice dimensions must match');
      }
    }
    return mats;
  }

  throw new RangeError(`cat: dimensions > 3 not supported (got ${dim})`);
}

/**
 * Unified 0-based `cat(axis, ...arrays)` supporting both numeric/array inputs
 * (delegated to {@link arrayCat}) and symbolic matrices (delegated to 1-based {@link symCat}).
 *
 * @param axis - 0-based concatenation axis (`-2` → `0`, `-1` → `1` for 2-D symbolic matrices).
 * @param arrays - Scalars, vectors, numeric arrays/matrices, or symbolic matrices.
 * @returns Concatenated array, Matrix-like output, or `SymbolicMatrix`.
 * @throws RangeError if `axis` is non-integer or out of range for symbolic matrices.
 */
export function unifiedCat(
  axis: number,
  ...arrays: unknown[]
): ArrayManipulationOutput | unknown[] | SymbolicMatrix {
  if (arrays.length > 0 && arrays.some((a) => isSymMatrixValue(a) || isSymbolicMatrixInput(a))) {
    if (!Number.isInteger(axis)) {
      throw new RangeError(`cat: axis must be an integer, got ${axis}`);
    }
    const resolvedAxis = axis < 0 ? 2 + axis : axis;
    if (resolvedAxis < 0 || resolvedAxis > 2) {
      throw new RangeError(`cat: axis ${axis} out of range for symbolic matrices`);
    }
    return symCat(resolvedAxis + 1, ...arrays);
  }
  return arrayCat(axis, ...(arrays as ArrayManipulationInput[]));
}

/**
 * Unified horizontal concatenation `horzcat(A, B, ...)`, delegating symbolic matrices
 * to {@link symCat}`(2, ...)` and numeric/array inputs to {@link arrayHorzcat}.
 *
 * @param arrays - Scalars, vectors, numeric matrices, or symbolic matrices
 * @returns Horizontally concatenated array or `SymbolicMatrix`
 */
export function unifiedHorzcat(
  ...arrays: unknown[]
): ArrayManipulationOutput | unknown[] | SymbolicMatrix {
  if (arrays.length > 0 && arrays.some((a) => isSymMatrixValue(a) || isSymbolicMatrixInput(a))) {
    return symCat(2, ...arrays);
  }
  return arrayHorzcat(...(arrays as ArrayManipulationInput[]));
}

/**
 * MATLAB `colon(j, k)` / `colon(j, i, k)`: build an inclusive arithmetic
 * progression `[j, j + i, ..., j + m*i]` (`i = 1` when 2 arguments are given).
 *
 * Matches MATLAB semantics:
 * - Returns `[]` if `step === 0` or `(stop - start)` has opposite sign to `step`.
 * - Includes `stop` when `(stop - start) / step` is within `1e-12` of an integer.
 * - Supports symbolic `SymExpr` / string endpoints with integer numeric difference.
 *
 * @param start - Starting value
 * @param stepOrStop - Step size (3-arg) or ending value (2-arg)
 * @param maybeStop - Ending value (3-arg)
 * @returns Numeric `number[]` or symbolic `SymExpr[]`
 */
export function colon(start: number, stop: number): number[];
export function colon(start: number, step: number, stop: number): number[];
export function colon(
  start: SymInput,
  stepOrStop: SymInput,
  maybeStop?: SymInput
): number[] | SymExpr[];
export function colon(
  start: SymInput,
  stepOrStop: SymInput,
  maybeStop?: SymInput
): number[] | SymExpr[] {
  const hasStep = maybeStop !== undefined;
  const stepIn = hasStep ? stepOrStop : 1;
  const stopIn = hasStep ? maybeStop : stepOrStop;

  if (isSymbolicOperand(start) || isSymbolicOperand(stepIn) || isSymbolicOperand(stopIn)) {
    const sStart = toExprString(start);
    const sStep = toExprString(stepIn);
    const sStop = toExprString(stopIn);
    // Compute symbolic count = (stop - start) / step when constant
    const diff = symScalarSimplify(`((${sStop}) - (${sStart})) / (${sStep})`);
    const countNum = Number(diff);
    if (!Number.isFinite(countNum) || countNum < 0) return [];
    const n = Math.floor(countNum + 1e-12);
    if (n > 100_000) throw new RangeError(`colon: length ${n + 1} exceeds maximum`);
    const out: SymExpr[] = [];
    for (let k = 0; k <= n; k++) {
      out.push(new SymExpr(symScalarSimplify(`(${sStart}) + ${k} * (${sStep})`)));
    }
    return out;
  }

  const a = toNumericScalar(start);
  const d = toNumericScalar(stepIn);
  const b = toNumericScalar(stopIn);
  if (a === null || d === null || b === null) {
    throw new TypeError('colon: start, step, and stop must be numeric or symbolic');
  }
  if (Number.isNaN(a) || Number.isNaN(d) || Number.isNaN(b) || d === 0) return [];
  if ((d > 0 && a > b) || (d < 0 && a < b)) return [];
  if (!Number.isFinite(a) || !Number.isFinite(d) || !Number.isFinite(b)) {
    throw new RangeError('colon: non-finite bounds or step');
  }
  const rawCount = (b - a) / d;
  const n = Math.floor(rawCount + 1e-12);
  if (n > 10_000_000) throw new RangeError(`colon: length ${n + 1} exceeds maximum`);
  const out: number[] = new Array(n + 1);
  for (let k = 0; k <= n; k++) {
    const val = a + k * d;
    out[k] = k === n && Math.abs(val - b) <= 1e-12 * Math.max(1, Math.abs(b)) ? b : val;
  }
  return out;
}

// =============================================================================
// MATLAB Matrix & Elementwise Operators: ldivide, mtimes, mpower, mldivide, mrdivide
// =============================================================================

function elemLeftDivide(a: unknown, b: unknown): unknown {
  if (isSymbolicOperand(a) || isSymbolicOperand(b)) {
    const sa = toExprString(a as SymInput);
    const sb = toExprString(b as SymInput);
    return new SymExpr(symScalarSimplify(`(${sb}) / (${sa})`));
  }
  const arrA = unpackArrayLike(a);
  const arrB = unpackArrayLike(b);
  if (arrA !== null && arrB !== null) {
    if (arrA.length !== arrB.length) {
      throw new RangeError(
        `ldivide: array dimensions must match (${arrA.length} vs ${arrB.length})`
      );
    }
    return arrA.map((v, i) => elemLeftDivide(v, arrB[i]));
  }
  if (arrA !== null) return arrA.map((v) => elemLeftDivide(v, b));
  if (arrB !== null) return arrB.map((v) => elemLeftDivide(a, v));
  const na = toNumericScalar(a);
  const nb = toNumericScalar(b);
  if (na === null || nb === null) {
    throw new TypeError('ldivide: expected numeric, array, matrix, or symbolic operands');
  }
  return nb / na;
}

/**
 * MATLAB `ldivide(A, B)` (`A .\ B`): elementwise left division `B ./ A`,
 * supporting numeric scalars, arrays, matrices, and symbolic expressions.
 *
 * @param a - Left operand (divisor)
 * @param b - Right operand (dividend)
 * @returns Elementwise quotient `b / a`
 */
export function ldivide(a: unknown, b: unknown): unknown {
  return elemLeftDivide(a, b);
}

function isNumeric2D(x: unknown): x is number[][] {
  return (
    Array.isArray(x) &&
    x.length > 0 &&
    Array.isArray(x[0]) &&
    x.every((r) => Array.isArray(r) && r.every((v) => typeof v === 'number'))
  );
}

function numMatMul(A: number[][], B: number[][]): number[][] {
  const m = A.length;
  const k = A[0].length;
  const n = B[0].length;
  if (B.length !== k) {
    throw new RangeError(`mtimes: inner dimensions must match (${m}x${k} and ${B.length}x${n})`);
  }
  const out: number[][] = Array.from({ length: m }, () => new Array<number>(n).fill(0));
  for (let i = 0; i < m; i++) {
    for (let j = 0; j < n; j++) {
      let s = 0;
      for (let t = 0; t < k; t++) s += A[i][t] * B[t][j];
      out[i][j] = s;
    }
  }
  return out;
}

function numTranspose(A: number[][]): number[][] {
  const m = A.length;
  const n = A[0]?.length ?? 0;
  return Array.from({ length: n }, (_, j) => Array.from({ length: m }, (_, i) => A[i][j]));
}

/**
 * MATLAB `mtimes(A, B)` (`A * B`): matrix or scalar multiplication supporting
 * numeric scalars/matrices and symbolic scalars/matrices.
 *
 * @param a - Left factor
 * @param b - Right factor
 * @returns Product scalar, `number[][]`, `SymExpr`, or `SymbolicMatrix`
 */
export function mtimes(a: unknown, b: unknown): unknown {
  const aIsSymMat = isSymbolicMatrixInput(a);
  const bIsSymMat = isSymbolicMatrixInput(b);
  if (aIsSymMat || bIsSymMat) {
    if (aIsSymMat && bIsSymMat) {
      const res = new SymbolicMatrix(to2DArray(a) as string[][]).mul(
        new SymbolicMatrix(to2DArray(b) as string[][])
      );
      return isSymMatrixValue(a) || isSymMatrixValue(b) ? res : res.toArray();
    }
    if (aIsSymMat && (isNumeric2D(b) || isDenseMatrix(b))) {
      const res = new SymbolicMatrix(to2DArray(a) as string[][]).mul(
        new SymbolicMatrix(to2DArray(b) as (string | number)[][])
      );
      return isSymMatrixValue(a) ? res : res.toArray();
    }
    if (bIsSymMat && (isNumeric2D(a) || isDenseMatrix(a))) {
      const res = new SymbolicMatrix(to2DArray(a) as (string | number)[][]).mul(
        new SymbolicMatrix(to2DArray(b) as string[][])
      );
      return isSymMatrixValue(b) ? res : res.toArray();
    }
    // Scalar * SymbolicMatrix
    const scalar = toExprString((aIsSymMat ? b : a) as SymInput);
    const mat = new SymbolicMatrix(to2DArray(aIsSymMat ? a : b) as string[][]);
    const scaled = mat.entries.map((r) => r.map((c) => symScalarSimplify(`(${scalar})*(${c})`)));
    return isSymMatrixValue(a) || isSymMatrixValue(b) ? new SymbolicMatrix(scaled) : scaled;
  }
  if (isSymbolicOperand(a) || isSymbolicOperand(b)) {
    return new SymExpr(
      symScalarSimplify(`(${toExprString(a as SymInput)})*(${toExprString(b as SymInput)})`)
    );
  }
  const numA = isDenseMatrix(a) ? a.toArray() : a;
  const numB = isDenseMatrix(b) ? b.toArray() : b;
  if (isNumeric2D(numA) && isNumeric2D(numB)) return numMatMul(numA, numB);
  if (isNumeric2D(numA) && typeof numB === 'number') {
    return numA.map((r) => r.map((v) => v * numB));
  }
  if (typeof numA === 'number' && isNumeric2D(numB)) {
    return numB.map((r) => r.map((v) => numA * v));
  }
  const sa = toNumericScalar(numA);
  const sb = toNumericScalar(numB);
  if (sa !== null && sb !== null) return sa * sb;
  throw new TypeError('mtimes: incompatible operands');
}

/**
 * MATLAB `mpower(A, p)` (`A ^ p`): matrix or scalar power supporting numeric
 * and symbolic inputs (including `p = 0` and negative integer powers).
 *
 * @param a - Base scalar or square matrix
 * @param p - Exponent
 * @returns Matrix or scalar power
 */
export function unifiedMpower(a: unknown, p: unknown): unknown {
  if (isSymbolicMatrixInput(a)) {
    if (typeof p !== 'number' || !Number.isInteger(p)) {
      throw new TypeError('mpower: symbolic matrix exponent must be an integer');
    }
    const res = new SymbolicMatrix(to2DArray(a) as string[][]).pow(p);
    return isSymMatrixValue(a) ? res : res.toArray();
  }
  if (isSymbolicOperand(a) || isSymbolicOperand(p)) {
    return new SymExpr(
      symScalarSimplify(`(${toExprString(a as SymInput)})^(${toExprString(p as SymInput)})`)
    );
  }
  if (typeof p !== 'number') {
    throw new TypeError('mpower: exponent must be a number');
  }
  return matrixMpower(a as Parameters<typeof matrixMpower>[0], p);
}

/** Solve square linear system `A * X = B` for numeric `number[][]` RHS `B`. */
function solveNumericLeft(A: number[][], B: number[][]): number[][] {
  const m = A.length;
  const n = A[0].length;
  if (B.length !== m) {
    throw new RangeError(`mldivide: row dimensions must match (${m} vs ${B.length})`);
  }
  const k = B[0].length;
  if (m === n) {
    const cols: number[][] = [];
    for (let j = 0; j < k; j++) {
      const rhs = B.map((r) => [r[j]]);
      const solRaw = (lusolve as (a: number[][], b: number[][]) => number[][])(A, rhs);
      cols.push(solRaw.map((r) => (Array.isArray(r) ? r[0] : Number(r))));
    }
    return Array.from({ length: n }, (_, i) => Array.from({ length: k }, (_, j) => cols[j][i]));
  }
  // Overdetermined/rectangular least-squares via normal equations (A^T A) X = A^T B
  const At = numTranspose(A);
  const AtA = numMatMul(At, A);
  const AtB = numMatMul(At, B);
  return solveNumericLeft(AtA, AtB);
}

/**
 * MATLAB `mldivide(A, B)` (`A \ B`): matrix left division solving `A * X = B`.
 *
 * - Symbolic matrices/expressions: exact symbolic solve via `symInv(A) * B` or
 *   symbolic scalar quotient `B / A`.
 * - Square non-singular numeric `A`: LU with partial pivoting.
 * - Overdetermined / underdetermined / rank-deficient numeric `A`: QR / minimum-norm
 *   least-squares solution (supports 1-D vector RHS, 2-D multi-RHS, `DenseMatrix`,
 *   and `SparseMatrix`).
 *
 * @param a - Coefficient matrix or scalar `A`
 * @param b - Right-hand side vector, matrix, or scalar `B`
 * @returns Solution `X` satisfying `A * X = B`
 */
export function mldivide(AInput: DenseOrSparseMatrix, BInput: readonly number[]): number[];
export function mldivide(AInput: DenseOrSparseMatrix, BInput: DenseOrSparseMatrix): number[][];
export function mldivide(a: unknown, b: unknown): unknown;
export function mldivide(a: unknown, b: unknown): unknown {
  const aIsSymMat = isSymbolicMatrixInput(a);
  const bIsSymMat = isSymbolicMatrixInput(b);
  if (aIsSymMat || bIsSymMat) {
    const matA = to2DArray(a) as string[][];
    const bIs1D = Array.isArray(b) && b.length > 0 && !Array.isArray(b[0]) && !isSymMatrixValue(b);
    const matB = bIs1D
      ? (b as SymInput[]).map((v) => [toExprString(v)])
      : (to2DArray(b) as string[][]);
    const invA = symInv(matA);
    const sol = new SymbolicMatrix(invA).mul(new SymbolicMatrix(matB)).toArray();
    if (bIs1D) return sol.map((r) => r[0]);
    return isSymMatrixValue(a) || isSymMatrixValue(b) ? new SymbolicMatrix(sol) : sol;
  }
  if (isSymbolicOperand(a) || isSymbolicOperand(b)) {
    return new SymExpr(
      symScalarSimplify(`(${toExprString(b as SymInput)}) / (${toExprString(a as SymInput)})`)
    );
  }
  const sa = toNumericScalar(a);
  const sb = toNumericScalar(b);
  if (sa !== null && sb !== null) return sb / sa;
  return mldivideNumeric(a, b);
}

/**
 * MATLAB `mrdivide(A, B)` (`A / B`): matrix right division solving `X * B = A`,
 * computed as `(B^T \ A^T)^T` for numeric matrices and `A * symInv(B)` for
 * symbolic matrices.
 *
 * @param a - Left matrix or scalar `A`
 * @param b - Right divisor matrix or scalar `B`
 * @returns Solution `X` satisfying `X * B = A`
 */
export function mrdivide(a: unknown, b: unknown): unknown {
  const aIsSymMat = isSymbolicMatrixInput(a);
  const bIsSymMat = isSymbolicMatrixInput(b);
  if (aIsSymMat || bIsSymMat) {
    if (!bIsSymMat && (typeof b === 'number' || isSymbolicOperand(b))) {
      const s = toExprString(b as SymInput);
      const rows = to2DArray(a) as string[][];
      const out = rows.map((r) => r.map((c) => symScalarSimplify(`(${c}) / (${s})`)));
      return isSymMatrixValue(a) ? new SymbolicMatrix(out) : out;
    }
    const matA = new SymbolicMatrix(to2DArray(a) as string[][]);
    const invB = new SymbolicMatrix(symInv(to2DArray(b) as string[][]));
    const sol = matA.mul(invB);
    return isSymMatrixValue(a) || isSymMatrixValue(b) ? sol : sol.toArray();
  }
  if (isSymbolicOperand(a) || isSymbolicOperand(b)) {
    return new SymExpr(
      symScalarSimplify(`(${toExprString(a as SymInput)}) / (${toExprString(b as SymInput)})`)
    );
  }
  const numA = isDenseMatrix(a) ? a.toArray() : a;
  const numB = isDenseMatrix(b) ? b.toArray() : b;
  if (isNumeric2D(numA) && typeof numB === 'number') {
    return numA.map((r) => r.map((v) => v / numB));
  }
  if (isNumeric2D(numA) && isNumeric2D(numB)) {
    // X * B = A <=> B^T * X^T = A^T
    return numTranspose(solveNumericLeft(numTranspose(numB), numTranspose(numA)));
  }
  const sa = toNumericScalar(numA);
  const sb = toNumericScalar(numB);
  if (sa !== null && sb !== null) return sa / sb;
  throw new TypeError('mrdivide: incompatible operands');
}

// =============================================================================
// Symbolic-aware max / min (honoring assume bounds when provable)
// =============================================================================

function provablyCompare(a: string, b: string): -1 | 0 | 1 | null {
  if (a === b) return 0;
  const na = Number(a);
  const nb = Number(b);
  if (Number.isFinite(na) && Number.isFinite(nb)) {
    return na < nb ? -1 : na > nb ? 1 : 0;
  }
  // Check registered variable bounds
  const ba = /^[A-Za-z_]\w*$/.test(a) ? getAssumptionBounds(a) : undefined;
  const bb = /^[A-Za-z_]\w*$/.test(b) ? getAssumptionBounds(b) : undefined;
  if (ba && Number.isFinite(nb)) {
    if (ba.min > nb || (ba.min === nb && !ba.minInclusive)) return 1;
    if (ba.max < nb || (ba.max === nb && !ba.maxInclusive)) return -1;
  }
  if (bb && Number.isFinite(na)) {
    if (na > bb.max || (na === bb.max && !bb.maxInclusive)) return 1;
    if (na < bb.min || (na === bb.min && !bb.minInclusive)) return -1;
  }
  if (ba && bb) {
    if (ba.min > bb.max) return 1;
    if (ba.max < bb.min) return -1;
  }
  return null;
}

/**
 * Symbolic-aware maximum: delegates numeric inputs to `max`, and resolves or
 * constructs symbolic `max(...)` expressions for `SymExpr` / string arguments
 * (resolving immediately when `assume` bounds prove an ordering).
 *
 * @param args - Numeric or symbolic operands
 * @returns Numeric maximum or symbolic `SymExpr`
 */
export function symMax(...args: unknown[]): unknown {
  if (args.length === 0) throw new RangeError('symMax: expected at least one argument');
  const flat = args.length === 1 && Array.isArray(args[0]) ? (args[0] as unknown[]) : args;
  if (!flat.some(isSymbolicOperand)) {
    return numericMax(...args);
  }
  const exprs = flat.map((v) => symScalarSimplify(toExprString(v as SymInput)));
  let kept: string[] = [];
  for (const e of exprs) {
    let dominated = false;
    const nextKept: string[] = [];
    for (const k of kept) {
      const cmp = provablyCompare(e, k);
      if (cmp === -1 || cmp === 0) {
        dominated = true;
        nextKept.push(k);
      } else if (cmp === 1) {
        // e dominates k -> drop k
      } else {
        nextKept.push(k);
      }
    }
    if (!dominated) nextKept.push(e);
    kept = nextKept;
  }
  if (kept.length === 1) return new SymExpr(kept[0]);
  return new SymExpr(`max(${kept.join(', ')})`);
}

/**
 * Symbolic-aware minimum: delegates numeric inputs to `min`, and resolves or
 * constructs symbolic `min(...)` expressions for `SymExpr` / string arguments
 * (resolving immediately when `assume` bounds prove an ordering).
 *
 * @param args - Numeric or symbolic operands
 * @returns Numeric minimum or symbolic `SymExpr`
 */
export function symMin(...args: unknown[]): unknown {
  if (args.length === 0) throw new RangeError('symMin: expected at least one argument');
  const flat = args.length === 1 && Array.isArray(args[0]) ? (args[0] as unknown[]) : args;
  if (!flat.some(isSymbolicOperand)) {
    return numericMin(...args);
  }
  const exprs = flat.map((v) => symScalarSimplify(toExprString(v as SymInput)));
  let kept: string[] = [];
  for (const e of exprs) {
    let dominated = false;
    const nextKept: string[] = [];
    for (const k of kept) {
      const cmp = provablyCompare(e, k);
      if (cmp === 1 || cmp === 0) {
        dominated = true;
        nextKept.push(k);
      } else if (cmp === -1) {
        // e is smaller than k -> drop k
      } else {
        nextKept.push(k);
      }
    }
    if (!dominated) nextKept.push(e);
    kept = nextKept;
  }
  if (kept.length === 1) return new SymExpr(kept[0]);
  return new SymExpr(`min(${kept.join(', ')})`);
}
