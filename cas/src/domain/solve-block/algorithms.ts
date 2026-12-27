/**
 * The algorithms of a solve block, on plain number vectors: equations and least-squares
 * compromises (Mathcad `Find`, `Minerr`) and constrained extrema (`Minimize`, `Maximize`).
 *
 * @packageDocumentation
 */

import { NumericError } from '@danielsimonjr/mathts-core/internal';
import { lstsq } from '@danielsimonjr/mathts-matrix';
import { linprog } from '../../../../functions/src/typed/numeric/other.js';
import { fmincon } from '../../../../functions/src/numeric/optimize/constrained-solvers.js';
import {
  leastSquaresNonlinear,
  lsqlin,
} from '../../../../functions/src/numeric/optimize/least-squares.js';
import { fminCg, fminunc } from '../../../../functions/src/numeric/optimize/unconstrained.js';
import {
  matTVec,
  norm2,
  vecDot,
  vecNormInf,
} from '../../../../functions/src/numeric/optimize/validation.js';
import { numericJacobian } from '../../../../functions/src/numeric/root-finding/numeric-jacobian.js';

/**
 * Algorithms of a solve block. `'auto'` takes Levenberg-Marquardt for equations and least squares,
 * quasi-Newton for an unconstrained extremum and SQP when there are constraints. `'interior-point'`
 * and `'sqp'` take every kind of constraint (the KNITRO algorithms of Mathcad), and `'linear'`
 * needs a problem that is linear in the unknowns.
 */
export type SolveBlockMethod =
  | 'auto'
  | 'levenberg-marquardt'
  | 'conjugate-gradient'
  | 'quasi-newton'
  | 'linear'
  | 'sqp'
  | 'interior-point';

/** The method names, for validation. */
export const SOLVE_BLOCK_METHODS: ReadonlySet<string> = new Set<SolveBlockMethod>([
  'auto',
  'levenberg-marquardt',
  'conjugate-gradient',
  'quasi-newton',
  'linear',
  'sqp',
  'interior-point',
]);

type VectorFunction = (x: number[]) => number[];

/** A block in numbers: `equations(x) = 0` and `inequalities(x) <= 0` from the start `x0`. */
export interface NumericBlock {
  readonly equations: VectorFunction;
  readonly inequalities: VectorFunction;
  readonly equationCount: number;
  readonly inequalityCount: number;
  /** Analytic Jacobian of `equations`. */
  readonly jacobian?: (x: number[]) => number[][];
  readonly x0: readonly number[];
}

/** Tolerances and limits of one run. */
export interface SolveLimits {
  readonly tol: number;
  readonly ctol: number;
  readonly maxIter: number;
}

/** What an algorithm returns. */
export interface NumericSolution {
  readonly x: number[];
  readonly iterations: number;
  readonly method: SolveBlockMethod;
  /** Whether the stopping test of the algorithm passed. */
  readonly converged: boolean;
}

/** The largest violation of the inequalities, `0` when all hold. */
export function inequalityViolation(block: NumericBlock, x: readonly number[]): number {
  return block.inequalityCount === 0
    ? 0
    : block.inequalities([...x]).reduce((m, g) => Math.max(m, g), 0);
}

/** One scalar function per component, which share the last evaluation. */
function components(f: VectorFunction, count: number): ((x: number[]) => number)[] {
  let at: number[] | undefined;
  let value: number[] = [];
  return Array.from({ length: count }, (_, i) => (x: number[]) => {
    if (at === undefined || at.some((v, j) => v !== x[j])) {
      value = f(x);
      at = [...x];
    }
    return value[i];
  });
}

/** The equations, with the violated part of each inequality as another equation. */
function stacked(block: NumericBlock): { residual: VectorFunction; jacobian: VectorJacobian } {
  const residual: VectorFunction = (x) =>
    block.inequalityCount === 0
      ? block.equations(x)
      : [...block.equations(x), ...block.inequalities(x).map((g) => Math.max(g, 0))];
  const jacobian: VectorJacobian = (x) => {
    const top =
      block.equationCount === 0 ? [] : (block.jacobian?.(x) ?? numericJacobian(block.equations, x));
    if (block.inequalityCount === 0) return top;
    const g = block.inequalities(x);
    const below = numericJacobian(block.inequalities, x).map((row, i) =>
      g[i] > 0 ? row : row.map(() => 0)
    );
    return [...top, ...below];
  };
  return { residual, jacobian };
}

