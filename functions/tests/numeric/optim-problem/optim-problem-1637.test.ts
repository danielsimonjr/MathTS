/**
 * Issue #1637: problems and equation systems in expressions.
 *
 * Expected values: optim-problem-1637-ref.json, written by optim-problem-1637-ref.py. It solves
 * the matrix form of each problem with SciPy 1.18.1 and CVXPY 1.10 with Clarabel 0.11.1.
 */

import { describe, it, expect } from 'vitest';
import {
  GlobalSearch,
  MultiStart,
  EquationProblem,
  OptimizationProblem,
  OptimizationValues,
  eqnproblem,
  evaluateOptimExpr,
  findiis,
  issatisfied,
  optimeq,
  optimproblem,
  optimvalues,
  optimvar,
  prob2struct,
  solveOptimProblem,
  solvers,
  varindex,
} from '../../../src/index.js';
import ref from './optim-problem-1637-ref.json';

const near = (got: unknown, expected: number[] | number[][], digits: number): void => {
  const flat = (v: unknown): number[] => (Array.isArray(v) ? v.flatMap(flat) : [v as number]);
  const [x, y] = [flat(got), flat(expected)];
  expect(x).toHaveLength(y.length);
  x.forEach((v, i) => expect(v).toBeCloseTo(y[i], digits));
};

describe('linear and integer problems', () => {
  it('transportation problem with named multipliers', () => {
    const q = ref.transport;
    const x = optimvar('x', ['A', 'B', 'C'], 4, { lowerBound: 0 });
    const prob = optimproblem({
      objective: x.dot(q.cost),
      constraints: { supply: x.sum(1).le(q.supply), demand: x.sum(0).eq(q.demand) },
    });
    expect(prob).toBeInstanceOf(OptimizationProblem);
    expect(solvers(prob).default).toBe('linprog');
    const r = solveOptimProblem(prob);
    expect([r.solver, r.exitflag, r.success]).toEqual(['linprog', 1, true]);
    expect(r.fval).toBeCloseTo(q.fun, 10);
    near(r.sol.x, q.x, 10);
    // SciPy's marginals are the negative of the multipliers.
    near(r.lambda?.constraints.supply, q.supplyDual, 10);
    near(r.lambda?.constraints.demand, q.demandDual, 10);
    expect(issatisfied(prob, r.sol).allSatisfied).toBe(true);
    // The same optimum with other solvers that accept the problem.
    const cone = solveOptimProblem(prob, undefined, { solver: 'coneprog' });
    expect(cone.fval).toBeCloseTo(q.fun, 6);
  });

  it('integer problem with a maximization', () => {
    const q = ref.knapsack;
    const x = optimvar('x', 4, { type: 'integer', lowerBound: 0, upperBound: 3 });
    const y = optimvar('y', { type: 'integer', lowerBound: 0, upperBound: 1 });
    const prob = optimproblem({
      objectiveSense: 'maximize',
      objective: x.dot(q.value).minus(y.times(5)),
      constraints: x.dot(q.weight).le(y.times(25)),
    });
    expect(solvers(prob)).toEqual({
      default: 'intlinprog',
      valid: ['intlinprog', 'ga', 'surrogateopt'],
    });
    const r = prob.solve();
    expect(r.fval).toBeCloseTo(q.fun, 10);
    expect(r.sol.y).toBe(1);
    expect((r.sol.x as number[]).every(Number.isInteger)).toBe(true);
    expect(prob.solve(undefined, { solver: 'ga' }).fval).toBeCloseTo(q.fun, 6);
    expect(() => prob.solve(undefined, { solver: 'linprog' })).toThrow(RangeError);
  });

  it('semicontinuous variables, infeasible and unbounded problems', () => {
    // x is 0 or in [2, 5]: with x ≥ 1 the cheapest value is 2.
    const x = optimvar('x', { type: 'semi-continuous', lowerBound: 2, upperBound: 5 });
    expect(optimproblem({ objective: x, constraints: x.ge(1) }).solve().sol).toEqual({ x: 2 });
    const u = optimvar('u', 2);
    const none = optimproblem({
      objective: u.sum(),
      constraints: { a: u.sum().ge(3), b: u.le(1) },
    }).solve();
    expect([none.exitflag, none.success]).toEqual([-2, false]);
    expect(none.sol.u).toEqual([NaN, NaN]);
    expect(optimproblem({ objective: u.sum() }).solve().exitflag).toBe(-3);
    expect(() => optimproblem({}).solve()).toThrow(RangeError);
  });
});

