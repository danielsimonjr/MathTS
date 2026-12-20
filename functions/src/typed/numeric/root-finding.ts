import { type UnitInstance } from '@danielsimonjr/mathts-core';
import { DimensionError, type Matrix as FactoryMatrix } from '@danielsimonjr/mathts-core/internal';
import {
  createUnitCallbackAdapter,
  isUnitValue,
  normalizeLimits,
  unitToFiniteNumber,
  wrapUnit,
  type NumericOrUnit,
} from '@danielsimonjr/mathts-matrix/internal';
import {
  decompositionInputToNestedArray,
  isTypedScalar,
  readRightHandSide,
  type DenseMatrix,
  type SparseMatrix,
} from '@danielsimonjr/mathts-matrix';
import {
  collectionSize,
  matrixRows,
  pivotTolerance,
  squareOrder,
  type MatrixArgument,
} from '@danielsimonjr/mathts-matrix/internal';
import { factoryScope } from '@danielsimonjr/mathts-arithmetic/internal';
import { solvePivoted } from '../../numeric/matrix-numerics/solve-pivoted.js';
type f64 = number;
type i32 = number;

/** A typed array with number elements (every kind except the bigint kinds), as `isNumberTypedArray` reads it. */
type NumberTypedArray = ArrayLike<number> & ArrayBufferView;

// =============================================================================
// Root Finding
// =============================================================================

/**
 * Options for root-finding algorithms.
 */
export interface FindRootOptions {
  /** Absolute tolerance on the residual |f(x)| (default 1e-12). */
  tol?: f64 | UnitInstance;
  /**
   * Absolute tolerance on the bracket width |b − a| (default: `tol`). Pass 0
   * to stop on the residual alone, which honours a tolerance stated in the
   * units of f when x is in other units.
   */
  xtol?: f64 | UnitInstance;
  /** Maximum iterations (default 100) */
  maxIter?: i32;
}

/**
 * Find a root of f(x) = 0 in [a, b] using Brent's method.
 *
 * Brent's method combines bisection, secant, and inverse quadratic
 * interpolation for superlinear convergence with guaranteed reliability.
 *
 * @param f - Continuous function
 * @param a - Lower bound (f(a) and f(b) must have opposite signs)
 * @param b - Upper bound
 * @param opts - Options (tol, maxIter)
 * @returns Approximate root
 *
 * @example
 * findRoot(x => x**2 - 2, 1, 2) // => ~1.4142135
 */
export function findRoot(f: (x: f64) => f64, a: f64, b: f64, opts?: FindRootOptions): f64;
export function findRoot(
  f: (x: UnitInstance) => NumericOrUnit,
  a: UnitInstance,
  b: UnitInstance,
  opts?: FindRootOptions
): UnitInstance;
export function findRoot(f: (x: f64) => UnitInstance, a: f64, b: f64, opts?: FindRootOptions): f64;
export function findRoot(
  f: (x: NumericOrUnit) => NumericOrUnit,
  a: NumericOrUnit,
  b: NumericOrUnit,
  opts?: FindRootOptions
): NumericOrUnit;
export function findRoot(
  f: (x: never) => unknown,
  a: NumericOrUnit,
  b: NumericOrUnit,
  opts?: FindRootOptions
): NumericOrUnit {
  const maxIter = opts?.maxIter ?? 100;
  const { aNum, bNum, xUnit } = normalizeLimits('findRoot', a, b);
  const adapter = createUnitCallbackAdapter('findRoot', f, xUnit, 'function');

  let lo = aNum;
  let hi = bNum;
  let fa = adapter.call(lo);
  let fb = adapter.call(hi);
  const yUnit = adapter.getYUnit() ?? null;

  let tol: f64;
  if (isUnitValue(opts?.tol)) {
    if (yUnit === null) {
      throw new DimensionError(
        `findRoot: tol has a Unit (${opts.tol.formatUnits()}) but function returns plain numbers`
      );
    }
    tol = unitToFiniteNumber('findRoot', opts.tol, yUnit, 'tol');
  } else {
    tol = opts?.tol ?? 1e-12;
  }

  let xtol: f64;
  if (isUnitValue(opts?.xtol)) {
    if (xUnit === null) {
      throw new DimensionError(
        `findRoot: xtol has a Unit (${opts.xtol.formatUnits()}) but bracket limits are plain numbers`
      );
    }
    xtol = unitToFiniteNumber('findRoot', opts.xtol, xUnit, 'xtol');
  } else {
    xtol = opts?.xtol ?? tol;
  }

  if (Number.isNaN(fa) || Number.isNaN(fb)) {
    throw new Error('findRoot: f(a) or f(b) is not a number (NaN)');
  }
  if (fa * fb > 0) {
    throw new Error('findRoot: f(a) and f(b) must have opposite signs');
  }

  if (Math.abs(fa) < Math.abs(fb)) {
    [lo, hi] = [hi, lo];
    [fa, fb] = [fb, fa];
  }

  let c = lo;
  let fc = fa;
  let mflag = true;
  let d = 0;
  let s: f64;

  for (let iter = 0; iter < maxIter; iter++) {
    if (Math.abs(fb) < tol || Math.abs(hi - lo) < xtol) {
      return wrapUnit(hi, xUnit);
    }

    if (fa !== fc && fb !== fc) {
      // Inverse quadratic interpolation
      s =
        (lo * fb * fc) / ((fa - fb) * (fa - fc)) +
        (hi * fa * fc) / ((fb - fa) * (fb - fc)) +
        (c * fa * fb) / ((fc - fa) * (fc - fb));
    } else {
      // Secant method
      s = hi - (fb * (hi - lo)) / (fb - fa);
    }

    // Conditions for accepting s
    const cond1 = s < (3 * lo + hi) / 4 || s > hi;
    const cond2 = mflag && Math.abs(s - hi) >= Math.abs(hi - c) / 2;
    const cond3 = !mflag && Math.abs(s - hi) >= Math.abs(c - d) / 2;
    const cond4 = mflag && Math.abs(hi - c) < tol;
    const cond5 = !mflag && Math.abs(c - d) < tol;

    if (cond1 || cond2 || cond3 || cond4 || cond5) {
      s = (lo + hi) / 2;
      mflag = true;
    } else {
      mflag = false;
    }

    const fs = adapter.call(s);
    d = c;
    c = hi;
    fc = fb;

    if (fa * fs < 0) {
      hi = s;
      fb = fs;
    } else {
      lo = s;
      fa = fs;
    }

    if (Math.abs(fa) < Math.abs(fb)) {
      [lo, hi] = [hi, lo];
      [fa, fb] = [fb, fa];
    }
  }

  return wrapUnit(hi, xUnit);
}

