/**
 * Standardized optimization and scalar root-finding result classes
 * (`OptimizeResult` and `RootResults`), aligned with SciPy `scipy.optimize`
 * while preserving backward-compatible field aliases (`fx`, `iterations`, `converged`).
 *
 * @packageDocumentation
 */

/** Minimal interface for limited-memory inverse-Hessian linear operators. */
export interface InverseHessianOperatorLike {
  readonly shape: readonly [number, number];
  matvec(x: readonly number[]): number[];
  rmatvec(x: readonly number[]): number[];
  todense(): number[][];
}

/** Lagrange multipliers returned by constrained optimization routines. */
export interface LagrangeMultipliers {
  /** Multipliers for equality constraints. */
  eq: number[];
  /** Multipliers for inequality constraints. */
  ineq: number[];
  /** Multipliers for lower box bounds. */
  lower: number[];
  /** Multipliers for upper box bounds. */
  upper: number[];
}

/** Initializer fields for {@link OptimizeResult}. */
export interface OptimizeResultInit {
  /** Solution vector. */
  x: number[];
  /** Objective value at `x` (or scalar residual summary). */
  fun?: number;
  /** Alias for `fun` (backward compatibility). */
  fx?: number;
  /** Whether the optimizer terminated successfully. */
  success?: boolean;
  /** Alias for `success` (backward compatibility). */
  converged?: boolean;
  /** Numeric termination status (0 = converged, positive = iteration/limit reached, negative = failure). */
  status?: number;
  /** Human-readable termination message. */
  message?: string;
  /** Number of iterations performed. */
  nit?: number;
  /** Alias for `nit` (backward compatibility). */
  iterations?: number;
  /** Number of objective/residual function evaluations. */
  nfev?: number;
  /** Number of gradient/Jacobian evaluations. */
  njev?: number;
  /** Number of Hessian / Hessian-product evaluations. */
  nhev?: number;
  /** Gradient vector (or Jacobian matrix for systems / least squares) at `x`. */
  jac?: number[] | number[][];
  /** Hessian matrix at `x`, if computed. */
  hess?: number[][];
  /** Inverse Hessian matrix or limited-memory linear operator, if available. */
  hessInv?: number[][] | InverseHessianOperatorLike;
  /** Maximum constraint violation at `x` (for constrained solvers). */
  maxcv?: number;
  /** Half sum of robust loss values (for least-squares solvers). */
  cost?: number;
  /** Residual vector at `x` (for least-squares and nonlinear-system solvers). */
  residuals?: number[];
  /** First-order optimality measure at `x`. */
  optimality?: number;
  /** Active bound indicators (-1 lower, 0 interior, +1 upper). */
  activeMask?: number[];
  /** Unconstrained least-squares solution (for `lsqLinear`). */
  unboundedSol?: number[];
  /** Lagrange multipliers at `x` (for constrained solvers). */
  lagrangeMultipliers?: LagrangeMultipliers;
  /** Method identifier used to produce the result. */
  method?: string;
}

/**
 * Standardized optimization result object, matching `scipy.optimize.OptimizeResult`
 * with backward-compatible aliases (`fx`, `iterations`, `converged`) so existing
 * MathTS callers continue to work seamlessly.
 */
export class OptimizeResult {
  /** The solution of the optimization. */
  readonly x: number[];
  /** Value of the objective function at `x`. */
  readonly fun: number;
  /** Alias of `fun` preserved for backward compatibility with `nelderMead` / `gradientDescent`. */
  readonly fx: number;
  /** Whether or not the optimizer exited successfully. */
  readonly success: boolean;
  /** Alias of `success` preserved for backward compatibility. */
  readonly converged: boolean;
  /** Termination status of the optimizer (0 indicates success). */
  readonly status: number;
  /** Description of the cause of the termination. */
  readonly message: string;
  /** Number of iterations performed by the optimizer. */
  readonly nit: number;
  /** Alias of `nit` preserved for backward compatibility. */
  readonly iterations: number;
  /** Number of evaluations of the objective function. */
  readonly nfev: number;
  /** Number of evaluations of the gradient / Jacobian, when tracked. */
  readonly njev?: number;
  /** Number of evaluations of the Hessian / Hessian-vector product, when tracked. */
  readonly nhev?: number;
  /** Value of the gradient or Jacobian at `x`, when available. */
  readonly jac?: number[] | number[][];
  /** Value of the Hessian at `x`, when available. */
  readonly hess?: number[][];
  /** Inverse Hessian estimate (dense matrix or `LbfgsInvHessProduct`), when available. */
  readonly hessInv?: number[][] | InverseHessianOperatorLike;
  /** Maximum constraint violation at `x` (for constrained problems). */
  readonly maxcv?: number;
  /** Value of the least-squares cost function at `x`. */
  readonly cost?: number;
  /** Residual vector at `x` (for nonlinear least squares / root systems). */
  readonly residuals?: number[];
  /** First-order optimality measure at `x`. */
  readonly optimality?: number;
  /** Active bound indicators (`-1` lower, `0` interior, `+1` upper). */
  readonly activeMask?: number[];
  /** Unconstrained least-squares solution (for `lsqLinear`). */
  readonly unboundedSol?: number[];
  /** Lagrange multipliers at `x` (for constrained optimizers). */
  readonly lagrangeMultipliers?: LagrangeMultipliers;
  /** Optimization method identifier. */
  readonly method?: string;

