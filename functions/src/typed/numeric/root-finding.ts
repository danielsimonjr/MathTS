import { type UnitInstance } from '@danielsimonjr/mathts-core';
import {
  DimensionError,
  notSquareError,
  NumericError,
  type Matrix as FactoryMatrix,
} from '@danielsimonjr/mathts-core/internal';
import {
  attachUnitScale,
  coherentUnitSystem,
  createUnitCallbackAdapter,
  holdsUnits,
  isUnitValue,
  normalizeLimits,
  reduceUnitSystem,
  unitMatrixRows,
  unitRhsColumns,
  unitToFiniteNumber,
  wrapUnit,
  type NumericOrUnit,
  type NumericOrUnitMatrix,
} from '@danielsimonjr/mathts-matrix/internal';
import {
  bunchKaufman,
  choFactor,
  choSolve,
  decompositionInputToNestedArray,
  isTypedScalar,
  lstsq,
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
 * Structural hints for {@link linsolve} matching MATLAB's `linsolve(A, B, opts)` struct.
 */
export interface LinsolveOptions {
  /** `A` is lower triangular — solve by forward substitution. */
  LT?: boolean;
  /** `A` is upper triangular — solve by back substitution. */
  UT?: boolean;
  /** `A` is real symmetric — solve via Bunch–Kaufman LDLᵀ factorization (or Cholesky if `POSDEF`). */
  SYM?: boolean;
  /** `A` is symmetric positive definite — solve via Cholesky factorization. */
  POSDEF?: boolean;
  /** Solve `Aᵀ x = b` instead of `A x = b`. */
  TRANSA?: boolean;
  /** `A` is rectangular — solve in the least-squares sense via SVD. */
  RECT?: boolean;
  /** `A` is upper Hessenberg — solve via pivoted banded-like elimination. */
  UHESS?: boolean;
}

const VALID_LINSOLVE_OPT_KEYS = new Set(['LT', 'UT', 'SYM', 'POSDEF', 'TRANSA', 'RECT', 'UHESS']);

/** Validate MATLAB linsolve options struct. */
function validateLinsolveOptions(opts: LinsolveOptions): void {
  if (typeof opts !== 'object' || opts === null || Array.isArray(opts)) {
    throw new TypeError('linsolve: opts must be a plain options object');
  }
  for (const key of Object.keys(opts)) {
    if (!VALID_LINSOLVE_OPT_KEYS.has(key)) {
      throw new TypeError(`linsolve: unknown option "${key}"`);
    }
    const val = (opts as Record<string, unknown>)[key];
    if (val !== undefined && typeof val !== 'boolean') {
      throw new TypeError(`linsolve: option "${key}" must be a boolean`);
    }
  }
  if (opts.LT && opts.UT) {
    throw new TypeError('linsolve: opts.LT and opts.UT cannot both be true');
  }
}

/** Forward substitution for lower-triangular `L x = b`. */
function solveLowerTriangular(L: number[][], b: number[]): number[] {
  const n = L.length;
  const x = new Array<number>(n).fill(0);
  for (let i = 0; i < n; i++) {
    let s = b[i];
    for (let j = 0; j < i; j++) s -= L[i][j] * x[j];
    const d = L[i][i];
    if (d === 0) {
      throw new NumericError({
        reason: 'singular',
        fn: 'linsolve',
        message: 'linsolve: singular matrix',
      });
    }
    x[i] = s / d;
  }
  return x;
}

/** Back substitution for upper-triangular `U x = b`. */
function solveUpperTriangular(U: number[][], b: number[]): number[] {
  const n = U.length;
  const x = new Array<number>(n).fill(0);
  for (let i = n - 1; i >= 0; i--) {
    let s = b[i];
    for (let j = i + 1; j < n; j++) s -= U[i][j] * x[j];
    const d = U[i][i];
    if (d === 0) {
      throw new NumericError({
        reason: 'singular',
        fn: 'linsolve',
        message: 'linsolve: singular matrix',
      });
    }
    x[i] = s / d;
  }
  return x;
}

/** Solve symmetric system `A x = b` via Bunch–Kaufman `P A Pᵀ = L D Lᵀ`. */
function solveSymmetricIndefinite(A: number[][], b: number[]): number[] {
  const n = A.length;
  const { L, D, perm } = bunchKaufman(A);
  if (!L) {
    throw new Error('linsolve: Bunch-Kaufman failed to produce L factor');
  }
  // 1. Permute rhs: pb[i] = b[perm[i]]
  const pb = perm.map((p) => b[p]);
  // 2. Forward solve L y = pb
  const y = solveLowerTriangular(L, pb);
  // 3. Block-diagonal solve D z = y (1x1 or 2x2 blocks)
  const z = new Array<number>(n).fill(0);
  let k = 0;
  while (k < n) {
    const has2x2 = k + 1 < n && (D[k + 1][k] !== 0 || D[k][k + 1] !== 0);
    if (!has2x2) {
      if (D[k][k] === 0) {
        throw new NumericError({
          reason: 'singular',
          fn: 'linsolve',
          message: 'linsolve: singular matrix',
        });
      }
      z[k] = y[k] / D[k][k];
      k += 1;
    } else {
      const a = D[k][k];
      const bVal = D[k][k + 1];
      const cVal = D[k + 1][k];
      const d = D[k + 1][k + 1];
      const det = a * d - bVal * cVal;
      if (det === 0) {
        throw new NumericError({
          reason: 'singular',
          fn: 'linsolve',
          message: 'linsolve: singular matrix',
        });
      }
      z[k] = (d * y[k] - bVal * y[k + 1]) / det;
      z[k + 1] = (-cVal * y[k] + a * y[k + 1]) / det;
      k += 2;
    }
  }
  // 4. Back solve Lᵀ w = z
  const Lt = Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => L[j][i]));
  const w = solveUpperTriangular(Lt, z);
  // 5. Unpermute: x[perm[i]] = w[i]
  const x = new Array<number>(n).fill(0);
  for (let i = 0; i < n; i++) x[perm[i]] = w[i];
  return x;
}

