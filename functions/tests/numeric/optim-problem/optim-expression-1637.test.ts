/**
 * Issue #1637: optimization variables, expressions and constraints.
 *
 * Expected values and gradients: optim-problem-1637-ref.json, written by
 * optim-problem-1637-ref.py with SymPy 1.14 at 30 digits. Indexing and shapes are checked
 * against plain array arithmetic written out in the tests.
 */

import { describe, it, expect } from 'vitest';
import {
  OptimizationConstraint,
  OptimizationEquality,
  OptimizationExpression,
  OptimizationInequality,
  OptimizationVariable,
  evaluateOptimExpr,
  fcn2optimexpr,
  findindex,
  infeasibility,
  issatisfied,
  optimconstr,
  optimeq,
  optimexpr,
  optimineq,
  optimvar,
} from '../../../src/index.js';
import ref from './optim-problem-1637-ref.json';

const a = optimvar('a');
const b = optimvar('b');
const c = optimvar('c');

const expressions: Record<keyof typeof ref.expressions, OptimizationExpression> = {
  poly: a.plus(b.times(2)).power(3).minus(a.times(b).times(c)),
  ratio: a.times(b).plus(1).divide(c.power(2).plus(1)),
  trig: a.times(b).apply('sin').times(c.apply('cos')).plus(a.negate().times(c).apply('exp')),
  root: a
    .power(2)
    .plus(b.power(2))
    .plus(c.power(2))
    .apply('sqrt')
    .plus(b.power(2).plus(1).apply('log')),
  hyper: a
    .minus(c)
    .apply('tanh')
    .plus(b.times(c).apply('atan'))
    .plus(b.apply('sinh').divide(a.apply('cosh'))),
};

describe('OptimizationExpression', () => {
  it('value and gradient equal SymPy', () => {
    for (const [name, e] of Object.entries(expressions)) {
      ref.points.forEach(([pa, pb, pc], i) => {
        const point = { a: pa, b: pb, c: pc };
        const expected = ref.expressions[name as keyof typeof expressions][i];
        expect(evaluateOptimExpr(e, point), name).toBeCloseTo(expected.value, 11);
        const g = e.gradient(point);
        ['a', 'b', 'c'].forEach((v, k) =>
          expect(g[v] ?? 0, name).toBeCloseTo(expected.grad[k], 11)
        );
      });
    }
  });

  it('fcn2optimexpr equals the same function in expressions', () => {
    const f = (x: number, y: number, z: number): number => (x + 2 * y) ** 3 - x * y * z;
    const e = fcn2optimexpr(f, [a, b, c]);
    ref.points.forEach(([pa, pb, pc], i) => {
      const point = { a: pa, b: pb, c: pc };
      expect(e.evaluate(point)).toBeCloseTo(ref.expressions.poly[i].value, 11);
      const g = e.gradient(point);
      // Central differences reach about 1e-9 here.
      ['a', 'b', 'c'].forEach((v, k) =>
        expect(g[v]).toBeCloseTo(ref.expressions.poly[i].grad[k], 6)
      );
    });
    const x = optimvar('x', 3);
    const cumulative = fcn2optimexpr(
      (v: number[]) => v.map((_, k) => v.slice(0, k + 1).reduce((s, t) => s + t, 0)),
      [x],
      { outputSize: [3] }
    );
    expect(cumulative.evaluate({ x: [1, 2, 3] })).toEqual([1, 3, 6]);
    expect(() => fcn2optimexpr(() => [1, 2], [a]).evaluate({ a: 0 })).toThrow(RangeError);
    expect(() => fcn2optimexpr(3 as never, [])).toThrow(TypeError);
  });

  it('matrix operations follow array arithmetic', () => {
    const x = optimvar('x', 2, 3);
    const v = [
      [1, 2, 3],
      [4, 5, 6],
    ];
    const at = { x: v };
    expect(x.size).toEqual([2, 3]);
    expect(x.evaluate(at)).toEqual(v);
    expect(x.sum().evaluate(at)).toBe(21);
    expect(x.sum(0).evaluate(at)).toEqual([5, 7, 9]);
    expect(x.sum(1).evaluate(at)).toEqual([6, 15]);
    expect(x.prod(1).evaluate(at)).toEqual([6, 120]);
    expect(x.transpose().evaluate(at)).toEqual([
      [1, 4],
      [2, 5],
      [3, 6],
    ]);
    expect(x.mtimes([1, 0, -1]).evaluate(at)).toEqual([-2, -2]);
    expect(
      x
        .premultiply([
          [1, 1],
          [0, 2],
        ])
        .evaluate(at)
    ).toEqual([
      [5, 7, 9],
      [8, 10, 12],
    ]);
    expect(x.mtimes(x.transpose()).evaluate(at)).toEqual([
      [14, 32],
      [32, 77],
    ]);
    expect(x.reshape(3, 2).evaluate(at)).toEqual([
      [1, 2],
      [3, 4],
      [5, 6],
    ]);
    expect(x.norm().evaluate(at)).toBeCloseTo(Math.sqrt(91), 12);
    expect(x.at(1, ':').evaluate(at)).toEqual([4, 5, 6]);
    expect(x.at([0, 1], 2).evaluate(at)).toEqual([3, 6]);
    expect(x.sum().gradient(at)).toEqual({
      x: [
        [1, 1, 1],
        [1, 1, 1],
      ],
    });
    expect(() => x.plus([1, 2])).toThrow(RangeError);
    expect(() => x.mtimes([1, 2])).toThrow(RangeError);
    expect(() => x.at(2, 0)).toThrow(RangeError);
    expect(() => x.gradient(at)).toThrow(RangeError);
  });

  it('checks points and operands', () => {
    expect(() => a.evaluate({})).toThrow();
    expect(() => a.evaluate({ a: [1, 2] })).toThrow();
    expect(() => a.plus(NaN)).toThrow(RangeError);
    expect(() => a.plus('b' as never)).toThrow(TypeError);
    expect(() => a.apply('erf' as 'exp')).toThrow(TypeError);
    expect(() => a.power(NaN)).toThrow(TypeError);
    // Two variables may not share a name.
    expect(() => a.plus(optimvar('a')).evaluate({ a: 1 })).toThrow();
  });
});

