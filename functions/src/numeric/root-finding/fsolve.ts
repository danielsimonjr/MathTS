/**
 * Nonlinear system solver: `fsolve` (damped Newton with a backtracking line
 * search) for `F: R^n -> R^n`. Complements the scalar open root-finders
 * (`./open-root-finders.ts`) and reuses the two Phase 1 foundations:
 * `numericJacobian` (Task 1, central-difference Jacobian) and `linsolve`
 * (`../../typed/numeric/root-finding.ts`, LU with partial pivoting) for the Newton step.
 * Accepts plain numbers, homogeneous Unit vectors, heterogeneous per-coordinate
 * Unit vectors, and boxed/native matrices.
 *
 * @packageDocumentation
 */

import { DimensionError, NumericError } from '@danielsimonjr/mathts-core/internal';
import { mathTyped, norm2, type UnitInstance } from '@danielsimonjr/mathts-core';
import { numericJacobian } from './numeric-jacobian.js';
import { matrixVector, vectorResult } from '../../shared/vector-transform.js';
import {
  createUnitResidualAdapter,
  extractHeterogeneousUnitVector,
  isUnitValue,
  normalizeScalarUnit,
  packUnitVectorResult,
  unitToFiniteNumber,
  wrapUnitVector,
  type NumericOrUnit,
  type VectorMatrix,
} from '@danielsimonjr/mathts-matrix/internal';
import { linsolve } from '../../typed/numeric.js';
import { rootResult, type RootSystemMethod } from '../optimize/nonlinear-systems.js';
import type { OptimizeResult } from '../optimize/results.js';
import { assertKnownOptions } from '../optimize/validation.js';

/** Residual map for `fsolve` — vector form, or scalar in 1-D when `x0` is a scalar number or Unit. */
export type FsolveField =
  | ((x: number[]) => NumericOrUnit | NumericOrUnit[])
  | ((x: number) => NumericOrUnit)
  | ((x: UnitInstance[]) => NumericOrUnit | NumericOrUnit[])
  | ((x: UnitInstance) => NumericOrUnit)
  | ((x: NumericOrUnit[]) => NumericOrUnit | NumericOrUnit[])
  | ((x: NumericOrUnit) => NumericOrUnit);

function assertFiniteGuess(x: readonly number[]): void {
  if (x.length === 0 || x.some((xi) => !Number.isFinite(xi))) {
    throw new TypeError(
      'fsolve: x0 must be a finite number or a non-empty array of finite numbers'
    );
  }
}

function residualIsFinite(v: readonly number[]): boolean {
  return v.every((vi) => Number.isFinite(vi));
}

type f64 = number;
type i32 = number;

/** Options for `fsolve` / `root`. */
export interface FsolveOptions {
  /** Absolute tolerance on max|F_i(x)| for convergence (default 1e-10). */
  tol?: f64 | UnitInstance;
  /** Maximum iterations (default 100). */
  maxIter?: i32;
  /** Analytic Jacobian `J(x)` (used by `'hybr'`, `'lm'`, `'dogleg'`). */
  jac?: (x: number[]) => number[][];
  /** Solver method (default `'hybr'` damped Newton). */
  method?: RootSystemMethod;
  /** When `true`, return a standardized {@link OptimizeResult} instead of bare `number[]`. */
  fullOutput?: boolean;
}

const FSOLVE_ALLOWED = new Set(['tol', 'maxIter', 'jac', 'method', 'fullOutput']);

/** Max-norm of a vector: `max_i |v_i|`. */
function maxNorm(v: readonly number[]): number {
  let m = 0;
  for (const vi of v) m = Math.max(m, Math.abs(vi));
  return m;
}

