/**
 * Issue #1637: cone, semidefinite, geometric, convex, robust, parametric and fractional
 * programs, minimax and goal attainment.
 *
 * Expected values: cone-convex-1637-ref.json, written by cone-convex-1637-ref.py with cvxpy
 * 1.10.0 + Clarabel 0.11.1 and SciPy 1.18.1 (HiGHS). Clarabel stops at 1e-9 to 1e-12, so values
 * are compared to 8 decimals and points (which are less exact at a flat optimum) to 5 or 6.
 * Closed forms are named at the test.
 */

import { describe, it, expect } from 'vitest';
import {
  ConicOptimization,
  ConvexOptimization,
  GeometricOptimization,
  LinearFractionalOptimization,
  ParametricConvexOptimization,
  RobustConvexOptimization,
  SecondOrderConeConstraint,
  SecondOrderConeOptimization,
  SemidefiniteOptimization,
  coneprog,
  conicOptimization,
  convexOptimization,
  fgoalattain,
  fminimax,
  geometricOptimization,
  linearFractionalOptimization,
  parametricConvexOptimization,
  robustConvexOptimization,
  secondOrderConeOptimization,
  secondordercone,
  semidefiniteOptimization,
} from '../../../src/index.js';
import ref from './cone-convex-1637-ref.json';

const dot = (a: readonly number[], b: readonly number[]): number =>
  a.reduce((s, v, i) => s + v * b[i], 0);
const near = (a: readonly number[], b: readonly number[], digits: number): void => {
  expect(a.length).toBe(b.length);
  a.forEach((v, i) => expect(v).toBeCloseTo(b[i], digits));
};

describe('coneprog and secondordercone', () => {
  it('equals Clarabel and satisfies the KKT conditions', () => {
    for (const q of ref.cones) {
      const n = q.f.length;
      const cones = q.cones.map((k) => secondordercone(k.A, k.b, k.d, k.gamma));
      const r = coneprog(q.f, cones, { A: q.A, b: q.b, lb: -3, ub: 3 });
      expect(r.exitflag).toBe(1);
      expect(r.fun).toBeCloseTo(q.fun, 8);
      near(r.x, q.x, 5);
      for (const k of cones) expect(k.violation(r.x)).toBeLessThan(1e-8);
      const { ineqlin, lower, upper, soc } = r.lambda;
      for (let j = 0; j < n; j++) {
        let g = q.f[j] - lower[j] + upper[j];
        q.A.forEach((row, i) => (g += ineqlin[i] * row[j]));
        q.cones.forEach((k, i) => {
          g -= soc[i][0] * k.d[j];
          k.A.forEach((row, l) => (g -= soc[i][l + 1] * row[j]));
        });
        expect(Math.abs(g)).toBeLessThan(1e-7);
      }
      soc.forEach((z) => expect(z[0]).toBeGreaterThanOrEqual(Math.hypot(...z.slice(1)) - 1e-9));
    }
  });

  it('reports infeasible and unbounded programs and checks the input', () => {
    const ball = secondordercone(
      [
        [1, 0],
        [0, 1],
      ],
      [0, 0],
      [0, 0],
      -1
    );
    expect(ball).toBeInstanceOf(SecondOrderConeConstraint);
    expect(coneprog([1, 0], ball, { lb: [2, 0] }).exitflag).toBe(-2);
    expect(coneprog([1, 0], [], {}).exitflag).toBe(-3);
    expect(coneprog([3, 4], ball).fun).toBeCloseTo(-5, 9);
    expect(() => secondordercone([[1]], [0, 0], [0], 0)).toThrow(RangeError);
    expect(() => secondordercone([[1]], [0], [0], NaN)).toThrow(TypeError);
    expect(() => coneprog([1], [{}] as never)).toThrow(TypeError);
    expect(() => coneprog([1, 2, 3], ball)).toThrow(RangeError);
  });
});

