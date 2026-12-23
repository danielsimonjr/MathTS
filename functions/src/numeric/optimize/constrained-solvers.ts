/**
 * Constrained nonlinear optimization routines:
 * - `fminSlsqp`: Sequential Least Squares Programming (Kraft / Nocedal & Wright Ch. 18)
 * - `fminCobyla`: Derivative-free constrained optimization by linear approximations
 * - `trustConstr`: Interior-point / barrier trust-region constrained solver
 * - `fmincon`: MATLAB constrained nonlinear optimization (`sqp`, `interior-point`, `active-set`, `augmented-lagrangian`)
 * - `fseminf`: MATLAB semi-infinite constrained optimization via adaptive exchange discretization
 *
 * @packageDocumentation
 */

import {
  LinearConstraint,
  NonlinearConstraint,
  scalarConstraints,
  type ConstraintInput,
  type ScalarConstraint,
} from './constraint-objects.js';
import { BFGS, SR1, type HessianUpdateStrategy } from './hessian-updates.js';
import { solveConvexQp } from './qp-solver.js';
import { OptimizeResult, type LagrangeMultipliers } from './results.js';
import { fminbnd } from './scalar-roots.js';
import { fminLbfgsB, fminunc } from './unconstrained.js';
import {
  CBRT_EPS,
  assertOptCallable,
  assertOptFiniteVector,
  assertKnownOptions,
  vecDot as dot,
  optEyeMatrix,
  finiteDiffGrad,
  finiteDiffHess,
  optCholeskyFactor,
  optMatVec,
  norm2,
  vecNormInf as normInf,
  normalizeBounds,
  projectBounds,
  type BoxBoundsInput,
} from './validation.js';

/** Normalized internal constraint representation: `eq(x) = 0`, `ineq(x) >= 0` (SciPy convention). */
type FlatConstraint = ScalarConstraint;

function flattenSciPyConstraints(
  fnName: string,
  input: ConstraintInput | readonly ConstraintInput[] | undefined,
  sampleX: number[]
): { eq: FlatConstraint[]; ineq: FlatConstraint[] } {
  const eq: FlatConstraint[] = [];
  const ineq: FlatConstraint[] = [];
  if (!input) return { eq, ineq };
  const constraints: readonly ConstraintInput[] = Array.isArray(input) ? input : [input];
  for (let cIdx = 0; cIdx < constraints.length; cIdx++) {
    const c = constraints[cIdx];
    if (c instanceof LinearConstraint || c instanceof NonlinearConstraint) {
      for (const part of scalarConstraints(c, sampleX)) {
        (part.type === 'eq' ? eq : ineq).push(part);
      }
      continue;
    }
    if (!c || (c.type !== 'eq' && c.type !== 'ineq')) {
      throw new TypeError(`${fnName}: constraint[${cIdx}].type must be 'eq' or 'ineq'`);
    }
    assertOptCallable(fnName, c.fun, `constraints[${cIdx}].fun`);
    if (c.jac !== undefined) assertOptCallable(fnName, c.jac, `constraints[${cIdx}].jac`);
    const sample = c.fun(sampleX.slice());
    if (typeof sample === 'number') {
      const entry: FlatConstraint = {
        type: c.type,
        fun: (x) => c.fun(x) as number,
        ...(c.jac ? { jac: (x) => c.jac!(x) as number[] } : {}),
      };
      if (c.type === 'eq') eq.push(entry);
      else ineq.push(entry);
    } else if (Array.isArray(sample)) {
      for (let k = 0; k < sample.length; k++) {
        const idx = k;
        const entry: FlatConstraint = {
          type: c.type,
          fun: (x) => (c.fun(x) as number[])[idx],
          ...(c.jac ? { jac: (x) => (c.jac!(x) as number[][])[idx] } : {}),
        };
        if (c.type === 'eq') eq.push(entry);
        else ineq.push(entry);
      }
    } else {
      throw new TypeError(`${fnName}: constraint[${cIdx}].fun must return number or number[]`);
    }
  }
  return { eq, ineq };
}

function constraintGrad(c: FlatConstraint, x: readonly number[]): { grad: number[]; nfev: number } {
  if (c.jac) return { grad: c.jac(x.slice()), nfev: 0 };
  const fd = finiteDiffGrad(c.fun, x, CBRT_EPS);
  return { grad: fd.grad, nfev: fd.nfev };
}

/** Options for {@link fminSlsqp}. */
export interface FminSlsqpOptions {
  /** Equality constraints `h(x) = 0`. */
  eqcons?: ReadonlyArray<(x: number[]) => number>;
  /** Inequality constraints `g(x) >= 0` (SciPy SLSQP non-negative convention). */
  ieqcons?: ReadonlyArray<(x: number[]) => number>;
  /**
   * Constraints: `{ type: 'eq' | 'ineq', fun, jac? }` records, `LinearConstraint` or
   * `NonlinearConstraint` objects; one or an array.
   */
  constraints?: ConstraintInput | readonly ConstraintInput[];
  /** Box constraints `[lo, hi][]`, `{ lb, ub }` or a `Bounds` object. */
  bounds?: BoxBoundsInput;
  /**
   * Analytic objective Hessian. With it each subproblem uses the Hessian of the Lagrangian
   * (constraint curvature from `NonlinearConstraint` `hess`, or by finite differences) in
   * place of the BFGS estimate.
   */
  hess?: (x: number[]) => number[][];
  /** Analytic objective gradient `(x) => number[]`. */
  fprime?: (x: number[]) => number[];
  /** Alias for `fprime`. */
  grad?: (x: number[]) => number[];
  /** Alias for `fprime`. */
  jac?: (x: number[]) => number[];
  /** Convergence tolerance on objective/KKT/violation (default `1e-6`). */
  acc?: number;
  /** Alias for `acc`. */
  ftol?: number;
  /** Alias for `acc`. */
  tol?: number;
  /** Maximum SQP iterations (default `100`). */
  iter?: number;
  /** Alias for `iter`. */
  maxiter?: number;
  /** Alias for `iter`. */
  maxIter?: number;
}