function resolveFsolveToleranceCheck(
  tolOpt: f64 | UnitInstance | undefined,
  resUnits: readonly (UnitInstance | null)[]
): (fx: readonly number[]) => boolean {
  if (isUnitValue(tolOpt)) {
    const tolVec = resUnits.map((ru, i) => {
      if (ru === null) {
        throw new DimensionError(
          `fsolve: tol has a Unit (${tolOpt.formatUnits()}) but F(x)[${i}] is a plain number`
        );
      }
      return unitToFiniteNumber('fsolve', tolOpt, ru, `tol[${i}]`);
    });
    return (fx) => fx.every((vi, i) => Math.abs(vi) < tolVec[i]);
  }
  const tol = tolOpt ?? 1e-10;
  return (fx) => maxNorm(fx) < tol;
}

/** Public callable signature for {@link fsolve} and {@link root}. */
export interface FsolveFn {
  (
    F: FsolveField,
    x0: number | readonly number[],
    opts?: FsolveOptions & { fullOutput?: false }
  ): number[];
  (
    F: FsolveField,
    x0: UnitInstance | readonly UnitInstance[] | readonly NumericOrUnit[],
    opts?: FsolveOptions & { fullOutput?: false }
  ): NumericOrUnit[];
  (
    F: FsolveField,
    x0: number | readonly number[] | VectorMatrix,
    opts: FsolveOptions & { fullOutput: true }
  ): OptimizeResult;
  (
    F: FsolveField,
    x0: VectorMatrix,
    opts?: FsolveOptions & { fullOutput?: false }
  ): ReturnType<typeof vectorResult>;
}

/**
 * Solve `F(x) = 0` for `F: R^n -> R^n` via damped Newton's method (default `'hybr'`)
 * or any selected {@link RootSystemMethod} (`'lm'`, `'dogleg'`, `'broyden1'`, `'broyden2'`,
 * `'anderson'`, `'linearmixing'`, `'diagbroyden'`, `'excitingmixing'`, `'krylov'`, `'df-sane'`).
 *
 * @param F - Residual map `F(x) = 0`. For scalar `x0`, `F` is called as
 *   `F(x[0])` (SciPy-style 1-D). For array/matrix `x0`, `F(x)` must return a length-`n`
 *   residual vector (or a scalar when `n === 1`). Accepts plain numbers or Units.
 * @param x0 - Initial guess: a number/Unit for 1-D, or a length-`n` vector/matrix.
 * @param opts - Options (`tol`, `maxIter`, `jac`, `method`, `fullOutput`)
 * @returns Approximate solution vector `x` (or {@link OptimizeResult} when `fullOutput: true`).
 */