describe('quadratic, cone and nonlinear problems', () => {
  const { F, mu } = ref.portfolio;
  const weights = optimvar('w', 4, { lowerBound: 0 });
  const risk = weights.premultiply(F);

  it('quadratic objective picks quadprog', () => {
    const prob = optimproblem({
      objective: risk.power(2).sum().minus(weights.dot(mu)),
      constraints: { budget: weights.sum().eq(1) },
    });
    expect(solvers(prob).default).toBe('quadprog');
    const r = prob.solve();
    expect(r.fval).toBeCloseTo(ref.portfolio.fun, 9);
    near(r.sol.w, ref.portfolio.x, 7);
    const s = prob2struct(prob);
    expect(s.Aeq).toEqual([[1, 1, 1, 1]]);
    // ½ H = FᵀF
    s.H?.forEach((row, i) =>
      row.forEach((v, j) =>
        expect(v / 2).toBeCloseTo(
          F.reduce((t, f) => t + f[i] * f[j], 0),
          12
        )
      )
    );
    const start = { w: [0.25, 0.25, 0.25, 0.25] };
    expect(prob.solve(start, { solver: 'fmincon' }).fval).toBeCloseTo(ref.portfolio.fun, 7);
  });

  it('a norm constraint picks coneprog', () => {
    const prob = optimproblem({
      objectiveSense: 'maximize',
      objective: weights.dot(mu),
      constraints: { budget: weights.sum().eq(1), risk: risk.norm().le(1) },
    });
    expect(solvers(prob).default).toBe('coneprog');
    const r = prob.solve();
    expect(r.fval).toBeCloseTo(ref.riskLimit.fun, 8);
    // The objective is flat along the cone, so x has half the digits of the value: two runs of
    // Clarabel with tolerances 1e-11 and 1e-13 differ by 6e-7.
    near(r.sol.w, ref.riskLimit.x, 5);
    // The multiplier of the risk limit is the derivative of the optimum with respect to it.
    const shifted = (limit: number): number =>
      optimproblem({
        objectiveSense: 'maximize',
        objective: weights.dot(mu),
        constraints: { budget: weights.sum().eq(1), risk: risk.norm().le(limit) },
      }).solve().fval as number;
    const slope = (shifted(1.0005) - shifted(0.9995)) / 0.001;
    expect(r.lambda?.constraints.risk).toBeCloseTo(slope, 4);
  });

  it('nonlinear problem with fmincon, GlobalSearch, MultiStart, ga and patternsearch', () => {
    const x = optimvar('x');
    const y = optimvar('y');
    const poly = x
      .power(2)
      .times(4)
      .plus(y.power(2).times(2))
      .plus(x.times(y).times(4))
      .plus(y.times(2))
      .plus(1);
    const prob = optimproblem({
      objective: x.apply('exp').times(poly),
      constraints: {
        low: x.times(y).minus(x).minus(y).plus(1.5).le(0),
        high: x.times(y).ge(-10),
      },
    });
    const start = { x: -1, y: 1 };
    const r = prob.solve(start);
    expect(r.solver).toBe('fmincon');
    expect(r.fval).toBeCloseTo(ref.expProgram.fun, 8);
    expect(r.sol.x).toBeCloseTo(ref.expProgram.x[0], 4);
    expect(() => prob.solve()).toThrow(TypeError);
    x.lowerBound = -12;
    x.upperBound = 12;
    y.lowerBound = -12;
    y.upperBound = 12;
    const many = prob.solve(start, { solver: new MultiStart(), minNumStartPoints: 5 });
    expect(many.solver).toBe('MultiStart');
    expect(many.fval).toBeCloseTo(ref.expProgram.fun, 7);
    const wide = prob.solve(start, {
      solver: new GlobalSearch({ numTrialPoints: 200, numStageOnePoints: 50 }),
    });
    expect([wide.solver, wide.success]).toEqual(['GlobalSearch', true]);
    expect(wide.fval).toBeLessThanOrEqual(ref.expProgram.fun + 1e-7);
    const poll = prob.solve(start, { solver: 'patternsearch' });
    expect(issatisfied(prob, poll.sol, 1e-5).allSatisfied).toBe(true);
  });

  it('a sum of squares of nonlinear terms uses lsqnonlin', () => {
    // Rosenbrock: minimum 0 at (1, 1)
    const x = optimvar('x', 2);
    const e = x
      .at(1)
      .minus(x.at(0).power(2))
      .times(10)
      .power(2)
      .plus(x.at(0).times(-1).plus(1).apply('exp').minus(1).power(2));
    const prob = optimproblem({ objective: e });
    expect(solvers(prob).default).toBe('lsqnonlin');
    near(prob.solve({ x: [-1, 2] }).sol.x, [1, 1], 7);
    near(prob.solve({ x: [-1, 2] }, { solver: 'fminunc' }).sol.x, [1, 1], 5);
  });

  it('several objectives give a Pareto set', () => {
    const x = optimvar('x', { lowerBound: -10, upperBound: 10 });
    const prob = optimproblem({ objective: { first: x.power(2), second: x.minus(2).power(2) } });
    expect(solvers(prob).valid).toEqual(['gamultiobj', 'paretosearch']);
    for (const solver of ['gamultiobj', 'paretosearch'] as const) {
      const r = prob.solve(undefined, { solver });
      expect(r.pareto).toBeInstanceOf(OptimizationValues);
      for (const p of r.pareto ?? []) {
        const f = p.objective as { first: number; second: number };
        expect(Math.sqrt(f.first) + Math.sqrt(f.second)).toBeCloseTo(2, 2);
      }
    }
  });

  it('particleswarm, simulannealbnd and surrogateopt accept box problems', () => {
    const x = optimvar('x', 2, { lowerBound: -5, upperBound: 5 });
    const prob = optimproblem({
      objective: x
        .minus([1, -2])
        .power(4)
        .sum()
        .plus(x.minus([1, -2]).power(2).sum()),
    });
    for (const solver of ['particleswarm', 'simulannealbnd', 'surrogateopt'] as const) {
      const r = prob.solve({ x: [0, 0] }, { solver, options: { hybrid: true } });
      near(r.sol.x, [1, -2], 4);
    }
  });
});

