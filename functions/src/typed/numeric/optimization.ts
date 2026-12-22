import { createSeededRng, isDeterministic, mathTyped } from '@danielsimonjr/mathts-core';
import { NumericError } from '@danielsimonjr/mathts-core/internal';
import { computePool } from '@danielsimonjr/mathts-parallel';
import {
  nativeMatrixRows,
  type NativeMatrixInput,
} from '../../matrix-functions/acceleration/native-matrix-rows.js';
import {
  type ScientificVector,
  type VectorMatrix,
  vectorCoordinates,
} from '@danielsimonjr/mathts-matrix/internal';
import {
  matrixResult,
  matrixVector,
  vectorResult,
  type OutputMatrix,
} from '../../shared/vector-transform.js';
import {
  optimizerBounds,
  optimizerPoint,
  type OptimizerBounds,
  type OptimizerPoint,
} from '../../numeric/optimizers/inputs.js';
import { nelderMead } from '../../numeric/optimizers/local-optimizers.js';
import { minimizeResult, type MinimizeMethod } from '../../numeric/optimize/minimize-dispatch.js';
import type { HessianUpdateStrategy } from '../../numeric/optimize/hessian-updates.js';
import { OptimizeResult, type SciPyConstraint } from '../../numeric/optimize/results.js';
import { assertKnownOptions, type BoxBoundsInput } from '../../numeric/optimize/validation.js';
import { solvePivoted } from '../../numeric/matrix-numerics/solve-pivoted.js';
import { validateClosureSource } from '../integration.js';
type f64 = number;
type i32 = number;

// =============================================================================
// Optimization
// =============================================================================

/**
 * Options for optimization algorithms ({@link minimize} and {@link maximize}).
 */
export interface MinimizeOptions {
  /** Absolute tolerance (default 1e-8) */
  tol?: f64;
  /** Maximum iterations (default 1000) */
  maxIter?: i32;
  /** Initial simplex step size (default 0.1) */
  step?: f64;
  /**
   * Optimization method (`'Nelder-Mead'`, `'Powell'`, `'CG'`, `'BFGS'`, `'Newton-CG'`,
   * `'L-BFGS-B'`, `'TNC'`, `'COBYLA'`, `'SLSQP'`, `'trust-ncg'`, `'dogleg'`,
   * `'trust-exact'`, `'trust-constr'`). When omitted (and no bounds/constraints/derivatives
   * are given), uses Nelder-Mead to preserve backward compatibility.
   */
  method?: MinimizeMethod;
  /** Box constraints `[lo, hi][]` or `{ lb, ub }`. */
  bounds?: BoxBoundsInput;
  /** Equality / inequality constraints (`{ type: 'eq' | 'ineq', fun, jac? }[]`). */
  constraints?: readonly SciPyConstraint[];
  /** Analytic gradient `(x) => number[]`. */
  jac?: (x: number[]) => number[];
  /** Alias for `jac`. */
  grad?: (x: number[]) => number[];
  /** Analytic Hessian `(x) => number[][]` or {@link HessianUpdateStrategy}. */
  hess?: ((x: number[]) => number[][]) | HessianUpdateStrategy;
  /** Analytic Hessian-vector product `(x, p) => number[]`. */
  hessp?: (x: number[], p: number[]) => number[];
  /** When `true`, return a standardized {@link OptimizeResult} instead of bare coordinates. */
  fullOutput?: boolean;
}

const MINIMIZE_ALLOWED = new Set([
  'tol',
  'maxIter',
  'step',
  'method',
  'bounds',
  'constraints',
  'jac',
  'grad',
  'hess',
  'hessp',
  'fullOutput',
]);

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
  }) as <T extends Input>(
    objective: Objective,
    input: T,
    opts?: Options
  ) => T extends VectorMatrix ? OutputMatrix : number[];
}

function usesDispatch(opts: MinimizeOptions | undefined): boolean {
  if (!opts) return false;
  return (
    opts.method !== undefined ||
    opts.bounds !== undefined ||
    opts.constraints !== undefined ||
    opts.jac !== undefined ||
    opts.grad !== undefined ||
    opts.hess !== undefined ||
    opts.hessp !== undefined
  );
}

function minimizeCore(
  f: (x: number[]) => f64,
  x0: OptimizerPoint,
  opts?: MinimizeOptions
): OptimizeResult {
  assertKnownOptions('minimize', opts, MINIMIZE_ALLOWED);
  const start = optimizerPoint('minimize', x0);
  if (usesDispatch(opts)) {
    return minimizeResult(f, start, {
      ...(opts?.method !== undefined ? { method: opts.method } : {}),
      ...(opts?.bounds !== undefined ? { bounds: opts.bounds } : {}),
      ...(opts?.constraints !== undefined ? { constraints: opts.constraints } : {}),
      ...(opts?.jac !== undefined ? { jac: opts.jac } : {}),
      ...(opts?.grad !== undefined ? { grad: opts.grad } : {}),
      ...(opts?.hess !== undefined ? { hess: opts.hess } : {}),
      ...(opts?.hessp !== undefined ? { hessp: opts.hessp } : {}),
      ...(opts?.tol !== undefined ? { tol: opts.tol } : {}),
      ...(opts?.maxIter !== undefined ? { maxIter: opts.maxIter } : {}),
      ...(opts?.step !== undefined ? { step: opts.step } : {}),
    });
  }
  const tol = opts?.tol ?? 1e-8;
  const maxIter = opts?.maxIter ?? 1000;
  const step = opts?.step ?? 0.1;
  return new OptimizeResult(
    nelderMead(f, start, {
      tol,
      maxIter,
      step,
      stepRule: 'absolute',
      tolRule: 'absolute',
    })
  );
}

