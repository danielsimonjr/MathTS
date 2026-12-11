/**
 * Typed Numerical Methods Functions
 *
 * Root finding, optimization, integration, interpolation, curve fitting,
 * ODE solvers, and linear algebra utilities. All implementations are
 * pure TypeScript.
 *
 * Most numerical kernels use plain exports. Matrix-aware callback optimizers
 * dispatch on the objective and coordinate input to preserve result storage.
 *
 * @packageDocumentation
 */

import { mathTyped } from '@danielsimonjr/mathts-core';
import { NumericError, complexDivideParts } from '@danielsimonjr/mathts-core/internal';
import { nativeMatrixRows, type NativeMatrixInput } from '../matrix/native-matrix-rows.js';
import {
  decompositionInputToNestedArray,
  isTypedScalar,
  readRightHandSide,
  singularValues as matrixSingularValues,
  type DenseMatrix,
  type SparseMatrix,
} from '@danielsimonjr/mathts-matrix';
import {
  ABS_CUTOFF_LO,
  SQUARED,
  entryRange,
  ldexp,
  pow2ScaleExponent,
} from '@danielsimonjr/mathts-core/internal';
import { pivotTolerance } from '../algebra/solver/pivot-tolerance.js';
import type { Matrix as FactoryMatrix } from '../utils/is.js';
import {
  collectionSize,
  matrixRows,
  squareOrder,
  type MatrixArgument,
  type ScientificVector,
  type VectorMatrix,
  vectorCoordinates,
} from './number-matrix.js';
import {
  binaryVectorTransform,
  matrixResult,
  matrixVector,
  vectorResult,
  type OutputMatrix,
} from './vector-transform.js';
import { factoryScope } from '../shared/scope.js';
import {
  optimizerBounds,
  optimizerPoint,
  type OptimizerBounds,
  type OptimizerPoint,
} from '../native/numeric/optimizer-inputs.js';
import { numericJacobian } from '../native/numeric/numeric-jacobian.js';
import { rosenbrockSolve } from '../native/numeric/solveODE.js';
import { odeRmsNorm } from '../native/numeric/ode-norm.js';
import {
  odeAcceptedBudget,
  odeFastestDecayRate,
  odeMaxAttempts,
  odeMaxStepsError,
} from '../native/numeric/ode-step-limit.js';
import { quadValue } from '../native/numeric/adaptive-quad.js';
import { levenbergMarquardt, nelderMead } from '../composite/optimization-extra.js';
export {
  rationalNullspace,
  type RationalNullspaceOptions,
  type RationalNullspaceResult,
} from '../native/numeric/rational-nullspace.js';

// General 1-D parabolic PDE via method-of-lines onto the BDF stiff solver (new
// public entry, distinct from the legacy explicit-Euler heat-only `solvePDE`).
export {
  solveParabolicPDE,
  type SolveParabolicPDEOptions,
  type ParabolicPDESolution,
  type ParabolicBC,
  type SpaceCoefficient,
  type BoundaryDatum,
  type ParabolicSource,
} from '../native/numeric/solveParabolicPDE.js';

// Semi-explicit index-1 DAE solver (BDF + coupled Newton on the algebraic constraint).
export {
  solveDAE,
  type SolveDAEOptions,
  type DAESolution,
  type DAEDifferential,
  type DAEConstraint,
  type DAEJacobianBlocks,
} from '../native/numeric/solveDAE.js';

// Constant-delay DDE solver (method of steps: adaptive BS23 + cubic-Hermite continuous extension).
export {
  solveDDE,
  type SolveDDEOptions,
  type DDESolution,
  type DDEForcing,
  type DDEHistory,
} from '../native/numeric/solveDDE.js';

// Symplectic 2-stage Gauss–Legendre RK (order 4). Not quadrature (`gaussQuad`).
export {
  gaussLegendre4,
  GL4_A,
  GL4_B,
  GL4_C,
  GL4ConvergenceError,
  type GaussLegendre4Options,
  type GaussLegendre4Solution,
} from '../native/numeric/gauss-legendre4.js';

// =============================================================================
// AssemblyScript-Compatible Type Aliases
// =============================================================================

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
  tol?: f64;
  /**
   * Absolute tolerance on the bracket width |b − a| (default: `tol`). Pass 0
   * to stop on the residual alone, which honours a tolerance stated in the
   * units of f when x is in other units.
   */
  xtol?: f64;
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
export function findRoot(f: (x: f64) => f64, a: f64, b: f64, opts?: FindRootOptions): f64 {
  const tol = opts?.tol ?? 1e-12;
  const xtol = opts?.xtol ?? tol;
  const maxIter = opts?.maxIter ?? 100;

  let fa = f(a);
  let fb = f(b);

  if (Number.isNaN(fa) || Number.isNaN(fb)) {
    throw new Error('findRoot: f(a) or f(b) is not a number (NaN)');
  }
  if (fa * fb > 0) {
    throw new Error('findRoot: f(a) and f(b) must have opposite signs');
  }

  if (Math.abs(fa) < Math.abs(fb)) {
    [a, b] = [b, a];
    [fa, fb] = [fb, fa];
  }

  let c = a;
  let fc = fa;
  let mflag = true;
  let d = 0;
  let s: f64;

  for (let iter = 0; iter < maxIter; iter++) {
    if (Math.abs(fb) < tol || Math.abs(b - a) < xtol) {
      return b;
    }

    if (fa !== fc && fb !== fc) {
      // Inverse quadratic interpolation
      s =
        (a * fb * fc) / ((fa - fb) * (fa - fc)) +
        (b * fa * fc) / ((fb - fa) * (fb - fc)) +
        (c * fa * fb) / ((fc - fa) * (fc - fb));
    } else {
      // Secant method
      s = b - (fb * (b - a)) / (fb - fa);
    }

    // Conditions for accepting s
    const cond1 = s < (3 * a + b) / 4 || s > b;
    const cond2 = mflag && Math.abs(s - b) >= Math.abs(b - c) / 2;
    const cond3 = !mflag && Math.abs(s - b) >= Math.abs(c - d) / 2;
    const cond4 = mflag && Math.abs(b - c) < tol;
    const cond5 = !mflag && Math.abs(c - d) < tol;

    if (cond1 || cond2 || cond3 || cond4 || cond5) {
      s = (a + b) / 2;
      mflag = true;
    } else {
      mflag = false;
    }

    const fs = f(s);
    d = c;
    c = b;
    fc = fb;

    if (fa * fs < 0) {
      b = s;
      fb = fs;
    } else {
      a = s;
      fa = fs;
    }

    if (Math.abs(fa) < Math.abs(fb)) {
      [a, b] = [b, a];
      [fa, fb] = [fb, fa];
    }
  }

  return b;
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

/**
 * Gaussian elimination with partial pivoting. It throws when the pivot is zero, or is
 * below `pivotTol` times the largest term that the elimination subtracted from the pivot
 * entry. The rounding error of the pivot is about eps times that term, so a smaller pivot
 * holds no digits (a rank-deficient matrix leaves such a pivot). A pivot that no term
 * cancelled is valid at any size, so the test does not change when a row or a column of
 * `A` is multiplied by a constant. `lusolve` applies the same rule to its factors
 * (`isBadLuFactorPivot`).
 */
function solvePivoted(A: number[][], b: number[], pivotTol: number): number[] {
  const n = A.length;

  // Augmented matrix. After step `col`, the entries of a row below the diagonal hold its
  // multipliers (the factor L), which the pivot test reads.
  const M = A.map((row, i) => [...row, b[i]]);

  // Forward elimination with partial pivoting
  for (let col = 0; col < n; col++) {
    let maxRow = col;
    let maxVal = Math.abs(M[col][col]);
    for (let row = col + 1; row < n; row++) {
      if (Math.abs(M[row][col]) > maxVal) {
        maxVal = Math.abs(M[row][col]);
        maxRow = row;
      }
    }
    // Largest term subtracted from the pivot entry: the multiplier of step k times the
    // entry of pivot row k in this column.
    let cancelScale = 0;
    const pivotRow = M[maxRow];
    for (let k = 0; k < col; k++) {
      const term = Math.abs(pivotRow[k] * M[k][col]);
      if (term > cancelScale) cancelScale = term;
    }
    if (maxVal === 0 || maxVal < pivotTol * cancelScale) {
      throw new NumericError({
        reason: 'singular',
        fn: 'linsolve',
        message: 'linsolve: singular matrix',
      });
    }
    if (maxRow !== col) [M[col], M[maxRow]] = [M[maxRow], M[col]];

    for (let row = col + 1; row < n; row++) {
      const factor = M[row][col] / M[col][col];
      M[row][col] = factor;
      for (let j = col + 1; j <= n; j++) {
        M[row][j] -= factor * M[col][j];
      }
    }
  }

  // Back substitution
  const x = new Array(n);
  for (let i = n - 1; i >= 0; i--) {
    x[i] = M[i][n];
    for (let j = i + 1; j < n; j++) {
      x[i] -= M[i][j] * x[j];
    }
    x[i] /= M[i][i];
  }

  return x;
}

// =============================================================================
// Optimization
// =============================================================================

/**
 * Options for optimization algorithms.
 */
export interface MinimizeOptions {
  /** Absolute tolerance (default 1e-8) */
  tol?: f64;
  /** Maximum iterations (default 1000) */
  maxIter?: i32;
  /** Initial simplex step size (default 0.1) */
  step?: f64;
}

type Objective = (x: number[]) => number;

/** Dispatch a callback optimizer and restore its coordinate result to matrix storage. */
function optimizerWithMatrixResult<Input, Options>(
  name: string,
  kernel: (objective: Objective, input: Input, opts?: Options) => number[],
  pack: (input: VectorMatrix, values: number[]) => OutputMatrix
) {
  const run = (objective: Objective, input: Input, opts?: Options) => {
    const values = kernel(objective, input, opts);
    return matrixVector(input) ? pack(input, values) : values;
  };
  return mathTyped(name, {
    'function, any': run,
    'function, any, any': run,
  }) as unknown as <T extends Input>(
    objective: Objective,
    input: T,
    opts?: Options
  ) => T extends VectorMatrix ? OutputMatrix : number[];
}

function minimizeArray(
  f: (x: number[]) => f64,
  x0: OptimizerPoint,
  opts?: MinimizeOptions
): number[] {
  const tol = opts?.tol ?? 1e-8;
  const maxIter = opts?.maxIter ?? 1000;
  const step = opts?.step ?? 0.1;
  return nelderMead(f, optimizerPoint('minimize', x0), {
    tol,
    maxIter,
    step,
    stepRule: 'absolute',
    tolRule: 'absolute',
  }).x;
}

/**
 * Minimize a function using the Nelder-Mead simplex method.
 *
 * Delegates to {@link nelderMead} with an absolute simplex step and absolute vertex
 * spread tolerance (defaults `step` 0.1, `maxIter` 1000). For relative step/tolerance
 * and a full result object, use `nelderMead` directly.
 *
 * @param f - Objective function (n-dimensional input)
 * @param x0 - Initial coordinates as an array or matrix vector
 * @param opts - Options
 * @returns The minimizer, preserving the starting vector’s storage and orientation
 *
 * @example
 * minimize(x => (x[0]-1)**2 + (x[1]-2)**2, [0, 0]) // => ~[1, 2]
 */
export const minimize = /* @__PURE__ */ optimizerWithMatrixResult(
  'minimize',
  minimizeArray,
  vectorResult
);

/**
 * Maximize a function using Nelder-Mead (negates objective).
 *
 * @param f - Objective function
 * @param x0 - Initial coordinates as an array or matrix vector
 * @param opts - Options
 * @returns Approximate maximizer
 */
export const maximize = /* @__PURE__ */ optimizerWithMatrixResult(
  'maximize',
  (f: Objective, x0: OptimizerPoint, opts?: MinimizeOptions) =>
    minimizeArray((x) => -f(x), x0, opts),
  vectorResult
);

function globalMinimizeArray(
  f: (x: number[]) => f64,
  boundsInput: OptimizerBounds,
  opts?: MinimizeOptions & { nHops?: i32 }
): number[] {
  const bounds = optimizerBounds(boundsInput);
  const nHops = opts?.nHops ?? 20;

  // Random initial point within bounds
  function randomPoint(): number[] {
    return bounds.map(([lo, hi]) => lo + Math.random() * (hi - lo));
  }

  let bestX = randomPoint();
  let bestF = f(bestX);

  for (let hop = 0; hop < nHops; hop++) {
    const x0 = hop === 0 ? bestX : randomPoint();
    const localMin = minimizeArray(f, x0, { ...opts, maxIter: opts?.maxIter ?? 200 });
    const fv = f(localMin);
    if (fv < bestF) {
      bestF = fv;
      bestX = localMin;
    }
  }

  return bestX;
}

/**
 * Global minimization using basin-hopping (random perturbation + local min).
 *
 * @param f - Objective function
 * @param boundsInput - One row of lower and upper bounds per dimension
 * @param opts - Number of hops and local minimizer options
 * @returns The minimizing coordinates as an array, or as a column in the bounds matrix’s storage
 */
export const globalMinimize = /* @__PURE__ */ optimizerWithMatrixResult(
  'globalMinimize',
  globalMinimizeArray,
  (input, values) =>
    matrixResult(
      input,
      values.map((value) => [value]),
      [values.length, 1]
    )
);

/**
 * Pivot limit for the column-equilibrated normal equations of {@link leastSquares}.
 * The diagonal of the scaled AᵀA is 1, and a pivot is compared with the largest term that
 * cancelled in it, so the limit is relative to the column scale.
 */
const LEAST_SQUARES_PIVOT_TOL = 1e-13;

/**
 * Least squares solution: minimize ||Ax - b||^2 via normal equations.
 *
 * @param AInput - Matrix (m x n), m >= n
 * @param b - Right-hand side (length m)
 * @returns Least squares solution x (length n)
 */
export const leastSquares = /* @__PURE__ */ mathTyped('leastSquares', {
  'any, any': leastSquaresValue,
}) as typeof leastSquaresValue;

function leastSquaresValue(AInput: NativeMatrixInput<number[][]>, rhs: number[]): number[];
function leastSquaresValue(AInput: NativeMatrixInput<number[][]>, rhs: VectorMatrix): OutputMatrix;
function leastSquaresValue(
  AInput: NativeMatrixInput<number[][]>,
  rhs: ScientificVector
): number[] | OutputMatrix;
function leastSquaresValue(
  AInput: NativeMatrixInput<number[][]>,
  rhs: ScientificVector
): number[] | OutputMatrix {
  const b = vectorCoordinates('leastSquares', rhs);
  const A: number[][] = nativeMatrixRows(AInput);
  const m = A.length;
  const n = A[0].length;

  // Equilibrate columns so the pivot test is scale-free; the solution is unscaled at the end.
  const norms: number[] = new Array(n);
  for (let i = 0; i < n; i++) {
    // Scaled sum of squares: no overflow, no underflow, no argument spread over m rows.
    let big = 0;
    for (let k = 0; k < m; k++) big = Math.max(big, Math.abs(A[k][i]));
    let s = 0;
    if (big > 0) for (let k = 0; k < m; k++) s += (A[k][i] / big) ** 2;
    norms[i] = big * Math.sqrt(s);
    if (norms[i] === 0)
      throw new NumericError({
        reason: 'singular',
        fn: 'linsolve',
        message: 'linsolve: singular matrix',
      });
  }

  // (A D^-1)^T (A D^-1) and (A D^-1)^T b, with D = diag(norms)
  const AtA: number[][] = Array.from({ length: n }, () => new Array(n).fill(0));
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < n; j++) {
      let s = 0;
      for (let k = 0; k < m; k++) s += (A[k][i] / norms[i]) * (A[k][j] / norms[j]);
      AtA[i][j] = s;
    }
  }

  const Atb: number[] = new Array(n).fill(0);
  for (let i = 0; i < n; i++) {
    let s = 0;
    for (let k = 0; k < m; k++) s += (A[k][i] / norms[i]) * b[k];
    Atb[i] = s;
  }

  const y = solvePivoted(AtA, Atb, LEAST_SQUARES_PIVOT_TOL);
  const solution = y.map((v, i) => v / norms[i]);
  return matrixVector(rhs) ? vectorResult(rhs, solution) : solution;
}