type VectorJacobian = (x: number[]) => number[][];

function levenbergMarquardtRun(block: NumericBlock, x0: readonly number[], limits: SolveLimits) {
  const { residual, jacobian } = stacked(block);
  const res = leastSquaresNonlinear(residual, x0, {
    jac: jacobian,
    ftol: limits.tol * limits.tol,
    xtol: limits.tol * 1e-2,
    gtol: limits.tol * 1e-2,
    maxNfev: limits.maxIter,
  });
  return { x: res.x, iterations: res.nit, converged: res.success };
}

/** `H(x) = A x + c` of a map that is linear in `x`; throws when it is not. */
function linearize(
  what: string,
  H: VectorFunction,
  x0: readonly number[]
): { A: number[][]; c: number[] } {
  const n = x0.length;
  const at0 = H([...x0]);
  const columns = x0.map((_, j) => {
    const x = [...x0];
    x[j] += 1;
    const step = x[j] - x0[j];
    return H(x).map((v, i) => (v - at0[i]) / step);
  });
  const A = at0.map((_, i) => columns.map((col) => col[i]));
  const c = at0.map((v, i) => v - vecDot(A[i], x0));
  const probe = x0.map((v, j) => v + (j % 2 === 0 ? 1.37 : -2.11) * (1 + j / n));
  H(probe).forEach((v, i) => {
    const terms = A[i].map((a, j) => a * probe[j]);
    const size = terms.reduce((s, t) => s + Math.abs(t), Math.abs(c[i]) + Math.abs(at0[i]));
    if (!(Math.abs(v - terms.reduce((s, t) => s + t, c[i])) <= 1e-9 * Math.max(size, 1))) {
      throw new RangeError(`solveBlock: the method 'linear' needs a linear problem (${what} ${i})`);
    }
  });
  return { A, c };
}

const negated = (v: readonly number[]): number[] => v.map((e) => -e);
const identity = (n: number): number[][] =>
  Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_v, j) => (i === j ? 1 : 0)));

function solveLinearBlock(block: NumericBlock, exact: boolean, limits: SolveLimits): number[] {
  const n = block.x0.length;
  const F = linearize('equation', block.equations, block.x0);
  if (block.inequalityCount === 0) return lstsq(F.A, negated(F.c)) as number[];
  const G = linearize('inequality', block.inequalities, block.x0);
  const options = { A: G.A, b: negated(G.c), x0: block.x0, maxIter: limits.maxIter };
  // An exact solution need not be unique: take the feasible one that is nearest to the guess.
  return exact
    ? lsqlin(identity(n), block.x0, { ...options, Aeq: F.A, beq: negated(F.c) }).x
    : lsqlin(F.A, negated(F.c), options).x;
}

/** Half the sum of squares of the stacked residual, with its gradient. */
function squares(block: NumericBlock): {
  value: (x: number[]) => number;
  gradient: VectorFunction;
} {
  const { residual, jacobian } = stacked(block);
  return {
    value: (x) => {
      const r = residual(x);
      return 0.5 * vecDot(r, r);
    },
    gradient: (x) => matTVec(jacobian(x), residual(x)),
  };
}

function descend(
  block: NumericBlock,
  method: 'conjugate-gradient' | 'quasi-newton',
  limits: SolveLimits
): NumericSolution {
  const { value, gradient } = squares(block);
  const stop = limits.tol * 1e-3;
  let x: readonly number[] = block.x0;
  let iterations = 0;
  // A restart from the last point clears the memory of the directions after a failed line search.
  for (let round = 0; round < 6; round++) {
    const res =
      method === 'conjugate-gradient'
        ? fminCg(value, x, { grad: gradient, gtol: stop, maxIter: limits.maxIter })
        : fminunc(value, x, { grad: gradient, tol: stop, maxIter: limits.maxIter });
    const better = value(res.x) < value([...x]);
    iterations += res.nit;
    if (better || round === 0) x = res.x;
    if (vecNormInf(gradient([...x])) <= stop || !better) break;
  }
  return { x: [...x], iterations, method, converged: vecNormInf(gradient([...x])) <= limits.tol };
}