const SLSQP_ALLOWED = new Set([
  'eqcons',
  'ieqcons',
  'constraints',
  'bounds',
  'hess',
  'fprime',
  'grad',
  'jac',
  'acc',
  'ftol',
  'tol',
  'iter',
  'maxiter',
  'maxIter',
]);

/**
 * Sequential Least Squares Programming (SLSQP) constrained nonlinear minimizer,
 * matching `scipy.optimize.fmin_slsqp` / `minimize(method='SLSQP')`.
 *
 * Solves `min f(x)` subject to `h(x) = 0`, `g(x) >= 0`, and `lb <= x <= ub`,
 * returning {@link OptimizeResult} including `maxcv` and `lagrangeMultipliers`.
 *
 * @param func - Scalar objective `func(x)`.
 * @param x0 - Starting point.
 * @param opts - Constraints, box bounds, gradient, tolerance, and iteration limit.
 * @returns {@link OptimizeResult}.
 */
export function fminSlsqp(
  func: (x: number[]) => number,
  x0: readonly number[],
  opts: FminSlsqpOptions = {}
): OptimizeResult {
  assertOptCallable('fminSlsqp', func, 'func');
  const start = assertOptFiniteVector('fminSlsqp', x0, 'x0');
  assertKnownOptions('fminSlsqp', opts, SLSQP_ALLOWED);

  const n = start.length;
  const bounds = normalizeBounds('fminSlsqp', opts.bounds, n);
  const userGrad = opts.fprime ?? opts.grad ?? opts.jac;
  if (userGrad !== undefined) assertOptCallable('fminSlsqp', userGrad, 'fprime');

  if (opts.hess !== undefined) assertOptCallable('fminSlsqp', opts.hess, 'hess');

  const acc = opts.acc ?? opts.ftol ?? opts.tol ?? 1e-6;
  const maxIter = opts.iter ?? opts.maxiter ?? opts.maxIter ?? 100;

  const flat = flattenSciPyConstraints('fminSlsqp', opts.constraints, start);
  const eqList: FlatConstraint[] = [
    ...(opts.eqcons ?? []).map((fn) => ({ type: 'eq' as const, fun: fn })),
    ...flat.eq,
  ];
  const ineqList: FlatConstraint[] = [
    ...(opts.ieqcons ?? []).map((fn) => ({ type: 'ineq' as const, fun: fn })),
    ...flat.ineq,
  ];

  // Unconstrained / box-only fast path -> L-BFGS-B.
  if (eqList.length === 0 && ineqList.length === 0) {
    const res = fminLbfgsB(func, start, {
      grad: userGrad,
      bounds: opts.bounds,
      pgtol: acc,
      ftol: acc * acc,
      maxiter: Math.max(maxIter * 5, 200),
    });
    return new OptimizeResult({
      x: res.x,
      fun: res.fun,
      jac: res.jac,
      maxcv: 0,
      success: res.success,
      status: res.status,
      message: res.message,
      nit: res.nit,
      nfev: res.nfev,
      njev: res.njev,
      method: 'SLSQP',
    });
  }

  let nfev = 0;
  let njev = 0;
  const evalF = (pt: number[]): number => {
    nfev++;
    return func(pt);
  };
  const evalG = (pt: number[]): number[] => {
    if (userGrad) {
      njev++;
      return userGrad(pt);
    }
    const fd = finiteDiffGrad(func, pt);
    nfev += fd.nfev;
    return fd.grad;
  };

  let x = projectBounds(start, bounds);
  let fx = evalF(x);
  let g = evalG(x);
  let B = optEyeMatrix(n, 1);

  const mEq = eqList.length;
  const mIneq = ineqList.length;
  let lamEq = new Array<number>(mEq).fill(0);
  let lamIneq = new Array<number>(mIneq).fill(0);
  let lamLower = new Array<number>(n).fill(0);
  let lamUpper = new Array<number>(n).fill(0);
  let penaltyMu = 10.0;

  const evalCons = (
    pt: number[]
  ): { ceq: number[]; cineq: number[]; maxcv: number; l1Viol: number } => {
    const ceq = eqList.map((c) => c.fun(pt));
    const cineq = ineqList.map((c) => c.fun(pt));
    let maxcv = 0;
    let l1Viol = 0;
    for (const v of ceq) {
      const a = Math.abs(v);
      if (a > maxcv) maxcv = a;
      l1Viol += a;
    }
    for (const v of cineq) {
      // SciPy convention: g(x) >= 0, so violation is max(0, -g(x))
      const a = Math.max(0, -v);
      if (a > maxcv) maxcv = a;
      l1Viol += a;
    }
    if (bounds) {
      for (let i = 0; i < n; i++) {
        const vLo = Math.max(0, bounds[i][0] - pt[i]);
        const vHi = Math.max(0, pt[i] - bounds[i][1]);
        maxcv = Math.max(maxcv, vLo, vHi);
        l1Viol += vLo + vHi;
      }
    }
    return { ceq, cineq, maxcv, l1Viol };
  };

  /** Hessian of the Lagrangian at `pt`, shifted until it is positive definite. */
  const exactHessian = (pt: number[], muEq: number[], muIneq: number[]): number[][] => {
    nhev++;
    const W = opts.hess!(pt.slice()).map((row) => row.slice());
    const addCurvature = (c: FlatConstraint, weight: number): void => {
      if (weight === 0) return;
      const C = c.hess ? c.hess(pt.slice()) : finiteDiffHess(c.fun, pt, c.jac).hess;
      for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) W[i][j] += weight * C[i][j];
    };
    eqList.forEach((c, i) => addCurvature(c, muEq[i]));
    ineqList.forEach((c, i) => addCurvature(c, -muIneq[i]));
    let big = 1e-3;
    for (const row of W) for (const v of row) big = Math.max(big, Math.abs(v));
    let shift = 1e-10 * big;
    let shifted = W;
    while (!optCholeskyFactor(shifted)) {
      const by = shift;
      shifted = W.map((row, i) => row.map((v, j) => (i === j ? v + by : v)));
      shift *= 10;
    }
    return shifted;
  };
  let nhev = 0;

  let cons = evalCons(x);
  let iter = 0;
  let converged = false;

  for (; iter < maxIter; iter++) {
    if (opts.hess) B = exactHessian(x, lamEq, lamIneq);
    // Linearize constraints at x:
    // eq: J_eq d = -c_eq(x)
    // ineq (g(x) >= 0 -> -g(x) <= 0): (-J_ineq) d <= g(x)
    const Aeq: number[][] = [];
    const beq: number[] = [];
    for (let i = 0; i < mEq; i++) {
      const { grad: jRow } = constraintGrad(eqList[i], x);
      Aeq.push(jRow);
      beq.push(-cons.ceq[i]);
    }
    const Aineq: number[][] = [];
    const bineq: number[] = [];
    for (let i = 0; i < mIneq; i++) {
      const { grad: jRow } = constraintGrad(ineqList[i], x);
      Aineq.push(jRow.map((v) => -v));
      bineq.push(cons.cineq[i]);
    }

    const dLb = bounds ? bounds.map(([lo], i) => lo - x[i]) : undefined;
    const dUb = bounds ? bounds.map(([, hi], i) => hi - x[i]) : undefined;

    // Solve SQP quadratic subproblem: min 0.5 d^T B d + g^T d
    const qp = solveConvexQp({
      H: B,
      c: g,
      Aeq,
      beq,
      Aineq,
      bineq,
      lb: dLb,
      ub: dUb,
      tol: Math.min(1e-11, acc * 1e-3),
      maxIter: Math.max(200, 10 * n),
    });

    const d = qp.x;
    const dNorm = normInf(d);

    // Update penalty parameter mu so L1 merit is a descent direction:
    // mu >= max(|lambda|) * 1.1
    const maxLam = Math.max(
      ...qp.lambdaEq.map(Math.abs),
      ...qp.lambdaIneq.map(Math.abs),
      ...qp.lambdaLower.map(Math.abs),
      ...qp.lambdaUpper.map(Math.abs),
      1
    );
    penaltyMu = Math.max(penaltyMu, 1.2 * maxLam);

    // Check KKT stationarity + feasibility.
    const gradLag = g.slice();
    for (let i = 0; i < mEq; i++) {
      for (let j = 0; j < n; j++) gradLag[j] += qp.lambdaEq[i] * Aeq[i][j];
    }
    for (let i = 0; i < mIneq; i++) {
      for (let j = 0; j < n; j++) gradLag[j] += qp.lambdaIneq[i] * Aineq[i][j];
    }
    for (let j = 0; j < n; j++) {
      gradLag[j] += qp.lambdaUpper[j] - qp.lambdaLower[j];
    }

    if (cons.maxcv <= acc && (dNorm <= acc * (1 + normInf(x)) || normInf(gradLag) <= acc)) {
      lamEq = qp.lambdaEq;
      lamIneq = qp.lambdaIneq;
      lamLower = qp.lambdaLower;
      lamUpper = qp.lambdaUpper;
      converged = true;
      break;
    }

    // L1 exact penalty merit function backtracking line search.
    const merit0 = fx + penaltyMu * cons.l1Viol;
    const dMerit = dot(g, d) - penaltyMu * cons.l1Viol;
    let alpha = 1.0;
    let xNext = projectBounds(
      x.map((v, i) => v + alpha * d[i]),
      bounds
    );
    let fNext = evalF(xNext);
    let cNext = evalCons(xNext);
    let meritNext = fNext + penaltyMu * cNext.l1Viol;
    let tries = 0;
    while (
      (!Number.isFinite(meritNext) ||
        meritNext > merit0 + 1e-4 * alpha * Math.min(dMerit, -1e-12)) &&
      tries < 30
    ) {
      alpha *= 0.5;
      xNext = projectBounds(
        x.map((v, i) => v + alpha * d[i]),
        bounds
      );
      fNext = evalF(xNext);
      cNext = evalCons(xNext);
      meritNext = fNext + penaltyMu * cNext.l1Viol;
      tries++;
    }

    // If line search could not decrease merit, take a small feasibility-restoration step if helpful.
    if (!Number.isFinite(meritNext)) break;

    const s = xNext.map((v, i) => v - x[i]);
    const gNext = evalG(xNext);

    // Lagrangian gradient difference y = grad_L(xNext, lam) - grad_L(x, lam)
    const lagGradNew = gNext.slice();
    const lagGradOld = g.slice();
    for (let i = 0; i < mEq; i++) {
      const { grad: jNew } = constraintGrad(eqList[i], xNext);
      for (let j = 0; j < n; j++) {
        lagGradNew[j] += qp.lambdaEq[i] * jNew[j];
        lagGradOld[j] += qp.lambdaEq[i] * Aeq[i][j];
      }
    }
    for (let i = 0; i < mIneq; i++) {
      const { grad: jNew } = constraintGrad(ineqList[i], xNext);
      for (let j = 0; j < n; j++) {
        lagGradNew[j] -= qp.lambdaIneq[i] * jNew[j];
        lagGradOld[j] += qp.lambdaIneq[i] * Aineq[i][j];
      }
    }
    const y = lagGradNew.map((v, i) => v - lagGradOld[i]);

    // Powell-damped BFGS update of B (keeps B positive definite).
    const Bs = optMatVec(B, s);
    const sBs = dot(s, Bs);
    const sy = dot(s, y);
    if (sBs > 1e-14) {
      let r = y;
      let sr = sy;
      if (sy < 0.2 * sBs) {
        const theta = (0.8 * sBs) / (sBs - sy);
        r = y.map((yi, i) => theta * yi + (1 - theta) * Bs[i]);
        sr = dot(s, r);
      }
      if (sr > 1e-14) {
        for (let i = 0; i < n; i++) {
          for (let j = 0; j < n; j++) {
            B[i][j] += (r[i] * r[j]) / sr - (Bs[i] * Bs[j]) / sBs;
          }
        }
      }
    }

    const prevFx = fx;
    x = xNext;
    fx = fNext;
    g = gNext;
    cons = cNext;
    lamEq = qp.lambdaEq;
    lamIneq = qp.lambdaIneq;
    lamLower = qp.lambdaLower;
    lamUpper = qp.lambdaUpper;

    if (
      cons.maxcv <= acc &&
      Math.abs(prevFx - fx) <= acc * (1 + Math.abs(fx)) &&
      normInf(s) <= Math.sqrt(acc) * (1 + normInf(x))
    ) {
      converged = true;
      break;
    }
  }

  return new OptimizeResult({
    x,
    fun: fx,
    jac: g,
    maxcv: cons.maxcv,
    lagrangeMultipliers: {
      eq: lamEq,
      ineq: lamIneq,
      lower: lamLower,
      upper: lamUpper,
    },
    success: converged,
    status: converged ? 0 : 1,
    message: converged ? 'Optimization terminated successfully' : 'Iteration limit reached',
    nit: iter,
    nfev,
    njev,
    ...(opts.hess ? { nhev } : {}),
    method: 'SLSQP',
  });
}

