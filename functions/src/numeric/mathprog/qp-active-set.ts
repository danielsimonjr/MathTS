/**
 * Dual active-set method of Goldfarb and Idnani (1983) for convex quadratic programs,
 * with a proximal-point outer loop for a singular Hessian.
 *
 *   min ½ xᵀH x + fᵀx   subject to   Aeq x = beq,  A x ≤ b,  lb ≤ x ≤ ub.
 *
 * The method starts at the unconstrained minimum and adds violated constraints one at a
 * time, so it needs no feasible start and it proves infeasibility. The final active set is
 * solved once more as a KKT system, so a non-degenerate solution is exact to rounding.
 *
 * @packageDocumentation
 */

import { factorDenseLu, solveDenseLu } from './dense-lu.js';

/** Data of {@link solveQpActiveSet}; every matrix is dense and row-major. */
export interface QuadraticProgram {
  /** Symmetric Hessian (`n x n`). */
  H: readonly (readonly number[])[];
  /** Linear term (length `n`). */
  f: readonly number[];
  /** Inequality rows of `A x ≤ b`. */
  A: readonly (readonly number[])[];
  /** Inequality right-hand side; `Infinity` switches a row off. */
  b: readonly number[];
  /** Equality rows. */
  Aeq: readonly (readonly number[])[];
  /** Equality right-hand side. */
  beq: readonly number[];
  /** Lower bounds (`-Infinity` for none). */
  lb: readonly number[];
  /** Upper bounds (`Infinity` for none). */
  ub: readonly number[];
}

/** Multipliers of a linear or quadratic program, all non-negative except `eqlin`. */
export interface ProgramMultipliers {
  /** Multipliers of `A x ≤ b`. */
  ineqlin: number[];
  /** Multipliers of `Aeq x = beq`, with `∇f + Aᵀ·ineqlin + Aeqᵀ·eqlin - lower + upper = 0`. */
  eqlin: number[];
  /** Multipliers of `x ≥ lb`. */
  lower: number[];
  /** Multipliers of `x ≤ ub`. */
  upper: number[];
}

/** Result of {@link solveQpActiveSet}. */
export interface QuadraticSolution {
  /** Why the method ended. */
  status: 'optimal' | 'infeasible' | 'unbounded' | 'nonconvex' | 'iteration-limit';
  /** The minimizer (`NaN` entries without one). */
  x: number[];
  /** Objective value at `x`. */
  fun: number;
  /** Constraint multipliers at `x`. */
  lambda: ProgramMultipliers;
  /** Active-set changes. */
  iterations: number;
}

const dotRow = (a: ArrayLike<number>, b: ArrayLike<number>): number => {
  let s = 0;
  for (let i = 0; i < a.length; i++) s += a[i] * b[i];
  return s;
};

interface NormalRow {
  /** Constraint `row·x ≥ rhs`, or `=` for an equality. */
  row: number[];
  rhs: number;
  equality: boolean;
  /** Where the multiplier belongs. */
  group: keyof ProgramMultipliers;
  index: number;
}

function cholesky(H: readonly (readonly number[])[], shift: number): number[][] | null {
  const n = H.length;
  const L = Array.from({ length: n }, () => new Array<number>(n).fill(0));
  for (let i = 0; i < n; i++) {
    for (let j = 0; j <= i; j++) {
      let s = H[i][j] + (i === j ? shift : 0);
      const scale = Math.abs(s);
      for (let k = 0; k < j; k++) s -= L[i][k] * L[j][k];
      if (i === j) {
        if (!(s > 1e-13 * scale) || !Number.isFinite(s)) return null;
        L[i][i] = Math.sqrt(s);
      } else {
        L[i][j] = s / L[j][j];
      }
    }
  }
  return L;
}

function cholSolve(L: readonly number[][], b: ArrayLike<number>): number[] {
  const n = L.length;
  const y = new Array<number>(n);
  for (let i = 0; i < n; i++) {
    let s = b[i];
    for (let k = 0; k < i; k++) s -= L[i][k] * y[k];
    y[i] = s / L[i][i];
  }
  for (let i = n - 1; i >= 0; i--) {
    let s = y[i];
    for (let k = i + 1; k < n; k++) s -= L[k][i] * y[k];
    y[i] = s / L[i][i];
  }
  return y;
}

interface CoreResult {
  status: 'optimal' | 'infeasible' | 'iteration-limit';
  x: number[];
  active: number[];
  sign: number[];
  u: number[];
  iterations: number;
}