describe('equation problems', () => {
  it('linear systems use mldivide', () => {
    const { M, d, x: expected } = ref.system;
    const x = optimvar('x', 3);
    const prob = eqnproblem({ equations: x.premultiply(M).eq(d) });
    expect(prob).toBeInstanceOf(EquationProblem);
    expect(solvers(prob)).toEqual({
      default: 'mldivide',
      valid: ['mldivide', 'fsolve', 'lsqnonlin'],
    });
    const r = prob.solve();
    near(r.sol.x, expected, 10);
    near(r.fval, [0, 0, 0], 10);
    const same = eqnproblem({
      equations: x
        .premultiply([
          [1, 1, 0],
          [1, 1, 0],
          [0, 0, 1],
        ])
        .eq([1, 2, 3]),
    });
    expect([same.solve().success, same.solve().sol.x]).toEqual([false, [NaN, NaN, NaN]]);
  });

  it('nonlinear systems use fsolve, bounded ones lsqnonlin', () => {
    const x = optimvar('x');
    const y = optimvar('y');
    const equations = { circle: x.power(2).plus(y.power(2)).eq(5), line: y.minus(x).eq(1) };
    const prob = eqnproblem({ equations });
    const r = solveOptimProblem(prob, { x: 2, y: 2 });
    expect(r.solver).toBe('fsolve');
    expect([r.sol.x, r.sol.y]).toEqual([expect.closeTo(1, 10), expect.closeTo(2, 10)]);
    expect(() => prob.solve()).toThrow(TypeError);
    x.upperBound = 0;
    const left = prob.solve({ x: -1, y: 0 });
    expect(left.solver).toBe('lsqnonlin');
    expect([left.sol.x, left.sol.y]).toEqual([expect.closeTo(-2, 8), expect.closeTo(-1, 8)]);
    const z = optimvar('z');
    const none = eqnproblem({ equations: z.power(2).eq(-1) }).solve({ z: 1 });
    expect([none.success, none.exitflag]).toEqual([false, -2]);
    expect(() => eqnproblem({ equations: optimeq(2) }).solve()).toThrow(RangeError);
  });
});

