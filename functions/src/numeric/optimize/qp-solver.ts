/**
 * Convex quadratic programming (QP) solver used internally by `lsqlin`,
 * `fminSlsqp`, `fmincon`, `fseminf`, `find`, and `minerr`.
 *
 * Solves:
 *   min_x  0.5 * x^T H x + c^T x
 *   s.t.   Aeq x = beq
 *          Aineq x <= bineq
 *          lb <= x <= ub
 *
 * Uses exact KKT equality/active-set elimination via regularized Cholesky /
 * pivoted KKT solves with active-set working-set updates (Nocedal & Wright Ch. 16).
 *
 * @packageDocumentation
 */

import {
  choleskySolve,
  vecDot as dot,
  optMatVec,
  vecNormInf as normInf,
  optSolveLinear,
} from './validation.js';

/** Input problem for {@link solveConvexQp}. */
export interface ConvexQpProblem {
  /** Symmetric positive (semi-)definite Hessian `H` (`n x n`). */
  H: readonly (readonly number[])[];
  /** Linear cost vector `c` (`n`). */
  c: readonly number[];
  /** Equality constraint matrix `Aeq` (`mEq x n`). */
  Aeq?: readonly (readonly number[])[];
  /** Equality RHS `beq` (`mEq`). */
  beq?: readonly number[];
  /** Inequality constraint matrix `Aineq` (`mIneq x n`) for `Aineq x <= bineq`. */
  Aineq?: readonly (readonly number[])[];
  /** Inequality RHS `bineq` (`mIneq`). */
  bineq?: readonly number[];
  /** Optional lower bounds (`n`, `-Infinity` for unbounded). */
  lb?: readonly number[];
  /** Optional upper bounds (`n`, `+Infinity` for unbounded). */
  ub?: readonly number[];
  /** Optional initial guess `x0` (`n`). */
  x0?: readonly number[];
  /** Optimality / feasibility tolerance (default `1e-10`). */
  tol?: number;
  /** Maximum active-set iterations (default `200`). */
  maxIter?: number;
}

/** Result of {@link solveConvexQp}. */
export interface ConvexQpResult {
  /** Solution vector `x`. */
  x: number[];
  /** Objective value `0.5 x^T H x + c^T x`. */
  fun: number;
  /** Multipliers for equality constraints (`Aeq x = beq`). */
  lambdaEq: number[];
  /** Non-negative multipliers for inequality constraints (`Aineq x <= bineq`). */
  lambdaIneq: number[];
  /** Non-negative multipliers for lower bounds (`x >= lb`). */
  lambdaLower: number[];
  /** Non-negative multipliers for upper bounds (`x <= ub`). */
  lambdaUpper: number[];
  /** Maximum constraint violation at `x`. */
  maxViolation: number;
  /** Number of active-set iterations performed. */
  iterations: number;
  /** Whether KKT conditions were satisfied within tolerance. */
  converged: boolean;
}

/**
 * Solve equality-constrained KKT system:
 *   [ H   C^T ] [ x ] = [ -c ]
 *   [ C    0  ] [ y ]   [  d ]
 * Uses light diagonal regularization on `H` and `-eps` on the zero block if needed.
 */
function solveKkt(
  H: readonly (readonly number[])[],
  c: readonly number[],
  C: readonly (readonly number[])[],
  d: readonly number[]
): { x: number[]; lambda: number[] } | null {
  const n = c.length;
  const m = C.length;
  if (m === 0) {
    const negC = c.map((v) => -v);
    const chol = choleskySolve(H, negC);
    if (chol) return { x: chol, lambda: [] };
    for (const reg of [0, 1e-12, 1e-9, 1e-6]) {
      const Hreg = H.map((row, i) => row.map((v, j) => v + (i === j ? reg : 0)));
      try {
        return { x: optSolveLinear(Hreg, negC, 'solveKkt', 1e-14), lambda: [] };
      } catch {
        // try stronger regularization
      }
    }
    return null;
  }

  const dim = n + m;
  for (const reg of [0, 1e-12, 1e-9, 1e-6]) {
    const K: number[][] = Array.from({ length: dim }, () => new Array<number>(dim).fill(0));
    const rhs = new Array<number>(dim).fill(0);
    for (let i = 0; i < n; i++) {
      for (let j = 0; j < n; j++) K[i][j] = H[i][j] + (i === j ? reg : 0);
      rhs[i] = -c[i];
    }
    for (let k = 0; k < m; k++) {
      for (let j = 0; j < n; j++) {
        K[iIndex(n, k)][j] = C[k][j];
        K[j][iIndex(n, k)] = C[k][j];
      }
      K[iIndex(n, k)][iIndex(n, k)] = -reg;
      rhs[iIndex(n, k)] = d[k];
    }
    try {
      const sol = optSolveLinear(K, rhs, 'solveKkt', 1e-14);
      if (sol.every(Number.isFinite)) {
        return { x: sol.slice(0, n), lambda: sol.slice(n) };
      }
    } catch {
      // try next reg
    }
  }
  return null;
}

