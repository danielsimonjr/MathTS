import type { VectorSignatures } from '../../shared/vector-transform.js';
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
  /** Maximum Newton iterations (default 100). */
  maxIter?: i32;
}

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

/**
 * Solve `F(x) = 0` for `F: R^n -> R^n` via damped Newton's method.
 *
 * At each iterate: compute `J = numericJacobian(F, x)`, solve the Newton
 * step `J * delta = -F(x)` via `linsolve`, then backtrack — try
 * `lambda = 1, 1/2, 1/4, ...` (up to ~20 halvings) and take the largest
 * `lambda` for which `||F(x + lambda*delta)||_2 < ||F(x)||_2`, falling back
 * to `lambda = 1` (a plain Newton step) if no halving improves the residual.
 * Update `x <- x + lambda*delta` and repeat until
 * `max_i |F_i(x)| < tol` (converged) or `maxIter` is exhausted.
 *
 * @param F - Residual map `F(x) = 0`. For scalar `x0`, `F` is called as
 *   `F(x[0])` (SciPy-style 1-D). For array/matrix `x0`, `F(x)` must return a length-`n`
 *   residual vector (or a scalar when `n === 1`). Accepts plain numbers or Units.
 * @param x0 - Initial guess: a number/Unit for 1-D, or a length-`n` vector/matrix.
 * @param opts - Options (tol, maxIter)
 * @returns Approximate solution vector x with F(x) ~ 0
 * @throws {TypeError} If `x0` is empty or non-finite, or `F(x)` is not a length-`n` residual vector.
 * @throws If the residual is non-finite, the Jacobian is singular (`linsolve` fails),
 *   or Newton fails to converge within `maxIter` iterations. The convergence error
 *   includes the iteration count and the final `max |F_i|`.
 *
 * @example
 * fsolve((v) => [v[0] ** 2 - v[1], v[0] + v[1] - 2], [0.5, 0.5]) // => ~[1, 1]
 * fsolve((x) => x * x - 2, 1) // => ~[√2] (scalar 1-D)
 */
function solveSystem(
  F: FsolveField,
  x0: number | readonly number[],
  opts?: FsolveOptions
): number[];
function solveSystem(
  F: FsolveField,
  x0: UnitInstance | readonly UnitInstance[] | readonly NumericOrUnit[],
  opts?: FsolveOptions
): NumericOrUnit[];
function solveSystem(
  F: FsolveField,
  x0: VectorMatrix,
  opts?: FsolveOptions
): ReturnType<typeof vectorResult>;
function solveSystem(
  F: FsolveField,
  x0: NumericOrUnit | readonly NumericOrUnit[] | VectorMatrix,
  opts?: FsolveOptions
): NumericOrUnit[] | ReturnType<typeof vectorResult>;
function solveSystem(
  F: FsolveField,
  x0: NumericOrUnit | readonly NumericOrUnit[] | VectorMatrix,
  opts: FsolveOptions = {}
): NumericOrUnit[] | ReturnType<typeof vectorResult> {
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
  const adapter = createUnitResidualAdapter(
    'fsolve',
    F as (v: never) => unknown,
    xUnits,
    isScalarInput,
    x.length
  );
  const evalF = adapter.call;
  let Fx = evalF(x);
  if (!residualIsFinite(Fx)) {
    throw new Error('fsolve: non-finite residual at the initial guess');
  }

  const isConverged = resolveFsolveToleranceCheck(opts.tol, adapter.getResUnits() ?? []);
  const finish = (sol: number[]): NumericOrUnit[] | ReturnType<typeof vectorResult> => {
    if (hasUnits) {
      const wrapped = wrapUnitVector(sol, xUnits);
      return isMatrixInput ? packUnitVectorResult(x0 as VectorMatrix, wrapped) : wrapped;
    }
    return isMatrixInput ? vectorResult(x0 as VectorMatrix, sol) : sol;
  };

  for (let iter = 0; iter < maxIter; iter++) {
    if (isConverged(Fx)) return finish(x);

    const J = numericJacobian(evalF, x);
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
export const fsolve = mathTyped<VectorSignatures<NumericOrUnit[]>>('fsolve', {
  'function, any': solveSystem,
  'function, any, any': solveSystem,
}) as typeof solveSystem;

/** Alias for `fsolve` — `root(F, x0)` solves `F(x) = 0`. */
export const root = fsolve;