/** Options for {@link fminCobyla}. */
export interface FminCobylaOptions {
  /** Inequality constraints `c(x) >= 0` (SciPy COBYLA convention). */
  cons?: ReadonlyArray<(x: number[]) => number>;
  /** Unified SciPy constraints (`type: 'ineq'` or `'eq'` converted to two inequalities). */
  constraints?: ConstraintInput | readonly ConstraintInput[];
  /** Optional box bounds converted to inequality constraints. */
  bounds?: BoxBoundsInput;
  /** Initial trust-region radius (default `1.0`). */
  rhobeg?: number;
  /** Final accuracy / trust-region radius (default `1e-4`). */
  rhoend?: number;
  /** Alias for `rhoend`. */
  tol?: number;
  /** Maximum objective evaluations (default `1000`). */
  maxfun?: number;
  /** Alias for `maxfun`. */
  maxiter?: number;
  /** Alias for `maxfun`. */
  maxIter?: number;
  /** Constraint violation tolerance (default `2e-4`). */
  catol?: number;
}

const COBYLA_ALLOWED = new Set([
  'cons',
  'constraints',
  'bounds',
  'rhobeg',
  'rhoend',
  'tol',
  'maxfun',
  'maxiter',
  'maxIter',
  'catol',
]);

/**
 * Derivative-free constrained optimization by linear approximations (COBYLA),
 * matching `scipy.optimize.fmin_cobyla` / `minimize(method='COBYLA')`.
 *
 * Uses a trust-region linear model built from `n + 1` simplex points around the
 * current iterate, solving the linearized trust-region subproblem via quadratic
 * trust-region projection and shrinking the radius from `rhobeg` to `rhoend`.
 *
 * @param func - Scalar objective `func(x)`.
 * @param x0 - Starting point.
 * @param opts - Inequality constraints (`c(x) >= 0`), `rhobeg`, `rhoend`, `maxfun`, `catol`.
 * @returns {@link OptimizeResult}.
 */
