import {
  createSeededRng,
  isDeterministic,
  mathTyped,
  type UnitInstance,
} from '@danielsimonjr/mathts-core';
import { DimensionError, NumericError } from '@danielsimonjr/mathts-core/internal';
import { computePool } from '@danielsimonjr/mathts-parallel';
import {
  nativeMatrixRows,
  type NativeMatrixInput,
} from '../../matrix-functions/acceleration/native-matrix-rows.js';
import {
  createUnitVectorCallbackAdapter,
  isUnitValue,
  packUnitVectorResult,
  type NumericOrUnit,
  type ScientificVector,
  type VectorMatrix,
  unitToFiniteNumber,
  vectorCoordinates,
  wrapUnitVector,
} from '@danielsimonjr/mathts-matrix/internal';
import {
  matrixResult,
  matrixVector,
  vectorResult,
  type OutputMatrix,
} from '../../shared/vector-transform.js';
import {
  extractOptimizerPoint,
  optimizerBounds,
  optimizerPoint,
  type OptimizerBounds,
  type OptimizerPoint,
  type UnitOptimizerPoint,
} from '../../numeric/optimizers/inputs.js';
import { nelderMead } from '../../numeric/optimizers/local-optimizers.js';
import { solvePivoted } from '../../numeric/matrix-numerics/solve-pivoted.js';
import { validateClosureSource } from '../integration.js';
type f64 = number;
type i32 = number;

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
  /** Initial simplex step size (default 0.1; accepts a compatible Unit when all coordinates share one dimension) */
  step?: f64 | UnitInstance;
}

type Objective = (x: number[]) => number;

/** Objective callback accepted by {@link minimize} and {@link maximize}. */
type UnitObjective =
  | ((x: number[]) => NumericOrUnit)
  | ((x: UnitInstance[]) => NumericOrUnit)
  | ((x: NumericOrUnit[]) => NumericOrUnit);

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

function resolveMinimizeStep(
  name: string,
  stepOpt: f64 | UnitInstance | undefined,
  xUnits: readonly (UnitInstance | null)[]
): f64 {
  if (!isUnitValue(stepOpt)) return stepOpt ?? 0.1;
  if (xUnits.length === 0 || xUnits.some((u) => u === null)) {
    throw new DimensionError(
      `${name}: step has a Unit (${stepOpt.formatUnits()}) but x0 contains plain numbers`
    );
  }
  const firstUnit = xUnits[0]!;
  for (let i = 1; i < xUnits.length; i++) {
    if (!firstUnit.equalBase(xUnits[i]!)) {
      throw new DimensionError(
        `${name}: scalar Unit step cannot apply to coordinates with different dimensions`
      );
    }
  }
  return unitToFiniteNumber(name, stepOpt, firstUnit, 'step');
}

function runNelderMeadWithUnits(
  name: string,
  f: (x: never) => unknown,
  x0Input: UnitOptimizerPoint,
  opts: MinimizeOptions | undefined,
  negate: boolean
): NumericOrUnit[] | OutputMatrix {
  const { values: x0, units: xUnits, hasUnits } = extractOptimizerPoint(name, x0Input);
  const tol = opts?.tol ?? 1e-8;
  const maxIter = opts?.maxIter ?? 1000;
  const step = resolveMinimizeStep(name, opts?.step, xUnits);
  const adapter = createUnitVectorCallbackAdapter(name, f, xUnits, 'objective');
  const objective = negate ? (x: number[]) => -adapter.call(x) : adapter.call;
  const result = nelderMead(objective, x0, {
    tol,
    maxIter,
    step,
    stepRule: 'absolute',
    tolRule: 'absolute',
  }).x;
  if (hasUnits) {
    const wrapped = wrapUnitVector(result, xUnits);
    return matrixVector(x0Input) ? packUnitVectorResult(x0Input, wrapped) : wrapped;
  }
  return matrixVector(x0Input) ? vectorResult(x0Input, result) : result;
}

function minimizeArray(
  f: (x: number[]) => f64,
  x0: OptimizerPoint,
  opts?: MinimizeOptions
): number[] {
  const tol = opts?.tol ?? 1e-8;
  const maxIter = opts?.maxIter ?? 1000;
  const step = typeof opts?.step === 'number' ? opts.step : 0.1;
  return nelderMead(f, optimizerPoint('minimize', x0), {
    tol,
    maxIter,
    step,
    stepRule: 'absolute',
    tolRule: 'absolute',
  }).x;
}

interface MinimizeLike {
  (f: (x: number[]) => number, x0: readonly number[], opts?: MinimizeOptions): number[];
  (f: UnitObjective, x0: VectorMatrix, opts?: MinimizeOptions): OutputMatrix;
  (
    f: UnitObjective,
    x0:
      readonly UnitInstance[] | readonly NumericOrUnit[] | ReadonlyArray<readonly NumericOrUnit[]>,
    opts?: MinimizeOptions
  ): NumericOrUnit[];
  (
    f: UnitObjective,
    x0: UnitOptimizerPoint,
    opts?: MinimizeOptions
  ): NumericOrUnit[] | OutputMatrix;
}

/**
 * Minimize a function using the Nelder-Mead simplex method.
 *
 * Delegates to {@link nelderMead} with an absolute simplex step and an absolute
 * tolerance on both the spread of the function values and the spread of the vertex
 * coordinates (defaults `step` 0.1, `maxIter` 1000). Accepts plain numbers or
 * physical Units (homogeneous or heterogeneous per coordinate). For relative
 * step/tolerance and a full result object, use `nelderMead` directly.
 *
 * @param f - Objective function (n-dimensional input)
 * @param x0 - Initial coordinates as an array or matrix vector
 * @param opts - Options
 * @returns The minimizer, preserving the starting vector’s storage, orientation, and Units
 *
 * @example
 * minimize(x => (x[0]-1)**2 + (x[1]-2)**2, [0, 0]) // => ~[1, 2]
 */
export const minimize = /* @__PURE__ */ mathTyped('minimize', {
  'function, any': (f: (x: never) => unknown, x0: UnitOptimizerPoint) =>
    runNelderMeadWithUnits('minimize', f, x0, undefined, false),
  'function, any, any': (
    f: (x: never) => unknown,
    x0: UnitOptimizerPoint,
    opts?: MinimizeOptions
  ) => runNelderMeadWithUnits('minimize', f, x0, opts, false),
}) as MinimizeLike;

/**
 * Maximize a function using Nelder-Mead (negates stripped objective).
 * Accepts plain numbers or physical Units.
 *
 * @param f - Objective function
 * @param x0 - Initial coordinates as an array or matrix vector
 * @param opts - Options
 * @returns Approximate maximizer
 */
export const maximize = /* @__PURE__ */ mathTyped('maximize', {
  'function, any': (f: (x: never) => unknown, x0: UnitOptimizerPoint) =>
    runNelderMeadWithUnits('maximize', f, x0, undefined, true),
  'function, any, any': (
    f: (x: never) => unknown,
    x0: UnitOptimizerPoint,
    opts?: MinimizeOptions
  ) => runNelderMeadWithUnits('maximize', f, x0, opts, true),
}) as MinimizeLike;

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
 * Options for {@link parallelGlobalMinimize}.
 */
export interface ParallelGlobalMinimizeOptions extends MinimizeOptions {
  /** Initial simplex step size (default 0.1). */
  step?: f64;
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