// =============================================================================
// Integration (Wrappers)
// =============================================================================

/**
 * Adaptive numerical integration via Gauss-Kronrod (G7-K15) quadrature (see
 * {@link quad} in `../numeric/adaptive-quad.js`). Previously used a fixed
 * 5-point Gauss-Legendre panel with Richardson-extrapolation adaptivity,
 * which converged slowly on endpoint singularities (e.g. `x^-1/2` near 0,
 * ~1.7e-6 error); G7-K15's embedded error estimate resolves those panels
 * directly, down to ~1e-10.
 *
 * @param f - Function to integrate
 * @param a - Lower bound
 * @param b - Upper bound
 * @param opts - Options (tol, maxDepth for max subdivisions, maxPanels for the most
 *   Gauss-Kronrod panels in total; default 100000)
 * @returns Approximate integral
 * @throws RangeError when the result is not finite or the integral does not converge
 *   (a divergent integrand, a NaN integrand, or a `maxDepth` or `maxPanels` that leaves
 *   unresolved error)
 */
export function nintegrate(
  f: (x: f64) => f64,
  a: f64,
  b: f64,
  opts?: { tol?: f64; maxDepth?: i32; maxPanels?: i32 }
): f64 {
  return quadValue('nintegrate', f, a, b, opts);
}

/**
 * Simpson's 1/3 rule (convenience alias).
 *
 * @param f - Function to integrate
 * @param a - Lower bound
 * @param b - Upper bound
 * @param n - Number of subintervals (even, default 100)
 * @returns Approximate integral
 */
export function simpsons(f: (x: f64) => f64, a: f64, b: f64, n: i32 = 100): f64 {
  if (n % 2 !== 0) n += 1;
  const h = (b - a) / n;
  let sum = f(a) + f(b);
  for (let i = 1; i < n; i++) {
    sum += (i % 2 === 0 ? 2 : 4) * f(a + i * h);
  }
  return (h / 3) * sum;
}

// =============================================================================
// Interpolation
// =============================================================================

/**
 * Unified interpolation API.
 *
 * @param xs - Sorted x-coordinates
 * @param ys - Corresponding y-values
 * @param method - 'linear' | 'lagrange' | 'spline' (default 'linear')
 * @returns Interpolation function
 */
export const interpolate = /* @__PURE__ */ mathTyped('interpolate', {
  'any, any': interpolateValue,
  'any, any, string': interpolateValue,
}) as typeof interpolateValue;

function interpolateValue(
  xData: ScientificVector,
  yData: ScientificVector,
  method: 'linear' | 'lagrange' | 'spline' = 'linear'
): (x: f64) => f64 {
  const xs = vectorCoordinates('interpolate', xData);
  const ys = vectorCoordinates('interpolate', yData);
  if (xs.length !== ys.length || xs.length < 2) {
    throw new Error('interpolate: need at least 2 matching data points');
  }

  switch (method) {
    case 'lagrange':
      return (x: f64) => {
        let result = 0;
        for (let i = 0; i < xs.length; i++) {
          let basis = 1;
          for (let j = 0; j < xs.length; j++) {
            if (i !== j) basis *= (x - xs[j]) / (xs[i] - xs[j]);
          }
          result += ys[i] * basis;
        }
        return result;
      };

    case 'spline': {
      // Natural cubic spline
      const n = xs.length - 1;
      const h: number[] = [];
      for (let i = 0; i < n; i++) h[i] = xs[i + 1] - xs[i];

      const alpha: number[] = [0];
      for (let i = 1; i < n; i++) {
        alpha[i] = (3 / h[i]) * (ys[i + 1] - ys[i]) - (3 / h[i - 1]) * (ys[i] - ys[i - 1]);
      }
      const l: number[] = [1];
      const mu: number[] = [0];
      const z: number[] = [0];
      for (let i = 1; i < n; i++) {
        l[i] = 2 * (xs[i + 1] - xs[i - 1]) - h[i - 1] * mu[i - 1];
        mu[i] = h[i] / l[i];
        z[i] = (alpha[i] - h[i - 1] * z[i - 1]) / l[i];
      }
      const c = new Array(n + 1).fill(0);
      const bArr = new Array(n);
      const d = new Array(n);
      for (let j = n - 1; j >= 0; j--) {
        c[j] = z[j] - mu[j] * c[j + 1];
        bArr[j] = (ys[j + 1] - ys[j]) / h[j] - (h[j] * (c[j + 1] + 2 * c[j])) / 3;
        d[j] = (c[j + 1] - c[j]) / (3 * h[j]);
      }
      const aArr = ys.slice(0, n);

      return (x: f64) => {
        let j: i32;
        if (x <= xs[0]) j = 0;
        else if (x >= xs[n]) j = n - 1;
        else {
          for (j = 0; j < n; j++) {
            if (x >= xs[j] && x <= xs[j + 1]) break;
          }
        }
        const dx = x - xs[j];
        return aArr[j] + bArr[j] * dx + c[j] * dx * dx + d[j] * dx * dx * dx;
      };
    }

    case 'linear':
    default:
      return (x: f64) => {
        let i: number;
        if (x <= xs[0]) i = 0;
        else if (x >= xs[xs.length - 1]) i = xs.length - 2;
        else {
          for (i = 0; i < xs.length - 1; i++) {
            if (x >= xs[i] && x <= xs[i + 1]) break;
          }
        }
        const t = (x - xs[i]) / (xs[i + 1] - xs[i]);
        return ys[i] + t * (ys[i + 1] - ys[i]);
      };
  }
}

/**
 * Cubic spline interpolation (alias).
 */
export const cspline = /* @__PURE__ */ mathTyped('cspline', {
  'any, any': (xs: ScientificVector, ys: ScientificVector) => interpolateValue(xs, ys, 'spline'),
}) as (xs: ScientificVector, ys: ScientificVector) => (x: f64) => f64;

/**
 * PCHIP interpolation (alias wrapping the value-returning function).
 */
export const pchip = /* @__PURE__ */ mathTyped('pchip', {
  'any, any, number': pchipValue,
}) as typeof pchipValue;

function pchipValue(xData: ScientificVector, yData: ScientificVector, x: f64): f64 {
  const xs = vectorCoordinates('pchip', xData);
  const ys = vectorCoordinates('pchip', yData);
  // Re-implement inline to avoid circular import
  const n = xs.length;
  if (n < 2) throw new Error('pchip: need at least 2 points');

  const delta: number[] = [];
  for (let i = 0; i < n - 1; i++) delta[i] = (ys[i + 1] - ys[i]) / (xs[i + 1] - xs[i]);

  const m: number[] = new Array(n);
  if (n === 2) {
    m[0] = delta[0];
    m[1] = delta[0];
  } else {
    for (let i = 1; i < n - 1; i++) {
      if (delta[i - 1] * delta[i] <= 0) {
        m[i] = 0;
        continue;
      }
      const h1 = xs[i] - xs[i - 1];
      const h2 = xs[i + 1] - xs[i];
      const w1 = 2 * h2 + h1;
      const w2 = h2 + 2 * h1;
      m[i] = (w1 + w2) / (w1 / delta[i - 1] + w2 / delta[i]);
    }
    m[0] = delta[0];
    m[n - 1] = delta[n - 2];
  }

  let idx: number;
  if (x <= xs[0]) idx = 0;
  else if (x >= xs[n - 1]) idx = n - 2;
  else {
    for (idx = 0; idx < n - 1; idx++) {
      if (x >= xs[idx] && x <= xs[idx + 1]) break;
    }
  }

  const h = xs[idx + 1] - xs[idx];
  const t = (x - xs[idx]) / h;
  const t2 = t * t;
  const t3 = t2 * t;
  return (
    (2 * t3 - 3 * t2 + 1) * ys[idx] +
    (t3 - 2 * t2 + t) * h * m[idx] +
    (-2 * t3 + 3 * t2) * ys[idx + 1] +
    (t3 - t2) * h * m[idx + 1]
  );
}

/**
 * Evaluate a Bezier curve at parameter t.
 *
 * @param controlPointsInput - Array of control points (each a number[])
 * @param t - Parameter in [0, 1]
 * @returns Point on curve
 */
export function bezierCurve(controlPointsInput: NativeMatrixInput<number[][]>, t: f64): number[] {
  const controlPoints: number[][] = nativeMatrixRows(controlPointsInput);
  if (controlPoints.length === 0) throw new Error('bezierCurve: need at least 1 control point');

  // De Casteljau's algorithm
  let points = controlPoints.map((p) => p.slice());
  while (points.length > 1) {
    const next: number[][] = [];
    for (let i = 0; i < points.length - 1; i++) {
      const p: number[] = [];
      for (let d = 0; d < points[i].length; d++) {
        p.push((1 - t) * points[i][d] + t * points[i + 1][d]);
      }
      next.push(p);
    }
    points = next;
  }
  return points[0];
}

/**
 * Evaluate a B-spline at parameter t.
 *
 * @param controlPointsInput - Array of control points
 * @param degree - Spline degree (must be < number of control points)
 * @param t - Parameter in [0, 1]
 * @returns Point on B-spline
 */
