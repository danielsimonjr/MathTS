/**
 * Bounded-variable simplex method (dual simplex with a primal clean-up phase).
 *
 * The problem is `min cᵀx` subject to `rowLo ≤ A x ≤ rowHi` and `lb ≤ x ≤ ub`. Each row
 * gets a logical variable `r = A x` with the row bounds as its bounds, so every constraint
 * is a bound on a variable and a basis of logicals is always available as a start:
 *
 *   [A | -I] [x; r] = 0.
 *
 * {@link BoundedSimplex} keeps its basis between solves. A change of a variable bound keeps
 * the basis dual feasible, so branch and bound re-solves a node with a few dual pivots.
 *
 * @packageDocumentation
 */

import { factorDenseLu, solveDenseLu, solveDenseLuTransposed } from './dense-lu.js';

/** A linear program with two-sided rows and variable bounds. Use `±Infinity` for an open side. */
export interface RangedLinearProgram {
  /** Objective coefficients (length `n`). */
  c: readonly number[];
  /** Constraint rows (`m x n`). */
  A: readonly (readonly number[])[];
  /** Lower row bounds (length `m`). */
  rowLo: readonly number[];
  /** Upper row bounds (length `m`). */
  rowHi: readonly number[];
  /** Lower variable bounds (length `n`). */
  lb: readonly number[];
  /** Upper variable bounds (length `n`). */
  ub: readonly number[];
}

/** Outcome of a simplex solve. */
export type SimplexStatus = 'optimal' | 'infeasible' | 'unbounded' | 'iteration-limit';

/** Result of {@link BoundedSimplex.solve}. */
export interface SimplexSolution {
  /** Why the solve ended. */
  status: SimplexStatus;
  /** Primal point (length `n`); `NaN` entries when the status is not `'optimal'`. */
  x: number[];
  /** Objective value at `x`. */
  fun: number;
  /**
   * Row duals `y = ∂fun/∂(row bound)`: non-negative when the lower row bound is active,
   * non-positive when the upper one is.
   */
  rowDual: number[];
  /** Reduced costs `c - Aᵀy`: non-negative at a lower variable bound, non-positive at an upper one. */
  reducedCost: number[];
  /** Pivots performed so far by this solver object. */
  iterations: number;
}

const FEAS_TOL = 1e-9;
const DUAL_TOL = 1e-9;
const PIVOT_TOL = 1e-9;
const REFACTOR_EVERY = 60;

/** Simplex solver for one {@link RangedLinearProgram}; bounds can change between solves. */
export class BoundedSimplex {
  /** Number of structural variables. */
  readonly n: number;
  /** Number of rows. */
  readonly m: number;
  /** Pivots performed by all solves of this object. */
  iterations = 0;
  /**
   * After an `'infeasible'` solve: a Farkas certificate. `farkas[k]` is the multiplier of
   * variable `k` (structurals, then rows) whose bounds contradict each other.
   */
  farkas: number[] | null = null;
  /** After an `'unbounded'` solve: a direction of the structurals along which the objective falls. */
  ray: number[] | null = null;

  private readonly rows: Float64Array[];
  private readonly rowScale: number[];
  private readonly cost: Float64Array;
  private readonly lo: Float64Array;
  private readonly hi: Float64Array;
  private readonly x: Float64Array;
  private readonly d: Float64Array;
  private T: Float64Array[] = [];
  private basis: number[];
  private readonly rowOf: Int32Array;
  private sinceRefactor = 0;

  /**
   * Prepare a solver with the all-logical basis.
   *
   * @param lp - The linear program; its arrays are copied.
   */
  constructor(lp: RangedLinearProgram) {
    const n = lp.c.length;
    const m = lp.A.length;
    this.n = n;
    this.m = m;
    const N = n + m;
    this.rowScale = lp.A.map((row) => {
      let big = 0;
      for (const v of row) big = Math.max(big, Math.abs(v));
      return big > 0 ? 2 ** -Math.round(Math.log2(big)) : 1;
    });
    this.rows = lp.A.map((row, i) => {
      const out = new Float64Array(N);
      for (let j = 0; j < n; j++) out[j] = row[j] * this.rowScale[i];
      out[n + i] = -1;
      return out;
    });
    this.cost = new Float64Array(N);
    this.lo = new Float64Array(N);
    this.hi = new Float64Array(N);
    for (let j = 0; j < n; j++) {
      this.cost[j] = lp.c[j];
      this.lo[j] = lp.lb[j];
      this.hi[j] = lp.ub[j];
    }
    for (let i = 0; i < m; i++) {
      this.lo[n + i] = lp.rowLo[i] * this.rowScale[i];
      this.hi[n + i] = lp.rowHi[i] * this.rowScale[i];
    }
    this.x = new Float64Array(N);
    this.d = new Float64Array(N);
    this.basis = Array.from({ length: m }, (_, i) => n + i);
    this.rowOf = new Int32Array(N).fill(-1);
    this.refactor();
  }