  /**
   * Construct a standardized {@link OptimizeResult}.
   *
   * @param init - Result fields (at minimum `x`).
   */
  constructor(init: OptimizeResultInit) {
    const fun = init.fun ?? init.fx ?? NaN;
    const success = init.success ?? init.converged ?? false;
    const nit = init.nit ?? init.iterations ?? 0;
    this.x = init.x.slice();
    this.fun = fun;
    this.fx = fun;
    this.success = success;
    this.converged = success;
    this.status = init.status ?? (success ? 0 : 1);
    this.message =
      init.message ??
      (success ? 'Optimization terminated successfully.' : 'Maximum iterations reached.');
    this.nit = nit;
    this.iterations = nit;
    this.nfev = init.nfev ?? 0;
    if (init.njev !== undefined) this.njev = init.njev;
    if (init.nhev !== undefined) this.nhev = init.nhev;
    if (init.jac !== undefined) this.jac = init.jac;
    if (init.hess !== undefined) this.hess = init.hess;
    if (init.hessInv !== undefined) this.hessInv = init.hessInv;
    if (init.maxcv !== undefined) this.maxcv = init.maxcv;
    if (init.cost !== undefined) this.cost = init.cost;
    if (init.residuals !== undefined) this.residuals = init.residuals;
    if (init.optimality !== undefined) this.optimality = init.optimality;
    if (init.activeMask !== undefined) this.activeMask = init.activeMask;
    if (init.unboundedSol !== undefined) this.unboundedSol = init.unboundedSol;
    if (init.lagrangeMultipliers !== undefined) this.lagrangeMultipliers = init.lagrangeMultipliers;
    if (init.method !== undefined) this.method = init.method;
  }
}

/** Initializer fields for {@link RootResults}. */
export interface RootResultsInit {
  /** Estimated root location. */
  root: number;
  /** Number of iterations performed. */
  iterations: number;
  /** Number of function evaluations performed. */
  functionCalls: number;
  /** Whether the root finder converged within tolerance. */
  converged: boolean;
  /** Human-readable termination flag (`'converged'`, `'convergence error'`, etc.). */
  flag?: string;
  /** Name of the scalar root-finding method used. */
  method?: string;
}

/**
 * Result object for scalar root-finding routines, matching `scipy.optimize.RootResults`.
 */
export class RootResults {
  /** Estimated root location. */
  readonly root: number;
  /** Number of iterations needed to find the root. */
  readonly iterations: number;
  /** Number of times the function was evaluated. */
  readonly functionCalls: number;
  /** True if the routine converged. */
  readonly converged: boolean;
  /** Description of the cause of termination. */
  readonly flag: string;
  /** Scalar root-finding method name. */
  readonly method: string;

  /**
   * Construct a {@link RootResults} object.
   *
   * @param init - Scalar root result fields.
   */
  constructor(init: RootResultsInit) {
    this.root = init.root;
    this.iterations = init.iterations;
    this.functionCalls = init.functionCalls;
    this.converged = init.converged;
    this.flag = init.flag ?? (init.converged ? 'converged' : 'convergence error');
    this.method = init.method ?? '';
  }
}

/**
 * Constraint object in SciPy `minimize` style:
 * - `'eq'`: `fun(x) = 0`
 * - `'ineq'`: `fun(x) >= 0` (non-negative convention matching `scipy.optimize.minimize`)
 */
export interface SciPyConstraint {
  /** `'eq'` for `fun(x) = 0`, `'ineq'` for `fun(x) >= 0`. */
  type: 'eq' | 'ineq';
  /** Constraint function returning a scalar or vector of constraint values. */
  fun: (x: number[]) => number | number[];
  /** Optional analytic Jacobian of `fun` (`number[]` for scalar constraint, `number[][]` for vector). */
  jac?: (x: number[]) => number[] | number[][];
}
