/**
 * Issue #1623: `dsolve` and `ParametricNDSolveValue` (rows 2 and 12), and the errors of `DSolve`
 * that came up with them. The values come from mpmath 1.3.0 `odefun` and are confirmed by SymPy
 * 1.14.0 `dsolve` where it solves the equation (`matlab-dsolve-1623-ref.py` writes
 * `matlab-dsolve-1623-ref.json`). Exact texts in the tests are solutions that a reader can check by
 * substitution.
 */
import { describe, expect, it } from 'vitest';
import { DSolve, ParametricNDSolveValue, dsolve } from '../../../../cas/src/domain/index.js';
import { solveSystem } from '../../../../cas/src/domain/equation-solving/exact-system.js';
import { parseSx, printSx } from '../../../../cas/src/domain/exact-expression/sx-text.js';
import { expectPair, pairOf, wrongType } from '../exact-text.js';
import ref from './matlab-dsolve-1623-ref.json' with { type: 'json' };

const conditions = (name: string, at: string, init: readonly string[]): string[] =>
  init.map((v, k) => `${name}${"'".repeat(k)}(${at}) = ${v}`);

/** The smallest distance of the values of the solutions from `want`. */
const nearest = (solutions: ReadonlyArray<Record<string, string>>, t: number, want: number) =>
  Math.min(
    ...solutions.map(({ y }) => {
      const [re, im] = pairOf(y, { t });
      return Math.hypot(re - want, im);
    })
  );

