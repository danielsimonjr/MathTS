/**
 * Unified `minimize` method dispatcher (`minimizeResult`), mirroring
 * `scipy.optimize.minimize(fun, x0, method=...)` across all 13 standard methods.
 *
 * @packageDocumentation
 */

import { nelderMead } from '../optimizers/local-optimizers.js';
import { fminCobyla, fminSlsqp, trustConstr } from './constrained-solvers.js';
import type { HessianUpdateStrategy } from './hessian-updates.js';
import type { ConstraintInput } from './constraint-objects.js';
import { OptimizeResult } from './results.js';
import {
  doglegMinimize,
  fminCg,
  fminLbfgsB,
  fminNcg,
  fminPowell,
  fminTnc,
  fminunc,
  trustNcg,
} from './unconstrained.js';
import {
  assertOptCallable,
  assertOptFiniteVector,
  assertKnownOptions,
  type BoxBoundsInput,
} from './validation.js';

/** Supported optimization method names for {@link minimizeResult} and `minimize`. */
export type MinimizeMethod =
  | 'Nelder-Mead'
  | 'nelder-mead'
  | 'Powell'
  | 'powell'
  | 'CG'
  | 'cg'
  | 'BFGS'
  | 'bfgs'
  | 'Newton-CG'
  | 'newton-cg'
  | 'L-BFGS-B'
  | 'l-bfgs-b'
  | 'TNC'
  | 'tnc'
  | 'COBYLA'
  | 'cobyla'
  | 'SLSQP'
  | 'slsqp'
  | 'trust-ncg'
  | 'dogleg'
  | 'trust-exact'
  | 'trust-constr';

/** Options accepted by {@link minimizeResult} (and opt-in dispatch in `minimize`). */
export interface MinimizeDispatchOptions {
  /** Optimization method (auto-selected from `constraints`/`bounds` when omitted). */
  method?: MinimizeMethod;
  /** Analytic gradient `(x) => number[]`. */
  jac?: (x: number[]) => number[];
  /** Alias for `jac`. */
  grad?: (x: number[]) => number[];
  /** Analytic Hessian `(x) => number[][]` or {@link HessianUpdateStrategy}. */
  hess?: ((x: number[]) => number[][]) | HessianUpdateStrategy;
  /** Analytic Hessian-vector product `(x, p) => number[]`. */
  hessp?: (x: number[], p: number[]) => number[];
  /** Box constraints `[lo, hi][]` or `{ lb, ub }`. */
  bounds?: BoxBoundsInput;
  /**
   * Equality / inequality constraints: `{ type: 'eq' | 'ineq', fun, jac? }` records,
   * `LinearConstraint` or `NonlinearConstraint` objects; one or an array.
   */
  constraints?: ConstraintInput | readonly ConstraintInput[];
  /** Convergence tolerance. */
  tol?: number;
  /** Maximum iterations. */
  maxIter?: number;
  /** Alias for `maxIter`. */
  maxiter?: number;
  /** Initial simplex step (for `'Nelder-Mead'`). */
  step?: number;
}

const MINIMIZE_DISPATCH_ALLOWED = new Set([
  'method',
  'jac',
  'grad',
  'hess',
  'hessp',
  'bounds',
  'constraints',
  'tol',
  'maxIter',
  'maxiter',
  'step',
]);

/**
 * Minimize a scalar function of one or more variables using any of the 13 SciPy
 * optimization methods, returning a standardized {@link OptimizeResult}.
 *
 * When `opts.method` is omitted, mirrors `scipy.optimize.minimize`:
 * - `'SLSQP'` if `constraints` are supplied,
 * - `'L-BFGS-B'` if `bounds` are supplied,
 * - `'BFGS'` otherwise.
 *
 * @param f - Scalar objective `f(x)`.
 * @param x0 - Initial guess vector.
 * @param opts - Method, bounds, constraints, derivatives, and tolerances.
 * @returns An {@link OptimizeResult}.
 */