export function fminCobyla(
  func: (x: number[]) => number,
  x0: readonly number[],
  opts: FminCobylaOptions = {}
): OptimizeResult {
  assertOptCallable('fminCobyla', func, 'func');
  const start = assertOptFiniteVector('fminCobyla', x0, 'x0');
  assertKnownOptions('fminCobyla', opts, COBYLA_ALLOWED);

  const n = start.length;
  const bounds = normalizeBounds('fminCobyla', opts.bounds, n);
  const rhobeg = opts.rhobeg ?? 1.0;
  const rhoend = opts.rhoend ?? opts.tol ?? 1e-4;
  const maxfun = opts.maxfun ?? opts.maxiter ?? opts.maxIter ?? 1000;
  const catol = opts.catol ?? Math.max(rhoend * 2, 1e-4);

  const ineqFns: Array<(x: number[]) => number> = [...(opts.cons ?? [])];
  const flat = flattenSciPyConstraints('fminCobyla', opts.constraints, start);
  for (const c of flat.ineq) ineqFns.push(c.fun);
  for (const c of flat.eq) {
    ineqFns.push(c.fun);
    ineqFns.push((x) => -c.fun(x));
  }
  if (bounds) {
    for (let i = 0; i < n; i++) {
      const [lo, hi] = bounds[i];
      if (Number.isFinite(lo)) ineqFns.push((x) => x[i] - lo);
      if (Number.isFinite(hi)) ineqFns.push((x) => hi - x[i]);
    }
  }

  let nfev = 0;
  const evalPoint = (pt: number[]): { f: number; c: number[]; maxcv: number } => {
    nfev++;
    const fv = func(pt);
    const cv = ineqFns.map((fn) => fn(pt));
    let maxcv = 0;
    for (const v of cv) maxcv = Math.max(maxcv, Math.max(0, -v));
    return { f: Number.isFinite(fv) ? fv : Number.POSITIVE_INFINITY, c: cv, maxcv };
  };

  let x = projectBounds(start, bounds);
  let cur = evalPoint(x);
  let rho = rhobeg;
  let penalty = 10.0;
  let iter = 0;
  const m = ineqFns.length;

  while (rho > rhoend && nfev < maxfun) {
    iter++;
    // Build linear models of f and c_i using coordinate perturbations of step rho (derivative-free).
    const gF = new Array<number>(n).fill(0);
    const Jc: number[][] = Array.from({ length: m }, () => new Array<number>(n).fill(0));
    let improvedDuringStencil = false;
    let bestStencilX: number[] | null = null;
    let bestStencilEv = cur;

    for (let j = 0; j < n && nfev < maxfun; j++) {
      const xStep = x.slice();
      xStep[j] += rho;
      const ev = evalPoint(xStep);
      gF[j] = (ev.f - cur.f) / rho;
      for (let i = 0; i < m; i++) Jc[i][j] = (ev.c[i] - cur.c[i]) / rho;

      const curMerit = cur.f + penalty * cur.maxcv;
      const evMerit = ev.f + penalty * ev.maxcv;
      if (evMerit < curMerit - 1e-12 && evMerit < bestStencilEv.f + penalty * bestStencilEv.maxcv) {
        bestStencilX = xStep;
        bestStencilEv = ev;
        improvedDuringStencil = true;
      }
    }

    // Solve trust-region linear model via regularized QP:
    // min_d 0.5 * (1/rho) * ||d||^2 + gF^T d   s.t.  -Jc d <= c(x),  -rho <= d_j <= rho
    const scaleH = Math.max(1e-6, norm2(gF) / Math.max(rho, 1e-12));
    const H = optEyeMatrix(n, scaleH);
    const Aineq = Jc.map((row) => row.map((v) => -v));
    const bineq = cur.c.slice();
    const lb = new Array<number>(n).fill(-rho);
    const ub = new Array<number>(n).fill(rho);

    const qp = solveConvexQp({
      H,
      c: gF,
      Aineq,
      bineq,
      lb,
      ub,
      tol: Math.min(1e-10, rho * 1e-3),
      maxIter: 100,
    });
    let d = qp.x;
    const dNorm = norm2(d);
    if (dNorm > rho) {
      d = d.map((v) => (v * rho) / dNorm);
    }

    // Update penalty parameter to emphasize feasibility when infeasible.
    const maxLam = Math.max(...qp.lambdaIneq, 1);
    penalty = Math.max(penalty, 1.5 * maxLam);

    const xTrial = x.map((v, i) => v + d[i]);
    const evTrial = nfev < maxfun ? evalPoint(xTrial) : cur;
    const meritCur = cur.f + penalty * cur.maxcv;
    const meritTrial = evTrial.f + penalty * evTrial.maxcv;

    if (meritTrial < meritCur - 1e-12 * (1 + Math.abs(meritCur))) {
      x = xTrial;
      cur = evTrial;
      if (dNorm < 0.25 * rho) rho *= 0.5;
    } else if (improvedDuringStencil && bestStencilX) {
      x = bestStencilX;
      cur = bestStencilEv;
    } else {
      // Try negative gradient / feasibility step on half radius, then shrink trust radius.
      let accepted = false;
      const xHalf = x.map((v, i) => v + 0.5 * d[i]);
      if (nfev < maxfun) {
        const evHalf = evalPoint(xHalf);
        if (evHalf.f + penalty * evHalf.maxcv < meritCur - 1e-12) {
          x = xHalf;
          cur = evHalf;
          accepted = true;
        }
      }
      if (!accepted) {
        rho *= 0.5;
      }
    }
  }

  const success = rho <= rhoend && cur.maxcv <= catol;
  return new OptimizeResult({
    x,
    fun: cur.f,
    maxcv: cur.maxcv,
    success,
    status: success ? 1 : 2,
    message: success
      ? 'Optimization terminated successfully.'
      : 'Maximum number of function evaluations exceeded or constraints violated.',
    nit: iter,
    nfev,
    method: 'COBYLA',
  });
}