export function bspline(
  controlPointsInput: NativeMatrixInput<number[][]>,
  degree: i32,
  t: f64
): number[] {
  const controlPoints: number[][] = nativeMatrixRows(controlPointsInput);
  const n = controlPoints.length;
  const p = degree;

  if (n <= p) throw new Error('bspline: need more control points than degree');

  // Uniform clamped knot vector
  const m = n + p + 1;
  const knots: number[] = new Array(m);
  for (let i = 0; i <= p; i++) knots[i] = 0;
  for (let i = p + 1; i < m - p - 1; i++) knots[i] = (i - p) / (n - p);
  for (let i = m - p - 1; i < m; i++) knots[i] = 1;

  // Clamp t
  const tClamped = Math.max(0, Math.min(1 - 1e-15, t));

  // De Boor's algorithm
  // Find knot span
  let k = p;
  for (let i = p; i < n; i++) {
    if (tClamped >= knots[i] && tClamped < knots[i + 1]) {
      k = i;
      break;
    }
  }

  const dim = controlPoints[0].length;
  const d: number[][] = [];
  for (let j = 0; j <= p; j++) {
    d[j] = controlPoints[k - p + j].slice();
  }

  for (let r = 1; r <= p; r++) {
    for (let j = p; j >= r; j--) {
      const idx = k - p + j;
      const alpha = (tClamped - knots[idx]) / (knots[idx + p - r + 1] - knots[idx]);
      for (let dd = 0; dd < dim; dd++) {
        d[j][dd] = (1 - alpha) * d[j - 1][dd] + alpha * d[j][dd];
      }
    }
  }

  return d[p];
}

/**
 * LOESS/LOWESS locally weighted regression.
 *
 * @param xs - x-coordinates
 * @param ys - y-values
 * @param x - Point to evaluate
 * @param bandwidth - Fraction of data to use (default 0.3)
 * @returns Smoothed value at x
 */
export function loess(xs: number[], ys: number[], x: f64, bandwidth: f64 = 0.3): f64 {
  const n = xs.length;

  const k = Math.max(2, Math.ceil(bandwidth * n));

  // Find k nearest neighbors
  const dists = xs.map((xi, i) => ({ dist: Math.abs(xi - x), i }));
  dists.sort((a, b) => a.dist - b.dist);
  const neighbors = dists.slice(0, k);
  const maxDist = neighbors[k - 1].dist || 1;

  // Tricube kernel weights
  const weights = neighbors.map((nb) => {
    const u = nb.dist / maxDist;
    return u < 1 ? Math.pow(1 - u * u * u, 3) : 0;
  });

  // Weighted linear regression
  let sw = 0,
    swx = 0,
    swy = 0,
    swxx = 0,
    swxy = 0;
  for (let j = 0; j < k; j++) {
    const i = neighbors[j].i;
    const w = weights[j];
    sw += w;
    swx += w * xs[i];
    swy += w * ys[i];
    swxx += w * xs[i] * xs[i];
    swxy += w * xs[i] * ys[i];
  }

  const det = sw * swxx - swx * swx;
  if (Math.abs(det) < 1e-15) return swy / sw;

  const a = (swxx * swy - swx * swxy) / det;
  const b = (sw * swxy - swx * swy) / det;
  return a + b * x;
}

/**
 * Scattered data gridding using inverse distance weighting.
 *
 * @param pointsInput - Array of [x, y] data locations
 * @param values - Corresponding values
 * @param xi - x-coordinates of grid
 * @param yi - y-coordinates of grid
 * @returns 2D array of interpolated values [yi.length][xi.length]
 */
export const griddata = /* @__PURE__ */ mathTyped('griddata', {
  'any, any, any, any': griddataValue,
}) as typeof griddataValue;

function griddataValue(
  points: number[][],
  values: number[],
  xi: number[],
  yi: number[]
): number[][];
function griddataValue(
  points: NativeMatrixInput<number[][]>,
  values: ScientificVector,
  xi: ScientificVector,
  yi: ScientificVector
): number[][] | OutputMatrix;
function griddataValue(
  pointsInput: NativeMatrixInput<number[][]>,
  valuesInput: ScientificVector,
  xGrid: ScientificVector,
  yGrid: ScientificVector
): number[][] | OutputMatrix {
  const points: number[][] = nativeMatrixRows(pointsInput);
  const values = vectorCoordinates('griddata', valuesInput);
  const xi = vectorCoordinates('griddata', xGrid);
  const yi = vectorCoordinates('griddata', yGrid);
  const result: number[][] = [];
  const p = 2; // IDW power

  for (let j = 0; j < yi.length; j++) {
    const row: number[] = [];
    for (let i = 0; i < xi.length; i++) {
      let sumW = 0;
      let sumWV = 0;
      let exact = false;
      let exactVal = 0;

      for (let k = 0; k < points.length; k++) {
        const dx = xi[i] - points[k][0];
        const dy = yi[j] - points[k][1];
        const d = Math.sqrt(dx * dx + dy * dy);
        if (d < 1e-15) {
          exact = true;
          exactVal = values[k];
          break;
        }
        const w = 1 / Math.pow(d, p);
        sumW += w;
        sumWV += w * values[k];
      }

      row.push(exact ? exactVal : sumWV / sumW);
    }
    result.push(row);
  }

  const matrix = [pointsInput, valuesInput, xGrid, yGrid].find(matrixVector);
  return matrix ? matrixResult(matrix, result, [yi.length, xi.length]) : result;
}

/**
 * Radial basis function interpolation.
 *
 * @param pointsInput - Data point locations (array of number[])
 * @param values - Data values
 * @param xiInput - Query points
 * @param kernel - RBF kernel: 'gaussian' | 'multiquadric' | 'thinplate' (default 'gaussian')
 * @returns Interpolated values at xi
 */
export function rbfInterpolate(
  pointsInput: NativeMatrixInput<number[][]>,
  values: number[],
  xiInput: NativeMatrixInput<number[][]>,
  kernel: 'gaussian' | 'multiquadric' | 'thinplate' = 'gaussian'
): number[] {
  const xi: number[][] = nativeMatrixRows(xiInput);
  const points: number[][] = nativeMatrixRows(pointsInput);
  const n = points.length;
  const dim = points[0].length;

  // Compute average distance for epsilon
  let sumDist = 0;
  let count = 0;
  for (let i = 0; i < Math.min(n, 50); i++) {
    for (let j = i + 1; j < Math.min(n, 50); j++) {
      let d = 0;
      for (let k = 0; k < dim; k++) {
        const dk = points[i][k] - points[j][k];
        d += dk * dk;
      }
      sumDist += Math.sqrt(d);
      count++;
    }
  }
  const eps = count > 0 ? 1 / (sumDist / count) : 1;

  // RBF kernel function
  function phi(r: f64): f64 {
    switch (kernel) {
      case 'multiquadric':
        return Math.sqrt(1 + Math.pow(eps * r, 2));
      case 'thinplate':
        return r === 0 ? 0 : r * r * Math.log(r);
      case 'gaussian':
      default:
        return Math.exp(-Math.pow(eps * r, 2));
    }
  }

  function dist(a: number[], b: number[]): f64 {
    let s = 0;
    for (let k = 0; k < dim; k++) {
      const dk = a[k] - b[k];
      s += dk * dk;
    }
    return Math.sqrt(s);
  }

  // Build interpolation matrix and solve
  const A: number[][] = [];
  for (let i = 0; i < n; i++) {
    const row: number[] = [];
    for (let j = 0; j < n; j++) {
      row.push(phi(dist(points[i], points[j])));
    }
    A.push(row);
  }

  const weights = linsolve(A, values);

  // Evaluate at query points
  return xi.map((q) => {
    let s = 0;
    for (let j = 0; j < n; j++) {
      s += weights[j] * phi(dist(q, points[j]));
    }
    return s;
  });
}

// =============================================================================
// Curve Fitting
// =============================================================================

/**
 * Nonlinear curve fitting via {@link levenbergMarquardt} on `ys[i] − f(xᵢ, p)`.
 *
 * @param f - Model function f(x, params) => y
 * @param xs - x data
 * @param ys - y data
 * @param p0 - Initial parameter guess
 * @returns Fitted parameters
 */
export const curvefit = /* @__PURE__ */ mathTyped('curvefit', {
  'function, any, any, any': curvefitValue,
}) as typeof curvefitValue;

type CurveModel = (x: f64, params: number[]) => f64;

function curvefitValue(
  f: CurveModel,
  xs: ScientificVector,
  ys: ScientificVector,
  p0: number[]
): number[];
function curvefitValue(
  f: CurveModel,
  xs: ScientificVector,
  ys: ScientificVector,
  p0: VectorMatrix
): OutputMatrix;
function curvefitValue(
  f: CurveModel,
  xs: ScientificVector,
  ys: ScientificVector,
  p0: ScientificVector
): number[] | OutputMatrix;
function curvefitValue(
  f: CurveModel,
  xData: ScientificVector,
  yData: ScientificVector,
  p0: ScientificVector
): number[] | OutputMatrix {
  const xs = vectorCoordinates('curvefit', xData);
  const ys = vectorCoordinates('curvefit', yData);
  const initial = vectorCoordinates('curvefit', p0);
  const { x } = levenbergMarquardt((p) => xs.map((xi, i) => ys[i] - f(xi, p)), initial, {
    maxIter: 200,
    tol: 1e-12,
  });
  return matrixVector(p0) ? vectorResult(p0, x) : x;
}

/** OLS slope + intercept on transformed coordinates (internal; not barrel-exported). */
function linearFit(
  xs: number[],
  ys: number[],
  mapX: (x: number) => number,
  mapY: (y: number) => number,
  finalize: (slope: number, intercept: number) => [number, number]
): [number, number] {
  const n = xs.length;
  let sx = 0;
  let sy = 0;
  let sxx = 0;
  let sxy = 0;
  for (let i = 0; i < n; i++) {
    const tx = mapX(xs[i]);
    const ty = mapY(ys[i]);
    sx += tx;
    sy += ty;
    sxx += tx * tx;
    sxy += tx * ty;
  }
  const slope = (n * sxy - sx * sy) / (n * sxx - sx * sx);
  const intercept = (sy - slope * sx) / n;
  return finalize(slope, intercept);
}

/**
 * Exponential fit: y = a * exp(b * x).
 *
 * @param xs - x data
 * @param ys - y data (must be positive)
 * @returns [a, b] coefficients
 */
export const expfit = /* @__PURE__ */ binaryVectorTransform(
  'expfit',
  (xs: number[], ys: number[]): [f64, f64] =>
    linearFit(
      xs,
      ys,
      (x) => x,
      (y) => Math.log(Math.abs(y) || 1e-15),
      (b, lna) => [Math.exp(lna), b]
    )
);

/**
 * Logarithmic fit: y = a * ln(x) + b.
 *
 * @param xs - x data (must be positive)
 * @param ys - y data
 * @returns [a, b] coefficients
 */
export const logfit = /* @__PURE__ */ binaryVectorTransform(
  'logfit',
  (xs: number[], ys: number[]): [f64, f64] =>
    linearFit(
      xs,
      ys,
      (x) => Math.log(x),
      (y) => y,
      (a, b) => [a, b]
    )
);

/**
 * Power fit: y = a * x^b.
 *
 * @param xs - x data (must be positive)
 * @param ys - y data (must be positive)
 * @returns [a, b] coefficients
 */
export const powerfit = /* @__PURE__ */ binaryVectorTransform(
  'powerfit',
  (xs: number[], ys: number[]): [f64, f64] =>
    linearFit(
      xs,
      ys,
      (x) => Math.log(x),
      (y) => Math.log(y),
      (b, lna) => [Math.exp(lna), b]
    )
);

// =============================================================================
// ODE Solvers
// =============================================================================

/**
 * ODE solution result.
 */
export interface ODESolution {
  t: number[];
  y: number[][];
}

/**
 * Embedded Dormand-Prince RK45 tableau (the same 5(4) pair `solveODE`'s RK45 uses) for the
 * adaptive path of `solveODESystem`. `b` is the 5th-order weight row (FSAL: equals the last stage
 * row `a7`), `bhat` the embedded 4th-order weight row; their difference is the local error estimate.
 */
const _DP_C = [0, 1 / 5, 3 / 10, 4 / 5, 8 / 9, 1, 1];
const _DP_A: number[][] = [
  [],
  [1 / 5],
  [3 / 40, 9 / 40],
  [44 / 45, -56 / 15, 32 / 9],
  [19372 / 6561, -25360 / 2187, 64448 / 6561, -212 / 729],
  [9017 / 3168, -355 / 33, 46732 / 5247, 49 / 176, -5103 / 18656],
  [35 / 384, 0, 500 / 1113, 125 / 192, -2187 / 6784, 11 / 84],
];
const _DP_B = [35 / 384, 0, 500 / 1113, 125 / 192, -2187 / 6784, 11 / 84, 0];
const _DP_BHAT = [5179 / 57600, 0, 7571 / 16695, 393 / 640, -92097 / 339200, 187 / 2100, 1 / 40];

/**
 * Adaptive embedded RK45 (Dormand-Prince) integrator for a plain-number first-order system — the
 * default (no explicit `dt`) path of `solveODESystem`. Keeps the scaled-RMS local error under the
 * tolerance `atol + rtol·|y|` (rtol = `tol`, atol = `tol·1e-3`), adjusting the step per accepted
 * step; the last output point lands exactly on `tf`. Non-stiff use only — stiff systems should use
 * `stiffODESolver` or `solveODE(..., {method:'BDF'|'Radau'})`.
 *
 * `maxSteps` is a budget of **accepted** steps, as `maxIter` is in `solveODE`: a rejected attempt
 * does not use it, and a run that needs exactly `maxSteps` accepted steps succeeds. A separate cap
 * on the attempts (`odeMaxAttempts`) stops a run that rejects every step. A zero `maxSteps` takes
 * the default budget.
 */
