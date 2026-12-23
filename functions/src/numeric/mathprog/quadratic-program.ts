/**
 * Convex quadratic programming front end behind `quadprog`.
 *
 * @packageDocumentation
 */

import { assertKnownOptions } from '../optimize/validation.js';
import { smallestEigenvalue } from './cones.js';
import { solveConicProgram } from './conic-solver.js';
import {
  readLinearConstraints,
  readProgramVector,
  readSymmetricMatrix,
  type LinearConstraintFields,
  type ProgramVector,
} from './program-inputs.js';
import {
  solveQpActiveSet,
  type ProgramMultipliers,
  type QuadraticSolution,
} from './qp-active-set.js';
import { OptimWarmStart } from './warm-start.js';

/** Options form of `quadprog`: the constraints and the solver settings. */
export interface QuadprogOptions extends LinearConstraintFields {
  /** Start point, or the warm start of an earlier solve; its active constraints are tried first. */
  x0?: ProgramVector | OptimWarmStart | null;
  /** `'active-set'` (default, exact active set) or `'interior-point'`. */
  algorithm?: 'active-set' | 'interior-point';
  /** Relative tolerance of the interior-point algorithm (default `1e-9`). */
  tol?: number;
  /** Iteration limit. */
  maxIter?: number;
}

/** Result of the options form of `quadprog`. */
export interface QuadprogResult {
  /** The minimizer (`NaN` entries when there is none). */
  x: number[];
  /** Objective value `½ xᵀH x + fᵀx`. */
  fun: number;
  /** Whether `x` is the solution. */
  success: boolean;
  /** Why the solver ended. */
  status: 'optimal' | 'infeasible' | 'unbounded' | 'nonconvex' | 'iteration-limit';
  /** MATLAB exit flag: 1 solved, 0 iteration limit, -2 infeasible, -3 unbounded, -6 nonconvex. */
  exitflag: number;
  /** Multipliers: `H x + f + Aᵀ·ineqlin + Aeqᵀ·eqlin - lower + upper = 0`. */
  lambda: ProgramMultipliers;
  /** Iterations. */
  nit: number;
  /** Algorithm that ran. */
  algorithm: 'active-set' | 'interior-point';
  /** Present when `x0` was a warm start: the start for the next related problem. */
  warmStart?: OptimWarmStart;
}

const QUADPROG_ALLOWED = new Set([
  'A',
  'b',
  'Aeq',
  'beq',
  'lb',
  'ub',
  'x0',
  'algorithm',
  'tol',
  'maxIter',
]);

const EXIT_FLAGS: Record<QuadprogResult['status'], number> = {
  optimal: 1,
  'iteration-limit': 0,
  infeasible: -2,
  unbounded: -3,
  nonconvex: -6,
};

/**
 * Solve a convex quadratic program given as an options record.
 *
 * @param H - Symmetric Hessian.
 * @param f - Linear term.
 * @param opts - Constraints and solver settings.
 * @returns Solution, status and multipliers.
 */
export function solveQuadprog(H: unknown, f: unknown, opts: QuadprogOptions = {}): QuadprogResult {
  const fn = 'quadprog';
  assertKnownOptions(fn, opts, QUADPROG_ALLOWED);
  const c = readProgramVector(fn, f, 'f');
  const n = c.length;
  const Hs = readSymmetricMatrix(fn, H, 'H', n);
  const cons = readLinearConstraints(fn, n, opts);
  const warm = opts.x0 instanceof OptimWarmStart ? opts.x0 : undefined;
  const settings = { ...warm?.options, ...opts };
  const algorithm = settings.algorithm ?? 'active-set';
  if (algorithm !== 'active-set' && algorithm !== 'interior-point') {
    throw new TypeError(`${fn}: unknown algorithm "${String(algorithm)}"`);
  }
  const x0 = warm
    ? warm.x
    : opts.x0 === undefined || opts.x0 === null || (Array.isArray(opts.x0) && opts.x0.length === 0)
      ? undefined
      : readProgramVector(fn, opts.x0, 'x0', { length: n });
  if (x0 && x0.length !== n) throw new RangeError(`${fn}: x0 must have ${n} entries`);

  const r =
    algorithm === 'active-set'
      ? solveQpActiveSet({ H: Hs, f: c, ...cons }, { x0, maxIter: settings.maxIter })
      : interiorPointQp(Hs, c, cons, settings);
  const success = r.status === 'optimal';
  return {
    x: r.x,
    fun: r.fun,
    success,
    status: r.status,
    exitflag: EXIT_FLAGS[r.status],
    lambda: r.lambda,
    nit: r.iterations,
    algorithm,
    ...(warm ? { warmStart: new OptimWarmStart(success ? r.x : warm.x, warm.options) } : {}),
  };
}

/** Quadratic (or linear, with `H = null`) program by the homogeneous interior-point method. */
export function interiorPointQp(
  H: readonly (readonly number[])[] | null,
  f: readonly number[],
  cons: ReturnType<typeof readLinearConstraints>,
  opts: { tol?: number; maxIter?: number }
): QuadraticSolution {
  const n = f.length;
  const rows: number[][] = [...cons.Aeq];
  const rhs: number[] = [...cons.beq];
  const targets: { group: keyof ProgramMultipliers; index: number }[] = cons.Aeq.map(
    (_, index) => ({ group: 'eqlin', index })
  );
  const push = (row: number[], r: number, group: keyof ProgramMultipliers, index: number): void => {
    rows.push(row);
    rhs.push(r);
    targets.push({ group, index });
  };
  const unit = (j: number, v: number): number[] =>
    Array.from({ length: n }, (_, k) => (k === j ? v : 0));
  cons.A.forEach((row, i) => {
    if (cons.b[i] !== Infinity) push(row, cons.b[i], 'ineqlin', i);
  });
  for (let j = 0; j < n; j++) {
    if (cons.lb[j] !== -Infinity) push(unit(j, -1), -cons.lb[j], 'lower', j);
    if (cons.ub[j] !== Infinity) push(unit(j, 1), cons.ub[j], 'upper', j);
  }
  const lambda: ProgramMultipliers = {
    ineqlin: cons.A.map(() => 0),
    eqlin: cons.Aeq.map(() => 0),
    lower: new Array<number>(n).fill(0),
    upper: new Array<number>(n).fill(0),
  };
  if (H) {
    let big = 0;
    for (const row of H) for (const v of row) big = Math.max(big, Math.abs(v));
    if (big > 0 && smallestEigenvalue(H) < -1e-9 * big) {
      return { status: 'nonconvex', x: f.map(() => NaN), fun: NaN, lambda, iterations: 0 };
    }
  }
  const r = solveConicProgram(
    {
      q: f,
      ...(H ? { P: H } : {}),
      A: rows,
      b: rhs,
      cones: [
        { kind: 'zero', dim: cons.Aeq.length },
        { kind: 'nonneg', dim: rows.length - cons.Aeq.length },
      ],
    },
    opts
  );
  if (r.status === 'optimal') targets.forEach((t, i) => (lambda[t.group][t.index] = r.z[i]));
  else for (const g of Object.values(lambda)) g.fill(NaN);
  return {
    status: r.status,
    x: r.status === 'optimal' ? r.x : f.map(() => NaN),
    fun: r.status === 'iteration-limit' ? NaN : r.primalObjective,
    lambda,
    iterations: r.iterations,
  };
}