  /** Current basic variable of each tableau row (structurals first, then rows). */
  getBasis(): number[] {
    return this.basis.slice();
  }

  /** Restart from a basis that {@link getBasis} returned. */
  setBasis(basis: readonly number[]): void {
    this.basis = basis.slice();
    this.refactor();
  }

  /** Whether the current basis equals `basis` as a set. */
  hasBasis(basis: readonly number[]): boolean {
    return basis.every((j) => this.rowOf[j] >= 0);
  }

  /** Replace the bounds of structural variable `j`. The next {@link solve} uses them. */
  setVariableBounds(j: number, lo: number, hi: number): void {
    this.lo[j] = lo;
    this.hi[j] = hi;
  }

  /** Rebuild the tableau from the original rows for the current basis. */
  private refactor(): void {
    const { m, n } = this;
    const W = this.rows.map((row) => row.slice());
    const free = Array.from({ length: m }, (_, i) => i);
    const newBasis = new Array<number>(m).fill(-1);
    const eliminate = (r: number, col: number): void => {
      const pr = W[r];
      const inv = 1 / pr[col];
      for (let k = 0; k < pr.length; k++) pr[k] *= inv;
      pr[col] = 1;
      for (let i = 0; i < m; i++) {
        if (i === r) continue;
        const row = W[i];
        const f = row[col];
        if (f === 0) continue;
        for (let k = 0; k < row.length; k++) row[k] -= f * pr[k];
        row[col] = 0;
      }
    };
    const take = (col: number): boolean => {
      let best = PIVOT_TOL;
      let pos = -1;
      for (let q = 0; q < free.length; q++) {
        const a = Math.abs(W[free[q]][col]);
        if (a > best) {
          best = a;
          pos = q;
        }
      }
      if (pos < 0) return false;
      const r = free[pos];
      free.splice(pos, 1);
      eliminate(r, col);
      newBasis[r] = col;
      return true;
    };
    // Logical columns first: they are unit columns and cost almost nothing.
    const wanted = this.basis.slice().sort((a, b) => b - a);
    for (const col of wanted) take(col);
    // A dependent column left rows without a basic variable: put logicals there.
    for (let i = 0; i < m && free.length > 0; i++) {
      if (!newBasis.includes(n + i)) take(n + i);
    }
    this.T = W;
    this.basis = newBasis;
    this.rowOf.fill(-1);
    for (let i = 0; i < m; i++) this.rowOf[newBasis[i]] = i;
    this.sinceRefactor = 0;
  }

  /** Reduced costs of `cost` for the current basis. */
  private priceOut(): void {
    this.d.set(this.cost);
    for (let i = 0; i < this.m; i++) {
      const cb = this.cost[this.basis[i]];
      if (cb === 0) continue;
      const row = this.T[i];
      for (let k = 0; k < row.length; k++) this.d[k] -= cb * row[k];
    }
    for (const j of this.basis) this.d[j] = 0;
  }

  /** Values of the basic variables from the nonbasic ones. */
  private computeBasics(): void {
    for (let i = 0; i < this.m; i++) {
      const row = this.T[i];
      let s = 0;
      for (let k = 0; k < row.length; k++) {
        if (this.rowOf[k] < 0 && this.x[k] !== 0) s -= row[k] * this.x[k];
      }
      this.x[this.basis[i]] = s;
    }
  }

