/**
 * Issue #1637: linear, quadratic and mixed-integer programs, sensitivity and infeasible subsets.
 *
 * Expected values: linear-integer-1637-ref.json, written by linear-integer-1637-ref.py with
 * HiGHS (SciPy 1.18.1, highspy 1.16.1), GNU Octave 8.4.0 glpk, and cvxpy 1.10.0 + Clarabel
 * 0.11.1. The irreducible infeasible subsets come from enumeration of every subset.
 */

import { describe, it, expect } from 'vitest';
import {
  InfeasibleSubset,
  IntegerConstraint,
  LinearConstraint,
  OptimWarmStart,
  SensitivityAnalysis,
  findiis,
  integerConstraint,
  intlinprog,
  linprog,
  milp,
  optimwarmstart,
  quadprog,
} from '../../../src/index.js';
import ref from './linear-integer-1637-ref.json';

type Bound = number | null;
const low = (v: readonly Bound[]): number[] => v.map((e) => e ?? -Infinity);
const high = (v: readonly Bound[]): number[] => v.map((e) => e ?? Infinity);
const near = (a: readonly number[], b: readonly number[], digits: number): void => {
  expect(a.length).toBe(b.length);
  a.forEach((v, i) => expect(v).toBeCloseTo(b[i], digits));
};

describe('linprog algorithms and multipliers', () => {
  const algorithms = ['simplex', 'dual-simplex', 'interior-point'] as const;
  it.each(algorithms)('%s equals HiGHS in x, value and lambda', (algorithm) => {
    for (const q of ref.linprog) {
      const r = linprog(q.c, {
        A_ub: q.A,
        b_ub: q.b,
        ...(q.Aeq.length > 0 ? { A_eq: q.Aeq, b_eq: q.beq } : {}),
        bounds: q.lb.map((lo, j) => [lo, q.ub[j]] as [Bound, Bound]),
        algorithm,
      });
      expect(r.status).toBe(q.status);
      if (q.status !== 'optimal') continue;
      // The interior-point method stops at a relative tolerance of 1e-9.
      const digits = algorithm === 'interior-point' ? 6 : 9;
      near(r.x, q.x!, digits);
      expect(r.fun).toBeCloseTo(q.fun!, digits);
      near(r.lambda!.ineqlin, q.ineqlin!, digits);
      near(r.lambda!.eqlin, q.eqlin!, digits);
      near(r.lambda!.lower, q.lower!, digits);
      near(r.lambda!.upper, q.upper!, digits);
    }
  });

  it('keeps the default result and adds the details on request', () => {
    const opts = {
      A_ub: [[1, 1]],
      b_ub: [4],
      bounds: [[0, null] as [number, null], [0, 3] as [number, number]],
    };
    expect(Object.keys(linprog([-1, -2], opts)).sort()).toEqual(['fun', 'status', 'success', 'x']);
    const full = linprog([-1, -2], { ...opts, fullOutput: true });
    expect(full.lambda).toEqual({ ineqlin: [1], eqlin: [], lower: [0, 0], upper: [0, 1] });
    expect(full.slack).toEqual([0]);
  });

  it('rejects an unknown algorithm and option', () => {
    const bad = { algorithm: 'primal' } as never;
    expect(() => linprog([1], bad)).toThrow(TypeError);
    expect(() => linprog([1], { boundz: [] } as object)).toThrow(TypeError);
  });
});

