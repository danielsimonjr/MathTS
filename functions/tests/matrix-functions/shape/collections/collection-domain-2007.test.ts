import { runtimeFunctions } from '../../../arithmetic/runtime-dispatch.js';
import { afterAll, describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import * as native from '../../../../dist/index.js';
import { DenseMatrix, SparseMatrix } from '@danielsimonjr/mathts-matrix';

const roles = JSON.parse(
  readFileSync(
    new URL('../../../fixtures/collection-domain-operands.json', import.meta.url),
    'utf8'
  )
) as Record<string, string>;
const exercised = new Set<string>();
afterAll(() => {
  expect(Object.keys(roles).filter((name) => !exercised.has(name))).toEqual([]);
});
const api = runtimeFunctions(native);
const plain = (x: unknown): unknown =>
  x && typeof x === 'object' && 'toArray' in x && typeof x.toArray === 'function' ? x.toArray() : x;
function run(name: string, args: unknown[], expression: boolean) {
  if (Object.hasOwn(roles, name)) exercised.add(name);
  const entries = args.map((value, index) => ['v' + index, value] as const);
  return expression
    ? api.evaluate(
        name + '(' + entries.map(([key]) => key).join(',') + ')',
        Object.fromEntries(entries)
      )
    : api[name]!(...args);
}

describe.each([false, true])('domain operands, expression=%s', (expression) => {
  const call = (name: string, ...args: unknown[]) => run(name, args, expression);
  it('builds tables from extents and an index callback', () => {
    for (const shape of [[2, 3], api.matrix!([2, 3])]) {
      for (const [name, expected] of Object.entries({
        identity: [
          [1, 0, 0],
          [0, 1, 0],
        ],
        ones: [
          [1, 1, 1],
          [1, 1, 1],
        ],
        zeros: [
          [0, 0, 0],
          [0, 0, 0],
        ],
      }))
        expect(plain(call(name, shape))).toEqual(expected);
    }
  });
  it('uses an index selector for numeric data across storage types', () => {
    const a = [
      [2, 0],
      [1, 3],
    ];
    const dense = DenseMatrix.fromArray(a);
    for (const table of [a, api.matrix!(a), api.sparse!(a), dense, SparseMatrix.fromDense(dense)]) {
      expect(call('subset', table, api.index!(0, 1))).toBe(0);
    }
  });
  it('converts boolean cells to 0 and 1 in every storage', () => {
    const cells = [
      [true, false],
      [false, true],
    ];
    const ones = [
      [1, 0],
      [0, 1],
    ];
    for (const input of [cells, api.matrix!(cells), api.sparse!(cells)])
      expect(plain(call('boole', input))).toEqual(ones);
    // A native SparseMatrix stores numbers only: a boolean is its 0 or 1.
    const native = SparseMatrix.fromDense(DenseMatrix.fromArray(ones));
    const result = call('boole', native);
    expect(result).toBeInstanceOf(SparseMatrix);
    expect(plain(result)).toEqual(ones);
  });
  it('compares text cells and splits a duration among named units', () => {
    expect(plain(call('equalText', api.matrix!([['a', 'b']]), [['a', 'c']]))).toEqual([
      [true, false],
    ]);
    expect((call('splitUnit', api.unit!('65 s'), ['min', 's']) as unknown[]).map(String)).toEqual([
      '1 min',
      '5 s',
    ]);
    expect(String(call('toBest', api.unit!('100 cm'), ['m', 'mm']))).toBe('1 m');
    expect(String(call('to', api.unit!('1 m'), 'cm'))).toBe('100 cm');
  });
  it('evaluates program tables and symbolic substitutions', () => {
    const text = [['1 + 2', '4']];
    for (const input of [text, api.matrix!(text)]) {
      // Expression evaluation deliberately restricts nested parser/evaluator access.
      if (expression) {
        for (const name of ['parse', 'compile', 'evaluate'])
          expect(() => call(name, input)).toThrow(/forbidden/);
      } else {
        expect(plain(call('evaluate', input))).toEqual([[3, 4]]);
        const nodes = plain(call('parse', input)) as { evaluate(): number }[][];
        const compiled = plain(call('compile', input)) as { evaluate(): number }[][];
        for (const rows of [nodes, compiled])
          expect(rows.map((row) => row.map((cell) => cell.evaluate()))).toEqual([[3, 4]]);
      }
    }
    if (expression) {
      expect(() => call('resolve', api.parse!('x+1'), { x: 2 })).toThrow(/Undefined function/);
      expect(() => call('simplify', 'x+0', ['n+0 -> n'])).toThrow(/forbidden/);
      expect(() => call('index', [1, 0])).toThrow(/host object/);
    } else {
      expect(String(call('resolve', api.parse!('x+1'), { x: 2 }))).toBe('2 + 1');
      expect(String(call('simplify', 'x+0', ['n+0 -> n']))).toBe('x');
      expect(String(call('index', [1, 0]))).toBe('[[1, 0]]');
    }
    expect(call('print', '$x', { x: [[1, 2]] })).toBe('[[1, 2]]');
  });
  it('evaluates factorization, integration, and construction operands in their domains', () => {
    const a = [
      [2, 0],
      [0, 3],
    ];
    const L = call('slu', api.sparse!(a), 1, 1) as { L: unknown; U: unknown };
    expect(plain(api.multiply!(L.L, L.U))).toEqual(a);
    const sol = call('solveODE', (_t: number, y: number) => y, [0, 1], 2) as { y: number[] };
    expect(sol.y.at(-1)).toBeCloseTo(2 * Math.E, 3);
    const table = call('matrixFromFunction', [2, 3], (i: number[]) => i[0]! + i[1]!);
    expect(plain(table)).toEqual([
      [0, 1, 2],
      [1, 2, 3],
    ]);
  });
  it('rejects arrays and matrices for scalar log-gamma', () => {
    for (const v of [[[2]], api.matrix!([[2]]), DenseMatrix.fromArray([[2]])])
      expect(() => call('lgamma', v)).toThrow();
  });
  it('keeps the numerical reference values through both entry points', () => {
    // NumPy: a + b, a.T, np.linalg.det(a), np.trace(a), np.cross([1,2,3],[2,3,1]).
    const a = [
        [2, 0],
        [1, 3],
      ],
      b = [
        [1, 2],
        [3, 1],
      ];
    const dense = DenseMatrix.fromArray(a);
    for (const table of [a, api.matrix!(a), api.sparse!(a), dense, SparseMatrix.fromDense(dense)]) {
      expect(plain(call('add', table, b))).toEqual([
        [3, 2],
        [4, 4],
      ]);
      expect(plain(call('transpose', table))).toEqual([
        [2, 1],
        [0, 3],
      ]);
      expect(call('det', table)).toBeCloseTo(6);
      expect(call('trace', table)).toBe(5);
    }
    expect(call('cross', [1, 2, 3], [2, 3, 1])).toEqual([-7, 5, -1]);
  });
});