function constrainedRun(
  block: NumericBlock,
  exact: boolean,
  method: 'sqp' | 'interior-point',
  limits: SolveLimits
): NumericSolution {
  const { equations, equationCount } = block;
  const ineq = components(block.inequalities, block.inequalityCount);
  const jac = block.jacobian ?? ((x: number[]) => numericJacobian(equations, x));
  const run = {
    algorithm: method,
    ineq,
    tol: Math.min(limits.tol, 1e-8) * 1e-3,
    maxIter: limits.maxIter,
  };
  const res = exact
    ? fmincon((x) => 0.5 * x.reduce((s, v, i) => s + (v - block.x0[i]) ** 2, 0), block.x0, {
        ...run,
        grad: (x) => x.map((v, i) => v - block.x0[i]),
        nonlcon: (x) => ({ ceq: equations(x), gradCeq: jac(x) }),
      })
    : fmincon(
        (x) => {
          const r = equations(x);
          return 0.5 * vecDot(r, r);
        },
        block.x0,
        {
          ...run,
          grad: (x) => (equationCount === 0 ? x.map(() => 0) : matTVec(jac(x), equations(x))),
        }
      );
  return { x: res.x, iterations: res.nit, method, converged: res.success };
}

/** Whether `x` meets the equations and the inequalities within `ctol`. */
export function meets(block: NumericBlock, x: readonly number[], ctol: number): boolean {
  const residual = vecNormInf(block.equations([...x]));
  return residual <= ctol && inequalityViolation(block, x) <= ctol;
}

/**
 * Look for a root inside the region when `first`, the root that the guess leads to, lies outside.
 * Deflation (Farrell, Birkisson and Funke 2015) multiplies the equations by `1 + 1/|x - root|^2`
 * for each root that is known, so that the same start leads to another one.
 */
function nextRoots(
  block: NumericBlock,
  first: number[],
  limits: SolveLimits
): NumericSolution | undefined {
  const known = [first];
  let iterations = 0;
  for (let k = 0; k < 8; k++) {
    if (norm2(block.equations([...known[k]])) > limits.ctol) return undefined;
    const equations: VectorFunction = (x) => {
      const factor = known.reduce((m, root) => {
        const d = x.reduce((s, v, i) => s + (v - root[i]) ** 2, 0);
        return m * (1 + 1 / Math.max(d, 1e-300));
      }, 1);
      return block.equations(x).map((v) => v * factor);
    };
    const deflated = { ...block, equations, jacobian: undefined, inequalityCount: 0 };
    let away: { x: number[]; iterations: number };
    try {
      away = levenbergMarquardtRun(deflated, block.x0, limits);
    } catch (error) {
      // The search left the domain of the equations: there is no other root to report.
      if (error instanceof TypeError) throw error;
      return undefined;
    }
    // The factor magnifies the rounding errors near the known roots, so finish without it.
    const { x } = levenbergMarquardtRun({ ...block, inequalityCount: 0 }, away.x, limits);
    iterations += away.iterations;
    if (meets(block, x, limits.ctol)) {
      return { x, iterations, method: 'levenberg-marquardt', converged: true };
    }
    known.push(x);
  }
  return undefined;
}

/**
 * Solve the equations of a block (`exact`), or minimize the sum of their squares, subject to the
 * inequalities. The caller checks the constraint tolerance.
 */
export function solveEquations(
  block: NumericBlock,
  method: SolveBlockMethod,
  exact: boolean,
  limits: SolveLimits
): NumericSolution {
  switch (method) {
    case 'linear':
      return { x: solveLinearBlock(block, exact, limits), iterations: 1, method, converged: true };
    case 'conjugate-gradient':
    case 'quasi-newton':
      return descend(block, method, limits);
    case 'levenberg-marquardt':
      return { ...levenbergMarquardtRun(block, block.x0, limits), method };
    case 'sqp':
    case 'interior-point':
      return constrainedRun(block, exact, method, limits);
    case 'auto': {
      const plain = levenbergMarquardtRun(
        { ...block, inequalityCount: 0, inequalities: () => [] },
        block.x0,
        limits
      );
      const inside = inequalityViolation(block, plain.x) <= limits.ctol;
      const done = exact ? meets(block, plain.x, limits.ctol) : inside;
      if (done || block.inequalityCount === 0) return { ...plain, method: 'levenberg-marquardt' };
      if (exact) {
        const hinged = levenbergMarquardtRun(block, block.x0, limits);
        if (meets(block, hinged.x, limits.ctol)) {
          return { ...hinged, method: 'levenberg-marquardt' };
        }
      }
      const run = constrainedRun(block, exact, 'sqp', limits);
      if (!exact || meets(block, run.x, limits.ctol)) return run;
      return nextRoots(block, plain.x, limits) ?? run;
    }
  }
}