describe('optimvar and findindex', () => {
  it('names, bounds and types', () => {
    const x = optimvar('x', ['north', 'south'], 3, {
      type: 'integer',
      lowerBound: 0,
      upperBound: 9,
    });
    expect(x).toBeInstanceOf(OptimizationVariable);
    expect([x.name, x.type, x.size]).toEqual(['x', 'integer', [2, 3]]);
    expect(x.lowerBound).toEqual([
      [0, 0, 0],
      [0, 0, 0],
    ]);
    x.upperBound = [
      [1, 2, 3],
      [4, 5, 6],
    ];
    expect(x.upperBound).toEqual([
      [1, 2, 3],
      [4, 5, 6],
    ]);
    expect(findindex(x, 'south', 2)).toEqual([1, 2]);
    expect(findindex(x, ['south', 'north'], ':')).toEqual([
      [1, 0],
      [0, 1, 2],
    ]);
    expect(findindex(optimvar('y', ['p', 'q', 'r']), 'q')).toBe(1);
    expect(
      x.at('south', 1).evaluate({
        x: [
          [1, 2, 3],
          [4, 5, 6],
        ],
      })
    ).toBe(5);
    expect(() => findindex(x, 'west', 0)).toThrow(RangeError);
    expect(() => findindex(x, 'south')).toThrow(RangeError);
    expect(() => optimvar('1x')).toThrow(TypeError);
    expect(() => optimvar('x', 0)).toThrow(RangeError);
    expect(() => optimvar('x', { type: 'real' as 'integer' })).toThrow(TypeError);
    expect(() => optimvar('x', 2, { lowerBound: [1, 2, 3] })).toThrow(RangeError);
    expect(() => optimvar('x', { lower: 0 } as object)).toThrow(TypeError);
  });
});

describe('expression and constraint arrays', () => {
  it('optimexpr is filled element by element', () => {
    const x = optimvar('x', 3);
    const e = optimexpr(2);
    expect(e.evaluate({})).toEqual([0, 0]);
    e.set(0, x.sum());
    e.set(1, x.at(2).minus(1));
    expect(e.evaluate({ x: [1, 2, 3] })).toEqual([6, 2]);
    const named = optimexpr(['u', 'v'], 2).set(['v', ':'], x.at([0, 1]));
    expect(named.evaluate({ x: [1, 2, 3] })).toEqual([
      [0, 0],
      [1, 2],
    ]);
    expect(() => e.set(0, x)).toThrow(RangeError);
  });

  it('optimconstr, optimeq and optimineq hold the matching relations', () => {
    const x = optimvar('x', 2);
    const eq = optimeq(2).set(0, x.at(0).eq(1));
    const ineq = optimineq(2).set(1, x.at(1).ge(3));
    const any = optimconstr(2).set(0, x.at(0).eq(1)).set(1, x.at(1).le(3));
    expect(eq).toBeInstanceOf(OptimizationEquality);
    expect(ineq).toBeInstanceOf(OptimizationInequality);
    expect(any).toBeInstanceOf(OptimizationConstraint);
    expect(() => eq.set(1, x.at(0).le(1))).toThrow(TypeError);
    expect(() => ineq.set(1, x.at(0).eq(1))).toThrow(TypeError);
    expect(infeasibility(eq, { x: [4, 0] })).toEqual([3, 0]);
    expect(infeasibility(ineq, { x: [0, 1] })).toEqual([0, 2]);
    expect(infeasibility(any, { x: [0, 5] })).toEqual([1, 2]);
    expect(issatisfied(any, { x: [1, 5] })).toEqual([true, false]);
    expect(issatisfied(any, { x: [1, 5] }, 2)).toEqual([true, true]);
    expect(() => issatisfied(any, { x: [1, 5] }, -1)).toThrow(RangeError);
    expect(() => x.le(Infinity)).toThrow(RangeError);
    expect(() => infeasibility(x as never, { x: [1, 1] })).toThrow(TypeError);
  });

  it('text form', () => {
    const x = optimvar('x', 2);
    expect(x.dot([2, -1]).plus(3).toString()).toBe('2*x[0] - x[1] + 3');
    expect(x.sum().le(4).toString()).toBe('x[0] + x[1] <= 4');
  });
});