/** Goldfarb-Idnani iteration for a positive definite Hessian with Cholesky factor `L`. */
function strictlyConvex(
  L: readonly number[][],
  f: readonly number[],
  rows: readonly NormalRow[],
  warm: readonly number[],
  maxIter: number
): CoreResult {
  let x = cholSolve(
    L,
    f.map((v) => -v)
  );
  const cache = new Map<number, number[]>();
  const hinv = (k: number): number[] => {
    let v = cache.get(k);
    if (!v) {
      v = cholSolve(L, rows[k].row);
      cache.set(k, v);
    }
    return v;
  };
  const active: number[] = [];
  const sign: number[] = []; // -1 when an equality entered with a flipped normal
  const u: number[] = [];
  let iterations = 0;
  const warmSet = new Set(warm);
  const equalities = rows.flatMap((r, k) => (r.equality ? [k] : []));
  let nextEq = 0;
  for (;;) {
    // Choose the next violated constraint: equalities first, then the warm set, then the worst.
    let p = -1;
    let worst = 0;
    if (nextEq < equalities.length) {
      p = equalities[nextEq++];
    } else {
      for (let k = 0; k < rows.length; k++) {
        const r = rows[k];
        if (r.equality || active.includes(k)) continue;
        const norm = Math.sqrt(dotRow(r.row, r.row));
        if (norm === 0) {
          if (r.rhs > 1e-12) return { status: 'infeasible', x, active, sign, u, iterations };
          continue;
        }
        const residual = (r.rhs - dotRow(r.row, x)) / norm;
        const scale = 1 + Math.abs(r.rhs) / norm + Math.sqrt(dotRow(x, x));
        if (residual <= 1e-12 * scale) continue;
        const weight = warmSet.has(k) ? residual * 1e6 : residual;
        if (weight > worst) {
          worst = weight;
          p = k;
        }
      }
    }
    if (p < 0) return { status: 'optimal', x, active, sign, u, iterations };
    const r0 = rows[p];
    const flip = r0.equality && dotRow(r0.row, x) > r0.rhs ? -1 : 1;
    const Vp = hinv(p);
    const spp = dotRow(r0.row, Vp);
    if (spp === 0) {
      if (Math.abs(r0.rhs) > 1e-12) return { status: 'infeasible', x, active, sign, u, iterations };
      continue;
    }
    let up = 0;
    for (;;) {
      if (iterations++ > maxIter)
        return { status: 'iteration-limit', x, active, sign, u, iterations };
      const q = active.length;
      const rhs = active.map((k, i) => sign[i] * flip * dotRow(rows[k].row, Vp));
      let r: number[] = [];
      if (q > 0) {
        const S = active.map((k, i) =>
          active.map((l, j) => sign[i] * sign[j] * dotRow(rows[k].row, hinv(l)))
        );
        const fac = factorDenseLu(S);
        if (!fac) return { status: 'iteration-limit', x, active, sign, u, iterations };
        r = solveDenseLu(fac, rhs);
      }
      const z = Vp.map((v, i) => {
        let t = flip * v;
        for (let k = 0; k < q; k++) t -= sign[k] * hinv(active[k])[i] * r[k];
        return t;
      });
      const zn = flip * dotRow(z, r0.row);
      const violation = flip * (r0.rhs - dotRow(r0.row, x));
      let t1 = Infinity;
      let drop = -1;
      for (let k = 0; k < q; k++) {
        if (rows[active[k]].equality || r[k] <= 1e-13) continue;
        const t = u[k] / r[k];
        if (t < t1) {
          t1 = t;
          drop = k;
        }
      }
      const dependent = zn <= 1e-12 * spp;
      if (dependent && r0.equality) {
        // A redundant equality needs nothing; an inconsistent one cannot be met.
        const norm = Math.sqrt(dotRow(r0.row, r0.row));
        const scale = 1 + Math.abs(r0.rhs) / norm + Math.sqrt(dotRow(x, x));
        if (Math.abs(violation) / norm <= 1e-9 * scale) break;
        if (drop < 0) return { status: 'infeasible', x, active, sign, u, iterations };
      }
      const t2 = dependent ? Infinity : Math.max(0, violation) / zn;
      const t = Math.min(t1, t2);
      if (t === Infinity) return { status: 'infeasible', x, active, sign, u, iterations };
      if (!dependent) x = x.map((v, i) => v + t * z[i]);
      for (let k = 0; k < q; k++) u[k] -= t * r[k];
      up += t;
      if (t2 <= t1) {
        active.push(p);
        sign.push(flip);
        u.push(up);
        break;
      }
      active.splice(drop, 1);
      sign.splice(drop, 1);
      u.splice(drop, 1);
    }
  }
}