function iIndex(n: number, k: number): number {
  return n + k;
}

/**
 * Find a feasible starting point for `Aeq x = beq` and `G x <= h` via Phase-I
 * augmented-Lagrangian / projection minimization of squared constraint violations.
 */
function findFeasiblePoint(
  n: number,
  Aeq: readonly (readonly number[])[],
  beq: readonly number[],
  G: readonly (readonly number[])[],
  h: readonly number[],
  xInit: readonly number[],
  tol: number
): number[] {
  const violationOf = (x: readonly number[]): number => {
    let v = 0;
    for (let i = 0; i < Aeq.length; i++) v = Math.max(v, Math.abs(dot(Aeq[i], x) - beq[i]));
    for (let i = 0; i < G.length; i++) v = Math.max(v, Math.max(0, dot(G[i], x) - h[i]));
    return v;
  };

  let x = xInit.slice();
  if (violationOf(x) <= tol) return x;

  // Solve Phase-I min_x 0.5 * (sum (Aeq x - beq)^2 + sum max(0, G x - h)^2) + 1e-10 ||x - x0||^2
  // via Gauss-Newton / IRLS active-set projection.
  for (let iter = 0; iter < 60; iter++) {
    const activeRows: number[][] = [];
    const activeRhs: number[] = [];
    for (let i = 0; i < Aeq.length; i++) {
      activeRows.push(Aeq[i].slice());
      activeRhs.push(beq[i]);
    }
    for (let i = 0; i < G.length; i++) {
      if (dot(G[i], x) > h[i] - 1e-12) {
        activeRows.push(G[i].slice());
        activeRhs.push(h[i]);
      }
    }
    if (activeRows.length === 0) break;

    // Normal equations (A^T A + reg I) dx = A^T (rhs - A x)
    const AtA: number[][] = Array.from({ length: n }, (_, i) =>
      Array.from({ length: n }, (_, j) => (i === j ? 1e-11 : 0))
    );
    const AtR = new Array<number>(n).fill(0);
    for (let r = 0; r < activeRows.length; r++) {
      const row = activeRows[r];
      const res = activeRhs[r] - dot(row, x);
      for (let i = 0; i < n; i++) {
        AtR[i] += row[i] * res;
        for (let j = i; j < n; j++) {
          AtA[i][j] += row[i] * row[j];
        }
      }
    }
    for (let i = 0; i < n; i++) {
      for (let j = 0; j < i; j++) AtA[i][j] = AtA[j][i];
    }

    const dx =
      choleskySolve(AtA, AtR) ??
      (() => {
        try {
          return optSolveLinear(AtA, AtR, 'findFeasiblePoint', 1e-14);
        } catch {
          return null;
        }
      })();
    if (!dx) break;

    const phi = (pt: readonly number[]): number => {
      let s = 0;
      for (let i = 0; i < Aeq.length; i++) {
        const d = dot(Aeq[i], pt) - beq[i];
        s += d * d;
      }
      for (let i = 0; i < G.length; i++) {
        const d = Math.max(0, dot(G[i], pt) - h[i]);
        s += d * d;
      }
      return 0.5 * s;
    };

    const phi0 = phi(x);
    let alpha = 1;
    let xNext = x.map((xi, i) => xi + dx[i]);
    while (alpha > 1e-8 && phi(xNext) > phi0 * (1 - 1e-6) + 1e-24) {
      alpha *= 0.5;
      xNext = x.map((xi, i) => xi + alpha * dx[i]);
    }
    x = xNext;
    if (violationOf(x) <= tol) break;
  }
  return x;
}