function _adaptiveRK45System(
  f: (t: f64, y: number[]) => number[],
  y0: number[],
  tspan: [f64, f64],
  tol: f64,
  maxSteps: i32 | undefined
): ODESolution {
  const n = y0.length;
  const [t0, tf] = tspan;
  const dir = tf >= t0 ? 1 : -1;
  const rtol = tol;
  const atol = tol * 1e-3;

  const ts: number[] = [t0];
  const ys: number[][] = [y0.slice()];
  let t = t0;
  let y = y0.slice();

  // Initial step: Hairer heuristic h₀ ≈ 0.01·‖y0‖/‖f(t0,y0)‖ (same as solveODE's JS path).
  const f0 = f(t, y);
  const d0 = odeRmsNorm(y);
  const d1 = odeRmsNorm(f0);
  // A non-finite start gives a NaN step, and a NaN step never advances: reject it here. A finite
  // state of 1e154 or more has a finite norm (`odeRmsNorm` scales the squares).
  if (!Number.isFinite(d0) || !Number.isFinite(d1)) {
    throw new RangeError(
      `solveODESystem: the initial state or f(t0, y0) is not finite (t0=${t0}); check y0 and f`
    );
  }
  let h = dir * Math.min(d0 < 1e-5 || d1 < 1e-5 ? 1e-6 : 0.01 * (d0 / d1), Math.abs(tf - t0));

  const maxAccepted = odeAcceptedBudget(maxSteps);
  const attemptCap = odeMaxAttempts(maxAccepted);
  let attempts = 0;
  const ongoing = (): boolean => (dir > 0 ? t < tf : t > tf);
  const stepLimitError = (): Error =>
    odeMaxStepsError({
      method: 'RK45',
      caller: 'solveODESystem',
      budgetOption: 'maxSteps',
      maxIter: maxAccepted,
      acceptedSteps: ts.length - 1,
      attempts,
      tStart: t0,
      tCurrent: t,
      tFinal: tf,
      lastStepMag: Math.abs(h),
      fastestDecayRate: odeFastestDecayRate((yj) => f(t, yj), y, tf - t),
    });

  while (ongoing() && ts.length - 1 < maxAccepted) {
    attempts++;
    if (Math.abs(h) > Math.abs(tf - t)) h = tf - t; // don't overshoot
    // A step below the spacing of t does not advance it. The shrink below reaches this point when
    // f returns a non-finite value, so the run stops here and does not spin to the attempt cap.
    if (t + h === t) {
      throw new Error(
        `solveODESystem RK45: step size underflow at t=${t} (h=${h}); the step does not advance the independent variable.`
      );
    }

    const k: number[][] = [f(t, y)];
    for (let s = 1; s < 7; s++) {
      const ys_: number[] = y.slice();
      for (let j = 0; j < s; j++) {
        const aij = _DP_A[s][j];
        if (aij === 0) continue;
        for (let i = 0; i < n; i++) ys_[i] += h * aij * k[j][i];
      }
      k.push(f(t + _DP_C[s] * h, ys_));
    }

    const yNew = y.slice();
    let errNorm = 0;
    for (let i = 0; i < n; i++) {
      let sum5 = 0;
      let errI = 0;
      for (let s = 0; s < 7; s++) {
        sum5 += _DP_B[s] * k[s][i];
        errI += (_DP_B[s] - _DP_BHAT[s]) * k[s][i];
      }
      yNew[i] = y[i] + h * sum5;
      const sc = atol + rtol * Math.max(Math.abs(y[i]), Math.abs(yNew[i]));
      errNorm += ((h * errI) / sc) ** 2;
    }
    errNorm = Math.sqrt(errNorm / n);

    if (errNorm <= 1 || Math.abs(h) <= 1e-14 * Math.abs(t)) {
      t += h;
      y = yNew;
      ts.push(t);
      ys.push(y.slice());
    }
    // Step-size control (order-5 embedded → exponent 1/5), clamped to avoid wild swings. A
    // non-finite error estimate (NaN or infinite state) rejects the step and takes the smallest
    // factor: `NaN || 1e-10` would otherwise grow the step by the largest factor.
    h *= Number.isFinite(errNorm)
      ? Math.min(5, Math.max(0.2, 0.9 * Math.pow(errNorm || 1e-10, -1 / 5)))
      : 0.2;
    if (attempts >= attemptCap && ongoing()) throw stepLimitError();
  }

  // The loop ends on tf (done) or on the budget. Only an unfinished run is an error.
  if (ongoing()) throw stepLimitError();
  return { t: ts, y: ys };
}

/**
 * Solve a system of ODEs dy/dt = f(t, y).
 *
 * By default (no `dt`) it uses **adaptive** embedded RK45 (Dormand-Prince) with local-error control
 * — the step size is chosen automatically to keep the scaled RMS error under `tol`. Passing an
 * explicit `dt` selects the legacy **fixed-step** RK4 integrator instead (unchanged, for callers
 * that want a prescribed step, e.g. the BVP shooting driver).
 *
 * @param f - System function (t, y) => dy/dt
 * @param y0Input - Initial state vector
 * @param tspanInput - [t0, tf] time span
 * @param opts - Options: `tol` (adaptive local-error tolerance, default 1e-6), `maxSteps` (budget
 *   of accepted steps of the adaptive path, default 100000, counted as `maxIter` is in `solveODE`;
 *   ignored by the fixed-step path), `dt` (fixed step — selects the legacy fixed-step RK4 path)
 * @returns Solution { t, y }
 */
function solveODESystemImpl(
  f: (t: f64, y: number[]) => number[],
  y0Input: ScientificVector,
  tspanInput: [f64, f64] | VectorMatrix,
  opts?: { tol?: f64; maxSteps?: i32; dt?: f64 }
): ODESolution {
  const y0 = vectorCoordinates('solveODESystem', y0Input);
  const tspan = vectorCoordinates('solveODESystem', tspanInput);
  if (!_isNumericTspan(tspan)) {
    throw new TypeError('solveODESystem: tspan must be a finite numeric pair [tStart, tEnd]');
  }
  // Adaptive path when no explicit fixed step is requested (embedded RK45 error control).
  if (opts?.dt === undefined) {
    return _adaptiveRK45System(f, y0, tspan, opts?.tol ?? 1e-6, opts?.maxSteps);
  }

  const n = y0.length;
  const dt = opts.dt;
  const span = tspan[1] - tspan[0];
  const whole = _wholeStepCount(span, dt);
  const nSteps = whole ?? Math.ceil(span / dt);
  const h = span / nSteps;

  const ts: number[] = [tspan[0]];
  const ys: number[][] = [y0.slice()];
  let t = tspan[0];
  let y = y0.slice();

  function vadd(a: number[], b: number[], s: f64): number[] {
    return a.map((v, i) => v + s * b[i]);
  }

  for (let step = 0; step < nSteps; step++) {
    // RK4 step
    const k1 = f(t, y);
    const k2 = f(t + h / 2, vadd(y, k1, h / 2));
    const k3 = f(t + h / 2, vadd(y, k2, h / 2));
    const k4 = f(t + h, vadd(y, k3, h));

    // RK4 combination step
    const yNew: number[] = new Array(n);
    for (let i = 0; i < n; i++) {
      yNew[i] = y[i] + (h / 6) * (k1[i] + 2 * k2[i] + 2 * k3[i] + k4[i]);
    }

    t += h;
    // n steps of span/n end on tspan[1]; the running sum of h can miss it by ulps. The `ceil`
    // path keeps its running sum, so its output is unchanged.
    if (whole !== null && step === nSteps - 1) t = tspan[1];
    y = yNew;
    ts.push(t);
    ys.push(y.slice());
  }

  return { t: ts, y: ys };
}

export const solveODESystem = /* @__PURE__ */ mathTyped('solveODESystem', {
  'any, any, any': solveODESystemImpl,
  'any, any, any, any': solveODESystemImpl,
}) as typeof solveODESystemImpl;

/**
 * The step count n when `span/dt` is a positive integer n up to rounding, else `null` (the caller
 * then takes `ceil(span/dt)`). "Up to rounding" is within `4·ε·n` (relative 4ε, ε = 2⁻⁵²).
 *
 * A caller who passes `dt = span/n` gets back a quotient that differs from n by its rounding:
 * `dt` is rounded once and the division once, at most ε relative together, so
 * `1e-3 / (1e-3/1000)` is `1000.0000000000001`. Taking `ceil` of that adds a step and shrinks
 * every step to `span/(n+1)`. The factor 4 leaves room for a `dt` derived through one or two
 * further operations. A quotient inside the band but not from rounding would have bought, from
 * `ceil`, one extra step of at most `4·ε·n·dt`, so no requested resolution is lost.
 */
function _wholeStepCount(span: f64, dt: f64): f64 | null {
  const q = span / dt;
  const nearest = Math.round(q);
  return nearest >= 1 && Math.abs(q - nearest) <= 4 * Number.EPSILON * nearest ? nearest : null;
}

/** Options for {@link stiffODESolver} positional argument layout (#691). */
export interface StiffODESolverOptions {
  /**
   * @deprecated Use `(f, tspan, y0)` — the same layout as `solveODE`. When `true`, keeps the
   * pre-0.85 positional order `(f, y0, tspan)`.
   */
  legacyArgumentOrder?: boolean;
}

function _isNumericTspan(v: number[]): v is [f64, f64] {
  return v.length === 2 && v.every((x) => typeof x === 'number' && Number.isFinite(x));
}

function _resolveStiffODEArgs(
  arg1: number[],
  arg2: number[],
  options?: StiffODESolverOptions
): { tspan: [f64, f64]; y0: number[] } {
  if (options?.legacyArgumentOrder === true) {
    return { y0: arg1, tspan: arg2 as [f64, f64] };
  }
  if (options?.legacyArgumentOrder === false) {
    return { tspan: arg1 as [f64, f64], y0: arg2 };
  }
  const a1T = _isNumericTspan(arg1);
  const a2T = _isNumericTspan(arg2);
  // A 2-element state looks like a time span. Guessing from which pair is
  // ordered misfires (y0 = [1, 0] versus tspan = [0, 1], or y0 = [1, 1] versus
  // a zero-length span). Only one pair is unambiguous: that pair is tspan.
  // Both pairs follow the documented order, (tspan, y0).
  if (a2T && !a1T) {
    return { y0: arg1, tspan: arg2 as [f64, f64] };
  }
  if (a1T) {
    return { tspan: arg1 as [f64, f64], y0: arg2 };
  }
  throw new TypeError(
    'stiffODESolver(f, tspan, y0): pass [t0, t1] then the state vector (same order as solveODE). For the old (f, y0, tspan) layout use { legacyArgumentOrder: true }.'
  );
}

/**
 * Solve stiff ODE systems.
 *
 * Delegates to the shared L-stable Rosenbrock (ode23s) engine (`rosenbrockSolve`,
 * `functions/src/numeric/solveODE.ts` — the same engine `solveODE(..., {method:'Rosenbrock'})`
 * uses). The previous implementation was fixed-step implicit Euler solved by fixed-point
 * iteration, which cannot converge when `h·|∂f/∂y|` is large — exactly the stiff regime this
 * function targets (71% error on `y'=-15y`; `null`/NaN on the stiff mode of `diag(-1,-1000)`).
 *
 * @param f - System function
 * @param arg1Input - With default layout, time span `[t0, t1]` (same as `solveODE`); with
 *   `{ legacyArgumentOrder: true }`, initial state `y0`
 * @param arg2Input - With default layout, initial state `y0`; with `{ legacyArgumentOrder: true }`,
 *   time span `[t0, t1]`
 * @param options - When omitted, `(f, tspan, y0)`. A state that is not a length-2
 *   numeric pair is still read as the old `(f, y0, tspan)` call. When both
 *   arguments are length-2 pairs, the documented order is used and the old
 *   order is not guessed. Set `legacyArgumentOrder: true` for `(f, y0, tspan)`.
 * @returns Solution
 */
function stiffODESolverImpl(
  f: (t: f64, y: number[]) => number[],
  arg1Input: ScientificVector,
  arg2Input: ScientificVector,
  options?: StiffODESolverOptions
): ODESolution {
  const arg1 = vectorCoordinates('stiffODESolver', arg1Input);
  const arg2 = vectorCoordinates('stiffODESolver', arg2Input);
  const { tspan, y0 } = _resolveStiffODEArgs(arg1, arg2, options);
  if (!_isNumericTspan(tspan)) {
    throw new TypeError('stiffODESolver: tspan must be a finite numeric pair [tStart, tEnd]');
  }
  if (!Array.isArray(y0) || y0.length === 0 || !y0.every((v) => typeof v === 'number')) {
    throw new TypeError('stiffODESolver: y0 must be a non-empty numeric state vector');
  }
  if (!y0.every((v) => Number.isFinite(v))) {
    throw new RangeError(
      'stiffODESolver: y0 must contain finite numbers (NaN and Infinity are not allowed)'
    );
  }
  return rosenbrockSolve((t, y) => f(t as number, y as number[]), tspan, y0, { tol: 1e-7 });
}

