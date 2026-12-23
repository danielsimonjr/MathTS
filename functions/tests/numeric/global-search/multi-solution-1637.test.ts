/**
 * Issue #1637: multiobjective searches and searches for several local minima.
 *
 * MATLAB is not available, so the expected values are independent facts:
 * - Schaffer's problem (x², (x - 2)²) has the front √f₁ + √f₂ = 2 for x in [0, 2];
 * - ZDT1 has the front f₂ = 1 - √f₁, which bounds the area 2/3 below the point (1, 1);
 * - two convex quadratics on a line segment have the front (4t², 4(1 - t)²) up to scale;
 * - the local minima of a polynomial are the real roots of its derivative (closed form or
 *   bisection inside the test).
 */

import { describe, it, expect } from 'vitest';
import {
  CustomStartPointSet,
  GlobalOptimSolution,
  GlobalSearch,
  MultiStart,
  RandomStartPointSet,
  createOptimProblem,
  gamultiobj,
  listStartPoints,
  paretosearch,
  run,
} from '../../../src/index.js';

const schaffer = (x: number[]): number[] => [x[0] ** 2, (x[0] - 2) ** 2];
const zdt1 = (x: number[]): number[] => {
  const g = 1 + (9 * x.slice(1).reduce((s, v) => s + v, 0)) / (x.length - 1);
  return [x[0], g * (1 - Math.sqrt(x[0] / g))];
};

/** Area that a two-objective front dominates below `corner`. */
function dominatedArea(front: number[][], corner: [number, number]): number {
  let area = 0;
  let top = corner[1];
  for (const [a, b] of front.slice().sort((p, q) => p[0] - q[0])) {
    if (a >= corner[0] || b >= top) continue;
    area += (corner[0] - a) * (top - b);
    top = b;
  }
  return area;
}

const dominates = (p: number[], q: number[]): boolean =>
  p.every((v, i) => v <= q[i]) && p.some((v, i) => v < q[i]);

const SEARCHES = { gamultiobj, paretosearch };

describe.each(['gamultiobj', 'paretosearch'] as const)('%s', (key) => {
  const search = SEARCHES[key];
  it("covers Schaffer's front", () => {
    const r = search(schaffer, 1, { lb: -10, ub: 10 });
    expect(r.success).toBe(true);
    expect(r.x).toHaveLength(r.fval.length);
    expect(r.x.length).toBeGreaterThan(20);
    for (const [a, b] of r.fval) expect(Math.sqrt(a) + Math.sqrt(b)).toBeCloseTo(2, 2);
    expect(Math.min(...r.fval.map((f) => f[0]))).toBeLessThan(0.01);
    expect(Math.min(...r.fval.map((f) => f[1]))).toBeLessThan(0.01);
    for (const p of r.fval) expect(r.fval.some((q) => dominates(q, p))).toBe(false);
    r.x.forEach((x, i) => expect(schaffer(x)).toEqual(r.fval[i]));
  });

  it('comes near the area 2/3 of ZDT1 with six variables', () => {
    const r = search(zdt1, 6, { lb: 0, ub: 1 });
    const area = dominatedArea(r.fval, [1, 1]);
    expect(area).toBeLessThan(2 / 3);
    expect(area).toBeGreaterThan(0.6);
  });

  it('keeps linear and nonlinear constraints', () => {
    // On x + y ≥ 2 with f = (x² + y², (x - 2)² + (y - 2)²) the front is the segment
    // (t, t), t in [1, 2]: √(f₁/2) + √(f₂/2) = 2.
    const f = ([x, y]: number[]): number[] => [x * x + y * y, (x - 2) ** 2 + (y - 2) ** 2];
    const linear = search(f, 2, { lb: -4, ub: 4, A: [[-1, -1]], b: [-2] });
    const curved = search(f, 2, { lb: -4, ub: 4, nonlcon: ([x, y]) => ({ c: [2 - x - y] }) });
    for (const r of [linear, curved]) {
      expect(r.x.length).toBeGreaterThan(10);
      for (const x of r.x) expect(x[0] + x[1]).toBeGreaterThanOrEqual(2 - 1e-3);
      for (const [a, b] of r.fval) expect(Math.sqrt(a / 2) + Math.sqrt(b / 2)).toBeLessThan(2.05);
    }
  });

  it('is reproducible and checks its input', () => {
    const o = { lb: -10, ub: 10, seed: 4 };
    expect(search(schaffer, 1, o).x).toEqual(search(schaffer, 1, o).x);
    expect(() => search(schaffer, 0)).toThrow(RangeError);
    expect(() => search(schaffer, 1, { size: 4 } as object)).toThrow(TypeError);
    expect(() => search((() => 1) as never, 1, { lb: 0, ub: 1 })).toThrow(TypeError);
  });
});

/** Root of a monotone sign change by bisection. */
function bisect(g: (x: number) => number, a: number, b: number): number {
  let [lo, hi] = [a, b];
  for (let i = 0; i < 200; i++) {
    const m = 0.5 * (lo + hi);
    if (g(m) < 0 === g(lo) < 0) lo = m;
    else hi = m;
  }
  return 0.5 * (lo + hi);
}