  /** Put every nonbasic variable on the bound its reduced cost asks for; false when one has none. */
  private placeNonbasics(): boolean {
    let dualFeasible = true;
    for (let j = 0; j < this.x.length; j++) {
      if (this.rowOf[j] >= 0) continue;
      const lo = this.lo[j];
      const hi = this.hi[j];
      const dj = this.d[j];
      if (dj > DUAL_TOL) {
        if (lo === -Infinity) dualFeasible = false;
        this.x[j] = lo !== -Infinity ? lo : hi !== Infinity ? hi : 0;
      } else if (dj < -DUAL_TOL) {
        if (hi === Infinity) dualFeasible = false;
        this.x[j] = hi !== Infinity ? hi : lo !== -Infinity ? lo : 0;
      } else if (this.x[j] === hi && hi !== Infinity) {
        // Keep a variable that already sits on its upper bound.
      } else {
        this.x[j] = lo !== -Infinity ? lo : hi !== Infinity ? hi : 0;
      }
    }
    return dualFeasible;
  }

  private pivot(r: number, q: number): void {
    const T = this.T;
    const pr = T[r];
    const inv = 1 / pr[q];
    for (let k = 0; k < pr.length; k++) pr[k] *= inv;
    pr[q] = 1;
    for (let i = 0; i < this.m; i++) {
      if (i === r) continue;
      const row = T[i];
      const f = row[q];
      if (f === 0) continue;
      for (let k = 0; k < row.length; k++) row[k] -= f * pr[k];
      row[q] = 0;
    }
    const f = this.d[q];
    if (f !== 0) {
      for (let k = 0; k < pr.length; k++) this.d[k] -= f * pr[k];
      this.d[q] = 0;
    }
    this.rowOf[this.basis[r]] = -1;
    this.basis[r] = q;
    this.rowOf[q] = r;
    this.iterations++;
    this.sinceRefactor++;
  }

  private refresh(realCosts: boolean): void {
    if (this.sinceRefactor < REFACTOR_EVERY) return;
    const saved = realCosts ? null : this.d.slice();
    this.refactor();
    if (saved) this.d.set(saved);
    else this.priceOut();
    this.computeBasics();
  }

  private isFixed(j: number): boolean {
    return this.lo[j] === this.hi[j];
  }

  /** Restore primal feasibility while the reduced costs keep their signs. */
  private dualPhase(maxPivots: number, realCosts: boolean): 'feasible' | 'infeasible' | 'limit' {
    let count = 0;
    const blandAfter = 5 * (this.m + this.n) + 50;
    for (;;) {
      const bland = count > blandAfter;
      let r = -1;
      let worst = 0;
      for (let i = 0; i < this.m; i++) {
        const j = this.basis[i];
        const xj = this.x[j];
        const v = Math.max(this.lo[j] - xj, xj - this.hi[j]);
        const tol = FEAS_TOL * Math.max(1, Math.min(1e6, Math.abs(xj)));
        if (v <= tol) continue;
        if (bland ? r < 0 || j < this.basis[r] : v > worst) {
          worst = v;
          r = i;
        }
      }
      if (r < 0) return 'feasible';
      if (count++ > maxPivots) return 'limit';

      const leaving = this.basis[r];
      const below = this.x[leaving] < this.lo[leaving];
      const row = this.T[r];
      // The basic value is -Σ row[j] x_j, so `sign * row[j] < 0` means "raise x_j to repair".
      const sign = below ? 1 : -1;
      let limit = Infinity;
      const candidates: number[] = [];
      for (let j = 0; j < row.length; j++) {
        if (this.rowOf[j] >= 0 || this.isFixed(j)) continue;
        const a = sign * row[j];
        if (Math.abs(a) <= PIVOT_TOL) continue;
        const atLower = this.x[j] === this.lo[j];
        const atUpper = this.x[j] === this.hi[j];
        const ok = a < 0 ? !atUpper : !atLower;
        if (!ok) continue;
        candidates.push(j);
        const ratio = (Math.abs(this.d[j]) + (bland ? 0 : DUAL_TOL)) / Math.abs(a);
        if (ratio < limit) limit = ratio;
      }
      if (candidates.length === 0) {
        this.farkas = Array.from(row, (v) => (Math.abs(v) <= PIVOT_TOL ? 0 : sign * v));
        return 'infeasible';
      }
      let q = -1;
      for (const j of candidates) {
        const a = Math.abs(row[j]);
        if (Math.abs(this.d[j]) / a > limit) continue;
        if (q < 0 || (!bland && a > Math.abs(row[q]))) q = j;
      }
      const target = below ? this.lo[leaving] : this.hi[leaving];
      const step = -(target - this.x[leaving]) / row[q];
      for (let i = 0; i < this.m; i++) {
        const t = this.T[i][q];
        if (t !== 0) this.x[this.basis[i]] -= t * step;
      }
      this.x[q] += step;
      this.x[leaving] = target;
      this.pivot(r, q);
      this.refresh(realCosts);
    }
  }