export const stiffODESolver = /* @__PURE__ */ mathTyped('stiffODESolver', {
  'any, any, any': stiffODESolverImpl,
  'any, any, any, any': stiffODESolverImpl,
}) as typeof stiffODESolverImpl;

/**
 * Solve a boundary value problem for a general first-order system
 * `y' = f(t, y)` with two-point boundary condition `bc(y(t0), y(tf)) = 0`,
 * via single shooting + Newton iteration on the initial state.
 *
 * The unknowns are the full initial state `y(t0)` (length `n`); Newton's
 * method adjusts them until `bc` (the boundary residual, length `n`) is
 * driven to zero, using a forward-difference numerical Jacobian of `shoot`
 * (re-integrating the IVP per Jacobian column) and `linsolve` for the
 * Newton step. `n` defaults to 2 (the original
 * hardcoded case — a single 2nd-order ODE cast as the 2-state system
 * `[y, y']`, the most common BVP shape) but generalizes to any state
 * dimension via `y0Guess`, whose length becomes `n`. This makes `solveBVP`
 * applicable to any first-order system, not just 2-state ones — pass an
 * `n`-length initial guess for higher-order/coupled systems.
 *
 * @param f - System function (t, y) => dy/dt
 * @param bc - Boundary condition function (y0, yf) => residuals (length n)
 * @param meshInput - Initial mesh points (only the endpoints are used — [mesh[0], mesh[last]])
 * @param y0GuessInput - Initial guess for the shooting unknowns y(t0); its length sets
 *   the state dimension n. Defaults to `[0, 0]` (back-compat 2-state case).
 * @returns Solution
 */
function solveBVPImpl(
  f: (t: f64, y: number[]) => number[],
  bc: (y0: number[], yf: number[]) => number[],
  meshInput: ScientificVector,
  y0GuessInput: ScientificVector = [0, 0]
): ODESolution {
  const mesh = vectorCoordinates('solveBVP', meshInput);
  const y0Guess = vectorCoordinates('solveBVP', y0GuessInput);
  const n = y0Guess.length;
  const tspan: [f64, f64] = [mesh[0], mesh[mesh.length - 1]];

  // Shooting method: adjust initial conditions to satisfy BC
  function shoot(guess: number[]): number[] {
    const sol = solveODESystem(f, guess, tspan, { dt: (tspan[1] - tspan[0]) / 50 });
    const yf = sol.y[sol.y.length - 1];
    return bc(guess, yf);
  }

  // Use simple Newton iteration, starting from the caller's guess (defaults
  // to the zero vector, matching the original hardcoded n=2 behavior).
  const s = y0Guess.slice();

  for (let iter = 0; iter < 50; iter++) {
    const r = shoot(s);
    let maxR = 0;
    for (const ri of r) maxR = Math.max(maxR, Math.abs(ri));
    if (maxR < 1e-8) break;

    const J = numericJacobian(shoot, s, { h: 1e-7, scheme: 'forward', f0: r });

    try {
      const ds = linsolve(
        J,
        r.map((v) => -v)
      );
      for (let i = 0; i < n; i++) s[i] += ds[i];
    } catch {
      break;
    }
  }

  return solveODESystem(f, s, tspan, { dt: (tspan[1] - tspan[0]) / 50 });
}

export const solveBVP = /* @__PURE__ */ mathTyped('solveBVP', {
  'any, any, any': solveBVPImpl,
  'any, any, any, any': solveBVPImpl,
}) as typeof solveBVPImpl;

/**
 * Single adaptive RK step returning (y_new, error_estimate).
 *
 * @param f - System function
 * @param y0Input - Current state
 * @param t0 - Current time
 * @param h - Step size
 * @param tol - Error tolerance
 * @returns `{ y: number[], t: number, h: number }` with updated step size
 */
function odeAdaptiveStepImpl(
  f: (t: f64, y: number[]) => number[],
  y0Input: ScientificVector,
  t0: f64,
  h: f64,
  tol: f64 = 1e-6
): { y: number[]; t: f64; h: f64 } {
  const y0 = vectorCoordinates('odeAdaptiveStep', y0Input);
  const n = y0.length;

  function vadd(a: number[], b: number[], s: f64): number[] {
    return a.map((v, i) => v + s * b[i]);
  }

  // RK4 full step
  const k1 = f(t0, y0);
  const k2 = f(t0 + h / 2, vadd(y0, k1, h / 2));
  const k3 = f(t0 + h / 2, vadd(y0, k2, h / 2));
  const k4 = f(t0 + h, vadd(y0, k3, h));

  const y4: number[] = new Array(n);
  for (let i = 0; i < n; i++) {
    y4[i] = y0[i] + (h / 6) * (k1[i] + 2 * k2[i] + 2 * k3[i] + k4[i]);
  }

  // Two half-steps
  const hh = h / 2;
  const k2a = f(t0 + hh / 2, vadd(y0, k1, hh / 2));
  const k3a = f(t0 + hh / 2, vadd(y0, k2a, hh / 2));
  const k4a = f(t0 + hh, vadd(y0, k3a, hh));
  const yMid: number[] = new Array(n);
  for (let i = 0; i < n; i++) {
    yMid[i] = y0[i] + (hh / 6) * (k1[i] + 2 * k2a[i] + 2 * k3a[i] + k4a[i]);
  }

  const k1b = f(t0 + hh, yMid);
  const k2b = f(t0 + hh + hh / 2, vadd(yMid, k1b, hh / 2));
  const k3b = f(t0 + hh + hh / 2, vadd(yMid, k2b, hh / 2));
  const k4b = f(t0 + h, vadd(yMid, k3b, hh));
  const y8: number[] = new Array(n);
  for (let i = 0; i < n; i++) {
    y8[i] = yMid[i] + (hh / 6) * (k1b[i] + 2 * k2b[i] + 2 * k3b[i] + k4b[i]);
  }

  let err = 0;
  for (let i = 0; i < n; i++) err = Math.max(err, Math.abs(y8[i] - y4[i]));

  // Richardson extrapolation
  const yNew = y8.map((v, i) => v + (v - y4[i]) / 15);

  // Adjust step size
  const safety = 0.9;
  const hNew = err > 0 ? h * safety * Math.pow(tol / err, 0.2) : h * 2;

  return { y: yNew, t: t0 + h, h: Math.min(hNew, h * 5) };
}

export const odeAdaptiveStep = /* @__PURE__ */ mathTyped('odeAdaptiveStep', {
  'any, any, any, any': odeAdaptiveStepImpl,
  'any, any, any, any, any': odeAdaptiveStepImpl,
}) as typeof odeAdaptiveStepImpl;

/**
 * ODE integration with event detection.
 * Stops when event(t, y) crosses zero.
 *
 * @param f - System function
 * @param y0Input - Initial state
 * @param tspanInput - Time span
 * @param event - Event function; integration stops when this crosses zero
 * @returns Solution up to event
 */
function eventDetectionImpl(
  f: (t: f64, y: number[]) => number[],
  y0Input: ScientificVector,
  tspanInput: [f64, f64] | VectorMatrix,
  event: (t: f64, y: number[]) => f64
): ODESolution & { eventTime?: f64 } {
  const y0 = vectorCoordinates('eventDetection', y0Input);
  const tspan = vectorCoordinates('eventDetection', tspanInput);
  const nSteps = 1000;
  const h = (tspan[1] - tspan[0]) / nSteps;
  const n = y0.length;

  const ts: number[] = [tspan[0]];
  const ys: number[][] = [y0.slice()];
  let y = y0.slice();
  let t = tspan[0];
  let prevE = event(t, y);

  for (let step = 0; step < nSteps; step++) {
    const k1 = f(t, y);
    const k2 = f(
      t + h / 2,
      y.map((v, i) => v + (h / 2) * k1[i])
    );
    const k3 = f(
      t + h / 2,
      y.map((v, i) => v + (h / 2) * k2[i])
    );
    const k4 = f(
      t + h,
      y.map((v, i) => v + h * k3[i])
    );

    const yNew: number[] = new Array(n);
    for (let i = 0; i < n; i++) {
      yNew[i] = y[i] + (h / 6) * (k1[i] + 2 * k2[i] + 2 * k3[i] + k4[i]);
    }

    const tNew = t + h;
    const curE = event(tNew, yNew);

    if (prevE * curE < 0) {
      // Event detected between t and tNew; bisect
      let tLo = t,
        tHi = tNew;
      let yLo = y,
        yHi = yNew;
      for (let bi = 0; bi < 50; bi++) {
        const tMid = (tLo + tHi) / 2;
        const hMid = tMid - tLo;
        const km1 = f(tLo, yLo);
        const km2 = f(
          tLo + hMid / 2,
          yLo.map((v, i) => v + (hMid / 2) * km1[i])
        );
        const yMid = yLo.map((v, i) => v + hMid * km2[i]);
        const eMid = event(tMid, yMid);
        if (Math.abs(eMid) < 1e-12 || tHi - tLo < 1e-14) {
          ts.push(tMid);
          ys.push(yMid);
          return { t: ts, y: ys, eventTime: tMid };
        }
        if (prevE * eMid < 0) {
          tHi = tMid;
          yHi = yMid;
        } else {
          tLo = tMid;
          yLo = yMid;
          prevE = eMid;
        }
      }
      ts.push(tHi);
      ys.push(yHi);
      return { t: ts, y: ys, eventTime: tHi };
    }

    t = tNew;
    y = yNew;
    ts.push(t);
    ys.push(y.slice());
    prevE = curE;
  }

  return { t: ts, y: ys };
}

export const eventDetection = /* @__PURE__ */ mathTyped('eventDetection', {
  'any, any, any, any': eventDetectionImpl,
}) as typeof eventDetectionImpl;

// =============================================================================
// Other Numerical Methods
// =============================================================================

/**
 * A copy of `A` scaled by an exact power of 2 so that its largest entry is inside
 * [2^-20, 2^400]. The pivot tests of `rank` (with an explicit tolerance) and of the
 * `nullspace` elimination compare to an absolute cutoff, so a matrix of tiny entries
 * reads as zero (#1122). A matrix inside the window, or one with a NaN or infinite
 * entry, is copied unchanged.
 */
function scaledCopyForAbsoluteCutoff(A: number[][]): number[][] {
  const range = entryRange(A);
  const e = range.finite ? pow2ScaleExponent(range.amax, ABS_CUTOFF_LO, SQUARED) : 0;
  return e === 0 ? A.map((row) => row.slice()) : A.map((row) => row.map((v) => ldexp(v, e)));
}

/**
 * Rank of a matrix of finite entries by the singular values, and the cutoff that gave it: the
 * number of singular values above `max(S) * max(m, n) * eps` (NumPy `matrix_rank`). The cutoff
 * is relative to the matrix, so it is the same for a matrix and for any multiple of it (#1157).
 * The SVD costs about 15 times the elimination of the same matrix, so {@link rankAndCutoff}
 * calls it only when the cheaper QR decision is not certain.
 */
function svdRankOf(M: number[][]): { rank: i32; cut: f64 } {
  const s = matrixSingularValues(M);
  let largest = 0;
  for (let i = 0; i < s.length; i++) if (s[i] > largest) largest = s[i];
  const cut = largest * Math.max(M.length, M[0].length) * Number.EPSILON;
  let r = 0;
  for (let i = 0; i < s.length; i++) if (s[i] > cut) r++;
  return { rank: r, cut };
}

/** Distance of the QR decision from the singular-value cutoff that it must keep (a factor). */
const QRCP_MARGIN = 2;

/**
 * The rank that {@link svdRankOf} gives, from a Householder QR with column pivoting, or `null`
 * when the QR cannot certify it. Rank `r` is certified by two bounds on the singular values `s`
 * of `M` (`R11` is the leading `r x r` block of the triangular factor, `R22` the rest):
 *
 * - `s[r+1] <= ||R22||F` : a trailing block with `||R22||F <= cut / MARGIN` leaves no more than
 *   `r` singular values above the cutoff. The cutoff is at least `max(m, n) * eps * rho`, with
 *   `rho` the largest column norm, because `s[1] >= rho`.
 * - `s[r] >= 1 / ||inv(R11)||F` : `R11` is a submatrix of `M` after the column permutation, so its
 *   smallest singular value bounds `s[r]` from below. The cutoff is at most
 *   `max(m, n) * eps * ||M||F`, because `s[1] <= ||M||F`. Both bounds keep the factor MARGIN
 *   for the rounding error of the QR.
 *
 * A matrix with a singular value near the cutoff fails a bound and goes to the SVD.
 * `cut` is the upper bound of the cutoff, for the pivot test of `nullspace`.
 */