describe('MultiStart and GlobalSearch', () => {
  // f = (x² - 1)² + 0.1 x has minima near -1 and 1, where 4x³ - 4x + 0.1 = 0.
  const slope = (x: number): number => 4 * x ** 3 - 4 * x + 0.1;
  const minima = [bisect(slope, -1.5, -0.8), bisect(slope, 0.8, 1.5)];
  const f = (x: number[]): number => (x[0] ** 2 - 1) ** 2 + 0.1 * x[0];
  const problem = createOptimProblem('fmincon', { objective: f, x0: [0.5], lb: [-2], ub: [2] });

  it('MultiStart lists both minima, best first', () => {
    const r = new MultiStart().run(problem, 10);
    expect(r.exitflag).toBe(1);
    expect(r.solutions).toHaveLength(2);
    expect(r.localSolverTotal).toBe(10);
    r.solutions.forEach((s, i) => {
      expect(s).toBeInstanceOf(GlobalOptimSolution);
      expect(s.X[0]).toBeCloseTo(minima[i], 6);
      expect(s.Fval).toBeCloseTo(f([minima[i]]), 10);
      expect(s.Exitflag).toBe(1);
    });
    expect(r.solutions.reduce((n, s) => n + s.X0.length, 0)).toBe(10);
    expect(r.x).toEqual(r.solutions[0].X);
  });

  it('start point sets', () => {
    const custom = new CustomStartPointSet([[-1.5], [1.5], [5]]);
    expect([custom.numStartPoints, custom.startPointsDimension]).toEqual([3, 1]);
    expect(listStartPoints(custom)).toEqual([[-1.5], [1.5], [5]]);
    const random = new RandomStartPointSet({ numStartPoints: 40, seed: 1 });
    const points = listStartPoints(random, problem);
    expect(points).toHaveLength(40);
    expect(points.every(([x]) => x >= -2 && x <= 2)).toBe(true);
    expect(random.list(problem)).toEqual(points);
    const free = createOptimProblem('fminunc', { objective: f, x0: [0] });
    const wide = new RandomStartPointSet({ numStartPoints: 50, artificialBound: 3 }).list(free);
    expect(wide.every(([x]) => Math.abs(x) <= 3)).toBe(true);
    // 'bounds' skips the start point 5
    const r = run(new MultiStart({ startPointsToRun: 'bounds' }), problem, [custom, random]);
    expect(r.localSolverTotal).toBe(42);
    expect(() => new CustomStartPointSet([[1], [1, 2]])).toThrow(RangeError);
    expect(() => new CustomStartPointSet([])).toThrow(TypeError);
    expect(() => new RandomStartPointSet({ numStartPoints: 0 })).toThrow(RangeError);
    expect(() => listStartPoints(random)).toThrow(TypeError);
  });

  it('MultiStart with lsqnonlin finds all four roots of a system', () => {
    // x² + y² = 5, x y = 2: (±1, ±2) and (±2, ±1).
    const system = createOptimProblem('lsqnonlin', {
      objective: ([x, y]: number[]) => [x * x + y * y - 5, x * y - 2],
      x0: [1, 1],
      lb: [-4, -4],
      ub: [4, 4],
    });
    const r = new MultiStart().run(system, 40);
    const roots = r.solutions
      .filter((s) => s.Fval < 1e-12)
      .map((s) => s.X.map((v) => Math.round(v * 1e5) / 1e5).join());
    expect([...new Set(roots)].sort()).toEqual(['-1,-2', '-2,-1', '1,2', '2,1']);
  });

  it('GlobalSearch finds the global minimum with a constraint', () => {
    expect(new GlobalSearch().run(problem).x[0]).toBeCloseTo(minima[0], 6);
    // x sin x on [0, 12]: minimum where tan x = -x near 11.
    const fields = {
      objective: (x: number[]): number => x[0] * Math.sin(x[0]),
      x0: [1],
      lb: [0],
      ub: [12],
    };
    const wave = createOptimProblem('fmincon', fields);
    const top = bisect((x) => Math.sin(x) + x * Math.cos(x), 10, 12);
    const r = run(new GlobalSearch(), wave);
    expect(r.x[0]).toBeCloseTo(top, 6);
    expect(r.solutions.length).toBeGreaterThan(1);
    const capped = createOptimProblem('fmincon', {
      ...fields,
      nonlcon: (x) => ({ c: [x[0] - 9] }),
    });
    expect(new GlobalSearch().run(capped).x[0]).toBeCloseTo(
      bisect((x) => Math.sin(x) + x * Math.cos(x), 4, 6),
      6
    );
  });

  it('check their input', () => {
    expect(() => createOptimProblem('fsolve' as 'fmincon', { objective: f, x0: [0] })).toThrow(
      TypeError
    );
    expect(() => createOptimProblem('fminunc', { objective: f, x0: [0], lb: [0] })).toThrow(
      TypeError
    );
    expect(() => run(new GlobalSearch(), problem, 4)).toThrow(TypeError);
    expect(() => run(new MultiStart(), problem)).toThrow(TypeError);
    expect(() => new MultiStart({ tol: 1 } as object)).toThrow(TypeError);
    expect(() => new MultiStart().run(problem, 0)).toThrow(RangeError);
  });
});