function normalRows(qp: QuadraticProgram): NormalRow[] {
  const n = qp.f.length;
  const rows: NormalRow[] = [];
  qp.Aeq.forEach((row, index) =>
    rows.push({ row: row.slice(), rhs: qp.beq[index], equality: true, group: 'eqlin', index })
  );
  qp.A.forEach((row, index) => {
    if (qp.b[index] === Infinity) return;
    rows.push({
      row: row.map((v) => -v),
      rhs: -qp.b[index],
      equality: false,
      group: 'ineqlin',
      index,
    });
  });
  for (let index = 0; index < n; index++) {
    const unit = (v: number): number[] =>
      Array.from({ length: n }, (_, j) => (j === index ? v : 0));
    if (qp.lb[index] !== -Infinity) {
      rows.push({ row: unit(1), rhs: qp.lb[index], equality: false, group: 'lower', index });
    }
    if (qp.ub[index] !== Infinity) {
      rows.push({ row: unit(-1), rhs: -qp.ub[index], equality: false, group: 'upper', index });
    }
  }
  return rows;
}

/** Solve the KKT system of a guessed active set; null when it is singular or not optimal. */
function polish(
  H: readonly (readonly number[])[],
  f: readonly number[],
  rows: readonly NormalRow[],
  active: readonly number[]
): { x: number[]; u: number[] } | null {
  const n = f.length;
  const q = active.length;
  if (q > n) return null;
  const K = Array.from({ length: n + q }, (_, i) => {
    const row = new Array<number>(n + q).fill(0);
    if (i < n) {
      for (let j = 0; j < n; j++) row[j] = H[i][j];
      for (let k = 0; k < q; k++) row[n + k] = -rows[active[k]].row[i];
    } else {
      for (let j = 0; j < n; j++) row[j] = -rows[active[i - n]].row[j];
    }
    return row;
  });
  const rhs = [...f.map((v) => -v), ...active.map((k) => -rows[k].rhs)];
  const fac = factorDenseLu(K);
  if (!fac) return null;
  let diagMin = Infinity;
  let diagMax = 0;
  for (let i = 0; i < n + q; i++) {
    const d = Math.abs(fac.lu[i][i]);
    diagMin = Math.min(diagMin, d);
    diagMax = Math.max(diagMax, d);
  }
  if (!(diagMin > 1e-13 * diagMax)) return null;
  let sol = solveDenseLu(fac, rhs);
  const residual = K.map((row, i) => rhs[i] - dotRow(row, sol));
  const corr = solveDenseLu(fac, residual);
  sol = sol.map((v, i) => v + corr[i]);
  return sol.every(Number.isFinite) ? { x: sol.slice(0, n), u: sol.slice(n) } : null;
}

/**
 * Solve a convex quadratic program with a dual active-set method.
 *
 * @param qp - Problem data.
 * @param opts - `x0`: a warm start whose active constraints are tried first; `maxIter`:
 *   limit on active-set changes (default `100 (n + m) + 1000`).
 * @returns The solution with multipliers, or the reason that there is none.
 */