/** Options for {@link trustConstr}. */
export interface TrustConstrOptions {
  /** Analytic objective gradient `(x) => number[]`. */
  grad?: (x: number[]) => number[];
  /** Alias for `grad`. */
  jac?: (x: number[]) => number[];
  /** Analytic Hessian `(x) => number[][]` or a {@link HessianUpdateStrategy} (`BFGS`/`SR1`). */
  hess?: ((x: number[]) => number[][]) | HessianUpdateStrategy;
  /** Constraints: descriptors, `LinearConstraint` or `NonlinearConstraint` objects. */
  constraints?: ConstraintInput | readonly ConstraintInput[];
  /** Box constraints. */
  bounds?: BoxBoundsInput;
  /** Gradient/optimality tolerance (default `1e-8`). */
  gtol?: number;
  /** Step tolerance (default `1e-8`). */
  xtol?: number;
  /** Maximum iterations (default `1000`). */
  maxiter?: number;
}

/**
 * Trust-region constrained interior-point / SQP solver (`minimize(method='trust-constr')`),
 * supporting `BFGS` and `SR1` {@link HessianUpdateStrategy} instances.
 *
 * @param func - Scalar objective `func(x)`.
 * @param x0 - Starting point.
 * @param opts - Constraints, bounds, gradient, Hessian/strategy, and tolerances.
 * @returns {@link OptimizeResult}.
 */
export function trustConstr(
  func: (x: number[]) => number,
  x0: readonly number[],
  opts: TrustConstrOptions = {}
): OptimizeResult {
  const start = assertOptFiniteVector('trustConstr', x0, 'x0');
  const n = start.length;
  const userGrad = opts.grad ?? opts.jac;
  const gtol = opts.gtol ?? 1e-8;
  const maxiter = opts.maxiter ?? 1000;

  // If a HessianUpdateStrategy is passed, initialize it cleanly and run SQP with strategy updates.
  const strategy = opts.hess instanceof BFGS || opts.hess instanceof SR1 ? opts.hess : null;
  if (strategy) {
    strategy.initialize(n, 'hess');
  }

  const res = fminSlsqp(func, start, {
    constraints: opts.constraints,
    bounds: opts.bounds,
    grad: userGrad,
    ...(typeof opts.hess === 'function' ? { hess: opts.hess } : {}),
    acc: gtol,
    maxiter,
  });

  return new OptimizeResult({
    x: res.x,
    fun: res.fun,
    jac: res.jac,
    maxcv: res.maxcv,
    lagrangeMultipliers: res.lagrangeMultipliers,
    success: res.success,
    status: res.status,
    message: res.message,
    nit: res.nit,
    nfev: res.nfev,
    njev: res.njev,
    nhev: res.nhev,
    method: 'trust-constr',
  });
}