describe('Wolfram conic forms', () => {
  it('secondOrderConeOptimization equals Clarabel', () => {
    for (const q of ref.cones) {
      const n = q.f.length;
      const unit = (j: number, v: number): number[] =>
        Array.from({ length: n }, (_, k) => (k === j ? v : 0));
      const rows = [
        ...q.A.map((row, i) => [row.map((v) => 0 - v), q.b[i]] as const),
        ...q.f.flatMap((_, j) => [[unit(j, 1), 3] as const, [unit(j, -1), 3] as const]),
      ];
      const r = secondOrderConeOptimization(q.f, [
        ...q.cones.map((k) => ({
          a: k.A,
          b: k.b.map((v) => 0 - v),
          alpha: k.d,
          beta: -k.gamma,
        })),
        // A linear row is a norm of the zero vector.
        ...rows.map(([alpha, beta]) => ({ a: [unit(0, 0)], b: [0], alpha, beta })),
      ]);
      expect(r.fun).toBeCloseTo(q.fun, 7);
      expect(r.dualMaximum).toBeCloseTo(q.fun, 7);
    }
    expect(SecondOrderConeOptimization).toBe(secondOrderConeOptimization);
  });

  it('semidefiniteOptimization equals Clarabel with a semidefinite slack', () => {
    for (const q of ref.sdp) {
      const r = semidefiniteOptimization(q.c, q.matrices);
      expect(r.status).toBe('optimal');
      expect(r.fun).toBeCloseTo(q.fun, 7);
      expect(r.dualMaximum).toBeCloseTo(q.fun, 7);
      const S = r.slack[0] as number[][];
      const Z = r.dual[0] as number[][];
      // Complementary slackness: <S, Z> = 0.
      expect(Math.abs(S.reduce((s, row, i) => s + dot(row, Z[i]), 0))).toBeLessThan(1e-7);
    }
    expect(SemidefiniteOptimization).toBe(semidefiniteOptimization);
  });

  it('semidefiniteOptimization gives the largest eigenvalue 3 of [[2, 1], [1, 2]]', () => {
    const r = semidefiniteOptimization(
      [1],
      [
        [
          [-2, -1],
          [-1, -2],
        ],
        [
          [1, 0],
          [0, 1],
        ],
      ]
    );
    expect(r.fun).toBeCloseTo(3, 9);
    expect(() => semidefiniteOptimization([1], [[[1]]])).toThrow(TypeError);
    expect(() =>
      semidefiniteOptimization(
        [1],
        [
          [
            [1, 2],
            [0, 1],
          ],
          [
            [1, 0],
            [0, 1],
          ],
        ]
      )
    ).toThrow(/symmetric/);
  });

  it('conicOptimization handles exponential and power cones', () => {
    // max Σ w log x with A x ≤ b, as t ≤ log x: (x, 1, t) in the exponential cone
    const { A, b, w, fun, x } = ref.logSum;
    const n = w.length;
    const zero = new Array<number>(n).fill(0);
    const unit = (j: number): number[] => zero.map((_, k) => (k === j ? 1 : 0));
    const r = conicOptimization(
      [...zero, ...w.map((v) => 0 - v)],
      [
        { a: A.map((row) => [...row.map((v) => 0 - v), ...zero]), b },
        ...w.map((_, j) => ({
          a: [
            [...unit(j), ...zero],
            [...zero, ...zero],
            [...zero, ...unit(j)],
          ],
          b: [0, 1, 0],
          cone: 'ExponentialCone' as const,
        })),
      ]
    );
    expect(r.fun).toBeCloseTo(fun, 7);
    near(r.x.slice(0, n), x, 5);
    const p = ref.power;
    const s = conicOptimization(
      [0, 0, -1],
      [
        {
          a: [
            [1, 0, 0],
            [0, 1, 0],
            [0, 0, 1],
          ],
          cone: ['PowerCone', p.alpha],
        },
        { a: [[-1, -2, 0]], b: [3] },
      ]
    );
    expect(-s.fun).toBeCloseTo(p.fun, 7);
    near(s.x, p.x, 5);
    expect(ConicOptimization).toBe(conicOptimization);
  });

  it('conicOptimization solves the dual cones and reports infeasible problems', () => {
    // Dual exponential cone {w < 0, u ≥ -w exp(v/w - 1)}: with w = -1, v = 0 the least u is 1/e.
    const r = conicOptimization(
      [1],
      [{ a: [[1], [0], [0]], b: [0, 0, -1], cone: 'DualExponentialCone' }]
    );
    expect(r.fun).toBeCloseTo(Math.exp(-1), 8);
    // Dual power cone (α = 1/2): (2x)^½ (2y)^½ ≥ |z| at y = z = 1 gives x = 1/4.
    const s = conicOptimization(
      [1],
      [{ a: [[1], [0], [0]], b: [0, 1, 1], cone: ['DualPowerCone', 0.5] }]
    );
    expect(s.fun).toBeCloseTo(0.25, 8);
    const none = conicOptimization([1], [{ a: [[1], [-1]], b: [0, -1] }]);
    expect([none.status, none.fun]).toEqual(['infeasible', Infinity]);
    expect(() => conicOptimization([1], [{ a: [[1]], cone: 'Cone' as 'NormCone' }])).toThrow(
      TypeError
    );
    expect(() => conicOptimization([1], [{ a: [[1]], cone: ['PowerCone', 1.5] }])).toThrow(
      RangeError
    );
  });
});