  /** Reduce the objective from a primal feasible basis. */
  private primalPhase(maxPivots: number): 'optimal' | 'unbounded' | 'limit' {
    let count = 0;
    let degenerate = 0;
    const blandAfter = 5 * (this.m + this.n) + 50;
    for (;;) {
      const bland = degenerate > blandAfter;
      let q = -1;
      let dir = 1;
      let best = 0;
      for (let j = 0; j < this.x.length; j++) {
        if (this.rowOf[j] >= 0 || this.isFixed(j)) continue;
        const dj = this.d[j];
        if (Math.abs(dj) <= DUAL_TOL) continue;
        if (dj < 0 ? this.x[j] === this.hi[j] : this.x[j] === this.lo[j]) continue;
        if (Math.abs(dj) > best) {
          q = j;
          dir = dj < 0 ? 1 : -1;
          best = Math.abs(dj);
          if (bland) break;
        }
      }
      if (q < 0) return 'optimal';
      if (count++ > maxPivots) return 'limit';

      const slackOf = (i: number, rate: number): number => {
        const j = this.basis[i];
        const bound = rate > 0 ? this.hi[j] : this.lo[j];
        return Math.max(0, rate > 0 ? bound - this.x[j] : this.x[j] - bound);
      };
      let limit = Infinity;
      for (let i = 0; i < this.m; i++) {
        const rate = -this.T[i][q] * dir;
        if (Math.abs(rate) <= PIVOT_TOL) continue;
        const t = (slackOf(i, rate) + (bland ? 0 : FEAS_TOL)) / Math.abs(rate);
        if (t < limit) limit = t;
      }
      const flip = this.hi[q] - this.lo[q];
      let r = -1;
      let step = flip;
      if (limit !== Infinity) {
        for (let i = 0; i < this.m; i++) {
          const rate = -this.T[i][q] * dir;
          if (Math.abs(rate) <= PIVOT_TOL) continue;
          const t = slackOf(i, rate) / Math.abs(rate);
          if (t > limit) continue;
          const better =
            r < 0 ||
            (bland
              ? this.basis[i] < this.basis[r]
              : Math.abs(this.T[i][q]) > Math.abs(this.T[r][q]));
          if (better) r = i;
        }
        const rate = -this.T[r][q] * dir;
        const t = slackOf(r, rate) / Math.abs(rate);
        if (t < flip) step = t;
        else r = -1;
      }
      if (step === Infinity) {
        const ray = new Array<number>(this.n).fill(0);
        if (q < this.n) ray[q] = dir;
        for (let i = 0; i < this.m; i++) {
          if (this.basis[i] < this.n) ray[this.basis[i]] = -this.T[i][q] * dir;
        }
        this.ray = ray;
        return 'unbounded';
      }
      degenerate = step <= FEAS_TOL ? degenerate + 1 : 0;
      for (let i = 0; i < this.m; i++) {
        const t = this.T[i][q];
        if (t !== 0) this.x[this.basis[i]] -= t * dir * step;
      }
      if (r < 0) {
        this.x[q] = dir > 0 ? this.hi[q] : this.lo[q];
        this.iterations++;
        continue;
      }
      const leaving = this.basis[r];
      const rate = -this.T[r][q] * dir;
      this.x[q] += dir * step;
      this.x[leaving] = rate > 0 ? this.hi[leaving] : this.lo[leaving];
      this.pivot(r, q);
      this.refresh(true);
    }
  }

  /**
   * Solve from the current basis.
   *
   * @param maxPivots - Pivot limit of each phase (default `50 (m + n) + 1000`).
   * @returns Status, primal point, duals and reduced costs.
   */
  solve(maxPivots = 50 * (this.m + this.n) + 1000): SimplexSolution {
    this.farkas = null;
    this.ray = null;
    for (let j = 0; j < this.lo.length; j++) {
      if (this.lo[j] > this.hi[j]) {
        this.farkas = Array.from(this.lo, (_, k) => (k === j ? 1 : 0));
        return this.failure('infeasible');
      }
    }
    for (let round = 0; round < 6; round++) {
      this.priceOut();
      const dualFeasible = this.placeNonbasics();
      if (!dualFeasible) {
        // Phase 1 with invented reduced costs that fit the bounds; only feasibility counts.
        for (let j = 0; j < this.d.length; j++) {
          if (this.rowOf[j] >= 0) continue;
          const weight = 1 + ((j * 0.6180339887498949) % 1);
          if (this.x[j] === this.lo[j]) this.d[j] = weight;
          else if (this.x[j] === this.hi[j]) this.d[j] = -weight;
          else this.d[j] = 0;
        }
      }
      this.computeBasics();
      const dual = this.dualPhase(maxPivots, dualFeasible);
      if (dual === 'infeasible') return this.failure('infeasible');
      if (dual === 'limit') return this.failure('iteration-limit');
      this.priceOut();
      const primal = this.primalPhase(maxPivots);
      if (primal === 'unbounded') return this.failure('unbounded');
      if (primal === 'limit') return this.failure('iteration-limit');
      const done = this.finish();
      if (done) return done;
      this.refactor();
    }
    return this.failure('iteration-limit');
  }