function qrcpRankOf(M: number[][]): { rank: i32; cut: f64 } | null {
  const m = M.length;
  const n = M[0].length;
  const p = Math.min(m, n);
  const a = new Float64Array(m * n); // column-major
  const colNorm2 = new Float64Array(n); // squared norm of the part of a column not yet reduced
  let total = 0;
  let maxColNorm2 = 0;
  for (let j = 0; j < n; j++) {
    let sum = 0;
    for (let i = 0; i < m; i++) {
      const v = M[i][j];
      a[i + j * m] = v;
      sum += v * v;
    }
    colNorm2[j] = sum;
    total += sum;
    if (sum > maxColNorm2) maxColNorm2 = sum;
  }
  const scale = Math.max(m, n) * Number.EPSILON;
  const cutLower = (scale * Math.sqrt(maxColNorm2)) / QRCP_MARGIN;
  const cutUpper = scale * Math.sqrt(total);
  const tailLimit = cutLower * cutLower;

  let r = p;
  for (let k = 0; k < p; k++) {
    let tail = 0;
    for (let j = k; j < n; j++) tail += colNorm2[j];
    if (tail <= tailLimit) {
      r = k;
      break;
    }
    let pivot = k;
    for (let j = k + 1; j < n; j++) if (colNorm2[j] > colNorm2[pivot]) pivot = j;
    if (pivot !== k) {
      const ok = k * m;
      const op = pivot * m;
      for (let i = 0; i < m; i++) {
        const t = a[ok + i];
        a[ok + i] = a[op + i];
        a[op + i] = t;
      }
      const t = colNorm2[k];
      colNorm2[k] = colNorm2[pivot];
      colNorm2[pivot] = t;
    }
    // Householder reflector of a[k.., k]; the reduced column keeps its R entry on top.
    const ok = k * m;
    let norm2 = 0;
    for (let i = k; i < m; i++) norm2 += a[ok + i] * a[ok + i];
    const alpha = a[ok + k] > 0 ? -Math.sqrt(norm2) : Math.sqrt(norm2);
    a[ok + k] -= alpha;
    let vv = 0;
    for (let i = k; i < m; i++) vv += a[ok + i] * a[ok + i];
    for (let j = k + 1; j < n; j++) {
      const oj = j * m;
      let dot = 0;
      for (let i = k; i < m; i++) dot += a[ok + i] * a[oj + i];
      const f = (2 * dot) / vv;
      a[oj + k] -= f * a[ok + k];
      let sum = 0;
      for (let i = k + 1; i < m; i++) {
        const v = a[oj + i] - f * a[ok + i];
        a[oj + i] = v;
        sum += v * v;
      }
      colNorm2[j] = sum;
    }
    a[ok + k] = alpha;
  }
  if (r === 0) return { rank: 0, cut: cutUpper };

  // Lower bound of s[r]: 1 / ||inv(R11)||F, with R11 = a[0..r, 0..r] upper triangular.
  const x = new Float64Array(r);
  let inverse2 = 0;
  for (let j = 0; j < r; j++) {
    x[j] = 1 / a[j + j * m];
    inverse2 += x[j] * x[j];
    for (let i = j - 1; i >= 0; i--) {
      let sum = 0;
      for (let l = i + 1; l <= j; l++) sum += a[i + l * m] * x[l];
      x[i] = -sum / a[i + i * m];
      inverse2 += x[i] * x[i];
    }
  }
  if (!(1 / Math.sqrt(inverse2) > QRCP_MARGIN * cutUpper)) return null;
  return { rank: r, cut: cutUpper };
}

/** Rank and cutoff of a matrix of finite entries: the QR decision when certain, else the SVD. */
function rankAndCutoff(M: number[][]): { rank: i32; cut: f64 } {
  return qrcpRankOf(M) ?? svdRankOf(M);
}

/**
 * Numerical rank of a matrix.
 *
 * @param AInput - Matrix (m x n)
 * @param tol - Explicit absolute tolerance on the pivots of a Gaussian elimination. Without
 *   it, the rank is the number of singular values above `max(S) * max(m, n) * eps`, as NumPy
 *   `matrix_rank` counts. A matrix with a NaN or infinite entry has no singular values, so
 *   it is eliminated after a power-of-2 scale into [2^-20, 2^400] with the tolerance 1e-10.
 * @returns Numerical rank
 */
export function rank(AInput: NativeMatrixInput<number[][]>, tol?: f64): i32 {
  const A: number[][] = nativeMatrixRows(AInput);
  const m = A.length;
  if (m === 0) return 0;
  const n = A[0].length;
  if (n === 0) return 0;
  if (tol === undefined && entryRange(A).finite) {
    return rankAndCutoff(scaledCopyForAbsoluteCutoff(A)).rank;
  }

  // Use Gaussian elimination to count pivots
  const M = tol === undefined ? scaledCopyForAbsoluteCutoff(A) : A.map((row) => row.slice());
  tol ??= 1e-10;
  let r = 0;

  for (let col = 0; col < n && r < m; col++) {
    let maxRow = r;
    let maxVal = Math.abs(M[r][col]);
    for (let row = r + 1; row < m; row++) {
      if (Math.abs(M[row][col]) > maxVal) {
        maxVal = Math.abs(M[row][col]);
        maxRow = row;
      }
    }
    if (maxVal < tol) continue;
    if (maxRow !== r) [M[r], M[maxRow]] = [M[maxRow], M[r]];

    for (let row = r + 1; row < m; row++) {
      const factor = M[row][col] / M[r][col];
      for (let j = col; j < n; j++) M[row][j] -= factor * M[r][j];
    }
    r++;
  }

  return r;
}

/**
 * Reduced row echelon form of `M`, in place. A column is a pivot column when its largest
 * entry below the current row satisfies `accept`, and at most `limit` columns are. An
 * entry of a pivot column is eliminated only when its absolute value is above `elimTol`.
 * Returns the pivot columns.
 */
function rrefPivots(
  M: number[][],
  accept: (maxVal: f64) => boolean,
  limit: i32,
  elimTol: f64
): i32[] {
  const m = M.length;
  const n = M[0].length;
  const pivotCols: i32[] = [];
  let r = 0;

  for (let col = 0; col < n && r < m; col++) {
    let maxRow = r;
    let maxVal = Math.abs(M[r][col]);
    for (let row = r + 1; row < m; row++) {
      if (Math.abs(M[row][col]) > maxVal) {
        maxVal = Math.abs(M[row][col]);
        maxRow = row;
      }
    }
    if (pivotCols.length >= limit || !accept(maxVal)) continue;
    if (maxRow !== r) [M[r], M[maxRow]] = [M[maxRow], M[r]];

    const pivot = M[r][col];
    for (let j = 0; j < n; j++) M[r][j] /= pivot;

    for (let row = 0; row < m; row++) {
      if (row !== r && Math.abs(M[row][col]) > elimTol) {
        const factor = M[row][col];
        for (let j = 0; j < n; j++) M[row][j] -= factor * M[r][j];
      }
    }

    pivotCols.push(col);
    r++;
  }

  return pivotCols;
}

/**
 * Null space basis of a matrix.
 *
 * For a matrix of finite entries, the number of basis vectors is `n - rank(A)`, with the
 * rank of {@link rank}: the elimination takes at most that many pivots, and a pivot must
 * be above the singular-value cutoff of the matrix. A matrix with a NaN or infinite entry
 * is eliminated with the absolute pivot tolerance 1e-10.
 *
 * @param AInput - Matrix (m x n)
 * @returns Array of basis vectors spanning the null space
 */
export function nullspace(AInput: NativeMatrixInput<number[][]>): number[][] {
  const A: number[][] = nativeMatrixRows(AInput);
  const m = A.length;
  if (m === 0) return [];
  const n = A[0].length;

  const scaled = scaledCopyForAbsoluteCutoff(A);
  let M = scaled.map((row) => row.slice());
  let pivotCols: i32[];
  if (n > 0 && entryRange(A).finite) {
    const { rank: r, cut } = rankAndCutoff(scaled);
    pivotCols = rrefPivots(M, (v) => v > cut, r, 0);
    if (pivotCols.length < r) {
      // Rounding left a pivot below the cutoff: take the largest nonzero pivots instead.
      M = scaled.map((row) => row.slice());
      pivotCols = rrefPivots(M, (v) => v > 0, r, 0);
    }
  } else {
    pivotCols = rrefPivots(M, (v) => !(v < 1e-10), n, 1e-15);
  }

  // Free variables
  const freeCols = [];
  for (let j = 0; j < n; j++) {
    if (!pivotCols.includes(j)) freeCols.push(j);
  }

  const basis: number[][] = [];
  for (const fc of freeCols) {
    const v = new Array(n).fill(0);
    v[fc] = 1;
    for (let i = 0; i < pivotCols.length; i++) {
      v[pivotCols[i]] = -M[i][fc];
    }
    basis.push(v);
  }

  return basis;
}

/**
 * Partial fraction decomposition residues for P(x)/Q(x).
 * Assumes Q has distinct real roots. Returns residues at roots.
 *
 * @param numerator - Numerator polynomial coefficients [a0, a1, ..., an] for a0 + a1*x + ...
 * @param denominator - Denominator polynomial coefficients
 * @returns `{ residues: number[], poles: number[] }`
 */
export function residue(
  numerator: ScientificVector,
  denominator: ScientificVector
): { residues: number[]; poles: number[] } {
  const p = vectorCoordinates('residue', numerator);
  const q = vectorCoordinates('residue', denominator);
  // Find roots of q using companion matrix eigenvalues (simple for small degree)
  // For simplicity, use Durand-Kerner for roots
  const poles = polyRoots(q);

  function evalPoly(coeffs: number[], x: f64): f64 {
    let s = 0;
    for (let i = coeffs.length - 1; i >= 0; i--) {
      s = s * x + coeffs[i];
    }
    return s;
  }

  function evalPolyDeriv(coeffs: number[], x: f64): f64 {
    let s = 0;
    for (let i = coeffs.length - 1; i >= 1; i--) {
      s = s * x + i * coeffs[i];
    }
    return s;
  }

  const residues = poles.map((pole) => evalPoly(p, pole) / evalPolyDeriv(q, pole));

  return { residues, poles };
}

/** Find real roots of a polynomial using Durand-Kerner method */
function polyRoots(coeffs: number[]): number[] {
  const n = coeffs.length - 1;
  if (n <= 0) return [];

  // Normalize
  const lc = coeffs[n];
  const c = coeffs.map((v) => v / lc);

  // Initial guesses on unit circle
  const roots: { re: f64; im: f64 }[] = [];
  const quotient = { re: 0, im: 0 };
  for (let i = 0; i < n; i++) {
    const angle = (2 * Math.PI * i) / n + 0.4;
    roots.push({ re: 0.4 * Math.cos(angle), im: 0.4 * Math.sin(angle) });
  }

  for (let iter = 0; iter < 100; iter++) {
    for (let i = 0; i < n; i++) {
      // Evaluate polynomial at roots[i]
      let pRe = c[n],
        pIm = 0;
      for (let j = n - 1; j >= 0; j--) {
        const newRe = pRe * roots[i].re - pIm * roots[i].im + c[j];
        const newIm = pRe * roots[i].im + pIm * roots[i].re;
        pRe = newRe;
        pIm = newIm;
      }

      // Product of (roots[i] - roots[j])
      let dRe = 1,
        dIm = 0;
      for (let j = 0; j < n; j++) {
        if (i === j) continue;
        const diffRe = roots[i].re - roots[j].re;
        const diffIm = roots[i].im - roots[j].im;
        const newDRe = dRe * diffRe - dIm * diffIm;
        const newDIm = dRe * diffIm + dIm * diffRe;
        dRe = newDRe;
        dIm = newDIm;
      }

      // roots[i] -= p(roots[i]) / prod (the core division: |prod|² is not formed, so it
      // cannot overflow or underflow).
      if (dRe * dRe + dIm * dIm > 1e-30) {
        complexDivideParts(pRe, pIm, dRe, dIm, quotient);
        roots[i].re -= quotient.re;
        roots[i].im -= quotient.im;
      }
    }
  }

  // Return only real roots
  return roots.filter((r) => Math.abs(r.im) < 1e-8).map((r) => r.re);
}

/**
 * Chebyshev polynomial approximation of a function on [a, b].
 *
 * @param f - Function to approximate
 * @param a - Lower bound
 * @param b - Upper bound
 * @param n - Number of terms (default 10)
 * @returns Evaluation function
 */
export function chebyshevApprox(f: (x: f64) => f64, a: f64, b: f64, n: i32 = 10): (x: f64) => f64 {
  // Chebyshev nodes on [-1, 1]
  const nodes: number[] = [];
  const fVals: number[] = [];
  for (let k = 0; k < n; k++) {
    const tk = Math.cos((Math.PI * (k + 0.5)) / n);
    nodes.push(tk);
    fVals.push(f(((b - a) * tk + (a + b)) / 2));
  }

  // Chebyshev coefficients
  const coeffs: number[] = [];
  for (let j = 0; j < n; j++) {
    let c = 0;
    for (let k = 0; k < n; k++) {
      c += fVals[k] * Math.cos((Math.PI * j * (k + 0.5)) / n);
    }
    coeffs.push((2 / n) * c);
  }
  coeffs[0] /= 2;

  return (x: f64): f64 => {
    const t = (2 * x - a - b) / (b - a);
    // Clenshaw recurrence
    let b1 = 0,
      b2 = 0;
    for (let j = n - 1; j >= 1; j--) {
      const tmp = 2 * t * b1 - b2 + coeffs[j];
      b2 = b1;
      b1 = tmp;
    }
    return t * b1 - b2 + coeffs[0];
  };
}