describe('queries', () => {
  const x = optimvar('x', 2, { lowerBound: 0 });
  const b = optimvar('b', { type: 'integer', upperBound: 4 });
  const prob = optimproblem({
    objective: x.dot([1, 2]).plus(b).plus(7),
    constraints: { cover: x.sum().plus(b).ge(1), tie: x.at(0).minus(x.at(1)).eq(0.5) },
  });

  it('varindex and prob2struct use the same columns', () => {
    expect(varindex(prob)).toEqual({ b: [0], x: [1, 2] });
    expect(varindex(prob, 'x')).toEqual([1, 2]);
    const s = prob2struct(prob, { x: [1, 0.5], b: 3 });
    expect(s).toMatchObject({
      solver: 'intlinprog',
      f: [1, 1, 2],
      f0: 7,
      Aineq: [[-1, -1, -1]],
      bineq: [-1],
      Aeq: [[0, 1, -1]],
      beq: [0.5],
      lb: [-Infinity, 0, 0],
      ub: [4, Infinity, Infinity],
      x0: [3, 1, 0.5],
    });
    expect(s.intcon?.integer).toEqual([0]);
    expect(() => varindex(prob, 'q')).toThrow(RangeError);
  });

  it('evaluateOptimExpr, issatisfied and optimvalues', () => {
    const good = { x: [1, 0.5], b: 3 };
    const bad = { x: [-1, 0], b: 1.5 };
    expect(evaluateOptimExpr(prob, good)).toMatchObject({
      objective: 12,
      infeasibility: { cover: 0, tie: 0 },
    });
    expect(issatisfied(prob, good).allSatisfied).toBe(true);
    expect(issatisfied(prob, bad)).toEqual({
      allSatisfied: false,
      constraints: { cover: false, tie: false },
      variables: { b: false, x: [false, true] },
    });
    const values = optimvalues(prob, [good, bad]);
    expect(values).toHaveLength(2);
    expect(values.valuesOf('b')).toEqual([3, 1.5]);
    expect(values.at(1).infeasibility).toEqual({ cover: 0.5, tie: 1.5 });
    expect([...values].map((v) => v.objective)).toEqual([12, 7.5]);
    expect(() => values.at(2)).toThrow(RangeError);
  });

  it('findiis names the contradicting members', () => {
    const y = optimvar('y', 2, { lowerBound: 0 });
    const clash = optimproblem({
      constraints: { a: y.sum().le(1), b: y.at(0).ge(2), c: y.at(1).le(5) },
    });
    const iis = findiis(clash);
    expect([iis.infeasible, iis.irreducible]).toEqual([true, true]);
    expect(iis.members.map((m) => m.name)).toEqual(['a', 'b', 'y[1]']);
    expect(findiis(optimproblem({ constraints: y.sum().le(1) })).infeasible).toBe(false);
    // 2 z = 3 has no integer solution.
    const z = optimvar('z', { type: 'integer', lowerBound: 0, upperBound: 5 });
    expect(findiis(optimproblem({ constraints: { odd: z.times(2).eq(3) } })).infeasible).toBe(true);
    expect(() => findiis(optimproblem({ constraints: y.norm().le(1) }))).toThrow(RangeError);
  });

  it('text and input checks', () => {
    expect(prob.toString()).toContain('minimize objective:');
    expect(prob.toString()).toContain('subject to tie:');
    expect(() => optimproblem({ objective: 3 } as never)).toThrow(TypeError);
    expect(() => optimproblem({ objectiveSense: 'max' as 'maximize' })).toThrow(TypeError);
    expect(() => solvers({} as OptimizationProblem)).toThrow(TypeError);
  });
});