function solveSystem(
  F: FsolveField,
  x0: NumericOrUnit | readonly NumericOrUnit[] | VectorMatrix,
  opts: FsolveOptions = {}
): NumericOrUnit[] | OptimizeResult | ReturnType<typeof vectorResult> {
  assertKnownOptions('fsolve', opts, FSOLVE_ALLOWED);
  const isMatrixInput = matrixVector(x0);
  let x: number[];
  let xUnits: (UnitInstance | null)[];
  let hasUnits: boolean;
  let isScalarInput = false;

  if (isUnitValue(x0)) {
    const scalar = normalizeScalarUnit('fsolve', x0, 'x0');
    x = [scalar.value];
    xUnits = [scalar.unit];
    hasUnits = true;
    isScalarInput = true;
  } else if (typeof x0 === 'number') {
    x = [x0];
    xUnits = [null];
    hasUnits = false;
    isScalarInput = true;
  } else if (isMatrixInput || Array.isArray(x0) || ArrayBuffer.isView(x0)) {
    const extracted = extractHeterogeneousUnitVector('fsolve', x0, 'x0');
    x = extracted.values;
    xUnits = extracted.units;
    hasUnits = extracted.hasUnits;
  } else {
    throw new TypeError(
      'fsolve: x0 must be a finite number or a non-empty array of finite numbers'
    );
  }

  assertFiniteGuess(x);

  const maxIter = opts.maxIter ?? 100;
  const userJac = opts.jac;
  const adapter = createUnitResidualAdapter(
    'fsolve',
    F as (v: never) => unknown,
    xUnits,
    isScalarInput,
    x.length
  );
  const evalF = adapter.call;

  const finish = (sol: number[]): NumericOrUnit[] | ReturnType<typeof vectorResult> => {
    if (hasUnits) {
      const wrapped = wrapUnitVector(sol, xUnits);
      return isMatrixInput ? packUnitVectorResult(x0 as VectorMatrix, wrapped) : wrapped;
    }
    return isMatrixInput ? vectorResult(x0 as VectorMatrix, sol) : sol;
  };

  if (opts.method !== undefined || opts.fullOutput) {
    const numericTol = isUnitValue(opts.tol) ? undefined : opts.tol;
    const res = rootResult(
      isScalarInput ? (v: number) => evalF([v])[0] : (v: number[]) => evalF(v),
      isScalarInput ? x[0] : x,
      {
        method: opts.method ?? 'hybr',
        ...(userJac ? { jac: userJac } : {}),
        ...(numericTol !== undefined ? { tol: numericTol } : {}),
        ...(opts.maxIter !== undefined ? { maxIter: opts.maxIter } : {}),
      }
    );
    if (opts.fullOutput) return res;
    if (!res.success) {
      throw new NumericError({
        reason: 'convergence',
        fn: 'fsolve',
        message: `fsolve (${res.method ?? 'root'}): ${res.message}`,
      });
    }
    return finish(res.x);
  }

  let Fx = evalF(x);
  if (!residualIsFinite(Fx)) {
    throw new Error('fsolve: non-finite residual at the initial guess');
  }

  const isConverged = resolveFsolveToleranceCheck(opts.tol, adapter.getResUnits() ?? []);

  for (let iter = 0; iter < maxIter; iter++) {
    if (isConverged(Fx)) return finish(x);

    const J = userJac ? userJac(x.slice()) : numericJacobian(evalF, x);
    const rhs = Fx.map((v) => -v);

    let delta: number[];
    try {
      delta = linsolve(J, rhs);
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      throw new NumericError(
        {
          reason: 'singular',
          fn: 'fsolve',
          message: `fsolve: singular Jacobian at iteration ${iter} (${msg})`,
        },
        { cause: err }
      );
    }

    const residualNorm = norm2(Fx);

    // Backtracking line search: largest lambda in {1, 1/2, 1/4, ...} that
    // improves the residual norm; fall back to a full Newton step (lambda=1).
    let xNext = x.map((xi, i) => xi + delta[i]);
    let FxNext = evalF(xNext);
    let nextNorm = norm2(FxNext);

    // A NaN/Inf trial norm must not count as an improvement: `NaN >= r` is false,
    // which used to accept a non-finite Newton step and then burn `maxIter`.
    if (!Number.isFinite(nextNorm) || nextNorm >= residualNorm) {
      let trialLambda = 1;
      for (let halving = 0; halving < 20; halving++) {
        trialLambda /= 2;
        const xTrial = x.map((xi, i) => xi + trialLambda * delta[i]);
        const FxTrial = evalF(xTrial);
        const trialNorm = norm2(FxTrial);
        if (Number.isFinite(trialNorm) && trialNorm < residualNorm) {
          xNext = xTrial;
          FxNext = FxTrial;
          break;
        }
      }
    }

    if (!residualIsFinite(FxNext)) {
      throw new Error(`fsolve: non-finite residual at iteration ${iter}`);
    }

    x = xNext;
    Fx = FxNext;
  }

  if (isConverged(Fx)) return finish(x);
  const resid = maxNorm(Fx);
  const iters = `${maxIter} iteration${maxIter === 1 ? '' : 's'}`;
  throw new NumericError({
    reason: 'convergence',
    fn: 'fsolve',
    message: `fsolve: failed to converge within ${iters} (max |F| = ${resid})`,
  });
}

/** Solve a nonlinear system while preserving a matrix starting point's storage. */
export const fsolve = mathTyped('fsolve', {
  'function, any': solveSystem,
  'function, any, any': solveSystem,
}) as FsolveFn;

/** Alias for `fsolve` — `root(F, x0)` solves `F(x) = 0`. */
export const root = fsolve;