describe('dsolve (row 2)', () => {
  it.each(ref.ivps)('$eq, y($t0) = $init', ({ eq, t0, init, t1, value }) => {
    const { solutions, constants } = dsolve(eq, conditions('y', t0, init));
    expect(constants).toEqual([]);
    expect(solutions.length).toBeGreaterThan(0);
    expect(nearest(solutions, t1, value) / Math.abs(value)).toBeLessThan(1e-12);
  });

  it.each(ref.implicit)('$eq has a relation', ({ eq, t0, init, t1, value }) => {
    const { solutions, implicit, constants } = dsolve(eq, `y(${t0}) = ${init}`);
    expect(solutions).toEqual([]);
    expect(constants).toEqual([]);
    expect(implicit.length).toBe(1);
    const [left, right] = implicit[0].split(' = ');
    expectPair(pairOf(left, { t: t1, y: value }), pairOf(right), 1e-11);
  });

  it.each(ref.systems)('$eqs', ({ eqs, t0, init, t1, values }) => {
    const { solutions } = dsolve(eqs, [`x(${t0}) = ${init[0]}`, `y(${t0}) = ${init[1]}`]);
    expect(solutions.length).toBe(1);
    expectPair(pairOf(solutions[0].x, { t: t1 }), [values[0], 0], 1e-12);
    expectPair(pairOf(solutions[0].y, { t: t1 }), [values[1], 0], 1e-12);
  });

  it('reads the function and the variable from the texts', () => {
    expect(dsolve("y' = a*y").solutions).toEqual([{ y: 'C1*exp(a*t)' }]);
    expect(dsolve('Dy = a*y', 'y(0) = 5').solutions).toEqual([{ y: '5*exp(a*t)' }]);
    expect(dsolve("w'(s) = w(s)").solutions).toEqual([{ w: 'C1*exp(s)' }]);
    expect(dsolve("y' = x*y").solutions).toEqual([{ y: 'C1*exp(x^2/2)' }]);
    expect(dsolve("y' = x*y", { variable: 't' }).solutions).toEqual([{ y: 'C1*exp(t*x)' }]);
    expect(dsolve("y' = y, y(0) = 2").solutions).toEqual([{ y: '2*exp(t)' }]);
    expect(dsolve(["y' = y, y(0) = 2"]).solutions).toEqual([{ y: '2*exp(t)' }]);
  });

  it('gives the constant solutions too', () => {
    expect(dsolve("y' = y^2").solutions).toEqual([{ y: '-1/(C1 + t)' }, { y: '0' }]);
    expect(dsolve("y' = y^2", 'y(0) = 0').solutions).toEqual([{ y: '0' }]);
    expect(dsolve("y' = sin(y)", 'y(0) = pi').solutions).toEqual([{ y: 'pi' }]);
    // y = 0 is C1 = 0 of the family.
    expect(dsolve("y' = y").solutions).toEqual([{ y: 'C1*exp(t)' }]);
    // Both solve the equation: the slope 2*sqrt(y) is not Lipschitz at 0.
    expect(dsolve("y' = 2*sqrt(y)", 'y(0) = 0').solutions).toEqual([{ y: 't^2' }, { y: '0' }]);
  });

  it("Clairaut's equation has its lines and their envelope", () => {
    const { solutions, method } = dsolve("y = t*y' + y'^2");
    expect(method).toBe('clairaut');
    expect(solutions).toEqual([{ y: 'C1*t + C1^2' }, { y: '-t^2/4' }]);
    const through = dsolve("y = t*y' + y'^2", 'y(1) = 2').solutions.map(({ y }) => y);
    expect(through.sort()).toEqual(['4 - 2*t', 't + 1']);
  });

  it('conditions at two points and between values', () => {
    // y'' = -a^2*y, y(0) = 1, y'(pi/a) = 0 is the example of the MATLAB page of dsolve.
    expect(dsolve('D2y = -a^2*y', ['y(0) = 1', 'Dy(pi/a) = 0']).solutions).toEqual([
      { y: 'cos(a*t)' },
    ]);
    const { solutions } = dsolve("y' = y", "y(0) + y'(0) = 1");
    expectPair(pairOf(solutions[0].y, { t: 0.7 }), [Math.exp(0.7) / 2, 0], 1e-14);
  });

  it('a system can have a function without a derivative', () => {
    const { solutions } = dsolve(["y' = z", 'z = y + t', 'y(0) = 0'], { functions: ['y', 'z'] });
    // y' = y + t, y(0) = 0 has y = exp(t) - t - 1.
    expectPair(pairOf(solutions[0].y, { t: 0.7 }), [Math.exp(0.7) - 1.7, 0], 1e-14);
    expectPair(pairOf(solutions[0].z, { t: 0.7 }), [Math.exp(0.7) - 1, 0], 1e-14);
  });

  it('implicit gives relations', () => {
    const { solutions, implicit } = dsolve("y' = y*(1 - y)", 'y(0) = 1/2', { implicit: true });
    expect(solutions).toEqual([]);
    expect(implicit.length).toBe(1);
    const [left, right] = implicit[0].split(' = ');
    const y = 1 / (1 + Math.exp(-0.9));
    expectPair(pairOf(left, { t: 0.9, y }), pairOf(right), 1e-12);
    expect(dsolve("y' = y*(1 - y)", { implicit: true }).implicit).toEqual(
      expect.arrayContaining(['y = 1', 'y = 0'])
    );
  });

  it('expansionPoint gives a series', () => {
    // The Airy series 1 + t^3/6 and t + t^4/12.
    const short = dsolve("y'' = t*y", { expansionPoint: 0, order: 4 });
    expect(short.method).toBe('series');
    expect(short.constants).toEqual(['C1', 'C2']);
    expectPair(pairOf(short.solutions[0].y, { t: 0.5, C1: 1, C2: 0 }), [1 + 0.125 / 6, 0], 1e-15);
    expectPair(pairOf(short.solutions[0].y, { t: 0.5, C1: 0, C2: 1 }), [0.5, 0], 1e-15);
    const usual = dsolve("y'' = t*y", { expansionPoint: 0 }).solutions[0].y;
    expectPair(pairOf(usual, { t: 0.5, C1: 0, C2: 1 }), [0.5 + 0.0625 / 12, 0], 1e-15);
  });

  it('refuses what it cannot solve and arguments of the wrong type', () => {
    expect(() => dsolve("y' = t^2 + sin(y)")).toThrow(/^dsolve: /);
    expect(() => dsolve("y' = y", ['y(0) = 1', 'y(1) = 2'])).toThrow(RangeError);
    expect(() => dsolve('x = 1')).toThrow(RangeError);
    expect(() => dsolve("y' = y", { order: 4 })).toThrow(RangeError);
    expect(() => dsolve("y' = y", { expansionPoint: 0, implicit: true })).toThrow(RangeError);
    for (const bad of [undefined, null, 3, '', [], [3], {}]) {
      expect(() => dsolve(wrongType(bad)), String(bad)).toThrow(TypeError);
    }
    expect(() => dsolve("y' = y", wrongType({ foo: 1 }))).toThrow(TypeError);
    expect(() => dsolve("y' = y", wrongType(3))).toThrow(TypeError);
    expect(() => dsolve("y' = y", wrongType({}), {})).toThrow(TypeError);
  });
});

describe('DSolve', () => {
  it('finds the constant solution that the conditions name', () => {
    expect(DSolve(["y' = y^2", 'y(0) = 0'], 'y', 'x').solutions).toEqual([{ y: '0' }]);
    expect(DSolve(["y' = sin(y)", 'y(0) = pi'], 'y', 'x').solutions).toEqual([{ y: 'pi' }]);
  });

  it('keeps the branch of the condition', () => {
    // C1*exp(x) is the solution for y > 0 only; below 0 it is C1*exp(-x).
    expect(() => DSolve(["y' = abs(y)", 'y(0) = -1'], 'y', 'x')).toThrow(RangeError);
    expect(DSolve(["y' = abs(y)", 'y(0) = 1'], 'y', 'x').solutions).toEqual([{ y: 'exp(x)' }]);
  });

  it('a relation meets every condition', () => {
    const eq = "y'*(1 + exp(y)) = x";
    expect(DSolve([eq, 'y(0) = 1'], 'y', 'x').implicit.length).toBe(1);
    expect(() => DSolve([eq, 'y(0) = 1', 'y(1) = 5'], 'y', 'x')).toThrow(RangeError);
  });

  it('a relation when the constant of the explicit solution has no exact form', () => {
    const { implicit } = DSolve(["y' = y/(x + y)", 'y(1) = 1'], 'y', 'x');
    // x/y - log(y) = 1.
    const [left, right] = implicit[0].split(' = ');
    expectPair(pairOf(left, { x: 2 * (1 + Math.log(2)), y: 2 }), pairOf(right), 1e-14);
  });
});