/**
 * Pade approximant [m/n] from Taylor coefficients.
 *
 * @param coeffs - Taylor series coefficients [c0, c1, c2, ...]
 * @param m - Numerator degree
 * @param n - Denominator degree
 * @returns `{ num: number[], den: number[] }` polynomial coefficients
 */
export function padeApproximant(
  coeffs: ScientificVector,
  m: i32,
  n: i32
): { num: number[]; den: number[] } {
  // Need at least m + n + 1 coefficients
  const c = [...vectorCoordinates('padeApproximant', coeffs)];
  while (c.length < m + n + 1) c.push(0);

  // Solve for denominator coefficients b[1..n]
  // Sum_{j=1}^{n} b[j] * c[m+i-j] = -c[m+i] for i = 1..n
  if (n > 0) {
    const A: number[][] = [];
    const rhs: number[] = [];
    for (let i = 1; i <= n; i++) {
      const row: number[] = [];
      for (let j = 1; j <= n; j++) {
        const idx = m + i - j;
        row.push(idx >= 0 && idx < c.length ? c[idx] : 0);
      }
      A.push(row);
      rhs.push(-c[m + i]);
    }

    let b: number[];
    try {
      b = linsolve(A, rhs);
    } catch {
      b = new Array(n).fill(0);
    }

    const den = [1, ...b];

    // Compute numerator: a[i] = c[i] + Sum_{j=1}^{min(i,n)} b[j] * c[i-j]
    const num: number[] = [];
    for (let i = 0; i <= m; i++) {
      let s = c[i];
      for (let j = 1; j <= Math.min(i, n); j++) {
        s += b[j - 1] * (i - j >= 0 ? c[i - j] : 0);
      }
      num.push(s);
    }

    return { num, den };
  }

  return { num: c.slice(0, m + 1), den: [1] };
}

type ProgramSolution<V extends ScientificVector> = V extends VectorMatrix ? OutputMatrix : number[];

/** A positional solution has one coordinate per entry in the objective vector. */
function programSolution<V extends ScientificVector>(
  objective: V,
  x: number[]
): ProgramSolution<V> {
  return (matrixVector(objective) ? vectorResult(objective, x) : x) as ProgramSolution<V>;
}

/**
 * Quadratic programming: minimize 0.5 * x^T H x + f^T x subject to A x <= b.
 * Uses projected gradient descent.
 *
 * @param HInput - Hessian matrix (n x n, positive definite)
 * @param objective - Linear term (length n)
 * @param AInput - Inequality constraint matrix (m x n)
 * @param rhs - Inequality constraint bounds (length m)
 * @returns Solution vector x, preserving the objective vector representation
 */
export const quadprog = /* @__PURE__ */ mathTyped('quadprog', {
  'any, any, any, any': quadprogValue,
}) as typeof quadprogValue;

function quadprogValue<V extends ScientificVector>(
  HInput: NativeMatrixInput<number[][]>,
  objective: V,
  AInput: NativeMatrixInput<number[][]>,
  rhs: ScientificVector
): ProgramSolution<V> {
  const f = vectorCoordinates('quadprog', objective);
  const b = vectorCoordinates('quadprog', rhs);
  const A: number[][] = nativeMatrixRows(AInput);
  const H: number[][] = nativeMatrixRows(HInput);
  const n = f.length;
  const mConstraints = A.length;
  let x = new Array(n).fill(0);
  const lr = 0.01;

  for (let iter = 0; iter < 2000; iter++) {
    // Gradient: Hx + f
    const grad = new Array(n).fill(0);
    for (let i = 0; i < n; i++) {
      grad[i] = f[i];
      for (let j = 0; j < n; j++) grad[i] += H[i][j] * x[j];
    }

    // Gradient step
    const xNew = x.map((xi, i) => xi - lr * grad[i]);

    // Project onto feasible region (simple clipping for each constraint)
    for (let c = 0; c < mConstraints; c++) {
      let ax = 0;
      for (let j = 0; j < n; j++) ax += A[c][j] * xNew[j];
      if (ax > b[c]) {
        // Project
        let aNorm = 0;
        for (let j = 0; j < n; j++) aNorm += A[c][j] * A[c][j];
        if (aNorm > 1e-15) {
          const scale = (ax - b[c]) / aNorm;
          for (let j = 0; j < n; j++) xNew[j] -= scale * A[c][j];
        }
      }
    }

    let maxDiff = 0;
    for (let i = 0; i < n; i++) maxDiff = Math.max(maxDiff, Math.abs(xNew[i] - x[i]));
    x = xNew;
    if (maxDiff < 1e-10) break;
  }

  return programSolution(objective, x);
}

/**
 * Options form of {@link linprog}: minimize c^T x subject to A_ub x <= b_ub,
 * A_eq x = b_eq, and per-variable bounds.
 */
export interface LinprogOptions {
  A_ub?: NativeMatrixInput<number[][]>;
  b_ub?: ScientificVector;
  A_eq?: NativeMatrixInput<number[][]>;
  b_eq?: ScientificVector;
  /** Per-variable [lower, upper] bounds; null = unbounded. Default: [0, null] for every variable. */
  bounds?: NativeMatrixInput<readonly (readonly [number | null, number | null])[]>;
}

/** Result of the options form of {@link linprog}. */
export interface LinprogResult {
  x: number[];
  fun: number;
  success: boolean;
  status: 'optimal' | 'infeasible' | 'unbounded';
}

/**
 * Linear programming: minimize c^T x subject to Ax <= b, x >= 0.
 * Simple simplex method implementation (legacy one-phase path).
 *
 * @param c - Objective coefficients (length n)
 * @param A - Constraint matrix (m x n)
 * @param b - Constraint bounds (length m, non-negative)
 * @returns Solution vector x, or null if infeasible
 */
function linprogOnePhaseLegacy(c: number[], A: number[][], b: number[]): number[] | null {
  const m = A.length;
  const n = c.length;

  // Add slack variables: [A | I] x' = b
  const tableau: number[][] = [];
  for (let i = 0; i < m; i++) {
    const row = [...A[i]];
    for (let j = 0; j < m; j++) row.push(i === j ? 1 : 0);
    row.push(b[i]);
    tableau.push(row);
  }

  // Objective row: [-c | 0 | 0] for minimization
  // In simplex, z = c^T x, row is: -c_1, ..., -c_n, 0, ..., 0, 0
  // We look for the most negative entry to enter basis (maximization of z)
  // For minimization of c^T x, we negate: max -c^T x, so row is: c_1, ..., c_n, 0, ..., 0
  const objRow = [...c];
  for (let j = 0; j < m; j++) objRow.push(0);
  objRow.push(0);
  tableau.push(objRow);

  const totalVars = n + m;

  // Simplex iterations
  for (let iter = 0; iter < 1000; iter++) {
    // Find entering variable (most negative in objective row)
    let pivotCol = -1;
    let minVal = -1e-10;
    for (let j = 0; j < totalVars; j++) {
      if (tableau[m][j] < minVal) {
        minVal = tableau[m][j];
        pivotCol = j;
      }
    }
    if (pivotCol === -1) break; // optimal

    // Find leaving variable (minimum ratio test)
    let pivotRow = -1;
    let minRatio = Infinity;
    for (let i = 0; i < m; i++) {
      if (tableau[i][pivotCol] > 1e-10) {
        const ratio = tableau[i][totalVars] / tableau[i][pivotCol];
        if (ratio < minRatio) {
          minRatio = ratio;
          pivotRow = i;
        }
      }
    }
    if (pivotRow === -1) return null; // unbounded

    // Pivot
    const pivotVal = tableau[pivotRow][pivotCol];
    for (let j = 0; j <= totalVars; j++) tableau[pivotRow][j] /= pivotVal;

    for (let i = 0; i <= m; i++) {
      if (i === pivotRow) continue;
      const factor = tableau[i][pivotCol];
      for (let j = 0; j <= totalVars; j++) {
        tableau[i][j] -= factor * tableau[pivotRow][j];
      }
    }
  }

  // Extract solution: each constraint row provides exactly one basic variable.
  const x = new Array(n).fill(0);
  const usedRows = new Array(m).fill(false);
  for (let j = 0; j < n; j++) {
    let basicRow = -1;
    let isBasic = true;
    for (let i = 0; i <= m; i++) {
      if (Math.abs(tableau[i][j] - 1) < 1e-10) {
        if (basicRow !== -1) {
          isBasic = false;
          break;
        }
        basicRow = i;
      } else if (Math.abs(tableau[i][j]) > 1e-10) {
        isBasic = false;
        break;
      }
    }
    // basic only if its unit column sits in a constraint row not already claimed
    if (isBasic && basicRow !== -1 && basicRow < m && !usedRows[basicRow]) {
      x[j] = tableau[basicRow][totalVars];
      usedRows[basicRow] = true;
    }
  }

  return x;
}

const LINPROG_TOL = 1e-9;

/** How an original variable j maps onto the working (>=0) columns of the two-phase tableau. */
type LinprogVarExpansion =
  { kind: 'shift'; col: number; shift: number } | { kind: 'split'; colPos: number; colNeg: number };

interface LinprogRawResult {
  xWork: number[];
  status: 'optimal' | 'infeasible' | 'unbounded';
}

/**
 * Core two-phase primal simplex over an equality-form system `Aeq x = beq`
 * (x >= 0). `hasSlack[i]`/`slackCol[i]` identify rows that already carry a
 * natural +1 slack column (built by the caller for `<=` rows); all other
 * rows get an artificial variable for Phase 1.
 */
function linprogSolveTwoPhase(
  costWork: number[],
  Aeq: number[][],
  beq: number[],
  hasSlack: boolean[],
  slackCol: number[]
): LinprogRawResult {
  const m = Aeq.length;
  const nw = costWork.length;

  if (m === 0) {
    for (let j = 0; j < nw; j++) {
      if (costWork[j] < -LINPROG_TOL) return { xWork: [], status: 'unbounded' };
    }
    return { xWork: new Array(nw).fill(0), status: 'optimal' };
  }

  // Copy rows, flipping sign where the RHS is negative (so every row has b >= 0).
  const rows: number[][] = [];
  const rhs: number[] = [];
  const flipped: boolean[] = [];
  for (let i = 0; i < m; i++) {
    let row = [...Aeq[i]];
    let b = beq[i];
    let f = false;
    if (b < 0) {
      row = row.map((v) => -v);
      b = -b;
      f = true;
    }
    rows.push(row);
    rhs.push(b);
    flipped.push(f);
  }

  // Assign an initial basis: the row's natural slack if it's already +1, else a fresh artificial.
  const basis: number[] = new Array(m).fill(-1);
  const artificialCols: number[] = [];
  let nextCol = nw;
  for (let i = 0; i < m; i++) {
    if (hasSlack[i] && !flipped[i]) {
      basis[i] = slackCol[i];
    } else {
      const col = nextCol++;
      artificialCols.push(col);
      basis[i] = col;
    }
  }
  const totalCols = nextCol;
  const isArtificial = new Array(totalCols).fill(false);
  for (const col of artificialCols) isArtificial[col] = true;

  const width = totalCols + 1; // + RHS column
  const tableau: number[][] = [];
  for (let i = 0; i < m; i++) {
    const row = new Array(width).fill(0);
    for (let j = 0; j < nw; j++) row[j] = rows[i][j];
    if (isArtificial[basis[i]]) row[basis[i]] = 1;
    row[totalCols] = rhs[i];
    tableau.push(row);
  }

  const pivot = (pr: number, pc: number, objRow: number[]): void => {
    const pivotVal = tableau[pr][pc];
    for (let j = 0; j < width; j++) tableau[pr][j] /= pivotVal;
    for (let i = 0; i < tableau.length; i++) {
      if (i === pr) continue;
      const factor = tableau[i][pc];
      if (factor === 0) continue;
      for (let j = 0; j < width; j++) tableau[i][j] -= factor * tableau[pr][j];
    }
    const factor = objRow[pc];
    if (factor !== 0) {
      for (let j = 0; j < width; j++) objRow[j] -= factor * tableau[pr][j];
    }
  };

  const buildObjRow = (costFull: number[]): number[] => {
    const row = new Array(width).fill(0);
    for (let j = 0; j < totalCols; j++) row[j] = costFull[j];
    for (let i = 0; i < tableau.length; i++) {
      const cb = costFull[basis[i]];
      if (cb === 0) continue;
      for (let j = 0; j < width; j++) row[j] -= cb * tableau[i][j];
    }
    return row;
  };

  const runSimplex = (
    objRow: number[],
    excluded: boolean[],
    maxIter = 2000
  ): 'optimal' | 'unbounded' => {
    for (let iter = 0; iter < maxIter; iter++) {
      let pivotCol = -1;
      let minVal = -LINPROG_TOL;
      for (let j = 0; j < totalCols; j++) {
        if (excluded[j]) continue;
        if (objRow[j] < minVal) {
          minVal = objRow[j];
          pivotCol = j;
        }
      }
      if (pivotCol === -1) return 'optimal';

      let pivotRow = -1;
      let minRatio = Infinity;
      for (let i = 0; i < tableau.length; i++) {
        if (tableau[i][pivotCol] > LINPROG_TOL) {
          const ratio = tableau[i][totalCols] / tableau[i][pivotCol];
          if (ratio < minRatio - 1e-12) {
            minRatio = ratio;
            pivotRow = i;
          }
        }
      }
      if (pivotRow === -1) return 'unbounded';

      basis[pivotRow] = pivotCol;
      pivot(pivotRow, pivotCol, objRow);
    }
    return 'optimal';
  };

  // Phase 1: drive the artificial variables to zero.
  const noExclusions = new Array(totalCols).fill(false);
  const cost1 = new Array(totalCols).fill(0);
  for (const col of artificialCols) cost1[col] = 1;
  const objRow1 = buildObjRow(cost1);
  const phase1Status = runSimplex(objRow1, noExclusions);
  if (phase1Status === 'unbounded') return { xWork: [], status: 'infeasible' };

  let phase1Obj = 0;
  for (let i = 0; i < tableau.length; i++) phase1Obj += cost1[basis[i]] * tableau[i][totalCols];
  if (phase1Obj > 1e-7) return { xWork: [], status: 'infeasible' };

  // Pivot out any artificial that is still (degenerately) basic at zero; drop redundant rows.
  let i = 0;
  while (i < tableau.length) {
    if (!isArtificial[basis[i]]) {
      i++;
      continue;
    }
    let pc = -1;
    for (let j = 0; j < nw; j++) {
      if (Math.abs(tableau[i][j]) > 1e-8) {
        pc = j;
        break;
      }
    }
    if (pc === -1) {
      tableau.splice(i, 1);
      basis.splice(i, 1);
      continue; // row was redundant (0 = 0); don't advance, next row shifted into place
    }
    basis[i] = pc;
    pivot(i, pc, new Array(width).fill(0)); // scratch objRow — rebuilt fresh for phase 2
    i++;
  }

  // Phase 2: optimize the real objective, locking artificial columns out.
  const costFull2 = new Array(totalCols).fill(0);
  for (let j = 0; j < nw; j++) costFull2[j] = costWork[j];
  const objRow2 = buildObjRow(costFull2);
  const excludeArtificial = isArtificial.slice();
  const phase2Status = runSimplex(objRow2, excludeArtificial);
  if (phase2Status === 'unbounded') return { xWork: [], status: 'unbounded' };

  const xWork = new Array(nw).fill(0);
  for (let r = 0; r < tableau.length; r++) {
    if (basis[r] < nw) xWork[basis[r]] = Math.max(0, tableau[r][totalCols]);
  }
  return { xWork, status: 'optimal' };
}