/** Solve structured numeric system with MATLAB `opts` for a vector or multi-column RHS. */
function solveWithOpts(
  rawRows: number[][],
  b: unknown[] | NumberTypedArray | unknown[][] | DenseMatrix | SparseMatrix | FactoryMatrix,
  opts: LinsolveOptions
): number[] | number[][] {
  validateLinsolveOptions(opts);
  const A0 = decompositionInputToNestedArray(rawRows);
  const m0 = A0.length;
  const n0 = m0 > 0 ? A0[0].length : 0;
  if (m0 === 0 || n0 === 0) throw new Error('linsolve: empty matrix');

  const A = opts.TRANSA
    ? Array.from({ length: n0 }, (_, i) => Array.from({ length: m0 }, (_, j) => A0[j][i]))
    : A0;
  const m = A.length;
  const n = A[0].length;

  const rhs = readRightHandSide('linsolve', b, m);
  let cols: number[][];
  let return2D = false;
  if (rhs.kind === 'vector') {
    if (rhs.values.length !== m) throw new Error('linsolve: dimension mismatch');
    cols = [Array.from(rhs.values as number[])];
  } else {
    if (rhs.rows.length !== m) throw new Error('linsolve: dimension mismatch');
    const k = rhs.cols;
    return2D = k > 1;
    cols = Array.from({ length: k }, (_, c) => rhs.rows.map((row) => Number(row[c])));
  }

  if (opts.RECT || m !== n) {
    if (!opts.RECT && m !== n) {
      throw notSquareError(`linsolve: matrix must be square (got ${m} x ${n})`);
    }
    const solvedCols = cols.map((col) => lstsq(A, col));
    if (!return2D) return solvedCols[0];
    return Array.from({ length: n }, (_, i) => solvedCols.map((c) => c[i]));
  }

  const effectiveLT = opts.TRANSA ? Boolean(opts.UT) : Boolean(opts.LT);
  const effectiveUT = opts.TRANSA ? Boolean(opts.LT) : Boolean(opts.UT);

  let solvedCols: number[][];
  if (effectiveLT) {
    solvedCols = cols.map((col) => solveLowerTriangular(A, col));
  } else if (effectiveUT) {
    solvedCols = cols.map((col) => solveUpperTriangular(A, col));
  } else if (opts.POSDEF) {
    const fac = choFactor(A, { lower: true });
    solvedCols = cols.map((col) => choSolve(fac, col));
  } else if (opts.SYM) {
    solvedCols = cols.map((col) => solveSymmetricIndefinite(A, col));
  } else {
    // UHESS or default options: pivoted LU solve
    const tol = pivotTolerance(n);
    solvedCols = cols.map((col) => solvePivoted(A, col, tol));
  }

  if (!return2D) return solvedCols[0];
  return Array.from({ length: n }, (_, i) => solvedCols.map((c) => c[i]));
}

/** {@link linsolve} with Unit entries: one reduced numeric solve per right-hand side column. */
function solveWithUnits(A: unknown, b: unknown, opts?: LinsolveOptions): unknown[] {
  if (opts !== undefined) validateLinsolveOptions(opts);
  const stored = unitMatrixRows('linsolve', A);
  const transpose = <T>(m: readonly (readonly T[])[]): T[][] =>
    m.length === 0 ? [] : m[0].map((_, j) => m.map((row) => row[j]));
  const rows = opts?.TRANSA ? transpose(stored) : stored;
  const { columns, isVector } = unitRhsColumns('linsolve', b);
  if (opts === undefined && columns.length !== 1) {
    throw new TypeError(
      `linsolve: b must be a vector of length n or an n x 1 matrix (got ${rows.length} x ${columns.length})`
    );
  }
  const solved = columns.map((col) => {
    const reduced = reduceUnitSystem('linsolve', rows, col, opts?.RECT === true);
    const system = opts?.SYM || opts?.POSDEF ? coherentUnitSystem(reduced) : reduced;
    const x =
      opts === undefined
        ? linsolve(system.A, system.b)
        : linsolve(opts.TRANSA ? transpose(system.A) : system.A, system.b, opts);
    return x.map((v, j) => attachUnitScale(v, system.xScales[j]));
  });
  if (isVector || solved.length === 1) return solved[0];
  return transpose(solved);
}