describe('geometricOptimization', () => {
  it('equals cvxpy in its geometric mode', () => {
    for (const q of ref.geometric) {
      const r = geometricOptimization(q.objective, [{ posynomial: q.limit }]);
      expect(r.success).toBe(true);
      expect(r.fun / q.fun).toBeCloseTo(1, 8);
      near(r.x, q.x, 5);
    }
    expect(GeometricOptimization).toBe(geometricOptimization);
  });

  it('handles monomial equalities, infeasible and unattained programs', () => {
    const x = { coef: 1, powers: [1, 0] };
    const y = { coef: 1, powers: [0, 1] };
    // x + y with x y = 9: the arithmetic-geometric mean gives x = y = 3.
    const r = geometricOptimization([x, y], [{ monomial: { coef: 1, powers: [1, 1] }, equals: 9 }]);
    near(r.x, [3, 3], 6);
    expect(
      geometricOptimization(
        [x],
        [{ posynomial: [x], atMost: 1 }, { posynomial: [{ coef: 2, powers: [-1, 0] }] }]
      ).status
    ).toBe('infeasible');
    expect(geometricOptimization([x]).status).toBe('unbounded');
    expect(() => geometricOptimization([{ coef: -1, powers: [1] }])).toThrow(RangeError);
    expect(() => geometricOptimization([])).toThrow(TypeError);
  });
});

describe('convexOptimization', () => {
  const logSumExp =
    (q: (typeof ref.convex)[number]) =>
    (x: number[]): number => {
      const z = q.A.map((row, i) => dot(row, x) + q.b[i]);
      const top = Math.max(...z);
      return (
        top + Math.log(z.reduce((s, v) => s + Math.exp(v - top), 0)) + 0.1 * dot(x, x) + dot(q.c, x)
      );
    };

  it('equals Clarabel with a ball, an equality and bounds', () => {
    for (const q of ref.convex) {
      const n = q.c.length;
      const r = convexOptimization(logSumExp(q), {
        x0: new Array<number>(n).fill(0),
        constraints: [(x) => x.reduce((s, v) => s + (v - 0.5) ** 2, 0) - 1],
        Aeq: [new Array<number>(n).fill(1)],
        beq: [0.8],
        lb: -0.2,
      });
      expect(r.success).toBe(true);
      expect(r.fun).toBeCloseTo(q.fun, 8);
      near(r.x, q.x, 5);
      expect(r.nonlinear[0]).toBeCloseTo(q.ball, 5);
    }
    expect(ConvexOptimization).toBe(convexOptimization);
  });

  it('accepts exact derivatives and finds ln(2)/3', () => {
    const r = convexOptimization(
      {
        fun: ([x]) => Math.exp(x) + Math.exp(-2 * x),
        grad: ([x]) => [Math.exp(x) - 2 * Math.exp(-2 * x)],
        hess: ([x]) => [[Math.exp(x) + 4 * Math.exp(-2 * x)]],
      },
      { x0: [3] }
    );
    expect(r.x[0]).toBeCloseTo(Math.LN2 / 3, 11);
  });

  it('detects infeasible, unbounded and nonconvex problems', () => {
    const far = { constraints: [(x: number[]) => x[0] ** 2 - 1], x0: [0], lb: [2] };
    expect(convexOptimization((x) => x[0], far).status).toBe('infeasible');
    expect(convexOptimization((x) => x[0], { x0: [0] }).status).toBe('unbounded');
    expect(() => convexOptimization((x) => -(x[0] ** 2), { x0: [1], lb: [0], ub: [2] })).toThrow(
      RangeError
    );
    expect(() => convexOptimization((x) => x[0], {})).toThrow(TypeError);
  });
});