describe('quadprog and optimwarmstart', () => {
  it.each(['active-set', 'interior-point'] as const)('%s equals Clarabel', (algorithm) => {
    for (const q of ref.quadprog) {
      const { x, fun, ineqlin, H, f, ...cons } = q;
      const r = quadprog(H, f, { ...cons, algorithm });
      expect(r.exitflag).toBe(1);
      near(r.x, x, 8);
      expect(r.fun).toBeCloseTo(fun, 9);
      near(r.lambda.ineqlin, ineqlin, 7);
    }
  });

  it('warm starts reach the same solution and carry the new point', () => {
    const { H, f, A, b, x } = ref.quadprog[0];
    const q = ref.quadprog[0];
    const cons = { A, b, Aeq: q.Aeq, beq: q.beq, lb: q.lb, ub: q.ub };
    const start = optimwarmstart(new Array<number>(x.length).fill(0), { maxIter: 500 });
    expect(start).toBeInstanceOf(OptimWarmStart);
    const first = quadprog(H, f, { ...cons, x0: start });
    near(first.x, x, 8);
    near(first.warmStart!.x, x, 8);
    const again = quadprog(H, f, { ...cons, x0: first.warmStart });
    near(again.x, x, 8);
    expect(again.nit).toBeLessThanOrEqual(first.nit);
    expect(again.warmStart!.options).toEqual({ maxIter: 500 });
    expect(() => optimwarmstart([NaN])).toThrow(TypeError);
    expect(() => optimwarmstart([0], { tolerance: 1 } as object)).toThrow(TypeError);
  });

  it('reports infeasible, unbounded and nonconvex programs', () => {
    const eye = [
      [1, 0],
      [0, 1],
    ];
    expect(
      quadprog(eye, [0, 0], {
        A: [
          [1, 0],
          [-1, 0],
        ],
        b: [0, -1],
      }).exitflag
    ).toBe(-2);
    expect(
      quadprog(
        [
          [1, 0],
          [0, 0],
        ],
        [0, 1],
        {}
      ).exitflag
    ).toBe(-3);
    expect(
      quadprog(
        [
          [1, 0],
          [0, -1],
        ],
        [0, 0],
        {}
      ).exitflag
    ).toBe(-6);
  });
});

describe('milp', () => {
  it('equals SciPy for integer, semicontinuous and semi-integer variables', () => {
    for (const q of ref.milp) {
      const r = milp(q.c, {
        integrality: q.kind as (0 | 1 | 2 | 3)[],
        bounds: { lb: low(q.lb), ub: high(q.ub) },
        constraints: new LinearConstraint(q.A, low(q.lo), high(q.hi)),
      });
      expect(r.success).toBe(q.success);
      if (!q.success) continue;
      expect(r.fun).toBeCloseTo(q.fun!, 9);
      r.x.forEach((v, j) => {
        if (q.kind[j] % 2 === 1) expect(Number.isInteger(v)).toBe(true);
        const inside = v >= q.lb[j]! - 1e-9 && v <= q.ub[j]! + 1e-9;
        expect(inside || (q.kind[j] >= 2 && v === 0)).toBe(true);
      });
    }
  });

  it('checks its input and handles empty and unbounded problems', () => {
    expect(() => milp([1, NaN])).toThrow(RangeError);
    expect(() => milp([1], { integrality: [4] as never })).toThrow(RangeError);
    expect(() => milp([1], { nodes: 1 } as object)).toThrow(TypeError);
    expect(milp([-1], { integrality: [1] }).success).toBe(false);
  });
});

describe('intlinprog and integerConstraint', () => {
  it('equals Octave glpk', () => {
    for (const q of ref.glpk) {
      const r = intlinprog(q.c, q.intcon, { A: q.A, b: q.b, lb: q.lb, ub: q.ub });
      expect(r.exitflag).toBe(1);
      expect(r.fun).toBeCloseTo(q.fun, 9);
      for (const j of q.intcon) expect(Number.isInteger(r.x[j])).toBe(true);
    }
  });

  it('reads extended integer constraints like the SciPy integrality codes', () => {
    for (const q of ref.milp) {
      const of = (k: number): number[] => q.kind.flatMap((v, j) => (v === k ? [j] : []));
      const rows = q.A.flatMap((row, i) => {
        const upper = { row, rhs: q.hi[i]! };
        const lo = q.lo[i];
        return lo === null ? [upper] : [upper, { row: row.map((v) => 0 - v), rhs: -lo }];
      });
      const r = intlinprog(
        q.c,
        integerConstraint({ integer: of(1), semiContinuous: of(2), semiInteger: of(3) }),
        { A: rows.map((e) => e.row), b: rows.map((e) => e.rhs), lb: low(q.lb), ub: high(q.ub) }
      );
      expect(r.exitflag).toBe(q.success ? 1 : -2);
      if (q.success) expect(r.fun).toBeCloseTo(q.fun!, 9);
    }
  });

  it('checks the index lists', () => {
    expect(integerConstraint({ integer: [1] })).toBeInstanceOf(IntegerConstraint);
    expect(() => integerConstraint({ integer: [0], semiInteger: [0] })).toThrow(RangeError);
    expect(() => integerConstraint({ integer: [-1] })).toThrow(RangeError);
    expect(() => intlinprog([1], [1], {})).toThrow(RangeError);
    expect(() => intlinprog([1], integerConstraint({ semiContinuous: [0] }), { lb: [1] })).toThrow(
      /finite upper bound/
    );
    expect(intlinprog([-1], [0], { lb: [0] }).exitflag).toBe(-3);
    expect(intlinprog([1], [0], { lb: [0.2], ub: [0.8] }).exitflag).toBe(-2);
  });
});