describe('solveSystem', () => {
  it('takes every factor of a product and leaves out poles', () => {
    // a*b = 0 with sqrt(a*b^2 + 1/a) = 1: a = 0 is a pole, b = 0 gives a = 1.
    const found = solveSystem(['a*b', 'sqrt(a*b^2 + 1/a) - 1'].map(parseSx), ['a', 'b']);
    expect(found.map((s) => [...s].map(([k, v]) => `${k} = ${printSx(v)}`).sort())).toEqual([
      ['a = 1', 'b = 0'],
    ]);
  });
});

describe('ParametricNDSolveValue (row 12)', () => {
  it.each(ref.sweeps)('$eqs', ({ eqs, parameters, lists, t1, values }) => {
    const f = ParametricNDSolveValue(eqs, `y(${t1})`, ['t', 0, t1], parameters);
    expect(f.parameters).toEqual([parameters].flat());
    const sweep = f.sweep(lists);
    lists.forEach((p, k) => {
      const v = sweep[k];
      if (typeof v !== 'number') throw new TypeError('expected a number');
      expectPair([v, 0], [values[k][0], 0], 1e-9);
      expect(f(...p)).toBe(v);
    });
  });

  it('gives functions, lists and expressions of values', () => {
    const eqs = "y' = -a*y, y(0) = b";
    const y = ParametricNDSolveValue(eqs, 'y', ['x', 0, 2], ['a', 'b'])(1, 3);
    if (typeof y === 'number') throw new TypeError('expected a function');
    expectPair([(y as (x: number) => number)(1.3), 0], [3 * Math.exp(-1.3), 0], 1e-9);
    const list = ParametricNDSolveValue(eqs, ['y(1)', "y'(1)"], ['x', 0, 2], ['a', 'b']);
    const [v, slope] = list(1, 3).map(Number);
    expectPair([v, 0], [3 * Math.exp(-1), 0], 1e-9);
    expectPair([slope, 0], [-3 * Math.exp(-1), 0], 1e-8);
    // The end of the range and the output can hold parameters.
    const square = ParametricNDSolveValue(
      "y' = -a*y, y(0) = 1",
      'a*y(T)^2',
      ['x', 0, 'T'],
      ['a', 'T']
    );
    expectPair([Number(square(2, 1.5)), 0], [2 * Math.exp(-6), 0], 1e-9);
  });

  it('keeps small and negative parameter values', () => {
    const f = ParametricNDSolveValue("y' = -a*y, y(0) = 1", 'y(2)', ['x', 0, 2], 'a');
    expectPair([Number(f(1e-7)), 0], [Math.exp(-2e-7), 0], 1e-12);
    expectPair([Number(f(-1e-7)), 0], [Math.exp(2e-7), 0], 1e-12);
  });

  it('refuses wrong arguments', () => {
    const eq = "y' = -a*y, y(0) = 1";
    const f = ParametricNDSolveValue(eq, 'y(2)', ['x', 0, 2], 'a');
    expect(() => f(Number.NaN)).toThrow(TypeError);
    expect(() => f(Number.POSITIVE_INFINITY)).toThrow(TypeError);
    expect(() => f()).toThrow(TypeError);
    expect(() => f.sweep(wrongType(3))).toThrow(TypeError);
    expect(() => ParametricNDSolveValue(eq, 'y(3)', ['x', 0, 2], 'a')(1)).toThrow(RangeError);
    expect(() => ParametricNDSolveValue(eq, 'y(2)', ['x', 0, 2], [])).toThrow(RangeError);
    expect(() => ParametricNDSolveValue(eq, 'y(2)', ['x', 0, 2], 'y')).toThrow(RangeError);
    expect(() => ParametricNDSolveValue(eq, 'y(2)', ['x', 0, 2], 'x')).toThrow(RangeError);
    expect(() => ParametricNDSolveValue(wrongType(3), 'y', ['x', 0, 2], 'a')).toThrow(TypeError);
    expect(() => ParametricNDSolveValue(eq, '', ['x', 0, 2], 'a')).toThrow(TypeError);
    expect(() => ParametricNDSolveValue(eq, 'y', wrongType('x'), 'a')).toThrow(TypeError);
    expect(() => ParametricNDSolveValue(eq, 'y', ['x', 0, 2], 'a', wrongType({ foo: 1 }))).toThrow(
      TypeError
    );
  });
});