/**
 * Solve linear system Ax = b using LU decomposition with partial pivoting, or a
 * structure-specialized solver when MATLAB-style `opts` (`LT`, `UT`, `SYM`, `POSDEF`,
 * `TRANSA`, `RECT`, `UHESS`) are supplied.
 *
 * Entries follow the implicit rule of mathjs 15.2.0 (`implicitNumber` of the matrix package): a
 * numeric string, a boolean, `null` and `undefined` convert to numbers. When an entry of `A` or
 * `b` is a BigNumber, Fraction or Complex, the typed `lusolve` solves the system in that type, as
 * mathjs `lusolve` does, and the result holds values of that type.
 *
 * `A` and `b` may hold Units (Mathcad `lsolve`). The unit of `x_j` is the unit of `b_i` over the
 * unit of `A_ij`, and it must agree over the equations; a plain `0` is a zero of any dimension.
 * The equations may have different dimensions, except with `opts.RECT`.
 *
 * @param A - Coefficient matrix (`n x n`, or `m x n` when `opts.RECT` is `true`), read by `matrixRows`.
 * @param b - Right-hand side vector or (when `opts` is provided) multi-column matrix.
 * @param opts - Optional MATLAB-style {@link LinsolveOptions} structural flags.
 * @returns Solution vector `x` (or solution matrix `X` for multi-column RHS with `opts`).
 * @throws TypeError if `A` is not a matrix type, `b` has another shape, `opts` contains unknown keys,
 *   or an entry has no conversion to number and is no BigNumber, Fraction or Complex.
 * @throws RangeError if the matrix is not square (unless `opts.RECT` is `true`).
 * @throws Error if the matrix is empty, singular, `b` has the wrong length, or a string entry is
 *   not a number (`Cannot convert`).
 *
 * @example
 * linsolve([[2, 1], [1, 3]], [5, 10]) // => [1, 3]
 * linsolve([[2, 0], [1, 3]], [4, 11], { LT: true }) // => [2, 3]
 */
export function linsolve(
  A: number[][] | DenseMatrix | SparseMatrix,
  b: number[] | NumberTypedArray | number[][] | DenseMatrix | SparseMatrix
): number[];
export function linsolve(
  A: number[][] | DenseMatrix | SparseMatrix,
  b: number[] | NumberTypedArray,
  opts: LinsolveOptions
): number[];
export function linsolve(
  A: number[][] | DenseMatrix | SparseMatrix,
  b: number[][] | DenseMatrix | SparseMatrix,
  opts: LinsolveOptions
): number[] | number[][];
export function linsolve(
  A: MatrixArgument | unknown[][],
  b: unknown[] | NumberTypedArray | unknown[][] | DenseMatrix | SparseMatrix | FactoryMatrix,
  opts?: LinsolveOptions
): unknown[];
export function linsolve(
  A: MatrixArgument | NumericOrUnitMatrix,
  b: readonly NumericOrUnit[]
): NumericOrUnit[];
export function linsolve(
  A: MatrixArgument | NumericOrUnitMatrix,
  b: readonly NumericOrUnit[] | NumericOrUnitMatrix,
  opts: LinsolveOptions
): NumericOrUnit[] | NumericOrUnit[][];
export function linsolve(
  A: MatrixArgument | unknown[][] | NumericOrUnitMatrix,
  b:
    | unknown[]
    | NumberTypedArray
    | unknown[][]
    | DenseMatrix
    | SparseMatrix
    | FactoryMatrix
    | readonly NumericOrUnit[]
    | NumericOrUnitMatrix,
  opts?: LinsolveOptions
): unknown[] {
  if (holdsUnits(b) || holdsUnits(A)) return solveWithUnits(A, b, opts);
  const matrix = A as MatrixArgument | unknown[][];
  const side = b as unknown[] | NumberTypedArray | DenseMatrix | SparseMatrix | FactoryMatrix;
  const rows = matrixRows('linsolve', matrix);
  if (opts !== undefined) {
    return solveWithOpts(rows as number[][], side, opts);
  }
  // The nested rows of a matrix with no rows are `[]`, so the order comes from the size that the
  // matrix reports (B2): a 0 x 3 matrix is not square.
  const n = squareOrder('linsolve', collectionSize(matrix));
  if (n === 0) throw new Error('linsolve: empty matrix');
  const rhs = readRightHandSide('linsolve', side, n);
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