/** An objective in numbers, to minimize, with the derivatives that the caller has. */
export interface NumericObjective {
  readonly value: (x: number[]) => number;
  readonly gradient?: (x: number[]) => number[];
  readonly hessian?: (x: number[]) => number[][];
}

/** Minimize an objective subject to the constraints of a block. */
export function minimizeObjective(
  objective: NumericObjective,
  block: NumericBlock,
  method: SolveBlockMethod,
  limits: SolveLimits
): NumericSolution {
  const constrained = block.equationCount + block.inequalityCount > 0;
  const { value, gradient, hessian } = objective;
  let chosen = method;
  if (method === 'auto') {
    chosen = constrained ? (hessian ? 'interior-point' : 'sqp') : 'quasi-newton';
  }
  if (chosen === 'levenberg-marquardt') {
    throw new TypeError(
      "solveBlock: 'levenberg-marquardt' solves find and minerr, not an extremum of an objective"
    );
  }
  if (hessian !== undefined && (chosen === 'sqp' || chosen === 'conjugate-gradient')) {
    throw new TypeError(`solveBlock: the method '${chosen}' does not use a Hessian`);
  }

  if (chosen === 'linear') {
    const c = linearize('objective', (x) => [value(x)], block.x0).A[0];
    const F = linearize('equation', block.equations, block.x0);
    const G = linearize('inequality', block.inequalities, block.x0);
    const lp = linprog(c, {
      bounds: c.map(() => [null, null] as const),
      ...(G.A.length > 0 ? { A_ub: G.A, b_ub: negated(G.c) } : {}),
      ...(F.A.length > 0 ? { A_eq: F.A, b_eq: negated(F.c) } : {}),
    });
    if (!lp.success) {
      throw new NumericError({
        reason: 'convergence',
        fn: 'solveBlock',
        message: `solveBlock: the linear program is ${lp.status}`,
      });
    }
    return { x: lp.x, iterations: 1, method: chosen, converged: true };
  }

  if (chosen === 'conjugate-gradient' || chosen === 'quasi-newton') {
    if (constrained) {
      throw new TypeError(
        `solveBlock: the method '${chosen}' takes no constraints; use 'sqp' or 'interior-point'`
      );
    }
    const run = { grad: gradient, tol: limits.tol, maxIter: limits.maxIter };
    const res =
      chosen === 'conjugate-gradient'
        ? fminCg(value, block.x0, run)
        : fminunc(value, block.x0, { ...run, hess: hessian });
    // The line search stops at the rounding level of a gradient by differences.
    const slope = vecNormInf(gradient?.(res.x) ?? numericJacobian((x) => [value(x)], res.x)[0]);
    return {
      x: res.x,
      iterations: res.nit,
      method: chosen,
      converged: res.success || slope <= 1e-5 * (1 + Math.abs(value(res.x))),
    };
  }

  const jac = block.jacobian;
  const res = fmincon(value, block.x0, {
    algorithm: chosen === 'interior-point' ? 'interior-point' : 'sqp',
    grad: gradient,
    hess: hessian,
    tol: Math.min(limits.tol, 1e-8) * 1e-2,
    maxIter: limits.maxIter,
    ineq: components(block.inequalities, block.inequalityCount),
    ...(block.equationCount === 0
      ? {}
      : jac === undefined
        ? { eq: components(block.equations, block.equationCount) }
        : { nonlcon: (x: number[]) => ({ ceq: block.equations(x), gradCeq: jac(x) }) }),
  });
  return { x: res.x, iterations: res.nit, method: chosen, converged: res.success };
}

/** The 2-norm of the equations at `x`. */
export const residualNorm = (block: NumericBlock, x: readonly number[]): number =>
  norm2(block.equations([...x]));