/**
 * Options-form linear programming: minimize c^T x subject to `A_ub x <= b_ub`,
 * `A_eq x = b_eq`, and per-variable bounds (default `[0, null]` = x >= 0).
 * Uses a two-phase simplex (artificial variables in Phase 1) so it can start
 * from equality constraints and negative-RHS/`>=`-style rows directly.
 */
function linprogTwoPhase(c: number[], opts: LinprogOptions): LinprogResult {
  const n = c.length;
  const boundsResolved: [number | null, number | null][] = [];
  const bounds = matrixVector(opts.bounds) ? matrixRows('linprog', opts.bounds) : opts.bounds;
  for (let j = 0; j < n; j++) {
    const [low, high] = bounds?.[j] ?? [0, null];
    if ((low !== null && typeof low !== 'number') || (high !== null && typeof high !== 'number')) {
      throw new TypeError('linprog: bounds must be pairs of numbers or null');
    }
    boundsResolved.push([low, high]);
  }

  // Pass 1: assign working columns for each original variable (shift for a
  // finite lower bound, split into (+)/(-) parts for a free/-Infinity lower bound).
  let col = 0;
  const expansions: LinprogVarExpansion[] = [];
  for (let j = 0; j < n; j++) {
    const low = boundsResolved[j][0];
    if (low === null) {
      const colPos = col++;
      const colNeg = col++;
      expansions.push({ kind: 'split', colPos, colNeg });
    } else {
      const c0 = col++;
      expansions.push({ kind: 'shift', col: c0, shift: low });
    }
  }
  const nx = col;

  const expandRow = (row: number[]): number[] => {
    const out = new Array(nx).fill(0);
    for (let j = 0; j < n; j++) {
      const coeff = row[j] ?? 0;
      if (coeff === 0) continue;
      const e = expansions[j];
      if (e.kind === 'shift') out[e.col] += coeff;
      else {
        out[e.colPos] += coeff;
        out[e.colNeg] -= coeff;
      }
    }
    return out;
  };
  const shiftedRhs = (row: number[], rhsVal: number): number => {
    let r = rhsVal;
    for (let j = 0; j < n; j++) {
      const e = expansions[j];
      if (e.kind === 'shift' && e.shift !== 0) r -= (row[j] ?? 0) * e.shift;
    }
    return r;
  };

  let constant = 0;
  const cWork = new Array(nx).fill(0);
  for (let j = 0; j < n; j++) {
    const e = expansions[j];
    if (e.kind === 'shift') {
      cWork[e.col] = c[j];
      constant += c[j] * e.shift;
    } else {
      cWork[e.colPos] = c[j];
      cWork[e.colNeg] = -c[j];
    }
  }

  // `<=` rows: caller-provided A_ub/b_ub, plus one extra row per finite upper bound.
  const ubRows: number[][] = [];
  const ubRhs: number[] = [];
  const A_ub = nativeMatrixRows(opts.A_ub ?? []);
  const b_ub = vectorCoordinates('linprog', opts.b_ub ?? []);
  for (let i = 0; i < A_ub.length; i++) {
    ubRows.push(expandRow(A_ub[i]));
    ubRhs.push(shiftedRhs(A_ub[i], b_ub[i]));
  }
  for (let j = 0; j < n; j++) {
    const high = boundsResolved[j][1];
    if (high === null) continue;
    const e = expansions[j];
    const row = new Array(nx).fill(0);
    let rhsVal: number;
    if (e.kind === 'shift') {
      row[e.col] = 1;
      rhsVal = high - e.shift;
    } else {
      row[e.colPos] = 1;
      row[e.colNeg] = -1;
      rhsVal = high;
    }
    ubRows.push(row);
    ubRhs.push(rhsVal);
  }

  const A_eq = nativeMatrixRows(opts.A_eq ?? []);
  const b_eq = vectorCoordinates('linprog', opts.b_eq ?? []);
  const eqRows: number[][] = [];
  const eqRhs: number[] = [];
  for (let i = 0; i < A_eq.length; i++) {
    eqRows.push(expandRow(A_eq[i]));
    eqRhs.push(shiftedRhs(A_eq[i], b_eq[i]));
  }

  const mUb = ubRows.length;
  const mEq = eqRows.length;
  const nw = nx + mUb;

  const Aeq: number[][] = [];
  const beq: number[] = [];
  const hasSlack: boolean[] = [];
  const slackCol: number[] = [];
  for (let i = 0; i < mUb; i++) {
    const row = new Array(nw).fill(0);
    for (let j = 0; j < nx; j++) row[j] = ubRows[i][j];
    row[nx + i] = 1;
    Aeq.push(row);
    beq.push(ubRhs[i]);
    hasSlack.push(true);
    slackCol.push(nx + i);
  }
  for (let i = 0; i < mEq; i++) {
    const row = new Array(nw).fill(0);
    for (let j = 0; j < nx; j++) row[j] = eqRows[i][j];
    Aeq.push(row);
    beq.push(eqRhs[i]);
    hasSlack.push(false);
    slackCol.push(-1);
  }

  const costWorkFull = new Array(nw).fill(0);
  for (let j = 0; j < nx; j++) costWorkFull[j] = cWork[j];

  const raw = linprogSolveTwoPhase(costWorkFull, Aeq, beq, hasSlack, slackCol);
  if (raw.status !== 'optimal') {
    return { x: new Array(n).fill(NaN), fun: NaN, success: false, status: raw.status };
  }

  const x = new Array(n).fill(0);
  for (let j = 0; j < n; j++) {
    const e = expansions[j];
    x[j] =
      e.kind === 'shift' ? raw.xWork[e.col] + e.shift : raw.xWork[e.colPos] - raw.xWork[e.colNeg];
  }
  let fun = constant;
  for (let j = 0; j < nx; j++) fun += cWork[j] * raw.xWork[j];

  return { x, fun, success: true, status: 'optimal' };
}

/**
 * Linear programming: minimize c^T x.
 *
 * Two overloads:
 * - Legacy positional form `linprog(c, A_ub, b_ub)` — subject to `A_ub x <= b_ub`,
 *   `x >= 0`; returns the solution vector `x` (or `null` if unbounded).
 * - Options form `linprog(c, { A_ub, b_ub, A_eq, b_eq, bounds })` — a two-phase
 *   simplex supporting equality constraints, variable bounds, and negative-RHS
 *   rows; returns `{ x, fun, success, status }`.
 */
export const linprog = /* @__PURE__ */ mathTyped('linprog', {
  'any, any, any': linprogPositional,
  'any, Object': linprogOptions,
}) as typeof linprogPositional & typeof linprogOptions;

function linprogPositional<V extends ScientificVector>(
  objective: V,
  constraints: NativeMatrixInput<number[][]>,
  rhs: ScientificVector
): ProgramSolution<V> | null {
  const x = linprogOnePhaseLegacy(
    vectorCoordinates('linprog', objective),
    nativeMatrixRows(constraints),
    vectorCoordinates('linprog', rhs)
  );
  return x === null ? null : programSolution(objective, x);
}

function linprogOptions(objective: ScientificVector, opts: LinprogOptions): LinprogResult {
  return linprogTwoPhase(vectorCoordinates('linprog', objective), opts);
}

/**
 * Simple 1D PDE solver using finite differences (heat equation).
 *
 * Solves `u_t = α u_xx` on `[0, L]` with the forward-time central-space (explicit Euler)
 * scheme. That scheme is stable if and only if the mesh Fourier number
 * `r = α Δt / Δx²` lies in `[0, 0.5]`. There is no second spatial dimension and no
 * other time scheme on this entry point, so the 2-D sum-of-`r` bound and implicit
 * (Crank–Nicolson / BDF) limits do not apply — use {@link solveParabolicPDE} for an
 * implicit method of lines.
 *
 * `{ allowUnstable: true }` is an explicit opt-out for callers who want the legacy
 * integrator anyway (a demonstration of the instability, not a solution of the PDE).
 * It does not bypass non-finite `r` or a malformed boundary object. The default
 * throws `RangeError` so a CFL violation cannot come back as a finite wrong field.
 *
 * @param pde - `{ alpha: diffusion coefficient }` (`α`; negative `α` makes `r < 0`, which is unstable)
 * @param domain - `{ L: domain length, nx: spatial points, nt: time steps, T: final time }`
 * @param bc - `{ left, right }` finite Dirichlet values and `initial(x)`
 * @param options - `{ allowUnstable?: boolean }` — default false
 * @returns `{ x: number[], u: number[] }` solution at final time
 */
export function solvePDE(
  pde: { alpha: f64 },
  domain: { L: f64; nx: i32; nt: i32; T: f64 },
  bc: { left: f64; right: f64; initial: (x: f64) => f64 },
  options?: { allowUnstable?: boolean }
): { x: number[]; u: number[] } {
  if (
    typeof bc?.initial !== 'function' ||
    !Number.isFinite(bc.left) ||
    !Number.isFinite(bc.right)
  ) {
    throw new TypeError(
      'solvePDE: bc must be { left: number, right: number, initial: (x: number) => number } with finite left and right'
    );
  }

  const { alpha } = pde;
  const { L, nx, nt, T } = domain;
  const dx = L / (nx - 1);
  const dt = T / nt;
  const r = (alpha * dt) / (dx * dx);

  if (!Number.isFinite(r)) {
    throw new RangeError(
      `solvePDE: explicit Euler CFL number r=${String(r)} is not finite (check alpha, L, nx, nt, T); stable band is [0, 0.5]`
    );
  }
  if ((r < 0 || r > 0.5) && !options?.allowUnstable) {
    throw new RangeError(
      `solvePDE: explicit Euler heat step violates CFL stability (r=${r} outside [0, 0.5]); use smaller Δt, coarser nx, or pass { allowUnstable: true }`
    );
  }

  const x: number[] = [];
  let u: number[] = [];

  for (let i = 0; i < nx; i++) {
    x[i] = i * dx;
    u[i] = bc.initial(x[i]);
  }

  // Explicit forward Euler
  for (let step = 0; step < nt; step++) {
    const uNew = u.slice();
    uNew[0] = bc.left;
    uNew[nx - 1] = bc.right;
    for (let i = 1; i < nx - 1; i++) {
      uNew[i] = u[i] + r * (u[i + 1] - 2 * u[i] + u[i - 1]);
    }
    u = uNew;
  }

  return { x, u };
}
