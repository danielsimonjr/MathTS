/**
 * Post-optimal sensitivity analysis of linear programs.
 *
 * @packageDocumentation
 */

import { assertKnownOptions } from '../optimize/validation.js';
import { BoundedSimplex } from './lp-simplex.js';
import {
  readLinearConstraints,
  readProgramVector,
  type LinearConstraintFields,
  type ProgramVector,
} from './program-inputs.js';

/** Closed interval `[lower, upper]`; an end can be infinite. */
export type SensitivityRange = [lower: number, upper: number];

/** Sensitivity of one variable. */
export interface VariableSensitivity {
  /** Value at the solution. */
  value: number;
  /** Change of the optimal value per unit increase of the variable from its bound. */
  reducedCost: number;
  /** Values of the objective coefficient for which this solution stays optimal. */
  coefficientRange: SensitivityRange;
  /** Whether the variable is basic. */
  basic: boolean;
}

/** Sensitivity of one constraint row. */
export interface ConstraintSensitivity {
  /** Row value `aᵢ x`. */
  value: number;
  /** Derivative of the optimal value with respect to the right-hand side. */
  shadowPrice: number;
  /** Right-hand sides for which the shadow price stays valid. */
  rhsRange: SensitivityRange;
  /** Whether the row holds with equality at the basis (nonbasic row). */
  binding: boolean;
}

const FIELDS = new Set(['A', 'b', 'Aeq', 'beq', 'lb', 'ub']);

/**
 * Sensitivity analysis of the linear program `min fᵀx`, `A x ≤ b`, `Aeq x = beq`,
 * `lb ≤ x ≤ ub` at its optimal basis: reduced costs, shadow prices, and the ranges of
 * objective coefficients and right-hand sides that keep the basis optimal. Each range changes
 * one number and holds the others.
 *
 * At a degenerate solution the ranges belong to the basis that the simplex method ended with.
 * They are valid, but another optimal basis can give a wider range.
 *
 * @example
 * const s = new SensitivityAnalysis([-3, -5], {
 *   A: [[1, 0], [0, 2], [3, 2]], b: [4, 12, 18], lb: [0, 0],
 * });
 * s.x; // [2, 6]
 * s.inequalities[1]; // { value: 12, shadowPrice: -1.5, rhsRange: [6, 18], binding: true }
 */
export class SensitivityAnalysis {
  /** Optimal point. */
  readonly x: number[];
  /** Optimal value. */
  readonly fun: number;
  /** One entry per variable. */
  readonly variables: VariableSensitivity[];
  /** One entry per row of `A`. */
  readonly inequalities: ConstraintSensitivity[];
  /** One entry per row of `Aeq`. */
  readonly equalities: ConstraintSensitivity[];

  /**
   * Solve the linear program and analyse its optimal basis.
   *
   * @param f - Objective coefficients.
   * @param constraints - Constraints and bounds (a variable without bounds is free).
   * @throws {RangeError} When the program has no optimal solution.
   */
  constructor(f: ProgramVector, constraints: LinearConstraintFields = {}) {
    const fn = 'SensitivityAnalysis';
    assertKnownOptions(fn, constraints, FIELDS);
    const c = readProgramVector(fn, f, 'f');
    const n = c.length;
    const cons = readLinearConstraints(fn, n, constraints);
    const lo = [...cons.lb, ...cons.A.map(() => -Infinity), ...cons.beq];
    const hi = [...cons.ub, ...cons.b, ...cons.beq];
    const solver = new BoundedSimplex({
      c,
      A: [...cons.A, ...cons.Aeq],
      rowLo: lo.slice(n),
      rowHi: hi.slice(n),
      lb: cons.lb,
      ub: cons.ub,
    });
    const r = solver.solve();
    if (r.status !== 'optimal') {
      throw new RangeError(`${fn}: the linear program has no optimal solution (${r.status})`);
    }
    const { basis, rows, values, nonbasicAt } = solver.tableau();
    /** Objective change per unit increase of a nonbasic variable or row. */
    const price = [...r.reducedCost, ...r.rowDual];
    const rowOf = new Map(basis.map((j, i) => [j, i]));

    this.x = r.x;
    this.fun = r.fun;
    this.variables = c.map((cj, j) => {
      const row = rowOf.get(j);
      let range: SensitivityRange = [-Infinity, Infinity];
      if (row === undefined) {
        const slack = cj - price[j];
        // Row prices, not this cost, decide a fixed variable.
        if (lo[j] !== hi[j]) {
          if (nonbasicAt[j] === 'lower') range = [slack, Infinity];
          else if (nonbasicAt[j] === 'upper') range = [-Infinity, slack];
          else range = [cj, cj];
        }
      } else {
        nonbasicAt.forEach((at, k) => {
          if (at === 'basic' || lo[k] === hi[k]) return;
          const t = rows[row][k];
          if (Math.abs(t) <= 1e-11) return;
          // The price d + δ t must keep its sign.
          const step = cj - price[k] / t;
          if (at === 'free') range = [cj, cj];
          else if (t > 0 === (at === 'lower')) range[0] = Math.max(range[0], step);
          else range[1] = Math.min(range[1], step);
        });
      }
      return {
        value: r.x[j],
        reducedCost: r.reducedCost[j],
        coefficientRange: range,
        basic: row !== undefined,
      };
    });
    const analyse = (i: number, rhs: number): ConstraintSensitivity => {
      const k = n + i;
      const binding = !rowOf.has(k);
      let range: SensitivityRange = [-Infinity, Infinity];
      if (!binding) range = lo[k] === hi[k] ? [rhs, rhs] : [values[k], Infinity];
      else {
        basis.forEach((j, b) => {
          const t = rows[b][k];
          if (Math.abs(t) <= 1e-11) return;
          const up = rhs + (hi[j] - values[j]) / t;
          const down = rhs + (lo[j] - values[j]) / t;
          range = [Math.max(range[0], Math.min(up, down)), Math.min(range[1], Math.max(up, down))];
        });
      }
      return { value: values[k], shadowPrice: r.rowDual[i], rhsRange: range, binding };
    };
    this.inequalities = cons.b.map((rhs, i) => analyse(i, rhs));
    this.equalities = cons.beq.map((rhs, i) => analyse(cons.A.length + i, rhs));
  }
}
