/**
 * Evidence for the non-collection operand positions tracked by #1873.
 *
 * These arguments are domain inputs (source text, shape, callback, selector, unit names, or
 * solver controls), not collection values to broadcast. Expression checks pin evaluator
 * boundaries for host objects instead of treating those boundaries as native gaps.
 */
import { invokeMethod } from '../helpers/runtime-call.js';
import { describe, expect, it } from 'vitest';
import * as native from '../../dist/index.js';

const api = native;

const plain = (value: unknown): unknown => {
  if (Array.isArray(value)) return value.map(plain);
  if (value && typeof value === 'object' && 'toArray' in value) {
    const toArray = (value as { toArray?: () => unknown }).toArray;
    if (typeof toArray === 'function') return plain(toArray.call(value));
  }
  return value;
};

function evaluate(name: string, args: unknown[]): unknown {
  const scope = Object.fromEntries(args.map((value, i) => [`v${i}`, value]));
  return api.evaluate(`${name}(${args.map((_, i) => `v${i}`).join(',')})`, scope);
}

describe('native collection domain operands (#1873)', () => {
  it('accepts source-text, shape, formatting, symbolic, and selector domains directly', () => {
    const source = [
      ['1 + 2', '4'],
      ['5', '6'],
    ];
    for (const input of [source, api.matrix(source)]) {
      const compiled = plain(invokeMethod(api, 'compile', input)) as unknown[][];
      expect(
        compiled.map((row) => row.map((node) => (node as { evaluate(): number }).evaluate()))
      ).toEqual([
        [3, 4],
        [5, 6],
      ]);
      const parsed = plain(invokeMethod(api, 'parse', input)) as unknown[][];
      expect(
        parsed.map((row) => row.map((node) => (node as { evaluate(): number }).evaluate()))
      ).toEqual([
        [3, 4],
        [5, 6],
      ]);
      expect(plain(invokeMethod(api, 'evaluate', input))).toEqual([
        [3, 4],
        [5, 6],
      ]);
    }

    for (const shape of [[2, 3], api.matrix([2, 3])]) {
      expect(
        plain(api.matrixFromFunction(shape, (index: number[]) => index[0]! + index[1]!))
      ).toEqual([
        [0, 1, 2],
        [1, 2, 3],
      ]);
    }
    expect(api.print('$x', { x: [[1, 2]] })).toBe('[[1, 2]]');
    expect(String(api.resolve(api.parse('x + 1'), { x: 2 }))).toBe('2 + 1');
    expect(String(api.simplify('x + 0', ['n + 0 -> n']))).toBe('x');
    expect(
      api.subset(
        api.matrix([
          [2, 0],
          [1, 3],
        ]),
        api.index(0, 1)
      )
    ).toBe(0);
    expect(plain(api.equalText(api.matrix([['a', 'b']]), [['a', 'c']]))).toEqual([[true, false]]);
  });

  it('accepts factorization, ODE, and unit-domain controls directly', () => {
    const a = [
      [2, 0],
      [0, 3],
    ];
    const factors = api.slu(api.sparse(a), 1, 1) as { L: unknown; U: unknown };
    expect(plain(api.multiply(factors.L, factors.U))).toEqual(a);

    const solution = api.solveODE((_t: number, y: number) => y, [0, 1], 2) as { y: number[] };
    expect(solution.y.at(-1)).toBeCloseTo(2 * Math.E, 3);
    const matrixInitial = api.solveODE((_t: number, y: number[]) => y, [0, 1], [2]) as {
      y: unknown[];
    };
    expect(matrixInitial.y.at(-1)).toEqual([expect.closeTo(2 * Math.E, 0.01)]);

    expect((api.splitUnit(api.unit('65 s'), ['min', 's']) as unknown[]).map(String)).toEqual([
      '1 min',
      '5 s',
    ]);
    expect(String(api.to(api.unit('1 m'), 'cm'))).toBe('100 cm');
    expect(String(api.toBest(api.unit('100 cm'), ['m', 'mm']))).toBe('1 m');
  });

  it('supports expression paths for data domains and reports intentional host boundaries', () => {
    expect(plain(evaluate('equalText', [api.matrix([['a', 'b']]), [['a', 'c']]]))).toEqual([
      [true, false],
    ]);
    expect(
      evaluate('subset', [
        api.matrix([
          [2, 0],
          [1, 3],
        ]),
        api.index(0, 1),
      ])
    ).toBe(0);
    expect(String(evaluate('to', [api.unit('1 m'), 'cm']))).toBe('100 cm');
    expect(String(evaluate('toBest', [api.unit('100 cm'), ['m', 'mm']]))).toBe('1 m');
    expect(plain(evaluate('matrixFromFunction', [[2, 2], (_index: number[]) => 0]))).toEqual([
      [0, 0],
      [0, 0],
    ]);
    expect(() => evaluate('resolve', [api.parse('x + 1'), { x: 2 }])).toThrow(/Undefined function/);
    expect(() => evaluate('simplify', ['x + 0', ['n + 0 -> n']])).toThrow(/forbidden/);
  });
});