/** True when an entry of `rows` is a BigNumber, Fraction or Complex (mathjs keeps its type). */
function hasTypedEntry(rows: readonly unknown[][]): boolean {
  for (const row of rows) {
    if (!Array.isArray(row)) continue;
    for (const v of row) if (typeof v !== 'number' && isTypedScalar(v)) return true;
  }
  return false;
}

/**
 * Solve with the typed `lusolve`, which computes in the type of the entries, as mathjs `lusolve`
 * does. `factoryScope.lusolve` is set when the package entry loads; a static import of the
 * factories closes an import cycle.
 */
function typedSolve(rows: unknown[][], column: readonly unknown[]): unknown[] {
  const lusolve = (factoryScope as { lusolve?: (a: unknown, b: unknown) => unknown }).lusolve;
  if (lusolve === undefined) {
    throw new Error('linsolve: the typed solver is not loaded; import the package entry');
  }
  const x = lusolve(
    rows,
    column.map((v) => [v])
  ) as unknown[][];
  return x.map((row) => row[0]);
}

/**
 * Solve linear system Ax = b using LU decomposition with partial pivoting.
 *
 * Entries follow the implicit rule of mathjs 15.2.0 (`implicitNumber` of the matrix package): a
 * numeric string, a boolean, `null` and `undefined` convert to numbers. When an entry of `A` or
 * `b` is a BigNumber, Fraction or Complex, the typed `lusolve` solves the system in that type, as
 * mathjs `lusolve` does, and the result holds values of that type.
 *
 * @param A - Coefficient matrix (n x n), read by `matrixRows`: a nested array, a matrix-package
 *   `DenseMatrix` or `SparseMatrix` (a `SparseMatrix` is densified first), or a bridge matrix (the matrix class of `matrix()`).
 * @param b - Right-hand side, read by the matrix-package `readRightHandSide`: a vector (length n;
 *   a 1-D array or a typed array of numbers), an `n x 1` nested column, a `DenseMatrix` or
 *   `SparseMatrix` with one column or one row, or a bridge matrix of size `[n]` or `[n, 1]`.
 * @returns Solution vector x: numbers, or values of the typed entry type.
 * @throws TypeError if `A` is not a matrix type, `b` has another shape, or an entry has no
 *   conversion to number and is no BigNumber, Fraction or Complex.
 * @throws RangeError if the matrix is not square (its order comes from the size it reports).
 * @throws Error if the matrix is empty, singular, `b` has the wrong length, or a string entry is
 *   not a number (`Cannot convert`).
 *
 * @example
 * linsolve([[2, 1], [1, 3]], [5, 10]) // => [1, 3]
 */
export function linsolve(
  A: number[][] | DenseMatrix | SparseMatrix,
  b: number[] | NumberTypedArray | number[][] | DenseMatrix | SparseMatrix
): number[];
export function linsolve(
  A: MatrixArgument | unknown[][],
  b: unknown[] | NumberTypedArray | unknown[][] | DenseMatrix | SparseMatrix | FactoryMatrix
): unknown[];
export function linsolve(
  A: MatrixArgument | unknown[][],
  b: unknown[] | NumberTypedArray | unknown[][] | DenseMatrix | SparseMatrix | FactoryMatrix
): unknown[] {
  const rows = matrixRows('linsolve', A);
  // The nested rows of a matrix with no rows are `[]`, so the order comes from the size that the
  // matrix reports (B2): a 0 x 3 matrix is not square.
  const n = squareOrder('linsolve', collectionSize(A));
  if (n === 0) throw new Error('linsolve: empty matrix');
  const rhs = readRightHandSide('linsolve', b, n);
  let values: readonly unknown[];
  if (rhs.kind === 'vector') values = rhs.values;
  else if (rhs.cols === 1) values = rhs.rows.map((row) => row[0]);
  else {
    throw new TypeError(
      `linsolve: b must be a vector of length n, an n x 1 column, or an n x 1 or 1 x n matrix (got ${rhs.rows.length} x ${rhs.cols})`
    );
  }
  if (values.length !== n) throw new Error('linsolve: dimension mismatch');
  if (rhs.typedEntry !== undefined || hasTypedEntry(rows)) return typedSolve(rows, values);
  return solvePivoted(
    decompositionInputToNestedArray(rows as number[][]),
    values as number[],
    pivotTolerance(n)
  );
}