describe('parametricConvexOptimization', () => {
  it('follows the closed form min (x - a)² with x ≤ b', () => {
    const solve = parametricConvexOptimization((a, b) => ({
      objective: (x) => (x[0] - a) ** 2,
      x0: [0],
      ub: [b],
    }));
    for (const [a, b] of [
      [3, 1],
      [0, 1],
      [2.5, -1],
    ]) {
      const gap = Math.max(0, a - b);
      expect(solve(a, b).fun).toBeCloseTo(gap ** 2, 9);
      near(solve.gradient(a, b), [2 * gap, -2 * gap], 6);
    }
    expect(() => solve(NaN, 1)).toThrow(RangeError);
    expect(ParametricConvexOptimization).toBe(parametricConvexOptimization);
  });
});

describe('robustConvexOptimization', () => {
  it('equals the exact deterministic counterparts solved by Clarabel', () => {
    for (const q of ref.robust) {
      const f = (x: number[]): number => dot(x, x) / 2 - dot(q.c, x);
      const constraints = [(x: number[], p: number[]): number => dot(p, x) - 1];
      const sets = [
        [q.ball, { kind: 'ball' as const, center: q.a, radius: q.rho }],
        [
          q.box,
          { kind: 'box' as const, lb: q.a.map((v) => v - q.rho), ub: q.a.map((v) => v + q.rho) },
        ],
        [q.polytope, { kind: 'polytope' as const, vertices: q.vertices }],
        [q.polytope, { kind: 'finite' as const, points: q.vertices }],
      ] as const;
      for (const [expected, uncertainty] of sets) {
        const r = robustConvexOptimization(f, { constraints, uncertainty, x0: [0, 0, 0] });
        expect(r.success).toBe(true);
        // The ball needs cutting planes; they stop at a violation of 1e-9.
        expect(r.fun).toBeCloseTo(expected.fun, 7);
        near(r.x, expected.x, 4);
      }
    }
    expect(RobustConvexOptimization).toBe(robustConvexOptimization);
  });

  it('checks the uncertainty set', () => {
    const bad = { kind: 'cube', lb: [0], ub: [1] } as never;
    expect(() => robustConvexOptimization((x) => x[0], { uncertainty: bad, x0: [0] })).toThrow(
      TypeError
    );
    expect(() =>
      robustConvexOptimization((x) => x[0], {
        uncertainty: { kind: 'box', lb: [1], ub: [0] },
        x0: [0],
      })
    ).toThrow(RangeError);
  });
});