function minimizeArray(
  f: (x: number[]) => f64,
  x0: OptimizerPoint,
  opts?: MinimizeOptions
): number[] {
  return minimizeCore(f, x0, opts).x;
}

interface MinimizeFn {
  <T extends OptimizerPoint>(
    objective: Objective,
    input: T,
    opts?: MinimizeOptions & { fullOutput?: false }
  ): T extends VectorMatrix ? OutputMatrix : number[];
  (
    objective: Objective,
    input: OptimizerPoint,
    opts: MinimizeOptions & { fullOutput: true }
  ): OptimizeResult;
}

function runMinimize(
  objective: Objective,
  input: OptimizerPoint,
  opts?: MinimizeOptions
): number[] | OutputMatrix | OptimizeResult {
  const res = minimizeCore(objective, input, opts);
  if (opts?.fullOutput) return res;
  return matrixVector(input) ? vectorResult(input, res.x) : res.x;
}

function runMaximize(
  objective: Objective,
  input: OptimizerPoint,
  opts?: MinimizeOptions
): number[] | OutputMatrix | OptimizeResult {
  assertKnownOptions('maximize', opts, MINIMIZE_ALLOWED);
  const userHess = opts?.hess;
  const negHess =
    typeof userHess === 'function'
      ? (x: number[]) => userHess(x).map((row) => row.map((v) => -v))
      : userHess;
  const negOpts: MinimizeOptions | undefined = opts
    ? {
        ...opts,
        ...(opts.jac ? { jac: (x: number[]) => opts.jac!(x).map((v) => -v) } : {}),
        ...(opts.grad ? { grad: (x: number[]) => opts.grad!(x).map((v) => -v) } : {}),
        ...(negHess !== undefined ? { hess: negHess } : {}),
        ...(opts.hessp
          ? { hessp: (x: number[], p: number[]) => opts.hessp!(x, p).map((v) => -v) }
          : {}),
      }
    : undefined;
  const res = minimizeCore((x) => -objective(x), input, negOpts);
  if (opts?.fullOutput) {
    return new OptimizeResult({
      x: res.x,
      fun: -res.fun,
      success: res.success,
      status: res.status,
      message: res.message,
      nit: res.nit,
      nfev: res.nfev,
      njev: res.njev,
      nhev: res.nhev,
      maxcv: res.maxcv,
      method: res.method,
    });
  }
  return matrixVector(input) ? vectorResult(input, res.x) : res.x;
}

/**
 * Minimize a scalar function using Nelder-Mead (default) or any SciPy method
 * (`method: 'BFGS' | 'L-BFGS-B' | 'Powell' | 'CG' | 'Newton-CG' | 'TNC' | 'COBYLA' | 'SLSQP' | 'trust-ncg' | 'dogleg' | 'trust-exact' | 'trust-constr'`).
 *
 * Returns coordinates (preserving matrix storage) by default; pass `{ fullOutput: true }`
 * for a standardized {@link OptimizeResult}, or call {@link minimizeResult} directly.
 *
 * @param f - Objective function (n-dimensional input)
 * @param x0 - Initial coordinates as an array or matrix vector
 * @param opts - Options (`method`, `bounds`, `constraints`, `jac`/`grad`, `hess`, `tol`, `maxIter`, `step`, `fullOutput`)
 * @returns The minimizer coordinates (or {@link OptimizeResult} when `fullOutput: true`)
 *
 * @example
 * minimize(x => (x[0]-1)**2 + (x[1]-2)**2, [0, 0]) // => ~[1, 2]
 */
export const minimize = /* @__PURE__ */ mathTyped('minimize', {
  'function, any': runMinimize,
  'function, any, any': runMinimize,
}) as MinimizeFn;

/**
 * Maximize a function (negates the objective and delegates to {@link minimize}).
 *
 * @param f - Objective function
 * @param x0 - Initial coordinates as an array or matrix vector
 * @param opts - Options (`method`, `bounds`, `constraints`, `jac`/`grad`, `tol`, `maxIter`, `step`, `fullOutput`)
 * @returns Approximate maximizer (or {@link OptimizeResult} when `fullOutput: true`)
 */
export const maximize = /* @__PURE__ */ mathTyped('maximize', {
  'function, any': runMaximize,
  'function, any, any': runMaximize,
}) as MinimizeFn;