describe('SensitivityAnalysis', () => {
  it('equals the ranging and duals of HiGHS', () => {
    for (const q of ref.ranging) {
      const s = new SensitivityAnalysis(q.c, {
        A: q.A,
        b: q.b,
        ...(q.Aeq.length > 0 ? { Aeq: q.Aeq, beq: q.beq } : {}),
        lb: q.lb,
        ub: q.ub,
      });
      near(s.x, q.x, 9);
      s.variables.forEach((v, j) => {
        expect(v.reducedCost).toBeCloseTo(q.reduced[j], 9);
        expect(v.coefficientRange[0]).toBeCloseTo(q.costLow[j] ?? -Infinity, 8);
        expect(v.coefficientRange[1]).toBeCloseTo(q.costHigh[j] ?? Infinity, 8);
      });
      [...s.inequalities, ...s.equalities].forEach((c, i) => {
        expect(c.shadowPrice).toBeCloseTo(q.shadow[i], 9);
        if (c.binding) {
          expect(c.rhsRange[0]).toBeCloseTo(q.rhsLow[i] ?? -Infinity, 8);
          expect(c.rhsRange[1]).toBeCloseTo(q.rhsHigh[i] ?? Infinity, 8);
        } else {
          // HiGHS ranges the activity of a slack row; its limit can fall to the row value.
          expect(c.rhsRange[0]).toBeCloseTo(c.value, 9);
          expect(c.rhsRange[1]).toBe(Infinity);
        }
      });
    }
  });

  it('the shadow price predicts the new optimum inside the range', () => {
    const cons = {
      A: [
        [1, 0],
        [0, 2],
        [3, 2],
      ],
      lb: [0, 0],
    };
    const s = new SensitivityAnalysis([-3, -5], { ...cons, b: [4, 12, 18] });
    const { shadowPrice, rhsRange } = s.inequalities[1];
    expect(shadowPrice).toBeCloseTo(-1.5, 12);
    near(rhsRange, [6, 18], 12);
    const moved = linprog([-3, -5], {
      A_ub: cons.A,
      b_ub: [4, 17, 18],
      bounds: [
        [0, null],
        [0, null],
      ],
    });
    expect(moved.fun).toBeCloseTo(s.fun + 5 * shadowPrice, 10);
  });

  it('rejects programs without an optimum', () => {
    expect(() => new SensitivityAnalysis([-1], { lb: [0] })).toThrow(RangeError);
    expect(() => new SensitivityAnalysis([1], { A: [[1]], b: [1, 2] })).toThrow(RangeError);
  });
});

describe('findiis and InfeasibleSubset', () => {
  it('returns one of the irreducible subsets found by enumeration', () => {
    const key = { ineqlin: 'ineqlin', lower: 'lower', upper: 'upper', eqlin: 'eqlin' };
    for (const q of ref.iis) {
      const n = q.lb.length;
      const r = findiis({
        A: q.A,
        b: q.b,
        lb: q.lb,
        ub: q.ub,
        ...(q.integer ? { intcon: Array.from({ length: n }, (_, j) => j) } : {}),
      });
      expect(r).toBeInstanceOf(InfeasibleSubset);
      expect(r.infeasible && r.irreducible).toBe(true);
      const found = r.members.map((m) => `${key[m.group]}${m.index}`).sort();
      expect(q.subsets).toContainEqual(found);
    }
  });

  it('handles equalities, feasible sets and bad input', () => {
    const r = findiis({
      Aeq: [
        [1, 1],
        [1, 1],
        [1, 0],
      ],
      beq: [1, 2, 0],
    });
    expect(r.indices('eqlin')).toEqual([0, 1]);
    expect(r.toString()).toContain('Aeq[1]');
    expect(findiis({ lb: [0], ub: [1] }).infeasible).toBe(false);
    expect(findiis({ lb: [2], ub: [1] }).members.map((m) => m.name)).toEqual(['lb[0]', 'ub[0]']);
    expect(() => findiis({})).toThrow(TypeError);
    expect(() => findiis({ A: [[1]], b: [NaN] })).toThrow(RangeError);
  });
});