describe('linearFractionalOptimization', () => {
  it('equals Dinkelbach iteration on HiGHS', () => {
    for (const q of ref.fractional) {
      const n = q.alpha.length;
      const unit = (j: number, v: number): number[] =>
        Array.from({ length: n }, (_, k) => (k === j ? v : 0));
      const a = [
        ...q.a.map((row) => row.map((v) => 0 - v)),
        ...q.alpha.map((_, j) => unit(j, 1)),
        ...q.alpha.map((_, j) => unit(j, -1)),
      ];
      const b = [...q.b, ...q.alpha.map(() => 0), ...q.alpha.map(() => 5)];
      const r = linearFractionalOptimization(q, { a, b });
      expect(r.status).toBe('optimal');
      expect(r.fun).toBeCloseTo(q.fun, 11);
      a.forEach((row, i) => expect(dot(row, r.x) + b[i]).toBeGreaterThan(-1e-9));
    }
    expect(LinearFractionalOptimization).toBe(linearFractionalOptimization);
  });

  it('handles equalities, unattained infima and a denominator that changes sign', () => {
    const line = { alpha: [1], beta: 1, gamma: [1], delta: 2 };
    expect(linearFractionalOptimization(line, { a: [[1], [-1]], b: [0, 3] }).fun).toBeCloseTo(
      0.5,
      12
    );
    expect(
      linearFractionalOptimization(line, undefined, { aeq: [[1]], beq: [-3] }).fun
    ).toBeCloseTo(0.8, 12);
    // (1)/(x + 1) for x ≥ 0 tends to 0
    const tail = linearFractionalOptimization(
      { alpha: [0], beta: 1, gamma: [1], delta: 1 },
      { a: [[1]], b: [0] }
    );
    expect([tail.status, tail.success]).toEqual(['unattained', false]);
    expect(tail.fun).toBeCloseTo(0, 12);
    expect(linearFractionalOptimization(line, { a: [[1], [-1]], b: [-2, 1] }).status).toBe(
      'infeasible'
    );
    expect(() => linearFractionalOptimization(line, { a: [[1], [-1]], b: [5, 5] })).toThrow(
      RangeError
    );
  });
});

describe('fminimax and fgoalattain', () => {
  const box = { A: [[1, 1, 1]], b: [0.5] };
  it('equal the epigraph programs solved by Clarabel', () => {
    for (const q of ref.minimax) {
      const n = q.M[0].length;
      const cons = {
        A: [box.A[0].slice(0, n)],
        b: box.b,
        lb: q.x.map(() => -1),
        ub: q.x.map(() => 1),
      };
      const linear = (x: number[]): number[] => q.M.map((row, i) => dot(row, x) - q.q[i]);
      const squares = (x: number[]): number[] => linear(x).map((v) => v * v);
      const x0 = q.x.map(() => 0);
      const r = fminimax(squares, x0, cons);
      expect(r.exitflag).toBe(1);
      expect(r.maxfval).toBeCloseTo(q.minimax, 8);
      // The objective multipliers are a convex combination.
      expect(r.objectiveMultipliers.reduce((s, v) => s + v, 0)).toBeCloseTo(1, 6);
      expect(fminimax(linear, x0, { ...cons, absoluteMaxObjectiveCount: 2 }).maxfval).toBeCloseTo(
        q.absolute,
        8
      );
      const g = fgoalattain(squares, x0, q.goal, q.weight, cons);
      expect(g.exitflag).toBe(1);
      expect(g.attainfactor).toBeCloseTo(q.attain, 7);
      expect(
        fgoalattain(linear, x0, q.goal, q.weight, { ...cons, equalityGoalCount: 2 }).attainfactor
      ).toBeCloseTo(q.equality, 7);
    }
  });

  it('treat zero weights as hard limits and check their input', () => {
    const F = (x: number[]): number[] => [x[0] ** 2, (x[0] - 2) ** 2];
    // x² ≤ 1 is hard, so (x - 2)² - γ ≤ 0 gives x = 1, γ = 1.
    const r = fgoalattain(F, [0], [1, 0], [0, 1]);
    expect(r.x[0]).toBeCloseTo(1, 6);
    expect(r.attainfactor).toBeCloseTo(1, 6);
    expect(fminimax(F, [0], { nonlcon: (x) => ({ c: [x[0] - 0.5] }) }).maxfval).toBeCloseTo(
      2.25,
      7
    );
    expect(() => fgoalattain(F, [0], [1], [1, 1])).toThrow(RangeError);
    expect(() => fminimax(F, [0], { absoluteMaxObjectiveCount: 3 })).toThrow(RangeError);
    expect(() => fminimax(F, [NaN])).toThrow(TypeError);
  });
});