export function solveQpActiveSet(
  qp: QuadraticProgram,
  opts: { x0?: readonly number[]; maxIter?: number } = {}
): QuadraticSolution {
  const n = qp.f.length;
  const H = qp.H.map((row, i) => row.map((v, j) => 0.5 * (v + qp.H[j][i])));
  const rows = normalRows(qp);
  const maxIter = opts.maxIter ?? 100 * (n + rows.length) + 1000;
  const empty = (status: QuadraticSolution['status'], iterations: number): QuadraticSolution => ({
    status,
    x: new Array<number>(n).fill(NaN),
    fun: status === 'infeasible' ? Infinity : status === 'unbounded' ? -Infinity : NaN,
    lambda: {
      ineqlin: qp.A.map(() => NaN),
      eqlin: qp.Aeq.map(() => NaN),
      lower: new Array<number>(n).fill(NaN),
      upper: new Array<number>(n).fill(NaN),
    },
    iterations,
  });
  for (let j = 0; j < n; j++) if (qp.lb[j] > qp.ub[j]) return empty('infeasible', 0);

  const warm: number[] = [];
  if (opts.x0) {
    rows.forEach((r, k) => {
      const gap = dotRow(r.row, opts.x0!) - r.rhs;
      if (!r.equality && gap <= 1e-8 * (1 + Math.abs(r.rhs))) warm.push(k);
    });
  }

  let big = 0;
  for (const row of H) for (const v of row) big = Math.max(big, Math.abs(v));
  let iterations = 0;
  let L = cholesky(H, 0);
  let core: CoreResult;
  if (L) {
    core = strictlyConvex(L, qp.f, rows, warm, maxIter);
    iterations = core.iterations;
    if (core.status !== 'optimal') return empty(core.status, iterations);
  } else {
    // Proximal point: each step minimizes the objective plus ½ρ‖x - x_k‖².
    if (big > 0 && !cholesky(H, 1e-9 * big)) return empty('nonconvex', 0);
    const fBig = qp.f.reduce((m, v) => Math.max(m, Math.abs(v)), 0);
    const rho = big > 0 ? 1e-4 * big : Math.max(fBig, 1) * 1e-2;
    L = cholesky(H, rho)!;
    let xk = opts.x0 ? opts.x0.slice() : new Array<number>(n).fill(0);
    let previous = warm;
    for (let outer = 0; ; outer++) {
      core = strictlyConvex(
        L,
        qp.f.map((v, i) => v - rho * xk[i]),
        rows,
        previous,
        maxIter
      );
      iterations += core.iterations;
      if (core.status !== 'optimal') return empty(core.status, iterations);
      const d = core.x.map((v, i) => v - xk[i]);
      const move = d.reduce((m, v) => Math.max(m, Math.abs(v)), 0);
      const size = core.x.reduce((m, v) => Math.max(m, Math.abs(v)), 1);
      xk = core.x;
      previous = core.active;
      if (move <= 1e-13 * size) break;
      const u = d.map((v) => v / move);
      const curvature = H.reduce((m, row) => Math.max(m, Math.abs(dotRow(row, u))), 0);
      const recedes = rows.every((r) =>
        r.equality ? Math.abs(dotRow(r.row, u)) <= 1e-10 : dotRow(r.row, u) >= -1e-10
      );
      if (outer > 0 && curvature <= 1e-10 * big && dotRow(qp.f, u) < -1e-10 * fBig && recedes) {
        return empty('unbounded', iterations);
      }
      if (polishedOptimum(core)) break;
      if (outer > 2000) return empty('iteration-limit', iterations);
    }
  }

  function polishedOptimum(c: CoreResult): { x: number[]; u: number[] } | null {
    const p = polish(H, qp.f, rows, c.active);
    if (!p) return null;
    let uBig = 1;
    for (const v of p.u) uBig = Math.max(uBig, Math.abs(v));
    const dualOk = p.u.every((v, k) => rows[c.active[k]].equality || v >= -1e-10 * uBig);
    const size = 1 + Math.sqrt(dotRow(p.x, p.x));
    const primalOk = rows.every((r) => {
      const gap = dotRow(r.row, p.x) - r.rhs;
      const tol = 1e-11 * (Math.sqrt(dotRow(r.row, r.row)) * size + Math.abs(r.rhs));
      return r.equality ? Math.abs(gap) <= tol : gap >= -tol;
    });
    return dualOk && primalOk ? p : null;
  }

  const p = polishedOptimum(core);
  const x = p ? p.x : core.x;
  const u = p ? p.u : core.u.map((v, k) => v * core.sign[k]);
  const lambda: ProgramMultipliers = {
    ineqlin: qp.A.map(() => 0),
    eqlin: qp.Aeq.map(() => 0),
    lower: new Array<number>(n).fill(0),
    upper: new Array<number>(n).fill(0),
  };
  core.active.forEach((k, i) => {
    const r = rows[k];
    if (r.equality) lambda.eqlin[r.index] = -u[i] + 0;
    else {
      lambda[r.group][r.index] = Math.max(0, u[i]);
      if (r.group === 'lower') x[r.index] = qp.lb[r.index];
      if (r.group === 'upper') x[r.index] = qp.ub[r.index];
    }
  });
  return {
    status: 'optimal',
    x: x.map((v) => v + 0),
    fun:
      0.5 *
        dotRow(
          x,
          H.map((row) => dotRow(row, x))
        ) +
      dotRow(qp.f, x),
    lambda,
    iterations,
  };
}