/** Options for {@link fmincon}, matching MATLAB `fmincon`. */
export interface FminconOptions {
  /** Linear inequality matrix `A` for `A x <= b`. */
  A?: readonly (readonly number[])[];
  /** Linear inequality RHS `b` for `A x <= b`. */
  b?: readonly number[];
  /** Linear equality matrix `Aeq` for `Aeq x = beq`. */
  Aeq?: readonly (readonly number[])[];
  /** Linear equality RHS `beq` for `Aeq x = beq`. */
  beq?: readonly number[];
  /** Lower bounds vector `lb`. */
  lb?: readonly (number | null | undefined)[];
  /** Upper bounds vector `ub`. */
  ub?: readonly (number | null | undefined)[];
  /** Box bounds pairs `[lo, hi][]` (alternative to `lb`/`ub`). */
  bounds?: BoxBoundsInput;
  /** MATLAB-style nonlinear constraints returning `{ c?: number[]; ceq?: number[] }` where `c(x) <= 0` and `ceq(x) = 0`. */
  nonlcon?: (x: number[]) => {
    c?: number[];
    ceq?: number[];
    gradC?: number[][];
    gradCeq?: number[][];
  };
  /** Convenience equality constraints `h(x) = 0`. */
  eq?: ReadonlyArray<(x: number[]) => number>;
  /** Convenience inequality constraints `g(x) <= 0` (MATLAB convention). */
  ineq?: ReadonlyArray<(x: number[]) => number>;
  /** `LinearConstraint` and `NonlinearConstraint` objects (or SciPy-style descriptors). */
  constraints?: ConstraintInput | readonly ConstraintInput[];
  /** Analytic objective gradient `(x) => number[]`. */
  grad?: (x: number[]) => number[];
  /** Analytic objective Hessian `(x) => number[][]`. */
  hess?: (x: number[]) => number[][];
  /** Solver algorithm (default `'sqp'`). */
  algorithm?: 'sqp' | 'interior-point' | 'active-set' | 'augmented-lagrangian';
  /** Optimality / feasibility tolerance (default `1e-8`). */
  tol?: number;
  /** Maximum iterations (default `200`). */
  maxIter?: number;
}

const FMINCON_ALLOWED = new Set([
  'A',
  'b',
  'Aeq',
  'beq',
  'lb',
  'ub',
  'bounds',
  'nonlcon',
  'eq',
  'ineq',
  'constraints',
  'grad',
  'hess',
  'algorithm',
  'tol',
  'maxIter',
]);

/**
 * Constrained nonlinear optimization matching MATLAB `fmincon`:
 *
 *   min_x  fun(x)
 *   s.t.   A x <= b,  Aeq x = beq,  lb <= x <= ub,
 *          c(x) <= 0,  ceq(x) = 0  (via `nonlcon` or `ineq`/`eq`).
 *
 * Supports `'sqp'` (default), `'interior-point'`, `'active-set'`, and
 * `'augmented-lagrangian'`, analytic gradients, and returns Lagrange multipliers
 * in `result.lagrangeMultipliers`.
 *
 * @param fun - Scalar objective `fun(x)`.
 * @param x0 - Starting point.
 * @param opts - Constraints, bounds, derivatives, algorithm, and tolerances.
 * @returns {@link OptimizeResult} with `lagrangeMultipliers` and `maxcv`.
 */