  private failure(status: SimplexStatus): SimplexSolution {
    return {
      status,
      x: new Array<number>(this.n).fill(NaN),
      fun: NaN,
      rowDual: new Array<number>(this.m).fill(NaN),
      reducedCost: new Array<number>(this.n).fill(NaN),
      iterations: this.iterations,
    };
  }

  /** Recompute the point and the duals from a fresh factor; null when the check fails. */
  private finish(): SimplexSolution | null {
    const { m, n } = this;
    const B = Array.from({ length: m }, (_, i) =>
      Float64Array.from(this.basis, (j) => this.rows[i][j])
    );
    const factors = m > 0 ? factorDenseLu(B) : { lu: [], perm: [] };
    if (!factors) return null;
    const rhs = new Array<number>(m).fill(0);
    for (let i = 0; i < m; i++) {
      const row = this.rows[i];
      let s = 0;
      for (let j = 0; j < row.length; j++) {
        if (this.rowOf[j] < 0 && this.x[j] !== 0) s -= row[j] * this.x[j];
      }
      rhs[i] = s;
    }
    const xB = solveDenseLu(factors, rhs);
    for (let i = 0; i < m; i++) {
      const j = this.basis[i];
      const tol = 10 * FEAS_TOL * Math.max(1, Math.min(1e6, Math.abs(xB[i])));
      if (xB[i] < this.lo[j] - tol || xB[i] > this.hi[j] + tol) return null;
      this.x[j] = xB[i];
    }
    const y = solveDenseLuTransposed(
      factors,
      this.basis.map((j) => this.cost[j])
    );
    const reducedCost = new Array<number>(n);
    for (let j = 0; j < n; j++) {
      let s = this.cost[j];
      for (let i = 0; i < m; i++) s -= y[i] * this.rows[i][j];
      reducedCost[j] = this.rowOf[j] >= 0 ? 0 : s;
    }
    // A point within rounding of a bound is reported on the bound.
    const x = Array.from({ length: n }, (_, j) => {
      const v = this.x[j];
      return Math.min(this.hi[j], Math.max(this.lo[j], v)) + 0;
    });
    let fun = 0;
    for (let j = 0; j < n; j++) fun += this.cost[j] * x[j];
    return {
      status: 'optimal',
      x,
      fun,
      rowDual: y.map((v, i) => v * this.rowScale[i] + 0),
      reducedCost,
      iterations: this.iterations,
    };
  }

  /**
   * Final tableau data for sensitivity analysis: `rows[i][j]` is the change of basic variable
   * `basis[i]` per unit increase of nonbasic variable `j`. Rows and logicals are in the
   * units of the original problem.
   */
  tableau(): {
    basis: number[];
    rows: number[][];
    values: number[];
    nonbasicAt: ('lower' | 'upper' | 'free' | 'basic')[];
  } {
    const { n } = this;
    const unit = (j: number): number => (j < n ? 1 : 1 / this.rowScale[j - n]);
    return {
      basis: this.basis.slice(),
      rows: this.T.map((row, i) =>
        Array.from(row, (v, j) => (this.rowOf[j] >= 0 ? 0 : (-v * unit(this.basis[i])) / unit(j)))
      ),
      values: Array.from(this.x, (v, j) => v * unit(j)),
      nonbasicAt: Array.from(this.x, (v, j) =>
        this.rowOf[j] >= 0
          ? 'basic'
          : v === this.lo[j]
            ? 'lower'
            : v === this.hi[j]
              ? 'upper'
              : 'free'
      ),
    };
  }
}