export function minimizeResult(
  f: (x: number[]) => number,
  x0: readonly number[],
  opts: MinimizeDispatchOptions = {}
): OptimizeResult {
  assertOptCallable('minimizeResult', f, 'f');
  const start = assertOptFiniteVector('minimizeResult', x0, 'x0');
  assertKnownOptions('minimizeResult', opts, MINIMIZE_DISPATCH_ALLOWED);

  const rawMethod =
    opts.method ??
    (opts.constraints && (!Array.isArray(opts.constraints) || opts.constraints.length > 0)
      ? 'SLSQP'
      : opts.bounds !== undefined
        ? 'L-BFGS-B'
        : 'BFGS');

  const key = rawMethod.toLowerCase();
  const grad = opts.jac ?? opts.grad;
  const maxIter = opts.maxIter ?? opts.maxiter;
  const tol = opts.tol;
  const hessFn = typeof opts.hess === 'function' ? opts.hess : undefined;

  switch (key) {
    case 'nelder-mead': {
      let nfev = 0;
      const r = nelderMead(
        (pt) => {
          nfev++;
          return f(pt);
        },
        start,
        {
          tol: tol ?? 1e-8,
          maxIter: maxIter ?? 2000,
          step: opts.step ?? 0.05,
          stepRule: 'relative',
          tolRule: 'relative',
        }
      );
      return new OptimizeResult({
        x: r.x,
        fun: r.fx,
        success: r.converged,
        status: r.converged ? 0 : 1,
        nit: r.iterations,
        nfev,
        method: 'Nelder-Mead',
      });
    }
    case 'powell':
      return fminPowell(f, start, {
        ...(tol !== undefined ? { tol } : {}),
        ...(maxIter !== undefined ? { maxiter: maxIter } : {}),
        ...(opts.bounds !== undefined ? { bounds: opts.bounds } : {}),
      });
    case 'cg':
      return fminCg(f, start, {
        ...(grad ? { grad } : {}),
        ...(tol !== undefined ? { gtol: tol } : {}),
        ...(maxIter !== undefined ? { maxiter: maxIter } : {}),
      });
    case 'bfgs': {
      if (opts.bounds !== undefined) {
        // Use L-BFGS-B when bounds are passed, else fminunc BFGS.
        return fminLbfgsB(f, start, {
          ...(grad ? { grad } : {}),
          bounds: opts.bounds,
          ...(tol !== undefined ? { pgtol: tol } : {}),
          ...(maxIter !== undefined ? { maxiter: maxIter } : {}),
        });
      }
      return fminunc(f, start, {
        algorithm: 'quasi-newton',
        ...(grad ? { grad } : {}),
        ...(tol !== undefined ? { tol } : {}),
        ...(maxIter !== undefined ? { maxIter } : {}),
      });
    }
    case 'newton-cg':
      return fminNcg(f, start, {
        ...(grad ? { grad } : {}),
        ...(hessFn ? { hess: hessFn } : {}),
        ...(opts.hessp ? { hessp: opts.hessp } : {}),
        ...(tol !== undefined ? { gtol: tol, avextol: tol } : {}),
        ...(maxIter !== undefined ? { maxiter: maxIter } : {}),
      });
    case 'l-bfgs-b':
      return fminLbfgsB(f, start, {
        ...(grad ? { grad } : {}),
        ...(opts.bounds !== undefined ? { bounds: opts.bounds } : {}),
        ...(tol !== undefined ? { pgtol: tol } : {}),
        ...(maxIter !== undefined ? { maxiter: maxIter } : {}),
      });
    case 'tnc':
      return fminTnc(f, start, {
        ...(grad ? { grad } : {}),
        ...(opts.bounds !== undefined ? { bounds: opts.bounds } : {}),
        ...(tol !== undefined ? { gtol: tol } : {}),
        ...(maxIter !== undefined ? { maxiter: maxIter } : {}),
      });
    case 'cobyla':
      return fminCobyla(f, start, {
        ...(opts.constraints ? { constraints: opts.constraints } : {}),
        ...(opts.bounds !== undefined ? { bounds: opts.bounds } : {}),
        ...(tol !== undefined ? { rhoend: tol } : {}),
        ...(maxIter !== undefined ? { maxfun: maxIter } : {}),
      });
    case 'slsqp':
      return fminSlsqp(f, start, {
        ...(grad ? { grad } : {}),
        ...(opts.constraints ? { constraints: opts.constraints } : {}),
        ...(opts.bounds !== undefined ? { bounds: opts.bounds } : {}),
        ...(tol !== undefined ? { acc: tol } : {}),
        ...(maxIter !== undefined ? { maxiter: maxIter } : {}),
      });
    case 'trust-ncg':
      return trustNcg(f, start, {
        ...(grad ? { grad } : {}),
        ...(hessFn ? { hess: hessFn } : {}),
        ...(opts.hessp ? { hessp: opts.hessp } : {}),
        ...(tol !== undefined ? { gtol: tol } : {}),
        ...(maxIter !== undefined ? { maxiter: maxIter } : {}),
      });
    case 'dogleg':
      return doglegMinimize(
        f,
        start,
        {
          ...(grad ? { grad } : {}),
          ...(hessFn ? { hess: hessFn } : {}),
          ...(tol !== undefined ? { gtol: tol } : {}),
          ...(maxIter !== undefined ? { maxiter: maxIter } : {}),
        },
        false
      );
    case 'trust-exact':
      return doglegMinimize(
        f,
        start,
        {
          ...(grad ? { grad } : {}),
          ...(hessFn ? { hess: hessFn } : {}),
          ...(tol !== undefined ? { gtol: tol } : {}),
          ...(maxIter !== undefined ? { maxiter: maxIter } : {}),
        },
        true
      );
    case 'trust-constr':
      return trustConstr(f, start, {
        ...(grad ? { grad } : {}),
        ...(opts.hess ? { hess: opts.hess } : {}),
        ...(opts.constraints ? { constraints: opts.constraints } : {}),
        ...(opts.bounds !== undefined ? { bounds: opts.bounds } : {}),
        ...(tol !== undefined ? { gtol: tol } : {}),
        ...(maxIter !== undefined ? { maxiter: maxIter } : {}),
      });
    default:
      throw new TypeError(`minimize: unknown method "${String(rawMethod)}"`);
  }
}