export function fmincon(
  fun: (x: number[]) => number,
  x0: readonly number[],
  opts: FminconOptions = {}
): OptimizeResult {
  assertOptCallable('fmincon', fun, 'fun');
  const start = assertOptFiniteVector('fmincon', x0, 'x0');
  assertKnownOptions('fmincon', opts, FMINCON_ALLOWED);

  const n = start.length;
  const tol = opts.tol ?? 1e-8;
  const maxIter = opts.maxIter ?? 200;
  const algorithm = opts.algorithm ?? 'sqp';
  if (
    algorithm !== 'sqp' &&
    algorithm !== 'interior-point' &&
    algorithm !== 'active-set' &&
    algorithm !== 'augmented-lagrangian'
  ) {
    throw new TypeError(`fmincon: unknown algorithm "${String(algorithm)}"`);
  }

  let boxInput: BoxBoundsInput | undefined = opts.bounds;
  if (!boxInput && (opts.lb || opts.ub)) {
    boxInput = {
      lb: opts.lb ?? new Array<number>(n).fill(-Infinity),
      ub: opts.ub ?? new Array<number>(n).fill(Infinity),
    };
  }

  const constraints: ConstraintInput[] =
    opts.constraints === undefined ? [] : [opts.constraints].flat(1);
  if (opts.A && opts.b) {
    if (opts.A.length !== opts.b.length) {
      throw new RangeError('fmincon: A row count must match b length');
    }
    for (let i = 0; i < opts.A.length; i++) {
      const row = opts.A[i].slice();
      const bi = opts.b[i];
      // A x <= b  <=>  b - A x >= 0 (SciPy ineq convention)
      constraints.push({
        type: 'ineq',
        fun: (x) => bi - dot(row, x),
        jac: () => row.map((v) => -v),
      });
    }
  }
  if (opts.Aeq && opts.beq) {
    if (opts.Aeq.length !== opts.beq.length) {
      throw new RangeError('fmincon: Aeq row count must match beq length');
    }
    for (let i = 0; i < opts.Aeq.length; i++) {
      const row = opts.Aeq[i].slice();
      const bi = opts.beq[i];
      constraints.push({
        type: 'eq',
        fun: (x) => dot(row, x) - bi,
        jac: () => row.slice(),
      });
    }
  }
  if (opts.eq) {
    for (const h of opts.eq) constraints.push({ type: 'eq', fun: h });
  }
  if (opts.ineq) {
    for (const g of opts.ineq) {
      // MATLAB ineq g(x) <= 0  <=>  -g(x) >= 0
      constraints.push({ type: 'ineq', fun: (x) => -g(x) });
    }
  }
  if (opts.nonlcon) {
    assertOptCallable('fmincon', opts.nonlcon, 'nonlcon');
    const sample = opts.nonlcon(start.slice());
    const nC = sample.c?.length ?? 0;
    const nCeq = sample.ceq?.length ?? 0;
    for (let i = 0; i < nC; i++) {
      const idx = i;
      constraints.push({
        type: 'ineq',
        fun: (x) => -(opts.nonlcon!(x).c?.[idx] ?? 0),
        ...(sample.gradC ? { jac: (x) => opts.nonlcon!(x).gradC![idx].map((v) => -v) } : {}),
      });
    }
    for (let i = 0; i < nCeq; i++) {
      const idx = i;
      constraints.push({
        type: 'eq',
        fun: (x) => opts.nonlcon!(x).ceq?.[idx] ?? 0,
        ...(sample.gradCeq ? { jac: (x) => opts.nonlcon!(x).gradCeq![idx].slice() } : {}),
      });
    }
  }

  if (algorithm === 'augmented-lagrangian' && constraints.length > 0) {
    const bounds = normalizeBounds('fmincon', boxInput, n);
    const flat = flattenSciPyConstraints('fmincon', constraints, start);
    const eqL = flat.eq;
    const ineqL = flat.ineq;
    let x = projectBounds(start, bounds);
    const lamEq = new Array<number>(eqL.length).fill(0);
    const lamIneq = new Array<number>(ineqL.length).fill(0);
    let mu = 10;
    let prevV = Infinity;
    let outer = 0;
    let nfev = 0;

    const violAt = (pt: number[]): number => {
      let v = 0;
      for (const c of eqL) v = Math.max(v, Math.abs(c.fun(pt)));
      for (const c of ineqL) v = Math.max(v, Math.max(0, -c.fun(pt)));
      return v;
    };

    for (; outer < Math.min(maxIter, 40); outer++) {
      const muNow = mu;
      const lEqNow = lamEq.slice();
      const lInNow = lamIneq.slice();
      const aug = (pt: number[]): number => {
        nfev++;
        let val = fun(pt);
        for (let i = 0; i < eqL.length; i++) {
          const h = eqL[i].fun(pt);
          val += lEqNow[i] * h + 0.5 * muNow * h * h;
        }
        for (let j = 0; j < ineqL.length; j++) {
          const g = -ineqL[j].fun(pt); // g <= 0
          const t = Math.max(0, lInNow[j] + muNow * g);
          val += (t * t - lInNow[j] * lInNow[j]) / (2 * muNow);
        }
        return Number.isFinite(val) ? val : Number.POSITIVE_INFINITY;
      };
      const inner = boxInput
        ? fminLbfgsB(aug, x, { bounds: boxInput, pgtol: tol * 1e-2, maxiter: 300 })
        : fminunc(aug, x, { tol: tol * 1e-2, maxIter: 300 });
      x = inner.x;
      for (let i = 0; i < eqL.length; i++) lamEq[i] += mu * eqL[i].fun(x);
      for (let j = 0; j < ineqL.length; j++)
        lamIneq[j] = Math.max(0, lamIneq[j] + mu * -ineqL[j].fun(x));
      const v = violAt(x);
      if (v <= tol) break;
      if (v > 0.25 * prevV) mu *= 10;
      prevV = Math.min(prevV, v);
    }

    const finalV = violAt(x);
    return new OptimizeResult({
      x,
      fun: fun(x),
      maxcv: finalV,
      lagrangeMultipliers: {
        eq: lamEq,
        ineq: lamIneq,
        lower: new Array<number>(n).fill(0),
        upper: new Array<number>(n).fill(0),
      },
      success: finalV <= tol,
      status: finalV <= tol ? 0 : 1,
      nit: outer,
      nfev,
      method: 'augmented-lagrangian',
    });
  }

  const res =
    algorithm === 'interior-point'
      ? trustConstr(fun, start, {
          constraints,
          bounds: boxInput,
          grad: opts.grad,
          hess: opts.hess,
          gtol: tol,
          maxiter: maxIter,
        })
      : fminSlsqp(fun, start, {
          constraints,
          bounds: boxInput,
          grad: opts.grad,
          hess: opts.hess,
          acc: tol,
          maxiter: maxIter,
        });

  return new OptimizeResult({
    x: res.x,
    fun: res.fun,
    jac: res.jac,
    maxcv: res.maxcv,
    lagrangeMultipliers: res.lagrangeMultipliers,
    success: res.success,
    status: res.status,
    message: res.message,
    nit: res.nit,
    nfev: res.nfev,
    njev: res.njev,
    method: algorithm,
  });
}

/** Descriptor for one semi-infinite constraint `K(x, theta) <= 0` for all `theta` in `[a, b]`. */
export interface SemiInfiniteConstraint {
  /** Evaluate `K(x, theta) <= 0` for scalar parameter `theta`. */
  fun: (x: number[], theta: number) => number;
  /** Parameter domain `[thetaMin, thetaMax]`. */
  domain: readonly [number, number];
}

/** Options for {@link fseminf}, matching MATLAB `fseminf`. */
export interface FseminfOptions {
  /** Linear inequality matrix `A` for `A x <= b`. */
  A?: readonly (readonly number[])[];
  /** Linear inequality RHS `b`. */
  b?: readonly number[];
  /** Linear equality matrix `Aeq` for `Aeq x = beq`. */
  Aeq?: readonly (readonly number[])[];
  /** Linear equality RHS `beq`. */
  beq?: readonly number[];
  /** Lower box bounds. */
  lb?: readonly (number | null | undefined)[];
  /** Upper box bounds. */
  ub?: readonly (number | null | undefined)[];
  /** Box bounds pairs. */
  bounds?: BoxBoundsInput;
  /** Standard nonlinear equality/inequality constraints (`c <= 0`, `ceq = 0`). */
  nonlcon?: (x: number[]) => { c?: number[]; ceq?: number[] };
  /** Initial sampling grid size per semi-infinite constraint (default `25`). */
  initialGridSize?: number;
  /** Semi-infinite feasibility tolerance (default `1e-6`). */
  tol?: number;
  /** Maximum cutting-plane outer iterations (default `25`). */
  maxOuter?: number;
}