/**
 * Solve a convex quadratic program with linear equality, inequality, and box constraints
 * via a primal active-set algorithm (Nocedal & Wright Algorithm 16.3) with automatic
 * Phase-I feasibility projection.
 *
 * @param prob - Quadratic program specification.
 * @returns Solution vector, multipliers, violation, and convergence status.
 */
export function solveConvexQp(prob: ConvexQpProblem): ConvexQpResult {
  const n = prob.c.length;
  const tol = prob.tol ?? 1e-10;
  const maxIter = prob.maxIter ?? Math.max(200, 10 * n);
  const Aeq = prob.Aeq ?? [];
  const beq = prob.beq ?? [];
  const Aineq = prob.Aineq ?? [];
  const bineq = prob.bineq ?? [];
  const mEq = Aeq.length;
  const mIneq = Aineq.length;

  // Assemble all inequality constraints G x <= h: general ineq, lower bounds (-x <= -lb), upper bounds (x <= ub).
  const G: number[][] = [];
  const h: number[] = [];
  type IneqKind = { kind: 'ineq' | 'lower' | 'upper'; idx: number };
  const ineqMeta: IneqKind[] = [];

  for (let i = 0; i < mIneq; i++) {
    G.push(Aineq[i].slice());
    h.push(bineq[i]);
    ineqMeta.push({ kind: 'ineq', idx: i });
  }
  if (prob.lb) {
    for (let i = 0; i < n; i++) {
      if (Number.isFinite(prob.lb[i])) {
        const row = new Array<number>(n).fill(0);
        row[i] = -1;
        G.push(row);
        h.push(-prob.lb[i]);
        ineqMeta.push({ kind: 'lower', idx: i });
      }
    }
  }
  if (prob.ub) {
    for (let i = 0; i < n; i++) {
      if (Number.isFinite(prob.ub[i])) {
        const row = new Array<number>(n).fill(0);
        row[i] = 1;
        G.push(row);
        h.push(prob.ub[i]);
        ineqMeta.push({ kind: 'upper', idx: i });
      }
    }
  }

  const mG = G.length;
  // Symmetrize H
  const H: number[][] = Array.from({ length: n }, (_, i) =>
    Array.from({ length: n }, (_, j) => 0.5 * (prob.H[i][j] + prob.H[j][i]))
  );
  const c = prob.c.slice();

  const evalObj = (pt: readonly number[]): number => 0.5 * dot(pt, optMatVec(H, pt)) + dot(c, pt);
  const maxViol = (pt: readonly number[]): number => {
    let v = 0;
    for (let i = 0; i < mEq; i++) v = Math.max(v, Math.abs(dot(Aeq[i], pt) - beq[i]));
    for (let i = 0; i < mG; i++) v = Math.max(v, Math.max(0, dot(G[i], pt) - h[i]));
    return v;
  };

  // Unconstrained or equality-only fast path.
  if (mG === 0) {
    const kkt = solveKkt(H, c, Aeq, beq);
    const x = kkt ? kkt.x : prob.x0 ? prob.x0.slice() : new Array<number>(n).fill(0);
    const lambdaEq = kkt ? kkt.lambda : new Array<number>(mEq).fill(0);
    const mv = maxViol(x);
    return {
      x,
      fun: evalObj(x),
      lambdaEq,
      lambdaIneq: new Array<number>(mIneq).fill(0),
      lambdaLower: new Array<number>(n).fill(0),
      lambdaUpper: new Array<number>(n).fill(0),
      maxViolation: mv,
      iterations: 1,
      converged: kkt !== null && mv <= tol * 100,
    };
  }

  // Phase I: start from unconstrained/eq-constrained optimum if feasible, else project.
  const initGuess = prob.x0 ? prob.x0.slice() : new Array<number>(n).fill(0);
  let x = findFeasiblePoint(n, Aeq, beq, G, h, initGuess, tol);

  // Initial working set: indices in [0, mG) active at x (keeping linear independence).
  const working: number[] = [];
  for (let i = 0; i < mG; i++) {
    if (Math.abs(dot(G[i], x) - h[i]) <= Math.max(1e-9, tol * 10) && working.length + mEq < n) {
      working.push(i);
    }
  }

  let lambdaEq = new Array<number>(mEq).fill(0);
  let lambdaIneq = new Array<number>(mIneq).fill(0);
  let lambdaLower = new Array<number>(n).fill(0);
  let lambdaUpper = new Array<number>(n).fill(0);
  let converged = false;
  let iter = 0;

  for (; iter < maxIter; iter++) {
    // Current gradient g = H x + c
    const g = optMatVec(H, x).map((v, i) => v + c[i]);
    const C: number[][] = [];
    const d: number[] = [];
    for (let i = 0; i < mEq; i++) {
      C.push(Aeq[i].slice());
      d.push(beq[i] - dot(Aeq[i], x));
    }
    for (const idx of working) {
      C.push(G[idx]);
      d.push(h[idx] - dot(G[idx], x));
    }

    // Solve equality QP for step p: min 0.5 p^T H p + g^T p s.t. C p = d
    const sub = solveKkt(H, g, C, d);
    if (!sub) {
      // Working set became linearly dependent: drop last working inequality and continue.
      if (working.length > 0) {
        working.pop();
        continue;
      }
      break;
    }

    const p = sub.x;
    const lambdas = sub.lambda;
    const pNorm = normInf(p);

    if (pNorm <= Math.max(1e-12, tol * 1e-2)) {
      // Check dual feasibility of working inequality multipliers (for G x <= h, KKT requires lambda >= 0).
      let minLambda = 0;
      let dropPos = -1;
      for (let k = 0; k < working.length; k++) {
        const lam = lambdas[mEq + k];
        if (lam < minLambda) {
          minLambda = lam;
          dropPos = k;
        }
      }

      if (dropPos === -1 || minLambda >= -tol * 10) {
        // KKT optimal for current working set — verify no primal constraint is violated.
        let worstViol = 0;
        let worstIdx = -1;
        for (let i = 0; i < mG; i++) {
          if (working.includes(i)) continue;
          const viol = dot(G[i], x) - h[i];
          if (viol > worstViol) {
            worstViol = viol;
            worstIdx = i;
          }
        }
        if (worstViol <= Math.max(tol * 10, 1e-9) || worstIdx === -1) {
          lambdaEq = lambdas.slice(0, mEq);
          lambdaIneq = new Array<number>(mIneq).fill(0);
          lambdaLower = new Array<number>(n).fill(0);
          lambdaUpper = new Array<number>(n).fill(0);
          for (let k = 0; k < working.length; k++) {
            const val = Math.max(0, lambdas[mEq + k]);
            const meta = ineqMeta[working[k]];
            if (meta.kind === 'ineq') lambdaIneq[meta.idx] = val;
            else if (meta.kind === 'lower') lambdaLower[meta.idx] = val;
            else lambdaUpper[meta.idx] = val;
          }
          converged = maxViol(x) <= Math.max(tol * 100, 1e-7);
          break;
        }
        working.push(worstIdx);
      } else {
        working.splice(dropPos, 1);
      }
    } else {
      // Compute maximum feasible step alpha in [0, 1] along p.
      let alpha = 1.0;
      let blocking = -1;
      for (let i = 0; i < mG; i++) {
        if (working.includes(i)) continue;
        const gp = dot(G[i], p);
        if (gp > 1e-14) {
          const dist = h[i] - dot(G[i], x);
          const ratio = Math.max(0, dist) / gp;
          if (ratio < alpha) {
            alpha = ratio;
            blocking = i;
          }
        }
      }
      for (let i = 0; i < n; i++) x[i] += alpha * p[i];
      if (blocking !== -1 && !working.includes(blocking)) {
        working.push(blocking);
      }
    }
  }

  return {
    x,
    fun: evalObj(x),
    lambdaEq,
    lambdaIneq,
    lambdaLower,
    lambdaUpper,
    maxViolation: maxViol(x),
    iterations: iter,
    converged,
  };
}