/** Options for {@link fminsearch}, matching MATLAB `fminsearch`. */
export interface FminsearchOptions {
  /** Convergence tolerance (default `1e-4`). */
  tol?: number;
  /** Maximum iterations (default `200 * n`). */
  maxIter?: number;
  /** When `true`, return {@link OptimizeResult} instead of bare `number[]`. */
  fullOutput?: boolean;
}

const FMINSEARCH_ALLOWED = new Set(['tol', 'maxIter', 'fullOutput']);

/**
 * Derivative-free Nelder-Mead simplex minimization matching MATLAB `fminsearch`.
 *
 * @param fun - Scalar objective `fun(x)`.
 * @param x0 - Starting point.
 * @param opts - Tolerance, maxIter, and `fullOutput`.
 * @returns Minimizer `number[]` (or {@link OptimizeResult} when `fullOutput: true`).
 */
export function fminsearch(
  fun: (x: number[]) => number,
  x0: readonly number[],
  opts?: FminsearchOptions & { fullOutput?: false }
): number[];
export function fminsearch(
  fun: (x: number[]) => number,
  x0: readonly number[],
  opts: FminsearchOptions & { fullOutput: true }
): OptimizeResult;
export function fminsearch(
  fun: (x: number[]) => number,
  x0: readonly number[],
  opts: FminsearchOptions = {}
): number[] | OptimizeResult {
  assertOptCallable('fminsearch', fun, 'fun');
  const start = assertOptFiniteVector('fminsearch', x0, 'x0');
  assertKnownOptions('fminsearch', opts, FMINSEARCH_ALLOWED);
  const tol = opts.tol ?? 1e-4;
  const maxIter = opts.maxIter ?? 200 * start.length;

  let nfev = 0;
  const tracked = (pt: number[]): number => {
    nfev++;
    return fun(pt);
  };
  const r = nelderMead(tracked, start, {
    tol,
    maxIter,
    step: 0.05,
    stepRule: 'relative',
    tolRule: 'relative',
  });
  if (opts.fullOutput) {
    return new OptimizeResult({
      x: r.x,
      fun: r.fx,
      success: r.converged,
      status: r.converged ? 0 : 1,
      nit: r.iterations,
      nfev,
      method: 'Nelder-Mead',
    });
  }
  return r.x;
}