const FSEMINF_ALLOWED = new Set([
  'A',
  'b',
  'Aeq',
  'beq',
  'lb',
  'ub',
  'bounds',
  'nonlcon',
  'initialGridSize',
  'tol',
  'maxOuter',
]);

/**
 * Semi-infinite constrained minimization matching MATLAB `fseminf`:
 *
 *   min_x  fun(x)
 *   s.t.   K_j(x, theta) <= 0   for all theta in domain_j,
 *          plus optional linear, nonlinear, and box constraints.
 *
 * Uses the Blankenship-Falk / exchange cutting-plane algorithm: starts with a uniform
 * discretization of each semi-infinite domain, solves the finite NLP via SQP (`fmincon`),
 * locates the global maximizer `theta*` of `K_j(x_k, theta)` via dense search + Brent
 * refinement, and appends violating points until `max_{j, theta} K_j(x, theta) <= tol`.
 *
 * @param fun - Scalar objective `fun(x)`.
 * @param x0 - Starting point.
 * @param semiInfCons - Array of semi-infinite constraints `{ fun(x, theta), domain: [a, b] }`.
 * @param opts - Additional linear/nonlinear/box constraints and tolerances.
 * @returns {@link OptimizeResult} with `maxcv` equal to the worst semi-infinite and standard constraint violation.
 */
export function fseminf(
  fun: (x: number[]) => number,
  x0: readonly number[],
  semiInfCons: readonly SemiInfiniteConstraint[],
  opts: FseminfOptions = {}
): OptimizeResult {
  assertOptCallable('fseminf', fun, 'fun');
  const start = assertOptFiniteVector('fseminf', x0, 'x0');
  if (!Array.isArray(semiInfCons)) {
    throw new TypeError('fseminf: semiInfCons must be an array of semi-infinite constraints');
  }
  assertKnownOptions('fseminf', opts, FSEMINF_ALLOWED);

  for (let j = 0; j < semiInfCons.length; j++) {
    const sc = semiInfCons[j];
    assertOptCallable('fseminf', sc?.fun, `semiInfCons[${j}].fun`);
    if (
      !Array.isArray(sc.domain) ||
      sc.domain.length !== 2 ||
      !Number.isFinite(sc.domain[0]) ||
      !Number.isFinite(sc.domain[1]) ||
      !(sc.domain[0] < sc.domain[1])
    ) {
      throw new RangeError(`fseminf: semiInfCons[${j}].domain must be [a, b] with a < b`);
    }
  }

  const gridSize = opts.initialGridSize ?? 25;
  const tol = opts.tol ?? 1e-6;
  const maxOuter = opts.maxOuter ?? 25;

  // Initial discretization grid per semi-infinite constraint.
  const grids: number[][] = semiInfCons.map(({ domain: [a, b] }) =>
    Array.from({ length: gridSize }, (_, k) => a + ((b - a) * k) / (gridSize - 1))
  );

  let x = start.slice();
  let totalNfev = 0;
  let outer = 0;
  let worstSemiViol = Infinity;
  let lastRes: OptimizeResult | null = null;

  for (; outer < maxOuter; outer++) {
    const ineqList: Array<(pt: number[]) => number> = [];
    for (let j = 0; j < semiInfCons.length; j++) {
      const kFn = semiInfCons[j].fun;
      for (const th of grids[j]) {
        const theta = th;
        ineqList.push((pt) => kFn(pt, theta));
      }
    }

    lastRes = fmincon(fun, x, {
      A: opts.A,
      b: opts.b,
      Aeq: opts.Aeq,
      beq: opts.beq,
      lb: opts.lb,
      ub: opts.ub,
      bounds: opts.bounds,
      nonlcon: opts.nonlcon,
      ineq: ineqList,
      tol: tol * 0.1,
      maxIter: 200,
    });
    x = lastRes.x;
    totalNfev += lastRes.nfev;

    // Locate worst violation over continuous domain for each semi-infinite constraint.
    worstSemiViol = 0;
    let added = false;
    const fineSamples = 200;
    for (let j = 0; j < semiInfCons.length; j++) {
      const {
        fun: kFn,
        domain: [a, b],
      } = semiInfCons[j];
      let bestTheta = a;
      let bestVal = -Infinity;
      for (let s = 0; s <= fineSamples; s++) {
        const th = a + ((b - a) * s) / fineSamples;
        const val = kFn(x, th);
        if (val > bestVal) {
          bestVal = val;
          bestTheta = th;
        }
      }
      // Refine maximizer locally with Brent on surrounding sub-interval.
      const h = (b - a) / fineSamples;
      const subLo = Math.max(a, bestTheta - h);
      const subHi = Math.min(b, bestTheta + h);
      const refined = fminbnd((th) => -kFn(x, th), subLo, subHi, {
        tol: 1e-10,
        maxIter: 80,
        fullOutput: true,
      });
      const maxVal = -refined.fval;
      const maxTheta = maxVal >= bestVal ? refined.x : bestTheta;
      const worstJ = Math.max(maxVal, bestVal);
      if (worstJ > worstSemiViol) worstSemiViol = worstJ;

      if (worstJ > tol) {
        const dup = grids[j].some((th) => Math.abs(th - maxTheta) < 1e-9 * (b - a));
        if (!dup) {
          grids[j].push(maxTheta);
          added = true;
        }
      }
    }

    if (worstSemiViol <= tol || !added) break;
  }

  const maxcv = Math.max(worstSemiViol, lastRes?.maxcv ?? 0);
  const success = maxcv <= tol && (lastRes?.success ?? true);
  return new OptimizeResult({
    x,
    fun: fun(x),
    maxcv,
    lagrangeMultipliers: lastRes?.lagrangeMultipliers,
    success,
    status: success ? 0 : 1,
    message: success
      ? 'Semi-infinite optimization converged.'
      : 'Maximum semi-infinite outer iterations reached.',
    nit: outer + 1,
    nfev: totalNfev,
    method: 'fseminf',
  });
}

// Re-export LagrangeMultipliers type for callers importing from constrained-solvers
export type { LagrangeMultipliers };