function globalMinimizeArray(
  f: (x: number[]) => f64,
  boundsInput: OptimizerBounds,
  opts?: MinimizeOptions & { nHops?: i32 }
): number[] {
  const bounds = optimizerBounds(boundsInput);
  const { nHops = 20, ...localOpts } = opts ?? {};

  // Random initial point within bounds
  function randomPoint(): number[] {
    return bounds.map(([lo, hi]) => lo + Math.random() * (hi - lo));
  }

  let bestX = randomPoint();
  let bestF = f(bestX);

  for (let hop = 0; hop < nHops; hop++) {
    const x0 = hop === 0 ? bestX : randomPoint();
    const localMin = minimizeArray(f, x0, { ...localOpts, maxIter: localOpts.maxIter ?? 200 });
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
 * Options for {@link parallelGlobalMinimize}.
 */
export interface ParallelGlobalMinimizeOptions extends MinimizeOptions {
  /** Number of independent multi-start Nelder-Mead restarts (default 20). */
  nHops?: i32;
  /**
   * Number of worker tasks to fan multi-start restarts across (default `1`).
   *
   * - `1` (default): runs all starts serially on the main thread.
   * - `> 1`: caller opt-in to distribute starts across `computePool` workers
   *   when the pool is ready and deterministic mode is off. The objective `f`
   *   must be a self-contained pure closure (checked by `validateClosureSource`).
   */
  workerCount?: i32;
  /** Optional integer PRNG seed for reproducible multi-start initial points. */
  seed?: i32;
}

/**
 * Asynchronous multi-start global minimization with caller-opt-in Web Worker
 * fan-out (`{ workerCount }`, Wave 4.3).
 *
 * Mirrors the opt-in worker contract of `parallelGaussQuad` / `parallelRomberg`:
 * the synchronous {@link globalMinimize} is unchanged, and `parallelGlobalMinimize`
 * distributes the `nHops` independent Nelder-Mead starts across up to
 * `workerCount` workers only when `workerCount > 1`, `nHops >= 2`,
 * `computePool.isReady()`, and deterministic mode is off. In all other cases it
 * executes the exact same starting points serially on the main thread.
 *
 * @param f - Objective function `(x: number[]) => number` (must be self-contained when `workerCount > 1`)
 * @param boundsInput - One `[lo, hi]` pair per dimension (nested array or matrix)
 * @param opts - Multi-start, Nelder-Mead, optional `seed`, and `{ workerCount }` options
 * @returns Promise of the minimizing coordinates (matching the bounds container type)
 *
 * @example
 * await parallelGlobalMinimize((x) => (x[0] - 1) ** 2 + (x[1] + 2) ** 2, [[-5, 5], [-5, 5]], { nHops: 16, workerCount: 4, seed: 42 })
 */
export async function parallelGlobalMinimize(
  f: (x: number[]) => f64,
  boundsInput: ReadonlyArray<readonly [number, number]>,
  opts?: ParallelGlobalMinimizeOptions
): Promise<number[]>;
export async function parallelGlobalMinimize(
  f: (x: number[]) => f64,
  boundsInput: VectorMatrix,
  opts?: ParallelGlobalMinimizeOptions
): Promise<OutputMatrix>;
export async function parallelGlobalMinimize(
  f: (x: number[]) => f64,
  boundsInput: OptimizerBounds,
  opts?: ParallelGlobalMinimizeOptions
): Promise<number[] | OutputMatrix>;
export async function parallelGlobalMinimize(
  f: (x: number[]) => f64,
  boundsInput: OptimizerBounds,
  opts?: ParallelGlobalMinimizeOptions
): Promise<number[] | OutputMatrix> {
  const bounds = optimizerBounds(boundsInput);
  const nHops = Math.max(1, Math.floor(opts?.nHops ?? 20));
  const workerCount = opts?.workerCount ?? 1;
  const tol = opts?.tol ?? 1e-8;
  const maxIter = opts?.maxIter ?? 200;
  const step = opts?.step ?? 0.1;

  const nextRand = opts?.seed !== undefined ? createSeededRng(opts.seed).next : () => Math.random();
  const starts: number[][] = new Array(nHops);
  for (let hop = 0; hop < nHops; hop++) {
    starts[hop] = bounds.map(([lo, hi]) => lo + nextRand() * (hi - lo));
  }

  let bestX: number[];
  if (!isDeterministic() && workerCount > 1 && nHops >= 2 && computePool.isReady()) {
    const fnSource = f.toString();
    validateClosureSource(fnSource);
    const res = await computePool.multiStartMinimizeFanOut(fnSource, starts, workerCount, {
      tol,
      maxIter,
      step,
    });
    bestX = res.bestX;
  } else {
    bestX = starts[0];
    let bestF = Number.POSITIVE_INFINITY;
    for (let hop = 0; hop < nHops; hop++) {
      const localMin = minimizeArray(f, starts[hop], { tol, maxIter, step });
      const fv = f(localMin);
      if (fv < bestF) {
        bestF = fv;
        bestX = localMin;
      }
    }
  }

  return matrixVector(boundsInput)
    ? matrixResult(
        boundsInput,
        bestX.map((value) => [value]),
        [bestX.length, 1]
      )
    : bestX;
}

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
